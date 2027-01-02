/* Practice bank: meta-analysis. The trials are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { fixed } from '../../engine/format.js';

const PARTS = ['The square', 'The horizontal line', 'The diamond', 'The vertical line'];
const MODEL = ['A common effect for all studies', 'Random effects', 'No model: add up all patients'];
const neg = (x, dp = 1) => `${x < 0 ? '−' : ''}${fixed(Math.abs(x), dp)}`;
const r2 = (x) => Number(fixed(x, 2));
/** A risk ratio with limits that are symmetric on the log scale. */
const ci = (rr, se) => [r2(rr * Math.exp(-1.96 * se)), r2(rr * Math.exp(1.96 * se))];

export const META_BANK = {
  id: 'meta-analysis', stage: 'synthesise', version: 1, title: 'Meta-Analysis',
  lede: 'Reading a forest plot, weighing the studies, and asking why they differ and which ones are missing.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'add-up', depth: 'basic', make: (d) => {
        const [a, b] = d.pick([[20, 4], [30, 6], [25, 5], [40, 10]]), big = d.pick([200, 300, 400]), small = 100;
        const e1 = (big * a) / 100, c1 = (small * a) / 100, e2 = (small * b) / 100, c2 = (big * b) / 100, rn = (e1 + e2) / (big + small), ro = (c1 + c2) / (big + small);
        return {
          kind: 'number', dp: 1, stem: `Severe cases: ${e1} of ${big} died with the new drug, ${c1} of ${small} with the old. Mild cases, in another trial: ${e2} of ${small} with the new drug, ${c2} of ${big} with the old. In each trial the risks are equal.`, ask: 'By what factor does the new drug seem to raise the risk, if one simply adds up all patients?', answer: rn / ro, given: { e1, n1: big, c1, m1: small, e2, n2: small, c2, m2: big },
          slips: [{ value: 1, say: 'That is what each trial shows. Add up the patients of both, and see what comes out.' }],
          solution: [`New: ${e1 + e2} ÷ ${big + small} = ${fixed(100 * rn, 1)}%. Old: ${c1 + c2} ÷ ${big + small} = ${fixed(100 * ro, 1)}%. Ratio ${fixed(rn / ro, 1)}. Most severe cases got the new drug. So compare within each trial first, and put the comparisons together.`],
        };
      },
    },
    {
      id: 'parts', depth: 'basic', make: (d) => {
        const [k, stem, why] = d.pick([[0, 'the estimate of one study, and by its size the weight of the study', 'A large square is a study that counts for much.'], [1, 'the confidence interval of one study', 'A long line is a study that knows little.'], [2, 'the result of all studies together', 'Its left and right corners are the limits of the confidence interval.'], [3, 'the place where there is no effect', 'It stands at 1 for a ratio, and at 0 for a difference.']]);
        return { kind: 'choice', keep: true, stem: `One part of a forest plot shows ${stem}.`, ask: 'Which one is it?', options: PARTS, answer: PARTS[k], solution: [why] };
      },
    },
    {
      id: 'on-its-own', depth: 'basic', make: (d) => {
        const names = d.some(['Amba', 'Bela', 'Chandpur', 'Dhanra', 'Ekta'], 4), yes = d.int(0, 3);
        const rows = names.map((n, i) => { const rr = i === yes ? d.num(0.5, 0.66, 2) : d.num(0.72, 1.05, 2), se = i === yes ? 0.15 : d.num(0.24, 0.45, 2), [lo, hi] = ci(rr, se); return [n, `${fixed(rr, 2)} (${fixed(lo, 2)} to ${fixed(hi, 2)})`]; });
        return { kind: 'choice', stem: 'Four trials of the same drug, with their risk ratios for death:', table: { columns: ['Trial', 'Risk ratio (95% CI)'], rows }, ask: 'Which trial shows a clear effect on its own?', options: names, answer: names[yes], solution: [`Only the interval of ${names[yes]} lies wholly below 1. The others are compatible with no effect. That does not mean that they contradict it.`] };
      },
    },
    {
      id: 'heaviest', depth: 'basic', make: (d) => {
        const names = d.some(['Amba', 'Bela', 'Chandpur', 'Dhanra', 'Ekta'], 3), best = d.int(0, 2);
        const rows = names.map((n, i) => { const rr = d.num(0.6, 1.1, 2), se = i === best ? d.num(0.1, 0.14, 2) : d.num(0.28, 0.5, 2), [lo, hi] = ci(rr, se); return [n, `${fixed(rr, 2)} (${fixed(lo, 2)} to ${fixed(hi, 2)})`]; });
        return { kind: 'choice', stem: 'Three trials are pooled:', table: { columns: ['Trial', 'Risk ratio (95% CI)'], rows }, ask: 'Which one gets the greatest weight?', options: names, answer: names[best], solution: [`${names[best]} has the narrowest interval. The weight comes from the precision, not from the size of the effect and not from the year or the journal.`] };
      },
    },
    {
      id: 'diamond', depth: 'basic', make: (d) => {
        const rr = d.num(0.78, 0.9, 2), se = d.num(0.09, 0.14, 2), lo = r2(Math.min(0.82, rr * Math.exp(-1.96 * se))), hi = r2(Math.max(1.04, rr * Math.exp(1.96 * se)));
        const O = [`Anything from ${Math.round(100 * (1 - lo))}% fewer to ${Math.round(100 * (hi - 1))}% more deaths fits the data`, `The drug saves ${Math.round(100 * (1 - rr))}% of all patients`, 'The drug has no effect', 'The trials contradict each other'];
        return { kind: 'choice', stem: `The diamond at the foot of a forest plot stands at a risk ratio for death of ${fixed(rr, 2)}, and reaches from ${fixed(lo, 2)} to ${fixed(hi, 2)}.`, ask: 'What does it say?', options: O, answer: O[0], solution: ['The diamond touches the line of no effect. The best guess is a benefit, and the data cannot exclude a little harm. A pooled result can be undecided, like that of a single trial.'] };
      },
    },
    {
      id: 'pool-or-not', depth: 'basic', make: (d) => {
        const O = ['Five trials of zinc against placebo in children with acute diarrhoea', 'Three trials of zinc for diarrhoea, and two of zinc for colds', 'A trial of zinc, a survey of diets and a case report', 'Trials of zinc, of probiotics and of tea, as all are for diarrhoea'];
        return { kind: 'choice', stem: d.pick(['A student has collected studies, and wants one number from them.', 'Four groups of studies lie on the table.']), ask: 'Which ones can be pooled?', options: O, answer: O[0], solution: ['The same question, similar people, the same comparison and the same outcome. A computer pools anything. Whether the mean has a meaning is for you to say.'] };
      },
    },
    {
      id: 'why', depth: 'basic', make: (d) => {
        const k = d.int(6, 12);
        const O = ['Each trial was too small to show it, and together they are large enough', 'The pooled analysis must be wrong', `${k} trials without an effect prove that there is none`, 'The p-values were multiplied'];
        return { kind: 'choice', stem: `None of ${k} small trials found a significant effect. Pooled, they show a reduction of 20% (p = 0.004).`, ask: 'How can this be?', options: O, answer: O[0], solution: ['Look at the squares: if most of them lie on the same side, every trial whispers the same thing. To count the "significant" trials would have missed it.'] };
      },
    },
    {
      id: 'per-thousand', depth: 'basic', make: (d) => {
        const rr = d.pick([0.6, 0.7, 0.75, 0.8, 0.85]), b = d.pick([20, 40, 60, 80, 120, 200]);
        return {
          kind: 'number', dp: 0, tol: 0.51, unit: 'fewer', label: 'Fewer per 1,000', stem: `A meta-analysis finds a risk ratio of ${fixed(rr, 2)} for pneumonia with a vaccine. In your district ${b} of 1,000 children get pneumonia in a year.`, ask: 'How many fewer cases are there among 1,000 vaccinated children?', answer: b * (1 - rr), given: { rr, b },
          slips: [{ value: b * rr, say: 'So many still fall ill. How many were prevented?' }, { value: 1000 * (1 - rr), say: 'That would be right if all children got pneumonia.' }],
          solution: [`${b} × ${fixed(rr, 2)} = ${fixed(b * rr, 0)} cases instead of ${b}: ${fixed(b * (1 - rr), 0)} fewer. The ratio comes from the trials, the risk from your own district.`],
        };
      },
    },
    {
      id: 'protocol', depth: 'basic', make: (d) => {
        const O = ['In PROSPERO, before the studies are searched', 'In the thank-you note of the paper', 'In CTRI, as soon as the first patient is enrolled', 'Nowhere: a review has no protocol'];
        return { kind: 'choice', stem: d.pick(['A team plans a systematic review with a meta-analysis.', 'A postgraduate wants to pool trials for a thesis.']), ask: 'Where is the plan registered?', options: O, answer: O[0], solution: ['The question, the criteria, the outcomes and the subgroups are fixed before anybody knows the results. PROSPERO also shows who else is working on the same question.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'se-from-ci', depth: 'intermediate', make: (d) => {
        const rr = d.num(0.5, 0.95, 2), [lo, hi] = ci(rr, d.num(0.1, 0.35, 2));
        return {
          kind: 'number', dp: 3, tol: 0.0015, stem: `A trial reports a risk ratio of ${fixed(rr, 2)} (95% CI ${fixed(lo, 2)} to ${fixed(hi, 2)}).`, ask: 'What is the standard error of its logarithm, (ln upper limit − ln lower limit) ÷ 3.92?', answer: (Math.log(hi) - Math.log(lo)) / 3.92, given: { lo, hi },
          slips: [{ value: (hi - lo) / 3.92, say: 'Take the logarithms first. On the scale of the ratio the interval is not symmetric.' }, { value: (Math.log(hi) - Math.log(lo)) / 1.96, say: 'The interval reaches 1.96 standard errors to each side, so 3.92 in all.' }],
          solution: [`(${neg(Math.log(hi), 3)} ${Math.log(lo) < 0 ? '+' : '−'} ${fixed(Math.abs(Math.log(lo)), 3)}) ÷ 3.92 = ${fixed((Math.log(hi) - Math.log(lo)) / 3.92, 3)}. This is all that a meta-analysis needs from a paper: the estimate and its standard error.`],
        };
      },
    },
    {
      id: 'weight', depth: 'intermediate', make: (d) => {
        const a = d.pick([0.1, 0.2]), b = d.pick([0.25, 0.4, 0.5]), n = (x) => fixed(1 / x ** 2, x === 0.4 ? 2 : 0), w = (1 / a ** 2) / (1 / a ** 2 + 1 / b ** 2);
        return {
          kind: 'number', dp: 0, tol: 0.6, unit: '%', stem: `Two trials have standard errors of ${fixed(a, 2)} and ${fixed(b, 2)}. Each is weighted by 1 ÷ SE² (a common effect for all).`, ask: 'What share of the weight does the first one get?', answer: 100 * w, given: { a, b },
          slips: [{ value: (100 * b) / (a + b), say: 'Square the standard errors: the weight is 1 ÷ SE².' }, { value: 100 * (1 - w), say: 'That is the share of the other one. The smaller standard error gets the greater weight.' }],
          solution: [`1 ÷ ${fixed(a, 2)}² = ${n(a)}; 1 ÷ ${fixed(b, 2)}² = ${n(b)}. ${n(a)} ÷ (${n(a)} + ${n(b)}) = ${fixed(100 * w, 0)}%. Half the standard error means four times the weight.`],
        };
      },
    },
    {
      id: 'pool-two', depth: 'intermediate', make: (d) => {
        const y1 = d.int(2, 6), y2 = y1 + d.pick([2, 3, 4, 5]), s1 = d.pick([0.5, 1]), s2 = d.pick([1, 2].filter((x) => x > s1)), w1 = 1 / s1 ** 2, w2 = 1 / s2 ** 2, m = (w1 * y1 + w2 * y2) / (w1 + w2);
        return {
          kind: 'number', dp: 1, tol: 0.06, unit: 'mmHg', stem: `Trial A: blood pressure falls by ${y1} mmHg more with the drug (SE ${fixed(s1, 1)}). Trial B: by ${y2} mmHg (SE ${fixed(s2, 1)}). The weights are 1 ÷ SE².`, ask: 'What is the pooled difference?', answer: m, given: { y1, y2, s1, s2 },
          slips: [{ value: (y1 + y2) / 2, say: 'That is the plain mean. The more precise trial counts for more.' }, { value: (w2 * y1 + w1 * y2) / (w1 + w2), say: 'The weights are exchanged.' }],
          solution: [`Weights ${fixed(w1, w1 % 1 ? 2 : 0)} and ${fixed(w2, w2 % 1 ? 2 : 0)}. (${fixed(w1, w1 % 1 ? 2 : 0)} × ${y1} + ${fixed(w2, w2 % 1 ? 2 : 0)} × ${y2}) ÷ ${fixed(w1 + w2, (w1 + w2) % 1 ? 2 : 0)} = ${fixed(m, 1)} mmHg, near trial A.`],
        };
      },
    },
    {
      id: 'i2', depth: 'intermediate', make: (d) => {
        const k = d.int(6, 14), q = Number(fixed((k - 1) * d.num(1.3, 3.5, 2), 1)), i2 = (100 * (q - (k - 1))) / q;
        return {
          kind: 'number', dp: 0, tol: 0.6, unit: '%', stem: `${k} trials are pooled. Cochran's Q is ${fixed(q, 1)}.`, ask: 'What is I², (Q − degrees of freedom) ÷ Q?', answer: i2, given: { k, q },
          slips: [{ value: (100 * (q - k)) / q, say: 'The degrees of freedom are the number of trials less one.' }],
          solution: [`Degrees of freedom: ${k} − 1 = ${k - 1}. (${fixed(q, 1)} − ${k - 1}) ÷ ${fixed(q, 1)} = ${fixed(i2, 0)}%. So much of the differences between the results is more than chance would bring.`],
        };
      },
    },
    {
      id: 'i2-meaning', depth: 'intermediate', make: (d) => {
        const i = d.pick([70, 75, 80]);
        const O = ['Most of the scatter between the results is more than chance, and it does not say how far apart the effects lie', `The effect differs by ${i}% from trial to trial`, `${i}% of the trials are wrong`, 'The trials must not be pooled'];
        return { kind: 'choice', stem: `I² is ${i}%.`, ask: 'What does this tell?', options: O, answer: O[0], solution: ['I² is a share, not a distance. With very large trials it goes towards 100% although the effects differ little (Rücker and colleagues, 2008). How far the effects spread is told by tau and by the prediction interval.'] };
      },
    },
    {
      id: 'model', depth: 'intermediate', make: (d) => {
        const [k, stem, why] = d.pick([[1, 'Eleven trials of a school programme, in different states and with different teachers', 'The true effect will hardly be the same everywhere. Random effects ask for the mean of these effects.'], [1, 'Nine trials of exercise for back pain, with different exercises and weeks', 'Different treatments have different effects. Random effects ask for their mean.'], [0, 'A company ran four trials with the same protocol, the same dose and the same kind of patients', 'There is one effect, and every trial estimates it. Here the simpler model can be defended.']]);
        return { kind: 'choice', keep: true, stem: `${stem}.`, ask: 'Which model fits the question better?', options: MODEL, answer: MODEL[k], solution: [`${why} Choose the model before you see I², and not because of it.`] };
      },
    },
    {
      id: 'subgroup', depth: 'intermediate', make: (d) => {
        const [x, y] = d.pick([['women', 'men'], ['children', 'adults'], ['towns', 'villages']]);
        const O = ['To test whether the two effects differ from each other', 'To compare the two p-values', `To report only the trials in ${x}`, 'To repeat the analysis with more subgroups'];
        return { kind: 'choice', stem: `In ${x} the pooled risk ratio is 0.70 (p = 0.01), in ${y} 0.78 (p = 0.12). The authors conclude that the drug works only in ${x}.`, ask: 'What should they have done?', options: O, answer: O[0], solution: ['0.70 and 0.78 are close. One is significant because more patients stand behind it. The test for a difference between subgroups answers the question, and the subgroups belong in the protocol.'] };
      },
    },
    {
      id: 'few', depth: 'intermediate', make: (d) => {
        const O = ['An interval that allows for the few trials, such as Hartung-Knapp, even if it is wide', 'No interval, as there are too few', 'The narrowest interval that the program offers', 'The mean of the intervals of all trials'];
        return { kind: 'choice', stem: `Only ${d.pick(['three', 'four'])} trials could be found, and their results differ. The usual random-effects interval just excludes 1.`, ask: 'What should be reported?', options: O, answer: O[0], solution: ['With few trials the spread between them is hardly known, and the usual interval pretends that it is. In simulations the Hartung-Knapp method kept its promise of 95% far better (IntHout and colleagues, 2014).'] };
      },
    },
    {
      id: 'se-as-sd', depth: 'intermediate', make: (d) => {
        const n = d.pick([40, 50, 60]), w = d.pick([55, 62, 70]);
        const O = ['The standard error was entered as if it were the standard deviation', 'The trial is the most recent one', 'Small trials always get more weight', 'The trial found the largest effect'];
        return { kind: 'choice', stem: `In a meta-analysis of means a trial with ${n} patients gets ${w}% of the weight. Others have 400.`, ask: 'What has probably happened?', options: O, answer: O[0], solution: [`The SE is the SD divided by √n. With ${n} patients it is about ${fixed(Math.sqrt(n), 0)} times smaller, and the trial looks incredibly precise. In 17 of 27 published meta-analyses of this kind mistakes in the extracted data were found (Gøtzsche and colleagues, 2007).`] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'prediction', depth: 'advanced', make: (d) => {
        const k = d.pick([8, 10, 12]), t = { 8: 2.45, 10: 2.31, 12: 2.23 }[k], m = d.int(5, 9), se = d.pick([0.8, 1, 1.2]), tau = d.pick([2, 2.5, 3]), lo = m - t * Math.sqrt(tau ** 2 + se ** 2);
        return {
          kind: 'number', dp: 1, tol: 0.06, unit: 'points', stem: `${k} trials of a training in pain relief: mean gain ${m} points (SE ${fixed(se, 1)}), and tau, the spread of the true effects, is ${fixed(tau, 1)}. For ${k} trials t is ${fixed(t, 2)}.`, ask: 'What is the lower limit of the 95% prediction interval, mean − t × √(tau² + SE²)?', answer: lo, given: { m, se, tau, t },
          slips: [{ value: m - t * se, say: 'That is a limit for the mean. A new place also differs by tau.' }, { value: m - t * (tau + se), say: 'Add the squares, and then take the root.' }],
          solution: [`√(${fixed(tau, 1)}² + ${fixed(se, 1)}²) = ${fixed(Math.sqrt(tau ** 2 + se ** 2), 2)}. ${m} − ${fixed(t, 2)} × ${fixed(Math.sqrt(tau ** 2 + se ** 2), 2)} = ${neg(lo, 1)}. ${lo < 0 ? 'On average the training helps. In the next hospital it may still do nothing.' : 'In nearly all places like these the training should help.'}`],
        };
      },
    },
    {
      id: 'prediction-meaning', depth: 'advanced', make: (d) => {
        const O = ['The range in which the true effect of a similar new study is expected', 'The range in which the mean effect lies', 'The interval of the largest study', 'The forecast for the next patient'];
        return { kind: 'choice', stem: `A meta-analysis reports: "Risk ratio 0.80, 95% CI 0.70 to 0.91, 95% prediction interval ${d.pick(['0.52 to 1.23', '0.55 to 1.16', '0.49 to 1.31'])}."`, ask: 'What does the prediction interval give?', options: O, answer: O[0], solution: ['On average there is a benefit. In one place or another there may be none. In 72% of 479 significant Cochrane meta-analyses with some heterogeneity the prediction interval included no effect or the opposite (IntHout and colleagues, 2016).'] };
      },
    },
    {
      id: 'funnel', depth: 'advanced', make: (d) => {
        const right = ['Small studies without an effect were not published', 'Small studies were done less carefully', 'Small studies took sicker patients, in whom the effect is larger', 'Chance'], wrong = ['The large studies were not blinded', 'The studies were done in different years', 'The outcome was measured in another unit'];
        return { kind: 'multi', stem: 'A funnel plot is lopsided: the small studies lie on the side of a large effect, and the other corner at the foot is empty.', ask: 'What can be the reason?', options: [...right, ...d.some(wrong, 2)], answer: right, solution: ['An empty corner is a question, not a proof of missing studies. Sterne and colleagues (2011) list these reasons. Look for the missing ones in registries.'] };
      },
    },
    {
      id: 'egger-few', depth: 'advanced', make: (d) => {
        const k = d.int(4, 7);
        const O = ['Nothing: with so few studies the test cannot tell', 'That no study is missing', 'That the funnel is symmetric', 'That the pooled result is right'];
        return { kind: 'choice', stem: `${k} studies were pooled. "Egger's test showed no publication bias (p = ${d.pick(['0.41', '0.56', '0.33'])})."`, ask: 'What does this sentence show?', options: O, answer: O[0], solution: ['Tests for an asymmetric funnel should be used only with ten studies or more (Sterne and colleagues, 2011). Say that missing studies cannot be excluded, and how you searched for them.'] };
      },
    },
    {
      id: 'drawer', depth: 'advanced', make: (d) => {
        const pos = d.int(30, 40), neg0 = d.int(28, 38), as = d.int(3, 6), turned = d.int(6, 12), share = (100 * (pos + turned)) / (pos + turned + as);
        return {
          kind: 'number', dp: 0, tol: 0.6, unit: '%', stem: `An agency knows of ${pos + neg0} trials of a group of drugs. ${pos} found a benefit, and all of these were published. Of the ${neg0} others ${as} were published as they were, ${turned} were published as if they had found a benefit, and the rest not at all.`, ask: 'What share of the published trials seems to show a benefit?', answer: share, given: { pos, as, turned },
          slips: [{ value: (100 * pos) / (pos + neg0), say: 'That is the truth, as the agency knows it. Count only what was published.' }, { value: (100 * pos) / (pos + turned + as), say: 'To the reader the trials that were turned round look like benefits, too.' }],
          solution: [`(${pos} + ${turned}) ÷ (${pos} + ${turned} + ${as}) = ${fixed(share, 0)}%. In truth ${fixed((100 * pos) / (pos + neg0), 0)}%. For antidepressants it was 94% in the journals, and 51% at the agency (Turner and colleagues, 2008).`],
        };
      },
    },
    {
      id: 'rare', depth: 'advanced', make: (d) => {
        const O = ['Peto or Mantel-Haenszel, which need no correction here', 'Add 0.5 to every cell, and pool as usual', 'Leave out the trials without events in one group', 'Replace each zero by 1'];
        return { kind: 'choice', stem: `Liver failure is rare: in ${d.pick([6, 7, 8])} trials with about 200 patients in each group there were 0 to 3 cases in a group, and often none in one of them.`, ask: 'Which method serves best?', options: O, answer: O[0], solution: ['With so few events the added halves outweigh the data. In the simulations of Bradburn and colleagues (2007) Peto\'s method did best with very rare events, groups of similar size and small effects, and Mantel-Haenszel without a correction held up where groups differ.'] };
      },
    },
    {
      id: 'cumulative', depth: 'advanced', make: (d) => {
        const O = ['A systematic review before each new trial', 'Larger trials from the beginning', 'A smaller p-value', 'More journals'];
        return { kind: 'choice', stem: `Streptokinase after a heart attack: in 1973, after eight trials with 2,432 patients, the benefit was clear to anybody who would have pooled them. ${d.pick(['By 1988 another 25 trials had enrolled 34,542 patients.', 'Another 25 trials with 34,542 patients followed until 1988.'])}`, ask: 'What would have spared many of these patients?', options: O, answer: O[0], solution: ['Lau and colleagues (1992) pooled the trials one after the other, in the order of their years. The later ones made the interval narrower, and changed nothing else. Many of their patients did not get the drug.'] };
      },
    },
    {
      id: 'three-arms', depth: 'advanced', make: (d) => {
        const n = d.pick([60, 80, 100]);
        const O = ['Its patients are counted twice, and the interval becomes too narrow', 'Nothing: each comparison is a study of its own', 'The effect becomes smaller', 'The trial loses its randomisation'];
        return { kind: 'choice', stem: `A trial has three groups of ${n}: a low dose, a high dose and placebo. In the meta-analysis it stands twice, each dose against the whole placebo group.`, ask: 'What is wrong?', options: O, answer: O[0], solution: [`Put the two doses together, or divide the placebo group: ${n / 2} patients for each comparison. The Cochrane Handbook prefers the first.`] };
      },
    },
  ],
};

export default META_BANK;
