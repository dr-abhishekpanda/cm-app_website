/* The skeleton of a manuscript. Its headings are compared with the 12 reporting guidelines as they are
 * stored in the app (which other tests compare with the published checklists): every entry has one place.
 * The sentences are checked for every design of the design chooser, and the outlines and prompts for
 * every kind of paper, full and empty. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAPERS, OUTLINES, STATEMENTS, buildManuscript, designSentence, entriesFor, guideName, manuscriptBlocks, manuscriptChecks, methodsNamed, objectivesSentence, outlineIds, paperById, paperFor, placesFor, usualPlace, variablesText } from '../../engine/manuscript.js';
import { guidelineById } from '../../engine/reporting.js';
import { FRAMES, objectivesFor } from '../../engine/question.js';
import { blocksText } from '../../engine/docx.js';
import { DESIGNS, designById } from '../../modules/designs.js';
import { statementRows, manuscriptOf, statementsOf, titleOf, objectivesOf, peopleOf } from '../../modules/paper.js';

const EX = (f) => Object.fromEntries(FRAMES[f].parts.map(([k, , , e]) => [k, e]));
const FRAME = (d) => (d.id === 'qualitative' ? 'spider' : d.id.startsWith('diagnostic') ? 'dta' : ['trials', 'evaluations'].includes(d.family) ? 'pico' : ['survey', 'case-series'].includes(d.id) ? 'cocopop' : 'peco');
const variants = (guide) => { const g = guidelineById(guide); return g?.variants ? g.variants.map((v) => v.id) : [undefined]; };
const text = (m) => blocksText(manuscriptBlocks(m));

test('every entry of every guideline has one place under the headings', () => {
  assert.equal(PAPERS.length, 12);
  for (const { guide } of PAPERS) {
    const all = new Set(); // the entries of every version of the checklist, with its add-on
    for (const variant of variants(guide)) for (const x of entriesFor(guide, { variant, addOn: true })) all.add(x.id);
    const placed = outlineIds(guide);
    assert.equal(new Set(placed).size, placed.length, `${guide}: an entry is placed twice`);
    assert.deepEqual([...all].filter((id) => !placed.includes(id)), [], `${guide}: entries without a place`);
    assert.deepEqual(placed.filter((id) => !all.has(id)), [], `${guide}: places without an entry`);
    for (const s of [...OUTLINES[guide].methods, ...OUTLINES[guide].results]) for (const id of s[3] || []) assert.ok(s[2].includes(id), `${guide} ${s[0]}: ${id} is said to be answered, but stands elsewhere`);
    for (const id of Object.keys(OUTLINES[guide].statements)) assert.ok(STATEMENTS.some(([x]) => x === id), id);
  }
  assert.equal(guideName('strobe', { variant: 'cross-sectional' }), 'STROBE for a cross-sectional study');
  assert.equal(guideName('consort'), 'CONSORT 2025');
});

test('each design leads to the paper whose guideline its card names', () => {
  for (const d of DESIGNS) {
    const list = (d.report?.fill || []).filter((h) => h.tool === 'reporting' && h.preset.list && h.preset.list !== 'spirit').map((h) => h.preset.list), guide = paperById(paperFor(d)).guide;
    if (list.length) assert.ok( // SPIRIT is for the protocol, not for the paper
      list.includes(guide), `${d.id}: the card names ${list}, the paper follows ${guide}`);
  }
  assert.equal(paperFor(designById.rct), 'trial');
  assert.equal(paperFor(designById.qualitative), 'qualitative');
  assert.equal(paperFor(null), 'observational');
});

test('the first sentence of the methods names the design, the people, the place and the time', () => {
  const say = (id, more = {}) => { const d = designById[id], f = more.frame || FRAME(d); return designSentence({ paper: paperFor(d), design: d, frame: f, values: EX(f), place: 'Sundaragada district, Odisha', from: 'June 2026', to: 'August 2026', ...more }); };
  assert.equal(say('survey'), 'We conducted a cross-sectional survey among children aged 1 to 14 years in Sundaragada district, Odisha, from June 2026 to August 2026.');
  // The place is not named again when the people already carry it.
  assert.equal(say('case-control'), 'We conducted a case-control study among adults aged 30 years and over in the mining blocks of Sundaragada district, Odisha, from June 2026 to August 2026, comparing people with chronic obstructive pulmonary disease confirmed by spirometry (cases) with people without it (controls).');
  assert.ok(say('rct').includes(', comparing weekly iron and folic acid supplementation with nutrition education against weekly iron and folic acid supplementation alone.')); // "with ... with" is not readable
  assert.ok(say('its').startsWith('We conducted an interrupted time series study among') && !say('its').includes('comparing'));
  assert.ok(say('qualitative').startsWith('We conducted a qualitative study with mothers of children with sickle cell disease in'));
  assert.ok(say('diagnostic').endsWith(', judging palmar pallor examined by the anganwadi worker against venous haemoglobin by an automated analyser.'));
  assert.equal(say('srma'), 'We conducted a systematic review and meta-analysis.');
  assert.equal(say('narrative'), 'We conducted a narrative review.');
  assert.equal(say('srma', { paper: 'scoping' }), 'We conducted a scoping review.');
  assert.equal(say('case-report'), '');
  // What is not known is a place to fill in.
  assert.equal(designSentence({ paper: 'observational' }), 'We conducted a [INSERT: study design] among [INSERT: participants] in [INSERT: place], from [INSERT: month and year] to [INSERT: month and year].');
  for (const d of DESIGNS) { const s = say(d.id); assert.ok(!/undefined|NaN|\s{2}|\ba [aeiou]\w+(?<!\buni\w*) (study|trial|review)\b|, ,|\.\./.test(s), s); }
});

test('objectives and variables become sentences', () => {
  assert.equal(objectivesSentence(['To estimate the prevalence of anaemia.']), 'We aimed to estimate the prevalence of anaemia.');
  assert.equal(objectivesSentence(['To estimate the prevalence of anaemia.', 'To find its causes.']), 'We aimed to estimate the prevalence of anaemia. The secondary objective was to find its causes.');
  assert.equal(objectivesSentence(['To estimate A.', 'To find B', 'To describe C.', 'To test D']), 'We aimed to estimate A. Secondary objectives were to find B; to describe C; and to test D.');
  assert.equal(objectivesSentence(['Prevalence of anaemia', 'Its causes']), 'The objective was: prevalence of anaemia. The secondary objective was: its causes.');
  assert.equal(objectivesSentence([]), '');
  assert.equal(variablesText([{ name: 'Anaemia', role: 'Outcome', definition: 'Anaemia: Hb below 12 g/dL', measure: 'HemoCue Hb 301', when: 'At the visit' }, { name: 'Age', role: 'Confounder', unit: 'years' }, { name: 'ST community', role: 'Descriptive' }, { name: '', role: 'Outcome' }]),
    'The outcome was anaemia (Hb below 12 g/dL; measured by HemoCue Hb 301; at the visit). We recorded one possible confounder: age (years). We also recorded ST community.');
  assert.equal(variablesText([]), '');
  assert.equal(variablesText([{ name: 'BMI (kg/m2)', role: 'Exposure', definition: 'BMI (kg/m2): weight over height squared' }]), 'The exposure was BMI (kg/m2) (weight over height squared).'); // brackets in a name do not break the search
});

test('the tests that the results name are listed for the analysis section', () => {
  assert.deepEqual(methodsNamed(["the difference was -1.9 (95% CI -2.4 to -1.4; Welch's t = -6.9, df = 21.1, p < 0.001)", 'The prevalence was 12.2% (47 of 385; 95% CI 9.3% to 15.9%, Wilson).', '\u03c7\u00b2 = 5.94, df = 1, p = 0.015']), ['Wilson intervals for proportions', "Welch's t-test", 'the chi-square test']);
  assert.deepEqual(methodsNamed(['Survival differed (log-rank \u03c7\u00b2 = 4.2, df = 1, p = 0.04).']), ['the log-rank test']); // its chi-square is not a second test
  assert.deepEqual(methodsNamed(['The groups were alike.']), []);
});

test('saved results are offered a place that the outline has', () => {
  for (const { guide } of PAPERS) {
    const ids = placesFor(guide).map((p) => p.id);
    assert.equal(new Set(ids).size, ids.length, guide);
    for (const tool of ['sampling', 'sample-size', 'stepped-wedge', 'questionnaire', 'data-management', 'literature', 'qualitative', 'trials', 'appraisal', 'grade', 'reporting', 'results-text', 'measures', 'tests', 'meta-analysis', '', 'unknown']) for (const part of [undefined, 'methods', 'results']) {
      const at = usualPlace({ tool, part, text: 'A sentence.' }, guide);
      assert.ok(ids.includes(at), `${guide} ${tool} ${part}: ${at}`);
    }
  }
  assert.equal(usualPlace({ tool: 'sample-size', part: 'methods', text: 'A sample of 385 is needed.' }, 'strobe'), 'size');
  assert.equal(usualPlace({ tool: 'sampling', text: 'We drew 30 villages with probability proportional to size.' }, 'strobe'), 'people');
  assert.equal(usualPlace({ tool: 'sampling', text: 'Participants were allocated in blocks of 4 and 6.' }, 'consort'), 'allocation');
  assert.equal(usualPlace({ tool: 'measures', part: 'results', text: 'The prevalence was 12%.' }, 'strobe'), 'main');
  assert.equal(usualPlace({ tool: 'objectives', text: 'To estimate' }, 'strobe'), 'leave'); // the manuscript has its own sentence for it
  assert.deepEqual(placesFor('strobe', ['a', 'b']).filter((p) => p.id.startsWith('main')).map((p) => p.name), ['Main Results, objective 1', 'Main Results, objective 2']);
});

const SURVEY = () => {
  const values = EX('cocopop'), o = objectivesFor('cocopop', values, { design: 'survey' });
  return {
    paper: 'observational', variant: 'cross-sectional', design: designById.survey, frame: 'cocopop', values, place: 'Sundaragada district, Odisha', from: 'June 2026', to: 'August 2026', title: 'Sickle cell trait in children', keywords: 'child; India',
    objectives: [o.primary, 'To identify factors associated with the trait.'], variables: [{ name: 'Sickle cell trait', role: 'Outcome', definition: 'HbS band on HPLC', measure: 'HPLC' }],
    ethics: 'The Institutional Ethics Committee of Example Medical College approved the study (IEC/1, dated 1 May 2026).', software: '#RESEARCH-APP, version 0.1.0', cite: ['STROBE paper.'],
    results: [
      { id: 'a', at: 'size', kind: 'text', text: 'A sample of 385 gives a margin of 5 percentage points [INSERT: source]' },
      { id: 'b', at: 'main-1', kind: 'table', title: 'Table 4. Factors associated with the trait', columns: ['Factor', 'OR'], rows: [['Village', '2.1']], note: 'OR: odds ratio.' },
      { id: 'c', at: 'who', kind: 'table', title: 'Characteristics of the participants', columns: ['A'], rows: [['1']] },
      { id: 'd', at: 'main', kind: 'text', text: 'The prevalence was 12.2% (47 of 385; 95% CI 9.3% to 15.9%, Wilson). It was higher in girls.' },
      { id: 'e', at: 'leave', kind: 'text', text: 'Left out.' }, { id: 'f', at: 'nowhere', kind: 'text', text: 'Lost.' },
    ],
  };
};

test('a survey: the results follow the objectives, tables are numbered as they appear, and the abstract carries the main result', () => {
  const m = buildManuscript(SURVEY()), t = text(m), at = (s) => t.indexOf(s);
  assert.deepEqual(m.sections.map((s) => s.name), ['Abstract', 'Introduction', 'Methods', 'Results', 'Discussion', 'Statements']);
  assert.ok(at('Table 1 shows the characteristics of the participants.') > 0 && at('Table 1 shows') < at('The prevalence was 12.2% (47 of 385; 95% CI 9.3% to 15.9%, Wilson). It was higher') && at('It was higher') < at('Table 2 shows the factors associated with the trait.'));
  assert.ok(at('Table 1. Characteristics of the participants') > at('References') && at('Table 2. Factors associated with the trait') > at('Table 1. Characteristics'));
  assert.ok(t.includes('Results: [INSERT: how many took part, and who they were.] The prevalence was 12.2% (47 of 385; 95% CI 9.3% to 15.9%, Wilson).\n')); // only the first sentence
  assert.ok(t.includes('We used Wilson intervals for proportions, and give estimates with 95% confidence intervals.') && t.includes('Analyses were done in #RESEARCH-APP, version 0.1.0.'));
  assert.ok(!t.includes('Left out.') && !t.includes('Lost.'));
  assert.deepEqual(m.unplaced.map((r) => r.id), ['f']);
  assert.deepEqual(m.unanswered, []);
  assert.equal(m.open, m.sections.flatMap((s) => s.subs.flatMap((x) => [...x.texts, ...x.prompts])).join(' ').split('[INSERT:').length - 1);
  // What is answered is not asked again; what is not, is, with the number of its item.
  assert.ok(!/STROBE item (5|7|10|15|22a)\)/.test(t) && /STROBE item 9\)/.test(t) && /STROBE item 13a\)/.test(t));
  assert.ok(!text(buildManuscript({ ...SURVEY(), marks: false })).includes('STROBE item'));
  assert.ok(!text(buildManuscript({ ...SURVEY(), blind: true })).includes('Statements'));
  assert.deepEqual(manuscriptChecks(m, SURVEY()).map((x) => x.ok), [true]);
});

test('an objective without a result is asked for, and named in the checks', () => {
  const ctx = SURVEY();
  ctx.results = ctx.results.filter((r) => r.id !== 'b');
  const m = buildManuscript(ctx), t = text(m);
  assert.deepEqual(m.unanswered, [1]);
  assert.ok(t.includes('[INSERT: the result that answers this objective: to identify factors associated with the trait]'));
  assert.ok(manuscriptChecks(m, ctx).some((x) => !x.ok && x.text.startsWith('Objective 2 has no result yet')));
  assert.ok(manuscriptChecks(buildManuscript({ ...ctx, objectives: [] }), ctx).some((x) => x.text.startsWith('No objectives yet')));
  assert.ok(manuscriptChecks(m, { ...ctx, title: '' }).some((x) => x.text === 'Give the paper a title.'));
  assert.ok(manuscriptChecks(m, { ...ctx, limits: { abstract: 10 } }).some((x) => /^The abstract has \d+ words already; the journal allows 10\.$/.test(x.text)));
  assert.ok(manuscriptChecks(m, { ...ctx, unguided: true }).some((x) => x.text.startsWith('No reporting guideline covers this design: cross-sectional survey.')));
});

test('every kind of paper can be built, full or empty, without holes in the text', () => {
  const bad = /undefined|NaN|\[object|\bnull\b(?! (?:and|or|findings|results))|\s{2,}(?=\S)|\.\.(?!\.)|\. \.|,,|\(\)|\[INSERT: ?\]|\]\]/;
  for (const p of PAPERS) for (const variant of variants(p.guide)) for (const addOn of [false, true]) {
    const m = buildManuscript({ paper: p.id, variant, addOn }), t = text(m);
    assert.ok(!bad.test(t.replace(/\n+/g, '\n')), `${p.id}: ${t.replace(/\n+/g, '\n').match(bad)?.[0]} ... ${t.slice(Math.max(0, t.search(bad) - 60), t.search(bad) + 60)}`);
    assert.equal(m.sections[0].name, 'Abstract');
    // An entry of the methods or the results is in a prompt unless some text answers it: with no texts, all are.
    const shown = entriesFor(p.guide, { variant, addOn }), o = OUTLINES[p.guide], own = new Set([...o.methods, ...o.results].filter((s) => m.sections.flatMap((x) => x.subs).find((x) => x.id === s[0])?.texts.length).flatMap((s) => s[3] || []));
    for (const x of shown.filter((e) => [...o.methods, ...o.results].some((s) => s[2].includes(e.id)) && !own.has(e.id))) assert.ok(t.includes(`item ${x.no.replace(/^RECORD /, '')})`), `${p.id}: item ${x.no} is not asked for`);
  }
  for (const d of DESIGNS) {
    const f = FRAME(d), values = EX(f), o = objectivesFor(f, values, { design: d.id }), m = buildManuscript({ paper: paperFor(d), design: d, frame: f, values, objectives: [o.primary, ...o.secondary], title: 'T' }), t = text(m).replace(/\n+/g, '\n');
    assert.ok(!bad.test(t), `${d.id}: ${t.match(bad)?.[0]}`);
    // The limits asked about are those of the design.
    if (d.id !== 'case-report') for (const w of d.watch) assert.ok(t.includes('whether this touches your study, which way it pushes the result, and what you did about it]'), `${d.id}: ${w}`);
  }
  for (const junk of [{}, { paper: 'x', results: null, objectives: [null, 7, ''], variables: [null, 3, {}], values: 5, design: { id: 'constructor', name: 'X' } }]) assert.ok(text(buildManuscript(junk)).length > 500);
});

test('the study plan gives the paper its context; damaged values are read as empty', () => {
  const plan = {
    frame: 'cocopop', values: { cocopop: EX('cocopop') }, place: 'Sundaragada district, Odisha', design: { id: 'survey' },
    ethics: { review: { source: 'records' }, consent: { ecName: 'IEC of Example Medical College', pi: 'Dr A. Naik' } },
    writing: { people: [{ name: 'Dr A. Naik', roles: ['draft'], meets: ['work'] }], statements: { funding: { kind: 'none' }, ethics: { number: 'IEC/1', date: '1 May 2026' } }, place: { x1: 'other' } },
  }, items = [{ id: 'x1', source: 'Frequency, Association and Impact', kind: 'text', text: 'The prevalence was 12%.' }, { id: 'x2', source: 'Sample Size and Power', kind: 'text', text: 'We needed 385.', part: 'methods' }];
  const { ctx, m } = manuscriptOf(plan, { items, modules: [{ id: 'measures', title: 'Frequency, Association and Impact' }, { id: 'sample-size', title: 'Sample Size and Power' }], config: { name: '#RESEARCH-APP', version: '0.1.0' } });
  assert.deepEqual(ctx.results.map((r) => [r.tool, r.usual, r.at]), [['measures', 'main', 'other'], ['sample-size', 'size', 'size']]); // the reader's choice wins over the suggestion
  assert.equal(ctx.variant, 'cross-sectional');
  assert.ok(ctx.drafted && ctx.objectives.length === 1 && ctx.objectives[0].startsWith('To estimate the prevalence of'));
  // For reviewers who must not see where the work was done, the committee and its number are taken out; the date stays.
  assert.ok(ctx.blind && ctx.ethics.startsWith('The [name of the committee removed for review] approved the study after expedited review ([number removed for review], dated 1 May 2026).'), ctx.ethics);
  assert.ok(!/Example Medical College|IEC\/1|Naik/.test(text(m)));
  const named = text(manuscriptOf({ ...plan, writing: { ...plan.writing, blind: false } }, { items }).m);
  assert.ok(named.includes('The IEC of Example Medical College approved the study after expedited review (IEC/1, dated 1 May 2026).') && named.includes('Statements'));
  assert.ok(titleOf(plan).endsWith(': a cross-sectional survey'));
  assert.ok(text(m).includes('We needed 385.'));
  assert.deepEqual(statementRows(statementsOf(plan)).map((r) => r[0]), ['Contributions of the Authors', 'Ethics', 'Funding', 'Conflicts of Interest', 'Data Sharing', 'Earlier Versions', 'Acknowledgements']);
  // A trial and a review ask for their registration; a review has no ethics statement.
  assert.ok(statementRows(statementsOf({ design: { id: 'rct' } })).some((r) => r[0] === 'Registration'));
  const review = statementRows(statementsOf({ design: { id: 'srma' } })).map((r) => r[0]);
  assert.ok(review.includes('Registration') && !review.includes('Ethics'));
  for (const junk of [{}, { frame: 'constructor', values: 3 }, { writing: 7 }, { writing: { people: [null, 3, { name: {}, roles: 'x', meets: 5 }], statements: [1], place: 'x', paper: 'constructor', variant: 9, record: 'maybe', title: null, keywords: {} }, objectives: 5, variables: 'x', design: { id: 'constructor' }, ethics: { review: 5, consent: [] }, place: {}, proof: 1 }]) {
    const r = manuscriptOf(junk, { items: [null, 7, { id: 1, kind: 'table', rows: 'x', columns: [{}], title: 3 }] });
    assert.ok(!/undefined|\[object/.test(text(r.m)));
    assert.ok(statementRows(statementsOf(junk)).length >= 6 && Array.isArray(peopleOf(junk)) && Array.isArray(objectivesOf(junk).objectives));
  }
});
