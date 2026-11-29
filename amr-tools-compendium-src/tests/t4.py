import asyncio, sys
from playwright.async_api import async_playwright
import os
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.environ.get('AMR_APP', os.path.join(os.path.dirname(os.path.dirname(HERE)), 'amr-tools-compendium', 'index.html'))
ART = os.path.join(HERE, 'output'); os.makedirs(ART, exist_ok=True)
CHROME = os.environ.get('CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)  # None: Playwright's own Chromium
URL = 'file://' + (sys.argv[1] if len(sys.argv) > 1 else APP)
TAG = sys.argv[2] if len(sys.argv) > 2 else 'main'

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await page.goto(URL + '#home'); await page.wait_for_timeout(400)
        print('role chips', await page.locator('[data-frole]').count())
        # doctor -> hospital -> review a prescription
        await page.click('[data-frole="doctor"]'); await page.wait_for_timeout(200)
        print('settings for doctor', await page.locator('[data-fset]').all_inner_texts())
        print('needs before setting', await page.locator('[data-fneed]').count())
        await page.click('[data-fset="hospital"]'); await page.wait_for_timeout(200)
        needs = await page.locator('[data-fneed]').all_inner_texts(); print('doctor/hospital needs', needs)
        await page.click('[data-fneed="rx-review"]'); await page.wait_for_timeout(500)
        for tier in ['Start here', 'Also useful', 'Read alongside']:
            loc = page.locator('.tier', has=page.locator('h3', has_text=tier))
            print(' ', tier, '->', [t.strip() for t in await loc.locator('.tcard h3').all_inner_texts()])
        print('  open-tool buttons in start', await page.locator('.tier').first.locator('a.btn', has_text='Open tool').count())
        await page.screenshot(path=f'{ART}/finder_doctor_{TAG}.png', full_page=False)
        # persistence
        await page.reload(); await page.wait_for_timeout(400)
        print('persisted results', await page.locator('#fres').count(), 'pressed need', await page.locator('[data-fneed][aria-pressed="true"]').get_attribute('data-fneed'))
        # phc (no setting step)
        await page.click('[data-frole="phc"]'); await page.wait_for_timeout(200)
        print('phc settings step', await page.locator('#fstep-setting').count(), 'needs', await page.locator('[data-fneed]').all_inner_texts())
        await page.click('[data-fneed="ipc-programme"]'); await page.wait_for_timeout(300)
        print('  phc ipc start', [t.strip() for t in await page.locator('.tier').first.locator('.tcard h3').all_inner_texts()])
        # public: reference-only
        await page.click('[data-frole="public"]'); await page.wait_for_timeout(200)
        print('public needs', await page.locator('[data-fneed]').all_inner_texts())
        await page.click('[data-fneed="patient-use"]'); await page.wait_for_timeout(300)
        print('  public notice', await page.locator('#fres .notice').count(), 'start', [t.strip() for t in await page.locator('.tier').first.locator('.tcard h3').all_inner_texts()])
        # start again
        await page.click('[data-freset]'); await page.wait_for_timeout(300)
        print('after reset: needs', await page.locator('[data-fneed]').count(), 'results', await page.locator('#fres').count())
        # exhaustive check of every role x context x need via the page's own functions
        summary = await page.evaluate('''() => {
          const out = []; let bad = [];
          FINDER.groups.forEach(([g, roles]) => roles.forEach(role => {
            const ctxs = FINDER.roleSettings[role] || [FINDER.implied[role]];
            ctxs.forEach(ctx => { const ns = needsFor(role, ctx); if (!ns.length) bad.push(role + ':' + ctx + ' no needs');
              ns.forEach(n => { const r = recsFor(n, role, ctx); if (!r.length) bad.push(role + ':' + ctx + ':' + n.id + ' empty');
                if (!r.some(x => x.tier === 'start')) bad.push(role + ':' + ctx + ':' + n.id + ' no start');
                out.push([role, ctx, n.id, r.filter(x => x.tier === 'start').length, r.filter(x => x.k === 'tool' && visible(x.item)).length]); }); }); }));
          return {combos: out.length, bad, noTool: out.filter(x => x[4] === 0).map(x => x.slice(0, 3).join(':'))};
        }''')
        print('combos', summary['combos'], 'bad', summary['bad'])
        print('reference-only combos', len(summary['noTool']), summary['noTool'][:40])
        # library
        await page.goto(URL + '#library'); await page.wait_for_timeout(400)
        print('library chips', await page.locator('#libst .chip').all_inner_texts(), 'items', await page.locator('.libitem').count())
        await page.click('#libst [data-st="interactive"]'); await page.wait_for_timeout(300)
        print('interactive items', await page.locator('.libitem').count())
        print('coming-next chip present:', await page.locator('#libst [data-st="planned"]').count())
        print('coming next items', await page.locator('.libitem').count())
        await page.click('[data-jump-finder]'); await page.wait_for_timeout(500)
        print('use-the-finder link ->', await page.evaluate('location.hash'), 'finder visible', await page.locator('#finder').is_visible())
        # tool page credit
        await page.goto(URL + '#tool-who-hhsaf-2010'); await page.wait_for_timeout(400)
        print('credit block', (await page.locator('.credit').inner_text()).replace('\n', ' | ')[:400])
        await page.goto(URL + '#tool-who-ncdc-hh-observation'); await page.wait_for_timeout(400)
        print('obs credit links', await page.locator('.credit a').all_inner_texts())
        # about
        await page.goto(URL + '#about'); await page.wait_for_timeout(400)
        print('about rows', await page.locator('.card table.res tbody tr').count())
        # no permission wording anywhere visible
        found = []
        for h in ['#home', '#library', '#about', '#records'] + ['#tool-' + i for i in await page.evaluate('TOOLS.map(t => t.id)')]:
            await page.goto(URL + h); await page.wait_for_timeout(250)
            txt = await page.evaluate('document.body.innerText')
            if 'ermission' in txt or 'pending' in txt.lower(): found.append(h)
        print('pages mentioning permission/pending:', found)
        # mobile view of finder
        m = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = await m.new_page(); mp.on('pageerror', lambda e: errs.append('M ' + str(e)))
        await mp.goto(URL + '#home'); await mp.wait_for_timeout(400)
        await mp.tap('[data-frole="nurse"]'); await mp.wait_for_timeout(700)
        await mp.screenshot(path=f'{ART}/m_finder_step2_{TAG}.png')
        await mp.tap('[data-fset="hospital"]'); await mp.wait_for_timeout(700)
        await mp.screenshot(path=f'{ART}/m_finder_step3_{TAG}.png')
        await mp.tap('[data-fneed="device-bundles"]'); await mp.wait_for_timeout(800)
        await mp.screenshot(path=f'{ART}/m_finder_results_{TAG}.png')
        sw = await mp.evaluate('document.documentElement.scrollWidth'); print('mobile scrollWidth', sw)
        print('ERRORS', errs); await b.close()
asyncio.run(main())
