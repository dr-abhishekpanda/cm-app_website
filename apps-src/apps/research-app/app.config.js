/* #RESEARCH-APP: the complete research assistant. Read by the app (apps/start.jsx) and by the build
 * (title, manifest, icons, output folder). Keep it free of browser-only code. */
export default {
  id: 'research',
  path: 'research-app',
  name: '#RESEARCH-APP',
  shortName: 'RESEARCH-APP',
  title: 'Research Methodology Assistant',
  version: '0.1.0',
  markLetter: 'R',
  tagline: 'Research Methodology, Epidemiology and Biostatistics',
  headline: ['From research question to', 'published paper'],
  lede: 'Plan, design, analyse and report a study in one place: tested statistical and epidemiological tools, lessons at three depths, and practice with fresh numbers. Works offline.',
  description: 'An end-to-end research assistant for medical and public health research: question framing, design, sampling, sample size, analysis, systematic reviews and reporting, with lessons and practice. Works offline. #CM-APP',
  search: ['sample size', 'kappa', 'odds ratio'],
  // Lessons that another app of the series has.
  elsewhere: [{ name: '#EPI-APP', href: '/epi-app/', lessons: { outbreak: 'Investigating an Outbreak' } }],
  // Review builds show planned modules with their phase; public releases set this to false.
  showPlanned: true,
};
