import asyncio, os
from playwright.async_api import async_playwright
import os
HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.environ.get('AMR_APP', os.path.join(os.path.dirname(os.path.dirname(HERE)), 'amr-tools-compendium', 'index.html'))
ART = os.path.join(HERE, 'output'); os.makedirs(ART, exist_ok=True)
CHROME = os.environ.get('CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)  # None: Playwright's own Chromium
URL = 'file://' + APP
OUT = ART + '/dl7'; os.makedirs(OUT, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await page.goto(URL + '#home'); await page.wait_for_timeout(500)
        r = await page.evaluate('''() => {
          const res = {}, G = toolById('cdc-gaset-2024');
          const find = n => { for (let si = 0; si < G.sections.length; si++) for (let qi = 0; qi < G.sections[si].items.length; qi++) if (G.sections[si].items[qi].n === n) return [si, qi, G.sections[si].items[qi]]; };
          const key = n => { const [si, qi] = find(n); return si + '.' + qi; };
          const oi = (n, name) => find(n)[2].opts.findIndex(o => o.t.startsWith(name));
          const ri = name => find('6')[2].roles.findIndex(r => r.t.startsWith(name));
          const best = () => { const S = blankState(G);
            G.sections.forEach((s, si) => s.items.forEach((q, qi) => { const k = si + '.' + qi;
              if (q.mode === 'one') S.a[k] = 0;
              else if (q.mode === 'multi') S.a[k] = q.opts.map((o, i) => o.x || /^Not applicable/.test(o.t) ? -1 : i).filter(i => i >= 0);
              else if (q.mode === 'team') S.a[k] = {sel: q.roles.map((r, i) => /^Not applicable/.test(r.t) ? -1 : i).filter(i => i >= 0)};
              else if (q.mode === 'acts') { const a = {}; q.acts.forEach((_, i) => a['a' + i] = 'yes'); S.a[k] = a; } })); return S; };
          const worst = () => { const S = blankState(G);
            G.sections.forEach((s, si) => s.items.forEach((q, qi) => { const k = si + '.' + qi;
              if (q.mode === 'one') S.a[k] = 2;
              else if (q.mode === 'multi') S.a[k] = [q.opts.findIndex(o => o.x)];
              else if (q.mode === 'team') S.a[k] = {sel: [0]};
              else if (q.mode === 'acts') { const a = {}; q.acts.forEach((_, i) => a['a' + i] = 'no'); S.a[k] = a; } })); return S; };
          const sb = score(G, best()), sw = score(G, worst());
          res.best = [sb.total, sb.max, sb.pct, sb.sections.map(x => x.sub + '/' + x.max).join(' ')];
          res.worst = [sw.total, sw.pct, sw.answered, sw.units];
          const pts = (S, n) => { const [si, qi] = find(n); return gaPts(G, S, si, qi); };
          let S = blankState(G);
          const q4 = find('4')[2]; S.a[key('4')] = [0,1,2,3,4,5,6,7]; res.q4_8 = pts(S, '4'); S.a[key('4')] = [0,1,2,3,4,5,6]; res.q4_7 = pts(S, '4'); S.a[key('4')] = [oi('4', 'Not applicable')]; res.q4_na = pts(S, '4'); S.a[key('4')] = [15]; res.q4_other = pts(S, '4');
          S = blankState(G); S.a[key('6')] = {sel: [ri('Infectious diseases trained physician'), ri('Infectious diseases trained pharmacist'), ri('Clinical microbiologist')]}; res.q6_full = pts(S, '6');
          S.a[key('6')] = {sel: [ri('Infectious diseases trained physician'), ri('Other staff pharmacist')]}; res.q6_nomicro_q14blank = pts(S, '6');
          S.a[key('14')] = [oi('14', 'Infectious diseases trained physician'), oi('14', 'Other staff pharmacist')]; res.q6_nomicro_notpresent = pts(S, '6'); res.q14_nomicro = pts(S, '14');
          S.a[key('14')] = [oi('14', 'Infectious diseases trained physician'), oi('14', 'Other staff pharmacist'), oi('14', 'Clinical microbiologist')]; res.q6_nomicro_present = pts(S, '6'); res.q14_all = pts(S, '14');
          S.a[key('6')] = {sel: [0]}; res.q6_na = pts(S, '6');
          S.a[key('11')] = [oi('11', 'Member(s)')]; res.q11_member_only = pts(S, '11');
          S.a[key('32')] = [0, 1, 2, 3]; res.q32_full = pts(S, '32'); S.a[key('32')] = [0, 1, 2]; res.q32_part = pts(S, '32');
          const a9 = {}; for (let i = 0; i < 9; i++) a9['a' + i] = 'yes'; for (let i = 9; i < 18; i++) a9['a' + i] = 'no'; S.a[key('35')] = a9; res.q35_9 = pts(S, '35');
          delete a9.a8; S.a[key('35')] = Object.assign({}, a9, {a8: 'no'}); res.q35_8 = pts(S, '35');
          S.a[key('54')] = [0]; res.q54_1 = pts(S, '54'); S.a[key('54')] = [oi('54', 'Not applicable')]; res.q54_na = pts(S, '54');
          S.a[key('31')] = [0, 1, 2]; res.q31_3 = pts(S, '31'); S.a[key('31')] = [0, 1, 2, 3]; res.q31_4 = pts(S, '31');
          const P = toolById('pulcini-2019'), SP = blankState(P); P.sections.forEach((s, si) => s.items.forEach((q, qi) => SP.a[si + '.' + qi] = 'yes')); SP.a['1.1'] = 'no';
          const sp = score(P, SP); res.pulcini = [summaryLine(P, sp).main, sp.gaps ? sp.gaps.length : 'nogaps', sp.units];
          const C = toolById('cdc-outpatient-2026'), SC = blankState(C); SC.a['0.0'] = 'yes'; SC.f['0.0'] = [0, 2]; SC.a['0.1'] = 'no';
          const scc = score(C, SC); res.cdcout = [summaryLine(C, scc).main, summaryLine(C, scc).label, scc.units, ansRows(C, SC).filter(x => x.response).map(x => x.response.slice(0, 60))];
          const T = toolById('tracss-2026'), ST = blankState(T); res.tr_pick = ST.pick.length;
          ST.a['1.0'] = 2; ST.a['2.0'] = 4; ST.a['2.4.0'] = 1; ST.a['0.0'] = {0: 'Dr X, x@y.org'};
          const st = score(T, ST); res.tracss = [summaryLine(T, st).main, summaryLine(T, st).label, st.units, JSON.stringify(st.dist[1]), st.levels.filter(x => x.lab).map(x => x.n + ':' + x.lab).join(' ')];
          res.tr_rows = ansRows(T, ST).filter(x => x.response).map(x => x.n + ' ' + x.response.slice(0, 50));
          return res; }''')
        for k, v in r.items(): print(k, '=>', v)
        # G-ASET UI
        await page.goto(URL + '#tool-cdc-gaset-2024'); await page.wait_for_timeout(500)
        await page.evaluate("localStorage.clear()"); await page.goto(URL + '#home'); await page.goto(URL + '#tool-cdc-gaset-2024'); await page.wait_for_timeout(500)
        print('gaset sections', await page.locator('section.sect').count(), 'items', await page.locator('section.sect .q').count(), 'rubrics', await page.locator('details.rub').count())
        q6 = page.locator('#q-0-5')
        await q6.locator('input[data-f="sel"]').nth(1).check(); await page.wait_for_timeout(200)
        print('q6 fields after tick:', await page.locator('#q-0-5 .tfs').count(), await page.locator('#q-0-5 .tfs input[data-f="b"]').count())
        await page.locator('#q-0-5 input[data-f="b"]').first.fill('2'); await page.locator('#q-0-5 input[data-f="c"][value="yes"]').first.check()
        await page.locator('#q-0-5 select[data-f="d"]').first.select_option('1'); await page.locator('#q-0-5 select[data-f="e"]').first.select_option('0')
        await page.locator('#q-0-5 input[data-f="sel"]').nth(0).check(); await page.wait_for_timeout(200)
        print('q6 after NA: selected', await page.locator('#q-0-5 input[data-f="sel"]:checked').count())
        await page.locator('#q-0-5 input[data-f="sel"]').nth(1).check(); await page.wait_for_timeout(200)
        print('q6 after re-tick: selected', await page.locator('#q-0-5 input[data-f="sel"]:checked').count(), 'NA checked', await page.locator('#q-0-5 input[data-f="sel"]').nth(0).is_checked())
        # Q35 acts
        q35 = page.locator('#q-3-4')
        print('q35 35B disabled before', await q35.locator('input[data-f="b"]').first.is_disabled())
        await q35.locator('input[data-f="a"][value="yes"]').first.check(); await page.wait_for_timeout(200)
        print('q35 35B disabled after', await page.locator('#q-3-4 input[data-f="b"]').first.is_disabled())
        await page.locator('#q-3-4 input[data-f="b"][value="yes"]').first.check()
        # multi exclusivity on Q4
        await page.locator('#q-0-3 input[type=checkbox]').nth(0).check(); await page.locator('#q-0-3 input[type=checkbox]').nth(1).check()
        await page.locator('#q-0-3 input[type=checkbox]').nth(14).check(); await page.wait_for_timeout(200)
        print('q4 checked after NA', await page.locator('#q-0-3 input[type=checkbox]:checked').count())
        await page.locator('#q-0-0 input[type=radio]').nth(0).check(); await page.locator('#q-0-1 input[type=radio]').nth(1).check()
        await page.fill('#f-facility', 'GMCH Test'); await page.wait_for_timeout(400)
        print('gaset results:', (await page.locator('#results').inner_text()).replace('\n', ' | ')[:520])
        await page.locator('#q-0-5').scroll_into_view_if_needed(); await page.screenshot(path=ART + '/gaset_q6.png')
        await page.locator('#q-3-4').scroll_into_view_if_needed(); await page.screenshot(path=ART + '/gaset_q35.png')
        for kind in ['xlsx', 'docx', 'pdf']:
            async with page.expect_download() as dl: await page.click(f'[data-act="{kind}"]')
            d = await dl.value; path = os.path.join(OUT, 'gaset.' + kind); await d.save_as(path); print('saved', kind, os.path.getsize(path))
        # CDC outpatient UI
        await page.goto(URL + '#tool-cdc-outpatient-2026'); await page.wait_for_timeout(400)
        await page.locator('#q-0-0 input[value="yes"]').check(); await page.wait_for_timeout(200)
        print('cdc out follow-ups shown', await page.locator('#q-0-0 input[data-t="fum"]').count())
        await page.locator('#q-0-0 input[data-t="fum"]').nth(1).check(); await page.locator('#q-0-1 input[value="no"]').check(); await page.wait_for_timeout(300)
        print('cdc out results:', (await page.locator('#results').inner_text()).replace('\n', ' | ')[:260])
        await page.locator('#q-0-0').scroll_into_view_if_needed(); await page.screenshot(path=ART + '/cdcout.png')
        async with page.expect_download() as dl: await page.click('[data-act="docx"]')
        d = await dl.value; await d.save_as(os.path.join(OUT, 'cdcout.docx'))
        # Pulcini
        await page.goto(URL + '#tool-pulcini-2019'); await page.wait_for_timeout(400)
        print('pulcini items', await page.locator('section.sect .q').count(), 'notes', await page.locator('.q .note, .snote').count())
        print('pulcini credit:', (await page.locator('.credit').inner_text()).replace('\n', ' | ')[:300])
        # TrACSS
        await page.goto(URL + '#tool-tracss-2026'); await page.wait_for_timeout(600)
        print('tracss chips', await page.locator('#pick .chip').all_inner_texts())
        print('tracss sections shown', await page.locator('section.sect').count(), 'items', await page.locator('section.sect .q').count(), 'letter chips', await page.locator('.lv-n').count(), 'mandatory', await page.locator('.badge.soon').count())
        await page.locator('#q-1-0 input[type=radio]').nth(3).check()
        await page.locator('#q-2-5 input[data-t="num"]').first.fill('120'); await page.wait_for_timeout(500)
        await page.locator('#pick .chip').nth(3).click(); await page.wait_for_timeout(300)
        print('after unpick IV: sections', await page.locator('section.sect').count())
        print('tracss results:', (await page.locator('#results').inner_text()).replace('\n', ' | ')[:400])
        await page.locator('#q-1-0').scroll_into_view_if_needed(); await page.screenshot(path=ART + '/tracss_21.png')
        await page.locator('#q-2-5').scroll_into_view_if_needed(); await page.screenshot(path=ART + '/tracss_36.png')
        for kind in ['xlsx', 'docx', 'pdf']:
            async with page.expect_download() as dl: await page.click(f'[data-act="{kind}"]')
            d = await dl.value; path = os.path.join(OUT, 'tracss.' + kind); await d.save_as(path); print('saved', kind, os.path.getsize(path))
        # library / coming next
        await page.goto(URL + '#library'); await page.wait_for_timeout(400)
        print('library chips', await page.locator('#libst .chip').all_inner_texts(), '| coming next text present:', 'Coming next' in await page.locator('#app').inner_text())
        # mobile
        m = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = await m.new_page(); mp.on('pageerror', lambda e: errs.append('M ' + str(e)))
        await mp.goto(URL + '#tool-cdc-gaset-2024'); await mp.wait_for_timeout(600)
        await mp.locator('#q-0-5 input[data-f="sel"]').nth(1).check(); await mp.wait_for_timeout(300)
        await mp.locator('#q-0-5').scroll_into_view_if_needed(); await mp.screenshot(path=ART + '/m_gaset_q6.png')
        print('m gaset scrollWidth', await mp.evaluate('document.documentElement.scrollWidth'))
        await mp.goto(URL + '#tool-tracss-2026'); await mp.wait_for_timeout(600)
        await mp.locator('#q-2-5').scroll_into_view_if_needed(); await mp.screenshot(path=ART + '/m_tracss.png')
        print('m tracss scrollWidth', await mp.evaluate('document.documentElement.scrollWidth'))
        print('ERRORS', errs); await b.close()
asyncio.run(main())
