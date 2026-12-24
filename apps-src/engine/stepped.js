/* Stepped-wedge cluster randomised trials: sample size and power, the schedule of the roll-out, and
 * the random order in which the clusters switch.
 *
 * Power comes from the variance of the intervention effect in a linear mixed model for the mean of each
 * cluster in each period, with a fixed effect for every period (Hussey and Hughes 2007). People in one
 * cluster and period share the within-period ICC; between periods that similarity is multiplied by the
 * cluster autocorrelation (CAC), the same at any distance (Hooper and colleagues 2016) or fading with
 * each period (Kasza and colleagues 2019); people measured again add an individual autocorrelation
 * (IAC). Rates use the coefficient of variation between clusters in place of the ICC (Hayes and Bennett
 * 1999). The variance is found by generalised least squares from the design itself, so that unequal
 * steps and periods left out after a switch are allowed for (Hemming, Lilford and Girling 2015).
 *
 * With few clusters the normal distribution is too lenient. For a mixed model the t distribution takes
 * cluster-periods less periods less one degrees of freedom, the option of the Shiny CRT Calculator (Hemming
 * and colleagues 2020): in simulations (tools/refgen/stepped_sim.R) it agrees with Satterthwaite's method.
 * For GEE it takes clusters less periods less one (Li, Turner and Preisser 2018), which asks for more clusters.
 */
import { normal, studentT } from './dist.js';
import { invSPD, solveSPD, zeros } from './linalg.js';
import { andList, count, fixed, sig } from './format.js';
import { rngFrom, shuffle } from './sampling.js';
import { FONT, LINE, svgEsc as esc, textWidth } from './svgtext.js';

export const MOST_CLUSTERS = 2000, MOST_PEOPLE = 1e6;
const whole = (x) => Number.isInteger(x);
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));

/* ---------------------------------------------- the shape of the roll-out --- */

/**
 * The periods of each step: 0 without the intervention, 1 with it, null where nothing is analysed.
 * before: periods before the first switch; per: periods from one switch to the next; gap: periods left out
 * after each switch. The trial ends once the last clusters have been measured with the intervention.
 */
export function rollout({ steps, before = 1, per = 1, gap = 0 }) {
  const T = before + (steps - 1) * per + Math.max(per, gap + 1);
  const starts = seq(steps, (s) => before + s * per);
  return { steps, before, per, gap, T, starts, rows: starts.map((a) => seq(T, (j) => (j < a ? 0 : j < a + gap ? null : 1))) };
}

/** Clusters at each step, as equal as the total allows. Those left over go to the first step, the last, the second and so on: the ends of the roll-out add the most power. */
export function spread(clusters, steps) {
  const out = Array(steps).fill(Math.floor(clusters / steps));
  let left = clusters % steps;
  for (let a = 0, b = steps - 1; left > 0; a++, b--) { out[a] += 1; left -= 1; if (left > 0) { out[b] += 1; left -= 1; } }
  return out;
}

/* --------------------------------------------------------------- variance --- */

/** The effect and the parts of the variance: between clusters within a period, and of one measurement (or one unit of person-time) within a cluster. */
export function outcomeModel(o) {
  if (o.kind === 'rate') return { delta: o.r1 - o.r0, between: (o.k * o.k * (o.r0 * o.r0 + o.r1 * o.r1)) / 2, unit: (o.r0 + o.r1) / 2, total: (o.r0 + o.r1) / 2 };
  const total = o.kind === 'mean' ? o.sd * o.sd : (o.p0 * (1 - o.p0) + o.p1 * (1 - o.p1)) / 2;
  return { delta: o.kind === 'mean' ? o.diff : o.p1 - o.p0, between: o.icc * total, unit: (1 - o.icc) * total, total };
}

/** What one cluster of each sequence tells about the periods and the effect (the last row and column), with its scale. Null when the correlations leave nothing to work with. */
function information(rows, { between, within, cac = 1, iac = 0, fade = false }) {
  const T = rows[0].length, scale = between + within, known = new Map();
  const cov = (i, j) => (i === j ? 1 : (between * (fade ? cac ** Math.abs(i - j) : cac) + within * iac) / scale);
  const parts = rows.map((x) => {
    const on = x.flatMap((v, j) => (v === null ? [] : [j])), key = on.join();
    if (!known.has(key)) known.set(key, invSPD(on.map((i) => on.map((j) => cov(i, j)))));
    const Vi = known.get(key);
    if (!Vi) return null;
    const A = zeros(T + 1, T + 1);
    on.forEach((i, a) => on.forEach((j, b) => { const w = Vi[a][b]; A[i][j] += w; A[i][T] += w * x[j]; A[T][T] += w * x[i] * x[j]; }));
    return A;
  });
  return scale > 0 && parts.every(Boolean) ? { parts, scale, T } : null;
}

/** The variance of the effect with this many clusters in each sequence; infinite when the design cannot separate the effect from the periods. */
function varianceOf(info, sizes) {
  if (!info) return Infinity;
  const { parts, scale, T } = info, M = zeros(T + 1, T + 1);
  parts.forEach((A, s) => { const n = sizes[s]; if (n) for (let i = 0; i <= T; i++) for (let j = 0; j <= T; j++) M[i][j] += n * A[i][j]; });
  const on = seq(T, (i) => i).filter((i) => M[i][i] > 0);
  const u = solveSPD(on.map((i) => on.map((j) => M[i][j])), on.map((i) => M[i][T]));
  if (!u) return Infinity;
  const left = M[T][T] - on.reduce((s, i, a) => s + M[i][T] * u[a], 0);
  return left > 1e-12 * M[T][T] ? scale / left : Infinity;
}

/** The variance of the intervention effect. rows as rollout() gives them; sizes: clusters in each row; between and within: variances between clusters in a period and of a cluster's mean in a period; cac, iac and fade as above. */
export const effectVariance = (rows, sizes, parts) => varianceOf(information(rows, parts), sizes);

/** Power of a two-sided test, by the normal distribution or, with df, by Student's t. */
export function powerFrom(delta, v, alpha, df = null) {
  if (!(v < Infinity)) return 0;
  const d = Math.abs(delta) / Math.sqrt(v);
  if (df === null) return normal.cdf(d - normal.isf(alpha / 2));
  return df > 0 ? studentT.cdf(d - studentT.isf(alpha / 2, df), df) : NaN;
}

/**
 * The fewest clusters for which enough(clusters, variance) is true, adding `by` at a time; null above the limit.
 * With g clusters at every step the variance is that of one at each step divided by g, so the normal
 * distribution, the most lenient test, already rules out steps x (g - 1) clusters or fewer.
 */
function fewest(info, steps, { delta, alpha, power }, enough, { atLeast = steps, by = 1 } = {}) {
  const one = varianceOf(info, Array(steps).fill(1));
  if (!(one < Infinity)) return null;
  const g = one * ((normal.isf(alpha / 2) + normal.ppf(power)) / delta) ** 2;
  let n = Math.max(atLeast, Math.min(MOST_CLUSTERS + 1, Math.floor(steps * (g - 1))));
  n += (by - ((n - steps) % by)) % by;
  for (; n <= MOST_CLUSTERS; n += by) if (enough(n, varianceOf(info, spread(n, steps)))) return n;
  return null;
}

/* ------------------------------------------------------------ sample size --- */

/** Why the inputs cannot be used, or null. */
export function problem(q) {
  const o = q.outcome, rate = o.kind === 'rate';
  if (!(whole(q.steps) && q.steps >= 2 && q.steps <= 20)) return 'Enter a whole number of steps, from 2 to 20.';
  if (o.kind === 'prop') {
    if (![o.p0, o.p1].every((p) => p > 0 && p < 1)) return 'Enter both proportions, above 0% and below 100%.';
    if (o.p0 === o.p1) return 'Enter two different proportions: the difference is what the trial looks for.';
  } else if (o.kind === 'mean') {
    if (!(o.sd > 0)) return 'Enter the standard deviation, above 0.';
    if (!(Math.abs(o.diff) > 0)) return 'Enter the difference to detect, other than 0.';
  } else {
    if (!(o.r0 > 0 && o.r1 > 0)) return 'Enter both rates, above 0.';
    if (o.r0 === o.r1) return 'Enter two different rates: the difference is what the trial looks for.';
    if (!(o.k >= 0 && o.k <= 5)) return 'Enter the coefficient of variation between clusters, such as 0.25.';
  }
  if (!rate && !(o.icc >= 0 && o.icc < 1)) return 'Enter the ICC, from 0 to below 1, such as 0.05.';
  if (!(q.cac >= 0 && q.cac <= 1)) return 'Enter the cluster autocorrelation, from 0 to 1, such as 0.8.';
  if (!(q.iac >= 0 && q.iac < 1)) return 'Enter the individual autocorrelation, from 0 to below 1, such as 0.5.';
  if (q.find !== 'clusters' && !(whole(q.clusters) && q.clusters >= q.steps && q.clusters <= MOST_CLUSTERS)) return `Enter the number of clusters as a whole number, at least ${q.steps} (one for each step) and at most ${count(MOST_CLUSTERS)}.`;
  if (q.find !== 'people') {
    if (rate && !(q.m > 0 && q.m <= 1e9)) return 'Enter the person-time in each cluster in each period, above 0.';
    if (!rate && !(whole(q.m) && q.m >= 1 && q.m <= MOST_PEOPLE)) return 'Enter a whole number of people in each cluster in each period.';
  }
  return null;
}

/** The variance of the effect for q with these clusters and people, and what does not depend on the clusters. */
function setup(q, outcome = q.outcome) {
  const shape = rollout(q), model = outcomeModel(outcome), size = { cac: q.cac, iac: q.iac || 0, fade: !!q.fade };
  const infoAt = (m) => information(shape.rows, { between: model.between, within: model.unit / m, ...size });
  // With ever more people only the variation between clusters is left; with a CAC of 1 nothing is.
  const infoFar = () => (model.between > 0 && q.cac < 1 ? information(shape.rows, { between: model.between, within: 0, ...size }) : null);
  const df = (n, test = q.test) => (test === 'z' ? null : test === 'gee' ? n - shape.T - 1 : n * (shape.T - shape.gap) - shape.T - 1);
  const at = (n, v, test = q.test) => powerFrom(model.delta, v, q.alpha, df(n, test));
  return { shape, model, infoAt, infoFar, df, at };
}

/**
 * Size a trial. q: { find: 'clusters' | 'people' | 'power', outcome, steps, before, per, gap, clusters, m, cac, iac,
 * same (the same people every period), fade, alpha, power, test: 't' (a mixed model), 'gee' or 'z' (the normal distribution) }.
 * Returns { error }, or { limit, needs } when no number of people reaches the power (limit: the most power they could bring;
 * needs: the clusters it would take; most: the number of people tried),
 * or the design with its power.
 */
export function planStepped(q) {
  const error = problem(q);
  if (error) return { error };
  const { shape, model, infoAt, infoFar, df, at } = setup(q), S = q.steps, aim = { delta: model.delta, alpha: q.alpha, power: q.power };
  const reach = (test) => (n, v) => at(n, v, test) >= q.power;
  let { clusters, m } = q, info;
  if (q.find === 'people') {
    const sizes = spread(clusters, S), far = infoFar(), pw = (x) => at(clusters, varianceOf(infoAt(x), sizes));
    if (q.test === 'gee' && df(clusters) < 1) return { error: noDf(clusters, shape.T) };
    const limit = far ? at(clusters, varianceOf(far, sizes)) : 1, most = q.outcome.kind === 'rate' ? 1e9 : MOST_PEOPLE;
    if (!(limit > q.power) || pw(most) < q.power) return { limit, most, needs: far ? fewest(far, S, aim, reach(q.test), { atLeast: clusters + 1 }) : null, shape, clusters, sizes };
    let lo = 0, hi = 1;
    while (pw(hi) < q.power) { lo = hi; hi *= 2; }
    while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (pw(mid) >= q.power) hi = mid; else lo = mid; }
    m = hi;
  }
  info = infoAt(m);
  if (q.find === 'clusters') {
    clusters = fewest(info, S, aim, reach(q.test));
    if (!clusters) return { error: `More than ${count(MOST_CLUSTERS)} clusters would be needed. Check the difference to detect, the ${q.outcome.kind === 'rate' ? 'coefficient of variation' : 'ICC'} and the number of people in each cluster.` };
  } else if (q.test === 'gee' && df(clusters) < 1) return { error: noDf(clusters, shape.T) };
  const sizes = spread(clusters, S), v = varianceOf(info, sizes);
  if (!(v < Infinity)) return { error: 'This design cannot separate the effect of the intervention from changes over time. Use more steps.' };
  const measured = shape.T - shape.gap, total = clusters * m * measured;
  return {
    shape, model, clusters, sizes, m, v, se: Math.sqrt(v), test: q.test, power: at(clusters, v), df: df(clusters),
    by: Object.fromEntries(['z', 't', 'gee'].map((t) => [t, { power: at(clusters, v, t), df: df(clusters, t), needs: fewest(info, S, aim, reach(t)) }])),
    measured, total, people: q.same ? clusters * m : total, even: Math.ceil(clusters / S) * S,
    deff: (v * total) / (4 * model.total), // against an individually randomised trial of as many measurements
  };
}
const noDf = (n, T) => `${count(n)} clusters over ${T} periods are too few for GEE: its correction for few clusters has ${n} − ${T} − 1 degrees of freedom, which must be at least 1. Use more clusters or fewer periods, or plan a mixed model.`;

/** The smallest effect, in the direction entered, that the design detects with the power wanted: the value with the intervention (or the difference of means); null when none can be. */
export function detectable(q, plan) {
  const o = q.outcome, up = outcomeModel(o).delta > 0 ? 1 : -1;
  if (o.kind === 'mean') {
    const { df } = plan, a = q.alpha / 2;
    return up * plan.se * (df === null ? normal.isf(a) + normal.ppf(q.power) : studentT.isf(a, df) + studentT.ppf(q.power, df));
  }
  const base = o.kind === 'prop' ? o.p0 : o.r0, key = o.kind === 'prop' ? 'p1' : 'r1';
  const pw = (d) => { const s = setup(q, { ...o, [key]: base + up * d }); return s.at(plan.clusters, varianceOf(s.infoAt(plan.m), plan.sizes)); };
  const room = o.kind === 'prop' ? (up > 0 ? 1 - base : base) : up > 0 ? base * 1e6 : base;
  let hi = Math.min(room, base) / 1024, lo = 0;
  while (pw(Math.min(hi, room * (1 - 1e-9))) < q.power) { if (hi >= room) return null; lo = hi; hi *= 1.5; }
  hi = Math.min(hi, room);
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (pw(mid) >= q.power) hi = mid; else lo = mid; }
  return base + up * hi;
}

/** Power of the planned design when the correlations are not what was assumed: the ICC halved and doubled (or k by 0.7 and 1.4), the CAC 20% lower and higher. */
export function sensitivity(q, plan) {
  const rate = q.outcome.kind === 'rate', key = rate ? 'k' : 'icc', given = q.outcome[key];
  const bases = given > 0 ? (rate ? [0.7, 1, 1.4] : [0.5, 1, 2]).map((f) => given * f).filter((x) => rate || x < 1) : [given];
  const cacs = [...new Set([q.cac * 0.8, q.cac, Math.min(1, q.cac * 1.2)])];
  return { key, bases, cacs, given, cac: q.cac, power: bases.map((b) => cacs.map((c) => {
    const s = setup({ ...q, cac: c }, { ...q.outcome, [key]: b });
    return s.at(plan.clusters, varianceOf(s.infoAt(plan.m), plan.sizes));
  })) };
}

/** What parallel cluster trials would need for the same power, with as many people in each cluster and round and the same correlations (t with clusters less two degrees of freedom, as is usual). */
export function parallelNeeds(q, plan) {
  const { model } = setup(q), parts = { between: model.between, within: model.unit / plan.m, cac: q.cac, iac: q.iac || 0, fade: !!q.fade };
  const design = (id, name, rows) => {
    const rounds = rows[0].length, info = information(rows, parts);
    const n = fewest(info, 2, { delta: model.delta, alpha: q.alpha, power: q.power }, (x, v) => powerFrom(model.delta, v, q.alpha, q.test === 'z' ? null : x - 2) >= q.power, { by: 2 });
    return { id, name, rounds, clusters: n, measurements: n && n * rounds * plan.m };
  };
  const same = plan.measured, { needs } = plan.by[q.test];
  return [
    { id: 'stepped', name: `Stepped wedge, ${q.steps} steps`, rounds: same, clusters: needs, measurements: needs && needs * same * plan.m },
    ...(same > 2 ? [design('repeated', `Parallel, measured in ${same} periods`, [Array(same).fill(0), Array(same).fill(1)])] : []),
    design('baseline', 'Parallel, with a baseline round', [[0, 0], [0, 1]]),
    design('once', 'Parallel, measured once', [[0], [1]]),
  ];
}

/* -------------------------------------------------------------- the words --- */

const pct = (p) => `${sig(100 * p, 3)}%`;
/** Power as a whole percentage, never rounded up to the figure it falls short of. */
export const powerPct = (p) => `${p > 0.995 ? 'over 99' : Math.floor(100 * p + 1e-9)}%`;
/** People or person-years for reading: 90,000, or 12.5. */
export const amount = (x) => (whole(x) ? count(x) : sig(x, 6));
const say = (s, fallback) => String(s ?? '').trim() || `[INSERT: ${fallback}]`;
export const PER = [100, 1000, 10000, 100000];
/** A rate for reading: 0.02 with per 1000 is "20 per 1,000 person-years". */
const rateText = (r, w) => `${sig(r * (w.rper || 1), 3)} per ${count(w.rper || 1)} person-years`;
/** "40% to 50%", "by 5 mmHg", "20 to 12 per 1,000 person-years". */
export function effectText(o, w = {}) {
  if (o.kind === 'prop') return `from ${pct(o.p0)} to ${pct(o.p1)}`;
  if (o.kind === 'mean') return `of ${sig(Math.abs(o.diff), 4)} (SD ${sig(o.sd, 4)})`;
  return `from ${sig(o.r0 * (w.rper || 1), 3)} to ${rateText(o.r1, w)}`;
}
const sizesText = (sizes) => (new Set(sizes).size === 1 ? `${count(sizes[0])} at each step` : `${andList(sizes.map(count))} at the steps in turn`);
const clustersText = (n, w) => `${count(n)} clusters (${say(w.unit, 'what a cluster is, such as primary health centres')})`;

/** The design, as the CONSORT extension asks for it (item 3a). w: { unit, intervention, comparison, outcome, every, period: 'months' | 'weeks' }. */
export function designText(q, plan, w = {}) {
  const { shape } = plan, long = whole(w.every) && w.every > 0 ? `${w.every} ${w.every === 1 ? w.period.replace(/s$/, '') : w.period}` : '[INSERT: length of a period]';
  return [
    `This stepped-wedge cluster randomised trial will include ${clustersText(plan.clusters, w)}.`,
    `All of them begin with ${say(w.comparison, 'the comparison, such as usual care')}, then switch to ${say(w.intervention, 'the intervention')} in ${shape.steps} steps (${sizesText(plan.sizes)}), in a random order, until every cluster has it.`,
    `The trial has ${shape.T} periods of ${long} each: ${shape.before === 1 ? 'one' : shape.before} before the first switch${shape.per > 1 ? `, and ${shape.per} from each switch to the next` : ''}.`,
    shape.gap ? 'The first period after each switch is left for the intervention to settle in; it is not analysed.' : '',
    `Outcomes are measured in ${q.outcome.kind === 'rate' ? 'the whole population of each cluster' : q.same ? 'the same people in every period (a closed cohort)' : 'different people in each period (repeated cross-sections)'}.`,
  ].filter(Boolean).join(' ');
}

/** The sample size paragraph, with what the CONSORT extension lists as essential (table 5). */
export function sizeText(q, plan, w = {}) {
  const o = q.outcome, rate = o.kind === 'rate', S = plan.shape.steps;
  const what = rate ? `${amount(plan.m)} person-years in each cluster in each period` : `${count(plan.m)} people measured in each cluster in each period (${count(plan.m * (q.same ? 1 : plan.measured))} in each cluster over the trial)`;
  const corr = rate ? `a coefficient of variation between clusters of ${sig(o.k, 3)}` : `a within-period intracluster correlation coefficient (ICC) of ${sig(o.icc, 3)}${o.kind === 'prop' ? ', on the proportion scale,' : ''}`;
  const nr = w.nr > 0 && !rate ? Math.ceil(plan.m / (1 - w.nr) - 1e-9) : 0;
  return [
    `With ${count(plan.clusters)} clusters switching in ${S} steps (${sizesText(plan.sizes)}) and ${what}, the trial has ${powerPct(plan.power)} power to detect a change in ${say(w.outcome, 'the primary outcome')} ${effectText(o, w)} [INSERT: source or reason], at a two-sided ${sig(100 * q.alpha, 2)}% significance level.`,
    `The calculation allows for a separate effect of every period and assumes ${corr} and a cluster autocorrelation of ${sig(q.cac, 3)}${q.fade ? ' from one period to the next, fading with each period further apart' : ' between periods'}${q.same && !rate ? `, with an individual autocorrelation of ${sig(q.iac, 3)}` : ''} [INSERT: source of each].`,
    `The variance of the effect was found by generalised least squares for a linear mixed model (Hussey and Hughes 2007; Hooper and colleagues 2016), and the power from ${q.test === 'z' ? 'the normal distribution' : `the t distribution with ${plan.df} degrees of freedom (${q.test === 'gee' ? 'clusters' : 'cluster-periods'} less periods less one)`}, using ${w.app || 'this app'}; clusters were taken to be of equal size.${plan.shape.gap ? ' The period left out after each switch was allowed for.' : ''}`,
    nr ? `Allowing for ${sig(100 * w.nr, 3)}% ${q.same ? 'loss to follow-up' : 'non-response'}, ${count(nr)} people will be ${q.same ? 'enrolled in each cluster' : 'approached in each cluster in each period'}, ${count(nr * plan.clusters * (q.same ? 1 : plan.measured))} in all.` : '',
  ].filter(Boolean).join(' ');
}

/** The analysis that the calculation assumes (CONSORT extension, item 12a). */
export function analysisText(q, plan) {
  const { kind } = q.outcome, gee = q.test === 'gee', person = q.same && kind !== 'rate';
  const model = gee ? 'generalised estimating equations' : kind === 'mean' ? 'a linear mixed model' : kind === 'rate' ? 'a mixed-effects Poisson or negative binomial model with person-time as the offset' : 'a mixed-effects model [INSERT: linear for a difference in proportions, logistic for an odds ratio]';
  const cluster = gee ? `a working correlation that differs within and between periods${person ? ', and for repeated measures of one person,' : ''} and robust standard errors corrected for few clusters [INSERT: the correction, such as Kauermann-Carroll]`
    : `random effects for cluster${q.cac < 1 ? ' and for cluster by period' : ''}${person ? ', and for person' : ''}, tested with [INSERT: Satterthwaite or Kenward-Roger] degrees of freedom`;
  return `The effect will be estimated with ${model}, with a term for the intervention and one for every period, and ${cluster}. Clusters will be analysed by the condition they were assigned to in each period, whether or not they switched on time.${plan.shape.gap ? ' The first period after each switch will be left out.' : ''} Sensitivity analyses will examine [INSERT: such as a correlation that fades with time, and an effect that grows or wanes with time since the switch].`;
}

/** What to look at before settling on the design: [{ ok, text }]. */
export function steppedChecks(q, plan) {
  const o = q.outcome, rate = o.kind === 'rate', out = [], { by, sizes, clusters, shape } = plan, single = sizes.filter((n) => n < 2).length;
  if (q.find === 'power') {
    const { needs } = by[q.test];
    out.push(plan.power >= q.power ? { ok: true, text: `The power reaches ${pct(q.power)}.` } : { ok: false, text: `The power is below ${pct(q.power)}: ${needs ? `${count(needs)} clusters` : `more than ${count(MOST_CLUSTERS)} clusters`} would be needed with as many ${rate ? 'person-years' : 'people'} in each.` });
  }
  if (q.test === 'z' && by.t.power < q.power - 0.005) out.push({ ok: false, text: `The normal distribution suits many clusters. By the t distribution (${by.t.df} degrees of freedom) the power is ${powerPct(by.t.power)}${by.t.needs ? `, and ${count(by.t.needs)} clusters are needed for ${pct(q.power)}` : ''}.` });
  if (q.test === 't' && !(by.gee.power >= q.power)) out.push({ text: `This is for an analysis by mixed model. GEE ${by.gee.df > 0 ? `needs more clusters: with these the power would be ${powerPct(by.gee.power)}` : 'cannot be used with so few clusters'}${by.gee.needs ? `, and ${count(by.gee.needs)} would be needed for ${pct(q.power)}` : ''} (Li, Turner and Preisser 2018).` });
  if (clusters <= 6) out.push({ ok: false, text: 'With so few clusters, chance differences between the early and the late ones are likely, false positives are more common than the significance level says, and the results may not apply elsewhere (Taljaard and colleagues 2016).' });
  const events = rate ? Math.min(o.r0, o.r1) * plan.m : o.kind === 'prop' ? Math.min(o.p0, o.p1, 1 - o.p0, 1 - o.p1) * plan.m : Infinity;
  if (events < 5) out.push({ ok: false, text: `Only about ${sig(events, 2)} ${rate ? 'events' : 'people with the rarer outcome'} are expected in each cluster and period. The calculation leans on the normal distribution, which is less reliable below 5: check the power by simulation, or measure more.` });
  if (q.cac === 1 && (rate ? o.k : o.icc) > 0) out.push({ ok: false, text: 'A cluster autocorrelation of 1 takes a cluster to be as like itself a year later as it is today. That is seldom true, and it overstates power (Taljaard and colleagues 2016).' });
  if (single) out.push({ text: `${single === sizes.length ? 'Every step has' : 'Some steps have'} only one cluster. If that cluster withdraws or is delayed, the step is lost; two or more at each step are safer.` });
  if (!shape.gap) out.push({ text: 'If the intervention needs time to work, leave out the first period after each switch, or make the periods longer than that time.' });
  out.push({ text: `The calculation takes every cluster to give the same ${rate ? 'person-time' : 'number of people'} in each period. If they will differ, enter the harmonic mean (the number of clusters divided by the sum of 1/size), not the ordinary mean, which overstates power.` });
  return out;
}

/* ----------------------------------------------------------- the schedule --- */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = 86400000;
const dayText = (d) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
/** n months or weeks after a date; a month that is too short ends on its last day. */
function later(d, n, unit) {
  if (unit === 'weeks') return new Date(d.getTime() + n * 7 * DAY);
  const m = d.getUTCMonth() + n, y = d.getUTCFullYear() + Math.floor(m / 12), mm = ((m % 12) + 12) % 12;
  return new Date(Date.UTC(y, mm, Math.min(d.getUTCDate(), new Date(Date.UTC(y, mm + 1, 0)).getUTCDate())));
}
/** A date typed as 2027-04-01, or null. */
export function readDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? '').trim());
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] && d.getUTCFullYear() >= 1990 ? d : null;
}

/** The dates of T periods of `every` months or weeks: [{ from, to, text, short }]; month or week numbers without a start date, empty without a length. */
export function periodDates(T, { start = '', every = NaN, unit = 'months' } = {}) {
  const d0 = readDate(start), ok = whole(every) && every > 0 && every <= 60;
  return seq(T, (j) => {
    if (!ok) return { text: '', short: '' };
    if (d0) {
      const a = later(d0, j * every, unit), b = new Date(later(d0, (j + 1) * every, unit).getTime() - DAY);
      return { from: dayText(a), to: dayText(b), text: `${dayText(a)} to ${dayText(b)}`, short: a.getUTCDate() === 1 ? `${MONTHS[a.getUTCMonth()]} ${a.getUTCFullYear()}` : `${a.getUTCDate()} ${MONTHS[a.getUTCMonth()]} ${String(a.getUTCFullYear()).slice(2)}` };
    }
    const a = j * every + 1, b = (j + 1) * every, one = unit === 'weeks' ? 'week' : 'month';
    return { from: `the start of ${one} ${a}`, to: `the end of ${one} ${b}`, text: a === b ? `${one[0].toUpperCase()}${one.slice(1)} ${a}` : `${one[0].toUpperCase()}${one.slice(1)}s ${a} to ${b}`, short: a === b ? String(a) : `${a}\u2013${b}` };
  });
}

/** From the first day of the trial to the last, or how many months or weeks it lasts; empty without a length. */
export function spanText(periods, every, unit) {
  const a = periods[0], b = periods[periods.length - 1];
  return !a?.text ? '' : /^the start/.test(a.from) ? `${periods.length * every} ${unit}` : `${a.from} to ${b.to}`;
}

/** The schedule, one row for each period: [{ n, dates, event, on }] with `on` the clusters that have the intervention. */
export function scheduleRows(shape, sizes, periods = []) {
  const total = sizes.reduce((a, b) => a + b, 0);
  return seq(shape.T, (j) => {
    const s = shape.starts.indexOf(j), on = shape.starts.reduce((n, a, i) => n + (a <= j ? sizes[i] : 0), 0);
    const event = s >= 0 ? `Step ${s + 1}: ${count(sizes[s])} ${sizes[s] === 1 ? 'cluster switches' : 'clusters switch'}${shape.gap ? ' (not analysed in this period)' : ''}` : j < shape.before ? 'All without the intervention' : on === total ? 'All with the intervention' : 'No switch';
    return { n: j + 1, dates: periods[j]?.text || '', event, on, total };
  });
}

/** The roll-out as a figure: a row for each step, a column for each period, shaded once the clusters have the intervention. W: 640 for the page, 320 for a phone. */
export function rolloutSvg({ shape, sizes, periods = [] }, W = 640) {
  const { T, rows } = shape, small = W < 420, f = (x) => Math.round(x * 10) / 10;
  const names = sizes.map((n) => `${count(n)} ${n === 1 ? 'cluster' : 'clusters'}`);
  const L = Math.ceil(Math.max(textWidth('Period'), textWidth('Step 20') * 1.08, ...names.map(textWidth))) + 12, R = 3, cw = (W - L - R) / T, rh = 2 * LINE + 6;
  const heads = periods.map((p) => p.short || ''), wide = Math.max(0, ...heads.map(textWidth));
  const dated = heads.length === T && heads.every(Boolean) && wide + 5 <= cw, every = [1, 2, 5, 10, 20].find((k) => k * cw >= (T > 9 ? 19 : 11)) || T;
  const top = dated ? 2 * LINE + 8 : LINE + 8, out = [];
  const text = (x, y, t, more = '') => out.push(`<text x="${f(x)}" y="${f(y)}"${more}>${esc(t)}</text>`);
  text(0, FONT, 'Period', ' font-weight="bold"');
  seq(T, (j) => { if (j === 0 || (j + 1) % every === 0) text(L + cw * (j + 0.5), FONT, String(j + 1), ' text-anchor="middle" font-weight="bold"'); if (dated) text(L + cw * (j + 0.5), FONT + LINE, heads[j], ' text-anchor="middle"'); });
  if (dated) text(0, FONT + LINE, /^\d+(\u2013\d+)?$/.test(heads[0]) ? (/^W/.test(periods[0].text) ? 'Weeks' : 'Months') : small ? 'Starts' : 'Starts on');
  const fill = (v) => (v === null ? `url(#sw${W})` : v ? '#BFBFBF' : '#FFFFFF'), edge = cw < 8 ? 0.25 : 0.8; // many periods: thin lines, or they hide the shading
  rows.forEach((r, s) => {
    const y = top + s * rh;
    text(0, y + 16, `Step ${s + 1}`, ' font-weight="bold"'); text(0, y + 16 + LINE, names[s]);
    r.forEach((v, j) => out.push(`<rect x="${f(L + cw * j)}" y="${y}" width="${f(cw)}" height="${rh}" fill="${fill(v)}" stroke="#000" stroke-width="${edge}"/>`));
  });
  const keys = [[0, 'Without the intervention'], ...(shape.gap ? [[null, 'Not analysed']] : []), [1, 'With the intervention']];
  let x = 0, y = top + rows.length * rh + 14;
  for (const [v, t] of keys) {
    const w = 20 + textWidth(t) + 18;
    if (x && x + w - 18 > W) { x = 0; y += LINE + 4; }
    out.push(`<rect x="${f(x + 0.5)}" y="${y}" width="13" height="13" fill="${fill(v)}" stroke="#000" stroke-width="0.8"/>`); text(x + 20, y + 11.5, t);
    x += w;
  }
  const H = y + 20;
  // The pattern's id carries the width: the page and phone versions share a page, and a hidden one cannot lend its pattern.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Arial, Helvetica, sans-serif" font-size="${FONT}" fill="#000">`
    + `<defs><pattern id="sw${W}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#FFFFFF"/><line x1="0" y1="0" x2="0" y2="6" stroke="#8C8C8C" stroke-width="2.4"/></pattern></defs>`
    + `<rect width="100%" height="100%" fill="#fff"/>${out.join('')}</svg>`;
}
/** The figure in words, for screen readers. */
export const rolloutLabel = (shape, sizes) => `Roll-out over ${shape.T} periods. ${sizes.map((n, s) => `Step ${s + 1}, ${count(n)} ${n === 1 ? 'cluster' : 'clusters'}: with the intervention from period ${shape.starts[s] + 1}`).join('. ')}.`;

/* ------------------------------------------------------- the random order --- */

/** Clusters typed one to a line, each with its group after a comma or a tab; or names on one line, separated by commas. */
export function parseClusters(text) {
  const lines = String(text ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const cells = lines.length === 1 ? lines[0].split(/[\t,;]/).map((s) => [s]) : lines.map((l) => l.split(/\t|,/));
  const list = cells.map(([name, ...rest]) => ({ name: name.trim(), group: rest.map((s) => s.trim()).filter(Boolean).join(', ') })).filter((c) => c.name);
  const seen = new Set(), twice = new Set();
  for (const c of list) { const k = c.name.toLowerCase(); if (seen.has(k)) twice.add(c.name); seen.add(k); }
  const none = list.filter((c) => !c.group).length;
  const error = twice.size ? `Listed twice: ${andList([...twice])}.` : none && none < list.length ? `${none === 1 ? 'One cluster has' : `${none} clusters have`} no group: give every cluster a group, or none.` : null;
  return { list, error, grouped: list.length > 0 && !none };
}

/**
 * A random order for the clusters listed: each step gets as equal a number as the total allows, and as equal a
 * share of every group. Returns { steps: [[cluster]], sizes, groups: [{ name, counts }] }. The same list and
 * seed give the same order.
 */
export function orderClusters(list, steps, seed) {
  const rng = rngFrom(seed), sizes = spread(list.length, steps), room = sizes.slice(), out = sizes.map(() => []);
  const groups = [...new Set(list.map((c) => c.group))].map((name) => {
    const members = shuffle(list.filter((c) => c.group === name), rng), each = Math.floor(members.length / steps);
    seq(steps, (s) => { room[s] -= each; });
    return { name, members, each, left: members.length - each * steps };
  });
  for (const g of groups) {
    // Clusters left over after equal shares go to the steps with the most room, ties settled at random.
    const extra = new Set(shuffle(seq(steps, (s) => s), rng).sort((a, b) => room[b] - room[a]).slice(0, g.left));
    let next = 0;
    g.counts = seq(steps, (s) => { const n = g.each + (extra.has(s) ? 1 : 0); if (extra.has(s)) room[s] -= 1; for (let i = 0; i < n; i++) out[s].push(g.members[next++]); return n; });
  }
  const place = new Map(list.map((c, i) => [c, i]));
  out.forEach((xs) => xs.sort((a, b) => place.get(a) - place.get(b)));
  return { steps: out, sizes, groups: groups.map(({ name, counts }) => ({ name, counts })) };
}

/** How the order will be drawn (CONSORT extension, items 8 to 10). */
export function orderText({ clusters, steps, groups = [], app = 'this app', seed = null }) {
  return `The order in which the ${count(clusters)} clusters switch will be drawn at random with ${app}${seed === null ? '' : ` (seed ${seed})`}, ${steps} steps being as equal in size as the number of clusters allows${groups.length ? `, stratified by [INSERT: what the groups are] (${groups.join('; ')})` : ''}. [INSERT: name or role], who has no part in recruiting the clusters or measuring the outcomes, will draw it after every cluster has agreed to take part, and will tell each cluster its date only [INSERT: how long] before it switches.`;
}

/* ------------------------------------------------------------- Word files --- */

const GREY = 'D9D9D9';
/** The plan as blocks for a Word file. sens and parallel as sensitivity() and parallelNeeds() give them; refs: the references as text. */
export function steppedBlocks({ q, plan, words = {}, periods = [], sens = null, parallel = null, title = '', refs = [] }) {
  const { shape, sizes } = plan, o = q.outcome, rate = o.kind === 'rate', dated = periods.some((p) => p.text), named = shape.T <= 6;
  const src = '[INSERT: source]', row = (a, b, c = src) => [a, b, c];
  const cells = (r) => r.map((v) => (v === null ? { text: named ? 'Not analysed' : '\u2013' } : v ? { text: named ? 'Intervention' : '1', fill: GREY } : { text: named ? 'Control' : '0' }));
  const base = o.kind === 'prop' ? [row('Proportion without the intervention', pct(o.p0)), row('Proportion with the intervention', pct(o.p1), '[INSERT: why this difference matters]')]
    : o.kind === 'mean' ? [row('Standard deviation', sig(o.sd, 4)), row('Difference to detect', sig(o.diff, 4), '[INSERT: why this difference matters]')]
      : [row('Rate without the intervention', rateText(o.r0, words)), row('Rate with the intervention', rateText(o.r1, words), '[INSERT: why this difference matters]')];
  return [
    { kind: 'title', text: 'Stepped-wedge trial: sample size and schedule' },
    ...(title ? [{ kind: 'p', text: title, bold: true }] : []),
    { kind: 'h1', text: 'Design' },
    { kind: 'p', text: designText(q, plan, words) },
    { kind: 'p', text: 'Table 1. The roll-out', bold: true, keep: true },
    { kind: 'table', columns: ['Step', ...seq(shape.T, (j) => (named ? `Period ${j + 1}` : String(j + 1)))], widths: [named ? 1.3 : 2.6, ...Array(shape.T).fill(1)], rows: shape.rows.map((r, s) => [{ lead: `Step ${s + 1}`, text: `${count(sizes[s])} ${sizes[s] === 1 ? 'cluster' : 'clusters'}` }, ...cells(r)]) },
    ...(named ? [] : [{ kind: 'p', text: `0: without the intervention. 1: with the intervention.${shape.gap ? ' \u2013: not analysed.' : ''}` }]),
    { kind: 'p', text: 'Table 2. The schedule', bold: true, keep: true },
    { kind: 'table', columns: ['Period', ...(dated ? ['Dates'] : []), 'What happens', 'Clusters with the intervention'], widths: dated ? [0.7, 2.1, 2.4, 1.3] : [0.7, 3, 1.4], rows: scheduleRows(shape, sizes, periods).map((r) => [String(r.n), ...(dated ? [r.dates] : []), r.event, `${count(r.on)} of ${count(r.total)}`]) },
    { kind: 'h1', text: 'Sample size' },
    { kind: 'p', text: sizeText(q, plan, words) },
    { kind: 'p', text: 'Table 3. What the calculation assumes', bold: true, keep: true },
    { kind: 'table', columns: ['Assumption', 'Value', 'Source or reason'], widths: [2.2, 1.6, 2.4], rows: [
      ...base,
      rate ? row('Coefficient of variation between clusters', sig(o.k, 3)) : row(`ICC within a period${o.kind === 'prop' ? ' (proportion scale)' : ''}`, sig(o.icc, 3)),
      row('Cluster autocorrelation', `${sig(q.cac, 3)}${q.fade ? ', fading with each period' : ', the same between any two periods'}`),
      ...(q.same && !rate ? [row('Individual autocorrelation', sig(q.iac, 3))] : []),
      row(rate ? 'Person-years in each cluster in each period' : 'People in each cluster in each period', amount(plan.m), '[INSERT: why this number is feasible]'),
      row('Significance level and power', `${sig(100 * q.alpha, 2)}%, two-sided; ${powerPct(plan.power)}`, 'Set by the investigators'),
    ] },
    ...(sens ? [
      { kind: 'p', text: 'Table 4. Power if the correlations are not as assumed', bold: true, keep: true },
      { kind: 'table', columns: [rate ? 'Coefficient of variation' : 'ICC', ...sens.cacs.map((c) => `Autocorrelation ${sig(c, 2)}`)], rows: sens.power.map((ps, i) => [sig(sens.bases[i], 2), ...ps.map(powerPct)]) },
    ] : []),
    ...(parallel ? [
      { kind: 'p', text: `Table ${sens ? 5 : 4}. Other designs with ${pct(q.power)} power and as many people in each cluster and round`, bold: true, keep: true },
      { kind: 'table', columns: ['Design', 'Clusters', 'Rounds', rate ? 'Person-years' : 'Measurements'], widths: [3, 1, 1, 1.3], rows: parallel.map((p) => [p.name, p.clusters ? count(p.clusters) : `Over ${count(MOST_CLUSTERS)}`, String(p.rounds), p.measurements ? count(p.measurements) : '\u2013']) },
      { kind: 'p', text: 'Why this design was chosen: [INSERT: such as a roll-out that has to be staged because of staff or supplies, or clusters that would join only if all receive the intervention].' },
    ] : []),
    { kind: 'h1', text: 'Randomisation' },
    { kind: 'p', text: orderText({ clusters: plan.clusters, steps: shape.steps, groups: words.groups || [], app: words.app }) },
    { kind: 'h1', text: 'Analysis' },
    { kind: 'p', text: analysisText(q, plan) },
    ...(refs.length ? [{ kind: 'h1', text: 'References' }, ...refs.map((text) => ({ kind: 'bullet', text }))] : []),
  ];
}

/** The order drawn, as blocks for a Word file to keep away from the clusters and the field team. */
export function orderBlocks({ order, shape, periods = [], seed, app = 'this app', title = '', made = '' }) {
  const n = order.sizes.reduce((a, b) => a + b, 0), grouped = order.groups.length > 1 || order.groups[0]?.name;
  return [
    { kind: 'title', text: 'Order in which the clusters switch' },
    ...(title ? [{ kind: 'p', text: title, bold: true }] : []),
    { kind: 'p', text: 'Confidential. Keep this list away from the clusters, and from those who recruit participants or measure outcomes, until each cluster is due to be told its date.', bold: true },
    { kind: 'table', columns: ['Step', 'Switches on', 'Clusters'], widths: [0.8, 1.6, 4], rows: order.steps.map((xs, s) => [`Step ${s + 1}`, periods[shape.starts[s]]?.from || `Start of period ${shape.starts[s] + 1}`, xs.map((c) => (grouped ? `${c.name} (${c.group})` : c.name)).join('\n')]) },
    { kind: 'p', text: `${count(n)} clusters, drawn with ${app}, seed ${seed}${made ? `, on ${made}` : ''}. The same list, in the same order and with the same seed, gives this result again.` },
    { kind: 'sign', text: 'Drawn by: ______________________________      Date: ____________________' },
  ];
}

/* ------------------------------------------------------ a published design --- */

/** SMARThealth India as Peiris and colleagues (2019) planned it, in the form the fields take: more than 90% power, with the ICC taken to be the same between periods as within them. */
export const SMARTHEALTH = { find: 'power', kind: 'prop', p0: '39', p1: '45', steps: '3', clusters: '18', m: '150', icc: '0.03', cac: '1', alpha: '5', power: '90', nr: '0', unit: 'primary health centres', every: '6', period: 'months' };
