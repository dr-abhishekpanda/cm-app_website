/* Practice bank: survival analysis. The studies are invented; every calculated answer is checked against SciPy (tests/ref/practice.json). */
import { fixed, count } from '../../engine/format.js';

const pct = (x, dp = 0) => `${fixed(100 * x, dp)}%`;

export const SURVIVAL = {
  id: 'survival', stage: 'analyse', version: 1, title: 'Survival Analysis',
  lede: 'Censoring, the Kaplan-Meier curve, the log-rank test and hazard ratios, up to competing risks.',
  items: [
    /* ------------------------------------------------------------ basic */
    {
      id: 'censored', depth: 'basic', make: (d) => {
        const yes = d.pick([`Moved away in month ${d.int(5, 11)}, well until then`, 'Still well on the day the study closed, after 24 months', `Last seen well in month ${d.int(8, 15)}, and then never again`]);
        const no = [`Had a relapse in month ${d.int(2, 4)}`, 'Had a relapse on the last day of the study', 'Had a relapse in the first week'];
        return { kind: 'choice', stem: 'Patients who were cured of tuberculosis are followed for up to 24 months, to see who has a relapse.', ask: 'Which patient is censored?', options: [yes, ...no], answer: yes, solution: ['Censored means that the event had not happened by the last day on which the patient was seen. The patient counts as at risk up to that day, and says nothing about the time after.'] };
      },
    },
    {
      id: 'record', depth: 'basic', make: (d) => {
        const m = d.int(5, 14);
        const O = [`Time ${m}, no event yet`, `Time ${m}, event`, 'Time 24, no event, because the study lasted 24 months', 'The patient is left out of the analysis'];
        return { kind: 'choice', stem: `In a study of 24 months on relapse a patient moves away in month ${m}. He was well until then.`, ask: 'How is he entered?', options: O, answer: O[0], solution: [`He was watched for ${m} months, and nothing happened. Leaving him out would throw away ${m} months without a relapse; counting him to month 24 would invent the rest.`] };
      },
    },
    {
      id: 'product', depth: 'basic', make: (d) => {
        const n1 = d.int(18, 30), d1 = d.int(1, 3), n2 = n1 - d1 - d.int(2, 5), d2 = d.int(1, 3), s = (1 - d1 / n1) * (1 - d2 / n2);
        return {
          kind: 'number', dp: 1, unit: '%', tol: 0.15, stem: `In month 3, ${n1} patients are at risk and ${d1} ${d1 === 1 ? 'has' : 'have'} a relapse. In month 7, ${n2} are at risk and ${d2} ${d2 === 1 ? 'has' : 'have'} one. There are no other relapses until month 8.`, ask: 'What share is free of relapse after month 7, by Kaplan and Meier?', answer: 100 * s, given: { n: [n1, n2], d: [d1, d2] },
          slips: [{ value: 100 * (1 - (d1 + d2) / n1), say: 'Some patients were censored between the two months, so fewer are at risk at the second. Multiply the two steps.' }, { value: 100 * (1 - d2 / n2), say: 'That is the second step alone. Multiply it by the first.' }],
          solution: [`(1 − ${d1}/${n1}) × (1 − ${d2}/${n2}) = ${fixed(1 - d1 / n1, 3)} × ${fixed(1 - d2 / n2, 3)} = ${pct(s, 1)}.`],
        };
      },
    },
    {
      id: 'at-risk', depth: 'basic', make: (d) => {
        const n = d.step(30, 60, 5), e = d.int(3, 8), c = d.int(3, 9);
        return {
          kind: 'number', exact: true, dp: 0, unit: 'patients', stem: `${n} patients enter a study. By the end of month 6, ${e} have died and ${c} have been lost to follow-up.`, ask: 'How many are at risk at the start of month 7?', answer: n - e - c, given: { n, e, c },
          slips: [{ value: n - e, say: 'Those who were lost are no longer watched either.' }, { value: n - c, say: 'Those who died are no longer at risk.' }],
          solution: [`${n} − ${e} − ${c} = ${n - e - c}. A good figure prints these numbers under the curve.`],
        };
      },
    },
    {
      id: 'median', depth: 'basic', make: (d) => {
        const t = [d.int(1, 2), d.int(4, 5), d.int(7, 8), d.int(11, 13), d.int(16, 18), d.int(21, 23)], s = [];
        let v = 100; for (let i = 0; i < 6; i++) { v -= d.int(8, 17); s.push(v); }
        const k = s.findIndex((x) => x <= 50), i = k < 0 ? 5 : k; if (s[i] > 50) s[i] = 48;
        return {
          kind: 'number', exact: true, dp: 0, unit: 'months', stem: 'The Kaplan-Meier curve falls in these months:', table: { columns: ['Month', 'Alive after it (%)'], rows: t.map((x, j) => [String(x), String(s[j])]) }, ask: 'What is the median survival time?', answer: t[i], given: { t, s },
          slips: i ? [{ value: t[i - 1], say: `After that month ${s[i - 1]}% are still alive, more than half.` }] : [],
          solution: [`The first month after which no more than half are alive: month ${t[i]} (${s[i]}%). If the curve never falls to 50%, there is no median to report.`],
        };
      },
    },
    {
      id: 'five-year', depth: 'basic', make: (d) => {
        const p = d.int(48, 78);
        const O = [`Of 100 patients about ${p} are alive five years after the diagnosis`, `Patients live for ${p}% of five years on average`, `${p}% of the patients are cured`, `A patient dies within five years with a risk of ${p}%`];
        return { kind: 'choice', stem: `The five-year survival after breast cancer is ${p}% in a hospital registry.`, ask: 'What does this mean?', options: O, answer: O[0], solution: ['It says nothing about cure, and nothing about what happens after five years. It is counted from the diagnosis, so finding the disease earlier raises it even if nobody lives longer.'] };
      },
    },
    {
      id: 'ticks', depth: 'basic', make: (d) => {
        const down = d.yes(), O = ['At least one patient had the event', 'A patient was censored', 'The study was interrupted', 'A new patient joined the study'];
        return { kind: 'choice', keep: true, stem: `On a Kaplan-Meier curve you see ${down ? 'a step downwards' : 'a short vertical tick on a flat part of the line'} in month 9.`, ask: 'What happened then?', options: O, answer: O[down ? 0 : 1], solution: [down ? 'The curve falls only when an event happens. The step is larger when few patients are left at risk.' : 'A tick marks someone who was last seen at that time without the event. The curve does not fall for it, but the next step will be larger.'] };
      },
    },
    {
      id: 'unequal', depth: 'basic', make: (d) => {
        const a = d.pick([2, 3, 4]), b = d.pick([36, 40, 48]);
        const O = ['Patients were watched for very different times', 'The chi-square test needs more than two groups', 'The groups are too large', 'Relapses cannot be counted'];
        return { kind: 'choice', stem: `Patients join a study over three years and are followed for between ${a} and ${b} months. The share with a relapse is compared between two drugs by a chi-square test.`, ask: 'What is wrong with this comparison?', options: O, answer: O[0], solution: [`Someone watched for ${a} months without a relapse is counted like someone who stayed well for ${b}. Use the time to the event: Kaplan-Meier curves and the log-rank test.`] };
      },
    },
    {
      id: 'log-rank', depth: 'basic', make: (d) => {
        const x = d.pick(['the time to death', 'the time to a relapse', 'the time until a stent is blocked']);
        const O = ['The log-rank test', 'A t-test of the times', 'A chi-square test of the final numbers', 'A test of the correlation'];
        return { kind: 'choice', stem: `Two treatments are compared for ${x}. Many patients are censored.`, ask: 'Which test compares the two curves?', options: O, answer: O[0], solution: ['At every event it compares the numbers seen with the numbers expected if the groups were alike. A t-test of the times would treat a censored time as if the event had happened then.'] };
      },
    },
    {
      id: 'tail', depth: 'basic', make: (d) => {
        const p = d.pick([35, 40, 45]);
        const O = ['Very little: the last steps rest on one or two patients', `The treatment stops working after ${d.pick([50, 54, 58])} months`, 'All patients die in the end', 'The curve was drawn wrongly'];
        return { kind: 'choice', stem: `At its far end a survival curve drops from ${p}% to 0% in one step. The line below it says: number at risk 1.`, ask: 'What should the reader take from this drop?', options: O, answer: O[0], solution: ['When one patient is left and dies, the curve falls to zero. Read a curve only as far as a fair number is still at risk, and look for the numbers under it (Pocock and colleagues, 2002).'] };
      },
    },
    /* ----------------------------------------------------- intermediate */
    {
      id: 'hr', depth: 'intermediate', make: (d) => {
        const [h, lo, hi] = d.pick([[0.65, 0.48, 0.88], [0.7, 0.55, 0.89], [0.58, 0.41, 0.82]]), p = fixed(100 * (1 - h), 0);
        const O = [`At any time, deaths occur at a rate ${p}% lower with the drug`, `Patients on the drug live ${p}% longer`, `The drug prevents ${p}% of deaths for good`, `${fixed(100 * h, 0)}% of the patients on the drug die`];
        return { kind: 'choice', stem: `A trial reports a hazard ratio for death of ${h} (95% CI ${lo} to ${hi}), drug against placebo.`, ask: 'What does it mean?', options: O, answer: O[0], solution: ['The hazard is the rate among those still alive. The ratio compares two rates, and does not tell how long people live. Give the survival at a fixed time, or the medians, beside it.'] };
      },
    },
    {
      id: 'expected', depth: 'intermediate', make: (d) => {
        const a = d.int(14, 40), b = d.int(14, 40), k = d.int(1, 4), e = (k * a) / (a + b);
        return {
          kind: 'number', dp: 2, stem: `In week 5 of a trial ${a} patients on the new drug and ${b} on the old one are at risk. In that week ${k} of them ${k === 1 ? 'dies' : 'die'}.`, ask: 'How many deaths would the log-rank test expect on the new drug in this week, if the drugs were equal?', answer: e, given: { a, b, k },
          slips: [{ value: k / 2, say: 'The groups are not of the same size. Share the deaths out by the numbers at risk.' }],
          solution: [`${k} × ${a} ÷ ${a + b} = ${fixed(e, 2)}. The test adds these up over all weeks with a death, and compares the sum with the deaths that were seen.`],
        };
      },
    },
    {
      id: 'ratio', depth: 'intermediate', make: (d) => {
        const T = d.int(50, 90), ea = d.num(0.48, 0.56, 3) * T, oa = Math.round(ea * d.num(0.62, 0.86, 2)), ob = T - oa, eb = T - ea;
        const A = Number(fixed(ea, 1)), B = Number(fixed(eb, 1)), out = (oa / A) / (ob / B);
        return {
          kind: 'number', dp: 2, stem: 'A log-rank table shows:', table: { columns: ['Drug', 'Deaths seen', 'Deaths expected'], rows: [['New', String(oa), fixed(A, 1)], ['Old', String(ob), fixed(B, 1)]] }, ask: 'What is the hazard ratio, new against old, estimated from this table?', answer: out, given: { oa, ea: A, ob, eb: B },
          slips: [{ value: oa / ob, say: 'Divide each number by what was expected first.' }, { value: oa / A, say: 'That is the new drug alone. Divide it by the same ratio for the old one.' }],
          solution: [`(${oa} ÷ ${fixed(A, 1)}) ÷ (${ob} ÷ ${fixed(B, 1)}) = ${fixed(oa / A, 2)} ÷ ${fixed(ob / B, 2)} = ${fixed(out, 2)}. A Cox model gives nearly the same, with an interval.`],
        };
      },
    },
    {
      id: 'years', depth: 'intermediate', make: (d) => {
        const b = d.num(0.02, 0.06, 3), k = d.pick([5, 10]);
        return {
          kind: 'number', dp: 2, stem: `In a Cox model of death the coefficient of age is ${fixed(b, 3)} per year.`, ask: `What is the hazard ratio for a difference of ${k} years?`, answer: Math.exp(b * k), given: { b, k },
          slips: [{ value: Math.exp(b), say: 'That is for one year.' }, { value: k * Math.exp(b), say: 'Multiply the coefficient by the years before you take the exponential.' }],
          solution: [`exp(${k} × ${fixed(b, 3)}) = ${fixed(Math.exp(b * k), 2)}.`],
        };
      },
    },
    {
      id: 'from-hr', depth: 'intermediate', make: (d) => {
        const s = d.pick([0.4, 0.5, 0.6, 0.7, 0.8]), h = d.pick([0.5, 0.6, 0.7, 0.75]), y = d.pick([2, 3, 5]);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.8, stem: `With placebo ${pct(s)} of the patients are alive after ${y} years. The hazard ratio of the drug is ${h}, and it is the same at all times.`, ask: `What share is alive after ${y} years with the drug?`, answer: 100 * s ** h, given: { s, h },
          slips: [{ value: 100 * s * h, say: 'The hazard ratio does not multiply the survival. It is its exponent: S to the power HR.' }, { value: 100 * (1 - (1 - s) * h), say: 'That treats the hazard ratio as a relative risk. The two agree only when few people die.' }],
          solution: [`${s} to the power ${h} = ${pct(s ** h)}: a gain of ${fixed(100 * (s ** h - s), 0)} in 100 patients.`],
        };
      },
    },
    {
      id: 'constant', depth: 'intermediate', make: (d) => {
        const r = d.pick([4, 6, 8, 10, 12, 15]), y = d.pick([3, 5, 8]);
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.8, stem: `The death rate of a group of patients stays at ${r} per 100 person-years.`, ask: `What share is alive after ${y} years?`, answer: 100 * Math.exp(-r * y / 100), given: { r, y },
          slips: [{ value: 100 - r * y, say: 'Fewer people are left each year, so fewer die. Use exp(−rate × time).' }, { value: 100 * (1 - Math.exp(-r * y / 100)), say: 'That is the share that has died.' }],
          solution: [`exp(−${fixed(r / 100, 2)} × ${y}) = ${pct(Math.exp(-r * y / 100))}.`],
        };
      },
    },
    {
      id: 'crossing', depth: 'intermediate', make: (d) => {
        const m = d.pick([6, 8, 10]);
        const O = ['One hazard ratio cannot describe it: the effect changes with time', 'The two treatments are equal', 'The operation is harmful, because more patients die early', 'The study has too few patients'];
        return { kind: 'choice', stem: `After surgery more patients die in the first weeks than with tablets. From month ${m} on the curve of surgery lies above the other. The hazard ratio over the whole period is 0.98 (p = 0.88).`, ask: 'What should be concluded?', options: O, answer: O[0], solution: ['The curves cross, so the hazards are not proportional, and early harm and late gain cancel out in the average. Show the curves, and give the survival at times that matter.'] };
      },
    },
    {
      id: 'informative', depth: 'intermediate', make: (d) => {
        const w = d.pick(['go home to die and are not seen again', 'are taken to a private hospital and lost to the study', 'stop coming, because they are too weak to travel']);
        const O = ['Survival looks better than it is', 'Survival looks worse than it is', 'Nothing, since the method allows for censoring', 'The median can no longer be calculated'];
        return { kind: 'choice', stem: `In a hospital study the patients who get much worse often ${w}. They are entered as censored on the last day they were seen.`, ask: 'What does this do to the curve?', options: O, answer: O[0], solution: ['Kaplan and Meier assume that those who are censored fare like those who stay. Here they fare worse. Ask by telephone or at home, and report how many were lost and why.'] };
      },
    },
    {
      id: 'power', depth: 'intermediate', make: (d) => {
        const a = [d.step(1600, 2400, 200), d.int(30, 45)], b = [d.step(300, 500, 50), d.int(130, 180)];
        const A = `The one with ${count(a[0])} patients and ${a[1]} deaths`, B = `The one with ${b[0]} patients and ${b[1]} deaths`;
        return { kind: 'choice', stem: 'Two trials study the same drug and the same outcome, death.', ask: 'Which can detect a smaller hazard ratio?', options: [A, B, 'Both alike', 'It cannot be said without the length of follow-up'], answer: B, solution: ['Power comes from the events. Patients who stay well add little. When events are rare, follow people longer or choose people at higher risk.'] };
      },
    },
    {
      id: 'medians', depth: 'intermediate', make: (d) => {
        const m = d.pick([8, 10, 12, 14, 18]), h = d.pick([0.5, 0.6, 0.75, 0.8]);
        return {
          kind: 'number', dp: 1, unit: 'months', stem: `The median survival with the old treatment is ${m} months. The hazard ratio of the new one is ${h}. Suppose that both hazards stay the same over time.`, ask: 'What median survival should be expected with the new treatment?', answer: m / h, given: { m, h },
          slips: [{ value: m * h, say: 'A lower hazard means a longer time. Divide by the ratio.' }, { value: m * (2 - h), say: 'The time does not grow by the same percentage by which the rate falls.' }],
          solution: [`${m} ÷ ${h} = ${fixed(m / h, 1)} months. With a constant hazard the median is ln 2 ÷ hazard.`],
        };
      },
    },
    {
      id: 'parallel', depth: 'intermediate', make: (d) => {
        const ok = d.yes();
        const O = ['The hazards are proportional, and one hazard ratio may stand', 'The hazards are not proportional, and one hazard ratio hides this', 'The groups have the same survival', 'Too many patients were censored'];
        return { kind: 'choice', keep: true, stem: `The two curves of ln(−ln S) against the logarithm of time ${ok ? 'run side by side at the same distance' : 'start far apart, meet, and part again the other way round'}.`, ask: 'What does this plot show?', options: O, answer: O[ok ? 0 : 1], solution: [ok ? 'The distance between the two curves is the logarithm of the hazard ratio. If it stays the same, so does the ratio.' : 'The distance between the two curves is the logarithm of the hazard ratio. Here it changes its sign.'] };
      },
    },
    /* --------------------------------------------------------- advanced */
    {
      id: 'competing', depth: 'advanced', make: (d) => {
        const a = d.int(34, 44), b = a - d.int(8, 14);
        const O = ['The method treats the dead as people who could still have the event', 'Older patients often refuse an operation', 'The log-rank test was not used', 'The sample was too small for the method'];
        return { kind: 'choice', stem: `Among patients over 75, 1 minus Kaplan-Meier gives a ten-year risk of hip replacement of ${a}%. In fact ${b}% had one within ten years. Many died before.`, ask: 'Why is the first figure too high?', options: O, answer: O[0], solution: ['Death is a competing risk: it makes the event impossible. Censoring the dead supposes that they would go on to have replacements like the living. Use the cumulative incidence function (Austin and colleagues, 2016).'] };
      },
    },
    {
      id: 'incidence', depth: 'advanced', make: (d) => {
        const r = d.pick([4, 5, 6, 8]), m = d.pick([6, 8, 10, 12]), t = d.pick([5, 10]), s = (r + m) / 100, out = 100 * (r / (r + m)) * (1 - Math.exp(-s * t));
        return {
          kind: 'number', dp: 0, unit: '%', tol: 0.8, stem: `Relapses occur at ${r} per 100 person-years and deaths without a relapse at ${m} per 100 person-years. Both rates stay the same.`, ask: `What share has a relapse within ${t} years, r ÷ (r + m) × (1 − exp(−(r + m)t))?`, answer: out, given: { r, m, t },
          slips: [{ value: 100 * (1 - Math.exp((-r * t) / 100)), say: 'That is 1 minus Kaplan-Meier with the dead censored. It treats them as if they could still have a relapse.' }, { value: 100 * (1 - Math.exp(-s * t)), say: 'That is the share with either of the two.' }],
          solution: [`${r} ÷ ${r + m} × (1 − exp(−${fixed(s, 2)} × ${t})) = ${fixed(r / (r + m), 3)} × ${fixed(1 - Math.exp(-s * t), 3)} = ${fixed(out, 0)}%.`, `1 minus Kaplan-Meier would give ${pct(1 - Math.exp((-r * t) / 100))}.`],
        };
      },
    },
    {
      id: 'events-needed', depth: 'advanced', make: (d) => {
        const h = d.pick([0.5, 0.6, 0.65, 0.7, 0.75, 0.8]), z = 1.96 + 0.84, out = Math.ceil((4 * z * z) / Math.log(h) ** 2 - 1e-9);
        return {
          kind: 'number', exact: false, dp: 0, unit: 'events', rel: 0.012, stem: `A trial with two equal groups is to detect a hazard ratio of ${h} with 80% power, at 5% two-sided. Schoenfeld: events = 4(1.96 + 0.84)² ÷ (ln HR)².`, ask: 'How many events are needed?', answer: out, given: { h },
          slips: [{ value: (z * z) / Math.log(h) ** 2, say: 'The 4 is missing. It stands for two equal groups.' }, { value: (4 * z * z) / (1 - h) ** 2, say: 'Use the logarithm of the ratio, not 1 − HR.' }],
          solution: [`4 × 7.84 ÷ ${fixed(Math.log(h) ** 2, 4)} = ${out} events. If a third of the patients have the event during the study, that takes ${count(3 * out)} patients.`],
        };
      },
    },
    {
      id: 'responders', depth: 'advanced', make: (d) => {
        const O = ['Responders had to live long enough to respond', 'Responders were randomised to a better drug', 'Non-responders were followed for longer', 'The response was measured too precisely'];
        const a = d.int(19, 26), b = d.int(8, 13);
        return { kind: 'choice', stem: `In a cancer trial, patients whose tumour shrank at some time lived for ${a} months, and the others for ${b}. The authors conclude that shrinking the tumour lengthens life.`, ask: 'What is wrong with this comparison?', options: O, answer: O[0], solution: ['A patient who dies in the first month can never become a responder. This is immortal (guarantee) time. Start counting at a fixed landmark, such as month 3, by the response up to then, or use a time-dependent variable.'] };
      },
    },
    {
      id: 'late', depth: 'advanced', make: (d) => {
        const p = d.pick(['0.002', '0.004', '0.008']);
        const O = ['Give the effect for each period, or the difference in restricted mean survival time', 'Report the hazard ratio of 0.80 as it stands', 'Remove the first six months from the data', 'Conclude that the treatment does not work'];
        return { kind: 'choice', stem: `The curves of a trial lie on each other for six months and then part. The hazard ratio is 0.80, and the test of proportional hazards gives p = ${p}.`, ask: 'How should the result be reported?', options: O, answer: O[0], solution: ['0.80 is an average of no effect and a strong one, and depends on how long the trial ran. The restricted mean is the average time without the event up to a chosen date, and needs no proportional hazards (Royston and Parmar, 2013).'] };
      },
    },
    {
      id: 'restricted-mean', depth: 'advanced', make: (d) => {
        const T = 12, t1 = d.int(2, 5), t2 = d.int(7, 10), s1 = d.pick([0.9, 0.85, 0.8]), s2 = d.pick([0.7, 0.65, 0.6, 0.5]), out = t1 + (t2 - t1) * s1 + (T - t2) * s2;
        return {
          kind: 'number', dp: 1, unit: 'months', stem: `All patients are alive until month ${t1}. Then ${pct(s1)} are, until month ${t2}, and from there ${pct(s2)} up to month ${T}.`, ask: `What is the restricted mean survival time up to month ${T}?`, answer: out, given: { t1, t2, s1, s2, T },
          slips: [{ value: T * s2, say: 'That counts only those alive at the end. Add up the area under the whole curve.' }, { value: (T * (1 + s1 + s2)) / 3, say: 'The three parts do not last equally long. Weight each by its length.' }],
          solution: [`Area under the curve: ${t1} × 1 + ${t2 - t1} × ${s1} + ${T - t2} × ${s2} = ${fixed(out, 1)} months lived on average in the first ${T}.`],
        };
      },
    },
    {
      id: 'late-entry', depth: 'advanced', make: (d) => {
        const y = d.pick([2020, 2021, 2022]);
        const O = [`Those who died before ${y} are missing: count each patient only from the day of entry`, 'Patients who have had dialysis for long are older', 'Nothing: the first dialysis is the right start for everyone', `Patients who start dialysis after ${y} should be left out`];
        return { kind: 'choice', stem: `A registry of dialysis patients opens in ${y} and enrols everyone who is then on dialysis, some of them for many years. Survival is counted from the first dialysis.`, ask: 'What goes wrong?', options: O, answer: O[0], solution: ['Someone enrolled after five years on dialysis has already survived them. Counted from the first dialysis, such patients add five years without a single death. This is left truncation; the software takes a time of entry for each patient.'] };
      },
    },
    {
      id: 'between', depth: 'advanced', make: (d) => {
        const m = d.pick([3, 6, 12]);
        const O = ['Interval-censored: it happened between two visits', 'Right-censored: it has not happened yet', 'Left-truncated: the patient came late', 'Exact: the date of the test is the date of the infection'];
        return { kind: 'choice', keep: true, stem: `People at risk are tested for HIV every ${m} months. One is negative at one visit and positive at the next.`, ask: 'What is known about the time of the infection?', options: O, answer: O[0], solution: [`It lies between the two tests. With ${m === 12 ? 'visits a year apart' : 'frequent visits'} the date of the test ${m === 12 ? 'comes much too late on average, so use a method for interval-censored times' : 'or the middle of the interval is often good enough; say which was used'}.`] };
      },
    },
    {
      id: 'which-model', depth: 'advanced', make: (d) => {
        const cause = d.yes();
        const O = ['A model of the cause-specific hazard', 'A model of the cumulative incidence (Fine and Gray)', 'A linear regression of the times', 'A logistic regression of relapse, yes or no'];
        return { kind: 'choice', keep: true, stem: cause ? 'Patients may have a relapse or die of something else first. The question: does smoking act on the relapse itself?' : 'Patients may have a relapse or die of something else first. A doctor wants to tell a patient the chance of a relapse within five years.', ask: 'Which model fits the question?', options: O, answer: O[cause ? 0 : 1], solution: [cause ? 'For causes, look at the rate among those who can still have the event: the cause-specific hazard (Austin and colleagues, 2016).' : 'For a prognosis the deaths count, because they lower the chance of a relapse. The cumulative incidence takes them in (Austin and colleagues, 2016).'] };
      },
    },
    {
      id: 'depletion', depth: 'advanced', make: (d) => {
        const O = ['Those most at risk died early on the drug, so the survivors no longer compare like with like', 'The drug protects patients after the second year', 'Randomisation failed', 'Follow-up was too long to be trusted'];
        const a = d.pick(['1.8', '2.0', '2.2']);
        return { kind: 'choice', stem: `In a randomised trial the hazard ratio of a drug is ${a} in the first year, 1.1 in the second and 0.8 later. Overall, more patients died with the drug at every time point.`, ask: 'What explains the 0.8?', options: O, answer: O[0], solution: ['A hazard counts only those still alive, and after a year the two groups have been selected in different ways (Hernán, 2010). Compare the survival curves, which keep everybody from the start.'] };
      },
    },
  ],
};

export default SURVIVAL;
