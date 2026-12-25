/* Smoke test for a built app, in the Chromium that Playwright ships.
 *
 *   node tests/e2e/smoke.mjs [app-path] [--shots <dir>]
 *
 * Serves the site folder over http://localhost (service workers need a secure origin), then checks,
 * at phone (360 px) and desktop (1280 px) widths: the app renders with no console errors, the page
 * never scrolls sideways, the fonts load, a worked example gives the published answer, formulas
 * render as MathML, settings persist, the app reopens offline from its saved copy, and it starts on
 * an older iPhone (older-browser.mjs). */
import { createServer } from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { olderBrowser } from './older-browser.mjs';
import { allTools } from './all-tools.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const args = process.argv.slice(2);
const APP = args.find((a) => !a.startsWith('--')) || 'research-app';
const shotsAt = args.indexOf('--shots');
const SHOTS = shotsAt >= 0 ? resolve(args[shotsAt + 1]) : null;
// Apps other than #RESEARCH-APP have their own checks, in tests/e2e/<app>.mjs, which exit when done.
if (APP !== 'research-app') await import(`./${APP}.mjs`);

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
function serve() {
  const server = createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (path.endsWith('/')) path += 'index.html';
      const file = join(SITE, path);
      if (!file.startsWith(SITE)) throw new Error('outside');
      if ((await stat(file)).isDirectory()) { res.writeHead(301, { Location: path + '/' }); res.end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(await readFile(file));
    } catch { res.writeHead(404); res.end('not found'); }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

const results = [];
function check(name, pass, detail = '') {
  results.push({ name, pass: !!pass, detail });
  console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`);
}

const { chromium } = createRequire(import.meta.url)('playwright');
const server = await serve();
const base = `http://localhost:${server.address().port}/${APP}/`;
if (SHOTS) await mkdir(SHOTS, { recursive: true });
const browser = await chromium.launch();

async function shot(page, name) { if (SHOTS) await page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage: true }); }
const text = (page, sel) => page.locator(sel).first().innerText();
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

try {
  for (const [label, width, height] of [['phone', 360, 780], ['desktop', 1280, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' });
    const page = await context.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto(base);
    await page.waitForSelector('h1');
    check(`${label}: home renders`, (await text(page, 'h1')).includes('published paper'));
    check(`${label}: no sideways scroll on home`, await noSideScroll(page));
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready;
      return ['16px "IBM Plex Sans"', '16px "IBM Plex Mono"', '500 32px "Fraunces"', 'italic 500 32px "Fraunces"'].every((f) => document.fonts.check(f));
    });
    check(`${label}: embedded fonts load`, fonts);
    await shot(page, `${label}-home`);

    await page.goto(`${base}#/tool/p-values`);
    await page.waitForSelector('.result .big');
    const big = await text(page, '.result .big');
    check(`${label}: t = 2.10, 18 df gives p = 0.050`, big === 'p = 0.050', big);
    const exact = await text(page, '.result .sub');
    check(`${label}: exact p shown`, /0\.05009/.test(exact), exact);
    check(`${label}: formulas render as MathML`, (await page.locator('math').count()) > 0);
    check(`${label}: no sideways scroll on tool`, await noSideScroll(page));
    await shot(page, `${label}-tool`);

    await page.getByRole('button', { name: 'Critical value', exact: true }).click();
    const crit = await text(page, '.result .big');
    check(`${label}: critical t (18 df, alpha 0.05) is 2.101`, crit.replace('−', '-') === '±2.101', crit);

    await page.getByRole('button', { name: 'Exact counts', exact: true }).click();
    const exactCount = await text(page, '.result .big');
    check(`${label}: binomial P(X >= 4 | n 50, p 0.03) is 0.06276`, exactCount === '0.06276', exactCount);

    await page.goto(`${base}#/learn/p-values`);
    await page.waitForSelector('h1');
    check(`${label}: lesson renders`, (await page.locator('main .prose, main article').count()) > 0);
    check(`${label}: no sideways scroll on lesson`, await noSideScroll(page));

    await page.goto(`${base}#/practice/p-values`);
    await page.waitForSelector('.q .stem');
    await page.getByRole('button', { name: 'Show the answer' }).click();
    check(`${label}: practice shows a worked answer`, (await page.locator('.feedback').count()) === 1);
    check(`${label}: no sideways scroll on practice`, await noSideScroll(page));
    for (const r of ['#/learn', '#/practice', '#/about']) {
      await page.goto(`${base}${r}`);
      await page.waitForSelector('h1');
      check(`${label}: no sideways scroll on ${r}`, await noSideScroll(page));
    }
    await page.goto(`${base}#/practice/p-values`);
    await page.waitForSelector('.q .stem');
    await shot(page, `${label}-practice`);

    // Phase 1: describe the example data, then choose and run a test on it.
    await page.goto(`${base}#/tool/describe`);
    await page.getByRole('button', { name: 'Load example data' }).click();
    await page.waitForSelector('text=Numeric variables');
    check(`${label}: describe summarises the example data`, (await page.locator('.restable table').count()) >= 2);
    check(`${label}: no sideways scroll on describe`, await noSideScroll(page));
    await shot(page, `${label}-describe`);
    await page.goto(`${base}#/tool/tests`);
    await page.waitForSelector('h1');
    for (const name of ['Compare groups or measurements', 'Numeric (a measurement or score)', 'Two', 'Independent groups', 'Yes']) {
      await page.getByRole('button', { name, exact: true }).click();
    }
    await page.getByRole('button', { name: 'Run this test' }).click();
    await page.getByLabel('Outcome (numeric)').selectOption('Hb_registration');
    await page.getByLabel('Groups', { exact: true }).selectOption('Residence');
    const tline = await text(page, '.verdict-line');
    check(`${label}: chooser leads to Welch's t on the example data`, tline.startsWith('t = \u22123.74, df = 56.9'), tline);
    check(`${label}: no sideways scroll on a test result`, await noSideScroll(page));
    // Phase 1f: code export.
    await page.getByRole('button', { name: 'R and Python code for this analysis' }).click();
    const rCode = await page.locator('pre.code').textContent();
    check(`${label}: R code for Welch's t`, rCode.includes('t.test(a, b, var.equal = FALSE)') && rCode.includes('read.csv("research-app-data.csv"'), rCode.slice(0, 80));
    await page.getByRole('button', { name: 'Python', exact: true }).click();
    const pyCode = await page.locator('pre.code').textContent();
    check(`${label}: Python code for Welch's t`, pyCode.includes('stats.ttest_ind(a, b, equal_var=False)'), pyCode.slice(0, 80));
    check(`${label}: no sideways scroll with code open`, await noSideScroll(page));
    await shot(page, `${label}-ttest`);
    await page.getByLabel('Choose a test').selectOption('chi');
    await page.getByRole('button', { name: 'Summary figures' }).click();
    const chiTitle = await text(page, '#res-h');
    check(`${label}: chi-square from typed counts`, chiTitle.startsWith('Chi-square test'), chiTitle);

    // Phase 1b: sample size. 30% prevalence, +/- 5 points, 95%: 323 before the 10% non-response allowance.
    await page.goto(`${base}#/tool/sample-size`);
    await page.waitForSelector('.result .big');
    const ss = await text(page, '.report .say');
    check(`${label}: prevalence sample size is 323 (Lwanga and Lemeshow)`, ss.includes('a sample of 323'), ss.slice(0, 80));
    await page.getByLabel('What will the study do?').selectOption('two-props');
    const ss2 = await text(page, '.report .say');
    check(`${label}: Fleiss with correction gives 151 per group for 35% vs 20%`, ss2.includes('151 in group 1 and 151 in group 2'), ss2.slice(0, 120));
    check(`${label}: no sideways scroll on sample size`, await noSideScroll(page));
    await shot(page, `${label}-samplesize`);

    // Phase 1c: regression and survival on the example data.
    await page.goto(`${base}#/tool/regression`);
    await page.getByLabel('Outcome', { exact: true }).selectOption('Hb_registration');
    await page.getByLabel('Residence', { exact: true }).check();
    const lin = await text(page, '.verdict-line');
    check(`${label}: linear regression runs`, /^R² = 0\.\d{3}, F\(1, 118\)/.test(lin), lin);
    await page.locator('.report').first().getByRole('button', { name: 'Add to my results' }).click();
    await page.goto(`${base}#/tool/survival`);
    await page.getByRole('button', { name: 'Replace or view' }).click();
    await page.getByRole('button', { name: 'Load example TB cohort' }).click();
    await page.getByLabel('Follow-up time').selectOption('Months');
    await page.getByLabel('Event', { exact: true }).selectOption('Unfavourable_outcome');
    await page.getByLabel('Compare groups (optional)').selectOption('HIV');
    const km = await text(page, '.verdict-line');
    check(`${label}: log-rank test on the TB example`, km.startsWith('Log-rank χ² = 5.93'), km);
    check(`${label}: no sideways scroll on survival`, await noSideScroll(page));
    await shot(page, `${label}-survival`);

    // Phase 1d: agreement and meta-analysis.
    await page.goto(`${base}#/tool/agreement`);
    await page.getByRole('button', { name: 'Replace or view' }).click();
    await page.getByRole('button', { name: 'Load example screening-camp data' }).click();
    await page.getByLabel('First rater').selectOption('Pallor_MO1');
    await page.getByLabel('Second rater').selectOption('Pallor_MO2');
    check(`${label}: Cohen's kappa on the pallor example`, (await text(page, '#kr-h')) === "Cohen's kappa = 0.54", await text(page, '#kr-h'));
    await page.getByRole('button', { name: 'Quadratic', exact: true }).click();
    check(`${label}: quadratic-weighted kappa`, (await text(page, '#kr-h')) === 'Quadratic-weighted kappa = 0.63', await text(page, '#kr-h'));
    await page.getByRole('button', { name: 'Three or more raters' }).click();
    for (const r of ['Pallor MO1', 'Pallor MO2', 'Pallor MO3']) await page.getByLabel(r, { exact: true }).check();
    const fk = await text(page, '#fr-h');
    check(`${label}: Fleiss' kappa with bootstrap CI`, fk === "Fleiss' kappa = 0.49" && /bootstrap CI 0\.\d\d to 0\.\d\d/.test(await text(page, '.verdict-line')), fk);
    await page.getByRole('button', { name: 'ICC', exact: true }).click();
    for (const r of ['MUAC AWW1', 'MUAC AWW2', 'MUAC AWW3']) await page.getByLabel(r, { exact: true }).check();
    check(`${label}: ICC(A,1) for MUAC`, (await text(page, '#icr-h')) === 'ICC(A,1) = 0.88', await text(page, '#icr-h'));
    await page.getByRole('button', { name: 'Bland-Altman', exact: true }).click();
    await page.getByLabel('New method (A)').selectOption('Hb_HemoCue');
    await page.getByLabel('Reference method (B)').selectOption('Hb_lab');
    check(`${label}: Bland-Altman bias for HemoCue`, (await text(page, '#bar-h')) === 'Bias 0.30', await text(page, '#bar-h'));
    check(`${label}: Bland-Altman plot draws`, (await page.locator('svg.plot circle.pt').count()) === 100);
    await page.getByRole('button', { name: "Cronbach's alpha", exact: true }).click();
    for (let j = 1; j <= 6; j++) await page.getByLabel(`Item${j}`, { exact: true }).check();
    check(`${label}: Cronbach's alpha with weak item flagged`, (await text(page, '#car-h')) === "Cronbach's alpha = 0.78" && (await page.locator('.checks li.no').count()) >= 1, await text(page, '#car-h'));
    check(`${label}: no sideways scroll on agreement`, await noSideScroll(page));
    await shot(page, `${label}-agreement`);

    await page.goto(`${base}#/tool/meta-analysis`);
    const ma = await text(page, '#ma-h');
    check(`${label}: random-effects OR on the example studies`, ma === 'Pooled odds ratio 0.63' && (await text(page, '.verdict-line')).startsWith('95% CI 0.47 to 0.84; p = 0.008'), `${ma} | ${await text(page, '.verdict-line')}`);
    check(`${label}: forest plot draws seven studies`, (await page.locator('svg.forest rect.bar').count()) === 7);
    await page.getByRole('button', { name: 'Add subgroups' }).click();
    check(`${label}: subgroup test appears`, (await page.locator('caption', { hasText: 'test for subgroup differences' }).count()) === 1);
    await page.getByRole('button', { name: 'Mantel-Haenszel', exact: true }).click();
    check(`${label}: Mantel-Haenszel pooling of the example studies`, (await text(page, '#ma-h')) === 'Pooled odds ratio 0.62' && (await text(page, '.verdict-line')) === '95% CI 0.49 to 0.79; p < 0.001; Mantel-Haenszel, fixed effect', `${await text(page, '#ma-h')} | ${await text(page, '.verdict-line')}`);
    await page.getByRole('button', { name: 'Peto (odds ratio)', exact: true }).click();
    check(`${label}: Peto pooling`, (await text(page, '#ma-h')) === 'Pooled odds ratio 0.63' && (await text(page, '.verdict-line')).endsWith('Peto, fixed effect'), await text(page, '.verdict-line'));
    await page.getByRole('button', { name: 'Inverse variance', exact: true }).click();
    await page.getByRole('button', { name: 'One proportion per study' }).click();
    check(`${label}: pooled proportion on the logit scale`, (await text(page, '#ma-h')) === 'Pooled proportion 43.2%', await text(page, '#ma-h'));
    check(`${label}: no sideways scroll on meta-analysis`, await noSideScroll(page));
    await page.getByRole('button', { name: 'R and Python code for this analysis' }).click();
    check(`${label}: meta-analysis R code uses metafor`, (await page.locator('pre.code').textContent()).includes('library(metafor)'));
    await shot(page, `${label}-meta`);
    await page.locator('.restable').first().getByRole('button', { name: 'Add to my results' }).click();

    // Phase 1e: Table 1 and My results.
    await page.goto(`${base}#/tool/results-text`);
    await page.getByRole('button', { name: 'Replace or view' }).click();
    await page.getByRole('button', { name: 'Load example data', exact: true }).click();
    await page.getByLabel('Columns by group (optional)').selectOption('Residence');
    for (const v of ['Age', 'Hb registration', 'Trimester', 'Anaemia registration']) await page.getByLabel(v, { exact: true }).check();
    const head = await page.locator('.restable thead').first().textContent();
    check(`${label}: Table 1 by residence`, /Rural \(n = \d+\)/.test(head) && /Urban \(n = \d+\)/.test(head), head.replace(/\s+/g, ' '));
    check(`${label}: Table 1 paragraph`, (await text(page, '.report .say')).startsWith('The analysis included 120 participants'), (await text(page, '.report .say')).slice(0, 60));
    check(`${label}: trimester summarised as categories`, (await page.locator('.restable tbody th', { hasText: 'Trimester' }).count()) === 1);
    check(`${label}: no sideways scroll on Table 1`, await noSideScroll(page));
    await shot(page, `${label}-table1`);
    await page.getByRole('button', { name: /^My results \(2\)$/ }).click();
    check(`${label}: My results gathers a sentence and a table`, (await page.locator('.nbitem').count()) === 2 && (await page.locator('.nbitem textarea').count()) === 1);
    check(`${label}: no sideways scroll on My results`, await noSideScroll(page));

    // Phase 2a: frequency, association and impact (the antenatal example is still loaded).
    await page.goto(`${base}#/tool/measures`);
    await page.getByRole('button', { name: 'A table of counts' }).click();
    check(`${label}: cohort 2 x 2 gives RR 2.00 (Wald)`, (await text(page, '#ttr-h')) === 'Risk ratio = 2.00' && (await text(page, '.verdict-line')).startsWith('95% CI 1.26 to 3.17 (Wald); χ² with Yates\' correction, p = 0.003'), `${await text(page, '#ttr-h')} | ${await text(page, '.verdict-line')}`);
    check(`${label}: NNH from an exact risk difference of 0.2 is 5`, (await page.locator('.restable', { hasText: 'Measures of impact' }).textContent()).includes('5.0, round up to 5'));
    check(`${label}: no sideways scroll on the 2 x 2 result`, await noSideScroll(page));
    await shot(page, `${label}-measures-cohort`);
    await page.getByRole('button', { name: 'Case-control', exact: true }).click();
    check(`${label}: case-control gives the OR only`, (await text(page, '#ttr-h')) === 'Odds ratio = 3.27' && (await page.locator('.restable', { hasText: 'Risk ratio' }).count()) === 0, await text(page, '#ttr-h'));
    await page.getByRole('button', { name: 'Cohort or trial', exact: true }).click();
    await page.getByRole('button', { name: 'Columns from your data' }).click();
    await page.getByLabel('Exposure column').selectOption('IFA_adherence');
    await page.getByLabel('Outcome column').selectOption('Anaemia_6_months');
    check(`${label}: RR from the example data`, (await text(page, '#ttr-h')) === 'Risk ratio = 1.64' && (await text(page, '.verdict-line')).startsWith('95% CI 1.20 to 2.26 (Wald)'), `${await text(page, '#ttr-h')} | ${await text(page, '.verdict-line')}`);
    await page.getByRole('button', { name: 'R and Python code for this analysis' }).click();
    check(`${label}: 2 x 2 R code has Koopman's interval`, (await page.locator('pre.code').textContent()).includes('koopman <- function(l)'));
    await page.getByRole('button', { name: 'Person-time', exact: true }).click();
    await page.getByRole('button', { name: 'Events and person-time' }).click();
    check(`${label}: rate ratio, exact CI`, (await text(page, '#ptr-h')) === 'Rate ratio = 1.86' && (await text(page, '.verdict-line')).startsWith('95% CI 1.01 to 3.61 (exact'), `${await text(page, '#ptr-h')} | ${await text(page, '.verdict-line')}`);
    check(`${label}: no sideways scroll on person-time`, await noSideScroll(page));
    await page.getByRole('button', { name: 'Matched pairs', exact: true }).click();
    check(`${label}: matched odds ratio from discordant pairs`, (await text(page, '#mpr-h')) === 'Matched odds ratio = 3.00' && (await text(page, '.verdict-line')).startsWith('95% CI 1.43 to 6.88'), await text(page, '.verdict-line'));
    await page.getByRole('button', { name: 'Population impact', exact: true }).click();
    check(`${label}: Levin's PAF for RR 2 with 30% exposed`, (await text(page, '#imr-h')) === 'Population attributable fraction = 23.1%', await text(page, '#imr-h'));
    check(`${label}: no sideways scroll on population impact`, await noSideScroll(page));
    await page.getByRole('button', { name: 'Proportion or rate', exact: true }).click();
    await page.getByRole('button', { name: 'Type the numbers' }).click();
    check(`${label}: prevalence with the Wilson CI`, (await text(page, '#fqr-h')) === 'Prevalence = 14.2%' && (await text(page, '.verdict-line')) === '95% CI 9.0% to 21.5% (Wilson)', `${await text(page, '#fqr-h')} | ${await text(page, '.verdict-line')}`);
    await shot(page, `${label}-measures-frequency`);

    // Phase 2b: confounding and standardisation (the antenatal example is still loaded).
    const tablesFit = () => page.evaluate(() => [...document.querySelectorAll('.result-panel .tablewrap')].every((w) => w.scrollWidth <= w.clientWidth + 1));
    await page.goto(`${base}#/tool/stratified`);
    await page.getByLabel('Exposure column').selectOption('IFA_adherence');
    await page.getByLabel('Outcome column').selectOption('Anaemia_6_months');
    await page.getByLabel('Stratify by (possible confounder)').selectOption('Parity');
    check(`${label}: MH risk ratio stratified by parity`, (await text(page, '#str-h')) === 'Mantel-Haenszel risk ratio = 1.63' && (await text(page, '.verdict-line')).startsWith('95% CI 1.18 to 2.25; crude 1.64; CMH test p = 0.005'), `${await text(page, '#str-h')} | ${await text(page, '.verdict-line')}`);
    check(`${label}: forest plot draws the four parity strata`, (await page.locator('svg.forest rect.bar').count()) === 4);
    await page.getByRole('button', { name: 'R and Python code for this analysis' }).click();
    check(`${label}: stratified R code uses mantelhaen.test`, (await page.locator('pre.code').textContent()).includes('mantelhaen.test('));
    await page.getByRole('button', { name: 'A table of strata' }).click();
    await page.getByRole('button', { name: 'Case-control', exact: true }).click();
    check(`${label}: MH odds ratio from typed strata`, (await text(page, '#str-h')) === 'Mantel-Haenszel odds ratio = 2.57' && (await text(page, '.verdict-line')).startsWith('95% CI 1.58 to 4.16; crude 2.59; CMH test p < 0.001'), `${await text(page, '#str-h')} | ${await text(page, '.verdict-line')}`);
    check(`${label}: no sideways scroll on the stratified result`, await noSideScroll(page));
    check(`${label}: stratified result tables fit their width`, await tablesFit());
    await shot(page, `${label}-stratified`);
    await page.getByRole('button', { name: 'Person-time', exact: true }).click();
    check(`${label}: MH rate ratio`, (await text(page, '#str-h')) === 'Mantel-Haenszel rate ratio = 1.93' && (await text(page, '.verdict-line')).startsWith('95% CI 1.37 to 2.72; crude 1.99; MH test p < 0.001'), `${await text(page, '#str-h')} | ${await text(page, '.verdict-line')}`);
    await page.getByRole('button', { name: 'Direct standardisation', exact: true }).click();
    check(`${label}: directly standardised rate`, (await text(page, '#dsr-h')) === 'Standardised rate = 251 per 1,00,000' && (await text(page, '.verdict-line')).startsWith('95% CI 225 to 279 (Fay-Feuer gamma); crude 197'), `${await text(page, '#dsr-h')} | ${await text(page, '.verdict-line')}`);
    await page.getByRole('button', { name: 'Compare two groups' }).click();
    check(`${label}: ratio of standardised rates`, (await text(page, '#dsr-h')) === 'Ratio of standardised rates = 1.01' && (await text(page, '.verdict-line')).startsWith('95% CI 0.87 to 1.17 (log scale)'), `${await text(page, '#dsr-h')} | ${await text(page, '.verdict-line')}`);
    check(`${label}: no sideways scroll on direct standardisation`, await noSideScroll(page));
    check(`${label}: standardisation tables fit their width`, await tablesFit());
    await shot(page, `${label}-dsr`);
    await page.getByRole('button', { name: 'Indirect (SMR)', exact: true }).click();
    check(`${label}: SMR with the exact CI`, (await text(page, '#isr-h')) === 'SMR = 1.11 (111)' && (await text(page, '.verdict-line')).startsWith('95% CI 1.00 to 1.23 (exact Poisson); exact p = 0.049; observed 380, expected 342.9'), `${await text(page, '#isr-h')} | ${await text(page, '.verdict-line')}`);
    check(`${label}: no sideways scroll on the SMR`, await noSideScroll(page));
    check(`${label}: SMR tables fit their width`, await tablesFit());
    await shot(page, `${label}-smr`);

    // Phase 2c: diagnostic accuracy and ROC, on the screening-camp example (laboratory Hb below 11 g/dL as the reference).
    await page.goto(`${base}#/tool/diagnostic`);
    await page.getByRole('button', { name: 'Replace or view' }).click();
    await page.getByRole('button', { name: 'Load example screening-camp data' }).click();
    const anaemiaRef = async () => {
      await page.getByLabel('Reference standard', { exact: true }).selectOption('Hb_lab');
      await page.getByLabel('Condition present when Hb lab is').selectOption('<');
      await page.getByLabel('Cut-off for Hb lab').fill('11');
    };
    await page.getByLabel('Test being evaluated (index test)').selectOption('Pallor_MO1');
    await anaemiaRef();
    check(`${label}: pallor against laboratory anaemia`, (await text(page, '#dg-h')) === 'Sensitivity 81.7%, specificity 96.6%' && (await text(page, '.verdict-line')) === '95% CI 71.2% to 89.0% and 82.8% to 99.4% (Wilson); LR+ 23.7, LR− 0.19', `${await text(page, '#dg-h')} | ${await text(page, '.verdict-line')}`);
    await page.getByLabel('Prevalence where the test will be used, % (optional)').fill('40');
    const sentence = await text(page, '.report');
    check(`${label}: predictive values at a prevalence of 40%`, sentence.includes('the positive predictive value would be 94.0% (95% CI 75.9% to 98.9%) and the negative predictive value 88.8% (95% CI 83.3% to 93.0%)') && sentence.includes('[INSERT: source of the prevalence]'), sentence.slice(-220));
    check(`${label}: predictive values plotted against prevalence`, (await page.locator('svg.plot path[stroke-width="2"]').count()) === 2);
    check(`${label}: no sideways scroll on the accuracy result`, await noSideScroll(page));
    check(`${label}: accuracy tables fit their width`, await tablesFit());
    await shot(page, `${label}-diagnostic`);
    await page.getByRole('button', { name: 'R and Python code for this analysis' }).click();
    check(`${label}: accuracy R code carries Koopman's interval`, (await page.locator('pre.code').textContent()).includes('koopman_ci <- function(x1, n1, x2, n2)'));
    await page.getByRole('button', { name: 'ROC curve', exact: true }).click();
    await page.getByLabel('Marker', { exact: true }).selectOption('Hb_HemoCue');
    await anaemiaRef();
    check(`${label}: ROC of HemoCue for anaemia`, (await text(page, '#roc-h')) === 'AUC = 0.99' && (await text(page, '.verdict-line')) === '95% CI 0.97 to 1.00 (DeLong); 71 with the condition, 29 without', `${await text(page, '#roc-h')} | ${await text(page, '.verdict-line')}`);
    check(`${label}: Youden's cut-off read the right way round`, (await page.locator('.restable').first().innerText()).includes('≤ 11.2'));
    check(`${label}: ROC curve drawn`, (await page.locator('svg.plot path.roc').count()) === 1);
    check(`${label}: no sideways scroll on the ROC result`, await noSideScroll(page));
    check(`${label}: ROC tables fit their width`, await tablesFit());
    await shot(page, `${label}-roc`);
    await page.getByRole('button', { name: 'Counts by category' }).click();
    check(`${label}: Hanley and McNeil ratings give AUC 0.89`, (await text(page, '#roc-h')) === 'AUC = 0.89' && (await text(page, '.verdict-line')) === '95% CI 0.83 to 0.95 (DeLong); 51 with the condition, 58 without', `${await text(page, '#roc-h')} | ${await text(page, '.verdict-line')}`);
    await page.getByRole('button', { name: 'Predictive values for this cut-off' }).click();
    check(`${label}: a cut-off carried to the accuracy tab`, (await text(page, '#dg-h')) === 'Sensitivity 86.3%, specificity 77.6%', await text(page, '#dg-h'));
    await page.getByRole('button', { name: 'Compare tests', exact: true }).click();
    await page.getByLabel('First test', { exact: true }).selectOption('Pallor_MO1');
    await page.getByLabel('Second test', { exact: true }).selectOption('Hb_HemoCue');
    await page.getByLabel('Second test positive when Hb HemoCue is').selectOption('<');
    await page.getByLabel('Cut-off for Hb HemoCue').fill('11');
    await anaemiaRef();
    check(`${label}: pallor and HemoCue on the same children`, (await text(page, '#tt-h')) === 'Sensitivity 81.7% and 91.5%; specificity 96.6% and 96.6%' && (await text(page, '.verdict-line')) === 'Differences −9.9 points (95% CI −20.5 to 0.5; exact p = 0.092) and 0.0 points (95% CI −14.1 to 14.1; exact p > 0.999)', `${await text(page, '#tt-h')} | ${await text(page, '.verdict-line')}`);
    check(`${label}: two-test tables fit their width`, await tablesFit());
    await shot(page, `${label}-two-tests`);
    await page.getByRole('button', { name: 'Two markers, same people', exact: true }).click();
    await page.getByLabel('First marker', { exact: true }).selectOption('Hb_HemoCue');
    await page.getByLabel('Second marker', { exact: true }).selectOption('Pallor_MO1');
    await anaemiaRef();
    check(`${label}: HemoCue against pallor, paired DeLong test`, (await text(page, '#cmp-h')) === 'Difference in AUC = 0.09' && (await text(page, '.verdict-line')) === "95% CI 0.03 to 0.15; DeLong's test for paired curves, z = 3.15, p = 0.002", `${await text(page, '#cmp-h')} | ${await text(page, '.verdict-line')}`);
    check(`${label}: two ROC curves drawn`, (await page.locator('svg.plot path.roc').count()) === 2);
    check(`${label}: no sideways scroll on the comparison`, await noSideScroll(page));
    check(`${label}: comparison tables fit their width`, await tablesFit());
    await shot(page, `${label}-roc-compare`);

    // Phase 2d: vaccine effectiveness and screening programmes.
    await page.goto(`${base}#/tool/vaccines`);
    await page.getByRole('button', { name: 'Replace or view' }).click();
    await page.getByRole('button', { name: 'Load example measles outbreak' }).click();
    await page.getByLabel('Vaccination column').selectOption('MR_doses');
    await page.getByLabel('Outcome column').selectOption('Measles');
    check(`${label}: VE in the measles outbreak, any dose`, (await text(page, '#ve-h')) === 'VE = 92.6%' && (await text(page, '.verdict-line')) === '95% CI 84.8% to 96.4% (from the risk ratio, Katz)', `${await text(page, '#ve-h')} | ${await text(page, '.verdict-line')}`);
    await page.getByRole('group', { name: 'Vaccinated values', exact: true }).getByLabel('1', { exact: true }).uncheck();
    check(`${label}: VE of two doses against none`, (await text(page, '#ve-h')) === 'VE = 97.5%' && (await text(page, '.verdict-line')) === "95% CI 90.6% to 99.3% (from the risk ratio, Koopman's score)", `${await text(page, '#ve-h')} | ${await text(page, '.verdict-line')}`);
    check(`${label}: no sideways scroll on VE`, await noSideScroll(page));
    check(`${label}: VE tables fit their width`, await tablesFit());
    await shot(page, `${label}-vaccine`);
    await page.getByRole('button', { name: 'R and Python code for this analysis' }).click();
    check(`${label}: VE R code counts doses from the data`, (await page.locator('pre.code').textContent()).includes('grp <- ifelse(d[["MR_doses"]] %in% c(2), 1, ifelse(d[["MR_doses"]] %in% c(0), 0, NA))'));
    await page.getByLabel('Study design').selectOption('screening');
    await page.getByRole('button', { name: 'Counts', exact: true }).click();
    await page.getByLabel('Coverage in the population, %').fill('85');
    check(`${label}: screening method`, (await text(page, '#ve-h')) === 'VE = 92.4%' && (await text(page, '.verdict-line')) === "95% CI 86.9% to 95.6% (Farrington's logit)", `${await text(page, '#ve-h')} | ${await text(page, '.verdict-line')}`);
    await page.getByRole('button', { name: 'Screening programme', exact: true }).click();
    check(`${label}: two tests in series`, (await text(page, '#sy-h')) === 'Finds 171 of 200 cases' && (await text(page, '.verdict-line')) === 'Net sensitivity 85.5%, specificity 99.9%; positive predictive value 94.6%', `${await text(page, '#sy-h')} | ${await text(page, '.verdict-line')}`);
    check(`${label}: no sideways scroll on the programme`, await noSideScroll(page));
    check(`${label}: programme tables fit their width`, await tablesFit());
    await shot(page, `${label}-programme`);

    // Phase 2e: the study design chooser, its links into other tools, and Back.
    await page.goto(`${base}#/tool/design-chooser`);
    await page.waitForSelector('h2#plan-h');
    const choose = (name) => page.getByRole('button', { name, exact: false }).first().click();
    await choose('Whether an exposure or risk factor is linked');
    await page.getByRole('button', { name: 'No', exact: true }).click();
    await choose('Rare, or it appears years after exposure');
    await choose('Common: many people have it');
    check(`${label}: rare outcome, common exposure gives a case-control study`, (await text(page, '#dc-h')) === 'Case-control study', await text(page, '#dc-h'));
    check(`${label}: answers fold to a summary`, (await page.locator('.q.answered').count()) === 4);
    check(`${label}: no sideways scroll on the chooser`, await noSideScroll(page));
    await shot(page, `${label}-design-plan`);
    await page.getByRole('link', { name: /Odds ratio from a 2 × 2 table/ }).first().click();
    await page.waitForFunction(() => document.querySelector('h1')?.textContent === 'Frequency, Association and Impact');
    check(`${label}: the link opens the 2 × 2 table set for a case-control study`, (await page.getByRole('button', { name: 'Case-control', exact: true }).getAttribute('aria-pressed')) === 'true');
    await page.goBack();
    await page.waitForSelector('#dc-h');
    check(`${label}: Back returns to the same answers`, (await text(page, '#dc-h')) === 'Case-control study');
    await page.getByRole('link', { name: /Sample Size and Power.*Case-control study \(odds ratio\)/ }).first().click();
    await page.waitForFunction(() => document.querySelector('h1')?.textContent === 'Sample Size and Power');
    check(`${label}: the sample size link opens the case-control design`, (await page.locator('select').first().inputValue()) === 'cc');
    await page.goBack();
    await page.waitForSelector('#dc-h');
    await page.getByRole('button', { name: 'Change the answer to: How common is the exposure?' }).click();
    await choose('A particular occupation, drug or local source');
    await choose('Yes: the records cover the follow-up');
    check(`${label}: both rare, with records, gives a retrospective cohort`, (await text(page, '#dc-h')) === 'Retrospective cohort study', await text(page, '#dc-h'));
    await page.getByRole('button', { name: "Name a study's design" }).click();
    await choose('How common something is, or what causes or changes it');
    await choose('Yes: they decided who received it');
    await choose('At random, with a comparison group');
    await page.getByRole('button', { name: /^Groups/ }).click();
    await choose('No: each cluster stayed in its arm');
    check(`${label}: a randomised cluster design is named`, (await text(page, '#dn-h')) === 'Cluster randomised trial', await text(page, '#dn-h'));
    check(`${label}: the tree lights the randomised branch`, (await page.locator('.dtree g.on').evaluateAll((g) => g.map((x) => x.dataset.node).join(','))) === 'assign,exp,rct');
    check(`${label}: no sideways scroll on the named design`, await noSideScroll(page));
    await shot(page, `${label}-design-name`);
    await page.getByRole('button', { name: 'All designs', exact: true }).click();
    await page.getByRole('button', { name: 'Test-negative design', exact: true }).click();
    check(`${label}: every design listed, and one opens`, (await page.locator('#all-h ~ .stack-tight .disclose').count()) === 27 && (await text(page, '.disclose.open .verdict-line')).startsWith('Test-positive cases'));

    // Phase 3a: the research question, the design carried into the study plan, the title and the objectives.
    await page.goto(`${base}#/tool/question`);
    await page.waitForSelector('#rq-h');
    await page.getByLabel('What kind of question?').selectOption('cocopop');
    await page.getByRole('button', { name: 'Fill in the example' }).click();
    check(`${label}: CoCoPop builds the question`, (await text(page, '.rq')) === 'What is the prevalence of sickle cell trait and disease by HPLC among children aged 1 to 14 years in tribal villages of Sundaragada district in 2026?', await text(page, '.rq'));
    check(`${label}: no sideways scroll on the question builder`, await noSideScroll(page));
    await shot(page, `${label}-question`);
    await page.getByRole('link', { name: /Study Design Chooser/ }).first().click();
    await page.waitForSelector('#plan-h');
    await page.getByRole('button', { name: /^No: describing how common it is/ }).click();
    await page.getByRole('button', { name: /^No: individuals from a list/ }).click();
    check(`${label}: the question's goal carries into the chooser`, (await text(page, '#dc-h')) === 'Cross-sectional survey', await text(page, '#dc-h'));
    await page.getByRole('button', { name: 'Use this design in my study plan' }).click();
    await page.goto(`${base}#/tool/question?tab=title`);
    await page.waitForSelector('#tr-h');
    check(`${label}: the title names the design from the plan`, (await text(page, '.result-panel .say')) === 'Prevalence of sickle cell trait and disease by HPLC among children aged 1 to 14 years in tribal villages of Sundaragada district in 2026: a cross-sectional survey', await text(page, '.result-panel .say'));
    await page.goto(`${base}#/tool/objectives`);
    await page.waitForSelector('#ob-h');
    check(`${label}: the primary objective follows the question`, (await page.locator('#ob-primary').inputValue()) === 'To estimate the prevalence of sickle cell trait and disease by HPLC among children aged 1 to 14 years in tribal villages of Sundaragada district in 2026.');
    await page.getByRole('button', { name: 'Variables', exact: true }).click();
    check(`${label}: variables start from the question`, (await page.locator('fieldset.varcard').count()) === 3);
    check(`${label}: no sideways scroll on the variables`, await noSideScroll(page));
    check(`${label}: the variable table fits its width`, await tablesFit());
    await shot(page, `${label}-variables`);

    // Phase 3b: samples and allocation lists from a seed, and the links from the design chooser.
    await page.goto(`${base}#/tool/sampling`);
    await page.waitForSelector('#sm-h');
    await page.getByLabel('Seed').fill('48213');
    await page.waitForSelector('.unitgrid');
    const firstUnits = () => page.locator('.unitgrid span').evaluateAll((s) => s.slice(0, 5).map((x) => x.textContent).join(','));
    check(`${label}: a simple random sample comes from the seed`, (await text(page, '#smr-h')) === '120 of 1,450 selected' && (await firstUnits()) === '1,4,43,45,74', `${await text(page, '#smr-h')} | ${await firstUnits()}`);
    await page.getByRole('button', { name: 'Systematic', exact: true }).click();
    check(`${label}: a systematic sample uses the fractional interval`, (await text(page, '.result-panel .verdict-line')) === 'Sampling interval 12.08; first unit 5', await text(page, '.result-panel .verdict-line'));
    await page.getByRole('button', { name: 'Clusters (PPS)', exact: true }).click();
    await page.getByLabel('Random start (optional)').fill('1234');
    await page.waitForFunction(() => document.querySelector('#smr-h')?.textContent.includes('clusters'));
    const bonai = await page.locator('.result-panel tbody tr').last().innerText();
    check(`${label}: PPS selection matches the hand-worked example`, (await text(page, '#smr-h')) === '4 clusters selected, 5 selections' && bonai.replace(/\s+/g, ' ') === 'Bonai 3,000 (10,000) 7,234, 9,234', `${await text(page, '#smr-h')} | ${bonai}`);
    check(`${label}: the cluster table fits its width`, await tablesFit());
    check(`${label}: no sideways scroll on sampling`, await noSideScroll(page));
    await shot(page, `${label}-sampling`);
    await page.getByRole('button', { name: 'Randomisation list', exact: true }).click();
    await page.getByLabel('Seed').fill('99');
    await page.waitForSelector('#rl-h');
    check(`${label}: permuted blocks balance the arms`, (await text(page, '#rl-h')) === 'Allocation list for 60 participants' && (await text(page, '.result-panel .verdict-line')) === 'Intervention 30, Control 30', await text(page, '.result-panel .verdict-line'));
    check(`${label}: the allocation table fits its width`, await tablesFit());
    await page.goto(`${base}#/tool/design-chooser`);
    await page.waitForSelector('#plan-h');
    await choose('How common a condition, behaviour or coverage is');
    await choose('No: describing how common it is');
    await choose('Yes: cluster sampling');
    await page.waitForSelector('#dc-h');
    check(`${label}: a cluster survey links to PPS selection`, (await page.locator('a.handover[href="#/tool/sampling?tab=sample&method=pps"]').count()) === 1);
    await page.locator('a.handover[href="#/tool/sampling?tab=sample&method=pps"]').click();
    await page.waitForSelector('#sm-h');
    check(`${label}: the link opens the sampling tool at PPS`, (await page.getByRole('button', { name: 'Clusters (PPS)', exact: true }).getAttribute('aria-pressed')) === 'true');

    // Phase 3c: the PubMed search, kept in the plan; spellings and wildcards; references in Vancouver style.
    await page.goto(`${base}#/tool/literature`);
    await page.waitForSelector('#ls-h');
    await page.getByRole('button', { name: 'Fill in the example' }).click();
    await page.waitForSelector('#lr-h');
    const QUERY = '(adolescen*[tiab] OR "adolescent girl*"[tiab] OR schoolgirl*[tiab] OR teen*[tiab] OR "Adolescent"[Mesh]) AND ("iron folic"[tiab:~3] OR IFA[tiab] OR "iron supplement*"[tiab] OR "weekly iron"[tiab] OR "Iron"[Mesh] OR "Folic Acid"[Mesh] OR "Dietary Supplements"[Mesh]) AND (anaemi*[tiab] OR anemi*[tiab] OR haemoglobin[tiab] OR hemoglobin[tiab] OR "Anemia"[Mesh] OR "Hemoglobins"[Mesh])';
    check(`${label}: the example builds the PubMed search`, (await text(page, '.result-panel .verdict-line')) === '3 concepts, 18 terms' && (await text(page, 'pre.code.query')) === QUERY, await text(page, '.result-panel .verdict-line'));
    check(`${label}: the search opens in PubMed by a link`, (await page.getByRole('link', { name: /Run in PubMed/ }).getAttribute('href')) === `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(QUERY)}`);
    await page.reload();
    await page.waitForSelector('#lr-h');
    check(`${label}: the search is kept in the study plan`, (await text(page, '.result-panel .verdict-line')) === '3 concepts, 18 terms');
    await page.getByLabel('Randomised trials filter').selectOption('sensitive');
    check(`${label}: the Cochrane filter adds its lines`, (await page.locator('.result-panel tbody tr').count()) === 16 && (await page.locator('.result-panel tbody tr').nth(8).innerText()).includes('drug therapy [sh]'));
    const third = page.locator('fieldset.varcard').nth(2);
    await third.locator('textarea').first().fill('anaemia\nhaemoglobin');
    check(`${label}: American spellings are offered`, (await third.locator('button', { hasText: /^Add / }).allInnerTexts()).join(',') === 'Add anemia,Add hemoglobin');
    await third.locator('textarea').first().fill('ana*');
    check(`${label}: a wildcard after three letters is refused`, (await third.locator('.callout.warn').innerText()).includes('at least four letters'));
    check(`${label}: no sideways scroll on the search`, await noSideScroll(page));
    check(`${label}: the search history fits its width`, await tablesFit());
    await shot(page, `${label}-literature`);
    await page.getByRole('button', { name: 'Clear', exact: true }).click();
    await page.getByRole('button', { name: 'Start from my question' }).click();
    check(`${label}: concepts start from the CoCoPop question`, (await page.locator('fieldset.varcard legend').allInnerTexts()).join(',') === 'Condition,Context,Population' && (await page.locator('fieldset.varcard input[type=checkbox]').evaluateAll((x) => x.map((c) => c.checked).join(','))) === 'true,false,true');
    await page.getByRole('button', { name: 'Format references', exact: true }).click();
    await page.getByRole('button', { name: 'Try an example' }).click();
    await page.waitForSelector('#rl2-h');
    const refs = () => page.locator('ol.reflist li p:first-child').allInnerTexts();
    check(`${label}: PubMed records become Vancouver references`, (await refs())[0] === 'Altman DG, Bland JM. How to randomise. BMJ. 1999;319(7211):703-4. doi:10.1136/bmj.319.7211.703', (await refs())[0]);
    await page.getByRole('button', { name: 'Three', exact: true }).click();
    check(`${label}: et al. after three authors when asked`, (await refs())[2].startsWith('Rethlefsen ML, Kirtley S, Waffenschmidt S, et al. PRISMA-S'));
    check(`${label}: no sideways scroll on the references`, await noSideScroll(page));

    // Phase 3d: questionnaire wording and content validity; the codebook, its forms and the data checks.
    await page.goto(`${base}#/tool/questionnaire`);
    await page.waitForSelector('#qw-h');
    await page.getByRole('button', { name: 'Fill in the example' }).click();
    check(`${label}: wording prompts for the example questions`, (await text(page, '#qwr-h')) === '6 of 6 questions to look at again', await text(page, '#qwr-h'));
    await page.getByRole('button', { name: 'Content validity', exact: true }).click();
    await page.waitForSelector('#cvr-h');
    check(`${label}: item and scale CVI`, (await text(page, '#cvr-h')) === '7 of 8 items reach an I-CVI of .78' && (await text(page, '.result-panel .verdict-line')) === 'S-CVI/Ave 0.92; S-CVI/UA 0.63', `${await text(page, '#cvr-h')} | ${await text(page, '.result-panel .verdict-line')}`);
    check(`${label}: the CVI table fits its width`, await tablesFit());
    await page.getByRole('button', { name: "Each expert's rating" }).click();
    check(`${label}: CVI from each expert's ratings`, (await text(page, '#cvr-h')) === '5 of 6 items reach an I-CVI of .78');
    await page.goto(`${base}#/tool/questionnaire?tab=validity&method=cvr`);
    await page.waitForSelector('#cvr-h');
    check(`${label}: Lawshe's CVR with the exact critical value`, (await text(page, '#cvr-h')) === '4 of 6 items reach the critical CVR' && (await text(page, '.result-panel .verdict-line')) === 'Critical CVR 0.800 for 10 experts (9 or more essential)', await text(page, '.result-panel .verdict-line'));
    check(`${label}: the CVR table fits its width`, await tablesFit());
    await page.goto(`${base}#/tool/data-management`);
    await page.waitForSelector('#cb-h');
    await page.getByRole('button', { name: 'Fill in the example' }).click();
    await page.waitForSelector('#cbr-h');
    check(`${label}: the example codebook is ready to export`, (await text(page, '#cbr-h')) === 'Codebook of 8 variables' && (await text(page, '.result-panel .verdict-line')) === 'Ready to export');
    check(`${label}: the codebook table fits its width`, await tablesFit());
    await page.locator('fieldset.varcard').first().getByLabel('Variable name').fill('Participant ID');
    check(`${label}: a bad variable name is flagged on its card`, (await page.locator('fieldset.varcard').first().locator('.callout.warn').innerText()).includes('lowercase letters'));
    await page.locator('fieldset.varcard').first().getByLabel('Variable name').fill('id');
    await page.reload();
    await page.waitForSelector('#cbr-h');
    check(`${label}: the codebook is kept in the study plan`, (await text(page, '#cbr-h')) === 'Codebook of 8 variables');
    await page.getByRole('button', { name: 'Check the data', exact: true }).click();
    await page.getByRole('button', { name: 'Load the example survey (with entry errors)' }).click();
    await page.waitForSelector('#ckr-h');
    check(`${label}: the data checks find each planted error`, (await text(page, '#ckr-h')) === '9 queries in 8 rows', await text(page, '#ckr-h'));
    check(`${label}: no sideways scroll on the data checks`, await noSideScroll(page));
    check(`${label}: the query tables fit their width`, await tablesFit());
    await shot(page, `${label}-data-checks`);

    // Phase 3e: the review to expect under ICMR 2017, the consent documents as a Word file, trial registration.
    await page.goto(`${base}#/tool/ethics`);
    await page.waitForSelector('#err-h');
    check(`${label}: an interview study expects expedited review`, (await text(page, '#err-h')) === 'Expect expedited review');
    await page.getByLabel('A small blood sample, by finger-prick or venepuncture').check();
    await page.getByLabel('Children or adolescents (under 18 years)').check();
    check(`${label}: a blood sample from children expects full review`, (await text(page, '#err-h')) === 'Expect full committee review' && (await page.locator('.result-panel h3.sub').first().innerText()) === 'Risk: Minor increase over minimal risk (low risk)');
    check(`${label}: assent by age in the consent advice (Box 6.6)`, (await page.locator('.result-panel ul.tight').nth(1).innerText()).includes('12 to 17 years, written assent'));
    check(`${label}: no sideways scroll on the ethics review`, await noSideScroll(page));
    await page.getByLabel('Children or adolescents (under 18 years)').uncheck();
    await page.getByLabel('A small blood sample, by finger-prick or venepuncture').uncheck();
    await page.getByLabel('Is the study one of these kinds?').selectOption('programme');
    check(`${label}: programme evaluation without identifiers can be exempt`, (await text(page, '#err-h')) === 'Expect exemption from review');
    await page.getByRole('button', { name: 'Only published or public data (a systematic review, a meta-analysis or a public dataset)' }).click();
    check(`${label}: a meta-analysis is exempt, consent waived`, (await text(page, '#err-h')) === 'Expect exemption from review' && (await text(page, '.result-panel .report .say')).includes('waived the requirement for informed consent'));
    await page.getByRole('button', { name: 'New data or samples from participants' }).click();
    await page.getByLabel('Is the study one of these kinds?').selectOption('none');
    await page.getByLabel('Children or adolescents (under 18 years)').check();
    await page.reload();
    await page.waitForSelector('#err-h');
    check(`${label}: the ethics answers are kept in the study plan`, (await page.getByLabel('Children or adolescents (under 18 years)').isChecked()) && (await text(page, '#err-h')) === 'Expect full committee review');
    await page.getByRole('button', { name: 'Consent documents', exact: true }).click();
    await page.waitForSelector('#ecr-h');
    check(`${label}: the consent documents count the Box 5.1 elements`, (await text(page, '#ecr-h')) === '3 of 10 essential elements filled in', await text(page, '#ecr-h'));
    await page.getByLabel('Title of the study').fill('Anaemia among adolescent girls in Sundaragada district');
    await page.getByRole('button', { name: 'Preview the documents' }).click();
    check(`${label}: parents' sheet and form with both assent forms`, (await page.locator('.docprev .dt').allInnerTexts()).join(' / ') === 'Information Sheet for Parents / Informed Consent Form for Parents / Assent Form for Children Aged 12 to 17 Years / Record of Oral Assent for Children Aged 7 to 11 Years');
    const [docx] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download as Word (.docx)' }).click()]);
    const magic = (await readFile(await docx.path())).subarray(0, 2).toString('latin1');
    check(`${label}: the consent documents download as a Word file`, docx.suggestedFilename() === 'information-sheet-and-consent.docx' && magic === 'PK', `${docx.suggestedFilename()} ${magic}`);
    check(`${label}: no sideways scroll on the consent documents`, await noSideScroll(page));
    await page.goto(`${base}#/tool/ethics?tab=registration`);
    await page.waitForSelector('#rg-h');
    await page.getByRole('button', { name: /^Yes: the investigators assign/ }).click();
    check(`${label}: a trial is registered in CTRI before enrolment`, (await text(page, '#rgr-h')) === 'Register the trial in CTRI before the first participant is enrolled');
    check(`${label}: the 24 WHO data set items, with the title carried over`, (await page.locator('.result-panel tbody tr').count()) === 24 && (await page.locator('.result-panel tbody tr').nth(9).innerText()).includes('Anaemia among adolescent girls'));
    check(`${label}: the registration worksheet fits its width`, await tablesFit());
    await shot(page, `${label}-registration`);

    // Phase 3g-1: trials and operational research.
    const saved = async (button) => { const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: button, exact: true }).click()]); const bytes = await readFile(await d.path()); return { name: d.suggestedFilename(), head: bytes.subarray(0, 4).toString('latin1'), text: bytes.toString('utf8') }; }; // a .docx here is not compressed, so its words can be read
    await page.goto(`${base}#/tool/trials`);
    await page.waitForSelector('#ti-h');
    await page.getByRole('button', { name: 'Load an example', exact: true }).click();
    check(`${label}: TIDieR counts the items that are complete`, (await text(page, '#tir-h')) === '8 of 10 items complete', await text(page, '#tir-h'));
    const td = await saved('Download as Word (.docx)');
    check(`${label}: the TIDieR description downloads as a Word file`, td.name === 'intervention-tidier.docx' && td.head.startsWith('PK'));
    await page.getByRole('button', { name: 'PRECIS-2', exact: true }).click();
    await page.getByRole('group', { name: /^Eligibility: 1 very explanatory/ }).getByRole('button', { name: '4' }).click();
    check(`${label}: PRECIS-2 says what is still to score`, (await text(page, '#prr-h')) === '1 of 9 domains scored' && (await page.locator('.svgfig polygon').count()) === 0);
    await page.getByRole('button', { name: 'Clear the scores' }).click();
    await page.getByRole('button', { name: 'Load an example', exact: true }).click();
    check(`${label}: the PRECIS-2 wheel and its sentence`, (await page.locator('.svgfig polygon').count()) === 1 && (await text(page, '.result-panel .report .say')).includes('7 of the 9 domains scored sat at the pragmatic end'));
    await page.getByRole('button', { name: 'Implementation', exact: true }).click();
    await page.getByRole('button', { name: /^How best to deliver it/ }).click();
    check(`${label}: a study of delivery is a hybrid type 3`, (await text(page, '#imr-h')) === 'Hybrid type 3');
    await page.getByRole('button', { name: 'Load an example', exact: true }).click();
    check(`${label}: six indicators planned, with no gaps`, (await text(page, '#inr-h')) === '6 indicators planned' && (await page.locator('.checks li.no').count()) === 0);
    check(`${label}: the implementation tables fit their width`, await tablesFit());
    await page.getByRole('button', { name: 'Participant flow', exact: true }).click();
    check(`${label}: a blank flow diagram to print`, (await text(page, '#flr-h')) === 'A blank flow diagram' && (await page.locator('.svgfig svg').count()) === 1);
    await page.getByRole('button', { name: /^Load an example/ }).click();
    check(`${label}: every participant accounted for in the example`, (await text(page, '#flr-h')) === 'Participant flow' && (await page.locator('.checks li.ok').count()) === 4 && (await page.locator('.checks li.no').count()) === 0);
    await page.getByLabel('Groups were randomised').check();
    check(`${label}: a cluster trial counts clusters in the diagram and the text`, (await page.locator('.svgfig').innerHTML()).replace(/\u00a0|&nbsp;/g, ' ').includes('Randomised: 24 clusters') && (await text(page, '.result-panel .report .say')).includes('356 in 24 clusters were randomised'));
    const png = await saved('Download for Word (.png)');
    check(`${label}: the flow diagram downloads as a PNG`, png.name === 'participant-flow.png' && png.head === '\u0089PNG', `${png.name} ${png.head}`);
    await page.getByLabel('Randomised', { exact: true }).fill('350');
    check(`${label}: counts that do not add up are named`, (await text(page, '#flr-h')) === 'Some counts need checking' && (await page.locator('.checks').innerText()).includes('350 were randomised, but the groups add up to 356.'));
    await page.getByLabel('Randomised', { exact: true }).fill('35o');
    check(`${label}: a count that is not a whole number is flagged beside the box`, (await page.locator('.field .err').first().innerText()) === 'Enter a whole number' && (await page.locator('.svgfig').count()) === 0);
    check(`${label}: no sideways scroll on the participant flow`, await noSideScroll(page));
    await page.getByLabel('Randomised', { exact: true }).fill('356');
    await shot(page, `${label}-participant-flow`);
    await page.getByRole('button', { name: 'CONSORT checklist', exact: true }).click();
    await page.getByLabel('Item 1a, Title and structured abstract: reported in').fill('Title page');
    check(`${label}: the CONSORT 2025 checklist counts its entries`, (await text(page, '#ckr-h')) === '1 of 42 entries filled in');
    const ck = await saved('Download the checklist (.docx)');
    check(`${label}: the checklist downloads as a Word file`, ck.name === 'consort-2025-checklist.docx' && ck.head.startsWith('PK'));
    await page.reload();
    await page.waitForSelector('#ti-h');
    check(`${label}: the trial's answers are kept in the study plan`, (await text(page, '#tir-h')) === '8 of 10 items complete');

    // Phase 3g-2: qualitative and mixed methods.
    const notes = (kind) => page.locator(`.checks li${kind ? `.${kind}` : ''}`);
    await page.evaluate(() => localStorage.setItem('research:plan', JSON.stringify({ frame: 'spider', values: { spider: { S: 'mothers in tribal villages', PI: 'late registration for antenatal care', E: 'Experiences' } } })));
    await page.goto(`${base}#/tool/question`);
    await page.reload();
    await page.locator('a.handover[href="#/tool/qualitative?tab=approach"]').click();
    await page.waitForSelector('#ap-h');
    await page.getByRole('button', { name: /^What do people think/ }).click();
    await page.getByRole('button', { name: 'Use my research question' }).click();
    check(`${label}: the approach is named, with what it needs`, (await text(page, '#apr-h')) === 'Qualitative description' && (await page.locator('.result-panel').first().innerText()).includes('9 to 17 interviews or 4 to 8 focus group discussions with each kind of participant (Hennink and Kaiser 2022)'));
    await page.getByRole('button', { name: 'Load an example', exact: true }).click();
    check(`${label}: the planned sample adds up, each group within the published range`, (await text(page, '#sar-h')) === '22 interviews and 4 group discussions' && (await notes('ok').count()) === 3 && (await notes('no').count()) === 0, await text(page, '#sar-h'));
    const says = page.locator('.report .say');
    check(`${label}: the protocol text states the saturation rule`, (await says.innerText()).includes('assessed in each group as Guest and colleagues (2020) describe: when 2 further interviews add no more than 5% to the themes of the first 4.'));
    check(`${label}: the SPIDER question carries over into it`, (await says.innerText()).includes('to explore the experiences of mothers in tribal villages regarding late registration for antenatal care.'));
    await page.getByLabel('What will end the sampling').selectOption('power');
    for (const b of ['Narrow', 'All have the exact experience', 'Not used', 'Strong', 'Comparison across accounts']) await page.getByRole('button', { name: b, exact: true }).click();
    const viaPower = await says.innerText();
    check(`${label}: information power replaces saturation when chosen`, viaPower.includes('judged by information power (Malterud and colleagues 2016)') && !viaPower.includes('saturation'));
    await page.getByLabel('What will end the sampling').selectOption('saturation');
    await page.getByLabel('In-depth interviews').first().fill('12x');
    check(`${label}: an interview count that is not a number is flagged`, (await page.locator('.field .err').first().innerText()) === 'Enter a whole number' && (await page.locator('#sar-h').count()) === 0);
    await page.getByLabel('In-depth interviews').first().fill('12');
    const qs = await saved('Download as Word (.docx)');
    check(`${label}: the sampling plan downloads as a Word file`, qs.name === 'qualitative-sample.docx' && qs.head.startsWith('PK') && qs.text.includes('Mothers-in-law'));
    check(`${label}: the approach page fits its width`, (await tablesFit()) && (await noSideScroll(page)));
    await shot(page, `${label}-qualitative-sample`);

    await page.getByRole('button', { name: 'Topic guide', exact: true }).click();
    await page.getByRole('button', { name: 'Load an example', exact: true }).click();
    check(`${label}: the example guide has six key questions and nothing to correct`, (await text(page, '#gur-h')) === '6 key questions' && (await notes('no').count()) === 0);
    await page.getByRole('button', { name: 'Add a key question' }).click();
    await page.locator('#gu-q6').fill('Why did you not come earlier, and what problems did you face at the PHC?');
    check(`${label}: a poor question is prompted on: blame, two in one, an abbreviation`, (await notes('no').count()) === 3 && (await text(page, '#gur-h')) === '7 key questions', String(await notes('no').count()));
    check(`${label}: text boxes grow so that no question is cut off`, await page.locator('textarea').evaluateAll((xs) => xs.every((t) => t.scrollHeight <= t.clientHeight + 2)));
    await page.getByRole('button', { name: 'Remove key question 7' }).click();
    await page.getByRole('button', { name: 'Focus group discussion', exact: true }).click();
    const dg = await saved('Download the guide (.docx)');
    check(`${label}: the discussion guide downloads with its probes and what to say first`, dg.name === 'discussion-guide.docx' && dg.text.includes('Whom did you tell first?') && dg.text.includes('Number the seats'));
    check(`${label}: no sideways scroll on the topic guide`, await noSideScroll(page));

    await page.getByRole('button', { name: 'Saturation', exact: true }).click();
    await page.getByRole('button', { name: 'Load the example in the paper' }).click();
    check(`${label}: saturation as in the paper's example: 6+2, at 3%`, (await text(page, '#str-h')) === 'Reached at interview 6 (6+2)' && (await text(page, '.result-panel .verdict-line')) === 'New information 3% in interviews 7 and 8');
    check(`${label}: the saturation figure is drawn for the screen, all of it in view`, (await page.locator('.svgfig .paper svg:visible').count()) === 1 && (await page.locator('.svgfig .paper').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)));
    const sp = await saved('Download for Word (.png)');
    check(`${label}: the saturation figure downloads as a PNG`, sp.name === 'saturation.png' && sp.head === '\u0089PNG');
    await page.getByRole('button', { name: 'None', exact: true }).click();
    check(`${label}: a stricter threshold is not reached yet`, (await text(page, '#str-h')) === 'Not reached in 8 interviews');
    await page.getByRole('button', { name: '5% or less', exact: true }).click();
    await page.getByRole('button', { name: 'The codes in each', exact: true }).click();
    await page.getByRole('button', { name: /^Load an example/ }).click();
    check(`${label}: new codes are found from the lists, with a check on the order of interviews`, (await text(page, '#str-h')) === 'Reached at interview 7 (7+2)' && (await page.locator('.checks').innerText()).includes('In 1,000 random orders of the same interviews, the threshold was reached in 67%'));
    check(`${label}: the saturation page fits its width`, (await tablesFit()) && (await noSideScroll(page)));
    await shot(page, `${label}-saturation`);

    await page.getByRole('button', { name: 'Analysis and themes', exact: true }).click();
    check(`${label}: the usual analysis for the approach is offered first`, (await text(page, '#anr-h')) === 'Thematic analysis');
    await page.getByRole('button', { name: 'Reflexive', exact: true }).click();
    check(`${label}: reflexive thematic analysis with saturation is questioned`, (await page.locator('.callout.warn').innerText()).includes('does not fit reflexive thematic analysis'));
    await page.getByRole('button', { name: 'With an agreed codebook', exact: true }).click();
    await page.getByLabel(/Audit trail/).check();
    check(`${label}: the analysis text names the strategy chosen`, (await page.locator('.callout.warn').count()) === 0 && (await says.innerText()).includes('(audit trail)'));
    await page.getByRole('button', { name: /^Load an example/ }).click();
    check(`${label}: two themes, with nothing to correct`, (await text(page, '#thr-h')) === '2 themes' && (await notes().count()) === 0);
    await page.locator('#th-q0').fill('Dr Patel spoke kindly');
    check(`${label}: a quotation with a name and no code is flagged`, (await page.locator('.checks').innerText()).includes('no participant code') && (await page.locator('.checks').innerText()).includes('may name someone'));
    const tb = await saved('Download the tables (.docx)');
    check(`${label}: themes and codebook download as a Word file`, tb.name === 'themes-and-codebook.docx' && tb.text.includes('Table 2. Codebook') && tb.text.includes('The family decides, and the news is kept quiet'));
    check(`${label}: no sideways scroll on the analysis page`, await noSideScroll(page));

    await page.getByRole('button', { name: 'Mixed methods', exact: true }).click();
    await page.getByRole('button', { name: /^Numbers first/ }).click();
    await page.getByRole('button', { name: /^Use my planned sample/ }).click();
    check(`${label}: the planned sample carries over to the mixed methods design`, (await text(page, '#mmr-h')) === 'Explanatory sequential design' && (await says.innerText()).includes('22 in-depth interviews and 4 focus group discussions'));
    await page.getByRole('button', { name: /^Load an example/ }).click();
    check(`${label}: a joint display of three topics`, (await text(page, '#jdr-h')) === '3 topics side by side' && (await notes('no').count()) === 0);
    check(`${label}: the design diagram has its arrowheads at this width`, await page.locator('.svgfig .paper svg:visible').evaluate((s) => { const l = s.querySelector('line[marker-end]'), id = l.getAttribute('marker-end').slice(5, -1), m = document.getElementById(id); return !!m && s.contains(m); }));
    await page.getByLabel('How the two fit').nth(1).selectOption('');
    check(`${label}: a topic with no verdict is flagged`, (await page.locator('.checks').innerText()).includes('Who decides: do the two confirm, expand or disagree?'));
    await page.getByLabel('How the two fit').nth(1).selectOption('discordance');
    const jd = await saved('Download the joint display (.docx)');
    check(`${label}: the joint display downloads with the GRAMMS items`, jd.name === 'joint-display.docx' && jd.text.includes('Discordance') && jd.text.includes('GRAMMS'));
    check(`${label}: no sideways scroll on the mixed methods page`, await noSideScroll(page));
    await shot(page, `${label}-mixed-methods`);

    await page.getByRole('button', { name: 'Checklists', exact: true }).click();
    await page.getByLabel('Item 1, Interviewer or facilitator: reported in').fill('Methods, page 4');
    check(`${label}: COREQ counts its items`, (await text(page, '#qlr-h')) === '1 of 32 items filled in');
    await page.getByRole('button', { name: /^SRQR/ }).click();
    const sr = await saved('Download the checklist (.docx)');
    check(`${label}: SRQR is kept apart and downloads as a Word file`, (await text(page, '#qlr-h')) === '0 of 21 items filled in' && sr.name === 'srqr-checklist.docx' && sr.text.includes('Techniques to enhance trustworthiness'));
    await page.reload();
    await page.waitForSelector('#sar-h');
    check(`${label}: the qualitative entries are kept in the study plan`, (await text(page, '#sar-h')) === '22 interviews and 4 group discussions');

    // Phase 3g-3: stepped-wedge trials.
    await page.evaluate(() => localStorage.setItem('research:plan', JSON.stringify({ frame: 'pico', values: { pico: { P: 'adults with hypertension', I: 'home visits by ASHAs with a tablet', C: 'usual care', O: 'controlled blood pressure' } }, design: { id: 'stepped-wedge', variant: null } })));
    await page.goto(`${base}#/tool/sample-size`);
    await page.reload();
    await page.getByRole('button', { name: 'Cluster size and ICC', exact: true }).click();
    await page.getByRole('link', { name: 'size a stepped-wedge trial' }).click();
    await page.waitForSelector('#sw-h');
    const swh = () => text(page, '#swr-h'), box = (name) => page.getByLabel(name, { exact: true });
    check(`${label}: a stepped wedge is sized for its power`, (await swh()) === '17 clusters' && (await text(page, '.verdict-line')) === '3 steps of 6, 5 and 6 clusters; 4 periods; 80% power', await swh());
    check(`${label}: its sample size sentence uses the study plan`, (await text(page, '.result-panel .report .say')).includes('80% power to detect a change in controlled blood pressure from 40% to 50% [INSERT: source or reason]'));
    check(`${label}: the power table marks what was assumed`, (await page.locator('.result-panel td.hl').allInnerTexts()).join() === '80%');
    await page.getByRole('button', { name: 'Would a parallel trial do?' }).click();
    check(`${label}: a parallel trial is set against it`, /Parallel, measured once\s+54\s+3,240/.test(await page.locator('.result-panel .disclose table').innerText()));
    check(`${label}: the stepped-wedge tables fit their width`, await tablesFit());
    await page.getByRole('button', { name: 'R and Python code for this calculation' }).click();
    check(`${label}: the calculation comes as a script`, (await page.locator('.result-panel pre.code').innerText()).includes('clusters <- c(6, 5, 6)'));
    check(`${label}: no sideways scroll on the stepped-wedge sample size`, await noSideScroll(page));
    await shot(page, `${label}-stepped-size`);
    await page.getByRole('button', { name: 'Load a published example: SMARThealth India' }).click();
    check(`${label}: the published trial has the power its authors give`, (await swh()) === '92% power' && (await text(page, '.callout:not(.warn)')).includes('for more than 90% power'), await swh());
    await box('Cluster autocorrelation (CAC)').fill('0.8');
    check(`${label}: and less if its clusters drift`, (await swh()) === '69% power' && (await page.locator('.callout:not(.warn)').count()) === 0, await swh());
    await page.getByRole('button', { name: 'Go back to the starting values' }).click();
    check(`${label}: the starting values come back`, (await swh()) === '17 clusters');
    await box('ICC within a period').fill('1.2');
    check(`${label}: an ICC out of range is explained`, (await page.locator('.callout.warn').innerText()).includes('Enter the ICC, from 0 to below 1') && (await page.locator('#swr-h').count()) === 0);
    await page.getByRole('button', { name: 'Schedule', exact: true }).click();
    check(`${label}: the schedule waits for a design`, (await page.locator('.callout.warn').innerText()).includes('Go to the sample size') && (await page.locator('.svgfig').count()) === 0);
    await page.getByRole('button', { name: 'Go to the sample size' }).click();
    await box('ICC within a period').fill('0.05');
    await page.getByRole('button', { name: 'People per cluster', exact: true }).click();
    await box('Clusters in all').fill('6');
    check(`${label}: a ceiling that more people cannot pass is named`, (await swh()) === '6 clusters are too few for 80% power' && (await page.locator('.result-panel').first().innerText()).includes('At least 8 clusters are needed'), await swh());
    await box('Clusters in all').fill('18');
    check(`${label}: people in each cluster`, (await swh()) === '55 people in each cluster in each period', await swh());
    await page.getByRole('button', { name: 'Power', exact: true }).click();
    await page.getByRole('button', { name: /^More settings/ }).click();
    await page.getByRole('button', { name: 'Left out', exact: true }).click();
    check(`${label}: power with a period left out, and the smallest change it detects`, (await swh()) === '46% power' && (await page.locator('.result-panel').first().innerText()).includes('The smallest change this design detects with 80% power: from 40% to 55%'), await swh());
    await page.getByRole('link', { name: /^Next: the dates/ }).click();
    await page.waitForSelector('#swd-h');
    await box('What are the clusters?').fill('primary health centres');
    await box('Length of a period').fill('6');
    await box('First period starts on (optional)').fill('2027-04-01');
    check(`${label}: the roll-out has its dates`, (await text(page, '#sws-h')) === 'The roll-out in 5 periods' && (await text(page, '.verdict-line')) === '1 Apr 2027 to 30 Sep 2029');
    check(`${label}: the roll-out figure shows, hatched where nothing is analysed`, await page.locator('.svgfig .paper svg:visible').evaluate((v) => { const r = [...v.querySelectorAll('rect[fill^="url(#sw"]')], id = r[0]?.getAttribute('fill').slice(5, -1), m = document.getElementById(id); return r.length === 4 && !!m && v.contains(m); }));
    check(`${label}: the design in words`, (await text(page, '.result-panel .report .say')).startsWith('This stepped-wedge cluster randomised trial will include 18 clusters (primary health centres). All of them begin with usual care, then switch to home visits by ASHAs with a tablet in 3 steps (6 at each step)'));
    check(`${label}: no sideways scroll on the schedule`, (await noSideScroll(page)) && (await tablesFit()));
    const swf = await saved('Download for Word (.png)');
    check(`${label}: the roll-out downloads as a PNG`, swf.name === 'stepped-wedge-rollout.png' && swf.head === '\u0089PNG');
    const swp = await saved('Download the plan (.docx)');
    check(`${label}: the plan downloads as a Word file`, swp.name === 'stepped-wedge-plan.docx' && swp.head.startsWith('PK') && swp.text.includes('1 Oct 2027 to 31 Mar 2028') && swp.text.includes('What the calculation assumes') && swp.text.includes('w:fill="D9D9D9"'));
    await shot(page, `${label}-stepped-schedule`);
    await page.getByRole('link', { name: /^Next: draw the random order/ }).click();
    await page.waitForSelector('#swo-h');
    const phcs = Array.from({ length: 18 }, (_, i) => `PHC ${i + 1}, ${i % 3 ? 'plains' : 'forest'}`);
    await page.locator('#sw-names').fill(phcs.slice(0, 17).join('\n'));
    await box('Seed').fill('2027');
    check(`${label}: a list that is short of the design is flagged`, (await page.locator('.checks li.no').innerText()).includes('You listed 17 clusters and the design has 18'));
    await page.locator('#sw-names').fill(phcs.join('\n'));
    const drawn = () => page.locator('.result-panel table').first().innerText();
    const order1 = await drawn();
    check(`${label}: every step gets an equal share of each group`, (await text(page, '#swor-h')) === 'The order of 18 clusters' && /forest\s+2\s+2\s+2\s+plains\s+4\s+4\s+4/.test(await page.locator('.result-panel table').nth(1).innerText()));
    await page.getByRole('button', { name: 'New seed' }).click();
    const order2 = await drawn();
    await box('Seed').fill('2027');
    check(`${label}: a seed rebuilds its order`, order1 !== order2 && (await drawn()) === order1);
    const swo = await saved('Download the order (.docx)');
    check(`${label}: the order downloads apart from the plan`, swo.name === 'stepped-wedge-order.docx' && swo.text.includes('Confidential') && swo.text.includes('PHC 18 (plains)') && !swp.text.includes('PHC 18'));
    check(`${label}: no sideways scroll on the random order`, (await noSideScroll(page)) && (await tablesFit()));
    await shot(page, `${label}-stepped-order`);
    await page.reload();
    await page.waitForSelector('#swor-h');
    check(`${label}: the order and the design are kept in the study plan`, (await drawn()) === order1);
    await page.getByRole('button', { name: 'Sample size', exact: true }).click();
    await page.getByRole('button', { name: 'Go back to the starting values' }).click();
    await page.getByRole('link', { name: /^Next: the dates/ }).click();
    await page.waitForSelector('#swd-h');
    check(`${label}: clearing the sample size keeps the schedule`, (await box('What are the clusters?').inputValue()) === 'primary health centres' && (await text(page, '.verdict-line')) === '1 Apr 2027 to 31 Mar 2029', await text(page, '.verdict-line'));
    await page.goto(`${base}#/tool/design-chooser`);
    await page.getByRole('button', { name: 'All designs', exact: true }).click();
    await page.getByRole('button', { name: 'Stepped-wedge cluster randomised trial', exact: true }).click();
    check(`${label}: the design card leads to its sample size and its random order`, (await page.locator('a.handover[href="#/tool/stepped-wedge?tab=size"]').count()) === 1 && (await page.locator('a.handover[href="#/tool/stepped-wedge?tab=order"]').count()) === 1 && (await page.locator('.disclose.open a.handover[href^="#/tool/sampling"]').count()) === 0);

    // Phase 3i-1: reporting checklists, the check of a draft, the PRISMA flow diagram.
    await page.evaluate(() => localStorage.setItem('research:plan', JSON.stringify({ design: { id: 'cohort', variant: null } })));
    await page.goto(`${base}#/tool/reporting`);
    await page.reload();
    await page.waitForSelector('#rf-h');
    check(`${label}: the guideline for the design in the study plan comes first`, (await page.locator('.result-panel').first().innerText()).includes('Your study plan names this design: cohort study. Report it with STROBE'));
    check(`${label}: every checklist is listed by kind of study`, (await page.locator('ul.handovers.two a.handover').count()) === 20 && (await page.locator('a.handover[href="#/tool/trials?tab=checklist"]').count()) === 1, String(await page.locator('ul.handovers.two a.handover').count()));
    check(`${label}: the list of guidelines fits its width`, await noSideScroll(page));
    await shot(page, `${label}-guidelines`);
    await page.locator('.result-panel a.handover').first().click();
    await page.waitForSelector('#rc-h');
    const rch = () => text(page, '#rcr-h'), line = () => text(page, '.result-panel .verdict-line'), at = (n) => page.getByLabel(new RegExp(`^Item ${n.replace('.', '\\.')}, `));
    check(`${label}: it opens as the checklist for a cohort study`, (await rch()) === '0 of 34 entries filled in' && (await line()) === 'STROBE for a cohort study', await rch());
    await at('1a').fill('Title page');
    await page.getByLabel(/add RECORD/).check();
    check(`${label}: RECORD adds its entries beside the items they extend`, (await rch()) === '1 of 47 entries filled in' && (await at('RECORD 1.1').isVisible()) && (await line()) === 'STROBE for a cohort study, with RECORD');
    await page.getByRole('button', { name: 'Case-control', exact: true }).click();
    check(`${label}: what to report changes with the design`, (await rch()) === '1 of 46 entries filled in' && (await page.locator('.ckl').first().innerText()).includes('"a case-control study"'));
    await page.getByRole('button', { name: /^Methods: 0 of/ }).click();
    check(`${label}: an entry links to the tool that produces it`, (await page.locator('.ckrow a[href="#/tool/sample-size"]').count()) === 1);
    check(`${label}: the checklist fits its width`, await noSideScroll(page));
    const rck = await saved('Download the checklist (.docx)');
    check(`${label}: the filled checklist downloads as a Word file`, rck.name === 'strobe-checklist.docx' && rck.head.startsWith('PK') && rck.text.includes('Title page') && rck.text.includes('RECORD 22.1'));
    await page.getByLabel('Guideline', { exact: true }).selectOption('tripod');
    check(`${label}: each guideline keeps entries of its own`, (await rch()) === '0 of 48 entries filled in' && (await line()) === 'TRIPOD+AI for developing a model', await rch());
    await page.getByLabel('Guideline', { exact: true }).selectOption('strobe');
    await page.reload();
    await page.waitForSelector('#rcr-h');
    check(`${label}: the checklist is kept in the study plan`, (await at('1a').inputValue()) === 'Title page' && (await page.getByLabel(/add RECORD/).isChecked()));
    await page.getByLabel(/add RECORD/).uncheck();
    await page.getByRole('button', { name: 'Cross-sectional', exact: true }).click();
    await page.getByRole('link', { name: 'Check the draft' }).click();
    await page.waitForSelector('#rd-h');
    await page.getByRole('button', { name: /^Load an example draft/ }).click();
    check(`${label}: a draft is checked entry by entry`, (await text(page, '#rdr-h')) === 'Words found for 22 of 32 entries' && (await page.locator('.checks li.no').innerText()).includes('Nothing found for 12b, 12c, 12d, 12e, 13c, 14b, 16c, 17, 21, 22.'), await text(page, '#rdr-h'));
    check(`${label}: with the words found, and where`, (await page.locator('.ckrow').first().innerText()).includes('Title: Anaemia among women') && (await page.locator('.ckrow mark').first().innerText()) === 'cross-sectional');
    await page.getByRole('button', { name: /^Results: 6 of 10 found/ }).click();
    check(`${label}: an entry that is not found says what to report`, (await page.locator('.ckrow', { hasText: '13c' }).innerText()).includes('Not found: A flow diagram'));
    check(`${label}: no sideways scroll on the check of a draft`, await noSideScroll(page));
    await shot(page, `${label}-draft-check`);
    await page.getByRole('button', { name: 'Put these places in the checklist' }).click();
    check(`${label}: places go into blank entries only`, (await page.locator('.result-panel [role=status]').innerText()).startsWith('21 entries filled in; 1 already had a place and was left alone.'));
    check(`${label}: the pasted draft is not saved`, await page.evaluate(() => !Object.keys(localStorage).some((k) => localStorage.getItem(k).includes('forest villages'))));
    await page.getByRole('link', { name: 'Open the checklist' }).click();
    check(`${label}: and the checklist shows them`, (await rch()) === '22 of 32 entries filled in' && (await at('1a').inputValue()) === 'Title page' && (await at('1b').inputValue()) === 'Abstract' && (await page.locator('.result-panel').last().innerText()).includes('Still blank: 12b, 12c, 12d'));
    await page.getByRole('button', { name: 'Check a draft', exact: true }).click();
    check(`${label}: the draft is still there on the way back`, (await page.locator('#rd-text').inputValue()).startsWith('Anaemia among women'));
    await page.getByRole('button', { name: 'Put these places in the checklist' }).click();
    check(`${label}: nothing is filled twice`, (await page.locator('.result-panel [role=status]').innerText()).startsWith('0 entries filled in; 22 already had a place'));
    await page.getByRole('button', { name: 'Checklist', exact: true }).click();
    await page.getByRole('button', { name: 'Clear the checklist' }).click();
    await page.getByRole('button', { name: 'Keep them' }).click();
    check(`${label}: clearing the checklist is asked about first`, (await rch()) === '22 of 32 entries filled in');
    await page.getByRole('button', { name: 'Clear the checklist' }).click();
    await page.getByRole('button', { name: 'Yes, clear 22 entries' }).click();
    check(`${label}: and then done`, (await rch()) === '0 of 32 entries filled in');

    await page.goto(`${base}#/tool/literature`);
    await page.locator('a.handover[href="#/tool/reporting?tab=flow"]').click();
    await page.waitForSelector('#pf-h');
    check(`${label}: the flow diagram waits for the search`, (await text(page, '#pfr-h')) === 'The diagram appears here' && (await page.locator('.svgfig').count()) === 0);
    await page.getByRole('button', { name: /^Load an example/ }).click();
    const nbox = (name) => page.getByLabel(name, { exact: true });
    check(`${label}: the numbers of a review are worked through`, (await text(page, '#pfr-h')) === 'The numbers fit' && (await line()) === '1,584 records found, 31 studies included' && (await nbox('Reports sought').getAttribute('placeholder')) === '112');
    check(`${label}: the flow in words, for the results`, (await text(page, '.result-panel .report .say')).replace(/\u00a0/g, ' ').includes('Of the 108 assessed for eligibility, 73 were excluded: not a population-based sample (n = 41)'));
    const fsvg = (await page.locator('.svgfig').innerHTML()).replace(/\u00a0|&nbsp;/g, ' ');
    check(`${label}: and as the PRISMA 2020 diagram`, fsvg.includes('Records screened (n = 1,080)') && fsvg.includes('Embase (n = 418)'));
    const fpng = await saved('Download for Word (.png)');
    check(`${label}: the PRISMA diagram downloads as a PNG`, fpng.name === 'prisma-2020-flow-diagram.png' && fpng.head === '\u0089PNG');
    const fdoc = await saved('Download the numbers and tables (.docx)');
    check(`${label}: the study selection downloads as a Word file`, fdoc.name === 'study-selection.docx' && fdoc.text.includes('Haemoglobin not measured') && fdoc.text.includes('Date last searched'));
    check(`${label}: no sideways scroll on the PRISMA flow diagram`, await noSideScroll(page));
    await shot(page, `${label}-prisma-flow`);
    await nbox('Reports sought').fill('120');
    check(`${label}: a number that does not fit is named`, /numbers? do(es)? not fit$/.test(await text(page, '#pfr-h')) && (await page.locator('.checks li.no').first().innerText()).includes('You typed 120 reports sought, but 1,080 screened less 968 excluded gives 112'), await page.locator('.checks li.no').first().innerText());
    await nbox('Reports sought').fill('1x');
    check(`${label}: a count that is not a number stops the diagram`, (await text(page, '#pfr-h')) === 'Correct the numbers first' && (await page.locator('.svgfig').count()) === 0 && (await page.locator('.field .err').innerText()) === 'Enter a whole number');
    await nbox('Reports sought').fill('');
    await page.getByLabel('Studies were also looked for in other ways').check();
    await page.getByLabel('Source 1', { exact: true }).fill('Citation searching');
    await page.getByLabel('Number, source 1', { exact: true }).fill('19');
    await page.getByLabel('This review updates an earlier version').check();
    await nbox('Studies in the earlier version').fill('12');
    await nbox('Studies included').fill('44');
    check(`${label}: other sources and an earlier version join the diagram`, (await line()) === '1,584 records found, 44 studies included' && (await page.locator('.svgfig').innerHTML()).includes('Citation searching'), await line());
    check(`${label}: the wider diagram scrolls inside its box`, await noSideScroll(page));
    await page.reload();
    await page.waitForSelector('#pf-h');
    check(`${label}: the numbers are kept in the study plan`, (await line()) === '1,584 records found, 44 studies included');
    await page.getByRole('button', { name: 'Clear the numbers' }).click();
    await page.getByRole('button', { name: 'Yes, clear every number' }).click();
    check(`${label}: clearing the numbers empties the diagram`, (await text(page, '#pfr-h')) === 'The diagram appears here' && (await page.getByLabel('Database 1', { exact: true }).inputValue()) === '');
    await page.goto(`${base}#/tool/design-chooser`);
    await page.getByRole('button', { name: 'All designs', exact: true }).click();
    await page.getByRole('button', { name: 'Case report', exact: true }).click();
    check(`${label}: a design card leads to its checklist`, (await page.locator('a.handover[href="#/tool/reporting?tab=checklist&list=care"]').count()) === 1);

    // A damaged plan in storage must not break the tools that read it.
    await page.evaluate(() => localStorage.setItem('research:plan', JSON.stringify({ frame: 'pico', values: { pico: 'x' }, objectives: 'x', variables: 5, codebook: { a: 1 }, design: { id: 'constructor' }, ethics: 9, trials: { tidier: 'x', precis: [1], flow: { arms: [3, null] }, where: 7, hybrid: {}, indicators: { a: 1 } }, qualitative: { approach: 'descriptive', plan: { rows: [null, 3, { idi: {} }], people: [] }, power: 'x', guide: { questions: [4, null, { q: 7, probes: {} }], kind: 9 }, sat: { mode: 'codes', codes: 5, base: 'x' }, trust: [1], themes: [null, { quotes: 3, codes: {} }], mixed: { design: 'convergent', rows: ['x', { fit: 1, topic: 2 }] }, where: 'x', list: {} }, reporting: { list: 7, variant: 'x', record: 'maybe', where: { strobe: 'x', care: { 1: {} } }, flow: { databases: [null, 'x', { n: {} }], reasons: 5, dup: [], studies: true, more: 3 } }, stepped: { find: 7, kind: 'x', p0: {}, steps: [3], m: null, icc: '0.05', cac: true, same: 'yes', gap: 1, before: '99', per: -1, test: {}, rper: '7', period: 5, start: {}, every: '6.5', names: { a: 1 }, seed: [] } })));
    const planTools = [['objectives?tab=variables', 'Objectives, Hypotheses and Variables'], ['data-management', 'Data Management'], ['ethics?tab=registration', 'Ethics and Registration'], ['question?tab=title', 'Research Question Builder'], ...['intervention', 'precis', 'implementation', 'flow', 'checklist'].map((t) => [`trials?tab=${t}`, 'Trials and Operational Research']), ...['approach', 'guide', 'saturation', 'analysis', 'mixed', 'checklist'].map((t) => [`qualitative?tab=${t}`, 'Qualitative and Mixed Methods']), ...['size', 'schedule', 'order'].map((t) => [`stepped-wedge?tab=${t}`, 'Stepped-Wedge Trials']), ...['find', 'checklist', 'draft', 'flow', 'checklist&list=care'].map((t) => [`reporting?tab=${t}`, 'Reporting Checklists'])];
    let survived = 0;
    for (const [t, h] of planTools) { await page.goto(`${base}#/tool/${t}`); await page.reload(); if ((await text(page, 'h1')) === h) survived += 1; }
    check(`${label}: a damaged study plan does not break the planning tools`, survived === planTools.length, `${survived} of ${planTools.length}`);
    await page.evaluate(() => localStorage.removeItem('research:plan'));

    await page.goto(`${base}#/`);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    const dark = await page.waitForFunction(() => document.documentElement.getAttribute('data-theme'), null, { timeout: 3000 })
      .then((h) => h.jsonValue()).catch(() => null);
    await page.reload();
    await page.waitForSelector('h1');
    const kept = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    check(`${label}: dark theme applies and persists`, dark === 'dark' && kept === 'dark');
    await shot(page, `${label}-dark`);

    await page.goto(`${base}#/no-such-page`);
    check(`${label}: unknown route shows not found`, (await text(page, 'h1')).includes('not found'));

    check(`${label}: no console errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await context.close();
  }

  // Offline: open once online so the service worker saves the app, then reopen with no network.
  const context = await browser.newContext({ viewport: { width: 390, height: 800 } });
  const page = await context.newPage();
  await page.goto(base);
  await page.waitForSelector('h1');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('h1', { timeout: 10000 });
  check('offline: app reopens from its saved copy', (await text(page, 'h1')).includes('published paper'));
  await page.goto(`${base}#/tool/p-values`);
  await page.waitForSelector('.result .big');
  check('offline: tools still compute', (await text(page, '.result .big')) === 'p = 0.050');
  await context.close();
  await allTools(browser, base, check);
  await olderBrowser(browser, base, check);
} finally {
  await browser.close();
  server.close();
}

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
