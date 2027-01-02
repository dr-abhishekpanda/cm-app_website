/* Practice bank: p-values, critical values and what they mean. The studies are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { studentT, chiSquare, fDist, normal } from '../../engine/dist.js';
import { fixed, sig, pValue, count } from '../../engine/format.js';

const SUBS = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', ',': ',' };
export const sub = (x) => String(x).split('').map((c) => SUBS[c] ?? c).join('');
const P = (p) => pValue(p).report;
const verdict = (p) => (p < 0.05 ? `${P(p)}: below 0.05, so statistically significant at the 5% level.` : `${P(p)}: not below 0.05, so not statistically significant at the 5% level.`);

const RIGHT_P = (p) => `If the null hypothesis were true, a result at least this far from it would turn up in ${fixed(100 * p, 0)}% of such studies`;
const STUDIES = [
  ['mean haemoglobin', 'women who took iron tablets for 100 days and women who did not', 'The mean haemoglobin is the same in both groups'],
  ['the proportion of low-birth-weight babies', 'mothers who chew tobacco and mothers who do not', 'The proportion of low-birth-weight babies is the same in both groups'],
  ['the cure rate', 'patients on daily and on weekly treatment', 'The cure rate is the same with both treatments'],
  ['mean systolic blood pressure', 'mine workers and office workers', 'The mean systolic blood pressure is the same in both groups'],
];

export const P_VALUES = {
  id: 'p-values', stage: 'analyse', version: 1, title: 'p-Values, Critical Values and Degrees of Freedom',
  lede: 'What a p-value says and what it does not, degrees of freedom, critical values, and many tests at once. Use tables, a calculator or the p-value tool.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'meaning', depth: 'basic', make: (d) => {
        const p = d.pick([0.02, 0.03, 0.04, 0.12, 0.21]);
        return {
          kind: 'choice', stem: `A trial compares two treatments and reports p = ${p}.`, ask: 'What does this p-value mean?',
          options: [RIGHT_P(p), `The null hypothesis has a ${fixed(100 * p, 0)}% chance of being true`, `There is a ${fixed(100 - 100 * p, 0)}% chance that the new treatment works`, `The result happened by chance with a probability of ${fixed(100 * p, 0)}%`], answer: RIGHT_P(p),
          solution: ['A p-value is worked out on the assumption that the null hypothesis is true. It is a statement about the data under that assumption, and cannot be a probability of the assumption itself.'],
        };
      },
    },
    {
      id: 'null', depth: 'basic', make: (d) => {
        const [what, who, right] = d.pick(STUDIES);
        return {
          kind: 'choice', stem: `A study compares ${what} between ${who}.`, ask: 'What is the null hypothesis?', options: [right, `${right.replace(' is the same', ' differs').replace('in both groups', 'between the groups').replace('with both treatments', 'between the treatments')}`, 'The sample is large enough to find a difference', 'The two samples give exactly the same figure'], answer: right,
          solution: ['The null hypothesis states no difference in the populations. The samples will differ a little even when it is true: the test asks whether they differ by more than chance would explain.'],
        };
      },
    },
    {
      id: 'zero', depth: 'basic', make: (d) => {
        const sw = d.pick(['SPSS', 'Jamovi', 'a spreadsheet']);
        return {
          kind: 'choice', stem: `The output of ${sw} shows p = 0.000.`, ask: 'How should the paper give it?', options: ['p < 0.001', 'p = 0.000', 'p = 0', 'p < 0.05'], answer: 'p < 0.001',
          why: { 'p = 0.000': 'A probability of exactly zero is impossible here: the software has only run out of decimals.', 'p = 0': 'A probability of exactly zero is impossible here: the software has only run out of decimals.', 'p < 0.05': 'True, but it hides how small the value is.' },
          solution: ['The software shows three decimals. The value is smaller than 0.0005, and journals ask for p < 0.001.'],
        };
      },
    },
    {
      id: 'z-band', depth: 'basic', make: (d) => {
        const z = d.pick([1.2, 1.5, 1.75, 2.1, 2.2, 2.4, 2.7, 2.9, 3.1, 3.6, 4.2]), p = normal.twoSided(z);
        const O = ['More than 0.05', 'Between 0.01 and 0.05', 'Between 0.001 and 0.01', 'Less than 0.001'];
        return {
          kind: 'choice', keep: true, stem: `A large survey compares two proportions, and the test gives z = ${fixed(z, 2)}. The two-sided critical values of z are 1.96 for 5%, 2.58 for 1% and 3.29 for 0.1%.`, ask: 'Where does the two-sided p-value lie?', options: O, answer: p > 0.05 ? O[0] : p > 0.01 ? O[1] : p > 0.001 ? O[2] : O[3],
          solution: [`${fixed(z, 2)} is ${z < 1.96 ? 'below 1.96' : z < 2.58 ? 'between 1.96 and 2.58' : z < 3.29 ? 'between 2.58 and 3.29' : 'above 3.29'}. The exact value is ${sig(p, 3)}.`],
        };
      },
    },
    {
      id: 'nonsig', depth: 'basic', make: (d) => {
        const n = d.pick([18, 22, 24]), p = d.pick([0.09, 0.14, 0.21, 0.32]);
        const O = ['The study has not shown a difference, and it may have been too small to show one', 'The two drugs are equally effective', 'The new drug is worse than the old one', `The new drug works in ${fixed(100 * p, 0)}% of patients`];
        return {
          kind: 'choice', stem: `A trial with ${n} patients in each group finds that a new drug lowers blood pressure by 5 mmHg more than the old one, p = ${p}.`, ask: 'Which conclusion is right?', options: O, answer: O[0],
          solution: ['Absence of evidence is not evidence of absence. The 95% confidence interval would show how large a difference is still possible.'],
        };
      },
    },
    {
      id: 'tiny', depth: 'basic', make: (d) => {
        const n = d.step(40000, 90000, 10000), diff = d.pick([0.04, 0.05, 0.06]);
        const O = ['The difference is real but too small to matter to a patient', 'The difference is large, because p is small', 'The study is too large for its result to be trusted', 'The null hypothesis has been proved'];
        return {
          kind: 'choice', stem: `In a survey of ${count(n)} women the mean haemoglobin of two groups differs by ${diff} g/dL, p < 0.001.`, ask: 'What is the best reading?', options: O, answer: O[0],
          solution: ['A small p-value says that chance alone is an unlikely explanation. It says nothing about size: look at the difference itself and its confidence interval.'],
        };
      },
    },
    {
      id: 'df-table', depth: 'basic', make: (d) => {
        const r = d.int(2, 4), c = d.int(2, 5), df = (r - 1) * (c - 1);
        return {
          kind: 'number', exact: true, label: 'Degrees of freedom', stem: `A chi-square test of association uses a table with ${r} rows and ${c} columns.`, ask: 'How many degrees of freedom does it have?', answer: df, given: { r, c },
          slips: [{ value: r * c, say: 'That is the number of cells.' }, { value: r * c - 1, say: 'That would be right for a goodness-of-fit test. For association it is (rows − 1)(columns − 1).' }],
          solution: [`df = (rows − 1)(columns − 1) = (${r} − 1)(${c} − 1) = ${df}.`],
        };
      },
    },
    {
      id: 'df-t', depth: 'basic', make: (d) => {
        const paired = d.yes(), n1 = d.int(12, 30), n2 = d.int(12, 30);
        return paired ? {
          kind: 'number', exact: true, label: 'Degrees of freedom', stem: `The weight of ${n1} children is measured before and after a feeding programme and compared with a paired t-test.`, ask: 'How many degrees of freedom does the test have?', answer: n1 - 1, given: { paired: 1, n1, n2 },
          slips: [{ value: 2 * n1 - 2, say: 'The two weights belong to the same child, so count the pairs.' }, { value: 2 * n1 - 1, say: 'Count the pairs, not the weights.' }],
          solution: [`The test works on ${n1} differences, one for each child: df = ${n1} − 1 = ${n1 - 1}.`],
        } : {
          kind: 'number', exact: true, label: 'Degrees of freedom', stem: `A Student t-test with equal variances compares ${n1} cases with ${n2} controls.`, ask: 'How many degrees of freedom does the test have?', answer: n1 + n2 - 2, given: { paired: 0, n1, n2 },
          slips: [{ value: n1 + n2 - 1, say: 'Each group has its own mean, so two are taken off.' }],
          solution: [`df = n₁ + n₂ − 2 = ${n1} + ${n2} − 2 = ${n1 + n2 - 2}.`],
        };
      },
    },
    {
      id: 'ci-null', depth: 'basic', make: (d) => {
        const inside = d.yes(), lo = inside ? d.num(0.71, 0.93, 2) : d.num(1.08, 1.32, 2), hi = d.num(1.45, 2.3, 2);
        const O = ['p is above 0.05', 'p is below 0.05', 'p is exactly 0.05', 'Nothing can be said about p'];
        return {
          kind: 'choice', keep: true, stem: `A cohort study gives a relative risk with a 95% confidence interval from ${fixed(lo, 2)} to ${fixed(hi, 2)}.`, ask: 'What does the interval say about the two-sided p-value?', options: O, answer: inside ? O[0] : O[1],
          solution: [`A relative risk of 1 means no difference. The interval ${inside ? 'includes 1, so the test at the 5% level is not significant' : 'leaves out 1, so the test at the 5% level is significant'}. For a difference the value to look for would be 0.`],
        };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'paired-p', depth: 'intermediate', make: (d) => {
        const n = d.int(8, 30), t = d.num(1.4, 3.6, 2), p = studentT.twoSided(t, n - 1);
        return {
          kind: 'p', stem: `A paired t-test on the knowledge scores of ${n} ASHAs before and after a malaria training gives t = ${fixed(t, 2)}.`, ask: 'What is the two-sided p-value?', answer: p, given: { t, df: n - 1 },
          slips: [{ value: p / 2, say: 'That is the area of one tail. A two-sided p-value counts both.' }],
          solution: [`Pairs: df = ${n} − 1 = ${n - 1}.`, `p = 2 × P(T${sub(n - 1)} ≥ ${fixed(t, 2)}) = ${sig(p, 4)}.`, verdict(p)],
        };
      },
    },
    {
      id: 'chi-p', depth: 'intermediate', make: (d) => {
        const r = d.int(2, 3), c = d.int(2, 4), x = d.num(1.5, 14, 2), df = (r - 1) * (c - 1), p = chiSquare.sf(x, df);
        return {
          kind: 'p', stem: `A ${r} × ${c} table of nutritional status by social group in a family survey gives χ² = ${fixed(x, 2)}.`, ask: 'What is the p-value?', answer: p, given: { x, df },
          slips: [{ value: 2 * p, say: 'The chi-square test uses the upper tail only: do not double it.' }],
          solution: [`df = (${r} − 1)(${c} − 1) = ${df}.`, `p = P(χ²${sub(df)} ≥ ${fixed(x, 2)}) = ${sig(p, 4)}.`, verdict(p)],
        };
      },
    },
    {
      id: 'f-p', depth: 'intermediate', make: (d) => {
        const k = d.int(3, 4), m = d.int(10, 30), F = d.num(1.2, 5.5, 2), d1 = k - 1, d2 = k * m - k, p = fDist.sf(F, d1, d2);
        return {
          kind: 'p', stem: `A one-way ANOVA compares the mean haemoglobin of pregnant women in ${k} blocks, ${m} women in each, and gives F = ${fixed(F, 2)}.`, ask: 'What is the p-value?', answer: p, given: { F, d1, d2 },
          solution: [`df between = ${k} − 1 = ${d1}; df within = ${k * m} − ${k} = ${d2}.`, `p = P(F${sub(`${d1},${d2}`)} ≥ ${fixed(F, 2)}) = ${sig(p, 4)}.`, verdict(p)],
        };
      },
    },
    {
      id: 'z-p', depth: 'intermediate', make: (d) => {
        const z = d.num(1.1, 3.4, 2), p = normal.twoSided(z);
        return {
          kind: 'p', stem: `A large survey compares two proportions and the test gives z = ${fixed(z, 2)}.`, ask: 'What is the two-sided p-value?', answer: p, given: { z },
          slips: [{ value: p / 2, say: 'That is the area of one tail. A two-sided p-value counts both.' }],
          solution: [`p = 2 × P(Z ≥ ${fixed(z, 2)}) = ${sig(p, 4)}.`, verdict(p)],
        };
      },
    },
    {
      id: 'crit-t', depth: 'intermediate', make: (d) => {
        const n1 = d.int(6, 25), n2 = d.int(6, 25), a = d.pick([0.05, 0.01]), df = n1 + n2 - 2, c = studentT.isf(a / 2, df);
        return {
          kind: 'number', dp: 3, tol: 0.006, rel: 0.003, label: 'Critical value', stem: `A Student t-test with equal variances compares ${n1} cases with ${n2} controls.`, ask: `What value must |t| reach for p < ${a} (two-sided)?`, answer: c, given: { a, df },
          slips: [{ value: studentT.isf(a, df), say: `That is the one-sided value. For a two-sided test put ${a / 2} in each tail.` }],
          solution: [`df = ${n1} + ${n2} − 2 = ${df}.`, `t${sub(df)} with ${a / 2} in each tail = ${fixed(c, 3)}.`],
        };
      },
    },
    {
      id: 'sided', depth: 'intermediate', make: (d) => {
        const p = d.pick([0.062, 0.074, 0.084, 0.091]);
        const O = [`Keep the two-sided test and report p = ${p}`, `Report the one-sided p of ${fixed(p / 2, 3)}, because the drug did better`, 'Report whichever is smaller, with a footnote', 'Drop the p-value from the paper'];
        return {
          kind: 'choice', stem: `The protocol planned a two-sided test. The new drug did better, with p = ${p}. A colleague suggests a one-sided test, which gives ${fixed(p / 2, 3)}.`, ask: 'What should you do?', options: O, answer: O[0],
          solution: ['The number of sides is fixed before the data are seen. Changing it afterwards halves the p-value and doubles the chance of a false positive. Report the planned test, the effect and its confidence interval.'],
        };
      },
    },
    {
      id: 'report', depth: 'intermediate', make: (d) => {
        const m = d.num(0.5, 0.9, 1), lo = d.num(0.1, 0.3, 1), hi = Number((2 * m - lo).toFixed(1)), p = d.pick([0.012, 0.018, 0.024, 0.031]);
        const right = `Mean difference ${fixed(m, 1)} g/dL (95% CI ${fixed(lo, 1)} to ${fixed(hi, 1)}), p = ${p}`;
        return {
          kind: 'choice', stem: 'The results section of a paper on iron tablets needs one sentence for the main comparison.', ask: 'Which version tells the reader most?', options: [right, 'The difference was statistically significant (p < 0.05)', `The groups differed (p = ${p})`, 'The difference was highly significant'], answer: right,
          solution: ['Give the size of the effect, its confidence interval and the exact p-value. The word "significant" alone hides all three.'],
        };
      },
    },
    {
      id: 'same-p', depth: 'intermediate', make: (d) => {
        const p = d.pick([0.048, 0.049]), q = d.pick([0.051, 0.052, 0.053]);
        const O = ['They give almost the same evidence', 'The first shows an effect and the second shows none', 'The second trial has failed', 'The first is twice as reliable as the second'];
        return {
          kind: 'choice', stem: `Two trials of the same size study the same drug. One gives p = ${p}, the other p = ${q}.`, ask: 'How do the two results compare?', options: O, answer: O[0],
          solution: ['The line at 0.05 is a convention. Values just above and just below it describe nearly the same evidence; the effects and their confidence intervals show this at a glance.'],
        };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'family', depth: 'advanced', make: (d) => {
        const k = d.pick([3, 5, 6, 8, 10, 12, 15, 20]), p = 100 * (1 - 0.95 ** k);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `A thesis tests ${k} independent outcomes, each at the 5% level. Suppose that the treatment has no effect on any of them.`, ask: 'What is the chance of at least one significant result?', answer: p, given: { k },
          slips: [{ value: 5 * k, say: 'Adding up the 5% chances counts studies with two false positives twice. Take 1 minus the chance of none.' }],
          solution: [`Chance of no false positive: 0.95^${k} = ${fixed(0.95 ** k, 3)}. Chance of at least one: 1 − ${fixed(0.95 ** k, 3)} = ${fixed(p, 0)}%.`],
        };
      },
    },
    {
      id: 'bonferroni', depth: 'advanced', make: (d) => {
        const k = d.pick([3, 4, 5, 6, 8, 10]), p = d.pick([0.004, 0.006, 0.009, 0.012, 0.02]), out = Math.min(1, p * k);
        return {
          kind: 'number', dp: 3, tol: 0.0006, label: 'Adjusted p-value', stem: `An ANOVA is followed by ${k} pairwise comparisons. The smallest p-value is ${p}.`, ask: 'What is this p-value after the Bonferroni correction?', answer: out, given: { k, p },
          slips: [{ value: 0.05 / k, say: 'That is the new threshold. The adjusted p-value multiplies p by the number of tests.' }],
          solution: [`${p} × ${k} = ${fixed(out, 3)}, to be compared with 0.05. It is the same as comparing ${p} with 0.05 ÷ ${k} = ${sig(0.05 / k, 3)}.`],
        };
      },
    },
    {
      id: 'holm', depth: 'advanced', make: (d) => {
        const p = [d.num(0.002, 0.009, 3), d.num(0.011, 0.019, 3), d.num(0.021, 0.039, 3), d.num(0.05, 0.3, 2)], a1 = Math.min(1, 4 * p[0]), a2 = Math.min(1, Math.max(a1, 3 * p[1]));
        return {
          kind: 'number', dp: 3, tol: 0.0006, label: 'Adjusted p-value', stem: `Four outcomes give p = ${d.shuffle(p).join(', ')}.`, ask: `What is the Holm-adjusted p-value of the outcome with p = ${p[1]}?`, answer: a2, given: { p, at: 1 },
          slips: [{ value: 4 * p[1], say: 'That is the Bonferroni correction. Holm multiplies the second smallest by 3.' }],
          solution: [`Order the values. The smallest is multiplied by 4: ${p[0]} × 4 = ${fixed(a1, 3)}. The second is multiplied by 3: ${p[1]} × 3 = ${fixed(3 * p[1], 3)}, and may not fall below the one before it.`, `Adjusted p = ${fixed(a2, 3)}. Holm controls the same error as Bonferroni and loses less power.`],
        };
      },
    },
    {
      id: 'false-share', depth: 'advanced', make: (d) => {
        const prior = d.pick([5, 10, 20, 25]), power = d.pick([50, 80, 90]), tp = prior * power / 100, fp = (100 - prior) * 0.05, out = (100 * fp) / (tp + fp);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, rel: 0.01, stem: `In a field of research ${prior}% of the ideas tested are true. Studies have a power of ${power}% and test at the 5% level.`, ask: 'What share of the significant results is false?', answer: out, given: { prior, power },
          slips: [{ value: 5, say: '5% of the tests of a wrong idea come out significant. The question starts from the significant results.' }],
          solution: [`Of 100 ideas, ${prior} are true and ${fixed(tp, 1)} of these come out significant; ${100 - prior} are not, and ${fixed(fp, 2)} of these come out significant too.`, `False share: ${fixed(fp, 2)} ÷ (${fixed(tp, 1)} + ${fixed(fp, 2)}) = ${fixed(out, 0)}%.`],
        };
      },
    },
    {
      id: 'p-from-ci', depth: 'advanced', make: (d) => {
        const est = d.num(1.25, 1.9, 2), se = d.num(0.12, 0.3, 3), lo = Number(Math.exp(Math.log(est) - 1.96 * se).toFixed(2)), hi = Number(Math.exp(Math.log(est) + 1.96 * se).toFixed(2));
        const s2 = (Math.log(hi) - Math.log(lo)) / 3.92, z = Math.log(est) / s2, p = normal.twoSided(z);
        return {
          kind: 'p', stem: `A paper gives an odds ratio of ${fixed(est, 2)} with a 95% confidence interval of ${fixed(lo, 2)} to ${fixed(hi, 2)}, and no p-value.`, ask: 'What was the two-sided p-value?', answer: p, given: { est, lo, hi }, rel: 0.05,
          solution: [`Ratios are worked out on the logarithmic scale. SE = (ln ${fixed(hi, 2)} − ln ${fixed(lo, 2)}) ÷ 3.92 = ${fixed(s2, 3)}.`, `z = ln ${fixed(est, 2)} ÷ ${fixed(s2, 3)} = ${fixed(z, 2)}, which gives ${P(p)} (Altman and Bland, 2011).`],
        };
      },
    },
    {
      id: 'two-estimates', depth: 'advanced', make: (d) => {
        const a = d.num(4.5, 8, 1), b = d.num(1.5, 3.4, 1), sa = d.num(1.6, 2.4, 1), sb = d.num(1.6, 2.4, 1), z = (a - b) / Math.hypot(sa, sb);
        return {
          kind: 'number', dp: 2, label: 'z', stem: `A drug lowers blood pressure by ${fixed(a, 1)} mmHg in men (SE ${fixed(sa, 1)}, ${P(normal.twoSided(a / sa))}) and by ${fixed(b, 1)} mmHg in women (SE ${fixed(sb, 1)}, ${P(normal.twoSided(b / sb))}).`, ask: 'Calculate z for the test that the effect differs between men and women.', answer: z, given: { a, b, sa, sb }, rel: 0.012,
          slips: [{ value: (a - b) / (sa + sb), say: 'Standard errors do not add up: take the square root of the sum of their squares.' }],
          solution: [`Difference ${fixed(a, 1)} − ${fixed(b, 1)} = ${fixed(a - b, 1)}; SE = √(${fixed(sa, 1)}² + ${fixed(sb, 1)}²) = ${fixed(Math.hypot(sa, sb), 2)}; z = ${fixed(z, 2)}, ${P(normal.twoSided(z))}.`, `Significant in one group and not in the other is no proof that the groups differ. Test the difference itself.`],
        };
      },
    },
    {
      id: 'looks', depth: 'advanced', make: (d) => {
        const step = d.pick([10, 20, 25]);
        const O = ['The chance of a false positive is well above 5%', 'The chance of a false positive stays at 5%', 'The study has too much power', 'The confidence interval becomes too wide'];
        return {
          kind: 'choice', stem: `An investigator tests the data after every ${step} patients and stops as soon as p falls below 0.05.`, ask: 'What is wrong with this plan?', options: O, answer: O[0],
          solution: ['Every look is another chance for a false alarm, and the trial ends at the first one. Interim analyses are planned in advance, with stopping limits such as those of O\'Brien and Fleming that keep the overall error at 5%.'],
        };
      },
    },
  ],
};

export default P_VALUES;
