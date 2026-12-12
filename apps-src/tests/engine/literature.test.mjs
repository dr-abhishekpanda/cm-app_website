/* Literature search: PubMed syntax for words, phrases, wildcards and proximity (PubMed User Guide;
 * NLM Technical Bulletin, June 2024), MeSH tags, the search line by line and as one line, the
 * Cochrane RCT filters exactly as Cochrane publishes them (2008 revision, PubMed format), British and
 * American spellings, and the PRESS-style checks. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freeTerm, meshTerm, conceptLine, buildSearch, pubmedUrl, spellingVariants, searchChecks, RCT_FILTERS } from '../../engine/literature.js';

const POP = { id: 1, label: 'Adolescent girls', terms: 'adolescen*\n"adolescent girl*"\nschoolgirl*', mesh: 'Adolescent', field: 'tiab', meshMode: 'explode' };
const IFA = { id: 2, label: 'Iron and folic acid', terms: 'iron folic ~3\nIFA', mesh: 'Folic Acid\nIron', field: 'tiab', meshMode: 'explode' };

test('terms: words, phrases, wildcards with four letters first, proximity in title and abstract only', () => {
  assert.deepEqual(freeTerm('anaemia'), { text: 'anaemia[tiab]' });
  assert.deepEqual(freeTerm('iron deficiency'), { text: '"iron deficiency"[tiab]' });
  assert.deepEqual(freeTerm('\u201Cbreast feed*\u201D'), { text: '"breast feed*"[tiab]' });
  assert.deepEqual(freeTerm('colo*r'), { text: 'colo*r[tiab]' });
  assert.ok(freeTerm('ana*').error.includes('four letters'));
  assert.deepEqual(freeTerm('iron folic ~3'), { text: '"iron folic"[tiab:~3]' });
  assert.deepEqual(freeTerm('iron folic ~3', 'ti'), { text: '"iron folic"[ti:~3]' });
  assert.ok(freeTerm('iron folic ~3', 'tw').error);
  assert.ok(freeTerm('anaemia ~2').error);
  assert.ok(freeTerm('HIV OR AIDS').error.includes('own line'));
  assert.deepEqual(freeTerm('"self care"[tw]'), { text: '"self care"[tw]', typed: true });
  assert.equal(freeTerm('   '), null);
  assert.deepEqual(meshTerm('Anemia, Iron-Deficiency'), { text: '"Anemia, Iron-Deficiency"[Mesh]' });
  assert.deepEqual(meshTerm('Hypertension', 'noexp'), { text: '"Hypertension"[Mesh:NoExp]' });
  assert.deepEqual(meshTerm('Anemia/therapy [mh]', 'major'), { text: '"Anemia/therapy"[Majr]' });
  assert.equal(conceptLine(POP).line, '(adolescen*[tiab] OR "adolescent girl*"[tiab] OR schoolgirl*[tiab] OR "Adolescent"[Mesh])');
});

test('the search line by line and as one line, with the Cochrane filter exactly as published', () => {
  const s = buildSearch([POP, IFA], { rct: 'sensitive' });
  assert.deepEqual(s.lines.map((l) => `#${l.n} ${l.text}`), [
    '#1 (adolescen*[tiab] OR "adolescent girl*"[tiab] OR schoolgirl*[tiab] OR "Adolescent"[Mesh])',
    '#2 ("iron folic"[tiab:~3] OR IFA[tiab] OR "Folic Acid"[Mesh] OR "Iron"[Mesh])',
    '#3 #1 AND #2',
    '#4 randomized controlled trial [pt]',
    '#5 controlled clinical trial [pt]',
    '#6 randomized [tiab]',
    '#7 placebo [tiab]',
    '#8 drug therapy [sh]',
    '#9 randomly [tiab]',
    '#10 trial [tiab]',
    '#11 groups [tiab]',
    '#12 #4 OR #5 OR #6 OR #7 OR #8 OR #9 OR #10 OR #11',
    '#13 animals [mh] NOT humans [mh]',
    '#14 #12 NOT #13',
    '#15 #3 AND #14',
  ]);
  assert.equal(s.query, '((adolescen*[tiab] OR "adolescent girl*"[tiab] OR schoolgirl*[tiab] OR "Adolescent"[Mesh]) AND ("iron folic"[tiab:~3] OR IFA[tiab] OR "Folic Acid"[Mesh] OR "Iron"[Mesh])) AND ((randomized controlled trial [pt] OR controlled clinical trial [pt] OR randomized [tiab] OR placebo [tiab] OR drug therapy [sh] OR randomly [tiab] OR trial [tiab] OR groups [tiab]) NOT (animals [mh] NOT humans [mh]))');
  assert.deepEqual(RCT_FILTERS.precise.lines, ['randomized controlled trial [pt]', 'controlled clinical trial [pt]', 'randomized [tiab]', 'placebo [tiab]', 'clinical trials as topic [mesh: noexp]', 'randomly [tiab]', 'trial [ti]']);
  // Other limits follow, each as its own line.
  const t = buildSearch([POP, IFA], { animals: true, from: '2015', to: '2026', english: true, not: 'rats[tiab]' });
  assert.deepEqual(t.lines.slice(2).map((l) => l.text), ['#1 AND #2', 'animals [mh] NOT humans [mh]', '#3 NOT #4', '#5 AND 2015:2026[dp]', '#6 AND english[la]', '#7 NOT (rats[tiab])']);
  assert.ok(t.query.endsWith(' NOT (animals [mh] NOT humans [mh])) AND 2015:2026[dp]) AND english[la]) NOT (rats[tiab])'));
  assert.equal(buildSearch([POP], { from: '2015' }).lines[1].text, '#1 AND 2015:3000[dp]');
  assert.ok(buildSearch([POP], { from: '2026', to: '2015' }).errors.length === 1);
  // A year that is not four digits is left out, with a message rather than silently.
  const bad = buildSearch([POP], { from: '20x5', to: '2026' });
  assert.equal(bad.lines[1].text, '#1 AND 1800:2026[dp]');
  assert.deepEqual(bad.errors, ['Write the first year as four digits, such as 2015: "20x5" was left out of the search.']);
  assert.equal(buildSearch([POP], { to: '26' }).errors.length, 1);
  assert.equal(buildSearch([POP], { from: ' ', to: '' }).errors.length, 0);
  // A concept switched off, or left empty, is skipped; nothing at all gives an empty search.
  assert.equal(buildSearch([POP, { ...IFA, on: false }]).query, POP && conceptLine(POP).line);
  assert.deepEqual(buildSearch([{ label: 'Empty', terms: '', mesh: '' }]).empty, true);
  // encodeURIComponent leaves brackets ( ) and * as they are; PubMed reads them.
  assert.ok(pubmedUrl(s.query).startsWith('https://pubmed.ncbi.nlm.nih.gov/?term=((adolescen*%5Btiab%5D%20OR%20%22adolescent%20girl*%22%5Btiab%5D'));
});

test('British and American spellings, both ways, for words, phrases and truncated stems', () => {
  const cases = [
    ['anaemia', ['anemia']], ['anemia', ['anaemia']], ['anaem*', ['anem*']], ['anem*', ['anaem*']], ['haemoglobin', ['hemoglobin']],
    ['hypoglycaemia', ['hypoglycemia']], ['paediatric', ['pediatric']], ['oesophageal', ['esophageal']], ['diarrhoea', ['diarrhea']],
    ['caesarean section', ['cesarean section']], ['ischaemic heart disease', ['ischemic heart disease']], ['immunisation', ['immunization']],
    ['immunis*', ['immuniz*']], ['randomised controlled trial', ['randomized controlled trial']], ['tumour', ['tumor']], ['centre', ['center']],
    ['programme', ['program']], ['leucocyte', ['leukocyte']], ['grey literature', ['gray literature']],
    ['epidemic', []], ['exercise', []], ['leucovorin', []], ['digitalis', []], ['iron folic ~3', []], ['"breast feed*"[tiab]', []],
  ];
  for (const [term, want] of cases) assert.deepEqual(spellingVariants(term), want, term);
});

test('checks: MeSH and free text in each concept, missing spellings, too few or too many concepts, risky limits', () => {
  const anaemia = { id: 3, label: 'Anaemia', terms: 'anaemia\nhaemoglobin', mesh: '', field: 'tiab' };
  const c = searchChecks([anaemia, { id: 4, label: 'Iron', terms: '', mesh: 'Iron' }], { english: true, not: 'rats' });
  const text = c.map((x) => x.text).join(' | ');
  assert.ok(text.includes('Anaemia: free text only'));
  assert.ok(text.includes('Iron: MeSH only'));
  assert.ok(text.includes('"anemia", "hemoglobin"'));
  assert.deepEqual(c.find((x) => x.missing).missing, ['anemia', 'hemoglobin']);
  assert.ok(text.includes('Limiting to English') && text.includes('NOT also removes'));
  assert.ok(searchChecks([POP]).some((x) => x.text.startsWith('One concept')));
  const many = [1, 2, 3, 4, 5].map((i) => ({ id: i, label: `C${i}`, terms: `word${i}x`, mesh: `Heading ${i}` }));
  assert.ok(searchChecks(many).some((x) => x.text.startsWith('5 concepts')));
  assert.equal(searchChecks([POP, IFA]).length, 0);
});
