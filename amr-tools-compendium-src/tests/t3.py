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
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await page.goto(URL + '#tool-who-ssc-2009'); await page.wait_for_timeout(400)
        await page.fill('#f-facility', 'GMCH OT-1'); await page.locator('[data-k="1.2"]').first.check()
        await page.click('[data-act="save"]'); await page.wait_for_timeout(200)
        await page.goto(URL + '#records'); await page.wait_for_timeout(300)
        n = await page.locator('[data-r="open"]').count(); print('records', n)
        await page.click('[data-r="del"]'); print('after first tap:', await page.locator('[data-r="del"]').first.inner_text())
        await page.click('[data-r="del"]'); await page.wait_for_timeout(200); print('records after delete', await page.locator('[data-r="open"]').count())
        await page.goto(URL + '#library'); await page.wait_for_timeout(300)
        await page.select_option('#libaud', 'vet'); await page.wait_for_timeout(400)
        print('library items for vet', await page.locator('.libitem').count())
        await page.click('#libst [data-st="reference"]'); await page.wait_for_timeout(300)
        print('reference+vet', await page.locator('.libitem').count())
        await page.goto(URL + '#about'); await page.wait_for_timeout(300); await page.screenshot(path=ART + '/about.png', full_page=True)
        print('ERRORS', errs); await b.close()
asyncio.run(main())
