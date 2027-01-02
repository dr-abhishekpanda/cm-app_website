/* Practice bank: reporting guidelines. The studies are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';

const GUIDE = ['STROBE', 'CONSORT 2025', 'PRISMA 2020', 'STARD 2015', 'COREQ', 'CARE'];
const MISSING = ['How they were chosen', 'How the groups were formed', 'What exactly was done', 'How the outcome was defined', 'How many did not take part'];
const MORE = ['CONSORT with its extension for cluster trials', 'PRISMA-ScR', 'STROBE with RECORD', 'TRIPOD+AI', 'SPIRIT 2025', 'CHEERS 2022'];
const TIDY = ['Who gave it', 'With which materials', 'Where', 'How often and for how long'];
const pct = (x, dp = 0) => `${fixed(100 * x, dp)}%`;

export const REPORTING_BANK = {
  id: 'reporting', stage: 'report', version: 1, title: 'Reporting Checklists',
  lede: 'Which checklist belongs to your study, what it asks for, and how others can use what you have written.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'which', depth: 'basic', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'A survey of anaemia among 400 pregnant women.', 'STROBE has versions for cross-sectional, case-control and cohort studies.'], [0, 'Workers of a mine are followed for ten years to see who gets silicosis.', 'This is a cohort. STROBE has a version for it.'],
          [1, 'Patients are randomised to two tablets.', 'CONSORT is for randomised trials. The version of 2025 has 30 items.'], [2, 'A systematic review of 18 trials of zinc.', 'PRISMA is for systematic reviews, with or without a meta-analysis.'],
          [3, 'A rapid test for malaria is compared with PCR.', 'STARD is for the accuracy of tests.'], [4, 'Interviews with 24 ASHA workers about home visits.', 'COREQ is for interviews and focus groups. SRQR would do as well.'], [5, 'One patient with an unusual course after a snake bite.', 'CARE is for case reports.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'Which guideline fits?', options: GUIDE, answer: GUIDE[k], solution: [why] };
      },
    },
    {
      id: 'what-for', depth: 'basic', make: (d) => {
        const O = ['A list of what a reader needs to know about the study', 'A score for the quality of the study', 'A form for the ethics committee', 'A set of rules for the layout of the paper'];
        return { kind: 'choice', stem: `A journal asks for the ${d.pick(['STROBE', 'CONSORT', 'PRISMA'])} checklist.`, ask: 'What is it?', options: O, answer: O[0], solution: ['It says what must be told, and not how the study should have been done. A poor study can be reported well, and then everybody can see that it is poor.'] };
      },
    },
    {
      id: 'when', depth: 'basic', make: (d) => {
        const O = ['While planning, and again while writing', 'When the editor asks for it', 'After the paper has been accepted', 'Only if the study was randomised'];
        return { kind: 'choice', stem: d.pick(['A student asks when she should open the STROBE checklist for the first time.', 'Your survey begins next month.']), ask: 'When is the checklist most useful?', options: O, answer: O[0], solution: ['Some items cannot be made up for later: how many were asked and refused, or when each person was seen. Whoever reads the list before the first visit will write these things down.'] };
      },
    },
    {
      id: 'what-is-missing', depth: 'basic', make: (d) => {
        const [k, s] = d.pick([[0, 'We studied 200 women of the district.'], [0, 'Sixty schools took part in the study.'], [1, 'Patients were randomised to two groups of 100.'], [2, 'Mothers in the first group received health education.'], [2, 'The villages were given support for clean water.'], [3, 'Anaemia was found in 45%.'], [3, 'Adherence was good in 78%.'], [4, 'The interviews were completed in 312 households.'], [4, 'We received 140 filled questionnaires.']]);
        return { kind: 'choice', keep: true, stem: `From a paper: "${s}" Nothing more is said about it.`, ask: 'What does the reader miss first?', options: MISSING, answer: MISSING[k], solution: [[
          'Women from a hospital differ from women of the villages. Say from which list they came, and by which method.', 'Say how the order was made, and how it was kept from those who enrolled the patients.', 'Nobody can repeat this. What was said or given, by whom, and how often?', 'Without a limit or a definition the number cannot be compared with any other.', 'Say how many were asked, how many refused and how many were not at home.'][k]] };
      },
    },
    {
      id: 'flow-allocated', depth: 'basic', make: (d) => {
        const a = d.int(48, 92) * 10, b = d.int(41, 139), c = d.int(21, 69), e = d.int(3, 12);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'patients', stem: `For a flow diagram: ${count(a)} patients were assessed, ${b} were not eligible, ${c} refused, and ${e} left before the allocation.`, ask: 'How many were randomised?', answer: a - b - c - e, given: { a, b, c, e },
          slips: [{ value: a - b - c, say: 'Those who left before the allocation were not randomised either.' }], solution: [`${count(a)} − ${b} − ${c} − ${e} = ${count(a - b - c - e)}. Each number of the diagram must follow from the one above it.`],
        };
      },
    },
    {
      id: 'flow-analysed', depth: 'basic', make: (d) => {
        const n = d.int(12, 30) * 10, l1 = d.int(6, 19), l2 = d.int(6, 19), v = (2 * n - l1 - l2) / (2 * n);
        return {
          kind: 'number', dp: 1, unit: '%', tol: 0.06, stem: `Two groups of ${n} patients each were randomised. ${l1} were lost in the first group, and ${l2} in the second.`, ask: 'What share of all randomised patients was seen at the end?', answer: 100 * v, given: { n, l1, l2 },
          slips: [{ value: (100 * (n - l1)) / n, say: 'That is the first group only.' }, { value: 100 * (1 - v), say: 'That is the share of those who were lost.' }], solution: [`${2 * n} − ${l1} − ${l2} = ${2 * n - l1 - l2}, and ${2 * n - l1 - l2} ÷ ${2 * n} = ${pct(v, 1)}. Say for each group why people left.`],
        };
      },
    },
    {
      id: 'response', depth: 'basic', make: (d) => {
        const n = d.int(24, 60) * 10, shut = d.int(11, 49), no = d.int(12, 48), v = (n - shut - no) / n;
        return {
          kind: 'number', dp: 1, unit: '%', tol: 0.06, stem: `${n} households were drawn from the list. ${shut} were locked at three visits, and ${no} refused.`, ask: 'What share of the sample took part?', answer: 100 * v, given: { n, shut, no },
          slips: [{ value: (100 * (n - shut - no)) / (n - shut), say: 'You left out the locked houses. They belong to the sample, and may differ from the others.' }], solution: [`${n} − ${shut} − ${no} = ${n - shut - no}. ${n - shut - no} ÷ ${n} = ${pct(v, 1)}. Report the locked houses and the refusals apart.`],
        };
      },
    },
    {
      id: 'page', depth: 'basic', make: (d) => {
        const O = ['The page or section where each item stands', '"Yes" beside each item', 'How many points the paper reaches', 'The names of those who checked it'];
        return { kind: 'choice', stem: `You send a paper with the ${d.pick(['STROBE', 'CONSORT', 'PRISMA'])} checklist.`, ask: 'What goes into its last column?', options: O, answer: O[0], solution: ['The editor should find each item quickly. Writing the page down also shows you which item is not there.'] };
      },
    },
    {
      id: 'not-done', depth: 'basic', make: (d) => {
        const O = ['Say that it was not done', 'Do it now, and write as if it had been planned', 'Leave the item out, and hope', 'Write that the journal does not need it'];
        return { kind: 'choice', stem: d.pick(['The checklist asks how the sample size was decided. Nobody had worked one out.', 'The checklist asks for the registration number of the review. It was never registered.', 'The checklist asks who was blinded. Nobody was.']), ask: 'What do you write?', options: O, answer: O[0], solution: ['An honest "not done" harms a paper less than a reviewer who finds the gap. Whatever is made up afterwards is a false statement.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'extension', depth: 'intermediate', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'Thirty villages are randomised: in half of them the health workers get a new training.', 'The unit that was randomised is the village. Readers need the number of clusters and the intracluster correlation.'], [1, 'A review that maps what has been written on tribal health, without judging or pooling.', 'This is a scoping review.'],
          [2, 'A study with the records of an insurance scheme.', 'RECORD adds what readers need to know about data that were collected for another purpose.'], [3, 'A model that predicts who will need intensive care.', 'TRIPOD+AI is for prediction models, whether they use regression or machine learning.'],
          [4, 'The protocol of a trial that begins next year.', 'SPIRIT is the sister of CONSORT, for protocols.'], [5, 'The cost of a new vaccine for each QALY gained.', 'CHEERS is for economic evaluations.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'Which guideline fits best?', options: MORE, answer: MORE[k], solution: [why, 'The EQUATOR Network has a list of all guidelines.'] };
      },
    },
    {
      id: 'intervention', depth: 'intermediate', make: (d) => {
        const [k, s] = d.pick([[0, 'Mothers were counselled at home with a picture book, four times for 20 minutes each.'], [1, 'Trained ASHAs counselled mothers at home, four times for 20 minutes each.'], [2, 'Trained ASHAs counselled mothers with a picture book, four times for 20 minutes each.'], [3, 'Trained ASHAs counselled mothers at home, with a picture book.']]);
        return { kind: 'choice', keep: true, stem: `"${s}"`, ask: 'What is missing in this description?', options: TIDY, answer: TIDY[k], solution: ['The checklist TIDieR asks for all of these, and for the reason, the changes on the way, and what was really delivered. Of 137 treatments without drugs in trials of the best journals only 39% were described so that they could be repeated (Hoffmann and colleagues, 2013).'] };
      },
    },
    {
      id: 'switched', depth: 'intermediate', make: (d) => {
        const [a, b] = d.pick([['deaths within 28 days', 'the length of stay'], ['a relapse within a year', 'the score of pain after a month'], ['admission to hospital', 'satisfaction with the treatment']]);
        const O = ['The primary outcome was exchanged, and nobody says so', 'Nothing: all outcomes are equal', 'The registry must be wrong', 'The sample was too small'];
        return { kind: 'choice', stem: `The registry names ${a} as the primary outcome. The paper calls ${b} its primary outcome, and has one line on ${a}.`, ask: 'What is the matter?', options: O, answer: O[0], solution: ['Whoever may choose among ten outcomes will always find one that looks good. A change can have a reason. Then the paper must name it, with its date. Compare registry and paper whenever a result matters to you.'] };
      },
    },
    {
      id: 'undeclared', depth: 'intermediate', make: (d) => {
        const p = d.int(6, 11), rep = d.int(3, p - 2), add = d.int(2, 7);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'outcomes', stem: `The protocol of a trial names ${p} outcomes. The paper reports ${rep} of them, and ${add} others that are not in the protocol. It explains none of this.`, ask: 'For how many outcomes do paper and protocol disagree?', answer: p - rep + add, given: { p, rep, add },
          slips: [{ value: p - rep, say: 'Those are the ones that are missing. Add the new ones.' }, { value: add, say: 'Those are the new ones. Add the ones that are missing.' }], solution: [`${p} − ${rep} = ${p - rep} are missing, and ${add} were added: ${p - rep + add}. In a check of 67 trials in five leading journals only nine had no such difference (Goldacre and colleagues, 2019).`],
        };
      },
    },
    {
      id: 'prisma-flow', depth: 'intermediate', make: (d) => {
        const all = d.int(90, 240) * 10, dup = d.int(18, 32) * 10 + d.int(1, 9), inc = d.int(9, 26), nr = d.int(2, 8), full = d.int(28, 76), abs = all - dup - inc - nr - full;
        return {
          kind: 'number', exact: true, dp: 0, unit: 'studies', stem: `A search finds ${count(all)} records. ${dup} are duplicates, ${count(abs)} are left out by title and abstract, ${nr} cannot be obtained, and ${full} are left out after reading the full text.`, ask: 'How many studies are included?', answer: inc, given: { all, dup, abs, nr, full },
          slips: [{ value: inc + nr, say: 'Reports that could not be obtained are not included.' }, { value: inc + dup, say: 'Take the duplicates off first.' }], solution: [`${count(all)} − ${dup} − ${count(abs)} − ${nr} − ${full} = ${inc}. PRISMA wants each of these numbers, and the reasons for those left out after the full text.`],
        };
      },
    },
    {
      id: 'explain-gap', depth: 'intermediate', make: (d) => {
        const n = d.int(70, 180), a = d.int(3, 14), b = d.int(3, 14);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'people', stem: `The text says that two groups of ${n} were randomised. The table with the main result has ${n - a} and ${n - b}.`, ask: 'For how many people does the reader need an explanation?', answer: a + b, given: { n, n1: n - a, n2: n - b },
          slips: [{ value: Math.abs(a - b), say: 'That is the difference between the two groups. Count those who are missing in each.' }], solution: [`${a} + ${b} = ${a + b}. Name the reason for each, by group. "Lost" is not a reason.`],
        };
      },
    },
    {
      id: 'times-better', depth: 'intermediate', make: (d) => {
        const n1 = d.pick([80, 120, 150, 200]), n0 = d.pick([100, 160, 240]), x1 = Math.round(n1 * d.pick([0.42, 0.45, 0.5, 0.55])), x0 = Math.round(n0 * d.pick([0.2, 0.22, 0.25, 0.3])), v = x1 / n1 / (x0 / n0);
        return {
          kind: 'number', dp: 2, tol: 0.006, stem: `Of ${n1} trials in journals that ask for the CONSORT checklist ${x1} describe how the allocation was hidden. In other journals it is ${x0} of ${n0}.`, ask: 'How many times as often is it described with the checklist?', answer: v, given: { x1, n1, x0, n0 },
          slips: [{ value: x1 / x0, say: 'Those are the counts. Divide each by its number of trials first.' }], solution: [`${x1} ÷ ${n1} = ${fixed(x1 / n1, 3)}, ${x0} ÷ ${n0} = ${fixed(x0 / n0, 3)}, and ${fixed(x1 / n1, 3)} ÷ ${fixed(x0 / n0, 3)} = ${fixed(v, 2)}. A Cochrane review found 1.8 times (Turner and colleagues, 2012).`],
        };
      },
    },
    {
      id: 'abstract-line', depth: 'intermediate', make: (d) => {
        const n = d.pick([300, 400, 500]), a = d.int(20, 30), b = d.int(46, 60), rr = a / b, se = Math.sqrt(1 / a - 1 / n + 1 / b - 1 / n), lo = rr * Math.exp(-1.96 * se), hi = rr * Math.exp(1.96 * se);
        const O = [`${a} of ${n} died with the drug, and ${b} of ${n} with placebo (risk ratio ${fixed(rr, 2)}, 95% CI ${fixed(lo, 2)} to ${fixed(hi, 2)})`, 'The drug significantly reduced mortality (p < 0.05)', 'Mortality differed between the groups, as shown in Table 2', 'The results were favourable, and will be discussed'];
        return { kind: 'choice', stem: 'Many readers see the abstract only.', ask: 'Which result belongs in it?', options: O, answer: O[0], solution: ['Numbers for both groups, the effect and its interval. A reader in a small hospital may have to decide with this one sentence.'] };
      },
    },
    {
      id: 'repeat', depth: 'intermediate', make: (d) => {
        const O = ['The manual and the forms of the programme', 'All p-values, with six decimals', 'Photographs of the team', 'The letter of the ethics committee'];
        return { kind: 'choice', stem: d.pick(['Your programme halved the number of low birth weights. Another district wants to copy it.', 'Your training of nurses worked. A colleague in another state wants to repeat it.']), ask: 'Which supplement helps most?', options: O, answer: O[0], solution: ['What was done is the result that others can use. Put the materials where they can be found in ten years, with a permanent address (DOI), and not on your own website.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'not-a-scale', depth: 'advanced', make: (d) => {
        const O = ['It shows what was reported, and not how well the study was done', 'It has too few items', 'It may be used for trials only', 'It must be filled in by three people'];
        return { kind: 'choice', stem: `A review gives each ${d.pick(['survey', 'cohort', 'case-control study'])} one point for every STROBE item that it meets, and leaves out all studies with fewer than ${d.int(14, 17)} points.`, ask: 'What is wrong with this use of STROBE?', options: O, answer: O[0], solution: ['A perfect report of a biased sample gets full marks. Of 19 reviews that named STROBE ten had used it in this way (da Costa and colleagues, 2011). Use a tool for the risk of bias instead.'] };
      },
    },
    {
      id: 'why-no-proof', depth: 'advanced', make: (d) => {
        const O = ['Journals that ask for it may differ in other ways, such as money, editors and authors', 'Checklists are too long to have an effect', 'The comparison should have been made with p-values', 'Trials cannot be compared across journals'];
        return { kind: 'choice', stem: `Trials in journals that endorse ${d.pick(['CONSORT', 'a reporting guideline'])} are described more completely than trials in other journals.`, ask: 'Why is this not yet proof that endorsing helps?', options: O, answer: O[0], solution: ['This is a comparison without randomisation, and so confounding is possible. In a small randomised trial with 41 students of public health, reminders taken from CONSORT raised the completeness of a methods section from 5.0 to 7.1 of 10 (Barnes and colleagues, 2015).'] };
      },
    },
    {
      id: 'prompt-effect', depth: 'advanced', make: (d) => {
        const s = d.pick([1.2, 1.4, 1.6]), b = d.int(42, 55) / 10, a = b + d.int(12, 24) / 10, v = (a - b) / s;
        return {
          kind: 'number', dp: 1, tol: 0.06, unit: 'SD', stem: `Students write a methods section twice, with and without reminders. Its completeness is ${fixed(a, 1)} of 10 points with them, and ${fixed(b, 1)} without. The standard deviation is ${fixed(s, 1)}.`, ask: 'How many standard deviations is the difference?', answer: v, given: { a, b, s },
          slips: [{ value: a - b, say: 'That is the difference in points. Divide it by the standard deviation.' }], solution: [`(${fixed(a, 1)} − ${fixed(b, 1)}) ÷ ${fixed(s, 1)} = ${fixed(v, 1)}. ${v >= 0.8 ? 'That is a large effect for a reminder that costs nothing.' : 'The reminder costs nothing.'}`],
        };
      },
    },
    {
      id: 'consort-new', depth: 'advanced', make: (d) => {
        const O = ['A section on open science: registration, protocol, data, funding', 'A score from 0 to 30', 'The smallest sample that is allowed', 'A ban on subgroup analyses'];
        return { kind: 'choice', stem: d.pick(['You used CONSORT 2010 for your last trial, and now open the version of 2025.', 'A colleague asks what is different in CONSORT 2025.']), ask: 'Which of these is new?', options: O, answer: O[0], solution: ['The list has 30 items. Seven were added, three revised and one removed (Hopewell and colleagues, 2025). It asks where protocol, analysis plan, data and code can be seen.'] };
      },
    },
    {
      id: 'chain', depth: 'advanced', make: (d) => {
        const a = d.pick([80, 85, 90]), b = d.pick([50, 60, 70]), c = d.pick([40, 50, 60]), v = (a * b * c) / 10000;
        return {
          kind: 'number', dp: 0, tol: 0.51, unit: 'studies', stem: `Of 100 studies ${a}% are finished. Of these ${b}% are published, and of the published ones ${c}% say enough to be used or repeated.`, ask: 'Of how many of the 100 can others make use?', answer: v, given: { a, b, c },
          slips: [{ value: c, say: 'That share is counted from the published studies only.' }, { value: 100 - (100 - a) - (100 - b) - (100 - c), say: 'The losses come one after the other. Multiply the shares.' }], solution: [`100 × ${fixed(a / 100, 2)} × ${fixed(b / 100, 2)} × ${fixed(c / 100, 2)} = ${fixed(v, 1)}. The work of the others is lost, and with it the time of their participants.`],
        };
      },
    },
    {
      id: 'late-registration', depth: 'advanced', make: (d) => {
        const O = ['That it was registered after the start, and why', 'Nothing, as it is registered now', 'The date of the first patient as the date of registration', 'That registration is a matter of taste'];
        return { kind: 'choice', stem: `The first patient of a trial was enrolled in ${d.pick(['March', 'May', 'June'])}. It was registered in ${d.pick(['August', 'September', 'November'])}.`, ask: 'What must the paper say?', options: O, answer: O[0], solution: ['A registration protects against changed outcomes only if it came first. Dates can be seen in the registry, so the reviewer will find out. Of 323 trials in leading journals only 46% had been registered before their end and with a clear outcome (Mathieu and colleagues, 2009).'] };
      },
    },
    {
      id: 'changed-plan', depth: 'advanced', make: (d) => {
        const O = ['Both analyses, which one was planned, and why it was changed', 'The new one only, as it is better', 'The planned one only, and nothing of the other', 'The one with the smaller p-value'];
        return { kind: 'choice', stem: d.pick(['The plan was to compare means. The data are so skewed that you compared medians.', 'You had planned one cut-off for anaemia, and then saw that the WHO has a new one.', 'The plan was a simple comparison. A reviewer wants it adjusted for age.']), ask: 'What do you report?', options: O, answer: O[0], solution: ['Plans may change for good reasons. The reader must see what was decided before the data were known, and what after.'] };
      },
    },
    {
      id: 'wrong-list', depth: 'advanced', make: (d) => {
        const [study, right] = d.pick([['interviews with 20 patients', 'COREQ or SRQR'], ['a study of a diagnostic test', 'STARD'], ['a scoping review', 'PRISMA-ScR']]);
        const O = [`Send ${right}, and tell the editor why`, 'Fill in the STROBE checklist with "not applicable"', 'Rewrite the study as a survey', 'Send no checklist at all'];
        return { kind: 'choice', stem: `The paper reports ${study}. The website of the journal asks every author for the STROBE checklist.`, ask: 'What do you do?', options: O, answer: O[0], solution: ['The aim is that readers learn what they need. An editor will rarely refuse the list that fits the design.'] };
      },
    },
  ],
};

export default REPORTING_BANK;
