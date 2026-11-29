# CDC. The Core Elements of Outpatient Antibiotic Stewardship Programs (2026).
# Appendix B: Outpatient Antibiotic Stewardship Assessment Tool (CS364174-F, July 1, 2026). Transcribed verbatim.

def ynm(n, element, text, prompt, opts):
    return {"n": n, "heading": element, "text": text, "mode": "ynm", "fuPrompt": prompt, "fu": opts}

CDC_OUT = {
 "id": "cdc-outpatient-2026", "short": "CDC outpatient core elements",
 "title": "Outpatient Antibiotic Stewardship Assessment Tool", "subtitle": "The Core Elements of Outpatient Antibiotic Stewardship Programs, Appendix B",
 "publisher": "US Centers for Disease Control and Prevention", "year": "2026", "ref": "Appendix B (CS364174-F), July 1, 2026",
 "kind": "checklist", "domain": "Antimicrobial stewardship (outpatient)", "audiences": ["phc", "doctor", "pharm", "ams", "admin"],
 "respondent": "The outpatient antibiotic stewardship lead or team of a health system, clinic or practice (primary care, urgent care, community pharmacy, specialty care, dental care or telemedicine).",
 "comments": True,
 "licence": {"name": "US Government work (public domain)", "status": "open", "notice": "A publication of the Division of Healthcare Quality Promotion, Centers for Disease Control and Prevention. US Government work, not subject to copyright in the United States."},
 "source": {"url": "https://www.cdc.gov/antibiotic-use/hcp/core-elements/outpatient-antibiotic-stewardship.html", "label": "CDC outpatient core elements page"},
 "intro": ["Use this checklist to identify and monitor outpatient antibiotic stewardship activities.",
           {"app": "Answer each core element yes or no. When the answer is yes, the tool asks which aspects are in place. The appendix gives no score; the app counts the core elements in place and lists those that are not."}],
 "sections": [
  {"title": "Outpatient Antibiotic Stewardship Assessment Tool", "items": [
    ynm("1", "Leadership commitment", "Do you have dedicated human, financial or information technology resources to improve antibiotic prescribing in outpatient settings?",
        "If Yes, indicate which aspects of leadership commitment are in place. (Select all that apply.)", [
        "Dedicated time and financial resources for an outpatient stewardship lead who is accountable for the program management and outcomes",
        "Information technology or analytic support to sustain outpatient stewardship efforts",
        "Antibiotic stewardship program and activities clearly defined within broader healthcare system priorities",
        "Antibiotic stewardship-related duties formally included in job descriptions or annual performance reviews for leads and key support staff",
        "A defined reporting structure for the stewardship leads to communicate program activities and outcomes",
        "Regular communication with outpatient clinicians and staff about antibiotic stewardship activities to set expectations for appropriate antibiotic use",
        "Support for training and education opportunities for stewardship leads and service line leads"]),
    ynm("2", "Accountability", "Do you have a designated leader or co-leaders responsible for outpatient antibiotic stewardship program development, management and outcomes?",
        "If Yes, indicate which aspects of accountability are in place. (Select all that apply.)", [
        "An outpatient stewardship charter that defines health system-level goals and aligns activities with organizational quality, safety, or operational priorities",
        "Clearly defined roles and responsibilities for stewardship leads, service line leads, and support staff",
        "Measurable program targets established to track progress (e.g., reducing inappropriate prescribing, increasing guideline-concordant care)",
        "Integration of stewardship activities into existing quality improvement activities or patient safety frameworks",
        "Regularly share outpatient stewardship activities and key success stories with health system and facility leadership, clinicians, and healthcare staff"]),
    ynm("3", "Expertise", "Does your outpatient stewardship program pair antibiotic stewardship expertise with outpatient setting-specific expertise?",
        "If Yes, indicate which aspects of expertise are in place. (Select all that apply.)", [
        "Service line or clinic leads identified to champion stewardship activities and engage clinicians within their outpatient practice",
        "Key support staff (e.g., nurses, infection prevention specialists, information technology/analytic staff) engaged to ensure effective, data-driven implementation of interventions",
        "A multidisciplinary outpatient antibiotic stewardship committee that includes outpatient service line or clinic leads and key support staff to guide planning, implementation, and evaluation",
        "Access to training or certificate programs for stewardship leads or champions (e.g., academic detailing, formal stewardship courses, professional conferences)",
        "Collaboration with external experts, professional societies, or public health agencies to strengthen stewardship capacity"]),
    ynm("4", "Action", "Have you implemented at least one intervention to improve antibiotic use in outpatient settings?",
        "If Yes, indicate which stewardship action has been taken. (Select all that apply.)", [
        "Adapted treatment recommendations for common outpatient conditions that may result in an antibiotic prescription",
        "Clinical decision support tools within the electronic health record system to guide diagnostic and therapeutic choices",
        "Audit-and-feedback interventions at the practice or prescriber level to improve adherence to treatment recommendations",
        "Protocols for active monitoring or delayed prescribing practices for conditions likely to resolve without antibiotics (e.g., acute otitis media in children, acute uncomplicated sinusitis)",
        "Performance incentives for clinicians related to improving antibiotic prescribing",
        "Integration of stewardship best practices into call center or nursing triage protocols to reduce unnecessary visits and prescriptions",
        "Clinical protocols to systematically de-label inaccurate antibiotic allergies among patients through a review of allergy history, penicillin allergy testing, and/or a referral to an allergist",
        "Communications skills training for clinicians to support effective discussion about antibiotic use",
        "Clinician or organizational commitments displayed in patient care settings (e.g., posters, screensavers, patient-facing materials)",
        "Partnerships with public health agencies, payers, or peer health systems to support stewardship priorities and share best practices"]),
    ynm("5", "Tracking", "Do you monitor outpatient antibiotic prescribing, the impact of stewardship interventions or other important outcomes?",
        "If Yes, indicate which tracking activities are performed. (Select all that apply.)", [
        "Measurement of antibiotic use to assess either quantity (e.g., volume, rate per visit) or quality (e.g., antibiotic selection, unnecessary use) of prescribing",
        "Electronic tracking of antibiotic prescribing at the clinician, practice, or health system level",
        "Use of information technology resources to define standardized data elements, validate metrics, or automate tracking",
        "Track balancing measures (e.g., follow-up visits, hospital admissions), quality indicators (e.g., delayed prescribing strategies, culture-based adjustments) or outcome measures (e.g., Clostridioides difficile infections, antimicrobial-resistant infections, or adverse drug events)",
        "Stratification of antibiotic use metrics by patient or clinician characteristics to identify variability in prescribing practices and inform targeted interventions",
        "Comparison of antibiotic use metrics to internal or external benchmarks (e.g., HEDIS® antibiotic use measures)"]),
    ynm("6", "Reporting", "Do you regularly report data on antibiotic prescribing or outcomes to clinicians, leadership, or other partners?",
        "If Yes, indicate which reporting activities are performed. (Select all that apply.)", [
        "Electronic reporting of antibiotic use metrics through a stewardship dashboard to evaluate prescribing patterns by clinician, practice, or setting",
        "Distribution of audit-and-feedback reports that include clinician prescribing trends over time, peer benchmarking or identification of outliers",
        "Reports summarizing antibiotic use metrics and stewardship program activities shared with health system leadership, outpatient practice/service line leads, infection prevention staff, quality improvement staff, or other relevant partners",
        "Integration of antibiotic use metrics into broader prescriber dashboards or quality/safety initiatives (e.g., alongside diabetes management, opioid prescribing, or vaccination measures)"]),
    ynm("7", "Education", "Does your outpatient stewardship program provide education to healthcare professionals, patients or caregivers on optimal antibiotic use, antibiotic-related adverse events, or antimicrobial resistance?",
        "If Yes, indicate which education activities are performed. (Select all that apply.)", [
        "Training on academic detailing strategies for service line leads or champions to deliver peer education",
        "Educational activities offering continuing education credits, maintenance of board certification credits, or incorporated into competency assessments/postgraduate curricula",
        "Tailored clinician education on effective patient communication, use of clinical decision support tools, or addressing behavioral drivers of inappropriate prescribing",
        "Patient or caregiver educational resources provided during outpatient encounters",
        "Participation in U.S. Antibiotic Awareness Week (USAAW) or similar campaigns to promote community-wide awareness of stewardship priorities"]),
  ]}],
 "scoring": {"type": "tally", "gapsTitle": "Core elements not in place",
   "note": "Appendix B gives no score. It is a checklist to identify and monitor outpatient antibiotic stewardship activities."},
}
