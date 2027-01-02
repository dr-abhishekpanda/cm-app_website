/* Tool: sources of health data in India. Which source has the figure for the area that is wanted, what to watch out for, how to cite it;
 * how many births, pregnancies and deaths to expect in a population, to hold the records against; and how complete a register is, from two lists. */
import { useState } from 'preact/hooks';
import { CHECKED, INDICATORS, KINDS, LEVELS, RATES, SOURCES, STATE_RATES, expectedNumbers, indicatorOf, ratesOf, sourcesFor, twoLists } from '../../engine/sources.js';
import { count, fixed, inner, parseNumber, sig } from '../../engine/format.js';
import { Callout, CopyButton, Field, NumberField, PageHead, Seg, SelectField, TextField, useId } from '../../ui/core.jsx';
import { CodeExport } from '../../ui/code.jsx';
import { DataTable, Disclose, Refs, Report, Stats } from '../../ui/results.jsx';
import { REFS } from '../refs.js';
import { pick } from '../presets.js';
import { Checks } from './epishared.jsx';

/** "National Family Health Survey (NFHS)"; a short name that is no abbreviation is left out. */
const named = (s) => (/^[A-Z][A-Z-]+$/.test(s.short) ? `${s.name} (${s.short})` : s.name);
const levelName = (id) => LEVELS.find((l) => l.id === id).label;
const REACH = { india: 'India', state: 'the State', district: 'the district', local: 'the block, the health centre or the village' };

/** One source: what it gives, its latest edition, what to watch out for, its address and its citation. */
function Source({ s, gives, level }) {
  return (
    <div class="srcard">
      {gives ? <p>{gives}</p> : null}
      <dl>
        <div><dt>What it holds</dt><dd>{s.gives}</dd></div>
        <div><dt>Latest</dt><dd>{s.latest}</dd></div>
        {s.size ? <div><dt>Size</dt><dd>{s.size}</dd></div> : null}
        <div><dt>Smallest area</dt><dd>{levelName(level || s.level)}</dd></div>
        <div><dt>Who runs it</dt><dd>{s.by}</dd></div>
      </dl>
      <h4>Watch Out For</h4>
      <ul>{s.watch.map((w) => <li>{w}</li>)}</ul>
      <h4>How to Cite It</h4>
      <p class="cite">{s.cite}</p>
      <div class="btn-row"><CopyButton text={s.cite} label="Copy the citation" /><a class="btn ghost small" href={s.url} target="_blank" rel="noopener">Open its website</a></div>
      {s.refs?.length ? <div class="prose"><Refs refs={REFS} ids={s.refs} /></div> : null}
    </div>
  );
}

/* --------------------------------------------------------------- find --- */

function FindPanel({ preset }) {
  const [need, setNeed] = useState(() => pick(preset, 'data-sources', 'need', 'vaccines')), [area, setArea] = useState(() => pick(preset, 'data-sources', 'area', 'district'));
  const id = useId('need'), i = indicatorOf(need), { fit, far } = sourcesFor(need, area), groups = [...new Set(INDICATORS.map((x) => x.group))], n = fit.length;
  return (
    <>
      <section class="panel stack" aria-labelledby="fp-h">
        <h2 id="fp-h">What Do You Need?</h2>
        <Field label="The figure" id={id}>
          <select id={id} value={need} onChange={(e) => setNeed(e.currentTarget.value)}>
            {groups.map((g) => <optgroup label={g}>{INDICATORS.filter((x) => x.group === g).map((x) => <option value={x.id}>{x.name}</option>)}</optgroup>)}
          </select>
        </Field>
        <Seg label="For which area?" value={area} onChange={setArea} options={LEVELS.map((l) => ({ value: l.id, label: l.id === 'local' ? 'Block or village' : l.label }))} />
      </section>
      <section class="panel stack result-panel" aria-labelledby="fr-h">
        <div><h2 id="fr-h" style="margin-bottom:6px">{i.name}</h2>
          <p class="verdict-line">{n === 0 ? `No source reaches ${REACH[area]}.` : `${n === 1 ? 'One source reaches' : `${['', '', 'Two', 'Three', 'Four'][n] || n} sources reach`} ${REACH[area]}.`}</p></div>
        <Callout mark="Keep in mind"><p>{i.watch}</p></Callout>
        {fit.map((u, k) => <div><h3 class="sub">{k === 0 && n > 1 ? 'Begin With: ' : ''}{named(u.source)}</h3><Source s={u.source} gives={u.gives} level={u.level} /></div>)}
        {far.length ? (
          <div class="stack" style="gap:10px">
            <h3 class="sub">{n ? 'These Stop Earlier' : 'The Nearest You Can Get'}</h3>
            {far.map((u) => <Disclose title={`${u.source.short}: down to ${REACH[u.level]}`}><Source s={u.source} gives={u.gives} level={u.level} /></Disclose>)}
          </div>
        ) : null}
        {!n ? <p class="small">A figure of the State is no figure of your district. Say where it comes from, or do a survey of your own.</p> : null}
        <p class="small">Editions looked up on {CHECKED}.</p>
      </section>
    </>
  );
}

/* ---------------------------------------------------------------- all --- */

const KIND_SAYS = {
  census: 'Everybody, seldom, and with few questions.', registration: 'Every event in principle, down to the village; in practice some are missing.', panel: 'Reliable rates every year for a State, and nothing below it.',
  survey: 'The truth about households, asked and measured by trained people, every few years.', reports: 'Every month and every centre; only those who came, as written down by busy staff.', surveillance: 'Fast, to act on. It finds changes better than it measures levels.',
  registry: 'Each patient once, with the outcome; only those who were found.', estimate: 'A figure for everything and everywhere, as good as the data and the assumptions behind it.',
};
function AllPanel() {
  return (
    <section class="panel stack" aria-labelledby="ap-h">
      <h2 id="ap-h">All {SOURCES.length} Sources</h2>
      <DataTable columns={['Source', 'Smallest area', 'Latest edition']} caption="Sources of health data in India" rows={SOURCES.map((s) => [s.short, levelName(s.level), { text: s.latest, cls: 'wrap' }])} note={`Editions looked up on ${CHECKED}.`} />
      {Object.entries(KINDS).map(([k, label]) => (
        <div class="stack" style="gap:10px;margin-top:12px">
          <div><h3 class="sub">{label}</h3><p class="small flush">{KIND_SAYS[k]}</p></div>
          {SOURCES.filter((s) => s.kind === k).map((s) => <Disclose title={named(s)}><Source s={s} /></Disclose>)}
        </div>
      ))}
      <div class="prose"><h3 class="sub">References</h3><Refs refs={REFS} ids={['dandona2016', 'raoGupta2020']} /></div>
    </section>
  );
}

/* ----------------------------------------------------- expected numbers --- */

const OWN = 'own', WHERE = [{ value: '0', label: 'All' }, { value: '1', label: 'Rural' }, { value: '2', label: 'Urban' }];
/** What the records may hold: [key, in the list, what is expected, a reason for too many, in a sentence for one and for several]. */
const RECORDS = [
  ['pregnancies', 'Pregnant women registered', 'pregnancies', 'women registered twice, or at their parents\' home as well as at their own', 'pregnant woman was registered', 'pregnant women were registered'],
  ['births', 'Live births', 'live births', 'women who came from elsewhere to give birth', 'live birth was recorded', 'live births were recorded'],
  ['infants', 'Children immunised before their first birthday', 'children who reach their first birthday', 'children from elsewhere, or a dose written down twice', 'child was recorded as immunised before the first birthday', 'children were recorded as immunised before their first birthday'],
  ['deaths', 'Deaths registered', 'deaths', 'patients from elsewhere who died in a hospital here', 'death was registered', 'deaths were registered'],
  ['infantDeaths', 'Deaths of infants registered', 'deaths of infants', 'patients from elsewhere who died in a hospital here', 'death of an infant was registered', 'deaths of infants were registered'],
];

function ExpectedPanel() {
  const first = ratesOf('India');
  const [v, setV] = useState({ state: 'India', where: '0', people: '5000', cbr: String(first.cbr), cdr: String(first.cdr), imr: String(first.imr), loss: '10', what: 'pregnancies', got: '', months: '12' });
  const set = (k) => (x) => setV({ ...v, [k]: x }), n = (k) => parseNumber(v[k]);
  const rates = (state, where) => { const r = ratesOf(state, Number(where)); return r ? { cbr: String(r.cbr), cdr: String(r.cdr), imr: String(r.imr) } : {}; };
  const own = v.state === OWN, given = own ? null : ratesOf(v.state, Number(v.where)), asGiven = given && ['cbr', 'cdr', 'imr'].every((k) => n(k) === given[k]);
  const err = !(n('people') >= 1 && n('people') <= 2e9) ? 'Enter the number of people: 1 or more.'
    : !(n('cbr') > 0 && n('cbr') <= 70) ? 'Enter the birth rate per 1,000 people: above 0, and 70 at most.'
      : !(n('cdr') > 0 && n('cdr') <= 70) ? 'Enter the death rate per 1,000 people: above 0, and 70 at most.'
        : !(n('imr') >= 0 && n('imr') < 500) ? 'Enter the infant mortality rate per 1,000 live births: from 0 to below 500.'
          : !(n('loss') >= 0 && n('loss') <= 50) ? 'Enter the share added for pregnancies that end early as a percentage from 0 to 50.' : null;
  const e = err ? null : expectedNumbers({ people: n('people'), cbr: n('cbr'), cdr: n('cdr'), imr: n('imr'), loss: n('loss') / 100 });
  const got = v.got.trim() ? n('got') : null, months = n('months'), badGot = got !== null && !(Number.isInteger(got) && got >= 0) ? 'A whole number, 0 or more.' : '', badMonths = !(Number.isInteger(months) && months >= 1 && months <= 12) ? 'A whole number from 1 to 12.' : '';
  return (
    <>
      <section class="panel stack" aria-labelledby="xp-h">
        <h2 id="xp-h">What to Expect in a Population</h2>
        <div class="fields">
          <SelectField label="Rates of" value={v.state} onChange={(s) => setV({ ...v, state: s, ...rates(s, v.where) })} options={[...STATE_RATES.map((s) => ({ value: s.name, label: s.name })), { value: OWN, label: 'My own rates' }]} />
          <NumberField label="People" value={v.people} onInput={set('people')} inputMode="numeric" />
          <NumberField label="Birth rate per 1,000" value={v.cbr} onInput={set('cbr')} />
          <NumberField label="Death rate per 1,000" value={v.cdr} onInput={set('cdr')} />
          <NumberField label="Infant mortality rate" value={v.imr} onInput={set('imr')} hint="Per 1,000 live births" />
          <NumberField label="Added for losses, %" value={v.loss} onInput={set('loss')} hint="Abortions and stillbirths" />
        </div>
        {own ? null : <Seg label="Which areas of it?" value={v.where} onChange={(w) => setV({ ...v, where: w, ...rates(v.state, w) })} options={WHERE} />}
        <p class="small">{own ? 'Name the source of your rates when you report the result.' : `Rates of the ${RATES.name}. The death rate is that of all areas.${given.imrAll && v.where !== '0' ? ' The report gives no infant mortality by residence here, so the rate is that of all areas too.' : ''} A tribal block or a slum can lie far from the average of its State: type a better rate if you have one.`}</p>
      </section>
      {err ? <Callout kind="warn" mark="Check"><p>{err}</p></Callout> : <ExpectedResult e={e} v={v} set={set} rate={{ cbr: n('cbr'), cdr: n('cdr'), imr: n('imr'), loss: n('loss') }} people={n('people')} asGiven={asGiven} got={badGot || badMonths ? null : got} badGot={badGot} badMonths={badMonths} months={months} />}
    </>
  );
}

const whole = (x) => (x < 10 ? fixed(x, 1) : count(Math.round(x)));
function ExpectedResult({ e, v, set, rate, people, asGiven, got, badGot, badMonths, months }) {
  const [, , noun, why, one, several] = RECORDS.find((r) => r[0] === v.what), due = (e[v.what] * months) / 12, share = got === null ? null : got / due, where = ['', ', rural', ', urban'][Number(v.where)];
  const from = asGiven ? `${v.state}${where} (${RATES.name})` : '[INSERT: source of the rates]';
  const verdict = share === null ? null : share > 1.05 ? { ok: false, text: `More than expected. Look for ${why}. Otherwise the population or the birth rate is set too low, and every other coverage worked out with it is too high.` }
    : share >= 0.9 ? { ok: true, text: 'About as many as expected. Individual people can still be missing while others are counted twice: compare names, and not only numbers.' }
      : { ok: false, text: `${whole(due - got)} ${noun} are not in the records. Either they did not reach you, or nobody wrote them down, or they went to a private provider. Ask in the villages with the largest gap.` };
  return (
    <section class="panel stack result-panel" aria-labelledby="xr-h">
      <div><h2 id="xr-h" style="margin-bottom:6px">About {whole(e.births)} births a year</h2>
        <p class="verdict-line">{whole(e.pregnancies)} pregnancies a year, and {whole(e.register)} women on the register at any time</p></div>
      <DataTable wrap caption={`Expected in ${count(people)} people`} columns={['What', 'In a year', 'In a month']} numeric={[1, 2]}
        rows={[['Live births', e.births], ['Pregnancies', e.pregnancies], ['Children who reach their first birthday', e.infants], ['Deaths of infants', e.infantDeaths], ['All deaths', e.deaths]].map(([a, x]) => [a, whole(x), whole(x / 12)])} />
      <Report label="For your report or plan" text={`At a birth rate of ${sig(rate.cbr, 3)} per 1,000 population, as in ${from}, a population of ${count(people)} can expect about ${whole(e.births)} live births and ${whole(e.pregnancies)} pregnancies a year${rate.loss > 0 ? ` (${sig(rate.loss, 3)}% added for abortions and stillbirths)` : ''}, or about ${whole(e.register)} pregnant women on the register at any time.`} />
      <h3 class="sub">Hold Your Records Against It</h3>
      <div class="fields lead">
        <SelectField label="What was recorded?" value={v.what} onChange={set('what')} options={RECORDS.map(([k, l]) => ({ value: k, label: l }))} />
        <NumberField label="How many?" value={v.got} onInput={set('got')} inputMode="numeric" error={badGot} />
        <NumberField label="In how many months?" value={v.months} onInput={set('months')} inputMode="numeric" error={badMonths} />
      </div>
      {share !== null ? <>
        <Stats items={[['Recorded', count(got)], ['Expected', whole(due)], ['Recorded of expected', `${fixed(100 * share, 1)}%`]]} />
        <Checks items={[verdict, { text: `If the birth rate here were a tenth lower or higher, ${whole(0.9 * due)} or ${whole(1.1 * due)} would be expected${/eaths/.test(v.what) ? ' (the same holds for the death rate)' : ''}. Do not read much into a few points.` }, got < 30 ? { text: `With ${count(got)} recorded, chance alone moves the number by about ${count(Math.round(2 * Math.sqrt(Math.max(got, 1))))} up or down.` } : null]} />
        <Report label="For your report or plan" text={`In ${months === 12 ? 'a year' : months === 1 ? 'one month' : `${months} months`}, ${count(got)} ${got === 1 ? one : several}, ${fixed(100 * share, 1)}% of the ${whole(due)} expected in a population of ${count(people)} at the rates of ${from}.`} />
      </> : null}
      <Disclose title="How this is worked out">
        <ul>
          <li>Live births = people × birth rate ÷ 1,000.</li>
          <li>Pregnancies = live births + {sig(rate.loss, 3)}%, since some end in an abortion or a stillbirth. The guideline of the Ministry of Health and Family Welfare for ANMs (2010) adds 10%.</li>
          <li>On the register at any time: half the pregnancies of a year, as in the same guideline.</li>
          <li>Children who reach their first birthday = live births × (1 − infant mortality rate ÷ 1,000). They are the denominator for the vaccines of the first year.</li>
        </ul>
      </Disclose>
      <div class="prose"><h3 class="sub">References</h3><Refs refs={REFS} ids={['mohfwAnc2010', ...(asGiven ? [RATES.ref] : []), 'sharma2016']} /></div>
    </section>
  );
}

/* ----------------------------------------------------------- two lists --- */

const LISTS = { what: 'fatal injuries', nameA: 'Police records', nameB: 'Hospital records', a: '9', b: '21', both: '6' };
function ListsPanel() {
  const [v, setV] = useState(LISTS);
  const set = (k) => (x) => setV({ ...v, [k]: x }), n = (k) => parseNumber(v[k]), example = Object.keys(LISTS).every((k) => v[k] === LISTS[k]), a = n('a'), b = n('b'), both = n('both');
  const err = ![a, b, both].every((x) => Number.isInteger(x) && x >= 0 && x <= 1e8) ? 'Enter whole numbers, 0 or more.' : both > Math.min(a, b) ? 'The number in both lists cannot be larger than the shorter list.'
    : both === 0 ? 'Without a single name in both lists the number cannot be estimated. Look for matches that were missed: the same person under another spelling, age or date.' : null;
  return (
    <>
      <section class="panel stack" aria-labelledby="tl-h">
        <h2 id="tl-h">How Complete Is a Register?</h2>
        <p class="small flush">Two lists of the same people or events, each with gaps. Match them one by one, and count.</p>
        <div class="fields">
          <TextField label="What was counted" value={v.what} onInput={set('what')} />
          <TextField label="First list" value={v.nameA} onInput={set('nameA')} />
          <TextField label="Second list" value={v.nameB} onInput={set('nameB')} />
        </div>
        <div class="fields">
          <NumberField label="In the first list" value={v.a} onInput={set('a')} inputMode="numeric" />
          <NumberField label="In the second list" value={v.b} onInput={set('b')} inputMode="numeric" />
          <NumberField label="In both" value={v.both} onInput={set('both')} inputMode="numeric" />
        </div>
        {example ? <p class="small">Example: fatal injuries in the factories of Dadra and Nagar Haveli in 2017 (Yadav, 2019).</p> : null}
      </section>
      {err ? <Callout kind="warn" mark="Check"><p>{err}</p></Callout> : <ListsResult a={a} b={b} both={both} what={v.what.trim() || 'people'} nameA={v.nameA.trim() || 'First list'} nameB={v.nameB.trim() || 'Second list'} example={example} />}
    </>
  );
}

function ListsResult({ a, b, both, what, nameA, nameB, example }) {
  const r = twoLists({ a, b, both }), N = count(Math.round(r.total)), ci = `${count(Math.round(r.ci[0]))} to ${count(Math.round(r.ci[1]))}`, share = (x) => `${fixed(100 * x, 0)}%`, missed = Math.round(r.missed);
  return (
    <section class="panel stack result-panel" aria-labelledby="lr-h">
      <div><h2 id="lr-h" style="margin-bottom:6px">About {N} altogether</h2>
        <p class="verdict-line">95% CI {ci}. {count(r.known)} are known, and {missed === 0 ? 'hardly any are' : missed === 1 ? 'about one is' : `about ${count(missed)} are`} in neither list.</p></div>
      <Stats items={[[nameA, share(r.foundA)], [nameB, share(r.foundB)], ['Both lists together', share(r.found)]]} />
      <p class="small flush">These shares say how complete each list is.</p>
      <Checks items={[
        both < 10 ? { ok: false, text: `Only ${count(both)} ${both === 1 ? 'name is' : 'names are'} in both lists, and the whole estimate rests on ${both === 1 ? 'it' : 'them'}.${r.total < 50 ? ' With so few people the interval is a little too narrow as well: among 30 it held the true number in 87% of simulations, and not in 95%.' : ''}` } : null,
        { text: 'Was each list made without the other? Where people in the one get into the other more easily, as when a hospital informs the police, the true number is higher than this. Where being in the one keeps them out of the other, it is lower.' },
        { text: 'Was every match found? One that was missed makes the estimate too high. Compare age, sex, village and date, and not only the name.' },
        { text: 'Do both lists speak of the same place, the same months and the same definition of a case?' },
      ]} />
      <Report label="For your report" text={`${nameA} held ${count(a)} ${what} and ${inner(nameB)} ${count(b)}; ${count(both)} were in both. By capture-recapture with Chapman's estimator there were about ${N} ${what} altogether (95% CI ${ci}). Completeness: ${inner(nameA)} ${share(r.foundA)}, ${inner(nameB)} ${share(r.foundB)}, the two together ${share(r.found)}.`} />
      <CodeExport spec={{ kind: 'lists', a, b, both }} />
      <Disclose title="How this is worked out">
        <ul>
          <li>Of the {count(b)} in the second list, {count(both)} are in the first as well: {share(both / b)}. If the first list holds that share of everybody, there are {count(a)} × {count(b)} ÷ {count(both)} = {fixed(r.simple, 1)}.</li>
          <li>Chapman's estimate, ({count(a)} + 1) × ({count(b)} + 1) ÷ ({count(both)} + 1) − 1 = {fixed(r.total, 1)}, does the same and is less biased when the lists are short.</li>
          <li>For the interval the number missed by both lists is taken as log-normal (Chao, 1987), so that it never falls below the {count(r.known)} who are known.</li>
          <li>With three lists or more, models can show whether the lists depend on each other (Chao and colleagues, 2001).</li>
        </ul>
      </Disclose>
      <div class="prose"><h3 class="sub">References</h3><Refs refs={REFS} ids={['hook1995', 'chao2001', 'chao1987', 'iwgCapture1995', ...(example ? ['injuriesDnh2019'] : [])]} /></div>
    </section>
  );
}

/* ---------------------------------------------------------------- page --- */

const TABS = [{ value: 'find', label: 'Find a source' }, { value: 'all', label: 'All sources' }, { value: 'expected', label: 'Expected numbers' }, { value: 'lists', label: 'Two lists' }];
export default function DataSourcesTool({ preset }) {
  const [tab, setTab] = useState(() => pick(preset, 'data-sources', 'tab', 'find'));
  return (
    <div>
      <PageHead tool title="Sources of Health Data in India"
        lede={`Which of ${SOURCES.length} sources has the figure you need for your area, in which edition, what to watch out for, and how to cite it. How many births and deaths to expect, and how complete a register is.`} />
      <div class="stack">
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'find' ? <FindPanel preset={preset} /> : tab === 'all' ? <AllPanel /> : tab === 'expected' ? <ExpectedPanel /> : <ListsPanel />}
      </div>
    </div>
  );
}
