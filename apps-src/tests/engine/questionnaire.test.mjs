/* Questionnaires: the modified kappa against Polit, Beck and Owen's (2007) Table 4; the CVR's critical
 * values against Ayre and Scally's (2014) Table 3 of exact binomial values; scale indices; and the
 * wording prompts. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cviItem, cviScale, cvr, cvrCritical, cvrScale, relevantCount, itemPrompts, optionPrompts, ADAPTATION } from '../../engine/questionnaire.js';

const r = (x, d) => Number(x.toFixed(d));

test('item CVI and modified kappa match Polit, Beck and Owen (2007), Table 4', () => {
  const table = [
    [3, 3, 1.0, 0.125, 1.0, 'Excellent'], [3, 2, 0.67, 0.375, 0.47, 'Fair'], [4, 3, 0.75, 0.25, 0.67, 'Good'], [5, 4, 0.8, 0.156, 0.76, 'Excellent'],
    [6, 4, 0.67, 0.234, 0.57, 'Fair'], [7, 5, 0.71, 0.164, 0.65, 'Good'], [8, 6, 0.75, 0.109, 0.72, 'Good'], [9, 7, 0.78, 0.07, 0.76, 'Excellent'],
  ];
  for (const [N, A, icvi, pc, k, rating] of table) {
    const it = cviItem(A, N);
    assert.equal(r(it.icvi, 2), icvi, `I-CVI ${A}/${N}`);
    assert.ok(Math.abs(it.pc - pc) <= 0.0006, `pc ${A}/${N}: ${it.pc}`);
    // The table computed k* from I-CVI and pc already rounded, so two rows (4 of 6, 5 of 7) differ by .01
    // from the exact value; the formula on the table's own rounded inputs gives its k* exactly.
    assert.ok(Math.abs(it.kstar - k) <= 0.011, `k* ${A}/${N}: ${it.kstar}`);
    assert.equal(r((icvi - pc) / (1 - pc), 2), k, `k* from the table's inputs ${A}/${N}`);
    assert.equal(it.rating, rating, `rating ${A}/${N}`);
  }
  // .78 or more keeps an item: 7 of 9 does, 3 of 4 does not.
  assert.equal(cviItem(7, 9).keep, true);
  assert.equal(cviItem(3, 4).keep, false);
  assert.equal(relevantCount([4, 3, 2, 4, 1, 3]), 4);
  assert.throws(() => cviItem(7, 6));
});

test('scale CVI: S-CVI/Ave is the mean item CVI, S-CVI/UA the share with every expert agreeing', () => {
  const s = cviScale([6, 6, 5, 4, 6].map((A, i) => ({ label: `Item ${i + 1}`, A })), 6);
  assert.ok(Math.abs(s.ave - 0.9) < 1e-12);
  assert.equal(s.ua, 0.6);
  assert.equal(s.kept, 4);
  assert.equal(s.aveOk, true);
});

test("CVR and its critical values: Ayre and Scally's (2014) exact binomial table", () => {
  assert.equal(cvr(9, 10), 0.8);
  assert.equal(cvr(5, 10), 0);
  const table = { 5: [5, 1], 6: [6, 1], 7: [7, 1], 8: [7, 0.75], 9: [8, 0.778], 10: [9, 0.8], 11: [9, 0.636], 12: [10, 0.667], 13: [10, 0.538], 14: [11, 0.571], 15: [12, 0.6], 20: [15, 0.5], 25: [18, 0.44], 30: [20, 0.333], 40: [26, 0.3] };
  for (const [N, [ne, crit]] of Object.entries(table)) {
    const c = cvrCritical(Number(N));
    assert.equal(c.ne, ne, `N = ${N}`);
    assert.equal(r(c.cvr, 3), crit, `N = ${N}`);
  }
  // Four experts cannot reach p <= .05 even when all agree.
  assert.equal(cvrCritical(4), null);
  const s = cvrScale([10, 9, 8, 6].map((ne, i) => ({ label: `Item ${i + 1}`, ne })), 10);
  assert.deepEqual(s.rows.map((x) => [r(x.cvr, 2), x.keep]), [[1, true], [0.8, true], [0.6, false], [0.2, false]]);
  assert.ok(Math.abs(s.meanKept - 0.9) < 1e-12);
});

test('wording prompts point at double questions, negatives, leading and vague words, abbreviations, time frames', () => {
  const keys = (s) => itemPrompts(s).map((p) => p.key).join(',');
  assert.equal(keys('Do you wash your hands with soap and water?'), 'double,time');
  assert.equal(keys("Don't you agree that ASHAs are helpful?"), 'negative,leading,abbreviation');
  assert.equal(keys('In the last 7 days, on how many days did you take the IFA tablet?'), 'abbreviation');
  assert.equal(keys('How often do you eat green leafy vegetables?'), 'time');
  assert.equal(keys('Have you ever smoked?'), 'sensitive');
  assert.equal(keys('I am not unhappy with the services at the PHC'), 'negative,abbreviation,statement');
  assert.equal(keys('Do you usually skip breakfast in the past month?'), 'vague');
  assert.deepEqual(itemPrompts('  '), []);
  assert.deepEqual(optionPrompts(['Strongly disagree', 'Disagree', 'Agree', 'Strongly agree']).map((p) => p.key), ['few', 'agree']);
  assert.deepEqual(optionPrompts(['Not at all confident', 'Slightly confident', 'Somewhat confident', 'Moderately confident', 'Very confident', 'Extremely confident']), []);
  assert.equal(ADAPTATION.length, 6);
});
