/* Tool: transmission and control. How much immunity stops a disease, an epidemic with and without a measure, how fast cases grow,
 * attack rates among contacts, and the figures of common diseases with the source of each. */
import { useState } from 'preact/hooks';
import { bedsNeeded, chanceOfNone, contactRates, coverageNeeded, doublingTime, epidemic, finalSize, growthRate, herdThreshold, numberFromGrowth, shareImmune } from '../../engine/transmission.js';
import { DISEASES, diseaseOf, incubationWords, lastDay, numberStart, numberWords } from '../../engine/diseases.js';
import { andList, count, fixed, inner, parseNumber, ratio, sig } from '../../engine/format.js';
import { AtLevel, Callout, Field, NumberField, PageHead, Seg, SelectField, Tick, useId } from '../../ui/core.jsx';
import { DataTable, Disclose, Refs, Report, Stats } from '../../ui/results.jsx';
import { CountsPlot, LinePlot, PercentBars, axisTop } from '../../ui/plot.jsx';
import { CodeExport } from '../../ui/code.jsx';
import { REFS } from '../refs.js';
import { pick, toolHref } from '../presets.js';
import { Checks, RowsTable, mkRows, pc, pcCI, rCI, readRows } from './epishared.jsx';

const r0 = (x) => count(Math.round(x));
const days = (x, d = 1) => { const t = fixed(x, d); return `${t} ${Number(t) === 1 ? 'day' : 'days'}`; };
const given = (p) => `${sig(100 * p, 4)}%`; // a percentage as it was typed
const long = (x) => `${sig(x, 3)} ${x === 1 ? 'day' : 'days'}`;
const share = (v, most = 100) => { const x = String(v).trim() ? parseNumber(v) : 0; return x >= 0 && x <= most ? x / 100 : NaN; };

/* ------------------------------------------------------ herd immunity --- */

const OWN = 'own', VACCINE = DISEASES.filter((d) => d.vaccine);
function HerdPanel({ preset }) {
  const [v, setV] = useState(() => { const d = VACCINE.find((x) => x.id === pick(preset, 'transmission', 'disease', 'measles')) || diseaseOf('measles'); return { id: d.id, r0: String(numberStart(d.r)), prior: '0', ve: '95', cov: '85', seeds: '1', k: '' }; });
  const set = (k) => (x) => setV({ ...v, [k]: x });
  const d = v.id === OWN ? null : diseaseOf(v.id), R0 = parseNumber(v.r0), prior = share(v.prior), ve = share(v.ve), cov = share(v.cov), seeds = parseNumber(v.seeds), k = v.k.trim() ? parseNumber(v.k) : 1;
  const err = !(R0 > 0 && R0 <= 300) ? 'Enter the number of people infected by one case: above 0, and 300 at most.'
    : !(prior >= 0 && prior < 1) ? 'Enter the share already immune as a percentage from 0 to below 100.'
      : !(ve > 0) ? 'Enter the protection by the vaccine as a percentage above 0, up to 100.'
        : !(cov >= 0) ? 'Enter the coverage as a percentage from 0 to 100.'
          : !(Number.isInteger(seeds) && seeds >= 1 && seeds <= 1000) ? 'Enter the cases brought in as a whole number from 1 to 1,000.'
            : !(k > 0) ? 'The dispersion k must be above 0, or left blank.' : null;
  const choose = (id) => setV({ ...v, id, ...(id === OWN ? {} : { r0: String(numberStart(diseaseOf(id).r)) }) });
  return (
    <>
      <section class="panel stack" aria-labelledby="hp-h">
        <h2 id="hp-h">How Much Immunity Is Enough?</h2>
        <div class="fields">
          <SelectField label="Disease" value={v.id} onChange={choose} options={[...VACCINE.map((x) => ({ value: x.id, label: `${x.name} (${numberWords(x.r)})` })), { value: OWN, label: 'Another one' }]} />
          <NumberField label="R₀" value={v.r0} onInput={set('r0')} hint="People infected by one case when nobody is immune" />
          <NumberField label="Immune already, %" value={v.prior} onInput={set('prior')} hint="From the disease itself or earlier vaccination" />
          <NumberField label="Vaccine protects, %" value={v.ve} onInput={set('ve')} hint="Of those who get it, the share who neither catch the infection nor pass it on" />
          <NumberField label="Coverage, %" value={v.cov} onInput={set('cov')} hint="Of everybody, adults included" />
          <NumberField label="Cases brought in" value={v.seeds} onInput={set('seeds')} inputMode="numeric" hint="By travellers, for the chance of an outbreak" />
        </div>
        <AtLevel min="advanced"><div class="fields"><NumberField label="Dispersion k (optional)" value={v.k} onInput={set('k')} placeholder="1" hint="Below 1 most cases infect nobody and a few infect many; it changes only the chance of an outbreak" /></div></AtLevel>
        <p class="small">{d ? <>R₀ of {inner(d.name)}: {numberWords(d.r)}{d.r.say ? `, ${d.r.say}` : ''}.{d.r.mid !== undefined ? '' : d.r.lo !== undefined ? ' The field starts in the middle of this range.' : ' The field starts at this upper end.'} </> : null}The other values are illustrative: replace them with yours.</p>
      </section>
      {err ? <Callout kind="warn" mark="Check"><p>{err}</p></Callout> : <HerdResult d={d} R0={R0} prior={prior} ve={ve} cov={cov} seeds={seeds} k={k} />}
    </>
  );
}

function HerdResult({ d, R0, prior, ve, cov, seeds, k }) {
  const immune = shareImmune({ prior, coverage: cov, ve }), R = R0 * (1 - immune), limit = herdThreshold(R0), need = coverageNeeded({ r0: R0, prior, ve }), grows = R > 1;
  const needed = (x) => (x > 1 ? 'above 100%' : pc(x)), off = 1 - chanceOfNone(R, seeds, k), all = grows ? finalSize(R) : 0;
  const ends = d && d.r.lo !== undefined && d.r.lo > 1 ? [d.r.lo, d.r.hi] : [], xs = Array.from({ length: 101 }, (_, i) => i), at = (r) => xs.map((c) => r * (1 - shareImmune({ prior, coverage: c / 100, ve })));
  const rows = [...new Set([...ends, R0])].sort((a, b) => a - b).map((r) => { const on = r === R0, n = coverageNeeded({ r0: r, prior, ve }); return [{ text: sig(r, 3), cls: on ? 'hl' : '' }, { text: pc(herdThreshold(r)), cls: on ? 'hl' : '' }, { text: needed(n), cls: on ? 'hl' : '' }]; });
  const name = d ? inner(d.name) : '[INSERT: disease]', who = d ? '' : ' [INSERT: source]';
  return (
    <section class="panel stack result-panel" aria-labelledby="hr-h">
      <div><h2 id="hr-h" style="margin-bottom:6px">{grows ? `Each case infects ${sig(R, 2)} others` : `Each case infects fewer than one other (${sig(R, 2)})`}</h2>
        <p class="verdict-line">{grows ? 'An outbreak can grow.' : 'Outbreaks die out by themselves, after some cases.'}</p></div>
      <Stats items={[['Herd immunity threshold', pc(limit)], ['Immune at this coverage', pc(immune)], ['Coverage needed', needed(need)],
        [`Chance that ${seeds === 1 ? 'the case brought in starts' : `the ${count(seeds)} cases brought in start`} a large outbreak`, pc(off)], grows ? ['Infected if it runs its course', `${pc(all)} of those not immune`] : null]} />
      <h3 class="sub">People Infected by One Case, by Coverage</h3>
      <LinePlot xs={xs} ys={at(R0)} name={`R₀ of ${sig(R0, 3)}`} others={ends.filter((r) => r !== R0).map((r) => ({ ys: at(r), label: `R₀ of ${sig(r, 3)}` }))} yMax={axisTop(Math.max(2, R0 * (1 - prior), ...ends.map((r) => r * (1 - prior))))} yFmt={(y) => sig(y, 3)} target={1}
        xLabel="Coverage, %" mark={{ x: 100 * cov, y: R, label: sig(R, 2) }} label={`People infected by one case by coverage; at ${given(cov)} it is ${sig(R, 2)}, and below the line at 1 the disease declines`} />
      {ends.length ? <DataTable wrap caption={`The range of R₀ for ${name}`} columns={['R₀', 'Threshold', 'Coverage needed']} numeric={[1, 2]} rows={rows} note="Highlighted: the value entered above." /> : null}
      <Checks items={[
        { ok: !grows, text: grows ? `${pc(immune)} are immune and ${pc(limit)} are needed.${need > 1 ? ' Even if everybody got this vaccine once, it would not be enough: a further dose, a better vaccine or other measures have to close the gap.' : ''}` : `${pc(immune)} are immune, which is above the threshold of ${pc(limit)}.` },
        { text: 'The formula lets everybody meet everybody. In real places the unvaccinated live together, so a district above the threshold can still have an outbreak in one hamlet or one school (Fine and colleagues 2011). Look at the coverage of each village, and do not rest on the average.' },
        d && d.id === 'diphtheria' ? { text: 'Three doses of diphtheria toxoid protect 87% against the disease but lower transmission by only 60% (Truelove and colleagues 2020). For the threshold enter the second figure.' } : { text: 'Protection against illness can be higher than protection against passing the infection on. The threshold needs the second.' },
        d && d.r.lo !== undefined ? { text: `R₀ is no constant of nature: it changes with crowding, age and season. See what the ends of the range do to the coverage.` } : null,
      ]} />
      <Report label="For your report or protocol" text={`With a basic reproduction number of ${sig(R0, 3)} for ${name}${who}, ${pc(limit)} of the population must be immune to stop sustained transmission. At a coverage of ${given(cov)} with a vaccine that protects ${given(ve)} of recipients${prior > 0 ? `, and ${given(prior)} immune beforehand` : ''}, ${pc(immune)} would be immune and each case would infect ${sig(R, 2)} others on average; ${need > 1 ? 'no coverage with one round of this vaccine would reach the threshold' : need === 0 ? 'the immunity present is enough without further vaccination' : `a coverage of ${pc(need)} would be needed`}. Homogeneous mixing is assumed.`} />
      <CodeExport spec={{ kind: 'herd', r0: R0, prior, ve, coverage: cov }} />
      <AtLevel min="advanced"><p class="small">Threshold 1 − 1/R₀. Immune share p + (1 − p)·c·e, with p immune before, coverage c and protection e (all or nothing); R = R₀(1 − immune). The share infected solves z = 1 − exp(−R z) (Kermack and McKendrick 1927). The chance of a large outbreak from s cases is 1 − q<sup>s</sup>, where q solves q = (1 + R(1 − q)/k)<sup>−k</sup>; with k = 1, q = 1/R (Lloyd-Smith and colleagues 2005).</p></AtLevel>
      <div class="prose"><h3 class="sub">References</h3><Refs refs={REFS} ids={[...new Set(['fine1993', 'fine2011', ...(d ? [d.r.ref] : ['delamater2019']), ...(d?.id === 'measles' ? ['delamater2019'] : []), 'kermack1927', 'lloydSmith2005'])]} /></div>
    </section>
  );
}

/* ----------------------------------------------------------- epidemic --- */

/** Whole numbers for the axis of a large epidemic: 12,500 is "12.5k". */
const short = (v) => (v >= 10000 ? `${sig(v / 1000, 3)}k` : v >= 10 || v === 0 ? count(Math.round(v)) : sig(v, 2));

function EpidemicPanel() {
  const [v, setV] = useState({ n: '50000', r0: '2.5', latent: '3', infectious: '5', immune: '0', seeds: '5', from: '30', to: '', cut: '30', severe: '', stay: '', delay: '', have: '' });
  const [on, setOn] = useState(true);
  const set = (k) => (x) => setV({ ...v, [k]: x }), n = (k) => parseNumber(v[k]), blank = (k) => !v[k].trim();
  const whole = (k, lo, hi) => Number.isInteger(n(k)) && n(k) >= lo && n(k) <= hi, immune = share(v.immune), cut = share(v.cut), severe = share(v.severe);
  const beds = !blank('severe') || !blank('stay');
  const err = !whole('n', 10, 2e9) ? 'Enter the population as a whole number, 10 or more.'
    : !(n('r0') > 0 && n('r0') <= 50) ? 'Enter R₀ as a number above 0, and 50 at most.'
      : !(n('latent') >= 0 && n('latent') <= 365) ? 'Enter the latent period in days: 0 or more, and 365 at most.'
        : !(n('infectious') >= 0.25 && n('infectious') <= 365) ? 'Enter the infectious period in days, from 0.25 to 365.'
          : !(immune >= 0 && immune < 1) ? 'Enter the share immune at the start as a percentage from 0 to below 100.'
            : !(whole('seeds', 1, 1e9) && n('seeds') < n('n') * (1 - immune)) ? 'Enter the infectious people on day 0 as a whole number, fewer than those not immune.'
              : on && !whole('from', 0, 1095) ? 'Enter the day on which the measure begins, from 0 to 1,095.'
                : on && !blank('to') && !(whole('to', 1, 1095) && n('to') > n('from')) ? 'The measure must end after the day on which it begins. Leave the end blank for a measure that is kept.'
                  : on && !(cut > 0 && cut <= 1) ? 'Enter by how much the measure lowers contacts, as a percentage above 0, up to 100.'
                    : beds && !(severe > 0 && whole('stay', 1, 180) && (blank('delay') || whole('delay', 0, 180)) && (blank('have') || whole('have', 0, 1e8))) ? 'For the beds enter the share admitted (above 0%), the days of stay (1 to 180) and, if you like, the days until admission and the beds you have, as whole numbers.' : null;
  let res = null;
  if (!err) {
    const base = { n: n('n'), r0: n('r0'), latent: n('latent'), infectious: n('infectious'), immune, seeds: n('seeds') }, measure = on ? { from: n('from'), ...(blank('to') ? {} : { to: n('to') }), cut } : null;
    res = { base, measure, free: epidemic(base), held: measure ? epidemic({ ...base, measure }) : null, beds: beds ? { severe, stay: n('stay'), delay: blank('delay') ? 0 : n('delay') } : null, have: blank('have') ? null : n('have') };
  }
  return (
    <>
      <section class="panel stack" aria-labelledby="ep-h">
        <h2 id="ep-h">An Epidemic With and Without a Measure</h2>
        <div class="fields">
          <NumberField label="Population" value={v.n} onInput={set('n')} inputMode="numeric" />
          <NumberField label="R₀" value={v.r0} onInput={set('r0')} hint="People infected by one case when nobody is immune" />
          <NumberField label="Latent period, days" value={v.latent} onInput={set('latent')} hint="Mean time from infection until the person infects others; 0 for none" />
          <NumberField label="Infectious period, days" value={v.infectious} onInput={set('infectious')} hint="Mean time in which the person infects others" />
          <NumberField label="Immune at the start, %" value={v.immune} onInput={set('immune')} />
          <NumberField label="Infectious on day 0" value={v.seeds} onInput={set('seeds')} inputMode="numeric" />
        </div>
        <Tick label="Compare with a measure that lowers contacts" checked={on} onChange={setOn} />
        {on ? (
          <div class="fields">
            <NumberField label="Begins on day" value={v.from} onInput={set('from')} inputMode="numeric" />
            <NumberField label="Ends on day" value={v.to} onInput={set('to')} inputMode="numeric" hint="Blank: it is kept" />
            <NumberField label="Lowers contacts by, %" value={v.cut} onInput={set('cut')} hint="Isolation, masks, closed schools, fewer gatherings" />
          </div>
        ) : null}
        <Disclose title="Hospital beds">
          <div class="fields">
            <NumberField label="Admitted, % of the infected" value={v.severe} onInput={set('severe')} />
            <NumberField label="Days of stay" value={v.stay} onInput={set('stay')} inputMode="numeric" />
            <NumberField label="Days from infection to admission" value={v.delay} onInput={set('delay')} inputMode="numeric" placeholder="0" />
            <NumberField label="Beds you have (optional)" value={v.have} onInput={set('have')} inputMode="numeric" />
          </div>
        </Disclose>
        <p class="small">Illustrative values, for no disease in particular: replace them with yours.</p>
      </section>
      {err ? <Callout kind="warn" mark="Check"><p>{err}</p></Callout> : <EpidemicResult {...res} />}
    </>
  );
}

function EpidemicResult({ base, measure, free, held, beds, have }) {
  const two = !!held, runs = two ? [free, held] : [free], none = free.infected < 1.5 * base.seeds && base.r0 * (1 - base.immune) <= 1;
  const need = beds ? runs.map((r) => bedsNeeded(r.cases, beds)) : null;
  // The plot ends when all curves are back near the ground.
  const top = Math.max(...runs.map((r) => r.peak.n)), last = Math.min(Math.max(...runs.map((r) => r.days)), 10 + Math.max(...runs.map((r) => r.cases.reduce((d, c, i) => (c > 0.01 * top ? i : d), 0))));
  const xs = Array.from({ length: last }, (_, i) => i + 1), ys = (r) => xs.map((d) => r.cases[d] ?? 0);
  const on = (p) => `${r0(p.n)} on day\u00a0${count(p.day)}`, row = (name, f) => [name, ...runs.map(f)], over = (b) => b.beds.filter((x) => x > have).length;
  const backTo = measure?.to !== undefined && held.days > measure.to ? base.r0 * ((held.susceptible - held.total[measure.to]) / base.n) : null;
  return (
    <section class="panel stack result-panel" aria-labelledby="er-h">
      <div><h2 id="er-h" style="margin-bottom:6px">{none ? 'No Epidemic' : two ? `${pc(free.share, 0)} infected, or ${pc(held.share, 0)} with the measure` : `${pc(free.share, 0)} infected`}</h2>
        <p class="verdict-line">{none ? `Each case infects ${sig(base.r0 * (1 - base.immune), 2)} others, so the cases brought in start no large outbreak.` : `Of the ${count(Math.round(free.susceptible))} people not immune at the start. The peak ${two ? `comes on day ${count(free.peak.day)}, with the measure on day ${count(held.peak.day)}` : `comes on day ${count(free.peak.day)}`}.`}</p></div>
      <h3 class="sub">New Infections Each Day</h3>
      <LinePlot xs={xs} ys={ys(free)} name="No measure" others={two ? [{ ys: ys(held), label: `Measure ${measure.to !== undefined ? `from day ${measure.from} to ${measure.to}` : `from day ${measure.from}`}` }] : []} yMax={axisTop(top)} yFmt={short} xLabel="Day"
        label={`New infections each day: a peak of ${on(free.peak)}${two ? `, and of ${on(held.peak)} with the measure` : ''}`} />
      <DataTable wrap="all" caption="The epidemic in numbers" columns={two ? ['What', 'Without', 'With the measure'] : ['What', 'Result']} numeric={two ? [1, 2] : [1]}
        rows={[row('Infected', (r) => `${r0(r.infected)} (${pc(r.share)})`), row('Most new infections in a day', (r) => on(r.peak)), row('Most infectious at once', (r) => on(r.peakIll)),
          ...(need ? [['Most beds in use', ...need.map((b) => on(b.peak))]] : []), ...(need && have !== null ? [[`Days with more than ${count(have)} beds needed`, ...need.map((b) => count(over(b)))]] : []),
          row('Last day with a case', (r) => (r.over ? count(r.days) : `after ${count(r.days)}`))]} />
      <Checks items={[
        two && backTo !== null ? { ok: backTo <= 1, text: backTo > 1 ? `When the measure ends on day ${count(measure.to)}, each case would infect ${sig(backTo, 2)} others again: too few people are immune, and the epidemic goes on.` : `When the measure ends on day ${count(measure.to)}, so many are immune that each case infects ${sig(backTo, 2)} others: it does not come back.` } : null,
        two && !none ? { text: `The measure prevents ${r0(free.infected - held.infected)} infections and lowers the peak by ${pc(1 - held.peak.n / free.peak.n, 0)}. An early measure buys time for beds, staff and a vaccine even where the total hardly changes.` } : null,
        { text: 'A model shows what follows from its assumptions, and is no forecast. Here everybody meets everybody alike, nobody becomes more careful as cases mount, and the periods vary from person to person around their mean. Try the ends of the range for each value.' },
        need ? { text: 'The beds assume the same share admitted throughout, whatever the age of the infected.' } : null,
      ]} />
      <Report label="For your report or protocol" text={`A deterministic ${base.latent > 0 ? 'SEIR' : 'SIR'} model of ${count(base.n)} people (R₀ ${sig(base.r0, 3)}, ${base.latent > 0 ? `mean latent period ${long(base.latent)}, ` : ''}mean infectious period ${long(base.infectious)}${base.immune > 0 ? `, ${given(base.immune)} immune at the start` : ', nobody immune at the start'}) gave ${r0(free.infected)} infections (${pc(free.share)} of those susceptible) with a peak of ${r0(free.peak.n)} a day on day ${count(free.peak.day)}${two ? `. A measure lowering contacts by ${given(measure.cut)} from day ${count(measure.from)}${measure.to !== undefined ? ` to day ${count(measure.to)}` : ''} reduced this to ${r0(held.infected)} infections (${pc(held.share)}) and a peak of ${r0(held.peak.n)} on day ${count(held.peak.day)}` : ''}. Homogeneous mixing was assumed.`} />
      <CodeExport spec={{ kind: 'seir', ...base, measure: measure ? { ...measure } : null, days: (held || free).days }} title={two ? 'R and Python code for the epidemic with the measure' : undefined} />
      <AtLevel min="advanced"><p class="small">SEIR model: dS/dt = −βSI/N, dE/dt = βSI/N − E/L, dI/dt = E/L − I/D, with β = R₀/D, latent period L and infectious period D (both exponential); without a latent period it is the SIR model. Fourth-order Runge-Kutta; the run ends when less than half a person is infected, or after 1,095 days. The measure multiplies β by 1 − the share entered.</p></AtLevel>
      <div class="prose"><h3 class="sub">References</h3><Refs refs={REFS} ids={['kermack1927', 'fine1993']} /></div>
    </section>
  );
}

/* ------------------------------------------------------------- growth --- */

function GrowthPanel() {
  const [v, setV] = useState({ counts: '2, 5, 3, 8, 7, 14, 12, 25, 24, 41', step: '1', latent: '2', infectious: '3' });
  const set = (k) => (x) => setV({ ...v, [k]: x }), id = useId('g');
  const parts = v.counts.split(/[^\d.]+/).filter(Boolean), counts = parts.map(Number), step = Number(v.step), latent = parseNumber(v.latent), infectious = parseNumber(v.infectious), unit = step === 7 ? 'week' : 'day';
  const bad = !counts.every((c) => Number.isInteger(c)) ? 'Counts must be whole numbers, with a comma, a space or a new line between them (1200, not 1,200).' : counts.length < 3 ? `Enter at least three counts, one for each ${unit}, the oldest first. Write 0 for a ${unit} without a case.` : counts.length > 200 ? 'Enter 200 counts at most.' : counts.filter((c) => c > 0).length < 2 ? 'At least two of the counts must be above 0.' : '';
  const err = bad || (!(latent >= 0 && latent <= 365 && infectious > 0 && infectious <= 365) ? 'Enter the latent period (0 or more) and the infectious period (above 0) in days.' : '');
  const g = err ? null : growthRate(counts, { step });
  return (
    <>
      <section class="panel stack" aria-labelledby="gp-h">
        <h2 id="gp-h">How Fast Are the Cases Growing?</h2>
        <Field label={`New cases on each ${unit}, the oldest first`} id={id} long error={bad} hint="From the epidemic curve: the rising part, or the falling part, and not both"><textarea id={id} class="paste" rows={3} value={v.counts} onInput={(e) => set('counts')(e.currentTarget.value)} spellcheck={false} aria-invalid={bad ? 'true' : 'false'} /></Field>
        <div class="fields">
          <SelectField label="Each count is for" value={v.step} onChange={set('step')} options={[{ value: '1', label: 'One day' }, { value: '7', label: 'One week' }]} />
          <NumberField label="Latent period, days" value={v.latent} onInput={set('latent')} hint="Mean time from infection until the person infects others" />
          <NumberField label="Infectious period, days" value={v.infectious} onInput={set('infectious')} hint="Mean time in which the person infects others" />
        </div>
        <p class="small">Illustrative counts: replace them with yours. The two periods are needed only for the number infected by one case.</p>
      </section>
      {err && !bad ? <Callout kind="warn" mark="Check"><p>{err}</p></Callout> : null}
      {!err && !g ? <Callout kind="warn" mark="Check"><p>These counts give no growth rate.</p></Callout> : null}
      {g ? <GrowthResult g={g} counts={counts} step={step} unit={unit} latent={latent} infectious={infectious} /> : null}
    </>
  );
}

function GrowthResult({ g, counts, step, unit, latent, infectious }) {
  const up = g.ci[0] > 0, down = g.ci[1] < 0, clear = up || down, T = Math.abs(doublingTime(g.r)), ends = g.ci.map((x) => Math.abs(doublingTime(x))).sort((a, b) => a - b);
  const [R, lo, hi] = [g.r, ...g.ci].map((x) => numberFromGrowth(x, latent, infectious)), okR = [R, lo, hi].every(Number.isFinite), pace = (x) => `${fixed(100 * (Math.exp(x) - 1), 1)}%`;
  const word = up ? 'double' : 'halve';
  return (
    <section class="panel stack result-panel" aria-labelledby="gr-h">
      <div><h2 id="gr-h" style="margin-bottom:6px">{clear ? `Cases ${word} every ${days(T)}` : 'No clear growth or decline'}</h2>
        <p class="verdict-line mono">{clear ? `95% CI ${fixed(ends[0], 1)} to ${days(ends[1])}` : `Growth ${pace(g.r)} a day (95% CI ${pace(g.ci[0])} to ${pace(g.ci[1])})`}</p></div>
      <Stats items={[['Change a day', `${pace(g.r)} (${pace(g.ci[0])} to ${pace(g.ci[1])})`], ['Infected by one case (R)', okR ? `${fixed(R, 2)} (${fixed(lo, 2)} to ${fixed(hi, 2)})` : Number.isFinite(R) ? fixed(R, 2) : '—']]} />
      <CountsPlot counts={counts} fitted={g.fitted} step={step} xLabel={`Day, from the first ${unit}`} yLabel="New cases" label={`New cases each ${unit} with the fitted curve, which ${clear ? `${word}s every ${days(T)}` : 'shows no clear growth or decline'}`} />
      <Checks items={[
        { text: `Steady growth lasts only while nearly everybody can still be infected. Use the part of the curve that rises or falls evenly; the line should pass through the bars.` },
        { text: `Are all cases of the last ${unit}s in? Reports that come late make the end of a curve look like a decline. Leave out the last ${unit}s until they are complete.` },
        g.phi > 2 ? { ok: false, text: `The counts scatter ${fixed(g.phi, 1)} times as much as chance alone would explain. The interval is widened for it; look for days without reports or for a second source.` } : null,
        okR ? { text: `R rests on the two periods entered: with ${long(latent)} and ${long(infectious)} this growth gives ${fixed(R, 2)}; with periods twice as long it would give ${fixed(numberFromGrowth(g.r, 2 * latent, 2 * infectious), 2)}.` } : { text: 'The decline is faster than these periods allow for a disease passed from person to person. Check the periods, or whether the cases came from one common source.' },
        { text: 'If more people are tested, cases grow without more infections. Watch the share of tests that are positive as well.' },
      ]} />
      <Report text={clear ? `New cases ${up ? 'grew' : 'fell'} by ${fixed(Math.abs(100 * (Math.exp(g.r) - 1)), 1)}% a day, with a ${up ? 'doubling' : 'halving'} time of ${days(T)} (95% CI ${fixed(ends[0], 1)} to ${fixed(ends[1], 1)}; ${g.phi > 1 ? 'quasi-Poisson' : 'Poisson'} regression on ${counts.length} ${unit}s)${okR ? `. With a mean latent period of ${long(latent)} and a mean infectious period of ${long(infectious)} [INSERT: source], this corresponds to a reproduction number of ${fixed(R, 2)} (${fixed(lo, 2)} to ${fixed(hi, 2)})` : ''}.` : `New cases showed no clear growth or decline over ${counts.length} ${unit}s (change ${pace(g.r)} a day, 95% CI ${pace(g.ci[0])} to ${pace(g.ci[1])}).`} />
      <CodeExport spec={{ kind: 'growth', counts, step, latent, infectious }} />
      <AtLevel min="advanced"><p class="small">Poisson regression of the counts on time, log μ = a + rt; when φ (Pearson χ²/df; here {fixed(g.phi, 2)}) is above 1 the standard error is multiplied by √φ, with t on n − 2 degrees of freedom. Doubling time ln 2/r. R = (1 + rL)(1 + rD) for a latent period L and an infectious period D, both exponential (Wallinga and Lipsitch 2007).</p></AtLevel>
      <div class="prose"><h3 class="sub">References</h3><Refs refs={REFS} ids={['wallinga2007', 'fine2003']} /></div>
    </section>
  );
}

/* ----------------------------------------------------------- contacts --- */

const PUBLISHED = [['Other contacts', 18, 1996], ['Other close family', 7, 547], ['Spouses', 8, 56]];
function ContactsPanel() {
  const [rows, setRows] = useState(() => mkRows(PUBLISHED));
  const read = readRows(rows, { integer: [0, 1], positive: [1] });
  const groups = read.rows ? read.rows.map((r) => ({ name: r.label, cases: r.x[0], contacts: r.x[1] })) : [], more = groups.find((g) => g.cases > g.contacts), twin = groups.find((g, i) => groups.findIndex((x) => x.name === g.name) < i);
  const err = read.error?.replace('population and person-time', 'the contacts') || (!groups.length ? 'Enter at least one group with its new cases and its contacts.' : more ? `${more.name}: there cannot be more new cases than contacts.` : twin ? `Two groups are called ${twin.name}. Give each a name of its own.` : null);
  return (
    <>
      <section class="panel stack" aria-labelledby="cp-h">
        <h2 id="cp-h">How Often Do Contacts Fall Ill?</h2>
        <p class="small flush">New cases among the contacts, and all contacts who could have been infected. The first cases belong in neither column. Put the group with which the others are compared on top.</p>
        <RowsTable cols={['New cases', 'Contacts']} rows={rows} setRows={setRows} what="group" numeric="numeric" />
        <p class="small">Published example: Nipah virus in Bangladesh, 2001 to 2014 (Nikolay and colleagues 2019). Replace it with yours.</p>
      </section>
      {err ? <Callout kind="warn" mark="Check"><p>{err}</p></Callout> : <ContactsResult groups={groups} example={JSON.stringify(groups) === JSON.stringify(PUBLISHED.map(([name, cases, contacts]) => ({ name, cases, contacts })))} />}
    </>
  );
}

function ContactsResult({ groups, example }) {
  const res = contactRates(groups), one = res.length === 1, cases = groups.reduce((s, g) => s + g.cases, 0), contacts = groups.reduce((s, g) => s + g.contacts, 0), most = res.reduce((a, b) => (b.rate > a.rate ? b : a));
  const [all] = contactRates([{ name: 'All', cases, contacts }]), top = Math.max(...res.map((g) => 100 * g.ci[1])), max = [5, 10, 20, 40, 60, 100].find((x) => top <= x) || 100;
  const say = (g) => `${pc(g.rate)} (${count(g.cases)} of ${count(g.contacts)}; 95% CI ${pcCI(g.ci)})`;
  return (
    <section class="panel stack result-panel" aria-labelledby="cr-h">
      <div><h2 id="cr-h" style="margin-bottom:6px">{one ? `Secondary attack rate ${pc(res[0].rate)}` : cases ? `Highest among ${inner(most.name)}: ${pc(most.rate)}` : 'No contact fell ill'}</h2>
        <p class="verdict-line mono">All contacts: {pc(all.rate)} ({count(cases)} of {count(contacts)}), 95% CI {pcCI(all.ci)}</p></div>
      <PercentBars max={max} items={res.map((g) => ({ label: g.name, pct: 100 * g.rate, ci: [100 * g.ci[0], Math.min(max, 100 * g.ci[1])] }))} label={`Secondary attack rates: ${res.map((g) => `${g.name} ${pc(g.rate)}`).join(', ')}`} />
      <DataTable wrap="all" caption="Secondary attack rate by group" columns={one ? ['Group', 'Attack rate (95% CI)'] : ['Group', 'Attack rate (95% CI)', 'Risk ratio (95% CI)']} numeric={one ? [1] : [1, 2]}
        rows={res.map((g, i) => [g.name, `${count(g.cases)}/${count(g.contacts)}: ${pc(g.rate)} (${pcCI(g.ci)})`, ...(one ? [] : [!i ? '1 (reference)' : g.ratio ? `${ratio(g.ratio.est)} (${rCI(g.ratio.ci)})` : '—'])])} />
      <Checks items={[
        { text: 'Count only contacts who could have been infected: people known to be immune, from the disease or a vaccine, make the rate look small.' },
        { text: 'A contact who falls ill sooner than the shortest incubation period after the first case was infected by somebody else, or together with that case. He or she is no secondary case.' },
        { text: 'Follow contacts to the end of the longest incubation period (Diseases tab) before the rate is final.' },
        one ? null : { text: 'The groups differ in more than one way: spouses are of another age than children, and spend longer with the patient. The ratios are crude.' },
        res.some((g) => g.ratio && g.ratio.auto !== 'wald') ? { text: "With a cell below 5, Koopman's score interval is given for the risk ratio." } : null,
      ]} />
      <Report text={one ? `Of ${count(contacts)} contacts, ${count(cases)} fell ill, a secondary attack rate of ${pc(res[0].rate)} (95% CI ${pcCI(res[0].ci)}).` : `The secondary attack rate was ${andList(res.map((g) => `${say(g)} among ${inner(g.name)}`))}.${example ? ' (Counts from Nikolay and colleagues, 2019.)' : ''}`} />
      <CodeExport spec={{ kind: 'contacts', groups }} />
      <div class="prose"><h3 class="sub">References</h3><Refs refs={REFS} ids={['nikolay2019', 'fine2003', 'wilson', ...(one ? [] : ['katz', 'koopman'])]} /></div>
    </section>
  );
}

/* ----------------------------------------------------------- diseases --- */

const none = (d) => (d.direct === false ? 'not passed on directly from person to person' : 'not in our sources');
const sourcesOf = (d) => [...new Set([d.inc?.ref, d.r?.ref, d.gap?.ref].filter(Boolean))];
function DiseasesPanel({ preset }) {
  const [id, setId] = useState(() => pick(preset, 'transmission', 'disease', 'measles'));
  const d = diseaseOf(id), last = lastDay(d), R = d.r && d.r.basic !== false ? numberStart(d.r) : null;
  return (
    <>
      <section class="panel stack result-panel" aria-labelledby="ds-h">
        <SelectField label="Disease" value={id} onChange={setId} options={DISEASES.map((x) => ({ value: x.id, label: x.name }))} />
        <h2 id="ds-h">{d.name}</h2>
        <DataTable wrap="all" caption={`Figures for ${inner(d.name)}`} columns={['What', 'Figure']} rows={[['How it spreads', d.way], ['Incubation period', incubationWords(d.inc) || 'not in our sources'], [d.r?.basic === false ? 'Infected by one case (R)' : 'Infected by one case, with nobody immune (R₀)', d.r ? `${numberWords(d.r)}${d.r.say ? `: ${d.r.say}` : ''}` : none(d)], ['Days between the onset of a case and of those it infects', d.gap ? `${d.gap.mean} on average` : none(d)]]} />
        <Checks items={[
          last ? { text: `Somebody exposed today may fall ill up to ${last} days from now (${d.inc.span}). Watch the exposed, and look for new cases, for at least that long; a few begin later.` } : d.inc ? { text: `The source gives no upper limit, so these figures do not say how long the exposed must be watched. Look it up in the guideline of the programme.` } : null,
          id === 'rabies' ? { ok: false, text: 'The long incubation period is what gives the vaccine its chance. Wash the wound and begin on the day of the bite; do not wait to see whether the dog falls ill.' } : null,
          R > 1 && d.vaccine ? { text: `At an R₀ of ${sig(R, 3)} the herd immunity threshold is ${pc(herdThreshold(R))}. The Herd immunity tab works out the coverage.` } : null,
          d.gap && d.inc?.mid && d.gap.mean < 0.8 * d.inc.mid ? { text: 'The next cases begin sooner than their own incubation period would suggest: many are infected before the first person feels ill. Isolation of the sick alone comes too late for them.' } : null,
        ]} />
        <div class="prose"><h3 class="sub">Where These Figures Come From</h3><Refs refs={REFS} ids={sourcesOf(d)} /></div>
      </section>
      <section class="panel stack" aria-labelledby="da-h">
        <h2 id="da-h">All {DISEASES.length} Diseases</h2>
        <DataTable columns={['Disease', 'Incubation period', 'R₀ or R', 'Days between cases']} caption="Incubation period, number infected by one case, and serial interval" rows={DISEASES.map((x) => [x.name, { text: incubationWords(x.inc) || '—', cls: 'wrap' }, x.r ? `${numberWords(x.r)}${x.r.basic === false ? ' (R)' : ''}` : '—', x.gap ? String(x.gap.mean) : '—'])}
          note="A dash: not found in a source that we could check, and so left out. Choose a disease above to see the sources." />
      </section>
    </>
  );
}

/* ---------------------------------------------------------------- page --- */

const TABS = [{ value: 'herd', label: 'Herd immunity' }, { value: 'epidemic', label: 'Epidemic' }, { value: 'growth', label: 'Growth' }, { value: 'contacts', label: 'Contacts' }, { value: 'diseases', label: 'Diseases' }];
export default function TransmissionTool({ preset, modules = [] }) {
  const [tab, setTab] = useState(() => pick(preset, 'transmission', 'tab', 'herd'));
  return (
    <div>
      <PageHead tool title="Transmission and Control"
        lede={`How much immunity stops a disease, what an epidemic does with and without a measure, how fast cases grow, how often contacts fall ill, and the incubation periods and R₀ of ${DISEASES.length} diseases with their sources.`} />
      <div class="stack">
        <Disclose title="Which part do I need?">
          <ul>
            <li><strong>Herd immunity</strong>: the coverage a vaccination programme has to reach, and what the present coverage achieves.</li>
            <li><strong>Epidemic</strong>: a simple model, to see what a measure does to the size and the peak, and how many beds are needed.</li>
            <li><strong>Growth</strong>: the doubling time of an outbreak from the counts of each day or week.</li>
            <li><strong>Contacts</strong>: the secondary attack rate in households or among other contacts.</li>
            <li><strong>Diseases</strong>: how long to watch a contact, and how many people one case infects.</li>
          </ul>
          {modules.some((m) => m.id === 'outbreak') ? <p class="small">For the source of an outbreak, its epidemic curve and the attack rates by food, go to <a href={toolHref('outbreak')}>Outbreak Investigation</a>.</p> : null}
        </Disclose>
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'herd' ? <HerdPanel preset={preset} /> : tab === 'epidemic' ? <EpidemicPanel /> : tab === 'growth' ? <GrowthPanel /> : tab === 'contacts' ? <ContactsPanel /> : <DiseasesPanel preset={preset} />}
      </div>
    </div>
  );
}
