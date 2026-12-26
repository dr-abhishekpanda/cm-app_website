/* The numbers behind the calculated practice questions, for practice_ref.py: node tools/refgen/practice_input.mjs | python3 -I tools/refgen/practice_ref.py */
import { BANKS } from '../../modules/practice/index.js';
import { dice } from '../../engine/practice.js';

const cases = [];
for (const b of Object.values(BANKS)) for (const t of b.items) for (let seed = 1; seed <= 60; seed++) {
  const q = t.make(dice(seed));
  if (q.kind === 'number' || q.kind === 'p') cases.push({ bank: b.id, item: t.id, seed, given: q.given });
}
process.stdout.write(JSON.stringify(cases));
