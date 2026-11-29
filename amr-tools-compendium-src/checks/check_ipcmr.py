import re
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path[:0] = [ROOT, HERE]
TEXT = os.environ.get('AMR_TEXT', os.path.join(ROOT, 'sources', 'text'))  # pdftotext output (checks/make_text.py)
from d_ipcmr import SEC, TER
def L(s): return re.sub(r'[^a-z]', '', s.lower())
SRC = {'who-ipc-mr-sec-2023': os.path.join(TEXT, 'WHO_IPC_MR_Tool_Secondary_2023.txt'),
       'who-ipc-mr-ter-2023': os.path.join(TEXT, 'WHO_IPC_MR_Tool_Tertiary_2023.txt')}
LABELS = ('Health and care worker protection and safety: ', 'Aseptic techniques: ', 'Triage: ')
bad = 0
for t in (SEC, TER):
    src = L(open(SRC[t['id']]).read())
    pieces = [('respondent', t['respondent'][4:])] + [('intro', p) for p in t['intro']] + [('met', t['scoring']['met']), ('after', t['scoring']['after'])]
    for s in t['sections']:
        pieces.append(('section', s['title'].split('. ', 1)[-1].split(': ', 1)[-1]))
        if s.get('note'): pieces.append(('snote', s['note']))
        for n in s.get('notes', []): pieces.append(('snotes', n))
        for q in s['items']:
            pieces.append((s['title'][:16] + ' Q' + q['n'], q['text'] + ' ' + ' '.join(q.get('bullets', []))))
            if q.get('heading'): pieces.append(('heading', q['heading']))
            for n in q.get('notes', []):
                for lb in LABELS:
                    if n.startswith(lb): n = n[len(lb):]
                pieces.append(('note ' + q['n'], n))
    for k, p in pieces:
        if L(p) not in src:
            bad += 1; print('MISSING', t['id'], k, '|', p[:120])
    print(t['id'], 'checked', len(pieces), 'pieces')
print('problems:', bad)
