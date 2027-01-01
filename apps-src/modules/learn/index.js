/* The lessons, by module. */
import agreement from './agreement.jsx';
import describe from './describe.jsx';
import designs from './designs.jsx';
import diagnostic from './diagnostic.jsx';
import measures from './measures.jsx';
import outbreak from './outbreak.jsx';
import pValues from './p-values.jsx';
import regression from './regression.jsx';
import sampleSize from './sample-size.jsx';
import stratified from './stratified.jsx';
import survival from './survival.jsx';
import tests from './tests.jsx';
import vaccines from './vaccines.jsx';

export const LESSONS = Object.fromEntries([
  describe, pValues, tests, sampleSize, regression, survival, agreement,
  measures, stratified, diagnostic, vaccines, outbreak, designs,
].map((l) => [l.lesson.id, l]));
