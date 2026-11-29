import re
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path[:0] = [ROOT, HERE]
TEXT = os.environ.get('AMR_TEXT', os.path.join(ROOT, 'sources', 'text'))  # pdftotext output (checks/make_text.py)
from d_pulcini import PULCINI as t
L = lambda s: re.sub(r'[^a-z]', '', s.lower())
src = L(open(os.path.join(TEXT, 'pulcini.txt')).read().replace('ﬁ', 'fi').replace('ﬂ', 'fl'))
bad = 0; n = 0
for p in [x for x in t['intro'] if isinstance(x, str)]:
    n += 1
    if L(p) not in src: bad += 1; print('X intro', p[:80])
for s in t['sections']:
    for x in [s['title']] + ([s['note']] if s.get('note') else []):
        n += 1
        if L(x) not in src: bad += 1; print('X', x[:90])
    for q in s['items']:
        for x in [q['text']] + [z.replace('Accompanying comment: ', '') for z in q.get('notes', [])]:
            n += 1
            if L(x) not in src: bad += 1; print('X', q['n'], x[:90])
print('checked', n, 'problems', bad)
