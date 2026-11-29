# WHO Hand Hygiene Self-Assessment Framework 2010 — transcribed verbatim
def yn(y): return [("No",0),("Yes",y)]
def Q(n, text, opts=None, label=None, sub=None, heading=None, note=None, mode="one", extra=False):
    d={"n":n,"text":text,"mode":mode}
    if label: d["label"]=label
    if opts is not None: d["opts"]=[{"t":t,"p":p} for t,p in opts]
    if sub is not None:
        d["sub"]=[]
        for x in sub:
            e={"n":x[0],"text":x[1],"opts":[{"t":t,"p":p} for t,p in x[2]]}
            if len(x)>3: e["note"]=x[3]
            d["sub"].append(e)
    if heading: d["heading"]=heading
    if note: d["note"]=note
    if extra: d["extraBelow"]=100
    return d
C1="Choose one answer"
EFF="(with efficacy and tolerability proven)"
S=[]
S.append({"title":"1. System Change","items":[
 Q("1.1","How easily available is alcohol-based handrub in your health-care facility?",[("Not available",0),("Available, but efficacy and tolerability have not been proven",0),("Available only in some wards or in discontinuous supply (with efficacy and tolerability proven)",5),("Available facility-wide with continuous supply (with efficacy and tolerability proven)",10),("Available facility-wide with continuous supply, and at the point of care in the majority of wards (with efficacy and tolerability proven)",30),("Available facility-wide with continuous supply at each point of care (with efficacy and tolerability proven)",50)],C1,
   note="Efficacy: The alcohol-based handrub product used should meet recognised standards of antimicrobial efficacy for hand antisepsis (ASTM or EN standards). Skin tolerability: The alcohol-based handrub product is well tolerated by health-care workers skin (i.e. it does not harm or irritate the skin) when used in clinical care, as demonstrated by reliable data. Point of care: The place where three elements come together: the patient, the health-care worker, and care or treatment involving contact with the patient or his/her surroundings (within the patient zone)."),
 Q("1.2","What is the sink:bed ratio?",[("Less than 1:10",0),("At least 1:10 in most wards",5),("At least 1:10 facility-wide and 1:1 in isolation rooms and in intensive care units",10)],C1),
 Q("1.3","Is there a continuous supply of clean, running water?",yn(10)),
 Q("1.4","Is soap available at each sink?",yn(10)),
 Q("1.5","Are single-use towels available at each sink?",yn(10)),
 Q("1.6","Is there dedicated/available budget for the continuous procurement of hand hygiene products (e.g. alcohol-based handrubs)?",yn(10)),
 Q("Extra","Is there realistic plan in place to improve the infrastructure in your health-care facility?",yn(5),label="Answer this question ONLY if you scored less than 100 for questions 1.1 to 1.6:",heading="Extra Question: Action plan",extra=True),
]})
S.append({"title":"2. Training and Education","items":[
 Q("2.1a","How frequently do health-care workers receive training regarding hand hygiene in your facility?",[("Never",0),("At least once",5),("Regular training for medical and nursing staff, or all professional categories (at least annually)",10),("Mandatory training for all professional categories at commencement of employment, then ongoing regular training (at least annually)",20)],C1),
 Q("2.1b","Is a process in place to confirm that all health-care workers complete this training?",yn(20)),
 Q("2.2","Are the following WHO documents (available at www.who.int/gpsc/5may/tools), or similar local adaptations, easily available to all health-care workers?",sub=[
   ("2.2a","The ‘WHO Guidelines on Hand Hygiene in Health-care: A Summary’",yn(5)),
   ("2.2b","The WHO ‘Hand Hygiene Technical Reference Manual’",yn(5)),
   ("2.2c","The WHO ‘Hand Hygiene: Why, How and When’ Brochure",yn(5)),
   ("2.2d","The WHO ‘Glove Use Information’ Leaflet",yn(5))]),
 Q("2.3","Is a professional with adequate skills to serve as trainer for hand hygiene educational programmes active within the health-care facility?",yn(15)),
 Q("2.4","Is a system in place for training and validation of hand hygiene compliance observers?",yn(15)),
 Q("2.5","Is there is a dedicated budget that allows for hand hygiene training?",yn(10)),
]})
S.append({"title":"3. Evaluation and Feedback","items":[
 Q("3.1","Are regular (at least annual) ward-based audits undertaken to assess the availability of handrub, soap, single use towels and other hand hygiene resources?",yn(10)),
 Q("3.2","Is health care worker knowledge of the following topics assessed at least annually (e.g. after education sessions)?",sub=[
   ("3.2a","The indications for hand hygiene",yn(5)),("3.2b","The correct technique for hand hygiene",yn(5))]),
 Q("3.3","Indirect Monitoring of Hand Hygiene Compliance",sub=[
   ("3.3a","Is consumption of alcohol-based handrub monitored regularly (at least every 3 months)?",yn(5)),
   ("3.3b","Is consumption of soap monitored regularly (at least every 3 months)?",yn(5)),
   ("3.3c","Is alcohol based handrub consumption at least 20L per 1000 patient-days?",[("No (or not measured)",0),("Yes",5)])]),
 Q("3.4a","How frequently is direct observation of hand hygiene compliance performed using the WHO Hand Hygiene Observation tool (or similar technique)?",[("Never",0),("Irregularly",5),("Annually",10),("Every 3 months or more often",15)],C1,
   heading="3.4 Direct Monitoring of Hand Hygiene Compliance",note="Only complete section 3.4 if hand hygiene compliance observers in your facility have been trained and validated and utilise the WHO ‘My 5 Moments for Hand Hygiene’ (or similar) methodology"),
 Q("3.4b","What is the overall hand hygiene compliance rate according to the WHO Hand Hygiene Observation tool (or similar technique) in your facility?",[("≤ 30%",0),("31 – 40%",5),("41 – 50%",10),("51 – 60%",15),("61 – 70%",20),("71 – 80%",25),("≥ 81%",30)],C1),
 Q("3.5a","Is immediate feedback given to health-care workers at the end of each hand hygiene compliance observation session?",yn(5),label="Immediate feedback",heading="3.5 Feedback"),
 Q("3.5b","Is regular (at least 6 monthly) feedback of data related to hand hygiene indicators with demonstration of trends over time given to:",label="Systematic feedback",sub=[
   ("3.5b.i","Health-care workers?",yn(7.5)),("3.5b.ii","Facility leadership?",yn(7.5))]),
]})
S.append({"title":"4. Reminders in the Workplace","items":[
 Q("4.1","Are the following posters (or locally produced equivalent with similar content) displayed?",sub=[
   ("4.1a","Poster explaining the indications for hand hygiene",[("Not displayed",0),("Displayed in some wards/treatment areas",15),("Displayed in most wards/treatment areas",20),("Displayed in all wards/treatment areas",25)]),
   ("4.1b","Poster explaining the correct use of handrub",[("Not displayed",0),("Displayed in some wards/treatment areas",5),("Displayed in most wards/treatment areas",10),("Displayed in all wards/treatment areas",15)]),
   ("4.1c","Poster explaining correct hand-washing technique",[("Not displayed",0),("Displayed in some wards/treatment areas",5),("Displayed in most wards/treatment areas",7.5),("Displayed at every sink in all wards/treatment areas",10)])],label=C1),
 Q("4.2","How frequently does a systematic audit of all posters for evidence of damage occur, with replacement as required?",[("Never",0),("At least annually",10),("Every 2-3 months",15)],C1),
 Q("4.3","Is hand hygiene promotion undertaken by displaying and regularly updating posters other than those mentioned above?",yn(10)),
 Q("4.4","Are hand hygiene information leaflets available on wards?",yn(10)),
 Q("4.5","Are other workplace reminders located throughout the facility? (e.g. hand hygiene campaign screensavers, badges, stickers, etc)",yn(15)),
]})
S.append({"title":"5. Institutional Safety Climate for Hand Hygiene","items":[
 Q("5.1","With regard to a hand hygiene team that is dedicated to the promotion and implementation of optimal hand hygiene practice in your facility:",sub=[
   ("5.1a","Is such a team established?",yn(5)),("5.1b","Does this team meet on a regular basis (at least monthly)?",yn(5)),
   ("5.1c","Does this team have dedicated time to conduct active hand hygiene promotion? (e.g. teaching monitoring hand hygiene performance, organizing new activities)",yn(5))]),
 Q("5.2","Have the following members of the facility leadership made a clear commitment to support hand hygiene improvement? (e.g. a written or verbal commitment to hand hygiene promotion received by the majority of health-care workers)",sub=[
   ("5.2a","Chief executive officer",yn(10)),("5.2b","Medical director",yn(5)),("5.2c","Director of nursing",yn(5))]),
 Q("5.3","Has a clear plan for the promotion of hand hygiene throughout the entire facility for the 5 May (Save Lives Clean Your Hands Annual Initiative) been established ?",yn(10)),
 Q("5.4","Are systems for identification of Hand Hygiene Leaders from all disciplines in place?",sub=[
   ("5.4a","A system for designation of Hand Hygiene champions",yn(5),"Hand hygiene champion: A person who is an advocate for the causes of patient safety and hand hygiene standards and takes on responsibility for publicizing a project in his/her ward and/or facility-wide."),
   ("5.4b","A system for recognition and utilisation of Hand Hygiene role models",yn(5),"Hand hygiene role model: A person who serves as an example, whose behaviour is emulated by others. In particular, a hand hygiene role model should have a hand hygiene compliance rate of at least 80%, be able to remind others to comply, and be able to teach practically about the WHO 5 Moments for Hand Hygiene concept.")]),
 Q("5.5","Regarding patient involvement in hand hygiene promotion:",sub=[
   ("5.5a","Are patients informed about the importance of hand hygiene? (e.g. with a leaflet)",yn(5)),
   ("5.5b","Has a formalised programme of patient engagement been undertaken?",yn(10))]),
 Q("5.6","Are initiatives to support local continuous improvement being applied in your facility, for example:",sub=[
   ("5.6a","Hand hygiene E-learning tools",yn(5)),
   ("5.6b","A hand hygiene institutional target to be achieved is established each year",yn(5)),
   ("5.6c","A system for intra-institutional sharing of reliable and tested local innovations",yn(5)),
   ("5.6d","Communications that regularly mention hand hygiene e.g. facility newsletter, clinical meetings",yn(5)),
   ("5.6e","System for personal accountability",yn(5),"System for personal accountability: explicit actions are in place to stimulate health-care workers to be accountable for their behaviour with regard to hand hygiene practices. Examples are notification by observers or infection control professionals, reproaches by peers, and reports to higher level facility authorities, with possible consequences on the individual evaluation."),
   ("5.6f","A Buddy system for new employees",yn(5),"Buddy system: A programme in which each new health-care worker is coupled with an established, trained health-care worker who takes responsibility for introducing them to the hand hygiene culture of the health-care setting (including practical training on indications and technique for performing hand hygiene, and explanation of hand hygiene promotion initiatives within the facility).")]),
]})
LEAD=[
 ("System Change",["Has a cost-benefit analysis of infrastructure changes required for the performance of optimal hand hygiene at the point of care been performed?","Does alcohol-based handrubbing account for at least 80% of hand hygiene actions performed in your facility?"]),
 ("Training and Education",["Has the hand hygiene team undertaken training of representatives from other facilities in the area of hand hygiene promotion?","Have hand hygiene principles been incorporated into local medical and nursing educational curricula?"]),
 ("Evaluation and Feedback",["Are specific healthcare associated infections (HCAIs) monitored? (eg. Staphylococcus aureus bacteremia, Gram negative bacteremia, device-related infections)","Is a system in place for monitoring of HCAI in high risk-settings? (e.g. intensive care and neonatal units)","Is a facility-wide prevalence survey of HCAI performed (at least) annually?","Are HCAI rates presented to facility leadership and to health-care workers in conjunction with hand hygiene compliance rates?","Is structured evaluation undertaken to understand the obstacles to optimal hand hygiene compliance and the causes of HCAI at the local level, and results reported to the facility leadership?"]),
 ("Reminders in the Workplace",["Is a system in place for creation of new posters designed by local health-care workers?","Are posters created in your facility used in other facilities?","Have innovative types of hand hygiene reminders been developed and tested at the facility?"]),
 ("Institutional Safety Climate",["Has a local hand hygiene research agenda addressing issues identified by the WHO Guidelines as requiring further investigation been developed?","Has your facility participated actively in publications or conference presentations (oral or poster) in the area of hand hygiene?","Are patients invited to remind health-care workers to perform hand hygiene?","Are patients and visitors educated to correctly perform hand hygiene?","Does your facility contribute to and support the national hand hygiene campaign (if existing)?","Is impact evaluation of the hand hygiene campaign incorporated into forward planning of the infection control programme?","Does your facility set an annual target for improvement of hand hygiene compliance facility-wide?","If the facility has such a target, was it achieved last year?"]),
]
TOOL={
 "id":"who-hhsaf-2010","short":"HHSAF","title":"Hand Hygiene Self-Assessment Framework 2010",
 "publisher":"World Health Organization","year":"2010","ref":"WHO First Global Patient Safety Challenge: Clean Care is Safer Care",
 "kind":"scored","domain":"Infection prevention and control","audiences":["ipc","admin","nurse"],
 "respondent":"Professionals responsible for implementing a strategy to improve hand hygiene in a health-care facility (e.g. infection control professionals), ideally with input from senior managers.",
 "licence":{"name":"© World Health Organization 2010","status":"permitted","notice":"© World Health Organization 2010. Reproduced with permission of the World Health Organization."},
 "source":{"url":"https://cdn.who.int/media/docs/default-source/integrated-health-services-(ihs)/hand-hygiene/monitoring/hhsa-framework-october-2010.pdf","label":"WHO PDF"},
 "sections":S,"leadership":LEAD,
 "scoring":{"type":"sum_bands","sectionMax":100,"max":500,"unit":"Hand Hygiene Level",
   "bands":[{"max":125,"label":"Inadequate"},{"max":250,"label":"Basic"},{"max":375,"label":"Intermediate (or Consolidation)"},{"max":500,"label":"Advanced (or Embedding)"}],
   "bandRanges":["0 - 125","126 - 250","251 - 375","376 - 500"],
   "leadershipRule":"Your facility has reached the Hand Hygiene Leadership level if you answered “yes” to at least one leadership criteria per category and its total leadership score is 12 or more.",
   "afterTitle":"4. Review","after":"Review the areas identified by this evaluation as requiring improvement in your facility and develop an action plan to address them (starting with the relevant WHO improvement tools listed). Keep a copy of this assessment to compare with repeated uses in the future."},
}
