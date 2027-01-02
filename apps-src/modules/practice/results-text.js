/* Practice bank: results in words and tables. The studies are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { fixed } from '../../engine/format.js';

const FORM = ['A sentence', 'A table', 'A figure'];
const neg = (x, dp = 1) => `${x < 0 ? '−' : ''}${fixed(Math.abs(x), dp)}`;
/** Cole's rule of four: two significant digits if the first one is 4 or more, otherwise three. */
const four = (x) => { const e = Math.floor(Math.log10(x)), first = Math.floor(x / 10 ** e), dp = Math.max(0, (first >= 4 ? 1 : 2) - e); return fixed(x, dp); };

export const RESULTS_BANK = {
  id: 'results-text', stage: 'report', version: 1, title: 'Results to Text and Table 1',
  lede: 'Saying what was found: the right numbers, with the right digits, in words that claim neither too much nor too little.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'percent', depth: 'basic', make: (d) => {
        const n = d.step(120, 480, 20), x = Math.round(n * d.num(0.12, 0.68, 2));
        return {
          kind: 'number', dp: 0, tol: 0.51, unit: '%', stem: `${x} of ${n} women were anaemic.`, ask: 'Which percentage do you write (a whole number)?', answer: (100 * x) / n, given: { x, n },
          slips: [{ value: (100 * (n - x)) / n, say: 'That is the share of the women who were not anaemic.' }],
          solution: [`${x} ÷ ${n} × 100 = ${fixed((100 * x) / n, 1)}, so ${fixed((100 * x) / n, 0)}%. Write "${x} of ${n} (${fixed((100 * x) / n, 0)}%)". From 10% on, a whole number is enough (Cole, 2015).`],
        };
      },
    },
    {
      id: 'digits', depth: 'basic', make: (d) => {
        const m = d.num(36, 58, 4), s = d.num(11, 16, 4);
        const O = [`${fixed(m, 0)} (SD ${fixed(s, 0)})`, `${fixed(m, 2)} (SD ${fixed(s, 2)})`, `${fixed(m, 4)} (SD ${fixed(s, 4)})`, `${10 * Math.round(m / 10)} (SD ${10 * Math.round(s / 10)})`];
        return { kind: 'choice', stem: `The program prints: mean age ${fixed(m, 4)} years, SD ${fixed(s, 4)}. People gave their age in whole years.`, ask: 'What belongs in the paper?', options: O, answer: O[0], solution: ['Nobody knows the mean age to within an hour. Two digits for the SD, and the mean to the same place (Cole, 2015). Too many digits hide the number.'] };
      },
    },
    {
      id: 'p-zero', depth: 'basic', make: (d) => {
        const O = ['p < 0.001', 'p = 0.000', 'p = 0', 'p = NS'];
        return { kind: 'choice', stem: `The program prints ${d.pick(['"Sig. 0.000"', '"p-value: 0.000"', '"P = 0.0000"'])}.`, ask: 'What do you write?', options: O, answer: O[0], solution: ['The true value is very small, and never zero. Above 0.001 give the p-value itself, such as p = 0.03 or p = 0.4.'] };
      },
    },
    {
      id: 'sentence', depth: 'basic', make: (d) => {
        const a = d.step(24, 32, 2), b = a + d.pick([16, 18, 20]), p = a / 200, q = b / 200, w = 196 * Math.sqrt((p * (1 - p) + q * (1 - q)) / 200), g = (b - a) / 2;
        const O = [
          `Infections were less frequent with the new dressing (${a} of 200, ${a / 2}%) than with the old (${b} of 200, ${b / 2}%); difference ${g} points, 95% CI ${fixed(g - w, 0)} to ${fixed(g + w, 0)}`,
          'The chi-square test showed a significant result for the two dressings (p < 0.05)',
          'The new dressing was found to be highly effective in our patients',
          'There was a difference between the groups, as can be seen in Table 2',
        ];
        return { kind: 'choice', stem: 'Four students describe the same result.', ask: 'Whose sentence tells the reader what was found?', options: O, answer: O[0], solution: ['Who, how many, in which direction, how large, how precise. The test comes last, if at all. A reader should not have to open the table to learn the result.'] };
      },
    },
    {
      id: 'points', depth: 'basic', make: (d) => {
        const a = d.step(20, 50, 5), b = a + d.pick([5, 10, 15, 20]);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'points', label: 'Percentage points', stem: `After a campaign ${b}% of the mothers know the danger signs, before it ${a}%.`, ask: 'By how many percentage points did knowledge rise?', answer: b - a, given: { a, b },
          slips: [{ value: (100 * (b - a)) / a, say: 'That is the relative rise, in per cent of the start. The question asks for the difference between the two percentages.' }],
          solution: [`${b} − ${a} = ${b - a} points. "A rise of ${fixed((100 * (b - a)) / a, 0)}%" is true as well, and sounds like something else. Write "from ${a}% to ${b}%", and nobody can go wrong.`],
        };
      },
    },
    {
      id: 'denominator', depth: 'basic', make: (d) => {
        const n = d.pick([180, 200, 240, 300]), miss = d.pick([15, 20, 30]), x = Math.round((n - miss) * d.pick([0.3, 0.4, 0.55]));
        return {
          kind: 'number', dp: 1, unit: '%', stem: `${n} patients were asked whether they had been vaccinated. ${miss} did not answer, and ${x} said yes.`, ask: 'What share of those who answered had been vaccinated?', answer: (100 * x) / (n - miss), given: { n, miss, x },
          slips: [{ value: (100 * x) / n, say: 'That counts those who did not answer as not vaccinated.' }],
          solution: [`${x} ÷ (${n} − ${miss}) = ${x} ÷ ${n - miss} = ${fixed((100 * x) / (n - miss), 1)}%. Write the denominator next to the percentage, and say how many did not answer.`],
        };
      },
    },
    {
      id: 'belongs', depth: 'basic', make: (d) => {
        const O = ['This was probably due to the better roads in these villages', 'The median delay was 4 days (interquartile range 2 to 9)', 'Delay was longer in hill villages (6 days) than in the plains (3 days)', 'Of 320 patients, 14 had no date of onset, and were left out'];
        return { kind: 'choice', stem: d.pick(['Four sentences stand in the results section of a paper.', 'You check the results section of a thesis.']), ask: 'Which one does not belong there?', options: O, answer: O[0], solution: ['Results say what was found. Why it may be so is for the discussion. A "probably" in the results is a warning sign.'] };
      },
    },
    {
      id: 'form', depth: 'basic', make: (d) => {
        const [k, stem, why] = d.pick([[0, 'The mean length of stay in two groups', 'Two numbers need no table.'], [1, 'Age, sex, education, distance and nine other variables in two groups', 'Many exact numbers, to be looked up: a table.'], [2, 'The number of cases in each week of two years', 'A shape is seen in a figure, and lost in a table of 104 numbers.'], [0, 'How many were asked, how many agreed', 'Three numbers fit into a sentence.'], [2, 'How a score changed from visit to visit in two groups', 'Two lines show it at a glance.']]);
        return { kind: 'choice', keep: true, stem: `You want to show: ${stem[0].toLowerCase()}${stem.slice(1)}.`, ask: 'Which form fits best?', options: FORM, answer: FORM[k], solution: [`${why} Say each thing once: the text names the main point of a table, and does not repeat it.`] };
      },
    },
    {
      id: 'table-one', depth: 'basic', make: (d) => {
        const O = ['Who the participants are', 'Which treatment is better', 'Which variables are significant', 'How the sample size was calculated'];
        return { kind: 'choice', stem: `The first table of a ${d.pick(['trial', 'cohort study', 'survey'])} lists age, sex, education and disease for each group.`, ask: 'What should it tell the reader?', options: O, answer: O[0], solution: ['With it a reader can ask: are these people like mine, and are the groups alike? Numbers and percentages for groups, mean and SD or median and quartiles for measurements, and the number of missing values.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'sd-from-se', depth: 'intermediate', make: (d) => {
        const n = d.pick([64, 81, 100, 144]), se = d.pick([0.15, 0.2, 0.25, 0.3]), m = d.num(10.5, 12.5, 1);
        return {
          kind: 'number', dp: 1, tol: 0.06, unit: 'g/dL', stem: `A paper gives the haemoglobin of ${n} women as ${fixed(m, 1)} ± ${fixed(se, 2)} g/dL, and says in small print that this is the standard error.`, ask: 'What is the standard deviation (SE × √n)?', answer: se * Math.sqrt(n), given: { n, se },
          slips: [{ value: se / Math.sqrt(n), say: 'The other way round: the SE is the SD divided by √n.' }, { value: se * n, say: 'Take the root of n first.' }],
          solution: [`${fixed(se, 2)} × √${n} = ${fixed(se, 2)} × ${Math.sqrt(n)} = ${fixed(se * Math.sqrt(n), 1)} g/dL. The women differ by this much. The small number made them look alike.`],
        };
      },
    },
    {
      id: 'plus-minus', depth: 'intermediate', make: (d) => {
        const O = ['Whether 1.8 is a standard deviation or a standard error', 'The median', 'The p-value', 'The name of the program'];
        return { kind: 'choice', stem: `In a table stands: "Haemoglobin: ${fixed(d.num(10.2, 11.9, 1), 1)} ± 1.8".`, ask: 'What is missing for the reader?', options: O, answer: O[0], solution: ['Write "mean (SD)". The SD says how people differ, the SE how well the mean is known. In four journals of anaesthesia 23% of the papers gave the SE where the SD belonged (Nagele, 2003).'] };
      },
    },
    {
      id: 'ci-limit', depth: 'intermediate', make: (d) => {
        const m = d.num(3, 7, 1), se = d.num(0.6, 1.4, 1);
        return {
          kind: 'number', dp: 1, tol: 0.06, unit: 'mmHg', stem: `The difference between two groups is ${fixed(m, 1)} mmHg, with a standard error of ${fixed(se, 1)}. The groups are large.`, ask: 'What is the lower limit of the 95% confidence interval?', answer: m - 1.96 * se, given: { m, se },
          slips: [{ value: m - se, say: 'One standard error is not enough: 95% takes 1.96 of them.' }, { value: m + 1.96 * se, say: 'That is the upper limit.' }],
          solution: [`${fixed(m, 1)} − 1.96 × ${fixed(se, 1)} = ${fixed(m - 1.96 * se, 1)}. In the paper: "${fixed(m, 1)} mmHg (95% CI ${fixed(m - 1.96 * se, 1)} to ${fixed(m + 1.96 * se, 1)})". Use "to": a dash can be read as a minus.`],
        };
      },
    },
    {
      id: 'no-difference', depth: 'intermediate', make: (d) => {
        const O = ['We found no clear difference (4 points, 95% CI −3 to 11)', 'There was no difference between the groups', 'The two treatments are equally good', 'The difference was not significant'];
        return { kind: 'choice', stem: `The cure rate was 4 points higher with the new drug (95% CI −3 to 11, p = ${d.pick(['0.26', '0.27'])}).`, ask: 'Which sentence says this best?', options: O, answer: O[0], solution: ['The data allow for 3 points less and 11 points more. Give the reader the numbers. "No difference" claims something that was not shown, and "not significant" hides what was.'] };
      },
    },
    {
      id: 'claim', depth: 'intermediate', make: (d) => {
        const [x, y, v] = d.pick([['tobacco use', 'hypertension', 'was'], ['cooking with wood', 'chronic cough', 'was'], ['skipping breakfast', 'overweight', 'was']]);
        const O = [`${x[0].toUpperCase()}${x.slice(1)} ${v} associated with ${y}`, `${x[0].toUpperCase()}${x.slice(1)} leads to ${y}`, `${x[0].toUpperCase()}${x.slice(1)} increases ${y}`, `The impact of ${x} on ${y} was strong`];
        return { kind: 'choice', stem: `In a survey made on one day, people with ${x} had ${y} more often.`, ask: 'Which wording can the study keep?', options: O, answer: O[0], solution: ['Leads to, increases, impact, effect: all these words say that one thing makes the other. A survey saw them side by side, and not in which order they came.'] };
      },
    },
    {
      id: 'rule-of-four', depth: 'intermediate', make: (d) => {
        const x = d.pick([d.num(0.42, 0.95, 4), d.num(1.1, 3.9, 4), d.num(0.11, 0.38, 4), d.num(11, 39, 3), d.num(4.1, 9.4, 3)]), right = four(x);
        const O = [right, ...[1, 2, 3, 4, 0].map((k) => fixed(x, k)).filter((t) => t !== right && Number(t) > 0)].filter((t, i, a) => a.indexOf(t) === i).slice(0, 4);
        return { kind: 'choice', stem: `A risk ratio comes out as ${x}. The rule of four says: two significant digits if the first of them is 4 or more, otherwise three.`, ask: 'How is it written?', options: O, answer: right, solution: [`${right}. The same number of decimals for all ratios would be too many for large ones, and too few for small ones (Cole, 2015).`] };
      },
    },
    {
      id: 'recount', depth: 'intermediate', make: (d) => {
        const n = d.step(110, 290, 10), x = Math.round(n * d.num(0.2, 0.6, 2)), wrong = Math.round((100 * x) / n) + d.pick([4, 6, 9]);
        return {
          kind: 'number', dp: 0, tol: 0.51, unit: '%', stem: `In a draft stands: "${x} of ${n} households (${wrong}%) had a toilet." The two counts are right.`, ask: 'Which percentage should stand there (a whole number)?', answer: (100 * x) / n, given: { x, n },
          solution: [`${x} ÷ ${n} = ${fixed((100 * x) / n, 1)}%. Slips like this stay in a draft when numbers are typed by hand, and when the data change after the text was written. Work out every percentage again before you submit.`],
        };
      },
    },
    {
      id: 'order', depth: 'intermediate', make: (d) => {
        const O = ['How many took part, who they were, the primary outcome, the others, harms', 'The most significant result first, the others after it', 'The primary outcome, how many took part, the discussion', 'In the order in which the program printed the tables'];
        return { kind: 'choice', stem: `The results section of a ${d.pick(['trial', 'thesis'])} is being written.`, ask: 'In which order?', options: O, answer: O[0], solution: ['The reader has to know whom the numbers speak of before the numbers come. The primary outcome leads, whatever its p-value is. Harms are results, too.'] };
      },
    },
    {
      id: 'trend', depth: 'intermediate', make: (d) => {
        const p = d.pick(['0.06', '0.07', '0.08']);
        const O = ['Give the estimate with its interval and p-value, and leave out the word "trend"', 'Write "marginally significant"', `Write "p < 0.1"`, 'Add patients until it is below 0.05'];
        return { kind: 'choice', stem: `The draft says: "There was a trend towards fewer admissions (p = ${p})."`, ask: 'What is better?', options: O, answer: O[0], solution: ['A p-value does not move, so it has no trend. Nobody writes of a "trend towards no effect" at p = 0.04. The interval says it all.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'baseline-p', depth: 'advanced', make: (d) => {
        const O = ['Every difference is due to chance, as the groups were made by lot', 'The sample is too small for a test', 'Tests are allowed for the primary outcome only', 'Age is not normally distributed'];
        return { kind: 'choice', stem: `Table 1 of a randomised trial has a column with p-values. For ${d.pick(['age', 'body weight', 'smoking'])} it says p = 0.03.`, ask: 'Why is this column senseless?', options: O, answer: O[0], solution: ['The test asks whether chance made the difference. In a randomised trial it did: the answer is known. Look at how large a difference is, and how strongly it bears on the outcome (Knol and colleagues, 2012).'] };
      },
    },
    {
      id: 'smd', depth: 'advanced', make: (d) => {
        const a = d.int(48, 56), b = a + d.pick([2, 3, 4, 5]), s1 = d.int(9, 12), s2 = d.int(9, 13), v = (b - a) / Math.sqrt((s1 ** 2 + s2 ** 2) / 2);
        return {
          kind: 'number', dp: 2, tol: 0.011, stem: `Mean age: ${b} years (SD ${s2}) in one group, ${a} (SD ${s1}) in the other.`, ask: 'What is the standardised difference, (difference of means) ÷ √((SD₁² + SD₂²) ÷ 2)?', answer: v, given: { a, b, s1, s2 },
          slips: [{ value: b - a, say: 'That is the difference in years. Divide it by the common SD.' }],
          solution: [`√((${s1}² + ${s2}²) ÷ 2) = ${fixed(Math.sqrt((s1 ** 2 + s2 ** 2) / 2), 2)}. ${b - a} ÷ ${fixed(Math.sqrt((s1 ** 2 + s2 ** 2) / 2), 2)} = ${fixed(v, 2)}. It does not grow with the number of people, as a p-value does. Many take 0.1 as the line from which a difference deserves a thought.`],
        };
      },
    },
    {
      id: 'z-from-ci', depth: 'advanced', make: (d) => {
        const m = d.num(2, 6, 1), se = d.num(0.9, 2.2, 2), lo = Math.round(10 * (m - 1.96 * se)) / 10, hi = Math.round(10 * (m + 1.96 * se)) / 10, z = m / ((hi - lo) / 3.92);
        return {
          kind: 'number', dp: 2, tol: 0.02, stem: `A paper reports a difference of ${fixed(m, 1)} points (95% CI ${neg(lo, 1)} to ${fixed(hi, 1)}). You want to check its p-value.`, ask: 'What is z, the difference divided by its standard error, with SE = (upper − lower limit) ÷ 3.92?', answer: z, given: { m, lo, hi },
          slips: [{ value: m / ((hi - lo) / 1.96), say: 'The interval is 2 × 1.96 = 3.92 standard errors wide.' }],
          solution: [`SE = (${fixed(hi, 1)} ${lo < 0 ? '+' : '−'} ${fixed(Math.abs(lo), 1)}) ÷ 3.92 = ${fixed((hi - lo) / 3.92, 2)}. z = ${fixed(m, 1)} ÷ ${fixed((hi - lo) / 3.92, 2)} = ${fixed(z, 2)}. Above 1.96 the p-value must be below 0.05, and the interval must leave out zero. If the paper says otherwise, one of its numbers is wrong.`],
        };
      },
    },
    {
      id: 'inconsistent', depth: 'advanced', make: (d) => {
        const O = ['Difference 3.0 (95% CI 0.6 to 5.4), p = 0.20', 'Difference 3.0 (95% CI −0.8 to 6.8), p = 0.12', 'Difference 3.0 (95% CI 1.0 to 5.0), p = 0.003', 'Difference 3.0 (95% CI −2.9 to 8.9), p = 0.32'];
        return { kind: 'choice', stem: d.pick(['Four lines from four papers:', 'You check four results before they are printed:']), ask: 'In which line do the numbers contradict each other?', options: O, answer: O[0], solution: ['An interval from 0.6 to 5.4 leaves out zero, so p must be below 0.05 (here 0.014). In half of the psychology papers checked by computer at least one p-value did not fit its own test (Nuijten and colleagues, 2016).'] };
      },
    },
    {
      id: 'table-two', depth: 'advanced', make: (d) => {
        const O = ['The model was built for dust; the other numbers answer other questions, if any', 'The model has too few variables', 'The odds ratio for age must be wrong', 'All odds ratios should be added up'];
        return { kind: 'choice', stem: `A model estimates the effect of dust on lung disease, adjusted for age, smoking and income. The table lists an odds ratio for each of them. The authors conclude: "${d.pick(['Smoking doubles the risk', 'A low income doubles the risk'])}."`, ask: 'What is the mistake?', options: O, answer: O[0], solution: ['Each variable would need its own set of confounders. This is the "Table 2 fallacy" (Westreich and Greenland, 2013). Report the exposure of interest, and say for what it was adjusted.'] };
      },
    },
    {
      id: 'crude-adjusted', depth: 'advanced', make: (d) => {
        const a = d.num(2.1, 2.8, 1), b = d.num(1.2, 1.6, 1);
        const O = ['Both, and for what was adjusted and why', 'The crude one, as it is larger', 'The adjusted one alone, as the other is wrong', 'The mean of the two'];
        return { kind: 'choice', stem: `The crude odds ratio is ${fixed(a, 1)}, the adjusted one ${fixed(b, 1)}.`, ask: 'Which one belongs in the paper?', options: O, answer: O[0], solution: ['The step from one to the other shows how much the confounders did. STROBE asks for both, with their intervals, and for the reasons why these variables were chosen.'] };
      },
    },
    {
      id: 'round-late', depth: 'advanced', make: (d) => {
        const [a, b] = d.pick([[3.64, 2.56], [4.44, 3.56], [1.44, 0.56], [2.46, 1.54], [5.48, 4.52]]);
        return {
          kind: 'number', dp: 2, tol: 0.011, stem: `The risks are ${fixed(a, 2)}% and ${fixed(b, 2)}%. In the table they are rounded to ${fixed(a, 0)}% and ${fixed(b, 0)}%.`, ask: 'What is the risk ratio, worked out from the numbers before rounding?', answer: a / b, given: { a, b },
          slips: [{ value: Math.round(a) / Math.round(b), say: 'That is the ratio of the rounded numbers. Round at the very end.' }],
          solution: [`${fixed(a, 2)} ÷ ${fixed(b, 2)} = ${fixed(a / b, 2)}. From the rounded numbers it would be ${fixed(Math.round(a) / Math.round(b), 2)}. Calculate with all digits, and round once, for the eye.`],
        };
      },
    },
    {
      id: 'selective', depth: 'advanced', make: (d) => {
        const O = ['Report all of them, and mark the one that was primary', 'Report the two, and write that the others were not significant', 'Report the two only, as space is short', 'Call the two primary'];
        return { kind: 'choice', stem: `A protocol names ${d.pick([9, 11, 12])} outcomes. Two of them came out with p < 0.05.`, ask: 'How are they reported?', options: O, answer: O[0], solution: ['A reader who sees two "hits" has to know that there were many shots. The estimates of the others also belong in the next meta-analysis. If space is short, use a supplement.'] };
      },
    },
  ],
};

export default RESULTS_BANK;
