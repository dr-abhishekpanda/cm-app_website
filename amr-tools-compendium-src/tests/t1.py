import asyncio, json, sys
from playwright.async_api import async_playwright
import os
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.environ.get('AMR_APP', os.path.join(os.path.dirname(os.path.dirname(HERE)), 'amr-tools-compendium', 'index.html'))
ART = os.path.join(HERE, 'output'); os.makedirs(ART, exist_ok=True)
CHROME = os.environ.get('CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)  # None: Playwright's own Chromium
URL = 'file://' + APP
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
        page = await ctx.new_page()
        errs = []
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.goto(URL); await page.wait_for_timeout(800)
        await page.screenshot(path=ART + '/home.png', full_page=False)
        # scoring engine checks: argmax and argmin states
        res = await page.evaluate('''() => {
          const out = {};
          for (const t of TOOLS) {
            if (t.kind === 'observation') continue;
            const mk = (pick) => { const S = blankState(t); if (t.pick) S.pick = t.sections.map((_, i) => i);
              t.sections.forEach((s, si) => s.items.forEach((q, qi) => { const k = si + '.' + qi;
                if (q.sub) q.sub.forEach((u, ui) => { const ps = u.opts.map(o => o.p || 0); S.a[k + '.' + ui] = pick === 'max' ? ps.indexOf(Math.max(...ps)) : ps.indexOf(Math.min(...ps)); });
                else if (q.mode === 'multi') S.a[k] = pick === 'max' ? q.opts.map((o, i) => o.p ? i : -1).filter(i => i >= 0) : [0];
                else if (q.mode === 'one') { const ps = q.opts.map(o => o.p || 0); S.a[k] = pick === 'max' ? ps.indexOf(Math.max(...ps)) : ps.indexOf(Math.min(...ps)); }
                else if (q.mode === 'yn' || q.mode === 'ce' || q.mode === 'ynna') S.a[k] = pick === 'max' ? 'yes' : 'no';
                else if (q.mode === 'tick') S.a[k] = pick === 'max';
                else if (q.mode === 'prompt') S.a[k] = pick === 'max' ? 'x' : '';
              }));
              if (t.leadership) t.leadership.forEach(([c, items], ci) => items.forEach((x, li) => S.lead[ci + '.' + li] = pick === 'max' ? 'yes' : 'no'));
              return S; };
            const smax = score(t, mk('max')), smin = score(t, mk('min'));
            out[t.id] = {max: summaryLine(t, smax), min: summaryLine(t, smin), lead: smax.leadReached, units: smax.units};
          }
          return out; }''')
        for k, v in res.items(): print(k, '| MAX:', v['max']['main'], '|', v['max']['label'], '| MIN:', v['min']['main'], '|', v['min']['label'], '| lead', v['lead'], '| units', v['units'])
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
