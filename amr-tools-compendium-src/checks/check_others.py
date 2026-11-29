import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path[:0] = [ROOT, HERE]
TEXT = os.environ.get('AMR_TEXT', os.path.join(ROOT, 'sources', 'text'))  # pdftotext output (checks/make_text.py)
from fidelity import streams, check
import d_others as d
T=TEXT + '/'
SRC={'who-ipc-mr-phc-2023':'WHO_IPC_MR_Tool_Primary_2023','who-ams-national-2019':'WHO_AMS_Toolkit_LMIC_2019','who-ams-facility-2019':'WHO_AMS_Toolkit_LMIC_2019',
 'who-ssc-2009':'WHO_SSC_Implementation_Manual_2009','ukhsa-sstf-2023':'UKHSA_SSTF_Prescriber_Checklist_2023','ahrq-four-moments-2019':'AHRQ_Four_Moments_2019',
 'ncdc-bundle-vap-2020':'NCDC_amr19','ncdc-bundle-clabsi-2020':'NCDC_amr19','ncdc-bundle-cauti-2020':'NCDC_amr19'}
cache={}
for t in d.TOOLS:
    if t['id'] not in SRC: continue
    f=SRC[t['id']]
    if f not in cache: cache[f]=streams(T+f+'.txt',T+f+'_raw.txt')
    strs=[]
    for s in t['sections']:
        strs.append(('sec',s['title']))
        if s.get('note'): strs.append(('snote',s['note']))
        for q in s['items']:
            strs.append(('q'+q['n'],q['text']))
            if q.get('title'): strs.append(('title'+q['n'],q['title']))
            if q.get('note'): strs.append(('note'+q['n'],q['note']))
            if q.get('heading'): strs.append(('head',q['heading']))
            for x in q.get('bullets',[]): strs.append(('bul',x))
            for o in q.get('opts',[]): strs.append(('opt',o['t']))
    for x in t.get("intro",[]):
        if isinstance(x,str): strs.append(("intro",x))
    sc=t.get('scoring',{})
    for k in ('met','notMet','after'):
        if sc.get(k): strs.append((k,sc[k]))
    bad=check(strs,cache[f])
    print(t['id'],'checked',len(strs),'not found',len(bad))
    for b_ in bad: print('   ',b_[0],'|',b_[1][:170])
