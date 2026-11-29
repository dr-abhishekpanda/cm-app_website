import asyncio, os, zipfile, subprocess
from playwright.async_api import async_playwright
import os
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.environ.get('AMR_APP', os.path.join(os.path.dirname(os.path.dirname(HERE)), 'amr-tools-compendium', 'index.html'))
ART = os.path.join(HERE, 'output'); os.makedirs(ART, exist_ok=True)
CHROME = os.environ.get('CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)  # None: Playwright's own Chromium
URL = 'file://' + APP
OUT = ART + '/dl5'; os.makedirs(OUT, exist_ok=True)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await page.goto(URL + '#home'); await page.wait_for_timeout(500)
        # engine checks
        r = await page.evaluate('''() => {
          const all = (t, val) => { const S = blankState(t); if (t.pick) S.pick = t.sections.map((_, i) => i); t.sections.forEach((s, si) => s.items.forEach((q, qi) => { S.a[si + '.' + qi] = val(q); })); return S; };
          const kk = toolById('kayakalp-dh-2024');
          const S1 = all(kk, q => q.crit === 'A9' ? 2 : 0);   // index 2 = Non-compliance for A9, full elsewhere
          kk.sections.forEach((s, si) => s.items.forEach((q, qi) => { S1.a[si + '.' + qi] = q.crit === 'A9' ? 2 : 0; }));
          const a = score(kk, S1);
          const water = new Set(kk.scoring.wash.find(w => w.name === 'Water').items);
          const S2 = all(kk, q => water.has(q.n) ? 2 : 0); const b2 = score(kk, S2);
          const nq = toolById('nqas-f-phc'); const S3 = blankState(nq); S3.pick = [0];
          nq.sections[0].items.forEach((q, qi) => { S3.a['0.' + qi] = qi === 0 ? 0 : 3; }); const c = score(nq, S3);
          const S4 = blankState(nq); S4.pick = [0, 1]; nq.sections[0].items.forEach((q, qi) => S4.a['0.' + qi] = 1); const d = score(nq, S4);
          const cdc = toolById('cdc-hospital-ce-2019'); const S5 = all(cdc, q => 'yes'); S5.a['0.0'] = 'no'; S5.a['3.3'] = 'no'; const e = score(cdc, S5);
          const a9max = kk.sections[0].items.filter(q => q.crit === 'A9').length * 2;
          return {eco: [a.ecoGot, a.ecoMax, a.eco], a9max, kkWhenA9zero: a.kk, wash: [b2.washGot, b2.washMax, b2.washPct], nqNA: [c.total, c.max, c.pct, c.sections[0].na],
                  nqTwo: [d.total, d.max, d.pct, d.depts.map(x => x.title + ' ' + x.got + '/' + x.max)], gaps: e.gaps.map(g => g.n + ' ' + g.text.slice(0, 60))};
        }''')
        print('ENGINE', r)
        # CDC tool UI
        await page.goto(URL + '#tool-cdc-hospital-ce-2019'); await page.wait_for_timeout(400)
        print('cdc priority badges', await page.locator('.badge.soon').count(), 'heading 4', (await page.locator('#q-3-3 .hd').inner_text())[:60])
        await page.locator('#q-0-0 input[value="no"]').check(); await page.locator('#q-0-1 input[value="yes"]').check(); await page.wait_for_timeout(200)
        print('cdc gaps card', (await page.locator('#results .card').first.inner_text())[:200].replace('\n', ' | '))
        # NQAS picker flow
        await page.goto(URL + '#tool-nqas-f-dh'); await page.wait_for_timeout(500)
        print('picker chips', await page.locator('[data-pick]').count(), 'sections before', await page.locator('section.sect').count())
        print('results before', (await page.locator('#results').inner_text())[:80].replace('\n', ' | '))
        await page.click('[data-pick="11"]'); await page.wait_for_timeout(400)
        print('sections after ICU', await page.locator('section.sect').count(), await page.locator('section.sect h3').all_inner_texts())
        await page.fill('#f-facility', 'DHH Test');
        qs = page.locator('section.sect .q')
        n = await qs.count(); print('ICU checkpoints rendered', n)
        await page.locator('section.sect .q').nth(0).locator('input[type=radio]').nth(0).check()
        await page.locator('section.sect .q').nth(1).locator('input[type=radio]').nth(1).check()
        await page.locator('section.sect .q').nth(2).locator('input[type=radio]').nth(3).check()
        await page.wait_for_timeout(300)
        print('NQAS results', (await page.locator('#results .resbox').inner_text()).replace('\n', ' | ')[:300])
        print('first q mov', (await page.locator('section.sect .q').nth(0).locator('.mov').inner_text())[:160].replace('\n', ' | '))
        print('first q me/heading', (await page.locator('section.sect .q').nth(0).locator('.hd').inner_text())[:90], '||', (await page.locator('section.sect .q').nth(0).locator('.me').inner_text())[:90])
        for kind in ['xlsx', 'docx', 'pdf']:
            async with page.expect_download() as dl: await page.click(f'[data-act="{kind}"]')
            d = await dl.value; path = os.path.join(OUT, 'nqas.' + kind); await d.save_as(path); print('saved', kind, os.path.getsize(path))
        await page.click('[data-act="save"]'); await page.wait_for_timeout(200)
        # Kayakalp UI
        await page.goto(URL + '#tool-kayakalp-dh-2024'); await page.wait_for_timeout(600)
        print('kk sections', await page.locator('section.sect').count(), 'items', await page.locator('section.sect .q').count())
        await page.locator('#q-0-0 input[type=radio]').nth(0).check(); await page.locator('#q-0-1 input[type=radio]').nth(1).check(); await page.wait_for_timeout(300)
        print('KK results', (await page.locator('#results').inner_text()).replace('\n', ' | ')[:420])
        for kind in ['xlsx', 'docx', 'pdf']:
            async with page.expect_download() as dl: await page.click(f'[data-act="{kind}"]')
            d = await dl.value; path = os.path.join(OUT, 'kk.' + kind); await d.save_as(path); print('saved', kind, os.path.getsize(path))
        await page.goto(URL + '#records'); await page.wait_for_timeout(300)
        print('records', await page.locator('[data-r="open"]').count())
        # mobile views
        m = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = await m.new_page(); mp.on('pageerror', lambda e: errs.append('M ' + str(e)))
        await mp.goto(URL + '#tool-kayakalp-phc-2024'); await mp.wait_for_timeout(600)
        await mp.locator('#sec-0').scroll_into_view_if_needed(); await mp.wait_for_timeout(200)
        await mp.screenshot(path=ART + '/m_kayakalp.png')
        await mp.goto(URL + '#tool-nqas-f-uphc'); await mp.wait_for_timeout(600)
        await mp.locator('#pick').scroll_into_view_if_needed(); await mp.wait_for_timeout(200)
        await mp.screenshot(path=ART + '/m_nqas_pick.png')
        await mp.goto(URL + '#home'); await mp.wait_for_timeout(500)
        await mp.screenshot(path=ART + '/m_home_banner.png')
        print('mobile scrollWidth', await mp.evaluate('document.documentElement.scrollWidth'))
        print('ERRORS', errs); await b.close()
    # validate exported files
    import openpyxl, docx
    for f in ['nqas', 'kk']:
        wb = openpyxl.load_workbook(os.path.join(OUT, f + '.xlsx')); print(f, 'xlsx sheets', wb.sheetnames, [ws.max_row for ws in wb.worksheets])
        d = docx.Document(os.path.join(OUT, f + '.docx')); print(f, 'docx tables', len(d.tables), 'paras', len(d.paragraphs))
        print(f, 'pdf', subprocess.run(['pdfinfo', os.path.join(OUT, f + '.pdf')], capture_output=True, text=True).stdout.split('Pages:')[1].split('\n')[0].strip(), 'pages')
asyncio.run(main())
