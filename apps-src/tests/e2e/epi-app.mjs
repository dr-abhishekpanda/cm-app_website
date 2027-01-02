/* Smoke test for #EPI-APP, run by smoke.mjs:   npm run e2e -- epi-app [--shots <dir>]
 * At phone (360 px) and desktop (1280 px) widths: the home page, the outbreak tools on the example
 * wedding-lunch outbreak and on typed counts, a shared tool and the design chooser, no sideways
 * scroll, tables that fit, the dark theme, and the app reopening offline. */
import { start, offline } from './harness.mjs';
import { olderBrowser } from './older-browser.mjs';
import { allTools } from './all-tools.mjs';
import { allLessons } from './all-lessons.mjs';
import { classTests } from './class-test.mjs';

const app = await start('epi-app'), { base, browser, check, shot, text, noSideScroll, tablesFit } = app;

try {
  for (const [label, width, height] of [['phone', 360, 780], ['desktop', 1280, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' });
    const page = await context.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto(base);
    await page.waitForSelector('h1');
    check(`${label}: home renders`, (await text(page, 'h1')).includes('public health action'));
    check(`${label}: ten tools under the headings of this app, and nothing in build`, (await page.locator('main a[href^="#/tool/"]').count()) === 10 && (await page.locator('.stage h2').allInnerTexts()).join() === 'Begin,Measure,Investigate,Test and Protect,Study' && !/in build/i.test(await page.locator('main').innerText()), (await page.locator('.stage h2').allInnerTexts()).join());
    check(`${label}: no sideways scroll on home`, await noSideScroll(page));
    await shot(page, `${label}-home`);

    await page.goto(`${base}#/tool/outbreak`);
    await page.waitForSelector('#ec-h');
    check(`${label}: typed counts by date give a daily curve`, (await text(page, '#ec-h')) === '44 cases over 9.0 days' && (await text(page, '.verdict-line')) === 'Peak 9 Aug (11 cases); 1-day intervals', `${await text(page, '#ec-h')} | ${await text(page, '.verdict-line')}`);
    await page.getByRole('button', { name: 'Load example outbreak (wedding lunch)' }).click();
    await page.waitForFunction(() => document.querySelector('#ec-h')?.textContent === '74 cases over 18 hours');
    check(`${label}: the wedding lunch gives a 3-hour curve`, (await text(page, '.verdict-line')) === 'Peak 14 Mar 21:00 to 00:00 (23 cases); 3-hour intervals', await text(page, '.verdict-line'));
    check(`${label}: the curve is drawn`, (await page.locator('svg.epicurve rect.bar.epi').count()) === 7);
    await page.getByRole('button', { name: 'Incubation period of the suspected agent' }).click();
    await page.getByLabel('Minimum, hours').fill('4');
    await page.getByLabel('Average, hours').fill('11');
    await page.getByLabel('Maximum, hours').fill('23');
    await page.waitForSelector('svg.epicurve rect.band');
    check(`${label}: probable period of exposure`, (await page.locator('.result-panel .stats').first().innerText()).includes('14 Mar 11:30 to 14 Mar 13:45'));
    check(`${label}: no sideways scroll on the curve`, await noSideScroll(page));
    check(`${label}: curve tables fit their width`, await tablesFit(page));
    await shot(page, `${label}-curve`);
    await page.getByRole('button', { name: 'R and Python code for this analysis' }).click();
    check(`${label}: curve R code reads day-first dates`, (await page.locator('pre.code').textContent()).includes('format = "%d/%m/%Y"'));
    check(`${label}: the script names this app and its data file`, (await page.locator('pre.code').textContent()).includes('# Written by #EPI-APP (dr-abhishekpanda-cm.app)') && (await page.locator('pre.code').textContent()).includes('read.csv("epi-app-data.csv"'));

    await page.getByRole('button', { name: 'Attack rates', exact: true }).click();
    await page.getByLabel('Attack rate by').selectOption('Age_group');
    check(`${label}: attack rate by age group`, (await text(page, '#arr-h')) === 'Attack rate 40.9%' && (await text(page, '.verdict-line')) === '95% CI 34.1% to 48.0% (Wilson); 76 of 186', `${await text(page, '#arr-h')} | ${await text(page, '.verdict-line')}`);
    check(`${label}: attack-rate tables fit their width`, await tablesFit(page));
    await shot(page, `${label}-attack`);

    await page.getByRole('button', { name: 'Food-specific', exact: true }).click();
    check(`${label}: mutton curry stands out`, (await text(page, '#fr-h')) === 'Highest risk ratio: Mutton curry' && (await text(page, '.verdict-line')) === 'RR 6.12 (95% CI 2.81 to 13.3, Katz); eaten by 92% of cases', `${await text(page, '#fr-h')} | ${await text(page, '.verdict-line')}`);
    check(`${label}: no sideways scroll on the food table`, await noSideScroll(page));
    check(`${label}: food tables fit their width`, await tablesFit(page));
    await shot(page, `${label}-food`);

    await page.getByRole('button', { name: 'Incubation period', exact: true }).click();
    check(`${label}: incubation period from the lunch`, (await text(page, '#inc-h')) === 'Median incubation 10.6 hours' && (await text(page, '.verdict-line')) === 'IQR 8.6 to 14.5; range 4.8 to 22.8 hours (n = 74)', `${await text(page, '#inc-h')} | ${await text(page, '.verdict-line')}`);
    check(`${label}: incubation tables fit their width`, await tablesFit(page));
    await shot(page, `${label}-incubation`);

    await page.goto(`${base}#/tool/design-chooser?tab=plan&goal=vaccine&vdata=tested`);
    await page.waitForSelector('#dc-h');
    check(`${label}: the design chooser opens from a link`, (await text(page, '#dc-h')) === 'Test-negative design');
    // A link followed one frame after the chooser is drawn, which is when it writes its answers into the address.
    const kept = await page.evaluate(async () => {
      const frame = () => new Promise((ok) => requestAnimationFrame(() => ok())), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      let opened = 0;
      for (let i = 0; i < 6; i++) {
        location.hash = '#/'; while (document.querySelector('#dc-h')) await wait(5);
        location.hash = `#/tool/design-chooser?tab=plan&goal=vaccine&vdata=${i % 2 ? 'tested' : 'coverage'}`;
        while (!document.querySelector('#dc-h')) await new Promise((ok) => { const o = new MutationObserver(() => { o.disconnect(); ok(); }); o.observe(document.body, { childList: true, subtree: true }); });
        await frame();
        location.hash = '#/tool/sampling';
        for (let t = 0; t < 100 && !document.querySelector('#sm-h'); t++) await wait(10);
        opened += document.querySelector('#sm-h') ? 1 : 0;
      }
      return opened;
    });
    check(`${label}: a link followed as soon as the chooser is drawn opens`, kept === 6, `${kept} of 6`);
    await page.goto(`${base}#/tool/measures?tab=two&design=cross`);
    await page.waitForSelector('h1');
    check(`${label}: a shared tool opens with its preset`, (await page.getByRole('button', { name: 'Cross-sectional', exact: true }).getAttribute('aria-pressed')) === 'true');

    await page.goto(`${base}#/tool/sampling`);
    await page.waitForSelector('#sm-h');
    await page.getByLabel('Seed').fill('48213');
    await page.waitForSelector('.unitgrid');
    check(`${label}: sampling names this app in the methods sentence`, (await text(page, '.report .say')).endsWith('(#EPI-APP, seed 48213).'), await text(page, '.report .say'));

    await page.goto(`${base}#/tool/data-sources`);
    await page.waitForSelector('#fr-h');
    check(`${label}: a figure leads to its sources`, (await text(page, '#fr-h')) === 'Immunisation coverage' && (await text(page, '.verdict-line')) === 'Two sources reach the district.', await text(page, '.verdict-line'));
    await page.getByLabel('The figure').selectOption('infants');
    await page.getByRole('button', { name: 'Block or village', exact: true }).click();
    check(`${label}: where no source reaches, it says so`, (await text(page, '.verdict-line')) === 'No source reaches the block, the health centre or the village.', await text(page, '.verdict-line'));
    await page.getByRole('button', { name: 'All sources', exact: true }).click();
    check(`${label}: the table of sources fits`, (await noSideScroll(page)) && (await tablesFit(page)));
    await page.getByRole('button', { name: 'Expected numbers', exact: true }).click();
    await page.getByLabel('Rates of').selectOption('Odisha');
    await page.getByRole('button', { name: 'Rural', exact: true }).click();
    await page.getByLabel('How many?').fill('61');
    check(`${label}: births to expect, and the register held against them`, (await text(page, '#xr-h')) === 'About 84 births a year' && (await page.locator('.report .say').last().innerText()).startsWith('In a year, 61 pregnant women were registered, 66.4% of the 92 expected'), await page.locator('.report .say').last().innerText());
    check(`${label}: expected numbers fit`, (await noSideScroll(page)) && (await tablesFit(page)));
    await shot(page, `${label}-expected`);
    await page.getByRole('button', { name: 'Two lists', exact: true }).click();
    check(`${label}: two lists give the whole`, (await text(page, '#lr-h')) === 'About 30 altogether' && (await text(page, '.verdict-line')) === '95% CI 26 to 49. 24 are known, and about 6 are in neither list.', await text(page, '.verdict-line'));
    await page.getByLabel('In both').fill('0');
    check(`${label}: without a match there is no estimate`, (await page.locator('#lr-h').count()) === 0 && (await page.locator('.callout').first().innerText()).includes('Without a single name in both lists'));

    await page.goto(`${base}#/tool/transmission`);
    await page.waitForSelector('#hr-h');
    check(`${label}: herd immunity for measles`, (await text(page, '#hr-h')) === 'Each case infects 2.9 others' && (await text(page, '.report .say')).includes('93.3% of the population must be immune'), await text(page, '#hr-h'));
    for (const [tab, id, want, line] of [
      ['epidemic', '#er-h', '89% infected, or 72% with the measure', 'Of the 50,000 people not immune at the start. The peak comes on day 57, with the measure on day 72.'],
      ['growth', '#gr-h', 'Cases double every 2.3 days', '95% CI 1.8 to 3.2 days'], ['contacts', '#cr-h', 'Highest among spouses: 14.3%', 'All contacts: 1.3% (33 of 2,599), 95% CI 0.91% to 1.78%'],
    ]) {
      await page.goto(`${base}#/tool/transmission?tab=${tab}`);
      await page.waitForSelector(id);
      check(`${label}: transmission, ${tab}`, (await text(page, id)) === want && (await text(page, '.verdict-line')) === line, `${await text(page, id)} | ${await text(page, '.verdict-line')}`);
      check(`${label}: transmission, ${tab}: fits its width`, (await noSideScroll(page)) && (await tablesFit(page)));
      await shot(page, `${label}-${tab}`);
    }
    await page.goto(`${base}#/tool/transmission?tab=diseases&disease=nipah`);
    await page.waitForSelector('#ds-h');
    check(`${label}: a disease opens from a link, with its source`, (await text(page, '#ds-h')) === 'Nipah' && (await page.locator('main').innerText()).includes('Arunkumar G'), await text(page, '#ds-h'));
    check(`${label}: the table of diseases fits`, (await noSideScroll(page)) && (await tablesFit(page)));
    await page.goto(`${base}#/learn`);
    await page.waitForSelector('.stage h2');
    check(`${label}: eleven lessons, one of them without a tool`, (await page.locator('main .stage a[href^="#/learn/"]').count()) === 11 && (await page.locator('main a[href="#/learn/epidemiology"]').count()) >= 1, String(await page.locator('main .stage a[href^="#/learn/"]').count()));
    await page.goto(`${base}#/tool/epidemiology`);
    await page.waitForSelector('h1');
    check(`${label}: a lesson without a tool offers none`, !/undefined/.test(await page.locator('main').innerText()) && (await page.locator('#fr-h, .panel').count()) === 0, await text(page, 'h1'));

    await page.goto(`${base}#/`);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    await page.reload();
    await page.waitForSelector('h1');
    check(`${label}: dark theme persists`, (await page.evaluate(() => document.documentElement.getAttribute('data-theme'))) === 'dark');
    check(`${label}: no console errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await context.close();
  }

  await offline(app, 'public health action', async (page) => {
    await page.goto(`${base}#/tool/outbreak`);
    await page.waitForSelector('#ec-h');
    check('offline: tools still compute', (await text(page, '#ec-h')) === '44 cases over 9.0 days');
  });
  await allTools(browser, base, check);
  await classTests(browser, base, check, 'epi');
  await allLessons(browser, base, check, 'epi');
  await olderBrowser(browser, base, check);
} finally {
  await app.close();
}
app.done();
