/* Practice bank: writing the paper. The papers are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { fixed } from '../../engine/format.js';

const PART = ['Introduction', 'Methods', 'Results', 'Discussion'];
const NAMED = ['Author', 'Thanked at the end, with consent', 'Not named at all'];
const ROLE = ['Data curation', 'Formal analysis', 'Funding acquisition', 'Visualization', 'Writing: original draft'];

export const WRITING_BANK = {
  id: 'writing', stage: 'report', version: 1, title: 'Writing the Paper',
  lede: 'What belongs where, how to say it in fewer words, whose names stand above it, and what has to be declared.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'where', depth: 'basic', make: (d) => {
        const [k, s, why] = d.pick([
          [0, 'The last survey of anaemia in this district was done in 2015.', 'It tells what is known, and what is missing.'], [0, 'We asked how many schoolchildren use tobacco.', 'The question closes the introduction.'],
          [1, 'Two trained nurses measured haemoglobin with a HemoCue.', 'It tells what was done.'], [1, 'Villages were drawn with a probability proportional to their size.', 'It tells how the sample came about.'],
          [2, 'Of 412 women 175 (42%) were anaemic.', 'It tells what was found.'], [2, 'Thirty-one households refused.', 'Who took part is the first result.'],
          [3, 'We visited in the daytime, so men who work in the mine are missing.', 'It tells how far the result can be trusted.'], [3, 'The difference may be due to the new road, which shortens the way to the hospital.', 'It explains a result.'],
        ]);
        return { kind: 'choice', keep: true, stem: `"${s}"`, ask: 'Where does this sentence belong?', options: PART, answer: PART[k], solution: [why] };
      },
    },
    {
      id: 'first-step', depth: 'basic', make: (d) => {
        const O = ['The tables and figures', 'The title', 'The introduction', 'The list of references'];
        return { kind: 'choice', stem: d.pick(['The analysis is finished, and the page is empty.', 'You have one free afternoon to begin your paper.']), ask: 'What is the easiest way to begin?', options: O, answer: O[0], solution: ['Choose the three or four tables and figures that answer your question. The results describe them, the methods explain them, and the discussion is about them. Abstract and title come last.'] };
      },
    },
    {
      id: 'end-of-intro', depth: 'basic', make: (d) => {
        const O = ['With the question or the aim of the study', 'With the most important result', 'With definitions of all terms', 'With thanks to the participants'];
        return { kind: 'choice', stem: `A paper is about ${d.pick(['tuberculosis in miners', 'sickle cell disease in schoolchildren', 'home deliveries in hill villages'])}.`, ask: 'How should its introduction end?', options: O, answer: O[0], solution: ['Three paragraphs are enough: what is known, what is not known, and what this study set out to find. Whoever reads the last sentence of the introduction knows what the paper is about.'] };
      },
    },
    {
      id: 'shorter', depth: 'basic', make: (d) => {
        const [long, short, ...rest] = d.pick([
          ['due to the fact that', 'because', 'whereas', 'so that', 'in case'], ['in spite of the fact that', 'although', 'because', 'unless', 'until'], ['a majority of the patients', 'most patients', 'many patients', 'some patients', 'all patients'],
          ['has the ability to', 'can', 'must', 'should', 'may not'], ['at this point in time', 'now', 'then', 'soon', 'never'], ['conducted an assessment of', 'assessed', 'discussed', 'repeated', 'planned'], ['in the event that', 'if', 'when', 'because', 'although'],
        ]);
        return { kind: 'choice', stem: `A draft has the words "${long}".`, ask: 'Which shorter wording means the same?', options: [short, ...rest], answer: short, solution: ['Shorter is not simpler in its content, only easier to read. Cut such words first when a paper is too long, and its sense stays whole.'] };
      },
    },
    {
      id: 'cut', depth: 'basic', make: (d) => {
        const max = d.pick([250, 300]), now = max + d.int(21, 120), v = (100 * (now - max)) / now;
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `The abstract has ${now} words. The journal allows ${max}.`, ask: 'What share of its words must go?', answer: v, given: { now, max },
          slips: [{ value: now - max, say: 'So many words must go. Divide by the words that it has now.' }, { value: (100 * (now - max)) / max, say: 'Divide by the words that it has now, and not by those allowed.' }], solution: [`${now} − ${max} = ${now - max}, and ${now - max} ÷ ${now} = ${fixed(v, 0)}%. Take out whole sentences that the reader does not miss, and not the numbers.`],
        };
      },
    },
    {
      id: 'who-did-it', depth: 'basic', make: (d) => {
        const [good, ...bad] = d.pick([
          ['Two nurses measured each child twice', 'Measurement of each child was carried out twice', 'It was ensured that measurements took place', 'Measuring was done by measuring each child'],
          ['We asked 412 women about their last delivery', 'An enquiry regarding the last delivery was conducted', 'The last delivery was the subject of questioning', 'Data on deliveries were subjected to collection'],
        ]);
        return { kind: 'choice', stem: 'Four sentences for the same methods section.', ask: 'Which one tells the reader most?', options: [good, ...bad], answer: good, solution: ['It says who did what, to whom, and how often. Words that end in -ment and -tion often hide a verb. Set it free.'] };
      },
    },
    {
      id: 'author-or-not', depth: 'basic', make: (d) => {
        const [k, s, why] = d.pick([
          [0, 'The statistician planned the analysis, did it, revised the draft, approved it, and answers for the whole work.', 'She meets all four conditions.'], [0, 'The student had the idea, collected the data, wrote the first draft, approved the last one, and answers for the whole work.', 'All four conditions are met, whatever the position.'],
          [1, 'The head of the department gave a room and permission, and did nothing else.', 'Permission is not authorship. This deserves thanks, if the head agrees.'], [1, 'A nurse drew all blood samples. She has not seen the draft.', 'Collecting data alone is not enough. Invite her to revise and approve the paper, and she can be an author.'],
          [1, 'A colleague corrected the English.', 'This deserves thanks.'], [2, 'A professor knows the editor, and the name "would help". The professor does not know the study.', 'This would be a false statement.'],
        ]);
        return { kind: 'choice', keep: true, stem: s, ask: 'How does this person appear in the paper?', options: NAMED, answer: NAMED[k], solution: [`${why} The four conditions of the ICMJE: did a substantial part, wrote or revised, approved the last version, and answers for the whole work.`] };
      },
    },
    {
      id: 'title', depth: 'basic', make: (d) => {
        const [good, ...bad] = d.pick([
          ['Anaemia in pregnant women of 30 tribal villages in Odisha: a cross-sectional study', 'A study on anaemia', 'Anaemia: a burning problem of our society', 'Alarming anaemia, and what must be done at once'],
          ['Home visits by ASHAs and exclusive breastfeeding at six months: a cluster-randomised trial', 'On breastfeeding', 'Our experience with home visits', 'Breastfeeding works wonders'],
        ]);
        return { kind: 'choice', stem: 'Most people will read nothing but the title.', ask: 'Which title tells them what they will find?', options: [good, ...bad], answer: good, solution: ['Who, what, where, and the design. Reporting guidelines ask for the design in the title or the abstract, as people search for it.'] };
      },
    },
    {
      id: 'new-in-discussion', depth: 'basic', make: (d) => {
        const O = ['Move it to the results', 'Leave it: the discussion is the right place for surprises', 'Put it into the abstract only', 'Move it to the introduction'];
        return { kind: 'choice', stem: `In the discussion the reader learns for the first time that ${d.pick(['men were ill twice as often as women', 'the effect was seen in the hill villages only', '12% of the participants had left'])}.`, ask: 'What do you do with this result?', options: O, answer: O[0], solution: ['Results stand in the results, with their numbers. The discussion says what they mean.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'discussion-opens', depth: 'intermediate', make: (d) => {
        const O = ['The main finding, as an answer to the question', 'A history of the disease', 'All results once more, with their p-values', 'The weaknesses of earlier studies'];
        return { kind: 'choice', stem: `The study asked whether ${d.pick(['text messages help patients to take their tablets', 'training improves the work of health workers', 'dust is linked to lung disease'])}.`, ask: 'What belongs in the first paragraph of the discussion?', options: O, answer: O[0], solution: ['A useful order: what was found; strengths and weaknesses; how it compares with other studies, and why it differs; what it means; what remains open (Docherty and Smith, 1999).'] };
      },
    },
    {
      id: 'useful-limit', depth: 'intermediate', make: (d) => {
        const [good, ...bad] = d.pick([
          ['We visited in the daytime. Men at work are missing, so we have probably found too little lung disease', 'Our study has some limitations', 'Time and money were limited', 'The sample could have been larger, as in all studies'],
          ['Mothers reported the birth weight from memory, which blurs the link, and the true one may be stronger', 'The study was done by students', 'Recall bias cannot be excluded', 'More research is needed'],
        ]);
        return { kind: 'choice', stem: 'Four sentences about limitations.', ask: 'Which one helps the reader?', options: [good, ...bad], answer: good, solution: ['Name the flaw, the direction in which it pulls, and how far. Of 300 papers 27% named no limitation at all (ter Riet and colleagues, 2013).'] };
      },
    },
    {
      id: 'funnel', depth: 'intermediate', make: (d) => {
        const [A, B, C] = d.pick([
          ['Silicosis is common among miners.', 'Nobody knows how many miners of this district are ill.', 'We X-rayed 600 miners to find out.'], ['Iron tablets prevent anaemia in pregnancy.', 'Why so many women stop taking them is not clear.', 'We interviewed 28 women about their reasons.'],
        ]);
        const s = d.shuffle([['A', A], ['B', B], ['C', C]].map((x) => x[1])), L = ['A', 'B', 'C'], at = (x) => L[s.indexOf(x)], good = [A, B, C].map(at).join(', ');
        const all = ['A, B, C', 'A, C, B', 'B, A, C', 'B, C, A', 'C, A, B', 'C, B, A'];
        return { kind: 'choice', stem: `Three sentences of an introduction. ${s.map((x, i) => `${L[i]}: "${x}"`).join(' ')}`, ask: 'In which order do they stand best?', options: [good, ...d.some(all.filter((x) => x !== good), 3)], answer: good, solution: [`${good}: what is known, what is not known, what we did.`] };
      },
    },
    {
      id: 'source', depth: 'intermediate', make: (d) => {
        const O = ['Sharma, after you have read that paper', 'Verma, as you found it there', 'Sharma, although you could not get the paper', 'Nobody, as it is well known'];
        return { kind: 'choice', stem: `Verma writes in ${d.pick([2022, 2024])}: "Two thirds of the patients never come back (Sharma, ${d.pick([2009, 2011, 2014])})." You want to use this number.`, ask: 'Whom do you cite?', options: O, answer: O[0], solution: ['Cite the one who found it, and read that paper first. If it cannot be had, write "Sharma, cited by Verma". Numbers change on the way from one paper to the next.'] };
      },
    },
    {
      id: 'role', depth: 'intermediate', make: (d) => {
        const [k, s] = d.pick([[0, 'cleaned the data, wrote the codebook and kept the files'], [1, 'did the regression'], [2, 'wrote the application to the ICMR and got the grant'], [3, 'made the maps and the forest plot'], [4, 'wrote the first version of the text']]);
        return { kind: 'choice', keep: true, stem: `A co-author ${s}.`, ask: 'Which role of the CRediT list is this?', options: ROLE, answer: ROLE[k], solution: ['CRediT has 14 roles. They tell who did what. They do not replace the four conditions of authorship: money alone makes nobody an author.'] };
      },
    },
    {
      id: 'order', depth: 'intermediate', make: (d) => {
        const O = ['Talk about it at the beginning, write it down, and look at it again at the end', 'The head of the department decides on the last day', 'The alphabet always decides', 'The one who sends the paper in decides'];
        return { kind: 'choice', stem: `${d.pick(['Four', 'Five', 'Six'])} people plan a study. All want to be the first author.`, ask: 'What is the best advice?', options: O, answer: O[0], solution: ['Of 77 teachers of a medical college in Delhi 39% knew conflicts over authorship from their own work (Dhaliwal and colleagues, 2006). An early talk costs ten minutes. Usually the one who did most of the work, and wrote the draft, stands first.'] };
      },
    },
    {
      id: 'conclusion', depth: 'intermediate', make: (d) => {
        const p = d.int(38, 47), q = d.int(28, 41);
        const O = [`${p}% of the women were anaemic, and only ${q}% had taken their tablets for 90 days`, 'Every woman in India should take iron tablets', 'Anaemia is a major public health problem', 'Further studies are needed'];
        return { kind: 'choice', stem: `A survey of 412 women in one district finds anaemia in ${p}%. Iron tablets had been taken for 90 days by ${q}%.`, ask: 'Which conclusion belongs to this study?', options: O, answer: O[0], solution: ['A conclusion answers the question of this study, for these people. "Every woman in India" goes far beyond it. That anaemia is a problem was known before, and that studies are needed is always true.'] };
      },
    },
    {
      id: 'sentence-length', depth: 'intermediate', make: (d) => {
        const xs = [d.int(8, 14), d.int(28, 46), d.int(12, 20), d.int(31, 52), d.int(9, 22)], v = xs.reduce((a, b) => a + b, 0) / xs.length;
        return {
          kind: 'number', dp: 1, tol: 0.06, unit: 'words', stem: `The five sentences of a paragraph have ${xs.slice(0, 4).join(', ')} and ${xs[4]} words.`, ask: 'How long is a sentence on average?', answer: v, given: { xs },
          solution: [`(${xs.join(' + ')}) ÷ 5 = ${fixed(v, 1)}. ${v > 20 ? 'That is long.' : 'That is comfortable.'} Split the one with ${Math.max(...xs)} words. Abstracts have become harder to read from 1881 to 2015 (Plavén-Sigray and colleagues, 2017), and your readers are tired.`],
        };
      },
    },
    {
      id: 'data-statement', depth: 'intermediate', make: (d) => {
        const O = ['The data without names, the codebook and the script are in a repository, under this DOI', 'Data are available on reasonable request', 'The data are on the computer of the first author', 'The data cannot be shown, as they are ours'];
        return { kind: 'choice', stem: `A journal asks for a statement on ${d.pick(['data sharing', 'the availability of data'])}.`, ask: 'Which one helps others most?', options: O, answer: O[0], solution: ['If data cannot be shared, as the participants did not agree or could be recognised, say so, and share the codebook and the script. Both can always be shown.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'four-conditions', depth: 'advanced', make: (d) => {
        const names = ['Asha', 'Bimal', 'Chitra', 'Dev', 'Esha', 'Farid'], full = d.some(names, 2); // at least two meet all four
        const rows = names.map((n) => [n, ...[0, 1, 2, 3].map(() => (full.includes(n) || d.int(0, 9) < 7 ? 1 : 0))]), yes = rows.filter((r) => r.slice(1).every(Boolean)).length;
        return {
          kind: 'number', exact: true, dp: 0, unit: 'authors', stem: 'Six people are to be named as authors. The conditions: (1) did a substantial part, (2) wrote or revised, (3) approved the last version, (4) answers for the whole work.', table: { columns: ['Name', '1', '2', '3', '4'], rows: rows.map((r) => [r[0], ...r.slice(1).map((x) => (x ? 'yes' : 'no'))]) }, ask: 'How many of them can be authors?', answer: yes, given: { rows: rows.map((r) => r.slice(1)) },
          slips: [{ value: 6, say: 'One "no" is enough to fail.' }], solution: [`${yes} people have four times "yes". Invite the others to do what is missing, such as revising the draft, or thank them at the end.`],
        };
      },
    },
    {
      id: 'honorary', depth: 'advanced', make: (d) => {
        const n = d.pick([120, 150, 200, 245]), x = Math.round(n * d.pick([0.35, 0.45, 0.55, 0.6])), p = x / n, se = Math.sqrt((p * (1 - p)) / n), v = 100 * (p - 1.96 * se);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 1.1, stem: `First authors of ${n} papers are asked who did what. In ${x} papers somebody does not meet the conditions of authorship.`, ask: 'What is the lower limit of the 95% confidence interval of this share, p − 1.96 × √(p(1 − p) ÷ n)?', answer: v, given: { x, n },
          slips: [{ value: 100 * p, say: 'That is the share itself. Take off 1.96 standard errors.' }], solution: [`p = ${fixed(p, 3)}, SE = ${fixed(se, 3)}, and ${fixed(p, 3)} − 1.96 × ${fixed(se, 3)} = ${fixed(v / 100, 3)}. In Indian journals it was 60% of 245 papers (Shah and colleagues, 2018). Only 27% of those asked had answered, so the true share is uncertain.`],
        };
      },
    },
    {
      id: 'chatbot', depth: 'advanced', make: (d) => {
        const O = ['In a statement on how it was used, and never among the authors', 'Among the authors, in the last place', 'Nowhere: it is only a tool', 'In the list of references, as a source of facts'];
        return { kind: 'choice', stem: d.pick(['A chatbot shortened your discussion.', 'A chatbot suggested the structure of your introduction.', 'You used a chatbot to translate your draft into English.']), ask: 'Where does it appear in the paper?', options: O, answer: O[0], solution: ['It cannot answer for anything, so it cannot be an author (ICMJE). Say which tool, for what, and that you have checked the result. Journals differ in where they want this. Do not ask it for facts or references without looking them up.'] };
      },
    },
    {
      id: 'ghost', depth: 'advanced', make: (d) => {
        const O = ['She must be named, with the company that paid her', 'Nothing: she has been paid already', 'She should become the first author without being asked', 'The company may decide'];
        return { kind: 'choice', stem: `A writer paid by ${d.pick(['the maker of the drug', 'a company for devices'])} has written the first draft. The paper names only doctors.`, ask: 'What is right?', options: O, answer: O[0], solution: ['This is ghost authorship. Readers must know who wrote, and who paid. In six leading journals 8% of the papers had a ghost, and 18% an author by courtesy (Wislar and colleagues, 2011).'] };
      },
    },
    {
      id: 'slices', depth: 'advanced', make: (d) => {
        const O = ['One paper, as they answer one question', 'Four papers, as four count for more', 'Four papers in four journals, without naming the others', 'None, until all journals are open'];
        return { kind: 'choice', stem: `One survey asked ${d.pick(['whether mothers know, want, pay for and use institutional delivery', 'about knowledge, attitude, practice and reasons'])}. A friend suggests a paper on each of the four.`, ask: 'What do you do?', options: O, answer: O[0], solution: ['Slices waste the time of readers and reviewers, and a later review may count the same people four times. If a large study really has two questions, write two papers, and name the other one in each.'] };
      },
    },
    {
      id: 'own-words', depth: 'advanced', make: (d) => {
        const O = ['Describe the methods briefly, cite the first paper, and tell the editor', 'Copy the page: one cannot steal from oneself', 'Change every third word', 'Say nothing about the first paper'];
        return { kind: 'choice', stem: `Your second paper from the same cohort needs the same methods. You have ${d.pick(['a page', 'two pages'])} on them in the first paper.`, ask: 'What is best?', options: O, answer: O[0], solution: ['The reader must see that it is the same study. Changing words hides this, and makes the text worse.'] };
      },
    },
    {
      id: 'direction', depth: 'advanced', make: (d) => {
        const [s, k, why] = d.pick([
          ['Some smokers said that they do not smoke, equally often in people with and without the disease.', 0, 'Random mixing of two groups makes them more alike.'], ['Blood pressure was measured with a cuff that reads 5 mmHg too high, in everybody.', 2, 'Everybody is shifted by the same amount. The difference stays, and only the prevalence is too high.'],
          ['People with lung disease remembered their dusty work better than healthy people did.', 1, 'The ill report more exposure than the healthy, although both had the same.'],
        ]);
        const O = ['The association looks weaker than it is', 'The association looks stronger than it is', 'The difference between the groups hardly changes'];
        return { kind: 'choice', keep: true, stem: `For the limitations: "${s}"`, ask: 'What does this do to the result?', options: O, answer: O[k], solution: [`${why} This is the sentence that the reader needs, and not the word "bias" alone.`] };
      },
    },
    {
      id: 'similarity', depth: 'advanced', make: (d) => {
        const n = d.int(12, 29);
        const O = ['Look at what matches, and quote, cite or rewrite where words of others stand without a mark', 'Change single words until it says 9%', 'Nothing, as it is below 40%', 'Add more references, so that the share falls'];
        return { kind: 'choice', stem: `A program finds that ${n}% of your thesis matches other texts.`, ask: 'What do you do first?', options: O, answer: O[0], solution: ['The number counts matching words, and not theft. Quotations with their source, references and standard terms do not count. Copied paragraphs do. Under the UGC regulations of 2018 a thesis with more than 10% and up to 40% goes back for revision, and above 60% the registration is cancelled.'] };
      },
    },
  ],
};

export default WRITING_BANK;
