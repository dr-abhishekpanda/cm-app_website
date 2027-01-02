/* The spread of infections against tests/ref/transmission.json (SciPy, statsmodels; tools/refgen/transmission_ref.py). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { close, loadRef } from './helpers.mjs';
import {
  bedsNeeded, chanceOfNone, contactRates, coverageNeeded, doublingTime, epidemic, finalSize, growthRate, herdThreshold, numberFromGrowth, shareImmune,
} from '../../engine/transmission.js';

const ref = loadRef('transmission.json');
const near = (got, want, rel = 1e-10, say = '') => assert.ok(close(got, want, rel, 1e-9), `${say} got ${got}, want ${want}`);

test('threshold, immune share and the coverage that is needed', () => {
  near(herdThreshold(4), 0.75); assert.equal(herdThreshold(0.9), 0);
  // Varicella in South Korea: R0 5.67 gives 82.4% (Lee 2021); in the Netherlands 16.9 gives 94%, in Italy 3.3 gives 70% (Nardone 2007).
  assert.equal((100 * herdThreshold(5.67)).toFixed(1), '82.4'); assert.equal((100 * herdThreshold(16.9)).toFixed(0), '94'); assert.equal((100 * herdThreshold(3.3)).toFixed(0), '70');
  near(shareImmune({ coverage: 0.9, ve: 0.95 }), 0.855); near(shareImmune({ prior: 0.2, coverage: 0.5, ve: 1 }), 0.6);
  for (const [r0, prior, ve] of [[3, 0, 0.9], [15, 0.3, 0.97], [5, 0.1, 0.8]]) {
    const coverage = coverageNeeded({ r0, prior, ve });
    near(r0 * (1 - shareImmune({ prior, coverage, ve })), 1, 1e-12);
  }
  assert.ok(coverageNeeded({ r0: 15, ve: 0.9 }) > 1, 'out of reach'); assert.equal(coverageNeeded({ r0: 2, prior: 0.6, ve: 0.9 }), 0);
});

test('final size and the chance of no outbreak', () => {
  for (const [R, z] of ref.size) near(finalSize(R), z, 1e-9);
  assert.equal(finalSize(1), 0);
  for (const [R, seeds, k, q] of ref.none) near(chanceOfNone(R, seeds, k ?? Infinity), q, 1e-8);
  assert.equal(chanceOfNone(0.8, 1), 1); near(chanceOfNone(4, 1), 0.25);
});

test('the epidemic model, with and without a measure', () => {
  for (const { in: c, out } of ref.seir) {
    const r = epidemic(c), say = JSON.stringify(c);
    assert.equal(r.days, out.days, say); near(r.infected, out.infected, 1e-5, say); near(r.peak.n, out.peak, 2e-5, say); near(r.peakIll.n, out.ill, 2e-5, say);
    assert.equal(r.peak.day, out.peakDay, say); assert.equal(r.peakIll.day, out.illDay, say);
    out.total.forEach((v, i) => near(r.total[i * out.every], v, 2e-5, `${say} day ${i * out.every}`));
    assert.equal(r.cases.length, r.days + 1); near(r.cases.reduce((s, v) => s + v, 0), r.infected, 1e-9);
  }
  // Without a measure the model ends where the equation of the final size says, up to the half person at which it stops.
  const free = epidemic({ n: 1e6, r0: 2.5, latent: 3, infectious: 4, seeds: 1 });
  assert.ok(Math.abs(free.share - finalSize(2.5)) < 1e-4, `${free.share}`);
  // A latent period changes the timing and not the size.
  const quick = epidemic({ n: 1e6, r0: 2.5, latent: 0, infectious: 4, seeds: 1 });
  assert.ok(Math.abs(free.share - quick.share) < 1e-4 && quick.peak.day < free.peak.day);
  assert.equal(epidemic({ n: 1000, r0: 3, latent: 2, infectious: 5, seeds: 2, immune: 0.9 }).over, true);
});

test('beds: a stay of some days after a delay', () => {
  const { beds, peak } = bedsNeeded([10, 20, 30, 0, 0], { severe: 0.1, stay: 2, delay: 1 });
  [0, 1, 3, 5, 3, 0, 0, 0].forEach((v, i) => near(beds[i], v, 1e-12)); assert.equal(peak.day, 3); near(peak.n, 5);
});

test('growth of a series of counts, and the number behind it', () => {
  for (const g of ref.growth) {
    const r = growthRate(g.y, { step: g.step });
    near(r.r, g.r, 1e-8, g.y.join()); near(r.se, g.se, 1e-7, g.y.join()); near(r.phi, g.phi, 1e-7, g.y.join()); near(r.ci[0], g.ci[0], 1e-6, g.y.join()); near(r.ci[1], g.ci[1], 1e-6, g.y.join());
    near(r.fitted[r.fitted.length - 1], g.last, 1e-7, g.y.join());
  }
  assert.equal(growthRate([1, 2]), null); assert.equal(growthRate([0, 0, 5, 0]), null);
  near(doublingTime(Math.LN2 / 5), 5);
  // The growth of the model itself gives back its R0.
  const m = epidemic({ n: 1e9, r0: 2.5, latent: 3, infectious: 4, seeds: 10, most: 40 }), r = Math.log(m.cases[40] / m.cases[30]) / 10;
  near(numberFromGrowth(r, 3, 4), 2.5, 2e-4);
  assert.ok(Number.isNaN(numberFromGrowth(-0.5, 1, 4))); near(numberFromGrowth(0, 3, 4), 1);
});

test('attack rates among contacts: Nipah in Bangladesh (Nikolay 2019)', () => {
  const [spouse, family, other] = contactRates([{ name: 'Spouses', cases: 8, contacts: 56 }, { name: 'Other close family', cases: 7, contacts: 547 }, { name: 'Other contacts', cases: 18, contacts: 1996 }]);
  assert.equal((100 * spouse.rate).toFixed(0), '14'); assert.equal((100 * family.rate).toFixed(1), '1.3'); assert.equal((100 * other.rate).toFixed(1), '0.9');
  assert.equal(spouse.ratio, null); near(family.ratio.est, (7 / 547) / (8 / 56)); assert.ok(family.ratio.ci[0] < family.ratio.est && family.ratio.est < family.ratio.ci[1]);
});
