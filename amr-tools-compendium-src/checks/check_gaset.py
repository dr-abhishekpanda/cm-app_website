import re
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path[:0] = [ROOT, HERE]
TEXT = os.environ.get('AMR_TEXT', os.path.join(ROOT, 'sources', 'text'))  # pdftotext output (checks/make_text.py)
from d_gaset import GASET as t
L = lambda s: re.sub(r'[^a-z0-9≥]', '', s.lower())
tool = L(open(os.path.join(TEXT, 'Global-Stewardship-Tool-508.txt')).read())
rub = L(open(os.path.join(TEXT, 'Global-Stewardship-Tool-Scoring-Guide-508.txt')).read())
bad = n = 0
def chk(x, src, tag):
    global bad, n
    n += 1
    if L(x) not in src: bad += 1; print('X', tag, '|', x[:110])
for p in t['intro']:
    if isinstance(p, str):
        for part in re.split(r'(?<=\.) (?=(?:Partially implemented|No) =)', p): chk(part, tool, 'intro')
for s in t['sections']:
    chk(s['title'], tool, 'section')
    for q in s['items']:
        chk(q['text'], tool, q['n'])
        for z in q.get('notes', []): chk(z, tool, q['n'] + ' note')
        for o in (q['opts'] if isinstance(q.get('opts'), list) else []): chk(o['t'], tool, q['n'] + ' opt')
        for r in q.get('roles', []): chk(r['t'], tool, '6 role')
        for c in q.get('cols', {}).values(): chk(c, tool, '6 col')
        for a in q.get('acts', []): chk(a, tool, '35 act')
        for z in q.get('rubric', []): chk(z.replace('•', ''), rub, q['n'] + ' rubric')
print('checked', n, 'problems', bad)
