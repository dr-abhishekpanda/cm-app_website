/* Paths through the lessons and class tests, in a real browser. What the pages show is held to the functions behind them
 * (modules/learn/paths.js, engine/classtest.js). Used by smoke.mjs and epi-app.mjs. */
import { readFile } from 'node:fs/promises';
import { answerText, unmark } from '../../engine/practice.js';
import { EDITIONS, NEWEST, arrange, makeTest, readSlips, readTestCode, testCode, testResult } from '../../engine/classtest.js';
import { classResult, readClass } from '../../engine/itemanalysis.js';
import { qrCode, qrPath } from '../../engine/qr.js';
import { pathsOf } from '../../modules/learn/paths.js';
import { BANKS } from '../../modules/practice/index.js';

const plain = (t) => unmark(t).replace(/\u00a0/g, ' ');
const look = (page) => page.evaluate(() => {
  const name = (e) => `${e.tagName.toLowerCase()}${typeof e.className === 'string' && e.className ? `.${e.className.trim().split(/\s+/).join('.')}` : ''}`, touching = [];
  for (const st of document.querySelectorAll('.stack,.question,.testrun,.pathgrid,.route,main.page > div,.split,.board')) {
    const kids = [...st.children].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height > 0);
    for (let i = 1; i < kids.length; i++) { const a = kids[i - 1].getBoundingClientRect(), b = kids[i].getBoundingClientRect(); if (!st.matches('.route') && b.top - a.bottom < 4 && b.left < a.right && a.left < b.right) touching.push(`${name(kids[i - 1])} + ${name(kids[i])}`); }
  }
  return { wide: document.documentElement.scrollWidth > window.innerWidth + 1, touching };
});

export async function classTests(browser, base, check, store) {
  const say = (xs) => [...new Set(xs)].slice(0, 5).join(' | ');
  for (const [label, width] of [['small phone', 320], ['desktop', 1280]]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block', acceptDownloads: true });
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    const page = await context.newPage(), errors = [], ugly = [];
    page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const see = async (what) => { await page.waitForTimeout(40); const s = await look(page); if (s.wide) ugly.push(`${what} scrolls sideways`); ugly.push(...s.touching.map((x) => `${what}: ${x}`)); };
    const open = async (hash, wait = 'main h1') => { await page.goto('about:blank'); await page.goto(base + hash); await page.waitForSelector(wait); };

    /* Paths */
    await open('#/learn');
    const lessons = await page.locator('main a[href^="#/learn/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href').slice(8))), paths = pathsOf(lessons);
    await see('the lessons');
    const listed = await page.locator('.paths a').evaluateAll((as) => as.map((a) => a.getAttribute('href').slice(7))), lost = [];
    for (const p of paths) {
      await open(`#/path/${p.id}`, '.route'); await see(p.id);
      const links = await page.locator('main a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      if ((await page.locator('.route li').count()) !== p.steps.length) lost.push(`${p.id}: steps`);
      for (const l of links.filter((x) => x.startsWith('#/learn/'))) if (!lessons.includes(l.slice(8).split('?')[0])) lost.push(`${p.id}: ${l}`);
      for (const l of links.filter((x) => !x.startsWith('#'))) if (!/^\/[a-z-]+\/#\/learn\/[a-z-]+$|^https:\/\//.test(l)) lost.push(`${p.id}: ${l}`);
    }
    check(`${label}: ${paths.length} paths open, each with its lessons, and every link leads somewhere`, paths.length > 1 && listed.join() === paths.map((p) => p.id).join() && !lost.length && !errors.length, say([...lost, ...errors]));
    const p = paths[0], [one, two] = p.steps;
    await open(`#/path/${p.id}`, '.route'); await page.getByRole('link', { name: /^Begin/ }).click(); await page.waitForSelector('.wayon');
    await page.locator('.wayon a.btn').click(); await page.waitForSelector(`.wayon`);
    const at = await page.evaluate(() => location.hash);
    await open(`#/path/${p.id}`, '.route');
    check(`${label}: on a path, "Next" marks the lesson as read and leads to the next one`, at === `#/learn/${two.id}?path=${p.id}` && (await page.locator('.route li.done').count()) === 1 && (await page.locator('.route li.now').count()) === 1 && (await page.evaluate(([k, id]) => JSON.parse(localStorage.getItem(k))[id], [`${store}:learn`, one.id])) === true, at);

    /* A teacher makes a test */
    await page.getByRole('link', { name: 'Make a test from this path' }).click(); await page.waitForSelector('.testcode');
    await page.getByLabel('Questions', { exact: true }).selectOption('10'); await page.getByLabel('Time').selectOption('15'); await page.getByLabel('Orders').selectOption('4'); await page.getByLabel('Title of the paper').fill('Unit Test 1');
    const first = await page.locator('.testcode').innerText(); await page.getByRole('button', { name: 'Other questions' }).click();
    const code = await page.locator('.testcode').innerText(), { test } = readTestCode(code), paper = makeTest(BANKS, test), topics = p.steps.map((s) => s.id);
    check(`${label}: a path fills in the topics, and "Other questions" draws a new test`, first !== code && test.n === 10 && [...test.topics].sort().join() === [...topics].sort().join() && paper.length === 10, `${first} ${code}`);
    for (const d of await page.locator('.split .dhead').all()) await d.click();
    for (const d of await page.locator('ol.review .dhead').all()) await d.click();
    await see('making a test');
    const shown = (await page.locator('ol.review').innerText()).replace(/\u00a0/g, ' ');
    check(`${label}: the teacher can read every question with its answer`, paper.every((q) => shown.includes(plain(q.stem)) && shown.includes(plain(answerText(q).split('; ')[0]))));
    const files = [];
    for (const name of ['Question paper (Word)', 'Answers (Word)']) { const [f] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name }).click()]); files.push([f.suggestedFilename(), (await readFile(await f.path())).toString('latin1')]); }
    check(`${label}: the paper in four orders and the answers are Word files of their own`, files[0][0] === `test-${code.toLowerCase()}.docx` && files[1][0] === `test-${code.toLowerCase()}-answers.docx` && files.every(([, b]) => b.startsWith('PK') && b.includes('Paper D') && b.includes('Unit Test 1')) && !files[0][1].includes('Working') && files[1][1].includes('Working'), files.map((f) => f[0]).join(' '));
    await page.getByRole('button', { name: 'Copy the link' }).click(); const link = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
    await page.getByRole('link', { name: /Show it on the board/ }).click(); await page.waitForSelector('.qr'); await see('the board');
    check(`${label}: the board shows the code, and a QR code of the same link`, link.endsWith(`#/test?c=${code}&min=15`) && (await page.locator('.testcode').innerText()) === code && (await page.locator('.qr path').getAttribute('d')) === qrPath(qrCode(link)), link);

    /* A student takes it */
    await open('#/test'); await page.getByLabel('Code of the test').fill(code.slice(0, -1) + (code.endsWith('A') ? 'B' : 'A')); await page.getByRole('button', { name: 'Open the test' }).click();
    const refused = await page.locator('.err').innerText();
    await page.getByLabel('Code of the test').fill(code.toLowerCase().replace(/-/g, ' ')); await page.getByRole('button', { name: 'Open the test' }).click(); await page.waitForSelector('#st-h'); await see('before the start');
    check(`${label}: a code with a mistake is refused, and typed in small letters it opens`, /One character is wrong/.test(refused));
    await open(`#/test?c=${code}&min=15`, '#st-h');
    await page.getByLabel('Name').fill('Asha Patel'); await page.getByLabel('Roll number').fill('23'); await page.getByRole('button', { name: 'Start the test' }).click(); await page.waitForSelector('.testrun');
    const order = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).now.order, `${store}:classtest`), mine = arrange(paper, order, code), given = {}, odd = [];
    let warned = 0;
    for (let i = 0; i < mine.length; i++) {
      const q = mine[i];
      if ((await page.locator('.qhead').innerText()) !== `Question ${i + 1} of 10` || plain(await page.locator('.stem').innerText()) !== plain(q.stem)) odd.push(`${i + 1}: another question`);
      if (await page.locator('.ans.right, .callout').count()) odd.push(`${i + 1}: the answer shows`);
      if (i % 5 !== 4) { // the fifth and the tenth stay open
        const right = i % 3 !== 1;
        if (q.options) { const o = right ? [].concat(q.answer) : [q.options.find((x) => !q.answer.includes(x))]; for (const x of o) await page.locator('.ans', { has: page.locator(`input[value=${JSON.stringify(x)}]`) }).click(); given[q.no] = q.kind === 'multi' ? o : o[0]; }
        else { const t = right ? (q.kind === 'p' ? String(q.answer) : String(Number(q.answer.toFixed((q.dp ?? 0) + 1)))) : 'twelve'; await page.locator('.ansbox input').fill(t); given[q.no] = t; }
      }
      if (i === 0 || width < 400) await see(`question ${i + 1}`);
      if (i === 5) { await page.reload(); await page.waitForSelector('.testrun'); await page.locator('.qgrid button').nth(5).click(); }
      if (i < 9) { await page.getByRole('button', { name: /^Next/ }).click(); if (await page.locator('.testrun .err').count()) { warned++; await page.getByRole('button', { name: /^Next/ }).click(); } }
    }
    const unread = mine.filter((q, i) => i % 5 !== 4 && !q.options && given[q.no] === 'twelve').length;
    check(`${label}: the questions of the code in an order of one's own, without an answer, and a reload loses nothing`, !odd.length && /8 of 10 Answered/.test(await page.locator('#aq-h').innerText()) && warned === unread, `${say(odd)} warned ${warned} of ${unread}`);
    await page.getByRole('button', { name: 'Hand in', exact: true }).click(); const asks = await page.locator('[aria-label="Hand in"]').innerText(); await see('handing in');
    await page.getByRole('button', { name: 'Yes, hand in' }).click(); await page.waitForSelector('#re-h'); await see('the result');
    const want = testResult(paper, given), slipOf = await page.locator('.slip').innerText(), [slip] = readSlips(slipOf);
    check(`${label}: handing in asks about open questions, then shows the result of the engine`, /Not answered: 5 and 10/.test(asks) && (await page.locator('#re-h').innerText()) === `${want.right} of 10 Right` && (await page.locator('ol.review li.yes').count()) === want.right, await page.locator('#re-h').innerText());
    check(`${label}: the slip for the teacher can be read back`, slip && slip.ok && slip.code === code && slip.name === 'Asha Patel' && slip.roll === '23' && slip.words.length === 10 && (await page.getByRole('link', { name: 'Send by WhatsApp' }).getAttribute('href')).startsWith('https://wa.me/?text=Class%20test'));
    await page.getByRole('button', { name: 'Take it again' }).click(); await page.getByRole('button', { name: 'Start the test' }).click(); await page.waitForSelector('.testrun');
    check(`${label}: a second try starts empty and says so on its slip`, /0 of 10 Answered/.test(await page.locator('#aq-h').innerText()) && (await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).now.tries, `${store}:classtest`)) === 2);

    /* The clock: what was answered is handed in when the time is over, even if the phone was away. */
    await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.now.from -= 16 * 60000; localStorage.setItem(k, JSON.stringify(s)); }, `${store}:classtest`);
    await page.reload(); await page.waitForSelector('#re-h');
    check(`${label}: when the time is over, the test is handed in`, /0 of 10 Right/.test(await page.locator('#re-h').innerText()) && /0% in 15 minutes, at try 2/.test(await page.locator('main').innerText()));
    await page.getByRole('button', { name: /^Try 1:/ }).click(); const [early] = readSlips(await page.locator('.slip').innerText());
    check(`${label}: the slip of the first try is still there`, early.ok && early.tries === 1 && early.name === 'Asha Patel' && (await page.locator('#re-h').innerText()) === `${want.right} of 10 Right`);
    await open('#/test'); await see('the list of tests');
    check(`${label}: tests that were handed in are listed`, (await page.locator('.testlist a').count()) === 1 && (await page.locator('.testlist a').innerText()).includes(code));

    /* The teacher reads the slips */
    await open('#/test?results=1', '#cr-h'); await page.getByRole('button', { name: 'How to collect them' }).click(); await see('collecting slips');
    const invented = page.getByRole('button', { name: 'Show an invented class' }), own = { banks: BANKS, makeTest };
    if (lessons.includes('measures')) {
      await invented.click(); await page.waitForSelector('#cm-h');
      const text = await page.locator('textarea').inputValue(), c = readClass(text, own), r = classResult(c.questions, c.rows), main = await page.locator('main').innerText();
      const heads = page.locator('.panel .dhead', { has: page.locator('.itemhead') }), worst = [...r.items].sort((a, b) => a.p - b.p)[0];
      check(`${label}: the results of a class are those of the engine`, r.n === 32 && (await page.locator('#cm-h').innerText()) === '32 Students' && main.includes(`${r.mean.toFixed(1)} of ${r.k}`) && main.includes(r.kr20.toFixed(2)) && (await heads.count()) === r.k && (await heads.first().innerText()).startsWith(`${worst.no}.`), await page.locator('#cm-h').innerText());
      for (const h of await heads.all()) await h.click();
      await see('the results of a class');
      const [f] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Excel/ }).click()]);
      check(`${label}: the workbook of the class, and no name kept in the browser`, f.suggestedFilename() === `class-${c.code.toLowerCase()}.xlsx` && (await readFile(await f.path())).subarray(0, 2).toString() === 'PK' && !(await page.evaluate(() => JSON.stringify(Object.values(localStorage)))).includes('Bikash'));
      await page.getByRole('button', { name: 'Empty the box' }).click();
    }
    await page.locator('input[type=file]').setInputFiles({ name: 'chat.txt', mimeType: 'text/plain', buffer: Buffer.from(`01/01/27, 10:32 am - Asha: ${slipOf}\n01/01/27, 10:40 am - Teacher: Thank you`) });
    await page.waitForSelector('#cm-h'); const single = `${await page.locator('#cm-h').innerText()} ${(await page.locator('.restable tbody tr').innerText()).replace(/\s+/g, ' ')}`;
    await page.getByRole('button', { name: 'Empty the box' }).click();
    await page.getByLabel('Code of the test').fill(code); await page.locator('textarea').fill(`1 ${paper.map(() => '-').join(' ')}\n2 B ${paper.map(() => '-').join(' ')}\n3 a b`); await page.waitForSelector('#cm-h');
    check(`${label}: a chat from a file and answers typed from paper are read`, single === `One Student 23 Asha Patel ${want.right} ${want.score}` && (await page.locator('#cm-h').innerText()) === '2 Students' && /Line 3: 2 answers instead of 10/.test(await page.locator('main').innerText()), single);

    /* Addresses and records that are damaged or from elsewhere */
    await page.evaluate((k) => localStorage.setItem(k, '{"make":{"topics":["constructor"],"n":"x"},"now":{"code":7},"done":[null,{"code":"x"}]}'), `${store}:classtest`);
    await open('#/test?make=1', '#mc-h'); const empty = /Choose a path/.test(await page.locator('main').innerText());
    await open('#/test?c=nonsense', '.err'); const foreign = EDITIONS[NEWEST].topics.find((t) => !lessons.includes(t));
    const away = foreign ? testCode({ depths: ['basic'], n: 5, draw: 1, topics: [foreign] }) : null;
    if (away) await open(`#/test?c=${away}`, '.err');
    check(`${label}: damaged records, a wrong address and topics of another app end in a message`, empty && (!away || /topics that are not in this app/.test(await page.locator('.err').innerText())) && !errors.length, say(errors));
    check(`${label}: paths and class tests keep to the width, and their blocks apart`, !ugly.length, say(ugly));
    await context.close();
  }
}
