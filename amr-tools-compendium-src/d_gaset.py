# CDC Global Antibiotic Stewardship Evaluation Tool (G-ASET) for Inpatient Healthcare Facilities (CS350617-A, 11/6/2024)
# with its Scoring Rubric (CS350617-B, 11/1/2024). Items, options, notes and scoring rules transcribed verbatim.

YPN = [{"t": "Yes", "p": 5}, {"t": "Partially implemented", "p": 2.5}, {"t": "No", "p": 0}]
YPN_RUB = ["5 points = Yes", "2.5 points = Partially implemented", "0 points = No"]
OTHER = "Other, please specify:"
IDPHYS = "Infectious diseases trained physician(s) or clinician(s) with experience practicing infectious diseases"
IDPHARM = "Infectious diseases trained pharmacist(s) or pharmacist(s) with experience practicing infectious diseases"
ALL_RUB = ["5 points = All of the below selected:",
           "• infectious diseases trained physician or clinician with experience practicing infectious diseases",
           "• infectious diseases trained pharmacist(s) or other clinical pharmacist(s) or other staff pharmacist(s) (if pharmacists are present at HCF)",
           "• clinical microbiologist (if microbiologist is present at HCF)"]

def yp(n, text, note=None):
    d = {"n": n, "text": text, "mode": "one", "opts": "GA"}
    if note: d["notes"] = [note]
    return d

def ms(n, text, opts, rub, rubric, note=None):
    o = [{"t": x} for x in opts]
    for x in o:
        if x["t"].startswith("Not applicable"): x["x"] = True
    d = {"n": n, "text": text, "mode": "multi", "opts": o, "rub": rub, "rubric": rubric}
    if note: d["notes"] = [note]
    return d

def cnt(full, part): return {"k": "count", "full": full, "part": part}
def cnt_rub(full, part_txt, what="selected"):
    return ["5 points = ≥" + str(full) + " " + what, "2.5 points = " + part_txt + " " + what, "0 points = none or not applicable"]

def idx(opts, *names): return [opts.index(n) for n in names]

Q4 = ["Infection prevention and control (IPC) physician(s)", "IPC nurse(s)", "Non-IPC nurse(s)", IDPHYS, "Intensive care unit physician(s)", "Surgeon(s)",
      "General medicine physician(s)", "Other physician(s)", IDPHARM, "Other clinical pharmacist(s)", "Other staff pharmacist(s)",
      "Senior healthcare facility leader(s)", "Clinical microbiologist(s)", "Information technology specialist(s)", "Not applicable", OTHER]
Q9 = ["Infection prevention and control", "Infectious diseases", "Patient safety", "Quality", "Pharmacy", "Microbiology", "Drug and therapeutics committee",
      "HIV/tuberculosis (TB) team", "Surgery or operating theater", "Not applicable", OTHER]
Q11 = [IDPHYS, IDPHARM, "Other clinical pharmacist(s)", "Other staff pharmacist(s)", "Member(s) of antibiotic stewardship team", "Clinical microbiologist(s)", "Not applicable", OTHER]
Q14 = [IDPHYS, IDPHARM, "Other clinical pharmacist(s)", "Other staff pharmacist(s)", "Clinical microbiologist(s)", "Not applicable", OTHER]
Q18 = ["Electronic medical record", "List of antibiotics purchased", "List of antibiotics dispensed", "Antibiotic administration records",
       "Syndromic antibiogram (e.g., antibiogram with urine cultures)",
       "Cumulative antibiogram (defined as report that shows the susceptibility of commonly isolated organisms to antibiotics in a defined period of time)", "Not applicable"]
DATA5 = ["Antibiotic consumption", "Antibiotic use", "Antibiotic resistance (e.g., aggregate susceptibility reports for specific pathogens)", "Antibiotic cost",
         "Administrative data (e.g., patient days, discharges)", "Not applicable", OTHER]
Q31 = ["Urinary tract infection", "Community-acquired pneumonia", "Hospital-acquired pneumonia", "Ventilator-associated pneumonia", "Sepsis", "Skin and soft tissue infection",
       "Surgical site infection", "Central line-associated bloodstream infection", "Surgical prophylaxis", "Intra-abdominal infection", "Febrile neutropenia",
       "Management of multidrug-resistant organisms", "Bacterial meningitis", "Infective endocarditis", "Not applicable (no treatment guidelines exist at my healthcare facility)", OTHER]
Q32 = ["First-line antibiotic agent", "Dose", "Duration", "Alternative antibiotic agents (e.g., penicillin allergy, pregnant women, oral antibiotics)",
       "Antibiotic agents categorized by WHO AWaRe classification", "Not applicable", OTHER]
NOREPORT = "Not applicable (my healthcare facility does not produce an antibiotic stewardship activity report)"
Q37 = ["Current antibiotic stewardship resources and activity", "Performance against process and outcome indicators for antibiotic use", "Antibiotic appropriateness",
       "Antibiotic resistance (e.g., aggregate susceptibility reports for specific pathogens)", "Key areas of improvement", "Areas for further improvement or priority",
       "Areas in which guidance or support from executive and governance units is needed", NOREPORT, OTHER]
Q38 = ["Healthcare facility management", "Other healthcare facility team members", "National authorities (e.g., ministry of health)", NOREPORT, OTHER]
Q43 = ["Collect urine and/or respiratory cultures based on appropriate criteria", "Initiate discussions about converting from intravenous to oral formulation",
       "Initiate antibiotic “time outs”", "Antibiotic allergy assessment", "Not applicable", OTHER]
Q54 = ["Days of therapy", "Defined daily doses", "Not applicable", OTHER]
Q58 = ["Antibiotic use or consumption", "Antibiotic appropriateness (agent, dose, duration)", "Time to appropriate antibiotic therapy", "Cost-savings", "In-hospital mortality",
       "Length of stay", "Clostridioides difficile infection rates", "Rehospitalization", "Antibiotic-related adverse events",
       "Antibiotic-related near misses (e.g., an error that could have led to an adverse event but did not result in clinical harm)",
       "Antibiotic costs (e.g., purchase price and expenditure)", "Not applicable", OTHER]

def all_rule(opts, phys, pharms, micro):
    return {"k": "all", "groups": [idx(opts, *phys), idx(opts, *pharms), idx(opts, *micro)], "cond": [None, "pharm", "micro"]}

# Q6: antibiotic stewardship team (6A-6E); only 6A is scored
ROLES = ["Not applicable (My healthcare facility does not have an antibiotic stewardship team)", IDPHYS, "Other physician(s)", IDPHARM, "Other clinical pharmacist(s)",
         "Other staff pharmacist(s)", "Infection prevention and control (IPC) physician(s)", "IPC Nurse(s)", "Non-IPC Nurse(s)", "Clinical microbiologist(s)",
         "Information technology specialist(s)", "Administrative support", "Other(s)"]
SPEC = {"Other physician(s)": "If yes, specify specialty(ies):", "Other clinical pharmacist(s)": "If yes, specify specialty(ies):", "Other(s)": "If yes, please specify:"}
Q6 = {"n": "6", "text": "Antibiotic Stewardship Team", "mode": "team", "lead": "Answer questions 6A-6E below",
      "notes": ["The antibiotic stewardship team is an individual or team of healthcare workers who work to routinely implement antibiotic stewardship activities."],
      "roles": [{"t": r, "spec": SPEC.get(r, "")} for r in ROLES],
      "cols": {"a": "6A. Who are the members of the antibiotic stewardship team at your healthcare facility (select all that apply)?",
               "b": "6B. For each role listed below, how many people are part of the team?",
               "c": "6C. Are any within this role an antibiotic stewardship team leader?",
               "d": "6D. What percent time for antibiotic stewardship activities is specified in this role’s job description or contract (if more than one person within this role, average the percent time)?",
               "e": "6E. Are the persons within this role financially compensated for the time spent specifically on antibiotic stewardship activities?"},
      "dOpts": ["1-25%", "26-50%", "51-75%", "76-100%", "No dedicated time for antibiotic stewardship activities"],
      "eOpts": ["Yes, all staff within this role", "Yes, some staff within this role", "No, none within this role"],
      "rub": {"k": "all", "groups": [[1], [3, 4, 5], [9]], "cond": [None, "pharm", "micro"], "partAny": True},
      "rubric": ["Score only Question 6A:"] + ALL_RUB + ["2.5 points = anything selected that does not meet criteria for 5 points", "0 points = Not applicable"]}

ACTS = [
 "A. Antibiotic automatic stops (e.g., 24 hours for surgical prophylaxis): antibiotics are stopped automatically after a predefined time period according to indication regardless of physician order",
 "B. Antibiotic “time outs” (e.g., at 48 hours a clinician is prompted to review any empiric IV antibiotic therapy): defined, regular prompts to the clinician to re-evaluate antibiotic choices",
 "C. Antibiotic reminders: alerts at the time of prescribing that are tied to a particular antibiotic",
 "D. Intravenous to oral antibiotic formulation conversion",
 "E. Prospective audit and feedback of specified antibiotics: review of courses of therapy for these antibiotics to be evaluated for appropriateness (e.g., concordance with treatment guidelines), followed by regular feedback on use of the agent to the prescribing clinician",
 "F. Prior authorization of specified antibiotics: requires clinicians to obtain timely approval from experts (e.g., trained physicians or pharmacists) before these antibiotics get dispensed",
 "G. Restricted use of antibiotics based on formulary approval for prespecified conditions or populations: clinicians are unable to prescribe certain antibiotics to certain types of patients",
 "H. Peer comparisons on antibiotic prescribing: reports including individual-level antibiotic prescribing for all clinicians within a predefined group are developed and shared",
 "I. In-person antibiotic stewardship clinical rounds: rounds held on a regular basis to review and discuss antibiotic choices and ensure accordance with best practice guidelines",
 "J. Assessment and clarification of documented antibiotic allergies",
 "K. Review of outpatient parenteral antibiotic therapy prior to discharge",
 "L. Alerts to prescribers about potentially duplicative antibiotic coverage (e.g., double anti-anaerobic coverage)",
 "M. Alerts to prescribers about drug-drug interactions",
 "N. Dose optimization based on pharmacokinetic and pharmacodynamic parameters for treatment of organisms with reduced antibiotic susceptibility",
 "O. Management of antibiotic shortages/stockouts",
 "P. Pharmacist-assisted or clinical pharmacologist-assisted dosing of antibiotics in patients with renal or liver dysfunction",
 "Q. Therapeutic drug monitoring of antibiotics with narrow therapeutic index (e.g., vancomycin, aminoglycosides)",
 "R. Awareness campaigns on responsible use of antibiotics"]
Q35 = {"n": "35", "text": "Antibiotic Stewardship Activities", "mode": "acts", "lead": "Answer questions 35A-35B below",
       "acts": ACTS, "colA": "35A. Is this activity routinely conducted at your healthcare facility?", "colB": "35B. If yes, is the activity performed facility-wide?",
       "rub": {"k": "acts", "full": 9, "part": 1}, "rubric": ["Only score Question 35A:", "5 points = ≥9 “yes” selected", "2.5 points = 1-8 “yes” selected", "0 points = none"]}

PHYS = [IDPHYS]; PHARMS = [IDPHARM, "Other clinical pharmacist(s)", "Other staff pharmacist(s)"]; MICRO = ["Clinical microbiologist(s)"]
SECTIONS = [
 {"title": "Domain 1: Leadership Commitment and Accountability", "max": 60, "items": [
  yp("1", "Is antibiotic stewardship identified as a priority by the healthcare facility management/leadership?"),
  yp("2", "Are antibiotic stewardship activities included in healthcare facility annual plans with key performance indicators?"),
  yp("3", "Does your healthcare facility have an antibiotic stewardship committee that reviews policies, procedures, treatment guidelines, and operational considerations related to antibiotic stewardship?",
     "The antibiotic stewardship committee is either a stand-alone committee or is integrated into an existing committee with multi-disciplinary members that provides support and oversight of the activities performed by the antibiotic stewardship team in a healthcare facility."),
  ms("4", "Who are the members of the antibiotic stewardship committee at your healthcare facility (select all that apply)?", Q4, cnt(8, 1),
     ["5 points = ≥8 healthcare professionals selected", "2.5 points = 1-7 healthcare professionals selected", "0 points = none or not applicable"],
     "If other physician(s) or clinical pharmacist(s) were selected, indicate specialty:"),
  yp("5", "Does the antibiotic stewardship committee meet on a regular basis (minimum quarterly)?"),
  Q6,
  yp("7", "Does the antibiotic stewardship team meet on a regular basis?"),
  yp("8", "Does the antibiotic stewardship committee or team have authority to make decisions about policies or procedures related to antibiotic use at your healthcare facility?",
     "Examples include formulary decisions, diagnostic test and drug ordering menus, restrictions"),
  ms("9", "Which hospital department(s) or healthcare teams does your antibiotic stewardship committee or team collaborate with (select all that apply)?", Q9, cnt(2, 1), cnt_rub(2, "1")),
  yp("10", "Does the healthcare facility participate in any external networks (e.g., multicenter studies, research or quality improvement collaboratives, data sharing consortiums) related to antibiotic stewardship?"),
  ms("11", "Who is involved in antibiotic formulary/procurement decisions at your healthcare facility (select all that apply)?", Q11, all_rule(Q11, PHYS, PHARMS, MICRO),
     ALL_RUB + ["2.5 points = some selected but does not meet criteria for 5 points", "0 points = none or not applicable"]),
  yp("12", "Is the evidence related to the safety, efficacy, and cost of new antibiotics evaluated before adding to the formulary at your healthcare facility?")]},
 {"title": "Domain 2: Resources", "max": 65, "items": [
  yp("13", "Has the healthcare facility allocated human and financial resources to conduct antibiotic stewardship activities?"),
  ms("14", "Which of the following are physically present at your healthcare facility (select all that apply)?", Q14, dict(all_rule(Q14, PHYS, PHARMS, MICRO), cond=[None, None, None]),
     [ALL_RUB[0], ALL_RUB[1], ALL_RUB[2].replace(" or other clinical pharmacist(s) or other staff", " or other clinical pharmacist(s) OR other staff"), ALL_RUB[3],
      "2.5 points = anything selected that does not meet criteria for 5 points", "0 points = none or not applicable"]),
  yp("15", "Does the antibiotic stewardship team have an office or physical space to perform antibiotic stewardship activities?"),
  yp("16", "Does the antibiotic stewardship team have the basic equipment (e.g., telephone, computer) to perform antibiotic stewardship activities?"),
  yp("17", "Does your healthcare facility have information and decision support systems (tools embedded in the electronic health record to guide clinical decision making) in place to support antibiotic stewardship activities (e.g., review and optimization of antibiotic prescriptions, pre-authorization)?"),
  ms("18", "Which of the following can the antibiotic stewardship team access (select all that apply)?", Q18, cnt(2, 1), cnt_rub(2, "1")),
  ms("19", "Which data are available electronically at your healthcare facility (select all that apply)?", DATA5, cnt(2, 1), cnt_rub(2, "1")),
  yp("20", "Does the antibiotic stewardship team have access to updated evidence in the form of peer-reviewed scientific literature (e.g., published research)?"),
  yp("21", "Does the healthcare facility have access to laboratory and imaging services (on-site or off-site) that can be used to support antibiotic stewardship interventions?"),
  yp("22", "Is the clinical microbiology laboratory used by your healthcare facility (on-site or off-site) open 24 hours per day to receive, process, and report microbiologic specimens?"),
  yp("23", "Is the clinical microbiology laboratory used by your healthcare facility (on-site or off-site) accredited?"),
  yp("24", "Does the clinical microbiology laboratory used by your healthcare facility (on-site or off-site) have a quality control system?"),
  yp("25", "Does the clinical microbiology laboratory used by your healthcare facility (on-site or off-site) have an electronic laboratory information system?",
     "Laboratory information system can be defined as software which receives, processes, and stores information generated by the laboratory workflow.")]},
 {"title": "Domain 3: Education and Training", "max": 25, "items": [
  yp("26", "Does the healthcare facility provide training on antibiotic stewardship (e.g., optimizing antibiotic use) in the staff induction training (e.g., new-hire training)?"),
  yp("27", "Does the healthcare facility offer continuous in-service training or continuous professional development on antibiotic stewardship and IPC to staff?",
     "If the healthcare facility offers continuous in-service training or professional development on both antibiotic stewardship and IPC, then select “yes.” If only on one topic (either antibiotic stewardship or IPC), select “partially implemented.”"),
  yp("28", "Does your healthcare facility provide training on antibiotic stewardship to students or trainees rotating at your healthcare facility?"),
  yp("29", "Does the healthcare facility provide training for the antibiotic stewardship team on antibiotic stewardship/IPC?",
     "If the healthcare facility provides training for the antibiotic stewardship team on both antibiotic stewardship and IPC, then select “yes.” If only on one topic (either antibiotic stewardship or IPC), select “partially implemented.”"),
  yp("30", "Does your healthcare facility provide patients and/or families with education about antibiotics?")]},
 {"title": "Domain 4: Antibiotic Stewardship Actions", "max": 105, "items": [
  ms("31", "Which of the following treatment guidelines exist at your healthcare facility (select all that apply)?", Q31, cnt(4, 1), cnt_rub(4, "1-3")),
  ms("32", "Which of the following is/are included in treatment guidelines at your healthcare facility (select all that apply)?", Q32,
     {"k": "all", "groups": [[0], [1], [2], [3]], "cond": [None, None, None, None]},
     ["5 points = first-line antibiotic agent, dose, duration, alternative antibiotic agents selected", "2.5 points = anything selected that does not meet criteria for 5 points", "0 points = none or not applicable"]),
  yp("33", "Are the guidelines reviewed and updated periodically based on availability of new evidence, with changes communicated to prescribers?"),
  yp("34", "Does the antibiotic stewardship team use the healthcare facility antibiogram to modify treatment guidelines?"),
  Q35,
  yp("36", "Are there standardized operating procedures for specific antibiotic stewardship activities (e.g., audit and feedback, guideline development, testing protocols) at your healthcare facility?"),
  ms("37", "Does the activity report produced by the antibiotic stewardship committee or team include the following (select all that apply)?", Q37, cnt(2, 1), cnt_rub(2, "1")),
  ms("38", "Who is the antibiotic stewardship activity report disseminated to (select all that apply)?", Q38, cnt(2, 1), cnt_rub(2, "1")),
  yp("39", "Does the healthcare facility have a formulary/ list of approved antibiotics for use based on the national formulary?"),
  yp("40", "Does the healthcare facility formulary specify lists of restricted antibiotics that require approval by a designated team or person (pre-authorization)?"),
  yp("41", "Does the approval of restricted antibiotics take place throughout the workday?"),
  yp("42", "Does the healthcare facility communicate modifications to the antibiotic formulary to prescribers?"),
  ms("43", "Do nurses at your healthcare facility do any of the following antibiotic stewardship activities (select all that apply)?", Q43, cnt(2, 1), cnt_rub(2, "1")),
  yp("44", "Does your healthcare facility have a policy that requires prescribers to document antibiotic dose, duration, and indication in the medical record?"),
  yp("45", "Does the clinical microbiology laboratory used by your healthcare facility (on-site or off-site) utilize rapid diagnostic testing to facilitate early antibiotic adjustments?"),
  yp("46", "Does the clinical microbiology laboratory used by your healthcare facility (on-site or off-site) have technology to identify the most relevant resistance mechanisms (e.g., extended spectrum beta-lactamases, carbapenemases)?"),
  yp("47", "Does the clinical microbiology laboratory used by your healthcare facility (on-site or off-site) provide culture and susceptibility results to prescribers in a timely manner (e.g., within 72 hours)?"),
  yp("48", "Does the clinical microbiology laboratory used by your healthcare facility (on-site or off-site) utilize selective or cascading antibiotic susceptibility testing reporting (e.g., not reporting an antibiotic that would not be appropriate for the source, not reporting a broad-spectrum antibiotic when a narrower spectrum is available)?"),
  yp("49", "Does the clinical microbiology laboratory used by your healthcare facility (on-site or off-site) put comments in culture results to improve antibiotic prescribing?"),
  yp("50", "Does the antibiotic stewardship team communicate the emergence of new antibiotic resistance (mechanisms or patterns based on antibiotic susceptibility testing) to prescribers?"),
  yp("51", "Has the antibiotic stewardship team conducted an analysis of the barriers, challenges, and opportunities for antibiotic stewardship implementation at your healthcare facility?")]},
 {"title": "Domain 5: Antibiotic Use Tracking, Monitoring, and Reporting", "max": 75, "items": [
  yp("52", "Are regular prescription audits, point prevalence surveys to assess the appropriateness of antibiotic prescribing, undertaken at the facility by the antibiotic stewardship committee or relevant team?"),
  yp("53", "Does the healthcare facility regularly monitor and report the quantity and types of antibiotic use (purchased, prescribed, or dispensed)?"),
  ms("54", "What metric does the antibiotic stewardship team use to measure antibiotic use or consumption at your healthcare facility (select all that apply)?", Q54,
     {"k": "count", "full": 1, "part": 99}, ["5 points = ≥1 selected", "0 points = none or not applicable"]),
  yp("55", "Does the antibiotic stewardship team develop action plans to address the problems identified related to optimization of antibiotic use (e.g., increase in the consumption of broad-spectrum antibiotics)?"),
  yp("56", "Does the antibiotic stewardship team monitor compliance with at least one specific antibiotic stewardship activity (e.g., compliance with treatment guidelines) at the healthcare facility?"),
  yp("57", "Does the antibiotic stewardship committee or team implement strategies (e.g., presentation to healthcare workers on implementation of new infectious disease treatment guidelines) to increase compliance with prioritized antibiotic stewardship activities?"),
  ms("58", "Which of the following metrics are monitored by the antibiotic stewardship team to assess the impact of antibiotic stewardship activities (select all that apply)?", Q58, cnt(2, 1), cnt_rub(2, "1")),
  ms("59", "Which data can be stratified by hospital unit/ward at your healthcare facility (select all that apply)?", DATA5, cnt(2, 1), cnt_rub(2, "1")),
  yp("60", "Does the healthcare facility regularly monitor shortages/stockouts of essential antibiotics?"),
  yp("61", "Does your healthcare facility monitor shortages/stockouts of laboratory supplies (e.g., reagents, plates)?"),
  yp("62", "Is there a mechanism to report concerns about substandard quality of antibiotics (e.g., falsified antibiotics) and diagnostics?"),
  yp("63", "Does the antibiotic stewardship committee or team regularly monitor and report antibiotic susceptibility and resistance rates for a range of key indicator bacteria?"),
  yp("64", "Does the antibiotic stewardship team communicate findings from audits/reviews of the quality/appropriateness of antibiotic use to prescribers along with specific action points?"),
  yp("65", "Does the antibiotic stewardship team report metrics used to assess the impact of antibiotic stewardship activities to healthcare facility management/leadership?"),
  yp("66", "Does the healthcare facility develop and aggregate an antibiogram and regularly update it?")]},
]
for s in SECTIONS:
    assert len(s["items"]) * 5 == s["max"], (s["title"], len(s["items"]))
    for q in s["items"]:
        if q["mode"] == "one": q["rubric"] = YPN_RUB
assert [q["n"] for s in SECTIONS for q in s["items"]] == [str(i) for i in range(1, 67)]

GASET = {
 "id": "cdc-gaset-2024", "short": "G-ASET",
 "title": "Global Antibiotic Stewardship Evaluation Tool (G-ASET) for Inpatient Healthcare Facilities",
 "publisher": "US Centers for Disease Control and Prevention", "year": "2024", "ref": "CS350617-A (11/6/2024) · Scoring Rubric CS350617-B (11/1/2024)",
 "kind": "scored", "domain": "Antimicrobial stewardship", "audiences": ["ams", "admin", "pharm", "lab", "doctor"],
 "respondent": "The antibiotic stewardship team, consulting other departments (e.g., microbiology, pharmacy) and recording one compiled response per item. If a formal team has not been established, the healthcare workers responsible for improving antibiotic use at the facility.",
 "fields": "gaset", "comments": True, "commentLabel": "Notes/Comments",
 "licence": {"name": "US Government work (public domain)", "status": "open", "notice": "A publication of the US Centers for Disease Control and Prevention, developed in collaboration with Johns Hopkins University, University of Oxford with Duke University consultants, and the University of Pennsylvania. US Government work, not subject to copyright in the United States."},
 "source": {"url": "https://www.cdc.gov/international-infection-control/media/pdfs/Global-Stewardship-Tool-508.pdf", "label": "G-ASET (PDF)"},
 "intro": [
   "The comprehensive diagnostic tool is designed to inform implementation of antibiotic stewardship activities, identify opportunities to improve antibiotic stewardship programs, and monitor progress of antibiotic stewardship actions over time.",
   "Only one assessment should be completed by the antibiotic stewardship team. To accurately complete this assessment, members of the antibiotic stewardship team may need to consult with other relevant departments (e.g., microbiology, pharmacy). Although consultation with multiple departments is likely necessary to complete this assessment, responses should be compiled and only one response per assessment item should be recorded.",
   "Healthcare facilities should conduct the G-ASET annually at minimum to monitor progress over time. However, more frequent assessments may be conducted if major gaps are identified and improvement actions are taking place.",
   "Yes = the activity/core element is in place and is fully implemented. Partially implemented = the activity/core element is in place but is only partially implemented requiring further action or strengthening. No = the activity/core element is not in place or has not been implemented.",
   "Antibiotic Stewardship Team - An individual or team of healthcare workers who routinely implement antibiotic stewardship activities. Note, an antibiotic stewardship team may not be formally established at your healthcare facility. If this is the case, assessment items using this term should refer to the healthcare workers responsible for improving antibiotic use at your healthcare facility.",
   {"app": "Points follow the Scoring Rubric, which is shown under each item. For “select all that apply” items, the app counts the options you tick; “Not applicable” clears the other options. Use Notes/Comments to specify any “Other” option. For items 6 and 11, the rubric’s conditions “(if pharmacists are present at HCF)” and “(if microbiologist is present at HCF)” are read from item 14, the tool’s record of who is physically present at the facility; item 14 itself needs all three groups for 5 points."}],
 "sections": SECTIONS,
 "scoring": {"type": "gaset", "max": 330,
   "formula": "Earned Points/Total Points Possible X 100%",
   "note": "Importantly, the scores are for internal use only. They can be used to identify major areas for improvement amongst the five domains and importantly, allow antibiotic stewardship programs and healthcare facilities to track progress over time. Generally, a higher score indicates more advanced progress within the domain and overall with regards to antibiotic stewardship implementation. Scores are not intended to be used to compare performance against other healthcare facilities."},
}
