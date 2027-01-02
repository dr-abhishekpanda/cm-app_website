/* Practice bank: searching the literature. The searches and counts are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';

const SOURCES = ['PubMed', 'Cochrane Library', 'Clinical Trials Registry-India (CTRI)', 'Shodhganga'];
const PAPER = ['Primary: a study of its own', 'Secondary: it puts studies together', 'Tertiary: it sums up what is settled'];
const PAIRS = [['haemoglobin', 'hemoglobin', 'haematuria'], ['diarrhoea', 'diarrhea', 'dysentery'], ['paediatric', 'pediatric', 'orthopaedic'], ['tumour', 'tumor', 'tuberculosis']];

export const LITERATURE = {
  id: 'literature', stage: 'plan', version: 1, title: 'Finding What Is Known',
  lede: 'Words, headings and operators; how much a search finds and how much it misses; sorting, counting and reporting.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'operator', depth: 'basic', make: (d) => {
        const [k, stem, why] = d.pick([
          [1, '"Heart attack" and "myocardial infarction" mean the same. Papers with either of the two should be found.', 'OR joins words for the same thing. It finds more.'],
          [1, '"Adolescent", "teenager" and "youth" are all used for the same age. Each of them should do.', 'OR joins words for the same thing. It finds more.'],
          [0, 'The papers should be about both smoking and tuberculosis.', 'AND asks for both, and finds fewer.'],
          [0, 'You want papers that speak of anaemia and of pregnancy in the same abstract.', 'AND asks for both, and finds fewer.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'Which operator joins the words?', options: ['AND', 'OR', 'NOT'], answer: ['AND', 'OR', 'NOT'][k], solution: [why] };
      },
    },
    {
      id: 'or-count', depth: 'basic', make: (d) => {
        const a = d.step(300, 900, 20), b = d.step(200, 800, 20), both = d.step(40, 180, 10);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'papers', stem: `A database has ${count(a)} papers with "anaemia" and ${count(b)} with "iron deficiency". ${both} of them have both.`, ask: 'How many does the search "anaemia OR iron deficiency" find?', answer: a + b - both, given: { a, b, both },
          slips: [{ value: a + b, say: 'The papers with both words were counted twice.' }, { value: both, say: 'That is what AND would find.' }],
          solution: [`${count(a)} + ${count(b)} − ${both} = ${count(a + b - both)}. AND would find ${both}.`],
        };
      },
    },
    {
      id: 'not', depth: 'basic', make: (d) => {
        const [x, y] = d.pick([['children', 'adults'], ['men', 'women'], ['rats', 'people']]);
        const O = [`Papers that studied ${y} and ${x} together`, `All papers on ${y}`, 'The newest papers', 'Nothing: this is the right way'];
        return { kind: 'choice', stem: `You need papers on malaria in ${y}, and search: malaria NOT ${x}.`, ask: 'What will you lose?', options: O, answer: O[0], solution: [`NOT throws out every record that mentions ${x}, whatever else it has. Use it rarely, and look at what it removed.`] };
      },
    },
    {
      id: 'spelling', depth: 'basic', make: (d) => {
        const [b, a, x] = d.pick(PAIRS);
        const O = [`${b} OR ${a}`, `${b} AND ${a}`, b, `${b} OR ${x}`];
        return { kind: 'choice', stem: `You look for papers on ${b} from all countries.`, ask: 'What do you type for this concept?', options: O, answer: O[0], solution: ['British and American authors spell it in two ways, and a database finds what stands in the abstract. The right MeSH heading covers both, but the newest papers have no headings yet.'] };
      },
    },
    {
      id: 'phrase', depth: 'basic', make: (d) => {
        const w = d.pick(['sickle cell disease', 'health care worker', 'low birth weight', 'blood pressure']);
        const O = [`The words next to each other, in this order: "${w}"`, 'The same words in any order, anywhere in the record', 'Only papers with these words in the title', 'Papers that do not have these words'];
        return { kind: 'choice', stem: `A student puts quotation marks around ${w}.`, ask: 'What does the search now ask for?', options: O, answer: O[0], solution: ['Quotation marks make a phrase. This cuts out much that is beside the point, and it also loses variants, such as another word in between. Add them with OR.'] };
      },
    },
    {
      id: 'mesh', depth: 'basic', make: (d) => {
        const O = ['Headings find papers that use other words, and free words find papers that have no headings yet', 'It is a rule of the database: one without the other gives an error', 'Headings search the full text, free words only the title', 'Free words are for beginners, headings for experts'];
        const w = d.pick(['high blood pressure', 'scrub typhus', 'breast feeding']);
        return { kind: 'choice', stem: `A careful search for ${w} uses the MeSH heading and free words, joined with OR.`, ask: 'Why both?', options: O, answer: O[0], solution: ['People at the National Library of Medicine or its computers give each paper its headings, some time after it has appeared. Whoever searches with headings alone misses the newest, and with words alone those who call it something else.'] };
      },
    },
    {
      id: 'where', depth: 'basic', make: (d) => {
        const [k, stem] = d.pick([[0, 'You look for original papers on leptospirosis in biomedical journals.'], [1, 'You want to know whether a systematic review on a treatment exists, made by a strict method.'], [2, 'You want to know which trials on a drug are going on in India, and not yet published.'], [3, 'You look for PhD theses of Indian universities.']]);
        return { kind: 'choice', keep: true, stem, ask: 'Where do you look first?', options: SOURCES, answer: SOURCES[k], solution: [['PubMed is free, and holds tens of millions of records of biomedical papers.', 'The Cochrane Library holds the Cochrane reviews. They are updated, and say how sure their answers are.', 'Trials in India are registered in the CTRI before the first participant is enrolled. Everybody can search it.', 'Shodhganga is the national store of theses. A good thesis has a long list of references too.'][k]] };
      },
    },
    {
      id: 'paper', depth: 'basic', make: (d) => {
        const [k, stem] = d.pick([[0, 'A trial of zinc in 400 children with diarrhoea'], [0, 'A survey of hypertension in six villages'], [1, 'A meta-analysis of 14 trials of zinc'], [1, 'A systematic review of surveys of hypertension in India'], [2, 'A chapter on diarrhoea in a textbook'], [2, 'An entry in an encyclopaedia of medicine']]);
        return { kind: 'choice', keep: true, stem: `${stem}.`, ask: 'What kind of source is this?', options: PAPER, answer: PAPER[k], solution: ['Read from the bottom up: a textbook for the lie of the land, a recent review for what is known, and then the studies that matter most for your question.'] };
      },
    },
    {
      id: 'second-hand', depth: 'basic', make: (d) => {
        const y = d.int(1988, 2004);
        const O = ['Find the paper of Rao, read it, and cite it', 'Cite Rao as if you had read it', 'Cite Mehta for what Rao found, without a word', 'Leave the number out: it is too old'];
        return { kind: 'choice', stem: `Mehta (2021) writes: "Rao (${y}) found anaemia in 62%." You want to use this number.`, ask: 'What is right?', options: O, answer: O[0], solution: ['Numbers change on their way from paper to paper, and so does what they refer to. If the old paper cannot be had, say so: "Rao, cited in Mehta".'] };
      },
    },
    {
      id: 'machine-refs', depth: 'basic', make: (d) => {
        const k = d.int(6, 12);
        const O = ['Look up every one of them in PubMed or by its DOI, and read it', 'Use them: they have authors, years and page numbers', 'Ask the same chatbot whether they are real', 'Use those from well-known journals only'];
        return { kind: 'choice', stem: `A chatbot has written a paragraph for you, with ${k} references.`, ask: 'What do you do with the references?', options: O, answer: O[0], solution: ['Language models invent references that look perfect. In one test of 2023, 18% of those by a newer model and 55% by an older one did not exist (Walters and Wilder, 2023). Others exist and say something else.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'sensitivity', depth: 'intermediate', make: (d) => {
        const all = d.int(30, 90), got = d.int(Math.round(0.6 * all), Math.round(0.96 * all));
        return {
          kind: 'number', dp: 0, tol: 0.6, unit: '%', stem: `A review team knows of ${all} studies that answer its question. A new search finds ${got} of them, among thousands of others.`, ask: 'How sensitive is the search?', answer: (100 * got) / all, given: { all, got },
          slips: [{ value: (100 * (all - got)) / all, say: 'That is the share that it missed.' }],
          solution: [`${got} ÷ ${all} × 100 = ${fixed((100 * got) / all, 0)}%. Look at the ${all - got} that were missed: which words do they use?`],
        };
      },
    },
    {
      id: 'precision', depth: 'intermediate', make: (d) => {
        const n = d.step(800, 4000, 100), rel = d.int(12, 60);
        return {
          kind: 'number', dp: 1, unit: '%', stem: `A search finds ${count(n)} records. ${rel} of them turn out to be relevant.`, ask: 'What is its precision?', answer: (100 * rel) / n, given: { n, rel },
          slips: [{ value: n / rel, say: 'That is the number to read for one relevant paper. Precision is the share that is relevant.' }],
          solution: [`${rel} ÷ ${count(n)} × 100 = ${fixed((100 * rel) / n, 1)}%: one in ${fixed(n / rel, 0)}. For a systematic review this is normal. One reads much in order to miss little.`],
        };
      },
    },
    {
      id: 'to-read', depth: 'intermediate', make: (d) => {
        const rel = d.int(8, 40), k = d.int(25, 90), n = rel * k;
        return {
          kind: 'number', dp: 0, unit: 'records', stem: `${count(n)} records were screened, and ${rel} studies were included.`, ask: 'How many had to be read to find one (the number needed to read)?', answer: n / rel, given: { n, rel },
          slips: [{ value: (100 * rel) / n, say: 'That is the precision in per cent. Its inverse is asked for.' }],
          solution: [`${count(n)} ÷ ${rel} = ${k}. Useful for planning: a second search of the same kind will cost about as much for each study.`],
        };
      },
    },
    {
      id: 'duplicates', depth: 'intermediate', make: (d) => {
        const a = d.step(500, 1500, 10), b = d.step(600, 1800, 10), c = d.step(100, 500, 10), dup = d.step(300, 900, 10), out = a + b + c - dup;
        return {
          kind: 'number', exact: true, dp: 0, unit: 'records', stem: `PubMed gave ${count(a)} records, Embase ${count(b)} and a third database ${count(c)}. After the duplicates had been removed, ${count(out)} were left.`, ask: 'How many duplicates were there?', answer: dup, given: { a, b, c, out },
          slips: [{ value: a + b + c, say: 'That is the sum of all records. Take off those that were left.' }],
          solution: [`${count(a)} + ${count(b)} + ${count(c)} = ${count(a + b + c)}. Less ${count(out)} makes ${count(dup)}. PRISMA asks for this number in the flow diagram.`],
        };
      },
    },
    {
      id: 'hours', depth: 'intermediate', make: (d) => {
        const n = d.step(900, 3600, 300), s = d.pick([20, 30, 40]), r = 2;
        return {
          kind: 'number', dp: 0, tol: 0.6, unit: 'hours', stem: `${count(n)} titles and abstracts are to be screened by two people, each of them reading all. One takes about ${s} seconds.`, ask: 'How many hours of work is this, for both together?', answer: (n * s * r) / 3600, given: { n, s },
          slips: [{ value: (n * s) / 3600, say: 'That is the time of one person. Both read all of them.' }],
          solution: [`${count(n)} × ${s} × 2 ÷ 3,600 = ${fixed((n * s * r) / 3600, 0)} hours. Then come the full texts, at many minutes each.`],
        };
      },
    },
    {
      id: 'outcome-out', depth: 'intermediate', make: (d) => {
        const [p, i, o] = d.pick([['children with asthma', 'breathing exercises', 'quality of life'], ['adults with low back pain', 'yoga', 'days off work'], ['women in labour', 'a companion of choice', 'satisfaction']]);
        const O = [`The outcome: many abstracts do not mention ${o}`, `The population: everybody knows who has it`, `The intervention: it has too many names`, 'None: every part of PICO has to be searched'];
        return { kind: 'choice', stem: `For a systematic review the question is: in ${p}, what is the effect of ${i} on ${o}? A search with three concepts finds only nine papers.`, ask: 'Which concept is best left out of the search?', options: O, answer: O[0], solution: ['Search for the population and the intervention, and look for the outcome when you read. A study can have measured it and not say so in the abstract.'] };
      },
    },
    {
      id: 'truncation', depth: 'intermediate', make: (d) => {
        const [root, good, bad] = d.pick([['vaccin*', 'vaccine, vaccines, vaccination, vaccinated', 'immunisation'], ['adolescen*', 'adolescent, adolescents, adolescence', 'teenager'], ['pregnan*', 'pregnant, pregnancy, pregnancies', 'gestation']]);
        const O = [`${good}`, `${good}, and also ${bad}`, `Only the exact word ${root.replace('*', '')}`, `All words that mean the same as ${root.replace('*', '')}`];
        return { kind: 'choice', stem: `A search has the term ${root} with a star at its end.`, ask: 'What does it find?', options: O, answer: O[0], solution: [`The star stands for any ending. It knows nothing of meaning: ${bad} has to be added with OR. And a root that is too short, such as "car*", finds cars, carbon and carrots.`] };
      },
    },
    {
      id: 'one-database', depth: 'intermediate', make: (d) => {
        const O = ['No: studies are missed that only other databases have', 'Yes: PubMed has all journals of medicine', 'Yes, if the search is long enough', 'No: PubMed may not be used for reviews'];
        const w = d.pick(['acupuncture for migraine', 'exercise after a stroke', 'school health programmes']);
        return { kind: 'choice', stem: `A systematic review on ${w} searches PubMed only.`, ask: 'Is that enough?', options: O, answer: O[0], solution: ['In 58 reviews 16% of the included references were found in one single database only. Embase, MEDLINE, Web of Science and Google Scholar together reached 98% (Bramer and colleagues, 2017). Name what you could not search, such as Embase, in the limitations.'] };
      },
    },
    {
      id: 'grey', depth: 'intermediate', make: (d) => {
        const O = ['Studies without an effect are published less often, and wait there', 'They are of better quality than papers', 'They are easier to read', 'They have no references'];
        const w = d.pick(['theses, reports and conference abstracts', 'trial registries and government reports']);
        return { kind: 'choice', stem: `A review team also searches ${w}.`, ask: 'Why?', options: O, answer: O[0], solution: ['On average published trials showed an effect 9% greater than unpublished ones (Hopewell and colleagues, 2007). A review of papers alone is too hopeful.'] };
      },
    },
    {
      id: 'snowball', depth: 'intermediate', make: (d) => {
        const k = d.int(0, 1), O = ['Backward: the references of a good paper', 'Forward: the later papers that cite it', 'Neither: this is still a search with words'];
        const S = ['You read a review of 2019 and go through its list of references.', 'You take a key paper of 2012 and look at all papers that have cited it since.'][k];
        return { kind: 'choice', keep: true, stem: S, ask: 'In which direction are you searching?', options: O, answer: O[k], solution: [['It leads into the past, and finds older papers only.', 'It leads to the present: Google Scholar and PubMed ("Cited by") show them.'][k], 'Do both. Words fail sometimes; the links between papers do not depend on words.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'capture', depth: 'advanced', make: (d) => {
        const both = d.int(12, 30), a = both + d.int(4, 20), b = both + d.int(4, 20), N = (a * b) / both;
        return {
          kind: 'number', dp: 0, tol: 0.6, unit: 'studies', stem: `One search finds ${a} relevant studies. A second one, made independently, finds ${b}. ${both} were found by both.`, ask: 'How many relevant studies are there in all, by capture and recapture: first × second ÷ both?', answer: N, given: { a, b, both },
          slips: [{ value: a + b - both, say: 'Those are the studies found so far. Some were missed by both searches.' }],
          solution: [`${a} × ${b} ÷ ${both} = ${fixed(N, 0)}. ${a + b - both} have been found, so about ${Math.max(0, Math.round(N) - (a + b - both))} are still out there (Spoor and colleagues, 1996). If both searches fail on the same papers, the number is too low.`],
        };
      },
    },
    {
      id: 'missed-by-one', depth: 'advanced', make: (d) => {
        const n = d.step(40, 200, 10), s = d.pick([85, 87, 90, 94]);
        return {
          kind: 'number', dp: 1, tol: 0.06, unit: 'studies', stem: `Among thousands of abstracts are ${n} relevant ones. A single reader recognises ${s}% of them.`, ask: 'How many will be missed?', answer: (n * (100 - s)) / 100, given: { n, s },
          slips: [{ value: (n * s) / 100, say: 'Those are the ones that are found.' }],
          solution: [`${n} × ${fixed((100 - s) / 100, 2)} = ${fixed((n * (100 - s)) / 100, 1)}. In a trial with 280 readers one alone missed 13%, and two together 3% (Gartlehner and colleagues, 2020).`],
        };
      },
    },
    {
      id: 'two-readers', depth: 'advanced', make: (d) => {
        const s = d.pick([80, 85, 90]);
        return {
          kind: 'number', dp: 1, tol: 0.06, unit: '%', stem: `Each of two readers recognises ${s}% of the relevant abstracts, independently of the other. An abstract goes on when at least one of them wants it.`, ask: 'What share of the relevant ones goes on?', answer: 100 * (1 - (1 - s / 100) ** 2), given: { s },
          slips: [{ value: (s * s) / 100, say: 'That is the share that both of them recognise.' }, { value: 2 * s, say: 'Chances do not add up like this. Work out how often both miss it.' }],
          solution: [`Both miss it in ${fixed(1 - s / 100, 2)}² = ${fixed(100 * (1 - s / 100) ** 2, 1)}% of cases. So ${fixed(100 * (1 - (1 - s / 100) ** 2), 1)}% go on. In life the readers fail on the same difficult abstracts, and the gain is a little smaller.`],
        };
      },
    },
    {
      id: 'report', depth: 'advanced', make: (d) => {
        const right = ['The name of each database, and the platform', 'The date of each search', 'The full search for each database, line by line', 'Every limit, such as years or languages'], wrong = ['The time it took to read the abstracts', 'The number of journals in the library', 'The price of each database'];
        return { kind: 'multi', stem: 'A systematic review describes its search by PRISMA-S.', ask: 'What belongs in the paper or its supplement?', options: [...right, ...d.some(wrong, 2)], answer: right, solution: ['Somebody else should be able to run the same search and find the same records. "We searched PubMed for hypertension and yoga" is not enough (Rethlefsen and colleagues, 2021).'] };
      },
    },
    {
      id: 'filter', depth: 'advanced', make: (d) => {
        const O = ['Trials that have not been given their headings yet, or were labelled wrongly', 'Trials with fewer than 100 patients', 'Trials in other languages', 'None: the limit is made for this'];
        const w = d.pick(['dengue', 'heart failure', 'scabies']);
        return { kind: 'choice', stem: `For a review of trials on ${w}, a student ticks the limit "Randomized Controlled Trial" in PubMed.`, ask: 'Which trials are lost?', options: O, answer: O[0], solution: ['The limit relies on a label that is given later. Cochrane offers tested filters that also look for words such as randomly, trial or placebo in the abstract.'] };
      },
    },
    {
      id: 'peer-review', depth: 'advanced', make: (d) => {
        const O = ['Before the search is run, by a second person who knows searching', 'After the paper has been accepted', 'Not at all, as a computer does the searching', 'By the journal only'];
        const n = d.pick(['4,800', '7,300', '9,600']);
        return { kind: 'choice', stem: `A search brings ${n} records. After four weeks of screening a slip is found: one OR should have been an AND.`, ask: 'When should a search be checked?', options: O, answer: O[0], solution: ['PRESS is a checklist for it: concepts, operators, headings, spelling, limits (McGowan and colleagues, 2016). Half an hour of a librarian can save a month.'] };
      },
    },
    {
      id: 'known-set', depth: 'advanced', make: (d) => {
        const k = d.int(8, 15), miss = d.int(2, 4);
        const O = ['Look at their titles, abstracts and headings, and add the words that are missing', 'Add the papers by hand, and leave the search as it is', 'Leave them out, as the search did not find them', 'Search another database instead'];
        return { kind: 'choice', stem: `You know ${k} papers that your search should find. It misses ${miss} of them.`, ask: 'What is the best next step?', options: O, answer: O[0], solution: [`If ${miss} that you know are missed, others that you do not know are missed too. Papers known beforehand are the best test of a search.`] };
      },
    },
    {
      id: 'living', depth: 'advanced', make: (d) => {
        const y = d.pick([14, 18, 22]);
        const O = ['Run it again, and screen what is new', 'Nothing: the protocol gave a date', 'Write that no new studies are expected', 'Change the title'];
        return { kind: 'choice', stem: `The last search of a review was run ${y} months ago. The manuscript is ready now.`, ask: 'What should be done before it is sent off?', options: O, answer: O[0], solution: ['Journals and readers expect a recent search. Save the search in your account, so that the database sends you what is new, and the update takes a day.'] };
      },
    },
  ],
};

export default LITERATURE;
