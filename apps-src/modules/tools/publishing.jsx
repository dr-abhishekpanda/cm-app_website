/* Tool: the journal and its reviewers. Journals compared side by side, with their limits, their indexes and
 * the signs of a predatory one; the cover letter; and the reply to the reviewers, point by point. Kept in
 * the study plan (plan.publishing); the statements come from the tool Writing the Paper. */
import { useMemo, useState } from 'preact/hooks';
import { INDEXES, SIGNS, LIMIT_KEYS, journalName, journalChecks, journalTable, journalBlocks, splitReview, replyChecks, replyBlocks, LETTER_EXAMPLE, CARE_LIST, OPEN_CHARGES } from '../../engine/peer.js';
import { letterBlocks, readIssn, PROMOTION } from '../../engine/authors.js';
import { checkStyle } from '../../engine/stylecheck.js';
import { count } from '../../engine/format.js';
import { PageHead, Seg, Callout, NumberField, TextField, Tick } from '../../ui/core.jsx';
import { DataTable, Refs, Disclose } from '../../ui/results.jsx';
import { usePlan } from '../../ui/plan.jsx';
import { REFS } from '../refs.js';
import { pick, toolHref } from '../presets.js';
import { planDesign } from '../designs.js';
import { statementsOf, titleOf } from '../paper.js';
import { Checks } from './epishared.jsx';
import { obj, list, str, has, Area, Clear, Note, SaveWord, StepLinks, DocPreview, useDraft } from './planshared.jsx';

const TABS = [{ value: 'journal', label: 'Choose a journal' }, { value: 'letter', label: 'Cover letter' }, { value: 'reply', label: 'Reply to reviewers' }];
const MOST = 6;
const whole = (v) => !has(v) || /^\d{1,7}$/.test(str(v).replace(/[,\s]/g, ''));
const journalsOf = (P) => list(P.journals).filter((j) => j && typeof j === 'object').map((j) => ({ ...Object.fromEntries(Object.entries(j).map(([k, v]) => [k, typeof v === 'boolean' ? v : Array.isArray(v) ? v.map(str) : str(v)])), indexed: list(j.indexed).map(str), signs: list(j.signs).map(str) }));

/* ------------------------------------------------------------- journals --- */

function JournalCard({ j, set, remove }) {
  const id = readIssn(j.issn), flip = (k, x) => set({ [k]: j[k].includes(x) ? j[k].filter((y) => y !== x) : [...j[k], x] });
  return (
    <div class="stack">
      <TextField long label="Name of the journal" value={j.name || ''} onInput={(v) => set({ name: v })} />
      <TextField label="ISSN" value={j.issn || ''} onInput={(v) => set({ issn: v })} placeholder="1234-5679" error={id && !id.ok ? id.error : undefined} />
      <Seg label="Has it published work like yours?" value={j.fit} onChange={(v) => set({ fit: v })} options={[{ value: 'yes', label: 'Yes' }, { value: 'unsure', label: 'Not sure' }, { value: 'no', label: 'No' }]} />
      <div>
        <span class="label">Indexed in</span>
        <div class="varpick" role="group" aria-label="Indexed in">{INDEXES.map(([k, name]) => <label><input type="checkbox" checked={j.indexed.includes(k)} onChange={() => flip('indexed', k)} />{name}</label>)}</div>
      </div>
      {j.indexed.length ? <Tick label={`I looked it up in the index itself (${INDEXES.filter(([k]) => j.indexed.includes(k)).map((x) => x[2]).join(', ')}), not on the journal's site`} checked={j.seen} onChange={(v) => set({ seen: v })} /> : null}
      <Disclose title={`Warning signs: ${j.signs.length ? `${count(j.signs.length)} ticked` : 'none ticked'}`}><div class="stack">
        <p class="small flush">Look at the website and at the messages it sent you.</p>
        <div class="checklist">{SIGNS.map(([k, sign]) => <Tick label={sign} checked={j.signs.includes(k)} onChange={() => flip('signs', k)} />)}</div>
      </div></Disclose>
      <div>
        <span class="label">Limits, from its instructions to authors</span>
        <div class="fields nums">{LIMIT_KEYS.map(([k, label]) => <NumberField label={label} value={j[k] || ''} inputMode="numeric" error={whole(j[k]) ? undefined : 'Enter a whole number'} onInput={(v) => set({ [k]: v })} />)}</div>
      </div>
      <Seg label="Peer review" value={j.review} onChange={(v) => set({ review: v })} options={[{ value: 'double', label: 'Names hidden' }, { value: 'single', label: 'Reviewers see the names' }, { value: 'open', label: 'Open' }]} />
      <div class="fields pair">
        <TextField label="Charge" value={j.charge || ''} onInput={(v) => set({ charge: v })} placeholder="None, or the amount with tax" />
        <TextField label="First decision after" value={j.time || ''} onInput={(v) => set({ time: v })} placeholder="8 weeks" />
      </div>
      <TextField long label="Notes" value={j.notes || ''} onInput={(v) => set({ notes: v })} />
      <div class="btn-row"><button type="button" class="btn ghost small" onClick={remove}>Remove {has(j.name) ? j.name : 'this journal'}</button></div>
    </div>
  );
}

function JournalPanel({ P, setP, plan, update }) {
  const js = journalsOf(P), [draft] = useDraft(), [added, setAdded] = useState(0), [msg, setMsg] = useState('');
  const L = useMemo(() => (has(draft) ? checkStyle(draft, planDesign(plan)).length : null), [draft]), ours = L ? { abstract: L.abstract, text: L.text, items: L.table + L.figure, references: L.references } : {};
  const set = (i, patch) => setP({ journals: js.map((j, k) => (k === i ? { ...j, ...patch } : j)) }), t = journalTable(js), named = js.filter((j) => has(j.name));
  const choose = (j) => {
    const limits = Object.fromEntries(LIMIT_KEYS.map(([k]) => [k, has(j[k]) && whole(j[k]) ? str(j[k]) : '']));
    update({ proof: { ...obj(plan.proof), limits }, publishing: { ...P, chosen: str(j.name) } });
    setMsg(`${str(j.name)} is in your cover letter, and its limits are set in Numbers and Style of a Draft.`);
  };
  return (
    <>
      <section class="panel stack" aria-labelledby="jo-h">
        <h2 id="jo-h">Journals you are thinking of</h2>
        <p class="small flush">Two or three are enough. Start from the journals that you cite most.</p>
        {js.map((j, i) => <Disclose key={`${i}-${js.length}`} title={journalName(j, i)} open={added > 0 && i === js.length - 1}><JournalCard j={j} set={(patch) => set(i, patch)} remove={() => setP({ journals: js.filter((_, k) => k !== i) })} /></Disclose>)}
        {js.length < MOST ? <div class="btn-row"><button type="button" class="btn ghost small" onClick={() => { setP({ journals: [...js, { name: '', indexed: [], signs: [] }] }); setAdded(added + 1); }}>Add a journal</button></div> : null}
        <Disclose title="In India: promotion, and who can pay the charge"><div class="stack">
          <p class="flush">{PROMOTION}</p>
          <p class="flush">{CARE_LIST}</p>
          <p class="flush">{OPEN_CHARGES}</p>
          <p class="small flush">Read on 1 January 2027. Such rules change: look them up before you choose.</p>
        </div></Disclose>
      </section>
      {named.length ? (
        <section class="panel stack result-panel" aria-labelledby="jr-h" aria-live="polite">
          <h2 id="jr-h">{named.length === 1 ? 'What you know of it' : 'Side by side'}</h2>
          {named.map((j) => (
            <div class="stack">
              <h3>{j.name}</h3>
              <Checks items={journalChecks(j, ours)} />
              <div class="btn-row"><button type="button" class={`btn small${P.chosen === j.name ? ' ghost' : ' primary'}`} onClick={() => choose(j)}>{P.chosen === j.name ? 'Chosen; set its limits again' : 'Choose this journal'}</button></div>
            </div>
          ))}
          {msg ? <p class="small flush" role="status">{msg}</p> : null}
          <Callout mark="One sign"><p>One sign alone proves nothing: small societies in India also use a Gmail address or take papers by email. Several signs, or a journal in no index, are reason to ask a librarian or a senior colleague first.</p></Callout>
          {named.length > 1 ? <DataTable wrap="all" add={false} columns={t.columns} rows={t.rows} /> : null}
          <SaveWord blocks={journalBlocks(js, { title: titleOf(plan), credit: `${REFS.shamseer2017.text} ${REFS.grudniewicz2019.text}` })} file="journals.docx" title="Choosing a journal" label="Download the comparison (.docx)" />
          {L ? null : <p class="small flush">Paste your draft in <a href={toolHref('proof', {})}>Numbers and Style of a Draft</a>, and its length is compared with these limits.</p>}
          <h3>References</h3>
          <Refs ids={['shamseer2017', 'grudniewicz2019', 'nmcFaculty2025', 'ugcJournals2025', 'onosApc', 'icmje2026']} refs={REFS} />
        </section>
      ) : null}
    </>
  );
}

/* --------------------------------------------------------- cover letter --- */

const today = () => { try { return new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return ''; } };

function LetterPanel({ P, setP, plan }) {
  const S = statementsOf(plan), l0 = obj(P.letter), W = obj(plan.writing), l = { ...Object.fromEntries(Object.entries(l0).map(([k, v]) => [k, typeof v === 'boolean' ? v : str(v)])) };
  const val = { ...l, journal: typeof l0.journal === 'string' ? l.journal : str(P.chosen), date: typeof l0.date === 'string' ? l.date : today(), type: typeof l0.type === 'string' ? l.type : str(W.type) }, set = (patch) => setP({ letter: { ...l0, ...patch } });
  const blocks = letterBlocks(val, { title: titleOf(plan), people: S.people, earlier: S.earlier, conflicts: S.conflicts, ai: S.said.all, registration: S.registration }), open = blocks.map((b) => b.text).join(' ').split('[INSERT:').length - 1;
  const gaps = [!S.people.length ? 'the authors' : '', !S.conflicts ? 'conflicts of interest' : '', !S.said.all ? 'the use of AI' : '', !S.earlier ? 'earlier versions' : ''].filter(Boolean);
  return (
    <>
      <section class="panel stack" aria-labelledby="cl-h">
        <h2 id="cl-h">What the editor should know</h2>
        <TextField long label="Journal" value={val.journal || ''} onInput={(v) => set({ journal: v })} />
        <div class="fields">
          <TextField label="Editor" value={val.editor || ''} onInput={(v) => set({ editor: v })} placeholder="Name, if you know it" />
          <TextField label="Type of article" value={val.type || ''} onInput={(v) => set({ type: v })} placeholder="Original article" />
          <TextField label="Date" value={val.date || ''} onInput={(v) => set({ date: v })} />
        </div>
        <Area id="cl-find" label="What you found" value={val.finding || ''} onInput={(v) => set({ finding: v })} rows={2} placeholder="In [place], [number]% of [people] had [outcome], and most of them did not know it." hint="One or two sentences, with the number that matters most." />
        <Area id="cl-why" label="Why the readers of this journal need it" value={val.why || ''} onInput={(v) => set({ why: v })} rows={2} placeholder="Programme managers need this figure to plan screening, and no survey had given it for [place]." />
        <Area id="cl-oth" label="Anything else the editor must know" value={val.others || ''} onInput={(v) => set({ others: v })} rows={2} placeholder="Another paper from the same survey, on [subject], is under review at [journal]; we attach it." hint="Papers from the same data, earlier reviews, a late registration, concerns raised about the work." />
        <TextField long label="Reviewers to suggest, if the journal asks" value={val.reviewers || ''} onInput={(v) => set({ reviewers: v })} placeholder="Names, institutions and official email addresses" />
        <div class="checklist">
          <Tick label="All authors have read and approved the manuscript, agree to its submission, and meet the four conditions of authorship" checked={l.agreed === true} onChange={(v) => set({ agreed: v })} />
          <Tick label="The paper is not under consideration by another journal" checked={l.sole === true} onChange={(v) => set({ sole: v })} />
        </div>
        <p class="small flush">The letter says these two things only when you tick them.</p>
      </section>
      <section class="panel stack result-panel" aria-labelledby="lr-h" aria-live="polite">
        <h2 id="lr-h">{open ? `${count(open)} ${open === 1 ? 'place' : 'places'} still to fill in` : 'The letter is ready'}</h2>
        {gaps.length ? <p class="small flush">Still missing: {gaps.join(', ')}. Fill them in under <a href={toolHref('writing', { tab: 'statements' })}>Writing the Paper</a>, and they appear here.</p> : null}
        <DocPreview blocks={blocks} />
        <SaveWord blocks={blocks} file="cover-letter.docx" title="Cover letter" label="Download the letter (.docx)" />
        <h3>References</h3>
        <Refs ids={['icmje2026']} refs={REFS} />
      </section>
    </>
  );
}

/* ---------------------------------------------------- reply to reviewers --- */

function PointRow({ p, a, set }) {
  return (
    <div class="ckrow">
      <p><strong>{p.id}</strong>{p.part ? ` ${p.part}` : ''}</p>
      <blockquote class="said">{p.text.split('\n').map((t) => <p>{t}</p>)}</blockquote>
      {a.skip ? null : (
        <>
          <Note label={`Reply to ${p.id}`} value={str(a.reply)} onInput={(v) => set({ reply: v })} placeholder="Your reply. Begin with the answer itself" />
          <Note label={`Change in the text for ${p.id}`} value={str(a.change)} onInput={(v) => set({ change: v })} placeholder="The new words, quoted; leave empty if nothing changed" />
          {has(a.change) || has(a.where) ? <input type="text" aria-label={`Where the change for ${p.id} is`} placeholder="Page 4, lines 88 to 92, revised paper" value={str(a.where)} onInput={(e) => set({ where: e.currentTarget.value })} /> : null}
        </>
      )}
      <Tick label="No reply needed: a courtesy or an instruction" checked={a.skip} onChange={(v) => set({ skip: v })} />
    </div>
  );
}

function ReplyPanel({ P, setP, plan }) {
  const R = obj(P.reply), text = str(R.text), points = splitReview(text), answers = obj(R.answers), set = (patch) => setP({ reply: { ...R, ...patch } });
  const of = (p) => obj(answers[p.key]), who = [...new Set(points.map((p) => p.who))], left = points.filter((p) => !of(p).skip && !has(of(p).reply)).length;
  return (
    <>
      <section class="panel stack" aria-labelledby="re-h">
        <h2 id="re-h">The letter of the journal</h2>
        <p class="small flush">Paste the whole letter, with the comments of the editor and of every reviewer. It stays on this device.</p>
        <Area id="re-text" label="Comments of the editor and the reviewers" value={text} onInput={(v) => set({ text: v })} rows={7} placeholder={'Reviewer 1:\n1. ...\n2. ...'} hint={points.length ? 'If a comment is split wrongly, put a number, such as 1., at the start of each point.' : undefined} />
        <div class="btn-row">{text ? null : <button type="button" class="btn ghost small" onClick={() => set({ text: LETTER_EXAMPLE })}>Load an example letter (made up)</button>}</div>
        <TextField long label="Manuscript number" value={str(R.number)} onInput={(v) => set({ number: v })} />
      </section>
      {points.length ? (
        <>
          <section class="panel stack" aria-labelledby="rp-h">
            <h2 id="rp-h">Answer every point</h2>
            <p class="small flush">Say yes or no first, then why. Where you can, do what the reviewer asks. Where you cannot, say so and give the reason.</p>
            {who.map((w, i) => { const xs = points.filter((p) => p.who === w), n = xs.filter((p) => of(p).skip || has(of(p).reply)).length; return (
              <Disclose key={w} title={`${w}: ${count(n)} of ${count(xs.length)} done`} open={i === 0}><div class="ckl">{xs.map((p) => <PointRow key={p.key} p={p} a={of(p)} set={(patch) => set({ answers: { ...answers, [p.key]: { ...of(p), ...patch } } })} />)}</div></Disclose>
            ); })}
            <Area id="re-sum" label="The main changes, for the opening" value={str(R.summary)} onInput={(v) => set({ summary: v })} rows={2} placeholder="We added the design effect to the sample size, compared our results with NFHS-5, and cut the discussion by a third." hint="Name new data or analyses first, and points that several reviewers raised." />
          </section>
          <section class="panel stack result-panel" aria-labelledby="rr-h" aria-live="polite">
            <h2 id="rr-h">{left ? `${count(left)} ${left === 1 ? 'point' : 'points'} without a reply` : 'Every point has a reply'}</h2>
            <Checks items={replyChecks(points, answers)} />
            <SaveWord blocks={replyBlocks(points, answers, { title: titleOf(plan), number: str(R.number), summary: str(R.summary) })} file="reply-to-reviewers.docx" title="Reply to the reviewers" label="Download the reply (.docx)" />
            <p class="small flush">Each comment stands in a grey box, with the reply and the change below it.</p>
            <Clear label="Clear the letter and the replies" yes="Yes, clear them" onClear={() => setP({ reply: {} })} />
            <h3>References</h3>
            <Refs ids={['noble2017']} refs={REFS} />
          </section>
        </>
      ) : null}
    </>
  );
}

/* ---------------------------------------------------------------- page --- */

const STEPS = [
  ['writing', { tab: 'statements' }, 'Statements and title page', 'Ethics, funding, conflicts, data, the use of AI and the authors'],
  ['proof', {}, 'Numbers and style of the draft', 'The last check before you submit, with the limits of the journal'],
  ['reporting', { tab: 'checklist' }, 'The reporting checklist', 'Filled in, to upload with the paper'],
];

export default function PublishingTool({ preset, config, modules }) {
  const [tab, setTab] = useState(() => pick(preset, 'publishing', 'tab', 'journal'));
  const [plan, update] = usePlan(config?.id || 'research'), P = obj(plan.publishing), setP = (patch) => update({ publishing: { ...P, ...patch } });
  const props = { P, setP, plan, update };
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }, { label: 'Report' }]} title="Journal and Peer Review"
        lede="Choose a journal with open eyes, write the letter that goes with the paper, and answer the reviewers so that no point is missed." />
      <div class="stack">
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'journal' ? <JournalPanel {...props} /> : tab === 'letter' ? <LetterPanel {...props} /> : <ReplyPanel {...props} />}
        <StepLinks modules={modules} title="Other steps" steps={STEPS} />
      </div>
    </div>
  );
}
