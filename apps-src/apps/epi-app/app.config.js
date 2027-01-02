/* #EPI-APP: epidemiology for public health practice. Read by the app (apps/start.jsx) and by the build
 * (title, manifest, icons, output folder). Keep it free of browser-only code. */
export default {
  id: 'epi',
  path: 'epi-app',
  name: '#EPI-APP',
  shortName: 'EPI-APP',
  title: 'Epidemiology Toolkit',
  version: '0.1.0',
  markLetter: 'E',
  tagline: 'Epidemiology for Public Health Practice',
  headline: ['From field data to', 'public health action'],
  lede: 'Measure disease and its causes, adjust for confounding, judge tests, vaccines and screening, choose a study design, and investigate an outbreak: tested tools that work offline.',
  description: 'Epidemiology tools for public health practice: frequency and association, confounding and standardisation, diagnostic tests, vaccines and screening, study designs, sample size and outbreak investigation. Works offline. #CM-APP',
  search: ['odds ratio', 'outbreak', 'screening'],
  // Its own headings; the order here is the order on the page.
  stages: [
    { id: 'measure', label: 'Measure', blurb: 'How often, how much more often, and compared fairly.', modules: ['measures', 'stratified'] },
    { id: 'investigate', label: 'Investigate', blurb: 'From the first report to the cause.', modules: ['outbreak'] },
    { id: 'protect', label: 'Test and Protect', blurb: 'What a test, a vaccine or a screening programme is worth.', modules: ['diagnostic', 'vaccines'] },
    { id: 'study', label: 'Study', blurb: 'The design, the sample and its size.', modules: ['design-chooser', 'sampling', 'sample-size'] },
  ],
  // Lessons that another app of the series has.
  elsewhere: [{
    name: '#RESEARCH-APP', href: '/research-app/',
    lessons: {
      question: 'Asking a Research Question', literature: 'Finding What Is Known', objectives: 'Objectives, Hypotheses and Variables', ethics: 'Ethics and Registration',
      trials: 'Trials and Operational Research', appraisal: 'Critical Appraisal', 'p-values': 'Reading a p-Value', 'code-export': 'An Analysis That Runs Again', 'data-management': 'Clean Data From the Start',
    },
  }],
  showPlanned: false,
};
