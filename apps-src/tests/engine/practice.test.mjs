/* Practice sets: the dice, the codes, the marking, the record kept in the browser and the printed paper; and for every bank:
 * whole questions in hundreds of sets, answers that mark themselves right, answers that agree with SciPy's
 * (tests/ref/practice.json, made by tools/refgen/practice_ref.py from the numbers behind each question),
 * and sets that stay the same once their code has been given out (tests/ref/practice-sets.json). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEPTHS, PER_SET, dice, codeOf, readCode, makeSet, mark, answerText, givenText, howTo, readRecord, bestOf, scoreOf, paperBlocks, toleranceOf, unmark } from '../../engine/practice.js';
import { crc32, docxBytes, BLOCK_KINDS } from '../../engine/docx.js';
import { BANKS } from '../../modules/practice/index.js';
import { REFS } from '../../modules/refs.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../ref/${f}`, import.meta.url)));
const banks = Object.values(BANKS);

test('dice: the same number gives the same throws, within their limits', () => {
  const a = dice(7), b = dice(7);
  for (let i = 0; i < 200; i++) {
    const x = a.int(3, 9); assert.equal(x, b.int(3, 9)); assert.ok(x >= 3 && x <= 9 && Number.isInteger(x));
    const y = a.step(100, 400, 50); assert.equal(y, b.step(100, 400, 50)); assert.ok(y >= 100 && y <= 400 && y % 50 === 0);
    const z = a.num(1, 2, 2); assert.equal(z, b.num(1, 2, 2)); assert.ok(z >= 1 && z <= 2 && Math.abs(z * 100 - Math.round(z * 100)) < 1e-9);
  }
  assert.deepEqual([...a.shuffle([1, 2, 3, 4, 5])].sort(), [1, 2, 3, 4, 5]);
  const seen = new Set(); const d = dice(1); for (let i = 0; i < 400; i++) seen.add(d.int(0, 5)); assert.equal(seen.size, 6);
});

test('codes: written, read back, and refused when they make no sense', () => {
  for (const depth of DEPTHS) for (const version of [1, 2, 11]) {
    const set = { depth, seed: 4821, version };
    assert.deepEqual(readCode(codeOf(set), { newest: 11 }).set, set);
  }
  assert.equal(codeOf({ depth: 'intermediate', seed: 1234 }), 'I1234');
  assert.deepEqual(readCode(' i-1234 ').set, { depth: 'intermediate', seed: 1234, version: 1 });
  assert.deepEqual(readCode('1234', { depth: 'advanced' }).set, { depth: 'advanced', seed: 1234, version: 1 });
  for (const bad of ['', 'I', 'X1234', 'I0', 'I12345678', 'I1234.', 'constructor', null, undefined]) assert.ok(readCode(bad).error, String(bad));
  assert.match(readCode('I1234.2', { newest: 1 }).error, /newer version/);
});

test('marking: numbers with units, commas, percentages, slips and rounding', () => {
  const q = { kind: 'number', dp: 1, unit: '%', answer: 42.36, slips: [{ value: 57.64, say: 'the other part' }] };
  for (const t of ['42.4', '42.36', '42.4%', '42.4 per cent', ' 42.4 ', '42.3']) assert.equal(mark(q, t).ok, true, t);
  assert.equal(mark(q, '57.6').note, 'the other part');
  assert.match(mark(q, '0.424').note, /percentage/);
  assert.match(mark(q, '-42.4').note, /sign/);
  assert.match(mark(q, '43.1').note, /rounding/);
  assert.equal(mark(q, '30').ok, false); assert.equal(mark(q, '30').note, '');
  assert.ok(mark(q, '').error); assert.ok(mark(q, 'forty').error);
  const n = { kind: 'number', dp: 0, answer: 125000, unit: '₹', rel: 0.001 };
  for (const t of ['1,25,000', '₹1,25,000', 'Rs 125000', 'Rs. 1,25,000', '125000', '1.25 lakh', '₹ 1.25 lakh', 'Rs 0.0125 crore']) assert.equal(mark(n, t).ok, true, t);
  for (const t of ['-1,25,000', '-₹ 1,25,000', '−₹ 1,25,000', '₹ -1,25,000', '- Rs 1.25 lakh']) assert.equal(mark({ ...n, answer: -125000 }, t).ok, true, t);
  const lakh = { kind: 'number', dp: 1, answer: 12.5, unit: 'lakh rupees' };
  for (const t of ['12.5', '12.5 lakh', '₹ 12.5 lakh', '0.125 crore']) assert.equal(mark(lakh, t).ok, true, t);
  assert.equal(answerText(lakh), '12.5 lakh rupees');
  for (const t of ['22.4', '22.4 kg/m²', '22.4 kg/m2']) assert.equal(mark({ kind: 'number', dp: 1, answer: 22.41, unit: 'kg/m²' }, t).ok, true, t);
  assert.equal(answerText(n), '₹\u00a01,25,000'); assert.equal(answerText({ ...n, answer: -125000 }), '\u2212₹\u00a01,25,000'); assert.equal(howTo(n), 'A whole number');
  const e = { kind: 'number', exact: true, answer: 12, unit: 'percentage points' };
  assert.equal(mark(e, '12').ok, true); assert.equal(mark(e, '12.0').ok, true); assert.equal(mark(e, '12.2').ok, false); assert.equal(mark(e, '12 percentage points').ok, true);
  const r = { kind: 'number', dp: 1, unit: 'per 100', answer: 3.5 };
  for (const t of ['3.5', '3.5 per 100', '3.5 cases per 100 workers', '35 per 1,000', '0.35 per 10']) assert.equal(mark(r, t).ok, true, t);
  assert.equal(mark(r, '35 per 100').ok, false); assert.equal(mark(r, 'per 100').error, 'Enter a number, such as 12.5');
  const p = { kind: 'p', answer: 0.0312 };
  for (const t of ['0.031', 'p = 0.031', '.0312', '0.0315']) assert.equal(mark(p, t).ok, true, t);
  assert.equal(mark(p, '< 0.001').ok, false); assert.equal(mark(p, '0.04').ok, false);
  const s = { kind: 'p', answer: 0.00004 };
  for (const t of ['<0.001', '< .001', 'p < 0.001', '0.00004', '4e-5']) assert.equal(mark(s, t).ok, true, t);
});

test('marking: one choice and several', () => {
  const c = { kind: 'choice', options: ['a', 'b', 'c'], answer: 'b', why: { a: 'because' } };
  assert.deepEqual(mark(c, 'b'), { ok: true, note: '' }); assert.deepEqual(mark(c, 'a'), { ok: false, note: 'because' }); assert.ok(mark(c, '').error);
  const m = { kind: 'multi', options: ['a', 'b', 'c', 'd'], answer: ['a', 'c'], why: { d: 'no.' } };
  assert.equal(mark(m, ['c', 'a']).ok, true); assert.ok(mark(m, []).error);
  assert.equal(mark(m, ['a', 'd']).note, 'Missed: "c". "d" does not belong: no.');
  assert.equal(answerText(m), 'a; c'); assert.equal(givenText(m, null), 'Not answered'); assert.equal(givenText({ kind: 'number', unit: 'days' }, '3.5'), '3.5 days');
});

test('the record in the browser: the first version, damaged values, and the best score', () => {
  assert.deepEqual(readRecord(75).best, { basic: null, intermediate: 75, advanced: null });
  assert.deepEqual(bestOf(75), { depth: 'intermediate', score: 75 });
  for (const bad of [null, undefined, 'x', [], { best: 'x', now: 5 }, { best: { basic: 140, constructor: 3 }, now: { code: 3, marks: [] } }]) { assert.equal(bestOf(bad), null); assert.equal(readRecord(bad).now, null); }
  const r = readRecord({ best: { basic: 88, advanced: 50 }, now: { code: 'I1234', marks: [{ given: 4, ok: true }, null, { given: ['a'], ok: 'yes' }] } });
  assert.deepEqual(r.now, { code: 'I1234', marks: [{ given: '4', ok: true }, { given: ['a'], ok: false }] });
  assert.deepEqual(bestOf({ best: { basic: 88, advanced: 50 } }), { depth: 'advanced', score: 50 });
  assert.equal(scoreOf([{ ok: true }, { ok: false }], 8), 13);
});

test('banks: names, depths and enough questions of their own', () => {
  for (const b of banks) {
    assert.ok(b.title && b.lede && b.stage && b.version >= 1, b.id);
    assert.equal(new Set(b.items.map((t) => t.id)).size, b.items.length, `${b.id}: two templates share a name`);
    for (const d of DEPTHS) assert.ok(b.items.filter((t) => t.depth === d).length >= 4, `${b.id}: too few ${d} questions`);
    assert.ok(b.items.length >= 16, `${b.id}: ${b.items.length} templates`);
  }
});

const texts = (q) => [q.stem, q.ask, ...(q.options || []), ...q.solution, ...(q.slips || []).map((s) => s.say), ...Object.values(q.why || {}), answerText(q), howTo(q), ...(q.table ? [...q.table.columns, ...q.table.rows.flat()] : [])];
for (const b of banks) {
  test(`bank ${b.id}: whole questions, and answers that mark themselves right`, () => {
    for (const depth of DEPTHS) for (let seed = 1000; seed < 1120; seed++) {
      const set = makeSet(b, { depth, seed });
      assert.equal(set.length, PER_SET);
      assert.equal(new Set(set.map((q) => `${q.stem}|${q.ask}`)).size, PER_SET, `${b.id} ${depth} ${seed}: a question twice`);
      const own = set.filter((q) => q.depth === depth).length; assert.ok(own >= 4, `${b.id} ${depth}: only ${own} of its own depth`);
      for (const q of set) {
        const where = `${b.id}:${q.id} (${codeOf({ depth, seed })})`;
        for (const t of texts(q)) { assert.equal(typeof String(t), 'string'); assert.ok(!/undefined|NaN|Infinity|\[object|\bnull\b(?! hyp)/.test(t), `${where}: ${t}`); assert.ok(!/[ ]{2}|\s[.,;]/.test(String(t)), `${where}: spacing in "${t}"`); }
        assert.match(unmark(q.stem), /[.?!:")]$/, `${where}: ${q.stem}`); assert.match(q.ask, /[?.:]$/, `${where}: ${q.ask}`);
        assert.ok(q.solution.length >= 1 && q.solution.every((l) => l.length > 5), where);
        if (q.kind === 'choice') {
          assert.ok(q.options.length >= 3 && new Set(q.options).size === q.options.length, `${where}: options`); assert.ok(q.options.includes(q.answer), `${where}: answer missing`);
          assert.equal(mark(q, q.answer).ok, true); for (const o of q.options) if (o !== q.answer) assert.equal(mark(q, o).ok, false);
          for (const k of Object.keys(q.why || {})) assert.ok(q.options.includes(k) || q.keep, `${where}: a reason for an option that is not there: ${k}`);
        } else if (q.kind === 'multi') {
          assert.ok(q.options.length >= 4 && new Set(q.options).size === q.options.length, where); assert.ok(q.answer.length >= 1 && q.answer.length < q.options.length && q.answer.every((x) => q.options.includes(x)), where);
          assert.equal(mark(q, q.answer).ok, true);
        } else {
          assert.ok(Number.isFinite(q.answer), where); assert.ok(q.given && Object.keys(q.given).length, `${where}: no numbers for the check`);
          const shown = q.kind === 'p' ? (q.answer < 0.001 ? '< 0.001' : q.answer.toFixed(3)) : answerText(q);
          assert.equal(mark(q, shown).ok, true, `${where}: its own answer ${shown} is marked wrong`);
          if (q.exact) assert.ok(Number.isInteger(q.answer), `${where}: ${q.answer}`);
          for (const s of q.slips || []) if (Number.isFinite(s.value) && Math.abs(s.value - q.answer) > 3 * toleranceOf(q)) { const r = mark(q, String(Number(s.value.toPrecision(12)))); assert.equal(r.ok, false, where); }
        }
      }
    }
  });
}

test('banks: every calculated answer agrees with the independent one', () => {
  const ref = read('practice.json'), left = new Set(banks.flatMap((b) => b.items.map((t) => `${b.id}:${t.id}`)));
  const done = new Map();
  for (const r of ref.cases) {
    const t = BANKS[r.bank]?.items.find((x) => x.id === r.item);
    assert.ok(t, `${r.bank}:${r.item} is in the reference and not in the bank`);
    const q = t.make(dice(r.seed));
    assert.ok(Math.abs(q.answer - r.answer) <= 1e-6 * Math.max(1, Math.abs(r.answer)), `${r.bank}:${r.item} seed ${r.seed}: ${q.answer} against ${r.answer}`);
    done.set(`${r.bank}:${r.item}`, (done.get(`${r.bank}:${r.item}`) || 0) + 1);
  }
  for (const k of left) { const [b, i] = k.split(':'); const q = BANKS[b].items.find((x) => x.id === i).make(dice(3)); if (q.kind === 'number' || q.kind === 'p') assert.ok((done.get(k) || 0) >= 20, `${k}: ${done.get(k) || 0} independent answers`); }
});

/* A code already given to a class must keep its questions. When a bank grows, give the new templates `since: 2` and raise its version;
 * when a mistake in a question is corrected, run tools/refgen/practice_sets.mjs and say so in BUILD-LOG.md. */
export const printOf = (bank, set) => crc32(new TextEncoder().encode(makeSet(bank, set).map((q) => JSON.stringify([q.id, q.stem, q.ask, q.options, answerText(q)])).join('\n'))).toString(16);
test('banks: codes given out keep their questions', () => {
  const kept = read('practice-sets.json');
  for (const [id, sets] of Object.entries(kept)) for (const [code, print] of Object.entries(sets)) {
    assert.ok(BANKS[id], id);
    assert.equal(printOf(BANKS[id], readCode(code, { newest: 99 }).set), print, `${id} ${code}: the questions behind this code have changed`);
  }
  for (const b of banks) assert.ok(kept[b.id], `${b.id}: run node tools/refgen/practice_sets.mjs`);
});

test('the printed paper: every question, the key on its own page, blocks that Word knows', () => {
  for (const b of banks) for (const depth of DEPTHS) {
    const qs = makeSet(b, { depth, seed: 2468 }), blocks = paperBlocks(qs, { title: b.title, code: 'X2468', depth, app: '#TEST-APP' });
    assert.ok(blocks.every((x) => BLOCK_KINDS.includes(x.kind)));
    const cut = blocks.findIndex((x) => x.kind === 'break'), before = JSON.stringify(blocks.slice(0, cut)), after = JSON.stringify(blocks.slice(cut));
    for (const q of qs) { assert.ok(before.includes(JSON.stringify(unmark(q.stem)).slice(1, -1))); assert.ok(!before.includes(JSON.stringify(unmark(q.solution[0])).slice(1, -1)), `${b.id}:${q.id}: the working stands beside the question`); assert.ok(after.includes(JSON.stringify(unmark(q.solution[0])).slice(1, -1))); }
    assert.ok(docxBytes(blocks, { title: b.title }).length > 1000);
  }
  assert.ok(!paperBlocks(makeSet(banks[0], { depth: 'basic', seed: 1 }), { title: 't', code: 'B1', depth: 'basic', app: 'a', key: false }).some((x) => x.kind === 'break'));
});

test('references: no key and no DOI twice', () => {
  const src = readFileSync(new URL('../../modules/refs.js', import.meta.url), 'utf8');
  const keys = [...src.matchAll(/^ {2}([A-Za-z0-9]+): \{ text:/gm)].map((m) => m[1]);
  assert.equal(new Set(keys).size, keys.length, keys.filter((k, i) => keys.indexOf(k) !== i).join(', '));
  assert.equal(keys.length, Object.keys(REFS).length);
  const dois = Object.entries(REFS).filter(([, r]) => r.doi).map(([k, r]) => [r.doi.toLowerCase(), k]), seen = new Map();
  for (const [doi, k] of dois) { assert.ok(!seen.has(doi), `${k} and ${seen.get(doi)} are the same paper`); seen.set(doi, k); }
});
