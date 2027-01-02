/* Practice bank: the research question. The studies are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';

const KIND = ['An intervention (PICO)', 'An exposure (PECO)', 'The accuracy of a test', 'How common it is (CoCoPop)', 'Experiences and views (SPIDER)'];
const KINDS = [
  [0, 'Among women after a Caesarean section, does chewing gum, compared with usual care, bring the first meal forward?', 'Something is done to people, and the question is what it changes.'],
  [0, 'Among patients with hypertension, does a monthly visit by an ASHA, compared with visits to the clinic alone, lower blood pressure?', 'Something is done to people, and the question is what it changes.'],
  [1, 'Among adults in mining blocks, do those who work underground have a chronic cough more often than those who never did?', 'Nobody hands out the exposure. People differ in it, and the question is whether the outcome differs too.'],
  [1, 'Among newborns, is a mother\'s anaemia in the third trimester linked with a low birth weight?', 'Nobody hands out the exposure. People differ in it, and the question is whether the outcome differs too.'],
  [2, 'Among children with fever, how well does a rapid test find malaria, judged by PCR?', 'A test is held against a better one.'],
  [2, 'Among women aged 30 to 65, how often does inspection with acetic acid find what the biopsy finds?', 'A test is held against a better one.'],
  [3, 'How many of the schoolchildren of a block have a visual impairment?', 'One group, one condition, and no comparison is needed.'],
  [4, 'What does it mean to fathers to bring a sick child to hospital alone?', 'The answer will be words and not a number.'],
];
const PARTS = ['Population', 'Intervention', 'Comparison', 'Outcome'];
const PICO = [
  ['Among adolescent girls in residential schools, do weekly iron tablets with a talk on food, compared with iron tablets alone, raise haemoglobin after six months?', ['Adolescent girls in residential schools', 'Weekly iron tablets with a talk on food', 'Iron tablets alone', 'Haemoglobin after six months']],
  ['Among patients with drug-sensitive tuberculosis, do reminders by telephone, compared with usual care, raise the share who complete treatment?', ['Patients with drug-sensitive tuberculosis', 'Reminders by telephone', 'Usual care', 'The share who complete treatment']],
  ['Among women in labour, does a companion of their choice, compared with no companion, lower the rate of Caesarean sections?', ['Women in labour', 'A companion of their choice', 'No companion', 'The rate of Caesarean sections']],
];
const FINER = ['Feasible', 'Interesting', 'Novel', 'Ethical', 'Relevant'];
const TASKS = ['Describe', 'Predict', 'Explain a cause'];
const STRATEGY = ['Treatment policy', 'Composite', 'Hypothetical', 'While on treatment'];

export const QUESTION = {
  id: 'question', stage: 'plan', version: 1, title: 'Asking a Research Question',
  lede: 'From a topic to a question that can be answered, is worth answering, and is still open.',
  items: [
    /* ------------------------------------------------------------ basic */
    { id: 'kind', depth: 'basic', make: (d) => { const [k, stem, why] = d.pick(KINDS); return { kind: 'choice', keep: true, stem, ask: 'What is this question about?', options: KIND, answer: KIND[k], solution: [why] }; } },
    {
      id: 'part', depth: 'basic', make: (d) => {
        const [q, xs] = d.pick(PICO), k = d.int(0, 3);
        return { kind: 'choice', keep: true, stem: q, ask: `Which part of the question is "${xs[k][0].toLowerCase()}${xs[k].slice(1)}"?`, options: PARTS, answer: PARTS[k], solution: [PARTS.map((p, i) => `${p}: ${xs[i][0].toLowerCase()}${xs[i].slice(1)}`).join('. ') + '.'] };
      },
    },
    {
      id: 'missing', depth: 'basic', make: (d) => {
        const [q, fix] = d.pick([['Does yoga help patients with diabetes?', 'compared with a daily walk, does yoga lower HbA1c after six months'], ['Is a smokeless stove good for women who cook at home?', 'compared with the usual stove, does a smokeless one lower the number of days with cough in a year'], ['Do health talks work in villages?', 'compared with none, does a monthly health talk raise the share of children who are fully immunised at one year']]);
        const O = ['What it is compared with, and what will be measured', 'The number of people', 'The statistical test', 'The name of the place'];
        return { kind: 'choice', stem: `"${q}"`, ask: 'What does this question lack most?', options: O, answer: O[0], solution: [`For example: ${fix}? The number of people and the test follow from the question, and come later.`] };
      },
    },
    {
      id: 'is-question', depth: 'basic', make: (d) => {
        const O = d.pick([
          ['Among children under five in tribal hostels, how many are anaemic?', 'Anaemia in tribal children', 'To lower anaemia in the district', 'Anaemia is a serious problem in our hostels'],
          ['Among truck drivers, is short sleep linked with road accidents?', 'Road accidents and truck drivers', 'To make the highways safer', 'Accidents have become more common'],
          ['Among patients with sickle cell disease, does a phone call before the visit raise attendance?', 'Attendance in the sickle cell clinic', 'To improve care for sickle cell disease', 'Many patients miss their visits'],
        ]);
        return { kind: 'choice', stem: 'Four students were asked for their research question.', ask: 'Who has written one?', options: O, answer: O[0], solution: ['The others gave a topic, an aim of the programme, and an opinion. A research question ends with a question mark, and one can imagine the table that answers it.'] };
      },
    },
    {
      id: 'finer', depth: 'basic', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'The hospital sees about ten cases of the disease in a year. The thesis needs 200 within twelve months.', 'Count the patients before you write the protocol.'],
          [0, 'The outcome needs a machine that the nearest laboratory has 400 km away, and there is no money for transport.', 'A cheaper outcome or a partner may save the question.'],
          [2, 'Forty trials and three recent meta-analyses agree, and the setting gives no reason to expect something else.', 'The answer is known. Ask how to bring it into practice.'],
          [3, 'To see what the disease does on its own, patients with severe malaria would go without treatment.', 'No committee can approve it. Ask the question in another way.'],
          [4, 'Whatever the answer is, nobody would act differently: no doctor, no programme and no later study.', 'Ask beforehand who will use the answer, and for what.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'Which letter of FINER does this idea fail?', options: FINER, answer: FINER[k], solution: [why] };
      },
    },
    {
      id: 'outcome', depth: 'basic', make: (d) => {
        const O = d.pick([
          ['Haemoglobin in g/dL after 12 weeks', 'Improvement', 'Better health of the women', 'The effect of the tablets'],
          ['Share of children fully immunised at 12 months', 'Immunisation', 'Success of the programme', 'Awareness and coverage'],
          ['Pain on a scale from 0 to 10, 24 hours after surgery', 'Comfort', 'Less pain', 'Good recovery'],
        ]);
        return { kind: 'choice', stem: 'The outcome of a study is being written down.', ask: 'Which version is best?', options: O, answer: O[0], solution: ['It says what is measured, in which unit, and when. With the others two people would measure two different things.'] };
      },
    },
    {
      id: 'join', depth: 'basic', make: (d) => {
        const n = d.step(20, 80, 5), p = d.pick([40, 50, 60]), q = d.pick([70, 75, 80, 90]), m = d.pick([6, 8, 10, 12]);
        return {
          kind: 'number', dp: 0, tol: 1, unit: 'patients', stem: `A clinic sees ${n} patients with the disease in a month. ${p}% of them meet the criteria, and ${q}% of those agree to take part.`, ask: `How many will have joined after ${m} months?`, answer: (n * p * q * m) / 1e4, given: { n, p, q, m },
          slips: [{ value: n * m, say: 'Those are all patients. Not all of them fit, and not all agree.' }, { value: (n * p * m) / 100, say: 'Some of those who fit will refuse.' }],
          solution: [`${n} × ${fixed(p / 100, 2)} × ${fixed(q / 100, 2)} = ${fixed((n * p * q) / 1e4, 1)} in a month.`, `× ${m} = ${fixed((n * p * q * m) / 1e4, 0)}. Do this sum before you fall in love with a question.`],
        };
      },
    },
    {
      id: 'already-known', depth: 'basic', make: (d) => {
        const k = d.int(18, 34);
        const O = ['Drop it, and ask what is still open', 'Do it all the same: our patients are ours', 'Do it, but with fewer patients', 'Do it, and leave the review out of the paper'];
        return { kind: 'choice', stem: `You want to test whether a drug prevents vomiting after surgery. A review of last year finds ${k} trials, and all of them agree.`, ask: 'What now?', options: O, answer: O[0], solution: ['Patients should not be asked to help with a question that has been answered. New research should follow a systematic look at what exists (Chalmers and colleagues, 2014).'] };
      },
    },
    {
      id: 'too-wide', depth: 'basic', make: (d) => {
        const O = ['Choose one condition, one group and one possible cause', 'Take a larger sample', 'Measure as many things as possible, and see', 'Write it as an aim instead'];
        const q = d.pick(['Why are the people of the district ill?', 'What influences the health of women?', 'How can our hospital be improved?']);
        return { kind: 'choice', stem: `"${q}"`, ask: 'What is the next step?', options: O, answer: O[0], solution: ['Nobody can answer this in one study. Narrow it until you can see the table with the result. A wide topic holds dozens of good questions.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'months', depth: 'intermediate', make: (d) => {
        const need = d.step(120, 300, 20), n = d.step(20, 60, 5), p = d.pick([50, 60, 70]), q = d.pick([70, 80, 90]), per = (n * p * q) / 1e4, out = Math.ceil(need / per - 1e-9);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'months', stem: `A study needs ${need} patients. ${n} with the disease come in a month; ${p}% of them fit, and ${q}% of those agree.`, ask: 'How many full months will recruitment take?', answer: out, given: { need, n, p, q },
          slips: [{ value: Math.ceil(need / n), say: 'Not every patient fits, and not every one agrees.' }, { value: Math.floor(need / per), say: 'Round up, or some patients are missing at the end.' }],
          solution: [`${n} × ${fixed(p / 100, 2)} × ${fixed(q / 100, 2)} = ${fixed(per, 1)} in a month.`, `${need} ÷ ${fixed(per, 1)} = ${fixed(need / per, 1)}, so ${out} months. Is the thesis due before that? Then change the question, and not the criteria half-way.`],
        };
      },
    },
    {
      id: 'events', depth: 'intermediate', make: (d) => {
        const n = d.step(200, 1000, 50), r = d.pick([0.5, 1, 1.5, 2, 3]);
        return {
          kind: 'number', dp: 1, tol: 0.06, unit: 'deaths', stem: `Of the patients with this condition ${fixed(r, 1)}% die in hospital. You can enrol ${count(n)}, and would like to know whether a new drug lowers the number of deaths.`, ask: 'How many deaths can you expect with the usual treatment in all of them?', answer: (n * r) / 100, given: { n, r },
          slips: [{ value: (n * r) / 1e4, say: 'Per cent means of a hundred.' }],
          solution: [`${count(n)} × ${fixed(r, 1)}% = ${fixed((n * r) / 100, 1)}. With so few deaths no difference can be shown. Choose an outcome that is more common, or find partners.`],
        };
      },
    },
    {
      id: 'comparator', depth: 'intermediate', make: (d) => {
        const w = d.pick(['epilepsy', 'asthma', 'rheumatoid arthritis']);
        const O = ['It is not the question that doctors ask: is it better than what we have?', 'A placebo can never be given', 'A placebo makes the trial too large', 'The outcome will be unreliable'];
        return { kind: 'choice', stem: `Good drugs for ${w} exist. A new one is compared with a placebo.`, ask: 'What is wrong with the question?', options: O, answer: O[0], solution: ['The C of PICO decides what the answer is good for. And withholding a proven treatment is hard to defend.'] };
      },
    },
    {
      id: 'gap', depth: 'intermediate', make: (d) => {
        const O = ['The three surveys so far were done in towns. In mining villages, where dust and water differ, nobody has looked', 'No such study has been done in our college', 'This is a burning topic all over the world', 'Little is known about this subject'];
        return { kind: 'choice', stem: `Four proposals on ${d.pick(['chronic cough', 'kidney stones', 'skin disease'])} state the gap that they want to fill.`, ask: 'Who states it best?', options: O, answer: O[0], solution: ['It says what is known, where it ends, and why the answer could be different beyond that point. "Not in our college" is a gap only if there is a reason to expect another result there.'] };
      },
    },
    {
      id: 'repeat', depth: 'intermediate', make: (d) => {
        const n = d.pick([24, 32, 40]);
        const O = ['Yes: one small study can easily be wrong', 'No: a question may be asked only once', 'No: it is no longer novel', 'Yes, but only if another result is expected'];
        return { kind: 'choice', stem: `One trial with ${n} patients found that a cheap tablet halves the infections. Nobody has repeated it.`, ask: 'Is a second, larger trial worth doing?', options: O, answer: O[0], solution: ['Novel does not mean that nobody has asked before. To confirm or to refute something that matters is as good a reason as any. Small trials with striking results often do not hold.'] };
      },
    },
    {
      id: 'many-outcomes', depth: 'intermediate', make: (d) => {
        const k = d.int(9, 16);
        const O = ['Choose the one that decides about the treatment, and call the others secondary', 'Keep them all primary: nothing must be missed', 'Decide when the results are known', 'Average them into a single score'];
        return { kind: 'choice', stem: `A protocol lists ${k} primary outcomes.`, ask: 'What is the best advice?', options: O, answer: O[0], solution: ['The sample size rests on one outcome. With many, something will come out "significant" by chance, and nobody can say which question was asked.'] };
      },
    },
    {
      id: 'data-first', depth: 'intermediate', make: (d) => {
        const n = d.pick(['12,000', '40,000', '65,000']);
        const O = ['Write down the question and the plan of analysis before looking at the results', 'Cross every variable with every other, and report what is significant', 'Use the data only if the question was asked before they were collected', 'Take a random half of the variables'];
        return { kind: 'choice', stem: `A student may use the data of a survey of ${n} people. The data came first, and the question is still to be found.`, ask: 'How can this be done well?', options: O, answer: O[0], solution: ['Secondary data are a gift, and a temptation. In so many people almost every pair of variables is "significantly" linked. Say in the paper which questions came from the data.'] };
      },
    },
    {
      id: 'who-uses', depth: 'intermediate', make: (d) => {
        const O = ['Those who will have to use the answer, such as ASHAs, patients and the programme officer', 'Only the statistician', 'Nobody, so that the question stays objective', 'The editor of a journal'];
        return { kind: 'choice', stem: `A department plans a study of ${d.pick(['home-based care of newborns', 'follow-up of hypertension in villages', 'screening for sickle cell disease'])}.`, ask: 'Who should be asked while the question is being framed?', options: O, answer: O[0], solution: ['They know what they would do with each possible answer. If the answer is "the same in every case", look for another question.'] };
      },
    },
    {
      id: 'horizon', depth: 'intermediate', make: (d) => {
        const [a, t, b] = d.pick([['a feeding programme reduces stunting', 'six weeks', 'Height for age changes over many months'], ['a vaccine against HPV prevents cancer of the cervix', 'two years', 'The cancer takes decades to develop'], ['a programme for hypertension prevents strokes', 'three months', 'Strokes are rare, and prevention takes years']]);
        const O = ['The outcome cannot change in this time', 'The population is not named', 'The comparison is missing', 'The question is not novel'];
        return { kind: 'choice', stem: `A study asks whether ${a}. The follow-up lasts ${t}.`, ask: 'What does not fit?', options: O, answer: O[0], solution: [`${b}. Either wait long enough, or choose an outcome that lies on the way, and say that it is one.`] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'task', depth: 'advanced', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'How many adults of the district have diabetes, and how many of them know it?', 'A share in a population. No model is needed, but a good sample is.'],
          [1, 'Which patients with dengue will need intensive care, as far as can be told on the first day?', 'It does not matter why a sign works, as long as it works in new patients.'],
          [1, 'Can five simple questions tell which newborns will come back to hospital within a month?', 'It does not matter why a question works, as long as it works in new patients.'],
          [2, 'Would fewer people develop high blood pressure if they ate less salt?', 'It asks what would happen if something were changed. Here confounding is the enemy.'],
          [2, 'Does work in the mine damage the lungs?', 'It asks what the exposure does. Here confounding is the enemy.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'What is the task of this study?', options: TASKS, answer: TASKS[k], solution: [why, 'Each task has its own design and analysis, and its own mistakes.'] };
      },
    },
    {
      id: 'conflate', depth: 'advanced', make: (d) => {
        const m = d.pick(['uric acid', 'a low serum sodium', 'grey hair']);
        const O = ['A variable can predict well without being a cause', 'The model has too many variables', 'A score may not be used in hospitals', 'The sample was not random'];
        return { kind: 'choice', stem: `A score predicts deaths after a heart attack. ${m[0].toUpperCase()}${m.slice(1)} is one of its items. The authors conclude: "${m === 'grey hair' ? 'Dyeing the hair' : 'Correcting it'} should save lives."`, ask: 'What is the mistake?', options: O, answer: O[0], solution: ['Of 180 cohort studies in leading journals, 26% mixed up prediction and cause. Among the prediction studies the usual slip was to read the items of a model as causes (Ramspek and colleagues, 2021).'] };
      },
    },
    {
      id: 'strategy', depth: 'advanced', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'Outcomes are used as they are, whether or not a patient stopped the tablets or took others.', 'What happens after the start is taken as part of the treatment. This is close to intention to treat.'],
          [1, 'A patient who needs rescue medication is counted as a failure of the treatment.', 'The event becomes part of the outcome.'],
          [2, 'The trial asks how the blood pressure would have been if nobody had needed rescue medication.', 'It imagines a world in which the event does not happen. Strong assumptions are needed.'],
          [3, 'Side effects are counted up to the day on which a patient stops the tablets, and not after it.', 'What matters is the time before the event.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'Which strategy of the estimand framework is this?', options: STRATEGY, answer: STRATEGY[k], solution: [why, 'Name it in the protocol: each one answers another question (Kahan and colleagues, 2024).'] };
      },
    },
    {
      id: 'attributes', depth: 'advanced', make: (d) => {
        const right = ['The population', 'The treatments compared', 'The outcome of each patient, and its time', 'What is done about events such as stopping the drug', 'The summary, such as a risk difference'], wrong = ['The journal', 'The p-value', 'The name of the software'];
        const w = d.some(wrong, 2);
        return { kind: 'multi', stem: 'An estimand says exactly which effect a trial wants to estimate.', ask: 'What belongs to its description?', options: [...right, ...w], answer: right, solution: ['These are the five attributes of ICH E9(R1). PICO leaves two of them open: what happens when patients stop or switch, and in which number the effect is expressed (Kahan and colleagues, 2024).'] };
      },
    },
    {
      id: 'interaction', depth: 'advanced', make: (d) => {
        const n = d.step(200, 800, 50);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'patients', stem: `A trial with ${n} patients has 80% power for its main effect. The new question is whether the effect differs between women and men, and the difference to be found is as large as the main effect itself. This needs four times as many.`, ask: 'How many patients are needed?', answer: 4 * n, given: { n },
          slips: [{ value: 2 * n, say: 'Twice would be enough for an estimate in each sex. The difference between two effects is less precise still.' }],
          solution: [`4 × ${n} = ${count(4 * n)} (Brookes and colleagues, 2004). "Does it work better in some?" is a question of its own, and rarely one for a thesis.`],
        };
      },
    },
    {
      id: 'no-unexposed', depth: 'advanced', make: (d) => {
        const w = d.pick(['dust in the air', 'fluoride in drinking water', 'salt in the food']);
        const O = ['People with a lower level of it', 'People of another country', 'People without the disease', 'No comparator: the question cannot be asked'];
        return { kind: 'choice', stem: `The exposure is ${w}. Nobody in the district is free of it.`, ask: 'What is the C in the PECO question?', options: O, answer: O[0], solution: ['Compare levels: the highest quarter with the lowest, or for each step up. Where a limit has been set, compare those above with those below it (Morgan and colleagues, 2018).'] };
      },
    },
    {
      id: 'scoping', depth: 'advanced', make: (d) => {
        const O = ['A scoping review', 'A systematic review with meta-analysis', 'A randomised trial', 'A cohort study'];
        const w = d.pick(['the use of drones for the delivery of vaccines', 'artificial intelligence in medical education in India', 'traditional healers in care for mental illness']);
        return { kind: 'choice', stem: `"What has been written about ${w}, by whom, and with which methods?"`, ask: 'Which study answers this question?', options: O, answer: O[0], solution: ['It maps a field, and does not ask whether something works. A systematic review needs a narrow question of its own.'] };
      },
    },
    {
      id: 'cited-before', depth: 'advanced', make: (d) => {
        const k = d.int(9, 15);
        const O = ['Readers will think that the question is newer than it is, and patients may be enrolled for nothing', 'The reference list will be too long', 'Nothing: two references are enough', 'The p-value has to be corrected'];
        return { kind: 'choice', stem: `${k} trials have asked the same question. The report of the next one cites two of them.`, ask: 'Why does this matter?', options: O, answer: O[0], solution: ['In 1,523 trials fewer than a quarter of the earlier trials were cited, with a median of two, however many there were (Robinson and Goodman, 2011).'] };
      },
    },
  ],
};

export default QUESTION;
