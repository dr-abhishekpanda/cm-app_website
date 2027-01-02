/* Practice bank: certainty of evidence (GRADE). The reviews are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';

const LEVEL = ['High', 'Moderate', 'Low', 'Very low'];
const REASON = ['Risk of bias', 'Inconsistency', 'Indirectness', 'Imprecision', 'Publication bias'];
const one = (n) => `${n} ${n === 1 ? 'level' : 'levels'}`;

export const GRADE_BANK = {
  id: 'grade', stage: 'synthesise', version: 1, title: 'Certainty of Evidence (GRADE)',
  lede: 'How sure can we be of an effect, and how is this said so that a reader understands it?',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'two-things', depth: 'basic', make: (d) => {
        const O = ['The effect may be large, and we are not at all sure of it', 'The effect is large, and proven', 'The effect is small', 'The drug should not be used'];
        return { kind: 'choice', stem: `A review finds that a drug ${d.pick(['halves', 'more than halves'])} the risk of ${d.pick(['a relapse', 'an infection', 'a fracture'])}. The certainty of the evidence is very low.`, ask: 'What does this mean?', options: O, answer: O[0], solution: ['Two things, and neither follows from the other: how large the effect seems, and how far the evidence can be trusted. Say both, in this order.'] };
      },
    },
    {
      id: 'start', depth: 'basic', make: (d) => {
        const [k, stem] = d.pick([[0, 'Seven randomised trials compare two treatments.'], [2, 'Six cohort studies compare people who chose a treatment with people who did not. No tool has judged their confounding yet.'], [2, 'Four case-control studies ask whether a drug causes bleeding. No tool has judged their confounding yet.']]);
        return { kind: 'choice', keep: true, stem, ask: 'At which level does the rating start?', options: LEVEL, answer: LEVEL[k], solution: [k === 0 ? 'Chance made the groups alike, so the evidence starts at high. Five reasons can take it down.' : 'Without randomisation the groups may differ from the beginning, so it starts at low. If each study is judged with ROBINS-I, it starts at high, and the confounding then takes levels off.'] };
      },
    },
    {
      id: 'levels', depth: 'basic', make: (d) => {
        const a = d.pick(REASON.slice(0, 2)), b = d.pick(REASON.slice(2, 4)), x = d.pick([0, 1]), y = d.pick([1, 2]), off = x + y;
        return { kind: 'choice', keep: true, stem: `The evidence comes from randomised trials. The reviewers take off ${x ? `${one(x)} for ${a.toLowerCase()} and ` : ''}${one(y)} for ${b.toLowerCase()}.`, ask: 'How certain is the evidence?', options: LEVEL, answer: LEVEL[Math.min(3, off)], solution: [`High, less ${one(off)}: ${LEVEL[Math.min(3, off)].toLowerCase()}. Give the reason for each level in a footnote, so that a reader can disagree.`] };
      },
    },
    {
      id: 'reason', depth: 'basic', make: (d) => {
        const [k, stem] = d.pick([
          [0, 'In five of six trials the doctors knew who would get what, and a third of the patients were lost.'],
          [1, 'In three trials the drug halves the deaths, and in two it raises them. Nobody can explain it.'],
          [2, 'The question is about children. All trials were done in adults.'],
          [2, 'The question is about heart attacks. The trials measured cholesterol.'],
          [3, 'Only 11 deaths occurred in all trials together. The interval runs from 70% fewer to 60% more.'],
          [4, 'Eight small trials were found, all paid by the maker and all favourable. Four others stand in the registry without results.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'For which reason should the rating go down?', options: REASON, answer: REASON[k], solution: [['How the studies were done.', 'The studies disagree, and nobody knows why.', 'The studies answer a question that is a little different from yours.', 'There are too few people or events, and the interval is wide.', 'What was not published is missing from the picture.'][k]] };
      },
    },
    {
      id: 'meaning', depth: 'basic', make: (d) => {
        const M = ['The true effect is very likely close to the estimate', 'The true effect is probably close to the estimate, but it could be quite different', 'The true effect may be quite different from the estimate', 'The true effect is likely to be quite different from the estimate'], k = d.int(0, 3);
        return { kind: 'choice', keep: true, stem: `A table rates the certainty of an effect as "${LEVEL[k].toLowerCase()}".`, ask: 'What is meant?', options: M, answer: M[k], solution: ['It speaks of how far the truth may be from the estimate. It is no mark for the authors, and it does not say whether the treatment is good.'] };
      },
    },
    {
      id: 'words', depth: 'basic', make: (d) => {
        const W = ['Zinc shortens diarrhoea', 'Zinc probably shortens diarrhoea', 'Zinc may shorten diarrhoea', 'It is very uncertain whether zinc shortens diarrhoea'], k = d.int(0, 3);
        return { kind: 'choice', keep: true, stem: `Children with zinc are well a day earlier. The certainty of the evidence is ${LEVEL[k].toLowerCase()}.`, ask: 'Which sentence fits?', options: W, answer: W[k], solution: ['High: does. Moderate: probably. Low: may. Very low: very uncertain. These words were agreed upon so that everybody hears the same (Santesso and colleagues, 2020).'] };
      },
    },
    {
      id: 'each-outcome', depth: 'basic', make: (d) => {
        const O = ['One rating for each outcome', 'One rating for the whole review', 'One rating for each study', 'One rating for each author'];
        return { kind: 'choice', stem: `A review of a drug for ${d.pick(['malaria', 'asthma', 'epilepsy'])} reports deaths, days in hospital and vomiting.`, ask: 'How many ratings does it need?', options: O, answer: O[0], solution: ['Deaths may rest on large, sound trials, and vomiting on two small ones in which nobody was blind. A single rating would be wrong for both.'] };
      },
    },
    {
      id: 'absolute', depth: 'basic', make: (d) => {
        const rr = d.pick([0.5, 0.6, 0.7, 0.75, 0.8]), b = d.pick([20, 40, 60, 100, 160, 200]);
        return {
          kind: 'number', dp: 0, tol: 0.51, unit: 'fewer', label: 'Fewer per 1,000', stem: `Risk ratio for death: ${fixed(rr, 2)}. Without the treatment ${b} of 1,000 patients die.`, ask: 'How many fewer deaths are there among 1,000 treated patients?', answer: b * (1 - rr), given: { rr, b },
          slips: [{ value: b * rr, say: 'So many still die. The table wants the difference.' }, { value: 100 * (1 - rr), say: 'That is the relative reduction in per cent.' }],
          solution: [`With the treatment: ${b} × ${fixed(rr, 2)} = ${fixed(b * rr, 0)}. ${b} − ${fixed(b * rr, 0)} = ${fixed(b * (1 - rr), 0)} fewer per 1,000. People decide by such numbers, and GRADE rates them.`],
        };
      },
    },
    {
      id: 'not-the-p', depth: 'basic', make: (d) => {
        const O = ['No: the p-value does not know how the trials were done', 'Yes: p is far below 0.05', 'Yes, if there are at least three trials', 'No: it has to be below 0.0001'];
        return { kind: 'choice', stem: `Three trials, all poorly randomised, together show a benefit with p = ${d.pick(['0.001', '0.002', '0.0004'])}.`, ask: 'Is the certainty of this evidence high?', options: O, answer: O[0], solution: ['A small p-value excludes chance. It does not exclude a biased comparison, missing studies or the wrong patients. Large and biased gives very small p-values.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'two-risks', depth: 'intermediate', make: (d) => {
        const rr = d.pick([0.6, 0.7, 0.75, 0.8]), lo = d.pick([10, 20, 40]), hi = d.pick([200, 240, 300]);
        return {
          kind: 'number', dp: 0, tol: 0.51, unit: 'more', label: 'More prevented per 1,000', stem: `A treatment has the same risk ratio of ${fixed(rr, 2)} everywhere. Of 1,000 patients at low risk ${lo} die without it, of 1,000 at high risk ${hi}.`, ask: 'How many more deaths does it prevent among 1,000 patients at high risk than among 1,000 at low risk?', answer: (hi - lo) * (1 - rr), given: { rr, lo, hi },
          slips: [{ value: hi * (1 - rr), say: 'That is for the high risk alone. Take off what it prevents at low risk.' }, { value: 0, say: 'The relative effect is the same, the absolute effect is not.' }],
          solution: [`High: ${hi} × ${fixed(1 - rr, 2)} = ${fixed(hi * (1 - rr), 0)}. Low: ${lo} × ${fixed(1 - rr, 2)} = ${fixed(lo * (1 - rr), 0)}. Difference ${fixed((hi - lo) * (1 - rr), 0)}. One ratio, two rows in the table, and perhaps two recommendations.`],
        };
      },
    },
    {
      id: 'upper-limit', depth: 'intermediate', make: (d) => {
        const b = d.pick([80, 100, 150, 200]), lo = d.pick([0.5, 0.6, 0.7]), hi = d.pick([1.1, 1.2, 1.3]);
        return {
          kind: 'number', dp: 0, tol: 0.51, unit: 'more', label: 'More per 1,000, at most', stem: `Risk ratio 0.85 (95% CI ${fixed(lo, 1)} to ${fixed(hi, 1)}). Without the treatment ${b} of 1,000 people have the event.`, ask: 'How many more events per 1,000 does the upper limit allow?', answer: b * (hi - 1), given: { b, hi },
          slips: [{ value: b * hi, say: 'That is the number with the treatment. How many more is that than without it?' }, { value: b * (1 - lo), say: 'That is the lower limit: so many fewer at best.' }],
          solution: [`${b} × ${fixed(hi, 1)} = ${fixed(b * hi, 0)}, or ${fixed(b * (hi - 1), 0)} more. At the other end: ${fixed(b * (1 - lo), 0)} fewer. An interval from so much good to so much harm is a reason to go down for imprecision.`],
        };
      },
    },
    {
      id: 'imprecise', depth: 'intermediate', make: (d) => {
        const m = d.pick([10, 15, 20]), cross = d.yes(), a = m + d.pick([12, 20, 30]), b = cross ? m - d.pick([4, 7, 9]) : m + d.pick([2, 4, 6]);
        const O = ['Yes: it crosses the smallest benefit that matters', 'No: it lies wholly on the side that matters', 'Yes: it does not include zero', 'No: it is narrow for a percentage'];
        return { kind: 'choice', stem: `The patients say that a treatment is worth its trouble if it prevents at least ${m} events per 1,000. The pooled result: ${Math.round((a + b) / 2)} fewer per 1,000 (95% CI ${a} fewer to ${b} fewer).`, ask: 'Is this a reason to rate down for imprecision?', options: O, answer: O[cross ? 0 : 1], solution: [cross ? `The truth may be ${b} fewer, which would not be worth it, or ${a} fewer, which would. Zero is not the only line that counts.` : `Even ${b} fewer is more than ${m}. Whichever end is true, the decision stays the same.`] };
      },
    },
    {
      id: 'large-few', depth: 'intermediate', make: (d) => {
        const n = d.pick([180, 240, 320]), need = d.pick([1800, 2400, 3200]);
        const O = ['Rate down for imprecision: the effect is improbably large, and rests on few people', 'Keep the rating: the interval excludes no effect', 'Rate up, as the effect is large', 'Rate down for indirectness'];
        return { kind: 'choice', stem: `Three small trials with ${n} patients in all: risk ratio 0.40 (95% CI 0.20 to 0.80). One good trial would need about ${count(need)} patients to find a reduction of 25%.`, ask: 'What do you do?', options: O, answer: O[0], solution: ['Early, small trials often show effects that later ones do not. GRADE asks whether there are as many people as one sound trial would need, the optimal information size (Guyatt and colleagues, 2011).'] };
      },
    },
    {
      id: 'indirect', depth: 'intermediate', make: (d) => {
        const O = ['The trials compared each drug with placebo, and never with each other', 'The trials had between 200 and 900 patients', 'The trials were done in 2010 and 2019', 'Two of the trials were done in the same town'];
        return { kind: 'choice', stem: `The question is whether drug A is better than drug B for ${d.pick(['migraine', 'scabies', 'worms'])}.`, ask: 'Which of these is a reason to rate down for indirectness?', options: O, answer: O[0], solution: ['The two effects stand side by side, but the patients of the A-trials may differ from those of the B-trials. People, intervention, comparison, outcome: go through PICO, and ask what differs.'] };
      },
    },
    {
      id: 'bias-share', depth: 'intermediate', make: (d) => {
        const w = d.pick([65, 70, 75]);
        const O = ['Use the sound trials alone, or rate the whole down for risk of bias', 'Nothing: the pooled result is significant', 'Rate down for publication bias', 'Give the poor trials twice the weight'];
        return { kind: 'choice', stem: `${w}% of the weight comes from trials at high risk of bias. They show a risk ratio of 0.55, the sound trials one of 0.90.`, ask: 'What is the right step?', options: O, answer: O[0], solution: ['The effect seems to come from the flaws. Ask two things: how much of the weight is at high risk, and do these trials say something different? If both, trust the sound ones.'] };
      },
    },
    {
      id: 'rate-up', depth: 'intermediate', make: (d) => {
        const rr = d.pick([6, 7, 9]), flaw = d.yes();
        const O = ['Yes, by up to two levels', 'No: first the serious flaws count against it', 'No: only randomised trials can be rated up', 'Yes, by four levels'];
        return { kind: 'choice', stem: `Five cohort studies find that ${d.pick(['smokers get lung cancer', 'people who ride without a helmet die of head injuries', 'babies who sleep on their belly die suddenly'])} ${rr} times as often. ${flaw ? 'In four of them confounding was not looked at, and the exposure was asked after the event.' : 'They are well done, and agree with each other.'}`, ask: 'Can the certainty be rated up?', options: O, answer: O[flaw ? 1 : 0], solution: [flaw ? 'Rating up is for sound studies. Where levels have to be taken off, none are added.' : 'An effect of five times or more is hard to explain by confounding alone. A growing effect with a growing dose can add a level as well.'] };
      },
    },
    {
      id: 'table-row', depth: 'intermediate', make: (d) => {
        const b = d.pick([120, 180, 240]), rr = d.pick([0.65, 0.75, 0.85]), w = Math.round(b * rr);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'fewer', label: 'Fewer per 1,000', stem: 'One outcome in a summary of findings table:', table: { columns: ['Outcome', 'Admission'], rows: [['Without the treatment', `${b} per 1,000`], ['With it', `${w} per 1,000`], ['Risk ratio', fixed(rr, 2)], ['Certainty', 'Moderate']] }, ask: 'How many admissions are prevented among 1,000 patients?', answer: b - w, given: { b, w },
          slips: [{ value: w, say: 'So many are still admitted.' }],
          solution: [`${b} − ${w} = ${b - w} fewer per 1,000. In words: the treatment probably lowers the number of admissions, by ${b - w} in 1,000 patients. "Probably" stands for the moderate certainty.`],
        };
      },
    },
    {
      id: 'footnote', depth: 'intermediate', make: (d) => {
        const O = ['The reason for each level that was taken off', 'The p-value', 'The names of the patients', 'The impact factor of the journals'];
        return { kind: 'choice', stem: `A table shows "${d.pick(['Low', 'Very low'])}" beside an outcome, and nothing else.`, ask: 'What is missing?', options: O, answer: O[0], solution: ['For example: "One level down for risk of bias: in four of five trials the patients knew their treatment." Two panels may judge differently. The footnote shows where.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'odds-to-risk', depth: 'advanced', make: (d) => {
        const or = d.pick([0.4, 0.5, 0.6, 0.7]), p = d.pick([0.3, 0.4, 0.5, 0.6]), q = (or * p) / (1 - p + or * p);
        return {
          kind: 'number', dp: 0, tol: 0.6, unit: 'fewer', label: 'Fewer per 1,000', stem: `A review reports an odds ratio of ${fixed(or, 1)}. Without the treatment ${1000 * p} of 1,000 people have the event.`, ask: 'How many fewer per 1,000 is that, with risk = OR × p ÷ (1 − p + OR × p)?', answer: 1000 * (p - q), given: { or, p },
          slips: [{ value: 1000 * p * (1 - or), say: 'That reads the odds ratio as a risk ratio. With common events the two are far apart.' }, { value: 1000 * q, say: 'That is the number with the treatment. The question asks for the difference.' }],
          solution: [`${fixed(or, 1)} × ${fixed(p, 1)} ÷ (${fixed(1 - p, 1)} + ${fixed(or * p, 2)}) = ${fixed(q, 3)}, or ${fixed(1000 * q, 0)} per 1,000. ${1000 * p} − ${fixed(1000 * q, 0)} = ${fixed(1000 * (p - q), 0)} fewer. Read as a risk ratio it would have been ${fixed(1000 * p * (1 - or), 0)}.`],
        };
      },
    },
    {
      id: 'robins', depth: 'advanced', make: (d) => {
        const O = ['At high, and the confounding found by ROBINS-I then takes levels off', 'At low, and the confounding then takes levels off as well', 'At very low', 'It cannot be rated'];
        return { kind: 'choice', stem: `Cohort studies of ${d.pick(['a surgical technique', 'a vaccine in pregnancy', 'a drug for dementia'])} were judged with ROBINS-I.`, ask: 'Where does the rating of this evidence start?', options: O, answer: O[0], solution: ['ROBINS-I measures each study against the ideal trial. To start at low, and to take off levels for confounding again, would punish twice. In most cases one ends at low or very low in any case (Schünemann and colleagues, 2019).'] };
      },
    },
    {
      id: 'no-pool', depth: 'advanced', make: (d) => {
        const O = ['Yes: with the same five reasons, and the range of the results in words', 'No: without a pooled estimate there is nothing to rate', 'Yes, and it is always very low', 'Only if all studies are significant'];
        return { kind: 'choice', stem: `The ${d.pick(['nine', 'six', 'eleven'])} studies of a review differ too much to be pooled.`, ask: 'Can the certainty of the evidence still be rated?', options: O, answer: O[0], solution: ['Describe the smallest and the largest effect, the direction and the number of people, and go through the same questions (Murad and colleagues, 2017). Do not count the significant studies.'] };
      },
    },
    {
      id: 'little-effect', depth: 'advanced', make: (d) => {
        const m = d.pick([10, 15, 20]), a = d.pick([3, 4, 6]), b = d.pick([2, 3, 5]);
        const O = ['That there is little or no difference, with high certainty', 'Nothing, as the result is not significant', 'That the treatment works', 'That more trials are needed before anything can be said'];
        return { kind: 'choice', stem: `The smallest difference that matters is ${m} per 1,000. Large, sound trials find 1 fewer per 1,000 (95% CI ${a} fewer to ${b} more).`, ask: 'What can be concluded?', options: O, answer: O[0], solution: [`The whole interval lies within ${m} either way. So the evidence is precise, and what it says is: it makes little difference. This is an answer, and a useful one.`] };
      },
    },
    {
      id: 'strong-weak', depth: 'advanced', make: (d) => {
        const O = ['A conditional one: many would choose it, and others would not', 'A strong one, as patients need clear words', 'None: with low certainty a panel has to be silent', 'A strong one against the treatment'];
        return { kind: 'choice', stem: `The evidence for a treatment for ${d.pick(['back pain', 'acne', 'knee pain'])} is of low certainty. Its benefit may be small, and it costs time and money.`, ask: 'Which recommendation fits?', options: O, answer: O[0], solution: ['Of 289 strong recommendations of the WHO between 2007 and 2012, 55.5% rested on evidence of low or very low certainty (Alexander and colleagues, 2014). GRADE advises against this, except in a few situations.'] };
      },
    },
    {
      id: 'strong-low', depth: 'advanced', make: (d) => {
        const O = ['Death is near, the treatment may save lives, and there is no better one', 'The experts of the panel are of one mind', 'The treatment is cheap, and sells well', 'The newspapers ask for it'];
        return { kind: 'choice', stem: d.pick(['A panel wants to recommend a treatment strongly, although the evidence is of low certainty.', 'The evidence is of low certainty, and a panel considers a strong recommendation.']), ask: 'In which situation can this be right?', options: O, answer: O[0], solution: ['GRADE names five such situations. In most other cases "we suggest" is more honest than "we recommend". Of 160 strong recommendations on weak evidence, 25 fitted one of the five (Alexander and colleagues, 2016).'] };
      },
    },
    {
      id: 'prevalence', depth: 'advanced', make: (d) => {
        const O = ['At high: the question is how common it is, and surveys answer it', 'At low, as they are not trials', 'At moderate, as a compromise', 'GRADE is for treatments only'];
        return { kind: 'choice', stem: `A review puts together surveys on the prevalence of ${d.pick(['sickle cell disease', 'anaemia in pregnancy', 'hypertension'])}.`, ask: 'Where does the rating of this evidence start?', options: O, answer: O[0], solution: ['To randomise would make no sense here. The five reasons are the same: poor samples, results that differ, the wrong people, too few of them, and surveys that were never published.'] };
      },
    },
    {
      id: 'how-often', depth: 'advanced', make: (d) => {
        const O = ['About 1 in 7', 'About 1 in 2', 'About 9 in 10', 'None'];
        return { kind: 'choice', stem: `Fleming and colleagues (2016) looked at 608 Cochrane reviews with GRADE, and at ${d.pick(['the first primary outcome of each', 'the primary outcome that each of them names first'])}.`, ask: 'How often was the evidence of high certainty?', options: O, answer: O[0], solution: ['13.5% high, 30.8% moderate, 31.7% low and 24% very low. So "low" is no insult: it is the usual state of things, and the reason why more good research is needed.'] };
      },
    },
  ],
};

export default GRADE_BANK;
