import sys, re, json
# Generic parser for WHO 3-column "Question | Answer | Score" layout text (pdftotext -layout)
path = sys.argv[1]
txt = open(path, encoding='utf-8').read()
pages = txt.split('\f')
num_re = re.compile(r'^(\d+(?:\.\d+)?)$')
blocks = []   # list of dicts: {section, qlines:[], rows:[(answer_text, score_or_None, blank_before)]}
section = None
cur = None
for pi, page in enumerate(pages):
    lines = page.split('\n')
    a_col = s_col = None
    # infer columns for pages without a header row
    starts=[]; ends=[]
    for line in lines:
        t=line.rstrip()
        if re.match(r'^\s{10,}\S', t) and re.search(r'\s(\d+(?:\.\d+)?)$', t):
            starts.append(len(t)-len(t.lstrip())); ends.append(len(t))
    if starts and not any(re.search(r'\bQuestion\b', l) and 'Answer' in l for l in lines):
        a_col = min(starts)+1; s_col = max(ends)-3
    for li, line in enumerate(lines):
        m = re.search(r'Core component (\d+)', line)
        if m and 'Question' not in line:
            section = line.strip()
            continue
        if re.search(r'\bQuestion\b', line) and 'Answer' in line and 'Score' in line:
            a_col = line.index('Answer'); s_col = line.index('Score')
            continue
        if a_col is None:
            continue
        if 'INFECTION PREVENTION AND CONTROL ASSESSMENT FRAMEWORK' in line:
            continue
        if not line.strip():
            if cur is not None:
                cur['rows'].append(('', None, True))
            continue
        q = line[:a_col-1].strip() if len(line) >= a_col-1 else line.strip()
        rest = line[a_col-1:] if len(line) > a_col-1 else ''
        # trailing score
        score = None
        toks = rest.rstrip().split()
        if toks and num_re.match(toks[-1]) and (len(rest.rstrip()) >= s_col - (a_col-1) - 8):
            score = float(toks[-1])
            ans = rest.rstrip()[: rest.rstrip().rfind(toks[-1])].strip()
        else:
            ans = rest.strip()
        if re.match(r'^\d+\.\s', q):
            cur = {'section': section, 'page': pi+1, 'qlines': [q], 'rows': []}
            blocks.append(cur)
        elif q and cur is not None:
            cur['qlines'].append(q)
        if cur is not None and (ans or score is not None):
            cur['rows'].append((ans, score, False))
out = []
for b in blocks:
    out.append({'section': b['section'], 'page': b['page'], 'q': ' '.join(b['qlines']), 'rows': b['rows']})
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
for b in out:
    print(f"[{b['section'][:16] if b['section'] else '-'} p{b['page']}] Q: {b['q']}")
    for a, s, blank in b['rows']:
        if blank: continue
        print(f"      - {a!s:<95} {'' if s is None else s}")
