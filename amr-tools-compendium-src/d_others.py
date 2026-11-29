# Remaining interactive tools — transcribed verbatim from the official sources
def yn_items(rows):
    return [{"n": n, "text": t, "mode": "yn", **({"note": note} if note else {}), **({"bullets": b} if b else {})} for (n, t, note, b) in rows]

# ---------- WHO IPC minimum requirements: primary health care (2023) ----------
MR_LINK = "Nurse or doctor (or other health professional) in a ward or within the facility (for example, staff working in clinical services such as intensive care unit or maternal and neonatal care, or water, sanitation and hygiene or occupational health professionals) who has been trained in IPC and links to an IPC focal point/team at a higher level in the organization (for example, IPC focal point/team at the facility or district level). IPC is not the primary assignment of this professional but, among others, he/she may undertake tasks in support to IPC. For example, these may include supporting implementation of IPC practices, providing mentorship to colleagues, monitoring activities, and alerting on possible infectious risks."
MR = {
 "id": "who-ipc-mr-phc-2023", "short": "IPC-MR (Primary care)",
 "title": "Assessment tool on infection prevention and control minimum requirements for primary health care facilities",
 "publisher": "World Health Organization", "year": "2023", "ref": "WHO/UHL/IHS/IPC/2023.2",
 "kind": "yesno", "domain": "Infection prevention and control", "audiences": ["phc", "ipc", "nurse", "prog"],
 "respondent": "The health professional in charge of IPC (that is, the IPC link person or equivalent in a primary care facility) and responsible for organizing and implementing IPC activities at the facility level. Alternatively, this tool may be completed by those who have an understanding and knowledge of the IPC capacity within the facility.",
 "licence": {"name": "CC BY-NC-SA 3.0 IGO", "status": "open", "notice": "WHO/UHL/IHS/IPC/2023.2 – © WHO 2023. Some rights reserved. This work is available under the CC BY-NC-SA 3.0 IGO licence."},
 "source": {"url": "https://www.who.int/publications/i/item/WHO-UHL-IHS-IPC-2023.2", "label": "WHO publication page"},
 "intro": ["This tool is not intended to be used as an audit tool. Its purpose is to help self-assess, plan, organize and implement a facility-based IPC programme according to the WHO minimum requirements.",
           "This tool is structured according to the eight sections reflecting the eight WHO IPC core components and minimum requirements at the primary care facility level, covering a total of 26 indicators. These indicators are based on evidence and expert consensus and have been framed as statements. As these are minimum requirements, the total score will be the sum of all ‘yes’ responses for each core component."],
 "comments": True,
 "sections": [
  {"title": "Core component 1. IPC programme", "items": yn_items([
    ("1", "Is there a trained IPC link person, with dedicated (part-) time available within your primary care facility?", MR_LINK, None),
    ("2", "Is there at least one IPC-trained health and care officer available at the next administrative level (for example, district) to supervise IPC activities in primary care facilities within the area?", None, None)])},
  {"title": "Core component 2. IPC guidelines", "items": yn_items([
    ("1", "Does your facility have locally adapted/developed standard operating procedures (SOPs)/guidelines addressing ALL the following IPC measures:", "A ‘yes’ is defined as having SOPs/guidelines for all of the listed IPC elements. If any one element is not present/available, then this is a ‘no’.",
       ["hand hygiene", "decontamination of medical devices and patient care equipment", "environmental cleaning", "health care waste management", "injection safety", "health and care worker protection and safety", "aseptic technique", "triage of infectious patients", "basic principles of standard and transmission-based precautions?"]),
    ("2", "Are the SOPs/guidelines in your facility based on national or international guidelines (if they exist)?", None, None),
    ("3", "Do you routinely (for example, once per year) monitor the implementation of at least some of the IPC SOPs/guidelines in your facility?", "“Some” is defined as at least two or more IPC SOPs regularly monitored.", None)])},
  {"title": "Core component 3. IPC education and training", "items": yn_items([
    ("1", "Do all new front-line health and care workers receive education and training on IPC SOPs/guidelines upon employment?", None, None),
    ("2", "Do all new cleaning staff receive education and training on IPC SOPs/guidelines upon employment?", None, None),
    ("3", "Are IPC link persons in your primary care facility specifically trained in IPC practices?", None, None),
    ("4", "Are IPC officers at the next administrative level (that is, district level) specifically trained in IPC?", None, None)])},
  {"title": "Core component 4. Health care-associated infection surveillance", "unscored": True,
   "note": "There are no minimum requirements for core component 4. This is not part of the overall score.",
   "items": [{"n": "–", "text": "If health care-associated infection surveillance is performed, is it done according to national or sub-national plans (for example, detection and reporting of reportable diseases and outbreaks affecting the facility catchment area)?", "mode": "yn"}]},
  {"title": "Core component 5. Multimodal strategies for the implementation of IPC interventions", "items": yn_items([
    ("1", "Do you use multimodal strategies to implement IPC interventions (at the very least) to improve ALL the following IPC practices:", "Multimodal strategies comprise measures to support the implementation of IPC improvement interventions and commonly focus on: 1) system change (infrastructure and human resources for IPC); 2) training and education; 3) monitoring and feedback; and 4) communications/reminders.",
       ["hand hygiene", "safe injection practices", "decontamination of medical instruments and devices", "environmental cleaning?"])])},
  {"title": "Core component 6. Monitoring/audit of IPC practices and feedback", "items": yn_items([
    ("1", "Is there a monitoring system for IPC infrastructure indicators (for example, soap or alcohol-based handrub product consumption) in your primary care facility?", None, None),
    ("2", "Is there a monitoring system for IPC process indicators (for example, compliance with hand hygiene or injection safety standard practices) in place in your primary care facility?", None, None)])},
  {"title": "Core component 7. Workload, staffing and bed occupancy", "note": "Particularly for these questions, the IPC team may need to consult with other relevant teams in the facility to be able to respond to questions accordingly.", "items": yn_items([
    ("1", "Are there systems in place to reduce overcrowding according to existing SOPs/guidelines?", "Examples include a system for patient flow, a triage system including a referral system, and a system for the management of consultations.", None),
    ("2", "Are staffing levels assessed in your facility to ensure that they are appropriate according to patient workload, using WHO and/or national tools (national norms on patient/staff ratio)?", None, None),
    ("3", "Is a system in place in your facility to improve staffing levels when staffing they are considered to be too low according to the assessment?", "‘Too low’ is defined as per the tool used to assess staffing levels in core component 7, question 2.", None)])},
  {"title": "Core component 8. Built environment, materials and equipment for IPC at the facility level", "items": yn_items([
    ("1", "Are water services available from a source on the premises at all times and of sufficient quantity for basic IPC activities according to national guidelines?", "Examples include drinking, hand washing, personal hygiene, medical activities, sterilization, decontamination, cleaning and laundry.", None),
    ("2", "Are functioning hand hygiene stations (that is, alcohol-based hand rub solution or soap and water and clean single-use towels) available at ALL points of care?", None, None),
    ("3", "Are there a minimum of two functional, improved sanitation facilities available on-site, one for patients and one for staff?", None, None),
    ("4", "Is there energy/power supply available at least during working hours for all critical uses (for example, electronic medical devices, general lighting of areas where health care procedures are performed and lighting of toilet facilities and showers, pumping and treating water, sterilization and decontamination, incineration or alternative treatment technologies)?", None, None),
    ("5", "Is environmental ventilation (natural or mechanical) present and functioning (well maintained) as intended in patient care areas?", None, None),
    ("6", "Are there materials for cleaning (for example, detergent, mops, buckets, etc.), available at ALL times?", None, None),
    ("7", "Is there a space or rooms for cohorting/physical separation of patients with similar pathogens or syndromes if temporarily needed (for example, tuberculosis, measles, cholera, viral hemorrhagic fevers (Ebola virus disease, Marburg virus disease, severe acute respiratory syndrome)?", "Cohorting strategies should be based on a risk assessment conducted by the IPC team.", None),
    ("8", "Is personal protective equipment available at ALL times and in sufficient quantity for appropriate use for both standard and transmission-based precautions for all health and care workers?", "Personal protective equipment: medical non-sterile and surgical sterile gloves, surgical masks, goggles or face shields and gowns are considered as essential personal protective equipment. Respirators and aprons should also be available in adequate quantities in all facilities for use when necessary.", None),
    ("9", "Do you have functional waste collection containers for non-infectious (general) waste, infectious waste, and sharps waste in close proximity to all waste generation points?", "Waste containers should be placed within visible, easy to reach areas.", None),
    ("10", "Does your health facility provide a dedicated decontamination area and/or sterile supply department (either present on- or off-site and operated by a licensed decontamination management service) for the decontamination and sterilization of medical devices and other items and or equipment?", None, None),
    ("11", "Do you have sterile and/or disinfected equipment ready for use and available?", "Sterilized or disinfected according to quality standards.", None)])},
 ],
 "scoring": {"type": "yes_count", "max": 26,
   "met": "A total score of 26 (100%) means you have achieved the minimum requirements for IPC at the primary care level.",
   "notMet": "If your score is less, this means you have not achieved all the minimum requirements.",
   "after": "Review the areas identified by this evaluation as requiring improvement in your facility and develop an action plan to address them. To undertake this task, consult the WHO Strengthening IPC in primary care manual, which will provide you with guidance, templates, tips and examples from around the world, as well as with a list of relevant IPC improvement tools. Keep a copy of this assessment to compare with repeated uses in the future."},
}

# ---------- WHO AMS toolkit (2019): national and facility core element checklists ----------
FU = {"yes": ["Is it fully implemented?", "Is it partially implemented?"], "no": ["Is this a priority for the short term?", "Is this a priority for the medium or long term?"]}
def ce(n, title, desc, adv=False, bullets=None):
    d = {"n": n, "title": title, "text": desc, "mode": "ce", "tag": "Advanced" if adv else "Basic"}
    if bullets: d["bullets"] = bullets
    return d
AMS_NAT = {
 "id": "who-ams-national-2019", "short": "AMS core elements (National)",
 "title": "Checklist of essential national core elements for AMS programmes in LMICs",
 "publisher": "World Health Organization", "year": "2019", "ref": "Antimicrobial stewardship programmes in health-care facilities in low- and middle-income countries: a WHO practical toolkit, Table 2 (ISBN 978-92-4-151548-1)",
 "kind": "core", "domain": "Antimicrobial stewardship", "audiences": ["prog", "admin", "ams"],
 "respondent": "Key audience: national (state/regional) AMS focal points and multisectoral coordination groups. “National” can be substituted by “state” or “region” depending on the context.",
 "licence": {"name": "CC BY-NC-SA 3.0 IGO", "status": "open", "notice": "© World Health Organization 2019. Some rights reserved. This work is available under the Creative Commons Attribution-NonCommercial-ShareAlike 3.0 IGO licence (CC BY-NC-SA 3.0 IGO)."},
 "source": {"url": "https://www.who.int/publications/i/item/9789241515481", "label": "WHO publication page"},
 "intro": ["Checklist of essential national* core elements for AMS programmes in LMICs – basic (light grey) and advanced (dark grey) core elements",
           "* “National” can be substituted by “state” or “region” depending on the context.",
           {"app": "The source shades basic elements light grey and advanced elements dark grey; here they carry a Basic or Advanced tag. The follow-up questions after Yes/No come from the toolkit's guide to navigating the national core elements checklist (Figure 3)."}],
 "followups": FU,
 "sections": [
  {"title": "1. National plan and strategies", "items": [
    ce("1", "National action plan on AMR that states AMS is a priority", "The government endorses a national action plan on AMR explicitly stating that AMS is a national priority."),
    ce("2", "Dedicated funding for the national action plan on AMR", "The national action plan on AMR has been costed and includes national activities for implementing AMS activities in the short to medium term (1–3 years) and/or long term (5 years)."),
    ce("3", "Technical working group on AMS established with clear terms of reference", "The national multisectoral coordination group has established a TWG or subcommittee on AMS that includes at least one ministry of health focal point and is linked to the AMC and AMR surveillance and IPC technical working groups. For sample terms of reference, see Annex I."),
    ce("4", "National AMS implementation plan or policy endorsement", "An achievable national implementation plan for AMS with defined goals, outcomes, timelines, structures (national and hospital core elements) and responsibilities has been developed. It is linked to the national IPC plan or policy if it exists and is integrated into the government’s annual action plan as appropriate."),
    ce("5", "Monitoring and evaluation mechanism in place for the national action plan on AMR", "A mechanism is in place to monitor and evaluate progress on implementing the national action plan on AMR with the explicit inclusion of AMS and IPC activities.", adv=True)]},
  {"title": "2. Regulation and guidelines", "items": [
    ce("6", "Integration of the AWaRe classification of antibiotics in the national EML and formulary", "Develop or review and adapt the antibiotics contained in the national EML and the national formulary with reference to the WHO EML AWaRe groups of antibiotics and outline AMS strategies for each group."),
    ce("7", "Up-to-date clinical guidelines that include AMS principles and integrate the AWaRe classification of antibiotics", "The government endorses and makes available up-to-date standard treatment guidelines for infection management, based on national susceptibility surveillance data (where possible) to assist with antibiotic selection for common clinical conditions. These guidelines should be based on and explicitly include stewardship principles. Incorporate the WHO EML AWaRe classification of antibiotics into the next update of the guidelines. Where guidelines exist, a first step is to review them and to identify missing guidelines with an initial focus on empirical treatment. Where guidelines do not exist, the government provides human and financial resources to support the development of such national standard treatment guidelines and their dissemination as a priority activity. Coherence between guidelines and EMLs should be ensured."),
    ce("8", "Regulations on fixed-dose combinations of antibiotics", "The government puts in place regulations that ban fixed-dose antibiotic combinations not approved by national or international guidelines."),
    ce("9a", "Regulations on prescription-only sale of antibiotics", "The government puts in place legislation or regulations that require antibiotics to be dispensed only on prescription by a qualified health-care professional (where access to health care is not an issue)."),
    ce("9b", "Regulation and enforcement of prescription-only dispensing of antibiotics", "Legislation or regulation is actively implemented and enforced that requires antibiotics to be dispensed only on prescription by a qualified health-care professional (where access to health care is not an issue).", adv=True),
    ce("10", "Measures in place to ensure continued availability of quality-assured antibiotics", "The government acts to ensure that available antibiotics are of suitable quality and that substandard or falsified drugs are not being sold."),
    ce("11", "Measures in place to ensure affordability of essential antibiotics", "The government acts to ensure that antibiotics are made available in suitable dosages (including paediatric formulations when appropriate) at a reasonable price to the public.")]},
  {"title": "3. Awareness, training and education", "items": [
    ce("12", "Regular public antibiotic awareness campaigns", "Antibiotic awareness campaigns such as World Antibiotic Awareness Week and other targeted campaigns are regularly organized to address specific national or local issues and communities."),
    ce("13", "Education in schools on basic infection principles", "The government ensures that schools provide education on basic IPC principles, including hand hygiene."),
    ce("14", "Training on AMS competencies for AMS team members", "The government and/or health-care facilities facilitate access to in-service training in antimicrobial prescribing and stewardship for AMS team members in facilities. Use existing core competencies and set standards or adapt curricula."),
    ce("15", "Education and training for all health-care professionals on AMS", "The government and/or other relevant bodies (e.g. professional societies) facilitate access to and/or support pre- and in-service training on how to optimize antibiotic prescribing, dispensing and administration for all relevant health-care professional groups (e.g. doctors, pharmacists, nurses). Use existing core competencies and set standards or adapt curricula (e.g. adaptation of the WHO core competencies and the AMR education and training curriculum guide)."),
    ce("16", "Incentives to support implementation of AMS programmes in all health-care facilities, including staffing standards, training and accreditation", "The government sets staffing standards for the AMS programme, makes implementation of AMS programmes in all facilities (public and private) a requirement, ensures that the health-care facility core elements (detailed in Chapter 3) are in place (e.g. by requiring certification/accreditation) and sets criteria to secure specific government funding for AMS in all facilities.", adv=True)]},
  {"title": "4. Supporting technologies and data", "items": [
    ce("17", "National surveillance system on AMC in place", "The government supports programmes to compile and analyse appropriate data on the quantity and types of antibiotics purchased or distributed in the country (distinguishing between the health-care facility and community sector, if possible), following the WHO methodology on surveillance of AMC."),
    ce("18", "National surveillance system on AMR in place with laboratory capacity to guide optimal use of antibiotics in clinical practice and update clinical guidelines", "Laboratory capacity is in place at the health-care facility or off-site (reference laboratory) to identify pathogens and their antibiotic susceptibility, to guide optimal use of antibiotics in clinical practice and to update guidelines. The laboratory further supports identification of key pathogens or syndromes to target AMS interventions. The government supports programmes to collate, compile and compare data from different facilities to identify trends over time and possibly to identify facilities that are outliers and might warrant investigation and assistance."),
    ce("19", "Diagnostic tests available and capacity building undertaken to optimize antibiotic use", "Governments are encouraged to procure and promote the use of relevant diagnostic tests to optimize antibiotic use. The government acts to ensure that relevant and essential investigations (e.g. biology, microbiology, imaging) are available for all health-care facilities (either on-site, or with available access off-site).", adv=True)]},
 ],
 "scoring": {"type": "core"},
}
AMS_FAC = {
 "id": "who-ams-facility-2019", "short": "AMS core elements (Facility)",
 "title": "Checklist of essential health-care facility core elements for AMS programmes in LMICs",
 "publisher": "World Health Organization", "year": "2019", "ref": "Antimicrobial stewardship programmes in health-care facilities in low- and middle-income countries: a WHO practical toolkit, Table 4 (ISBN 978-92-4-151548-1)",
 "kind": "core", "domain": "Antimicrobial stewardship", "audiences": ["ams", "admin", "doctor", "pharm", "lab", "nurse"],
 "respondent": "Key audience: Health-care facility leadership, AMS committee and/or AMS team.",
 "licence": AMS_NAT["licence"], "source": AMS_NAT["source"],
 "intro": ["Checklist of essential health-care facility core elements for AMS programmes in LMICs – basic (light grey) and advanced (dark grey) core elements",
           {"app": "The source shades basic elements light grey and advanced elements dark grey; here they carry a Basic or Advanced tag. The follow-up questions after Yes/No come from the toolkit's guide to navigating the health-care facility core elements checklist (Figure 5)."},
           "For a small facility, it may be necessary to collaborate with other health-care facilities to put certain core elements in place, e.g. AMS expertise, education and training, standard treatment guidelines and AMC surveillance."],
 "followups": {"yes": FU["yes"], "no": FU["no"]},
 "sections": [
  {"title": "1. Leadership commitment", "items": [
    ce("1", "AMS identified as a priority for health-care facility management", "The facility management has formally identified AMS as a priority objective for the facility and included it in its key performance indicators. Financial and human resources have been allocated for AMS activities."),
    ce("2", "Health-care facility AMS action plan endorsed that prioritizes activities and measures progress and accountability", "A health-care facility AMS action plan is endorsed that prioritizes activities and measures progress and accountability for ensuring appropriate antibiotic use, based on existing national or international guidelines and/or an existing national strategy. The AMS action plan is updated regularly as required."),
    ce("3", "Dedicated financial support for the health-care facility AMS action plan", "There is dedicated, sustainable and budgeted financial support for AMS activities in the action plan (e.g. support for salary, training and information technology (IT) support).")]},
  {"title": "2. Accountability and responsibilities", "items": [
    ce("4", "Multidisciplinary AMS leadership committee in place with clear terms of reference", "This AMS committee can be either stand-alone or embedded in another existing committee structure (e.g. drug and therapeutics committee, pharmacy committee, infection control committee, patient safety committee). If embedded in another committee, AMS must be a standing item on the committee’s agenda. The AMS committee is explicitly in charge of setting and coordinating the AMS programme/strategy according to its terms of reference."),
    ce("5", "Dedicated AMS leader/champion identified for the health-care facility", "A health-care professional has been identified as a leader/champion for AMS activities at the facility and is responsible for leading the AMS team in implementing the AMS programme."),
    ce("6", "Multidisciplinary AMS team with terms of reference", "An AMS team of multidisciplinary health-care professionals who will implement the day-to-day AMS activities in the health-care facility. In resource-limited settings or small facilities it is often difficult to have an AMS team, and an AMS champion can be identified instead. The composition of the AMS team is flexible and should be based on existing recommendations and adapted to the local context:",
       bullets=["option 1: >2 health-care professionals constituting a multidisciplinary team (e.g. tertiary hospitals);", "option 2: a prescriber and a nurse or pharmacist (e.g. secondary or small hospitals); or", "option 3: an AMS champion, e.g. a physician, nurse or pharmacist leading the stewardship programme, with access to expert advice."]),
    ce("7", "Other health professionals identified and involved in AMS activities", "Other health-care professionals apart from the AMS team (e.g. from the ICU, internal medicine and surgery, health informatics, or pharmacy or nursing personnel) participate in AMS activities based on the priorities of the health-care facility AMS action plan."),
    ce("8", "Clearly defined collaboration between the AMS and IPC programmes", "A document clearly specifies the process of collaboration between the AMS team/committee and the IPC programme and/or committee. In many low-resource settings the IPC and AMS committees may be merged into one."),
    ce("9a", "Regular (descriptive) activity reports on the implementation of the AMS programme", "Regular activity reports are produced and disseminated to health-care facility personnel and regional/national AMS TWGs. These reports include data on antibiotic use/consumption and describe the interventions implemented by the AMS team."),
    ce("9b", "Regular activity reports (status and outcomes) on the implementation of the AMS programme", "Regular activity reports are produced and disseminated to health-care facility personnel and regional/national AMS TWGs with timelines for measurable short- and long-term targets/goals, based on analysis of local antibiotic use and evaluation of the impact of stewardship interventions.", adv=True)]},
  {"title": "3. AMS actions", "items": [
    ce("10", "Up-to-date standard treatment guidelines", "The health-care facility has available, up-to-date recommendations for infection management based on international/national evidence-based guidelines and local/national susceptibility patterns (where possible), to assist with antibiotic selection for common clinical conditions (indication, agent, dose, route, interval, duration). A process is in place for regular review and updating of the guidelines based on new evidence or other external input."),
    ce("11", "Regular AMS team review/audit of specified antibiotic therapy or clinical conditions at the health-care facility", "Depending on available resources, this can be conducted by prioritizing wards or specific patient conditions."),
    ce("12", "Advice/feedback from AMS team members is easily accessible/available to all prescribers", "This can be achieved through various methods, including facility ward rounds, bedside consultations and dedicated telephone lines."),
    ce("13", "The AMS team conducts regular ward rounds and other AMS interventions in select health-care facility departments", "The AMS team conducts regular ward rounds (in one or more wards) and other AMS interventions in select facility departments (one or more) identified in the health-care facility AMS action plan."),
    ce("14a", "Health-care facility formulary with a list of approved antibiotics", "The health-care facility has a formulary with a list of approved antibiotics that may be based on national recommendations or the WHO EML."),
    ce("14b", "Health-care facility formulary with a list of restricted antibiotics", "The health-care facility has a formulary with a list of antibiotics approved for use in the facility and specifies a list of restricted antibiotics that require approval by the designated AMS team member (or infectious disease physician if available, physician or AMS champion) when used and/or are only permitted for specific conditions, e.g. the WATCH and RESERVE groups of antibiotics.", adv=True),
    ce("15", "Laboratory and imaging services accessible to support AMS interventions", "The health-care facility has access to (on-site or off-site) laboratory and imaging services, and to timely, quality-assured results to support diagnosis of the most common infections.", adv=True),
    ce("16", "Health-care facility access to IT services to support AMS activities", "The specific requirements need to be defined at local/regional/national level. This could include, for example, measurement of antibiotic use."),
    ce("17a", "Standardized facility prescription chart and medical records", "The health-care facility ensures the availability and use of standardized prescription charts, medical records and transfer notes."),
    ce("17b", "Health-care facility policy for documenting prescribed medicines", "The health-care facility has a written policy that requires prescribers to clearly document the indication and antibiotics prescribed (agent, dose, route, interval, duration and review dates) in the prescription chart, medical record and transfer notes to other health-care institutions.")]},
  {"title": "4. Education and training", "items": [
    ce("18", "Basic training in optimal antibiotic use for health-care professionals", "The health-care facility offers basic induction training (e.g. sensitization on AMR and use of standard treatment guidelines) to staff on how to optimize antibiotic prescribing, dispensing and administration."),
    ce("19", "Continued training in optimal antibiotic use for health-care professionals", "The health-care facility offers continued educational resources (e.g. regular training on infection management) to train staff on how to optimize antibiotic prescribing, dispensing and administration."),
    ce("20", "Initial and regular training of the AMS team in infection management", "The health-care facility offers initial and regular training of the AMS team in infection management (diagnosis, prevention and treatment) and AMS. This training is usually not offered at the facility level, but is likely to be available at the regional, national or international level. The facility should, however, ensure that members of the AMS team are adequately trained, according to local/national requirements.")]},
  {"title": "5. Monitoring and surveillance", "items": [
    ce("21", "Monitoring appropriateness of antibiotic use at the unit and/or facility-wide level through audits or PPSs", "The AMS team undertakes audits or PPSs, at the unit and/or health-care facility level, to assess the appropriateness of infection management and antibiotic prescription (e.g. indication, agent, dose and duration of antibiotic therapy in specific infectious conditions such as pneumonia or surgical prophylaxis) according to policy/guidance."),
    ce("22", "Monitoring quantity and types of antibiotic use (purchased/prescribed/dispensed) at the unit and/or facility-wide level", "In collaboration with the facility pharmacy, the AMS team monitors the quantity and types of antibiotic use (purchased/prescribed/dispensed) at the unit and/or health-care-facility level."),
    ce("23", "Monitoring of antibiotic susceptibility and resistance rates for a range of key indicator bacteria", "The AMS team monitors antibiotic susceptibility and resistance rates for a range of key indicator bacteria at the health-care facility-wide level, in alignment with national and/or international surveillance systems (e.g. GLASS)."),
    ce("24", "Monitoring compliance of AMS interventions by the AMS committee", "The AMS committee monitors compliance with one or more of the specific interventions put in place by the AMS team (e.g. indication captured in the medical record for all patients on antibiotics).")]},
  {"title": "6. Reporting and feedback", "items": [
    ce("25", "Regular evaluation and sharing of health-care facility data on antibiotic use with prescribers", "Health-care-facility reports on the quantity of antibiotics purchased/prescribed/dispensed are reviewed and analysed, and key findings are shared with prescribers along with specific action points."),
    ce("26", "Regular evaluation and sharing of health-care facility resistance rates with prescribers", "The facility reports on antibiotic susceptibility rates are reviewed, and analyses and key findings are shared with prescribers along with specific action points."),
    ce("27", "Evaluation of appropriateness of data on antibiotic use is shared with prescribers", "Findings from audits/reviews of the quality/appropriateness of antibiotic use are communicated directly to prescribers along with specific action points."),
    ce("28", "Health-care facility antibiogram for key antibiotics informed by data on antibiotic use and resistance", "The health-care facility aggregate antibiogram is developed and regularly updated based on a review and analysis of facility antibiotic use and antibiotic-resistant bacteria. The antibiogram may help to inform updates of clinical guidelines.")]},
 ],
 "footnote": "In resource-limited settings, the functions of the AMS committee and AMS team may fall under the same team.",
 "scoring": {"type": "core"},
}

# ---------- WHO Surgical Safety Checklist (2009) ----------
def tk(n, t): return {"n": n, "text": t, "mode": "tick"}
def ch(n, t, opts): return {"n": n, "text": t, "mode": "one", "opts": [{"t": o} for o in opts]}
SSC = {
 "id": "who-ssc-2009", "short": "Surgical Safety Checklist", "title": "Surgical Safety Checklist",
 "publisher": "World Health Organization (Patient Safety)", "year": "2009", "ref": "Revised 1 / 2009",
 "kind": "checklist", "domain": "Surgical safety (includes antibiotic prophylaxis)", "audiences": ["surg", "nurse", "doctor", "ipc"],
 "respondent": "The operating team, led by a checklist coordinator, at the three phases of an operation.",
 "licence": {"name": "© World Health Organization 2009", "status": "permitted", "notice": "© World Health Organization 2009. Reproduced with permission of the World Health Organization. WHO notes on the checklist that it is not meant to be comprehensive and encourages additions and modifications to fit local practice."},
 "source": {"url": "https://www.who.int/teams/integrated-health-services/patient-safety/research/safe-surgery", "label": "WHO Safe Surgery"},
 "intro": ["This checklist is not intended to be comprehensive.", "Additions and modifications to fit local practice are encouraged."],
 "sections": [
  {"title": "Before induction of anaesthesia", "sub": "(with at least nurse and anaesthetist)", "items": [
    ch("1", "Has the patient confirmed his/her identity, site, procedure, and consent?", ["Yes"]),
    ch("2", "Is the site marked?", ["Yes", "Not applicable"]),
    ch("3", "Is the anaesthesia machine and medication check complete?", ["Yes"]),
    ch("4", "Is the pulse oximeter on the patient and functioning?", ["Yes"]),
    {**ch("5", "Known allergy?", ["No", "Yes"]), "heading": "Does the patient have a:"},
    ch("6", "Difficult airway or aspiration risk?", ["No", "Yes, and equipment/assistance available"]),
    ch("7", "Risk of >500ml blood loss (7ml/kg in children)?", ["No", "Yes, and two IVs/central access and fluids planned"])]},
  {"title": "Before skin incision", "sub": "(with nurse, anaesthetist and surgeon)", "items": [
    tk("8", "Confirm all team members have introduced themselves by name and role."),
    tk("9", "Confirm the patient’s name, procedure, and where the incision will be made."),
    {**ch("10", "Has antibiotic prophylaxis been given within the last 60 minutes?", ["Yes", "Not applicable"]), "highlight": True},
    {**tk("11a", "What are the critical or non-routine steps?"), "heading": "Anticipated Critical Events — To Surgeon:"},
    tk("11b", "How long will the case take?"),
    tk("11c", "What is the anticipated blood loss?"),
    {**tk("12", "Are there any patient-specific concerns?"), "heading": "To Anaesthetist:"},
    {**tk("13a", "Has sterility (including indicator results) been confirmed?"), "heading": "To Nursing Team:"},
    tk("13b", "Are there equipment issues or any concerns?"),
    ch("14", "Is essential imaging displayed?", ["Yes", "Not applicable"])]},
  {"title": "Before patient leaves operating room", "sub": "(with nurse, anaesthetist and surgeon)", "items": [
    {**tk("15", "The name of the procedure"), "heading": "Nurse Verbally Confirms:"},
    tk("16", "Completion of instrument, sponge and needle counts"),
    tk("17", "Specimen labelling (read specimen labels aloud, including patient name)"),
    tk("18", "Whether there are any equipment problems to be addressed"),
    {**tk("19", "What are the key concerns for recovery and management of this patient?"), "heading": "To Surgeon, Anaesthetist and Nurse:"}]},
 ],
 "scoring": {"type": "tally"},
}

# ---------- UKHSA Start smart then focus: secondary care prescriber's checklist (2023) ----------
SSTF = {
 "id": "ukhsa-sstf-2023", "short": "Start smart then focus", "title": "‘Start smart then focus’ secondary care prescriber’s checklist",
 "publisher": "UK Health Security Agency", "year": "2023", "ref": "GOV.UK collection 'Antimicrobial stewardship: start smart then focus', updated 12 September 2023",
 "kind": "checklist", "domain": "Antimicrobial prescribing", "audiences": ["doctor", "pharm", "ams", "nurse"],
 "respondent": "Prescribers in secondary (hospital) care, for each patient started on antimicrobials.",
 "licence": {"name": "Open Government Licence v3.0", "status": "open", "notice": "Contains public sector information licensed under the Open Government Licence v3.0 (UK Health Security Agency)."},
 "source": {"url": "https://www.gov.uk/government/publications/antimicrobial-stewardship-start-smart-then-focus", "label": "GOV.UK publication page"},
 "intro": ["Prescribing antimicrobials", "HANDLE WITH CARE", "Overuse and incorrect use drives resistance"],
 "sections": [
  {"title": "Start smart:", "items": [tk(str(i+1), t) for i, t in enumerate([
    "Assess patient for clear evidence of infection",
    "Perform a comprehensive patient risk assessment",
    "Obtain appropriate specimens for culture",
    "Follow local guidelines for ordering appropriate laboratory investigations",
    "Implement any required source control interventions",
    "Initiate prompt antimicrobial treatment for patients with severe sepsis or life-threatening infections based on local guidelines",
    "Comply with local antimicrobial prescribing guidance informed by local resistance patterns or national guidance (as appropriate)",
    "Take a detailed drug allergy history, document and consider de-labelling allergies where appropriate",
    "Avoid indiscriminate use of broad-spectrum antimicrobials",
    "For surgical prophylaxis – prescribe single-dose antimicrobials where single-dose antimicrobials have shown to be effective",
    "Document evidence of infection, working diagnosis (and disease severity), drug name, dose, formulation and route on the prescription chart and in the clinical notes",
    "Consider using the ‘Antibiotic Review Kit (ARK) Decision Aids’ to categorise prescribing for possible or probable infection",
    "Include treatment duration where possible or specify a review date",
    "Record a clear clinical plan for patient management",
    "If clinically essential to consider medical prophylaxis with antimicrobials, document clearly the indication and plan for review"])]},
  {"title": "Then focus:", "note": "Within 48 to 72 hours, review and revise the clinical diagnosis and the continuing need for antimicrobials and document a clear plan of action from the antimicrobial review outcomes.",
   "items": [{**tk("C", "Cease antimicrobial prescription if there is no evidence of infection"), "heading": "The 5 antimicrobial review outcomes (CARES) are to:"},
     tk("A", "Amend antimicrobials – ideally to a narrower spectrum agent – or broader if required"),
     tk("R", "Refer to non-ward-based antimicrobial therapy services for appropriate patients if available"),
     tk("E", "Extend antimicrobial prescription and document next review date or stop date"),
     tk("S", "Switch antimicrobials from intravenous to oral according to national IVOS (intravenous to oral switch) criteria")]},
 ],
 "fields": "patient",
 "scoring": {"type": "tally"},
}

# ---------- AHRQ Four Moments of Antibiotic Decision Making (2019) ----------
FOUR = {
 "id": "ahrq-four-moments-2019", "short": "Four Moments", "title": "The Four Moments of Antibiotic Decision Making",
 "publisher": "Agency for Healthcare Research and Quality (AHRQ)", "year": "2019", "ref": "AHRQ Pub. No. 17(20)-0028-EF, November 2019",
 "kind": "prompt", "domain": "Antimicrobial prescribing", "audiences": ["doctor", "pharm", "nurse", "ams", "edu"],
 "respondent": "Prescribers, at each decision point in a patient's antibiotic course.",
 "licence": {"name": "US Government work (public domain)", "status": "open", "notice": "Produced by the Agency for Healthcare Research and Quality (US Department of Health and Human Services), a US federal agency."},
 "source": {"url": "https://www.ahrq.gov/antibiotic-use/acute-care/four-moments/index.html", "label": "AHRQ Four Moments page"},
 "intro": ["These are the Four Moments of Antibiotic Decision Making. This framework is applied throughout the AHRQ Safety Program for Improving Antibiotic Use to ensure we are optimizing antibiotic prescribing with a structured approach, particularly when we discuss best practices in the diagnosis and treatment of specific infectious syndromes."],
 "sections": [
  {"title": "Moment 1", "note": "Moment 1 occurs at the time that initiation of antibiotic therapy is being considered. The prescriber should ask, “Does my patient have an infection that requires antibiotics?” Some patients may have a very low risk of having an infectious cause of their symptoms and others may not need antibiotics immediately.",
   "items": [{"n": "1", "text": "Does my patient have an infection that requires antibiotics?", "mode": "prompt"}]},
  {"title": "Moment 2", "note": "Moment 2 occurs at the time that the decision has been made to start antibiotics. The prescriber should ask, “Have I ordered appropriate cultures before starting antibiotics? What empiric therapy should I initiate?” Empiric therapy should be based on what organisms are likely to cause the suspected infectious process, the severity of illness, and characteristics of the host. Ideally, guidelines for empiric therapy for different infectious processes will have been developed by the antibiotic stewardship team in collaboration with prescribers.",
   "items": [{"n": "2a", "text": "Have I ordered appropriate cultures before starting antibiotics?", "mode": "prompt"}, {"n": "2b", "text": "What empiric therapy should I initiate?", "mode": "prompt", "free": True}]},
  {"title": "Moment 3", "note": "Moment 3 occurs on every subsequent day of antibiotic therapy. Ask three questions, “Can I stop antibiotics? Can I narrow therapy? Can I change from intravenous to oral therapy?”",
   "items": [{"n": "3a", "text": "Can I stop antibiotics?", "mode": "prompt"}, {"n": "3b", "text": "Can I narrow therapy?", "mode": "prompt"}, {"n": "3c", "text": "Can I change from intravenous to oral therapy?", "mode": "prompt"}]},
  {"title": "Moment 4", "note": "Moment 4 should occur as soon as it is clear what infectious process is being treated and the patient is demonstrating a response to therapy. The prescriber should ask, “What duration of antibiotic therapy is needed for my patient’s diagnosis?”",
   "items": [{"n": "4", "text": "What duration of antibiotic therapy is needed for my patient’s diagnosis?", "mode": "prompt", "free": True}]},
 ],
 "fields": "patient",
 "scoring": {"type": "none"},
}

# ---------- NCDC National IPC Guidelines (2020): care bundles ----------
NCDC_LIC = {"name": "© Ministry of Health and Family Welfare, 2020", "status": "permitted", "notice": "© Ministry of Health and Family Welfare, Government of India, 2020. Reproduced with permission of the Ministry of Health and Family Welfare, Government of India."}
NCDC_SRC = {"url": "https://ncdc.mohfw.gov.in/uploads/pdf/amr19.pdf", "label": "NCDC guideline PDF"}
def b(n, t, subs=None):
    d = {"n": n, "text": t, "mode": "ynna"}
    if subs: d["bullets"] = subs
    return d
VAP = {"id": "ncdc-bundle-vap-2020", "short": "VAP bundle (NCDC)", "title": "Bundle of care for prevention of VAP",
 "publisher": "National Centre for Disease Control (MoHFW, Government of India)", "year": "2020", "ref": "National Guidelines for IPC in Healthcare Facilities, Chapter 6",
 "kind": "bundle", "domain": "Device-associated infection prevention", "audiences": ["nurse", "ipc", "doctor"],
 "respondent": "ICU nurses, physicians or IPC staff auditing a ventilated patient.", "licence": NCDC_LIC, "source": NCDC_SRC,
 "intro": ["A care bundle identifies a set of key interventions deriving from evidence-based guidelines that, when implemented, are expected to improve health outcomes of patients. The aim of care bundles is to improve health outcomes by facilitating and promoting changes in patient care and encouraging compliance to guidelines."],
 "sections": [{"title": "Bundle of care for prevention of VAP", "items": [
   b("1", "Elevation of the head of the bed between 30 and 45 degrees"), b("2", "Peptic ulcer disease prophylaxis"),
   b("3", "Deep venous thrombosis (DVT) prophylaxis unless contraindicated"), b("4", "Daily mouth care with chlorhexidine")]}],
 "fields": "patient", "scoring": {"type": "tally"}}
CLABSI = {"id": "ncdc-bundle-clabsi-2020", "short": "CLABSI bundles (NCDC)", "title": "Bundle of care for prevention of CLABSI",
 "publisher": VAP["publisher"], "year": "2020", "ref": VAP["ref"], "kind": "bundle", "domain": "Device-associated infection prevention", "audiences": ["nurse", "ipc", "doctor"],
 "respondent": "Staff inserting or maintaining a central line, or IPC staff auditing it.", "licence": NCDC_LIC, "source": NCDC_SRC, "intro": VAP["intro"],
 "sections": [
  {"title": "Insertion bundle", "items": [
    b("1", "Maximal sterile barrier precautions (surgical mask, sterile gloves, cap, sterile gown, and large sterile drape)."),
    b("2", "Skin cleaning with alcohol-based chlorhexidine (rather than iodine)."),
    b("3", "Avoidance of the femoral vein for central venous access in adult patients; use of subclavian rather than jugular veins."),
    b("4", "Dedicated staff for central line insertion and competency training/ assessment."),
    b("5", "Standardized insertion packs."),
    b("6", "Availability of insertion guidelines (including indications for central line use) and use of checklists with trained observers."),
    b("7", "Use of ultrasound guidance for insertion of internal jugular lines.")]},
  {"title": "Maintenance bundle", "items": [
    b("1", "Daily review of central line necessity"), b("2", "Prompt removal of unnecessary lines"),
    b("3", "Disinfection before manipulation of the line"), b("4", "Daily chlorhexidine washes (in ICU, patients >2 months)"),
    b("5", "Disinfect catheter hubs, ports, connectors, etc. before using the catheter"),
    b("6", "Change dressings and disinfect site with alcohol-based chlorhexidine every 5–7 days (change earlier if soiled)")]}],
 "fields": "patient", "scoring": {"type": "tally"}}
CAUTI = {"id": "ncdc-bundle-cauti-2020", "short": "CAUTI bundles (NCDC)", "title": "Bundle of care for prevention of CAUTI",
 "publisher": VAP["publisher"], "year": "2020", "ref": VAP["ref"], "kind": "bundle", "domain": "Device-associated infection prevention", "audiences": ["nurse", "ipc", "doctor"],
 "respondent": "Staff inserting or maintaining a urinary catheter, or IPC staff auditing it.", "licence": NCDC_LIC, "source": NCDC_SRC, "intro": VAP["intro"],
 "sections": [
  {"title": "CAUTI insertion bundle", "items": [
    b("1", "Verification of need prior to insertion", ["Urinary retention/obstruction", "Severely ill/ immobility", "Lack bladder control", "Patient request/ end of life", "Perioperative – selected surgical procedure", "Assisting with pressure ulcer healing for incontinent patients"]),
    b("2", "Insert urinary catheter using aseptic technique", ["Hand hygiene", "Catheter insertion kit with sterile gloves, drape, cleaning supplies", "Sterile lubricant", "Sterile urinary catheter attached to a drainage bag"]),
    b("3", "Maintain urinary catheter based on recommended guidelines", ["Secure catheter to prevent irritation of the urethra", "Maintain an unobstructed flow", "Maintain the drainage bag below the level of the bladder and off the floor", "Perform hand hygiene before and after each patient contact", "Provide individual labelled collection container at the bedside", "Review urinary catheter necessity daily, remove catheter promptly when not needed"])]},
  {"title": "CAUTI maintenance bundle", "items": [
    b("1", "Daily documented assessment of need"), b("2", "Catheter secured – device to secure catheter in place"),
    b("3", "Hand hygiene performed for patient contact"), b("4", "Daily meatal hygiene performed with soap and water"),
    b("5", "Drainage bag emptied using a clean container"), b("6", "Unobstructed flow maintained")]}],
 "fields": "patient", "scoring": {"type": "tally"}}

# ---------- Hand hygiene observation form + basic compliance calculation (WHO 2009; NCDC 2020 Annex 3) ----------
HHOBS = {
 "id": "who-ncdc-hh-observation", "short": "Hand hygiene observation (5 Moments)",
 "title": "Observation Form and Basic Compliance Calculation for hand hygiene (My 5 Moments)",
 "publisher": "World Health Organization (2009); reproduced in NCDC National IPC Guidelines (2020), Annex 3", "year": "2009 / 2020", "ref": "Hand Hygiene Technical Reference Manual; NCDC IPC Guidelines Annex 3",
 "kind": "observation", "domain": "Infection prevention and control", "audiences": ["ipc", "nurse", "doctor", "edu"],
 "respondent": "A trained observer, by open and direct observation of health-care workers during care.",
 "licence": {"name": "© WHO 2009; © MoHFW 2020", "status": "permitted", "notice": "Observation form © World Health Organization 2009, reproduced with permission of the World Health Organization. National Guidelines for Infection Prevention and Control in Healthcare Facilities © Ministry of Health and Family Welfare, Government of India, 2020, reproduced with permission."},
 "source": NCDC_SRC,
 "intro": [
  "In the context of open and direct observations, the observer introduces him/herself to the health-care worker and to the patient when appropriate, explains his/her task and proposes immediate informal feed back.",
  "The health-care worker, belonging to one of the main four following professional categories (see below), is observed during the delivery of health-care activities to patients.",
  "Detected and observed data should be recorded with a pencil in order to be immediately corrected if needed.",
  "The top of the form (header) is completed before starting data collection (excepted end time and session duration).",
  "The session should last no more than 20 minutes (± 10 minutes according to the observed activity); the end time and the session duration are to be completed at the end of the observation session.",
  "The observer may observe up to three health-care workers simultaneously, if the density of hand hygiene opportunities permits.",
  "Each column of the grid to record hand hygiene practices is intended to be dedicated to a specific professional category. Therefore numerous health-care workers may be sequentially included during one session in the column dedicated to their category. Alternatively each column may be dedicated to a single health-care worker only of whom the professional category should be indicated.",
  "As soon as you detect an indication for hand hygiene, count an opportunity in the appropriate column and cross the square corresponding to the indication(s) you detected. Then complete all the indications that apply and the related hand hygiene actions observed or missed.",
  "Each opportunity refers to one line in each column; each line is independent from one column to another.",
  "Cross items in squares (several may apply for one opportunity) or circles (only a single item may apply at one moment).",
  "When several indications fall in one opportunity, each one must be recorded by crossing the squares.",
  "Performed or missed actions must always be registered within the context of an opportunity.",
  "Glove use may be recorded only when the hand hygiene action is missed while the health-care worker is wearing gloves."],
 "departments": ["medical, including dermatology, neurology, haematology, oncology, etc.", "surgery, including neurosurgery, urology, EENT, ophthalmology, etc.", "mixed (medical & surgical), including gynaecology", "obstetrics, including related surgery", "paediatrics, including related surgery", "intensive care & resuscitation", "emergency unit", "long term care & rehabilitation", "ambulatory care, including related surgery", "other (to specify)"],
 "profcats": [
   {"code": "1", "label": "nurse / midwife", "sub": ["1.1 nurse", "1.2 midwife", "1.3 student"]},
   {"code": "2", "label": "auxiliary", "sub": []},
   {"code": "3", "label": "medical doctor", "sub": ["3.1 in internal medicine", "3.2 surgeon", "3.3 anaesthetist / resuscitator / emergency physician", "3.4 paediatrician", "3.5 gynaecologist", "3.6 consultant", "3.7 medical student"]},
   {"code": "4", "label": "other health-care worker", "sub": ["4.1 therapist (physiotherapist, occupational therapist, audiologist, speech therapist)", "4.2 technician (radiologist, cardiology technician, operating room technician, laboratory technician, etc)", "4.3 other (dietician, dentist, social worker and any other health-related professional involved in patient care)", "4.4 student"]}],
 "indications": [["bef-pat.", "before touching a patient"], ["bef-asept.", "before clean/aseptic procedure"], ["aft-b.f.", "after body fluid exposure risk"], ["aft-pat.", "after touching a patient"], ["aft.p-surr.", "after touching patient surroundings"]],
 "actions": [["HR", "hand hygiene action by handrubbing with an alcohol-based formula"], ["HW", "hand hygiene action by handwashing with soap and water"], ["missed", "no hand hygiene action performed"]],
 "scoring": {"type": "observation", "formula": "Compliance (%) = Actions / Opportunities × 100"},
}
TOOLS = [MR, AMS_NAT, AMS_FAC, SSC, SSTF, FOUR, VAP, CLABSI, CAUTI, HHOBS]
