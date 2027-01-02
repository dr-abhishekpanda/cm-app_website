/* Practice bank: study designs. The studies are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';

const FOUR = ['Cross-sectional study', 'Case-control study', 'Cohort study', 'Randomised controlled trial'];
const WHY = {
  'Cross-sectional study': 'Exposure and outcome are measured at the same time, in one group of people.',
  'Case-control study': 'It starts from people with and without the disease and looks back at their exposure.',
  'Cohort study': 'It starts from exposure in people who are free of the disease, and follows them to the outcome.',
  'Randomised controlled trial': 'The investigators decide by chance who gets the treatment.',
};
const NAMED = [
  ['A team visits 1,200 households on one round and measures blood pressure and asks about salt.', 0], ['In a school, 600 children are examined for scabies and asked about crowding at home, on the same day.', 0], ['A survey records the BMI of 900 women and whether they own a tube well.', 0],
  ['Mothers of 90 babies with a cleft lip and of 180 healthy babies are asked about medicines taken in early pregnancy.', 1], ['Seventy patients with a snake bite and 210 neighbours without one are asked whether they sleep on the floor.', 1], ['Farmers with and without skin cancer are compared for the years they have worked with arsenic-rich water.', 1],
  ['Two thousand workers of an iron ore mine and two thousand teachers, all with a normal chest radiograph, are examined every year for ten years.', 2], ['Newborns weighing less than 2,000 g and newborns of normal weight are followed to the age of five to compare their growth.', 2], ['Women with and without anaemia at their first antenatal visit are followed until delivery to count preterm births.', 2],
  ['Patients with kala-azar draw a sealed envelope that decides between one drug and another.', 3], ['A computer allots 400 pregnant women to iron by mouth or into a vein, and their haemoglobin is compared after eight weeks.', 3], ['Six hundred children with diarrhoea get zinc or a placebo, by a random list drawn up beforehand.', 3],
];
const MORE = {
  'Nested case-control study': 'Cases and controls both come from one cohort, with samples stored before the disease began.',
  'Crossover trial': 'Each patient gets both treatments, one after the other, in random order.',
  'Cluster randomised trial': 'Whole groups, such as villages or schools, are randomised.',
  'Interrupted time series': 'Many measurements before and after a change show whether the level or the slope shifted.',
  'Before-after study without a control group': 'The same place or people are measured once before and once after, with nothing to compare.',
  'Ecological study': 'The units are places or years, and no single person is studied.',
  'Case-crossover study': 'Each patient is his or her own control: the hours before the event against other hours.',
};
const NAMED_MORE = [
  ['Of 12,000 people whose blood was stored in 2010, 140 developed stomach cancer. Their samples are compared with those of 560 others from the same group.', 'Nested case-control study'],
  ['Thirty patients with migraine take a new drug for one month and the usual drug for another, in random order, with two weeks between.', 'Crossover trial'],
  ['Forty hamlets are drawn by lot to have a trained volunteer or not, and newborn deaths are counted in all.', 'Cluster randomised trial'],
  ['Monthly road deaths of a state are plotted for four years before and three years after a helmet law.', 'Interrupted time series'],
  ['Hand washing on a ward is observed for a week before and a week after a poster is put up.', 'Before-after study without a control group'],
  ['The use of salt per head in 20 states is compared with the deaths from stroke in the same states.', 'Ecological study'],
  ['Each patient with a heart attack is asked what he did in the hour before it, and in the same hour of the day before.', 'Case-crossover study'],
];
const FIT = [
  ['A disease affects 3 in 1,00,000 people. What causes it?', 'Case-control study', 'Even a large cohort would hold hardly any cases. Start from the patients.'],
  ['Few people work with a certain solvent. Which diseases does it bring?', 'Cohort study', 'A rare exposure is best studied by starting from the exposed. A cohort also shows several outcomes at once.'],
  ['How many schoolgirls of a block have anaemia?', 'Cross-sectional study', 'The question asks for a prevalence at one time.'],
  ['Does a new drug for malaria cure more patients than the old one?', 'Randomised controlled trial', 'Only chance allocation makes the two groups alike in everything else.'],
  ['Six patients in one hospital have an illness that nobody has seen before. What do they have in common that well people do not?', 'Case-control study', 'It is quick, and needs no wait for new cases.'],
  ['How does a child\'s risk of asthma change over the years after a severe chest infection?', 'Cohort study', 'The course over time needs people who are followed.'],
];

export const DESIGNS_BANK = {
  id: 'design-chooser', stage: 'design', version: 1, title: 'Study Designs',
  lede: 'Naming a design, choosing one for a question, and seeing the biases that each brings along.',
  items: [
    /* ------------------------------------------------------------ basic */
    { id: 'name', depth: 'basic', make: (d) => { const [stem, k] = d.pick(NAMED); return { kind: 'choice', keep: true, stem, ask: 'What is this design called?', options: FOUR, answer: FOUR[k], solution: [WHY[FOUR[k]]] }; } },
    { id: 'fit', depth: 'basic', make: (d) => { const [stem, k, why] = d.pick(FIT); return { kind: 'choice', keep: true, stem, ask: 'Which design fits the question best?', options: FOUR, answer: k, solution: [why] }; } },
    {
      id: 'assigned', depth: 'basic', make: (d) => {
        const [stem, k] = d.pick([
          ['Doctors chose the operation that they thought best for each patient. A researcher later compares the two operations from the records.', 1], ['Some women decided to breastfeed for six months and others did not. Their babies are compared.', 1],
          ['The investigators drew lots to decide which patients would have the operation.', 0], ['The research team gave a cooking stove to every second household on its list, and compared coughs.', 0],
        ]);
        const O = ['An experimental study: the investigators assigned the exposure', 'An observational study: the exposure came about by itself'];
        return { kind: 'choice', keep: true, stem, ask: 'What kind of study is it?', options: [...O, 'A descriptive study: there is no comparison'], answer: O[k], solution: ['Ask who decided. If the investigators assigned the exposure, the study is experimental, whether or not they used chance.'] };
      },
    },
    {
      id: 'first', depth: 'basic', make: (d) => {
        const p = d.pick([['obesity', 'pain in the knee'], ['depression', 'a history of losing work'], ['low body weight', 'tuberculosis']]);
        const O = ['It cannot show which of the two came first', 'It cannot give a prevalence', 'It has no comparison group', 'It is too expensive'];
        return { kind: 'choice', stem: `A cross-sectional survey finds that people with ${p[0]} more often have ${p[1]}. The authors write that ${p[0]} causes it.`, ask: 'What is the main weakness of the design for this claim?', options: O, answer: O[0], solution: [`Both were measured at one moment. ${p[1][0].toUpperCase()}${p[1].slice(1)} may just as well have led to ${p[0]}.`] };
      },
    },
    {
      id: 'past-cohort', depth: 'basic', make: (d) => {
        const y = d.pick([2005, 2008, 2010]);
        const O = ['A retrospective (historical) cohort study', 'A case-control study', 'A cross-sectional study', 'A randomised trial'];
        return { kind: 'choice', stem: `From the registers of ${y} a researcher lists babies born with low and with normal weight, and finds out from school health records of today which of them became obese.`, ask: 'What is this design?', options: O, answer: O[0], solution: ['The records are old, but the study runs from exposure to outcome. The direction makes it a cohort, and the calendar does not matter.'] };
      },
    },
    {
      id: 'typical-bias', depth: 'basic', make: (d) => {
        const [stem, k, why] = d.pick([
          ['Mothers of babies with a birth defect search their memory for every tablet they took. Mothers of healthy babies do not.', 0, 'The sick or their parents remember more, which makes an exposure look harmful.'],
          ['In a cohort of migrant workers, those who fall ill go home and are never seen again.', 1, 'Those who are lost differ from those who stay, so the disease seems rarer than it is.'],
          ['The interviewer knows who has the disease, and asks the patients three times about smoking.', 2, 'The question is put differently to the two groups. Keep the interviewer blind, and use fixed questions.'],
          ['Cases come from a hospital that treats only the poor, and controls from a private clinic.', 3, 'The controls do not come from the people who produced the cases.'],
        ]);
        const O = ['Recall bias', 'Loss to follow-up', 'Interviewer bias', 'Selection bias in the choice of controls'];
        return { kind: 'choice', keep: true, stem, ask: 'Which bias is this?', options: O, answer: O[k], solution: [why] };
      },
    },
    {
      id: 'fallacy', depth: 'basic', make: (d) => {
        const [a, b] = d.pick([['more tea is drunk', 'more people have tuberculosis'], ['more mobile phones are sold', 'more people have diabetes'], ['more fish is eaten', 'fewer people have heart disease']]);
        const O = ['No: what holds for states need not hold for the people in them', 'Yes: the figures cover millions of people', 'Yes, if the correlation is above 0.8', 'No: states cannot be compared in any way'];
        return { kind: 'choice', stem: `In states where ${a}, ${b}. A newspaper gives advice to its readers on this ground.`, ask: 'Is the advice well founded?', options: O, answer: O[0], solution: ['This is the ecological fallacy. Nobody knows whether the people with the habit are the people with the disease. Such a study suggests a question; another design has to answer it.'] };
      },
    },
    {
      id: 'no-comparison', depth: 'basic', make: (d) => {
        const n = d.pick([24, 30, 42]);
        const O = ['How the patients did, but not whether the drug helped', 'That the drug works', 'That the drug works better than no treatment', 'The incidence of the disease'];
        return { kind: 'choice', stem: `A paper describes ${n} patients with a rare skin disease who all had the same drug; ${n - d.pick([4, 5, 6])} got better.`, ask: 'What can this case series show?', options: O, answer: O[0], solution: ['Without a comparison group nobody knows how many would have got better anyway. A case series is good for new diseases, new harms and new ideas.'] };
      },
    },
    {
      id: 'why-chance', depth: 'basic', make: (d) => {
        const m = d.pick(['alternate patients', 'patients by the day of the week', 'patients by the last digit of the hospital number']);
        const O = ['The next treatment can be foreseen, and patients can be steered', 'The groups will differ in size', 'It takes more time than drawing lots', 'The patients would have to be blinded'];
        return { kind: 'choice', stem: `A trial gives the new and the old treatment to ${m}.`, ask: 'What is wrong with this method?', options: O, answer: O[0], solution: ['Whoever enrols the patients knows what comes next and may hold back a very ill one. Use a random list that nobody at the bedside can see: allocation concealment.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'name-more', depth: 'intermediate', make: (d) => {
        const [stem, k] = d.pick(NAMED_MORE), others = d.some(Object.keys(MORE).filter((x) => x !== k), 3);
        return { kind: 'choice', stem, ask: 'What is this design called?', options: [k, ...others], answer: k, why: Object.fromEntries(others.map((o) => [o, MORE[o]])), solution: [MORE[k]] };
      },
    },
    {
      id: 'which-controls', depth: 'intermediate', make: (d) => {
        const what = d.pick([['oral cancer', 'tobacco'], ['a heart attack', 'exercise'], ['stomach cancer', 'smoked fish']]);
        const O = ['People who would have been among the cases, had they fallen ill', 'People as healthy as possible', `People who have never been exposed to ${what[1]}`, 'Relatives of the investigators'];
        return { kind: 'choice', stem: `Cases of ${what[0]} are taken from the district hospital, to study ${what[1]}.`, ask: 'Who should the controls be?', options: O, answer: O[0], solution: ['Controls show how common the exposure is among the people from whom the cases came. Choosing them for good health, or for lack of the exposure, answers the question before it is asked.'] };
      },
    },
    {
      id: 'conceal', depth: 'intermediate', make: (d) => {
        const c = d.yes();
        const O = ['Allocation concealment', 'Blinding', 'Randomisation', 'Stratification'];
        return { kind: 'choice', keep: true, stem: c ? 'Until a patient has been enrolled, nobody can know which treatment he will get.' : 'Those who measure the outcome do not know which treatment the patient had.', ask: 'What is this called?', options: O, answer: c ? O[0] : O[1], solution: [c ? 'Concealment protects the moment of entry, and is always possible, even when the treatments look different.' : 'Blinding protects what comes after: care, reports and measurements. It is not always possible for the patient, and nearly always for the assessor.'] };
      },
    },
    {
      id: 'itt', depth: 'intermediate', make: (d) => {
        const n = d.pick([200, 250, 300]), q = d.pick([26, 34, 41]);
        const O = ['In the group to which they were randomised', 'In the other group', 'In neither group', 'In both groups'];
        return { kind: 'choice', stem: `Of ${n} patients randomised to surgery ${q} refused it and had tablets, like the other group.`, ask: 'Where do these patients belong in the main analysis of a superiority trial?', options: O, answer: O[0], solution: ['Intention to treat. Those who refuse surgery differ from those who accept it. Moving them undoes the randomisation. An analysis by treatment received may stand beside it, with a warning.'] };
      },
    },
    {
      id: 'lost', depth: 'intermediate', make: (d) => {
        const n = d.step(240, 720, 20), f = Math.round(n * d.num(0.68, 0.93, 2));
        return {
          kind: 'number', dp: 1, unit: '%', stem: `A cohort enrols ${n} newborns. At the age of two ${f} of them are examined.`, ask: 'What share was lost to follow-up?', answer: (100 * (n - f)) / n, given: { n, f },
          slips: [{ value: (100 * f) / n, say: 'That is the share that was examined.' }],
          solution: [`(${n} − ${f}) ÷ ${n} × 100 = ${fixed((100 * (n - f)) / n, 1)}%. Compare the lost with the rest at the start. How many were lost matters less than who they were.`],
        };
      },
    },
    {
      id: 'crossover', depth: 'intermediate', make: (d) => {
        const O = ['Stable high blood pressure, treated with tablets that act for a day', 'Pneumonia, treated with an antibiotic', 'A fracture, treated by an operation', 'A vaccine against typhoid'];
        const O2 = ['Chronic arthritis, treated with a pain-killer', 'Acute malaria, treated with a curative drug', 'Appendicitis, treated by an operation', 'A course of physiotherapy whose effect lasts for months'];
        const X = d.pick([O, O2]);
        return { kind: 'choice', stem: 'In a crossover trial each patient has both treatments in turn.', ask: 'Which problem suits this design?', options: X, answer: X[0], solution: ['The condition must be stable, and the effect must fade before the second period. A cure, an operation or a vaccine cannot be taken back.'] };
      },
    },
    {
      id: 'contaminate', depth: 'intermediate', make: (d) => {
        const w = d.pick(['mothers\' groups on newborn care', 'a radio play on malaria', 'training of ASHAs in home visits']);
        const O = ['The message would reach the neighbours in the control group', 'Villages are easier to count than people', 'Fewer people are needed', 'Consent is not needed for villages'];
        return { kind: 'choice', stem: `A trial of ${w} randomises whole villages, not single families.`, ask: 'What is the best reason?', options: O, answer: O[0], solution: ['Contamination would make the two groups alike and hide the effect. The price is a larger sample, because people of one village resemble each other.'] };
      },
    },
    {
      id: 'before-after', depth: 'intermediate', make: (d) => {
        const [a, b] = d.pick([[48, 31], [62, 40], [55, 36]]);
        const O = ['Other things may have changed over the same months', 'The numbers are too small to compare', 'The posters were not blinded', 'A chi-square test was not used'];
        return { kind: 'choice', stem: `Diarrhoea among children fell from ${a} per 1,000 in July to ${b} per 1,000 in December, after hand-washing posters were put up.`, ask: 'What is the main reason for doubt?', options: O, answer: O[0], solution: ['The rains ended too. A before-after study without a control group cannot tell the posters from the season. Add a comparison area, or a series of many months before and after.'] };
      },
    },
    {
      id: 'prevalent', depth: 'intermediate', make: (d) => {
        const O = ['Patients who died early are missing, and with them perhaps the exposed', 'Old patients cannot remember their exposure', 'Prevalent cases are always milder in hospital', 'The odds ratio cannot be calculated'];
        const y = d.pick([5, 8, 10]);
        return { kind: 'choice', stem: `A case-control study of stroke and smoking takes as cases people who had a stroke up to ${y} years ago and are still alive.`, ask: 'What is the danger?', options: O, answer: O[0], solution: ['If smokers with a stroke die sooner, fewer of them are left to be counted, and smoking looks harmless. This is prevalence-incidence (survivor) bias. Take new cases.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'immortal', depth: 'advanced', make: (d) => {
        const w = d.pick([30, 60, 90]);
        const O = [`Users had to survive the time until they got the drug, and this time is counted in their favour`, 'The records did not hold enough patients', 'The drug was given to healthier patients by chance', 'Death was recorded by a doctor who was not blinded'];
        return { kind: 'choice', stem: `In hospital records patients who filled a prescription for an inhaler within ${w} days of discharge died less often in the following year than those who did not. Follow-up began at discharge.`, ask: 'Which bias makes the drug look good?', options: O, answer: O[0], solution: [`A patient who dies on day 10 never fills a prescription and lands among the non-users. The time before the prescription is "immortal" (Suissa, 2008). Start the clock for both groups at the same point.`] };
      },
    },
    {
      id: 'target', depth: 'advanced', make: (d) => {
        const O = ['Write down the randomised trial you would have wished to do, and copy each part of it', 'Adjust for every variable in the records', 'Compare all who ever used the drug with all who never did', 'Take the largest number of records available'];
        const n = d.pick([40000, 80000, 120000]);
        return { kind: 'choice', stem: `You have the records of ${count(n)} patients, and want to know whether starting a statin prevents strokes. A trial is not possible.`, ask: 'Which step helps most to avoid built-in errors?', options: O, answer: O[0], solution: ['Who would be eligible? What are the two strategies? When does follow-up begin? Emulating a target trial makes eligibility, treatment and time zero coincide, and prevents immortal time and prevalent-user bias (Hernán and Robins, 2016). Confounding still has to be dealt with.'] };
      },
    },
    {
      id: 'to-the-mean', depth: 'advanced', make: (d) => {
        const m = d.pick([20, 30, 40]), hi = m + d.pick([20, 25, 30]), r = d.pick([0.4, 0.5, 0.6, 0.7, 0.8]), out = m + r * (hi - m);
        return {
          kind: 'number', dp: 1, label: 'Cases per 1,000', rel: 0.006, stem: `The malaria incidence of the villages of a block averages ${m} per 1,000 in every year, and correlates with r = ${r} from one year to the next. The ten worst villages had ${hi} per 1,000 last year. Nothing is done.`, ask: 'What incidence should be expected in these ten villages this year?', answer: out, given: { m, hi, r },
          slips: [{ value: hi, say: 'Part of their bad year was chance, and chance does not repeat itself.' }, { value: m, say: 'Part of the difference is real and stays.' }],
          solution: [`Average + r × (last year − average) = ${m} + ${r} × ${hi - m} = ${fixed(out, 1)} per 1,000.`, `A programme that picks the worst villages will see a fall of ${fixed(hi - out, 1)} without doing anything. This is regression to the mean; only a control group can show what the programme adds.`],
        };
      },
    },
    {
      id: 'series', depth: 'advanced', make: (d) => {
        const O = ['Whether the change in slope or level goes beyond the trend that was already there', 'Whether each person changed', 'Whether the policy was fairly applied', 'Whether other states did better'];
        const y = d.pick([4, 5, 6]);
        return { kind: 'choice', stem: `Monthly institutional deliveries of a state are recorded for ${y} years before and ${y} years after a cash incentive. They were rising before it began.`, ask: 'What can an interrupted time series show that a simple before-after comparison cannot?', options: O, answer: O[0], solution: ['The months before give the trend, and the trend gives the comparison. Other changes at the same moment remain a threat; a state without the incentive, analysed in the same way, helps.'] };
      },
    },
    {
      id: 'own-control', depth: 'advanced', make: (d) => {
        const [right, wrong] = d.pick([
          ['A phone call while driving, and a road accident', ['Years of smoking, and lung cancer', 'A diet low in iodine, and goitre', 'Blood group, and stomach cancer']],
          ['Heavy physical effort, and a heart attack within the hour', ['A lifetime of little exercise, and diabetes', 'Radiation in childhood, and thyroid cancer', 'Sex, and gout']],
        ]);
        return { kind: 'choice', stem: 'In a case-crossover study each patient is his or her own control.', ask: 'Which question suits it?', options: [right, ...wrong], answer: right, solution: ['The exposure has to come and go, and the outcome has to be sudden. Everything that stays the same in a person, such as sex, genes and habits, is then controlled without being measured.'] };
      },
    },
    {
      id: 'two-units', depth: 'advanced', make: (d) => {
        const n = d.pick([800, 1200, 1500]);
        const O = ['Two hospitals differ in many ways, and the comparison has only two units', `${count(n)} patients are too few`, 'Hospitals may not be randomised', 'Nothing, if the p-value is small'];
        return { kind: 'choice', stem: `One hospital starts a checklist for surgery and another does not. Infections are compared among ${count(n)} patients in each.`, ask: 'What is the main problem?', options: O, answer: O[0], solution: ['However many patients there are, the checklist was given to one hospital. Whatever else sets it apart is mixed up with the checklist. More hospitals, or a stepped-wedge plan, are needed.'] };
      },
    },
    {
      id: 'cut-point', depth: 'advanced', make: (d) => {
        const w = d.pick([1500, 1800, 2000]);
        const O = [`Compare babies just below and just above ${count(w)} g`, 'Compare all babies in the special unit with all others', 'Compare hospitals with and without a special unit', 'Adjust for birth weight in a regression of all babies on admission'];
        return { kind: 'choice', stem: `A rule sends every baby below ${count(w)} g to the special care unit. You want to know whether the unit lowers mortality.`, ask: 'Which comparison comes closest to an experiment?', options: O, answer: O[0], solution: ['Babies a few grams apart are alike in everything but the rule. This is a regression discontinuity design. It answers for babies near the line, and only if nobody bends the scales.'] };
      },
    },
    {
      id: 'over-match', depth: 'advanced', make: (d) => {
        const O = ['The controls become too much like the cases in their exposure, and the study loses power', 'The odds ratio becomes too large', 'Matching replaces the need for controls', 'Nothing: the more matching, the better'];
        const f = d.pick(['', ', diet', ', smoking']);
        return { kind: 'choice', stem: `A case-control study of dust and lung disease matches the controls for age, sex, village${f} and place of work.`, ask: 'What is the danger of matching for the place of work?', options: O, answer: O[0], solution: ['People who work in the same place breathe the same dust. Overmatching hides the very exposure under study. Match for a few strong confounders only, and analyse the match.'] };
      },
    },
  ],
};

export default DESIGNS_BANK;
