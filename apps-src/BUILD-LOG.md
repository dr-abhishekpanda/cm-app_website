# Build Log

Newest entry first. Each entry records what changed, how it was checked, and anything left open.

## 2027-01-02 · Phase 6b: What Epidemiology Is For, Transmission, and Sources of Health Data in India

Branch `feature/epidemiology-7`, from `main` after pull request #47. With this wave every competency of CM6 and CM7 has a lesson.

### Built

- **What Epidemiology Is For** (lesson of 11 sections, 27 kinds of question; CM7.1): the patient and the population, time, place and person, the uses of epidemiology, the iceberg, the levels of prevention; then the two strategies of Rose, from a pattern to a cause, counterfactuals and component causes. A figure to try works out what a high-risk strategy and a shift of the whole population each prevent (`engine/prevention.js`).
- **How Infections Spread, and What Stops Them** (lesson of 11 sections, 27 kinds of question; CM7.2), with the tool **Transmission and Control**:
  - herd immunity: the threshold, and the coverage it takes with the immunity that is there and a vaccine that does not protect everybody;
  - an epidemic with and without a measure (SEIR), its peak, its size, the beds it fills, and the chance that a case brought in starts nothing;
  - growth: rate, doubling time and reproduction number from daily or weekly counts;
  - contacts: secondary attack rates by group, and the risk ratios between the groups;
  - 23 diseases with their incubation period, the last day to watch a contact, and R₀, each with its source.
- **Sources of Health Data in India** (lesson of 10 sections, 25 kinds of question; CM7.3), with a tool of the same name:
  - which of 22 sources has a figure for a country, a State, a district or a block, in which edition, what to watch out for and how to cite it;
  - the births, pregnancies, infants and deaths to expect in a population, at the SRS 2024 rates of India and 36 States and Union Territories or at the user's own, held against what the records show;
  - two lists of the same people: how many there are altogether, and how complete each list is (Chapman's estimate).
- **Paths**: *MBBS: Epidemiology* has ten lessons and begins with the first of these; the page of #EPI-APP has a new first heading, *Begin*.
- **Class tests**: 37 topics, in a second edition of the codes. Codes given to a class before keep their questions.
- **R and Python** for the epidemic, the growth, the contacts and the two lists.
- **Cards**: the link at the foot of a card stands at the right also when a long tag pushes it into a second line.
- **References**: 72 added, 597 in all.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`, with `WML_XSD` set) | 404 of 404 pass (17 new) |
| Transmission | The epidemic against SciPy's LSODA at tight tolerances; final size and the chance of no outbreak by bisection and by simulation; growth against the Poisson model of statsmodels |
| Two strategies, two lists | The strategies by numerical integration over the distribution of blood pressure; the lists from exact fractions. In simulations the interval of the two lists held the true number in 94 to 95% of samples, and in 87% with only 30 people, which the page says |
| Rates of the States | Read in the SRS Statistical Report 2024 itself, and compared with the natural growth rates in the press (all within 0.1) and with the infant mortality rates of the SRS Bulletin |
| Practice sets | 400 questions of every kind drawn and read by a program: no answer missing, no slip equal to the answer, and the right answer not given away by its length; every calculated answer worked out again in Python from the numbers in the question |
| R and Python scripts | 143 in each language run against the app, 744 and 738 values compared, none different |
| Codes given before | 8 class tests and the practice sets of 34 topics give the same questions as before |
| Pictures | Both tools on every tab and the three lessons at full depth looked at 360 and 1280 px wide, in part in the dark theme |
| Browser smoke tests | #RESEARCH-APP 916 of 916; #EPI-APP 154 of 154; #BIOSTATS-APP 104 of 104 |

### Decisions

- R₀ and incubation periods come from reviews or official pages. Where sources disagree the table shows the range; nobody's favourite number stands alone.
- The sources are described as they were on 2 January 2027, with the date on the page. NFHS-6 has no haemoglobin test and no infant mortality, and the tool says where to find these figures instead.
- Expected numbers are given to one decimal below 10 and as whole numbers above, and the page shows what a birth rate a tenth lower or higher would do.

## 2027-01-02 · Phase 6a: #BIOSTATS-APP, and a File of Its Own for Each App

Branch `feature/biostats-app`, from `main` after pull request #46. Phase 6 comes before Phase 5, which waits for the spend cap and the list of code holders.

### Built

- **#BIOSTATS-APP** (`/biostats-app/`): 16 tools with their lessons and practice sets, under seven headings of its own, from *Describe* to *Check and Share*. To the statistics of #RESEARCH-APP it adds measures of association, confounding and standardisation, diagnostic accuracy, meta-analysis and stepped-wedge trials.
- **One file per app, with only its own modules**: #EPI-APP falls from 3.3 MB to 1.4 MB. The registry is plain data now; the files of a module carry its id, and the build finds them by it. One start file (`apps/start.jsx`) serves every app.
- **Headings of its own**: an app can list its tools, lessons and practice sets under headings that suit it (`stages` in its settings). #EPI-APP has *Measure*, *Investigate*, *Test and Protect* and *Study*.
- **Two paths**: *Statistics for a Thesis* and *Beyond the t-Test*. A path now names its lessons that only another app has, with a link.
- **Home page**: on a wide screen a heading stands beside its cards; on a phone a card is its title, an arrow and two or three lines, which makes the page a fifth shorter.
- **Wide tables**: a table that is wider than a phone keeps its first column and its caption in view while the rest moves, and the keyboard can scroll it.
- **Lists of lessons and practice sets** show the title and the first words of the lesson or the set, no longer those of the tool.
- **Put right**: the search found nothing for "t-test" with a hyphen, and its examples were the same in every app; the line above the title of a tool named the headings of #RESEARCH-APP in the other apps too; the invented class on the page of results stayed empty where the app lacked its topics; the About page of #EPI-APP named the app itself among the others; #EPI-APP spoke of cards "in build" although it has none.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`, with `WML_XSD` set) | 387 of 387 pass (1 new) |
| Every module in its app | Each app lists each of its modules once; every lesson named as being in another app is there under that title; no link in a tool or lesson leads to a module that the app does not have |
| Wide tables | Every result table drawn twice at five widths from 330 to 540 px keeps its layout. The check found two tables of the meta-analysis that changed it from one drawing to the next, put right before the last runs |
| Pictures | Home, Learn, Practice, path and About pages and Table 1 looked at 360 and 1280 px wide, light and dark |
| Browser smoke tests | #RESEARCH-APP 916 of 916; #EPI-APP 118 of 118; #BIOSTATS-APP 104 of 104 |

## 2027-01-02 · Phase 4g: Paths, Class Tests and the Results of a Class

Branch `feature/research-app-4g`, from `main` after pull request #45. This wave closes Phase 4.

### Built

- **Paths** (`modules/learn/paths.js`, `paths.jsx`): eight orders of lessons, each for one purpose: epidemiology and biostatistics for MBBS, from an idea to a protocol, from data to a paper, systematic review, studies in health programmes, reading a paper, and, in #EPI-APP, called to an outbreak. A path shows what has been read, the best practice score and the next step; a lesson opened from a path leads on to the next one.
- **Competencies**: the two MBBS paths show the 17 competencies of CM6 and CM7 of the NMC curriculum of 2024 in our own words, with their levels and the lessons that serve them. Three (CM7.1 to CM7.3) have no lesson yet, and the page says so. Each lesson names its competencies.
- **Class tests** (`engine/classtest.js`, `modules/practice/test.jsx`): a teacher chooses topics or a path, the depths, 5 to 50 questions and a time. The code of 12 characters holds all of it. It finds every wrong character and every swap of two. The class gets it as a link, as a QR code for the projector (`engine/qr.js`), or as a Word paper in up to four orders, with the answers in a file of their own. On a phone everybody gets the same questions in an order of his or her own, without feedback until the end; a reload loses nothing, and when the time is over the test is handed in.
- **Slip**: at the end a student can send the teacher six lines with the name, the roll number, the result and the answers.
- **Results of a class** (`engine/itemanalysis.js`, `modules/practice/class-results.jsx`): reads slips from a chat export, a form or a file, and lines typed from paper in any of the four orders. It gives the marks, the topics to teach again, the most common wrong answer with the slip behind it, discrimination and KR-20, and a workbook. Names are not stored.
- **Small changes**: the topics of a test have names of their own where a title named the tool; the About page says what there is to learn with; a lesson title that ends in a question mark no longer gets a full stop behind it.
- **References**: 5 added, 525 in all.

### Checked

| Check | Result |
|---|---|
| Competencies | Numbers, levels and core status read in the curriculum (Volume II, 2024, from the copy of a medical college) and compared by a test |
| QR codes | 120 codes (15 texts at 8 masks, versions 1 to 10) equal to those of python-qrcode, module by module; the code on the board read by OpenCV from pictures 360, 1280 and 1920 px wide, also at half size and in the dark theme. The segno library was no reference: it adds a byte of zeros before the filling |
| Codes of tests | 60 tests by lot read back in six ways of typing; in 12 of them every wrong character and every swap of neighbours is refused |
| Questions of a test | Topics and depths spread as evenly as can be, no question twice, the easier ones first; prints of 8 tests kept for this edition |
| Results of a class | KR-20 and the correlation with the other questions as in R (psych), discrimination as worked out in R from ranks, 7 invented classes, largest difference below 1e-10; the workbook worked out again by LibreOffice |
| Pictures | The pages for students and teachers looked at 360 and 1280 px wide, light and dark |
| Engine tests (`npm test`, with `WML_XSD` set) | 386 of 386 pass (23 new) |
| Browser smoke tests | #RESEARCH-APP 912 of 912; #EPI-APP 114 of 114 |

## 2027-01-01 · Phase 4f-2: Lessons and Practice Sets on Writing

Branch `feature/research-app-4f2`, from `main` after pull request #44. With this wave every topic of both apps has its lesson and its practice set.

### Built

- **Lessons and banks**: *So That Others Can Use It* (reporting guidelines; 13 sections, 26 templates), *Before You Send It* (the check of a draft; 13, 26), *Writing the Paper* (12, 26), *From the Journal to the Reply* (13, 26). 34 lessons and 913 templates in all.
- **Figures to try**: a programme described so that a stranger could repeat it; a flow diagram; 100 studies and what is left of them; eight sentences with five mistakes; whether a mean is possible; the middle of an interval; the widest spread; one mistake is enough; a sentence of 45 words that says the same in 15; the three steps of an introduction; author or not; an invitation with six warnings; twenty papers and the mean of their journal; one journal after the other; nine faults and up to eight reviewers.
- **Two parts for all lessons**: `TapLines` (lines to tap, some with a fault, the reason below) and `Hundred` (a field of 100 squares).
- **Promotion rules brought up to date**: the writing tool still gave the NMC regulations of 2022, which named no place in the list of authors. Those of 30 June 2025 ask for one of the first three. The rule now stands once (`PROMOTION` in `engine/authors.js`), for two tools, the lesson and a question.
- **Other rules for India**, each once, with its dates: levels of matching text in a thesis (UGC, 2018), the end of the CARE list (UGC, 2025), and who can pay the charge of an open journal (ONOS). The journal tab of the publishing tool shows them.
- **Wording**: in the lessons and the new questions a reader, a patient or a reviewer is no longer "he". Questions of earlier waves keep their words, since their codes may be in use.
- **References**: 32 added, 520 in all.

### Checked

| Check | Result |
|---|---|
| Answers | 28 calculated templates worked out again in Python from the numbers in the question, 60 questions each (sets for the flow diagrams, all possible sums for the GRIM test, the two-point distribution for the largest SD, binomial distribution) |
| Reading | One question of every template read through with its answer, wrong options and working; ten corrected, among them a working that named options by their order although the order changes |
| Sources | Claims with a name and a year held against the abstract. The regulations of the NMC (2025) and the guidelines of ONOS read, those of the UGC (2018, 2025) from copies of their text |
| Pictures | Every lesson looked at 1280 and 360 px wide, and 36 states of the figures after clicks |
| Engine tests (`npm test`, with `WML_XSD` set) | 363 of 363 pass (4 new) |
| Browser smoke tests | #RESEARCH-APP 874 of 874; #EPI-APP 76 of 76. The first run found one list too close to the slider above it, put right before the last |

## 2027-01-01 · Phase 4f-1: Lessons and Practice Sets on Evidence and Results

Branch `feature/research-app-4f`, from `main` after pull request #43. Phase 4f is done in two halves: this one, and then reporting, final check, writing and publishing.

### Built

- **Lessons and banks**: *Critical Appraisal* (12 sections, 26 templates), *Meta-Analysis* (14, 26), *How Sure Are We? GRADE* (12, 26), *Saying What You Found* (11, 26), *An Analysis That Runs Again* (11, 26). 30 lessons and 809 templates in all.
- **Figures to try**: a drug that does nothing and three small flaws; a quality scale of one's own, which chooses another best trial each time; patients who are missing; a tablet that seems to prevent deaths because of the day on which the clock starts; two trials in one pot; a forest plot part by part; one trial after the other; I² that climbs while the effects lie no further apart; five small trials and a large one under two models; trials that stay in a drawer; an effect and how sure one is of it, in one sentence; the GRADE ladder; one risk ratio and three people; where an interval ends; one result with parts left out; six faults in a first table; SD and SE; a p-value worked out again from its interval; five lines of R and Python, line by line; what is wrong with a line; a seed.
- **Code in questions**: text between « and » is shown as code. The Word paper leaves the marks out.
- **Funnel plot on a phone**: the name of the axis was cut at both ends, in the meta-analysis tool as well. It now stands on two lines.
- **Plain buttons** had the grey of the browser in four places. They now have the colour of the other buttons.
- **Result of a practice set**: a long word without a space (the path of a file) no longer widens the page.
- **References**: 38 added, 488 in all.

### Checked

| Check | Result |
|---|---|
| Answers | 37 calculated templates worked out again in Python from the numbers in the question, 60 questions each (inverse-variance weights, t and normal distributions, merges and filters as sets, rounding by the rule of four) |
| Reading | One question of every template read through with its answer, wrong options and working |
| Sources | Claims with a name and a year held against the abstract or the full text. The table on digits follows the full text of Cole (2015) line by line |
| Code | The five lines of the lesson were run in R and in Python on the same made-up file, and the page shows what they printed. The error messages are those of R |
| Pictures | Every lesson looked at 1280 and 360 px wide, and 50 states of the figures after clicks. Corrected: six tables whose most important column was out of sight on a phone, a picture with tiny numbers, a funnel plot whose hidden trials hardly changed the result (now a drug that does nothing, which seems to work once half of the disappointing small trials are hidden) |
| Engine tests (`npm test`, with `WML_XSD` set) | 359 of 359 pass (5 new) |
| Browser smoke tests | #RESEARCH-APP 874 of 874 (two of them on a second run: the check itself had compared two kinds of space); #EPI-APP 76 of 76 |

## 2027-01-01 · Phase 4e: Lessons and Practice Sets on Planning

Branch `feature/research-app-4e`, from `main` after pull request #42.

### Built

- **Lessons and banks**: *Asking a Research Question* (10 sections, 26 templates), *Finding What Is Known* (12, 28), *Objectives, Hypotheses and Variables* (11, 26), *Questionnaires* (11, 26), *Data Management* (11, 26), *Ethics and Registration* (12, 27), *Timeline and Budget* (12, 26).
- **Figures to try**: a question with a part left out; how many patients there will be, and the smallest fall that so many can show; one trial with four answers (estimands); two words and three operators; a search that grows; capture and recapture of papers; one pair of eyes or two; a verb and what it promises; one blood pressure and many definitions; what is wrong with an item; twelve arrows; a question of a knowledge test; a coin that keeps a secret; the same four people on two sheets; five mistakes to be found; gaps that add up, and gaps filled with the mean; 120 people without names, and who can still be recognised; an information sheet in two versions; the review to expect; a timeline that grows; patients who disappear; the longest chain; what is left of the power; one team or six.
- **Single ethics review** (new in 2026): the ethics tool asks whether a study runs at more than one institution, and then says that one registered committee can review for all sites, with its conditions and its source. The sentence stands once (`SINGLE_REVIEW` in `engine/ethics.js`). The lesson and the practice set have it as well.
- **Marking**: units with a raised figure are read ("22.4 kg/m²", "22.4 kg/m2").
- **Lesson pages**: a table that shows a spreadsheet stays a table on a phone, and scrolls in its own box; "₹" and its number hold together in a calculation.
- **References**: 50 added, 450 in all.

### Checked

| Check | Result |
|---|---|
| Answers | 47 calculated templates worked out again in Python from the numbers in the question, 60 questions each (binomial distribution, sets, products of arrays, values with a given SD whose gaps are filled) |
| Reading | One question of every template read through with its answer, wrong options and working; twelve corrected |
| Sources | Claims with a name and a year held against the abstract or the full text. Dropped before use: four statements that could not be confirmed. The ICMR website searched for newer rules: this is how the single ethics review was found |
| Pictures | Every lesson looked at 1280 and 360 px wide, and 30 states of the figures after clicks. Corrected: two timelines redrawn with words at a readable size, labels that lay on each other, a class name that clashed, "Nobody are" |
| A wrong number | The lesson on the research question estimated the smallest fall a study can show with a shortcut (9% where the tested formula gives 11%). It now uses the function of the sample size tool |
| Engine tests (`npm test`, with `WML_XSD` set) | 354 of 354 pass (8 new) |
| Browser smoke tests | #RESEARCH-APP 874 of 874; #EPI-APP 76 of 76 |

## 2027-01-01 · Phase 4d: Lessons and Practice Sets on Designs and Costs

Branch `feature/research-app-4d`, from `main` after pull request #41.

### Built

- **Lessons and banks**: *Sampling and Randomisation* (12 sections, 28 templates; in both apps), *Trials and Operational Research* (10, 27), *Stepped-Wedge Trials* (10, 26), *Qualitative and Mixed Methods* (11, 26), *Costs and Cost-Effectiveness* (12, 26).
- **Figures to try**: 24 houses drawn from 120 in four ways, with 400 such samples below; villages drawn by size; a large sample that leans; an allocation list that can be guessed; an operation that does nothing, analysed in three ways; the margin of a non-inferiority trial; how often a useless drug "works" when one looks five times; a roll-out period by period; what the calendar does to a plain comparison; a growing effect that a simple model turns into harm; one topic asked in three ways; the chance of hearing a view; six quotations sorted into themes; a quiet clinic and a busy one; the cost-effectiveness plane; money now or later; the area under a year; snakebite against back pain; extended dominance; an acceptability curve.
- **Marking**: answers in rupees may be typed in lakh or crore ("1.25 lakh", "₹ 0.0125 crore"), with the minus sign on either side of the rupee sign.
- **Plots**: the label of a marked point moves to the foot of the plot when the curve is high; numbers under the axis are grouped from 10,000 and never run into each other.
- **The threshold for a QALY** and its source stand once (`WTP_INDIA`, `WTP_SOURCE` in `engine/economics.js`), for the tool and the lesson.
- **References**: 14 added, all checked in PubMed, 400 in all.

### Checked

| Check | Result |
|---|---|
| Answers | 39 calculated templates worked out again in Python from the numbers in the question, 60 questions each (binomial and hypergeometric distributions, least squares, the roll-out as a matrix, areas by integration). The estimate of the simple stepped-wedge model for a growing effect, and its weights, by generalised least squares in NumPy |
| Reading | One question of every template read through with its answer, wrong options and working. Corrected: a wrong option that was true, a question about neighbours that no committee would like, two sentences with a wrong verb |
| Abstracts | Claims with a name and a year held against the abstract or the full text. Two sentences said more than the source and were cut back |
| Pictures | Every lesson looked at 1280 and 360 px wide. Corrected: a colour that did not exist (black boxes), labels on a curve, blocks of an allocation list that broke across lines, lists that touched the control above them |
| Engine tests (`npm test`, with `WML_XSD` set) | 346 of 346 pass (5 new) |
| Browser smoke tests | #RESEARCH-APP 872 of 872 (two of them after the test itself had learnt that "₹ 5,000" holds together); #EPI-APP 76 of 76 |

## 2027-01-01 · Phase 4c: Lessons and Practice Sets on Statistics

Branch `feature/research-app-4c`, from `main` after pull request #40.

### Built

- **Lessons and banks**, in both apps: *Regression* (12 sections, 31 templates), *Time to an Event* (11, 31), *Do They Agree?* (9, 27).
- **Figures to try**: a line to be drawn through twelve children, with its residuals; one odds ratio and many risks; the price of cutting a measurement in two; two Kaplan-Meier curves read month by month; what a hazard ratio does to a curve; events against patients; competing risks; a device that is spoilt by a slider while the correlation stays at 0.99; kappa when the disease becomes rare; alpha by the number of items.
- **The same data twice**: the lesson on regression adjusts for smoking in the data that the lesson on confounding stratifies, and the two lessons lead to each other.
- **Plots**: survival curves can carry their names at the end of the line (for readers who do not see the colours); the limits on a Bland-Altman plot have the same number of decimals; the label of a marked point stands clear of a second line.
- **Questions**: "p = 0.03" stays on one line.
- **References**: 14 added, all checked in PubMed, 386 in all.

### Checked

| Check | Result |
|---|---|
| Answers | 41 calculated templates worked out again in Python from the numbers in the question, 60 questions each (SciPy, NumPy, statsmodels for kappa; areas by integration) |
| Reading | One question of every template read through with its answer, wrong options and working. Corrected: two questions whose wrong options belonged to another disease |
| Abstracts and texts | Claims with a name and a year held against the abstract, or the full text where PubMed Central has it. One sentence on repeated measurements said more than could be confirmed, and was cut back |
| Engine tests (`npm test`, with `WML_XSD` set) | 341 of 341 pass (3 new) |
| Browser smoke tests | #RESEARCH-APP 872 of 872; #EPI-APP 76 of 76 (every lesson at three depths and every practice set worked through, at 320 and 1280 px) |

## 2026-12-26 · Phase 4b: Lessons and Practice Sets on Epidemiology

Branch `feature/research-app-4b`, from `main` after pull request #39.

### Built

- **Lessons and banks**, in both apps: *Frequency, Association and Impact* (11 sections, 31 templates), *Confounding and Standardisation* (10, 28), *How Good Is a Test?* (10, 26), *Vaccines and Screening Programmes* (9, 26), *Choosing a Study Design* (10, 26). In #EPI-APP only, beside its tool: *Investigating an Outbreak* (11, 27).
- **Figures to try**: the pool of prevalence, an odds ratio against the relative risk behind it, the same people standardised to other ages, a thousand people tested, a cut-off with its ROC curve, net benefit against the threshold, herd immunity, lead time, three epidemic curves, the size of an epidemic left alone, a design named by two questions, regression to the mean.
- **Marking**: "3.5 per 100" is read as 3.5, and "35 per 1,000" is accepted for the same answer.
- **Tables**: the frame around a table was drawn twice, which showed on phones; it is drawn once now, in the tools as well. The label of a point on a ROC curve stands clear of the curve.
- **References**: 23 added, all checked in PubMed, 372 in all.

### Checked

| Check | Result |
|---|---|
| Answers | 61 calculated templates worked out again in Python from the numbers in the question, 60 questions each (SciPy; statsmodels for the Mantel-Haenszel odds ratio; a root finder for the final size of an epidemic) |
| Reading | One question of every template read through, with its answer, its wrong options and its working. Corrected: a survey in which worms were said to follow from low marks, place names that exist, an unclear request |
| Banks and codes | The same tests as in 4a: 360 sets of each bank, 15 kept as prints |
| Engine tests (`npm test`, with `WML_XSD` set) | 338 of 338 pass (6 new) |
| Browser smoke tests | #RESEARCH-APP 872 of 872; #EPI-APP 76 of 76 (the new lessons and sets go through the same checks as those of 4a) |

### Decisions

- The lesson on outbreaks follows its tool: #EPI-APP has both, #RESEARCH-APP neither.
- Where an example needs numbers (attack rates, a cohort, a score), they are invented and said to be so. Claims about the world carry a reference.

## 2026-12-26 · Phase 4a: Lessons and Practice Sets, the First Four

Branch `feature/research-app-4a`, from `main` after pull request #38.

### Built

- **Lesson page** (`modules/learn/page.jsx`): one text at three depths, with a line that says what the next depth adds; the contents beside the text on a desktop and folded above it on a phone; figures to try with sliders; a question to check yourself from the practice bank; tables of words that become blocks on a phone; a tick for lessons read; a print layout.
- **Practice page** (`modules/practice/page.jsx`, `engine/practice.js`): eight questions, marked with the working; usual slips named ("You divided by n. Divide by its square root"); a set left for a tool goes on where it stopped; a review at the end and a second round of the questions missed; the best score at each depth on the card. For a class: the code of the set (I1234: depth and number), a link that opens it, and a question paper in Word with the answers on a page of their own.
- **Lessons and banks**: *Reading a p-Value* (rewritten: 8 sections, 24 templates), *Describing Data* (11 sections, 28 templates), *Choosing a Test* (10 sections, 30 templates), *Sample Size and Power* (8 sections, 26 templates).
- **References**: 22 added, all checked in PubMed. Two papers stood in the list twice, under two names, and now stand once; a test keeps it so.

### Checked

| Check | Result |
|---|---|
| Answers | Every calculated template worked out again in Python from the numbers in the question (SciPy), 60 questions each |
| Banks | 360 sets for each bank: eight different questions, options without repeats, the right answer marked right as the page shows it, no holes in the text |
| Codes | 15 sets of each bank kept as prints, so that a code given to a class keeps its questions |
| Question papers | Two opened in LibreOffice and looked at; both valid against the Word schema |
| Engine tests (`npm test`, with `WML_XSD` set) | 332 of 332 pass (14 new) |
| Browser smoke tests | #RESEARCH-APP 872 of 872; #EPI-APP 76 of 76 (new: every lesson at three depths and every practice set worked through, at 320 and 1280 px; one set in detail) |

### Decisions

- A set number shared before this change (only for p-values, and the app was not yet linked from the homepage) gives other questions now. From here on a code keeps its questions.
- An intermediate or advanced set opens with two questions of the depth below.
- The answers of the sample size bank use z = 1.96 and 0.84, as printed tables do; 4pq ÷ L² is accepted, with a note.

## 2026-12-26 · Phase 3i-4: Costs and Cost-Effectiveness

Branch `feature/research-app-3i4`, from `main` after pull request #37.

### Built

- **Engine** (`engine/economics.js`), by the Indian reference case (Sharma 2023). *Cost of a service*: items by kind with the share used for the service; equipment, buildings and training spread over their years of use at 3% a year; the view of the health system, or of the health system and the patients; the cost of one person; one-way sensitivity analysis, widest range first; checks for what is usually forgotten (staff time, equipment that was a gift, overheads). Costs over several years and prices of an earlier year. *Options*: dominance, extended dominance, ratios along the frontier, net benefit at a threshold, the most a new option may cost, the bill for the district. *Trial*: differences by Welch's t, the ratio with Fieller's interval found as the thresholds at which the net benefit does not differ from zero, net benefit, bootstrap, the cost-effectiveness plane and the acceptability curve; from the data of the people or from the numbers of a paper. *DALYs*: whole years as in the GBD since 2010, with 3%, or with 3% and age weights; by new cases or by prevalence; WHO's standard for years lost (2026) and 73 disability weights to choose from. *QALYs*: the area under the utilities of two groups, with a warning when they begin apart.
- **Tool**: *Costs and Cost-Effectiveness*, in #RESEARCH-APP, kept in the study plan (the data of a trial stay in memory). A costing workbook with a formula for every line; six figures in black, white and grey; R and Python code for the trial; an example trial (simulated). Links from the reporting checklists (CHEERS 2022) and the trials tool.
- **Threshold**: India has not adopted an official figure. The page gives the base that the national study recommends (one GDP per head, about ₹ 2.44 lakh per QALY, Department of Health Research, 15 December 2026), a published estimate from six states (₹ 2,12,307, Chugh 2026) and 30% of GDP per head (de Carvalho 2023). It leaves the choice to the user, and asks for the source and the year.
- **References**: 22 added, 329 in all; 20 checked in PubMed, one on the site of WHO and one of the Press Information Bureau.

### Checked

| Check | Result |
|---|---|
| Costs | 40 random services against exact fractions; the yearly cost of equipment against a loan paid back year by year; the formulas of 15 workbooks worked out by LibreOffice from files with wrong stored sums |
| Frontier and ratios | 300 random sets of options, a third of them with ties and points in line, against the range of thresholds at which each option has the highest net benefit |
| Trials | 24 random trials against SciPy's Welch test on the net benefit of each person, and against the same arms from their summary numbers; the interval of the ratio as the roots of its p-value; the bootstrap against 1,00,000 samples drawn by NumPy |
| DALYs and QALYs | 105 and 30 cases against numerical integration |
| Disability weights | Every number compared with the tables it was read from (2013 weights as printed by Nomura 2021; three of 2010 from Salomon 2012) |
| Generated code (`npm run test:code`) | 128 Python and 128 R scripts, 1,350 checks, none failed (new: four for cost-effectiveness) |
| Engine tests (`npm test`, with `WML_XSD` set) | 318 of 318 pass (22 new) |
| Browser smoke tests | #RESEARCH-APP 854 of 854 (new: 26 checks at two widths; the damaged plan extended to it); #EPI-APP 58 of 58 |

### Left open

- No converter from EQ-5D-5L answers to Indian utilities: the coefficients of the value set (Jyani 2022) are in the journal only.
- No decision trees or Markov models, and no probabilistic sensitivity analysis of a model.
- The weights are those of 2013. WHO uses its own for vision, hearing, infertility, dementia, intellectual disability and low back pain; the page says so.

## 2026-12-26 · Phase 3i-3c: Timeline and Budget

Branch `feature/research-app-3i3c`, from `main` after pull request #36.

### Built

- **Engine** (`engine/project.js`). *Field work*: the people to approach, the team-days and the months for visits to villages, homes or schools (a team does not share a day between two places; refusals and lost days are allowed for), or the months for patients who come to a clinic; the teams or sites needed for the time there is. *Timeline*: a first draft for seven kinds of study; checks of the order (nobody enrolled before ethics approval, CTRI before the first participant, analysis after the last), of the length against the field work and the grant, and of field work in the monsoon, with the starting months that avoid it; a Gantt figure in black, white and grey for the page and for a phone; the same timeline as an editable shaded table. *Budget*: heads as Indian funders ask for them (Patil 2019), lines with their numbers from the field work and the timeline but never a price, a rise in pay, contingency and overheads, totals by head and year in figures and in words (crore, lakh), checks, and the justification in the same order.
- **Engine** (`engine/xlsx.js`): a small writer of Excel workbooks, with formulas, styles, frozen headings and lists to choose from.
- **Tool**: *Timeline and Budget*, in #RESEARCH-APP, kept in the study plan. Word files for the timeline and the budget; a workbook with a formula behind every sum.
- **Data management**: the form for ODK and KoboToolbox is now one workbook that can be uploaded as it is, instead of two CSV files to paste together.
- **Fix** (`engine/docx.js`): a shaded table cell without text would have been written without a paragraph, which Word refuses. No earlier file had such a cell; a test now looks at every cell.
- **References**: 3 added and checked in PubMed, 307 in all. The first draft allows four months for ethics approval, because approval took a median of 102 days at one Mumbai hospital (Shetty 2024). All other durations are guesses, and the page says so.

### Checked

| Check | Result |
|---|---|
| Team-days | 120 plans against a diary kept day by day (`tools/refgen/project_ref.py`) |
| Budgets | 60 random budgets against exact fractions; the formulas of 12 worked out by LibreOffice from files with wrong stored sums (in a trial run before, 25 other budgets with 220 sums, all equal) |
| Amounts in words | 351 numbers against num2words (en_IN) |
| Form for ODK | Turned into an XForm by pyxform without a warning |
| Engine tests (`npm test`, with `WML_XSD` set) | 296 of 296 pass (16 new) |
| Browser smoke tests | #RESEARCH-APP 802 of 802 (new: 17 checks at two widths; the damaged plan extended to it); #EPI-APP 58 of 58 |
| Word files and workbooks | Valid against the ISO/IEC 29500 schema; pages looked at in LibreOffice |

### Left open

- The forms of ICMR (extramural, STS) are not built in: they wait for the current formats (3f).
- The pay scales of project staff are not given: funders change them.
- Not opened in Microsoft Word or Excel themselves.

## 2026-12-26 · Phase 3i-3b: Writing and Publishing

Branch `feature/research-app-3i3b`, from `main` after pull request #35.

### Built

- **Engine** (`engine/manuscript.js`): the manuscript as a skeleton for 12 kinds of paper. The headings hold what the study plan and My results already give (the design, the people, the place and the time in one sentence; the objectives; the variables by role; sample size and sampling; ethics; the tests that the results name; tables numbered as they appear; results in the order of the objectives), and every entry of the reporting guideline that is still open becomes a prompt with its number. The introduction and the discussion follow Leboeuf-Yde and Gudex (2026); the prompts for the limitations are the points to watch of the design. A design without a guideline (narrative review, case series, screening method) is not said to follow one.
- **Engine** (`engine/authors.js`): the 14 CRediT roles and the four ICMJE conditions, with checks (a role that does not make an author, an analyst or writer nobody named, an AI tool among the authors); ORCID iDs and ISSNs checked by their last digit; the line of authors with numbered affiliations; statements on ethics, registration (and whether it came before the first participant), funding, conflicts, data sharing (the seven ICMJE questions for a trial), earlier versions and thanks; the use of AI placed as the ICMJE asks (acknowledgements, methods, cover letter) or in a section of its own as Elsevier asks, with the nine GAMER items as a table.
- **Engine** (`engine/peer.js`): journals side by side, with six indexes, the 13 signs of Shamseer (2017) and unwanted invitations, and the limits against the pasted draft; a decision letter split into its reviewers and points; checks of the replies (missing, rude, vague, without a page); the reply as a Word file, each comment in a grey box with the reply and the change.
- **Tools**: *Writing the Paper* (manuscript, authors, statements and title page) and *Journal and Peer Review* (choosing a journal, cover letter, reply to reviewers), both in #RESEARCH-APP and kept in the study plan. The chosen journal sets the limits of the draft check; the counts on the title page come from the pasted draft. For reviewers who must not see the names, the manuscript leaves out the statements and the name and number of the ethics approval.
- **Word files** (`engine/docx.js`): a manuscript layout (12-point Times New Roman, double spacing, line and page numbers); paragraphs that open with words in bold.
- **References**: 12 added and checked in PubMed, 304 in all.

### Checked

| Check | Result |
|---|---|
| Reporting guidelines | Every entry of all 12, in every version and with RECORD, has exactly one place; each design leads to the guideline its card names |
| Check digits | 63 ORCID iDs and 64 ISSNs against python-stdnum; every single wrong digit and exchanged pair tried was found |
| Engine tests (`npm test`, with `WML_XSD` set) | 280 of 280 pass (28 new) |
| Browser smoke tests | #RESEARCH-APP 768 of 768 (new: 27 checks of the two tools at two widths; the damaged plan extended to them); #EPI-APP 58 of 58 |
| Word files | Seven kinds, valid against the ISO/IEC 29500 schema; pages looked at in LibreOffice |
| Pages | Looked at at 1280, 360 and 320 px with every section open: no errors, no sideways scroll |

### Left open

- The splitting of decision letters was tested on 17 made-up letters laid out as five systems send them, not on real ones. A letter that is split wrongly can be mended by numbering its points.
- The regulations on publications for promotion are described as they stood in 2022 (Mondal 2022). A later version could not be read, so the page tells the reader to look up the one in force.
- The skeleton gives sentences and prompts; it does not write the introduction or the discussion. Drafting waits for AI Mode (Phase 5).
- Not tried in Microsoft Word itself, or on a real iPhone.

## 2026-12-26 · Fix: Capitals in Questions, Objectives and Titles

Branch `fix/capitals-in-questions`, from `main` after pull request #34.

- A population, exposure or outcome that began with an acronym lost its first capital ("aSHA workers", "hIV infection", "tB treatment success") in the research question, the objectives, the hypotheses and the titles, since phase 3a. One function now decides this for every tool (`inner` in `engine/format.js`): acronyms, "X-ray", places and peoples, organisms, and names in title case keep their capital.
- A title no longer names the place twice when the population names it already, and always starts with a capital.
- Engine tests 252 of 252 (one new); browser checks 714 of 714 and 58 of 58.

## 2026-12-26 · Phase 3i-3a: Numbers and Style of a Draft

Branch `feature/research-app-3i3`, from `main` after pull request #33. Wave 3i-3 now comes in three parts: this check; writing and publishing; grants.

### Built

- **Engine** (`engine/numbercheck.js`): the numbers of a pasted draft against each other. Percentages with their count and total, whether the total stands beside them, elsewhere in the text, in a table, or is only the one that most percentages share; p-values worked out again from t, F, chi-square or z, after the rules of statcheck (rounding allowed for, one-sided tests if the text says so, a change across 5% named); estimates against their interval, and intervals against their p-value; the cells of pasted tables as shares of the column, the row, a group of rows or a row above; numbers of the abstract that the paper does not have. Each finding is wrong, to look at again, a last digit off, or not to be checked, and quotes its sentence.
- **Engine** (`engine/stylecheck.js`): the points that editors and statistical reviewers raise, each with its reason and source: p = 0.000, p < 0.05 for the value, NS, idle digits, "significant" without a number, trends, "no difference", odds read as risks, multivariate, mean ± SD, correlation, incidence and words of cause by design, claims of priority, gender for sex; abbreviations; the order of tables, figures and numbered references; mixed spelling; and the length against the limits of a journal.
- **Tool**: *Numbers and Style of a Draft*, in #RESEARCH-APP (and later #BIOSTATS-APP and #CM-EPI-BIO-APP). The points download as a Word list, for the author or for a student. The reporting tool and this one share the pasted draft in memory; it is never stored.
- **References**: 12 added and checked in PubMed, 292 in all.

### Checked

| Check | Result |
|---|---|
| Accuracy on papers not used for tuning | The check was tuned on published papers in rounds, each time on new ones. The contradictions it reported were there in print in 8 of 16, 3 of 7, 5 of 5, 15 of 38 and 9 of 12; the finished check, in 137 papers read once (Indian studies, 2020 to 2026), 11 of 13. The two misreadings were then corrected. The page gives the last figure |
| Engine tests (`npm test`, with `WML_XSD` set) | 251 of 251 pass (24 new): every count and total up to 60 at three roundings; statistics and their own p-values; the examples of statcheck; the misreadings found on the way |
| Browser smoke tests | #RESEARCH-APP 714 of 714 (new: 17 checks of the tool at two widths; the damaged plan extended to it); #EPI-APP 58 of 58 |
| Word files | Three lists, valid against the ISO/IEC 29500 schema; pages looked at in LibreOffice |
| Speed | 17,000 words with 660 numbers in about 0.2 s on this machine |

### Left open

- Tables pasted as pictures are not read, and superscript citations lose their place when text is copied, so the order of references is checked only when they stand in square brackets.
- The page can miss a contradiction: how many was not measured.
- Not tried in Microsoft Word itself, or on a real iPhone.

## 2026-12-26 · Phase 3i-2: Critical Appraisal, Risk of Bias and GRADE

Branch `feature/research-app-3i2`, from `main` after pull request #32.

### Built

- **Engine** (`engine/appraisal.js`): 19 appraisal tools. RoB 2 with its versions for cluster and crossover trials; ROBINS-I (the seven domains of 2016) and ROBINS-E; QUADAS-3 and QUADAS-2; PROBAST+AI for evaluating a model; the Newcastle-Ottawa Scale for cohort and case-control studies; AMSTAR 2; and eight JBI checklists (randomised trials, quasi-experimental, cross-sectional as revised in 2026, case-control, prevalence, case series, case report, qualitative). Domains, order, judgements and the rule for an overall judgement as published; the questions in our own words. The figure for all studies (each study, or the share with each judgement) in black, white and grey, with green, yellow and red as a choice; sentences for the methods and the results; a Word form for one study and a Word file for all.
- **Two reviewers** (same file): one reviewer's judgements copied as a table and pasted by the other, or brought from Excel (words, first letters or marks, in the tool's order or under headings, robvis files included); the agreement and kappa before discussion; each difference settled by keeping one judgement or taking the other.
- **Engine** (`engine/grade.js`): GRADE for each outcome. The absolute effect from a risk, odds or hazard ratio or a risk difference and a baseline risk; hints on imprecision (the interval against the smallest difference that matters, or no effect; the optimal information size), large effects, publication bias and, from the other tools, risk of bias and heterogeneity; the rating for trials, non-randomised studies with or without ROBINS-I, prognostic factors, and prevalence or risk; the conclusion in GRADE's words for its certainty and size; results that were not pooled; the summary of findings table with its footnotes and the evidence profile.
- **Tools**: *Critical Appraisal and Risk of Bias* and *Certainty of Evidence (GRADE)*, both kept in the study plan. The meta-analysis tool sends its pooled result to GRADE (with the participants, the median risk in the comparison groups, I² and the prediction interval) and can take the overall risk of bias as its subgroups. The review card in the design chooser, the PRISMA checklists and the reporting tool lead to both.
- **Shared**: smaller type in Word tables with many columns; tables of words wrap in every cell; a figure can start at its left edge on a phone; long unbroken names wrap in headings, rows and buttons.
- **References**: 27 added and checked in PubMed or at JBI, 280 in all.

### Checked

| Check | Result |
|---|---|
| Appraisal tools against their sources | Domains, judgements and overall rules read in the papers or official pages: PMC11795937 (RoB 2), PMC9536247 (its domain for clusters), the abstracts of CD002769.pub6 and CD014871.pub2 (for crossover trials), PMC5062054 (ROBINS-I), PMC11098530 (ROBINS-E), the QUADAS website and the QUADAS-3 explanation paper, PMC11931409 (PROBAST+AI), PMC5833365 (AMSTAR 2), and open papers that print the JBI questions. The items of the Newcastle-Ottawa Scale, and the order of the questions in the 2023 JBI checklist for trials, are from knowledge: its official page could not be read |
| Overall judgement | Every combination of judgements for the domain-based tools (about 96,000) against a rule written the other way round |
| GRADE | 135 risks against a calculation from 2 x 2 cells, a search and a constant hazard (`tools/refgen/grade_ref.py`); the optimal information size; nine published rows from three Cochrane reviews (CD013398.pub3 and pub4, CD015890.pub2); 15,360 combinations of reasons; the two conclusions of CD013398.pub4 word for word |
| Engine tests (`npm test`, with `WML_XSD` set) | 227 of 227 pass (32 new) |
| Browser smoke tests | #RESEARCH-APP 680 of 680 (new: 41 checks of the two tools at two widths, with their Word and PNG downloads read back; the damaged plan extended to both); #EPI-APP 58 of 58 |
| Word files | 41 files (every tool, all studies and one study; three summaries of findings), and 18 more saved while odd text was in every box, all valid against the ISO/IEC 29500 schema; pages looked at in LibreOffice |
| Unusual use at 320 px, dark theme | Odd text in every box and random presses of every button, 981 steps: no page errors; four places scrolled sideways with a name of 300 letters, and were corrected; none on the second run |

### Found on the way

- Two headings of the PRISMA study-selection file of phase 3i-1 came out as plain text, because their kind of block had been given a name that the Word writer does not know. Corrected; the tests now check every kind of block.
- A new style for the order of outcomes had the name of one in use, and would have changed the agreement and diagnostic tools. The old style is used instead.
- By our calculation, the absolute effects from hazard and odds ratios in the summary of findings table of CD015890.pub2 (undernutrition and tuberculosis) are those of a baseline of 111 per 1,000, though the table says per 100,000: a hazard ratio of 12.43 is given as 657 more per 100,000, and its stated baseline gives about 1,260 more. The reference file notes it.

### Left open

- ROBINS-I version 2 was a draft in November 2025. When it is final, the seven domains here become six.
- JBI's cohort checklist, revised in 2025, is left out: its questions could not be read. ROBINS-E and the Newcastle-Ottawa Scale cover cohorts.
- The tools give the domains and the judgement, without the signalling questions and algorithms of the official forms; the page says so and links to them.
- PROBAST+AI's part on the quality of model development is not included.
- Not tried in Microsoft Word itself, or on a real iPhone.

## 2026-12-26 · Phase 3i-1: Reporting Checklists

Branch `feature/research-app-3i1`, from `main` after pull request #31. Phase 3i now runs in four waves: checklists; appraisal, risk of bias and GRADE; writing, publishing and grants; health economics.

### Built

- **Engine** (`engine/guidelines.js`, `engine/reporting.js`): 15 checklists. STROBE for cross-sectional, case-control and cohort studies, with RECORD beside the items it extends; SPIRIT 2025; TREND; SQUIRE 2.0; CARE; STARD 2015; GRRAS; TRIPOD+AI for developing or evaluating a model; PRISMA 2020, its abstract, PRISMA-P, PRISMA-ScR, PRISMA-DTA and PRISMA-S; CHEERS 2022. Numbers, order and names as published; what to report in our own words. CONSORT, TIDieR, COREQ, SRQR and GRAMMS stay in the trials and qualitative tools and are linked.
- **Check of a draft** (`engine/draftcheck.js`): a pasted paper is read by its headings, and for each entry of STROBE (with RECORD) or PRISMA 2020 the tool shows the sentence that seems to report it, where it stands and the words that matched, or what to add. The places can go into the blank entries of the checklist, with an undo. The draft is not saved and does not leave the device.
- **PRISMA 2020 flow diagram** (`engine/prismaflow.js`): numbers left blank are worked out from the others, and typed numbers that do not fit are named with the sum they break; other sources and updated reviews; the paragraph for the results; a Word file with the records from each source and the reasons for exclusion.
- **Tool**: *Reporting Checklists*, with tabs to find the guideline, fill in the checklist, check a draft and draw the diagram. Kept in the study plan, except the draft. Every design card in the chooser now opens its checklist; the search, meta-analysis, results and trials tools lead here; and entries link to the tool that produces what they ask for.
- **Shared**: labels of notes and checks in normal case instead of small capitals, in both apps (no eyebrow labels).
- **References**: 17 added and checked in PubMed, 253 in all.

### Checked

| Check | Result |
|---|---|
| Checklists against their sources | Every number, its order and, where the source names its items, every name, read from the original tables by script (`tools/refgen/guidelines_ref.py`); TREND, GRRAS, PRISMA-ScR and PRISMA-DTA were read page by page from the official forms. TRIPOD+AI's marks for development and evaluation match. Each description was read again against the item |
| Engine tests (`npm test`, with `WML_XSD` set) | 195 of 195 pass (19 new), with 300 random reviews through the flow diagram and one number changed in each |
| Check of a draft on published papers | Tuned on 14 papers from PubMed Central, then tried on eight kept apart (PMC10771138, PMC6150969, PMC7014305, PMC7649635, PMC8275413, PMC8575193, PMC8740801, PMC9210525): 145 of the 158 sentences shown (92%) were about the right entry, judged by reading each one. The causes of the other 13 were then corrected, so 92% is the figure to quote; the tool quotes it |
| Browser smoke tests | #RESEARCH-APP 598 of 598 (new: 36 checks of the tool at two widths, with its Word and PNG downloads read back; the damaged plan extended to it); #EPI-APP 58 of 58 |
| Word files | 22 files (every checklist and variant, three flow diagrams), all valid against the ISO/IEC 29500 schema; pages looked at in LibreOffice |

### Found on the way

- "Funding: Nil" without a full stop was taken for a subheading, so the entry on funding was reported missing. Short answers under such headings now count as text.
- A trial's checklist tab would have opened with STROBE: it opens with SPIRIT, and points to CONSORT in the trials tool.

### Left open

- The check matches words. It cannot judge reporting, and how often it misses an entry that is worded differently has not been measured.
- Only STROBE and PRISMA 2020 can be checked against a draft. The other lists would need rules of their own, tuned on papers of each kind.
- PRISMA-NMA, CROSS, CHERRIES, StaRI, GATHER, CONSORT-AI, STARD-AI and TRIPOD-LLM are named with their references, without a checklist.
- Not tried in Microsoft Word itself, or on a real iPhone.

## 2026-12-24 · Phase 3g-3: Stepped-Wedge Trials

Branch `feature/research-app-3g3`, from `main` after pull request #30.

### Built

- **Engine** (`engine/stepped.js`): the number of clusters, the people in each, or the power, for proportions, means and rates; different people in each period or the same; a period left out after each switch; several periods before the first switch or between switches; a correlation that stays the same or fades; the smallest effect a design detects; the power if the correlations are not as assumed; what parallel trials would need; checks on weak spots; the dates of the roll-out; the figure; a published Indian trial as the example (SMARThealth India); and a random order of named clusters with equal shares of each group at every step, rebuilt from its seed.
- **Tool**: *Stepped-Wedge Trials*, with tabs for sample size, schedule and random order. The plan as a Word file (design, roll-out table, dates, assumptions with a place for each source, sensitivity, parallel designs, randomisation, analysis), following the CONSORT extension; the order in a Word file of its own. The roll-out figure as PNG or SVG. R and Python scripts. Everything kept in the study plan, which also gives the intervention, comparison and outcome for the text. The design chooser, the Sample Size tool and the trials tool link to it.
- **Shared**: shaded cells in Word tables; figures with a phone version shrink to fit a tablet; space above the figures, code, lists and plots that touched the block before them in nine tools.
- **References**: 12 added and checked in PubMed, 236 in all.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`, with `WML_XSD` set) | 176 of 176 pass. New: 320 cases against generalised least squares on individual measurements and plain searches (`tools/refgen/stepped_ref.py`); the published design effects, study sizes and power of Hemming and Taljaard 2016 (tables 2, 3 and 5), of the tutorial of Hemming and colleagues 2020, of Hemming, Lilford and Girling 2015 and of Hughes-Gooding and colleagues 2026; Baio and colleagues 2015 within one cluster; Hussey and Hughes's and Hayes and Bennett's formulas; the power that Peiris and colleagues (2019) planned; every cluster as likely to fall at any step (6,000 seeds) |
| Simulated trials (`tools/refgen/stepped_sim.R`: 5,000 for each design and effect, analysed with `lmerTest`) | Calculated against simulated power, by Satterthwaite's method: 4 clusters 73% and 74%; 6 clusters 79% and 80%; 10 clusters 89% and 89%; 12 clusters with a period left out 60% and 61%; 17 clusters 80% and 81%; 20 clusters 87% and 86%. False positives at a 5% level: normal distribution 9.6% with 4 clusters and 8.3% with 6; t distribution 7.4% and 6.5% |
| Code export (`npm run test:code`) | 124 Python scripts (642 checks) and 124 R scripts (636 checks), 0 failed |
| Browser smoke tests | #RESEARCH-APP 526 of 526 (new: 29 checks of the tool at two widths, with its Word and PNG downloads read back; the damaged plan extended to it); #EPI-APP 58 of 58. New for both: `all-tools.mjs`, which opens every tool on every tab at two widths (25 tools and 67 views; 8 tools and 23 views) for errors, sideways scroll and blocks that touch |
| Word files | All valid against the ISO/IEC 29500 schema; pages looked at in LibreOffice |
| Unusual use at 320 px, dark theme | Odd text in every box and random presses of every button, 356 steps: no page errors, no sideways scroll. Designs of 86 periods and long names in Odia hold at 320, 700 and 1280 px |

### Found on the way

- The degrees of freedom first chosen (clusters less periods less one, from a paper on GEE) are far too strict for a mixed model: 53% power against 89% in simulated trials with 10 clusters. The simulations showed it before anything was released.
- Two steps with a period left out after each never have clusters in both conditions at once: the tool says so instead of giving a number.
- **A lost link, in the live apps since the design chooser began to keep its answers in the address.** One browser run in seven stopped at a link that never opened. The chooser wrote its answers into the address one frame after it was drawn, even if a link had been followed in between, and so put the reader back on the chooser: 51 of 150 links followed at that moment were lost. It now writes only to its own address; none of 480 are lost, and both suites check it.
- Figures, code blocks, numbered lists and plots stood against the block above them in nine tools, because their own `margin:0` cancelled the space between blocks. Fixed in the stylesheet and checked in every tool from now on.

### Left open

- The tutorial of Hemming and colleagues (2020) gives 69% power after one more cluster in one example; the same inputs give 65% here and in the reference. Its other results agree, so the tests leave that figure out.
- Clusters of unequal size are handled by advice (enter the harmonic mean, which errs on the safe side), not by a calculation. Effects that grow with time since the switch are left to the analysis plan.
- The app does not run mixed models. The R script gives the model as a comment.
- Not tried in Microsoft Word itself, or on a real iPhone.

## 2026-12-24 · Phase 3g-2: Qualitative and Mixed Methods

Branch `feature/research-app-3g2`, from `main` after pull request #29.

### Built

- **Engine** (`engine/qualitative.js`): five approaches with whom to choose, what to collect and how many; nine ways of sampling; information power; a sampling plan by kind of participant, with the hours, pages and days it brings; prompts on the wording of interview questions; a timetable for the guide; thematic saturation by base size, run length and threshold, from counts or from lists of codes, with 1,000 random orders of the interviews; six ways to analyse and seven strategies for trustworthiness; themes, codes and quotations read from pasted lines; four mixed methods designs with a diagram, the joint display and its checks; COREQ (32 items), SRQR (21) and GRAMMS (6), described in our words.
- **Tool**: *Qualitative and Mixed Methods*, with tabs for approach and sample, topic guide, saturation, analysis and themes, mixed methods and checklists. Word files for the sampling plan, the guide, the themes with the codebook, the joint display and each checklist; the saturation chart and the design diagram as PNG or SVG; everything kept in the study plan. A SPIDER question carries over, and the planned sample carries into the mixed methods design. The design chooser, the question builder and the trials tool link to it.
- **Kept consistent**: the protocol text and the checks do not claim saturation for reflexive thematic analysis (Braun and Clarke 2021), phenomenology or case studies, or apply the rule tested on interviews to group discussions.
- **Shared**: `modules/tools/planshared.jsx` (pieces of the planning tools), `engine/svgtext.js` (text in figures), text boxes that grow with what is typed, wider boxes for sentences on a desktop (consent form and TIDieR too), figures with a version drawn for a phone, a bold first line in Word table cells, and questions kept on the page of their probes.
- **References**: 15 added and checked, 224 in all.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`, with `WML_XSD` set) | 158 of 158 pass. New: the worked example of Guest and colleagues (6+2 at 5%, 10+2 at 0%); a second implementation on 2,000 random sets; published ranges at their limits; the group-discussion timetable of Moser and Korstjens; each wording prompt, and good questions that raise none; what each protocol text may and may not claim; item counts of the checklists; no text outside a figure at either width; odd entries in every function |
| Code export (`npm run test:code`) | 121 Python scripts (634 checks) and 121 R scripts (628 checks), 0 failed |
| Browser smoke tests | #RESEARCH-APP 462 of 462 (new: 35 checks of the tool at two widths, with its Word and PNG downloads read back; the damaged plan extended to it); #EPI-APP 50 of 50 |
| Word files | All valid against the ISO/IEC 29500 schema; pages looked at in LibreOffice |
| Unusual use at 320 px, dark theme | Odd text in every box and random presses of every button, 348 steps: no page errors, no sideways scroll |
| Trial figures | Identical to before the text helpers moved |

### Found on the way

- Word files with two properties out of order: shipped first, as pull request #29.
- Long DOIs ran past the edge of their panel at 320 px, on every page with references: they wrap now.
- A figure hidden on phones held the arrowhead that the phone version pointed to: each has its own.

### Left open

- The sources give no usual number for case studies, and the ranges for the other approaches are tentative, as their authors say; the tool says so too.
- Saturation is worked out for one kind of participant at a time; the app keeps one set of counts.
- Not tried in Microsoft Word itself, or on a real iPhone.

## 2026-12-24 · Fix: Word files in the order the Word schema fixes

Branch `fix/word-file-order`, from `main` after pull request #28.

- **Found** while building Phase 3g-2, by validating the app's Word files against the ISO/IEC 29500 schema: bullets and the title style had two properties the wrong way round. LibreOffice and python-docx, used in the earlier checks, read them in any order; Word may refuse or offer to repair such a file. All the Word files were affected: consent forms, trial registration sheet, TIDieR, indicators and the CONSORT checklist.
- **Fixed** in `engine/docx.js`. The files validate against the schema.
- **Guard**: `tests/engine/docx.test.mjs` checks the order of every element in a document holding every kind of block, and validates against the schema itself when `WML_XSD` names it. Both checks fail on the old code.
- **Checked**: engine tests 144 of 144 with `WML_XSD` set; browser tests 392 of 392 (#RESEARCH-APP) and 50 of 50 (#EPI-APP). Not opened in Microsoft Word itself, which this machine does not have.

## 2026-12-24 · Phase 3g-1: Trials and Operational Research

Branch `feature/research-app-3g1`, from `main` after pull request #27 (Phase 3e). Started on 12 December, finished on 24 December.

### Built

- **Trials engine** (`engine/trials.js`): participant flow read and checked (everyone assessed, randomised, allocated, lost, excluded and analysed must add up; reasons asked for; clusters counted at every stage in a cluster trial), a results paragraph, and the CONSORT flow diagram as SVG for two to four groups; the CONSORT 2025 checklist (30 items, 42 entries, as published); PRECIS-2's nine domains with a wheel and a sentence; TIDieR's 12 items for a protocol or a report; the eight implementation outcomes of Proctor and colleagues and the five RE-AIM dimensions; the three hybrid types of Curran and colleagues, and operational research that assigns nothing; checks on planned indicators.
- **Tool**: *Trials and Operational Research*, with tabs for the intervention, PRECIS-2, implementation, participant flow and the CONSORT checklist, each with an example; Word files for the description, the indicators and the checklist; the figures as PNG for Word or SVG for a journal; everything kept in the study plan. The design chooser's trial and evaluation cards link to it, and it links back to design, sample size, randomisation and registration.
- **Word tables** (`engine/docx.js`): a header row repeated on each page, rows that do not split across pages, column widths.
- **Figures** (`ui/figure.jsx`): white paper in either theme, scrolled inside their frame on a phone starting from the middle, saved at three times their size.
- **Layout**: cards, question groups and headings in stacked panels keep their distance from what is above them, on every page; long unbroken text wraps.
- **References**: 7 added and checked: TIDieR, PRECIS-2, Proctor 2011, RE-AIM 2019, Curran 2012, StaRI and Zachariah 2009.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 142 of 142 pass. New: the checklist against the published table; flow counts worked by hand, for individuals and for clusters; each kind of mismatch; the diagram's boxes; the wheel; TIDieR by stage; indicators; the examples pass their own checks; Word tables read back by python-docx; characters XML does not allow; nothing in the source newer than the oldest supported browsers |
| Code export (`npm run test:code`) | 121 Python scripts (634 checks) and 121 R scripts (628 checks), 0 failed |
| Browser smoke tests | #RESEARCH-APP 392 of 392 (new: 17 checks of the tool at two widths, with its Word and PNG downloads; the damaged plan extended to it; every page opened as on an older iPhone); #EPI-APP 50 of 50 |
| Diagram text | Measured in a browser with Arial and a wider fallback: no line wider than its box, even with Odia names and very long words |
| Unusual use at 320 px, dark theme | Odd text in every field, four groups, wrong counts, every checklist entry: no page errors, no sideways scroll |
| Older pages | Ten pages compared before and after the spacing change |

### Found on the way

- **Both live apps failed to start on iPhones with iOS 16.3 or older, from 12 December (Phase 3d) until this release.** The questionnaire prompts used a regular expression with a lookbehind, which Safari reads only from 16.4. The build passed it on as a call that fails while the page loads, so the whole app stayed blank. The pattern is gone, `Object.hasOwn` with it, and two guards are new: `tests/engine/compat.test.mjs` keeps such code out of the source, and `tests/e2e/older-browser.mjs` opens every page of each app in a browser stripped of what Safari 15 lacks. Run against the old build, the second one fails, as it should. It imitates an old iPhone; it is not a test on one.
- Text copied from a PDF can carry a control character that nobody sees, and one of them made the Word file impossible to open. This was already true of the consent documents from Phase 3e. The Word writer and the figures now drop such characters.

## 2026-12-12 · Phase 3e: Ethics and Registration

Branch `feature/research-app-3e`, from `main` after pull requests #24 to #26 (Phases 3b to 3d) were reviewed and merged.

### Built

- **Word writer** (`engine/docx.js`): .docx files made in the browser with no library: the six XML parts Word needs in a stored ZIP archive (CRC-32 by table), A4 with 2 cm margins, Calibri, title and two heading levels, bullets, signature lines and page breaks; [INSERT: ...] placeholders highlighted in yellow.
- **Ethics engine** (`engine/ethics.js`): the risk category of ICMR 2017 Table 2.1 from what the study uses and what participants go through (interview, examination, non-invasive samples, a small blood sample, a drug or device, an invasive procedure; a placebo or withheld treatment; children, people who cannot consent, a new diagnostic in pregnant women); the type of review from section 4.8 and Table 4.2 (exemption for public data and the five other kinds the table lists, only without identifiers; expedited for non-identifiable records and minimal risk; full review for a minor increase or more, vulnerable participants or deception); the consent to plan (waiver under section 5.7 and Box 5.2; parents or representatives; assent by age, Box 6.6; community permission that does not replace individual consent; an impartial witness and thumb impression; the participant's language); a methods sentence. Each reason cites its table, section or box.
- **Consent documents**: the information sheet in the order of Box 5.1, the consent form, a written assent form for 12 to 17 years and a record of oral assent for 7 to 11 years, worded for adults, parents or representatives, with a count of the ten essential elements filled in.
- **Registration**: whether the study is a clinical trial (ICMJE), CTRI before the first enrolment (ICMR 2017, section 3.7), PROSPERO for systematic reviews, and the 24 items of the WHO Trial Registration Data Set (version 1.3.1) filled in from the study plan and the consent fields, as a table and a Word worksheet.
- **Tool**: *Ethics and Registration*, with tabs for the review category, the consent documents and trial registration; answers and fields kept in the study plan. The FINER check's advice on ethics points to it.
- **Robustness**: a page that fails to render now shows a message and a way back instead of a blank app. The objectives, data management and ethics tools read a damaged study plan without failing.
- **From the review of 3b to 3d**: the literature search says when a year is not four digits instead of dropping it silently; unused imports removed from eight tools; the p-values reading list in Vancouver style; CLAUDE.md records that each wave is reviewed and merged as it is finished.
- **References**: 4 added and checked: the ICMR 2017 guidelines (the PDF on ICMR's bioethics site); ICMJE on clinical trial registration; the WHO Trial Registration Data Set; CTRI.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 129 of 129 pass. New: the Word writer (CRC-32 check values, the archive read back, highlighting, python-docx); risk and review for each example in Tables 2.1 and 4.2; exemption only for the listed kinds; consent requirements; the methods sentence; the consent documents in Box 5.1 order with the assent forms of Box 6.6; the essential-element count; registration advice; the 24 WHO items in order and filled from the plan; the year warning |
| Code export (`npm run test:code`) | 121 Python scripts (634 checks) and 121 R scripts (628 checks), 0 failed |
| Browser smoke tests | #RESEARCH-APP 356 of 356 (new: expedited and full review, assent by age, exemption for programme evaluation and meta-analysis, answers kept after a reload, the Box 5.1 count, parents' documents with both assent forms, the Word download, CTRI for a trial with the 24 items, tables fitting a phone, a damaged plan); #EPI-APP 48 of 48 |
| Word files | Read with python-docx 1.2.0 and converted to PDF by LibreOffice: styles, highlighted placeholders and page breaks as intended |
| Unusual use at 320 px | Every box ticked and unticked, every source and reader, odd text in every field, a damaged plan in storage: no page errors, no sideways scroll |

### Found on the way

- Table 2.1 lists a small blood draw as a minor increase over minimal risk, which sends a survey with a finger-prick haemoglobin test to full review. The tool says so, and says the committee decides.
- A damaged study plan in storage could stop a tool from rendering and blank the whole app. Each page now sits behind an error boundary, and the tools that read the plan check its shape.

## 2026-12-12 · Phase 3d: Questionnaires and Data Management

Branch `feature/research-app-3d`, stacked on Phase 3c.

### Built

- **Questionnaire engine** (`engine/questionnaire.js`): the item CVI with the modified kappa (pc = C(N, A) 0.5^N; fair from .40, good from .60, excellent above .74), S-CVI/Ave and S-CVI/UA; Lawshe's CVR with the exact one-tailed binomial critical value for the panel size and exact p for each item; prompts on wording (two things joined by and or or, negatives and double negatives, leading openings, vague or absolute words, abbreviations, missing time frames, statements instead of questions, sensitive topics) and on answer options (fewer than five or more than nine, agree-disagree anchors), after AMEE Guide 87; the six stages of cross-cultural adaptation (Beaton and colleagues 2000).
- **Tool**: *Questionnaire Design and Validation*, with tabs for wording, content validity (counts per item or each expert's ratings; CVI or CVR), translation and reliability (links to the agreement tool's alpha, kappa and ICC).
- **Codebook engine** (`engine/codebook.js`): safe variable names; codes as "1 = Yes"; checks on each entry; the codebook table; a data entry sheet; a REDCap data dictionary (18 columns; text with integer, number or date_dmy validation, radio, checkbox, yesno, notes; limits, identifier and required flags); XLSForm survey and choices sheets (types, required, constraints with messages, choice lists, a shared yes_no list); a printable case record form; checks of a dataset against the codebook (not a number, not a whole number, out of range, not a listed code, missing when required, not a real date, after today, duplicate IDs), with a query list and the names found on one side only; codebook entries from the study plan's variables.
- **Tool**: *Data Management*, with the codebook kept in the study plan (from the plan's variables, the example, or typed), downloads of each form, and a data check with an example survey that has one entry error of each kind.
- **Links**: the variable list in Objectives, Hypotheses and Variables links to the codebook.
- **References**: 11 added and checked: AMEE Guide 87 (Artino and colleagues 2014); Boynton and Greenhalgh 2004; Lynn 1986; Polit and Beck 2006; Polit, Beck and Owen 2007; Lawshe 1975; Ayre and Scally 2014; Beaton and colleagues 2000; Harris and colleagues 2009 (REDCap); the XLSForm specification; Van den Broeck and colleagues 2005.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 116 of 116 pass. New: the modified kappa against Polit, Beck and Owen's Table 4 (eight rows); the CVR critical values against Ayre and Scally's Table 3 (15 panel sizes); scale indices; wording and option prompts; names and codes; the REDCap and XLSForm rows field by field; the case record form; every query on a small dataset; the example survey's nine planted errors |
| Code export (`npm run test:code`) | No generator changed in this wave; the 3b run passed with 0 failures |
| Browser smoke tests | #RESEARCH-APP 326 of 326 (new: wording prompts, CVI from counts and from ratings, CVR with its critical value, the codebook ready to export and kept after a reload, a bad name flagged, the data checks, tables fitting a phone); #EPI-APP 48 of 48 |

### Found on the way

- Polit, Beck and Owen's table computes the modified kappa from rounded I-CVI and pc, so two of its rows are .01 above the exact value. The tests check the exact value to within .011, and the formula on the table's own inputs to two decimals.
- Their .78 rule is meant for reported values: 7 of 9 experts (.778) counts. The tool rounds to two decimals before comparing.

## 2026-12-12 · Phase 3c: Literature Search and References

Branch `feature/research-app-3c`, stacked on Phase 3b.

### Built

- **Search engine** (`engine/literature.js`): concepts of free-text words and MeSH headings, joined with OR inside a concept and AND between concepts; the PubMed User Guide's field tags, phrases and proximity (`"iron folic"[tiab:~3]`, title and abstract or title only); the June 2024 wildcard rule (four characters before the first `*`); MeSH with or without narrower headings, or as major topic; limits for years, English, animal-only studies and NOT; the Cochrane Highly Sensitive Search Strategies for randomised trials, both 2008 versions in PubMed format, line for line as Cochrane publishes them. The search comes as a numbered history for an appendix and as one line for PubMed.
- **British and American spellings**: with a field tag PubMed does not map them, so each concept offers the missing spelling (anaemia and anemia, haemoglobin, paediatric, oesophageal, diarrhoea, caesarean, -isation and -ization after listed stems, centre, programme), including truncated stems (anaem* and anem*). Words such as epidemic, exercise and leucovorin are left alone.
- **Reference engine** (`engine/references.js`): reads PubMed format (.nbib), RIS and BibTeX (Google Scholar, with its accents); writes Vancouver style as in the NLM samples for the ICMJE Recommendations (journal articles, books, chapters, theses, web pages, and reports or books read online); writes RIS for Zotero, Mendeley or EndNote; finds duplicates by DOI, PMID or title and year; names missing details.
- **Tool**: *Literature Search and References*. Concept cards (start from the research question in the study plan, or the iron and folic acid example), spelling buttons, MeSH look-up links, limits, the search with "Run in PubMed" and "Copy search", the line-by-line history, PRESS-style checks and a methods sentence. The search is kept in the study plan. The reference tab takes pasted text or a file, and has options for et al., dates, DOI, PMID and numbering, entry by hand for reports, books, chapters, web pages and theses, copy and RIS download.
- **Links**: the research question builder links to the search.
- **References**: 7 added and checked: the PubMed User Guide; the NLM Technical Bulletin on wildcards (June 2024); Cochrane's PubMed filters (Cochrane Work); PRESS 2015 (PubMed 27005575); PRISMA-S (PubMed 33499930); the NLM samples of formatted references; the ICMJE Recommendations (updated January 2026).

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 106 of 106 pass. New: terms, phrases, wildcards and proximity; the search with the Cochrane filter, line by line and as one line; limits; spellings both ways; checks; names in the three export formats; page ranges; the NLM samples character for character (journal article with and without the full date, more than six authors, organisation as author, book, chapter, dissertation, web page) and a WHO report read online; RIS round trip; duplicates |
| Code export (`npm run test:code`) | No generator changed in this wave; the 3b run passed with 0 failures |
| Browser smoke tests | #RESEARCH-APP 300 of 300 (new: the example search and its PubMed link, the search kept after a reload, the Cochrane filter lines, spelling buttons, the wildcard rule, concepts from the CoCoPop question, Vancouver output and et al. after three); #EPI-APP 48 of 48 |

### Found on the way

- RIS and PubMed format both use `TI  - `, so RIS is recognised first by its `TY  - ` line.
- The remaining copies of the download code (variables, My results) now use the shared helper too.

## 2026-12-12 · Phase 3b: Sampling and Randomisation

Branch `feature/research-app-3b`, from `main` after the merge below.

### Built

- **Engine** (`engine/sampling.js`): simple random samples without replacement (Floyd's algorithm); systematic samples with a fractional interval, so exactly n units come out and every unit has the chance n/N; stratified samples with proportional or equal allocation (largest remainders, never more than a stratum holds); clusters selected with probability proportional to size by the systematic method; allocation lists by simple randomisation or permuted blocks of sizes chosen at random, with a separate list for each stratum. Every list comes from a seed.
- **Tool**: *Sampling and Randomisation*. The sample tab takes a frame as N numbered units or a pasted list of names or IDs, strata with their sizes, or clusters with their populations; it shows the selected units, the cluster worksheet (cumulative population and the selection points), checks on the frame and on non-response, a sentence for the methods section, and a CSV that opens correctly in Excel. The randomisation tab takes arms, a ratio, block sizes and optional strata, and adds checks on concealment (SNOSE or central allocation, block sizes kept from recruiters, the seed kept away from them). Opens from the address with `tab` and `method`.
- **Design chooser**: trial designs link to the allocation list; surveys, analytical cross-sectional studies and case-control studies (for population controls) link to the sample tab, at PPS selection when the plan uses cluster sampling.
- **References**: 5 added, each checked on PubMed: Altman and Bland (1999); Schulz and Grimes (2002) on generating sequences and on concealment; Doig and Simpson (2005) on SNOSE; Bennett and colleagues (1991) on the EPI cluster survey (no DOI; linked to its PubMed record).

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 97 of 97 pass. New: samples reproduce from the seed with no repeats; every unit equally likely in simple random and systematic samples (30 000 draws each); strata add up; PPS worked by hand (six villages, start 1,234) and, over 20 000 draws, each village hit m x size/total times; blocks balance within every block and honour a 2:1 ratio |
| Code export (`npm run test:code`) | 121 Python scripts (634 checks) and 121 R scripts (628 checks), 0 failed |
| Browser smoke tests | #RESEARCH-APP 276 of 276 (new: a seeded simple random sample, the systematic interval, the PPS example, a balanced block list, tables fitting a phone, and a cluster survey in the design chooser opening the tool at PPS); #EPI-APP 48 of 48 (new: scripts and the sampling sentence name #EPI-APP) |

### Found on the way

- A PPS start drawn from 1 to SI gives the first person in each interval no chance of being a selection point. The start is now drawn evenly over (0, SI], which gives every person the chance 1/SI; a start typed from a random number table must still lie from 1 to SI.

## 2026-12-12 · Pull Requests #11 to #19 Merged; Review

- The owner asked for the pending pull requests to be merged. #11 to #19 were merged in order, each retargeted to `main` once the one before it was in (merge commits, as for Phases 0 and 1). PR #3 (homepage refresh, opened in October for review) conflicts with `main` and was left open.
- Cloudflare Workers Builds deployed `main` (ea3701a) without errors.
- On `main` after the merge: engine tests 92 of 92; code export 121 + 121 scripts, 0 failed; smoke tests 258 of 258 and 44 of 44; a fresh build reproduces both committed apps except for the build date.
- Fixed in 3b from this review: scripts exported from #EPI-APP said #RESEARCH-APP and used its file names; the p-value practice score was stored under `research:` in every app, and the apps share one origin; the download code existed twice; a PubMed link was labelled "Full text"; example texts used the old spelling of the district.
- For the owner: both live apps show planned modules with their phase (`showPlanned` is true in both configs), and the site's home page does not yet link to /research-app/ or /epi-app/.

## 2026-11-21 · Phase 3a: Research Question, Objectives and Variables

Branch `feature/research-app-3a`, stacked on Phase 2f.

### Built

- **Engine** (`engine/question.js`): the research question as a sentence from five frames (PICO(T) for interventions, PECO for exposures, population, index test, reference standard and target condition for test accuracy, CoCoPop for prevalence and incidence, SPIDER for qualitative questions); titles that name the design, as STROBE and CONSORT ask in item 1a; primary and secondary objectives; null and alternative hypotheses (two-sided, or one-sided for non-inferiority), or a note when the study estimates rather than tests; the starting list of variables with their roles; the FINER checks. Blank parts stay as `[INSERT: ...]` placeholders.
- **Tools**: *Research Question Builder* (frame the question with Indian examples, the FINER check with advice for each weak point, and title options with word counts) and *Objectives, Hypotheses and Variables* (editable objectives, hypotheses with links to the matching sample size, and variable cards with role, type, unit, operational definition, how and when measured; the list copies as a table or downloads as CSV).
- **Study plan** (`ui/plan.jsx`): the question, the design, the objectives, the hypotheses and the variables, shared by the planning tools and kept in the browser's own storage. The design chooser gains "Use this design in my study plan"; the title then names that design.
- **References**: 6 added, each checked on PubMed: Farrugia and colleagues (2010) on questions, hypotheses, objectives and FINER; Richardson and colleagues (1995) for PICO; Morgan and colleagues (2018) for PECO; Campbell and colleagues (2015) on test accuracy questions; Munn and colleagues (2015) for CoCoPop; Cooke, Smith and Booth (2012) for SPIDER.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 92 of 92 pass. New: the question each frame builds from its example, word for word; placeholders for blank parts; titles with the right article and the place as typed; objectives and hypotheses by frame; variable roles; FINER gaps; every frame leads to a design-chooser goal and checked references |
| Code export (`npm run test:code`) | No generator changed in this wave; the last run (Phase 2f) passed with 0 failures |
| Browser smoke tests | #RESEARCH-APP 258 of 258 (new: a CoCoPop question, its goal carried into the design chooser, the design saved to the plan and named in the title, the objective and variables drafted from the question, the variable table fitting a phone); #EPI-APP 44 of 44 |

## 2026-11-21 · Phase 2f: Outbreak Toolkit (#EPI-APP)

Branch `feature/research-app-2f`, stacked on Phase 2e. This completes Phase 2.

### Built

- **Engine** (`engine/outbreak.js`): dates and times of onset read day first (or month first when asked), from ISO dates, month names and spreadsheet day numbers, with 24-hour or am/pm times, all as UTC; the epidemic curve by hours, days or Monday-start weeks, stacked by group, with the interval suggested as about a quarter of the average incubation period (CDC); the probable period of exposure counted back from the first case, the peak and the last case (CDC); attack rates with Wilson intervals; food-specific attack-rate tables for a cohort of everyone at the meal or for cases and controls, ranked by the risk or odds ratio, with the share of cases who ate each item; the incubation period from a common exposure, with Sartwell's geometric mean and dispersion factor.
- **Tool** (`modules/tools/outbreak.jsx`, Outbreak Investigation), in #EPI-APP and (from Phase 7) #CM-APP, not #RESEARCH-APP: a line-list panel (case column, date and time of onset, date order, the common exposure, the case definition, and the dates that did not read), then four tabs: *Epidemic curve* (from the line list or from typed counts by date; the shaded probable period of exposure and the exposure itself drawn on the curve), *Attack rates* (from everyone at risk in the line list, or cases with typed numbers at risk and their source), *Food-specific* (from Yes/No columns or typed counts), and *Incubation period*. Each gives checks, a report sentence and the references.
- **Plot**: an epidemic curve with touching bars, stacking by group, a mark for the exposure and the shaded probable period of exposure, labelled to fit a phone.
- **#EPI-APP scaffold** (`apps/epi-app/`): config, the E icon and its home page; the build now writes `/epi-app/` as well. It lists the epidemiology tools, the design chooser, sample size and the outbreak toolkit.
- **Example data**: a simulated wedding-lunch outbreak (186 guests, 76 cases, seven food items, onsets day first with times, two cases without a time), labelled as simulated and not real people.
- **Code export**: four new kinds (epidemic curve, attack rates, food-specific table, incubation period), offered only when R and Python can read the dates exactly as the app does.
- **References**: 5 added: Reingold (1998) and Sartwell (1950), checked on PubMed; WHO's guidelines for foodborne disease outbreaks (2008), checked on the WHO publications page; CDC's Quick Learns on the epi curve and on the period of exposure, checked on the CDC website.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 89 of 89 pass. New: dates and times in 15 forms, with impossible dates refused; the 3-hour and daily curves against R's `cut()` on POSIXct times, interval by interval; Monday-start weeks; CDC's example of one-day intervals for a 3 to 4 day incubation period; the probable period of exposure worked by hand; the incubation period, attack rates and the food-specific table against R (quantile type 7, `prop.test`, epiR 2.0.67 `epi.2by2`, `chisq.test`, `fisher.test`) |
| Code export (`npm run test:code`) | 121 Python scripts (634 checks) and 121 R scripts (628 checks), 0 failed |
| Browser smoke tests | #EPI-APP 44 of 44 at 360 px and 1280 px (home, every outbreak tab on the example and on typed counts, the probable period of exposure, tables that fit a phone, a preset link into the design chooser and the 2 × 2 table, dark theme, offline); #RESEARCH-APP 242 of 242 |

### Found on the way

- The script checker caught two generator faults before release: a regular expression for times that lost its backslashes inside a JavaScript template string, and Koopman's interval in R needing `z` defined before it.
- Every app still bundles every module, so #RESEARCH-APP carries the outbreak code without listing it (about 1.15 MB in all). One bundle per app is planned for Phase 6, with code export headers that name the app.

## 2026-11-21 · Phase 2e: Study Design Chooser

Branch `feature/research-app-2e`, stacked on Phase 2d.

### Built

- **Engine** (`engine/designs.js`): two question flows and their rules. *Name a study's design* follows the classification of Grimes and Schulz (2002): who assigned the exposure, whether allocation was random, whether there was a comparison group, and the direction of inquiry, then the finer distinctions (individuals or clusters, crossover, stepped roll-out, prospective or retrospective, how controls were chosen). Tests, agreement, prediction, reviews and qualitative studies are asked about first. *Plan my study* starts from what the study must find out and weighs how common the outcome and exposure are, fixed or brief exposures, existing records, and whether and to whom the intervention can be allocated at random.
- **Catalogue** (`modules/designs.js`): 27 designs, each with how participants are chosen, what it can answer, the measures it gives and cannot give, its main threats, an example where a well-known one exists, the reporting guideline, and a protocol sentence with `[INSERT: ...]` placeholders.
- **Tool** (`modules/tools/designs.jsx`, Study Design Chooser), three tabs: *Plan my study* (the design with the reasons for it and the designs worth considering instead), *Name a study's design* (with the Grimes and Schulz tree drawn and the path so far highlighted), and *All designs*. Answered questions fold to a summary with a Change button. The answers live in the address, so Back from a linked tool returns to them.
- **Links into the tools**: a tool can now be opened ready for a design from its address (`#/tool/measures?tab=two&design=case-control`). Frequency, Association and Impact, Sample Size and Power, Diagnostic Accuracy and ROC, Vaccines and Screening, Confounding and Standardisation, Agreement and Reliability, Regression, and Choose and Run a Test read these presets; `modules/presets.js` lists the values each accepts. Each design card links to the tools that analyse it and to the matching sample size design (with the cluster adjustment switched on: a design effect for cluster sampling, cluster size and ICC for cluster trials), and says plainly where the app cannot yet analyse the design properly.
- **References**: 29 added, each checked on PubMed: Grimes and Schulz (2002, three papers) and Schulz and Grimes (2002); STROBE 2007; CONSORT 2025 and the CONSORT extensions for cluster (2012), crossover (2019), non-inferiority (2012) and stepped-wedge (2018) trials; TREND 2004; RECORD 2015; GRRAS 2011; TRIPOD+AI 2024; PRISMA 2020; CARE 2013; COREQ 2007; SRQR 2014; Hemming and colleagues (2015) on stepped-wedge trials; Bernal and colleagues (2017) on interrupted time series; Maclure (1991); Morgenstern (1995); Rutjes and colleagues (2005); Riley and colleagues (2020); and the examples (the Medical Research Council's 1948 streptomycin trial, Doll and Hill 1950 and 1954, Bang and colleagues 1999, Tripathy and colleagues 2010). STARD 2015 was already listed. A PubMed search found no newer CONSORT extension for cluster, crossover, non-inferiority or stepped-wedge trials, and no newer STROBE, STARD, PRISMA or CARE.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 85 of 85 pass. New: the naming flow gives the expected design and tree path for 26 answer sets covering every branch of Grimes and Schulz (2002); the planning rules give the expected design for 30 answer sets; every complete path through both flows (walked exhaustively) ends in a design in the catalogue, and all 27 designs can be reached; every link, preset value, sample size design and reference in the catalogue exists; the text has no banned words, curly quotes or American spellings |
| Code export (`npm run test:code`) | 111 Python scripts (536 checks) and 111 R scripts (530 checks), 0 failed; no generator changed in this wave |
| Browser smoke test | 242 of 242 pass at 360 px and 1280 px, including a planned case-control study whose links open the 2 × 2 table set for case-control and the case-control sample size, Back returning to the same answers, a changed answer giving a retrospective cohort, a cluster randomised trial named with the tree's randomised branch lit, and all 27 designs listed |

### Found on the way

- A design chooser is only as good as its exits: several designs need analyses this app does not have yet (mixed models for clustered and stepped-wedge trials, segmented regression for interrupted time series, regression for prevalence ratios, conditional logistic regression for matched sets, sample sizes for prediction models, kappa and the ICC). Their cards say so instead of linking to an analysis that would understate the uncertainty.

## 2026-11-21 · Phase 2d: Vaccines and Screening

Branch `feature/research-app-2d`, stacked on Phase 2c.

### Built

- **Engine** (`engine/vaccine.js`): vaccine effectiveness as 1 minus the ratio each design estimates (risk ratio in a cohort or outbreak, rate ratio with person-time, odds ratio in a case-control or test-negative study, the matched odds ratio in matched pairs), each with the association tool's intervals carried across; the screening method of Orenstein and colleagues (1985) with Farrington's (1993) logit interval, or the exact one when fewer than 5 cases were vaccinated or unvaccinated; a published ratio read as VE.
- **Engine** (`engine/diag.js`): two binary tests on the same people, with the paired difference in sensitivity and in specificity by Newcombe's (1998) method 10 and McNemar's test (exact below 25 disagreements); series and parallel accuracy counted directly, with Gardner's conditional covariances and their possible range; combined accuracy from the product rules, with covariances if known; the yield of a screening programme (cases found and missed, false positives, predictive values, people screened and second tests per case found, cost per case found).
- **Tool** (`modules/tools/vaccines.jsx`, Vaccines and Screening), two tabs:
  - *Vaccine effectiveness*: seven designs; from columns of the data or typed counts; the user ticks which values of the vaccination column count as vaccinated and which as the comparison group, so two doses can be compared with none, leaving out one; coverage for the screening method entered or taken from the data; checks on equal exposure, the assumptions of the test-negative design, control selection, small cells, negative VE and the need to adjust for confounders.
  - *Screening programme*: one test, two in series or two in parallel, for a stated population and prevalence (its source asked for in the report sentence); the strategies compared side by side; optional covariances for tests that err together; checks on series against parallel testing, predictive values at low prevalence, and lead-time and length bias.
- **Tool** (Diagnostic Accuracy and ROC): the third tab is now *Compare tests*, opening on two binary tests given to the same people (each test with Wilson intervals, the paired differences, McNemar's test, both tests together counted in series and in parallel).
- **Example data**: a simulated measles outbreak (420 children in six hamlets, with doses of measles-rubella vaccine and whether the card was seen), labelled as simulated and not real children.
- **Code export**: two new kinds (vaccine effectiveness, two tests on the same people). R uses `poisson.test`, `binom.test`, `fisher.test`, `mcnemar.test` and `glm` with an offset for the screening method; Python uses SciPy with the same intervals written out. A vaccination column read from the data keeps the user's choice of values.
- **References**: 8 added (Orenstein and colleagues 1985; Farrington 1993; Jackson and Nelson 2013; Sullivan, Tchetgen Tchetgen and Cowling 2016; Newcombe 1998 on paired data; Gardner and colleagues 2000; Cebul, Hershey and Williams 1982; Macaskill and colleagues 2002), each checked on PubMed. Orenstein and colleagues has no DOI, so the reference list links to its full text in PubMed Central.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 79 of 79 pass. VE against R 4.3.3 (epiR 2.0.67 `epi.2by2` for Katz and Woolf intervals, `poisson.test` and `binom.test` for the exact person-time and matched-pair intervals); the screening method against `glm` with logit coverage as an offset, and Clopper-Pearson limits; Newcombe's method 10 against the 18 rows of his Table III; two tests read from the screening-camp data agree with the accuracy tool, and counted series and parallel accuracy equal the formulas with the conditional covariances; combined tests and programme yield worked by hand |
| Code export (`npm run test:code`) | 111 Python scripts (536 checks) and 111 R scripts (530 checks), 0 failed |
| Browser smoke test | 220 of 220 pass at 360 px and 1280 px, including VE in the measles example for any dose and for two doses against none, the screening method, two tests in series, and two tests on the same children; the new tables fit a phone |

### Found on the way

- R's `glm` at its default convergence tolerance gives the screening-method limits to about 1 in a million; the reference generator tightens it, and the generated R script sets `epsilon = 1e-12`.
- Newcombe's Table III prints 0.8736 for the row (1, 97, 1, 1); the engine's 0.87367 rounds to 0.8737. Every row is held to one unit in the fourth decimal.
- PropCIs, the R package with Newcombe's paired interval, is not available on this machine (CRAN cannot be reached), so his published table is the reference instead.

## 2026-11-21 · Phase 2c: Diagnostic Accuracy and ROC

Branch `feature/research-app-2c`, stacked on Phase 2b.

### Built

- **Engine** (`engine/diag.js`): a binary test against a reference standard (sensitivity, specificity, likelihood ratios, diagnostic odds ratio, Youden's J; in one-sample designs also the prevalence, predictive values and accuracy); predictive values and post-test probabilities at any prevalence; columns read as tests (the values that count as positive, or a cut-off); empirical ROC curves with the AUC, DeLong's variance and CI, and every operating point; cut-offs by Youden's J, closest to the top-left corner, and target sensitivity or specificity; two curves compared on the same people or in independent groups; two published AUCs compared; pROC's automatic direction.
- **Tool** (`modules/tools/diagnostic.jsx`, Diagnostic Accuracy and ROC), three tabs:
  - *Test against a reference*: by how people were recruited (one sample, or with and without the condition separately); from columns of the data or a typed table; predictive values at the prevalence where the test will be used, with its source asked for in the report sentence; predictive values plotted across prevalence; checks for small cells, estimates of 100%, the likelihood-ratio bands of Jaeschke and colleagues (1994), and spectrum and verification bias (STARD 2015, QUADAS-2). This fixes the earlier build's predictive values at the sample prevalence only.
  - *ROC curve*: a numeric marker or ordered categories (the order set by the user, starting from a guess that puts none, mild and severe in that order), or counts by category, with Hanley and McNeil's CT ratings as the example; a table of cut-offs; one cut-off in detail; "Predictive values for this cut-off" carries its counts to the first tab; every cut-off listed.
  - *Compare two curves*: two markers on the same people (DeLong's paired test), one marker in two groups, or two published AUCs.
- **Plots** (`ui/plot.jsx`): ROC curves on a square plot with the chance diagonal and marked cut-offs; curves of proportions against prevalence with interval bands.
- **Example data**: the screening-camp example now serves diagnostic accuracy too, with laboratory haemoglobin below 11 g/dL as the reference standard and HemoCue and graded pallor as the index tests.
- **Shared**: the typed-rows table moved to `modules/tools/epishared.jsx`, used by stratified analysis and the ROC counts.
- **Code export**: three new kinds (accuracy, ROC, two curves compared). R uses `prop.test`, pROC, and epiR's `epi.tests` when it is installed; Python uses statsmodels and scikit-learn with DeLong's variance written out. The script checker now compares infinite results, such as a likelihood ratio when no one without the condition tests positive.
- **References**: 17 added (Altman and Bland 1994, three papers; Deeks and Altman 2004; Simel, Samsa and Matchar 1991; Mercaldo, Lau and Zhou 2007; Youden 1950; Glas and colleagues 2003; Fagan 1975; Jaeschke, Guyatt and Sackett 1994; STARD 2015; QUADAS-2 2011; Ransohoff and Feinstein 1978; Leeflang and colleagues 2013; Perkins and Schisterman 2006; Ewald 2006; Robin and colleagues 2011 for pROC), each checked on PubMed.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 74 of 74 pass. Against R 4.3.3 (`prop.test`, `binom.test`, epiR 2.0.67 `epi.tests`, pROC 1.18.5) and Python (statsmodels 0.15 score statistic for Koopman's interval, SciPy 1.18 exact odds-ratio interval, scikit-learn 1.9 AUC): eight 2 × 2 tables, zero cells included; seven ROC sets, among them Hanley and McNeil's ratings (AUC 0.893, as published), perfect separation and a marker pointing the wrong way; paired and unpaired comparisons; the logit interval of Mercaldo and colleagues checked from its formula |
| Code export (`npm run test:code`) | 95 Python scripts (470 checks) and 95 R scripts (464 checks), 0 failed |
| Browser smoke test | 198 of 198 pass at 360 px and 1280 px, including the three tabs on the screening-camp data, the handover of a cut-off to the accuracy tab, and checks that the new tables fit a phone |

### Found on the way

- pROC's test for two independent curves is not a z test: it refers D to Student's t with Satterthwaite-type degrees of freedom. The engine follows pROC.
- pROC warns when two paired curves point in opposite directions. The generated R script negates a marker whose lower values mean the condition, which gives the same results without the warning.
- R's `fisher.test` upper limits for large odds ratios were 0.4% and 3% out against SciPy (it solves on 1/OR with `uniroot` at the default tolerance); SciPy is the reference for exact limits.
- epiR's `epi.tests` accepts only 2 to 4 digits.

## 2026-11-14 · Phase 2b: Confounding and Standardisation

Branch `feature/research-app-2b`, stacked on Phase 2a.

### Built

- **Engine** (`engine/strat.js`): Mantel-Haenszel estimates for stratified 2 × 2 tables (odds ratio with the Robins-Breslow-Greenland variance; risk or prevalence ratio with the Greenland-Robins variance; risk difference with the Sato-Greenland-Robins variance, Greenland-Robins alongside) and for person-time (rate ratio and rate difference); the Cochran-Mantel-Haenszel test as R's `mantelhaen.test` and the Mantel-Haenszel test for person-time; Breslow-Day with Tarone's correction; inverse-variance tests of homogeneity for ratios and differences; crude against adjusted (the 10% change); direct standardisation with the Fay-Feuer gamma CI and the ratio of two standardised rates; indirect standardisation (SMR) with the exact CI and the exact test.
- **Meta-analysis** (`engine/meta.js`, `modules/tools/meta.jsx`): Mantel-Haenszel (odds ratio, risk ratio, risk difference) and Peto pooling of 2 × 2 counts, with Q, I² and its CI, subgroups and leave-one-out. A "Pooling method" choice sits beside the model; Peto is offered for odds ratios only, with checks for unbalanced arms and large effects (Greenland and Salvan 1990; Bradburn and colleagues 2007).
- **Tool** (`modules/tools/stratified.jsx`, Confounding and Standardisation): three tabs. Stratified analysis by design (cohort or trial, case-control, cross-sectional, person-time), from columns of the loaded data or from typed or pasted strata, with a forest plot of the strata against the crude and adjusted estimates, the measures, the tests, checks for confounding and effect modification, and a report sentence. Direct standardisation of one group or two, with the WHO World Standard Population (2000-2025) filled in for five-year groups or the user's own bands. Indirect standardisation with the expected events in each age group.
- **Shared helpers** (`modules/tools/epishared.jsx`): formatting, checks and level pickers used by the epidemiology tools, moved out of the measures tool.
- **Code export**: three new kinds (stratified analysis, direct standardisation, SMR), and Mantel-Haenszel or Peto pooling in the meta-analysis script. R uses `mantelhaen.test`, metafor's `rma.mh` and `rma.peto`, epitools' `ageadjust.direct` and `poisson.test`; Python uses statsmodels' `StratifiedTable` and writes the remaining formulas out. Results carry the same names in both languages.
- **Report sentences** ask for what the app cannot know: an unnamed stratifying variable, population or standard appears as an `[INSERT: ...]` placeholder.
- **References**: 16 added (Mantel and Haenszel 1959; Cochran 1954; Robins, Breslow and Greenland 1986; Greenland and Robins 1985; Sato, Greenland and Robins 1989; Breslow and Day 1980 and 1987; Tarone 1985; Fay and Feuer 1997; Ulm 1990; Maldonado and Greenland 1993; Greenland 1989; Ahmad and colleagues 2001 for the WHO standard; Yusuf and colleagues 1985; Greenland and Salvan 1990; Bradburn and colleagues 2007), each checked on PubMed or a publisher or library record.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 69 of 69 pass. Against R (`mantelhaen.test`, `poisson.test`, epiR 2.0.67, metafor, epitools) and statsmodels 0.15: six sets of 2 × 2 strata across designs, including zero cells, empty margins and single-person strata; two person-time sets; five direct and six indirect standardisations; Mantel-Haenszel and Peto pooling of three study sets (at least 170 numbers compared with metafor: estimate, SE, CI, p, Q, I² and weights, overall and by subgroup) |
| Code export (`npm run test:code`) | 84 Python scripts (331 checks) and 84 R scripts (325 checks), 0 failed |
| Browser smoke test | 164 of 164 pass at 360 px and 1280 px, including every tab of the new tool, Mantel-Haenszel and Peto pooling in the meta-analysis tool, and a check that the new result tables fit a phone without scrolling |

### Found on the way

- statsmodels' `test_null_odds(correction=True)` subtracts 0.5 even when the deviation is below 0.5, where R's `mantelhaen.test` does not; the generated Python script writes the CMH test out so it matches R and the app.
- epiR's `epi.2by2` stops with an error on very sparse strata; for those sets the references come from metafor and `mantelhaen.test` alone.

## 2026-11-07 · Phase 2a: Frequency, Association and Impact

Branch `feature/research-app-2a`, stacked on the R testing branch. First wave of Phase 2 (epidemiology).

### Built

- **Engine** (`engine/epi.js`): a proportion with the Wilson or Clopper-Pearson CI; a rate with the exact Poisson CI (Garwood); the 2 × 2 table by design, with the risk or prevalence ratio (Katz; Koopman's score interval, found by root-finding so zero and full cells work), the odds ratio (Woolf; exact conditional; mid-p), the difference (Wald; Newcombe), the NNT from the counts as an exact fraction with Altman's CI through infinity; attributable and prevented fractions among the exposed and in the population (Jewell's variances for cohort and case-control data, Miettinen's formula for case-control data); person-time with exact and mid-p CIs conditional on the events and an exact CI for the population fraction; 1:1 matched pairs; Levin's and Miettinen's formulas for a published ratio.
- **Tool** (`modules/tools/measures.jsx`): five panels: proportion or rate; two groups (2 × 2) by design; person-time; matched pairs; population impact. Each works from typed numbers or from columns of the loaded data, shows every interval with the reported one highlighted, lists checks (common outcomes, small cells, crude measures, what the design cannot estimate), and writes a report sentence. Tables are two columns wide so they fit a phone.
- **Code export**: five new kinds (proportion, rate, 2 × 2 by design, person-time, matched pairs); R in base R with Koopman's and Newcombe's intervals written out; Python with SciPy and statsmodels. Results carry the same names in both languages.
- **References**: 18 added, each checked on PubMed or a publisher or library record.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 63 of 63 pass. Against R (stats, epiR 2.0.67, epitools), statsmodels 0.15 and SciPy 1.18: twelve 2 × 2 tables across designs, zero and full cells, protective exposures; five person-time sets; three matched sets; proportions and rates including zero counts. Jewell's cohort variance agrees with the multinomial delta method computed numerically in R |
| Precision notes | R's `fisher.test` and epitools find limits with uniroot's default tolerance (about 1e-4), so they are held to 2e-3; SciPy's exact odds ratio limits and R's definitional mid-p limits are held to 1e-8 |
| Code export (`npm run test:code`) | 66 Python scripts (230 checks) and 66 R scripts (224 checks), 0 failed |
| Browser smoke test | 132 of 132 pass at 360 px and 1280 px, including every panel of the new tool |

### Found on the way

- epiR 2.0.67 reports a "score" risk ratio of 1.84 for 13/2176 against 5/3354, where the ratio is 4.01: its score function reads the table in the wrong order. Its Cornfield interval returns NA for large tables.
- statsmodels' closed-form Koopman interval gives a lower limit of 1.333 for 10/10 against 5/10, where the score statistic reaches 1.96² at 1.269.

## 2026-11-07 · R Scripts Run and Checked

- R 4.3.3 installed in the build environment from Ubuntu's archive, with survival, psych, metafor, car, pROC and afex (CRAN is not reachable from here).
- R scripts now name their results (`res`, `fit`, `m`, `lr`, `cox`) so they can be checked, and no longer need irr, FSA or ResourceSelection: Fleiss' kappa, Dunn's test and the Hosmer-Lemeshow test are written out in base R, the ICC comes from psych, and the Greenhouse-Geisser correction from afex.
- `npm run test:code` runs all 50 R scripts as well as the 50 Python scripts: 111 R checks and 117 Python checks match the app. Tolerances: 1e-9 for closed forms; 5e-4 for metafor's REML and Paule-Mandel and 1e-6 for coxph, which stop at their own convergence thresholds.

## 2026-11-07 · Headings Instead of Eyebrow Labels; Phase 0 and 1 Merged

- The owner asked Claude to merge PRs #4 to #10; all seven merged into `main` with merge commits, in order.
- Eyebrow labels removed across the app, at the owner's request: page headers are breadcrumb, title, optional subheading and lede; home sections have proper headings (Plan, Design, Prepare, Analyse, Synthesise, Report); result panels open with the result as their heading; "Checks" and "References" are subheadings; breadcrumbs, field labels and card tags are in normal case, and card tags sit below the card text. `brand/ews.css` is unchanged (EWS v1.0); the change lives in the app layer.
- Browser smoke test: 108 of 108 pass.

## 2026-10-31 · Phase 1f: R and Python Code Export

Branch `feature/research-app-1f`, stacked on Phase 1e. Phase 1 (statistics) is complete with this wave.

### Built

- **Engine** (`codegen.js`): R and Python scripts from an analysis spec for 29 kinds of analysis: describe; t-tests (from data or summary figures), Mann-Whitney, Wilcoxon (one-sample and paired), ANOVA with Welch and post hoc tests, Kruskal-Wallis with Dunn, Friedman, repeated-measures ANOVA, chi-square (data or typed table), McNemar, Cochran's Q, one and two proportions, correlation, adjusted p-values; linear and logistic regression with reference categories and interactions; Kaplan-Meier, log-rank and Cox; kappa (data or table), Fleiss' kappa with the bootstrap CI, ICC, Bland-Altman (three scales), Cronbach's alpha; meta-analysis for every data type, estimator and option.
- **Matching the app on purpose**: R's exact rules for Mann-Whitney and Wilcoxon carried into Python; Spearman by the t approximation in R (`exact = FALSE`); meta-analysis effect sizes written out with the app's zero-cell rules and RevMan's Hedges' g; the prediction interval on k − 2 df; Wald CIs for odds ratios.
- **"R and Python code for this analysis"** under every result in Describe, Run a Test, Regression, Survival, Agreement and Meta-Analysis: copy, download the script, and download the data as `research-app-data.csv`.
- **Code Export page**: how the scripts work, what each analysis uses, and the data download.
- **Example data generators** moved to `engine/examples.js` so tests can use them (the data are unchanged).

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 55 of 55 pass |
| Generated Python scripts (`npm run test:code`) | 50 scripts run on the example data; 117 numbers compared with the app's engine, all within 1e-8 (Cox coefficients within 2e-4: lifelines' default convergence) |
| R scripts | produced for every case and read through; not run (no R in the build environment) |
| Browser smoke test | 108 of 108 pass, including the code panels at 360 px and 1280 px |

### Open

- Run the R scripts once on a machine with R (or allow an R runtime in the build environment) and add them to `npm run test:code`.

## 2026-10-31 · Phase 1e: Results to Text and Table 1

Branch `feature/research-app-1e`, stacked on Phase 1d.

### Built

- **Engine** (`table1.js`):
  - Table 1 overall and by a group of up to 8 levels: mean (SD), median (IQR, quartiles as in SPSS or R) or n (%); one more decimal than the data; a row for missing values;
  - a suggested summary for each variable (categories for 6 or fewer values, the median when Shapiro-Wilk rejects normality in any group);
  - optional tests chosen as in the test runner (Welch's t or ANOVA, Mann-Whitney or Kruskal-Wallis, chi-square with Yates' correction for 2 x 2, Fisher or Fisher-Freeman-Halton when Cochran's rule fails), marked with footnote letters.
- **Results to Text and Table 1 tool**:
  - the Table 1 builder with per-variable summaries and a first-draft participants paragraph;
  - "My results": every sentence and table added from any tool, kept in this browser, editable, reorderable, copied for Word in one go or downloaded as a page that opens in Word.
- **Every result sentence and table** now has "Add to my results"; "Copy table" puts a real table on the clipboard as well as tab-separated text, so Word and Excel paste rows and columns intact.
- **A caution before p-values in Table 1**, citing the CONSORT 2010 and STROBE explanation papers.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 55 of 55 pass |
| Table 1 against NumPy, SciPy and pingouin | means, SDs and quartiles (types 6 and 7) to 1e-10; Welch's ANOVA and t, Kruskal-Wallis, Mann-Whitney, chi-square and Yates' chi-square to 1e-8; counts, missing rows and dropped participants exact |
| Browser smoke test | 100 of 100 pass, including Table 1 and My results at 360 px and 1280 px |

### Decisions

- p-values in Table 1 are off by default, with a caution, because both CONSORT and STROBE advise against them in baseline and descriptive tables.
- Results are kept in browser storage under the app's own key; if storage is blocked, the page says so and the list lasts for the session.
- Code export moves to its own wave, 1f, so that each script can be run against the app's numbers before release.

## 2026-10-31 · Phase 1d: Agreement, Reliability and Meta-Analysis

Branch `feature/research-app-1d`, stacked on Phase 1c.

### Built

- **Engine**:
  - `agreement.js`:
    - Cohen's kappa, unweighted, linear or quadratic weights, with the Fleiss-Cohen-Everitt standard errors;
    - Fleiss' kappa with the Fleiss-Nee-Landis null standard error, category kappas and a percentile bootstrap CI (2,000 resamples of subjects, fixed seed);
    - the six intraclass correlations with F tests and CIs;
    - Bland-Altman bias and limits of agreement with their CIs and a proportional-bias slope, on the raw, percentage or ratio scale;
    - Cronbach's alpha with Feldt's CI, item-rest correlations and alpha if an item is deleted.
  - `meta.js`:
    - effect sizes: log OR, log RR and RD from 2 x 2 counts (0.5 added to zero cells; double-zero studies left out of ratios), MD and Hedges' g (RevMan formulas), logit proportions, and estimates reported with a CI;
    - inverse-variance fixed and random effects, with τ² by Paule-Mandel, REML or DerSimonian-Laird, the Q-profile CI for τ², the Hartung-Knapp-Sidik-Jonkman CI, the Higgins-Thompson I² interval and the prediction interval;
    - subgroup analysis with the test for subgroup differences, leave-one-out analysis and Egger's test.
  - `random.js`: the seeded generator, now shared by the Monte Carlo Fisher test and the bootstrap.
- **Agreement and Reliability tool**: five tabs (two raters, three or more raters, ICC, Bland-Altman, Cronbach's alpha); kappa from columns or a typed table, with category order for weighted kappa; Fleiss' kappa from one column per rater or per category; a guide to choosing the ICC form (Koo and Li); an optional acceptable limit for Bland-Altman; checks, sentences and references for each.
- **Meta-Analysis tool**: a study table for four kinds of data, typed or pasted from Excel; group and measure names; random or fixed effects; forest plot with subgroups and the prediction interval; summary, subgroup and leave-one-out tables; funnel plot with Egger's test; checks and a results sentence.
- **Example data**: a simulated screening camp of 100 children (pallor graded by three medical officers, haemoglobin by laboratory and HemoCue, MUAC by three Anganwadi workers, a six-item scale with one weak item), labelled as simulated. The meta-analysis examples are labelled as illustrative, not real studies.
- **Fixes**: "None" and "Nil" are no longer read as missing (they are usually real answers); text boxes across the tools now have proper labels; hidden table text no longer widens the page on phones.
- **References**: 16 added, each checked on PubMed, the publisher, RePEc, NIST or the Cochrane site (74 in all).

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 53 of 53 pass |
| Kappa and Fleiss' kappa against statsmodels | kappa and SEs to 1e-10 |
| Fleiss-Nee-Landis null SE against 20,000 simulations | 0.02977 against 0.02967 (0.3%) |
| Bootstrap CI against an independent NumPy bootstrap | within 0.015 |
| ICC and Cronbach's alpha against pingouin | estimates to 1e-11; CIs to pingouin's rounding |
| Pooling against statsmodels | fixed and random effects, τ², I² and HKSJ to 1e-9 (Paule-Mandel 1e-6) |
| REML against direct maximisation of the restricted likelihood (SciPy) | τ² to 1e-6 |
| Q-profile CI and subgroup test against SciPy root-finding and the formulas | to 1e-9 |
| Two pooled examples in the browser against statsmodels | MD 0.37 (0.07 to 0.67), RD −0.066 (−0.098 to −0.034): identical |
| Browser smoke test | 88 of 88 pass (phone and desktop) |

### Decisions

- Fleiss' kappa shows a bootstrap CI, not the asymptotic one, after Zapf and colleagues (2016) found the asymptotic CI covers poorly.
- Meta-analysis defaults to random effects, Paule-Mandel and HKSJ (Veroniki 2016; IntHout 2014), with a note on reproducing RevMan 5's DerSimonian-Laird analysis.
- Mantel-Haenszel and Peto pooling wait for the Phase 2 stratified-analysis engine, so both modules share one tested implementation.

## 2026-10-31 · Phase 1c: Regression and Survival Analysis

Branch `feature/research-app-1c`, stacked on Phase 1b.

### Built

- **Engine**:
  - `linalg.js`: Householder QR least squares, Cholesky solves and inverses.
  - `regression.js`:
    - design matrices with dummy coding, a chosen reference category and an optional two-way interaction;
    - ordinary least squares with leverage, Cook's distance, VIF and drop-term F tests;
    - logistic regression by IRLS with step-halving and a separation check;
    - likelihood-ratio tests, McFadden, Cox-Snell and Nagelkerke R²;
    - Hosmer-Lemeshow (deciles of risk, as R's `hoslem.test`);
    - ROC area with DeLong's SE, classification at 0.5, and events per variable.
  - `survival.js`:
    - Kaplan-Meier with Greenwood variance and log(−log) limits;
    - median survival with the Brookmeyer-Crowley interval;
    - the log-rank test for k groups;
    - Cox proportional hazards with Efron ties and Harrell's C.
- **Regression tool**: linear and logistic models from dataset columns, with:
  - numeric or categorical predictors, a choice of reference category, and an interaction;
  - coefficient and odds-ratio tables, and term tests;
  - checks for residuals, collinearity, influence, events per variable, calibration and separation;
  - residual and Q-Q plots, a ROC curve, and sentences for the results section.
- **Survival tool**:
  - Kaplan-Meier curves with censoring marks and numbers at risk;
  - median survival and survival at chosen times with 95% CIs;
  - the log-rank test with observed and expected events;
  - Cox hazard ratios, unadjusted or adjusted for chosen covariates.
- **Example data**: a simulated cohort of 160 adults on TB treatment, labelled as simulated.
- **Display**: odds, risk and hazard ratios print to two decimals (more below 0.1, one decimal from 10).

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 48 of 48 pass |
| OLS against statsmodels | coefficients, SEs, CIs, R², F, leverage and Cook's distance to 1e-9 or better |
| Logistic against statsmodels and scikit-learn | coefficients and SEs to 1e-7; LR test, McFadden R², AUC; DeLong SE and Hosmer-Lemeshow against their definitions |
| Kaplan-Meier, log-rank and Cox against lifelines | survival and limits to 1e-9, medians and their intervals exact; log-rank to 1e-10; Cox coefficients to 1e-6 (lifelines refitted with tight convergence) |
| Browser smoke test | 62 of 62 pass |

### Decisions

- The null log-likelihood is the closed form; statsmodels fits it iteratively, so the two agree to about 1e-10.
- Wald intervals for odds ratios, labelled as such; the page notes that sparse data call for profile-likelihood or exact methods.
- Models with an interaction show the interaction's test and explain how to read the main effects.

## 2026-10-31 · Phase 1b: Sample Size and Power

Branch `feature/research-app-1b`, stacked on Phase 1a.

### Built

- **Engine** (`engine/samplesize.js`): estimation of a proportion (absolute or relative precision, finite population correction) and of a mean; Buderer's sensitivity and specificity; Fleiss's two proportions with unequal allocation and the continuity correction, with its exact inverse for power; case-control (odds ratio) and cohort (risk ratio) through it; two means, paired means and one mean by the exact noncentral-t search, with the normal formula alongside; one proportion; Connor's paired proportions; correlation by Fisher's z; one-way ANOVA and multiple regression by the noncentral F; Schoenfeld's events for the log-rank test; non-inferiority for proportions and means; design effect and non-response adjustments.
- **Sample Size and Power tool**: 17 designs, the formula for each, the working, adjustments for clustering (cluster size and ICC, or a design effect) and loss, a power curve, and a protocol sentence that marks each assumption needing a citation with [INSERT: source].
- **References**: Lwanga and Lemeshow (WHO 1991), Fleiss, Levin and Paik (2003), Buderer (1996), Connor (1987), Schoenfeld (1983), Julious (2004), Chow, Shao and Wang (2008), Cohen (1988), Killip and colleagues (2004), Charan and Biswas (2013), each checked on PubMed or a library catalogue.

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 44 of 44 pass |
| Against statsmodels | t-test and ANOVA sample sizes to 1e-6 relative, power at fixed n to 1e-9 |
| Against the published formulas, rewritten independently in Python | estimation, Buderer, Fleiss (with and without correction), case-control, Connor, correlation, Schoenfeld, non-inferiority: 1e-12 |
| Worked values | 30% prevalence ±5 points gives 323; 35% vs 20% gives 151 per group with Fleiss's correction (138 without); one-way ANOVA f = 0.25, 3 groups gives 159 in total; a hazard ratio of 0.7 needs 247 events |
| Browser smoke test | 56 of 56 pass |

## 2026-10-31 · Phase 1a: Describe Your Data, Choose and Run a Test

Branch `feature/research-app-1a`, stacked on Phase 0.

### Built

- **Engine**, each file with reference tests:
  - `noncentral.js`: noncentral t (AS 243 as refined in R), chi-square and F, for effect-size intervals now and power later;
  - `range.js`: studentized range (R's ptukey) for Tukey-Kramer and Games-Howell;
  - `describe.js`: summaries, quartiles (SPSS type 6 or R type 7), bias-adjusted skewness and kurtosis, the order-statistic CI for a median, Shapiro-Wilk (AS R94), Wilson intervals;
  - `compare.js`: one-sample, paired, Student and Welch t-tests with exact CIs for Cohen's d; one-way and Welch ANOVA; Levene and Brown-Forsythe; Tukey-Kramer; Games-Howell; repeated-measures ANOVA with Mauchly's test and Greenhouse-Geisser and Huynh-Feldt corrections;
  - `nonparam.js`: Mann-Whitney U and Wilcoxon signed-rank (exact p for small samples without ties, as in R), Hodges-Lehmann estimates and CIs, Kruskal-Wallis with Dunn's comparisons, Friedman;
  - `tables.js`: Pearson and likelihood-ratio chi-square, Yates, adjusted residuals, Cramer's V; Fisher's exact test with the conditional MLE odds ratio and exact CI; Fisher-Freeman-Halton (exact enumeration, seeded Monte Carlo beyond two million tables); McNemar; linear-by-linear trend; Cochran's Q;
  - `correlate.js`: Pearson, Spearman (Bonett-Wright CI), Kendall tau-b (exact or tie-corrected);
  - `proportions.js`: Wilson and Clopper-Pearson CIs, exact binomial test, Newcombe's interval for a difference;
  - `multiplicity.js`: Bonferroni, Holm, Hochberg, Benjamini-Hochberg, Benjamini-Yekutieli;
  - `data.js`: pasted cells, CSV files and number lists into typed columns.
- **Describe Your Data**: numeric summaries with the shape check and the summary to report (Kim 2013 cut-offs), frequency tables with Wilson CIs, cross-tabulation by group, histogram with normal curve, Q-Q plot, box plots, sentences for the results section, copyable tables.
- **Choose and Run a Test**: a five-question chooser and 17 runners (t-tests, ANOVA family, rank tests, chi-square and Fisher, two proportions, McNemar, Cochran's Q, one proportion, correlation, p-value adjustment), from dataset columns or typed summary figures, each with the estimate and 95% CI, effect size, checks, post hoc table, plot, sentence and references.
- **Example dataset**: a simulated antenatal anaemia follow-up of 120 women (12 variables), labelled as simulated wherever it appears.
- **References**: `modules/refs.js` holds every cited source with where and when it was checked (PubMed, publisher or R documentation).

### Checked

| Check | Result |
|---|---|
| Engine tests (`npm test`) | 39 of 39 pass: SciPy 1.18.1, statsmodels 0.15.0, pingouin 0.7.0, scikit-posthocs 0.17.1, mpmath (noncentral t integrals) and brute-force enumeration |
| Notable agreements | Shapiro-Wilk W to 1e-6 and p to 2e-4 (SciPy runs the same algorithm in single precision); Tukey and Games-Howell p to 1e-5; everything else to 1e-8 or better |
| Monte Carlo Fisher-Freeman-Halton | Three seeds of 200,000 tables give 0.0355 to 0.0358 against the exact 0.03550 |
| Browser smoke test | 50 of 50 pass at 360 px and 1280 px, including describe and test flows on the example data |
| Every runner on the example data | 18 runs, results and sentences reviewed by hand; no console errors |

### Decisions

- Mauchly's p uses the second-order correction in R's `mauchly.test`, so it matches R and pingouin rather than the first-order chi-square some packages print.
- Display: a p-value from 0.0495 to just under 0.05 prints with four decimals, so it is never shown as "0.050" while being called significant.
- Two-way and factorial ANOVA go with regression in Phase 1c, where the linear model handles unbalanced designs.

## 2026-10-31 · Phase 0: Foundations · #RESEARCH-APP v0.1.0

Branch `feature/research-app`.

### Built

- **Engine** (`engine/`): log-gamma (Lanczos), regularised incomplete gamma and beta with both tails computed directly, erf and erfc, Brent root finding with a relative tolerance, tail inversion on the log scale; normal, t, chi-square, F, binomial, Poisson and hypergeometric distributions; number formatting in Indian style (en-IN grouping, U+2212 minus, p-value reporting rules).
- **UI kit** (`ui/`): hash routing, Learn / Practice / Tools modes, Basic / Intermediate / Advanced depth, light / dark / as-device themes, form controls with inline validation, result blocks with copy buttons, SVG density and bar plots drawn at their measured width.
- **First module, p-values** (`modules/*/p-values.jsx`): p-value from z, t, chi-square or F with tail rules (chi-square upper tail only; two-sided F as twice the smaller tail); critical values; exact binomial and Poisson probabilities; a lesson at three depths; a seeded practice set of eight questions with tolerances and worked solutions.
- **Catalogue**: the 29 planned modules shown on the home page with their phase (review builds only).
- **Build** (`tools/build.mjs`): esbuild and Preact into one HTML file with the EWS fonts embedded (latin subsets, 9 faces) and formulas converted to MathML by Temml at build time; service worker (network first, saved copy after 4 s or offline, IMNCI pattern); web manifest; icons outlined from Fraunces so the SVG needs no font.

### Checked

| Check | Result |
|---|---|
| Engine against SciPy 1.18.1 and 40-digit mpmath 1.4.1 (`npm test`) | 27 of 27 pass; relative error under 1e-9 in every case, tails checked down to 1e-274 |
| Worked example: t = 2.10, 18 df, two-sided | p = 0.0500904 (engine) and "p = 0.050" on screen; the normal approximation would give 0.0357, the error in the old CM-EPI-BIO-APP |
| Browser smoke test at 360 px and 1280 px (`npm run e2e`) | 40 of 40 pass: renders, fonts load, no console errors, no sideways scroll on any page, MathML present, worked answers match, dark theme persists, unknown routes handled, reopens and computes offline |
| Narrow screens | No sideways scroll at 320 px on any page |
| Output size | `index.html` about 430 KB, of which the embedded fonts are about 330 KB |

### Decisions

- Browser targets: ES2020, Chrome 87, Firefox 78, Safari 15. Safari 14 cannot be targeted because esbuild does not transform destructuring for it.
- Fonts embedded as latin subsets only; Greek letters and superscripts use the system font, as they would with hosted fonts.
- `.assetsignore` at the site root keeps `apps-src/` (source, tests, docs) out of the public upload.
- Playwright is used from the machine's own install for icons and the smoke test, not added as a dependency.
- The page runs edge to edge when installed (viewport-fit=cover); the top bar, side gutters and footer add the phone's safe-area insets so nothing sits under a notch.

### Open

- Not linked from the homepage yet; the build shows planned modules with their phase and a review notice. Linking waits for the owner's review.
- References in the p-value lesson and tool (Kirkwood and Sterne; Wasserstein and Lazar; Altman and Bland) to be re-verified in the Phase 8 audit with page-level detail.
