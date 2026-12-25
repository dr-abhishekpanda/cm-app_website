/* The number check of a pasted draft: rounding, percentages, p-values, intervals, tables and the abstract. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fitOf, totalsFor, totalsIn, pAgrees, tablesIn, checkNumbers, NUMBERS_EXAMPLE } from '../../engine/numbercheck.js';
import { studentT, fDist, chiSquare, normal } from '../../engine/dist.js';
import { fixed } from '../../engine/format.js';

/** The verdicts for one or more sentences in the results of a short draft. */
const say = (...lines) => checkNumbers(`A study of something in a district\n\nMethods\nWe did it in a district for one year.\n\nResults\n${lines.join('\n')}`).items;
const verdicts = (...lines) => say(...lines).map((x) => x.verdict);

test('a percentage fits its count and total, allowing for rounding', () => {
  assert.equal(fitOf(45, 60, '75'), 'ok');
  assert.equal(fitOf(15, 27, '55.6'), 'ok');
  assert.equal(fitOf(15, 27, '55.5'), 'near'); // cut, not rounded
  assert.equal(fitOf(85, 686, '0.7'), 'no');
  assert.equal(fitOf(1, 3, '33'), 'ok');
  assert.equal(fitOf(1, 3, '33.33'), 'ok');
  // every count and total of up to 60 agrees with its own percentage at 0, 1 and 2 decimals
  for (let N = 2; N <= 60; N++) for (let n = 0; n <= N; n++) for (const d of [0, 1, 2]) assert.equal(fitOf(n, N, fixed((100 * n) / N, d)), 'ok', `${n}/${N} at ${d}`);
});

test('the totals of which a count is a percentage', () => {
  for (const [n, p] of [[45, '75'], [118, '80.8'], [3, '1.4'], [204, '51'], [7, '100']]) {
    const [lo, hi] = totalsFor(n, p), all = Array.from({ length: 3000 }, (_, i) => i + 1).filter((N) => N >= n && fitOf(n, N, p) === 'ok');
    assert.deepEqual([lo, hi], [all[0], all[all.length - 1]], `${n} as ${p}%`);
  }
  assert.ok(totalsFor(22, '44.7')[0] > totalsFor(22, '44.7')[1]); // no whole number
});

test('totals are read from the text', () => {
  assert.deepEqual(totalsIn('Of 320 women, 45 had anaemia (n = 118).').sort((a, b) => a - b), [45, 118, 320].filter((v) => totalsIn('Of 320 women, 45 had anaemia (n = 118).').includes(v)));
  assert.ok(totalsIn('Of the 1,26,450 children surveyed').includes(126450));
  assert.ok(totalsIn('Twenty-five patients were enrolled').includes(25));
  assert.ok(!totalsIn('of 45 years').includes(45));
});

test('percentages in the text', () => {
  assert.deepEqual(verdicts('Anaemia was found in 45 of 60 women (75%).'), ['ok']);
  assert.deepEqual(verdicts('Anaemia was found in 45 of 60 women (57%).'), ['differs']);
  assert.deepEqual(verdicts('The share was 78% (4,181/5,443).'), ['differs']);
  assert.deepEqual(verdicts('Forty-six (74.2%) out of 62 were male.'), ['ok']);
  assert.deepEqual(verdicts('One hundred and fifty-five patients (82.4%) out of 188 improved.'), ['ok']);
  assert.deepEqual(verdicts('Bacteria grew from 83 (35.86%) of the 237 samples.'), ['differs']);
  assert.deepEqual(verdicts('We studied 353 children, 178 (50.7%) boys and 175 (49.3%) girls.').filter((v) => v !== 'ok').length, 2);
  assert.deepEqual(verdicts('Diabetes affected 83 (59.3%) women and 57 (40.7%) men.'), ['ok', 'ok']); // 83 + 57 = 140
  assert.deepEqual(verdicts('A total of 12 136 people took part, 8968 (42.5%) of 21 104 were women, and 19 101 (90.5%) of 21 104 were adults.').filter((v) => v !== 'ok'), []);
});

test('numbers beside a percentage that are not its count are let pass', () => {
  for (const s of ['The prevalence was 9.8% [18].', 'Genotype 3 (63%) was the commonest.', 'About 2 billion (22% of the total population) are at risk.', 'The rate was 37.2% [95% CI: 32.4-42.0%; n = 147/395].',
    'Nearly one third (30.9%) did not seek care.', 'Over 1 in 10 adolescents (11%) are affected.', 'In the N0 group (37.8%) survival was better.', 'The completion rate was 93% (20 of 21 [standard care], 18 of 19 [early] and 18 of 20 [other]).',
    'Death or disability was 56.9% (1927/3363 [57.3%]) after adjustment.', 'It was 16.7% (95% CI 15.83% to 17.56%, n=1187/7109).', 'Nine samples (n/N = 9/189, 95% 0.025\u20130.088) had both.', 'Women with CIN 2/3 were more likely to be housewives (71%).', 'Most eyes had little impairment (< 20/70; 61.42%).']) assert.deepEqual(verdicts(s).filter((v) => v !== 'ok' && v !== 'unmatched'), [], s);
});

test('p-values from the test statistic, with the examples of statcheck', () => {
  assert.deepEqual(verdicts('The groups differed, t(28) = 2.20, p = .036.'), ['ok']);
  assert.deepEqual(verdicts('The groups differed, t(28) = 1.20, p = .036.'), ['differs']);
  const flip = say('The interaction was clear, F(2, 56) = 1.203, p < .001.')[0];
  assert.equal(flip.verdict, 'differs'); assert.match(flip.text, /whether the result is significant at 5%/);
  assert.deepEqual(verdicts('The interaction was clear, F(2, 56) = 12.03, p < .001.'), ['ok']);
  assert.deepEqual(verdicts('It was associated (\u03c7\u00b2 = 9.64, df = 3, P = 0.022).'), ['ok']);
  assert.deepEqual(verdicts('It was associated (\u03c7\u00b2 = 9.64, df = 3, P = 0.021).'), ['round']); // cut
  assert.deepEqual(verdicts('The overall effect was significant (z = 3.05, p < 0.001).'), ['differs']);
  assert.deepEqual(verdicts('The effect was tested (z = 1.70, p = 0.045).'), ['look']); // fits a one-sided test
  assert.deepEqual(checkNumbers('Title here\n\nMethods\nTests were one-sided.\n\nResults\nThe effect was tested (z = 1.70, p = 0.045).').items.map((x) => x.verdict), ['ok']);
  assert.deepEqual(verdicts('Sample size n = Z2 P(1-P)/L2 with Z = 1.96, P = 0.79.'), []);
  assert.equal(say('It was associated (\u03c7\u00b2 = 12.26, p < 0.01).')[0].verdict, 'unmatched');
  // p before the statistic, and another p after the bracket
  assert.deepEqual(verdicts('Men had it more often (P = 0.0049, df = 1, \u03c7\u00b2 = 7.899); the second source showed none (P = 0.76, df = 1, \u03c7\u00b2 = 0.093).'), ['ok', 'ok']);
  assert.deepEqual(verdicts('States differed (P < 0.001, df = 3, \u03c7\u00b2 = 13,887.219).'), ['ok']);
});

test('a statistic rounded to two decimals always agrees with its own p-value', () => {
  for (const d of [3, 12, 40, 200]) for (const x of [0.31, 1.05, 1.97, 2.64, 3.9]) {
    const p = 2 * studentT.sf(x, d), q = p < 0.001 ? 'p < 0.001' : `p = ${fixed(p, 3)}`;
    assert.deepEqual(verdicts(`A test, t(${d}) = ${fixed(x, 2)}, ${q}.`), ['ok'], `t ${x} ${d}`);
    const pf = fDist.sf(x * x, 1, d); assert.deepEqual(verdicts(`A test, F(1, ${d}) = ${fixed(x * x, 2)}, ${pf < 0.001 ? 'p < 0.001' : `p = ${fixed(pf, 3)}`}.`), ['ok'], `F ${x} ${d}`);
    const pc = chiSquare.sf(x * x, 2); assert.deepEqual(verdicts(`A test, \u03c7\u00b2(2) = ${fixed(x * x, 2)}, ${pc < 0.001 ? 'p < 0.001' : `p = ${fixed(pc, 3)}`}.`), ['ok'], `chi ${x}`);
    const pz = 2 * normal.sf(x); assert.deepEqual(verdicts(`A test, z = ${fixed(x, 2)}, ${pz < 0.001 ? 'p < 0.001' : `p = ${fixed(pz, 3)}`}.`), ['ok'], `z ${x}`);
  }
});

test('p-values as printed', () => {
  assert.ok(pAgrees({ op: '=', v: '0.05' }, [0.046, 0.046]));
  assert.ok(!pAgrees({ op: '=', v: '0.05' }, [0.03, 0.03]));
  assert.ok(pAgrees({ op: '<', v: '0.001' }, [0.0004, 0.0005]));
  assert.ok(!pAgrees({ op: '<', v: '0.001' }, [0.002, 0.003]));
});

test('confidence intervals', () => {
  assert.deepEqual(verdicts('The odds were higher (OR 1.86, 95% CI 1.03 to 3.35).'), ['ok']);
  assert.deepEqual(verdicts('The odds were higher (OR-1.86; 95%CI-1.03-3.35).'), ['ok']); // hyphens as separators
  assert.deepEqual(verdicts('The odds were higher (AOR: 1.68; 95% CI: 1.36\u20131.54).'), ['differs']);
  assert.deepEqual(verdicts('The index was 12.55 (95% CI: 8.21, 6.90).'), ['differs']);
  assert.deepEqual(verdicts('The risk was lower (RR 0.73, 95% CI 0.53 to 0.92; P = 0.057).'), ['differs']);
  assert.deepEqual(verdicts('The risk was lower (RR 0.73, 95% CI 0.53 to 1.00; P = 0.05).'), ['ok']);
  assert.deepEqual(verdicts('It reduced pressure by 14.76 mmHg (95% CI \u221218.43 to \u221211.09).'), ['look']); // signs
  assert.deepEqual(verdicts('The change was \u2212 2853.4 (95% CI: \u22123885.3, \u22121711.5).'), ['ok']);
  assert.deepEqual(verdicts('Cases will reach 79,709,593 by 2030 (95% UI: 65,826,564 \u2212 93,592,622).').filter((v) => v !== 'ok'), []);
  assert.deepEqual(verdicts('The rate was 5,560.35 (95% UI: 4,590.55\u20136,530.15).'), ['ok']);
  assert.deepEqual(verdicts('The response was 11.8% (95% CI, 0.06\u20130.19).'), ['look']); // percent and proportion
  assert.deepEqual(verdicts('The P value was < 0.0001 (95% confidence interval 9.24% to 26.54%).'), []);
  assert.deepEqual(verdicts('Knowledge was lower (aOR: 0.55; 95%CI: 0.31--0.99, p = 0.047).'), ['ok']);
  assert.deepEqual(verdicts('The slope fell (beta \u22120.08; 95%CI:- 0.09,-0.07).'), ['ok']);
  assert.deepEqual(verdicts('They differed (P =< 0.001; 95% confidence interval [CI] = 10.05\u201324.11%).'), []);
  assert.deepEqual(verdicts('The mean was 16.7 (SD, 9.3; 95% CI, 14.2\u201319.2).'), []);
  assert.deepEqual(verdicts('It was lower: \u2212 0.298 (95% CI \u2212 0.441, \u2212 0.156).'), ['ok']);
  assert.deepEqual(verdicts('It fell with IL-6 (aOR, 1.68 per log-higher IL-6; 95% CI, 0.97 to 2.90).'), []);
  assert.deepEqual(verdicts('Almost all had it in the last 6 months (95% CI: 1.3\u20132.5%).'), []);
});

const TABLE = ['Table 1. Women by anaemia (n = 200)', 'Characteristic\tAnaemia (n = 120)\tNo anaemia (n = 80)', 'Age, years', '18 to 24\t48 (40.0)\t20 (25.0)', '25 to 34\t50 (41.7)\t36 (45.0)', '35 or more\t22 (18.3)\t24 (30.0)', 'Residence', 'Rural\t90 (75.0)\t44 (55.0)', 'Urban\t30 (25.0)\t36 (45.0)', 'Total\t120 (100)\t80 (100)'];
const inTable = (rows) => checkNumbers(`A study of anaemia\n\nMethods\nWe asked women.\n\nResults\nSee Table 1.\n${rows.join('\n')}`).items.filter((x) => x.kind === 'table');

test('tables: shares of a column, of a row, of a group, of a row above', () => {
  assert.equal(tablesIn(TABLE.join('\n')).length, 1);
  assert.ok(inTable(TABLE).every((x) => x.verdict === 'ok')); assert.ok(inTable(TABLE).length >= 10);
  const wrong = inTable(TABLE.map((l) => l.replace('22 (18.3)', '22 (28.3)')));
  assert.deepEqual(wrong.filter((x) => x.verdict !== 'ok').map((x) => [x.verdict, x.at.match]), [['look', '22 (28.3)']]);
  assert.match(wrong.find((x) => x.verdict === 'look').at.place, /^Table 1, 35 or more/);
  // the same numbers as shares of the row
  const byRow = ['Table 2. Anaemia by age', 'Age, years\tAnaemia\tNo anaemia', '18 to 24\t48 (70.6)\t20 (29.4)', '25 to 34\t50 (58.1)\t36 (41.9)', '35 or more\t22 (47.8)\t24 (52.2)', '45 or more\t12 (40.0)\t18 (60.0)'];
  assert.ok(inTable(byRow).every((x) => x.verdict === 'ok')); assert.equal(inTable(byRow).length, 8);
  // answers missing for one question: its rows add up to their own total
  const missing = [...TABLE.slice(0, 9), 'Schooling', 'None\t30 (30.0)\t15 (20.0)', 'Primary\t45 (45.0)\t30 (40.0)', 'Secondary\t25 (25.0)\t30 (40.0)'];
  assert.ok(inTable(missing).every((x) => x.verdict === 'ok'));
  // a row that is a share of the row above
  const nested = [...TABLE.slice(0, 9), 'Took iron tablets\t60 (50.0)\t20 (25.0)', 'Of these, for 90 days\t18 (30.0)\t5 (25.0)'];
  assert.ok(inTable(nested).every((x) => x.verdict === 'ok'));
  // means are not counts
  assert.ok(inTable([...TABLE.slice(0, 9), 'Systolic pressure (mmHg)\t118 (12)\t116 (11)', 'Mean haemoglobin\t10 (1)\t12 (1)']).every((x) => x.verdict === 'ok'));
});

test('numbers of the abstract that the paper does not have', () => {
  const body = `Introduction\n${'Anaemia is common among women of this district. '.repeat(12)}\n\nMethods\n${'We visited houses chosen at random and tested blood. '.repeat(12)}\n\nResults\nWe tested 320 women. Anaemia was found in 148 (46.25%) women. ${'The rest were well. '.repeat(20)}`;
  const run = (abs) => checkNumbers(`Anaemia among women\n\nAbstract\n${abs}\n\n${body}`).items.filter((x) => x.kind === 'abstract');
  assert.deepEqual(run('We tested 320 women in 2024. Of them, 46% (95% CI 41 to 52) had anaemia.').map((x) => x.text), ['41 and 52 are not in the rest of the paper.']);
  assert.deepEqual(run('We tested 302 women and 148 (46.3%) had anaemia.').map((x) => x.text), ['302 is not in the rest of the paper.']);
  assert.deepEqual(run('We used NFHS-5 and registered the study (CTRI/2024/01/061234).'), []);
  assert.equal(checkNumbers('Title\n\nAbstract\nWe tested 302 women.').sums.abstract.all, 0); // nothing to compare with
});

test('the same claim in several places is one item, and the sums add up', () => {
  const r = checkNumbers('A title\n\nAbstract\nIt was found in 15 of 27 patients (45.5%).\n\nResults\nIt was found in 15 of 27 patients (45.5%).\n\nDiscussion\nIt was found in 15 of 27 patients (45.5%).');
  assert.equal(r.items.length, 1); assert.deepEqual(r.items[0].also, ['Results, paragraph 1', 'Discussion, paragraph 1']);
  for (const s of Object.values(checkNumbers(NUMBERS_EXAMPLE).sums)) assert.equal(s.all, s.differs + s.look + s.round + s.unmatched + s.ok);
});

test('the example draft shows each kind of problem', () => {
  const r = checkNumbers(NUMBERS_EXAMPLE), has = (kind, verdict) => r.items.some((x) => x.kind === kind && x.verdict === verdict);
  assert.ok(has('percent', 'differs') && has('test', 'differs') && has('interval', 'differs') && has('table', 'look') && has('abstract', 'look') && has('percent', 'ok') && has('table', 'ok'));
});

test('odd input does not break it', () => {
  for (const t of [null, undefined, 12, '', ' \n\t\n', '(((([[[[', '100% (0)', 'x\ny\nt(0) = 5, p = 0.05', 'x\ny\nF(0,0) = 1, p = .5', 'x\ny\nOR 0 (95% CI 0 to 0), p = 0', 'x\ny\n0 of 0 (0%)', 'a\tb\tc\n1 (1)\t2\t\n\t\t\n(3)\t4 (400)\t5', 'x\ny\n9'.repeat(300)]) assert.ok(checkNumbers(t).items.length >= 0);
});
