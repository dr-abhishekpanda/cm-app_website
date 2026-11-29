# WHO IPCAF (2018) — transcribed verbatim from WHO/HIS/SDS/2018.9
def yn(y, n=0): return [("No", n), ("Yes", y)]
def Q(n, text, opts=None, label=None, sub=None, heading=None, note=None, mode="one"):
    d = {"n": n, "text": text, "mode": mode}
    if label: d["label"] = label
    if opts is not None: d["opts"] = [{"t": t, "p": p} for t, p in opts]
    if sub is not None:
        d["sub"] = []
        for x in sub:
            e = {"text": x[0], "opts": [{"t": t, "p": p} for t, p in x[1]]}
            if len(x) > 2: e["note"] = x[2]
            d["sub"].append(e)
    if heading: d["heading"] = heading
    if note: d["note"] = note
    return d
C1 = "Choose one answer"
CC = []
CC.append({"title": "Core component 1: Infection Prevention and Control (IPC) programme", "items": [
 Q("1", "Do you have an IPC programme?", [("No",0),("Yes, without clearly defined objectives",5),("Yes, with clearly defined objectives and annual activity plan",10)], C1),
 Q("2", "Is the IPC programme supported by an IPC team comprising of IPC professionals?", [("No",0),("Not a team, only an IPC focal person",5),("Yes",10)], C1,
   note="IPC professional: medical or nursing staff trained in a certified IPC course."),
 Q("3", "Does the IPC team have at least one full-time IPC professional or equivalent (nurse or doctor working 100% in IPC) available?", [("No IPC professional available",0),("No, only a part-time IPC professional available",2.5),("Yes, one per > 250 beds",5),("Yes, one per ≤ 250 beds",10)], C1),
 Q("4", "Does the IPC team or focal person have dedicated time for IPC activities?", yn(10)),
 Q("5", "Does the IPC team include both doctors and nurses?", yn(10)),
 Q("6", "Do you have an IPC committee actively supporting the IPC team?", yn(10),
   note="An IPC committee is a multidisciplinary group with interested stakeholders across the facility, which interacts with and advises the IPC team. An IPC team includes dedicated IPC professionals who are responsible for the IPC programme."),
 Q("7", "Are any of the following professional groups represented/included in the IPC committee?", sub=[
   ("Senior facility leadership (for example, administrative director, chief executive officer [CEO], medical director)", yn(5)),
   ("Senior clinical staff (for example, physician, nurse)", yn(2.5)),
   ("Facility management (for example, biosafety, waste, and those tasked with addressing water, sanitation, and hygiene [WASH])", yn(2.5))]),
 Q("8", "Do you have clearly defined IPC objectives (that is, in specific critical areas)?", [("No",0),("Yes, IPC objectives only",2.5),("Yes, IPC objectives and measurable outcome indicators (that is, adequate measures for improvement)",5),("Yes, IPC objectives, measurable outcome indicators and set future targets",10)], C1),
 Q("9", "Does the senior facility leadership show clear commitment and support for the IPC programme:", sub=[
   ("By an allocated budget specifically for the IPC programme (that is, covering IPC activities, including salaries)?", yn(5)),
   ("By demonstrable support for IPC objectives and indicators within the facility (for example, at executive level meetings, executive rounds, participation in morbidity and mortality meetings)?", yn(5))]),
 Q("10", "Does your facility have microbiological laboratory support (either present on or off site) for routine day-to-day use?", [("No",0),("Yes, but not delivering results reliably (timely and of sufficient quality)",5),("Yes, and delivering results reliably (timely and of sufficient quality)",10)], C1),
]})
g = lambda: yn(2.5)
CC.append({"title": "Core component 2: Infection Prevention and Control (IPC) guidelines", "items": [
 Q("1", "Does your facility have the expertise (in IPC and/or infectious diseases) for developing or adapting guidelines?", yn(7.5)),
 Q("2", "Does your facility have guidelines available for:", sub=[
   ("Standard precautions?", g()), ("Hand hygiene?", g()), ("Transmission-based precautions?", g()),
   ("Outbreak management and preparedness?", g()), ("Prevention of surgical site infection?", g(), "If no surgical interventions are undertaken at your facility, choose answer “Yes”."),
   ("Prevention of vascular catheter-associated bloodstream infections?", g()),
   ("Prevention of hospital-acquired pneumonia ([HAP]; all types of HAP, including (but not exclusively) ventilator-associated pneumonia)?", g()),
   ("Prevention of catheter-associated urinary tract infections?", g()),
   ("Prevention of transmission of multidrug-resistant (MDR) pathogens?", g()),
   ("Disinfection and sterilization?", g()), ("Health care worker protection and safety", g()),
   ("Injection safety?", g()), ("Waste management?", g()), ("Antibiotic stewardship?", g())]),
]})
CC[1]["items"] += [
 Q("3", "Are the guidelines in your facility consistent with national/international guidelines (if they exist)?", yn(10)),
 Q("4", "Is implementation of the guidelines adapted according to the local needs and resources while maintaining key IPC standards?", yn(10),
   note="IPC team carefully reviews guidelines to prioritize activities according to needs and resources while maintaining key IPC standards."),
 Q("5", "Are frontline health care workers involved in both planning and executing the implementation of IPC guidelines in addition to IPC personnel?", yn(10)),
 Q("6", "Are relevant stakeholders (for example, lead doctors and nurses, hospital managers, quality management) involved in the development and adaptation of the IPC guidelines in addition to IPC personnel?", yn(7.5)),
 Q("7", "Do health care workers receive specific training related to new or updated IPC guidelines introduced in the facility?", yn(10)),
 Q("8", "Do you regularly monitor the implementation of at least some of the IPC guidelines in your facility?", yn(10)),
]
CC.append({"title": "Core component 3: Infection Prevention and Control (IPC) education and training", "items": [
 Q("1", "Are there personnel with the IPC expertise (in IPC and/or infectious diseases) to lead IPC training?", yn(10)),
 Q("2", "Are there additional non-IPC personnel with adequate skills to serve as trainers and mentors (for example, link nurses or doctors, champions)?", yn(10), C1),
 Q("3", "How frequently do health care workers receive training regarding IPC in your facility?", [("Never or rarely",0),("New employee orientation only for health care workers",5),("New employee orientation and regular (at least annually) IPC training for health care workers offered but not mandatory",10),("New employee orientation and regular (at least annually) mandatory IPC training for all health care workers",15)], C1),
 Q("4", "How frequently do cleaners and other personnel directly involved in patient care receive training regarding IPC in your facility?", [("Never or rarely",0),("New employee orientation only for other personnel",5),("New employee orientation and regular (at least annually) training for other personnel offered but not mandatory",10),("New employee orientation and regular (at least annually) mandatory IPC training for other personnel",15)], C1),
 Q("5", "Does administrative and managerial staff receive general training regarding IPC in your facility?", yn(5), C1),
 Q("6", "How are health care workers and other personnel trained?", [("No training available",0),("Using written information and/or oral instruction and/or e-learning only",5),("Includes additional interactive training sessions (for example, simulation and/or bedside training)",10)], C1),
 Q("7", "Are there periodic evaluations of the effectiveness of training programmes (for example, hand hygiene audits, other checks on knowledge)?", [("No",0),("Yes, but not regularly",5),("Yes, regularly (at least annually)",10)], C1),
 Q("8", "Is IPC training integrated in the clinical practice and training of other specialties (for example, training of surgeons involves aspects of IPC)?", [("No",0),("Yes, in some disciplines",5),("Yes, in all disciplines",10)], C1),
 Q("9", "Is there specific IPC training for patients or family members to minimize the potential for health care-associated infections (for example, immunosuppressed patients, patients with invasive devices, patients with multidrug-resistant infections)?", yn(5)),
 Q("10", "Is ongoing development/education offered for IPC staff (for example, by regularly attending conferences, courses)?", yn(10)),
]})
s = lambda: yn(2.5)
CC.append({"title": "Core component 4: Health care-associated infection (HAI) surveillance", "items": [
 Q("1", "Is surveillance a defined component of your IPC programme?", yn(5), heading="Organization of surveillance"),
 Q("2", "Do you have personnel responsible for surveillance activities?", yn(5)),
 Q("3", "Have the professionals responsible for surveillance activities been trained in basic epidemiology, surveillance and IPC (that is, capacity to oversee surveillance methods, data management and interpretation)?", yn(5)),
 Q("4", "Do you have informatics/IT support to conduct your surveillance (for example, equipment, mobile technologies, electronic health records)?", yn(5)),
 Q("5", "Do you go through a prioritization exercise to determine the HAIs to be targeted for surveillance according to the local context (that is, identifying infections that are major causes of morbidity and mortality in the facility)?", yn(5), heading="Priorities for surveillance - defined according to the scope of care"),
 Q("6", "In your facility is surveillance conducted for:", sub=[
   ("Surgical site infections?", s(), "If no surgical interventions are undertaken at your facility, choose answer “Yes”."),
   ("Device-associated infections (for example, catheter-associated urinary tract infections, central line-associated bloodstream infections, peripheral-line associated bloodstream infections, ventilator-associated pneumonia)?", s()),
   ("Clinically-defined infections (for example, definitions based only on clinical signs or symptoms in the absence of microbiological testing)?", s()),
   ("Colonization or infections caused by multidrug-resistant pathogens according to your local epidemiological situation?", s(), "Multidrug-resistant: Non-susceptibility to at least one agent in three or more antimicrobial categories;"),
   ("Local priority epidemic-prone infections (for example, norovirus, influenza, tuberculosis [TB], severe acute respiratory syndrome [SARS], Ebola, Lassa fever)?", s()),
   ("Infections in vulnerable populations (for example, neonates, intensive care unit, immunocompromised, burn patients)?", s(), "If vulnerable patient populations are not treated at your facility, choose answer “Yes”."),
   ("Infections that may affect health care workers in clinical, laboratory, or other settings (for example, hepatitis B or C, human immunodeficiency virus [HIV], influenza)?", s())]),
 Q("7", "Do you regularly evaluate if your surveillance is in line with the current needs and priorities of your facility?", yn(5)),
 Q("8", "Do you use reliable surveillance case definitions (defined numerator and denominator according to international definitions [e.g. CDC NHSN/ECDC] or if adapted, through an evidence-based adaptation process and expert consultation?", yn(5), heading="Methods of surveillance"),
 Q("9", "Do you use standardized data collection methods (for example, active prospective surveillance) according to international surveillance protocols (for example, CDC NHSN/ECDC) or if adapted, through an evidence-based adaptation process and expert consultation?", yn(5)),
 Q("10", "Do you have processes in place to regularly review data quality (for example, assessment of case report forms, review of microbiology results, denominator determination, etc.)?", yn(5)),
 Q("11", "Do you have adequate microbiology and laboratory capacity to support surveillance?", [("No",0),("Yes, can differentiate gram-positive/negative strains but cannot identify pathogens",2.5),("Yes, can reliably identify pathogens (for example, isolate identification) in a timely manner",5),("Yes, can reliably identify pathogens and antimicrobial drug resistance patterns (that is, susceptibilities) in a timely manner",10)], C1),
 Q("12", "Are surveillance data used to make tailored unit/facility-based plans for the improvement of IPC practices?", yn(5), heading="Information analysis and dissemination/data use, linkage, and governance"),
 Q("13", "Do you analyze antimicrobial drug resistance on a regular basis (for example, quarterly/half-yearly/annually)?", yn(5)),
 Q("14", "Do you regularly (for example, quarterly/half-yearly/annually) feedback up-to-date surveillance information to:", sub=[
   ("Frontline health care workers (doctors/nurses)?", s()), ("Clinical leaders/heads of department", s()),
   ("IPC committee", s()), ("Non-clinical management/administration (chief executive officer/chief financial officer)?", s())]),
 Q("15", "How do you feedback up-to-date surveillance information? (at least annually)", [("No feedback",0),("By written/oral information only",2.5),("By presentation and interactive problem-orientated solution finding",7.5)], C1),
]})
e = lambda: [("Element not included in multimodal strategies",0)]
CC.append({"title": "Core component 5: Multimodal strategies for implementation of infection prevention and control (IPC) interventions", "items": [
 Q("1", "Do you use multimodal strategies to implement IPC interventions?", yn(15)),
 Q("2", "Do your multimodal strategies include any or all of the following elements:", label="Choose one answer (the most accurate) per element", sub=[
   ("System change", e()+[("Interventions to ensure the necessary infrastructure and continuous availability of supplies are in place",5),("Interventions to ensure the necessary infrastructure and continuous availability of supplies are in place and addressing ergonomics and accessibility, such as the best placement of central venous catheter set and tray",10)]),
   ("Education and training", e()+[("Written information and/or oral instruction and/or e-learning only",5),("Additional interactive training sessions (includes simulation and/or bedside training)",10)]),
   ("Monitoring and feedback", e()+[("Monitoring compliance with process or outcome indicators (for example, audits of hand hygiene or catheter practices)",5),("Monitoring compliance and providing timely feedback of monitoring results to health care workers and key players",10)]),
   ("Communications and reminders", e()+[("Reminders, posters, or other advocacy/awareness-raising tools to promote the intervention",5),("Additional methods/initiatives to improve team communication across units and disciplines (for example, by establishing regular case conferences and feedback rounds)",10)]),
   ("Safety climate and culture change", e()+[("Managers/leaders show visible support and act as champions and role models, promoting an adaptive approach and strengthening a culture that supports IPC, patient safety and quality",5),("Additionally, teams and individuals are empowered so that they perceive ownership of the intervention (for example, by participatory feedback rounds)",10)])],
   note="Multimodal strategy: ≥3 components implemented in an integrated way to achieve improvement of an outcome and change behavior (for example, hand hygiene practices)."),
]})
CC[4]["items"] += [
 Q("3", "Is a multidisciplinary team used to implement IPC multimodal strategies?", yn(15)),
 Q("4", "Do you regularly link to colleagues from quality improvement and patient safety to develop and promote IPC multimodal strategies?", yn(10)),
 Q("5", "Do these strategies include bundles or checklists?", yn(10),
   note="Bundles: sets of evidence-based practices focused on improving the care process in a structured manner, for example, improvement of catheter insertion. Please note that bundles and multimodal strategies are not the same concept; bundles are tools that can be used to facilitate the implementation of IPC measures, ideally in the context of multimodal strategies which are a much more comprehensive approach."),
]
CC.append({"title": "Core component 6: Monitoring/audit of IPC practices and feedback", "items": [
 Q("1", "Do you have trained personnel responsible for monitoring/audit of IPC practices and feedback?", yn(10)),
 Q("2", "Do you have a well-defined monitoring plan with clear goals, targets and activities (including tools to collect data in a systematic way)?", yn(7.5)),
 Q("3", "Which processes and indicators do you monitor in your facility?", [("None",0),("Hand hygiene compliance (using the WHO hand hygiene observation tool or equivalent)",5),("Intravascular catheter insertion and/or care",5),("Wound dressing change",5),("Transmission-based precautions and isolation to prevent the spread of multidrug resistant organisms (MDRO)",5),("Cleaning of the ward environment",5),("Disinfection and sterilization of medical equipment/instruments",5),("Consumption/usage of alcohol-based handrub or soap",5),("Consumption/usage of antimicrobial agents",5),("Waste management",5)], "Tick all that apply", mode="multi"),
 Q("4", "How frequently is the WHO Hand Hygiene Self-Assessment Framework Survey undertaken?", [("Never",0),("Periodically, but no regular schedule",2.5),("At least annually",5)], C1),
 Q("5", "Do you feedback auditing reports (for example, feedback on hand hygiene compliance data or other processes) on the state of the IPC activities/performance?", [("No reporting",0),("Yes, within the IPC team",2.5),("Yes, to department leaders and managers in the areas being audited",2.5),("Yes, to frontline health care workers",2.5),("Yes, to the IPC committee or quality of care committees or equivalent",2.5),("Yes, to hospital management and senior administration",2.5)], "Tick all that apply", mode="multi"),
 Q("6", "Is the reporting of monitoring data undertaken regularly (at least annually)?", yn(10)),
 Q("7", "Are monitoring and feedback of IPC processes and indicators performed in a “blame-free” institutional culture aimed at improvement and behavioural change?", yn(5)),
 Q("8", "Do you assess safety cultural factors in your facility (for example, by using other surveys such as HSOPSC, SAQ, PSCHO, HSC)", yn(5),
   note="HSOPSC: Hospital survey on patient safety culture; SAQ: Safety attitudes questionnaire, PSCHO: Patient safety climate in healthcare organizations; HSC: Hospital safety climate scale."),
]})
YES15 = [("No",0),("Yes, but only in certain departments",5),("Yes, for all departments (including emergency department and pediatrics)",15)]
CC.append({"title": "Core component 7: Workload, staffing and bed occupancy", "note": "Particularly for these questions, the IPC team may need to consult with other relevant teams in the facility to be able to respond to questions accordingly.", "items": [
 Q("1", "Are appropriate staffing levels assessed in your facility according to patient workload using national standards or a standard staffing needs assessment tool such as the WHO Workload indicators of staffing need method?", yn(5), heading="Staffing"),
 Q("2", "Is an agreed (that is, WHO or national) ratio of health care workers to patients maintained across your facility?", [("No",0),("Yes, for staff in less than 50% of units",5),("Yes, for staff in more than 50% of units",10),("Yes, for all health care workers in the facility",15)], C1,
   note="Taking into account all health care workers involved in service delivery and patient care, including clinical staff (doctors, nurses, dentists, medical assistants, etc.), laboratory technicians and other health care workers (for example, cleaners)."),
 Q("3", "Is a system in place in your facility to act on the results of the staffing needs assessments when staffing levels are deemed to be too low?", yn(10)),
 Q("4", "Is the design of wards in your facility in accordance with international standards regarding bed capacity?", YES15, C1, heading="Bed occupancy"),
 Q("5", "Is bed occupancy in your facility kept to one patient per bed?", [("No",0),("Yes, but only in certain departments",5),("Yes, for all units (including emergency departments and pediatrics)",15)], C1),
 Q("6", "Are patients in your facility placed in beds standing in the corridor outside of the room (including beds in the emergency department)?", [("Yes, more frequently than twice a week",0),("Yes, less frequently than twice a week",5),("No",15)], C1),
 Q("7", "Is adequate spacing of > 1 meter between patient beds ensured in your facility?", YES15, C1),
 Q("8", "Is a system in place in your facility to assess and respond when adequate bed capacity is exceeded?", [("No",0),("Yes, this is the responsibility of the head of department",5),("Yes, this is the responsibility of the hospital administration/management",10)], C1),
]})
CC.append({"title": "Core component 8: Built environment, materials and equipment for IPC at the facility level", "note": "This component can be assessed in more detail using the WHO Water and sanitation for health facility improvement tool (WASH FIT). Particularly for these questions, the IPC team may need to consult with other relevant teams in the facility to be able to respond to questions accordingly and accurately.", "items": [
 Q("1", "Are water services available at all times and of sufficient quantity for all uses (for example, hand washing, drinking, personal hygiene, medical activities, sterilization, decontamination, cleaning and laundry)?", [("No, available on average < 5 days per week",0),("Yes, available on average ≥ 5 days per week or every day but not of sufficient quantity",2.5),("Yes, every day and of sufficient quantity",7.5)], C1, heading="Water"),
 Q("2", "Is a reliable safe drinking water station present and accessible for staff, patients and families at all times and in all locations/wards?", [("No, not available",0),("Sometimes, or only in some places or not available for all users",2.5),("Yes, accessible at all times and for all wards/groups",7.5)], C1),
 Q("3", "Are functioning hand hygiene stations (that is, alcohol-based handrub solution or soap and water and clean single-use towels) available at all points of care?", [("No, not present",0),("Yes, stations present, but supplies are not reliably available",2.5),("Yes, with reliably available supplies",7.5)], C1, heading="Hand hygiene and sanitation facilities"),
 Q("4", "In your facility, are ≥ 4 toilets or improved latrines available for outpatient settings or ≥ 1 per 20 users for inpatient settings?", [("Less than required number of toilets or latrines available and functioning",0),("Sufficient number present but not all functioning",2.5),("Sufficient number present and functioning",7.5)], C1),
 Q("5", "In your health care facility, is sufficient energy/power supply available at day and night for all uses (for example, pumping and boiling water, sterilization and decontamination, incineration or alternative treatment technologies, electronic medical devices, general lighting of areas where health care procedures are performed to ensure safe provision of health care and lighting of toilet facilities and showers)?", [("No",0),("Yes, sometimes or only in some of the mentioned areas",2.5),("Yes, always and in all mentioned areas",5)], C1, heading="Power supply, ventilation and cleaning"),
 Q("6", "Is functioning environmental ventilation (natural or mechanical) available in patient care areas?", yn(5)),
 Q("7", "For floors and horizontal work surfaces, is there an accessible record of cleaning, signed by the cleaners each day?", [("No record of floors and surfaces being cleaned",0),("Record exists, but is not completed and signed daily or is outdated",2.5),("Yes, record completed and signed daily",5)], C1),
 Q("8", "Are appropriate and well-maintained materials for cleaning (for example, detergent, mops, buckets, etc.) available?", [("No materials available",0),("Yes, available but not well maintained",2.5),("Yes, available and well-maintained",5)], C1),
 Q("9", "Do you have single patient rooms or rooms for cohorting patients with similar pathogens if the number of isolation rooms is insufficient (for example, TB, measles, cholera, Ebola, SARS)?", [("No",0),("No single rooms but rather rooms suitable for patient cohorting available",2.5),("Yes, single rooms are available",7.5)], C1, heading="Patient placement and personal protective equipment (PPE) in health care settings",
   note="Cohorting strategies should be based on a risk assessment conducted by the IPC team."),
 Q("10", "Is PPE available at all times and in sufficient quantity for all uses for all health care workers?", [("No",0),("Yes, but not continuously available in sufficient quantities",2.5),("Yes, continuously available in sufficient quantities",7.5)], C1),
 Q("11", "Do you have functional waste collection containers for non-infectious (general) waste, infectious waste and, sharps waste in close proximity to all waste generation points?", [("No bins or separate sharps disposal",0),("Separate bins present but lids missing or more than 3/4 full; only two bins (instead of three); or bins at some but not all waste generation points",2.5),("Yes",5)], C1, heading="Medical waste management and sewage"),
 Q("12", "Is a functional burial pit/fenced waste dump or municipal pick-up available for disposal of non-infectious (non-hazardous/ general waste)?", [("No pit or other disposal method used",0),("Pit in facility but insufficient dimensions; pits/dumps overfilled or not fenced/locked; or irregular municipal waste pick up",2.5),("Yes",5)], C1),
 Q("13", "Is an incinerator or alternative treatment technology for the treatment of infectious and sharp waste (for example, an autoclave) present (either present on or off site and operated by a licensed waste management service), functional and of a sufficient capacity?", [("No, none present",0),("Present, but not functional",1),("Yes",5)], C1),
 Q("14", "Is a wastewater treatment system (for example, septic tank followed by drainage pit) present (either on or off site) and functioning reliably?", [("No, not present",0),("Yes, but not functioning reliably",2.5),("Yes and functioning reliably",5)], C1),
 Q("15", "Does your health care facility provide a dedicated decontamination area and/or sterile supply department (either present on or off site and operated by a licensed decontamination management service) for the decontamination and sterilization of medical devices and other items/equipment?", [("No, not present",0),("Yes, but not functioning reliably",2.5),("Yes and functioning reliably",5)], C1, heading="Decontamination and sterilization"),
 Q("16", "Do you reliably have sterile and disinfected equipment ready for use?", [("No, available on average < five days per week",0),("Yes, available on average ≥ five days per week or every day, but not of sufficient quantity",2.5),("Yes, available every day and of sufficient quantity",5)], C1),
 Q("17", "Are disposable items available when necessary? (for example, injection safety devices, examination gloves)", [("No, not available",0),("Yes, but only sometimes available",2.5),("Yes, continuously available",5)], C1),
]})
TOOL = {
 "id": "who-ipcaf-2018", "short": "IPCAF", "title": "Infection Prevention and Control Assessment Framework at the Facility Level (IPCAF)",
 "publisher": "World Health Organization", "year": "2018", "ref": "WHO/HIS/SDS/2018.9",
 "kind": "scored", "domain": "Infection prevention and control", "audiences": ["ipc", "admin"],
 "respondent": "Professionals responsible for organizing and implementing IPC activities, ideally completed jointly with senior managers (self-assessment).",
 "licence": {"name": "CC BY-NC-SA 3.0 IGO", "status": "open", "notice": "© World Health Organization 2018. Some rights reserved. This work is available under the CC BY-NC-SA 3.0 IGO licence."},
 "source": {"url": "https://www.who.int/publications/i/item/WHO-HIS-SDS-2018.9", "label": "WHO publication page"},
 "intro": [
   "In general, you should choose only one answer per question (questions marked either “yes/no” or “choose one answer”). Some questions are designed to allow multiple answers. These questions are marked with the note “please tick all that apply”, which enables you to choose all answers that are appropriate to your facility (choose at least one).",
   "In each section (core component), a maximum score of 100 points can be achieved. After you have answered all questions of a component, the score can be calculated by adding the points of every chosen answer. By adding the total scores of all eight components, the overall score is calculated."],
 "sections": CC,
 "scoring": {"type": "sum_bands", "sectionMax": 100, "max": 800, "unit": "IPC level",
   "bands": [{"max": 200, "label": "Inadequate"}, {"max": 400, "label": "Basic"}, {"max": 600, "label": "Intermediate"}, {"max": 800, "label": "Advanced"}],
   "bandRanges": ["0–200", "201–400", "401–600", "601–800"],
   "afterTitle": "3. Review the framework results and develop an action plan",
   "after": "Review the areas identified by this evaluation as requiring improvement in your facility and develop an action plan to address them. To undertake this task, consult the WHO Interim practical manual supporting implementation of the WHO Guidelines on Core Components of Infection Prevention and Control Programmes which will provide you with guidance, templates, tips, and examples from around the world as well as with a list of relevant IPC improvement tools. Keep a copy of this assessment to compare with repeated uses in the future."},
}
