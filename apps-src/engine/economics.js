/* Health economics basics: the cost of a service, options side by side with their incremental ratios, costs and
 * effects from a trial, DALYs and QALYs. The choices follow the Indian Reference Case (Sharma 2023): the costs of the
 * health system and of patients, 3% a year for what lies beyond the first year (0% to 5% in the sensitivity
 * analysis), and one GDP per head as the threshold until India sets its own. Inside the calculations more effect is
 * always better: an effect of which fewer is better (cases, deaths, DALYs) enters with its sign changed. */
import { andList, count, fixed, inner, parseNumber, sig } from './format.js';
import { studentT } from './dist.js';
import { mulberry32 } from './random.js';
import { FONT, svgEsc, textWidth } from './svgtext.js';
import { ref } from './xlsx.js';

const str = (x) => (typeof x === 'string' ? x.trim() : typeof x === 'number' ? String(x) : ''), obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const list = (x) => (Array.isArray(x) ? x : []), sum = (xs) => xs.reduce((a, b) => a + b, 0), seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
/** A number as typed, with a rupee sign or not; NaN when it is none, or beyond any budget. */
const numOf = (v) => { const x = parseNumber(str(v).replace(/^([-\u2212]?)\s*(\u20b9|Rs\.?)\s*/i, '$1')); return Math.abs(x) <= 1e13 ? x : NaN; };
const signed = (x, t) => `${x < 0 && /[1-9]/.test(t) ? '\u2212' : ''}\u20b9\u00a0${t}`;
/** Rupees in whole numbers, with paise below a hundred unless `whole`. */
export const rupees = (x, whole = false) => { if (!Number.isFinite(x)) return '\u2014'; const a = Math.abs(x); return signed(x, whole || a >= 99.995 || Math.abs(a - Math.round(a)) < 0.005 ? count(a) : fixed(a, 2)); };
/** Rupees with paise below a thousand, for the cost of one person. */
export const paise = (x) => (Number.isFinite(x) && Math.abs(x) < 999.995 && Math.abs(x) >= 99.995 ? signed(x, fixed(Math.abs(x), 2)) : rupees(x));
/** An effect: to a fixed number of decimals, or with three figures. */
export const effectNum = (x, d) => { if (!Number.isFinite(x)) return '\u2014'; const a = Math.abs(x), t = d === undefined ? (a >= 1000 ? count(a) : sig(a, 3)) : a >= 1000 ? count(a) : fixed(a, d); return `${x < 0 && /[1-9]/.test(t) ? '\u2212' : ''}${t}`; };
/** The decimals that show a number with three figures. */
const placesFor = (x) => (x ? Math.min(6, Math.max(0, 2 - Math.floor(Math.log10(Math.abs(x))))) : 2);
const Cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ------------------------------------------------- time and money --- */

/** What one rupee a year for n years is worth when the item is bought: [1 - (1 + r)^-n] / r. */
export const annuity = (r, n) => (r > 0 ? (1 - (1 + r) ** -n) / r : n);
/** The value today of amounts for year 1, year 2, ...; nothing is taken off in the first year. */
export const presentValue = (amounts, r) => sum(amounts.map((x, t) => x / (1 + r) ** t));

/* ------------------------------------------------- cost of a service --- */

/** [id, name, what belongs there]. The cost of 'supply' and 'patient' rises with every person served. */
export const COST_KINDS = [
  ['staff', 'Staff time', 'Months of pay, and the share of time spent on this service'], ['supply', 'Drugs, kits and supplies', 'What every person uses up'], ['capital', 'Equipment and buildings', 'What lasts longer than a year, training too'],
  ['overhead', 'Overheads', 'Electricity, water, rent, transport, administration'], ['patient', 'Paid by patients', 'Fares, food, medicines and tests from outside'],
];
/* First drafts: the items such a service usually needs, without prices. */
const DRAFTS = {
  clinic: [['staff', 'Medical officer|Nurses|Pharmacist|Laboratory technician|Support staff'], ['supply', 'Medicines|Gloves, syringes and other consumables|Laboratory reagents'], ['capital', 'Building|Equipment|Furniture'], ['overhead', 'Electricity and water|Cleaning and maintenance|Administration'], ['patient', 'Fares|Medicines and tests from outside']],
  camp: [['staff', 'Medical officer|Nurse or ANM|Laboratory technician|Driver'], ['supply', 'Test kits|Lancets, gloves and swabs|Medicines given|Forms and printing'], ['capital', 'Testing equipment|Training'], ['overhead', 'Vehicle and fuel|Publicity|Supervision'], ['patient', 'Fares']],
  home: [['staff', 'Health workers|Supervisor|Payments to ASHAs'], ['supply', 'Materials for families|Forms and printing'], ['capital', 'Phones or tablets|Training'], ['overhead', 'Travel|Office rent and electricity|Phone and internet'], ['patient', 'Fares for referral']],
};
export const COST_STARTS = [['clinic', 'A clinic or ward'], ['camp', 'Screening or health camps'], ['home', 'Home visits']];
/** The lines of a first draft; staff and overheads are paid for twelve months. */
export const draftCosts = (id) => (DRAFTS[COST_STARTS.some(([k]) => k === id) ? id : 'clinic']).flatMap(([kind, names]) => names.split('|').map((name) => ({ kind, name, qty: ['staff', 'overhead'].includes(kind) ? '12' : kind === 'capital' ? '1' : '', price: '', share: '100', ...(kind === 'capital' ? { life: '' } : {}) })));

export const MOST_COSTS = 60;
/** Costs as saved, read safely. A line: { i, kind, name, qty, price, share (%, used for this service), life (years, for capital) }; `bad`: a word where a number belongs. */
export function readCosts(o) {
  const s = obj(o), rate = str(s.rate) === '' ? 3 : numOf(s.rate);
  return {
    rate: rate >= 0 && rate <= 15 ? rate / 100 : NaN, served: numOf(s.served), both: s.view === 'both', year: str(s.year), service: str(s.service), unit: str(s.unit),
    lines: list(s.lines).filter((l) => l && typeof l === 'object' && !Array.isArray(l)).slice(0, MOST_COSTS).map((l, i) => {
      const kind = COST_KINDS.some(([k]) => k === l.kind) ? l.kind : 'supply', share = str(l.share) === '' ? 100 : numOf(l.share);
      return { i, kind, name: str(l.name), qty: numOf(l.qty), price: numOf(l.price), share: share >= 0 && share <= 100 ? share : NaN, life: kind === 'capital' ? numOf(l.life) : null };
    }),
  };
}
/** The cost of one line in a year, or NaN while something is missing. */
export function lineCost(l, rate) {
  if (!(l.qty >= 0 && l.price >= 0 && l.share >= 0)) return NaN;
  const all = l.qty * l.price * (l.share / 100);
  return l.kind === 'capital' ? (l.life > 0 && l.life <= 100 && rate >= 0 ? all / annuity(rate, l.life) : NaN) : all;
}
/** The sums: { lines, kinds, total, unit, open }. What patients pay counts only from the view that includes them. volume and
 * scale ({ kind: factor }) change the number of people and the cost of a kind, for the sensitivity analysis. */
export function costTotals(c, { rate = c.rate, volume = 1, scale = {} } = {}) {
  const lines = c.lines.map((l) => { const x = lineCost(l, rate); return { ...l, known: Number.isFinite(x), cost: Number.isFinite(x) ? x * (['supply', 'patient'].includes(l.kind) ? volume : 1) * (scale[l.kind] ?? 1) : 0, counted: c.both || l.kind !== 'patient' }; });
  const used = lines.filter((l) => l.counted), total = sum(used.map((l) => l.cost));
  return { lines, kinds: COST_KINDS.map(([id, name]) => ({ id, name, cost: sum(used.filter((l) => l.kind === id).map((l) => l.cost)) })).filter((k) => used.some((l) => l.kind === k.id)), total, unit: c.served > 0 ? total / (c.served * volume) : NaN, open: used.filter((l) => !l.known) };
}
/** One-way sensitivity analysis of the cost of one person: [{ what, lo, hi }], the widest first. */
export function costWhatIf(c, t = costTotals(c)) {
  if (!(c.served > 0) || !(t.total > 0)) return [];
  const row = (what, a, b) => { const xs = [a, b].map((o) => costTotals(c, o).unit).sort((x, y) => x - y); return { what, lo: xs[0], hi: xs[1] }; };
  return [row('People served: a quarter more or fewer', { volume: 1.25 }, { volume: 0.75 }), ...t.kinds.filter((k) => k.cost > 0).map((k) => row(`${k.name}: a quarter less or more`, { scale: { [k.id]: 0.75 } }, { scale: { [k.id]: 1.25 } })), ...(t.kinds.some((k) => k.id === 'capital' && k.cost > 0) ? [row('Discount rate: 0% or 5%', { rate: 0 }, { rate: 0.05 })] : [])].sort((a, b) => b.hi - b.lo - (a.hi - a.lo));
}
export function costChecks(c, t) {
  const out = [], no = (text) => out.push({ ok: false, text }), kind = (k) => c.lines.some((l) => l.kind === k), names = t.open.map((l) => l.name || `line ${l.i + 1}`);
  if (!c.lines.length) return out;
  if (names.length) no(`Not counted yet, because a number is missing: ${andList([...names.slice(0, 5), ...(names.length > 5 ? [`${count(names.length - 5)} more`] : [])])}.`);
  if (!kind('staff')) no('Staff time is missing. It was 53% of the cost of primary health centres in north India, and 59% of that of community health centres (Prinja 2016).');
  if (!kind('capital')) no('Equipment and buildings are missing. Count them even if they were a gift or were paid for long ago: the service uses them up.');
  if (!kind('overhead')) no('Overheads are missing: electricity, water, rent, transport, administration.');
  if (c.both && !kind('patient')) no('This view includes patients, but nothing that they pay is listed.');
  if (!c.year) no('Give the year of the prices.');
  if (!(c.served > 0)) no('Give the number served in the year.');
  if (!out.length) out.push({ ok: true, text: 'Every kind of cost is there.' });
  if (!c.both) out.push({ ok: null, text: 'The Indian reference case also asks for the view that includes what patients pay.' });
  return out;
}
const share = (x, total) => (total > 0 ? `${fixed((100 * x) / total, 1)}%` : '\u2014');
const rateText = (r) => `${sig(100 * r, 3)}%`;
/** What was done, for the methods. */
export function costMethod(c) {
  if (!c.lines.length) return '';
  const capital = c.lines.some((l) => l.kind === 'capital'), shared = c.lines.some((l) => l.share < 100);
  return `We estimated the cost of ${inner(c.service || 'the service')} for one year${c.year ? ` at prices of ${c.year}` : ''}, from the perspective of the health system${c.both ? ' and the patients (an abridged societal perspective)' : ''}, with bottom-up costing: every item used, its quantity and its price.${capital ? ` The cost of equipment and buildings was spread over their years of use with a discount rate of ${rateText(c.rate)}.` : ''}${shared ? ' Staff, space and equipment shared with other services were counted by the share used for this one.' : ''}${c.served > 0 ? ` The total was divided by the number served.` : ''}`;
}
export function costText(c, t) {
  if (!(t.total > 0)) return '';
  const top = [...t.kinds].sort((a, b) => b.cost - a.cost)[0], w = costWhatIf(c, t)[0];
  return `${Cap(c.service || 'the service')} cost ${rupees(t.total)} in the year${Number.isFinite(t.unit) ? `, or ${paise(t.unit)} per ${single(c.unit || 'person')} (${count(c.served)} in all)` : ''}. ${top.name} made up ${share(top.cost, t.total)} of the total.${w ? ` In the one-way sensitivity analysis, the cost per ${single(c.unit || 'person')} changed most with ${/^People/.test(w.what) ? 'the number of people served' : /^Discount/.test(w.what) ? 'the discount rate' : `the cost of ${inner(w.what.split(':')[0])}`}: from ${paise(w.lo)} to ${paise(w.hi)}.` : ''}`;
}
export const kindTable = (t) => ({ columns: ['Kind of cost', 'Cost in a year', 'Share'], rows: [...t.kinds.map((k) => [k.name, rupees(k.cost), share(k.cost, t.total)]), ['Total', rupees(t.total), t.total > 0 ? '100%' : '\u2014']] });

/** The workbook: every line with its formula, and a summary by kind. */
export function costSheets(c, t) {
  const H = (v) => ({ v, s: 'head' }), SPARE = 5, top = 7, bottom = top + t.lines.length + SPARE - 1, known = (x) => (Number.isFinite(x) ? x : null), name = (k) => COST_KINDS.find(([id]) => id === k)[1], capital = name('capital');
  const what = { v: c.service || 'Name of the service', s: 'bold' }, fix = (col, r) => ref(col, r).replace(/^([A-Z]+)(\d+)$/, '$$$1$$$2'), span = (col) => `Costs!${fix(col, top)}:${fix(col, bottom)}`, kinds = COST_KINDS.filter(([k]) => c.both || k !== 'patient');
  const line = (l, r) => [{ v: l ? name(l.kind) : null, s: 'wrap' }, { v: l?.name, s: 'wrap' }, { v: l ? known(l.qty) : null, s: 'number' }, { v: l ? known(l.price) : null, s: 'number' }, { v: l ? known(l.share / 100) : null, s: 'percentIn' }, { v: l?.life ? known(l.life) : null, s: 'number' },
    { v: l && l.known ? lineCost(l, c.rate) : 0, s: 'money', f: `${ref(2, r)}*${ref(3, r)}*${ref(4, r)}*IF(${ref(0, r)}="${capital}",IF(N(${ref(5, r)})>0,IF($B$4>0,$B$4/(1-(1+$B$4)^(-${ref(5, r)})),1/${ref(5, r)}),0),1)` }];
  const S = 4, end = S + kinds.length;
  return [
    { name: 'Costs', wide: true, cols: [26, 40, 12, 14, 12, 12, 18], freeze: { row: top, col: 2 }, lists: [{ at: `${ref(0, top)}:${ref(0, bottom)}`, from: `Summary!${fix(0, S)}:${fix(0, end - 1)}` }],
      rows: [[{ v: 'Cost of a service', s: 'title' }], [what], [{ v: 'Change the yellow cells, and the sums follow. The last lines are empty, for more items.', s: 'note' }], [{ v: 'Discount rate', s: 'wrap' }, { v: known(c.rate), s: 'percentIn' }], [{ v: 'Number served in the year', s: 'wrap' }, { v: known(c.served), s: 'number' }], [],
        [H('Kind of cost'), H('Item'), H('Number'), H('Price (\u20b9)'), H('Used for this service'), H('Years of use'), H('Cost in a year (\u20b9)')], ...t.lines.filter((l) => l.counted).map((l, i) => line(l, top + i)), ...seq(bottom - top + 1 - t.lines.filter((l) => l.counted).length, (i) => line(null, top + t.lines.filter((l) => l.counted).length + i))] },
    { name: 'Summary', cols: [34, 20, 12], freeze: { row: S, col: 1 },
      rows: [[{ v: 'Summary', s: 'title' }], [what], [{ v: `${c.year ? `Prices of ${c.year}. ` : ''}${c.both ? 'Health system and patients.' : 'Health system only.'}`, s: 'note' }], [H('Kind of cost'), H('Cost in a year (\u20b9)'), H('Share')],
        ...kinds.map(([id, n], i) => { const x = t.kinds.find((k) => k.id === id)?.cost || 0; return [{ v: n, s: 'wrap' }, { v: x, s: 'money', f: `SUMIF(${span(0)},$A${S + i + 1},${span(6)})` }, { v: t.total > 0 ? x / t.total : 0, s: 'percent', f: `IF($B$${end + 1}>0,B${S + i + 1}/$B$${end + 1},0)` }]; }),
        [{ v: 'Total', s: 'totalText' }, { v: t.total, s: 'total', f: `SUM(B${S + 1}:B${end})` }, { s: 'totalText' }], [{ v: `Cost per ${single(c.unit || 'person')}`, s: 'wrap' }, { v: Number.isFinite(t.unit) ? t.unit : 0, s: 'money2', f: `IF(N(Costs!$B$5)>0,B${end + 1}/Costs!$B$5,0)` }]] },
  ];
}

/* ------------------------------------------------- words for effects --- */

const ONE = new Map(Object.entries({ children: 'child', people: 'person', persons: 'person', women: 'woman', men: 'man', lives: 'life', diagnoses: 'diagnosis', crises: 'crisis' }));
const oneWord = (w) => ONE.get(w.toLowerCase()) || (/^[A-Z]{2,}s$/.test(w) ? w.slice(0, -1) : /[^aeiou]ies$/i.test(w) ? `${w.slice(0, -3)}y` : /(ss|sh|ch|x)es$/i.test(w) ? w.slice(0, -2) : /[^sui]s$/i.test(w) ? w.slice(0, -1) : w);
const DONE = /^(averted|gained|prevented|avoided|saved|lost|found|born|kept|\S{2,}ed)$/i, STOP = /^(of|with|without|in|at|for|on|per|who|that|to|from|under|over|by|\(.*)$/i;
/** The words of a unit, and the place of its noun: 0 in "children fully immunised", 1 in "TB cases of March". */
function unitWords(unit) {
  const ws = inner(unit).split(/\s+/).filter(Boolean), stop = ws.findIndex((w, i) => i > 0 && STOP.test(w)), end = stop < 0 ? ws.length : stop;
  let k = end - 1; while (k > 0 && (DONE.test(ws[k]) || /ly$/i.test(ws[k]))) k -= 1;
  return { ws, k, done: DONE.test(ws[end - 1] || '') && end > 1 };
}
/** One of what is counted: "children fully immunised" gives "child fully immunised", "TB cases" gives "TB case". */
export function single(unit) { const { ws, k } = unitWords(unit); return ws.map((w, i) => (i === k ? oneWord(w) : w)).join(' '); }
/** One unit of effect in a ratio: "QALY gained", "DALY averted", "case detected". */
export const perUnit = (unit, fewer) => { const u = unit || 'units of effect'; return unitWords(u).done ? single(u) : `${single(u)} ${fewer ? 'averted' : 'gained'}`; };
const many = (unit) => inner(unit || 'units of effect');
/** The same for many: "QALYs gained", "DALYs averted", "cases detected". */
export const gains = (unit, fewer) => `${many(unit)}${unitWords(unit || 'units of effect').done ? '' : fewer ? ' averted' : ' gained'}`;
const HARM = /^(daly|death|case|infection|relapse|admission|episode|complication|stroke|fall|miscarriage|stillbirth|defaulter)$/i;
/** Whether fewer of a unit is better, as far as its words tell: "DALYs" and "cases of malaria", not "cases detected". */
export const guessFewer = (unit) => { const { ws, k, done } = unitWords(unit || ''); return ws.length > 0 && !done && (HARM.test(oneWord(ws[k])) || /^disability-adjusted/i.test(ws[0])); };

/* ------------------------------------------------------- the options --- */

export const MOST_OPTIONS = 8;
/** The base threshold that India's national study recommends, one GDP per head: about 2.44 lakh rupees per QALY (press release of 15 December 2026). */
export const WTP_INDIA = 244000, WTP_SOURCE = 'Department of Health Research, December 2026';
/** Options as saved, read safely; the first is the current practice. d: the decimals of the effects as typed. */
export function readOptions(o) {
  const s = obj(o), w = numOf(s.wtp), people = numOf(s.people);
  const all = list(s.options).filter((x) => x && typeof x === 'object' && !Array.isArray(x)).slice(0, MOST_OPTIONS).map((x, i) => ({ i, name: str(x.name) || (i ? `Option ${i + 1}` : 'Current practice'), cost: numOf(x.cost), effect: numOf(x.effect), d: Math.min(6, (/\.(\d+)$/.exec(str(x.effect)) || ['', ''])[1].length) }));
  const options = all.filter((x) => Number.isFinite(x.cost) && Number.isFinite(x.effect));
  return { all, options, fewer: s.fewer === true, unit: str(s.unit), wtp: w > 0 ? w : NaN, people: people > 0 ? people : NaN, d: Math.max(0, ...options.map((x) => x.d)) };
}

/**
 * The options in the order of their effect, with dominance and incremental ratios. Dominated: another option costs no more and does
 * no less, and is better on one of the two. Extended dominance: a mix of two others would do better, so the ratio falls from this
 * option to the next. status: 'first' (the cheapest that is worth having), 'next' (on the frontier), 'dominated', 'extended', 'same'.
 */
export function frontier(options, { fewer = false } = {}) {
  const xs = options.map((o) => ({ ...o, e: fewer ? -o.effect : o.effect })).sort((a, b) => a.e - b.e || a.cost - b.cost || a.i - b.i);
  for (const x of xs) {
    const better = xs.filter((y) => y !== x && y.cost <= x.cost && y.e >= x.e && (y.cost < x.cost || y.e > x.e)), same = xs.find((y) => y.i < x.i && y.cost === x.cost && y.e === x.e);
    if (better.length) { x.status = 'dominated'; x.by = [better.sort((a, b) => b.e - a.e || a.cost - b.cost)[0].name]; } else if (same) { x.status = 'same'; x.by = [same.name]; }
  }
  const hull = [];
  for (const x of xs.filter((y) => !y.status)) {
    for (;;) {
      const b = hull[hull.length - 1], a = hull[hull.length - 2];
      if (!a) break;
      const before = (b.cost - a.cost) * (x.e - b.e), after = (x.cost - b.cost) * (b.e - a.e);
      if (before <= after + 1e-9 * Math.abs(after)) break; // the ratio rises (or stays: points in line), so b stays
      b.status = 'extended'; hull.pop();
    }
    hull.push(x);
  }
  hull.forEach((x, k) => { x.status = k ? 'next' : 'first'; if (k) { const p = hull[k - 1]; x.from = p.name; x.dc = x.cost - p.cost; x.de = x.e - p.e; x.icer = x.dc / x.de; } });
  for (const x of xs) if (x.status === 'extended') x.by = [[...hull].reverse().find((h) => h.e < x.e), hull.find((h) => h.e > x.e)].filter(Boolean).map((h) => h.name);
  return { rows: xs, hull };
}
/** The option with the highest net benefit at a threshold (rupees for one unit of effect): the last on the frontier whose ratio is not above it. */
export const bestAt = (f, wtp) => (wtp >= 0 ? f.hull.filter((x) => x.status === 'first' || x.icer <= wtp * (1 + 1e-12)).pop() || null : null);
/** One option against the current practice; where: 'better', 'worse', 'dearer' (more for more), 'cheaper' (less for less), 'equal'. */
export function against(x, base, fewer) {
  const dc = x.cost - base.cost, de = (fewer ? -1 : 1) * (x.effect - base.effect);
  return { dc, de, icer: de !== 0 ? dc / de : NaN, where: de === 0 ? 'equal' : de > 0 ? (dc <= 0 ? 'better' : 'dearer') : dc >= 0 ? 'worse' : 'cheaper' };
}
/** The most the new option may cost, and the least extra effect it needs, to be worth its price at the threshold. */
export const breakEven = (x, base, fewer, wtp) => { const d = against(x, base, fewer); return { cost: base.cost + wtp * d.de, effect: wtp > 0 ? d.dc / wtp : NaN }; };

const FATE = { first: 'Cheapest', same: 'Same as', dominated: 'Dominated by', extended: 'Extendedly dominated by' };
/** The table of the options, in the order of their effect. */
export function optionTable(f, o) {
  const base = o.options.find((x) => x.i === 0) || o.options[0], e = (x) => (o.fewer ? -x.effect : x.effect), D = (x) => effectNum(x, o.d);
  return {
    columns: ['Option', 'Cost', Cap(o.unit || 'Effect'), 'Extra cost', 'Extra effect', `Cost per ${perUnit(o.unit, o.fewer)}`, ...(o.wtp > 0 ? [`Net benefit against ${inner(base.name)}`] : [])],
    rows: f.rows.map((x) => [x.name, rupees(x.cost), D(x.effect), x.status === 'next' ? rupees(x.dc) : '', x.status === 'next' ? D(x.de) : '', x.status === 'next' ? rupees(x.icer) : `${FATE[x.status]}${x.by ? ` ${andList(x.by.map(inner))}` : ''}`, ...(o.wtp > 0 ? [rupees(o.wtp * (e(x) - e(base)) - (x.cost - base.cost))] : [])]),
  };
}
const NEW = { better: 'It does better and costs no more, so it dominates.', worse: 'It does worse and costs no less, so it is dominated.' };
export function optionText(f, o) {
  const base = o.options.find((x) => x.i === 0), per = perUnit(o.unit, o.fewer), D = (x) => effectNum(x, o.d), best = bestAt(f, o.wtp), out = [];
  if (o.options.length === 2 && base) {
    const x = o.options.find((y) => y.i !== 0), d = against(x, base, o.fewer), raw = x.effect - base.effect, than = `With ${inner(x.name)} instead of ${inner(base.name)}, each person costs ${d.dc === 0 ? 'the same' : `${rupees(Math.abs(d.dc))} ${d.dc > 0 ? 'more' : 'less'}`}`;
    out.push(d.where === 'equal' ? `${than}, with the same effect.` : `${than}, with ${D(Math.abs(raw))} ${raw > 0 ? 'more' : 'fewer'} ${many(o.unit)} per person${d.where === 'dearer' ? `: ${rupees(d.icer)} per ${per}` : d.where === 'cheaper' ? `: ${rupees(d.icer)} saved for each ${single(o.unit || 'units of effect')} ${o.fewer ? 'more' : 'lost'}` : ''}.${NEW[d.where] ? ` ${NEW[d.where]}` : ''}`);
  } else {
    const steps = f.hull.filter((x) => x.status === 'next').map((x) => `${rupees(x.icer)} with ${inner(x.name)} instead of ${inner(x.from)}`), gone = (s) => f.rows.filter((x) => x.status === s).sort((a, b) => a.i - b.i).map((x) => inner(x.name)), a = gone('dominated'), b = gone('extended');
    if (steps.length) out.push(`Cost per ${per}: ${steps.join('; ')}.`);
    if (a.length) out.push(`${Cap(andList(a))} ${a.length === 1 ? 'was' : 'were'} dominated.`);
    if (b.length) out.push(`${Cap(andList(b))} ${b.length === 1 ? 'was' : 'were'} ruled out by extended dominance.`);
  }
  if (best && o.options.length > 1) out.push(`At a threshold of ${rupees(o.wtp)} per ${per}, ${inner(best.name)} is the best choice.`);
  return out.join(' ');
}

/* ------------------------------------------------- costs and effects of a trial --- */

const moments = (c, e) => { const n = c.length, mc = sum(c) / n, me = sum(e) / n, s = (f) => sum(seq(n, f)) / (n - 1); return { n, mc, me, vc: s((i) => (c[i] - mc) ** 2), ve: s((i) => (e[i] - me) ** 2), cov: s((i) => (c[i] - mc) * (e[i] - me)) }; };
/** An arm from the numbers of a table: n, mean and SD of cost and effect, and their correlation. */
export const fromSummary = ({ n, mc, sc, me, se, r = 0 }) => ({ n, mc, me, vc: sc ** 2, ve: se ** 2, cov: r * sc * se });

/**
 * The new arm against the old one. a, b: { c: [costs], e: [effects] } or the result of fromSummary; fewer: fewer is better.
 * net(k): the difference in net benefit at k rupees for one unit of effect, k * effect - cost, with Welch's t: { d, se, df, lo, hi, p },
 * p being the probability that the new arm is worth its cost. limits: the interval of the ratio, which holds every k at which the net
 * benefit does not differ from zero (Fieller's interval); null when the effects do not differ clearly, because it then has no end.
 */
export function trialCE(a, b, { fewer = false, conf = 0.95 } = {}) {
  const turn = (m) => (fewer ? { ...m, me: -m.me, cov: -m.cov } : m), A = turn(a.c ? moments(a.c, a.e) : a), B = turn(b.c ? moments(b.c, b.e) : b), q = (1 - conf) / 2;
  const dc = A.mc - B.mc, de = A.me - B.me, icer = dc / de;
  const welch = (d, u, v) => { const se = Math.sqrt(u + v), df = (u + v) ** 2 / (u * u / (A.n - 1) + v * v / (B.n - 1)), crit = se > 0 ? studentT.isf(q, df) : 0; return { d, se, df, crit, lo: d - crit * se, hi: d + crit * se, sure: se > 0 ? Math.abs(d) > crit * se : d !== 0 }; };
  const net = (k) => { const part = (m) => Math.max(0, (k * k * m.ve + m.vc - 2 * k * m.cov) / m.n), w = welch(k * de - dc, part(A), part(B)); return { ...w, p: w.se > 0 ? studentT.cdf(w.d / w.se, w.df) : w.d > 0 ? 1 : w.d < 0 ? 0 : 0.5 }; };
  const cost = welch(dc, A.vc / A.n, B.vc / B.n), effect = welch(de, A.ve / A.n, B.ve / B.n);
  let limits = null;
  if (effect.sure) {
    const step = Math.max(Math.abs(icer), cost.se / Math.abs(de), 1e-9);
    limits = [-1, 1].map((side) => { let near = icer, w = step, far = icer + side * w; for (let i = 0; i < 200 && !net(far).sure; i++) { near = far; w *= 2; far = icer + side * w; } for (let i = 0; i < 200; i++) { const mid = (near + far) / 2; if (net(mid).sure) far = mid; else near = mid; } return (near + far) / 2; });
  }
  return { A, B, dc, de, icer, cost, effect, net, limits, conf, cov: A.cov / A.n + B.cov / B.n, fewer };
}

/** Resampled differences in cost and effect, people drawn again within each arm: { dc, de, quarters: the share in each quarter of the plane, share(k) }. */
export function bootstrapCE(a, b, { fewer = false, times = 2000, seed = 1 } = {}) {
  const rnd = mulberry32(seed), s = fewer ? -1 : 1, mean = (x) => { let c = 0, e = 0; const n = x.c.length; for (let i = 0; i < n; i++) { const k = Math.floor(rnd() * n); c += x.c[k]; e += x.e[k]; } return [c / n, (s * e) / n]; };
  const dc = new Array(times), de = new Array(times), n = { better: 0, dearer: 0, cheaper: 0, worse: 0 };
  for (let i = 0; i < times; i++) { const [c1, e1] = mean(a), [c0, e0] = mean(b); dc[i] = c1 - c0; de[i] = e1 - e0; n[de[i] >= 0 ? (dc[i] <= 0 ? 'better' : 'dearer') : dc[i] < 0 ? 'cheaper' : 'worse'] += 1; }
  return { dc, de, times, seed, quarters: Object.fromEntries(Object.entries(n).map(([k, x]) => [k, x / times])), share: (k) => dc.reduce((m, c, i) => m + (k * de[i] - c > 0 ? 1 : 0), 0) / times };
}
export const QUARTERS = [['better', 'More effect, no dearer'], ['dearer', 'More effect, dearer'], ['cheaper', 'Less effect, cheaper'], ['worse', 'Less effect, no cheaper']];

/** A probability as a whole percentage. */
export const percent = (p) => (!Number.isFinite(p) ? '\u2014' : p > 0.995 ? 'over 99%' : p < 0.005 ? 'under 1%' : `${fixed(100 * p, 0)}%`);
const groupName = (x) => { const t = str(x); return /\b(group|arm)$/i.test(t) ? `the ${inner(t)}` : /^[\d.]+$/.test(t) ? `group ${t}` : `the ${inner(t)} group`; };
/** The interval of a ratio in words: a limit below zero lies where the new arm saves money. */
export const ratioCI = (r) => (r.limits ? `${r.limits[0] < 0 && r.de > 0 ? 'cost saving' : rupees(r.limits[0])} to ${rupees(r.limits[1])}` : 'no finite interval');
export function trialText(r, { a = 'New', b = 'Old', unit = '', wtp = NaN, boot = null } = {}) {
  const per = perUnit(unit, r.fewer), up = (w, s = 1) => { const x = s * w.d, lo = s > 0 ? w.lo : -w.hi, hi = s > 0 ? w.hi : -w.lo; return x >= 0 ? { d: x, lo, hi, more: true } : { d: -x, lo: -hi, hi: -lo, more: false }; };
  const c = up(r.cost), e = up(r.effect, r.fewer ? -1 : 1), k = placesFor(e.d || e.hi), rs = (whole) => (x) => rupees(x, whole), ci = (x, f) => `(95% CI ${f(x.lo)} to ${f(x.hi)})`, where = r.de > 0 ? (r.dc <= 0 ? 'better' : 'dearer') : r.dc >= 0 ? 'worse' : 'cheaper';
  const first = `On average, ${groupName(a)} cost ${rupees(c.d)} ${c.more ? 'more' : 'less'} per person than ${groupName(b)} ${ci(c, rs(c.d >= 100))}, with ${effectNum(e.d, k)} ${e.more ? 'more' : 'fewer'} ${many(unit)} per person ${ci(e, (x) => effectNum(x, k))}.`;
  const second = where === 'better' ? ' It did better and cost no more, so it dominates.' : where === 'worse' ? ' It did worse and cost no less, so it is dominated.' : where === 'dearer' ? ` The incremental cost-effectiveness ratio was ${rupees(r.icer)} per ${per}${r.limits ? ` (95% CI ${ratioCI(r)}, Fieller's method)` : '; it has no finite 95% CI, because there may be no difference in effect'}.` : ` It saved ${rupees(r.icer)} for each ${single(unit || 'units of effect')} ${r.fewer ? 'more' : 'lost'}.`;
  if (!(wtp >= 0)) return first + second;
  const n = r.net(wtp);
  return `${first}${second} At a threshold of ${rupees(wtp)} per ${per}, the net benefit was ${rupees(n.d)} per person ${ci(n, rs(Math.abs(n.d) >= 100))}, and the probability of being cost-effective was ${percent(n.p)}${boot ? ` (in ${percent(boot.share(wtp))} of ${count(boot.times)} bootstrap samples)` : ''}.`;
}
/** The two tables of a trial: the means of each group, and the comparison. */
export function trialTables(r, { a = 'New', b = 'Old', unit = '', wtp = NaN, boot = null } = {}) {
  const s = r.fewer ? -1 : 1, d = (w, f) => `${f(w.d)} (${f(w.lo)} to ${f(w.hi)})`, e = r.fewer ? { d: -r.effect.d, lo: -r.effect.hi, hi: -r.effect.lo } : r.effect, k = placesFor(e.d || e.hi), n = wtp >= 0 ? r.net(wtp) : null, w = (x) => (v) => rupees(v, Math.abs(x) >= 100);
  return {
    means: { columns: ['For one person', Cap(a), Cap(b)], rows: [['People', count(r.A.n), count(r.B.n)], ['Mean cost', rupees(r.A.mc), rupees(r.B.mc)], [`Mean ${many(unit)}`, effectNum(s * r.A.me, k), effectNum(s * r.B.me, k)]] },
    diff: { columns: ['Difference', 'Estimate (95% CI)'], rows: [['Cost', d(r.cost, w(r.dc))], [Cap(many(unit)), d(e, (x) => effectNum(x, k))], ...(r.de > 0 && r.dc > 0 ? [[`Cost per ${perUnit(unit, r.fewer)}`, r.limits ? `${rupees(r.icer)} (${ratioCI(r)})` : `${rupees(r.icer)} (no finite interval)`]] : []),
      ...(n ? [[`Net benefit at ${rupees(wtp)}`, d(n, w(n.d))], ['Probability of being cost-effective', percent(n.p)]] : []), ...(n && boot ? [['The same, by bootstrap', percent(boot.share(wtp))]] : [])] },
  };
}
export function trialMethod({ unit = '', fewer = false, boot = null, wtp = NaN } = {}) {
  const per = perUnit(unit, fewer);
  return `We compared the mean cost and the mean number of ${many(unit)} per person between the groups with Welch's t intervals. The incremental cost-effectiveness ratio was reported with its interval by Fieller's method, and as net monetary benefit${wtp > 0 ? ` at a threshold of ${rupees(wtp)} per ${per}` : ''}.${boot ? ` Uncertainty was also described with ${count(boot.times)} bootstrap samples drawn within each group, on the cost-effectiveness plane, and with a cost-effectiveness acceptability curve.` : ' Uncertainty was also described with a cost-effectiveness acceptability curve.'}`;
}
export function trialChecks(r, { left = 0, total = 0, boot = null, wtp = NaN } = {}) {
  const out = [], small = Math.min(r.A.n, r.B.n), skew = [r.A, r.B].some((m) => m.mc > 0 && Math.sqrt(m.vc) > m.mc);
  if (left > 0) out.push(left / total > 0.05 ? { ok: false, text: `${count(left)} of ${count(total)} people (${share(left, total)}) have no cost or no effect and are left out. That can bias the result: consider multiple imputation.` } : { ok: null, text: `${count(left)} of ${count(total)} people have no cost or no effect and are left out.` });
  if (small < 30) out.push({ ok: false, text: `Only ${count(small)} people in the smaller group: costs are skewed, and the t intervals need more people.` });
  else if (skew) out.push({ ok: null, text: `Costs are strongly skewed (the SD is larger than the mean).${boot ? ' Compare the t interval with the bootstrap.' : ' Bootstrap the data of the people if you have them.'}` });
  if (boot && wtp > 0 && Math.abs(boot.share(wtp) - r.net(wtp).p) > 0.05) out.push({ ok: false, text: 'The bootstrap and the t distribution give probabilities more than five points apart: report the bootstrap.' });
  return out;
}

/* ------------------------------------------------------------ DALYs --- */

/** How years are counted: [id, name, discount rate, age weights]. */
export const DALY_METHODS = [['gbd', 'As the Global Burden of Disease since 2010', 0, false], ['disc', 'Discounted at 3% a year', 0.03, false], ['old', 'Discounted and weighted by age (before 2010)', 0.03, true]];
const BETA = 0.04, C = 0.1658;
/** The worth of L years that begin at age a: whole, discounted at rate r, or also weighted by age x with 0.1658 x e^(-0.04 x). */
export function yearsLost(L, { r = 0, aged = false, a = 0 } = {}) {
  if (!aged) return r > 0 ? (1 - Math.exp(-r * L)) / r : L;
  const k = r + BETA, F = (x) => Math.exp(-k * x) * (-k * x - 1);
  return ((C * Math.exp(r * a)) / (k * k)) * (F(L + a) - F(a));
}
/* Disability weights of the Global Burden of Disease 2013 study (Salomon 2015), as printed by Nomura 2021 under these numbers; those that
 * begin with g are of the 2010 study (Salomon 2012), which the 2013 list does not have. */
export const WEIGHTS = [
  ['Infections', [['5', 'Diarrhoea, mild', 0.074], ['6', 'Diarrhoea, moderate', 0.188], ['7', 'Diarrhoea, severe', 0.247], ['1', 'Acute infection, mild', 0.006], ['2', 'Acute infection, moderate', 0.051], ['3', 'Acute infection, severe', 0.133], ['4', 'After an infection: tired, low, sleepless', 0.219], ['15', 'Tuberculosis without HIV', 0.333], ['14', 'Tuberculosis with HIV', 0.408],
    ['11', 'HIV on treatment', 0.078], ['12', 'AIDS without treatment', 0.582], ['g14', 'Lymphatic filariasis with symptoms (2010)', 0.110], ['g13', 'Intestinal worms with symptoms (2010)', 0.030]]],
  ['Nutrition and blood', [['193', 'Anaemia, mild', 0.004], ['194', 'Anaemia, moderate', 0.052], ['195', 'Anaemia, severe', 0.149], ['204', 'Severe wasting', 0.128]]],
  ['Heart, diabetes, kidney', [['202', 'Uncomplicated disease: worry and daily medicine', 0.049], ['23', 'Heart attack, days 1 and 2', 0.432], ['24', 'Heart attack, days 3 to 28', 0.074], ['26', 'Angina, moderate', 0.080], ['31', 'Heart failure, moderate', 0.072], ['32', 'Heart failure, severe', 0.179], ['33', 'After a stroke, mild', 0.019], ['34', 'After a stroke, moderate', 0.070],
    ['36', 'After a stroke, severe', 0.552], ['38', 'Diabetic foot', 0.020], ['39', 'Diabetic neuropathy', 0.133], ['40', 'Chronic kidney disease, stage 4', 0.104], ['41', 'Kidney failure on dialysis', 0.571]]],
  ['Lungs', [['52', 'Asthma, controlled', 0.015], ['53', 'Asthma, partly controlled', 0.036], ['54', 'Asthma, uncontrolled', 0.133], ['55', 'COPD, mild', 0.019], ['56', 'COPD, moderate', 0.225], ['57', 'COPD, severe', 0.408]]],
  ['Cancer', [['16', 'Cancer: diagnosis and first treatment', 0.288], ['17', 'Cancer, metastatic', 0.451], ['21', 'Last months, with medicines', 0.540], ['22', 'Last months, without medicines', 0.569]]],
  ['Mind and nerves', [['81', 'Depression, mild', 0.145], ['82', 'Depression, moderate', 0.396], ['83', 'Depression, severe', 0.658], ['78', 'Anxiety, mild', 0.030], ['79', 'Anxiety, moderate', 0.133], ['80', 'Anxiety, severe', 0.523], ['86', 'Schizophrenia, acute', 0.778], ['87', 'Schizophrenia, residual', 0.588], ['73', 'Alcohol use disorder, mild', 0.235], ['75', 'Alcohol use disorder, severe', 0.570],
    ['68', 'Epilepsy, seizures less than monthly', 0.263], ['67', 'Epilepsy, seizures monthly or more', 0.552], ['61', 'Migraine attack', 0.441], ['58', 'Dementia, mild', 0.069], ['59', 'Dementia, moderate', 0.377], ['60', 'Dementia, severe', 0.449]]],
  ['Eyes, ears, teeth', [['110', 'Low vision, moderate', 0.031], ['111', 'Low vision, severe', 0.184], ['112', 'Blindness', 0.187], ['113', 'Poor near vision', 0.011], ['100', 'Hearing loss, moderate', 0.027], ['101', 'Hearing loss, severe', 0.158], ['103', 'Hearing loss, complete', 0.215], ['197', 'Tooth decay with pain', 0.010]]],
  ['Injuries, bones and others', [['162', 'Fracture other than the hip, first weeks', 0.111], ['159', 'Hip fracture, first weeks', 0.258], ['144', 'Burns of 20% or more, first weeks', 0.314], ['178', 'Severe head injury, first weeks', 0.214], ['183', 'Poisoning', 0.163], ['115', 'Low back pain, moderate', 0.054], ['47', 'Urinary incontinence', 0.139], ['50', 'Infertility, primary', 0.008], ['g220', 'Vesicovaginal fistula (2010)', 0.338]]],
];
/** Years lost with a death in each age group, by the standard of WHO's Global Health Estimates for 2000-2023 (table 2.1, men and women alike): [id, ages, years]. */
export const LOSS = [['n', 'Under 28 days', 92.65], ['p', '1 to 11 months', 92.21], ['1', '1 to 4', 89.74], ['5', '5 to 9', 85.25], ['10', '10 to 14', 80.26], ['15', '15 to 19', 75.27], ['20', '20 to 24', 70.28], ['25', '25 to 29', 65.31], ['30', '30 to 34', 60.34], ['35', '35 to 39', 55.38],
  ['40', '40 to 44', 50.43], ['45', '45 to 49', 45.51], ['50', '50 to 54', 40.61], ['55', '55 to 59', 35.74], ['60', '60 to 64', 30.92], ['65', '65 to 69', 26.21], ['70', '70 to 74', 21.62], ['75', '75 to 79', 17.19], ['80', '80 to 84', 13.08], ['85', '85 and over', 7.28]];
const WEIGHT_OF = new Map(WEIGHTS.flatMap(([, xs]) => xs.map(([id, name, w]) => [id, { name, w }])));
export const weightOf = (id) => WEIGHT_OF.get(id) || null;

export const MOST_GROUPS = 20;
/** Age groups or stages of a disease as saved. A row: { name, deaths, life (years lost with each death), diedAt, cases, years (with the disease), fellAt, weight }. */
export function readBurden(o) {
  const s = obj(o), method = DALY_METHODS.find(([k]) => k === s.method) || DALY_METHODS[0], zero = (v) => (str(v) === '' ? 0 : numOf(v));
  return { method: method[0], r: method[2], aged: method[3], now: s.now === true, people: numOf(s.people), rows: list(s.rows).filter((x) => x && typeof x === 'object' && !Array.isArray(x)).slice(0, MOST_GROUPS).map((x, i) => ({ i, name: str(x.name) || `Group ${i + 1}`, deaths: zero(x.deaths), life: zero(x.life), diedAt: zero(x.diedAt), cases: zero(x.cases), years: zero(x.years), fellAt: zero(x.fellAt), weight: zero(x.weight) })) };
}
/** YLL, YLD and DALYs of each group and in all. With `now` the cases are the people living with the disease, and each counts for one year. */
export function dalyTotals(b) {
  const rows = b.rows.map((x) => {
    const ok = [x.deaths, x.cases].every((v) => v >= 0) && [x.life, x.years, x.diedAt, x.fellAt].every((v) => v >= 0 && v <= 120) && x.weight >= 0 && x.weight <= 1;
    const yll = ok ? x.deaths * yearsLost(x.life, { r: b.r, aged: b.aged, a: x.diedAt }) : 0, yld = ok ? x.cases * x.weight * (b.now ? 1 : yearsLost(x.years, { r: b.r, aged: b.aged, a: x.fellAt })) : 0;
    return { ...x, ok, yll, yld, daly: yll + yld };
  }), yll = sum(rows.map((x) => x.yll)), yld = sum(rows.map((x) => x.yld));
  return { rows, yll, yld, daly: yll + yld, rate: b.people > 0 ? (1e5 * (yll + yld)) / b.people : NaN };
}
/** Years as counted: whole from a hundred, one decimal below. */
export const years = (x) => (Number.isFinite(x) ? (x >= 99.95 || x === 0 ? count(x) : x < 0.05 ? 'under 0.1' : fixed(x, 1)) : '\u2014');
export const dalyTable = (t) => { const row = (name, x, deaths, cases) => [name, years(x.daly), years(x.yll), years(x.yld), count(deaths), count(cases)], all = (k) => sum(t.rows.map((x) => x[k])); return { columns: ['Group', 'DALYs', 'YLL', 'YLD', 'Deaths', 'Cases'], rows: [...t.rows.map((x) => row(x.name, x, x.deaths, x.cases)), ...(t.rows.length > 1 ? [row('Total', t, all('deaths'), all('cases'))] : [])] }; };
export function dalyText(b, t, what = '') {
  if (!(t.daly > 0)) return '';
  const deaths = sum(t.rows.map((x) => x.deaths)), cases = sum(t.rows.map((x) => x.cases));
  return `${Cap(what || 'the disease')} caused ${years(t.daly)} disability-adjusted life years (DALYs): ${years(t.yll)} years of life lost through ${count(deaths)} ${deaths === 1 ? 'death' : 'deaths'}, and ${years(t.yld)} years lived with disability by ${count(cases)} ${cases === 1 ? 'person' : 'people'}${b.now ? ' living with it' : ''}.${Number.isFinite(t.rate) ? ` That is ${years(t.rate)} DALYs per 1,00,000 people.` : ''} ${b.method === 'gbd' ? 'Years were neither discounted nor weighted by age.' : `${b.now ? 'Years of life lost' : 'Years'} were discounted at 3% a year${b.aged ? ' and weighted by age' : ''}.`}`;
}

/* ------------------------------------------------------------ QALYs --- */

/** Numbers typed in a line: "0, 6, 12" or "0.62 0.74 0.8"; empty when one of them is no number. */
export const readList = (s) => { const t = str(s).replace(/[;,]+/g, ' ').split(/\s+/).filter(Boolean).map(numOf); return t.every(Number.isFinite) ? t.slice(0, 40) : []; };
/** The area under the utilities, in years; times in months, rising from 0. Each year after the first is discounted at rate r. */
export function qalys(months, u, r = 0) {
  if (months.length < 2 || months.length !== u.length || months[0] !== 0 || months.some((m, i) => i && m <= months[i - 1])) return NaN;
  const at = (m) => { const k = Math.max(1, months.findIndex((x) => x >= m)); return u[k - 1] + ((u[k] - u[k - 1]) * (m - months[k - 1])) / (months[k] - months[k - 1]); };
  const end = months[months.length - 1], cuts = [...new Set([...months, ...seq(Math.ceil(end / 12), (y) => 12 * (y + 1)).filter((m) => m < end)])].sort((a, b) => a - b);
  return sum(cuts.slice(1).map((m, i) => { const s = cuts[i]; return (((at(s) + at(m)) / 2) * (m - s)) / 12 / (1 + r) ** Math.floor(s / 12); }));
}
/** Two groups at the same visits, as saved: { months, a, b, r, bad, qa, qb }. */
export function readUtilities(o) {
  const s = obj(o), months = readList(s.months), a = readList(s.a), b = readList(s.b), rate = str(s.rate) === '' ? 3 : numOf(s.rate), r = rate >= 0 && rate <= 15 ? rate / 100 : NaN, bad = (u) => u.some((x) => x < -1 || x > 1);
  const time = str(s.months) && (months.length < 2 || months[0] !== 0 || months.some((m, i) => i && m <= months[i - 1]) || months[months.length - 1] > 1200), fits = (raw, u) => (!str(raw) ? '' : !u.length ? 'Numbers only, with a space between them' : bad(u) ? 'Utilities lie between \u22121 and 1' : months.length && u.length !== months.length ? `${count(u.length)} values for ${count(months.length)} visits` : '');
  const errors = { months: time ? 'Months from 0, each later than the one before' : '', a: fits(s.a, a), b: fits(s.b, b) };
  return { months, a, b, r, errors, qa: time || errors.a ? NaN : qalys(months, a, r), qb: time || errors.b ? NaN : qalys(months, b, r) };
}
export function qalyText(q, { a = 'New', b = 'Old' } = {}) {
  if (!Number.isFinite(q.qa) || !Number.isFinite(q.qb)) return '';
  const end = q.months[q.months.length - 1], d = q.qa - q.qb, long = end > 12;
  return `Over ${effectNum(end)} months, the area under the utilities was ${fixed(q.qa, 3)} QALYs in ${groupName(a)} and ${fixed(q.qb, 3)} in ${groupName(b)}: ${d === 0 ? 'no difference' : `${fixed(Math.abs(d), 3)} ${d > 0 ? 'more' : 'fewer'}`}.${long ? ` Years after the first were discounted at ${rateText(q.r)}.` : ''}`;
}
/** Mean EQ-5D-5L utility of people in five states of India, by age: Jyani 2023 (2,370 men and 1,178 women). */
export const NORMS = { ages: ['Under 20', '20 to 29', '30 to 39', '40 to 49', '50 to 59', '60 to 69', '70 and over', 'All ages'], men: [0.936, 0.920, 0.882, 0.833, 0.814, 0.780, 0.643, 0.855], women: [0.922, 0.908, 0.858, 0.831, 0.766, 0.669, 0.488, 0.831] };

/* ----------------------------------------------------------- figures --- */

const nice = (raw) => { const m = 10 ** Math.floor(Math.log10(raw)), e = raw / m; return (e > 5 ? 10 : e > 2 ? 5 : e > 1 ? 2 : 1) * m; };
/** Ticks from below lo to above hi, zero among them where it lies between. */
function ticksFor(lo, hi, n) { const step = nice(Math.max(hi - lo, 1e-9) / n), a = Math.floor(lo / step + 1e-9), b = Math.max(a + 1, Math.ceil(hi / step - 1e-9)); return seq(b - a + 1, (i) => Number(((a + i) * step).toPrecision(12))); }
const lakh = (x) => { const a = Math.abs(x), t = a >= 1e7 ? `${sig(a / 1e7, 3)} crore` : a >= 1e5 ? `${sig(a / 1e5, 3)} lakh` : a >= 1000 || Number.isInteger(a) ? count(a) : String(Number(a.toPrecision(3))); return x < 0 ? `\u2212${t}` : t; };
const HEAD = (W, H) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Arial, Helvetica, sans-serif" font-size="${FONT}" fill="#000"><rect width="100%" height="100%" fill="#fff"/>`;
const f1 = (x) => Math.round(x * 10) / 10;

/** Axes in black and grey on white: { X, Y, out, L, R, T, B }. */
function frame({ W, H, xs, ys, xName, yName, yFmt = lakh }) {
  const L = Math.ceil(Math.max(...ys.map((y) => textWidth(yFmt(y))))) + 14, R = W - 14, T = 30, B = H - 44, x0 = xs[0], x1 = xs[xs.length - 1], y0 = ys[0], y1 = ys[ys.length - 1], out = [];
  const X = (v) => L + ((v - x0) / (x1 - x0)) * (R - L), Y = (v) => B - ((v - y0) / (y1 - y0)) * (B - T), text = (x, y, t, more = '') => out.push(`<text x="${f1(x)}" y="${f1(y)}"${more}>${svgEsc(t)}</text>`);
  ys.forEach((v) => { out.push(`<line x1="${L}" x2="${R}" y1="${f1(Y(v))}" y2="${f1(Y(v))}" stroke="${v === 0 ? '#000' : '#D9D9D9'}" stroke-width="${v === 0 ? 1 : 0.7}"/>`); text(L - 6, Y(v) + 4, yFmt(v), ' text-anchor="end"'); });
  const wide = Math.max(...xs.map((v) => textWidth(lakh(v)))) + 10, every = Math.max(1, Math.ceil(wide / ((R - L) / Math.max(1, xs.length - 1)))), zero = Math.max(0, xs.indexOf(0));
  xs.forEach((v, i) => { out.push(`<line x1="${f1(X(v))}" x2="${f1(X(v))}" y1="${T}" y2="${B}" stroke="${v === 0 ? '#000' : '#E8E8E8'}" stroke-width="${v === 0 ? 1 : 0.7}"/>`); if ((i - zero) % every === 0) { const w = textWidth(lakh(v)) / 2; text(Math.min(W - w - 1, Math.max(w + 1, X(v))), B + 17, lakh(v), ' text-anchor="middle"'); } });
  text(Math.max(textWidth(xName) / 2 + 2, Math.min(W - textWidth(xName) / 2 - 2, (L + R) / 2)), H - 8, xName, ' text-anchor="middle"'); text(0, 14, yName);
  return { X, Y, out, L, R, T, B };
}
/** Text cut to a width, with an ellipsis. */
const cut = (t, w) => { if (textWidth(t) <= w) return t; let s = t; while (s && textWidth(`${s}\u2026`) > w) s = s.slice(0, -1); return `${s.trim()}\u2026`; };

/** The options on the cost-effectiveness plane, the current practice in its middle, with the frontier. */
export function planeSvg(f, { fewer = false, unit = '' } = {}, W = 640) {
  const small = W < 420, H = small ? 340 : 410, base = f.rows.find((x) => x.i === 0) || f.rows[0], pts = f.rows.map((x) => ({ ...x, x: x.e - base.e, y: x.cost - base.cost, label: cut(x.name, small ? 130 : 220) }));
  const reach = (xs) => { const lo = Math.min(0, ...xs), hi = Math.max(0, ...xs), w = hi - lo || 1; return [lo - 0.12 * w, hi + 0.12 * w]; }, A = frame({ W, H, xs: ticksFor(...reach(pts.map((p) => p.x)), small ? 4 : 7), ys: ticksFor(...reach(pts.map((p) => p.y)), 6), xName: cut(`${fewer ? 'Fewer' : 'More'} ${many(unit)} than with ${inner(base.name)}`, W - 8), yName: 'Extra cost per person (\u20b9)' });
  const live = f.hull.map((h) => pts.find((p) => p.i === h.i)), near = live.slice(1).flatMap((p, k) => seq(41, (i) => [A.X(live[k].x + ((p.x - live[k].x) * i) / 40), A.Y(live[k].y + ((p.y - live[k].y) * i) / 40)]));
  if (live.length > 1) A.out.push(`<polyline points="${live.map((p) => `${f1(A.X(p.x))},${f1(A.Y(p.y))}`).join(' ')}" fill="none" stroke="#000" stroke-width="1.6"/>`);
  const taken = pts.map((p) => [A.X(p.x) - 6, A.Y(p.y) + 6, 12, 12]), hits = (a, b, w) => taken.filter((t) => a < t[0] + t[2] && t[0] < a + w && b - 11 < t[1] && t[1] - t[3] < b + 3).length * 3 + (near.some(([x, y]) => x > a - 2 && x < a + w + 2 && y > b - 12 && y < b + 4) ? 1 : 0) + ([A.X(0)].some((x) => x > a && x < a + w) ? 0.5 : 0) + (A.Y(0) > b - 11 && A.Y(0) < b + 3 ? 0.5 : 0);
  pts.forEach((p) => {
    const x = A.X(p.x), y = A.Y(p.y), w = textWidth(p.label), spots = [[x + 9, y + 4.5], [x + 7, y + 18], [x - 9 - w, y + 4.5], [x - 7 - w, y - 8], [x + 7, y - 8], [x - w / 2, y - 11], [x - w / 2, y + 20], [x - 7 - w, y + 18]].filter(([a, b]) => a >= 2 && a + w <= W - 2 && b > 24 && b < A.B + 3), [a, b] = spots.map((s) => [s, hits(s[0], s[1], w)]).sort((s, t) => s[1] - t[1])[0]?.[0] || [Math.max(2, W - 2 - w), y - 10];
    A.out.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="5" ${['first', 'next'].includes(p.status) ? 'fill="#000"' : 'fill="#fff" stroke="#000" stroke-width="1.4"'}/>`, `<text x="${f1(a)}" y="${f1(b)}" stroke="#fff" stroke-width="3" paint-order="stroke">${svgEsc(p.label)}</text>`);
    taken.push([a, b + 3, w, 14]);
  });
  return `${HEAD(W, H)}${A.out.join('')}</svg>`;
}
/** The differences of a trial on the plane: bootstrap samples as dots, the ellipse that holds 95%, the line of the threshold. */
export function trialSvg(r, { boot = null, wtp = NaN, unit = '', most = 1000 } = {}, W = 640) {
  const small = W < 420, H = small ? 330 : 400, k = Math.sqrt(5.991464547), se = r.effect.se, sc = r.cost.se, rho = se > 0 && sc > 0 ? Math.max(-1, Math.min(1, r.cov / (se * sc))) : 0, ring = seq(72, (i) => { const t = (i / 72) * 2 * Math.PI; return [r.de + k * se * Math.cos(t), r.dc + k * sc * (rho * Math.cos(t) + Math.sqrt(1 - rho * rho) * Math.sin(t))]; }), dots = boot ? seq(Math.min(most, boot.times), (i) => [boot.de[i], boot.dc[i]]) : [], all = [...ring, ...dots, [r.de, r.dc]];
  const reach = (xs) => { const lo = Math.min(0, ...xs), hi = Math.max(0, ...xs), w = hi - lo || 1; return [lo < 0 ? lo - 0.04 * w : 0, hi > 0 ? hi + 0.04 * w : 0]; }, xs = ticksFor(...reach(all.map((p) => p[0])), small ? 4 : 7), ys = ticksFor(...reach(all.map((p) => p[1])), 6), A = frame({ W, H, xs, ys, xName: cut(`${r.fewer ? 'Fewer' : 'More'} ${many(unit)} per person`, W - 8), yName: 'Extra cost per person (\u20b9)' });
  if (dots.length) A.out.push(`<path d="${dots.map(([x, y]) => `M${f1(A.X(x))} ${f1(A.Y(y))}h0`).join('')}" stroke="#8C8C8C" stroke-width="2.6" stroke-linecap="round" fill="none"/>`);
  A.out.push(`<polygon points="${ring.map(([x, y]) => `${f1(A.X(x))},${f1(A.Y(y))}`).join(' ')}" fill="none" stroke="#000" stroke-width="1.3" stroke-dasharray="5 4"/>`);
  if (wtp > 0) { // the part of cost = threshold x effect that lies inside the axes
    const lo = Math.max(xs[0], ys[0] / wtp), hi = Math.min(xs[xs.length - 1], ys[ys.length - 1] / wtp);
    if (hi > lo) A.out.push(`<line x1="${f1(A.X(lo))}" y1="${f1(A.Y(lo * wtp))}" x2="${f1(A.X(hi))}" y2="${f1(A.Y(hi * wtp))}" stroke="#000" stroke-width="1.4"/>`);
  }
  A.out.push(`<circle cx="${f1(A.X(r.de))}" cy="${f1(A.Y(r.dc))}" r="4.5" fill="#000" stroke="#fff" stroke-width="1.2"/>`);
  return `${HEAD(W, H)}${A.out.join('')}</svg>`;
}
/** Where the acceptability curve ends: past the threshold and the ratio, at a round number. */
export const ceacTop = (r, wtp) => { const x = Math.max(wtp > 0 ? 2 * wtp : 0, r.icer > 0 && r.de > 0 ? 2.5 * r.icer : 0, r.limits && r.de > 0 && r.limits[1] > 0 && r.limits[1] < 20 * Math.max(wtp || 0, r.icer) ? 1.2 * r.limits[1] : 0); return x > 0 ? x : 1e5; };
/** The cost-effectiveness acceptability curve: the probability that the new arm is worth its cost, at every threshold up to `top`. */
export function ceacSvg(r, { top = ceacTop(r), wtp = NaN, unit = '' } = {}, W = 640) {
  const small = W < 420, H = small ? 300 : 340, xs = ticksFor(0, top, small ? 3 : 6), end = xs[xs.length - 1], A = frame({ W, H, xs, ys: [0, 0.2, 0.4, 0.6, 0.8, 1], xName: cut(`Threshold (\u20b9 per ${perUnit(unit, r.fewer)})`, W - 8), yName: 'Probability of being cost-effective', yFmt: (v) => `${Math.round(100 * v)}%` });
  A.out.push(`<polyline points="${seq(121, (i) => { const k = (end * i) / 120; return `${f1(A.X(k))},${f1(A.Y(r.net(k).p))}`; }).join(' ')}" fill="none" stroke="#000" stroke-width="2"/>`);
  if (wtp > 0 && wtp <= end) { const p = r.net(wtp).p; A.out.push(`<line x1="${f1(A.X(wtp))}" x2="${f1(A.X(wtp))}" y1="${f1(A.Y(p))}" y2="${A.B}" stroke="#000" stroke-width="1" stroke-dasharray="4 4"/><circle cx="${f1(A.X(wtp))}" cy="${f1(A.Y(p))}" r="4.5"/>`); }
  return `${HEAD(W, H)}${A.out.join('')}</svg>`;
}
/** YLL and YLD of each group as bars on one scale. */
export function dalySvg(t, W = 640) {
  const rows = t.rows.filter((x) => x.ok), max = Math.max(...rows.map((x) => x.daly), 1e-9), L = 2, room = Math.max(...rows.map((x) => textWidth(years(x.daly)))) + 12, wide = W - L - room - 4, H = 34 + rows.length * 46, out = [], text = (x, y, s) => out.push(`<text x="${f1(x)}" y="${f1(y)}">${svgEsc(s)}</text>`);
  out.push(`<rect x="${L}" y="4" width="13" height="13" fill="#404040"/>`); text(L + 19, 15, 'Lost through death (YLL)'); const x2 = L + 19 + textWidth('Lost through death (YLL)') + 16, below = x2 + 19 + textWidth('Lived with disability (YLD)') > W;
  out.push(`<rect x="${below ? L : f1(x2)}" y="${below ? 22 : 4}" width="13" height="13" fill="#BFBFBF" stroke="#404040" stroke-width="0.8"/>`); text((below ? L : x2) + 19, below ? 33 : 15, 'Lived with disability (YLD)');
  const top = below ? 48 : 30;
  rows.forEach((x, i) => { const y = top + i * 46, a = (x.yll / max) * wide, b = (x.yld / max) * wide; text(L, y + 12, cut(x.name, W - 8)); if (a > 0) out.push(`<rect x="${L}" y="${y + 18}" width="${f1(a)}" height="16" fill="#404040"/>`); if (b > 0) out.push(`<rect x="${f1(L + a)}" y="${y + 18}" width="${f1(Math.max(b, 0.8))}" height="16" fill="#BFBFBF" stroke="#404040" stroke-width="0.8"/>`); text(L + a + b + 6, y + 31, years(x.daly)); });
  return `${HEAD(W, H + (below ? 18 : 0))}${out.join('')}</svg>`;
}
/** Mean utilities of two groups over time; the area between the lines is the difference in QALYs. */
export function utilitySvg(q, { a = 'New', b = 'Old' } = {}, W = 640) {
  const small = W < 420, all = [...q.a, ...q.b], end = q.months[q.months.length - 1], step = [1, 2, 3, 6, 12, 24, 60, 120].find((x) => end / x <= (small ? 5 : 9)) || 240, xs = seq(Math.ceil(end / step) + 1, (i) => i * step), lo = Math.min(...all) < 0 ? -1 : 0, ys = seq(lo ? 11 : 6, (i) => Math.round((lo + 0.2 * i) * 10) / 10), H = small ? 320 : 370;
  const A = frame({ W, H: H - 22, xs, ys, xName: 'Months', yName: '', yFmt: (v) => (v < 0 ? `\u2212${fixed(-v, 1)}` : fixed(v, 1)) }), P = (u) => q.months.map((m, i) => `${f1(A.X(m))},${f1(A.Y(u[i]))}`);
  A.out.push(`<polygon points="${[...P(q.a), ...P(q.b).reverse()].join(' ')}" fill="#000" fill-opacity="0.1"/>`, `<polyline points="${P(q.a).join(' ')}" fill="none" stroke="#000" stroke-width="2"/>`, `<polyline points="${P(q.b).join(' ')}" fill="none" stroke="#000" stroke-width="2" stroke-dasharray="6 4"/>`);
  q.months.forEach((m, i) => A.out.push(`<circle cx="${f1(A.X(m))}" cy="${f1(A.Y(q.b[i]))}" r="4" fill="#fff" stroke="#000" stroke-width="1.5"/>`, `<circle cx="${f1(A.X(m))}" cy="${f1(A.Y(q.a[i]))}" r="4"/>`));
  const w = (W - 8) / 2 - 34, key = (x, y, name, dash) => `<line x1="${x}" x2="${x + 24}" y1="${y}" y2="${y}" stroke="#000" stroke-width="2"${dash ? ' stroke-dasharray="6 4"' : ''}/><circle cx="${x + 12}" cy="${y}" r="4" ${dash ? 'fill="#fff" stroke="#000" stroke-width="1.5"' : ''}/><text x="${x + 30}" y="${y + 4.5}">${svgEsc(cut(name, w))}</text>`;
  return `${HEAD(W, H)}<text x="0" y="14">Mean utility</text>${key(2, 32, Cap(a), false)}${key(f1(W / 2 + 2), 32, Cap(b), true)}<g transform="translate(0 22)">${A.out.join('')}</g></svg>`;
}
