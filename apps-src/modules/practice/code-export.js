/* Practice bank: reading and checking code. The data are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';

const DOES = ['Opens the file with the data', 'Gives the mean haemoglobin', 'Counts how many men and women there are', 'Keeps only the adults', 'Draws a picture'];
const CAUSE = ['A package has not been loaded or installed', 'The file is not where the script looks for it', 'The name of a variable or data set is misspelt, or a line above was not run', 'A bracket or a quotation mark is missing'];
const list = (xs, dp = 1) => xs.map((x) => (x === null ? 'NA' : fixed(x, dp))).join(', ');

export const CODE_BANK = {
  id: 'code-export', stage: 'report', version: 1, title: 'Code Export',
  lede: 'Reading a few lines of R or Python, finding out why they stop, and making an analysis that somebody else can run.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'why', depth: 'basic', make: (d) => {
        const O = ['To change one line of a script, and run it again', 'To click through all menus again, from memory', 'To correct the numbers in the tables by hand', 'To tell the reviewer that it is too late'];
        return { kind: 'choice', stem: `Three months after the analysis a reviewer asks ${d.pick(['to leave out everybody under 18', 'for the results without the smallest village', 'for other age groups'])}. There are nine tables.`, ask: 'Which way is the quickest and the safest?', options: O, answer: O[0], solution: ['A script remembers every step. Clicks leave no trace: nobody can say later which cases were left out, and why.'] };
      },
    },
    {
      id: 'line', depth: 'basic', make: (d) => {
        const [k, r, py] = d.pick([[0, 'd <- read.csv("survey.csv")', 'd = pd.read_csv("survey.csv")'], [1, 'mean(d$hb)', 'd["hb"].mean()'], [2, 'table(d$sex)', 'd["sex"].value_counts()'], [3, 'a <- subset(d, age >= 18)', 'a = d[d["age"] >= 18]'], [4, 'hist(d$hb)', 'd["hb"].plot.hist()']]), R = d.yes();
        return { kind: 'choice', keep: true, stem: `A script in ${R ? 'R' : 'Python'} has the line «${R ? r : py}».`, ask: 'What does it do?', options: DOES, answer: DOES[k], solution: [`In ${R ? 'Python' : 'R'} the same is «${R ? py : r}». ${R ? 'Here d is the data set, and d$hb its column hb.' : 'Here d is the data set, and d["hb"] its column hb.'}`] };
      },
    },
    {
      id: 'count-below', depth: 'basic', make: (d) => {
        const c = d.pick([10, 11]), xs = Array.from({ length: d.int(7, 9) }, () => d.num(8.1, 13.9, 1)), n = xs.filter((x) => x < c).length;
        return {
          kind: 'number', exact: true, dp: 0, stem: `In R: «hb <- c(${list(xs)})» and then «sum(hb < ${c})»`, ask: 'Which number appears?', answer: n, given: { xs, c },
          slips: [{ value: xs.length - n, say: 'That is how many are not below it.' }, { value: xs.filter((x) => x < c).reduce((a, b) => a + b, 0), say: 'It does not add up the values. hb < 11 gives TRUE or FALSE for each, and TRUE counts as 1.' }],
          solution: [`hb < ${c} is TRUE for ${n} of the ${xs.length} values, and sum() counts the TRUEs: ${n}.`],
        };
      },
    },
    {
      id: 'missing', depth: 'basic', make: (d) => {
        const O = ['NA', 'The mean of the values that are there', '0', 'An error, and the script stops'];
        return { kind: 'choice', stem: `In R: «mean(c(${d.int(9, 11)}, ${d.int(11, 13)}, NA, ${d.int(12, 14)}))»`, ask: 'What appears?', options: O, answer: O[0], solution: ['One value is not known, so the mean is not known either. R forces you to decide: «mean(x, na.rm = TRUE)» leaves the gap out. In the paper say how many were missing.'] };
      },
    },
    {
      id: 'mean-narm', depth: 'basic', make: (d) => {
        const xs = [d.int(8, 12), d.int(9, 13), null, d.int(10, 14), d.int(9, 12)], ys = xs.filter((x) => x !== null), m = ys.reduce((a, b) => a + b, 0) / ys.length;
        return {
          kind: 'number', dp: 2, tol: 0.006, stem: `In R: «x <- c(${list(xs, 0)})» and then «mean(x, na.rm = TRUE)»`, ask: 'Which number appears?', answer: m, given: { xs: ys },
          slips: [{ value: (m * ys.length) / xs.length, say: 'na.rm = TRUE removes the gap. The sum is divided by four, not by five.' }],
          solution: [`(${ys.join(' + ')}) ÷ ${ys.length} = ${fixed(m, 2)}. NA stands for "not available", and na.rm for "remove the NAs".`],
        };
      },
    },
    {
      id: 'comment', depth: 'basic', make: (d) => {
        const O = ['A note for people: the computer skips it', 'The title of the next table', 'A mistake, which will stop the script', 'A command that prints the text'];
        return { kind: 'choice', stem: `In a script stands: «# ${d.pick(['leave out visitors: they do not live in the village', 'age was asked in completed years', 'Hb of the first visit only'])}».`, ask: 'What is this line?', options: O, answer: O[0], solution: ['Everything after # is a comment, in R as in Python. Write why you did something. What the line does, the line says itself.'] };
      },
    },
    {
      id: 'error', depth: 'basic', make: (d) => {
        const [k, msg, why] = d.pick([
          [0, 'could not find function "ggplot"', 'Run library(ggplot2) first, and install.packages("ggplot2") once if it is not on the computer.'],
          [1, 'cannot open file \'survey.csv\': No such file or directory', 'Put the file into the folder of the script, or tell R where to look: getwd() shows where it is looking now.'],
          [2, 'object \'dat\' not found', 'Perhaps it is called data or Dat: R tells capital letters from small ones. Or the line that makes it was skipped.'],
          [3, 'unexpected end of input', 'R waits for something that was opened and never closed. Count the brackets.'],
        ]);
        return { kind: 'choice', keep: true, stem: `R stops, and says: «Error: ${msg}».`, ask: 'What is the most likely cause?', options: CAUSE, answer: CAUSE[k], solution: [why] };
      },
    },
    {
      id: 'steps', depth: 'basic', make: (d) => {
        const a = d.int(3, 8), b = d.int(2, 6), c = d.int(10, 20);
        return {
          kind: 'number', exact: true, dp: 0, stem: `Four lines are run one after the other: «x <- ${a}», «y <- x + ${b}», «x <- ${c}», «y».`, ask: 'Which number appears?', answer: a + b, given: { a, b },
          slips: [{ value: c + b, say: 'y was worked out when x was still the old number. It does not follow later changes, as a cell of a spreadsheet would.' }],
          solution: [`When y was made, x was ${a}: ${a} + ${b} = ${a + b}. Later changes of x do not reach y. So run a script from the top after every change, and not here and there.`],
        };
      },
    },
    {
      id: 'original', depth: 'basic', make: (d) => {
        const O = ['Write the cleaned data to a new file, and leave the first one alone', 'Save over the original, so that there is only one file', 'Correct the original by hand, and delete the script', 'Keep the cleaned data in the head of the statistician'];
        return { kind: 'choice', stem: `A script removes ${d.pick(['doubles', 'impossible ages', 'test entries'])} from survey_raw.csv.`, ask: 'Where should the result go?', options: O, answer: O[0], solution: ['Raw data in, clean data out. If a rule turns out to be wrong, change the script and run it again. From an original that was overwritten there is no way back.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'merge', depth: 'intermediate', make: (d) => {
        const n = d.int(4, 6), v = Array.from({ length: n }, () => d.int(0, 3)); if (!v.includes(0)) v[d.int(0, n - 1)] = 0; if (v.every((x) => x === 0)) v[0] = 2;
        const rows = v.reduce((a, b) => a + b, 0);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'rows', stem: `The table people has one row for each of ${n} persons. The table visits has one row for each visit:`, table: { columns: ['Person', 'Visits'], rows: v.map((x, i) => [String(i + 1), String(x)]) }, ask: 'How many rows does «merge(people, visits, by = "id")» have in R?', answer: rows, given: { v },
          slips: [{ value: n, say: 'Each visit gets a row of its own, and a person without visits gets none.' }, { value: v.reduce((a, b) => a + Math.max(1, b), 0), say: 'Persons without a visit fall out, unless one writes all.x = TRUE.' }],
          solution: [`One row for each visit: ${v.join(' + ')} = ${rows}. Persons who never came are gone without a warning. Count the rows before and after every merge.`],
        };
      },
    },
    {
      id: 'filter-rows', depth: 'intermediate', make: (d) => {
        const rows = d.shuffle(['F', 'F', 'F', 'F', 'M', 'M', 'M']).map((s) => [d.pick([12, 15, 17, 18, 24, 31, 46, 59]), s]), n = rows.filter(([a, s]) => a >= 18 && s === 'F').length;
        return {
          kind: 'number', exact: true, dp: 0, stem: 'The data set d:', table: { columns: ['age', 'sex'], rows: rows.map(([a, s]) => [String(a), s]) }, ask: 'What does «nrow(subset(d, age >= 18 & sex == "F"))» give?', answer: n, given: { age: rows.map((r) => r[0]), sex: rows.map((r) => r[1]) },
          slips: [{ value: rows.filter(([a, s]) => a >= 18 || s === 'F').length, say: 'The sign & means "and": both have to be true.' }, { value: rows.filter(([a, s]) => a > 18 && s === 'F').length, say: 'The sign >= includes those who are exactly 18.' }],
          solution: [`Women of 18 and over: ${n}. One = gives a name to something, two == ask whether two things are equal. Mixing them up is the most common slip of beginners.`],
        };
      },
    },
    {
      id: 'seed', depth: 'intermediate', make: (d) => {
        const O = ['So that the same random numbers come every time, and others get the same result', 'To make the sample more random', 'To make the script faster', 'To choose the number of participants'];
        return { kind: 'choice', stem: `A script that ${d.pick(['draws a random sample of villages', 'works out a bootstrap interval', 'fills gaps by multiple imputation'])} begins with «set.seed(${d.int(1000, 9999)})».`, ask: 'What is this good for?', options: O, answer: O[0], solution: ['Computers make random numbers by a rule, from a starting number. The same start gives the same numbers. Choose the seed once, and do not try seeds until you like the result.'] };
      },
    },
    {
      id: 'path', depth: 'intermediate', make: (d) => {
        const O = ['It will run on this computer only', 'The name of the file is too long', 'R cannot read files from the desktop', 'The data will be changed'];
        return { kind: 'choice', stem: `A script begins with «read.csv("C:/Users/${d.pick(['Asha', 'Ravi', 'Mina'])}/Desktop/new/final2/data.csv")».`, ask: 'What is the problem when it is shared?', options: O, answer: O[0], solution: ['Keep data and script in one folder, and write the way from there: «read.csv("data.csv")». Such full paths are a frequent reason why shared scripts fail (Trisovic and colleagues, 2022).'] };
      },
    },
    {
      id: 'folder', depth: 'intermediate', make: (d) => {
        const O = ['data_raw, data_clean, scripts, output, and a README', 'final, final2, final_new, final_really', 'One folder for each co-author, each with a copy of everything', 'Everything on the desktop, sorted by date'];
        return { kind: 'choice', stem: d.pick(['A thesis has 14 files of data, scripts and tables.', 'A project will run for two years, with three people.']), ask: 'Which order will still be clear in two years?', options: O, answer: O[0], solution: ['What came in, what was made of it, by which script, and what came out. The README says in ten lines what is where, and in which order the scripts are run.'] };
      },
    },
    {
      id: 'mean-of-ones', depth: 'intermediate', make: (d) => {
        const xs = Array.from({ length: d.pick([8, 10]) }, () => (d.yes(0.45) ? 1 : 0)); if (!xs.includes(1)) xs[0] = 1; const v = (100 * xs.reduce((a, b) => a + b, 0)) / xs.length;
        return {
          kind: 'number', dp: 1, tol: 0.06, stem: `In R: «ill <- c(${xs.join(', ')})» and then «round(100 * mean(ill), 1)»`, ask: 'Which number appears?', answer: v, given: { xs },
          slips: [{ value: v / 100, say: 'The mean is multiplied by 100.' }, { value: xs.reduce((a, b) => a + b, 0), say: 'That is the number of ones. The mean divides it by the number of values.' }],
          solution: [`${xs.reduce((a, b) => a + b, 0)} ones among ${xs.length} values: ${fixed(v, 1)}. The mean of zeros and ones is the share of ones, here a prevalence in per cent.`],
        };
      },
    },
    {
      id: 'after-merge', depth: 'intermediate', make: (d) => {
        const a = d.int(380, 460), b = a + d.int(9, 31);
        const O = ['Whether a person number stands twice in one of the tables', 'Whether the program is the newest version', 'Whether the p-values have become smaller', 'Nothing: more rows are better'];
        return { kind: 'choice', stem: `Before a merge the table of participants had ${a} rows. Afterwards it has ${b}.`, ask: 'What do you look for first?', options: O, answer: O[0], solution: ['A number that occurs twice doubles the row of that person, and with it the weight in the analysis. No error appears. Write the check into the script, so that it stops by itself: «stopifnot(nrow(new) == nrow(old))».'] };
      },
    },
    {
      id: 'versions', depth: 'intermediate', make: (d) => {
        const O = ['The versions of the program and of its packages', 'The size of the screen', 'The name of the computer', 'The time that it took'];
        return { kind: 'choice', stem: `A script of ${d.pick([2019, 2020, 2021])} gives a slightly different result today.`, ask: 'What should have been written down at the time?', options: O, answer: O[0], solution: ['In R «sessionInfo()» prints them, in Python «pip freeze». Name them in the methods: "R version 4.3.1, with the package survival 3.5". Defaults change from version to version.'] };
      },
    },
    {
      id: 'reference', depth: 'intermediate', make: (d) => {
        const or = d.num(2.1, 3.6, 2);
        return {
          kind: 'number', dp: 2, tol: 0.006, stem: `You expect to read: "miners against others, odds ratio ${fixed(or, 2)}". But the program took the miners as the reference group, and compares the others with them.`, ask: 'Which odds ratio does it print?', answer: 1 / or, given: { or },
          slips: [{ value: or, say: 'The comparison has been turned round, and the ratio with it.' }, { value: -or, say: 'A ratio is turned round by 1 ÷, not by a minus sign.' }],
          solution: [`1 ÷ ${fixed(or, 2)} = ${fixed(1 / or, 2)}. The work looks protective. By default R takes the first name in the alphabet as the reference: "miner" comes before "other". Set it yourself with «relevel()», and check one result against a table worked out by hand.`],
        };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'swapped', depth: 'advanced', make: (d) => {
        const O = ['To compare the number of patients and of events in each group before and after every change of the codes', 'To use a more modern test', 'To enrol more patients', 'To write the conclusion before the analysis'];
        return { kind: 'choice', stem: `In 2018 a trial reported 0.72 hospital visits for each patient with a new programme, and 1.40 without it. ${d.pick(['In 2019 it was replaced: the numbers were right, but they belonged to the other groups.', 'A year later the paper was retracted and replaced. The two groups had been exchanged.'])}`, ask: 'What would have shown the mistake in time?', options: O, answer: O[0], solution: ['The programme had done harm, and the first paper praised it (Aboumatar and colleagues, 2018 and 2019). One line that prints a table of old against new codes costs a minute. So does a second person who reads the script.'] };
      },
    },
    {
      id: 'by-hand', depth: 'advanced', make: (d) => {
        const a = d.step(20, 40, 2), b = 100 - a, c = a + d.pick([12, 16, 20, 24]), e = 100 - c;
        return {
          kind: 'number', dp: 2, tol: 0.006, stem: `You test your script on a small table: ${a} of 100 people with the vaccine fell ill, and ${c} of 100 without it. You know what should come out.`, ask: 'What is the odds ratio, vaccine against no vaccine?', answer: (a * e) / (b * c), given: { a, b, c, d: e },
          slips: [{ value: (b * c) / (a * e), say: 'That is the odds ratio of no vaccine against vaccine. If your script prints this, its groups are the wrong way round.' }, { value: a / c, say: 'That is the risk ratio.' }],
          solution: [`(${a} × ${e}) ÷ (${b} × ${c}) = ${fixed((a * e) / (b * c), 2)}. If the script prints ${fixed((b * c) / (a * e), 2)}, it has exchanged the groups. Try a script on numbers whose answer you know before you trust it with your data.`],
        };
      },
    },
    {
      id: 'share', depth: 'advanced', make: (d) => {
        const O = ['The script, with a made-up data set of the same shape', 'Nothing at all', 'The data, as names can be removed later', 'A picture of the script'];
        return { kind: 'choice', stem: `The data of a study on ${d.pick(['HIV', 'violence in the family', 'suicide attempts'])} may not be made public. The journal asks for data and code.`, ask: 'What can still be shared?', options: O, answer: O[0], solution: ['The code tells nothing about any patient, and lets others see every decision. Say in the paper who decides about access to the data, and how to ask.'] };
      },
    },
    {
      id: 'terms', depth: 'advanced', make: (d) => {
        const O = ['Reproducible: the same data and code give the same numbers', 'Replicable: a new study finds the same', 'True: the conclusion is right', 'Blind: the analyst did not know the groups'], k = d.pick([0, 1]);
        return { kind: 'choice', keep: true, stem: k === 0 ? 'A colleague gets your data and your script, runs it, and finds exactly your table.' : 'Another team enrols new patients, follows the same protocol, and finds a similar effect.', ask: 'What has been shown?', options: O, answer: O[k], solution: ['The first is the least that one may ask, and the second what one hopes for. The words are used in different ways, so say what you mean (Goodman and colleagues, 2016). A wrong analysis can be perfectly reproducible.'] };
      },
    },
    {
      id: 'obtained', depth: 'advanced', make: (d) => {
        const n = d.pick([150, 200, 250]), g = d.pick([40, 44, 50]), r = d.pick([20, 24, 26]);
        return {
          kind: 'number', dp: 0, tol: 0.6, unit: '%', stem: `A team asks the authors of ${n} papers for data and code. It gets them for ${g}% of the papers, and can reproduce the results of ${r}% of all ${n}.`, ask: 'Of the papers whose material it got, what share could be reproduced?', answer: (100 * r) / g, given: { g, r },
          slips: [{ value: r, say: 'That is the share of all papers. Divide by the share for which there was anything to run.' }],
          solution: [`${r} ÷ ${g} = ${fixed((100 * r) / g, 0)}%. For 204 papers of the journal Science it was 44% and 26%, although the journal had asked its authors to share (Stodden and colleagues, 2018).`],
        };
      },
    },
    {
      id: 'chatbot', depth: 'advanced', make: (d) => {
        const O = ['Run it on data whose answer you know, and read every line until you can explain it', 'Use it, as it ran without an error', 'Ask the chatbot whether the code is right', 'Take the result only if it is significant'];
        return { kind: 'choice', stem: `A chatbot has written a script for your ${d.pick(['regression', 'survival curve', 'sample size'])}. It runs, and prints a table.`, ask: 'What comes next?', options: O, answer: O[0], solution: ['Code that runs can still do the wrong thing: another test, the other reference group, rows lost on the way. You answer for it, and not the machine. Do not paste data of patients into it, and say in the paper that you used it.'] };
      },
    },
    {
      id: 'pays-off', depth: 'advanced', make: (d) => {
        const c = d.pick([60, 75, 90, 120]), w = d.pick([240, 300, 360, 480]), r = 2, k = Math.ceil(w / (c - r) - 1e-9);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'runs', stem: `By clicking, an analysis takes ${c} minutes each time. A script takes ${count(w)} minutes to write, and then ${r} minutes for each run.`, ask: 'From how many runs on has the script saved time?', answer: k, given: { c, w, r },
          slips: [{ value: Math.ceil(w / c), say: 'Each run of the script takes two minutes as well.' }],
          solution: [`${count(w)} ÷ (${c} − ${r}) = ${fixed(w / (c - r), 1)}, so ${k} runs. New data, a corrected age, a question of the guide, two reviewers: a thesis is analysed more often than this. And the script makes the same mistake everywhere, where one can find it.`],
        };
      },
    },
    {
      id: 'order-matters', depth: 'advanced', make: (d) => {
        const O = ['Lines were run in another order, or an old object was still in the memory', 'The computer is too slow', 'The sample is too small', 'The journal has changed its format'];
        return { kind: 'choice', stem: `Yesterday a script gave ${d.pick(['312', '287', '405'])} participants, today it gives ${d.pick(['298', '271', '390'])}. Nobody has changed the script or the data.`, ask: 'What is the most likely reason?', options: O, answer: O[0], solution: ['Yesterday\'s session still held things that the script no longer makes. Close the program, start it afresh, and run the script from the first line to the last. Only what comes out then belongs in the paper.'] };
      },
    },
  ],
};

export default CODE_BANK;
