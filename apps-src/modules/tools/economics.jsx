/* Tool: costs and cost-effectiveness. The cost of a service; options compared by their frontier, ratios and net
 * benefit; the costs and effects of a trial, from its data or from a table; DALYs and QALYs. What is typed is kept in
 * the study plan (plan.economics); the data of the trial stay in memory. */
import { useMemo, useState } from 'preact/hooks';
import {
  COST_KINDS, COST_STARTS, MOST_COSTS, draftCosts, readCosts, costTotals, costWhatIf, costChecks, costMethod, costText, costSheets, kindTable, rupees, paise, effectNum, presentValue, readList, single, perUnit, gains, guessFewer,
  MOST_OPTIONS, WTP_INDIA, readOptions, frontier, bestAt, against, breakEven, optionTable, optionText, planeSvg, trialCE, bootstrapCE, fromSummary, trialText, trialTables, trialMethod, trialChecks, trialSvg, ceacSvg, ceacTop, percent, ratioCI, QUARTERS,
  DALY_METHODS, WEIGHTS, weightOf, LOSS, MOST_GROUPS, readBurden, dalyTotals, dalyTable, dalyText, dalySvg, yearsLost, years, readUtilities, qalyText, utilitySvg, NORMS,
} from '../../engine/economics.js';
import { xlsxBytes, XLSX_TYPE } from '../../engine/xlsx.js';
import { isMissing } from '../../engine/data.js';
import { andList, count, fixed, inner, parseNumber, sig } from '../../engine/format.js';
import { PageHead, Seg, Callout, Field, NumberField, SelectField, TextField, Tick, downloadText, useId } from '../../ui/core.jsx';
import { DataTable, Report, Refs, Disclose, Stats } from '../../ui/results.jsx';
import { SvgFigure } from '../../ui/figure.jsx';
import { DataPanel, ColumnSelect, useDataset, col, exampleCostCsv } from '../../ui/data.jsx';
import { CodeExport } from '../../ui/code.jsx';
import { usePlan } from '../../ui/plan.jsx';
import { REFS } from '../refs.js';
import { pick } from '../presets.js';
import { Checks, cap, needData } from './epishared.jsx';
import { obj, list, str, has, Clear, StepLinks } from './planshared.jsx';

const TABS = [{ value: 'cost', label: 'Service cost' }, { value: 'options', label: 'Compare options' }, { value: 'trial', label: 'Trial data' }, { value: 'years', label: 'DALYs, QALYs' }];
const opts = (xs) => xs.map(([value, label]) => ({ value, label }));
const num = (v) => (has(v) ? parseNumber(str(v).replace(/\u20b9/g, '')) : NaN);
const bad = (v, ok = (x) => x >= 0, say = 'Enter a number') => (has(v) && !ok(num(v)) ? say : undefined);
const rows = (x, most) => list(x).filter((l) => l && typeof l === 'object' && !Array.isArray(l)).slice(0, most);

/* ------------------------------------------------- cost of a service --- */

/* What the number, the price and the share mean for each kind of cost. */
const ASK = {
  staff: ['Months of pay', 'Pay for a month (\u20b9)'], supply: ['Used in the year', 'Price of one (\u20b9)'], capital: ['How many', 'Price today (\u20b9)'], overhead: ['Months', 'Cost of a month (\u20b9)'], patient: ['Times in the year', 'Paid each time (\u20b9)'],
};
function CostCard({ l, set, remove }) {
  const [qty, price] = ASK[l.kind];
  return (
    <div class="stack">
      <TextField long label="Item" value={str(l.name)} onInput={(v) => set({ name: v })} />
      <div class="fields nums">
        <NumberField label={qty} value={str(l.qty)} error={bad(l.qty)} onInput={(v) => set({ qty: v })} />
        <NumberField label={price} value={str(l.price)} error={bad(l.price)} onInput={(v) => set({ price: v })} />
        {l.kind === 'capital' ? <NumberField label="Years of use" value={str(l.life)} error={bad(l.life, (x) => x > 0 && x <= 100, 'Enter 1 to 100')} onInput={(v) => set({ life: v })} /> : null}
        <NumberField label="Used for this service, %" value={str(l.share)} placeholder="100" error={bad(l.share, (x) => x >= 0 && x <= 100, 'Enter 0 to 100')} onInput={(v) => set({ share: v })} />
      </div>
      {l.kind === 'staff' ? <p class="small flush">Two nurses for the whole year are 24 months of pay.</p> : l.kind === 'capital' ? <p class="small flush">Ask the staff, the store keeper and the supplier how long such an item lasts here.</p> : null}
      <div class="btn-row"><button type="button" class="btn ghost small" onClick={remove}>Remove {has(l.name) ? inner(str(l.name)) : 'this line'}</button></div>
    </div>
  );
}

/** Two sums that costing often needs: costs over several years, and a price of an earlier year. */
function CostHelpers({ rate }) {
  const [s, setS] = useState({ years: '', price: '', then: '', now: '' }), set = (k) => (v) => setS({ ...s, [k]: v }), xs = readList(s.years), all = num(s.price) * num(s.now) / num(s.then);
  return (
    <div class="stack">
      <h3>Costs over several years</h3>
      <TextField long label="Costs of year 1, year 2 and so on" value={s.years} placeholder="250000 180000 180000" error={has(s.years) && !xs.length ? 'Numbers only, with a space between them' : undefined} onInput={set('years')} />
      {xs.length > 1 && rate >= 0 ? <p class="flush">Worth today: <strong>{rupees(presentValue(xs, rate))}</strong>, at {sig(100 * rate, 3)}% a year from the second year on. Without the discount they add up to {rupees(presentValue(xs, 0))}.</p> : null}
      <h3>A price of an earlier year</h3>
      <div class="fields nums">
        <NumberField label={'Price then (\u20b9)'} value={s.price} onInput={set('price')} /><NumberField label="Price index then" value={s.then} onInput={set('then')} /><NumberField label="Price index now" value={s.now} onInput={set('now')} />
      </div>
      {Number.isFinite(all) ? <p class="flush">In prices of now: <strong>{rupees(all)}</strong>.</p> : <p class="small flush">Use the same index for both years, for example the consumer price index of the National Statistical Office.</p>}
    </div>
  );
}

function CostPanel({ s, setPart }) {
  const c = readCosts(s), t = costTotals(c), raw = rows(s.lines, MOST_COSTS).map((l) => ({ ...l, kind: COST_KINDS.some(([k]) => k === l.kind) ? l.kind : 'supply' })), set = (patch) => setPart('cost', { ...s, ...patch });
  const [added, setAdded] = useState(null), [start, setStart] = useState('clinic'), [msg, setMsg] = useState(''), one = single(c.unit || 'person'), whatIf = costWhatIf(c, t), K = kindTable(t);
  const add = (kind) => { set({ lines: [...raw, { kind, name: '', qty: ['staff', 'overhead'].includes(kind) ? '12' : '', price: '', share: '100' }] }); setAdded(raw.length); };
  const save = () => setMsg(downloadText('cost-of-a-service.xlsx', xlsxBytes(costSheets(c, t), { title: 'Cost of a service' }), XLSX_TYPE) ? 'Saved cost-of-a-service.xlsx.' : 'This browser did not allow the download; copy the tables instead.');
  return (
    <>
      <section class="panel stack" aria-labelledby="co-h">
        <h2 id="co-h">The service</h2>
        <TextField long label="What it is" value={str(s.service)} placeholder="Screening camps for sickle cell disease" onInput={(v) => set({ service: v })} />
        <div class="fields lead">
          <TextField label="Who or what is counted" value={str(s.unit)} placeholder="children screened" onInput={(v) => set({ unit: v })} />
          <NumberField label="Number in the year" value={str(s.served)} placeholder="1200" error={bad(s.served, (x) => x > 0)} onInput={(v) => set({ served: v })} />
          <TextField label="Year of the prices" value={str(s.year)} placeholder="2026-27" onInput={(v) => set({ year: v })} />
          <NumberField label="Discount rate, %" value={str(s.rate)} placeholder="3" error={bad(s.rate, (x) => x >= 0 && x <= 15, 'Enter 0 to 15')} onInput={(v) => set({ rate: v })} />
        </div>
        <Seg label="Whose costs" value={c.both ? 'both' : 'payer'} onChange={(v) => set({ view: v })} options={[{ value: 'payer', label: 'The health system' }, { value: 'both', label: 'The health system and the patients' }]} />
      </section>
      <section class="panel stack" aria-labelledby="cl-h">
        <h2 id="cl-h">What it uses in a year</h2>
        {raw.length ? null : (
          <>
            <p class="small flush">Begin with a list of what such a service usually needs. The numbers and prices are yours to find: pay bills, the stock register, the rate contract, the invoices.</p>
            <Seg label="First list for" value={start} onChange={setStart} options={opts(COST_STARTS)} />
            <div class="btn-row"><button type="button" class="btn primary small" onClick={() => set({ lines: draftCosts(start) })}>Write a first list, without prices</button><button type="button" class="btn ghost small" onClick={() => add('staff')}>Start with an empty line</button></div>
          </>
        )}
        {raw.length ? COST_KINDS.filter(([id]) => c.both || id !== 'patient' || raw.some((l) => l.kind === id)).map(([id, name, what]) => (
          <div class="stack" key={id}>
            <div><h3>{name}</h3><p class="small flush">{what}{id === 'patient' && !c.both ? '. Not counted in the view you chose' : ''}.</p></div>
            {raw.map((l, i) => [l, i]).filter(([l]) => l.kind === id).map(([l, i]) => <Disclose key={`${i}-${raw.length}`} title={`${has(l.name) ? str(l.name) : 'New line'}: ${t.lines[i]?.known ? rupees(t.lines[i].cost) : 'to finish'}`} open={added === i}><CostCard l={l} set={(patch) => set({ lines: raw.map((x, k) => (k === i ? { ...x, ...patch } : x)) })} remove={() => { set({ lines: raw.filter((_, k) => k !== i) }); setAdded(null); }} /></Disclose>)}
            {raw.length < MOST_COSTS ? <div class="btn-row"><button type="button" class="btn ghost small" onClick={() => add(id)}>Add to {inner(name)}</button></div> : null}
          </div>
        )) : null}
      </section>
      {raw.length ? (
        <section class="panel stack result-panel" aria-labelledby="cr-h" aria-live="polite">
          <div>
            <h2 id="cr-h" style="margin-bottom:6px">{Number.isFinite(t.unit) && t.total > 0 ? `${paise(t.unit)} per ${one}` : t.total > 0 ? rupees(t.total) : 'No cost yet'}</h2>
            <p class="verdict-line mono">{t.total > 0 ? `${rupees(t.total)} in the year` : 'Give the number and the price of each item'}</p>
          </div>
          <Checks items={costChecks(c, t)} />
          {t.total > 0 ? (
            <>
              <DataTable wrap caption="Cost by kind" columns={K.columns} numeric={[1, 2]} rows={K.rows} />
              {whatIf.length ? <DataTable wrap caption={`Cost per ${one} when one thing changes`} columns={['What changes', 'Lowest', 'Highest']} numeric={[1, 2]} rows={whatIf.map((w) => [w.what, paise(w.lo), paise(w.hi)])} note="The widest range comes first: check that number again." /> : null}
              <Report label="For your methods: costs" text={costMethod(c)} />
              <Report label="For your results section" text={costText(c, t)} />
              <h3>Take it with you</h3>
              <div class="btn-row"><button type="button" class="btn primary" onClick={save}>Download the workbook (.xlsx)</button></div>
              {msg ? <p class="small" role="status">{msg}</p> : null}
              <p class="small flush">Every item with its formula, and the sums by kind.</p>
            </>
          ) : null}
          <Disclose title="Costs over several years, and old prices"><CostHelpers rate={c.rate} /></Disclose>
          <Disclose title="How this is worked out">
            <p>A cost is what the service uses up, whoever paid for it: a gift has a cost, and so has a room without rent. An item that lasts for years is spread over them, as a loan is paid back in equal parts: price divided by [1 {'\u2212'} (1 + r)<sup>{'\u2212'}n</sup>] / r, for n years at the discount rate r.</p>
            <p>The Indian reference case takes 3% a year, and 0% to 5% to see what changes. It asks for the costs of the health system and what patients pay from their own pockets; wages lost belong only in a separate analysis (Sharma 2023). Pay comes from pay slips and prices from what the hospital pays now, as in the national costing study (Prinja 2020).</p>
          </Disclose>
          <h3>References</h3>
          <Refs ids={['sharma2023', 'prinja2016', 'chsi2020']} refs={REFS} />
        </section>
      ) : null}
    </>
  );
}

/* --------------------------------------------- the effect and its worth --- */

/** The effect as saved: its unit, whether fewer is better (chosen, or read from the words), and the threshold. */
const readEffect = (e, unit = '') => { const u = str(e.unit).trim() || unit; return { unit: u, fewer: e.better === 'fewer' ? true : e.better === 'more' ? false : guessFewer(u), wtp: num(e.wtp) > 0 ? num(e.wtp) : NaN }; };
/** The published thresholds are for a year in full health, and for nothing else. */
const ofHealth = (unit) => !unit || /qaly|daly|(quality|disability)-adjusted/i.test(unit);
const wrongWorth = (X) => (X.wtp === WTP_INDIA && !ofHealth(X.unit) ? { ok: false, text: `${rupees(WTP_INDIA)} is a threshold for one QALY, not for one ${single(X.unit)}. Give the sum that this is worth to the programme, or leave it empty.` } : null);
function EffectFields({ e, X, set, unit = 'QALYs' }) {
  const per = perUnit(X.unit, X.fewer);
  return (
    <>
      <div class="fields lead">
        <TextField label="Effect, counted in" value={str(e.unit)} placeholder={unit} onInput={(v) => set({ unit: v })} />
        <NumberField label={`Threshold: \u20b9 per ${per}`} value={str(e.wtp)} placeholder="Optional" error={bad(e.wtp, (x) => x > 0)} onInput={(v) => set({ wtp: v })} />
      </div>
      <Seg name="Which is better" value={X.fewer ? 'fewer' : 'more'} onChange={(v) => set({ better: v })} options={[{ value: 'more', label: 'More is better' }, { value: 'fewer', label: 'Fewer is better (cases, deaths, DALYs)' }]} />
      <Disclose title="Which threshold?">
        <div class="stack">
          <p>The most that one more unit of health may cost. India has not adopted an official figure (December 2026), so name the one you use, and its year.</p>
          <ul>
            <li><strong>One GDP per head, about {rupees(WTP_INDIA)} per QALY</strong>: the base that the national threshold study recommends, and up to 1.5 times that in some contexts (Department of Health Research, December 2026). The Indian reference case allows one GDP per head too (Sharma 2023).</li>
            <li><strong>{'\u20b9'}{'\u00a0'}2,12,307 per QALY</strong>: what people in six states would pay for a year in full health, or 1 to 1.52 times GDP per head (Chugh 2026).</li>
            <li><strong>30% of GDP per head</strong>: closer to what the same money would do elsewhere in the health system, and used for HPV vaccination in India (de Carvalho 2023).</li>
          </ul>
          {ofHealth(X.unit) ? <div class="btn-row"><button type="button" class="btn ghost small" onClick={() => set({ wtp: count(WTP_INDIA), ...(X.unit ? {} : { unit: 'QALYs' }) })}>Use {rupees(WTP_INDIA)}</button></div>
            : <p>All three are for a year in full health. Nobody has set one for one {single(X.unit)}: give the sum that it is worth to the programme.</p>}
        </div>
      </Disclose>
    </>
  );
}

/* ------------------------------------------------------ compare options --- */

const EXAMPLE = [['Usual care', '4200', '0.792'], ['SMS reminders', '4350', '0.796'], ['Home visits', '5300', '0.838'], ['Mobile clinic', '7900', '0.841'], ['Home visits and SMS', '5500', '0.836']].map(([name, cost, effect]) => ({ name, cost, effect }));
function OptionsPanel({ s, e, setPart }) {
  const X = readEffect(e), raw = rows(s.options, MOST_OPTIONS), shown = raw.length ? raw : [{}, {}], set = (patch) => setPart('options', { ...s, ...patch }), edit = (i, patch) => set({ options: shown.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
  const o = readOptions({ options: shown, unit: X.unit, fewer: X.fewer, wtp: X.wtp, people: str(s.people) }), f = frontier(o.options, o), ready = o.options.length > 1, base = o.options.find((x) => x.i === 0), best = bestAt(f, o.wtp), per = perUnit(o.unit, o.fewer), T = ready ? optionTable(f, o) : null;
  const two = ready && o.options.length === 2 && base ? { x: o.options[1], d: against(o.options[1], base, o.fewer), b: breakEven(o.options[1], base, o.fewer, o.wtp) } : null, D = (x) => effectNum(x, o.d);
  const head = !ready ? '' : two ? { equal: 'No difference in effect', better: `${two.x.name}: better, and no dearer`, worse: `${two.x.name}: worse, and no cheaper`, dearer: `${rupees(two.d.icer)} per ${per}`, cheaper: `${rupees(two.d.icer)} saved for each ${single(o.unit || 'units of effect')} ${o.fewer ? 'more' : 'lost'}` }[two.d.where] : best ? best.name : `${count(f.hull.length)} of ${count(o.options.length)} options are worth having`;
  const label = ready ? `Cost-effectiveness plane. ${f.rows.map((x) => `${x.name}: cost ${rupees(x.cost)}, effect ${D(x.effect)}`).join('; ')}. On the frontier: ${f.hull.map((x) => x.name).join(', ')}.` : '';
  return (
    <>
      <section class="panel stack" aria-labelledby="op-h">
        <h2 id="op-h">The effect</h2>
        <EffectFields e={e} X={X} set={(patch) => setPart('effect', { ...e, ...patch })} />
      </section>
      <section class="panel stack" aria-labelledby="oo-h">
        <div><h2 id="oo-h">The options</h2><p class="small flush">Mean cost and mean effect for one person, over the same time for every option.</p></div>
        {shown.map((x, i) => (
          <div class="stack" key={i} style="gap:10px">
            <div class="fields lead">
              <TextField label={i ? `Option ${i + 1}` : 'Current practice'} value={str(x.name)} placeholder={i ? 'Home visits' : 'Usual care'} onInput={(v) => edit(i, { name: v })} />
              <NumberField label={'Cost (\u20b9)'} value={str(x.cost)} error={bad(x.cost, Number.isFinite)} onInput={(v) => edit(i, { cost: v })} />
              <NumberField label={cap(X.unit || 'Effect')} value={str(x.effect)} error={bad(x.effect, Number.isFinite)} onInput={(v) => edit(i, { effect: v })} />
            </div>
            {i > 1 ? <div class="btn-row"><button type="button" class="btn ghost small" onClick={() => set({ options: shown.filter((_, k) => k !== i) })}>Remove {has(x.name) ? inner(str(x.name)) : `option ${i + 1}`}</button></div> : null}
          </div>
        ))}
        <div class="fields"><NumberField label="People who would get it in a year" value={str(s.people)} placeholder="Optional" error={bad(s.people, (x) => x > 0)} onInput={(v) => set({ people: v })} /></div>
        <div class="btn-row">
          {shown.length < MOST_OPTIONS ? <button type="button" class="btn ghost small" onClick={() => set({ options: [...shown, { name: '', cost: '', effect: '' }] })}>Add an option</button> : null}
          {o.options.length ? null : <button type="button" class="btn ghost small" onClick={() => { setPart('options', { ...s, options: EXAMPLE }, { effect: { ...e, unit: 'QALYs', wtp: count(WTP_INDIA) } }); }}>Fill in an example (made-up numbers)</button>}
        </div>
      </section>
      {ready ? (
        <section class="panel stack result-panel" aria-labelledby="or-h" aria-live="polite">
          <div>
            <h2 id="or-h" style="margin-bottom:6px">{head}</h2>
            <p class="verdict-line mono">{best ? `${two ? `${best.name} is best` : 'Best'} at ${rupees(o.wtp)} per ${per}` : 'Give a threshold to see which is best'}</p>
          </div>
          {wrongWorth(X) ? <Checks items={[wrongWorth(X)]} /> : null}
          {two && o.wtp > 0 && two.d.de > 0 ? <Stats items={[[`Most that ${inner(two.x.name)} may cost`, rupees(two.b.cost)], ...(two.d.dc > 0 ? [[`Least extra effect it needs`, effectNum(two.b.effect)]] : [])]} /> : null}
          <SvgFigure file="cost-effectiveness-plane" svg={planeSvg(f, o)} narrow={planeSvg(f, o, 320)} label={label} />
          <p class="small flush">Right is better, down is cheaper. The line is the frontier: the options on it (filled) are each worth having at some threshold.</p>
          <DataTable wrap="all" caption="Options in the order of their effect" columns={T.columns} numeric={T.columns.map((_, i) => i).filter((i) => i > 0 && i !== 5)} rows={T.rows} note={f.hull.length > 2 ? 'Each ratio compares an option with the one before it on the frontier, not with current practice.' : undefined} />
          {o.people > 0 && base ? <DataTable wrap caption={`For ${count(o.people)} people a year, compared with ${inner(base.name)}`} columns={['Option', 'Extra cost', cap(gains(o.unit, o.fewer))]} numeric={[1, 2]} rows={o.options.filter((x) => x.i !== 0).map((x) => { const d = against(x, base, o.fewer); return [x.name, rupees(o.people * d.dc), effectNum(o.people * d.de)]; })} note="An option can be cost-effective and still cost more than the district has." /> : null}
          <Report text={optionText(f, o)} />
          <Disclose title="How this is worked out">
            <p>The options are put in the order of their effect. One is <strong>dominated</strong> when another costs no more and does no less. It is ruled out by <strong>extended dominance</strong> when a mix of two others would do more for the same money. Each option that is left is compared with the one before it: extra cost divided by extra effect. The net benefit is the extra effect times the threshold, less the extra cost, against current practice; the best option has the highest (Paulden 2020).</p>
          </Disclose>
          <h3>References</h3>
          <Refs ids={['paulden2020', 'dhrArise2026', 'sharma2023', 'chugh2026', 'deCarvalho2023']} refs={REFS} />
        </section>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------ data of a trial --- */

const named = (ds, re, ok) => ds?.columns.find((c) => re.test(c.name) && ok(c))?.name || null;
const isOld = /usual|control|standard|placebo|current|routine|^no\b|^0$/i;

function DataTrial({ e, setPart }) {
  const ds = useDataset(), [picked, setPicked] = useState({}), set = (patch) => setPicked({ ...picked, ...patch });
  const two = (c) => !c.numeric && c.levels.length === 2, use = (k, re, ok) => { const c = col(ds, picked[k]); return c && ok(c) ? picked[k] : named(ds, re, ok); };
  const g = ds ? use('g', /arm|group|alloc|treat/i, (c) => c.levels.length >= 2 && c.levels.length <= 6) : null, cost = ds ? use('cost', /cost|expend|rupee|inr/i, (c) => c.numeric) : null, effect = ds ? use('effect', /qaly|daly|effect|utility/i, (c) => c.numeric || two(c)) : null;
  const G = col(ds, g), E = col(ds, effect), levels = G ? G.levels.map(String) : [], old = levels.includes(picked.old) ? picked.old : levels.find((l) => isOld.test(l)) ?? levels[levels.length - 1], fresh = levels.includes(picked.fresh) && picked.fresh !== old ? picked.fresh : levels.find((l) => l !== old);
  const yes = E && two(E) ? (E.levels.includes(picked.level) ? picked.level : E.levels.find((l) => /^(yes|y|1|true|cured|controlled|detected)$/i.test(l)) ?? E.levels[1]) : null, guess = /qaly/i.test(effect || '') ? 'QALYs' : /daly/i.test(effect || '') ? 'DALYs' : '', X = readEffect(e, guess);
  const data = useMemo(() => {
    if (!ds || !G || !col(ds, cost) || !E || !fresh) return null;
    const C = col(ds, cost), arm = (l) => ({ c: [], e: [] }), a = arm(), b = arm(); let total = 0;
    for (let i = 0; i < ds.n; i++) {
      const l = String(G.raw[i]).trim(), to = l === fresh ? a : l === old ? b : null; if (!to) continue;
      total += 1; const c = C.numbers[i], v = yes !== null ? (isMissing(E.raw[i]) ? null : String(E.raw[i]).trim() === yes ? 1 : 0) : E.numbers[i];
      if (Number.isFinite(c) && Number.isFinite(v) && c !== null && v !== null) { to.c.push(c); to.e.push(v); }
    }
    return { a, b, total, left: total - a.c.length - b.c.length };
  }, [ds, g, cost, effect, fresh, old, yes]);
  const boot = useMemo(() => (data && data.a.c.length > 1 && data.b.c.length > 1 ? bootstrapCE(data.a, data.b, { fewer: X.fewer, times: ds.n > 5000 ? 500 : 2000 }) : null), [data, X.fewer]);
  const picks = !ds ? needData : (
    <section class="panel stack" aria-labelledby="tc-h">
      <h2 id="tc-h">The columns</h2>
      <div class="fields">
        <ColumnSelect ds={ds} label="Group" value={g} onChange={(v) => set({ g: v, old: null, fresh: null })} kind="group" maxLevels={6} />
        <ColumnSelect ds={ds} label={'Cost of each person (\u20b9)'} value={cost} onChange={(v) => set({ cost: v })} kind="numeric" />
        <EffectColumn ds={ds} value={effect} ok={(c) => c.numeric || two(c)} exclude={[g, cost]} onChange={(v) => set({ effect: v, level: null })} />
        {yes !== null ? <SelectField label="What counts as the effect" value={yes} onChange={(v) => set({ level: v })} options={E.levels.map((l) => ({ value: l, label: l }))} /> : null}
        {levels.length > 1 ? <SelectField label="New" value={fresh} onChange={(v) => set({ fresh: v, ...(v === old ? { old: fresh } : { old }) })} options={levels.map((l) => ({ value: l, label: l }))} /> : null}
        {levels.length > 1 ? <SelectField label="Compared with" value={old} onChange={(v) => set({ old: v, ...(v === fresh ? { fresh: old } : { fresh }) })} options={levels.map((l) => ({ value: l, label: l }))} /> : null}
      </div>
      <EffectFields e={e} X={X} unit={guess || 'QALYs'} set={(patch) => setPart('effect', { ...e, ...patch })} />
    </section>
  );
  const enough = data && data.a.c.length > 1 && data.b.c.length > 1;
  return (
    <>
      <DataPanel examples={[{ label: 'Load an example trial', csv: exampleCostCsv, source: 'example-cost' }]} />
      {picks}
      {enough ? <TrialResult r={trialCE(data.a, data.b, { fewer: X.fewer })} X={X} names={{ a: fresh, b: old }} boot={boot} left={data.left} total={data.total} code={{ kind: 'costeff', g, gNumeric: G.numeric, levels: [fresh, old], cost, effect, level: yes, fewer: X.fewer, wtp: X.wtp }} /> : data ? <Callout kind="warn" mark="Check">Each group needs at least two people with a cost and an effect.</Callout> : null}
    </>
  );
}
/** Pick the effect: a column of numbers, or one with two values. */
function EffectColumn({ ds, value, ok, exclude, onChange }) {
  const xs = ds.columns.filter((c) => ok(c) && !exclude.includes(c.name));
  return <SelectField label="Effect in each person" value={value || ''} onChange={(v) => onChange(v || null)} options={[...(value ? [] : [{ value: '', label: 'Choose a column' }]), ...xs.map((c) => ({ value: c.name, label: c.numeric ? c.name : `${c.name} (${c.levels.join(' or ')})` }))]} />;
}

const ARM = { n: 'People', mc: 'Mean cost (\u20b9)', sc: 'SD of the cost', me: 'Mean effect', se: 'SD of the effect' };
function TableTrial({ s, e, setPart }) {
  const X = readEffect(e), set = (k, patch) => setPart('table', { ...s, [k]: { ...obj(s[k]), ...patch } }), arms = ['a', 'b'].map((k) => { const x = obj(s[k]); return { k, x, name: str(x.name).trim() || (k === 'a' ? 'New' : 'Old'), v: Object.fromEntries(Object.keys(ARM).map((q) => [q, num(x[q])])) }; });
  const r = has(s.r) ? num(s.r) : 0, okR = r >= -1 && r <= 1, whole = (v) => Number.isInteger(v.n) && v.n > 1 && Number.isFinite(v.mc) && v.sc >= 0 && Number.isFinite(v.me) && v.se >= 0, ready = okR && arms.every((a) => whole(a.v)) && arms.some((a) => a.v.sc > 0 || a.v.se > 0);
  const errs = (q) => (v) => (q === 'n' ? bad(v, (x) => Number.isInteger(x) && x > 1, 'A whole number from 2') : bad(v, q === 'sc' || q === 'se' ? (x) => x >= 0 : Number.isFinite));
  return (
    <>
      <section class="panel stack" aria-labelledby="tt-h">
        <div><h2 id="tt-h">The numbers of the table</h2><p class="small flush">For one person in each group, as a paper prints them.</p></div>
        {arms.map(({ k, x }) => (
          <div class="stack" key={k} style="gap:10px">
            <TextField label={k === 'a' ? 'New' : 'Compared with'} value={str(x.name)} placeholder={k === 'a' ? 'Home visits' : 'Usual care'} onInput={(v) => set(k, { name: v })} />
            <div class="fields nums">{Object.entries(ARM).map(([q, l]) => <NumberField label={l} value={str(x[q])} inputMode={q === 'n' ? 'numeric' : 'decimal'} error={errs(q)(x[q])} onInput={(v) => set(k, { [q]: v })} />)}</div>
          </div>
        ))}
        <div class="fields"><NumberField label="Correlation of cost and effect" value={str(s.r)} placeholder="0" error={okR ? undefined : 'Enter \u22121 to 1'} hint="Papers seldom give it. Try \u22120.5 and 0.5 and see whether the answer stays." onInput={(v) => setPart('table', { ...s, r: v })} /></div>
        <EffectFields e={e} X={X} set={(patch) => setPart('effect', { ...e, ...patch })} />
      </section>
      {ready ? <TrialResult r={trialCE(fromSummary({ ...arms[0].v, r }), fromSummary({ ...arms[1].v, r }), { fewer: X.fewer })} X={X} names={{ a: arms[0].name, b: arms[1].name }} /> : null}
    </>
  );
}

function TrialResult({ r, X, names, boot = null, left = 0, total = 0, code }) {
  const w = { ...names, unit: X.unit, wtp: X.wtp, boot }, per = perUnit(X.unit, X.fewer), n = X.wtp > 0 ? r.net(X.wtp) : null, top = ceacTop(r, X.wtp), T = trialTables(r, w), where = r.de > 0 ? (r.dc <= 0 ? 'better' : 'dearer') : r.dc >= 0 ? 'worse' : 'cheaper';
  const head = { better: `${cap(names.a)}: better, and no dearer`, worse: `${cap(names.a)}: worse, and no cheaper`, dearer: `${rupees(r.icer)} per ${per}`, cheaper: `${rupees(r.icer)} saved for each ${single(X.unit || 'units of effect')} ${X.fewer ? 'more' : 'lost'}` }[where];
  return (
    <section class="panel stack result-panel" aria-labelledby="tr-h" aria-live="polite">
      <div>
        <h2 id="tr-h" style="margin-bottom:6px">{head}</h2>
        <p class="verdict-line mono">{n ? `${cap(percent(n.p))} likely to be cost-effective at ${rupees(X.wtp)}` : where === 'dearer' && r.limits ? `95% CI ${ratioCI(r)}` : 'Give a threshold for the net benefit'}</p>
      </div>
      <Checks items={[wrongWorth(X), ...trialChecks(r, { left, total, boot, wtp: X.wtp })]} />
      <DataTable wrap caption="Means of the groups" columns={T.means.columns} numeric={[1, 2]} rows={T.means.rows} />
      <DataTable wrap="all" caption={`${cap(names.a)} compared with ${inner(names.b)}`} columns={T.diff.columns} numeric={[1]} rows={T.diff.rows} />
      {where === 'dearer' && !r.limits ? <p class="small flush">The ratio has no finite interval, because the difference in effect could be zero. The net benefit always has one: report that.</p> : null}
      <h3>The uncertainty as pictures</h3>
      <SvgFigure file="trial-plane" svg={trialSvg(r, w)} narrow={trialSvg(r, w, 320)} label={`Cost-effectiveness plane: extra effect ${effectNum((X.fewer ? -1 : 1) * r.de)} ${X.unit}, extra cost ${rupees(r.dc)} per person.${boot ? ` Bootstrap samples: ${QUARTERS.map(([k, t]) => `${inner(t)} ${percent(boot.quarters[k])}`).join('; ')}.` : ''}`} />
      <p class="small flush">{boot ? 'Each dot is a bootstrap sample; the dashed line holds 95% of what is likely.' : 'The dashed line holds 95% of what is likely.'}{X.wtp > 0 ? ' Below the straight line, the threshold, the new option is worth its cost.' : ''}</p>
      {boot ? <DataTable wrap caption="Where the bootstrap samples lie" columns={['Compared with ' + inner(names.b), 'Share']} numeric={[1]} rows={QUARTERS.map(([k, t]) => [t, percent(boot.quarters[k])])} /> : null}
      <SvgFigure file="acceptability-curve" svg={ceacSvg(r, { ...w, top })} narrow={ceacSvg(r, { ...w, top }, 320)} label={`Cost-effectiveness acceptability curve${n ? `: ${percent(n.p)} at ${rupees(X.wtp)}` : ''}.`} />
      <p class="small flush">How likely it is that the new option is worth its cost, at every threshold.</p>
      <Report label="For your methods: cost-effectiveness" text={trialMethod({ ...w, fewer: X.fewer })} />
      <Report text={trialText(r, w)} />
      {code ? <CodeExport spec={code} /> : null}
      <Disclose title="How this is worked out">
        <p>At a threshold, the effect of each person is worth a sum of money; that sum less the cost is the person's net benefit. The groups are compared by Welch's t-test on the net benefit, which allows for the correlation of cost and effect. The interval of the ratio holds every threshold at which the net benefit does not differ from zero (Fieller's method, Willan 1996). With the bootstrap, it was the most accurate of four methods (Polsky 1997).</p>
        <p>This compares groups that were formed at random. In an observational study, or when utilities differ at the start, adjust with regression first.</p>
      </Disclose>
      <h3>References</h3>
      <Refs ids={['willan1996', 'polsky1997', 'fenwick2005', ...(boot ? ['briggs1997'] : []), 'dhrArise2026', 'sharma2023', 'chugh2026', 'deCarvalho2023']} refs={REFS} />
    </section>
  );
}

function TrialPanel({ P, setPart }) {
  const s = obj(P.table), from = s.from === 'table' ? 'table' : 'data', e = obj(P.effect);
  return (
    <>
      <div><Seg name="Where the numbers come from" value={from} onChange={(v) => setPart('table', { ...s, from: v })} options={[{ value: 'data', label: 'From the data of the people' }, { value: 'table', label: 'From a table in a paper' }]} /></div>
      {from === 'data' ? <DataTrial e={e} setPart={setPart} /> : <TableTrial s={s} e={e} setPart={setPart} />}
    </>
  );
}

/* ---------------------------------------------------- DALYs and QALYs --- */

const LIVED = LOSS.map(([value, ages, y]) => ({ value, label: `${ages}: ${fixed(y, 2)} years` }));
function WeightSelect({ value, onChange }) {
  const id = useId('dw');
  return (
    <Field label="State of health (GBD weights)" id={id}>
      <select id={id} value={value} onChange={(ev) => onChange(ev.currentTarget.value)}>
        <option value="">Type the weight</option>
        {WEIGHTS.map(([g, xs]) => <optgroup label={g}>{xs.map(([v, name, w]) => <option value={v}>{name}: {fixed(w, 3)}</option>)}</optgroup>)}
      </select>
    </Field>
  );
}
function BurdenCard({ x, i, b, set, remove, only }) {
  const age = LOSS.some(([k]) => k === x.age) ? x.age : '', state = weightOf(str(x.state)) ? str(x.state) : '', yr = (v) => bad(v, (n) => n >= 0 && n <= 120, 'Enter 0 to 120');
  return (
    <div class="stack">
      <TextField long label="Group" value={str(x.name)} placeholder="Children under 5" onInput={(v) => set({ name: v })} />
      <h3>Deaths</h3>
      <div class="fields lead">
        <SelectField label="Age at death (WHO standard)" value={age} onChange={(v) => { const l = LOSS.find(([k]) => k === v); set(l ? { age: v, life: String(l[2]) } : { age: '' }); }} options={[{ value: '', label: 'Type the years' }, ...LIVED]} />
        <NumberField label="Deaths" value={str(x.deaths)} placeholder="0" error={bad(x.deaths)} onInput={(v) => set({ deaths: v })} />
        <NumberField label="Years lost with each" value={str(x.life)} error={yr(x.life)} onInput={(v) => set({ life: v, age: '' })} />
        {b.aged ? <NumberField label="Age at death" value={str(x.diedAt)} error={yr(x.diedAt)} onInput={(v) => set({ diedAt: v })} /> : null}
      </div>
      <h3>Illness</h3>
      <div class="fields lead">
        <WeightSelect value={state} onChange={(v) => { const w = weightOf(v); set(w ? { state: v, weight: String(w.w) } : { state: '' }); }} />
        <NumberField label={b.now ? 'People ill now' : 'New cases'} value={str(x.cases)} placeholder="0" error={bad(x.cases)} onInput={(v) => set({ cases: v })} />
        <NumberField label="Disability weight" value={str(x.weight)} placeholder="0 to 1" error={bad(x.weight, (n) => n >= 0 && n <= 1, 'Enter 0 to 1')} onInput={(v) => set({ weight: v, state: '' })} />
        {b.now ? null : <NumberField label="Years with it" value={str(x.years)} error={yr(x.years)} onInput={(v) => set({ years: v })} />}
        {b.aged && !b.now ? <NumberField label="Age at onset" value={str(x.fellAt)} error={yr(x.fellAt)} onInput={(v) => set({ fellAt: v })} /> : null}
      </div>
      {b.now ? null : <p class="small flush">Two weeks of illness are {fixed(14 / 365.25, 3)} years, and a month is {fixed(1 / 12, 3)}.</p>}
      {only ? null : <div class="btn-row"><button type="button" class="btn ghost small" onClick={remove}>Remove {has(x.name) ? inner(str(x.name)) : `group ${i + 1}`}</button></div>}
    </div>
  );
}
function BurdenPanel({ s, setPart }) {
  const raw = rows(s.rows, MOST_GROUPS), shown = raw.length ? raw : [{}], b = readBurden({ ...s, rows: shown }), t = dalyTotals(b), set = (patch) => setPart('burden', { ...s, ...patch }), [added, setAdded] = useState(0), T = dalyTable(t), wrong = t.rows.filter((x) => !x.ok), what = str(s.what).trim();
  const checks = [wrong.length ? { ok: false, text: `Not counted, because a number is missing or wrong: ${andList(wrong.map((x) => x.name))}.` } : null, b.method !== 'gbd' && shown.some((x) => has(x.age)) ? { ok: null, text: 'The WHO standard is meant for years without a discount or weights. Say that you added them.' } : null, t.rows.some((x) => x.ok && x.deaths > 0 && !(x.life > 0)) ? { ok: false, text: 'There are deaths without years lost: choose the age at death, or type the years.' } : null, !b.now && t.rows.some((x) => x.ok && x.cases > 0 && !(x.years > 0 && x.weight > 0)) ? { ok: false, text: 'There are cases without a weight or a length of illness, which count as nothing.' } : null];
  return (
    <>
      <section class="panel stack" aria-labelledby="da-h">
        <h2 id="da-h">The disease</h2>
        <div class="fields">
          <TextField label="Disease" value={str(s.what)} placeholder="Diarrhoea" onInput={(v) => set({ what: v })} />
          <NumberField label="Population" value={str(s.people)} placeholder="Optional" error={bad(s.people, (x) => x > 0)} onInput={(v) => set({ people: v })} />
        </div>
        <Seg wide label="Count the years" value={b.method} onChange={(v) => set({ method: v })} options={DALY_METHODS.map(([value, , r, aged]) => ({ value, label: aged ? '3% and age weights' : r ? 'With 3% a year' : 'Whole, as the GBD does' }))} />
        <p class="small flush">{b.method === 'gbd' ? 'For the burden of disease: every year counts the same, as in the Global Burden of Disease study since 2010 and at WHO.' : b.method === 'disc' ? 'For cost-effectiveness: years after the first are worth 3% less each year, as the Indian reference case asks.' : 'Only to compare with work from before 2010, when a year at the age of 25 counted most.'}</p>
        <Tick label="Count the people who are ill now, each for one year (prevalence)" checked={b.now} onChange={(v) => set({ now: v })} />
      </section>
      <section class="panel stack" aria-labelledby="dg-h">
        <div><h2 id="dg-h">Groups</h2><p class="small flush">One group for each age, or for each stage of the disease. For the DALYs that a programme averts, enter the deaths and cases that it prevents.</p></div>
        {shown.map((x, i) => <Disclose key={`${i}-${shown.length}`} title={`${t.rows[i].name}: ${t.rows[i].ok ? `${years(t.rows[i].daly)} DALYs` : 'to finish'}`} open={i === added}><BurdenCard x={x} i={i} b={b} only={shown.length === 1} set={(patch) => set({ rows: shown.map((y, k) => (k === i ? { ...y, ...patch } : y)) })} remove={() => { set({ rows: shown.filter((_, k) => k !== i) }); setAdded(null); }} /></Disclose>)}
        {shown.length < MOST_GROUPS ? <div class="btn-row"><button type="button" class="btn ghost small" onClick={() => { set({ rows: [...shown, {}] }); setAdded(shown.length); }}>Add a group</button></div> : null}
      </section>
      {t.daly > 0 || wrong.length ? (
        <section class="panel stack result-panel" aria-labelledby="dr-h" aria-live="polite">
          <div>
            <h2 id="dr-h" style="margin-bottom:6px">{years(t.daly)} DALYs</h2>
            <p class="verdict-line mono">{years(t.yll)} YLL + {years(t.yld)} YLD{Number.isFinite(t.rate) ? `; ${years(t.rate)} per 1,00,000` : ''}</p>
          </div>
          <Checks items={checks} />
          {t.daly > 0 ? <><SvgFigure file="dalys" svg={dalySvg(t)} narrow={dalySvg(t, 320)} label={`DALYs by group: ${t.rows.filter((x) => x.ok).map((x) => `${x.name} ${years(x.yll)} YLL and ${years(x.yld)} YLD`).join('; ')}.`} />
            <DataTable wrap caption={`Years of healthy life lost${what ? `: ${inner(what)}` : ''}`} columns={T.columns} numeric={[1, 2, 3, 4, 5]} rows={T.rows} note="YLL: years of life lost. YLD: years lived with disability." />
            <Report text={dalyText(b, t, what)} /></> : null}
          <Disclose title="How this is worked out">
            <p>DALYs = YLL + YLD. YLL are the deaths times the years that each could still have lived. YLD are the cases times the disability weight (0 is full health, 1 is as bad as death) times the years with the disease; or, counted by prevalence, the people who are ill now times the weight (Devleesschauwer 2014).</p>
            {b.aged ? <p>With a discount r and age weights, a year at the age x counts as 0.1658 {'\u00d7'} x {'\u00d7'} e<sup>{'\u2212'}0.04x</sup>, and is discounted at r = 0.03 from the age at death or at the start of the illness.</p> : b.r ? <p>With a discount r, L years count as (1 {'\u2212'} e<sup>{'\u2212'}rL</sup>) / r, here with r = 0.03: 60 years count as {fixed(yearsLost(60, { r: 0.03 }), 1)}.</p> : null}
            {b.method === 'disc' ? <p>The Indian reference case prefers QALYs. It allows DALYs, with the weights of the GBD, where the EQ-5D cannot be asked, as in children under 4, and to set priorities within the same diseases of childhood (Sharma 2023).</p> : null}
            <p>The WHO standard gives every death at one age the same loss, for men and women and in every country: 92.65 years for a newborn (WHO 2026). A national life table gives less: in Nepal 27% less for men and 21% less for women than the standard of the GBD (Tonnelier 2026). For a local question, type the years from the life tables of the Sample Registration System, and say which table you used.</p>
            <p>The weights are those of the 2013 study (Salomon 2015, as printed by Nomura 2021), and of 2010 where it says so (Salomon 2012). WHO uses its own weights for vision, hearing, infertility, dementia, intellectual disability and low back pain (WHO 2026).</p>
          </Disclose>
          <h3>References</h3>
          <Refs ids={['devleesschauwer2014a', 'devleesschauwer2014b', 'murray2012', 'whoGhe2026', 'salomon2015', 'nomura2021', 'salomon2012', 'tonnelier2026', ...(b.method === 'disc' ? ['sharma2023'] : [])]} refs={REFS} />
        </section>
      ) : null}
    </>
  );
}

function QalyPanel({ s, setPart }) {
  const q = readUtilities(s), names = { a: str(s.nameA).trim() || 'New', b: str(s.nameB).trim() || 'Old' }, set = (k) => (v) => setPart('qaly', { ...s, [k]: v }), ready = Number.isFinite(q.qa) && Number.isFinite(q.qb), d = q.qa - q.qb, gap = ready ? q.a[0] - q.b[0] : 0;
  return (
    <>
      <section class="panel stack" aria-labelledby="qa-h">
        <div><h2 id="qa-h">Utilities over time</h2><p class="small flush">The mean utility of each group at every visit: 1 is full health, 0 is as bad as death.</p></div>
        <TextField long label="Months of the visits" value={str(s.months)} placeholder="0 6 12" error={q.errors.months || undefined} onInput={set('months')} />
        <div class="fields"><TextField label="New" value={str(s.nameA)} placeholder="Home visits" onInput={set('nameA')} /><TextField label={`Utilities: ${inner(names.a)}`} value={str(s.a)} placeholder="0.61 0.74 0.80" error={q.errors.a || undefined} onInput={set('a')} /></div>
        <div class="fields"><TextField label="Compared with" value={str(s.nameB)} placeholder="Usual care" onInput={set('nameB')} /><TextField label={`Utilities: ${inner(names.b)}`} value={str(s.b)} placeholder="0.62 0.68 0.70" error={q.errors.b || undefined} onInput={set('b')} /></div>
        <div class="fields nums"><NumberField label="Discount rate, %" value={str(s.rate)} placeholder="3" error={bad(s.rate, (x) => x >= 0 && x <= 15, 'Enter 0 to 15')} onInput={set('rate')} /></div>
        {ready ? null : <div class="btn-row"><button type="button" class="btn ghost small" onClick={() => setPart('qaly', { ...s, nameA: 'Home visits', nameB: 'Usual care', months: '0 6 12 24', a: '0.61 0.74 0.80 0.82', b: '0.61 0.68 0.70 0.71' })}>Fill in an example (made-up numbers)</button></div>}
      </section>
      {ready ? (
        <section class="panel stack result-panel" aria-labelledby="qr-h" aria-live="polite">
          <div>
            <h2 id="qr-h" style="margin-bottom:6px">{fixed(Math.abs(d), 3)} QALYs {d >= 0 ? 'gained' : 'lost'}</h2>
            <p class="verdict-line mono">{fixed(q.qa, 3)} against {fixed(q.qb, 3)} per person</p>
          </div>
          <Checks items={[Math.abs(gap) >= 0.005 ? { ok: false, text: `The groups begin ${fixed(Math.abs(gap), 3)} apart. Do not report this difference as it is: adjust for the utility at the start, with a regression on the data of the people (Manca 2005).` } : { ok: true, text: 'The groups begin at the same utility.' }]} />
          <SvgFigure file="utilities" svg={utilitySvg(q, names)} narrow={utilitySvg(q, names, 320)} label={`Mean utility by month: ${names.a} ${q.a.map((u, i) => `${q.months[i]}: ${u}`).join(', ')}; ${names.b} ${q.b.map((u, i) => `${q.months[i]}: ${u}`).join(', ')}.`} />
          <p class="small flush">The grey area between the lines is the difference in QALYs, before the discount.</p>
          <Report text={qalyText(q, names)} />
        </section>
      ) : null}
      <section class="panel stack" aria-labelledby="qn-h">
        <h2 id="qn-h">Utilities in India</h2>
        <p class="flush">Ask with the EQ-5D-5L, and turn the answers into utilities with the value set of India, which runs from {'\u2212'}0.923 to 1 (Jyani 2022). Its table is in the article. The value set of another country gives other utilities.</p>
        <Disclose title="Utilities of the general population, by age"><DataTable wrap caption="Mean EQ-5D-5L utility in five states of India" columns={['Age in years', 'Men', 'Women']} numeric={[1, 2]} rows={NORMS.ages.map((a, i) => [a, fixed(NORMS.men[i], 3), fixed(NORMS.women[i], 3)])} note="2,370 men and 1,178 women (Jyani 2023)." /></Disclose>
        <h3>References</h3>
        <Refs ids={['jyani2022', 'jyani2023', 'manca2005', 'sharma2023']} refs={REFS} />
      </section>
    </>
  );
}

/* ---------------------------------------------------------------- page --- */

const STEPS = [
  ['reporting', { tab: 'checklist', list: 'cheers' }, 'CHEERS 2022 checklist', 'What the report of an economic evaluation must have'],
  ['trials', { tab: 'intervention' }, 'Trials and operational research', 'Plan the trial that the costs and effects come from'],
  ['literature', { tab: 'search' }, 'Literature', 'Find the effects, utilities and prices of others'],
  ['results-text', { tab: 'mine' }, 'My results', 'Every table and sentence that you added, as one Word file'],
];

export default function EconomicsTool({ preset, config, modules }) {
  const [tab, setTab] = useState(() => pick(preset, 'economics', 'tab', 'cost')), [plan, update] = usePlan(config?.id || 'research'), P = obj(plan.economics), y = P.count === 'qaly' ? 'qaly' : 'burden';
  const setPart = (k, v, more = {}) => update({ economics: { ...P, [k]: v, ...more } }), key = tab === 'trial' ? 'table' : tab === 'years' ? y : tab, used = { cost: 'the costs', options: 'the options', table: 'the numbers of the table', burden: 'the groups', qaly: 'the utilities' }[key], own = obj(P[key]);
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }, { label: 'Analyse' }]} title="Costs and Cost-Effectiveness"
        lede="What a service costs, which option gives the most health for the money, and the DALYs and QALYs to count it in, by the Indian reference case." />
      <div class="stack">
        <div><Seg wide name="What to work out" value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'cost' ? <CostPanel s={obj(P.cost)} setPart={setPart} /> : tab === 'options' ? <OptionsPanel s={obj(P.options)} e={obj(P.effect)} setPart={setPart} /> : tab === 'trial' ? <TrialPanel P={P} setPart={setPart} /> : (
          <>
            <div><Seg name="Which measure" value={y} onChange={(v) => update({ economics: { ...P, count: v } })} options={[{ value: 'burden', label: 'DALYs: healthy life lost' }, { value: 'qaly', label: 'QALYs: healthy life gained' }]} /></div>
            {y === 'qaly' ? <QalyPanel s={obj(P.qaly)} setPart={setPart} /> : <BurdenPanel s={obj(P.burden)} setPart={setPart} />}
          </>
        )}
        {Object.keys(own).some((k) => k !== 'from') && (key !== 'table' || own.from === 'table') ? <Clear key={key} label={`Clear ${used}`} yes={`Yes, clear ${used}`} onClear={() => setPart(key, key === 'table' ? { from: 'table' } : {})} /> : null}
        <StepLinks modules={modules} title="Other steps" steps={STEPS} />
      </div>
    </div>
  );
}
