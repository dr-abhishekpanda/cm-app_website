/* Tool: the numbers and the style of a draft. A pasted paper is checked for numbers that contradict each
 * other (percentages, p-values, intervals, table cells, the abstract against the text) and for the points
 * that editors and statistical reviewers raise. The draft is not kept; the limits typed for the journal
 * are, in the study plan (plan.proof). */
import { useState, useMemo } from 'preact/hooks';
import { checkNumbers, KINDS, NUMBERS_EXAMPLE } from '../../engine/numbercheck.js';
import { checkStyle, draftBlocks, GROUPS } from '../../engine/stylecheck.js';
import { count } from '../../engine/format.js';
import { PageHead, Callout, NumberField } from '../../ui/core.jsx';
import { DataTable, Disclose, Refs } from '../../ui/results.jsx';
import { usePlan } from '../../ui/plan.jsx';
import { REFS } from '../refs.js';
import { planDesign, designName } from '../designs.js';
import { Checks } from './epishared.jsx';
import { obj, str, has, Area, SaveWord, StepLinks, useDraft } from './planshared.jsx';

const some = (n, one, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`;
const LIMITS = [['abstract', 'Words in the abstract', 'abstract', 'word'], ['text', 'Words in the text', 'main text', 'word'], ['items', 'Tables and figures', 'draft', 'table and figure'], ['references', 'References', 'list', 'reference']];
const limit = (v) => { const t = str(v).replace(/[,\s]/g, ''); return /^\d{1,6}$/.test(t) ? Number(t) : null; };

/** Findings in a list: the point, then the sentence with the numbers marked. */
function Items({ items, first = 12 }) {
  const [all, setAll] = useState(false), shown = all ? items : items.slice(0, first);
  return (
    <>
      <div class="ckl">{shown.map((x) => (
        <div class="ckrow">
          <p><strong>{x.text}</strong></p>
          <p class="small"><span class="place">{[x.at.place, ...x.also].join('; ')}:</span> {x.at.before}<mark>{x.at.match}</mark>{x.at.after}</p>
        </div>
      ))}</div>
      {items.length > shown.length ? <div><button type="button" class="btn ghost small" onClick={() => setAll(true)}>Show all {count(items.length)}</button></div> : null}
    </>
  );
}

/** One point of style: why it matters, then where it stands. */
function Point({ p }) {
  const [all, setAll] = useState(false), list = p.list ? (all ? p.list : p.list.slice(0, 30)) : [];
  return (
    <Disclose title={`${p.name}: ${count(p.n)}`}><div class="stack">
      <p class="flush">{p.why}</p>
      {p.list ? <p class="small flush">{list.join('; ')}.</p> : <div class="ckl">{p.hits.map((h) => <div class="ckrow"><p class="small"><span class="place">{h.place}:</span> {h.before}<mark>{h.match}</mark>{h.after}</p></div>)}</div>}
      {p.list && p.list.length > list.length ? <div><button type="button" class="btn ghost small" onClick={() => setAll(true)}>Show all {count(p.list.length)}</button></div> : null}
      {p.hits && p.n > p.hits.length ? <p class="small flush">The first {p.hits.length} of {count(p.n)} are shown.</p> : null}
    </div></Disclose>
  );
}

export default function ProofTool({ config, modules }) {
  const [plan, update] = usePlan(config?.id || 'research'), kept = obj(obj(plan.proof).limits);
  const [draft, setDraft] = useDraft(), blank = !has(draft);
  const design = planDesign(plan), key = design ? `${design.family}/${design.id}` : '';
  const numbers = useMemo(() => checkNumbers(draft), [draft]), style = useMemo(() => checkStyle(draft, design), [draft, key]);
  const of = (...v) => numbers.items.filter((x) => v.includes(x.verdict)), wrong = of('differs'), look = of('look'), round = of('round'), open = of('unmatched');
  const L = style.length, size = { abstract: L.abstract, text: L.text, items: L.table + L.figure, references: L.references };
  const over = LIMITS.flatMap(([k, , where, unit]) => { const m = limit(kept[k]); return m !== null && size[k] > m ? [k === 'items' ? `${count(size[k])} tables and figures, ${count(size[k] - m)} more than the ${count(m)} allowed.` : `The ${where} has ${some(size[k], unit)}, ${count(size[k] - m)} more than the ${count(m)} allowed.`] : []; });
  const limits = LIMITS.some(([k]) => limit(kept[k]) !== null), points = style.points;
  const refs = [...new Set(['statcheck', 'altmanPfromCI', ...points.flatMap((p) => p.refs)])];
  const head = !wrong.length && !look.length ? 'No contradictions were found' : [wrong.length ? some(wrong.length, 'number to correct', 'numbers to correct') : '', look.length ? `${count(look.length)} to look at again` : ''].filter(Boolean).join(', ');
  return (
    <article class="tool">
      <PageHead crumbs={[{ label: 'Tools', href: '#/tools' }]} title="Numbers and Style of a Draft" lede="Paste a paper, a thesis chapter or a report. The app checks its numbers against each other and lists the points that editors and statistical reviewers raise." />
      <section class="panel stack" aria-labelledby="pd-h">
        <h2 id="pd-h">Paste your draft</h2>
        <p class="small flush">Copy everything from Word: the title, the abstract, the headings, the tables with their captions, and the references. The draft stays on this device and is not saved.</p>
        <Area id="pd-text" label="The text of the draft" value={draft} onInput={setDraft} rows={8} placeholder="Title, abstract, introduction, methods, results with tables, discussion, references" />
        <div class="btn-row">
          {blank ? <button type="button" class="btn ghost small" onClick={() => setDraft(NUMBERS_EXAMPLE)}>Load an example draft (made up)</button>
            : <button type="button" class="btn ghost small" onClick={() => setDraft('')}>Remove the draft</button>}
        </div>
        <Disclose title={limits ? 'Limits of the journal: set' : 'Limits of the journal'}><div class="stack">
          <p class="small flush">From the instructions to authors. These are saved with your study plan.</p>
          <div class="fields nums">{LIMITS.map(([k, label]) => <NumberField label={label} value={str(kept[k])} inputMode="numeric" error={has(kept[k]) && limit(kept[k]) === null ? 'Enter a whole number' : undefined} onInput={(v) => update({ proof: { ...obj(plan.proof), limits: { ...kept, [k]: v } } })} />)}</div>
        </div></Disclose>
      </section>
      {blank ? null : (
        <>
          <section class="panel stack result-panel" aria-labelledby="pn-h" aria-live="polite">
            <div>
              <h2 id="pn-h" style="margin-bottom:6px">{head}</h2>
              <p class="verdict-line mono">{some(numbers.looked, 'number')} checked; {some(numbers.draft.words, 'word')} and {some(numbers.tables, 'table')} read</p>
            </div>
            <Callout mark="Read each one"><p>The check compares what is printed. It cannot tell which of two numbers is wrong, and it can misread a sentence. In 137 published papers kept aside to test it, it reported 13 contradictions: 11 were there in print, and two were misreadings.</p></Callout>
            {!numbers.tables ? <Checks items={[{ ok: false, text: 'No table was found. Copy the tables from Word or Excel together with the text, so that their cells are checked too.' }]} /> : null}
            {wrong.length ? <><h3>Numbers that do not agree</h3><Items key={`w${draft.length}`} items={wrong} /></> : null}
            {look.length ? <><h3>Look at these again</h3><Items key={`l${draft.length}`} items={look} /></> : null}
            {round.length ? <Disclose title={`The last digit is off: ${count(round.length)}`}><div class="stack"><p class="small flush">Cut instead of rounded, or rounded twice. Small, but readers who check a table will find them.</p><Items items={round} /></div></Disclose> : null}
            {open.length ? <Disclose title={`Could not be checked: ${count(open.length)}`}><div class="stack"><p class="small flush">Something the check needs is not in the text, such as the total or the degrees of freedom. A reader will miss it too.</p><Items items={open} /></div></Disclose> : null}
            <Disclose title="What was checked">
              <DataTable wrap add={false} numeric={[1, 2, 3, 4]} columns={['Kind', 'Found', 'Agree', 'Listed above', 'Not checked']} rows={KINDS.map(([k, name]) => { const s = numbers.sums[k]; return [name, count(s.all), count(s.ok), count(s.round + s.look + s.differs), count(s.unmatched)]; })} />
              <p class="small">Percentages are compared with their counts and totals. A p-value is worked out again from t, F, {'\u03c7\u00b2'} or z, and from the confidence interval. A number counts as right if any value that rounds to it would be.</p>
            </Disclose>
          </section>
          <section class="panel stack" aria-labelledby="ps-h">
            <div>
              <h2 id="ps-h" style="margin-bottom:6px">{points.length ? `${some(points.length, 'point')} of style` : 'No points of style'}</h2>
              <p class="small flush">{design ? `Read as your study plan says: ${designName(design, plan.design?.variant).toLowerCase()}.` : style.design.cross ? 'Read as a cross-sectional study, from its own words.' : style.design.observational ? 'Read as an observational study, from its own words.' : 'The instructions of the journal come first.'} Open a point to see why it matters and where it stands.</p>
            </div>
            {GROUPS.map(([g, name]) => { const list = points.filter((p) => p.group === g); return list.length ? <div class="stack"><h3>{name}</h3>{list.map((p) => <Point key={p.id} p={p} />)}</div> : null; })}
          </section>
          <section class="panel stack" aria-labelledby="pl-h">
            <h2 id="pl-h">Length</h2>
            <DataTable wrap add={false} numeric={limits ? [1, 2] : [1]} columns={limits ? ['Part', 'In the draft', 'Allowed'] : ['Part', 'In the draft']}
              rows={[['Words in the title', L.title, null], ['Words in the abstract', L.abstract, 'abstract'], ['Words in the text, introduction to discussion', L.text, 'text'], ['Tables and figures', size.items, 'items'], ['References', L.references, 'references']].map(([a, n, k]) => [a, count(n), ...(limits ? [k && limit(kept[k]) !== null ? count(limit(kept[k])) : ''] : [])])} />
            {limits ? <Checks items={over.length ? over.map((text) => ({ ok: false, text })) : [{ ok: true, text: 'Within the limits you set.' }]} /> : null}
            <h3>Take the list with you</h3>
            <p class="small flush">For yourself, or for a student whose draft you are reading.</p>
            <SaveWord blocks={draftBlocks(numbers, style, { over })} file="points-to-correct.docx" title="Points to correct in the draft" label="Download the points (.docx)" />
          </section>
          <section class="panel" aria-labelledby="pr-h"><h2 id="pr-h">References</h2><Refs ids={refs} refs={REFS} /></section>
        </>
      )}
      <StepLinks modules={modules} title="Other steps" steps={[
        ['reporting', { tab: 'draft' }, 'What the draft leaves out', 'Check it against STROBE or PRISMA 2020'],
        ['results-text', {}, 'Sentences and tables for the results', 'Built from your data, so that the numbers agree'],
        ['publishing', { tab: 'journal' }, 'The journal and the cover letter', 'Its limits, its indexes and the signs of a predatory one'],
        ['p-values', {}, 'A p-value from a test statistic', 'Work out one of them by hand'],
      ]} />
    </article>
  );
}
