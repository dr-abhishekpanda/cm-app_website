# Stage 3: TrACSS question blocks -> draft items (generic rules); special blocks are overridden in d_tracss.py.
import json, re
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # amr-tools-compendium-src
blocks = json.load(open(os.path.join(ROOT, 'tracss_blocks.json'), encoding='utf-8'))
raw = json.load(open(os.path.join(ROOT, 'tracss_raw.json'), encoding='utf-8')); FOOT = raw['foot']
FN = re.compile(r'\s*\{fn:([\d,]+)\}\s*')
def fns(s): return [x for m in FN.finditer(s) for x in m.group(1).split(',')]
def clean(s): return re.sub(r" ([.,;:?])", r"\1", re.sub(r"\s+", " ", FN.sub(" ", s))).strip()
def join(parts):
    out = ''
    for p in parts:
        p = p.strip()
        if not p: continue
        if out.endswith('-') and not out.endswith(' -'): out += p
        else: out = (out + ' ' + p).strip()
    return out
PROMPT = re.compile(r'^(If you wish|If you have published|Or, if you wish|Please send|please upload)', re.I)
def rating_fix(b):
    """A-E rating blocks: letters sit beside the middle of their description, so split the description lines into
    contiguous paragraphs, one per radio, each spanning its radio's height; prefer splits at sentence ends."""
    L = b['lines']
    radios = [i for i, l in enumerate(L) if re.match(r'^O\s+[A-E](\s|$)', l['s'])]
    labs = [re.match(r'^O\s+([A-E])', L[i]['s']).group(1) for i in radios]
    if len(radios) < 4 or ''.join(labs) != 'ABCDE'[:len(labs)]: return None
    first = radios[0]; start = first
    t0 = re.sub(r'^O\s+[A-E]\s*', '', L[first]['s'])
    while (not t0 or t0[0].islower() or t0[0] == '(') and start - 1 >= 0 and L[start - 1]['x'] >= 80 and L[start - 1]['p'] == L[first]['p'] and L[first]['y'] - L[start - 1]['y'] < 30: start -= 1
    end = radios[-1] + 1
    while end < len(L) and L[end]['x'] >= 80 and not re.match(r'^[Oo]\s', L[end]['s']): end += 1
    Y = lambda l: l['p'] * 1000 + l['y']
    D = []
    for i in range(start, end):
        l = L[i]; txt = re.sub(r'^O\s+[A-E]\s*', '', l['s']) if i in radios else l['s']
        if txt.strip(): D.append((Y(l), txt))
    R = [Y(L[i]) for i in radios]; n = len(R); m = len(D)
    def ok(a, bb, r):  # lines a..bb-1 form the paragraph of radio r
        ys = [D[k][0] for k in range(a, bb)]
        return min(ys) - 9 <= R[r] <= max(ys) + 9
    def cost(j):  # boundary before line j
        prev, nxt = D[j - 1][1].rstrip(), D[j][1].lstrip()
        return 0 if (prev.endswith(('.', ':', ')')) and nxt[:1].isupper()) else 1
    INF = 10 ** 9; dp = [[INF] * (m + 1) for _ in range(n + 1)]; back = [[0] * (m + 1) for _ in range(n + 1)]; dp[0][0] = 0
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            for k in range(i - 1, j):
                if dp[i - 1][k] >= INF or not ok(k, j, i - 1): continue
                c = dp[i - 1][k] + (cost(k) if k > 0 else 0)
                if c < dp[i][j]: dp[i][j] = c; back[i][j] = k
    if dp[n][m] >= INF: return None
    cuts = []; j = m
    for i in range(n, 0, -1): k = back[i][j]; cuts.append((k, j)); j = k
    cuts.reverse()
    opts = [{'lab': labs[i], 'parts': [D[k][1] for k in range(a, bb)], 'x': 0} for i, (a, bb) in enumerate(cuts)]
    return start, end, opts

def build(b):
    rf = rating_fix(b)
    if rf:
        start, end, ropts = rf
        b = dict(b, lines=b['lines'][:start] + [{'p': 0, 'x': 0, 'y': 0, 's': '__RATING__'}] + b['lines'][end:])
    allfn = fns(b['head']) + [x for o in (rf[2] if rf else []) for t in o['parts'] for x in fns(t)]; q = {'n': b['n'], 'section': b['section'], 'textParts': [b['head']], 'opts': [], 'mopts': [], 'notes': [], 'follow': None, 'tail': []}
    cur = None; mode = 'text'
    for l in b['lines']:
        s = l['s']; allfn += fns(s)
        if s == '__RATING__':
            q['opts'] += ropts; mode = 'opts'; cur = None; continue
        mr = None; ms_ = re.match(r'^O\s+(.*)$', s); mm = re.match(r'^o\s+(.*)$', s)
        if mr:
            cur = {'lab': mr.group(1), 'parts': [mr.group(2) or ''], 'x': l['x']}; q['opts'].append(cur); mode = 'opts'
        elif ms_:
            cur = {'parts': [ms_.group(1)], 'x': l['x']}; q['opts'].append(cur); mode = 'opts'
        elif mm:
            cur = {'parts': [mm.group(1)], 'x': l['x']}
            (q['follow']['opts'] if q['follow'] else q['mopts']).append(cur); mode = 'opts'
        elif re.match(r'^If yes, (please )?select', s, re.I) or re.match(r'^If yes, select all', s, re.I):
            q['follow'] = {'text': s, 'opts': []}; cur = None
        elif mode == 'text':
            q['textParts'].append(s)
        elif cur is not None and l['x'] > cur['x'] + 6 and not PROMPT.match(s):
            cur['parts'].append(s)
        else:
            q['tail'].append(s); cur = None
    q['text'] = clean(join(q['textParts']))
    for o in q['opts'] + q['mopts'] + (q['follow']['opts'] if q['follow'] else []): o['t'] = clean(join(o['parts']))
    q['fn'] = sorted(set(allfn), key=int)
    return q
items = [build(b) for b in blocks]
json.dump(items, open(os.path.join(ROOT, 'tracss_items.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
for q in items:
    print('##', q['n'], '|', q['text'][:140], '| fn', q['fn'])
    for o in q['opts']: print('   ', ('[' + o['lab'] + ']') if 'lab' in o else 'O', o['t'][:150])
    for o in q['mopts']: print('    o', o['t'][:150])
    if q['follow']:
        print('   FOLLOW:', q['follow']['text'][:100])
        for o in q['follow']['opts']: print('      o', o['t'][:140])
    for t in q['tail']: print('   TAIL:', t[:150])
