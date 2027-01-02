/* Practice bank: data management. The data are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';

const MISS = ['Completely at random (MCAR)', 'At random, given what is known (MAR)', 'Not at random (MNAR)'];
const VERDICT = ['Impossible: look at the form', 'Odd, but possible: check it, and keep it if it is right', 'Nothing to do'];

export const DATA_MANAGEMENT = {
  id: 'data-management', stage: 'prepare', version: 1, title: 'Clean Data From the Start',
  lede: 'Tables that a computer can read, codes, checks and backups; what is missing, and how to keep a secret.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'one-row', depth: 'basic', make: (d) => {
        const n = d.step(120, 400, 20);
        const O = ['One row for each person, one column for each variable', 'One column for each person, one row for each variable', 'One sheet for each village, each with its own headings', 'Men in the upper half of the sheet, women in the lower one'];
        return { kind: 'choice', stem: `${n} people were interviewed once.`, ask: 'How should the sheet be laid out?', options: O, answer: O[0], solution: ['Every statistics program expects this. Village and sex are columns like all others. If people are seen several times, give each visit a row, with the person\'s number in it.'] };
      },
    },
    {
      id: 'one-cell', depth: 'basic', make: (d) => {
        const [x, O] = d.pick([
          ['"130/80"', ['Two columns: systolic 130, diastolic 80', 'One column with 130/80 as text', 'One column with 130.80', 'One column with "normal"']],
          ['"fever, cough"', ['One column for each symptom, with yes or no', 'One column with the symptoms as text', 'One column with the number of symptoms', 'One column with the first symptom']],
          ['"52 kg (with shoes)"', ['52 in the column for weight, and the remark in a column for remarks', '"52 kg (with shoes)" as it stands', '51, to take off the shoes', 'An empty cell']],
        ]);
        return { kind: 'choice', stem: `In one cell of the sheet stands ${x}.`, ask: 'How should it be entered?', options: O, answer: O[0], solution: ['One cell, one fact. A program cannot take a mean of text.'] };
      },
    },
    {
      id: 'missing-code', depth: 'basic', make: (d) => {
        const v = d.pick(['birth weight', 'the number of children', 'haemoglobin']);
        const O = ['An empty cell, or a code that is fixed in the codebook and declared as missing', '0', 'The mean of the others', 'A guess that fits the person'];
        return { kind: 'choice', stem: `For some people ${v} was not recorded.`, ask: 'What belongs in the cell?', options: O, answer: O[0], solution: ['A zero is a value: it pulls the mean down. A code such as 999 is dangerous as well, unless the program has been told. Many a paper had patients 999 years old in its first draft.'] };
      },
    },
    {
      id: 'date', depth: 'basic', make: (d) => {
        const a = d.int(1, 11), b = a + 1, y = 2026, two = (x) => String(x).padStart(2, '0');
        const O = [`${y}-${two(b)}-${two(a)}`, `${two(a)}/${two(b)}/${y}`, `${a}.${b}.${String(y).slice(2)}`, `${two(b)}/${two(a)}/${String(y).slice(2)}`];
        return { kind: 'choice', stem: `A patient came on day ${a} of month ${b} of ${y}.`, ask: 'Which way of writing this date cannot be misread?', options: O, answer: O[0], solution: [`${two(a)}/${two(b)} is one day in India, and another in the United States. Year, month, day is the international standard, and it sorts itself.`] };
      },
    },
    {
      id: 'spellings', depth: 'basic', make: (d) => {
        const [v, xs, code] = d.pick([['sex', 'M, male, Male, m, purush', '1 = male, 2 = female, 3 = other'], ['outcome', 'cured, Cured, CURED, well, ok', '1 = cured, 2 = not cured, 3 = died'], ['block', 'Amba, amba, Amba block, Ambaa, AB', 'one number for each block']]);
        const O = ['A fixed list to choose from, with a code for each answer', 'More time for typing', 'One careful person for all entries', 'Correct it in the paper'];
        return { kind: 'choice', stem: `In the column for ${v} stand: ${xs}.`, ask: 'What would have prevented this?', options: O, answer: O[0], solution: [`To a computer these are five different things. For example: ${code}. The list goes into the codebook, and the form offers nothing else.`] };
      },
    },
    {
      id: 'names', depth: 'basic', make: (d) => {
        const O = ['A study number. Names and numbers stand together in one separate, locked list', 'Name, village and telephone number', 'The name only, without the village', 'The Aadhaar number, as it is unique'];
        return { kind: 'choice', stem: `The data of a study on ${d.pick(['HIV', 'depression', 'sickle cell disease'])} are sent to a statistician.`, ask: 'What identifies each person in the file?', options: O, answer: O[0], solution: ['The statistician does not need the names. And whoever finds the file on a lost pen drive should learn nothing about anybody.'] };
      },
    },
    {
      id: 'backup', depth: 'basic', make: (d) => {
        const O = ['On the laptop, on a second disk, and one copy in another building or on a protected server', 'On the laptop, in two folders', 'On a pen drive that stays in the laptop', 'Printed on paper'];
        return { kind: 'choice', stem: `The laptop with ${d.pick(['eight months', 'a year', 'two years'])} of data may be stolen, or fall into the river.`, ask: 'Where should the data be?', options: O, answer: O[0], solution: ['Three copies, on two kinds of device, one of them elsewhere. And try once whether the copy can be opened. Health data need a password or encryption wherever they lie.'] };
      },
    },
    {
      id: 'original', depth: 'basic', make: (d) => {
        const O = ['Keep the original as it is, and work on a copy', 'Correct the original: then there is only one version', 'Delete what is wrong', 'Colour the corrections red'];
        return { kind: 'choice', stem: `You have found ${d.int(8, 25)} mistakes in the data that came from the field.`, ask: 'What do you do with the file?', options: O, answer: O[0], solution: ['Write down every change: who, when, from what, to what, and why. If a correction was itself a mistake, you can go back. A colour is lost as soon as the file is read by another program.'] };
      },
    },
    {
      id: 'entry-time', depth: 'basic', make: (d) => {
        const n = d.step(200, 800, 50), f = d.step(30, 90, 10), s = d.pick([3, 4, 5]);
        return {
          kind: 'number', dp: 0, tol: 0.6, unit: 'hours', stem: `${n} paper forms with ${f} answers each are to be typed in. One answer takes ${s} seconds.`, ask: 'How many hours of typing is this?', answer: (n * f * s) / 3600, given: { n, f, s },
          slips: [{ value: (n * f * s) / 60, say: 'Those are minutes. Divide by 60 once more.' }],
          solution: [`${n} × ${f} = ${count(n * f)} answers × ${s} = ${count(n * f * s)} seconds ÷ 3,600 = ${fixed((n * f * s) / 3600, 0)} hours. Twice as many if everything is entered twice. With a tablet in the field this work disappears.`],
        };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'verdict', depth: 'intermediate', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'Haemoglobin 121 g/dL', 'Probably 12.1. But look at the form, and do not simply move the point.'],
          [0, 'A man with three pregnancies', 'One of the two answers is wrong. Which one, only the form can tell.'],
          [0, 'Date of birth 2031', 'It lies in the future.'],
          [1, 'A woman of 103 years', 'Rare, but there are such people. Do not throw her out because she does not fit.'],
          [1, 'Systolic blood pressure 236 mmHg', 'It happens. If it is right, it is the most important value of the day: was she referred?'],
          [1, 'Birth weight 5,400 g', 'Rare, for instance when the mother has diabetes. Look it up, and keep it if it is right.'],
          [2, 'A child of 30 months with a weight of 12 kg', 'Quite ordinary.'],
        ]);
        return { kind: 'choice', keep: true, stem: `The check of the data shows: ${stem[0].toLowerCase()}${stem.slice(1)}.`, ask: 'What is this?', options: VERDICT, answer: VERDICT[k], solution: [why, 'Values are corrected because the source says so, and never because they disturb (Van den Broeck and colleagues, 2005).'] };
      },
    },
    {
      id: 'double-entry', depth: 'intermediate', make: (d) => {
        const n = d.step(4000, 20000, 1000), e = d.int(20, 160);
        return {
          kind: 'number', dp: 2, unit: '%', stem: `Two people type the same forms, each on their own. In ${count(n)} fields the two files differ ${e} times.`, ask: 'In what share of the fields do they differ?', answer: (100 * e) / n, given: { n, e },
          slips: [{ value: e / n, say: 'That is the proportion. In per cent, please.' }],
          solution: [`${e} ÷ ${count(n)} × 100 = ${fixed((100 * e) / n, 2)}%. Each difference is looked up on the form. Double entry finds slips of the fingers only. What is wrong on the form stays wrong.`],
        };
      },
    },
    {
      id: 'complete-rows', depth: 'intermediate', make: (d) => {
        const p = d.pick([2, 3, 4, 5]), k = d.pick([6, 8, 10, 12, 15]);
        return {
          kind: 'number', dp: 0, tol: 0.6, unit: '%', stem: `In each of ${k} variables ${p}% of the values are missing, here and there, independently of each other.`, ask: 'What share of the people has no gap at all, and would stay in a regression with all of them?', answer: 100 * (1 - p / 100) ** k, given: { p, k },
          slips: [{ value: 100 - p, say: 'That is so for one variable. All of them have to be there.' }, { value: 100 - p * k, say: 'The gaps overlap a little. Multiply the shares.' }],
          solution: [`${fixed(1 - p / 100, 2)} to the power ${k} = ${fixed(100 * (1 - p / 100) ** k, 0)}%. Small gaps add up. Chase them while the people can still be asked.`],
        };
      },
    },
    {
      id: 'not-applicable', depth: 'intermediate', make: (d) => {
        const n = d.step(250, 600, 50), na = d.step(80, 200, 20), miss = d.int(6, 24);
        return {
          kind: 'number', dp: 1, unit: '%', stem: `Of ${n} women, ${na} have never been pregnant, so the question about the last delivery was not asked. Of the others ${miss} did not answer it.`, ask: 'In what share of those who were asked is the answer missing?', answer: (100 * miss) / (n - na), given: { n, na, miss },
          slips: [{ value: (100 * miss) / n, say: 'Those who were not asked do not belong in the denominator.' }, { value: (100 * (miss + na)) / n, say: '"Does not apply" is not "missing".' }],
          solution: [`${miss} ÷ (${n} − ${na}) × 100 = ${fixed((100 * miss) / (n - na), 1)}%.`, 'Give "does not apply" a code of its own. In an empty cell nobody can tell the two apart.'],
        };
      },
    },
    {
      id: 'codebook', depth: 'intermediate', make: (d) => {
        const right = ['The name of each variable', 'The question as it was asked', 'The unit', 'The codes and what they mean', 'The code for missing'], wrong = ['The names of the participants', 'The results of the analysis', 'The password of the file'];
        return { kind: 'multi', stem: 'Three years from now somebody opens your data.', ask: 'What must the codebook tell?', options: [...right, ...d.some(wrong, 2)], answer: right, solution: ['That somebody is probably you. "q7 = 2" means nothing without a codebook. Write it before the data come in: the form, the checks and the analysis all grow out of it.'] };
      },
    },
    {
      id: 'duplicates', depth: 'intermediate', make: (d) => {
        const O = ['Compare the forms: same person entered twice, or a wrong number', 'Delete the second one', 'Take the mean of the two', 'Leave both in'];
        return { kind: 'choice', stem: `The study number ${d.int(100, 400)} occurs twice in the file, with different answers.`, ask: 'What is the first step?', options: O, answer: O[0], solution: ['Two people may have been given one number, or one person two forms. Each case needs another remedy. Look for doubles by number, and then by name, age and village.'] };
      },
    },
    {
      id: 'check-when', depth: 'intermediate', make: (d) => {
        const O = ['Every evening or every week, while the team is still in the village', 'At the end, when all data are there', 'When the statistician complains', 'When a reviewer asks'];
        return { kind: 'choice', stem: `A survey in ${d.int(20, 40)} villages will last four months.`, ask: 'When should the data be checked?', options: O, answer: O[0], solution: ['On the same day a gap can be filled by walking back to the house. After four months nobody remembers. You also see which interviewer never finds a smoker.'] };
      },
    },
    {
      id: 'range-or-double', depth: 'intermediate', make: (d) => {
        const O = ['Simple checks of range and plausibility', 'Entering everything a third time', 'A larger sample', 'A better keyboard'];
        return { kind: 'choice', stem: `A team has money for one measure against errors in a file of ${d.pick(['blood pressures', 'weights', 'laboratory values'])}.`, ask: 'Which finds the errors that do most harm to the results?', options: O, answer: O[0], solution: ['In a simulation with blood pressures, simple range checks found the errors that changed the conclusions. Those that they could not find hardly mattered (Day and colleagues, 1998).'] };
      },
    },
    {
      id: 'excel', depth: 'intermediate', make: (d) => {
        const [a, b] = d.pick([['the batch number 1-2', 'a date in January or February'], ['the gene MARCH1', 'the first of March'], ['the study number 00417', '417']]);
        const O = ['Declare the column as text before anything is typed or opened', 'Type it again until it stays', 'Write it in capital letters', 'Nothing can be done'];
        return { kind: 'choice', stem: `A spreadsheet turns ${a} into ${b}.`, ask: 'How can this be prevented?', options: O, answer: O[0], solution: ['In 30.9% of 11,117 papers with gene lists in spreadsheets some names had been changed in this way, years after the trap had become known (Abeysooriya and colleagues, 2021).'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'mechanism', depth: 'advanced', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'A box of blood samples was dropped on the way. It could have been any box.', 'Those without a value are like the others. The analysis loses people, and is not biased.'],
          [1, 'Older people more often left out the question on internet use. Among people of the same age it does not depend on how much they use it.', 'Age is known, and explains the gaps. Multiple imputation with age in the model can deal with this.'],
          [2, 'People who drink a lot leave out the question on alcohol.', 'The gap depends on the answer itself. No method can repair this from the data alone. Show how the result changes under different assumptions.'],
          [2, 'In a trial of a diet those who gained weight did not come to the last weighing.', 'The gap depends on the value that is missing. No method can repair this from the data alone.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'How are the data missing?', options: MISS, answer: MISS[k], solution: [why] };
      },
    },
    {
      id: 'mean-fill', depth: 'advanced', make: (d) => {
        const obs = d.step(60, 90, 5), miss = 100 - obs, sd = d.pick([8, 10, 12, 15, 20]), out = sd * Math.sqrt((obs - 1) / 99);
        return {
          kind: 'number', dp: 1, stem: `${obs} of 100 people have a value, with a standard deviation (SD) of ${sd}. The ${miss} gaps are filled with the mean.`, ask: 'What is the SD of all 100 values now: SD × √((observed − 1) ÷ (all − 1))?', answer: out, given: { obs, sd },
          slips: [{ value: sd, say: 'The filled-in values all sit on the mean. The spread gets smaller.' }],
          solution: [`${sd} × √(${obs - 1} ÷ 99) = ${fixed(out, 1)}. The spread is too small, and n looks larger than it is: the confidence interval becomes too narrow on both counts. Do not fill gaps with the mean.`],
        };
      },
    },
    {
      id: 'imputation', depth: 'advanced', make: (d) => {
        const m = d.pick([20, 30, 40]);
        const O = [`The analysis is run on each of ${m} completed files, and the results are combined, with the uncertainty of the gaps`, 'The best of the completed files is chosen for the analysis', 'The gaps are filled with the mean of the files, and one analysis is run', 'The missing values are found again'];
        return { kind: 'choice', stem: `A paper says: "Missing values were handled by multiple imputation with ${m} data sets."`, ask: 'What was done?', options: O, answer: O[0], solution: ['Each file gets other plausible values. The differences between the results show how much is not known. The outcome belongs in the model that fills the gaps, and the number of files should be at least the percentage of incomplete people (White and colleagues, 2011).'] };
      },
    },
    {
      id: 'combination', depth: 'advanced', make: (d) => {
        const O = ['Village, date of birth, sex and occupation together', 'A random study number', 'Blood group', 'Body mass index, rounded'];
        return { kind: 'choice', stem: 'Names have been removed from a file that is to be shared.', ask: 'What can still tell who somebody is?', options: O, answer: O[0], solution: ['There may be only one teacher in the village who was born on that day. Give the age in years or groups, the block instead of the village, and leave out what nobody needs. Three or more such clues in one file call for a second look (Hrynaszkiewicz and colleagues, 2010).'] };
      },
    },
    {
      id: 'smallest-group', depth: 'advanced', make: (d) => {
        const xs = [d.int(5, 9), d.int(6, 12), d.int(2, 4), d.int(7, 14)], order = d.shuffle([0, 1, 2, 3]), names = ['20 to 39, men', '20 to 39, women', '40 and over, men', '40 and over, women'], ys = order.map((i) => xs[i]);
        return {
          kind: 'number', exact: true, dp: 0, stem: 'A file will be shared with age group and sex only. So many people stand in each combination:', table: { columns: ['Group', 'People'], rows: names.map((n, i) => [n, String(ys[i])]) }, ask: 'A file is k-anonymous when every combination holds at least k people. How large is k here?', answer: Math.min(...ys), given: { xs: ys },
          slips: [{ value: Math.max(...ys), say: 'The smallest group decides, and not the largest.' }, { value: ys.reduce((a, b) => a + b, 0), say: 'That is the number of all people.' }],
          solution: [`The smallest group has ${Math.min(...ys)}. Whoever knows that a neighbour is in the file, and his age and sex, is left with ${Math.min(...ys)} rows to choose from. Wider groups make k larger.`],
        };
      },
    },
    {
      id: 'small-cells', depth: 'advanced', make: (d) => {
        const O = ['Somebody in the village may recognise the person', 'A percentage cannot be given', 'The table is too long', 'The chi-square test fails'];
        return { kind: 'choice', stem: `A table in a report says: village of ${d.int(180, 320)} people, women aged 15 to 19, HIV positive: 1.`, ask: 'Why should this cell not be printed?', options: O, answer: O[0], solution: ['Join villages or age groups, or write "fewer than 5". Take care that it cannot be worked out from the totals. This holds for reports to the district as much as for papers.'] };
      },
    },
    {
      id: 'fair', depth: 'advanced', make: (d) => {
        const O = ['Findable, accessible, interoperable, reusable', 'Free, anonymous, international, recent', 'Fast, accurate, independent, reliable', 'Final, approved, indexed, registered'];
        return { kind: 'choice', stem: `A funder asks for data that are "FAIR" ${d.pick(['at the end of the project', 'within a year after the last visit'])}.`, ask: 'What does it stand for?', options: O, answer: O[0], solution: ['FAIR does not mean open to everybody: data on health may be kept behind a request. It means that one can find them, learn how to get them, read them with any program, and understand them (Wilkinson and colleagues, 2016).'] };
      },
    },
    {
      id: 'script', depth: 'advanced', make: (d) => {
        const O = ['The cleaning can be read, checked and run again on the next version of the data', 'It is faster the first time', 'A script makes no mistakes', 'Journals do not accept spreadsheets'];
        return { kind: 'choice', stem: `One student cleans the data by hand in a spreadsheet, another with a script in ${d.pick(['R', 'Python', 'Stata'])}.`, ask: 'What is the main advantage of the script?', options: O, answer: O[0], solution: ['After three months ten more forms arrive. The one runs the script again. The other begins from the start, and will not do exactly the same.'] };
      },
    },
  ],
};

export default DATA_MANAGEMENT;
