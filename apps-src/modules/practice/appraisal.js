/* Practice bank: critical appraisal. The studies are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';

const THREE = ['Is it true?', 'How large is the effect?', 'Does it hold for my patients?'];
const BIAS = ['Selection bias', 'Performance bias', 'Detection bias', 'Attrition bias', 'Reporting bias'];
const TOOL = ['RoB 2', 'ROBINS-E', 'QUADAS-3', 'AMSTAR 2', 'PROBAST+AI'];
const OVERALL = ['Low risk of bias', 'Some concerns', 'High risk of bias'];

export const APPRAISAL_BANK = {
  id: 'appraisal', stage: 'synthesise', version: 1, title: 'Critical Appraisal',
  lede: 'Is it true, how large is it, and for whom? Finding the weak spot of a study, and judging how much it matters.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'order', depth: 'basic', make: (d) => {
        const O = ['The methods', 'The conclusion of the abstract', 'The introduction', 'The list of authors'];
        return { kind: 'choice', stem: d.pick(['You have ten minutes for a paper.', 'A newspaper reports a new cure. You have found the paper, and have ten minutes.', 'The visitor of a company leaves a paper on your table.']), ask: 'Which part tells you whether its result can be believed?', options: O, answer: O[0], solution: ['Only the methods tell how the numbers came about. Read the question first, then the methods, then the main result. Leave the conclusion of the authors to the end, and write your own before you look at it.'] };
      },
    },
    {
      id: 'three-questions', depth: 'basic', make: (d) => {
        const [k, stem] = d.pick([[0, 'A third of the patients were never seen again.'], [0, 'The doctors knew which treatment the next patient would get.'], [1, 'The blood pressure fell by 2 mmHg more with the new tablet.'], [1, 'The confidence interval runs from 1 to 40 fewer deaths.'], [2, 'All patients were men under 40 from one factory.'], [2, 'The operation was done by surgeons who do 500 of them a year.']]);
        return { kind: 'choice', keep: true, stem: `You read: "${stem}"`, ask: 'Which of the three questions does this touch first?', options: THREE, answer: THREE[k], solution: ['Keep them apart. A biased study is not saved by a large effect, and a perfect one may speak of people whom you never see.'] };
      },
    },
    {
      id: 'bias-name', depth: 'basic', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'The sicker patients were given the old treatment, as the doctors could choose.', 'The groups differed from the start.'],
          [1, 'The patients of the new treatment were visited every week, the others were not.', 'The groups were treated differently in other ways as well.'],
          [2, 'The nurse who measured the pain knew who had got the new drug, and hoped that it worked.', 'The outcome was measured differently in the two groups.'],
          [3, 'Of the new group 30% left, mostly because of side effects. Only those who stayed were analysed.', 'Those who left differ from those who stayed.'],
          [4, 'Nine outcomes were measured. The paper reports the two that were significant.', 'What is reported depends on the result.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'Which kind of bias is this?', options: BIAS, answer: BIAS[k], solution: [why] };
      },
    },
    {
      id: 'nnt', depth: 'basic', make: (d) => {
        const p0 = d.pick([20, 24, 30, 40, 50, 60, 80]), less = d.pick([4, 5, 6, 8, 10, 12].filter((x) => x <= p0 / 2));
        return {
          kind: 'number', exact: true, dp: 0, unit: 'patients', stem: `In a trial ${p0} of 1,000 patients had a stroke with the old tablet, and ${p0 - less} of 1,000 with the new one.`, ask: 'How many have to be treated with the new one to prevent one stroke (round up)?', answer: Math.ceil(1000 / less), given: { p0, p1: p0 - less },
          slips: [{ value: Math.round((100 * less) / p0), say: 'That is the relative reduction in per cent. Divide 1,000 by the number of strokes that are prevented.' }, { value: less, say: 'So many strokes are prevented among 1,000. How many patients is that for each one?' }],
          solution: [`${p0} − ${p0 - less} = ${less} fewer in 1,000. 1,000 ÷ ${less} = ${fixed(1000 / less, 1)}${1000 % less ? `, so ${Math.ceil(1000 / less)}` : ''}. Against this stand the price and the side effects in all of them.`],
        };
      },
    },
    {
      id: 'headline', depth: 'basic', make: (d) => {
        const n = d.pick([1000, 2000, 5000]), a = d.pick([2, 4, 6]);
        const O = [`${a / 2} fewer ${a === 2 ? 'person falls' : 'people fall'} ill among ${count(n)}`, 'Half of all people are protected', `${count(n / 2)} people are spared`, 'Nothing: percentages cannot be halved'];
        return { kind: 'choice', stem: `"New tea halves the risk of a rare cancer!" In the paper ${a} of ${count(n)} people without the tea fell ill, and ${a / 2} of ${count(n)} with it.`, ask: 'What does the headline mean for these people?', options: O, answer: O[0], solution: [`From ${a} to ${a / 2} in ${count(n)}: a half of very little is very little. Look for the absolute numbers, and for the confidence interval, which is wide with so few cases.`] };
      },
    },
    {
      id: 'peer-reviewed', depth: 'basic', make: (d) => {
        const O = ['Two or three people have read the manuscript, mostly without seeing the data', 'Somebody has repeated the analysis', 'The result has been confirmed', 'The methods need no second look'];
        return { kind: 'choice', stem: d.pick(['"But it has been peer-reviewed!" says a colleague.', 'A paper stands in a famous journal, and has been peer-reviewed.']), ask: 'What does this tell you?', options: O, answer: O[0], solution: ['Peer review catches some mistakes and misses others. It does not replace your own look at the methods.'] };
      },
    },
    {
      id: 'which-tool', depth: 'basic', make: (d) => {
        const [k, stem, why] = d.pick([
          [0, 'A trial drew lots between two dressings.', 'RoB 2 was made for randomised trials.'],
          [1, 'A cohort of miners was followed for lung disease, by the dust that they had breathed.', 'ROBINS-E is for follow-up studies of an exposure.'],
          [2, 'A rapid test for malaria was compared with the microscope.', 'QUADAS-3 is for studies of the accuracy of a test.'],
          [3, 'A systematic review of 14 trials on zinc for diarrhoea.', 'AMSTAR 2 judges the review itself. The trials in it need a tool of their own.'],
          [4, 'A score predicts which patients with sepsis will die.', 'PROBAST+AI is for models that predict.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'Which tool fits this study?', options: TOOL, answer: TOOL[k], solution: [`${why} Each design has its own weak spots, so there is no tool for all.`] };
      },
    },
    {
      id: 'on-file', depth: 'basic', make: (d) => {
        const O = ['Nothing, until you can read it', 'As much as a published trial', 'More than a trial, as it comes from the maker', 'Enough, if the percentage is high'];
        return { kind: 'choice', stem: `A leaflet says: "Effective in ${d.pick([87, 92, 94, 96])}% of patients." The reference reads: "Data on file."`, ask: 'What is this worth?', options: O, answer: O[0], solution: ['In which patients, compared with what, measured by whom? Ask for the full report. And remember the control group: many of them would have got better anyway.'] };
      },
    },
    {
      id: 'open', depth: 'basic', make: (d) => {
        const m = d.int(5, 8), w = m + d.int(2, 6), lo = w - m, hi = w + m;
        const O = ['The study cannot tell: both a little harm and a large benefit fit the data', 'The two drugs are equally good', 'The new drug does not work', 'The new drug works, but only a little'];
        return { kind: 'choice', stem: `With the new drug ${m} more patients in 100 are cured (95% confidence interval: ${lo} fewer to ${hi} more). The authors write: "There was no difference."`, ask: 'What does the result really say?', options: O, answer: O[0], solution: ['Absence of evidence is not evidence of absence (Altman and Bland, 1995). Read both ends of the interval, and ask whether you would act in the same way at each of them.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'not-a-score', depth: 'intermediate', make: (d) => {
        const O = ['The points hide which weakness it has, and how much that matters here', 'The scale has too few items', 'Scores may be given by professors only', 'The score should be a percentage'];
        return { kind: 'choice', stem: `A review gives each trial points for quality, from 0 to ${d.pick([5, 11, 24])}, and pools only those with a high score.`, ask: 'What is the main problem?', options: O, answer: O[0], solution: ['Jüni and colleagues (1999) judged 17 trials with 25 such scales. By some of them the good trials showed an effect and the poor ones none, and by others it was the reverse. Judge each point for itself.'] };
      },
    },
    {
      id: 'overall', depth: 'intermediate', make: (d) => {
        const k = d.int(0, 2), n = k === 0 ? 5 : 4;
        const stem = `A trial is judged with RoB 2. ${n === 5 ? 'All five domains are at low risk of bias.' : `Four domains are at low risk of bias. One${d.pick([', the missing data,', ', the measurement of the outcome,', ', the randomisation,'])} ${k === 1 ? 'raises some concerns' : 'is at high risk'}.`}`;
        return { kind: 'choice', keep: true, stem, ask: 'What is the overall judgement?', options: OVERALL, answer: OVERALL[k], solution: ['A chain is as strong as its weakest link. The overall judgement is at least as severe as that of the worst domain. Several domains with some concerns can add up to a high risk as well.'] };
      },
    },
    {
      id: 'by-result', depth: 'intermediate', make: (d) => {
        const [x, y] = d.pick([['the pain, on a scale', 'deaths'], ['how well they feel', 'the number of strokes on a scan'], ['itching', 'the level of sodium in the blood']]);
        const O = [`For ${x}`, `For ${y}`, 'For both alike', 'For neither: it was randomised'];
        return { kind: 'choice', stem: `The patients of a trial know which treatment they get. Two outcomes are reported: ${x}, and ${y}.`, ask: 'For which result does this matter more?', options: O, answer: O[0], solution: ['Who knows and hopes will answer differently. What is counted or measured by a machine hardly changes. This is why RoB 2 judges each result, and not the trial as a whole.'] };
      },
    },
    {
      id: 'worst-case', depth: 'intermediate', make: (d) => {
        const n = d.pick([100, 120, 150, 200]), lost = Math.round(n * d.pick([0.08, 0.1, 0.12, 0.15])), e = Math.round(n * d.pick([0.1, 0.12, 0.15]));
        return {
          kind: 'number', dp: 1, unit: '%', stem: `${n} patients got the new drug. ${e} of them are known to have died, and ${lost} were lost.`, ask: 'What is the risk of death in the worst case, if all who were lost have died?', answer: (100 * (e + lost)) / n, given: { n, e, lost },
          slips: [{ value: (100 * e) / n, say: 'That counts the lost ones as alive.' }, { value: (100 * e) / (n - lost), say: 'That leaves the lost ones out. In the worst case they have died.' }],
          solution: [`(${e} + ${lost}) ÷ ${n} = ${fixed((100 * (e + lost)) / n, 1)}%. Without the lost ones it is ${fixed((100 * e) / (n - lost), 1)}%. If the conclusion is the same at both ends, the missing patients do not matter. If not, say so.`],
        };
      },
    },
    {
      id: 'lost-and-events', depth: 'intermediate', make: (d) => {
        const n = d.step(200, 400, 20), miss = Math.round(n * d.pick([0.1, 0.15, 0.2])), e = Math.round(miss * d.pick([0.3, 0.4, 0.5]));
        return {
          kind: 'number', dp: 1, unit: '%', stem: `${n} patients were randomised, and ${n - miss} were analysed. ${e} of these had a heart attack.`, ask: 'What share of the patients is missing from the analysis?', answer: (100 * miss) / n, given: { n, analysed: n - miss },
          slips: [{ value: (100 * miss) / (n - miss), say: 'Divide by those who were randomised, not by those who were analysed.' }, { value: (100 * (n - miss)) / n, say: 'That is the share who are in the analysis.' }],
          solution: [`${miss} ÷ ${n} = ${fixed((100 * miss) / n, 1)}%. Hold this against the number of events: ${miss} patients are missing, and the whole result rests on ${e}.`],
        };
      },
    },
    {
      id: 'spin', depth: 'intermediate', make: (d) => {
        const [x, p] = d.pick([['deaths', '0.34'], ['admissions', '0.21'], ['strokes', '0.48']]);
        const O = [`The drug did not clearly lower the number of ${x}; the interval includes benefit and harm`, `The drug lowered the number of ${x}, although this was not significant`, 'The drug was safe and improved the well-being of the patients', 'The drug is promising, above all in women under 60'];
        return { kind: 'choice', stem: `The primary outcome of a trial was the number of ${x}: risk ratio 0.91 (95% CI 0.75 to 1.11), p = ${p}.`, ask: 'Which conclusion is honest?', options: O, answer: O[0], solution: ['The others look away from the primary outcome, or talk it round. Of 72 trials without a significant primary result, 58% had such spin in the conclusion of the abstract (Boutron and colleagues, 2010).'] };
      },
    },
    {
      id: 'sponsor', depth: 'intermediate', make: (d) => {
        const O = ['To read it with care: what was the drug compared with, and at which dose?', 'To throw it away', 'To trust it more, as companies are well organised', 'Nothing: who pays does not matter'];
        return { kind: 'choice', stem: `The maker of a drug for ${d.pick(['diabetes', 'asthma', 'heart failure'])} has paid for a trial. Its risk of bias is low in all domains.`, ask: 'What follows?', options: O, answer: O[0], solution: ['Trials paid by the maker reach favourable conclusions more often (risk ratio 1.34), and the usual tools do not find the reason (Lundh and colleagues, 2017). Look at the choice of the comparison, the dose and the outcome.'] };
      },
    },
    {
      id: 'surrogate', depth: 'intermediate', make: (d) => {
        const [drug, lab, real] = d.pick([['a drug for diabetes', 'lowers HbA1c by 0.6 points', 'go blind, lose a foot or die'], ['a drug for the bones', 'raises bone density by 4%', 'break a hip'], ['a tablet for the heart', 'removes extra beats from the ECG', 'die suddenly']]);
        const O = [`Whether fewer patients ${real}`, 'Whether the laboratory was certified', 'Whether the p-value was below 0.01', 'Nothing of importance'];
        return { kind: 'choice', stem: `A trial shows that ${drug} ${lab}.`, ask: 'What does it leave open?', options: O, answer: O[0], solution: ['What is easy to measure is not always what patients care about. Such a surrogate is a promise, and promises are not always kept.'] };
      },
    },
    {
      id: 'applies', depth: 'intermediate', make: (d) => {
        const O = ['Is there a reason why the effect should be different here?', 'Was the trial done in India?', 'Are my patients exactly like those of the trial?', 'Was the sample drawn at random from all patients of the world?'];
        return { kind: 'choice', stem: `A good trial on ${d.pick(['antibiotics for a wound', 'a tablet for high blood pressure', 'zinc for diarrhoea'])} was done in another country.`, ask: 'Which question helps most to decide whether it holds for your patients?', options: O, answer: O[0], solution: ['No patient is exactly like those in a trial. Ask what could change the effect: other germs, other food, a later start, fewer nurses. The relative effect travels well more often than the absolute one, as the risk at the start differs.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'immortal', depth: 'advanced', make: (d) => {
        const m = d.pick([3, 6, 12]);
        const O = [`Whoever takes the tablets must have lived long enough to get them`, 'The patients were not blind', 'The sample is too small', 'Those with the tablets were followed for too long'];
        return { kind: 'choice', stem: `A register compares patients who began to take a tablet at some time in the ${m} months after a heart attack with those who never did. Far fewer died among the first.`, ask: 'Which flaw makes even a useless tablet look good?', options: O, answer: O[0], solution: ['Who died early had no time to begin, and is counted among those without tablets. This is immortal time bias (Suissa, 2008). Start the clock for everybody at the same moment, and compare the strategies from there.'] };
      },
    },
    {
      id: 'immortal-sum', depth: 'advanced', make: (d) => {
        const n = d.pick([200, 300, 400]), early = Math.round(n * d.pick([0.05, 0.06, 0.08])), late = Math.round(n * d.pick([0.08, 0.1, 0.12])), dead = early + late;
        return {
          kind: 'number', dp: 2, tol: 0.006, stem: `Two groups of ${n} patients are alike, and ${dead} of each die within a year. One group never gets a tablet. The other would get a useless one on day 30, but ${early} of it die before. The paper counts these ${early} as patients without the tablet.`, ask: 'Which risk ratio does the paper report, with the tablet against without?', answer: (late / (n - early)) / ((dead + early) / (n + early)), given: { n, early, late },
          slips: [{ value: 1, say: 'That is the truth. The paper has moved the early deaths to the other group.' }, { value: late / dead, say: 'The number of patients changes as well: those who died early leave one group and join the other.' }],
          solution: [`With: ${late} ÷ ${n - early} = ${fixed((100 * late) / (n - early), 1)}%. Without: (${dead} + ${early}) ÷ (${n} + ${early}) = ${fixed((100 * (dead + early)) / (n + early), 1)}%. Ratio ${fixed((late / (n - early)) / ((dead + early) / (n + early)), 2)}, for a tablet that does nothing.`],
        };
      },
    },
    {
      id: 'correct-for', depth: 'advanced', make: (d) => {
        const or = d.pick([0.72, 0.75, 0.78, 0.81, 0.85]);
        return {
          kind: 'number', dp: 2, tol: 0.006, stem: `In trials whose allocation was not well hidden, odds ratios were on average 0.90 times those of the other trials (Page and colleagues, 2016). Such a trial reports an odds ratio of ${fixed(or, 2)}.`, ask: 'Which odds ratio would one expect without this bias, on average?', answer: or / 0.9, given: { or },
          slips: [{ value: or * 0.9, say: 'That makes the effect larger still. The bias exaggerates, so take it out by dividing.' }],
          solution: [`${fixed(or, 2)} ÷ 0.90 = ${fixed(or / 0.9, 2)}, nearer to 1. This is an average over many trials. Nobody knows how far off this one is.`],
        };
      },
    },
    {
      id: 'two-readers', depth: 'advanced', make: (d) => {
        const O = ['Agree on rules in writing, try them on a few studies, and judge in pairs', 'Let one person judge, so that nobody disagrees', 'Take the mean of all judgements', 'Leave out the domains that cause trouble'];
        return { kind: 'choice', stem: `Four trained readers judged 70 trials with RoB 2. Their agreement on the overall judgement was slight: kappa 0.16 (Minozzi and colleagues, 2020). ${d.pick(['You plan a review.', 'Your team begins with its review.'])}`, ask: 'What follows for you?', options: O, answer: O[0], solution: ['The tool asks for judgement, and judgement has to be practised. Write down for your topic what "high risk" means, such as how many lost patients are too many. Report how often the two of you agreed.'] };
      },
    },
    {
      id: 'blinding-evidence', depth: 'advanced', make: (d) => {
        const O = ['Blind where it can be done, and do not dismiss a trial for this alone', 'Blinding is useless', 'The study of 2020 must be wrong', 'Unblinded trials should be left out of every review'];
        return { kind: 'choice', stem: d.pick(['Older studies found that trials which were not double-blind exaggerate the effect. In 1,153 trials no such difference was found on average (Moustgaard and colleagues, 2020).', 'In 2012 a study of 1,973 trials found effects exaggerated by 13% without double-blinding. In 2020 a study of 1,153 trials found no difference on average.']), ask: 'What is a fair conclusion?', options: O, answer: O[0], solution: ['The evidence is mixed, and the later study could not rule out a bias in some fields. Its authors still advise blinding as a safeguard. Ask in each case: could knowing have changed this outcome?'] };
      },
    },
    {
      id: 'target-trial', depth: 'advanced', make: (d) => {
        const [x, y] = d.pick([['vitamin D', 'infections'], ['statins', 'dementia'], ['yoga', 'heart attacks']]);
        const O = ['Which trial would answer the same question, and where does the cohort differ from it?', 'How many authors does the paper have?', 'Is the p-value below 0.05?', 'Could the cohort have been larger?'];
        return { kind: 'choice', stem: `A cohort study finds fewer ${y} in people who take ${x === 'yoga' ? 'part in yoga classes' : x}.`, ask: 'Which question helps most to find its weak spots?', options: O, answer: O[0], solution: ['Who could have entered the trial? When does the clock start? What does "taking it" mean? What would have made the groups alike? This is the idea of the target trial (Hernán and Robins, 2016), and ROBINS-I is built on it.'] };
      },
    },
    {
      id: 'not-reported', depth: 'advanced', make: (d) => {
        const O = ['Look into the protocol and the registry, and ask the authors', 'Judge it as well done, as nobody says otherwise', 'Judge it as badly done', 'Leave the trial out of the review'];
        return { kind: 'choice', stem: `A paper does not say ${d.pick(['how the allocation was hidden', 'who measured the outcome', 'how many patients were lost'])}.`, ask: 'What is the right step in a systematic review?', options: O, answer: O[0], solution: ['Not reported is not the same as not done. If nothing can be found, say that it is unclear. Trials in which it stayed unclear gave exaggerated results as well (Schulz and colleagues, 1995).'] };
      },
    },
    {
      id: 'controls', depth: 'advanced', make: (d) => {
        const O = ['These controls drink less coffee than the people from whom the cases come', 'Controls must always be healthy', 'The cases remember better what they drank', 'There are too many controls'];
        return { kind: 'choice', stem: `A case-control study asks whether coffee causes cancer of the pancreas. The controls are patients with ${d.pick(['ulcers of the stomach', 'heartburn', 'diseases of the bowel'])} from the same hospital. Many of them have been told to avoid coffee.`, ask: 'What goes wrong?', options: O, answer: O[0], solution: ['Controls should show how common the exposure is among the people who would have become cases. Here they drink too little, and coffee looks dangerous without being so. This is a selection bias, and no analysis can take it out.'] };
      },
    },
  ],
};

export default APPRAISAL_BANK;
