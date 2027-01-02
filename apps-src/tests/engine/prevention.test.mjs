/* High risk or everybody, against numerical integration (tests/ref/population.json; tools/refgen/population_ref.py). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { close, loadRef } from './helpers.mjs';
import { riskRatio, twoStrategies, whoDies } from '../../engine/prevention.js';

const ref = loadRef('population.json');
const near = (got, want, say) => assert.ok(close(got, want, 1e-8, 1e-10), `${say}: got ${got}, want ${want}`);

test('who dies, and what two strategies prevent', () => {
  for (const c of ref.strategies) {
    const w = whoDies(c.in), s = twoStrategies(c.in), say = JSON.stringify(c.in);
    near(w.people, c.people, say); near(w.deaths, c.deaths, say); near(s.everybody, c.everybody, say); near(s.highRisk, c.highRisk, say);
  }
});

test('the doubling of Lewington, and the limits', () => {
  assert.equal(riskRatio(20), 2); near(riskRatio(-10), Math.SQRT1_2, 'ten less'); near(riskRatio(2), 1.0717734625, 'two more');
  const base = { mean: 126, sd: 18, cut: 140 };
  assert.equal(twoStrategies({ ...base, shift: 0, treated: 0, drop: 10 }).everybody, 0); assert.equal(twoStrategies({ ...base, shift: 0, treated: 0, drop: 10 }).highRisk, 0);
  assert.ok(Number.isNaN(twoStrategies({ ...base, shift: 1, treated: 1, drop: 30 }).highRisk), 'a drop below the floor is refused');
});
