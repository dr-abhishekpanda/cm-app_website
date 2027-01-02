/* Practice bank: qualitative and mixed methods. The studies are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { fixed } from '../../engine/format.js';

const METHODS = ['In-depth interviews', 'Focus group discussions', 'Observation'];
const TRUST = ['Credibility', 'Transferability', 'Dependability and confirmability'];
const TRADITION = ['Phenomenology', 'Grounded theory', 'Ethnography', 'Case study'];
const MIXED = ['Explanatory sequential: numbers first, then words to explain them', 'Exploratory sequential: words first, then numbers built on them', 'Convergent: both at the same time, brought together at the end'];

export const QUALITATIVE = {
  id: 'qualitative', stage: 'design', version: 1, title: 'Qualitative and Mixed Methods',
  lede: 'Asking why and how, choosing people who can tell, moving from talk to themes, and joining words with numbers.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'which-question', depth: 'basic', make: (d) => {
        const right = d.pick(['Why do some families stay at home for the birth, although the hospital is near?', 'How do patients with tuberculosis manage their tablets when they go away for work?', 'What does it mean to a young woman to be told that she has sickle cell disease?']);
        const O = [right, 'What share of families have a toilet?', 'Does a text message raise attendance at the clinic?', 'Is a low income linked with low birth weight?'];
        return { kind: 'choice', stem: 'Four research questions lie on the table.', ask: 'Which of them calls for a qualitative study?', options: O, answer: O[0], solution: ['"Why", "how" and "what does it mean" ask for the range and the reasons, in people\'s own words. "What share", "does it raise" and "is it linked" ask for numbers.'] };
      },
    },
    {
      id: 'method', depth: 'basic', make: (d) => {
        const k = d.int(0, 2), O = METHODS;
        const S = [d.pick(['Women living with HIV are to speak about how their families treat them.', 'Young men are to tell why they stopped their treatment for depression.']), d.pick(['What do the people of a village think is proper when a guest coughs? How do they argue about it among themselves?', 'How do mothers talk with each other about a new vaccine?']), d.pick(['Nurses say that they wash their hands before every patient. What really happens at the bedside, and what gets in the way?', 'How does a busy vaccination session run, from the queue to the injection?'])][k];
        return { kind: 'choice', keep: true, stem: S, ask: 'Which method fits best?', options: O, answer: O[k], solution: [['A painful or private matter needs a quiet talk with one person.', 'The talk among people shows shared views and where they differ. A group is not the place for secrets.', 'People cannot report what they do not notice, or would rather not say. Go and look.'][k]] };
      },
    },
    {
      id: 'open', depth: 'basic', make: (d) => {
        const [r, w] = d.pick([
          ['Tell me about the last time your child had a fever.', ['Do you take your child to the health centre for a fever?', 'Why do you not trust the health centre?', 'How many times has your child had a fever this year?']],
          ['What was the day like on which you were told that you have diabetes?', ['Were you sad when you heard that you have diabetes?', 'Did the doctor explain the diet to you?', 'You surely take your tablets every day?']],
        ]);
        return { kind: 'choice', stem: 'You write the guide for an in-depth interview.', ask: 'Which question will bring the richest answer?', options: [r, ...w], answer: r, solution: ['Ask for a story, about something that really happened. Questions that can be answered with yes, no or a number end the talk, and leading ones tell the person what you expect.'] };
      },
    },
    {
      id: 'leading', depth: 'basic', make: (d) => {
        const r = d.pick(['Don\'t you think that the new building is much cleaner?', 'How much did the kind nurses help you?', 'Everybody here is glad about the new toilets, aren\'t they?']);
        const O = [r, 'What happened after you reached the hospital?', 'Who decided where the child would be born?', 'Can you tell me more about that?'];
        return { kind: 'choice', stem: 'Read these four questions from an interview guide.', ask: 'Which one leads the person to an answer?', options: O, answer: O[0], solution: ['It carries its own answer. Most people are polite, and will agree.'] };
      },
    },
    {
      id: 'whom', depth: 'basic', make: (d) => {
        const O = ['Mothers who differ in age, distance and number of children, chosen for what they can tell', 'A random sample of 384 mothers', 'The first 20 mothers in the queue', 'Mothers whom the ANM recommends because they always come'];
        const w = d.pick(['why mothers register late for antenatal care', 'why immunisation is broken off half-way']);
        return { kind: 'choice', stem: `An interview study wants to find out ${w}.`, ask: 'Who should be interviewed?', options: O, answer: O[0], solution: ['This is purposive sampling with maximum variation. The aim is the range of reasons, and not their shares, so chance is not needed. Those who always come cannot tell why others do not.'] };
      },
    },
    {
      id: 'group', depth: 'basic', make: (d) => {
        const [a, b] = d.pick([['young mothers', 'their mothers-in-law'], ['ASHAs', 'the medical officer to whom they report'], ['patients', 'the staff who treat them']]);
        const O = [`In front of ${b}, ${a} may not say what they think`, 'Eight people are too many for a discussion', 'All members of a group must be of the same age', 'Nothing: different people make a lively talk'];
        return { kind: 'choice', stem: `A focus group of eight is planned with four ${a} and ${b === 'the medical officer to whom they report' ? 'the medical officer to whom they report, among others' : `four of ${b}`}.`, ask: 'What is the problem?', options: O, answer: O[0], solution: ['People speak freely among equals. Hold separate groups, and compare what they say.'] };
      },
    },
    {
      id: 'probe', depth: 'basic', make: (d) => {
        const [s, r, w] = d.pick([
          ['"I was afraid of the hospital," says a mother, and falls silent.', 'What was it that made you afraid?', ['Were you afraid of an operation?', 'How far is the hospital from your house?', 'There is no need to be afraid of a hospital.']],
          ['"The tablets did not agree with me," says a patient with tuberculosis.', 'What did you notice when you took them?', ['Did you feel sick?', 'How many doses did you miss?', 'The tablets are safe if you take them with food.']],
        ]);
        return { kind: 'choice', stem: s, ask: 'What do you say next?', options: [r, ...w], answer: r, solution: ['Pick up the person\'s own word and ask for more, or simply wait. Offering a reason puts it into the answer, changing the subject loses it, and teaching ends the interview.'] };
      },
    },
    {
      id: 'percent', depth: 'basic', make: (d) => {
        const n = d.pick([10, 15, 20]);
        const O = ['They were not chosen to stand for a population, so the percentage says nothing', 'It should say "informants" and not "participants"', 'Percentages may be used only for patients', 'It should have been tested with a chi-square test'];
        return { kind: 'choice', stem: `A report of ${n} interviews says: "60% of the participants blamed the distance."`, ask: 'What is wrong with this sentence?', options: O, answer: O[0], solution: ['Write who said it, how, and who saw it differently. If words such as "most" or "a few" are used, say what they mean.'] };
      },
    },
    {
      id: 'hours', depth: 'basic', make: (d) => {
        const n = d.int(10, 20), m = d.pick([30, 40, 45, 60]), f = d.pick([4, 5, 6]);
        return {
          kind: 'number', dp: 0, unit: 'hours', tol: 0.6, stem: `${n} interviews of about ${m} minutes each are recorded. One hour of recording takes ${f} hours to write down.`, ask: 'How many hours does the transcription take?', answer: (n * m * f) / 60, given: { n, m, f },
          slips: [{ value: (n * m) / 60, say: 'Those are the hours of recording. Each of them takes several hours of typing.' }, { value: n * f, say: 'The interviews do not last an hour each. Turn the minutes into hours.' }],
          solution: [`${n} × ${m} ÷ 60 = ${fixed((n * m) / 60, 1)} hours of recording, × ${f} = ${fixed((n * m * f) / 60, 0)} hours. Translation comes on top. Plan for it in the budget and the timetable.`],
        };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'heard', depth: 'intermediate', make: (d) => {
        const p = d.pick([10, 15, 20, 25, 30]), n = d.int(6, 16), out = 100 * (1 - (1 - p / 100) ** n);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.8, stem: `${p}% of the women in an area hold a certain view, and say so when they are interviewed. You interview ${n} of them, picked without knowing their views.`, ask: 'What is the chance of hearing this view at least once?', answer: out, given: { p, n },
          slips: [{ value: Math.min(100, p * n), say: 'Chances do not simply add up. Work out the chance that nobody says it, and take it from 1.' }, { value: 100 - out, say: 'That is the chance of never hearing it.' }],
          solution: [`1 − ${fixed(1 - p / 100, 2)} to the power ${n} = ${fixed(out, 0)}%. Common views turn up early. Rare ones need a purposeful search.`],
        };
      },
    },
    {
      id: 'theme', depth: 'intermediate', make: (d) => {
        const O = ['Reaching free care costs the family more than it can spare', 'Distance', 'What the mothers said about travel', 'Transport, cost, work and children'];
        const c = d.shuffle(['"no bus after noon"', '"lost a day\'s wage"', '"nobody to watch the small ones"', '"the auto takes 300 rupees"']);
        return { kind: 'choice', stem: `From interviews with mothers come these codes: ${c.join(', ')}.`, ask: 'Which of these is a theme?', options: O, answer: O[0], solution: ['A theme says something: a sentence with a point, which holds the codes together. A heading such as "distance" only says where the talk went (Braun and Clarke, 2006).'] };
      },
    },
    {
      id: 'saturation', depth: 'intermediate', make: (d) => {
        const n = d.int(12, 16);
        const O = ['The last interviews brought hardly anything new to the themes', 'All interviews that were planned have been held', 'Every participant has said the same', 'The recordings have been typed'];
        return { kind: 'choice', stem: `After ${n} interviews a team writes: "Saturation was reached."`, ask: 'What should this mean?', options: O, answer: O[0], solution: ['And the paper should show it: how many new codes came from the last interviews. Saying the word is not enough. Studies of this kind found it after 9 to 17 interviews, or 4 to 8 focus groups, in fairly similar groups (Hennink and Kaiser, 2022).'] };
      },
    },
    {
      id: 'new-information', depth: 'intermediate', make: (d) => {
        const b = d.int(24, 42), x = d.int(1, 4);
        return {
          kind: 'number', dp: 1, unit: '%', stem: `The first six interviews gave ${b} different themes. The next two added ${x} new ${x === 1 ? 'one' : 'ones'}.`, ask: 'How large is the share of new information, new themes ÷ themes of the base (Guest and colleagues, 2020)?', answer: (100 * x) / b, given: { b, x },
          slips: [{ value: (100 * x) / (b + x), say: 'The method divides by the themes of the base, not by all.' }],
          solution: [`${x} ÷ ${b} × 100 = ${fixed((100 * x) / b, 1)}%. ${x / b <= 0.05 ? 'This is within the 5% that many teams accept, if they fixed it beforehand.' : 'Above 5%: go on, and look at the next two.'}`],
        };
      },
    },
    {
      id: 'trust', depth: 'intermediate', make: (d) => {
        const k = d.int(0, 2);
        const S = [d.pick(['The findings are shown to some of the participants, who say whether they recognise themselves in them.', 'The team compares what it heard in interviews with what it saw at the clinic.']), 'The paper describes the village, the clinic and the people so closely that readers can judge whether it is like their own place.', 'The team keeps notes of every decision about codes and themes, so that somebody else could follow the path.'][k];
        return { kind: 'choice', keep: true, stem: S, ask: 'What does this serve?', options: TRUST, answer: TRUST[k], solution: [['Do the findings fit what people meant?', 'Could the findings hold elsewhere? The reader decides, and needs a rich description.', 'An audit trail shows that the findings come from the data, and not from the wishes of the team.'][k], 'The four names come from Lincoln and Guba; Korstjens and Moser (2018) explain them.'] };
      },
    },
    {
      id: 'formula', depth: 'intermediate', make: (d) => {
        const n = d.pick([384, 385]);
        const O = ['That formula estimates a share; this study looks for the range of views', 'Yes, the committee is right', 'The formula applies, with a design effect', 'Interviews need no plan for their number'];
        return { kind: 'choice', stem: `An ethics committee asks why an interview study plans 15 participants and not ${n}, "as the formula says".`, ask: 'What is the answer?', options: O, answer: O[0], solution: ['Explain the number in another way: by saturation in earlier studies, or by information power, that is, a narrow aim, participants who know the matter, and good talks need fewer people (Malterud and colleagues, 2016).'] };
      },
    },
    {
      id: 'who-asks', depth: 'intermediate', make: (d) => {
        const O = ['Patients may say what pleases the one who treats them', 'A doctor knows too little about the topic', 'Interviews may be held only by women', 'A doctor cannot use a recorder'];
        const w = d.pick(['the health centre', 'the clinic', 'the ward']);
        return { kind: 'choice', stem: `The doctor of ${w} interviews her own patients about the quality of care there.`, ask: 'What is the concern?', options: O, answer: O[0], solution: ['Who asks shapes what is said. Let somebody else hold the interviews, in another place, and write in the paper who the interviewers were and how they stood to the participants.'] };
      },
    },
    {
      id: 'language', depth: 'intermediate', make: (d) => {
        const l = d.pick(['Sadri', 'Sambalpuri', 'Ho', 'Odia']);
        const O = ['A second person checks the translation against the recording, and key words stay in the original', 'The interviewer translates from memory in the evening', 'Only participants who speak English are taken', 'The recordings are summarised in a few lines'];
        return { kind: 'choice', stem: `Interviews are held in ${l}, and the analysis will be in English.`, ask: 'How should the words be protected?', options: O, answer: O[0], solution: ['Meaning gets lost on the way. Some words have no English twin; keep them, and explain them once. Say in the paper who translated and who checked.'] };
      },
    },
    {
      id: 'quote', depth: 'intermediate', make: (d) => {
        const age = d.int(21, 29), km = d.int(8, 19);
        const O = [`"I counted the money twice, and stayed at home." (Mother, ${age} years, ${km} km from the hospital)`, '"Yes." (Participant)', `"…distance…" (Sunita M., ${age}, from the third house behind the school)`, 'Several mothers said that money was a problem.'];
        return { kind: 'choice', stem: 'A paper needs a quotation for the theme "Reaching free care costs the family more than it can spare".', ask: 'Which one is best?', options: O, answer: O[0], solution: ['It shows the theme in a person\'s own words, tells who speaks, and does not give her away. Take quotations from many participants, and not from the two who spoke best.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'tradition', depth: 'advanced', make: (d) => {
        const k = d.int(0, 3);
        const S = ['What is it like to live with the pain of sickle cell disease from childhood?', 'How do families come to decide, step by step, whether to take a sick newborn to hospital? The team wants to build an explanation from the data.', 'How does a tribal community look after its newborns? The researcher lives in the village for a year.', 'Why did the malaria programme of one block succeed? Interviews, records and minutes of meetings are studied together.'][k];
        return { kind: 'choice', keep: true, stem: S, ask: 'Which approach fits?', options: TRADITION, answer: TRADITION[k], solution: [['The essence of an experience, told by those who have had it.', 'A theory of a process, built from the data; sampling and analysis go on together.', 'A culture, seen from the inside, over a long time.', 'One case, in depth, from several sources.'][k]] };
      },
    },
    {
      id: 'mixed', depth: 'advanced', make: (d) => {
        const k = d.int(0, 2);
        const S = ['A survey finds that men with hypertension take their tablets less often than women. Interviews with men are then held to find out why.', 'Interviews show what mothers fear about a vaccine. Their words become the items of a questionnaire for 800 mothers.', 'In the same month patients fill in a questionnaire on waiting times, and others are interviewed about waiting. The two results are then laid side by side.'][k];
        return { kind: 'choice', keep: true, stem: S, ask: 'Which mixed methods design is this?', options: MIXED, answer: MIXED[k], solution: ['Ask which part comes first, and what it is for. Say also where the two are joined: a study with two parts that never meet is not yet a mixed one (Fetters and colleagues, 2013).'] };
      },
    },
    {
      id: 'two-coders', depth: 'advanced', make: (d) => {
        const k = d.pick(['0.78', '0.82', '0.85']);
        const O = ['Agreement belongs to coding with a fixed codebook; in the reflexive way the researcher\'s reading is the tool', 'The kappa is too low for a qualitative study', 'Three coders are required', 'Kappa can be used only for interviews in English'];
        return { kind: 'choice', stem: `A paper reports "reflexive thematic analysis (Braun and Clarke)" and, two lines later, a kappa of ${k} between two coders.`, ask: 'What does not fit?', options: O, answer: O[0], solution: ['Both ways of coding are sound, and they rest on different ideas. With a codebook, two coders should find the same. In reflexive analysis a second person is there to question and enrich the reading (Braun and Clarke, 2021). Choose one, and report it consistently.'] };
      },
    },
    {
      id: 'how-many', depth: 'advanced', make: (d) => {
        const p = d.pick([10, 15, 20, 25, 30]), out = Math.ceil(Math.log(0.05) / Math.log(1 - p / 100) - 1e-9);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'interviews', stem: `A view is held by ${p}% of a group.`, ask: 'How many interviews, with people picked at random, give a chance of at least 95% to hear it once? Use ln 0.05 ÷ ln(1 − p).', answer: out, given: { p },
          slips: [{ value: Math.floor(Math.log(0.05) / Math.log(1 - p / 100)), say: 'Round up: one interview less does not reach 95%.' }, { value: Math.ceil(100 / p), say: `With ${Math.ceil(100 / p)} interviews one would expect to hear it once on average, and would often miss it.` }],
          solution: [`ln 0.05 ÷ ln ${fixed(1 - p / 100, 2)} = ${fixed(Math.log(0.05) / Math.log(1 - p / 100), 1)}, so ${out}. Participants are chosen on purpose and not at random, so this is a guide only.`],
        };
      },
    },
    {
      id: 'against', depth: 'advanced', make: (d) => {
        const n = d.pick([14, 16, 18]);
        const O = ['Report them, and ask what makes them different', 'Leave them out, as they are exceptions', `Drop the theme, because it does not hold for all ${n}`, 'Interview two more people who agree with the theme'];
        return { kind: 'choice', stem: `Two of ${n} interviews contradict the main theme.`, ask: 'What should be done with them?', options: O, answer: O[0], solution: ['Such negative cases are the best test of a theme. Often they show its limits: it holds for those who live far away, say, and not for the others.'] };
      },
    },
    {
      id: 'clash', depth: 'advanced', make: (d) => {
        const p = d.int(88, 95);
        const O = ['Report both, and look for the reason, such as politeness in the survey', 'Trust the survey, because it has more people', 'Trust the interviews, because they go deeper', 'Leave out the part that does not fit'];
        return { kind: 'choice', stem: `In a survey ${p}% of the patients are "satisfied" with a clinic. In interviews with others, one complaint follows the next.`, ask: 'What should a mixed methods study do with this?', options: O, answer: O[0], solution: ['Such a clash is a finding. Perhaps the staff handed out the forms, or "satisfied" meant "one cannot expect more". Lay both results side by side in a joint display, and say what they mean together.'] };
      },
    },
    {
      id: 'information-power', depth: 'advanced', make: (d) => {
        const O = ['How mothers of babies under 1,500 g learn kangaroo care in one unit, in long talks', 'What people of a state think about health', 'How patients, doctors and managers of ten hospitals see quality', 'What young people expect of life, in short talks at a bus stop'];
        return { kind: 'choice', stem: `Four interview studies are planned. One has room for ${d.pick([7, 8, 9])} participants only.`, ask: 'Which can do with the fewest?', options: O, answer: O[0], solution: ['Information power is high when the aim is narrow, the participants know the matter from within, a theory helps, the talks are rich, and a few accounts are studied in depth (Malterud and colleagues, 2016).'] };
      },
    },
    {
      id: 'elsewhere', depth: 'advanced', make: (d) => {
        const O = ['Readers judge it from a close description of the place and the people', 'By statistics: the confidence interval tells it', 'Never: each finding holds for its participants alone', 'Always, if saturation was reached'];
        const w = d.pick(['a mining town', 'two tribal villages', 'an urban slum']);
        return { kind: 'choice', stem: `An interview study was held in ${w}.`, ask: 'How can one know whether the findings hold elsewhere?', options: O, answer: O[0], solution: ['This is transferability. The researcher supplies the detail, and the reader compares. What travels best is often the explanation, and not the single story.'] };
      },
    },
  ],
};

export default QUALITATIVE;
