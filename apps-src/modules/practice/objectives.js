/* Practice bank: objectives, hypotheses and variables. The studies are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { fixed } from '../../engine/format.js';

const LEVEL = ['Aim', 'Objective', 'Activity'];
const ROLE = ['Outcome', 'Exposure', 'Confounder'];
const TYPE = ['Binary', 'Nominal', 'Ordinal', 'Continuous', 'Count'];
const SMART = ['Specific', 'Measurable', 'Achievable', 'Relevant', 'Time-bound'];
const PATH = ['Confounder', 'Mediator', 'Collider'];

export const OBJECTIVES = {
  id: 'objectives', stage: 'plan', version: 1, title: 'Objectives, Hypotheses and Variables',
  lede: 'Sentences that say what a study will do, definitions that two people apply alike, and hypotheses written before the results.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'verb', depth: 'basic', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'How common is hypertension among the adults of a block?', 'One group, one number, with its confidence interval.'],
          [1, 'Do children recover faster with zinc than without it?', 'Two groups, and a difference between them.'],
          [2, 'What holds families back from calling the ambulance?', 'The reasons are not known beforehand, so nothing can be counted yet.'],
        ]);
        const O = ['To estimate', 'To compare', 'To explore', 'To prove'];
        return { kind: 'choice', keep: true, stem, ask: 'With which verb should the objective begin?', options: O, answer: O[k], solution: [why, '"To prove" is never right: the study may find the opposite.'] };
      },
    },
    {
      id: 'complete', depth: 'basic', make: (d) => {
        const O = d.pick([
          ['To estimate the prevalence of anaemia among adolescent girls in residential schools of the district', 'To study anaemia', 'To know more about the health of girls', 'To reduce anaemia among adolescent girls'],
          ['To compare the time to wound healing between honey and saline dressings in adults with diabetic foot ulcers', 'To see whether honey works', 'To study the role of honey in medicine', 'To promote the use of honey'],
          ['To determine whether work in the mines is associated with chronic bronchitis among men aged 30 years and over', 'To look into the health of miners', 'To prove that mines make people ill', 'To spread awareness of chronic bronchitis'],
        ]);
        return { kind: 'choice', stem: 'Four students have written their primary objective.', ask: 'Who is ready to plan the sample size?', options: O, answer: O[0], solution: ['It names what is measured, in whom, and with what it is compared. The others give a topic, a hope or a programme.'] };
      },
    },
    {
      id: 'level', depth: 'basic', make: (d) => {
        const [k, stem] = d.pick([[0, 'To lower the number of deaths from snakebite in the district'], [0, 'To improve the care of people with sickle cell disease in the state'], [1, 'To estimate the time from bite to antivenom among patients admitted in 2027'], [1, 'To compare school attendance between children with and without sickle cell disease'], [2, 'To hold health talks in 20 villages'], [2, 'To print posters and train 60 ASHAs']]);
        return { kind: 'choice', keep: true, stem: `"${stem}."`, ask: 'What is this?', options: LEVEL, answer: LEVEL[k], solution: [['An aim is where one wants to get to in the long run. One study alone will not get there.', 'An objective says what this study will measure. At the end one can say whether it was met.', 'An activity is work to be done. It answers no question.'][k]] };
      },
    },
    {
      id: 'role', depth: 'basic', make: (d) => {
        const [stem, xs] = d.pick([
          ['Does cooking with wood raise the risk of a low birth weight? The poor cook with wood more often, and poverty also lowers birth weight.', ['Birth weight', 'Cooking with wood', 'Poverty']],
          ['Do people who chew tobacco have more oral cancer? Older people chew more, and cancer becomes more common with age.', ['Oral cancer', 'Chewing tobacco', 'Age']],
          ['Do night shifts raise blood pressure? Men work more night shifts, and have a higher blood pressure in any case.', ['Blood pressure', 'Night shifts', 'Sex']],
        ]), k = d.int(0, 2);
        return { kind: 'choice', keep: true, stem, ask: `What is the role of "${xs[k].toLowerCase()}"?`, options: ROLE, answer: ROLE[k], solution: [`${xs[1]} is the exposure, ${xs[0].toLowerCase()} the outcome. ${xs[2]} is linked with both, and is not a step between them: a confounder.`] };
      },
    },
    {
      id: 'definition', depth: 'basic', make: (d) => {
        const O = d.pick([
          ['Haemoglobin below 11 g/dL in venous blood, measured with an automated analyser', 'A pale child', 'Low haemoglobin', 'Anaemia as noted by the doctor on duty'],
          ['Has smoked at least one cigarette or bidi a day during the last 30 days', 'Is a smoker', 'Smokes a lot', 'Smells of tobacco'],
          ['Mean of the second and third reading at 140 mmHg systolic or 90 mmHg diastolic or more, or on tablets for it', 'High blood pressure', 'Blood pressure above normal', 'Was told that the pressure is high'],
        ]);
        return { kind: 'choice', stem: 'The protocol has to define its main variable.', ask: 'Which definition could two field workers apply alike?', options: O, answer: O[0], solution: ['An operational definition says what is measured, with what, and where the line is drawn. Without it the two will count different people.'] };
      },
    },
    {
      id: 'null', depth: 'basic', make: (d) => {
        const [a, b, o] = d.pick([['women who get a phone call', 'women who do not', 'attendance at the clinic'], ['children who get zinc', 'children who do not', 'the duration of diarrhoea'], ['patients taught by video', 'patients taught by a nurse', 'the use of the inhaler']]);
        const O = [`${o[0].toUpperCase()}${o.slice(1)} does not differ between ${a} and ${b}`, `${o[0].toUpperCase()}${o.slice(1)} is better in ${a}`, `The study will find no difference in its sample`, `${o[0].toUpperCase()}${o.slice(1)} is not worth measuring`];
        return { kind: 'choice', stem: `A trial compares ${o} between ${a} and ${b}.`, ask: 'What is the null hypothesis?', options: O, answer: O[0], solution: ['It speaks of all such people, and not of those in the sample: in a sample there is nearly always some difference. The test asks whether chance alone could have made it.'] };
      },
    },
    {
      id: 'type', depth: 'basic', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'Has a toilet in the house: yes or no', 'Two values only.'],
          [1, 'Mode of delivery: vaginal, forceps, Caesarean section', 'Names without an order.'],
          [1, 'Source of drinking water: tap, tube well, pond, other', 'Names without an order.'],
          [2, 'Pain: none, mild, moderate, severe', 'There is an order, and the steps are not equally large.'],
          [2, 'Age group: under 20, 20 to 39, 40 to 59, 60 and over', 'Groups have an order. The exact age has been given away.'],
          [3, 'Birth weight in grams', 'A measurement, on a scale without gaps.'],
          [4, 'Number of antenatal visits', 'Whole numbers from 0 upwards.'],
        ]);
        return { kind: 'choice', keep: true, stem: `On the form stands: "${stem}".`, ask: 'Of what type is this variable?', options: TYPE, answer: TYPE[k], solution: [why, 'The type decides how it is described and tested.'] };
      },
    },
    {
      id: 'too-many', depth: 'basic', make: (d) => {
        const k = d.int(9, 14);
        const O = ['Choose one as primary, keep two or three, and drop the rest', 'Keep them all: more objectives make a better thesis', 'Hide some of them in the annexure', 'Merge them into one long sentence with "and"'];
        return { kind: 'choice', stem: `A synopsis for a thesis of 18 months has ${k} objectives.`, ask: 'What should the guide say?', options: O, answer: O[0], solution: ['Each objective needs its variables, its analysis, its table and its paragraph. Each one costs the participants time.'] };
      },
    },
    {
      id: 'bmi', depth: 'basic', make: (d) => {
        const h = d.int(148, 182), w = d.num(44, 92, 1);
        return {
          kind: 'number', dp: 1, unit: 'kg/m²', stem: `The form records weight and height, and the body mass index is worked out later. A man weighs ${fixed(w, 1)} kg and is ${h} cm tall.`, ask: 'What is his body mass index (weight in kg ÷ height in metres, squared)?', answer: w / (h / 100) ** 2, given: { w, h },
          slips: [{ value: w / (h / 100), say: 'The height has to be squared.' }, { value: w / h ** 2, say: 'The height has to be in metres.' }],
          solution: [`${fixed(w, 1)} ÷ ${fixed(h / 100, 2)}² = ${fixed(w, 1)} ÷ ${fixed((h / 100) ** 2, 3)} = ${fixed(w / (h / 100) ** 2, 1)}.`, 'Write down what you measure, and let the computer do the rest. A mistake in the head cannot be found again.'],
        };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'needs-none', depth: 'intermediate', make: (d) => {
        const O = ['To estimate how many children of the block are stunted', 'To compare the healing of wounds between two dressings', 'To determine whether tobacco use is associated with tuberculosis', 'To find out whether training changes the knowledge of ASHAs'];
        return { kind: 'choice', stem: 'Four objectives from four protocols:', ask: 'Which one needs no hypothesis?', options: O, answer: O[0], solution: ['Where nothing is compared, nothing is tested. Say instead how precise the estimate should be, such as within 4 points. A "hypothesis" that some children are stunted helps nobody.'] };
      },
    },
    {
      id: 'sided', depth: 'intermediate', make: (d) => {
        const w = d.pick(['a new drug for epilepsy', 'a new dressing', 'a new way of teaching']);
        const O = ['Two-sided: it could also be worse, and you would want to know', 'One-sided: everybody expects it to be better', 'One-sided: this halves the p-value', 'It does not matter'];
        return { kind: 'choice', stem: `A trial compares ${w} with the usual one. The authors hope that it is better.`, ask: 'Which hypothesis should they test?', options: O, answer: O[0], solution: ['Hope is no reason. A one-sided test says that a difference in the other direction would be of no interest at all, and that is rarely true (Bland and Altman, 1994). Non-inferiority trials are the exception.'] };
      },
    },
    {
      id: 'after-the-fact', depth: 'intermediate', make: (d) => {
        const w = d.pick(['left-handed patients', 'patients born in winter', 'the second-born']);
        const O = ['A hypothesis made from the results is presented as if it had been there before', 'The group is too small to be mentioned', 'The word "hypothesised" is not allowed in papers', 'The test was one-sided'];
        return { kind: 'choice', stem: `After many comparisons a drug works only in ${w}. The paper begins: "We hypothesised that ${w} would benefit."`, ask: 'What is wrong?', options: O, answer: O[0], solution: ['The same data cannot suggest an idea and confirm it. Kerr (1998) called this HARKing: hypothesising after the results are known. Say that the finding was unexpected, and let another study test it.'] };
      },
    },
    {
      id: 'empty-table', depth: 'intermediate', make: (d) => {
        const O = ['Smokers and non-smokers in columns, with the share who have hypertension in each, and the difference', 'All participants in one column, with their mean age and sex', 'Patients with hypertension only, by the number of cigarettes', 'The villages in rows, with the number of houses'];
        return { kind: 'choice', stem: 'Objective: to determine whether smoking is associated with hypertension among adults of a town.', ask: 'Which empty table answers it?', options: O, answer: O[0], solution: ['Draw the table before you write the questionnaire. What does not go into any table need not be asked. And an objective without a table will not be answered.'] };
      },
    },
    {
      id: 'cells', depth: 'intermediate', make: (d) => {
        const a = d.pick([3, 4, 5]), b = 2, c = d.pick([3, 4, 6]), each = d.int(6, 16), n = a * b * c * each;
        return {
          kind: 'number', exact: true, dp: 0, unit: 'people', stem: `A survey of ${n} people wants to show its results by ${a} age groups, ${b} sexes and ${c} blocks, all at once.`, ask: 'How many people stand in each cell of this table on average?', answer: each, given: { n, a, b, c },
          slips: [{ value: n / (a + b + c), say: 'Multiply the categories: every age group is split by sex, and each of these by block.' }, { value: n / a, say: 'That is by age alone.' }],
          solution: [`${a} × ${b} × ${c} = ${a * b * c} cells. ${n} ÷ ${a * b * c} = ${each}.`, 'With so few a percentage jumps with every person. Give up one of the three, or ask more people.'],
        };
      },
    },
    {
      id: 'raw', depth: 'intermediate', make: (d) => {
        const O = d.pick([
          ['Age: ____ completed years', 'Age: under 30, 30 to 45, 45 to 60, over 60', 'Young, middle-aged or old', 'Age group of the household'],
          ['Systolic blood pressure: ____ mmHg', 'Blood pressure: normal, high, very high', 'Hypertension: yes or no', 'Blood pressure checked: yes or no'],
          ['Cigarettes or bidis smoked yesterday: ____', 'Light, medium or heavy smoker', 'Smoker: yes or no', 'Smokes more than others: yes or no'],
        ]);
        return { kind: 'choice', stem: 'The form is being written.', ask: 'Which item leaves the most doors open for the analysis?', options: O, answer: O[0], solution: ['Groups can be made from numbers, and numbers never from groups. To cut a measurement in two costs as much as to throw away a third of the people (Altman and Royston, 2006).'] };
      },
    },
    {
      id: 'unit', depth: 'intermediate', make: (d) => {
        const mg = d.int(70, 320);
        return {
          kind: 'number', dp: 1, unit: 'mmol/L', stem: `One laboratory reports glucose in mg/dL, another in mmol/L. 1 mmol/L is 18 mg/dL. A patient has ${mg} mg/dL.`, ask: 'How much is this in mmol/L?', answer: mg / 18, given: { mg },
          slips: [{ value: mg * 18, say: 'Divide. A number in mmol/L is the smaller one.' }],
          solution: [`${mg} ÷ 18 = ${fixed(mg / 18, 1)}.`, 'Give every variable one unit, and write it in the codebook. A column with two units has destroyed many an analysis.'],
        };
      },
    },
    {
      id: 'smart', depth: 'intermediate', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'To do something for old people by December 2027.', 'What, where, for whom?'],
          [1, 'To raise awareness of sickle cell disease in the block by December 2027.', 'How would one see that awareness has risen, and by how much?'],
          [2, 'To end anaemia in the district within three months.', 'Good, and impossible. Nobody will be able to say afterwards what was gained.'],
          [3, 'A malaria programme: to raise the number of readers in the village library by 20% by June 2027.', 'It has nothing to do with malaria.'],
          [4, 'To raise full immunisation in the block from 62% to 80%.', 'By when?'],
        ]);
        return { kind: 'choice', keep: true, stem: `An objective of a health programme: "${stem}"`, ask: 'Which letter of SMART does it fail?', options: SMART, answer: SMART[k], solution: [why, 'SMART was made for programmes. The objective of a study needs other things: a population, a measure and a comparison.'] };
      },
    },
    {
      id: 'not-in-form', depth: 'intermediate', make: (d) => {
        const O = ['The form does not ask when the pains began', 'The objective is not novel', 'The sample is not random', 'The form is too short'];
        return { kind: 'choice', stem: 'Objective: to estimate the time from the first labour pains to arrival at the hospital. The form asks for the name, age, village, distance, time of arrival, mode of delivery and birth weight.', ask: 'What goes wrong here?', options: O, answer: O[0], solution: ['Go through the objectives one by one, and tick the variables that each of them needs. Then go through the variables, and strike out those that no objective needs.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'path', depth: 'advanced', make: (d) => {
        const [k, stem, what, why] = d.pick([
          [0, 'Does coffee raise the risk of lung cancer? Smokers drink more coffee, and smoking causes the cancer.', 'smoking', 'It comes before both, and opens a back door between them. Adjust for it.'],
          [1, 'Does poverty raise the risk that a child dies? Poor children are vaccinated less often, and diseases that a vaccine prevents kill some of them.', 'vaccination', 'It lies on the way from the exposure to the outcome. Adjusting for it removes a part of the effect that you wish to measure.'],
          [1, 'Do iron tablets take away tiredness? The tablets raise haemoglobin, and this makes people less tired.', 'haemoglobin', 'It lies on the way from the exposure to the outcome. Adjusting for it removes the effect that you wish to measure.'],
          [2, 'Do people with sickle cell disease have more respiratory infections? Both bring people to hospital, and the study is done among patients of a hospital.', 'being in hospital', 'Both lead to it. Whoever studies patients of the hospital only, or adjusts for admission, creates a link that is not there.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: `What is ${what} in this question?`, options: PATH.map((x) => `A ${x.toLowerCase()}`), answer: `A ${PATH[k].toLowerCase()}`, solution: [why] };
      },
    },
    {
      id: 'ni-null', depth: 'advanced', make: (d) => {
        const m = d.pick([5, 8, 10]);
        const O = [`The short course is worse by at least ${m} points`, 'The two courses are equally good', 'The short course is better', `The two courses differ by less than ${m} points`];
        return { kind: 'choice', stem: `A trial wants to show that a short course of an antibiotic is not worse than the long one by ${m} points of cure or more.`, ask: 'What is the null hypothesis?', options: O, answer: O[0], solution: ['The null hypothesis is what one hopes to reject. Here it is that too much is lost. "No difference" would be the wrong one: a small or careless trial would fail to reject it, and the short course would seem proven (Piaggio and colleagues, 2012).'] };
      },
    },
    {
      id: 'both-needed', depth: 'advanced', make: (d) => {
        const a = d.pick([80, 85, 90]), b = d.pick([80, 85, 90]);
        return {
          kind: 'number', dp: 0, tol: 0.6, unit: '%', stem: `A treatment will be accepted only if it improves both pain and movement. The trial has a power of ${a}% for the first and ${b}% for the second. Suppose that the two are independent.`, ask: 'What is the chance that it succeeds on both, if the treatment really works?', answer: (a * b) / 100, given: { a, b },
          slips: [{ value: Math.min(a, b), say: 'Both have to succeed in the same trial. Multiply.' }, { value: (a + b) / 2, say: 'Chances that must come true together are multiplied.' }],
          solution: [`${fixed(a / 100, 2)} × ${fixed(b / 100, 2)} = ${fixed((a * b) / 100, 0)}%. Two outcomes that both must succeed need no correction of the 5%, but more patients.`],
        };
      },
    },
    {
      id: 'in-order', depth: 'advanced', make: (d) => {
        const p1 = d.pick(['0.01', '0.02', '0.03']), p2 = d.pick(['0.11', '0.18', '0.24']), p3 = d.pick(['0.004', '0.01', '0.02']);
        const O = ['Only the first', 'The first and the third', 'All three', 'None of them'];
        return { kind: 'choice', stem: `The protocol says: three outcomes are tested one after the other, each at 5%, and testing stops at the first that is not significant. The p-values are ${p1}, ${p2} and ${p3}.`, ask: 'Which outcomes can be claimed as shown?', options: O, answer: O[0], solution: ['A fixed order keeps the chance of a false claim at 5% without any correction. The price is that the third one no longer counts, however small its p-value. Report it as exploratory.'] };
      },
    },
    {
      id: 'same', depth: 'advanced', make: (d) => {
        const w = d.pick(['two syrups', 'two ways of teaching', 'two brands of a vaccine']);
        const O = ['How large a difference would still count as "the same"', 'Nothing: a p-value above 0.05 will show it', 'A one-sided hypothesis', 'A larger significance level'];
        return { kind: 'choice', stem: `"To show that ${w} are equally good."`, ask: 'What does this objective lack?', options: O, answer: O[0], solution: ['Two things are never exactly alike. Set a margin, such as 5 points either way, and show that the whole confidence interval lies inside it. A p-value of 0.4 may only mean that the study was small.'] };
      },
    },
    {
      id: 'words', depth: 'advanced', make: (d) => {
        const w = d.pick(['hypertension', 'depression', 'low back pain']);
        const O = [`To identify factors associated with ${w}`, `To find the causes of ${w}`, `To determine the effect of stress on ${w}`, `To predict who will develop ${w}`];
        return { kind: 'choice', stem: `A survey asks 800 adults on one day about their work, sleep, food and ${w}.`, ask: 'Which objective can it keep?', options: O, answer: O[0], solution: ['Everything was asked at the same moment. Nobody knows what came first, so causes, effects and forecasts are out of reach. Choose words that the design can pay for.'] };
      },
    },
    {
      id: 'precision-instead', depth: 'advanced', make: (d) => {
        const e = d.pick([3, 4, 5]);
        const O = [`The width of the confidence interval that you need, such as ${e} points either way`, 'The null hypothesis that the prevalence is zero', 'The significance level and the power', 'The p-value that you expect'];
        return { kind: 'choice', stem: 'The primary objective is to estimate a prevalence.', ask: 'What takes the place of the hypothesis in the protocol?', options: O, answer: O[0], solution: ['The sample size follows from it. That a disease has a prevalence of zero is a null hypothesis that nobody believes.'] };
      },
    },
    {
      id: 'scale', depth: 'advanced', make: (d) => {
        const w = d.pick(['quality of life', 'burnout', 'food insecurity']);
        const O = ['A validated scale, its language, how the score is made, and which end is good', 'One question: "How good is it?"', 'The opinion of the interviewer', 'A definition from a dictionary'];
        return { kind: 'choice', stem: `The outcome is ${w}. It cannot be seen or weighed.`, ask: 'What belongs in its operational definition?', options: O, answer: O[0], solution: ['Name the instrument and the version, the range of the score, its direction, and what you do when answers are missing. "Measured by a questionnaire" says nothing.'] };
      },
    },
  ],
};

export default OBJECTIVES;
