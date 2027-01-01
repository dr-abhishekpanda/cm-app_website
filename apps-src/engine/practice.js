/* Practice sets. A bank is a list of templates, and each template makes one question from a seeded generator, so the
 * code of a set (I1234: its depth and its number) gives a whole class the same questions on any phone. No DOM here:
 * the page (modules/practice/page.jsx), the printed paper and the tests all use these functions.
 *
 * bank = { id, title, lede, stage, version, items: [{ id, depth, since, make(d) }] }
 * make(d) returns a question:
 *   { stem, ask, table?, solution: [lines] } with
 *   kind 'number': answer, dp (decimals asked for), unit, tol or rel (tolerance), given: {…},
 *                  accept: [{ value, say }] for another form that is right too, slips: [{ value, say }] for a common mistake
 *   kind 'p':      a p-value; "< 0.001" is accepted for one that small
 *   kind 'choice': options: [text], answer: the right one, why: { wrong option: what is wrong with it }, keep: natural order
 *   kind 'multi':  options: [text], answer: [the right ones], why
 * `given` holds the numbers behind a calculated answer, for the independent check (tools/refgen/practice_ref.py). */
import { mulberry32 } from './random.js';
import { parseNumber, fixed, count, pValue, andList } from './format.js';

export const DEPTHS = ['basic', 'intermediate', 'advanced'];
export const DEPTH_NAME = { basic: 'Basic', intermediate: 'Intermediate', advanced: 'Advanced' };
const LETTER = { basic: 'B', intermediate: 'I', advanced: 'A' };
export const PER_SET = 8;
/** An intermediate or advanced set opens with this many questions of the depth below. */
const WARM_UP = 2;

/** A seeded set of dice for the templates. */
export function dice(seed) {
  const r = mulberry32(seed);
  const int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  const shuffle = (list) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  return {
    int,
    shuffle,
    /** A number with dp decimals. */
    num: (lo, hi, dp = 1) => Number((lo + r() * (hi - lo)).toFixed(dp)),
    /** A multiple of `by` above lo: step(100, 400, 50) gives 100, 150, … 400. */
    step: (lo, hi, by) => Number((lo + by * int(0, Math.round((hi - lo) / by))).toFixed(6)),
    pick: (list) => list[int(0, list.length - 1)],
    some: (list, k) => shuffle(list).slice(0, k),
    yes: (p = 0.5) => r() < p,
  };
}

/* ------------------------------------------------------------- the code --- */
/** "I1234"; a set made from version 2 of a bank on reads "I1234.2", so that older codes keep their questions. */
export const codeOf = ({ depth, seed, version = 1 }) => `${LETTER[depth]}${seed}${version > 1 ? `.${version}` : ''}`;

/** Read a code typed or sent: { set } or { error }. A plain number takes the depth given. */
export function readCode(text, { depth = 'intermediate', newest = 1 } = {}) {
  const m = /^([BIA])?[\s-]*(\d{1,6})(?:\.(\d{1,2}))?$/i.exec(String(text ?? '').trim());
  if (!m || Number(m[2]) < 1) return { error: 'A set code is a letter and a number, such as I1234' };
  const version = m[3] ? Number(m[3]) : 1;
  if (version < 1 || version > newest) return { error: 'This code comes from a newer version of the app: open the app once with internet, then try again' };
  return { set: { depth: m[1] ? DEPTHS.find((x) => LETTER[x] === m[1].toUpperCase()) : depth, seed: Number(m[2]), version } };
}

/** A new set number from a random source between 0 and 1. */
export const newNumber = (rand = Math.random) => 1000 + Math.floor(rand() * 9000);

/* -------------------------------------------------------------- the set --- */
/** One question from a template. The options come in an order by lot, unless their order means something. */
export function buildQuestion(t, d) {
  const q = { ...t.make(d), id: t.id, depth: t.depth };
  if ((q.kind === 'choice' || q.kind === 'multi') && !q.keep) q.options = d.shuffle(q.options);
  return q;
}

/** The questions of a set. Templates are used once each until they run out; a repeat gets new numbers. */
export function makeSet(bank, { depth, seed, version = 1 }, n = PER_SET) {
  const at = DEPTHS.indexOf(depth);
  const d = dice(seed * 3 + at);
  const items = bank.items.filter((t) => (t.since || 1) <= version && version < (t.until || Infinity));
  const own = d.shuffle(items.filter((t) => t.depth === depth));
  const below = at > 0 ? d.shuffle(items.filter((t) => t.depth === DEPTHS[at - 1])) : [];
  const warm = below.slice(0, Math.max(WARM_UP, n - own.length));
  const plan = [...warm, ...own.slice(0, n - warm.length)];
  const again = own.length ? own : below;
  for (let k = 0; plan.length < n && again.length; k++) plan.push(again[k % again.length]);
  const seen = new Set();
  return plan.map((t) => {
    let q = buildQuestion(t, d);
    for (let tries = 0; seen.has(`${q.stem}|${q.ask}`) && tries < 40; tries++) q = buildQuestion(t, d);
    seen.add(`${q.stem}|${q.ask}`);
    return q;
  });
}

/** One question by its template, for a lesson. */
export function oneQuestion(bank, id, seed) {
  const t = bank.items.find((x) => x.id === id);
  return t ? buildQuestion(t, dice(seed)) : null;
}

/* ---------------------------------------------------------- the marking --- */
/** How far an answer may be from the exact one: rounding to the decimals asked for, or a share of the answer when several steps are rounded on the way. */
export function toleranceOf(q) {
  if (q.kind === 'p') return Math.max(0.0006, 0.02 * q.answer);
  if (q.exact) return 1e-9;
  return Math.max(q.tol ?? 0, 0.6 * 10 ** -(q.dp ?? 0), (q.rel ?? 0.005) * Math.abs(q.answer));
}

const listed = (xs) => andList(xs.map((x) => `"${x}"`));

/** Mark an answer: { ok, note } or { error } when it cannot be read. */
export function mark(q, given) {
  if (q.kind === 'choice') {
    if (!given) return { error: 'Choose an answer first' };
    return { ok: given === q.answer, note: given === q.answer ? '' : q.why?.[given] || '' };
  }
  if (q.kind === 'multi') {
    const got = Array.isArray(given) ? given : [];
    if (!got.length) return { error: 'Tick at least one answer first' };
    const missed = q.answer.filter((x) => !got.includes(x)), extra = got.filter((x) => !q.answer.includes(x));
    const note = [missed.length ? `Missed: ${listed(missed)}.` : '', ...extra.map((x) => `"${x}" does not belong${q.why?.[x] ? `: ${q.why[x]}` : '.'}`)].filter(Boolean).join(' ');
    return { ok: !missed.length && !extra.length, note };
  }
  const text = String(given ?? '').trim();
  if (!text) return { error: 'Type your answer first' };
  if (q.kind === 'p' && /^(p\s*)?<\s*0?\.001$/i.test(text)) return { ok: q.answer < 0.001, note: '' };
  // "3.5 per 100" is read as 3.5, and "35 per 1,000" as the same when the question asks for cases per 100.
  const per = (t) => Number((/\bper\s+(\d[\d,]*)/i.exec(t || '')?.[1] || '').replace(/,/g, '')) || 0;
  // "2.5 lakh" is 2,50,000 when rupees are asked for, and 2.5 when the answer is wanted in lakh.
  const size = /\bcrore/i.test(text) ? 1e7 : /\bla(kh|c)/i.test(text) ? 1e5 : 1, money = size === 1 ? 1 : q.unit === '₹' ? size : /^lakh/.test(q.unit || '') ? size / 1e5 : 1;
  const scale = (per(text) && per(q.unit) ? per(q.unit) / per(text) : 1) * money;
  const v = scale * parseNumber(text.replace(/m2$/i, 'm²').replace(/\s*(?:[a-z]+\s+)*per\s.*$/i, '').replace(/^(p|n)\s*=\s*/i, '').replace(/^([-\u2212]?)\s*(?:rs\.?|₹|inr)\s*/i, '$1').replace(/\s*[a-z%₹][a-z%/₹ .²³-]*$/i, ''));
  if (!Number.isFinite(v)) return { error: q.exact ? 'Enter a whole number' : `Enter a number, such as ${q.kind === 'p' ? '0.034' : '12.5'}` };
  const off = Math.abs(v - q.answer), tol = toleranceOf(q);
  if (off <= tol + 1e-12) return { ok: true, note: '' };
  const at = (s) => Number.isFinite(s.value) && Math.abs(v - s.value) <= Math.max(q.exact ? 1e-9 : 0.6 * 10 ** -(q.dp ?? 0), 0.004 * Math.abs(s.value));
  const other = (q.accept || []).find(at);
  if (other) return { ok: true, note: other.say };
  const slip = (q.slips || []).find(at);
  if (slip) return { ok: false, note: slip.say };
  if (q.unit === '%' && Math.abs(100 * v - q.answer) <= tol) return { ok: false, note: 'That is the proportion; the question asks for a percentage.' };
  if (!q.exact && Math.sign(v) !== Math.sign(q.answer) && Math.abs(-v - q.answer) <= tol) return { ok: false, note: 'The size is right, but not the sign.' };
  if (!q.exact && off <= 4 * tol) return { ok: false, note: 'Very close: check the rounding, and keep one or two more decimals until the last step.' };
  return { ok: false, note: '' };
}

/* ----------------------------------------------------------- the words --- */
const NO = ['', 'one decimal', 'two decimals', 'three decimals', 'four decimals'];
/** What to type, under the answer box. */
export const howTo = (q) => (q.kind === 'p' ? 'Three decimals, or < 0.001' : q.exact || !q.dp ? 'A whole number' : `To ${NO[q.dp] || `${q.dp} decimals`}`);

const withUnit = (text, unit) => (!unit ? text : unit === '₹' ? text.replace(/^([-\u2212]?)/, '$1₹\u00a0') : unit === '%' ? `${text}%` : `${text} ${unit}`);
/** The right answer as text. */
export function answerText(q) {
  if (q.kind === 'choice') return q.answer;
  if (q.kind === 'multi') return q.answer.join('; ');
  if (q.kind === 'p') return `${pValue(q.answer).report} (exact ${pValue(q.answer).exact})`;
  return withUnit(q.dp ? fixed(q.answer, q.dp) : count(q.answer), q.unit);
}
/** What was answered, for the review at the end. */
export function givenText(q, given) {
  if (given === null || given === undefined || given === '') return 'Not answered';
  return Array.isArray(given) ? given.join('; ') : q.kind === 'choice' ? given : withUnit(String(given).trim(), /[%₹a-z]/i.test(String(given)) ? '' : q.unit);
}

/** Per cent of a set answered right. */
export const scoreOf = (marks, n) => Math.round((100 * marks.filter((m) => m && m.ok).length) / Math.max(1, n));

/* ---------------------------------------------------------- the record --- */
/** What the browser keeps for one bank: the best score at each depth, and the set in progress, so that a look at a tool or a lesson does not lose it.
 * Saved values are read as the kind they should be. The first version kept only a number, the best score. */
export function readRecord(saved) {
  const per = (v) => (typeof v === 'number' && v >= 0 && v <= 100 ? Math.round(v) : null);
  if (typeof saved === 'number') return { best: { basic: null, intermediate: per(saved), advanced: null }, now: null };
  const o = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  const b = o.best && typeof o.best === 'object' ? o.best : {};
  const now = o.now && typeof o.now === 'object' && typeof o.now.code === 'string' && Array.isArray(o.now.marks)
    ? { code: o.now.code, marks: o.now.marks.filter((m) => m && typeof m === 'object').map((m) => ({ given: Array.isArray(m.given) ? m.given.map(String) : m.given == null ? null : String(m.given), ok: m.ok === true })) } : null;
  return { best: Object.fromEntries(DEPTHS.map((d) => [d, per(b[d])])), now };
}
/** The best score of a bank over the depths, for its card: { score, depth }, or null. */
export function bestOf(saved) {
  const { best } = readRecord(saved);
  const done = DEPTHS.filter((d) => best[d] !== null);
  return done.length ? { depth: done[done.length - 1], score: best[done[done.length - 1]] } : null;
}

/* --------------------------------------------------- the printed paper --- */
const LETTERS = 'abcdefgh';
/** The text of a question without the marks « » around pieces of code. */
export const unmark = (t) => String(t).replace(/[«»]/g, '');

export const NAME_LINE = { kind: 'sign', text: 'Name: ______________________________   Roll number: ____________   Date: ____________' };
/** The questions as blocks for engine/docx.js, with room for the answers. */
export function paperQuestions(questions) {
  const out = [];
  questions.forEach((q, i) => {
    out.push({ kind: 'p', lead: `${i + 1}.  `, text: unmark(q.stem), keep: true });
    if (q.table) out.push({ kind: 'table', columns: q.table.columns, rows: q.table.rows });
    out.push({ kind: 'p', text: unmark(q.kind === 'multi' ? `${q.ask} (Tick all that apply.)` : q.ask), bold: true, keep: true });
    if (q.options && q.options.join('').length < 76) out.push({ kind: 'p', text: q.options.map((o, j) => `(${LETTERS[j]}) ${o}`).join('      ') });
    else if (q.options) q.options.forEach((o, j) => out.push({ kind: 'p', text: `(${LETTERS[j]})  ${o}`, keep: j < q.options.length - 1 }));
    else out.push({ kind: 'p', text: `Answer: ______________ ${q.unit && q.unit !== '₹' ? q.unit : ''}   (${howTo(q)})` });
  });
  return out;
}
/** The answers with the working. */
export function paperAnswers(questions) {
  const out = [];
  questions.forEach((q, i) => {
    const letters = q.options ? q.options.map((o, j) => ((q.kind === 'multi' ? q.answer.includes(o) : o === q.answer) ? `(${LETTERS[j]})` : '')).filter(Boolean).join(', ') : '';
    out.push({ kind: 'p', lead: `${i + 1}.  ${letters ? `${letters} ` : ''}${answerText(q)}`, text: '', keep: true });
    out.push({ kind: 'p', text: unmark(q.solution.join(' ')) });
  });
  return out;
}
export const madeWith = (app) => ({ kind: 'p', text: `Made with ${app}. The same code gives the same questions in the app.` });

/** A question paper for a class, with the answers and the working on a page of their own. */
export function paperBlocks(questions, { title, code, depth, app, key = true }) {
  const out = [
    { kind: 'title', text: title },
    { kind: 'p', text: `Set ${code}, ${DEPTH_NAME[depth].toLowerCase()} depth: ${questions.length} questions. The studies and their numbers are invented for practice.` },
    NAME_LINE, ...paperQuestions(questions),
  ];
  return key ? [...out, { kind: 'break' }, { kind: 'h1', text: `Answers and Working: Set ${code}` }, ...paperAnswers(questions), madeWith(app)] : out;
}
