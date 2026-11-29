# Stage 2: turn TrACSS body lines into question blocks with a first-pass classification.
import json, re, sys
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # amr-tools-compendium-src
d = json.load(open(os.path.join(ROOT, 'tracss_raw.json'), encoding='utf-8'))
QRE = re.compile(r'^([2-6]\.\d{1,2}(?:\.[a-z]| [a-z]:?)?)\s+(.*)$')
SEC = re.compile(r'^Section (II|III|IV|V|VI)\b')
lines = []; started = False
for l in d['body']:
    s = l['s'].replace(' ¦ ', '  ').strip()
    if SEC.match(s): started = True
    if started: lines.append({'p': l['p'], 'x': l['x'], 'y': l['y'], 's': s})
blocks = []; cur = None; pre = []; section = None
for l in lines:
    s = l['s']
    if SEC.match(s):
        section = s; cur = None; continue
    m = QRE.match(s)
    if m:
        cur = {'n': m.group(1).replace(' ', '.').rstrip(':'), 'section': section, 'head': m.group(2), 'pre': pre, 'lines': []}
        blocks.append(cur); pre = []; continue
    if cur is None: pre.append(s); continue
    cur['lines'].append(l)
def classify(b):
    L = [x['s'] for x in b['lines']]
    rat = [s for s in L if re.match(r'^O\s+[A-E](\s|$)', s)]
    sing = [s for s in L if re.match(r'^O\s+(?![A-E](\s|$))\S', s)]
    mult = [s for s in L if re.match(r'^o\s+\S', s)]
    return {'rating': len(rat), 'single': len(sing), 'multi': len(mult)}
for b in blocks: b['cls'] = classify(b)
json.dump(blocks, open(os.path.join(ROOT, 'tracss_blocks.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
for b in blocks:
    c = b['cls']; print(b['n'].ljust(7), 'R%d S%d M%d' % (c['rating'], c['single'], c['multi']), '| pre:', ' / '.join(b['pre'])[:70], '| head:', b['head'][:70])
