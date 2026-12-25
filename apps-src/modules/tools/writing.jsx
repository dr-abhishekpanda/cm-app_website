/* Tool: writing the paper. The manuscript as a skeleton, with the headings of its reporting guideline,
 * filled from the study plan and My results; the authors, with their CRediT roles and the four conditions
 * of authorship; and the statements a journal asks for, with the title page. Everything typed here is
 * kept in the study plan (plan.writing). */
import { useMemo, useState } from 'preact/hooks';
import { PAPERS, guideName, placesFor, manuscriptBlocks, manuscriptChecks } from '../../engine/manuscript.js';
import {
  ROLES, CONDITIONS, AI_TASKS, AI_DATA, REGISTRY_NAMES, SHARING, readOrcid, emailOk, cleanName, initialsOf, authorChecks, byline,
  gamerRows, statementChecks, titlePageBlocks, statementBlocks,
} from '../../engine/authors.js';
import { guidelineById } from '../../engine/reporting.js';
import { checkStyle } from '../../engine/stylecheck.js';
import { count, oneOf } from '../../engine/format.js';
import { PageHead, Seg, Callout, TextField, SelectField, Tick, useId } from '../../ui/core.jsx';
import { Report, Refs, Disclose } from '../../ui/results.jsx';
import { useNotebook } from '../../ui/notebook.jsx';
import { usePlan } from '../../ui/plan.jsx';
import { REFS } from '../refs.js';
import { pick, toolHref } from '../presets.js';
import { manuscriptOf, statementRows, statementsOf, titleOf } from '../paper.js';
import { planDesign } from '../designs.js';
import { Checks } from './epishared.jsx';
import { obj, list, str, has, mark, Area, Clear, SaveWord, StepLinks, DocPreview, useDraft } from './planshared.jsx';

const TABS = [{ value: 'manuscript', label: 'Manuscript' }, { value: 'authors', label: 'Authors' }, { value: 'statements', label: 'Statements' }];
const some = (n, one, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`;
const gaps = (s) => s.subs.reduce((n, x) => n + [...x.texts, ...x.prompts].join(' ').split('[INSERT:').length - 1, 0);
const brief = (s, n = 150) => { const t = str(s).replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n).replace(/\s\S*$/, '')} ...` : t; };

/* ---------------------------------------------------------- manuscript --- */

/** Where a saved result goes, in two groups. */
function PlacePick({ value, usual, places, onChange, name }) {
  const id = useId('pl');
  return (
    <div class="field">
      <label for={id}>Goes to</label>
      <select id={id} value={value} onChange={(e) => onChange(e.currentTarget.value)} aria-label={`Where this goes: ${name}`}>
        {['Methods', 'Results'].map((part) => { const xs = places.filter((p) => p.part === part); return xs.length ? <optgroup label={part}>{xs.map((p) => <option value={p.id}>{p.name}{p.id === usual ? ' (suggested)' : ''}</option>)}</optgroup> : null; })}
        <option value="leave">Leave out{usual === 'leave' ? ' (suggested)' : ''}</option>
      </select>
    </div>
  );
}

function ManuscriptPanel({ W, setW, plan, update, modules, config }) {
  const nb = useNotebook(), { ctx, m } = manuscriptOf(plan, { items: nb.items, modules, config }), { paper } = m;
  const places = placesFor(paper.guide, m.objectives), g = guidelineById(paper.guide), used = ctx.results.filter((r) => r.at !== 'leave').length;
  const blocks = manuscriptBlocks(m), more = m.objectives.length > 1;
  return (
    <>
      <section class="panel stack" aria-labelledby="mp-h">
        <h2 id="mp-h">The paper</h2>
        <SelectField label="Kind of paper" value={paper.id} onChange={(v) => setW({ paper: v })} options={PAPERS.map((p) => ({ value: p.id, label: `${p.name} (${p.guide === 'consort' ? 'CONSORT 2025' : p.guide === 'srqr' ? 'SRQR' : guidelineById(p.guide).name})` }))} hint="The headings and the prompts follow its reporting guideline." />
        {g?.variants ? <Seg label={g.choose} value={ctx.variant || g.variants[0].id} onChange={(v) => setW({ variant: { ...obj(W.variant), [g.id]: v } })} options={g.variants.map((v) => ({ value: v.id, label: v.label }))} /> : null}
        {g?.addOn ? <Tick label={g.addOn.label} checked={ctx.addOn} onChange={(v) => setW({ record: v })} /> : null}
        <Area id="wr-title" label="Title" value={ctx.title} onInput={(v) => setW({ title: v })} rows={2} placeholder="Subject, people and place: the study design" hint={typeof W.title === 'string' ? undefined : has(ctx.title) ? 'Suggested from your study plan. Make it yours.' : undefined} />
        <TextField long label="Key words" value={str(W.keywords)} onInput={(v) => setW({ keywords: v })} placeholder="anaemia; adolescent; India" />
        <TextField long label="Place" value={str(plan.place)} onInput={(v) => update({ place: v })} placeholder="Sundaragada district, Odisha" />
        <div class="fields">
          <TextField label="Data collection from" value={str(W.from)} onInput={(v) => setW({ from: v })} placeholder="June 2026" />
          <TextField label="Until" value={str(W.to)} onInput={(v) => setW({ to: v })} placeholder="August 2026" />
        </div>
      </section>
      <section class="panel stack" aria-labelledby="mr-h">
        <h2 id="mr-h">Your results</h2>
        {!nb.items.length ? (
          <Callout mark="Empty"><p>Nothing here yet. In any tool, press <strong>Add to my results</strong> under a sentence or a table. It then appears here, ready for its place in the paper.</p></Callout>
        ) : (
          <>
            <p class="small flush">{more ? 'Give each result the objective it answers. ' : ''}To change the words or the order, open <a href={toolHref('results-text', { tab: 'mine' })}>My results</a>.</p>
            <div class="ckl">{ctx.results.map((r) => (
              <div class="ckrow">
                {r.source ? <p><strong>{r.source}</strong></p> : null}
                <p class="small">{r.kind === 'table' ? `Table: ${brief(r.title) || 'without a title'}` : brief(r.text)}</p>
                <PlacePick value={r.at} usual={r.usual} places={places} name={brief(r.text || r.title, 40)} onChange={(v) => setW({ place: { ...obj(W.place), [r.id]: v } })} />
              </div>
            ))}</div>
          </>
        )}
      </section>
      <section class="panel stack result-panel" aria-labelledby="ms-h" aria-live="polite">
        <div>
          <h2 id="ms-h" style="margin-bottom:6px">{some(m.open, 'place')} still to fill in</h2>
          <p class="verdict-line mono">{some(m.words.text, 'word')} so far; {used ? `${some(used, 'result')} placed` : 'no results yet'}</p>
        </div>
        <Checks items={manuscriptChecks(m, ctx)} />
        {m.sections.map((s) => { const n = gaps(s); return (
          <Disclose key={`${paper.id}${s.id}`} title={`${s.name}: ${n ? `${count(n)} to fill in` : 'filled'}`}><div class="stack msec">
            {s.subs.map((x) => <div class="stack">{x.name ? <h3 class="sub">{x.name}</h3> : null}{(x.leads || []).map(([a, t]) => <p class="flush"><strong>{a}: </strong>{mark(t)}</p>)}{x.leads ? null : x.texts.map((t) => <p class="flush">{mark(t)}</p>)}{x.prompts.map((t) => <p class="flush">{mark(t)}</p>)}</div>)}
          </div></Disclose>
        ); })}
        <h3>Take it to Word</h3>
        <Seg label="Layout" value={W.layout === 'plain' ? 'plain' : 'manuscript'} onChange={(v) => setW({ layout: v })} options={[{ value: 'manuscript', label: 'Double-spaced, lines numbered' }, { value: 'plain', label: 'Plain' }]} />
        <div class="checklist">
          <Tick label={`Show which item of ${guideName(paper.guide).replace(/ for .*/, '')} each prompt comes from`} checked={ctx.marks} onChange={(v) => setW({ marks: v })} />
          <Tick label="The reviewers must not see who wrote it: leave out the statements, and the name and number of the ethics approval" checked={ctx.blind} onChange={(v) => setW({ blind: v })} />
        </div>
        <SaveWord blocks={blocks} file="manuscript.docx" title={ctx.title || 'Manuscript'} label="Download the manuscript (.docx)" layout={W.layout === 'plain' ? 'plain' : 'manuscript'} />
        <p class="small flush">What is still to fill in is marked in yellow. The names of the authors are on the title page, a separate file, because many journals send the paper to reviewers without them.</p>
        <h3>References</h3>
        <Refs ids={[...new Set([...(paper.guide === 'consort' ? ['consort2025'] : paper.guide === 'srqr' ? ['srqr'] : g.refs), 'leboeufBackground', 'gudexMethods', 'leboeufDiscussion', 'icmje2026'])]} refs={REFS} />
      </section>
    </>
  );
}

/* ------------------------------------------------------------- authors --- */

const cardTitle = (p, i) => { const n = cleanName(p.name); return `${i + 1}. ${n || 'New person'}${p.kind === 'thanks' ? ', to be thanked' : p.corresponding ? ', corresponding author' : ''}`; };

function PersonCard({ p, i, n, set, move, remove }) {
  const id = readOrcid(p.orcid);
  return (
    <div class="stack">
      <Seg name="Author or helper" value={p.kind === 'thanks' ? 'thanks' : 'author'} onChange={(v) => set({ kind: v })} options={[{ value: 'author', label: 'Author' }, { value: 'thanks', label: 'To be thanked' }]} />
      <div class="fields pair">
        <TextField label="Name" value={p.name || ''} onInput={(v) => set({ name: v })} placeholder="As it should be printed" />
        <TextField label="Degrees" value={p.degrees || ''} onInput={(v) => set({ degrees: v })} placeholder="MD" />
      </div>
      {p.kind === 'thanks' ? null : (
        <>
          <TextField long label="Department, institution, place" value={p.place || ''} onInput={(v) => set({ place: v })} placeholder="Department of Community Medicine, [institution], Sundaragada, Odisha, India" hint="Two affiliations: put a semicolon between them." />
          <div class="fields pair">
            <TextField label="Email" value={p.email || ''} onInput={(v) => set({ email: v })} error={has(p.email) && !emailOk(p.email) ? 'Check the address.' : undefined} />
            <TextField label="ORCID iD" value={p.orcid || ''} onInput={(v) => set({ orcid: v })} placeholder="0000-0000-0000-0000" error={id && !id.ok ? id.error : undefined} />
          </div>
          <div class="checklist">
            <Tick label="Corresponding author" checked={p.corresponding} onChange={(v) => set({ corresponding: v }, true)} />
            <Tick label="Guarantor: answers for the work as a whole, if the journal asks for one" checked={p.guarantor} onChange={(v) => set({ guarantor: v })} />
          </div>
          {p.corresponding ? <div class="fields pair"><TextField label="Phone" value={p.phone || ''} onInput={(v) => set({ phone: v })} /><TextField label="Postal address" value={p.address || ''} onInput={(v) => set({ address: v })} placeholder="If not the one above" /></div> : null}
        </>
      )}
      <div class="btn-row">
        <button type="button" class="btn ghost small" disabled={i === 0} onClick={() => move(-1)}>Move up</button>
        <button type="button" class="btn ghost small" disabled={i === n - 1} onClick={() => move(1)}>Move down</button>
        <button type="button" class="btn ghost small" onClick={remove}>Remove {cleanName(p.name) || 'this person'}</button>
      </div>
    </div>
  );
}

/** One role or condition, with a box for each person. */
function Who({ people, names, label, what, field, id, toggle }) {
  return (
    <div class="ckrow">
      <p><strong>{label}</strong></p>
      <p class="small">{what}</p>
      <div class="varpick" role="group" aria-label={label}>{people.map((p, i) => <label><input type="checkbox" checked={list(p[field]).includes(id)} onChange={() => toggle(i, field, id)} />{names[i] || `Person ${i + 1}`}</label>)}</div>
    </div>
  );
}

function AuthorsPanel({ W, setW, plan }) {
  const S = statementsOf(plan), { people } = S, setP = (next) => setW({ people: next }), named = people.some((p) => cleanName(p.name)), names = initialsOf(people);
  const [added, setAdded] = useState(0);
  const c = obj(obj(plan.ethics).consent), first = { name: str(c.pi), place: str(c.institution), email: str(c.email), phone: str(c.phone), corresponding: true };
  const edit = (i, patch, alone) => setP(people.map((p, j) => (j === i ? { ...p, ...patch } : alone && patch.corresponding ? { ...p, corresponding: false } : p)));
  const move = (i, d) => { const a = [...people]; [a[i], a[i + d]] = [a[i + d], a[i]]; setP(a); };
  const toggle = (i, field, id) => edit(i, { [field]: list(people[i][field]).includes(id) ? people[i][field].filter((x) => x !== id) : [...list(people[i][field]), id] });
  const add = (p = {}) => { setP([...people, { name: '', ...(people.length ? {} : { corresponding: true }), ...p }]); setAdded(added + 1); };
  const line = byline(people);
  return (
    <>
      <section class="panel stack" aria-labelledby="au-h">
        <h2 id="au-h">Who took part</h2>
        <p class="small flush">Agree on the list and its order early, before the first draft, and look at it again when the paper is ready. This stays on your device.</p>
        {people.map((p, i) => <Disclose key={`${i}-${people.length}`} title={cardTitle(p, i)} open={added > 0 && i === people.length - 1}><PersonCard p={p} i={i} n={people.length} set={(patch, alone) => edit(i, patch, alone)} move={(d) => move(i, d)} remove={() => setP(people.filter((_, j) => j !== i))} /></Disclose>)}
        <div class="btn-row">
          <button type="button" class="btn ghost small" onClick={() => add()}>Add a person</button>
          {!people.length && has(c.pi) ? <button type="button" class="btn ghost small" onClick={() => add(first)}>Start with {str(c.pi)}, from your ethics documents</button> : null}
        </div>
      </section>
      {named ? (
        <>
          <section class="panel stack" aria-labelledby="ro-h">
            <h2 id="ro-h">Who did what</h2>
            <p class="small flush">The 14 roles of CRediT. A person can have several, and several people can share one. Leave out what nobody did.</p>
            <div class="ckl">{ROLES.map(([id, label, what]) => <Who key={id} people={people} names={names} label={label} what={what} field="roles" id={id} toggle={toggle} />)}</div>
          </section>
          <section class="panel stack" aria-labelledby="co-h">
            <h2 id="co-h">Who is an author</h2>
            <p class="small flush">An author meets all four conditions. Those who meet fewer are thanked by name instead. Finding the money, supervising the unit in general or correcting the language does not make an author.</p>
            <div class="ckl">{CONDITIONS.map(([id, label, what]) => <Who key={id} people={people} names={names} label={label} what={what} field="meets" id={id} toggle={toggle} />)}</div>
          </section>
          <section class="panel stack result-panel" aria-labelledby="ar-h" aria-live="polite">
            <h2 id="ar-h">For the paper</h2>
            <Checks items={authorChecks(people)} />
            <div><p class="label">On the title page</p><p class="flush">{mark(line.line)}</p>{line.places.map((t) => <p class="small flush">{t}</p>)}</div>
            {S.contributions ? (
              <>
                <Seg label="Contributions" value={W.by === 'role' ? 'role' : 'person'} onChange={(v) => setW({ by: v })} options={[{ value: 'person', label: 'By person' }, { value: 'role', label: 'By role' }]} />
                <Report add={false} label="Contributions of the authors" text={S.contributions} />
              </>
            ) : null}
            <Disclose title="If the paper is for promotion"><div class="stack">
              <p class="flush">The regulations of the National Medical Commission of 2022 counted original papers, systematic reviews, meta-analyses and case series in journals of six indexes: MEDLINE, PubMed Central, Science Citation Index Expanded, Scopus, Embase and DOAJ. They named no place in the list of authors, where the rules of 2020 had asked for one of the first three or the corresponding author.</p>
              <p class="flush">There were six versions of these rules from 2009 to 2022. Read the one in force before you choose the journal, and do not change the order of the authors to suit it.</p>
            </div></Disclose>
            <h3>References</h3>
            <Refs ids={['icmje2026', 'alpi2021', 'mcnutt2018', 'mondal2022']} refs={REFS} />
          </section>
        </>
      ) : null}
    </>
  );
}

/* ---------------------------------------------------------- statements --- */

const YES_NO = (yes, no) => [{ value: 'yes', label: yes }, { value: 'no', label: no }];
const DATA = [['', 'Choose'], ['paper', 'All data are in the paper and its files'], ['repository', 'In a repository'], ['request', 'From the authors on request'], ['no', 'They cannot be shared'], ['trial', 'A trial: the seven questions of the ICMJE']];
const EARLIER = [['', 'Choose'], ['none', 'Nothing published or presented before'], ['thesis', 'From a thesis'], ['conference', 'Presented at a conference'], ['preprint', 'Posted as a preprint'], ['other', 'Something else']];
const opts = (xs) => xs.map(([value, label]) => ({ value, label }));

function AiFields({ ai, set }) {
  const tasks = list(ai.tasks), toggle = (id) => set({ tasks: tasks.includes(id) ? tasks.filter((x) => x !== id) : [...tasks, id] });
  return (
    <>
      <Seg label="Was a generative AI tool used, in the study or in the writing?" value={ai.used} onChange={(v) => set({ used: v })} options={YES_NO('Yes', 'No')} />
      {ai.used === 'yes' ? (
        <>
          <div class="fields pair">
            <TextField label="Tool, version, maker" value={ai.tools || ''} onInput={(v) => set({ tools: v })} placeholder="ChatGPT (GPT-5, OpenAI)" />
            <TextField label="When" value={ai.dates || ''} onInput={(v) => set({ dates: v })} placeholder="December 2026" />
          </div>
          <div>
            <span class="label">What for</span>
            <div class="checklist">{AI_TASKS.map(([id, label]) => <Tick label={label} checked={tasks.includes(id)} onChange={() => toggle(id)} />)}</div>
          </div>
          <div class="fields pair">
            <TextField label="In which sections" value={ai.sections || ''} onInput={(v) => set({ sections: v })} placeholder="the introduction and the discussion" />
            <TextField label="Who checked its output" value={ai.checked || ''} onInput={(v) => set({ checked: v })} placeholder="Initials, and how if it matters" />
          </div>
          <Seg label="Were data about participants entered?" value={ai.data} onChange={(v) => set({ data: v })} options={opts(AI_DATA)} />
          <Seg label="Prompts and unedited responses" value={ai.prompts} onChange={(v) => set({ prompts: v })} options={[{ value: 'supplement', label: 'In a supplementary file' }, { value: 'request', label: 'On request' }, { value: 'none', label: 'Not kept' }]} />
          <TextField long label="Could it have changed the results or the conclusions?" value={ai.effect || ''} onInput={(v) => set({ effect: v })} placeholder="The tool had no part in the analysis or the conclusions" hint="GAMER asks for this." />
        </>
      ) : null}
    </>
  );
}

function StatementsPanel({ W, setW, plan }) {
  const S = statementsOf(plan), T = obj(W.statements), [draft] = useDraft(), counts = useMemo(() => (has(draft) ? checkStyle(draft, planDesign(plan)).length : null), [draft]);
  const get = (k) => { const x = obj(T[k]); return Object.fromEntries(Object.entries(x).map(([a, v]) => [a, Array.isArray(v) ? v : str(v)])); }, set = (k) => (patch) => setW({ statements: { ...T, [k]: { ...obj(T[k]), ...patch } } }), say = (k) => (v) => setW({ statements: { ...T, [k]: v } });
  const e = get('ethics'), r = get('registration'), f = get('funding'), c = get('conflicts'), d = get('data'), v = get('earlier'), rows = statementRows(S), done = rows.filter(([, t]) => has(t) && !/\[INSERT/.test(t)).length;
  const committee = str(obj(obj(plan.ethics).consent).ecName), state = (t) => (!has(t) ? '' : /\[INSERT/.test(t) ? ': to finish' : ': done'), title = titleOf(plan), trial = S.what === 'trial', review = S.what === 'review';
  const page = titlePageBlocks({ title, short: str(W.short), type: str(W.type), people: S.people, counts, statements: rows.map(([a, t, ask]) => [a, t || `[INSERT: ${ask}]`]) });
  const checks = statementChecks({ ai: S.ai, people: S.people, thanks: str(T.thanks), trial, review, registration: { ...r, start: str(W.from) }, data: d });
  return (
    <>
      <section class="panel stack" aria-labelledby="st-h">
        <h2 id="st-h">What the journal will ask</h2>
        <p class="small flush">Answer what applies. The words below are written from your answers.</p>
        {review ? null : (
          <Disclose title={`Ethics${state(S.ethics)}`}><div class="stack">
            <TextField long label="Ethics committee" value={T.ethics && typeof obj(T.ethics).committee === 'string' ? e.committee : committee} onInput={(x) => set('ethics')({ committee: x })} placeholder="Institutional Ethics Committee of [institution]" />
            <div class="fields"><TextField label="Number of the approval" value={e.number || ''} onInput={(x) => set('ethics')({ number: x })} /><TextField label="Date" value={e.date || ''} onInput={(x) => set('ethics')({ date: x })} placeholder="12 May 2026" /></div>
            {S.reviewed ? null : <p class="small flush">Answer the questions in <a href={toolHref('ethics', { tab: 'review' })}>Ethics and Registration</a>, and the sentence on consent is written for you.</p>}
          </div></Disclose>
        )}
        <Disclose title={`Registration${state(S.registration)}`}><div class="stack">
          <Seg name="Registration" value={r.status} onChange={(x) => set('registration')({ status: x })} options={YES_NO('Registered', 'Not registered')} />
          {r.status === 'yes' ? (
            <div class="fields pair">
              <SelectField label="Registry" value={r.registry || (review ? 'PROSPERO' : 'CTRI')} onChange={(x) => set('registration')({ registry: x })} options={REGISTRY_NAMES.map((x) => ({ value: x, label: x === 'other' ? 'Another registry' : x }))} />
              {r.registry === 'other' ? <TextField label="Its name" value={r.other || ''} onInput={(x) => set('registration')({ other: x })} /> : null}
              <TextField label="Number" value={r.number || ''} onInput={(x) => set('registration')({ number: x, registry: r.registry || (review ? 'PROSPERO' : 'CTRI') })} placeholder={review ? 'CRD42' : 'CTRI/2026/01/012345'} />
              <TextField label="Date of registration" value={r.date || ''} onInput={(x) => set('registration')({ date: x })} placeholder="5 January 2026" />
            </div>
          ) : null}
          <TextField long label="Where the protocol is, if others can read it" value={str(T.protocol)} onInput={say('protocol')} placeholder="The protocol is in the supplementary files." />
        </div></Disclose>
        <Disclose title={`Funding${state(S.funding)}`}><div class="stack">
          <Seg name="Funding" value={f.kind} onChange={(x) => set('funding')({ kind: x })} options={[{ value: 'none', label: 'No funding' }, { value: 'funded', label: 'Funded' }]} />
          {f.kind === 'funded' ? (
            <>
              <TextField long label="Funder and number of the grant" value={f.source || ''} onInput={(x) => set('funding')({ source: x })} placeholder="Indian Council of Medical Research (grant [number])" />
              <Seg label="Did the funder take part in the work?" value={f.role} onChange={(x) => set('funding')({ role: x })} options={[{ value: 'none', label: 'No' }, { value: 'some', label: 'Yes' }]} />
              {f.role === 'some' ? <TextField long label="What it did" value={f.part || ''} onInput={(x) => set('funding')({ part: x })} /> : null}
            </>
          ) : null}
        </div></Disclose>
        <Disclose title={`Conflicts of interest${state(S.conflicts)}`}><div class="stack">
          <Seg name="Conflicts of interest" value={c.kind} onChange={(x) => set('conflicts')({ kind: x })} options={[{ value: 'none', label: 'None' }, { value: 'some', label: 'Some to declare' }]} />
          {c.kind === 'some' ? <TextField long label="Who, and what" value={c.text || ''} onInput={(x) => set('conflicts')({ text: x })} placeholder="A.B. has received lecture fees from [company]" /> : null}
          <p class="small flush">Ask each author. Money, posts, patents, family ties and strong beliefs can all be interests.</p>
        </div></Disclose>
        <Disclose title={`Data sharing${state(S.data)}`}><div class="stack">
          <SelectField label="Who can get the data?" value={d.kind || ''} onChange={(x) => set('data')({ kind: x })} options={opts(DATA)} />
          {d.kind === 'repository' ? <TextField long label="Where" value={d.where || ''} onInput={(x) => set('data')({ where: x })} placeholder="Name of the repository, with the DOI" /> : null}
          {d.kind === 'request' ? <TextField long label="On what condition" value={d.where || ''} onInput={(x) => set('data')({ where: x })} placeholder="with the approval of the ethics committee" /> : null}
          {d.kind === 'no' ? <TextField long label="Why not" value={d.reason || ''} onInput={(x) => set('data')({ reason: x })} placeholder="The villages, and so the families, could be recognised" /> : null}
          {d.kind === 'trial' ? SHARING.map(([k, q, ex]) => <TextField key={k} long label={q} value={d[k] || ''} onInput={(x) => set('data')({ [k]: x })} placeholder={ex} />) : null}
        </div></Disclose>
        <Disclose title={`Use of AI${state(S.said.all)}`}><div class="stack"><AiFields ai={S.ai} set={set('ai')} /></div></Disclose>
        <Disclose title={`Earlier versions${state(S.earlier)}`}><div class="stack">
          <SelectField label="Has any of it appeared before?" value={v.kind || ''} onChange={(x) => set('earlier')({ kind: x })} options={opts(EARLIER)} />
          {v.kind && v.kind !== 'none' ? <TextField long label={oneOf({ thesis: 'Whose thesis, for which degree, where and when', conference: 'Conference, place and date', preprint: 'Server and DOI' }, v.kind) || 'Where'} value={v.text || ''} onInput={(x) => set('earlier')({ text: x })} /> : null}
        </div></Disclose>
        {S.paper.id === 'case' ? (
          <Disclose title={`Consent and the patient's view${state(S.consent)}`}><div class="stack">
            <TextField long label="Consent to publish" value={str(T.consent)} onInput={say('consent')} placeholder="The patient gave written consent to the publication of this report." />
            <Area id="st-pat" label="The patient's own account" value={str(T.patient)} onInput={say('patient')} rows={2} />
          </div></Disclose>
        ) : null}
        <Disclose title={`Thanks${has(T.thanks) ? ': done' : ''}`}><div class="stack">
          <Area id="st-thx" label="Others to thank" value={str(T.thanks)} onInput={say('thanks')} rows={2} placeholder="We thank the villagers and the ASHAs of [block]." hint="People you marked as To be thanked, under Authors, are added with what they did." />
        </div></Disclose>
      </section>
      <section class="panel stack result-panel" aria-labelledby="sr-h" aria-live="polite">
        <div>
          <h2 id="sr-h" style="margin-bottom:6px">{done} of {rows.length} statements ready</h2>
          <p class="verdict-line mono">{done === rows.length ? `for a ${S.what}` : `still open: ${rows.filter(([, t]) => !has(t) || /\[INSERT/.test(t)).map(([a]) => a).join('; ')}`}</p>
        </div>
        <Checks items={checks} />
        {S.ai.used === 'yes' ? <Seg label="Where the journal wants the use of AI" value={S.own ? 'own' : 'icmje'} onChange={(x) => setW({ aiPlace: x })} options={[{ value: 'icmje', label: 'Acknowledgements and methods (ICMJE)' }, { value: 'own', label: 'A section of its own (Elsevier)' }]} /> : null}
        {rows.filter(([, t]) => has(t)).map(([name, t]) => <Report add={false} label={name} text={t} />)}
        {S.ai.used === 'yes' && !S.own && S.said.methods ? <Report add={false} label="For your methods section: use of AI" text={S.said.methods} /> : null}
        {S.ai.used === 'yes' ? <p class="small flush">{S.own ? 'Put the declaration just above the list of references.' : 'Help with the writing goes in the acknowledgements; help with data, analysis or figures goes in the methods.'} Say it in the cover letter too. Journals differ, so read the instructions of yours.</p> : null}
        <h3>Take them with you</h3>
        <p class="small flush">The title page carries the names, the statements and the counts.{counts ? '' : <> Paste the finished draft in <a href={toolHref('proof', {})}>Numbers and Style of a Draft</a>, and its words, tables and references are counted for you.</>}</p>
        <div class="fields">
          <TextField label="Short title" value={str(W.short)} onInput={(x) => setW({ short: x })} />
          <TextField label="Type of article" value={str(W.type)} onInput={(x) => setW({ type: x })} placeholder="Original article" />
        </div>
        <SaveWord blocks={page} file="title-page.docx" title="Title page" label="Download the title page (.docx)" />
        <SaveWord blocks={statementBlocks(rows, { title, gamer: S.ai.used ? gamerRows(S.ai) : null, credit: `Items after: ${REFS.gamer.text}` })} file="statements.docx" title="Statements" label="Download the statements (.docx)" />
        <Disclose title="Preview the title page"><DocPreview blocks={page} /></Disclose>
        <h3>References</h3>
        <Refs ids={['icmje2026', 'gamer', 'ganjavi2024', ...(trial ? ['taichman2017'] : []), ...(review ? [] : ['icmr2017'])]} refs={REFS} />
      </section>
    </>
  );
}

/* ---------------------------------------------------------------- page --- */

const STEPS = [
  ['publishing', { tab: 'journal' }, 'Choose the journal', 'Its limits, its indexes and the signs of a predatory one; then the cover letter'],
  ['proof', {}, 'Numbers and style of the draft', 'When the text is written, paste it back and check the numbers against each other'],
  ['reporting', { tab: 'draft' }, 'What the draft leaves out', 'Check it against STROBE or PRISMA 2020, and fill in the checklist to submit'],
  ['results-text', { tab: 'mine' }, 'My results', 'The sentences and tables you have collected, to edit and put in order'],
  ['literature', { tab: 'refs' }, 'References', 'A Vancouver list from PubMed or your reference manager'],
];

export default function WritingTool({ preset, config, modules }) {
  const [tab, setTab] = useState(() => pick(preset, 'writing', 'tab', 'manuscript'));
  const [plan, update] = usePlan(config?.id || 'research'), W = obj(plan.writing), setW = (patch) => update({ writing: { ...W, ...patch } });
  const props = { W, setW, plan, update, modules, config };
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }, { label: 'Report' }]} title="Writing the Paper"
        lede="Start from what you already have. The question, the methods and the results you collected go to their places in the paper, and every item of the reporting guideline that is still missing becomes a prompt." />
      <div class="stack">
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'manuscript' ? <ManuscriptPanel {...props} /> : tab === 'authors' ? <AuthorsPanel {...props} /> : <StatementsPanel {...props} />}
        {Object.keys(W).length ? <Clear key={tab} label="Clear what I typed in this tool" yes="Yes, clear the paper, the authors and the statements" onClear={() => update({ writing: {} })} /> : null}
        <StepLinks modules={modules} title="Other steps" steps={STEPS} />
      </div>
    </div>
  );
}
