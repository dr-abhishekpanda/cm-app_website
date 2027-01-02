/* Practice bank: choosing a test and reading its result. The studies are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { fixed } from '../../engine/format.js';
import { two } from './words.js';

/** The tests, each with what it does in one line: also the reason why it is wrong for another question. */
export const WHAT = {
  'Unpaired t-test': 'It compares the means of two separate groups.',
  'Paired t-test': 'It compares two measurements made on the same people.',
  'One-way ANOVA': 'It compares the means of three or more separate groups.',
  'Repeated-measures ANOVA': 'It compares the means of three or more measurements made on the same people.',
  'Chi-square test': 'It compares proportions between separate groups.',
  "Fisher's exact test": 'It compares proportions between separate groups when the expected counts are small.',
  'McNemar test': 'It compares two yes-or-no answers of the same people.',
  "Cochran's Q test": 'It compares three or more yes-or-no answers of the same people.',
  'Mann-Whitney U test': 'It compares two separate groups by ranks.',
  'Wilcoxon signed-rank test': 'It compares two measurements of the same people by ranks.',
  'Kruskal-Wallis test': 'It compares three or more separate groups by ranks.',
  'Friedman test': 'It compares three or more measurements of the same people by ranks.',
  'Pearson correlation': 'It measures how closely two measurements follow a straight line.',
  'Spearman correlation': 'It measures, by ranks, how steadily one measurement rises or falls with another.',
  'Log-rank test': 'It compares the time to an event between groups.',
};

const which = (d, cases) => {
  const [stem, right, wrong, because] = d.pick(cases);
  return {
    kind: 'choice', stem, ask: 'Which test suits the question?', options: [right, ...wrong], answer: right,
    why: Object.fromEntries(wrong.map((w) => [w, WHAT[w]])), solution: [because, WHAT[right]],
  };
};

const FIRST = [
  ['The haemoglobin of 40 girls who took iron tablets is compared with that of 42 girls who did not. Both histograms are symmetrical.', 'Unpaired t-test', ['Paired t-test', 'Chi-square test', 'McNemar test'], 'The outcome is a measurement, and the two groups are different girls.'],
  ['The mean birth weight of 120 first babies is compared with that of 140 later babies of other mothers.', 'Unpaired t-test', ['Paired t-test', 'Chi-square test', 'Pearson correlation'], 'The outcome is a measurement, and the two groups are different babies.'],
  ['The weight of 35 children is measured before and after three months of a feeding programme. The changes are roughly symmetrical.', 'Paired t-test', ['Unpaired t-test', 'Chi-square test', 'Mann-Whitney U test'], 'Each child is measured twice, so the values come in pairs.'],
  ['The blood pressure of 50 patients is taken before treatment and again after eight weeks. The changes are roughly symmetrical.', 'Paired t-test', ['Unpaired t-test', 'One-way ANOVA', 'McNemar test'], 'Each patient is measured twice, so the values come in pairs.'],
  ['The proportion of low-birth-weight babies is compared between 150 mothers who chew tobacco and 180 who do not.', 'Chi-square test', ['Unpaired t-test', 'McNemar test', 'Pearson correlation'], 'The outcome is a yes or no, and the two groups are different mothers.'],
  ['Vaccination status (full, partial, none) is compared between two districts, with 200 children from each.', 'Chi-square test', ['Unpaired t-test', 'One-way ANOVA', 'Paired t-test'], 'The outcome puts children in groups, and the districts hold different children.'],
  ['The mean systolic blood pressure of adults is compared across four blocks, 50 adults in each.', 'One-way ANOVA', ['Unpaired t-test', 'Chi-square test', 'Repeated-measures ANOVA'], 'The outcome is a measurement, and there are four separate groups.'],
  ['Does blood pressure rise with age? Both are recorded as numbers in 120 adults, and the points lie along a straight line.', 'Pearson correlation', ['Unpaired t-test', 'Chi-square test', 'Paired t-test'], 'There are no groups to compare: two measurements are taken on each person.'],
  ['The same 60 patients say, before and after a health talk, whether they know the warning signs of a stroke (yes or no).', 'McNemar test', ['Chi-square test', 'Paired t-test', 'Unpaired t-test'], 'The outcome is a yes or no, and the same patients answer twice.'],
  ['Hospital stay, with a few very long stays, is compared between 22 patients on one drug and 20 on another.', 'Mann-Whitney U test', ['Paired t-test', 'Chi-square test', 'Wilcoxon signed-rank test'], 'The outcome is strongly skewed, the groups are small, and they hold different patients.'],
];
const MORE = [
  ['Pain is scored from 0 to 10 by 18 patients before and after physiotherapy. The changes are few and skewed.', 'Wilcoxon signed-rank test', ['Mann-Whitney U test', 'Unpaired t-test', 'McNemar test'], 'The same patients score twice, and the scores do not suit a mean.'],
  ['Three villages are compared on the days between the first fever and treatment. The delays are strongly skewed, with 15 patients in each village.', 'Kruskal-Wallis test', ['One-way ANOVA', 'Friedman test', 'Chi-square test'], 'There are three separate groups, small, with a skewed outcome.'],
  ['Twelve patients rate their pain on admission, on day 2 and on day 5.', 'Friedman test', ['Kruskal-Wallis test', 'Wilcoxon signed-rank test', 'One-way ANOVA'], 'The same patients give three scores.'],
  ['The haemoglobin of 40 women is measured in each of the three trimesters. It is roughly normal.', 'Repeated-measures ANOVA', ['One-way ANOVA', 'Paired t-test', 'Kruskal-Wallis test'], 'The same women are measured three times.'],
  ['The same 45 health workers are asked in January, June and December whether they have a bed net (yes or no).', "Cochran's Q test", ['Chi-square test', 'McNemar test', 'Friedman test'], 'A yes-or-no answer is taken three times from the same people.'],
  ['Two of 9 patients on a new drug died, against 6 of 10 on the old drug.', "Fisher's exact test", ['Chi-square test', 'McNemar test', 'Unpaired t-test'], 'With so few patients the expected counts fall below 5.'],
  ['The time from the start of treatment to a relapse is compared between two regimens. Many patients had no relapse by the end of the study.', 'Log-rank test', ['Unpaired t-test', 'Mann-Whitney U test', 'Chi-square test'], 'For many patients only a minimum time is known, so the times are censored.'],
  ['The distance to the PHC (skewed) and the number of antenatal visits are recorded for 90 women.', 'Spearman correlation', ['Pearson correlation', 'Mann-Whitney U test', 'Chi-square test'], 'Two values are recorded for each woman, one skewed and one a small count.'],
];

const PAIRS = { yes: 'Paired: each value has a partner', no: 'Independent: separate people', trio: 'Neither: the design has no groups' };
const PAIRED = [
  ['The blood sugar of 40 patients is measured before and after a change of diet.', 'yes', 'Each patient is compared with himself or herself.'],
  ['Each woman with breast cancer is matched to one woman of the same age and village without it.', 'yes', 'One-to-one matching makes pairs, and the analysis has to keep them.'],
  ['One eye of each patient gets the new drops and the other eye the old drops.', 'yes', 'The two eyes belong to one patient.'],
  ['The dental caries of 30 pairs of brothers is compared, the elder with the younger.', 'yes', 'Brothers share a home and a diet, so their values go together.'],
  ['The haemoglobin of men and of women in a village survey is compared.', 'no', 'No man is linked to a particular woman.'],
  ['The infection rate is compared between patients of two surgical wards.', 'no', 'The wards hold different patients, with no links between them.'],
  ['The marks of students from two medical colleges are compared.', 'no', 'No student of one college is linked to a student of the other.'],
];

export const TESTS = {
  id: 'tests', stage: 'analyse', version: 1, title: 'Choosing and Reading a Test',
  lede: 'Which test suits a question, the working behind the common ones, and what their results allow you to say.',
  items: [
    /* ------------------------------------------------------------ basic */
    { id: 'which', depth: 'basic', make: (d) => which(d, FIRST) },
    { id: 'which-two', depth: 'basic', make: (d) => which(d, FIRST) },
    {
      id: 'paired', depth: 'basic', make: (d) => {
        const [stem, k, because] = d.pick(PAIRED);
        return { kind: 'choice', keep: true, stem, ask: 'Are the two sets of values paired?', options: Object.values(PAIRS), answer: PAIRS[k], solution: [because, k === 'yes' ? 'Use a paired test: paired t, Wilcoxon signed-rank or McNemar.' : 'Use a test for separate groups.'] };
      },
    },
    {
      id: 'expected', depth: 'basic', make: (d) => {
        const a = d.int(18, 45), b = d.int(40, 90), c = d.int(8, 28), e = d.int(50, 110), n = a + b + c + e, x = ((a + b) * (a + c)) / n;
        return {
          kind: 'number', dp: 1, label: 'Expected count', stem: 'A survey compares anaemia in women who sleep under a bed net and women who do not:', table: two('Group', 'No net', 'Net', 'Anaemia', 'No anaemia', a, b, c, e), ask: 'How many women without a net would be expected to have anaemia if the net made no difference?', answer: x, given: { a, b, c, e },
          slips: [{ value: a, say: 'That is the observed count.' }, { value: n / 4, say: 'The expected counts follow the totals of the table. They are not a quarter each.' }],
          solution: [`Expected = row total × column total ÷ grand total = ${a + b} × ${a + c} ÷ ${n} = ${fixed(x, 1)}.`],
        };
      },
    },
    {
      id: 'chi', depth: 'basic', make: (d) => {
        const a = d.int(16, 40), b = d.int(30, 70), c = d.int(10, 30), e = d.int(35, 80), n = a + b + c + e, x = (n * (a * e - b * c) ** 2) / ((a + b) * (c + e) * (a + c) * (b + e));
        const y = (n * Math.max(0, Math.abs(a * e - b * c) - n / 2) ** 2) / ((a + b) * (c + e) * (a + c) * (b + e));
        return {
          kind: 'number', dp: 2, label: 'Chi-square', rel: 0.012, stem: 'Diarrhoea in the past two weeks, by source of drinking water:', table: two('Water', 'Open well', 'Tube well', 'Diarrhoea', 'None', a, b, c, e), ask: 'Calculate the chi-square statistic, without a continuity correction.', answer: x, given: { a, b, c, e },
          slips: [{ value: y, say: "That is the value with Yates's continuity correction." }],
          solution: [`χ² = n(ad − bc)² ÷ (product of the four totals) = ${n} × (${a} × ${e} − ${b} × ${c})² ÷ (${a + b} × ${c + e} × ${a + c} × ${b + e}) = ${fixed(x, 2)}, with 1 degree of freedom.`, `The critical value at 5% is 3.84, so the result is ${x > 3.84 ? '' : 'not '}statistically significant.`],
        };
      },
    },
    {
      id: 'small', depth: 'basic', make: (d) => {
        const e = d.pick([1.8, 2.4, 2.9, 3.3, 3.8, 4.2]);
        return {
          kind: 'choice', stem: `In a 2 × 2 table the smallest expected count is ${e}.`, ask: 'Which test is safest?', options: ["Fisher's exact test", 'Chi-square test without correction', 'Unpaired t-test', 'McNemar test'], answer: "Fisher's exact test",
          why: { 'Unpaired t-test': WHAT['Unpaired t-test'], 'McNemar test': WHAT['McNemar test'], 'Chi-square test without correction': 'The chi-square distribution describes the statistic poorly when an expected count is below 5.' },
          solution: ['In a 2 × 2 table each expected count should be at least 5 for the chi-square test. It is the expected count that matters: an observed count may be small, even 0.'],
        };
      },
    },
    {
      id: 'three-groups', depth: 'basic', make: (d) => {
        const k = d.pick([3, 4]);
        const O = ['One-way ANOVA first, then pairs with a correction', `${(k * (k - 1)) / 2} unpaired t-tests, each at 5%`, 'A chi-square test on the means', 'A paired t-test'];
        return {
          kind: 'choice', stem: `The mean haemoglobin of pregnant women is to be compared across ${k} blocks.`, ask: 'Which plan is right?', options: O, answer: O[0],
          solution: [`Each separate t-test brings its own 5% chance of a false alarm. ANOVA asks one question first: do the ${k} means differ at all?`],
        };
      },
    },
    {
      id: 'r-square', depth: 'basic', make: (d) => {
        const r = d.pick([0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]), neg = d.yes(0.3);
        return {
          kind: 'number', dp: 0, exact: true, unit: '%', stem: `In 140 adults the correlation between ${neg ? 'daily walking and body mass index is r = −' : 'body mass index and blood pressure is r = '}${r}.`, ask: `What share of the variation in ${neg ? 'body mass index' : 'blood pressure'} goes with the other measure?`, answer: Math.round(100 * r * r), given: { r },
          slips: [{ value: 100 * r, say: 'Square the correlation first.' }],
          solution: [`r² = ${r}² = ${fixed(r * r, 2)}, so ${Math.round(100 * r * r)}%. The rest goes with other things and with measurement error.`],
        };
      },
    },
    {
      id: 'direction', depth: 'basic', make: (d) => {
        const r = d.pick([0.62, 0.68, 0.71, 0.77]);
        const O = ['Women who live farther away tend to make fewer visits', 'Distance reduces the visits of every woman', `${fixed(100 * r, 0)}% of women make fewer visits because of the distance`, 'Distance and visits are unrelated, because r is negative'];
        return {
          kind: 'choice', stem: `The correlation between the distance to the PHC and the number of antenatal visits is r = −${r}, p < 0.001.`, ask: 'Which sentence is right?', options: O, answer: O[0],
          solution: ['The minus sign gives the direction: as one rises, the other tends to fall. A correlation describes a tendency in a group. It does not prove a cause, and it is not a percentage of people.'],
        };
      },
    },
    {
      id: 'read', depth: 'basic', make: (d) => {
        const a = d.num(11.2, 11.9, 1), diff = d.num(0.4, 0.8, 1), b = Number((a - diff).toFixed(1)), p = d.pick([0.004, 0.012, 0.02]);
        const O = [`The iron group is higher by ${fixed(diff, 1)} g/dL, more than chance would readily explain`, `Iron raised the haemoglobin of ${fixed(100 - 100 * p, 1)}% of the girls`, 'The two groups are the same, because p is small', `The difference of ${fixed(diff, 1)} g/dL must matter to every girl`];
        return {
          kind: 'choice', stem: `Mean haemoglobin is ${fixed(a, 1)} g/dL in girls given iron and ${fixed(b, 1)} g/dL in girls not given iron; unpaired t-test, p = ${p}.`, ask: 'What does the result say?', options: O, answer: O[0],
          solution: ['Read the size and the direction first, then the p-value. Whether 0.5 g/dL or so matters is a clinical question, and the confidence interval helps to answer it.'],
        };
      },
    },
    /* ----------------------------------------------------- intermediate */
    { id: 'which-more', depth: 'intermediate', make: (d) => which(d, MORE) },
    {
      id: 't-value', depth: 'intermediate', make: (d) => {
        const n1 = d.int(30, 70), n2 = d.int(30, 70), m1 = d.num(11, 12.2, 1), m2 = Number((m1 - d.num(0.4, 1, 1)).toFixed(1)), s1 = d.num(1.1, 1.8, 1), s2 = d.num(1.1, 1.8, 1), se = Math.sqrt(s1 ** 2 / n1 + s2 ** 2 / n2), t = (m1 - m2) / se;
        return {
          kind: 'number', dp: 2, label: 't', rel: 0.012, stem: `Girls given iron: mean haemoglobin ${fixed(m1, 1)} g/dL (SD ${fixed(s1, 1)}, n = ${n1}). Girls not given iron: ${fixed(m2, 1)} (SD ${fixed(s2, 1)}, n = ${n2}).`, ask: "Calculate t with Welch's formula.", answer: t, given: { n1, n2, m1, m2, s1, s2 },
          slips: [{ value: (m1 - m2) / Math.sqrt(s1 ** 2 + s2 ** 2), say: 'Divide each variance by its number of girls before you add them.' }],
          solution: [`SE = √(${fixed(s1, 1)}² ÷ ${n1} + ${fixed(s2, 1)}² ÷ ${n2}) = ${fixed(se, 3)}.`, `t = (${fixed(m1, 1)} − ${fixed(m2, 1)}) ÷ ${fixed(se, 3)} = ${fixed(t, 2)}.`],
        };
      },
    },
    {
      id: 'cohen', depth: 'intermediate', make: (d) => {
        const n = d.step(30, 80, 5), s1 = d.num(8, 13, 0), s2 = d.num(8, 13, 0), diff = d.num(3, 9, 0), sp = Math.sqrt((s1 ** 2 + s2 ** 2) / 2);
        return {
          kind: 'number', dp: 2, label: "Cohen's d", stem: `Two groups of ${n} patients differ in mean blood pressure by ${diff} mmHg. Their standard deviations are ${s1} and ${s2} mmHg.`, ask: "What is Cohen's d?", answer: diff / sp, given: { diff, s1, s2 }, rel: 0.012,
          slips: [{ value: diff / Math.sqrt((s1 ** 2 + s2 ** 2) / n), say: 'That is t, which grows with the sample. An effect size is divided by the standard deviation.' }],
          solution: [`Pooled SD (equal groups) = √[(${s1}² + ${s2}²) ÷ 2] = ${fixed(sp, 2)}.`, `d = ${diff} ÷ ${fixed(sp, 2)} = ${fixed(diff / sp, 2)} standard deviations. Whether ${diff} mmHg matters is easier to judge in mmHg.`],
        };
      },
    },
    {
      id: 'pairs', depth: 'intermediate', make: (d) => {
        const k = d.int(4, 8);
        return {
          kind: 'number', exact: true, label: 'Number of pairs', stem: `An ANOVA across ${k} blocks is significant, and every block is now to be compared with every other.`, ask: 'How many pairs are there?', answer: (k * (k - 1)) / 2, given: { k },
          slips: [{ value: k * (k - 1), say: 'That counts each pair twice.' }, { value: k, say: 'That is the number of blocks.' }],
          solution: [`k(k − 1) ÷ 2 = ${k} × ${k - 1} ÷ 2 = ${(k * (k - 1)) / 2}. With so many pairs a correction such as Tukey's is needed.`],
        };
      },
    },
    {
      id: 'mcnemar', depth: 'intermediate', make: (d) => {
        const a = d.int(12, 30), b = d.int(14, 30), c = d.int(3, 11), e = d.int(8, 25), x = (b - c) ** 2 / (b + c);
        return {
          kind: 'number', dp: 2, label: 'Chi-square', stem: 'The same mothers are asked before and after a session whether they know how to prepare ORS:', table: { columns: ['Before', 'After: knows', 'After: does not'], rows: [['Knew', String(a), String(c)], ['Did not know', String(b), String(e)]] }, ask: 'Calculate the McNemar chi-square, without a continuity correction.', answer: x, given: { b, c },
          slips: [{ value: (Math.abs(b - c) - 1) ** 2 / (b + c), say: 'That is the value with the continuity correction.' }],
          solution: [`Only the mothers who changed count: ${b} learned and ${c} forgot.`, `χ² = (${b} − ${c})² ÷ (${b} + ${c}) = ${fixed(x, 2)}, with 1 degree of freedom.`],
        };
      },
    },
    {
      id: 'f-table', depth: 'intermediate', make: (d) => {
        const k = d.int(3, 5), m = d.int(8, 20), n = k * m, ssb = d.num(18, 60, 1), ssw = d.num(110, 320, 1), F = ssb / (k - 1) / (ssw / (n - k));
        return {
          kind: 'number', dp: 2, label: 'F', rel: 0.01, stem: `An ANOVA compares ${k} groups of ${m} people. The sum of squares is ${fixed(ssb, 1)} between groups and ${fixed(ssw, 1)} within groups.`, ask: 'What is F?', answer: F, given: { k, n, ssb, ssw },
          slips: [{ value: ssb / ssw, say: 'Divide each sum of squares by its degrees of freedom first.' }],
          solution: [`Between: ${fixed(ssb, 1)} ÷ ${k - 1} = ${fixed(ssb / (k - 1), 2)}. Within: ${fixed(ssw, 1)} ÷ ${n - k} = ${fixed(ssw / (n - k), 3)}.`, `F = ${fixed(F, 2)} with ${k - 1} and ${n - k} degrees of freedom.`],
        };
      },
    },
    {
      id: 'post-hoc', depth: 'intermediate', make: (d) => {
        const k = d.pick([4, 5]), p = d.pick([0.003, 0.008, 0.02]);
        const O = ["Compare the pairs with a method that allows for their number, such as Tukey's", `Conclude that all ${k} means differ from one another`, 'Run t-tests on all pairs and report those below 0.05', 'Report the largest mean as the best and stop'];
        return {
          kind: 'choice', stem: `An ANOVA of the birth weight in ${k} districts gives p = ${p}.`, ask: 'What comes next?', options: O, answer: O[0],
          solution: ['ANOVA says that at least one mean differs from another. Which ones, and by how much, needs comparisons of pairs that keep the overall error at 5%.'],
        };
      },
    },
    {
      id: 'welch', depth: 'intermediate', make: (d) => {
        const s1 = d.int(4, 6), s2 = d.int(11, 15), n1 = d.pick([60, 70, 80]), n2 = d.pick([18, 20, 24]);
        const O = ["Welch's t-test", "Student's t-test with a pooled standard deviation", 'Paired t-test', 'Chi-square test'];
        return {
          kind: 'choice', stem: `Two separate groups are to be compared: ${n1} people with a standard deviation of ${s1}, and ${n2} people with a standard deviation of ${s2}.`, ask: 'Which test suits them?', options: O, answer: O[0],
          why: { [O[1]]: 'Pooling assumes equal variances. Here the smaller group varies far more, and the pooled test would give too many false positives.', [O[2]]: WHAT[O[2]], [O[3]]: WHAT[O[3]] },
          solution: ["Welch's test lets each group keep its own variance. It loses almost nothing when the variances are equal, so many statisticians use it from the start."],
        };
      },
    },
    {
      id: 'curve', depth: 'intermediate', make: (d) => {
        const r = d.pick([0.02, 0.04, -0.03, 0.05]);
        const O = ['They are related, but a straight line cannot describe how', 'They are not related', 'The sample is too small', 'Spearman\'s correlation must be close to 1'];
        return {
          kind: 'choice', stem: `The correlation between body mass index and mortality in 400 elderly people is r = ${fixed(r, 2)}. The scatter diagram has the shape of a U.`, ask: 'What follows?', options: O, answer: O[0],
          solution: ['Pearson\'s r measures closeness to a straight line and nothing else. Draw the points first. A curve can be modelled in a regression, or the index can be put in groups.'],
        };
      },
    },
    {
      id: 'ranks', depth: 'intermediate', make: (d) => {
        const O = ['Whether values in one group tend to be higher than in the other', 'Whether the two means differ', 'Whether the two medians differ, whatever the shapes', 'Whether the two groups have the same variance'];
        const n = d.pick([18, 22, 26]);
        return {
          kind: 'choice', stem: `The hospital stay of two groups of ${n} patients is compared with the Mann-Whitney U test.`, ask: 'What does this test ask?', options: O, answer: O[0],
          solution: ['It works on ranks, and a difference in spread alone can make it significant. It is a test of medians only when the two distributions have the same shape.'],
        };
      },
    },
    {
      id: 'within', depth: 'intermediate', make: (d) => {
        const p1 = d.pick([0.01, 0.02, 0.03]), p2 = d.pick([0.08, 0.11, 0.15]);
        const O = ['The changes of the two groups have to be compared with each other', 'The drug works, because only its group improved significantly', 'The control group was too small', 'Both p-values should be added'];
        return {
          kind: 'choice', stem: `In a randomised trial the drug group improved from baseline (p = ${p1}) and the control group did not (p = ${p2}). The authors conclude that the drug works.`, ask: 'What is wrong?', options: O, answer: O[0],
          solution: ['A significant change in one group and none in the other does not show that the groups differ. The question of the trial is the difference between the groups: test that, and give its confidence interval.'],
        };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'eta', depth: 'advanced', make: (d) => {
        const ssb = d.num(14, 60, 1), ssw = d.num(150, 420, 1);
        return {
          kind: 'number', dp: 1, unit: '%', stem: `An ANOVA of haemoglobin by block gives a sum of squares of ${fixed(ssb, 1)} between blocks and ${fixed(ssw, 1)} within blocks.`, ask: 'What share of the variation lies between blocks (eta squared)?', answer: (100 * ssb) / (ssb + ssw), given: { ssb, ssw },
          slips: [{ value: (100 * ssb) / ssw, say: 'Divide by the total, between plus within.' }],
          solution: [`η² = ${fixed(ssb, 1)} ÷ (${fixed(ssb, 1)} + ${fixed(ssw, 1)}) = ${fixed((100 * ssb) / (ssb + ssw), 1)}%.`],
        };
      },
    },
    {
      id: 'superiority', depth: 'advanced', make: (d) => {
        const n1 = d.int(15, 30), n2 = d.int(15, 30), share = d.num(0.58, 0.82, 3), U = Math.round(n1 * n2 * share);
        return {
          kind: 'number', dp: 2, label: 'Probability', stem: `A Mann-Whitney test compares the hospital stay of ${n1} patients on the old drug with ${n2} on the new one. U is ${U}, counted as the pairs in which the patient on the old drug stayed longer.`, ask: 'In what proportion of pairs does the patient on the old drug stay longer?', answer: U / (n1 * n2), given: { n1, n2, U },
          solution: [`There are ${n1} × ${n2} = ${n1 * n2} pairs. ${U} ÷ ${n1 * n2} = ${fixed(U / (n1 * n2), 2)}: the probability of superiority, an effect size that suits ranks. A value of 0.50 means no tendency either way.`],
        };
      },
    },
    {
      id: 'welch-df', depth: 'advanced', make: (d) => {
        const n1 = d.int(12, 25), n2 = d.int(12, 25), s1 = d.num(4, 8, 1), s2 = d.num(9, 14, 1), a = s1 ** 2 / n1, b = s2 ** 2 / n2, df = (a + b) ** 2 / (a ** 2 / (n1 - 1) + b ** 2 / (n2 - 1));
        return {
          kind: 'number', dp: 1, label: 'Degrees of freedom', rel: 0.012, stem: `Two groups have SD ${fixed(s1, 1)} (n = ${n1}) and SD ${fixed(s2, 1)} (n = ${n2}).`, ask: "How many degrees of freedom does Welch's t-test have?", answer: df, given: { n1, n2, s1, s2 },
          slips: [{ value: n1 + n2 - 2, say: "That belongs to Student's test with equal variances." }],
          solution: [`Let a = ${fixed(s1, 1)}² ÷ ${n1} = ${fixed(a, 3)} and b = ${fixed(s2, 1)}² ÷ ${n2} = ${fixed(b, 3)}.`, `df = (a + b)² ÷ [a² ÷ ${n1 - 1} + b² ÷ ${n2 - 1}] = ${fixed(df, 1)}. It lies between the smaller group's ${Math.min(n1, n2) - 1} and the ${n1 + n2 - 2} of Student's test.`],
        };
      },
    },
    {
      id: 'r-interval', depth: 'advanced', make: (d) => {
        const n = d.pick([28, 39, 52, 67, 84, 103]), r = d.num(0.35, 0.75, 2), z = Math.atanh(r), h = 1.96 / Math.sqrt(n - 3), lo = Math.tanh(z - h);
        return {
          kind: 'number', dp: 2, label: 'Lower limit', stem: `In ${n} patients the correlation between two measurements is r = ${fixed(r, 2)}.`, ask: "What is the lower 95% confidence limit, with Fisher's transformation?", answer: lo, given: { n, r },
          slips: [{ value: r - h, say: 'You took the standard error off r itself. Work with z = ½ ln[(1 + r) ÷ (1 − r)], then turn the limit back.' }],
          solution: [`z = ½ ln[(1 + ${fixed(r, 2)}) ÷ (1 − ${fixed(r, 2)})] = ${fixed(z, 3)}; its standard error is 1 ÷ √${n - 3} = ${fixed(1 / Math.sqrt(n - 3), 3)}.`, `${fixed(z, 3)} − 1.96 × ${fixed(1 / Math.sqrt(n - 3), 3)} = ${fixed(z - h, 3)}, which turns back into r = ${fixed(lo, 2)}. The upper limit is ${fixed(Math.tanh(z + h), 2)}.`],
        };
      },
    },
    {
      id: 'non-inferior', depth: 'advanced', make: (d) => {
        const margin = d.pick([5, 7, 10]), ok = d.yes(), est = d.num(-2.2, 0.4, 1), half = ok ? d.num(1, margin - 2.6, 1) : margin + d.num(0.6, 3.4, 1), lo = Number((est - half).toFixed(1)), hi = Number((est + half).toFixed(1));
        const O = ['The new regimen is not inferior by this margin', 'Non-inferiority has not been shown', 'The new regimen is superior', 'The two regimens are proved to be identical'];
        return {
          kind: 'choice', stem: `A trial asks whether a shorter TB regimen is not inferior. It allows a loss of ${margin} percentage points in the cure rate. The difference, new minus old, is ${fixed(est, 1)} points (95% CI ${fixed(lo, 1)} to ${fixed(hi, 1)}).`, ask: 'What does the trial show?', options: O, answer: lo > -margin ? O[0] : O[1],
          solution: [`The worst value in the interval is ${fixed(lo, 1)}. The margin is −${margin}. ${lo > -margin ? 'The whole interval lies above the margin, so a loss as large as that is ruled out.' : 'The interval reaches past the margin, so a loss that large is still possible.'} The p-value of the usual test plays no part here.`],
        };
      },
    },
    {
      id: 'cluster', depth: 'advanced', make: (d) => {
        const k = d.pick([10, 12, 16]), m = d.pick([30, 40, 50]);
        const O = ['The people of one village resemble each other, so the p-value is too small', `${k * m} people are too few for a chi-square test`, 'A chi-square test needs equal groups', 'Nothing: the analysis is right'];
        return {
          kind: 'choice', stem: `${k} villages are randomised to a health programme or to usual care, and ${m} adults are examined in each. A chi-square test on all ${k * m} adults gives p = 0.03.`, ask: 'What is wrong with the analysis?', options: O, answer: O[0],
          solution: [`Villages were randomised, not adults. The analysis has to allow for the clusters: compare village averages (${k} values), or use a mixed model or GEE. The true sample is smaller than ${k * m}.`],
        };
      },
    },
    {
      id: 'pseudo', depth: 'advanced', make: (d) => {
        const n = d.pick([8, 10, 12]), m = d.pick([5, 6, 8]);
        const O = [`The ${n * m} readings are not ${n * m} independent observations`, 'A correlation cannot use blood pressure', 'The readings should be ranked first', `${n * m} is more than a correlation can take`];
        return {
          kind: 'choice', stem: `Each of ${n} patients has ${m} readings of heart rate and blood pressure. The paper reports r = 0.44, n = ${n * m}, p < 0.001.`, ask: 'What is the main fault?', options: O, answer: O[0],
          solution: [`Readings of one patient go together. Ask what the question is: between patients, correlate the ${n} averages; within patients, use a model that takes out the differences between patients (Bland and Altman, 1994).`],
        };
      },
    },
    {
      id: 'agreement', depth: 'advanced', make: (d) => {
        const r = d.pick([0.94, 0.96, 0.97, 0.98]);
        const O = ['It shows that the readings rise together, and they may still differ by a constant amount', 'It proves that the two devices can replace each other', 'It is too high to be true', 'It shows that the new device is the better one'];
        return {
          kind: 'choice', stem: `A new blood pressure device is compared with the standard one in 85 patients: r = ${r}.`, ask: 'What does the correlation show?', options: O, answer: O[0],
          solution: ['A device that always reads 15 mmHg too high correlates perfectly with the standard. To judge agreement, plot the differences against the means and give the limits of agreement (Bland and Altman).'],
        };
      },
    },
    {
      id: 'dummy', depth: 'advanced', make: (d) => {
        const n = d.pick([80, 96, 110]);
        const O = ['The difference between the two means', 'The mean of the drug group', 'The correlation between drug and outcome', 'The pooled standard deviation'];
        return {
          kind: 'choice', stem: `The blood pressure of ${n} patients is regressed on one variable that is 1 for the drug group and 0 for the control group.`, ask: 'What is the slope?', options: O, answer: O[0],
          solution: ["The intercept is the mean of the group coded 0, and the slope is what is added for the group coded 1. Its t and p equal those of Student's t-test. With the baseline as a second predictor the same model becomes an analysis of covariance."],
        };
      },
    },
  ],
};

export default TESTS;
