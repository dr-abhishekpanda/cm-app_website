# WASH FIT, second edition (WHO and UNICEF, 2022): Template 2, assessment form (PDF pages 65-77).
# Indicators, categories and the Green (2) / Yellow (1) / Red (0) criteria come from washfit_raw.json,
# produced by parse_washfit.py from the official PDF. Wording is kept as printed, including its typos.
import json, os
RAW = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'washfit_raw.json'), encoding='utf-8'))
DOMAINS = [('WATER', 'Water'), ('SANITATION', 'Sanitation'), ('HEALTH CARE WASTE', 'Health care waste'), ('HAND HYGIENE', 'Hand hygiene'),
           ('ENVIRONMENTAL CLEANING', 'Environmental cleaning'), ('ENERGY & ENVIRONMENT', 'Energy & environment'), ('MANAGEMENT AND WORKFORCE', 'Management and workforce')]
HCW_NOTE = "NOTE: Health care waste practices vary considerably between facilities, depending on whether waste is treated on-site (decentralized treatment) or off-site (centralized treatment). Certain indicators are relevant either for on-site or off-site treatment. Where neither is stated, it is applicable to both."
TAGFIX = {'Ward./ Facility': 'Ward/Facility', 'Ward/ Facility': 'Ward/Facility', 'Ward/facility': 'Ward/Facility'}

def clean_tags(tags):
    out = []
    for t in tags:
        if t == 'WardFacilities where deliveries take place': out += ['Ward', 'Facilities where deliveries take place']
        else: out.append(TAGFIX.get(t, t))
    return out

rows = RAW['rows']
# drop the repeated E_13 row printed at the end of the Management and workforce pages
seen_m = False; keep = []
for r in rows:
    if r['domain'] == 'MANAGEMENT AND WORKFORCE' and r['code'] == 'E_13': continue
    keep.append(r)
rows = keep

sections = []
for key, title in DOMAINS:
    items = []; prev_sub = []
    for r in [x for x in rows if x['domain'] == key]:
        sub = r['sub'] or prev_sub; prev_sub = sub
        tags = clean_tags(r['tags'])
        if r['code'] == 'S_8' and r['ind'].startswith('N/A'):
            sewered_note = ' / '.join(tags) + ': ' + r['ind']; continue
        if r['code'] == '(S_3)':
            items[-1].setdefault('notes', []).append('(S_3) ' + r['ind'] + ': ' + r['g'] + '.'); continue
        grade = next((t for t in tags if t in ('Essential', 'Advanced')), None)
        meta = [s for s in sub] + [t for t in tags if t not in ('Essential', 'Advanced')]
        q = {'n': r['code'], 'text': r['ind'], 'mode': 'one', 'meta': ' · '.join(meta),
             'opts': [{'t': r['g'], 'p': 2, 'lv': 'g'}, {'t': r['y'], 'p': 1, 'lv': 'y'}, {'t': r['r'], 'p': 0, 'lv': 'r'}, {'t': 'Not applicable', 'p': 0, 'na': True}]}
        if grade: q['tag'] = grade
        if r['code'] == 'S_8': q['notes'] = [sewered_note]
        items.append(q)
    s = {'title': title, 'items': items}
    if key == 'HEALTH CARE WASTE': s['note'] = HCW_NOTE
    sections.append(s)

assert [len(s['items']) for s in sections] == [19, 15, 20, 5, 16, 13, 12], [len(s['items']) for s in sections]
for s in sections:
    for q in s['items']:
        assert q['text'] and all(o['t'] for o in q['opts']), q['n']

WASHFIT = {
 "id": "washfit-2022", "short": "WASH FIT",
 "title": "Water and Sanitation for Health Facility Improvement Tool (WASH FIT): assessment form",
 "publisher": "World Health Organization and UNICEF", "year": "2022", "ref": "Second edition · Template 2",
 "kind": "scored", "domain": "Water, sanitation, hygiene and waste (WASH) in health care facilities",
 "audiences": ["ipc", "admin", "phc", "prog", "env", "nurse"],
 "respondent": "The facility's WASH FIT team, which may assess the whole facility, one domain or one ward.",
 "fields": "washfit", "comments": True,
 "licence": {"name": "CC BY-NC-SA 3.0 IGO", "status": "open", "notice": "© World Health Organization 2022. Some rights reserved. This work is available under the Creative Commons Attribution-NonCommercial-ShareAlike 3.0 IGO licence (CC BY-NC-SA 3.0 IGO)."},
 "source": {"url": "https://www.who.int/publications/i/item/9789240043237", "label": "WHO publication page"},
 "intro": [
   "WASH FIT indicators are scored using a three-point scale (red/yellow/green or 0/1/2) to inspire facilities to make incremental improvements.",
   "To understand how well the facility is performing, a WASH FIT score is calculated. This may be calculated across the whole facility, or for one domain or ward. Scores allow comparison of WASH services between facilities and between different areas within a facility, and show progress over time. It is important to remember that, even if the overall score improves, the score for some important indicators may decrease during the same period.",
   {"app": "Each indicator shows its sub-category and the facility types or areas it applies to, with an Essential or Advanced badge where the form gives one. Indicators marked “Answer either …” are alternatives: score one and mark the other Not applicable. Leave out indicators that do not apply to your facility by marking them Not applicable."}],
 "sections": sections,
 "scoring": {"type": "washfit",
   "formula": "WASH FIT score = total scored across all indicators ÷ maximum possible score (total number of indicators × 2)",
   "denomNote": "The maximum counts the indicators you have scored, as in the form's “Number of indicators assessed”; indicators marked Not applicable or left blank are not counted. “Assessment completeness” shows how many indicators have a response.",
   "weightNote": "Because all indicators are weighted the same, the score is a relatively crude measure. Facilities may wish to apply their own weighting to indicators.",
   "bands": [{"max": 66.99999, "lv": "r", "label": "<67% (red) – major efforts and resources are needed for improvements across all domains"},
             {"max": 75, "lv": "y", "label": "67–75% (yellow) – additional efforts and ongoing maintenance are needed"},
             {"max": 100, "lv": "g", "label": ">75% (green) – the facility is doing well, but a small number of indicators could still be improved, and ongoing maintenance is also needed"}],
   "bandsTitle": "Suggested cut-off points (levels may be decided on a national or local basis)",
   "gapsTitle": "Indicators that do not meet the targets (score of 0 or 1)",
   "afterTitle": "Reviewing the results of the assessment",
   "after": "As a team, review the results of the assessment (step 2) and make a note of all indicators that do not meet the targets (i.e. that have a score of 0 or 1). It may help to group indicators according to domain (e.g. all water-related problems) or by area in a facility (e.g. all problems found in the outpatient department)."},
}
