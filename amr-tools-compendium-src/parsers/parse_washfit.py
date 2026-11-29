# Parse the WASH FIT 2nd edition assessment form (Template 2, PDF pages 65-77) into indicators.
# Uses pdftotext -bbox word boxes. The form pages are rotated: reading position u = H - yMax, line position v = xMin.
import re, json, subprocess, html, sys
P = sys.argv[1]; OUT = sys.argv[2]
H = 841.89
CODE = re.compile(r'^\(?(W|S|HCWM|H|EC|E|M)_\d+[a-z]?\)?$')
def words(p):
    xml = subprocess.run(['pdftotext', '-f', str(p), '-l', str(p), '-bbox', P, '-'], capture_output=True, text=True).stdout
    out = []
    for m in re.finditer(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>', xml):
        x0, y0, x1, y1 = map(float, m.groups()[:4]); t = html.unescape(m.group(5))
        fs = x1 - x0  # every word on these pages is rotated, so the x-extent is the font size
        rot = fs < 10.2 or fs > 14  # drop the 10.6-pt page furniture; keep body text and the 15.2-pt domain title
        out.append({'u': H - y1, 'v': x0, 'w': x1 - x0, 't': t, 'rot': rot, 'x0': x0, 'y0': y0, 'x1': x1, 'y1': y1})
    return out
def lines_of(ws):
    ws = sorted(ws, key=lambda w: (round(w['v']), w['u'])); lines = []
    for w in ws:
        if lines and abs(lines[-1][0]['v'] - w['v']) < 3: lines[-1].append(w)
        else: lines.append([w])
    return [' '.join(x['t'] for x in sorted(l, key=lambda w: w['u'])) for l in lines]
def join(ls):
    s = ''
    for l in ls:
        l = l.strip()
        if not l: continue
        if not s: s = l
        elif (s.endswith('-') and not s.endswith(' -')) or s.endswith('–'): s += l
        elif s.endswith('/') : s += l
        else: s += ' ' + l
    return re.sub(r'\s+', ' ', s).strip()
def bullets(ls):
    items = []
    for l in ls:
        l = l.strip()
        if l.startswith('•'): items.append(l[1:].strip())
        elif items: items[-1] = join([items[-1], l])
        elif l: items.append(l)
    return items
rows = []; domain = None; notes = {}
for p in range(65, 78):
    ws = [w for w in words(p) if w['rot']]
    hd = {w['t']: w for w in ws if w['t'] in ('Question', 'Category', 'Indicator', 'SCORE')}
    gy = [w for w in ws if w['t'] in ('Green', 'Yellow', 'Red') and abs(w['v'] - hd['Question']['v']) < 3]
    for w in gy: hd[w['t']] = w
    hv = hd['Question']['v']
    cols = [('q', hd['Question']['u']), ('cat', hd['Category']['u']), ('ind', hd['Indicator']['u']), ('g', hd['Green']['u']), ('y', hd['Yellow']['u']), ('r', hd['Red']['u']), ('s', hd['SCORE']['u'])]
    # domain title and notes: rotated words above the header row
    above = [w for w in ws if w['v'] < hv - 2 and w['t'] not in ('Assessment', 'Completeness', '(Total):', '(Water):', '0%', 'WASHFIT', 'Scores')]
    al = lines_of(above)
    for l in al:
        if l.isupper() and len(l) > 3: domain = l.strip()
        elif l.strip(): notes.setdefault(domain, []).append(l.strip())
    codes = sorted([w for w in ws if w['v'] > hv + 2 and cols[0][1] - 2 <= w['u'] < cols[1][1] - 2 and CODE.match(w['t'])], key=lambda w: w['v'])
    # bottom of the table: the 'Total' line in SCORE column, else max v of rotated words in the indicator column
    tot = [w for w in ws if w['t'] == 'Total' and w['u'] >= cols[6][1] - 40 and w['v'] > hv]
    vmax = min(w['v'] for w in tot) - 1 if tot else 10 ** 6
    for i, c in enumerate(codes):
        v0 = c['v'] - 2; v1 = codes[i + 1]['v'] - 2 if i + 1 < len(codes) else vmax
        cell = {k: [] for k, _ in cols}
        for w in ws:
            if not (v0 <= w['v'] < v1): continue
            k = None
            for kk, uu in cols:
                if w['u'] >= uu - 2: k = kk
            if k: cell[k].append(w)
        # split category into two sub-columns at the second bullet column
        bu = sorted({round(w['u']) for w in cell['cat'] if w['t'] == '•'})
        split = bu[-1] - 2 if len(bu) > 1 and bu[-1] - bu[0] > 20 else None
        c1 = [w for w in cell['cat'] if split is None or w['u'] < split]; c2 = [w for w in cell['cat'] if split is not None and w['u'] >= split]
        if split is None and bu and bu[0] > cols[1][1] + 20: c1, c2 = [], cell['cat']
        rows.append({'domain': domain, 'page': p, 'code': c['t'],
                     'sub': bullets(lines_of(c1)), 'tags': bullets(lines_of(c2)),
                     'ind': join(lines_of(cell['ind'])), 'g': join(lines_of(cell['g'])), 'y': join(lines_of(cell['y'])), 'r': re.sub(r'\s*\S*otal score\b.*$|\s*\S? ?Number \w* ?indicators assessed.*$', '', join(lines_of(cell['r']))),
                     'qx': join(lines_of([w for w in cell['q'] if w is not c]))})
# strip the printed page number (PDF page - 8) that sits under the last row of each page
for p in range(65, 78):
    last = [r for r in rows if r['page'] == p][-1]
    for k in ('ind', 'g', 'y', 'r'):
        last[k] = re.sub(r'\s+' + str(p - 8) + r'$', '', last[k])
json.dump({'rows': rows, 'notes': notes}, open(OUT, 'w'), ensure_ascii=False, indent=1)
print(len(rows), 'rows')
