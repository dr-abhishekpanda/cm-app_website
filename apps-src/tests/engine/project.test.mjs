/* Field work, timeline and budget. Amounts in words are compared with num2words (en_IN), team-days with a
 * diary kept day by day, and budgets with exact fractions (tools/refgen/project_ref.py). The formulas of the
 * workbook are worked out by LibreOffice where it is installed, from a file whose stored sums are wrong. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as P from '../../engine/project.js';
import { xlsxBytes, colName, ref, sheetName } from '../../engine/xlsx.js';
import { blocksText, docxBytes } from '../../engine/docx.js';
import { xlsformSheets } from '../../engine/codebook.js';
import { loadRef } from './helpers.mjs';

const REF = loadRef('project.json'), said = (checks) => checks.filter((x) => !x.ok).map((x) => x.text).join(' | ');
const VISIT = { mode: 'visit', n: 385, nr: 10, places: 30, teams: 2, workers: 2, perDay: 8, days: 20, lost: 10, follow: 0, within: NaN };
const CLINIC = { mode: 'clinic', n: 385, sites: 2, eligible: 40, agree: 50, follow: 6, within: NaN };
const has = (cmd) => spawnSync(cmd, ['--version'], { encoding: 'utf8' }).status === 0;

test('team-days agree with a diary kept day by day', () => {
  for (const r of REF.fields) {
    const p = P.fieldPlan({ mode: 'visit', n: r.n, nr: r.nr, places: r.places || NaN, teams: 1, workers: r.workers, perDay: r.per_day, days: 20, lost: r.lost, follow: 0, within: NaN });
    assert.deepEqual([p.approach, p.clean, p.teamDays], [r.approach, r.clean, r.team_days], JSON.stringify(r));
  }
});

test('months, teams needed and the sentence', () => {
  const p = P.fieldPlan({ ...VISIT, within: 0.5 });
  assert.deepEqual([p.approach, p.daysPerPlace, p.teamDays, p.personDays, p.months, p.needed], [428, 1, 34, 68, 0.85, 4]);
  for (const within of [0.3, 1, 2.5]) { const k = P.fieldPlan({ ...VISIT, within }).needed; assert.ok(P.fieldPlan({ ...VISIT, teams: k }).months <= within && (k === 1 || P.fieldPlan({ ...VISIT, teams: k - 1 }).months > within)); }
  assert.equal(P.fieldText(p, VISIT), 'To study 385 people, we will approach 428, allowing 10% for absence and refusal, and 10% of working days for rain, festivals and repeat visits. Two teams of 2 field workers, each seeing 8 people a day in 30 places (1 day in each), need 34 team-days: 0.9 months at 20 working days a month.');
  assert.ok(P.fieldText(P.fieldPlan({ ...VISIT, teams: 1, workers: 1, nr: 0, lost: 0, places: NaN }), { ...VISIT, teams: 1, workers: 1, nr: 0, lost: 0 }).startsWith('To study 385 people, we will approach 385. One team of 1 field worker, each seeing 8 people a day, needs 49 team-days: 2.5 months'));
  // A plan must not promise less than it takes: tenths are rounded up.
  assert.deepEqual([0.85, 9.625, 2, 2.0000000001, 0.01].map(P.tenth), ['0.9', '9.7', '2', '2', '0.1']);
  const c = P.fieldPlan({ ...CLINIC, within: 6 });
  assert.deepEqual([c.perMonth, c.months, c.total, c.asked, c.needed], [40, 9.625, 15.625, 770, 4]);
  assert.equal(P.fieldText(c, CLINIC), 'We expect 40 eligible patients a month at each of 2 sites, of whom 50% may agree: 40 participants a month. The sample of 385 would be reached in 9.7 months. With 6 months of follow-up after the last participant enters, data collection ends after 15.7 months.');
  // Fields that are blank or impossible give no result, and say what to type.
  for (const bad of [{ n: NaN }, { n: 0 }, { n: 12.5 }, { nr: 95 }, { places: -1 }, { teams: 0 }, { perDay: 0 }, { days: 40 }, { lost: 100 }]) assert.deepEqual(P.fieldPlan({ ...VISIT, ...bad }), { missing: true }, JSON.stringify(bad));
  assert.ok(P.fieldError('days', 40).includes('1 to 31') && P.fieldError('places', NaN, { optional: true }) === '' && P.fieldError('n', 385) === '');
  assert.ok(P.fieldPlan({ ...VISIT, places: 1000 }).places <= 428); // no more places than people
});

test('the first draft of every kind of study keeps the order that ethics asks for', () => {
  for (const [type] of P.STARTS) for (const collect of [0.2, 1, 3, 11.4]) for (const follow of [0, 6]) {
    const raw = P.draftTasks(type, { collect, follow }), { tasks, bad, length } = P.readTasks(raw), unit = type === 'short' ? 'weeks' : 'months';
    assert.ok(tasks.length >= 5 && !bad.length && length <= 60, type);
    const no = said(P.timelineChecks(tasks, { unit, need: type === 'short' || type === 'review' ? null : collect, trial: type === 'trial', review: type === 'review', open: type === 'qualitative' }));
    assert.equal(no, type === 'short' ? 'Ethics approval is not in the plan. It must be in hand before week 1.' : '', `${type} ${collect} ${follow}: ${no}`);
    assert.ok(P.timelineText(tasks, { unit }).startsWith(`The project will take ${length} ${unit}`));
  }
  assert.equal(P.readTasks(P.draftTasks('trial', { collect: 3, follow: 6 })).tasks.find((t) => t.kind === 'follow').n, 9); // from the first participant to the last visit of the last one
});

test('what may not come before what', () => {
  const base = P.draftTasks('trial', { collect: 4, follow: 2 }), but = (kind, patch, o = {}) => said(P.timelineChecks(P.readTasks(base.map((t) => (t.kind === kind ? { ...t, ...patch } : t))).tasks, { trial: true, need: 4, ...o })), without = (kind, o = {}) => said(P.timelineChecks(P.readTasks(base.filter((t) => t.kind !== kind)).tasks, { trial: true, ...o }));
  assert.equal(but('x', {}), '');
  assert.ok(but('collect', { from: 3 }).includes('Enrolment begins in month 3, but ethics approval ends in month 4. Nobody may be enrolled before the approval.'));
  assert.ok(but('registry', { from: 6 }).includes('Enrolment begins in month 6, before the registration is complete in month 6.'));
  assert.ok(but('collect', { n: 2 }).includes('Data collection has 2 months; the field work needs 4.'));
  assert.ok(but('analysis', { from: 8 }).includes('The analysis begins before the last participant has been seen.'));
  assert.ok(but('write', { from: 5, n: 1 }).includes('The report ends before the data do.'));
  assert.ok(without('registry').includes('Registration in CTRI is not in the plan.') && without('ethics').includes('Ethics approval is not in the plan.') && without('pilot').includes('no pilot') && without('analysis').includes('no time for the analysis') && without('write').includes('no time to write'));
  const { length } = P.readTasks(base);
  assert.ok(but('x', {}, { period: length - 2 }).includes(`The activities take ${length} months, and the grant allows ${length - 2}.`) && but('x', {}, { period: length }).includes('No month is left in reserve.'));
  assert.ok(P.timelineChecks(P.readTasks(base).tasks, { trial: true, period: length + 3 }).some((x) => x.ok && x.text === `3 months of the ${length + 3} are in reserve.`));
  assert.deepEqual(P.timelineChecks([], {}), []);
});

test('field work in the monsoon is seen, and the dry starts are found', () => {
  const tasks = P.readTasks(P.draftTasks('visit', { collect: 3 })).tasks; // pilot in month 5, visits in months 6 to 8
  assert.ok(said(P.timelineChecks(tasks, { start: '2027-01-01' })).includes('Field work falls in the monsoon (June, July and August).'));
  assert.ok(!said(P.timelineChecks(tasks, { start: '2027-06-01' })).includes('monsoon') && !said(P.timelineChecks(tasks, {})).includes('monsoon'));
  const dry = P.dryStarts(tasks); // months 5 to 8 of the project must lie in October to May
  assert.deepEqual(dry, [0, 5, 6, 7, 8, 9].filter((m) => [4, 5, 6, 7].every((k) => { const x = (m + k) % 12; return x <= 4 || x >= 9; })));
  assert.deepEqual(dry, [5, 6, 7, 8, 9]);
  assert.deepEqual(P.dryStarts(P.readTasks(P.draftTasks('visit', { collect: 9 })).tasks), []);
  assert.ok(said(P.timelineChecks(P.readTasks(P.draftTasks('visit', { collect: 9 })).tasks, { start: '2027-01-01' })).includes('No starting month avoids it'));
  assert.equal(P.monthOfPeriod('2027-01-31', 1, 'months'), 1); // a month after 31 January is in February
  assert.equal(P.monthOfPeriod('2027-01-28', 1, 'weeks'), 1);
  assert.equal(P.monthOfPeriod('x', 1, 'weeks'), null);
});

test('the figure and the editable table show the same months', () => {
  for (const [type, collect] of [['visit', 3], ['trial', 14], ['short', 4], ['review', 1]]) for (const W of [720, 320]) {
    const { tasks, length } = P.readTasks(P.draftTasks(type, { collect, follow: type === 'trial' ? 24 : 0 })), heads = Array.from({ length }, (_, j) => ({ short: String(j + 1), group: j < 12 ? 'Year 1' : 'Year 2' })), svg = P.ganttSvg({ tasks, heads, wet: heads.map((_, j) => j % 12 > 7) }, W);
    assert.equal(svg.split('height="14" fill=').length - 1, tasks.length);
    const xs = [...svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[3])]);
    assert.ok(xs.every(([x, w]) => x >= 0 && x + w <= W + 0.2) && !/NaN|undefined/.test(svg), `${type} ${W}`);
    const t = P.ganttTable(tasks, heads);
    assert.equal(t.step, length > 26 ? 3 : 1);
    tasks.forEach((x, i) => t.rows[i].slice(1).forEach((c, k) => { const from = k * t.step + 1, on = Array.from({ length: t.step }, (_, j) => from + j).some((m) => m >= x.from && m <= x.from + x.n - 1); assert.equal(!!c.fill, on, `${type} ${x.name} ${from}`); }));
    const words = blocksText(P.timelineBlocks({ title: 'T', tasks, heads, unit: 'months', text: 'Text.' }));
    assert.ok(words.includes(t.step === 3 ? 'Each column stands for three months.' : 'Each column stands for one month') && !/undefined|\(\)| \./.test(words));
  }
  assert.ok(!P.ganttSvg({ tasks: P.readTasks([{ name: '<b>&"', from: 1, n: 1 }]).tasks, heads: [{ short: '1' }] }).includes('<b>'));
});

test('rupees in words agree with num2words', () => {
  for (const [n, w] of REF.words) assert.equal(P.inWords(n), w, String(n));
  assert.equal(P.rupeesInWords(1501943), 'Rupees fifteen lakh one thousand nine hundred and forty-three only');
  for (const bad of [-1, 1.5, NaN, 1e15]) assert.equal(P.inWords(bad), '');
});

test('budgets agree with exact fractions, year by year', () => {
  for (const { budget, want } of REF.budgets) {
    const b = P.readBudget({ ...budget, lines: budget.lines.map((l) => ({ ...l, rate: String(l.rate), n: String(l.n), qty: l.qty.map(String), why: 'x' })), rise: String(budget.rise), cont: String(budget.cont), over: String(budget.over) }), t = P.budgetTotals(b);
    assert.deepEqual(t.lines.map((l) => l.amounts), want.lines);
    assert.deepEqual(Object.fromEntries(t.heads.map((h) => [h.id, h.amounts])), Object.fromEntries(P.HEADS.filter(([id]) => want.heads[id]).map(([id]) => [id, want.heads[id]])));
    assert.deepEqual([t.direct, t.cont, t.over, t.total, t.grand], [want.direct, want.cont, want.over, want.total, want.grand]);
  }
});

const LINES = [
  { head: 'staff', item: 'Field investigators', rate: '20,000', n: '4', qty: ['6', '2'], why: 'They visit 60 villages' },
  { head: 'recurring', item: 'Kits', unit: 'test', rate: '85.50', qty: ['1200', ''], why: 'One for each girl.' },
  { head: 'travel', item: 'Vehicle', unit: 'day', rate: '\u20b9 2,500', qty: ['100', '12'], why: 'x' },
  { head: 'equipment', item: 'Photometer', unit: 'piece', rate: '45000', qty: ['1', ''], why: 'x' },
];

test('how each line adds up, the table and the file', () => {
  const b = P.readBudget({ years: 2, lines: LINES, rise: '5', cont: '5', over: '10', base: 'noequip' }), t = P.budgetTotals(b), say = (l) => P.lineSum(l, b).replace(/\u00a0/g, ' ');
  assert.equal(say(t.lines[0]), '\u20b9 20,000 a month \u00d7 4 people \u00d7 8 months (year 1: 6; year 2: 2), with a rise of 5% a year = \u20b9 6,48,000');
  assert.equal(say(t.lines[1]), '\u20b9 85.50 a test \u00d7 1,200 tests (in year 1) = \u20b9 1,02,600');
  assert.equal(say(t.lines[2]), '\u20b9 2,500 a day \u00d7 112 days (year 1: 100; year 2: 12) = \u20b9 2,80,000');
  const T = P.budgetTable(b, t);
  assert.deepEqual(T.columns, ['Head', 'Year 1 (\u20b9)', 'Year 2 (\u20b9)', 'Total (\u20b9)']);
  assert.deepEqual(T.rows.map((r) => r[0]), ['Staff', 'Recurring costs', 'Travel', 'Equipment', 'Contingency, 5%', 'Overheads, 10% without equipment', 'Total']);
  const num = (s) => Number(s.replace(/,/g, '')), last = T.rows[T.rows.length - 1];
  for (const k of [1, 2, 3]) assert.equal(T.rows.slice(0, -1).reduce((a, r) => a + num(r[k]), 0), num(last[k]));
  const w = blocksText(P.budgetBlocks(b, t, { title: 'T' }));
  for (const l of t.lines) assert.ok(w.includes(`${l.item}: ${P.lineSum(l, b)}.`), l.item);
  assert.ok(w.includes('They visit 60 villages.') && w.includes('One for each girl.') && !w.includes('girl..') && w.includes('Recurring Costs: ') && docxBytes(P.budgetBlocks(b, t)).length > 3000);
  assert.ok(P.budgetText(b, t).includes('over 2 years: ') && P.budgetText(P.readBudget({ lines: LINES }), P.budgetTotals(P.readBudget({ lines: LINES }))).includes(' in one year: '));
});

test('what a funder will ask about the budget', () => {
  const no = (b, o) => { const x = P.readBudget({ years: 2, lines: LINES, over: '10', ...b }); return said(P.budgetChecks(x, P.budgetTotals(x), o)).replace(/\u00a0/g, ' '); };
  assert.equal(no({}), '');
  assert.ok(no({ ceiling: '10,00,000' }).startsWith('The total is \u20b9 ') && no({ ceiling: '10,00,000' }).includes('above the ceiling of \u20b9 10,00,000.'));
  assert.ok(no({ lines: [...LINES, { head: 'travel', item: 'Fares', qty: ['3'] }] }).includes('Fares: a price or a number is still missing, so it counts as nothing.') && no({ lines: [...LINES, { head: 'travel', item: 'Fares', rate: '9', qty: ['3'] }] }).includes('Fares: say why it is needed.'));
  assert.ok(no({ over: '' }).includes('No overheads.'));
  assert.ok(no({ lines: LINES.map((l) => (l.head === 'staff' ? { ...l, qty: ['14', ''] } : l)) }).includes('more than 12 months of pay in one year'));
  assert.ok(no({}, { months: 6 }).includes('paid for longer than the 6 months') && no({}, { months: 30 }).includes('The timeline lasts 30 months, longer than the 2 years') && no({}, { months: 20, collect: 10 }).includes('paid for fewer months than data collection lasts (10)'));
  assert.ok(no({ lines: LINES.filter((l) => l.head !== 'travel') }, { visits: true }).includes('nothing is planned for travel'));
  assert.ok(no({}, { trial: true }).includes('compensation for research-related injury (ICMR 2017)') && !no({ lines: [...LINES, { head: 'recurring', item: 'Insurance of participants', unit: '', rate: '1', qty: ['1'], why: 'x' }] }, { trial: true }).includes('injury'));
  assert.ok(no({ lines: [...LINES, { head: 'staff', item: 'Co-investigator', rate: '1', n: '1', qty: ['1'], why: 'x' }] }).includes('do not pay salaries to investigators') && no({ lines: [...LINES, { head: 'travel', item: 'International conference', unit: 'trip', rate: '1', qty: ['1'], why: 'x' }] }).includes('foreign travel'));
  assert.ok(no({ lines: [...LINES, { head: 'equipment', item: 'HPLC', unit: 'piece', rate: '3000000', qty: ['1'], why: 'x' }] }).includes('Equipment takes '));
  assert.deepEqual(P.budgetChecks(P.readBudget({}), P.budgetTotals(P.readBudget({})), {}), []);
});

test('the first list takes its numbers from the field work and the timeline, and no prices', () => {
  const q = { ...VISIT, n: 1200, places: 60, perDay: 5, lost: 15 }, field = P.fieldPlan(q), tasks = P.readTasks(P.draftTasks('visit', { collect: 9 })).tasks, lines = P.draftLines({ field, q, tasks, years: 2 }), of = (re) => lines.find((l) => re.test(l.item)), total = (l) => l.qty.reduce((a, x) => a + Number(x || 0), 0);
  assert.ok(lines.every((l) => l.rate === '' && l.why === ''));
  assert.deepEqual([of(/Field investigators/).n, of(/Field investigators/).qty], ['4', ['9', '2']]); // months 4 to 14
  assert.equal(total(of(/Vehicle/)), field.teamDays);
  assert.equal(total(of(/allowance/)), field.personDays);
  assert.equal(total(of(/Printing/)), field.approach);
  assert.equal(total(of(/Kits/)), 1200);
  assert.ok(P.draftLines({ trial: true }).some((l) => /injury/.test(l.item)) && P.draftLines().length >= 6);
  assert.deepEqual(P.monthsByYear(4, 11, 2), [9, 2]);
  assert.deepEqual(P.monthsByYear(13, 3, 3), [0, 3, 0]);
});

test('damaged values are read as empty', () => {
  for (const junk of [null, 7, 'x', [], { lines: 'x' }, { years: 99, lines: [null, 5, { head: 'constructor', item: {}, rate: [], n: {}, qty: 'x' }], names: [1], rise: 'x', over: {}, base: 7 }]) { const b = P.readBudget(junk), t = P.budgetTotals(b); assert.ok(t.grand === 0 && [1, 2, 3, 4, 5].includes(b.years)); assert.ok(!/undefined|\[object|NaN/.test(blocksText(P.budgetBlocks(b, t)))); }
  assert.deepEqual(P.readTasks([null, 3, { name: 5, from: 'x', n: {} }, { name: 'A', from: '2', n: '3', kind: 'constructor' }, { name: 'B', from: 1, n: 500 }]).tasks.map((t) => [t.i, t.name, t.from, t.n, t.kind]), [[1, 'A', 2, 3, 'other']]);
});

/* ---------------------------------------------------------- workbooks --- */

const dec = new TextDecoder();
/** The parts of a stored zip: { name: text }. */
function parts(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), out = {};
  for (let i = 0; i + 4 <= bytes.length && v.getUint32(i, true) === 0x04034b50;) { const size = v.getUint32(i + 18, true), n = v.getUint16(i + 26, true), x = v.getUint16(i + 28, true), at = i + 30 + n + x; out[dec.decode(bytes.subarray(i + 30, i + 30 + n))] = dec.decode(bytes.subarray(at, at + size)); i = at + size; }
  return out;
}

test('a workbook: names of cells and sheets, text that looks like a formula, and lists to choose from', () => {
  assert.deepEqual([0, 25, 26, 51, 52, 701, 702].map(colName), ['A', 'Z', 'AA', 'AZ', 'BA', 'ZZ', 'AAA']);
  assert.equal(ref(2, 9), 'C10');
  assert.equal(sheetName("'Budget: [1/2]' with a name that is far too long for Excel"), 'Budget 1 2 \' with a name that i'.slice(0, 31).trim());
  const x = parts(xlsxBytes([{ name: 'A', cols: [10], freeze: { row: 1, col: 0 }, lists: [{ at: 'A2:A3', from: 'B!$A$1:$A$2' }], rows: [['=SUM(1)', 1.5, { v: 2, f: 'B1*2', s: 'money' }, null, { s: 'bar' }, NaN]] }, { name: 'a', rows: [] }]));
  assert.ok(x['xl/worksheets/sheet1.xml'].includes('<c r="A1" t="inlineStr"><is><t>=SUM(1)</t></is></c><c r="B1"><v>1.5</v></c><c r="C1" s="6"><f>B1*2</f><v>2</v></c><c r="E1" s='));
  assert.ok(x['xl/worksheets/sheet1.xml'].includes('<formula1>B!$A$1:$A$2</formula1>') && x['xl/workbook.xml'].includes('name="A"') && x['xl/workbook.xml'].includes('name="a 2"')); // Excel takes A and a for the same name
  assert.ok(Object.keys(x).length === 8 && Object.values(x).every((t) => t.startsWith('<?xml')));
});

const SHEETS = () => { const tasks = P.readTasks(P.draftTasks('visit', { collect: 3 })), b = P.readBudget({ years: 2, lines: LINES, rise: '5', cont: '5', over: '10', base: 'noequip' }); return P.budgetSheets(b, P.budgetTotals(b), { title: 'T & U', tasks: tasks.tasks, heads: Array.from({ length: tasks.length }, (_, j) => ({ short: String(j + 1), group: j < 12 ? '2027' : '2028' })) }); };

test('the workbooks validate against the ISO/IEC 29500 schema (when WML_XSD names its folder)', (t) => {
  if (!process.env.WML_XSD) { t.skip('WML_XSD is not set'); return; }
  const dir = mkdtempSync(join(tmpdir(), 'xlsx-')), files = [['budget', SHEETS()], ['form', xlsformSheets([{ name: 'age', label: 'Age', type: 'integer', min: '10', max: '19', required: true }, { name: 'sex', label: 'Sex', type: 'single', codes: '1, Girl; 2, Boy' }], { title: 'Form' })]].map(([n, s]) => { const f = join(dir, `${n}.xlsx`); writeFileSync(f, xlsxBytes(s)); return f; });
  const r = spawnSync('python3', ['-I', '-c', "import sys,io,zipfile\nfrom lxml import etree\nx=etree.XMLSchema(etree.parse(sys.argv[1]))\nfor f in sys.argv[2:]:\n  z=zipfile.ZipFile(f)\n  for n in z.namelist():\n    if n.startswith('xl/') and n.endswith('.xml'): x.assertValid(etree.parse(io.BytesIO(z.read(n)))); print(n)", process.env.WML_XSD.replace('wml.xsd', 'sml.xsd'), ...files], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim().split('\n').length, 10);
});

test('LibreOffice works out the same sums from the formulas (skipped without it)', (t) => {
  if (!has('soffice') || spawnSync('python3', ['-c', 'import openpyxl']).status !== 0) { t.skip('soffice or openpyxl is not installed'); return; }
  const dir = mkdtempSync(join(tmpdir(), 'calc-')), user = join(dir, 'user', 'user'), wrong = (s) => ({ ...s, rows: s.rows.map((r) => r.map((c) => (c && c.f ? { ...c, v: -1 } : c))) });
  mkdirSync(user, { recursive: true }); mkdirSync(join(dir, 'in'));
  // Ask for every formula to be worked out on opening.
  writeFileSync(join(user, 'registrymodifications.xcu'), '<?xml version="1.0" encoding="UTF-8"?>\n<oor:items xmlns:oor="http://openoffice.org/2001/registry"><item oor:path="/org.openoffice.Office.Calc/Formula/Load"><prop oor:name="OOXMLRecalcMode" oor:op="fuse"><value>0</value></prop></item></oor:items>');
  const want = REF.budgets.slice(0, 12).map(({ budget, want: w }, k) => { const b = P.readBudget({ ...budget, lines: budget.lines.map((l) => ({ ...l, rate: String(l.rate), n: String(l.n), qty: l.qty.map(String) })), rise: String(budget.rise), cont: String(budget.cont), over: String(budget.over) }); writeFileSync(join(dir, 'in', `b${k}.xlsx`), xlsxBytes(P.budgetSheets(b, P.budgetTotals(b)).map(wrong))); return w; });
  const names = want.map((_, k) => join(dir, 'in', `b${k}.xlsx`)), run = spawnSync('soffice', [`-env:UserInstallation=file://${join(dir, 'user')}`, '--headless', '--convert-to', 'ods', '--outdir', join(dir, 'ods'), ...names], { encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, run.stderr);
  spawnSync('soffice', [`-env:UserInstallation=file://${join(dir, 'user')}`, '--headless', '--convert-to', 'xlsx', '--outdir', join(dir, 'back'), ...want.map((_, k) => join(dir, 'ods', `b${k}.ods`))], { timeout: 120000 });
  const py = spawnSync('python3', ['-c', "import sys,json,openpyxl\nout=[]\nfor k in range(int(sys.argv[2])):\n  s=openpyxl.load_workbook(f'{sys.argv[1]}/back/b{k}.xlsx',data_only=True)['Summary']\n  out.append([[c for c in r[2:] if c is not None] for r in s.iter_rows(min_row=9,max_row=12,values_only=True)])\nprint(json.dumps(out))", dir, String(want.length)], { encoding: 'utf8' });
  assert.equal(py.status, 0, py.stderr);
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  JSON.parse(py.stdout).forEach((rows, k) => assert.deepEqual(rows, [want[k].direct, want[k].cont, want[k].over, want[k].total].map((xs) => [...xs, sum(xs)]), `budget ${k}`));
});

test('pyxform turns the ODK workbook into a form (skipped without it)', (t) => {
  if (spawnSync('python3', ['-c', 'import pyxform']).status !== 0) { t.skip('pyxform is not installed'); return; }
  const vars = [
    { name: 'id', label: 'Participant ID', type: 'text', required: true }, { name: 'age', label: 'Age in completed years', type: 'integer', unit: 'years', min: '10', max: '19', required: true }, { name: 'school', label: 'Type of school', type: 'single', codes: '1 = Government\n2 = Private' },
    { name: 'visit_date', label: 'Date of visit', type: 'date' }, { name: 'hb', label: 'Haemoglobin', type: 'decimal', unit: 'g/dL', min: '3', max: '20' }, { name: 'side_effects', label: 'Side effects', type: 'multiple', codes: '1 = Nausea\n2 = Other' }, { name: 'counselled', label: 'Counselled on IFA', type: 'yesno' },
  ], file = join(mkdtempSync(join(tmpdir(), 'odk-')), 'form.xlsx');
  writeFileSync(file, xlsxBytes(xlsformSheets(vars, { title: 'IFA adherence among school girls', form: 'baseline' })));
  const r = spawnSync('python3', ['-c', "import sys\nfrom pyxform.xls2xform import convert\nr=convert(sys.argv[1],validate=False)\nprint(r.xform)\nprint('WARN',r.warnings)", file], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.includes('<h:title>IFA adherence among school girls</h:title>') && r.stdout.includes('id="baseline"') && r.stdout.includes('WARN []'), r.stdout.slice(-400));
  for (const v of vars) assert.ok(r.stdout.includes(`<${v.name}`), v.name);
});
