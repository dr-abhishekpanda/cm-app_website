/* Practice bank: sampling and randomisation. The studies are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';
import { ord } from './words.js';

const KINDS = ['Simple random sampling', 'Systematic random sampling', 'Stratified random sampling', 'Cluster sampling'];
const NAMED = [
  ['All 2,400 pupils of a school are numbered, and a computer draws 200 of the numbers.', 0, 'Every pupil, and every group of 200 pupils, has the same chance.'],
  ['Names of 1,500 registered births are put on slips, and 150 slips are drawn from a drum.', 0, 'Every birth has the same chance, independently of its place on the list.'],
  ['Every 15th house along the lanes of a village is visited, starting from a house drawn by lot.', 1, 'A random start and then a fixed interval.'],
  ['From a register of TB patients every 8th name is taken. The first one was drawn by lot among the first eight.', 1, 'A random start and then a fixed interval.'],
  ['Students are listed by year of study, and 40 are drawn at random from each year.', 2, 'The population is divided into groups, and a random sample is taken from every group.'],
  ['A district has tribal and non-tribal blocks. Households are drawn at random from both kinds.', 2, 'The population is divided into groups, and a random sample is taken from every group.'],
  ['Thirty villages are drawn at random, and all children under five in them are examined.', 3, 'Whole groups are drawn. Only some of the groups are in the sample.'],
  ['Twelve of 90 schools are drawn by lot, and every pupil of class 8 in them fills in a form.', 3, 'Whole groups are drawn. Only some of the groups are in the sample.'],
];
const VILLAGE = ['Amba', 'Bela', 'Chhata', 'Dhoba', 'Enda', 'Falsa'];

export const SAMPLING_BANK = {
  id: 'sampling', stage: 'design', version: 1, title: 'Sampling and Randomisation',
  lede: 'Drawing a sample that speaks for the population, allotting patients by chance, and knowing what goes wrong with each.',
  items: [
    /* ------------------------------------------------------------ basic */
    { id: 'name', depth: 'basic', make: (d) => { const [stem, k, why] = d.pick(NAMED); return { kind: 'choice', keep: true, stem, ask: 'What is this way of sampling called?', options: KINDS, answer: KINDS[k], solution: [why] }; } },
    {
      id: 'interval', depth: 'basic', make: (d) => {
        const k = d.int(6, 24), n = d.step(80, 250, 10), N = n * k;
        return {
          kind: 'number', exact: true, dp: 0, stem: `A systematic sample of ${n} households is to be taken from a list of ${count(N)}.`, ask: 'What is the sampling interval?', answer: k, given: { N, n },
          slips: [{ value: n / N, say: 'That is the chance of being chosen. The interval is the other way round.' }],
          solution: [`${count(N)} ÷ ${n} = ${k}. Draw a number from 1 to ${k} for the start, and then take every ${ord(k)} household.`],
        };
      },
    },
    {
      id: 'next', depth: 'basic', make: (d) => {
        const k = d.int(7, 25), s = d.int(2, k - 1), i = d.int(4, 9);
        return {
          kind: 'number', exact: true, dp: 0, stem: `The sampling interval is ${k}, and the random start is house number ${s}.`, ask: `Which house is the ${ord(i)} in the sample?`, answer: s + (i - 1) * k, given: { k, s, i },
          slips: [{ value: s + i * k, say: 'The start is already the first house, so add the interval one time less.' }, { value: i * k, say: 'Begin at the random start, not at 0.' }],
          solution: [`${s} + ${i - 1} × ${k} = ${s + (i - 1) * k}.`],
        };
      },
    },
    {
      id: 'share', depth: 'basic', make: (d) => {
        const unit = d.pick([100, 200, 300]), w = d.shuffle([2, 3, 5]), N = unit * 10, n = d.pick([100, 120, 150, 200]), G = d.pick([['first', 'second', 'third'], ['hill', 'forest', 'town']]), j = d.int(0, 2);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'people', stem: `A population of ${count(N)} has ${count(w[0] * unit)} in the ${G[0]} group, ${count(w[1] * unit)} in the ${G[1]} group and ${count(w[2] * unit)} in the ${G[2]} group. A stratified sample of ${n} is shared in proportion to size.`, ask: `How many come from the ${G[j]} group?`, answer: (n * w[j]) / 10, given: { n, size: w[j] * unit, N },
          slips: [{ value: n / 3, say: 'That gives each group the same number. In proportion to size, larger groups get more.' }],
          solution: [`${n} × ${count(w[j] * unit)} ÷ ${count(N)} = ${(n * w[j]) / 10}.`],
        };
      },
    },
    {
      id: 'chance', depth: 'basic', make: (d) => {
        const N = d.step(2000, 9000, 500), n = d.step(150, 450, 50);
        return {
          kind: 'number', dp: 1, unit: '%', stem: `${n} of ${count(N)} registered mothers are drawn by simple random sampling.`, ask: 'What is the chance of a mother being drawn?', answer: (100 * n) / N, given: { n, N },
          slips: [{ value: N / n, say: 'That is one in how many. Turn it round for a percentage.' }],
          solution: [`${n} ÷ ${count(N)} × 100 = ${fixed((100 * n) / N, 1)}%, the same for everybody on the list, and zero for mothers who are not registered.`],
        };
      },
    },
    {
      id: 'frame', depth: 'basic', make: (d) => {
        const [stem, right, wrong] = d.pick([
          ['A survey of adults draws its sample from the voters\' list.', 'Those who moved in lately, and migrant workers', ['Women, because they vote less often', 'Old people, because they do not vote', 'Nobody: every adult is on the list']],
          ['A survey of mothers is done by telephone, with numbers from the register of the health centre.', 'Mothers who never came, and those without a phone', ['Mothers who have more than one child', 'Mothers who work at home', 'Nobody: every mother is registered']],
          ['A study of school-age children draws its sample from the school registers.', 'Children who do not go to school', ['Children who are ill on the day', 'Children in higher classes', 'Nobody: every child has to be in school']],
        ]);
        return { kind: 'choice', stem, ask: 'Who has no chance of being chosen?', options: [right, ...wrong], answer: right, solution: ['The list from which you draw is the sampling frame. Whoever is not on it cannot be in the sample, however well the lots are drawn. Say so in the limitations.'] };
      },
    },
    {
      id: 'convenience', depth: 'basic', make: (d) => {
        const w = d.pick(['hypertension', 'diabetes', 'depression']), n = d.pick([300, 400, 500]);
        const O = ['People who come to a hospital differ from those who stay at home', `${n} people are too few`, `A hospital cannot measure ${w}`, 'The sample was not stratified by sex'];
        return { kind: 'choice', stem: `To estimate how common ${w} is in a town, a student examines ${n} relatives of patients in the waiting hall.`, ask: 'What is the main flaw?', options: O, answer: O[0], solution: ['This is a convenience sample. Nobody can say whom it stands for, and a larger one would not help.'] };
      },
    },
    {
      id: 'two-lotteries', depth: 'basic', make: (d) => {
        const draw = d.yes(), n = d.pick([200, 300, 400]);
        const O = ['Random sampling: it lets the result speak for the population', 'Random allocation: it makes the groups comparable', 'Random error: it makes the result uncertain'];
        return { kind: 'choice', keep: true, stem: draw ? `A computer picks ${n} of the 6,200 pregnant women registered in a district for an interview.` : `A computer decides for each of ${n} pregnant women in a trial whether she gets the new or the usual tablets.`, ask: 'What is done here, and why?', options: O, answer: O[draw ? 0 : 1], solution: [draw ? 'Who is asked is left to chance. Nobody is treated.' : 'Who gets what is left to chance. The women may have been volunteers; that limits for whom the result holds, and does no harm to the comparison.'] };
      },
    },
    {
      id: 'every-seventh', depth: 'basic', make: (d) => {
        const O = ['It always falls on the same day of the week', 'Every seventh day is not often enough', 'A systematic sample may not be used in a hospital', 'The start should have been the first of January'];
        const day = d.pick(['Monday', 'Thursday', 'Saturday']);
        return { kind: 'choice', stem: `To estimate the load of an out-patient department, patients are counted on every 7th day of the year, starting on a ${day}.`, ask: 'What is the danger?', options: O, answer: O[0], solution: [`Every count is made on a ${day}. When the list has a rhythm, a systematic sample with the same rhythm sees only one beat. Use an interval such as 6 or 8, or draw the days at random.`] };
      },
    },
    {
      id: 'for-whom', depth: 'basic', make: (d) => {
        const b = d.pick(['two blocks', 'three blocks', 'one sub-division']);
        const O = [`The adults of the ${b} from which the sample was drawn`, 'All adults of the country', `Only the ${d.pick([612, 845, 734])} people who were examined`, 'All adults with the same disease'];
        return { kind: 'choice', stem: `A random sample of adults is drawn from ${b} of a district, and nearly all of them take part.`, ask: 'For whom does the prevalence hold?', options: O, answer: O[0], solution: ['Chance carries the result to the population from which the lots were drawn. Beyond it, readers have to judge how alike other places are.'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'size-interval', depth: 'intermediate', make: (d) => {
        const m = d.pick([20, 25, 30, 40]), k = d.step(1200, 3600, 20), N = m * k;
        return {
          kind: 'number', exact: true, dp: 0, unit: 'people', stem: `${m} villages are to be drawn with probability proportional to size. The villages of the district have ${count(N)} people together.`, ask: 'What is the sampling interval on the list of cumulated populations?', answer: k, given: { N, m },
          slips: [{ value: m / N, say: 'The other way round.' }],
          solution: [`${count(N)} ÷ ${m} = ${count(k)}. Draw a start between 1 and ${count(k)}, and add the interval again and again. A large village is hit more often than a small one.`],
        };
      },
    },
    {
      id: 'which-village', depth: 'intermediate', make: (d) => {
        const size = VILLAGE.map(() => d.step(300, 1900, 100)), cum = size.map((_, i) => size.slice(0, i + 1).reduce((a, b) => a + b, 0)), j = d.int(1, 4), x = cum[j - 1] + d.int(20, size[j] - 20), near = [j - 1, j, j + 1, j < 4 ? j + 2 : j - 2].sort((a, b) => a - b);
        return {
          kind: 'choice', keep: true, stem: `Villages are drawn with probability proportional to size. The number drawn is ${count(x)}.`, table: { columns: ['Village', 'People', 'Cumulated'], rows: VILLAGE.map((v, i) => [v, count(size[i]), count(cum[i])]) }, ask: 'Which village is chosen?', options: near.map((i) => VILLAGE[i]), answer: VILLAGE[j],
          solution: [`The first village whose cumulated figure reaches ${count(x)}: ${VILLAGE[j]}, which holds the numbers ${count(cum[j - 1] + 1)} to ${count(cum[j])}.`],
        };
      },
    },
    {
      id: 'response', depth: 'intermediate', make: (d) => {
        const n = d.step(600, 1200, 50), e = d.step(30, 90, 5), t = Math.round((n - e) * d.num(0.68, 0.92, 2));
        return {
          kind: 'number', dp: 1, unit: '%', stem: `${count(n)} houses were drawn. ${e} of them turned out to be shops or empty buildings. ${count(t)} households took part.`, ask: 'What is the response rate?', answer: (100 * t) / (n - e), given: { n, e, t },
          slips: [{ value: (100 * t) / n, say: 'Houses where nobody lives could not take part. Leave them out of the denominator.' }],
          solution: [`${count(t)} ÷ (${count(n)} − ${e}) × 100 = ${fixed((100 * t) / (n - e), 1)}%. Say how the rate was worked out. What matters more is how the others differ.`],
        };
      },
    },
    {
      id: 'refusers', depth: 'intermediate', make: (d) => {
        const r = d.pick([60, 70, 75, 80, 85]), p = d.int(8, 18), q = p + d.pick([-5, -4, 6, 8, 10, 12]), out = (r * p + (100 - r) * q) / 100;
        return {
          kind: 'number', dp: 1, unit: '%', stem: `${r}% of the men who were drawn take part, and ${p}% of them drink heavily. Later some of those who had refused are won over, and ${q}% of them do.`, ask: 'How common is heavy drinking among all men who were drawn?', answer: out, given: { r, p, q },
          slips: [{ value: p, say: 'That holds for those who took part.' }, { value: (p + q) / 2, say: 'The two groups are not of the same size. Weight them.' }],
          solution: [`${fixed(r / 100, 2)} × ${p}% + ${fixed(1 - r / 100, 2)} × ${q}% = ${fixed(out, 1)}%. The survey alone would be ${fixed(Math.abs(out - p), 1)} points too ${p < out ? 'low' : 'high'}, and no larger sample would mend that.`],
        };
      },
    },
    {
      id: 'replace', depth: 'intermediate', make: (d) => {
        const O = ['It hides the refusals, and the bias stays', 'It removes the bias, because the sample is complete again', 'It makes the sample too large', 'It is right, if the neighbour has the same sex'];
        const p = d.pick([15, 20, 25]);
        return { kind: 'choice', stem: `When a household refuses, the field worker goes to the next house until the sample is full. In the end ${p}% of the households are replacements.`, ask: 'What does this practice do?', options: O, answer: O[0], solution: ['Those who agree are still those who agree. Draw a larger sample from the start, go back two or three times, and report the refusals. If replacements are used, draw them beforehand and count them.'] };
      },
    },
    {
      id: 'strata', depth: 'intermediate', make: (d) => {
        const p = d.pick([4, 5, 6]);
        const O = ['To have enough of them for an estimate of their own', 'To give each person in the district the same chance', 'To need no list of the people', 'To avoid the need for weights'];
        return { kind: 'choice', stem: `A tribe makes up ${p}% of a district. A survey of 800 people draws 300 of them from this tribe and 500 from all others.`, ask: 'What is this stratified plan for?', options: O, answer: O[0], solution: [`In a plain sample of 800 there would be about ${8 * p} of them, too few to say anything. The price: for the district as a whole each stratum has to be weighted back to its true share.`] };
      },
    },
    {
      id: 'per-cluster', depth: 'intermediate', make: (d) => {
        const n = d.pick([385, 420, 480, 540]), f = d.pick([1.5, 1.8, 2, 2.5]), m = d.pick([20, 25, 30, 40]), out = Math.ceil((n * f) / m - 1e-9);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'people', stem: `A simple random sample would need ${n} people. The survey uses ${m} clusters, and the design effect is taken as ${f}.`, ask: 'How many people are needed in each cluster?', answer: out, given: { n, f, m },
          slips: [{ value: Math.ceil(n / m), say: 'Multiply by the design effect first.' }, { value: Math.floor((n * f) / m), say: 'Round up.' }],
          solution: [`${n} × ${f} = ${count(Math.ceil(n * f - 1e-9))} people ÷ ${m} clusters = ${fixed((n * f) / m, 1)}, so ${out}. More clusters with fewer people each would give a smaller design effect.`],
        };
      },
    },
    {
      id: 'fourth', depth: 'intermediate', make: (d) => {
        const s = d.pick([['New', 'Old', 'New'], ['Old', 'Old', 'New'], ['New', 'New', 'Old'], ['Old', 'New', 'Old']]), k = s.filter((x) => x === 'New').length === 2 ? 1 : 0;
        const O = ['New', 'Old', 'It cannot be known'];
        return { kind: 'choice', keep: true, stem: `An unblinded trial uses blocks of four, two patients on the new and two on the old treatment in each. The doctor knows this. The first three patients got: ${s.join(', ')}.`, ask: 'What will the fourth patient get?', options: O, answer: O[k], solution: ['The block has to end two against two. A doctor who can foresee the next treatment can choose the next patient. Vary the block size at random, and keep it out of the protocol that the sites see.'] };
      },
    },
    {
      id: 'conceal', depth: 'intermediate', make: (d) => {
        const O = ['A central service that gives the treatment only after the patient has been enrolled', 'A list of random numbers on the wall of the ward', 'New treatment on even dates, old on odd ones', 'Envelopes that let the card be read against the light'];
        const n = d.pick([4, 6, 8]);
        return { kind: 'choice', stem: `A trial in ${n} hospitals wants to hide the next treatment from those who enrol patients.`, ask: 'Which arrangement does this best?', options: O, answer: O[0], solution: ['In trials of pregnancy and childbirth, odds ratios were exaggerated by 41% where the allocation had not been hidden well (Schulz and colleagues, 1995). If envelopes are used, they must be opaque, sealed and numbered.'] };
      },
    },
    {
      id: 'stratify-trial', depth: 'intermediate', make: (d) => {
        const n = d.pick([80, 90, 120]);
        const O = ['So that the strongest prognostic factor is alike in both groups', 'So that the trial needs no sample size calculation', 'So that the patients can be blinded', 'So that the results can be given for women and men'];
        return { kind: 'choice', stem: `In a trial of ${n} patients with stroke, separate random lists are made for mild and for severe strokes.`, ask: 'Why?', options: O, answer: O[0], solution: ['In a small trial chance can put most severe strokes into one group. One or two strong factors are enough, and blocks are needed within each list. In trials of many hundreds it makes little difference.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'weight', depth: 'advanced', make: (d) => {
        const m = d.pick([10, 20, 25]), M = m * d.pick([4, 5, 8]), h = d.pick([20, 25, 30]), H = h * d.pick([4, 6, 8, 10]);
        return {
          kind: 'number', dp: 0, stem: `${m} of ${M} villages are drawn by simple random sampling. In one of them ${h} of ${H} households are drawn.`, ask: 'For how many households of the district does each of these stand (its weight)?', answer: (M / m) * (H / h), given: { m, M, h, H },
          slips: [{ value: H / h, say: 'That is the second step alone. The village was drawn too.' }, { value: M / m, say: 'That is the first step alone.' }],
          solution: [`Chance: ${m}/${M} × ${h}/${H}. The weight is its inverse: ${M / m} × ${H / h} = ${(M / m) * (H / h)} households.`],
        };
      },
    },
    {
      id: 'weighted', depth: 'advanced', make: (d) => {
        const w = d.pick([5, 8, 10, 15, 20]), p = d.int(22, 40), q = d.int(6, 16), out = (w * p + (100 - w) * q) / 100;
        return {
          kind: 'number', dp: 1, unit: '%', stem: `A survey examines 400 people of a tribe that makes up ${w}% of the district, and 400 of the rest. Malaria is found in ${p}% of the first and in ${q}% of the second.`, ask: 'What is the prevalence in the district?', answer: out, given: { w, p, q },
          slips: [{ value: (p + q) / 2, say: `That counts the tribe as half of the district. It makes up ${w}%.` }],
          solution: [`${fixed(w / 100, 2)} × ${p}% + ${fixed(1 - w / 100, 2)} × ${q}% = ${fixed(out, 1)}%. Without weights the sample says ${fixed((p + q) / 2, 1)}%.`],
        };
      },
    },
    {
      id: 'self-weighting', depth: 'advanced', make: (d) => {
        const m = d.pick([30, 40]), h = d.pick([10, 15, 20]);
        const O = ['Every person has nearly the same chance, so no weights are needed', 'Small villages are over-represented', 'The design effect becomes 1', 'Only large villages can be chosen'];
        return { kind: 'choice', stem: `${m} villages are drawn with probability proportional to size, and ${h} people are drawn in each, whatever its size.`, ask: 'What follows from this plan?', options: O, answer: O[0], solution: ['A large village is drawn more often, and a person in it less often. The two cancel out: chance = (clusters × size ÷ total) × (people per cluster ÷ size). People of one village still resemble each other, so the design effect stays.'] };
      },
    },
    {
      id: 'one-per-house', depth: 'advanced', make: (d) => {
        const a = d.int(3, 5), b = d.int(1, 2);
        const O = [`A, from the house with ${a} adults`, `B, from the house with ${b} ${b === 1 ? 'adult' : 'adults'}`, 'Both the same: one was drawn from each house', 'Neither: weights are for clusters'];
        return { kind: 'choice', stem: `Houses are drawn with equal chance, and one adult is then drawn in each. Person A lives with ${a} adults in the house (counting A), person B with ${b}.`, ask: 'Who needs the larger weight?', options: O, answer: O[0], solution: [`A had a chance of 1 in ${a} once the house was drawn, B of 1 in ${b}. Whoever had the smaller chance stands for more people. Without weights, people in small households count too much.`] };
      },
    },
    {
      id: 'poll', depth: 'advanced', make: (d) => {
        const a = d.pick([42000, 80000, 125000]), b = d.pick([900, 1200, 1500]);
        const O = [`The ${count(b)}, because chance chose them`, `The ${count(a)}, because the random error is smaller`, 'Both are equally good', 'The mean of the two figures'];
        return { kind: 'choice', stem: `On a news website ${count(a)} readers say whether they would take a new vaccine. A random sample of ${count(b)} adults of the same state gives another figure.`, ask: 'Which figure is to be trusted?', options: O, answer: O[0], solution: ['More answers make the random error smaller, and leave the bias as it is. A large biased sample is wrong with great precision.'] };
      },
    },
    {
      id: 'total-error', depth: 'advanced', make: (d) => {
        const n = d.pick([400, 900, 1600, 2500]), p = d.pick([20, 50]), b = d.pick([2, 3, 4, 5]), se = Math.sqrt((p * (100 - p)) / n), out = Math.hypot(se, b);
        return {
          kind: 'number', dp: 1, unit: 'points', stem: `A survey of ${count(n)} people estimates a prevalence near ${p}%. Its standard error is ${fixed(se, 2)} points. Non-response makes it ${b} points too low.`, ask: 'What is the total error, √(standard error² + bias²)?', answer: out, given: { n, p, b },
          slips: [{ value: se, say: 'That is the random part alone, the only one that a confidence interval shows.' }, { value: se + b, say: 'Add the squares, then take the root.' }],
          solution: [`√(${fixed(se, 2)}² + ${b}²) = ${fixed(out, 1)} points. With four times as many people the random part halves, and the total falls only to ${fixed(Math.hypot(se / 2, b), 1)}.`],
        };
      },
    },
    {
      id: 'hidden', depth: 'advanced', make: (d) => {
        const w = d.pick(['people who inject drugs', 'unregistered migrant workers', 'men who have sex with men']);
        const O = ['Respondent-driven sampling: few coupons each, and weights for the size of each network', 'Systematic sampling of houses', 'All who come to one clinic', 'An advertisement in a newspaper'];
        return { kind: 'choice', stem: `The prevalence of HIV among ${w} of a city is to be estimated. There is no list of them, and many stay hidden.`, ask: 'Which way of sampling fits best?', options: O, answer: O[0], solution: ['People recruit a limited number of others, chain by chain. People with many acquaintances are reached more easily, so they get smaller weights. Sampling by place and time is the other choice, where people meet (Magnani and colleagues, 2005).'] };
      },
    },
    {
      id: 'minimise', depth: 'advanced', make: (d) => {
        const n = d.pick([40, 50, 60]), k = d.pick([4, 5]);
        const O = ['Minimisation: each patient goes where the imbalance becomes smallest, with a random element', `Separate blocked lists for every combination of the ${k} factors`, 'Alternate patients', 'Simple randomisation'];
        return { kind: 'choice', stem: `A trial of ${n} patients should be balanced for ${k} prognostic factors with two levels each.`, ask: 'Which method suits it?', options: O, answer: O[0], solution: [`${k} factors with two levels make ${2 ** k} lists for ${n} patients, and most blocks would stay half empty. Minimisation looks at the factors one by one (Altman and Bland, 2005). It needs a computer, and someone who keeps the next treatment hidden.`] };
      },
    },
  ],
};

export default SAMPLING_BANK;
