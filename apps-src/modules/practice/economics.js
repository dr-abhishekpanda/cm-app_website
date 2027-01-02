/* Practice bank: costs and cost-effectiveness. The programmes and prices are invented; every calculated answer is checked in Python (tests/ref/practice.json). */
import { annuity, frontier, presentValue, qalys, rupees } from '../../engine/economics.js';
import { fixed, count } from '../../engine/format.js';

const KINDS = ['Cost analysis', 'Cost-effectiveness analysis', 'Cost-utility analysis', 'Cost-benefit analysis'];
const R = (x) => rupees(x, true);
/** Lakh with one decimal: ₹ 12.5 lakh. */
const lakh = (x, dp = 1) => `₹\u00a0${fixed(x, dp)} lakh`;

export const ECONOMICS = {
  id: 'economics', stage: 'analyse', version: 1, title: 'Costs and Cost-Effectiveness',
  lede: 'What a service really costs, what more money buys, and when it is worth it.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'kind', depth: 'basic', make: (d) => {
        const k = d.int(0, 3);
        const S = [d.pick(['A team works out what one dialysis session costs the district hospital.', 'A study finds out what families spend on one admission for sickle cell crisis.']), d.pick(['Two ways of finding cases of tuberculosis are compared by the rupees that each extra case costs.', 'Two reminder systems are compared by the extra rupees for each additional child immunised.']), d.pick(['Dialysis and transplantation are compared by the rupees for each extra QALY.', 'Two treatments of depression are compared by the cost of each QALY gained.']), 'A project for clean water is judged by setting its cost against its benefits, all of them in rupees.'][k];
        return { kind: 'choice', keep: true, stem: S, ask: 'What kind of study is this?', options: KINDS, answer: KINDS[k], solution: [['Only costs are counted, and nothing is compared with effects.', 'The effect is in natural units, such as cases found.', 'The effect is in QALYs, which join length and quality of life. So treatments of different diseases can be compared.', 'Costs and benefits are both in money.'][k]] };
      },
    },
    {
      id: 'icer', depth: 'basic', make: (d) => {
        const n0 = d.int(20, 60), de = d.pick([10, 20, 25, 40, 50]), each = d.step(1200, 9000, 100), c0 = d.step(200000, 600000, 10000), c1 = c0 + de * each;
        return {
          kind: 'number', dp: 0, unit: '₹', stem: `In a year the usual way of finding tuberculosis costs ${R(c0)} and finds ${n0} cases. A new way costs ${R(c1)} and finds ${n0 + de}.`, ask: 'What does each extra case cost (the incremental cost-effectiveness ratio, ICER)?', answer: (c1 - c0) / de, given: { c0, c1, n0, n1: n0 + de },
          slips: [{ value: c1 / (n0 + de), say: 'That is the average cost of a case with the new way. The question is what the extra cases cost.' }, { value: (c1 - c0) / (n0 + de), say: 'Divide by the extra cases, not by all.' }],
          solution: [`Extra cost: ${R(c1)} − ${R(c0)} = ${R(c1 - c0)}.`, `Extra cases: ${n0 + de} − ${n0} = ${de}.`, `${R(c1 - c0)} ÷ ${de} = ${R(each)} for each extra case.`],
        };
      },
    },
    {
      id: 'unit-cost', depth: 'basic', make: (d) => {
        const f = d.step(300000, 900000, 50000), v = d.step(40, 220, 20), n = d.step(1000, 6000, 500);
        return {
          kind: 'number', dp: 0, unit: '₹', stem: `A clinic has fixed costs of ${R(f)} a year (staff, building, equipment). Each visit uses up ${R(v)} of drugs and supplies. There are ${count(n)} visits a year.`, ask: 'What does one visit cost?', answer: f / n + v, given: { f, v, n },
          slips: [{ value: f / n, say: 'The drugs and supplies of each visit come on top.' }, { value: v, say: 'The fixed costs have to be shared among the visits as well.' }],
          solution: [`${R(f)} ÷ ${count(n)} = ${rupees(f / n)}, and ${R(v)} on top: ${rupees(f / n + v)}.`],
        };
      },
    },
    {
      id: 'busier', depth: 'basic', make: (d) => {
        const O = ['It falls, because the fixed costs are shared by more people', 'It rises, because more drugs are used', 'It stays the same', 'It falls to zero in time'];
        const w = d.pick(['an X-ray unit', 'a blood bank', 'a newborn care unit']);
        return { kind: 'choice', stem: `Twice as many people come to ${w} as last year. Staff, rooms and machines are the same.`, ask: 'What happens to the cost of one person served?', options: O, answer: O[0], solution: ['So a unit cost from a busy hospital does not fit a quiet one. Always report how many were served.'] };
      },
    },
    {
      id: 'dominance', depth: 'basic', make: (d) => {
        const c = d.step(4000, 9000, 100), a = d.int(60, 75), up = d.int(4, 12), less = d.step(300, 1500, 100);
        const O = ['B: it does more and costs less', 'A: it costs more, so it must be better', 'It depends on the ICER', 'It depends on the willingness to pay'];
        return { kind: 'choice', stem: `Treatment A costs ${R(c)} and cures ${a} of 100 patients. Treatment B costs ${R(c - less)} and cures ${a + up} of 100.`, ask: 'Which one should be chosen?', options: O, answer: O[0], solution: ['B dominates A. No ratio is needed. An ICER would even mislead here: it comes out negative, and a negative ICER says nothing about how good B is.'] };
      },
    },
    {
      id: 'gift', depth: 'basic', make: (d) => {
        const w = d.pick(['The building of a health centre was paid for by a mine', 'The ultrasound machine was a gift of a charity', 'The land and the rooms belong to the government']);
        const O = ['Count what its use is worth in a year: it could have served something else', 'Leave it out: nobody paid for it', 'Count its full price in the first year', 'Mention it in the discussion only'];
        return { kind: 'choice', stem: `${w}. A study works out what the service costs.`, ask: 'How should this be counted?', options: O, answer: O[0], solution: ['Economists count what is used up, whether or not money changed hands. This is opportunity cost. Somebody who copies the service elsewhere will have to pay.'] };
      },
    },
    {
      id: 'perspective', depth: 'basic', make: (d) => {
        const O = ['The costs of the health system and of the patients', 'Only what the hospital paid', 'Only what the patients paid', 'Only the price of the drugs'];
        const w = d.pick(['care for diabetes', 'the treatment of snakebite', 'antenatal care']);
        return { kind: 'choice', stem: `A study of ${w} says that it takes a "societal" perspective, in the short form that the Indian reference case asks for.`, ask: 'Which costs belong in it?', options: O, answer: O[0], solution: ['The fare, the medicines bought outside and the food are costs too, although the hospital never sees them. Name the perspective in the methods: a service can be cheap for the hospital and dear for the family.'] };
      },
    },
    {
      id: 'direct', depth: 'basic', make: (d) => {
        const k = d.int(0, 2), O = ['Direct medical cost', 'Direct non-medical cost', 'Indirect cost'];
        const S = [d.pick(['The price of a blood test', 'The salary of the nurse']), d.pick(['The bus fare to the hospital', 'Meals for the mother who stays with her child']), d.pick(['The wages that a father loses during the admission', 'The work that a patient can no longer do'])][k];
        return { kind: 'choice', keep: true, stem: `${S}.`, ask: 'What kind of cost is this?', options: O, answer: O[k], solution: [['It pays for care itself.', 'It is paid because of the illness, but not for care.', 'No money is paid, but something is lost.'][k]] };
      },
    },
    {
      id: 'qaly-simple', depth: 'basic', make: (d) => {
        const y = d.int(3, 12), u = d.num(0.5, 0.9, 1);
        return {
          kind: 'number', dp: 1, unit: 'QALYs', stem: `After an operation a patient lives ${y} years with a quality of life of ${fixed(u, 1)} (0 is dead, 1 is full health). Nothing is discounted.`, ask: 'How many QALYs is this?', answer: y * u, given: { y, u },
          slips: [{ value: y, say: 'Those are the years. Multiply by the quality.' }, { value: y / u, say: 'Multiply by the quality, do not divide.' }],
          solution: [`${y} × ${fixed(u, 1)} = ${fixed(y * u, 1)}: as good as ${fixed(y * u, 1)} years in full health.`],
        };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'annual', depth: 'intermediate', make: (d) => {
        const n = d.pick([5, 8, 10]), p = d.step(100000, 900000, 50000), a = { 5: 4.58, 8: 7.02, 10: 8.53 }[n];
        return {
          kind: 'number', dp: 0, rel: 0.002, unit: '₹', stem: `A machine costs ${R(p)} and lasts ${n} years. At a discount rate of 3% the annuity factor for ${n} years is ${fixed(a, 2)}.`, ask: 'What does the machine cost in one year?', answer: p / a, given: { p, n },
          slips: [{ value: p / n, say: 'That ignores that the money is tied up. Divide by the annuity factor.' }, { value: p, say: 'The machine serves for several years. Spread its price.' }],
          solution: [`${R(p)} ÷ ${fixed(a, 2)} = ${R(p / a)} a year.`, `The factor adds up 1 ÷ 1.03, 1 ÷ 1.03² and so on, for ${n} years.`],
        };
      },
    },
    {
      id: 'discount', depth: 'intermediate', make: (d) => {
        const t = d.int(5, 20), x = d.step(10000, 90000, 5000);
        return {
          kind: 'number', dp: 0, rel: 0.003, unit: '₹', stem: `A cost of ${R(x)} falls due ${t} years from now. The discount rate is 3% a year.`, ask: 'What is it worth today?', answer: x / 1.03 ** t, given: { x, t },
          slips: [{ value: x * (1 - 0.03 * t), say: 'Divide by 1.03 once for each year. Do not take off 3% of the first sum each time.' }, { value: x * 1.03 ** t, say: 'A cost in the future weighs less today, not more.' }],
          solution: [`1.03 to the power ${t} = ${fixed(1.03 ** t, 3)}.`, `${R(x)} ÷ ${fixed(1.03 ** t, 3)} = ${R(x / 1.03 ** t)}.`],
        };
      },
    },
    {
      id: 'daly', depth: 'intermediate', make: (d) => {
        const n = d.step(40, 200, 20), dw = d.pick([0.13, 0.2, 0.25, 0.33]), y = d.pick([0.5, 1, 2]), k = d.int(2, 8), L = d.pick([30, 35, 40, 45]);
        return {
          kind: 'number', dp: 1, tol: 0.06, unit: 'DALYs', stem: `In a block ${n} people fall ill in a year. They are ill for ${y === 0.5 ? 'half a year' : y === 1 ? 'one year' : 'two years'}, with a disability weight of ${fixed(dw, 2)}. Besides, ${k} people die, each ${L} years before the age that they could have expected. Nothing is discounted.`, ask: 'How many DALYs are lost?', answer: k * L + n * dw * y, given: { n, dw, y, k, L },
          slips: [{ value: k * L, say: 'Those are the years of life lost. Add the years lived with the disease.' }, { value: n * dw * y, say: 'Those are the years lived with disability. Add the years lost through death.' }, { value: k * L + n * y, say: 'Weight the years of illness by the disability weight.' }],
          solution: [`Years of life lost: ${k} × ${L} = ${count(k * L)}.`, `Years lived with disability: ${n} × ${fixed(dw, 2)} × ${y} = ${fixed(n * dw * y, 1)}.`, `Together ${fixed(k * L + n * dw * y, 1)}.`],
        };
      },
    },
    {
      id: 'threshold', depth: 'intermediate', make: (d) => {
        const t = 200000, icer = d.pick([60000, 90000, 140000, 310000, 420000, 550000]), ok = icer <= t;
        const O = ['Yes: each QALY costs less than the threshold', 'No: each QALY costs more than the threshold', 'Yes: it gains QALYs, and that is what counts', 'No: it costs more than the old treatment'];
        return { kind: 'choice', keep: true, stem: `A new treatment gains QALYs and costs more. Its ICER is ${R(icer)} per QALY. Suppose that one QALY is held to be worth ${R(t)}.`, ask: 'Is it cost-effective by this rule?', options: O, answer: O[ok ? 0 : 1], solution: [`${R(icer)} is ${ok ? 'below' : 'above'} ${R(t)}. ${ok ? 'Whether the budget can carry it is another question.' : 'The same money would buy more health elsewhere. A lower price could change this.'}`] };
      },
    },
    {
      id: 'net-benefit', depth: 'intermediate', make: (d) => {
        const wtp = d.pick([150000, 200000, 250000]), q = d.num(0.1, 0.5, 2), c = d.pick(Array.from({ length: 17 }, (_, i) => 10000 + 5000 * i).filter((x) => Math.abs(x - q * wtp) > 4000));
        return {
          kind: 'number', dp: 0, rel: 0.002, unit: '₹', stem: `A new treatment gains ${fixed(q, 2)} QALYs for each patient and costs ${R(c)} more. A QALY is valued at ${R(wtp)}.`, ask: 'What is the net monetary benefit for each patient, with a minus sign if it is a loss?', answer: q * wtp - c, given: { q, wtp, c },
          slips: [{ value: q * wtp, say: 'That is the worth of the gain. Take off the extra cost.' }, { value: c - q * wtp, say: 'Worth minus cost, and not the other way round.' }],
          solution: [`${fixed(q, 2)} × ${R(wtp)} = ${R(q * wtp)}.`, `${R(q * wtp)} − ${R(c)} = ${R(q * wtp - c)}. ${q * wtp > c ? 'Above zero: worth it at this threshold.' : 'Below zero: not worth it at this threshold.'}`],
        };
      },
    },
    {
      id: 'why-discount', depth: 'intermediate', make: (d) => {
        const O = ['People prefer good things now and bills later, and money could be put to use meanwhile', 'Prices rise from year to year', 'Old machines lose their worth', 'Patients may die before the end of the study'];
        const w = d.pick(['hepatitis B vaccination', 'screening for cancer of the cervix']);
        return { kind: 'choice', stem: `The effects of ${w} come decades after the costs. Both are discounted by 3% a year.`, ask: 'Why are future costs and effects discounted?', options: O, answer: O[0], solution: ['Inflation is another matter: it is removed first, by putting all prices on one year. Because the rate matters so much for prevention, show the result for other rates too. The Indian reference case asks for 0% to 5%.'] };
      },
    },
    {
      id: 'left-out', depth: 'intermediate', make: (d) => {
        const O = ['Staff time', 'Posters', 'Forms', 'The opening ceremony'];
        const w = d.pick(['a screening camp for hypertension', 'a mobile clinic', 'a school health round']);
        return { kind: 'choice', stem: `A report says what ${w} cost: fuel, test strips and banners. "The staff are paid anyway."`, ask: 'Which large cost is missing?', options: O, answer: O[0], solution: ['On that day the staff could not do anything else. In north India staff made up 53% of the cost of primary health centres (Prinja and colleagues, 2016).'] };
      },
    },
    {
      id: 'area', depth: 'intermediate', make: (d) => {
        const a = d.num(0.4, 0.6, 2), b = a + d.num(0.1, 0.2, 2), c = b + d.num(0.02, 0.14, 2);
        return {
          kind: 'number', dp: 2, tol: 0.006, unit: 'QALYs', stem: 'The quality of life (utility) of a patient in the year after an operation, with straight lines between the visits:', table: { columns: ['Month', 'Utility'], rows: [['0', fixed(a, 2)], ['6', fixed(b, 2)], ['12', fixed(c, 2)]] }, ask: 'How many QALYs did this year bring?', answer: qalys([0, 6, 12], [a, b, c]), given: { a, b, c },
          slips: [{ value: (a + b + c) / 3, say: 'Take the area under the line: half a year with the mean of the first two, and half a year with the mean of the last two.' }, { value: c, say: 'Only the last value? The months before count as well.' }],
          solution: [`First half: (${fixed(a, 2)} + ${fixed(b, 2)}) ÷ 2 × 0.5 = ${fixed((a + b) / 4, 3)}.`, `Second half: (${fixed(b, 2)} + ${fixed(c, 2)}) ÷ 2 × 0.5 = ${fixed((b + c) / 4, 3)}.`, `Together ${fixed(qalys([0, 6, 12], [a, b, c]), 2)}.`],
        };
      },
    },
    {
      id: 'versus-what', depth: 'intermediate', make: (d) => {
        const O = ['With what is done now', 'With the dearest treatment there is', 'With no treatment, whatever is done now', 'With itself, at another price'];
        const w = d.pick(['a new drug for epilepsy', 'a rapid test for dengue', 'a new inhaler for asthma']);
        return { kind: 'choice', stem: `A maker shows that ${w} is cost-effective.`, ask: 'With what should it have been compared first of all?', options: O, answer: O[0], solution: ['The reader of a report should look here first. Compared with something poor or dear, nearly everything looks good value.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'chain', depth: 'advanced', make: (d) => {
        const e1 = d.int(2, 4), e2 = e1 + d.int(2, 4), i1 = d.step(20000, 50000, 5000), i2 = i1 + d.step(40000, 120000, 10000), c0 = d.step(100000, 300000, 50000), c1 = c0 + e1 * i1, c2 = c1 + (e2 - e1) * i2;
        return {
          kind: 'number', dp: 0, unit: '₹', stem: 'Three ways to treat 100 patients, compared with each other (QALYs gained over "no programme"):', table: { columns: ['Option', 'Cost', 'QALYs'], rows: [['Basic', R(c0), '0'], ['Standard', R(c1), String(e1)], ['Full', R(c2), String(e2)]] }, ask: 'What is the ICER that decides about the full package, in rupees per QALY?', answer: i2, given: { c1, c2, e1, e2 },
          slips: [{ value: (c2 - c0) / e2, say: 'That compares it with the basic option and hides how dear the last step is. Compare it with the next best one.' }, { value: c2 / e2, say: 'That is an average cost. An ICER needs two differences.' }],
          solution: [`Against the standard package: (${R(c2)} − ${R(c1)}) ÷ (${e2} − ${e1}) = ${R(i2)}.`, `Against the basic one it would seem to be ${R((c2 - c0) / e2)} only.`],
        };
      },
    },
    {
      id: 'extended', depth: 'advanced', make: (d) => {
        const e1 = 2, e2 = 4, e3 = 8, hi = d.pick([90000, 100000, 120000]), lo = d.pick([30000, 40000, 50000]), c0 = 100000, c1 = c0, c2 = c1 + (e2 - e1) * hi, c3 = c2 + (e3 - e2) * lo;
        const f = frontier([{ i: 0, name: 'A', cost: c1, effect: e1 }, { i: 1, name: 'B', cost: c2, effect: e2 }, { i: 2, name: 'C', cost: c3, effect: e3 }]);
        const mix = f.hull[1].icer, O = ['B: a mix of A and C gives more for the same money', 'A: it has the smallest effect', 'C: it costs the most', 'None: each one does more than the one before'];
        return { kind: 'choice', stem: 'Three options, with their costs and QALYs:', table: { columns: ['Option', 'Cost', 'QALYs', 'ICER'], rows: [['A', R(c1), String(e1), ''], ['B', R(c2), String(e2), R(hi)], ['C', R(c3), String(e3), R(lo)]] }, ask: 'Which one drops out by extended dominance?', options: O, answer: O[0], solution: [`The ICER falls from B to C. So B is never the best buy: whoever pays ${R(hi)} for a QALY should go on to C. Leave B out, and compare C with A: ${R(mix)} per QALY.`] };
      },
    },
    {
      id: 'budget', depth: 'advanced', make: (d) => {
        const people = d.step(200000, 900000, 50000), prev = d.pick([2, 4, 5, 8]), take = d.step(30, 70, 10), c = d.step(300, 1500, 100), total = people * (prev / 1000) * (take / 100) * c;
        return {
          kind: 'number', dp: 1, rel: 0.01, unit: 'lakh rupees', stem: `A new drug costs ${R(c)} more per patient and year than the old one. In a district of ${count(people)} people ${prev} of 1,000 have the disease, and ${take}% of them will be given the new drug.`, ask: 'By how much does the budget rise in the first year, in lakh rupees (1 lakh = 1,00,000)?', answer: total / 1e5, given: { people, prev, take, c },
          slips: [{ value: (people * (prev / 1000) * c) / 1e5, say: `Only ${take}% of the patients will get it.` }, { value: total, say: 'In lakh, please: divide by 1,00,000.' }],
          solution: [`Patients: ${count(people)} × ${prev} ÷ 1,000 = ${count(people * (prev / 1000))}; ${take}% of them are ${count(people * (prev / 1000) * (take / 100))}.`, `× ${R(c)} = ${R(total)} = ${lakh(total / 1e5)}.`, 'A treatment can be cost-effective and still be more than the district can pay. This is why both are reported.'],
        };
      },
    },
    {
      id: 'negative', depth: 'advanced', make: (d) => {
        const v = d.step(20000, 80000, 5000);
        const O = ['Nothing can be told from the ratio alone: show the extra cost and the extra effect', 'The new treatment saves money and gains health', 'The new treatment costs more and does harm', 'There is a mistake, as an ICER cannot be negative'];
        return { kind: 'choice', stem: `A paper reports only this: "ICER: −${R(v)} per QALY."`, ask: 'What does it mean?', options: O, answer: O[0], solution: ['Cheaper and better gives a negative ratio. So does dearer and worse. Report the two differences, or the net benefit, which has no such riddle (Stinnett and Mullahy, 1998).'] };
      },
    },
    {
      id: 'curve', depth: 'advanced', make: (d) => {
        const p = d.int(62, 88), t = d.pick([150000, 200000, 250000]);
        const O = [`At ${R(t)} per QALY, the new treatment is the better buy with a probability of ${p}%`, `${p}% of the patients gain from the new treatment`, `The new treatment is ${p}% cheaper`, `The ICER has a p-value of ${fixed(1 - p / 100, 2)}`];
        return { kind: 'choice', stem: `An acceptability curve stands at ${p}% above a threshold of ${R(t)} per QALY.`, ask: 'What does this mean?', options: O, answer: O[0], solution: ['The curve shows how sure we are, for each value of a QALY. It does not say how much is gained or lost when we are wrong (Fenwick and Byford, 2005).'] };
      },
    },
    {
      id: 'skewed', depth: 'advanced', make: (d) => {
        const n = d.pick([60, 80, 120]), m = d.step(6000, 9000, 500), me = d.step(2000, 3500, 500);
        const O = ['The mean: times the number of patients it gives the bill', 'The median: it is not pulled up by a few dear patients', 'The mode: it is the most common cost', 'The geometric mean: costs are skewed'];
        return { kind: 'choice', stem: `The costs of ${n} patients are skewed: most are low, and a few are very high. The mean is ${R(m)} and the median ${R(me)}.`, ask: 'Which one does the health system need?', options: O, answer: O[0], solution: [`${n} × ${R(m)} = ${R(n * m)}, which is what has to be paid. ${n} × ${R(me)} would leave a hole in the budget. For the confidence interval use a bootstrap.`] };
      },
    },
    {
      id: 'baseline-utility', depth: 'advanced', make: (d) => {
        const a = d.num(0.5, 0.6, 2), g = d.pick([0.03, 0.04, 0.05]);
        const O = ['Adjust for the utility at the start, for example by regression', 'Nothing: it was a randomised trial', 'Leave out the patients with low utility', 'Use the last utility instead of QALYs'];
        return { kind: 'choice', stem: `In a trial the mean utility at the start is ${fixed(a + g, 2)} in the new group and ${fixed(a, 2)} in the old one. QALYs are the area under the utilities over one year.`, ask: 'What should be done?', options: O, answer: O[0], solution: [`The start is part of the area. Even without any effect the new group would gain about ${fixed(g, 2)} QALYs more, if the gap stayed (Manca and colleagues, 2005).`] };
      },
    },
    {
      id: 'stream', depth: 'advanced', make: (d) => {
        const x = d.step(20000, 80000, 10000), n = 3;
        return {
          kind: 'number', dp: 0, rel: 0.003, unit: '₹', stem: `A programme costs ${R(x)} in each of ${n} years. Costs after the first year are discounted at 3% a year.`, ask: 'What is its total cost in present value?', answer: presentValue([x, x, x], 0.03), given: { x },
          slips: [{ value: 3 * x, say: 'Years two and three weigh a little less.' }, { value: x * annuity(0.03, 3), say: 'Here the first year is not discounted.' }],
          solution: [`${R(x)} + ${R(x)} ÷ 1.03 + ${R(x)} ÷ 1.03² = ${R(presentValue([x, x, x], 0.03))}.`],
        };
      },
    },
  ],
};

export default ECONOMICS;
