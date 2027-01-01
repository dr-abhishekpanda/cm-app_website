/* Keeps the questions behind the codes of class tests: node tools/refgen/class_tests.mjs
 * Writes a print of some tests of each edition to tests/ref/class-tests.json, for codes that are not there yet. A print is
 * never renewed, except when a mistake in a published question was corrected (delete its line first, and say so in BUILD-LOG.md). */
import { readFileSync, writeFileSync } from 'node:fs';
import { BANKS } from '../../modules/practice/index.js';
import { answerText } from '../../engine/practice.js';
import { EDITIONS, arrange, makeTest, testCode } from '../../engine/classtest.js';
import { crc32 } from '../../engine/docx.js';

const file = new URL('../../tests/ref/class-tests.json', import.meta.url);
let kept = {}; try { kept = JSON.parse(readFileSync(file)); } catch { /* the first run */ }
const print = (qs) => crc32(new TextEncoder().encode(qs.map((q) => JSON.stringify([q.no, q.topic, q.id, q.stem, q.ask, q.options, answerText(q)])).join('\n'))).toString(16);
EDITIONS.forEach(({ topics }, edition) => {
  const some = (k, at) => topics.filter((_, i) => i % k === at);
  for (const t of [
    { topics, depths: ['basic', 'intermediate', 'advanced'], n: 50, draw: 0 }, { topics, depths: ['basic'], n: 20, draw: 255 }, { topics: some(7, 2), depths: ['basic', 'intermediate'], n: 20, draw: 77 },
    { topics: ['p-values'], depths: ['advanced'], n: 50, draw: 3 }, { topics: some(5, 0), depths: ['intermediate'], n: 15, draw: 128 }, { topics: some(3, 1), depths: ['intermediate', 'advanced'], n: 30, draw: 200 },
    { topics: some(9, 4), depths: ['basic', 'advanced'], n: 10, draw: 9 }, { topics: ['measures'], depths: ['basic'], n: 5, draw: 1 },
  ]) {
    const code = testCode({ edition, ...t }), qs = makeTest(BANKS, { edition, ...t });
    if (!kept[code]) { kept[code] = [print(qs), print(arrange(qs, 1, code)), print(arrange(qs, 4711, code))]; console.log(`${code}: kept`); }
  }
});
writeFileSync(file, `${JSON.stringify(kept, null, 1)}\n`);
