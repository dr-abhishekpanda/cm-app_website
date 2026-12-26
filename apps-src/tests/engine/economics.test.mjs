/* Health economics: costs against exact fractions, the frontier against the range of thresholds at which each option is best,
 * trials against scipy's Welch test on each person's net benefit, DALYs and QALYs against numerical integration
 * (tools/refgen/economics_ref.py), and the words. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../../engine/economics.js';
import { xlsxBytes } from '../../engine/xlsx.js';
import { calculated, canCalculate, loadRef } from './helpers.mjs';

const ref = loadRef('economics.json');
const near = (a, b, tol, what = '') => assert.ok(a === b || Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${what}: ${a} is not ${b}`);
const NBSP = '\u00a0';

test('capital is spread as a loan is paid back', () => {
  for (const [price, rate, n, pay] of ref.annual) { const [a, b] = rate.split('/').map(Number); near(price / E.annuity(a / b, n), pay, 1e-10, `${price} at ${rate} over ${n}`); }
  assert.equal(E.annuity(0, 8), 8);
  near(E.presentValue([100, 100, 100], 0.03), 100 + 100 / 1.03 + 100 / 1.03 ** 2, 1e-14);
});

test('the cost of a service equals exact fractions', () => {
  for (const [i, x] of ref.costs.entries()) {
    const c = E.readCosts(x.in), t = E.costTotals(c);
    near(t.total, x.total, 1e-12, `total ${i}`); near(t.unit, x.unit, 1e-12, `unit ${i}`);
    for (const k of t.kinds) near(k.cost, x.kinds[k.id], 1e-12, `${k.id} ${i}`);
    near(E.costTotals(c, { volume: 0.75 }).unit, x.fewer, 1e-12, `fewer people ${i}`);
    assert.ok(E.costWhatIf(c, t).every((w, j, all) => ((/^Discount/.test(w.what) && c.rate > 0.05) || (w.lo <= t.unit + 1e-9 && w.hi >= t.unit - 1e-9)) && (!j || all[j - 1].hi - all[j - 1].lo >= w.hi - w.lo - 1e-12)));
  }
});

test('what is missing in a list of costs is named, and never counted as a number', () => {
  const c = E.readCosts({ lines: [{ kind: 'staff', name: 'Nurse', qty: '12', price: '40,000', share: '25' }, { kind: 'capital', name: 'Van', qty: '1', price: '\u20b9 8,00,000', life: '' }, { kind: 'nonsense', name: '', qty: 'x', price: '5' }], served: '0' });
  const t = E.costTotals(c);
  assert.deepEqual(t.lines.map((l) => [l.kind, l.known, l.cost]), [['staff', true, 120000], ['capital', false, 0], ['supply', false, 0]]);
  assert.ok(Number.isNaN(t.unit)); assert.deepEqual(E.costWhatIf(c, t), []);
  const says = E.costChecks(c, t).map((x) => x.text).join(' ');
  assert.match(says, /missing: Van and line 3\./); assert.match(says, /Overheads are missing/); assert.match(says, /year of the prices/); assert.match(says, /number served/); assert.doesNotMatch(says, /Staff time is missing/);
  assert.equal(E.costChecks(E.readCosts({}), E.costTotals(E.readCosts({}))).length, 0);
  assert.equal(E.costText(E.readCosts({}), E.costTotals(E.readCosts({}))), ''); assert.equal(E.costMethod(E.readCosts({})), '');
  // The first drafts have a name and a kind for every line, and no prices.
  for (const [id] of E.COST_STARTS) { const d = E.draftCosts(id); assert.ok(d.length >= 9 && d.every((l) => l.name && l.price === '' && E.COST_KINDS.some(([k]) => k === l.kind)), id); assert.equal(new Set(d.map((l) => l.kind)).size, 5); }
  assert.deepEqual(E.draftCosts('constructor'), E.draftCosts('clinic'));
});

const CAMP = { service: 'Screening camps', unit: 'children screened', year: '2026-27', served: '1,200', lines: [{ kind: 'staff', name: 'ANM', qty: '3', price: '30000', share: '50' }, { kind: 'supply', name: 'Kits', qty: '1200', price: '85.50', share: '' }, { kind: 'capital', name: 'Analyser', qty: '1', price: '15,00,000', share: '10', life: '8' }, { kind: 'overhead', name: 'Vehicle', qty: '12', price: '2000', share: '20' }, { kind: 'patient', name: 'Fares', qty: '1200', price: '40' }] };
test('the words for the cost of a service', () => {
  const c = E.readCosts(CAMP), t = E.costTotals(c);
  assert.equal(E.costText(c, t).replaceAll(NBSP, ' '), 'Screening camps cost \u20b9 1,73,768 in the year, or \u20b9 144.81 per child screened (1,200 in all). Drugs, kits and supplies made up 59.0% of the total. In the one-way sensitivity analysis, the cost per child screened changed most with the cost of drugs, kits and supplies: from \u20b9 123.43 to \u20b9 166.18.');
  assert.match(E.costMethod(c), /^We estimated the cost of screening camps for one year at prices of 2026-27, from the perspective of the health system, with bottom-up costing/); assert.match(E.costMethod(c), /discount rate of 3%\. Staff, space and equipment shared/);
  assert.equal(E.costChecks(c, t)[0].ok, true);
  const both = E.readCosts({ ...CAMP, view: 'both' }); near(E.costTotals(both).total - t.total, 48000, 1e-12); assert.match(E.costMethod(both), /and the patients \(an abridged societal perspective\)/);
});

test('the costing workbook has the engine\u2019s sums beside its formulas', () => {
  const c = E.readCosts(CAMP), t = E.costTotals(c), [lines, summary] = E.costSheets(c, t), at = (s, col, row) => s.rows[row][col];
  assert.equal(lines.rows[7].length, 7); assert.equal(at(lines, 6, 9).f, 'C10*D10*E10*IF(A10="Equipment and buildings",IF(N(F10)>0,IF($B$4>0,$B$4/(1-(1+$B$4)^(-F10)),1/F10),0),1)'); near(at(lines, 6, 9).v, 150000 / E.annuity(0.03, 8), 1e-12);
  assert.equal(lines.rows.length, 7 + 5 + 5); assert.ok(!lines.rows.some((r) => r[0]?.v === 'Paid by patients')); assert.equal(summary.rows.length, 4 + 4 + 2);
  assert.equal(at(summary, 1, 8).f, 'SUM(B5:B8)'); near(at(summary, 1, 8).v, t.total, 1e-12); near(at(summary, 1, 9).v, t.unit, 1e-12); assert.equal(at(summary, 0, 9).v, 'Cost per child screened');
  assert.ok(xlsxBytes([lines, summary], { title: 'Cost' }).length > 3000);
});

test('LibreOffice works out the same costs from the formulas (skipped without it)', (t) => {
  if (!canCalculate()) { t.skip('soffice or openpyxl is not installed'); return; }
  const some = ref.costs.slice(0, 15).map((x) => ({ x, c: E.readCosts(x.in) }));
  calculated(some.map(({ c }) => E.costSheets(c, E.costTotals(c))), 'Summary').forEach((rows, k) => { const total = rows.findIndex((r) => r[0] === 'Total'); near(rows[total][1], some[k].x.total, 1e-9, `total ${k}`); near(rows[total + 1][1], some[k].x.unit, 1e-9, `unit ${k}`); });
});

test('the frontier holds the options that are best at some threshold, with the ratios at which they become so', () => {
  let several = 0;
  for (const [i, s] of ref.frontier.entries()) {
    const o = E.readOptions({ fewer: s.fewer, wtp: String(s.wtp), options: s.options.map(([cost, effect], k) => ({ name: `O${k}`, cost: String(cost), effect })) }), f = E.frontier(o.options, o);
    assert.deepEqual(f.hull.map((x) => x.i), s.front, `set ${i}`); f.hull.forEach((x, k) => { if (k) near(x.icer, s.icer[k], 1e-9, `ratio ${i}.${k}`); }); several += f.hull.length > 2 ? 1 : 0;
    if (s.wtp > 0) { const b = E.bestAt(f, s.wtp); near(s.wtp * b.e - b.cost, s.best, 1e-9, `best ${i}`); }
    assert.equal(f.rows.filter((x) => ['first', 'next'].includes(x.status)).length, f.hull.length); assert.ok(f.rows.every((x) => x.status && (['first', 'next'].includes(x.status) || x.by.length)));
  }
  assert.ok(several > 60);
});

const pair = (unit, fewer, cost, effect, wtp = '') => { const o = E.readOptions({ unit, fewer, wtp, options: [{ name: 'Usual care', cost: '1200', effect: '0.42' }, { name: 'ASHA visits', cost, effect }] }); return E.optionText(E.frontier(o.options, o), o).replaceAll(NBSP, ' '); };
test('two options in words, in every quarter of the plane', () => {
  assert.equal(pair('DALYs', true, '1850', '0.40', '2,00,000'), 'With ASHA visits instead of usual care, each person costs \u20b9 650 more, with 0.02 fewer DALYs per person: \u20b9 32,500 per DALY averted. At a threshold of \u20b9 2,00,000 per DALY averted, ASHA visits is the best choice.');
  assert.equal(pair('QALYs', false, '1000', '0.45'), 'With ASHA visits instead of usual care, each person costs \u20b9 200 less, with 0.03 more QALYs per person. It does better and costs no more, so it dominates.');
  assert.equal(pair('QALYs', false, '1300', '0.40'), 'With ASHA visits instead of usual care, each person costs \u20b9 100 more, with 0.02 fewer QALYs per person. It does worse and costs no less, so it is dominated.');
  assert.equal(pair('QALYs', false, '1000', '0.40', '5000'), 'With ASHA visits instead of usual care, each person costs \u20b9 200 less, with 0.02 fewer QALYs per person: \u20b9 10,000 saved for each QALY lost. At a threshold of \u20b9 5,000 per QALY gained, ASHA visits is the best choice.');
  assert.equal(pair('QALYs', false, '1300', '0.42'), 'With ASHA visits instead of usual care, each person costs \u20b9 100 more, with the same effect.');
  const o = E.readOptions({ wtp: '200000', options: [{ cost: '1200', effect: '0.42' }, { cost: '1850', effect: '0.45' }] }), b = E.breakEven(o.options[1], o.options[0], false, 200000);
  near(b.cost, 1200 + 6000, 1e-9); near(b.effect, 650 / 200000, 1e-12);
});

test('several options: the table and the words', () => {
  const o = E.readOptions({ unit: 'QALYs', wtp: '212307', options: [['Usual care', '1200', '1.42'], ['ASHA visits', '1850', '1.45'], ['Mobile clinic', '3900', '1.455'], ['Both', '4100', '1.475'], ['Camp', '2000', '1.41']].map(([name, cost, effect]) => ({ name, cost, effect })) }), f = E.frontier(o.options, o), t = E.optionTable(f, o);
  assert.deepEqual(t.rows.map((r) => r.map((x) => x.replaceAll(NBSP, ' '))), [['Camp', '\u20b9 2,000', '1.410', '', '', 'Dominated by ASHA visits', '\u2212\u20b9 2,923'], ['Usual care', '\u20b9 1,200', '1.420', '', '', 'Cheapest', '\u20b9 0'], ['ASHA visits', '\u20b9 1,850', '1.450', '\u20b9 650', '0.030', '\u20b9 21,667', '\u20b9 5,719'],
    ['Mobile clinic', '\u20b9 3,900', '1.455', '', '', 'Extendedly dominated by ASHA visits and both', '\u20b9 4,731'], ['Both', '\u20b9 4,100', '1.475', '\u20b9 2,250', '0.025', '\u20b9 90,000', '\u20b9 8,777']]);
  assert.equal(E.optionText(f, o).replaceAll(NBSP, ' '), 'Cost per QALY gained: \u20b9 21,667 with ASHA visits instead of usual care; \u20b9 90,000 with both instead of ASHA visits. Camp was dominated. Mobile clinic was ruled out by extended dominance. At a threshold of \u20b9 2,12,307 per QALY gained, both is the best choice.');
});

test('one of a unit, and the ratio in words', () => {
  for (const [unit, gained, averted] of [['QALYs', 'QALY gained', 'QALY averted'], ['cases of malaria', 'case of malaria gained', 'case of malaria averted'], ['cases detected', 'case detected', 'case detected'], ['children fully immunised', 'child fully immunised', 'child fully immunised'], ['Fully immunised children', 'fully immunised child gained', 'fully immunised child averted'],
    ['disability-adjusted life years', 'disability-adjusted life year gained', 'disability-adjusted life year averted'], ['DALYs averted', 'DALY averted', 'DALY averted'], ['TB cases cured', 'TB case cured', 'TB case cured'], ['women screened for anaemia', 'woman screened for anaemia', 'woman screened for anaemia'], ['pregnancies', 'pregnancy gained', 'pregnancy averted'],
    ['diagnoses', 'diagnosis gained', 'diagnosis averted'], ['mm Hg', 'mm Hg gained', 'mm Hg averted'], ['cases lost to follow-up', 'case lost to follow-up', 'case lost to follow-up'], ['', 'unit of effect gained', 'unit of effect averted']]) {
    assert.equal(E.perUnit(unit, false), gained); assert.equal(E.perUnit(unit, true), averted);
  }
  assert.deepEqual([['QALYs', false], ['DALYs', true], ['cases detected', false], ['', true]].map(([u, f]) => E.gains(u, f)), ['QALYs gained', 'DALYs averted', 'cases detected', 'units of effect averted']);
});

test('whether fewer is better, as far as the words tell', () => {
  for (const u of ['DALYs', 'deaths', 'cases of malaria', 'TB cases', 'infections', 'disability-adjusted life years', 'hospital admissions']) assert.equal(E.guessFewer(u), true, u);
  for (const u of ['', 'QALYs', 'cases detected', 'deaths averted', 'DALYs averted', 'life years', 'children fully immunised', 'constructor']) assert.equal(E.guessFewer(u), false, u);
});

test('a trial: net benefit, its interval and probability equal Welch\u2019s test on the people', () => {
  for (const [i, t] of ref.trials.entries()) {
    const r = E.trialCE(t.a, t.b, { fewer: t.fewer }), s = E.trialCE(E.fromSummary(t.summary[0]), E.fromSummary(t.summary[1]), { fewer: t.fewer });
    for (const [m, tol] of [[r, 1e-9], [s, 1e-8]]) {
      for (const [k, d, lo, hi, df, p] of t.net) { const n = m.net(k); near(n.d, d, tol, `d ${i}`); near(n.lo, lo, tol, `lo ${i}`); near(n.hi, hi, tol, `hi ${i}`); near(n.df, df, tol, `df ${i}`); near(n.p, 1 - (1 - p), 1e-9, `p ${i}`); }
      near(m.cost.lo, t.cost[0], tol); near(m.cost.hi, t.cost[1], tol); near(m.effect.lo, t.effect[0], tol); near(m.effect.hi, t.effect[1], tol);
      if (t.limits) { near(m.limits[0], t.limits[0], 1e-6, `lower limit ${i}`); near(m.limits[1], t.limits[1], 1e-6, `upper limit ${i}`); } else assert.equal(m.limits, null, `limits ${i}`);
    }
  }
});

test('the bootstrap agrees with 1,00,000 samples drawn by numpy, and repeats itself', () => {
  const t = ref.trials[0], b = E.bootstrapCE(t.a, t.b, { times: 6000, seed: 3 });
  for (const [k, p] of ref.boot.share) near(b.share(k), p, 0.025, `share at ${k}`);
  const sd = (xs) => { const m = xs.reduce((a, x) => a + x, 0) / xs.length; return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / xs.length); };
  assert.ok(Math.abs(sd(b.dc) / ref.boot.se[0] - 1) < 0.04 && Math.abs(sd(b.de) / ref.boot.se[1] - 1) < 0.04);
  for (const [k, p] of Object.entries(ref.boot.quarters)) near(b.quarters[k], p, 0.025, k);
  near(Object.values(b.quarters).reduce((x, y) => x + y, 0), 1, 1e-12); assert.deepEqual(E.bootstrapCE(t.a, t.b, { times: 50, seed: 3 }).dc, b.dc.slice(0, 50));
});

test('a trial in words', () => {
  const S = (n, mc, sc, me, se, r) => E.fromSummary({ n, mc, sc, me, se, r }), say = (a, b, o, w) => E.trialText(E.trialCE(a, b, o), { a: 'ASHA visits', b: 'Usual care', ...w }).replaceAll(NBSP, ' ');
  const base = S(150, 2000, 900, 0.70, 0.15, -0.1);
  assert.match(say(S(150, 3500, 1200, 0.78, 0.14, -0.1), base, {}, { unit: 'QALYs', wtp: 50000 }), /^On average, the ASHA visits group cost \u20b9 1,500 more per person than the usual care group \(95% CI \u20b9 1,259 to \u20b9 1,741\), with 0\.0800 more QALYs per person \(95% CI 0\.0470 to 0\.1130\)\. The incremental cost-effectiveness ratio was \u20b9 18,750 per QALY gained \(95% CI \u20b9 [\d,]+ to \u20b9 [\d,]+, Fieller's method\)\. At a threshold of \u20b9 50,000 per QALY gained, the net benefit was \u20b9 2,500 per person \(95% CI \u20b9 [\d,]+ to \u20b9 [\d,]+\), and the probability of being cost-effective was over 99%\.$/);
  assert.match(say(S(150, 3500, 1200, 0.71, 0.14, 0), base, {}, { unit: 'QALYs' }), /\u20b9 1,50,000 per QALY gained; it has no finite 95% CI, because there may be no difference in effect\.$/);
  assert.match(say(S(150, 1500, 700, 0.75, 0.14, 0), base, {}, { unit: 'QALYs' }), /cost \u20b9 500 less per person than the usual care group \(95% CI \u20b9 317 to \u20b9 683\), .*It did better and cost no more, so it dominates\.$/);
  assert.match(say(S(150, 1500, 700, 0.75, 0.14, 0), base, { fewer: true }, { unit: 'DALYs' }), /with 0\.0500 more DALYs per person .*It saved \u20b9 10,000 for each DALY more\.$/);
  assert.match(say(S(150, 2050, 900, 0.80, 0.14, 0), base, {}, { unit: 'QALYs' }), /\(95% CI cost saving to \u20b9 [\d,]+, Fieller's method\)/);
  assert.match(E.trialText(E.trialCE(base, S(150, 3500, 1200, 0.78, 0.14, -0.1)), { a: '1', b: 'Control arm' }), /^On average, group 1 cost .* less per person than the control arm .*, with 0\.0800 fewer units of effect per person/);
  const r = E.trialCE(S(20, 2000, 2600, 0.8, 0.1, 0), base), says = E.trialChecks(r, { left: 12, total: 182 }).map((x) => x.text).join(' ');
  assert.match(says, /12 of 182 people \(6\.6%\).*multiple imputation/); assert.match(says, /Only 20 people/);
});

test('the tables of a trial', () => {
  const S = (n, mc, sc, me, se) => E.fromSummary({ n, mc, sc, me, se }), plain = (t) => t.rows.map((r) => r.map((x) => x.replaceAll(NBSP, ' ')));
  const T = E.trialTables(E.trialCE(S(150, 3500, 1200, 0.78, 0.14), S(148, 2000, 900, 0.7, 0.15)), { a: 'Home visits', b: 'usual care', unit: 'QALYs', wtp: 50000 });
  assert.deepEqual(T.means.columns, ['For one person', 'Home visits', 'Usual care']); assert.deepEqual(plain(T.means), [['People', '150', '148'], ['Mean cost', '\u20b9 3,500', '\u20b9 2,000'], ['Mean QALYs', '0.7800', '0.7000']]);
  assert.deepEqual(plain(T.diff).map((r) => r[0]), ['Cost', 'QALYs', 'Cost per QALY gained', 'Net benefit at \u20b9 50,000', 'Probability of being cost-effective']); assert.match(plain(T.diff)[1][1], /^0\.0800 \(0\.0\d\d\d to 0\.1\d\d\d\)$/); assert.match(plain(T.diff)[2][1], /^\u20b9 18,750 \(\u20b9 /);
  // Fewer is better: the means keep their sign, and the difference is new less old.
  const D = E.trialTables(E.trialCE(S(150, 3500, 1200, 0.30, 0.14), S(148, 2000, 900, 0.38, 0.15), { fewer: true }), { unit: 'DALYs' }); assert.deepEqual(plain(D.means)[2], ['Mean DALYs', '0.3000', '0.3800']); assert.match(plain(D.diff)[1][1], /^\u22120\.0800 \(\u22120\.1/); assert.equal(D.diff.rows[2][0], 'Cost per DALY averted');
});

test('years lost equal numerical integration, with and without discount and age weights', () => {
  for (const [L, a, r, whole, aged] of ref.daly) { near(E.yearsLost(L, { r }), whole, 1e-11, `L ${L} r ${r}`); near(E.yearsLost(L, { r, aged: true, a }), aged, 1e-9, `L ${L} a ${a} r ${r}, weighted`); }
});

test('DALYs: the parts, the total, the rate and the words', () => {
  const rows = [{ name: 'Under 5', deaths: '12', life: '84', diedAt: '1', cases: '4,200', years: '0.02', fellAt: '1', weight: '0.188' }, { name: '', deaths: '3', life: '50', cases: '9000', years: '0.02', weight: '0.074' }], b = E.readBurden({ people: '20,93,437', rows }), t = E.dalyTotals(b);
  near(t.yll, 12 * 84 + 150, 1e-12); near(t.yld, 4200 * 0.02 * 0.188 + 9000 * 0.02 * 0.074, 1e-12); near(t.rate, (1e5 * t.daly) / 2093437, 1e-12); assert.equal(t.rows[1].name, 'Group 2');
  assert.equal(E.dalyText(b, t, 'diarrhoea'), 'Diarrhoea caused 1,187 disability-adjusted life years (DALYs): 1,158 years of life lost through 15 deaths, and 29.1 years lived with disability by 13,200 people. That is 56.7 DALYs per 1,00,000 people. Years were neither discounted nor weighted by age.');
  assert.deepEqual(E.dalyTable(t).rows[2], ['Total', '1,187', '1,158', '29.1', '15', '13,200']);
  const old = E.dalyTotals(E.readBurden({ method: 'old', rows })); near(old.rows[0].yll, 12 * E.yearsLost(84, { r: 0.03, aged: true, a: 1 }), 1e-12);
  const now = E.dalyTotals(E.readBurden({ now: true, rows })); near(now.yld, 4200 * 0.188 + 9000 * 0.074, 1e-12);
  assert.match(E.dalyText(E.readBurden({ now: true, method: 'disc', rows }), now), /by 13,200 people living with it\. Years of life lost were discounted at 3% a year\.$/); assert.match(E.dalyText(E.readBurden({ method: 'old', rows }), old), /Years were discounted at 3% a year and weighted by age\.$/);
  assert.equal(E.dalyTotals(E.readBurden({ rows: [{ deaths: '2', life: '30', cases: '10', years: '1', weight: '1.4' }] })).rows[0].ok, false); assert.equal(E.dalyText(b, E.dalyTotals(E.readBurden({}))), '');
});

test('the disability weights are those of the articles', () => {
  const all = E.WEIGHTS.flatMap(([, xs]) => xs); assert.ok(all.length > 70); assert.equal(new Set(all.map(([id]) => id)).size, all.length);
  for (const [id, name, w] of all) { assert.ok(ref.weights[id], id); assert.equal(w, ref.weights[id][1], `${name} (${ref.weights[id][0]})`); assert.equal(/\(2010\)$/.test(name), id.startsWith('g'), name); }
  assert.equal(E.weightOf('194').w, 0.052); assert.equal(E.weightOf('constructor'), null);
});

test('QALYs equal the integral of the utilities, each year after the first discounted', () => {
  for (const [months, u, r, whole] of ref.qaly) near(E.qalys(months, u, r), whole, 1e-10, `${months} at ${r}`);
  const q = E.readUtilities({ months: '0 6 12 24', a: '0.61, 0.74, 0.80, 0.82', b: '0.62; 0.68; 0.70; 0.71' });
  assert.equal(E.qalyText(q, { a: 'ASHA visits', b: 'Usual care' }), 'Over 24 months, the area under the utilities was 1.509 QALYs in the ASHA visits group and 1.354 in the usual care group: 0.154 more. Years after the first were discounted at 3%.');
  assert.deepEqual(E.readUtilities({ months: '0 6 12', a: '0.6 0.7', b: '0.6 x 0.7' }).errors, { months: '', a: '2 values for 3 visits', b: 'Numbers only, with a space between them' });
  assert.match(E.readUtilities({ months: '1 6', a: '0.6 0.7' }).errors.months, /from 0/); assert.ok(Number.isNaN(E.readUtilities({ months: '0 6', a: '0.6 1.7' }).qa)); assert.equal(E.qalyText(E.readUtilities({})), '');
});

test('rupees, paise and effects', () => {
  assert.deepEqual([1e7, -0.001, 99.999, 12.5, -1234.5, 0].map((x) => E.rupees(x).replace(NBSP, ' ')), ['\u20b9 1,00,00,000', '\u20b9 0', '\u20b9 100', '\u20b9 12.50', '\u2212\u20b9 1,235', '\u20b9 0']);
  assert.deepEqual([144.307, 1234.4, 999.996, -250.5].map((x) => E.paise(x).replace(NBSP, ' ')), ['\u20b9 144.31', '\u20b9 1,234', '\u20b9 1,000', '\u2212\u20b9 250.50']); assert.equal(E.rupees(NaN), '\u2014');
  assert.deepEqual([[-0.0001, 2], [0.0685], [1234.5], [0.03, 3]].map(([x, d]) => E.effectNum(x, d)), ['0.00', '0.0685', '1,235', '0.030']);
});

test('the figures hold every point and name inside the picture', () => {
  const o = E.readOptions({ unit: 'QALYs', options: [['Usual care', '1200', '1.42'], ['ASHA visits', '1850', '1.45'], ['A very long name for a mobile clinic with a doctor <and> a nurse', '3900', '1.455'], ['Camp', '2000', '1.41']].map(([name, cost, effect]) => ({ name, cost, effect })) }), f = E.frontier(o.options, o);
  for (const W of [640, 320]) {
    const svg = E.planeSvg(f, o, W); assert.match(svg, new RegExp(`^<svg [^>]*width="${W}"`)); assert.equal((svg.match(/<circle /g) || []).length, 4); assert.ok(!svg.includes('<and>') && !/NaN|Infinity/.test(svg));
    for (const m of svg.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)"/g)) assert.ok(m[1] > 0 && m[1] < W && m[2] > 0 && m[2] < 420);
    const t = ref.trials[0], r = E.trialCE(t.a, t.b), b = E.bootstrapCE(t.a, t.b, { times: 200 });
    for (const s of [E.trialSvg(r, { boot: b, wtp: 50000 }, W), E.trialSvg(r, {}, W), E.ceacSvg(r, { wtp: 50000, top: E.ceacTop(r, 50000) }, W), E.ceacSvg(r, {}, W)]) assert.ok(/^<svg /.test(s) && !/NaN|Infinity|undefined/.test(s));
  }
  const d = E.dalyTotals(E.readBurden({ rows: [{ name: 'A & B', deaths: '3', life: '40' }, { cases: '900', years: '1.5', weight: '0.2' }, { deaths: 'x' }] })), q = E.readUtilities({ months: '0 6 18', a: '-0.1 0.4 0.8', b: '0 0.3 0.5' });
  for (const W of [640, 320]) for (const s of [E.dalySvg(d, W), E.utilitySvg(q, { a: 'Home visits every month by an ASHA', b: '<Usual>' }, W)]) assert.ok(/^<svg /.test(s) && !/NaN|Infinity|undefined|<Usual>|A & B/.test(s));
  const one = E.readOptions({ options: [{ cost: '0', effect: '0' }] }); assert.ok(!/NaN/.test(E.planeSvg(E.frontier(one.options), one)));
});

test('damaged saved values are read as nothing', () => {
  for (const bad of [null, 5, 'x', [], [1, null], { lines: 'x', options: { a: 1 }, rows: [null, 3, []], method: 'constructor', view: {}, rate: 'NaN', wtp: [], months: 7, a: {}, b: [1] }]) {
    const c = E.readCosts(bad), t = E.costTotals(c); assert.equal(t.total, 0); assert.ok(Array.isArray(E.costChecks(c, t))); assert.deepEqual(E.frontier(E.readOptions(bad).options).rows, []);
    const b = E.readBurden(bad); assert.equal(b.method, 'gbd'); assert.equal(E.dalyTotals(b).daly, 0); assert.equal(E.qalyText(E.readUtilities(bad)), '');
  }
  const wild = E.readCosts({ rate: '500', lines: [{ kind: 'capital', qty: '1', price: '100', life: '5' }] }); assert.equal(E.costTotals(wild).total, 0);
});
