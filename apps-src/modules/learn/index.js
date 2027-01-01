/* The lessons, by module. */
import agreement from './agreement.jsx';
import appraisal from './appraisal.jsx';
import codeExport from './code-export.jsx';
import dataManagement from './data-management.jsx';
import describe from './describe.jsx';
import designs from './designs.jsx';
import diagnostic from './diagnostic.jsx';
import economics from './economics.jsx';
import ethics from './ethics.jsx';
import grade from './grade.jsx';
import grant from './grant.jsx';
import literature from './literature.jsx';
import measures from './measures.jsx';
import metaAnalysis from './meta-analysis.jsx';
import objectives from './objectives.jsx';
import outbreak from './outbreak.jsx';
import proof from './proof.jsx';
import publishing from './publishing.jsx';
import pValues from './p-values.jsx';
import qualitative from './qualitative.jsx';
import question from './question.jsx';
import questionnaire from './questionnaire.jsx';
import regression from './regression.jsx';
import reporting from './reporting.jsx';
import resultsText from './results-text.jsx';
import sampleSize from './sample-size.jsx';
import sampling from './sampling.jsx';
import stepped from './stepped.jsx';
import stratified from './stratified.jsx';
import survival from './survival.jsx';
import tests from './tests.jsx';
import trials from './trials.jsx';
import vaccines from './vaccines.jsx';
import writing from './writing.jsx';

export const LESSONS = Object.fromEntries([
  describe, pValues, tests, sampleSize, regression, survival, agreement,
  measures, stratified, diagnostic, vaccines, outbreak, designs,
  sampling, trials, stepped, qualitative, economics,
  question, literature, objectives, questionnaire, dataManagement, ethics, grant,
  appraisal, metaAnalysis, grade, resultsText, codeExport,
  reporting, proof, writing, publishing,
].map((l) => [l.lesson.id, l]));
