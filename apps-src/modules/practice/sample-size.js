/* Practice bank: sample size and power. The studies are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { normal } from '../../engine/dist.js';
import { fixed, count } from '../../engine/format.js';

const Z = 1.96, ZB = 0.84;
const up = Math.ceil;
const SURVEYS = ['anaemia among adolescent girls', 'hypertension among mine workers', 'tobacco use among men', 'stunting among children under five', 'home deliveries among recent births', 'sickle cell trait among school children'];

export const SAMPLE_SIZE = {
  id: 'sample-size', stage: 'design', version: 1, title: 'Sample Size and Power',
  lede: 'How many people for a survey, a comparison or a cluster study, and what power means. Take z as 1.96 for 95% confidence and 0.84 for 80% power, and round up to whole people.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'prevalence', depth: 'basic', make: (d) => {
        const p = d.step(10, 80, 5), L = d.pick([3, 4, 5, 6]), n = up((Z * Z * p * (100 - p)) / (L * L) - 1e-9);
        return {
          kind: 'number', dp: 0, unit: 'people', label: 'Sample size', rel: 0.01, stem: `A survey is planned to find the prevalence of ${d.pick(SURVEYS)}. About ${p}% is expected, and the estimate should lie within ${L} percentage points, with 95% confidence.`, ask: 'How many people are needed in a simple random sample?', answer: n, given: { p, L },
          accept: [{ value: up((4 * p * (100 - p)) / (L * L)), say: `You used the short form 4pq ÷ L², which rounds z to 2. With z = 1.96 the answer is ${count(n)}.` }],
          slips: [{ value: up((Z * p * (100 - p)) / (L * L)), say: 'Square the 1.96.' }, { value: up((Z * Z * p * (100 - p)) / L), say: 'Square the margin of error.' }],
          solution: [`n = z² × p × q ÷ L² = 1.96² × ${p} × ${100 - p} ÷ ${L}² = ${fixed((Z * Z * p * (100 - p)) / (L * L), 1)}, rounded up to ${count(n)}.`],
        };
      },
    },
    {
      id: 'refusals', depth: 'basic', make: (d) => {
        const n = d.pick([220, 246, 288, 323, 369, 385, 410]), r = d.pick([5, 8, 10, 12, 15, 20]), out = up(n / (1 - r / 100) - 1e-9);
        return {
          kind: 'number', dp: 0, unit: 'people', label: 'People to approach', tol: 1, rel: 0.002, stem: `The analysis needs ${n} people. About ${r}% are expected to refuse or to be away.`, ask: 'How many people should be approached?', answer: out, given: { n, r },
          slips: [{ value: up(n * (1 + r / 100)), say: `Adding ${r}% falls short: ${r}% of the larger number will be missing. Divide by ${fixed(1 - r / 100, 2)}.` }],
          solution: [`${n} ÷ (1 − ${fixed(r / 100, 2)}) = ${n} ÷ ${fixed(1 - r / 100, 2)} = ${fixed(n / (1 - r / 100), 1)}, rounded up to ${out}.`],
        };
      },
    },
    {
      id: 'what-raises', depth: 'basic', make: (d) => {
        const cmp = d.yes();
        const O = cmp ? ['A smaller difference to be detected', 'A smaller standard deviation', 'A lower power', 'A significance level of 10% in place of 5%'] : ['A smaller margin of error', 'A lower confidence level', 'A larger margin of error', 'Fewer refusals than expected'];
        return {
          kind: 'choice', stem: cmp ? 'A trial compares the mean blood pressure of two groups.' : 'A survey estimates the prevalence of hypertension.', ask: 'Which change makes the sample larger?', options: O, answer: O[0],
          solution: [cmp ? 'A small difference is hard to tell from chance. Halve the difference, and the sample grows four times.' : 'A finer estimate needs more people. Halve the margin of error, and the sample grows four times.'],
        };
      },
    },
    {
      id: 'halve', depth: 'basic', make: (d) => {
        const p = d.pick([20, 30, 40, 50, 60]), L = d.pick([4, 6, 8, 10]), n1 = up((Z * Z * p * (100 - p)) / (L * L) - 1e-9), n2 = up((Z * Z * p * (100 - p)) / ((L / 2) ** 2) - 1e-9);
        return {
          kind: 'number', dp: 0, unit: 'people', label: 'Sample size', rel: 0.012, stem: `A survey needs ${count(n1)} people to estimate a prevalence of ${p}% within ${L} percentage points.`, ask: `How many would it need to estimate it within ${L / 2} points?`, answer: n2, given: { p, L: L / 2 },
          accept: [{ value: 4 * n1, say: 'Four times as many. The small difference comes from rounding up.' }],
          slips: [{ value: 2 * n1, say: 'The margin is squared in the formula, so half the margin needs four times the people.' }],
          solution: [`The margin of error is squared: half the margin, four times the sample, about ${count(n2)}.`],
        };
      },
    },
    {
      id: 'power', depth: 'basic', make: (d) => {
        const w = d.pick([80, 90]);
        const O = [`If the true difference is as large as planned, ${w}% of such trials would find it`, `The drug works in ${w}% of patients`, `There is a ${w}% chance that the result is true`, `${w}% of the patients will finish the trial`];
        return { kind: 'choice', stem: `A trial is planned with a power of ${w}%.`, ask: 'What does this mean?', options: O, answer: O[0], solution: [`Power is the chance of a significant result when a difference of the planned size really exists. The other ${100 - w}% of such trials would miss it.`] };
      },
    },
    {
      id: 'errors', depth: 'basic', make: (d) => {
        const O = ['Type I error', 'Type II error', 'Selection bias', 'No error'];
        const [stem, k, because] = d.pick([
          ['A drug has no effect. By chance a trial of it gives p = 0.03, and the authors conclude that it works.', 0, 'A difference is claimed where there is none: a false positive. The significance level sets its chance.'],
          ['A new test is no better than the old one, but a study with p = 0.04 reports that it is.', 0, 'A difference is claimed where there is none: a false positive. The significance level sets its chance.'],
          ['A drug lowers mortality. A trial with 40 patients gives p = 0.24, and the authors conclude that it has no effect.', 1, 'A real difference is missed: a false negative. A larger sample makes it less likely.'],
          ['Iron tablets do raise haemoglobin. A study of 15 girls finds no significant difference and calls the tablets useless.', 1, 'A real difference is missed: a false negative. A larger sample makes it less likely.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'What kind of error is this?', options: O, answer: O[k], solution: [because] };
      },
    },
    {
      id: 'no-idea', depth: 'basic', make: (d) => {
        const what = d.pick(['snake bite in the past year', 'use of the telemedicine service', 'a rare skin disease', 'knowledge of the ABHA number']);
        const O = ['Take 50%, which gives the largest sample for a given margin', 'Take 10%, to save time', 'Take the figure of any other country', 'A sample size cannot be calculated'];
        return { kind: 'choice', stem: `Nothing is known about how common ${what} is in the district. The survey should have a margin of 5 percentage points.`, ask: 'Which prevalence should the calculation use?', options: O, answer: O[0], solution: ['p × q is largest at 50%, so the sample is large enough whatever the truth turns out to be. If the condition is likely to be rare, a small pilot survey helps: 5 points around 2% would tell you very little.'] };
      },
    },
    {
      id: 'margin', depth: 'basic', make: (d) => {
        const n = d.step(150, 900, 50), p = d.step(20, 80, 5), m = Z * Math.sqrt((p * (100 - p)) / n);
        return {
          kind: 'number', dp: 1, unit: 'percentage points', label: 'Margin of error', rel: 0.015, stem: `In a simple random sample of ${n} adults, ${p}% use tobacco.`, ask: 'What is the margin of error of this estimate, with 95% confidence?', answer: m, given: { n, p },
          slips: [{ value: Math.sqrt((p * (100 - p)) / n), say: 'That is the standard error. Multiply it by 1.96.' }],
          solution: [`1.96 × √(${p} × ${100 - p} ÷ ${n}) = ${fixed(m, 1)} percentage points: from about ${fixed(p - m, 0)}% to ${fixed(p + m, 0)}%.`],
        };
      },
    },
    {
      id: 'needed', depth: 'basic', make: (d) => {
        const mean = d.yes();
        const O = ['The standard deviation of haemoglobin', 'The expected prevalence', 'The number of women in the district', 'The significance level and the power'];
        const Q = ['The expected prevalence', 'The standard deviation', 'The number of beds in the hospital', 'The odds ratio'];
        return mean
          ? { kind: 'choice', stem: 'A survey will estimate the mean haemoglobin of pregnant women within 0.2 g/dL, with 95% confidence.', ask: 'What else is needed to calculate the sample size?', options: O, answer: O[0], solution: ['For a mean, n = z² × SD² ÷ L². The standard deviation comes from an earlier study or a pilot. Power belongs to comparisons.'] }
          : { kind: 'choice', stem: 'A survey will estimate the proportion of women with anaemia within 5 percentage points, with 95% confidence.', ask: 'What else is needed to calculate the sample size?', options: Q, answer: Q[0], solution: ['For a proportion, n = z² × p × q ÷ L². The expected p comes from an earlier survey; without one, take 50%.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'relative', depth: 'intermediate', make: (d) => {
        const p = d.pick([15, 20, 25, 30, 40, 45]), r = d.pick([10, 15, 20]), L = (p * r) / 100, n = up((Z * Z * p * (100 - p)) / (L * L) - 1e-9);
        return {
          kind: 'number', dp: 0, unit: 'people', label: 'Sample size', rel: 0.012, stem: `A prevalence of ${p}% is expected. The protocol asks for a relative precision of ${r}%, with 95% confidence.`, ask: 'How many people are needed?', answer: n, given: { p, L },
          accept: [{ value: up((4 * p * (100 - p)) / (L * L)), say: `You used the short form with z rounded to 2. With z = 1.96 the answer is ${count(n)}.` }],
          slips: [{ value: up((Z * Z * p * (100 - p)) / (r * r)), say: `That takes ${r}% as percentage points. Relative precision is a share of the prevalence: ${r}% of ${p} is ${fixed(L, 2)} points.` }],
          solution: [`L = ${r}% of ${p} = ${fixed(L, 2)} percentage points.`, `n = 1.96² × ${p} × ${100 - p} ÷ ${fixed(L, 2)}² = ${count(n)}.`],
        };
      },
    },
    {
      id: 'deff', depth: 'intermediate', make: (d) => {
        const m = d.pick([7, 10, 15, 20, 25, 30, 40]), icc = d.pick([0.01, 0.02, 0.03, 0.05, 0.08]), out = 1 + (m - 1) * icc;
        return {
          kind: 'number', dp: 2, label: 'Design effect', stem: `A cluster survey examines ${m} children in each village. The intracluster correlation is ${icc}.`, ask: 'What is the design effect?', answer: out, given: { m, icc },
          slips: [{ value: 1 + m * icc, say: 'One child has no partner to resemble: use m − 1.' }],
          solution: [`1 + (m − 1) × ICC = 1 + ${m - 1} × ${icc} = ${fixed(out, 2)}.`],
        };
      },
    },
    {
      id: 'cluster-survey', depth: 'intermediate', make: (d) => {
        const n = d.pick([246, 288, 323, 369, 385]), de = d.pick([1.5, 1.7, 2]), r = d.pick([5, 10]), out = up((n * de) / (1 - r / 100) - 1e-9);
        return {
          kind: 'number', dp: 0, unit: 'children', label: 'Children to select', tol: 2, rel: 0.004, stem: `Simple random sampling would need ${n} children. The survey uses clusters with a design effect of ${de}, and ${r}% of the children may be missing.`, ask: 'How many children should be selected?', answer: out, given: { n, de, r },
          slips: [{ value: up(n * de), say: `That allows for the clusters. Now allow for the ${r}% who will be missing.` }, { value: up(n / (1 - r / 100)), say: 'That allows for the missing children. Now multiply by the design effect.' }],
          solution: [`${n} × ${de} = ${fixed(n * de, 1)}; ÷ ${fixed(1 - r / 100, 2)} = ${fixed((n * de) / (1 - r / 100), 1)}, rounded up to ${out}.`],
        };
      },
    },
    {
      id: 'effective', depth: 'intermediate', make: (d) => {
        const k = d.pick([10, 12, 15, 20, 30]), m = d.pick([20, 25, 30, 40]), icc = d.pick([0.02, 0.04, 0.05]), de = 1 + (m - 1) * icc, out = (k * m) / de;
        return {
          kind: 'number', dp: 0, unit: 'people', label: 'Effective sample size', rel: 0.012, stem: `A study examined ${m} adults in each of ${k} villages, ${count(k * m)} in all. The intracluster correlation was ${icc}.`, ask: 'To how many independent people does this sample correspond?', answer: out, given: { k, m, icc },
          slips: [{ value: k * m, say: 'That would hold only if people of one village did not resemble each other at all.' }, { value: k * m * de, say: 'Divide by the design effect: clustering loses information.' }],
          solution: [`Design effect = 1 + ${m - 1} × ${icc} = ${fixed(de, 2)}.`, `${count(k * m)} ÷ ${fixed(de, 2)} = ${fixed(out, 0)}.`],
        };
      },
    },
    {
      id: 'two-means', depth: 'intermediate', make: (d) => {
        const sd = d.pick([1.2, 1.4, 1.5, 1.6, 1.8]), diff = d.pick([0.4, 0.5, 0.6, 0.8]), n = up((2 * (Z + ZB) ** 2 * sd * sd) / (diff * diff) - 1e-9);
        return {
          kind: 'number', dp: 0, unit: 'girls', label: 'Girls in each group', rel: 0.012, tol: 1, stem: `A trial of iron tablets should detect a difference of ${diff} g/dL in mean haemoglobin, with a standard deviation of ${sd} g/dL, 80% power and a two-sided test at 5%.`, ask: 'How many girls are needed in each group?', answer: n, given: { sd, diff },
          slips: [{ value: 2 * n, say: 'That is the total of both groups.' }, { value: up(((Z + ZB) ** 2 * sd * sd) / (diff * diff)), say: 'With two groups the formula has a 2 in it: both means are uncertain.' }],
          solution: [`n = 2 × (1.96 + 0.84)² × SD² ÷ difference² = 2 × 7.84 × ${sd}² ÷ ${diff}² = ${fixed((2 * 7.84 * sd * sd) / (diff * diff), 1)}, rounded up to ${n} in each group.`],
        };
      },
    },
    {
      id: 'two-props', depth: 'intermediate', make: (d) => {
        const p1 = d.pick([30, 40, 50, 60]), p2 = p1 - d.pick([10, 12, 15, 20]), q1 = 100 - p1, q2 = 100 - p2, n = up(((Z + ZB) ** 2 * (p1 * q1 + p2 * q2)) / (p1 - p2) ** 2 - 1e-9);
        return {
          kind: 'number', dp: 0, unit: 'mothers', label: 'Mothers in each group', rel: 0.012, tol: 1, stem: `A programme hopes to lower home deliveries from ${p1}% to ${p2}%. Two groups are to be compared with 80% power and a two-sided test at 5%, using n = (1.96 + 0.84)² × (p₁q₁ + p₂q₂) ÷ (p₁ − p₂)².`, ask: 'How many mothers are needed in each group?', answer: n, given: { p1, p2 },
          slips: [{ value: 2 * n, say: 'That is the total of both groups.' }],
          solution: [`7.84 × (${p1} × ${q1} + ${p2} × ${q2}) ÷ ${p1 - p2}² = 7.84 × ${count(p1 * q1 + p2 * q2)} ÷ ${(p1 - p2) ** 2} = ${fixed((7.84 * (p1 * q1 + p2 * q2)) / (p1 - p2) ** 2, 1)}, rounded up to ${n}.`, 'Other formulas use the average of the two proportions, or add a continuity correction, and give slightly more. Say which one you used.'],
        };
      },
    },
    {
      id: 'finite', depth: 'intermediate', make: (d) => {
        const N = d.pick([400, 600, 800, 1200, 1500]), n0 = d.pick([246, 323, 369, 385]), out = up(n0 / (1 + (n0 - 1) / N) - 1e-9);
        return {
          kind: 'number', dp: 0, unit: 'students', label: 'Sample size', tol: 1, rel: 0.006, stem: `A calculation gives ${n0} people for a very large population. The survey covers a college with ${count(N)} students.`, ask: 'How many are needed after the correction for a finite population?', answer: out, given: { N, n0 },
          slips: [{ value: up(n0 * (1 - n0 / N)), say: 'Use n₀ ÷ [1 + (n₀ − 1) ÷ N].' }],
          solution: [`${n0} ÷ [1 + ${n0 - 1} ÷ ${N}] = ${n0} ÷ ${fixed(1 + (n0 - 1) / N, 3)} = ${fixed(n0 / (1 + (n0 - 1) / N), 1)}, rounded up to ${out}. The correction matters only when the sample is a sizeable share of the population.`],
        };
      },
    },
    {
      id: 'sensitivity', depth: 'intermediate', make: (d) => {
        const se = d.pick([80, 85, 90]), L = d.pick([5, 6, 7]), prev = d.pick([10, 20, 25, 30, 40]), cases = up((Z * Z * se * (100 - se)) / (L * L) - 1e-9), out = up(((Z * Z * se * (100 - se)) / (L * L)) / (prev / 100) - 1e-9);
        return {
          kind: 'number', dp: 0, unit: 'patients', label: 'Patients to test', rel: 0.02, stem: `A new test is expected to have a sensitivity of ${se}%, to be estimated within ${L} percentage points. Among the patients of the clinic ${prev}% have the disease.`, ask: 'How many patients have to be tested to find enough cases?', answer: out, given: { se, L, prev },
          slips: [{ value: cases, say: `That is the number of patients with the disease. Only ${prev}% of those tested have it.` }],
          solution: [`Cases needed: 1.96² × ${se} × ${100 - se} ÷ ${L}² = ${cases}.`, `Patients to test: ${fixed((Z * Z * se * (100 - se)) / (L * L), 1)} ÷ ${fixed(prev / 100, 2)} = ${count(out)}.`],
        };
      },
    },
    {
      id: 'missing-input', depth: 'intermediate', make: (d) => {
        const n = d.pick([64, 86, 96, 120]);
        const O = ['The difference to be detected, and where it came from', 'The name of the software', 'The number of investigators', 'The p-value that is expected'];
        return { kind: 'choice', stem: `A protocol says: "With 80% power and a significance level of 5%, ${n} patients are needed in each group."`, ask: 'What is missing most?', options: O, answer: O[0], solution: ['Nobody can check the number without the difference and the standard deviation or proportions behind it. Give each input with its source.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'post-hoc', depth: 'advanced', make: (d) => {
        const p = d.pick([0.18, 0.24, 0.31]), w = Math.round(100 * (normal.cdf(normal.isf(p / 2) - Z) + normal.cdf(-normal.isf(p / 2) - Z)));
        const O = ['Decline, and give the confidence interval of the difference', `Report a power of ${w}%, worked out from the observed difference`, 'Add patients until the result is significant', 'State that the study had 80% power, as planned'];
        return {
          kind: 'choice', stem: `A trial ends with p = ${p}. A reviewer asks for the power of the study, calculated from the difference that was observed.`, ask: 'What is the best answer?', options: O, answer: O[0],
          solution: [`Power worked out from the observed difference is only the p-value in another dress: p = ${p} always gives about ${w}%. The confidence interval shows which differences are still possible, and that is what the reviewer wants to know (Goodman and Berlin, 1994).`],
        };
      },
    },
    {
      id: 'paired', depth: 'advanced', make: (d) => {
        const s = d.pick([10, 11, 12]), r = d.pick([0.5, 0.6, 0.7]), diff = d.pick([4, 5, 6]), sd = Math.sqrt(2 * s * s * (1 - r)), n = up(((Z + ZB) ** 2 * sd * sd) / (diff * diff) - 1e-9);
        return {
          kind: 'number', dp: 0, unit: 'patients', label: 'Patients', tol: 1, rel: 0.012, stem: `Blood pressure is measured before and after treatment in the same patients. Its standard deviation is ${s} mmHg each time, and the two readings correlate with r = ${r}. A mean fall of ${diff} mmHg should be detected with 80% power (two-sided, 5%).`, ask: 'How many patients are needed, by the normal formula?', answer: n, given: { s, r, diff },
          slips: [{ value: up(((Z + ZB) ** 2 * s * s) / (diff * diff)), say: 'Use the standard deviation of the change: √[2 × SD² × (1 − r)].' }],
          solution: [`SD of the change = √[2 × ${s}² × (1 − ${r})] = ${fixed(sd, 2)} mmHg.`, `n = 7.84 × ${fixed(sd * sd, 1)} ÷ ${diff}² = ${fixed((7.84 * sd * sd) / (diff * diff), 1)}, rounded up to ${n}. With so few patients the exact calculation, by the t distribution, asks for about 2 more.`],
        };
      },
    },
    {
      id: 'or-to-p', depth: 'advanced', make: (d) => {
        const p0 = d.pick([10, 15, 20, 25, 30, 40]), or = d.pick([1.5, 2, 2.5, 3]), out = (100 * or * (p0 / 100)) / (1 + (p0 / 100) * (or - 1));
        return {
          kind: 'number', dp: 1, unit: '%', label: 'Exposed among cases', stem: `A case-control study should detect an odds ratio of ${or}. Among the controls ${p0}% are expected to be exposed.`, ask: 'What percentage of the cases would then be exposed?', answer: out, given: { p0, or },
          slips: [{ value: p0 * or, say: 'That multiplies the proportion, as for a relative risk. An odds ratio multiplies the odds.' }],
          solution: [`Odds in controls: ${p0} ÷ ${100 - p0} = ${fixed(p0 / (100 - p0), 3)}. Odds in cases: × ${or} = ${fixed((or * p0) / (100 - p0), 3)}.`, `As a proportion: ${fixed((or * p0) / (100 - p0), 3)} ÷ (1 + ${fixed((or * p0) / (100 - p0), 3)}) = ${fixed(out, 1)}%. The two proportions then go into the formula for two groups.`],
        };
      },
    },
    {
      id: 'events', depth: 'advanced', make: (d) => {
        const hr = d.pick([0.5, 0.6, 0.65, 0.7, 0.75]), n = up((4 * (Z + ZB) ** 2) / Math.log(hr) ** 2 - 1e-9);
        return {
          kind: 'number', dp: 0, unit: 'events', label: 'Events', rel: 0.012, stem: `A trial with two equal groups should detect a hazard ratio of ${hr} with 80% power (two-sided, 5%).`, ask: 'How many events are needed in all, by Schoenfeld\'s formula?', answer: n, given: { hr },
          slips: [{ value: up((Z + ZB) ** 2 / Math.log(hr) ** 2), say: 'With two equal groups the formula has a 4 in it.' }],
          solution: [`Events = 4 × (1.96 + 0.84)² ÷ (ln ${hr})² = 31.36 ÷ ${fixed(Math.log(hr) ** 2, 4)} = ${n}.`, 'The number of patients follows from the share of them expected to have the event during follow-up.'],
        };
      },
    },
    {
      id: 'villages', depth: 'advanced', make: (d) => {
        const n = d.pick([170, 200, 250, 300]), m = d.pick([20, 25, 30, 40]), icc = d.pick([0.02, 0.03, 0.05]), de = 1 + (m - 1) * icc, k = up((n * de) / m - 1e-9);
        return {
          kind: 'number', dp: 0, exact: true, unit: 'villages', label: 'Villages in each arm', stem: `Individual randomisation would need ${n} adults in each arm. Villages are randomised in their place, with ${m} adults from each and an intracluster correlation of ${icc}.`, ask: 'How many villages are needed in each arm?', answer: k, given: { n, m, icc },
          slips: [{ value: up(n / m), say: 'Allow for the design effect first.' }],
          solution: [`Design effect = 1 + ${m - 1} × ${icc} = ${fixed(de, 2)}; adults in each arm = ${n} × ${fixed(de, 2)} = ${fixed(n * de, 0)}.`, `${fixed(n * de, 1)} ÷ ${m} = ${fixed((n * de) / m, 2)}, rounded up to ${k} villages. Examining more adults in each village helps little: more villages help.`],
        };
      },
    },
    {
      id: 'controls', depth: 'advanced', make: (d) => {
        const n = d.pick([100, 120, 150, 180]), r = d.pick([2, 3, 4]), out = up((n * (r + 1)) / (2 * r) - 1e-9);
        return {
          kind: 'number', dp: 0, unit: 'cases', label: 'Cases', tol: 1, stem: `A case-control study with one control for each case would need ${n} cases. Cases are hard to find, so ${r} controls will be taken for each.`, ask: 'About how many cases are needed now?', answer: out, given: { n, r },
          slips: [{ value: up(n / r), say: 'More controls help less than that: the cases themselves stay uncertain.' }],
          solution: [`${n} × (${r} + 1) ÷ (2 × ${r}) = ${fixed((n * (r + 1)) / (2 * r), 1)}, rounded up to ${out}. Beyond four controls for each case little is gained.`],
        };
      },
    },
    {
      id: 'non-inferiority', depth: 'advanced', make: (d) => {
        const p = d.pick([80, 85, 90]), m = d.pick([5, 6, 8, 10]), n = up((2 * (Z + ZB) ** 2 * p * (100 - p)) / (m * m) - 1e-9);
        return {
          kind: 'number', dp: 0, unit: 'patients', label: 'Patients in each arm', rel: 0.012, stem: `A shorter TB regimen is to be shown not inferior. Both regimens are expected to cure ${p}%, and a loss of ${m} percentage points is the margin (one-sided 2.5%, power 80%).`, ask: 'How many patients are needed in each arm?', answer: n, given: { p, m },
          solution: [`n = 2 × (1.96 + 0.84)² × p × q ÷ margin² = 2 × 7.84 × ${p} × ${100 - p} ÷ ${m}² = ${count(n)}.`, 'The margin plays the part of the difference to be detected. It is small, and so non-inferiority trials are large.'],
        };
      },
    },
    {
      id: 'pilot', depth: 'advanced', make: (d) => {
        const n = d.pick([10, 12, 15]);
        const O = ['Plan for the smallest difference that would matter to patients', `Plan for the difference seen in the ${n} patients of the pilot`, 'Plan for a "medium" effect of 0.5 standard deviations', 'Take 30 patients in each group, the usual minimum'];
        return { kind: 'choice', stem: `A pilot study with ${n} patients found a large effect of a new exercise on knee pain. The main trial is being planned.`, ask: 'Which difference should the sample size be built on?', options: O, answer: O[0], solution: [`An effect from ${n} patients is far too uncertain, and pilots that look good are the ones that get followed up. Use the pilot for the standard deviation and for practical matters, and let clinical judgement set the difference.`] };
      },
    },
  ],
};

export default SAMPLE_SIZE;
