import asyncio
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
        page = await ctx.new_page(); errs = []
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.goto(URL + '#tool-who-ipcaf-2018'); await page.wait_for_timeout(600)
        # answer CC1: click the last option of each radio group in section 0
        groups = await page.evaluate("() => Array.from(new Set(Array.from(document.querySelectorAll('#sec-0 input[type=radio]')).map(i => i.name)))")
        for g in groups:
            await page.locator(f'#sec-0 input[name="{g}"]').last.check()
        # tick-all question in CC6 (section 5, q 3)
        await page.locator('#sec-5 input[name="5.2"]').nth(1).check()
        await page.locator('#sec-5 input[name="5.2"]').nth(2).check()
        await page.locator('#sec-5 input[name="5.2"]').nth(0).check()  # 'None' should clear others
        sel = await page.evaluate("() => CUR.S.a['5.2']")
        print('multi after None:', sel)
        await page.locator('#sec-5 input[name="5.2"]').nth(3).check()
        sel = await page.evaluate("() => CUR.S.a['5.2']")
        print('multi after picking another:', sel)
        print('scorebar:', (await page.inner_text('#scorebar')).replace('\n', ' '))
        print('CC1 stat:', (await page.inner_text('#st-0')).replace('\n', ' '))
        await page.fill('#f-facility', 'GMCH Test'); await page.fill('#f-assessor', 'Tester')
        await page.screenshot(path=ART + '/ipcaf_top.png')
        await page.locator('#sec-0').screenshot(path=ART + '/ipcaf_cc1.png')
        # exports
        for kind in ['xlsx', 'docx', 'pdf']:
            async with page.expect_download() as dl:
                await page.click(f'[data-act="{kind}"]')
            d = await dl.value; path = f'{ART}/ipcaf.{kind}'; await d.save_as(path); print('saved', path, d.suggested_filename)
        await page.click('[data-act="save"]'); await page.wait_for_timeout(300)
        await page.locator('#results').screenshot(path=ART + '/ipcaf_results.png')
        # AMS facility follow-ups
        await page.goto(URL + '#tool-who-ams-facility-2019'); await page.wait_for_timeout(400)
        await page.locator('input[name="0.0"][value="yes"]').check(); await page.wait_for_timeout(100)
        await page.locator('input[name="f0.0"]').nth(1).check()
        await page.locator('input[name="0.1"][value="no"]').check(); await page.wait_for_timeout(100)
        await page.locator('input[name="f0.1"]').nth(0).check()
        await page.locator('input[name="2.6"][value="no"]').check()
        print('AMS scorebar:', (await page.inner_text('#scorebar')).replace('\n', ' '))
        await page.locator('#sec-0').screenshot(path=ART + '/ams_sec0.png')
        await page.locator('#results').screenshot(path=ART + '/ams_results.png')
        async with page.expect_download() as dl:
            await page.click('[data-act="pdf"]')
        d = await dl.value; await d.save_as(ART + '/ams.pdf')
        # HHSAF extra question logic
        await page.goto(URL + '#tool-who-hhsaf-2010'); await page.wait_for_timeout(400)
        await page.locator('input[name="0.0"]').nth(5).check()
        for q in ['0.1']: await page.locator(f'input[name="{q}"]').nth(2).check()
        for q in ['0.2','0.3','0.4','0.5']: await page.locator(f'input[name="{q}"]').nth(1).check()
        dis = await page.locator('input[name="0.6"]').first.is_disabled(); print('extra disabled at 100:', dis)
        await page.locator('input[name="0.5"]').nth(0).check(); await page.wait_for_timeout(100)
        dis = await page.locator('input[name="0.6"]').first.is_disabled(); print('extra disabled at 90:', dis)
        await page.locator('input[name="0.6"]').nth(1).check()
        print('HHSAF sec1:', (await page.inner_text('#st-0')).replace('\n',' '))
        # observation
        await page.goto(URL + '#tool-who-ncdc-hh-observation'); await page.wait_for_timeout(400)
        async def add(cat, inds, act, gloves=False):
            await page.click(f'#obsform [data-g="cat"] .chip[data-v="{cat}"]')
            for i in inds: await page.click(f'#obsform [data-g="ind"] .chip[data-v="{i}"]')
            await page.click(f'#obsform [data-g="act"] .chip[data-v="{act}"]')
            if gloves: await page.click('#obsform [data-g2="gloves"]')
            await page.click('#obsadd')
        await add('1', ['bef-pat.'], 'HR'); await add('1', ['aft-pat.', 'aft.p-surr.'], 'missed', True); await add('3', ['bef-asept.'], 'HW'); await add('3', ['aft-b.f.'], 'missed')
        print('OBS scorebar:', (await page.inner_text('#scorebar')).replace('\n', ' '))
        await page.locator('#results').screenshot(path=ART + '/obs_results.png')
        async with page.expect_download() as dl:
            await page.click('[data-act="xlsx"]')
        d = await dl.value; await d.save_as(ART + '/obs.xlsx')
        # records view
        await page.goto(URL + '#records'); await page.wait_for_timeout(300)
        await page.screenshot(path=ART + '/records.png')
        # mobile
        m = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        mp = await m.new_page(); await mp.goto(URL + '#tool-who-ipc-mr-phc-2023'); await mp.wait_for_timeout(500)
        await mp.locator('input[name="0.0"][value="yes"]').check()
        await mp.screenshot(path=ART + '/mobile_mr.png')
        await mp.goto(URL); await mp.wait_for_timeout(400); await mp.screenshot(path=ART + '/mobile_home.png')
        await mp.goto(URL + '#library'); await mp.wait_for_timeout(400); await mp.screenshot(path=ART + '/mobile_lib.png')
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
