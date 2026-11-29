# WHO assessment tools on IPC minimum requirements for secondary and tertiary health care facilities (2023)
# Transcribed verbatim from WHO/UHL/IHS/IPC/2023.4 and 2023.5. Footnotes are carried as item notes; a footnote that is
# anchored to one bullet and does not name it is prefixed with that bullet's term so the reader can see what it explains.

def yn(n, text, notes=None, bullets=None, heading=None):
    d = {"n": n, "text": text, "mode": "yn"}
    if heading: d["heading"] = heading
    if bullets: d["bullets"] = bullets
    if notes: d["notes"] = notes
    return d

ALL_SEC = "A “yes” is defined as having SOPs/guidelines for all of the listed IPC elements. If any one element is not present/available, then this is a “no”."
HCW = "Health and care worker protection and safety: Includes aspects of improving working conditions, post-exposure prophylaxis, detection of occupational diseases, health surveillance of workers, pre-employment screening and vaccinations."
ASEP = "Aseptic techniques: The principle of asepsis is applied to many care practices and usually embedded within the respective SOPs."
TRIAGE = "Triage: The process of sorting patients into categories based on the need for time-sensitive treatment using validated tools. Triage identifies those who require immediate medical intervention and those who can safely wait. Triage may occur at a health post, primary health centre, clinic or emergency unit. It typically requires close physical contact (within 1 meter) with the patient during the assessment."
TBP = "Transmission-based precautions are to be used in addition to standard precautions for patients who may be infected or colonized with certain infectious agents for which additional precautions are needed to prevent transmission. They are based on the routes of transmission of specific pathogens (for example, contact versus droplets). More information can be found in the United States Centers for Disease Control and Prevention Guidelines for Isolation Precautions (https://www.cdc.gov/infectioncontrol/guidelines/isolation/index.html, accessed 17 October 2023)."
OCC = "In some facilities, the topic of occupational health, even with regard to IPC, may not be within the duties or the responsibility of the IPC team. In this case, the IPC focal point completing the tool may have to reach out to the respective department for help."
SOME = "“Some” is defined as at least two or more IPC SOPs regularly monitored."
TRAIN = "Specific IPC training either on-line or participation in courses in the facility or externally."
MMS = "Multimodal strategies comprise measures to support the implementation of IPC improvement interventions and commonly focus on: 1) system change (infrastructure and human resources for IPC); 2) training and education; 3) monitoring and feedback; 4) communications/reminders; and 5) safety climate/culture change."
FEED = "For example, feedback on hand hygiene compliance data or other processes."
CONSULT = "Particularly for these questions, the IPC team may need to consult with other relevant teams in the facility to be able to respond to questions accordingly."
CROWD = "Examples include a system for patient flow, a triage system including a referral system, and a system for the management of consultations."
WISN = "The WHO Workload indicators of staffing need method provides health managers with a systematic way to determine how many health workers of a particular type are required to cope with the workload of a given health facility and aid decision-making (https://iris.who.int/handle/10665/44414, accessed 17 October 2023)."
WASHFIT = "This component can be assessed in more detail using the WHO Water and sanitation for health facility improvement tool (WASH FIT) (https://iris.who.int/handle/10665/353411, accessed 17 October 2023). Particularly for these questions, the IPC team may need to consult with other relevant teams in the facility to be able to respond to questions accordingly and accurately."
SUFF = "“Sufficient” is defined as enough of it for a particular need or purpose."
POWER = "For example, pumping and boiling water, sterilization and decontamination, incineration or alternative treatment technologies, electronic medical devices, general lighting of areas where health care procedures are performed to ensure safe provision of health care and lighting of toilet facilities and showers."
COHORT = "Cohorting strategies should be based on a risk assessment conducted by the IPC team."
NEGP = "Negative pressure ventilation conditions in isolation rooms may be necessary to prevention the transmission of some organisms (for example, multidrug-resistant tuberculosis)."
PPE = "Personal protective equipment: medical non-sterile and surgical sterile gloves, surgical masks, goggles or face shields and gowns are considered as essential personal protective equipment. Respirators and aprons should also be available in adequate quantities in all facilities for use when necessary."
WASTE = "Appropriately labelled waste containers should be placed within visible, easy-to-reach areas, less than 5 metres from the point of generation."
SOP1 = ["hand hygiene", "decontamination of medical devices and patient care equipment", "environmental cleaning", "health care waste management", "injection safety", "health and care worker protection and safety", "aseptic techniques", "triage of infectious patients?"]
SOP2 = ["standard and transmission-based precautions (for example, specific SOPs for the prevention of airborne pathogen transmission);", "aseptic technique for invasive procedures, including surgery (if applicable);", "prevention of specific types of health care-associated infections based on the local context/ epidemiology;", "occupational health?"]
SOP_Q1 = "Does your facility have locally adapted/developed standard operating procedures (SOPs)/guidelines addressing ALL of the following IPC measures:"
SOP_Q2 = "Does your facility have locally adapted/developed specific, detailed SOPs/guidelines addressing ALL of the following IPC measures:"
INTRO_AUDIT = "This tool is not intended to be used as an audit tool. Its purpose is to help self-assess, plan, organize and implement a facility-based IPC programme according to the WHO minimum requirements. The tool provides a structured approach to determine the status of implementation of each of the core components of IPC activities recommended to be available in {lvl} health care facilities. Most importantly, this tool should be used in a spirit of improvement to identify areas that still need to be tackled and to develop targeted plans to have at least the minimum requirements for IPC in place at the {lvl} care level. By completing it regularly, facilities can monitor their progress over time."
INTRO_STRUCT = "This tool is structured according to eight sections reflecting the eight WHO IPC core components and minimum requirements at the {lvl} care facility level, covering a total of {n} indicators. These indicators are based on evidence and expert consensus and have been framed as questions. As these are minimum requirements, the total score will be the sum of all “yes” responses for each core component."
RESP = "The health professional and/or team in charge of IPC and responsible for organizing and implementing IPC activities at the facility level. Alternatively, this tool may be completed by those who have an understanding and knowledge of the IPC capacity within the facility."
AFTER = "Review the areas identified by this evaluation as requiring improvement in your facility and develop an action plan to address them. To undertake this task, consult the WHO Interim practical manual Improving infection prevention and control at the health facility level, which will provide you with guidance, templates, tips and examples from around the world, as well as a list of relevant IPC improvement tools. Keep a copy of this assessment to compare with repeated uses in the future."
CC6 = [
    ("1", "Does your facility conduct periodic or continuous monitoring of IPC practices and indicators according to local priorities?", None),
    ("2", "Do you have trained personnel responsible for conducting IPC monitoring?", None),
    ("3", "Is hand hygiene compliance monitored as a process indicator in your facility?", None)]

def tool(lvl, ref, n_ind, short, aud, sections):
    return {
        "id": "who-ipc-mr-" + lvl[:3] + "-2023", "short": short,
        "title": "Assessment tool on infection prevention and control minimum requirements for " + lvl + " health care facilities",
        "publisher": "World Health Organization", "year": "2023", "ref": ref,
        "kind": "yesno", "domain": "Infection prevention and control", "audiences": aud,
        "respondent": RESP,
        "licence": {"name": "CC BY-NC-SA 3.0 IGO", "status": "open", "notice": ref + " © WHO 2023. Some rights reserved. This work is available under the CC BY-NC-SA 3.0 IGO license."},
        "source": {"url": "https://www.who.int/publications/i/item/" + ref.replace("/", "-"), "label": "WHO publication page"},
        "intro": [INTRO_AUDIT.format(lvl=lvl), INTRO_STRUCT.format(lvl=lvl, n=n_ind)],
        "comments": True,
        "sections": sections,
        "scoring": {"type": "yes_count", "max": n_ind,
            "met": "A total score of " + str(n_ind) + " (100%) means you have achieved all the minimum requirements for IPC at the " + lvl + " care level.",
            "notMet": "If your score is less, this means you have not achieved all the minimum requirements.",
            "after": AFTER},
    }

# ---------- Secondary health care facilities (WHO/UHL/IHS/IPC/2023.4), 37 indicators ----------
SEC = tool("secondary", "WHO/UHL/IHS/IPC/2023.4", 37, "IPC-MR (Secondary care)", ["ipc", "admin", "nurse", "prog"], [
  {"title": "Core component 1. IPC programme", "items": [
    yn("1", "Is there at least one full-time trained IPC focal point per 250 beds in charge of IPC activities?", ["As per the recommended ratio of 1:250 beds with dedicated time to carry out IPC activities in the facility (for example, if the facility has 120 beds, one 50% full-time equivalent dedicated officer)."]),
    yn("2", "Does the IPC focal point have dedicated time for IPC activities?"),
    yn("3", "Is there a dedicated budget specifically for IPC activities (including salaries)?")]},
  {"title": "Core component 2. IPC guidelines", "items": [
    yn("1", SOP_Q1, [ALL_SEC, HCW, ASEP, TRIAGE], SOP1),
    yn("2", SOP_Q2, ["A “yes” is defined as having SOPs/guidelines for all of the listed IPC elements. If any one element is not present/available, then this is a ‘no’.", TBP,
        "Examples of specific health care-associated infections include surgical site infections, vascular catheter-associated bloodstream infections, all types of hospital-acquired pneumonia, including (but not exclusively) ventilator-associated pneumonia, and catheter-associated urinary tract infections.", OCC], SOP2),
    yn("3", "Are the SOPs/guidelines in your facility based on national or international guidelines (if they exist)?"),
    yn("4", "Do you regularly (for example, once per year) monitor the implementation of at least some of the IPC SOPs/guidelines in your facility?", [SOME])]},
  {"title": "Core component 3. IPC education and training", "items": [
    yn("1", "Do all new front-line health and care workers receive education and training on IPC SOPs/guidelines upon employment?"),
    yn("2", "Do all new cleaning staff receive education and training on IPC SOPs/guidelines upon employment?"),
    yn("3", "Do all IPC staff in your facility receive specific IPC training?", [TRAIN])]},
  {"title": "Core component 4. Health care-associated infection surveillance", "items": [
    yn("1", "Is health care-associated infection surveillance undertaken in accordance with national or sub-national plans/policy?")]},
  {"title": "Core component 5. Multimodal strategies for the implementation of IPC interventions", "items": [
    yn("1", "Do you use multimodal strategies to implement priority IPC interventions (at the very least) to improve ALL of the following:", [MMS], ["standard precautions", "transmission-based precautions?"])]},
  {"title": "Core component 6. Monitoring/audit of IPC practices and feedback", "items": [yn(n, t) for (n, t, _) in CC6] + [
    yn("4", "Do you provide timely and regular feedback on IPC monitoring data to key stakeholders, particularly to the hospital management and senior administration in order to lead to appropriate action?", [FEED])]},
  {"title": "Core component 7. Workload, staffing and bed occupancy", "note": CONSULT, "items": [
    yn("1", "Are there systems in place to reduce overcrowding according to existing guidelines/SOPs?", [CROWD]),
    yn("2", "Are staffing levels assessed in your facility to ensure that they are appropriate according to patient workload, using WHO and/or national tools (national norms on patient/staff ratio)?", [WISN]),
    yn("3", "Is a system in place in your facility to improve staffing levels when they are considered to be too low according to the assessment?", ["‘Too low’ is defined according to the tool used to assess staffing levels in core component 7, question 2."]),
    yn("4", "Is a system in place in your facility to establish the standard bed capacity for the facility?"),
    yn("5", "Does the hospital administration enforce a system to manage the use of space when the designed standard bed capacity is exceeded?"),
    yn("6", "Is bed occupancy in the facility kept to one patient per bed?"),
    yn("7", "Is adequate spacing of more than 1 meter between patient beds ensured in your facility?")]},
  {"title": "Core component 8. Built environment, materials and equipment for IPC at the facility level", "notes": [WASHFIT, SUFF], "items": [
    yn("1", "Is a safe and sufficient quantity of water available for all required IPC measures and specific medical activities, including for drinking, and piped inside the facility at all times — at a minimum to high-risk wards (for example, maternity ward, operating room/s, intensive care unit)?", heading="Water"),
    yn("2", "Are functioning hand hygiene stations (that is, with alcohol-based handrub solution, soap, water and clean single-use towels or, if unavailable, clean reusable towels) available at ALL points of care and service areas?", ["Service areas include sterilization, laboratory, kitchen, laundry, showers, waste zone and mortuary."], heading="Hand hygiene and sanitation facilities"),
    yn("3", "Are functioning hand hygiene stations available within 5 meters of toilets (at least with soap, water and clean single-use towels or, if unavailable, clean reusable towels)?"),
    yn("4", "Are there a minimum of two functional, improved sanitation facilities, equipped with menstrual hygiene facilities, available for outpatient wards and one per 20 users for inpatient wards?", ["Improved sanitation facilities include flush toilets into a managed sewer or septic tank and soak-away pit, VIP latrines, pit latrines with slab and composting toilets. To be considered usable, a toilet/latrine should have a door that is unlocked when not in use (or for which a key is available at any time) and can be locked from the inside during use. There should be no major holes or cracks or leaks in the toilet structure, the hole or pit should not be blocked, water should be available for flush/pour flush toilets. It should be within the grounds of the facility and it should be clean as noted by the absence of waste, visible dirt and excreta, and insects."]),
    yn("5", "Is there a sufficient and reliable energy/power supply available for performing all IPC practices?", [POWER], heading="Power supply, ventilation and equipment"),
    yn("6", "Is reliable electricity available to provide lighting to clinical areas for providing continuous and safe care, at a minimum to high-risk wards (for example, maternity ward, operating room/s, intensive care unit)?"),
    yn("7", "Is functioning environmental ventilation (natural or mechanical) available in patient care areas?", ["Natural ventilation: outdoor air driven by natural forces (for example, winds) through building purpose-built openings, including windows, doors, solar chimneys, wind towers and trickle ventilators. Mechanical ventilation: air driven by mechanical vans installed directly in windows or walls or in air ducts for supplying air into, or exhausting air from a room. More information at: https://apps.who.int/iris/handle/10665/44167, accessed 17 October 2023."]),
    yn("8", "Are there sufficient and appropriate materials available for cleaning and disinfection (for example, various types of disinfectants, detergents, mops, buckets, etc.)?"),
    yn("9", "Do you have adequate single isolation rooms or at least one room for the cohorting/physical separation of patients with similar pathogens or syndrome if the number of isolation rooms is insufficient (for example, tuberculosis, measles, cholera, Ebola, severe acute respiratory syndrome)?", [COHORT, NEGP], heading="Patient placement and personal protective equipment in health care settings"),
    yn("10", "Is personal protective equipment available in sufficient quantity for appropriate use for performing all IPC practices for all health and care workers?", [PPE]),
    yn("11", "Do you have sufficient functional waste collection containers for non-infectious (general), infectious and sharps waste in close proximity at all waste generation points?", [WASTE], heading="Medical waste management and sewage"),
    yn("12", "Is waste treated and disposed of safely via autoclaving, incineration (850° to 1100°C), and/or buried in a lined, protected pit?"),
    yn("13", "Does your health facility have a dedicated decontamination area and/or sterile supply department (either present on- or off-site and operated by a licensed decontamination management service) for the decontamination and sterilization of medical devices and other items/equipment?", heading="Decontamination and sterilization"),
    yn("14", "Do you reliably have sterile and disinfected equipment ready for use?")]},
])

# ---------- Tertiary health care facilities (WHO/UHL/IHS/IPC/2023.5), 45 indicators ----------
TER = tool("tertiary", "WHO/UHL/IHS/IPC/2023.5", 45, "IPC-MR (Tertiary care)", ["ipc", "admin", "nurse", "lab", "prog"], [
  {"title": "Core component 1. IPC programme", "items": [
    yn("1", "Does your facility have an IPC programme?", ["IPC programmes should have clearly defined objectives based on local epidemiology and priorities according to risk assessment, and defined functions and activities that align with and contribute towards the prevention of health care-associated infections and antimicrobial resistance in health care. They should also include dedicated, trained IPC professionals. See the WHO Guidelines on core components of IPC programmes at the national and acute health care facility level for more information (https://iris.who.int/handle/10665/251730, accessed 17 October 2023)."]),
    yn("2", "Is there at least one full-time trained IPC focal point per 250 beds in charge of IPC activities?", ["As per the recommended ratio of 1:250 beds with dedicated time to carry out IPC activities in all facilities (for example, if the facility has 120 beds, one 50% full-time equivalent dedicated officer)."]),
    yn("3", "Is there a dedicated budget specifically for the IPC programme (covering IPC activities, including salaries)?"),
    yn("4", "Do your facility have an IPC committee actively supporting the IPC team?", ["An IPC committee is a multidisciplinary group with interested stakeholders across the facility, which interacts with and advises the IPC team. An IPC team includes dedicated IPC professionals who are responsible for the IPC programme."]),
    yn("5", "Does your facility have microbiological laboratory support (either present on- or off-site)?")]},
  {"title": "Core component 2. IPC guidelines", "items": [
    yn("1", SOP_Q1, ["A “yes” is defined as having SOPs/guidelines for all listed IPC elements. If any one element is not present/available, then this is a “no”.", HCW, ASEP, TRIAGE], SOP1),
    yn("2", SOP_Q2, [ALL_SEC, TBP,
        "Examples for specific health care-associated infections include surgical site infections, vascular catheter-associated bloodstream infections, all types of hospital-acquired pneumonia, including (but not exclusively) ventilator-associated pneumonia), and catheter-associated urinary tract infections.", OCC], SOP2),
    yn("3", "Are the SOPs/guidelines in your facility based on national or international guidelines (if they exist)?"),
    yn("4", "Do you regularly (for example, once per year) monitor the implementation of at least some of the IPC SOPs/guidelines in your facility?", [SOME])]},
  {"title": "Core component 3. IPC education and training", "items": [
    yn("1", "Do all new front-line health and care workers receive education and training on IPC SOPs/guidelines upon employment and at least annually?"),
    yn("2", "Do all new cleaning staff receive education and training on IPC SOPs/guidelines upon employment and at least annually?"),
    yn("3", "Do all IPC staff in your facility receive specific IPC training?", [TRAIN])]},
  {"title": "Core component 4: Health care-associated infection surveillance", "items": [
    yn("1", "Is health care-associated infection surveillance undertaken in accordance with national plans, including data on antimicrobial resistance?"),
    yn("2", "Does your facility have personnel responsible for surveillance activities?"),
    yn("3", "Have the professionals responsible for surveillance activities been trained on basic epidemiology, surveillance and IPC (that is, capacity to oversee surveillance methods, data management and interpretation)?"),
    yn("4", "Do you go through a prioritization exercise to determine the health care-associated infections to be targeted for surveillance according to the local context (that is, identifying infections that are major causes of morbidity and mortality in the facility)?", ["A prioritization exercise should be undertaken to determine which health care-associated infections to target for surveillance according to the local context (for example, areas and/or patients most at risk) available resources (see Interim practical manual supporting implementation of the WHO guidelines on core components of infection prevention and control programmes at https://iris.who.int/handle/10665/279788, accessed 17 October 2023)."]),
    yn("5", "Do you use appropriate (that is, according to national or international standards) methods for health care-associated infection surveillance?"),
    yn("6", "Does your facility have enabling structures and supporting resources in place to support health care-associated infection surveillance?", ["For example, external quality assessment services, microbiological reference laboratory, medical records with sufficient clinical information to determine health care-associated infection case definitions, or dedicated staff time."]),
    yn("7", "Do you provide timely and regular feedback (for example, quarterly/half-yearly/annually) to key stakeholders in order to lead to appropriate action, in particular to the hospital administration?")]},
  {"title": "Core component 5: Multimodal strategies for the implementation of IPC", "items": [
    yn("1", "Do you use multimodal strategies to implement all IPC interventions including:", [MMS], ["standard precautions;", "transmission-based precautions;", "interventions targeted at the reduction of specific infections/health care-associated infections in high-risk areas/vulnerable patient groups according to local priorities?"])]},
  {"title": "Core component 6: Monitoring/audit of IPC practices and feedback", "items": [yn(n, t) for (n, t, _) in CC6] + [
    yn("4", "Do you provide timely and regular feedback on IPC monitoring data to key stakeholders, particularly the hospital management and senior administration, in order to lead to appropriate action?", [FEED])]},
  {"title": "Core component 7: Workload, staffing and bed occupancy", "note": CONSULT, "items": [
    yn("1", "Are there systems in place to reduce overcrowding according to existing guidelines/SOPs?", [CROWD]),
    yn("2", "Are staffing levels assessed in your facility to ensure that they are appropriate according to patient workload, using WHO and/or national tools (national norms on patient/staff ratio)?", [WISN]),
    yn("3", "Is a system in place in your facility to improve staffing levels when they are considered to be too low according to the assessment?", ["“Too low” is defined as according to the tool used to assess staffing levels in core component 7, question 2."]),
    yn("4", "Is a system in place in your facility to establish the standard bed capacity for the facility?"),
    yn("5", "Does hospital administration enforce a system to manage the use of space when the designed standard bed capacity is exceeded?"),
    yn("6", "Is bed occupancy in the facility kept to one patient per bed?"),
    yn("7", "Is adequate spacing of more than 1 meter between patient beds ensured in your facility?")]},
  {"title": "Core component 8: Built environment, materials and equipment for IPC at the facility level", "notes": [WASHFIT, SUFF], "items": [
    yn("1", "Is a safe and sufficient quantity of water available for all required IPC measures and specific medical activities, including for drinking, and piped inside the facility at all times – at a minimum to high-risk wards (for example, maternity ward, operating room/s, intensive care unit)?", heading="Water"),
    yn("2", "Are functioning hand hygiene stations (that is, with alcohol-based handrub solution, soap, water and clean single-use towels or, if unavailable, clean reusable towels) available at ALL points of care and service areas?", ["Service areas include sterilization, laboratory, kitchen, laundry, showers, waste zone, and mortuary."], heading="Hand hygiene and sanitation facilities"),
    yn("3", "Are functioning hand hygiene stations available within 5 meters of toilets (at least with soap, water and clean single-use towels or, if unavailable, clean reusable towels)?"),
    yn("4", "Are there a minimum of two functional, improved sanitation facilities, equipped with menstrual hygiene facilities, available for outpatient settings and one per 20 users for inpatient settings?", ["Improved sanitation facilities include flush toilets into a managed sewer or septic tank and soak-away pit, VIP latrines, pit latrines with slab, and composting toilets. To be considered usable, a toilet/latrine should have a door that is unlocked when not in use (or for which a key is available at any time) and can be locked from the inside during use. There should be no major holes or cracks or leaks in the toilet structure, the hole or pit should not be blocked, water should be available for flush/pour flush toilets. It should be within the grounds of the facility and it should be clean as noted by the absence of waste, visible dirt and excreta, and insects."]),
    yn("5", "Is there a sufficient and reliable energy/power supply available for performing all IPC practices?", [POWER], heading="Power supply, ventilation and cleaning"),
    yn("6", "Is reliable electricity available to provide lighting to clinical areas for providing continuous and safe care, at a minimum to high-risk wards (for example, maternity ward, operating room/s, intensive care unit)?"),
    yn("7", "Is functioning environmental ventilation (natural or mechanical) available in patient care areas?", ["Natural ventilation: outdoor air driven by natural forces (for example, winds) through building purpose-built openings, including windows, doors, solar chimneys, wind towers and trickle ventilators. Mechanical ventilation: air driven by mechanical vans installed directly in windows or walls or in air ducts for supplying air into, or exhausting air from, a room. More information at: https://apps.who.int/iris/handle/10665/44167, accessed 17 October 2023."]),
    yn("8", "Are there sufficient and appropriate materials available for cleaning and disinfection (for example, various types of disinfectants, detergents, mops, buckets, etc.)?"),
    yn("9", "Do you have adequate single isolation rooms or at least one room for the cohorting/physical separation of patients with similar pathogens or syndrome if the number of isolation rooms is insufficient (for example, tuberculosis, measles, cholera, Ebola, severe acute respiratory syndrome)?", [COHORT, NEGP], heading="Patient placement and personal protective equipment in health care settings"),
    yn("10", "Is personal protective equipment available in sufficient quantity for appropriate use for performing all IPC practices for all health and care workers?", [PPE]),
    yn("11", "Do you have sufficient functional waste collection containers for non-infectious (general) waste, infectious waste and sharps waste in close proximity to all waste generation points?", [WASTE], heading="Medical waste management and sewage"),
    yn("12", "Is waste treated and disposed of safely via autoclaving, incineration (850° to 1100°C), and/or buried in a lined, protected pit?"),
    yn("13", "Does your health facility provide a dedicated decontamination area and/or sterile supply department (either present on- or off-site and operated by a licensed decontamination management service) for the decontamination and sterilization of medical devices and other items/equipment?", heading="Decontamination and sterilization"),
    yn("14", "Do you reliably have sterile and disinfected equipment ready for use?")]},
])

SUBTOTALS = {"who-ipc-mr-sec-2023": [3, 4, 3, 1, 1, 4, 7, 14], "who-ipc-mr-ter-2023": [5, 4, 3, 7, 1, 4, 7, 14]}
for t in (SEC, TER):
    got = [len(s["items"]) for s in t["sections"]]
    assert got == SUBTOTALS[t["id"]], (t["id"], got)
    assert sum(got) == t["scoring"]["max"]
IPCMR_TOOLS = [SEC, TER]
