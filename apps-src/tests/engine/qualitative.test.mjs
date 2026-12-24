/* Qualitative and mixed methods: saturation on the worked example of Guest, Namey and Chen (2020) and
 * against a second, plainer implementation on random data; the numbers of Hennink and Kaiser (2022) and
 * Moser and Korstjens (2018); the group-discussion timetable of Moser and Korstjens; the workload of
 * Gale and colleagues (2013); prompts on wording; themes; joint displays; the 32 items of COREQ, 21 of
 * SRQR and 6 of GRAMMS; the figures and the Word blocks. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as Q from '../../engine/qualitative.js';
import { docxBytes, blocksText } from '../../engine/docx.js';
import { mulberry32 } from '../../engine/random.js';
import { textWidth, FONT } from '../../engine/svgtext.js';

const texts = (checks, ok) => checks.filter((c) => c.ok === ok).map((c) => c.text);

test("saturation: the paper's worked example (base 4, run 2, threshold 5%)", () => {
  const { counts, errors } = Q.parseCounts('17, 8, 5, 7, 4, 3, 1, 0');
  assert.deepEqual(errors, []);
  const r = Q.saturation(counts);
  assert.equal(r.baseThemes, 37);
  // Steps 2 to 7 of the paper: 7/37 = 19%, 4/37 = 11%, 1/37 = 3%; reached at 6+2.
  assert.deepEqual(r.runs.map((x) => [x.from, x.to, x.fresh, Math.round(x.pct)]), [[5, 6, 7, 19], [6, 7, 4, 11], [7, 8, 1, 3]]);
  assert.equal(r.reached, 6);
  assert.deepEqual(r.later, []);
  assert.equal(Q.saturationReport(r), 'Saturation was assessed as Guest and colleagues (2020) describe, with a base size of 4 interviews, a run length of 2 and a new information threshold of 5% or less. The first 4 interviews gave 37 themes. New information fell to 3% (1 of 37) in interviews 7 and 8, so the threshold was reached at interview 6 (6+2). The 8 interviews gave 45 themes in all.');
  // The paper: with a 0% threshold, the same data reach saturation at 10+2 (interviews 9 to 12 here are ours, chosen to fit that).
  const more = [...counts, 1, 1, 0, 0];
  assert.equal(Q.saturation(more, { threshold: 0 }).reached, 10);
  assert.equal(Q.saturation(more, { threshold: 5 }).reached, 6);
});

test('saturation: too few interviews, not reached, reached and then lost, a longer run', () => {
  assert.deepEqual([Q.saturation([5, 3, 2, 1, 1]).runs.length, Q.saturation([5, 3, 2, 1, 1]).need], [0, 6]);
  assert.equal(Q.saturation([0, 0, 0, 0, 2, 1]).runs.length, 0); // no themes in the base: nothing to divide by
  const no = Q.saturation([5, 5, 5, 5, 4, 4]);
  assert.equal(no.reached, null);
  assert.match(Q.saturationReport(no), /The last run, interviews 5 and 6, still added 40% new information \(8 of 20\), so the threshold was not reached in 6 interviews\.$/);
  const back = Q.saturation([10, 5, 3, 2, 0, 1, 0, 4, 0, 0]);
  assert.equal(back.reached, 4); // 0 + 1 of 20 is 5%
  assert.deepEqual(back.later.map((x) => [x.from, x.to, x.fresh]), [[7, 8, 4], [8, 9, 4]]);
  assert.match(Q.saturationReport(Q.saturation([10, 5, 3, 2, 1, 0, 0, 0], { run: 3 })), /\(1 of 20\) in interviews 5 to 7, so the threshold was reached at interview 4 \(4\+3\)\. In all, 8 interviews were held, giving 21 themes\.$/);
  assert.equal(Q.saturationReport(Q.saturation([5])), '');
});

/** The method again, written out step by step from the paper without looking at the engine. */
function plain(counts, base, run, threshold) {
  let denominator = 0;
  for (let i = 1; i <= base; i++) denominator += counts[i - 1];
  for (let stop = base; stop + run <= counts.length; stop++) {
    let numerator = 0;
    for (let i = stop + 1; i <= stop + run; i++) numerator += counts[i - 1];
    if ((numerator / denominator) * 100 <= threshold) return stop;
  }
  return null;
}
test('saturation agrees with a second implementation on 2,000 random sets of interviews', () => {
  const rnd = mulberry32(7);
  let reached = 0;
  for (let k = 0; k < 2000; k++) {
    const n = 4 + Math.floor(rnd() * 20), counts = Array.from({ length: n }, (_, i) => Math.floor(rnd() * Math.max(1, 14 - i)));
    if (!counts[0]) counts[0] = 1;
    const base = 4 + Math.floor(rnd() * 3), run = 2 + Math.floor(rnd() * 2), threshold = rnd() < 0.5 ? 0 : 5;
    if (!counts.slice(0, base).some(Boolean)) continue;
    const got = Q.saturation(counts, { base, run, threshold }).reached;
    assert.equal(got, plain(counts, base, run, threshold), JSON.stringify({ counts, base, run, threshold }));
    if (got !== null) reached++;
  }
  assert.ok(reached > 200, `${reached} reached`);
});

test('codes typed by interview: new ones counted once, whatever the case, spacing or label', () => {
  const L = Q.parseCodeLists('P01: Distance, cost ,cost\nP02: distance; Family decides\n\n P03 : family  decides, COST.\nshame, distance\nP05: -');
  assert.deepEqual(L.counts, [2, 1, 0, 1, 0]);
  assert.deepEqual(L.interviews.map((r) => r.label), ['P01', 'P02', 'P03', '', 'P05']);
  assert.equal(L.unique, 4);
  assert.deepEqual(L.once, ['shame']);
  assert.deepEqual(Q.parseCodeLists('').counts, []);
  const bad = Q.parseCounts('3, x, 2.5');
  assert.deepEqual([bad.counts, bad.errors.length], [[], 2]);
  // Random orders: the same answer each time; identical interviews saturate in every order at the base.
  const same = Q.parseCodeLists(Array(8).fill('a, b, c').join('\n')).interviews;
  assert.deepEqual(Q.saturationOrders(same), { times: 1000, met: 1000, median: 4, low: 4, high: 4 });
  const ex = Q.parseCodeLists(Q.CODES_EXAMPLE);
  assert.deepEqual(Q.saturationOrders(ex.interviews), Q.saturationOrders(ex.interviews));
  // Interviews that share nothing never saturate.
  assert.deepEqual(Q.saturationOrders(Q.parseCodeLists('a\nb\nc\nd\ne\nf\ng').interviews), { times: 1000, met: 0, median: null, low: null, high: null });
});

test('the sample: totals, workload and the published ranges', () => {
  const s = Q.samplePlan(Q.PLAN_EXAMPLE);
  assert.deepEqual([s.idi, s.fgd, s.participants], [22, 4, 54]); // 12 + 10 interviews; 4 discussions of 8 people
  assert.equal(s.hours, 22.5); // 22 x 45 min + 4 x 90 min
  assert.deepEqual(s.pages, [338, 675]); // 15 to 30 pages an hour
  assert.equal(s.days, 11.25); // half a day an hour
  assert.equal(texts(s.checks, true).length, 3);
  assert.deepEqual(texts(Q.samplePlan({ rows: [{ name: 'nurses', idi: '6' }] }).checks), ['Nurses: 6 interviews may be too few to reach saturation in this group on its own (studies needed 9 to 17 interviews or 4 to 8 discussions). Information power can justify a smaller number.']);
  assert.match(texts(Q.samplePlan({ rows: [{ idi: '30' }] }).checks)[0], /^Group 1: 30 interviews, more than the 9 to 17/);
  // By approach (Moser and Korstjens 2018): fewer than 10; 20 to 30; 25 to 50.
  assert.equal(texts(Q.samplePlan({ rows: [{ idi: '8' }] }, 'phenomenology').checks, true).length, 1);
  assert.equal(texts(Q.samplePlan({ rows: [{ idi: '10' }] }, 'phenomenology').checks, true).length, 0);
  for (const [n, ok] of [[19, 0], [20, 1], [30, 1], [31, 0]]) assert.equal(texts(Q.samplePlan({ rows: [{ idi: String(n) }] }, 'grounded').checks, true).length, ok, `grounded ${n}`);
  assert.equal(texts(Q.samplePlan({ rows: [{ idi: '21', fgd: '4' }] }, 'ethnography').checks, true).length, 1);
  assert.match(texts(Q.samplePlan({ people: '4', rows: [{ fgd: '4' }] }).checks)[0], /^4 people in a discussion: 6 to 12 is usual/);
  // Entries that are not whole numbers are named, and nothing is added up.
  const bad = Q.samplePlan({ idiMin: 'an hour', rows: [{ name: 'mothers', idi: '1.5' }] });
  assert.deepEqual(bad.errors, ['Length of an interview: enter minutes, from 5 to 480.', 'mothers, interviews: enter a whole number.']);
  assert.equal(bad.hours, undefined);
  for (const junk of [undefined, null, 'x', { rows: 'x' }, { rows: [null, 4, { idi: {} }], people: [] }]) assert.equal(Q.samplePlan(junk).idi, 0);
  // The chance of hearing a view: 1 - 0.8^12.
  assert.ok(Math.abs(Q.heard(12, 0.2) - 0.9312805) < 1e-6);
});

test('the protocol paragraph follows the approach and never claims saturation where it does not fit', () => {
  const plan = Q.samplePlan(Q.PLAN_EXAMPLE);
  const t = Q.approachReport({ approach: 'descriptive', plan, topic: 'why some mothers register late.' });
  assert.match(t, /^This will be a qualitative study using a qualitative descriptive approach to explore why some mothers register late\. Participants will be chosen by maximum variation sampling/);
  assert.match(t, /We plan 22 in-depth interviews and 4 focus group discussions of about 8 people each: 12 interviews with mothers who registered after 12 weeks, 4 discussions with mothers-in-law and 10 interviews with health workers\./);
  assert.match(t, /Sampling will stop at saturation, assessed in each group as Guest and colleagues \(2020\) describe: when 2 further interviews add no more than 5% to the themes of the first 4\. The group discussions will stop when one more adds nothing new\.$/);
  assert.match(Q.approachReport({ approach: 'descriptive', sat: { base: 5, run: 3, threshold: 0 } }), /when 3 further interviews add nothing to the themes of the first 5\.$/);
  assert.match(Q.approachReport({ approach: 'descriptive', plan: Q.samplePlan({ rows: [{ fgd: '5' }] }) }), /Sampling will stop at saturation: when one more discussion adds nothing new\.$/);
  // The rule needs a base and a run in each group.
  assert.deepEqual(Q.ruleChecks(Q.samplePlan({ rows: [{ name: 'nurses', idi: '5' }, { idi: '6' }, { fgd: '4' }] })).map((c) => c.text), ['Nurses: your saturation rule needs at least 6 interviews in this group (a base of 4 and a run of 2).']);
  for (const id of ['phenomenology', 'ethnography', 'case']) assert.doesNotMatch(Q.approachReport({ approach: id, plan }), /saturation/, id);
  assert.match(Q.approachReport({ approach: 'grounded', stop: 'power' }), /theoretical saturation/);
  assert.doesNotMatch(Q.approachReport({ approach: 'descriptive', stop: 'power' }), /saturation/);
  assert.equal(Q.approachReport({}), '');
  // Information power: a direction only, and a sentence once all five are answered.
  const part = Q.infoPower({ aim: 'few', theory: 'many', junk: 1 });
  assert.deepEqual([part.few, part.many, part.sentence, part.missing.length], [1, 1, '', 3]);
  const all = Q.infoPower({ aim: 'few', specificity: 'few', theory: 'many', dialogue: 'few', analysis: 'many' });
  assert.equal(all.sentence, 'The number was judged by information power (Malterud and colleagues 2016): the aim is narrow, the participants all have the experience being studied and the interviews are expected to be rich, which allow a smaller sample; no established theory guides the study and accounts are compared across participants, which ask for a larger one.');
  assert.match(Q.infoPower(Object.fromEntries(Q.INFO_POWER.map((x) => [x.id, 'many']))).sentence, /2016\): the aim is broad, .* which ask for a larger one\.$/);
  // Reflexive thematic analysis with saturation is the one combination flagged.
  assert.equal(Q.clash({ approach: 'descriptive', analysis: 'thematic', coding: 'reflexive' }), true);
  assert.equal(Q.clash({ approach: 'descriptive', analysis: 'thematic', coding: 'reflexive', stop: 'power' }), false);
  assert.equal(Q.clash({ approach: 'descriptive', analysis: 'thematic', coding: 'codebook' }), false);
  assert.equal(Q.clash({ approach: 'phenomenology', analysis: 'thematic', coding: 'reflexive' }), false);
});

test('prompts on wording: each kind is caught, and good questions pass', () => {
  const keys = (q) => Q.questionPrompts(q).map((p) => p.key);
  const cases = {
    'Do you go for check-ups?': ['closed'], "Don't you think the clinic is far?": ['leading'], 'It was hard, right?': ['leading'], 'Do you agree that ASHAs help?': ['leading', 'abbreviation'],
    'What problems did you face?': ['trouble'], 'Which barriers stop women from coming?': ['trouble'], 'Why did you not come?': ['why'], 'How many children do you have?': ['fact'], 'Where do you live?': ['fact'],
    'How did you travel and what did it cost?': ['double'], 'What did you eat? And what did you drink?': ['double'], 'What do you think of the PHC?': ['abbreviation'],
    'Could you tell me about your visit?': [], 'Tell me about the day your child was born.': [], 'How do women here decide where to go?': [], 'What was it like to wait and wait?': [], '': [],
  };
  for (const [q, want] of Object.entries(cases)) assert.deepEqual(keys(q), want, q);
  assert.deepEqual(keys(`How ${'very '.repeat(26)}long is this`), ['long']);
  for (const x of Q.GUIDE_EXAMPLE.questions) assert.deepEqual(keys(x.q), [], x.q);
});

test("the guide: the paper's timetable, and what is missing", () => {
  // Moser and Korstjens (2018): 90 minutes, 15 for introduction and summary, 4 questions, 8 people: 18 minutes a question, about 2 for each person.
  const t = Q.guideTime({ minutes: 90, opening: 15, questions: 4, people: 8 });
  assert.deepEqual([t.left, Math.floor(t.each), Math.round(t.person)], [75, 18, 2]);
  const four = { ...Q.GUIDE_EXAMPLE, kind: 'fgd', minutes: '90', people: '8', questions: Q.GUIDE_EXAMPLE.questions.slice(0, 4) };
  assert.deepEqual(texts(Q.guideChecks(four)), ['90 minutes less 15 for the introduction and summary leaves about 18 minutes for each question, or about 2 minutes for each person on it.']);
  const crowded = Q.guideChecks({ ...four, people: '12', questions: Array(8).fill({ q: 'How is it?', probes: 'x' }) });
  assert.match(texts(crowded, false)[0], /less than a minute for each person on it\. Ask fewer questions, or invite fewer people\.$/);
  assert.equal(texts(Q.guideChecks(Q.GUIDE_EXAMPLE), false).length, 0);
  assert.equal(texts(Q.guideChecks({}), false).length, 3); // opening, key questions, closing
  assert.match(texts(Q.guideChecks({ ...Q.GUIDE_EXAMPLE, questions: Q.GUIDE_EXAMPLE.questions.slice(0, 2) }))[0], /^2 key questions: five to ten are usual/);
  assert.match(texts(Q.guideChecks({ ...Q.GUIDE_EXAMPLE, minutes: 'two' }), false)[0], /^Minutes in all/);
  const b = Q.guideBlocks(four, { title: 'Late registration' }), text = blocksText(b);
  assert.ok(text.includes('1. Tell me about the time you found out that you were pregnant.') && text.includes('• Whom did you tell first?') && text.includes('Number the seats'));
  assert.ok(b.find((x) => /^1\. /.test(x.text)).keep, 'a question stays with its probes');
  assert.ok(!blocksText(Q.guideBlocks(Q.GUIDE_EXAMPLE)).includes('Number the seats'));
  assert.ok(blocksText(Q.guideBlocks({})).includes('[INSERT: the key questions, with probes]'));
});

test('analysis: a paragraph for each method, with only the strategies chosen', () => {
  assert.equal(Q.ANALYSES.find((a) => a.id === 'thematic').steps.length, 6);
  assert.equal(Q.ANALYSES.find((a) => a.id === 'framework').steps.length, 7);
  for (const a of Q.ANALYSES) assert.match(Q.analysisReport({ analysis: a.id }), /We will use [a-z].*, starting while data collection continues\./, a.id);
  const t = Q.analysisReport({ analysis: 'thematic', coding: 'reflexive', trust: { audit: true, member: 'yes', junk: true } });
  assert.match(t, /We will use reflexive thematic analysis in six steps \(Braun and Clarke 2006\)/);
  assert.match(t, /To make the findings trustworthy, a dated record will be kept of decisions on sampling, codes and themes \(audit trail\)\.$/);
  assert.doesNotMatch(Q.analysisReport({ analysis: 'thematic' }), /translated|trustworthy/);
  assert.equal(Q.analysisReport({ analysis: 'none' }), '');
  for (const a of Q.APPROACHES) assert.ok(Q.ANALYSES.some((x) => x.id === a.analysis && (!x.only || x.only === a.id)) && Q.SAMPLING.some((x) => x.id === a.sampling), a.id);
});

test('themes: lines read as typed or pasted, and what to look at again', () => {
  assert.deepEqual(Q.parseCodes('- Distance: how far: by road\nCost\tmoney spent\nWaiting'), [{ code: 'Distance', meaning: 'How far: by road' }, { code: 'Cost', meaning: 'Money spent' }, { code: 'Waiting', meaning: '' }]);
  assert.deepEqual(Q.parseQuotes('"The bus | comes twice." | P07, mother\nIt is far\tP01\nNo code'), [{ quote: 'The bus | comes twice.', who: 'P07, mother' }, { quote: 'It is far', who: 'P01' }, { quote: 'No code', who: '' }]);
  assert.deepEqual(Q.themeChecks(Q.THEMES_EXAMPLE), []);
  const c = Q.themeChecks([{ name: 'Access', codes: 'Distance: far', quotes: 'Dr Patel was kind\nIt is far | P01, mother\nVery far | P01\nFar | P01\nFine | P02' }, { codes: 'distance', meaning: 'x' }]);
  const all = c.map((x) => x.text).join('\n');
  for (const want of [/"Access" names a topic/, /Access: say what the theme means/, /Access: only one code/, /one quotation has no participant code/, /may name someone/, /Theme 2: give it a name/, /The code "distance" is in more than one theme \(Access and Theme 2\)/, /3 of the 5 quotations are from P01/]) assert.match(all, want);
  const t = Q.themeBlocks(Q.THEMES_EXAMPLE).filter((b) => b.kind === 'table');
  assert.equal(t[0].rows.length, 2);
  assert.equal(t[0].rows[0][0].lead, 'Distance and lost wages decide the day');
  assert.equal(t[0].rows[0][2], '"The bus comes twice a day. If I miss it, the day is gone." (P07, mother, 24 years)\n"In the harvest nobody goes anywhere." (P01, mother, 29 years)');
  assert.deepEqual(t[1].rows[0], ['Distance', 'How far the centre is, and how they travel', 'Distance and lost wages decide the day']);
});

test('mixed methods: four designs, the joint display and its checks', () => {
  assert.deepEqual(Q.MIXED.map((d) => d.link), ['Merging', 'Connecting', 'Building', 'Embedding']);
  assert.deepEqual(Q.FIT.map((f) => f.name), ['Confirmation', 'Expansion', 'Discordance']);
  for (const d of Q.MIXED) assert.match(Q.mixedReport({ ...Q.JOINT_EXAMPLE, design: d.id }), /cross-sectional survey of 420 mothers.*in-depth interviews with 12 mothers|in-depth interviews with 12 mothers.*cross-sectional survey of 420 mothers/s, d.id);
  assert.match(Q.mixedReport({ design: 'convergent' }), /Priority: \[INSERT: which strand carries more weight, or both equally\]\.$/);
  assert.equal(Q.mixedReport({ design: 'x' }), '');
  assert.deepEqual(Q.jointChecks(Q.JOINT_EXAMPLE.rows), []);
  const c = Q.jointChecks([{ topic: 'Cost', quan: '40%', qual: 'dear', fit: 'discordance' }, { topic: 'Staff', quan: '10%' }, { quan: 'a', qual: 'b', means: 'c' }]).map((x) => x.text).join('\n');
  for (const want of [/Cost: the two disagree/, /Staff: only the numbers speak to this/, /Row 3: name the topic/, /Row 3: do the two confirm, expand or disagree\?/]) assert.match(c, want);
  assert.match(Q.jointChecks(['a', 'b', 'c'].map((topic) => ({ topic, quan: '1', qual: '2', means: '3', fit: 'confirmation' })))[0].text, /^Every row confirms/);
  const t = Q.mixedBlocks({ ...Q.JOINT_EXAMPLE, where: { g4: 'Results' } }).filter((b) => b.kind === 'table');
  assert.equal(t[0].rows.length, 3);
  assert.equal(t[1].rows.length, 6);
  assert.equal(t[1].rows[3][2], 'Results');
});

test('COREQ has 32 items in its three domains, SRQR 21, GRAMMS 6', () => {
  const by = (xs) => Object.entries(xs.reduce((m, x) => ({ ...m, [x.section]: (m[x.section] || 0) + 1 }), {}));
  assert.deepEqual(by(Q.COREQ), [['Research team and reflexivity', 8], ['Study design', 15], ['Analysis and findings', 9]]);
  assert.deepEqual([1, 9, 13, 17, 22, 24, 29, 32].map((n) => Q.COREQ[n - 1].name), ['Interviewer or facilitator', 'Methodological orientation and theory', 'Non-participation', 'Interview guide', 'Data saturation', 'Number of data coders', 'Quotations presented', 'Clarity of minor themes']);
  assert.equal(Q.SRQR.length, 21);
  assert.deepEqual([1, 5, 9, 15, 17, 19, 21].map((n) => Q.SRQR[n - 1].name), ['Title', 'Qualitative approach and research paradigm', 'Ethical issues pertaining to human subjects', 'Techniques to enhance trustworthiness', 'Links to empirical data', 'Limitations', 'Funding']);
  assert.deepEqual(by(Q.SRQR), [['Title and abstract', 2], ['Introduction', 2], ['Methods', 11], ['Results', 2], ['Discussion', 2], ['Other', 2]]);
  assert.equal(Q.GRAMMS.length, 6);
  assert.equal(new Set([...Q.COREQ, ...Q.SRQR].map((x) => x.id)).size, 53);
  const t = Q.checklistBlocks('coreq', { c12: 'Methods, p 4', c1: 7 }).find((b) => b.kind === 'table');
  assert.equal(t.rows.length, 32);
  assert.deepEqual([t.rows[0][0], t.rows[1][0], t.rows[8][0], t.rows[0][3], t.rows[11][3], t.rows[12][3]], ['Research team and reflexivity', '', 'Study design', '7', 'Methods, p 4', '[INSERT: page or section]']);
});

/** The texts of an SVG that leave it, measured in Arial. */
function outside(svg) {
  const [, W, H] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number), bad = [], plainText = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  for (const m of svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"([^>]*)>([^<]*)<\/text>/g)) {
    const size = Number((m[3].match(/font-size="(\d+)"/) || [])[1] || FONT), w = (textWidth(plainText(m[4])) * size * (/bold/.test(m[3]) ? 1.1 : 1)) / FONT, x = Number(m[1]);
    const left = /middle/.test(m[3]) ? x - w / 2 : /end/.test(m[3]) ? x - w : x;
    if (left < 0 || left + w > W || Number(m[2]) > H || Number(m[2]) < 8) bad.push(m[4]);
  }
  return bad;
}
test('figures: drawn at both widths with nothing outside, and arrowheads of their own', () => {
  const sets = [Q.parseCounts(Q.SATURATION_EXAMPLE).counts, [5, 0, 0, 0, 0, 0], [3], Array.from({ length: 60 }, (_, i) => Math.max(0, 200 - 9 * i)), [900, 800, 700, 600, 0, 0, 0]];
  for (const W of [560, 320]) {
    for (const c of sets) for (const noun of ['theme', 'code']) assert.deepEqual(outside(Q.saturationSvg(c, Q.saturation(c, { noun }), W)), [], `${W}: ${c.slice(0, 5)}`);
    for (const d of Q.MIXED) for (const s of [{}, Q.JOINT_EXAMPLE, { quan: 'x'.repeat(300), qual: 'ମା & <b> '.repeat(40) }]) {
      const svg = Q.mixedSvg({ ...s, design: d.id }, W);
      assert.deepEqual(outside(svg), [], `${W}: ${d.id}`);
      assert.ok(svg.includes(`id="qh${W}"`) && svg.includes(`url(#qh${W})`) && !/<b>/.test(svg));
    }
  }
  assert.equal(Q.saturationSvg([], null), '');
  assert.equal(Q.mixedSvg({ design: 'x' }), '');
});

test('every Word file is written, and odd entries do not break any function', () => {
  const junk = [undefined, null, 'x', 5, [], [null, 3], { rows: 5, questions: 'x', themes: {}, where: 3 }];
  const make = [(x) => Q.guideBlocks(x), (x) => Q.themeBlocks(x), (x) => Q.mixedBlocks(x || undefined), (x) => Q.checklistBlocks('srqr', x), (x) => Q.sampleBlocks(Q.samplePlan(x), 'text')];
  for (const f of make) for (const x of junk) assert.equal(docxBytes(f(x))[0], 0x50);
  for (const x of junk) { Q.guideChecks(x); Q.themeChecks(x); Q.jointChecks(x); Q.infoPower(x); Q.parseCounts(x); Q.parseCodeLists(x); Q.questionPrompts(x); assert.equal(Q.saturation(x).reached, null); }
});
