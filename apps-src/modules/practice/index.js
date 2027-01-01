/* The practice banks, by module. Plain functions without a page, so that the tests can read them all. */
import { AGREEMENT } from './agreement.js';
import { DESCRIBE } from './describe.js';
import { DESIGNS_BANK } from './designs.js';
import { DIAGNOSTIC } from './diagnostic.js';
import { MEASURES } from './measures.js';
import { OUTBREAK } from './outbreak.js';
import { P_VALUES } from './p-values.js';
import { REGRESSION } from './regression.js';
import { SAMPLE_SIZE } from './sample-size.js';
import { STRATIFIED } from './stratified.js';
import { SURVIVAL } from './survival.js';
import { TESTS } from './tests.js';
import { VACCINES } from './vaccines.js';

export const BANKS = Object.fromEntries([
  DESCRIBE, P_VALUES, TESTS, SAMPLE_SIZE, REGRESSION, SURVIVAL, AGREEMENT,
  MEASURES, STRATIFIED, DIAGNOSTIC, VACCINES, OUTBREAK, DESIGNS_BANK,
].map((b) => [b.id, b]));
