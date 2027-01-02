/* Practice bank: describing data. The studies are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { mean, quantile, sortNum, ciMedian } from '../../engine/describe.js';
import { normal, studentT } from '../../engine/dist.js';
import { fixed, count, sig } from '../../engine/format.js';
import { ord } from './words.js';

const TYPES = {
  nominal: 'Nominal: names without an order', ordinal: 'Ordinal: groups in an order',
  discrete: 'Discrete: a count', continuous: 'Continuous: a measurement',
};
const TYPE_WHY = {
  nominal: 'The groups are names. Putting them in another order would lose nothing.',
  ordinal: 'The groups have an order, but the steps between them need not be equal.',
  discrete: 'It is counted, in whole numbers.',
  continuous: 'It is measured, and could take any value between two others.',
};
const VARIABLES = [
  ['blood group (A, B, AB, O)', 'nominal'], ['block of residence', 'nominal'], ['type of delivery (vaginal, assisted, caesarean)', 'nominal'],
  ['source of drinking water', 'nominal'], ['occupation of the mother', 'nominal'],
  ['grade of anaemia (none, mild, moderate, severe)', 'ordinal'], ['stage of a cancer (I to IV)', 'ordinal'], ['level of education (none, primary, secondary, higher)', 'ordinal'],
  ['sputum smear grade (negative, scanty, 1+, 2+, 3+)', 'ordinal'], ['agreement on a five-point scale', 'ordinal'],
  ['number of antenatal visits', 'discrete'], ['number of living children', 'discrete'], ['episodes of fever in the past year', 'discrete'], ['number of people in the household', 'discrete'],
  ['haemoglobin in g/dL', 'continuous'], ['birth weight in grams', 'continuous'], ['systolic blood pressure in mmHg', 'continuous'], ['distance to the nearest PHC in kilometres', 'continuous'], ['serum creatinine in mg/dL', 'continuous'],
];

const SUMMARY = { pct: 'Number and percentage', mean: 'Mean and standard deviation', median: 'Median and interquartile range', se: 'Mean and standard error' };
const SUMMARY_WHY = {
  pct: 'It puts people in groups, so count them: a number and a percentage for each group.',
  mean: 'The distribution is roughly symmetrical, so the mean stands for its centre and the standard deviation for its spread.',
  median: 'A long tail pulls the mean and the standard deviation towards it. The median and the quartiles stay with most of the patients.',
};
const TO_SUMMARISE = [
  ['mode of transport to the hospital', 'pct'], ['place of delivery', 'pct'], ['grade of anaemia', 'pct'], ['main source of cooking fuel', 'pct'],
  ['haemoglobin of 200 schoolgirls, with a symmetrical histogram', 'mean'], ['height of 150 women, with a symmetrical histogram', 'mean'], ['birth weight of 300 babies, with a bell-shaped histogram', 'mean'],
  ['days in hospital, with a few very long stays', 'median'], ['monthly household income, with a long tail of high earners', 'median'], ['days from the first fever to the first visit, mostly 1 or 2 and sometimes over 20', 'median'], ['malaria parasite count, with a few very high counts', 'median'],
];

const FIGURE = ['Bar chart', 'Histogram', 'Scatter diagram', 'Line diagram'];
const FIGURE_WHY = {
  'Bar chart': 'Separate groups, or percentages by group, stand as separate bars.',
  Histogram: 'One continuous variable: the bars touch, and their shape shows the distribution.',
  'Scatter diagram': 'Two measurements on the same people: one point for each person.',
  'Line diagram': 'A figure followed over time: the line shows its course.',
};
const TO_DRAW = [
  ['the haemoglobin of 250 pregnant women', 'Histogram'], ['the birth weight of 400 babies', 'Histogram'], ['the age at diagnosis of 180 patients with sickle cell disease', 'Histogram'],
  ['the deliveries in a year by type of facility', 'Bar chart'], ['the percentage of children fully immunised in each block', 'Bar chart'], ['the causes of 90 stillbirths', 'Bar chart'],
  ['age and systolic blood pressure of 120 adults', 'Scatter diagram'], ['height and weight of 90 children', 'Scatter diagram'],
  ['the malaria cases of a district in each month of two years', 'Line diagram'], ['the TB notification rate of a district over ten years', 'Line diagram'],
];

const stays = (d, n) => Array.from({ length: n }, () => d.int(1, 9) + (d.yes(0.18) ? d.int(4, 12) : 0));
const sum = (x) => x.reduce((a, b) => a + b, 0);
const PLACES = ['PHC Lephripada', 'PHC Hemgir', 'PHC Subdega', 'CHC Bargaon', 'CHC Rajgangpur', 'PHC Kutra'];

export const DESCRIBE = {
  id: 'describe', stage: 'analyse', version: 1, title: 'Describing Data',
  lede: 'Types of variable, averages and spread, percentages, standard errors and what a figure should show.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'type', depth: 'basic', make: (d) => {
        const [v, t] = d.pick(VARIABLES);
        return { kind: 'choice', keep: true, stem: `A survey records the ${v}.`, ask: 'What type of variable is it?', options: Object.values(TYPES), answer: TYPES[t], solution: [TYPE_WHY[t]] };
      },
    },
    {
      id: 'summary', depth: 'basic', make: (d) => {
        const [v, s] = d.pick(TO_SUMMARISE);
        return {
          kind: 'choice', keep: true, stem: `The table of a paper has to describe the ${v}.`, ask: 'Which summary suits it best?', options: Object.values(SUMMARY), answer: SUMMARY[s],
          why: { [SUMMARY.se]: 'The standard error says how precisely the mean is known. It does not describe the people.' }, solution: [SUMMARY_WHY[s]],
        };
      },
    },
    {
      id: 'figure', depth: 'basic', make: (d) => {
        const [v, f] = d.pick(TO_DRAW);
        return { kind: 'choice', keep: true, stem: `A report has to show ${v}.`, ask: 'Which figure suits it best?', options: FIGURE, answer: f, solution: [FIGURE_WHY[f]] };
      },
    },
    {
      id: 'mean', depth: 'basic', make: (d) => {
        const x = stays(d, d.int(5, 7)), m = mean(x), md = quantile(sortNum(x), 0.5);
        return {
          kind: 'number', dp: 1, unit: 'days', stem: `${x.length} patients stayed in hospital for ${x.slice(0, -1).join(', ')} and ${x[x.length - 1]} days.`, ask: 'What is the mean stay?', answer: m, given: { x },
          slips: [{ value: md, say: 'That is the median, the middle value.' }, { value: sum(x), say: 'That is the total: divide it by the number of patients.' }],
          solution: [`Mean = total ÷ number = ${sum(x)} ÷ ${x.length} = ${fixed(m, 1)} days.`],
        };
      },
    },
    {
      id: 'median', depth: 'basic', make: (d) => {
        const n = d.int(6, 9), x = stays(d, n), s = sortNum(x), md = quantile(s, 0.5), raw = n % 2 ? x[(n - 1) / 2] : (x[n / 2 - 1] + x[n / 2]) / 2;
        return {
          kind: 'number', dp: 1, unit: 'days', stem: `${n} patients had fever for ${x.slice(0, -1).join(', ')} and ${x[n - 1]} days before they came to the PHC.`, ask: 'What is the median?', answer: md, given: { x },
          slips: [{ value: raw, say: 'That is the middle of the list as it stands. Put the values in order first.' }, { value: mean(x), say: 'That is the mean.' }],
          solution: [`In order: ${Array.from(s).join(', ')}.`, n % 2 ? `With ${n} values the median is the ${(n + 1) / 2}th: ${fixed(md, 1)} days.` : `With ${n} values the median lies halfway between the ${n / 2}th and the ${n / 2 + 1}th: (${s[n / 2 - 1]} + ${s[n / 2]}) ÷ 2 = ${fixed(md, 1)} days.`],
        };
      },
    },
    {
      id: 'percent', depth: 'basic', make: (d) => {
        const n = d.step(120, 400, 10), miss = d.int(8, 30), k = Math.round((n - miss) * d.num(0.45, 0.85, 3)), p = (100 * k) / (n - miss);
        return {
          kind: 'number', dp: 1, unit: '%', stem: `${n} mothers were interviewed. ${miss} did not remember how many antenatal visits they had made; of the others, ${k} had made four or more.`,
          ask: 'What percentage of the mothers who answered had made four or more visits?', answer: p, given: { k, n: n - miss },
          slips: [{ value: (100 * k) / n, say: `You divided by all ${n} mothers. ${miss} of them gave no answer.` }],
          solution: [`Those who answered: ${n} − ${miss} = ${n - miss}.`, `${k} ÷ ${n - miss} = ${fixed(p, 1)}%. Report it as ${k} of ${n - miss} (${fixed(p, 0)}%), and give the number missing.`],
        };
      },
    },
    {
      id: 'points', depth: 'basic', make: (d) => {
        const a = d.int(38, 66), b = a + d.int(6, 22);
        return {
          kind: 'number', dp: 0, exact: true, unit: 'percentage points', label: 'Percentage points', stem: `In a block, institutional deliveries rose from ${a}% to ${b}% of all deliveries.`, ask: 'By how many percentage points did they rise?', answer: b - a, given: { a, b },
          slips: [{ value: Math.round((100 * (b - a)) / a), say: 'That is the relative rise, in per cent of the first figure.' }],
          solution: [`${b} − ${a} = ${b - a} percentage points. The relative rise is ${b - a} ÷ ${a} = ${fixed((100 * (b - a)) / a, 0)}%: say which of the two you mean.`],
        };
      },
    },
    {
      id: 'sd-se', depth: 'basic', make: (d) => {
        const n = d.pick([100, 225, 400, 625]), m = d.step(2650, 2950, 10), s = d.step(380, 460, 10), spread = d.yes();
        const O = ['How much the babies differ from one another', 'How precisely the mean is known', 'The error of the weighing scale', 'The gap between the lightest and the heaviest baby'];
        return {
          kind: 'choice', stem: `A paper gives the birth weight of ${n} babies as mean ${count(m)} g (${spread ? `SD ${s}` : `SE ${sig(s / Math.sqrt(n), 3)}`}).`, ask: `What does the ${spread ? s : sig(s / Math.sqrt(n), 3)} describe?`, options: O, answer: spread ? O[0] : O[1],
          solution: [spread ? 'The standard deviation (SD) describes the spread of the babies around their mean. It stays much the same when more babies are weighed.' : `The standard error (SE) is the standard deviation divided by the square root of the number of babies. It says how precisely the mean is known, and it shrinks as more babies are weighed.`],
        };
      },
    },
    {
      id: 'outlier', depth: 'basic', make: (d) => {
        const right = d.int(11, 16), typed = right + 30, n = d.pick([9, 11, 13]);
        const O = ['The mean and the standard deviation', 'The median and the interquartile range', 'All four of them', 'None of them'];
        return {
          kind: 'choice', stem: `The longest of ${n} hospital stays was typed as ${typed} days. The case sheet says ${right} days, which is still the longest stay.`, ask: 'Which of these change when the error is corrected?', options: O, answer: O[0],
          solution: [`The median and the quartiles depend on the order of the values, and the order has not changed. The mean falls by ${typed - right} ÷ ${n} = ${fixed((typed - right) / n, 1)} days, and the standard deviation falls too.`],
        };
      },
    },
    {
      id: 'iqr', depth: 'basic', make: (d) => {
        const q1 = d.int(2, 5), md = q1 + d.int(1, 3), q3 = md + d.int(2, 6), hi = q3 + d.int(5, 20);
        return {
          kind: 'number', dp: 0, exact: true, unit: 'days', stem: `Length of stay in a ward: smallest 1, first quartile ${q1}, median ${md}, third quartile ${q3}, largest ${hi} days.`, ask: 'How wide is the interquartile range?', answer: q3 - q1, given: { q1, q3 },
          slips: [{ value: hi - 1, say: 'That is the range, from the smallest to the largest value.' }],
          solution: [`Third quartile − first quartile = ${q3} − ${q1} = ${q3 - q1} days. The middle half of the patients stayed between ${q1} and ${q3} days.`],
        };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'se', depth: 'intermediate', make: (d) => {
        const n = d.pick([36, 49, 64, 81, 100, 144, 196, 225]), s = d.num(1.1, 2.2, 1), se = s / Math.sqrt(n);
        return {
          kind: 'number', dp: 3, unit: 'g/dL', stem: `The haemoglobin of ${n} women has a standard deviation of ${fixed(s, 1)} g/dL.`, ask: 'What is the standard error of the mean?', answer: se, given: { s, n }, rel: 0.01,
          slips: [{ value: s / n, say: `You divided by ${n}. Divide by its square root, ${Math.sqrt(n)}.` }],
          solution: [`SE = SD ÷ √n = ${fixed(s, 1)} ÷ ${Math.sqrt(n)} = ${fixed(se, 3)} g/dL.`],
        };
      },
    },
    {
      id: 'ci-mean', depth: 'intermediate', make: (d) => {
        const n = d.pick([16, 25, 36, 49]), m = d.num(10.2, 12.4, 1), s = d.num(1.2, 2.1, 1), t = studentT.isf(0.025, n - 1), se = s / Math.sqrt(n), lo = m - t * se;
        return {
          kind: 'number', dp: 2, unit: 'g/dL', stem: `${n} women have a mean haemoglobin of ${fixed(m, 1)} g/dL with a standard deviation of ${fixed(s, 1)} g/dL. The critical value of t with ${n - 1} degrees of freedom is ${fixed(t, 3)}.`,
          ask: 'What is the lower limit of the 95% confidence interval for the mean?', answer: lo, given: { n, m, s }, tol: 0.015,
          slips: [{ value: m - t * s, say: 'You used the standard deviation. The interval for a mean uses the standard error, SD ÷ √n.' }, { value: m + t * se, say: 'That is the upper limit.' }],
          solution: [`SE = ${fixed(s, 1)} ÷ ${Math.sqrt(n)} = ${fixed(se, 3)}.`, `${fixed(m, 1)} − ${fixed(t, 3)} × ${fixed(se, 3)} = ${fixed(lo, 2)} g/dL. The upper limit is ${fixed(m + t * se, 2)}.`],
        };
      },
    },
    {
      id: 'skew-summary', depth: 'intermediate', make: (d) => {
        const skewed = d.yes(0.6);
        const v = skewed ? d.pick([['hospital stay', 'days', 6.2, 7.4], ['delay before the first visit', 'days', 9.5, 14.1], ['out-of-pocket expense', 'rupees', 4200, 6900], ['time to reach the hospital', 'minutes', 48, 41]])
          : d.pick([['height of the women', 'cm', 151.4, 5.9], ['systolic blood pressure', 'mmHg', 124, 14], ['haemoglobin', 'g/dL', 11.8, 1.4]]);
        const show = (x) => (x >= 1000 ? count(x) : String(x));
        const O = ['It is skewed to the right: the median and the interquartile range would describe it better', 'Nothing speaks against a roughly symmetrical distribution', 'It must be normal, because the authors give a mean and a standard deviation', 'It is skewed to the left, towards the small values'];
        return {
          kind: 'choice', stem: `A paper describes the ${v[0]} of its patients as mean ${show(v[2])} (SD ${show(v[3])}) ${v[1]}.`, ask: 'What do these two numbers suggest about the distribution?', options: O, answer: skewed ? O[0] : O[1],
          solution: [skewed ? `Two standard deviations below the mean would be ${show(v[2])} − 2 × ${show(v[3])}, which is below zero: impossible for this measure. When the mean is less than twice the standard deviation of something that cannot be negative, the distribution has a long tail to the right.`
            : `Two standard deviations below the mean is ${sig(v[2] - 2 * v[3], 4)} ${v[1]}, a value that people can have. The summary does not prove symmetry, and the histogram would show more.`],
        };
      },
    },
    {
      id: 'below', depth: 'intermediate', make: (d) => {
        const m = d.num(13.4, 14.4, 1), s = d.num(1.1, 1.6, 1), x = 13, z = (x - m) / s, p = 100 * normal.cdf(z);
        return {
          kind: 'number', dp: 1, unit: '%', stem: `The haemoglobin of the men in a village is roughly normal, with a mean of ${fixed(m, 1)} and a standard deviation of ${fixed(s, 1)} g/dL.`, ask: 'About what percentage of them is below 13.0 g/dL?', answer: p, given: { m, s, x }, tol: 0.7,
          slips: [{ value: 100 - p, say: 'That is the percentage above 13.0 g/dL.' }],
          solution: [`z = (13.0 − ${fixed(m, 1)}) ÷ ${fixed(s, 1)} = ${fixed(z, 2)}.`, `The area of the normal curve below ${fixed(z, 2)} is ${fixed(p, 1)}%.`],
        };
      },
    },
    {
      id: 'ref-range', depth: 'intermediate', make: (d) => {
        const m = d.num(88, 98, 0), s = d.num(7, 11, 0), hi = m + 1.96 * s;
        return {
          kind: 'number', dp: 1, unit: 'mg/dL', stem: `Fasting glucose in 240 healthy adults is roughly normal, with a mean of ${m} and a standard deviation of ${s} mg/dL.`, ask: 'What is the upper limit of the range that holds the middle 95% of healthy adults?', answer: hi, given: { m, s }, tol: 0.5,
          slips: [{ value: m + (1.96 * s) / Math.sqrt(240), say: 'You used the standard error. That gives the confidence interval of the mean; a range for people uses the standard deviation.' }],
          solution: [`Mean + 1.96 × SD = ${m} + 1.96 × ${s} = ${fixed(hi, 1)} mg/dL. About 2.5% of healthy adults lie above it.`],
        };
      },
    },
    {
      id: 'z', depth: 'intermediate', make: (d) => {
        const m = d.num(12, 14.5, 1), s = d.num(1.1, 1.6, 1), x = Number((m - d.num(1.2, 4.2, 1)).toFixed(1)), z = (x - m) / s;
        return {
          kind: 'number', dp: 2, label: 'z-score', stem: `A child weighs ${fixed(x, 1)} kg. For the child's age and sex the reference has a mean of ${fixed(m, 1)} kg and a standard deviation of ${fixed(s, 1)} kg.`, ask: 'What is the z-score of the weight?', answer: z, given: { m, s, x }, tol: 0.011,
          solution: [`z = (value − mean) ÷ SD = (${fixed(x, 1)} − ${fixed(m, 1)}) ÷ ${fixed(s, 1)} = ${fixed(z, 2)}.`, `The child is ${fixed(Math.abs(z), 1)} standard deviations below the mean of the reference.${z < -2 ? ' Below −2 a child counts as underweight.' : ''}`],
        };
      },
    },
    {
      id: 'weighted', depth: 'intermediate', make: (d) => {
        const n1 = d.step(20, 60, 5), n2 = n1 + d.step(60, 160, 10), m1 = d.num(9.4, 10.6, 1), m2 = Number((m1 + d.num(0.8, 1.8, 1)).toFixed(1)), m = (n1 * m1 + n2 * m2) / (n1 + n2), [a, b] = d.some(PLACES, 2);
        return {
          kind: 'number', dp: 2, unit: 'g/dL', stem: `At ${a}, ${n1} pregnant women have a mean haemoglobin of ${fixed(m1, 1)} g/dL; at ${b}, ${n2} women have a mean of ${fixed(m2, 1)} g/dL.`, ask: 'What is the mean of all the women together?', answer: m, given: { n1, m1, n2, m2 }, tol: 0.011,
          slips: [{ value: (m1 + m2) / 2, say: 'That is the average of the two means. The larger group has to count for more.' }],
          solution: [`(${n1} × ${fixed(m1, 1)} + ${n2} × ${fixed(m2, 1)}) ÷ (${n1} + ${n2}) = ${fixed(n1 * m1 + n2 * m2, 1)} ÷ ${n1 + n2} = ${fixed(m, 2)} g/dL.`],
        };
      },
    },
    {
      id: 'cv', depth: 'intermediate', make: (d) => {
        const m = d.num(9.5, 14, 1), s = d.num(0.2, 0.6, 2), cv = (100 * s) / m;
        return {
          kind: 'number', dp: 1, unit: '%', stem: `A laboratory measures the same control sample 20 times. The mean haemoglobin is ${fixed(m, 1)} g/dL and the standard deviation ${fixed(s, 2)} g/dL.`, ask: 'What is the coefficient of variation?', answer: cv, given: { m, s },
          slips: [{ value: m / s, say: 'That is the mean divided by the standard deviation. Turn it over, and multiply by 100.' }],
          solution: [`CV = SD ÷ mean × 100 = ${fixed(s, 2)} ÷ ${fixed(m, 1)} × 100 = ${fixed(cv, 1)}%.`],
        };
      },
    },
    {
      id: 'quartiles', depth: 'intermediate', make: (d) => {
        let x, a, b;
        do { x = sortNum(stays(d, d.pick([10, 11, 13, 14]))); a = quantile(x, 0.25, 6); b = quantile(x, 0.25, 7); } while (Math.abs(a - b) < 0.2);
        const O = ['They define a quartile differently: name the software in the methods', 'One of the two programs has an error', 'SPSS leaves out the smallest value', 'Excel rounds to the nearest half'];
        return {
          kind: 'choice', stem: `For the same ${x.length} hospital stays, SPSS gives a first quartile of ${sig(a, 4)} days and the QUARTILE.INC function of Excel gives ${sig(b, 4)} days.`, ask: 'Why do they differ?', options: O, answer: O[0],
          solution: ['Several definitions of a quartile are in use, and programs choose different ones. The difference is small and fades in large samples.'],
        };
      },
    },
    {
      id: 'digits', depth: 'intermediate', make: (d) => {
        const small = d.yes(0.4), n = d.int(52, 96), k = small ? d.int(2, 4) : d.int(Math.ceil(n * 0.15), Math.floor(n * 0.8)), p = (100 * k) / n;
        const right = `${k} of ${n} (${fixed(p, p < 10 ? 1 : 0)}%)`;
        return {
          kind: 'choice', stem: `${k} of ${n} patients had a side effect. The calculator shows ${(p / 100).toFixed(6)}.`, ask: 'How should the results section give it?', options: [right, `${p.toFixed(3)}%`, `${(p / 100).toFixed(4)} of the patients`, p < 10 ? 'Less than 10%' : `About ${10 * Math.round(p / 10)}%`], answer: right,
          solution: [`Give the numbers with the percentage. Whole percentages are enough; below 10%, one decimal helps. More digits claim a precision that ${n} patients cannot give.`],
        };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'gmean', depth: 'advanced', make: (d) => {
        const x = Array.from({ length: d.int(5, 6) }, () => 10 * 2 ** d.int(0, 5)), g = Math.exp(mean(x.map(Math.log)));
        return {
          kind: 'number', dp: 1, stem: `Antibody titres after vaccination: ${x.slice(0, -1).join(', ')} and ${x[x.length - 1]}.`, ask: 'What is the geometric mean titre?', answer: g, given: { x }, rel: 0.012,
          slips: [{ value: mean(x), say: 'That is the arithmetic mean, which the highest titre dominates.' }],
          solution: ['Take the logarithm of each titre, average the logarithms, and turn the average back.', `Mean of the natural logarithms = ${fixed(mean(x.map(Math.log)), 3)}; exp(${fixed(mean(x.map(Math.log)), 3)}) = ${fixed(g, 1)}. The arithmetic mean would be ${fixed(mean(x), 1)}.`],
        };
      },
    },
    {
      id: 'sd-from-ci', depth: 'advanced', make: (d) => {
        const n = d.pick([100, 121, 144, 196, 225, 256]), s = d.num(9, 18, 1), m = d.num(120, 138, 1), h = (1.96 * s) / Math.sqrt(n), lo = Number((m - h).toFixed(2)), hi = Number((m + h).toFixed(2)), out = (Math.sqrt(n) * (hi - lo)) / 3.92;
        return {
          kind: 'number', dp: 1, unit: 'mmHg', stem: `For a meta-analysis you need the standard deviation of a trial arm. The paper gives only n = ${n}, mean ${fixed(m, 1)} mmHg and a 95% confidence interval of ${fixed(lo, 2)} to ${fixed(hi, 2)}.`, ask: 'What was the standard deviation?', answer: out, given: { n, lo, hi }, rel: 0.012,
          slips: [{ value: (hi - lo) / 3.92, say: 'That is the standard error. Multiply it by the square root of n.' }, { value: (hi - lo) / 2, say: 'That is half the width of the interval.' }],
          solution: [`The interval is 2 × 1.96 = 3.92 standard errors wide: SE = (${fixed(hi, 2)} − ${fixed(lo, 2)}) ÷ 3.92 = ${fixed((hi - lo) / 3.92, 3)}.`, `SD = SE × √n = ${fixed((hi - lo) / 3.92, 3)} × ${Math.sqrt(n)} = ${fixed(out, 1)} mmHg. With fewer than about 60 people, use twice the critical value of t in place of 3.92.`],
        };
      },
    },
    {
      id: 'sd-from-iqr', depth: 'advanced', make: (d) => {
        const n = d.step(150, 500, 10), q1 = d.num(10, 13, 1), w = d.num(2, 4, 1), q3 = Number((q1 + w).toFixed(1)), out = (q3 - q1) / (2 * normal.ppf(0.75));
        return {
          kind: 'number', dp: 2, unit: 'g/dL', stem: `A trial arm of ${n} patients is reported as median ${fixed(q1 + w / 2, 1)} (IQR ${fixed(q1, 1)} to ${fixed(q3, 1)}) g/dL, and the distribution looks symmetrical.`, ask: 'Estimate the standard deviation from the interquartile range.', answer: out, given: { q1, q3 }, rel: 0.012,
          slips: [{ value: w / 2, say: 'Half the IQR is less than one standard deviation: in a normal distribution the quartiles lie 0.67 SD from the mean.' }, { value: w, say: 'That is the IQR itself.' }],
          solution: [`In a normal distribution the IQR is about 1.35 standard deviations wide: ${fixed(w, 1)} ÷ 1.35 = ${fixed(w / 1.35, 2)} g/dL.`, 'The estimate rests on symmetry. For skewed data it misleads, and the medians are better pooled as they are.'],
        };
      },
    },
    {
      id: 'pooled', depth: 'advanced', make: (d) => {
        const n1 = d.int(18, 40), n2 = d.int(18, 40), s1 = d.num(8, 13, 1), s2 = d.num(10, 17, 1), sp = Math.sqrt(((n1 - 1) * s1 ** 2 + (n2 - 1) * s2 ** 2) / (n1 + n2 - 2));
        return {
          kind: 'number', dp: 2, unit: 'mmHg', stem: `Two groups have standard deviations of ${fixed(s1, 1)} mmHg (n = ${n1}) and ${fixed(s2, 1)} mmHg (n = ${n2}).`, ask: 'What is their pooled standard deviation?', answer: sp, given: { n1, s1, n2, s2 }, rel: 0.004,
          slips: [{ value: (s1 + s2) / 2, say: 'That is the average of the two. Pool the variances, weighted by their degrees of freedom, then take the square root.' }],
          solution: [`√[(${n1 - 1} × ${fixed(s1, 1)}² + ${n2 - 1} × ${fixed(s2, 1)}²) ÷ ${n1 + n2 - 2}] = √${fixed(sp * sp, 2)} = ${fixed(sp, 2)} mmHg.`],
        };
      },
    },
    {
      id: 'sd-change', depth: 'advanced', make: (d) => {
        const s1 = d.num(9, 14, 1), s2 = d.num(9, 14, 1), r = d.pick([0.4, 0.5, 0.6, 0.7, 0.8]), out = Math.sqrt(s1 ** 2 + s2 ** 2 - 2 * r * s1 * s2);
        return {
          kind: 'number', dp: 1, unit: 'mmHg', stem: `Blood pressure has a standard deviation of ${fixed(s1, 1)} mmHg before treatment and ${fixed(s2, 1)} mmHg after it. The two readings of a patient correlate with r = ${r}.`, ask: 'What is the standard deviation of the change?', answer: out, given: { s1, s2, r }, rel: 0.008,
          slips: [{ value: Math.sqrt(s1 ** 2 + s2 ** 2), say: 'You left out the correlation. Readings of the same patient go together, which makes the changes less spread out.' }, { value: Math.abs(s1 - s2), say: 'Standard deviations cannot be subtracted: work with the variances.' }],
          solution: [`Variance of the change = ${fixed(s1, 1)}² + ${fixed(s2, 1)}² − 2 × ${r} × ${fixed(s1, 1)} × ${fixed(s2, 1)} = ${fixed(out ** 2, 1)}; its square root is ${fixed(out, 1)} mmHg.`],
        };
      },
    },
    {
      id: 'log-ratio', depth: 'advanced', make: (d) => {
        const a = d.num(3.5, 4.4, 2), diff = d.num(0.2, 0.7, 2), b = Number((a - diff).toFixed(2)), r = 10 ** (a - b);
        return {
          kind: 'number', dp: 2, stem: `Bacterial counts were analysed as logarithms to base 10. The mean is ${fixed(a, 2)} in untreated water and ${fixed(b, 2)} in treated water.`, ask: 'How many times higher is the geometric mean count in untreated water?', answer: r, given: { a, b }, rel: 0.01,
          slips: [{ value: a - b, say: 'That is the difference of the logarithms. Turn it back: 10 to that power.' }, { value: Math.exp(a - b), say: 'The logarithms are to base 10, so raise 10 to the difference, not e.' }],
          solution: [`A difference of logarithms becomes a ratio when it is turned back: 10^(${fixed(a, 2)} − ${fixed(b, 2)}) = 10^${fixed(a - b, 2)} = ${fixed(r, 2)}.`],
        };
      },
    },
    {
      id: 'shapiro', depth: 'advanced', make: (d) => {
        const big = d.yes();
        const O = ['Use the mean and the standard deviation: in a sample this large the test reacts to departures that do not matter', 'Use the median, because the data are proved not to be normal', 'The test shows nothing about normality: so few values cannot reveal a departure', 'The data are proved to be normal'];
        const n = big ? d.step(1800, 4200, 200) : d.int(7, 11), p = big ? d.pick([0.002, 0.008, 0.013, 0.021]) : d.pick([0.18, 0.27, 0.34, 0.46]);
        return {
          kind: 'choice', stem: big ? `The histogram of ${count(n)} birth weights is bell-shaped. The Shapiro-Wilk test gives p = ${p}.` : `A pilot study has ${n} patients. The Shapiro-Wilk test of their creatinine values gives p = ${p}.`, ask: 'What follows?', options: O, answer: big ? O[0] : O[2],
          solution: [big ? 'A test of normality asks whether any departure exists, not whether it matters. With thousands of values it finds one almost always; the shape of the histogram and the size of the sample decide.'
            : `With ${n} values the test has little power: skewed data pass it often. Say what you know of the measure itself, look at the values, and use a method that does not lean on normality.`],
        };
      },
    },
    {
      id: 'median-ci', depth: 'advanced', make: (d) => {
        const n = d.pick([9, 10, 11, 12, 14, 15, 17, 18]), c = ciMedian(Float64Array.from({ length: n }, (_, i) => i + 1)), [l, u] = c.ranks;
        const O = ['The limits are values of the sample, so the cover moves in steps, and the next narrower pair falls below 95%', 'The sample is too small for a confidence interval', 'A median always needs a 99% interval', 'The program has rounded the limits outwards'];
        return {
          kind: 'choice', stem: `The 95% confidence interval for the median of ${n} values runs from the ${ord(l)} to the ${ord(u)} smallest value. The program reports its true cover as ${fixed(100 * c.coverage, 1)}%.`, ask: 'Why is it not 95%?', options: O, answer: O[0],
          solution: [`The interval rests on the binomial distribution: how often would fewer than ${l} of ${n} values fall below the true median? Only whole ranks are possible. Say which method you used, and give the cover when the sample is small.`],
        };
      },
    },
  ],
};

export default DESCRIBE;
