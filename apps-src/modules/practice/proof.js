/* Practice bank: checking a draft. The papers are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { fixed, pValue } from '../../engine/format.js';
import { chiSquare, studentT } from '../../engine/dist.js';

const pct = (x, dp = 0) => `${fixed(100 * x, dp)}%`, neg = (x, dp) => `${x < 0 ? '−' : ''}${fixed(Math.abs(x), dp)}`;
const FIT = ['p must be below 0.05', 'p must be above 0.05', 'They fit together'];

export const PROOF_BANK = {
  id: 'proof', stage: 'report', version: 1, title: 'Numbers and Style of a Draft',
  lede: 'The last look before a paper leaves the house: do the numbers add up, do they agree with each other, and do the words say what was found?',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'percent', depth: 'basic', make: (d) => {
        const n = d.int(61, 240), x = d.int(Math.ceil(n * 0.15), Math.floor(n * 0.7)), v = (100 * x) / n, wrong = Math.round(v) + d.pick([-6, -4, 3, 5, 7]);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.51, stem: `A draft says: "${x} of ${n} children (${wrong}%) were fully immunised."`, ask: 'Which percentage is right?', answer: v, given: { x, n },
          slips: [{ value: wrong, say: 'That is the number of the draft. Work it out again.' }], solution: [`${x} ÷ ${n} = ${fixed(x / n, 3)}, or ${fixed(v, 0)}%. Often a table was changed after the text had been written.`],
        };
      },
    },
    {
      id: 'total', depth: 'basic', make: (d) => {
        const a = d.int(41, 120), b = d.int(31, 90), c = d.int(12, 40), t = a + b + c, wrong = t + d.pick([-10, -9, 9, 10, 18]);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'patients', stem: 'A table of a draft:', table: { columns: ['Severity', 'Patients'], rows: [['Mild', String(a)], ['Moderate', String(b)], ['Severe', String(c)], ['All', String(wrong)]] }, ask: 'What should stand in the last row?', answer: t, given: { a, b, c },
          slips: [{ value: wrong, say: 'That is what stands there. Add the three rows.' }], solution: [`${a} + ${b} + ${c} = ${t}, and not ${wrong}. Either the sum is wrong or one of the rows. Go back to the data, and do not guess.`],
        };
      },
    },
    {
      id: 'odd-one', depth: 'basic', make: (d) => {
        const make = () => { const n = d.pick([40, 50, 60, 80, 120, 150, 200]), k = d.pick([0.2, 0.25, 0.3, 0.4, 0.45]); return Number.isInteger(n * k) ? [n * k, n, Math.round(100 * k)] : null; };
        const good = []; while (good.length < 3) { const g = make(); if (g && !good.some((h) => h[1] === g[1])) good.push(g); }
        const n = d.pick([90, 140, 160, 180]), k = d.pick([0.2, 0.3, 0.35].filter((x) => Number.isInteger(Math.round(n * x * 100) / 100))), x = Math.round(n * k), bad = [x, n, Math.round(100 * k) + d.pick([8, 10, 12])];
        const say = ([a, b, c]) => `${a} of ${b} (${c}%)`;
        return { kind: 'choice', stem: 'Four results stand in a draft.', ask: 'Which one cannot be right?', options: [say(bad), ...good.map(say)], answer: say(bad), solution: [`${x} ÷ ${n} = ${pct(k)}. A rough look is enough: a tenth of ${n} is ${n / 10}.`] };
      },
    },
    {
      id: 'abstract-differs', depth: 'basic', make: (d) => {
        const n = d.int(310, 890), m = n + d.pick([9, 18, 27, -9, -18]);
        const O = ['Look into the data, and correct whichever is wrong', 'Keep the larger number', 'Write the mean of both', 'Leave it: nobody compares them'];
        return { kind: 'choice', stem: `The abstract says ${n} participants, the methods say ${m}.`, ask: 'What do you do?', options: O, answer: O[0], solution: ['In six medical journals between 18% and 68% of the abstracts had numbers that differed from the paper or were not in it at all (Pitkin and colleagues, 1999). Write the abstract last, and copy its numbers from the final tables.'] };
      },
    },
    {
      id: 'impossible', depth: 'basic', make: (d) => {
        const [stem, right, why, ...rest] = d.pick([
          ['Mean haemoglobin 112 g/dL', '11.2 g/dL or 112 g/L', 'Somebody has mixed up two units.', '112 mg/dL', '1.12 g/dL', 'It is right for men'],
          ['Mean birth weight 2.9 g', '2.9 kg or 2,900 g', 'The kilogram was lost.', '290 g', '29 kg', 'It is right for twins'],
          ['Body mass index 242 kg/m²', '24.2 kg/m²', 'The decimal point was lost.', '2.42 kg/m²', '242 g/m²', 'It is right for athletes'],
          ['Mean temperature 99.1 °C', '99.1 °F or 37.3 °C', 'The thermometer was in Fahrenheit.', '9.91 °C', '199.1 °F', 'It is right for a high fever'],
        ]);
        return { kind: 'choice', stem: `In a draft stands: "${stem}".`, ask: 'What was probably meant?', options: [right, ...rest], answer: right, solution: [`${why} A program will never notice. Ask of every number whether you have ever seen such a patient.`] };
      },
    },
    {
      id: 'past-tense', depth: 'basic', make: (d) => {
        const [good, ...bad] = d.pick([
          ['We measured the blood pressure twice, and used the mean', 'We will measure the blood pressure twice, and use the mean', 'The blood pressure is measured twice, and the mean is used', 'Measure the blood pressure twice, and use the mean'],
          ['Two nurses visited each household', 'Two nurses will visit each household', 'Two nurses would be visiting each household', 'Each household is to be visited by two nurses'],
        ]);
        return { kind: 'choice', stem: 'A paper was made from the protocol of a study. The study is finished.', ask: 'Which sentence belongs in the methods?', options: [good, ...bad], answer: good, solution: ['Methods and results tell what happened: past tense. "Will" in a finished paper shows that the protocol was copied, and the reader wonders what else was.'] };
      },
    },
    {
      id: 'spelling', depth: 'basic', make: (d) => {
        const sets = d.pick([[['anaemia, labour, programme', 'British'], ['anemia, labor, program', 'American']], [['haemoglobin, centre, oedema', 'British'], ['hemoglobin, center, edema', 'American']], [['diarrhoea, paediatric, behaviour', 'British'], ['diarrhea, pediatric, behavior', 'American']]]);
        const want = d.pick([0, 1]), mix = [`${sets[0][0].split(', ')[0]}, ${sets[1][0].split(', ')[1]}, ${sets[0][0].split(', ')[2]}`, `${sets[1][0].split(', ')[0]}, ${sets[0][0].split(', ')[1]}, ${sets[1][0].split(', ')[2]}`];
        return { kind: 'choice', stem: `A journal asks for ${sets[want][1]} spelling.`, ask: 'Which set of words fits?', options: [sets[want][0], sets[1 - want][0], ...mix], answer: sets[want][0], solution: ['Both are right. A mixture is not. Set the language of the document first, and leave names of organisations and titles of papers as they are.'] };
      },
    },
    {
      id: 'abbreviation', depth: 'basic', make: (d) => {
        const [s, w] = d.pick([['The SHG members were counselled on IFA and THR.', 'SHG, IFA and THR'], ['PW with SCT were referred to the DHH.', 'PW, SCT and DHH'], ['The MO of the CHC examined all SAM children.', 'MO, CHC and SAM']]);
        const O = ['Write the words out, and shorten only what comes up many times', 'Put a list of abbreviations at the end, and change nothing', 'Shorten the other words as well', 'Nothing: everybody knows them'];
        return { kind: 'choice', stem: `From an abstract: "${s}"`, ask: `What is the best advice on ${w}?`, options: O, answer: O[0], solution: ['Your readers sit in other states and other countries. A word that appears twice needs no short form, and the abstract should need none at all.'] };
      },
    },
    {
      id: 'fresh-eyes', depth: 'basic', make: (d) => {
        const O = ['Somebody who has not worked on it, with the tables beside it', 'You, for the eleventh time, on the same evening', 'The spelling checker alone', 'Nobody: the reviewers will find the rest'];
        return { kind: 'choice', stem: d.pick(['You have read your draft ten times.', 'The paper is to be sent tomorrow.']), ask: 'Who should read it next?', options: O, answer: O[0], solution: ['After ten times one reads what one meant, and not what stands there. Ask the reader to tell you in two sentences what was found. If these are not your two sentences, the draft is not clear.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'grim', depth: 'intermediate', make: (d) => {
        const n = d.pick([12, 14, 15, 16, 18, 20, 24, 28]), k = d.int(2 * n, 4 * n), good = k / n, step = 1 / n;
        // A mean between two that are possible: one third of the way to the next one.
        const shown = Math.round(100 * (good + step / 3)) / 100, near = Math.round(shown * n) / n, t = Math.round(near * n);
        return {
          kind: 'number', dp: 2, tol: 0.006, stem: `${n} mothers were asked for the number of their children. The draft gives a mean of ${fixed(shown, 2)}. With ${n} whole numbers this mean is not possible.`, ask: 'Which is the nearest mean that is possible?', answer: near, given: { shown, n },
          slips: [{ value: shown, say: 'This one is not possible: multiply it by the number of mothers.' }], solution: [`${fixed(shown, 2)} × ${n} = ${fixed(shown * n, 2)}, and the children must be a whole number: ${t}. ${t} ÷ ${n} = ${fixed(near, 2)}. This check has a name, GRIM (Brown and Heathers, 2017). Of 71 papers in psychology 36 had at least one impossible mean.`],
        };
      },
    },
    {
      id: 'grim-which', depth: 'intermediate', make: (d) => {
        const n = d.pick([12, 15, 16, 18, 20]), ks = []; while (ks.length < 4) { const k = d.int(Math.ceil(2.1 * n), 4 * n); if (!ks.includes(k) && !ks.some((x) => Math.abs(x - k) < 2)) ks.push(k); }
        const f = (k) => fixed(k / n, 2), bad = fixed(Math.round(100 * ((ks[0] + 0.45) / n)) / 100, 2);
        return { kind: 'choice', stem: `${n} patients marked their pain with a whole number from 1 to 5.`, ask: 'Which of these means is not possible?', options: [bad, f(ks[1]), f(ks[2]), f(ks[3])], answer: bad, solution: [`${bad} × ${n} = ${fixed(Number(bad) * n, 2)}. The sum of ${n} whole numbers must be a whole number. For the others it is: ${[1, 2, 3].map((i) => `${f(ks[i])} × ${n} = ${ks[i]}`).join(', ')}, apart from rounding.`] };
      },
    },
    {
      id: 'possible-percent', depth: 'intermediate', make: (d) => {
        const n = d.pick([30, 35, 45]), k = d.int(Math.ceil(n * 0.3), Math.floor(n * 0.7)), step = 100 / n, v = (100 * k) / n, good = `${fixed(v, 1)}%`;
        const bad = [v + step * 0.45, v - step * 0.5, v + step * 1.5].map((x) => `${fixed(x, 1)}%`);
        return { kind: 'choice', stem: `A group had ${n} patients, and nobody is missing.`, ask: 'Which share of them can have improved?', options: [good, ...bad], answer: good, solution: [`Patients come whole: ${k} of ${n} is ${good}. One patient more or less is a step of ${fixed(step, 1)} points, and nothing lies between. In a small group give the numbers, and keep the percentages out.`] };
      },
    },
    {
      id: 'middle-difference', depth: 'intermediate', make: (d) => {
        const lo = d.int(-15, 20) / 10, w = d.int(25, 70) / 10, hi = lo + w * 2, mid = lo + w, wrong = mid + ((mid > 2 ? d.pick([-1, 1]) : 1) * d.int(8, 15)) / 10;
        return {
          kind: 'number', dp: 1, tol: 0.06, unit: 'mmHg', stem: `"The blood pressure fell by ${neg(wrong, 1)} mmHg more with the new tablet (95% CI ${neg(lo, 1)} to ${neg(hi, 1)})." The interval was copied correctly.`, ask: 'Which difference fits this interval?', answer: mid, given: { lo, hi },
          slips: [{ value: wrong, say: 'That is the number of the draft. Where in the interval should it lie?' }], solution: [`The estimate of a difference lies in the middle: (${neg(lo, 1)} + ${neg(hi, 1)}) ÷ 2 = ${neg(mid, 1)}.`],
        };
      },
    },
    {
      id: 'middle-ratio', depth: 'intermediate', make: (d) => {
        const [lo, hi] = d.pick([[0.8, 1.8], [1.2, 4.8], [0.5, 2], [1.1, 4.4], [0.6, 1.35], [1.25, 5], [0.4, 0.9], [1.6, 3.6]]), v = Math.sqrt(lo * hi);
        return {
          kind: 'number', dp: 2, tol: 0.006, stem: `A draft gives an odds ratio of ${fixed((lo + hi) / 2, 2)} (95% CI ${fixed(lo, 2)} to ${fixed(hi, 2)}). The interval is right.`, ask: 'Which odds ratio belongs to it, the square root of (lower limit × upper limit)?', answer: v, given: { lo, hi },
          slips: [{ value: (lo + hi) / 2, say: 'That is the middle of a difference. Ratios have their middle on the logarithmic scale.' }], solution: [`√(${fixed(lo, 2)} × ${fixed(hi, 2)}) = ${fixed(v, 2)}. The interval of a ratio reaches further up than down.`],
        };
      },
    },
    {
      id: 'p-and-interval', depth: 'intermediate', make: (d) => {
        const [k, s, why] = d.pick([
          [0, 'difference 4.0 points (95% CI 1.1 to 6.9), p = 0.21', 'The interval leaves out 0.'], [0, 'odds ratio 1.90 (95% CI 1.20 to 3.01), p = 0.13', 'The interval leaves out 1.'], [1, 'risk ratio 0.80 (95% CI 0.58 to 1.10), p = 0.01', 'The interval includes 1.'],
          [1, 'difference 2.5 mmHg (95% CI −0.9 to 5.9), p = 0.03', 'The interval includes 0.'], [2, 'risk ratio 0.70 (95% CI 0.55 to 0.89), p = 0.004', 'The interval leaves out 1, and p is below 0.05.'], [2, 'difference 1.2 days (95% CI −0.8 to 3.2), p = 0.24', 'The interval includes 0, and p is above 0.05.'],
        ]);
        return { kind: 'choice', keep: true, stem: `From a draft: "${s}".`, ask: 'Do interval and p-value fit together?', options: FIT, answer: FIT[k], solution: [`${why}${k === 2 ? '' : ' One of the numbers is wrong.'} For a ratio look at 1, for a difference at 0.`] };
      },
    },
    {
      id: 'chi-p', depth: 'intermediate', make: (d) => {
        const x = d.int(21, 98) / 10, p = chiSquare.sf(x, 1), P = pValue(p);
        return {
          kind: 'p', stem: `A draft says: "The difference was ${p > 0.05 ? '' : 'not '}significant (χ² = ${fixed(x, 1)}, 1 degree of freedom, p = ${p > 0.05 ? '0.02' : '0.20'})." The value of χ² is right.`, ask: 'Which p-value belongs to it?', answer: p, given: { x },
          solution: [`χ² = ${fixed(x, 1)} with 1 degree of freedom gives p = ${P.exact}. For one degree of freedom keep two landmarks in mind: 3.84 belongs to 0.05, and 6.63 to 0.01.`],
        };
      },
    },
    {
      id: 'which-base', depth: 'intermediate', make: (d) => {
        const s = d.pick([80, 100, 120]), a = Math.round(s * d.pick([0.25, 0.3, 0.35])), n = d.pick([200, 240, 300]), b = Math.round(n * 0.1), share = pct(a / s), other = pct(a / (a + b));
        const O = [`Of the smokers ${share} had a chronic cough`, `Of those with a chronic cough ${share} were smokers`, `Of all people ${share} were smokers with a chronic cough`, `Smoking causes ${share} of all chronic coughs`];
        return { kind: 'choice', stem: `${a} of ${s} smokers and ${b} of ${n} others had a chronic cough.`, ask: 'Which sentence is true?', options: O, answer: O[0], solution: [`${a} ÷ ${s} = ${share}. Seen from the other side, ${a} of the ${a + b} who coughed were smokers, or ${other}. Say after every percentage of whom it is a share.`] };
      },
    },
    {
      id: 'one-word', depth: 'intermediate', make: (d) => {
        const [bad, good, why, ...rest] = d.pick([
          ['In this cross-sectional study the incidence of anaemia was 45%.', 'The prevalence of anaemia was 45%', 'Incidence counts new cases over a time. One visit shows who is ill now.', 'The incidence of anaemia was 45 per cent', 'The mortality of anaemia was 45%', 'The risk of anaemia was 45% in a year'],
          ['A multivariate logistic regression was done, with low birth weight as the outcome.', 'A multivariable logistic regression was done', 'Multivariate means several outcomes at once. Here there is one outcome, and several variables that may explain it.', 'A bivariate logistic regression was done', 'A multiple correlation was done', 'A multifactorial experiment was done'],
          ['The odds ratio was 3.0: tobacco users were three times as likely to have high blood pressure (60% of them had it).', 'Tobacco users had three times the odds of high blood pressure', 'Odds are no risks. With an outcome that is so common the two differ widely.', 'Tobacco users had three times the risk', 'Tobacco triples the blood pressure', 'Three in four users had high blood pressure'],
        ]);
        return { kind: 'choice', stem: `From a draft: "${bad}"`, ask: 'Which wording is right?', options: [good, ...rest], answer: good, solution: [why] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'largest-sd', depth: 'advanced', make: (d) => {
        const [lo, hi] = d.pick([[1, 5], [0, 10], [1, 7]]), m = d.int(lo * 10 + 12, hi * 10 - 12) / 10, v = Math.sqrt((hi - m) * (m - lo));
        return {
          kind: 'number', dp: 1, tol: 0.06, stem: `On a scale from ${lo} to ${hi} the mean was ${fixed(m, 1)}, with a standard deviation of ${fixed(v + d.pick([0.6, 0.9, 1.2]), 1)}. There were 300 patients.`, ask: 'What is the largest SD that is possible with this mean, √((highest value − mean) × (mean − lowest value))?', answer: v, given: { lo, hi, m },
          slips: [{ value: (hi - m) * (m - lo), say: 'Now take the square root.' }, { value: (hi - lo) / 2, say: 'That is the largest SD of all, and it needs a mean in the middle.' }], solution: [`√((${hi} − ${fixed(m, 1)}) × (${fixed(m, 1)} − ${lo})) = ${fixed(v, 1)}. It is reached when all patients mark one of the two ends. The number in the draft lies above it, and cannot be right.`],
        };
      },
    },
    {
      id: 't-p', depth: 'advanced', make: (d) => {
        const df = d.pick([18, 24, 28, 38, 48, 58]), t = d.int(16, 34) / 10, p = studentT.twoSided(t, df), P = pValue(p);
        return {
          kind: 'p', stem: `"The groups differed (t = ${fixed(t, 1)}, ${df} degrees of freedom, p = ${p < 0.02 ? '0.06' : '0.001'})." The value of t is right.`, ask: 'Which two-sided p-value belongs to it?', answer: p, given: { t, df },
          solution: [`t = ${fixed(t, 1)} with ${df} degrees of freedom gives p = ${P.exact}. The tool finds such cases by itself. In Nature and the BMJ 11 to 12% of the results that could be checked did not fit (García-Berthou and Alcaraz, 2004).`],
        };
      },
    },
    {
      id: 'df-missing', depth: 'advanced', make: (d) => {
        const a = d.int(20, 60), b = d.int(20, 60), miss = d.int(3, 11);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'people', stem: `Two groups of ${a} and ${b} people are compared with a t-test. The draft reports t with ${a + b - 2 - miss} degrees of freedom.`, ask: 'How many people are not in this test?', answer: miss, given: { a, b, df: a + b - 2 - miss },
          slips: [{ value: miss + 2, say: 'A t-test of two groups has two degrees of freedom fewer than people.' }], solution: [`With everybody it would be ${a} + ${b} − 2 = ${a + b - 2}. ${a + b - 2} − ${a + b - 2 - miss} = ${miss}. The degrees of freedom tell what the text has left out. Say who is missing, and why.`],
        };
      },
    },
    {
      id: 'one-error', depth: 'advanced', make: (d) => {
        const q = d.pick([2, 3, 4, 5]), n = d.pick([10, 15, 20, 30]), v = 1 - (1 - q / 100) ** n;
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `A careful author makes a mistake in ${q}% of all numbers that she types. Her paper has ${n} numbers.`, ask: 'What is the chance of at least one mistake?', answer: 100 * v, given: { q, n },
          slips: [{ value: q * n, say: 'Adding up would pass 100% with more numbers. Start with the chance that all are right.' }, { value: 100 * (1 - v), say: 'That is the chance that all numbers are right.' }], solution: [`All ${n} are right with ${pct(1 - v)} (${fixed(1 - q / 100, 2)} multiplied ${n} times), so at least one is wrong with ${pct(v)}. Care is not enough. Let the script write the numbers, and have them read by a second person.`],
        };
      },
    },
    {
      id: 'quoted-wrongly', depth: 'advanced', make: (d) => {
        const O = ['Read the paper of 1998, and see whether it says so', 'Cite the paper of 1998, as the review does', 'Cite both, to be safe', 'Leave out the reference'];
        return { kind: 'choice', stem: `A review says that ${d.pick(['two in three patients come back for the third visit', 'half of all forms have a gap', 'one household in ten has moved within a year'])}, with a reference to a paper of 1998. You want to use the sentence.`, ask: 'What do you do first?', options: O, answer: O[0], solution: ['About one in four quotations in medical papers has an error, and about one in eight a major one: the source does not say what it is cited for (Jergas and Baethge, 2015). Cite only what you have read.'] };
      },
    },
    {
      id: 'sum-99', depth: 'advanced', make: (d) => {
        const sets = d.pick([['33.3%', '33.3%', '33.3%', '99.9%'], ['11.1%', '44.4%', '44.4%', '99.9%'], ['16.7%', '16.7%', '66.7%', '100.1%']]);
        const O = ['Nothing but rounding: say so in a note', 'One patient is missing', 'One of the shares must be changed until the sum is 100%', 'The table must be taken out'];
        return { kind: 'choice', stem: `The shares of a table are ${sets[0]}, ${sets[1]} and ${sets[2]}. They add up to ${sets[3]}.`, ask: 'What is wrong?', options: O, answer: O[0], solution: ['Each share was rounded on its own. Never bend a number to make a sum look nice. If the sum were 97%, somebody would be missing.'] };
      },
    },
    {
      id: 'last-digit', depth: 'advanced', make: (d) => {
        const n = d.pick([200, 300, 400]), x = Math.round(n * d.pick([0.55, 0.6, 0.7]));
        const O = ['They were rounded to the nearest ten while reading', 'Blood pressures end in 0 by nature', 'The patients were all treated', 'The sample is too large'];
        return { kind: 'choice', stem: `In a data set of ${n} blood pressures ${x} end in 0. They were read with a mercury instrument that is marked in steps of 2 mmHg.`, ask: 'What is the likely reason?', options: O, answer: O[0], solution: [`About a fifth would be expected, or ${n / 5}. Digit preference can push people over a limit such as 140. Look at the last digits before you analyse, and say in the paper what you found.`] };
      },
    },
    {
      id: 'polished', depth: 'advanced', make: (d) => {
        const O = ['Compare every sentence and every number with your own version', 'Send it, as the language is now better', 'Ask the same tool whether all is right', 'Remove the references, as they may have changed'];
        return { kind: 'choice', stem: d.pick(['A chatbot has polished the English of your paper.', 'A language service has edited your draft.']), ask: 'What comes before you send it?', options: O, answer: O[0], solution: ['A smoother sentence can say something else: "associated with" becomes "leads to", "may" disappears, a number moves. You answer for each word. Say in the paper that you used the tool.'] };
      },
    },
  ],
};

export default PROOF_BANK;
