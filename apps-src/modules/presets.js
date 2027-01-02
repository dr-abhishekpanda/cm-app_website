/* Values a tool accepts from the address, so another tool can open it ready for a design:
 * #/tool/measures?tab=two&design=case-control. Each tool reads only the keys listed here and
 * falls back to its usual start for anything else. The design chooser's links are checked
 * against this list (tests/engine/designs.test.mjs). */
export const PRESETS = {
  measures: { tab: ['freq', 'two', 'pt', 'matched', 'impact'], design: ['cohort', 'case-control', 'cross'], kind: ['prop', 'rate'] },
  'sample-size': {
    design: ['prop', 'mean', 'diag', 'two-props', 'cc', 'cohort', 'two-means', 'paired-means', 'paired-props', 'one-mean', 'one-prop',
      'corr', 'anova', 'regression', 'survival', 'ni-props', 'ni-means'],
    cluster: ['none', 'icc', 'de'],
  },
  diagnostic: { tab: ['test', 'roc', 'compare'], design: ['cross', 'case-control'], kind: ['binary', 'paired', 'unpaired', 'summary'] },
  vaccines: { tab: ['ve', 'programme'], design: ['cohort', 'pt', 'case-control', 'tnd', 'matched', 'screening', 'published'] },
  stratified: { tab: ['strat', 'direct', 'indirect'], design: ['cohort', 'case-control', 'cross', 'pt'] },
  agreement: { tab: ['kappa', 'fleiss', 'icc', 'ba', 'alpha'] },
  regression: { kind: ['linear', 'logistic'] },
  tests: { tab: ['choose', 'run'] },
  outbreak: { tab: ['curve', 'attack', 'food', 'incubation'] },
  'data-sources': {
    tab: ['find', 'all', 'expected', 'lists'], area: ['india', 'state', 'district', 'local'],
    need: 'people births sexratio infants mothers deaths causes pregnancy vaccines growth anaemia planning outbreaks tb insects hiv pressure tobacco cancer old illness costs staff burden'.split(' '),
  },
  transmission: { tab: ['herd', 'epidemic', 'growth', 'contacts', 'diseases'], disease: 'chickenpox chikungunya cholera covid dengue diphtheria hepa hepe influenza leptospirosis measles mumps nipah norovirus pertussis rabies rsv rotavirus rubella scrub smallpox tb typhoid'.split(' ') },
  question: { tab: ['frame', 'finer', 'title'] },
  objectives: { tab: ['objectives', 'hypotheses', 'variables'] },
  sampling: { tab: ['sample', 'randomise'], method: ['srs', 'sys', 'strat', 'pps'] },
  literature: { tab: ['search', 'refs'] },
  questionnaire: { tab: ['wording', 'validity', 'translation', 'reliability'], method: ['cvi', 'cvr'] },
  'data-management': { tab: ['codebook', 'check'] },
  ethics: { tab: ['review', 'consent', 'registration'] },
  trials: { tab: ['intervention', 'precis', 'implementation', 'flow', 'checklist'] },
  'stepped-wedge': { tab: ['size', 'schedule', 'order'] },
  qualitative: { tab: ['approach', 'guide', 'saturation', 'analysis', 'mixed', 'checklist'] },
  reporting: {
    tab: ['find', 'checklist', 'draft', 'flow'], record: ['yes'], variant: ['cross-sectional', 'case-control', 'cohort', 'develop', 'evaluate', 'both'],
    list: ['strobe', 'care', 'spirit', 'trend', 'squire', 'stard', 'grras', 'tripod', 'prisma', 'prisma-abstract', 'prisma-p', 'prisma-scr', 'prisma-dta', 'prisma-s', 'cheers'],
  },
  survival: {},
  'meta-analysis': {},
  appraisal: {
    tab: ['one', 'all', 'two'],
    form: ['rob2', 'rob2-cluster', 'rob2-cross', 'robins-i', 'robins-e', 'quadas3', 'quadas2', 'probast', 'nos-cohort', 'nos-cc', 'amstar2', 'jbi-rct', 'jbi-qe', 'jbi-cs', 'jbi-cc', 'jbi-prev', 'jbi-series', 'jbi-report', 'jbi-qual'],
  },
  grade: { tab: ['rate', 'table'] },
  'results-text': { tab: ['table1', 'mine'] },
  grant: { tab: ['field', 'timeline', 'budget'] },
  economics: { tab: ['cost', 'options', 'trial', 'years'] },
  proof: {},
  writing: { tab: ['manuscript', 'authors', 'statements'] },
  publishing: { tab: ['journal', 'letter', 'reply'] },
  describe: {},
};

/** The preset value if the tool accepts it, otherwise the fallback. */
export const pick = (preset, tool, key, fallback) => {
  const v = preset?.[key];
  return v != null && PRESETS[tool]?.[key]?.includes(v) ? v : fallback;
};

/** The address that opens a tool with a preset. */
export const toolHref = (tool, preset = {}) => {
  const q = Object.entries(preset).filter(([, v]) => v != null && v !== '').map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  return `#/tool/${tool}${q ? `?${q}` : ''}`;
};
