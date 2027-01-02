/* Practice bank: trials and operational research. The trials are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';

const pct = (x, dp = 1) => `${fixed(100 * x, dp)}%`;
/** Two groups of a trial: events and patients. */
const arms = (d, lo = 0.08, hi = 0.3) => { const n1 = d.step(120, 400, 10), n0 = n1 + d.pick([-4, -2, 0, 2, 3]), p0 = d.num(lo, hi, 2), a = Math.round(n1 * p0 * d.num(0.5, 0.85, 2)), c = Math.round(n0 * p0); return { a, n1, c, n0 }; };
const WHO = ['The patients', 'The doctors who treat', 'Those who measure the outcome', 'Nobody'];
const IMPLEMENT = {
  Acceptability: 'Those concerned find the new practice agreeable.', Adoption: 'The decision to start using it.', Fidelity: 'It is done as it was designed.', Reach: 'The share of those entitled who get it (Proctor calls it penetration).', Sustainability: 'It goes on after the project has ended.',
};

export const TRIALS_BANK = {
  id: 'trials', stage: 'design', version: 1, title: 'Trials and Operational Research',
  lede: 'Planning a fair comparison, reading its result, and asking whether a proven practice works in a programme.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'no-control', depth: 'basic', make: (d) => {
        const [w, t] = d.pick([['a cough', 'a herbal syrup'], ['a sprained ankle', 'an ointment'], ['diarrhoea', 'a new powder']]), p = d.int(76, 92);
        const O = ['Most would have got better without it', `${100 - p}% did not get better`, 'The patients knew what they were given', 'One week is too long'];
        return { kind: 'choice', stem: `${p}% of patients with ${w} are well a week after they were given ${t}. The maker calls it effective.`, ask: 'What is the main objection?', options: O, answer: O[0], solution: ['Without a control group nobody knows how many would have recovered anyway. Time heals many things, and people seek help when they feel worst.'] };
      },
    },
    {
      id: 'difference', depth: 'basic', make: (d) => {
        const t = arms(d), p1 = t.a / t.n1, p0 = t.c / t.n0;
        return {
          kind: 'number', dp: 1, unit: 'points', label: 'Percentage points', stem: `${t.a} of ${t.n1} patients with the new drug and ${t.c} of ${t.n0} with the old one have a wound infection.`, ask: 'By how many percentage points is the risk lower with the new drug?', answer: 100 * (p0 - p1), given: t,
          slips: [{ value: 100 * (1 - p1 / p0), say: 'That is the relative reduction. The question asks for the difference between the two risks.' }, { value: t.c - t.a, say: 'Turn the numbers into percentages first.' }],
          solution: [`${pct(p0)} − ${pct(p1)} = ${fixed(100 * (p0 - p1), 1)} points: about ${fixed(100 * (p0 - p1), 0)} infections fewer for 100 patients treated.`],
        };
      },
    },
    {
      id: 'relative', depth: 'basic', make: (d) => {
        const t = arms(d), p1 = t.a / t.n1, p0 = t.c / t.n0;
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.8, stem: `The risk of a stroke is ${pct(p1)} with the new tablet and ${pct(p0)} with the old one.`, ask: 'What is the relative risk reduction?', answer: 100 * (1 - Number(fixed(100 * p1, 1)) / Number(fixed(100 * p0, 1))), given: { p1: Number(fixed(100 * p1, 1)), p0: Number(fixed(100 * p0, 1)) },
          slips: [{ value: 100 * (p0 - p1), say: 'That is the absolute difference, in percentage points.' }, { value: (100 * p1) / p0, say: 'That is the relative risk. Take it from 100%.' }],
          solution: [`1 − ${fixed(100 * p1, 1)} ÷ ${fixed(100 * p0, 1)} = ${fixed(100 * (1 - p1 / p0), 0)}%. An advertisement prefers this figure. Ask for the absolute difference, ${fixed(100 * (p0 - p1), 1)} points, as well.`],
        };
      },
    },
    {
      id: 'flow', depth: 'basic', make: (d) => {
        const g = d.step(90, 220, 10), x = d.int(35, 90), r = d.int(12, 48), all = 2 * g + x + r;
        return {
          kind: 'number', exact: true, dp: 0, unit: 'patients', stem: `${count(all)} patients were assessed for a trial. ${x} did not meet the criteria and ${r} refused. All others were randomised to two equal groups.`, ask: 'How many are in each group?', answer: g, given: { all, x, r },
          slips: [{ value: all / 2, say: 'Take off those who were left out and those who refused first.' }, { value: all - x - r, say: 'That is both groups together.' }],
          solution: [`(${count(all)} − ${x} − ${r}) ÷ 2 = ${g}. The flow diagram of CONSORT shows all these numbers, so that the reader can judge for whom the trial speaks.`],
        };
      },
    },
    {
      id: 'blinded', depth: 'basic', make: (d) => {
        const k = d.int(0, 3);
        const S = ['The tablets look the same. The doctors have the list and choose the dose by it, and they also judge the outcome.', 'The patients can feel which treatment they have. The surgeon who checks them is not told and treats all alike; the outcome is read by the patients on a scale.', 'Patients and physiotherapists know the treatment. The X-rays are read by someone who does not.', 'Everybody knows who was operated, also those who measure how the knee bends.'];
        return { kind: 'choice', keep: true, stem: S[k], ask: 'Who is blind in this trial?', options: WHO, answer: WHO[k], solution: ['"Double-blind" means different things to different people. Write who did not know: patients, those who treat, those who measure (Schulz and Grimes, 2002). The last is possible in nearly every trial.'] };
      },
    },
    {
      id: 'primary', depth: 'basic', make: (d) => {
        const w = d.pick([8, 12, 16]);
        const O = [`Mean haemoglobin after ${w} weeks`, 'Improvement of anaemia', 'Haemoglobin, ferritin, weight, appetite and quality of life', 'The outcome that shows the clearest difference'];
        return { kind: 'choice', stem: 'A trial compares two iron tablets in anaemic women.', ask: 'Which is the best primary outcome for the protocol?', options: O, answer: O[0], solution: ['One outcome, with its unit and its time. "Improvement" can be bent to fit any result; five outcomes give five chances of a false alarm; and the last one is chosen after looking.'] };
      },
    },
    {
      id: 'baseline', depth: 'basic', make: (d) => {
        const p = d.pick(['0.04', '0.03', '0.02']);
        const O = ['None: after proper randomisation any difference is due to chance', 'It proves that the randomisation failed', 'It shows that age must be left out of the analysis', 'It shows that the groups are equal in everything else'];
        return { kind: 'choice', stem: `Table 1 of a randomised trial gives a p-value for each characteristic at the start. For age p = ${p}.`, ask: 'What does this p-value tell us?', options: O, answer: O[0], solution: ['The test asks whether chance could have made the difference, and we know that it did. What counts is whether the difference is large and the factor matters. Adjust for strong prognostic factors named in the protocol (Assmann and colleagues, 2000).'] };
      },
    },
    {
      id: 'within', depth: 'basic', make: (d) => {
        const w = d.pick(['yoga', 'a diet sheet', 'daily walking']);
        const O = ['The two groups were never compared with each other', 'A paired test should not be used before and after', 'The control group got better too little', 'Nothing: only one of the p-values is below 0.05'];
        return { kind: 'choice', stem: `Blood pressure fell with ${w} (p = 0.02) and in the control group (p = 0.09). The authors conclude that ${w} lowers blood pressure.`, ask: 'What is wrong?', options: O, answer: O[0], solution: ['Two falls of nearly the same size can have p-values on either side of 0.05. Compare the changes, or better the final values adjusted for the first ones, between the groups (Bland and Altman, 2011).'] };
      },
    },
    {
      id: 'comparator', depth: 'basic', make: (d) => {
        const w = d.pick(['severe malaria', 'bacterial meningitis', 'drug-sensitive tuberculosis']);
        const O = ['The best treatment that has been proven', 'A placebo', 'No treatment', 'A lower dose of the new drug'];
        return { kind: 'choice', stem: `A new drug for ${w} is to be tested. An effective treatment exists.`, ask: 'What should the control group get?', options: O, answer: O[0], solution: ['To withhold an effective treatment from people with a deadly disease would be wrong. It is also the more useful question: is the new drug better than, or as good as, what we have?'] };
      },
    },
    {
      id: 'register', depth: 'basic', make: (d) => {
        const O = ['Before the first participant is enrolled', 'Before the results are analysed', 'When the paper is submitted', 'Only if the trial is paid for by a company'];
        const n = d.pick([40, 120, 300]);
        return { kind: 'choice', stem: `You plan a trial of ${n} participants in India.`, ask: 'When must it be registered in the Clinical Trials Registry-India (CTRI)?', options: O, answer: O[0], solution: ['Registration fixes the question and the primary outcome while nobody knows the result. Journals that follow the ICMJE do not accept a trial registered later.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'as-randomised', depth: 'intermediate', make: (d) => {
        const n = d.step(150, 300, 10), x = d.int(18, 40), a = d.int(6, 14), b = d.int(6, 12);
        return {
          kind: 'number', dp: 1, unit: '%', stem: `${n} patients are randomised to surgery. ${n - x} have the operation, and ${a} of these die. The other ${x} are too ill for it and get tablets; ${b} of these die.`, ask: 'What is the risk of death in the surgery group by intention to treat?', answer: (100 * (a + b)) / n, given: { n, x, a, b },
          slips: [{ value: (100 * a) / (n - x), say: 'That counts only those who were fit enough for the operation. The others belong to the group as well.' }, { value: (100 * a) / n, say: 'The deaths without an operation belong to the group too.' }],
          solution: [`(${a} + ${b}) ÷ ${n} × 100 = ${fixed((100 * (a + b)) / n, 1)}%. Per protocol it would look like ${fixed((100 * a) / (n - x), 1)}%, because the illest were taken out of one group only.`],
        };
      },
    },
    {
      id: 'margin', depth: 'intermediate', make: (d) => {
        const m = d.pick([5, 8, 10]), k = d.int(0, 3);
        const O = ['The new drug is better', 'The new drug is not worse by more than the margin', 'The question stays open', 'The new drug is worse by more than the margin'];
        const C = [[d.num(1.2, 2.4, 1), d.num(4.5, 8, 1)], [-m + d.num(0.8, 2.2, 1), d.num(0.6, 2.4, 1)], [-m - d.num(1.1, 3.5, 1), d.num(0.8, 3.2, 1)], [-m - d.num(6, 9, 1), -m - d.num(0.6, 2, 1)]][k], sg = (v) => `${v < 0 ? '−' : ''}${fixed(Math.abs(v), 1)}`;
        return { kind: 'choice', keep: true, stem: `A trial asks whether a shorter course cures as well as the usual one. The margin was set at ${m} points. Cure, new minus usual: ${sg((C[0] + C[1]) / 2)} points (95% CI ${sg(C[0])} to ${sg(C[1])}).`, ask: 'What follows?', options: O, answer: O[k], solution: [[`The whole interval lies above 0, so the new course is better, and not only as good.`, `The worst that the data allow is ${sg(C[0])} points, and that is inside the margin of −${m}.`, `The interval reaches beyond −${m}: the new course may be too much worse, or may be as good. A larger trial is needed.`, `Even the best value of the interval lies below −${m}.`][k], 'Look at the lower limit, not at a p-value for "no difference".'] };
      },
    },
    {
      id: 'where-margin', depth: 'intermediate', make: (d) => {
        const O = ['From what the usual treatment is known to achieve, and from what patients would accept, before the trial', 'From the difference that the trial finds', 'It is always 10 percentage points', 'From the number of patients that can be enrolled'];
        const w = d.pick(['an antibiotic', 'a shorter TB regimen', 'a cheaper vaccine']);
        return { kind: 'choice', stem: `A non-inferiority trial of ${w} needs a margin.`, ask: 'Where should it come from?', options: O, answer: O[0], solution: ['It must be smaller than the proven effect of the usual treatment, or a useless drug could pass. Within that, ask what loss patients would accept for the gain in cost, time or comfort (Piaggio and colleagues, 2012).'] };
      },
    },
    {
      id: 'both-analyses', depth: 'intermediate', make: (d) => {
        const O = ['By intention to treat and per protocol, and both should agree', 'Only by intention to treat', 'Only per protocol', 'As treated, leaving out the randomisation'];
        const p = d.pick([12, 15, 20]);
        return { kind: 'choice', stem: `In a non-inferiority trial ${p}% of the patients do not take the drug that they were given.`, ask: 'How should the trial be analysed?', options: O, answer: O[0], solution: ['Patients who do not take their drug make the two groups alike. In a trial for superiority that is the cautious side. In one for non-inferiority it helps the new drug to pass.'] };
      },
    },
    {
      id: 'purpose', depth: 'intermediate', make: (d) => {
        const prag = d.yes();
        const O = ['Pragmatic: does it work in ordinary practice?', 'Explanatory: can it work under the best conditions?', 'Descriptive: how common is the disease?'];
        return { kind: 'choice', keep: true, stem: prag ? 'A trial takes all patients with high blood pressure who come to 40 health centres. The staff on duty give the tablets, nobody is reminded, and deaths and admissions are taken from the records.' : 'A trial takes patients of 40 to 60 years without any other disease, in one research unit. A nurse watches every dose, and those who miss two are taken out.', ask: 'What kind of trial is this?', options: O, answer: O[prag ? 0 : 1], solution: ['Both are fair questions. PRECIS-2 gives nine marks for how close a trial is to ordinary practice, from who may enter to how the data are analysed. A programme needs the pragmatic answer before it spends money.'] };
      },
    },
    {
      id: 'composite', depth: 'intermediate', make: (d) => {
        const x = d.int(40, 60), y = x + d.int(38, 60);
        const O = ['The gain lies in admissions; deaths did not change', 'The drug prevents deaths', 'The composite outcome was too rare', 'The drug increases the number of deaths'];
        return { kind: 'choice', stem: 'The primary outcome is "death, infarction or admission for chest pain". The abstract reports that the drug lowers it by a quarter.', table: { columns: ['Outcome', 'Drug', 'Placebo'], rows: [['Death', '31', '30'], ['Infarction', '44', '47'], ['Admission for chest pain', String(x), String(y)]] }, ask: 'What does the table show?', options: O, answer: O[0], solution: ['A composite outcome collects more events and hides which of them moved. Always look at its parts.'] };
      },
    },
    {
      id: 'surrogate', depth: 'intermediate', make: (d) => {
        const [a, b] = d.pick([['HbA1c', 'heart attacks and deaths'], ['bone density', 'fractures'], ['the irregular beats on the ECG', 'sudden deaths']]);
        const O = [`A change in ${a} need not bring fewer ${b}`, `${a[0].toUpperCase()}${a.slice(1)} cannot be measured exactly`, 'The trial should have had no control group', 'A surrogate outcome needs more patients'];
        return { kind: 'choice', stem: `A trial shows that a drug improves ${a}. The leaflet says that it prevents ${b}.`, ask: 'What is the problem?', options: O, answer: O[0], solution: [`This is a surrogate, a measure that stands in for what matters. Some drugs have improved the surrogate and harmed the patients. Ask for a trial with the outcome that matters to them.`] };
      },
    },
    {
      id: 'uneven-loss', depth: 'intermediate', make: (d) => {
        const a = d.int(4, 7), b = d.int(19, 27);
        const O = ['Those who left may differ between the groups, and the comparison is no longer fair', 'The trial has too few patients to be analysed', 'Loss to follow-up does not matter after randomisation', 'The missing patients must be counted as cured'];
        return { kind: 'choice', stem: `In a trial of a diet against usual care, ${b}% of the diet group and ${a}% of the others did not come to the last visit. Those who came had lost 4 kg more with the diet.`, ask: 'What is the main concern?', options: O, answer: O[0], solution: ['People who do not lose weight stop coming. Randomisation protects the start only. Chase the missing, say why they left, and show how the result changes under unkind assumptions.'] };
      },
    },
    {
      id: 'attention', depth: 'intermediate', make: (d) => {
        const w = d.pick(['breathing exercises', 'a phone app', 'a relaxation tape']);
        const O = ['The attention of the nurse may have helped, and not the treatment', 'The groups were too large', 'Pain cannot be an outcome', 'The nurse should have chosen the patients'];
        return { kind: 'choice', stem: `A nurse visits one group every week to teach ${w}. The other group is seen only at the end. Pain is lower in the first group.`, ask: 'What else could explain the difference?', options: O, answer: O[0], solution: ['The groups differ in two things. Give the controls as many visits with other content, and let someone who does not know the group ask about the pain.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'many-tests', depth: 'advanced', make: (d) => {
        const k = d.pick([3, 4, 5, 6, 8, 10, 12, 20]);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.8, stem: `A useless drug is compared with a placebo for ${k} independent outcomes, each tested at the 5% level.`, ask: 'What is the chance that at least one comes out "significant"?', answer: 100 * (1 - 0.95 ** k), given: { k },
          slips: [{ value: 5 * k, say: 'Adding up is too high, because two false alarms can come together. Use 1 − 0.95 to the power of the number of tests.' }, { value: 5, say: 'That is for a single test.' }],
          solution: [`1 − 0.95 to the power ${k} = ${fixed(100 * (1 - 0.95 ** k), 0)}%. Name one primary outcome beforehand, and report all others as what they are.`],
        };
      },
    },
    {
      id: 'early', depth: 'advanced', make: (d) => {
        const e = d.pick([38, 46, 57]), r = d.pick(['0.35', '0.41', '0.44']);
        const O = ['It is probably too good: trials are stopped on a random high', 'It is the best estimate, because the trial was randomised', 'It is too cautious, because patients were missing', 'It cannot be used at all'];
        return { kind: 'choice', stem: `A trial is stopped early for benefit after ${e} events. The relative risk is ${r}.`, ask: 'How should this estimate be taken?', options: O, answer: O[0], solution: ['In 91 trials that were stopped early the relative risks were on average 0.71 times those of other trials of the same question (Bassler and colleagues, 2010). The fewer the events, the larger the gap.'] };
      },
    },
    {
      id: 'subgroups', depth: 'advanced', make: (d) => {
        const a = d.num(4.5, 8.5, 1), b = d.num(0.5, 3.5, 1), s = d.num(1.6, 3, 1), t = d.num(1.6, 3, 1), z = (a - b) / Math.hypot(s, t);
        return {
          kind: 'number', dp: 2, tol: 0.011, stem: `A drug lowers blood pressure by ${fixed(a, 1)} mmHg in women (standard error ${fixed(s, 1)}) and by ${fixed(b, 1)} mmHg in men (standard error ${fixed(t, 1)}).`, ask: 'What is z for the test whether the effect differs between women and men?', answer: z, given: { a, b, s, t },
          slips: [{ value: (a - b) / (s + t), say: 'Standard errors of independent estimates add as squares.' }, { value: a / s, say: 'That tests the effect in women alone.' }],
          solution: [`(${fixed(a, 1)} − ${fixed(b, 1)}) ÷ √(${fixed(s, 1)}² + ${fixed(t, 1)}²) = ${fixed(z, 2)}. ${Math.abs(z) < 1.96 ? 'Below 1.96: the trial does not show that the effect differs, even if it is "significant" in one sex only.' : 'Above 1.96: the effect may differ. Was this subgroup named in the protocol?'}`],
        };
      },
    },
    {
      id: 'switched', depth: 'advanced', make: (d) => {
        const O = ['The outcome may have been chosen because it was the one that worked', 'Six weeks is too short for depression', 'Registries contain many mistakes', 'A secondary outcome is always less reliable'];
        const w = d.pick([12, 24, 26]);
        return { kind: 'choice', stem: `The registry gives depression after ${w} weeks as the primary outcome. The paper calls depression after 6 weeks primary, and mentions week ${w} nowhere.`, ask: 'Why does this matter?', options: O, answer: O[0], solution: ['Of 102 Danish trials, 62% had at least one primary outcome that was changed, introduced or left out between protocol and paper (Chan and colleagues, 2004). Compare each trial that you appraise with its entry in the registry.'] };
      },
    },
    {
      id: 'dilution', depth: 'advanced', make: (d) => {
        const e = d.pick([10, 12, 15, 20]), a = d.pick([10, 15, 20, 25]), b = d.pick([5, 8, 10]);
        return {
          kind: 'number', dp: 1, unit: 'points', stem: `A vaccine would raise protection by ${e} points if everybody followed the plan. In the trial ${a}% of the vaccine group miss it, and ${b}% of the controls get it elsewhere.`, ask: 'What difference should an analysis by intention to treat expect, effect × (1 − missed − crossed over)?', answer: e * (1 - (a + b) / 100), given: { e, a, b },
          slips: [{ value: e * (1 - a / 100), say: 'The controls who got the vaccine make the groups alike as well.' }],
          solution: [`${e} × (1 − ${fixed(a / 100, 2)} − ${fixed(b / 100, 2)}) = ${fixed(e * (1 - (a + b) / 100), 1)} points. The sample has to grow by 1 ÷ ${fixed(1 - (a + b) / 100, 2)}² = ${fixed(1 / (1 - (a + b) / 100) ** 2, 1)} times to find it.`],
        };
      },
    },
    {
      id: 'implementation', depth: 'advanced', make: (d) => {
        const names = Object.keys(IMPLEMENT), k = d.int(0, 4);
        const S = ['ASHAs are asked whether they find the new counselling card agreeable and would like to go on with it.', 'Of 60 health centres 44 decide to start the new screening.', 'An observer ticks how many of the twelve steps of the protocol are really carried out.', 'Of 2,300 women who ought to be screened, 890 are.', 'Two years after the project staff have left, 31 of the 44 centres still screen.'][k];
        return { kind: 'choice', keep: true, stem: S, ask: 'Which outcome of implementation is measured?', options: names, answer: names[k], solution: [`${names[k]}: ${IMPLEMENT[names[k]][0].toLowerCase()}${IMPLEMENT[names[k]].slice(1)} These outcomes (Proctor and colleagues, 2011) come before any effect on health: what is not done cannot help.`] };
      },
    },
    {
      id: 'hybrid', depth: 'advanced', make: (d) => {
        const k = d.int(0, 2);
        const O = ['Type 1: mainly the effect on health, with a look at how it is put into practice', 'Type 2: both with equal weight', 'Type 3: mainly how it is put into practice, with a look at health'];
        const S = ['A trial tests whether a new drug regimen cures more patients. Besides, nurses are interviewed about what hindered them.', 'A trial tests a new regimen against the old one, and at the same time two ways of training the staff against each other.', 'Treatment guidelines are known to work. A trial compares two ways of getting doctors to follow them, and also notes the blood pressure of the patients.'][k];
        return { kind: 'choice', keep: true, stem: S, ask: 'Which type of hybrid trial is this?', options: O, answer: O[k], solution: ['The more is known about the effect, the further the question may move towards practice (Curran and colleagues, 2012).'] };
      },
    },
    {
      id: 'factorial', depth: 'advanced', make: (d) => {
        const n = d.pick([800, 1200, 2000]);
        const O = ['Two questions are answered with the patients of one trial, if the drugs do not change each other\'s effect', 'Each drug is tested in a quarter of the patients only', 'No patient has to go without a drug', 'The sample size is four times as large'];
        return { kind: 'choice', stem: `${count(n)} patients are randomised twice: aspirin or not, and a vitamin or not. Four groups arise.`, ask: 'What is the advantage of this factorial trial?', options: O, answer: O[0], solution: [`Aspirin is compared in all ${count(n)}: half with, half without, and the vitamin is spread evenly over both. If the two drugs strengthen or weaken each other, the simple reading fails, and the trial is too small to show it.`] };
      },
    },
  ],
};

export default TRIALS_BANK;
