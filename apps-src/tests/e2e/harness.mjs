/* What the browser checks of every app share: the site on a local port (service workers need a secure origin, which localhost is),
 * a browser, and the list of results. The checks of an app call start(), then done(). */
import { createServer } from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };

export async function start(app) {
  const args = process.argv.slice(2), at = args.indexOf('--shots'), SHOTS = at >= 0 ? resolve(args[at + 1]) : null;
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
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  if (SHOTS) await mkdir(SHOTS, { recursive: true });
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch(), results = [];
  return {
    base: `http://localhost:${server.address().port}/${app}/`, browser,
    check(name, pass, detail = '') { results.push(!!pass); console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`); },
    shot: async (page, name) => { if (SHOTS) await page.screenshot({ path: join(SHOTS, `${app}-${name}.png`), fullPage: true }); },
    text: (page, sel) => page.locator(sel).first().innerText(),
    noSideScroll: (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
    tablesFit: (page) => page.evaluate(() => [...document.querySelectorAll('.result-panel .tablewrap')].every((w) => w.scrollWidth <= w.clientWidth + 1)),
    async close() { await browser.close(); server.close(); },
    /** The sum, as the last line; the process ends here. */
    done() {
      const failed = results.filter((r) => !r).length;
      console.log(`\n${results.length - failed} passed, ${failed} failed`);
      process.exit(failed ? 1 : 0);
    },
  };
}

/** The app opened once, then without internet: it must open again from its saved copy. then(page): what it must still do. */
export async function offline({ browser, base, check, text }, words, then) {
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
  check('offline: app reopens from its saved copy', (await text(page, 'h1')).includes(words));
  await then(page);
  await context.close();
}
