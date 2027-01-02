/* The sources of health data in India: complete entries, references that exist, and expected numbers against the worked example of the Ministry. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHECKED, INDICATORS, KINDS, LEVELS, SOURCES, STATE_RATES, expectedNumbers, ratesOf, sourceOf, sourcesFor, twoLists } from '../../engine/sources.js';
import { DISEASES, diseaseOf, incubationWords, lastDay, numberStart, numberWords } from '../../engine/diseases.js';
import { REFS } from '../../modules/refs.js';
import { PRESETS } from '../../modules/presets.js';
import { close, loadRef } from './helpers.mjs';

const rank = (l) => LEVELS.findIndex((x) => x.id === l);

test('every source is complete, and its references exist', () => {
  assert.match(CHECKED, /^\d{1,2} \w+ 20\d\d$/); assert.equal(new Set(SOURCES.map((s) => s.id)).size, SOURCES.length);
  for (const s of SOURCES) {
    for (const k of ['short', 'name', 'by', 'gives', 'latest', 'url', 'cite']) assert.ok(typeof s[k] === 'string' && s[k].length > 2, `${s.id}: ${k}`);
    assert.ok(KINDS[s.kind] && rank(s.level) >= 0 && s.watch.length >= 1, s.id); assert.match(s.url, /^https:\/\//, s.id); assert.match(s.cite, /[.\]]$/, s.id); assert.match(s.latest, /\.$/, s.id);
    for (const r of s.refs || []) assert.ok(REFS[r], `${s.id}: ${r}`);
    for (const w of [...s.watch, s.gives]) assert.match(w, /\.$/, `${s.id}: ${w}`);
  }
});

test('every indicator leads to sources that reach the area it promises', () => {
  const used = new Set();
  for (const i of INDICATORS) {
    assert.ok(i.name && i.group && /\.$/.test(i.watch), i.id);
    for (const [s, l, gives] of i.uses) { used.add(s); assert.ok(sourceOf(s), `${i.id}: ${s}`); assert.ok(rank(l) >= 0 && rank(l) <= rank(sourceOf(s).level), `${i.id}: ${s} at ${l}`); assert.match(gives, /\.$/); }
    for (const l of LEVELS) { const { fit, far } = sourcesFor(i.id, l.id); assert.equal(fit.length + far.length, i.uses.length); }
    assert.equal(sourcesFor(i.id, 'india').far.length, 0, i.id);
  }
  assert.deepEqual(SOURCES.filter((s) => !used.has(s.id)).map((s) => s.id), []);
  assert.deepEqual(PRESETS['data-sources'].need, INDICATORS.map((i) => i.id)); assert.deepEqual(PRESETS['data-sources'].area, LEVELS.map((l) => l.id));
  assert.equal(sourcesFor('mothers', 'district').fit.map((u) => u.source.id).join(), 'hmis'); assert.equal(sourcesFor('constructor', 'state').fit.length, 0);
});

test('expected numbers: the example of the guideline of the Ministry (2010)', () => {
  // Box 2: a birth rate of 25 in a sub-centre with 5,000 people gives 125 live births, 138 pregnancies a year and about 69 on the register.
  const e = expectedNumbers({ people: 5000, cbr: 25, cdr: 7, imr: 40 });
  assert.equal(e.births, 125); assert.equal(Math.round(e.pregnancies), 138); assert.equal(Math.round(e.register), 69);
  assert.equal(e.infantDeaths, 5); assert.equal(e.infants, 120); assert.equal(e.deaths, 35);
  assert.equal(expectedNumbers({ people: 1000, cbr: 20, cdr: 6, imr: 0, loss: 0 }).pregnancies, 20);
});

test('the rates of the States', () => {
  assert.equal(STATE_RATES.length, 37); assert.equal(STATE_RATES[0].name, 'India');
  // Natural growth as the press printed it from the bulletin (May 2026), to the rounding of two rates.
  for (const [n, g] of [['India', 11.9], ['Bihar', 20.8], ['Uttar Pradesh', 17.2], ['Rajasthan', 17], ['Meghalaya', 16.7], ['Madhya Pradesh', 15.8], ['Jharkhand', 15.3], ['Kerala', 3.9], ['Tamil Nadu', 4.8], ['Goa', 4.2], ['Andaman and Nicobar Islands', 4.1]]) {
    const r = ratesOf(n); assert.ok(Math.abs(r.cbr - r.cdr - g) < 0.11, `${n}: ${r.cbr - r.cdr}`);
  }
  // Infant mortality as in the list of the SRS Bulletin 2024 (Vol. 59-I).
  const imr = { India: 24, Manipur: 2, Lakshadweep: 3, Ladakh: 3, Chandigarh: 6, Sikkim: 7, Goa: 7, Puducherry: 7, Kerala: 8, 'Andaman and Nicobar Islands': 9, 'Dadra and Nagar Haveli and Daman and Diu': 9, 'Tamil Nadu': 11, Delhi: 11, 'Himachal Pradesh': 11, Nagaland: 12, Mizoram: 12, Tripura: 12, Maharashtra: 13, 'Jammu and Kashmir': 14, Karnataka: 15, Punjab: 16, 'West Bengal': 16, Telangana: 17, 'Arunachal Pradesh': 17, 'Andhra Pradesh': 18, Gujarat: 19, Uttarakhand: 19, Bihar: 23, Haryana: 24, Jharkhand: 27, Rajasthan: 28, Odisha: 28, Assam: 29, Meghalaya: 31, 'Uttar Pradesh': 35, 'Madhya Pradesh': 35, Chhattisgarh: 36 };
  assert.deepEqual(Object.fromEntries(STATE_RATES.map((s) => [s.name, s.imr[0]]).sort()), Object.fromEntries(Object.entries(imr).sort()));
  for (const s of STATE_RATES) { assert.equal(s.cbr.length, 3); assert.ok(s.imr.length === 3 || s.imr.length === 1, s.name); const [t, r, u] = s.cbr; assert.ok(t >= Math.min(r, u) - 0.05 && t <= Math.max(r, u) + 0.05, `${s.name}: ${s.cbr}`); }
  assert.equal(ratesOf('Goa', 1).imr, 7); assert.equal(ratesOf('Goa', 1).imrAll, true); assert.equal(ratesOf('Odisha', 2).imr, 21); assert.equal(ratesOf('Atlantis'), null);
});

test('two lists: exact fractions, a published example, and the limits', () => {
  for (const c of loadRef('population.json').lists) {
    const r = twoLists(c), say = `${c.a}, ${c.b}, ${c.both}`;
    for (const [got, want] of [[r.total, c.total], [r.se, c.se], [r.ci[0], c.ci[0]], [r.ci[1], c.ci[1]]]) assert.ok(close(got, want, 1e-10, 1e-10), `${say}: got ${got}, want ${want}`);
    assert.ok(r.ci[0] >= r.known - 1e-9 && r.ci[0] <= r.total + 1e-9 && r.ci[1] >= r.total - 1e-9, say);
  }
  // Yadav 2019, Dadra and Nagar Haveli: 9 fatal injuries in police records, 21 in those of hospitals, 6 in both; 30 altogether.
  const y = twoLists({ a: 9, b: 21, both: 6 }); assert.equal(Math.round(y.total), 30); assert.equal(y.known, 24); assert.equal(y.simple, 31.5);
  assert.equal(twoLists({ a: 40, b: 40, both: 40 }).total, 40); assert.deepEqual(twoLists({ a: 40, b: 40, both: 40 }).ci, [40, 40]);
  assert.equal(twoLists({ a: 5, b: 7, both: 0 }).simple, Infinity); assert.ok(twoLists({ a: 5, b: 7, both: 0 }).total === 47);
});

test('the diseases: figures with a source, and words for them', () => {
  assert.deepEqual(PRESETS.transmission.disease, DISEASES.map((d) => d.id));
  for (const d of DISEASES) {
    assert.ok(d.inc || d.r || d.gap, d.id);
    for (const k of ['inc', 'r', 'gap']) if (d[k]) assert.ok(REFS[d[k].ref], `${d.id}: ${k}`);
    if (d.inc?.lo !== undefined) assert.ok(d.inc.lo < d.inc.hi && d.inc.span && (d.inc.mid === undefined || (d.inc.mid > d.inc.lo && d.inc.mid < d.inc.hi)), d.id);
    if (d.vaccine) assert.ok(d.r && d.r.basic !== false && numberStart(d.r) > 1, d.id);
  }
  assert.equal(incubationWords(diseaseOf('cholera').inc), 'median 1.4 days; 0.5 to 4.4 days (5% to 95% of cases)'); assert.equal(incubationWords(diseaseOf('chikungunya').inc), '1 to 12 days (range)');
  assert.equal(numberWords(diseaseOf('measles').r), '12 to 18'); assert.equal(numberWords(diseaseOf('nipah').r), '0.33 (0.19 to 0.59)'); assert.equal(numberWords(diseaseOf('rubella').r), 'below 5');
  assert.equal(numberStart(diseaseOf('measles').r), 15); assert.equal(numberStart(diseaseOf('pertussis').r), 5.5); assert.equal(lastDay(diseaseOf('hepe')), 62); assert.equal(lastDay(diseaseOf('measles')), null); assert.equal(diseaseOf('constructor'), null);
});
