/* Tool: trials and operational research. Planning: the intervention described by TIDieR, how
 * pragmatic the design is (PRECIS-2), the type of implementation study and its indicators.
 * Reporting: the participant flow with its diagram, and the CONSORT 2025 checklist. Everything is
 * kept in the study plan (plan.trials). */
import { useState } from 'preact/hooks';
import {
  CONSORT2025, consortBlocks, consortFlow, flowReport, flowSvg, FLOW_EXAMPLE,
  PRECIS2, precisSummary, precisSvg, PRECIS_EXAMPLE,
  TIDIER, tidierBlocks, tidierCount, TIDIER_EXAMPLE,
  PROCTOR, REAIM, HYBRIDS, hybridReport, outcomeName, indicatorChecks, indicatorBlocks, INDICATOR_EXAMPLE,
} from '../../engine/trials.js';
import { docxBytes, blocksText, DOCX_TYPE } from '../../engine/docx.js';
import { count } from '../../engine/format.js';
import { PageHead, Seg, Callout, TextField, NumberField, SelectField, CopyButton, Icon, downloadText } from '../../ui/core.jsx';
import { DataTable, Report, Refs, Disclose } from '../../ui/results.jsx';
import { SvgFigure } from '../../ui/figure.jsx';
import { usePlan } from '../../ui/plan.jsx';
import { REFS } from '../refs.js';
import { pick, toolHref } from '../presets.js';
import { planDesign, designName } from '../designs.js';
import { Checks, cap } from './epishared.jsx';

const TABS = [
  { value: 'intervention', label: 'Intervention' }, { value: 'precis', label: 'PRECIS-2' }, { value: 'implementation', label: 'Implementation' },
  { value: 'flow', label: 'Participant flow' }, { value: 'checklist', label: 'CONSORT checklist' },
];
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const list = (x) => (Array.isArray(x) ? x : []);
const str = (x) => (typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '');
const has = (x) => str(x).trim() !== '';
const pico = (plan) => obj(obj(plan.values).pico);
const studyTitle = (plan) => str(obj(obj(plan.ethics).consent).title);

function Area({ id, label, value, onInput, hint, rows = 3 }) {
  return (
    <div class="field">
      <label for={id}>{label}</label>
      <textarea id={id} rows={rows} value={value} aria-describedby={`${id}-h`} onInput={(e) => onInput(e.currentTarget.value)} />
      <div class="hint" id={`${id}-h`}>{hint}</div>
    </div>
  );
}

/** Buttons that save blocks as a Word file, or copy them as text. */
function SaveWord({ blocks, file, title, label = 'Download as Word (.docx)' }) {
  const [msg, setMsg] = useState('');
  const save = () => setMsg(downloadText(file, docxBytes(blocks, { title }), DOCX_TYPE) ? `Saved ${file}.` : 'This browser did not allow the download; copy the text instead.');
  return (
    <>
      <div class="btn-row">
        <button type="button" class="btn primary" onClick={save}>{label}</button>
        <CopyButton text={() => blocksText(blocks)} label="Copy the text" />
      </div>
      {msg ? <p class="small" role="status">{msg}</p> : null}
    </>
  );
}

/* ------------------------------------------------------ intervention --- */

function InterventionPanel({ T, setT, plan }) {
  const f = obj(T.tidier);
  const stage = T.stage === 'report' ? 'report' : 'protocol';
  const set = (patch) => setT({ tidier: { ...f, ...patch } });
  const { done, due } = tidierCount(f, stage);
  const fromPlan = str(pico(plan).I).trim();
  const empty = !TIDIER.some((it) => has(f[it.id]));
  return (
    <>
      <section class="panel stack" aria-labelledby="ti-h">
        <h2 id="ti-h">Describe the intervention</h2>
        <p class="small flush">The 12 items of TIDieR: enough for someone else to deliver the same intervention. Describe the comparison in the same way if it is more than usual care.</p>
        <Seg label="For" value={stage} onChange={(v) => setT({ stage: v })} options={[{ value: 'protocol', label: 'A protocol' }, { value: 'report', label: 'A report or paper' }]} />
        {empty ? (
          <div class="btn-row">
            {fromPlan ? <button type="button" class="btn ghost small" onClick={() => set({ name: fromPlan })}>Start from my study plan</button> : null}
            <button type="button" class="btn ghost small" onClick={() => setT({ tidier: { ...TIDIER_EXAMPLE } })}>Load an example</button>
          </div>
        ) : null}
        {TIDIER.map((it) => (it.after && stage === 'protocol' ? null : (
          <Area id={`ti-${it.id}`} label={`${it.n}. ${it.name}`} hint={`${it.hint}.`} rows={it.id === 'name' ? 2 : 3} value={str(f[it.id])} onInput={(v) => set({ [it.id]: v })} />
        )))}
        {stage === 'protocol' ? <p class="small flush">Items 10 (modifications) and 12 (how well it was delivered) are written when the study ends; switch to a report to fill them in.</p> : null}
        {!empty ? <div><button type="button" class="btn ghost small" onClick={() => setT({ tidier: {} })}>Clear all items</button></div> : null}
      </section>
      <section class="panel stack result-panel" aria-labelledby="tir-h" aria-live="polite">
        <div>
          <h2 id="tir-h" style="margin-bottom:6px">{count(done)} of {due} items complete</h2>
          <p class="verdict-line mono">An item with an [INSERT] in it is not counted yet</p>
        </div>
        <SaveWord blocks={tidierBlocks(f, { stage, title: studyTitle(plan) })} file="intervention-tidier.docx" title="Intervention description (TIDieR)" />
        <h3>References</h3>
        <Refs ids={['tidier']} refs={REFS} />
      </section>
    </>
  );
}

/* ---------------------------------------------------------- PRECIS-2 --- */

const SCORES = [1, 2, 3, 4, 5].map((v) => ({ value: v, label: String(v) }));

function PrecisPanel({ T, setT }) {
  const s = obj(T.precis);
  const r = precisSummary(s);
  return (
    <>
      <section class="panel stack" aria-labelledby="pr-h">
        <h2 id="pr-h">How close is the trial to usual care?</h2>
        <p class="small flush">Score each domain from 1 (very explanatory: ideal conditions, to see whether the intervention can work) to 5 (very pragmatic: usual conditions, to see whether it does). Neither end is better. The scores should fit the question the trial asks, and the people who will use the answer.</p>
        {r.scored ? null : <div><button type="button" class="btn ghost small" onClick={() => setT({ precis: { ...PRECIS_EXAMPLE } })}>Load an example</button></div>}
        {PRECIS2.map((d) => (
          <fieldset class="q">
            <legend>{d.name}</legend>
            <p class="small qhint">{d.q}</p>
            <div class="seg wide" role="group" aria-label={`${d.name}: 1 very explanatory to 5 very pragmatic`}>
              {SCORES.map((o) => <button type="button" aria-pressed={Number(s[d.id]) === o.value ? 'true' : 'false'} onClick={() => setT({ precis: { ...s, [d.id]: o.value } })}>{o.label}</button>)}
            </div>
          </fieldset>
        ))}
        {r.scored ? <div><button type="button" class="btn ghost small" onClick={() => setT({ precis: {} })}>Clear the scores</button></div> : null}
      </section>
      {r.scored ? (
        <section class="panel stack result-panel" aria-labelledby="prr-h" aria-live="polite">
          <div>
            <h2 id="prr-h" style="margin-bottom:6px">{r.missing.length ? `${count(r.scored)} of 9 domains scored` : `The design leans ${r.lean}`}</h2>
            <p class="verdict-line mono">{count(r.pragmatic)} at 4 or 5; {count(r.middle)} at 3; {count(r.explanatory)} at 1 or 2</p>
          </div>
          <SvgFigure fit file="precis-2-wheel" svg={precisSvg(s)} label={`PRECIS-2 wheel. ${PRECIS2.map((d) => `${d.name}: ${s[d.id] || 'not scored'}`).join('; ')}`} />
          {r.missing.length ? <Callout mark="To do"><p>Still to score: {r.missing.join(', ')}.</p></Callout> : null}
          <p class="small flush">Have two or more of the team score the design separately and settle the differences: a domain you disagree on is usually one the protocol leaves unclear.</p>
          {r.missing.length ? null : <Report label="For your protocol" text={r.sentence} />}
          <h3>References</h3>
          <Refs ids={['precis2']} refs={REFS} />
        </section>
      ) : null}
    </>
  );
}

/* ---------------------------------------------------- implementation --- */

const OUTCOME_OPTIONS = [
  { value: '', label: 'Choose an outcome' },
  ...REAIM.map((o) => ({ value: `reaim:${o.id}`, label: `RE-AIM: ${o.name}` })),
  ...PROCTOR.map((o) => ({ value: `proctor:${o.id}`, label: `Proctor: ${o.name}` })),
];
const outcomeOf = (r) => (r.framework === 'reaim' ? REAIM : r.framework === 'proctor' ? PROCTOR : []).find((o) => o.id === r.outcome);

function ImplementationPanel({ T, setT, plan }) {
  const h = HYBRIDS.find((x) => x.id === T.hybrid);
  const rows = list(T.indicators).map(obj);
  const setRow = (i, patch) => setT({ indicators: rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const used = rows.filter((r) => has(r.indicator));
  const issues = indicatorChecks(rows.map((r) => ({ ...r, indicator: str(r.indicator), numerator: str(r.numerator), denominator: str(r.denominator), source: str(r.source), when: str(r.when) })));
  const ofR = used.length ? new Set(used.filter((r) => r.framework === 'reaim').map((r) => r.outcome)) : new Set();
  const missingReaim = REAIM.filter((o) => !ofR.has(o.id)).map((o) => o.name);
  return (
    <>
      <section class="panel stack" aria-labelledby="im-h">
        <h2 id="im-h">What does the study ask first?</h2>
        <p class="small flush">Operational research looks for strategies, interventions or tools that improve the quality, effectiveness or coverage of the programme it is done in (Zachariah and colleagues 2009).</p>
        <div class="choices" role="group" aria-labelledby="im-h">
          {HYBRIDS.map((x) => <button type="button" aria-pressed={h?.id === x.id ? 'true' : 'false'} onClick={() => setT({ hybrid: x.id })}><span class="t">{x.ask}</span><span class="h">{x.sub}</span></button>)}
        </div>
      </section>
      {h ? (
        <section class="panel stack result-panel" aria-labelledby="imr-h" aria-live="polite">
          <div>
            <h2 id="imr-h" style="margin-bottom:6px">{h.name}</h2>
            <p class="verdict-line mono">{h.id === 'programme' ? 'Observational: nothing is assigned' : 'Effectiveness and implementation in one study'}</p>
          </div>
          <DataTable wrap caption={h.name} columns={['Part', 'What it means']} add={false} rows={[
            ['Primary aim', h.primary], ...(h.secondary ? [['Secondary aim', h.secondary]] : []), ['Who is assigned', h.unit], ['Compared with', h.compare], ['Methods', h.methods],
          ].map(([a, b]) => [a, { text: b, cls: 'wn' }])} />
          <div>
            <h3 class="sub">{h.id === 'programme' ? 'It fits when' : 'Check before you choose it'}</h3>
            <ul class="tight">{h.when.map((w) => <li class="small">{w}</li>)}</ul>
          </div>
          <Report label="For your protocol" text={hybridReport(h.id)} />
          <p class="small flush">{h.id === 'programme'
            ? 'Report it with STROBE. No intervention is assigned, so registration is optional; ethics review is still needed.'
            : 'If the investigators assign people or groups to anything, it is a trial: register it in CTRI before the first enrolment, and report it with CONSORT 2025. Report the implementation side with StaRI, which asks about both the intervention and the strategy for delivering it.'}</p>
          <h3>References</h3>
          <Refs ids={h.id === 'programme' ? ['zachariah2009', 'strobe'] : ['curran2012', 'stari2017', 'zachariah2009']} refs={REFS} />
        </section>
      ) : null}

      <section class="panel stack" aria-labelledby="in-h">
        <h2 id="in-h">Outcomes and indicators</h2>
        <p class="small flush">Choose an outcome from RE-AIM or from Proctor's list, then say how it will be counted, from which records, and when. A few that the programme will use are better than many.</p>
        {rows.map((r, i) => {
          const o = outcomeOf(r);
          return (
            <fieldset class="varcard">
              <legend>Indicator {i + 1}</legend>
              <SelectField label="Outcome" value={o ? `${r.framework}:${r.outcome}` : ''} options={OUTCOME_OPTIONS} onChange={(v) => { const [framework, outcome] = v.split(':'); setRow(i, { framework: framework || '', outcome: outcome || '' }); }}
                hint={o ? `${o.def}. ${o.measures ? `Usual sources: ${o.measures.toLowerCase()}.` : `Level: ${o.level.toLowerCase()}.`}` : undefined} />
              <TextField label="Indicator" value={str(r.indicator)} onInput={(v) => setRow(i, { indicator: v })} placeholder="Eligible villagers screened" />
              <div class="fields">
                <TextField label="Numerator" value={str(r.numerator)} onInput={(v) => setRow(i, { numerator: v })} />
                <TextField label="Denominator" value={str(r.denominator)} onInput={(v) => setRow(i, { denominator: v })} />
              </div>
              <div class="fields">
                <TextField label="Source of data" value={str(r.source)} onInput={(v) => setRow(i, { source: v })} placeholder="Register, HMIS, Nikshay, survey" />
                <TextField label="When" value={str(r.when)} onInput={(v) => setRow(i, { when: v })} placeholder="Monthly" />
              </div>
              <div><button type="button" class="btn ghost small" aria-label={`Remove indicator ${i + 1}`} onClick={() => setT({ indicators: rows.filter((_, j) => j !== i) })}>Remove</button></div>
            </fieldset>
          );
        })}
        <div class="btn-row">
          <button type="button" class="btn ghost small" onClick={() => setT({ indicators: [...rows, { framework: '', outcome: '', indicator: '', numerator: '', denominator: '', source: '', when: '' }] })}><Icon name="plus" /> Add an indicator</button>
          {rows.length ? null : <button type="button" class="btn ghost small" onClick={() => setT({ indicators: INDICATOR_EXAMPLE.map((x) => ({ ...x })) })}>Load an example</button>}
        </div>
      </section>
      {used.length ? (
        <section class="panel stack result-panel" aria-labelledby="inr-h" aria-live="polite">
          <h2 id="inr-h">{count(used.length)} {used.length === 1 ? 'indicator' : 'indicators'} planned</h2>
          <DataTable wrap caption="Implementation outcomes and indicators" columns={['Outcome', 'Indicator, source and time']} rows={used.map((r) => [outcomeName(r) || 'No outcome chosen', { text: [str(r.indicator), has(r.numerator) || has(r.denominator) ? `${str(r.numerator) || '[INSERT]'} / ${str(r.denominator) || '[INSERT]'}` : '', str(r.source), str(r.when)].filter(Boolean).join('; '), cls: 'wn' }])} />
          <Checks items={[
            ...issues.map((x) => ({ ok: false, text: x.text })),
            ...rows.map((r, i) => (has(r.indicator) && !outcomeName(r) ? { ok: false, text: `Row ${i + 1}: choose the outcome it measures.` } : null)),
            missingReaim.length && missingReaim.length < 5 ? { text: `No RE-AIM indicator yet for ${missingReaim.join(', ').toLowerCase()}. Not every study needs all five; say why any is left out.` } : null,
          ]} />
          <SaveWord blocks={indicatorBlocks(rows.map((r) => ({ ...r, indicator: str(r.indicator) })), { hybrid: h?.id, title: studyTitle(plan) })} file="implementation-indicators.docx" title="Implementation outcomes and indicators" />
          <h3>References</h3>
          <Refs ids={['proctor2011', 'reaim2019']} refs={REFS} />
        </section>
      ) : null}
    </>
  );
}

/* -------------------------------------------------- participant flow --- */

const bad = (v) => (has(v) && !/^\d+$/.test(str(v).trim()) ? 'Enter a whole number' : undefined);
const ARM = [['allocated', 'Allocated'], ['received', 'Received it'], ['notReceived', 'Did not receive it', 'notReceivedWhy'], ['lost', 'Lost to follow-up', 'lostWhy'], ['discontinued', 'Discontinued', 'discontinuedWhy'], ['analysed', 'Analysed'], ['excluded', 'Not analysed', 'excludedWhy']];
const ARM_CLUSTERS = [['clustersAllocated', 'Clusters allocated'], ['clustersReceived', 'Clusters treated'], ['clustersLost', 'Clusters lost'], ['clustersAnalysed', 'Clusters analysed']];

function FlowPanel({ T, setT, plan }) {
  const d = planDesign(plan);
  const f = obj(T.flow);
  const p = pico(plan);
  const arms = list(f.arms).length ? list(f.arms).map(obj) : [{ name: str(p.I) || 'Intervention' }, { name: str(p.C) || 'Comparison' }];
  const cluster = typeof f.cluster === 'boolean' ? f.cluster : d?.id === 'cluster-rct';
  const state = { ...f, cluster, arms };
  const set = (patch) => setT({ flow: { ...state, ...patch } });
  const setArm = (i, patch) => set({ arms: arms.map((a, j) => (j === i ? { ...a, ...patch } : a)) });
  const num = (k, label, i) => {
    const v = str(i === undefined ? f[k] : arms[i][k]);
    return <NumberField label={label} inputMode="numeric" value={v} error={bad(v)} onInput={(x) => (i === undefined ? set({ [k]: x }) : setArm(i, { [k]: x }))} />;
  };
  const r = consortFlow(state);
  const blank = !['assessed', 'randomised'].some((k) => has(f[k])) && !arms.some((a) => ARM.some(([k]) => has(a[k])));
  return (
    <>
      <section class="panel stack" aria-labelledby="fl-h">
        <h2 id="fl-h">Counts at each stage</h2>
        {d && ['crossover', 'stepped-wedge'].includes(d.id) ? <Callout mark="Note"><p>Your study plan names a {designName(d).toLowerCase()}. This diagram is for parallel groups; follow the diagram in the design's own CONSORT extension (CONSORT checklist tab).</p></Callout> : null}
        <div class="checklist"><label class="check"><input type="checkbox" checked={cluster} onChange={(e) => set({ cluster: e.currentTarget.checked })} /> Groups were randomised, such as villages or schools (count clusters too)</label></div>
        {blank ? <div><button type="button" class="btn ghost small" onClick={() => setT({ flow: { ...FLOW_EXAMPLE, arms: FLOW_EXAMPLE.arms.map((a) => ({ ...a })), cluster } })}>Load an example (invented counts)</button></div> : null}
        <fieldset class="varcard">
          <legend>Enrolment</legend>
          <div class="fields nums">
            {cluster ? num('clustersAssessed', 'Clusters assessed') : null}
            {num('assessed', 'Assessed for eligibility')}
            {num('notEligible', 'Not meeting the criteria')}
            {num('declined', 'Declined')}
            {num('otherReasons', 'Other reasons')}
          </div>
          {Number(f.otherReasons) > 0 ? <TextField label="What were the other reasons?" value={str(f.otherWhy)} onInput={(v) => set({ otherWhy: v })} /> : null}
          <div class="fields nums">
            {cluster ? num('clustersRandomised', 'Clusters randomised') : null}
            {num('randomised', 'Randomised')}
          </div>
        </fieldset>
        {arms.map((a, i) => (
          <fieldset class="varcard">
            <legend>{cap(str(a.name).trim()) || `Group ${i + 1}`}</legend>
            <TextField label="Name of the group" value={str(a.name)} onInput={(v) => setArm(i, { name: v })} />
            {cluster ? <div class="fields nums">{ARM_CLUSTERS.map(([k, label]) => num(k, label, i))}</div> : null}
            <div class="fields nums">{ARM.map(([k, label]) => num(k, label, i))}</div>
            {ARM.filter(([k, , w]) => w && Number(a[k]) > 0).map(([k, label, w]) => <TextField label={`${label}: reasons, with numbers`} value={str(a[w])} onInput={(v) => setArm(i, { [w]: v })} placeholder="left the area 6, withdrew 3" />)}
            {arms.length > 2 ? <div><button type="button" class="btn ghost small" onClick={() => set({ arms: arms.filter((_, j) => j !== i) })}>Remove this group</button></div> : null}
          </fieldset>
        ))}
        <div class="btn-row">
          {arms.length < 4 ? <button type="button" class="btn ghost small" onClick={() => set({ arms: [...arms, { name: `Group ${arms.length + 1}` }] })}><Icon name="plus" /> Add a group</button> : null}
          {blank ? null : <button type="button" class="btn ghost small" onClick={() => setT({ flow: { cluster } })}>Clear all counts</button>}
        </div>
      </section>
      {r.errors.length ? <Callout kind="warn" mark="Check"><ul style="margin:0;padding-left:1.1em">{r.errors.map((e) => <li>{e}</li>)}</ul></Callout> : (
        <section class="panel stack result-panel" aria-labelledby="flr-h" aria-live="polite">
          <div>
            <h2 id="flr-h" style="margin-bottom:6px">{blank ? 'A blank flow diagram' : r.checks.some((c) => c.ok === false) ? 'Some counts need checking' : 'Participant flow'}</h2>
            <p class="verdict-line mono">CONSORT 2025, items 22a and 22b{cluster ? ', with clusters at each stage' : ''}</p>
          </div>
          <SvgFigure file="participant-flow" svg={flowSvg(r)} label={blank ? 'Participant flow diagram with empty counts' : `Participant flow diagram. ${flowReport(r)}`} />
          {blank ? <p class="small flush">Fill in the counts above, or print the blank diagram and keep it up to date as the trial recruits.</p> : (
            <>
              <Checks items={r.checks} />
              <Report text={flowReport(r)} />
            </>
          )}
          <h3>References</h3>
          <Refs ids={cluster ? ['consort2025', 'consortCluster'] : ['consort2025']} refs={REFS} />
        </section>
      )}
    </>
  );
}

/* --------------------------------------------------------- checklist --- */

const EXTENSION = { 'cluster-rct': 'consortCluster', crossover: 'dwanCrossover', 'ni-trial': 'piaggioNI', 'stepped-wedge': 'hemmingSWReport' };

function ChecklistPanel({ T, setT, plan }) {
  const where = obj(T.where);
  const d = planDesign(plan);
  const ext = d ? EXTENSION[d.id] : null;
  const sections = [...new Set(CONSORT2025.map((c) => c.section))];
  const done = CONSORT2025.filter((c) => has(where[c.item])).length;
  const words = Object.fromEntries(Object.entries(where).map(([k, v]) => [k, str(v)]));
  return (
    <>
      <section class="panel stack" aria-labelledby="ck-h">
        <h2 id="ck-h">Where is each item reported?</h2>
        <p class="small flush">Give the page or section, or say why the item does not apply. Use it while you write, then submit the filled checklist with the paper.</p>
        {ext ? <Callout mark="Also use"><p>Your study plan names a {designName(d).toLowerCase()}: its CONSORT extension adds items to these. The extensions were written for CONSORT 2010, and stay in use until they are brought into line with CONSORT 2025.</p></Callout> : null}
        {sections.map((s, i) => {
          const items = CONSORT2025.filter((c) => c.section === s);
          const n = items.filter((c) => has(where[c.item])).length;
          return (
            <Disclose title={`${s}: ${n} of ${items.length}`} open={i === 0}>
              <div class="ckl">{items.map((c) => (
                <div class="ckrow">
                  <p><strong>{c.item}</strong> {c.topic}</p>
                  <p class="small">{c.text}</p>
                  <input type="text" aria-label={`Item ${c.item}, ${c.topic}: reported in`} placeholder="Page or section" value={str(where[c.item])} onInput={(e) => setT({ where: { ...where, [c.item]: e.currentTarget.value } })} />
                </div>
              ))}</div>
            </Disclose>
          );
        })}
      </section>
      <section class="panel stack result-panel" aria-labelledby="ckr-h" aria-live="polite">
        <div>
          <h2 id="ckr-h" style="margin-bottom:6px">{done === CONSORT2025.length ? 'Every item has a place' : `${count(done)} of ${CONSORT2025.length} entries filled in`}</h2>
          <p class="verdict-line mono">CONSORT 2025: 30 items in 42 entries</p>
        </div>
        <SaveWord blocks={consortBlocks(words, studyTitle(plan))} file="consort-2025-checklist.docx" title="CONSORT 2025 checklist" label="Download the checklist (.docx)" />
        <p class="small flush">CONSORT says what to report. It does not score how well a trial was done.</p>
        {done ? <div><button type="button" class="btn ghost small" onClick={() => setT({ where: {} })}>Clear the checklist</button></div> : null}
        <h3>References</h3>
        <Refs ids={['consort2025', ...(ext ? [ext] : [])]} refs={REFS} />
      </section>
    </>
  );
}

/* -------------------------------------------------------------- page --- */

/** The other steps of a trial in this app, so that this page need not repeat them. */
function OtherSteps({ modules, design }) {
  const ready = (id) => list(modules).some((m) => m.id === id && m.status === 'ready');
  const cluster = ['cluster-rct', 'stepped-wedge'].includes(design?.id);
  const steps = [
    ['design-chooser', {}, 'Study Design Chooser', 'Parallel, cluster, crossover, non-inferiority or stepped-wedge, and what each needs'],
    ['sample-size', { design: 'two-props', cluster: cluster ? 'icc' : null }, 'Sample Size and Power', cluster ? 'Two proportions, with the design effect for clusters' : 'Two proportions, and the other trial designs'],
    ['sampling', { tab: 'randomise' }, 'Sampling and Randomisation', 'The allocation list, in permuted blocks and strata, with concealment'],
    ['ethics', { tab: 'registration' }, 'Ethics and Registration', 'Registration in CTRI before the first participant is enrolled'],
  ].filter(([id]) => ready(id));
  if (!steps.length) return null;
  return (
    <section class="panel" aria-labelledby="os-h">
      <h2 id="os-h">Other steps for a trial</h2>
      <ul class="handovers">
        {steps.map(([id, preset, t, text]) => <li><a class="handover" href={toolHref(id, preset)}><span class="t">{t}</span><span class="d">{text}</span><Icon name="arrow" /></a></li>)}
      </ul>
    </section>
  );
}

export default function TrialsTool({ preset, config, modules }) {
  const [tab, setTab] = useState(() => pick(preset, 'trials', 'tab', 'intervention'));
  const [plan, update] = usePlan(config?.id || 'research');
  const T = obj(plan.trials);
  const setT = (patch) => update({ trials: { ...T, ...patch } });
  const props = { T, setT, plan };
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }, { label: 'Design' }]} title="Trials and Operational Research"
        lede="Plan a trial or an operational study: describe the intervention, see how close the design is to usual care, and choose the outcomes of implementation. Then report it, with the participant flow diagram and the CONSORT 2025 checklist." />
      <div class="stack">
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'intervention' ? <InterventionPanel {...props} />
          : tab === 'precis' ? <PrecisPanel {...props} />
          : tab === 'implementation' ? <ImplementationPanel {...props} />
          : tab === 'flow' ? <FlowPanel {...props} />
          : <ChecklistPanel {...props} />}
        <OtherSteps modules={modules} design={planDesign(plan)} />
      </div>
    </div>
  );
}
