/* Tool: stepped-wedge trials. The clusters, the people in each, or the power; the schedule of the roll-out
 * with its figure and the plan as a Word file; and the random order in which the clusters switch.
 * Everything typed is kept in the study plan (plan.stepped). */
import { useState } from 'preact/hooks';
import {
  planStepped, detectable, sensitivity, parallelNeeds, powerPct, steppedChecks, designText, sizeText, orderText,
  periodDates, spanText, scheduleRows, rolloutSvg, rolloutLabel, parseClusters, orderClusters, steppedBlocks, orderBlocks, amount, PER, MOST_CLUSTERS, SMARTHEALTH,
} from '../../engine/stepped.js';
import { newSeed } from '../../engine/sampling.js';
import { parseNumber, andList, count, fixed, sig } from '../../engine/format.js';
import { PageHead, Seg, Callout, AtLevel, Field, NumberField, SelectField, TextField, MathView, useId } from '../../ui/core.jsx';
import { DataTable, Report, Stats, Refs, Disclose } from '../../ui/results.jsx';
import { SvgFigure } from '../../ui/figure.jsx';
import { CodeExport } from '../../ui/code.jsx';
import { usePlan } from '../../ui/plan.jsx';
import { tex, texd } from '../../ui/tex.js';
import { REFS } from '../refs.js';
import { pick, toolHref } from '../presets.js';
import { Checks } from './epishared.jsx';
import { SeedField } from './sampling.jsx';
import { obj, str, has, studyTitle, Area, SaveWord, StepLinks } from './planshared.jsx';

const TABS = [{ value: 'size', label: 'Sample size' }, { value: 'schedule', label: 'Schedule' }, { value: 'order', label: 'Random order' }];
const FIND = [{ value: 'clusters', label: 'Clusters' }, { value: 'people', label: 'People per cluster' }, { value: 'power', label: 'Power' }];
const KIND = [{ value: 'prop', label: 'A proportion' }, { value: 'mean', label: 'A mean' }, { value: 'rate', label: 'A rate' }];
const TESTS = [{ value: 't', label: 'Mixed model (t distribution)' }, { value: 'gee', label: 'GEE (t distribution)' }, { value: 'z', label: 'Many clusters (normal distribution)' }];
const numbers = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => ({ value: String(a + i), label: String(a + i) }));
const perOptions = PER.map((x) => ({ value: String(x), label: `${count(x)} person-years` }));

/** What the fields hold until something is typed. */
const START = {
  find: 'clusters', kind: 'prop', p0: '40', p1: '50', diff: '5', sd: '18', r0: '20', r1: '12', rper: '1000', steps: '3', clusters: '18', m: '60', py: '1500',
  icc: '0.05', k: '0.25', cac: '0.8', iac: '0.5', alpha: '5', power: '80', before: '1', per: '1', nr: '10', test: 't', unit: '', start: '', every: '', period: 'months', names: '',
};
/** What the first tab holds; the rest belongs to the schedule and the order, and stays when it is cleared. */
const SIZE_KEYS = [...Object.keys(START).filter((k) => !['unit', 'start', 'every', 'period', 'names'].includes(k)), 'same', 'gap', 'fade', 'example'];
/** What the published example adds to the schedule: only what was still empty there, and taken out again with the example. */
const EXTRAS = ['unit', 'every', 'period'];
/** Whether the first tab still holds the published design. */
const isExample = (s) => s.example === true && SIZE_KEYS.every((k) => k === 'example' || s[k] === SMARTHEALTH[k]);
const whole = (s) => { const x = parseNumber(s); return Number.isInteger(x) ? x : NaN; };
const among = (v, options, fallback) => (options.some((o) => o.value === v) ? v : fallback);

/** The fields of the plan as typed, and as the engine takes them. */
function read(s, plan, app) {
  const f = Object.fromEntries(Object.entries(START).map(([k, d]) => [k, typeof s[k] === 'string' || typeof s[k] === 'number' ? str(s[k]) : d]));
  f.find = among(f.find, FIND, 'clusters'); f.kind = among(f.kind, KIND, 'prop'); f.test = among(f.test, TESTS, 't'); f.rper = among(f.rper, perOptions, '1000');
  f.before = among(f.before, numbers(1, 6), '1'); f.per = among(f.per, numbers(1, 4), '1'); f.period = f.period === 'weeks' ? 'weeks' : 'months';
  f.alpha = ['10', '5', '2.5', '1'].includes(f.alpha) ? f.alpha : '5'; f.power = ['80', '85', '90', '95'].includes(f.power) ? f.power : '80';
  const n = parseNumber, rate = f.kind === 'rate', per = Number(f.rper), same = s.same === true && !rate;
  const outcome = f.kind === 'prop' ? { kind: 'prop', p0: n(f.p0) / 100, p1: n(f.p1) / 100, icc: n(f.icc) }
    : f.kind === 'mean' ? { kind: 'mean', diff: n(f.diff), sd: n(f.sd), icc: n(f.icc) } : { kind: 'rate', r0: n(f.r0) / per, r1: n(f.r1) / per, k: n(f.k) };
  const q = {
    find: f.find, outcome, steps: whole(f.steps), before: Number(f.before), per: Number(f.per), gap: s.gap === true ? 1 : 0, clusters: whole(f.clusters), m: rate ? n(f.py) : whole(f.m),
    cac: n(f.cac), iac: same ? n(f.iac) : 0, same, fade: s.fade === true, alpha: Number(f.alpha) / 100, power: Number(f.power) / 100, test: f.test,
  };
  const nr = n(f.nr) / 100, pico = obj(obj(plan.values).pico);
  const words = { unit: f.unit, intervention: str(pico.I), comparison: str(pico.C), outcome: str(pico.O), every: whole(f.every), period: f.period, rper: per, nr: nr >= 0 && nr < 0.9 ? nr : 0, app };
  return { f, q, words, nrBad: !rate && !(nr >= 0 && nr < 0.9) };
}

/* --------------------------------------------------------------- inputs --- */

const Choice = () => (
  <Disclose title="When is a stepped wedge the right choice?">
    <ul>
      <li>When the intervention will reach every cluster anyway but has to be rolled out in stages, because of staff, supplies or money, and the order can be drawn at random.</li>
      <li>When clusters would join only if all of them receive the intervention during the trial, or when there are too few clusters for a parallel trial.</li>
      <li>Where neither holds, a parallel trial is simpler and safer, with the intervention offered to the other clusters at the end if it works (Hemming and Taljaard 2020).</li>
      <li>The periods with the intervention always come later, so whatever changes with the calendar can look like an effect, or hide one. In SMARThealth India, a trial in 18 primary health centres of rural Andhra Pradesh, blood pressure fell in every group during a heatwave in the second step, when two thirds of the participants were still without the intervention; the authors think it may have hidden part of the effect (Peiris and colleagues 2019).</li>
      <li>That every cluster gets the intervention in the end does not make the design more ethical. If the intervention is already known to work, holding it back needs a reason.</li>
    </ul>
    <Refs ids={['hemmingTaljaard2020', 'peiris2019']} refs={REFS} />
  </Disclose>
);

function Inputs({ s, set, clear, f, q, nrBad }) {
  const field = (k, label, hint, more = {}) => <NumberField label={label} value={f[k]} onInput={(v) => set({ [k]: v })} hint={hint} {...more} />;
  const rate = f.kind === 'rate', count1 = { inputMode: 'numeric' };
  return (
    <section class="panel stack" aria-labelledby="sw-h">
      <h2 id="sw-h">The trial you have in mind</h2>
      <Seg label="Work out" value={f.find} onChange={(v) => set({ find: v })} options={FIND} />
      <Seg label="The main outcome is" value={f.kind} onChange={(v) => set({ kind: v })} options={KIND} />
      <div class="fields">
        {f.kind === 'prop' ? <>{field('p0', 'Without the intervention (%)')}{field('p1', 'With the intervention (%)', 'The smallest change that would matter')}</>
          : f.kind === 'mean' ? <>{field('diff', 'Difference to detect', 'The smallest that would matter')}{field('sd', 'Standard deviation', 'From a similar study')}</>
            : <>{field('r0', 'Rate without the intervention')}{field('r1', 'Rate with the intervention')}<SelectField label="Rates are per" value={f.rper} onChange={(v) => set({ rper: v })} options={perOptions} /></>}
      </div>
      <div class="fields">
        {field('steps', 'Steps', 'Groups of clusters that switch, one after another', count1)}
        {f.find === 'clusters' ? null : field('clusters', 'Clusters in all', undefined, count1)}
        {f.find === 'people' ? null : rate ? field('py', 'Person-years in each cluster in each period') : field('m', 'People measured in each cluster in each period', undefined, count1)}
      </div>
      <div class="fields pair">
        {rate ? field('k', 'Coefficient of variation between clusters (k)', 'The SD of the true rates of the clusters divided by their mean') : field('icc', 'ICC within a period', f.kind === 'prop' ? 'On the proportion scale, from periods as long as yours' : 'From periods as long as yours')}
        {field('cac', 'Cluster autocorrelation (CAC)', 'How much of the likeness within a cluster lasts to another period. Published values run from about 0.3 to 0.9; 0.8 is often used.')}
        {q.same ? field('iac', 'Individual autocorrelation (IAC)', 'The correlation between two measurements of the same person') : null}
      </div>
      {rate ? null : <Seg label="Who is measured in each period?" value={q.same ? 'same' : 'different'} onChange={(v) => set({ same: v === 'same' })} options={[{ value: 'different', label: 'Different people' }, { value: 'same', label: 'The same people' }]} />}
      <div class="fields">
        <SelectField label="Significance level (two-sided)" value={f.alpha} onChange={(v) => set({ alpha: v })} options={['10', '5', '2.5', '1'].map((x) => ({ value: x, label: `${x}%` }))} />
        <SelectField label={f.find === 'power' ? 'Power wanted' : 'Power'} value={f.power} onChange={(v) => set({ power: v })} options={['80', '85', '90', '95'].map((x) => ({ value: x, label: `${x}%` }))} />
        {rate ? null : field('nr', q.same ? 'Loss to follow-up (%)' : 'Non-response (%)', undefined, { error: nrBad ? 'Enter 0 to 89' : undefined })}
      </div>
      <Disclose title="More settings: periods, transition, correlation, test">
        <div class="stack">
          <div class="fields">
            <SelectField label="Periods before the first switch" value={f.before} onChange={(v) => set({ before: v })} options={numbers(1, 6)} />
            <SelectField label="Periods from one switch to the next" value={f.per} onChange={(v) => set({ per: v })} options={numbers(1, 4)} />
          </div>
          <Seg label="The first period after a switch is" value={q.gap ? 'out' : 'in'} onChange={(v) => set({ gap: v === 'out' })} options={[{ value: 'in', label: 'Analysed' }, { value: 'out', label: 'Left out' }]} />
          {q.gap ? <p class="small flush">Leaving it out gives the intervention time to settle in. It adds a period at the end, so that the last clusters are measured with the intervention.</p> : null}
          <Seg label="The likeness within a cluster" value={q.fade ? 'fade' : 'same'} onChange={(v) => set({ fade: v === 'fade' })} options={[{ value: 'same', label: 'Is the same between any two periods' }, { value: 'fade', label: 'Fades with each period' }]} />
          <SelectField label="The analysis will use" value={f.test} onChange={(v) => set({ test: v })} options={TESTS} hint="The t distribution allows for few clusters; GEE needs a stricter one than a mixed model" />
        </div>
      </Disclose>
      <div>{SIZE_KEYS.some((k) => k in s) ? <button type="button" class="btn ghost small" onClick={clear}>Go back to the starting values</button>
        : <button type="button" class="btn ghost small" onClick={() => set({ ...SMARTHEALTH, ...Object.fromEntries(EXTRAS.filter((k) => has(s[k])).map((k) => [k, s[k]])), example: true })}>Load a published example: SMARThealth India</button>}</div>
    </section>
  );
}

/* --------------------------------------------------------------- results --- */

/** The papers behind this calculation, and those that the checks shown with it name. */
const methodRefs = (q, p) => ['husseyHughes2007', 'hooper2016', 'hemming2020calculator', ...(q.fade ? ['kasza2019'] : []), ...(q.gap || new Set(p.sizes).size > 1 ? ['hemming2015framework'] : []), ...(q.outcome.kind === 'rate' ? ['hayesBennett1999'] : []), ...(q.test === 'gee' ? ['liTurnerPreisser2018'] : [])];
const refsFor = (q, p, checks) => [...methodRefs(q, p), ...(q.outcome.kind === 'rate' ? [] : ['ouyang2023']), ...(q.test !== 'gee' && checks.some((c) => /Preisser/.test(c.text)) ? ['liTurnerPreisser2018'] : []), ...(checks.some((c) => /Taljaard/.test(c.text)) ? ['taljaard2016'] : [])];

function SizeResult({ q, p, words }) {
  const o = q.outcome, rate = o.kind === 'rate', S = p.shape.steps, sizes = new Set(p.sizes).size === 1 ? `${count(p.sizes[0])} clusters each` : `${andList(p.sizes.map(count))} clusters`;
  const wanted = `${sig(100 * q.power, 3)}%`;
  const head = q.find === 'clusters' ? `${count(p.clusters)} clusters` : q.find === 'people' ? `${amount(p.m)} ${rate ? 'person-years' : 'people'} in each cluster in each period` : `${powerPct(p.power)} power`;
  const evenPower = q.find === 'clusters' && p.even !== p.clusters && p.even <= MOST_CLUSTERS ? planStepped({ ...q, find: 'power', clusters: p.even }).power : null;
  const least = q.find === 'power' ? detectable(q, p) : null;
  const leastText = least === null ? `With this design no change in that direction can be detected with ${wanted} power.`
    : `The smallest change this design detects with ${wanted} power: ${o.kind === 'mean' ? `a difference of ${sig(Math.abs(least), 3)}` : o.kind === 'prop' ? `from ${sig(100 * o.p0, 3)}% to ${sig(100 * least, 3)}%` : `from ${sig(o.r0 * words.rper, 3)} to ${sig(least * words.rper, 3)} per ${count(words.rper)} person-years`}.`;
  const nr = !rate && words.nr > 0 ? Math.ceil(p.m / (1 - words.nr) - 1e-9) : 0;
  const sens = sensitivity(q, p), par = parallelNeeds(q, p), checks = steppedChecks(q, p);
  return (
    <section class="panel stack result-panel" aria-labelledby="swr-h" aria-live="polite">
      <div>
        <h2 id="swr-h" style="margin-bottom:6px">{head}</h2>
        <p class="verdict-line mono">{S} steps of {sizes}; {p.shape.T} periods{q.find === 'power' ? '' : `; ${powerPct(p.power)} power`}</p>
      </div>
      <Stats items={[
        q.find === 'clusters' ? null : ['Clusters', count(p.clusters)],
        rate ? ['Person-years in all', count(p.total)] : [q.same ? 'People followed' : 'People measured', count(p.people)],
        rate || q.same ? null : ['In each cluster over the trial', count(p.m * p.measured)],
        q.same && !rate ? ['Measurements in all', count(p.total)] : null,
        nr ? [q.same ? 'To enrol in each cluster, with loss' : 'To approach in each cluster and period', count(nr)] : null,
        ['Design effect', fixed(p.deff, 2)],
        ['Test', p.df === null ? 'Normal' : `t, ${count(p.df)} df`],
      ]} />
      {evenPower === null ? null : <p class="small flush">{count(p.even)} clusters would keep the steps equal, {count(p.even / S)} at each, with {powerPct(evenPower)} power.</p>}
      {q.find === 'power' ? <p class="small flush">{leastText}</p> : null}
      <Checks items={checks} />
      <div>
        <h3 class="sub">If the correlations are not as assumed</h3>
        <DataTable wrap caption={`Power with ${count(p.clusters)} clusters and ${amount(p.m)} ${rate ? 'person-years' : 'people'} in each period`}
          columns={[rate ? 'k' : 'ICC', ...sens.cacs.map((c) => `CAC ${sig(c, 2)}`)]} numeric={sens.cacs.map((_, i) => i + 1)}
          rows={sens.power.map((ps, i) => [sig(sens.bases[i], 2), ...ps.map((x, j) => ({ text: powerPct(x), cls: sens.bases[i] === sens.given && sens.cacs[j] === sens.cac ? 'hl' : '' }))])}
          note={`What you assumed is in bold.${rate ? '' : ' If you have routine data from such clusters, estimate both correlations from them (Ouyang and colleagues 2023).'}`} />
      </div>
      <Disclose title="Would a parallel trial do?">
        <DataTable wrap caption={`Clusters needed for ${wanted} power, with as many ${rate ? 'person-years' : 'people'} in each cluster and round`} columns={['Design', 'Clusters', rate ? 'Person-years' : 'Measured']} numeric={[1, 2]}
          rows={par.map((x) => [{ text: x.name, cls: x.id === 'stepped' ? 'hl' : '' }, x.clusters ? count(x.clusters) : `Over ${count(MOST_CLUSTERS)}`, x.measurements ? count(x.measurements) : '\u2014'])}
          note="Under the same correlations. A parallel trial depends less on what else changes over time; measured once, it also ends sooner." />
      </Disclose>
      <Report label="For your protocol: sample size" text={sizeText(q, p, words)} />
      <p class="small flush"><a href={toolHref('stepped-wedge', { tab: 'schedule' })}>Next: the dates and the figure of the roll-out, and the plan as a Word file</a></p>
      <CodeExport title="R and Python code for this calculation" spec={{ kind: 'stepped', outcome: o, rows: p.shape.rows, sizes: p.sizes, m: p.m, cac: q.cac, iac: q.iac, fade: q.fade, alpha: q.alpha, test: q.test }} />
      <AtLevel min="advanced">
        <Disclose title="The formulas">
          <p>The mean of cluster <MathView html={tex`i`} /> in period <MathView html={tex`j`} /> is modelled with an effect <MathView html={tex`\beta_j`} /> for every period and the effect <MathView html={tex`\theta`} /> of the intervention, <MathView html={tex`X_{ij} = 1`} /> once the cluster has switched:</p>
          <MathView block html={texd`\bar Y_{ij} = \beta_j + \theta X_{ij} + \varepsilon_{ij}`} />
          <p>With total variance <MathView html={tex`\sigma^2`} />, <MathView html={tex`m`} /> people, ICC <MathView html={tex`\rho`} />, CAC <MathView html={tex`\pi`} /> and IAC <MathView html={tex`\tau`} /> (0 when the people differ), the means of one cluster vary and covary as</p>
          <MathView block html={texd`V_{jj} = \sigma^2 \left( \rho + \frac{1 - \rho}{m} \right), \qquad V_{jl} = \sigma^2 \left( \rho\,\pi + \frac{(1 - \rho)\,\tau}{m} \right)`} />
          <p>With a CAC that fades, <MathView html={tex`\pi`} /> becomes <MathView html={tex`\pi^{\lvert j - l \rvert}`} />. For a rate, <MathView html={tex`\rho\sigma^2`} /> becomes <MathView html={tex`k^2 (r_0^2 + r_1^2)/2`} /> and <MathView html={tex`(1 - \rho)\sigma^2/m`} /> becomes the Poisson variance <MathView html={tex`(r_0 + r_1)/(2y)`} /> for <MathView html={tex`y`} /> person-years. Generalised least squares over all clusters, with <MathView html={tex`Z_i`} /> holding the periods and <MathView html={tex`X_i`} />, gives the variance of the effect, and from it the power:</p>
          <MathView block html={texd`\operatorname{Var}(\hat\theta) = \Bigl[ \bigl( \textstyle\sum_i Z_i^{\top} V_i^{-1} Z_i \bigr)^{-1} \Bigr]_{\theta\theta}, \qquad 1 - \beta = T_{\nu}\!\left( \frac{\lvert \theta \rvert}{\sqrt{\operatorname{Var}(\hat\theta)}} - t_{1 - \alpha/2,\,\nu} \right)`} />
          <p>The degrees of freedom <MathView html={tex`\nu`} /> are the cluster-periods less the periods less one for a mixed model, which agreed with Satterthwaite's method in trials simulated to check this tool, and the clusters less the periods less one for GEE. The design effect compares the trial with an individually randomised one of as many measurements.</p>
        </Disclose>
      </AtLevel>
      <h3>References</h3>
      <Refs ids={refsFor(q, p, checks)} refs={REFS} />
    </section>
  );
}

function Ceiling({ q, p }) {
  const rate = q.outcome.kind === 'rate', far = p.limit > q.power;
  return (
    <section class="panel stack result-panel" aria-labelledby="swr-h" aria-live="polite">
      <div>
        <h2 id="swr-h" style="margin-bottom:6px">{count(p.clusters)} clusters are too few for {sig(100 * q.power, 3)}% power</h2>
        <p class="verdict-line mono">{far ? `It would take more than ${count(p.most)} ${rate ? 'person-years' : 'people'} in each cluster and period` : `At most ${powerPct(p.limit)}, however many ${rate ? 'person-years' : 'people'} are measured`}</p>
      </div>
      <p>Clusters drift apart from one period to the next in ways that measuring more people cannot average out. {p.needs ? `At least ${count(p.needs)} clusters are needed` : `More than ${count(MOST_CLUSTERS)} clusters would be needed`}, or a larger effect to look for; more steps also help.</p>
      <h3>References</h3>
      <Refs ids={['hooper2016', 'taljaard2016']} refs={REFS} />
    </section>
  );
}

/* -------------------------------------------------------------- schedule --- */

function Schedule({ set, f, q, p, words, periods, title }) {
  const dateId = useId('d'), { shape, sizes } = p, rows = scheduleRows(shape, sizes, periods), dated = periods.some((x) => x.text);
  const given = parseClusters(f.names), names = given.grouped && !given.error ? [...new Set(given.list.map((c) => c.group))] : [];
  return (
    <>
      <section class="panel stack" aria-labelledby="swd-h">
        <h2 id="swd-h">Dates and places</h2>
        <TextField label="What are the clusters?" value={f.unit} onInput={(v) => set({ unit: v })} placeholder="primary health centres" />
        <div class="fields">
          <NumberField label="Length of a period" value={f.every} onInput={(v) => set({ every: v })} placeholder="6" inputMode="numeric" error={has(f.every) && !(whole(f.every) >= 1 && whole(f.every) <= 60) ? 'Enter a whole number from 1 to 60' : undefined} />
          <SelectField label="In" value={f.period} onChange={(v) => set({ period: v })} options={[{ value: 'months', label: 'Months' }, { value: 'weeks', label: 'Weeks' }]} />
          <Field label="First period starts on (optional)" id={dateId}><input id={dateId} type="date" value={f.start} onInput={(e) => set({ start: e.currentTarget.value })} /></Field>
        </div>
      </section>
      <section class="panel stack result-panel" aria-labelledby="sws-h" aria-live="polite">
        <div>
          <h2 id="sws-h" style="margin-bottom:6px">The roll-out in {shape.T} periods</h2>
          <p class="verdict-line mono">{spanText(periods, words.every, f.period) || 'Give the length of a period to see the dates'}</p>
        </div>
        <SvgFigure file="stepped-wedge-rollout" svg={rolloutSvg({ shape, sizes, periods }, 640)} narrow={rolloutSvg({ shape, sizes, periods }, 320)} label={rolloutLabel(shape, sizes)} />
        <DataTable wrap caption="What happens in each period" columns={['Period', 'What happens', 'Switched so far']}
          rows={rows.map((r) => [dated ? `${r.n}: ${r.dates}` : String(r.n), { text: r.event, cls: 'wn' }, `${count(r.on)} of ${count(r.total)}`])} />
        <Report label="For your protocol: design" text={designText(q, p, words)} />
        <h3>References</h3>
        <Refs ids={['copas2015', 'hemmingSWReport']} refs={REFS} />
      </section>
      <section class="panel stack result-panel" aria-labelledby="sww-h">
        <h2 id="sww-h">The plan as a Word file</h2>
        <p class="small flush">The design, the roll-out as a table, the dates, the sample size with a place for the source of each assumption, the power if the correlations differ, the parallel designs, the randomisation and the analysis, with the details that the CONSORT extension for stepped-wedge trials asks for. The random order stays out of it.</p>
        <SaveWord blocks={steppedBlocks({ q, plan: p, words: { ...words, groups: names }, periods, sens: sensitivity(q, p), parallel: parallelNeeds(q, p), title, refs: ['hemmingSWReport', ...methodRefs(q, p)].map((id) => `${REFS[id].text} doi:${REFS[id].doi}`) })} file="stepped-wedge-plan.docx" title="Stepped-wedge trial: sample size and schedule" label="Download the plan (.docx)" />
        <p class="small flush"><a href={toolHref('stepped-wedge', { tab: 'order' })}>Next: draw the random order of the clusters</a></p>
      </section>
    </>
  );
}

/* ----------------------------------------------------------------- order --- */

function Order({ s, set, f, p, words, periods, title, app }) {
  const [first] = useState(() => String(newSeed()));
  const seed = has(s.seed) ? str(s.seed) : first, sd = whole(seed), { list, error, grouped } = parseClusters(f.names), S = p.shape.steps;
  const bad = !list.length ? null : error || (list.length < S ? `List at least ${S} clusters, one for each step.` : list.length > MOST_CLUSTERS ? `List at most ${count(MOST_CLUSTERS)} clusters.` : !(sd >= 0) ? 'Enter a whole-number seed, or press New seed.' : null);
  const order = list.length && !bad ? orderClusters(list, S, sd) : null, names = grouped ? order?.groups.map((g) => g.name) || [] : [];
  const on = (i) => periods[p.shape.starts[i]]?.from || `Start of period ${p.shape.starts[i] + 1}`;
  return (
    <>
      <section class="panel stack" aria-labelledby="swo-h">
        <h2 id="swo-h">Random order</h2>
        <Area id="sw-names" label="The clusters, one to a line" rows={6} value={f.names} onInput={(v) => set({ names: v, seed })} placeholder={'Badgaon, mining\nKutra, other\nLahunipara, mining'}
          hint="To balance the steps on something that matters, such as the kind of area or the size, add each cluster's group after a comma." />
        <SeedField seed={seed} setSeed={(v) => set({ seed: v })} />
      </section>
      {bad ? <Callout kind="warn" mark="Check"><p>{bad}</p></Callout> : order ? (
        <section class="panel stack result-panel" aria-labelledby="swor-h" aria-live="polite">
          <div>
            <h2 id="swor-h" style="margin-bottom:6px">The order of {count(list.length)} clusters</h2>
            <p class="verdict-line mono">Seed {sd}; {S} steps of {new Set(order.sizes).size === 1 ? count(order.sizes[0]) : andList(order.sizes.map(count))}</p>
          </div>
          <DataTable wrap add={false} caption="Clusters that switch at each step" columns={['Step', 'Clusters']} rows={order.steps.map((xs, i) => [`${i + 1}: ${on(i)}`, { text: xs.map((c) => (grouped ? `${c.name} (${c.group})` : c.name)).join(', '), cls: 'wn' }])} />
          {grouped ? <DataTable wrap add={false} caption="Clusters of each group at each step" columns={['Group', ...order.sizes.map((_, i) => `Step ${i + 1}`)]} numeric={order.sizes.map((_, i) => i + 1)} rows={order.groups.map((g) => [g.name, ...g.counts.map(String)])} /> : null}
          <Checks items={[
            list.length === p.clusters ? { ok: true, text: `The list has the ${count(p.clusters)} clusters of the design.` } : { ok: false, text: `You listed ${count(list.length)} clusters and the design has ${count(p.clusters)}. ${list.length < p.clusters ? 'Add the rest' : 'Work out the power with this number of clusters'} before you draw the order for good.` },
            grouped && order.groups.some((g) => g.counts.reduce((a, b) => a + b, 0) < S) ? { text: 'A group with fewer clusters than steps cannot be at every step; its clusters go to steps drawn at random.' } : null,
            { text: 'Draw the order once, after every cluster has agreed to take part. Trying seeds until the order looks right is not randomisation.' },
            { text: 'Keep the list from the clusters and from those who recruit or measure. Tell each cluster its date only as long before the switch as it needs to prepare.' },
          ]} />
          <SaveWord blocks={orderBlocks({ order, shape: p.shape, periods, seed: sd, app, title, made: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) })} file="stepped-wedge-order.docx" title="Order in which the clusters switch" label="Download the order (.docx)" />
          <Report label="For your protocol: randomisation" text={orderText({ clusters: list.length, steps: S, groups: names, app: words.app })} />
          <h3>References</h3>
          <Refs ids={['copas2015', 'hemmingSWReport']} refs={REFS} />
        </section>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ page --- */

const NEXT = [
  ['design-chooser', {}, 'Study Design Chooser', 'Whether a stepped wedge fits, against a parallel or other design'],
  ['trials', { tab: 'intervention' }, 'Trials and Operational Research', 'Describe the intervention with TIDieR, choose the outcomes of implementation, and report with CONSORT'],
  ['ethics', { tab: 'registration' }, 'Ethics and Registration', 'Permissions and registration in CTRI before the first cluster is enrolled'],
  ['sampling', { tab: 'sample' }, 'Sampling and Randomisation', 'Choose the people to measure in each cluster in each period'],
];

export default function SteppedTool({ preset, config, modules }) {
  const [tab, setTab] = useState(() => pick(preset, 'stepped-wedge', 'tab', 'size'));
  const [plan, update] = usePlan(config?.id || 'research');
  const app = config?.name || '#RESEARCH-APP', s = obj(plan.stepped), title = studyTitle(plan);
  const set = (patch) => update({ stepped: { ...s, ...patch } });
  const { f, q, words, nrBad } = read(s, plan, app), p = planStepped(q), done = !p.error && p.limit === undefined;
  const periods = p.shape ? periodDates(p.shape.T, { start: f.start, every: words.every, unit: f.period }) : [];
  // Clearing the first tab keeps the schedule and the order, except what the published example added there.
  const clear = () => update({ stepped: Object.fromEntries(Object.entries(s).filter(([k, v]) => !SIZE_KEYS.includes(k) && !(s.example === true && EXTRAS.includes(k) && v === SMARTHEALTH[k]))) });
  const props = { s, set, f, q, p, words, periods, title, app };
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }, { label: 'Design' }]} title="Stepped-Wedge Trials"
        lede="For a programme that reaches every cluster in steps, in a random order: how many clusters and people it takes, the schedule of the roll-out with its figure, and the order itself." />
      <div class="stack">
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'size' ? (
          <>
            <Choice />
            <Inputs s={s} set={set} clear={clear} f={f} q={q} nrBad={nrBad} />
            {isExample(s) ? <Callout mark="Example"><p>SMARThealth India planned 18 primary health centres, six at each of three steps, with 150 people measured in each centre in each period, for more than 90% power to detect a rise from 39% to 45% in people whose systolic blood pressure is below 140 mmHg (Peiris and colleagues 2019). The paper gives one correlation for all periods, which is a CAC of 1. Set the CAC to 0.8 to see how much rests on that.</p></Callout> : null}
            {p.error ? <Callout kind="warn" mark="Check"><p>{p.error}</p></Callout> : done ? <SizeResult {...props} /> : <Ceiling q={q} p={p} />}
          </>
        ) : !done ? (
          <Callout kind="warn" mark="First"><p>{p.error || `${count(p.clusters)} clusters are too few for the power wanted.`} <button type="button" class="btn ghost small" onClick={() => setTab('size')}>Go to the sample size</button></p></Callout>
        ) : tab === 'schedule' ? <Schedule {...props} /> : <Order {...props} />}
        <StepLinks modules={modules} title="Other steps for the trial" steps={NEXT} />
      </div>
    </div>
  );
}
