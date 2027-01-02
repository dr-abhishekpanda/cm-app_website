/* Practice bank: diagnostic accuracy. The studies are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';

const NAMES = { se: 'Sensitivity', sp: 'Specificity', ppv: 'Positive predictive value', npv: 'Negative predictive value' };
const MEAN = {
  se: 'Among those who have the disease, the share with a positive test.', sp: 'Among those who do not have the disease, the share with a negative test.',
  ppv: 'Among those with a positive test, the share who have the disease.', npv: 'Among those with a negative test, the share who do not have the disease.',
};
/** A test against the reference standard: tp, fp, fn, tn. */
const study = (d) => { const D = d.step(60, 160, 10), H = d.step(140, 400, 20), tp = Math.round(D * d.num(0.72, 0.95, 2)), tn = Math.round(H * d.num(0.78, 0.96, 2)); return { tp, fn: D - tp, fp: H - tn, tn, D, H }; };
const show = (t) => ({ columns: ['Test', 'Disease', 'No disease', 'Total'], rows: [['Positive', t.tp, t.fp, t.tp + t.fp], ['Negative', t.fn, t.tn, t.fn + t.tn], ['Total', t.D, t.H, t.D + t.H]].map((r) => r.map(String)) });
const four = (t) => ({ se: (100 * t.tp) / t.D, sp: (100 * t.tn) / t.H, ppv: (100 * t.tp) / (t.tp + t.fp), npv: (100 * t.tn) / (t.tn + t.fn) });
const SENTENCES = [
  ['Of 100 patients with sputum-positive tuberculosis, a chest radiograph is abnormal in 92.', 'se'], ['A dengue test is positive in 88 of 100 patients proved to have dengue.', 'se'],
  ['A malaria test is negative in 97 of 100 people without malaria.', 'sp'], ['Of 100 healthy blood donors, 99 have a non-reactive hepatitis B test.', 'sp'],
  ['Of 100 women with a positive screening test, 12 turn out to have cancer of the cervix.', 'ppv'], ['Of 100 children with a positive tuberculin test in a survey, 34 have tuberculosis.', 'ppv'],
  ['Of 100 newborns with a normal hearing test, all but one hear well.', 'npv'], ['Of 100 patients with a normal troponin, 98 have had no heart attack.', 'npv'],
];
const pct = (x, k = 1) => `${fixed(x, k)}%`;

export const DIAGNOSTIC = {
  id: 'diagnostic', stage: 'analyse', version: 1, title: 'Diagnostic Accuracy',
  lede: 'Sensitivity, specificity and predictive values, what prevalence does to them, likelihood ratios and ROC curves.',
  items: [
    /* ------------------------------------------------------------ basic */
    { id: 'name', depth: 'basic', make: (d) => { const [stem, k] = d.pick(SENTENCES); return { kind: 'choice', keep: true, stem, ask: 'Which measure is this?', options: Object.values(NAMES), answer: NAMES[k], solution: [MEAN[k], k === 'se' || k === 'sp' ? 'It starts from the truth and looks at the test.' : 'It starts from the result of the test and looks at the truth, as a doctor does.'] }; } },
    {
      id: 'accuracy', depth: 'basic', make: (d) => {
        const t = study(d), v = four(t), k = d.pick(['se', 'sp']);
        return {
          kind: 'number', dp: 1, unit: '%', stem: 'A rapid test is compared with culture:', table: show(t), ask: `What is the ${NAMES[k].toLowerCase()} of the test?`, answer: v[k], given: { ...t, k },
          slips: [{ value: v[k === 'se' ? 'ppv' : 'npv'], say: `That is the ${NAMES[k === 'se' ? 'ppv' : 'npv'].toLowerCase()}: you divided by a row total. Divide by the total of the column.` }, { value: v[k === 'se' ? 'sp' : 'se'], say: `That is the ${NAMES[k === 'se' ? 'sp' : 'se'].toLowerCase()}.` }],
          solution: [`${MEAN[k]}`, k === 'se' ? `${t.tp} ÷ ${t.D} = ${pct(v.se)}.` : `${t.tn} ÷ ${t.H} = ${pct(v.sp)}.`],
        };
      },
    },
    {
      id: 'predictive', depth: 'basic', make: (d) => {
        const t = study(d), v = four(t), k = d.pick(['ppv', 'npv']);
        return {
          kind: 'number', dp: 1, unit: '%', stem: 'A rapid test is compared with culture in patients of a clinic:', table: show(t), ask: `What is the ${NAMES[k].toLowerCase()} in this clinic?`, answer: v[k], given: { ...t, k },
          slips: [{ value: v[k === 'ppv' ? 'se' : 'sp'], say: `That is the ${NAMES[k === 'ppv' ? 'se' : 'sp'].toLowerCase()}: you divided by a column total. Start from those with this result, the row.` }],
          solution: [MEAN[k], k === 'ppv' ? `${t.tp} ÷ ${t.tp + t.fp} = ${pct(v.ppv)}.` : `${t.tn} ÷ ${t.tn + t.fn} = ${pct(v.npv)}.`, 'It holds for this clinic. Where the disease is rarer or more common, the figure is another.'],
        };
      },
    },
    {
      id: 'elsewhere', depth: 'basic', make: (d) => {
        const O = ['The positive predictive value falls and the negative one rises', 'The positive predictive value rises and the negative one falls', 'Both rise', 'Neither changes, because it is the same test'];
        const to = d.yes();
        return { kind: 'choice', stem: to ? 'A test developed in a referral hospital, where 40% of patients have the disease, is now used in villages, where 2% have it.' : 'A test for tuberculosis worked well in a chest clinic. It is now to be used on all adults of a district.', ask: 'What happens to the predictive values, if sensitivity and specificity stay the same?', options: O, answer: O[0], solution: ['With few sick people, most positives come from the many healthy ones. A negative result, on the other hand, is nearly always right.'] };
      },
    },
    {
      id: 'purpose', depth: 'basic', make: (d) => {
        const [stem, k, why] = d.pick([
          ['A blood bank tests every unit for HIV.', 'High sensitivity', 'A missed infection would harm a patient. A false alarm costs one unit of blood.'],
          ['A district wants to find every child with sickle cell disease, and will confirm each positive test by HPLC.', 'High sensitivity', 'The first test must not miss children. HPLC will sort out the false alarms.'],
          ['A test decides whether a patient has an operation that removes the stomach.', 'High specificity', 'A false positive would cost a healthy person an organ.'],
          ['A positive result will put a patient on toxic treatment for multidrug-resistant tuberculosis for months.', 'High specificity', 'A false positive would mean months of harm for nothing.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'Which quality matters most here?', options: ['High sensitivity', 'High specificity', 'High prevalence', 'Low cost'], answer: k, solution: [why] };
      },
    },
    {
      id: 'cut', depth: 'basic', make: (d) => {
        const [a, b] = d.pick([[126, 110], [140, 120], [200, 160]]);
        const O = ['Sensitivity rises and specificity falls', 'Sensitivity falls and specificity rises', 'Both rise', 'Both fall'];
        return { kind: 'choice', stem: `The cut-off of a blood sugar test for diabetes is lowered from ${a} to ${b} mg/dL.`, ask: 'What happens?', options: O, answer: O[0], solution: ['More people test positive: more of those with diabetes, and more of those without. Every cut-off trades one kind of mistake against the other.'] };
      },
    },
    {
      id: 'false-alarms', depth: 'basic', make: (d) => {
        const N = d.pick([10000, 20000, 50000]), p = d.pick([0.5, 1, 2]), sp = d.pick([95, 97, 98]), H = N * (1 - p / 100), fp = H * (1 - sp / 100);
        return {
          kind: 'number', dp: 0, unit: 'people', label: 'False positives', rel: 0.004, tol: 1, stem: `${count(N)} adults are screened for a disease that ${p}% of them have. The specificity of the test is ${sp}%.`, ask: 'How many people without the disease will have a positive test?', answer: fp, given: { N, p, sp },
          slips: [{ value: N * (1 - sp / 100), say: 'Take the people with the disease out first: specificity concerns those without it.' }, { value: (H * sp) / 100, say: 'That is the number with a true negative test.' }],
          solution: [`Without the disease: ${count(N)} × ${fixed(1 - p / 100, 3)} = ${count(H)}. Of these ${100 - sp}% test positive: ${count(fp)}.`, `Only ${count((N * p) / 100)} people have the disease at all.`],
        };
      },
    },
    {
      id: 'overall', depth: 'basic', make: (d) => {
        const p = d.pick([1, 2, 3]);
        const O = ['No: calling everybody healthy would do as well', `Yes: ${100 - p}% is higher than most tests reach`, 'Yes, if the sample was large', 'No: accuracy must be 100%'];
        return { kind: 'choice', stem: `A disease affects ${p}% of the people tested. An app that reads photographs claims an accuracy of ${100 - p}%.`, ask: 'Is this a good result?', options: O, answer: O[0], solution: [`"Healthy" for everybody is right in ${100 - p}% of people and finds nobody. For a rare disease ask for the sensitivity and the specificity.`] };
      },
    },
    {
      id: 'missed', depth: 'basic', make: (d) => {
        const D = d.step(120, 600, 20), se = d.pick([75, 80, 85, 90, 95]);
        return {
          kind: 'number', dp: 0, unit: 'children', label: 'Children missed', tol: 0.6, rel: 0.003, stem: `A district has ${D} children with sickle cell disease. The screening test has a sensitivity of ${se}%, and all children are tested.`, ask: 'How many children with the disease will the test miss?', answer: (D * (100 - se)) / 100, given: { D, se },
          slips: [{ value: (D * se) / 100, say: 'That is the number it finds.' }],
          solution: [`${100 - se}% of ${D} = ${fixed((D * (100 - se)) / 100, 0)}. These children go home with a false all-clear.`],
        };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'bayes', depth: 'intermediate', make: (d) => {
        const se = d.pick([80, 85, 90, 95]), sp = d.pick([90, 92, 95, 97]), p = d.pick([1, 2, 3, 5, 8, 10]), tp = se * p, fp = (100 - sp) * (100 - p), out = (100 * tp) / (tp + fp);
        return {
          kind: 'number', dp: 1, unit: '%', rel: 0.012, stem: `A test has a sensitivity of ${se}% and a specificity of ${sp}%. It is used where ${p}% of people have the disease.`, ask: 'What is the positive predictive value?', answer: out, given: { se, sp, p },
          slips: [{ value: se, say: 'That is the sensitivity. Work it out for 10,000 people.' }],
          solution: [`In 10,000 people ${count(100 * p)} have the disease and ${count(tp)} of them test positive. Of the other ${count(10000 - 100 * p)}, ${count(fp)} test positive.`, `${count(tp)} ÷ (${count(tp)} + ${count(fp)}) = ${pct(out)}.`],
        };
      },
    },
    {
      id: 'lr-plus', depth: 'intermediate', make: (d) => {
        const se = d.pick([72, 80, 84, 90, 95]), sp = d.pick([80, 85, 90, 92, 95]);
        return {
          kind: 'number', dp: 1, label: 'LR+', rel: 0.01, stem: `A test has a sensitivity of ${se}% and a specificity of ${sp}%.`, ask: 'What is the likelihood ratio of a positive result?', answer: se / (100 - sp), given: { se, sp },
          slips: [{ value: se / sp, say: 'Divide by the false positives, 1 − specificity.' }],
          solution: [`Sensitivity ÷ (1 − specificity) = ${se} ÷ ${100 - sp} = ${fixed(se / (100 - sp), 1)}: a positive result is ${fixed(se / (100 - sp), 1)} times as likely in a person with the disease as in one without.`],
        };
      },
    },
    {
      id: 'lr-minus', depth: 'intermediate', make: (d) => {
        const se = d.pick([80, 85, 90, 95]), sp = d.pick([70, 80, 85, 90, 95]);
        return {
          kind: 'number', dp: 2, label: 'LR−', rel: 0.01, stem: `A test has a sensitivity of ${se}% and a specificity of ${sp}%.`, ask: 'What is the likelihood ratio of a negative result?', answer: (100 - se) / sp, given: { se, sp },
          slips: [{ value: sp / (100 - se), say: 'That is upside down.' }, { value: (100 - sp) / se, say: 'Put the missed patients on top: 1 − sensitivity.' }],
          solution: [`(1 − sensitivity) ÷ specificity = ${100 - se} ÷ ${sp} = ${fixed((100 - se) / sp, 2)}. The closer to 0, the better a negative result rules the disease out.`],
        };
      },
    },
    {
      id: 'post-test', depth: 'intermediate', make: (d) => {
        const p = d.pick([10, 15, 20, 25, 30, 40, 50]), lr = d.pick([2, 3, 4, 6, 8, 10, 12, 0.1, 0.2, 0.3]), o = (p / (100 - p)) * lr;
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, rel: 0.012, stem: `Before the test a doctor puts the probability of the disease at ${p}%. The result has a likelihood ratio of ${lr}.`, ask: 'What is the probability after the test?', answer: (100 * o) / (1 + o), given: { p, lr },
          slips: [{ value: p * lr, say: 'A likelihood ratio multiplies the odds, not the probability.' }],
          solution: [`Odds before: ${p} ÷ ${100 - p} = ${fixed(p / (100 - p), 3)}. Odds after: × ${lr} = ${fixed(o, 3)}.`, `Probability after: ${fixed(o, 3)} ÷ (1 + ${fixed(o, 3)}) = ${pct((100 * o) / (1 + o), 0)}.`],
        };
      },
    },
    {
      id: 'auc', depth: 'intermediate', make: (d) => {
        const a = d.pick([0.72, 0.79, 0.84, 0.88, 0.91]);
        const O = [`A patient with the disease scores higher than one without it in ${fixed(100 * a, 0)}% of such pairs`, `The test is right in ${fixed(100 * a, 0)}% of patients`, `${fixed(100 * a, 0)}% of patients with the disease test positive`, `The disease is present in ${fixed(100 * a, 0)}% of those with a positive test`];
        return { kind: 'choice', stem: `The area under the ROC curve (AUC) of a score for sepsis is ${a}.`, ask: 'What does this mean?', options: O, answer: O[0], solution: ['Take one patient with sepsis and one without, at random: the AUC is the chance that the score puts them in the right order. A value of 0.50 is a coin toss. It says nothing about any one cut-off.'] };
      },
    },
    {
      id: 'youden', depth: 'intermediate', make: (d) => {
        let c, best;
        do { // one cut-off has to stand out
          c = [[6, d.int(92, 97), d.int(44, 66)], [8, d.int(82, 90), d.int(64, 78)], [10, d.int(68, 80), d.int(78, 88)], [12, d.int(50, 66), d.int(91, 97)]];
          best = [...c].sort((x, y) => y[1] + y[2] - (x[1] + x[2]));
        } while (best[0][1] + best[0][2] - best[1][1] - best[1][2] < 3);
        best = best[0];
        return {
          kind: 'choice', keep: true, stem: 'A score is tried at four cut-offs:', table: { columns: ['Cut-off', 'Sensitivity (%)', 'Specificity (%)'], rows: c.map((r) => [`${r[0]} or more`, String(r[1]), String(r[2])]) }, ask: 'Which cut-off has the highest Youden index?', options: c.map((r) => `${r[0]} or more`), answer: `${best[0]} or more`,
          solution: [`Youden's index is sensitivity + specificity − 100: ${c.map((r) => r[1] + r[2] - 100).join(', ')}. It counts a missed patient and a false alarm as equally bad. Where they are not, choose the cut-off by its consequences.`],
        };
      },
    },
    {
      id: 'spectrum', depth: 'intermediate', make: (d) => {
        const a = d.pick([96, 97, 98]);
        const O = ['Too high, because the easy cases in between were left out', 'Too low, because the patients were very ill', 'Right, because the diagnosis was certain in both groups', 'Impossible to calculate'];
        return { kind: 'choice', stem: `A new test for liver cirrhosis is tried on 60 patients with advanced cirrhosis and 60 healthy students. Its sensitivity is ${a}% and its specificity ${a + 1}%.`, ask: 'What will these figures be, compared with use in a clinic?', options: O, answer: O[0], solution: ['Advanced disease and perfect health are easy to tell apart. In a clinic there are early cases and patients with other liver diseases. This is spectrum bias; test everybody in whom the disease is suspected, one after the other.'] };
      },
    },
    {
      id: 'verified', depth: 'intermediate', make: (d) => {
        const n = d.pick([10, 15, 20]);
        const O = ['Sensitivity looks too high and specificity too low', 'Sensitivity looks too low and specificity too high', 'Both look too low', 'Neither is affected'];
        return { kind: 'choice', stem: `All patients with a positive stress test have an angiography, but only ${n}% of those with a negative one. The accuracy is worked out from the patients who had an angiography.`, ask: 'What does this do to the results?', options: O, answer: O[0], solution: ['Most patients whom the test missed never had the angiography and are not in the table, so the sensitivity rises. The true negatives are missing too, so the specificity falls. This is partial verification bias.'] };
      },
    },
    {
      id: 'interval', depth: 'intermediate', make: (d) => {
        const n = d.pick([10, 12, 15]);
        const O = [`The sensitivity rests on ${n} patients, so its confidence interval is wide`, 'The specificity is unreliable', 'The sample is too large for a chi-square test', 'The prevalence is too low for a predictive value'];
        return { kind: 'choice', stem: `A study tests 600 people, of whom ${n} have the disease. All ${n} test positive, and the paper reports a sensitivity of 100%.`, ask: 'What should worry the reader most?', options: O, answer: O[0], solution: [`With ${n} of ${n} positive the lower 95% limit is about ${fixed(100 * 0.025 ** (1 / n), 0)}% (exact). The number of people with the disease decides how well the sensitivity is known.`] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'dor', depth: 'advanced', make: (d) => {
        const se = d.pick([80, 85, 90]), sp = d.pick([80, 90, 95]);
        return {
          kind: 'number', dp: 0, label: 'Diagnostic odds ratio', rel: 0.012, stem: `A test has a sensitivity of ${se}% and a specificity of ${sp}%.`, ask: 'What is its diagnostic odds ratio?', answer: (se * sp) / ((100 - se) * (100 - sp)), given: { se, sp },
          solution: [`(${se} × ${sp}) ÷ (${100 - se} × ${100 - sp}) = ${fixed((se * sp) / ((100 - se) * (100 - sp)), 0)}, which is also LR+ ÷ LR−.`, 'It sums the test up in one number and is handy for meta-analysis. It cannot tell a sensitive test from a specific one.'],
        };
      },
    },
    {
      id: 'chain', depth: 'advanced', make: (d) => {
        const p = d.pick([5, 10, 15, 20]), l1 = d.pick([3, 4, 5]), l2 = d.pick([4, 6, 8]), o = (p / (100 - p)) * l1 * l2;
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, rel: 0.012, stem: `The probability of the disease is ${p}% before testing. Two different tests are both positive, with likelihood ratios of ${l1} and ${l2}, and their errors are independent of each other.`, ask: 'What is the probability now?', answer: (100 * o) / (1 + o), given: { p, l1, l2 },
          slips: [{ value: (100 * (p / (100 - p)) * l1) / (1 + (p / (100 - p)) * l1), say: 'That is the probability after the first test. The second goes on from there.' }],
          solution: [`Odds: ${fixed(p / (100 - p), 3)} × ${l1} × ${l2} = ${fixed(o, 2)}, a probability of ${pct((100 * o) / (1 + o), 0)}.`, 'If both tests tend to go wrong in the same patients, the second adds less than this.'],
        };
      },
    },
    {
      id: 'net-benefit', depth: 'advanced', make: (d) => {
        const n = d.pick([200, 400, 500]), tp = Math.round(n * d.num(0.08, 0.16, 3)), fp = Math.round(n * d.num(0.12, 0.3, 3)), pt = d.pick([10, 20, 25]), out = tp / n - (fp / n) * (pt / (100 - pt));
        return {
          kind: 'number', dp: 3, label: 'Net benefit', tol: 0.0012, stem: `A model picks patients for a biopsy at a risk of ${pt}% or more. Among ${n} patients it finds ${tp} true positives and ${fp} false positives.`, ask: 'What is its net benefit at this threshold?', answer: out, given: { n, tp, fp, pt },
          slips: [{ value: (tp - fp) / n, say: `That counts a false alarm as heavily as a finding. At a threshold of ${pt}% it weighs ${pt} ÷ ${100 - pt}.` }],
          solution: [`${tp} ÷ ${n} − ${fp} ÷ ${n} × ${pt} ÷ ${100 - pt} = ${fixed(tp / n, 4)} − ${fixed((fp / n) * (pt / (100 - pt)), 4)} = ${fixed(out, 3)}.`, 'Compare it with a biopsy for everybody and for nobody (net benefit 0) over the thresholds that patients would accept (Vickers and Elkin, 2006).'],
        };
      },
    },
    {
      id: 'optimism', depth: 'advanced', make: (d) => {
        const n = d.pick([60, 80, 90]);
        const O = ['The accuracy is too good: the cut-off was fitted to these patients', 'The accuracy is too poor: a second study will do better', 'Nothing, because the best cut-off is a property of the test', 'The AUC will change with the cut-off'];
        return { kind: 'choice', stem: `In ${n} patients the cut-off with the highest Youden index is found to be 47.3. The sensitivity and specificity at 47.3 are then reported from the same patients.`, ask: 'What is wrong?', options: O, answer: O[0], solution: ['The cut-off uses the chance features of this sample. In new patients the test does worse. Fix the cut-off beforehand, or confirm it in other patients.'] };
      },
    },
    {
      id: 'imperfect', depth: 'advanced', make: (d) => {
        const O = ['The new test is charged with errors that the reference standard makes', 'The new test is favoured, because both are positive in the same patients', 'Nothing: a reference standard is right by definition', 'The prevalence can no longer be reported'];
        const s = d.pick([60, 65, 70]);
        return { kind: 'choice', stem: `A molecular test for tuberculosis is judged against sputum microscopy, which finds about ${s}% of cases. The two make their errors in different patients.`, ask: 'What happens to the estimates?', options: O, answer: O[0], solution: ['Patients found by the new test and missed by microscopy count as false positives, so its specificity looks worse than it is. Use a better standard (culture), a composite one, or a latent class model.'] };
      },
    },
    {
      id: 'varies', depth: 'advanced', make: (d) => {
        const a = d.pick([88, 90, 92]), b = d.pick([68, 71, 74]);
        const O = ['Yes: patients in primary care have earlier and milder disease', 'No: sensitivity is a fixed property of a test', 'No: only predictive values depend on the setting', 'Only if the cut-off was changed'];
        return { kind: 'choice', stem: `The sensitivity of a test is ${a}% in a referral hospital and ${b}% in health centres, with the same cut-off and the same reference standard.`, ask: 'Can both figures be right?', options: O, answer: O[0], solution: ['Sensitivity and specificity do not change with the prevalence as such, but they do vary with the mix of patients, and that mix changes with the setting (Leeflang and colleagues, 2013). Use figures from a setting like yours.'] };
      },
    },
    {
      id: 'calibration', depth: 'advanced', make: (d) => {
        const a = d.pick([0.84, 0.87, 0.9]);
        const O = ['It ranks patients well, and its predicted risks are too high here', 'It cannot rank patients at all', 'It is well calibrated, because the AUC is high', 'The AUC must have been calculated wrongly'];
        return { kind: 'choice', stem: `A risk score made abroad has an AUC of ${a} in an Indian hospital. Of patients given a risk of 40%, only 22% had the event.`, ask: 'What does this show?', options: O, answer: O[0], solution: ['The AUC measures discrimination: the order. Calibration asks whether a risk of 40% means 40 in 100. A score can have the first without the second; recalibrate it on local data before use.'] };
      },
    },
    {
      id: 'threshold', depth: 'advanced', make: (d) => {
        const r = d.pick([4, 9, 19]);
        return {
          kind: 'number', dp: 0, exact: true, unit: '%', label: 'Treatment threshold', stem: `Leaving a sick patient untreated does ${r} times as much harm as treating a healthy person.`, ask: 'Above which probability of disease should patients be treated?', answer: 100 / (r + 1), given: { r },
          slips: [{ value: Math.round(100 / r), say: 'The threshold is a probability, and the harms are weighed as odds: 1 to this number.' }],
          solution: [`Treat when p × ${r} exceeds (1 − p) × 1. The two are equal at p = 1 ÷ (${r} + 1) = ${fixed(100 / (r + 1), 0)}%.`, 'A test is worth doing only if its result can carry the patient across this line.'],
        };
      },
    },
  ],
};

export default DIAGNOSTIC;
