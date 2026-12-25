/* Tool: critical appraisal and risk of bias. Take the tool that suits the kind of study, judge each
 * study with a reason, see all studies in one figure with the text for the review, and compare two
 * reviewers. Kept in the study plan (plan.appraisal), with a list of studies for each tool. */
import { useState, useEffect } from 'preact/hooks';
import {
  LEVELS, KINDS, TOOLS, APPRAISAL_EXAMPLE, toolById, toolName, kindOf, levelsOf, markOf, labelOf, ruleOf, overallLevels, overallOf, overallWords,
  nameOf, studiesOf, isDone, needsReason, methodsText, resultsText, trafficSvg, barsSvg, studyBlocks, appraisalBlocks, readTable, judgementsText, compare, agreementText,
} from '../../engine/appraisal.js';
import { count, fixed, andList } from '../../engine/format.js';
import { PageHead, Seg, Callout, TextField, SelectField, Icon, CopyButton } from '../../ui/core.jsx';
import { DataTable, Report, Refs, Disclose, Stats } from '../../ui/results.jsx';
import { SvgFigure } from '../../ui/figure.jsx';
import { usePlan } from '../../ui/plan.jsx';
import { REFS } from '../refs.js';
import { pick, toolHref } from '../presets.js';
import { Checks } from './epishared.jsx';
import { obj, str, has, studyTitle, Area, Clear, Note, SaveWord, StepLinks } from './planshared.jsx';

const TABS = [{ value: 'one', label: 'Judge a study' }, { value: 'all', label: 'All studies' }, { value: 'two', label: 'Two reviewers' }];
const some = (n, one, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`;
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const credit = (tool) => tool.refs.map((id) => REFS[id].text).join(' ');
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const what = (tool) => (tool.kind === 'domains' ? 'domain' : tool.kind === 'stars' || tool.rule === 'amstar2' ? 'item' : 'question');
const marked = (tool, s) => tool.items.filter((x) => markOf(tool, s, x)).length;
const bare = (tool, s) => tool.items.filter((x) => needsReason(markOf(tool, s, x)) && !has(obj(s.notes)[x.id]));
const itemName = (x) => `${x.fit ? 'Applicability: ' : `${x.id}. `}${x.name}`;

/** Where a study stands: its overall judgement, or how far the reader has come. */
function standing(tool, s) {
  const o = overallOf(tool, s), n = marked(tool, s);
  if (!n) return 'not begun';
  if (!isDone(tool, s)) return `${n} of ${tool.items.length} judged`;
  return tool.rule === 'stars' ? `${o.text} stars` : tool.rule === 'jbi' ? `${o.text} met` : o.level ? overallWords(tool, o.level) : 'judged';
}

/* -------------------------------------------------------- judge a study --- */

function Item({ tool, x, study, setStudy }) {
  const m = markOf(tool, study, x), marks = obj(study.marks), notes = obj(study.notes);
  const set = (v) => { const next = { ...marks }; if (v === m) delete next[x.id]; else next[x.id] = v; setStudy({ marks: next }); };
  return (
    <div class="ckrow">
      <p>{x.fit ? null : <strong>{x.id}</strong>} {x.fit ? <strong>{x.name}</strong> : x.name}{x.critical ? <span class="small"> (critical)</span> : null}</p>
      {x.look.map((q) => <p class="small">{q}</p>)}
      <div class="jrow">
        <Seg name={`Judgement, ${itemName(x)}`} value={m} onChange={set} options={levelsOf(tool, x).map((l) => ({ value: l, label: labelOf(x, l) }))} />
        <Note label={`Reason, ${itemName(x)}`} placeholder="Reason, with the page" value={str(notes[x.id])} onInput={(v) => setStudy({ notes: { ...notes, [x.id]: v } })} />
      </div>
    </div>
  );
}

/** A list of studies, or a table with the judgements, pasted from Excel or from the other reviewer. */
function PasteStudies({ tool, onAdd }) {
  const [text, setText] = useState(''), [msg, setMsg] = useState('');
  const add = () => {
    const r = readTable(tool, text), n = r.studies.filter((s) => Object.keys(s.marks).length).length;
    if (!r.studies.length) { setMsg('No studies read. Put the name of one study on each line.'); return; }
    onAdd(r.studies); setText('');
    setMsg(`${some(r.studies.length, 'study', 'studies')} added${n ? `, ${count(n)} with judgements` : ''}.${r.unread.length ? ` Not read: ${r.unread.slice(0, 5).join('; ')}${r.unread.length > 5 ? ' and more' : ''}.` : ''}`);
  };
  return (
    <Disclose title="Paste a list of studies">
      <p class="small">One study on each line. A table from Excel can bring the judgements too: the name, then one column for each {what(tool)}, in the order of the tool.</p>
      <textarea class="paste" rows={4} aria-label="Paste studies" spellcheck={false} value={text} onInput={(e) => setText(e.currentTarget.value)} />
      <div class="btn-row"><button type="button" class="btn primary small" disabled={!text.trim()} onClick={add}>Add these studies</button></div>
      {msg ? <p class="small" role="status">{msg}</p> : null}
    </Disclose>
  );
}

function OnePanel({ tool, setTool, setS, studies, at, blank, onExample }) {
  const kind = kindOf(tool.id), listed = studies.length ? studies : [{}], study = listed[at] || {};
  const setStudy = (patch) => setS({ studies: listed.map((s, i) => (i === at ? { ...s, ...patch } : s)), at });
  const go = (i, patch = {}) => { setS({ ...patch, at: i }); setTimeout(() => { const h = document.getElementById('aj-h'); if (h) { h.scrollIntoView(); h.focus({ preventScroll: true }); } }, 0); };
  const addOne = () => go(listed.length, { studies: [...listed, {}] });
  const main = tool.items.filter((x) => !x.fit), fit = tool.items.filter((x) => x.fit), levels = overallLevels(tool);
  const r = ruleOf(tool, study), o = overallOf(tool, study), rf = ruleOf(tool, study, true), n = marked(tool, study), done = isDone(tool, study), missing = bare(tool, study), name = nameOf(study, at);
  const head = o.level ? cap(overallWords(tool, o.level)) : done ? cap(standing(tool, study)) : n ? `${n} of ${tool.items.length} judged` : 'The overall judgement appears here';
  const own = (label, k, rule) => (
    <SelectField label={label} value={levels.includes(study[k]) ? study[k] : ''} onChange={(v) => setStudy({ [k]: v || undefined })}
      options={[{ value: '', label: rule.level ? `By the tool's rule: ${LEVELS[rule.level].label.toLowerCase()}` : "By the tool's rule" }, ...levels.map((l) => ({ value: l, label: `My own: ${LEVELS[l].label.toLowerCase()}` }))]} />
  );
  return (
    <>
      <section class="panel stack" aria-labelledby="ak-h">
        <h2 id="ak-h">What are you appraising?</h2>
        <SelectField label="Kind of study" value={kind.id} onChange={(v) => setTool(KINDS.find((k) => k.id === v).tools[0])} options={KINDS.map((k) => ({ value: k.id, label: k.label }))} />
        {kind.tools.length > 1 ? <Seg label="Tool" value={tool.id} onChange={setTool} options={kind.tools.map((id) => { const t = toolById(id), twin = kind.tools.some((o2) => o2 !== id && toolById(o2).name === t.name); return { value: id, label: !twin || !t.variant ? t.name : t.name === 'RoB 2' ? `${t.name}, ${t.variant.split(' ')[0]}` : cap(t.variant) }; })} /> : null}
        <p class="small flush">{kind.why} You are using {tool.full}.</p>
        <Callout mark="Before you begin"><p>{tool.note} The questions here are in our words{tool.site ? <>; the official form is at <a href={tool.site[1]} target="_blank" rel="noopener">{tool.site[0]}</a></> : null}.</p></Callout>
      </section>
      <section class="panel stack" aria-labelledby="as-h">
        <h2 id="as-h">{listed.length > 1 ? `Studies (${count(listed.length)})` : 'Study'}</h2>
        {listed.length > 1 ? <SelectField label="Study to judge" value={String(at)} onChange={(v) => setS({ at: Number(v) })} options={listed.map((s, i) => ({ value: String(i), label: `${nameOf(s, i)}: ${standing(tool, s)}` }))} /> : null}
        <TextField label={listed.length > 1 ? 'Its name' : 'Name of the study'} value={str(study.name)} placeholder="Author and year" onInput={(v) => setStudy({ name: v })} />
        <div class="btn-row">
          <button type="button" class="btn ghost small" disabled={listed.some((s) => !has(s.name) && !marked(tool, s))} onClick={() => setS({ studies: [...listed, {}], at: listed.length })}><Icon name="plus" /> Add a study</button>
          {blank ? <button type="button" class="btn ghost small" onClick={onExample}>Load an example (made up)</button> : null}
        </div>
        <PasteStudies tool={tool} onAdd={(more) => { const kept = listed.filter((s) => has(s.name) || marked(tool, s)); setS({ studies: [...kept, ...more], at: kept.length }); }} />
        {listed.length > 1 ? <Clear key={`${tool.id}${at}`} label="Remove this study" yes={`Yes, remove ${name}`} no="Keep it" onClear={() => setS({ studies: listed.filter((_, i) => i !== at), at: Math.max(0, at - 1) })} /> : null}
      </section>
      <section class="panel stack" aria-labelledby="aj-h">
        <h2 id="aj-h" tabindex="-1">{has(study.name) ? name : `Judge ${listed.length > 1 ? name.toLowerCase() : 'the study'}`}</h2>
        <div class="ckl">{main.map((x) => <Item key={`${tool.id}${at}${x.id}`} tool={tool} x={x} study={study} setStudy={setStudy} />)}</div>
        {fit.length ? <><h3>Applicability</h3><p class="small flush">Concerns that the study does not fit your question, whatever its risk of bias.</p><div class="ckl">{fit.map((x) => <Item key={`${tool.id}${at}${x.id}`} tool={tool} x={x} study={study} setStudy={setStudy} />)}</div></> : null}
      </section>
      <section class="panel stack result-panel" aria-labelledby="ar-h" aria-live="polite">
        <div>
          <h2 id="ar-h" style="margin-bottom:6px">{head}</h2>
          <p class="verdict-line mono">{name}; {toolName(tool)}{o.level && !done ? `; ${n} of ${tool.items.length} judged` : ''}</p>
        </div>
        {n ? (
          <>
            {r.note ? <p class="flush">{r.note}</p> : null}
            {levels.length ? (fit.length ? <div class="fields pair">{own('Overall judgement', 'overall', r)}{own('Overall applicability', 'overallFit', rf)}</div> : own(tool.rule === 'amstar2' ? 'Overall confidence' : 'Overall judgement', 'overall', r)) : null}
            <Checks items={[
              missing.length ? { ok: false, text: `Give the reason, with the page, for ${andList(missing.map((x) => (x.fit ? `applicability (${x.name.toLowerCase()})` : `${what(tool)} ${x.id}`)))}.` } : null,
              o.own ? { ok: null, text: `Your overall judgement differs from the tool's rule${r.level ? ` (${LEVELS[r.level].label.toLowerCase()})` : ''}: say why in the review.` } : null,
              done && !missing.length ? { ok: true, text: 'Every judgement is made, and each concern has its reason.' } : null,
            ]} />
            <SaveWord blocks={studyBlocks(tool, study, at, { credit: credit(tool) })} file={`appraisal-${slug(name)}.docx`} title={`Appraisal of ${name}`} label="Download this form (.docx)" />
          </>
        ) : <p class="flush">Choose a judgement for each {what(tool)} above, and note the reason with the page. Press a judgement again to take it back.</p>}
        <div class="btn-row">
          {at + 1 < listed.length ? <button type="button" class="btn ghost small" onClick={() => go(at + 1)}>Next study: {nameOf(listed[at + 1], at + 1)}</button> : n ? <button type="button" class="btn ghost small" onClick={addOne}><Icon name="plus" /> Judge another study</button> : null}
        </div>
        <h3>References</h3>
        <Refs ids={tool.refs} refs={REFS} />
      </section>
    </>
  );
}

/* ---------------------------------------------------------- all studies --- */

/** How many studies the PRISMA flow diagram counts, if it has been filled in. */
const inFlow = (plan) => { const t = str(obj(obj(plan.reporting).flow).studies).replace(/[,\s]/g, ''); return /^\d+$/.test(t) ? Number(t) : null; };

function AllPanel({ A, setA, tool, setTool, S, setS, studies, plan, onExample, blank }) {
  const [view, setView] = useState('each');
  const used = TOOLS.filter((t) => studiesOf(obj(A.sets)[t.id]).some((s) => marked(t, s))), begun = studies.filter((s) => marked(tool, s)), done = studies.filter((s) => isDone(tool, s)), colour = A.colour === true;
  if (!begun.length) {
    return (
      <section class="panel stack result-panel" aria-labelledby="ag-h">
        <h2 id="ag-h">The figure appears here</h2>
        <p class="flush">{used.length ? `No study is judged yet with ${tool.full}.` : 'Judge at least one study first. All studies are then shown together, with the text for the methods and the results.'}</p>
        {used.length ? <div class="btn-row">{used.map((t) => <button type="button" class="btn ghost small" onClick={() => setTool(t.id)}>Show {toolName(t)}</button>)}</div> : null}
        {blank ? <div><button type="button" class="btn ghost small" onClick={onExample}>Load an example (made up)</button></div> : null}
      </section>
    );
  }
  const text = resultsText(tool, studies), pic = view === 'each' ? trafficSvg(tool, studies, { colour }) : barsSvg(tool, studies, { colour }), agree = agreementText(obj(S.first)), listed = used.reduce((t, x) => t + studiesOf(obj(A.sets)[x.id]).length, 0), flow = inFlow(plan);
  const wanting = studies.map((s, i) => [nameOf(s, i), bare(tool, s).length]).filter(([, k]) => k), open = studies.map((s, i) => [nameOf(s, i), isDone(tool, s)]).filter(([, k]) => !k).map(([k]) => k), over = overallLevels(tool).length > 0, tail = ['stars', 'jbi'].includes(tool.rule);
  const names = (xs) => (xs.length > 6 ? `${xs.slice(0, 5).join('; ')} and ${count(xs.length - 5)} more` : xs.join('; '));
  return (
    <section class="panel stack result-panel" aria-labelledby="ag-h" aria-live="polite">
      <div>
        <h2 id="ag-h" style="margin-bottom:6px">{done.length === studies.length ? `${some(studies.length, ...tool.unit)} judged` : `${done.length} of ${some(studies.length, ...tool.unit)} complete`}</h2>
        <p class="verdict-line mono">{toolName(tool)}</p>
      </div>
      {used.length > 1 ? <SelectField label="Judged with" value={tool.id} onChange={setTool} options={used.map((t) => ({ value: t.id, label: `${toolName(t)} (${studiesOf(obj(A.sets)[t.id]).length})` }))} /> : null}
      <Seg label="Figure" value={view} onChange={setView} options={[{ value: 'each', label: 'Each study' }, { value: 'share', label: 'Share of studies' }]} />
      <label class="check"><input type="checkbox" checked={colour} onChange={(e) => setA({ colour: e.currentTarget.checked })} /> Green, yellow and red{view === 'each' ? ' (the marks stay, so it also reads in black and white)' : ''}</label>
      <SvgFigure left key={`${tool.id}${view}`} svg={pic} file={`${slug(toolName(tool))}-${view === 'each' ? 'studies' : 'shares'}`} label={`${view === 'each' ? 'Judgements for each study' : 'Share of studies with each judgement'}, ${toolName(tool)}. ${text}`} />
      <Checks items={[
        open.length ? { ok: false, text: `Not complete, and left out of the sentence below: ${names(open)}.` } : null,
        wanting.length ? { ok: false, text: `Reasons are missing for ${names(wanting.map(([n, k]) => `${n} (${k})`))}. Reviewers and editors ask for them.` } : null,
        flow !== null && flow > listed ? { ok: false, text: `Your PRISMA flow diagram includes ${some(flow, 'study', 'studies')}; ${count(listed)} ${listed === 1 ? 'is' : 'are'} listed here.` } : null,
        agree ? null : { ok: null, text: 'Two people should judge every study on their own. The tab "Two reviewers" compares them.' },
      ]} />
      <Report label="For your methods section" text={`${methodsText(tool)}${agree ? ` ${agree}` : ''}`} />
      {text ? <Report text={text} /> : <p class="small flush">With two complete studies or more, a sentence for the results appears here.</p>}
      <Disclose title="The judgements as a table">
        <DataTable columns={['Study', ...tool.items.map((x) => (x.fit ? `Applicability: ${x.name.toLowerCase()}` : tool.items.length > 9 ? x.id : `${x.id} ${x.name}`)), ...(over ? ['Overall'] : tail ? [tool.rule === 'stars' ? 'Stars' : 'Met'] : [])]}
          rows={studies.map((s, i) => [nameOf(s, i), ...tool.items.map((x) => labelOf(x, markOf(tool, s, x))), ...(over ? [overallOf(tool, s).text] : tail ? [ruleOf(tool, s).text] : [])])} />
      </Disclose>
      <SaveWord blocks={appraisalBlocks(tool, studies, { title: studyTitle(plan), credit: credit(tool), agreement: agree })} file={`${slug(toolName(tool))}.docx`} title="Risk of bias" label="Download the tables and text (.docx)" />
      <p class="small flush">Do not turn the judgements into a score. Use them: compare the pooled result with and without the studies at high risk, and carry them into <a href={toolHref('grade', { tab: 'rate' })}>the certainty of the evidence</a>.</p>
      <Clear key={tool.id} label="Clear these studies" yes={`Yes, clear ${some(studies.length, 'study', 'studies')}`} onClear={() => setS({ studies: [], at: 0, other: [], first: null, kept: {} })} />
      <h3>References</h3>
      <Refs ids={tool.refs} refs={REFS} />
    </section>
  );
}

/* -------------------------------------------------------- two reviewers --- */

function TwoPanel({ tool, S, setS, studies, open }) {
  const [text, setText] = useState(''), [msg, setMsg] = useState('');
  const begun = studies.some((s) => marked(tool, s)), other = studiesOf({ studies: S.other }), first = obj(S.first), kept = obj(S.kept);
  const c = compare(tool, studies, other), key = (d) => `${d.study}|${d.item.id}|${d.mine}|${d.theirs}`, left = c.differ.filter((d) => !kept[key(d)]), settled = first.pairs > 0 ? first.pairs - first.same - left.length : 0;
  const use = () => {
    const r = readTable(tool, text), k = compare(tool, studies, r.studies);
    if (!k.pairs) { setMsg(r.studies.length ? 'None of these studies has the name of one of yours and a judgement. Check the names, and that the tool is the same.' : 'No studies read.'); return; }
    setS({ other: r.studies.map((s) => ({ name: s.name, marks: s.marks })), first: { pairs: k.pairs, same: k.same, ...(Number.isFinite(k.kappa) ? { kappa: k.kappa } : {}) }, kept: {} });
    setText(''); setMsg(r.unread.length ? `Not read: ${r.unread.slice(0, 5).join('; ')}${r.unread.length > 5 ? ' and more' : ''}.` : '');
  };
  const take = (d) => setS({ studies: studies.map((s, i) => (i === d.at ? { ...s, marks: { ...obj(s.marks), [d.item.id]: d.theirs } } : s)) });
  return (
    <>
      <section class="panel stack" aria-labelledby="at-h">
        <h2 id="at-h">Judge apart, then compare</h2>
        <p class="flush">Two reviewers judge every study without seeing each other's answers. Then one sends the table below, and the other pastes it here.</p>
        {begun ? (
          <>
            <p class="small flush">Your judgements with {toolName(tool)}, as a table for the other reviewer or for Excel:</p>
            <div><CopyButton text={() => judgementsText(tool, studies)} label="Copy my judgements" /></div>
            <Area id="at-text" label="The other reviewer's judgements" value={text} rows={5} onInput={(v) => { setText(v); setMsg(''); }} hint="Paste the copied table: the name of the study, then its judgements" />
            <div class="btn-row"><button type="button" class="btn primary small" disabled={!text.trim()} onClick={use}>Compare</button></div>
            {msg ? <p class="small flush" role="status">{msg}</p> : null}
          </>
        ) : <p class="flush"><a href={toolHref('appraisal', { tab: 'one' })} onClick={(e) => open(e, 'one')}>Judge your studies</a> first.</p>}
      </section>
      {first.pairs > 0 && c.pairs ? (
        <section class="panel stack result-panel" aria-labelledby="ac-h" aria-live="polite">
          <div>
            <h2 id="ac-h" style="margin-bottom:6px">{left.length ? `${some(left.length, 'difference')} to settle` : 'No differences left'}</h2>
            <p class="verdict-line mono">{toolName(tool)}{settled > 0 ? `; ${count(settled)} settled` : ''}</p>
          </div>
          <Stats items={[['Judgements compared', count(first.pairs)], ['The same', `${count(first.same)} (${fixed((100 * first.same) / first.pairs, 0)}%)`], Number.isFinite(first.kappa) ? ['Kappa', fixed(first.kappa, 2)] : null]} />
          {left.length ? (
            <div class="ckl">{left.map((d) => (
              <div class="ckrow">
                <p><strong>{d.study}</strong>, {itemName(d.item)}</p>
                <p class="small"><span class="place">Yours:</span> {labelOf(d.item, d.mine).toLowerCase()}. <span class="place">Theirs:</span> {labelOf(d.item, d.theirs).toLowerCase()}.</p>
                <div class="btn-row">
                  <button type="button" class="btn ghost small" aria-label={`Keep ${labelOf(d.item, d.mine).toLowerCase()} for ${d.study}, ${d.item.name}`} onClick={() => setS({ kept: { ...kept, [key(d)]: true } })}>Keep {labelOf(d.item, d.mine).toLowerCase()}</button>
                  <button type="button" class="btn ghost small" aria-label={`Change to ${labelOf(d.item, d.theirs).toLowerCase()} for ${d.study}, ${d.item.name}`} onClick={() => take(d)}>Change to {labelOf(d.item, d.theirs).toLowerCase()}</button>
                </div>
              </div>
            ))}</div>
          ) : null}
          <Checks items={[
            c.missing.length ? { ok: false, text: `Not judged by the other reviewer, or named differently: ${c.missing.join('; ')}.` } : null,
            c.extra.length ? { ok: false, text: `Only in the other reviewer's table: ${c.extra.join('; ')}.` } : null,
            Number.isFinite(first.kappa) ? { ok: null, text: 'Kappa is shown without an interval, because the judgements of one study belong together. It describes the agreement; it does not test it.' } : null,
          ]} />
          <Report label="For your methods section" text={agreementText(first)} />
          <p class="small flush">These numbers are from before the discussion, and stay as they were when you settle a difference.</p>
        </section>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ page --- */

const STEPS = [
  ['grade', { tab: 'rate' }, 'Certainty of Evidence (GRADE)', 'Rate each outcome, and make the summary of findings table'],
  ['meta-analysis', {}, 'Meta-Analysis', 'Pool the studies, with and without those at high risk of bias'],
  ['reporting', { tab: 'flow' }, 'Reporting Checklists', 'The PRISMA 2020 checklist and flow diagram'],
  ['agreement', { tab: 'kappa' }, 'Agreement and Reliability', 'Kappa for each domain, with its confidence interval'],
];

export default function AppraisalTool({ preset, config, modules }) {
  const [tab, setTab] = useState(() => pick(preset, 'appraisal', 'tab', 'one'));
  const [plan, update] = usePlan(config?.id || 'research');
  const form = pick(preset, 'appraisal', 'form', null), [linked, setLinked] = useState(!!form);
  const saved = obj(plan.appraisal), A = linked ? { ...saved, tool: form } : saved;
  const tool = toolById(A.tool) || toolById(KINDS[0].tools[0]), S = obj(obj(A.sets)[tool.id]), studies = studiesOf(S), at = Math.min(Math.max(0, Number.isInteger(S.at) ? S.at : 0), Math.max(0, studies.length - 1));
  const setA = (patch) => { setLinked(false); update({ appraisal: { ...A, tool: tool.id, ...patch } }); };
  const setS = (patch) => setA({ sets: { ...obj(A.sets), [tool.id]: { ...S, ...patch } } });
  // A link can ask for a tool: that one is then the tool in the study plan.
  useEffect(() => { if (linked) setA({}); }, []);
  const open = (e, to) => { e.preventDefault(); setTab(to); window.scrollTo(0, 0); };
  const blank = !TOOLS.some((t) => studiesOf(obj(A.sets)[t.id]).length), onExample = () => setA({ tool: APPRAISAL_EXAMPLE.tool, sets: { [APPRAISAL_EXAMPLE.tool]: { studies: JSON.parse(JSON.stringify(APPRAISAL_EXAMPLE.studies)), at: 0 } } });
  const props = { A, setA, tool, setTool: (id) => setA({ tool: id }), S, setS, studies, at, plan, open, blank, onExample };
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }, { label: 'Synthesise' }]} title="Critical Appraisal and Risk of Bias"
        lede="Judge each study with the tool made for its design, show all of them in one figure with the text for your review, and settle the differences between two reviewers." />
      <div class="stack">
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'one' ? <OnePanel key={tool.id} {...props} />
          : tab === 'all' ? <AllPanel {...props} />
          : <TwoPanel key={tool.id} {...props} />}
        <StepLinks modules={modules} title="Other steps of a systematic review" steps={STEPS} />
      </div>
    </div>
  );
}
