/* Smoke test for #BIOSTATS-APP, run by smoke.mjs:   npm run e2e -- biostats-app [--shots <dir>]
 * At phone (360 px) and desktop (1280 px) widths: the home page under its own headings, a data set taken through description, a test,
 * regression, Table 1 and its code, a sample size, the dark theme, and the app reopening offline. The shared tools are checked in
 * detail with #RESEARCH-APP; here they must open, compute the same and name this app. */
import { start, offline } from './harness.mjs';
import { olderBrowser } from './older-browser.mjs';
import { allTools } from './all-tools.mjs';
import { allLessons } from './all-lessons.mjs';
import { classTests } from './class-test.mjs';

const app = await start('biostats-app'), { base, browser, check, shot, text, noSideScroll } = app;

try {
  for (const [label, width, height] of [['phone', 360, 780], ['desktop', 1280, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' });
    const page = await context.newPage(), errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto(base);
    await page.waitForSelector('h1');
    const heads = (await page.locator('.stage h2').allInnerTexts()).join();
    check(`${label}: home renders`, (await text(page, 'h1')).includes('sound result'));
    check(`${label}: sixteen tools under the headings of this app, and nothing in build`, (await page.locator('main a[href^="#/tool/"]').count()) === 16 && heads === 'Describe,Compare,Adjust and Follow Up,Judge a Measurement,Plan the Numbers,Pool Studies,Check and Share' && !/in build/i.test(await page.locator('main').innerText()), heads);
    check(`${label}: no sideways scroll on home`, await noSideScroll(page));
    await shot(page, `${label}-home`);

    // One data set, from its description to the results chapter.
    await page.goto(`${base}#/tool/describe`);
    await page.getByRole('button', { name: 'Load example data' }).click();
    await page.waitForSelector('text=Numeric variables');
    check(`${label}: describe summarises the example data, under the heading of this app`, (await page.locator('.restable table').count()) >= 2 && /^Tools\s*›\s*Describe$/.test(await text(page, '.crumbs')), await text(page, '.crumbs'));
    await page.goto(`${base}#/tool/tests?tab=run`);
    await page.getByLabel('Choose a test').selectOption('t2');
    await page.getByLabel('Outcome (numeric)').selectOption('Hb_registration');
    await page.getByLabel('Groups', { exact: true }).selectOption('Residence');
    check(`${label}: Welch's t on the example data`, (await text(page, '.verdict-line')).startsWith('t = −3.74, df = 56.9'), await text(page, '.verdict-line'));
    check(`${label}: no sideways scroll on a test result`, await noSideScroll(page));
    await page.getByRole('button', { name: 'R and Python code for this analysis' }).click();
    const code = await page.locator('pre.code').textContent();
    check(`${label}: the script names this app and its data file`, code.includes('# Written by #BIOSTATS-APP (dr-abhishekpanda-cm.app)') && code.includes('read.csv("biostats-app-data.csv"'), code.slice(0, 120));
    await shot(page, `${label}-test`);
    await page.goto(`${base}#/tool/regression`);
    await page.getByLabel('Outcome', { exact: true }).selectOption('Hb_registration');
    await page.getByLabel('Residence', { exact: true }).check();
    check(`${label}: linear regression runs on the same data`, /^R² = 0\.\d{3}, F\(1, 118\)/.test(await text(page, '.verdict-line')), await text(page, '.verdict-line'));
    await page.goto(`${base}#/tool/results-text`);
    await page.getByLabel('Columns by group (optional)').selectOption('Residence');
    for (const v of ['Age', 'Hb registration', 'Trimester']) await page.getByLabel(v, { exact: true }).check();
    check(`${label}: Table 1 by residence`, /Rural \(n = \d+\)/.test(await page.locator('.restable thead').first().textContent()) && (await text(page, '.report .say')).startsWith('The analysis included 120 participants'));
    // Table 1 is wider than a phone: it scrolls inside its frame, with the first column in view, and the keyboard reaches it.
    const moved = await page.evaluate(() => { const w = document.querySelector('.tablewrap.scrolls'), th = w?.querySelector('tbody th'); if (!w) return 'fits'; const a = th.getBoundingClientRect().left; w.scrollLeft = 150; return w.scrollLeft === 150 && w.tabIndex === 0 && Math.abs(th.getBoundingClientRect().left - a) < 1.5 ? 'stays' : 'lost'; });
    check(`${label}: a table wider than the screen keeps its first column in view`, moved === (width < 400 ? 'stays' : 'fits') && (await noSideScroll(page)), moved);

    // Tools that other apps have too.
    await page.goto(`${base}#/tool/sample-size`);
    await page.waitForSelector('.result .big');
    check(`${label}: prevalence sample size is 323 (Lwanga and Lemeshow)`, (await text(page, '.report .say')).includes('a sample of 323'));
    await page.goto(`${base}#/tool/measures?tab=two&design=case-control`);
    await page.waitForSelector('h1');
    check(`${label}: a shared tool opens with its preset`, (await page.getByRole('button', { name: 'Case-control', exact: true }).getAttribute('aria-pressed')) === 'true');
    await page.goto(`${base}#/tool/meta-analysis`);
    check(`${label}: meta-analysis pools the example studies, and offers no tool that this app lacks`, (await text(page, '#ma-h')) === 'Pooled odds ratio 0.63' && !(await page.getByRole('button', { name: /GRADE/ }).count()), await text(page, '#ma-h'));
    await page.goto(`${base}#/tool/ethics`);
    await page.waitForSelector('h1');
    check(`${label}: a tool of another app ends in a message`, /not found/i.test(await text(page, 'h1')));

    // A path that leads on to another app.
    await page.goto(`${base}#/path/mbbs-statistics`);
    await page.waitForSelector('.route');
    const away = await page.locator('.away a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    check(`${label}: a path names the lessons that another app has`, away.join() === '/research-app/#/learn/question,/research-app/#/learn/data-management', away.join());

    await page.goto(`${base}#/`);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    await page.reload();
    await page.waitForSelector('h1');
    check(`${label}: dark theme persists`, (await page.evaluate(() => document.documentElement.getAttribute('data-theme'))) === 'dark');
    check(`${label}: no console errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await context.close();
  }

  await offline(app, 'sound result', async (page) => {
    await page.goto(`${base}#/tool/p-values`);
    await page.waitForSelector('.result .big');
    check('offline: tools still compute', (await text(page, '.result .big')) === 'p = 0.050');
  });
  await allTools(browser, base, check);
  await classTests(browser, base, check, 'biostats');
  await allLessons(browser, base, check, 'biostats');
  await olderBrowser(browser, base, check);
} finally {
  await app.close();
}
app.done();
