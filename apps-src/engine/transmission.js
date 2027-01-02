/* How an infection spreads through a population, and what it takes to stop it: the herd immunity threshold, the size of an
 * epidemic, a model with and without a control measure, growth and the reproduction number, attack rates among contacts.
 * Checked against SciPy, statsmodels and deSolve (tests/ref/transmission.json). No DOM here.
 *
 * In these formulas people mix evenly. Real villages do not, and the pages say so. */
import { brent } from './special.js';
import { studentT } from './dist.js';
import { proportion, twoByTwo } from './epi.js';

/** The share that has to be immune for each case to infect one other on average. */
export const herdThreshold = (r0) => (r0 > 1 ? 1 - 1 / r0 : 0);
/** The share that is immune: `prior` already, and of the others those vaccinated for whom the vaccine works. */
export const shareImmune = ({ prior = 0, coverage = 0, ve = 1 }) => prior + (1 - prior) * coverage * ve;
/** The coverage that reaches the threshold. Above 1 no coverage is enough with this vaccine; 0 means that none is needed. */
export const coverageNeeded = ({ r0, prior = 0, ve = 1 }) => Math.max(0, herdThreshold(r0) - prior) / ((1 - prior) * ve);

/** The share of the susceptible who are infected before an epidemic ends by itself, when each case at first infects R others:
 * z = 1 - exp(-R z) (Kermack and McKendrick 1927). It lies above the threshold 1 - 1/R. */
export const finalSize = (R) => (R > 1 ? brent((z) => z - 1 + Math.exp(-R * z), 1 - 1 / R, 1) : 0);

/** The chance that `seeds` cases start no large outbreak. k says how unequal cases are: with a small k most infect nobody and a few
 * infect many (negative binomial, Lloyd-Smith 2005); k = 1 fits a model whose infectious period has an exponential length. */
export function chanceOfNone(R, seeds = 1, k = 1) {
  if (!(R > 1)) return 1;
  const g = (q) => (Number.isFinite(k) ? (1 + (R * (1 - q)) / k) ** -k : Math.exp(-R * (1 - q)));
  const q = k === 1 ? 1 / R : brent((x) => g(x) - x, 0, 1 - 1e-9);
  return q ** seeds;
}

/* ---------------------------------------------------------- the model --- */
/** SEIR model of an epidemic in a closed population: susceptible, infected but not yet infectious, infectious, and no longer so.
 * latent, infectious: mean days; latent may be 0. immune: share at the start; seeds: infectious people on day 0.
 * measure: { from, to, cut } lowers the contacts by the share `cut` from day `from` up to day `to` (left out: for good).
 * It ends when less than half a person is infected, or after `most` days. Runge-Kutta of the fourth order, with steps small
 * beside every rate. Returns one value for each day: new infections, people infectious, and everybody infected so far. */
export function epidemic({ n, r0, latent, infectious, immune = 0, seeds = 1, measure = null, most = 1095 }) {
  const gamma = 1 / infectious, sigma = latent > 0 ? 1 / latent : 0, beta0 = r0 * gamma, perDay = Math.max(20, Math.ceil(20 * Math.max(beta0, sigma, gamma))), h = 1 / perDay;
  const flow = (b, S, E, I) => { const inf = (b * S * I) / n, on = sigma ? sigma * E : inf; return [-inf, sigma ? inf - on : 0, on - gamma * I]; };
  let S = Math.max(0, n * (1 - immune) - seeds), E = 0, I = seeds;
  const start = S + seeds, cases = [seeds], ill = [I], total = [seeds];
  let day = 0;
  while (day < most && E + I >= 0.5) {
    const on = measure && day >= measure.from && !(day >= measure.to), b = beta0 * (on ? 1 - measure.cut : 1), before = S;
    for (let i = 0; i < perDay; i++) {
      const a = flow(b, S, E, I);
      const c = flow(b, S + (h / 2) * a[0], E + (h / 2) * a[1], I + (h / 2) * a[2]);
      const d = flow(b, S + (h / 2) * c[0], E + (h / 2) * c[1], I + (h / 2) * c[2]);
      const e = flow(b, S + h * d[0], E + h * d[1], I + h * d[2]);
      S += (h / 6) * (a[0] + 2 * c[0] + 2 * d[0] + e[0]); E += (h / 6) * (a[1] + 2 * c[1] + 2 * d[1] + e[1]); I += (h / 6) * (a[2] + 2 * c[2] + 2 * d[2] + e[2]);
    }
    day++;
    cases.push(before - S); ill.push(I); total.push(start - S);
  }
  const top = (xs, from = 0) => xs.reduce((best, v, i) => (i >= from && v > best.n ? { day: i, n: v } : best), { day: 0, n: 0 });
  return { days: day, over: E + I < 0.5, cases, ill, total, infected: start - S, susceptible: start, share: (start - S) / start, peak: top(cases, 1), peakIll: top(ill) };
}

/** Beds in use each day, when the share `severe` of the infected needs one for `stay` days, `delay` days after the infection. */
export function bedsNeeded(cases, { severe, stay, delay = 0 }) {
  const out = Array.from({ length: cases.length + delay + stay }, (_, t) => { let s = 0; for (let i = Math.max(0, t - delay - stay + 1); i <= t - delay && i < cases.length; i++) s += cases[i]; return severe * s; });
  return { beds: out, peak: out.reduce((b, v, day) => (v > b.n ? { day, n: v } : b), { day: 0, n: 0 }) };
}

/* ------------------------------------------------------------- growth --- */
/** Growth of counts over time: Poisson regression, count = exp(a + r t). When the counts scatter more than a Poisson's the errors
 * are widened (quasi-Poisson), and the interval uses t with n - 2 degrees of freedom. step: days between two counts. */
export function growthRate(counts, { step = 1, conf = 0.95 } = {}) {
  const n = counts.length, sum = counts.reduce((s, v) => s + v, 0);
  if (n < 3 || !(sum > 0) || counts.filter((v) => v > 0).length < 2) return null;
  const t = counts.map((_, i) => i * step), mid = t.reduce((s, v) => s + v, 0) / n, x = t.map((v) => v - mid);
  let a = Math.log(sum / n), r = 0;
  for (let it = 0; it < 200; it++) {
    const mu = x.map((v) => Math.exp(a + r * v)), g0 = counts.reduce((s, y, i) => s + y - mu[i], 0), g1 = counts.reduce((s, y, i) => s + (y - mu[i]) * x[i], 0);
    const w0 = mu.reduce((s, m) => s + m, 0), w1 = mu.reduce((s, m, i) => s + m * x[i], 0), w2 = mu.reduce((s, m, i) => s + m * x[i] * x[i], 0), det = w0 * w2 - w1 * w1;
    let da = (w2 * g0 - w1 * g1) / det, dr = (w0 * g1 - w1 * g0) / det;
    const big = Math.max(Math.abs(da), Math.abs(dr) * (x[n - 1] || 1)); // steep series need short steps at first
    if (big > 1) { da /= big; dr /= big; }
    a += da; r += dr;
    if (Math.abs(da) < 1e-13 && Math.abs(dr) < 1e-13) break;
  }
  const fitted = x.map((v) => Math.exp(a + r * v)), pearson = counts.reduce((s, y, i) => s + (y - fitted[i]) ** 2 / fitted[i], 0), phi = pearson / (n - 2);
  const w0 = fitted.reduce((s, m) => s + m, 0), w1 = fitted.reduce((s, m, i) => s + m * x[i], 0), w2 = fitted.reduce((s, m, i) => s + m * x[i] * x[i], 0);
  const se = Math.sqrt((Math.max(1, phi) * w0) / (w0 * w2 - w1 * w1)), q = studentT.isf((1 - conf) / 2, n - 2);
  return { r, se, ci: [r - q * se, r + q * se], phi, df: n - 2, fitted, times: t };
}
/** Days in which the number doubles; negative for a halving time. */
export const doublingTime = (r) => Math.LN2 / r;
/** The number of people one case infects, from the growth rate and the mean latent and infectious periods of the SEIR model
 * (Wallinga and Lipsitch 2007). Not defined for a fall that is faster than these periods allow. */
export const numberFromGrowth = (r, latent, infectious) => (r > -1 / Math.max(latent, infectious) ? (1 + r * latent) * (1 + r * infectious) : NaN);

/* ----------------------------------------------------------- contacts --- */
/** Secondary attack rates: new cases among the susceptible contacts. groups: [{ name, cases, contacts }]; the first is compared with. */
export function contactRates(groups) {
  const [base] = groups;
  return groups.map((g, i) => {
    const p = proportion(g.cases, g.contacts);
    if (!i || !base.contacts) return { ...g, rate: p.p, ci: p.ci, ratio: null };
    const t = twoByTwo([[g.cases, g.contacts - g.cases], [base.cases, base.contacts - base.cases]], { design: 'cohort' });
    return { ...g, rate: p.p, ci: p.ci, ratio: { est: t.rr.est, ci: t.rr[t.rr.auto], auto: t.rr.auto } };
  });
}
