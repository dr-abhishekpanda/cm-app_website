/* Tool: timeline and budget. How long the field work takes; the activities month by month, with a figure
 * (Gantt chart) and an editable table for Word; and the budget by head and year with its justification, as a
 * Word file and as a workbook with formulas. Kept in the study plan (plan.project). */
import { useState } from 'preact/hooks';
import {
  fieldPlan, fieldError, fieldText, tenth, KINDS, STARTS, draftTasks, readTasks, spanOf, monthOfPeriod, timelineChecks, timelineText, ganttSvg, ganttLabel, timelineBlocks, MOST_TASKS,
  HEADS, MOST_LINES, readBudget, budgetTotals, budgetChecks, budgetTable, budgetText, budgetBlocks, budgetSheets, draftLines, rupeesInWords, money,
} from '../../engine/project.js';
import { periodDates } from '../../engine/stepped.js';
import { xlsxBytes, XLSX_TYPE } from '../../engine/xlsx.js';
import { count, parseNumber } from '../../engine/format.js';
import { PageHead, Seg, Callout, Field, NumberField, SelectField, TextField, Tick, downloadText, useId } from '../../ui/core.jsx';
import { DataTable, Report, Refs, Disclose, Stats } from '../../ui/results.jsx';
import { SvgFigure } from '../../ui/figure.jsx';
import { usePlan } from '../../ui/plan.jsx';
import { REFS } from '../refs.js';
import { pick } from '../presets.js';
import { planDesign } from '../designs.js';
import { paperFor } from '../../engine/manuscript.js';
import { titleOf } from '../paper.js';
import { Checks } from './epishared.jsx';
import { obj, list, str, has, Area, Clear, SaveWord, StepLinks } from './planshared.jsx';

const TABS = [{ value: 'field', label: 'Field work' }, { value: 'timeline', label: 'Timeline' }, { value: 'budget', label: 'Budget' }];
const opts = (xs) => xs.map(([value, label]) => ({ value, label }));
const num = (v) => (has(v) ? parseNumber(str(v)) : NaN);

/* What the fields hold until something is typed; the numbers are common in district surveys, and are there to be changed. */
const FIELD = { mode: 'visit', n: '', nr: '10', places: '', teams: '1', workers: '2', perDay: '', days: '20', lost: '10', sites: '1', eligible: '', agree: '', follow: '0', within: '' };
/** The field work of the plan: the fields as typed, as numbers, and the result. */
function readField(plan) {
  const saved = obj(obj(plan.project).field), want = str(obj(obj(plan.ethics).consent).number), f = Object.fromEntries(Object.entries(FIELD).map(([k, d]) => [k, typeof saved[k] === 'string' ? saved[k] : k === 'n' && /^[\d,\s]+$/.test(want) ? want : d]));
  f.mode = f.mode === 'clinic' ? 'clinic' : 'visit';
  const q = { mode: f.mode, ...Object.fromEntries(Object.keys(FIELD).filter((k) => k !== 'mode').map((k) => [k, num(f[k])])) };
  return { f, q, p: fieldPlan(q), typed: Object.keys(saved).length > 0 };
}
/** The kind of study, for the first drafts. */
function startOf(plan, mode) {
  const d = planDesign(plan), paper = d ? paperFor(d) : null;
  return paper === 'trial' ? 'trial' : paper === 'qualitative' ? 'qualitative' : ['review', 'scoping'].includes(paper) ? 'review' : obj(obj(plan.ethics).review).source === 'records' ? 'records' : mode === 'clinic' ? 'clinic' : 'visit';
}

/* --------------------------------------------------------- field work --- */

function FieldPanel({ F, setPart, goto }) {
  const { f, q, p } = F, clinic = f.mode === 'clinic', set = (k) => (v) => setPart('field', { ...f, [k]: v });
  const err = (k, optional) => (has(f[k]) || !optional ? (has(f[k]) ? fieldError(k, q[k]) || undefined : undefined) : undefined);
  const N = (k, label, more = {}) => <NumberField label={label} value={f[k]} onInput={set(k)} error={err(k, more.optional)} inputMode={more.dec ? 'decimal' : 'numeric'} placeholder={more.placeholder} />;
  const what = clinic ? ['site', 'sites', 'Sites'] : ['team', 'teams', 'Teams'], chosen = clinic ? q.sites : q.teams;
  return (
    <>
      <section class="panel stack" aria-labelledby="fw-h">
        <h2 id="fw-h">How will you reach people?</h2>
        <Seg name="How people are reached" value={f.mode} onChange={set('mode')} options={[{ value: 'visit', label: 'We visit homes, villages or schools' }, { value: 'clinic', label: 'Patients come to a clinic' }]} />
        <div class="fields nums">
          {N('n', 'People to study', { placeholder: '385' })}
          {clinic ? <>{N('sites', 'Clinics or hospitals')}{N('eligible', 'Eligible patients a month', { dec: true, placeholder: '40' })}{N('agree', 'Agree to take part, %', { dec: true, placeholder: '60' })}</>
            : <>{N('nr', 'Absent or refuse, %', { dec: true })}{N('places', 'Villages or schools', { optional: true, placeholder: '30' })}{N('teams', 'Teams')}{N('workers', 'Workers in a team')}{N('perDay', 'People per worker a day', { dec: true, placeholder: '8' })}{N('days', 'Working days a month')}{N('lost', 'Days lost, %', { dec: true })}</>}
          {N('follow', 'Months of follow-up', { dec: true })}
          {N('within', 'Months you have', { optional: true, dec: true, placeholder: 'Optional' })}
        </div>
        <p class="small flush">{clinic ? 'Eligible patients are those of one site. Count them in the register of the last three months instead of guessing.' : 'Days are lost to rain, festivals and second visits. Time a few interviews in the pilot, with the walk between houses, before you trust the number for one day.'}</p>
      </section>
      {p.missing ? null : (
        <section class="panel stack result-panel" aria-labelledby="fr-h" aria-live="polite">
          <div>
            <h2 id="fr-h" style="margin-bottom:6px">{tenth(p.months)} {tenth(p.months) === '1' ? 'month' : 'months'} with {count(chosen)} {chosen === 1 ? what[0] : what[1]}</h2>
            <p class="verdict-line mono">{q.follow > 0 ? `${tenth(p.total)} months with the follow-up` : clinic ? `${tenth(p.perMonth)} participants a month` : `${count(p.teamDays)} team-days`}</p>
          </div>
          <Stats items={clinic ? [['Participants a month', tenth(p.perMonth)], ['Patients to ask', count(p.asked)]] : [['People to approach', count(p.approach)], ...(p.places ? [['Days in each place', count(p.daysPerPlace)]] : []), ['Team-days', count(p.teamDays)], ['Person-days', count(p.personDays)]]} />
          {p.needed ? <Checks items={[p.needed <= chosen ? { ok: true, text: `It fits in the ${tenth(q.within)} months you have.` } : { ok: false, text: `To finish in ${tenth(q.within)} months you need ${count(p.needed)} ${p.needed === 1 ? what[0] : what[1]}.` }]} /> : null}
          <DataTable caption={`Months needed, by number of ${what[1]}`} columns={[what[2], 'Months']} numeric={[1]} rows={p.rows.map((r) => [count(r.x), tenth(r.months)])} />
          {clinic ? <Callout mark="Slower"><p>Enrolment is often slower than planned. Of 151 trials funded by a British public programme, 56% reached their target, and half of them enrolled fewer than one participant per centre per month (Walters 2017).</p></Callout> : null}
          <Report label="For your protocol: field work" text={fieldText(p, q)} />
          <div class="btn-row"><button type="button" class="btn primary small" onClick={goto}>Next: the timeline</button></div>
          {clinic ? <><h3>References</h3><Refs ids={['walters2017']} refs={REFS} /></> : null}
        </section>
      )}
    </>
  );
}

/* ----------------------------------------------------------- timeline --- */

/** The heading over each column: letters of the months under their year, or numbers. */
function headsOf(length, start, unit) {
  if (!length) return [];
  const dates = periodDates(length, { start, every: 1, unit });
  return dates.map((d, j) => { const m = monthOfPeriod(start, j, unit); if (m === null) return { short: String(j + 1), group: '' }; const [day, mon, year] = d.from.split(' '); return unit === 'weeks' ? { short: day, group: `${mon} ${year}` } : { short: 'JFMAMJJASOND'[m], group: year }; });
}
const readTime = (plan) => { const s = obj(obj(plan.project).time), unit = s.unit === 'weeks' ? 'weeks' : 'months'; return { s, unit, start: str(s.start), period: num(s.period), ...readTasks(s.tasks) }; };

function TaskCard({ t, i, n, set, move, remove }) {
  const from = str(t.from), len = str(t.n), bad = (v) => has(v) && !/^\d{1,3}$/.test(v.trim());
  return (
    <div class="stack">
      <TextField long label="Activity" value={str(t.name)} onInput={(v) => set({ name: v })} />
      <div class="fields nums">
        <NumberField label="Begins in" value={from} inputMode="numeric" error={bad(from) || from === '0' ? 'A whole number from 1' : undefined} onInput={(v) => set({ from: v })} />
        <NumberField label="Lasts" value={len} inputMode="numeric" error={bad(len) || len === '0' ? 'A whole number from 1' : undefined} onInput={(v) => set({ n: v })} />
        <SelectField label="Kind" value={KINDS.some(([k]) => k === t.kind) ? t.kind : 'other'} onChange={(v) => set({ kind: v })} options={opts(KINDS)} />
        <TextField label="Who" value={str(t.who)} onInput={(v) => set({ who: v })} placeholder="Initials" />
      </div>
      <Tick label="Field work: people travel to villages or homes" checked={t.field === true} onChange={(v) => set({ field: v })} />
      <div class="btn-row">
        <button type="button" class="btn ghost small" disabled={i === 0} onClick={() => move(-1)}>Move up</button>
        <button type="button" class="btn ghost small" disabled={i === n - 1} onClick={() => move(1)}>Move down</button>
        <button type="button" class="btn ghost small" onClick={remove}>Remove</button>
      </div>
    </div>
  );
}

function TimelinePanel({ plan, F, setPart, title }) {
  const X = readTime(plan), { s, unit, start, tasks, bad, length } = X, set = (patch) => setPart('time', { ...s, ...patch }), raw = list(s.tasks).filter((t) => t && typeof t === 'object').slice(0, MOST_TASKS);
  const [added, setAdded] = useState(0), [ask, setAsk] = useState(false), dateId = useId('d'), type = STARTS.some(([k]) => k === s.type) ? s.type : startOf(plan, F.f.mode), one = unit === 'weeks' ? 'week' : 'month';
  const draft = () => { const short = type === 'short'; set({ type, unit: short ? 'weeks' : 'months', tasks: draftTasks(type, { collect: F.p.missing ? 3 : F.p.months, follow: F.p.missing ? 0 : F.q.follow }) }); setAsk(false); };
  const edit = (i, patch) => set({ tasks: raw.map((t, k) => (k === i ? { ...t, ...patch } : t)) }), move = (i, d) => { const a = [...raw]; [a[i], a[i + d]] = [a[i + d], a[i]]; set({ tasks: a }); };
  const heads = headsOf(length, start, unit), wet = heads.map((_, j) => { const m = monthOfPeriod(start, j, unit); return m !== null && m >= 5 && m <= 8; }), periods = length ? periodDates(length, { start, every: 1, unit }) : [], dated = monthOfPeriod(start, 0, unit) !== null;
  const dates = dated && length ? `${periods[0].from} to ${periods[length - 1].to}` : '', text = timelineText(tasks, { unit, dates }), d = planDesign(plan);
  const checks = timelineChecks(tasks, { unit, start, period: X.period, need: !F.p.missing && F.typed ? F.p.months : null, trial: type === 'trial', review: type === 'review', open: type === 'qualitative' });
  const label = (t) => { const r = tasks.find((x) => x.i === raw.indexOf(t)); return `${has(t.name) ? str(t.name) : 'New activity'}${r ? ` (${spanOf(r, unit)})` : ': to finish'}`; };
  return (
    <>
      <section class="panel stack" aria-labelledby="tl-h">
        <h2 id="tl-h">The project</h2>
        <div class="fields">
          <Field label="Begins on (optional)" id={dateId}><input id={dateId} type="date" value={start} onInput={(e) => set({ start: e.currentTarget.value })} /></Field>
          <NumberField label={`${unit === 'weeks' ? 'Weeks' : 'Months'} you are given`} value={str(s.period)} inputMode="numeric" placeholder="Optional" error={has(s.period) && !(X.period >= 1 && X.period <= 120 && Number.isInteger(X.period)) ? 'A whole number from 1 to 120' : undefined} onInput={(v) => set({ period: v })} />
          <SelectField label="Count in" value={unit} onChange={(v) => set({ unit: v })} options={[{ value: 'months', label: 'Months' }, { value: 'weeks', label: 'Weeks' }]} />
          <SelectField label="First draft for" value={type} onChange={(v) => { set({ type: v }); setAsk(false); }} options={opts(STARTS)} />
        </div>
        <div class="btn-row">
          {raw.length && ask ? <><button type="button" class="btn ghost small" onClick={draft}>Yes, replace my activities</button><button type="button" class="btn ghost small" onClick={() => setAsk(false)}>Keep them</button></>
            : <button type="button" class={`btn small ${raw.length ? 'ghost' : 'primary'}`} onClick={() => (raw.length ? setAsk(true) : draft())}>{raw.length ? 'Write a new first draft' : 'Write a first draft'}</button>}
          {raw.length ? null : <button type="button" class="btn ghost small" onClick={() => { set({ tasks: [{ name: '', kind: 'other', from: '1', n: '1' }] }); setAdded(added + 1); }}>Start with an empty list</button>}
        </div>
        <p class="small flush">The first draft allows four months for ethics approval, takes the time for data collection from the field work, and guesses the rest: change it to fit your study.</p>
      </section>
      {raw.length ? (
        <section class="panel stack" aria-labelledby="ta-h">
          <h2 id="ta-h">Activities</h2>
          {raw.map((t, i) => <Disclose key={`${i}-${raw.length}`} title={label(t)} open={added > 0 && i === raw.length - 1}><TaskCard t={t} i={i} n={raw.length} set={(patch) => edit(i, patch)} move={(k) => move(i, k)} remove={() => set({ tasks: raw.filter((_, k) => k !== i) })} /></Disclose>)}
          <div class="btn-row">
            {raw.length < MOST_TASKS ? <button type="button" class="btn ghost small" onClick={() => { set({ tasks: [...raw, { name: '', kind: 'other', from: String(Math.max(1, length)), n: '1' }] }); setAdded(added + 1); }}>Add an activity</button> : null}
          </div>
        </section>
      ) : null}
      {tasks.length ? (
        <section class="panel stack result-panel" aria-labelledby="tr-h" aria-live="polite">
          <div>
            <h2 id="tr-h" style="margin-bottom:6px">{count(length)} {length === 1 ? one : unit}, {count(tasks.length)} {tasks.length === 1 ? 'activity' : 'activities'}</h2>
            <p class="verdict-line mono">{dates || 'Give the first day to see the dates'}</p>
          </div>
          <SvgFigure file="timeline" svg={ganttSvg({ tasks, heads, unit, wet })} narrow={ganttSvg({ tasks, heads, unit, wet }, 320)} label={ganttLabel(tasks, unit)} />
          <Checks items={[...checks, ...(bad.length ? [{ ok: false, text: `${bad.length === 1 ? 'One activity is' : `${count(bad.length)} activities are`} not in the figure yet: give a name, a start and a length.` }] : [])]} />
          <Report label="For your protocol: timeline" text={text} />
          <SaveWord blocks={timelineBlocks({ title, tasks, heads, unit, text, fieldWork: F.p.missing || !F.typed ? '' : fieldText(F.p, F.q) })} file="timeline.docx" title="Timeline" label="Download the timeline (.docx)" />
          <p class="small flush">The figure is for a protocol. The Word file has the same timeline as a table that you can edit.</p>
          {tasks.some((t) => t.kind === 'ethics') ? <Callout mark="Ethics"><p>At a large teaching hospital in Mumbai, approval came a median of 102 days after submission before the pandemic (middle half 93 to 151), and 130 days during it (78 to 205) (Shetty 2024). Ask your own committee how long it takes, and when it meets.</p></Callout> : null}
          <h3>References</h3>
          <Refs ids={['shettyIEC', ...(d && d.family === 'trials' ? ['walters2017'] : [])]} refs={REFS} />
        </section>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------- budget --- */

function LineCard({ l, i, years, set, remove }) {
  const staff = l.head === 'staff', q = list(l.qty), bad = (v) => (has(v) && !/^\d{1,12}(\.\d{1,4})?$/.test(str(v).replace(/[,\s\u20b9]/g, '')) ? 'Enter a number' : undefined);
  return (
    <div class="stack">
      <TextField long label="Item" value={str(l.item)} onInput={(v) => set({ item: v })} />
      <div class="fields nums">
        <NumberField label={staff ? 'Pay for a month (\u20b9)' : 'Price (\u20b9)'} value={str(l.rate)} error={bad(l.rate)} onInput={(v) => set({ rate: v })} />
        {staff ? <NumberField label="How many people" value={str(l.n)} placeholder="1" inputMode="numeric" error={bad(l.n)} onInput={(v) => set({ n: v })} /> : <TextField label="For one" value={str(l.unit)} onInput={(v) => set({ unit: v })} placeholder="test, day, trip" />}
        {Array.from({ length: years }, (_, y) => <NumberField label={`${staff ? 'Months' : 'How many'}${years > 1 ? `, year ${y + 1}` : ''}`} value={str(q[y])} error={bad(q[y])} onInput={(v) => set({ qty: Array.from({ length: Math.max(years, q.length) }, (_x, k) => (k === y ? v : str(q[k]))) })} />)}
      </div>
      <Area id={`bl-why-${i}`} label="Why the study needs it" rows={2} value={str(l.why)} onInput={(v) => set({ why: v })} placeholder={staff ? 'What they will do, and why the department cannot do it' : 'What it is for, and why it costs this much: quotation, rate contract, rule'} />
      <div class="btn-row"><button type="button" class="btn ghost small" onClick={remove}>Remove {has(l.item) ? str(l.item) : 'this line'}</button></div>
    </div>
  );
}

function BudgetPanel({ plan, F, setPart, title }) {
  const s = obj(obj(plan.project).budget), X = readTime(plan), b = readBudget(X.unit === 'months' && X.length > 12 && !s.years ? { ...s, years: Math.min(5, Math.ceil(X.length / 12)) } : s), t = budgetTotals(b), set = (patch) => setPart('budget', { ...s, ...patch }), raw = list(s.lines).filter((l) => l && typeof l === 'object').slice(0, MOST_LINES);
  const [added, setAdded] = useState(null), [msg, setMsg] = useState(''), pct = (k) => (has(s[k]) && !(num(s[k]) >= 0 && num(s[k]) <= 50) ? 'Enter 0 to 50' : undefined), type = STARTS.some(([k]) => k === obj(obj(plan.project).time).type) ? obj(obj(plan.project).time).type : startOf(plan, F.f.mode);
  const field = F.typed && !F.p.missing ? F.p : null, collect = X.tasks.filter((x) => x.kind === 'collect'), months = X.unit === 'months' ? X.length : 0;
  const add = (head) => { set({ lines: [...raw, { head, item: '', unit: '', rate: '', n: '', qty: [], why: '' }] }); setAdded(raw.length); };
  const save = () => { const heads = headsOf(X.length, X.start, X.unit); setMsg(downloadText('budget.xlsx', xlsxBytes(budgetSheets(b, t, { title, tasks: X.tasks, heads, unit: X.unit }), { title: 'Budget' }), XLSX_TYPE) ? 'Saved budget.xlsx.' : 'This browser did not allow the download; copy the table instead.'); };
  const T = budgetTable(b, t), checks = budgetChecks(b, t, { visits: !!field && F.f.mode === 'visit', months, collect: collect.length && X.unit === 'months' ? Math.max(...collect.map((x) => x.from + x.n - 1)) - Math.min(...collect.map((x) => x.from)) + 1 : 0, trial: type === 'trial' });
  return (
    <>
      <section class="panel stack" aria-labelledby="bu-h">
        <h2 id="bu-h">The rules of the grant</h2>
        <Seg label="Years" value={b.years} onChange={(v) => set({ years: v })} options={[1, 2, 3, 4, 5].map((y) => ({ value: y, label: String(y) }))} />
        <div class="fields">
          <NumberField label={'Most it can cost (\u20b9)'} value={str(s.ceiling)} placeholder="Optional" error={has(s.ceiling) && !(b.ceiling > 0) ? 'Enter a number' : undefined} onInput={(v) => set({ ceiling: v })} />
          <NumberField label="Contingency, %" value={str(s.cont)} placeholder="0" error={pct('cont')} onInput={(v) => set({ cont: v })} />
          <NumberField label="Overheads, %" value={str(s.over)} placeholder="0" error={pct('over')} onInput={(v) => set({ over: v })} />
          {b.years > 1 ? <NumberField label="Rise in pay a year, %" value={str(s.rise)} placeholder="0" error={pct('rise')} onInput={(v) => set({ rise: v })} /> : null}
        </div>
        {b.over > 0 ? <Seg label="Overheads are taken on" value={b.base} onChange={(v) => set({ base: v })} options={[{ value: 'all', label: 'All costs' }, { value: 'noequip', label: `All but ${b.names.equipment.toLowerCase()}` }]} /> : null}
        <Disclose title="Names of the heads, as in the form of the funder"><div class="fields">{HEADS.map(([k, name, what]) => <TextField label={name} value={str(obj(s.names)[k])} placeholder={name} hint={what} onInput={(v) => set({ names: { ...obj(s.names), [k]: v } })} />)}</div></Disclose>
        <p class="small flush">Read the instructions of the funder first: they fix the heads, the pay of project staff, the share for equipment, and what is not paid at all.</p>
      </section>
      <section class="panel stack" aria-labelledby="bl-h">
        <h2 id="bl-h">What you will pay for</h2>
        {raw.length ? null : (
          <>
            <p class="small flush">Begin with a list of what a study like yours usually needs. {field ? 'Its numbers come from the field work and the timeline' : 'Fill in the field work and the timeline first, and it takes the numbers from there'}; the prices are yours to find.</p>
            <div class="btn-row"><button type="button" class="btn primary small" onClick={() => set({ lines: draftLines({ field, q: F.q, tasks: X.tasks, years: b.years, trial: type === 'trial', unit: X.unit }) })}>Write a first list, without prices</button></div>
          </>
        )}
        {HEADS.map(([id]) => { const own = raw.map((l, i) => [l, i]).filter(([l]) => (HEADS.some(([k]) => k === l.head) ? l.head : 'recurring') === id); return (raw.length ? (
          <div class="stack" key={id}>
            <h3>{b.names[id]}</h3>
            {own.map(([l, i]) => { const r = t.lines[i]; return <Disclose key={`${i}-${raw.length}`} title={`${has(l.item) ? str(l.item) : 'New line'}: ${r?.known ? money(r.total) : 'to finish'}`} open={added === i}><LineCard l={{ ...l, head: id }} i={i} years={b.years} set={(patch) => set({ lines: raw.map((x, k) => (k === i ? { ...x, ...patch } : x)) })} remove={() => { set({ lines: raw.filter((_, k) => k !== i) }); setAdded(null); }} /></Disclose>; })}
            {raw.length < MOST_LINES ? <div class="btn-row"><button type="button" class="btn ghost small" onClick={() => add(id)}>Add to {b.names[id].toLowerCase()}</button></div> : null}
          </div>
        ) : null); })}
        {raw.length ? null : <div class="btn-row"><button type="button" class="btn ghost small" onClick={() => add('staff')}>Start with an empty line</button></div>}
      </section>
      {raw.length ? (
        <section class="panel stack result-panel" aria-labelledby="br-h" aria-live="polite">
          <div>
            <h2 id="br-h" style="margin-bottom:6px">{money(t.grand)}</h2>
            <p class="verdict-line mono">{rupeesInWords(t.grand)}</p>
          </div>
          <Checks items={checks} />
          <DataTable wrap caption="Budget by head and year" columns={T.columns} numeric={T.columns.map((_, i) => i).slice(1)} rows={T.rows} />
          <Report label="For your proposal: budget" text={budgetText(b, t)} />
          <h3>Take it with you</h3>
          <SaveWord blocks={budgetBlocks(b, t, { title })} file="budget.docx" title="Budget and justification" label="Download the budget and justification (.docx)" />
          <div class="btn-row"><button type="button" class="btn primary" onClick={save}>Download the workbook (.xlsx)</button></div>
          {msg ? <p class="small" role="status">{msg}</p> : null}
          <p class="small flush">The workbook has a formula behind every sum, so that you can go on working in Excel. Ask a colleague to add it up once more before you send it.</p>
          <h3>References</h3>
          <Refs ids={['patilBudget', ...(type === 'trial' ? ['icmr2017'] : [])]} refs={REFS} />
        </section>
      ) : null}
    </>
  );
}

/* ---------------------------------------------------------------- page --- */

const STEPS = [
  ['sample-size', {}, 'Sample size', 'How many people the study needs, which decides the field work'],
  ['sampling', { tab: 'sample' }, 'Sampling', 'Which villages, schools or patients'],
  ['ethics', { tab: 'review' }, 'Ethics and registration', 'The approval that everything else waits for'],
  ['data-management', { tab: 'codebook' }, 'Codebook and forms', 'What the field team will fill in'],
];

export default function GrantTool({ preset, config, modules }) {
  const [tab, setTab] = useState(() => pick(preset, 'grant', 'tab', 'field'));
  const [plan, update] = usePlan(config?.id || 'research'), P = obj(plan.project), setPart = (k, v) => update({ project: { ...P, [k]: v } }), F = readField(plan), title = titleOf(plan);
  const props = { plan, F, setPart, title, goto: () => { setTab('timeline'); window.scrollTo(0, 0); } }, used = { field: 'the field work', timeline: 'the timeline', budget: 'the budget' }[tab], key = tab === 'timeline' ? 'time' : tab;
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }, { label: 'Prepare' }]} title="Timeline and Budget"
        lede="How long the field work takes, what happens in which month, and what it costs, with a reason for every line: for a grant, a thesis or a district survey." />
      <div class="stack">
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'field' ? <FieldPanel {...props} /> : tab === 'timeline' ? <TimelinePanel {...props} /> : <BudgetPanel {...props} />}
        {Object.keys(obj(P[key])).length ? <Clear key={tab} label={`Clear ${used}`} yes={`Yes, clear ${used}`} onClear={() => setPart(key, {})} /> : null}
        <StepLinks modules={modules} title="Other steps" steps={STEPS} />
      </div>
    </div>
  );
}
