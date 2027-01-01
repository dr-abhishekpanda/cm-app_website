/* Every lesson and every practice set of an app at its three depths, on a small phone (320 px) and on a desktop: no page errors,
 * no sideways scroll, no blocks that touch, links that lead somewhere, and a set that can be worked through to its result.
 * Then one set in detail: marking, a set left and taken up again, the code, the link, the paper, the best score.
 * The right answers come from the same generator (engine/practice.js), so the page is held to them. Used by smoke.mjs and epi-app.mjs. */
import { readFile } from 'node:fs/promises';
import { DEPTHS, makeSet, readCode, answerText, unmark } from '../../engine/practice.js';
import { BANKS } from '../../modules/practice/index.js';

const plain = (t) => unmark(t).replace(/\u00a0/g, ' '); // the page uses non-breaking spaces, and shows marked text as code

/** What stands too close together or runs over the edge, and the links on the page. */
const look = (page) => page.evaluate(() => {
  const name = (e) => `${e.tagName.toLowerCase()}${typeof e.className === 'string' && e.className ? `.${e.className.trim().split(/\s+/).join('.')}` : ''}`;
  const touching = [];
  for (const st of document.querySelectorAll('.stack,.explore,.lesson,.lesson section,.lesson section > div:not([class]),.question')) {
    const kids = [...st.children].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height > 0);
    for (let i = 1; i < kids.length; i++) {
      const a = kids[i - 1].getBoundingClientRect(), b = kids[i].getBoundingClientRect();
      if (b.top - a.bottom < 4 && b.left < a.right && a.left < b.right) touching.push(`${name(kids[i - 1])} + ${name(kids[i])}`);
    }
  }
  const cut = [...document.querySelectorAll('.lesson *, .question *')].filter((e) => { const s = getComputedStyle(e); return e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1 && s.overflowX === 'hidden' && s.position !== 'absolute' && !e.closest('.vh'); }).map(name);
  return { wide: document.documentElement.scrollWidth > window.innerWidth + 1, touching, cut, links: [...document.querySelectorAll('.lesson a[href^="#/"]')].map((a) => a.getAttribute('href')) };
});

export async function allLessons(browser, base, check, store) {
  const say = (xs) => [...new Set(xs)].slice(0, 5).join(' | ');
  let id = null; // the first practice set of this app, worked through in detail below
  const settle = (page) => page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 25))));
  for (const [label, width] of [['small phone', 320], ['desktop', 1280]]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
    const page = await context.newPage(), errors = [], wide = [], touching = [], links = new Set(), odd = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const ids = async (view) => { await page.goto(`${base}#/${view}`); await page.waitForSelector('h1'); await settle(page); return page.locator(`main a[href^="#/${view}/"]`).evaluateAll((as, v) => as.map((a) => a.getAttribute('href').slice(v.length + 3)), view); };
    const lessons = await ids('learn'), sets = await ids('practice');
    id = sets.find((x) => lessons.includes(x));
    let sections = 0;
    for (const id of lessons) { // eslint-disable-line no-shadow
      await page.goto(`${base}#/learn/${id}`); await page.waitForSelector('.lesson section');
      let before = 0;
      for (const depth of ['Basic', 'Intermediate', 'Advanced']) {
        await page.locator('.levels').getByRole('button', { name: depth, exact: true }).click(); await settle(page);
        for (const d of await page.locator('.lesson .disclose button[aria-expanded="false"]').all()) if (await d.isVisible()) await d.click();
        const n = await page.locator('.lesson > section').count(), seen = await look(page);
        if (n <= before) odd.push(`${id}: ${depth} adds nothing`);
        before = n; sections += depth === 'Advanced' ? n : 0;
        if (seen.wide) wide.push(`${id} ${depth}`); touching.push(...seen.touching.map((x) => `${id} ${depth}: ${x}`)); odd.push(...seen.cut.map((x) => `${id}: ${x} is cut`));
        seen.links.forEach((l) => links.add(l));
      }
      if ((await page.locator('.lesson .refs li').count()) < 3) odd.push(`${id}: fewer than three references`);
    }
    for (const id of sets) for (const depth of DEPTHS) { // eslint-disable-line no-shadow
      await page.goto('about:blank'); await page.goto(`${base}#/practice/${id}?set=${depth[0].toUpperCase()}1234`); await page.waitForSelector('.question');
      const want = makeSet(BANKS[id], { depth, seed: 1234 });
      for (let i = 0; i < want.length; i++) {
        if (!plain(await page.locator('.question .stem').innerText()).startsWith(plain(want[i].stem).slice(0, 40))) odd.push(`${id} ${depth} ${i + 1}: another question than its code gives`);
        await page.getByRole('button', { name: 'Show the answer' }).click();
        if (!plain(await page.locator('.feedback').innerText()).includes(plain(answerText(want[i])))) odd.push(`${id} ${depth} ${i + 1}: another answer than its code gives`);
        if (width < 400 || i === 0) { const seen = await look(page); if (seen.wide) wide.push(`${id} set ${depth}`); touching.push(...seen.touching.map((x) => `${id} set ${depth}: ${x}`)); }
        await page.locator('.question .go').click();
      }
      if (width < 400) for (const d of await page.locator('ol.review .dhead').all()) await d.click();
      const seen = await look(page); if (seen.wide) wide.push(`${id} result`); touching.push(...seen.touching.map((x) => `${id} result: ${x}`));
      if (!/^0 of 8/.test(await page.locator('.verdict-line').innerText())) odd.push(`${id} ${depth}: no result`);
    }
    const lost = [];
    if (width > 1000) for (const l of links) { await page.goto(`${base}${l}`); if (/not found|could not be shown/i.test(await page.locator('h1').first().innerText())) lost.push(l); }
    check(`${label}: ${lessons.length} lessons at three depths and ${sets.length} practice sets work without errors (${sections} sections)`, lessons.length > 0 && sets.length > 0 && !errors.length && !odd.length, say([...errors, ...odd]));
    check(`${label}: no lesson and no practice set scrolls sideways`, !wide.length, say(wide));
    check(`${label}: blocks keep their distance in lessons and practice sets`, !touching.length, say(touching));
    if (width > 1000) check(`${label}: every link in a lesson leads to a page of this app (${links.size})`, !lost.length, say(lost));
    await context.close();
  }

  // One set in detail
  const context = await browser.newContext({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block', acceptDownloads: true });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  const page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const code = 'B4321', set = makeSet(BANKS[id], readCode(code).set), open = `${base}#/practice/${id}?set=${code}`;
  /** Give an answer: the right one, or a wrong one. */
  const answer = async (q, right = true) => {
    if (q.options) { const o = right ? [].concat(q.answer) : [q.options.find((x) => x !== q.answer && !q.answer.includes(x))]; for (const x of o) await page.locator('label.ans', { has: page.getByText(x, { exact: true }) }).first().click(); }
    else await page.locator('.ansbox input').fill(right ? (q.kind === 'p' ? String(q.answer) : String(Number(q.answer.toFixed(q.dp ?? 0)))) : String(q.answer * 7 + 13));
    await page.getByRole('button', { name: 'Check', exact: true }).click();
  };
  await page.goto(open); await page.waitForSelector('.question');
  await page.getByRole('button', { name: 'Check', exact: true }).click();
  check('practice: an empty answer asks for one', (await page.locator('.question .err').count()) === 1 && (await page.locator('.feedback .callout').count()) === 0);
  await answer(set[0], false);
  check('practice: a wrong answer is marked, with the right one and the working', /Not quite/.test(await page.locator('.feedback').innerText()) && (await page.locator('.feedback').innerText()).includes(answerText(set[0])) && (await page.locator('.feedback').innerText()).includes(set[0].solution[0]));
  await page.locator('.question .go').click(); await answer(set[1]);
  check('practice: a right answer is marked right', /Correct/.test(await page.locator('.feedback').innerText()) && /1 of 2 right/.test(await page.locator('.question .score').innerText()));
  await page.goto(`${base}#/tool/${id}`); await page.waitForSelector('main h1'); await page.goto(`${base}#/practice/${id}`); await page.waitForSelector('.question');
  check('practice: a set left for a tool goes on where it stopped', /Question 3 of 8/.test(await page.locator('.qhead').innerText()) && (await page.locator('#set-h').innerText()).includes(code) && (await page.locator('.question .stem').innerText()) === set[2].stem);
  for (let i = 2; i < 8; i++) { await answer(set[i]); await page.locator('.question .go').click(); }
  check('practice: the result, and a second round of what was missed', /7 of 8 right \(88%\)/.test(await page.locator('.verdict-line').innerText()));
  await page.getByRole('button', { name: 'Try the one you missed' }).click(); await answer(set[0]); await page.locator('.question .go').click();
  check('practice: the second round does not change the score', /1 of 1 right/.test(await page.locator('.verdict-line').innerText()) && (await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).best.basic, `${store}:practice:${id}`)) === 88);
  await page.locator('.codeform input').fill('Z99'); await page.getByRole('button', { name: 'Open this set' }).click();
  const refused = await page.locator('.codeform .err').count();
  await page.locator('.codeform input').fill('i 1234'); await page.getByRole('button', { name: 'Open this set' }).click();
  check('practice: a code opens its set, and a wrong one is refused', refused === 1 && (await page.locator('#set-h').innerText()).includes('I1234') && (await page.locator('.question .stem').innerText()) === makeSet(BANKS[id], readCode('I1234').set)[0].stem);
  await page.getByRole('button', { name: 'Copy the link to this set' }).click();
  const link = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  check('practice: the link for a class carries the code', link.endsWith(`#/practice/${id}?set=I1234`), link.slice(-40));
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Question paper (Word)' }).click()]);
  const bytes = await readFile(await file.path());
  check('practice: the question paper is a Word file', file.suggestedFilename() === `practice-${id}-i1234.docx` && bytes.subarray(0, 2).toString() === 'PK', file.suggestedFilename());
  await page.goto(`${base}#/practice`); await page.waitForSelector(`a[href="#/practice/${id}"]`);
  const card = await page.locator(`a[href="#/practice/${id}"]`).innerText();
  await page.goto(`${base}#/learn/${id}`); await page.waitForSelector('.lesson section'); await page.getByLabel('I have read this lesson').check();
  await page.goto(`${base}#/learn`); await page.waitForSelector(`a[href="#/learn/${id}"]`);
  check('practice and lessons: the cards show the best score and what has been read', /Basic: 88%/.test(card) && /Read/.test((await page.locator(`a[href="#/learn/${id}"] .pill`).allInnerTexts()).join(' ')), card.replace(/\s+/g, ' ').slice(-60));
  await page.evaluate(([k, l]) => { localStorage.setItem(k, '{"best":"x","now":{"code":"constructor","marks":7}}'); localStorage.setItem(l, '[1]'); }, [`${store}:practice:${id}`, `${store}:learn`]);
  await page.goto('about:blank'); await page.goto(`${base}#/practice/${id}?set=nonsense`); await page.waitForSelector('.question');
  check('practice: damaged records and a wrong address still open a set', (await page.locator('.codeform .err').count()) === 1 && /Question 1 of 8/.test(await page.locator('.qhead').innerText()) && !errors.length, errors[0]);
  await context.close();
}
