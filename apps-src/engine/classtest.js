/* Class tests: questions from several topics under one code. No DOM here: the page (modules/practice/test.jsx), the printed
 * papers and the tests all use these functions.
 *
 * A code has 12 characters in three groups, such as 1PK8-1X00-000V. It holds the edition (3 bits), the depths (3), the
 * number of questions (3), the number of the draw (8), the topics (38, one bit each) and a check character. The same code
 * gives the same questions in the same order on every device, for as long as the app knows its edition. */
import { DEPTHS, DEPTH_NAME, NAME_LINE, buildQuestion, dice, madeWith, mark, paperAnswers, paperQuestions } from './practice.js';
import { andList } from './format.js';

/** An edition fixes the topics behind the bits and the version of each bank, so that an old code keeps its questions.
 * Topics are only ever added, at the end. When a bank gets a new version, add an edition that names it. */
const FIRST = [
  'describe', 'p-values', 'tests', 'sample-size', 'regression', 'survival', 'agreement', 'measures', 'stratified', 'diagnostic', 'vaccines', 'outbreak',
  'design-chooser', 'sampling', 'trials', 'stepped-wedge', 'qualitative', 'economics', 'question', 'literature', 'objectives', 'questionnaire',
  'data-management', 'ethics', 'grant', 'appraisal', 'meta-analysis', 'grade', 'results-text', 'code-export', 'reporting', 'proof', 'writing', 'publishing',
];
export const EDITIONS = [
  { topics: FIRST, versions: {} }, // versions: { bank: version }; those not named are at version 1
  { topics: [...FIRST, 'epidemiology', 'transmission', 'data-sources'], versions: {} },
];
export const NEWEST = EDITIONS.length - 1;
export const COUNTS = [5, 10, 15, 20, 25, 30, 40, 50];
export const PAPERS = ['A', 'B', 'C', 'D'];
const TOPIC_BITS = 38, DRAWS = 256;

/* ------------------------------------------------------------- the code --- */
const CHARS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // without I, L, O and U, which are read as 1, 1, 0 and V
/** Twice a number in the field of 32 elements: the check finds every wrong character and every swap of two. */
const twice = (x) => ((x << 1) ^ (x & 16 ? 37 : 0)) & 31;
const checkOf = (vals) => twice(vals.reduce((c, v) => twice(c) ^ v, 0));

/** The code of a test: { edition, depths, n, draw, topics }. */
export function testCode({ edition = NEWEST, depths, n, draw, topics }) {
  const bits = [[edition, 3], [DEPTHS.reduce((s, d, i) => s + (depths.includes(d) ? 1 << i : 0), 0), 3], [COUNTS.indexOf(n), 3], [draw, 8]]
    .flatMap(([v, w]) => Array.from({ length: w }, (_, i) => (v >> (w - 1 - i)) & 1));
  for (let i = 0; i < TOPIC_BITS; i++) bits.push(topics.includes(EDITIONS[edition].topics[i]) ? 1 : 0);
  const vals = [];
  for (let i = 0; i < bits.length; i += 5) vals.push(parseInt(bits.slice(i, i + 5).join(''), 2));
  const text = [...vals, checkOf(vals)].map((v) => CHARS[v]).join('');
  return `${text.slice(0, 4)}-${text.slice(4, 8)}-${text.slice(8)}`;
}

/** Read a code from the board, a link or a message: { test, code } or { error }. */
export function readTestCode(text) {
  const t = String(text ?? '').toUpperCase().replace(/[\s\u2010-\u2015-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V');
  if (!/^[0-9A-Z]{12}$/.test(t)) return { error: 'A test code has 12 letters and numbers, such as 1PK8-1X00-000V' };
  const vals = [...t].map((c) => CHARS.indexOf(c));
  if (checkOf(vals.slice(0, 11)) !== vals[11]) return { error: 'One character is wrong: compare the code once more' };
  const bits = vals.slice(0, 11).map((v) => v.toString(2).padStart(5, '0')).join(''), num = (a, b) => parseInt(bits.slice(a, b), 2);
  const edition = num(0, 3), known = EDITIONS[edition];
  const on = [...bits.slice(17)].map((b, i) => (b === '1' ? i : -1)).filter((i) => i >= 0);
  if (!known || on.some((i) => i >= known.topics.length)) return { error: 'This code comes from a newer version of the app: open the app once with internet, then try again' };
  const depths = DEPTHS.filter((_, i) => (num(3, 6) >> i) & 1);
  if (!depths.length || !on.length) return { error: 'This is not the code of a test' };
  const test = { edition, depths, n: COUNTS[num(6, 9)], draw: num(9, 17), topics: on.map((i) => known.topics[i]) };
  return { test, code: testCode(test) };
}
/** Another draw from the same topics: other questions, another code. */
export const nextDraw = (draw) => (draw + 1) % DRAWS;
export const newDraw = (rand = Math.random) => Math.floor(rand() * DRAWS);

/** A number from a text (FNV-1a, 32 bits), for the dice and for the check of a slip. */
const numberOf = (text) => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

/* ------------------------------------------------------------- the test --- */
/** How many questions each topic gets: as even as can be, the odd ones by lot. */
function shares(topics, n, d) {
  const order = d.shuffle(topics), base = Math.floor(n / order.length), extra = n % order.length;
  return order.map((topic, i) => ({ topic, m: base + (i < extra ? 1 : 0) })).filter((x) => x.m);
}

/** The questions of a test in the order of its paper: the easier depths first, the topics mixed. banks: { id: bank }.
 * Each question carries its topic and its number, `no`. Few topics at one depth can hold fewer different questions than were
 * asked for; no question comes twice. Null when the app does not have all the banks. */
export function makeTest(banks, test) {
  const { versions, topics: all } = EDITIONS[test.edition ?? NEWEST], topics = all.filter((t) => test.topics.includes(t)), depths = DEPTHS.filter((x) => test.depths.includes(x));
  if (topics.some((t) => !banks[t])) return null;
  const d = dice(numberOf(testCode(test))), seen = new Set(), out = [];
  let turn = 0;
  for (const { topic, m } of shares(topics, test.n, d)) {
    const v = versions[topic] || 1, items = banks[topic].items.filter((t) => (t.since || 1) <= v && v < (t.until || Infinity));
    const lists = depths.map((x) => d.shuffle(items.filter((t) => t.depth === x))), at = lists.map(() => 0);
    // The next template of a depth that still gives a question not yet asked. A template without numbers gives only a few.
    const next = (k) => {
      for (let j = 0; j < lists[k].length; j++) {
        const t = lists[k][at[k]++ % lists[k].length];
        for (let tries = 0; tries < 12; tries++) { const q = buildQuestion(t, d), is = `${q.stem}|${q.ask}`; if (!seen.has(is)) { seen.add(is); return { ...q, topic }; } }
      }
      return null;
    };
    for (let i = 0; i < m; i++, turn++) {
      let q = null;
      for (let j = 0; j < lists.length && !q; j++) q = next((turn + j) % lists.length);
      if (q) out.push(q);
    }
  }
  return DEPTHS.flatMap((x) => d.shuffle(out.filter((q) => q.depth === x))).map((q, i) => ({ ...q, no: i + 1 }));
}

/** The same questions in another order, with their options in another order, for neighbours in a hall and for phones.
 * order 0 is the paper as it is (A); 1, 2 and 3 are B, C and D; a phone takes a number above 3. `no` stays as it was. */
export function arrange(questions, order, code = '') {
  if (!order) return questions;
  const d = dice(numberOf(`${code}/${order}`));
  return DEPTHS.flatMap((x) => d.shuffle(questions.filter((q) => q.depth === x))).map((q) => (q.options && !q.keep ? { ...q, options: d.shuffle(q.options) } : q));
}

/* ----------------------------------------------------------- the result --- */
export const isBlank = (g) => g === null || g === undefined || String(g).trim() === '' || (Array.isArray(g) && !g.length);

/** Mark a test. given: { no: answer }. An answer that cannot be read counts as wrong. */
export function testResult(questions, given) {
  const marks = questions.map((q) => {
    const g = given[q.no], r = isBlank(g) ? {} : mark(q, g);
    return { no: q.no, given: isBlank(g) ? null : g, ok: r.ok === true, note: r.note || '' };
  });
  const per = (key) => {
    const rows = new Map();
    questions.forEach((q, i) => { const r = rows.get(q[key]) || { id: q[key], n: 0, right: 0 }; r.n++; if (marks[i].ok) r.right++; rows.set(q[key], r); });
    return [...rows.values()];
  };
  const right = marks.filter((m) => m.ok).length;
  return { n: questions.length, right, score: Math.round((100 * right) / Math.max(1, questions.length)), marks, byTopic: per('topic'), byDepth: per('depth') };
}
/** Questions without an answer, and those whose answer cannot be read, by the place at which they stand. */
export function openQuestions(questions, given) {
  const blank = [], unread = [];
  questions.forEach((q, i) => { const g = given[q.no]; if (isBlank(g)) blank.push(i + 1); else if (mark(q, g).error) unread.push(i + 1); });
  return { blank, unread };
}

/* ------------------------------------------------------------- the slip --- */
const LETTERS = 'abcdefgh';
const tidy = (t, most) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
const check4 = (parts) => { const h = numberOf(parts.join('|')); return [15, 10, 5, 0].map((s) => CHARS[(h >>> s) & 31]).join(''); };

/** One answer as a word: letters in the order of paper A, a number as it was typed, "-" for none. */
function wordOf(q, g) {
  if (isBlank(g)) return '-';
  if (q.options) return (Array.isArray(g) ? g : [g]).map((x) => LETTERS[q.options.indexOf(x)]).filter(Boolean).sort().join('') || '-';
  return tidy(g, 24).replace(/ /g, '+');
}
/** The answer behind a word. */
export function answerOf(q, word) {
  if (!word || word === '-') return null;
  if (!q.options) return word.replace(/\+/g, ' ');
  const got = [...word.toLowerCase()].map((c) => q.options[LETTERS.indexOf(c)]).filter((x) => x !== undefined);
  return !got.length ? null : q.kind === 'multi' ? got : got[0];
}

/** What a student sends to the teacher: lines that people can read, and that readSlips() reads back. questions: as in paper A. */
export function slipText({ code, name, roll, questions, given, minutes, tries = 1 }) {
  const r = testResult(questions, given), words = questions.map((q) => wordOf(q, given[q.no])).join(' '), who = tidy(name, 60), nr = tidy(roll, 20);
  const result = [`${r.right} of ${r.n} (${r.score}%)`, minutes >= 0 ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}` : '', tries > 1 ? `try ${tries}` : ''].filter(Boolean).join(', ');
  return [`Class test ${code}`, `Name: ${who}`, `Roll number: ${nr}`, `Result: ${result}`, `Answers: ${words}`, `Check: ${check4([code, who, nr, result, words])}`].join('\n');
}

/** Every slip in a text, such as an exported chat or the answers to a form. ok: nothing was changed after it was made. */
export function readSlips(text) {
  const out = [], re = /Class test\s+([0-9A-Z-]{12,16})\s+Name:([\s\S]{0,90}?)Roll number:([\s\S]{0,50}?)Result:([\s\S]{0,90}?)Answers:([\s\S]{0,1600}?)Check:\s*([0-9A-Z]{4})/gi;
  for (const m of String(text ?? '').replace(/[\u200e\u200f\u202a-\u202e\ufeff]/g, '').matchAll(re)) {
    const [name, roll, result, words] = m.slice(2, 6).map((x) => tidy(x, 1600)), read = readTestCode(m[1]);
    if (read.error) continue;
    out.push({
      code: read.code, name, roll, words: words.split(' ').filter(Boolean),
      minutes: Number(/(\d+) minutes?/.exec(result)?.[1] ?? NaN), tries: Number(/try (\d+)/.exec(result)?.[1] ?? 1),
      ok: check4([read.code, name, roll, result, words]) === m[6].toUpperCase(),
    });
  }
  return out;
}

/* ---------------------------------------------------- the printed paper --- */
/** "Basic and intermediate" */
export const depthWords = (depths) => andList(depths.map((d, i) => (i ? DEPTH_NAME[d].toLowerCase() : DEPTH_NAME[d])));

/** The question paper of a test, or its answers, for engine/docx.js. papers: how many orders (1 to 4), each on pages of its own. */
export function testPaper(questions, { code, title, app, what = 'paper', papers = 1, minutes = 0 }) {
  const out = [], key = what === 'answers';
  for (let v = 0; v < papers; v++) {
    const qs = arrange(questions, v, code), facts = [papers > 1 ? `Paper ${PAPERS[v]}` : '', `Test ${code}`, `${qs.length} questions, one mark each`, !key && minutes ? `${minutes} minutes` : ''].filter(Boolean).join('. ');
    if (v) out.push({ kind: 'break' });
    out.push({ kind: 'title', text: key ? `${title}: Answers and Working` : title }, { kind: 'p', text: `${facts}.${key ? '' : ' The studies and their numbers are invented.'}` });
    if (!key) out.push(NAME_LINE);
    out.push(...(key ? paperAnswers(qs) : paperQuestions(qs)));
  }
  return [...out, madeWith(app)];
}

/* ---------------------------------------------------------- the record --- */
const str = (v, most = 200) => (typeof v === 'string' ? v.slice(0, most) : typeof v === 'number' ? String(v) : '');
const num = (v, lo, hi, other) => (Number.isFinite(v) && v >= lo && v <= hi ? v : other);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
function readAttempt(v) {
  const o = obj(v), read = readTestCode(o.code);
  if (read.error) return null;
  const given = Object.fromEntries(Object.entries(obj(o.given)).filter(([k]) => /^\d{1,2}$/.test(k)).map(([k, g]) => [k, Array.isArray(g) ? g.map((x) => str(x, 400)) : str(g, 400)]));
  return { code: read.code, given, name: str(o.name, 60), roll: str(o.roll, 20), order: num(o.order, 4, 1e6, 4), from: num(o.from, 0, 1e14, 0), to: num(o.to, 0, 1e14, 0), minutes: num(o.minutes, 0, 600, 0), tries: num(o.tries, 1, 99, 1), right: num(o.right, 0, 99, 0), of: num(o.of, 0, 99, 0) };
}
/** What the browser keeps: the test being made, the one being taken, and the last ones handed in. Every value is read as the kind it should be. */
export function readTests(saved) {
  const o = obj(saved), m = obj(o.make), topics = Array.isArray(m.topics) ? EDITIONS[NEWEST].topics.filter((t) => m.topics.includes(t)) : [];
  const depths = Array.isArray(m.depths) ? DEPTHS.filter((d) => m.depths.includes(d)) : [];
  return {
    make: { topics, depths: depths.length ? depths : ['basic', 'intermediate'], n: COUNTS.includes(m.n) ? m.n : 20, draw: Number.isInteger(m.draw) && m.draw >= 0 && m.draw < DRAWS ? m.draw : null, minutes: num(m.minutes, 0, 600, 0), title: str(m.title, 120), papers: [1, 2, 3, 4].includes(m.papers) ? m.papers : 1 },
    who: { name: str(obj(o.who).name, 60), roll: str(obj(o.who).roll, 20) },
    now: o.now ? readAttempt(o.now) : null,
    done: (Array.isArray(o.done) ? o.done : []).map(readAttempt).filter((a) => a && a.to > 0).slice(0, 12),
  };
}
