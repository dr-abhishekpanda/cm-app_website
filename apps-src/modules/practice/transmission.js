/* Practice bank: how infections spread, and what stops them. The outbreaks are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';

const pct = (x, k = 0) => `${fixed(x, k)}%`;
const PLACES = ['The source', 'The way it travels', 'The person who could catch it'];
const WAYS = ['In the air', 'In water and food', 'With an insect', 'With blood and body fluids', 'Through the skin, from soiled earth'];
const CARRIERS = ['Incubatory carrier', 'Convalescent carrier', 'Chronic carrier', 'Healthy carrier'];
const GOALS = ['Control', 'Elimination of the disease', 'Elimination of the infection', 'Eradication'];

export const TRANSMISSION = {
  id: 'transmission', stage: 'analyse', version: 1, title: 'How Infections Spread, and What Stops Them',
  lede: 'The chain of infection, incubation periods, attack rates at home, R₀ and herd immunity, doubling times, elimination and eradication.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'link', depth: 'basic', make: (d) => {
        const [stem, k] = d.pick([
          ['The dogs of a town are vaccinated against rabies.', 0], ['Patients with tuberculosis are found early and treated to the end.', 0], ['Cooks of a school who carry the typhoid bacillus are found and treated.', 0], ['Cattle that died of anthrax are buried deep, with lime.', 0],
          ['Wells are chlorinated after a flood.', 1], ['Every week the water is emptied out of coolers and old tyres.', 1], ['The waiting room of a clinic gets windows on two sides.', 1],
          ['Children get two doses of the vaccine against measles and rubella.', 2], ['The family of a patient with meningococcal disease takes an antibiotic that prevents it.', 2], ['Infants get BCG at birth.', 2],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'Where does this break the chain of infection?', options: PLACES, answer: PLACES[k], solution: [['It works on the place from which the germ comes: patients, carriers or animals.', 'It works on what lies between: water, food, air, insects, hands.', 'It makes people who could catch the disease immune, or protects them in another way.'][k]] };
      },
    },
    {
      id: 'mode', depth: 'basic', make: (d) => {
        const [name, k, why] = d.pick([
          ['cholera', 1, 'The bacillus leaves with the stool and is swallowed with water or food.'], ['hepatitis E', 1, 'The great epidemics of India came with the drinking water.'], ['measles', 0, 'The virus floats in the air of a room, even after the patient has left.'], ['tuberculosis', 0, 'The bacillus is coughed out and floats in closed rooms.'],
          ['kala-azar', 2, 'Sandflies carry it.'], ['Japanese encephalitis', 2, 'Culex mosquitoes carry it from pigs and birds to people.'], ['scrub typhus', 2, 'The larvae of mites carry it. Strictly, a mite is no insect, but it is the nearest answer here.'], ['hepatitis B', 3, 'Blood, birth, sex and shared needles pass it on.'], ['hookworm', 4, 'The larvae wait in the soil and go through the skin of bare feet.'],
        ]);
        return { kind: 'choice', stem: `Think of ${name}.`, ask: 'How does it mostly travel?', options: [WAYS[k], ...d.some(WAYS.filter((_, i) => i !== k), 3)], answer: WAYS[k], solution: [why] };
      },
    },
    {
      id: 'watch', depth: 'basic', make: (d) => {
        const [dis, lo, hi] = d.pick([['Nipah', 6, 14], ['dengue', 3, 10], ['chikungunya', 1, 12]]), day = d.int(2, 15), bat = dis === 'Nipah';
        return {
          kind: 'number', dp: 0, exact: true, label: 'Day of March', stem: bat ? `A nurse looked after a patient with Nipah without gloves, for the last time on ${day} March. The incubation period runs from ${lo} to ${hi} days.` : `A traveller was last bitten by mosquitoes in a town with ${dis} on ${day} March. The incubation period runs from ${lo} to ${hi} days.`,
          ask: `Up to which day of March can ${bat ? 'the nurse' : 'the traveller'} still fall ill?`, answer: day + hi, given: { day, hi },
          slips: [{ value: day + lo, say: 'That is the first day on which it could show. Count with the longest incubation period.' }],
          solution: [`${day} March + ${hi} days = ${day + hi} March. Whoever is well after that day is safe.`],
        };
      },
    },
    {
      id: 'too-soon', depth: 'basic', make: (d) => {
        const [dis, lo, hi] = d.pick([['hepatitis E', 14, 60], ['hepatitis A', 15, 50], ['typhoid', 7, 21]]), soon = d.yes(), gap = soon ? d.int(1, 5) : lo + d.int(3, Math.min(12, hi - lo - 2));
        const O = ['No: the time is too short, so both must have caught it from the same source', 'It is possible: the time fits the incubation period'];
        return { kind: 'choice', stem: `A boy falls ill with ${dis}. His sister falls ill ${gap} ${gap === 1 ? 'day' : 'days'} later. The incubation period of ${dis} is ${lo} to ${hi} days.`, ask: 'Can she have caught it from him?', options: [...O, 'No: the time is too long for one incubation period'], answer: soon ? O[0] : O[1], solution: [soon ? `After an infection at least ${lo} days go by. ${gap} ${gap === 1 ? 'day is' : 'days are'} too few. Look for what both ate or drank.` : `${gap} days lie between ${lo} and ${hi}. It fits, but it proves nothing: both may still have drunk the same water on different days.`] };
      },
    },
    {
      id: 'sar', depth: 'basic', make: (d) => {
        const [place, n, what] = d.pick([['A hostel', d.int(40, 90), 'students'], ['A joint family', d.int(12, 22), 'people'], ['An orphanage', d.int(30, 60), 'children']]), index = n > 25 ? d.int(1, 3) : 1, immune = Math.max(2, Math.round(n * d.pick([0.2, 0.3, 0.4, 0.5]))), risk = n - index - immune, ill = Math.max(2, Math.round(risk * d.pick([0.25, 0.4, 0.5, 0.6, 0.75])));
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `${place} has ${n} ${what}. ${index === 1 ? 'One of them brings' : `${['', '', 'Two', 'Three'][index]} of them bring`} chickenpox in. Of the others ${immune} have had it before. Within one incubation period ${ill} more fall ill.`, ask: 'What is the secondary attack rate?', answer: (100 * ill) / risk, given: { n, index, immune, ill },
          slips: [{ value: (100 * ill) / (n - index), say: 'Those who have had it before could not catch it. Take them out of the denominator.' }, { value: (100 * (ill + index)) / (n - immune), say: 'Leave out the first patients, above and below the line: they did not catch it there.' }, { value: (100 * ill) / n, say: 'The denominator holds only those who could still catch it.' }],
          solution: [`Could catch it: ${n} − ${index} − ${immune} = ${risk}. Did: ${ill}.`, `${ill} ÷ ${risk} = ${pct((100 * ill) / risk)}.`],
        };
      },
    },
    {
      id: 'r', depth: 'basic', make: (d) => {
        const r0 = d.pick([2, 3, 4, 5, 6, 8, 12, 15]), im = d.pick([20, 25, 30, 40, 45, 60, 70, 75, 80, 90]), out = r0 * (1 - im / 100);
        return {
          kind: 'number', dp: 1, unit: 'others', label: 'Infected by one case', tol: 0.06, stem: `When nobody is immune, one case of a disease infects ${r0} others. In this town ${im}% of the people are immune.`, ask: 'How many others does one case infect here?', answer: out, given: { r0, im },
          slips: [{ value: (r0 * im) / 100, say: 'Those are the contacts who are immune. The others count.' }],
          solution: [`${r0} × (1 − ${fixed(im / 100, 2)}) = ${fixed(out, 1)}. ${out > 1.0001 ? 'That is above 1: an outbreak can grow.' : out < 0.9999 ? 'That is below 1: an outbreak dies out.' : 'That is exactly 1: it neither grows nor dies out.'}`],
        };
      },
    },
    {
      id: 'grows', depth: 'basic', make: (d) => {
        const r = d.pick([0.4, 0.7, 0.9, 1.1, 1.3, 1.8, 2.5]), O = ['It grows', 'It stays as it is', 'It dies out'];
        return { kind: 'choice', keep: true, stem: `Measured this week, each case of an outbreak infects ${r} others on average.`, ask: 'What happens if nothing changes?', options: O, answer: r > 1 ? O[0] : O[2], solution: [r > 1 ? `100 cases infect ${fixed(100 * r, 0)}, these infect ${fixed(100 * r * r, 0)}, and so on. Anything above 1 grows.` : `100 cases infect ${fixed(100 * r, 0)}, these infect ${fixed(100 * r * r, 0)}, and so on. Anything below 1 dies out, if slowly when it is near 1.`] };
      },
    },
    {
      id: 'generations', depth: 'basic', make: (d) => {
        const r = d.pick([2, 3, 4, 5]), g = r === 2 ? d.int(3, 8) : r === 3 ? d.int(3, 6) : d.int(3, 4), out = r ** g;
        return {
          kind: 'number', dp: 0, exact: true, unit: 'new cases', label: `Cases in generation ${g}`, stem: `One traveller brings a disease to a town where nobody is immune. Each case infects ${r} others, they infect ${r} each, and so on. Those whom the traveller infects are generation 1.`, ask: `How many new cases are there in generation ${g}?`, answer: out, given: { r, g },
          slips: [{ value: r * g, say: `That would be ${r} more each time. Each case infects ${r}, so multiply.` }],
          solution: [`${Array.from({ length: g }, () => r).join(' × ')} = ${count(out)}. In truth it slows down, because people become immune.`],
        };
      },
    },
    {
      id: 'no-herd', depth: 'basic', make: (d) => {
        const O = ['Tetanus', ...d.some(['Measles', 'Rubella', 'Diphtheria', 'Pertussis', 'Polio'], 3)];
        return d.yes() ? { kind: 'choice', stem: 'A family does not want its child vaccinated, because all the children of the neighbours are.', ask: 'For which disease does the vaccination of the neighbours protect the child not at all?', options: O, answer: 'Tetanus', solution: ['The germ of tetanus lives in the soil and does not pass from person to person. There is no chain that others could break. Against the rest the neighbours help, as long as nearly all of them are vaccinated.'] }
          : { kind: 'choice', stem: `In a village ${d.pick([95, 97, 98])}% of the people are vaccinated against tetanus. One farmer is not.`, ask: 'Is he protected by the others?', options: ['No: he can catch it from the soil, whatever the others do', 'Yes: the share is above the threshold of herd immunity', 'Yes, as long as he stays in this village', 'Only if his own family is vaccinated'], answer: 'No: he can catch it from the soil, whatever the others do', solution: ['Herd immunity breaks a chain from person to person. Tetanus has none.'] };
      },
    },
    {
      id: 'carrier', depth: 'basic', make: (d) => {
        const [stem, k] = d.pick([
          ['A child has no rash yet, but already gives measles to the children beside her.', 0], ['A man who will have jaundice next week is passing on hepatitis A today.', 0],
          ['A woman got well from cholera last week, and the bacilli are still in her stool.', 1], ['Two weeks after diphtheria a boy feels well, and the bacilli are still in his throat.', 1],
          ['Ten years after typhoid the bacilli live on in the gall bladder of a cook.', 2], ['A man has had the hepatitis B virus in his blood for 20 years.', 2],
          ['A student never had meningitis, and carries the meningococcus in his throat.', 3], ['A child who was never ill sheds the polio virus.', 3],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'What kind of carrier is this?', options: CARRIERS, answer: CARRIERS[k], solution: [['Before falling ill: incubatory.', 'After getting well, for a limited time: convalescent.', 'For months or years: chronic.', 'Never ill at all: healthy.'][k]] };
      },
    },
    {
      id: 'goal', depth: 'basic', make: (d) => {
        const [stem, k] = d.pick([
          ['Cases of dengue are to be brought down to a level that the State can cope with.', 0], ['Diarrhoea in children is to become rarer, year after year.', 0],
          ['No newborn in the country gets tetanus any more, though the germ is still in the soil.', 1],
          ['In India nobody has caught wild polio since 2011, and children are still vaccinated.', 2], ['A country has had no measles of its own for three years. Travellers bring in a case now and then.', 2],
          ['Smallpox is found nowhere in the world, and children are no longer vaccinated against it.', 3], ['Rinderpest, a disease of cattle, is gone from the whole world, and cattle are no longer vaccinated against it.', 3],
        ]);
        return { kind: 'choice', keep: true, stem, ask: 'What is the right word for this?', options: GOALS, answer: GOALS[k], solution: [['Control: fewer cases, and the work goes on.', 'Elimination of a disease: no cases in an area. The germ may still be there.', 'Elimination of an infection: no transmission in an area. The work goes on, because it can come back.', 'Eradication: nowhere in the world. The work can stop.'][k]] };
      },
    },
    {
      id: 'target', depth: 'basic', make: (d) => {
        const pop = d.step(120000, 260000, 10000), cases = d.int(8, 34), out = (10000 * cases) / pop;
        return {
          kind: 'number', dp: 1, unit: 'per 10,000', label: 'New cases a year', tol: 0.06, stem: `A block with ${count(pop)} people had ${cases} new cases of kala-azar last year. Elimination as a public health problem means less than 1 case in 10,000 people a year in every block.`, ask: 'What is the rate in this block?', answer: out, given: { pop, cases },
          slips: [{ value: (1000 * cases) / pop, say: 'That is per 1,000.' }, { value: (100000 * cases) / pop, say: 'That is per 1,00,000.' }],
          solution: [`${cases} × 10,000 ÷ ${count(pop)} = ${fixed(out, 1)} per 10,000. ${out < 0.995 ? 'The block is below the target. The target is a low number, and not zero.' : 'The block has not reached the target.'}`],
        };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'coverage', depth: 'intermediate', make: (d) => {
        const prior = d.pick([10, 20, 30, 40]), e = d.pick([80, 85, 90, 95]), need = (r) => (100 * (1 - 1 / r - prior / 100)) / ((1 - prior / 100) * (e / 100)), r0 = d.pick([3, 4, 5, 6, 8].filter((r) => need(r) <= 97)), th = 1 - 1 / r0, out = need(r0);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.8, stem: `A disease has an R₀ of ${r0}. ${prior}% of the people are immune already, because they have had it. Nobody knows who they are, so everybody is offered a vaccine that protects ${e}% of those who get it.`, ask: 'What coverage brings the disease into decline?', answer: out, given: { r0, prior, e },
          slips: [{ value: (100 * th) / (e / 100), say: 'You have left out those who are immune already.' }, { value: (100 * (th - prior / 100)) / (e / 100), say: 'Some of the vaccinated are immune already, so their dose adds nothing. Divide by the share of the others as well.' }],
          solution: [`Immune share needed: 1 − 1 ÷ ${r0} = ${pct(100 * th, 1)}. Still missing: ${fixed(100 * th, 1)} − ${prior} = ${fixed(100 * th - prior, 1)} percentage points.`, `Each percent of coverage adds ${fixed(1 - prior / 100, 2)} × ${fixed(e / 100, 2)} = ${fixed((1 - prior / 100) * (e / 100), 3)} points. ${fixed(100 * th - prior, 1)} ÷ ${fixed((1 - prior / 100) * (e / 100), 3)} = ${pct(out)}.`],
        };
      },
    },
    {
      id: 'doubling', depth: 'intermediate', make: (d) => {
        const g = d.pick([5, 8, 10, 12, 15, 20, 25, 30]), out = Math.LN2 / Math.log1p(g / 100);
        return {
          kind: 'number', dp: 1, unit: 'days', label: 'Doubling time', tol: 0.12, rel: 0.012, stem: `New cases of an outbreak grow by ${g}% every day.`, ask: 'In how many days do they double?', answer: out, given: { g },
          slips: [{ value: 100 / g, say: 'That would hold if the same number were added each day. Growth builds on growth, so it is faster.' }],
          solution: [`ln 2 ÷ ln ${fixed(1 + g / 100, 2)} = 0.693 ÷ ${fixed(Math.log1p(g / 100), 4)} = ${fixed(out, 1)} days.`, `By rule of thumb 70 ÷ ${g} = ${fixed(70 / g, 1)}.`],
        };
      },
    },
    {
      id: 'project', depth: 'intermediate', make: (d) => {
        const n = d.step(10, 60, 5), T = d.pick([2, 3, 4, 5]), k = d.int(3, 5), t = T * k, out = n * 2 ** k;
        return {
          kind: 'number', dp: 0, exact: true, unit: 'cases a day', stem: `A block reports ${n} new cases a day, and the number doubles every ${T} days.`, ask: `How many a day will there be in ${t} days, if nothing changes?`, answer: out, given: { n, t, T },
          slips: [{ value: n * 2 * k, say: 'Double again and again: each doubling starts from the new number.' }, { value: n * k, say: 'Each step doubles the number. It does not add the same amount.' }],
          solution: [`${t} days hold ${k} doublings: ${n} × 2 to the power of ${k} = ${count(out)}.`, 'People become immune and change what they do, so the true number will be lower. For a week or two the sum is a fair warning.'],
        };
      },
    },
    {
      id: 'bend', depth: 'intermediate', make: (d) => {
        const c = d.pick([20, 25, 30, 40]);
        const O = ['The peak is lower and comes later, and fewer people are infected in all', 'The peak is lower and comes sooner, and the same number are infected in all', 'The peak is as high as before, and only comes some weeks later', 'The epidemic stops at once, because fewer contacts end every chain'];
        return { kind: 'choice', stem: `One case infects 2.5 others. In the third week a town closes its schools and markets, contacts fall by ${c}%, and they stay low.`, ask: 'What happens to the epidemic?', options: O, answer: O[0], solution: [`Each case now infects ${fixed(2.5 * (1 - c / 100), 2)}. That is still above 1, so the epidemic goes on, but more slowly. It ends with fewer infected, and hospitals gain time and beds.`] };
      },
    },
    {
      id: 'cut', depth: 'intermediate', make: (d) => {
        const r = d.pick([1.2, 1.5, 1.8, 2.2, 2.5, 3, 4, 5]), out = 100 * (1 - 1 / r);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.6, stem: `At present each case of an epidemic infects ${r} others.`, ask: 'By what share must contacts fall for the epidemic to stop growing?', answer: out, given: { r },
          slips: [{ value: 100 / r, say: 'That is what may be left of the contacts.' }],
          solution: [`Of ${r} only 1 may be left: 1 ÷ ${r} = ${pct(100 / r)}. Contacts must fall by ${pct(out)}. It is the same formula as for herd immunity, with contacts in place of immune people.`],
        };
      },
    },
    {
      id: 'isolate', depth: 'intermediate', make: (d) => {
        const inc = d.pick([5, 8, 10]), a = Math.round(inc * 0.6), b = Math.round(inc * 1.5), first = d.yes();
        const O = ['Disease A', 'Disease B', 'For both in the same way'];
        const [x, y] = first ? [b, a] : [a, b];
        return { kind: 'choice', keep: true, stem: `Two diseases have an incubation period of ${inc} days on average. From the first symptom of one patient to that of the next ${x} days go by in Disease A, and ${y} in Disease B.`, ask: 'For which one does it help more to isolate patients when they fall ill?', options: O, answer: first ? O[0] : O[1], solution: [`The next person falls ill ${inc} days after the infection. With ${b} days between two patients the infection came after the first symptom, when the patient could have been isolated. With ${a} days it came before, and isolation was too late.`] };
      },
    },
    {
      id: 'overshoot', depth: 'intermediate', make: (d) => {
        const [r, th, z] = d.pick([[2, 50, 80], [3, 67, 94], [1.5, 33, 58]]);
        const O = ['At the turning point many are still ill, and they go on infecting others while cases fall', 'The formula for the threshold holds for vaccines only, and is wrong for epidemics', 'Immunity is lost again within a few weeks, so that many people are infected twice', 'People meet more others than they did before, once the epidemic seems to be over'];
        return { kind: 'choice', stem: `With an R₀ of ${r} new cases begin to fall once ${th}% are immune. In a model, an epidemic that runs free still infects ${z}% in the end.`, ask: 'Why so many more?', options: O, answer: O[0], solution: ['The threshold marks the day on which each case infects one other. From then on there are fewer new cases each day, but still many. Slowing an epidemic near the threshold saves the difference.'] };
      },
    },
    {
      id: 've-contacts', depth: 'intermediate', make: (d) => {
        const n1 = d.step(60, 160, 10), n0 = d.step(45, 95, 10), a0 = Math.round(n0 * d.pick([0.3, 0.4, 0.5, 0.6])), a1 = Math.max(2, Math.round(n1 * (a0 / n0) * (1 - d.pick([0.6, 0.7, 0.8, 0.9])))), out = 100 * (1 - a1 / n1 / (a0 / n0));
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.8, stem: `Children who live with a patient with pertussis are followed for three weeks. Of ${n1} who had been vaccinated ${a1} fell ill, and of ${n0} others ${a0}.`, ask: 'How effective was the vaccine in these homes?', answer: out, given: { a1, n1, a0, n0 },
          slips: [{ value: (100 * a1) / n1 / (a0 / n0), say: 'That is the relative risk. Effectiveness is what is missing to 100%.' }, { value: 100 * (1 - a1 / a0), say: 'Compare attack rates, and not numbers: the groups differ in size.' }],
          solution: [`Secondary attack rates: ${a1} ÷ ${n1} = ${pct((100 * a1) / n1, 1)} and ${a0} ÷ ${n0} = ${pct((100 * a0) / n0, 1)}.`, `1 − ${fixed((100 * a1) / n1, 1)} ÷ ${fixed((100 * a0) / n0, 1)} = ${pct(out)}. At home all were exposed, which makes the comparison a fair one.`],
        };
      },
    },
    {
      id: 'dogs', depth: 'intermediate', make: (d) => {
        const n = d.step(4000, 12000, 500), have = d.pick([20, 25, 30, 40]), e = d.pick([90, 95]), out = (n * (0.7 - have / 100)) / (e / 100);
        return {
          kind: 'number', dp: 0, unit: 'dogs', tol: 1.5, rel: 0.004, stem: `A town has ${count(n)} dogs. Against rabies 70 of every 100 should be immune. ${have} of every 100 still are, from the last round, and wear a red collar. The vaccine protects ${e}% of the dogs that get it.`, ask: 'How many dogs without a collar have to be vaccinated?', answer: out, given: { n, have, e },
          slips: [{ value: n * 0.7, say: 'That is the number that should be immune. Some are immune already.' }, { value: n * (0.7 - have / 100), say: `Nearly. The vaccine fails in ${100 - e}%, so more have to be vaccinated.` }],
          solution: [`Immune dogs still missing: (0.70 − ${fixed(have / 100, 2)}) × ${count(n)} = ${count(Math.round(n * (0.7 - have / 100)))}.`, `÷ ${fixed(e / 100, 2)} = ${count(Math.round(out))}. Puppies are born and dogs die, so the work has to be done every year.`],
        };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'growth-r', depth: 'advanced', make: (d) => {
        const T = d.pick([2, 3, 4, 5, 6, 8]), L = d.pick([1, 2, 3, 4]), D = d.pick([3, 4, 5, 7]), r = Math.LN2 / T, out = (1 + r * L) * (1 + r * D);
        return {
          kind: 'number', dp: 1, unit: 'others', label: 'R', tol: 0.08, rel: 0.02, stem: `New cases double every ${T} days. A person infects others from ${L} ${L === 1 ? 'day' : 'days'} after the infection on, for ${D} days (both are means). In the simple model R = (1 + r × ${L}) × (1 + r × ${D}), where r is the growth rate per day.`, ask: 'How many others does one case infect?', answer: out, given: { T, L, D },
          slips: [{ value: 1 + r * (L + D), say: 'You have added the two times. The two brackets have to be multiplied.' }],
          solution: [`r = ln 2 ÷ ${T} = ${fixed(r, 3)} per day.`, `(1 + ${fixed(r * L, 3)}) × (1 + ${fixed(r * D, 3)}) = ${fixed(out, 1)}. Give r and the doubling time as well, for they do not depend on the two times.`],
        };
      },
    },
    {
      id: 'final-r', depth: 'advanced', make: (d) => {
        const z = d.pick([30, 40, 50, 58, 60, 70, 80, 90]), out = -Math.log(1 - z / 100) / (z / 100);
        return {
          kind: 'number', dp: 1, unit: 'others', label: 'R at the start', tol: 0.06, rel: 0.02, stem: `An island had never seen a disease. It came, ran through, and was gone; a survey of antibodies then showed that ${z}% had been infected. The model says that the share infected, z, satisfies R = −ln(1 − z) ÷ z.`, ask: 'How many others did one case infect at the beginning?', answer: out, given: { z },
          slips: [{ value: 1 / (1 - z / 100), say: 'That formula gives the R₀ for a disease that is always there. Here one epidemic ran its course.' }],
          solution: [`−ln(1 − ${fixed(z / 100, 2)}) = ${fixed(-Math.log(1 - z / 100), 3)}. Divided by ${fixed(z / 100, 2)}: ${fixed(out, 1)}.`, 'It takes for granted that people mixed evenly and did not change what they did.'],
        };
      },
    },
    {
      id: 'takes-off', depth: 'advanced', make: (d) => {
        const r = d.pick([1.25, 1.5, 2, 2.5, 4]), n = d.int(2, 6), out = 100 * (1 - (1 / r) ** n);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.8, stem: `In a simple model one infected traveller starts no outbreak with a chance of 1 ÷ R. Here R is ${r}, and ${['', '', 'two', 'three', 'four', 'five', 'six'][n]} infected travellers arrive.`, ask: 'What is the chance that an outbreak begins?', answer: out, given: { r, n },
          slips: [{ value: 100 * (1 / r) ** n, say: 'That is the chance that nothing happens.' }, { value: 100 * (1 - 1 / r), say: 'That holds for one traveller.' }],
          solution: [`One traveller starts nothing with a chance of 1 ÷ ${r} = ${fixed(1 / r, 2)}, all ${n} with ${fixed(1 / r, 2)} to the power of ${n} = ${fixed((1 / r) ** n, 3)}.`, `1 − ${fixed((1 / r) ** n, 3)} = ${pct(out)}. Where a few cases infect most, the chance is smaller.`],
        };
      },
    },
    {
      id: 'unequal', depth: 'advanced', make: (d) => {
        const n = d.pick([60, 70, 75]);
        const O = ['Look for the events at which many were infected, and trace back to them', 'Isolate every contact of every case for the same number of days', 'Nothing: with an R above 1 the outbreak cannot be stopped', 'Test a random sample of the whole town every week'];
        return { kind: 'choice', stem: `In an outbreak ${n}% of the cases infected nobody, and 10% of them caused most of the spread.`, ask: 'What follows for the outbreak team?', options: O, answer: O[0], solution: ['A case who was infected was most likely infected at one of these events, together with others. Going back from the case to the event finds the whole group. Most chains end by themselves.'] };
      },
    },
    {
      id: 'hamlet', depth: 'advanced', make: (d) => {
        const r0 = d.pick([12, 15, 16]), c = d.pick([30, 40, 50, 60]), e = d.pick([90, 95]), out = r0 * (1 - (c / 100) * (e / 100));
        return {
          kind: 'number', dp: 1, unit: 'others', label: 'Infected by one case', tol: 0.08, stem: `In a district 95% of the children have been vaccinated against measles. One hamlet keeps to itself, and there it is ${c}%. The vaccine protects ${e}% of those who get it, and R₀ is ${r0}.`, ask: 'How many others does one case infect in the hamlet?', answer: out, given: { r0, c, e },
          slips: [{ value: r0 * (1 - 0.95 * (e / 100)), say: 'That is the figure for the district. The hamlet has its own coverage.' }, { value: r0 * (1 - c / 100), say: `Nearly. Only ${e}% of the vaccinated are protected.` }],
          solution: [`Immune in the hamlet: ${fixed(c / 100, 2)} × ${fixed(e / 100, 2)} = ${pct(c * e / 100, 1)}. ${r0} × (1 − ${fixed((c * e) / 10000, 3)}) = ${fixed(out, 1)}.`, 'The mean of the district hides it. Coverage is worth as much as it is in its worst village.'],
        };
      },
    },
    {
      id: 'interval', depth: 'advanced', make: (d) => {
        const [used, real] = d.pick([[8, 5], [10, 6], [7, 4]]), up = d.yes();
        const O = ['Too high', 'Too low', 'It does not change'];
        return { kind: 'choice', keep: true, stem: `Cases ${up ? 'grow' : 'fall'} by a tenth every day. A team takes ${used} days as the time from one case to the next, when in truth it is ${real}.`, ask: 'What happens to its estimate of R?', options: O, answer: up ? O[0] : O[1], solution: [up ? `The growth is given. If each step took longer, each case would have to infect more people to reach the same speed. With ${used} days R comes out too high.` : `The fall is given. If each step took longer, each case would have to infect fewer people for cases to fall so fast. With ${used} days R comes out too low.`, 'A wrong interval pushes R away from 1, on whichever side it is. It does not touch the growth rate.'] };
      },
    },
  ],
};

export default TRANSMISSION;
