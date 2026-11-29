# Parse the TrACSS 2026 (10.0) questionnaire PDF (pages 7-41) into body lines and footnotes from pdftotext -bbox word boxes.
# Words under 8.5 pt high are superscript footnote markers (dropped from the text); at the left margin they anchor footnotes.
import re, sys, json, html, subprocess
P = sys.argv[1]; OUT = sys.argv[2]
def page_words(p):
    xml = subprocess.run(['pdftotext', '-f', str(p), '-l', str(p), '-bbox', P, '-'], capture_output=True, text=True).stdout
    return [dict(x0=float(a), y0=float(b), x1=float(c), y1=float(d), t=html.unescape(t)) for a, b, c, d, t in
            re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>', xml)]
def lines_of(ws):
    ws = sorted(ws, key=lambda w: (w['y1'], w['x0'])); out = []
    for w in ws:
        if out and abs(out[-1][-1]['y1'] - w['y1']) < 3.5: out[-1].append(w)
        else: out.append([w])
    res = []
    for l in out:
        l = sorted(l, key=lambda w: w['x0']); s = ''; prev = None
        for w in l:
            s = w['t'] if prev is None else s + (' ¦ ' if w['x0'] - prev['x1'] > 12 else ' ') + w['t']
            prev = w
        res.append({'x': l[0]['x0'], 'y': l[0]['y1'], 'top': min(w['y0'] for w in l), 's': s})
    return res
npages = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', P], capture_output=True, text=True).stdout).group(1))
body = []; foot = {}
for p in range(7, npages + 1):
    ws = page_words(p)
    small = [w for w in ws if (w['y1'] - w['y0']) < 8.5]
    big = [w for w in ws if (w['y1'] - w['y0']) >= 8.5]
    # superscript markers in the body (not footnote anchors) become {fn:N} tokens on the line they belong to
    for w in small:
        if w['x0'] >= 52 and re.fullmatch(r'[\d,]+', w['t'].strip(',')):
            tgt = [b for b in big if b['y0'] - 2 <= w['y1'] <= b['y1'] + 2]
            if tgt:
                b0 = min(tgt, key=lambda b: abs(b['y1'] - w['y1']))
                big.append(dict(x0=w['x0'], x1=w['x1'], y0=b0['y0'], y1=b0['y1'], t='{fn:' + w['t'].strip(',') + '}'))
    ls = [l for l in lines_of(big) if not l['s'].startswith('Tracking AMR Country Self-assessment Survey')]
    if ls and re.fullmatch(r'\d{1,2}', ls[-1]['s']): ls = ls[:-1]
    anchors = sorted([w for w in small if w['x0'] < 52 and re.fullmatch(r'\d{1,2}', w['t'])], key=lambda w: w['y0'])
    if anchors:
        top = anchors[0]['y0'] - 2
        fl = [l for l in ls if l['y'] > top]; ls = [l for l in ls if l['y'] <= top]
        for i, a in enumerate(anchors):
            lo = a['y0'] - 3; hi = anchors[i + 1]['y0'] - 3 if i + 1 < len(anchors) else 10 ** 6
            foot[a['t']] = ' '.join(l['s'] for l in fl if lo <= l['top'] < hi)
    for l in ls: body.append({'p': p, 'x': round(l['x']), 'y': round(l['y'], 1), 's': l['s']})
json.dump({'body': body, 'foot': foot}, open(OUT, 'w'), ensure_ascii=False, indent=0)
print('body lines', len(body), 'footnotes', len(foot), sorted(foot, key=int))
