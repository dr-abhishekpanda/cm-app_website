/* The lessons, by module. */
import describe from './describe.jsx';
import pValues from './p-values.jsx';
import sampleSize from './sample-size.jsx';
import tests from './tests.jsx';

export const LESSONS = Object.fromEntries([describe, pValues, tests, sampleSize].map((l) => [l.lesson.id, l]));
