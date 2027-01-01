/* The results of a class: the figures against R, the slips and typed lines, and the workbook as LibreOffice works it out. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PAPERS, arrange, makeTest, slipText, testCode } from '../../engine/classtest.js';
import { LIMITS, classResult, classSheets, itemStatistics, readClass, readTyped, remarkOf, thirds, verdictOf } from '../../engine/itemanalysis.js';
import { xlsxBytes } from '../../engine/xlsx.js';
import { mulberry32 } from '../../engine/random.js';
import { BANKS } from '../../modules/practice/index.js';
import { REFS } from '../../modules/refs.js';
import { calculated, canCalculate } from './helpers.mjs';

const T = { edition: 0, depths: ['basic', 'intermediate'], n: 20, draw: 77, topics: ['measures', 'stratified', 'diagnostic', 'design-chooser'] }, CODE = testCode(T), QS = makeTest(BANKS, T);
const r = mulberry32(99), int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1)), read = (text, code = '') => readClass(text, { banks: BANKS, makeTest, code });
const right = (q) => (q.options ? q.answer : q.answer.toFixed((q.dp ?? 0) + 1));
/** Answers by lot: the right one with chance p. */
const answers = (p, qs = QS) => Object.fromEntries(qs.map((q) => [q.no, r() < 0.05 ? null : r() < p ? right(q) : q.kind === 'multi' ? [q.options[int(0, q.options.length - 1)]] : q.options ? q.options[int(0, q.options.length - 1)] : String(int(1, 90))]));
const CLASS = Array.from({ length: 40 }, (_, i) => ({ name: `Student ${i + 1}`, roll: String(i + 1), given: answers(0.3 + i / 80) }));
const slip = (s, more = {}) => slipText({ code: CODE, questions: QS, minutes: 12, ...s, ...more });

test('reliability, correlation and discrimination as in R', () => {
  const ref = JSON.parse(readFileSync(new URL('../ref/itemanalysis.json', import.meta.url), 'utf8'));
  assert.ok(ref.cases.length >= 7);
  for (const c of ref.cases) {
    const s = itemStatistics(c.x.map((row) => [...row].map((v) => v === '1'))), same = (a, b, what) => assert.ok(a === b || Math.abs(a - b) < 1e-10, `${c.n} students, ${what}: ${a} ${b}`);
    assert.equal(s.n, c.n); assert.equal(s.k, c.k); same(s.kr20, c.kr20, 'KR-20'); same(s.sd, c.sd, 'SD');
    s.items.forEach((x, j) => { same(x.p, c.p[j], 'p'); same(x.r, c.r[j], 'r'); same(x.d, c.d[j], 'd'); });
  }
});

test('the best and the weakest third: as many students on both sides, whatever the order of the list', () => {
  for (let k = 0; k < 200; k++) {
    const t = Array.from({ length: int(3, 60) }, () => int(0, 10)), a = thirds(t), sum = (x) => x.reduce((s, v) => s + v, 0);
    assert.ok(Math.abs(sum(a.high) - a.k) < 1e-9 && Math.abs(sum(a.low) - a.k) < 1e-9);
    const at = t.map((_, i) => i).sort(() => r() - 0.5), b = thirds(at.map((i) => t[i]));
    at.forEach((i, j) => { assert.ok(Math.abs(b.high[j] - a.high[i]) < 1e-12); assert.ok(Math.abs(b.low[j] - a.low[i]) < 1e-12); });
  }
  assert.equal(itemStatistics([]).n, 0);
  const nine = itemStatistics(Array.from({ length: LIMITS.groups - 1 }, (_, i) => [i > 3, i > 5]));
  assert.ok(nine.items.every((x) => x.d === null && x.r === null), 'no comparison of thirds in a very small class');
  assert.equal(itemStatistics([[true, true], [true, true]]).kr20, null);
});

test('slips become the same marks as on the phones, in any order, and twice is once', () => {
  const text = [...CLASS].reverse().map((s) => slip(s)).join('\n\n'), a = read(text), b = read(`${text}\n${slip(CLASS[3])}`), R = classResult(a.questions, a.rows);
  assert.equal(a.code, CODE); assert.equal(a.rows.length, 40); assert.equal(b.rows.length, 40); assert.deepEqual(a.problems, []);
  assert.deepEqual(R.students.map((s) => s.roll), CLASS.map((s) => s.roll), 'by roll number, 2 before 10');
  assert.ok(R.students.every((s) => remarkOf(s) === ''));
  const direct = classResult(QS, CLASS.map((s) => ({ ...s, ok: true, tries: 1 })));
  assert.deepEqual(R.students.map((s) => s.right), direct.students.map((s) => s.right)); assert.equal(R.kr20, direct.kr20);
  R.items.forEach((x, j) => {
    assert.equal(x.n, undefined); const said = x.options.reduce((s, o) => s + o.n, 0) + x.blank;
    assert.ok(x.q.kind === 'multi' ? said >= 40 : said === 40, `${x.no}: ${said} answers`);
    if (x.q.kind !== 'multi') assert.ok(Math.abs(x.options.filter((o) => o.right).reduce((s, o) => s + o.n, 0) / 40 - x.p) < 1e-12, `${x.no}: the right option and the share of right answers`);
    assert.ok(x.say && ['look', 'teach', 'easy', 'fine'].includes(x.flag)); assert.equal(x.no, j + 1);
  });
  assert.ok(Math.abs(R.topics.reduce((s, t) => s + t.p * t.n, 0) / 20 - R.mean / 20) < 1e-12);
  assert.ok(R.topics.every((t, i) => !i || t.p >= R.topics[i - 1].p), 'the weakest topic first');
});

test('what a teacher should look at: changed slips, later tries, a roll number used twice, several tests', () => {
  const [a, b, c] = CLASS, other = testCode({ ...T, draw: 3 });
  const two = read([slip(a), slip({ ...a, given: b.given }, { tries: 2 }), slip(b).replace(/Result: \d+/, 'Result: 20'), slip({ ...c, roll: '2' })].join('\n')), R = classResult(two.questions, two.rows);
  assert.deepEqual(R.students.map((s) => remarkOf(s)), ['2 different slips, the first try counts', 'The slip was changed after it was made; Roll number used twice', 'Roll number used twice']);
  assert.equal(R.students[0].right, classResult(QS, [{ ...a, ok: true, tries: 1 }]).students[0].right, 'the first try counts');
  const alone = read(slip(a, { tries: 3 })); assert.match(remarkOf(classResult(alone.questions, alone.rows).students[0]), /Try 3/);
  const mixed = [slip(a), slip(b), slipText({ code: other, questions: makeTest(BANKS, { ...T, draw: 3 }), given: {}, name: 'x', roll: '9' })].join('\n');
  assert.equal(read(mixed).code, CODE); assert.equal(read(mixed).codes.length, 2); assert.equal(read(mixed, other).rows.length, 1);
  const short = read(slip(a).replace(/Answers: \S+ /, 'Answers: ')); assert.equal(short.rows.length, 0); assert.match(short.problems[0], /19 answers instead of 20/);
  const nobody = read([slip({ given: a.given }), slip({ given: b.given })].join('\n')); assert.equal(nobody.rows.length, 2, 'slips without a name are not thrown together');
});

test('answers typed from paper, in every order of the paper', () => {
  for (const [v, letter] of PAPERS.entries()) {
    const mine = arrange(QS, v, CODE), line = (s) => `${s.roll} ${letter.toLowerCase()} ${mine.map((q) => { const g = s.given[q.no]; return g === null ? '-' : q.options ? [].concat(g).map((x) => 'abcdefgh'[q.options.indexOf(x)]).join('') : g; }).join(' ')}`;
    const t = read(CLASS.map(line).join('\n'), CODE), R = classResult(t.questions, t.rows), want = classResult(QS, CLASS.map((s) => ({ ...s, ok: true, tries: 1 })));
    assert.deepEqual(t.problems, []); assert.deepEqual(R.students.map((s) => s.right), want.students.map((s) => s.right)); assert.equal(R.students[0].paper, letter);
  }
  const W = { edition: 0, depths: ['basic'], n: 5, draw: 0, topics: ['design-chooser'] }, qs = makeTest(BANKS, W), code = testCode(W);
  assert.ok(qs.every((q) => q.kind === 'choice'));
  const run = readTyped('7 abcb-\n\n8, a, b, c, b, a\n9 B abcba\n10 abc\n11 a b c b z', qs, code);
  assert.deepEqual(run.rows.map((x) => [x.roll, x.paper]), [['7', 'A'], ['8', 'A'], ['9', 'B'], ['11', 'A']]); assert.deepEqual(run.problems, ['Line 5: 1 answers instead of 5', 'Line 6, answer 5: "z" is none of the options']);
  assert.equal(run.rows[0].given[5], null);
  assert.ok(read('7 abcb-').rows.length === 0 && read('7 abcb-', 'nonsense').error && read('', '').rows.length === 0);
  for (const junk of [null, undefined, {}, '<script>', 'Class test']) assert.deepEqual(read(junk).rows, []);
});

test('what the figures suggest', () => {
  assert.equal(verdictOf({ p: 0.6, d: -0.1 }, 40).flag, 'look'); assert.equal(verdictOf({ p: 0.4, d: 0.5 }, 40).flag, 'teach'); assert.equal(verdictOf({ p: 0.9, d: 0.1 }, 40).flag, 'easy');
  assert.equal(verdictOf({ p: 0.6, d: 0.1 }, 40).flag, 'look'); assert.equal(verdictOf({ p: 0.6, d: 0.3 }, 40).flag, 'fine'); assert.equal(verdictOf({ p: 0.6, d: null }, 5).flag, 'fine');
  for (const id of ['gajjar2014', 'hingorjo2012', 'tarrant2009', 'tavakol2011', 'downing2004']) assert.ok(REFS[id], id);
});

test('the workbook: marks that a spreadsheet works out again, and every answer', (t) => {
  const a = read(CLASS.map((s) => slip(s)).join('\n')), R = classResult(a.questions, a.rows), sheets = classSheets(R, { code: CODE, title: 'Unit Test', titles: {} });
  assert.deepEqual(sheets.map((s) => s.name), ['Marks', 'Questions', 'Answers']); assert.ok(xlsxBytes(sheets).length > 5000);
  assert.ok(!/undefined|NaN/.test(JSON.stringify(sheets)));
  assert.deepEqual(sheets[1].rows.slice(4).map((x) => x[3].v), R.items.map((x) => x.answer));
  if (!canCalculate()) { t.skip('soffice or openpyxl is not installed'); return; }
  const [marks] = calculated([sheets], 'Marks');
  R.students.forEach((s, i) => { assert.equal(marks[4 + i][2], s.right, s.roll); assert.ok(Math.abs(marks[4 + i][3] - s.right / 20) < 1e-9); });
  assert.ok(Math.abs(marks[44][2] - R.mean) < 0.0501); assert.ok(Math.abs(marks[44][3] - R.mean / 20) < 1e-9);
});
