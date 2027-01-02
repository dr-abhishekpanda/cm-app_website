/* Practice bank: frequency, association and impact. The studies are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';
import { two } from './words.js';

const FREQ = ['Incidence', 'Point prevalence', 'Period prevalence', 'Attack rate'];
const FREQ_WHY = {
  Incidence: 'It counts new cases that arise over a period, among people who could get the disease.',
  'Point prevalence': 'It counts everybody who has the disease at one moment, old cases and new.',
  'Period prevalence': 'It counts everybody who had the disease at any time during a period, old cases and new.',
  'Attack rate': 'It is the share of an exposed group that falls ill during an outbreak, a risk over a short time.',
};
const TO_NAME = [
  ['In 2025 a district registered 1,840 new cases of tuberculosis among its 20 lakh people.', 'Incidence'],
  ['Of 900 children free of dental caries in June, 72 had caries when they were examined again a year later.', 'Incidence'],
  ['On the day of the survey, 118 of 1,400 adults had blood pressure above 140/90 mmHg or were taking medicines for it.', 'Point prevalence'],
  ['A school examination on one morning found lice in 43 of 380 children.', 'Point prevalence'],
  ['Of 650 farm workers, 210 said that they had had back pain at some time in the past 12 months.', 'Period prevalence'],
  ['In a household survey, 96 of 1,200 children had had diarrhoea at some time in the past two weeks.', 'Period prevalence'],
  ['Of 160 guests at a wedding lunch, 57 had vomiting and loose stools within two days.', 'Attack rate'],
  ['During a measles outbreak in a hostel, 31 of 140 residents fell ill.', 'Attack rate'],
];
const BASES = {
  'Maternal mortality ratio': 'Per 1,00,000 live births', 'Infant mortality rate': 'Per 1,000 live births', 'Under-five mortality rate': 'Per 1,000 live births', 'Neonatal mortality rate': 'Per 1,000 live births',
  'Crude birth rate': 'Per 1,000 mid-year population', 'Crude death rate': 'Per 1,000 mid-year population', 'Case fatality rate': 'Per 100 cases of the disease',
};
const DESIGN = { 'Relative risk': 'The study follows people from exposure to outcome, so it can measure the risk in each group and divide one by the other.', 'Odds ratio': 'The investigator fixes how many cases and controls there are, so risks cannot be calculated. The odds ratio can.', 'Prevalence ratio': 'Exposure and disease are measured at one time, so the study gives prevalences, and their ratio.', 'Incidence rate ratio': 'People are followed for different lengths of time, so the cases are divided by the time at risk.' };
const TO_MEASURE = [
  ['Two thousand mine workers and two thousand clerks, all free of silicosis, are followed for ten years with no losses.', 'Relative risk'],
  ['Pregnant women who chew tobacco and women who do not are followed until delivery to compare low birth weight.', 'Relative risk'],
  ['One hundred and twenty patients with oral cancer and 240 people without it are asked about past tobacco use.', 'Odds ratio'],
  ['Mothers of 80 babies with a birth defect and of 160 healthy babies are asked about medicines in early pregnancy.', 'Odds ratio'],
  ['A survey asks 1,500 adults on one day about kitchen smoke and measures their lung function.', 'Prevalence ratio'],
  ['Nurses join and leave a study at different times. In all, 40 needle injuries occur in 3,200 nurse-months in one hospital, and 22 in 2,900 in another.', 'Incidence rate ratio'],
];
/** A cohort table: exposed a of n1, unexposed c of n0, with whole counts. */
const cohort = (d, lo = 0.04, hi = 0.14) => { const n1 = d.step(200, 500, 50), n0 = d.step(200, 500, 50), p0 = d.num(lo, hi, 3), rr = d.num(1.5, 3.2, 2), c = Math.max(6, Math.round(n0 * p0)), a = Math.min(n1 - 20, Math.round((n1 * rr * c) / n0)); return { a, b: n1 - a, c, e: n0 - c, n1, n0 }; };

export const MEASURES = {
  id: 'measures', stage: 'analyse', version: 1, title: 'Frequency, Association and Impact',
  lede: 'Incidence and prevalence, relative risk and odds ratio, and what a cause adds to the burden of a population.',
  items: [
    /* ------------------------------------------------------------ basic */
    { id: 'name', depth: 'basic', make: (d) => { const [stem, k] = d.pick(TO_NAME); return { kind: 'choice', keep: true, stem, ask: 'Which measure of frequency can be calculated?', options: FREQ, answer: k, solution: [FREQ_WHY[k]] }; } },
    {
      id: 'prevalence', depth: 'basic', make: (d) => {
        const n = d.step(1800, 6400, 200), x = d.int(24, 95);
        return {
          kind: 'number', dp: 1, label: 'Per 1,000 people', stem: `A survey of a village finds ${x} people with diabetes among its ${count(n)} residents.`, ask: 'What is the prevalence per 1,000 people?', answer: (1000 * x) / n, given: { x, n },
          slips: [{ value: (100 * x) / n, say: 'That is the percentage. The question asks for a figure per 1,000.' }],
          solution: [`${x} ÷ ${count(n)} × 1,000 = ${fixed((1000 * x) / n, 1)} per 1,000.`],
        };
      },
    },
    {
      id: 'incidence', depth: 'basic', make: (d) => {
        const n = d.step(8000, 24000, 1000), old = d.int(60, 140), fresh = d.int(35, 110);
        return {
          kind: 'number', dp: 1, label: 'Per 1,000 a year', stem: `On 1 January a town had ${old} known patients with tuberculosis. During the year ${fresh} new patients were found. The mid-year population was ${count(n)}.`, ask: 'What was the incidence per 1,000 people in that year?', answer: (1000 * fresh) / n, given: { fresh, n },
          slips: [{ value: (1000 * (fresh + old)) / n, say: 'Incidence counts new cases only. With the old ones it becomes a period prevalence.' }],
          solution: [`Only the ${fresh} new cases count: ${fresh} ÷ ${count(n)} × 1,000 = ${fixed((1000 * fresh) / n, 1)} per 1,000 a year.`],
        };
      },
    },
    {
      id: 'relative-risk', depth: 'basic', make: (d) => {
        const { a, b, c, e, n1, n0 } = cohort(d), rr = a / n1 / (c / n0);
        return {
          kind: 'number', dp: 2, label: 'Relative risk', rel: 0.012, stem: 'Pregnant women are followed until delivery:', table: two('Tobacco', 'Chews', 'Does not chew', 'Low birth weight', 'Normal weight', a, b, c, e), ask: 'What is the relative risk of low birth weight in women who chew tobacco?', answer: rr, given: { a, b, c, e },
          slips: [{ value: (a * e) / (b * c), say: 'That is the odds ratio. A cohort gives you the risks themselves: divide each number of cases by the total of its row.' }, { value: c / n0 / (a / n1), say: 'That is upside down: the risk in the exposed goes on top.' }],
          solution: [`Risk in chewers: ${a} ÷ ${n1} = ${fixed((100 * a) / n1, 1)}%. Risk in the others: ${c} ÷ ${n0} = ${fixed((100 * c) / n0, 1)}%.`, `Relative risk = ${fixed((100 * a) / n1, 1)} ÷ ${fixed((100 * c) / n0, 1)} = ${fixed(rr, 2)}.`],
        };
      },
    },
    {
      id: 'odds-ratio', depth: 'basic', make: (d) => {
        const cases = d.step(80, 160, 20), ctrl = cases * d.pick([1, 2]), a = Math.round(cases * d.num(0.45, 0.7, 2)), c = Math.round(ctrl * d.num(0.2, 0.38, 2)), or = (a * (ctrl - c)) / ((cases - a) * c);
        return {
          kind: 'number', dp: 2, label: 'Odds ratio', rel: 0.012, stem: 'A case-control study of oral cancer asks about tobacco:', table: { columns: ['Tobacco', 'Cases', 'Controls'], rows: [['Used', String(a), String(c)], ['Never used', String(cases - a), String(ctrl - c)]] }, ask: 'What is the odds ratio?', answer: or, given: { a, b: c, c: cases - a, d: ctrl - c },
          slips: [{ value: 1 / or, say: 'That is upside down.' }, { value: a / cases / (c / ctrl), say: 'That divides two proportions of exposure. The odds ratio is ad ÷ bc.' }],
          solution: [`ad ÷ bc = (${a} × ${ctrl - c}) ÷ (${c} × ${cases - a}) = ${fixed(or, 2)}.`, 'The numbers of cases and controls were chosen by the investigator, so no risk can be read from this table.'],
        };
      },
    },
    {
      id: 'attributable', depth: 'basic', make: (d) => {
        const { a, c, n1, n0 } = cohort(d), rd = 100 * (a / n1 - c / n0);
        return {
          kind: 'number', dp: 1, unit: 'per 100', label: 'Cases per 100', tol: 0.15, stem: `Of ${n1} workers exposed to silica dust ${a} develop a chronic cough within a year, against ${c} of ${n0} workers who are not exposed.`, ask: 'What is the attributable risk (risk difference), in cases per 100 workers?', answer: rd, given: { a, n1, c, n0 },
          slips: [{ value: a / n1 / (c / n0), say: 'That is the relative risk. The attributable risk subtracts.' }, { value: (100 * (a / n1 - c / n0)) / (a / n1), say: 'That is the attributable fraction, a share of the risk in the exposed. The question asks for the difference itself.' }],
          solution: [`${fixed((100 * a) / n1, 1)} − ${fixed((100 * c) / n0, 1)} = ${fixed(rd, 1)} per 100: among 100 exposed workers, about ${fixed(rd, 0)} more have a cough than without the dust, if the dust is the cause.`],
        };
      },
    },
    {
      id: 'read-ratio', depth: 'basic', make: (d) => {
        const low = d.yes(), r = low ? d.pick([0.4, 0.55, 0.6, 0.7, 0.75]) : d.pick([1.4, 1.8, 2.5, 3.2]);
        const right = low ? `The risk is ${fixed(100 * (1 - r), 0)}% lower in the exposed` : `The risk in the exposed is ${r} times the risk in the others`;
        const O = low ? [right, `The risk is ${fixed(100 * r, 0)}% lower in the exposed`, `${fixed(100 * r, 0)}% of the exposed get the disease`, 'The exposure has no effect, because the ratio is below 1'] : [right, `${fixed(100 * r, 0)} in 100 exposed people get the disease`, `The exposure causes ${fixed(100 * (r - 1), 0)}% of all cases`, 'The disease is rare in the others'];
        return { kind: 'choice', stem: `A cohort study reports a relative risk of ${r}.`, ask: 'What does it mean?', options: O, answer: right, solution: [low ? `1 − ${r} = ${fixed(1 - r, 2)}: a relative reduction of ${fixed(100 * (1 - r), 0)}%. How many people that spares depends on how common the disease is.` : `A ratio compares two risks and hides both. ${r} times a tiny risk is still a tiny risk.`] };
      },
    },
    { id: 'which-ratio', depth: 'basic', make: (d) => { const [stem, k] = d.pick(TO_MEASURE); return { kind: 'choice', keep: true, stem, ask: 'Which measure of association can this study give directly?', options: Object.keys(DESIGN), answer: k, solution: [DESIGN[k]] }; } },
    {
      id: 'nnt', depth: 'basic', make: (d) => {
        const [p0, p1] = d.pick([[12, 8], [20, 15], [10, 8], [30, 20], [9, 6], [16, 12], [25, 15], [8, 5], [14, 9], [18, 11], [6, 4], [22, 14]]), nnt = Math.ceil(100 / (p0 - p1) - 1e-9);
        return {
          kind: 'number', exact: true, unit: 'patients', label: 'Number needed to treat', stem: `Without treatment ${p0}% of patients have a stroke within five years. With treatment ${p1}% do.`, ask: 'How many patients have to be treated for five years to prevent one stroke?', answer: nnt, given: { p0, p1 },
          slips: [{ value: p0 - p1, say: 'That is the risk reduction in percentage points. Divide 100 by it.' }, { value: Math.ceil(1 / (1 - p1 / p0) - 1e-9), say: 'Use the absolute difference between the risks, not the relative one.' }],
          solution: [`Absolute risk reduction = ${p0} − ${p1} = ${p0 - p1} per 100. NNT = 100 ÷ ${p0 - p1} = ${fixed(100 / (p0 - p1), 1)}${Number.isInteger(100 / (p0 - p1)) ? '' : `, rounded up to ${nnt}`}.`],
        };
      },
    },
    {
      id: 'fatality', depth: 'basic', make: (d) => {
        const pop = d.pick([8, 12, 15, 20]), cases = d.int(180, 460), deaths = d.int(14, 62);
        return {
          kind: 'number', dp: 1, unit: '%', stem: `In a district of ${pop} lakh people, ${cases} patients had acute encephalitis in a year, and ${deaths} of them died.`, ask: 'What was the case fatality rate?', answer: (100 * deaths) / cases, given: { deaths, cases },
          slips: [{ value: deaths / pop, say: 'That is the mortality per lakh of the population. Case fatality divides by the cases.' }],
          solution: [`${deaths} ÷ ${cases} × 100 = ${fixed((100 * deaths) / cases, 1)}%. It tells how severe the disease is; the mortality rate, ${fixed(deaths / pop, 2)} per lakh, tells what it costs the district.`],
        };
      },
    },
    {
      id: 'base', depth: 'basic', make: (d) => {
        const k = d.pick(Object.keys(BASES)), all = ['Per 1,000 live births', 'Per 1,00,000 live births', 'Per 1,000 mid-year population', 'Per 100 cases of the disease'];
        return { kind: 'choice', keep: true, stem: `A state report gives the ${k.toLowerCase()}.`, ask: 'How is this figure expressed?', options: all, answer: BASES[k], solution: [`${k}: ${BASES[k].toLowerCase()}.${k === 'Maternal mortality ratio' ? ' It is a ratio: the women who die are not all part of the denominator, because some had no live birth.' : ''}`] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'person-time', depth: 'intermediate', make: (d) => {
        const t = Array.from({ length: 6 }, () => d.step(0.5, 6, 0.5)), T = t.reduce((a, b) => a + b, 0), x = d.int(1, 3);
        return {
          kind: 'number', dp: 1, label: 'Per 100 person-years', rel: 0.01, stem: `Six patients are followed for ${t.slice(0, 5).join(', ')} and ${t[5]} years. ${['One of them has', 'Two of them have', 'Three of them have'][x - 1]} a relapse, which ends the follow-up.`, ask: 'What is the incidence rate per 100 person-years?', answer: (100 * x) / T, given: { x, t },
          slips: [{ value: (100 * x) / 6, say: 'That divides by the patients. A rate divides by the time they were watched.' }],
          solution: [`Time at risk: ${t.join(' + ')} = ${T} person-years.`, `${x} ÷ ${T} × 100 = ${fixed((100 * x) / T, 1)} per 100 person-years.`],
        };
      },
    },
    {
      id: 'rate-ratio', depth: 'intermediate', make: (d) => {
        const t1 = d.step(1200, 3600, 100), t0 = d.step(1200, 3600, 100), a = d.int(28, 60), c = d.int(12, 27), irr = a / t1 / (c / t0);
        return {
          kind: 'number', dp: 2, label: 'Rate ratio', rel: 0.012, stem: `Falciparum malaria: ${a} cases in ${count(t1)} person-years in villages without bed nets, and ${c} cases in ${count(t0)} person-years in villages with nets.`, ask: 'What is the incidence rate ratio, without nets against with nets?', answer: irr, given: { a, t1, c, t0 },
          slips: [{ value: a / c, say: 'That compares the cases alone. The time at risk differs too.' }],
          solution: [`Rates per 1,000 person-years: ${fixed((1000 * a) / t1, 1)} and ${fixed((1000 * c) / t0, 1)}.`, `Ratio = ${fixed(irr, 2)}.`],
        };
      },
    },
    {
      id: 'paf', depth: 'intermediate', make: (d) => {
        const pe = d.step(15, 60, 5), rr = d.pick([1.5, 1.8, 2, 2.5, 3, 4]), x = (pe / 100) * (rr - 1), paf = (100 * x) / (1 + x);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `${pe}% of the men of a district use tobacco, and the relative risk of a heart attack in users is ${rr}.`, ask: 'What share of the heart attacks of these men is due to tobacco (Levin\'s formula)?', answer: paf, given: { pe, rr },
          slips: [{ value: (100 * (rr - 1)) / rr, say: 'That is the attributable fraction among users. The population also holds men who do not use tobacco.' }],
          solution: [`P(RR − 1) = ${fixed(pe / 100, 2)} × ${fixed(rr - 1, 1)} = ${fixed(x, 3)}.`, `${fixed(x, 3)} ÷ (1 + ${fixed(x, 3)}) = ${fixed(paf, 0)}%, if the relative risk is free of confounding.`],
        };
      },
    },
    {
      id: 'af-exposed', depth: 'intermediate', make: (d) => {
        const rr = d.pick([1.4, 1.6, 2, 2.5, 3, 4, 5, 8]);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `Smokers have ${rr} times the risk of tuberculosis of people who do not smoke.`, ask: 'Among smokers with tuberculosis, what share of the cases is due to smoking?', answer: (100 * (rr - 1)) / rr, given: { rr },
          slips: [{ value: 100 / rr, say: 'That is the share that would have arisen anyway.' }],
          solution: [`(RR − 1) ÷ RR = ${fixed(rr - 1, 1)} ÷ ${rr} = ${fixed((100 * (rr - 1)) / rr, 0)}%. The other ${fixed(100 / rr, 0)}% would have had the disease without smoking.`],
        };
      },
    },
    {
      id: 'or-common', depth: 'intermediate', make: (d) => {
        const p0 = d.pick([30, 40, 45]), or = d.pick([2.5, 3, 4]), rr = or / (1 - p0 / 100 + (p0 / 100) * or);
        const O = ['The relative risk is nearer to 1 than the odds ratio', 'The relative risk is the same as the odds ratio', 'The relative risk is further from 1 than the odds ratio', 'The odds ratio is wrong, because the outcome is common'];
        return { kind: 'choice', stem: `A cohort study of a common outcome (${p0}% of the unexposed have it) reports an odds ratio of ${or}.`, ask: 'What can be said about the relative risk?', options: O, answer: O[0], solution: [`The two agree only when the outcome is rare. Here the relative risk is about ${fixed(rr, 1)}. "${or} times the risk" would be a mistake; "${or} times the odds" is right, and hard to picture.`] };
      },
    },
    {
      id: 'or-to-rr', depth: 'intermediate', make: (d) => {
        const p0 = d.pick([10, 15, 20, 25, 30, 40]), or = d.pick([1.8, 2, 2.4, 3, 3.5]), q = p0 / 100, rr = or / (1 - q + q * or);
        return {
          kind: 'number', dp: 2, label: 'Relative risk', rel: 0.01, stem: `In a trial ${p0}% of the control group are cured, and the odds ratio for cure with the new drug is ${or}.`, ask: 'What is the relative risk (risk ratio) of cure?', answer: rr, given: { p0, or },
          solution: [`Odds in controls = ${fixed(q / (1 - q), 3)}; odds with the drug = ${fixed((or * q) / (1 - q), 3)}, a risk of ${fixed(100 * ((or * q) / (1 - q) / (1 + (or * q) / (1 - q))), 1)}%.`, `Relative risk = ${fixed(100 * ((or * q) / (1 - q) / (1 + (or * q) / (1 - q))), 1)} ÷ ${p0} = ${fixed(rr, 2)}. The short form is OR ÷ (1 − p₀ + p₀ × OR).`],
        };
      },
    },
    {
      id: 'pool', depth: 'intermediate', make: (d) => {
        const inc = d.step(1.2, 4.8, 0.2), months = d.pick([6, 9, 18, 24, 30, 36]), prev = (inc * months) / 12;
        return {
          kind: 'number', dp: 1, label: 'Per 1,000 people', stem: `A disease arises at a steady ${fixed(inc, 1)} new cases per 1,000 people a year and lasts ${months} months on average.`, ask: 'About how many people per 1,000 have it at any time?', answer: prev, given: { inc, months },
          slips: [{ value: inc * months, say: 'Put the duration in years, like the incidence.' }],
          solution: [`Prevalence ≈ incidence × duration = ${fixed(inc, 1)} × ${fixed(months / 12, 2)} years = ${fixed(prev, 1)} per 1,000. It holds when both are steady and the disease is not common.`],
        };
      },
    },
    {
      id: 'longer-life', depth: 'intermediate', make: (d) => {
        const O = ['Prevalence rises and incidence stays the same', 'Both rise', 'Prevalence falls and incidence stays the same', 'Both fall'];
        const [stem, k, why] = d.pick([
          ['A new drug lets patients with HIV live many years longer. It does not cure them, and its effect on transmission is left out here.', 0, 'Patients stay in the pool for longer, so it fills up. Nothing has changed in how fast new ones arrive.'],
          ['Better treatment of heart failure lengthens life without curing the disease.', 0, 'Patients stay in the pool for longer, so it fills up. Nothing has changed in how fast new ones arrive.'],
          ['A new drug cures kala-azar in days where the old one took weeks. Its effect on transmission is left out here.', 2, 'Patients leave the pool sooner. Nothing has changed in how fast new ones arrive.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'What happens to the prevalence and the incidence of the disease?', options: O, answer: O[k], solution: [why] };
      },
    },
    {
      id: 'interval', depth: 'intermediate', make: (d) => {
        const est = d.pick([1.4, 1.5, 1.6]), lo = d.pick([0.8, 0.9]), hi = d.pick([2.3, 2.6, 2.9]);
        const O = [`The data fit anything from a slight protection to a risk ${hi} times as high`, 'The exposure is harmless, because the interval includes 1', `The exposure raises the risk by ${fixed(100 * (est - 1), 0)}%, and this is established`, '95% of the exposed have a raised risk'];
        return { kind: 'choice', stem: `A small cohort study gives a relative risk of ${est} (95% CI ${lo} to ${hi}).`, ask: 'Which reading is right?', options: O, answer: O[0], solution: ['The interval holds 1, so chance alone could explain the finding. It also holds large effects, so harmlessness is not shown. The study was too small to decide.'] };
      },
    },
    {
      id: 'matched', depth: 'intermediate', make: (d) => {
        const e = d.int(18, 40), f = d.int(20, 44), g = d.int(7, 17), h = d.int(25, 60);
        return {
          kind: 'number', dp: 2, label: 'Odds ratio', stem: `Each of ${e + f + g + h} patients with lung cancer is matched to one control of the same age, sex and village. The pairs, by smoking:`, table: { columns: ['Case', 'Control smokes', 'Control does not'], rows: [['Smokes', String(e), String(f)], ['Does not', String(g), String(h)]] }, ask: 'What is the matched odds ratio?', answer: f / g, given: { f, g },
          slips: [{ value: (e * h) / (f * g), say: 'The table holds pairs, not people. Only the pairs that differ carry information.' }, { value: g / f, say: 'That is upside down: the pairs in which only the case smokes go on top.' }],
          solution: [`Pairs in which only the case smokes: ${f}. Pairs in which only the control smokes: ${g}.`, `Odds ratio = ${f} ÷ ${g} = ${fixed(f / g, 2)}. The ${e + h} pairs that agree drop out.`],
        };
      },
    },
    {
      id: 'same-ratio', depth: 'intermediate', make: (d) => {
        const rr = d.pick([0.7, 0.75, 0.8]), hi = d.pick([20, 24, 30]), lo = d.pick([2, 3, 4]);
        const O = ['Patients at high risk gain more, although the relative risk is the same', 'Both groups gain the same, because the relative risk is the same', 'Patients at low risk gain more', 'Nothing can be said without the odds ratio'];
        return { kind: 'choice', stem: `A drug lowers the risk of a heart attack with the same relative risk of ${rr} in everybody. Without it, ${hi}% of high-risk patients and ${lo}% of low-risk patients have a heart attack within ten years.`, ask: 'Who gains more from the drug?', options: O, answer: O[0], solution: [`Heart attacks prevented per 100 treated: ${fixed(hi * (1 - rr), 1)} at high risk and ${fixed(lo * (1 - rr), 1)} at low risk, or an NNT of ${Math.ceil(100 / (hi * (1 - rr)) - 1e-9)} against ${Math.ceil(100 / (lo * (1 - rr)) - 1e-9)}.`] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'rr-limits', depth: 'advanced', make: (d) => {
        const { a, c, n1, n0 } = cohort(d), rr = a / n1 / (c / n0), se = Math.sqrt(1 / a - 1 / n1 + 1 / c - 1 / n0), lo = Math.exp(Math.log(rr) - 1.96 * se);
        return {
          kind: 'number', dp: 2, label: 'Lower limit', rel: 0.015, stem: `${a} of ${n1} exposed and ${c} of ${n0} unexposed people fall ill, a relative risk of ${fixed(rr, 2)}. The standard error of ln RR is √(1/a − 1/n₁ + 1/c − 1/n₀).`, ask: 'What is the lower 95% confidence limit of the relative risk?', answer: lo, given: { a, n1, c, n0 },
          slips: [{ value: rr - 1.96 * se, say: 'Ratios are handled on the logarithmic scale: subtract from ln RR, then turn the result back.' }],
          solution: [`SE = ${fixed(se, 4)}; ln ${fixed(rr, 2)} = ${fixed(Math.log(rr), 4)}.`, `exp(${fixed(Math.log(rr), 4)} − 1.96 × ${fixed(se, 4)}) = ${fixed(lo, 2)}. The upper limit is ${fixed(Math.exp(Math.log(rr) + 1.96 * se), 2)}.`],
        };
      },
    },
    {
      id: 'or-limits', depth: 'advanced', make: (d) => {
        const a = d.int(40, 80), b = d.int(30, 60), c = d.int(30, 60), e = d.int(60, 120), or = (a * e) / (b * c), se = Math.sqrt(1 / a + 1 / b + 1 / c + 1 / e), hi = Math.exp(Math.log(or) + 1.96 * se);
        return {
          kind: 'number', dp: 2, label: 'Upper limit', rel: 0.015, stem: `A case-control table has a = ${a}, b = ${b}, c = ${c} and d = ${e}, an odds ratio of ${fixed(or, 2)}.`, ask: "What is the upper 95% confidence limit by Woolf's method?", answer: hi, given: { a, b, c, d: e },
          solution: [`SE of ln OR = √(1/${a} + 1/${b} + 1/${c} + 1/${e}) = ${fixed(se, 4)}.`, `exp(ln ${fixed(or, 2)} + 1.96 × ${fixed(se, 4)}) = ${fixed(hi, 2)}. The lower limit is ${fixed(Math.exp(Math.log(or) - 1.96 * se), 2)}.`],
        };
      },
    },
    {
      id: 'rate-to-risk', depth: 'advanced', make: (d) => {
        const r = d.step(20, 160, 10), y = d.pick([2, 3, 5, 10]), p = 100 * (1 - Math.exp((-r / 1000) * y));
        return {
          kind: 'number', dp: 1, unit: '%', rel: 0.01, stem: `The rate of a relapse is constant at ${r} per 1,000 person-years.`, ask: `What is the risk of a relapse within ${y} years, if nobody dies of something else?`, answer: p, given: { r, y },
          slips: [{ value: (r / 1000) * y * 100, say: 'Rate × time overstates the risk, because those who relapse are no longer at risk. Use 1 − exp(−rate × time).' }],
          solution: [`1 − exp(−${r / 1000} × ${y}) = 1 − ${fixed(Math.exp((-r / 1000) * y), 4)} = ${fixed(p, 1)}%.`],
        };
      },
    },
    {
      id: 'miettinen', depth: 'advanced', make: (d) => {
        const pc = d.step(35, 75, 5), rr = d.pick([1.6, 1.8, 2.2, 2.5, 3]), out = (pc * (rr - 1)) / rr;
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `${pc}% of the cases were exposed, and the relative risk adjusted for confounders is ${rr}.`, ask: 'What is the population attributable fraction?', answer: out, given: { pc, rr },
          slips: [{ value: (100 * (pc / 100) * (rr - 1)) / (1 + (pc / 100) * (rr - 1)), say: "That is Levin's formula, which needs the exposure of the whole population and an unadjusted relative risk." }],
          solution: [`Miettinen's formula: exposure among the cases × (RR − 1) ÷ RR = ${fixed(pc / 100, 2)} × ${fixed(rr - 1, 1)} ÷ ${rr} = ${fixed(out, 0)}%.`, "It stays valid with an adjusted relative risk. Levin's formula does not (Rockhill and colleagues, 1998)."],
        };
      },
    },
    {
      id: 'over-hundred', depth: 'advanced', make: (d) => {
        const f = d.pick([[48, 37, 31], [55, 34, 28], [44, 41, 30]]), T = f[0] + f[1] + f[2];
        const O = ['No: one case can have several causes, and removing any of them would prevent it', 'Yes: fractions can never add to more than 100%', 'Yes: the relative risks must be too high', 'No: the extra percentage is due to chance'];
        return { kind: 'choice', stem: `For low birth weight a report gives population attributable fractions of ${f[0]}% for poor maternal nutrition, ${f[1]}% for anaemia and ${f[2]}% for tobacco, ${T}% in all.`, ask: 'Must there be a mistake?', options: O, answer: O[0], solution: ['Causes act together. A baby may be small because its mother was undernourished and used tobacco, and is counted in both fractions. The figures say what each change alone could prevent, and cannot be added.'] };
      },
    },
    {
      id: 'nnt-interval', depth: 'advanced', make: (d) => {
        const e = d.pick([4, 5]), hi = 2 * e + 2;
        const O = [`From an NNT of ${Math.ceil(100 / hi)}, through infinity, to harm in one of ${100 / 2}`, `From ${Math.ceil(100 / hi)} to ${100 / 2}`, `From −${100 / 2} to ${Math.ceil(100 / hi)}`, 'It has no confidence interval'];
        return { kind: 'choice', stem: `A trial finds an absolute risk reduction of ${e} per 100 (95% CI −2 to ${hi}), an NNT of ${100 / e}.`, ask: 'How should the confidence interval of the NNT be read?', options: O, answer: O[0], solution: ['When the interval of the difference includes 0, the NNT runs through infinity: a benefit for one in that many, no effect, or a harm. Give the interval of the risk difference as well (Altman, 1998).'] };
      },
    },
    {
      id: 'survey-ratio', depth: 'advanced', make: (d) => {
        const p = d.pick([38, 45, 52]);
        const O = ['A prevalence ratio, from Poisson regression with robust variance or a log-binomial model', 'An odds ratio from logistic regression, reported as a relative risk', 'A hazard ratio from Cox regression', 'An incidence rate ratio from person-years'];
        return { kind: 'choice', stem: `A cross-sectional survey studies anaemia, present in ${p}% of the women, and wants a ratio adjusted for age and wealth.`, ask: 'Which analysis fits best?', options: O, answer: O[0], solution: ['With an outcome this common the odds ratio lies far from the prevalence ratio, and readers take it for one. Poisson regression with robust variance gives the prevalence ratio directly (Zou, 2004; Barros and Hirakata, 2003).'] };
      },
    },
    {
      id: 'collapse', depth: 'advanced', make: (d) => {
        const a = d.pick([2.1, 2.2, 2.3]), b = d.pick([2.7, 2.9, 3.1]);
        const O = ['Not by itself: odds ratios move away from 1 when any predictor of the outcome is added', 'Yes: any change of more than 10% proves confounding', 'Yes: randomisation must have failed', 'No: the software has made an error'];
        return { kind: 'choice', stem: `In a large randomised trial the crude odds ratio is ${a}. Adjusted for age, which predicts the outcome strongly and is balanced between the arms, it is ${b}.`, ask: 'Does this show confounding by age?', options: O, answer: O[0], solution: ['The odds ratio is not collapsible: the ratio for the whole group is not an average of the ratios within ages, even without confounding. Risk ratios and risk differences do not behave like this.'] };
      },
    },
    {
      id: 'mixed-time', depth: 'advanced', make: (d) => {
        const y = d.pick([3, 4, 5]);
        const O = ['An incidence rate, with the time that each person was followed', 'The share of all who joined that fell ill', 'The prevalence at the end of the study', 'The share of those who stayed to the end that fell ill'];
        return { kind: 'choice', stem: `A cohort recruits for ${y} years and ends on one day, and a fifth of the people move away before the end.`, ask: 'Which measure uses the information best?', options: O, answer: O[0], solution: ['People were watched for different times. A rate gives each of them the time they contributed. A survival curve does the same and shows the course as well.'] };
      },
    },
  ],
};

export default MEASURES;
