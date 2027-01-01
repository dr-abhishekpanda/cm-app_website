/* Opens an app as an iPhone on iOS 15 would run it: a browser that cannot read lookbehinds in regular
 * expressions and lacks functions added since. The home page and every tool, lesson and practice set
 * must open. Used by smoke.mjs and by each app's own checks. */

import { testCode } from '../../engine/classtest.js';

/** Runs in the page before the app starts: takes away what Safari 15.0 does not have. */
function likeSafari15() {
  const Real = window.RegExp;
  function Old(pattern, flags) {
    if (/\(\?<[!=]/.test(String(pattern && pattern.source !== undefined ? pattern.source : pattern))) throw new SyntaxError('Invalid regular expression: invalid group specifier name');
    return new.target ? Reflect.construct(Real, flags === undefined ? [pattern] : [pattern, flags]) : Real(pattern, flags);
  }
  Old.prototype = Real.prototype;
  Object.setPrototypeOf(Old, Real);
  window.RegExp = Old;
  for (const [owner, names] of [[Object, ['hasOwn', 'groupBy']], [Array.prototype, ['at', 'findLast', 'findLastIndex', 'toSorted', 'toReversed', 'toSpliced', 'with']],
    [String.prototype, ['at', 'isWellFormed', 'toWellFormed']], [window, ['structuredClone']], [Promise, ['withResolvers', 'try']], [Array, ['fromAsync']], [Map, ['groupBy']]]) for (const n of names) delete owner[n];
}

export async function olderBrowser(browser, base, check) {
  const context = await browser.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block' });
  await context.addInitScript(likeSafari15);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base);
  const started = await page.waitForSelector('h1', { timeout: 8000 }).then(() => true, () => false);
  check('older iPhone (iOS 15): the app starts', started, errors[0]?.slice(0, 120));
  if (started) {
    const links = new Set();
    for (const view of ['#/', '#/learn', '#/practice']) { await page.goto(`${base}${view}`); await page.waitForSelector('h1'); for (const h of await page.locator('main a[href^="#/path/"], main a[href^="#/test"], main a[href^="#/tool/"], main a[href^="#/learn/"], main a[href^="#/practice/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')))) links.add(h); }
    const code = testCode({ depths: ['basic'], n: 10, draw: 7, topics: ['sampling', 'sample-size'] });
    for (const h of [`#/test?c=${code}`, `#/test?c=${code}&board=1`]) links.add(h);
    const failed = [];
    for (const h of links) {
      await page.goto(`${base}${h}`);
      const title = await page.locator('h1').first().innerText({ timeout: 5000 }).catch(() => '');
      if (!title || /could not be shown|not found/i.test(title)) failed.push(h);
    }
    check(`older iPhone (iOS 15): all ${links.size} pages open`, links.size > 5 && !failed.length && !errors.length, [...failed, ...errors].slice(0, 3).join(' | '));
  }
  await context.close();
}
