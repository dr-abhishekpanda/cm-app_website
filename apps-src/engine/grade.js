/* The certainty of evidence, by GRADE: absolute effects from a relative effect and a baseline risk, hints
 * for each reason to rate down or up, the rating, a plain statement of what the evidence shows, and the
 * summary of findings table. The hints follow GRADE's guidance; the rating is always the reader's. */
import { andList, count, fixed, parseNumber } from './format.js';
import { twoProportions } from './samplesize.js';

const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const str = (x) => (typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '');
const has = (x) => str(x).trim() !== '';
const num = (x) => (has(x) ? parseNumber(str(x)) : NaN);
const ok = Number.isFinite;

/** Kinds of estimate: `ratio` on a log scale, `risk` when a baseline risk turns it into an absolute effect, `none` when the studies were not pooled. */
export const MEASURES = {
  RR: { label: 'Risk ratio (RR)', name: 'RR', ratio: true, risk: true }, OR: { label: 'Odds ratio (OR)', name: 'OR', ratio: true, risk: true }, HR: { label: 'Hazard ratio (HR)', name: 'HR', ratio: true, risk: true },
  RD: { label: 'Risk difference', name: 'Risk difference', risk: true, abs: true }, MD: { label: 'Mean difference (MD)', name: 'MD', cont: true }, SMD: { label: 'Standardised mean difference (SMD)', name: 'SMD', cont: true },
  PR: { label: 'Prevalence, incidence or another risk', name: 'Risk', alone: true, abs: true },
  NONE: { label: 'None: the results were not pooled', name: '', none: true },
};
export const PER = [100, 1000, 10000, 100000];
/** Where the rating starts. */
export const DESIGNS = [
  { id: 'rct', label: 'Randomised trials', start: 4, name: 'randomised trials', one: 'randomised trial' },
  { id: 'nrsi', label: 'Non-randomised studies of an effect', start: 2, up: true, name: 'non-randomised studies', one: 'non-randomised study' },
  { id: 'robins', label: 'Non-randomised studies of an effect, judged with ROBINS-I', start: 4, up: true, deep: true, name: 'non-randomised studies', one: 'non-randomised study' },
  { id: 'prog', label: 'Cohort studies of a factor that predicts the outcome', start: 4, up: true, name: 'cohort studies', one: 'cohort study' },
  { id: 'freq', label: 'Cohort or cross-sectional studies, for a risk or prevalence', start: 4, name: 'observational studies', one: 'observational study' },
];
export const CERTAINTY = [null, 'Very low', 'Low', 'Moderate', 'High'];
export const MEANING = [null, 'The true effect is likely to be quite different from the estimate.', 'The true effect may be quite different from the estimate.', 'The true effect is probably close to the estimate, but it could be quite different.', 'The true effect is very likely close to the estimate.'];
export const DOWN = [
  { id: 'rob', name: 'Risk of bias', ask: 'How much of the evidence, by weight, comes from studies at high risk of bias? Do their results differ from those of the better studies?' },
  { id: 'inc', name: 'Inconsistency', ask: 'How far apart are the study estimates, how little do their intervals overlap, and do they fall on both sides of the smallest difference that matters? Is there no credible explanation?' },
  { id: 'ind', name: 'Indirectness', ask: 'Do the people, the intervention, the comparison or the outcome differ from your question, in a way that could change the effect?' },
  { id: 'imp', name: 'Imprecision', ask: 'Does the confidence interval cross the smallest difference that matters, or no effect? Are there few people or events?' },
  { id: 'pub', name: 'Publication bias', ask: 'Are the studies small and paid for by industry? Is the funnel plot lopsided, with ten studies or more? Are registered studies missing?' },
];
export const UP = [
  { id: 'large', name: 'Large effect', ask: 'One level for a risk at least doubled or halved; two for a risk at least five times higher or lower.', max: 2 },
  { id: 'dose', name: 'Dose-response', ask: 'Does the effect grow with the dose or the exposure?', max: 1 },
  { id: 'conf', name: 'Confounding against the effect', ask: 'Would all likely confounding or bias have made the effect look smaller than it is, or hidden it?', max: 1 },
];
export const designOf = (o) => DESIGNS.find((d) => d.id === obj(o).design) || DESIGNS[0];
export const measureOf = (o) => (MEASURES[obj(o).measure] ? o.measure : 'RR');
const levelsDown = (id, d) => (id === 'pub' ? 1 : (id === 'rob' && d.deep) || id === 'imp' ? 3 : 2);
/** How many levels each reason can take off for this kind of study. */
export const maxDown = (id, o) => levelsDown(id, designOf(o));

/** Reads an outcome as typed: numbers, what is missing or wrong, and the absolute effect if it can be worked out. */
export function readOutcome(o = {}) {
  const m = measureOf(o), M = MEASURES[m], per = PER.includes(Number(o.per)) ? Number(o.per) : 1000, d = designOf(o);
  const v = { est: num(o.est), lo: num(o.lo), hi: num(o.hi), base: num(o.base), mid: num(o.mid), studies: num(o.studies), people: num(o.people) }, errors = [];
  const typed = M.none ? [] : ['est', 'lo', 'hi'].filter((k) => has(o[k]));
  const read = [['est', 'the estimate', !M.none], ['lo', 'the lower limit', !M.none], ['hi', 'the upper limit', !M.none], ['base', 'the baseline risk', M.risk], ['mid', 'the smallest difference that matters', !M.none && !M.alone], ['studies', 'the number of studies', true], ['people', 'the number of participants', true]].filter((x) => x[2]);
  for (const [k, t] of read) if (has(o[k]) && !ok(v[k])) errors.push(`Enter a number for ${t}.`);
  if (typed.length === 3 && [v.est, v.lo, v.hi].every(ok)) {
    if (M.ratio && !(v.est > 0 && v.lo > 0 && v.hi > 0)) errors.push('A ratio and its limits must be above zero.');
    else if (!(v.lo <= v.est && v.est <= v.hi)) errors.push('The estimate must lie between its lower and upper limits.');
    if (M.alone && (v.lo < 0 || v.hi > per)) errors.push(`A risk lies between 0 and ${count(per)} per ${count(per)}.`);
  }
  if (M.risk && ok(v.base) && !(v.base >= 0 && v.base <= per)) errors.push(`The baseline risk lies between 0 and ${count(per)} per ${count(per)}.`);
  if (!M.none && !M.alone && ok(v.mid) && v.mid <= 0) errors.push('The smallest difference that matters must be above zero.');
  for (const k of ['studies', 'people']) if (ok(v[k]) && !(Number.isInteger(v[k]) && v[k] >= 1)) errors.push(`The number of ${k === 'people' ? 'participants' : 'studies'} must be a whole number.`);
  const full = typed.length === 3 && !errors.length;
  return { ...v, m, M, per, d, errors, full, abs: full && M.risk && ok(v.base) ? absolute({ measure: m, est: v.est, lo: v.lo, hi: v.hi, base: v.base, per }) : null };
}

/** The risk with the intervention, for one relative effect and one baseline risk, both as proportions. */
export function riskWith(measure, effect, p0) {
  if (measure === 'RR') return p0 * effect;
  if (measure === 'OR') return (effect * p0) / (1 - p0 + effect * p0);
  if (measure === 'HR') return p0 >= 1 ? 1 : 1 - (1 - p0) ** effect; // 1 - exp(HR x ln(1 - p0))
  return p0 + effect; // a risk difference
}
/** The absolute effect per 100, 1,000 or more: { base, risk, lo, hi } with the intervention, { diff, dlo, dhi } as differences, and `over` if a risk passes 100%. */
export function absolute({ measure, est, lo, hi, base, per = 1000 }) {
  const p0 = base / per, k = measure === 'RD' ? 1 / per : 1, raw = [est, lo, hi].map((e) => riskWith(measure, e * k, p0)), at = raw.map((p) => Math.min(1, Math.max(0, p)) * per);
  return { base, risk: at[0], lo: at[1], hi: at[2], diff: at[0] - base, dlo: at[1] - base, dhi: at[2] - base, over: raw.some((p) => p > 1 + 1e-9 || p < -1e-9), per };
}

/* Risks are shown as whole numbers, with a decimal when they are small. */
export const showRisk = (x) => { const a = Math.abs(x); return a >= 10 || a < 1e-9 ? count(Math.round(x)) : fixed(x, a < 1 ? 2 : 1); };
const more = (x) => `${showRisk(Math.abs(x))} ${x < 0 ? 'fewer' : 'more'}`;
const isNil = (x) => showRisk(Math.abs(x)) === '0';
/** "24 fewer per 1,000 (from 90 fewer to 63 more)". */
export function diffText(a) {
  const side = (x) => (isNil(x) ? 'no difference' : more(x)), head = isNil(a.diff) ? `no difference per ${count(a.per)}` : `${more(a.diff)} per ${count(a.per)}`;
  return `${head} (from ${side(a.dlo)} to ${side(a.dhi)})`;
}
/** A number as it was typed, with a proper minus sign; "0.70" keeps its zero. */
const shown = (o, k, v) => (/^-?\d+(\.\d+)?$/.test(str(o[k]).trim()) ? (/\d{4}/.test(str(o[k]).split('.')[0]) ? count(v) : str(o[k]).trim()).replace('-', '\u2212') : Number.isInteger(v) ? count(v) : fixed(v, 2));
/** The effect in two parts: { head: "RR 0.84", ci: "0.60 to 1.17" }. */
export function effectParts(o, r = readOutcome(o)) {
  if (!r.full) return null;
  const unit = r.M.cont ? (r.m === 'MD' && has(o.unit) ? ` ${str(o.unit).trim()}` : '') : r.M.abs ? ` per ${count(r.per)}` : '', at = (k) => shown(o, k, r[k]);
  return { head: `${r.M.alone ? '' : `${r.M.name} `}${at('est')}${unit}`, ci: `${at('lo')} to ${at('hi')}` };
}

/* ---------------------------------------------------------------- hints --- */

/** People needed by one trial with 80% power to find a relative reduction of 25% (the optimal information size). */
export function ois(base, per, rrr = 0.25) {
  const p2 = base / per, p1 = p2 * (1 - rrr);
  return p2 > 0 && p2 < 1 ? 2 * Math.ceil(twoProportions({ p1, p2 }).n1) : NaN;
}
/** What the numbers say about imprecision: { levels: a suggestion, text }. */
export function imprecisionHint(o, r = readOutcome(o)) {
  if (r.M.none) return ok(r.people) ? (r.people <= 400 ? { levels: 1, text: `Without a pooled estimate, look at the total: ${count(r.people)} people, and 400 or fewer is a concern. Consider one level.` } : { levels: null, text: 'Without a pooled estimate, look at the largest studies: do their intervals include both no effect and effects that matter?' }) : null;
  if (!r.full || r.M.alone) return null;
  const T = ok(r.mid) ? r.mid : 0, [d, lo, hi] = r.abs ? [r.abs.diff, r.abs.dlo, r.abs.dhi] : r.M.risk ? (r.m === 'RD' ? [r.est, r.lo, r.hi] : [Math.log(r.est), Math.log(r.lo), Math.log(r.hi)]) : [r.est, r.lo, r.hi];
  const unit = r.abs || r.m === 'RD' ? ` per ${count(r.per)}` : r.m === 'MD' && has(o.unit) ? ` ${str(o.unit).trim()}` : '';
  if (T && r.M.risk && !r.abs && r.m !== 'RD') return { levels: null, text: 'Give the baseline risk, and the smallest difference that matters can be used.' };
  const cross = (t) => lo < t && hi > t, big = Math.abs(d) >= T;
  if (T) {
    const n = [cross(-T), cross(T)].filter(Boolean).length, target = big ? 'the effect is large enough to matter' : 'there is little or no difference';
    if (n === 2) return { levels: 2, text: `The interval runs from an important decrease to an important increase (${shown(o, 'mid', T)}${unit} either way). Consider two levels, or three.` };
    if (n === 1) return { levels: 1, text: `The estimate suggests that ${target}, but the interval crosses the smallest difference that matters (${shown(o, 'mid', T)}${unit}). Consider one level, or two if it goes far beyond.` };
  } else if (cross(0)) return { levels: 1, text: 'The interval includes no effect. Consider one level, or two if it also includes effects that matter in both directions.' };
  if (r.abs && ok(r.people)) {
    const N = ois(r.base, r.per);
    if (ok(N) && r.people < N && (r.M.ratio ? r.est <= 0.75 || r.est >= 1.33 : false)) return { levels: 1, text: `The interval lies on one side of ${T ? 'the smallest difference that matters' : 'no effect'}, but the effect is large and rests on ${count(r.people)} people, ${r.people < N / 2 ? 'far ' : ''}fewer than the ${count(N)} that one trial would need to find a 25% relative reduction. Consider one level${r.people < N / 2 ? ', or two' : ''}.` };
  }
  if (T && !big) return { levels: 0, text: `The whole interval is smaller than the smallest difference that matters (${shown(o, 'mid', T)}${unit}), which supports little or no difference.` };
  return { levels: 0, text: `The interval lies wholly on one side of ${T ? `the smallest difference that matters (${shown(o, 'mid', T)}${unit})` : 'no effect'}.` };
}
/** Whether the effect is large enough to rate up. An odds ratio or a hazard ratio is turned into a risk ratio when the baseline risk is known. */
export function largeHint(o, r = readOutcome(o)) {
  if (!r.full || !r.M.ratio) return null;
  const rr = (e) => (r.m === 'RR' || !r.abs || r.base <= 0 ? e : riskWith(r.m, e, r.base / r.per) / (r.base / r.per)), fold = (e) => Math.max(rr(e), 1 / rr(e));
  const f = fold(r.est), near = r.est >= 1 ? r.lo : r.hi, crosses = r.lo < 1 && r.hi > 1, far = crosses ? 1 : fold(near), way = r.est >= 1 ? 'higher' : 'lower';
  if (crosses || f < 2 - 1e-9) return { levels: 0, text: `The risk is ${crosses ? 'not clearly different' : `${fixed(f, 1)} times ${way}`}: not a large effect.` };
  const levels = f >= 5 - 1e-9 ? 2 : 1;
  return { levels, text: `The risk is ${fixed(f, 1)} times ${way}${r.m === 'RR' || !r.abs ? '' : ` as a risk ratio`}: ${levels === 2 ? 'two levels' : 'one level'} can be considered${far < (levels === 2 ? 5 : 2) ? `, though the interval reaches ${fixed(far, 1)} times` : ''}.` };
}

/** With few studies a funnel plot says nothing. */
export const biasHint = (o, r = readOutcome(o)) => (!ok(r.studies) ? null : r.studies < 10 ? 'With fewer than ten studies a funnel plot cannot show missing ones: look for registered studies without results, and for small studies that all favour one side.' : 'With ten studies or more, read the funnel plot too.');

/** A pooled result of the meta-analysis tool as an outcome to rate, with the numbers as that tool prints them. `risk` is the median risk in the comparison groups. */
export function fromMeta({ measure, name = '', groups = [], est, ci, studies, people, risk, het = '' }) {
  const n = str(name), m = measure === 'PLO' ? 'PR' : measure === 'ratio' ? (/odds/i.test(n) ? 'OR' : /hazard/i.test(n) ? 'HR' : 'RR') : measure === 'diff' ? (/risk|proportion/i.test(n) ? 'RD' : /standardi[sz]ed|\bSMD\b/i.test(n) ? 'SMD' : 'MD') : measure;
  const v = [est, ...ci], pct = m === 'PR', big = m === 'RD' && v.some((x) => Math.abs(x) > 1); // a risk difference typed as a percentage
  const k = pct ? 100 : m === 'RD' && !big ? 1000 : 1, d = pct || m === 'RD' ? 1 : 2, put = (x) => String(Number((x * k).toFixed(d)).toFixed(d)), short = (x) => { const y = x * 1000; return String(y >= 10 ? Math.round(y) : Number(y.toFixed(1))); };
  const [E, L, H] = v.map(put), base = MEASURES[m].risk && ok(risk) && risk > 0 && risk < 1 && !big;
  return {
    name: '', design: m === 'PR' ? 'freq' : /expos/i.test(str(groups[0])) ? 'nrsi' : 'rct', measure: m, est: E, lo: L, hi: H, per: pct || big ? 100 : 1000,
    studies: String(studies), ...(ok(people) ? { people: String(people) } : {}), ...(base ? { base: short(risk), source: 'The median risk in the comparison groups of the pooled studies' } : {}), ...(has(het) ? { het } : {}), down: {}, up: {}, why: {},
  };
}

/** An outcome in which nothing has been filled in. */
export const isBlank = (o) => !['name', 'est', 'lo', 'hi', 'text', 'studies', 'people', 'base'].some((k) => has(obj(o)[k])) && ![obj(obj(o).down), obj(obj(o).up), obj(obj(o).why)].some((x) => Object.values(x).some(has));

/** The rating: where it starts, what each reason takes off or adds, and where it ends (1 very low to 4 high). */
export function rate(o = {}) {
  const d = designOf(o), down = obj(o.down), up = obj(o.up), val = (x, max) => { const n = Math.round(Number(x)); return ok(n) && n > 0 ? Math.min(n, max) : 0; };
  const minus = DOWN.map((x) => ({ ...x, by: val(down[x.id], maxDown(x.id, o)) })), plus = d.up ? UP.map((x) => ({ ...x, by: val(up[x.id], x.max) })) : [];
  const off = minus.reduce((t, x) => t + x.by, 0), on = plus.reduce((t, x) => t + x.by, 0), level = Math.max(1, Math.min(4, d.start - off + on));
  return { design: d, start: d.start, minus, plus, off, on, level, label: CERTAINTY[level], judged: DOWN.filter((x) => has(down[x.id])).length };
}

/** What to look at again: [{ ok: false | null, text }]. */
export function checksOf(o = {}, r = readOutcome(o), q = rate(o)) {
  const out = [], no = (text) => out.push({ ok: false, text }), note = (text) => out.push({ ok: null, text }), why = obj(o.why), open = DOWN.filter((x) => !has(obj(o.down)[x.id]));
  if (open.length) no(`Still to judge: ${andList(open.map((x) => inside(x.name)))}.`);
  const bare = [...q.minus, ...q.plus].filter((x) => x.by && !has(why[x.id]));
  if (bare.length) no(`Give the reason for ${andList(bare.map((x) => inside(x.name)))}: the table needs a footnote for each level taken off or added.`);
  const imp = imprecisionHint(o, r), by = q.minus.find((x) => x.id === 'imp').by;
  if (imp?.levels && !by && has(obj(o.down).imp) && !has(why.imp)) no('The numbers suggest rating down for imprecision. If you do not, say why.');
  if (q.on && q.off) no('GRADE advises rating up only when there is no reason to rate down.');
  if (r.abs?.over) no('At this baseline risk the effect would take the risk past 100%: use an odds ratio, or check the numbers.');
  if (r.M.none && !has(o.text)) no('Say what the studies found, with the range of their results.');
  if (r.full && r.M.risk && !r.abs) note('Add the baseline risk to get the absolute effect, which GRADE rates and readers need.');
  const small = r.abs && r.base > 0 ? Math.min(r.base, Math.abs(r.abs.diff) > 1e-9 ? Math.abs(r.abs.diff) : r.base) : 1;
  if (small < 1 && r.per < 100000) note(`Numbers this small are easier to read per ${count(PER.find((x) => x > r.per && (small * x) / r.per >= 1) ?? 100000)}.`);
  if (r.d.id === 'nrsi' && !q.off && !q.on) note('Evidence from non-randomised studies starts at low, unless the studies were judged with ROBINS-I.');
  return out;
}

/* ----------------------------------------------------- in plain words --- */

export const SIZES = [['none', 'Little or no difference'], ['small', 'Small'], ['plain', 'Moderate'], ['large', 'Large']];
/** The size of the effect: chosen, or worked out from the smallest difference that matters. */
export function sizeOf(o, r = readOutcome(o)) {
  if (SIZES.some(([id]) => id === o.size)) return o.size;
  if (!r.full) return 'plain'; // not known, or not pooled: the reader chooses
  const d = r.abs ? r.abs.diff : r.M.ratio ? Math.log(r.est) : r.est;
  if (ok(r.mid)) return (r.abs || !r.M.risk || r.m === 'RD') && Math.abs(d) < r.mid ? 'none' : 'plain';
  return Math.abs(d) < 1e-9 ? 'none' : 'plain';
}
/** A name inside a sentence: "Anaemia" becomes "anaemia", "BMI" and "HbA1c" stay. */
export const inside = (s) => { const t = str(s).trim(); return /^[A-Z][a-z]+(?![A-Z0-9])/.test(t) ? t[0].toLowerCase() + t.slice(1) : t; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** "House modifications" and "zinc and iron" take "reduce"; "counselling by ASHAs" takes "reduces". */
export function isPlural(name) {
  const head = str(name).trim().split(/\s(?:by|with|of|for|in|to|on|at|from|versus|plus|during|before|after|given|using)\s/i)[0], last = head.split(/\s/).pop() || '';
  return /\sand\s/i.test(head) || (/s$/.test(last) && !/(ss|us|is|ics|betes|rabies)$/i.test(last));
}
/** What the evidence shows, in the words GRADE proposes for each level of certainty and size of effect. */
export function statement(o, names = {}, r = readOutcome(o), level = rate(o).level) {
  const out = inside(o.name) || '[INSERT: outcome]', I = str(names.intervention).trim() || '[INSERT: intervention]';
  if (r.M.alone) {
    const what = has(o.name) ? cap(inside(o.name)) : out, e = effectParts(o, r)?.head || '[INSERT: estimate]';
    return [null, `The evidence on ${out} is very uncertain${r.full ? `; the estimate is ${e}` : ''}.`, `${what} may be about ${e}.`, `${what} is probably about ${e}.`, `${what} is about ${e}.`][level];
  }
  const prog = r.d.id === 'prog', plural = typeof names.plural === 'boolean' ? names.plural : isPlural(I);
  if (level === 1) return `The evidence is very uncertain about the ${prog ? `link between ${inside(I)} and` : `effect of ${inside(I)} on`} ${out}.`;
  const size = sizeOf(o, r), way = r.M.none ? { less: -1, more: 1 }[o.dir] ?? 0 : r.full ? ((r.M.ratio ? r.est < 1 : r.est < 0) ? -1 : 1) : 0, how = [null, null, 'may ', 'probably ', ''][level], bare = level === 2; // "may reduce", "probably reduces"
  const s = (one, many) => (bare || plural ? many : one), lead = `${cap(I)} ${how}`, pick = (down, up) => (way < 0 ? down : way > 0 ? up : `[INSERT: ${down} or ${up}]`);
  if (prog) { // a factor that predicts an outcome need not cause it
    const is = bare ? 'may be' : `${plural ? 'are' : 'is'}${level === 3 ? ' probably' : ''}`, much = size === 'large' ? 'much ' : size === 'small' ? 'slightly ' : '', risk = r.M.risk || r.M.none;
    return `${cap(I)} ${is} linked to ${size === 'none' ? 'little or no difference in' : `${risk && way ? 'a ' : ''}${pick(`${much}lower`, `${much}higher`)}${risk ? ' risk of' : ''}`} ${out}.`;
  }
  if (size === 'none') return `${lead}${s('makes', 'make')} little or no difference to ${out}.`;
  if (size === 'large') return `${lead}${s('results', 'result')} in a large ${pick('reduction', 'increase')} in ${out}.`;
  return `${lead}${pick(s('reduces', 'reduce'), s('increases', 'increase'))} ${out}${size === 'small' ? ' slightly' : ''}.`;
}
/** Studies and people: "5 randomised trials, 5,183 participants". */
export function bodyText(o, r = readOutcome(o)) {
  const parts = [];
  if (ok(r.studies)) parts.push(`${count(r.studies)} ${r.studies === 1 ? r.d.one : r.d.name}`);
  if (ok(r.people)) parts.push(`${count(r.people)} participants`);
  return parts.join(', ');
}
/** The statement with its numbers, for the results or the abstract. */
export function fullStatement(o, names = {}) {
  const r = readOutcome(o), q = rate(o), s = statement(o, names, r, q.level).replace(/\.$/, '');
  const e = effectParts(o, r), parts = [e ? (r.M.alone ? `95% CI ${e.ci}` : `${e.head}, 95% CI ${e.ci}`) : '', r.abs ? diffText(r.abs).replace(/ \((from .*)\)$/, ', $1') : '', bodyText(o, r)].filter(Boolean);
  const found = r.M.none && has(o.text) ? ` ${cap(str(o.text).trim().replace(/\.$/, ''))}.` : '';
  return `${s} (${[...parts, `${q.label.toLowerCase()}-certainty evidence`].join('; ')}).${found}`;
}

/* -------------------------------------------------- summary of findings --- */

const LEVELS = [null, 'one level', 'two levels', 'three levels'];
const letter = (i) => (i < 26 ? String.fromCharCode(97 + i) : letter(Math.floor(i / 26) - 1) + letter(i % 26)); // a to z, aa, ab ...
/** Every reason for a rating as a footnote: [{ mark: 'a', text }], numbered through the table, and the marks of each outcome. */
export function footnotes(outcomes) {
  const notes = [], marks = outcomes.map((o) => {
    const q = rate(o), why = obj(o.why);
    return [...q.minus.map((x) => [x, 'down']), ...q.plus.map((x) => [x, 'up'])].filter(([x]) => x.by || has(why[x.id])).map(([x, way]) => {
      const text = `${x.by ? `Rated ${way} ${LEVELS[x.by]} for ${inside(x.name)}` : `Not rated ${way} for ${inside(x.name)}`}: ${has(why[x.id]) ? str(why[x.id]).trim().replace(/\.$/, '') : '[INSERT: reason]'}.`;
      let i = notes.indexOf(text); if (i < 0) i = notes.push(text) - 1;
      return letter(i);
    });
  });
  return { notes: notes.map((text, i) => ({ mark: letter(i), text })), marks };
}
const NOT = ['Not serious', 'Serious', 'Very serious', 'Extremely serious'];
/** The rows of the summary of findings table, and of the evidence profile behind it. */
export function tables(outcomes, names = {}) {
  const { notes, marks } = footnotes(outcomes);
  const rows = outcomes.map((o, i) => {
    const r = readOutcome(o), q = rate(o), body = [ok(r.people) ? `${count(r.people)}` : '', ok(r.studies) ? `(${count(r.studies)} ${r.studies === 1 ? r.d.one : r.d.name})` : ''].filter(Boolean).join(' ');
    const e = effectParts(o, r), whole = e ? `${e.head} (${e.ci})` : '[INSERT: estimate]', none = r.M.none, only = r.M.alone || r.M.cont || none;
    return {
      name: `${str(o.name).trim() || `Outcome ${i + 1}`}${has(o.time) ? ` (${str(o.time).trim()})` : ''}`, body: body || '[INSERT: participants and studies]',
      effect: none ? 'Not pooled' : only ? '\u2014' : whole, base: only ? '\u2014' : ok(r.base) && !r.errors.length ? `${shown(o, 'base', r.base)} per ${count(r.per)}` : '[INSERT: baseline risk]',
      diff: none ? (has(o.text) ? str(o.text).trim() : '[INSERT: what the studies found, with the range of their results]') : only ? whole : r.abs ? diffText(r.abs) : '[INSERT: absolute effect]', level: q.label, marks: marks[i].join(', '), says: statement(o, names, r, q.level),
      profile: [str(o.name).trim() || `Outcome ${i + 1}`, ...q.minus.map((x) => (x.id === 'pub' ? (x.by ? 'Suspected' : 'Not suspected') : NOT[x.by])), q.label],
    };
  });
  return { rows, notes };
}
const SHORT = { RR: 'risk ratio', OR: 'odds ratio', HR: 'hazard ratio', MD: 'mean difference', SMD: 'standardised mean difference' };
/** "CI: confidence interval; RR: risk ratio", for the measures that the table uses. */
export const shortForms = (outcomes) => ['CI: confidence interval', ...Object.keys(SHORT).filter((m) => outcomes.some((o) => measureOf(o) === m)).map((m) => `${m}: ${SHORT[m]}`)].join('; ');
export function sofBlocks(outcomes, names = {}, { title = '', credit = '' } = {}) {
  const { rows, notes } = tables(outcomes, names), I = str(names.intervention).trim() || '[INSERT: intervention]', C = str(names.comparator).trim() || '[INSERT: comparison]', P = str(names.population).trim() || '[INSERT: population and setting]';
  const alone = outcomes.length > 0 && outcomes.every((o) => MEASURES[measureOf(o)].alone), src = [...new Set(outcomes.map((o) => str(o.source).trim()).filter(Boolean))];
  return [
    { kind: 'title', text: 'Summary of Findings' }, ...(has(title) ? [{ kind: 'p', text: `Review: ${title.trim()}`, bold: true }] : []),
    ...[`Population: ${P}`, ...(alone ? [] : [`Intervention or exposure: ${I}`, `Comparison: ${C}`])].map((text) => ({ kind: 'p', text })),
    alone ? { kind: 'table', columns: ['Outcome', 'Participants (studies)', 'Estimate (95% CI)', 'Certainty (GRADE)', 'What the evidence shows'], widths: [2, 1.6, 1.7, 1.2, 2.6], rows: rows.map((x) => [x.name, x.body, x.diff, `${x.level}${x.marks ? ` (${x.marks})` : ''}`, x.says]) }
      : { kind: 'table', small: true, columns: ['Outcome', 'Participants (studies)', 'Relative effect (95% CI)', `Risk with ${inside(C)}`, `Difference with ${inside(I)} (95% CI)`, 'Certainty (GRADE)', 'What the evidence shows'], widths: [1.7, 1.45, 1.2, 1.4, 1.65, 1.2, 2], rows: rows.map((x) => [x.name, x.body, x.effect, x.base, x.diff, `${x.level}${x.marks ? ` (${x.marks})` : ''}`, x.says]) },
    ...(!outcomes.some((o) => MEASURES[measureOf(o)].risk) ? [] : [{ kind: 'p', text: `The difference in risk comes from the relative effect and the risk with ${inside(C)}.${src.length ? ` Source of that risk: ${andList(src.map((x) => x.replace(/\.$/, '')))}.` : ' Source of that risk: [INSERT: study or data].'}` }]),
    { kind: 'p', text: `${shortForms(outcomes)}.` },
    ...notes.map((n) => ({ kind: 'p', text: `${n.mark}. ${n.text}` })),
    { kind: 'h2', text: 'What the Levels Mean' }, ...[4, 3, 2, 1].map((l) => ({ kind: 'bullet', text: `${CERTAINTY[l]}: ${MEANING[l][0].toLowerCase()}${MEANING[l].slice(1)}` })),
    { kind: 'h2', text: 'Evidence Profile' },
    { kind: 'table', columns: ['Outcome', ...DOWN.map((x) => x.name), 'Certainty'], widths: [1.8, 1.1, 1.3, 1.2, 1.2, 1.2, 1.1], rows: rows.map((x) => x.profile) },
    { kind: 'p', text: `The approach: ${credit}` },
  ];
}

/* Published: Fox and colleagues, Cochrane 2022 (summary of findings table 1). The reasons are the review's, shortened. */
export const GRADE_EXAMPLE = {
  population: 'Children and adults at risk of malaria in sub-Saharan Africa', intervention: 'House modifications', comparator: 'No modification', plural: true,
  outcomes: [
    { name: 'Malaria parasite prevalence', time: '6 months to 2 years', design: 'rct', measure: 'RR', est: '0.68', lo: '0.57', hi: '0.82', studies: '5', people: '5183', base: '115', per: 1000, source: 'The control groups of the trials', down: { rob: '0', inc: '0', ind: '0', imp: '1', pub: '0' }, why: { imp: 'the confidence interval is wide' } },
    { name: 'Anaemia', time: '6 months to 2 years', design: 'rct', measure: 'RR', est: '0.70', lo: '0.55', hi: '0.89', studies: '3', people: '3643', base: '131', per: 1000, source: 'The control groups of the trials', down: { rob: '0', inc: '0', ind: '0', imp: '0', pub: '0' }, why: { imp: 'even the smallest effect in the interval, a reduction of 11%, matters' } },
  ],
};
