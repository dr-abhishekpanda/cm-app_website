/* Tool: literature search and references. Builds a PubMed search from concepts (free-text words in
 * both spellings, MeSH headings, the Cochrane trial filters), kept in the study plan; and turns PubMed,
 * RIS or BibTeX exports into a Vancouver list, with RIS for reference managers. Offline: the search
 * reaches PubMed only through a link the user opens. */
import { useState } from 'preact/hooks';
import { buildSearch, searchChecks, conceptLine, pubmedUrl, meshUrl, spellingVariants, TEXT_FIELDS, MESH_MODES, RCT_FILTERS } from '../../engine/literature.js';
import { parseReferences, vancouver, toRis, findDuplicates, referenceChecks, parseName, citedToday } from '../../engine/references.js';
import { FRAMES } from '../../engine/question.js';
import { count } from '../../engine/format.js';
import { PageHead, Seg, Callout, NumberField, TextField, SelectField, CopyButton, Icon, downloadText } from '../../ui/core.jsx';
import { DataTable, Report, Refs, Disclose } from '../../ui/results.jsx';
import { usePlan } from '../../ui/plan.jsx';
import { REFS } from '../refs.js';
import { pick } from '../presets.js';
import { Checks } from './epishared.jsx';
import { StepLinks } from './planshared.jsx';

const TABS = [{ value: 'search', label: 'Build the search' }, { value: 'refs', label: 'Format references' }];
let nextId = 1;
const newId = () => `c${Date.now().toString(36)}${nextId++}`;

/* Parts of each question frame that a search usually combines; the rest start switched off. */
const SEARCHED = { pico: ['P', 'I'], peco: ['P', 'E'], dta: ['I', 'D'], cocopop: ['Co', 'Pop'], spider: ['S', 'PI', 'R'] };

const EXAMPLE = [
  { label: 'Adolescent girls', terms: 'adolescen*\n"adolescent girl*"\nschoolgirl*\nteen*', mesh: 'Adolescent' },
  { label: 'Iron and folic acid', terms: 'iron folic ~3\nIFA\n"iron supplement*"\n"weekly iron"', mesh: 'Iron\nFolic Acid\nDietary Supplements' },
  { label: 'Anaemia', terms: 'anaemi*\nanemi*\nhaemoglobin\nhemoglobin', mesh: 'Anemia\nHemoglobins' },
].map((c) => ({ ...c, field: 'tiab', meshMode: 'explode', on: true }));

/* ----------------------------------------------------------- search --- */

function ConceptCard({ c, i, edit, remove }) {
  const free = String(c.terms || '').split(/\r?\n/).map((t) => t.trim()).filter(Boolean);
  const have = new Set(free.map((t) => t.toLowerCase()));
  const missing = [...new Set(free.flatMap(spellingVariants))].filter((v) => !have.has(v));
  const errors = conceptLine(c).errors;
  const look = c.label || free[0] || '';
  return (
    <fieldset class="varcard">
      <legend>{c.label || `Concept ${i + 1}`}</legend>
      {c.from ? <p class="small flush">From your question: <em>{c.from}</em></p> : null}
      <div class="fields">
        <TextField label="Concept" value={c.label} onInput={(v) => edit({ label: v })} placeholder="Population, intervention, condition" />
        <label class="check" style="align-self:end"><input type="checkbox" checked={c.on !== false} onChange={(e) => edit({ on: e.currentTarget.checked })} /> Include in the search</label>
      </div>
      <div class="field">
        <label for={`ct-${c.id}`}>Free-text words and phrases, one per line</label>
        <textarea id={`ct-${c.id}`} class="paste" rows={4} value={c.terms} spellcheck={false} onInput={(e) => edit({ terms: e.currentTarget.value })} placeholder={'adolescen*\n"adolescent girl*"\niron folic ~3'} />
        <div class="hint">A * after at least four letters finds every ending (adolescen*). Add ~3 after a phrase to find its words within three words of each other.</div>
      </div>
      {errors.length ? <Callout kind="warn" mark="Check">{errors.map((e) => <p>{e}</p>)}</Callout> : null}
      {missing.length ? (
        <div class="btn-row">
          <span class="small">Other spelling:</span>
          {missing.map((m) => <button type="button" class="btn ghost small" onClick={() => edit({ terms: `${String(c.terms || '').replace(/\s+$/, '')}\n${m}` })}>Add {m}</button>)}
        </div>
      ) : null}
      <div class="field">
        <label for={`cm-${c.id}`}>MeSH headings, one per line</label>
        <textarea id={`cm-${c.id}`} class="paste" rows={2} value={c.mesh} spellcheck={false} onInput={(e) => edit({ mesh: e.currentTarget.value })} placeholder={'Anemia\nAnemia, Iron-Deficiency'} />
        <div class="hint">{look ? <a href={meshUrl(look)} target="_blank" rel="noopener">Find MeSH headings for "{look}"</a> : 'Type a concept to look up its MeSH headings.'} The MeSH database opens in a new tab.</div>
      </div>
      <div class="fields">
        <SelectField label="Search the words in" value={c.field || 'tiab'} onChange={(v) => edit({ field: v })} options={TEXT_FIELDS} />
        <SelectField label="MeSH headings" value={c.meshMode || 'explode'} onChange={(v) => edit({ meshMode: v })} options={MESH_MODES} />
      </div>
      <div class="btn-row"><button type="button" class="btn ghost small" onClick={remove}>Remove {c.label || 'this concept'}</button></div>
    </fieldset>
  );
}

function SearchPanel({ plan, update }) {
  const search = plan.search || { concepts: [], filters: {} };
  const concepts = search.concepts || [];
  const filters = search.filters || {};
  const set = (patch) => update({ search: { concepts, filters, ...patch } });
  const edit = (i, patch) => set({ concepts: concepts.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  const setF = (patch) => set({ filters: { ...filters, ...patch } });
  const frame = plan.frame, vals = plan.values?.[frame] || {};
  const fromQuestion = () => set({
    concepts: FRAMES[frame].parts.filter(([k]) => k !== 'T' && String(vals[k] ?? '').trim()).map(([k, label]) => ({
      id: newId(), label, from: vals[k], terms: '', mesh: '', field: 'tiab', meshMode: 'explode', on: SEARCHED[frame]?.includes(k) ?? true,
    })),
  });
  const s = buildSearch(concepts, filters);
  const checks = searchChecks(concepts, filters);
  const terms = s.used.reduce((a, c) => a + c.nFree + c.nMesh, 0);
  // Labels as typed, with a capital dropped only from an ordinary word (IFA stays IFA).
  const labels = s.used.map((c, i) => { const l = c.label || `concept ${i + 1}`; return /^[A-Z][a-z]/.test(l) ? l[0].toLowerCase() + l.slice(1) : l; });
  const NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const anyMesh = s.used.some((c) => c.nMesh), anyFree = s.used.some((c) => c.nFree);
  const span = s.dates?.from || s.dates?.to ? ` for records published ${s.dates.from && s.dates.to ? `from ${s.dates.from} to ${s.dates.to}` : s.dates.from ? `from ${s.dates.from}` : `up to ${s.dates.to}`}` : '';
  const say = `PubMed (MEDLINE) was searched on [INSERT: date of the search]${span}, using ${anyMesh && anyFree ? 'MeSH headings and free-text words' : anyMesh ? 'MeSH headings' : 'free-text words'} for ${NUM[labels.length] || labels.length} concept${labels.length > 1 ? 's' : ''} (${labels.join('; ')})${labels.length > 1 ? ', combined with AND' : ''}${s.rct ? `, and ${s.rct.name}` : filters.animals ? ', leaving out studies indexed as animal studies only' : ''}${filters.english ? ', limited to articles in English' : ''}. It found [INSERT: number] records. The full strategy is given in [INSERT: appendix or supplementary table].`;

  return (
    <>
      <section class="panel stack" aria-labelledby="ls-h">
        <h2 id="ls-h">Build the search</h2>
        <p class="small flush">One concept per card. Synonyms in a card are joined with OR, and the cards are joined with AND.</p>
        <div class="btn-row">
          {frame && Object.values(vals).some((v) => String(v ?? '').trim()) ? <button type="button" class="btn ghost small" onClick={fromQuestion}>Start from my question</button> : null}
          <button type="button" class="btn ghost small" onClick={() => set({ concepts: EXAMPLE.map((c) => ({ ...c, id: newId() })) })}>Fill in the example</button>
          {concepts.length ? <button type="button" class="btn ghost small" onClick={() => set({ concepts: [], filters: {} })}>Clear</button> : null}
        </div>
        {concepts.map((c, i) => <ConceptCard key={c.id} c={c} i={i} edit={(patch) => edit(i, patch)} remove={() => set({ concepts: concepts.filter((_, j) => j !== i) })} />)}
        <div class="btn-row"><button type="button" class="btn ghost small" onClick={() => set({ concepts: [...concepts, { id: newId(), label: '', terms: '', mesh: '', field: 'tiab', meshMode: 'explode', on: true }] })}>Add a concept</button></div>
        <h3>Limits</h3>
        <SelectField label="Randomised trials filter" value={filters.rct || 'none'} onChange={(v) => setF({ rct: v })} options={[{ value: 'none', label: 'None' }, ...Object.entries(RCT_FILTERS).map(([value, f]) => ({ value, label: f.label }))]} />
        {!filters.rct || filters.rct === 'none' ? <label class="check"><input type="checkbox" checked={!!filters.animals} onChange={(e) => setF({ animals: e.currentTarget.checked })} /> Leave out studies indexed as animal studies only</label> : null}
        <div class="fields">
          <NumberField label="Published from (year)" value={filters.from || ''} onInput={(v) => setF({ from: v })} inputMode="numeric" placeholder="2015" />
          <NumberField label="Up to (year)" value={filters.to || ''} onInput={(v) => setF({ to: v })} inputMode="numeric" placeholder="2026" />
        </div>
        <label class="check"><input type="checkbox" checked={!!filters.english} onChange={(e) => setF({ english: e.currentTarget.checked })} /> English only</label>
        <TextField label="Leave out records with (NOT), optional" value={filters.not || ''} onInput={(v) => setF({ not: v })} placeholder='rats[tiab] OR mice[tiab]' />
      </section>
      {s.empty ? <Callout mark="Start">Add words or MeSH headings to at least one concept, start from your research question, or fill in the example.</Callout> : (
        <section class="panel stack result-panel" aria-labelledby="lr-h" aria-live="polite">
          <div>
            <h2 id="lr-h" style="margin-bottom:6px">Your PubMed search</h2>
            <p class="verdict-line mono">{s.used.length} concept{s.used.length > 1 ? 's' : ''}, {count(terms)} terms{s.rct ? '; trials filter' : ''}{filters.english ? '; English only' : ''}</p>
          </div>
          {s.errors.length ? <Callout kind="warn" mark="Check">{s.errors.map((e) => <p>{e}</p>)}</Callout> : null}
          <pre class="code query" tabIndex={0} aria-label="PubMed search"><code>{s.query}</code></pre>
          <div class="btn-row">
            <CopyButton text={s.query} label="Copy search" />
            <a class="btn primary small" href={pubmedUrl(s.query)} target="_blank" rel="noopener">Run in PubMed <Icon name="arrow" /></a>
          </div>
          <p class="small flush">PubMed opens in a new tab with this search. Nothing leaves this app until you click.</p>
          <DataTable wrap caption="Search history, line by line, for your appendix" columns={['#', 'Search']} rows={s.lines.map((l) => [String(l.n), { text: l.text, cls: 'wn brk' }])} />
          <Checks items={checks.map((c) => ({ text: c.text }))} />
          <Report label="For your methods section" text={say} />
          <h3>References</h3>
          <Refs ids={['pubmedHelp', 'nlmWildcard', 'press2015', 'prismaS', ...(s.rct ? ['cochraneRct'] : [])]} refs={REFS} />
        </section>
      )}
    </>
  );
}

/* ------------------------------------------------------- references --- */

const EXAMPLE_REFS = `PMID- 10480833
VI  - 319
IP  - 7211
DP  - 1999 Sep 11
TI  - How to randomise.
PG  - 703-4
LID - 10.1136/bmj.319.7211.703 [doi]
AU  - Altman DG
AU  - Bland JM
TA  - BMJ
JT  - BMJ (Clinical research ed.)

PMID- 27005575
VI  - 75
DP  - 2016 Jul
TI  - PRESS Peer Review of Electronic Search Strategies: 2015 Guideline Statement.
PG  - 40-6
LID - 10.1016/j.jclinepi.2016.01.021 [doi]
AU  - McGowan J
AU  - Sampson M
AU  - Salzwedel DM
AU  - Cogo E
AU  - Foerster V
AU  - Lefebvre C
TA  - J Clin Epidemiol
JT  - Journal of clinical epidemiology

PMID- 33499930
VI  - 10
IP  - 1
DP  - 2021 Jan 26
TI  - PRISMA-S: an extension to the PRISMA Statement for Reporting Literature Searches in
      Systematic Reviews.
PG  - 39
LID - 10.1186/s13643-020-01542-z [doi]
AU  - Rethlefsen ML
AU  - Kirtley S
AU  - Waffenschmidt S
AU  - Ayala AP
AU  - Moher D
AU  - Page MJ
AU  - Koffel JB
CN  - PRISMA-S Group
TA  - Syst Rev
JT  - Systematic reviews
`;

const FORMAT_NAME = { medline: 'PubMed format', ris: 'RIS', bibtex: 'BibTeX' };
const HAND_TYPES = [
  { value: 'RPRT', label: 'Report or government document' }, { value: 'BOOK', label: 'Book' }, { value: 'CHAP', label: 'Chapter in a book' },
  { value: 'ELEC', label: 'Web page' }, { value: 'THES', label: 'Thesis or dissertation' }, { value: 'JOUR', label: 'Journal article' },
];
const BLANK = { type: 'RPRT', authors: '', title: '', journal: '', year: '', volume: '', issue: '', pages: '', edition: '', editors: '', bookTitle: '', place: '', publisher: '', url: '', cited: '', doi: '', reportNo: '' };
const names = (text) => String(text || '').split(/\r?\n|;/).map((n) => n.trim()).filter(Boolean).map((n) => (/,/.test(n) || /^\S+\s+[A-Z]{1,4}$/.test(n) ? parseName(n, { medline: !/,/.test(n) }) : parseName(n)));

function HandEntry({ onAdd }) {
  const [f, setF] = useState(BLANK);
  const set = (patch) => setF({ ...f, ...patch });
  const t = f.type;
  const ok = f.title.trim() && (t === 'ELEC' ? f.url.trim() : f.year.trim());
  const add = () => {
    onAdd({ type: t, authors: names(f.authors), editors: names(f.editors), title: f.title.trim(), journal: f.journal.trim(), year: f.year.trim(), volume: f.volume.trim(), issue: f.issue.trim(), pages: f.pages.trim(), edition: f.edition.trim(), bookTitle: f.bookTitle.trim(), place: f.place.trim(), publisher: f.publisher.trim(), url: f.url.trim(), cited: f.cited.trim() || (t === 'ELEC' || f.url.trim() ? citedToday() : ''), doi: f.doi.trim(), reportNo: f.reportNo.trim(), abbreviated: true });
    setF({ ...BLANK, type: t });
  };
  return (
    <div class="stack" style="gap:12px">
      <SelectField label="Kind of source" value={t} onChange={(v) => set({ type: v })} options={HAND_TYPES} />
      <div class="field">
        <label for="hand-au">{t === 'ELEC' ? 'Authors, if named (one per line)' : 'Authors, one per line'}</label>
        <textarea id="hand-au" class="paste" rows={2} value={f.authors} onInput={(e) => set({ authors: e.currentTarget.value })} placeholder={'Panda A\nInternational Institute for Population Sciences'} />
        <div class="hint">"Surname Initials" for people, or the full name of an organisation.</div>
      </div>
      <TextField label={t === 'CHAP' ? 'Chapter title' : t === 'ELEC' ? 'Title of the page' : 'Title'} value={f.title} onInput={(v) => set({ title: v })} placeholder={t === 'RPRT' ? 'National Family Health Survey (NFHS-5), 2019-21: India' : ''} />
      {t === 'JOUR' ? (
        <div class="fields">
          <TextField label="Journal (NLM abbreviation)" value={f.journal} onInput={(v) => set({ journal: v })} placeholder="Indian J Community Med" />
          <NumberField label="Year" value={f.year} onInput={(v) => set({ year: v })} inputMode="numeric" />
          <TextField label="Volume" value={f.volume} onInput={(v) => set({ volume: v })} />
          <TextField label="Issue" value={f.issue} onInput={(v) => set({ issue: v })} />
          <TextField label="Pages" value={f.pages} onInput={(v) => set({ pages: v })} placeholder="703-4" />
          <TextField label="DOI" value={f.doi} onInput={(v) => set({ doi: v })} />
        </div>
      ) : (
        <>
          {t === 'CHAP' ? <>
            <div class="field"><label for="hand-ed">Editors of the book, one per line</label><textarea id="hand-ed" class="paste" rows={2} value={f.editors} onInput={(e) => set({ editors: e.currentTarget.value })} /></div>
            <TextField label="Book title" value={f.bookTitle} onInput={(v) => set({ bookTitle: v })} />
          </> : null}
          <div class="fields">
            <TextField label="Place of publication" value={f.place} onInput={(v) => set({ place: v })} placeholder={t === 'THES' ? 'Bhubaneswar (OD)' : 'New Delhi'} />
            <TextField label={t === 'THES' ? 'University' : 'Publisher'} value={f.publisher} onInput={(v) => set({ publisher: v })} placeholder={t === 'RPRT' ? 'IIPS' : ''} />
            <TextField label={t === 'ELEC' ? 'Year (or c2024)' : 'Year'} value={f.year} onInput={(v) => set({ year: v })} />
            {t === 'BOOK' || t === 'CHAP' ? <TextField label="Edition" value={f.edition} onInput={(v) => set({ edition: v })} placeholder="28" /> : null}
            {t === 'CHAP' ? <TextField label="Pages of the chapter" value={f.pages} onInput={(v) => set({ pages: v })} placeholder="93-113" /> : null}
            {t === 'RPRT' ? <TextField label="Report number, if any" value={f.reportNo} onInput={(v) => set({ reportNo: v })} /> : null}
          </div>
          {t !== 'THES' ? <div class="fields">
            <TextField label={t === 'ELEC' ? 'Web address' : 'Web address, if read online'} value={f.url} onInput={(v) => set({ url: v })} placeholder="https://" />
            {t === 'ELEC' || f.url.trim() ? <TextField label="Date you consulted it" value={f.cited} onInput={(v) => set({ cited: v })} placeholder={citedToday()} /> : null}
          </div> : null}
        </>
      )}
      <div class="btn-row"><button type="button" class="btn primary small" disabled={!ok} onClick={add}>Add to the list</button></div>
    </div>
  );
}

function RefsPanel() {
  const [text, setText] = useState('');
  const [hand, setHand] = useState([]);
  const [etal, setEtal] = useState('6'), [date, setDate] = useState('year'), [doi, setDoi] = useState('doi'), [pmid, setPmid] = useState('no'), [num, setNum] = useState('dot');
  const [msg, setMsg] = useState('');
  const { format, records: parsed } = parseReferences(text);
  const records = [...parsed, ...hand];
  const opts = { etal: Number(etal), date, doi, pmid: pmid === 'yes' };
  const out = records.map((r) => vancouver(r, opts));
  const dups = findDuplicates(records);
  const dupOf = new Map(dups.flatMap((g) => g.slice(1).map((i) => [i, g[0]])));
  const issues = records.map(referenceChecks);
  const prefix = (i) => (num === 'dot' ? `${i + 1}. ` : num === 'bracket' ? `[${i + 1}] ` : '');
  const listText = out.map((s, i) => `${prefix(i)}${s}`).join('\n');
  const openFile = (e) => {
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    const rd = new FileReader();
    rd.onload = () => setText(String(rd.result || ''));
    rd.onerror = () => setMsg('That file could not be read.');
    rd.readAsText(file);
  };
  const needs = issues.filter((x) => x.length).length;
  return (
    <>
      <section class="panel stack" aria-labelledby="rf-h">
        <h2 id="rf-h">Format references</h2>
        <div class="field">
          <label for="rf-paste">References exported from PubMed, a journal, Zotero, Mendeley or Google Scholar</label>
          <textarea id="rf-paste" class="paste" rows={8} value={text} spellcheck={false} onInput={(e) => setText(e.currentTarget.value)} placeholder={'PMID- 10480833\nTI  - How to randomise.\n...'} />
          <div class="hint">{text.trim() ? (format ? `${count(parsed.length)} reference${parsed.length === 1 ? '' : 's'} read (${FORMAT_NAME[format]})` : 'Not recognised: paste PubMed format (.nbib), RIS (.ris) or BibTeX (.bib)') : 'In PubMed: Send to, Citation manager, Create file. In Google Scholar: Cite, BibTeX.'}</div>
        </div>
        <div class="btn-row">
          <label class="btn ghost small" style="cursor:pointer">Open a file<input type="file" accept=".nbib,.ris,.bib,.txt" onChange={openFile} style="position:absolute;width:1px;height:1px;opacity:0" /></label>
          <button type="button" class="btn ghost small" onClick={() => setText(EXAMPLE_REFS)}>Try an example</button>
          {text || hand.length ? <button type="button" class="btn ghost small" onClick={() => { setText(''); setHand([]); }}>Clear</button> : null}
        </div>
        {msg ? <p class="err" role="alert">{msg}</p> : null}
        <Disclose title="Add a report, book, chapter, web page or thesis by hand">
          <HandEntry onAdd={(r) => setHand([...hand, r])} />
        </Disclose>
        <h3>Style</h3>
        <Seg label="Authors before et al." value={etal} onChange={setEtal} options={[{ value: '6', label: 'Six (ICMJE)' }, { value: '3', label: 'Three' }, { value: '0', label: 'All' }]} />
        <Seg label="Date" value={date} onChange={setDate} options={[{ value: 'year', label: 'Year' }, { value: 'full', label: 'Year, month, day' }]} />
        <Seg label="DOI" value={doi} onChange={setDoi} options={[{ value: 'doi', label: 'doi:10…' }, { value: 'url', label: 'https://doi.org/…' }, { value: 'none', label: 'Leave out' }]} />
        <Seg label="PubMed ID" value={pmid} onChange={setPmid} options={[{ value: 'no', label: 'Leave out' }, { value: 'yes', label: 'Add' }]} />
        <Seg label="Numbers" value={num} onChange={setNum} options={[{ value: 'dot', label: '1.' }, { value: 'bracket', label: '[1]' }, { value: 'none', label: 'None' }]} />
      </section>
      {records.length ? (
        <section class="panel stack result-panel" aria-labelledby="rl2-h" aria-live="polite">
          <div>
            <h2 id="rl2-h" style="margin-bottom:6px">Reference list</h2>
            <p class="verdict-line mono">{count(records.length)} reference{records.length > 1 ? 's' : ''}{dups.length ? `; ${dups.length} possible duplicate${dups.length > 1 ? 's' : ''}` : ''}{needs ? `; ${needs} to check` : ''}</p>
          </div>
          <ol class="reflist">
            {out.map((s, i) => (
              <li>
                <span class="refnum mono">{prefix(i).trim() || '•'}</span>
                <div>
                  <p>{s}</p>
                  {dupOf.has(i) ? <p class="small warnline">Possibly the same as reference {dupOf.get(i) + 1}.</p> : null}
                  {issues[i].map((m) => <p class="small warnline">{m}</p>)}
                </div>
              </li>
            ))}
          </ol>
          <div class="btn-row">
            <CopyButton text={listText} label="Copy the list" />
            <button type="button" class="btn ghost small" onClick={() => setMsg(downloadText('references.ris', toRis(records), 'application/x-research-info-systems') ? '' : 'This browser did not allow the download.')}>Download RIS for Zotero or Mendeley</button>
          </div>
          <Checks items={[
            { text: 'Vancouver numbers references in the order they are first cited in the text. Keep the list in that order and cite by number.' },
            { text: 'Exports can carry errors. Check each reference against the article, and journal abbreviations against the NLM Catalog.' },
            { text: 'Follow the target journal\'s instructions where they differ from these, for example in the number of authors before et al.' },
          ]} />
          <h3>References</h3>
          <Refs ids={['nlmSamples', 'icmje2026']} refs={REFS} />
        </section>
      ) : null}
    </>
  );
}

export default function LiteratureTool({ preset, config, modules }) {
  const [tab, setTab] = useState(() => pick(preset, 'literature', 'tab', 'search'));
  const [plan, update] = usePlan(config?.id || 'research');
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }, { label: 'Plan' }]} title="Literature Search and References"
        lede="Build a PubMed search from your question, with MeSH headings, free-text words in both spellings and the Cochrane trial filters, and turn exported references into a Vancouver list. Everything works offline; the search goes to PubMed only when you open it there." />
      <div class="stack">
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'search' ? <SearchPanel plan={plan} update={update} /> : <RefsPanel />}
        <StepLinks modules={modules} title="For a systematic review" steps={[
          ['reporting', { tab: 'flow' }, 'PRISMA 2020 flow diagram', 'From records found to studies included'],
          ['reporting', { tab: 'checklist', list: 'prisma-s' }, 'PRISMA-S checklist', 'What to report about the search'],
        ]} />
      </div>
    </div>
  );
}
