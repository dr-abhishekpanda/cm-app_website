/* Tool: data management. A codebook kept in the study plan (from the plan's variables, the example,
 * or typed), with the forms made from it (REDCap data dictionary, XLSForm for ODK or KoboToolbox,
 * spreadsheet template, printable case record form); and checks of a dataset against it. */
import { useState } from 'preact/hooks';
import { FIELD_TYPES, machineName, codebookChecks, codebookRows, templateRows, redcapRows, xlsformSheets, crfHtml, checkData, fromPlanVariables, codesOf, toCsv } from '../../engine/codebook.js';
import { xlsxBytes, XLSX_TYPE } from '../../engine/xlsx.js';
import { count } from '../../engine/format.js';
import { PageHead, Seg, Callout, TextField, SelectField, downloadText } from '../../ui/core.jsx';
import { DataTable, Report, Refs } from '../../ui/results.jsx';
import { DataPanel, useDataset, exampleIfaCsv } from '../../ui/data.jsx';

const EXAMPLES = [{ label: 'Load the example survey (with entry errors)', csv: exampleIfaCsv, source: 'example-ifa' }];
import { usePlan } from '../../ui/plan.jsx';
import { REFS } from '../refs.js';
import { pick } from '../presets.js';
import { Checks } from './epishared.jsx';

const TABS = [{ value: 'codebook', label: 'Codebook and forms' }, { value: 'check', label: 'Check the data' }];
const SHOW = 500;
const BLANK = { name: '', label: '', type: 'integer', codes: '', unit: '', min: '', max: '', required: true, missing: '', notes: '', identifier: false };

const EXAMPLE = [
  { name: 'id', label: 'Participant ID', type: 'text', required: true, identifier: true },
  { name: 'age', label: 'Age in completed years', type: 'integer', unit: 'years', min: '10', max: '19', required: true },
  { name: 'school', label: 'Type of school', type: 'single', codes: '1 = Government\n2 = Private', required: true },
  { name: 'visit_date', label: 'Date of visit', type: 'date', required: true },
  { name: 'hb', label: 'Haemoglobin (HemoCue, capillary blood)', type: 'decimal', unit: 'g/dL', min: '3', max: '20', required: true },
  { name: 'ifa_days', label: 'Days the IFA tablet was taken in the last 7 days', type: 'integer', unit: 'days', min: '0', max: '7', required: true },
  { name: 'side_effects', label: 'Side effects in the last 7 days', type: 'multiple', codes: '1 = Nausea\n2 = Constipation\n3 = Abdominal pain\n4 = Other', required: false },
  { name: 'counselled', label: 'Counselled on IFA by a teacher or ANM', type: 'yesno', required: true },
].map((v) => ({ ...BLANK, ...v }));

/** The codebook saved in the plan, or none if what is saved is not a list of variables. */
const savedCodebook = (plan) => (Array.isArray(plan.codebook) ? plan.codebook.filter((v) => v && typeof v === 'object') : []);

const typeText = (v) => {
  const t = FIELD_TYPES.find((x) => x.value === v.type)?.label || v.type;
  const codes = codesOf(v).map((c) => `${c.code} ${c.label}`).join(', ');
  const range = v.min || v.max ? `${v.min || '…'} to ${v.max || '…'}` : '';
  return [t, codes, [range, v.unit].filter(Boolean).join(' ')].filter(Boolean).join('; ');
};

/* ----------------------------------------------------------- codebook --- */

function VarCard({ v, i, problems, edit, remove }) {
  const numeric = v.type === 'integer' || v.type === 'decimal';
  const choice = v.type === 'single' || v.type === 'multiple';
  return (
    <fieldset class="varcard">
      <legend>{v.name || `Variable ${i + 1}`}</legend>
      <TextField label="Label (the question, or what is recorded)" value={v.label} onInput={(x) => edit({ label: x })} placeholder="Haemoglobin (HemoCue, capillary blood)" />
      <div class="fields">
        <TextField label="Variable name" value={v.name} onInput={(x) => edit({ name: x })} placeholder="hb" hint="Lowercase, digits and _; up to 26 characters" />
        <div class="field" style="align-self:end"><button type="button" class="btn ghost small" disabled={!v.label.trim()} onClick={() => edit({ name: machineName(v.label) })}>Name from the label</button></div>
        <SelectField label="Type" value={v.type} onChange={(x) => edit({ type: x })} options={FIELD_TYPES} />
      </div>
      {choice ? (
        <div class="field">
          <label for={`codes-${i}`}>Answers with their codes, one per line</label>
          <textarea id={`codes-${i}`} class="paste" rows={3} value={v.codes} onInput={(e) => edit({ codes: e.currentTarget.value })} placeholder={'1 = Government\n2 = Private'} />
        </div>
      ) : null}
      {v.type === 'yesno' ? <p class="small flush">Coded 1 = Yes, 0 = No.</p> : null}
      {numeric ? (
        <div class="fields">
          <TextField label="Unit" value={v.unit} onInput={(x) => edit({ unit: x })} placeholder="g/dL" />
          <TextField label="Minimum" value={v.min} onInput={(x) => edit({ min: x })} />
          <TextField label="Maximum" value={v.max} onInput={(x) => edit({ max: x })} />
        </div>
      ) : null}
      <div class="fields">
        <TextField label="Missing code (optional)" value={v.missing} onInput={(x) => edit({ missing: x })} placeholder="99" hint="A value that means not applicable" />
        <TextField label="Notes or skip rule (optional)" value={v.notes} onInput={(x) => edit({ notes: x })} placeholder="Only if age is 15 or more" />
      </div>
      <div class="btn-row">
        <label class="check"><input type="checkbox" checked={!!v.required} onChange={(e) => edit({ required: e.currentTarget.checked })} /> Required</label>
        <label class="check"><input type="checkbox" checked={!!v.identifier} onChange={(e) => edit({ identifier: e.currentTarget.checked })} /> Identifies a person</label>
      </div>
      {problems.length ? <Callout kind="warn" mark="Check">{problems.map((p) => <p>{p}</p>)}</Callout> : null}
      <div class="btn-row"><button type="button" class="btn ghost small" onClick={remove}>Remove {v.name || 'this variable'}</button></div>
    </fieldset>
  );
}

function CodebookPanel({ plan, update }) {
  const vars = savedCodebook(plan);
  const set = (next) => update({ codebook: next });
  const edit = (i, patch) => set(vars.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  const checks = codebookChecks(vars);
  const flagged = checks.filter((c) => c.problems.length).length;
  const [title, setTitle] = useState('');
  const [form, setForm] = useState('data');
  const [msg, setMsg] = useState('');
  const save = (name, text, type) => setMsg(downloadText(name, text, type) ? `Saved ${name}.` : 'This browser did not allow the download.');
  const planVars = (Array.isArray(plan.variables) ? plan.variables : []).filter((v) => v && typeof v === 'object' && String(v.name || '').trim());
  return (
    <>
      <section class="panel stack" aria-labelledby="cb-h">
        <h2 id="cb-h">Codebook</h2>
        <p class="small flush">One card per variable: its name in the data, the question, the type, the codes or the permitted range. The codebook is kept with your study plan.</p>
        <div class="btn-row">
          {planVars.length ? <button type="button" class="btn ghost small" onClick={() => set(fromPlanVariables(planVars).map((v) => ({ ...BLANK, ...v })))}>Start from my study plan ({planVars.length} variables)</button> : null}
          <button type="button" class="btn ghost small" onClick={() => set(EXAMPLE)}>Fill in the example</button>
          {vars.length ? <button type="button" class="btn ghost small" onClick={() => set([])}>Clear</button> : null}
        </div>
        {vars.map((v, i) => <VarCard v={v} i={i} problems={checks[i].problems} edit={(patch) => edit(i, patch)} remove={() => set(vars.filter((_, j) => j !== i))} />)}
        <div class="btn-row"><button type="button" class="btn ghost small" onClick={() => set([...vars, { ...BLANK }])}>Add a variable</button></div>
      </section>
      {vars.length ? (
        <section class="panel stack result-panel" aria-labelledby="cbr-h" aria-live="polite">
          <div>
            <h2 id="cbr-h" style="margin-bottom:6px">Codebook of {count(vars.length)} variable{vars.length > 1 ? 's' : ''}</h2>
            <p class="verdict-line mono">{flagged ? `${flagged} to correct before you export` : 'Ready to export'}</p>
          </div>
          <DataTable wrap caption="Codebook" columns={['Variable: label', 'Type and codes']} rows={vars.map((v) => [`${v.name || '—'}: ${v.label || '—'}`, { text: typeText(v), cls: 'wn' }])} />
          <h3>Forms and files</h3>
          <div class="fields">
            <TextField label="Study title, for the paper form" value={title} onInput={setTitle} placeholder="IFA adherence among school girls" />
            <TextField label="REDCap form name" value={form} onInput={setForm} placeholder="baseline" />
          </div>
          <div class="btn-row">
            <button type="button" class="btn ghost small" onClick={() => save('codebook.csv', toCsv(codebookRows(vars)), 'text/csv')}>Codebook (CSV)</button>
            <button type="button" class="btn ghost small" onClick={() => save('data-entry-template.csv', toCsv(templateRows(vars)), 'text/csv')}>Data entry sheet (CSV)</button>
            <button type="button" class="btn ghost small" onClick={() => save('redcap-data-dictionary.csv', toCsv(redcapRows(vars, form), { bom: false }), 'text/csv')}>REDCap data dictionary</button>
            <button type="button" class="btn ghost small" onClick={() => save('xlsform.xlsx', xlsxBytes(xlsformSheets(vars, { title: title.trim(), form }), { title: title.trim() || 'Study form' }), XLSX_TYPE)}>XLSForm (ODK, Kobo)</button>
            <button type="button" class="btn ghost small" onClick={() => save('case-record-form.html', crfHtml(vars, { title: title.trim() || undefined }), 'text/html')}>Paper form (HTML to print)</button>
          </div>
          {msg ? <p class="small" role="status">{msg}</p> : null}
          <Checks items={[
            flagged ? { ok: false, text: `${flagged} variable${flagged > 1 ? 's need' : ' needs'} correcting (see the cards above).` } : null,
            { text: 'REDCap: the first variable becomes the record ID, so put the participant ID first. Upload the file in Project Setup, Data Dictionary; or paste these rows under the header of your project\'s own downloaded dictionary.' },
            { text: 'ODK and KoboToolbox: upload the XLSForm as it is, and fill it in once on a phone before the pilot. To add skips and other languages, open it in Excel.' },
            { text: 'Open the paper form in a browser and print it, or save it as PDF. Pilot it before printing in bulk.' },
            vars.some((v) => v.identifier) ? { text: 'Variables marked as identifying a person are flagged in REDCap, so exports can leave them out. Keep names and phone numbers out of the analysis file.' } : null,
          ]} />
          <Report label="For your methods section" text={`Data were recorded on [INSERT: paper forms, REDCap or KoboToolbox] using a codebook of ${count(vars.length)} variables that set each variable's type, codes, unit and permitted range. Entries outside the range or the listed codes were [INSERT: blocked at entry, or queried and checked against the source documents].`} />
          <h3>References</h3>
          <Refs ids={['harris2009', 'xlsform', 'vandenBroeck2005']} refs={REFS} />
        </section>
      ) : <Callout mark="Start">Start from the variables in your study plan, fill in the example, or add a variable.</Callout>}
    </>
  );
}

/* ------------------------------------------------------- data checks --- */

function CheckPanel({ plan }) {
  const ds = useDataset();
  const vars = savedCodebook(plan);
  const guess = ds ? (ds.columns.find((c) => vars.some((v) => v.identifier && v.name.toLowerCase() === c.name.toLowerCase())) || ds.columns.find((c) => /^(id|.*_id|participant.*)$/i.test(c.name)))?.name || '' : '';
  const [id, setId] = useState('');
  const idCol = ds && ds.columns.some((c) => c.name === id) ? id : guess;
  const [msg, setMsg] = useState('');
  if (!vars.length) return <><DataPanel compact examples={EXAMPLES} /><Callout mark="First">Make the codebook first (Codebook and forms); the checks read the type, codes and range of each variable from it.</Callout></>;
  const r = ds ? checkData(ds, vars, { id: idCol || null }) : null;
  const rowsHit = r ? new Set(r.queries.map((q) => q.row)).size : 0;
  const save = () => setMsg(downloadText('data-queries.csv', toCsv([['Row', 'ID', 'Variable', 'Value', 'Problem', 'Resolution'], ...r.queries.map((q) => [q.row, q.id, q.variable, q.value, q.problem, ''])]), 'text/csv') ? 'Saved data-queries.csv.' : 'This browser did not allow the download.');
  return (
    <>
      <DataPanel compact examples={EXAMPLES} />
      {ds ? (
        <section class="panel stack" aria-labelledby="ck-h">
          <h2 id="ck-h">Check the data against the codebook</h2>
          <SelectField label="Column with the participant ID (for duplicates)" value={idCol} onChange={setId} options={[{ value: '', label: 'None' }, ...ds.columns.map((c) => ({ value: c.name, label: c.name }))]} />
        </section>
      ) : null}
      {r ? (
        <section class="panel stack result-panel" aria-labelledby="ckr-h" aria-live="polite">
          <div>
            <h2 id="ckr-h" style="margin-bottom:6px">{r.queries.length ? `${count(r.queries.length)} quer${r.queries.length > 1 ? 'ies' : 'y'} in ${count(rowsHit)} row${rowsHit > 1 ? 's' : ''}` : 'No problems found'}</h2>
            <p class="verdict-line mono">{count(ds.n)} rows; {count(r.summary.length)} of {count(vars.length)} codebook variables found in the data</p>
          </div>
          <DataTable wrap caption="By variable" columns={['Variable', 'Missing', 'Queries']} rows={r.summary.map((s) => [{ text: s.variable, cls: s.problems ? 'hl' : '' }, count(s.missing), count(s.problems)])} numeric={[1, 2]} />
          {r.queries.length ? (
            <DataTable wrap caption="Queries to check against the source documents" columns={['Row (ID)', 'Variable: value', 'Problem']}
              rows={r.queries.slice(0, SHOW).map((q) => [`${q.row} (${q.id})`, { text: `${q.variable}: ${q.value === '' ? 'blank' : q.value}`, cls: 'wn' }, { text: q.problem, cls: 'wn' }])}
              note={r.queries.length > SHOW ? `Showing the first ${count(SHOW)} of ${count(r.queries.length)}; the CSV has them all.` : undefined} />
          ) : null}
          {r.queries.length ? <div class="btn-row"><button type="button" class="btn ghost small" onClick={save}>Download the queries (CSV)</button></div> : null}
          {msg ? <p class="small" role="status">{msg}</p> : null}
          <Checks items={[
            r.notInData.length ? { ok: false, text: `In the codebook but not in the data: ${r.notInData.join(', ')}. Check the column names.` } : null,
            r.notInCodebook.length ? { text: `In the data but not in the codebook (not checked): ${r.notInCodebook.join(', ')}.` } : null,
            !idCol ? { text: 'Choose the ID column to look for duplicate records.' } : null,
            { text: 'Correct values against the source documents, not by guessing, and keep a log of each change with the reason (Van den Broeck and colleagues 2005).' },
          ]} />
          <Report label="For your methods section" text={`The dataset of ${count(ds.n)} records was checked against the codebook for values outside the permitted range, answers not among the listed codes, missing required values, invalid dates${idCol ? ' and duplicate IDs' : ''}; ${count(r.queries.length)} quer${r.queries.length === 1 ? 'y was' : 'ies were'} raised and resolved against the source documents [INSERT: how they were resolved].`} />
          <h3>References</h3>
          <Refs ids={['vandenBroeck2005']} refs={REFS} />
        </section>
      ) : null}
    </>
  );
}

export default function DataManagementTool({ preset, config }) {
  const [tab, setTab] = useState(() => pick(preset, 'data-management', 'tab', 'codebook'));
  const [plan, update] = usePlan(config?.id || 'research');
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }, { label: 'Prepare' }]} title="Data Management"
        lede="Write the codebook once, turn it into a REDCap data dictionary, an XLSForm for ODK or KoboToolbox, a data entry sheet and a paper form, and check the collected data against it." />
      <div class="stack">
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'codebook' ? <CodebookPanel plan={plan} update={update} /> : <CheckPanel plan={plan} />}
      </div>
    </div>
  );
}
