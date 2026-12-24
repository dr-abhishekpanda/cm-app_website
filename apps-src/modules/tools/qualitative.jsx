/* Tool: qualitative and mixed methods. Planning: the approach, whom to interview and how many, the topic
 * guide, the analysis. During the study: saturation, codes and themes. With a survey or a trial: the mixed
 * methods design and the joint display. Reporting: COREQ, SRQR and GRAMMS. Everything is kept in the study
 * plan (plan.qualitative). */
import { useState } from 'preact/hooks';
import {
  APPROACHES, SAMPLING, INFO_POWER, infoPower, heard, samplePlan, STOP_RULES, stopRule, ruleChecks, approachReport, sampleBlocks, PLAN_EXAMPLE, TOPIC_EXAMPLE,
  GUIDE_KINDS, questionPrompts, guideChecks, guideBlocks, PROBES, GUIDE_STEPS, GUIDE_EXAMPLE,
  parseCounts, parseCodeLists, saturation, saturationOrders, saturationReport, saturationSvg, runName, SATURATION_EXAMPLE, CODES_EXAMPLE,
  ANALYSES, CODING, clash, TRUST, analysisReport, parseCodes, parseQuotes, themeChecks, themeBlocks, THEMES_EXAMPLE,
  MIXED, FIT, PRIORITY, mixedReport, mixedSvg, jointChecks, mixedBlocks, GRAMMS, JOINT_EXAMPLE, COREQ, SRQR, checklistBlocks,
} from '../../engine/qualitative.js';
import { count } from '../../engine/format.js';
import { PageHead, Seg, Callout, TextField, NumberField, SelectField, Icon } from '../../ui/core.jsx';
import { DataTable, Report, Refs, Disclose, Stats } from '../../ui/results.jsx';
import { SvgFigure } from '../../ui/figure.jsx';
import { usePlan } from '../../ui/plan.jsx';
import { REFS } from '../refs.js';
import { pick } from '../presets.js';
import { Checks, cap } from './epishared.jsx';
import { obj, list, str, has, studyTitle, Area, SaveWord, StepLinks } from './planshared.jsx';

const TABS = [
  { value: 'approach', label: 'Approach and sample' }, { value: 'guide', label: 'Topic guide' }, { value: 'saturation', label: 'Saturation' },
  { value: 'analysis', label: 'Analysis and themes' }, { value: 'mixed', label: 'Mixed methods' }, { value: 'checklist', label: 'Checklists' },
];
const whole = (v) => (has(v) && !/^\d{1,4}$/.test(str(v).trim()) ? 'Enter a whole number' : undefined);
const some = (n, one, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`;
/** The saturation rule kept in the plan, or the usual one: base 4, run 2, at most 5% new. */
const ruleOf = (S) => ({ base: [4, 5, 6].includes(Number(S.base)) ? Number(S.base) : 4, run: [2, 3].includes(Number(S.run)) ? Number(S.run) : 2, threshold: str(S.threshold) === '0' ? 0 : 5 });
/** The analysis in force: the one chosen, if it goes with the approach, or the usual one for the approach. */
const analysisIn = (Q) => ANALYSES.find((x) => x.id === Q.analysis && (!x.only || x.only === Q.approach)) || ANALYSES.find((x) => x.id === APPROACHES.find((y) => y.id === Q.approach)?.analysis);
/** The SPIDER question in the study plan, as what the study explores; empty until its parts are filled in. */
const fromQuestion = (plan) => { const v = obj(obj(plan.values).spider), lc = (s) => { const t = str(s).trim(); return /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t; }; return has(v.S) && has(v.PI) && has(v.E) ? `the ${lc(v.E).replace(/^the /, '')} of ${lc(v.S)} regarding ${lc(v.PI)}` : ''; };
const swap = (xs, i, j) => xs.map((x, k) => (k === i ? xs[j] : k === j ? xs[i] : x));

/** One choice from cards with a line of explanation. */
function Choices({ label, value, onChange, options }) {
  return (
    <div class="choices" role="group" aria-label={label}>
      {options.map((o) => <button type="button" aria-pressed={value === o.id ? 'true' : 'false'} onClick={() => onChange(o.id)}><span class="t">{o.t}</span><span class="h">{o.h}</span></button>)}
    </div>
  );
}

/* ---------------------------------------------- approach and sample --- */

const SHARES = [0.5, 0.3, 0.2, 0.1, 0.05];

function ApproachPanel({ Q, setQ, plan }) {
  const a = APPROACHES.find((x) => x.id === Q.approach);
  const P = obj(Q.plan), power = obj(Q.power), rows = list(P.rows).length ? list(P.rows).map(obj) : [{}];
  const setP = (patch) => setQ({ plan: { ...P, rows, ...patch } });
  const setRow = (i, patch) => setP({ rows: rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const sampling = SAMPLING.find((s) => s.id === Q.sampling) || SAMPLING.find((s) => s.id === a?.sampling);
  const blank = !rows.some((r) => has(r.name) || has(r.idi) || has(r.fgd));
  const s = samplePlan({ ...P, rows }, a?.id), I = infoPower(power), rule = a ? stopRule(a.id, Q.stop) : '';
  const planned = !s.errors.length && (s.idi || s.fgd);
  const mine = fromQuestion(plan);
  const text = a ? approachReport({ approach: a.id, sampling: sampling.id, plan: s, power: I.sentence, topic: str(Q.topic), stop: Q.stop, sat: ruleOf(obj(Q.sat)) }) : '';
  const least = planned ? Math.min(...s.rows.map((r) => r.idi).filter((n) => n > 0)) : Infinity;
  const near = (x) => (x > 100 ? Math.round(x / 10) * 10 : x);
  return (
    <>
      <section class="panel stack" aria-labelledby="ap-h">
        <h2 id="ap-h">What do you want to understand?</h2>
        <Choices label="What do you want to understand?" value={a?.id} onChange={(id) => setQ({ approach: id })} options={APPROACHES.map((x) => ({ id: x.id, t: x.ask, h: x.sub }))} />
      </section>
      {a ? (
        <>
          <section class="panel stack result-panel" aria-labelledby="apr-h" aria-live="polite">
            <h2 id="apr-h">{a.name}</h2>
            <p class="flush">{a.about}</p>
            <DataTable wrap add={false} caption={a.name} columns={['Part', 'What is usual']} rows={[['Participants', a.who], ['Data', a.data], ['Analysis', ANALYSES.find((x) => x.id === a.analysis).name], ['Result', a.findings], ['Number', a.numbers ? `${a.numbers} (${a.from || 'a tentative estimate, Moser and Korstjens 2018'})` : 'No usual number']].map(([k, v]) => [k, { text: v, cls: 'wn' }])} />
            <h3>References</h3>
            <Refs ids={['korstjens2017', 'moser2018', ...(a.from ? ['hennink2022'] : [])]} refs={REFS} />
          </section>

          <section class="panel stack" aria-labelledby="sa-h">
            <h2 id="sa-h">Who will take part, and how many?</h2>
            {blank ? <div><button type="button" class="btn ghost small" onClick={() => setQ({ plan: { ...PLAN_EXAMPLE, rows: PLAN_EXAMPLE.rows.map((r) => ({ ...r })) }, ...(has(Q.topic) ? {} : { topic: TOPIC_EXAMPLE }) })}>Load an example</button></div> : null}
            <TextField long label="What the study explores" value={str(Q.topic)} onInput={(v) => setQ({ topic: v })} placeholder={TOPIC_EXAMPLE} hint="Finish the sentence: this study will explore ..." />
            {mine && !has(Q.topic) ? <div><button type="button" class="btn ghost small" onClick={() => setQ({ topic: mine })}>Use my research question</button></div> : null}
            <SelectField label="How participants are chosen" value={sampling.id} onChange={(v) => setQ({ sampling: v })} options={SAMPLING.map((x) => ({ value: x.id, label: x.name }))} hint={`${sampling.def}.`} />
            <p class="small flush">Make one card for each kind of participant you will compare. Each needs enough interviews of its own.</p>
            {rows.map((r, i) => (
              <fieldset class="varcard">
                <legend>{cap(str(r.name).trim()) || `Kind of participant ${i + 1}`}</legend>
                <TextField long label="Who they are" value={str(r.name)} onInput={(v) => setRow(i, { name: v })} placeholder="mothers who registered after 12 weeks" />
                <div class="fields nums">
                  <NumberField label="In-depth interviews" inputMode="numeric" value={str(r.idi)} error={whole(r.idi)} onInput={(v) => setRow(i, { idi: v })} />
                  <NumberField label="Group discussions" inputMode="numeric" value={str(r.fgd)} error={whole(r.fgd)} onInput={(v) => setRow(i, { fgd: v })} />
                </div>
                {rows.length > 1 ? <div><button type="button" class="btn ghost small" aria-label={`Remove kind of participant ${i + 1}`} onClick={() => setP({ rows: rows.filter((_, j) => j !== i) })}>Remove</button></div> : null}
              </fieldset>
            ))}
            <div><button type="button" class="btn ghost small" onClick={() => setP({ rows: [...rows, {}] })}><Icon name="plus" /> Add a kind of participant</button></div>
            <div class="fields nums">
              <NumberField label="Minutes for an interview" inputMode="numeric" value={str(P.idiMin)} placeholder="60" error={whole(P.idiMin)} onInput={(v) => setP({ idiMin: v })} />
              <NumberField label="Minutes for a discussion" inputMode="numeric" value={str(P.fgdMin)} placeholder="90" error={whole(P.fgdMin)} onInput={(v) => setP({ fgdMin: v })} />
              <NumberField label="People in a discussion" inputMode="numeric" value={str(P.people)} placeholder="8" error={whole(P.people)} onInput={(v) => setP({ people: v })} />
            </div>
            {a.id === 'grounded' ? <p class="small flush">Sampling stops at theoretical saturation: when new data no longer add to the categories of the theory.</p>
              : <SelectField label="What will end the sampling" value={rule} onChange={(v) => setQ({ stop: v })} options={STOP_RULES.map((x) => ({ value: x.id, label: x.name }))} hint={STOP_RULES.find((x) => x.id === rule).def} />}
          </section>

          <section class="panel stack" aria-labelledby="ip-h">
            <h2 id="ip-h">How much will each interview tell you?</h2>
            <p class="small flush">The more relevant information the interviews hold, the fewer you need. Malterud and colleagues (2016) call this information power, and name five things it depends on. They give a direction, and no number.</p>
            {INFO_POWER.map((x) => (
              <Seg wide label={x.name} value={power[x.id]} onChange={(v) => setQ({ power: { ...power, [x.id]: v } })} options={[{ value: 'few', label: x.few }, { value: 'many', label: x.many }]} />
            ))}
            {I.answered ? <p class="small flush" role="status">{I.missing.length ? `Still to answer: ${I.missing.join(', ').toLowerCase()}.` : `${I.few} of the 5 point to a smaller sample, and ${I.many} to a larger one.`}</p> : null}
          </section>

          {s.errors.length ? <Callout kind="warn" mark="Check"><ul style="margin:0;padding-left:1.1em">{s.errors.map((e) => <li>{e}</li>)}</ul></Callout> : planned ? (
            <section class="panel stack result-panel" aria-labelledby="sar-h" aria-live="polite">
              <div>
                <h2 id="sar-h" style="margin-bottom:6px">{[s.idi ? some(s.idi, 'interview') : '', s.fgd ? some(s.fgd, 'group discussion') : ''].filter(Boolean).join(' and ')}</h2>
                <p class="verdict-line mono">About {some(s.participants, 'participant')} in all</p>
              </div>
              <Checks items={[...s.checks, ...(rule === 'saturation' ? ruleChecks(s, ruleOf(obj(Q.sat))) : [])]} />
              <div>
                <h3 class="sub">The work it brings</h3>
                <Stats items={[['Recording', `${s.hours < 10 ? s.hours.toFixed(1) : Math.round(s.hours)} hours`], ['Transcript', `${count(near(s.pages[0]))} to ${count(near(s.pages[1]))} pages`], ['Coding and charting', `about ${some(Math.max(1, Math.round(s.days)), 'day')}`]]} />
                <p class="small" style="margin:8px 0 0">At 15 to 30 pages for each hour recorded, and half a day to code and chart it once the team knows the codes (Gale and colleagues 2013). Transcribing and translating come on top.</p>
              </div>
              {Number.isFinite(least) ? (
                <Disclose title={`What ${some(least, 'interview')} in one group can miss`}>
                  <DataTable wrap add={false} columns={['Share of the group who hold a view', 'Chance of hearing it']} rows={SHARES.map((p) => [`${100 * p}%`, (heard(least, p) > 0.99 ? 'over 99%' : `${Math.round(100 * heard(least, p))}%`)])} numeric={[1]} />
                  <p class="small">The chance that at least one of {some(least, 'person', 'people')} holds the view, 1 - (1 - p) to the power {least}, as if they had been chosen at random and everyone who held it said so. Common views are heard early. A rare one needs people chosen because they may hold it.</p>
                </Disclose>
              ) : null}
              <Report label="For your protocol" text={text} />
              <SaveWord blocks={sampleBlocks(s, text, { title: studyTitle(plan) })} file="qualitative-sample.docx" title="Design, sampling and sample size (qualitative)" />
              <h3>References</h3>
              <Refs ids={['hennink2022', 'moser2018', 'malterud2016', ...(rule === 'saturation' && s.idi ? ['guest2020'] : []), 'gale2013']} refs={REFS} />
            </section>
          ) : null}
        </>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------- topic guide --- */

function GuidePanel({ Q, setQ, plan }) {
  const g = obj(Q.guide), kind = GUIDE_KINDS.find((k) => k.id === g.kind) || GUIDE_KINDS[0];
  const qs = list(g.questions).length ? list(g.questions).map(obj) : [{}];
  const set = (patch) => setQ({ guide: { ...g, questions: qs, ...patch } });
  const setOne = (i, patch) => set({ questions: qs.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
  const n = qs.filter((x) => has(x.q)).length;
  const empty = !n && !has(g.opening) && !has(g.closing);
  const guide = { ...g, kind: kind.id, questions: qs, topic: has(g.topic) ? g.topic : Q.topic };
  return (
    <>
      <section class="panel stack" aria-labelledby="gu-h">
        <h2 id="gu-h">Write the guide</h2>
        <Seg wide label="For" value={kind.id} onChange={(v) => set({ kind: v })} options={GUIDE_KINDS.map((k) => ({ value: k.id, label: k.name }))} />
        {empty ? <div><button type="button" class="btn ghost small" onClick={() => setQ({ guide: { ...GUIDE_EXAMPLE, kind: kind.id, minutes: '', questions: GUIDE_EXAMPLE.questions.map((x) => ({ ...x })) } })}>Load an example</button></div> : null}
        <TextField long label="Topic" value={str(has(g.topic) ? g.topic : Q.topic)} onInput={(v) => set({ topic: v })} />
        <Area id="gu-open" rows={2} label="Opening question" value={str(g.opening)} onInput={(v) => set({ opening: v })} hint="Easy and general, to start the person talking." placeholder="Tell me about your family, and how this pregnancy has been so far." />
        {qs.map((x, i) => {
          const notes = questionPrompts(x.q);
          return (
            <fieldset class="varcard">
              <legend>Key question {i + 1}</legend>
              <Area id={`gu-q${i}`} rows={2} label="Question" value={str(x.q)} onInput={(v) => setOne(i, { q: v })} />
              {notes.length ? <ul class="checks">{notes.map((p) => <li class="no"><span class="mk">Look again</span><span>{p.text}</span></li>)}</ul> : null}
              <Area id={`gu-p${i}`} rows={3} label="Probes, one to a line" value={str(x.probes)} onInput={(v) => setOne(i, { probes: v })} />
              <div class="btn-row">
                {i ? <button type="button" class="btn ghost small" aria-label={`Move key question ${i + 1} up`} onClick={() => set({ questions: swap(qs, i, i - 1) })}>Move up</button> : null}
                {qs.length > 1 ? <button type="button" class="btn ghost small" aria-label={`Remove key question ${i + 1}`} onClick={() => set({ questions: qs.filter((_, j) => j !== i) })}>Remove</button> : null}
              </div>
            </fieldset>
          );
        })}
        <div><button type="button" class="btn ghost small" onClick={() => set({ questions: [...qs, {}] })}><Icon name="plus" /> Add a key question</button></div>
        <Area id="gu-close" rows={2} label="Closing question" value={str(g.closing)} onInput={(v) => set({ closing: v })} hint="Open, for what you did not think to ask." placeholder="Is there anything we have not talked about that matters to you?" />
        <div class="fields nums">
          <NumberField label="Minutes in all" inputMode="numeric" value={str(g.minutes)} placeholder={String(kind.minutes)} error={whole(g.minutes)} onInput={(v) => set({ minutes: v })} />
          {kind.id === 'fgd' ? <NumberField label="People in the group" inputMode="numeric" value={str(g.people)} placeholder="8" error={whole(g.people)} onInput={(v) => set({ people: v })} /> : null}
        </div>
        {empty ? null : <div><button type="button" class="btn ghost small" onClick={() => setQ({ guide: { kind: kind.id } })}>Clear the guide</button></div>}
      </section>
      <section class="panel stack result-panel" aria-labelledby="gur-h" aria-live="polite">
        <div>
          <h2 id="gur-h" style="margin-bottom:6px">{n ? some(n, 'key question') : 'The guide is empty'}</h2>
          <p class="verdict-line mono">{kind.name}</p>
        </div>
        {empty ? null : <Checks items={guideChecks(guide)} />}
        <SaveWord blocks={guideBlocks(guide, { title: studyTitle(plan) })} file={kind.id === 'fgd' ? 'discussion-guide.docx' : 'topic-guide.docx'} title={kind.title} label="Download the guide (.docx)" />
        <p class="small flush">The file adds a sheet for the place, date and codes, what to say before you start, and what to do afterwards. Translate the guide, and test it in the language of the interviews.</p>
        <Disclose title="Ways to get a fuller answer">
          <DataTable wrap add={false} columns={['Do this', 'How']} rows={PROBES.map(([a, b]) => [a, { text: b, cls: 'wn' }])} />
        </Disclose>
        <Disclose title="Steps in developing a guide">
          <ol>{GUIDE_STEPS.map((x) => <li>{x}</li>)}</ol>
        </Disclose>
        <h3>References</h3>
        <Refs ids={['dejonckheere2019', 'kallio2016', 'moser2018']} refs={REFS} />
      </section>
    </>
  );
}

/* -------------------------------------------------------- saturation --- */

const pc = (x) => `${x > 0 && x < 1 ? x.toFixed(1) : Math.round(x)}%`;

function SaturationPanel({ Q, setQ }) {
  const S = obj(Q.sat), codes = S.mode === 'codes', rule = ruleOf(S);
  const set = (patch) => setQ({ sat: { ...S, ...patch } });
  const L = codes ? parseCodeLists(S.codes) : null, C = codes ? { counts: L.counts, errors: [] } : parseCounts(S.counts);
  const noun = codes ? 'code' : 'theme', r = saturation(C.counts, { ...rule, noun }), n = r.n;
  const orders = codes && r.runs.length ? saturationOrders(L.interviews, rule) : null;
  const last = r.runs[r.runs.length - 1], share = orders ? Math.round((100 * orders.met) / orders.times) : 0;
  const reflexive = clash({ approach: Q.approach, analysis: analysisIn(Q)?.id, coding: Q.coding, stop: 'saturation' });
  return (
    <>
      <section class="panel stack" aria-labelledby="st-h">
        <h2 id="st-h">What did each interview add?</h2>
        <p class="small flush">Do this for one kind of participant at a time, in the order the interviews were analysed.</p>
        <Seg wide label="Enter" value={codes ? 'codes' : 'counts'} onChange={(v) => set({ mode: v })} options={[{ value: 'counts', label: 'New themes in each' }, { value: 'codes', label: 'The codes in each' }]} />
        {codes ? (
          <Area id="st-codes" rows={9} label="Codes found in each interview, one interview to a line" value={str(S.codes)} onInput={(v) => set({ codes: v })} placeholder={'P01: distance, cost of travel\nP02: distance, kept quiet at first'} hint="Separate codes with commas. The app finds the new ones; spell a code the same way each time." />
        ) : (
          <Area id="st-counts" rows={3} label="Number of new themes in each interview, in order" value={str(S.counts)} onInput={(v) => set({ counts: v })} placeholder="17, 8, 5, 7, 4, 3, 1, 0" hint="A theme counts only in the interview where it first appears. Enter 0 for an interview that adds nothing." />
        )}
        {has(codes ? S.codes : S.counts) ? null : <div><button type="button" class="btn ghost small" onClick={() => set(codes ? { codes: CODES_EXAMPLE } : { counts: SATURATION_EXAMPLE })}>{codes ? 'Load an example (invented)' : 'Load the example in the paper'}</button></div>}
        <div class="fields">
          <Seg label="Base size" value={rule.base} onChange={(v) => set({ base: v })} options={[4, 5, 6].map((v) => ({ value: v, label: String(v) }))} />
          <Seg label="Run length" value={rule.run} onChange={(v) => set({ run: v })} options={[2, 3].map((v) => ({ value: v, label: String(v) }))} />
          <Seg label="New information allowed" value={rule.threshold} onChange={(v) => set({ threshold: v })} options={[{ value: 5, label: '5% or less' }, { value: 0, label: 'None' }]} />
        </div>
        <p class="small flush">The first {rule.base} interviews are the base. Each run is the next {rule.run}. Saturation is reached when a run adds {rule.threshold ? 'no more than 5% to' : 'nothing to'} the {noun}s of the base. Choose the rule before you start, and give it in the protocol; a longer run or no new information is stricter.</p>
      </section>
      {reflexive ? <Callout mark="Note"><p>Your analysis is reflexive thematic analysis. Braun and Clarke (2021) hold that saturation does not fit it: justify the number of interviews by information power instead.</p></Callout> : null}
      {C.errors.length ? <Callout kind="warn" mark="Check"><ul style="margin:0;padding-left:1.1em">{C.errors.slice(0, 5).map((e) => <li>{e}</li>)}</ul></Callout> : n ? (
        <section class="panel stack result-panel" aria-labelledby="str-h" aria-live="polite">
          <div>
            <h2 id="str-h" style="margin-bottom:6px">{!r.baseThemes ? `No ${noun}s in the base` : n < r.need ? `${some(r.need - n, 'more interview')} to go` : r.reached !== null ? `Reached at interview ${r.reached} (${r.reached}+${r.run})` : `Not reached in ${some(n, 'interview')}`}</h2>
            <p class="verdict-line mono">{!r.baseThemes ? `The first ${Math.min(n, r.base)} interviews need at least one ${noun}` : n < r.need ? `A base of ${r.base} and a run of ${r.run} need ${r.need} interviews` : r.reached !== null ? `New information ${pc(r.first.pct)} in ${runName(r.first)}` : `The last run still added ${pc(last.pct)}`}</p>
          </div>
          {r.runs.length ? (
            <>
              <SvgFigure file="saturation" svg={saturationSvg(C.counts, r)} narrow={saturationSvg(C.counts, r, 320)} label={`New ${noun}s in each interview: ${C.counts.join(', ')}. ${saturationReport(r)}`} />
              <DataTable wrap caption={`New information in each run, against the ${count(r.baseThemes)} ${noun}s of the base`} columns={['Run', `New ${noun}s`, 'New information']} numeric={[1, 2]} rows={r.runs.map((x) => [{ text: cap(runName(x)), cls: r.first === x ? 'hl' : '' }, { text: String(x.fresh), cls: r.first === x ? 'hl' : '' }, { text: pc(x.pct), cls: r.first === x ? 'hl' : '' }])} />
              <Checks items={[
                r.later.length ? { ok: false, text: `New information rose above the threshold again in ${runName(r.later[0])} (${pc(r.later[0].pct)}). Go on, or look at what sets those participants apart.` } : null,
                r.reached !== null && !r.later.length && n > r.first.to ? { ok: true, text: `It stayed at or below the threshold up to interview ${n}.` } : null,
                orders ? { ok: r.reached === null || share >= 95 ? undefined : false, text: !orders.met ? 'In 1,000 random orders of these interviews the threshold was never reached, so the result does not depend on the order.' : `In 1,000 random orders of the same interviews, the threshold was reached in ${share}%, at interview ${orders.median} on average (median; 5th to 95th percentile ${orders.low} to ${orders.high}).${r.reached !== null && share < 95 ? ' The result depends on who came first: hold a few more interviews.' : ''}` } : null,
                codes && L.once.length ? { text: `${some(L.once.length, 'code')} of the ${L.unique} came up in one interview only: ${L.once.slice(0, 8).join(', ')}${L.once.length > 8 ? ' and others' : ''}.` } : null,
              ]} />
              <Report text={saturationReport(r)} />
            </>
          ) : null}
          <Disclose title="When this fits, and when it does not">
            <p>It was developed for inductive thematic analysis with a codebook, on a fairly narrow question, and tested on in-depth interviews. It counts codes at one level: decide whether you count codes, subthemes or themes, and say so.</p>
            <p>Reaching the threshold does not prove that nothing is left to find. It shows that recent interviews added little to what the first ones gave, and lets the reader judge.</p>
            <p>It has not been tested on group discussions or for phenomenology. Braun and Clarke (2021) hold that saturation does not fit reflexive thematic analysis. Grounded theory has its own rule, theoretical saturation.</p>
          </Disclose>
          <h3>References</h3>
          <Refs ids={['guest2020', 'braunClarke2021']} refs={REFS} />
        </section>
      ) : null}
    </>
  );
}

/* ---------------------------------------------------------- analysis --- */

function AnalysisPanel({ Q, setQ, plan }) {
  const ap = APPROACHES.find((x) => x.id === Q.approach), options = ANALYSES.filter((x) => !x.only || x.only === ap?.id);
  const a = analysisIn(Q);
  const coding = Q.coding === 'reflexive' ? 'reflexive' : 'codebook', trust = obj(Q.trust), translate = Q.translate === true;
  const T = list(Q.themes).map(obj);
  const setT = (i, patch) => setQ({ themes: T.map((t, j) => (j === i ? { ...t, ...patch } : t)) });
  const used = T.filter((t) => has(t.name) || has(t.codes) || has(t.quotes));
  const bad = clash({ approach: ap?.id, analysis: a?.id, coding, stop: Q.stop });
  return (
    <>
      <section class="panel stack" aria-labelledby="an-h">
        <h2 id="an-h">How will you analyse the data?</h2>
        <Choices label="How will you analyse the data?" value={a?.id} onChange={(id) => setQ({ analysis: id })} options={options.map((x) => ({ id: x.id, t: x.name, h: x.sub }))} />
        {a?.id === 'thematic' ? (
          <div class="stack">
            <Seg wide label="Which kind of thematic analysis" value={coding} onChange={(v) => setQ({ coding: v })} options={CODING.map((c) => ({ value: c.id, label: c.name }))} />
            <p class="small flush">{CODING.find((c) => c.id === coding).def}</p>
          </div>
        ) : null}
        {a ? (
          <fieldset class="q">
            <legend>What will make the findings trustworthy?</legend>
            <p class="small qhint">Choose what you will really do. Not every strategy suits every study.</p>
            <div class="checklist">
              {TRUST.map((t) => <label class="check"><input type="checkbox" checked={trust[t.id] === true} onChange={(e) => setQ({ trust: { ...trust, [t.id]: e.currentTarget.checked } })} /> <span><strong>{t.name}</strong> ({t.criterion.toLowerCase()}). {t.def}.</span></label>)}
              <label class="check"><input type="checkbox" checked={translate} onChange={(e) => setQ({ translate: e.currentTarget.checked })} /> <span>The transcripts will be translated for the analysis.</span></label>
            </div>
          </fieldset>
        ) : null}
      </section>
      {a ? (
        <section class="panel stack result-panel" aria-labelledby="anr-h" aria-live="polite">
          <h2 id="anr-h">{a.name}</h2>
          <p class="flush"><strong>It suits: </strong>{a.fits}</p>
          <div class="prose"><ol style="margin-bottom:0">{a.steps.map((x) => <li>{x}</li>)}</ol></div>
          {bad ? <Callout kind="warn" mark="Check"><p>Your sampling stops at saturation, which Braun and Clarke (2021) hold does not fit reflexive thematic analysis. Choose information power under Approach and sample, or work with an agreed codebook.</p></Callout> : null}
          <Report label="For your protocol" text={analysisReport({ analysis: a.id, coding, trust, translate })} />
          <h3>References</h3>
          <Refs ids={[...a.refs, ...(a.id === 'thematic' ? ['braunClarke2021'] : []), 'korstjens2018'].filter((x, i, xs) => xs.indexOf(x) === i)} refs={REFS} />
        </section>
      ) : null}

      <section class="panel stack" aria-labelledby="th-h">
        <h2 id="th-h">Themes, codes and quotations</h2>
        <p class="small flush">Fill these in as the analysis takes shape. Codes and quotations go one to a line, so a column can be pasted from Word or Excel. The app keeps them on this device only: leave out names all the same.</p>
        {T.length ? null : <div><button type="button" class="btn ghost small" onClick={() => setQ({ themes: THEMES_EXAMPLE.map((t) => ({ ...t })) })}>Load an example (invented)</button></div>}
        {T.map((t, i) => (
          <fieldset class="varcard">
            <legend>Theme {i + 1}</legend>
            <TextField long label="Theme" value={str(t.name)} onInput={(v) => setT(i, { name: v })} placeholder="Distance and lost wages decide the day" hint="What was found, in a few words." />
            <Area id={`th-m${i}`} rows={2} label="What it means" value={str(t.meaning)} onInput={(v) => setT(i, { meaning: v })} />
            <Area id={`th-c${i}`} rows={3} label="Codes, one to a line" value={str(t.codes)} onInput={(v) => setT(i, { codes: v })} placeholder="Distance: how far the centre is" hint="After a colon, say what the code covers." />
            <Area id={`th-q${i}`} rows={4} label="Quotations, one to a line" value={str(t.quotes)} onInput={(v) => setT(i, { quotes: v })} placeholder="The bus comes twice a day. | P07, mother, 24 years" hint="After a bar ( | ), give the participant's code and what the reader needs to know." />
            <div class="btn-row">
              {i ? <button type="button" class="btn ghost small" aria-label={`Move theme ${i + 1} up`} onClick={() => setQ({ themes: swap(T, i, i - 1) })}>Move up</button> : null}
              <button type="button" class="btn ghost small" aria-label={`Remove theme ${i + 1}`} onClick={() => setQ({ themes: T.filter((_, j) => j !== i) })}>Remove</button>
            </div>
          </fieldset>
        ))}
        <div><button type="button" class="btn ghost small" onClick={() => setQ({ themes: [...T, {}] })}><Icon name="plus" /> Add a theme</button></div>
      </section>
      {used.length ? (
        <section class="panel stack result-panel" aria-labelledby="thr-h" aria-live="polite">
          <div>
            <h2 id="thr-h" style="margin-bottom:6px">{some(used.length, 'theme')}</h2>
            <p class="verdict-line mono">{some(used.reduce((s, t) => s + parseCodes(t.codes).length, 0), 'code')}, {some(used.reduce((s, t) => s + parseQuotes(t.quotes).length, 0), 'quotation')}</p>
          </div>
          <Checks items={themeChecks(T)} />
          <p class="small flush">Avoid counts such as "13 of 20 participants said". The people were chosen for variety, so the share means nothing outside the sample (Gale and colleagues 2013).</p>
          <SaveWord blocks={themeBlocks(T, { title: studyTitle(plan) })} file="themes-and-codebook.docx" title="Themes, codes and quotations" label="Download the tables (.docx)" />
          <h3>References</h3>
          <Refs ids={['kiger2020', 'gale2013', 'coreq']} refs={REFS} />
        </section>
      ) : null}
    </>
  );
}

/* ---------------------------------------------------- mixed methods --- */

function WhereList({ items, prefix, where, setWhere }) {
  return (
    <div class="ckl">{items.map((x) => {
      const id = x.id || `${prefix}${x.n}`;
      return (
        <div class="ckrow">
          <p><strong>{x.n}</strong> {x.name}</p>
          <p class="small">{x.what}</p>
          <input type="text" aria-label={`Item ${x.n}, ${x.name}: reported in`} placeholder="Page or section" value={str(where[id])} onInput={(e) => setWhere({ ...where, [id]: e.currentTarget.value })} />
        </div>
      );
    })}</div>
  );
}

function MixedPanel({ Q, setQ, plan }) {
  const M = obj(Q.mixed), d = MIXED.find((x) => x.id === M.design), where = obj(Q.where);
  const set = (patch) => setQ({ mixed: { ...M, ...patch } });
  const rows = list(M.rows).map(obj);
  const setRow = (i, patch) => set({ rows: rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const used = rows.filter((r) => has(r.topic) || has(r.quan) || has(r.qual));
  const state = { design: d?.id, quan: str(M.quan), qual: str(M.qual), priority: M.priority };
  const s = samplePlan(obj(Q.plan), Q.approach);
  const mine = !s.errors.length && (s.idi || s.fgd) ? [s.idi ? some(s.idi, 'in-depth interview') : '', s.fgd ? some(s.fgd, 'focus group discussion') : ''].filter(Boolean).join(' and ') : '';
  const done = GRAMMS.filter((g) => has(where[`g${g.n}`])).length;
  return (
    <>
      <section class="panel stack" aria-labelledby="mm-h">
        <h2 id="mm-h">Which comes first?</h2>
        <Choices label="Which comes first?" value={d?.id} onChange={(id) => set({ design: id })} options={MIXED.map((x) => ({ id: x.id, t: x.ask, h: x.sub }))} />
        {d ? (
          <>
            <Area id="mm-n" rows={2} label="The quantitative strand" value={str(M.quan)} onInput={(v) => set({ quan: v })} placeholder={JOINT_EXAMPLE.quan} hint="The design, the participants and their number." />
            <Area id="mm-q" rows={2} label="The qualitative strand" value={str(M.qual)} onInput={(v) => set({ qual: v })} placeholder={JOINT_EXAMPLE.qual} hint="Interviews or discussions, with whom, and how many." />
            {mine && !has(M.qual) ? <div><button type="button" class="btn ghost small" onClick={() => set({ qual: mine })}>Use my planned sample ({mine})</button></div> : null}
            <SelectField label="Which strand carries more weight" value={PRIORITY.some((p) => p.id === M.priority) ? M.priority : ''} onChange={(v) => set({ priority: v })} options={[{ value: '', label: 'Choose' }, ...PRIORITY.map((p) => ({ value: p.id, label: p.name }))]} />
          </>
        ) : null}
      </section>
      {d ? (
        <section class="panel stack result-panel" aria-labelledby="mmr-h" aria-live="polite">
          <div>
            <h2 id="mmr-h" style="margin-bottom:6px">{d.name}</h2>
            <p class="verdict-line mono">The strands are joined by {d.link.toLowerCase()}</p>
          </div>
          <p class="flush">{d.about}</p>
          <p class="flush"><strong>Use it </strong>{d.use[0].toLowerCase() + d.use.slice(1)}</p>
          <SvgFigure file="mixed-methods-design" svg={mixedSvg(state)} narrow={mixedSvg(state, 320)} label={`Diagram of the ${d.name.toLowerCase()}. ${mixedReport(state)}`} />
          <Report label="For your protocol" text={mixedReport(state)} />
          <h3>References</h3>
          <Refs ids={['fetters2013']} refs={REFS} />
        </section>
      ) : null}

      <section class="panel stack" aria-labelledby="jd-h">
        <h2 id="jd-h">Joint display</h2>
        <p class="small flush">Set the numbers and the interviews side by side, topic by topic, and say what they mean together. It is where the two strands become one study.</p>
        {rows.length ? null : <div><button type="button" class="btn ghost small" onClick={() => set({ ...JOINT_EXAMPLE, ...(d ? { design: d.id } : {}), ...(has(M.quan) ? { quan: M.quan } : {}), ...(has(M.qual) ? { qual: M.qual } : {}), rows: JOINT_EXAMPLE.rows.map((r) => ({ ...r })) })}>Load an example (invented results)</button></div>}
        {rows.map((r, i) => {
          const f = FIT.find((x) => x.id === r.fit);
          return (
            <fieldset class="varcard">
              <legend>{cap(str(r.topic).trim()) || `Topic ${i + 1}`}</legend>
              <TextField label="Topic" value={str(r.topic)} onInput={(v) => setRow(i, { topic: v })} />
              <div class="fields pair">
                <Area id={`jd-n${i}`} rows={2} label="What the numbers show" value={str(r.quan)} onInput={(v) => setRow(i, { quan: v })} />
                <Area id={`jd-q${i}`} rows={2} label="What the interviews show" value={str(r.qual)} onInput={(v) => setRow(i, { qual: v })} />
              </div>
              <SelectField label="How the two fit" value={f?.id || ''} onChange={(v) => setRow(i, { fit: v })} options={[{ value: '', label: 'Choose' }, ...FIT.map((x) => ({ value: x.id, label: x.name }))]} hint={f ? `${f.def}.` : undefined} />
              <Area id={`jd-m${i}`} rows={2} label="What they mean together" value={str(r.means)} onInput={(v) => setRow(i, { means: v })} />
              <div><button type="button" class="btn ghost small" aria-label={`Remove topic ${i + 1}`} onClick={() => set({ rows: rows.filter((_, j) => j !== i) })}>Remove</button></div>
            </fieldset>
          );
        })}
        <div><button type="button" class="btn ghost small" onClick={() => set({ rows: [...rows, {}] })}><Icon name="plus" /> Add a topic</button></div>
        <Disclose title={`Reporting a mixed methods study (GRAMMS): ${done} of ${GRAMMS.length}`}>
          <WhereList items={GRAMMS} prefix="g" where={where} setWhere={(w) => setQ({ where: w })} />
        </Disclose>
      </section>
      {used.length || done ? (
        <section class="panel stack result-panel" aria-labelledby="jdr-h" aria-live="polite">
          <div>
            <h2 id="jdr-h" style="margin-bottom:6px">{used.length ? `${some(used.length, 'topic')} side by side` : 'No topics yet'}</h2>
            <p class="verdict-line mono">{FIT.map((f) => `${count(used.filter((r) => r.fit === f.id).length)} ${f.name.toLowerCase()}`).join(', ')}</p>
          </div>
          <Checks items={jointChecks(rows)} />
          <SaveWord blocks={mixedBlocks({ ...state, rows, where }, { title: studyTitle(plan) })} file="joint-display.docx" title="Mixed methods: design and joint display" label="Download the joint display (.docx)" />
          <h3>References</h3>
          <Refs ids={['guetterman2015', 'fetters2013', 'ocathain2008']} refs={REFS} />
        </section>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------- checklists --- */

const LISTS = {
  coreq: { name: 'COREQ', items: COREQ, ref: 'coreq', about: 'For studies with interviews or focus groups.', file: 'coreq-checklist.docx' },
  srqr: { name: 'SRQR', items: SRQR, ref: 'srqr', about: 'For any qualitative study, observation and documents included.', file: 'srqr-checklist.docx' },
};

function ChecklistPanel({ Q, setQ, plan }) {
  const which = Q.list === 'srqr' ? 'srqr' : 'coreq', L = LISTS[which], where = obj(Q.where);
  const sections = [...new Set(L.items.map((x) => x.section))], done = L.items.filter((x) => has(where[x.id])).length;
  const clear = () => setQ({ where: Object.fromEntries(Object.entries(where).filter(([k]) => !L.items.some((x) => x.id === k))) });
  return (
    <>
      <section class="panel stack" aria-labelledby="ql-h">
        <h2 id="ql-h">Where is each item reported?</h2>
        <Seg label="Checklist" value={which} onChange={(v) => setQ({ list: v })} options={[{ value: 'coreq', label: 'COREQ (32 items)' }, { value: 'srqr', label: 'SRQR (21 items)' }]} />
        <p class="small flush">{L.about} Give the page or section, or say why the item does not apply. The items are described in our words.</p>
        {sections.map((s, i) => {
          const items = L.items.filter((x) => x.section === s), n = items.filter((x) => has(where[x.id])).length;
          return <Disclose key={`${which}${s}`} title={`${s}: ${n} of ${items.length}`} open={i === 0}><WhereList items={items} where={where} setWhere={(w) => setQ({ where: w })} /></Disclose>;
        })}
      </section>
      <section class="panel stack result-panel" aria-labelledby="qlr-h" aria-live="polite">
        <div>
          <h2 id="qlr-h" style="margin-bottom:6px">{done === L.items.length ? 'Every item has a place' : `${count(done)} of ${L.items.length} items filled in`}</h2>
          <p class="verdict-line mono">{L.name}</p>
        </div>
        <SaveWord blocks={checklistBlocks(which, where, { title: studyTitle(plan) })} file={L.file} title={`${L.name} checklist`} label="Download the checklist (.docx)" />
        {done ? <div><button type="button" class="btn ghost small" onClick={clear}>Clear the checklist</button></div> : null}
        <h3>References</h3>
        <Refs ids={[L.ref]} refs={REFS} />
      </section>
    </>
  );
}

/* -------------------------------------------------------------- page --- */

const STEPS = [
  ['question', { tab: 'frame' }, 'Research Question Builder', 'The SPIDER frame, for questions about experiences and views'],
  ['ethics', { tab: 'consent' }, 'Ethics and Registration', 'The information sheet and consent form, with a line on audio-recording'],
  ['agreement', { tab: 'kappa' }, 'Agreement and Reliability', "Cohen's kappa, when two people code with the same codebook"],
  ['questionnaire', { tab: 'wording' }, 'Questionnaire Design and Validation', 'From themes to questionnaire items, when a survey follows the interviews'],
  ['trials', { tab: 'implementation' }, 'Trials and Operational Research', 'Implementation outcomes, when the interviews are part of a trial or a programme study'],
];

export default function QualitativeTool({ preset, config, modules }) {
  const [tab, setTab] = useState(() => pick(preset, 'qualitative', 'tab', 'approach'));
  const [plan, update] = usePlan(config?.id || 'research');
  const Q = obj(plan.qualitative);
  const setQ = (patch) => update({ qualitative: { ...Q, ...patch } });
  const props = { Q, setQ, plan };
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }, { label: 'Design' }]} title="Qualitative and Mixed Methods"
        lede="Plan interviews and group discussions: the approach, whom to ask and how many, and the guide. Then follow saturation, set out themes with their quotations, join them with a survey or a trial, and check the report." />
      <div class="stack">
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'approach' ? <ApproachPanel {...props} />
          : tab === 'guide' ? <GuidePanel {...props} />
          : tab === 'saturation' ? <SaturationPanel {...props} />
          : tab === 'analysis' ? <AnalysisPanel {...props} />
          : tab === 'mixed' ? <MixedPanel {...props} />
          : <ChecklistPanel {...props} />}
        <StepLinks modules={modules} title="Other steps for a qualitative study" steps={STEPS} />
      </div>
    </div>
  );
}
