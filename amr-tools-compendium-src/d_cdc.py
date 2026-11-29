# CDC Core Elements of Hospital Antibiotic Stewardship Programs: Assessment Tool (CS273578-A).
# US federal government work. Item text transcribed verbatim from the standalone assessment tool PDF
# (identical in content to the version printed in the Core Elements document).
P = "Priority example"
def Y(n, text, tag=None, mode="yn", heading=None, note=None):
    d = {"n": n, "text": text, "mode": mode}
    if tag: d["tag"] = tag
    if heading: d["heading"] = heading
    if note: d["note"] = note
    return d
OTHER = "Other example(s):"
SUB = "Established at facility"

CDC_HOSP = {
 "id": "cdc-hospital-ce-2019", "short": "CDC hospital core elements",
 "title": "Core Elements of Hospital Antibiotic Stewardship Programs: Assessment Tool",
 "publisher": "US Centers for Disease Control and Prevention", "year": "2019",
 "ref": "Companion to The Core Elements of Hospital Antibiotic Stewardship Programs (CS273578-A)",
 "kind": "core", "domain": "Antimicrobial stewardship", "audiences": ["ams", "admin", "pharm", "doctor"],
 "respondent": "The hospital's antibiotic stewardship team, periodically (for example, annually).",
 "intro": [
  "The antibiotic stewardship program assessment tool is a companion to Core Elements of Hospital Antibiotic Stewardship Programs. This tool provides examples of ways to implement the Core Elements. The Core Elements are intended to be an adaptable framework that hospitals can use to guide efforts to optimize antibiotic prescribing. Thus, not all of the examples listed in the Core Elements (and below) may be necessary and/or feasible in all hospitals.",
  "The assessment tool can be used on a periodic basis (e.g., annually) to document current program infrastructure and activities and to help identify items that could improve the effectiveness of the stewardship program. Consider listing specific details, such as points of contacts or facility-specific guidelines with the date, in the “comments” column as reference for the antibiotic stewardship team.",
  {"app": "For each item, answer whether it is established at your facility. Use the comment box for details, and for describing any 'Other example(s)'."},
 ],
 "comments": True,
 "licence": {"name": "US Government work (public domain)", "status": "open",
             "notice": "Developed by the US Centers for Disease Control and Prevention. Reproduced as published; this does not imply endorsement of this app by CDC or the US Government."},
 "source": {"url": "https://www.cdc.gov/antibiotic-use/hcp/core-elements/hospital.html", "label": "CDC hospital core elements page"},
 "sections": [
  {"title": "Hospital Leadership Commitment", "sub": SUB, "items": [
   Y("1", "Does facility leadership provide stewardship program leader(s) dedicated time to manage the program and conduct daily stewardship interventions?", P),
   Y("2", "Does facility leadership provide stewardship program leader(s) with resources (e.g, IT support, training) to effectively operate the program?", P),
   Y("3", "Does your antibiotic stewardship program have a senior executive that serves as a point of contact or “champion” to help ensure the program has resources and support to accomplish its mission?", P),
   Y("4", "Do stewardship program leader(s) have regularly scheduled meetings with facility leadership and/or the hospital board to report and discuss stewardship activities, resources and outcomes?", P),
   Y("5", "Does your facility leadership ensure that staff from key support departments and groups have sufficient time to contribute to stewardship activities? (refer to Core Elements for key support staff)"),
   Y("6", "Does facility leadership ensure that antibiotic stewardship activities are integrated into other quality improvement and patient safety efforts, such as sepsis management and diagnostic stewardship?"),
   Y("7", "Does facility leadership support enrollment and reporting into the National Healthcare Safety Network (NHSN) Antimicrobial Use and Resistance (AUR) Module, including any necessary IT support?"),
   Y("8", OTHER),
  ]},
  {"title": "Accountability", "sub": SUB, "items": [
   Y("1", "Does your facility have a leader or co-leaders responsible for program management and outcomes of stewardship activities?"),
   Y("1a", "If a non-physician is the leader of the program, does the facility have a designated physician who can serve as a point of contact and support for the non-physician leader?", mode="ynna"),
   Y("2", OTHER),
  ]},
  {"title": "Pharmacy Expertise", "sub": SUB, "items": [
   Y("1", "Does your facility have a pharmacist(s) responsible for leading implementation efforts to improve antibiotic use?"),
   Y("2", "Does your pharmacist(s) leading implementation efforts have specific training and/or experience in antibiotic stewardship?"),
   Y("3", OTHER),
  ]},
  {"title": "Action: Implement Interventions to Improve Antibiotic Use", "sub": SUB, "items": [
   Y("1", "Does your facility perform prospective audit and feedback for specific antibiotic agents?", P),
   Y("2", "Does your facility perform preauthorization for specific antibiotic agents?", P),
   Y("3", "Does your facility have facility-specific treatment recommendations, based on national guidelines and local pathogen susceptibilities, to assist with antibiotic selection for common clinical conditions?", P),
   Y("4a", "Community-acquired pneumonia", heading="4. Does your facility have specific interventions (e.g., ensuring correct discharge duration of therapy) to ensure optimal use of antibiotics for treating the most common infections in most hospitals?"),
   Y("4b", "Urinary tract infections"),
   Y("4c", "Skin and soft tissue infections"),
   Y("5a", "Sepsis", heading="5. Does your facility have specific interventions in place to ensure optimal use of antibiotics in the following situations?"),
   Y("5b", "Staphylococcus aureus infection"),
   Y("5c", "Stopping unnecessary antibiotic(s) in new cases of Clostridioides difficile infection (CDI)"),
   Y("5d", "Culture-proven invasive (e.g., blood stream) infections"),
   Y("5e", "Review of planned outpatient parenteral antibiotic therapy (OPAT)"),
   Y("6", "Does your facility have a policy that requires prescribers to document in the medical record or during order entry a dose, duration and indication for all antibiotic prescriptions?"),
   Y("7", "Does your facility have a formal procedure for all prescribers to conduct daily reviews of antibiotic selection until a definitive diagnosis and treatment duration are established (i.e. time out)?"),
   Y("8", OTHER), Y("9", OTHER), Y("10", OTHER), Y("11", OTHER),
  ]},
  {"title": "Tracking Antibiotic Use and Outcomes", "sub": SUB, "items": [
   Y("1", "Does your antibiotic stewardship program track antibiotic use by submitting to the National Healthcare Safety Network (NHSN) Antimicrobial Use (AU) Option?", P),
   Y("2", "Does your antibiotic stewardship program monitor prospective audit and feedback interventions by tracking the types of interventions and acceptance of recommendations?", P),
   Y("3", "Does your antibiotic stewardship program monitor preauthorization interventions by tracking which agents are being requested for which conditions?", P),
   Y("4", "Does your stewardship program monitor adherence to facility-specific treatment recommendations?", P),
   Y("5", "Does your stewardship program monitor adherence to a documentation policy (dose, duration and indication)?"),
   Y("6", "Does your antibiotic stewardship program monitor the performance of antibiotic timeouts to see how often these are being done and if opportunities to improve use are being acted on during timeouts?"),
   Y("7", "Does your antibiotic stewardship program routinely perform medication use evaluations to assess courses of therapy for select antibiotics and/or infections to identify opportunities to improve use?"),
   Y("8", "Does your antibiotic stewardship program assess how often patients are discharged on the correct antibiotics for the recommended duration?"),
   Y("9", "Does your antibiotic stewardship program track antibiotic resistance by submitting to the NHSN Antimicrobial Resistance (AR) Option?"),
   Y("10", "Does your antibiotic stewardship program track CDI in context of antibiotic use?"),
   Y("11", "Does your facility produce an antibiogram (cumulative antibiotic susceptibility report)?"),
   Y("12", OTHER),
  ]},
  {"title": "Reporting Antibiotic Use and Outcomes", "sub": SUB, "items": [
   Y("1", "Does your antibiotic stewardship program share facility and/or individual prescriber-specific reports on antibiotic use with prescribers?"),
   Y("2", "Does your antibiotic stewardship program report adherence to treatment recommendations to prescribers (e.g., results from medication use evaluations, etc)?"),
   Y("3", "Has your facility distributed a current antibiogram to prescribers?"),
   Y("4", OTHER),
  ]},
  {"title": "Education", "sub": SUB, "items": [
   Y("1", "Does your stewardship program provide education to prescribers and other relevant staff on optimal prescribing, adverse reactions from antibiotics, and antibiotic resistance?"),
   Y("2", "Does your stewardship program provide education to prescribers as part of the prospective audit and feedback process (sometimes called “handshake stewardship”)?"),
   Y("3", OTHER),
  ]},
 ],
 "scoring": {"type": "tally", "gapsTitle": "Not established at facility",
             "note": "The assessment tool has no score. It documents what is established and helps identify items that could improve the program; the list below shows the items you answered 'No'."},
}
TOOLS = [CDC_HOSP]
