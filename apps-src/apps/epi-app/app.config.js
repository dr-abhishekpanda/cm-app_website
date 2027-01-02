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
  lede: 'Find the figures that India already has, measure disease and its causes, judge tests, vaccines and screening, choose a study design, investigate an outbreak, and see what stops an infection: tested tools that work offline.',
  description: 'Epidemiology tools for public health practice: sources of health data in India, frequency and association, confounding and standardisation, diagnostic tests, vaccines and screening, outbreaks and transmission, study designs and sample size. Works offline. #CM-APP',
  search: ['odds ratio', 'outbreak', 'NFHS'],
  // Its own headings; the order here is the order on the page.
  stages: [
    { id: 'begin', label: 'Begin', blurb: 'What epidemiology is for, and where its data come from.', modules: ['epidemiology', 'data-sources'] },
    { id: 'measure', label: 'Measure', blurb: 'How often, how much more often, and compared fairly.', modules: ['measures', 'stratified'] },
    { id: 'investigate', label: 'Investigate', blurb: 'From the first report to the cause, and how to stop it.', modules: ['outbreak', 'transmission'] },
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
