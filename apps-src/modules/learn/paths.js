/* Paths: lessons in an order that serves one purpose, and the competencies of the MBBS curriculum that the lessons serve.
 * Plain data and functions without a page, so that the tests can read them. */

/** The competencies, in our own words, as read in the NMC's curriculum of 2024 (Volume II, Community Medicine, CM6 and CM7).
 * [number, what the student can do, level, lessons]. Level: K knows, KH knows how, SH shows how. An empty list means that
 * no lesson serves it yet, and the page says so. Read them again when the NMC publishes a new edition. */
export const CURRICULUM = { title: 'Competency Based Undergraduate Curriculum for the Indian Medical Graduate', by: 'National Medical Commission', year: 2024, ref: 'nmcCurriculum2024' };
export const COMPETENCIES = [
  ['CM6.1', 'Turn a problem into a research question', 'KH', ['question', 'objectives']],
  ['CM6.2', 'Collect data, sort and analyse them, and present and interpret the result', 'SH', ['data-management', 'describe', 'results-text']],
  ['CM6.3', 'Use simple statistics and tests of significance in different designs', 'SH', ['p-values', 'tests']],
  ['CM6.4', 'Use the common ways of sampling, frequency tables, averages and spread', 'SH', ['sampling', 'describe']],
  ['CM6.5', 'Use software for statistics', 'SH', ['code-export']],
  ['CM6.6', 'Describe a data set', 'SH', ['describe']],
  ['CM7.1', 'Say what epidemiology is, on what it rests and what it is used for', 'KH', ['epidemiology']],
  ['CM7.2', 'Explain how diseases are transmitted, and how they are prevented and controlled', 'KH', ['transmission', 'epidemiology']],
  ['CM7.3', 'Say where epidemiological data come from', 'KH', ['data-sources']],
  ['CM7.4', 'Calculate and interpret indicators of illness and death', 'SH', ['measures', 'stratified']],
  ['CM7.5', 'Describe the designs of epidemiological studies', 'KH', ['design-chooser', 'trials']],
  ['CM7.6', 'Judge screening tests, and whether they are needed', 'SH', ['diagnostic', 'vaccines']],
  ['CM7.7', 'Investigate an epidemic, and explain how it is controlled', 'SH', ['outbreak', 'transmission']],
  ['CM7.8', 'Explain association, causation and bias', 'KH', ['design-chooser', 'stratified', 'epidemiology']],
  ['CM7.9', 'Use computers in epidemiology', 'KH', ['code-export', 'data-management']],
  ['CM7.10', 'Write a research proposal', 'SH', ['question', 'literature', 'objectives', 'sample-size', 'ethics']],
  ['CM7.11', 'Appraise a published article', 'SH', ['appraisal', 'p-values']],
].map(([id, text, level, lessons]) => ({ id, text, level, lessons }));

/** steps: [lesson, what it is good for on this path]. `topic`: the competencies shown with the path. */
export const PATHS = [
  {
    id: 'mbbs-epidemiology', title: 'MBBS: Epidemiology', topic: 'CM7',
    lede: 'The competencies of epidemiology in the MBBS curriculum, one lesson after the other. The basic depth is enough for a start.',
    steps: [
      ['epidemiology', 'What it is used for, and at which points a disease can be stopped.'],
      ['data-sources', 'Where the figures on health in India come from, and whom they leave out.'],
      ['measures', 'Prevalence and incidence, risk and odds: how often, and how much more often.'],
      ['design-chooser', 'Which study answers which question, and how each can mislead.'],
      ['stratified', 'When a third thing is behind it: confounding, and rates that can be compared.'],
      ['diagnostic', 'What a positive test means, in the ward and in the village.'],
      ['vaccines', 'Whether a vaccine protects, and whether a screening programme is worth it.'],
      ['transmission', 'How an infection travels, and which link of its chain is the weakest.'],
      ['outbreak', 'From the first telephone call to the report.'],
      ['appraisal', 'Reading a paper and deciding whether to believe it.'],
    ],
  },
  {
    id: 'mbbs-statistics', title: 'MBBS: Biostatistics', topic: 'CM6',
    lede: 'The competencies of statistics in the MBBS curriculum, from a question to a result that others can use.',
    steps: [
      ['question', 'From a problem in the ward or the village to a question that can be answered.'],
      ['sampling', 'Whom to ask when you cannot ask everybody.'],
      ['data-management', 'Collecting data so that they can be counted.'],
      ['describe', 'Averages, spread, tables and figures.'],
      ['p-values', 'What a p-value says, and what it does not.'],
      ['tests', 'Which test suits which data.'],
      ['results-text', 'Saying what you found, with its size and its uncertainty.'],
      ['code-export', 'Letting R or Python do the counting.'],
    ],
  },
  {
    id: 'protocol', title: 'From an Idea to a Protocol',
    lede: 'For a thesis, a dissertation or a first project of your own. Each lesson has a tool that fills in your study plan.',
    steps: [
      ['question', 'One question, asked so that data can answer it.'],
      ['literature', 'What is known already, and how to find it.'],
      ['objectives', 'What exactly you will measure.'],
      ['design-chooser', 'The study that fits the question and your time.'],
      ['sampling', 'Who takes part, and how they are chosen.'],
      ['sample-size', 'How many you need, and how to say why.'],
      ['questionnaire', 'Questions that people understand as you meant them.'],
      ['data-management', 'The codebook, before the first form is printed.'],
      ['ethics', 'Consent, the committee, and the trial registry.'],
      ['grant', 'How long it takes, and what it costs.'],
    ],
  },
  {
    id: 'paper', title: 'From Data to a Paper',
    lede: 'The data are in. What now? From the first table to the reply to the reviewers.',
    steps: [
      ['describe', 'Look at the data before you test anything.'],
      ['p-values', 'What the numbers of a test mean.'],
      ['tests', 'The test that suits your data.'],
      ['measures', 'The size of an effect, with its interval.'],
      ['stratified', 'Is it the exposure, or something behind it?'],
      ['regression', 'Several things at once.'],
      ['results-text', 'Sentences that carry the numbers.'],
      ['reporting', 'What readers need to know about your study.'],
      ['writing', 'The paper, in an order that gets it finished.'],
      ['proof', 'The mistakes that others would find.'],
      ['publishing', 'The journal, the reviewers, and your answer.'],
    ],
  },
  {
    id: 'thesis', title: 'Statistics for a Thesis',
    lede: 'For MD, MS, DNB and MPH students: from the sample size in the synopsis to the tables of the results chapter.',
    steps: [
      ['sample-size', 'How many, and the sentence for the synopsis.'],
      ['describe', 'The first table, and the shape of your data.'],
      ['p-values', 'What the examiners will ask you about.'],
      ['tests', 'The test that fits each objective.'],
      ['measures', 'The size of an effect, with its interval.'],
      ['agreement', 'If two people or two instruments measure the same thing.'],
      ['diagnostic', 'If your thesis is about a test.'],
      ['regression', 'When one factor does not explain it.'],
      ['results-text', 'The results chapter, in sentences that carry the numbers.'],
      ['proof', 'The numbers, checked once more before you print.'],
    ],
  },
  {
    id: 'models', title: 'Beyond the t-Test',
    lede: 'For those who know the common tests, and now meet confounders, follow-up and clusters.',
    steps: [
      ['stratified', 'One confounder, seen stratum by stratum.'],
      ['regression', 'Several of them at once.'],
      ['survival', 'People followed for different lengths of time.'],
      ['agreement', 'When the measurement itself is in question.'],
      ['diagnostic', 'ROC curves, and where to draw the line.'],
      ['meta-analysis', 'Many studies, one estimate.'],
      ['stepped-wedge', 'Clusters that change over one after the other.'],
    ],
  },
  {
    id: 'review', title: 'Systematic Review',
    lede: 'Putting together what others have found, so that somebody else would come to the same answer.',
    steps: [
      ['question', 'A question narrow enough to be searched.'],
      ['literature', 'A search that others can repeat.'],
      ['appraisal', 'How far each study can be trusted.'],
      ['meta-analysis', 'One estimate from many, and when to leave it.'],
      ['grade', 'How sure you are of the whole.'],
      ['reporting', 'PRISMA, and the flow diagram.'],
      ['writing', 'The paper.'],
    ],
  },
  {
    id: 'programme', title: 'Studies in Health Programmes',
    lede: 'Operational and implementation research, where the work goes on while you study it.',
    steps: [
      ['design-chooser', 'What can be studied while the programme runs.'],
      ['trials', 'A new way of working, tested fairly.'],
      ['stepped-wedge', 'When everybody gets it in the end, but not at once.'],
      ['qualitative', 'Why people do what the numbers show.'],
      ['sampling', 'Choosing villages, centres and people.'],
      ['economics', 'What it costs, and what it gives.'],
      ['ethics', 'Studies among people whom you also serve.'],
    ],
  },
  {
    id: 'journal-club', title: 'Reading a Paper',
    lede: 'For a journal club, or for the evening before one.',
    steps: [
      ['design-chooser', 'What kind of study is it?'],
      ['measures', 'What is the effect, and how large?'],
      ['p-values', 'Could it be chance?'],
      ['appraisal', 'Could it be bias?'],
      ['diagnostic', 'If the paper is about a test.'],
      ['meta-analysis', 'If the paper is a review.'],
    ],
  },
  {
    id: 'outbreak', title: 'Called to an Outbreak', needs: 'outbreak',
    lede: 'For the medical officer, the epidemiologist of the district and the rapid response team.',
    steps: [
      ['outbreak', 'The steps of an investigation, and the epidemic curve.'],
      ['measures', 'Attack rates, and the ratio between those who ate and those who did not.'],
      ['design-chooser', 'A cohort of guests, or cases and controls?'],
      ['stratified', 'Two foods on one plate: which one was it?'],
      ['diagnostic', 'How good is your case definition?'],
      ['sampling', 'Whom to choose as controls.'],
    ],
  },
].map((p) => ({ ...p, steps: p.steps.map(([id, why]) => ({ id, why })) }));

/** The paths of an app: only steps whose lesson it has, and only paths of which it has most. lessons: ids. */
export const pathsOf = (lessons) => PATHS.filter((p) => !p.needs || lessons.includes(p.needs))
  .map((p) => ({ ...p, steps: p.steps.filter((s) => lessons.includes(s.id)), missing: p.steps.filter((s) => !lessons.includes(s.id)) }))
  .filter((p) => p.steps.length >= 3 && p.steps.length > p.missing.length);

/** Where somebody stands on a path: how many lessons are read, and the first that is not. */
export function progressOf(path, read) {
  const next = path.steps.findIndex((s) => read[s.id] !== true);
  return { done: path.steps.filter((s) => read[s.id] === true).length, n: path.steps.length, next: next < 0 ? null : path.steps[next] };
}

/** The competencies that a lesson serves, such as ['CM7.4', 'CM7.8']. */
export const servedBy = (lesson) => COMPETENCIES.filter((c) => c.lessons.includes(lesson)).map((c) => c.id);
