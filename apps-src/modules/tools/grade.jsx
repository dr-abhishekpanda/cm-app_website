/* Tool: the certainty of evidence by GRADE. For each outcome: the effect in absolute numbers, the
 * reasons to rate down or up with hints from the numbers, and a plain statement; then the summary of
 * findings table with its footnotes. Kept in the study plan (plan.grade). */
import { useState } from 'preact/hooks';
import {
  MEASURES, DESIGNS, DOWN, UP, CERTAINTY, MEANING, SIZES, GRADE_EXAMPLE, measureOf, designOf, maxDown, readOutcome, showRisk, imprecisionHint, largeHint, biasHint,
  rate, checksOf, isBlank, inside, isPlural, fullStatement, tables, sofBlocks,
} from '../../engine/grade.js';
import { studiesOf, headline, TOOLS } from '../../engine/appraisal.js';
import { count, andList } from '../../engine/format.js';
import { PageHead, Seg, Callout, TextField, NumberField, SelectField, Icon } from '../../ui/core.jsx';
import { DataTable, Report, Refs, Disclose, Stats } from '../../ui/results.jsx';
import { usePlan } from '../../ui/plan.jsx';
import { REFS } from '../refs.js';
import { pick, toolHref } from '../presets.js';
import { PER, Checks } from './epishared.jsx';
import { obj, list, str, has, studyTitle, Area, Clear, Note, SaveWord, StepLinks } from './planshared.jsx';

const TABS = [{ value: 'rate', label: 'Rate an outcome' }, { value: 'table', label: 'Summary of findings' }];
const LEVEL_WORDS = ['No', 'One level', 'Two levels', 'Three levels'];
const some = (n, one, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`;
const nameOf = (o, i) => (has(o.name) ? str(o.name).trim() : `Outcome ${i + 1}`);
/** The references for what is on the page. */
const refsFor = (outcomes) => {
  const ms = outcomes.map((o) => MEASURES[measureOf(o)]), ds = outcomes.map((o) => designOf(o).id), any = (f) => ms.some(f);
  return ['coreGrade1', 'coreGrade4', 'coreGrade2', 'coreGrade3', 'grade26', ...(ds.some((d) => d === 'nrsi' || d === 'robins') ? ['grade18', 'grade9'] : []), ...(ds.includes('prog') ? ['gradeFactors'] : []), ...(ds.includes('freq') || any((m) => m.alone) ? ['gradePrognosis'] : []), ...(any((m) => m.none) ? ['gradeNarrative'] : [])];
};

/** The question of the review, taken from the question builder if it is there. */
const fromQuestion = (plan) => { const v = obj(plan.values), p = obj(v.pico), e = obj(v.peco), useE = plan.frame === 'peco' || !has(p.P), q = useE ? { population: e.P, intervention: e.E, comparator: e.C } : { population: p.P, intervention: p.I, comparator: p.C }; return Object.values(q).some(has) ? Object.fromEntries(Object.entries(q).map(([k, x]) => [k, str(x)])) : null; };

/* --------------------------------------------------------- one outcome --- */

function Reason({ x, value, why, hint, from, options, onValue, onWhy }) {
  return (
    <div class="ckrow">
      <p><strong>{x.name}</strong></p>
      <p class="small">{x.ask}</p>
      {hint ? <p class="small"><span class="place">{from}:</span> {hint}</p> : null}
      <div class="jrow">
        <Seg name={x.name} value={value} onChange={(v) => onValue(v === value ? '' : v)} options={options} />
        <Note label={`Reason, ${x.name}`} placeholder="Reason, for the footnote" value={why} onInput={onWhy} />
      </div>
    </div>
  );
}

function RatePanel({ Q, setQ, outcomes, at, setO, plan, blank, open }) {
  const o = outcomes[at] || {}, r = readOutcome(o), q = rate(o), M = r.M, down = obj(o.down), up = obj(o.up), why = obj(o.why), listed = outcomes.length ? outcomes : [{}];
  const F = (k, label, extra = {}) => <NumberField label={label} value={str(o[k])} onInput={(v) => setO({ [k]: v })} {...extra} />;
  const question = fromQuestion(plan), empty = !['population', 'intervention', 'comparator'].some((k) => has(Q[k]));
  const risk = TOOLS.map((t) => headline(t, studiesOf(obj(obj(obj(plan.appraisal).sets)[t.id])))).filter(Boolean).join(' ');
  const hints = {
    rob: risk ? [`${risk} Look at the studies that report this outcome, and at their weight.`, 'From your appraisal'] : null,
    inc: has(o.het) ? [`${str(o.het)}.`, 'From the meta-analysis'] : null, imp: imprecisionHint(o, r) ? [imprecisionHint(o, r).text, 'From your numbers'] : null,
    pub: biasHint(o, r) ? [biasHint(o, r), 'From your numbers'] : null, large: largeHint(o, r) ? [largeHint(o, r).text, 'From your numbers'] : null,
  };
  const row = (x, group, value, options) => <Reason key={`${at}${x.id}`} x={x} value={value} why={str(why[x.id])} hint={hints[x.id]?.[0]} from={hints[x.id]?.[1]} options={options} onWhy={(v) => setO({ why: { ...why, [x.id]: v } })} onValue={(v) => setO({ [group]: { ...obj(o[group]), [x.id]: v } })} />;
  const words = (n) => LEVEL_WORDS[n].toLowerCase(), minus = q.minus.filter((x) => x.by).map((x) => `${words(x.by)} down for ${inside(x.name)}`), plus = q.plus.filter((x) => x.by).map((x) => `${words(x.by)} up for ${inside(x.name)}`);
  const unit = M.cont ? (r.m === 'MD' && has(o.unit) ? str(o.unit).trim() : 'in the units of the outcome') : `per ${count(r.per)}`, started = r.full || q.judged > 0 || has(o.name);
  const plural = typeof Q.plural === 'boolean' ? Q.plural : isPlural(Q.intervention);
  return (
    <>
      <section class="panel stack" aria-labelledby="gq-h">
        <h2 id="gq-h">What is compared?</h2>
        <TextField long label="Population and setting" value={str(Q.population)} placeholder="Children under five in rural India" onInput={(v) => setQ({ population: v })} />
        <TextField long label="Intervention or exposure" value={str(Q.intervention)} placeholder="Zinc with oral rehydration salts" onInput={(v) => setQ({ intervention: v })} />
        <TextField long label="Comparison" value={str(Q.comparator)} placeholder="Oral rehydration salts alone" onInput={(v) => setQ({ comparator: v })} />
        {(empty && question) || blank ? (
          <div class="btn-row">
            {empty && question ? <button type="button" class="btn ghost small" onClick={() => setQ(question)}>Take these from my research question</button> : null}
            {blank ? <button type="button" class="btn ghost small" onClick={() => setQ(JSON.parse(JSON.stringify({ ...GRADE_EXAMPLE, at: 0 })))}>Load a published example</button> : null}
          </div>
        ) : null}
      </section>
      <section class="panel stack" aria-labelledby="go-h">
        <h2 id="go-h">{listed.length > 1 ? `Outcomes (${count(listed.length)})` : 'The outcome'}</h2>
        {listed.length > 1 ? <SelectField label="Outcome to rate" value={String(at)} onChange={(v) => setQ({ at: Number(v) })} options={listed.map((x, i) => { const y = rate(x); return { value: String(i), label: `${nameOf(x, i)}: ${y.judged === DOWN.length ? y.label.toLowerCase() : `${y.judged} of ${DOWN.length} reasons judged`}` }; })} /> : null}
        {has(o.het) && !has(o.name) ? <Callout mark="From the meta-analysis"><p>Name this outcome, check where the evidence comes from and the baseline risk, then judge the reasons below.</p></Callout> : null}
        <div class="fields pair">
          <TextField label="Outcome" value={str(o.name)} placeholder="Duration of diarrhoea" onInput={(v) => setO({ name: v })} />
          <TextField label="Measured at (optional)" value={str(o.time)} placeholder="7 days" onInput={(v) => setO({ time: v })} />
        </div>
        <div class="fields pair">
          <SelectField label="The evidence comes from" value={r.d.id} onChange={(v) => setO({ design: v })} options={DESIGNS.map((d) => ({ value: d.id, label: d.label }))} />
          <SelectField label="Pooled estimate" value={r.m} onChange={(v) => setO({ measure: v, ...(v === 'PR' && !has(o.base) ? { per: 100 } : {}) })} options={Object.entries(MEASURES).map(([value, m]) => ({ value, label: m.label }))} />
        </div>
        {M.none ? (
          <>
            <Area id="g-text" label="What the studies found" value={str(o.text)} rows={2} placeholder="Four of five trials found shorter illness (6 to 28 hours less)" hint="In a sentence, with the range of the results: it goes in the table" onInput={(v) => setO({ text: v })} />
            <Seg label="On the whole, the outcome was" value={str(o.dir)} onChange={(v) => setO({ dir: v === o.dir ? '' : v })} options={[{ value: 'less', label: 'Less or lower' }, { value: 'more', label: 'More or higher' }]} />
          </>
        ) : (
          <div class="fields trio">{F('est', M.abs ? `Estimate, ${unit}` : 'Estimate')}{F('lo', 'Lower 95% limit')}{F('hi', 'Upper 95% limit')}</div>
        )}
        <div class="fields nums">{F('studies', 'Studies', { inputMode: 'numeric' })}{F('people', 'Participants', { inputMode: 'numeric' })}{r.m === 'MD' ? <TextField label="Unit" value={str(o.unit)} placeholder="hours" onInput={(v) => setO({ unit: v })} /> : null}</div>
        {M.risk ? (
          <>
            <h3>Baseline risk</h3>
            <p class="small flush">A relative effect becomes a number of people once you know the risk without the intervention or exposure. Take it from the comparison groups of the studies, or from a survey or registry of your population.</p>
            <div class="fields nums">{F('base', 'Baseline risk')}<SelectField label="Counted" value={String(r.per)} onChange={(v) => setO({ per: Number(v) })} options={PER} /></div>
            <TextField long label="Where this risk comes from" value={str(o.source)} placeholder="Median risk in the comparison groups" onInput={(v) => setO({ source: v })} />
            {r.abs ? <div><button type="button" class="btn ghost small" onClick={() => setQ({ outcomes: [...listed.slice(0, at + 1), { ...o, base: '', source: '' }, ...listed.slice(at + 1)], at: at + 1 })}>Add another baseline risk</button></div> : null}
          </>
        ) : M.alone ? <div class="fields nums"><SelectField label="Counted" value={String(r.per)} onChange={(v) => setO({ per: Number(v) })} options={PER} /></div> : null}
        {M.none || M.alone ? null : F('mid', 'Smallest difference that matters (optional)', { hint: `${M.risk ? `Per ${count(r.per)}` : unit[0].toUpperCase() + unit.slice(1)}; agree on it before you see the results` })}
        {r.errors.length ? <Callout kind="warn" mark="Check"><p>{r.errors.join(' ')}</p></Callout> : null}
        <div class="btn-row"><button type="button" class="btn ghost small" disabled={listed.some(isBlank)} onClick={() => setQ({ outcomes: [...listed, { design: r.d.id, measure: r.m, per: r.per }], at: listed.length })}><Icon name="plus" /> Add an outcome</button></div>
        {listed.length > 1 ? <Clear key={at} label="Remove this outcome" yes={`Yes, remove ${nameOf(o, at)}`} no="Keep it" onClear={() => setQ({ outcomes: listed.filter((_, i) => i !== at), at: Math.max(0, at - 1) })} /> : null}
      </section>
      <section class="panel stack" aria-labelledby="gd-h">
        <h2 id="gd-h">Reasons to rate down</h2>
        <p class="small flush">Evidence from {r.d.name}{r.d.deep ? ' judged with ROBINS-I' : ''} starts at {CERTAINTY[r.d.start].toLowerCase()}. Is there a serious problem with any of these? The hints come from the numbers; the judgement is yours.</p>
        <div class="ckl">{DOWN.map((x) => row(x, 'down', str(down[x.id]), x.id === 'pub' ? [{ value: '0', label: 'Not suspected' }, { value: '1', label: 'Suspected' }] : Array.from({ length: maxDown(x.id, o) + 1 }, (_, i) => ({ value: String(i), label: LEVEL_WORDS[i] }))))}</div>
        {r.d.up ? (
          <>
            <h3>Reasons to rate up</h3>
            <p class="small flush">Use these rarely, and only when nothing above lowers the rating.</p>
            <div class="ckl">{UP.map((x) => row(x, 'up', str(up[x.id]), Array.from({ length: x.max + 1 }, (_, i) => ({ value: String(i), label: LEVEL_WORDS[i] }))))}</div>
          </>
        ) : null}
      </section>
      <section class="panel stack result-panel" aria-labelledby="gr-h" aria-live="polite">
        {!started ? <><h2 id="gr-h">The rating appears here</h2><p class="flush">Fill in the outcome and judge the five reasons.</p></> : (
          <>
            <div>
              <h2 id="gr-h" style="margin-bottom:6px">{q.label} certainty{q.judged < DOWN.length ? ' so far' : ''}</h2>
              <p class="verdict-line mono">Starts at {CERTAINTY[q.start].toLowerCase()}{minus.length || plus.length ? `; ${[...minus, ...plus].join('; ')}` : q.judged === DOWN.length ? '; no reason to change it' : `; ${q.judged} of ${DOWN.length} reasons judged`}</p>
            </div>
            <p class="flush">{MEANING[q.level]}</p>
            {r.abs ? <Stats items={[['Without it', `${showRisk(r.abs.base)} per ${count(r.per)}`], ['With it (95% CI)', `${showRisk(r.abs.risk)} (${showRisk(r.abs.lo)} to ${showRisk(r.abs.hi)})`], ['Difference', `${showRisk(r.abs.diff)} per ${count(r.per)}`], ['95% CI of the difference', `${showRisk(r.abs.dlo)} to ${showRisk(r.abs.dhi)}`]]} /> : null}
            {M.alone ? null : (
              <>
                <SelectField label="How large is the effect?" value={SIZES.some(([id]) => id === o.size) ? o.size : ''} onChange={(v) => setO({ size: v })} options={[{ value: '', label: has(o.mid) ? 'Worked out from the smallest difference that matters' : 'Not judged' }, ...SIZES.map(([value, label]) => ({ value, label }))]} hint="It decides the wording: GRADE gives each size and certainty its own words" />
                {has(Q.intervention) ? <label class="check"><input type="checkbox" checked={plural} onChange={(e) => setQ({ plural: e.currentTarget.checked })} /> "{str(Q.intervention).trim()}" is plural ({r.d.id === 'prog' ? 'are linked, not is linked' : 'reduce, not reduces'})</label> : null}
              </>
            )}
            <Report label="What the evidence shows" text={fullStatement(o, Q)} />
            <Checks items={checksOf(o, r, q)} />
            <div class="btn-row">
              {at + 1 < listed.length ? <button type="button" class="btn ghost small" onClick={() => { setQ({ at: at + 1 }); setTimeout(() => document.getElementById('go-h')?.scrollIntoView(), 0); }}>Next outcome: {nameOf(listed[at + 1], at + 1)}</button> : null}
              <a class="btn ghost small" href={toolHref('grade', { tab: 'table' })} onClick={(e) => open(e, 'table')}>See the summary of findings</a>
            </div>
            <h3>References</h3>
            <Refs ids={refsFor([o])} refs={REFS} />
          </>
        )}
      </section>
    </>
  );
}

/* -------------------------------------------------- summary of findings --- */

function TablePanel({ Q, setQ, outcomes, plan, blank, open }) {
  if (!outcomes.some((o) => has(o.name) || readOutcome(o).full || rate(o).judged)) {
    return (
      <section class="panel stack result-panel" aria-labelledby="gt-h">
        <h2 id="gt-h">The table appears here</h2>
        <p class="flush"><a href={toolHref('grade', { tab: 'rate' })} onClick={(e) => open(e, 'rate')}>Rate an outcome</a> first. Each one becomes a row of the summary of findings table.</p>
        {blank ? <div><button type="button" class="btn ghost small" onClick={() => setQ(JSON.parse(JSON.stringify({ ...GRADE_EXAMPLE, at: 0 })))}>Load a published example</button></div> : null}
      </section>
    );
  }
  const { rows, notes } = tables(outcomes, Q), refs = refsFor(outcomes), blocks = sofBlocks(outcomes, Q, { title: studyTitle(plan), credit: refs.map((id) => REFS[id].text).join(' ') }), sof = blocks.find((b) => b.kind === 'table'), profile = blocks.filter((b) => b.kind === 'table')[1];
  const open5 = outcomes.map((o, i) => [nameOf(o, i), rate(o).judged]).filter(([, n]) => n < DOWN.length).map(([n]) => n), unnamed = outcomes.filter((o) => !has(o.name)).length, asks = ['population', 'intervention', 'comparator'].filter((k) => !has(Q[k])), alone = outcomes.every((o) => MEASURES[measureOf(o)].alone);
  const move = (i, by) => { const next = [...outcomes], [x] = next.splice(i, 1); next.splice(i + by, 0, x); setQ({ outcomes: next, at: i + by }); };
  const top = Math.max(...rows.map((x) => CERTAINTY.indexOf(x.level))), low = Math.min(...rows.map((x) => CERTAINTY.indexOf(x.level)));
  return (
    <section class="panel stack result-panel" aria-labelledby="gt-h" aria-live="polite">
      <div>
        <h2 id="gt-h" style="margin-bottom:6px">Summary of findings</h2>
        <p class="verdict-line mono">{some(outcomes.length, 'outcome')}; {top === low ? CERTAINTY[top].toLowerCase() : `${CERTAINTY[low].toLowerCase()} to ${CERTAINTY[top].toLowerCase()}`} certainty</p>
      </div>
      <div class="sof">
        <div class="sofcards">{rows.map((x, i) => (
          <div class="sofcard">
            <h3>{x.name}</h3>
            <p><strong>{x.level} certainty</strong>{x.marks ? ` (${x.marks})` : ''}. {x.says}</p>
            <dl>{sof.columns.slice(1).map((c, k) => [c, sof.rows[i][k + 1]]).filter(([c, v]) => v !== '\u2014' && !/^(Certainty|What the)/.test(c)).map(([c, v]) => <div><dt>{c}</dt><dd>{v}</dd></div>)}</dl>
          </div>
        ))}</div>
        <DataTable wrap="all" columns={sof.columns} rows={sof.rows} note={notes.length ? 'CI: confidence interval. The letters refer to the footnotes.' : 'CI: confidence interval.'} />
      </div>
      {notes.length ? <div><h3 class="sub">Footnotes</h3><ul class="fnotes">{notes.map((n) => <li><span class="mk">{n.mark}</span><span>{n.text}</span></li>)}</ul></div> : null}
      <Checks items={[
        asks.length && !(alone && asks.every((k) => k !== 'population')) ? { ok: false, text: `Fill in ${andList(asks.filter((k) => !alone || k === 'population').map((k) => ({ population: 'the population', intervention: 'the intervention or exposure', comparator: 'the comparison' })[k]))}.` } : null,
        unnamed ? { ok: false, text: `Name ${unnamed === 1 ? 'the outcome that has no name' : `the ${unnamed} outcomes that have no name`}.` } : null,
        open5.length ? { ok: false, text: `Not every reason is judged for ${andList(open5.map(inside))}.` } : null,
        outcomes.length > 7 ? { ok: false, text: 'Cochrane advises seven outcomes at the most: keep those that matter to patients and decisions, harms included.' } : null,
        !open5.length && !asks.length && !unnamed && outcomes.length <= 7 ? { ok: null, text: 'Does the table hold every outcome that you planned, with the harms, even where no study reported it?' } : null,
      ]} />
      <SaveWord blocks={blocks} file="summary-of-findings.docx" title="Summary of findings" label="Download the table and the evidence profile (.docx)" />
      <Report label="For your results section or abstract" text={outcomes.map((o) => fullStatement(o, Q)).join(' ')} />
      <Disclose title="Evidence profile: each reason, for each outcome"><DataTable wrap="all" columns={profile.columns} rows={profile.rows} /></Disclose>
      {outcomes.length > 1 ? (
        <Disclose title="Order of the outcomes">
          <ol class="orderlist">{outcomes.map((o, i) => (
            <li>
              <span>{nameOf(o, i)}</span>
              <button type="button" class="btn ghost small" disabled={i === 0} aria-label={`Move ${nameOf(o, i)} up`} onClick={() => move(i, -1)}>{'\u2191'}</button>
              <button type="button" class="btn ghost small" disabled={i === outcomes.length - 1} aria-label={`Move ${nameOf(o, i)} down`} onClick={() => move(i, 1)}>{'\u2193'}</button>
            </li>
          ))}</ol>
        </Disclose>
      ) : null}
      <Clear label="Clear every outcome" yes={`Yes, clear ${some(outcomes.length, 'outcome')}`} onClear={() => setQ({ population: '', intervention: '', comparator: '', plural: undefined, outcomes: [], at: 0 })} />
      <h3>References</h3>
      <Refs ids={[...refs, 'coreGrade6', ...(outcomes.some((o) => GRADE_EXAMPLE.outcomes.some((x) => x.name === o.name && x.est === o.est)) ? ['fox2022'] : [])]} refs={REFS} />
    </section>
  );
}

/* ------------------------------------------------------------------ page --- */

const STEPS = [
  ['appraisal', { tab: 'one' }, 'Critical Appraisal and Risk of Bias', 'The first reason to rate down: judge each study'],
  ['meta-analysis', {}, 'Meta-Analysis', 'Pool the studies, then send the result here to be rated'],
  ['reporting', { tab: 'checklist', list: 'prisma' }, 'Reporting Checklists', 'PRISMA 2020 asks how certainty was judged, and for each outcome'],
];

export default function GradeTool({ preset, config, modules }) {
  const [tab, setTab] = useState(() => pick(preset, 'grade', 'tab', 'rate'));
  const [plan, update] = usePlan(config?.id || 'research');
  const Q = obj(plan.grade), outcomes = list(Q.outcomes).map(obj), at = Math.min(Math.max(0, Number.isInteger(Q.at) ? Q.at : 0), Math.max(0, outcomes.length - 1));
  const setQ = (patch) => update({ grade: { ...Q, ...patch } });
  const setO = (patch) => { const all = outcomes.length ? outcomes : [{}]; setQ({ outcomes: all.map((o, i) => (i === at ? { ...o, ...patch } : o)), at }); };
  const open = (e, to) => { e.preventDefault(); setTab(to); window.scrollTo(0, 0); };
  const props = { Q, setQ, outcomes, at, setO, plan, blank: !outcomes.length && !['population', 'intervention', 'comparator'].some((k) => has(Q[k])), open };
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }, { label: 'Synthesise' }]} title="Certainty of Evidence (GRADE)"
        lede="Turn a pooled result into the number of people it affects, judge how certain it is, say it in plain words, and make the summary of findings table." />
      <div class="stack">
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'rate' ? <RatePanel {...props} /> : <TablePanel {...props} />}
        <StepLinks modules={modules} title="Other steps of a systematic review" steps={STEPS} />
      </div>
    </div>
  );
}
