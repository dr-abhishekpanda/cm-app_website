/* Links from an entry of a reporting checklist to the tool of this app that produces what it asks for:
 * guideline, entry, [tool, preset, words of the link]. Checked against the tools by the tests. */
export const AIDS = {
  strobe: { 3: ['objectives'], 10: ['sample-size'], '12a': ['tests', { tab: 'choose' }], '14a': ['results-text'], '16a': ['regression', { kind: 'logistic' }] },
  spirit: { 4: ['ethics', { tab: 'registration' }], 10: ['objectives'], '15a': ['trials', { tab: 'intervention' }], 19: ['sample-size'], '21a': ['sampling', { tab: 'randomise' }], 26: ['data-management'], '32a': ['ethics', { tab: 'consent' }] },
  trend: { 4: ['trials', { tab: 'intervention' }], 5: ['objectives'], 7: ['sample-size'], 12: ['trials', { tab: 'flow' }], 14: ['results-text'] },
  care: { 13: ['ethics', { tab: 'consent' }] },
  stard: { 18: ['sample-size', { design: 'diag' }], 23: ['diagnostic', { tab: 'test' }] },
  grras: { 13: ['agreement'] },
  tripod: { '23a': ['diagnostic', { tab: 'roc' }] },
  prisma: { 7: ['literature', { tab: 'search' }], 11: ['appraisal', { tab: 'one' }], '13d': ['meta-analysis'], 15: ['grade', { tab: 'rate' }], '16a': ['reporting', { tab: 'flow' }, 'Draw the flow diagram'], 18: ['appraisal', { tab: 'all' }], '20b': ['meta-analysis'], 22: ['grade', { tab: 'table' }] },
  'prisma-p': { 6: ['question'], 10: ['literature', { tab: 'search' }], 14: ['appraisal', { tab: 'one' }], 17: ['grade', { tab: 'rate' }] },
  'prisma-scr': { 8: ['literature', { tab: 'search' }], 12: ['appraisal', { tab: 'one' }], 14: ['reporting', { tab: 'flow' }, 'Draw the flow diagram'], 16: ['appraisal', { tab: 'all' }] },
  'prisma-dta': { 8: ['literature', { tab: 'search' }], 12: ['appraisal', { tab: 'one', form: 'quadas3' }], 17: ['reporting', { tab: 'flow' }, 'Draw the flow diagram'], 19: ['appraisal', { tab: 'all', form: 'quadas3' }] },
  'prisma-s': { 8: ['literature', { tab: 'search' }], 16: ['literature', { tab: 'refs' }] },
};
