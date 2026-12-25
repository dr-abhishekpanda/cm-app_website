/* GRADE: absolute effects against published tables and an independent calculation, the rating for every
 * combination of reasons, the hints, the statements, and the summary of findings file. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MEASURES, DESIGNS, DOWN, UP, CERTAINTY, MEANING, GRADE_EXAMPLE, readOutcome, riskWith, absolute, showRisk, diffText, effectParts, ois, imprecisionHint, largeHint, rate, maxDown, checksOf, sizeOf, inside, isPlural, statement, fullStatement, bodyText, footnotes, tables, sofBlocks, fromMeta, biasHint } from '../../engine/grade.js';
import { BLOCK_KINDS, docxBytes, blocksText } from '../../engine/docx.js';

const ref = JSON.parse(readFileSync(new URL('../ref/grade.json', import.meta.url)));
const near = (a, b, tol, note) => assert.ok(Math.abs(a - b) <= tol, `${note}: ${a}, not ${b}`);
const RR = (over) => ({ name: 'Mortality', design: 'rct', measure: 'RR', est: '0.80', lo: '0.70', hi: '0.91', base: '200', ...over });

test('risks with the intervention, against a calculation from 2 x 2 cells, a search and a constant hazard', () => {
  assert.equal(ref.risks.length, 135);
  for (const [m, e, p, v] of ref.risks) near(riskWith(m, e, p), v, 1e-12 + v * 1e-9, `${m} ${e} at ${p}`);
  for (const m of ['RR', 'OR', 'HR']) { assert.equal(riskWith(m, 1, 0.3).toFixed(12), '0.300000000000'); assert.equal(riskWith(m, 2, 0), 0); }
  assert.equal(riskWith('OR', 5, 1), 1); assert.equal(riskWith('HR', 5, 1), 1); near(riskWith('RD', -0.05, 0.2), 0.15, 1e-12, 'RD');
});

test('published absolute effects, from five rows of one Cochrane review and four of another', () => {
  for (const [measure, est, lo, hi, base, per, kind, want, tol] of ref.published) {
    const a = absolute({ measure, est, lo, hi, base, per }), got = kind === 'diff' ? [a.diff, a.dlo, a.dhi] : [a.risk, a.lo, a.hi];
    got.forEach((x, i) => near(x, want[i], tol, `${measure} ${est} at ${base}`));
  }
});

test('the optimal information size agrees with the two-proportion formula', () => {
  for (const [p, n] of ref.ois) near(ois(p * 1000, 1000), n, 2, `baseline ${p}`);
  assert.ok(Number.isNaN(ois(0, 1000)) && Number.isNaN(ois(1000, 1000)));
});

test('the rating follows GRADE for every combination of reasons and kind of study', () => {
  assert.deepEqual(DESIGNS.map((d) => [d.id, d.start]), [['rct', 4], ['nrsi', 2], ['robins', 4], ['prog', 4], ['freq', 4]]);
  assert.deepEqual([maxDown('rob', { design: 'rct' }), maxDown('rob', { design: 'robins' }), maxDown('inc', {}), maxDown('ind', {}), maxDown('imp', {}), maxDown('pub', {})], [2, 3, 2, 2, 3, 1]);
  let n = 0;
  for (const d of DESIGNS) for (let c = 0; c < 4 ** 5; c++) for (const up of [{}, { large: '2' }, { large: '1', dose: '1', conf: '1' }]) {
    const down = Object.fromEntries(DOWN.map((x, i) => [x.id, String(Math.floor(c / 4 ** i) % 4)])), o = { design: d.id, down, up }, off = DOWN.reduce((t, x) => t + Math.min(Number(down[x.id]), maxDown(x.id, o)), 0), on = d.up ? Object.values(up).reduce((t, x) => t + Number(x), 0) : 0;
    const q = rate(o); if (q.level !== Math.max(1, Math.min(4, d.start - off + on)) || q.label !== CERTAINTY[q.level]) assert.fail(JSON.stringify(o)); n += 1;
  }
  assert.equal(n, 5 * 1024 * 3);
  assert.equal(rate({}).level, 4); assert.equal(rate({ design: 'nrsi' }).level, 2); assert.equal(rate({ design: 'nrsi', up: { large: '2' } }).label, 'High'); assert.equal(rate({ design: 'rct', up: { large: '2' }, down: { imp: '1' } }).label, 'Moderate', 'trials are not rated up');
  assert.equal(rate({ down: { rob: 'x', inc: -1, imp: 99, pub: {} } }).level, 1);
});

test('numbers as typed: what is read, what is refused, and what is missing', () => {
  const e = (o) => readOutcome(o).errors;
  assert.deepEqual(e(RR()), []); assert.ok(readOutcome(RR()).abs); assert.deepEqual(e(RR({ people: '1,24,500' })), []); assert.equal(readOutcome(RR({ people: '1,24,500' })).people, 124500);
  assert.match(e(RR({ est: 'abc' }))[0], /Enter a number for the estimate/); assert.match(e(RR({ lo: '0' }))[0], /above zero/); assert.match(e(RR({ lo: '0.85' }))[0], /between its lower and upper limits/);
  assert.match(e(RR({ base: '1200' }))[0], /between 0 and 1,000 per 1,000/); assert.match(e(RR({ studies: '2.5' }))[0], /number of studies must be a whole number/); assert.match(e(RR({ mid: '-3' }))[0], /above zero/);
  assert.equal(readOutcome(RR({ hi: '' })).full, false); assert.equal(readOutcome(RR({ hi: '' })).errors.length, 0, 'a missing limit is a gap, not a mistake');
  assert.deepEqual(e({ measure: 'MD', est: '-3', lo: '-5', hi: '1' }), []); assert.match(e({ measure: 'PR', est: '57', lo: '52', hi: '162', per: 100 })[0], /between 0 and 100 per 100/);
  assert.equal(readOutcome({ measure: 'nonsense', per: 7 }).m, 'RR'); assert.equal(readOutcome({ per: 7 }).per, 1000);
});

test('absolute effects in words', () => {
  assert.equal(diffText(readOutcome(RR()).abs), '40 fewer per 1,000 (from 60 fewer to 18 fewer)');
  assert.equal(diffText(readOutcome(RR({ hi: '1.10' })).abs), '40 fewer per 1,000 (from 60 fewer to 20 more)');
  assert.equal(diffText(readOutcome(RR({ est: '1', lo: '1', hi: '1.5' })).abs), 'no difference per 1,000 (from no difference to 100 more)');
  assert.equal(diffText(readOutcome(RR({ base: '0.4', per: 1000 })).abs), '0.08 fewer per 1,000 (from 0.12 fewer to 0.04 fewer)');
  assert.deepEqual([0, 0.034, 3.26, 10.4, 45678].map(showRisk), ['0', '0.03', '3.3', '10', '45,678']);
  assert.deepEqual(effectParts({ measure: 'MD', est: '-3.20', lo: '-5.1', hi: '-1.3', unit: 'mmHg' }), { head: 'MD \u22123.20 mmHg', ci: '\u22125.1 to \u22121.3' });
  assert.deepEqual(effectParts({ measure: 'PR', est: '5.7', lo: '4', hi: '7', per: 100 }), { head: '5.7 per 100', ci: '4 to 7' }); assert.equal(effectParts({ est: '1' }), null);
});

test('hints on imprecision: the interval against the smallest important difference, or no effect', () => {
  const lv = (o) => imprecisionHint(RR(o))?.levels, tx = (o) => imprecisionHint(RR(o)).text;
  assert.equal(lv({}), 0); assert.equal(lv({ hi: '1.05' }), 1); assert.match(tx({ hi: '1.05' }), /includes no effect/);
  assert.equal(lv({ mid: '15' }), 0); assert.equal(lv({ mid: '30' }), 1); assert.match(tx({ mid: '30' }), /large enough to matter, but the interval crosses/);
  assert.equal(lv({ est: '0.98', lo: '0.95', hi: '1.01', mid: '20' }), 0); assert.match(tx({ est: '0.98', lo: '0.95', hi: '1.01', mid: '20' }), /whole interval is smaller than/);
  assert.equal(lv({ est: '0.95', lo: '0.80', hi: '1.05', mid: '20' }), 1); assert.match(tx({ est: '0.95', lo: '0.80', hi: '1.05', mid: '20' }), /little or no difference, but/);
  assert.equal(lv({ est: '0.9', lo: '0.6', hi: '1.4', mid: '20' }), 2); assert.equal(lv({ mid: '30', base: '' }), null);
  assert.equal(lv({ est: '0.40', lo: '0.20', hi: '0.80', people: '300' }), 1); assert.match(tx({ est: '0.40', lo: '0.20', hi: '0.80', people: '300' }), /300 people, far fewer than the 1,812 .* Consider one level, or two\.$/); assert.match(tx({ est: '0.40', lo: '0.20', hi: '0.80', people: '1500' }), /1,500 people, fewer than the 1,812 .* Consider one level\.$/); assert.equal(lv({ est: '0.40', lo: '0.20', hi: '0.80', people: '30000' }), 0);
  assert.equal(imprecisionHint({ measure: 'PR', est: '5', lo: '4', hi: '6' }), null); assert.equal(imprecisionHint({ measure: 'MD', est: '3', lo: '-1', hi: '7' }).levels, 1);
});

test('hints on a large effect, with odds and hazard ratios turned into risk ratios', () => {
  const lv = (o) => largeHint(RR(o))?.levels;
  assert.equal(lv({}), 0); assert.equal(lv({ est: '2.1', lo: '1.6', hi: '2.9' }), 1); assert.equal(lv({ est: '0.45', lo: '0.3', hi: '0.6' }), 1); assert.equal(lv({ est: '6', lo: '5.1', hi: '7', base: '20' }), 2); assert.equal(lv({ est: '0.19', lo: '0.1', hi: '0.4' }), 2); assert.equal(lv({ est: '2.5', lo: '0.9', hi: '6' }), 0);
  assert.equal(lv({ measure: 'OR', est: '2.4', lo: '1.9', hi: '3' }), 0, 'an odds ratio of 2.4 at a risk of 20% is a risk ratio of 1.9'); assert.equal(lv({ measure: 'OR', est: '2.4', lo: '1.9', hi: '3', base: '20' }), 1);
  assert.match(largeHint(RR({ est: '2.1', lo: '1.6', hi: '2.9' })).text, /interval reaches 1\.6 times/); assert.equal(largeHint({ measure: 'MD', est: '3', lo: '1', hi: '5' }), null);
});

test('the wording by certainty and size, and the two published conclusions', () => {
  const say = (level, o = {}, names = { intervention: 'House modifications' }) => statement(RR(o), names, undefined, level);
  assert.deepEqual([4, 3, 2, 1].map((l) => say(l)), ['House modifications reduce mortality.', 'House modifications probably reduce mortality.', 'House modifications may reduce mortality.', 'The evidence is very uncertain about the effect of house modifications on mortality.']);
  assert.deepEqual([4, 3, 2].map((l) => say(l, {}, { intervention: 'Counselling by ASHAs' })), ['Counselling by ASHAs reduces mortality.', 'Counselling by ASHAs probably reduces mortality.', 'Counselling by ASHAs may reduce mortality.']);
  assert.equal(say(4, { size: 'large' }), 'House modifications result in a large reduction in mortality.'); assert.equal(say(3, { size: 'small', est: '1.2', lo: '1.1', hi: '1.3' }), 'House modifications probably increase mortality slightly.');
  assert.equal(say(2, { size: 'none' }), 'House modifications may make little or no difference to mortality.'); assert.equal(say(4, { mid: '60' }), 'House modifications make little or no difference to mortality.');
  assert.equal(say(4, {}, { intervention: 'Zinc', plural: true }), 'Zinc reduce mortality.', 'the reader can correct the verb');
  assert.deepEqual(GRADE_EXAMPLE.outcomes.map((o) => statement(o, GRADE_EXAMPLE)), ['House modifications probably reduce malaria parasite prevalence.', 'House modifications reduce anaemia.']); // Fox 2022, summary of findings table 1
  assert.deepEqual(['House modifications', 'Counselling by ASHAs', 'Zinc and iron', 'Diabetes', 'Mass deworming', 'Bed nets', 'Virus', 'Rabies'].map(isPlural), [true, false, true, false, false, true, false, false]);
  assert.deepEqual(['Anaemia', 'BMI', 'HbA1c', 'TB disease', 'Death'].map(inside), ['anaemia', 'BMI', 'HbA1c', 'TB disease', 'death']);
  assert.equal(statement({ name: 'Prevalence of anaemia', measure: 'PR', est: '57', lo: '52', hi: '62', per: 100 }, {}, undefined, 3), 'Prevalence of anaemia is probably about 57 per 100.');
  assert.equal(sizeOf(RR()), 'plain'); assert.equal(MEANING.length, 5);
});

test('every full statement reads as a sentence with its numbers', () => {
  for (const m of Object.keys(MEASURES)) for (const d of DESIGNS) for (const full of [true, false]) {
    const x = { RR: ['0.8', '0.7', '0.9'], OR: ['1.8', '1.2', '2.9'], HR: ['2', '1', '3'], RD: ['-20', '-30', '5'], MD: ['1', '-1', '3'], SMD: ['0.2', '0.1', '0.3'], PR: ['40', '30', '50'], NONE: [] }[m], o = { name: 'Weight', design: d.id, measure: m, ...(full ? { est: x[0], lo: x[1], hi: x[2], base: '100', studies: '1', people: '250', unit: 'kg', dir: 'more', text: 'The trial found more weight.' } : {}) };
    const t = fullStatement(o, { intervention: 'Iron' }); assert.match(t, /^[A-Z[].*\(.*(high|moderate|low)-certainty evidence\)\.( The trial found more weight\.)?$/); assert.ok(!/undefined|NaN|null|Infinity|\(;|; ;/.test(t), t); if (full) assert.ok(t.includes(`1 ${d.one}, 250 participants`), t);
  }
  assert.equal(fullStatement(GRADE_EXAMPLE.outcomes[1], GRADE_EXAMPLE), 'House modifications reduce anaemia (RR 0.70, 95% CI 0.55 to 0.89; 39 fewer per 1,000, from 59 fewer to 14 fewer; 3 randomised trials, 3,643 participants; high-certainty evidence).');
  assert.equal(bodyText({}), '');
});

test('a direction that is not known is asked for, never assumed', () => {
  for (const d of DESIGNS) for (const level of [4, 3, 2]) for (const size of ['', 'small', 'large']) for (const measure of ['RR', 'MD', 'NONE']) assert.match(statement({ name: 'Death', design: d.id, measure, size }, { intervention: 'Iron' }, undefined, level), /\[INSERT: (reduces or increases|reduce or increase|reduction or increase|(much |slightly )?lower or (much |slightly )?higher)\]/);
  assert.equal(statement({ name: 'Death', measure: 'NONE', dir: 'less' }, { intervention: 'Iron' }, undefined, 3), 'Iron probably reduces death.');
});

test('results that were not pooled: the total, the direction and what the studies found', () => {
  const o = { name: 'Mortality', design: 'rct', measure: 'NONE', dir: 'less', text: 'three of four trials found fewer deaths (RR 0.6 to 1.1).', studies: '4', people: '380', est: 'x', base: 'y', mid: '-1' }, r = readOutcome(o);
  assert.deepEqual([r.errors.length, r.full, r.abs], [0, false, null], 'numbers left over from another measure do not matter');
  assert.equal(imprecisionHint(o).levels, 1); assert.match(imprecisionHint(o).text, /400 or fewer/); assert.equal(imprecisionHint({ ...o, people: '401' }).levels, null); // Murad 2017, table 1
  assert.equal(fullStatement(o, { intervention: 'Iron' }), 'Iron reduces mortality (4 randomised trials, 380 participants; high-certainty evidence). Three of four trials found fewer deaths (RR 0.6 to 1.1).');
  const row = tables([o]).rows[0]; assert.deepEqual([row.effect, row.base, row.diff], ['Not pooled', '\u2014', 'three of four trials found fewer deaths (RR 0.6 to 1.1).']); assert.match(checksOf({ ...o, text: '' }).map((x) => x.text).join(' '), /Say what the studies found/);
  assert.ok(!blocksText(sofBlocks([o])).includes('The difference in risk comes from'));
});

test('a factor that predicts an outcome is linked to it, and is not said to cause it', () => {
  const o = { name: 'TB disease', design: 'prog', measure: 'HR', est: '2.23', lo: '1.83', hi: '2.72', base: '111', per: 100000 }, say = (level, x = {}) => statement({ ...o, ...x }, { intervention: 'Undernutrition' }, undefined, level);
  assert.deepEqual([4, 3, 2, 1].map((l) => say(l)), ['Undernutrition is linked to a higher risk of TB disease.', 'Undernutrition is probably linked to a higher risk of TB disease.', 'Undernutrition may be linked to a higher risk of TB disease.', 'The evidence is very uncertain about the link between undernutrition and TB disease.']);
  assert.equal(say(4, { size: 'none' }), 'Undernutrition is linked to little or no difference in TB disease.'); assert.equal(say(4, { size: 'large' }), 'Undernutrition is linked to a much higher risk of TB disease.'); assert.equal(say(3, { measure: 'MD', est: '-2', lo: '-3', hi: '-1', name: 'Weight' }), 'Undernutrition is probably linked to lower weight.');
  assert.equal(rate({ design: 'prog', up: { large: '1' }, down: { rob: '2' } }).label, 'Moderate');
  for (const d of DESIGNS.filter((x) => x.id !== 'prog')) assert.ok(!/linked/.test(statement({ ...o, design: d.id }, { intervention: 'X' })));
});

test('a pooled result carried from the meta-analysis tool keeps the numbers as that tool prints them', () => {
  const m = (x) => fromMeta({ groups: ['Intervention', 'Control'], studies: 7, ...x });
  const a = m({ measure: 'OR', est: 0.612345, ci: [0.5, 0.75], people: 2032, risk: 0.2341, het: 'I\u00b2 = 12%' });
  assert.deepEqual([a.design, a.measure, a.est, a.lo, a.hi, a.studies, a.people, a.base, a.per, a.het], ['rct', 'OR', '0.61', '0.50', '0.75', '7', '2032', '234', 1000, 'I\u00b2 = 12%']); assert.ok(readOutcome(a).abs);
  assert.deepEqual([m({ measure: 'PLO', est: 0.4567, ci: [0.38, 0.531] })].map((x) => [x.design, x.measure, x.est, x.lo, x.hi, x.per]), [['freq', 'PR', '45.7', '38.0', '53.1', 100]]);
  const rd = m({ measure: 'RD', est: -0.0456, ci: [-0.08, 0.01], risk: 0.2 }); assert.deepEqual([rd.est, rd.lo, rd.hi, rd.per], ['-45.6', '-80.0', '10.0', 1000]); near(readOutcome(rd).abs.diff, -45.6, 1e-9, 'risk difference');
  assert.deepEqual(['Adjusted odds ratio', 'Hazard ratio', '', 'Rate ratio'].map((name) => m({ measure: 'ratio', name, est: 2, ci: [1, 4] }).measure), ['OR', 'HR', 'RR', 'RR']); assert.deepEqual(['Risk difference', 'SMD', 'Standardized mean difference', ''].map((name) => m({ measure: 'diff', name, est: 0.2, ci: [0.1, 0.3] }).measure), ['RD', 'SMD', 'SMD', 'MD']);
  assert.equal(m({ measure: 'diff', name: 'Risk difference (%)', est: -4.5, ci: [-8, 1], risk: 0.2 }).per, 100); assert.equal(m({ measure: 'RR', est: 1, ci: [1, 1], groups: ['Exposed', 'Unexposed'] }).design, 'nrsi'); assert.equal(m({ measure: 'RR', est: 1, ci: [1, 1], risk: 0.0042 }).base, '4.2'); assert.equal(m({ measure: 'RR', est: 1, ci: [1, 1], risk: 0 }).base, undefined);
  assert.match(biasHint({ studies: '9' }), /fewer than ten/); assert.match(biasHint({ studies: '10' }), /ten studies or more/); assert.equal(biasHint({}), null);
});

test('what to look at again', () => {
  const t = (o) => checksOf(o).map((x) => x.text).join(' '), all = { rob: '0', inc: '0', ind: '0', imp: '0', pub: '0' };
  assert.match(t(RR()), /^Still to judge: risk of bias, inconsistency, indirectness, imprecision and publication bias\./); assert.equal(t(RR({ down: all })), '');
  assert.match(t(RR({ down: { ...all, rob: '1' } })), /Give the reason for risk of bias/); assert.equal(t(RR({ down: { ...all, rob: '1' }, why: { rob: 'x' } })), '');
  assert.match(t(RR({ down: all, hi: '1.2' })), /suggest rating down for imprecision/); assert.equal(t(RR({ down: all, hi: '1.2', why: { imp: 'x' } })), '');
  assert.match(t(RR({ design: 'nrsi', down: { ...all, rob: '1' }, up: { large: '1' }, why: { rob: 'x', large: 'y' } })), /only when there is no reason to rate down/);
  assert.match(t(RR({ down: all, est: '6', lo: '5.5', hi: '6.5' })), /past 100%/); assert.match(t(RR({ down: all, base: '' })), /Add the baseline risk/); assert.match(t(RR({ down: all, base: '2' })), /easier to read per 10,000/);
  assert.match(t({ design: 'nrsi' }), /starts at low/);
});

test('the summary of findings table: footnotes, rows, blocks and Word file', () => {
  const E = GRADE_EXAMPLE, { rows, notes } = tables(E.outcomes, E);
  assert.deepEqual(rows.map((r) => [r.effect, r.base, r.diff, r.level, r.marks]), [['RR 0.68 (0.57 to 0.82)', '115 per 1,000', '37 fewer per 1,000 (from 49 fewer to 21 fewer)', 'Moderate', 'a'], ['RR 0.70 (0.55 to 0.89)', '131 per 1,000', '39 fewer per 1,000 (from 59 fewer to 14 fewer)', 'High', 'b']]);
  assert.equal(notes[0].text, 'Rated down one level for imprecision: the confidence interval is wide.'); assert.match(notes[1].text, /^Not rated down for imprecision: /);
  const same = footnotes([RR({ down: { rob: '1' }, why: { rob: 'No blinding.' } }), RR({ down: { rob: '1' }, why: { rob: 'No blinding' } }), RR({ down: { rob: '2' } })]);
  assert.deepEqual(same.marks, [['a'], ['a'], ['b']]); assert.equal(same.notes.length, 2, 'one reason, one footnote'); assert.equal(same.notes[1].text, 'Rated down two levels for risk of bias: [INSERT: reason].');
  const many = footnotes(Array.from({ length: 60 }, (_, i) => RR({ why: { rob: `reason ${i}` } }))); assert.deepEqual([many.notes[25].mark, many.notes[26].mark, many.notes[52].mark, many.notes.length], ['z', 'aa', 'ba', 60]);
  for (const outcomes of [E.outcomes, [{}], [{ measure: 'PR', est: '4', lo: '3', hi: '5' }], Object.keys(MEASURES).map((measure) => ({ measure, name: 'X' }))]) {
    const b = sofBlocks(outcomes, outcomes === E.outcomes ? E : {}, { title: 'T', credit: 'C.' });
    for (const x of b) { assert.ok(BLOCK_KINDS.includes(x.kind)); if (x.kind === 'table') { assert.equal(x.widths.length, x.columns.length); assert.ok(x.rows.length === outcomes.length && x.rows.every((r) => r.length === x.columns.length)); } }
    assert.ok(!/undefined|NaN|null|\[object/.test(blocksText(b))); assert.ok(docxBytes(b).length > 2000);
  }
  assert.ok(blocksText(sofBlocks(E.outcomes, E)).includes('CI: confidence interval; RR: risk ratio.'), 'only the short forms that are used');
  assert.ok(UP.every((x) => x.ask) && DOWN.every((x) => x.ask));
});

test('odd entries break nothing', () => {
  for (const o of [{}, { est: {}, lo: [], hi: null }, { name: 5, down: 'x', up: [], why: 7, per: {}, studies: 'many' }, { measure: 'constructor', design: '__proto__' }]) {
    assert.ok(rate(o).label); assert.ok(typeof statement(o) === 'string' && typeof fullStatement(o) === 'string'); assert.ok(Array.isArray(checksOf(o))); assert.ok(tables([o]).rows.length === 1); assert.equal(imprecisionHint(o), null); assert.equal(largeHint(o), null);
  }
});
