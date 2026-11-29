import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path[:0] = [ROOT, HERE]
TEXT = os.environ.get('AMR_TEXT', os.path.join(ROOT, 'sources', 'text'))  # pdftotext output (checks/make_text.py)
from fidelity import streams, check
import d_ipcaf as d
T=os.path.join(TEXT, 'WHO_IPCAF_2018_UWmirror')
srcs = streams(T+'.txt', T+'_raw.txt')
strings=[]
for c in d.CC:
    strings.append(('section', c['title']))
    if c.get('note'): strings.append(('cnote', c['note']))
    for q in c['items']:
        strings.append((c['title'][:16]+' Q'+q['n'], q['text']))
        if q.get('heading'): strings.append(('heading', q['heading']))
        if q.get('note'): strings.append(('note '+q['n'], q['note']))
        for o in q.get('opts',[]): strings.append(('opt '+q['n'], o['t']))
        for s in q.get('sub',[]):
            strings.append(('sub '+q['n'], s['text']))
            for o in s['opts']: strings.append(('subopt '+q['n'], o['t']))
for x in d.TOOL['intro']: strings.append(('intro', x))
strings.append(('after', d.TOOL['scoring']['after']))
bad = check(strings, srcs)
print('checked', len(strings), 'not found:', len(bad))
for b in bad: print(' ', b[0], '|', b[1][:160])
