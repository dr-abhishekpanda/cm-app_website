/* Keeps the questions behind the codes of practice sets: node tools/refgen/practice_sets.mjs [bank ...]
 * Writes a print of five sets at each depth to tests/ref/practice-sets.json for banks that are new, and for the banks named
 * (only when a mistake in a published question was corrected: codes given to a class then show the corrected question). */
import { readFileSync, writeFileSync } from 'node:fs';
import { BANKS } from '../../modules/practice/index.js';
import { DEPTHS, codeOf, makeSet, answerText } from '../../engine/practice.js';
import { crc32 } from '../../engine/docx.js';

const file = new URL('../../tests/ref/practice-sets.json', import.meta.url);
let kept = {}; try { kept = JSON.parse(readFileSync(file)); } catch { /* the first run */ }
const again = process.argv.slice(2);
const printOf = (bank, set) => crc32(new TextEncoder().encode(makeSet(bank, set).map((q) => JSON.stringify([q.id, q.stem, q.ask, q.options, answerText(q)])).join('\n'))).toString(16);
for (const b of Object.values(BANKS)) {
  if (kept[b.id] && !again.includes(b.id)) continue;
  kept[b.id] = {};
  for (const depth of DEPTHS) for (const seed of [1000, 1234, 2718, 5050, 9999]) { const set = { depth, seed, version: b.version || 1 }; kept[b.id][codeOf(set)] = printOf(b, set); }
  console.log(`${b.id}: kept`);
}
writeFileSync(file, `${JSON.stringify(kept, null, 1)}\n`);
