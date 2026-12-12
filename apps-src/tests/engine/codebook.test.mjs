/* Data management: names that suit REDCap, ODK and the statistics packages; codes; the REDCap data
 * dictionary and XLSForm rows for a worked codebook, field by field; the case record form; and the
 * data checks, query by query, on a small dataset with one problem of each kind. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { machineName, nameProblems, parseCodes, codebookChecks, redcapRows, REDCAP_HEADER, xlsformRows, crfHtml, parseDate, checkData, fromPlanVariables, codebookRows, toCsv } from '../../engine/codebook.js';
import { readDataset } from '../../engine/data.js';

const VARS = [
  { name: 'id', label: 'Participant ID', type: 'text', required: true, identifier: true },
  { name: 'age', label: 'Age in completed years', type: 'integer', unit: 'years', min: '10', max: '19', required: true },
  { name: 'school', label: 'Type of school', type: 'single', codes: '1 = Government\n2 = Private', required: true },
  { name: 'visit_date', label: 'Date of visit', type: 'date', required: true },
  { name: 'hb', label: 'Haemoglobin', type: 'decimal', unit: 'g/dL', min: '3', max: '20' },
  { name: 'ifa_days', label: 'Days the IFA tablet was taken in the last 7 days', type: 'integer', unit: 'days', min: '0', max: '7' },
  { name: 'side_effects', label: 'Side effects', type: 'multiple', codes: '1 = Nausea\n2 = Constipation\n3 = Abdominal pain\n4 = Other' },
  { name: 'counselled', label: 'Counselled on IFA by a teacher or ANM', type: 'yesno' },
];

test('names and codes', () => {
  assert.equal(machineName('Haemoglobin (g/dL)'), 'haemoglobin_g_dl');
  assert.equal(machineName('1st visit date'), 'v_1st_visit_date');
  assert.equal(machineName('Days IFA taken in the last seven days at school'), 'days_ifa_taken_in_the_last');
  assert.equal(machineName('Âge'), 'age');
  assert.equal(nameProblems('age').length, 0);
  assert.ok(nameProblems('Age')[0].startsWith('Use lowercase'));
  assert.ok(nameProblems('age_').some((p) => p.startsWith('Do not end')));
  assert.ok(nameProblems('a__b').some((p) => p.includes('in a row')));
  assert.ok(nameProblems('x'.repeat(27)).some((p) => p.startsWith('27 characters')));
  assert.deepEqual(parseCodes('1 = Government\n2, Private\n3: Other\n4 None').codes, [{ code: '1', label: 'Government' }, { code: '2', label: 'Private' }, { code: '3', label: 'Other' }, { code: '4', label: 'None' }]);
  assert.ok(parseCodes('1 = A\n1 = B').errors[0].includes('twice'));
  assert.equal(parseCodes('= Yes').errors.length, 1);
  const bad = codebookChecks([{ name: 'age', label: '', type: 'integer', min: '19', max: '10' }, { name: 'age', label: 'Again', type: 'single', codes: '1 = Only' }]);
  assert.ok(bad[0].problems.some((p) => p.includes('more than one')) && bad[0].problems.some((p) => p.includes('No label')) && bad[0].problems.some((p) => p.includes('above the maximum')));
  assert.ok(bad[1].problems.some((p) => p.includes('at least two')));
  assert.deepEqual(codebookChecks(VARS).flatMap((c) => c.problems), []);
});

test('REDCap data dictionary: types, validation, choices, limits, identifier and required flags', () => {
  const rows = redcapRows(VARS, 'IFA survey');
  assert.deepEqual(rows[0], REDCAP_HEADER);
  assert.equal(rows[0].length, 18);
  const E = (...xs) => [...xs, ...Array(18 - xs.length).fill('')];
  assert.deepEqual(rows[1], E('id', 'ifa_survey', '', 'text', 'Participant ID', '', '', '', '', '', 'y', '', 'y'));
  assert.deepEqual(rows[2], E('age', 'ifa_survey', '', 'text', 'Age in completed years', '', 'years', 'integer', '10', '19', '', '', 'y'));
  assert.deepEqual(rows[3], E('school', 'ifa_survey', '', 'radio', 'Type of school', '1, Government | 2, Private', '', '', '', '', '', '', 'y'));
  assert.deepEqual(rows[4], E('visit_date', 'ifa_survey', '', 'text', 'Date of visit', '', '', 'date_dmy', '', '', '', '', 'y'));
  assert.deepEqual(rows[5], E('hb', 'ifa_survey', '', 'text', 'Haemoglobin', '', 'g/dL', 'number', '3', '20'));
  assert.deepEqual(rows[7], E('side_effects', 'ifa_survey', '', 'checkbox', 'Side effects', '1, Nausea | 2, Constipation | 3, Abdominal pain | 4, Other'));
  assert.deepEqual(rows[8], E('counselled', 'ifa_survey', '', 'yesno', 'Counselled on IFA by a teacher or ANM'));
  // CSV with a byte-order mark for Excel, quoting cells with commas.
  const csv = toCsv(rows);
  assert.ok(csv.startsWith('﻿Variable / Field Name,Form Name,') && csv.includes('"Choices, Calculations, OR Slider Labels"') && csv.includes('"1, Government | 2, Private"'));
});

test('XLSForm survey and choices sheets', () => {
  const { survey, choices } = xlsformRows(VARS);
  assert.deepEqual(survey[0], ['type', 'name', 'label', 'hint', 'required', 'constraint', 'constraint_message']);
  assert.deepEqual(survey.slice(1).map((r) => [r[0], r[1], r[4], r[5], r[6]]), [
    ['text', 'id', 'yes', '', ''], ['integer', 'age', 'yes', '. >= 10 and . <= 19', 'Must be from 10 to 19'], ['select_one school', 'school', 'yes', '', ''],
    ['date', 'visit_date', 'yes', '', ''], ['decimal', 'hb', '', '. >= 3 and . <= 20', 'Must be from 3 to 20'], ['integer', 'ifa_days', '', '. >= 0 and . <= 7', 'Must be from 0 to 7'],
    ['select_multiple side_effects', 'side_effects', '', '', ''], ['select_one yes_no', 'counselled', '', '', ''],
  ]);
  assert.deepEqual(choices, [['list_name', 'name', 'label'], ['school', '1', 'Government'], ['school', '2', 'Private'], ['side_effects', '1', 'Nausea'], ['side_effects', '2', 'Constipation'],
    ['side_effects', '3', 'Abdominal pain'], ['side_effects', '4', 'Other'], ['yes_no', '1', 'Yes'], ['yes_no', '0', 'No']]);
});

test('case record form, codebook table and the study plan', () => {
  const html = crfHtml([...VARS, { name: 'note', label: 'Remarks <optional>', type: 'notes' }], { title: 'IFA adherence survey' });
  assert.ok(html.startsWith('<!doctype html>') && html.includes('<h1>IFA adherence survey</h1>') && html.includes('&#9744; 1 Government') && html.includes('dd/mm/yyyy'));
  assert.ok(html.includes('Remarks &lt;optional&gt;') && !html.includes('<optional>'));
  assert.deepEqual(codebookRows(VARS)[3], ['school', 'Type of school', 'One choice', '1 = Government; 2 = Private', undefined, undefined, undefined, 'Yes', undefined, undefined]);
  const plan = fromPlanVariables([{ name: 'Haemoglobin', type: 'Continuous', unit: 'g/dL', definition: 'by HemoCue', measure: 'HemoCue 301', when: 'At enrolment' }, { name: 'School type', type: 'Nominal', unit: 'Government, Private' }, { name: '', type: 'Text' }]);
  assert.deepEqual(plan.map((v) => [v.name, v.type, v.unit, v.label, v.codes, v.notes]), [
    ['haemoglobin', 'decimal', 'g/dL', 'Haemoglobin: by HemoCue', '', 'HemoCue 301; At enrolment'], ['school_type', 'single', '', 'School type', '1 = Government\n2 = Private', ''],
  ]);
});

test('data checks: one query for each problem, duplicate IDs, and names found on one side only', () => {
  assert.equal(parseDate('31/02/2026'), null);
  assert.equal(parseDate('05/11/2026'), Date.UTC(2026, 10, 5));
  assert.equal(parseDate('2026-11-06'), Date.UTC(2026, 10, 6));
  const ds = readDataset(`id,age,school,visit_date,hb,ifa_days,side_effects,counselled,remarks
G001,14,1,05/11/2026,11.2,7,1,1,
G002,25,2,31/02/2026,10.1,5,,0,
G003,15,3,2026-11-06,,3.5,2 5,yes,
G001,16,1,07/11/2026,9.8,4,1;2,2,
G005,,2,01/01/2030,abc,8,4,No,moved`);
  const r = checkData(ds, VARS, { id: 'id', today: Date.UTC(2026, 11, 12) });
  assert.deepEqual(r.queries.map((q) => [q.row, q.variable, q.problem]), [
    [1, 'id', 'Duplicate ID (rows 1, 4)'],
    [2, 'age', 'Above the maximum (19)'], [2, 'visit_date', 'Not a valid date (dd/mm/yyyy)'],
    [3, 'school', 'Not one of the codes (1, 2)'], [3, 'ifa_days', 'Not a whole number'], [3, 'side_effects', 'Not one of the codes (1, 2, 3, 4)'],
    [4, 'counselled', 'Not one of the codes (1, 0)'], [4, 'id', 'Duplicate ID (rows 1, 4)'],
    [5, 'age', 'Missing, but required'], [5, 'visit_date', 'After today'], [5, 'hb', 'Not a number'], [5, 'ifa_days', 'Above the maximum (7)'],
  ]);
  assert.equal(r.queries[1].id, 'G002');
  assert.deepEqual(r.summary.find((s) => s.variable === 'age'), { variable: 'age', present: 4, missing: 1, problems: 2 });
  assert.deepEqual(r.notInCodebook, ['remarks']);
  assert.deepEqual(checkData(ds, [...VARS, { name: 'weight', label: 'Weight', type: 'decimal' }]).notInData, ['weight']);
});

test('the example survey raises one query for each planted error', async () => {
  const { exampleIfaCsv } = await import('../../engine/examples.js');
  const r = checkData(readDataset(exampleIfaCsv()), VARS.map((v) => (v.name === 'hb' ? { ...v, required: true } : v)), { id: 'id', today: Date.UTC(2026, 11, 12) });
  assert.deepEqual(r.queries.map((q) => `${q.id} ${q.variable}: ${q.problem}`), [
    'G004 age: Above the maximum (19)', 'G004 id: Duplicate ID (rows 4, 12)', 'G006 school: Not one of the codes (1, 2)', 'G007 visit_date: Not a valid date (dd/mm/yyyy)',
    'G008 hb: Missing, but required', 'G009 ifa_days: Above the maximum (7)', 'G004 id: Duplicate ID (rows 4, 12)', 'G013 hb: Above the maximum (20)', 'G014 counselled: Not one of the codes (1, 0)',
  ]);
});
