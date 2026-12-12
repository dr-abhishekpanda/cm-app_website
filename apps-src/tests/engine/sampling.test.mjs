/* Sampling and randomisation: reproducible from the seed; simple random samples without repeats and
 * with equal chances; systematic samples of exactly n; strata that add up; PPS selection worked by
 * hand and with the right chance for every cluster; permuted blocks that balance within every block. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rngFrom, simpleRandom, systematic, allocateStrata, ppsSystematic, allocationList, stratifiedLists, armCounts } from '../../engine/sampling.js';

test('simple random sampling: reproducible, no repeats, within range, and every unit equally likely', () => {
  assert.deepEqual(simpleRandom(1450, 120, rngFrom(48213)), simpleRandom(1450, 120, rngFrom(48213)));
  assert.notDeepEqual(simpleRandom(1450, 120, rngFrom(48213)), simpleRandom(1450, 120, rngFrom(48214)));
  const s = simpleRandom(1450, 120, rngFrom(7));
  assert.equal(new Set(s).size, 120);
  assert.ok(s.every((x, i) => Number.isInteger(x) && x >= 1 && x <= 1450 && (i === 0 || x > s[i - 1])));
  assert.deepEqual(simpleRandom(5, 5, rngFrom(1)), [1, 2, 3, 4, 5]);
  // 30 000 samples of 3 from 10: each unit should appear about 9 000 times.
  const rng = rngFrom(2026), hits = Array(11).fill(0);
  for (let r = 0; r < 30000; r++) for (const u of simpleRandom(10, 3, rng)) hits[u] += 1;
  for (let u = 1; u <= 10; u++) assert.ok(Math.abs(hits[u] - 9000) < 300, `unit ${u}: ${hits[u]}`);
  assert.throws(() => simpleRandom(10, 11, rngFrom(1)));
});

test('systematic sampling with a fractional interval gives exactly n evenly spaced units', () => {
  const half = () => 0.5;
  // N = 10, n = 4: k = 2.5, start 1.25, so units 2, 4, 7, 9.
  assert.deepEqual(systematic(10, 4, half).units, [2, 4, 7, 9]);
  for (const [N, n, seed] of [[1450, 120, 3], [97, 10, 5], [500, 500, 9]]) {
    const { units, k } = systematic(N, n, rngFrom(seed));
    assert.equal(units.length, n);
    assert.ok(units[0] >= 1 && units[n - 1] <= N);
    for (let i = 1; i < n; i++) { const gap = units[i] - units[i - 1]; assert.ok(gap === Math.floor(k) || gap === Math.ceil(k), `gap ${gap} with k ${k}`); }
  }
  // Every unit has the same chance, n / N.
  const rng = rngFrom(31), hits = Array(11).fill(0);
  for (let r = 0; r < 30000; r++) for (const u of systematic(10, 4, rng).units) hits[u] += 1;
  for (let u = 1; u <= 10; u++) assert.ok(Math.abs(hits[u] - 12000) < 400, `unit ${u}: ${hits[u]}`);
});

test('stratified allocation adds up exactly, by largest remainders, and never exceeds a stratum', () => {
  const strata = [{ label: 'A', size: 500 }, { label: 'B', size: 300 }, { label: 'C', size: 200 }];
  assert.deepEqual(allocateStrata(strata, 101).map((s) => s.n), [51, 30, 20]);
  assert.deepEqual(allocateStrata(strata, 10, 'equal').map((s) => s.n), [4, 3, 3]);
  assert.deepEqual(allocateStrata([{ label: 'X', size: 2 }, { label: 'Y', size: 50 }], 20, 'equal').map((s) => s.n), [2, 18]);
  assert.throws(() => allocateStrata(strata, 1001));
});

test('clusters with probability proportional to size: the systematic method, worked by hand', () => {
  // Six villages, total 10 000, five clusters: SI = 2 000; start 1 234 gives points 1 234, 3 234, 5 234,
  // 7 234 and 9 234. Cumulative sizes 1 200, 2 000, 4 500, 5 100, 7 000, 10 000.
  const villages = [['V1', 1200], ['V2', 800], ['V3', 2500], ['V4', 600], ['V5', 1900], ['V6', 3000]].map(([label, size]) => ({ label, size }));
  const r = ppsSystematic(villages, 5, null, { start: 1234 });
  assert.equal(r.si, 2000);
  assert.deepEqual(r.points, [1234, 3234, 5234, 7234, 9234]);
  assert.deepEqual(r.selected.map((c) => [c.label, c.hits]), [['V2', 1], ['V3', 1], ['V5', 1], ['V6', 2]]);
  // A start equal to SI puts the last point on the last person, not past the list.
  assert.deepEqual(ppsSystematic(villages, 5, null, { start: 2000 }).selected.map((c) => [c.label, c.hits]), [['V2', 1], ['V3', 1], ['V5', 1], ['V6', 2]]);
  // From a seed, the start lies above 0 and at most SI, and m points are always placed.
  const s = ppsSystematic(villages, 5, rngFrom(11));
  assert.ok(s.rs > 0 && s.rs <= s.si);
  assert.equal(s.rows.reduce((a, c) => a + c.hits, 0), 5);
  // Over many draws each village is hit m x size / total times on average.
  const rng = rngFrom(77), mean = Array(6).fill(0), R = 20000;
  for (let k = 0; k < R; k++) ppsSystematic(villages, 5, rng).rows.forEach((c, i) => { mean[i] += c.hits / R; });
  villages.forEach((v, i) => assert.ok(Math.abs(mean[i] - (5 * v.size) / 10000) < 0.02, `${v.label}: ${mean[i]}`));
});

test('randomisation: permuted blocks balance within every block, honour the ratio, and reproduce from the seed', () => {
  const arms = [{ name: 'Intervention', ratio: 1 }, { name: 'Control', ratio: 1 }];
  const rows = allocationList(50, arms, rngFrom(99), { blockSizes: [4, 6] });
  assert.deepEqual(rows, allocationList(50, arms, rngFrom(99), { blockSizes: [4, 6] }));
  assert.ok(rows.length >= 50 && rows.filter((r) => !r.spare).length === 50);
  const blocks = new Map();
  for (const r of rows) { const b = blocks.get(r.block) ?? []; b.push(r); blocks.set(r.block, b); }
  for (const b of blocks.values()) {
    assert.ok([4, 6].includes(b.length) && b.every((r) => r.blockSize === b.length));
    assert.equal(b.filter((r) => r.arm === 'Intervention').length, b.length / 2);
  }
  const c = armCounts(rows, arms);
  assert.ok(Math.abs(c.Intervention - c.Control) <= 3);
  // 2:1 needs blocks in multiples of 3.
  const two = [{ name: 'New', ratio: 2 }, { name: 'Standard', ratio: 1 }];
  const r2 = allocationList(30, two, rngFrom(5), { blockSizes: [3, 6] });
  for (const b of new Set(r2.map((r) => r.block))) { const inB = r2.filter((r) => r.block === b); assert.equal(inB.filter((r) => r.arm === 'New').length, (2 * inB.length) / 3); }
  assert.throws(() => allocationList(30, two, rngFrom(5), { blockSizes: [4] }));
  // Simple randomisation: about half each over many participants.
  const simple = armCounts(allocationList(10000, arms, rngFrom(8), { method: 'simple' }), arms);
  assert.ok(Math.abs(simple.Intervention - 5000) < 200);
  // Strata get separate lists.
  const st = stratifiedLists(['PHC A', 'PHC B'], 12, arms, rngFrom(4), { blockSizes: [4] });
  assert.deepEqual(st.map((s) => [s.label, armCounts(s.rows, arms).Intervention]), [['PHC A', 6], ['PHC B', 6]]);
});
