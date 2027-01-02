/* Practice bank: regression. The models are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';

const LINES = [
  { who: 'children of 1 to 5 years', y: 'weight', yu: 'kg', x: 'age in months', one: 'month of age', xu: 'months', a: (d) => d.num(7.2, 8.8, 1), b: (d) => d.num(0.14, 0.21, 2), at: (d) => d.step(18, 54, 6), gap: (d) => d.pick([6, 12, 24]), dp: 1 },
  { who: 'adults of 30 to 70 years', y: 'systolic blood pressure', yu: 'mmHg', x: 'age in years', one: 'year of age', xu: 'years', a: (d) => d.int(94, 104), b: (d) => d.num(0.5, 0.9, 1), at: (d) => d.step(35, 65, 5), gap: (d) => d.pick([10, 15, 20]), dp: 1 },
  { who: 'pregnant women with a haemoglobin of 7 to 13 g/dL', y: 'birth weight', yu: 'g', x: 'haemoglobin in g/dL', one: 'g/dL of haemoglobin', xu: 'g/dL', a: (d) => d.step(1850, 2150, 50), b: (d) => d.step(50, 90, 5), at: (d) => d.int(8, 12), gap: (d) => d.pick([2, 3, 4]), dp: 0 },
];
/** 2100 as 2,100; smaller numbers as they are. */
const big = (v, dp = 0) => (Math.abs(v) >= 1000 ? count(Math.round(v)) : fixed(v, dp));
const MODELS = ['Linear regression', 'Logistic regression', 'Cox regression', 'Poisson regression'];
const OUTCOMES = [
  ['the birth weight in grams', 0, 'The outcome is a measurement. The slope is a difference between means.'],
  ['the haemoglobin after three months', 0, 'The outcome is a measurement. The slope is a difference between means.'],
  ['whether the patient died within 30 days', 1, 'The outcome is yes or no. The model gives odds ratios.'],
  ['whether a woman delivered at home', 1, 'The outcome is yes or no. The model gives odds ratios.'],
  ['the months until a relapse, with many patients still well when the study ends', 2, 'The outcome is a time, and for some it is only known that nothing had happened yet. The model gives hazard ratios.'],
  ['the time from diagnosis to death, with some patients alive today', 2, 'The outcome is a time, and for some it is only known that nothing had happened yet. The model gives hazard ratios.'],
  ['the number of episodes of diarrhoea of each child in a year', 3, 'The outcome is a count over a period. The model gives rate ratios.'],
  ['the number of falls of each resident during the time in a home for the elderly', 3, 'The outcome is a count over a period. The model gives rate ratios.'],
];

export const REGRESSION = {
  id: 'regression', stage: 'analyse', version: 1, title: 'Regression',
  lede: 'Reading slopes and odds ratios, saying what "adjusted" means, and seeing where a model goes wrong.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'predict', depth: 'basic', make: (d) => {
        const L = d.pick(LINES), a = L.a(d), b = L.b(d), x = L.at(d), out = a + b * x;
        return {
          kind: 'number', dp: L.dp, unit: L.yu, stem: `In ${L.who}, ${L.y} (${L.yu}) = ${a >= 1000 ? count(a) : a} + ${b} × ${L.x}.`, ask: `Which ${L.y} does the line predict at ${x} ${L.xu}?`, answer: out, given: { a, b, x },
          slips: [{ value: b * x, say: 'You left out the first number, the intercept.' }, { value: (a + b) * x, say: 'Multiply first, then add.' }],
          solution: [`${a >= 1000 ? count(a) : a} + ${b} × ${x} = ${big(out, L.dp)} ${L.yu}: the mean of people with this value. Single persons lie above and below it.`],
        };
      },
    },
    {
      id: 'change', depth: 'basic', make: (d) => {
        const L = d.pick(LINES), a = L.a(d), b = L.b(d), g = L.gap(d);
        return {
          kind: 'number', dp: L.dp, unit: L.yu, stem: `In ${L.who}, ${L.y} (${L.yu}) = ${a >= 1000 ? count(a) : a} + ${b} × ${L.x}.`, ask: `By how much does the predicted ${L.y} differ between two of them who are ${g} ${L.xu} apart?`, answer: b * g, given: { b, g },
          slips: [{ value: a + b * g, say: 'The intercept is the same for both, so it drops out of the difference.' }, { value: b, say: 'That is the difference for one unit.' }],
          solution: [`${b} × ${g} = ${fixed(b * g, L.dp)} ${L.yu}. The slope is the difference for one ${L.one}.`],
        };
      },
    },
    {
      id: 'slope', depth: 'basic', make: (d) => {
        const L = d.pick(LINES), b = L.b(d), a = L.a(d), Y = L.y[0].toUpperCase() + L.y.slice(1);
        const O = [`${Y} is higher by ${b} ${L.yu} for every ${L.one}`, `${Y} is ${b} ${L.yu} when the other variable is 0`, `The line explains ${b} of the variation in ${L.y}`, `One in ${fixed(1 / b, b > 1 ? 3 : 1)} people lies on the line`];
        return { kind: 'choice', stem: `In ${L.who}, ${L.y} (${L.yu}) = ${a >= 1000 ? count(a) : a} + ${b} × ${L.x}.`, ask: `What does the ${b} mean?`, options: O, answer: O[0], solution: [`It is the slope: the difference in mean ${L.y} between people who are one unit apart. The ${a >= 1000 ? count(a) : a} is the intercept, the value at 0, which often lies outside the data and means nothing.`] };
      },
    },
    {
      id: 'model', depth: 'basic', make: (d) => { const [o, k, why] = d.pick(OUTCOMES); return { kind: 'choice', keep: true, stem: `The outcome of a study is ${o}.`, ask: 'Which regression fits this outcome?', options: MODELS, answer: MODELS[k], solution: [why] }; },
    },
    {
      id: 'exp-b', depth: 'basic', make: (d) => {
        const b = d.num(0.3, 1.4, 2);
        return {
          kind: 'number', dp: 2, stem: `A logistic regression of oral cancer gives a coefficient of ${fixed(b, 2)} for tobacco use.`, ask: 'What is the odds ratio?', answer: Math.exp(b), given: { b },
          slips: [{ value: b, say: 'That is the coefficient, on the log scale. Take its exponential.' }, { value: 10 ** b, say: 'Use e, not 10: the logarithm in the model is the natural one.' }],
          solution: [`exp(${fixed(b, 2)}) = ${fixed(Math.exp(b), 2)}. A coefficient of 0 is an odds ratio of 1.`],
        };
      },
    },
    {
      id: 'read-or', depth: 'basic', make: (d) => {
        const [or, lo, hi] = d.pick([[0.55, 0.38, 0.79], [0.62, 0.44, 0.88], [0.7, 0.53, 0.93]]);
        const O = ['Lower odds of anaemia among takers of tablets who are alike in age and wealth', `Tablets prevented ${fixed(100 * (1 - or), 0)}% of all cases of anaemia`, `${fixed(100 * or, 0)}% of the women who took tablets had anaemia`, 'No link, because the odds ratio is below 1'];
        return { kind: 'choice', stem: `The odds ratio of anaemia in women who took iron tablets is ${or} (95% CI ${lo} to ${hi}), adjusted for age and wealth.`, ask: 'What does this figure say?', options: O, answer: O[0], solution: ['Compared with women of the same age and wealth who took none. The interval leaves out 1. Whether the tablets are the reason depends on what else sets these women apart.'] };
      },
    },
    {
      id: 'r-squared', depth: 'basic', make: (d) => {
        const r = d.num(0.18, 0.46, 2), p = fixed(100 * r, 0);
        const O = [`Age, BMI and salt together account for ${p}% of the variation in blood pressure`, `The model is right in ${p}% of the people`, `Blood pressure rises by ${p}% with the three factors`, `The other ${100 - Number(p)}% of the people were left out`];
        return { kind: 'choice', stem: `A linear regression of blood pressure on age, BMI and salt intake has R² = ${fixed(r, 2)}.`, ask: 'What does R² mean?', options: O, answer: O[0], solution: [`People still differ widely around the line. A low R² does not make a slope wrong, and a high one does not make it causal.`] };
      },
    },
    {
      id: 'outside', depth: 'basic', make: (d) => {
        const b = d.num(0.15, 0.2, 2), a = d.num(7.4, 8.6, 1), y = d.pick([12, 15, 20]);
        const O = ['The line says nothing about ages that were not studied', 'The intercept should have been left out', 'The age has to be squared first', 'Nothing: a straight line goes on for ever'];
        return { kind: 'choice', stem: `From children of 1 to 5 years a student gets weight = ${a} + ${b} × age in months. For the age of ${y} years he calculates ${fixed(a + b * 12 * y, 0)} kg.`, ask: 'What is wrong?', options: O, answer: O[0], solution: ['This is extrapolation. The points were close to a straight line between 1 and 5 years. Nobody has shown what happens beyond.'] };
      },
    },
    {
      id: 'residual', depth: 'basic', make: (d) => {
        const p = d.int(118, 150), o = p + d.pick([-14, -11, -8, -6, 7, 9, 12, 16]);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'mmHg', stem: `The regression line predicts a blood pressure of ${p} mmHg for a man. He has ${o} mmHg.`, ask: 'What is his residual, with its sign?', answer: o - p, given: { o, p },
          slips: [{ value: p - o, say: 'Observed minus predicted, in this order.' }],
          solution: [`${o} − ${p} = ${o - p < 0 ? '−' : ''}${Math.abs(o - p)} mmHg: he lies ${o > p ? 'above' : 'below'} the line. The line is the one with the smallest sum of squared residuals.`],
        };
      },
    },
    {
      id: 'zero-one', depth: 'basic', make: (d) => {
        const a = d.int(116, 126), b = d.int(4, 11);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'mmHg', stem: `Blood pressure = ${a} + ${b} × sex, where sex is 1 for men and 0 for women.`, ask: 'What is the mean blood pressure of the men?', answer: a + b, given: { a, b },
          slips: [{ value: a, say: 'That is the mean of the women.' }, { value: b, say: 'That is the difference between men and women.' }],
          solution: [`${a} + ${b} × 1 = ${a + b} mmHg. With one yes-or-no variable a regression gives the same difference, and the same p-value, as Student's t-test.`],
        };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'adjusted', depth: 'intermediate', make: (d) => {
        const [x, z, who] = d.pick([['alcohol', 'smoking', 'who smoke alike'], ['coffee', 'smoking', 'who smoke alike'], ['a mud floor', 'income', 'with the same income']]);
        const O = [`It compares people with and without ${x} ${who}`, `People with ${z === 'income' ? 'a low income' : 'the habit of smoking'} were left out`, `It is the joint effect of ${x} and ${z}`, `${z[0].toUpperCase()}${z.slice(1)} has no effect on the disease`];
        return { kind: 'choice', stem: `The odds ratio of ${x} for a disease is "adjusted for ${z}".`, ask: 'What does this mean?', options: O, answer: O[0], solution: [`The model holds ${z} still, as if the comparison were made within people alike in ${z} and then averaged. It can do this only for what was measured, and only as well as it was measured.`] };
      },
    },
    {
      id: 'per-ten', depth: 'intermediate', make: (d) => {
        const r = d.num(1.03, 1.08, 2);
        return {
          kind: 'number', dp: 2, rel: 0.008, stem: `In a logistic model of diabetes the odds ratio for age is ${fixed(r, 2)} per year.`, ask: 'What is the odds ratio for a difference of 10 years?', answer: r ** 10, given: { r },
          slips: [{ value: 1 + 10 * (r - 1), say: 'Odds ratios multiply. Raise the ratio to the tenth power.' }, { value: 10 * r, say: 'Odds ratios multiply. Raise the ratio to the tenth power.' }],
          solution: [`${fixed(r, 2)}¹⁰ = ${fixed(r ** 10, 2)}. An odds ratio close to 1 may be large when the unit is small, so always look at the unit.`],
        };
      },
    },
    {
      id: 'probability', depth: 'intermediate', make: (d) => {
        const b0 = -d.num(1.8, 3.2, 1), b1 = d.num(0.4, 1.1, 1), b2 = d.num(0.4, 1.1, 1), L = b0 + b1 + b2, p = 100 / (1 + Math.exp(-L));
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.8, stem: `ln(odds of a foot ulcer) = −${fixed(-b0, 1)} + ${fixed(b1, 1)} × smoker + ${fixed(b2, 1)} × neuropathy, with 1 for yes and 0 for no.`, ask: 'What risk does the model give a smoker with neuropathy?', answer: p, given: { b0, b1, b2 },
          slips: [{ value: 100 * Math.exp(L), say: 'Those are the odds. Risk = odds ÷ (1 + odds).' }, { value: 100 / (1 + Math.exp(-b0)), say: 'That is the risk of someone with neither.' }],
          solution: [`ln odds = ${L < 0 ? '−' : ''}${fixed(Math.abs(L), 1)}, so the odds are ${fixed(Math.exp(L), 3)}.`, `Risk = ${fixed(Math.exp(L), 3)} ÷ ${fixed(1 + Math.exp(L), 3)} = ${fixed(p, 0)}%.`],
        };
      },
    },
    {
      id: 'limits', depth: 'intermediate', make: (d) => {
        const b = d.num(0.4, 1.0, 2), se = d.num(0.14, 0.3, 2), lo = Math.exp(b - 1.96 * se), hi = Math.exp(b + 1.96 * se), low = d.yes();
        return {
          kind: 'number', dp: 2, rel: 0.01, stem: `The coefficient of tobacco in a logistic model is ${fixed(b, 2)}, with a standard error of ${fixed(se, 2)}.`, ask: `What is the ${low ? 'lower' : 'upper'} 95% confidence limit of the odds ratio?`, answer: low ? lo : hi, given: { b, se, low },
          slips: [{ value: low ? b - 1.96 * se : b + 1.96 * se, say: 'That is the limit of the coefficient. Take its exponential.' }, { value: Math.exp(b) + (low ? -1.96 : 1.96) * se, say: 'Work out the limits on the log scale first, and take the exponential last.' }],
          solution: [`exp(${fixed(b, 2)} ${low ? '−' : '+'} 1.96 × ${fixed(se, 2)}) = ${fixed(low ? lo : hi, 2)}. The odds ratio is ${fixed(Math.exp(b), 2)} (95% CI ${fixed(lo, 2)} to ${fixed(hi, 2)}).`],
        };
      },
    },
    {
      id: 'events', depth: 'intermediate', make: (d) => {
        const n = d.step(200, 900, 50), rare = d.yes(), e = rare ? d.int(31, Math.round(0.3 * n)) : n - d.int(31, Math.round(0.25 * n)), least = Math.min(e, n - e), out = Math.floor(least / 10);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'variables', stem: `${n} patients are studied, and ${e} of them ${rare ? 'have a complication' : 'are cured'}.`, ask: 'By the rule of thumb of ten events for each variable, how many variables may a logistic model have at most?', answer: out, given: { n, e },
          slips: [{ value: Math.floor(n / 10), say: 'That counts all patients. The smaller of the two groups decides.' }, ...(rare ? [] : [{ value: Math.floor(e / 10), say: 'Most patients have this outcome, so those without it are the smaller group, and they decide.' }])],
          solution: [`The smaller group has ${least} people: ${least} ÷ 10 gives ${out}.`, 'The rule is rough, and the evidence for it is weak (van Smeden and colleagues, 2016). It keeps you from the worst mistakes.'],
        };
      },
    },
    {
      id: 'dummies', depth: 'intermediate', make: (d) => {
        const [v, k] = d.pick([['education in 5 levels', 5], ['social class in 5 levels', 5], ['the season in 4 levels', 4], ['the block of residence, one of 6', 6], ['the blood group, one of 4', 4]]);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'variables', stem: `A regression model is to hold ${v}, as categories.`, ask: 'How many yes-or-no (dummy) variables does this take?', answer: k - 1, given: { k },
          slips: [{ value: k, say: 'One category stays out: it is the reference with which the others are compared.' }, { value: 1, say: 'A single number would say that the step between neighbouring categories is always the same.' }],
          solution: [`${k} − 1 = ${k - 1}. The category that stays out is the reference. Choose a large one that makes sense to compare with.`],
        };
      },
    },
    {
      id: 'reference', depth: 'intermediate', make: (d) => {
        const a = d.num(2.1, 3.4, 1), b = d.num(1.3, 1.9, 1), g = d.yes() ? 1 : 0;
        return {
          kind: 'number', dp: 2, stem: `Against graduates, the odds ratio of anaemia is ${fixed(a, 1)} for women without schooling and ${fixed(b, 1)} for women with primary school. Now women without schooling become the reference.`, ask: `What is the odds ratio of ${g ? 'graduates' : 'women with primary school'}?`, answer: (g ? 1 : b) / a, given: { a, b, g },
          slips: g ? [{ value: a, say: 'The comparison is turned round, so the ratio is turned over.' }] : [{ value: b, say: 'That compares them with graduates.' }, { value: a / b, say: 'The other way round: primary school against no schooling.' }],
          solution: [g ? `1 ÷ ${fixed(a, 1)} = ${fixed(1 / a, 2)}.` : `${fixed(b, 1)} ÷ ${fixed(a, 1)} = ${fixed(b / a, 2)}.`, 'The model is the same; only the point of comparison has moved.'],
        };
      },
    },
    {
      id: 'collinear', depth: 'intermediate', make: (d) => {
        const v = d.pick([['weight, waist and BMI', 'diabetes'], ['income, assets and land', 'stunting'], ['systolic, diastolic and mean blood pressure', 'stroke']]);
        const O = ['They carry much the same information, so their separate effects cannot be told apart', `None of the three has anything to do with ${v[1]}`, 'The sample is too large for a regression', 'The outcome is not normally distributed'];
        return { kind: 'choice', stem: `A model of ${v[1]} holds ${v[0]}. Each has p > 0.3, yet the model as a whole has p < 0.001. The variance inflation factors lie between ${d.pick([8, 9, 11])} and ${d.pick([14, 17, 21])}.`, ask: 'What is going on?', options: O, answer: O[0], solution: ['This is collinearity. Keep the one that answers your question, or combine them into one index. For a confounder that is only adjusted for, it does no harm.'] };
      },
    },
    {
      id: 'normal', depth: 'intermediate', make: (d) => {
        const n = d.pick([80, 150, 400]);
        const O = ['The residuals: what is left after the model', 'The outcome, before anything else is done', 'Each of the explanatory variables', 'All variables, or a transformation is needed'];
        return { kind: 'choice', stem: `A linear regression is planned in ${n} adults. A colleague tests every variable for normality first.`, ask: 'What should be roughly normal?', options: O, answer: O[0], solution: ['Explanatory variables may have any shape; sex is not normal either. Plot the residuals against the predicted values. In a large sample even their shape matters little, and an uneven spread matters more.'] };
      },
    },
    {
      id: 'units', depth: 'intermediate', make: (d) => {
        const b = d.num(0.012, 0.024, 3), k = d.pick([5, 10]);
        return {
          kind: 'number', dp: 0, unit: 'g', stem: `Birth weight rises by ${fixed(b, 3)} kg for each centimetre of the mother's height.`, ask: `How many grams is this for ${k} cm?`, answer: 1000 * b * k, given: { b, k },
          slips: [{ value: 1000 * b, say: 'That is for one centimetre.' }, { value: b * k, say: 'That is in kilograms.' }],
          solution: [`${fixed(b, 3)} × 1,000 × ${k} = ${fixed(1000 * b * k, 0)} g. Choose units that give the reader a figure to picture.`],
        };
      },
    },
    {
      id: 'words', depth: 'intermediate', make: (d) => {
        const n = d.pick([5, 6, 8]);
        const O = ['Multivariable regression', 'Multivariate regression', 'Univariate regression', 'Bivariate correlation'];
        return { kind: 'choice', stem: `A model has one outcome, hypertension, and ${n} explanatory variables.`, ask: 'What is it called?', options: O, answer: O[0], solution: ['Multivariable: several explanatory variables. Multivariate: several outcomes at once. Many papers mix the two up (Hidalgo and Goodman, 2013).'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'cut', depth: 'advanced', make: (d) => {
        const v = d.pick(['Age', 'BMI', 'Haemoglobin']);
        const O = ['Information is lost, about as much as a third of the participants', 'Nothing: two groups are easier to read', `Confounding by ${v === 'BMI' ? v : v.toLowerCase()} is removed completely`, 'The power rises, because the groups are equal in size'];
        return { kind: 'choice', stem: `${v} was measured exactly. Before the regression it is cut at the median into "low" and "high".`, ask: 'What does the cut do?', options: O, answer: O[0], solution: ['For a normal variable a cut at the median keeps 64% of the information (2 ÷ π). It also leaves confounding behind within the halves, and treats people just below and just above the cut as different (Altman and Royston, 2006). Keep the measurement.'] };
      },
    },
    {
      id: 'interaction', depth: 'advanced', make: (d) => {
        const b1 = d.num(0.4, 0.8, 1), b2 = d.num(0.3, 0.7, 1), b3 = d.num(0.3, 0.7, 1);
        return {
          kind: 'number', dp: 2, stem: `ln(odds of a stroke) = −4.0 + ${fixed(b1, 1)} × smoker + ${fixed(b2, 1)} × diabetic + ${fixed(b3, 1)} × smoker × diabetic.`, ask: 'What is the odds ratio of smoking among people with diabetes?', answer: Math.exp(b1 + b3), given: { b1, b2, b3 },
          slips: [{ value: Math.exp(b1), say: 'That is the odds ratio among people without diabetes.' }, { value: Math.exp(b3), say: 'That is the factor by which the two odds ratios differ.' }, { value: Math.exp(b1 + b2 + b3), say: 'That compares diabetic smokers with people who have neither.' }],
          solution: [`With diabetic = 1, smoking adds ${fixed(b1, 1)} + ${fixed(b3, 1)} = ${fixed(b1 + b3, 1)}: exp(${fixed(b1 + b3, 1)}) = ${fixed(Math.exp(b1 + b3), 2)}. Without diabetes it is ${fixed(Math.exp(b1), 2)}.`],
        };
      },
    },
    {
      id: 'stepwise', depth: 'advanced', make: (d) => {
        const k = d.pick([18, 24, 30]), n = d.pick([150, 180, 220]);
        const O = ['Its p-values and intervals look better than they are, and another sample would give another model', 'It keeps too many confounders', 'It is slower than putting all variables in', 'Nothing, since the computer decides without prejudice'];
        return { kind: 'choice', stem: `From ${k} candidate variables in ${n} patients the software keeps the six with p < 0.05, step by step.`, ask: 'What is wrong with the final model?', options: O, answer: O[0], solution: ['The choice was made with the same data that the p-values are worked out from. Confounders with p = 0.08 are thrown out, and chance findings stay (Heinze and colleagues, 2018). Choose the variables from what is known, before the analysis.'] };
      },
    },
    {
      id: 'purpose', depth: 'advanced', make: (d) => {
        const [x, y] = d.pick([['distance to the hospital', 'home delivery'], ['a joint family', 'incomplete immunisation'], ['cooking on firewood', 'pneumonia in children']]);
        const O = [`Factors that affect both ${x} and ${y}, chosen beforehand`, 'All factors with p < 0.05 in a separate test', 'The factors that raise the AUC the most', 'Every factor in the questionnaire'];
        return { kind: 'choice', stem: `A study asks how far ${x} raises the risk of ${y}.`, ask: 'Which other variables belong in the model?', options: O, answer: O[0], solution: ['The aim is one effect, free of confounding, so think of common causes. A model that is to predict may take whatever predicts. The two aims need two models.'] };
      },
    },
    {
      id: 'clusters', depth: 'advanced', make: (d) => {
        const s = d.pick([8, 10, 12]), m = d.pick([50, 60, 80]);
        const O = ['The standard errors are too small, because pupils of one school resemble each other', 'The coefficients have the wrong sign', `${count(s * m)} pupils are too few`, 'Nothing: the pupils were measured one by one'];
        return { kind: 'choice', stem: `A nutrition programme runs in ${s / 2} schools and not in ${s / 2} others. An ordinary regression is run on ${count(s * m)} pupils, ${m} from each school.`, ask: 'What is the main problem?', options: O, answer: O[0], solution: [`The programme varies between ${s} schools, so there are ${s} independent units and not ${count(s * m)}. Use a mixed model or robust methods made for few clusters.`] };
      },
    },
    {
      id: 'u-shape', depth: 'advanced', make: (d) => {
        const O = ['A straight line cannot follow a curve: use a spline, or a few groups fixed beforehand', 'BMI has no effect on mortality', 'The sample is too small to find a line', 'BMI should be left out of the model'];
        return { kind: 'choice', stem: `Mortality is high in very thin people, lowest at a BMI of about ${d.pick([22, 23, 24])}, and high again in very obese people. A model with BMI as one straight term gives an odds ratio of 1.01 per unit (95% CI 0.98 to 1.04).`, ask: 'How should this result be read?', options: O, answer: O[0], solution: ['The fall on the left and the rise on the right cancel out. Plot the outcome against each measurement before you trust a straight term.'] };
      },
    },
    {
      id: 'log-outcome', depth: 'advanced', make: (d) => {
        const b = d.num(0.2, 0.7, 2);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.8, stem: `In a linear regression the outcome is the natural logarithm of the cost of a hospital stay. The coefficient of surgery is ${fixed(b, 2)}.`, ask: 'By what percentage is the cost higher with surgery?', answer: 100 * (Math.exp(b) - 1), given: { b },
          slips: [{ value: 100 * b, say: 'That holds only for small coefficients. Take the exponential, then subtract 1.' }, { value: 100 * Math.exp(b), say: 'Subtract 1: the ratio still contains the cost without surgery.' }],
          solution: [`exp(${fixed(b, 2)}) = ${fixed(Math.exp(b), 2)}: the geometric mean of the cost is ${fixed(100 * (Math.exp(b) - 1), 0)}% higher.`],
        };
      },
    },
    {
      id: 'separation', depth: 'advanced', make: (d) => {
        const k = d.pick([7, 9, 11]);
        const O = ['Everybody with the factor had the outcome, so the model finds no finite value', 'The factor is the strongest cause ever found', 'The sample is too large', 'The factor was measured with error'];
        return { kind: 'choice', stem: `All ${k} patients who came more than a day late had a perforation. The logistic model prints an odds ratio of ${d.pick(['3,482', '18,650', '91,204'])} for coming late, with a 95% CI from 0 to infinity.`, ask: 'What has happened?', options: O, answer: O[0], solution: ['This is separation. Report the counts, and use an exact method or Firth\'s correction if you need a model. Dropping the variable would hide the strongest finding.'] };
      },
    },
    {
      id: 'adjusted-r2', depth: 'advanced', make: (d) => {
        const n = d.step(30, 60, 5), k = d.int(8, 14), r2 = d.num(0.45, 0.7, 2), out = 1 - ((1 - r2) * (n - 1)) / (n - k - 1);
        return {
          kind: 'number', dp: 2, tol: 0.008, stem: `A linear model with ${k} explanatory variables in ${n} patients has R² = ${fixed(r2, 2)}.`, ask: 'What is the adjusted R², 1 − (1 − R²)(n − 1) ÷ (n − k − 1)?', answer: out, given: { n, k, r2 },
          slips: [{ value: 1 - ((1 - r2) * (n - 1)) / (n - k), say: 'The divisor is n − k − 1: the intercept costs one as well.' }],
          solution: [`1 − ${fixed(1 - r2, 2)} × ${n - 1} ÷ ${n - k - 1} = ${fixed(out, 2)}. R² rises with every variable, useful or not. With so many variables for ${n} patients the model will do worse in new ones.`],
        };
      },
    },
    {
      id: 'complete', depth: 'advanced', make: (d) => {
        const k = d.pick([6, 8, 10, 12]), m = d.pick([3, 4, 5, 8]), out = 100 * (1 - m / 100) ** k;
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.8, stem: `A model has ${k} variables. Each is missing in ${m}% of the participants, independently of the others. The software leaves out everybody with a gap.`, ask: 'What share of the participants does it use?', answer: out, given: { k, m },
          slips: [{ value: 100 - k * m, say: 'The gaps overlap in some people. Multiply the shares that are complete.' }, { value: 100 - m, say: 'That is for one variable.' }],
          solution: [`${fixed(1 - m / 100, 2)} to the power ${k} = ${fixed(out, 0)}%. Say how many were left out and how they differ, and consider multiple imputation.`],
        };
      },
    },
  ],
};

export default REGRESSION;
