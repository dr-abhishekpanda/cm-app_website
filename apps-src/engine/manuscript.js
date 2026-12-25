/* The manuscript as a skeleton. Each kind of paper has its headings, and every entry of its reporting
 * guideline has one place under them (the tests check that none is left out or given twice). A heading
 * holds the text that the study plan and "My results" already give, then a prompt in [INSERT: ...] for
 * each entry still to be written. The introduction and the discussion follow Leboeuf-Yde and Gudex
 * (2026): the topic, what is known, the gap and the objectives; then the findings in the order of the
 * objectives, what explains them, other studies, the limits, what follows, and the conclusion. */
import { andList, count, inner } from './format.js';
import { sentences } from './draftcheck.js';
import { checklistName, entriesOf, guidelineById } from './reporting.js';
import { placeAfter } from './question.js';
import { CONSORT2025 } from './trials.js';
import { SRQR } from './qualitative.js';

const str = (x) => (typeof x === 'string' ? x.trim() : typeof x === 'number' ? String(x) : '');
const article = (s) => (/^[aeiou]/i.test(s) ? 'an' : 'a');
const dot = (s) => (/[.!?\])]$/.test(s) ? s : `${s}.`);
const need = (v, what) => str(v) || `[INSERT: ${what}]`;

/* ------------------------------------------------------ kinds of paper --- */

export const PAPERS = [
  { id: 'observational', name: 'Observational study', guide: 'strobe' },
  { id: 'trial', name: 'Randomised trial', guide: 'consort' },
  { id: 'evaluation', name: 'Non-randomised evaluation', guide: 'trend' },
  { id: 'accuracy', name: 'Diagnostic accuracy study', guide: 'stard' },
  { id: 'agreement', name: 'Reliability or agreement study', guide: 'grras' },
  { id: 'prediction', name: 'Prediction model study', guide: 'tripod' },
  { id: 'review', name: 'Systematic review', guide: 'prisma' },
  { id: 'scoping', name: 'Scoping review', guide: 'prisma-scr' },
  { id: 'qualitative', name: 'Qualitative study', guide: 'srqr' },
  { id: 'quality', name: 'Quality improvement', guide: 'squire' },
  { id: 'economic', name: 'Economic evaluation', guide: 'cheers' },
  { id: 'case', name: 'Case report', guide: 'care' },
];
export const paperById = (id) => PAPERS.find((p) => p.id === id) || PAPERS[0];

const OWN = new Map(Object.entries({ tnd: 'case-control study with a test-negative design', 'screening-method': 'study of vaccine effectiveness by the screening method', its: 'interrupted time series study', agreement: 'study of reliability and agreement', 'ni-trial': 'non-inferiority randomised controlled trial', srma: 'systematic review and meta-analysis', narrative: 'narrative review', scoping: 'scoping review' }));
const LEADS = new Map(Object.entries({ diagnostic: 'accuracy', 'diagnostic-cc': 'accuracy', agreement: 'agreement', prediction: 'prediction', srma: 'review', narrative: 'review', qualitative: 'qualitative', 'case-report': 'case', nrct: 'evaluation', 'before-after': 'evaluation' }));
/** The kind of paper a design leads to. */
export function paperFor(design) {
  if (!design) return 'observational';
  return LEADS.get(design.id) || (design.family === 'trials' ? 'trial' : 'observational');
}

/** The entries of a guideline: [{ id, no, name, what, section }]. */
export function entriesFor(guide, opts = {}) {
  if (guide === 'consort') return CONSORT2025.map((x) => ({ id: x.item, no: x.item, name: x.topic, what: x.text, section: x.section }));
  if (guide === 'srqr') return SRQR.map((x) => ({ id: String(x.n), no: String(x.n), name: x.name, what: x.what, section: x.section }));
  return entriesOf(guidelineById(guide), opts);
}
/** "CONSORT 2025", or "STROBE for a cross-sectional study, with RECORD". */
export const guideName = (guide, opts = {}) => (guide === 'consort' ? 'CONSORT 2025' : guide === 'srqr' ? 'SRQR' : checklistName(guidelineById(guide), opts));

/* ------------------------------------------------------------ headings --- */

/* A heading is [id, name, entries, the entries that its text answers when it has any]. */
const ETHICS = ['ethics', 'Ethics', []];
export const OUTLINES = {
  strobe: {
    title: ['1a'], abstract: ['1b', 'record-1.1', 'record-1.2', 'record-1.3'], introduction: ['2'], objectives: ['3'],
    methods: [
      ['design', 'Study Design and Setting', ['4', '5'], ['4', '5']],
      ['people', 'Participants', ['6a', '6b', 'record-6.1', 'record-6.2', 'record-6.3']],
      ['variables', 'Variables and Measurement', ['7', 'record-7.1', '8']],
      ['bias', 'Steps Against Bias', ['9'], ['9']],
      ['size', 'Sample Size', ['10'], ['10']],
      ['data', 'Data Access, Cleaning and Linkage', ['record-12.1', 'record-12.2', 'record-12.3']],
      ['stats', 'Statistical Analysis', ['12a', '11', '12b', '12c', '12d', '12e'], ['12a']], ETHICS,
    ],
    results: [
      ['who', 'Participants', ['13a', '13b', '13c', 'record-13.1', '14a', '14b', '14c'], ['14a']],
      ['main', 'Main Results', ['15', '16a', '16b', '16c'], ['15', '16a']],
      ['other', 'Other Analyses', ['17'], ['17']],
    ],
    discussion: { sum: ['18'], compare: ['20'], limits: ['19', 'record-19.1'], use: ['21'] }, statements: { funding: ['22'], data: ['record-22.1'] },
  },
  consort: {
    title: ['1a'], abstract: ['1b'], introduction: ['6'], objectives: ['7'],
    methods: [
      ['design', 'Trial Design and Setting', ['9', '11'], ['11']],
      ['involve', 'Patient and Public Involvement', ['8'], ['8']],
      ['people', 'Participants', ['12a', '12b']],
      ['intervention', 'Intervention and Comparator', ['13'], ['13']],
      ['variables', 'Outcomes', ['14', '15']],
      ['size', 'Sample Size', ['16a', '16b'], ['16a']],
      ['allocation', 'Randomisation and Blinding', ['17a', '17b', '18', '19', '20a', '20b'], ['17a', '17b', '18']],
      ['stats', 'Statistical Analysis', ['21a', '21b', '21c', '21d'], ['21a']],
      ['changes', 'Changes to the Protocol', ['10'], ['10']], ETHICS,
    ],
    results: [
      ['who', 'Participant Flow', ['22a', '22b', '23a', '23b'], ['22a', '22b']],
      ['delivery', 'Delivery of the Intervention', ['24a', '24b'], ['24a']],
      ['base', 'Baseline Characteristics', ['25'], ['25']],
      ['main', 'Outcomes', ['26'], ['26']],
      ['harms', 'Harms', ['27'], ['27']],
      ['other', 'Other Analyses', ['28'], ['28']],
    ],
    discussion: { compare: ['29'], limits: ['30'] }, statements: { registration: ['2'], protocol: ['3'], data: ['4'], funding: ['5a'], conflicts: ['5b'] },
  },
  trend: {
    title: [], abstract: ['1'], introduction: ['2'], objectives: ['5'],
    methods: [
      ['design', 'Study Design and Setting', []],
      ['people', 'Participants', ['3']],
      ['intervention', 'Interventions', ['4'], ['4']],
      ['variables', 'Outcomes', ['6']],
      ['size', 'Sample Size', ['7'], ['7']],
      ['allocation', 'Assignment to the Groups', ['8', '9']],
      ['stats', 'Statistical Analysis', ['11', '10'], ['11']], ETHICS,
    ],
    results: [
      ['who', 'Participant Flow and Recruitment', ['12', '13'], ['12']],
      ['base', 'Baseline', ['14', '15'], ['14']],
      ['main', 'Outcomes', ['16', '17'], ['17']],
      ['harms', 'Adverse Events', ['19'], ['19']],
      ['other', 'Other Analyses', ['18'], ['18']],
    ],
    discussion: { explain: ['20'], compare: ['22'], use: ['21'] }, statements: {},
  },
  stard: {
    title: ['1'], abstract: ['2'], introduction: ['3'], objectives: ['4'],
    methods: [
      ['design', 'Study Design and Setting', ['5', '8'], ['8']],
      ['people', 'Participants', ['6', '7', '9']],
      ['variables', 'Test Methods', ['10a', '10b', '11', '12a', '12b', '13a', '13b']],
      ['size', 'Sample Size', ['18'], ['18']],
      ['stats', 'Statistical Analysis', ['14', '15', '16', '17'], ['14']], ETHICS,
    ],
    results: [
      ['who', 'Participants', ['19', '20', '21a', '21b', '22'], ['20']],
      ['main', 'Test Results', ['23', '24', '25'], ['24']],
      ['other', 'Other Analyses', []],
    ],
    discussion: { limits: ['26'], use: ['27'] }, statements: { registration: ['28'], protocol: ['29'], funding: ['30'] },
  },
  grras: {
    title: [], abstract: ['1'], introduction: ['2', '3', '4', '5'], objectives: [],
    methods: [
      ['design', 'Study Design and Setting', []],
      ['people', 'Subjects and Raters', ['7']],
      ['variables', 'Ratings', ['8', '9']],
      ['size', 'Sample Size', ['6'], ['6']],
      ['stats', 'Statistical Analysis', ['10'], ['10']], ETHICS,
    ],
    results: [
      ['who', 'Subjects and Raters', ['11', '12'], ['12']],
      ['main', 'Reliability and Agreement', ['13'], ['13']],
      ['other', 'Other Analyses', []],
    ],
    discussion: { use: ['14'] }, statements: { data: ['15'] },
  },
  tripod: {
    title: ['1'], abstract: ['2'], introduction: ['3a', '3b', '3c'], objectives: ['4'],
    methods: [
      ['design', 'Source of the Data', ['5a', '5b', '6a'], ['5b', '6a']],
      ['people', 'Participants', ['6b', '6c']],
      ['outcome', 'Outcome', ['8a', '8b', '8c']],
      ['variables', 'Predictors', ['9a', '9b', '9c']],
      ['size', 'Sample Size', ['10'], ['10']],
      ['data', 'Preparing the Data', ['7', '11', '16']],
      ['stats', 'Model and Analysis', ['12a', '12b', '12c', '12d', '12e', '12f', '12g', '13', '14', '15']],
      ['involve', 'Patient and Public Involvement', ['19'], ['19']],
      ['ethics', 'Ethics', ['17'], ['17']],
    ],
    results: [
      ['who', 'Participants', ['20a', '20b', '20c'], ['20b']],
      ['model', 'The Model', ['21', '22']],
      ['main', 'Performance', ['23a', '23b', '24'], ['23a']],
      ['other', 'Other Analyses', []],
    ],
    discussion: { compare: ['25'], limits: ['26'], use: ['27a', '27b', '27c'] },
    statements: { funding: ['18a'], conflicts: ['18b'], protocol: ['18c'], registration: ['18d'], data: ['18e', '18f'] },
  },
  prisma: {
    title: ['1'], abstract: ['2'], introduction: ['3'], objectives: ['4'],
    methods: [
      ['design', 'Design and Protocol', []],
      ['people', 'Eligibility Criteria', ['5']],
      ['search', 'Sources and Search', ['6', '7'], ['7']],
      ['data', 'Selection and Data Collection', ['8', '9', '10a', '10b']],
      ['risk', 'Risk of Bias', ['11', '14'], ['11']],
      ['stats', 'Synthesis', ['12', '13a', '13b', '13c', '13d', '13e', '13f'], ['13d']],
      ['certainty', 'Certainty of the Evidence', ['15'], ['15']],
    ],
    results: [
      ['who', 'Study Selection', ['16a', '16b'], ['16a']],
      ['studies', 'Study Characteristics', ['17'], ['17']],
      ['biased', 'Risk of Bias in the Studies', ['18'], ['18']],
      ['main', 'Results of the Syntheses', ['19', '20a', '20b', '20c', '20d'], ['20b']],
      ['missing', 'Reporting Biases', ['21'], ['21']],
      ['sure', 'Certainty of the Evidence', ['22'], ['22']],
    ],
    discussion: { compare: ['23a'], limits: ['23b', '23c'], use: ['23d'] },
    statements: { registration: ['24a'], protocol: ['24b', '24c'], funding: ['25'], conflicts: ['26'], data: ['27'] },
  },
  'prisma-scr': {
    title: ['1'], abstract: ['2'], introduction: ['3'], objectives: ['4'],
    methods: [
      ['design', 'Design and Protocol', ['5']],
      ['people', 'Eligibility Criteria', ['6']],
      ['search', 'Sources and Search', ['7', '8'], ['8']],
      ['data', 'Selection and Charting', ['9', '10', '11']],
      ['risk', 'Critical Appraisal', ['12'], ['12']],
      ['stats', 'Synthesis', ['13']],
    ],
    results: [
      ['who', 'Selection of Sources', ['14'], ['14']],
      ['studies', 'Characteristics of the Sources', ['15'], ['15']],
      ['biased', 'Critical Appraisal', ['16'], ['16']],
      ['main', 'Results', ['17', '18'], ['18']],
    ],
    discussion: { sum: ['19'], limits: ['20'], conclusion: ['21'] }, statements: { funding: ['22'] },
  },
  srqr: {
    title: ['1'], abstract: ['2'], introduction: ['3'], objectives: ['4'],
    methods: [
      ['design', 'Approach and Setting', ['5', '7'], ['5']],
      ['researchers', 'Researchers and Reflexivity', ['6'], ['6']],
      ['people', 'Sampling and Participants', ['8', '12'], ['8']],
      ['variables', 'Data Collection', ['10', '11']],
      ['stats', 'Analysis', ['13', '14'], ['14']],
      ['trust', 'Trustworthiness', ['15'], ['15']],
      ['ethics', 'Ethics', ['9'], ['9']],
    ],
    results: [['who', 'Participants', []], ['main', 'Findings', ['16', '17'], ['16']]],
    discussion: { compare: ['18'], limits: ['19'] }, statements: { conflicts: ['20'], funding: ['21'] },
  },
  squire: {
    title: ['1'], abstract: ['2'], introduction: ['3', '4', '5'], objectives: ['6'],
    methods: [
      ['design', 'Context', ['7']],
      ['intervention', 'Intervention', ['8'], ['8']],
      ['allocation', 'Study of the Intervention', ['9']],
      ['variables', 'Measures', ['10']],
      ['stats', 'Analysis', ['11'], ['11']],
      ['ethics', 'Ethics', ['12'], ['12']],
    ],
    results: [['who', 'Context and Participants', []], ['main', 'Results', ['13'], ['13']], ['other', 'Other Analyses', []]],
    discussion: { sum: ['14'], explain: ['15'], limits: ['16'], conclusion: ['17'] }, statements: { funding: ['18'] },
  },
  cheers: {
    title: ['1'], abstract: ['2'], introduction: ['3'], objectives: [],
    methods: [
      ['design', 'Design, Population and Setting', ['4', '5', '6']],
      ['intervention', 'Comparators', ['7'], ['7']],
      ['frame', 'Perspective, Time Horizon and Discount Rate', ['8', '9', '10']],
      ['variables', 'Outcomes', ['11', '12', '13']],
      ['costs', 'Costs', ['14', '15']],
      ['stats', 'Model and Analysis', ['16', '17', '18', '19', '20']],
      ['involve', 'Patient and Public Involvement', ['21'], ['21']], ETHICS,
    ],
    results: [
      ['who', 'Inputs', ['22'], ['22']],
      ['main', 'Costs and Outcomes', ['23'], ['23']],
      ['other', 'Uncertainty', ['24'], ['24']],
      ['part', 'Effect of Involvement', ['25'], ['25']],
    ],
    discussion: { limits: ['26'] }, statements: { funding: ['27'], conflicts: ['28'] },
  },
  care: {
    title: ['1'], keywords: ['2'], abstract: ['3'], introduction: ['4'], objectives: [],
    methods: [],
    results: [
      ['patient', 'Patient Information', ['5']], ['findings', 'Clinical Findings', ['6']], ['timeline', 'Timeline', ['7']],
      ['tests', 'Diagnostic Assessment', ['8']], ['treatment', 'Therapeutic Intervention', ['9']], ['course', 'Follow-Up and Outcomes', ['10']],
    ],
    discussion: { compare: ['11'] }, statements: { patient: ['12'], consent: ['13'] },
  },
};
export const STATEMENTS = [['registration', 'Registration'], ['protocol', 'Protocol'], ['patient', 'Patient Perspective'], ['consent', 'Consent for Publication'], ['funding', 'Funding'], ['conflicts', 'Conflicts of Interest'], ['data', 'Data Sharing']];
const DISCUSSION = [['sum', 'Summary of the Findings'], ['explain', 'What Explains the Findings'], ['compare', 'Comparison With Other Studies'], ['limits', 'Strengths and Limitations'], ['use', 'What Follows'], ['conclusion', 'Conclusion']];

/** Every entry id that the headings of a guideline hold, in order; the tests compare it with the guideline. */
export function outlineIds(guide) {
  const o = OUTLINES[guide];
  return [...o.title, ...(o.keywords || []), ...o.abstract, ...o.introduction, ...o.objectives, ...[...o.methods, ...o.results].flatMap((s) => s[2]), ...Object.values(o.discussion).flat(), ...Object.values(o.statements).flat()];
}

/* ------------------------------------------- where a saved result goes --- */

/** The places a result can go: [{ id, name, part }]; "main" is split by objective. */
export function placesFor(guide, objectives = []) {
  const o = OUTLINES[guide], main = objectives.length > 1;
  return [
    ...o.methods.filter(([id]) => id !== 'ethics').map(([id, name]) => ({ id, name, part: 'Methods' })),
    ...o.results.flatMap(([id, name]) => (id === 'main' && main ? objectives.map((_, i) => ({ id: i ? `main-${i}` : 'main', name: `${name}, objective ${i + 1}`, part: 'Results' })) : [{ id, name, part: 'Results' }])),
    { id: 'leave', name: 'Leave out', part: '' },
  ];
}

/* Where the results of each tool usually go: [for its sentences on methods, for its results]. */
const USUAL = new Map(Object.entries({
  sampling: ['people'], 'sample-size': ['size'], 'stepped-wedge': ['size'], questionnaire: ['variables'], 'data-management': ['data', 'stats'], literature: ['search'],
  qualitative: ['stats', 'people'], trials: ['intervention', 'who'], appraisal: ['risk', 'biased'], grade: ['certainty', 'sure'], reporting: ['', 'who'], 'results-text': ['', 'base', 'who'],
}));
/** The place to suggest for a saved result: { tool, part: 'methods' | 'results', text, kind }. */
export function usualPlace(item, guide) {
  const has = (id) => placesFor(guide).some((p) => p.id === id), text = str(item.text), first = (...ids) => ids.find((id) => id && has(id));
  if (['question', 'objectives', 'design-chooser', 'ethics'].includes(item.tool)) return 'leave'; // the manuscript has its own words for these
  if (/^prisma/.test(guide) && ['sampling', 'sample-size', 'stepped-wedge', 'questionnaire'].includes(item.tool)) return 'leave';
  const [m, ...r] = USUAL.get(item.tool) || [''], methods = item.part === 'methods' || (item.part !== 'results' && ['sampling', 'sample-size', 'stepped-wedge', 'questionnaire', 'data-management', 'literature'].includes(item.tool));
  if (methods) {
    if (/\b(allocated|randomised) (in|to|by)\b/i.test(text) || /order in which|switch(ed)? to the intervention/i.test(text)) return first('allocation', 'design', 'stats') || 'leave';
    if (item.tool === 'qualitative') return first(/interview|sampl|participants (were|will be) chosen|saturation/i.test(text) && !/themes|coded|coding/i.test(text) ? 'people' : 'stats') || 'leave';
    return first(m, 'data', 'variables') || 'leave';
  }
  return first(...r, 'main') || 'leave';
}

/* -------------------------------------------------- sentences to begin --- */

const TOPIC = { pico: 'O', peco: 'O', dta: 'D', cocopop: 'Co', spider: 'PI' }, WHO = { pico: 'P', peco: 'P', dta: 'P', cocopop: 'Pop', spider: 'S' };
const val = (ctx, k) => str(ctx.values?.[k]);

/** "We conducted a cross-sectional survey among ... in ..., from ... to ...." */
export function designSentence(ctx) {
  const d = ctx.design, paper = paperById(ctx.paper), id = d?.id, review = ['review', 'scoping'].includes(paper.id);
  if (paper.id === 'case') return '';
  const noun = paper.id === 'scoping' ? OWN.get('scoping') : paper.id === 'review' ? (['srma', 'narrative'].includes(id) ? OWN.get(id) : 'systematic review') : OWN.get(id) || (d ? inner(d.name) : '');
  const kind = noun || '[INSERT: study design]', when = `from ${need(ctx.from, 'month and year')} to ${need(ctx.to, 'month and year')}`;
  if (review) return `We conducted ${article(kind)} ${kind}.`;
  const f = ctx.frame, who = inner(val(ctx, WHO[f])) || '[INSERT: participants]', place = str(ctx.place) || (f === 'cocopop' ? val(ctx, 'Ct') : '');
  const at = place ? placeAfter(who, place) : id && /\b(in|of|at|from) [A-Z]/.test(who) ? '' : ' in [INSERT: place]';
  if (id === 'case-series') return `We describe a case series of ${who}${at}, seen ${when}.`;
  const join = f === 'spider' ? 'with' : 'among', body = `${kind.startsWith('[') ? 'a' : article(kind)} ${kind} ${join} ${who}${at}`;
  const more = f === 'pico' && val(ctx, 'I') && ['trials', 'evaluations'].includes(d?.family) && !['before-after', 'its'].includes(id) ? `, comparing ${inner(val(ctx, 'I'))} ${/\bwith\b/.test(val(ctx, 'I')) ? 'against' : 'with'} ${inner(need(val(ctx, 'C'), 'comparison'))}`
    : f === 'dta' && val(ctx, 'I') ? `, judging ${inner(val(ctx, 'I'))} against ${inner(need(val(ctx, 'R'), 'reference standard'))}`
    : f === 'peco' && ['case-control', 'matched-cc', 'nested-cc'].includes(id) && val(ctx, 'O') ? `, comparing people with ${inner(val(ctx, 'O'))} (cases) with people without it (controls)` : '';
  return `We conducted ${body}, ${when}${more}.`;
}

/** "We aimed to ...": the primary and the secondary objectives in a sentence or two. */
export function objectivesSentence(objectives = []) {
  const [first, ...rest] = objectives.map((x) => str(x).replace(/\.$/, '')).filter(Boolean), bare = (x) => x.replace(/^To\s+/, '').replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase());
  if (!first) return '';
  const a = /^to\s/i.test(first) ? `We aimed to ${bare(first)}.` : `The objective was: ${inner(first)}.`;
  if (!rest.length) return a;
  const all = rest.every((x) => /^to\s/i.test(x));
  return `${a} ${rest.length === 1 ? 'The secondary objective was' : 'Secondary objectives were'}${all ? ` ${rest.map((x, i) => `${i && i === rest.length - 1 ? 'and ' : ''}to ${bare(x)}`).join(rest.length > 2 ? '; ' : ' ')}` : `: ${rest.map(inner).join('; ')}`}.`;
}

/** The variables in sentences, by their role. */
export function variablesText(variables = []) {
  const say = (v) => { const name = inner(str(v.name)), def = str(v.definition).replace(/\.$/, '').replace(new RegExp(`^${str(v.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:\\s*`, 'i'), ''); const more = [def, str(v.unit) && !def.includes(str(v.unit)) ? str(v.unit) : '', str(v.measure) ? `measured by ${inner(str(v.measure).replace(/\.$/, ''))}` : '', str(v.when) ? inner(str(v.when)) : ''].filter(Boolean).join('; '); return `${name}${more ? ` (${more})` : ''}`; };
  const of = (...roles) => variables.filter((v) => str(v?.name) && roles.includes(v.role)).map(say), out = [];
  const add = (roles, one, many) => { const xs = of(...roles); if (xs.length) out.push(`${xs.length === 1 ? one : many} ${andList(xs)}.`); };
  add(['Outcome'], 'The outcome was', 'The outcomes were');
  add(['Exposure'], 'The exposure was', 'The exposures were');
  add(['Index test'], 'The index test was', 'The index tests were');
  add(['Reference standard'], 'The reference standard was', 'The reference standards were');
  add(['Confounder'], 'We recorded one possible confounder:', 'We recorded these possible confounders:');
  add(['Effect modifier'], 'We looked for effect modification by', 'We looked for effect modification by');
  add(['Descriptive'], 'We also recorded', 'We also recorded');
  return out.join(' ');
}

const TEST = (re, name, not = null) => ({ re, name, not });
/* The methods the tools name in their sentences. */
const NAMED = [
  TEST(/\bWilson\b/, 'Wilson intervals for proportions'), TEST(/exact Poisson/, 'exact Poisson intervals for rates'),
  TEST(/Shapiro-Wilk/, 'the Shapiro-Wilk test'),
  TEST(/\bWelch's t\b/, "Welch's t-test"), TEST(/\bpaired t\b/, 'the paired t-test'), TEST(/reference value[^.]*\bt = /, 'the one-sample t-test'), TEST(/\bStudent's t\b/, "Student's t-test"),
  TEST(/one-way ANOVA/, 'one-way ANOVA'), TEST(/Welch's F\(/, "Welch's ANOVA"), TEST(/repeated-measures ANOVA/, 'repeated-measures ANOVA'), TEST(/Tukey/, "Tukey's comparisons"), TEST(/Games-Howell/, 'Games-Howell comparisons'),
  TEST(/Mann-Whitney/, 'the Mann-Whitney U test'), TEST(/Wilcoxon signed-rank/, 'the Wilcoxon signed-rank test'), TEST(/Kruskal-Wallis/, 'the Kruskal-Wallis test'), TEST(/Dunn's comparisons/, "Dunn's comparisons"), TEST(/Friedman/, 'the Friedman test'),
  TEST(/\u03c7\u00b2/, 'the chi-square test', /log-rank|Mantel|McNemar|Friedman|subgroup|Kruskal/), TEST(/Fisher's exact/, "Fisher's exact test"), TEST(/McNemar/, "McNemar's test"), TEST(/Cochran's Q/, "Cochran's Q test"), TEST(/exact binomial/, 'the exact binomial test'),
  TEST(/Pearson/, "Pearson's correlation"), TEST(/Spearman/, "Spearman's correlation"), TEST(/Kendall's \u03c4/, "Kendall's rank correlation"),
  TEST(/linear regression/, 'linear regression'), TEST(/logistic regression/, 'logistic regression'), TEST(/Mantel-Haenszel/, 'Mantel-Haenszel stratified analysis', /meta-analysis/),
  TEST(/Kaplan-Meier|median survival/, 'Kaplan-Meier estimates'), TEST(/log-rank/, 'the log-rank test'),
  TEST(/area under the ROC|\bAUC\b/, "ROC curves, with DeLong's intervals"), TEST(/kappa/i, "Cohen's kappa", /Fleiss/), TEST(/Fleiss' kappa/, "Fleiss' kappa"), TEST(/\bICC\b/, 'the intraclass correlation coefficient'), TEST(/Bland-Altman|limits of agreement/, 'Bland-Altman limits of agreement'), TEST(/Cronbach/, "Cronbach's alpha"),
  TEST(/random-effects/, 'random-effects meta-analysis'), TEST(/fixed-effect|common-effect/, 'fixed-effect meta-analysis'), TEST(/standardised (mortality|incidence) ratio/, 'indirect standardisation'), TEST(/screening method/, 'the screening method for vaccine effectiveness'),
];
/** The methods of analysis that these texts name. */
export const methodsNamed = (texts) => NAMED.filter((x) => texts.some((t) => x.re.test(t) && !x.not?.test(t))).map((x) => x.name);

/* -------------------------------------------------------- the skeleton --- */

/* The entries of the discussion that its first prompts ask for already. */
const SAID = { strobe: ['18', '19', '20'], consort: ['30'], trend: ['20', '22'], stard: ['26'], tripod: ['26'], prisma: ['23a', '23d'], 'prisma-scr': ['19', '21'], srqr: ['19'], squire: ['14', '16', '17'] };
const full = (s) => s.texts.length > 0 || s.prompts.length > 0;
const words = (s) => (s.replace(/\[INSERT:[^\]]*\]/g, ' ').match(/[\p{L}\p{N}][\p{L}\p{N}'\u2019.,/-]*/gu) || []).length;
const PLACES = /\[INSERT:[^\]]*\]/g;
const lower = (s) => inner(s).replace(/\]/g, ')').replace(/\[/g, '(');

/**
 * ctx: { paper, variant, addOn, title, keywords, place, from, to, design: { id, family, name, watch }, frame, values,
 *   objectives: [text], variables, results: [{ id, tool, kind, text | title, columns, rows, note, at }], ethics, software,
 *   statements: { funding: text, ... }, cite: [references], unguided, blind, marks }
 * unguided: the guideline does not cover the design, so the report does not say that it follows it;
 * blind: the reviewers must not see the names, so the statements are left out (they are on the title page);
 * marks: false leaves the numbers of the entries out of the prompts.
 * Returns { paper, guide, name, sections: [{ id, name, subs: [{ id, name, texts, prompts }] }], tables, open, words, unplaced }.
 */
export function buildManuscript(ctx) {
  const paper = paperById(ctx.paper), { guide } = paper, o = OUTLINES[guide], opts = { variant: ctx.variant, addOn: ctx.addOn }, name = guideName(guide, opts), short = guide === 'consort' ? 'CONSORT' : guide === 'srqr' ? 'SRQR' : guidelineById(guide).name.replace(/ (\d{4}|2\.0)$/, '');
  const entries = new Map(entriesFor(guide, opts).map((x) => [x.id, x])), objectives = (ctx.objectives || []).map(str).filter(Boolean);
  const prompt = (id) => { const x = entries.get(id); return `[INSERT: ${lower(x.what)}${ctx.marks === false ? '' : ` (${/^RECORD/.test(x.no) ? x.no.replace(' ', ' item ') : `${short} item ${x.no}`})`}]`; };
  const left = (ids, done = []) => ids.filter((id) => entries.has(id) && !done.includes(id)).map(prompt);
  const saved = ctx.results || [], places = new Set(placesFor(guide, objectives).map((p) => p.id)), at = (id) => saved.filter((r) => r.at === id);
  const tables = [], show = (rs) => rs.map((r) => {
    if (r.kind !== 'table') return dot(str(r.text));
    const title = str(r.title).replace(/^(Supplementary )?Table\s+[\dSIVX]+\s*[.:]?\s*/i, '').replace(/\.$/, '') || '[INSERT: title of the table]';
    tables.push({ ...r, n: tables.length + 1, title });
    return `Table ${tables.length} shows ${/^(the|a|an)\s/i.test(title) || title.startsWith('[') ? inner(title) : `the ${inner(title)}`}.`;
  });
  const f = ctx.frame, topic = lower(val(ctx, TOPIC[f])), review = ['review', 'scoping'].includes(paper.id), place = str(ctx.place) || 'the study area', factor = f === 'spider' ? '' : lower(val(ctx, f === 'peco' ? 'E' : 'I'));
  const found = new Set(placesFor(guide, objectives).filter((p) => p.part === 'Results').map((p) => p.id));

  const own = {
    design: () => [designSentence(ctx), ctx.unguided ? '' : `This report follows ${name} [INSERT: number of the reference].`].filter(Boolean),
    variables: () => [variablesText(ctx.variables)].filter(Boolean),
    ethics: () => [str(ctx.ethics)].filter(Boolean),
    stats: () => {
      const used = methodsNamed(saved.filter((r) => found.has(r.at)).map((r) => str(r.text) || [r.title, r.note, ...(r.columns || [])].map(str).join(' ')));
      return used.length ? [`We used ${andList(used)}, and give estimates with 95% confidence intervals. [INSERT: ${review ? 'why this model, and how you judged heterogeneity' : 'which method answers which objective, and how you chose what to adjust for'}]`, ...(str(ctx.software) ? [`Analyses were done in ${str(ctx.software)}.`] : [])] : [];
    },
  };
  const sub = ([id, heading, ids, done = []]) => {
    const texts = [...(own[id]?.() || []), ...show(at(id))], vars = ctx.variables || [];
    let answered = texts.length ? done : [];
    if (id === 'variables' && vars.length && guide === 'strobe') answered = [...(vars.every((v) => str(v?.definition)) ? ['7'] : []), ...(vars.every((v) => str(v?.measure)) ? ['8'] : [])];
    const extra = id === 'ethics' && !texts.length && !ids.length ? ['[INSERT: the ethics committee, the number and date of its approval, and how consent was taken]'] : [];
    return { id, name: heading, texts, prompts: [...extra, ...left(ids, answered)] };
  };
  const main = ([id, heading, ids, done = []]) => {
    const groups = (objectives.length ? objectives : ['']).map((goal, i) => { const found = at(i ? `main-${i}` : 'main'); return { goal, found, texts: show(found) }; });
    const texts = groups.flatMap((g) => (g.found.length ? g.texts : g.goal ? [`[INSERT: the result that answers this objective: ${lower(g.goal.replace(/\.$/, ''))}]`] : []));
    return { id, name: heading, texts, prompts: left(ids, groups.every((g) => g.found.length) ? done : []) };
  };

  const goal = objectivesSentence(objectives), design = designSentence(ctx), outcome = (ctx.variables || []).filter((v) => v?.role === 'Outcome' && str(v.name)).map((v) => inner(str(v.name)));
  const firstMain = at('main').find((r) => r.kind !== 'table'), firstLine = firstMain ? dot(sentences(str(firstMain.text))[0] || '') : '';
  const introduction = { id: 'introduction', name: 'Introduction', subs: [{ id: 'background', name: '', texts: paper.id === 'case' ? [] : [
    `[INSERT: the problem and why it matters${topic ? `: ${topic}` : ''}; how common it is in India${review ? '' : ` and in ${lower(place)}`}, with the source and its year]`,
    `[INSERT: what the reader must know to follow your objectives${factor ? `, such as what earlier studies found about ${factor}` : ''}; one reference beside each statement]`,
    '[INSERT: what is still missing, contradictory or untested: one gap for each objective]',
  ], prompts: left(o.introduction, ['strobe', 'consort', 'trend', 'prisma', 'prisma-scr', 'srqr', 'cheers'].includes(guide) ? o.introduction : []) }, { id: 'objectives', name: '', texts: goal ? [goal] : [], prompts: goal ? [] : o.objectives.length ? left(o.objectives) : paper.id === 'case' ? [] : ['[INSERT: the objectives, each of which the results will answer]'] }] };

  const answered = paper.id === 'case' ? [] : (objectives.length ? objectives : ['the main objective']).map((g, i) => `[INSERT: the answer to objective ${i + 1} in plain words, without statistics: ${lower(g.replace(/\.$/, ''))}]`);
  const talk = {
    sum: answered,
    explain: paper.id === 'case' ? [] : ['[INSERT: what may explain the findings that a reader would not guess; do not repeat the introduction]'],
    compare: paper.id === 'case' ? [] : ['[INSERT: which studies agree with yours, those from India first, and why any differ: design, people, definitions or methods]'],
    limits: paper.id === 'case' ? [] : ['[INSERT: what is strong about this study beyond what its design always gives]', ...(ctx.design?.watch || []).map((w) => `[INSERT: ${lower(str(w).replace(/\.$/, ''))}: whether this touches your study, which way it pushes the result, and what you did about it]`)],
    use: paper.id === 'case' ? [] : ['[INSERT: what should change, and who should change it: in care, in the programme, or in the next study; name the change instead of asking for more research]'],
    conclusion: ['[INSERT: the answer in one or two sentences, no stronger than the design allows, and what follows from it]'],
  };
  const discussion = { id: 'discussion', name: 'Discussion', subs: DISCUSSION.map(([id, heading]) => ({ id, name: heading, texts: talk[id], prompts: left(o.discussion[id] || [], SAID[guide]) })).filter(full) };

  const brief = guide === 'prisma' ? new Map(entriesFor('prisma-abstract').map((x) => [x.id, `[INSERT: ${lower(x.what)}${ctx.marks === false ? '' : ` (PRISMA for Abstracts, item ${x.no})`}]`])) : null, list = (...ids) => ids.map((id) => brief.get(String(id))).join(' ');
  const abstractParts = paper.id === 'case' ? null : brief ? [
    ['Background', `[INSERT: why the review was needed, in one sentence.] ${goal ? objectivesSentence(objectives.slice(0, 1)) : list(2)}`],
    ['Methods', `${design} ${list(3, 4, 5, 6)}`],
    ['Results', `${list(7)} ${firstLine || list(8)}`],
    ['Conclusions', list(9, 10)], ['Registration and Funding', list(12, 11)],
  ] : [
    ['Background', `[INSERT: what is not known, in one sentence.]${goal ? ` ${objectivesSentence(objectives.slice(0, 1))}` : ' [INSERT: the objective.]'}`],
    ['Methods', `${design || '[INSERT: the design, the people and the place.]'}${outcome.length ? ` The main outcome was ${outcome[0]}.` : ' [INSERT: the main outcome, and how it was measured.]'}`],
    ['Results', `[INSERT: how many took part, and who they were.] ${firstLine || '[INSERT: the answer to each objective, with its estimate and 95% confidence interval.]'}`],
    ['Conclusions', '[INSERT: the answer, no stronger than the design allows, and what follows from it.]'],
  ];
  const methods = { id: 'methods', name: 'Methods', subs: o.methods.map(sub).filter(full) };
  const results = { id: 'results', name: paper.id === 'case' ? 'Case Report' : 'Results', subs: o.results.map((s) => (s[0] === 'main' ? main(s) : sub(s))).filter(full) };
  const abstract = { id: 'abstract', name: 'Abstract', subs: [{ id: 'abstract', name: '', leads: abstractParts, texts: abstractParts ? abstractParts.map(([a, t]) => `${a}: ${t}`) : [], prompts: left(o.abstract, abstractParts ? ['1b', '1', '2'] : []) }] };
  const statements = { id: 'statements', name: 'Statements', subs: STATEMENTS.filter(([id]) => o.statements[id] || str(ctx.statements?.[id])).map(([id, heading]) => { const t = str(ctx.statements?.[id]); return { id, name: heading, texts: t ? [t] : [], prompts: t ? [] : left(o.statements[id] || []) }; }).filter(full) };
  const sections = [abstract, introduction, methods, results, discussion, ...(ctx.blind ? [] : [statements])].filter((s) => s.subs.length);
  const text = (ss) => ss.flatMap((s) => s.subs.flatMap((x) => [...x.texts, ...x.prompts])).join(' ');
  return {
    paper, guide, name, sections, tables, objectives, title: str(ctx.title), keywords: str(ctx.keywords), cite: ctx.cite || [],
    open: (text(sections).match(PLACES) || []).length,
    words: { abstract: words(text([abstract])), text: words(text([introduction, methods, results, discussion])) },
    unplaced: saved.filter((r) => r.at !== 'leave' && !places.has(r.at)), unanswered: objectives.map((_, i) => i).filter((i) => !at(i ? `main-${i}` : 'main').length),
  };
}

const FIGURE = { consort: 'the flow of participants (CONSORT 2025)', prisma: 'the selection of studies (PRISMA 2020)', 'prisma-scr': 'the selection of sources', stard: 'the flow of participants', trend: 'the flow of participants', tripod: 'the flow of participants' };

/** The manuscript as blocks for docxBytes. */
export function manuscriptBlocks(m) {
  const B = [], p = (text, more) => B.push({ kind: 'p', text, ...more });
  B.push({ kind: 'title', text: m.title || '[INSERT: title, with the study design in it]' });
  for (const s of m.sections) {
    B.push({ kind: 'h1', text: s.name });
    for (const x of s.subs) {
      if (x.name) B.push({ kind: 'h2', text: x.name });
      if (x.leads) x.leads.forEach(([lead, t]) => p(t, { lead: `${lead}: ` })); else x.texts.forEach((t) => p(t));
      x.prompts.forEach((t) => p(t));
    }
    if (s.id === 'abstract') p(m.keywords || '[INSERT: key words, from MeSH where they exist]', { lead: 'Keywords: ' });
  }
  B.push({ kind: 'h1', text: 'References' });
  p('[INSERT: the references in the style of the journal, numbered as they are first mentioned; check that none has been retracted]');
  if (m.cite.length) { p('To cite where the text names them:', { keep: true }); m.cite.forEach((t) => B.push({ kind: 'bullet', text: t })); }
  if (m.tables.length) {
    B.push({ kind: 'break' }, { kind: 'h1', text: 'Tables' });
    for (const t of m.tables) { p(`Table ${t.n}. ${t.title}`, { bold: true, keep: true }); B.push({ kind: 'table', columns: t.columns, rows: t.rows, small: (t.columns || []).length > 5, widths: (t.columns || []).map((_, i) => (i ? 1 : 1.8)) }); if (str(t.note)) p(str(t.note)); }
  }
  if (FIGURE[m.guide]) { B.push({ kind: 'h1', text: 'Figures' }); p(`[INSERT: Figure 1, ${FIGURE[m.guide]}; save it from its tool as a PNG and give it a legend]`); }
  return B;
}

/** What to settle before the text is written: [{ ok, text }]. */
export function manuscriptChecks(m, ctx) {
  const out = [], no = (text) => out.push({ ok: false, text }), yes = (text) => out.push({ ok: true, text }), n = m.objectives.length;
  if (ctx.unguided) no(`No reporting guideline covers this design: ${ctx.design ? inner(ctx.design.name) : 'not chosen'}. The prompts are those of ${m.name}, the nearest one: keep what fits, and do not say that the report follows it.`);
  if (!n) { if (m.guide !== 'care') no('No objectives yet. They set the order of the results and the discussion: write them in Objectives, Hypotheses and Variables.'); }
  else if (m.unanswered.length) no(`${m.unanswered.length === n ? (n === 1 ? 'The objective has no result yet' : 'No objective has a result yet') : `Objective ${andList(m.unanswered.map((i) => i + 1))} ${m.unanswered.length === 1 ? 'has' : 'have'} no result yet`}. Add results from the tools, or drop an objective that was not studied and say so.`);
  else yes(n === 1 ? 'The objective has a result.' : `Each of the ${count(n)} objectives has a result.`);
  if (n && ctx.drafted) no('The objectives are still the first draft of the app. Read them once more, because the whole paper follows them.');
  const plain = str(ctx.title).toLowerCase();
  if (!plain) no('Give the paper a title.');
  else if (/\[insert/.test(plain)) no('The title still has a place to fill in.');
  if (ctx.limits?.abstract && m.words.abstract > ctx.limits.abstract) no(`The abstract has ${count(m.words.abstract)} words already; the journal allows ${count(ctx.limits.abstract)}.`);
  return out;
}
