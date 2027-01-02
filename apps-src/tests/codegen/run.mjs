/* Runs every generated R and Python script on the example data and compares its numbers with the
 * app's engine. Needs Python 3 with numpy, scipy, pandas, statsmodels, pingouin, lifelines,
 * scikit-posthocs and scikit-learn, and R with survival, psych, metafor, car, pROC, afex and epitools
 * (the R half is skipped with a note when R is absent).   npm run test:code
 */
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scriptFor, dataFile, datasetCsv } from '../../engine/codegen.js';
import { exampleCsv, exampleTbCsv, exampleAgreementCsv, exampleMeaslesCsv, exampleOutbreakCsv, exampleCostCsv } from '../../engine/examples.js';
import { readDataset, splitBy, completeRows, crossTab, isMissing } from '../../engine/data.js';
import { mean, quantile, sortNum, shapiroWilk } from '../../engine/describe.js';
import { tTwoSample, tTwoSampleSummary, tOneSample, tPaired, anova, welchAnova, rmAnova } from '../../engine/compare.js';
import { mannWhitney, wilcoxonSignedRank, kruskalWallis, friedman } from '../../engine/nonparam.js';
import { chiSquareTest, mcnemar, cochranQ } from '../../engine/tables.js';
import { binomialTest, twoProportions } from '../../engine/proportions.js';
import { pearson, spearman, kendall } from '../../engine/correlate.js';
import { adjust } from '../../engine/multiplicity.js';
import { buildDesign, ols, logistic } from '../../engine/regression.js';
import { logRank, cox } from '../../engine/survival.js';
import { cohenKappa, fleissKappa, icc, blandAltman, cronbach } from '../../engine/agreement.js';
import { binaryEffect, continuousEffect, proportionEffect, reportedEffect, pool, subgroups, poolMH, poolPeto, subgroupsMH } from '../../engine/meta.js';
import { proportion, rate, twoByTwo, personTime, matchedPairs, populationFraction } from '../../engine/epi.js';
import { mhTables, mhPersonTime, directStandard, dsrRatio, indirectStandard } from '../../engine/strat.js';
import { testAccuracy, atPrevalence, classifyValue, countTable, rocAnalysis, rocCutoffs, rocPaired, rocUnpaired, expandGrouped, compareBinaryTests } from '../../engine/diag.js';
import { vaccineEffectiveness, screeningMethod } from '../../engine/vaccine.js';
import { parseDateTime, epiCurve, attackRates, foodTable, foodCounts, readYesNo, incubation } from '../../engine/outbreak.js';
import { planStepped } from '../../engine/stepped.js';
import { trialCE } from '../../engine/economics.js';
import { twoLists } from '../../engine/sources.js';
import { chanceOfNone, contactRates, coverageNeeded, doublingTime, epidemic, finalSize, growthRate, herdThreshold, numberFromGrowth, shareImmune } from '../../engine/transmission.js';

const here = dirname(fileURLToPath(import.meta.url));
const DS = { A: readDataset(exampleCsv()), T: readDataset(exampleTbCsv()), G: readDataset(exampleAgreementCsv()), M: readDataset(exampleMeaslesCsv()), O: readDataset(exampleOutbreakCsv()), C: readDataset(exampleCostCsv()) };
const col = (k, n) => DS[k].columns.find((c) => c.name === n);
const nums = (k, n) => col(k, n).numbers.filter((v) => v !== null && Number.isFinite(v));
const by = (k, y, g, lv) => { const sp = splitBy(col(k, y), col(k, g)); return sp.groups[sp.labels.indexOf(lv)]; };
const cases = [];
const add = (name, data, spec, checks) => cases.push({ name, data, spec, checks });

/* ------------------------------------------------------------- cases --- */
{
  const x = nums('A', 'Hb_registration'), s = sortNum(x);
  add('describe', 'A', { kind: 'describe', numeric: ['Hb_registration'], categorical: ['Residence'], group: null, qtype: 6 },
    [['x.mean()', mean(x)], ['q1', quantile(s, 0.25, 6)], ['q3', quantile(s, 0.75, 6)], ['sw.pvalue', shapiroWilk(x).p, 1e-4]]);
  add('describe by group', 'A', { kind: 'describe', numeric: ['BMI'], categorical: ['IFA_adherence'], group: 'Residence', qtype: 7 }, [['len(d)', 120]]);
}
{
  const a = by('A', 'Hb_registration', 'Residence', 'Rural'), b = by('A', 'Hb_registration', 'Residence', 'Urban');
  const r = tTwoSample(a, b, { equalVar: false });
  add('Welch t', 'A', { kind: 't2', y: 'Hb_registration', g: 'Residence', levels: ['Rural', 'Urban'], equalVar: false }, [['res.pvalue', r.p], ['res.statistic', r.t]]);
  add('Student t', 'A', { kind: 't2', y: 'Hb_registration', g: 'Residence', levels: ['Rural', 'Urban'], equalVar: true }, [['res.pvalue', tTwoSample(a, b, { equalVar: true }).p]]);
  add('Mann-Whitney', 'A', { kind: 'mw', y: 'Hb_registration', g: 'Residence', levels: ['Rural', 'Urban'] }, [['res.pvalue', mannWhitney(a, b).p]]);
  const g1 = { label: 'A', n: 30, mean: 11.2, sd: 1.4 }, g2 = { label: 'B', n: 32, mean: 10.4, sd: 1.6 };
  add('t from summaries', null, { kind: 't2s', groups: [g1, g2], equalVar: false }, [['res.pvalue', tTwoSampleSummary(g1, g2, { equalVar: false }).p]]);
}
{
  add('one-sample t', 'A', { kind: 't1', y: 'Hb_registration', mu: 11 }, [['res.pvalue', tOneSample(nums('A', 'Hb_registration'), 11).p]]);
  add('one-sample Wilcoxon', 'A', { kind: 'w1', y: 'BMI', mu: 20 }, [['res.pvalue', wilcoxonSignedRank(nums('A', 'BMI'), null, { mu: 20 }).p]]);
  const { rows } = completeRows([col('A', 'Hb_registration'), col('A', 'Hb_3_months')]);
  const first = rows.map((r) => r[0]), second = rows.map((r) => r[1]);
  add('paired t', 'A', { kind: 'tp', a: 'Hb_registration', b: 'Hb_3_months' }, [['res.pvalue', tPaired(second, first).p], ['res.statistic', tPaired(second, first).t]]);
  add('paired Wilcoxon', 'A', { kind: 'wp', a: 'Hb_registration', b: 'Hb_3_months' }, [['res.pvalue', wilcoxonSignedRank(second, first).p]]);
}
{
  const levels = ['1', '2', '3'];
  const groups = levels.map((l) => by('A', 'Hb_registration', 'Trimester', l));
  add('one-way ANOVA', 'A', { kind: 'aov', y: 'Hb_registration', g: 'Trimester', levels, gNumeric: true }, [['res.pvalue', anova(groups).p], ['welch["p_unc"].iloc[0]', welchAnova(groups).p, 1e-8]]);
  const sp = splitBy(col('A', 'BMI'), col('A', 'Parity'));
  add('Kruskal-Wallis', 'A', { kind: 'kw', y: 'BMI', g: 'Parity', adjust: 'holm' }, [['res.pvalue', kruskalWallis(sp.groups).p]]);
  const cols = ['Hb_registration', 'Hb_3_months', 'Hb_6_months'];
  const { rows } = completeRows(cols.map((n) => col('A', n)));
  add('Friedman', 'A', { kind: 'fr', cols }, [['res.pvalue', friedman(rows).p]]);
  const rm = rmAnova(rows);
  add('repeated-measures ANOVA', 'A', { kind: 'rm', cols }, [['aov_rm["p_unc"].iloc[0]', rm.p, 1e-8], ['aov_rm["p_GG_corr"].iloc[0]', rm.pGG, 1e-6]]);
}
{
  const x = crossTab(col('A', 'Residence'), col('A', 'Anaemia_registration'));
  add('chi-square (2 x 2, Yates)', 'A', { kind: 'chi', r: 'Residence', c: 'Anaemia_registration' }, [['res.pvalue', chiSquareTest(x.table).pYates]]);
  const x2 = crossTab(col('A', 'Trimester'), col('A', 'IFA_adherence'));
  add('chi-square (3 x 2)', 'A', { kind: 'chi', r: 'Trimester', c: 'IFA_adherence' }, [['res.pvalue', chiSquareTest(x2.table).p]]);
  const t = [[12, 38], [5, 45]];
  add('chi-square typed', null, { kind: 'chiT', table: t, rows: ['Exposed', 'Not exposed'], cols: ['Yes', 'No'] }, [['res.pvalue', chiSquareTest(t).pYates]]);
  add('McNemar', null, { kind: 'mcn', a: 40, b: 12, c: 4, d: 44 }, [['exact.pvalue', mcnemar(12, 4).pExact], ['asym.pvalue', mcnemar(12, 4).p]]);
  const cq = ['Anaemia_registration', 'Anaemia_3_months', 'Anaemia_6_months'];
  const data = [];
  for (let i = 0; i < DS.A.n; i++) { const r = cq.map((n) => col('A', n).raw[i]); if (!r.some(isMissing)) data.push(r.map((v) => (v === 'Yes' ? 1 : 0))); }
  add("Cochran's Q", 'A', { kind: 'cq', cols: cq, positive: 'Yes' }, [['res.pvalue', cochranQ(data).p]]);
  add('one proportion', null, { kind: 'p1', x: 7, n: 20, p0: 0.5 }, [['res.pvalue', binomialTest(7, 20, 0.5).p]]);
  const tp = twoProportions(30, 100, 18, 105);
  add('two proportions', null, { kind: 'p2', x1: 30, n1: 100, x2: 18, n2: 105 }, [['ci[0]', tp.ci[0]], ['ci[1]', tp.ci[1]], ['res.pvalue', chiSquareTest([[30, 70], [18, 87]]).pYates]]);
}
{
  const { rows } = completeRows([col('A', 'Hb_registration'), col('A', 'BMI')]);
  const x = rows.map((r) => r[0]), y = rows.map((r) => r[1]);
  add('Pearson', 'A', { kind: 'cor', x: 'Hb_registration', y: 'BMI', method: 'pearson' }, [['res.pvalue', pearson(x, y).p], ['res.statistic', pearson(x, y).r]]);
  add('Spearman', 'A', { kind: 'cor', x: 'Hb_registration', y: 'BMI', method: 'spearman' }, [['res.pvalue', spearman(x, y).p, 1e-8]]);
  add('Kendall', 'A', { kind: 'cor', x: 'Hb_registration', y: 'BMI', method: 'kendall' }, [['res.pvalue', kendall(x, y).p, 1e-8]]);
  const items = [['Hb by residence', 0.012], ['Hb by trimester', 0.034], ['BMI by parity', 0.21], ['Age by adherence', 0.048], ['Hb change', 0.0004]].map(([label, p]) => ({ label, p }));
  for (const m of ['holm', 'bh', 'hochberg', 'by', 'bonferroni']) add(`adjust ${m}`, null, { kind: 'adj', items, method: m }, adjust(items.map((i) => i.p), m).map((v, i) => [`adjusted[${i}]`, v]));
}
{
  // Linear and logistic regression with a categorical predictor (reference Urban) and a numeric one.
  const ds = DS.A;
  const predictors = [{ name: 'Residence', type: 'categorical', values: col('A', 'Residence').raw, levels: ['Rural', 'Urban'], ref: 'Urban' }, { name: 'Age', type: 'numeric', values: col('A', 'Age').numbers }];
  const des = buildDesign({ y: col('A', 'Hb_registration').numbers, predictors });
  const fit = ols(des.X, des.y);
  add('linear regression', 'A', { kind: 'lm', y: 'Hb_registration', terms: [{ name: 'Residence', type: 'categorical', ref: 'Urban' }, { name: 'Age', type: 'numeric' }] },
    [['m.rsquared', fit.r2], ['m.params.iloc[1]', fit.coef[1].b], ['m.bse.iloc[2]', fit.coef[2].se]]);
  const yv = col('A', 'Anaemia_registration').raw.map((v) => (isMissing(v) ? null : v === 'Yes' ? 1 : 0));
  const des2 = buildDesign({ y: yv, predictors: [{ name: 'Residence', type: 'categorical', values: col('A', 'Residence').raw, levels: ['Rural', 'Urban'], ref: 'Urban' }, { name: 'BMI', type: 'numeric', values: col('A', 'BMI').numbers }] });
  const lg = logistic(des2.X, des2.y);
  add('logistic regression', 'A', { kind: 'logit', y: 'Anaemia_registration', event: 'Yes', terms: [{ name: 'Residence', type: 'categorical', ref: 'Urban' }, { name: 'BMI', type: 'numeric' }] },
    [['m.llr', lg.lr, 1e-7], ['m.params.iloc[1]', lg.coef[1].b, 1e-7]]);
  void ds;
}
{
  // Survival: TB cohort by HIV, Cox adjusted for age.
  const tc = col('T', 'Months'), ec = col('T', 'Unfavourable_outcome'), gc = col('T', 'HIV'), ac = col('T', 'Age');
  const t = [], e = [], g = [], age = [];
  for (let i = 0; i < DS.T.n; i++) { t.push(tc.numbers[i]); e.push(ec.numbers[i] === 1 ? 1 : 0); g.push(gc.raw[i]); age.push(ac.numbers[i]); }
  const lr = logRank(t, e, g);
  const X = g.map((v, i) => [age[i], v === 'Positive' ? 1 : 0]);
  const c = cox(X, t, e);
  add('survival', 'T', { kind: 'surv', time: 'Months', event: 'Unfavourable_outcome', eventLevel: '1', eventNumeric: true, group: 'HIV', groupLevels: gc.levels, groupNumeric: false, times: [3, 6], covars: [{ name: 'Age', type: 'numeric' }] },
    // lifelines stops at its default convergence tolerance, so Cox coefficients agree to about 4 significant figures.
    [['lr.p_value', lr.p, 1e-9], ['cph.params_["Age"]', c.coef[0].b, 2e-4], ['cph.params_["HIV_Positive"]', c.coef[1].b, 2e-4]]);
}
{
  const lev = ['No pallor', 'Some pallor', 'Severe pallor'];
  const a = col('G', 'Pallor_MO1').raw, b = col('G', 'Pallor_MO2').raw;
  const tab = lev.map((x) => lev.map((y) => a.filter((v, i) => v === x && b[i] === y).length));
  for (const w of ['none', 'linear', 'quadratic']) add(`kappa ${w}`, 'G', { kind: 'kappa', a: 'Pallor_MO1', b: 'Pallor_MO2', levels: lev, weights: w }, [['res.kappa', cohenKappa(tab, { weights: w }).kappa], ['res.std_kappa', cohenKappa(tab, { weights: w }).se, 1e-8]]);
  add('kappa typed', null, { kind: 'kappa', table: [[40, 9], [6, 45]], levels: ['Positive', 'Negative'], weights: 'none' }, [['res.kappa', cohenKappa([[40, 9], [6, 45]]).kappa]]);
  const cols = ['Pallor_MO1', 'Pallor_MO2', 'Pallor_MO3'];
  const counts = a.map((_, i) => lev.map((l) => cols.filter((cn) => col('G', cn).raw[i] === l).length));
  add("Fleiss' kappa", 'G', { kind: 'fleiss', cols }, [['kappa', fleissKappa(counts, { B: 10 }).kappa]]);
  const mc = ['MUAC_AWW1', 'MUAC_AWW2', 'MUAC_AWW3'];
  const { rows } = completeRows(mc.map((n) => col('G', n)));
  const o = icc(rows);
  for (const f of ['ICC1', 'ICC2', 'ICC3k']) add(`ICC ${f}`, 'G', { kind: 'icc', cols: mc, form: f }, [['row["ICC"].iloc[0]', o.forms.find((x) => x.id === f).icc, 1e-10]]);
  const pr = completeRows([col('G', 'Hb_HemoCue'), col('G', 'Hb_lab')]).rows;
  for (const scale of ['raw', 'percent', 'ratio']) {
    const ba = blandAltman(pr.map((r) => r[0]), pr.map((r) => r[1]), { scale });
    add(`Bland-Altman ${scale}`, 'G', { kind: 'ba', a: 'Hb_HemoCue', b: 'Hb_lab', scale }, [['bias', ba.bias], ['loa[0]', ba.loa[0]], ['loa[1]', ba.loa[1]], ['slope.pvalues[1]', ba.pSlope, 1e-8]]);
  }
  const items = ['Item1', 'Item2', 'Item3', 'Item4', 'Item5', 'Item6'];
  const ir = completeRows(items.map((n) => col('G', n))).rows;
  add("Cronbach's alpha", 'G', { kind: 'alpha', cols: items }, [['alpha', cronbach(ir).alpha]]);
}
{
  const bin = [['Study A', 18, 120, 30, 118, 'Facility'], ['Study B', 25, 210, 41, 205, 'Community'], ['Study C', 9, 64, 12, 60, 'Facility'], ['Study D', 0, 300, 4, 310, 'Community'],
    ['Study E', 0, 95, 0, 90, 'Facility'], ['Study F', 30, 150, 31, 148, 'Community'], ['Study G', 7, 80, 16, 82, 'Facility']];
  const studies = bin.map((r) => ({ name: r[0], vals: r.slice(1, 5), sub: r[5] }));
  for (const [measure, method, hksj] of [['OR', 'PM', true], ['RR', 'REML', false], ['RD', 'DL', true]]) {
    const eff = bin.map((r) => binaryEffect(r[1], r[2], r[3], r[4], measure)).filter((e) => !e.excluded);
    const f = pool(eff.map((e) => e.y), eff.map((e) => e.v), { method, hksj });
    add(`meta ${measure} ${method}`, null, { kind: 'meta', type: 'binary', measure, studies, model: 'random', method, hksj, subgroups: false },
      [['re', f.re, 1e-8], ['tau2', f.tau2, 1e-8, 1e-12], ['ci_re[0]', f.ciRE[0], 1e-8], ['Q', f.Q], ['pred_int[1]', f.pi[1], 1e-8], ['fe', f.fe]]);
  }
  const keep = bin.filter((r) => !binaryEffect(r[1], r[2], r[3], r[4], 'OR').excluded);
  const effs = keep.map((r) => binaryEffect(r[1], r[2], r[3], r[4], 'OR'));
  const sg = subgroups(effs.map((e) => e.y), effs.map((e) => e.v), keep.map((r) => r[5]), { method: 'PM', hksj: true });
  void sg;
  // Mantel-Haenszel and Peto pooling, with subgroups; the zero cells and the double-zero study stay in.
  const counts = bin.map((r) => r.slice(1, 5)), groupsOf = bin.map((r) => r[5]);
  for (const [pooling, measure] of [['mh', 'OR'], ['mh', 'RR'], ['mh', 'RD'], ['peto', 'OR']]) {
    const f = pooling === 'peto' ? poolPeto(counts) : poolMH(counts, measure);
    const sgm = subgroupsMH(counts, groupsOf, { method: pooling === 'peto' ? 'Peto' : 'MH', measure });
    add(`meta ${pooling} ${measure}`, null, { kind: 'meta', type: 'binary', measure, studies, model: 'fixed', method: 'DL', hksj: false, subgroups: true, pooling },
      [['mh', f.y], ['ci_mh[0]', f.ci[0]], ['ci_mh[1]', f.ci[1]], ['Q', f.Q], ['q_between', sgm.Q]]);
  }
  const cont = [[1.1, 0.9, 60, 0.6, 1.0, 58], [0.8, 1.2, 110, 0.5, 1.1, 105], [1.4, 1.0, 45, 0.7, 0.9, 47], [0.6, 0.8, 150, 0.5, 0.9, 148], [1.2, 1.3, 38, 0.4, 1.2, 40]];
  const ce = cont.map((r) => continuousEffect(...r, 'SMD'));
  const fc = pool(ce.map((e) => e.y), ce.map((e) => e.v), { method: 'PM', hksj: true });
  add('meta SMD', null, { kind: 'meta', type: 'continuous', measure: 'SMD', studies: cont.map((r, i) => ({ name: `S${i + 1}`, vals: r })), model: 'random', method: 'PM', hksj: true }, [['re', fc.re, 1e-8], ['ci_re[1]', fc.ciRE[1], 1e-8]]);
  const prop = [[120, 300], [210, 450], [55, 180], [300, 520], [0, 250]];
  const pe = prop.map((r) => proportionEffect(...r));
  const fp = pool(pe.map((e) => e.y), pe.map((e) => e.v), { method: 'REML', hksj: false });
  add('meta proportion', null, { kind: 'meta', type: 'proportion', measure: 'PLO', studies: prop.map((r, i) => ({ name: `P${i + 1}`, vals: r })), model: 'random', method: 'REML', hksj: false }, [['re', fp.re, 1e-8], ['tau2', fp.tau2, 1e-8]]);
  const rep = [[1.8, 1.2, 2.7], [2.3, 1.4, 3.9], [1.4, 0.9, 2.2], [2.9, 1.6, 5.3]];
  const re = rep.map((r) => reportedEffect(...r, { ratio: true }));
  const fr = pool(re.map((e) => e.y), re.map((e) => e.v), { method: 'DL' });
  add('meta reported fixed', null, { kind: 'meta', type: 'reported', measure: 'ratio', studies: rep.map((r, i) => ({ name: `R${i + 1}`, vals: r })), model: 'fixed', method: 'DL', hksj: false }, [['fe', fr.fe], ['ci_fe[0]', fr.ciFE[0]], ['Q', fr.Q]]);
}

/* ---------------------------------- frequency, association and impact --- */
// These scripts name their results identically in R and Python (est, lo, hi, p_main, ...).
{
  // Two-level columns as the tool counts them: exposed level and outcome level against the rest.
  const table = (k, e, el, o, ol) => {
    const ce = col(k, e), co = col(k, o), t = [[0, 0], [0, 0]];
    for (let i = 0; i < DS[k].n; i++) {
      const x = ce.raw[i], y = co.raw[i];
      if (isMissing(x) || isMissing(y)) continue;
      t[x === el ? 0 : 1][y === ol ? 0 : 1]++;
    }
    return t;
  };
  const pr = proportion(17, 120);
  add('proportion (Wilson)', null, { kind: 'freqP', x: 17, n: 120, method: 'wilson' }, [['est', pr.p], ['lo', pr.ci[0]], ['hi', pr.ci[1]]]);
  const reg = col('A', 'Anaemia_registration');
  const nReg = reg.raw.filter((v) => !isMissing(v)).length, xReg = reg.raw.filter((v) => v === 'Yes').length;
  const pe = proportion(xReg, nReg, { method: 'exact' });
  add('proportion from data (exact)', 'A', { kind: 'freqP', col: 'Anaemia_registration', level: 'Yes', numeric: false, method: 'exact' }, [['est', pe.p], ['lo', pe.ci[0]], ['hi', pe.ci[1]]]);
  const rt = rate(12, 3456.5);
  add('rate', null, { kind: 'freqR', x: 12, t: 3456.5 }, [['est', rt.rate], ['lo', rt.ci[0]], ['hi', rt.ci[1]]]);
  {
    const ev = col('T', 'Unfavourable_outcome'), tm = col('T', 'Months');
    let x = 0, t = 0;
    for (let i = 0; i < DS.T.n; i++) { if (isMissing(ev.raw[i]) || tm.numbers[i] === null) continue; t += tm.numbers[i]; if (ev.raw[i] === '1') x++; }
    const r = rate(x, t);
    add('rate from data', 'T', { kind: 'freqR', col: 'Unfavourable_outcome', level: '1', numeric: true, time: 'Months' }, [['est', r.rate], ['lo', r.ci[0]], ['hi', r.ci[1]]]);
  }
  const twoChecks = (o, extra = []) => [['est', o.rr.est], ['lo', o.rr[o.rr.auto][0]], ['hi', o.rr[o.rr.auto][1]], ['rd', o.rd.est], ['rd_lo', o.rd.newcombe[0]], ['rd_hi', o.rd.newcombe[1]],
    ['p_main', o.tests.exact ? o.tests.pFisher : o.tests.pYates], ['odds_ratio', o.or.est], ['afe', o.afe.est], ...extra];
  const fracChecks = (f) => [['paf', f.est], ['paf_lo', f.ci[0]], ['paf_hi', f.ci[1]]];
  {
    const t = table('A', 'IFA_adherence', 'Poor', 'Anaemia_6_months', 'Yes'), o = twoByTwo(t);
    add('2x2 cohort from data', 'A', { kind: 'epi2x2', design: 'cohort', exposure: 'IFA_adherence', exposed: 'Poor', outcome: 'Anaemia_6_months', event: 'Yes', numericE: false, numericO: false },
      [...twoChecks(o), ...fracChecks(o.paf), ['nnt', o.nnt.value]]);
  }
  {
    const t = table('A', 'Residence', 'Rural', 'Anaemia_registration', 'Yes'), o = twoByTwo(t, { design: 'cross' });
    add('2x2 cross-sectional from data', 'A', { kind: 'epi2x2', design: 'cross', exposure: 'Residence', exposed: 'Rural', outcome: 'Anaemia_registration', event: 'Yes', numericE: false, numericO: false },
      [...twoChecks(o), ...fracChecks(o.paf)]);
  }
  {
    const o = twoByTwo([[3, 7], [1, 9]]);
    add('2x2 cohort, small cells (score, Fisher)', null, { kind: 'epi2x2', design: 'cohort', table: [[3, 7], [1, 9]] }, [...twoChecks(o), ...fracChecks(o.paf)]);
  }
  {
    const o = twoByTwo([[10, 90], [30, 70]]);
    add('2x2 cohort, protective', null, { kind: 'epi2x2', design: 'cohort', table: [[10, 90], [30, 70]] }, [...twoChecks(o), ...fracChecks(o.paf)]);
  }
  {
    const o = twoByTwo([[40, 60], [20, 80]]), lev = populationFraction({ est: o.rr.est, ci: o.rr[o.rr.auto], pe: 0.25 });
    add("2x2 cohort, Levin's formula", null, { kind: 'epi2x2', design: 'cohort', table: [[40, 60], [20, 80]], pe: 0.25 }, [...twoChecks(o), ...fracChecks(lev)]);
  }
  const ccChecks = (o) => [['est', o.or.est], ['lo', o.or[o.or.auto][0]], ['hi', o.or[o.or.auto][1]], ['p_main', o.tests.exact ? o.tests.pFisher : o.tests.pYates], ['afe', o.afe.est], ...fracChecks(o.paf)];
  add('2x2 case-control', null, { kind: 'epi2x2', design: 'case-control', table: [[45, 30], [55, 120]] }, ccChecks(twoByTwo([[45, 30], [55, 120]], { design: 'case-control' })));
  add('2x2 case-control, small (exact)', null, { kind: 'epi2x2', design: 'case-control', table: [[4, 10], [2, 20]] }, ccChecks(twoByTwo([[4, 10], [2, 20]], { design: 'case-control' })));
  add('2x2 case-control, protective', null, { kind: 'epi2x2', design: 'case-control', table: [[15, 35], [30, 20]] }, ccChecks(twoByTwo([[15, 35], [30, 20]], { design: 'case-control' })));
  {
    const e = col('T', 'HIV'), ev = col('T', 'Unfavourable_outcome'), tm = col('T', 'Months');
    let a = 0, t1 = 0, c = 0, t0 = 0;
    for (let i = 0; i < DS.T.n; i++) {
      if (isMissing(e.raw[i]) || isMissing(ev.raw[i]) || tm.numbers[i] === null) continue;
      if (e.raw[i] === 'Positive') { t1 += tm.numbers[i]; if (ev.raw[i] === '1') a++; } else { t0 += tm.numbers[i]; if (ev.raw[i] === '1') c++; }
    }
    const o = personTime(a, t1, c, t0);
    add('person-time from data', 'T', { kind: 'eptime', exposure: 'HIV', exposed: 'Positive', outcome: 'Unfavourable_outcome', event: '1', time: 'Months', numericE: false, numericO: true },
      [['est', o.irr.est], ['lo', o.irr.exact[0]], ['hi', o.irr.exact[1]], ['p_main', o.tests.pExact]]);
  }
  {
    const o = personTime(41, 28010, 15, 19017);
    add('person-time typed', null, { kind: 'eptime', a: 41, t1: 28010, c: 15, t0: 19017 }, [['est', o.irr.est], ['lo', o.irr.exact[0]], ['hi', o.irr.exact[1]], ['p_main', o.tests.pExact]]);
  }
  for (const [e, f, g, h] of [[20, 30, 10, 40], [5, 9, 2, 14]]) {
    const o = matchedPairs(e, f, g, h);
    add(`matched pairs ${f}:${g}`, null, { kind: 'epmatch', e, f, g, h }, [['est', o.or.est], ['lo', o.or.exact[0]], ['hi', o.or.exact[1]], ['p_main', o.tests.exact ? o.tests.pExact : o.tests.p]]);
  }
}

/* ------------------------------------ stratified analysis, standardisation --- */
{
  // Strata counted as the tool counts them: the exposed level and the event level against the rest.
  const strataFrom = (k, e, el, o, ol, sv, time = null) => {
    const ce = col(k, e), co = col(k, o), cs = col(k, sv), ct = time ? col(k, time) : null, by = new Map();
    for (let i = 0; i < DS[k].n; i++) {
      const x = ce.raw[i], y = co.raw[i], st = cs.raw[i], tv = ct ? ct.numbers[i] : 0;
      if (isMissing(x) || isMissing(y) || isMissing(st) || (ct && (tv === null || !Number.isFinite(tv) || tv < 0))) continue;
      if (!by.has(st)) by.set(st, ct ? { a: 0, t1: 0, c: 0, t0: 0 } : [[0, 0], [0, 0]]);
      const cell = by.get(st), ex = x === el, ou = y === ol;
      if (ct) { if (ex) { cell.t1 += tv; if (ou) cell.a++; } else { cell.t0 += tv; if (ou) cell.c++; } } else cell[ex ? 0 : 1][ou ? 0 : 1]++;
    }
    return [...by.entries()].map(([label, v]) => (ct ? { label, ...v } : { label, t: v }));
  };
  const twoChecks = (o, design) => {
    const m = design === 'case-control' ? o.or : o.rr;
    return [['est', m.est], ['lo', m.ci[0]], ['hi', m.ci[1]], ['p_main', o.cmh.p], ['crude', design === 'case-control' ? o.crude.or.est : o.crude.rr.est],
      ['tarone', o.bd.chi2Tarone, 1e-7], ...(design === 'case-control' ? [] : [['homog_q', o.homogRR.q]])];
  };
  const typed2 = (rows) => rows.map(([label, a, b, c, d]) => ({ label, t: [[a, b], [c, d]] }));
  const spec2 = (design, rows) => ({ kind: 'mh', design, strata: rows.map(([label, ...vals]) => ({ label, vals })) });
  for (const [design, rows] of [
    ['cohort', [['Under 30', 10, 90, 5, 95], ['30 and over', 60, 140, 15, 35]]],
    ['case-control', [['Under 30', 12, 20, 8, 40], ['30 to 44', 30, 25, 20, 45], ['45 and over', 40, 15, 30, 25]]],
    ['cross', [['Rural', 30, 70, 20, 80], ['Urban', 45, 55, 35, 65]]],
    // Sparse: zero cells, a stratum with no outcome at all, and a stratum of one person.
    ['cohort', [['S1', 0, 10, 2, 8], ['S2', 3, 7, 1, 9], ['S3', 0, 5, 0, 6], ['S4', 4, 6, 2, 8], ['S5', 5, 15, 1, 19], ['S6', 1, 0, 0, 0]]],
  ]) {
    const o = mhTables(typed2(rows), { design });
    add(`Mantel-Haenszel ${design}${rows.length > 4 ? ', sparse' : ''}`, null, spec2(design, rows), twoChecks(o, design));
  }
  {
    const st = strataFrom('A', 'IFA_adherence', 'Poor', 'Anaemia_6_months', 'Yes', 'Parity'), o = mhTables(st, { design: 'cohort' });
    add('Mantel-Haenszel cohort from data', 'A', { kind: 'mh', design: 'cohort', exposure: 'IFA_adherence', exposed: 'Poor', outcome: 'Anaemia_6_months', event: 'Yes', stratum: 'Parity', time: null, numericE: false, numericO: false, numericS: false },
      twoChecks(o, 'cohort'));
  }
  {
    const st = strataFrom('A', 'Residence', 'Rural', 'Anaemia_registration', 'Yes', 'Trimester'), o = mhTables(st, { design: 'case-control' });
    add('Mantel-Haenszel case-control from data, numeric strata', 'A', { kind: 'mh', design: 'case-control', exposure: 'Residence', exposed: 'Rural', outcome: 'Anaemia_registration', event: 'Yes', stratum: 'Trimester', time: null, numericE: false, numericO: false, numericS: true },
      twoChecks(o, 'case-control'));
  }
  const ptChecks = (o) => [['est', o.irr.est], ['lo', o.irr.ci[0]], ['hi', o.irr.ci[1]], ['p_main', o.test.p], ['crude', o.crude.irr.est], ['homog_q', o.homogIRR.q]];
  {
    const rows = [['Under 40', 12, 2400, 8, 3100], ['40 to 59', 30, 1800, 22, 2600], ['60 and over', 41, 950, 25, 1100]];
    const o = mhPersonTime(rows.map(([label, a, t1, c, t0]) => ({ label, a, t1, c, t0 })));
    add('Mantel-Haenszel person-time', null, spec2('pt', rows), ptChecks(o));
  }
  {
    const st = strataFrom('T', 'HIV', 'Positive', 'Unfavourable_outcome', '1', 'Sex', 'Months'), o = mhPersonTime(st);
    add('Mantel-Haenszel person-time from data', 'T', { kind: 'mh', design: 'pt', exposure: 'HIV', exposed: 'Positive', outcome: 'Unfavourable_outcome', event: '1', stratum: 'Sex', time: 'Months', numericE: false, numericO: true, numericS: false },
      ptChecks(o));
  }
  // Direct standardisation: one group, two groups, and an age group with no events.
  const EX = [['0-14', 12, 52000, 26.15, 9, 30000], ['15-29', 18, 48000, 24.62, 12, 31000], ['30-44', 35, 39000, 21.35, 30, 30000], ['45-59', 80, 26000, 15.96, 85, 25000], ['60+', 210, 15000, 11.955, 260, 20000]];
  const dsrOf = (rows, j = 0) => directStandard(rows.map(([label, ...v]) => ({ label, x: v[j], n: v[j + 1], std: v[2] })));
  {
    const d1 = dsrOf(EX);
    add('direct standardisation', null, { kind: 'dsr', strata: EX.map(([label, ...v]) => ({ label, vals: v.slice(0, 3) })), two: false, per: 100000 },
      [['dsr', d1.dsr], ['lo', d1.ci[0]], ['hi', d1.ci[1]], ['crude', d1.crude]]);
    const d2 = dsrOf(EX, 3), rr = dsrRatio(d1, d2);
    add('direct standardisation, two groups', null, { kind: 'dsr', strata: EX.map(([label, ...v]) => ({ label, vals: v })), two: true, per: 100000 },
      [['dsr', d1.dsr], ['lo', d1.ci[0]], ['hi', d1.ci[1]], ['ratio', rr.est], ['ratio_lo', rr.ci[0]], ['ratio_hi', rr.ci[1]]]);
    const Z = [['0-14', 0, 5200, 26.15], ['15-29', 1, 4800, 24.62], ['30-44', 3, 3900, 21.35], ['45-59', 8, 2600, 15.96], ['60+', 21, 1500, 11.955]];
    const d3 = directStandard(Z.map(([label, x, n, std]) => ({ label, x, n, std })));
    add('direct standardisation, sparse', null, { kind: 'dsr', strata: Z.map(([label, ...v]) => ({ label, vals: v })), two: false, per: 1000 },
      [['dsr', d3.dsr], ['lo', d3.ci[0]], ['hi', d3.ci[1]], ['crude', d3.crude]]);
  }
  // Indirect standardisation: the tool's example, a small count and none at all.
  const IN = [['0-14', 52000, 0.3], ['15-29', 48000, 0.4], ['30-44', 39000, 0.9], ['45-59', 26000, 3.0], ['60+', 15000, 13.0]];
  for (const [rows, observed, per] of [[IN, 380, 1000], [IN.map(([l, n, r]) => [l, n / 50, r]), 3, 1000], [[['All ages', 2400, 120]], 0, 100000]]) {
    const o = indirectStandard(rows.map(([label, n, r]) => ({ label, n, rate: r / per })), observed);
    add(`SMR, ${observed} observed`, null, { kind: 'smr', strata: rows.map(([label, ...vals]) => ({ label, vals })), observed, per },
      [['smr', o.smr], ['lo', o.ci[0]], ['hi', o.ci[1]], ['p_main', o.p], ['expected', o.expected]]);
  }
}

/* ------------------------------------------------- diagnostic accuracy, ROC --- */
{
  // Columns read as the tool reads them: positive by a rule; markers as numbers or category places.
  const binary = (k, name, rule) => { const c = col(k, name); return c.raw.map((raw, i) => (isMissing(raw) ? null : classifyValue(raw, c.numbers?.[i] ?? null, rule))); };
  const markerOf = (k, name, order) => { const c = col(k, name); return order ? c.raw.map((raw) => (isMissing(raw) ? null : order.indexOf(raw) + 1 || null)) : c.numbers.map((v) => (v === null || !Number.isFinite(v) ? null : v)); };
  const diagChecks = (o, p) => {
    const pick = (r) => r[r.auto];
    const out = [['se', o.se.est], ['se_lo', o.se.wilson[0]], ['se_hi', o.se.wilson[1]], ['sp', o.sp.est], ['sp_lo', o.sp.wilson[0]], ['sp_hi', o.sp.wilson[1]],
      ['lr_pos', o.lrPos.est], ['lr_pos_lo', pick(o.lrPos)[0]], ['lr_pos_hi', pick(o.lrPos)[1]], ['lr_neg', o.lrNeg.est], ['lr_neg_lo', pick(o.lrNeg)[0]], ['lr_neg_hi', pick(o.lrNeg)[1]],
      ['youden', o.youden.est]];
    if (p !== null) { const a = atPrevalence(o, p); out.push(['ppv', a.ppv.est], ['ppv_lo', a.ppv.ci[0]], ['ppv_hi', a.ppv.ci[1]], ['npv', a.npv.est], ['npv_lo', a.npv.ci[0]], ['npv_hi', a.npv.ci[1]]); }
    else if (o.ppv) out.push(['ppv', o.ppv.est], ['ppv_lo', o.ppv.wilson[0]], ['ppv_hi', o.ppv.wilson[1]], ['npv', o.npv.est], ['npv_lo', o.npv.wilson[0]], ['npv_hi', o.npv.wilson[1]]);
    return out;
  };
  for (const [t, design, p] of [[[90, 30, 10, 170], 'cross', 0.2], [[90, 30, 10, 170], 'cross', null], [[9, 3, 1, 27], 'case-control', 0.05], [[20, 0, 3, 47], 'cross', null]]) {
    const o = testAccuracy({ tp: t[0], fp: t[1], fn: t[2], tn: t[3] }, { design });
    add(`diagnostic accuracy ${t.join('/')}, ${design}${p === null ? '' : `, prevalence ${p}`}`, null, { kind: 'diag', design, table: t, ...(p === null ? {} : { prevalence: p }) }, diagChecks(o, p));
  }
  const ANAEMIA = { kind: 'cut', op: '<', value: 11, text: '11' };
  const PALLOR = { kind: 'levels', positive: ['Some pallor', 'Severe pallor'] };
  {
    const k = countTable(binary('G', 'Pallor_MO1', PALLOR), binary('G', 'Hb_lab', ANAEMIA)), o = testAccuracy(k);
    add('diagnostic accuracy from data: pallor against laboratory anaemia', 'G', { kind: 'diag', design: 'cross', test: 'Pallor_MO1', testRule: PALLOR, numericT: false, ref: 'Hb_lab', refRule: ANAEMIA, numericR: true, prevalence: 0.4 }, diagChecks(o, 0.4));
    const H = { kind: 'cut', op: '<=', value: 11.2, text: '11.2' };
    const k2 = countTable(binary('G', 'Hb_HemoCue', H), binary('G', 'Hb_lab', ANAEMIA)), o2 = testAccuracy(k2);
    add('diagnostic accuracy from data: HemoCue cut-off', 'G', { kind: 'diag', design: 'cross', test: 'Hb_HemoCue', testRule: H, numericT: true, ref: 'Hb_lab', refRule: ANAEMIA, numericR: true }, diagChecks(o2, null));
  }
  const rocChecks = (r) => { const c = rocCutoffs(r).youden[0]; return [['auc', r.auc], ['lo', r.ci[0]], ['hi', r.ci[1]], ['youden_se', c.se], ['youden_sp', c.sp]]; };
  {
    const y = binary('G', 'Hb_lab', ANAEMIA), x = markerOf('G', 'Hb_HemoCue');
    const ok = y.map((v, i) => v !== null && x[i] !== null);
    const r = rocAnalysis(y.filter((_, i) => ok[i]), x.filter((_, i) => ok[i]), { higher: false });
    add('ROC from data: HemoCue, lower values mean anaemia', 'G', { kind: 'roc', marker: 'Hb_HemoCue', numericM: true, order: null, higher: false, ref: 'Hb_lab', refRule: ANAEMIA, numericR: true }, rocChecks(r));
    const ORD = ['No pallor', 'Some pallor', 'Severe pallor'], xp = markerOf('G', 'Pallor_MO1', ORD);
    const ok2 = y.map((v, i) => v !== null && xp[i] !== null);
    const r2 = rocAnalysis(y.filter((_, i) => ok2[i]), xp.filter((_, i) => ok2[i]), { higher: true });
    add('ROC from data: ordered pallor grades', 'G', { kind: 'roc', marker: 'Pallor_MO1', numericM: false, order: ORD, higher: true, ref: 'Hb_lab', refRule: ANAEMIA, numericR: true }, rocChecks(r2));
    // Two markers on the same people.
    const ok3 = y.map((v, i) => v !== null && x[i] !== null && xp[i] !== null);
    const f = (a) => a.filter((_, i) => ok3[i]);
    const o3 = rocPaired(f(y), f(x), f(xp), { higherA: false, higherB: true });
    add('two ROC curves, paired: HemoCue and pallor', 'G', { kind: 'roc2', paired: true, a: 'Hb_HemoCue', numericA: true, orderA: null, higherA: false, b: 'Pallor_MO1', numericB: false, orderB: ORD, higherB: true, ref: 'Hb_lab', refRule: ANAEMIA, numericR: true },
      [['auc_a', o3.A.auc], ['auc_b', o3.B.auc], ['diff', o3.diff], ['p_main', o3.p], ['lo', o3.ci[0]], ['hi', o3.ci[1]]]);
  }
  {
    // Hanley and McNeil (1982): CT ratings, lowest category first.
    const H = [['1 Definitely normal', 3, 33], ['2 Probably normal', 2, 6], ['3 Questionable', 2, 6], ['4 Probably abnormal', 11, 11], ['5 Definitely abnormal', 33, 2]];
    const g = expandGrouped(H.map(([, cases, controls]) => ({ cases, controls })));
    add('ROC from counts by category (Hanley and McNeil)', null, { kind: 'roc', grouped: H.map(([label, cases, controls]) => ({ label, cases, controls })), higher: true }, rocChecks(rocAnalysis(g.y, g.x, { higher: true })));
  }
  {
    // One marker in two independent groups: haemoglobin at registration for anaemia at six months, by residence.
    const RULE = { kind: 'levels', positive: ['Yes'] };
    const y = binary('A', 'Anaemia_6_months', RULE), x = markerOf('A', 'Hb_registration'), gc = col('A', 'Residence');
    const [g1, g2] = gc.levels;
    const part = (lev) => { const yy = [], xx = []; y.forEach((v, i) => { if (v !== null && x[i] !== null && !isMissing(gc.raw[i]) && gc.raw[i] === lev) { yy.push(v); xx.push(x[i]); } }); return rocAnalysis(yy, xx, { higher: false }); };
    const o = rocUnpaired(part(g1), part(g2));
    add('two ROC curves, unpaired: by residence', 'A', { kind: 'roc2', paired: false, a: 'Hb_registration', numericA: true, orderA: null, higherA: false, group: 'Residence', groups: [g1, g2], numericG: false, ref: 'Anaemia_6_months', refRule: RULE, numericR: false },
      [['auc_a', o.A.auc], ['auc_b', o.B.auc], ['diff', o.diff], ['p_main', o.p]]);
  }
}

/* -------------------------------------------------- vaccines, two tests --- */
{
  const veChecks = (ve, tol) => [['ve', ve.est], ['ve_lo', ve.ci[0], tol], ['ve_hi', ve.ci[1], tol]];
  // Fisher's exact limits from R's fisher.test are found by uniroot at its default tolerance.
  const fisherTol = (design, small) => ((design === 'case-control' || design === 'tnd') && small ? 2e-3 : 1e-9);
  for (const [design, t] of [['cohort', [[9, 342], [24, 45]]], ['cohort', [[3, 197], [20, 80]]], ['case-control', [[40, 210], [95, 155]]], ['case-control', [[4, 60], [12, 40]]], ['tnd', [[120, 480], [160, 440]]]]) {
    const o = vaccineEffectiveness({ table: t }, { design }), small = Math.min(...t.flat()) < 5;
    add(`VE ${design} ${t.flat().join('/')}`, null, { kind: 've', design, table: t }, veChecks(o.ve, fisherTol(design, small)));
  }
  { const o = vaccineEffectiveness({ a: 10, t1: 5000, c: 40, t0: 4000 }, { design: 'pt' }); add('VE person-time', null, { kind: 've', design: 'pt', a: 10, t1: 5000, c: 40, t0: 4000 }, veChecks(o.ve)); }
  { const o = vaccineEffectiveness({ e: 20, f: 8, g: 25, h: 47 }, { design: 'matched' }); add('VE matched pairs', null, { kind: 've', design: 'matched', e: 20, f: 8, g: 25, h: 47 }, veChecks(o.ve)); }
  for (const [x, n, cov] of [[18, 60, 0.85], [3, 25, 0.7]]) {
    const o = screeningMethod(x, n, cov);
    add(`VE screening method ${x}/${n} at ${cov}`, null, { kind: 've', design: 'screening', x, n, coverage: cov }, [['ve', o.est], ['ve_lo', o.ci[0]], ['ve_hi', o.ci[1]]]);
  }
  // From data, counted as the tool counts: vaccinated and unvaccinated values; other values left out.
  const groupsOf = (k, name, vacc, unvacc) => col(k, name).raw.map((raw) => (isMissing(raw) ? null : vacc.includes(raw) ? 1 : unvacc.includes(raw) ? 0 : null));
  const outcomeOf = (k, name, rule) => { const c = col(k, name); return c.raw.map((raw, i) => (isMissing(raw) ? null : classifyValue(raw, c.numbers?.[i] ?? null, rule))); };
  const YES = { kind: 'levels', positive: ['Yes'] };
  for (const [vacc, unvacc, design] of [[['1', '2'], ['0'], 'cohort'], [['2'], ['0'], 'cohort'], [['1', '2'], ['0'], 'case-control']]) {
    const g = groupsOf('M', 'MR_doses', vacc, unvacc), y = outcomeOf('M', 'Measles', YES), t = [[0, 0], [0, 0]];
    g.forEach((v, i) => { if (v !== null && y[i] !== null) t[v ? 0 : 1][y[i] ? 0 : 1]++; });
    const o = vaccineEffectiveness({ table: t }, { design });
    add(`VE from data, ${design}, doses ${vacc.join('+')} against ${unvacc.join('+')}`, 'M', { kind: 've', design, vacc: 'MR_doses', groups: { vacc, unvacc }, numericV: true, outcome: 'Measles', outcomeRule: YES, numericO: false, time: null },
      veChecks(o.ve, fisherTol(design, Math.min(...t.flat()) < 5)));
  }
  {
    const g = groupsOf('M', 'MR_doses', ['1', '2'], ['0']), y = outcomeOf('M', 'Measles', YES);
    let x = 0, n = 0, va = 0, ua = 0;
    g.forEach((v, i) => { if (v !== null) { if (v) va++; else ua++; } if (v !== null && y[i]) { n++; if (v) x++; } });
    const o = screeningMethod(x, n, va / (va + ua));
    add('VE from data, screening method, coverage from the data', 'M', { kind: 've', design: 'screening', vacc: 'MR_doses', groups: { vacc: ['1', '2'], unvacc: ['0'] }, numericV: true, outcome: 'Measles', outcomeRule: YES, numericO: false, time: null, coverage: va / (va + ua), coverageFrom: 'data' },
      [['ve', o.est], ['ve_lo', o.ci[0]], ['ve_hi', o.ci[1]]]);
  }
  {
    const g = groupsOf('T', 'HIV', ['Negative'], ['Positive']), y = outcomeOf('T', 'Unfavourable_outcome', { kind: 'levels', positive: ['1'] }), tm = col('T', 'Months').numbers;
    let a = 0, c = 0, t1 = 0, t0 = 0;
    g.forEach((v, i) => { if (v === null || y[i] === null || tm[i] === null || tm[i] < 0) return; if (v) { t1 += tm[i]; if (y[i]) a++; } else { t0 += tm[i]; if (y[i]) c++; } });
    const o = vaccineEffectiveness({ a, t1, c, t0 }, { design: 'pt' });
    add('VE from data, person-time', 'T', { kind: 've', design: 'pt', vacc: 'HIV', groups: { vacc: ['Negative'], unvacc: ['Positive'] }, numericV: false, outcome: 'Unfavourable_outcome', outcomeRule: { kind: 'levels', positive: ['1'] }, numericO: true, time: 'Months' }, veChecks(o.ve));
  }
  // Two tests on the same people.
  const t2Checks = (o) => [['se_a', o.seA.est], ['se_b', o.seB.est], ['sp_a', o.spA.est], ['sp_b', o.spB.est], ['se_diff', o.se.diff], ['se_lo', o.se.ci[0]], ['se_hi', o.se.ci[1]],
    ['sp_diff', o.sp.diff], ['sp_lo', o.sp.ci[0]], ['sp_hi', o.sp.ci[1]], ['se_p', o.se.p], ['sp_p', o.sp.p]];
  {
    const pos = [70, 12, 6, 12], neg = [4, 14, 6, 176];
    add('two tests on the same people, typed', null, { kind: 'tests2', pos, neg }, t2Checks(compareBinaryTests(pos, neg)));
    const ANAEMIA = { kind: 'cut', op: '<', value: 11, text: '11' }, PALLOR = { kind: 'levels', positive: ['Some pallor', 'Severe pallor'] };
    const d = outcomeOf('G', 'Hb_lab', ANAEMIA), ta = outcomeOf('G', 'Pallor_MO1', PALLOR), tb = outcomeOf('G', 'Hb_HemoCue', ANAEMIA);
    const p2 = [0, 0, 0, 0], n2 = [0, 0, 0, 0];
    d.forEach((dd, i) => { if (dd === null || ta[i] === null || tb[i] === null) return; (dd ? p2 : n2)[ta[i] && tb[i] ? 0 : ta[i] ? 1 : tb[i] ? 2 : 3]++; });
    add('two tests on the same people, from data', 'G', { kind: 'tests2', a: 'Pallor_MO1', aRule: PALLOR, numericA: false, b: 'Hb_HemoCue', bRule: ANAEMIA, numericB: true, ref: 'Hb_lab', refRule: ANAEMIA, numericR: true }, t2Checks(compareBinaryTests(p2, n2)));
  }
}

{
  // Costs and effects of a trial: a number, and a yes or no; more and fewer is better.
  const arm = (effect, level) => (g) => { const c = [], e = []; DS.C.columns[0].raw.forEach((_, i) => { const v = col('C', effect).raw[i]; if (col('C', 'Arm').raw[i] !== g || isMissing(v)) return; c.push(col('C', 'Cost_12_months').numbers[i]); e.push(level ? (v === level ? 1 : 0) : Number(v)); }); return { c, e }; };
  for (const [name, effect, level, fewer, wtp] of [['QALYs', 'QALYs_12_months', null, false, 212307], ['a yes or no', 'BP_controlled', 'Yes', false, 15000], ['fewer is better', 'BP_controlled', 'No', true, 6000], ['the groups turned round', 'QALYs_12_months', null, false, 50000]]) {
    const levels = name.startsWith('the groups') ? ['Usual care', 'Home visits'] : ['Home visits', 'Usual care'], read = arm(effect, level), r = trialCE(read(levels[0]), read(levels[1]), { fewer }), n = r.net(wtp);
    add(`cost-effectiveness: ${name}`, 'C', { kind: 'costeff', g: 'Arm', levels, cost: 'Cost_12_months', effect, level, fewer, wtp }, [['dc', r.dc], ['de', r.de], ['icer', r.icer], ['net', n.d], ['net_lo', n.lo], ['net_hi', n.hi], ['prob', n.p, 1e-8], ['lower', r.limits[0], 1e-6, 1e-3], ['upper', r.limits[1], 1e-6, 1e-3]]);
  }
}

/* ------------------------------------------- the same checks in R --- */
// Each Python check has an R twin; null where the R script reports the number differently.
const SAME_NAMES = new Set(['freqP', 'freqR', 'epi2x2', 'eptime', 'epmatch', 'mh', 'dsr', 'smr', 'diag', 'roc', 'roc2', 've', 'tests2', 'epicurve', 'attack', 'foodtable', 'incubation', 'stepped', 'costeff', 'herd', 'seir', 'growth', 'contacts', 'lists']);
function rExpr(spec, e) {
  if (e === 'rate.sum()') return 'sum(rate)';
  if (SAME_NAMES.has(spec.kind)) return e;
  const k = spec.kind;
  const direct = {
    'res.statistic': k === 'cor' ? 'res$estimate' : 'res$statistic', 'welch["p_unc"].iloc[0]': 'welch$p.value',
    'aov_rm["p_unc"].iloc[0]': 'summary(fit)[["Error: id:time"]][[1]][["Pr(>F)"]][1]', 'aov_rm["p_GG_corr"].iloc[0]': 'rm$anova_table[["Pr(>F)"]][1]',
    'exact.pvalue': 'exact$p.value', 'asym.pvalue': 'res$p.value', 'ci[0]': 'ci[["lower"]]', 'ci[1]': 'ci[["upper"]]',
    'm.rsquared': 'summary(m)$r.squared', 'm.params.iloc[1]': 'coef(m)[2]', 'm.bse.iloc[2]': 'coef(summary(m))[3, 2]', 'm.llr': 'm$null.deviance - m$deviance',
    'lr.p_value': 'lr$pvalue', 'cph.params_["Age"]': 'coef(cox)[2]', 'cph.params_["HIV_Positive"]': 'coef(cox)[1]',
    kappa: 'kappa', bias: 'bias', 'loa[0]': 'loa[1]', 'loa[1]': 'loa[2]', 'slope.pvalues[1]': 'summary(lm(diff ~ avg))$coefficients[2, 4]', alpha: 'res$total$raw_alpha',
    'x.mean()': 'mean(x)', q1: `unname(quantile(x, 0.25, type = ${spec.qtype || 6}))`, q3: `unname(quantile(x, 0.75, type = ${spec.qtype || 6}))`, 'sw.pvalue': 'shapiro.test(x)$p.value', 'len(d)': 'nrow(d)',
    re: 'c(res$b)', tau2: 'res$tau2', 'ci_re[0]': 'res$ci.lb', 'ci_re[1]': 'res$ci.ub', Q: 'res$QE', 'pred_int[1]': 'pred_int[2]',
    mh: 'c(res$b)', 'ci_mh[0]': 'res$ci.lb', 'ci_mh[1]': 'res$ci.ub', q_between: 'between$QE',
    fe: spec.model === 'fixed' ? 'c(res$b)' : null, 'ci_fe[0]': spec.model === 'fixed' ? 'res$ci.lb' : null,
  };
  if (e === 'res.pvalue') return k === 'aov' ? 'summary(fit)[[1]][["Pr(>F)"]][1]' : k === 't2s' || k === 'cq' ? 'res[["p"]]' : 'res$p.value';
  if (e === 'res.kappa') return spec.weights === 'none' ? 'res$kappa' : 'res$weighted.kappa';
  if (e === 'res.std_kappa') return null;
  if (e === 'row["ICC"].iloc[0]') return `res$results$ICC[res$results$type == "${spec.form}"]`;
  const m = /^adjusted\[(\d+)\]$/.exec(e);
  if (m) return `adjusted[${Number(m[1]) + 1}]`;
  return e in direct ? direct[e] : undefined;
}
// metafor's iterative estimators and coxph stop at their own tolerances.
// metafor's PM and REML iterations, survival's Cox fit, and fisher.test's exact odds-ratio limits (found by
// uniroot at its default tolerance, about 1e-4) are held to looser tolerances in R.
const fisherLimits = (spec, e) => spec.kind === 'epi2x2' && spec.design === 'case-control' && (e === 'lo' || e === 'hi');
const rTol = (spec, e, rel) => (spec.kind === 'meta' && spec.method !== 'DL' && spec.model !== 'fixed' ? Math.max(rel, 5e-4)
  : spec.kind === 'surv' ? Math.max(rel, 1e-6) : fisherLimits(spec, e) ? Math.max(rel, 2e-3) : rel);

/* Outbreak: the wedding-lunch example (Phase 2f). */
{
  const ill = col('O', 'Ill').raw.map((v) => (isMissing(v) ? null : v === 'Yes'));
  const dc = col('O', 'Onset_date'), tc = col('O', 'Onset_time');
  const events = [];
  ill.forEach((y, i) => { if (y) { const p = parseDateTime(dc.raw[i], isMissing(tc.raw[i]) ? '' : tc.raw[i]); if (p) events.push(p); } });
  const meal = Date.UTC(2026, 2, 14, 13, 0);
  const base = { date: 'Onset_date', time: 'Onset_time', fmt: '%d/%m/%Y', case: 'Ill', caseRule: { kind: 'levels', positive: ['Yes'] } };
  const label = (t) => new Date(t).toISOString().slice(0, 16).replace('T', ' ');
  for (const [unit, width, include] of [['hour', 3, meal], ['hour', 6, null], ['day', 1, meal]]) {
    const cv = epiCurve(events, { unit, width, include: include ? [include] : [] });
    add(`epidemic curve, ${width}-${unit}`, 'O', { kind: 'epicurve', ...base, unit, width, include },
      [['n_cases', cv.n], ['peak_n', cv.peak[0].count], ['n_bins', cv.bins.length], ...cv.bins.filter((b) => b.count).map((b) => [`counts["${label(b.start)}"]`, b.count])]);
  }
  const inc = incubation(events.filter((e) => e.timed).map((e) => ({ exposure: meal, onset: e.t })));
  add('incubation period', 'O', { kind: 'incubation', ...base, exposure: meal },
    [['n_inc', inc.n], ['med', inc.median], ['q1', inc.q1], ['q3', inc.q3], ['h_min', inc.min], ['h_max', inc.max], ['gm', inc.geoMean], ['disp', inc.dispersion]]);
  for (const group of ['Age_group', null]) {
    const g = group ? col('O', group).raw : null, tally = new Map();
    ill.forEach((y, i) => { if (y == null) return; const k = g ? g[i] : 'Everyone'; const t = tally.get(k) ?? { cases: 0, population: 0 }; t.population += 1; if (y) t.cases += 1; tally.set(k, t); });
    const res = attackRates([...tally].map(([label, t]) => ({ label, ...t })));
    add(`attack rates${group ? ` by ${group}` : ''}`, 'O', { kind: 'attack', case: 'Ill', caseRule: base.caseRule, group },
      [['ar', res.total.ar], ['ar_lo', res.total.ci[0]], ['ar_hi', res.total.ci[1]], ...res.rows.map((r) => [`ar_by["${r.label}"]`, r.ar])]);
  }
  {
    const typed = [{ label: 'Badapada', cases: 12, population: 410 }, { label: 'Kusumdihi', cases: 3, population: 260 }, { label: 'Sargipali', cases: 0, population: 95 }];
    const res = attackRates(typed);
    add('attack rates, typed', null, { kind: 'attack', typed }, [['ar', res.total.ar], ['ar_lo', res.total.ci[0]], ['ar_hi', res.total.ci[1]], ...res.rows.map((r) => [`ar_by["${r.label}"]`, r.ar])]);
  }
  const items = ['Rice', 'Dal', 'Mutton_curry', 'Mixed_veg', 'Kheer', 'Curd_raita', 'Water'];
  const counts = foodCounts(ill, items.map((name) => ({ name, ate: col('O', name).raw.map(readYesNo) })));
  const ft = foodTable(counts);
  add('food-specific attack rates', 'O', { kind: 'foodtable', case: 'Ill', caseRule: base.caseRule, items, design: 'cohort' },
    ft.rows.flatMap((r) => [[`ratio["${r.name}"]`, r.ratio], [`ratio_lo["${r.name}"]`, r.ci[0]], [`ratio_hi["${r.name}"]`, r.ci[1]], [`p_value["${r.name}"]`, r.test.p]]));
  for (const design of ['cohort', 'case-control']) {
    const typed = [{ name: 'Chicken biryani', a: 30, b: 20, c: 10, d: 40 }, { name: 'Raita', a: 4, b: 10, c: 36, d: 50 }, { name: 'Ice cream', a: 22, b: 25, c: 18, d: 35 }];
    const t2 = foodTable(typed, { design });
    // R's fisher.test finds large exact odds-ratio limits at uniroot's default tolerance.
    const tol = (r) => (design === 'case-control' && Math.min(r.a, r.b, r.c, r.d) < 5 ? 2e-3 : 1e-9);
    add(`food-specific table, typed, ${design}`, null, { kind: 'foodtable', typed, design },
      t2.rows.flatMap((r) => [[`ratio["${r.name}"]`, r.ratio], [`ratio_lo["${r.name}"]`, r.ci[0], tol(r)], [`ratio_hi["${r.name}"]`, r.ci[1], tol(r)], [`p_value["${r.name}"]`, r.test.p]]));
  }
}

/* Stepped-wedge trials (Phase 3g-3): power from the design matrix. */
{
  const base = { steps: 3, before: 1, per: 1, gap: 0, cac: 0.8, iac: 0, same: false, fade: false, alpha: 0.05, power: 0.8, test: 't' };
  for (const [name, x] of [
    ['proportions, t', { find: 'clusters', outcome: { kind: 'prop', p0: 0.4, p1: 0.5, icc: 0.05 }, m: 60 }],
    ['means, the same people, a period left out, GEE', { find: 'people', outcome: { kind: 'mean', diff: -5, sd: 18, icc: 0.04 }, steps: 4, gap: 1, clusters: 18, same: true, iac: 0.6, test: 'gee' }],
    ['rates, fading correlation, normal', { find: 'power', outcome: { kind: 'rate', r0: 0.02, r1: 0.012, k: 0.25 }, steps: 5, before: 2, per: 2, clusters: 13, m: 1500, cac: 0.9, fade: true, test: 'z' }],
  ]) {
    const q = { ...base, ...x }, r = planStepped(q);
    add(`stepped wedge: ${name}`, null, { kind: 'stepped', outcome: q.outcome, rows: r.shape.rows, sizes: r.sizes, m: r.m, cac: q.cac, iac: q.same ? q.iac : 0, fade: q.fade, alpha: q.alpha, test: q.test }, [['se', r.se], ['power', r.power], ...(r.df === null ? [] : [['df', r.df]])]);
  }
}

/* The spread of an infection (Phase 6b). */
{
  for (const [r0, prior, ve, coverage] of [[12, 0, 0.95, 0.9], [18, 0.1, 0.97, 0.99], [1.28, 0.3, 0.5, 0.4]]) {
    const R = r0 * (1 - shareImmune({ prior, coverage, ve }));
    add(`herd immunity at an R0 of ${r0}`, null, { kind: 'herd', r0, prior, ve, coverage }, [['threshold', herdThreshold(r0)], ['R', R], ['needed', coverageNeeded({ r0, prior, ve })], ['size', finalSize(R), 1e-8], ['takes_off', 1 - chanceOfNone(R)]]);
  }
  for (const c of [{ n: 20000, r0: 2.4, latent: 3, infectious: 5, immune: 0.1, seeds: 2 }, { n: 20000, r0: 2.4, latent: 3, infectious: 5, immune: 0, seeds: 2, measure: { from: 25, to: 60, cut: 0.4 } }, { n: 500, r0: 4, latent: 0, infectious: 6, immune: 0.3, seeds: 1, measure: { from: 7, cut: 0.5 } }]) {
    const r = epidemic(c);
    add(`epidemic model, ${c.latent ? 'SEIR' : 'SIR'}${c.measure ? ' with a measure' : ''}`, null, { kind: 'seir', ...c, days: r.days }, [['infected', r.infected, 2e-5], ['peak', r.peak.n, 2e-5], ['peak_day', r.peak.day], ['ill', r.peakIll.n, 2e-5]]);
  }
  for (const [counts, step] of [[[2, 3, 5, 8, 12, 20, 31], 1], [[40, 33, 18, 31, 12, 11, 14], 7], [[1, 0, 9, 2, 14, 6, 40], 1]]) {
    const g = growthRate(counts, { step });
    add(`growth of ${counts.join(' ')}`, null, { kind: 'growth', counts, step, latent: 2, infectious: 3 }, [['r', g.r, 1e-5], ['lo', g.ci[0], 3e-5], ['hi', g.ci[1], 3e-5], ['double', doublingTime(g.r), 1e-6], ['R', numberFromGrowth(g.r, 2, 3), 1e-6]]);
  }
  for (const [a, b, both] of [[9, 21, 6], [120, 95, 60], [40, 40, 40]]) {
    const r = twoLists({ a, b, both });
    add(`two lists of ${a} and ${b}`, null, { kind: 'lists', a, b, both }, [['total', r.total], ['se', r.se], ['missed', r.missed], ['k', r.missed > 0 ? r.missed / (r.ci[0] - r.known) : 1]]);
  }
  for (const groups of [[{ name: 'Spouses', cases: 8, contacts: 56 }, { name: 'Other close family', cases: 7, contacts: 547 }, { name: 'Other contacts', cases: 18, contacts: 1996 }], [{ name: 'Not vaccinated', cases: 21, contacts: 60 }, { name: 'Vaccinated', cases: 3, contacts: 75 }], [{ name: 'Household', cases: 5, contacts: 41 }]]) {
    const r = contactRates(groups);
    add(`secondary attack rates, ${groups.length} groups`, null, { kind: 'contacts', groups }, [['rate.sum()', r.reduce((t, g) => t + g.rate, 0)], ...r.slice(1).flatMap((g) => [[`ratio["${g.name}"]`, g.ratio.est], [`ratio_lo["${g.name}"]`, g.ratio.ci[0], 1e-8], [`ratio_hi["${g.name}"]`, g.ratio.ci[1], 1e-8]])]);
  }
}

/* -------------------------------------------------------------- run --- */
const root = mkdtempSync(join(tmpdir(), 'codegen-'));
const manifest = cases.map((c, i) => {
  const dir = join(root, `case${String(i).padStart(2, '0')}`);
  mkdirSync(dir);
  const sc = scriptFor(c.spec, 'py');
  if (!sc) throw new Error(`no generator for ${c.spec.kind}`);
  writeFileSync(join(dir, 'script.py'), sc.text);
  if (c.data) writeFileSync(join(dir, dataFile()), datasetCsv(DS[c.data]));
  const rs = scriptFor(c.spec, 'r');
  if (!rs?.text) throw new Error(`no R script for ${c.name}`);
  writeFileSync(join(dir, 'script.R'), rs.text);
  c.rchecks = c.checks.map(([e, want, rel = 1e-9, abs = 1e-12]) => {
    const r = rExpr(c.spec, e);
    if (r === undefined) throw new Error(`no R twin for ${c.name}: ${e}`);
    return r === null ? null : [r, want, rTol(c.spec, e, rel), abs];
  }).filter(Boolean);
  writeFileSync(join(dir, 'check.R'), [
    'zz <- file(tempfile(), "w"); sink(zz); sink(zz, type = "message")',
    '.err <- tryCatch({ source("script.R", local = globalenv()); NULL }, error = function(e) e)',
    'sink(type = "message"); sink(); close(zz)',
    'if (!is.null(.err)) cat("ERROR:", conditionMessage(.err), "\n") else {',
    ...c.rchecks.map(([r]) => `  cat("VAL", tryCatch(sprintf("%.17g", as.numeric(${r})[1]), error = function(e) "NA"), "\n")`),
    '}', ''].join('\n'));
  return { name: c.name, dir, exprs: c.checks.map((k) => k[0]) };
});
writeFileSync(join(root, 'manifest.json'), JSON.stringify(manifest));
const out = spawnSync('python3', ['-I', join(here, 'check.py'), join(root, 'manifest.json')], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
if (out.status !== 0) { console.error(out.stderr); process.exit(1); }
const got = JSON.parse(out.stdout.trim().split('\n').pop());
let bad = 0, n = 0, nr = 0;
// Infinite results (a likelihood ratio when no one without the condition tests positive) come back as
// "inf" from Python and "Inf" from R.
const inf = (v) => (v === 'inf' || v === 'Inf' ? Infinity : v === '-inf' || v === '-Inf' ? -Infinity : v);
const close = (v, want, rel, abs) => {
  const x = inf(v);
  if (!Number.isFinite(want)) return x === want;
  return typeof x === 'number' && Number.isFinite(x) && Math.abs(x - want) <= abs + rel * Math.abs(want);
};
cases.forEach((c, i) => {
  const r = got[i];
  if (r.error) { bad++; console.log(`FAIL python ${c.name}: ${r.error.split('\n').slice(-3).join(' | ')}`); return; }
  c.checks.forEach(([expr, want, rel = 1e-9, abs = 1e-12], j) => {
    n++;
    if (!close(r.values[j], want, rel, abs)) { bad++; console.log(`FAIL python ${c.name}: ${expr} = ${r.values[j]}, app ${want}`); }
  });
  if (!c.checks.length) n++;
});
// R: run each script where R is installed; skip with a note otherwise.
const hasR = spawnSync('Rscript', ['--version'], { encoding: 'utf8' }).status === 0;
if (hasR) {
  cases.forEach((c, i) => {
    const dir = manifest[i].dir;
    const o = spawnSync('Rscript', ['--vanilla', 'check.R'], { cwd: dir, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
    const lines = (o.stdout || '').split('\n');
    const err = lines.find((l) => l.startsWith('ERROR:'));
    if (o.status !== 0 || err) { bad++; console.log(`FAIL R ${c.name}: ${err || (o.stderr || '').split('\n').slice(-4).join(' | ')}`); return; }
    const vals = lines.filter((l) => l.startsWith('VAL ')).map((l) => { const t = l.slice(4).trim(); return /^-?Inf$/.test(t) ? inf(t) : Number(t); });
    c.rchecks.forEach(([expr, want, rel, abs], j) => {
      nr++;
      if (!close(vals[j], want, rel, abs)) { bad++; console.log(`FAIL R ${c.name}: ${expr} = ${vals[j]}, app ${want}`); }
    });
    if (!c.rchecks.length) nr++;
  });
}
console.log(`\n${cases.length} Python scripts, ${n} checks; ${hasR ? `${cases.length} R scripts, ${nr} checks` : 'R not installed: R scripts produced but not run'}; ${bad} failed`);
process.exit(bad ? 1 : 0);
