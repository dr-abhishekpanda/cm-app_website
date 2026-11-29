# Tracking AMR Country Self-assessment Survey (TrACSS) 2026, version 10.0 (Quadripartite: FAO, UNEP, WHO, WOAH).
# Standard questions come from tracss_items.json (parse_tracss.py -> tracss_struct.py -> tracss_items.py, from the official PDF);
# questions with tables, numbers or follow-ups are transcribed by hand below. Wording is kept as printed.
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
ITEMS = {q['n']: q for q in json.load(open(os.path.join(HERE, 'tracss_items.json'), encoding='utf-8'))}
FOOT = json.load(open(os.path.join(HERE, 'tracss_raw.json'), encoding='utf-8'))['foot']

def dots(s): return re.sub(r'\s*[…\.]{3,}\s*$', '', re.sub(r'…+\.*', '', s)).strip()
def star(s):
    req = '*' in s
    return re.sub(r'\s*\*\s*', ' ', s).strip().replace(' ?', '?').replace(' :', ':'), req
def fixfoot(x):
    # repair line breaks inside URLs and one letter-spacing artefact of the PDF text layer
    x = x.replace('T he term', 'The term').replace('gOrde rProp', 'gOrderProp')
    return re.sub(r'(https?://\S*?-) (?=[a-z])', r'\1', x)
def fnotes(nums): return [fixfoot(FOOT[n]) for n in nums if n in FOOT]
YN = [{"t": "Yes"}, {"t": "No"}]

def item(n, text, mode='one', opts=None, notes=None, title=None, heading=None, req=False, **kw):
    t, r = star(text)
    d = {"n": n, "text": t, "mode": mode}
    if opts is not None: d["opts"] = opts
    if title: d["title"] = star(title)[0]
    if heading: d["heading"] = star(heading)[0]
    if req or r or (title and '*' in title): d["tag"] = "Mandatory"
    if notes: d["notes"] = [x for x in notes if x]
    d.update(kw)
    return d

def gen(n, mode=None, heading=None, notes=None, split_title=False, exclusive=()):
    """Standard question from the parsed questionnaire."""
    q = ITEMS[n]
    parts = [p for p in q['textParts']]
    title = None
    if split_title and len(parts) > 1:
        title = parts[0]; text = ' '.join(re.sub(r'\{fn:[\d,]+\}', '', p) for p in parts[1:])
    else:
        text = ' '.join(re.sub(r'\{fn:[\d,]+\}', '', p) for p in parts)
    text = re.sub(r'\s+', ' ', text).replace(' ?', '?').strip()
    if title: title = re.sub(r'\s*\{fn:[\d,]+\}\s*', ' ', title).strip()
    opts = []
    for o in q['opts']:
        x = {"t": dots(o['t'])}
        if o.get('lab'): x["lab"] = o['lab']
        opts.append(x)
    if q['mopts']:
        opts = [{"t": dots(o['t'])} for o in q['mopts']]; mode = mode or 'multi'
    for o in opts:
        if o['t'] in exclusive: o['x'] = True
    m = mode or 'one'
    if title:
        tt, req = star(title)
        d = item(n, text, m, opts, (notes or []) + fnotes(q['fn']), title=tt, heading=heading, req=req or '*' in text)
    else:
        d = item(n, text, m, opts, (notes or []) + fnotes(q['fn']), heading=heading)
    out = [d]
    if q.get('follow'):
        out.append(item(n + ' (if yes)', q['follow']['text'], 'multi', [{"t": dots(o['t'])} for o in q['follow']['opts']]))
    return out

SO1 = "Country progress on Strategic Objective 1: Improve awareness and understanding of AMR through effective communication, education, and training."
SO2 = "Country progress on Strategic Objective 2: Strengthen the knowledge and evidence base through surveillance and research."
SO3 = "Country progress on Strategic Objective 3: Reduce the incidence of infection through effective sanitation, hygiene, and infection prevention measures."
SO3b = "Country progress on Strategic Objective 3: Reduce the incidence of infection through effective sanitation, hygiene and infection prevention measures."
SO4 = "Country progress on Strategic Objective 4: Optimize the use of antimicrobials."
SO4e = "Country progress on Strategic Objective 4: Optimize the use of antimicrobials in human, animal and plant health and the environment."
SECTORS = ["Human health", "Terrestrial animal health", "Aquatic animal health", "Plant health", "Food production", "Food safety", "Environment"]
INVOLVE = [{"t": "this sector is a main focus of campaign"}, {"t": "some activities done in this sector"}, {"t": "this sector not involved"}]
BACT = ["1. Acinetobacter baumannii", "2. Pseudomonas aeruginosa", "3. Enterobacterales (E. coli, Klebsiella spp., Proteus spp.)", "4. Enterococcus faecium",
        "5. Staphylococcus aureus", "6. Campylobacter spp.", "7. Neisseria gonorrhoeae", "8. Streptococcus pneumoniae", "9. Haemophilus influenzae",
        "10. Shigella spp", "11. Non-typhoidal Salmonella spp.", "12. Salmonella enterica serovar Typhi and Salmonella enterica serovar Paratyphi A"]
FOCAL = ["Human Health", "Terrestrial Animal Health", "Aquatic Animal Health", "Plant Health", "Food Production", "Food Safety", "Environment", "Animal Production (including feed)"]

def lab(letters_texts): return [{"t": t, "lab": l} for l, t in zip("ABCDE", letters_texts)]

S1 = [item("1.1", "Name and email of-existing AMR focal points for relevant sectors:", 'nums', fields=[f + ":" for f in FOCAL]),
      item("1.2", "Name and email of AMR focal point in WHO country or regional office", 'nums', fields=["Name and email"]),
      item("1.3", "Name and email of AMR focal point in FAO country or regional office", 'nums', fields=["Name and email"]),
      item("1.4", "Name and email of WOAH national focal point on veterinary products", 'nums', fields=["Name and email"]),
      item("1.5", "Name and email of AMR focal point in UNEP country or regional office", 'nums', fields=["Name and email"])]

S2 = []
S2 += gen("2.1", heading="Multi-sectoral approach to addressing AMR*")
S2 += gen("2.2", exclusive=())
S2 += gen("2.3", heading="Country progress with development of a national action plan on antimicrobial resistance (AMR)", notes=["If yes, please answer 2.3.a below"])
for n in ["2.3.a", "2.4", "2.5"]: S2 += gen(n)
S2 += gen("2.6", notes=["If yes, please answer 2.6.a below."])
for n in ["2.6.a", "2.7", "2.8", "2.9", "2.10", "2.11"]: S2 += gen(n)
S2 += gen("2.12", heading="AMR relevant country legislations and regulations")
for n in ["2.13", "2.14", "2.15", "2.16", "2.17", "2.18", "2.19", "2.20"]: S2 += gen(n)
S2 += gen("2.21", heading=SO1)
for n in ["2.22", "2.23"]: S2 += gen(n)
S2.append(item("2.24", "Please indicate the extent of involvement of the sectors in AMR awareness activities below.", 'one', None,
               sub=[{"n": "", "text": s + ":", "opts": INVOLVE} for s in ["Human Health", "Terrestrial Animal Health", "Aquatic Animal Health", "Plant Health", "Food Production", "Food Safety", "Environment"]]))
for n in ["2.25", "2.26"]: S2 += gen(n)
S2 += gen("2.27", heading=SO2)
for n in ["2.27.a", "2.28", "2.28.a", "2.29", "2.29.a"]: S2 += gen(n)

S3 = []
S3 += gen("3.1", heading=SO1)
S3 += gen("3.2", heading=SO2)
for n in ["3.3", "3.4", "3.5"]: S3 += gen(n)
S3[-1]["opts"][-1]["t"] = "The national AMR surveillance system links AMR surveillance with antimicrobial consumption and/or use data for human health."
S3.append(item("3.6", "How many clinical bacteriology laboratories perform phenotypic (culture-based) isolation, identification and antimicrobial susceptibility testing (AST) of common bacteria in the public and private sector?", 'nums',
               title="Coverage of bacteriology lab services",
               heading="Assessment of capacities related to clinical laboratory services (for patient management): Coverage and capacity of clinical microbiology laboratories for the routine clinical diagnosis of common bacteria and critical fungi (TB/TBDR diagnosis is excluded from this assessment)",
               fields=["Total number of clinical laboratories in the country:", "Number of clinical laboratories performing culture and AST (both public and private sectors):",
                       "Total number of clinical laboratories in the public sector:", "Number of clinical laboratories performing culture and AST (public sector only):"],
               notes=["Please provide absolute number."] + fnotes(["20"])))
S3.append(item("3.7", "Does the country have one or more national bacteriology/AMR reference laboratory/s for AMR performing antimicrobial susceptibility testing (AST) for:", 'one', [
               {"t": "Yes, the country has one or more national bacteriology/AMR reference laboratory/s for AMR performing AST for all the 12 bacteria listed."},
               {"t": "Yes, the country has one or more national bacteriology/AMR reference laboratory/s for AMR performing AST for some of the bacteria listed."},
               {"t": "No, the country does not have a national bacteriology/AMR reference laboratory performing AST for any of the bacteria"},
               {"t": "Unknown"}], title="Capacity to perform antimicrobial susceptibility testing (AST) for critically important bacteria", bullets=BACT))
S3.append(item("3.7 (if yes)", "If yes, select all that apply", 'multi', [{"t": b} for b in BACT]))
S3 += gen("3.8", split_title=True)
S3.append(item("3.9", "Please indicate number of days with disruptions in laboratory services at the national bacteriology/AMR reference laboratory/s due to stock-outs over the last 3 months", 'nums',
               title="Continuity of services for National Bacteriology /AMR reference laboratory/s",
               fields=["Number+ of days with disruptions in laboratory services due to stock-outs (e.g., lack of reagents, consumables, media) over the last 3 months:"], unknown="Unknown",
               notes=["+ Please provide absolute number."]))
for n in ["3.10", "3.11", "3.12"]: S3 += gen(n, split_title=True)
S3 += gen("3.13")
S3 += gen("3.14", heading=SO3)
S3 += gen("3.15", heading=SO4, notes=["† Broad or overarching directives administered by relevant government authorities, such as medicines registration requirements or national essential medicines lists.",
                                     "‡ Practical guidance on the prevention, diagnosis, severity scoring, epidemiology and/or treatment of infectious diseases, such as prescribing, clinical practice or treatment guidelines.",
                                     "§ Data on antimicrobial resistance, use and impact of antimicrobial stewardship activities."])
S3 += gen("3.16", notes=["Treatment guidelines provide clinical advice on how to diagnose, treat and prevent specific infections in patients while national policies refer to a more general framework for optimizing antimicrobial use at the population level including regulation, education, research etc.",
                         "The availability of legislation / regulations regarding over-the-counter use of antimicrobials should not be considered here"])
S3 += gen("3.17")

S4 = []
S4 += gen("4.1", heading=SO1)
for n in ["4.2", "4.3", "4.4"]: S4 += gen(n)
S4.append(item("4.5.a", "Do you have a national plan or system in place for monitoring sales/use of antimicrobials in animals?", 'one',
               [{"t": "Yes, terrestrial animals only"}, {"t": "Yes, aquatic animals only"}, {"t": "Yes, both aquatic and terrestrial"}, {"t": "No"}],
               heading=SO2 + " 4.5 National monitoring system for antimicrobials intended to be used in animals (terrestrial and aquatic) (sales/use)"))
S4.append(item("4.5.b", "Do you submit AMU data to the WOAH Database on Antimicrobial agents intended for use in animals?", 'one',
               [{"t": "Yes"}, {"t": "No"}, {"t": "don’t know"}], notes=["If yes to question 4.5. b, then answer 4.6."] + fnotes(["28"])))
S4.append(item("4.6", "WOAH Reporting Options for the antimicrobial use database", 'one', lab([
    "WOAH Reporting Option: Baseline information. On a regular basis, only baseline information is reported to the WOAH",
    "WOAH Reporting option 1. On a regular basis, data is collected and reported to the WOAH on the overall amount sold for use/used in animals by antimicrobial class, with the possibility to separate by type of use.",
    "WOAH Reporting option 2. On a regular basis, data is collected and reported to the WOAH on the overall amount sold for use/used in animals by antimicrobial class, with the possibility to separate by type of use and animal group.",
    "WOAH Reporting option 3. On a regular basis, data is collected and reported to the WOAH on the overall amount sold for use/used in animals by antimicrobial class, with the possibility to separate by type of use, animal group and route of administration.",
    "Data on antimicrobials used under veterinary supervision in animals are available for individual animal species."])))
S4.append(item("4.7", "National surveillance system for antimicrobial resistance (AMR) in live terrestrial animals", 'one', lab([
    "There are no local or national strategies/plans for generating AMR surveillance data from animals for an AMR surveillance system.",
    "National plan for AMR surveillance in place but laboratory and epidemiology capacities for generating, analysing and reporting data are lacking.",
    "Some AMR data is collected at local levels, but a nationally standardized approach is not used. National coordination and/or quality management is lacking.",
    "Priority pathogenic/ commensal bacterial species have been identified for surveillance. Data systematically collected and reported on levels of resistance in at least one of those bacterial species, involving a laboratory that follows quality management processes e.g. proficiency testing. (if selected D, move to 4.7.1)",
    "National system of AMR surveillance established for priority animal pathogens, zoonotic and commensal bacterial isolates which follows quality assurance processes in line with intergovernmental standards. Laboratories that report for AMR surveillance follow quality assurance processes. (if selected E, move to 4.7.1)"])))
S4.append(item("4.7.1", "AMR surveillance is routinely undertaken in live terrestrial animals for the following categories:", 'multi', [
    {"t": "Terrestrial animal isolates linked to animal disease."}, {"t": "Zoonotic pathogenic bacteria (e.g. Salmonella spp. in terrestrial animals)"},
    {"t": "Commensal isolates (e.g. E. coli for terrestrial animals)"},
    {"t": "Specific resistance phenotypes (e.g. ESBL producing indicator E. coli obtained from healthy animals in key food producing species). Please specify below"}],
    notes=["Please answer this next question only if you have selected either D or E to 4.7 (check all that apply)", "If specific resistance phenotype is checked then, please specify,"]))
S4.append(item("4.8", "National surveillance system for antimicrobial resistance (AMR) in aquatic animals", 'one', lab([
    "There are no local or national strategies/plans for generating AMR surveillance data from aquatic animals for an AMR surveillance system.",
    "National plan for AMR surveillance in place but laboratory and epidemiology capacities for generating, analysing and reporting data are lacking.",
    "Some AMR data is collected at local levels, but a nationally standardized approach is not used. National coordination and/or quality management is lacking.",
    "Priority pathogenic/ commensal bacterial species have been identified for surveillance. Data systematically collected and reported on levels of resistance in at least one of those bacterial species, involving a laboratory that follows quality management processes e.g. proficiency testing. (if selected D, move to 4.8.1)",
    "National system of AMR surveillance established for priority animal pathogens, zoonotic and commensal bacterial isolates which follows quality assurance processes in line with intergovernmental standards. Laboratories that report for AMR surveillance follow quality assurance processes. (if selected E, move to 4.8.1)"])))
S4.append(item("4.8.1", "AMR surveillance is routinely undertaken in live aquatic animals for the following categories:", 'multi', [
    {"t": "Aquatic animal isolates linked to animal disease (e.g. Aeromonas spp.)."}, {"t": "Zoonotic pathogenic bacteria (e.g. Vibrio parahaemolyticus)"},
    {"t": "Commensal isolates (e.g. non-pathogenic Aeromonas hydrophila)"}, {"t": "Specific resistance phenotypes. Please specify:"}],
    notes=["Please answer this next question only if you have selected either D or E to 4.8 (check all that apply)"]))
S4 += gen("4.9", heading=SO3)
S4 += gen("4.10")
S4 += gen("4.11", heading=SO4)
S4[-1]["opts"][3]["t"] = "The national regulatory framework for antimicrobial products incorporates all the elements included in the related international standards on responsible and prudent use of antimicrobials (e.g. WOAH Terrestrial Animal Health Codes, Codex Alimentarius) according to animal species and/or production sector."
S4[-1]["opts"][4]["t"] = "Enforcement processes and control are in place to ensure compliance with legislation."
for n in ["4.12", "4.13", "4.14", "4.15"]: S4 += gen(n)

S5 = []
S5 += gen("5.1", heading=SO1, notes=["If you wish to add additional comments on training/professional education for specific sectors (agriculture, food production, food safety, environment), please insert here:"])
S5.append(item("5.2", "National monitoring system for antimicrobial-pesticide use in plant production including bactericides and fungicides", 'one', [
    {"t": "No national plan or system for monitoring use of pesticides including antimicrobial pesticides such as bactericides and fungicides."},
    {"t": "National plan or system under development for monitoring amount of pesticides used including antimicrobial pesticides applied such as bactericides and fungicides."},
    {"t": "National plan or system in place to collect data and report on the amount of pesticides sold/used nationally, including antimicrobial pesticides such as bactericides and fungicides."}],
    heading=SO2, notes=fnotes(["39", "40"]) + ["If you have additional comments, please insert here"]))
S5.append(item("5.3", "National surveillance system for antimicrobial resistance (AMR) in food (terrestrial and aquatic animal and plant origin)", 'one', lab([
    "No national plan for an AMR surveillance system.",
    "National plan for AMR surveillance in place but capacity (including laboratory and reporting) is lacking.",
    "Some AMR data is collected - but a standardized approach is not used. National coordination and/or quality management is lacking.",
    "Priority food borne pathogenic/ indicator bacterial species have been identified for surveillance. Data systematically collected and reported on levels of resistance in at least one of those bacterial species, involving a laboratory that follows quality management processes e.g. proficiency testing. [If selected move to 5.3.1]",
    "National system of AMR surveillance established for priority foodborne pathogens and/or relevant indicator bacteria which follows quality assurance processes in line with intergovernmental standards. Laboratories that report for AMR surveillance follow quality assurance processes. [If selected move to 5.3.1]"])))
YNL = [{"t": "yes"}, {"t": "no"}]
S5.append(item("5.3.1", "AMR surveillance is systematically undertaken in food (terrestrial and aquatic animal and plant origin) in the following categories:", 'one', None,
               notes=["Please answer this next question only if you have selected either D or E to 5.3"],
               sub=[{"n": "A", "text": c + " " + o, "opts": YNL} for c in ["Food borne pathogenic bacteria (e.g. Salmonella spp., Campylobacter spp., Vibrio spp.):"] for o in ["Terrestrial animal origin:", "Aquatic animal origin:", "Plant origin:"]] +
                   [{"n": "B", "text": c + " " + o, "opts": YNL} for c in ["Indicator bacteria (e.g. E.coli, Enterococcus spp.):"] for o in ["Terrestrial animal origin:", "Aquatic animal origin:", "Plant origin:"]]))
NA_ = "Information not available."
S5.append(item("5.4", "National AMR Laboratory network in animal health and food safety sectors+", 'one', None,
               notes=["+includes laboratories that process samples from food producing terrestrial and aquatic animals and from food; countries which also have a national programme for AMR surveillance in plant health and/or the environment should include these laboratories too."],
               sub=[{"n": "a)", "text": "Effective integration of laboratories in the AMR surveillance in the animal health and food safety sectors", "opts": lab([NA_,
                        "Laboratories perform antimicrobial susceptibility testing (AST) for own purposes and are not included in the national AMR surveillance system.",
                        "Some laboratories performing AST are integrated in the national AMR surveillance system.",
                        "All laboratories performing AST are integrated in the AMR surveillance system but the role should be better formalized and the network better developed.",
                        "All laboratories performing AST are integrated in the national AMR surveillance system, have a clear position, and are linked to a national network coordinated by a National Reference Laboratory."])},
                    {"n": "b)", "text": "Level of the standardization and harmonization of procedures among laboratories included in the AMR surveillance system in the animal health and food safety sectors", "opts": lab([NA_,
                        "No standardized national AST guidelines are in place or less than 30% laboratories follow the same AST guidelines.",
                        "Between 30% to 79% of laboratories follow the same AST guidelines.", "Between 80% and < 100% of laboratories use the same AST guidelines.",
                        "100% of laboratories use the same AST guidelines."])},
                    {"n": "c)", "text": "Relevance of diagnostic (bacteriology) techniques used by laboratories included in the AMR surveillance system in the animal health and food safety sectors", "opts": lab([NA_,
                        "AST, bacterial isolation and identification protocols are not relevant considering the national AMR surveillance objectives.",
                        "Major modifications in the AST, bacterial isolation and identification protocols used are required to improve their adaptation to national AMR surveillance objectives.",
                        "Minor modifications in the AST, bacterial isolation and identification protocols used would improve their adaptation to the national AMR surveillance objectives.",
                        "AST, bacterial isolation and identification protocols are perfectly suited to the national AMR surveillance objectives."])},
                    {"n": "d)", "text": "Technical level of data management of the laboratory network in the AMR surveillance system in the animal health and food safety sectors", "opts": lab([NA_,
                        "AST data are handled manually, or AST data management is not computerized in all laboratories of the network and/or there are problems in the recording of the samples and their traceability along the analysis chain.",
                        "Most laboratories of the network use computers to manage part of their data but important improvements in the system are required.",
                        "Some minor improvements are required in some laboratories of the network to improve the computerized management of AMR laboratory data (sample input procedures, sample storage information, computerized transmission of data, etc.…).",
                        "All laboratories use ongoing optimal data management (e.g. samples and test results are identified using a complete computerized management system covering each step in the analysis chain, including the storage of epidemiological information, data validation protocol and the computerized transmission of results, conforming perfectly to the requirements of the national AMR surveillance system)."])}]))
S5 += gen("5.5", mode='multi', heading="National monitoring and surveillance system for AMR in animals and food", exclusive=("No",))
S5[-1]["notes"] = fnotes(["41"])
S5.append(item("5.6", "Do you submit AMR data in animals and food to FAO InFARM system?", 'one', YN, notes=["If Yes to 5.6, please respond to question 5.6.a below"] + fnotes(["42"])))
for n in ["5.6.a", "5.7"]: S5 += gen(n)
S5 += gen("5.8", heading=SO3b)
S5 += gen("5.9")
S5 += gen("5.10", heading=SO4)
S5 += gen("5.11", notes=["+Including legislation, standards, guidelines and other regulatory instruments."])

S6 = []
S6 += gen("6.1", heading=SO1)
S6 += gen("6.2", heading=SO2)
S6 += gen("6.3", heading=SO3b)
S6 += gen("6.4", mode='multi', exclusive=("No",))
S6 += gen("6.5", mode='multi', exclusive=("No",))
S6 += gen("6.6", heading=SO4e)
S6 += gen("6.7", mode='multi', exclusive=("No",), notes=["In addition, please specify the responsible authority for the development and implementation of the relevant initiatives (e.g., regulations, policies, standards, and/or guidelines) related to AMR."])
S6.append(item("", "Details of person(s) who coordinated the national response to this self-assessment*", 'nums', fields=["Name, Title, Email", "Name, Title, Email", "Name, Title, Email", "Name, Title, Email"]))
S6.append(item("", "Name and email of AMR focal points who led the completion of the relevant sections:", 'nums', fields=["Name and email"]))

SECTIONS = [
 {"title": "Section I: Contact information", "short": "I. Contact information", "note": "(This section will not be published publicly)", "items": S1},
 {"title": "Section II Multi-sector questions", "short": "II. Multi-sector", "items": S2},
 {"title": "Section III: Questions specific to the Human Health sector", "short": "III. Human health", "items": S3},
 {"title": "Section IV: Questions specific to the Animal Health sector", "short": "IV. Animal health", "items": S4},
 {"title": "Section V: Questions specific to the food and agriculture sectors", "short": "V. Food and agriculture", "items": S5},
 {"title": "Section VI: Questions specific to the environment", "short": "VI. Environment", "items": S6},
]
for s in SECTIONS:
    for q in s["items"]:
        for o in q.get("opts") or []: assert o["t"], q["n"]

TRACSS = {
 "id": "tracss-2026", "short": "TrACSS 2026",
 "title": "Tracking AMR Country Self-assessment Survey (TrACSS) 2026",
 "publisher": "Quadripartite: FAO, UNEP, WHO and WOAH", "year": "2026", "ref": "Questionnaire version 10.0 (16 March 2026)",
 "kind": "scored", "domain": "National AMR action plans (One Health)", "audiences": ["prog", "vet", "env", "admin"],
 "respondent": "The national AMR focal point with the multisectoral coordination group, giving one consolidated response agreed by all sectors. States and districts can use this worksheet to prepare their inputs.",
 "fields": "tracss", "comments": True, "pick": True, "pickDefault": "all", "pickTitle": "Sections to complete", "pickNote": "Choose the sections your group will answer. Only the sections you choose are shown and counted.",
 "licence": {"name": "Quadripartite questionnaire (FAO, UNEP, WHO, WOAH)", "status": "permitted", "notice": "Tracking AMR Country Self-assessment Survey – TrACSS (10.0) 2026. Food and Agriculture Organization of the United Nations, United Nations Environment Programme, World Health Organization and World Organization for Animal Health. Reproduced with permission."},
 "source": {"url": "https://amrcountryprogress.org", "label": "TrACSS global database"},
 "intro": [
   "It is important that countries involve a multi-sectoral group in assessing national progress and provide consolidated responses agreed by all. Many countries have found that the process of completing the questionnaire is a useful review of progress for the national action plan (NAP) implementation team.",
   "Questions marked with * are mandatory.",
   "Please select the rating (A-E) for each question that most closely matches the country situation. Please note that for each question, higher ratings are expected to have achieved the progress level covered in lower ratings (e.g. countries selecting “D” should have achieved progress listed in both “B” and “C” as well as “D”). For questions covering multiple sectors, please select the appropriate rating for each sector separately, as indicated.",
   "Countries that have only recently started to develop their response to AMR may not be able to respond to all the questions; partial responses are acceptable.",
   {"app": "The official national response is submitted once a year by the national AMR focal point through the online AMR Monitoring & Evaluation platform; this worksheet does not submit anything. Upload and link boxes in the questionnaire are replaced by the comment box under each question. Mandatory questions carry a Mandatory badge in place of the asterisk."}],
 "sections": SECTIONS,
 "scoring": {"type": "levels",
   "note": "TrACSS gives no total score. The summary lists the rating (A–E) selected for each rating question, by section."},
}
