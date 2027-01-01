/* The results of a class: marks, what to teach again, and how each question did (classical test theory).
 * Checked against R (psych) and a separate calculation in Python (tests/ref/itemanalysis.json). No DOM here. */
import { answerText, mark } from './practice.js';
import { PAPERS, answerOf, arrange, readSlips, readTestCode, testResult } from './classtest.js';
import { parseNumber } from './format.js';
import { colName } from './xlsx.js';

/** A question is neither too hard nor too easy at 30 to 70% right, and tells the best from the weakest at a discrimination of 0.25 or more
 * (Hingorjo 2012, Gajjar 2014). A wrong option works when 5% choose it (Tarrant 2009). `teach`, and the numbers of students, are our own. */
export const LIMITS = { easy: 0.7, hard: 0.3, good: 0.25, working: 0.05, teach: 0.5, groups: 10, steady: 30 };
const mean = (x) => x.reduce((s, v) => s + v, 0) / x.length;
/** The spread of these students themselves, so dividing by n. */
const spread = (x) => { const m = mean(x); return Math.sqrt(mean(x.map((v) => (v - m) ** 2))); };

/** The weight of each student in the best and in the weakest third. Students with the same mark at the border share its places,
 * so that the order of the list makes no difference. */
export function thirds(totals) {
  const k = Math.max(1, Math.round(totals.length / 3)), weigh = (up) => {
    let left = k;
    const w = new Map();
    for (const t of [...new Set(totals)].sort((a, b) => (up ? b - a : a - b))) { const n = totals.filter((x) => x === t).length; w.set(t, Math.min(1, left / n)); left = Math.max(0, left - n); }
    return totals.map((t) => w.get(t));
  };
  return { k, high: weigh(true), low: weigh(false) };
}

/** How the questions did. right: one row of true and false for each student. */
export function itemStatistics(right) {
  const n = right.length, k = n ? right[0].length : 0, totals = right.map((r) => r.filter(Boolean).length), sd = n ? spread(totals) : 0, t = n ? thirds(totals) : null;
  const items = Array.from({ length: k }, (_, j) => {
    const x = right.map((r) => (r[j] ? 1 : 0)), p = mean(x), rest = totals.map((v, i) => v - x[i]), sx = Math.sqrt(p * (1 - p)), sr = spread(rest);
    const d = n >= LIMITS.groups ? x.reduce((s, v, i) => s + v * (t.high[i] - t.low[i]), 0) / t.k : null;
    const r = n >= LIMITS.groups && sx > 0 && sr > 0 ? (mean(x.map((v, i) => v * rest[i])) - p * mean(rest)) / (sx * sr) : null;
    return { p, d, r };
  });
  const kr20 = k > 1 && n > 1 && sd > 0 ? (k / (k - 1)) * (1 - items.reduce((s, x) => s + x.p * (1 - x.p), 0) / sd ** 2) : null;
  return { n, k, totals, mean: n ? mean(totals) : null, sd: n > 1 ? sd * Math.sqrt(n / (n - 1)) : null, kr20, sem: kr20 !== null && kr20 >= 0 ? sd * Math.sqrt(n / (n - 1)) * Math.sqrt(1 - kr20) : null, items };
}

/* --------------------------------------------- who answered what --- */
/** Lines typed from papers: roll number, the letter of the paper (not needed when there was one), and the answers in the order of that paper,
 * with "-" for none: "23 B a c ad 12.5 -". Choices alone may stand together: "23 B acbd-a". */
export function readTyped(text, questions, code) {
  const rows = [], problems = [], n = questions.length;
  String(text ?? '').split(/\r?\n/).forEach((line, at) => {
    let w = line.trim().split(/[\s,;]+/).filter(Boolean);
    if (!w.length) return;
    const tail = w[w.length - 1];
    if (w.length <= 3 && n > 3 && tail.length === n && /^[a-h-]+$/i.test(tail)) w = [...w.slice(0, -1), ...tail];
    const paper = w.length === n + 2 && /^[A-D]$/i.test(w[1]) ? PAPERS.indexOf(w[1].toUpperCase()) : 0;
    if (w.length !== n + 1 && !(w.length === n + 2 && /^[A-D]$/i.test(w[1]))) { problems.push(`Line ${at + 1}: ${Math.max(0, w.length - 1)} answers instead of ${n}`); return; }
    const mine = arrange(questions, paper, code), words = w.slice(-n), given = {};
    mine.forEach((q, i) => { const g = answerOf(q, words[i]); if (g === null && words[i] !== '-') problems.push(`Line ${at + 1}, answer ${i + 1}: "${words[i]}" is none of the options`); given[q.no] = g; });
    rows.push({ roll: w[0], name: '', given, paper: PAPERS[paper], ok: true, tries: 1, minutes: null });
  });
  return { rows, problems };
}

/** What a text holds: slips, or typed lines for the test of `code`. The test of `code`, or else of most slips, is taken. A slip sent
 * twice counts once; of several tries of one student (the same name and roll number) the first counts. */
export function readClass(text, { banks, makeTest, code = '' }) {
  const slips = readSlips(text), count = new Map();
  slips.forEach((s) => count.set(s.code, (count.get(s.code) || 0) + 1));
  const wanted = readTestCode(code), best = wanted.code && (count.has(wanted.code) || !slips.length) ? wanted.code : [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
  const codes = [...count].sort((a, b) => b[1] - a[1]).map(([c, n]) => ({ code: c, n }));
  if (!best) return { codes, rows: [], problems: [], questions: null, code: '', error: code && wanted.error ? wanted.error : '' };
  const { test } = readTestCode(best), questions = makeTest(banks, test);
  if (!questions) return { codes, rows: [], problems: [], questions: null, code: best, error: 'This test has topics that are not in this app. Use the app in which it was made' };
  if (!slips.length) { const typed = readTyped(text, questions, best); return { codes, ...typed, questions, test, code: best, error: '' }; }
  const problems = [], by = new Map();
  for (const s of slips.filter((x) => x.code === best)) {
    if (s.words.length !== questions.length) { problems.push(`${s.name || s.roll || 'A slip'}: ${s.words.length} answers instead of ${questions.length}`); continue; }
    const row = { roll: s.roll, name: s.name, paper: 'Phone', ok: s.ok, tries: s.tries, minutes: Number.isFinite(s.minutes) ? s.minutes : null, words: s.words.join(' '), given: Object.fromEntries(questions.map((q, i) => [q.no, answerOf(q, s.words[i])])) };
    const who = s.roll || s.name ? `${s.roll}|${s.name}`.toLowerCase() : `?${by.size}`, old = by.get(who);
    if (!old) by.set(who, { ...row, sent: 1 });
    else if (old.tries !== row.tries || s.words.join(' ') !== old.words) { const first = row.tries < old.tries ? row : old; by.set(who, { ...first, sent: old.sent + 1 }); }
  }
  return { codes, rows: [...by.values()], problems, questions, test, code: best, error: '' };
}

/* --------------------------------------------------- the class as a whole --- */
const byRoll = (a, b) => String(a.roll || a.name).localeCompare(String(b.roll || b.name), 'en', { numeric: true });

/** Everything that the page and the workbook show. questions: as in paper A; rows: from readClass or readTyped. */
export function classResult(questions, rows) {
  const rolls = rows.map((s) => String(s.roll || '').toLowerCase()).filter(Boolean);
  const students = [...rows].sort(byRoll).map((s) => { const r = testResult(questions, s.given); return { ...s, twice: rolls.filter((x) => x === String(s.roll).toLowerCase()).length > 1, right: r.right, score: r.score, marks: r.marks }; });
  const n = students.length, stats = itemStatistics(students.map((s) => s.marks.map((m) => m.ok)));
  const items = questions.map((q, j) => {
    const said = new Map(), right = q.options ? [].concat(q.answer) : [answerText(q)];
    let blank = 0;
    students.forEach((s) => {
      const { given: g, ok } = s.marks[j];
      if (g === null) { blank++; return; }
      // Numbers: everything that counts as right is one answer, and 2.8 and 2.80 are the same.
      const v = q.options ? 0 : parseNumber(g), words = q.options ? [].concat(g) : [ok ? right[0] : Number.isFinite(v) ? String(Number(v.toPrecision(6))) : String(g).trim()];
      words.forEach((w) => said.set(w, (said.get(w) || 0) + 1));
    });
    const options = (q.options || [...new Set([...right, ...said.keys()])]).map((w) => ({ text: w, n: said.get(w) || 0, share: n ? (said.get(w) || 0) / n : 0, right: right.includes(w) }));
    if (!q.options) options.sort((a, b) => b.n - a.n);
    const wrong = options.filter((o) => !o.right && o.n > 0).sort((a, b) => b.n - a.n)[0] || null;
    const idle = q.kind === 'choice' ? options.filter((o) => !o.right && o.share < LIMITS.working).length : null;
    return { q, no: q.no, topic: q.topic, answer: answerText(q).replace(/[«»]/g, ''), ...stats.items[j], blank, options, wrong: wrong && { ...wrong, note: q.options ? '' : mark(q, wrong.text).note || '' }, idle, ...verdictOf(stats.items[j], n) };
  });
  const topics = new Map();
  items.forEach((x) => { const t = topics.get(x.topic) || { id: x.topic, n: 0, p: 0 }; t.n++; t.p += x.p; topics.set(x.topic, t); });
  return { ...stats, students, items, topics: [...topics.values()].map((t) => ({ ...t, p: t.p / t.n })).sort((a, b) => a.p - b.p) };
}

/** What the figures of a question suggest: { flag: 'look' | 'teach' | 'easy' | 'fine', say }. */
export function verdictOf({ p, d }, n) {
  if (!n) return { flag: 'fine', say: '' };
  if (d !== null && d < 0) return { flag: 'look', say: 'The weaker students did better here than the best. Was the question misleading, or taught in another way?' };
  if (p < LIMITS.teach) return { flag: 'teach', say: `Fewer than half were right: teach it again.${d !== null && d >= LIMITS.good ? ' The best third of the class knows it better than the weakest.' : ''}` };
  if (p > LIMITS.easy) return { flag: 'easy', say: 'Most know it.' };
  if (d !== null && d < LIMITS.good) return { flag: 'look', say: 'It hardly tells the best students from the weakest. Was it clear?' };
  return { flag: 'fine', say: 'Neither too easy nor too hard, and it tells the best students from the weakest.' };
}

/** The workbook: marks, questions, answers. titles: { topic: name }. */
export function classSheets(r, { code, title, titles }) {
  const head = (xs) => xs.map((v) => ({ v, s: 'head' })), cell = (v) => ({ v, s: 'cell' }), n = r.n, k = r.k, last = 4 + n;
  const word = (q, g) => (g === null ? '-' : q.options ? [].concat(g).map((x) => 'abcdefgh'[q.options.indexOf(x)]).sort().join('') : String(g));
  return [
    {
      name: 'Marks', cols: [14, 30, 10, 10, 10, 10, 34], freeze: { row: 4, col: 2 },
      rows: [
        [{ v: `${title}: marks`, s: 'title' }], [{ v: `Test ${code}. ${k} questions, one mark each. ${n} students.`, s: 'note' }], [],
        head(['Roll number', 'Name', 'Marks', 'Per cent', 'Minutes', 'Paper', 'To look at']),
        ...r.students.map((s, i) => [cell(s.roll), cell(s.name), { v: s.right, s: 'cell', f: `COUNTIF(Answers!C${5 + i}:${colName(1 + k)}${5 + i},"1*")` }, { v: s.right / k, s: 'percent', f: `C${5 + i}/${k}` }, cell(s.minutes), cell(s.paper), { v: remarkOf(s), s: 'cell' }]),
        [{ v: 'Mean', s: 'bold' }, null, { v: n ? Number(r.mean.toFixed(1)) : null, s: 'bold', f: n ? `ROUND(AVERAGE(C5:C${last}),1)` : undefined }, { v: n ? r.mean / k : null, s: 'percent', f: n ? `AVERAGE(D5:D${last})` : undefined }],
      ],
    },
    {
      name: 'Questions', wide: true, cols: [8, 30, 60, 34, 12, 14, 14, 14, 40, 60], freeze: { row: 4, col: 1 },
      rows: [
        [{ v: `${title}: questions`, s: 'title' }], [{ v: 'Right: share of all students. Discrimination: best third less weakest third. Correlation: with the marks in the other questions.', s: 'note' }], [],
        head(['Number', 'Topic', 'Question', 'Right answer', 'Right', 'Not answered', 'Discrimination', 'Correlation', 'Most common wrong answer', 'What it suggests']),
        ...r.items.map((x) => [cell(x.no), cell(titles[x.topic] || x.topic), { v: `${x.q.stem} ${x.q.ask}`.replace(/[«»]/g, ''), s: 'wrap' }, { v: x.answer, s: 'wrap' }, { v: x.p, s: 'percent' }, cell(x.blank), cell(x.d === null ? null : Number(x.d.toFixed(2))), cell(x.r === null ? null : Number(x.r.toFixed(2))), { v: x.wrong ? `${x.wrong.text} (${x.wrong.n})`.replace(/[«»]/g, '') : '', s: 'wrap' }, { v: x.say, s: 'wrap' }]),
      ],
    },
    {
      name: 'Answers', wide: true, cols: [14, 30, ...r.items.map(() => 8)], freeze: { row: 4, col: 2 },
      rows: [
        [{ v: `${title}: answers`, s: 'title' }], [{ v: 'The first figure is the mark (1 or 0), then the answer in the order of paper A. "-" stands for no answer.', s: 'note' }], [],
        head(['Roll number', 'Name', ...r.items.map((x) => x.no)]),
        ...r.students.map((s) => [cell(s.roll), cell(s.name), ...s.marks.map((m, j) => cell(`${m.ok ? 1 : 0} ${word(r.items[j].q, m.given)}`))]),
      ],
    },
  ];
}
/** What a teacher should look at before the marks count. */
export const remarkOf = (s) => [s.ok === false ? 'The slip was changed after it was made' : '', s.tries > 1 ? `Try ${s.tries}` : '', s.sent > 1 ? `${s.sent} different slips, the first try counts` : '', s.twice ? 'Roll number used twice' : '', !s.roll && !s.name ? 'No name' : ''].filter(Boolean).join('; ');
