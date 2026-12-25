/* Data management: a codebook (one entry per variable), the forms made from it (a REDCap data
 * dictionary, an XLSForm for ODK or KoboToolbox, a spreadsheet template, a printable case record
 * form), and checks of a dataset against it (out of range, not a listed code, missing when required,
 * not a valid date, duplicate IDs), after Van den Broeck and colleagues (2005).
 *
 * Names follow the strictest of the targets: lowercase letters, digits and the _ character, starting
 * with a letter, at most 26 characters (REDCap warns above 26; Stata and SAS allow 32).
 */
import { isMissing } from './data.js';
import { parseNumber } from './format.js';

export const FIELD_TYPES = [
  { value: 'integer', label: 'Whole number' }, { value: 'decimal', label: 'Number with decimals' }, { value: 'yesno', label: 'Yes or no' },
  { value: 'single', label: 'One choice' }, { value: 'multiple', label: 'Several choices' }, { value: 'date', label: 'Date' },
  { value: 'text', label: 'Short text' }, { value: 'notes', label: 'Long text' },
];
const TYPE_LABEL = Object.fromEntries(FIELD_TYPES.map((t) => [t.value, t.label]));
export const YES_NO = [{ code: '1', label: 'Yes' }, { code: '0', label: 'No' }];

/* ---------------------------------------------------------- names --- */

/** A safe variable name from a label: "Haemoglobin (g/dL)" gives haemoglobin_g_dl. */
export function machineName(s) {
  let n = String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
  if (/^[0-9]/.test(n)) n = `v_${n}`;
  return n.slice(0, 26).replace(/_+$/, '');
}

/** What is wrong with a variable name, for REDCap, ODK and the statistics packages. */
export function nameProblems(name) {
  const n = String(name || '');
  if (!n) return ['No name.'];
  const out = [];
  if (!/^[a-z][a-z0-9_]*$/.test(n)) out.push('Use lowercase letters, digits and the _ character, starting with a letter.');
  if (/_$/.test(n)) out.push('Do not end with _.');
  if (/__/.test(n)) out.push('Avoid two _ in a row (REDCap writes the choices of several-choice questions with three).');
  if (n.length > 26) out.push(`${n.length} characters: keep to 26 or fewer (REDCap warns above 26).`);
  return out;
}

/* ---------------------------------------------------------- codes --- */

/** Codes from lines such as "1 = Government", "2, Private", "3: Other" or "4 None". */
export function parseCodes(text) {
  const codes = [], errors = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^([A-Za-z0-9._-]+?)\s*(?:=|,|:|\)|\s)\s*(.+)$/);
    if (!m) { errors.push(`"${line}": write the code, then the answer, as in 1 = Yes.`); continue; }
    codes.push({ code: m[1], label: m[2].trim() });
  }
  const seen = new Set();
  for (const c of codes) { if (seen.has(c.code)) errors.push(`Code ${c.code} is used twice.`); seen.add(c.code); }
  return { codes, errors };
}

/** The codes a variable allows. */
export const codesOf = (v) => (v.type === 'yesno' ? YES_NO : v.type === 'single' || v.type === 'multiple' ? parseCodes(v.codes).codes : []);

const num = (v) => { const t = String(v ?? '').trim(); if (!t) return null; const x = parseNumber(t); return Number.isFinite(x) ? x : NaN; };

/** Problems with each entry of a codebook: [{ i, name, problems }]. */
export function codebookChecks(vars) {
  const counts = new Map();
  for (const v of vars) counts.set(v.name, (counts.get(v.name) || 0) + 1);
  return vars.map((v, i) => {
    const p = [...nameProblems(v.name)];
    if (v.name && counts.get(v.name) > 1) p.push('This name is used for more than one variable.');
    if (!String(v.label || '').trim()) p.push('No label: give the question or a description.');
    if (v.type === 'single' || v.type === 'multiple') {
      const { codes, errors } = parseCodes(v.codes);
      p.push(...errors);
      if (codes.length < 2) p.push('List at least two answers with their codes.');
    }
    if (v.type === 'integer' || v.type === 'decimal') {
      const lo = num(v.min), hi = num(v.max);
      if (Number.isNaN(lo) || Number.isNaN(hi)) p.push('The minimum and maximum must be numbers.');
      else if (lo !== null && hi !== null && lo > hi) p.push('The minimum is above the maximum.');
      if (v.type === 'integer' && [lo, hi].some((x) => x !== null && Number.isFinite(x) && !Number.isInteger(x))) p.push('A whole number needs whole-number limits.');
    }
    return { i, name: v.name, problems: p };
  });
}

/* ------------------------------------------------------------ CSV --- */

const cell = (x) => { const s = String(x ?? ''); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const toCsv = (rows, { bom = true } = {}) => `${bom ? '﻿' : ''}${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
const codesText = (v) => codesOf(v).map((c) => `${c.code} = ${c.label}`).join('; ');

/** The codebook as a table for the protocol or thesis appendix. */
export function codebookRows(vars) {
  return [['Variable', 'Label', 'Type', 'Codes', 'Unit', 'Minimum', 'Maximum', 'Required', 'Missing code', 'Notes'],
    ...vars.map((v) => [v.name, v.label, TYPE_LABEL[v.type] || v.type, codesText(v), v.unit, v.min, v.max, v.required ? 'Yes' : 'No', v.missing, v.notes])];
}

/** An empty data-entry sheet: one column per variable, named as in the codebook. */
export const templateRows = (vars) => [vars.map((v) => v.name)];

/* --------------------------------------------------------- REDCap --- */

export const REDCAP_HEADER = ['Variable / Field Name', 'Form Name', 'Section Header', 'Field Type', 'Field Label', 'Choices, Calculations, OR Slider Labels', 'Field Note',
  'Text Validation Type OR Show Slider Number', 'Text Validation Min', 'Text Validation Max', 'Identifier?', 'Branching Logic (Show field only if...)', 'Required Field?',
  'Custom Alignment', 'Question Number (surveys only)', 'Matrix Group Name', 'Matrix Ranking?', 'Field Annotation'];
const REDCAP_TYPE = { integer: 'text', decimal: 'text', date: 'text', text: 'text', notes: 'notes', yesno: 'yesno', single: 'radio', multiple: 'checkbox' };
const REDCAP_VALID = { integer: 'integer', decimal: 'number', date: 'date_dmy' };

/** REDCap data dictionary rows (the first variable becomes the record ID). */
export function redcapRows(vars, form = 'data') {
  const f = machineName(form) || 'data';
  return [REDCAP_HEADER, ...vars.map((v) => {
    const numeric = v.type === 'integer' || v.type === 'decimal';
    return [v.name, f, '', REDCAP_TYPE[v.type] || 'text', v.label, v.type === 'single' || v.type === 'multiple' ? codesOf(v).map((c) => `${c.code}, ${c.label}`).join(' | ') : '',
      v.unit || '', REDCAP_VALID[v.type] || '', numeric ? v.min ?? '' : '', numeric ? v.max ?? '' : '', v.identifier ? 'y' : '', '', v.required ? 'y' : '', '', '', '', '', ''];
  })];
}

/* -------------------------------------------------------- XLSForm --- */

const XLS_TYPE = { integer: 'integer', decimal: 'decimal', date: 'date', text: 'text', notes: 'text' };

/** XLSForm sheets for ODK or KoboToolbox: { survey, choices } as rows. */
export function xlsformRows(vars) {
  const survey = [['type', 'name', 'label', 'hint', 'required', 'constraint', 'constraint_message']];
  const choices = [['list_name', 'name', 'label']];
  let yesNo = false;
  for (const v of vars) {
    let type = XLS_TYPE[v.type];
    if (v.type === 'yesno') { type = 'select_one yes_no'; yesNo = true; }
    if (v.type === 'single' || v.type === 'multiple') {
      type = `${v.type === 'single' ? 'select_one' : 'select_multiple'} ${v.name}`;
      for (const c of codesOf(v)) choices.push([v.name, c.code, c.label]);
    }
    const lo = num(v.min), hi = num(v.max);
    const numeric = (v.type === 'integer' || v.type === 'decimal') && (Number.isFinite(lo) || Number.isFinite(hi));
    const constraint = numeric ? [Number.isFinite(lo) ? `. >= ${lo}` : '', Number.isFinite(hi) ? `. <= ${hi}` : ''].filter(Boolean).join(' and ') : '';
    const message = numeric ? (Number.isFinite(lo) && Number.isFinite(hi) ? `Must be from ${lo} to ${hi}` : Number.isFinite(lo) ? `Must be ${lo} or more` : `Must be ${hi} or less`) : '';
    survey.push([type, v.name, v.label, v.unit || '', v.required ? 'yes' : '', constraint, message]);
  }
  if (yesNo) choices.push(...YES_NO.map((c) => ['yes_no', c.code, c.label]));
  return { survey, choices };
}

/** The XLSForm as a workbook with the sheets survey, choices and settings: [{ name, rows }] for xlsxBytes. */
export function xlsformSheets(vars, { title = '', form = '' } = {}) {
  const x = xlsformRows(vars), cell = (c) => (/^-?\d{1,9}$/.test(String(c)) ? Number(c) : c);
  return [
    { name: 'survey', rows: x.survey, cols: [26, 20, 44, 14, 10, 24, 28] }, { name: 'choices', rows: x.choices.map((r, i) => (i ? [r[0], cell(r[1]), r[2]] : r)), cols: [20, 12, 40] },
    { name: 'settings', rows: [['form_title', 'form_id'], [title || 'Study form', machineName(form || title || 'study_form')]], cols: [44, 24] },
  ];
}

/* -------------------------------------------------- case record form --- */

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A printable case record form (one HTML page, plain black on white). */
export function crfHtml(vars, { title = '[INSERT: study title]', version = '[INSERT: version and date]' } = {}) {
  const box = (n) => '<span class="bx"></span>'.repeat(n);
  const field = (v) => {
    const lo = num(v.min), hi = num(v.max);
    const digits = Math.max(2, String(Math.trunc(Math.max(Math.abs(lo || 0), Math.abs(hi || 0)))).length);
    switch (v.type) {
      case 'integer': return `${box(digits)}${v.unit ? ` <span class="u">${esc(v.unit)}</span>` : ''}`;
      case 'decimal': return `${box(digits)}.${box(1)}${v.unit ? ` <span class="u">${esc(v.unit)}</span>` : ''}`;
      case 'date': return `${box(2)} / ${box(2)} / ${box(4)} <span class="u">dd/mm/yyyy</span>`;
      case 'yesno': case 'single': return codesOf(v).map((c) => `<span class="opt">&#9744; ${esc(c.code)} ${esc(c.label)}</span>`).join(' ');
      case 'multiple': return `${codesOf(v).map((c) => `<span class="opt">&#9744; ${esc(c.code)} ${esc(c.label)}</span>`).join(' ')} <span class="u">(tick all that apply)</span>`;
      case 'notes': return '<span class="ln"></span><span class="ln"></span>';
      default: return '<span class="ln"></span>';
    }
  };
  const rows = vars.map((v, i) => `<tr><td class="n">${i + 1}</td><td><div class="q">${esc(v.label || v.name)}${v.required ? ' <span class="req">*</span>' : ''}</div><div class="nm">${esc(v.name)}${Number.isFinite(num(v.min)) || Number.isFinite(num(v.max)) ? ` · range ${esc(v.min ?? '')} to ${esc(v.max ?? '')}` : ''}${v.notes ? ` · ${esc(v.notes)}` : ''}</div></td><td>${field(v)}</td></tr>`).join('\n');
  return `<!doctype html>
<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Case record form</title>
<style>
body{font-family:Arial,Helvetica,sans-serif;color:#000;background:#fff;margin:24px;font-size:12pt}
h1{font-size:15pt;margin:0 0 4px}.meta{font-size:10pt;margin:0 0 14px}
.id{margin:0 0 12px}table{width:100%;border-collapse:collapse}td{border:1px solid #000;padding:6px 8px;vertical-align:top}
td.n{width:2em;text-align:right}.q{font-weight:bold}.nm{font-size:9pt;color:#333;margin-top:2px}.req{color:#000}
.bx{display:inline-block;width:1.3em;height:1.5em;border:1px solid #000;margin-right:2px;vertical-align:middle}
.opt{display:inline-block;margin:0 14px 4px 0;white-space:nowrap}.u{font-size:10pt}
.ln{display:block;border-bottom:1px solid #000;height:1.6em;min-width:12em}
.foot{font-size:9pt;margin-top:14px}@media print{body{margin:12mm}tr{page-break-inside:avoid}}
</style></head><body>
<h1>${esc(title)}</h1>
<p class="meta">Case record form · ${esc(version)} · * required</p>
<p class="id">Participant ID: ${box(6)} &nbsp; Date: ${box(2)} / ${box(2)} / ${box(4)} &nbsp; Interviewer: ____________________</p>
<table>
${rows}
</table>
<p class="foot">Checked by: ____________________ &nbsp; Date: ____ / ____ / ________ &nbsp; Signature: ____________________</p>
</body></html>
`;
}

/* ------------------------------------------------------ data checks --- */

/** A day-first or ISO date, as a UTC time, or null if it is not a real date. */
export function parseDate(s) {
  const t = String(s || '').trim();
  let d, m, y;
  let x = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (x) [, d, m, y] = x.map(Number);
  else if ((x = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) [, y, m, d] = x.map(Number);
  else return null;
  const ms = Date.UTC(y, m - 1, d);
  const dt = new Date(ms);
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? ms : null;
}

/**
 * A dataset ({ columns: [{ name, raw }], n }) against the codebook. Returns queries
 * [{ row, id, variable, value, problem }], a summary by variable, and the names found on one side only.
 */
export function checkData(ds, vars, { id = null, today = Date.now() } = {}) {
  const byName = new Map(ds.columns.map((c) => [c.name.trim().toLowerCase(), c]));
  const idCol = id ? ds.columns.find((c) => c.name === id) : null;
  const idOf = (i) => (idCol ? idCol.raw[i] : String(i + 1));
  const queries = [], summary = [];
  const known = new Set();
  for (const v of vars) {
    const c = byName.get(String(v.name).toLowerCase());
    if (!c) continue;
    known.add(c.name);
    const codes = codesOf(v);
    const allowed = new Set(codes.flatMap((k) => [k.code.toLowerCase(), k.label.toLowerCase()]));
    if (v.type === 'yesno') ['yes', 'no', 'y', 'n'].forEach((w) => allowed.add(w));
    const lo = num(v.min), hi = num(v.max);
    let missing = 0, problems = 0;
    c.raw.forEach((raw, i) => {
      const q = (problem) => { queries.push({ row: i + 1, id: idOf(i), variable: v.name, value: raw, problem }); problems += 1; };
      if (isMissing(raw) || (v.missing && String(raw).trim() === String(v.missing).trim())) {
        missing += 1;
        if (v.required && !(v.missing && String(raw).trim() === String(v.missing).trim())) q('Missing, but required');
        return;
      }
      const s = String(raw).trim();
      if (v.type === 'integer' || v.type === 'decimal') {
        const x = parseNumber(s);
        if (!Number.isFinite(x)) return q('Not a number');
        if (v.type === 'integer' && !Number.isInteger(x)) return q('Not a whole number');
        if (Number.isFinite(lo) && x < lo) return q(`Below the minimum (${lo})`);
        if (Number.isFinite(hi) && x > hi) return q(`Above the maximum (${hi})`);
      } else if (v.type === 'yesno' || v.type === 'single') {
        if (!allowed.has(s.toLowerCase())) q(`Not one of the codes (${codes.map((k) => k.code).join(', ')})`);
      } else if (v.type === 'multiple') {
        const parts = s.split(/[\s,;]+/).filter(Boolean);
        if (parts.some((p) => !allowed.has(p.toLowerCase()))) q(`Not one of the codes (${codes.map((k) => k.code).join(', ')})`);
      } else if (v.type === 'date') {
        const t = parseDate(s);
        if (t === null) return q('Not a valid date (dd/mm/yyyy)');
        if (t > today) q('After today');
      }
    });
    summary.push({ variable: v.name, present: c.raw.length - missing, missing, problems });
  }
  if (idCol) {
    const seen = new Map();
    idCol.raw.forEach((raw, i) => { const k = String(raw).trim(); if (!k || isMissing(k)) return; if (!seen.has(k)) seen.set(k, []); seen.get(k).push(i); });
    for (const [k, rows] of seen) if (rows.length > 1) for (const i of rows) queries.push({ row: i + 1, id: k, variable: idCol.name, value: k, problem: `Duplicate ID (rows ${rows.map((r) => r + 1).join(', ')})` });
  }
  queries.sort((a, b) => a.row - b.row);
  const names = new Set(vars.map((v) => String(v.name).toLowerCase()));
  return {
    queries, summary,
    notInData: vars.filter((v) => !byName.has(String(v.name).toLowerCase())).map((v) => v.name),
    notInCodebook: ds.columns.filter((c) => !names.has(c.name.trim().toLowerCase())).map((c) => c.name),
  };
}

/* ------------------------------------------------- from the study plan --- */

const FROM_PLAN = { Binary: 'yesno', Nominal: 'single', Ordinal: 'single', Continuous: 'decimal', Count: 'integer', 'Time to event': 'decimal', Date: 'date', Text: 'text' };

/** Codebook entries from the variables of the study plan (Objectives, Hypotheses and Variables). */
export function fromPlanVariables(list) {
  return (list || []).filter((v) => String(v.name || '').trim()).map((v) => {
    const type = FROM_PLAN[v.type] || 'text';
    const cats = type === 'single' && /[,;]/.test(v.unit || '') ? String(v.unit).split(/[,;]/).map((s) => s.replace(/^\s*or\s+/i, '').trim()).filter(Boolean) : [];
    return {
      name: machineName(v.name), label: v.definition ? `${v.name}: ${v.definition}` : v.name, type,
      codes: cats.map((c, i) => `${i + 1} = ${c}`).join('\n'), unit: type === 'single' || type === 'yesno' ? '' : v.unit || '',
      min: '', max: '', required: true, missing: '', notes: [v.measure, v.when].filter(Boolean).join('; '), identifier: false,
    };
  });
}
