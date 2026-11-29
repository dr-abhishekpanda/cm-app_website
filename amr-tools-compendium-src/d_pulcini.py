# Pulcini C, et al. Developing core elements and checklist items for global hospital antimicrobial stewardship
# programmes: a consensus approach. Clin Microbiol Infect 2019;25:20-25. Boxes 1-7 transcribed verbatim.
# Reproduced under the licence the app's author holds from Elsevier.

def yn(n, text, note=None):
    d = {"n": n, "text": text, "mode": "yn"}
    if note: d["notes"] = ["Accompanying comment: " + note]
    return d

PULCINI = {
 "id": "pulcini-2019", "short": "Global hospital AMS checklist",
 "title": "Core elements and checklist items for global hospital antimicrobial stewardship programmes",
 "publisher": "Pulcini C, Binda F, Lamkang AS, et al. Clinical Microbiology and Infection", "year": "2019", "ref": "Clin Microbiol Infect 2019;25:20–25 · Boxes 1–7",
 "kind": "checklist", "domain": "Antimicrobial stewardship", "audiences": ["ams", "admin", "pharm", "doctor"],
 "respondent": "The hospital's antimicrobial stewardship team or leader, with hospital management.",
 "comments": True,
 "licence": {"name": "Reproduced with permission from Elsevier", "status": "permitted",
             "notice": "Reprinted from Clinical Microbiology and Infection, Vol 25, Pulcini C, Binda F, Lamkang AS, et al., Developing core elements and checklist items for global hospital antimicrobial stewardship programmes: a consensus approach, Pages 20–25, Copyright (2018), with permission from Elsevier. © 2018 European Society of Clinical Microbiology and Infectious Diseases. Published by Elsevier Ltd. All rights reserved."},
 "source": {"url": "https://doi.org/10.1016/j.cmi.2018.03.033", "label": "Article (DOI)"},
 "intro": ["The aim of this study was to develop a set of core elements and their related checklist items for AMS programmes that should be present in all hospitals worldwide, regardless of resource availability.",
           "This consensus on core elements for hospital AMS programmes is relevant to both high- and low-to-middle-income countries and could facilitate the development of national AMS stewardship guidelines and adoption by healthcare settings worldwide.",
           "These seven core elements and their related 29 checklist items could be adapted and adopted locally depending on factors such as clinical setting and resource availability. They provide a baseline of key elements required to start hospital AMS programmes, and could be further modified and used for the purposes of accreditation/certification, benchmarking, or scrutiny/performance.",
           {"app": "The paper gives no score. Answer each checklist item yes or no; the app counts the items in place and lists those that are not. Use the comment box for details, such as the minimum reporting interval asked for in item 2.6."}],
 "sections": [
  {"title": "Core element 1: Senior hospital management leadership towards antimicrobial stewardship",
   "note": "Accompanying comment: This section relates to governance of the programme by hospital executives, and specifies how senior hospital management supports the antimicrobial stewardship programme",
   "items": [
    yn("1.1", "Has your hospital management formally identified antimicrobial stewardship as a priority objective for the institution and included it in its key performance indicators?"),
    yn("1.2", "Is there dedicated, sustainable and sufficient budgeted financial support for antimicrobial stewardship activities (e.g., support for salary, training, or IT (information technology) support)?"),
    yn("1.3", "Does your hospital follow any (national or international) staffing standards for antimicrobial stewardship activities (e.g. number of full-time equivalent (FTE) per 100 beds for the different members of the antimicrobial stewardship team)?",
       "These staffing standards should ideally be set at national level")]},
  {"title": "Core element 2: Accountability and responsibilities", "items": [
    yn("2.1", "Does your hospital have a formal/written antimicrobial stewardship programme/strategy accountable for ensuring appropriate antimicrobial use?",
       "This should be based on existing national/international guidelines and/or an existing national strategy"),
    yn("2.2", "Does your hospital have a formal organizational multidisciplinary structure responsible for antimicrobial stewardship (e.g., a committee focused on appropriate antimicrobial use, pharmacy committee, patient safety committee or other relevant structure)?",
       "This antimicrobial stewardship committee can be either stand-alone or embedded into another committee structure (e.g. pharmacy committee, patient safety committee or other relevant structure). In all cases, this antimicrobial stewardship committee is explicitly in charge of setting and coordinating the antimicrobial stewardship programme/strategy in its mandate/terms of reference"),
    yn("2.3", "Is there a healthcare professional identified as a leader for antimicrobial stewardship activities at your hospital and responsible for implementing the programme?"),
    yn("2.4", "Is there a document clearly defining roles, procedures of collaboration and responsibilities of the antimicrobial stewardship team members?",
       "We refer here to the core operational team of healthcare professionals (led by the clinical leader) who will implement the antimicrobial stewardship strategy ‘daily on the ground’. This is different from the antimicrobial stewardship committee, which is a larger formal organizational structure that includes antimicrobial stewardship team members and other relevant professionals and administrators. In resource-limited settings or small hospitals, although desirable, it is sometimes difficult to have an antimicrobial stewardship team; in that case, the antimicrobial stewardship clinical leader will implement the antimicrobial stewardship programme. The composition of the (usually multidisciplinary) antimicrobial stewardship team is flexible and should be based on existing international recommendations and adapted to the local context"),
    yn("2.5", "Are clinicians, other than those part of the antimicrobial stewardship team (e.g. from the ICU, Internal Medicine and Surgery) involved in the antimicrobial stewardship committee?"),
    yn("2.6", "Does the antimicrobial stewardship committee produce regularly (indicate minimum time) a dedicated report which includes e.g. antimicrobial use data and/or prescription improvement initiatives, with time-committed short term and long term measurable goals/targets for optimising antimicrobial use?"),
    yn("2.7", "Is there a document clearly defining the procedures of collaboration of the antimicrobial stewardship team/committee with the infection prevention and control team/committee?")]},
  {"title": "Core element 3: Available expertise on infection management", "items": [
    yn("3.1", "Do you have access to laboratory/imaging services and to timely results to be able to support the diagnosis of the most common infections at your hospital?",
       "A separate checklist on laboratory capacity and presence of quality assurance should be developed at national/international level. These services can be onsite or not"),
    yn("3.2", "In your hospital are there, or do you have access to, trained and experienced healthcare professionals (medical doctor, pharmacist, nurse …) in infection management (diagnosis, prevention and treatment) and stewardship willing to constitute an antimicrobial stewardship team?")]},
  {"title": "Core element 4: Education and practical training", "items": [
    yn("4.1", "Does your hospital offer a range of educational resources to support staff training on how to optimize antimicrobial prescribing?",
       "These resources can be developed locally or not, and can use multiple formats"),
    yn("4.2", "Do the antimicrobial stewardship team members receive regular training in antimicrobial prescribing and stewardship?",
       "This training is usually not offered at the hospital level, but likely to be at a regional, national or international level. The hospital should however ensure that members of the antimicrobial stewardship team are adequately trained, according to local/regional/national requirements")]},
  {"title": "Core element 5: Other actions aiming at responsible antimicrobial use", "items": [
    yn("5.1", "Is a multidisciplinary antimicrobial stewardship team available at your hospital (e.g., greater than one trained staff member supporting clinical decisions to ensure appropriate antimicrobial use)?"),
    yn("5.2", "Does your hospital support the antimicrobial stewardship activities/strategy with adequate information technology services?",
       "The level of requirement needs to be defined at local/regional/national level. This could include, for example, measurement of antimicrobial use"),
    yn("5.3", "Does your hospital have an antimicrobial formulary (i.e. a list of antimicrobials that have been approved for use in a hospital, specifying whether the drugs are unrestricted, restricted (approval of an antimicrobial stewardship team member is required) or permitted for specific conditions)?",
       "This might be based on national recommendations, or the WHO Essential Medicines List."),
    yn("5.4", "Does your hospital have available and up-to-date recommendations for infection management (diagnosis, prevention and treatment), based on international/national evidence-based guidelines and local susceptibility (when possible), to assist with antimicrobial selection (indication, agent, dose, route, duration) for common clinical conditions?"),
    yn("5.5", "Does your hospital have a written policy that requires prescribers to document an antimicrobial plan (includes indication, name, dosage, duration, route and interval of administration) in the medical record or during order entry for all antimicrobial prescriptions?"),
    yn("5.6", "Does the antimicrobial stewardship team review/audit courses of therapy for specified antimicrobial agents or clinical conditions at your hospital?"),
    yn("5.7", "Is advice from antimicrobial stewardship team members easily available to prescribers?"),
    yn("5.8", "Are there regular infection and antimicrobial prescribing focused ward rounds in specific departments in your hospital?")]},
  {"title": "Core element 6: Monitoring and surveillance (on a continuous basis)", "items": [
    yn("6.1", "Does your hospital monitor the quality of antimicrobial use at the unit and/or hospital wide level?",
       "This can be done for example by undertaking point prevalence surveys or audits, assessing appropriateness of infection management and antimicrobial prescription (e.g. indication, choice and duration of antibiotic therapy in pneumonia or surgical prophylaxis according to policy/guidance)"),
    yn("6.2", "Does your stewardship programme monitor compliance with one or more of the specific interventions put in place by the stewardship team (e.g. indication captured in the medical record for all antimicrobial prescriptions)?"),
    yn("6.3", "Does your hospital monitor antibiotic susceptibility rates for a range of key bacteria?"),
    yn("6.4", "Does your hospital monitor the quantity of antimicrobials prescribed/dispensed/purchased at the unit and/or hospital wide level?")]},
  {"title": "Core element 7: Reporting and feedback (on a continuous basis)",
   "note": "Accompanying comment: All these reports should also be shared with the hospital management leadership",
   "items": [
    yn("7.1", "Does your stewardship programme share hospital-specific reports on the quantity of antimicrobials prescribed/dispensed/purchased with prescribers?"),
    yn("7.2", "Does your stewardship programme share facility-specific reports on antibiotic susceptibility rates with prescribers?"),
    yn("7.3", "Are results of audits/reviews of the quality/appropriateness of antimicrobial use communicated directly with prescribers?")]},
 ],
 "scoring": {"type": "tally", "gapsTitle": "Checklist items not in place",
   "note": "The paper gives no score. It proposes these core elements and items as an evaluation framework for hospital AMS programmes."},
}
assert sum(len(s["items"]) for s in PULCINI["sections"]) == 29
assert [len(s["items"]) for s in PULCINI["sections"]] == [3, 7, 2, 2, 8, 4, 3]
