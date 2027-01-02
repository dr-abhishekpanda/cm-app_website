/* The practice banks, by module. Plain functions without a page, so that the tests can read them all. */
import { AGREEMENT } from './agreement.js';
import { DATA_MANAGEMENT } from './data-management.js';
import { DATA_SOURCES } from './data-sources.js';
import { DESCRIBE } from './describe.js';
import { DESIGNS_BANK } from './design-chooser.js';
import { DIAGNOSTIC } from './diagnostic.js';
import { ECONOMICS } from './economics.js';
import { EPIDEMIOLOGY } from './epidemiology.js';
import { ETHICS } from './ethics.js';
import { GRANT } from './grant.js';
import { APPRAISAL_BANK } from './appraisal.js';
import { META_BANK } from './meta-analysis.js';
import { GRADE_BANK } from './grade.js';
import { REPORTING_BANK } from './reporting.js';
import { RESULTS_BANK } from './results-text.js';
import { CODE_BANK } from './code-export.js';
import { LITERATURE } from './literature.js';
import { MEASURES } from './measures.js';
import { OBJECTIVES } from './objectives.js';
import { OUTBREAK } from './outbreak.js';
import { P_VALUES } from './p-values.js';
import { PROOF_BANK } from './proof.js';
import { PUBLISHING_BANK } from './publishing.js';
import { QUALITATIVE } from './qualitative.js';
import { QUESTION } from './question.js';
import { QUESTIONNAIRE } from './questionnaire.js';
import { REGRESSION } from './regression.js';
import { SAMPLE_SIZE } from './sample-size.js';
import { SAMPLING_BANK } from './sampling.js';
import { STEPPED_BANK } from './stepped-wedge.js';
import { STRATIFIED } from './stratified.js';
import { SURVIVAL } from './survival.js';
import { TESTS } from './tests.js';
import { TRANSMISSION } from './transmission.js';
import { TRIALS_BANK } from './trials.js';
import { VACCINES } from './vaccines.js';
import { WRITING_BANK } from './writing.js';

export const BANKS = Object.fromEntries([
  DESCRIBE, P_VALUES, TESTS, SAMPLE_SIZE, REGRESSION, SURVIVAL, AGREEMENT,
  MEASURES, STRATIFIED, DIAGNOSTIC, VACCINES, OUTBREAK, DESIGNS_BANK,
  SAMPLING_BANK, TRIALS_BANK, STEPPED_BANK, QUALITATIVE, ECONOMICS,
  QUESTION, LITERATURE, OBJECTIVES, QUESTIONNAIRE, DATA_MANAGEMENT, ETHICS, GRANT,
  APPRAISAL_BANK, META_BANK, GRADE_BANK, RESULTS_BANK, CODE_BANK,
  REPORTING_BANK, PROOF_BANK, WRITING_BANK, PUBLISHING_BANK,
  EPIDEMIOLOGY, TRANSMISSION, DATA_SOURCES,
].map((b) => [b.id, b]));
