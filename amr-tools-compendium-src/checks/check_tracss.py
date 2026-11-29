import re
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path[:0] = [ROOT, HERE]
TEXT = os.environ.get('AMR_TEXT', os.path.join(ROOT, 'sources', 'text'))  # pdftotext output (checks/make_text.py)
from d_tracss import TRACSS as t
L = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
raw = open(os.path.join(TEXT, 'TrACSS_cover_letter_introduction_and_questionnaire_10.0_2026_EN.txt')).read()
lay = open(os.path.join(TEXT, 'TrACSS_cover_letter_introduction_and_questionnaire_10.0_2026_EN.layout.txt')).read()
# drop footnote superscripts glued to words in both sources by comparing letters only and also a digit-free variant
src = L(raw); srcl = L(re.sub(r'\s+', ' ', lay)); src_nd = re.sub(r'\d', '', src); srcl_nd = re.sub(r'\d', '', srcl)
bad = n = 0
def chk(x, tag):
    global bad, n
    n += 1
    y = L(x); y_nd = re.sub(r'\d', '', y)
    if y in src or y in srcl or y_nd in src_nd or y_nd in srcl_nd: return
    # allow pieces split across columns: every 6-word window must appear
    w = re.findall(r'[A-Za-z0-9]+', x)
    if len(w) > 8 and all(re.sub(r'\d', '', L(' '.join(w[i:i + 6]))) in src_nd or re.sub(r'\d', '', L(' '.join(w[i:i + 6]))) in srcl_nd for i in range(0, len(w) - 5, 3)): return
    bad += 1; print('X', tag, '|', x[:150])
for p in t['intro']:
    if isinstance(p, str): chk(p, 'intro')
for s in t['sections']:
    chk(s['title'], 'section')
    for q in s['items']:
        tag = q['n'] or '(end)'
        chk(q['text'], tag)
        if q.get('title'): chk(q['title'], tag + ' title')
        if q.get('heading'): chk(q['heading'].replace(' 4.5 ', ' '), tag + ' heading')
        for o in q.get('opts') or []: chk(o['t'].replace(' (if selected D, move to 4.7.1)', '').replace(' (if selected E, move to 4.7.1)', '').replace(' (if selected D, move to 4.8.1)', '').replace(' (if selected E, move to 4.8.1)', '').replace(' [If selected move to 5.3.1]', ''), tag + ' opt')
        for u in q.get('sub') or []:
            chk(u['text'], tag + ' sub')
            for o in u['opts']: chk(o['t'], tag + ' subopt')
        for f in q.get('fields') or []: chk(f, tag + ' field')
        for b in q.get('bullets') or []: chk(b, tag + ' bullet')
        for z in q.get('notes') or []: chk(z, tag + ' note')
print('checked', n, 'problems', bad)
