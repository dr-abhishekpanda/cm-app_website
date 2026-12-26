/* Tool: reporting checklists. Find the guideline for a study, fill in its checklist, look through a
 * pasted draft for each entry, and draw the PRISMA 2020 flow diagram. The checklists and the numbers of
 * the diagram are kept in the study plan (plan.reporting); a pasted draft is not kept anywhere. */
import { useState, useMemo, useEffect } from 'preact/hooks';
import { GUIDELINES, GROUPS, ELSEWHERE, MORE } from '../../engine/guidelines.js';
import { guidelineById, variantOf, entriesOf, checklistName, progressOf, guidelineBlocks } from '../../engine/reporting.js';
import { checkDraft, canCheck, PART_NAME, DRAFT_EXAMPLE } from '../../engine/draftcheck.js';
import { readFlow, flowText, prismaSvg, flowBlocks, FLOW_EXAMPLE } from '../../engine/prismaflow.js';
import { count, andList } from '../../engine/format.js';
import { PageHead, Seg, Callout, NumberField, SelectField, Icon } from '../../ui/core.jsx';
import { DataTable, Report, Refs, Disclose, Stats } from '../../ui/results.jsx';
import { SvgFigure } from '../../ui/figure.jsx';
import { usePlan } from '../../ui/plan.jsx';
import { REFS } from '../refs.js';
import { pick, toolHref } from '../presets.js';
import { planDesign, designName } from '../designs.js';
import { AIDS } from '../aids.js';
import { Checks } from './epishared.jsx';
import { obj, list, str, has, studyTitle, Area, Clear, SaveWord, StepLinks, WhereList, useDraft } from './planshared.jsx';

const TABS = [
  { value: 'find', label: 'Find the guideline' }, { value: 'checklist', label: 'Checklist' },
  { value: 'draft', label: 'Check a draft' }, { value: 'flow', label: 'PRISMA flow diagram' },
];
const some = (n, one, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`;
const fileName = (g) => `${g.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')}-checklist.docx`;

/** The guideline, variant and add-on in force: chosen, or taken from the design in the study plan. */
function inForce(R, plan) {
  const fromDesign = (planDesign(plan)?.report?.fill || []).filter((h) => h.tool === 'reporting' && h.preset.list).slice(-1)[0]?.preset || {};
  const g = guidelineById(R.list) || guidelineById(fromDesign.list) || GUIDELINES[0];
  const own = obj(R.variant)[g.id] || (fromDesign.list === g.id ? fromDesign.variant : null);
  const variant = variantOf(g, own)?.id, addOn = !!g.addOn && (typeof R.record === 'boolean' ? R.record : fromDesign.record === 'yes');
  return { g, variant, addOn, opts: { variant, addOn } };
}

/** The variant of a guideline and its add-on, where it has them. */
function Kind({ g, variant, addOn, R, setR }) {
  return (
    <>
      {g.variants ? <Seg label={g.choose} value={variant} onChange={(v) => setR({ variant: { ...obj(R.variant), [g.id]: v } })} options={g.variants.map((v) => ({ value: v.id, label: v.label }))} /> : null}
      {g.addOn ? <label class="check"><input type="checkbox" checked={addOn} onChange={(e) => setR({ record: e.currentTarget.checked })} /> {g.addOn.label}</label> : null}
    </>
  );
}

/* ---------------------------------------------------- find the guideline --- */

function FindPanel({ R, plan, modules }) {
  const ready = new Map(list(modules).filter((m) => m.status === 'ready').map((m) => [m.id, m.title]));
  const d = planDesign(plan), mine = (d?.report?.fill || []).filter((h) => ready.has(h.tool));
  const filled = (g) => { const { opts } = inForce({ ...R, list: g.id }, plan), p = progressOf(entriesOf(g, opts), obj(obj(R.where)[g.id])); return p.done ? ` ${p.done} of ${p.total} entries filled in.` : ''; };
  return (
    <>
      {d ? (
        <section class="panel stack result-panel" aria-labelledby="rf-h">
          <h2 id="rf-h">For your study</h2>
          <p class="flush">Your study plan names this design: {designName(d, plan.design?.variant).toLowerCase()}. {d.report ? <>Report it with {d.report.text}.</> : d.reportNote}</p>
          {mine.length ? <ul class="handovers">{mine.map((h) => <li><a class="handover" href={toolHref(h.tool, h.preset)}><span class="t">{h.label}</span><span class="d">{h.tool === 'reporting' ? 'Open it here' : `In ${ready.get(h.tool)}`}</span><Icon name="arrow" /></a></li>)}</ul> : null}
        </section>
      ) : null}
      <section class="panel stack" aria-labelledby="rg-h">
        <h2 id="rg-h">{d ? 'Every checklist in this app' : 'What kind of study is it?'}</h2>
        <p class="small flush">A reporting guideline lists what readers need to know. Look at it while you plan, fill it in while you write, and submit it with the paper if the journal asks.</p>
        {GROUPS.map((group) => {
          const here = GUIDELINES.filter((g) => g.group === group.id).map((g) => ({ href: toolHref('reporting', { tab: 'checklist', list: g.id }), name: g.name, use: `${g.use}.${filled(g)}` }));
          const there = ELSEWHERE.filter((g) => g.group === group.id && ready.has(g.tool)).map((g) => ({ href: toolHref(g.tool, g.preset), name: g.name, use: `${g.use}. In ${ready.get(g.tool)}.` }));
          const all = [...here, ...there];
          return all.length ? (
            <div>
              <h3>{group.label}</h3>
              <ul class="handovers two">{all.map((x) => <li><a class="handover" href={x.href}><span class="t">{x.name}</span><span class="d">{x.use}</span><Icon name="arrow" /></a></li>)}</ul>
            </div>
          ) : null;
        })}
        <Disclose title="Guidelines without a checklist here">
          <DataTable wrap add={false} columns={['Guideline', 'For']} rows={MORE.map((x) => [x.name, x.use])} />
          <p class="small">The EQUATOR Network keeps the full library: <a href="https://www.equator-network.org/" target="_blank" rel="noopener">equator-network.org</a>.</p>
          <Refs ids={MORE.map((x) => x.ref)} refs={REFS} />
        </Disclose>
      </section>
    </>
  );
}

/* ------------------------------------------------------------- checklist --- */

function ChecklistPanel({ R, setR, plan, modules, open }) {
  const now = inForce(R, plan), { g, opts } = now;
  const where = obj(obj(R.where)[g.id]), entries = entriesOf(g, opts), p = progressOf(entries, where);
  const setWhere = (w) => setR({ where: { ...obj(R.where), [g.id]: w } });
  const titles = new Map(list(modules).filter((m) => m.status === 'ready').map((m) => [m.id, m.title]));
  const link = (x) => { const [tool, preset, words] = AIDS[g.id]?.[x.no] || []; return tool && titles.has(tool) ? { href: toolHref(tool, preset), label: words || `Open ${titles.get(tool)}` } : null; };
  const sections = [...new Set(entries.map((x) => x.section))];
  const words = Object.fromEntries(Object.entries(where).map(([k, v]) => [k, str(v)]));
  const refs = [...g.refs, ...(now.addOn ? g.addOn.refs : [])];
  /* A design can need a checklist that is in another tool: CONSORT for trials, COREQ for interviews. */
  const d = planDesign(plan), own = d?.report?.fill || [];
  const away = !R.list || own.some((h) => h.preset.list === g.id) ? own.filter((h) => h.tool !== 'reporting' && titles.has(h.tool)) : [];
  return (
    <>
      {away.length ? <Callout mark="Your design"><p>{designName(d, plan.design?.variant)}. See also: {away.map((h, i) => <>{i ? '; ' : ''}<a href={toolHref(h.tool, h.preset)}>{h.label}</a> ({titles.get(h.tool)})</>)}.</p></Callout> : null}
      <section class="panel stack" aria-labelledby="rc-h">
        <h2 id="rc-h">Where is each entry reported?</h2>
        <SelectField label="Guideline" value={g.id} onChange={(v) => setR({ list: v })} options={GUIDELINES.map((x) => ({ value: x.id, label: `${x.name}: ${x.use[0].toLowerCase()}${x.use.slice(1)}` }))} />
        <Kind {...now} R={R} setR={setR} />
        <p class="small flush">Give the page or section, or say why an entry does not apply. The items are described in our words.{g.note ? ` ${g.note}` : ''}</p>
        {sections.map((s, i) => {
          const items = entries.filter((x) => x.section === s), n = progressOf(items, where).done;
          return <Disclose key={`${g.id}${s}`} title={`${s}: ${n} of ${items.length}`} open={i === 0}><WhereList items={items.map((x) => ({ id: x.id, n: x.no, name: x.name, what: `${x.what}.`, link: link(x) }))} where={where} setWhere={setWhere} /></Disclose>;
        })}
      </section>
      <section class="panel stack result-panel" aria-labelledby="rcr-h" aria-live="polite">
        <div>
          <h2 id="rcr-h" style="margin-bottom:6px">{p.done === p.total ? 'Every entry has a place' : `${p.done} of ${p.total} entries filled in`}</h2>
          <p class="verdict-line mono">{checklistName(g, opts)}</p>
        </div>
        {p.done && p.blank.length ? <p class="flush">Still blank: {p.blank.join(', ')}.</p> : null}
        <SaveWord blocks={guidelineBlocks(g, opts, words, { title: studyTitle(plan), credit: refs.map((id) => REFS[id].text).join(' ') })} file={fileName(g)} title={`${g.name} checklist`} label="Download the checklist (.docx)" />
        {canCheck(g) ? <p class="small flush">Is the paper written? <a href={toolHref('reporting', { tab: 'draft', list: g.id })} onClick={(e) => open(e, 'draft')}>Check the draft</a> to fill in the places.</p> : null}
        <p class="small flush">A checklist says what to report. It does not score how well a study was done.</p>
        {p.done ? <Clear key={g.id} label="Clear the checklist" yes={`Yes, clear ${some(p.done, 'entry', 'entries')}`} onClear={() => setWhere({})} /> : null}
        <h3>References</h3>
        <Refs ids={refs} refs={REFS} />
      </section>
    </>
  );
}

/* --------------------------------------------------------- check a draft --- */

const CHECKED = GUIDELINES.filter(canCheck);

function DraftPanel({ R, setR, plan, modules, draft, setDraft, open }) {
  const picked = inForce(R, plan), now = canCheck(picked.g) ? picked : inForce({ ...R, list: CHECKED[0].id }, plan), { g, opts } = now;
  const r = useMemo(() => checkDraft(g, opts, draft), [g, opts.variant, opts.addOn, draft]);
  const [msg, setMsg] = useState(''), [before, setBefore] = useState(null);
  const where = obj(obj(R.where)[g.id]), hits = r.rows.filter((x) => x.hit), missed = r.rows.filter((x) => !x.hit);
  const sections = [...new Set(r.rows.map((x) => x.section))], parts = r.draft.parts, blank = !has(draft);
  const main = ['introduction', 'methods', 'results', 'discussion'], absent = main.filter((x) => !parts.includes(x));
  const fill = () => {
    const next = { ...where }; let n = 0;
    setBefore(where);
    for (const x of hits) if (!has(next[x.id])) { next[x.id] = x.hit.place; n += 1; }
    setR({ list: g.id, where: { ...obj(R.where), [g.id]: next } });
    setMsg(`${some(n, 'entry', 'entries')} filled in${n < hits.length ? `; ${hits.length - n} already had a place and ${hits.length - n === 1 ? 'was' : 'were'} left alone` : ''}. Replace each place with its page number before you submit.`);
  };
  const type = (t) => { setDraft(t); setMsg(''); };
  return (
    <>
      <section class="panel stack" aria-labelledby="rd-h">
        <h2 id="rd-h">Paste your draft</h2>
        <p class="small flush">Copy the whole paper from Word, headings included. For each entry the app looks for words that usually go with it and shows the sentence it found. The draft stays on this device and is not saved. Two guidelines can be checked: STROBE for observational studies, PRISMA 2020 for systematic reviews.</p>
        <Seg label="Check it against" value={g.id} onChange={(v) => { setMsg(''); setR({ list: v }); }} options={CHECKED.map((x) => ({ value: x.id, label: x.name }))} />
        <Kind {...now} R={R} setR={(x) => { setMsg(''); setR(x); }} />
        <Area id="rd-text" label="The text of the paper" value={draft} onInput={type} rows={8} placeholder="Title, abstract, introduction, methods, results, discussion" />
        <div class="btn-row">
          {blank ? <button type="button" class="btn ghost small" onClick={() => { if (g.id !== 'strobe') setR({ list: 'strobe' }); type(DRAFT_EXAMPLE); }}>Load an example draft (made up)</button>
            : <button type="button" class="btn ghost small" onClick={() => type('')}>Remove the draft</button>}
        </div>
      </section>
      {blank ? null : (
        <section class="panel stack result-panel" aria-labelledby="rdr-h" aria-live="polite">
          <div>
            <h2 id="rdr-h" style="margin-bottom:6px">Words found for {r.found} of {r.total} entries</h2>
            <p class="verdict-line mono">{checklistName(g, opts)}; {some(r.draft.words, 'word')} read</p>
          </div>
          <Callout mark="Read each one"><p>The check shows where to look. It cannot tell whether an entry is reported well, and it can miss one that is worded differently. In eight published papers kept aside to test it, 92 of every 100 sentences it showed were about the right entry.</p></Callout>
          <Checks items={[
            absent.length === main.length ? { ok: false, text: 'No section headings were found, so the whole text was searched for every entry. Put Introduction, Methods, Results and Discussion on lines of their own for a closer check.' }
              : absent.length ? { ok: false, text: `No heading was found for: ${andList(absent.map((x) => PART_NAME[x].toLowerCase()))}. Entries that belong there may be missed.` } : null,
            missed.length ? { ok: false, text: `Nothing found for ${missed.map((x) => x.no).join(', ')}. Look for these first; each says below what to report.` } : { ok: true, text: 'Words were found for every entry.' },
          ]} />
          {hits.length ? <div class="btn-row"><button type="button" class="btn primary" onClick={fill}>Put these places in the checklist</button></div> : null}
          {msg ? <p class="small flush" role="status">{msg} <a href={toolHref('reporting', { tab: 'checklist', list: g.id })} onClick={(e) => open(e, 'checklist')}>Open the checklist</a></p> : null}
          {msg ? <div><button type="button" class="btn ghost small" onClick={() => { setR({ where: { ...obj(R.where), [g.id]: before } }); setMsg(''); }}>Undo</button></div> : null}
          {list(modules).some((m) => m.id === 'proof' && m.status === 'ready') ? <p class="small flush">The same draft can be checked for its numbers and its style: <a href={toolHref('proof', {})}>open Numbers and Style of a Draft</a>.</p> : null}
          {sections.map((s, i) => {
            const items = r.rows.filter((x) => x.section === s);
            return (
              <Disclose key={`${g.id}${s}`} title={`${s}: ${items.filter((x) => x.hit).length} of ${items.length} found`} open={i === 0}>
                <div class="ckl">{items.map((x) => (
                  <div class="ckrow">
                    <p><strong>{x.no}</strong> {x.name}</p>
                    {x.hit ? <p class="small"><span class="place">{x.hit.place}:</span> {x.hit.before}{x.hit.match ? <mark>{x.hit.match}</mark> : null}{x.hit.after}</p>
                      : <p class="small missing"><span class="place">Not found:</span> {x.what}.</p>}
                  </div>
                ))}</div>
              </Disclose>
            );
          })}
        </section>
      )}
    </>
  );
}

/* -------------------------------------------------- PRISMA flow diagram --- */

const known = (x) => (x === null ? '\u2014' : count(x));
const bad = (v) => (has(v) && !/^\d{1,9}$/.test(str(v).replace(/[,\s]/g, '')) ? 'Enter a whole number' : undefined);

/** Names with counts: databases, registers, other sources, reasons. */
function Rows({ label, value, name, one, placeholder, onChange, add, long }) {
  const rows = list(value).length ? list(value).map(obj) : [{}];
  const set = (i, patch) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div role="group" aria-label={label}>
      <span class="label">{label}</span>
      <div class="nrows">
        {rows.map((r, i) => (
          <div class={`nrow${long ? ' long' : ''}`}>
            <input type="text" aria-label={`${one} ${i + 1}`} placeholder={i ? '' : placeholder} value={str(r[name])} onInput={(e) => set(i, { [name]: e.currentTarget.value })} />
            <input type="text" inputMode="numeric" autocomplete="off" aria-label={`Number, ${one.toLowerCase()} ${i + 1}`} aria-invalid={bad(r.n) ? 'true' : 'false'} placeholder="n" value={str(r.n)} onInput={(e) => set(i, { n: e.currentTarget.value })} />
            <button type="button" class="btn ghost small" aria-label={`Remove ${one.toLowerCase()} ${i + 1}`} disabled={rows.length === 1 && !has(r[name]) && !has(r.n)} onClick={() => onChange(rows.filter((_, j) => j !== i))}>{'\u00d7'}</button>
          </div>
        ))}
      </div>
      {rows.some((r) => bad(r.n)) ? <p class="err" role="alert">Enter whole numbers in the second column.</p> : null}
      <button type="button" class="btn ghost small" onClick={() => onChange([...rows, {}])}><Icon name="plus" /> {add}</button>
    </div>
  );
}

function FlowPanel({ R, setR, plan }) {
  const f = obj(R.flow), set = (patch) => setR({ flow: { ...f, ...patch } });
  const r = readFlow(f), { v } = r, any = v.found !== null, blank = !Object.values(f).some((x) => (Array.isArray(x) ? x.some((y) => Object.values(obj(y)).some(has)) : x === true || has(x)));
  const wrong = r.checks.filter((c) => c.ok === false).length;
  /** A box; when it is empty and the others give the number, the number is shown in it in grey. */
  const N = (k, label) => <NumberField label={label} value={str(f[k])} inputMode="numeric" error={bad(f[k])} placeholder={r.made.includes(k) ? count(v[k]) : ''} onInput={(x) => set({ [k]: x })} />;
  return (
    <>
      <section class="panel stack" aria-labelledby="pf-h">
        <h2 id="pf-h">What the search found</h2>
        <p class="small flush">Type the numbers you have. A number in grey is worked out from the others; type your own over it and the app checks that it fits.</p>
        <Rows label="Records from each database" value={f.databases} name="name" one="Database" placeholder="PubMed" add="Add a database" onChange={(databases) => set({ databases })} />
        <Rows label="Records from each register" value={f.registers} name="name" one="Register" placeholder="CTRI" add="Add a register" onChange={(registers) => set({ registers })} />
        <h3>Removed before screening</h3>
        <div class="fields nums">{N('dup', 'Duplicates')}{N('auto', 'Automation tools')}{N('gone', 'Other reasons')}</div>
        <h3>Screening</h3>
        <div class="fields nums">{N('screened', 'Records screened')}{N('out', 'Records excluded')}{N('sought', 'Reports sought')}{N('missing', 'Reports not retrieved')}{N('assessed', 'Reports read in full')}</div>
        <Rows long label="Reports excluded after full text, by reason" value={f.reasons} name="why" one="Reason" placeholder="Wrong population" add="Add a reason" onChange={(reasons) => set({ reasons })} />
        <h3>Included</h3>
        <div class="fields nums">{N('studies', 'Studies included')}{N('reports', 'Reports of these studies')}</div>
        <label class="check"><input type="checkbox" checked={r.more} onChange={(e) => set({ more: e.currentTarget.checked })} /> Studies were also looked for in other ways, such as websites or citations</label>
        {r.more ? (
          <>
            <Rows label="Records from each other source" value={f.sources} name="name" one="Source" placeholder="Citation searching" add="Add a source" onChange={(sources) => set({ sources })} />
            <div class="fields nums">{N('xsought', 'Reports sought there')}{N('xmissing', 'Not retrieved')}{N('xassessed', 'Read in full')}</div>
            <Rows long label="Reports from other sources excluded, by reason" value={f.xreasons} name="why" one="Reason from other sources" placeholder="No data on the outcome" add="Add a reason" onChange={(xreasons) => set({ xreasons })} />
          </>
        ) : null}
        <label class="check"><input type="checkbox" checked={r.update} onChange={(e) => set({ update: e.currentTarget.checked })} /> This review updates an earlier version</label>
        {r.update ? <div class="fields nums">{N('oldStudies', 'Studies in the earlier version')}{N('oldReports', 'Reports in the earlier version')}</div> : null}
        {blank ? <div><button type="button" class="btn ghost small" onClick={() => setR({ flow: JSON.parse(JSON.stringify(FLOW_EXAMPLE)) })}>Load an example (made up)</button></div>
          : <Clear label="Clear the numbers" yes="Yes, clear every number" onClear={() => setR({ flow: {} })} />}
      </section>
      <section class="panel stack result-panel" aria-labelledby="pfr-h" aria-live="polite">
        {r.errors.length ? <><h2 id="pfr-h">Correct the numbers first</h2><Callout kind="warn" mark="Check"><p>{r.errors.join(' ')}</p></Callout></>
          : !any ? <><h2 id="pfr-h">The diagram appears here</h2><p class="flush">Begin with the number of records from each database.</p></>
          : (
            <>
              <div>
                <h2 id="pfr-h" style="margin-bottom:6px">{wrong ? `${some(wrong, 'number does', 'numbers do')} not fit` : v.studies === null ? 'The numbers fit so far' : 'The numbers fit'}</h2>
                <p class="verdict-line mono">{some(v.found, 'record')} found{v.studies === null ? '' : `, ${some(v.studies, 'study', 'studies')} included`}</p>
              </div>
              <Stats items={[['Records found', count(v.found)], ['Screened', known(v.screened)], ['Assessed in full', known(v.assessed)], ['Reports included', known(v.reports)]]} />
              <Checks items={r.checks} />
              <SvgFigure svg={prismaSvg(r)} file="prisma-2020-flow-diagram" label={`PRISMA 2020 flow diagram. ${flowText(r)}`} />
              <Report text={flowText(r)} />
              <SaveWord blocks={flowBlocks(r, { title: studyTitle(plan), credit: REFS.prisma2020.text })} file="study-selection.docx" title="Study selection" label="Download the numbers and tables (.docx)" />
              <h3>References</h3>
              <Refs ids={['prisma2020', 'prisma2020EE']} refs={REFS} />
            </>
          )}
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ page --- */

const STEPS = [
  ['writing', { tab: 'manuscript' }, 'Writing the Paper', 'A manuscript with a prompt for every item that is still open'],
  ['results-text', {}, 'Results to Text and Table 1', 'Table 1 and the sentences for the results section'],
  ['ethics', { tab: 'registration' }, 'Ethics and Registration', 'CTRI registration, which several guidelines ask you to report'],
  ['literature', { tab: 'search' }, 'Literature Search and References', 'The full search strategy, and the reference list'],
  ['appraisal', { tab: 'all' }, 'Critical Appraisal and Risk of Bias', 'The judgements for each study, as PRISMA items 11 and 18 ask'],
  ['grade', { tab: 'table' }, 'Certainty of Evidence (GRADE)', 'The summary of findings table, for PRISMA items 15 and 22'],
  ['meta-analysis', {}, 'Meta-Analysis', 'Pooled estimates, heterogeneity, forest and funnel plots'],
  ['economics', { tab: 'options' }, 'Costs and Cost-Effectiveness', 'The numbers that CHEERS asks for: costs, ratios and their uncertainty'],
];

export default function ReportingTool({ preset, config, modules }) {
  const [tab, setTab] = useState(() => pick(preset, 'reporting', 'tab', 'find'));
  const [draft, setDraft] = useDraft();
  const [plan, update] = usePlan(config?.id || 'research');
  const asked = { list: pick(preset, 'reporting', 'list', null), variant: pick(preset, 'reporting', 'variant', null), record: pick(preset, 'reporting', 'record', null) };
  /* A link can ask for a checklist: it opens with that one, which is then the one in the study plan. */
  const [linked, setLinked] = useState(!!asked.list);
  const saved = obj(plan.reporting);
  const R = linked ? { ...saved, list: asked.list, ...(asked.variant ? { variant: { ...obj(saved.variant), [asked.list]: asked.variant } } : {}), ...(asked.record ? { record: true } : {}) } : saved;
  const setR = (patch) => { setLinked(false); update({ reporting: { ...R, ...patch } }); };
  useEffect(() => { if (linked) setR({}); }, []);
  // Between the checklist and the draft without a new page, which would lose the pasted text.
  const open = (e, to) => { e.preventDefault(); setTab(to); window.scrollTo(0, 0); };
  const props = { R, setR, plan, modules, open };
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }, { label: 'Report' }]} title="Reporting Checklists"
        lede="Find the guideline for your study, fill in its checklist, see what a draft leaves out, and draw the PRISMA flow diagram of a review." />
      <div class="stack">
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'find' ? <FindPanel {...props} />
          : tab === 'checklist' ? <ChecklistPanel {...props} />
          : tab === 'draft' ? <DraftPanel {...props} draft={draft} setDraft={setDraft} />
          : <FlowPanel {...props} />}
        <StepLinks modules={modules} title="Other steps in reporting a study" steps={STEPS} />
      </div>
    </div>
  );
}
