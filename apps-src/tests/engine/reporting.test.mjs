/* Reporting checklists: the entries against the tables of the published guidelines (numbers and names read
 * from the original papers and forms, tests/ref/guidelines.json), the check of a draft, and the PRISMA 2020
 * flow diagram. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GUIDELINES, GROUPS, ELSEWHERE, MORE } from '../../engine/guidelines.js';
import { guidelineById, variantOf, entriesOf, checklistName, progressOf, guidelineBlocks } from '../../engine/reporting.js';
import { sentences, readDraft, placeOf, checkDraft, canCheck, SIGNALS, DRAFT_EXAMPLE } from '../../engine/draftcheck.js';
import { readFlow, flowText, prismaSvg, flowBlocks, FLOW_EXAMPLE } from '../../engine/prismaflow.js';
import { count } from '../../engine/format.js';
import { CONSORT2025 } from '../../engine/trials.js';
import { COREQ, SRQR, GRAMMS } from '../../engine/qualitative.js';
import { REFS } from '../../modules/refs.js';
import { PRESETS, pick } from '../../modules/presets.js';
import { DESIGNS } from '../../modules/designs.js';
import { AIDS } from '../../modules/aids.js';

const registry = readFileSync(new URL('../../modules/registry.js', import.meta.url), 'utf8');
const READY = new Set([...registry.matchAll(/id: '([\w-]+)', stage: '\w+', status: 'ready'/g)].map((m) => m[1]));
const REF = JSON.parse(readFileSync(new URL('../ref/guidelines.json', import.meta.url), 'utf8'));
const rowsOf = (g) => g.sections.flatMap(([, rows]) => rows);
const itemOf = (no) => no.replace(/[a-g]$/, '');
/** Names compared without regard to spelling (organise, organize), marks and joining words. */
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\b(and|or)\b/g, ' ').replace(/z/g, 's').replace(/\s+/g, ' ').trim();
const by = (id) => guidelineById(id);
const strobe = by('strobe'), prisma = by('prisma');

test('every checklist has the entries of its source, in the same order', () => {
  for (const g of GUIDELINES) {
    const mine = rowsOf(g).map((r) => r[0]), src = REF[g.id].entries.map((e) => e[0]);
    assert.deepEqual(mine, src, g.id);
    assert.equal(new Set(mine.map(itemOf)).size, g.size, `${g.id}: number of items`);
  }
  assert.deepEqual(strobe.addOn.rows.map((r) => r[0]), REF.record.entries.map((e) => e[0]), 'RECORD');
  assert.equal(strobe.addOn.rows.length, strobe.addOn.entries);
  assert.deepEqual(REF.stardEE.entries.map((e) => e[0]), REF.stard.entries.map((e) => e[0]), 'STARD: the paper and its explanation agree');
});

test('and the names of its source, where the source gives names', () => {
  for (const g of GUIDELINES) {
    const src = REF[g.id].entries;
    rowsOf(g).forEach(([no, name], i) => { if (src[i][1]) assert.ok(norm(name).endsWith(norm(src[i][1])) || norm(src[i][1]).endsWith(norm(name)), `${g.id} ${no}: "${name}" for "${src[i][1]}"`); });
  }
});

test('TRIPOD+AI: which entries are for development, evaluation or both', () => {
  for (const [no, , , extra] of rowsOf(by('tripod'))) assert.equal(!extra?.use ? 'D;E' : extra.use.includes('develop') ? 'D' : 'E', REF.tripod.use[no], no);
  const n = (v) => entriesOf(by('tripod'), { variant: v }).length, marked = (x) => Object.values(REF.tripod.use).filter((m) => m.split(';').includes(x)).length;
  assert.deepEqual([n('develop'), n('evaluate'), n('both')], [marked('D'), marked('E'), 52]);
});

test('every entry says what to report, in words of its own, and points to a known reference', () => {
  const groups = GROUPS.map((x) => x.id), seen = new Set();
  for (const g of GUIDELINES) {
    assert.ok(groups.includes(g.group), g.id);
    for (const id of [...g.refs, ...(g.addOn?.refs || [])]) assert.ok(REFS[id], `${g.id}: ${id}`);
    assert.ok(!seen.has(g.id)); seen.add(g.id);
    for (const v of g.variants || [{}]) for (const x of entriesOf(g, { variant: v.id, addOn: true })) {
      assert.ok(x.what.length > 8 && /^["A-Z]/.test(x.what) && !/[.;,:]$/.test(x.what), `${g.id} ${x.no}: ${x.what}`);
      assert.ok(x.what.length < 330, `${g.id} ${x.no} is long`);
    }
  }
  for (const x of MORE) assert.ok(REFS[x.ref], x.ref);
});

test('STROBE has the words of each design, and RECORD follows the items it extends', () => {
  const n = (variant, addOn) => entriesOf(strobe, { variant, addOn }).length;
  assert.deepEqual([n('cross-sectional'), n('case-control'), n('cohort'), n('cohort', true)], [32, 33, 34, 47]);
  const ids = (variant) => entriesOf(strobe, { variant }).map((x) => x.no);
  assert.ok(!ids('cross-sectional').includes('6b') && !ids('case-control').includes('14c') && ids('cohort').includes('14c'));
  assert.match(entriesOf(strobe, { variant: 'case-control' }).find((x) => x.no === '15').what, /category of exposure/);
  const all = entriesOf(strobe, { variant: 'cross-sectional', addOn: true });
  assert.deepEqual(all.slice(0, 6).map((x) => x.no), ['1a', '1b', 'RECORD 1.1', 'RECORD 1.2', 'RECORD 1.3', '2']);
  assert.deepEqual(all.filter((x) => /^(6|12|13|22)|RECORD (6|12|13|22)/.test(x.no)).map((x) => x.no), ['6a', 'RECORD 6.1', 'RECORD 6.2', 'RECORD 6.3', '12a', '12b', '12c', '12d', '12e', 'RECORD 12.1', 'RECORD 12.2', 'RECORD 12.3', '13a', '13b', '13c', 'RECORD 13.1', '22', 'RECORD 22.1']);
  assert.equal(new Set(all.map((x) => x.id)).size, all.length);
  assert.equal(variantOf(strobe, 'nonsense').id, 'cross-sectional'); assert.equal(variantOf(prisma, 'cohort'), null);
});

test('the names of checklists, how far they are filled, and the Word file', () => {
  assert.equal(checklistName(strobe, { variant: 'cohort', addOn: true }), 'STROBE for a cohort study, with RECORD');
  assert.equal(checklistName(prisma, { addOn: true }), 'PRISMA 2020');
  assert.equal(checklistName(by('tripod'), { variant: 'both' }), 'TRIPOD+AI for developing and evaluating a model');
  const list = entriesOf(by('grras')), p = progressOf(list, { 1: 'Title', 2: '  ', 3: 'p. 2' });
  assert.deepEqual([p.done, p.total, p.blank.length, p.blank[0]], [2, 15, 13, '2']);
  const blocks = guidelineBlocks(by('grras'), {}, { 1: 'Title' }, { title: 'Agreement on X-rays', credit: 'Kottner 2011.' }), t = blocks.find((b) => b.kind === 'table');
  assert.equal(t.rows.length, 15); assert.deepEqual(t.rows[0].slice(0, 2), ['Title and abstract', '1. Title and abstract']); assert.equal(t.rows[0][3], 'Title');
  assert.equal(t.rows[2][0], '', 'a section is named once'); assert.match(t.rows[1][3], /^\[INSERT/);
  assert.match(blocks[1].text, /Agreement on X-rays/); assert.match(blocks.at(-1).text, /Kottner 2011/);
});

test('every link to a checklist opens one: presets, designs, entries, and lists in other tools', () => {
  assert.deepEqual([...PRESETS.reporting.list].sort(), GUIDELINES.map((g) => g.id).sort());
  assert.deepEqual([...PRESETS.reporting.variant].sort(), GUIDELINES.flatMap((g) => (g.variants || []).map((v) => v.id)).sort());
  for (const d of DESIGNS) for (const h of d.report?.fill || []) {
    for (const [k, v] of Object.entries(h.preset)) assert.equal(pick(h.preset, h.tool, k, null), v, `${d.id}: ${h.tool} ${k}=${v}`);
    if (h.preset.variant) assert.ok(guidelineById(h.preset.list).variants.some((v) => v.id === h.preset.variant), d.id);
  }
  assert.ok(DESIGNS.every((d) => !d.report || d.report.fill.length), 'every design with a guideline has its checklist');
  for (const x of ELSEWHERE) assert.ok(READY.has(x.tool), x.id);
  for (const x of ELSEWHERE) for (const [k, v] of Object.entries(x.preset)) assert.equal(pick(x.preset, x.tool, k, null), v, x.id);
  assert.deepEqual([new Set(CONSORT2025.map((c) => itemOf(c.item))).size, COREQ.length, SRQR.length, GRAMMS.length], ELSEWHERE.filter((x) => x.id !== 'tidier').map((x) => x.size));
  for (const [id, links] of Object.entries(AIDS)) for (const [no, [tool, preset]] of Object.entries(links)) {
    assert.ok(rowsOf(guidelineById(id)).some((r) => r[0] === no), `${id} ${no}`);
    assert.ok(READY.has(tool), `${id} ${no}: ${tool}`);
    for (const [k, v] of Object.entries(preset || {})) assert.equal(pick(preset, tool, k, null), v, `${id} ${no}: ${tool} ${k}=${v}`);
  }
});

/* --------------------------------------------------------- the draft --- */

const check = (text, variant = 'cross-sectional') => checkDraft(strobe, { variant }, text);
const at = (r, no) => { const h = r.rows.find((x) => x.no === no).hit; return h && `${h.place} | ${h.before}<${h.match}>${h.after}`; };

test('sentences: abbreviations, decimals, quotations and brackets do not cut one short', () => {
  assert.deepEqual(sentences('Anaemia is common (Fig. 1). Of 120 women, 48.5% had it, e.g. mild cases. Sharma et al. found 52%. "We agree." Dr. Das led it! Did it work? Yes'),
    ['Anaemia is common (Fig. 1).', 'Of 120 women, 48.5% had it, e.g. mild cases.', 'Sharma et al. found 52%.', '"We agree."', 'Dr. Das led it!', 'Did it work?', 'Yes']);
  assert.deepEqual(sentences('No. 12 was lost. It weighed 3.5 g. (See below.) S. typhi grew. End.'), ['No. 12 was lost.', 'It weighed 3.5 g.', '(See below.)', 'S. typhi grew.', 'End.']);
  assert.deepEqual(sentences(''), []);
});

test('a draft is read by its headings: sections, subheadings, captions, tables, references', () => {
  const d = readDraft('My title\n\nABSTRACT\nWe did a study.\n1. INTRODUCTION\nWhy we did it.\n2. Materials and Methods\n2.1 Study design\nA survey was done.\nStudy period: It ran in 2024.\nEthical considerations\nThe committee agreed.\n3. Results:\nTable 1. Who took part\nAge\tn\t%\n15 to 24\t40\t33.3\nForty women were young.\nDiscussion\nIt went well.\nLimitations\nIt was small.\nFunding\nNil\nReferences\n1. Funded by nobody. J Nothing 2020.');
  assert.equal(d.title, 'My title');
  assert.deepEqual(d.paras.map(placeOf), ['Abstract', 'Introduction, paragraph 1', 'Methods, 2.1 Study design', 'Methods, Study period', 'Methods, Ethical considerations', 'Results, Table 1', 'Results, paragraph 2', 'Discussion, paragraph 1', 'Discussion, Limitations', 'Funding']);
  assert.deepEqual(d.parts, ['abstract', 'introduction', 'methods', 'results', 'discussion', 'other']);
  assert.ok(!d.paras.some((p) => /J Nothing|\t|33\.3/.test(p.text)));
});

test('a structured abstract is not taken for the paper, whatever follows it', () => {
  const abs = 'T\nAbstract\nBackground:\nA first.\nMethods:\nB first.\nResults:\nC first.\nConclusion:\nD first.\n';
  const parts = (t) => readDraft(t).paras.map((p) => `${p.part[0]}:${p.text[0]}`).join(' ');
  assert.equal(parts(`${abs}Introduction\nE.\nMethods\nF.\nResults\nG.\nDiscussion\nH.`), 'a:A a:B a:C a:D i:E m:F r:G d:H');
  assert.equal(parts(`${abs}Background\nE.\nMethods\nF.\nResults\nG.\nConclusion\nH.`), 'a:A a:B a:C a:D i:E m:F r:G d:H');
  assert.equal(parts(`${abs}E here is an opening paragraph.\nIt goes on.\nMethods\nF.\nResults\nG.`), 'a:A a:B a:C a:D i:E i:I m:F r:G');
  assert.equal(parts('T\nAbstract\nBackground: A. Methods: B. Conclusion: C.\nE opens the paper.\nMethods\nF.\nResults\nG.'), 'a:B i:E m:F r:G');
  assert.equal(parts('T\nIntroduction\nE.\nSearch strategy\nF.\nResults\nG.'), 'i:E m:F r:G', 'headings of the methods without the word Methods');
});

test('the example draft: what is found, where, and what is not', () => {
  const r = check(DRAFT_EXAMPLE);
  assert.deepEqual([r.found, r.total], [22, 32]);
  assert.deepEqual(r.rows.filter((x) => !x.hit).map((x) => x.no), ['12b', '12c', '12d', '12e', '13c', '14b', '16c', '17', '21', '22']);
  assert.equal(at(r, '1a'), 'Title | Anaemia among women aged 15 to 49 years in a rural block: a community-based <cross-sectional> study');
  assert.equal(at(r, '5').split(' | ')[0], 'Methods, Study design and setting'); assert.match(at(r, '5'), /<.*June 2025>/);
  assert.equal(at(r, '7'), 'Methods, Variables | Anaemia <was defined as> haemoglobin below 12 g/dL.');
  assert.match(at(r, '10'), /^Methods, Sample size and sampling \| The <sample size>/);
  assert.match(at(r, '16a'), /<adjusted odds> ratio 1\.6/); assert.match(at(r, '15'), /^Results.*57\.1%/); assert.match(at(r, '19'), /<limitations>/);
});

test('sentences that only look right are passed over', () => {
  const m = (s) => check(`T\nMethods\n${s}\nResults\nNothing.`), d = (s) => check(`T\nMethods\nNothing.\nDiscussion\n${s}`);
  assert.equal(at(m('The sample size of 400 allowed for a design effect of 2.'), '12d'), null, 'a design effect in the sample size is not the analysis');
  assert.match(at(m('Standard errors were adjusted for clustering by village.'), '12d'), /<adjusted for clustering>/);
  assert.equal(at(d('Four risk factors, such as self-reported diabetes, were common.'), '19'), null);
  assert.equal(at(m('Women were told the purpose of the study and gave consent.'), '3'), null);
  assert.equal(at(m('The 2011 census lists the villages.'), '5'), null);
  assert.equal(at(check('T\nMethods\nA case\u2013control study was done.', 'case-control'), '4'), 'Methods, paragraph 1 | A <case\u2013control study> was done.', 'a long dash matches and stays as typed');
  assert.equal(at(m('Funding\nNil.'), '22'), 'Funding | <>Nil.', 'a heading of its own settles it');
  assert.match(at(check('T\nMethods\nNothing.\nResults\nOf 90.8% eligible, 6,026 (90.8%) adults were enrolled.'), '13a'), /6,026 \(90\.8%\) adults were enrolled/, 'a decimal does not end the sentence');
});

test('drafts without headings, empty drafts and long ones', () => {
  const flat = check('We did a cross-sectional study of anaemia in 2024. We interviewed 120 women. The study was funded by the college.');
  assert.deepEqual(flat.draft.parts, ['text']); assert.match(at(flat, '22'), /^Paragraph 1 \|/);
  for (const t of ['', ' \n ', undefined, null, 42, '\u0000\ud800']) assert.equal(check(t).found, 0);
  const t0 = performance.now(), long = check(Array(4000).fill('The prevalence of anaemia was 48.5% (95% CI 40.1 to 56.9) among 120 women in this village.').join('\n'));
  assert.ok(long.found > 0 && performance.now() - t0 < 4000);
  const cut = check(`T\nResults\nThen, ${'very '.repeat(120)}clearly, the prevalence of anaemia was 48.5%, ${'again '.repeat(120)}as seen.`);
  assert.ok(at(cut, '15').length < 420 && at(cut, '15').includes('\u2026'), 'a long sentence is shortened around the match');
});

test('PRISMA: every entry has words to look for, and a review is read', () => {
  assert.ok(canCheck(prisma) && canCheck(strobe) && !canCheck(by('care')) && !canCheck(null));
  for (const x of entriesOf(prisma)) assert.ok(SIGNALS.prisma[x.id], x.id);
  for (const v of strobe.variants) for (const x of entriesOf(strobe, { variant: v.id, addOn: true })) assert.ok(SIGNALS.strobe[x.id], x.id);
  const r = checkDraft(prisma, {}, 'Anaemia in India: a systematic review and meta-analysis\nMethods\nThe review was registered in PROSPERO (CRD42026000000).\nWe searched PubMed and Scopus.\nTwo reviewers screened titles independently.\nRisk of bias was judged with the JBI checklist.\nA random-effects model was used; heterogeneity was measured with I\u00b2.\nResults\nThe search identified 412 records.\nThe pooled prevalence was 52.3% (95% CI 47.0 to 57.6; I\u00b2 = 91%).\nConflicts of interest\nNone.');
  const got = r.rows.filter((x) => x.hit).map((x) => x.no);
  for (const no of ['1', '6', '8', '11', '13d', '16a', '20b', '24a', '26']) assert.ok(got.includes(no), no);
  for (const no of ['13f', '14', '15', '21', '22', '24c', '25']) assert.ok(!got.includes(no), no);
});

/* --------------------------------------------------- PRISMA 2020 flow --- */

test('the flow: empty boxes are worked out, and the paragraph says the same', () => {
  const r = readFlow(FLOW_EXAMPLE);
  assert.deepEqual([r.v.found, r.v.removed, r.v.screened, r.v.sought, r.v.assessed, r.v.dropped, r.v.reports], [1584, 504, 1080, 112, 108, 73, 35]);
  assert.deepEqual(r.made, ['screened', 'sought', 'assessed', 'reports']); assert.deepEqual([r.errors, r.checks], [[], []]);
  assert.equal(flowText(r), 'The search found 1,584 records (PubMed 512, Scopus 640, Embase 418 and CTRI 14). After 504 were removed (498 as duplicates and 6 for other reasons), 1,080 were screened and 968 excluded. Of 112 reports sought, 4 could not be retrieved. Of the 108 assessed for eligibility, 73 were excluded: not a population-based sample (n\u00a0=\u00a041), no estimate for women aged 15 to 49 (n\u00a0=\u00a023) and haemoglobin not measured (n\u00a0=\u00a09). The review includes 31 studies in 35 reports (Figure 1).');
  const typed = readFlow({ ...FLOW_EXAMPLE, screened: '1,080', sought: '112', assessed: '108', reports: '35' });
  assert.equal(typed.made.length, 0); assert.equal(typed.checks.filter((c) => c.ok).length, 4); assert.ok(typed.checks.every((c) => c.ok));
});

test('the flow: numbers that do not follow from each other are named', () => {
  const wrong = (f) => readFlow({ ...FLOW_EXAMPLE, ...f }).checks.filter((c) => c.ok === false).map((c) => c.text).join(' ');
  assert.match(wrong({ screened: '1100' }), /You typed 1,100 records screened, but 1,584 found less 504 removed gives 1,080/);
  assert.match(wrong({ assessed: '120' }), /120 reports assessed, but 112 sought less 4 not retrieved gives 108/);
  assert.match(wrong({ reports: '30' }), /30 reports of included studies, but 108 assessed less 73 excluded gives 35/);
  assert.match(wrong({ studies: '40' }), /more studies \(40\) than reports of them \(35\)/);
  assert.match(wrong({ dup: '2000', screened: '10' }), /More records were removed \(2,006\) than found \(1,584\)/);
  assert.match(wrong({ missing: '200', assessed: '5' }), /More reports were not retrieved \(200\) than sought \(112\)/);
  assert.match(wrong({ reasons: [{ n: '73' }] }), /Give the reason/);
  assert.equal(wrong({}), '');
  assert.match(readFlow({ databases: [{ n: '400' }] }).checks[0].text, /from each database/);
  assert.match(readFlow({ ...FLOW_EXAMPLE, studies: '' }).checks[0].text, /number of studies included/);
});

test('the flow: random reviews are consistent, and one changed number is noticed', () => {
  let seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * (n + 1)); };
  for (let i = 0; i < 300; i++) {
    const db = [rnd(900) + 1, rnd(900), rnd(500)], found = db[0] + db[1] + db[2], dup = rnd(found - 1), screened = found - dup, out = rnd(screened), sought = screened - out, missing = rnd(sought), assessed = sought - missing;
    const a = rnd(assessed), b = rnd(assessed - a), more = i % 2 === 0, xf = rnd(60), xm = rnd(xf), xa = xf - xm, xd = rnd(xa), reports = assessed - a - b + (more ? xa - xd : 0), studies = Math.max(0, reports - rnd(3));
    const s = (x) => String(x), f = { databases: db.map((n, k) => ({ name: `DB${k}`, n: s(n) })), dup: s(dup), screened: s(screened), out: s(out), sought: s(sought), missing: s(missing), assessed: s(assessed), reasons: [{ why: 'A', n: s(a) }, { why: 'B', n: s(b) }], reports: s(reports), studies: s(studies),
      more, sources: [{ name: 'Citations', n: s(xf) }], xsought: s(xf), xmissing: s(xm), xassessed: s(xa), xreasons: [{ why: 'C', n: s(xd) }] };
    const r = readFlow(f);
    assert.ok(r.checks.every((c) => c.ok !== false), `${i}: ${JSON.stringify(r.checks)}`);
    const bare = readFlow({ ...f, screened: '', sought: '', assessed: '', reports: '', xsought: '', xassessed: '' });
    for (const k of ['screened', 'sought', 'assessed', 'reports', 'xsought', 'xassessed']) assert.equal(bare.v[k], r.v[k], `${i}: ${k}`);
    const k = ['screened', 'sought', 'assessed', 'reports'][i % 4];
    assert.ok(readFlow({ ...f, [k]: s(Number(f[k]) + 1) }).checks.some((c) => c.ok === false), `${i}: ${k} changed`);
  }
});

test('the flow: other sources, updates, bad entries and nothing at all', () => {
  const more = readFlow({ ...FLOW_EXAMPLE, more: true, sources: [{ name: 'Websites', n: '12' }, { name: 'Citation searching', n: '19' }], xmissing: '2', xreasons: [{ why: 'No data', n: '20' }], update: true, oldStudies: '12', oldReports: '14' });
  assert.deepEqual([more.v.xassessed, more.v.reports, more.v.allStudies, more.v.allReports], [29, 44, 43, 58]);
  assert.match(flowText(more), /Other sources gave 31 records \(Websites 12 and Citation searching 19\); 29 were assessed and 20 excluded: no data/);
  assert.match(flowText(more), /The update adds 31 studies in 44 reports to the 12 of the previous version, which makes 43 in all/);
  const off = readFlow({ ...FLOW_EXAMPLE, sources: [{ name: 'Websites', n: '12' }], oldStudies: '5' });
  assert.deepEqual([off.v.reports, off.v.allStudies, off.sources.length], [35, null, 0], 'what is switched off does not count');
  assert.deepEqual(readFlow({ databases: [{ name: 'PubMed', n: '12 a' }], dup: '-3' }).errors, ['Enter a whole number for "PubMed".', 'Enter a whole number for duplicates removed.']);
  for (const f of [undefined, {}, { databases: 'x', reasons: [null, 5], dup: {}, more: 'yes' }]) { const r = readFlow(f); assert.equal(flowText(r), ''); assert.equal(prismaSvg(r), ''); }
});

test('the flow diagram and its Word file hold every number', () => {
  const full = readFlow({ ...FLOW_EXAMPLE, databases: [{ name: 'PubMed & "MEDLINE" <x>', n: '1000' }, { name: 'Embase', n: '570' }], more: true, sources: [{ name: 'Citation searching', n: '19' }], xreasons: [{ why: 'No data', n: '15' }], update: true, oldStudies: '12', oldReports: '14' });
  for (const r of [readFlow(FLOW_EXAMPLE), full]) {
    const svg = prismaSvg(r), words = svg.replace(/<[^>]+>/g, '|').replace(/\u00a0/g, ' ');
    assert.ok(svg.startsWith('<svg ') && svg.endsWith('</svg>') && !/NaN|undefined|null/.test(svg));
    assert.equal((svg.match(/<text/g) || []).length, (svg.match(/<\/text>/g) || []).length);
    assert.ok(!/fill="#(?!000|fff|E6E6E6)/.test(svg), 'black, white and grey only');
    const shown = ['dup', 'screened', 'out', 'sought', 'missing', 'assessed', 'studies', 'reports', ...(r.update ? ['oldStudies', 'oldReports', 'allStudies', 'allReports', 'xsought', 'xassessed'] : [])].map((k) => [k, r.v[k]]);
    const sum = (rows) => rows.reduce((a, x) => a + x.n, 0);
    for (const [k, n] of [...shown, ['databases', sum(r.databases)], ['registers', sum(r.registers)], ...r.reasons.map((x) => [x.why, x.n])]) assert.ok(words.includes(`(n = ${count(n)})`), `${k} = ${n}`);
  }
  assert.match(prismaSvg(full), /PubMed &amp; .{0,6}MEDLINE.{0,6} &lt;x&gt;/, 'names are made safe for the figure');
  const blocks = flowBlocks(full, { title: 'Anaemia', credit: 'Page 2021.' }), t = blocks.filter((b) => b.kind === 'table');
  assert.deepEqual(t[0].rows.map((x) => [x[0], x[3]]), [['Database', '1,000'], ['Database', '570'], ['Register', '14'], ['Other source', '19']]);
  assert.equal(t[1].rows.length, 4); assert.match(blocks.at(-1).text, /Page 2021/);
});
