/* Selecting a sample and allocating participants, from a seed anyone can re-enter to get the same
 * list again.
 *
 * Sampling: simple random sampling without replacement (Floyd's algorithm), systematic sampling with
 * a fractional interval (exactly n units, evenly spaced, from a random start), stratified sampling with
 * proportional or equal allocation (largest remainders), and clusters selected with probability
 * proportional to size by the systematic method of the EPI cluster survey (Bennett and colleagues 1991).
 * Randomisation: simple, permuted blocks of fixed or randomly varied sizes, and stratified blocks
 * (Altman and Bland 1999; Schulz and Grimes 2002).
 */
import { mulberry32 } from './random.js';

/** A generator from a whole-number seed. */
export const rngFrom = (seed) => mulberry32(Number(seed) >>> 0);
/** A uniform whole number from 1 to k. */
const pickInt = (rng, k) => 1 + Math.floor(rng() * k);

/** Simple random sample of n of the numbers 1..N, without replacement, in ascending order. */
export function simpleRandom(N, n, rng) {
  if (!(Number.isInteger(N) && Number.isInteger(n) && n >= 0 && n <= N)) throw new Error('Need whole numbers with 0 <= n <= N.');
  const chosen = new Set();
  for (let j = N - n + 1; j <= N; j++) {
    const t = pickInt(rng, j);
    chosen.add(chosen.has(t) ? j : t);
  }
  return [...chosen].sort((a, b) => a - b);
}

/**
 * Systematic sample of n of 1..N with the fractional interval k = N / n: a random start r in [0, k),
 * then units floor(r + i k) + 1 for i = 0..n - 1. Exactly n units, every unit with chance n / N.
 */
export function systematic(N, n, rng) {
  if (!(Number.isInteger(N) && Number.isInteger(n) && n >= 1 && n <= N)) throw new Error('Need whole numbers with 1 <= n <= N.');
  const k = N / n, r = rng() * k;
  return { k, start: r, units: Array.from({ length: n }, (_, i) => Math.floor(r + i * k) + 1) };
}

/**
 * Sample sizes for strata [{ label, size }]: proportional to size (largest remainders, so the total is
 * exactly n) or equal. No stratum gets more than its size.
 */
export function allocateStrata(strata, n, method = 'proportional') {
  const N = strata.reduce((s, x) => s + x.size, 0);
  if (n > N) throw new Error('The sample is larger than the population.');
  const want = strata.map((x) => (method === 'equal' ? n / strata.length : (n * x.size) / N));
  const out = want.map((w, i) => Math.min(Math.floor(w), strata[i].size));
  let left = n - out.reduce((a, b) => a + b, 0);
  const order = want.map((w, i) => [w - Math.floor(w), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  while (left > 0) {
    let moved = false;
    for (const [, i] of order) { if (left > 0 && out[i] < strata[i].size) { out[i] += 1; left -= 1; moved = true; } }
    if (!moved) break;
  }
  return strata.map((x, i) => ({ ...x, n: out[i] }));
}

/**
 * Clusters [{ label, size }] selected with probability proportional to size, by the systematic method:
 * sampling interval SI = total / m, a random start RS above 0 and at most SI (or the one given), and
 * selection points RS, RS + SI, ...; the cluster whose cumulative size first reaches a point is
 * selected. A start drawn evenly over (0, SI] gives every person the same chance, 1 / SI, of being a
 * selection point, so each cluster is expected to be hit m x size / total times. A cluster larger than
 * SI can be hit more than once (hits).
 */
export function ppsSystematic(clusters, m, rng, { start = null } = {}) {
  const total = clusters.reduce((s, c) => s + c.size, 0);
  if (!(m >= 1 && m <= clusters.length)) throw new Error('Choose between 1 and the number of clusters.');
  const si = total / m;
  const rs = start ?? si * (1 - rng());
  const points = Array.from({ length: m }, (_, j) => rs + j * si);
  let cum = 0;
  const rows = clusters.map((c) => { const from = cum; cum += c.size; return { ...c, from, cum, hits: 0, points: [] }; });
  let i = 0;
  for (const p of points) {
    while (i < rows.length - 1 && rows[i].cum < p) i += 1;
    rows[i].hits += 1; rows[i].points.push(p);
  }
  return { total, si, rs, points, rows, selected: rows.filter((r) => r.hits > 0) };
}

/** Shuffle in place (Fisher-Yates). */
export function shuffle(a, rng) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/**
 * Allocation list for n participants to arms [{ name, ratio }].
 * method 'simple': each participant drawn independently with chance ratio / sum of ratios.
 * method 'blocks': permuted blocks; sizes are multiples of the sum of ratios, chosen at random among
 * `blockSizes` for each block; the last block is used in full (the list may run past n; extra rows
 * are marked spare).
 * Returns rows [{ seq, block, blockSize, arm, spare }].
 */
export function allocationList(n, arms, rng, { method = 'blocks', blockSizes = [4] } = {}) {
  const unit = arms.reduce((s, a) => s + a.ratio, 0);
  if (!(n >= 1) || !arms.length || arms.some((a) => !(Number.isInteger(a.ratio) && a.ratio >= 1))) throw new Error('Need at least one participant and whole-number ratios.');
  const rows = [];
  if (method === 'simple') {
    for (let seq = 1; seq <= n; seq++) {
      let u = rng() * unit, k = 0;
      while (u >= arms[k].ratio) { u -= arms[k].ratio; k += 1; }
      rows.push({ seq, block: null, blockSize: null, arm: arms[k].name, spare: false });
    }
    return rows;
  }
  const sizes = blockSizes.filter((b) => Number.isInteger(b) && b > 0 && b % unit === 0);
  if (!sizes.length) throw new Error(`Block sizes must be multiples of ${unit}, the sum of the ratios.`);
  let block = 0;
  while (rows.length < n) {
    block += 1;
    const size = sizes[Math.floor(rng() * sizes.length)];
    const content = arms.flatMap((a) => Array(a.ratio * (size / unit)).fill(a.name));
    for (const arm of shuffle(content, rng)) rows.push({ seq: rows.length + 1, block, blockSize: size, arm, spare: rows.length + 1 > n });
  }
  return rows;
}

/** Separate allocation lists for each stratum, from one seed. */
export function stratifiedLists(strata, perStratum, arms, rng, opts) {
  return strata.map((label) => ({ label, rows: allocationList(perStratum, arms, rng, opts) }));
}

/** Counts by arm, ignoring spare rows. */
export function armCounts(rows, arms) {
  const c = Object.fromEntries(arms.map((a) => [a.name, 0]));
  for (const r of rows) if (!r.spare) c[r.arm] += 1;
  return c;
}

/** A seed for a new list: from the browser's cryptographic generator when it has one. */
export function newSeed() {
  try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % 1000000; } catch { return Math.floor(Math.random() * 1000000); }
}
