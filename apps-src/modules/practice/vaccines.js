/* Practice bank: vaccines and screening. The studies are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';

const pct = (x, k = 0) => `${fixed(x, k)}%`;

export const VACCINES = {
  id: 'vaccines', stage: 'analyse', version: 1, title: 'Vaccines and Screening',
  lede: 'How well a vaccine works and how that is measured, how many have to be immune, and what a screening programme finds and misses.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 've', depth: 'basic', make: (d) => {
        const n1 = d.step(400, 1600, 100), n0 = d.step(300, 900, 100), a0 = d.int(36, 90), ve = d.pick([0.6, 0.7, 0.8, 0.85, 0.9]), a1 = Math.max(4, Math.round((n1 * a0 * (1 - ve)) / n0)), out = 100 * (1 - a1 / n1 / (a0 / n0));
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.7, stem: `In a measles outbreak ${a1} of ${count(n1)} vaccinated children and ${a0} of ${count(n0)} unvaccinated children fall ill.`, ask: 'What is the vaccine effectiveness?', answer: out, given: { a1, n1, a0, n0 },
          slips: [{ value: (100 * (a1 / n1)) / (a0 / n0), say: 'That is the relative risk, as a percentage. Effectiveness is what is left when it is taken from 100.' }, { value: 100 * (1 - a1 / a0), say: 'Compare attack rates, not numbers of cases: the groups differ in size.' }],
          solution: [`Attack rates: ${pct((100 * a1) / n1, 1)} in the vaccinated, ${pct((100 * a0) / n0, 1)} in the others.`, `Effectiveness = 1 − ${fixed((100 * a1) / n1, 1)} ÷ ${fixed((100 * a0) / n0, 1)} = ${pct(out)}.`],
        };
      },
    },
    {
      id: 'read-ve', depth: 'basic', make: (d) => {
        const v = d.pick([60, 70, 80, 90]);
        const O = [`The risk of the disease is ${v}% lower in the vaccinated than in the unvaccinated`, `${v}% of the vaccinated will never get the disease`, `${100 - v}% of the vaccinated will get the disease`, `${v}% of the population is protected`];
        return { kind: 'choice', stem: `A vaccine has an efficacy of ${v}% against typhoid.`, ask: 'What does this mean?', options: O, answer: O[0], solution: ['Efficacy compares two risks. How many people fall ill also depends on how much of the disease there is: where typhoid is rare, few of either group get it.'] };
      },
    },
    {
      id: 'most-cases', depth: 'basic', make: (d) => {
        const N = 1000, c = d.pick([90, 95]), ve = d.pick([80, 85]), ar = d.pick([40, 50, 60]), v = N * (c / 100), u = N - v, cu = (u * ar) / 100, cv = (v * ar * (1 - ve / 100)) / 100;
        const O = ['No: most children were vaccinated, so most cases can be vaccinated children too', 'Yes: the vaccine does more harm than good', 'Yes: the vaccine must have been spoilt', 'No: the vaccinated cases must be wrong diagnoses'];
        return { kind: 'choice', stem: `In a school outbreak of measles ${fixed((100 * cv) / (cu + cv), 0)}% of the cases had been vaccinated. Of all pupils ${c}% had been vaccinated.`, ask: 'Does this show that the vaccine fails?', options: O, answer: O[0], solution: [`Take 1,000 pupils and a vaccine that is ${ve}% effective, with ${ar}% of the unvaccinated falling ill: ${fixed(cu, 0)} cases among ${fixed(u, 0)} unvaccinated and ${fixed(cv, 0)} among ${fixed(v, 0)} vaccinated. Compare the risks, not the cases.`] };
      },
    },
    {
      id: 'terms', depth: 'basic', make: (d) => {
        const [stem, k] = d.pick([['A trial randomises 20,000 volunteers to a vaccine or a placebo and keeps the cold chain under close watch.', 0], ['Children who got the vaccine in the routine programme are compared with children who did not.', 1], ['Unvaccinated infants fall ill less often in districts where the older children have been vaccinated.', 2], ['The cost of one life saved by the vaccine is worked out for the state.', 3]]);
        const O = ['Efficacy', 'Effectiveness', 'Herd (indirect) protection', 'Efficiency'];
        return { kind: 'choice', keep: true, stem, ask: 'What does this measure?', options: O, answer: O[k], solution: ['Efficacy: under the best conditions, in a trial. Effectiveness: under ordinary conditions. Herd protection: what vaccination does for those who are not vaccinated. Efficiency: what it achieves for the money.'] };
      },
    },
    {
      id: 'herd', depth: 'basic', make: (d) => {
        const r = d.pick([2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15]), out = 100 * (1 - 1 / r);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `Suppose that one case of a disease infects ${r} others on average when nobody is immune (the basic reproduction number, R₀).`, ask: 'What share of the people has to be immune before the disease declines?', answer: out, given: { r },
          slips: [{ value: 100 / r, say: 'That is the share that may stay susceptible.' }],
          solution: [`1 − 1 ÷ R₀ = 1 − 1 ÷ ${r} = ${pct(out)}. Then each case infects less than one other on average. The figure assumes that people mix evenly, which they do not.`],
        };
      },
    },
    {
      id: 'should-screen', depth: 'basic', make: (d) => {
        const [stem, right, wrong, why] = d.pick([
          ['A new blood test finds a rare brain disease ten years before it shows. There is no treatment, early or late.', 'No: finding it early would help nobody', ['Yes: early diagnosis is always better', 'Yes, if the test is cheap', 'Yes, if its sensitivity is above 95%'], 'Screening promises that early treatment does more good than late treatment. Without a treatment it brings only years of worry.'],
          ['A disease goes from its first change to its symptoms within two days.', 'No: there is no time in which screening could find it early', ['Yes: serious diseases should be screened for', 'Yes, once a year', 'Yes, if the specificity is high'], 'Screening needs a stage that can be recognised and that lasts long enough.'],
          ['Hypertension is common, gives no symptoms for years, is easy to measure, and treatment prevents strokes.', 'Yes: it meets the usual conditions for screening', ['No: it gives no symptoms', 'No: it is too common', 'No: treatment lasts for life'], 'An important problem, a silent stage, a simple test and a treatment that works: these are the conditions of Wilson and Jungner.'],
        ]);
        return { kind: 'choice', stem, ask: 'Should people be screened for it?', options: [right, ...wrong], answer: right, solution: [why] };
      },
    },
    {
      id: 'finds', depth: 'basic', make: (d) => {
        const N = d.pick([5000, 10000, 20000, 40000]), p = d.pick([0.5, 1, 2, 4]), se = d.pick([75, 80, 90, 95]), out = (N * p * se) / 10000;
        return {
          kind: 'number', dp: 0, unit: 'people', label: 'Cases found', tol: 0.6, rel: 0.003, stem: `${count(N)} women are screened for cervical precancer. ${p}% have it, and the test has a sensitivity of ${se}%.`, ask: 'How many cases will the test find?', answer: out, given: { N, p, se },
          slips: [{ value: (N * p) / 100, say: 'That is the number who have it. The test finds only some of them.' }],
          solution: [`With precancer: ${pct(p, 1)} of ${count(N)} = ${count((N * p) / 100)}. Found: ${se}% of these = ${count(out)}. Missed: ${count((N * p) / 100 - out)}.`],
        };
      },
    },
    {
      id: 'order', depth: 'basic', make: (d) => {
        const s = d.yes();
        const O = ['In series: test the positives again, and count only those positive twice', 'In parallel: use both tests on everybody, and count any positive', 'Only one of the two tests, chosen by its cost', 'Both tests, counting only people negative on both as cases'];
        return { kind: 'choice', stem: s ? 'A screening programme for HIV wants as few false alarms as possible.' : 'An emergency room has two quick tests for a heart attack and must not miss one.', ask: 'How should two tests be combined?', options: O.slice(0, 4), answer: s ? O[0] : O[1], solution: [s ? 'In series the specificity rises, and some sensitivity is lost. A false alarm would have to happen twice.' : 'In parallel the sensitivity rises, and some specificity is lost. A patient would have to be missed twice.'] };
      },
    },
    {
      id: 'lead', depth: 'basic', make: (d) => {
        const [a, b, c] = d.pick([[60, 63, 65], [55, 58, 61], [62, 66, 68]]);
        const O = [`None: she only knew of the disease ${b - a} years longer`, `She lived ${b - a} years longer`, `She lived ${c - a} years longer`, 'It cannot be said without the size of the tumour'];
        return { kind: 'choice', stem: `A cancer could have been found by screening at the age of ${a}. Without screening it gives symptoms at ${b}. Either way the patient dies at ${c}.`, ask: 'How much does the patient gain from being screened?', options: O, answer: O[0], solution: [`Survival after the diagnosis would rise from ${c - b} to ${c - a} years, and nobody would live a day longer. This is lead-time bias. Judge a screening programme by deaths in the population, in a randomised trial.`] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'screening-method', depth: 'intermediate', make: (d) => {
        const ppv = d.pick([70, 75, 80, 85, 90, 95]), ve = d.pick([0.7, 0.8, 0.85, 0.9]), pcv = Math.round((100 * (ppv / 100) * (1 - ve)) / (1 - (ppv / 100) * ve)), out = 100 * (1 - ((pcv / (100 - pcv)) * (100 - ppv)) / ppv);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.8, stem: `In an outbreak ${pcv}% of the cases had been vaccinated. In the population of the same age ${ppv}% are vaccinated.`, ask: 'What is the vaccine effectiveness by the screening method?', answer: out, given: { pcv, ppv },
          slips: [{ value: 100 - pcv, say: 'That is the share of cases who were not vaccinated.' }],
          solution: [`Odds of vaccination among the cases: ${pcv} ÷ ${100 - pcv} = ${fixed(pcv / (100 - pcv), 3)}; in the population: ${ppv} ÷ ${100 - ppv} = ${fixed(ppv / (100 - ppv), 3)}.`, `Effectiveness = 1 − ${fixed(pcv / (100 - pcv), 3)} ÷ ${fixed(ppv / (100 - ppv), 3)} = ${pct(out)}. It is quick, and it stands or falls with the coverage figure.`],
        };
      },
    },
    {
      id: 'critical', depth: 'intermediate', make: (d) => {
        const r = d.pick([3, 4, 5, 6, 8, 12]), e = r >= 8 ? d.pick([95, 97]) : d.pick([85, 90, 95]), out = (100 * (1 - 1 / r)) / (e / 100);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `A disease has an R₀ of ${r}. The vaccine protects ${e}% of those who get it.`, ask: 'What coverage is needed to bring the disease into decline?', answer: out, given: { r, e },
          slips: [{ value: 100 * (1 - 1 / r), say: `That is the share that has to be immune. Only ${e}% of the vaccinated become immune, so more have to be vaccinated.` }],
          solution: [`Immune share needed: 1 − 1 ÷ ${r} = ${pct(100 * (1 - 1 / r), 1)}. Divided by ${fixed(e / 100, 2)}: ${pct(out)}.`, 'For a disease that spreads as easily as measles the result can pass 100% when one dose protects too few. That is why there is a second dose.'],
        };
      },
    },
    {
      id: 'nnv', depth: 'intermediate', make: (d) => {
        const ar = d.pick([2, 4, 5, 8, 10, 20]), ve = d.pick([50, 60, 70, 80, 90]), out = Math.ceil(1 / ((ar / 1000) * (ve / 100)) - 1e-9);
        return {
          kind: 'number', dp: 0, unit: 'people', label: 'Number needed to vaccinate', tol: 1, rel: 0.004, stem: `Among unvaccinated people ${ar} in 1,000 are admitted with influenza in a season. The vaccine prevents ${ve}% of admissions.`, ask: 'How many people have to be vaccinated to prevent one admission?', answer: out, given: { ar, ve },
          slips: [{ value: Math.ceil(1000 / ar), say: 'That would need a vaccine that prevents every admission.' }],
          solution: [`Admissions prevented per person: ${ar} ÷ 1,000 × ${fixed(ve / 100, 2)} = ${fixed((ar / 1000) * (ve / 100), 5)}. Turned over: ${count(out)}. Herd protection, if there is any, makes the true number smaller.`],
        };
      },
    },
    {
      id: 'series', depth: 'intermediate', make: (d) => {
        const s1 = d.pick([80, 90, 95]), s2 = d.pick([80, 85, 90]), par = d.yes(), out = par ? 100 * (1 - (1 - s1 / 100) * (1 - s2 / 100)) : (s1 * s2) / 100;
        return {
          kind: 'number', dp: 1, unit: '%', stem: `Two tests have sensitivities of ${s1}% and ${s2}%, and they miss patients independently of each other. ${par ? 'Both are used on everybody, and one positive result is enough.' : 'The second is used only on those positive on the first, and both must be positive.'}`, ask: 'What is the sensitivity of the two together?', answer: out, given: { s1, s2, par: par ? 1 : 0 },
          slips: [{ value: par ? (s1 * s2) / 100 : 100 * (1 - (1 - s1 / 100) * (1 - s2 / 100)), say: par ? 'That is the sensitivity in series.' : 'That is the sensitivity in parallel.' }],
          solution: [par ? `A patient is missed only by both: ${fixed(1 - s1 / 100, 2)} × ${fixed(1 - s2 / 100, 2)} = ${fixed((1 - s1 / 100) * (1 - s2 / 100), 4)}. Sensitivity ${pct(out, 1)}.` : `A patient has to be found twice: ${fixed(s1 / 100, 2)} × ${fixed(s2 / 100, 2)} = ${pct(out, 1)}. What is lost in sensitivity comes back as specificity.`],
        };
      },
    },
    {
      id: 'tnd', depth: 'intermediate', make: (d) => {
        const n = d.pick([600, 800, 900]);
        const O = ['It compares people who all sought care, so care-seeking confounds less', 'It needs no laboratory', 'It gives the attack rate directly', 'It removes every confounder, like a randomised trial'];
        return { kind: 'choice', stem: `${n} patients with fever and cough are tested for influenza. Vaccination is compared between those who test positive and those who test negative.`, ask: 'What is the main merit of this test-negative design?', options: O, answer: O[0], solution: ['Cases and controls came through the same door for the same complaint. Age, season and other reasons for being vaccinated still have to be dealt with.'] };
      },
    },
    {
      id: 'length', depth: 'intermediate', make: (d) => {
        const [a, b] = d.pick([[84, 62], [79, 58], [88, 70]]);
        const O = ['Screening catches slow tumours more often than fast ones', 'Screening cures the patients', 'The tumours found between two rounds were overlooked by careless staff', 'Women who are screened are younger'];
        return { kind: 'choice', stem: `Five-year survival is ${a}% for breast cancers found by screening and ${b}% for cancers that showed themselves between two rounds.`, ask: 'Apart from lead time, what helps to explain the difference?', options: O, answer: O[0], solution: ['A slow tumour stays silent for years and is there to be found at any round. A fast one appears between rounds. This is length bias.'] };
      },
    },
    {
      id: 'programme-ppv', depth: 'intermediate', make: (d) => {
        const N = d.pick([10000, 20000, 50000]), p = d.pick([1, 2, 3]), se = d.pick([80, 85, 90]), sp = d.pick([88, 90, 92, 95]), tp = (N * p * se) / 10000, fp = (N * (100 - p) * (100 - sp)) / 10000;
        return {
          kind: 'number', dp: 0, unit: 'people', label: 'People to refer', rel: 0.004, tol: 1, stem: `A programme screens ${count(N)} adults. ${p}% have the disease; the test has a sensitivity of ${se}% and a specificity of ${sp}%. Everybody with a positive test is sent to the district hospital.`, ask: 'How many people will the hospital have to examine?', answer: tp + fp, given: { N, p, se, sp },
          slips: [{ value: tp, say: 'That counts only those who have the disease. The false alarms come too.' }],
          solution: [`True positives ${count(tp)}, false positives ${count(fp)}: ${count(tp + fp)} people, of whom ${pct((100 * tp) / (tp + fp), 0)} have the disease. Plan the second step before the first.`],
        };
      },
    },
    {
      id: 'or-ve', depth: 'intermediate', make: (d) => {
        const n1 = d.step(100, 200, 20), n0 = 2 * n1, a = Math.round(n1 * d.num(0.2, 0.4, 2)), c = Math.round(n0 * d.num(0.6, 0.8, 2)), or = (a * (n0 - c)) / ((n1 - a) * c), out = 100 * (1 - or);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.8, stem: 'A case-control study of rotavirus diarrhoea:', table: { columns: ['Vaccine', 'Cases', 'Controls'], rows: [['Given', String(a), String(c)], ['Not given', String(n1 - a), String(n0 - c)]] }, ask: 'What is the vaccine effectiveness?', answer: out, given: { a, b: c, c: n1 - a, d: n0 - c },
          slips: [{ value: 100 * or, say: 'That is the odds ratio, as a percentage. Take it from 100.' }],
          solution: [`Odds ratio = (${a} × ${n0 - c}) ÷ (${c} × ${n1 - a}) = ${fixed(or, 3)}. Effectiveness = 1 − ${fixed(or, 3)} = ${pct(out)}.`],
        };
      },
    },
    {
      id: 'overdiagnosis', depth: 'intermediate', make: (d) => {
        const y = d.pick([12, 15, 18]);
        const O = ['Overdiagnosis: some of the tumours found would never have caused trouble', 'The disease has become more common', 'The test misses the dangerous tumours', 'Deaths are recorded late'];
        return { kind: 'choice', stem: `After a screening programme for thyroid cancer began, the incidence rose threefold within ${y} years. Deaths from the disease did not change.`, ask: 'What is the most likely explanation?', options: O, answer: O[0], solution: ['Real harm comes with such a finding: surgery, tablets for life, fear. A programme should tell people about it before they are screened (Welch and Black, 2010).'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'indirect', depth: 'advanced', make: (d) => {
        const u0 = d.pick([12, 15, 20]), u1 = d.pick([6, 7, 8]), v1 = d.pick([1.5, 2, 2.5]), total = d.yes();
        const out = 100 * (1 - (total ? v1 : u1) / u0);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.7, stem: `Villages are randomised. In control villages the attack rate is ${u0} per 1,000. In vaccine villages it is ${v1} per 1,000 in the vaccinated and ${u1} per 1,000 in those who were not vaccinated.`, ask: total ? 'What is the total effectiveness, for a person who is vaccinated in a vaccinated village?' : 'What is the indirect effectiveness, for a person who is not vaccinated?', answer: out, given: { u0, u1, v1, total: total ? 1 : 0 },
          slips: [{ value: 100 * (1 - v1 / u1), say: 'That compares two groups inside the vaccine villages, and gives the direct effect.' }],
          solution: [total ? `Compare the vaccinated with people in control villages: 1 − ${v1} ÷ ${u0} = ${pct(out)}. It joins the direct and the indirect effect.` : `Compare the unvaccinated of the two kinds of village: 1 − ${u1} ÷ ${u0} = ${pct(out)}.`, 'Only a design that vaccinates whole groups can separate these effects (Halloran and colleagues, 1999).'],
        };
      },
    },
    {
      id: 'waning', depth: 'advanced', make: (d) => {
        const O = ['Report effectiveness by time since vaccination', 'Report one average over the whole period', 'Leave out everyone vaccinated long ago', 'Add the unvaccinated to the group vaccinated long ago'];
        const m = d.pick([6, 9, 12]);
        return { kind: 'choice', stem: `A vaccine study lasts two years. Protection seems strong in the first ${m} months and weak later.`, ask: 'How should the result be given?', options: O, answer: O[0], solution: ['An average depends on how long the study happened to last. Protection by time since the dose tells when a booster is due. Watch the comparison too: the unvaccinated who are most at risk fall ill first, and this alone can look like waning.'] };
      },
    },
    {
      id: 'healthy', depth: 'advanced', make: (d) => {
        const v = d.pick([42, 46, 51]);
        const O = ['Frail people near the end of life are vaccinated less often', 'The vaccine also prevents other diseases', 'Influenza circulates unseen in summer', 'The records count some deaths twice'];
        return { kind: 'choice', stem: `In records of elderly people the influenza vaccine "prevents" ${v}% of all deaths, even in the months before influenza arrives.`, ask: 'What is the most likely explanation?', options: O, answer: O[0], solution: ['The effect appears where none is possible, so it comes from who gets vaccinated: the healthy vaccinee effect. Looking at a period without the disease is a good test for hidden confounding.'] };
      },
    },
    {
      id: 'dependent', depth: 'advanced', make: (d) => {
        const s1 = d.pick([85, 90]), s2 = d.pick([80, 85]);
        const O = [`Lower than ${fixed(100 * (1 - (1 - s1 / 100) * (1 - s2 / 100)), 1)}%`, `Exactly ${fixed(100 * (1 - (1 - s1 / 100) * (1 - s2 / 100)), 1)}%`, `Higher than ${fixed(100 * (1 - (1 - s1 / 100) * (1 - s2 / 100)), 1)}%`, `${fixed((s1 * s2) / 100, 1)}%`];
        return { kind: 'choice', keep: true, stem: `Two tests with sensitivities of ${s1}% and ${s2}% are used in parallel. Both look for antibodies, and both tend to miss patients in the first week.`, ask: 'What is the true sensitivity of the pair?', options: O, answer: O[0], solution: ['The formula takes the misses as independent. Here the same patients are missed twice, so the second test adds less than it promises. Study the pair in the same patients.'] };
      },
    },
    {
      id: 'nns', depth: 'advanced', make: (d) => {
        const m = d.pick([3, 4, 5, 8]), rr = d.pick([0.75, 0.8, 0.85, 0.9]), out = Math.ceil(1 / ((m / 1000) * (1 - rr)) - 1e-9);
        return {
          kind: 'number', dp: 0, unit: 'people', label: 'Number needed to screen', tol: 1, rel: 0.004, stem: `Without screening ${m} in 1,000 people die of a cancer within ten years. In a randomised trial screening lowers this risk by a factor of ${rr}.`, ask: 'How many people have to be invited to prevent one death in ten years?', answer: out, given: { m, rr },
          slips: [{ value: Math.ceil(1 / (1 - rr)), say: 'That leaves out how rare the death is: use the absolute difference.' }],
          solution: [`Deaths prevented per person: ${m} ÷ 1,000 × ${fixed(1 - rr, 2)} = ${fixed((m / 1000) * (1 - rr), 5)}. Turned over: ${count(out)}.`, 'Set beside it how many of them will have a false alarm, and how many will be treated for nothing.'],
        };
      },
    },
    {
      id: 'post-serial', depth: 'advanced', make: (d) => {
        const p = d.pick([1, 2, 5]), a = [d.pick([90, 95]), d.pick([88, 90])], b = [d.pick([85, 90]), d.pick([95, 97])], tp = (p * a[0] * b[0]) / 10000, fp = ((100 - p) * (100 - a[1]) * (100 - b[1])) / 10000, out = (100 * tp) / (tp + fp);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.7, rel: 0.012, stem: `Screening in two steps, prevalence ${p}%. Step 1: sensitivity ${a[0]}%, specificity ${a[1]}%. Step 2, for those positive: sensitivity ${b[0]}%, specificity ${b[1]}%. The errors are independent.`, ask: 'What share of the people positive on both tests has the disease?', answer: out, given: { p, a, b },
          solution: [`Of 10,000 people ${count(100 * p)} have the disease; ${fixed(100 * tp, 1)} are positive twice.`, `Of the other ${count(100 * (100 - p))}, ${fixed(100 * fp, 1)} are positive twice.`, `${fixed(100 * tp, 1)} ÷ ${fixed(100 * (tp + fp), 1)} = ${pct(out)}. After the first step alone it would be ${pct((100 * p * a[0]) / (p * a[0] + (100 - p) * (100 - a[1])), 0)}.`],
        };
      },
    },
    {
      id: 'uneven', depth: 'advanced', make: (d) => {
        const c = d.pick([92, 94, 95]);
        const O = ['The unvaccinated live close together, and there the disease can spread', `A coverage of ${c}% is always too low`, 'The vaccine has lost its power', 'R₀ falls as coverage rises'];
        return { kind: 'choice', stem: `A district reports a measles coverage of ${c}%, above the threshold worked out from R₀. Yet a hamlet has an outbreak.`, ask: 'What is the most likely explanation?', options: O, answer: O[0], solution: ['The threshold assumes that everybody mixes with everybody. Averages hide pockets. Look at coverage by village and hamlet, and at who is left out each time (Fine and colleagues, 2011).'] };
      },
    },
    {
      id: 'mortality-end', depth: 'advanced', make: (d) => {
        const O = ['Deaths from the cancer among all who were invited, compared by random group', 'Five-year survival of the patients whose cancer was found', 'The number of early cancers found', 'The share of invited people who came'];
        const n = d.pick([40000, 60000, 90000]);
        return { kind: 'choice', stem: `A trial randomises ${count(n)} people to an invitation for screening or to none.`, ask: 'Which outcome shows best whether screening works?', options: O, answer: O[0], solution: ['Survival from diagnosis is distorted by lead time, length and overdiagnosis. Mortality among all who were randomised is not. Keep those who did not come in their group, or the comparison loses its protection.'] };
      },
    },
  ],
};

export default VACCINES;
