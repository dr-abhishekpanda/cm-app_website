/* Practice bank: confounding, effect modification and standardisation. The studies are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { chiSquare } from '../../engine/dist.js';
import { fixed, count } from '../../engine/format.js';

/** Exposure, outcome, the confounder, and three others with the reason why each is none. */
const THIRD = [
  ['People who carry matches have more lung cancer than people who do not.', 'Smoking', [['Cough', 'It is a consequence of the disease.'], ['The price of matches', 'It has no bearing on lung cancer.'], ['Chest radiography', 'It finds the disease and does not cause it.']], 'Smokers carry matches, and smoking causes lung cancer.'],
  ['Children in families with a refrigerator have less diarrhoea.', 'Income of the family', [['Dehydration', 'It is a consequence of diarrhoea.'], ['The colour of the refrigerator', 'It has no bearing on diarrhoea.'], ['ORS given at home', 'It treats diarrhoea after it has begun.']], 'Families with more money own refrigerators, and also have safer water, better toilets and better food.'],
  ['Mothers with many children have more babies with Down syndrome.', 'Age of the mother', [['Weight of the baby', 'It is a consequence.'], ['Sex of the baby', 'It does not go with the number of children.'], ['Place of delivery', 'It comes after the baby was conceived.']], 'Mothers of many children are older, and the risk of Down syndrome rises with the age of the mother.'],
  ['Villages with more temples have more cases of malaria in a year.', 'Number of people in the village', [['Fever', 'It is a sign of malaria.'], ['The age of the temples', 'It has no bearing on malaria.'], ['Blood slides examined', 'They find malaria and do not cause it.']], 'Large villages have more temples and also more people who can fall ill. Compare rates.'],
  ['People who drink much tea have more tuberculosis than people who drink little.', 'Crowded housing', [['Weight loss', 'It is a consequence of tuberculosis.'], ['The brand of tea', 'It has no bearing on tuberculosis.'], ['Sputum examination', 'It finds the disease and does not cause it.']], 'In this survey tea drinkers lived in more crowded homes, and crowding spreads tuberculosis.'],
];

/** Two strata with the odds ratios asked for, as whole numbers of cases and controls. */
const stratum = (d, or) => {
  const cases = d.step(60, 140, 10), controls = d.step(60, 140, 10), p0 = d.num(0.2, 0.5, 2), c1 = Math.round(controls * p0), odds = (or * c1) / (controls - c1), a = Math.round((cases * odds) / (1 + odds));
  return { a, b: c1, c: cases - a, d: controls - c1 };
};
const strataTable = (names, s) => ({ columns: ['Group', 'Cases', 'Controls'], rows: s.flatMap((x, i) => [[`${names[i]}, exposed`, x.a, x.b], [`${names[i]}, not exposed`, x.c, x.d]].map((r) => r.map(String))) });
const mhOR = (s) => { const n = s.map((x) => x.a + x.b + x.c + x.d); return s.reduce((t, x, i) => t + (x.a * x.d) / n[i], 0) / s.reduce((t, x, i) => t + (x.b * x.c) / n[i], 0); };
const crudeOR = (s) => { const t = s.reduce((u, x) => ({ a: u.a + x.a, b: u.b + x.b, c: u.c + x.c, d: u.d + x.d })); return (t.a * t.d) / (t.b * t.c); };

export const STRATIFIED = {
  id: 'stratified', stage: 'analyse', version: 1, title: 'Confounding and Standardisation',
  lede: 'Spotting a confounder, telling it from effect modification, and comparing populations of different ages.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'third', depth: 'basic', make: (d) => {
        const [stem, right, wrong, because] = d.pick(THIRD);
        return { kind: 'choice', stem, ask: 'Which factor most likely confounds this link?', options: [right, ...wrong.map((w) => w[0])], answer: right, why: Object.fromEntries(wrong), solution: [because, 'A confounder goes with the exposure and affects the outcome on its own account.'] };
      },
    },
    {
      id: 'conditions', depth: 'basic', make: (d) => {
        const O = ['It goes with the exposure, affects the outcome, and is not a step between them', 'It is caused by the exposure and leads to the outcome', 'It goes with the exposure and has no link with the outcome', 'It differs between two hospitals'];
        const what = d.pick(['age', 'smoking', 'income', 'nutrition']);
        return { kind: 'choice', stem: `A thesis lists ${what} as a possible confounder.`, ask: 'Which conditions must a confounder meet?', options: O, answer: O[0], solution: ['All three together. A factor that lies between exposure and outcome is part of the effect, and adjusting for it would remove what you want to measure.'] };
      },
    },
    {
      id: 'at-design', depth: 'basic', make: (d) => {
        const design = ['Randomisation', 'Restriction', 'Matching'], analysis = ['Stratified analysis', 'Multivariable regression', 'Standardisation of rates'], ask = d.yes();
        return {
          kind: 'multi', stem: 'Confounding can be dealt with when a study is designed or when it is analysed.', ask: `Which of these belong to the ${ask ? 'design' : 'analysis'}?`, options: [...design, ...analysis], answer: ask ? design : analysis,
          solution: ['Design: randomisation, restriction to one group, and matching. Analysis: stratification, regression and standardisation. Matching needs both: a matched study has to be analysed as one.'],
        };
      },
    },
    {
      id: 'random', depth: 'basic', make: (d) => {
        const O = ['It balances known and unknown confounders between the groups, apart from chance', 'It removes chance from the results', 'It makes the patients resemble the general population', 'It makes blinding unnecessary'];
        const n = d.pick([300, 400, 600]);
        return { kind: 'choice', stem: `A trial randomises ${n} patients to a new drug or the usual one.`, ask: 'Why does randomisation deal with confounding so well?', options: O, answer: O[0], solution: ['No other method takes care of confounders that nobody has thought of or measured. In a small trial chance can still leave the groups unequal.'] };
      },
    },
    {
      id: 'crude-older', depth: 'basic', make: (d) => {
        const [a, b] = d.pick([['district A', 'district B'], ['district P', 'district Q'], ['district X', 'district Y']]);
        const O = [`There are more old people in ${a}`, 'The deaths have been counted wrongly', `Health services are worse in ${a}`, 'The two districts have the same mortality'];
        return { kind: 'choice', stem: `The crude death rate of ${a} is higher than that of ${b}. Yet in every age group fewer people die in ${a}.`, ask: 'What is the most likely explanation?', options: O, answer: O[0], solution: ['The crude rate mixes the risk of dying with the ages of the people. Compare the rates age by age, or standardise them to one population.'] };
      },
    },
    {
      id: 'crude-rate', depth: 'basic', make: (d) => {
        const n1 = d.step(40, 90, 10), n2 = d.step(10, 40, 5), r1 = d.num(1.2, 3.4, 1), r2 = d.num(22, 46, 0), out = (n1 * r1 + n2 * r2) / (n1 + n2);
        return {
          kind: 'number', dp: 1, label: 'Deaths per 1,000', tol: 0.06, stem: 'A block has two age groups:', table: { columns: ['Age', 'People (thousands)', 'Deaths per 1,000'], rows: [['Under 60', String(n1), fixed(r1, 1)], ['60 and over', String(n2), String(r2)]] }, ask: 'What is the crude death rate per 1,000?', answer: out, given: { n1, r1, n2, r2 },
          slips: [{ value: (r1 + r2) / 2, say: 'That is the plain average of the two rates. Each rate counts by the number of people behind it.' }],
          solution: [`Deaths: ${n1} × ${fixed(r1, 1)} + ${n2} × ${r2} = ${fixed(n1 * r1 + n2 * r2, 0)}, among ${n1 + n2} thousand people.`, `Crude rate = ${fixed(out, 1)} per 1,000.`],
        };
      },
    },
    {
      id: 'direct', depth: 'basic', make: (d) => {
        const w = d.pick([80, 85, 90]), r1 = d.num(1.2, 3.4, 1), r2 = d.num(22, 46, 0), out = (w * r1 + (100 - w) * r2) / 100, own = d.pick([60, 65, 70]);
        return {
          kind: 'number', dp: 1, label: 'Deaths per 1,000', tol: 0.06, stem: `In a district the death rate is ${fixed(r1, 1)} per 1,000 under the age of 60 and ${r2} per 1,000 from 60 on. ${own}% of its people are under 60. In the standard population ${w}% are.`, ask: 'What is the directly standardised death rate per 1,000?', answer: out, given: { w, r1, r2 },
          slips: [{ value: (own * r1 + (100 - own) * r2) / 100, say: 'That uses the ages of the district itself, and gives the crude rate. Use the ages of the standard population.' }],
          solution: [`${fixed(w / 100, 2)} × ${fixed(r1, 1)} + ${fixed(1 - w / 100, 2)} × ${r2} = ${fixed(out, 1)} per 1,000: the rate that the district would have with the ages of the standard population.`],
        };
      },
    },
    {
      id: 'expected', depth: 'basic', make: (d) => {
        const n1 = d.step(800, 2400, 100), n2 = d.step(400, 1600, 100), r1 = d.pick([2, 2.5, 3]), r2 = d.pick([6, 8, 9]), y = d.pick([5, 10]), out = ((n1 * r1 + n2 * r2) * y) / 1000;
        return {
          kind: 'number', dp: 1, unit: 'deaths', label: 'Expected deaths', rel: 0.006, stem: `A mine employs ${count(n1)} men aged 20 to 39 and ${count(n2)} aged 40 to 59. In the state the yearly death rate of men is ${r1} per 1,000 at the younger ages and ${r2} per 1,000 at the older.`, ask: `How many deaths would be expected among the miners in ${y} years at these rates?`, answer: out, given: { n1, r1, n2, r2, y },
          slips: [{ value: out / y, say: `That is for one year. The question asks for ${y} years.` }],
          solution: [`In one year: ${count(n1)} × ${r1} ÷ 1,000 + ${count(n2)} × ${r2} ÷ 1,000 = ${fixed((n1 * r1 + n2 * r2) / 1000, 2)}.`, `In ${y} years: ${fixed(out, 1)} deaths.`],
        };
      },
    },
    {
      id: 'smr', depth: 'basic', make: (d) => {
        const e = d.num(24, 70, 1), o = Math.round(e * d.pick([0.7, 0.8, 1.2, 1.4, 1.6, 1.8])), out = (100 * o) / e;
        return {
          kind: 'number', dp: 0, label: 'SMR (per cent)', rel: 0.008, stem: `Among miners ${o} men died in ten years. At the rates of the state, ${fixed(e, 1)} deaths would have been expected in men of the same ages.`, ask: 'What is the standardised mortality ratio, as a percentage?', answer: out, given: { o, e },
          slips: [{ value: (100 * e) / o, say: 'That is upside down: observed deaths go on top.' }],
          solution: [`${o} ÷ ${fixed(e, 1)} × 100 = ${fixed(out, 0)}: ${out > 100 ? `${fixed(out - 100, 0)}% more` : `${fixed(100 - out, 0)}% fewer`} deaths than men of the same ages in the state.`],
        };
      },
    },
    {
      id: 'low-smr', depth: 'basic', make: (d) => {
        const v = d.pick([78, 82, 86]);
        const O = ['People have to be fairly healthy to be hired and to stay at work', 'Work in a steel plant protects against disease', 'The deaths of workers are not registered', 'The SMR is always below 100 in men'];
        return { kind: 'choice', stem: `The standardised mortality ratio of workers in a steel plant, against all men of the state, is ${v}.`, ask: 'What is the most likely reason that it is below 100?', options: O, answer: O[0], solution: ['The general population holds people who are too ill to work. This is the healthy worker effect; other workers make a better comparison.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'mh', depth: 'intermediate', make: (d) => {
        const or = d.pick([1.6, 2, 2.4, 3]), s = [stratum(d, or), stratum(d, or)], out = mhOR(s);
        return {
          kind: 'number', dp: 2, label: 'Adjusted odds ratio', rel: 0.012, stem: 'A case-control study is divided by smoking:', table: strataTable(['Smokers', 'Non-smokers'], s), ask: 'What is the Mantel-Haenszel odds ratio?', answer: out, given: { s },
          slips: [{ value: crudeOR(s), say: 'That is the crude odds ratio, with the two groups put together.' }, { value: (s[0].a * s[0].d) / (s[0].b * s[0].c) / 2 + (s[1].a * s[1].d) / (s[1].b * s[1].c) / 2, say: 'That is the plain average of the two odds ratios. The method weights them.' }],
          solution: [`Add ad ÷ n over the groups: ${s.map((x) => `${x.a} × ${x.d} ÷ ${x.a + x.b + x.c + x.d}`).join(' + ')} = ${fixed(s.reduce((t, x) => t + (x.a * x.d) / (x.a + x.b + x.c + x.d), 0), 2)}.`, `Add bc ÷ n: ${s.map((x) => `${x.b} × ${x.c} ÷ ${x.a + x.b + x.c + x.d}`).join(' + ')} = ${fixed(s.reduce((t, x) => t + (x.b * x.c) / (x.a + x.b + x.c + x.d), 0), 2)}.`, `Their ratio is ${fixed(out, 2)}. The crude odds ratio is ${fixed(crudeOR(s), 2)}.`],
        };
      },
    },
    {
      id: 'which-one', depth: 'intermediate', make: (d) => {
        const kind = d.pick(['conf', 'mod', 'none']);
        const [crude, a, b, p] = kind === 'conf' ? d.pick([[3.4, 1.9, 2.0, 0.84], [2.8, 1.5, 1.4, 0.77], [1.2, 2.3, 2.4, 0.9]]) : kind === 'mod' ? d.pick([[2.1, 1.1, 4.6, 0.004], [1.9, 0.9, 3.8, 0.01], [2.4, 1.2, 5.1, 0.002]]) : d.pick([[2.2, 2.1, 2.3, 0.81], [1.8, 1.7, 1.8, 0.88], [3.1, 3.0, 3.2, 0.9]]);
        const O = ['Confounding: report the adjusted odds ratio', 'Effect modification: report the odds ratio of each group', 'Neither: the crude odds ratio may stand', 'Recall bias: discard the study'];
        return {
          kind: 'choice', keep: true, stem: `The crude odds ratio is ${fixed(crude, 1)}. It is ${fixed(a, 1)} in women and ${fixed(b, 1)} in men, and the test of homogeneity gives p = ${p}.`, ask: 'What do these figures show, and what should be reported?', options: O, answer: O[{ conf: 0, mod: 1, none: 2 }[kind]],
          solution: [{ conf: 'The groups agree with each other and differ from the crude figure: sex confounds the link. Pool the groups with Mantel-Haenszel.', mod: 'The effect itself differs between women and men. An average would describe neither, so show both.', none: 'The groups agree with each other and with the crude figure. Sex neither confounds nor modifies the effect.' }[kind]],
        };
      },
    },
    {
      id: 'change', depth: 'intermediate', make: (d) => {
        const adj = d.num(1.4, 2.6, 2), crude = Number((adj * d.pick([0.8, 0.86, 1.14, 1.22, 1.35, 1.48])).toFixed(2));
        return {
          kind: 'number', dp: 0, unit: '%', label: 'Change (%)', tol: 0.6, rel: 0.01, stem: `The crude odds ratio is ${fixed(crude, 2)}. Adjusted for age it is ${fixed(adj, 2)}.`, ask: 'By what percentage does the crude figure differ from the adjusted one?', answer: (100 * (crude - adj)) / adj, given: { crude, adj },
          slips: [{ value: (100 * (crude - adj)) / crude, say: 'Divide by the adjusted odds ratio.' }],
          solution: [`(${fixed(crude, 2)} − ${fixed(adj, 2)}) ÷ ${fixed(adj, 2)} × 100 = ${fixed((100 * (crude - adj)) / adj, 0)}%. A change of 10% or more is often taken as confounding worth adjusting for; it is a rule of thumb, and no test.`],
        };
      },
    },
    {
      id: 'mediator', depth: 'intermediate', make: (d) => {
        const [stem, right, other] = d.pick([
          ['Does obesity raise the risk of a heart attack? The analyst wants the total effect of obesity and adjusts for blood pressure.', 'Blood pressure is a step on the way from obesity to the heart attack', 'Blood pressure is a confounder and has to be adjusted for'],
          ['Does smoking in pregnancy raise the risk of neonatal death? The analyst wants the total effect and adjusts for birth weight.', 'Birth weight is a step on the way from smoking to the death', 'Birth weight is a confounder and has to be adjusted for'],
          ['Does a school meal improve marks? The analyst wants the total effect and adjusts for the attendance that followed.', 'Attendance is a step on the way from the meal to the marks', 'Attendance is a confounder and has to be adjusted for'],
        ]);
        const O = [right, other, 'Adjusting never does harm', 'The sample becomes too small'];
        return { kind: 'choice', stem, ask: 'What is wrong with this adjustment, or is it right?', options: O, answer: right, solution: ['Adjusting for a step on the path takes away the part of the effect that runs through it. The result answers another question: the effect that is left when this step is held still.'] };
      },
    },
    {
      id: 'indirect', depth: 'intermediate', make: (d) => {
        const n = d.pick([31, 44, 52]);
        const O = ['Indirect standardisation, giving an SMR', 'Direct standardisation, giving a rate', 'The crude death rates', 'The number of deaths alone'];
        return { kind: 'choice', stem: `${n} people died in a small tribal block over five years, and in some age groups nobody did. The block is to be compared with the state, whose rates by age are known.`, ask: 'Which method suits it best?', options: O, answer: O[0], solution: ['Direct standardisation needs a stable rate in every age group of the block, and a few deaths cannot give that. The indirect method needs only the total deaths and the ages of the people.'] };
      },
    },
    {
      id: 'two-smrs', depth: 'intermediate', make: (d) => {
        const a = d.pick([118, 124, 131]), b = d.pick([92, 97, 104]);
        const O = ['Each SMR is weighted by the ages of its own block, so the two need not be comparable', 'The second block is safe to live in', 'SMRs may only be compared when they are above 100', 'Nothing: the two can be compared like any two rates'];
        return { kind: 'choice', stem: `Two blocks have SMRs of ${a} and ${b} against the state. A report concludes that mortality in the first is ${fixed((100 * (a - b)) / b, 0)}% higher than in the second.`, ask: 'What is wrong with this comparison?', options: O, answer: O[0], solution: ['Each SMR compares its own block with the state. Two blocks with the same rate at every age can have different SMRs if their ages differ. To compare them with each other, use direct standardisation.'] };
      },
    },
    {
      id: 'residual', depth: 'intermediate', make: (d) => {
        const or = d.pick([1.3, 1.4, 1.5]);
        const O = ['Residual confounding: heavy smokers and light smokers were put together', 'Effect modification by smoking', 'Recall bias among the controls', 'The healthy worker effect'];
        return { kind: 'choice', stem: `Alcohol goes with lung cancer (odds ratio ${or}) even after adjustment for smoking, recorded as yes or no.`, ask: 'What is the most likely explanation?', options: O, answer: O[0], solution: ['Among smokers, those who drink more also smoke more. A yes-or-no variable cannot take that out. Record the pack-years.'] };
      },
    },
    {
      id: 'standard', depth: 'intermediate', make: (d) => {
        const O = ['Say which standard was used, and use the same one for all', 'Use the population of each district as its own standard', 'Use the standard that makes the difference largest', 'Give no standard, because it does not affect the result'];
        const y = d.pick([2015, 2020, 2025]);
        return { kind: 'choice', stem: `A report compares age-standardised rates of oral cancer in six districts in ${y}.`, ask: 'What should the authors do?', options: O, answer: O[0], solution: ["A standardised rate exists only with its standard: the WHO world population, the census of India, or another. With another standard the figures change, and rates from two reports can be compared only when both used the same one."] };
      },
    },
    {
      id: 'direct-three', depth: 'intermediate', make: (d) => {
        const w = d.pick([[40, 45, 15], [35, 50, 15], [30, 50, 20]]), r = [d.num(0.6, 1.8, 1), d.num(3, 6.5, 1), d.num(28, 48, 1)], out = (w[0] * r[0] + w[1] * r[1] + w[2] * r[2]) / 100;
        return {
          kind: 'number', dp: 1, label: 'Deaths per 1,000', tol: 0.06, rel: 0.006, stem: 'A district and the standard population:', table: { columns: ['Age', 'Deaths per 1,000 in the district', 'Standard population (%)'], rows: [['Under 20', fixed(r[0], 1), String(w[0])], ['20 to 59', fixed(r[1], 1), String(w[1])], ['60 and over', fixed(r[2], 1), String(w[2])]] }, ask: 'What is the directly standardised death rate per 1,000?', answer: out, given: { w, r },
          slips: [{ value: (r[0] + r[1] + r[2]) / 3, say: 'That is the plain average. Weight each rate by the share of the standard population.' }],
          solution: [`${w.map((x, i) => `${fixed(x / 100, 2)} × ${fixed(r[i], 1)}`).join(' + ')} = ${fixed(out, 1)} per 1,000.`],
        };
      },
    },
    {
      id: 'indication', depth: 'intermediate', make: (d) => {
        const p = d.pick([[14, 8], [18, 11], [22, 13]]);
        const O = ['Doctors gave the new drug to sicker patients', 'The new drug kills patients', 'The study had too much power', 'The old drug was given blindly'];
        return { kind: 'choice', stem: `In hospital records ${p[0]}% of the patients on a new antibiotic died, against ${p[1]}% on the old one. In a randomised trial the two drugs had done equally well.`, ask: 'What is the most likely explanation of the records?', options: O, answer: O[0], solution: ['This is confounding by indication: the reason for choosing the drug also affects the outcome. Adjustment helps only as far as severity was recorded.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'collider', depth: 'advanced', make: (d) => {
        const [stem, why] = d.pick([
          ['Among patients admitted to hospital, diabetes and pneumonia seem to go together less often than expected. In the community there is no link between them.', 'Either disease can bring a person to hospital. Looking only at the admitted links two diseases that have nothing to do with each other (Berkson\'s bias).'],
          ['Among students admitted to a medical college by marks or by sports, those good at sports have lower marks. In the whole school there is no link.', 'Marks and sports each open the door. Among those let in, someone without the one must have the other.'],
          ['Among babies of low birth weight, those whose mothers smoked die less often than the others. Among all babies smoking raises the risk.', 'Low weight has many causes, some worse than smoking. Among small babies those of non-smokers are small for the worse reasons.'],
        ]);
        const O = ['The study looked only at people selected by a common effect of the two factors', 'A confounder was left out of the analysis', 'The outcome was measured badly', 'The sample was too small to show the true link'];
        return { kind: 'choice', stem, ask: 'What explains the difference?', options: O, answer: O[0], solution: [why, 'A common effect is called a collider. Selecting on it, or adjusting for it, creates a link that was not there.'] };
      },
    },
    {
      id: 'path', depth: 'advanced', make: (d) => {
        const k = d.pick([
          ['Age affects both exercise and heart disease. Exercise lowers body weight, and weight affects heart disease. Heart disease leads to a hospital visit.', 'Age alone', ['Age and body weight', 'Age, body weight and hospital visits', 'Nothing']],
          ['Poverty affects both the use of clean cooking gas and child pneumonia. Gas lowers smoke in the kitchen, and smoke affects pneumonia. Pneumonia leads to an antibiotic.', 'Poverty alone', ['Poverty and kitchen smoke', 'Poverty, kitchen smoke and antibiotics', 'Nothing']],
          ['Education of the mother affects both antenatal visits and birth weight. Visits lead to iron tablets, and these affect birth weight. Low weight leads to a stay in the special care unit.', 'Education of the mother alone', ['Education and iron tablets', 'Education, iron tablets and the special care unit', 'Nothing']],
        ]);
        const [stem, right, wrong] = k;
        return { kind: 'choice', stem, ask: 'What should be adjusted for, to see the total effect of the first factor on the disease?', options: [right, ...wrong], answer: right, solution: ['Draw the arrows. Adjust for what comes before both (the common cause), leave alone the steps between, and never adjust for a consequence of the disease.'] };
      },
    },
    {
      id: 'table-two', depth: 'advanced', make: (d) => {
        const or = d.pick([1.8, 2.1, 2.4]);
        const O = ['It is the effect of age apart from what runs through the other variables of the model, and it may be confounded', 'It is the total effect of age on tuberculosis', 'It is as well adjusted as the odds ratio of smoking', 'It proves that age causes tuberculosis'];
        return { kind: 'choice', stem: `A model built to study smoking and tuberculosis adjusts for age, diabetes and nutrition. The table also shows an adjusted odds ratio of ${or} for age, and the text calls age an independent risk factor.`, ask: 'How should the odds ratio of age be read?', options: O, answer: O[0], solution: ['The covariates were chosen to free one exposure, smoking, from confounding. They were not chosen for age, and some of them lie on its path. This is the Table 2 fallacy (Westreich and Greenland, 2013).'] };
      },
    },
    {
      id: 'e-value', depth: 'advanced', make: (d) => {
        const rr = d.num(1.3, 3.2, 1);
        return {
          kind: 'number', dp: 2, label: 'E-value', rel: 0.008, stem: `A cohort study finds a relative risk of ${fixed(rr, 1)} after adjustment. A reviewer asks about unmeasured confounding.`, ask: 'What is the E-value, RR + √[RR × (RR − 1)]?', answer: rr + Math.sqrt(rr * (rr - 1)), given: { rr },
          solution: [`${fixed(rr, 1)} + √(${fixed(rr, 1)} × ${fixed(rr - 1, 1)}) = ${fixed(rr + Math.sqrt(rr * (rr - 1)), 2)}.`, 'An unmeasured confounder would have to raise the risk by at least this ratio, and go with the exposure by at least this ratio, to explain the finding away by itself (VanderWeele and Ding, 2017).'],
        };
      },
    },
    {
      id: 'smr-limit', depth: 'advanced', make: (d) => {
        const o = d.pick([20, 25, 30, 36, 42, 50]), lo = chiSquare.ppf(0.025, 2 * o) / 2, hi = chiSquare.isf(0.025, 2 * o + 2) / 2, e = d.num(o * 0.55, o * 1.2, 1);
        return {
          kind: 'number', dp: 0, label: 'Lower limit (per cent)', rel: 0.012, stem: `${o} deaths were observed and ${fixed(e, 1)} expected. The exact 95% limits of a count of ${o} are ${fixed(lo, 1)} and ${fixed(hi, 1)}.`, ask: 'What is the lower 95% confidence limit of the SMR, as a percentage?', answer: (100 * lo) / e, given: { o, e },
          slips: [{ value: (100 * o) / e, say: 'That is the SMR itself.' }],
          solution: [`Expected deaths are treated as fixed, so divide the limits of the count by them: ${fixed(lo, 1)} ÷ ${fixed(e, 1)} × 100 = ${fixed((100 * lo) / e, 0)}. The upper limit is ${fixed((100 * hi) / e, 0)}, and the SMR ${fixed((100 * o) / e, 0)}.`],
        };
      },
    },
    {
      id: 'matched-broken', depth: 'advanced', make: (d) => {
        const n = d.pick([80, 100, 120]);
        const O = ['The odds ratio is drawn towards 1', 'The odds ratio is drawn away from 1', 'Nothing changes, because matching has removed the confounding', 'The study has to be repeated'];
        return { kind: 'choice', stem: `A case-control study matched ${n} cases one to one for age, sex and village, and then used an ordinary 2 × 2 table.`, ask: 'What does ignoring the matching do, as a rule?', options: O, answer: O[0], solution: ['Matching makes the controls resemble the cases, also in their exposure. The analysis has to undo that by keeping the pairs: McNemar\'s test or conditional logistic regression.'] };
      },
    },
    {
      id: 'propensity', depth: 'advanced', make: (d) => {
        const n = d.pick([14, 18, 22]);
        const O = ['Only for the confounders that were measured', 'For measured and unmeasured confounders alike', 'For chance, but not for confounding', 'For confounding by indication, whatever was recorded'];
        return { kind: 'choice', stem: `An analysis of hospital records matches patients on a propensity score built from ${n} variables, and the groups are well balanced.`, ask: 'What does this method account for?', options: O, answer: O[0], solution: ['A propensity score balances what went into it. It cannot do what randomisation does. It has the merit of showing where treated and untreated patients cannot be compared at all.'] };
      },
    },
    {
      id: 'scale', depth: 'advanced', make: (d) => {
        const [a, b, c, e] = d.pick([[2, 4, 10, 20], [1, 3, 10, 30], [3, 6, 15, 30]]);
        const O = ['No on the ratio scale, yes on the difference scale', 'Yes on both scales', 'No on both scales', 'Yes on the ratio scale, no on the difference scale'];
        return { kind: 'choice', keep: true, stem: `Without the exposure the risk is ${a}% in the young and ${c}% in the old. With it the risk is ${b}% and ${e}%.`, ask: 'Does age modify the effect?', options: O, answer: O[0], solution: [`Relative risk: ${b / a} in the young and ${e / c} in the old. Risk difference: ${b - a} and ${e - c} per 100.`, 'Effect modification depends on the scale, so name it. For deciding whom to protect first, the difference counts.'] };
      },
    },
  ],
};

export default STRATIFIED;
