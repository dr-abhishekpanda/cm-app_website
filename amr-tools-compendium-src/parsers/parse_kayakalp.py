# Builds Kayakalp tool data from the official NHSRC/MoHFW toolkit workbooks (July 2024 versions).
import openpyxl, re, json, warnings
warnings.filterwarnings('ignore')
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # amr-tools-compendium-src
SOURCES = os.environ.get('AMR_SOURCES', os.path.join(ROOT, 'sources'))  # the publishers' files
D = SOURCES + '/'
FILES = [
 ('kayakalp-dh-2024', 'Kayakalp Toolkit DH, SDH & CHC_19 July 2024-N.xlsx', 'Kayakalp (DH, SDH, CHC)', 'Kayakalp: Checklist for Assessment (DH, SDH and CHC)', ['ipc', 'admin', 'nurse'], 'hospital'),
 ('kayakalp-phc-beds-2024', 'Kayakalp Toolkit-PHC with beds_19 July 24_0.xlsx', 'Kayakalp (PHC with beds)', 'Kayakalp: Checklist for Assessment, PHC (with beds)', ['phc', 'ipc', 'admin', 'nurse'], 'primary'),
 ('kayakalp-phc-2024', 'Kayakalp Toolkit PHC  without beds-19 July 2024_0.xlsx', 'Kayakalp (UPHC, APHC)', 'Kayakalp: Checklist for Assessment, UPHC/APHC (without beds)', ['phc', 'ipc', 'admin', 'nurse'], 'primary'),
 ('kayakalp-aam-2024', 'Kayakalp Toolkit_AAM _19 July 2024_0.xlsx', 'Kayakalp (AAM-SC)', 'Kayakalp: Checklist for Assessment, Ayushman Arogya Mandir (Sub-Centre)', ['phc', 'chw', 'nurse'], 'primary'),
]
clean = lambda v: re.sub(r'[ \t]+', ' ', re.sub(r'\s*\n\s*', '\n', str(v))).strip() if v is not None else ''
REF = lambda s: [int(x) for x in re.findall(r'H(\d+)', s)]
def rows_of(formula):
    m = re.fullmatch(r'=\s*SUM\(\s*H(\d+)\s*:\s*H(\d+)\s*\)', formula.replace(' ', ''))
    return list(range(int(m.group(1)), int(m.group(2)) + 1)) if m else REF(formula)

def parse(fid, fname, short, title, aud, ctx):
    wv = openpyxl.load_workbook(D + fname, data_only=True).worksheets[0]
    wf = openpyxl.load_workbook(D + fname, data_only=False).worksheets[0]
    hdr = next(r[0].row for r in wv.iter_rows(min_row=1, max_row=80) if str(r[0].value or '').strip() in ('S.No', 'Ref. No.'))
    head = [clean(c.value) for c in wv[hdr]]
    col = {k: next(i for i, h in enumerate(head) if h.lower().startswith(k)) for k in ['criteria', 'assessment', 'means', 'compliance']}
    wcol = next((i for i, h in enumerate(head) if h.lower().startswith('wash')), None)
    version = next((clean(c.value) for r in wv.iter_rows(min_row=1, max_row=3) for c in r if c.value and 'ver' in str(c.value).lower() and ('KK' in str(c.value) or 'Ver' in str(c.value))), '')
    areas, crit_by_row, cp_by_row, area_by_row = [], {}, {}, {}
    cur_area = None
    other_rows = []
    for r in range(hdr + 1, wv.max_row + 1):
        sn = clean(wv.cell(r, 1).value)
        if not sn: continue
        txt = clean(wv.cell(r, col['criteria'] + 1).value)
        if re.fullmatch(r'[A-H]\.?', sn):
            cur_area = {'code': sn[0], 'title': txt, 'row': r, 'criteria': [], 'shownMax': wv.cell(r, col['compliance'] + 1).value}
            areas.append(cur_area); area_by_row[r] = cur_area
        elif re.fullmatch(r'[A-H]\d+\.?', sn) and isinstance(wf.cell(r, col['compliance'] + 1).value, str):
            f = wf.cell(r, col['compliance'] + 1).value
            assert isinstance(f, str) and f.startswith('='), (fid, sn, f)
            c = {'n': sn, 'title': txt, 'row': r, 'rows': rows_of(f), 'cps': []}
            cur_area['criteria'].append(c); crit_by_row[r] = c
        elif re.fullmatch(r'\d+', sn) and not txt:
            continue  # helper list of compliance values (0, 1, 2) used by the sheet's drop-downs
        else:
            other_rows.append(r)
    # checkpoints are exactly the rows each criterion sums (the source formulas), whatever their printed numbering
    for c in crit_by_row.values():
        for r in c['rows']:
            sn = clean(wv.cell(r, 1).value)
            cp = {'n': sn, 'text': clean(wv.cell(r, col['criteria'] + 1).value), 'method': clean(wv.cell(r, col['assessment'] + 1).value), 'mov': clean(wv.cell(r, col['means'] + 1).value), 'row': r}
            assert sn and cp['text'], (fid, c['n'], r)
            if wcol is not None:
                w = clean(wv.cell(r, wcol + 1).value)
                if w and not re.fullmatch(r'\d+', w): cp['washTag'] = w
            c['cps'].append(cp); cp_by_row[r] = cp
    orphans = [(r, clean(wv.cell(r, 1).value)) for r in other_rows if r not in cp_by_row]
    assert not orphans, (fid, 'rows not summed by any criterion', orphans[:5])
    irregular = [cp['n'] for cp in cp_by_row.values() if not re.fullmatch(r'[A-H]\d+\.\d+', cp['n'])]
    # scorecard formulas
    top = {c.coordinate: c.value for r in wf.iter_rows(min_row=1, max_row=hdr - 1) for c in r if isinstance(c.value, str) and c.value.startswith('=')}
    def area_of_cell(coord):  # thematic total cells in the score card reference criterion rows
        rows = REF(top[coord])
        a = next(a for a in areas if {c['row'] for c in a['criteria']} == set(rows))
        return a['code']
    kk = next((k for k, v in top.items() if re.search(r'/\s*(244|366|650)', v)), None)
    denom = int(re.search(r'/\s*(\d+)', top[kk]).group(1))
    total_cells = re.findall(r'[A-H]\d+', top[kk].split('/')[0])
    kk_areas = [area_of_cell(c) for c in total_cells]
    eco = None
    ecok = next((k for k, v in top.items() if '/200' in v.replace(' ', '')), None)
    if ecok:
        parts = []
        for rr in REF(top[ecok]):
            if rr in area_by_row: parts.append({'area': area_by_row[rr]['code']})
            elif rr in crit_by_row: parts.append({'crit': crit_by_row[rr]['n']})
            else: raise Exception('eco ref ' + str(rr))
        eco = {'parts': parts, 'max': 200}
    # WASH: rows with category names and formulas listing checkpoint rows
    wash = []
    for r in range(1, hdr):
        for c in range(1, 9):
            nm = clean(wv.cell(r, c).value)
            if nm in ('Water', 'Sanitation and Healthcare Waste', 'Hygiene', 'Management'):
                f = wf.cell(r, c + 1).value  # obtained marks formula sits in the next column
                mx = wv.cell(r, c + 2).value
                assert isinstance(f, str) and f.startswith('='), (fid, nm, f)
                ids = [cp_by_row[x]['n'] for x in REF(f)]
                wash.append({'name': nm, 'items': ids, 'max': mx})
    for w in wash: assert w['max'] == 2 * len(w['items']), (fid, w['name'], w['max'], len(w['items']))
    # cross-check WASH tags in the sheet against the formulas (report only)
    tagged = {}
    for cp in cp_by_row.values():
        if cp.get('washTag'): tagged.setdefault(cp['washTag'], []).append(cp['n'])
    sections = []
    for a in areas:
        items = []
        amax = 0
        for c in a['criteria']:
            cmax = 2 * len(c['cps']); amax += cmax
            for i, cp in enumerate(c['cps']):
                q = {'n': cp['n'], 'text': cp['text'], 'mode': 'one', 'opts': 'KK', 'crit': c['n']}
                if cp['method']: q['method'] = cp['method']
                if cp['mov']: q['mov'] = cp['mov']
                if i == 0: q['heading'] = c['n'] + ' ' + c['title'] + ' (' + str(cmax) + ' marks)'
                items.append(q)
        if a['shownMax'] not in (None, ''): assert int(a['shownMax']) == amax, (fid, a['code'], a['shownMax'], amax)
        sections.append({'title': a['code'] + '. ' + a['title'], 'code': a['code'], 'max': amax, 'items': items})
    ns = [q['n'] for s in sections for q in s['items']]; assert len(ns) == len(set(ns)), (fid, 'duplicate checkpoint numbers')
    total_max = sum(s['max'] for s in sections if s['code'] in kk_areas)
    assert total_max == denom, (fid, total_max, denom)
    return {'id': fid, 'short': short, 'title': title, 'ctx': ctx, 'aud': aud, 'version': version, 'sections': sections,
            'scoring': {'type': 'kayakalp', 'areas': kk_areas, 'denom': denom, 'eco': eco, 'wash': wash},
            'stats': {'areas': len(areas), 'criteria': sum(len(a['criteria']) for a in areas), 'checkpoints': len(cp_by_row)},
            'washTagged': {k: len(v) for k, v in tagged.items()}, 'irregular': irregular}

if __name__ == '__main__':
    out = [parse(*f) for f in FILES]
    for t in out:
        print(t['id'], t['version'], t['stats'], 'denom', t['scoring']['denom'], 'areas', t['scoring']['areas'])
        print('   area max', [(s['code'], s['max']) for s in t['sections']])
        print('   wash', [(w['name'], w['max'], len(w['items'])) for w in t['scoring']['wash']], 'tagged', t['washTagged'])
        print('   eco', t['scoring']['eco'], 'irregular numbering', t['irregular'])
    json.dump(out, open(os.path.join(ROOT, 'kayakalp.json'), 'w', encoding='utf-8'), ensure_ascii=False)
