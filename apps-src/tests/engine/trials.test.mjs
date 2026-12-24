/* Trials and operational research: the CONSORT 2025 checklist as published (Hopewell and colleagues
 * 2025, table 1); participant flow checked by hand-worked arithmetic; the flow diagram's boxes; PRECIS-2's
 * nine domains (Loudon and colleagues 2015); TIDieR's 12 items (Hoffmann and colleagues 2014); Proctor's
 * eight implementation outcomes and the five RE-AIM dimensions. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONSORT2025, consortBlocks, consortFlow, flowReport, flowSvg, PRECIS2, precisSummary, precisSvg, TIDIER, tidierBlocks, tidierCount, PROCTOR, REAIM, indicatorChecks, indicatorBlocks, outcomeName, HYBRIDS, hybridReport, FLOW_EXAMPLE, PRECIS_EXAMPLE, TIDIER_EXAMPLE, INDICATOR_EXAMPLE } from '../../engine/trials.js';
import { docxBytes, blocksText } from '../../engine/docx.js';

test('the CONSORT 2025 checklist: 30 items, 42 rows, in the published order', () => {
  assert.equal(CONSORT2025.length, 42);
  const items = CONSORT2025.map((c) => c.item);
  assert.deepEqual(items, ['1a', '1b', '2', '3', '4', '5a', '5b', '6', '7', '8', '9', '10', '11', '12a', '12b', '13', '14', '15', '16a', '16b', '17a', '17b', '18', '19', '20a', '20b', '21a', '21b', '21c', '21d', '22a', '22b', '23a', '23b', '24a', '24b', '25', '26', '27', '28', '29', '30']);
  assert.equal(new Set(items.map((x) => parseInt(x, 10))).size, 30);
  assert.deepEqual([...new Set(CONSORT2025.map((c) => c.section))], ['Title and abstract', 'Open science', 'Introduction', 'Methods', 'Results', 'Discussion']);
  assert.equal(CONSORT2025.find((c) => c.item === '22a').text, 'For each group, the numbers of participants who were randomly assigned, received intended intervention, and were analysed for the primary outcome');
  assert.equal(CONSORT2025.find((c) => c.item === '21c').text, 'How missing data were handled in the analysis');
  const blocks = consortBlocks({ '1a': 'Title', '22a': 'Fig 1' }, 'SMS reminders for IFA');
  const t = blocks.find((b) => b.kind === 'table');
  assert.equal(t.rows.length, 42);
  assert.deepEqual(t.rows[0], ['Title and abstract', 'Title and structured abstract', '1a', 'Identification as a randomised trial', 'Title']);
  assert.equal(t.rows[1][0], '');
  assert.equal(t.rows[2][0], 'Open science');
  assert.equal(t.rows[3][4], '[INSERT: page or section]');
  assert.equal(docxBytes(blocks)[0], 0x50);
});

const EX = {
  assessed: '412', notEligible: '38', declined: '14', otherReasons: '4', otherWhy: 'moved away', randomised: '356',
  arms: [
    { name: 'SMS reminders', allocated: '178', received: '172', notReceived: '6', notReceivedWhy: 'phone not working', lost: '9', lostWhy: 'migrated 6, withdrew 3', discontinued: '4', discontinuedWhy: 'side effects', analysed: '169', excluded: '0' },
    { name: 'Usual care', allocated: '178', received: '178', notReceived: '0', lost: '11', lostWhy: 'migrated 7, withdrew 4', discontinued: '0', analysed: '167', excluded: '0' },
  ],
};

test('participant flow: every participant accounted for, worked by hand', () => {
  const r = consortFlow(EX);
  assert.deepEqual(r.errors, []);
  assert.equal(r.excludedTotal, 56); // 38 + 14 + 4
  assert.ok(r.checks.every((c) => c.ok !== false), JSON.stringify(r.checks));
  assert.ok(r.checks.some((c) => c.text === 'Everyone assessed is accounted for: 412 assessed, 56 excluded, 356 randomised.'));
  assert.ok(r.checks.some((c) => c.text === 'SMS reminders: all 178 allocated are accounted for (169 analysed, 9 lost to follow-up).'));
  // 412 - 56 = 356 randomised; 178 + 178 = 356; SMS 169 + 9 = 178; usual care 167 + 11 = 178.
  const rep = flowReport(r);
  assert.match(rep, /^Of 412 people assessed for eligibility, 56 were excluded \(38 did not meet the inclusion criteria, 14 declined to participate and 4 for other reasons: moved away\), and 356 were randomised: 178 to SMS reminders and 178 to Usual care\./);
  assert.match(rep, /In the SMS reminders group, 172 received the allocated intervention, 6 did not \(phone not working\), 9 were lost to follow-up \(migrated 6, withdrew 3\) and 4 discontinued the intervention \(side effects\); 169 were analysed for the primary outcome\./);
  assert.match(rep, /In the Usual care group, 178 received the allocated intervention and 11 were lost to follow-up \(migrated 7, withdrew 4\); 167 were analysed for the primary outcome\.$/);
});

test('participant flow: mismatches, missing reasons and bad entries are flagged', () => {
  const bad = consortFlow({ ...EX, randomised: '350', arms: [{ ...EX.arms[0], received: '170', lostWhy: '' }, { ...EX.arms[1], analysed: '160' }] });
  const no = bad.checks.filter((c) => c.ok === false).map((c) => c.text);
  assert.ok(no.includes('412 assessed less 56 excluded is 356, but 350 were randomised: check the counts.'));
  assert.ok(no.includes('350 were randomised, but the groups add up to 356.'));
  assert.ok(no.includes('SMS reminders: 170 received and 6 did not receive the intervention, which is not the 178 allocated.'));
  assert.ok(no.includes('SMS reminders: give the reasons for the 9 lost to follow-up (item 22b).'));
  assert.ok(no.includes('Usual care: 7 of the 178 allocated are not accounted for: analysed, lost to follow-up, or excluded from analysis?'));
  const imputed = consortFlow({ ...EX, arms: [{ ...EX.arms[0], analysed: '178' }, EX.arms[1]] });
  assert.ok(imputed.checks.some((c) => c.ok === undefined && /item 21c/.test(c.text)));
  assert.ok(consortFlow({ ...EX, assessed: '41.5' }).errors[0].startsWith('Assessed for eligibility: enter a whole number'));
  assert.ok(consortFlow({ ...EX, arms: [EX.arms[0]] }).errors.includes('A trial has at least two groups.'));
  assert.ok(consortFlow({ ...EX, arms: [{ ...EX.arms[0], lost: 'x' }, EX.arms[1]] }).errors.includes('SMS reminders, lost to follow-up: enter a whole number.'));
  // Blank counts become placeholders in the sentence.
  assert.match(flowReport(consortFlow({ arms: [{}, {}] })), /^Of \[INSERT\] people assessed/);
});

test('cluster trials count clusters at every stage (cluster extension, items 13a, 13b and 16)', () => {
  const withClusters = (p, q, top = {}) => ({ ...EX, cluster: true, clustersAssessed: '26', clustersRandomised: '24', ...top, arms: [{ ...EX.arms[0], clustersAllocated: '12', clustersReceived: '12', clustersLost: '0', clustersAnalysed: '12', ...p }, { ...EX.arms[1], clustersAllocated: '12', clustersReceived: '12', clustersLost: '1', clustersAnalysed: '11', ...q }] });
  const good = consortFlow(withClusters({}, {}));
  assert.ok(good.checks.every((c) => c.ok !== false), JSON.stringify(good.checks));
  const rep = flowReport(good);
  assert.match(rep, /^Of 412 people in 26 clusters assessed for eligibility, 56 were excluded .* and 356 in 24 clusters were randomised: 178 in 12 clusters to SMS reminders and 178 in 12 clusters to Usual care\./);
  assert.match(rep, /In the Usual care group, 178 in 12 clusters received the allocated intervention and 11, with 1 whole cluster, were lost to follow-up \(migrated 7, withdrew 4\); 167 in 11 clusters were analysed for the primary outcome\.$/);
  const words = [...flowSvg(good).matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join(' ').replace(/\u00a0/g, ' ');
  for (const t of ['Assessed for eligibility: 26 clusters (n = 412)', 'Randomised: 24 clusters (n = 356)', 'Allocated to SMS reminders: 12 clusters (n = 178)', 'Lost to follow-up: 1 cluster (n = 11)', 'Analysed: 11 clusters (n = 167)']) assert.ok(words.includes(t), `${t} | ${words}`);
  const no = (f) => consortFlow(f).checks.filter((c) => c.ok === false).map((c) => c.text);
  assert.ok(no(withClusters({ clustersAnalysed: '13' }, {})).includes('SMS reminders: more clusters analysed (13) than allocated (12).'));
  assert.ok(no(withClusters({}, { clustersLost: '0' })).includes('Usual care: 1 of the 12 clusters allocated is not accounted for: analysed or lost?'));
  assert.ok(no(withClusters({}, { clustersLost: '2' })).includes('Usual care: clusters analysed and lost add up to more than the 12 allocated.'));
  assert.ok(no(withClusters({}, {}, { clustersRandomised: '25' })).includes('25 clusters were randomised, but the groups add up to 24.'));
  assert.ok(no(withClusters({ clustersReceived: '14' }, {})).includes('SMS reminders: more clusters received the intervention (14) than were allocated (12).'));
  assert.ok(consortFlow(withClusters({ clustersLost: 'one' }, {})).errors.includes('SMS reminders, clusters lost: enter a whole number.'));
  // With the cluster switch off, cluster counts are neither read nor shown.
  const off = consortFlow({ ...withClusters({ clustersLost: 'one' }, {}), cluster: false });
  assert.deepEqual(off.errors, []);
  assert.ok(!/cluster/.test(flowReport(off)) && !/cluster/.test(flowSvg(off)));
});

test('the flow diagram has a box for each stage and group, and escapes text', () => {
  const svg = flowSvg(consortFlow({ ...EX, arms: [{ ...EX.arms[0], name: 'SMS <reminders> & calls' }, EX.arms[1]] }));
  assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.equal((svg.match(/<rect x=/g) || []).length, 4 + 3 + 3 * 2); // 4 stage bands; assessed, excluded, randomised; 3 boxes per group
  const words = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join(' ').replace(/\u00a0/g, ' ');
  assert.ok(!/\(n =$/m.test([...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1].replace(/\u00a0/g, ' ')).join('\n')), 'a count is never split from its brackets');
  for (const s of ['Enrolment', 'Allocation', 'Follow-up', 'Analysis', 'Assessed for eligibility (n = 412)', 'Excluded (n = 56)', 'Randomised (n = 356)', 'Analysed (n = 169)', 'Lost to follow-up (n = 9): migrated 6, withdrew 3']) assert.ok(words.includes(s), s);
  assert.ok(words.includes('SMS &lt;reminders&gt; &amp; calls'));
  assert.ok(!svg.includes('<reminders>'));
  assert.equal(flowSvg(consortFlow({ arms: [{}] })), '');
  const four = flowSvg(consortFlow({ arms: [{}, {}, {}, {}] }));
  assert.equal((four.match(/<rect x=/g) || []).length, 4 + 3 + 3 * 4);
});

test('PRECIS-2: nine domains scored 1 to 5, a sentence and a wheel', () => {
  assert.deepEqual(PRECIS2.map((d) => d.name), ['Eligibility', 'Recruitment', 'Setting', 'Organisation', 'Flexibility (delivery)', 'Flexibility (adherence)', 'Follow-up', 'Primary outcome', 'Primary analysis']);
  const sc = { eligibility: 5, recruitment: 4, setting: 5, organisation: 4, delivery: 3, adherence: 4, followup: 2, outcome: 5, analysis: 5 };
  const s = precisSummary(sc);
  assert.deepEqual([s.scored, s.pragmatic, s.explanatory, s.middle], [9, 7, 1, 1]);
  assert.equal(s.lean, 'towards the pragmatic end');
  assert.match(s.sentence, /eligibility 5, recruitment 4, setting 5, organisation 4, flexibility \(delivery\) 3, flexibility \(adherence\) 4, follow-up 2, primary outcome 5, primary analysis 5\. 7 of the 9 domains scored sat at the pragmatic end/);
  const part = precisSummary({ eligibility: 2, recruitment: '1', setting: 9 });
  assert.deepEqual([part.scored, part.explanatory, part.missing.length], [2, 2, 7]);
  assert.equal(precisSummary({}).sentence, '');
  const svg = precisSvg(sc);
  assert.equal((svg.match(/<circle cx="220" cy="184"/g) || []).length, 5);
  assert.ok(svg.includes('<polygon'));
  assert.equal((svg.match(/<circle cx="[\d.]+" cy="[\d.]+" r="4"/g) || []).length, 9);
  assert.ok(!precisSvg({ eligibility: 3 }).includes('<polygon'));
  assert.ok(consortFlow({ ...FLOW_EXAMPLE }).checks.some((c) => c.text.startsWith('Usual care: all 178')), 'checks start with a capital');
  assert.match(flowReport(consortFlow(FLOW_EXAMPLE)), /and 178 to usual care\./);
});

test('TIDieR: 12 items; in a protocol, items 10 and 12 wait for the end of the study', () => {
  assert.deepEqual(TIDIER.map((t) => t.name), ['Brief name', 'Why', 'What (materials)', 'What (procedure)', 'Who provided', 'How', 'Where', 'When and how much', 'Tailoring', 'Modifications', 'How well (planned)', 'How well (actual)']);
  const f = { name: 'SMS reminders', why: 'Forgetting is the commonest reason for missed tablets.' };
  const b = tidierBlocks(f);
  assert.equal(b[0].text, 'Intervention Description (TIDieR): SMS reminders');
  const text = blocksText(b);
  assert.match(text, /10\. Modifications\n\nTo be reported at the end of the study\./);
  assert.match(text, /3\. What \(materials\)\n\n\[INSERT: physical or informational materials/);
  assert.match(blocksText(tidierBlocks(f, { stage: 'report' })), /10\. Modifications\n\n\[INSERT: if it was modified/);
  assert.deepEqual(tidierCount(f), { done: 2, due: 10 });
  assert.deepEqual(tidierCount(f, 'report'), { done: 2, due: 12 });
});

test('implementation outcomes: Proctor 2011 and RE-AIM 2019, and indicator checks', () => {
  assert.deepEqual(PROCTOR.map((p) => p.name), ['Acceptability', 'Adoption', 'Appropriateness', 'Feasibility', 'Fidelity', 'Implementation cost', 'Penetration', 'Sustainability']);
  assert.deepEqual(REAIM.map((p) => p.name), ['Reach', 'Effectiveness', 'Adoption', 'Implementation', 'Maintenance']);
  const c = indicatorChecks([
    { indicator: 'Share of notified patients with a drug susceptibility test', numerator: 'Tested', denominator: 'Notified', source: 'Nikshay', when: 'Quarterly' },
    { indicator: 'Staff trained', numerator: 'Trained', source: '', when: '' },
    { indicator: '', numerator: 'x' },
    {},
  ]);
  assert.deepEqual(c.map((x) => x.text), ['Row 2: a proportion needs both a numerator and a denominator.', 'Row 2: say where the data come from (a register, a portal such as Nikshay or HMIS, a survey, observation).', 'Row 2: say when it is measured.', 'Row 3: name the indicator.']);
});

test('the evaluation plan: hybrid types (Curran 2012), the indicator table, and the examples', () => {
  assert.deepEqual(HYBRIDS.map((h) => h.id), ['type1', 'type2', 'type3', 'programme']);
  for (const h of HYBRIDS) { assert.ok(h.primary && h.unit && h.compare && h.methods && h.when.length >= 2, h.id); assert.match(hybridReport(h.id), /\[INSERT: /); }
  assert.match(hybridReport('type2'), /two primary aims/);
  assert.match(hybridReport('programme'), /No intervention will be assigned/);
  assert.equal(hybridReport('x'), '');
  assert.equal(outcomeName({ framework: 'reaim', outcome: 'reach' }), 'Reach (RE-AIM)');
  assert.equal(outcomeName({ framework: 'proctor', outcome: 'cost' }), 'Implementation cost (Proctor)');
  assert.equal(outcomeName({ framework: 'proctor', outcome: 'reach' }), '');
  const blocks = indicatorBlocks([...INDICATOR_EXAMPLE, { indicator: '  ' }, { indicator: 'New', numerator: 'a' }], { hybrid: 'type3', title: 'Camps' });
  const t = blocks.find((b) => b.kind === 'table');
  assert.equal(t.rows.length, INDICATOR_EXAMPLE.length + 1);
  assert.deepEqual(t.rows[0], ['Reach (RE-AIM)', 'Eligible villagers screened for TB', 'Numerator: People aged 15 years or more screened\nDenominator: People aged 15 years or more on the village list', 'Screening register and village list', 'Monthly']);
  assert.equal(t.rows[3][2], 'Not a proportion');
  assert.deepEqual(t.rows[6], ['[INSERT: outcome]', 'New', 'Numerator: a\nDenominator: [INSERT]', '[INSERT: source]', '[INSERT: time]']);
  assert.equal(docxBytes(blocks)[0], 0x50);
  // The examples pass their own checks.
  assert.deepEqual(indicatorChecks(INDICATOR_EXAMPLE), []);
  for (const cluster of [false, true]) assert.ok(consortFlow({ ...FLOW_EXAMPLE, cluster }).checks.every((c) => c.ok === true));
  assert.equal(precisSummary(PRECIS_EXAMPLE).scored, 9);
  assert.deepEqual(tidierCount(TIDIER_EXAMPLE), { done: 8, due: 10 }); // 'why' and 'where' keep an [INSERT]
});
