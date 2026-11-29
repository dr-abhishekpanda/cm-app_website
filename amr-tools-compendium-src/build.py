# Builds the AMR Tools Compendium as one HTML file.
# Usage: python3 build.py [output.html]   (default: ../amr-tools-compendium/index.html)
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import d_ipcaf, d_hhsaf, d_others, d_catalogue, d_finder, d_cdc, d_nhsrc, d_ipcmr, d_washfit, d_ivos, d_pulcini, d_cdc_out, d_gaset, d_tracss
ipcaf = dict(d_ipcaf.TOOL)
hh = dict(d_hhsaf.TOOL)
O = {t['id']: t for t in d_others.TOOLS}
O['who-ncdc-hh-observation']['sections'] = []
N = {t['id']: t for t in d_nhsrc.TOOLS}
order = [O['who-ams-facility-2019'], d_cdc.CDC_HOSP, d_gaset.GASET, d_pulcini.PULCINI, d_cdc_out.CDC_OUT, O['who-ams-national-2019'], d_tracss.TRACSS, O['ahrq-four-moments-2019'], O['ukhsa-sstf-2023'], d_ivos.ADULT, d_ivos.PAED, ipcaf, hh,
         O['who-ncdc-hh-observation'], O['who-ipc-mr-phc-2023'], d_ipcmr.SEC, d_ipcmr.TER, d_washfit.WASHFIT, O['who-ssc-2009'], O['ncdc-bundle-vap-2020'], O['ncdc-bundle-clabsi-2020'], O['ncdc-bundle-cauti-2020'],
         N['kayakalp-dh-2024'], N['kayakalp-phc-beds-2024'], N['kayakalp-phc-2024'], N['kayakalp-aam-2024'],
         N['nqas-f-dh'], N['nqas-f-chc'], N['nqas-f-chc-nonfru'], N['nqas-f-phc'], N['nqas-f-uphc'], N['nqas-f-aam']]

# Reference for each source, as a reader would cite it
NCDC_REF = 'National Centre for Disease Control. National Guidelines for Infection Prevention and Control in Healthcare Facilities. New Delhi: Ministry of Health and Family Welfare, Government of India; 2020.'
AMS_REF = 'Antimicrobial stewardship programmes in health-care facilities in low- and middle-income countries. A practical toolkit. Geneva: World Health Organization; 2019. Licence: CC BY-NC-SA 3.0 IGO.'
CITE = {
 'who-ams-facility-2019': AMS_REF,
 'who-ams-national-2019': AMS_REF,
 'ahrq-four-moments-2019': 'Agency for Healthcare Research and Quality. The Four Moments of Antibiotic Decision Making. AHRQ Pub. No. 17(20)-0028-EF. Rockville (MD): AHRQ; November 2019.',
 'ukhsa-sstf-2023': "UK Health Security Agency. 'Start smart then focus' secondary care prescriber's checklist. In: Antimicrobial stewardship: start smart then focus. GOV.UK; updated 12 September 2023.",
 'who-ipcaf-2018': 'Infection prevention and control assessment framework at the facility level. Geneva: World Health Organization; 2018 (WHO/HIS/SDS/2018.9). Licence: CC BY-NC-SA 3.0 IGO.',
 'who-hhsaf-2010': 'World Health Organization. Hand Hygiene Self-Assessment Framework 2010. WHO First Global Patient Safety Challenge: Clean Care is Safer Care. Geneva: WHO; 2010.',
 'who-ncdc-hh-observation': 'World Health Organization. Hand hygiene observation form (2009), as reproduced in: ' + NCDC_REF + ' Annex 3.',
 'who-ipc-mr-phc-2023': 'Assessment tool on infection prevention and control minimum requirements for primary health care facilities. Geneva: World Health Organization; 2023 (WHO/UHL/IHS/IPC/2023.2). Licence: CC BY-NC-SA 3.0 IGO.',
 'who-ssc-2009': 'World Health Organization. Surgical Safety Checklist (revised 1/2009). In: Implementation manual WHO surgical safety checklist 2009: safe surgery saves lives. Geneva: WHO; 2009.',
 'ncdc-bundle-vap-2020': NCDC_REF + ' Chapter 6.',
 'ncdc-bundle-clabsi-2020': NCDC_REF + ' Chapter 6.',
 'ncdc-bundle-cauti-2020': NCDC_REF + ' Chapter 6.',
 'who-ipc-mr-sec-2023': 'Assessment tool on infection prevention and control minimum requirements for secondary health care facilities. Geneva: World Health Organization; 2023 (WHO/UHL/IHS/IPC/2023.4). Licence: CC BY-NC-SA 3.0 IGO.',
 'who-ipc-mr-ter-2023': 'Assessment tool on infection prevention and control minimum requirements for tertiary health care facilities. Geneva: World Health Organization; 2023 (WHO/UHL/IHS/IPC/2023.5). Licence: CC BY-NC-SA 3.0 IGO.',
 'washfit-2022': 'Water and Sanitation for Health Facility Improvement Tool (WASH FIT): a practical guide for improving quality of care through water, sanitation and hygiene in health care facilities, second edition. Geneva: World Health Organization; 2022. Licence: CC BY-NC-SA 3.0 IGO.',
 'ukhsa-ivos-adult-2023': 'UK Health Security Agency. Antimicrobial intravenous-to-oral switch (IVOS) decision aid for adults, Version 1, January 2023. In: Antimicrobial intravenous-to-oral switch: criteria for prompt switch. GOV.UK; first published 1 November 2022, last updated 25 October 2024.',
 'ukhsa-ivos-paeds-2024': 'UK Health Security Agency. Antimicrobial intravenous-to-oral switch (IVOS) decision aid for paediatrics, Version 1, June 2024. In: Antimicrobial intravenous-to-oral switch: criteria for prompt switch. GOV.UK; first published 1 November 2022, last updated 25 October 2024.',
 'pulcini-2019': 'Pulcini C, Binda F, Lamkang AS, Trett A, Charani E, Goff DA, et al. Developing core elements and checklist items for global hospital antimicrobial stewardship programmes: a consensus approach. Clin Microbiol Infect. 2019;25(1):20–25. https://doi.org/10.1016/j.cmi.2018.03.033',
 'cdc-gaset-2024': 'Centers for Disease Control and Prevention. Global Antibiotic Stewardship Evaluation Tool (G-ASET) for Inpatient Healthcare Facilities (CS350617-A) and Scoring Rubric (CS350617-B). Atlanta, GA: CDC; 2024.',
 'cdc-outpatient-2026': 'CDC. The Core Elements of Outpatient Antibiotic Stewardship Programs. Atlanta, GA: US Department of Health and Human Services, CDC; 2025. Available at https://www.cdc.gov/antibiotic-use/hcp/core-elements/outpatient-antibiotic-stewardship.html (Appendix B: Outpatient Antibiotic Stewardship Assessment Tool, CS364174-F, July 1, 2026).',
 'tracss-2026': 'Food and Agriculture Organization of the United Nations, United Nations Environment Programme, World Health Organization, World Organization for Animal Health. Tracking AMR Country Self-assessment Survey – TrACSS (10.0) 2026. Questionnaire, 16 March 2026.',
 'cdc-hospital-ce-2019': 'CDC. Core Elements of Hospital Antibiotic Stewardship Programs: Antibiotic Stewardship Program Assessment Tool (CS273578-A). Atlanta, GA: US Department of Health and Human Services, CDC; 2019. Available at https://www.cdc.gov/antibiotic-use/hcp/core-elements/hospital.html.',
}
KKV = {'kayakalp-dh-2024': 'DH, SDH and CHC', 'kayakalp-phc-beds-2024': 'PHC (with beds)', 'kayakalp-phc-2024': 'PHC, APHC and UPHC (without beds)', 'kayakalp-aam-2024': 'Ayushman Arogya Mandir (Sub Health Centre)'}
for t in d_nhsrc.TOOLS:
    if t['id'] in KKV: CITE[t['id']] = 'Ministry of Health and Family Welfare / National Health Systems Resource Centre. Kayakalp Assessment Checklist, ' + KKV[t['id']] + ', 2024 (' + t['ref'].replace(' (Kayakalp 2024)', '') + '). New Delhi: MoHFW.'
    else: CITE[t['id']] = 'National Health Systems Resource Centre. ' + t['ref'] + '. National Quality Assurance Standards. New Delhi: Ministry of Health and Family Welfare, Government of India. Area of Concern F (Infection Control).'
MR_LINKS = [{'label': 'WHO minimum requirements for IPC (2019)', 'url': 'https://iris.who.int/handle/10665/330080'},
            {'label': 'WHO interim practical manual: improving IPC at the health facility level', 'url': 'https://iris.who.int/handle/10665/279788'}]
IVOS_ADULT = 'https://www.gov.uk/government/publications/antimicrobial-intravenous-to-oral-switch-criteria-for-early-switch/national-antimicrobial-intravenous-to-oral-switch-ivos-criteria-for-early-switch'
IVOS_PAED = 'https://www.gov.uk/government/publications/antimicrobial-intravenous-to-oral-switch-criteria-for-early-switch/national-criteria-for-prompt-intravenous-to-oral-switch-ivos-of-antimicrobials-in-children-and-young-people-including-newborns'
LINKS = {'who-ncdc-hh-observation': [{'label': 'WHO Hand hygiene technical reference manual', 'url': 'https://www.who.int/publications/i/item/9789241598606'}],
         'who-ipc-mr-sec-2023': MR_LINKS, 'who-ipc-mr-ter-2023': MR_LINKS,
         'cdc-gaset-2024': [{'label': 'G-ASET Scoring Rubric (PDF)', 'url': 'https://www.cdc.gov/international-infection-control/media/pdfs/Global-Stewardship-Tool-Scoring-Guide-508.pdf'}],
         'tracss-2026': [{'label': 'Questions: tracss@who.int', 'url': 'mailto:tracss@who.int'}],
         'washfit-2022': [{'label': 'WASH FIT assessment form (Excel), with explanatory notes', 'url': 'https://washinhcf.org/resource/wash-fit-assessment-form-excel/'}],
         'ukhsa-ivos-adult-2023': [{'label': 'National IVOS criteria for prompt switch (adults)', 'url': IVOS_ADULT}],
         'ukhsa-ivos-paeds-2024': [{'label': 'National IVOS criteria for children and young people (including newborns)', 'url': IVOS_PAED},
                                   {'label': 'BSAC Paediatric Pathways and UK-PAS Antimicrobial Paediatric Summary', 'url': 'https://bsac.org.uk/paediatrics/'},
                                   {'label': 'Guide to swallowing tablets (KidzMed)', 'url': 'https://www.e-lfh.org.uk/programmes/kidzmed/'}]}
LICURL = {'CC BY-NC-SA 3.0 IGO': 'https://creativecommons.org/licenses/by-nc-sa/3.0/igo/',
          'Open Government Licence v3.0': 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/'}
for t in order:
    t['cite'] = CITE[t['id']]
    t['links'] = LINKS.get(t['id'], [])
    if t['licence']['name'] in LICURL: t['licence']['url'] = LICURL[t['licence']['name']]

# Validate finder references
tids = {t['id'] for t in order}; cids = {c['id'] for c in d_catalogue.CAT}
assert len(cids) == len(d_catalogue.CAT), 'duplicate catalogue id'
roles = {r for g in d_finder.ROLE_GROUPS for r in g[1]}
for n in d_finder.NEEDS:
    for w in n['who']: assert w.split(':')[0] in roles, (n['id'], w)
    for r in n['recs']:
        kind, i = r['r'].split(':', 1)
        assert (i in tids) if kind == 'tool' else (i in cids), (n['id'], r['r'])
        assert r['tier'] in ('start', 'also', 'read'), r
for role in roles:
    ctxs = d_finder.ROLE_SETTINGS.get(role) or [d_finder.IMPLIED[role]]
    for ctx in ctxs:
        avail = [n['id'] for n in d_finder.NEEDS if role in n['who'] or (role + ':' + ctx) in n['who']]
        assert avail, ('no need for', role, ctx)

J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
# Content switch: tools whose licence status is 'pending' ship as metadata-only stubs until INCLUDE_PENDING is True.
INCLUDE_PENDING = False
KEEP = ['id', 'short', 'title', 'publisher', 'year', 'ref', 'kind', 'domain', 'audiences', 'licence', 'source', 'cite', 'links']
def stub(t): return dict({k: t[k] for k in KEEP if k in t}, stub=True, sections=[])
head = open(os.path.join(HERE, 'app_head.html'), encoding='utf-8').read()
js = open(os.path.join(HERE, 'app.js'), encoding='utf-8').read()
def page(tools):
    return head + '<script>window.__TOOLS__=' + J(tools) + ';window.__CAT__=' + J(d_catalogue.CAT) + ';window.__FINDER__=' + J(d_finder.FINDER) + ';</script>\n<script>\n' + js + '\n</script>\n</body>\n</html>\n'
SITE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(HERE), 'amr-tools-compendium', 'index.html')
OUT = os.path.join(HERE, 'out')  # tools.json for inspection; not committed
os.makedirs(os.path.dirname(os.path.abspath(SITE)), exist_ok=True); os.makedirs(OUT, exist_ok=True)
public = order if INCLUDE_PENDING else [t if t['licence']['status'] != 'pending' else stub(t) for t in order]
assert all(t['licence']['status'] in ('open', 'permitted', 'pending') for t in order)
html = page(public)
open(SITE, 'w', encoding='utf-8').write(html)
json.dump(order, open(os.path.join(OUT, 'tools.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('tools', len(order), 'stubs', sum(1 for t in public if t.get('stub')), 'catalogue', len(d_catalogue.CAT), 'needs', len(d_finder.NEEDS), 'bytes', len(html.encode('utf-8')))
