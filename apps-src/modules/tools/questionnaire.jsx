/* Tool: questionnaire design and validation. Prompts on item wording and answer options; content
 * validity from expert ratings (CVI with the modified kappa, or Lawshe's CVR with exact critical
 * values); the stages of translation and cross-cultural adaptation; links to the reliability tools. */
import { useState } from 'preact/hooks';
import { cviScale, cvrScale, relevantCount, itemPrompts, optionPrompts, ADAPTATION } from '../../engine/questionnaire.js';
import { fixed, count, pValue } from '../../engine/format.js';
import { PageHead, Seg, Callout, NumberField, Icon } from '../../ui/core.jsx';
import { DataTable, Report, Refs, Stats } from '../../ui/results.jsx';
import { REFS } from '../refs.js';
import { pick, toolHref } from '../presets.js';
import { Checks, RowsTable, readRows, mkRows } from './epishared.jsx';

const TABS = [{ value: 'wording', label: 'Wording' }, { value: 'validity', label: 'Content validity' }, { value: 'translation', label: 'Translation' }, { value: 'reliability', label: 'Reliability' }];
const f2 = (x) => fixed(x, 2);

/* ----------------------------------------------------------- wording --- */

const EX_ITEMS = [
  'Do you wash your hands with soap and water?',
  "Don't you agree that ASHAs are helpful?",
  'In the last 7 days, on how many days did you take the iron and folic acid tablet?',
  'How often do you eat green leafy vegetables?',
  'I am not unhappy with the services at the PHC',
  'Have you ever smoked tobacco?',
].join('\n');

function WordingPanel() {
  const [items, setItems] = useState('');
  const [opts, setOpts] = useState('');
  const list = items.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const checked = list.map((s) => ({ s, p: itemPrompts(s) }));
  const optNotes = optionPrompts(opts.split(/\r?\n/));
  const flagged = checked.filter((c) => c.p.length).length;
  return (
    <>
      <section class="panel stack" aria-labelledby="qw-h">
        <h2 id="qw-h">Check the wording</h2>
        <div class="field">
          <label for="qw-items">Questions, one per line</label>
          <textarea id="qw-items" class="paste" rows={7} value={items} onInput={(e) => setItems(e.currentTarget.value)} placeholder="In the last 7 days, on how many days did you take the IFA tablet?" />
        </div>
        <div class="field">
          <label for="qw-opts">Answer options of a rating scale, one per line (optional)</label>
          <textarea id="qw-opts" class="paste" rows={3} value={opts} onInput={(e) => setOpts(e.currentTarget.value)} placeholder={'Not at all confident\nSlightly confident\n...'} />
        </div>
        <div class="btn-row">
          <button type="button" class="btn ghost small" onClick={() => setItems(EX_ITEMS)}>Fill in the example</button>
          {items || opts ? <button type="button" class="btn ghost small" onClick={() => { setItems(''); setOpts(''); }}>Clear</button> : null}
        </div>
      </section>
      {list.length || optNotes.length ? (
        <section class="panel stack result-panel" aria-labelledby="qwr-h" aria-live="polite">
          <div>
            <h2 id="qwr-h" style="margin-bottom:6px">{list.length ? `${count(flagged)} of ${count(list.length)} questions to look at again` : 'Answer options'}</h2>
            <p class="verdict-line mono">Prompts, not rules: read each one against what you mean to ask</p>
          </div>
          {list.length ? (
            <ol class="reflist">
              {checked.map((c, i) => (
                <li>
                  <span class="refnum mono">{i + 1}.</span>
                  <div>
                    <p>{c.s}</p>
                    {c.p.length ? c.p.map((x) => <p class="small warnline">{x.text}</p>) : <p class="small">Nothing to flag.</p>}
                  </div>
                </li>
              ))}
            </ol>
          ) : null}
          {optNotes.length ? <><h3>Answer options</h3><ul>{optNotes.map((x) => <li class="small">{x.text}</li>)}</ul></> : null}
          <Checks items={[
            { text: 'Ask a few people like your respondents to say in their own words what each question means (cognitive interviewing), then pilot the whole questionnaire.' },
            { text: 'Keep the language of the respondents: translate and back-translate if they read another language (Translation tab).' },
          ]} />
          <h3>References</h3>
          <Refs ids={['artino2014', 'boynton2004']} refs={REFS} />
        </section>
      ) : null}
    </>
  );
}

/* --------------------------------------------------- content validity --- */

const EX_COUNTS = [['Item 1', '6'], ['Item 2', '6'], ['Item 3', '5'], ['Item 4', '6'], ['Item 5', '4'], ['Item 6', '6'], ['Item 7', '5'], ['Item 8', '6']];
const EX_MATRIX = [['Item 1', '4', '4', '3', '4', '4', '3'], ['Item 2', '3', '4', '4', '4', '3', '4'], ['Item 3', '4', '2', '4', '3', '4', '4'], ['Item 4', '4', '4', '4', '4', '3', '4'], ['Item 5', '2', '3', '4', '2', '4', '3'], ['Item 6', '4', '3', '4', '4', '4', '4']];
const EX_CVR = [['Item 1', '10'], ['Item 2', '9'], ['Item 3', '8'], ['Item 4', '10'], ['Item 5', '6'], ['Item 6', '9']];
const fit = (rows, k) => rows.map((r) => ({ ...r, vals: Array.from({ length: k }, (_, j) => r.vals[j] ?? '') }));

function ValidityPanel({ preset }) {
  const [method, setMethod] = useState(() => pick(preset, 'questionnaire', 'method', 'cvi'));
  const [entry, setEntry] = useState('counts');
  const [N, setN] = useState('6');
  const [counts, setCounts] = useState(() => mkRows(EX_COUNTS));
  const [matrix, setMatrix] = useState(() => mkRows(EX_MATRIX));
  const [essential, setEssential] = useState(() => mkRows(EX_CVR));
  const [Ncvr, setNcvr] = useState('10');
  const cvi = method === 'cvi';
  const nn = Number(cvi ? N : Ncvr);
  const nOk = Number.isInteger(nn) && nn >= 1 && nn <= 60;
  const k = nOk ? nn : 1;
  let err = null, res = null;
  if (!nOk) err = 'Enter the number of experts, a whole number from 1 to 60.';
  else if (cvi && entry === 'matrix') {
    const r = readRows(fit(matrix, k), { integer: Array.from({ length: k }, (_, j) => j) });
    if (r.error) err = r.error;
    else if (!r.rows.length) err = 'Enter each expert\'s rating for each item.';
    else if (r.rows.some((x) => x.x.some((v) => v < 1 || v > 4))) err = 'Ratings must be 1, 2, 3 or 4 (1 not relevant, 4 highly relevant).';
    else res = cviScale(r.rows.map((x) => ({ label: x.label, A: relevantCount(x.x) })), k);
  } else {
    const r = readRows(cvi ? counts : essential, { integer: [0] });
    if (r.error) err = r.error;
    else if (!r.rows.length) err = 'Enter at least one item.';
    else if (r.rows.some((x) => x.x[0] > k)) err = `A count cannot be more than the ${k} experts.`;
    else res = cvi ? cviScale(r.rows.map((x) => ({ label: x.label, A: x.x[0] })), k) : cvrScale(r.rows.map((x) => ({ label: x.label, ne: x.x[0] })), k);
  }

  return (
    <>
      <section class="panel stack" aria-labelledby="cv-h">
        <h2 id="cv-h">Content validity</h2>
        <Seg label="Method" value={method} onChange={setMethod} options={[{ value: 'cvi', label: 'Relevance, 1 to 4 (CVI)' }, { value: 'cvr', label: 'Essential or not (Lawshe CVR)' }]} />
        {cvi ? (
          <>
            <NumberField label="Experts" value={N} onInput={setN} inputMode="numeric" hint="Each rates each item: 1 not relevant, 2 somewhat, 3 quite, 4 highly relevant" />
            <Seg label="Enter" value={entry} onChange={setEntry} options={[{ value: 'counts', label: 'Experts rating 3 or 4' }, { value: 'matrix', label: "Each expert's rating" }]} />
            {entry === 'counts'
              ? <RowsTable cols={['Rated 3 or 4']} rows={counts} setRows={setCounts} what="item" numeric="numeric" />
              : <RowsTable cols={Array.from({ length: k }, (_, j) => `E${j + 1}`)} rows={fit(matrix, k)} setRows={setMatrix} what="item" numeric="numeric" />}
          </>
        ) : (
          <>
            <NumberField label="Experts" value={Ncvr} onInput={setNcvr} inputMode="numeric" hint="Each calls each item essential, useful but not essential, or not necessary" />
            <RowsTable cols={['Rated essential']} rows={essential} setRows={setEssential} what="item" numeric="numeric" />
          </>
        )}
      </section>
      {err ? <Callout kind="warn" mark="Check"><p>{err}</p></Callout> : cvi ? <CviResult res={res} /> : <CvrResult res={res} />}
    </>
  );
}

function CviResult({ res }) {
  const { rows, N, ave, ua } = res;
  const lo = Math.min(...rows.map((r) => r.icvi)), hi = Math.max(...rows.map((r) => r.icvi));
  const klo = Math.min(...rows.map((r) => r.kstar)), khi = Math.max(...rows.map((r) => r.kstar));
  const range = (a, b) => (a === b ? f2(a) : `${f2(a)} to ${f2(b)}`);
  return (
    <section class="panel stack result-panel" aria-labelledby="cvr-h" aria-live="polite">
      <div>
        <h2 id="cvr-h" style="margin-bottom:6px">{count(res.kept)} of {count(rows.length)} items reach an I-CVI of .78</h2>
        <p class="verdict-line mono">S-CVI/Ave {f2(ave)}; S-CVI/UA {f2(ua)}</p>
      </div>
      <Stats items={[['S-CVI/Ave (average)', f2(ave)], ['S-CVI/UA (universal agreement)', f2(ua)], ['Experts', count(N)], ['Items', count(rows.length)]]} />
      <DataTable wrap caption="Item-level content validity; items below .78 are marked to revise or drop" columns={['Item', 'I-CVI', 'Modified kappa']}
        rows={rows.map((r) => [{ text: r.keep ? r.label : `${r.label}: revise or drop`, cls: r.keep ? '' : 'hl' }, { text: `${f2(r.icvi)} (${r.A}\u00a0of\u00a0${N})`, cls: 'wn' }, { text: `${f2(r.kstar)} ${r.rating.toLowerCase()}`, cls: 'wn' }])} numeric={[1]} />
      <Checks items={[
        N < 3 ? { ok: false, text: 'Fewer than three experts: use at least three, and preferably more (Polit and colleagues 2007).' } : null,
        N >= 3 && N <= 5 ? { text: `With ${N} experts an item reaches .78 only if ${N === 5 ? 'four or five' : 'all'} rate it 3 or 4.` } : null,
        res.aveOk ? { ok: true, text: `S-CVI/Ave ${f2(ave)} meets the .90 goal (Polit and colleagues 2007).` } : { ok: false, text: `S-CVI/Ave ${f2(ave)} is below .90: revise the items below .78 and ask the experts to rate them again.` },
        { text: 'S-CVI/UA counts only items every expert rated 3 or 4, so it falls as the panel grows. Report which index you give, or both (Polit and Beck 2006).' },
        { text: 'The modified kappa allows for chance agreement: above .74 excellent, .60 to .74 good, .40 to .59 fair.' },
      ]} />
      <Report label="For your methods section" text={`Content validity was judged by ${count(N)} experts in [INSERT: fields of expertise], who rated the relevance of each item on a 4-point scale. Item-level CVIs ranged from ${range(lo, hi)}, and ${count(res.kept)} of ${count(rows.length)} items reached .78; modified kappas ranged from ${range(klo, khi)}. The scale-level CVI was ${f2(ave)} by averaging (S-CVI/Ave) and ${f2(ua)} by universal agreement (S-CVI/UA).`} />
      <h3>References</h3>
      <Refs ids={['lynn1986', 'politBeck2006', 'politBeckOwen2007']} refs={REFS} />
    </section>
  );
}

function CvrResult({ res }) {
  const { rows, N, crit } = res;
  return (
    <section class="panel stack result-panel" aria-labelledby="cvr-h" aria-live="polite">
      <div>
        <h2 id="cvr-h" style="margin-bottom:6px">{crit ? `${count(res.kept)} of ${count(rows.length)} items reach the critical CVR` : 'No item can reach significance'}</h2>
        <p class="verdict-line mono">{crit ? `Critical CVR ${fixed(crit.cvr, 3)} for ${N} experts (${crit.ne} or more essential)` : `${N} experts: even full agreement gives p > .05`}</p>
      </div>
      <DataTable wrap caption="Content validity ratio by item; items below the critical value are marked to revise or drop" columns={['Item', 'Rated essential', 'CVR (exact p)']}
        rows={rows.map((r) => [{ text: r.keep ? r.label : `${r.label}: revise or drop`, cls: r.keep ? '' : 'hl' }, `${r.ne}\u00a0of\u00a0${N}`, { text: `${f2(r.cvr)} (${pValue(r.p).report})`, cls: 'wn' }])} numeric={[1, 2]} />
      <Checks items={[
        crit ? null : { ok: false, text: 'With four or fewer experts no CVR is significant: add experts, or use the CVI.' },
        { text: 'Critical values are exact one-tailed binomial probabilities under chance agreement, p of .05 or less (Ayre and Scally 2014). They correct errors in the table Lawshe published.' },
        res.kept ? { text: `Mean CVR of the items kept: ${f2(res.meanKept)}.` } : null,
      ]} />
      {crit ? <Report label="For your methods section" text={`${count(N)} experts in [INSERT: fields of expertise] rated each item as essential, useful but not essential, or not necessary. Lawshe's content validity ratio was computed for each item, and items with a CVR of at least ${fixed(crit.cvr, 3)} (exact one-tailed p of .05 or less for ${N} experts) were kept: ${count(res.kept)} of ${count(rows.length)} items${res.kept ? `, with a mean CVR of ${f2(res.meanKept)}` : ''}.`} /> : null}
      <h3>References</h3>
      <Refs ids={['lawshe1975', 'ayreScally2014']} refs={REFS} />
    </section>
  );
}

/* ------------------------------------------------------ translation --- */

function TranslationPanel() {
  return (
    <section class="panel stack" aria-labelledby="tr2-h">
      <h2 id="tr2-h">Translation and cross-cultural adaptation</h2>
      <p class="small" style="margin:0">Six stages for a questionnaire written in one language and used in another, such as an English scale used in Odia (Beaton and colleagues 2000).</p>
      <ol class="reflist">
        {ADAPTATION.map((s) => (
          <li><span class="refnum mono">{s.stage}</span><div><p><strong>{s.name}.</strong> {s.what}</p></div></li>
        ))}
      </ol>
      <Report label="For your methods section" text="The questionnaire was translated into [INSERT: language] following Beaton and colleagues (2000): two independent forward translations, a synthesis, two independent back translations, review by an expert committee, and a pretest of the prefinal version with [INSERT: number] respondents from [INSERT: setting], using cognitive interviews." />
      <h3>References</h3>
      <Refs ids={['beaton2000']} refs={REFS} />
    </section>
  );
}

/* ------------------------------------------------------ reliability --- */

function ReliabilityPanel({ ready }) {
  const links = [
    ['alpha', 'Internal consistency: Cronbach\'s alpha with its interval, item-rest correlations and alpha if an item is deleted'],
    ['kappa', 'Test-retest agreement for categorical items: Cohen\'s kappa, weighted for ordered answers'],
    ['icc', 'Test-retest reliability for scores: the intraclass correlation coefficient'],
  ];
  return (
    <section class="panel stack" aria-labelledby="rl3-h">
      <h2 id="rl3-h">Reliability</h2>
      <p class="small" style="margin:0">Load the pilot data once; the agreement tool computes each of these with its interval, a report sentence and R and Python code.</p>
      {ready.has('agreement') ? (
        <ul class="handovers">
          {links.map(([tab, d]) => <li><a class="handover" href={toolHref('agreement', { tab })}><span class="t">Agreement and Reliability</span><span class="d">{d}</span><Icon name="arrow" /></a></li>)}
        </ul>
      ) : <p class="small">The agreement tool is not part of this app.</p>}
    </section>
  );
}

export default function QuestionnaireTool({ preset, modules = [] }) {
  const [tab, setTab] = useState(() => pick(preset, 'questionnaire', 'tab', 'wording'));
  const ready = new Set(modules.filter((m) => m.status === 'ready').map((m) => m.id));
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }, { label: 'Prepare' }]} title="Questionnaire Design and Validation"
        lede="Look again at the wording of each question, measure content validity from expert ratings (CVI with the modified kappa, or Lawshe's CVR with exact critical values), plan the translation, and test reliability." />
      <div class="stack">
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'wording' ? <WordingPanel /> : tab === 'validity' ? <ValidityPanel preset={preset} /> : tab === 'translation' ? <TranslationPanel /> : <ReliabilityPanel ready={ready} />}
      </div>
    </div>
  );
}
