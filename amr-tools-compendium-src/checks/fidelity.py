import re, sys, json, importlib.util
def norm(s):
    s = s.lower().replace('ﬁ','fi').replace('ﬂ','fl')
    return re.sub(r'[^a-z]', '', s)
def streams(layout_path, raw_path):
    raw = open(raw_path, encoding='utf-8').read()
    lay = open(layout_path, encoding='utf-8').read()
    cols = {}
    for line in lay.split('\n'):
        for m in re.finditer(r'\S(?:.*?\S)?(?=\s{3,}|\s*$)', line):
            seg = m.group(0); start = m.start()
            b = start // 25
            cols.setdefault(b, []).append(seg)
    s = [norm(raw), norm(lay)] + [norm(' '.join(v)) for v in cols.values()]
    return s
def check(strings, srcs):
    bad = []
    for label, t in strings:
        n = norm(t)
        if not n: continue
        if not any(n in s for s in srcs):
            bad.append((label, t))
    return bad
