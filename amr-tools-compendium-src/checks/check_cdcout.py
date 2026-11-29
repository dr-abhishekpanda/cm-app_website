import re
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path[:0] = [ROOT, HERE]
TEXT = os.environ.get('AMR_TEXT', os.path.join(ROOT, 'sources', 'text'))  # pdftotext output (checks/make_text.py)
from d_cdc_out import CDC_OUT as t
L = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
src = L(open(os.path.join(TEXT, 'Core-Elements-Outpatient-Appendix-B-508.txt')).read())
bad = n = 0
for q in t['sections'][0]['items']:
    for x in [q['heading'], q['text'], q['fuPrompt']] + q['fu']:
        n += 1
        if L(x) not in src: bad += 1; print('X', q['n'], x[:100])
print('checked', n, 'problems', bad)
