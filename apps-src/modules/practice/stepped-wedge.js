/* Practice bank: stepped-wedge trials. The trials are invented; every calculated answer is checked against NumPy (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';
import { ord } from './words.js';

const KINDS = ['Stepped-wedge cluster trial', 'Parallel cluster trial', 'Cluster crossover trial', 'Before-after study'];
const NAMED = [
  ['Twenty health centres are put in an order by lot. Every two months the next four begin with the new checklist, until all have it.', 0, 'All begin without it, and all end with it. Chance decides the order.'],
  ['Six groups of villages start a women\'s group programme one after the other, in random order, and newborn deaths are counted in all villages in every period.', 0, 'All begin without it, and all end with it. Chance decides the order.'],
  ['Of 30 schools 15 are drawn by lot for a deworming programme. The other 15 go on as before until the end.', 1, 'Each cluster stays in its group.'],
  ['Ten wards use soap A for three months and soap B for three months. Lots decide with which each ward begins.', 2, 'Each cluster has both, in random order, and goes back again.'],
  ['On 1 April all 12 hospitals of a district start a new triage form. Waiting times before and after are compared.', 3, 'There is no group to compare with at the same time.'],
];

export const STEPPED_BANK = {
  id: 'stepped-wedge', stage: 'design', version: 1, title: 'Stepped-Wedge Trials',
  lede: 'Roll-outs in random order: when they make sense, how time gets in the way, and what the analysis must do.',
  items: [
    /* ------------------------------------------------------------ basic */
    { id: 'name', depth: 'basic', make: (d) => { const [stem, k, why] = d.pick(NAMED); return { kind: 'choice', keep: true, stem, ask: 'What is this design called?', options: KINDS, answer: KINDS[k], solution: [why] }; } },
    {
      id: 'periods', depth: 'basic', make: (d) => {
        const s = d.int(3, 8), w = d.pick(['health centres', 'villages', 'wards']);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'periods', stem: `The ${w} of a stepped-wedge trial change over in ${s} steps, one step in each period. At first there is one period in which nobody has the intervention.`, ask: 'How many periods does the trial have?', answer: s + 1, given: { s },
          slips: [{ value: s, say: 'The first period, without the intervention, counts as well.' }],
          solution: [`${s} + 1 = ${s + 1}: a start without it, and one period after each step.`],
        };
      },
    },
    {
      id: 'first', depth: 'basic', make: (d) => {
        const s = d.int(4, 7), k = d.int(2, s);
        return {
          kind: 'number', exact: true, dp: 0, stem: `A stepped-wedge trial has ${s} steps and ${s + 1} periods. In period 1 nobody has the intervention.`, ask: `In which period do the clusters of the ${ord(k)} step have it for the first time?`, answer: k + 1, given: { s, k },
          slips: [{ value: k, say: 'Period 1 is the start without the intervention, so the first step has it in period 2.' }],
          solution: [`${k} + 1: period ${k + 1}. They keep it until the end.`],
        };
      },
    },
    {
      id: 'cells', depth: 'basic', make: (d) => {
        const s = d.int(3, 6), c = d.int(2, 5);
        return {
          kind: 'number', exact: true, dp: 0, stem: `${s * c} clinics change over in ${s} steps, ${c} at each. There are ${s + 1} periods, and every clinic is measured in every period.`, ask: 'In how many of the clinic-periods is the intervention in use?', answer: (c * s * (s + 1)) / 2, given: { s, c },
          slips: [{ value: s * c * (s + 1), say: 'Those are all clinic-periods. In half of them the clinic is still waiting.' }, { value: s * c, say: 'Each clinic keeps the intervention, so it counts in every later period too.' }],
          solution: [`${c} × (${Array.from({ length: s }, (_, i) => s - i).join(' + ')}) = ${(c * s * (s + 1)) / 2}, half of all ${s * c * (s + 1)}.`],
        };
      },
    },
    {
      id: 'by-lot', depth: 'basic', make: (d) => {
        const w = d.pick(['villages', 'hospitals', 'health centres']);
        const O = [`The order in which the ${w} begin`, `Which ${w} get the intervention and which never do`, 'Which patients get the intervention', 'The day on which the trial ends'];
        return { kind: 'choice', stem: `A stepped-wedge trial is run in ${d.pick([12, 18, 24])} ${w}.`, ask: 'What is decided by lot?', options: O, answer: O[0], solution: ['All get it in the end. If the keen or the well-staffed went first, they would be compared with others who differ from them.'] };
      },
    },
    {
      id: 'why-not-simple', depth: 'basic', make: (d) => {
        const w = d.pick(['births in a hospital', 'children who are fully immunised', 'patients whose sputum is tested']);
        const O = ['Periods with it come later, and things change with time anyway', 'There are more periods without it than with it', 'The clusters are of different size', 'The outcome is a percentage'];
        return { kind: 'choice', stem: `In a stepped-wedge trial the share of ${w} is higher in all periods with the intervention, taken together, than in all periods without it.`, ask: 'Why is this comparison not enough?', options: O, answer: O[0], solution: ['By design most periods with the intervention lie in the second half. If the outcome improves everywhere, a useless intervention looks good. The analysis must take the period into account.'] };
      },
    },
    {
      id: 'good-reason', depth: 'basic', make: (d) => {
        const w = d.pick(['a new register', 'an app for ASHAs', 'a hand hygiene programme']);
        const O = ['It will be brought in everywhere anyway, and cannot start everywhere at once', 'It needs the smallest number of people of all designs', 'The result will be known sooner', 'Approval by an ethics committee is not needed'];
        return { kind: 'choice', stem: `A district plans ${w}.`, ask: 'Which is a good reason for a stepped-wedge trial?', options: O, answer: O[0], solution: ['When training can reach only a few places at a time, lots for the order cost nothing and turn a roll-out into a trial. It takes longer than a parallel trial, and everybody has to be measured again and again.'] };
      },
    },
    {
      id: 'too-slow', depth: 'basic', make: (d) => {
        const y = d.pick([2, 3]);
        const O = ['A parallel cluster trial', 'A stepped-wedge trial with many short steps', 'A before-after study in one village', 'A case series'];
        return { kind: 'choice', stem: `A programme against stunting needs at least ${y} years before any effect can show. Money is there for ${y + 2} years.`, ask: 'Which design fits better?', options: O, answer: O[0], solution: [`In a stepped wedge the last clusters would have the programme for a few months only. In a parallel trial half of the clusters have it for the whole time.`] };
      },
    },
    {
      id: 'ethical', depth: 'basic', make: (d) => {
        const O = ['Only when it is known to work: then it is fair to give it to all', 'Always: nobody is left without it', 'Never: everybody should get it on the first day', 'It matters only in hospitals'];
        const w = d.pick(['a new drug policy', 'a new feeding supplement', 'a screening test']);
        return { kind: 'choice', stem: `"${w[0].toUpperCase()}${w.slice(1)} reaches every village by the end, so a stepped wedge is the ethical choice."`, ask: 'When does this argument hold?', options: O, answer: O[0], solution: ['If nobody knows whether it helps, a trial that gives it to everybody exposes everybody to something unproven. Then a parallel trial comes first.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'both', depth: 'intermediate', make: (d) => {
        const a1 = d.int(38, 50), b1 = a1 + d.pick([-2, -1, 1, 2, 3]), t = d.int(3, 7), e = d.int(5, 12), a2 = a1 + t + e, b2 = b1 + t;
        return {
          kind: 'number', exact: true, dp: 0, unit: 'points', stem: 'Complete immunisation (%) in two groups of villages. Group A began with the programme after period 1, and group B was still waiting:', table: { columns: ['Group', 'Period 1', 'Period 2'], rows: [['A', String(a1), String(a2)], ['B', String(b1), String(b2)]] }, ask: 'What is the effect of the programme, after allowing for the change that came with time?', answer: a2 - a1 - (b2 - b1), given: { a1, a2, b1, b2 },
          slips: [{ value: a2 - a1, say: 'Group B improved as well, without the programme. Take that off.' }, { value: a2 - b2, say: 'The groups were not equal at the start. Compare their changes.' }],
          solution: [`A rose by ${a2 - a1}, B by ${b2 - b1}: ${a2 - a1} − ${b2 - b1} = ${a2 - a1 - (b2 - b1)} points. The analysis of a stepped wedge puts many such comparisons together.`],
        };
      },
    },
    {
      id: 'people', depth: 'intermediate', make: (d) => {
        const s = d.int(3, 6), c = d.int(2, 5), m = d.step(15, 60, 5);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'interviews', stem: `${s * c} villages change over in ${s} steps, with one period before the first step. In each village ${m} mothers are interviewed in every period.`, ask: 'How many interviews does the trial need?', answer: s * c * (s + 1) * m, given: { s, c, m },
          slips: [{ value: s * c * s * m, say: 'There is one more period than there are steps.' }, { value: s * c * m, say: 'That is for one period.' }],
          solution: [`${s * c} × ${s + 1} × ${m} = ${count(s * c * (s + 1) * m)}. The repeated measuring is what a stepped wedge costs. Can routine records give the outcome?`],
        };
      },
    },
    {
      id: 'late', depth: 'intermediate', make: (d) => {
        const k = d.int(2, 4);
        const O = [`From period ${k + 1}, as the lots had decided`, `From period ${k + 2}, when it really began`, 'It is left out of the analysis', 'It is counted in neither group'];
        return { kind: 'choice', stem: `A health centre was drawn for step ${k} (period ${k + 1}), but its staff were trained one period late.`, ask: 'From when does the main analysis count it as having the intervention?', options: O, answer: O[0], solution: ['This is intention to treat for clusters. Places with problems start late, and moving them would spoil the random order. Report the delays, and show an analysis by the real dates beside it.'] };
      },
    },
    {
      id: 'training', depth: 'intermediate', make: (d) => {
        const w = d.pick(['six weeks', 'two months']);
        const O = ['Plan a transition period after each step, and leave it out of the analysis', 'Count the time of training as "without"', 'Count the time of training as "with", and change nothing', 'Train all centres before the first period'];
        return { kind: 'choice', stem: `Staff need ${w} of training before the new care can be given properly.`, ask: 'How should the plan deal with this?', options: O, answer: O[0], solution: ['During training a centre is neither one nor the other. Decide beforehand how long it lasts, and pay for it with more clusters or people.'] };
      },
    },
    {
      id: 'in-model', depth: 'intermediate', make: (d) => {
        const O = ['The period and the cluster', 'Only the cluster', 'Only the period', 'Neither, because the order was random'];
        const n = d.pick([16, 20, 24]);
        return { kind: 'choice', stem: `The ${n} clusters of a stepped-wedge trial have been measured in six periods.`, ask: 'What must the analysis allow for, besides the intervention?', options: O, answer: O[0], solution: ['The period, because outcomes move with time. The cluster, because people of one cluster resemble each other. Hussey and Hughes (2007) gave the basic model: fixed effects for periods, a random one for clusters.'] };
      },
    },
    {
      id: 'who', depth: 'intermediate', make: (d) => {
        const k = d.int(0, 2), O = ['Repeated cross-sections', 'A closed cohort', 'An open cohort'];
        const S = ['In each period another 30 women who have just given birth are interviewed in every village.', 'The same 40 patients with diabetes of each clinic are measured in every period, and nobody is added.', 'All residents of a nursing home are measured in each period; some leave, and new ones come in.'];
        return { kind: 'choice', keep: true, stem: S[k], ask: 'How are people measured in this trial?', options: O, answer: O[k], solution: ['It decides the sample size and the analysis: two readings of one person are more alike than readings of two people of the same place.'] };
      },
    },
    {
      id: 'recruits', depth: 'intermediate', make: (d) => {
        const O = ['Staff who know that the centre has the intervention may enrol other patients than before', 'The number of periods is no longer equal', 'Patients may be enrolled twice', 'The order of the centres was not random'];
        const w = d.pick(['depression', 'hypertension', 'chronic pain']);
        return { kind: 'choice', stem: `In a stepped-wedge trial of a new care plan for ${w}, the staff of each centre choose whom to enrol, before and after the change.`, ask: 'Which bias threatens?', options: O, answer: O[0], solution: ['The clusters are randomised, and the patients are not. Once the staff know the group, they may pick milder or keener patients. Take all who fit from a list, or let someone enrol them who does not know.'] };
      },
    },
    {
      id: 'spill', depth: 'intermediate', make: (d) => {
        const O = ['The waiting places already change, and the effect looks smaller', 'The effect looks larger than it is', 'The number of clusters goes down', 'The random order is lost'];
        const w = d.pick(['Nurses are often moved between the hospitals of a trial', 'ASHAs of neighbouring villages meet every week and talk about the new method']);
        return { kind: 'choice', stem: `${w}. Some of the places already have the intervention, others are still waiting.`, ask: 'What is the danger?', options: O, answer: O[0], solution: ['This is contamination. Choose clusters that are far enough apart, or larger ones, and ask in the waiting places what has already reached them.'] };
      },
    },
    {
      id: 'own-control', depth: 'intermediate', make: (d) => {
        const r = d.pick(['0.10', '0.15', '0.20']);
        const O = ['Each village is also compared with itself, so lasting differences between villages drop out', 'The villages become more alike when all are measured', 'The ICC applies only to individuals', 'A stepped wedge has more villages by definition'];
        return { kind: 'choice', stem: `Villages differ a lot from each other (ICC ${r}). In a parallel trial this costs much power. In a stepped wedge it costs less.`, ask: 'Why?', options: O, answer: O[0], solution: ['A village that is always poor is poor before and after the change. Part of the information comes from within the villages. How much depends on how steady they are over time.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'trend', depth: 'advanced', make: (d) => {
        const s = d.pick([4, 7, 10]), g = d.num(1, 4, 1);
        return {
          kind: 'number', dp: 1, unit: 'points', stem: `A useless programme is rolled out in ${s} equal steps over ${s + 1} periods. Meanwhile the outcome improves everywhere by ${fixed(g, 1)} points from one period to the next. On average the periods with the programme come (steps + 2) ÷ 3 periods later than those without.`, ask: 'What effect does the plain comparison "with against without" show?', answer: (g * (s + 2)) / 3, given: { s, g },
          slips: [{ value: 0, say: 'The programme does nothing, but the plain comparison does not know that.' }, { value: g, say: 'The periods lie further apart than one.' }, { value: g * s, say: 'That is the change over the whole trial.' }],
          solution: [`(${s} + 2) ÷ 3 = ${fixed((s + 2) / 3, 0)} periods × ${fixed(g, 1)} = ${fixed((g * (s + 2)) / 3, 1)} points, all of it due to time.`],
        };
      },
    },
    {
      id: 'few', depth: 'advanced', make: (d) => {
        const n = d.pick([6, 8]);
        const O = ['Standard methods give p-values that are too small, and chance can leave the steps very unequal', 'The intervention cannot be given in all clusters', 'None: the number of patients is what counts', 'A stepped wedge needs an odd number of clusters'];
        return { kind: 'choice', stem: `A stepped-wedge trial has ${n} hospitals in ${n / 2} steps, with thousands of patients.`, ask: 'What is the risk?', options: O, answer: O[0], solution: ['With so few clusters mixed models and GEE are too sure of themselves. Use a correction for small samples or a permutation test, and plan for more clusters (Taljaard and colleagues, 2016).'] };
      },
    },
    {
      id: 'grows', depth: 'advanced', make: (d) => {
        const O = ['It can lie far from the average effect, and even have the wrong sign', 'It is the average effect, as intended', 'It is too large, but never too small', 'It cannot be calculated'];
        const w = d.pick(['Women\'s groups need months until they change habits', 'A new record system slows the staff down at first and helps them later']);
        return { kind: 'choice', stem: `${w}. The analysis assumes one constant effect from the first day.`, ask: 'What can happen to the estimate?', options: O, answer: O[0], solution: ['Kenny and colleagues (2022) show that the simple model weights the periods since the start in an odd way, some of them negatively. Let the effect depend on the time since the change, and report its average or its late value.'] };
      },
    },
    {
      id: 'decay', depth: 'advanced', make: (d) => {
        const c = d.pick(['0.6', '0.7', '0.8']);
        const O = ['More clusters or people are needed than with a steady correlation', 'Fewer clusters are needed', 'The intervention loses its effect over time', 'The ICC is zero'];
        return { kind: 'choice', stem: `Two patients of one clinic resemble each other more when they come in the same month than when they come a year apart (cluster autocorrelation ${c}).`, ask: 'What follows for the sample size?', options: O, answer: O[0], solution: ['If a clinic drifts, its own past is a poorer comparison. A calculation that assumes a steady correlation (autocorrelation 1) is too hopeful (Kasza and colleagues, 2019).'] };
      },
    },
    {
      id: 'more-steps', depth: 'advanced', make: (d) => {
        const n = d.pick([12, 20, 24]);
        const O = ['More steps, up to one cluster at each', 'Fewer steps, with many clusters at each', 'A longer period without the intervention at the start', 'Clusters of very different size'];
        return { kind: 'choice', stem: `A trial has ${n} clusters, and the number of people per cluster and period is fixed.`, ask: 'What raises its power?', options: O, answer: O[0], solution: ['Each step adds a comparison within the clusters and a period to measure. The price is a longer trial and more measuring, and someone must be able to train a few places again and again.'] };
      },
    },
    {
      id: 'sources', depth: 'advanced', make: (d) => {
        const right = ['Each cluster before and after its own change', 'Clusters with it and clusters without it in the same period'], wrong = ['Clusters of this trial and clusters of earlier trials', 'The first period of all clusters and the last one of a cluster outside the trial'];
        const n = d.pick([15, 18, 30]);
        return { kind: 'multi', stem: `A stepped-wedge trial in ${n} clusters is analysed with a mixed model.`, ask: 'Which comparisons does the estimate combine?', options: [...right, ...wrong], answer: right, solution: ['The first is vulnerable to changes over time, the second is the randomised one. The model weights them by how much each can tell.'] };
      },
    },
    {
      id: 'parallel', depth: 'advanced', make: (d) => {
        const O = ['A parallel cluster trial, with the programme for the others afterwards', 'A stepped wedge, because all want the programme', 'A before-after study in all villages', 'No study: the programme should simply start'];
        const n = d.pick([40, 60]);
        return { kind: 'choice', stem: `Nobody knows whether a programme works. Trainers could start in ${n} villages within one month, and outcomes are costly to measure.`, ask: 'Which plan is best?', options: O, answer: O[0], solution: ['If half of the villages can start at once, the simpler trial gives the answer sooner, with less measuring and without the trouble of time. The stepped wedge is for roll-outs that must be gradual (Hemming and Taljaard, 2020).'] };
      },
    },
    {
      id: 'permute', depth: 'advanced', make: (d) => {
        const O = ['How often would another random order have given an effect as large as this one?', 'How often would other patients have been enrolled?', 'How large is the ICC?', 'Is the outcome normally distributed?'];
        const n = d.pick([10, 12]);
        return { kind: 'choice', stem: `A trial with ${n} clusters is analysed by a permutation test.`, ask: 'Which question does the test answer?', options: O, answer: O[0], solution: ['The order was drawn by lot. Draw it again on paper thousands of times, calculate the effect for each order, and see where the real one lies. No assumption about the distribution is needed, which helps when clusters are few.'] };
      },
    },
  ],
};

export default STEPPED_BANK;
