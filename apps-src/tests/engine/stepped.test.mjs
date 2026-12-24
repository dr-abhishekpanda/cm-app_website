/* Stepped-wedge trials. Reference values come from generalised least squares on individual measurements
 * and from plain searches (tools/refgen/stepped_ref.py). Published results: Hemming and Taljaard 2016
 * (tables 2, 3 and 5), the tutorial of Hemming and colleagues 2020 (its table 1 and the PITHIA example),
 * Hemming, Lilford and Girling 2015 (table 1, a parallel trial with a baseline round), Baio and colleagues
 * 2015 (table 1) and Hughes-Gooding and colleagues 2026 (table 5, correlation that fades with time). One
 * figure of the tutorial is left out: 69% power after one more cluster in the PITHIA design, where these
 * methods give 65%. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadRef, close } from './helpers.mjs';
import { rollout, spread, effectVariance, outcomeModel, powerFrom, problem, planStepped, detectable, sensitivity, parallelNeeds, powerPct, effectText, designText, sizeText, analysisText, steppedChecks, readDate, periodDates, scheduleRows, rolloutSvg, rolloutLabel, parseClusters, orderClusters, orderText, steppedBlocks, orderBlocks, spanText, SMARTHEALTH, MOST_CLUSTERS } from '../../engine/stepped.js';
import { docxBytes, blocksText } from '../../engine/docx.js';
import { textWidth } from '../../engine/svgtext.js';

const REF = loadRef('stepped.json');
const Q = { find: 'clusters', outcome: { kind: 'prop', p0: 0.4, p1: 0.5, icc: 0.05 }, steps: 3, before: 1, per: 1, gap: 0, clusters: 18, m: 60, cac: 0.8, iac: 0, same: false, fade: false, alpha: 0.05, power: 0.8, test: 't' };
const refQ = (c, more) => ({ ...c, same: c.iac > 0, power: c.power ?? 0.8, test: c.test ?? 't', ...more });
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a}, expected ${b}`);

test('the variance of the effect agrees with least squares on individual measurements', () => {
  assert.equal(REF.variance.length, 48);
  for (const c of REF.variance) {
    const v = effectVariance(rollout(c).rows, c.sizes, c);
    // Two steps with a period left out after each never have clusters in both conditions at once.
    if (c.v === null) assert.equal(v, Infinity); else assert.ok(close(v, c.v, 1e-10), `${JSON.stringify(c)}: ${v}`);
  }
  assert.ok(REF.variance.some((c) => c.v === null));
});

test('power, clusters, people and the smallest effect agree with the reference searches', () => {
  for (const c of REF.power) {
    const p = planStepped(refQ(c, { find: 'power' }));
    assert.deepEqual(p.sizes, c.sizes);
    for (const t of ['z', 't', 'gee']) {
      assert.equal(p.by[t].df, c.df[t]);
      if (c.by[t] === null) assert.ok(Number.isNaN(p.by[t].power)); else near(p.by[t].power, c.by[t], 1e-11, `${t} power`);
    }
  }
  for (const c of REF.clusters) assert.equal(planStepped(refQ(c, { find: 'clusters', clusters: undefined })).clusters, c.clusters, JSON.stringify(c));
  for (const c of REF.people) {
    const p = planStepped(refQ(c, { find: 'people', m: undefined }));
    if (c.m === null) near(p.limit, c.limit, 1e-9, 'the most power that people can bring'); else assert.equal(p.m, c.m, JSON.stringify(c));
  }
  for (const c of REF.detect) {
    const q = refQ(c, { find: 'power' }), o = c.outcome, e = detectable(q, planStepped(q));
    if (c.effect === null) { assert.equal(e, null); continue; }
    near((o.kind === 'mean' ? e : e - (o.kind === 'prop' ? o.p0 : o.r0)) / c.effect, 1, 1e-9, 'smallest effect');
  }
});

test('Hemming and Taljaard 2016: design effects, study sizes and power', () => {
  const de = (M, t, icc) => effectVariance(rollout({ steps: t }).rows, Array(t).fill(1), { between: icc, within: (1 - icc) / (M / (t + 1)) }) * ((t * M) / 4);
  const T2 = { '30/2': [3.03, 3.22, 3.58, 3.63, 3.23], '60/5': [1.92, 2.20, 2.61, 2.65, 2.33], '150/2': [3.13, 3.72, 4.05, 3.94, 3.34], '300/5': [2.07, 2.70, 2.93, 2.83, 2.39] };
  for (const [k, want] of Object.entries(T2)) { const [M, t] = k.split('/').map(Number); [0.001, 0.01, 0.05, 0.1, 0.25].forEach((icc, i) => assert.equal(de(M, t, icc).toFixed(2), want[i].toFixed(2), `table 2: M ${M}, ${t} steps, ICC ${icc}`)); }
  // Table 3: 788 people would be needed in an individually randomised trial.
  for (const [M, icc, t, N, k] of [[30, 0.01, 2, 2538, 85], [30, 0.25, 2, 2544, 85], [100, 0.01, 9, 1702, 18], [100, 0.25, 9, 1772, 18]]) { const n = 788 * de(M, t, icc); assert.equal(Math.ceil(n), N); assert.equal(Math.ceil(n / M), k); }
  // Table 5: ten clusters, five steps, an effect of 0.2 standard deviations.
  for (const [icc, m, want] of [[0.01, 17, 55], [0.01, 50, 91], [0.1, 17, 49], [0.1, 50, 90]]) near(100 * planStepped({ ...Q, find: 'power', outcome: { kind: 'mean', diff: 0.2, sd: 1, icc }, steps: 5, clusters: 10, m, cac: 1, test: 'z' }).power, want, 0.55, `table 5: ICC ${icc}, m ${m}`);
});

test('Hemming and colleagues 2020: the closed form, and the PITHIA example', () => {
  // Table 1: 4 DE_C DE_R / (w k m), with r the correlation of two means of one cluster.
  for (const [w, k, m, icc, cac, iac] of [[3, 6, 60, 0.05, 0.8, 0], [5, 4, 20, 0.025, 0.92, 0], [8, 2, 12, 0.2, 0.5, 0.7], [2, 5, 100, 0.01, 1, 0], [6, 1, 35, 0.1, 0, 0.3]]) {
    const dc = 1 + (m - 1) * icc, r = (m * icc * cac + (1 - icc) * iac) / dc, dr = (3 * w * (1 - r) * (1 + w * r)) / ((w * w - 1) * (2 + w * r));
    assert.ok(close(effectVariance(rollout({ steps: w }).rows, Array(w).fill(k), { between: icc, within: (1 - icc) / m, cac, iac }), (4 * dc * dr) / (w * k * m), 1e-12));
  }
  const pithia = { ...Q, find: 'power', outcome: { kind: 'prop', p0: 0.28, p1: 0.38, icc: 0.025 }, steps: 5, clusters: 20, m: 20, cac: 0.92, alpha: 0.025, test: 'z' };
  near(100 * planStepped(pithia).power, 82, 0.5, 'a CAC of 0.92 at any distance');
  near(100 * planStepped({ ...pithia, outcome: { ...pithia.outcome, icc: 0.03 }, cac: 0.9, fade: true }).power, 78.6, 0.05, 'a CAC of 0.9 that fades');
  near(100 * planStepped({ ...pithia, outcome: { kind: 'mean', diff: 0.25, sd: 1, icc: 0.056 }, cac: 0.08, m: 10 }).power, 61, 0.5, 'the continuous outcome');
  // A period left out after each switch, without a period added at the end.
  const rows = rollout({ steps: 5 }).rows.map((r) => r.map((v, j) => (v === 1 && r[j - 1] === 0 ? null : v))), md = outcomeModel({ kind: 'prop', p0: 0.28, p1: 0.38, icc: 0.03 });
  near(100 * powerFrom(md.delta, effectVariance(rows, Array(5).fill(4), { between: md.between, within: md.unit / 20 }), 0.025), 59, 0.5, 'with a transition period');
});

test('Hemming, Lilford and Girling 2015, Baio and colleagues 2015, and Hughes-Gooding and colleagues 2026', () => {
  // Table 1: nine centres an arm, 15 children in each round, one portion more (SD 2.2).
  [[0.05, 0.891], [0.1, 0.870], [0.15, 0.869], [0.2, 0.877], [0.3, 0.905], [0.4, 0.937], [0.5, 0.967]].forEach(([icc, want]) => near(powerFrom(1, effectVariance([[0, 0], [0, 1]], [9, 9], { between: icc * 4.84, within: ((1 - icc) * 4.84) / 15 }), 0.05), want, 0.0006, `a parallel trial with a baseline round, ICC ${icc}`));
  // Table 1: 5 steps, 20 people, an effect of 0.3785 (SD 1.55). They round, and place clusters left over differently: within one cluster.
  [[0, 9], [0.1, 12], [0.2, 11], [0.3, 10], [0.4, 9], [0.5, 7]].forEach(([icc, want]) => { const n = planStepped({ ...Q, outcome: { kind: 'mean', diff: -0.3785, sd: 1.55, icc }, steps: 5, m: 20, cac: 1, test: 'z' }).clusters; near(n, want, 1, `ICC ${icc}`); });
  // Table 5: 50 intensive care units, 10 steps, the smallest fall in deaths (percentage points) at 80% and 90% power.
  [[148, 0.011, 0.103, 1.1, 1.2], [180, 0.009, 0.11, 1.0, 1.2], [75, 0.022, 0.16, 1.8, 2.0], [93, 0.012, 0.157, 1.6, 1.8], [63, 0.013, 0.207, 2.1, 2.4]].forEach(([m, icc, p0, w80, w90]) => [[0.8, w80], [0.9, w90]].forEach(([power, want]) => {
    const q = { ...Q, find: 'power', outcome: { kind: 'prop', p0, p1: p0 - 0.02, icc }, steps: 10, clusters: 50, m, cac: 0.99, fade: true, power, test: 'z' };
    near(100 * (p0 - detectable(q, planStepped(q))), want, 0.1, `${m} patients, ${100 * power}%`);
  }));
});

test('SMARThealth India (Peiris and colleagues 2019): the published design has more than 90% power, if the ICC holds between periods', () => {
  const e = SMARTHEALTH, q = { ...Q, find: e.find, outcome: { kind: e.kind, p0: Number(e.p0) / 100, p1: Number(e.p1) / 100, icc: Number(e.icc) }, steps: Number(e.steps), clusters: Number(e.clusters), m: Number(e.m), cac: Number(e.cac), alpha: Number(e.alpha) / 100, power: Number(e.power) / 100 };
  const p = planStepped(q);
  assert.deepEqual(p.sizes, [6, 6, 6]); near(p.by.z.power, 0.930, 0.0005, 'normal'); near(p.power, 0.923, 0.0005, 'mixed model');
  near(planStepped({ ...q, cac: 0.8 }).power, 0.700, 0.0005, 'a CAC of 0.8');
});

test("rates: the variance is Hussey and Hughes's formula, and a parallel trial gives Hayes and Bennett's", () => {
  const o = { kind: 'rate', r0: 0.02, r1: 0.012, k: 0.25 }, md = outcomeModel(o), y = 800;
  assert.ok(close(md.between, 0.25 ** 2 * (0.02 ** 2 + 0.012 ** 2) / 2)); assert.ok(close(md.unit, 0.016));
  // Hussey and Hughes 2007, with a CAC of 1.
  const { rows, T } = rollout({ steps: 4 }), X = rows.flatMap((r) => [r, r, r]), I = 12, s2 = md.unit / y, t2 = md.between;
  const U = X.flat().reduce((a, b) => a + b, 0), W = Array.from({ length: T }, (_, j) => X.reduce((a, r) => a + r[j], 0) ** 2).reduce((a, b) => a + b, 0), V = X.reduce((a, r) => a + r.reduce((x, y2) => x + y2, 0) ** 2, 0);
  assert.ok(close(effectVariance(rows, [3, 3, 3, 3], { between: t2, within: s2 }), (I * s2 * (s2 + T * t2)) / ((I * U - W) * s2 + (U * U + I * T * U - T * W - I * V) * t2), 1e-11));
  // Hayes and Bennett 1999, two arms of c clusters measured once: ((r0 + r1)/y + k2 (r0^2 + r1^2)) / c.
  assert.ok(close(effectVariance([[0], [1]], [7, 7], { between: t2, within: s2 }), ((0.02 + 0.012) / y + 0.0625 * (0.02 ** 2 + 0.012 ** 2)) / 7, 1e-12));
});

test('the shape of the roll-out, and where clusters left over go', () => {
  // SMARThealth India (Peiris and colleagues 2019, table 1): three steps, four periods.
  assert.deepEqual(rollout({ steps: 3 }).rows, [[0, 1, 1, 1], [0, 0, 1, 1], [0, 0, 0, 1]]);
  // A period left out adds one at the end, so that the last clusters are measured with the intervention.
  assert.deepEqual(rollout({ steps: 3, gap: 1 }).rows, [[0, null, 1, 1, 1], [0, 0, null, 1, 1], [0, 0, 0, null, 1]]);
  assert.deepEqual(rollout({ steps: 2, before: 2, per: 2, gap: 1 }).rows, [[0, 0, null, 1, 1, 1], [0, 0, 0, 0, null, 1]]);
  assert.deepEqual(rollout({ steps: 3, before: 2, per: 3 }).starts, [2, 5, 8]);
  assert.deepEqual([spread(18, 3), spread(17, 3), spread(16, 3), spread(11, 4), spread(5, 5)], [[6, 6, 6], [6, 5, 6], [6, 5, 5], [3, 3, 2, 3], [1, 1, 1, 1, 1]]);
  for (let n = 4; n < 40; n++) assert.equal(spread(n, 4).reduce((a, b) => a + b, 0), n);
});

test('a design is sized, and inputs that cannot be used are explained', () => {
  const p = planStepped(Q);
  assert.equal(p.clusters, 17); assert.deepEqual(p.sizes, [6, 5, 6]); assert.equal(p.even, 18); assert.equal(p.df, 63);
  near(p.power, 0.8043, 0.0001, 'power'); near(p.by.gee.power, 0.7461, 0.0001, 'GEE'); assert.equal(p.by.gee.needs, 20);
  assert.equal(p.people, 4080); assert.equal(p.measured, 4); near(p.deff, 5.085, 0.001, 'design effect');
  assert.ok(planStepped({ ...Q, find: 'power', clusters: 16 }).power < 0.8);
  assert.equal(planStepped({ ...Q, same: true, iac: 0.5 }).people, planStepped({ ...Q, same: true, iac: 0.5 }).clusters * 60);
  // Differences between clusters that change from period to period set a ceiling that more people cannot raise.
  const few = planStepped({ ...Q, find: 'people', clusters: 6 });
  near(few.limit, 0.709, 0.001, 'ceiling'); assert.equal(few.needs, 8); assert.equal(few.m, undefined);
  assert.equal(planStepped({ ...Q, find: 'people', clusters: 8 }).m, 706);
  for (const [bad, says] of [
    [{ steps: 1 }, /steps, from 2 to 20/], [{ steps: 2.5 }, /steps/], [{ outcome: { ...Q.outcome, p1: 0.4 } }, /two different proportions/], [{ outcome: { ...Q.outcome, p0: 1.2 } }, /both proportions/],
    [{ outcome: { ...Q.outcome, icc: 1 } }, /ICC/], [{ cac: 1.1 }, /cluster autocorrelation/], [{ cac: NaN }, /cluster autocorrelation/], [{ iac: 1 }, /individual autocorrelation/], [{ m: 0 }, /people/], [{ m: 12.5 }, /whole number of people/],
    [{ find: 'power', clusters: 2 }, /at least 3/], [{ find: 'people', clusters: NaN }, /number of clusters/], [{ outcome: { kind: 'mean', diff: 0, sd: 2, icc: 0.1 } }, /difference to detect/], [{ outcome: { kind: 'mean', diff: 1, sd: 0, icc: 0.1 } }, /standard deviation/],
    [{ outcome: { kind: 'rate', r0: 0.1, r1: 0.1, k: 0.2 } }, /two different rates/], [{ outcome: { kind: 'rate', r0: 0.1, r1: 0.2, k: -1 } }, /coefficient of variation/], [{ outcome: { kind: 'rate', r0: 0.1, r1: 0.2, k: 0.2 }, m: 0 }, /person-time/],
    [{ outcome: { ...Q.outcome, p1: 0.401 }, m: 10 }, /More than 2,000 clusters/], [{ steps: 2, gap: 1 }, /cannot separate|More than/], [{ find: 'power', test: 'gee', clusters: 5 }, /too few for GEE/],
  ]) assert.match(planStepped({ ...Q, ...bad }).error || '', says, JSON.stringify(bad));
  assert.equal(problem(Q), null);
  assert.match(planStepped({ ...Q, find: 'power', steps: 2, gap: 1 }).error, /cannot separate the effect of the intervention from changes over time/);
});

test('large designs are quick, and the limit on clusters holds', () => {
  const t0 = Date.now();
  const p = planStepped({ ...Q, find: 'people', steps: 20, before: 6, per: 4, gap: 1, clusters: 40, fade: true });
  assert.ok(p.m >= 1); assert.ok(Date.now() - t0 < 3000);
  assert.ok(planStepped({ ...Q, outcome: { ...Q.outcome, p1: 0.41 } }).clusters <= MOST_CLUSTERS);
});

test('power when the correlations differ, and what parallel trials would need', () => {
  const p = planStepped(Q), s = sensitivity(Q, p);
  assert.deepEqual(s.bases, [0.025, 0.05, 0.1]); assert.equal(s.cacs.length, 3);
  near(s.power[1][1], p.power, 1e-12, 'the middle cell is the plan');
  assert.ok(s.power[0][2] > s.power[1][1] && s.power[2][0] < s.power[1][1]);
  assert.deepEqual(sensitivity({ ...Q, cac: 1 }, planStepped({ ...Q, cac: 1 })).cacs, [0.8, 1]);
  assert.deepEqual(sensitivity({ ...Q, outcome: { ...Q.outcome, icc: 0 } }, p).bases, [0]);
  // Measured once: 2 (z + z)^2 total DE / (m d^2) clusters in each arm.
  const once = parallelNeeds({ ...Q, test: 'z' }, planStepped({ ...Q, test: 'z' })).find((x) => x.id === 'once'), total = (0.24 + 0.25) / 2;
  assert.equal(once.clusters, 2 * Math.ceil((2 * 7.848879734 * total * (1 + 59 * 0.05)) / (60 * 0.01)));
  const par = parallelNeeds(Q, p);
  assert.deepEqual(par.map((x) => x.id), ['stepped', 'repeated', 'baseline', 'once']); assert.equal(par[0].clusters, 17);
  assert.ok(par.slice(1).every((x) => x.clusters > 17 && x.clusters % 2 === 0));
  assert.deepEqual(par.map((x) => x.rounds), [4, 4, 2, 1]);
});

const WORDS = { unit: 'primary health centres', intervention: 'tablet-guided home visits', comparison: 'usual care', outcome: 'controlled blood pressure', every: 6, period: 'months', nr: 0.1, app: '#RESEARCH-APP' };
const BANNED = /\b(delve|intricate|pivotal|underscore|crucial|landscape|realm|tapestry|testament|meticulous|commendable|foster|navigate|showcase|paramount|resonate|unwavering|compelling|elevate|surpass|holistic|seamless)/i;

test('the text for a protocol gives what the CONSORT extension lists, and marks what is missing', () => {
  const p = planStepped(Q), d = designText(Q, p, WORDS), s = sizeText(Q, p, WORDS);
  assert.equal(d, 'This stepped-wedge cluster randomised trial will include 17 clusters (primary health centres). All of them begin with usual care, then switch to tablet-guided home visits in 3 steps (6, 5 and 6 at the steps in turn), in a random order, until every cluster has it. The trial has 4 periods of 6 months each: one before the first switch. Outcomes are measured in different people in each period (repeated cross-sections).');
  assert.match(s, /^With 17 clusters switching in 3 steps \(6, 5 and 6 at the steps in turn\) and 60 people measured in each cluster in each period \(240 in each cluster over the trial\), the trial has 80% power to detect a change in controlled blood pressure from 40% to 50% \[INSERT: source or reason\], at a two-sided 5% significance level\./);
  assert.match(s, /within-period intracluster correlation coefficient \(ICC\) of 0\.05, on the proportion scale, and a cluster autocorrelation of 0\.8 between periods \[INSERT: source of each\]/);
  assert.match(s, /t distribution with 63 degrees of freedom \(cluster-periods less periods less one\), using #RESEARCH-APP/);
  assert.match(s, /Allowing for 10% non-response, 67 people will be approached in each cluster in each period, 4,556 in all\.$/); // 60 / 0.9 = 66.7; 67 x 17 x 4
  assert.match(designText(Q, p, {}), /17 clusters \(\[INSERT: what a cluster is.*begin with \[INSERT: the comparison.*4 periods of \[INSERT: length of a period\]/);
  const cohort = { ...Q, same: true, iac: 0.6, gap: 1, fade: true, test: 'gee' }, pc = planStepped(cohort);
  assert.match(designText(cohort, pc, WORDS), /The first period after each switch is left for the intervention to settle in; it is not analysed\. Outcomes are measured in the same people in every period \(a closed cohort\)\./);
  assert.match(sizeText(cohort, pc, WORDS), /60 in each cluster over the trial.*fading with each period further apart, with an individual autocorrelation of 0\.6.*\(clusters less periods less one\).*The period left out after each switch was allowed for\. Allowing for 10% loss to follow-up, 67 people will be enrolled in each cluster, /);
  assert.match(analysisText(cohort, pc), /generalised estimating equations.*corrected for few clusters.*The first period after each switch will be left out/);
  assert.match(analysisText(Q, p), /random effects for cluster and for cluster by period, tested with \[INSERT: Satterthwaite or Kenward-Roger\]/);
  assert.doesNotMatch(analysisText({ ...Q, cac: 1 }, p), /cluster by period/);
  const rate = { ...Q, find: 'power', outcome: { kind: 'rate', r0: 0.02, r1: 0.012, k: 0.25 }, m: 1500 }, pr = planStepped(rate);
  assert.equal(effectText(rate.outcome, { rper: 1000 }), 'from 20 to 12 per 1,000 person-years');
  assert.match(sizeText(rate, pr, { ...WORDS, rper: 1000 }), /1,500 person-years in each cluster in each period.*coefficient of variation between clusters of 0\.25/);
  assert.doesNotMatch(sizeText(rate, pr, WORDS), /non-response/);
  assert.equal(effectText({ kind: 'mean', diff: -5, sd: 18 }), 'of 5 (SD 18)');
  assert.deepEqual([0.7999, 0.8, 0.9961, 0.29].map(powerPct), ['79%', '80%', 'over 99%', '29%']);
  for (const q of [Q, cohort, rate]) { const x = planStepped(q); for (const t of [designText(q, x, WORDS), sizeText(q, x, WORDS), analysisText(q, x), ...steppedChecks(q, x).map((c) => c.text)]) { assert.doesNotMatch(t, BANNED); assert.doesNotMatch(t, /undefined|NaN|null|\s{2}|[\u2018\u2019\u201c\u201d]/); } }
});

test('checks point to the weak spots of a design', () => {
  const says = (q) => steppedChecks({ ...Q, ...q }, planStepped({ ...Q, ...q }));
  const has = (q, re, ok) => { const c = says(q).find((x) => re.test(x.text)); assert.ok(c, `${re} in ${JSON.stringify(says(q))}`); assert.equal(c.ok, ok); };
  has({}, /mixed model\. GEE needs more clusters: with these the power would be 74%, and 20 would be needed for 80%/, undefined);
  has({ find: 'power', clusters: 12 }, /The power is below 80%: 17 clusters would be needed/, false);
  has({ find: 'power', clusters: 18 }, /The power reaches 80%/, true);
  has({ find: 'power', clusters: 6, m: 400, cac: 1 }, /With so few clusters/, false);
  has({ find: 'power', clusters: 6, steps: 3, m: 240, test: 'z' }, /t distribution \(19 degrees of freedom\)/, false);
  has({ cac: 1 }, /autocorrelation of 1/, false);
  has({ find: 'power', clusters: 4 }, /Some steps have only one cluster/, undefined);
  has({ find: 'power', clusters: 3 }, /Every step has only one cluster/, undefined);
  has({ find: 'power', clusters: 60, m: 20, outcome: { kind: 'prop', p0: 0.1, p1: 0.05, icc: 0.01 } }, /Only about 1 people with the rarer outcome/, false);
  has({ find: 'power', clusters: 18, outcome: { kind: 'rate', r0: 0.002, r1: 0.001, k: 0.3 }, m: 1000 }, /Only about 1 events/, false);
  assert.ok(!says({ gap: 1 }).some((c) => /needs time to work/.test(c.text)));
  assert.ok(!says({ test: 'gee' }).some((c) => /GEE needs more/.test(c.text)));
});

test('dates: months and weeks from a start date, or numbered without one', () => {
  assert.deepEqual(periodDates(3, { start: '2027-04-01', every: 6, unit: 'months' }).map((p) => p.text), ['1 Apr 2027 to 30 Sep 2027', '1 Oct 2027 to 31 Mar 2028', '1 Apr 2028 to 30 Sep 2028']);
  assert.deepEqual(periodDates(2, { start: '2027-04-01', every: 6 }).map((p) => p.short), ['Apr 2027', 'Oct 2027']);
  // A month too short for the day ends on its last day; the next is counted from the start again.
  assert.deepEqual(periodDates(3, { start: '2027-01-31', every: 1 }).map((p) => p.text), ['31 Jan 2027 to 27 Feb 2027', '28 Feb 2027 to 30 Mar 2027', '31 Mar 2027 to 29 Apr 2027']);
  assert.deepEqual(periodDates(2, { start: '2027-12-20', every: 4, unit: 'weeks' }).map((p) => [p.text, p.short]), [['20 Dec 2027 to 16 Jan 2028', '20 Dec 27'], ['17 Jan 2028 to 13 Feb 2028', '17 Jan 28']]);
  assert.deepEqual(periodDates(2, { every: 6 }).map((p) => [p.text, p.short, p.from]), [['Months 1 to 6', '1\u20136', 'the start of month 1'], ['Months 7 to 12', '7\u201312', 'the start of month 7']]);
  assert.deepEqual(periodDates(2, { every: 1, unit: 'weeks' }).map((p) => p.text), ['Week 1', 'Week 2']);
  assert.deepEqual(periodDates(2, { every: 0 }), [{ text: '', short: '' }, { text: '', short: '' }]);
  const span = (T, o) => spanText(periodDates(T, o), o.every, o.unit);
  assert.deepEqual([span(4, { start: '2027-04-01', every: 6, unit: 'months' }), span(4, { every: 6, unit: 'months' }), span(5, { every: 1, unit: 'weeks' }), span(3, { unit: 'months' })], ['1 Apr 2027 to 31 Mar 2029', '24 months', '5 weeks', '']);
  assert.equal(readDate('2027-02-30'), null); assert.equal(readDate('1/4/2027'), null); assert.equal(readDate(''), null); assert.equal(readDate('0001-01-01'), null);
  const sh = rollout({ steps: 3 });
  assert.deepEqual(scheduleRows(sh, [6, 5, 6]).map((r) => [r.n, r.event, r.on]), [[1, 'All without the intervention', 0], [2, 'Step 1: 6 clusters switch', 6], [3, 'Step 2: 5 clusters switch', 11], [4, 'Step 3: 6 clusters switch', 17]]);
  assert.deepEqual(scheduleRows(rollout({ steps: 2, per: 2 }), [1, 2]).map((r) => r.event), ['All without the intervention', 'Step 1: 1 cluster switches', 'No switch', 'Step 2: 2 clusters switch', 'All with the intervention']);
  assert.equal(scheduleRows(rollout({ steps: 3, gap: 1 }), [2, 2, 2])[1].event, 'Step 1: 2 clusters switch (not analysed in this period)');
});

test('the roll-out figure: a cell for every step and period, and all text inside', () => {
  const inside = (svg, W) => {
    const H = Number(/ height="(\d+)"/.exec(svg)[1]);
    for (const m of svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"([^>]*)>([^<]*)<\/text>/g)) {
      const w = textWidth(m[4].replace(/&amp;/g, '&')) * (/bold/.test(m[3]) ? 1.08 : 1), x = Number(m[1]) - (/middle/.test(m[3]) ? w / 2 : 0);
      assert.ok(x >= -1.5 && x + w <= W + 1.5, `"${m[4]}" runs from ${x} to ${x + w} of ${W}`);
      assert.ok(Number(m[2]) <= H, `"${m[4]}" is below the figure`);
    }
  };
  for (const [sh, n, dates] of [[rollout({ steps: 3 }), 17, { start: '2027-04-01', every: 6 }], [rollout({ steps: 5, before: 2, per: 2, gap: 1 }), 1240, { start: '2027-04-15', every: 4, unit: 'weeks' }], [rollout({ steps: 20, before: 6, per: 4, gap: 1 }), 20, { every: 1 }], [rollout({ steps: 4, gap: 1 }), 12, {}]]) for (const W of [640, 320]) {
    const sizes = spread(n, sh.steps), svg = rolloutSvg({ shape: sh, sizes, periods: periodDates(sh.T, dates) }, W);
    inside(svg, W);
    const cells = sh.steps * sh.T, keys = sh.gap ? 3 : 2;
    assert.equal((svg.match(/<rect x="[\d.]+" y="[\d.]+" width="[\d.]+" height="[\d.]+" fill="[^"]+" stroke="#000"/g) || []).length, cells + keys);
    assert.equal((svg.match(/fill="#BFBFBF"/g) || []).length, sh.rows.flat().filter((v) => v === 1).length + 1);
    assert.equal((svg.match(new RegExp(`url\\(#sw${W}\\)`, 'g')) || []).length, sh.gap ? sh.steps + 1 : 0);
    assert.ok(svg.includes(`id="sw${W}"`));
  }
  const svg = rolloutSvg({ shape: rollout({ steps: 3 }), sizes: [6, 6, 6], periods: periodDates(4, { start: '2027-04-01', every: 6 }) });
  assert.ok(svg.includes('Starts on') && svg.includes('>Oct 2028<') && svg.includes('6 clusters'));
  assert.ok(rolloutSvg({ shape: rollout({ steps: 3 }), sizes: [6, 6, 6], periods: periodDates(4, { every: 6 }) }).includes('>Months<'));
  assert.equal(rolloutLabel(rollout({ steps: 2 }), [1, 2]), 'Roll-out over 3 periods. Step 1, 1 cluster: with the intervention from period 2. Step 2, 2 clusters: with the intervention from period 3.');
});

const BLOCK = ['Badgaon', 'Balisankara', 'Bargaon', 'Bisra', 'Gurundia', 'Hemgir', 'Kuarmunda', 'Kutra', 'Lathikata', 'Lahunipara', 'Lephripada', 'Nuagaon', 'Rajgangpur', 'Subdega', 'Tangarpali', 'Bonaigarh', 'Koida'];

test('the list of clusters is read, with or without groups', () => {
  assert.deepEqual(parseClusters('Badgaon\n Kutra \n\nBisra').list.map((c) => c.name), ['Badgaon', 'Kutra', 'Bisra']);
  assert.deepEqual(parseClusters('Badgaon, Kutra, Bisra').list, [{ name: 'Badgaon', group: '' }, { name: 'Kutra', group: '' }, { name: 'Bisra', group: '' }]);
  const g = parseClusters('Badgaon, mining\nKutra\tother\nBisra, mining');
  assert.deepEqual(g.list, [{ name: 'Badgaon', group: 'mining' }, { name: 'Kutra', group: 'other' }, { name: 'Bisra', group: 'mining' }]); assert.equal(g.grouped, true); assert.equal(g.error, null);
  assert.match(parseClusters('Badgaon, mining\nKutra').error, /One cluster has no group/);
  assert.match(parseClusters('Kutra\nBisra\nkutra').error, /Listed twice: kutra/);
  assert.deepEqual(parseClusters('').list, []); assert.deepEqual(parseClusters(undefined).list, []);
});

test('the random order: equal steps, equal shares of each group, rebuilt from its seed, every place as likely', () => {
  const list = BLOCK.map((name, i) => ({ name, group: i % 5 < 2 ? 'mining' : 'other' })), plain = BLOCK.map((name) => ({ name, group: '' }));
  const a = orderClusters(list, 3, 4711), b = orderClusters(list, 3, 4711);
  assert.deepEqual(a, b); assert.deepEqual(a.sizes, [6, 5, 6]); assert.deepEqual(a.steps.map((x) => x.length), [6, 5, 6]);
  assert.deepEqual(a.steps.flat().map((c) => c.name).sort(), [...BLOCK].sort());
  assert.notDeepEqual(orderClusters(list, 3, 4712).steps, a.steps);
  for (let seed = 1; seed <= 300; seed++) for (const [n, S, k] of [[17, 3, 2], [16, 5, 3], [11, 4, 4], [20, 6, 5]]) {
    const xs = Array.from({ length: n }, (_, i) => ({ name: `C${i}`, group: `G${(i * 7) % k}` })), o = orderClusters(xs, S, seed);
    assert.deepEqual(o.steps.map((x) => x.length), spread(n, S));
    for (const g of o.groups) assert.ok(Math.max(...g.counts) - Math.min(...g.counts) <= 1, `${g.name}: ${g.counts}`);
  }
  // 6,000 seeds: each cluster falls in each step as often as the size of the step says (6, 5 and 6 in 17).
  const seen = BLOCK.map(() => [0, 0, 0]), N = 6000;
  for (let seed = 0; seed < N; seed++) orderClusters(plain, 3, seed).steps.forEach((xs, s) => xs.forEach((c) => { seen[BLOCK.indexOf(c.name)][s] += 1; }));
  const chi = seen.flatMap((r) => r.map((x, s) => { const e = (N * [6, 5, 6][s]) / 17; return (x - e) ** 2 / e; })).reduce((p, x) => p + x, 0);
  assert.ok(chi < 60, `chi-square ${chi} on about 32 degrees of freedom`); // the 99.8th percentile is 60
  assert.match(orderText({ clusters: 17, steps: 3, groups: ['mining', 'other'], app: '#RESEARCH-APP', seed: 4711 }), /^The order in which the 17 clusters switch will be drawn at random with #RESEARCH-APP \(seed 4711\), 3 steps being as equal in size as the number of clusters allows, stratified by \[INSERT: what the groups are\] \(mining; other\)\./);
});

test('the Word files: the roll-out as a shaded table, the assumptions with a place for each source, and a separate order', () => {
  const p = planStepped(Q), periods = periodDates(4, { start: '2027-04-01', every: 6 });
  const blocks = steppedBlocks({ q: Q, plan: p, words: WORDS, periods, sens: sensitivity(Q, p), parallel: parallelNeeds(Q, p), title: 'Home visits for hypertension', refs: ['A reference.'] });
  const tables = blocks.filter((b) => b.kind === 'table');
  assert.equal(tables.length, 5);
  assert.deepEqual(tables[0].columns, ['Step', 'Period 1', 'Period 2', 'Period 3', 'Period 4']);
  assert.deepEqual(tables[0].rows[1], [{ lead: 'Step 2', text: '5 clusters' }, { text: 'Control' }, { text: 'Control' }, { text: 'Intervention', fill: 'D9D9D9' }, { text: 'Intervention', fill: 'D9D9D9' }]);
  assert.deepEqual(tables[1].rows[1], ['2', '1 Oct 2027 to 31 Mar 2028', 'Step 1: 6 clusters switch', '6 of 17']);
  assert.ok(tables[2].rows.every((r) => r.length === 3 && r[2])); assert.deepEqual(tables[3].rows[1].slice(0, 1), ['0.05']);
  const text = blocksText(blocks);
  assert.match(text, /Why this design was chosen: \[INSERT/); assert.doesNotMatch(text, /undefined|NaN|null/); assert.doesNotMatch(text, BANNED);
  assert.equal(docxBytes(blocks)[0], 0x50);
  // More than six periods: numbers in place of words, with a key; no dates, no dates column.
  const long = { ...Q, steps: 7, gap: 1 }, pl = planStepped(long), lt = steppedBlocks({ q: long, plan: pl, words: {} });
  assert.deepEqual(lt.filter((b) => b.kind === 'table')[0].rows[0].slice(1, 5).map((c) => c.text), ['0', '\u2013', '1', '1']);
  assert.ok(lt.some((b) => /^0: without the intervention\. 1: with the intervention\. \u2013: not analysed\.$/.test(b.text || '')));
  assert.deepEqual(lt.filter((b) => b.kind === 'table')[1].columns, ['Period', 'What happens', 'Clusters with the intervention']);
  const order = orderClusters(BLOCK.map((name, i) => ({ name, group: i % 2 ? 'mining' : 'other' })), 3, 9), ob = orderBlocks({ order, shape: p.shape, periods, seed: 9, app: '#RESEARCH-APP', made: '24 Dec 2026' });
  const ot = ob.find((b) => b.kind === 'table');
  assert.deepEqual(ot.rows.map((r) => r[1]), ['1 Oct 2027', '1 Apr 2028', '1 Oct 2028']); assert.match(ot.rows[0][2], /\((mining|other)\)/);
  assert.match(blocksText(ob), /Confidential\. Keep this list away from the clusters/); assert.match(blocksText(ob), /17 clusters, drawn with #RESEARCH-APP, seed 9, on 24 Dec 2026/);
  assert.equal(orderBlocks({ order: orderClusters([{ name: 'A', group: '' }, { name: 'B', group: '' }], 2, 1), shape: rollout({ steps: 2 }), seed: 1 }).find((b) => b.kind === 'table').rows[0][1], 'Start of period 2');
});
