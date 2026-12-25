"""Entry numbers and names of each reporting guideline, read from the original tables.

Run from apps-src:  python3 -I tools/refgen/guidelines_ref.py <folder>

<folder> holds the full texts from PubMed Central, one file for each article (PMC8005924.txt and so
on), with the cells of tables between tabs; they are not kept here. Writes tests/ref/guidelines.json,
against which tests/engine/reporting.test.mjs compares the checklists of the app."""
import json, re, sys
G = sys.argv[1].rstrip('/') + '/'
T=lambda p: open(G+p+'.txt').read().split('\n')
def table(lines, start, stop, no=1, name=0, two=None):
    """Rows of a tab-separated table between two lines; a blank name repeats the one above."""
    out=[]; last=''
    on=False
    for l in lines:
        if re.search(start,l): on=True
        if on and stop and re.search(stop,l): break
        if not on: continue
        c=[x.strip() for x in l.split('\t')]
        if len(c)<=no: continue
        if c[name]: 
            if re.fullmatch(r'\d{1,2}[a-g]?|D\d',c[no]): last=c[name]
        if re.fullmatch(r'\d{1,2}[a-g]?|D\d',c[no]): out.append([c[no], last])
    return out
ref={}
# STROBE: headings of the explanation and elaboration (PMC2020496)
s=[]; name={}
for l in T('PMC2020496'):
    m=re.match(r'^(?:[A-Z ]+ )?(\d{1,2})\. ([A-Z][^:]+): ',l)
    if m: name[m[1]]=m[2]
    for m in [re.match(r'^(?:TITLE AND ABSTRACT |(?:\d{1,2}\. [^:]+: ))?(\d{1,2}) \(([a-e])\)\.',l)]:
        if m: s.append(m[1]+m[2])
    m=re.match(r'^(?:[A-Z ]+ )?(\d{1,2})\. [A-Z][^:]+: (?!\d{1,2} \()',l)
    if m: s.append(m[1])
seen=[]; [seen.append(x) for x in s if x not in seen]
ref['strobe']={'source':'PMC2020496','entries':[[x,name.get(re.match(r'\d+',x)[0],'Title and abstract')] for x in seen]}
rec=re.findall(r'RECORD (\d+\.\d)', '\n'.join(T('PMC4595218')))
r=[]; [r.append(x) for x in rec if x not in r]
ref['record']={'source':'PMC4595218','entries':[[x,''] for x in sorted(r,key=lambda v:[int(q) for q in v.split('.')])]}
ref['spirit']={'source':'PMC12128891','entries':table(T('PMC12128891'),r'^Table 1 SPIRIT 2025 checklist',r'^Fig 1 ')}
ref['prisma']={'source':'PMC8005924','entries':table(T('PMC8005924'),r'^Table 1 PRISMA 2020|^Section and [Tt]opic\tItem',r'^Table 2 ')}
ref['prisma-abstract']={'source':'PMC8005924','entries':table(T('PMC8005924'),r'^Table 2 PRISMA 2020 for Abstracts',r'^\* This abstract')}
ref['prisma-p']={'source':'PMC4320440','entries':table(T('PMC4320440'),r'^Identification\t1a',r'^Confidence in cumulative evidence\t18')}
ref['prisma-s']={'source':'PMC7839230','entries':table(T('PMC7839230'),r'^Database name\t1\t',r'^(Discussion|PRISMA-S is)')}
ref['stard']={'source':'PMC4623764','entries':[[m,''] for m in dict.fromkeys(re.findall(r'^\t?(?:[^\t]*\t)?(\d{1,2}[ab]?)\t', '\n'.join(l for l in T('PMC4623764')[36:82]), re.M))]}
ref['stardEE']={'source':'PMC5128957','entries':[[m,''] for m in re.findall(r'^Item (\d{1,2}[ab]?)\. ', '\n'.join(T('PMC5128957')), re.M)]}
ref['tripod']={'source':'PMC11019967','entries':[],'use':{}}
for l in T('PMC11019967'):
    c=[x.strip() for x in l.split('\t')]
    if len(c)>3 and re.fullmatch(r'\d{1,2}[a-g]?',c[1]) and c[2] in ('D','E','D;E'):
        if c[0]: last=c[0]
        ref['tripod']['entries'].append([c[1],last]); ref['tripod']['use'][c[1]]=c[2]
ref['care']={'source':'PMC3822203','entries':table(T('PMC3822203'),r'^Table 1 The CARE',r'^Discussion$')}
ref['cheers']={'source':'PMC8749494','entries':table(T('PMC8749494'),r'^Title\t1\t',None)}
ref['squire']={'source':'PMC5256233','entries':[[m[0],m[1]] for m in re.findall(r'^(\d{1,2})\. ([^\t]+)\t','\n'.join(T('PMC5256233')),re.M)]}
# Read page by page, because there is no open full text: CDC's TREND checklist (stacks.cdc.gov/view/cdc/149677), the GRRAS form
# (PMC11651756 table 1; item 15 from the form published with articles in Acta Orthopaedica), the official PRISMA-ScR and PRISMA-DTA forms.
ref['trend']={'source':'https://stacks.cdc.gov/view/cdc/149677','entries':[[str(i+1),n] for i,n in enumerate(['Title and Abstract','Background','Participants','Interventions','Objectives','Outcomes','Sample Size','Assignment Method','Blinding (masking)','Unit of Analysis','Statistical Methods','Participant flow','Recruitment','Baseline Data','Baseline equivalence','Numbers analyzed','Outcomes and estimation','Ancillary analyses','Adverse events','Interpretation','Generalizability','Overall Evidence'])]}
ref['grras']={'source':'PMC11651756 and the published form','entries':[[str(i),''] for i in range(1,16)]}
ref['prisma-scr']={'source':'10.7326/M18-0850, official form','entries':[[str(i+1),n] for i,n in enumerate(['Title','Structured summary','Rationale','Objectives','Protocol and registration','Eligibility criteria','Information sources','Search','Selection of sources of evidence','Data charting process','Data items','Critical appraisal of individual sources of evidence','Synthesis of results','Selection of sources of evidence','Characteristics of sources of evidence','Critical appraisal within sources of evidence','Results of individual sources of evidence','Synthesis of results','Summary of evidence','Limitations','Conclusions','Funding'])]}
ref['prisma-dta']={'source':'prisma-statement.org, official form','entries':[[a,b] for a,b in [('1','Title'),('2','Abstract'),('3','Rationale'),('D1','Clinical role of index test'),('4','Objectives'),('5','Protocol and registration'),('6','Eligibility criteria'),('7','Information sources'),('8','Search'),('9','Study selection'),('10','Data collection process'),('11','Definitions for data extraction'),('12','Risk of bias and applicability'),('13','Diagnostic accuracy measures'),('14','Synthesis of results'),('D2','Meta-analysis'),('16','Additional analyses'),('17','Study selection'),('18','Study characteristics'),('19','Risk of bias and applicability'),('20','Results of individual studies'),('21','Synthesis of results'),('23','Additional analysis'),('24','Summary of evidence'),('25','Limitations'),('26','Conclusions'),('27','Funding')]]}
for k,v in ref.items(): print(k, len(v['entries']), ' '.join(x[0] for x in v['entries'])[:230])
with open('tests/ref/guidelines.json', 'w', encoding='utf-8') as f:
    f.write('{\n' + ',\n'.join(f'{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in ref.items()) + '\n}\n')
