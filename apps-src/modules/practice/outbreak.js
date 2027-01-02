/* Practice bank: outbreak investigation. The outbreaks are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { fixed } from '../../engine/format.js';
import { quantile, sortNum } from '../../engine/describe.js';

const pct = (x, k = 0) => `${fixed(x, k)}%`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day = (t) => { const x = new Date(t); return `${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]}`; };
const DAY = 86400000;

const CURVES = {
  point: 'Point source', cont: 'Continuous common source', prop: 'Person to person (propagated)', mix: 'Point source, then person to person',
};
const SHAPES = [
  ['The number of cases rises steeply, peaks on the second day and falls to nothing within a week, all inside one incubation period.', 'point', 'Everybody was exposed at about the same time.'],
  ['All 64 cases fall ill between 6 p.m. on the day of a feast and noon of the next day.', 'point', 'Everybody was exposed at about the same time.'],
  ['Cases appear day after day for six weeks at much the same level, among people who draw water from one canal, and stop when it is closed.', 'cont', 'The source stayed in place, so people went on being exposed until it was closed.'],
  ['Three waves follow each other about two weeks apart, each higher than the one before. The incubation period is about two weeks.', 'prop', 'Each wave infects the next. The distance between the waves is about one incubation period.'],
  ['Cases rise slowly over two months and spread from house to house and then from ward to ward.', 'prop', 'There is no common moment of exposure: the disease passes from one person to the next.'],
  ['Forty guests of a wedding fall ill within two days. A week later cases appear among members of their households who had not been there.', 'mix', 'The feast infected the guests, and the guests infected their families.'],
];
const DEFINITIONS = [
  ['cholera in Ward 4', 'Three or more loose stools within 24 hours, in a resident of Ward 4, since 10 June', ['A person with cholera', 'Anyone in the town who feels unwell', 'A person with loose stools who drank from the canal']],
  ['measles in a hostel', 'Fever with a rash, in a resident or a worker of the hostel, since 1 February', ['A child with measles', 'Anyone with fever', 'A resident with fever and a rash who has not been vaccinated']],
  ['jaundice in a village', 'Yellow eyes or dark urine, in a resident of the village, since 15 August', ['A patient with hepatitis E', 'Any illness of the liver', 'A villager with yellow eyes who used the new tube well']],
];

export const OUTBREAK = {
  id: 'outbreak', stage: 'analyse', version: 1, title: 'Outbreak Investigation',
  lede: 'Case definitions, epidemic curves, attack rates and the search for the source, from the first report to the last bar of the curve.',
  items: [
    /* ------------------------------------------------------------ basic */
    { id: 'curve', depth: 'basic', make: (d) => { const [stem, k, why] = d.pick(SHAPES); return { kind: 'choice', keep: true, stem, ask: 'What does the epidemic curve suggest?', options: Object.values(CURVES), answer: CURVES[k], solution: [why] }; } },
    {
      id: 'first', depth: 'basic', make: (d) => {
        const n = d.pick([18, 25, 34]), what = d.pick(['loose motions', 'fever with a rash', 'jaundice']);
        const O = ['Check the diagnosis, and whether there are more cases than usual', 'Start a case-control study', 'Write the final report', 'Vaccinate everybody in the district'];
        return { kind: 'choice', stem: `A teacher telephones: ${n} people of her village have ${what}.`, ask: 'What should the team do first?', options: O, answer: O[0], solution: ['Make sure of the disease, and that it is an outbreak. While you do so, begin the control measures that can do no harm, such as safe water. They never wait for the study.'] };
      },
    },
    {
      id: 'definition', depth: 'basic', make: (d) => {
        const [what, right, wrong] = d.pick(DEFINITIONS);
        return { kind: 'choice', stem: `A team investigates ${what}.`, ask: 'Which is the best case definition?', options: [right, ...wrong], answer: right, solution: ['It names the signs, the people, the place and the time, and anybody can apply it without a laboratory. It leaves out the suspected cause: with that in the definition, the study could only confirm it.'] };
      },
    },
    {
      id: 'attack', depth: 'basic', make: (d) => {
        const n = d.step(80, 420, 10), x = d.int(Math.ceil(n * 0.12), Math.floor(n * 0.55));
        return {
          kind: 'number', dp: 1, unit: '%', stem: `${n} people ate at a community feast. ${x} of them fell ill within two days.`, ask: 'What was the attack rate?', answer: (100 * x) / n, given: { x, n },
          slips: [{ value: (100 * x) / (n - x), say: 'Divide by everybody who was exposed, the ill as well.' }],
          solution: [`${x} ÷ ${n} × 100 = ${pct((100 * x) / n, 1)}.`],
        };
      },
    },
    {
      id: 'secondary', depth: 'basic', make: (d) => {
        const h = d.int(18, 40), people = h * d.int(4, 6), im = d.int(6, 20), s = d.int(12, 34), out = (100 * s) / (people - h - im);
        return {
          kind: 'number', dp: 1, unit: '%', stem: `Chickenpox enters ${h} households with one first case each. They have ${people} members in all, and ${im} of the other members have had chickenpox before. Within one incubation period ${s} more members fall ill.`, ask: 'What is the secondary attack rate among those who could still get it?', answer: out, given: { h, people, im, s },
          slips: [{ value: (100 * s) / people, say: 'Take the first cases and the immune out of the denominator: they could not become secondary cases.' }, { value: (100 * s) / (people - h), say: `The ${im} members who had it before are immune. Leave them out as well.` }],
          solution: [`Contacts who could get it: ${people} − ${h} first cases − ${im} immune = ${people - h - im}.`, `${s} ÷ ${people - h - im} × 100 = ${pct(out, 1)}. It measures how easily the disease passes inside a home.`],
        };
      },
    },
    {
      id: 'vehicle', depth: 'basic', make: (d) => {
        // One dinner: the same guests and the same patients stand behind every line.
        const foods = d.shuffle(['Rice', 'Dal', 'Chicken curry', 'Raita', 'Kheer', 'Salad']).slice(0, 4), hit = foods[0], N = 120, ateHit = d.int(62, 78), a0 = Math.round(ateHit * d.num(0.58, 0.7, 2)), c0 = d.int(2, 4), T = a0 + c0;
        const rows = foods.map((f, i) => { const ate = i ? d.int(58, 92) : ateHit, a = i ? Math.round((T * ate) / N) + d.int(-2, 2) : a0; return { f, ate, not: N - ate, a, c: T - a }; });
        const show = [...rows].sort((x, y) => (x.f < y.f ? -1 : 1));
        return {
          kind: 'choice', keep: true, stem: `Of ${N} guests at a dinner ${T} fell ill. Attack rates by food:`, table: { columns: ['Food', 'Ate it: ill (%)', 'Did not: ill (%)'], rows: show.map((r) => [r.f, `${r.a} of ${r.ate} (${pct((100 * r.a) / r.ate)})`, `${r.c} of ${r.not} (${pct((100 * r.c) / r.not)})`]) }, ask: 'Which food is the most likely source?', options: show.map((r) => r.f), answer: hit,
          solution: [`Look for a high attack rate in those who ate it and a low one in those who did not. For ${hit.toLowerCase()} the rates are ${pct((100 * rows[0].a) / rows[0].ate)} and ${pct((100 * rows[0].c) / rows[0].not)}. For the other foods they hardly differ.`],
        };
      },
    },
    {
      id: 'index', depth: 'basic', make: (d) => {
        const ask = d.yes();
        const O = ['Index case', 'Primary case', 'Secondary case', 'Carrier'];
        return { kind: 'choice', keep: true, stem: 'A teacher is admitted with diphtheria on 12 June, and the health office learns of the outbreak from her. It turns out that her son fell ill on 4 June, before anybody else, and infected her.', ask: ask ? 'What is the teacher called?' : 'What is her son called?', options: O, answer: ask ? O[0] : O[1], solution: ['The index case is the first that comes to notice. The primary case is the first that occurs. They are often two different people. The teacher is also a secondary case, but the first word tells how the outbreak was found.'], why: ask ? { 'Secondary case': 'She is one, since her son infected her. The question asks for the name of the case through which the outbreak was found.' } : {} };
      },
    },
    {
      id: 'separate', depth: 'basic', make: (d) => {
        const sick = d.yes();
        const O = ['Isolation', 'Quarantine', 'Contact tracing', 'Surveillance'];
        return { kind: 'choice', keep: true, stem: sick ? 'A patient with proved plague is nursed in a room away from the other patients.' : 'People who sat beside a patient with Nipah are well, and are asked to stay at home for the longest incubation period.', ask: 'What is this measure called?', options: O, answer: sick ? O[0] : O[1], solution: [sick ? 'Isolation keeps the sick apart for as long as they can infect others.' : 'Quarantine keeps apart people who were exposed and are still well, for the longest incubation period.'] };
      },
    },
    {
      id: 'is-it', depth: 'basic', make: (d) => {
        const [stem, k, why] = d.pick([
          ['One child in a district has paralysis from wild poliovirus. The last case was more than ten years ago.', 0, 'One case is more than the number expected, which is none.'],
          ['A block has 40 cases of malaria in July. In July of the past five years it had between 36 and 48.', 1, 'The number is what the season brings every year. That is a burden, and no outbreak.'],
          ['A new laboratory opens, and reported dengue triples in a month. The number of fever patients at the clinics has not changed.', 1, 'More testing finds more cases of the same disease. Rule this out before you call an outbreak.'],
          ['Three workers of one hotel kitchen are found to have typhoid within ten days. The town sees about two cases in a month.', 0, 'Three linked cases in ten days are more than expected in one kitchen.'],
        ]);
        const O = ['Yes: there are more cases than expected', 'No: the number is what would be expected, or an effect of counting'];
        return { kind: 'choice', keep: true, stem, ask: 'Is this an outbreak?', options: [...O, 'It depends on the number of deaths'], answer: O[k], solution: [why] };
      },
    },
    {
      id: 'median', depth: 'basic', make: (d) => {
        const n = d.pick([7, 9]), x = Array.from({ length: n }, () => d.int(2, 9) + (d.yes(0.2) ? d.int(3, 8) : 0)), md = quantile(sortNum(x), 0.5);
        return {
          kind: 'number', dp: 0, exact: true, unit: 'hours', stem: `Lunch was served at 1 p.m. The ${n} patients fell ill ${x.slice(0, -1).join(', ')} and ${x[n - 1]} hours later.`, ask: 'What is the median incubation period?', answer: md, given: { x },
          slips: [{ value: x[(n - 1) / 2], say: 'That is the middle of the list as it stands. Put the values in order first.' }],
          solution: [`In order: ${Array.from(sortNum(x)).join(', ')}. The middle one is ${md} hours.`, md <= 6 ? 'So short a time points to a toxin already in the food, as with Staphylococcus aureus or Bacillus cereus.' : 'A time of this length gives a first idea of the agent.'],
        };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'window', depth: 'intermediate', make: (d) => {
        const lo = d.pick([10, 12, 15]), hi = lo * 2 + d.int(4, 12), start = Date.UTC(2025, d.int(2, 8), d.int(1, 24)), span = d.int(6, hi - lo - 4), first = start + (lo + d.int(1, 3)) * DAY, last = first + span * DAY;
        const from = last - hi * DAY, to = first - lo * DAY, right = `Between ${day(from)} and ${day(to)}`;
        const O = [right, `Between ${day(first - hi * DAY)} and ${day(last - lo * DAY)}`, `On ${day(first)}`, `Between ${day(first)} and ${day(last)}`];
        return {
          kind: 'choice', stem: `The incubation period of a disease is ${lo} to ${hi} days. In an outbreak from one source the first patient fell ill on ${day(first)} and the last on ${day(last)}.`, ask: 'When were they all exposed?', options: O, answer: right,
          why: { [O[1]]: 'That counts the longest period back from the first case and the shortest from the last. It is the other way round.' },
          solution: [`Shortest period back from the first case: ${day(first)} − ${lo} days = ${day(to)}. Longest period back from the last case: ${day(last)} − ${hi} days = ${day(from)}.`, 'The exposure lies between the two dates. If they cross, there was more than one exposure.'],
        };
      },
    },
    {
      id: 'food-ratio', depth: 'intermediate', make: (d) => {
        const ate = d.int(60, 110), not = d.int(40, 80), a = Math.round(ate * d.num(0.45, 0.7, 2)), c = Math.max(3, Math.round(not * d.num(0.08, 0.2, 2))), rr = a / ate / (c / not);
        return {
          kind: 'number', dp: 1, label: 'Relative risk', rel: 0.012, tol: 0.06, stem: `Of ${ate} guests who ate the kheer ${a} fell ill; of ${not} who did not, ${c} did.`, ask: 'What is the relative risk?', answer: rr, given: { a, ate, c, not },
          slips: [{ value: a / c, say: 'Compare the attack rates, not the numbers of cases.' }],
          solution: [`${pct((100 * a) / ate, 1)} ÷ ${pct((100 * c) / not, 1)} = ${fixed(rr, 1)}.`],
        };
      },
    },
    {
      id: 'explained', depth: 'intermediate', make: (d) => {
        const T = d.int(48, 96), a = Math.round(T * d.num(0.82, 0.97, 2));
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `The relative risk is highest for the chicken curry. Of the ${T} patients ${a} had eaten it.`, ask: 'What share of the cases can the curry explain at most?', answer: (100 * a) / T, given: { a, T },
          solution: [`${a} ÷ ${T} = ${pct((100 * a) / T)}. A source should explain most of the cases. A food with a high relative risk that only a third of the patients ate would leave the outbreak unexplained.`, `The ${T - a} others may have forgotten, or caught it from a spoon or from another patient.`],
        };
      },
    },
    {
      id: 'which-design', depth: 'intermediate', make: (d) => {
        const O = ['A cohort study of everybody who was there', 'A case-control study', 'A randomised trial', 'An ecological study'];
        const [stem, k, why] = d.pick([
          ['Guests of a wedding fell ill, and the family has a list of all 180 guests.', 0, 'The whole group is known and small. Ask everybody, and you get attack rates.'],
          ['Pupils of one hostel fell ill after a dinner. The warden has the roll of 240 pupils.', 0, 'The whole group is known and small. Ask everybody, and you get attack rates.'],
          ['Sixty cases of cholera are scattered over a town of 80,000 people.', 1, 'Nobody can list all who were exposed. Take the cases, and compare them with well people of the same town.'],
          ['Patients with hepatitis A come from all parts of a city. A vegetable from the market is suspected.', 1, 'Nobody can list all who were exposed. Take the cases, and compare them with well people of the same city.'],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'Which design suits the search for the source?', options: O, answer: O[k], solution: [why] };
      },
    },
    {
      id: 'two-foods', depth: 'intermediate', make: (d) => {
        const [x, y] = d.pick([['raita', 'salad'], ['kheer', 'puri'], ['chicken curry', 'rice']]), hi = () => d.int(56, 66), lo = () => d.int(4, 9);
        return {
          kind: 'choice', stem: `Both the ${x} and the ${y} go with illness, and most guests ate both. Attack rates by what they ate:`, table: { columns: ['Ate', 'Ill (%)'], rows: [[`Both`, String(hi())], [`Only the ${x}`, String(hi())], [`Only the ${y}`, String(lo())], ['Neither', String(lo())]] }, ask: 'Which food was the source?', options: [`The ${x}`, `The ${y}`, 'Both of them', 'Neither of them'], answer: `The ${x}`,
          solution: [`With the ${x} the rate is high, whether or not the ${y} was eaten. The ${y} without the ${x} does nothing. It only came to the table with it: the ${x} confounds the link between the ${y} and the illness.`],
        };
      },
    },
    {
      id: 'dose', depth: 'intermediate', make: (d) => {
        const w = d.pick(['the well', 'the canal', 'the hand pump']);
        const O = ['Illness rises with the number of glasses drunk', 'The patients think that the water was the cause', 'Water has caused cholera in other countries', 'All patients live in the same block'];
        return { kind: 'choice', stem: `People who drank from ${w} have a higher attack rate of cholera.`, ask: 'Which further finding speaks most for the water as the cause?', options: O, answer: O[0], solution: ['A dose-response is hard to explain by anything else. The strongest support would be the same strain in the water and the patients, and an end of new cases after the source is closed.'] };
      },
    },
    {
      id: 'act', depth: 'intermediate', make: (d) => {
        const O = ['Close it now, and provide other water', 'Wait for the culture of the water', 'Wait until the case-control study is significant', 'Close it when the first patient dies'];
        const h = d.pick([12, 16, 21]);
        return { kind: 'choice', stem: `${h} patients with severe watery diarrhoea all use one hand pump. The culture will take three days.`, ask: 'What should be done about the pump?', options: O, answer: O[0], solution: ['Closing a pump for three days costs little. Waiting may cost lives. Act on good suspicion, tell people why, and go on investigating.'] };
      },
    },
    {
      id: 'recent', depth: 'intermediate', make: (d) => {
        const n = d.pick([3, 4, 5]);
        const O = ['No: recent cases have not all been reported yet', 'Yes: the peak has passed', 'Yes: the control measures work', 'No: the curve will rise for ever'];
        return { kind: 'choice', stem: `The epidemic curve of dengue, drawn by the date of onset, falls over the last ${n} days. Patients come to a clinic about four days after they fall ill.`, ask: 'Is the outbreak over its peak?', options: O, answer: O[0], solution: ['Those who fell ill this week are still at home. The last bars will grow. Shade them, and judge the course from the days before.'] };
      },
    },
    {
      id: 'recall', depth: 'intermediate', make: (d) => {
        const f = d.pick(['paneer', 'ice cream', 'oysters']);
        const O = ['Patients who read it will remember the food better than well people do', 'The controls will fall ill as well', 'The laboratory will no longer be blind', 'The attack rate will fall'];
        return { kind: 'choice', stem: `On the day the interviews of a case-control study begin, the newspapers write that ${f} caused the outbreak.`, ask: 'What is the danger?', options: O, answer: O[0], solution: ['Recall bias. Ask about all foods in the same way, use menus and bills where you can, and interview quickly.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'final-size', depth: 'advanced', make: (d) => {
        const ar = d.pick([30, 40, 50, 60, 70, 80]), out = -Math.log(1 - ar / 100) / (ar / 100);
        return {
          kind: 'number', dp: 2, label: 'R₀', rel: 0.01, stem: `An infection new to an island runs its course and infects ${ar}% of the people. Nobody was immune before, and nothing was done against it.`, ask: 'What was R₀, by −ln(1 − AR) ÷ AR?', answer: out, given: { ar },
          solution: [`−ln(1 − ${fixed(ar / 100, 2)}) ÷ ${fixed(ar / 100, 2)} = ${fixed(-Math.log(1 - ar / 100), 3)} ÷ ${fixed(ar / 100, 2)} = ${fixed(out, 2)}.`, `The threshold for herd immunity at this R₀ is ${pct(100 * (1 - 1 / out))}. An epidemic left alone goes past it.`],
        };
      },
    },
    {
      id: 'doubling', depth: 'advanced', make: (d) => {
        const a = d.int(15, 40), b = a * d.int(3, 8) + d.int(0, 9), t = d.pick([7, 10, 12, 14, 21]), out = (t * Math.log(2)) / Math.log(b / a);
        return {
          kind: 'number', dp: 1, unit: 'days', label: 'Doubling time (days)', rel: 0.012, stem: `Daily cases rise from ${a} to ${b} within ${t} days, and the growth is exponential.`, ask: 'What is the doubling time?', answer: out, given: { a, b, t },
          slips: [{ value: t / (b / a / 2), say: 'Growth multiplies. Count how many doublings fit: ln(ratio) ÷ ln 2.' }],
          solution: [`Growth rate = ln(${b} ÷ ${a}) ÷ ${t} = ${fixed(Math.log(b / a) / t, 4)} a day.`, `Doubling time = ln 2 ÷ ${fixed(Math.log(b / a) / t, 4)} = ${fixed(out, 1)} days.`],
        };
      },
    },
    {
      id: 'r-now', depth: 'advanced', make: (d) => {
        const r0 = d.pick([2, 2.5, 3, 4, 5, 6]), im = d.step(20, 80, 5), out = r0 * (1 - im / 100);
        return {
          kind: 'number', dp: 2, label: 'Effective R', rel: 0.006, stem: `R₀ is ${r0}, and ${im}% of the people are immune.`, ask: 'What is the effective reproduction number, if people mix evenly?', answer: out, given: { r0, im },
          slips: [{ value: (r0 * im) / 100, say: 'Multiply by the share that is susceptible, not by the share that is immune.' }],
          solution: [`${r0} × (1 − ${fixed(im / 100, 2)}) = ${fixed(out, 2)}: ${out > 1 ? 'above 1, so the outbreak can still grow' : out < 1 ? 'below 1, so the outbreak declines' : 'exactly 1, the turning point'}.`],
        };
      },
    },
    {
      id: 'fatality-lag', depth: 'advanced', make: (d) => {
        const c = d.pick([400, 600, 900]), x = d.pick([12, 18, 24]);
        const O = ['It is probably too low: many patients are still ill, and some will die', 'It is probably too high: mild cases are always counted first', 'It is right, because both numbers are known', 'It cannot be below 5% in an outbreak'];
        return { kind: 'choice', stem: `Two weeks into a growing outbreak of a new disease ${c} cases and ${x} deaths are known, a case fatality of ${pct((100 * x) / c, 1)}. Patients who die do so about three weeks after onset. Assume that all cases are found.`, ask: 'What should be thought of this figure?', options: O, answer: O[0], solution: ['Deaths trail behind cases. Use only patients whose illness has ended, or a survival method for the two outcomes (Ghani and colleagues, 2005). Missed mild cases would push the figure the other way.'] };
      },
    },
    {
      id: 'superspread', depth: 'advanced', make: (d) => {
        const s = d.pick([[10, 80], [15, 80], [20, 80]]);
        const O = ['Find the settings where many are infected at once, and act there', 'Treat every case alike, because the average is what counts', 'Give up contact tracing, because most cases infect nobody', 'Wait: such an outbreak always dies out'];
        return { kind: 'choice', stem: `In an outbreak ${s[0]}% of the cases caused ${s[1]}% of the infections, and most cases infected nobody. R is about 2.`, ask: 'What follows for control?', options: O, answer: O[0], solution: ['With such uneven spread most introductions die out by themselves, and a few explode. Closed, crowded places and events deserve the effort, and tracing backwards to the source of a case finds them (Lloyd-Smith and colleagues, 2005).'] };
      },
    },
    {
      id: 'serial', depth: 'advanced', make: (d) => {
        const [si, inc] = d.pick([[4, 6], [3, 5], [5, 7]]);
        const O = ['People infect others before they fall ill', 'The disease is not infectious', 'The incubation period was measured wrongly', 'Patients infect others only after recovery'];
        return { kind: 'choice', stem: `For a new respiratory disease the time between the onset in one case and in the person he infected is ${si} days on average. The incubation period is ${inc} days.`, ask: 'What does this show?', options: O, answer: O[0], solution: ['When the serial interval is shorter than the incubation period, infection was passed on before the first person had symptoms. Isolating the sick alone cannot stop it; their contacts have to be found quickly.'] };
      },
    },
    {
      id: 'many-foods', depth: 'advanced', make: (d) => {
        const k = d.pick([18, 24, 30]), p = d.pick([0.03, 0.04]);
        const O = ['A chance finding is likely: judge by the size of the effect and the share of cases it explains', `The food is the source, because p is below 0.05`, 'The study must be repeated with more foods', 'Nothing can be learned from any p-value here'];
        return { kind: 'choice', stem: `A questionnaire asks about ${k} foods. One of them, eaten by 4 of 60 patients, goes with illness (p = ${p}).`, ask: 'What should the team conclude?', options: O, answer: O[0], solution: [`Among ${k} harmless foods about one gives p < 0.05 by chance. A food that 4 of 60 patients ate cannot explain an outbreak in any case.`] };
      },
    },
    {
      id: 'controls', depth: 'advanced', make: (d) => {
        const O = ['Well people from the same neighbourhoods, who could have eaten the same food', 'Patients of the same hospital with other infections of the gut', 'The interviewers and their families', 'People from a town without the outbreak'];
        const n = d.pick([32, 45, 58]);
        return { kind: 'choice', stem: `${n} patients with typhoid come from all over a town. A case-control study is to find the food.`, ask: 'Who makes the best controls?', options: O, answer: O[0], solution: ['Controls show how common each food is among the people from whom the cases came. Patients with other gut infections may have eaten bad food as well, which would hide the source.'] };
      },
    },
  ],
};

export default OUTBREAK;
