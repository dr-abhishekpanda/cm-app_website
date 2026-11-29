import re
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path[:0] = [ROOT, HERE]
TEXT = os.environ.get('AMR_TEXT', os.path.join(ROOT, 'sources', 'text'))  # pdftotext output (checks/make_text.py)
from d_ivos import ADULT, PAED
def L(s): return re.sub(r'[^a-z0-9]', '', s.lower())
SRC = {ADULT['id']: os.path.join(TEXT, 'UKHSA_IVOS_Decision_Aid_Adults.txt'), PAED['id']: os.path.join(TEXT, 'UKHSA_IVOS_Decision_Aid_Paediatrics.txt')}
bad = 0
for t in (ADULT, PAED):
    raw = open(SRC[t['id']]).read()
    src = L(raw)
    pieces = [(k, x) for k, x in [('title', t['title']), ('subtitle', t['subtitle'])]]
    for p in t['intro']:
        if isinstance(p, str): pieces += [('intro', x) for x in re.split(r'(?:Why|When) use this IVOS decision aid\? ', p) if x]
    for s in t['sections']:
        pieces.append(('section', s['title']))
        for n in s.get('notes', []): pieces.append(('snote', n))
        if s.get('lead'): pieces.append(('lead', s['lead']))
        pieces += [('rule-out', s['rule']['out'])]
        for q in s['items']: pieces.append(('item ' + q['n'], q['text']))
    for a, b in t['scoring']['blocks']: pieces += [('block', a), ('block', b)]
    for k, p in pieces:
        if L(p) not in src:
            bad += 1; print('MISSING', t['id'], k, '|', p[:110])
    print(t['id'], len(pieces), 'pieces')
print('problems', bad)
