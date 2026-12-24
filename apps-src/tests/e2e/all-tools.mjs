/* Every tool of an app, on every tab, with its example loaded and its folded sections open, at phone and
 * desktop widths: no page errors, no sideways scroll, and no blocks that touch. A component's own margin:0
 * can cancel the space that .stack puts between neighbours, and nobody sees it until the page is looked at. */
export async function allTools(browser, base, check) {
  for (const [label, width] of [['phone', 360], ['desktop', 1280]]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
    const page = await context.newPage(), errors = [], touching = [], wide = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(base);
    await page.waitForSelector('h1');
    const ids = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/tool/"]')].map((a) => a.getAttribute('href').slice(7).split('?')[0]))]);
    let views = 0;
    for (const id of ids) {
      await page.goto(`${base}#/tool/${id}`);
      await page.waitForFunction(() => document.querySelector('h1') && location.hash.startsWith('#/tool/') && !document.querySelector('a[href^="#/tool/"].toolcard'));
      const seen = await page.evaluate(async () => {
        const settle = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 40)));
        const name = (e) => `${e.tagName.toLowerCase()}${typeof e.className === 'string' && e.className ? `.${e.className.trim().split(/\s+/).join('.')}` : ''}`;
        const out = { touching: [], wide: [], views: 0 };
        await settle();
        const tabs = () => [...document.querySelectorAll('.seg.wide')].slice(0, 1).flatMap((s) => [...s.querySelectorAll('button')]);
        for (let t = 0; t < Math.max(1, tabs().length); t++) {
          const tab = tabs()[t];
          if (tab) { tab.click(); await settle(); }
          const example = [...document.querySelectorAll('button')].find((b) => /^(Load|Fill in) (an|the|a published)? ?example/i.test(b.textContent));
          if (example) { example.click(); await settle(); }
          for (const b of document.querySelectorAll('.disclose button[aria-expanded="false"]')) b.click();
          await settle();
          const at = tab ? tab.textContent : 'page';
          out.views++;
          if (document.documentElement.scrollWidth > window.innerWidth + 1) out.wide.push(at);
          for (const st of document.querySelectorAll('.stack')) {
            const kids = [...st.children].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height > 0);
            for (let i = 1; i < kids.length; i++) {
              const a = kids[i - 1].getBoundingClientRect(), b = kids[i].getBoundingClientRect();
              if (b.top - a.bottom < 4 && b.left < a.right && a.left < b.right) out.touching.push(`${at}: ${name(kids[i - 1])} + ${name(kids[i])}`);
            }
          }
        }
        return out;
      });
      views += seen.views;
      touching.push(...seen.touching.map((x) => `${id}, ${x}`));
      wide.push(...seen.wide.map((x) => `${id}, ${x}`));
    }
    const say = (xs) => [...new Set(xs)].slice(0, 5).join(' | ');
    check(`${label}: every tool opens on every tab without errors (${ids.length} tools, ${views} views)`, errors.length === 0 && ids.length > 5, say(errors));
    check(`${label}: no tool scrolls sideways on any tab`, wide.length === 0, say(wide));
    check(`${label}: blocks keep their distance in every tool`, touching.length === 0, say(touching));
    await context.close();
  }
}
