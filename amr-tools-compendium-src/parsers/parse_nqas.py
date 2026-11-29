# Extracts Area of Concern F (Infection Control) from the official NQAS department checklists.
import openpyxl, openpyxl.utils, re, json, warnings, sys
warnings.filterwarnings('ignore')
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # amr-tools-compendium-src
SOURCES = os.environ.get('AMR_SOURCES', os.path.join(ROOT, 'sources'))  # the publishers' files
D = SOURCES + '/'
clean = lambda v: re.sub(r'[ \t]+', ' ', re.sub(r'\s*\n\s*', '\n', str(v))).strip() if v is not None else ''
SKIP = {'department wise', 'laqshya summary', 'hospital score', 'hospital score card', 'general details', 'hwc-hsc _standards', 'hwc-hsc_me', 'sheet1'}

def hdr_cols(ws):
    for r in range(1, 90):
        vals = [clean(ws.cell(r, c).value).lower() for c in range(1, 15)]
        if any(v.startswith('checkpoint') for v in vals):
            find = lambda *keys: next((i + 1 for i, v in enumerate(vals) if any(v.startswith(k) for k in keys)), None)
            return r, {'ref': find('services reference', 'reference', 'standard'), 'me': find('measurable', 'me statement'), 'cp': find('checkpoint'), 'comp': find('compliance'),
                       'method': find('assessment', 'audit method'), 'mov': find('means', 'mean of', 'audit support'), 'std': find('area of concern')}
    return None, None

def parse_sheet(wv, wf):
    hr, col = hdr_cols(wv)
    if not hr: return None
    if col['ref'] and clean(wv.cell(hr, col['ref']).value).lower().startswith('services'):
        col['ref'] = col['ref'] + 1  # AAM layout: 'Services Reference' then 'Reference No'
    # Area F header row
    frow = None
    for r in range(hr + 1, wf.max_row + 1):
        t = ' '.join(clean(wv.cell(r, c).value) for c in range(1, 6))
        if re.search(r'Area of Concern\s*[-:]?\s*F\b', t, re.I) and any(isinstance(c.value, str) and c.value.startswith('=') for c in wf[r]): frow = r; break
    if not frow: return None
    # formula cells on the area row give the standard rows; standard rows give checkpoint ranges
    fcells = [c for c in wf[frow] if isinstance(c.value, str) and c.value.startswith('=')]
    sum_cell = fcells[0]
    letter = re.match(r'([A-Z]+)', sum_cell.coordinate).group(1)
    refs = re.findall(r'([A-Z]+)(\d+)', sum_cell.value.replace('SUM', ''))
    comp_letter = openpyxl.utils.get_column_letter(col['comp'])
    stds = []
    def std_title(sr): return clean(wv.cell(sr, (col['std'] or col['me'])).value)
    if refs and all(c == comp_letter for c, _ in refs):
        # the area formula sums checkpoint cells directly: group them under their preceding Standard row
        for c, rr in refs:
            rr = int(rr); sr = rr
            while sr > frow and not clean(wv.cell(sr, col['ref']).value).lower().startswith('standard'): sr -= 1
            if stds and stds[-1]['row'] == sr: stds[-1]['range'] = (stds[-1]['range'][0], rr)
            else: stds.append({'row': sr, 'code': clean(wv.cell(sr, col['ref']).value), 'title': std_title(sr), 'range': (rr, rr), 'ccol': comp_letter, 'cntf': None, 'direct': True})
    else:
        for c, sr in refs:
            sr = int(sr)
            f = wf[letter + str(sr)].value
            m = re.fullmatch(r'=SUM\(([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?\)', str(f).replace(' ', ''))
            assert m, ('std formula', sr, f)
            ccol, a = m.group(1), int(m.group(2)); b = int(m.group(4)) if m.group(4) else a
            stds.append({'row': sr, 'code': clean(wv.cell(sr, col['ref']).value), 'title': std_title(sr), 'range': (a, b), 'ccol': ccol, 'cntf': None})
    out = []
    for s in stds:
        a, b = s['range']; cur_me = None; items = []
        for r in range(a, b + 1):
            ref = clean(wv.cell(r, col['ref']).value)
            me = clean(wv.cell(r, col['me']).value)
            if ref.upper().startswith('ME'):
                cur_me = (ref, me)
            cp = clean(wv.cell(r, col['cp']).value)
            comp = wv[s['ccol'] + str(r)].value
            if not cp: continue
            items.append({'me': cur_me, 'text': cp, 'method': clean(wv.cell(r, col['method']).value) if col['method'] else '',
                          'mov': clean(wv.cell(r, col['mov']).value) if col['mov'] else '', 'row': r, 'val': comp})
        out.append({'code': s['code'], 'title': s['title'], 'items': items, 'cntf': s['cntf']})
    return out

FILES = [
 ('nqas-f-dh', 'DH-20_NQAS_Toolkit _28-June_2023.xlsx'),
 ('nqas-f-chc', 'NQAS_Integrated_CHC_Checklist_15oct.xlsx'),
 ('nqas-f-chc-nonfru', 'NQAS_Int_NonFRU_CHC _Checklist_15oct.xlsx'),
 ('nqas-f-phc', 'PHC Toolkit_19March20.xlsx'),
 ('nqas-f-uphc', 'UPHC NQAS CheckList.xlsx'),
 ('nqas-f-aam', 'Ayushmann Arogya Mandir NQAS checklist 3 April 2024 - 4 PM.xlsx'),
]
if __name__ == '__main__':
    res = {}
    for fid, fn in FILES:
        wbv = openpyxl.load_workbook(D + fn, data_only=True); wbf = openpyxl.load_workbook(D + fn, data_only=False)
        depts = []
        for ws in wbv.worksheets:
            if ws.title.strip().lower() in SKIP: continue
            p = parse_sheet(ws, wbf[ws.title])
            if p is None: print('   no area F:', fid, repr(ws.title)); continue
            n = sum(len(s['items']) for s in p)
            depts.append({'sheet': ws.title.strip(), 'stds': p, 'n': n})
        res[fid] = depts
        print(fid, 'departments', len(depts), 'checkpoints', sum(d['n'] for d in depts), [(d['sheet'], d['n']) for d in depts])
    json.dump(res, open(os.path.join(ROOT, 'nqas_raw.json'), 'w', encoding='utf-8'), ensure_ascii=False, default=str)
