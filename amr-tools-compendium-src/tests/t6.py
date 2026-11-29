import asyncio, os, json
from playwright.async_api import async_playwright
import os
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.environ.get('AMR_APP', os.path.join(os.path.dirname(os.path.dirname(HERE)), 'amr-tools-compendium', 'index.html'))
ART = os.path.join(HERE, 'output'); os.makedirs(ART, exist_ok=True)
CHROME = os.environ.get('CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)  # None: Playwright's own Chromium
URL = 'file://' + APP
OUT = ART + '/dl6'; os.makedirs(OUT, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await page.goto(URL + '#home'); await page.wait_for_timeout(500)
        r = await page.evaluate('''() => {
          const res = {};
          const A = toolById('ukhsa-ivos-adult-2023'), P = toolById('ukhsa-ivos-paeds-2024');
          const pass = (t, over) => { const S = blankState(t); t.sections.forEach((s, si) => s.items.forEach((q, qi) => { S.a[si + '.' + qi] = s.rule.stop === 'yes' ? 'no' : 'yes'; })); Object.assign(S.a, over || {}); return S; };
          const f = (t, S) => { const x = score(t, S).flow; return [x.state, x.out || '', x.at, x.caveat ? 'caveat' : '', x.na ? 'na' : ''].join(' | '); };
          res.a_all = f(A, pass(A));
          res.a_wcc = f(A, pass(A, {'4.2': 'no'}));
          res.a_wcc_crp = f(A, pass(A, {'4.2': 'no', '4.3': 'no'}));
          res.a_temp = f(A, pass(A, {'4.0': 'no', '4.3': 'no'}));
          res.a_vomit = f(A, pass(A, {'2.1': 'yes'}));
          const S5 = pass(A); delete S5.a['0.7']; res.a_pending = f(A, S5);
          res.a_menin = f(A, pass(A, {'0.3': 'yes', '1.0': 'no'}));
          res.p_all = f(P, pass(P));
          res.p_na = f(P, pass(P, {'3.0': 'na', '3.1': 'na'}));
          res.p_crp = f(P, pass(P, {'3.1': 'no'}));
          res.p_line = f(P, pass(P, {'0.9': 'yes'}));
          res.sum_end = summaryLine(A, score(A, pass(A))); res.sum_pend = summaryLine(A, score(A, S5));
          const W = toolById('washfit-2022');
          const w = over => { const S = blankState(W); Object.assign(S.a, over); const s = score(W, S); return [s.pct == null ? null : Math.round(s.pct * 100) / 100, s.band, s.total, s.max, s.assessed, s.na, s.answered, s.units, s.gaps.length]; };
          res.w_one = w({'0.0': 0, '0.1': 3});
          res.w_gyr = w({'0.0': 0, '0.2': 1, '0.3': 2});
          res.w_75 = w({'0.0': 0, '0.2': 1});
          res.w_6667 = w({'0.0': 0, '0.2': 0, '0.3': 2});
          res.w_83 = w({'0.0': 0, '0.2': 0, '0.3': 1, '1.0': 3});
          res.w_dom = (() => { const S = blankState(W); S.a['2.0'] = 0; S.a['2.1'] = 1; const s = score(W, S); return s.sections.map(x => x.assessed + ':' + x.sub + '/' + x.max).join(' '); })();
          res.counts = W.sections.map(s => s.title + ' ' + s.items.length);
          res.ess = W.sections.reduce((a, s) => a + s.items.filter(q => q.tag === 'Essential').length, 0);
          res.adv = W.sections.reduce((a, s) => a + s.items.filter(q => q.tag === 'Advanced').length, 0);
          return res; }''')
        for k, v in r.items(): print(k, '=>', v)
        # IVOS adult UI
        await page.goto(URL + '#tool-ukhsa-ivos-adult-2023'); await page.wait_for_timeout(400)
        print('rules', await page.locator('.rule').count(), '| val inputs', await page.locator('.valrow input').count(), '| allNo', await page.locator('[data-allno]').count())
        await page.click('[data-allno="0"]'); await page.wait_for_timeout(300)
        print('after allNo results:', (await page.locator('#results .resbox').inner_text()).replace('\n', ' | ')[:160])
        for k in ['1-0', '1-1', '3-0', '4-0', '4-1', '4-2', '4-3']:
            await page.locator(f'#q-{k} input[value="yes"]').check()
        for k in ['2-0', '2-1']:
            await page.locator(f'#q-{k} input[value="no"]').check()
        await page.locator('#q-4-0 .valrow input').fill('37.2'); await page.locator('#q-4-3 .valrow input').fill('42')
        await page.fill('#f-facility', 'GMCH Test'); await page.fill('#f-patient', 'Bed 12')
        await page.wait_for_timeout(400)
        print('end results:', (await page.locator('#results').inner_text()).replace('\n', ' | ')[:420])
        print('scorebar:', (await page.locator('#scorebar').inner_text()).replace('\n', ' | '))
        print('sect stats:', [x.replace('\n', ' ') for x in await page.locator('.stat').all_inner_texts()])
        await page.locator('#results').scroll_into_view_if_needed(); await page.screenshot(path=ART + '/ivos_results.png')
        for kind in ['xlsx', 'docx', 'pdf']:
            async with page.expect_download() as dl: await page.click(f'[data-act="{kind}"]')
            d = await dl.value; path = os.path.join(OUT, 'ivos.' + kind); await d.save_as(path); print('saved', kind, os.path.getsize(path))
        await page.locator('#q-4-2 input[value="no"]').check(); await page.wait_for_timeout(300)
        print('wcc-no results:', (await page.locator('#results .resbox').inner_text()).replace('\n', ' | ')[:360])
        await page.goto(URL + '#tool-ukhsa-ivos-adult-2023'); await page.wait_for_timeout(300)
        await page.locator('#sec-0').scroll_into_view_if_needed(); await page.screenshot(path=ART + '/ivos_top.png')
        # paeds NA option
        await page.goto(URL + '#tool-ukhsa-ivos-paeds-2024'); await page.wait_for_timeout(400)
        print('paeds NA labels', await page.locator('#sec-3 .opt .ot').all_inner_texts())
        # IPC-MR secondary: notes with links, headings
        await page.goto(URL + '#tool-who-ipc-mr-sec-2023'); await page.wait_for_timeout(400)
        print('mr sec: sections', await page.locator('section.sect').count(), 'items', await page.locator('section.sect .q').count(), 'notes', await page.locator('.q .note').count(), 'links in notes', await page.locator('.q .note a, .snote a').count(), 'headings', await page.locator('.q .hd').all_inner_texts())
        print('cc2 q1 notes:', [x[:70] for x in await page.locator('#q-1-0 .note').all_inner_texts()])
        await page.locator('#sec-7').scroll_into_view_if_needed(); await page.screenshot(path=ART + '/mr_sec_cc8.png')
        for si, n in enumerate([3, 4, 3, 1, 1, 4, 7, 14]):
            for qi in range(n): await page.locator(f'#q-{si}-{qi} input[value="yes"]').check()
        await page.locator('#q-7-13 input[value="no"]').check(); await page.wait_for_timeout(300)
        print('mr sec results:', (await page.locator('#results').inner_text()).replace('\n', ' | ')[:300])
        async with page.expect_download() as dl: await page.click('[data-act="docx"]')
        d = await dl.value; await d.save_as(os.path.join(OUT, 'mrsec.docx'))
        await page.goto(URL + '#tool-who-ipc-mr-ter-2023'); await page.wait_for_timeout(400)
        print('mr ter: sections', await page.locator('section.sect').count(), 'items', await page.locator('section.sect .q').count())
        # WASH FIT UI
        await page.goto(URL + '#tool-washfit-2022'); await page.wait_for_timeout(600)
        print('wf sections', await page.locator('section.sect').count(), 'items', await page.locator('section.sect .q').count(), 'lv chips', await page.locator('.opt .lv').count(), 'badges', await page.locator('.q .badge.basic').count(), await page.locator('.q .badge.adv').count())
        print('wf first meta:', await page.locator('#q-0-0 .qmeta').inner_text(), '| opts:', [x[:50] for x in await page.locator('#q-0-0 .opt').all_inner_texts()])
        await page.locator('#q-0-0 input[type=radio]').nth(0).check(); await page.locator('#q-0-1 input[type=radio]').nth(3).check()
        await page.locator('#q-0-2 input[type=radio]').nth(1).check(); await page.locator('#q-0-3 input[type=radio]').nth(2).check()
        await page.locator('#q-2-0 input[type=radio]').nth(0).check()
        await page.fill('#f-facility', 'GMCH Test'); await page.wait_for_timeout(400)
        print('wf results:', (await page.locator('#results').inner_text()).replace('\n', ' | ')[:700])
        await page.locator('#sec-0').scroll_into_view_if_needed(); await page.screenshot(path=ART + '/wf_water.png')
        await page.locator('#results').scroll_into_view_if_needed(); await page.screenshot(path=ART + '/wf_results.png')
        for kind in ['xlsx', 'docx', 'pdf']:
            async with page.expect_download() as dl: await page.click(f'[data-act="{kind}"]')
            d = await dl.value; path = os.path.join(OUT, 'wf.' + kind); await d.save_as(path); print('saved', kind, os.path.getsize(path))
        # library and finder
        await page.goto(URL + '#library'); await page.wait_for_timeout(400)
        txt = await page.locator('#app').inner_text()
        print('library has', [k for k in ['WASH FIT', 'Intravenous-to-Oral', 'secondary health care', 'tertiary health care'] if k in txt])
        # mobile
        m = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = await m.new_page(); mp.on('pageerror', lambda e: errs.append('M ' + str(e)))
        await mp.goto(URL + '#tool-ukhsa-ivos-adult-2023'); await mp.wait_for_timeout(500)
        await mp.locator('#sec-4').scroll_into_view_if_needed(); await mp.wait_for_timeout(200); await mp.screenshot(path=ART + '/m_ivos.png')
        print('m ivos scrollWidth', await mp.evaluate('document.documentElement.scrollWidth'))
        await mp.goto(URL + '#tool-washfit-2022'); await mp.wait_for_timeout(600)
        await mp.locator('#q-0-0').scroll_into_view_if_needed(); await mp.wait_for_timeout(200); await mp.screenshot(path=ART + '/m_wf.png')
        print('m wf scrollWidth', await mp.evaluate('document.documentElement.scrollWidth'))
        print('ERRORS', errs); await b.close()
asyncio.run(main())
