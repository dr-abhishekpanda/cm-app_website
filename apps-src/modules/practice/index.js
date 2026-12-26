/* The practice banks, by module. Plain functions without a page, so that the tests can read them all. */
import { DESCRIBE } from './describe.js';
import { P_VALUES } from './p-values.js';
import { SAMPLE_SIZE } from './sample-size.js';
import { TESTS } from './tests.js';

export const BANKS = Object.fromEntries([DESCRIBE, P_VALUES, TESTS, SAMPLE_SIZE].map((b) => [b.id, b]));
