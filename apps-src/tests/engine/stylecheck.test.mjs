/* The points of style in a pasted draft: each rule finds what it should, and lets pass what is right. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkStyle, draftBlocks, GROUPS } from '../../engine/stylecheck.js';
import { checkNumbers, NUMBERS_EXAMPLE } from '../../engine/numbercheck.js';
import { spellingOf, spellingVariants } from '../../engine/literature.js';
import { BLOCK_KINDS } from '../../engine/docx.js';
import { REFS } from '../../modules/refs.js';

const draft = ({ title = 'Anaemia among women of a district: a cross-sectional study', abstract = 'We did a cross-sectional study.', intro = 'Anaemia is common.', methods = 'A cross-sectional study was done.', results = 'Anaemia was found in 45 of 60 women.', discussion = 'Anaemia was common.', after = '' } = {}) => `${title}\n\nAbstract\n${abstract}\n\nIntroduction\n${intro}\n\nMethods\n${methods}\n\nResults\n${results}\n\nDiscussion\n${discussion}\n${after}`;
const point = (id, d, plan) => checkStyle(draft(d), plan).points.find((p) => p.id === id);
const found = (id, d, plan) => (point(id, d, plan)?.hits || []).map((h) => h.match);

test('p-values: zero, a level in place of the value, NS', () => {
  assert.deepEqual(found('p-zero', { results: 'They differed (p = 0.000). So did others (P < 0.000), (p-value of 0) but not these (p = 0.04; p < 0.001; p = 0.0004; p = 0.8).' }), ['p = 0.000', 'P < 0.000']);
  assert.equal(point('p-zero', { results: 'They differed (p = 0.000). So did others (P < 0.000), (p-value of 0).' }).n, 3); // counted one by one, one excerpt for a sentence
  assert.deepEqual(found('p-level', { results: 'They differed (p < 0.05). So did others (P<.01). The rest did not (p > 0.05). One did strongly (p < 0.001).' }), ['p < 0.05', 'P<.01', 'p > 0.05']);
  assert.deepEqual(found('p-level', { methods: 'A p < 0.05 was considered significant.', results: 'Statistical significance was set at p < 0.05. *p < 0.05' }), []);
  assert.deepEqual(found('ns', { results: 'They did not differ (NS). The NS1 antigen was found. The other gave p = NS.' }), ['(NS)', 'p = NS']);
  // in a table, only below a heading for p-values
  const table = 'Table 1. Anaemia\nCharacteristic\tn (%)\tp-value\nAge\t45 (40.0)\t0.000\nSchooling\t30 (30.0)\tNS\nResidence\t0.05 (2)\t<0.05';
  assert.deepEqual([found('p-zero', { results: table }), found('ns', { results: table }), found('p-level', { results: table })], [['0.000'], ['NS'], ['<0.05']]);
});

test('digits, and the plus-minus sign', () => {
  assert.equal(point('digits', { results: 'It was 45.33% in one, 27.50% in another and 12.25% in the last.' }).n, 3);
  assert.equal(point('digits', { results: 'It was 45.3% in one, 27.5% in another, 0.25% and 5.25% in the last.' }), undefined);
  assert.equal(point('plus-minus', { results: 'The mean age was 30.2 \u00b1 8.9 years.' }).name, '\u00b1, without saying what follows it');
  assert.equal(point('plus-minus', { results: 'The mean age was 30.2 \u00b1 8.9 years (mean \u00b1 SD).' }).name, 'Mean \u00b1 SD');
  assert.equal(point('plus-minus', { methods: 'The visit was at 30 \u00b1 3 days, and limits were at \u00b11.96 SE.' }), undefined);
});

test('significant, trend, no difference, odds, multivariate, correlation', () => {
  assert.deepEqual(found('significant', { results: 'Schooling was significantly associated with anaemia (Table 1). Age was significantly associated with it (OR 2.1, 95% CI 1.2 to 3.4).' }), ['significantly']);
  assert.deepEqual(found('significant', { results: 'A clinically significant fall was seen.' }), []);
  assert.deepEqual(found('trend', { results: 'There was a trend towards significance (p = 0.07). The other was marginally significant.' }), ['trend towards significance', 'marginally significant']);
  assert.deepEqual(found('no-difference', { results: 'There was no difference between the groups (p = 0.21). There was no significant difference in age (p = 0.4). There was no difference in cost.' }), ['There was no difference']);
  assert.deepEqual(found('odds', { results: 'They were 2.1 times more likely to have anaemia (OR 2.14). They had 2.1 times the odds (OR 2.14). The risk was 2 times higher (RR 2.0).' }), ['times more likely']);
  assert.deepEqual(found('multivariate', { methods: 'A multivariate logistic regression was used. A multivariate analysis of variance was not. Multivariable logistic regression followed.' }), ['multivariate logistic']);
  assert.deepEqual(found('correlation', { results: 'Schooling was correlated with anaemia.' }), ['correlated']);
  assert.deepEqual(found('correlation', { methods: 'Pearson correlation was used.', results: 'Age was correlated with haemoglobin.' }), []);
});

test('words of cause and incidence depend on the design', () => {
  const d = { title: 'Effect of schooling on anaemia: a cross-sectional study', discussion: 'Conclusion\nLack of schooling leads to anaemia. Programmes that lead to schooling should follow.', results: 'The incidence of anaemia was 45%.' };
  assert.deepEqual(found('cause', d), ['Effect of', 'leads to']);
  assert.deepEqual(found('incidence', d), ['incidence']);
  const trial = { ...d, title: 'Effect of iron on anaemia: a randomised trial', abstract: 'We did a randomised controlled trial.', methods: 'This was a randomised controlled trial.' };
  assert.deepEqual([found('cause', trial), found('incidence', trial)], [[], []]);
  // the study plan decides, when there is one
  assert.deepEqual(found('cause', d, { family: 'trials', id: 'rct' }), []);
  assert.deepEqual(found('incidence', { ...d }, { family: 'analytical', id: 'cohort' }), []);
  assert.deepEqual(found('cause', trial, { family: 'analytical', id: 'cohort' }), ['Effect of', 'leads to']);
});

test('claims of priority, and gender', () => {
  assert.deepEqual(found('first', { discussion: 'To our knowledge, this is the first study of its kind. Women came for the first time to the clinic.' }), ['To our knowledge']);
  assert.deepEqual(found('gender', { results: 'By gender, 30 were male and 30 female.' }), ['gender']);
  assert.deepEqual(found('gender', { results: 'Gender-based violence was reported by 30 women.' }), []);
});

test('abbreviations', () => {
  const list = (id, d) => point(id, d)?.list || [];
  const d = { title: 'BMI and anaemia', abstract: 'We measured body mass index (BMI) with the ICDS staff.', intro: 'The body mass index (BMI) matters. The BMI and the BMI again. Tuberculosis (TB) is common, and TB with HIV.', methods: 'An ASHA (Accredited Social Health Activist) went to each house. The WHO cut-off and NFHS-5 methods were used, as in NFHS-4. The PHC and the PHC staff helped.', results: 'The odds ratio (OR) was high (OR 2.1, 95% confidence interval (CI) 1.2 to 3.4).' };
  assert.deepEqual(list('ab-title', d), ['BMI']);
  assert.deepEqual(list('ab-none', d), ['NFHS (used 2 times)', 'PHC (used 2 times)']);
  assert.deepEqual(list('ab-idle', d).sort(), ['ASHA', 'CI', 'TB']);
  assert.deepEqual(list('ab-twice', { ...d, discussion: 'The body mass index (BMI) again.' }), ['BMI (2 times)']);
  // spelt out only in the abstract; author initials are no abbreviations
  assert.deepEqual(list('ab-none', { abstract: 'We measured body mass index (BMI).', results: 'The BMI was low. Two reviewers (PA and RK) read the records, and PA decided.' }), ['BMI, spelt out only in the abstract']);
  // a use in brackets is not a definition
  assert.deepEqual(list('ab-none', { results: 'Women had more anaemia (AOR 2.14, 95% confidence interval 1.2 to 3.4).' }), ['AOR']);
});

test('the order of tables, figures and references', () => {
  const d = { intro: 'It is common [1]. It is costly [2,4-6]. It is old [3].', results: 'See Table 2 and Table 1. Figure 1 shows the rest.\nTable 1. Women\nTable 2. Men\nTable 3. Children\nFigure 1. Map', after: '\nReferences\n1. A. 2020.\n2. B. 2021.\n3. C. 2021.\n4. D. 2021.\n5. E. 2021.\n6. F. 2021.\n7. G. 2021.' };
  assert.deepEqual(point('table-order', d).list, ['Table 1']);
  assert.deepEqual(point('table-silent', d).list, ['Table 3']);
  assert.equal(point('figure-order', d), undefined); assert.equal(point('figure-silent', d), undefined);
  assert.deepEqual(point('ref-order', d).list, ['[3]']);
  assert.deepEqual(point('ref-silent', d).list, ['[7]']);
  assert.deepEqual(checkStyle(draft(d)).length, { title: 9, abstract: 5, text: 31, table: 3, figure: 1, references: 7 });
  // "median 12 [10-15]" is a range, and a citation in a table does not come late
  assert.equal(point('ref-order', { intro: 'It is common [1]. It is old [2]. It is new [4].', results: 'The median was 12 [10-15].\nTable 1. Studies\nStudy\tYear\tn\nKumar [3]\t2020\t40\nDas [5]\t2021\t60' }), undefined);
});

test('spelling', () => {
  assert.deepEqual(point('spelling-british', { intro: 'Anaemia and anaemic women. Hemoglobin and labor.' }).list.sort(), ['hemoglobin: haemoglobin', 'labor: labour']);
  assert.equal(point('spelling-british', { intro: 'Anaemia is measured at the Centers for Disease Control.' }), undefined); // a name
  assert.deepEqual(point('spelling-ise', { intro: 'Women were randomised, hospitalised and randomized.' }).list, ['randomized: randomised']);
  assert.deepEqual([spellingOf('anaemia'), spellingOf('anemia'), spellingOf('randomized'), spellingOf('randomised'), spellingOf('table')], [{ kind: 'british', other: 'anemia' }, { kind: 'american', other: 'anaemia' }, { kind: 'ize', other: 'randomised' }, { kind: 'ise', other: 'randomized' }, null]);
  for (const w of ['anaemia', 'labor', 'immunization', 'paediatric']) assert.ok(spellingVariants(w).includes(spellingOf(w).other), w);
});

test('the example draft, the references and the Word list', () => {
  const s = checkStyle(NUMBERS_EXAMPLE), ids = s.points.map((p) => p.id), n = checkNumbers(NUMBERS_EXAMPLE);
  for (const id of ['p-zero', 'p-level', 'significant', 'no-difference', 'odds', 'multivariate', 'plus-minus', 'cause', 'first', 'ab-none', 'ref-order', 'ref-silent', 'spelling-british']) assert.ok(ids.includes(id), id);
  assert.ok(s.points.every((p) => p.refs.every((r) => REFS[r]) && GROUPS.some(([g]) => g === p.group) && /[.?]$/.test(p.why)));
  const blocks = draftBlocks(n, s, { over: ['The abstract is long.'] });
  assert.ok(blocks.every((b) => BLOCK_KINDS.includes(b.kind)));
  assert.ok(blocks.some((b) => b.text === 'Numbers That Do Not Agree') && blocks.some((b) => b.text === 'Length'));
  assert.ok(draftBlocks(checkNumbers(''), checkStyle('')).length === 3);
});

test('odd input does not break it', () => {
  for (const t of [null, undefined, 7, '', '\t\n\t', '[[[[', 'Table 1', 'x\ny\n[1[2][3]]', 'References\n1.', 'A'.repeat(5000), 'x\ny\n(((ABC)))']) assert.ok(checkStyle(t).points.length >= 0);
});
