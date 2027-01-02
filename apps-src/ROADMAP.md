# Roadmap

Five apps from one shared source. #RESEARCH-APP leads; the other four are subsets or extensions of the same modules. Each phase lands as one pull request on its own branch.

## Phases

| Phase | Scope | Main deliverables | Status |
|---|---|---|---|
| 0 | Foundations | Shared engine (special functions, distributions), UI kit, build to one offline file, service worker, icons, tests, first module (p-values: tool, lesson, practice) | Done (PR #4) |
| 1 | Statistics engine and tools | Describe data (upload or paste), test chooser and runner with effect sizes and CIs, sample size and power, regression (linear, logistic), survival (Kaplan-Meier, log-rank), agreement and reliability (kappa, weighted kappa, ICC, Bland-Altman, Cronbach's alpha), meta-analysis (fixed and random effects, heterogeneity, forest and funnel plots), results-to-text and Table 1, R and Python code export | Done: 1a (describe, tests), 1b (sample size), 1c (regression, survival), 1d (agreement, meta-analysis), 1e (Table 1, My results) and 1f (R and Python code export) |
| 2 | Epidemiology engine and tools | Study design chooser; frequency, association and impact measures with exact and Mantel-Haenszel CIs (Mantel-Haenszel and Peto pooling then join the meta-analysis tool); diagnostic accuracy and ROC; confounding, effect modification, direct and indirect standardisation; vaccine efficacy and effectiveness, screening programmes; outbreak toolkit (for #EPI-APP and #CM-APP) | Done: 2a (frequency, association, impact), 2b (confounding, standardisation), 2c (diagnostic accuracy, ROC), 2d (vaccines, screening), 2e (study design chooser) and 2f (outbreak toolkit, with the #EPI-APP scaffold) |
| 3 | Research workflow | Research question builder (FINER, PICO, PECO, SPIDER); literature search and references; objectives and hypotheses; sampling and randomisation; questionnaire design and validation; data management (codebook, CRF); ethics and registration (ICMR 2017, consent forms, CTRI); protocol and synopsis builder with DOCX export; trials and operational research; qualitative and mixed methods; systematic review workflow (PRISMA, risk of bias, GRADE); reporting checklists and appraisal; writing and publishing; grant and project tools; health economics basics | In progress: 3a (research question, objectives and hypotheses, variables; the shared study plan), 3b (sampling and randomisation), 3c (literature search and references), 3d (questionnaires; data management), 3e (ethics and registration), 3g (trials, qualitative and mixed methods, stepped-wedge trials), 3i-1 (reporting checklists), 3i-2 (appraisal and GRADE) and 3i-3a (numbers and style of a draft) done |
| 4 | Learn and Practice | A lesson at three depths and a seeded practice set for every module; paths through the lessons, matched to the NMC competencies; class tests under one code, with the results of a class | Done (pull requests #39 to #46) |
| 5 | AI Mode | Restricted-access research assistant: marking typed answers, tutor, plan review, biostatistician chat. Coach by default; drafting only for faculty codes, with an AI-disclosure reminder. Individual access codes, a server-side proxy and usage limits | Planned |
| 6 | #EPI-APP and #BIOSTATS-APP | Derived from the shared modules with their own configs, icons and home pages; one bundle per app, carrying only its own modules; code export headers that name the app; lessons on what epidemiology is for, on transmission and control, and on the sources of health data in India (CM7.1 to CM7.3); regression for counts, rates and prevalence ratios, clustered data and interrupted time series | In progress: 6a and 6b done |
| 7 | #CM-EPI-BIO-APP and #CM-APP | The community medicine toolkit: SES scales (corrected), nutrition (WHO growth standards), benchmarks with sources, programme calculators, alongside the epidemiology and statistics modules | Planned |
| 8 | Audit and launch | Accuracy audit against references, accessibility review, phone testing, homepage links, retirement of the old builds | Planned |

## Phase 2 Waves

| Wave | Scope | Status |
|---|---|---|
| 2a | Frequency, association and impact: proportions and rates with exact CIs; the 2 × 2 table read by design (cohort or trial, case-control, cross-sectional) with only the measures the design supports; person-time; 1:1 matched pairs; attributable and prevented fractions; the NNT with Altman's CI; the impact of a published ratio on a population (Levin, Miettinen) | Done |
| 2b | Confounding and standardisation: Mantel-Haenszel odds, risk and rate ratios and risk difference with their variances; tests of homogeneity (Breslow-Day with Tarone's correction, Woolf); crude against adjusted; direct standardisation (gamma CI) and indirect (SMR with exact CI); Mantel-Haenszel and Peto pooling join the meta-analysis tool | Done |
| 2c | Diagnostic accuracy and ROC: sensitivity, specificity, predictive values at any prevalence, likelihood ratios, post-test probability; ROC curve, AUC with DeLong's CI, cut-offs, comparing two curves | Done |
| 2d | Vaccine efficacy and effectiveness (cohort, case-control, test-negative, screening method); screening programmes (serial and parallel tests, yield); two binary tests on the same people (paired sensitivities and specificities) | Done |
| 2e | Study design chooser, which hands over to the matching tool | Done |
| 2f | Outbreak toolkit (#EPI-APP and #CM-APP): line list, epidemic curve, attack rates with sources, food-specific attack-rate tables, incubation period | Done |

## Phase 3 Waves

| Wave | Scope | Status |
|---|---|---|
| 3a | Research question builder (PICO, PECO, test accuracy, CoCoPop and SPIDER frames; the FINER check; a title that names the design); objectives, hypotheses and the list of variables; a study plan shared by the planning tools | Done |
| 3b | Sampling and randomisation: probability and non-probability sampling, cluster and PPS selection, randomisation lists with allocation concealment | Done |
| 3c | Literature search and references | Done |
| 3d | Questionnaire design and validation; data management (codebook, CRF, cleaning checks) | Done |
| 3e | Ethics and registration (ICMR 2017, consent forms, CTRI) | Done |
| 3f | Protocol and synopsis builder: GMCH IEC, NIHFW (PGDM-AE), ICMR extramural and STS; the OUHS thesis synopsis when its format is here | Planned, after 6c |
| 3g-1 | Trials and operational research: TIDieR, PRECIS-2, implementation outcomes, participant flow, CONSORT 2025 | Done |
| 3g-2 | Qualitative and mixed methods: approach and sample, topic guide, saturation, analysis and themes, joint display, COREQ and SRQR | Done |
| 3g-3 | Stepped-wedge trials: clusters, people or power; the schedule with its figure; the random order | Done |
| 3h | Systematic review workflow, from your SOP v1.0 (24 October 2026) | Planned, after 3f |
| 3i-1 | Reporting checklists: the guideline for each design, 15 checklists with STROBE by design and RECORD, a check of a draft, the PRISMA 2020 flow diagram | Done |
| 3i-2 | Critical appraisal with 19 tools; risk of bias across studies, with its figure; two reviewers compared; certainty of evidence (GRADE) and the summary of findings | Done |
| 3i-3a | Numbers and style of a draft: percentages, p-values, intervals and tables checked against each other; points of style; length | Done |
| 3i-3b | Writing and publishing: the manuscript from your study plan and results, authors and statements, the title page; choosing a journal, the cover letter, the reply to reviewers | Done |
| 3i-3c | Grant and project tools: field work, timeline with its figure, budget by head and year with its justification, as Word and Excel files | Done |
| 3i-4 | Health economics: the cost of a service with its workbook; options with dominance, ratios and net benefit; a trial's costs and effects with bootstrap and acceptability curve; DALYs and QALYs | Done |

## Phase 4 Waves

| Wave | Scope | Status |
|---|---|---|
| 4a | The shared lesson page (one text at three depths, figures to try, a question to check yourself) and practice page (marking with the working and the usual slips, a set taken up where it was left, a second round of missed questions; for a class a code, a link and a question paper in Word); lessons and practice sets on p-values, describing data, choosing a test, and sample size | Done |
| 4b | Epidemiology: frequency and association, confounding and standardisation, diagnostic tests, vaccines and screening, outbreaks (in #EPI-APP), study designs | Done |
| 4c | Statistics: regression, survival analysis, agreement | Done |
| 4d | Sampling, trials, stepped-wedge trials, qualitative research, costs | Done |
| 4e | Planning: question, literature, objectives, questionnaire, data management, ethics, timeline and budget | Done |
| 4f-1 | Evidence: appraisal, meta-analysis, GRADE, results text, code export | Done |
| 4f-2 | Writing: reporting guidelines, final check, writing, publishing | Done |
| 4g | Eight paths through the lessons, two of them matched to the NMC competencies CM6 and CM7; class tests from several topics under one code (link, QR code, Word paper in up to four orders, slip); the results of a class with item analysis | Done |

## Phase 6 Waves

| Wave | Scope | Status |
|---|---|---|
| 6a | One file per app with only its own modules; headings of its own for an app; #BIOSTATS-APP at `/biostats-app/` with 16 tools; two more paths (statistics for a thesis, beyond the t-test); a shorter home page on phones | Done |
| 6b | What epidemiology is for, transmission and control, sources of health data in India: lessons, practice sets and two tools, for CM7.1 to CM7.3 | Done |
| 6c | What the design chooser still names as missing: Poisson and modified Poisson regression (rate and prevalence ratios), negative binomial, clustered data, interrupted time series, sample size for prediction models | Next |

## Inputs Needed From You

| Phase | Input |
|---|---|
| 3 | The format of the OUHS thesis synopsis. (Here already: the GMCH IEC form v1.0 of 2024, the NIHFW synopsis and your SRMA SOP v1.0; ICMR's formats are public.) |
| 5 | A monthly AI spend cap and the list of faculty code holders. |
| 7 | The February SES tool, the Pareek scale article, and your exam question sets. |

## Decisions On Record

- One shared source; #RESEARCH-APP first; no fixed date.
- Public use is offline; AI Mode is available only with an individual access code.
- Outbreak toolkit sits in #EPI-APP and #CM-APP, not #RESEARCH-APP.
- Preact compiled to one offline file per app; EWS v1.0; Indian English; English only.
- The epidemic curve appears only in the outbreak module.
- Benchmarks carry their source and date.
- `/imnci/` and `/kavach/` stay where they are.
- Samples and allocation lists come from a seed that rebuilds them exactly. PPS selection is the systematic method of the EPI cluster survey (Bennett and colleagues 1991) with the random start drawn evenly over (0, SI], so every person has the same chance, 1/SI, of being a selection point. Permuted blocks use sizes chosen at random from the user's list; the last block is completed and its extra rows marked spare. The tool is in every app.
- Shared code never names an app: tools read `config.name`, scripts take the app's name and file names from `setCodeApp`, and stored keys start with the app's id.
- Examples use the district's official name, Sundaragada.
- Class tests: the code itself holds the topics, the depths, the length and the draw, so nothing is stored on a server and a test works without internet. Students send their teacher a slip that the results page reads. Its check finds changes, not a determined forger, and the page says so: marks that count belong on paper. Names and marks of a class are not stored by the app.
- Item analysis follows classical test theory: the share of right answers among all students; discrimination as the best less the weakest third, with students of the same mark sharing the places at the border; the correlation with the other questions; KR-20. The limits for a question (30 to 70% right, discrimination 0.25) are those of Hingorjo (2012) and Gajjar (2014); "teach again" below half is our own.
- The literature search stays offline. The app builds the PubMed search and opens it in PubMed through a link the user clicks; it does not fetch hit counts. Live counts would be the first network call outside AI Mode, so they wait for the owner's decision.
- References follow the NLM's samples for the ICMJE Recommendations (Vancouver): six authors, then et al., by default; journal abbreviations without full stops; page ranges with repeated digits dropped. Pasted references are not stored; the user exports RIS to keep them.
- Content validity: an item counts at an I-CVI of .78 and a scale at an S-CVI/Ave of .90, judged on the values as reported to two decimals (7 of 9 experts, .778, counts as .78), as Polit, Beck and Owen (2007) do; the modified kappa is computed exactly, so it can differ by .01 from their table, which used rounded inputs. Lawshe's CVR uses exact one-tailed binomial critical values (Ayre and Scally 2014), not Lawshe's original table.
- Codebook names are lowercase letters, digits and _, starting with a letter and at most 26 characters, which suits REDCap, ODK and the statistics packages. The codebook is kept in the study plan. XLSForms come as two CSV sheets to paste into a workbook; an .xlsx writer can follow if the owner wants one.
- Ethics: the tool says what to expect under the ICMR 2017 guidelines (risk by Table 2.1; review by section 4.8 and Table 4.2) and says each time that the committee decides. Table 2.1 lists a small blood sample as a minor increase over minimal risk, so a survey with a finger-prick test shows full review. Consent documents follow the order of Box 5.1 and the assent rules of Box 6.6; the app writes them as a Word file itself (no library), with [INSERT] placeholders highlighted. Any study that assigns people or groups to an intervention is a trial (ICMJE) and is registered in CTRI before the first enrolment; the WHO data set is filled in from the study plan.
- Trials: the CONSORT 2025 checklist is reproduced word for word with credit (open access, Creative Commons Attribution); TIDieR, PRECIS-2 and the hybrid types of Curran and colleagues are described in the app's own words under their item names. The flow diagram is for parallel groups, with clusters counted at every stage when groups are randomised (cluster extension, items 13a, 13b and 16); crossover and stepped-wedge trials are pointed to their own extensions. In the implementation tab, a study that assigns nothing is called operational research on a running programme and sent to STROBE, not CONSORT.
- Stepped-wedge trials: power comes from generalised least squares on the means of each cluster in each period, with a fixed effect for every period (Hussey and Hughes 2007; Hooper and colleagues 2016). The default test is t with cluster-periods less periods less one degrees of freedom, for a mixed model: in simulated trials it stayed within two percentage points of Satterthwaite's method, while the normal distribution gave 8 to 10% false positives with 4 to 6 clusters. The stricter choice for GEE (clusters less periods less one; Li, Turner and Preisser 2018) and the normal distribution are options. Clusters left over after equal steps go to the first and last steps. Rates use the coefficient of variation between clusters. The random order comes from a seed and goes in a Word file of its own, marked confidential; the plan says only how it will be drawn.
- Figures and Word files made for users' own papers are black, white and grey, not EWS colours: the brand is for the owner's pages, not for other people's work.
- A page that fails to render shows a message and a way back, not a blank app; tools read a damaged study plan without failing.
- Old builds retire when their replacements go live.
- Meta-analysis defaults: random effects with the Paule-Mandel estimate of τ² and the Hartung-Knapp-Sidik-Jonkman CI (Veroniki 2016; IntHout 2014); REML and DerSimonian-Laird and the normal CI remain available.
- "None" and "Nil" are read as answers, not as missing values: in health records they are usually real categories.
- Code export: every R and Python script is run against the app before release (`npm run test:code`). R 4.3 and its packages come from Ubuntu's archive in the build environment; CRAN itself is not reachable, so scripts use only packages Ubuntu ships.
- 2 × 2 intervals: Wald (Katz for the risk ratio, Woolf for the odds ratio) when every cell is 5 or more; otherwise Koopman's score interval for the risk ratio and the exact conditional interval for the odds ratio (Fagerland 2015). Newcombe's interval for the difference. The test follows the Tests tool: Yates' χ², or Fisher's exact test when an expected count is below 5. Every interval is shown, with the reported one highlighted.
- Fractions follow the direction of the effect: attributable when the ratio is above 1, prevented when it is below 1. A case-control population fraction uses the proportion of cases exposed (Miettinen); Levin's formula only with a population's own exposure prevalence, and a warning when the ratio is adjusted (Darrow and Steenland 2011).
- epiR 2.0.67's score interval for the risk ratio is computed from a mis-ordered table, and statsmodels' closed-form version picks the wrong root when every exposed person has the outcome; the engine's reference for Koopman's interval is statsmodels' score statistic solved directly.
- Stratified analysis: Mantel-Haenszel estimates (Robins-Breslow-Greenland variance for the odds ratio, Greenland-Robins for the risk and rate ratios, Sato-Greenland-Robins for the risk difference); the CMH test as R's `mantelhaen.test`, with the continuity correction only when the deviation is at least 0.5; homogeneity by Breslow-Day with Tarone's correction for odds ratios and by inverse variance (Woolf) for risk, prevalence and rate ratios and for differences. A change of 10% or more between crude and adjusted estimates is shown as a signal of confounding to be judged, not a rule (Maldonado and Greenland 1993).
- Direct standardisation uses the Fay-Feuer gamma CI, as epitools' `ageadjust.direct`; the WHO World Standard Population (2000-2025) is offered with its source, and any other standard is left as an `[INSERT]` in the report sentence. Two groups are compared by the ratio of their standardised rates, with a delta-method CI on the log scale. The SMR uses the exact Poisson CI (Ulm 1990) and the exact test of R's `poisson.test`.
- Meta-analysis of 2 × 2 counts can pool by inverse variance (default), Mantel-Haenszel or Peto, matching metafor's `rma.mh` and `rma.peto`: heterogeneity comes from study effects with 0.5 added only to tables with a zero cell, and tables with no events in either arm are left out of it. Peto is for odds ratios only.
- Diagnostic accuracy: Wilson intervals for sensitivity, specificity and the sample's predictive values (Clopper-Pearson shown too); likelihood ratios with Simel's log interval when every cell is 5 or more, otherwise Koopman's score interval; the diagnostic odds ratio as the association tool's odds ratio; Youden's J with a Wald interval. Predictive values at a chosen prevalence come from the likelihood ratios by Bayes' theorem, carrying the likelihood ratio's interval with them (with the log interval this is the logit interval of Mercaldo, Lau and Zhou 2007). With people recruited by condition (diagnostic case-control), the sample's own prevalence, predictive values and accuracy are not shown.
- ROC: empirical curve and AUC; DeLong's variance with the CI on the AUC scale cut at 0 and 1, as R's pROC; paired curves by DeLong's test, independent curves by pROC's D on Satterthwaite-type degrees of freedom. Cut-offs are observed values (pROC reports midpoints between them), and the direction is the user's choice or, failing that, pROC's rule of comparing medians, with a warning that a direction chosen from the data flatters a weak marker. R's `fisher.test` finds large upper limits imprecisely (uniroot at its default tolerance), so SciPy is the reference for exact odds-ratio limits.
- Vaccine effectiveness is 1 minus the ratio each design estimates (risk ratio for cohorts and outbreaks, rate ratio with person-time, odds ratio for case-control and test-negative studies, the matched odds ratio for matched pairs), with the association tool's interval for that ratio carried across. The screening method (Orenstein 1985; Farrington 1993) uses the logit interval of Farrington's logistic model, or the exact one when fewer than 5 cases were vaccinated or unvaccinated; coverage is taken as known. Values of the vaccination column can be left out, so a dose can be compared with none.
- Two tests on the same people: Newcombe's (1998) method 10 for the paired difference (it reproduces his Table III), McNemar's test exact below 25 disagreements; series and parallel accuracy counted directly, with Gardner's conditional covariances. Planning a screening programme uses the product rules with optional covariances; planning figures carry no intervals.

## Defects To Fix From The Earlier Builds

Found while reviewing the five attached files; each is fixed in the phase that rebuilds the feature.

| Earlier build | Defect | Phase |
|---|---|---|
| CM-EPI-BIO epidemiology | Attributable fraction among the exposed: the formula shown uses OR but the value is computed from RR, including for case-control data, where only OR is valid | 2a, fixed |
| | Protective exposures give negative AF and PAR% instead of preventable fractions | 2a, fixed |
| | "Recovery" outcomes worded as harm | 2a, fixed |
| | NNT rounded up from an unrounded floating-point value, so an exact NNT of 5 can show as 6 (1/0.19999999999999998); no CI given | 2a, fixed (computed from the counts; Altman's CI) |
| | Attributable risk shown only as a risk difference, without AR% | 2a, fixed |
| | PAR% computed from the sample's exposure prevalence even in case-control data | 2a, fixed (Miettinen's formula) |
| | Sparse tables give infinity or N/A; chi-square without continuity correction or Fisher's exact test | 2a, fixed (score and exact intervals; Fisher's test) |
| | PPV and NPV at the sample prevalence only | 2c, fixed (any prevalence, with intervals) |
| | Study design guessed from keywords | 2 |
| | `alert()` pop-ups | 2a, fixed (inline checks) |
| CM-EPI-BIO statistics | Normal approximation used for t and r p-values | 1 |
| | Runs every pairwise test automatically (multiple testing) | 1 |
| CM-APP hub, SES | Kuppuswamy occupation scored 1 to 6 (scale goes to 10), maximum 25 instead of 29, wrong classes, per-capita income where total family income is needed | 7 |
| | Pareek scale wrong (the scale has nine items; classes above 43, 33 to 42, 24 to 32, 13 to 23, below 13) | 7 |
| | BG Prasad without a cited CPI base | 7 |
| CM-APP hub, nutrition | Asia-Pacific BMI cut-offs mislabelled (23 and 25) | 7 |
| | Child BMI uses adult fixed cut-offs instead of WHO BMI-for-age | 7 |
| | Gomez reference weights wrong (12-month boys 10.2 kg against a WHO median of 9.6 kg; 1 month 3.5 kg against 4.5 kg) | 7 |
| | MUAC bands without a source | 7 |
| CM-APP hub, benchmarks | An SDG target quoted for crude birth rate (there is none) | 7 |
| | ICMR 2010 RDAs (ICMR-NIN 2020 values supersede them) | 7 |
| | Attack-rate thresholds without a source | 2 |
| Not-only-p calculator | Repeated measures in three or more groups fall back to Kruskal-Wallis (needs Friedman or repeated-measures ANOVA) | 1 |
| | Small-sample nonparametric tests use the normal approximation (needs exact p) | 1 |
| Test chooser | Garbled ICC and Cochran's Q formulae; inconsistent kappa interpretation scales | 1 |
- Study design chooser: naming a design follows Grimes and Schulz (2002): whether the investigators assigned the exposure, whether allocation was random, whether there was a comparison group, and the direction of inquiry. Planning a study weighs how common the outcome and the exposure are, whether exposures are fixed or brief, what records exist, and whether and to whom the intervention can be allocated at random; the reasons and the designs worth considering instead are shown with each recommendation. Each design links to the tools that analyse it and to the Sample Size tool, opened ready for that design through presets in the address (`modules/presets.js`), and names its reporting guideline. Where the app cannot yet analyse a design properly (clustered outcomes, stepped-wedge trials, interrupted time series, regression for prevalence ratios, sample sizes for prediction models), the design's card says so.
- Outbreak toolkit: dates are read day first unless the user says otherwise, and every time is handled as UTC so a curve never shifts with the computer's time zone. Epidemic-curve intervals default to about a quarter of the average incubation period (CDC); the probable period of exposure counts back the minimum incubation period from the first case, the average from the peak and the maximum from the last (CDC). Attack rates carry Wilson intervals and, when the numbers at risk are typed, their source in the report sentence. Food-specific tables use the association tool's risk ratio (Katz, or Koopman's score when a cell is below 5) or odds ratio (Woolf, or exact), with Yates' χ² or Fisher's exact test; the item with the highest ratio is named, never declared the vehicle. Incubation periods are summarised by the median, quartiles and range, and by Sartwell's geometric mean and dispersion factor.
- Each app is one file with only its own modules (since Phase 6a): 1.7 MB for #EPI-APP, 2.1 MB for #BIOSTATS-APP, 3.4 MB for #RESEARCH-APP (January 2027). Generated scripts name the app that wrote them.
- #BIOSTATS-APP also has measures of association, confounding and standardisation, diagnostic accuracy, meta-analysis and stepped-wedge trials: statisticians are asked for them as often as epidemiologists. The planning tools that share the study plan (question, objectives, ethics, budget) stay in #RESEARCH-APP.
- The study plan (question, design, objectives, hypotheses, variables) is kept in the browser's own storage under `<app>:plan`, shared by the planning tools and, later, the protocol builder. Nothing leaves the device. The design chooser offers "Use this design in my study plan" only in apps that have the planning tools.
- Transmission: the epidemic tool solves the SEIR model (SIR without a latent period) for one well-mixed population, and the page says what that leaves out. Incubation periods and R₀ of 23 diseases stand in `engine/diseases.js`, each with the review or the official page it was read from; where sources disagree, the range is shown and not one number. Herd immunity allows for earlier immunity and for a vaccine that does not protect everybody.
- Sources of health data: `engine/sources.js` holds 22 sources and 24 indicators with their latest editions as checked on 2 January 2027, and the rates of the SRS Statistical Report 2024 for India and 36 States and Union Territories. Expected births, pregnancies and deaths come from these rates or from the user's own; 10% is added for pregnancies that end early, as in the Ministry's guideline for ANMs (2010).
- Two lists of the same people (capture-recapture): Chapman's estimate with the log-normal interval of Chao (1987). In simulations the interval held the true number in 94 to 95% of samples, and in 87% with only 30 people, which the page says when the lists are short.
