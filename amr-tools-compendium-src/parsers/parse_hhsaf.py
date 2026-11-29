import sys, re, json
txt = open(sys.argv[1], encoding='utf-8').read()
pages = txt.split('\f')
num_re = re.compile(r'^(\d+(?:\.\d+)?)$')
qstart = re.compile(r'^(\d+\.\d+[a-z]?(?:\.[ivx]+)?)\s')
blocks=[]; cur=None; comp=None
for pi,page in enumerate(pages):
    lines=page.split('\n'); a_col=s_col=t_col=None
    for line in lines:
        m=re.search(r'Component (\d): (.+)', line)
        if m and 'Question' not in line: comp=line.strip(); continue
        if 'Question' in line and 'Answer' in line and 'Score' in line:
            a_col=line.index('Answer'); s_col=line.index('Score'); t_col=line.index('WHO improvement') if 'WHO improvement' in line else None
            continue
        if a_col is None: continue
        if t_col: line=line[:t_col-1]
        if not line.strip(): continue
        q=line[:a_col-1].strip(); rest=line[a_col-1:] if len(line)>a_col-1 else ''
        toks=rest.rstrip().split(); score=None
        if toks and num_re.match(toks[-1]):
            score=float(toks[-1]); ans=rest.rstrip()[:rest.rstrip().rfind(toks[-1])].strip()
        else: ans=rest.strip()
        if qstart.match(q):
            cur={'comp':comp,'page':pi+1,'q':[q],'rows':[]}; blocks.append(cur)
        elif q and cur: cur['q'].append(q)
        if cur and (ans or score is not None): cur['rows'].append((ans,score))
for b in blocks:
    print(f"[{(b['comp'] or '-')[:14]} p{b['page']}] Q: {' '.join(b['q'])}")
    for a,s in b['rows']: print(f"    - {a:<90} {'' if s is None else s}")
