/* #BIOSTATS-APP: statistics for health research. Read by the app (apps/start.jsx) and by the build
 * (title, manifest, icons, output folder). Keep it free of browser-only code. */
export default {
  id: 'biostats',
  path: 'biostats-app',
  name: '#BIOSTATS-APP',
  shortName: 'BIOSTATS-APP',
  title: 'Biostatistics Toolkit',
  version: '0.1.0',
  markLetter: 'B',
  tagline: 'Statistics for Health Research',
  headline: ['From a data sheet to', 'a\u00a0sound result'],
  lede: 'Paste your data, see what they look like, choose the test that fits, adjust for other variables and work out how many people you need. Every result comes with its interval, its checks, a sentence for your paper and the R or Python code. Works offline.',
  description: 'Statistics for medical and public health research: descriptive statistics, tests, regression, survival, agreement, diagnostic accuracy, sample size, meta-analysis, Table 1 and R and Python code, with lessons and practice. Works offline. #CM-APP',
  search: ['t-test', 'kappa', 'sample size'],
  // Its own headings; the order here is the order on the page.
  stages: [
    { id: 'describe', label: 'Describe', blurb: 'What the data look like, before anything is tested.', modules: ['describe', 'results-text'] },
    { id: 'compare', label: 'Compare', blurb: 'Is there a difference, and how large is it?', modules: ['tests', 'p-values', 'measures'] },
    { id: 'adjust', label: 'Adjust and Follow Up', blurb: 'Other variables taken into account, and people followed over time.', modules: ['stratified', 'regression', 'survival'] },
    { id: 'judge', label: 'Judge a Measurement', blurb: 'Do raters, scales and tests agree, and are they right?', modules: ['agreement', 'diagnostic'] },
    { id: 'size', label: 'Plan the Numbers', blurb: 'Who takes part, and how many.', modules: ['sample-size', 'sampling', 'stepped-wedge'] },
    { id: 'pool', label: 'Pool Studies', blurb: 'One estimate from many studies.', modules: ['meta-analysis'] },
    { id: 'check', label: 'Check and Share', blurb: 'The numbers checked once more, and an analysis that others can run.', modules: ['proof', 'code-export'] },
  ],
  // Lessons that another app of the series has.
  elsewhere: [{
    name: '#RESEARCH-APP', href: '/research-app/',
    lessons: {
      question: 'Asking a Research Question', objectives: 'Objectives, Hypotheses and Variables', 'data-management': 'Clean Data From the Start', 'design-chooser': 'Choosing a Study Design',
      appraisal: 'Critical Appraisal', reporting: 'So That Others Can Use It', writing: 'Writing the Paper', publishing: 'From the Journal to the Reply',
    },
  }],
  showPlanned: false,
};
