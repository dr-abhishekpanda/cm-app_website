/* Critical appraisal and risk of bias: the domains and rules against the published tools, every possible
 * set of judgements for the domain-based tools, the summary sentences, the figures and the Word files. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOOLS, KINDS, LEVELS, APPRAISAL_EXAMPLE, toolById, toolName, kindOf, levelsOf, markOf, ruleOf, overallOf, overallLevels, tally, isDone, methodsText, resultsText, trafficSvg, barsSvg, studyBlocks, appraisalBlocks, headline, overallWords, readLevel, readTable, judgementsText, compare, agreementText } from '../../engine/appraisal.js';
import { cohenKappa } from '../../engine/agreement.js';
import { BLOCK_KINDS, docxBytes } from '../../engine/docx.js';
import { REFS } from '../../modules/refs.js';
import { PRESETS } from '../../modules/presets.js';

const T = toolById, names = (id) => T(id).items.filter((x) => !x.fit).map((x) => x.name), study = (tool, marks) => ({ marks: Object.fromEntries(tool.items.map((x, i) => [x.id, marks[i]]).filter(([, m]) => m)) });
let seed = 11; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
const random = (tool, n, gaps = 0) => Array.from({ length: n }, (_, i) => ({ name: `Study ${i + 1}`, ...study(tool, tool.items.map((x) => { const L = levelsOf(tool, x); return rnd(100) < gaps ? null : L[rnd(L.length)]; })) }));

test('the domains and questions are those of each tool, in its order', () => {
  assert.deepEqual(names('rob2'), ['Randomisation process', 'Deviations from intended interventions', 'Missing outcome data', 'Measurement of the outcome', 'Selection of the reported result']); // PMC11795937, table 1
  assert.deepEqual(T('rob2-cluster').items.map((x) => x.id), ['1a', '1b', '2', '3', '4', '5']); assert.equal(names('rob2-cluster')[1], 'Identification or recruitment of participants'); // PMC9536247, methods
  assert.deepEqual(T('rob2-cross').items.map((x) => x.id), ['1', 'S', '2', '3', '4', '5']); assert.equal(names('rob2-cross')[1], 'Period and carryover effects'); // named in CD002769.pub6 and CD014871.pub2
  for (const id of ['rob2-cluster', 'rob2-cross']) assert.deepEqual(names(id).filter((_, i) => i !== 1), names('rob2'));
  assert.deepEqual(names('robins-i'), ['Confounding', 'Selection of participants', 'Classification of interventions', 'Deviations from intended interventions', 'Missing data', 'Measurement of outcomes', 'Selection of the reported result']); // PMC5062054, table 1
  assert.deepEqual(names('robins-e'), ['Confounding', 'Measurement of the exposure', 'Selection of participants', 'Post-exposure interventions', 'Missing data', 'Measurement of the outcome', 'Selection of the reported result']); // PMC11098530, table 1
  assert.deepEqual(names('quadas3'), ['Participants', 'Index test', 'Target condition', 'Analysis']); assert.deepEqual(names('quadas2'), ['Patient selection', 'Index test', 'Reference standard', 'Flow and timing']);
  assert.deepEqual(names('probast'), ['Participants and data sources', 'Predictors', 'Outcome', 'Analysis']); // PMC11931409, table 2
  assert.deepEqual(Object.fromEntries(['jbi-rct', 'jbi-qe', 'jbi-cs', 'jbi-cc', 'jbi-prev', 'jbi-series', 'jbi-report', 'jbi-qual', 'amstar2', 'nos-cohort', 'nos-cc'].map((id) => [id, T(id).items.length])),
    { 'jbi-rct': 13, 'jbi-qe': 9, 'jbi-cs': 8, 'jbi-cc': 10, 'jbi-prev': 9, 'jbi-series': 10, 'jbi-report': 8, 'jbi-qual': 10, amstar2: 16, 'nos-cohort': 8, 'nos-cc': 8 });
  assert.deepEqual(T('amstar2').items.filter((x) => x.critical).map((x) => x.id), ['2', '4', '7', '9', '11', '13', '15']); // PMC5833365, box 1
  for (const id of ['nos-cohort', 'nos-cc']) assert.equal(T(id).items.reduce((t, x) => t + Math.max(...levelsOf(T(id), x).map((l) => Number(l.slice(-1)))), 0), 9);
});

test('every tool is complete: questions, judgements, references, and a kind of study it serves', () => {
  for (const t of TOOLS) {
    assert.equal(new Set(t.items.map((x) => x.id)).size, t.items.length, t.id);
    for (const x of t.items) { assert.ok(x.name && x.look.length && x.look.every((q) => /[?.]$/.test(q)), `${t.id} ${x.id}`); for (const l of levelsOf(t, x)) assert.ok(LEVELS[l], l); }
    for (const r of t.refs) assert.ok(REFS[r], r);
    assert.ok(t.note.length > 40 && t.unit.length === 2 && kindOf(t.id).tools.includes(t.id), t.id);
    assert.match(methodsText(t), /^Two reviewers \[INSERT: initials\] judged each .* on their own with .*\[INSERT: discussion, or a third reviewer\]\./);
    assert.ok(!t.site || /^https:\/\//.test(t.site[1]));
  }
  assert.deepEqual(KINDS.flatMap((k) => k.tools).sort(), TOOLS.map((t) => t.id).sort());
  assert.equal(new Set(TOOLS.map(toolName)).size, TOOLS.length); assert.equal(TOOLS.length, 19); assert.deepEqual(PRESETS.appraisal.form, TOOLS.map((t) => t.id), 'a link can open every tool');
});

/** Every combination of judgements for the main domains of a tool, checked against a rule written the other way round. */
function every(tool, rule) {
  const main = tool.items.filter((x) => !x.fit), L = tool.levels; let n = 0;
  for (let c = 0; c < L.length ** main.length; c++) {
    const m = main.map((_, i) => L[Math.floor(c / L.length ** i) % L.length]), got = ruleOf(tool, { marks: Object.fromEntries(main.map((x, i) => [x.id, m[i]])) }).level;
    if (got !== rule(m)) assert.fail(`${tool.id} ${m.join(',')}: ${got}, not ${rule(m)}`);
    n += 1;
  }
  return n;
}
test('the overall judgement follows each tool for every combination of judgements', () => {
  const all = (l) => (m) => m.every((x) => x === l);
  assert.equal(every(T('rob2'), (m) => (all('low')(m) ? 'low' : m.includes('high') ? 'high' : 'some')), 243);
  for (const id of ['rob2-cluster', 'rob2-cross']) assert.equal(every(T(id), (m) => (all('low')(m) ? 'low' : m.includes('high') ? 'high' : 'some')), 729);
  assert.equal(every(T('robins-e'), (m) => ['vhigh', 'high', 'some', 'low'].find((l) => m.includes(l))), 16384);
  assert.equal(every(T('robins-i'), (m) => ['critical', 'serious', 'ni', 'moderate', 'low'].find((l) => m.includes(l))), 78125);
  assert.equal(every(T('quadas3'), (m) => ['high', 'ii', 'low'].find((l) => m.includes(l))), 81);
  assert.equal(every(T('probast'), (m) => ['high', 'unclear', 'low'].find((l) => m.includes(l))), 81);
  for (const s of random(T('quadas3'), 200)) { const f = ['a1', 'a2', 'a3'].map((k) => s.marks[k]); assert.equal(ruleOf(T('quadas3'), s, true).level, ['high', 'ii', 'low'].find((l) => f.includes(l))); }
});

test('AMSTAR 2, the stars, and the JBI checklists', () => {
  const a = T('amstar2'), yes = a.items.map(() => 'yes'), with_ = (o) => ruleOf(a, study(a, yes.map((y, i) => o[i + 1] || y)));
  assert.equal(with_({}).level, 'chigh'); assert.equal(with_({ 3: 'no' }).level, 'chigh'); assert.equal(with_({ 3: 'no', 5: 'no' }).level, 'cmoderate');
  assert.equal(with_({ 2: 'no' }).level, 'clow'); assert.equal(with_({ 2: 'no', 3: 'no', 5: 'no', 6: 'no' }).level, 'clow'); assert.equal(with_({ 2: 'no', 15: 'no' }).level, 'ccritical');
  assert.equal(with_({ 2: 'partial', 4: 'partial', 11: 'na', 12: 'na', 15: 'na' }).level, 'chigh', 'a partial yes and a review without a meta-analysis lose nothing');
  assert.equal(with_({ 5: 'partial' }).level, null, 'an answer the item does not allow is no answer');
  const n = T('nos-cohort'); assert.equal(ruleOf(n, study(n, ['star1', 'star1', 'star1', 'star1', 'star2', 'star1', 'star1', 'star1'])).text, '9 of 9'); assert.equal(ruleOf(n, study(n, ['star1', 'star0', 'star1', 'star1', 'star1', 'star1', 'star0', 'star1'])).stars, 6);
  assert.equal(ruleOf(n, study(n, ['star2'])).stars, 0, 'two stars are for comparability only');
  const j = T('jbi-prev'); assert.equal(ruleOf(j, study(j, ['yes', 'yes', 'no', 'yes', 'unclear', 'yes', 'yes', 'na', 'yes'])).text, '6 of 8'); assert.equal(overallLevels(j).length, 0);
});

test('an overall judgement waits until it is certain, and the reader can overrule it', () => {
  const t = T('rob2');
  assert.equal(ruleOf(t, study(t, ['low', 'low'])).level, null); assert.equal(ruleOf(t, study(t, ['low', 'high'])).level, 'high'); assert.equal(ruleOf(t, study(t, ['low', 'some'])).level, null);
  assert.equal(ruleOf(T('robins-i'), study(T('robins-i'), ['serious'])).level, null, 'a critical domain may still follow');
  const s = study(t, ['some', 'some', 'some', 'low', 'low']); assert.match(ruleOf(t, s).note, /Concerns in 3 domains/);
  assert.deepEqual([overallOf(t, { ...s, overall: 'high' }).level, overallOf(t, { ...s, overall: 'high' }).own, overallOf(t, { ...s, overall: 'some' }).own, overallOf(t, { ...s, overall: 'nonsense' }).level], ['high', true, false, 'some']);
  assert.equal(overallOf(T('jbi-prev'), { overall: 'high' }).level, null);
});

test('the summary sentences count what was judged', () => {
  const t = T('rob2'), x = APPRAISAL_EXAMPLE.studies;
  assert.equal(resultsText(t, x), 'Of 6 trial results, 1 was at low risk of bias overall, 3 raised some concerns and 2 were at high risk. The domain with the most concerns was selection of the reported result (4 of 6).');
  assert.equal(resultsText(t, x.slice(0, 1)), ''); assert.equal(resultsText(t, [...x, { name: 'Unfinished', marks: { 1: 'low' } }]), resultsText(t, x), 'a study with gaps is left out');
  for (const tool of TOOLS) for (let k = 0; k < 40; k++) {
    const s = random(tool, 2 + rnd(9), k % 3 ? 0 : 10), done = s.filter((y) => isDone(tool, y)), text = resultsText(tool, s);
    if (done.length < 2) { assert.equal(text, ''); continue; }
    assert.ok(!/undefined|NaN|null|\bInfinity/.test(text) && text.includes(String(done.length)), `${tool.id}: ${text}`);
    const o = tally(tool, done).find((r) => r.name === 'Overall');
    if (o) { assert.equal(o.total, done.length); for (const [l, n] of Object.entries(o.n)) assert.equal(n, done.filter((y) => overallOf(tool, y).level === l).length); const nums = (text.split('.')[0].match(/\d+/g) || []).map(Number); assert.equal(nums.filter((v, i) => tool.rule !== 'amstar2' ? i > 0 : i < nums.length - 1).reduce((a, b) => a + b, 0), done.length, text); }
  }
});

test('a partial yes is not reported as an item that was not met', () => {
  const t = T('amstar2'), s = (o) => study(t, t.items.map((x) => o[x.id] || 'yes'));
  assert.equal(resultsText(t, [s({ 2: 'partial', 10: 'no' }), s({ 2: 'partial' })]), 'Confidence in the results was high for 2 of the 2 reviews. The item most often not met was "funding of the studies" (1 of 2).');
  assert.equal(resultsText(t, [s({ 2: 'partial' }), s({ 2: 'partial' })]), 'Confidence in the results was high for 2 of the 2 reviews.');
});

test('the figures show every judgement, in black, white and grey unless colour is asked for', () => {
  for (const tool of TOOLS) {
    const s = random(tool, 7, 8), marks = s.reduce((t, y) => t + tool.items.filter((x) => markOf(tool, y, x)).length, 0), all = overallLevels(tool).length ? s.filter((y) => overallOf(tool, y).level).length + (tool.items.some((x) => x.fit) ? s.filter((y) => overallOf(tool, y, true).level).length : 0) : 0;
    s[0].name = 'Panda & "Das" <2024>, a very long name for a study that has to be wrapped over two lines or three';
    for (const [svg, colour] of [[trafficSvg(tool, s), false], [barsSvg(tool, s), false], [trafficSvg(tool, s, { colour: true }), true]]) {
      assert.ok(svg.startsWith('<svg ') && svg.endsWith('</svg>') && !/NaN|undefined|null/.test(svg), tool.id);
      const paints = new Set([...svg.matchAll(/(?:fill|stroke)="(#[0-9A-Fa-f]{3,6})"/g)].map((m) => m[1])), grey = (c) => { const h = c.length === 4 ? [...c.slice(1)].map((x) => x + x) : c.slice(1).match(/../g); return h[0] === h[1] && h[1] === h[2]; };
      assert.equal([...paints].every(grey), !colour, `${tool.id}: ${[...paints]}`);
      const w = Number(/viewBox="0 0 (\d+)/.exec(svg)[1]); for (const m of svg.matchAll(/ x="([\d.]+)"/g)) assert.ok(Number(m[1]) <= w, `${tool.id}: text beyond the edge`);
    }
    const levels = new Set(tally(tool, s).flatMap((r) => Object.keys(r.n))).size;
    assert.equal((trafficSvg(tool, s).match(/<circle/g) || []).length, marks + all + levels, `${tool.id}: a disc for each judgement and one in the key`);
    assert.ok(trafficSvg(tool, s).includes('Panda &amp; &quot;Das&quot; &lt;2024&gt;'));
  }
  const key = (id, s) => [...trafficSvg(T(id), s).matchAll(/<text x="[\d.]+" y="[\d.]+">([^<]+)<\/text>/g)].map((m) => m[1]).filter((t) => /^(Yes|No|Partial|One|Two|Unclear|Not app|High conf|Critically)/.test(t) && !/^\d/.test(t));
  assert.deepEqual(key('amstar2', [study(T('amstar2'), T('amstar2').items.map((x) => (x.id === '2' ? 'partial' : x.id === '1' ? 'no' : 'yes')))]), ['Yes', 'Partial yes', 'No', 'High confidence'], 'the key runs from good to bad'); assert.deepEqual(key('nos-cohort', [study(T('nos-cohort'), ['star0', 'star1', null, null, 'star2'])]), ['Two stars', 'One star', 'No star']); assert.deepEqual(key('jbi-prev', [study(T('jbi-prev'), ['na', 'unclear', 'no', 'yes'])]), ['Yes', 'No', 'Unclear', 'Not applicable']);
  for (const tool of TOOLS) for (const x of tool.items) for (const l of levelsOf(tool, x)) assert.ok(barsSvg(tool, [{ marks: { [x.id]: l } }]).includes('<rect'), `${tool.id} ${l} has a place in the key`);
  assert.equal(trafficSvg(T('rob2'), []), ''); assert.equal(barsSvg(T('rob2'), [{}]), '');
});

test('the Word files: known blocks, a place for every reason, one study or many', () => {
  for (const tool of TOOLS) {
    const s = random(tool, 4, 10); s[0].notes = { 1: 'Page 4' };
    for (const blocks of [appraisalBlocks(tool, s, { title: 'A review', credit: 'Ref.' }), studyBlocks(tool, s[1], 1), studyBlocks(tool, {}, 2)]) {
      for (const b of blocks) { assert.ok(BLOCK_KINDS.includes(b.kind), b.kind); if (b.kind === 'table') { assert.equal(b.widths.length, b.columns.length); assert.ok(b.rows.every((r) => r.length === b.columns.length), `${tool.id}: ${b.columns}`); } else assert.ok(!/undefined|null|NaN/.test(b.text), b.text); }
      assert.ok(docxBytes(blocks).length > 2000);
    }
  }
  const t = T('rob2'), b = appraisalBlocks(t, APPRAISAL_EXAMPLE.studies), why = b.filter((x) => x.kind === 'table').at(-1);
  assert.equal(why.rows.length, 12); assert.equal(why.rows.filter((r) => r[3].startsWith('[INSERT')).length, 11); assert.ok(why.rows.some((r) => r[0] === 'Trial D 2022' && r[3].startsWith('Outcome missing for 31%')));
});

test('odd entries break nothing', () => {
  for (const tool of TOOLS) for (const s of [undefined, null, 5, 'x', [], { marks: 'x', notes: 3 }, { marks: { 1: 'constructor', 2: {} }, name: {} }]) {
    assert.equal(ruleOf(tool, s).level, null); assert.equal(isDone(tool, s), false); assert.equal(trafficSvg(tool, [s]), ''); assert.ok(studyBlocks(tool, s || {}).length);
  }
  assert.equal(toolById('constructor'), null); assert.equal(kindOf('x').id, 'rct');
});

test('judgements are read as words, first letters or marks, and only where the tool allows them', () => {
  const t = T('rob2'), i = t.items[0], r = (id, n, x) => readLevel(T(id), T(id).items[n], x);
  assert.deepEqual(['Low', 'low', 'L', '+', 'Some concerns', 'some', 'S', '-', '\u2212', 'High', 'h', 'x', '\u00d7', 'Unclear', '', 'banana'].map((x) => readLevel(t, i, x)), ['low', 'low', 'low', 'low', 'some', 'some', 'some', 'some', 'some', 'high', 'high', 'high', 'high', null, null, null]);
  assert.deepEqual(['No information', 'NI', 'serious', 'C', 'm', '?'].map((x) => r('robins-i', 0, x)), ['ni', 'ni', 'serious', 'critical', 'moderate', 'ni']); assert.deepEqual(['very high', '!', 'some concerns'].map((x) => r('robins-e', 0, x)), ['vhigh', 'vhigh', 'some']);
  assert.deepEqual(['Y', 'n', 'N/A', 'U', 'not applicable', 'no'].map((x) => r('jbi-prev', 0, x)), ['yes', 'no', 'na', 'unclear', 'na', 'no']); assert.deepEqual(['PY', 'partial yes', 'Partial'].map((x) => r('amstar2', 1, x)), ['partial', 'partial', 'partial']); assert.equal(r('amstar2', 0, 'PY'), null); assert.equal(r('amstar2', 10, 'No meta-analysis'), 'na');
  assert.deepEqual(['*', '**', '1', '0', 'two stars'].map((x) => r('nos-cohort', 4, x)), ['star1', 'star2', 'star1', 'star0', 'star2']); assert.equal(r('nos-cohort', 0, '**'), null);
});

test('a table sent to the other reviewer comes back the same, for every tool', () => {
  for (const tool of TOOLS) {
    const s = random(tool, 6, 15), back = readTable(tool, judgementsText(tool, s));
    assert.deepEqual(back.unread, []); assert.deepEqual(back.studies.map((x) => x.name), s.map((x) => x.name));
    back.studies.forEach((b, i) => assert.deepEqual(b.marks, Object.fromEntries(Object.entries(s[i].marks).filter(([, m]) => m)), tool.id));
  }
});

test('pasted lists and tables from elsewhere', () => {
  const t = T('rob2'), names = (x) => readTable(t, x).studies.map((s) => s.name);
  assert.deepEqual(names('Panda 2024\n\n  Das, Sahu and Jena 2025  \nWHO 2019; report'), ['Panda 2024', 'Das, Sahu and Jena 2025', 'WHO 2019; report'], 'commas in a list of names stay');
  assert.deepEqual(names('Study\nA 2020\nB 2021'), ['A 2020', 'B 2021']); assert.deepEqual(names(''), []); assert.deepEqual(names('Only one'), ['Only one']);
  // The layout of robvis: Study, D1 to D5, Overall, Weight.
  const rv = readTable(t, 'Study,D1,D2,D3,D4,D5,Overall,Weight\nAnwar 2020,Low,Some concerns,Low,High,Low,High,12.4\nBose 2021,Low,Low,Low,Low,Low,Low,9.1');
  assert.deepEqual(rv.studies.map((s) => s.marks), [{ 1: 'low', 2: 'some', 3: 'low', 4: 'high', 5: 'low' }, { 1: 'low', 2: 'low', 3: 'low', 4: 'low', 5: 'low' }]); assert.deepEqual(rv.unread, []);
  const own = readTable(t, 'Name\tMissing outcome data\tRandomisation process\nC 2022\tHigh\tLow'); assert.deepEqual(own.studies[0].marks, { 3: 'high', 1: 'low' });
  assert.deepEqual(readTable(T('rob2-cross'), 'Study,D1,DS,D2,D3,D4,D5\nF 2024,Low,High,Low,Low,Low,Low').studies[0].marks, { 1: 'low', S: 'high', 2: 'low', 3: 'low', 4: 'low', 5: 'low' }); assert.deepEqual(readTable(T('rob2-cluster'), 'Study,1b,1a\nG 2024,High,Low').studies[0].marks, { '1b': 'high', '1a': 'low' });
  const bad = readTable(t, 'D 2023\tLow\tMaybe\tHigh'); assert.deepEqual([bad.studies[0].marks, bad.unread], [{ 1: 'low', 3: 'high' }, ['D 2023: Maybe']]);
  const q = readTable(T('quadas3'), 'Study\tParticipants\tIndex test\tTarget condition\tAnalysis\tParticipants\tIndex test\tTarget condition\nE 2024\tL\tH\tL\tI\tH\tL\tL'); assert.deepEqual(q.studies[0].marks, { 1: 'low', 2: 'high', 3: 'low', 4: 'ii', a1: 'high', a2: 'low', a3: 'low' });
});

test('two reviewers: what they agree on, where they differ, and kappa', () => {
  const t = T('rob2'), mine = APPRAISAL_EXAMPLE.studies, theirs = JSON.parse(JSON.stringify(mine)); theirs[0].name = ' trial a 2019'; theirs[1].marks[2] = 'high'; theirs[4].marks[5] = 'low'; delete theirs[5].marks[3]; theirs.push({ name: 'Trial G', marks: {} }); mine[0].marks[1] = 'low';
  const r = compare(t, mine, theirs);
  assert.deepEqual([r.pairs, r.same, r.missing, r.extra], [29, 27, [], ['Trial G']]); assert.deepEqual(r.differ.map((d) => [d.at, d.study, d.item.id, d.mine, d.theirs]), [[1, 'Trial B 2020', '2', 'some', 'high'], [4, 'Trial E 2023', '5', 'some', 'low']]);
  // The same kappa from a table laid out by hand: rows mine, columns theirs, low / some / high.
  const L = ['low', 'some', 'high'], tab = L.map((a) => L.map((b) => mine.reduce((n, s, i) => n + t.items.filter((x) => s.marks[x.id] === a && theirs[i].marks[x.id] === b).length, 0))); assert.ok(Math.abs(cohenKappa(tab).kappa - r.kappa) < 1e-12);
  assert.match(agreementText(r), /^Before discussion the two reviewers agreed on 27 of 29 judgements \(93%; \u03ba = 0\.8\d\)\.$/); assert.equal(agreementText(null), ''); assert.equal(agreementText({ pairs: 0 }), '');
  assert.equal(agreementText(compare(t, [{ name: 'A', marks: { 1: 'low' } }], [{ name: 'A', marks: { 1: 'low' } }])), 'Before discussion the two reviewers agreed on 1 of 1 judgements (100%).', 'kappa has no meaning with one kind of judgement');
  assert.deepEqual(compare(t, [{ name: 'X' }], []).missing, ['X']);
  assert.ok(appraisalBlocks(t, mine, { agreement: agreementText(r) }).some((b) => b.text === agreementText(r)));
});

test('the overall judgement in words, and the first sentence of the results', () => {
  assert.equal(headline(T('rob2'), APPRAISAL_EXAMPLE.studies), 'Of 6 trial results, 1 was at low risk of bias overall, 3 raised some concerns and 2 were at high risk.'); assert.equal(headline(T('rob2'), []), '');
  assert.deepEqual([['rob2', 'some'], ['quadas3', 'ii'], ['amstar2', 'ccritical'], ['robins-i', 'moderate']].map(([id, l]) => overallWords(T(id), l)), ['some concerns', 'too little information to judge', 'critically low confidence in the results', 'moderate risk of bias']);
  const form = (id, marks) => studyBlocks(T(id), study(T(id), marks)).map((b) => b.text || '').join(' ');
  assert.match(form('quadas3', ['low', 'low', 'ii', 'low', 'low', 'high', 'low']), /Overall: too little information to judge\. Applicability: high concern\./); assert.match(form('rob2', ['low', 'some', 'low', 'low', 'low']), /Overall: some concerns\./); assert.match(form('amstar2', T('amstar2').items.map(() => 'no')), /Overall: critically low confidence in the results\./);
  assert.ok(trafficSvg(T('amstar2'), [study(T('amstar2'), T('amstar2').items.map(() => 'yes'))]).includes('High confidence'), 'the key says what is high');
});
