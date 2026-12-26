/* Every module in the shared source. Each app picks modules by the `apps` list.
 * status: 'ready' (built and tested) or 'planned' (shown only in review builds, with its phase).
 * apps: research, epi, biostats, cm-epi-bio, cm-app
 */
import PValuesTool from './tools/p-values.jsx';
import PValuesLesson from './learn/p-values.jsx';
import PValuesPractice from './practice/p-values.jsx';
import DescribeTool from './tools/describe.jsx';
import TestsTool from './tools/tests.jsx';
import SampleSizeTool from './tools/samplesize.jsx';
import RegressionTool from './tools/regression.jsx';
import SurvivalTool from './tools/survival.jsx';
import AgreementTool from './tools/agreement.jsx';
import MetaTool from './tools/meta.jsx';
import AppraisalTool from './tools/appraisal.jsx';
import ProofTool from './tools/proof.jsx';
import WritingTool from './tools/writing.jsx';
import GrantTool from './tools/grant.jsx';
import EconomicsTool from './tools/economics.jsx';
import PublishingTool from './tools/publishing.jsx';
import GradeTool from './tools/grade.jsx';
import ResultsTool from './tools/results.jsx';
import CodeTool from './tools/code.jsx';
import MeasuresTool from './tools/measures.jsx';
import StratifiedTool from './tools/stratified.jsx';
import DiagnosticTool from './tools/diagnostic.jsx';
import VaccinesTool from './tools/vaccines.jsx';
import DesignTool from './tools/designs.jsx';
import OutbreakTool from './tools/outbreak.jsx';
import QuestionTool from './tools/question.jsx';
import ObjectivesTool from './tools/objectives.jsx';
import SamplingTool from './tools/sampling.jsx';
import LiteratureTool from './tools/literature.jsx';
import QuestionnaireTool from './tools/questionnaire.jsx';
import DataManagementTool from './tools/datamanagement.jsx';
import EthicsTool from './tools/ethics.jsx';
import TrialsTool from './tools/trials.jsx';
import SteppedTool from './tools/stepped.jsx';
import ReportingTool from './tools/reporting.jsx';
import QualitativeTool from './tools/qualitative.jsx';

export const STAGES = [
  { id: 'plan', label: 'Plan', blurb: 'Frame the question, search the literature, set objectives.' },
  { id: 'design', label: 'Design', blurb: 'Choose the design, the sampling and the sample size.' },
  { id: 'prepare', label: 'Prepare', blurb: 'Build the tools, the data plan, the ethics file and the protocol.' },
  { id: 'analyse', label: 'Analyse', blurb: 'Describe the data, test, estimate and model.' },
  { id: 'synthesise', label: 'Synthesise', blurb: 'Systematic reviews and meta-analysis.' },
  { id: 'report', label: 'Report', blurb: 'Write it up, check it against the guidelines, publish.' },
];

const ALL = ['research', 'epi', 'biostats', 'cm-epi-bio'];
const R = ['research'];
const RB = ['research', 'biostats', 'cm-epi-bio'];
const RE = ['research', 'epi', 'cm-epi-bio'];

export const MODULES = [
  // ---------------------------------------------------------------- ready
  {
    id: 'p-values', stage: 'analyse', status: 'ready', apps: RB,
    title: 'p-Values and Critical Values', tag: 'Statistics',
    summary: 'Exact p-values and critical values for z, t, chi-square and F; exact binomial and Poisson probabilities.',
    keywords: 'p value critical value significance alpha t z chi square F binomial poisson tables',
    tool: PValuesTool, lesson: PValuesLesson, practice: PValuesPractice,
  },

  // -------------------------------------------------------------- planned
  {
    id: 'question', stage: 'plan', status: 'ready', apps: R, tag: 'Workflow', title: 'Research Question Builder',
    summary: 'PICO, PECO, test accuracy, CoCoPop and SPIDER frames, the FINER check, and a title that names the design.',
    keywords: 'research question pico picot peco spider cocopop finer feasible interesting novel ethical relevant title framing population intervention comparison outcome exposure synopsis thesis topic',
    tool: QuestionTool,
  },
  {
    id: 'literature', stage: 'plan', status: 'ready', apps: R, tag: 'Workflow', title: 'Literature Search and References',
    summary: 'A PubMed search from your question, with MeSH, both spellings and the Cochrane trial filters; and a Vancouver reference list from PubMed, RIS or BibTeX exports.',
    keywords: 'literature search pubmed medline mesh headings free text keywords boolean and or not truncation wildcard phrase proximity search filter cochrane highly sensitive search strategy randomised trials search strategy press prisma-s references reference list citation vancouver icmje nlm citing medicine ris bibtex nbib zotero mendeley endnote doi pmid duplicates british american spelling',
    tool: LiteratureTool,
  },
  {
    id: 'objectives', stage: 'plan', status: 'ready', apps: R, tag: 'Workflow', title: 'Objectives, Hypotheses and Variables',
    summary: 'Primary and secondary objectives, null and alternative hypotheses, and the list of variables with their definitions, from your question.',
    keywords: 'objectives primary secondary aim hypothesis null alternative h0 h1 one sided two sided non inferiority variables outcome exposure confounder effect modifier operational definition codebook',
    tool: ObjectivesTool,
  },

  {
    id: 'design-chooser', stage: 'design', status: 'ready', apps: RE, tag: 'Epidemiology', title: 'Study Design Chooser',
    summary: 'Plan a new study or name the design of one already done; each design with its measures, threats, sample size, analysis and reporting guideline.',
    keywords: 'study design choose design which design research design classification experimental observational analytical descriptive randomised controlled trial rct cluster stepped wedge crossover non inferiority quasi experimental before after interrupted time series cohort prospective retrospective case control matched nested case crossover test negative screening method cross sectional survey prevalence study ecological case report case series diagnostic accuracy two gate reliability agreement prediction model systematic review meta-analysis narrative review qualitative strobe consort stard prisma care grras tripod coreq srqr trend record grimes schulz',
    tool: DesignTool,
  },
  {
    id: 'sampling', stage: 'design', status: 'ready', apps: ALL, tag: 'Workflow', title: 'Sampling and Randomisation',
    summary: 'Simple random, systematic, stratified and PPS cluster samples from your frame, and allocation lists in permuted blocks, each rebuilt from its seed.',
    keywords: 'sampling sample selection random sampling simple random systematic stratified cluster pps probability proportional to size sampling interval random start sampling frame epi cluster survey 30 cluster coverage survey random numbers randomisation randomization allocation list block randomisation permuted blocks stratified randomisation allocation concealment snose sealed envelopes seed non-probability convenience purposive snowball quota',
    tool: SamplingTool,
  },
  {
    id: 'sample-size', stage: 'design', status: 'ready', apps: ALL, tag: 'Statistics', title: 'Sample Size and Power',
    summary: 'Seventeen designs, from a prevalence survey to a non-inferiority trial, with the formula, its source, a power curve and a protocol sentence.',
    keywords: 'sample size power prevalence proportion mean case control cohort odds ratio risk ratio trial survival log rank anova correlation regression non-inferiority design effect cluster icc non response fleiss',
    tool: SampleSizeTool,
  },
  {
    id: 'trials', stage: 'design', status: 'ready', apps: R, tag: 'Workflow', title: 'Trials and Operational Research',
    summary: 'The intervention described by TIDieR, the PRECIS-2 wheel, implementation outcomes and indicators, the participant flow diagram and the CONSORT 2025 checklist.',
    keywords: 'trial clinical trial randomised controlled trial rct cluster pragmatic explanatory precis precis-2 wheel tidier intervention description replication consort 2025 checklist flow diagram participant flow flowchart enrolment allocation follow-up analysis lost to follow-up operational research or implementation research implementation outcomes proctor acceptability adoption appropriateness feasibility fidelity cost penetration sustainability re-aim reach effectiveness maintenance hybrid design effectiveness-implementation indicators monitoring evaluation programme ntep',
    tool: TrialsTool,
  },
  {
    id: 'stepped-wedge', stage: 'design', status: 'ready', apps: R, tag: 'Statistics', title: 'Stepped-Wedge Trials',
    summary: 'Clusters, people or power for a programme rolled out in steps, the schedule with its figure, the random order of the clusters, and the plan as a Word file.',
    keywords: 'stepped wedge stepped-wedge cluster randomised trial sample size power roll-out rollout roll out phased staged implementation sequence steps schedule gantt transition period random order randomise clusters stratified blocks phc icc intracluster correlation cluster autocorrelation cac individual autocorrelation closed cohort repeated cross-section hussey hughes hooper gee mixed model parallel cluster trial design effect',
    tool: SteppedTool,
  },
  {
    id: 'qualitative', stage: 'design', status: 'ready', apps: R, tag: 'Workflow', title: 'Qualitative and Mixed Methods',
    summary: 'The approach, whom to interview and how many; a topic guide with prompts on wording; saturation; themes with quotations; mixed methods designs and the joint display; COREQ and SRQR.',
    keywords: 'qualitative research interview in-depth interview idi focus group discussion fgd key informant kii topic guide discussion guide probes phenomenology grounded theory ethnography case study descriptive purposive sampling maximum variation snowball sample size how many interviews saturation information power thematic analysis framework method content analysis codebook codes coding themes quotations trustworthiness credibility triangulation member check reflexivity audit trail mixed methods convergent explanatory exploratory sequential embedded joint display integration gramms coreq srqr checklist',
    tool: QualitativeTool,
  },

  {
    id: 'questionnaire', stage: 'prepare', status: 'ready', apps: R, tag: 'Workflow', title: 'Questionnaire Design and Validation',
    summary: 'Prompts on item wording, content validity from expert ratings (CVI with the modified kappa, or Lawshe\'s CVR with exact critical values), translation and reliability.',
    keywords: 'questionnaire survey instrument scale item wording double barrelled negative leading question likert response options content validity cvi i-cvi s-cvi modified kappa lawshe cvr content validity ratio critical values experts panel face validity translation back translation cross-cultural adaptation beaton pretest cognitive interview reliability cronbach alpha test retest',
    tool: QuestionnaireTool,
  },
  {
    id: 'data-management', stage: 'prepare', status: 'ready', apps: R, tag: 'Workflow', title: 'Data Management',
    summary: 'A codebook kept with your study plan, turned into a REDCap data dictionary, an XLSForm for ODK or KoboToolbox, a data entry sheet and a paper form; and checks of the data against it.',
    keywords: 'data management codebook data dictionary variable names codes value labels case record form crf paper form redcap xlsform odk kobotoolbox kobo data entry template excel cleaning data cleaning checks range checks out of range invalid codes missing values duplicates duplicate id dates queries data queries validation',
    tool: DataManagementTool,
  },
  {
    id: 'ethics', stage: 'prepare', status: 'ready', apps: R, tag: 'Workflow', title: 'Ethics and Registration',
    summary: 'The risk category and type of review to expect under the ICMR 2017 guidelines, the information sheet, consent and assent forms as a Word file, and trial registration in CTRI.',
    keywords: 'ethics ethics committee iec ec irb institutional review icmr 2017 national ethical guidelines risk minimal risk less than minimal more than minimal exemption expedited review full review informed consent participant information sheet pis icf consent form assent children parents lar legally acceptable representative impartial witness thumb impression waiver of consent vulnerable tribal community permission confidentiality compensation trial registration ctri clinical trials registry india who trial registration data set trds icmje prospero',
    tool: EthicsTool,
  },
  { id: 'protocol', stage: 'prepare', phase: 3, apps: R, tag: 'Workflow', title: 'Protocol and Synopsis Builder', summary: 'Section by section, exported as DOCX in the format your university or IEC uses.' },
  {
    id: 'grant', stage: 'prepare', status: 'ready', apps: R, tag: 'Workflow', title: 'Timeline and Budget',
    summary: 'Months of field work, a timeline with its figure, and a budget by head and year with a reason for every line: as a Word file, and as a workbook with formulas.',
    keywords: 'grant proposal project plan timeline gantt chart schedule work plan activities milestones months weeks field work teams investigators recruitment rate enrolment feasibility budget cost justification rupees lakh icmr dst dbt extramural intramural sts salary staff travel equipment consumables contingency overhead institutional charges funder excel workbook',
    tool: GrantTool,
  },

  {
    id: 'describe', stage: 'analyse', status: 'ready', apps: RB, tag: 'Statistics', title: 'Describe Your Data',
    summary: 'Paste or open a dataset: summaries, the shape of each distribution, frequency tables and plots, by group if you like.',
    keywords: 'descriptive mean median sd iqr normality shapiro wilk histogram box plot frequency table percentage skewness',
    tool: DescribeTool,
  },
  {
    id: 'tests', stage: 'analyse', status: 'ready', apps: RB, tag: 'Statistics', title: 'Choose and Run a Test',
    summary: 'A guided choice of test, then the result with its 95% CI, effect size, checks, post hoc comparisons and a sentence for your paper.',
    keywords: 't test anova mann whitney wilcoxon kruskal friedman chi square fisher mcnemar cochran correlation pearson spearman kendall proportion tukey bonferroni holm',
    tool: TestsTool,
  },
  {
    id: 'regression', stage: 'analyse', status: 'ready', apps: RB, tag: 'Statistics', title: 'Regression',
    summary: 'Linear and logistic regression with categorical predictors and interactions: adjusted estimates, term tests, ROC area, Hosmer-Lemeshow and model checks.',
    keywords: 'regression linear logistic multiple multivariable adjusted odds ratio coefficient r squared vif hosmer lemeshow roc auc two-way anova interaction',
    tool: RegressionTool,
  },
  {
    id: 'survival', stage: 'analyse', status: 'ready', apps: RB, tag: 'Statistics', title: 'Survival Analysis',
    summary: 'Kaplan-Meier curves with numbers at risk, median survival, the log-rank test and Cox hazard ratios.',
    keywords: 'survival kaplan meier log rank cox proportional hazards hazard ratio median survival censoring time to event',
    tool: SurvivalTool,
  },
  {
    id: 'agreement', stage: 'analyse', status: 'ready', apps: RB, tag: 'Statistics', title: 'Agreement and Reliability',
    summary: "Cohen's and weighted kappa, Fleiss' kappa, the intraclass correlation with a guide to its forms, Bland-Altman limits of agreement and Cronbach's alpha.",
    keywords: 'agreement reliability kappa cohen weighted fleiss inter-rater intra-rater observer icc intraclass correlation bland altman limits of agreement method comparison cronbach alpha internal consistency scale items questionnaire validation',
    tool: AgreementTool,
  },
  {
    id: 'measures', stage: 'analyse', status: 'ready', apps: RE, tag: 'Epidemiology', title: 'Frequency, Association and Impact',
    summary: 'Prevalence, risks and rates with CIs; the risk, odds, prevalence or rate ratio your design supports; attributable and prevented fractions; the number needed to treat.',
    keywords: 'prevalence incidence risk rate attack rate case fatality person time person years relative risk risk ratio odds ratio prevalence ratio rate ratio risk difference attributable risk ar% par par% population attributable fraction preventable prevented fraction number needed to treat nnt nnh cohort case control cross sectional matched pairs mcnemar levin miettinen 2x2 two by two',
    tool: MeasuresTool,
  },
  {
    id: 'diagnostic', stage: 'analyse', status: 'ready', apps: RE, tag: 'Epidemiology', title: 'Diagnostic Accuracy and ROC',
    summary: 'Sensitivity, specificity and likelihood ratios against a reference standard, predictive values at any prevalence, ROC curves and cut-offs, two curves compared.',
    keywords: 'diagnostic accuracy screening test sensitivity specificity predictive value ppv npv likelihood ratio lr post test pre test probability bayes fagan nomogram youden diagnostic odds ratio dor roc receiver operating characteristic auc area under the curve c statistic delong cut off cutoff threshold reference standard gold standard index test stard quadas spectrum bias verification bias',
    tool: DiagnosticTool,
  },
  {
    id: 'stratified', stage: 'analyse', status: 'ready', apps: RE, tag: 'Epidemiology', title: 'Confounding and Standardisation',
    summary: 'Mantel-Haenszel estimates against the crude ones, effect modification across strata, direct and indirect (SMR) standardisation.',
    keywords: 'confounding confounder effect modification interaction stratified stratification mantel haenszel cmh cochran breslow day tarone woolf homogeneity crude adjusted standardisation standardization age adjusted direct indirect dsr smr standardised mortality ratio who standard population',
    tool: StratifiedTool,
  },
  {
    id: 'vaccines', stage: 'analyse', status: 'ready', apps: RE, tag: 'Epidemiology', title: 'Vaccines and Screening',
    summary: 'Vaccine efficacy and effectiveness by design, the screening method and published ratios; what a screening programme finds with one test, or two in series or in parallel.',
    keywords: 'vaccine efficacy effectiveness ve attack rate outbreak cohort case control test negative tnd matched screening method farrington orenstein proportion of cases vaccinated coverage ppv pcv hazard ratio odds ratio screening programme yield serial parallel sequential simultaneous testing net sensitivity specificity number screened cost per case',
    tool: VaccinesTool,
  },
  {
    id: 'outbreak', stage: 'analyse', status: 'ready', apps: ['epi', 'cm'], tag: 'Epidemiology', title: 'Outbreak Investigation',
    summary: 'From the line list to the epidemic curve and the probable period of exposure, attack rates, food-specific attack rates and the incubation period.',
    keywords: 'outbreak investigation epidemic curve epi curve line list case definition point source common source propagated exposure period attack rate secondary food poisoning food-borne foodborne food specific attack rate vehicle meal wedding feast incubation period sartwell idsp',
    tool: OutbreakTool,
  },
  {
    id: 'economics', stage: 'analyse', status: 'ready', apps: R, tag: 'Workflow', title: 'Costs and Cost-Effectiveness',
    summary: 'What a service costs, which option gives the most health for the money, the analysis of a trial with costs, and DALYs and QALYs.',
    keywords: 'health economics economic evaluation costing unit cost bottom-up ingredients capital annualise depreciation discount rate inflation price index cost-effectiveness cost utility icer incremental ratio dominance extended dominance frontier net monetary benefit threshold willingness to pay gdp per capita acceptability curve ceac plane bootstrap fieller qaly daly yll yld disability weight eq-5d utility value set hta htain reference case budget impact burden of disease cost of illness out of pocket',
    tool: EconomicsTool,
  },

  { id: 'srma', stage: 'synthesise', phase: 3, apps: R, tag: 'Workflow', title: 'Systematic Review Workflow', summary: 'From protocol to manuscript in guided steps: search, screening, extraction and synthesis.' },
  {
    id: 'appraisal', stage: 'synthesise', status: 'ready', apps: R, tag: 'Workflow', title: 'Critical Appraisal and Risk of Bias',
    summary: 'Nineteen appraisal tools (RoB 2, ROBINS-I and ROBINS-E, QUADAS-3, PROBAST+AI, AMSTAR 2, Newcastle-Ottawa, JBI), the figure for all studies, and two reviewers compared.',
    keywords: 'critical appraisal risk of bias quality assessment rob 2 rob2 cluster crossover robins-i robins-e quadas quadas-2 quadas-3 probast amstar amstar 2 newcastle ottawa scale nos jbi joanna briggs checklist traffic light plot robvis summary plot journal club study quality internal validity applicability two reviewers kappa consensus prevalence case report case series qualitative cross-sectional randomised trial cohort case-control diagnostic accuracy prediction model systematic review',
    tool: AppraisalTool,
  },
  {
    id: 'meta-analysis', stage: 'synthesise', status: 'ready', apps: R, tag: 'Statistics', title: 'Meta-Analysis',
    summary: 'Pool odds ratios, risk ratios, mean differences, SMDs, proportions or reported estimates: fixed and random effects, heterogeneity, subgroups, forest and funnel plots.',
    keywords: 'meta-analysis meta analysis systematic review srma pooled forest plot funnel plot heterogeneity i2 tau random effects fixed effect dersimonian laird paule mandel reml hartung knapp prediction interval subgroup egger publication bias prevalence pooled proportion',
    tool: MetaTool,
  },
  {
    id: 'grade', stage: 'synthesise', status: 'ready', apps: R, tag: 'Workflow', title: 'Certainty of Evidence (GRADE)',
    summary: 'For each outcome: the effect in people per 1,000, the reasons to rate down or up with hints from the numbers, a plain statement, and the summary of findings table for Word.',
    keywords: 'grade certainty of evidence quality of evidence summary of findings table sof evidence profile absolute effect risk per 1000 nnt baseline risk rate down rate up imprecision inconsistency indirectness publication bias optimal information size minimal important difference mid gradepro core grade guideline recommendation cochrane plain language statement',
    tool: GradeTool,
  },

  {
    id: 'results-text', stage: 'report', status: 'ready', apps: RB, tag: 'Statistics', title: 'Results to Text and Table 1',
    summary: 'Table 1 of participant characteristics with a first-draft paragraph, and every sentence and table you add from the tools, gathered for Word.',
    keywords: 'table 1 baseline characteristics participants demographic table results section write up word copy report sentences my results thesis dissertation manuscript',
    tool: ResultsTool,
  },
  {
    id: 'reporting', stage: 'report', status: 'ready', apps: R, tag: 'Workflow', title: 'Reporting Checklists',
    summary: 'The guideline for your study and its checklist (STROBE, PRISMA 2020, STARD, SPIRIT and more), a check of your draft for what it leaves out, and the PRISMA flow diagram.',
    keywords: 'reporting guideline checklist equator strobe record prisma prisma-p prisma-scr prisma-dta prisma-s scoping review systematic review protocol prospero stard diagnostic accuracy tripod ai prediction model grras spirit trial protocol trend squire quality improvement care case report cheers economic evaluation consort coreq srqr flow diagram study selection records screened draft manuscript check missing items journal submission peer review',
    tool: ReportingTool,
  },
  {
    id: 'proof', stage: 'report', status: 'ready', apps: RB, tag: 'Workflow', title: 'Numbers and Style of a Draft',
    summary: 'Paste a paper or a chapter: percentages, p-values, intervals and tables are checked against each other, with the points of style that editors and reviewers raise.',
    keywords: 'draft check proofread numbers percentages p-value test statistic confidence interval table totals statcheck sampl statistical reporting errors inconsistent abstract word count abbreviations spelling british american significant multivariate multivariable plus minus sd causal language reviewer editor thesis dissertation manuscript before submission',
    tool: ProofTool,
  },
  {
    id: 'writing', stage: 'report', status: 'ready', apps: R, tag: 'Workflow', title: 'Writing the Paper',
    summary: 'The manuscript, filled from your study plan and results, with a prompt for every item of its reporting guideline; the authors and what each did; the statements, with the use of AI, and the title page.',
    keywords: 'manuscript paper article imrad introduction methods results discussion abstract skeleton scaffold draft word authors authorship icmje credit contributions contributor roles orcid corresponding guarantor title page first page file declarations statements ethics funding conflicts of interest data sharing availability ai disclosure chatgpt generative gamer elsevier acknowledgements thesis publish',
    tool: WritingTool,
  },
  {
    id: 'publishing', stage: 'report', status: 'ready', apps: R, tag: 'Workflow', title: 'Journal and Peer Review',
    summary: 'Journals side by side, with the signs of a predatory one; the cover letter; and the reply to the reviewers, point by point, as a Word file.',
    keywords: 'journal choose target predatory indexed medline pubmed scopus doaj embase issn impact word limit article processing charge apc cover letter editor submission submit peer review reviewer comments response rebuttal revise revision resubmit decision letter',
    tool: PublishingTool,
  },
  {
    id: 'code-export', stage: 'report', status: 'ready', apps: RB, tag: 'Statistics', title: 'Code Export',
    summary: 'Every analysis as an R or Python script that reproduces the result, with the data file it reads.',
    keywords: 'code export r python script reproducible syntax spss stata rerun download csv metafor survival statsmodels scipy',
    tool: CodeTool,
  },
];

export function modulesFor(appId, { includePlanned }) {
  return MODULES.filter((m) => m.apps.includes(appId) && (includePlanned || m.status === 'ready'));
}
