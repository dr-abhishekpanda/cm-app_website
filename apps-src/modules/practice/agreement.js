/* Practice bank: agreement and reliability. The studies are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { fixed } from '../../engine/format.js';

/** Two raters and a yes-or-no finding: a both yes, b first only, c second only, d both no. */
const pair = (d) => { const a = d.int(18, 40), b = d.int(4, 12), c = d.int(4, 12), e = d.int(35, 75); return { a, b, c, d: e, n: a + b + c + e }; };
const po = (t) => (t.a + t.d) / t.n;
const pe = (t) => ((t.a + t.b) * (t.a + t.c) + (t.c + t.d) * (t.b + t.d)) / t.n ** 2;
const WHAT = [['radiologists', 'chest films', 'Shadow', 'No shadow'], ['doctors', 'fundus pictures', 'Retinopathy', 'None'], ['health workers', 'children with a cough', 'Chest indrawing', 'None'], ['pathologists', 'smears', 'Abnormal', 'Normal']];
const table = (w, t) => ({ columns: ['First', `Second: ${w[2].toLowerCase()}`, `Second: ${w[3].toLowerCase()}`], rows: [[w[2], String(t.a), String(t.b)], [w[3], String(t.c), String(t.d)]] });
const METHODS = ['Cohen\'s kappa', 'Weighted kappa', 'Bland and Altman\'s limits of agreement', 'Cronbach\'s alpha'];
const USES = [
  ['Two radiologists read 120 films as "tuberculosis" or "no tuberculosis".', 0, 'Two raters and two categories without an order.'], ['Two coders give each of 90 deaths one of six causes.', 0, 'Two raters and categories without an order.'],
  ['Two dermatologists grade the same 80 rashes as mild, moderate or severe.', 1, 'The categories have an order: mild against severe is worse than mild against moderate.'], ['Two nurses stage 70 pressure sores from 1 to 4.', 1, 'The categories have an order, so a difference of one stage should count less than one of three.'],
  ['A new cuff and the usual one measure the blood pressure of 85 patients, in mmHg.', 2, 'Two ways of measuring the same quantity, in units. The question is how far apart they can be.'], ['A finger-prick device and the laboratory measure haemoglobin in 100 women.', 2, 'Two ways of measuring the same quantity, in units. The question is how far apart they can be.'],
  ['Ten questions on stigma are to be added up to one score.', 3, 'The question is whether the items hang together.'], ['A scale of depression has nine items, and each person answers it once.', 3, 'The question is whether the items hang together.'],
];

export const AGREEMENT = {
  id: 'agreement', stage: 'analyse', version: 1, title: 'Agreement and Reliability',
  lede: 'Two readers, two devices, ten questions: how far they agree, and which figure shows it.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'percent', depth: 'basic', make: (d) => {
        const w = d.pick(WHAT), t = pair(d);
        return {
          kind: 'number', dp: 1, unit: '%', stem: `Two ${w[0]} judge ${t.n} ${w[1]}, each without knowing what the other said:`, table: table(w, t), ask: 'In what share of them do they agree?', answer: 100 * po(t), given: { a: t.a, b: t.b, c: t.c, d: t.d },
          slips: [{ value: (100 * t.a) / t.n, say: 'They also agree when both say no.' }, { value: (100 * (t.b + t.c)) / t.n, say: 'That is the share on which they disagree.' }],
          solution: [`(${t.a} + ${t.d}) ÷ ${t.n} × 100 = ${fixed(100 * po(t), 1)}%. Some of this would come about by chance alone.`],
        };
      },
    },
    {
      id: 'chance', depth: 'basic', make: (d) => {
        const w = d.pick(WHAT), t = pair(d);
        return {
          kind: 'number', dp: 1, unit: '%', tol: 0.15, stem: `Two ${w[0]} judge ${t.n} ${w[1]}:`, table: table(w, t), ask: 'What agreement would be expected by chance?', answer: 100 * pe(t), given: { a: t.a, b: t.b, c: t.c, d: t.d },
          slips: [{ value: 100 * po(t), say: 'That is the agreement that was seen.' }, { value: 50, say: 'Only if both said yes half of the time. Use their own shares.' }],
          solution: [`Both yes by chance: ${t.a + t.b}/${t.n} × ${t.a + t.c}/${t.n} = ${fixed(((t.a + t.b) * (t.a + t.c)) / t.n ** 2, 3)}. Both no: ${t.c + t.d}/${t.n} × ${t.b + t.d}/${t.n} = ${fixed(((t.c + t.d) * (t.b + t.d)) / t.n ** 2, 3)}.`, `Together ${fixed(100 * pe(t), 1)}%: what two people would reach who say yes as often as these two, but at random.`],
        };
      },
    },
    {
      id: 'kappa', depth: 'basic', make: (d) => {
        const o = d.int(72, 94), e = d.int(45, 65), k = (o - e) / (100 - e);
        return {
          kind: 'number', dp: 2, stem: `Two nurses agree in ${o}% of patients. By chance they would agree in ${e}%.`, ask: 'What is kappa?', answer: k, given: { o, e },
          slips: [{ value: (o - e) / 100, say: 'Divide by the agreement that was still possible beyond chance, 100 − expected.' }, { value: o / 100, say: 'That is the agreement seen. Take away what chance gives.' }],
          solution: [`(${o} − ${e}) ÷ (100 − ${e}) = ${o - e} ÷ ${100 - e} = ${fixed(k, 2)}: of all the agreement that was possible beyond chance, they reached ${fixed(100 * k, 0)}%.`],
        };
      },
    },
    { id: 'method', depth: 'basic', make: (d) => { const [stem, k, why] = d.pick(USES); return { kind: 'choice', keep: true, stem, ask: 'Which method fits?', options: METHODS, answer: METHODS[k], solution: [why] }; } },
    {
      id: 'label', depth: 'basic', make: (d) => {
        const L = [['Slight', 0.08, 0.18], ['Fair', 0.24, 0.38], ['Moderate', 0.44, 0.58], ['Substantial', 0.64, 0.78], ['Almost perfect', 0.84, 0.95]], i = d.int(0, 4), k = d.num(L[i][1], L[i][2], 2);
        return { kind: 'choice', keep: true, stem: `Two health workers classify children with fever. Kappa is ${fixed(k, 2)}.`, ask: 'What is this agreement called on the scale of Landis and Koch?', options: L.map((x) => x[0]), answer: L[i][0], solution: ['Up to 0.20 slight, 0.40 fair, 0.60 moderate, 0.80 substantial, above that almost perfect. The names are a convention of 1977. Whether the agreement is good enough depends on what a mistake costs.'] };
      },
    },
    {
      id: 'correlation', depth: 'basic', make: (d) => {
        const k = d.pick([8, 10, 12]);
        const O = ['No: one could read far higher than the other all the time', 'Yes: a correlation above 0.95 means that they agree', 'Yes, if the p-value is below 0.05', 'No: a correlation can only be used for categories'];
        return { kind: 'choice', stem: `A new device and the old one measure blood pressure in 60 people. The correlation is 0.97. The new one reads ${k} mmHg higher in nearly everybody.`, ask: 'Does the correlation show that the devices agree?', options: O, answer: O[0], solution: ['Correlation asks whether the two rise together. Add 50 to every reading and it stays the same. Look at the differences.'] };
      },
    },
    {
      id: 'same-person', depth: 'basic', make: (d) => {
        const same = d.yes(), O = ['Agreement within one observer (intra-observer)', 'Agreement between observers (inter-observer)', 'Internal consistency', 'Validity'];
        return { kind: 'choice', keep: true, stem: same ? 'A radiologist reads 100 films, and reads them again after a month in another order.' : 'Two radiologists each read the same 100 films.', ask: 'What is studied here?', options: O, answer: O[same ? 0 : 1], solution: [same ? 'The same person at two times. The gap and the new order keep the first reading out of the memory.' : 'Two people and the same films. Neither should know what the other wrote.'] };
      },
    },
    {
      id: 'bias', depth: 'basic', make: (d) => {
        const n = 6, a = Array.from({ length: n }, () => d.int(8, 13) + d.pick([0, 0.2, 0.4, 0.6])), f = Array.from({ length: n }, () => d.pick([-0.4, -0.2, 0.2, 0.4, 0.6, 0.8])), b = a.map((x, i) => Number((x + f[i]).toFixed(1))), A = a.map((x) => Number(x.toFixed(1)));
        const out = b.reduce((s, x, i) => s + x - A[i], 0) / n;
        return {
          kind: 'number', dp: 2, unit: 'g/dL', tol: 0.011, stem: 'Haemoglobin (g/dL) of six women by two methods:', table: { columns: ['Woman', 'Laboratory', 'Finger-prick'], rows: A.map((x, i) => [String(i + 1), fixed(x, 1), fixed(b[i], 1)]) }, ask: 'What is the mean difference (bias), finger-prick minus laboratory? Give its sign.', answer: out, given: { a: A, b },
          slips: [{ value: -out, say: 'Finger-prick minus laboratory: the sign shows which one reads higher.' }, { value: b.reduce((s, x, i) => s + Math.abs(x - A[i]), 0) / n, say: 'Keep the signs, so that differences up and down can cancel out.' }],
          solution: [`Differences: ${b.map((x, i) => { const v = x - A[i]; return `${v < -1e-9 ? '−' : ''}${fixed(Math.abs(v), 1)}`; }).join(', ')}. Their mean is ${out < 0 ? '−' : ''}${fixed(Math.abs(out), 2)} g/dL.`],
        };
      },
    },
    {
      id: 'target', depth: 'basic', make: (d) => {
        const O = ['Reliable, but not valid', 'Valid, but not reliable', 'Neither reliable nor valid', 'Both reliable and valid'], k = d.int(0, 3), g = d.pick([2, 3]);
        const S = [`A weighing scale shows ${g} kg too much for everybody, and the same figure each time one steps on it.`, 'A scale is right on average, but the same child weighs 9, 13, 10 and 12 kg within five minutes.', `A scale shows ${g} kg too much on average, and another figure each time.`, 'A scale shows the true weight, each time anew.'];
        return { kind: 'choice', keep: true, stem: S[k], ask: 'How is this scale best described?', options: O, answer: O[k], solution: ['Reliable: it gives the same again. Valid: it gives the truth. Agreement between two readers shows the first, and says nothing about the second: both may be wrong in the same way.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'kappa-table', depth: 'intermediate', make: (d) => {
        const w = d.pick(WHAT), t = pair(d), k = (po(t) - pe(t)) / (1 - pe(t));
        return {
          kind: 'number', dp: 2, stem: `Two ${w[0]} judge ${t.n} ${w[1]}:`, table: table(w, t), ask: 'What is Cohen\'s kappa?', answer: k, given: { a: t.a, b: t.b, c: t.c, d: t.d },
          slips: [{ value: po(t), say: 'That is the agreement seen. Correct it for chance.' }, { value: (t.a / (t.a + t.b + t.c)), say: 'That leaves out the cases in which both said no.' }],
          solution: [`Seen: (${t.a} + ${t.d}) ÷ ${t.n} = ${fixed(po(t), 3)}. By chance: ${fixed(pe(t), 3)}.`, `(${fixed(po(t), 3)} − ${fixed(pe(t), 3)}) ÷ (1 − ${fixed(pe(t), 3)}) = ${fixed(k, 2)}.`],
        };
      },
    },
    {
      id: 'limits', depth: 'intermediate', make: (d) => {
        const m = d.num(-3.5, 4.5, 1), s = d.num(3.2, 7.8, 1), hi = d.yes(), out = m + (hi ? 1.96 : -1.96) * s, M = `${m < 0 ? '−' : ''}${fixed(Math.abs(m), 1)}`;
        return {
          kind: 'number', dp: 1, unit: 'mmHg', tol: 0.15, stem: `Two devices measure blood pressure in 90 people. The differences (new minus old) have a mean of ${M} and a standard deviation of ${fixed(s, 1)} mmHg.`, ask: `What is the ${hi ? 'upper' : 'lower'} limit of agreement?`, answer: out, given: { m, s, hi },
          slips: [{ value: m + ((hi ? 1.96 : -1.96) * s) / Math.sqrt(90), say: 'That is a confidence limit of the mean difference. The limits of agreement are for single persons, so do not divide by √n.' }, { value: m + (hi ? 1 : -1) * s, say: 'Use 1.96 standard deviations.' }],
          solution: [`${M} ${hi ? '+' : '−'} 1.96 × ${fixed(s, 1)} = ${out < 0 ? '−' : ''}${fixed(Math.abs(out), 1)} mmHg. In 95 of 100 people the new device should differ from the old one by no more than the two limits allow.`],
        };
      },
    },
    {
      id: 'good-enough', depth: 'intermediate', make: (d) => {
        const hi = d.pick([2.1, 2.4, 2.8]), lo = d.pick([1.7, 1.9, 2.2]);
        const O = ['No: single women may be misread by 2 g/dL, enough to miss severe anaemia', 'Yes: the mean difference is close to zero', 'Yes: the correlation must be high', 'It cannot be said without a p-value'];
        return { kind: 'choice', stem: `A finger-prick test for haemoglobin is compared with the laboratory. Bias 0.1 g/dL, limits of agreement −${lo} to ${hi} g/dL.`, ask: 'Can it replace the laboratory for treating single women?', options: O, answer: O[0], solution: ['The bias tells about the average, the limits about the next patient. Say before the study what difference would still be acceptable. For the mean of a whole district the test may serve well.'] };
      },
    },
    {
      id: 'icc-label', depth: 'intermediate', make: (d) => {
        const [v, lo, hi] = d.pick([[0.84, 0.62, 0.93], [0.82, 0.58, 0.92], [0.86, 0.68, 0.94]]);
        const O = ['Moderate to excellent: the interval runs that far', 'Good, and settled', 'Excellent, because p < 0.001', 'Poor, because it is below 0.90'];
        return { kind: 'choice', stem: `Three physiotherapists measure the bend of 20 knees. The intraclass correlation (ICC) is ${v} (95% CI ${lo} to ${hi}, p < 0.001).`, ask: 'How should the reliability be described?', options: O, answer: O[0], solution: ['Koo and Li (2016): below 0.50 poor, to 0.75 moderate, to 0.90 good, above that excellent, and judge by the interval, not by the figure alone. The p-value only says that the ICC is not zero.'] };
      },
    },
    {
      id: 'icc-form', depth: 'intermediate', make: (d) => {
        const mean = d.yes();
        const O = ['Two-way random effects, absolute agreement, single rater', 'Two-way random effects, absolute agreement, mean of three raters', 'Two-way mixed effects, consistency, single rater', 'One-way random effects, single rater'];
        return { kind: 'choice', keep: true, stem: `Three nurses, chosen from many, each measure the arm of the same 40 children. ${mean ? 'In the main study three nurses will measure every child, and the mean will be used.' : 'In the main study one nurse will measure each child.'} A nurse who always reads 5 mm too high is a problem.`, ask: 'Which form of the ICC fits?', options: O, answer: O[mean ? 1 : 0], solution: [`Raters who stand for others: random effects. A steady error matters: absolute agreement. ${mean ? 'The mean of three will be used, and it is more reliable than one reading.' : 'One reading will be used, so do not report the higher ICC of the mean.'} Always name the form.`] };
      },
    },
    {
      id: 'weights', depth: 'intermediate', make: (d) => {
        const n = d.pick([4, 5]);
        const O = ['Mild against severe should count as worse than mild against moderate', 'There are more than two raters', 'The categories have no order', 'Kappa cannot be calculated for more than two categories'];
        return { kind: 'choice', stem: `Two doctors grade burns on a scale of ${n} steps, from mild to very severe.`, ask: 'Why use a weighted kappa?', options: O, answer: O[0], solution: ['Plain kappa treats every disagreement alike. Weights give credit for near misses. Say which weights were used, linear or quadratic, and choose them before you see the data; quadratic ones give higher figures as a rule.'] };
      },
    },
    {
      id: 'alpha', depth: 'intermediate', make: (d) => {
        const a = d.pick(['0.86', '0.88', '0.84']), n = d.pick([12, 15, 20]);
        const O = ['The items go together; whether they measure stigma is another question', 'The scale measures stigma correctly', `${a.slice(2)}% of people answered honestly`, 'The scale would give the same result next month'];
        return { kind: 'choice', stem: `A new scale of stigma has ${n} items and a Cronbach's alpha of ${a}.`, ask: 'What does alpha show?', options: O, answer: O[0], solution: ['Internal consistency, and no more. It rises with the number of items, and a very high value (above 0.90) hints that some of them say the same. Validity and repeatability need their own studies.'] };
      },
    },
    {
      id: 'interval', depth: 'intermediate', make: (d) => {
        const k = d.num(0.5, 0.78, 2), se = d.num(0.05, 0.12, 2);
        return {
          kind: 'number', dp: 2, stem: `Kappa is ${fixed(k, 2)}, with a standard error of ${fixed(se, 2)}.`, ask: 'What is the lower 95% confidence limit?', answer: k - 1.96 * se, given: { k, se },
          slips: [{ value: k - se, say: 'Take 1.96 standard errors.' }],
          solution: [`${fixed(k, 2)} − 1.96 × ${fixed(se, 2)} = ${fixed(k - 1.96 * se, 2)}. A test of "kappa = 0" is of little use: two people who look at the same film should agree better than dice.`],
        };
      },
    },
    {
      id: 'funnel', depth: 'intermediate', make: (d) => {
        const grows = d.yes();
        const O = ['The new device reads too high at high values, so one bias does not fit all', 'The differences spread more at high values, so one pair of limits does not fit all', 'The devices agree at all values', 'The points should have been joined by a line'];
        return { kind: 'choice', keep: true, stem: grows ? 'On a Bland-Altman plot the differences (new minus old) lie around 0 at low blood pressure and climb to +15 at high pressure.' : 'On a Bland-Altman plot the differences lie around 0 everywhere, but fan out: ±3 at low values and ±20 at high ones.', ask: 'What does the plot show?', options: O, answer: O[grows ? 0 : 1], solution: [grows ? 'This is proportional bias. Give the bias as a line that depends on the size, or work with ratios.' : 'The error grows with the size. Work with the logarithm or with percentage differences, and give the limits as percentages.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'paradox', depth: 'advanced', make: (d) => {
        const n = d.pick([200, 250, 300]), a = d.int(1, 2), b = d.int(5, 7), c = d.int(5, 7), e = n - a - b - c, t = { a, b, c, d: e, n }, k = (po(t) - pe(t)) / (1 - pe(t));
        const O = ['The finding is so rare that chance alone would give nearly as much agreement', 'The two readers are careless', 'Kappa was calculated wrongly', 'The sample is too large for kappa'];
        return { kind: 'choice', stem: `Two readers look for a rare shadow on ${n} films. They agree on ${fixed(100 * po(t), 0)}% of them, yet kappa is only ${fixed(k, 2)}.`, ask: 'How do the two figures fit together?', options: O, answer: O[0], solution: ['Both say "no" on nearly every film, and would agree on most of them with their eyes shut. Kappa depends on how common the finding is (Feinstein and Cicchetti, 1990). Report the table, and the agreement on "yes" and on "no" apart.'] };
      },
    },
    {
      id: 'positive', depth: 'advanced', make: (d) => {
        const a = d.int(6, 14), b = d.int(4, 9), c = d.int(4, 9), n = d.pick([200, 250, 300]), e = n - a - b - c, pos = d.yes(), out = pos ? (200 * a) / (2 * a + b + c) : (200 * e) / (2 * e + b + c);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.8, stem: `Two readers judge ${n} films. Both see a shadow on ${a}, only the first on ${b}, only the second on ${c}, and neither on ${e}.`, ask: `What is the ${pos ? 'positive' : 'negative'} agreement, ${pos ? '2a ÷ (2a + b + c)' : '2d ÷ (2d + b + c)'}?`, answer: out, given: { a, b, c, e, pos },
          slips: [{ value: (100 * (a + e)) / n, say: 'That is the overall agreement.' }, { value: pos ? (200 * e) / (2 * e + b + c) : (200 * a) / (2 * a + b + c), say: pos ? 'That is the agreement on "no shadow".' : 'That is the agreement on "shadow".' }],
          solution: [pos ? `2 × ${a} ÷ (2 × ${a} + ${b} + ${c}) = ${fixed(out, 0)}%: when one reader sees a shadow, how often does the other see it too?` : `2 × ${e} ÷ (2 × ${e} + ${b} + ${c}) = ${fixed(out, 0)}%: when one reader sees nothing, how often does the other see nothing too?`],
        };
      },
    },
    {
      id: 'pabak', depth: 'advanced', make: (d) => {
        const o = d.int(80, 97);
        return {
          kind: 'number', dp: 2, stem: `Two readers agree on ${o}% of films, with two categories.`, ask: 'What is the kappa adjusted for prevalence and bias (PABAK = 2 × agreement − 1)?', answer: (2 * o) / 100 - 1, given: { o },
          slips: [{ value: (2 * o - 100) / 200, say: 'Do not halve it: 2 × agreement − 1.' }],
          solution: [`2 × ${fixed(o / 100, 2)} − 1 = ${fixed((2 * o) / 100 - 1, 2)}. It is the kappa that the same agreement would give if yes and no were equally common. Report it beside kappa, not in its place (Byrt and colleagues, 1993).`],
        };
      },
    },
    {
      id: 'more-items', depth: 'advanced', make: (d) => {
        const a = d.num(0.55, 0.74, 2), f = d.pick([2, 3]), out = (f * a) / (1 + (f - 1) * a);
        return {
          kind: 'number', dp: 2, stem: `A scale of 5 items has a reliability (alpha) of ${fixed(a, 2)}.`, ask: `What reliability is expected with ${5 * f} items of the same kind, by Spearman and Brown: kα ÷ (1 + (k − 1)α), with k = ${f}?`, answer: out, given: { a, f },
          slips: [{ value: f * a, say: 'The reliability cannot pass 1. Divide by 1 + (k − 1)α.' }],
          solution: [`${f} × ${fixed(a, 2)} ÷ (1 + ${f - 1 === 1 ? '' : `${f - 1} × `}${fixed(a, 2)}) = ${fixed(out, 2)}. Alpha rises with length alone. The items have not become better.`],
        };
      },
    },
    {
      id: 'sem', depth: 'advanced', make: (d) => {
        const s = d.num(6, 14, 0), r = d.pick([0.75, 0.8, 0.84, 0.9, 0.91]), out = s * Math.sqrt(1 - r);
        return {
          kind: 'number', dp: 1, unit: 'points', stem: `A pain score has a standard deviation of ${s} points between patients, and an ICC of ${r} between two days.`, ask: 'What is the standard error of measurement, SD × √(1 − ICC)?', answer: out, given: { s, r },
          slips: [{ value: s * (1 - r), say: 'Take the square root of 1 − ICC.' }, { value: s * Math.sqrt(r), say: 'It is the unreliable part that counts: 1 − ICC.' }],
          solution: [`${s} × √${fixed(1 - r, 2)} = ${fixed(out, 1)} points: how far one reading strays from the patient's true score, in the units of the score.`],
        };
      },
    },
    {
      id: 'smallest-change', depth: 'advanced', make: (d) => {
        const e = d.num(2.1, 4.8, 1), out = 1.96 * Math.SQRT2 * e;
        return {
          kind: 'number', dp: 1, unit: 'points', tol: 0.12, stem: `The standard error of measurement of a score is ${fixed(e, 1)} points.`, ask: 'By how much must the score of one patient change before it is more than measurement error (1.96 × √2 × SEM)?', answer: out, given: { e },
          slips: [{ value: 1.96 * e, say: 'A change has two readings, each with its error. That is where √2 comes from.' }],
          solution: [`1.96 × 1.414 × ${fixed(e, 1)} = ${fixed(out, 1)} points. A smaller change in one patient may be noise. Means of groups can move by much less and still be real.`],
        };
      },
    },
    {
      id: 'spread', depth: 'advanced', make: (d) => {
        const a = d.pick([['0.95', '0.62'], ['0.93', '0.58'], ['0.96', '0.66']]);
        const O = ['The staff differ less from each other, so the same error weighs more', 'The device wears out with use', 'The staff were measured by less careful nurses', 'An ICC may not be used for healthy people'];
        return { kind: 'choice', stem: `The same nurses measure blood pressure with the same device. The ICC is ${a[0]} in patients from the whole hospital and ${a[1]} in young, healthy staff. The error of a single reading is 4 mmHg in both.`, ask: 'Why is the second ICC lower?', options: O, answer: O[0], solution: ['The ICC is the share of the total variation that lies between people. It depends on who was measured. Take it from people like yours, and give the error in units as well.'] };
      },
    },
    {
      id: 'repeated', depth: 'advanced', make: (d) => {
        const n = d.pick([10, 12, 15]), k = d.pick([8, 10]);
        const O = [`The ${n * k} differences are not independent, so the plain limits are wrong`, 'The bias becomes larger with every pair', 'Bland and Altman\'s method needs two hundred patients', 'Nothing: more pairs are always better'];
        return { kind: 'choice', stem: `To compare two thermometers, ${n} patients are each measured ${k} times with both. The analysis uses ${n * k} pairs.`, ask: 'What is the problem?', options: O, answer: O[0], solution: [`There are ${n} patients. Pairs of one patient resemble each other, and the standard deviation of all differences mixes two kinds of variation. Use the method for repeated measurements (Bland and Altman, 1999).`] };
      },
    },
    {
      id: 'limit-error', depth: 'advanced', make: (d) => {
        const s = d.num(3, 8, 1), n = d.pick([30, 48, 75, 108]), out = s * Math.sqrt(3 / n);
        return {
          kind: 'number', dp: 2, unit: 'mmHg', stem: `The differences between two devices have a standard deviation of ${fixed(s, 1)} mmHg in ${n} people.`, ask: 'What is the standard error of a limit of agreement, about √(3 ÷ n) × SD?', answer: out, given: { s, n },
          slips: [{ value: s / Math.sqrt(n), say: 'That is the standard error of the mean difference. A limit is known less well.' }],
          solution: [`√(3 ÷ ${n}) × ${fixed(s, 1)} = ${fixed(out, 2)} mmHg, so the limit is known to within about ± ${fixed(2 * out, 1)} mmHg. Report the interval; with 20 or 30 people it is wide.`],
        };
      },
    },
  ],
};

export default AGREEMENT;
