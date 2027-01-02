/* Every tool of an app, on every tab, with its example loaded and its folded sections open, at phone and
 * desktop widths: no page errors, no sideways scroll, no blocks that touch, and no link to a module that the app does not have. A component's own margin:0
 * can cancel the space that .stack puts between neighbours, and nobody sees it until the page is looked at. */
export async function allTools(browser, base, check) {
  for (const [label, width] of [['phone', 360], ['desktop', 1280]]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
    const page = await context.newPage(), errors = [], touching = [], wide = [], lost = [], restless = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(base);
    await page.waitForSelector('h1');
    const ids = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="#/tool/"]')].map((a) => a.getAttribute('href').slice(7).split('?')[0]))]);
    const have = {}, heads = new Set((await page.locator('.stage h2').allInnerTexts()));
    for (const [kind, view] of [['tool', ''], ['learn', 'learn'], ['practice', 'practice']]) {
      await page.goto(`${base}#/${view}`); await page.waitForFunction((k) => document.querySelector(`main a[href^="#/${k}/"]`), kind);
      have[kind] = new Set(await page.locator(`main a[href^="#/${kind}/"]`).evaluateAll((as, k) => as.map((a) => a.getAttribute('href').slice(k.length + 3).split('?')[0]), kind));
    }
    let views = 0, links = 0;
    for (const id of ids) {
      await page.goto(`${base}#/tool/${id}`);
      await page.waitForFunction(() => document.querySelector('h1') && location.hash.startsWith('#/tool/') && !document.querySelector('a[href^="#/tool/"].toolcard'));
      const seen = await page.evaluate(async () => {
        const settle = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 40)));
        const name = (e) => `${e.tagName.toLowerCase()}${typeof e.className === 'string' && e.className ? `.${e.className.trim().split(/\s+/).join('.')}` : ''}`;
        const out = { touching: [], wide: [], links: [], restless: [], views: 0 };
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
          out.links.push(...[...document.querySelectorAll('main a[href^="#/"]')].map((a) => a.getAttribute('href')));
          if (document.documentElement.scrollWidth > window.innerWidth + 1) out.wide.push(at);
          // Drawn once more, every table must look as it did: one that scrolls must not stop because its first column has become narrower.
          const frames = [...document.querySelectorAll('.restable .tablewrap')], drawn = () => { window.dispatchEvent(new Event('resize')); return frames.map((f) => f.classList.contains('scrolls')); };
          for (const w of ['330px', '380px', '430px', '480px', '540px', '']) {
            for (const f of frames) f.parentElement.style.width = w;
            const once = drawn();
            drawn().forEach((on, i) => { if (on !== once[i]) out.restless.push(`${at}: ${frames[i].querySelector('caption')?.textContent || `table ${i + 1}`}`); });
          }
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
      const [, place] = (await page.locator('.crumbs').first().innerText()).split('›').map((x) => x.trim()); if (!heads.has(place)) lost.push(`${id} stands under "${place}"`);
      touching.push(...seen.touching.map((x) => `${id}, ${x}`));
      wide.push(...seen.wide.map((x) => `${id}, ${x}`)); restless.push(...seen.restless.map((x) => `${id}, ${x}`));
      for (const l of new Set(seen.links)) { const [, kind, to] = /^#\/(tool|learn|practice)\/([^?]+)/.exec(l) || []; if (kind) { links++; if (!have[kind].has(to)) lost.push(`${id}: ${l}`); } }
    }
    const say = (xs) => [...new Set(xs)].slice(0, 5).join(' | ');
    check(`${label}: every tool opens on every tab without errors (${ids.length} tools, ${views} views)`, errors.length === 0 && ids.length > 5, say(errors));
    check(`${label}: no tool scrolls sideways on any tab`, wide.length === 0, say(wide));
    check(`${label}: no table changes its layout when it is drawn again`, restless.length === 0, say(restless));
    check(`${label}: blocks keep their distance in every tool`, touching.length === 0, say(touching));
    check(`${label}: every link in a tool leads to a module of this app (${links})`, links > 0 && lost.length === 0, say(lost));
    await context.close();
  }
}
