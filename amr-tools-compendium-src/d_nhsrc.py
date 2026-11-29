# Kayakalp (2024) and NQAS Area of Concern F tools, built from the official NHSRC/MoHFW workbooks.
# Item text, assessment methods, means of verification and score structure come from the workbooks
# (parsed by parse_kayakalp.py and parse_nqas.py, which check every total against the workbook formulas).
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
NHSRC_LIC = {"name": "© Ministry of Health and Family Welfare, Government of India", "status": "permitted",
             "notice": "Reproduced with permission of the National Health Systems Resource Centre (NHSRC), Ministry of Health and Family Welfare, Government of India."}
KK_URL = {"url": "https://qps.nhsrcindia.org/kayakalp-swachh-swasth-sarvatra/quality-TFK", "label": "NHSRC Kayakalp tools page"}
NQ_URL = {"url": "https://qps.nhsrcindia.org/national-quality-assurance-standards/nqas-tools", "label": "NHSRC NQAS tools page"}
METHODS = "Assessment methods: OB observation, SI staff interview, PI patient interview, RR record review."

KK_META = {
 "kayakalp-dh-2024": ("Kayakalp (DH, SDH, CHC)", "Kayakalp Assessment Checklist: DH, SDH and CHC", "District hospitals, sub-divisional hospitals and community health centres"),
 "kayakalp-phc-beds-2024": ("Kayakalp (PHC with beds)", "Kayakalp Assessment Checklist: PHC (with beds)", "Primary health centres with beds"),
 "kayakalp-phc-2024": ("Kayakalp (PHC, UPHC without beds)", "Kayakalp Assessment Checklist: PHC, APHC and UPHC (without beds)", "Primary health centres, additional PHCs and urban PHCs without beds"),
 "kayakalp-aam-2024": ("Kayakalp (AAM-SHC)", "Kayakalp Assessment Checklist: Ayushman Arogya Mandir (Sub Health Centre)", "Ayushman Arogya Mandir sub health centres"),
}
KK_AUD = {"kayakalp-dh-2024": ["ipc", "admin", "nurse"], "kayakalp-phc-beds-2024": ["phc", "admin", "nurse"], "kayakalp-phc-2024": ["phc", "admin", "nurse"], "kayakalp-aam-2024": ["phc", "chw", "nurse"]}

NQ_META = {
 "nqas-f-dh": ("NQAS Area F (District Hospital)", "National Quality Assurance Standards, Area of Concern F (Infection Control): District Hospital checklists", "2020 standards", "DH-NQAS checklist, version DH/NQAS-2020/00 (toolkit of 28 June 2023)", ["ipc", "admin", "nurse"]),
 "nqas-f-chc": ("NQAS Area F (CHC, FRU)", "National Quality Assurance Standards, Area of Concern F (Infection Control): Integrated CHC checklists (FRU)", "Integrated checklist", "NQAS Integrated CHC Checklist (with LaQshya and MusQan checklists)", ["ipc", "admin", "nurse"]),
 "nqas-f-chc-nonfru": ("NQAS Area F (CHC, non-FRU)", "National Quality Assurance Standards, Area of Concern F (Infection Control): Integrated CHC checklists (non-FRU)", "Integrated checklist", "NQAS Integrated CHC Checklist (non-FRU)", ["ipc", "admin", "nurse"]),
 "nqas-f-phc": ("NQAS Area F (PHC)", "National Quality Assurance Standards, Area of Concern F (Infection Control): PHC checklists", "2020", "PHC-NQAS checklist (toolkit of 19 March 2020)", ["phc", "admin", "nurse"]),
 "nqas-f-uphc": ("NQAS Area F (UPHC)", "National Quality Assurance Standards, Area of Concern F (Infection Control): UPHC checklists", "UPHC standards", "UPHC-NQAS checklist", ["phc", "admin", "nurse"]),
 "nqas-f-aam": ("NQAS Area F (AAM-SHC)", "National Quality Assurance Standards, Area of Concern F (Infection Control): Ayushman Arogya Mandir (Sub Health Centre)", "2024", "AAM (SHC) physical onsite checklist (3 April 2024); Area F is the same in the Type A checklist", ["phc", "chw", "nurse"]),
}
NQ_FIELDS = "nqas"

def kayakalp_tools():
    out = []
    for k in json.load(open(os.path.join(HERE, 'kayakalp.json'), encoding='utf-8')):
        short, title, scope = KK_META[k['id']]
        ver = re.sub(r'^(Ver(sion)?\s*[:-]?\s*)', '', k['version'].strip(), flags=re.I)
        secs = [{"title": s['title'], "sub": "Maximum " + str(s['max']) + " marks", "max": s['max'], "code": s['code'],
                 "items": [dict(q, opts="KK") for q in s['items']]} for s in k['sections']]
        sc = dict(k['scoring'])
        out.append({
         "id": k['id'], "short": short, "title": title, "publisher": "Ministry of Health and Family Welfare / NHSRC", "year": "2024",
         "ref": "Version " + ver + " (Kayakalp 2024)", "kind": "scored", "domain": "Cleanliness, hygiene and infection control",
         "audiences": KK_AUD[k['id']], "fields": "kayakalp", "comments": True,
         "respondent": "Facility assessment teams (internal, peer or external Kayakalp assessment) in " + scope.lower() + ".",
         "intro": [
          {"app": "This is the Kayakalp checklist for " + scope.lower() + ", with its thematic areas, criteria, checkpoints, assessment methods and means of verification as published."},
          {"app": "Score each checkpoint 2 (full compliance), 1 (partial compliance) or 0 (non-compliance), as in the checklist's Compliance column. Totals and percentages follow the checklist's own score-card formulas."},
          {"app": METHODS},
         ],
         "licence": dict(NHSRC_LIC), "source": dict(KK_URL),
         "sections": secs, "scoring": dict(sc, type="kayakalp"),
        })
    return out

def nqas_tools():
    raw = json.load(open(os.path.join(HERE, 'nqas_raw.json'), encoding='utf-8'))
    out = []
    for fid, depts in raw.items():
        short, title, year, ref, aud = NQ_META[fid]
        secs = []
        for d in depts:
            items = []
            for s in d['stds']:
                code = re.sub(r'\.$', '', s['code'].strip())
                first_std = True; last_me = None
                for it in s['items']:
                    me = it['me'] or ['', '']
                    mecode = re.sub(r'\.$', '', re.sub(r'^ME\s*', '', me[0]).strip())
                    q = {"n": mecode or code.replace('Standard ', ''), "text": it['text'], "mode": "one", "opts": "NQ", "std": code}
                    if first_std: q["heading"] = code + ": " + s['title']; first_std = False
                    if me[0] and me[0] != last_me: q["me"] = (me[0].strip().rstrip('.') + " " + me[1]).strip(); last_me = me[0]
                    if it['method']: q["method"] = it['method']
                    if it['mov']: q["mov"] = it['mov']
                    items.append(q)
            secs.append({"title": d['sheet'].replace('_', ' '), "items": items})
        out.append({
         "id": fid, "short": short, "title": title, "publisher": "National Health Systems Resource Centre (MoHFW, Government of India)", "year": year,
         "ref": ref, "kind": "scored", "domain": "Infection prevention and control (quality standards)", "audiences": aud, "fields": NQ_FIELDS,
         "comments": True, "pick": len(secs) > 1,
         "respondent": "Internal or external NQAS assessors, department by department.",
         "intro": [
          {"app": "This tool brings together Area of Concern F (Infection Control) from each departmental checklist of the " + ref.split(';')[0] + ". Other areas of concern are not included."},
          {"app": "Score each checkpoint 2 (full compliance), 1 (partial compliance) or 0 (non-compliance), or mark it not applicable. As in the checklist formulas, each applicable checkpoint carries 2 marks, and scores are marks obtained over maximum marks, by standard, by department and for all departments assessed."},
          {"app": METHODS},
         ],
         "licence": dict(NHSRC_LIC), "source": dict(NQ_URL),
         "sections": secs, "scoring": {"type": "nqas"},
        })
    return out

TOOLS = kayakalp_tools() + nqas_tools()
