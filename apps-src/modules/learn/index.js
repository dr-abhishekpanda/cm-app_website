/* The lessons, by module. */
import agreement from './agreement.jsx';
import dataManagement from './data-management.jsx';
import describe from './describe.jsx';
import designs from './designs.jsx';
import diagnostic from './diagnostic.jsx';
import economics from './economics.jsx';
import ethics from './ethics.jsx';
import grant from './grant.jsx';
import literature from './literature.jsx';
import measures from './measures.jsx';
import objectives from './objectives.jsx';
import outbreak from './outbreak.jsx';
import pValues from './p-values.jsx';
import qualitative from './qualitative.jsx';
import question from './question.jsx';
import questionnaire from './questionnaire.jsx';
import regression from './regression.jsx';
import sampleSize from './sample-size.jsx';
import sampling from './sampling.jsx';
import stepped from './stepped.jsx';
import stratified from './stratified.jsx';
import survival from './survival.jsx';
import tests from './tests.jsx';
import trials from './trials.jsx';
import vaccines from './vaccines.jsx';

export const LESSONS = Object.fromEntries([
  describe, pValues, tests, sampleSize, regression, survival, agreement,
  measures, stratified, diagnostic, vaccines, outbreak, designs,
  sampling, trials, stepped, qualitative, economics,
  question, literature, objectives, questionnaire, dataManagement, ethics, grant,
].map((l) => [l.lesson.id, l]));
