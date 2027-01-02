/* Practice bank: questionnaires. Items and answers are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { cviItem, cvr } from '../../engine/questionnaire.js';
import { fixed, count } from '../../engine/format.js';

const FAULT = ['Two questions in one', 'It leads to an answer', 'It is vague', 'Hard words', 'Two negatives'];
const FAULTS = [
  [0, 'Are the staff of the health centre friendly and competent?', 'Friendly is one thing, and competent another. Somebody who finds them friendly only cannot answer.'],
  [0, 'Do you wash your hands before eating and after using the toilet?', 'These are two habits. Ask for each.'],
  [1, 'Don\'t you think that every mother should breastfeed her child?', 'Who would dare to say no?'],
  [1, 'How much has the excellent new programme helped you?', 'The answer has been put into the question.'],
  [2, 'Do you often have headaches?', 'For one person "often" is every day, for another twice a year.'],
  [2, 'Did you eat vegetables regularly in recent times?', 'How often is "regularly", and when is "recent"?'],
  [3, 'Have you experienced any dyspnoea on exertion in the last month?', 'Ask whether they get out of breath when they climb a hill.'],
  [3, 'Are you aware of the aetiology of this condition?', 'Ask what they think it comes from.'],
  [4, 'Do you not agree that children should not be given cough syrup?', 'What does a "yes" mean here?'],
  [4, 'Is it untrue that you never miss a dose?', 'What does a "no" mean here?'],
];
const QUALITY = ['Valid, but not reliable', 'Reliable, but not valid', 'Both', 'Neither'];

export const QUESTIONNAIRE = {
  id: 'questionnaire', stage: 'prepare', version: 1, title: 'Questionnaires That Work',
  lede: 'Wording, answers, order and recall; translation, experts and pilots; what a score is worth.',
  items: [
    /* ------------------------------------------------------------ basic */
    { id: 'fault', depth: 'basic', make: (d) => { const [k, q, why] = d.pick(FAULTS); return { kind: 'choice', keep: true, stem: `"${q}"`, ask: 'What is the main fault of this question?', options: FAULT, answer: FAULT[k], solution: [why] }; } },
    {
      id: 'better', depth: 'basic', make: (d) => {
        const [bad, O] = d.pick([
          ['Do you take your tablets regularly?', ['On how many of the last seven days did you take your tablets?', 'Do you always take your tablets, as the doctor told you?', 'Are you a good patient?', 'How regularly do you take your tablets and eat well?']],
          ['Do you drink?', ['On how many of the last 30 days did you have a drink that contains alcohol?', 'Do you drink much?', 'You do not drink, do you?', 'Is your alcohol consumption excessive?']],
          ['Are you satisfied with the hospital?', ['How long did you wait before a doctor saw you?', 'Are you happy with the doctors and the nurses?', 'Is our hospital not the best in the district?', 'Is the quality of care adequate?']],
        ]);
        return { kind: 'choice', stem: `A first draft asks: "${bad}"`, ask: 'Which version gives the most useful answer?', options: O, answer: O[0], solution: ['It asks for something that happened, within a stated time, and the answer is a number. Two people who did the same will give the same answer.'] };
      },
    },
    {
      id: 'overlap', depth: 'basic', make: (d) => {
        const [bad, good, x] = d.pick([['20 to 30, 30 to 40, 40 to 50', '20 to 29, 30 to 39, 40 to 49, 50 and over', '30'], ['1 to 5 km, 5 to 10 km', 'Under 5 km, 5 to under 10 km, 10 km and more', '5 km'], ['0 to 2 children, 2 to 4 children', '0 or 1, 2 or 3, 4 and more', '2 children']]);
        const O = [`They overlap at ${x}, and do not cover everybody`, 'There are too few of them', 'They should be in words', 'Nothing is wrong'];
        return { kind: 'choice', stem: `The boxes to tick are: ${bad}.`, ask: 'What is wrong with these answers?', options: O, answer: O[0], solution: [`Each person should find exactly one box. Better: ${good}. Better still: ask for the number.`] };
      },
    },
    {
      id: 'missing-option', depth: 'basic', make: (d) => {
        const [q, xs, gap] = d.pick([['Where was your last child born?', 'District hospital, community health centre, private hospital', 'At home, on the way'], ['What do you cook with?', 'Gas, electricity, kerosene', 'Wood, coal, cow dung'], ['Why did you not come for the second dose?', 'Distance, work, illness', 'Nobody told me, I had a reaction to the first']]);
        const O = [`There is no box for some people, such as: ${gap[0].toLowerCase()}${gap.slice(1)}`, 'There are too many answers', 'The answers are not in alphabetical order', 'The question should be answered with yes or no'];
        return { kind: 'choice', stem: `"${q}" The answers: ${xs}.`, ask: 'What is the main problem?', options: O, answer: O[0], solution: ['Whoever finds no box ticks a wrong one or none. Ask the question openly in the pilot, and make the boxes from what people say. Keep one for "other: ____".'] };
      },
    },
    {
      id: 'order', depth: 'basic', make: (d) => {
        const w = d.pick(['income', 'the use of condoms', 'violence at home']);
        const O = ['Towards the end, when trust has grown', 'First of all, while people are fresh', 'On the cover page, before the consent', 'In the middle of the questions on diet'];
        return { kind: 'choice', stem: `One question is about ${w}.`, ask: 'Where does it belong?', options: O, answer: O[0], solution: ['Begin with easy questions that fit what you said about the study. If somebody breaks off at a difficult one, the rest has already been answered.'] };
      },
    },
    {
      id: 'existing', depth: 'basic', make: (d) => {
        const w = d.pick(['depression', 'quality of life', 'dependence on nicotine']);
        const O = ['Look for an instrument that has been validated, if possible in the same language', 'Write twenty questions of your own', 'Ask one question: yes or no', 'Translate a few items of several instruments, and mix them'];
        return { kind: 'choice', stem: `You want to measure ${w} in a survey.`, ask: 'What is the first step?', options: O, answer: O[0], solution: ['Others have spent years on it, and your results can be compared with theirs. Look up who holds the rights, and ask for permission. Do not change items without testing it again.'] };
      },
    },
    {
      id: 'hours', depth: 'basic', make: (d) => {
        const q = d.step(30, 80, 5), s = d.pick([15, 20, 30]), n = d.step(150, 500, 50);
        return {
          kind: 'number', dp: 0, tol: 0.6, unit: 'hours', stem: `A questionnaire has ${q} questions, and each takes about ${s} seconds. ${n} people are to be interviewed.`, ask: 'How many hours of interviewing is this, without the way from house to house?', answer: (q * s * n) / 3600, given: { q, s, n },
          slips: [{ value: (q * s) / 60, say: 'Those are the minutes of one interview.' }, { value: (q * s * n) / 60, say: 'Those are minutes. Divide by 60 once more.' }],
          solution: [`${q} × ${s} = ${count(q * s)} seconds, or ${fixed((q * s) / 60, 0)} minutes each.`, `× ${n} ÷ 3,600 = ${fixed((q * s * n) / 3600, 0)} hours. Which ten questions could go?`],
        };
      },
    },
    {
      id: 'pilot-whom', depth: 'basic', make: (d) => {
        const O = ['With people like those of the study, who will not be in it', 'With other doctors of the department', 'With the first 30 participants, and their answers are kept', 'It is not needed if an expert has read it'];
        return { kind: 'choice', stem: `A questionnaire for ${d.pick(['mothers in tribal villages', 'men who work in the mines', 'patients on dialysis'])} is ready.`, ask: 'With whom should it be tried out?', options: O, answer: O[0], solution: ['Experts see what is missing. Only people like the participants show what is not understood. Ask them afterwards what they thought each question meant.'] };
      },
    },
    {
      id: 'reading', depth: 'basic', make: (d) => {
        const O = ['An interviewer reads the questions aloud, and ticks the answers', 'People fill it in by themselves at home', 'A link is sent by e-mail', 'Only those who can read are included'];
        return { kind: 'choice', stem: `In the villages of a study ${d.pick([40, 45, 55])}% of the adults cannot read.`, ask: 'How should the questions be asked?', options: O, answer: O[0], solution: ['Otherwise nearly half of the people would be left out, and often they are the ones who need care most. Train the interviewers to read each question as it stands, without explaining it in their own way.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'icvi', depth: 'intermediate', make: (d) => {
        const N = d.int(6, 10), A = d.int(Math.ceil(N / 2), N - 1), v = cviItem(A, N);
        return {
          kind: 'number', dp: 2, stem: `${N} experts rate how relevant an item is, from 1 (not at all) to 4 (highly). ${A} of them give a 3 or a 4.`, ask: 'What is the content validity index of this item (I-CVI)?', answer: A / N, given: { N, A },
          slips: [{ value: (N - A) / N, say: 'That is the share of experts who did not find it relevant.' }],
          solution: [`${A} ÷ ${N} = ${fixed(A / N, 2)}. ${v.keep ? 'At 0.78 or more the item may stay' : 'Below 0.78: change it or drop it'} (Polit and colleagues, 2007).`],
        };
      },
    },
    {
      id: 'cvr', depth: 'intermediate', make: (d) => {
        const N = d.pick([8, 10, 12, 14]), ne = d.int(N / 2, N - 1);
        return {
          kind: 'number', dp: 2, stem: `${ne} of ${N} experts call an item "essential".`, ask: 'What is Lawshe\'s content validity ratio, (essential − half of the experts) ÷ half of the experts?', answer: cvr(ne, N), given: { ne, N },
          slips: [{ value: ne / N, say: 'That is the share who call it essential. Lawshe sets half of the experts to zero.' }],
          solution: [`(${ne} − ${N / 2}) ÷ ${N / 2} = ${fixed(cvr(ne, N), 2)}. Zero means that just half of them want it, and 1 that all do.`],
        };
      },
    },
    {
      id: 'translate', depth: 'intermediate', make: (d) => {
        const O = ['Two people translate, the versions are merged, two others translate back, a committee compares, people like the participants try it', 'One person translates, and the study begins', 'A computer translates, and a doctor corrects the spelling', 'Interviewers translate on the spot, each in his own way'];
        const l = d.pick(['Odia', 'Santali', 'Hindi']);
        return { kind: 'choice', stem: `An English scale is to be used in ${l}.`, ask: 'Which way is right?', options: O, answer: O[0], solution: ['Back translation shows where the meaning got lost: "feeling blue" came back as a colour. The steps are those of Beaton and colleagues (2000). Ask who holds the rights before you begin.'] };
      },
    },
    {
      id: 'reverse', depth: 'intermediate', make: (d) => {
        const a = d.int(1, 5), b = d.int(1, 5), c = d.int(1, 5);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'points', stem: `Three items are answered from 1 (never) to 5 (always): "I feel calm": ${a}. "I sleep well": ${b}. "I am worried": ${c}. A high score should mean that the person is well.`, ask: 'What is the total, after the item that runs the other way has been turned round?', answer: a + b + (6 - c), given: { a, b, c },
          slips: [{ value: a + b + c, say: '"I am worried" points the other way. Take 6 minus the answer.' }, { value: a + b - c, say: 'Do not subtract it. Turn it round: 1 becomes 5, 2 becomes 4, and so on.' }],
          solution: [`"I am worried" becomes 6 − ${c} = ${6 - c}.`, `${a} + ${b} + ${6 - c} = ${a + b + 6 - c}. A forgotten reversal ruins the scale, and alpha falls: a low alpha is often just that.`],
        };
      },
    },
    {
      id: 'prorate', depth: 'intermediate', make: (d) => {
        const k = d.pick([10, 12, 14]), miss = d.int(1, 2), got = d.int(k * 1.4 | 0, k * 2.6 | 0);
        return {
          kind: 'number', dp: 1, unit: 'points', stem: `A scale of ${k} items has a rule: if at most two are missing, the mean of the others stands in for them. A woman leaves out ${miss === 1 ? 'one item' : 'two items'}. The others add up to ${got}.`, ask: 'What is her total score?', answer: (got / (k - miss)) * k, given: { k, miss, got },
          slips: [{ value: got, say: 'That counts the missing answers as zero.' }, { value: got / (k - miss), say: 'That is the mean of one item. Multiply by the number of items.' }],
          solution: [`${got} ÷ ${k - miss} = ${fixed(got / (k - miss), 2)} for each item, × ${k} = ${fixed((got / (k - miss)) * k, 1)}.`, 'Use the rule in the manual of the scale, and say how many scores were completed in this way.'],
        };
      },
    },
    {
      id: 'recall', depth: 'intermediate', make: (d) => {
        const [k, q] = d.pick([[0, 'What did your child eat?'], [1, 'Has your child had diarrhoea?'], [2, 'Were you admitted to a hospital?']]);
        const O = ['The last 24 hours', 'The last two weeks', 'The last twelve months'];
        return { kind: 'choice', keep: true, stem: `"${q}"`, ask: 'Which period should the question cover?', options: O, answer: O[k], solution: [['Meals are forgotten within days.', 'Illness of a child is remembered for about two weeks. National surveys such as the NFHS ask for this period.', 'An admission is rare and is not easily forgotten. A short period would catch hardly any.'][k], 'The rule: short for what is common and dull, long for what is rare and hard.'] };
      },
    },
    {
      id: 'agree-scale', depth: 'intermediate', make: (d) => {
        const O = ['How confident are you that you can use the inhaler? Not at all, slightly, fairly, very, completely', 'I am confident in using the inhaler. Agree or disagree', 'Confidence with the inhaler: good or bad', 'You are confident with the inhaler. Strongly agree, agree, neutral, disagree, strongly disagree, do not know, other'];
        return { kind: 'choice', stem: `You want to know how sure ${d.pick(['patients', 'parents'])} feel about an inhaler.`, ask: 'Which item is best?', options: O, answer: O[0], solution: ['The answers name the thing that you want to measure. Many people agree with whatever they are told, so statements to agree with give answers that are too friendly (Artino and colleagues, 2014).'] };
      },
    },
    {
      id: 'target', depth: 'intermediate', make: (d) => {
        const [k, stem, why] = d.pick([
          [1, 'A weighing scale shows 3 kg too much, every time, to the last gram.', 'It repeats itself, and is wrong.'],
          [1, 'A questionnaire on "depression" gives nearly the same score after two weeks. Most of its items are about tiredness from hard work.', 'It measures something steadily, but not what its name says.'],
          [0, 'A home-made blood pressure cuff is right on average, but jumps by 15 mmHg from one reading to the next.', 'On average it hits the mark. A single reading cannot be trusted.'],
          [2, 'A new scale agrees with the interview of a psychiatrist, and gives the same result a week later.', 'It hits the mark, and does so again.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'What can be said of this instrument?', options: QUALITY, answer: QUALITY[k], solution: [why] };
      },
    },
    {
      id: 'cognitive', depth: 'intermediate', make: (d) => {
        const O = ['Ask what the question meant to her, and how she came to her answer', 'Ask the same question again, a little louder', 'Explain the question until she gives the right answer', 'Tick "do not know"'];
        return { kind: 'choice', stem: `In the pilot a woman is asked: "How is your general health?" She answers: "${d.pick(['I have no illness, only pain in all my joints.', 'You mean the health centre? It is closed on Sundays.'])}"`, ask: 'What should the interviewer do in a pilot?', options: O, answer: O[0], solution: ['This is a cognitive interview. In the pilot you test the question and not the person. Five or ten such talks often improve a questionnaire more than a hundred completed ones.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'difficulty', depth: 'advanced', make: (d) => {
        const n = d.pick([20, 25, 30]), h = d.int(Math.round(0.6 * n), n - 1), l = d.int(3, Math.round(0.5 * n));
        return {
          kind: 'number', dp: 0, tol: 0.6, unit: '%', stem: `A question of a test is looked at in the best ${n} and the weakest ${n} students. ${h} of the best and ${l} of the weakest got it right.`, ask: 'What is its difficulty index: the share of all these students who got it right?', answer: (100 * (h + l)) / (2 * n), given: { n, h, l },
          slips: [{ value: (100 * (h - l)) / n, say: 'That is the discrimination index, in per cent.' }, { value: (100 * (h + l)) / n, say: `There are ${2 * n} students in the two groups.` }],
          solution: [`(${h} + ${l}) ÷ ${2 * n} × 100 = ${fixed((100 * (h + l)) / (2 * n), 0)}%. The higher it is, the easier the question. Between 30% and 70% is usually wanted (Hingorjo and Jaleel, 2012).`],
        };
      },
    },
    {
      id: 'discrimination', depth: 'advanced', make: (d) => {
        const n = d.pick([20, 25, 30]), h = d.int(Math.round(0.5 * n), n - 1), l = d.int(2, h - 1);
        return {
          kind: 'number', dp: 2, stem: `${h} of the best ${n} students and ${l} of the weakest ${n} answer a question correctly.`, ask: 'What is its discrimination index: (best − weakest) ÷ students in one group?', answer: (h - l) / n, given: { n, h, l },
          slips: [{ value: (h - l) / (2 * n), say: 'Divide by the students of one group.' }, { value: (h + l) / (2 * n), say: 'That is the difficulty index.' }],
          solution: [`(${h} − ${l}) ÷ ${n} = ${fixed((h - l) / n, 2)}. ${(h - l) / n >= 0.25 ? 'The question tells good from weak students.' : 'Below 0.25 it hardly tells good from weak students. Read it again: is the key right?'} A negative value means that the best ones were misled.`],
        };
      },
    },
    {
      id: 'coin', depth: 'advanced', make: (d) => {
        const p = d.pick([8, 12, 16, 20, 24, 30]), yes = 50 + p / 2;
        return {
          kind: 'number', dp: 0, tol: 0.6, unit: '%', stem: `Have you ever taken a bribe? Each person tosses a coin that nobody else sees. Heads: say "yes", whatever is true. Tails: answer truthfully. ${fixed(yes, 0)}% say "yes".`, ask: 'What share has taken a bribe?', answer: p, given: { yes },
          slips: [{ value: yes - 50, say: 'Only half of the people, those with tails, answered the question. Divide by one half.' }, { value: yes, say: 'Half of all say "yes" because of the coin.' }],
          solution: [`50% say "yes" because of heads. The other ${fixed(yes - 50, 0)}% come from the half with tails: ${fixed(yes - 50, 0)} ÷ 0.5 = ${p}%.`, 'Nobody can tell from a "yes" what somebody has done. The idea goes back to Warner (1965). It costs precision: the standard error is at least twice as large.'],
        };
      },
    },
    {
      id: 'sensitive', depth: 'advanced', make: (d) => {
        const w = d.pick(['alcohol', 'abortion', 'violence by the husband']);
        const O = ['In private, filled in by the person or listened to through headphones', 'In front of the family, so that they can correct the answers', 'By the village head', 'In a group discussion'];
        return { kind: 'choice', stem: `A survey asks about ${w}.`, ask: 'Which way gives the most honest answers?', options: O, answer: O[0], solution: ['People edit their answers when they feel embarrassed, or fear what others might learn. It depends on the situation more than on the person (Tourangeau and Yan, 2007). For violence there are special rules of safety as well.'] };
      },
    },
    {
      id: 'ceiling', depth: 'advanced', make: (d) => {
        const p = d.int(38, 55);
        const O = ['An improvement cannot show in those who have the best score already', 'The patients are very satisfied', 'The scale is reliable', 'The sample was too large'];
        return { kind: 'choice', stem: `Before the treatment ${p}% of the patients already reach the highest score of a scale.`, ask: 'What is the problem?', options: O, answer: O[0], solution: ['This is a ceiling effect; at the other end it is a floor effect. Choose a scale that is hard enough for your patients, and look at this in the pilot (Terwee and colleagues, 2007).'] };
      },
    },
    {
      id: 'alpha-one', depth: 'advanced', make: (d) => {
        const a = d.pick(['0.95', '0.96', '0.97']), k = d.pick([20, 24, 30]);
        const O = ['That many items ask the same thing in other words', 'That the scale is valid', 'That it has one dimension only', 'That the sample was large enough'];
        return { kind: 'choice', stem: `A scale with ${k} items has an alpha of ${a}.`, ask: 'What should one suspect?', options: O, answer: O[0], solution: ['Alpha grows with the number of items, and with their likeness. It proves neither validity nor a single dimension. Could ten of them do the work?'] };
      },
    },
    {
      id: 'period-length', depth: 'advanced', make: (d) => {
        const O = ['The longer one catches more events, and more of them are forgotten', 'The longer one is better in every way', 'The shorter one is better in every way', 'The length makes no difference'];
        return { kind: 'choice', stem: `Survey A asks for admissions to hospital in the last ${d.pick(['month', 'three months'])}, survey B in the last twelve months.`, ask: 'What has to be weighed?', options: O, answer: O[0], solution: ['For the number of admissions in a population the longer period did better. For comparing people it is riskier, because some groups forget more than others, and the more so the longer the period (Kjellsson and colleagues, 2014).'] };
      },
    },
    {
      id: 'same-score', depth: 'advanced', make: (d) => {
        const w = d.pick(['A scale for depression asks whether people cry often. Men rarely say so, even when they are ill', 'A scale for pain asks about sitting on a chair. Half of the villagers sit on the floor']);
        const O = ['The item works differently in different groups, and the scores cannot be compared as they are', 'Nothing: a validated scale can be used everywhere', 'The scale needs more items', 'The groups have to be of the same size'];
        return { kind: 'choice', stem: `${w}.`, ask: 'What follows?', options: O, answer: O[0], solution: ['A scale is validated for people and a language, not once and for all. Before you compare two groups, ask whether the same score means the same in both.'] };
      },
    },
  ],
};

export default QUESTIONNAIRE;
