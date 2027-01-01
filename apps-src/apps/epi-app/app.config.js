/* #EPI-APP: epidemiology for public health practice. Read by the app (main.jsx) and by the build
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
  // Lessons that another app of the series has.
  elsewhere: [{
    name: '#RESEARCH-APP', href: '/research-app/',
    lessons: {
      question: 'Asking a Research Question', literature: 'Finding What Is Known', objectives: 'Objectives, Hypotheses and Variables', ethics: 'Ethics and Registration',
      trials: 'Trials and Operational Research', appraisal: 'Critical Appraisal', 'p-values': 'Reading a p-Value', 'code-export': 'An Analysis That Runs Again', 'data-management': 'Clean Data From the Start',
    },
  }],
  // Review builds show planned modules with their phase; public releases set this to false.
  showPlanned: true,
};
