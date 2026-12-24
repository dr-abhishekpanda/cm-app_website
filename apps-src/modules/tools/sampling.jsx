/* Tool: sampling and randomisation. Draws a simple random, systematic, stratified or PPS cluster
 * sample from a frame, and makes randomisation lists (simple, permuted blocks, stratified), each
 * from a seed that rebuilds the same list. */
import { useState } from 'preact/hooks';
import { rngFrom, simpleRandom, systematic, allocateStrata, ppsSystematic, allocationList, stratifiedLists, armCounts, newSeed } from '../../engine/sampling.js';
import { count, fixed } from '../../engine/format.js';
import { PageHead, Seg, Callout, NumberField, TextField, CopyButton, downloadText } from '../../ui/core.jsx';
import { DataTable, Report, Refs, Disclose } from '../../ui/results.jsx';
import { REFS } from '../refs.js';
import { pick, toolHref } from '../presets.js';
import { Checks, RowsTable, readRows, mkRows } from './epishared.jsx';

const TABS = [{ value: 'sample', label: 'Select a sample' }, { value: 'randomise', label: 'Randomisation list' }];
const METHODS = [{ value: 'srs', label: 'Simple random' }, { value: 'sys', label: 'Systematic' }, { value: 'strat', label: 'Stratified' }, { value: 'pps', label: 'Clusters (PPS)' }];
const SHOW = 1000; // rows shown on screen; the CSV always has every row

/** CSV text with a byte-order mark, so Excel reads names in Odia or Hindi correctly. */
const csv = (rows) => `\uFEFF${rows.map((r) => r.map((x) => (/[",\n]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : String(x))).join(',')).join('\r\n')}\r\n`;
const int = (v) => { const t = String(v).trim(); const x = Number(t); return t !== '' && Number.isInteger(x) ? x : NaN; };
const orList = (xs) => (xs.length < 3 ? xs.join(' or ') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);
/** Indian digit grouping with up to d decimals, and none for whole numbers: 2,000 and 1,234.5. */
const g = (x, d = 1) => (Math.abs(x - Math.round(x)) < 0.5 * 10 ** -d ? count(x) : x.toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }));
const shown = (rows) => (rows.length > SHOW ? `Showing the first ${count(SHOW)} of ${count(rows.length)} rows; the CSV has them all.` : undefined);

export function SeedField({ seed, setSeed }) {
  return (
    <div class="fields">
      <NumberField label="Seed" value={seed} onInput={setSeed} inputMode="numeric" hint="The same seed gives the same list. Record it with the list." />
      <div class="field" style="align-self:end"><button type="button" class="btn ghost small" onClick={() => setSeed(String(newSeed()))}>New seed</button></div>
    </div>
  );
}

/** Selected unit numbers as a compact grid, with a copy button. */
function UnitGrid({ units, label }) {
  return (
    <div>
      <div class="unitgrid mono" role="list" aria-label={label}>{units.slice(0, SHOW).map((u) => <span role="listitem">{u}</span>)}</div>
      <div class="copyrow">
        {units.length > SHOW ? <p class="small" style="margin:0;flex:1">Showing the first {count(SHOW)} of {count(units.length)}; the CSV has them all.</p> : <span style="flex:1" />}
        <CopyButton text={units.join(', ')} label="Copy numbers" />
      </div>
    </div>
  );
}

const Saved = ({ msg }) => (msg ? <p class="small" role="status">{msg}</p> : null);
const saveCsv = (name, rows, setMsg) => setMsg(downloadText(name, csv(rows), 'text/csv;charset=utf-8') ? `Saved ${name}.` : 'This browser did not allow the download; copy the table instead.');

/* --------------------------------------------------------- sampling --- */

const EX_STRATA = [['Rural', '1100'], ['Urban', '350']];
const EX_VILLAGES = [['Badgaon', '1200'], ['Kutra', '800'], ['Lephripara', '2500'], ['Hemgir', '600'], ['Tangarpali', '1900'], ['Bonai', '3000']];

function SamplePanel({ preset, app, ready }) {
  const [method, setMethod] = useState(() => pick(preset, 'sampling', 'method', 'srs'));
  const [frame, setFrame] = useState('count');
  const [N, setN] = useState('1450'), [n, setn] = useState('120');
  const [list, setList] = useState('');
  const [strata, setStrata] = useState(() => mkRows(EX_STRATA));
  const [alloc, setAlloc] = useState('proportional');
  const [clusters, setClusters] = useState(() => mkRows(EX_VILLAGES));
  const [m, setM] = useState('5');
  const [start, setStart] = useState('');
  const [seed, setSeed] = useState(() => String(newSeed()));
  const [msg, setMsg] = useState('');

  const names = list.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const NN = frame === 'list' ? names.length : int(N), nn = int(n), sd = int(seed);
  let res = null, err = null;
  if (!(sd >= 0)) err = 'Enter a whole-number seed, or press New seed.';
  else if (method === 'srs' || method === 'sys') {
    if (!(NN >= 1)) err = frame === 'list' ? 'Paste the sampling frame, one name or ID per line.' : 'Enter the number of units in the sampling frame as a whole number.';
    else if (!(nn >= 1 && nn <= NN)) err = `The sample size must be a whole number from 1 to ${count(NN)}.`;
    else {
      const rng = rngFrom(sd);
      const sys = method === 'sys' ? systematic(NN, nn, rng) : null;
      const units = sys ? sys.units : simpleRandom(NN, nn, rng);
      res = { kind: method, N: NN, n: nn, sys, rows: units.map((u, i) => [i + 1, u, ...(frame === 'list' ? [names[u - 1]] : [])]) };
    }
  } else if (method === 'strat') {
    const r = readRows(strata, { integer: [0], positive: [0] });
    if (r.error) err = r.error;
    else if (r.rows.length < 2) err = 'Enter at least two strata, each with the number of units in it.';
    else if (!(nn >= 1)) err = 'Enter the total sample size as a whole number.';
    else {
      try {
        const st = allocateStrata(r.rows.map((x) => ({ label: x.label, size: x.x[0] })), nn, alloc);
        const rng = rngFrom(sd), rows = [];
        for (const s of st) for (const u of simpleRandom(s.size, s.n, rng)) rows.push([rows.length + 1, s.label, u]);
        res = { kind: 'strat', alloc, n: nn, strata: st, rows, N: st.reduce((a, s) => a + s.size, 0) };
      } catch (e) { err = e.message; }
    }
  } else {
    const r = readRows(clusters, { integer: [0], positive: [0] });
    const mm = int(m), st = String(start).trim() ? Number(start) : null;
    if (r.error) err = r.error;
    else if (r.rows.length < 2) err = 'List every cluster in the area with its population.';
    else if (!(mm >= 1 && mm <= r.rows.length)) err = `Choose a whole number of clusters from 1 to ${r.rows.length}.`;
    else {
      const si = r.rows.reduce((a, x) => a + x.x[0], 0) / mm;
      if (st !== null && !(st >= 1 && st <= si)) err = `The random start must be from 1 to the sampling interval, ${g(si)}.`;
      else res = { kind: 'pps', m: mm, pps: ppsSystematic(r.rows.map((x) => ({ label: x.label, size: x.x[0] })), mm, rngFrom(sd), { start: st }) };
    }
  }

  const save = () => {
    if (res.kind === 'pps') {
      saveCsv('clusters.csv', [['Cluster', 'Population', 'Cumulative population', 'Times selected', 'Selection points'], ...res.pps.rows.map((c) => [c.label, c.size, c.cum, c.hits, c.points.map((x) => x.toFixed(1)).join('; ')])], setMsg);
    } else {
      const head = res.kind === 'strat' ? ['Order', 'Stratum', 'Unit number'] : ['Order', 'Unit number', ...(frame === 'list' ? ['Name or ID'] : [])];
      saveCsv('sample.csv', [head, ...res.rows], setMsg);
    }
  };

  return (
    <>
      <section class="panel stack" aria-labelledby="sm-h">
        <h2 id="sm-h">Select a sample</h2>
        <Seg label="Method" value={method} onChange={setMethod} options={METHODS} />
        {method === 'srs' || method === 'sys' ? (
          <>
            <Seg label="Sampling frame" value={frame} onChange={setFrame} options={[{ value: 'count', label: 'Units numbered 1 to N' }, { value: 'list', label: 'A list of names or IDs' }]} />
            {frame === 'count'
              ? <NumberField label="Units in the frame (N)" value={N} onInput={setN} inputMode="numeric" hint="Households in the survey list, children in the register, patients in the OPD record" />
              : (
                <div class="field">
                  <label for="sm-list">Sampling frame, one per line</label>
                  <textarea id="sm-list" class="paste" rows={6} value={list} onInput={(e) => setList(e.currentTarget.value)} placeholder={'HH-001 Ramesh Naik\nHH-002 Sita Oram\nHH-003 ...'} spellcheck={false} />
                  <div class="hint">{names.length ? `${count(names.length)} entries, numbered in this order` : 'Paste a column from Excel or Google Sheets'}</div>
                </div>
              )}
            <NumberField label="Sample size (n)" value={n} onInput={setn} inputMode="numeric" />
          </>
        ) : method === 'strat' ? (
          <>
            <RowsTable cols={['Units in stratum']} rows={strata} setRows={setStrata} what="stratum" numeric="numeric" />
            <NumberField label="Total sample size (n)" value={n} onInput={setn} inputMode="numeric" />
            <Seg label="Allocation" value={alloc} onChange={setAlloc} options={[{ value: 'proportional', label: 'Proportional to size' }, { value: 'equal', label: 'Equal per stratum' }]} />
          </>
        ) : (
          <>
            <RowsTable cols={['Population']} rows={clusters} setRows={setClusters} what="cluster" numeric="numeric" />
            <div class="fields">
              <NumberField label="Clusters to select" value={m} onInput={setM} inputMode="numeric" />
              <NumberField label="Random start (optional)" value={start} onInput={setStart} hint="Leave blank to draw it from the seed" />
            </div>
          </>
        )}
        <SeedField seed={seed} setSeed={setSeed} />
      </section>
      {err ? <Callout kind="warn" mark="Check"><p>{err}</p></Callout> : <SampleResult res={res} seed={sd} frame={frame} onSave={save} msg={msg} app={app} ready={ready} />}
    </>
  );
}

function SampleResult({ res, seed, frame, onSave, msg, app, ready }) {
  const p = res.pps;
  let head, verdict, table, say, checks;
  if (res.kind === 'pps') {
    const twice = p.selected.some((c) => c.hits > 1);
    head = `${count(p.selected.length)} clusters selected${twice ? `, ${count(res.m)} selections` : ''}`;
    verdict = `Sampling interval ${g(p.si)}; random start ${g(p.rs)}`;
    table = <DataTable wrap caption="Clusters listed with their cumulative population; a cluster is selected where a selection point falls in its range" columns={['Cluster', 'Population (cumulative)', 'Selected at']}
      rows={p.rows.slice(0, SHOW).map((c) => [{ text: c.label, cls: c.hits ? 'hl' : '' }, `${count(c.size)} (${count(c.cum)})`, { text: c.hits ? c.points.map((x) => g(x)).join(', ') : '—', cls: c.hits ? 'hl wn' : '' }])}
      numeric={[1, 2]} note={shown(p.rows)} />;
    say = `Using systematic selection with probability proportional to size, ${count(res.m)} clusters were selected from ${count(p.rows.length)} [INSERT: villages or wards], with a sampling interval of ${g(p.si)} (total population ${count(p.total)} divided by ${count(res.m)}) and a random start of ${g(p.rs)}${twice ? '; clusters larger than the interval were selected more than once' : ''}. Within each cluster, [INSERT: number] households were selected by [INSERT: method].`;
    checks = [
      { text: 'Within each selected cluster take the same number of households or people; with clusters chosen in proportion to size this makes the sample self-weighting (Bennett and colleagues 1991).' },
      twice ? { text: 'A cluster selected twice counts as two clusters: take twice the number of households there.' } : null,
      { text: 'Use population figures from one source and year for every cluster, and name the source in the methods.' },
      { text: 'People in a cluster resemble each other, so allow a design effect in the sample size and analyse with methods for cluster samples.' },
    ];
  } else {
    head = `${count(res.n)} of ${count(res.N)} selected`;
    verdict = res.kind === 'sys' ? `Sampling interval ${g(res.sys.k, 2)}; first unit ${res.rows[0][1]}`
      : res.kind === 'strat' ? res.strata.map((s) => `${s.label} ${count(s.n)}`).join(', ')
        : `Sampling fraction ${fixed((100 * res.n) / res.N, 1)}%`;
    table = res.kind === 'strat' ? res.strata.map((st) => (
      <div><h3 class="sub">{st.label}: {count(st.n)} of {count(st.size)}</h3><UnitGrid units={res.rows.filter((r) => r[1] === st.label).map((r) => r[2])} label={`Units selected in ${st.label}`} /></div>
    )) : frame === 'list'
      ? <DataTable wrap caption="Units selected, in the order of the list" columns={['Unit number', 'Name or ID']} rows={res.rows.slice(0, SHOW).map((r) => [String(r[1]), { text: r[2], cls: 'wn' }])} note={shown(res.rows)} />
      : <div><h3 class="sub">Unit numbers selected</h3><UnitGrid units={res.rows.map((r) => r[1])} label="Unit numbers selected" /></div>;
    say = res.kind === 'srs' ? `A simple random sample of ${count(res.n)} was drawn from a sampling frame of ${count(res.N)} [INSERT: units, such as households] using computer-generated random numbers (${app}, seed ${seed}).`
      : res.kind === 'sys' ? `A systematic random sample of ${count(res.n)} was drawn from a sampling frame of ${count(res.N)} [INSERT: units], with a sampling interval of ${g(res.sys.k, 2)} and a random start (${app}, seed ${seed}).`
        : `A stratified random sample of ${count(res.n)} was drawn from ${count(res.N)} [INSERT: units], allocated ${res.alloc === 'equal' ? 'equally' : 'in proportion to size'} across ${res.strata.length} strata (${res.strata.map((s) => `${s.label} ${count(s.n)} of ${count(s.size)}`).join('; ')}), with simple random sampling within each stratum (${app}, seed ${seed}).`;
    checks = [
      { text: 'The sampling frame must list every unit in the target population once: look for missing hamlets, migrant households and duplicates before drawing.' },
      res.kind === 'sys' ? { text: 'A systematic sample is safe unless the list repeats a pattern at the sampling interval (every tenth house a corner house, alternate beds near the door).' } : null,
      res.kind === 'strat' && res.strata.some((s) => Math.abs(s.n / s.size - res.n / res.N) > 0.01) ? { text: 'The sampling fraction differs between strata, so weight the analysis by stratum.' } : null,
      { text: 'Keep the list and the seed with the study records. Do not replace a refusal or an absent unit with a convenient neighbour: record it as non-response, and allow for non-response in the sample size.' },
    ];
  }
  return (
    <section class="panel stack result-panel" aria-labelledby="smr-h" aria-live="polite">
      <div>
        <h2 id="smr-h" style="margin-bottom:6px">{head}</h2>
        <p class="verdict-line mono">{verdict}</p>
      </div>
      {table}
      <div class="btn-row"><button type="button" class="btn ghost small" onClick={onSave}>Download as CSV</button></div>
      <Saved msg={msg} />
      <Checks items={checks} />
      {res.kind === 'pps' && ready.has('sample-size') ? <p class="small"><a href={toolHref('sample-size', { design: 'prop', cluster: 'de' })}>Sample size for a cluster survey, with a design effect</a></p> : null}
      <Report text={say} label="For your methods section" />
      <h3>References</h3>
      <Refs ids={res.kind === 'pps' ? ['bennett1991'] : ['altmanBland1999']} refs={REFS} />
    </section>
  );
}

/* ------------------------------------------------------ randomisation --- */

function RandomisePanel({ app }) {
  const [armsText, setArms] = useState('Intervention, Control');
  const [ratioText, setRatio] = useState('1:1');
  const [n, setn] = useState('60');
  const [method, setMethod] = useState('blocks');
  const [sizesText, setSizes] = useState('4, 6');
  const [strataText, setStrata] = useState('');
  const [seed, setSeed] = useState(() => String(newSeed()));
  const [msg, setMsg] = useState('');

  const names = armsText.split(',').map((s) => s.trim()).filter(Boolean);
  const ratios = ratioText.split(':').map(int);
  const strata = strataText.split(',').map((s) => s.trim()).filter(Boolean);
  const sizes = [...new Set(sizesText.split(/[,\s]+/).map(int).filter((x) => x > 0))];
  const arms = names.map((name, i) => ({ name, ratio: ratios[i] }));
  const unit = ratios.every((r) => r >= 1) ? ratios.reduce((s, r) => s + r, 0) : NaN;
  const nn = int(n), sd = int(seed);
  let err = null, lists = null;
  if (names.length < 2) err = 'Name at least two arms, separated by commas.';
  else if (new Set(names).size !== names.length) err = 'Give each arm a different name.';
  else if (ratios.length !== names.length || !(unit >= 2)) err = `Give a whole-number ratio for each arm, in the order of the arms, such as ${names.map(() => 1).join(':')}.`;
  else if (!(nn >= 1)) err = `Enter the number of participants${strata.length ? ' in each stratum' : ''} as a whole number.`;
  else if (!(sd >= 0)) err = 'Enter a whole-number seed, or press New seed.';
  else if (method === 'blocks' && !sizes.length) err = `Enter one or more block sizes, each a multiple of ${unit}.`;
  else if (new Set(strata).size !== strata.length) err = 'Give each stratum a different name.';
  else {
    try {
      const opts = { method, blockSizes: sizes };
      lists = strata.length ? stratifiedLists(strata, nn, arms, rngFrom(sd), opts) : [{ label: '', rows: allocationList(nn, arms, rngFrom(sd), opts) }];
    } catch (e) { err = e.message; }
  }
  const blocks = method === 'blocks';
  const save = () => {
    const head = [...(strata.length ? ['Stratum'] : []), 'Sequence', ...(blocks ? ['Block', 'Block size'] : []), 'Allocation', 'Note'];
    const rows = lists.flatMap((l) => l.rows.map((r) => [...(strata.length ? [l.label] : []), r.seq, ...(blocks ? [r.block, r.blockSize] : []), r.arm, r.spare ? 'spare' : '']));
    saveCsv('allocation-list.csv', [head, ...rows], setMsg);
  };
  const sizeText = sizes.length > 1 ? `randomly varied sizes of ${orList(sizes.map(String))}` : `size ${sizes[0]}`;
  return (
    <>
      <section class="panel stack" aria-labelledby="rd-h">
        <h2 id="rd-h">Randomisation list</h2>
        <div class="fields">
          <TextField label="Arms, separated by commas" value={armsText} onInput={setArms} />
          <TextField label="Allocation ratio" value={ratioText} onInput={setRatio} hint="Such as 1:1 or 2:1, in the order of the arms" />
        </div>
        <NumberField label={strata.length ? 'Participants in each stratum' : 'Participants'} value={n} onInput={setn} inputMode="numeric" />
        <Seg label="Method" value={method} onChange={setMethod} options={[{ value: 'blocks', label: 'Permuted blocks' }, { value: 'simple', label: 'Simple' }]} />
        {blocks ? <TextField label="Block sizes" value={sizesText} onInput={setSizes} hint={`Multiples of ${unit >= 2 ? unit : 'the sum of the ratios'}. Two or more sizes, chosen at random for each block, make the next allocation harder to guess.`} /> : null}
        <TextField label="Strata (optional), separated by commas" value={strataText} onInput={setStrata} placeholder="PHC Badgaon, PHC Kutra" hint="A separate list for each stratum, such as each site" />
        <SeedField seed={seed} setSeed={setSeed} />
      </section>
      {err ? <Callout kind="warn" mark="Check"><p>{err}</p></Callout> : (
        <section class="panel stack result-panel" aria-labelledby="rl-h" aria-live="polite">
          <div>
            <h2 id="rl-h" style="margin-bottom:6px">Allocation list for {count(nn * lists.length)} participants</h2>
            <p class="verdict-line mono">{lists.map((l) => { const c = armCounts(l.rows, arms); return `${l.label ? `${l.label}: ` : ''}${arms.map((a) => `${a.name} ${c[a.name]}`).join(', ')}`; }).join('; ')}</p>
          </div>
          {lists.map((l) => (
            <DataTable wrap caption={l.label ? `Stratum: ${l.label}` : 'Allocation list'} columns={['Sequence', ...(blocks ? ['Block (size)'] : []), 'Allocation']}
              rows={l.rows.slice(0, SHOW).map((r) => [String(r.seq), ...(blocks ? [`${r.block} (${r.blockSize})`] : []), { text: r.spare ? `${r.arm} (spare)` : r.arm, cls: 'wn' }])} note={shown(l.rows)} />
          ))}
          <div class="btn-row"><button type="button" class="btn ghost small" onClick={save}>Download as CSV</button></div>
          <Saved msg={msg} />
          <Checks items={[
            { text: 'Conceal each allocation until the participant is enrolled: central allocation by telephone or web, or sequentially numbered, opaque, sealed envelopes (SNOSE) opened in order (Doig and Simpson 2005).' },
            { text: 'The person who makes this list should not enrol participants or assess outcomes. Anyone with the seed can rebuild the list, so keep the seed with the list, away from the recruiting team.' },
            blocks ? { text: 'Do not tell recruiters the block sizes. Sizes that vary at random make the last allocations in a block harder to guess (Schulz and Grimes 2002).' } : { text: 'Simple randomisation can leave the arms unequal in a small trial. That is expected and does not bias the comparison (Schulz and Grimes 2002).' },
            lists.some((l) => l.rows.some((r) => r.spare)) ? { text: 'Rows marked spare complete the last block. Use them only if more participants are enrolled.' } : null,
          ]} />
          <Report label="For your methods section" text={`Participants were allocated in a ${ratios.join(':')} ratio to ${orList(names)} using a computer-generated ${blocks ? `sequence in permuted blocks of ${sizeText}` : 'simple randomisation sequence'}${strata.length ? `, stratified by [INSERT: stratification factor] (${strata.join(', ')})` : ''}, generated with ${app} by [INSERT: person not involved in recruitment or outcome assessment]. Allocation was concealed by [INSERT: method of concealment].`} />
          <h3>References</h3>
          <Refs ids={['altmanBland1999', 'schulzGeneration2002', 'schulzConcealment2002', 'doig2005']} refs={REFS} />
        </section>
      )}
    </>
  );
}

export default function SamplingTool({ preset, config, modules = [] }) {
  const [tab, setTab] = useState(() => pick(preset, 'sampling', 'tab', 'sample'));
  const app = config?.name || '#RESEARCH-APP';
  const ready = new Set(modules.filter((m) => m.status === 'ready').map((m) => m.id));
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }, { label: 'Design' }]} title="Sampling and Randomisation"
        lede="Draw a simple random, systematic, stratified or PPS cluster sample from your sampling frame, and make allocation lists for a trial. Each list comes from a seed that rebuilds it exactly." />
      <div class="stack">
        <Disclose title="Which method fits my study?">
          <ul>
            <li><strong>Simple random</strong>: a complete list of units is available and the population is not too spread out.</li>
            <li><strong>Systematic</strong>: a list in an order unrelated to the outcome, such as a register; easier in the field.</li>
            <li><strong>Stratified</strong>: subgroups (rural and urban, blocks) need their own estimates or fair representation.</li>
            <li><strong>Clusters with probability proportional to size</strong>: no list of individuals, only of villages or wards with their populations, as in coverage surveys.</li>
            <li><strong>Non-probability sampling</strong> (convenience, purposive, snowball, quota) gives no sampling error and does not support inference to a population. Use it for qualitative work or pilots, and say so in the methods.</li>
          </ul>
        </Disclose>
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'sample' ? <SamplePanel preset={preset} app={app} ready={ready} /> : <RandomisePanel app={app} />}
      </div>
    </div>
  );
}
