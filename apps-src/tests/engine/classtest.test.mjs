/* Class tests: the code, the questions behind it, the orders, the marking, the slip and the printed paper; and the QR code. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEPTHS, answerText, unmark } from '../../engine/practice.js';
import { COUNTS, EDITIONS, NEWEST, answerOf, arrange, depthWords, makeTest, newDraw, nextDraw, openQuestions, readSlips, readTestCode, readTests, slipText, testCode, testPaper, testResult } from '../../engine/classtest.js';
import { BLOCK_KINDS, crc32, docxBytes } from '../../engine/docx.js';
import { qrCode, qrPath } from '../../engine/qr.js';
import { mulberry32 } from '../../engine/random.js';
import { BANKS } from '../../modules/practice/index.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../ref/${f}`, import.meta.url)));
const r = mulberry32(2027), int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
/** A test drawn by lot. */
const draw = () => {
  const all = EDITIONS[NEWEST].topics, k = int(1, 12), topics = new Set(); while (topics.size < k) topics.add(all[int(0, all.length - 1)]);
  const depths = DEPTHS.filter(() => r() < 0.5); return { edition: NEWEST, topics: all.filter((t) => topics.has(t)), depths: depths.length ? depths : ['basic'], n: COUNTS[int(0, COUNTS.length - 1)], draw: int(0, 255) };
};
const TESTS = Array.from({ length: 60 }, draw);
/** The right answer as somebody would give it. */
const right = (q) => (q.options ? q.answer : q.kind === 'p' ? String(q.answer.toFixed(4)) : String(q.dp ? q.answer.toFixed(q.dp + 1) : Math.round(q.answer)));

test('the newest edition knows every bank, at its version', () => {
  const { topics, versions } = EDITIONS[NEWEST];
  assert.deepEqual([...topics].sort(), Object.keys(BANKS).sort(), 'a new bank goes at the end of the topics of a new edition');
  for (const t of topics) assert.equal(versions[t] || 1, BANKS[t].version || 1, `${t}: its new version needs a new edition`);
  EDITIONS.slice(1).forEach((e, i) => assert.deepEqual(e.topics.slice(0, EDITIONS[i].topics.length), EDITIONS[i].topics, 'topics are only added at the end'));
  assert.ok(topics.length <= 38 && EDITIONS.length <= 8);
});

test('a code is read back as it was made, however it is typed', () => {
  for (const t of TESTS) {
    const code = testCode(t);
    assert.match(code, /^[0-9A-HJKMNP-TV-Z]{4}(-[0-9A-HJKMNP-TV-Z]{4}){2}$/);
    for (const x of [code, code.toLowerCase(), code.replace(/-/g, ''), ` ${code.replace(/-/g, ' ')} `, code.replace(/0/g, 'O').replace(/1/g, 'l'), code.replace(/-/g, '\u2011')]) assert.deepEqual(readTestCode(x), { test: t, code });
  }
  assert.equal(new Set(TESTS.map(testCode)).size, TESTS.length);
});

test('every wrong character and every swap of neighbours is found', () => {
  const CHARS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  for (const t of TESTS.slice(0, 12)) {
    const c = testCode(t).replace(/-/g, '');
    for (let i = 0; i < 12; i++) {
      for (const x of CHARS) if (x !== c[i]) assert.ok(readTestCode(c.slice(0, i) + x + c.slice(i + 1)).error, `${c}: ${x} at ${i}`);
      if (i < 11 && c[i] !== c[i + 1]) assert.ok(readTestCode(c.slice(0, i) + c[i + 1] + c[i] + c.slice(i + 2)).error, `${c}: swap at ${i}`);
    }
  }
  for (const x of ['', 'I1234', null, undefined, {}, '1PK8-1X00-000', 'ÄÖÜ8-1X00-000V', '<script>alert']) assert.ok(readTestCode(x).error);
  // A code of a later edition, or with a topic that this app does not know, asks for an update.
  const later = (bits) => { const v = []; for (let i = 0; i < 55; i += 5) v.push(parseInt(bits.slice(i, i + 5), 2)); const tw = (x) => ((x << 1) ^ (x & 16 ? 37 : 0)) & 31; return [...v, tw(v.reduce((a, b) => tw(a) ^ b, 0))].map((i) => CHARS[i]).join(''); };
  assert.match(readTestCode(later(`111${'001'}${'010'}${'00000001'}${'1'.padEnd(38, '0')}`)).error, /newer version/);
  assert.match(readTestCode(later(`000${'001'}${'010'}${'00000001'}${'1'.padStart(38, '0')}`)).error, /newer version/);
  assert.match(readTestCode(later(`000${'000'}${'010'}${'00000001'}${'1'.padEnd(38, '0')}`)).error, /not the code/);
  assert.match(readTestCode(later('0'.repeat(55))).error, /not the code/);
});

test('a test has its questions from every topic and depth, as evenly as can be', () => {
  for (const t of TESTS) {
    const qs = makeTest(BANKS, t), per = (k) => qs.reduce((m, q) => m.set(q[k], (m.get(q[k]) || 0) + 1), new Map());
    const enough = t.n / t.topics.length / t.depths.length <= 7; // a topic has at least 7 templates at each depth
    assert.ok(enough ? qs.length === t.n : qs.length <= t.n && qs.length >= Math.min(t.n, 7 * t.topics.length * t.depths.length), `${testCode(t)}: ${qs.length} of ${t.n}`); assert.deepEqual(qs.map((q) => q.no), qs.map((_, i) => i + 1));
    const topics = [...per('topic').values()], depths = [...per('depth').values()];
    assert.equal(topics.length, Math.min(t.topics.length, t.n)); assert.equal(depths.length, t.depths.length);
    if (enough) { assert.ok(Math.max(...topics) - Math.min(...topics) <= 1); assert.ok(Math.max(...depths) - Math.min(...depths) <= 1); }
    assert.equal(new Set(qs.map((q) => `${q.stem}|${q.ask}`)).size, qs.length, 'a question twice');
    assert.deepEqual(qs.map((q) => DEPTHS.indexOf(q.depth)), qs.map((q) => DEPTHS.indexOf(q.depth)).sort(), 'the easier ones first');
    const few = new Map(); for (const q of qs) { const k = `${q.topic}:${q.id}`; few.set(k, (few.get(k) || 0) + 1); }
    if (t.n / t.topics.length <= 4) assert.ok([...few.values()].every((n) => n === 1), 'a template twice although others were left');
    // The order in which the topics were ticked makes no difference.
    assert.deepEqual(makeTest(BANKS, { ...t, topics: [...t.topics].reverse(), depths: [...t.depths].reverse() }).map((q) => q.stem), qs.map((q) => q.stem));
  }
  assert.equal(makeTest({ ...BANKS, 'p-values': undefined }, { edition: 0, topics: ['p-values'], depths: ['basic'], n: 5, draw: 1 }), null);
  assert.equal(nextDraw(255), 0); for (const x of [0, 0.5, 0.9999]) assert.ok(newDraw(() => x) >= 0 && newDraw(() => x) < 256);
});

test('codes that were given out keep their questions', () => {
  const print = (qs) => crc32(new TextEncoder().encode(qs.map((q) => JSON.stringify([q.no, q.topic, q.id, q.stem, q.ask, q.options, answerText(q)])).join('\n'))).toString(16);
  const kept = Object.entries(read('class-tests.json'));
  assert.ok(kept.length >= 8 * EDITIONS.length);
  for (const [code, prints] of kept) { const qs = makeTest(BANKS, readTestCode(code).test); assert.deepEqual([qs, arrange(qs, 1, code), arrange(qs, 4711, code)].map(print), prints, `${code}: the questions behind this code have changed`); }
});

test('another order: the same questions and options, the easier ones still first', () => {
  for (const t of TESTS.slice(0, 20)) {
    const code = testCode(t), qs = makeTest(BANKS, t), seen = new Set([JSON.stringify(qs.map((q) => q.no))]);
    assert.equal(arrange(qs, 0, code), qs);
    for (const v of [1, 2, 3, 5000]) {
      const b = arrange(qs, v, code); seen.add(JSON.stringify(b.map((q) => q.no)));
      assert.deepEqual(b.map((q) => q.no).sort((x, y) => x - y), qs.map((q) => q.no));
      assert.deepEqual(b.map((q) => DEPTHS.indexOf(q.depth)), qs.map((q) => DEPTHS.indexOf(q.depth)));
      for (const q of b) { const o = qs[q.no - 1]; assert.equal(q.stem, o.stem); if (q.options) { assert.deepEqual([...q.options].sort(), [...o.options].sort()); if (q.keep) assert.deepEqual(q.options, o.options); } }
    }
    if (qs.length >= 15) assert.equal(seen.size, 5, 'two orders alike');
  }
});

test('marking: all right, all wrong, left out, and not to be read', () => {
  for (const t of TESTS) {
    const qs = makeTest(BANKS, t), all = Object.fromEntries(qs.map((q) => [q.no, right(q)])), a = testResult(qs, all);
    assert.deepEqual(a.marks.filter((m) => !m.ok).map((m) => [qs[m.no - 1].topic, qs[m.no - 1].id]), [], testCode(t));
    assert.equal(a.score, 100); assert.equal(a.byTopic.reduce((s, x) => s + x.n, 0), qs.length); assert.ok(a.byDepth.every((x) => x.right === x.n)); assert.equal(a.n, qs.length);
    const none = testResult(qs, {}); assert.equal(none.right, 0); assert.deepEqual(openQuestions(qs, {}).blank, qs.map((_, i) => i + 1));
    assert.deepEqual(openQuestions(qs, all), { blank: [], unread: [] });
  }
  const qs = makeTest(BANKS, { edition: 0, topics: ['describe', 'measures'], depths: ['basic'], n: 50, draw: 5 }), nr = qs.findIndex((q) => !q.options);
  assert.deepEqual(openQuestions(qs, { ...Object.fromEntries(qs.map((q) => [q.no, right(q)])), [nr + 1]: 'twelve' }), { blank: [], unread: [nr + 1] });
  assert.equal(testResult(qs, { [nr + 1]: 'twelve' }).right, 0);
});

test('the slip: read back from a chat, a form or one line, and it shows when it was changed', () => {
  const slips = TESTS.slice(0, 30).map((t, k) => {
    const qs = makeTest(BANKS, t), given = Object.fromEntries(qs.map((q) => [q.no, r() < 0.1 ? null : r() < 0.6 ? right(q) : q.options ? (q.kind === 'multi' ? [q.options[int(0, q.options.length - 1)]] : q.options[int(0, q.options.length - 1)]) : [' 12.5 per 100', '< 0.001', '-3', '2.5 lakh'][int(0, 3)]]));
    return { t, qs, given, code: testCode(t), text: slipText({ code: testCode(t), name: ` Asha  Patel ${k}`, roll: `${k}`, questions: qs, given, minutes: k, tries: 1 + (k % 3) }) };
  });
  const chat = slips.map((s, i) => `0${1 + (i % 9)}/01/27, 10:${10 + i} am - Student ${i}: \u200e${s.text}\n01/01/27, 10:59 - Teacher: Thank you`).join('\n');
  const form = slips.map((s) => `"2027/01/01 10:12:00 am GMT+5:30","${s.text}"`).join('\r\n'), lines = slips.map((s) => s.text.replace(/\n/g, ' ')).join('\n');
  for (const text of [chat, form, lines]) {
    const got = readSlips(text);
    assert.equal(got.length, slips.length);
    got.forEach((g, k) => {
      const s = slips[k];
      assert.ok(g.ok, g.code); assert.equal(g.code, s.code); assert.equal(g.name, `Asha Patel ${k}`); assert.equal(g.roll, `${k}`); assert.equal(g.minutes, k); assert.equal(g.tries, 1 + (k % 3)); assert.equal(g.words.length, s.qs.length);
      // The marks worked out from the slip are those on the phone.
      const back = Object.fromEntries(s.qs.map((q, i) => [q.no, answerOf(q, g.words[i])]));
      assert.deepEqual(testResult(s.qs, back).marks.map((m) => m.ok), testResult(s.qs, s.given).marks.map((m) => m.ok));
    });
  }
  const one = slips[7].text;
  assert.ok(readSlips(one)[0].ok);
  for (const [a, b] of [['Roll number: 7', 'Roll number: 8'], [/Result: (\d+)/, 'Result: 99'], ['Asha Patel', 'Asha Patil'], [/Answers: \S+/, 'Answers: zz']]) assert.equal(readSlips(one.replace(a, b))[0].ok, false, String(a));
  assert.deepEqual(readSlips('Class test 1234 Name: x'), []); assert.deepEqual(readSlips(null), []);
  assert.equal(slipText({ code: slips[0].code, questions: slips[0].qs, given: {} }).includes('undefined'), false);
});

test('the printed papers: every question, answers only where they belong, four orders', () => {
  for (const t of TESTS.slice(0, 15)) {
    const code = testCode(t), qs = makeTest(BANKS, t), of = (o) => testPaper(qs, { code, title: 'Class Test', app: '#TEST-APP', ...o });
    for (const papers of [1, 4]) {
      const paper = of({ papers, minutes: 20 }), key = of({ papers, what: 'answers' }), text = JSON.stringify(paper), other = JSON.stringify(key);
      for (const b of [paper, key]) { assert.ok(b.every((x) => BLOCK_KINDS.includes(x.kind))); assert.equal(b.filter((x) => x.kind === 'break').length, papers - 1); assert.ok(docxBytes(b, { title: 'x' }).length > 1000); }
      for (const q of qs) { const s = JSON.stringify(unmark(q.stem)).slice(1, -1), w = JSON.stringify(unmark(q.solution[0])).slice(1, -1); assert.ok(text.includes(s)); assert.ok(!text.includes(w), `${q.topic}:${q.id}: the working stands on the paper`); assert.ok(other.includes(w)); }
      assert.ok(text.includes('20 minutes') && !/undefined|NaN/.test(text + other));
    }
  }
  assert.equal(depthWords(['basic']), 'Basic'); assert.equal(depthWords(['basic', 'advanced']), 'Basic and advanced'); assert.equal(depthWords(DEPTHS), 'Basic, intermediate and advanced');
});

test('what the browser kept is read as the kind it should be', () => {
  const code = testCode(TESTS[0]);
  for (const junk of [null, 5, 'x', [], { make: 7, now: 'x', done: 'y', who: [] }, { now: { code: 'nonsense' }, done: [null, 3, { code }, { code, to: 'x' }] }, { make: { topics: ['constructor', 'describe', 4], depths: ['deep'], n: 7, draw: 'x', papers: 9, title: {} }, who: { name: {}, roll: 4 } }]) {
    const k = readTests(junk);
    assert.ok(Array.isArray(k.make.topics) && k.make.topics.every((t) => EDITIONS[NEWEST].topics.includes(t)) && k.make.depths.length && COUNTS.includes(k.make.n) && typeof k.make.title === 'string');
    assert.equal(k.now, null); assert.deepEqual(k.done, []); assert.equal(typeof k.who.name, 'string');
  }
  const a = { code, given: { 1: 'x', 2: ['a', 'b'], constructor: 'z', 3: null }, name: 'N', roll: '4', order: 17, from: 1000, to: 2000, minutes: 20, tries: 2, right: 1, of: 20 };
  assert.deepEqual(readTests({ now: a, done: [a] }).now, { ...a, given: { 1: 'x', 2: ['a', 'b'], 3: '' } });
  assert.equal(readTests({ done: Array(30).fill(a) }).done.length, 12);
});

test('QR codes are those of an independent library, at every mask', () => {
  const ref = read('qr.json');
  assert.ok(ref.cases.length >= 120);
  for (const c of ref.cases) {
    const q = qrCode(c.text, { mask: c.mask });
    assert.equal(q.version, c.version); assert.deepEqual(q.cells.map((row) => BigInt(`0b${row.join('')}`).toString(16)), c.rows, `${c.text.slice(0, 20)} at mask ${c.mask}`);
  }
  const link = 'https://dr-abhishekpanda-cm.app/research-app/#/test?c=1PK8-1X00-000V&min=45', q = qrCode(link);
  assert.ok(q.version <= 5 && q.size === 17 + 4 * q.version); assert.equal(qrCode('x'.repeat(214)), null);
  // The path draws exactly the dark cells.
  const on = new Set(); for (const [, x, y, w] of qrPath(q).matchAll(/M(\d+) (\d+)h(\d+)v1h-\3z/g)) for (let i = 0; i < Number(w); i++) on.add(`${Number(y) - 4},${Number(x) - 4 + i}`);
  const dark = new Set(); q.cells.forEach((row, y) => row.forEach((c, x) => { if (c) dark.add(`${y},${x}`); }));
  assert.deepEqual([...on].sort(), [...dark].sort());
});
