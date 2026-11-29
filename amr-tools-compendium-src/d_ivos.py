# UKHSA antimicrobial intravenous-to-oral switch (IVOS) decision aids, adults (Version 1, January 2023) and
# paediatrics (Version 1, June 2024). Transcribed verbatim from the official one-page PDFs; the If YES / If NO
# arrows of each step are carried as a rule so the app can follow the aid from top to bottom.

def yn(n, text, **kw):
    d = {"n": n, "text": text, "mode": "yn"}; d.update(kw); return d

SRC = {"url": "https://www.gov.uk/government/publications/antimicrobial-intravenous-to-oral-switch-criteria-for-early-switch", "label": "GOV.UK publication page"}
SPECIAL_Q = "Does your patient have an infection that may require special consideration?"
SPECIAL_LEAD = "Infections for special consideration include, but are not limited to, those listed below:"
SPECIAL_NOTE2 = "To note: on specialist advice, an IVOS within 48 hours may still be indicated for some patients with these infections."
WHY = "IVOS is an important antimicrobial stewardship intervention. Research evidence confirms several IVOS benefits, including decreased risk of bloodstream and catheter-related infections, reduced equipment costs, carbon footprint and hospital length-of-stay, increased patient mobility and comfort, and released nursing time to care for patients."
PROMPT = "Nursing/pharmacy teams to prompt prescriber or infection specialist to consider IV to oral switch."
APPNOTE = {"app": "The app follows the aid's If YES / If NO arrows from the top. It shows where the aid points; it does not choose an oral antimicrobial, dose or duration, and it does not replace clinical judgement or local guidance."}

ADULT = {
 "id": "ukhsa-ivos-adult-2023", "short": "IVOS decision aid (Adults)",
 "title": "Antimicrobial Intravenous-to-Oral Switch (IVOS) Decision Aid", "subtitle": "Based on the National Antimicrobial IVOS Criteria",
 "publisher": "UK Health Security Agency", "year": "2023", "ref": "Version 1. January 2023",
 "kind": "flow", "domain": "Antimicrobial prescribing", "audiences": ["doctor", "nurse", "pharm", "ams"],
 "respondent": "Nursing and pharmacy teams (to prompt a switch) and the prescriber or infection specialist (to assess it), for each adult patient on intravenous antimicrobials.",
 "fields": "ivos", "comments": False,
 "licence": {"name": "Open Government Licence v3.0", "status": "open", "notice": "© Crown copyright 2023. Contains public sector information licensed under the Open Government Licence v3.0."},
 "source": SRC,
 "intro": ["Co-produced through a UK-wide multidisciplinary consensus process involving 279 participants.",
           "Why use this IVOS decision aid? " + WHY,
           "When to use this IVOS decision aid? The audit standard recommended for the implementation of this decision aid is that all patients on intravenous (IV) therapy should be reviewed promptly from first dose of IV antimicrobial with formal review completed within 48 hours and daily thereafter, unless clearly documented exemptions.",
           APPNOTE],
 "sections": [
  {"title": SPECIAL_Q, "short": "Special consideration", "notes": ["Infections that may require special consideration include: deep-seated infections, infections requiring high tissue concentration, infections requiring prolonged intravenous antimicrobial therapy or critical infections with high risk of mortality.", SPECIAL_NOTE2],
   "lead": SPECIAL_LEAD, "allNo": True,
   "rule": {"stop": "yes", "out": "check for clearly documented plan or seek specialist advice", "pass": "continue"},
   "items": [yn("•", x) for x in ["bloodstream infection", "empyema", "endocarditis", "meningitis", "osteomyelitis", "severe or necrotising soft tissue infections", "septic arthritis", "undrained abscess"]]},
  {"title": "1a. Enteral route", "rule": {"stop": "no", "out": "reassess in 24 hours", "pass": "continue"}, "items": [
    yn("1.1.", "Is the patient’s gastrointestinal tract functioning with no evidence of malabsorption?"),
    yn("1.2.", "Is the patient’s swallow or enteral tube administration safe?")]},
  {"title": "1b. Enteral route continued", "rule": {"stop": "yes", "out": "reassess in 24 hours", "pass": "continue"}, "items": [
    yn("1.3.", "Are there any significant concerns over patient adherence to oral treatment?"),
    yn("1.4.", "Has the patient vomited within the last 24 hours?")]},
  {"title": "2. Clinical signs and symptoms", "rule": {"stop": "no", "out": "reassess in 24 hours", "pass": "continue"}, "items": [
    yn("2.1.", "Are the patient’s clinical signs and symptoms of infection improving?")]},
  {"title": "3. Infection markers", "rule": {"stop": "no", "out": "reassess in 24 hours", "pass": "prompt or assess for switch"},
   "caveat": {"items": [2, 3], "text": "* To note: These infection markers could also indicate inflammation or be affected by for example, steroid treatment, ‘Prompt for switch’ or ‘Assess for switch’ may still occur if they are the only markers not met."},
   "items": [
    yn("3.1.", "Has the patient’s temperature been between 36-38°C for the past 24 hours?", val="Temp"),
    yn("3.2.", "Is the patient’s Early Warning Score (EWS) decreasing?", val="EWS"),
    yn("3.3.", "Is the patient’s White Cell Count (WCC) trending towards the normal range?*", val="WCC"),
    yn("3.4.", "Is the patient’s C-Reactive Protein (CRP) decreasing?*", val="CRP")]},
 ],
 "scoring": {"type": "flow", "end": "prompt or assess for switch",
   "blocks": [["PROMPT FOR SWITCH:", PROMPT],
              ["ASSESS FOR SWITCH:", "Prescriber or infection specialist to consider IV to oral switch. Identify whether a suitable oral switch option is available, considering for example oral bioavailability, any clinically significant drug interactions, patient allergies or contra-indications."]]},
}

PAED = {
 "id": "ukhsa-ivos-paeds-2024", "short": "IVOS decision aid (Paediatrics)",
 "title": "Antimicrobial Intravenous-to-Oral Switch (IVOS) Decision Aid for paediatrics", "subtitle": "Based on the National Antimicrobial IVOS Criteria",
 "publisher": "UK Health Security Agency", "year": "2024", "ref": "Version 1. June 2024",
 "kind": "flow", "domain": "Antimicrobial prescribing", "audiences": ["doctor", "nurse", "pharm", "ams"],
 "respondent": "Nursing and pharmacy teams (to prompt a switch) and the paediatric team or infection specialist (to assess it), for each child on intravenous antimicrobials.",
 "fields": "ivos", "comments": False,
 "licence": {"name": "Open Government Licence v3.0", "status": "open", "notice": "© Crown copyright 2024. Contains public sector information licensed under the Open Government Licence v3.0."},
 "source": SRC,
 "intro": ["Why use this IVOS decision aid? " + WHY + " Most oral antibiotics have good bioavailability in children.* Success of IVOS in children with serious infections relies on adequate dose and choice of oral antibiotic.",
           "*Oral bioavailability: amoxicillin 70%, azithromycin 60-90%, cefalexin 95%, ciprofloxacin 70-80%, clarithromycin 50-55%, clindamycin >90%, co-amoxiclav 70%, flucloxacillin 80%, fluconazole >90%, linezolid 100%, metronidazole 90-95%, rifampicin 90-95%",
           "When to use this IVOS decision aid? The audit standard recommended for the implementation of this decision aid is that all children on intravenous (IV) therapy should be reviewed promptly from first dose of IV antimicrobial with formal review completed within 48 hours and daily thereafter, unless clearly documented exemptions. This IVOS decision aid is not for use in children for whom an appropriate dose of oral antibiotics should be initially started, or for whom suspicion of a bacterial infection is low (for these children, antibiotics should be stopped at 48 hours once microbiology +/- virology results are available, or earlier at discretion of senior decision makers).",
           APPNOTE],
 "sections": [
  {"title": SPECIAL_Q, "short": "Special consideration", "notes": ["Infections that may require special consideration include: deep-seated infections, infections, infections requiring immediate or persistently high blood or tissue concentration not achievable via oral antimicrobials, confirmed bacterial infections in severely immunocompromised children or in young infants (28 days of age and under), or in children being managed on a paediatric intensive care unit or with critical infections with high risk of mortality (for example, sepsis requiring inotropes or ventilation).", SPECIAL_NOTE2],
   "lead": SPECIAL_LEAD, "allNo": True,
   "rule": {"stop": "yes", "out": "check for clearly documented plan or seek specialist advice, with the aim to switch if appropriate", "pass": "continue to 1."},
   "items": [yn("•", x) for x in ["bloodstream infection", "pleural empyema", "endocarditis", "meningitis", "exacerbation of cystic fibrosis or bronchiectasis", "osteomyelitis", "severe or necrotising soft tissue infections", "septic arthritis", "undrained abscess", "central venous catheter-associated infection"]]},
  {"title": "1. Enteral route", "rule": {"stop": "no", "out": "continue IV and reassess in 24 hours", "pass": "continue to 2."}, "items": [
    yn("1.1.", "Is the patient’s gastrointestinal tract functioning with no evidence of malabsorption?"),
    yn("1.2.", "Is the patient’s swallow or enteral tube administration safe?"),
    yn("1.3.", "Has the patient been free from vomiting for the past 24 hours?"),
    yn("1.4.", "Is there a tolerable oral antibiotic available (taste / frequency of dosing)? Rather than offering large volumes of suspensions, has pill swallowing training been offered?"),
    yn("1.5.", "Is the patient expected to adequately adhere to oral treatment?")]},
  {"title": "2. Clinical signs and symptoms", "rule": {"stop": "no", "out": "continue IV and reassess in 24 hours", "pass": "continue to 3."}, "items": [
    yn("2.1.", "Are the patient’s clinical signs and symptoms of infection improving?"),
    yn("2.2.", "Is the patient’s Early Warning Score (EWS) decreasing?"),
    yn("2.3.", "Has the patient’s temperature been between 36-38°C for the past 24 hours?")]},
  {"title": "3. Infection markers (if available)", "rule": {"stop": "no", "out": "continue IV and reassess in 24 hours", "pass": "prompt or assess for switch"},
   "caveat": {"items": [0, 1], "text": "** To note: These infection markers could also indicate inflammation or be affected by for example, steroid treatment, ‘Prompt for switch’ or ‘Assess for switch’ may still be considered if the CRP/WCC are not falling or have not been repeated in a child that is improving clinically."},
   "items": [
    yn("3.1.", "Is the patient’s White Cell Count (WCC) trending towards the normal range?**", mode="ynna", naLabel="Not available"),
    yn("3.2.", "Is the patient’s C-Reactive Protein (CRP) decreasing?**", mode="ynna", naLabel="Not available")]},
 ],
 "scoring": {"type": "flow", "end": "prompt or assess for switch",
   "naNote": "One or both infection markers were marked “Not available”. This step of the aid applies only if they are available.",
   "blocks": [["PROMPT FOR SWITCH & DOCUMENT RATIONALE:", PROMPT],
              ["ASSESS FOR SWITCH & DOCUMENT RATIONALE:", "Paediatric team or infection specialist to consider IV to oral switch. Identify whether a suitable oral switch option is available, considering for example microbiology results, oral bioavailability, any clinically significant drug interactions, patient allergies or contra-indications."]]},
}
# show each step's caveat under its items, as printed
for t in (ADULT, PAED):
    for s in t["sections"]:
        if s.get("caveat"): s["notes"] = s.get("notes", []) + [s["caveat"]["text"]]
IVOS_TOOLS = [ADULT, PAED]
