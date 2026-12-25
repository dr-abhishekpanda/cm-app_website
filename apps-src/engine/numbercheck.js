/* Check the numbers of a pasted draft against each other: percentages against their counts, p-values
 * against the test statistic and its degrees of freedom, confidence intervals against their estimate and
 * p-value, and the cells of pasted tables against the column totals. Rounding is allowed for: a printed
 * number stands for every value that rounds to it. The check compares what is written; it cannot tell
 * which of two numbers is wrong, or whether the analysis was right. Nothing is stored. */
import { readDraft, sentences, placeOf, even, excerpt } from './draftcheck.js';
import { normal, studentT, chiSquare, fDist } from './dist.js';
import { count, fixed, pValue, andList } from './format.js';

/* ------------------------------------------------- numbers as printed --- */

/** Letter for letter as in the draft: also superscript 2, a raised decimal point, and thousands set apart by a thin space. */
const flat = (t) => even(t.replace(/(\d)[\u00a0\u2009\u202f\u2060](?=\d{3}(?!\d))/g, '$1,')).replace(/\u00b2/g, '2').replace(/(\d)\u00b7(?=\d)/g, '$1.');
const num = (s) => Number(String(s).replace(/[,\s]/g, ''));
const dec = (s) => (/\.(\d+)/.exec(String(s))?.[1].length ?? 0);
const half = (s) => 0.5 * 10 ** -dec(s);
const EPS = 1e-9;
/** Every value that prints as s. */
const span = (s) => [num(s) - half(s), num(s) + half(s)];
const say = (x, d) => fixed(x, d);
const P = (p) => pValue(p).report;

/* --------------------------------------------------------- percentages --- */

/** How a printed percentage fits a count and its total: 'ok', 'near' (cut, or rounded the wrong way) or 'no'. */
export function fitOf(n, N, p) {
  const gap = Math.abs((100 * n) / N - num(p));
  return gap <= half(p) + EPS ? 'ok' : gap <= Math.max(2 * half(p), 0.05) + EPS ? 'near' : 'no';
}
/** For a count and total that belong together: a slip of a quarter of a percentage point or less changes nothing. */
const slight = (n, N, p) => Math.abs((100 * n) / N - num(p)) <= Math.max(2 * half(p), 0.25) + EPS;
/** The totals of which n is p%: [least, most]. */
export function totalsFor(n, p) {
  const [lo, hi] = span(p);
  return [Math.max(n, Math.ceil((100 * n) / hi - EPS)), lo > 0 ? Math.floor((100 * n) / lo + EPS) : Infinity];
}

const ONES = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const BELOW = `(?:${TENS.join('|')})(?:[- ](?:${ONES.slice(0, 9).join('|')}))?|${[...ONES].reverse().join('|')}`, WORD = `(?:${ONES.slice(0, 9).join('|')}) hundred(?:(?: and)? (?:${BELOW}))?|${BELOW}`;
/** "One hundred and forty-six" is 146; digits are read as they are. */
const read = (w) => {
  if (/\d/.test(w)) return num(w);
  const [, h, , rest] = /^(?:([a-z]+) hundred( and)?)?\s*(.*)$/.exec(w.toLowerCase()), [a, b] = rest.split(/[- ]/), t = TENS.indexOf(a);
  return (h ? 100 * (ONES.indexOf(h) + 1) : 0) + (t < 0 ? ONES.indexOf(a) + 1 : 20 + 10 * t + (b ? ONES.indexOf(b) + 1 : 0));
};
const INT = '(\\d{1,3}(?:,\\d{2,3})+|\\d+)', OF = '\\s*(?:\\/|\\bout of\\b|\\bof\\b)\\s*(?:(?:the|a total of|total|all|these|our)\\s+)*';
/** A percentage that is a share of people, not the level of an interval. */
const PCT = /(\d{1,3}(?:\.\d+)?)\s?(?:%|per ?cent\b)(?!\s*(?:-\s*)?(?:CIs?\b|C\.I|conf|cred|UI\b|PI\b|limits?|power|level|pred))/gi;
const UNIT = '(?:years?|yrs?|months?|weeks?|days?|hours?|h|minutes?|min|g|mg|kg|ml|cm|mm|m|km|mmhg|or (?:more|less|above|below|older|younger)|and (?:above|below|over|under|older)|times|points?|degrees?|items?|million|billion|thousand|lakhs?|crores?)';
const LEFT_OF = new RegExp(`${INT}${OF}${INT}(?:\\s+[A-Za-z][^(),.;:%\\d]{0,60})?\\s*[([,;:=]\\s*$`, 'i');
const WORD_OF = new RegExp(`\\b(${WORD})${OF}${INT}(?:\\s+[A-Za-z][^(),.;:%\\d]{0,60})?\\s*[([,;:=]\\s*$`, 'i');
const LEFT_IN = new RegExp(`(?:^|[^\\d.,])${INT}(?:\\s+[A-Za-z-]+){1,3}\\s+(?:in|among|from)\\s+(?:the\\s+)?${INT}(?:\\s+[A-Za-z][^(),.;:%\\d]{0,40})?\\s*[([]\\s*$`);
const LEFT_N = new RegExp(`(?:^|[^\\d.,])\\(?\\s*n\\s*=\\s*${INT}\\s*[,;:/]\\s*$`, 'i');
const LEFT_COUNT = new RegExp(`(?:^|[^A-Za-z\\d.,/-])${INT}((?:\\s+[A-Za-z][A-Za-z'-]*){0,5})\\s*[([]\\s*$`);
const LEFT_WORD = new RegExp(`(?:^|[^-A-Za-z])(${WORD})((?:\\s+[A-Za-z][A-Za-z'-]*){0,2})\\s*[([]\\s*$`, 'i');
const RIGHT_OF = new RegExp(`^\\s*[([,;]\\s*(?:n\\s*=\\s*)?${INT}${OF}${INT}\\b(?!\\s*%)`, 'i');
const RIGHT_N = new RegExp(`^\\s*[([,;]\\s*(?:n\\s*=\\s*)${INT}\\s*[)\\],;]`, 'i');
const RIGHT_COUNT = new RegExp(`^\\s*[([]\\s*${INT}\\s*[)\\]]`);
const THEN_OF = new RegExp(`^\\s*[)\\]]\\s*(?:(?:[A-Za-z-]+\\s+){0,4}out of|of)\\s+(?:(?:the|a total of|total|all|these|our)\\s+)*${INT}\\b(?!\\s*(?:%|\\.\\d|${UNIT}\\b))`, 'i');
const NOT_COUNT = new RegExp(`(?:\\b(?:\\d+|${WORD}) in|\\b(?:tables?|figures?|figs?\\.?|grade|stage|type|(?:geno|sero|sub)types?|clade|lineage|categor(?:y|ies)|level|score|cluster|site|arm|dose|quartile|tertile|quintile|parity|para|gravida|phase|class|group|aged?|ages|years?|version|day|week|visit|model|item|question|step|wave|round|than|least|most|over|under|above|below|to|of|the(?: remaining| other| total)?|these|all|among)|[-<>\\u2264\\u2265~])\\s*$`, 'i');
const PEOPLE = 'participants|patients|subjects|respondents|individuals|persons|people|women|men|males|females|boys|girls|children|adults|adolescents|infants|newborns|neonates|mothers|students|pupils|households|families|cases|controls|cultures|samples|isolates|specimens|records|reports|births|deaths|pregnancies|deliveries|admissions|villages|clusters|schools|beneficiaries|workers|nurses|doctors|teeth|eyes|studies|articles|trials|papers|reviews|surveys';
const SPELT = new RegExp(`\\b(${WORD})\\s+(?:[a-z-]+\\s+){0,3}(?:${PEOPLE})\\b`, 'gi');

/** Totals named in a text: "n = 320", "of 320", "320 women". */
export function totalsIn(text) {
  const t = flat(text), out = [];
  for (const re of [new RegExp(`\\bn\\s*=\\s*${INT}`, 'gi'), new RegExp(`\\b(?:of|among|from|total of|included|enrolled|recruited|studied|interviewed|surveyed|analy[sz]ed|screened|examined|tested|sample size (?:of|was|is)|sample of)\\s+(?:(?:the|these|all|a|total|remaining|our|selected|eligible)\\s+)*${INT}\\b(?!\\s*(?:%|\\.\\d|${UNIT}\\b))`, 'gi'), new RegExp(`(?:^|[^\\d.,])${INT}\\s+(?:[A-Za-z-]+\\s+){0,3}(?:${PEOPLE})\\b`, 'gi')])
    for (const m of t.matchAll(re)) { const v = num(m[1]); if (v >= 2) out.push(v); }
  for (const m of t.matchAll(SPELT)) if (read(m[1]) > 1) out.push(read(m[1]));
  return [...new Set(out)];
}

/** The percentages of a sentence: decided where the count and its total stand beside them, or with the totals that could belong to them. */
function percentsIn(sentence, before, place) {
  const s = flat(sentence), out = [], here = totalsIn(s), ints = [...s.matchAll(new RegExp(`(?:^|[^\\d.,])${INT}(?![\\d%]|\\.\\d|\\s*%)`, 'g'))].map((m) => num(m[1]));
  for (const m of s.matchAll(PCT)) {
    const p = m[1], left = s.slice(0, m.index), right = s.slice(m.index + m[0].length), at = { ...excerpt(sentence, { index: m.index, 0: m[0] }), place }, put = (verdict, text, more = {}) => out.push({ kind: 'percent', verdict, at, text, ...more });
    // The limit of an interval: "37.2% (95% CI 32.4 to 42.0%)".
    if (/\b(?:CIs?|C\.I\.?|UIs?|intervals?|limits?)\b(?:[^A-Za-z]|to|and){0,26}$/i.test(left) && /\d\s*%?\s*(?:-|to|and|,|;)\s*$/i.test(left)) continue;
    if (/^9[059]$/.test(p) && /^\s*[:,=]?\s*[([]?\s*-?\d+(?:\.\d+)?\s*%?\s*(?:-|to|,)\s*-?\d/.test(right)) continue; // "95% 0.025 to 0.088"
    let a = LEFT_OF.exec(left) || RIGHT_OF.exec(right) || WORD_OF.exec(left), n = null;
    // "CIN 2/3", "vision < 20/70": a name or a measure, not a share.
    if (a && !right.startsWith(a[0])) { const at = left.length - a[0].length + a[0].search(/\d/), was = left.slice(0, Math.max(0, at)); if (/^\s*\/|^\d+\s*\//.test(left.slice(Math.max(0, at))) && (/(?:[<>\u2264\u2265]|\b[A-Z]{2,})\s*$/.test(was) || NOT_COUNT.test(was))) a = null; }
    if (a && right.startsWith(a[0])) { const rest = right.slice(a[0].length); if (/^\s*[[(;,]?\s*\d+(?:\.\d+)?\s*%/.test(rest) || /^\s*[[(]/.test(rest) || /^[^)\]]*\d\s*(?:\/|of)\s*\d/.test(rest)) a = null; }
    if (!a) { const b = LEFT_IN.exec(left); if (b && fitOf(num(b[1]), num(b[2]), p) !== 'no') a = b; } // "56 errors in 775 results (7.2%)"
    if (a) {
      const [k, N] = [read(a[1]), num(a[2])], f = fitOf(k, N, p);
      if (k > N || N < 2) continue; // "2 of 1", or not a share at all
      if (f === 'ok') put('ok', `${count(k)} of ${count(N)} is ${p}%.`, { N }); else put(slight(k, N, p) ? 'round' : 'differs', `${count(k)} of ${count(N)} is ${say((100 * k) / N, Math.max(1, dec(p)))}%, not ${p}%.`, { N });
      continue;
    }
    let sure = true, of = null; // sure that the number is the count: "58.1% (18)" can also be a citation; `of`, the total that follows
    if ((a = LEFT_N.exec(left)) || (a = RIGHT_N.exec(right))) n = num(a[1]);
    else if ((a = LEFT_COUNT.exec(left)) && !NOT_COUNT.test(left.slice(0, a.index + a[0].indexOf(a[1]))) && !new RegExp(`^\\s+${UNIT}\\b`, 'i').test(a[2]) && /^\s*(?:[)\],;:]|of\b|$)/.test(right)) { n = num(a[1]); of = THEN_OF.exec(right); }
    else if ((a = LEFT_WORD.exec(left)) && !new RegExp(`^\\s+(?:${UNIT}|thirds?|quarters?|half|halves|fifths?|tenths?|in|of|or|to|per ?cent)\\b`, 'i').test(a[2]) && !NOT_COUNT.test(left.slice(0, a.index + a[0].indexOf(a[1]))) && !/hundred(?: and)?\s*$/i.test(left.slice(0, a.index + 1)) && /^\s*(?:[)\],;:]|$)/.test(right)) { n = read(a[1]); of = THEN_OF.exec(right); }
    else if ((a = RIGHT_COUNT.exec(right))) { n = num(a[1]); sure = false; }
    if (n === null || (n >= 1900 && n <= 2100 && !/\bn\s*=/.test(a[0]))) continue;
    if (num(p) > 100) { if (sure) put('differs', `${p}% is more than the whole.`); }
    else if (num(p) === 100) put('ok', `${count(n)} is all of ${count(n)}.`, { N: n });
    else if (n === 0) put(num(p) === 0 ? 'ok' : 'differs', num(p) === 0 ? '0 is 0%.' : `0 cannot be ${p}%.`);
    else out.push({ kind: 'percent', at, n, p, sure, part: /^\s*of\b/.test(right), of: of ? num(of[1]) : null, near: [...here, ...ints.filter((x) => x !== n), ...before] });
  }
  const open = out.filter((x) => !x.verdict), sum = open.reduce((t, x) => t + x.n, 0);
  if (open.length > 1) for (const x of open) { x.near.push(sum); if (!x.of && here.includes(sum)) x.of = sum; }
  return out;
}

/** Give each percentage without a total beside it one that fits: from its sentence, from the text, or the one that the other percentages share. */
function settlePercents(items, known, inTables = []) {
  const open = items.filter((x) => !x.verdict), uses = new Map();
  const fits = (x, N, how = 'ok') => (N > x.n || (N === x.n && num(x.p) === 100)) && fitOf(x.n, N, x.p) === how;
  const tried = new Set([...known, ...open.flatMap((x) => { const [lo, hi] = totalsFor(x.n, x.p); return hi - lo < 12 ? Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i) : []; })]);
  for (const N of tried) uses.set(N, open.filter((x) => fits(x, N)).length);
  const [shared, times] = [...uses].sort((a, b) => b[1] - a[1] || (known.includes(b[0]) ? 1 : 0) - (known.includes(a[0]) ? 1 : 0))[0] || [null, 0];
  const most = times >= 8 && times >= 0.7 * open.filter((x) => x.sure).length; // one total for most of the paper
  for (const x of open) {
    const N = x.near.find((v) => fits(x, v)) ?? known.find((v) => fits(x, v)) ?? (dec(x.p) ? inTables.find((v) => fits(x, v)) : undefined) ?? (times >= 3 && fits(x, shared) ? shared : undefined);
    if (N !== undefined) { x.verdict = 'ok'; x.N = N; x.text = `${count(x.n)} of ${count(N)} is ${x.p}%.`; continue; }
    if (!x.sure) { x.verdict = 'skip'; continue; }
    const cut = [...x.near, ...(times >= 3 ? [shared] : []), ...known].find((v) => fits(x, v, 'near')), d = Math.max(1, dec(x.p));
    if (cut !== undefined) { x.verdict = 'round'; x.N = cut; x.text = `${count(x.n)} of ${count(cut)} is ${say((100 * x.n) / cut, d)}%, not ${x.p}%.`; continue; }
    if (x.of && x.of >= x.n) { x.verdict = slight(x.n, x.of, x.p) ? 'round' : 'differs'; x.N = x.of; x.text = `${count(x.n)} of ${count(x.of)} is ${say((100 * x.n) / x.of, d)}%, not ${x.p}%.`; continue; }
    const [lo, hi] = totalsFor(x.n, x.p), main = most && shared > x.n ? ` Of ${count(shared)}, the total that fits most of your percentages, it is ${say((100 * x.n) / shared, d)}%.` : '';
    // No whole number has x.n as p%, even if p was cut: one of the two is wrong, or p is not a plain share.
    const never = x.n > 4 && !x.part && lo > hi && !Array.from({ length: 5 }, (_, i) => Math.round((100 * x.n) / num(x.p)) + i - 2).some((N) => N >= x.n && fitOf(x.n, N, x.p) !== 'no');
    if (main && slight(x.n, shared, x.p)) { x.verdict = 'round'; x.N = shared; x.text = `${count(x.n)} of ${count(shared)} is ${say((100 * x.n) / shared, d)}%, not ${x.p}%.`; continue; }
    x.verdict = main || never ? 'look' : 'unmatched';
    x.text = never ? `${count(x.n)} is not ${x.p}% of any whole number.${main}` : `${count(x.n)} is ${x.p}% of ${lo >= hi ? count(Math.round((100 * x.n) / num(x.p))) : `${count(lo)} to ${count(hi)}`}, and no such total is in the text.${main}`;
  }
  return items.filter((x) => x.verdict !== 'skip');
}

/* ------------------------------------------- p-values from statistics --- */

const PV = /\bp\s*(?:-?\s*values?)?\s*(?:(?:was|is|of|were|being)\s+)?(<\s*=|>\s*=|=|<|>|\u2264|\u2265|:|less than|greater than|more than)?\s*(0?\.\d+|0(?![\d.])|1(?:\.0+)?(?![\d.]))/i;
/** A printed p-value: { op: '=', '<' or '>', v: as printed }. */
function readP(text) {
  const m = PV.exec(text);
  if (!m) return null;
  const o = (m[1] || '=').replace(/\s/g, '').toLowerCase();
  const v = m[2].replace(/(\.\d\d)(\d*?)0+$/, (t, a, b) => (t.length > 4 ? a + b : t)); // "0.5800" was rounded to 0.58
  return { op: /^(<|less|\u2264)/.test(o) ? '<' : /^(>|greater|more|\u2265)/.test(o) ? '>' : '=', v, index: m.index, end: m.index + m[0].length };
}
const pText = ({ op, v }) => `p ${op} ${v}`;
/** Whether a printed p-value can stand for any value in [lo, hi]. */
export const pAgrees = ({ op, v }, [lo, hi]) => (op === '<' ? lo < num(v) + EPS : op === '>' ? hi > num(v) - EPS : num(v) === 0 ? lo < half(v) + EPS : num(v) - half(v) <= hi + EPS && num(v) + half(v) >= lo - EPS);
/** Significant at 5% by what is printed: true, false, or null if the print does not say. */
const claims = ({ op, v }) => (op === '<' ? (num(v) <= 0.05 ? true : null) : op === '>' ? (num(v) >= 0.05 ? false : null) : num(v) + half(v) <= 0.05 ? true : num(v) - half(v) > 0.05 ? false : null);
const shows = ([lo, hi]) => (hi <= 0.05 ? true : lo > 0.05 ? false : null);
const FLIP = ' That changes whether the result is significant at 5%.';

const B = '(?:^|[^A-Za-z0-9_])', EQ = '\\s*(?:=|:|was|of|is)\\s*', DF1 = '(?:\\s*[([]\\s*(?:d\\.?f\\.?\\s*[=:]?\\s*)?(\\d+(?:\\.\\d+)?)\\s*(?:[,;]\\s*n?\\s*=?\\s*[\\d,]+\\s*)?[)\\]])?';
const STATS = [
  { id: 't', re: new RegExp(`${B}(t)(?:[- ]?(?:value|statistics?|test|score))?${DF1}${EQ}(-?\\d[\\d,]*(?:\\.\\d+)?)`, 'g'), one: true, p: (x, [d]) => 2 * studentT.sf(x, d), name: (x, d) => `t(${d[0]}) = ${x}` },
  { id: 'F', re: new RegExp(`${B}(F)(?:[- ]?(?:value|statistics?|test|ratio))?\\s*[([]\\s*(\\d+(?:\\.\\d+)?)\\s*[,;]\\s*(\\d+(?:\\.\\d+)?)\\s*[)\\]]${EQ}(\\d[\\d,]*(?:\\.\\d+)?)`, 'g'), p: (x, [a, b]) => fDist.sf(x, a, b), name: (x, d) => `F(${d[0]}, ${d[1]}) = ${x}` },
  { id: 'chi', re: new RegExp(`${B}((?:[\u03c7\u03a7\uab53]|X)\\s*\\^?\\s*2\\^?|[Cc]hi[- ]?[Ss]quared?)(?:[- ]?(?:value|statistics?|test))?${DF1}${EQ}(\\d[\\d,]*(?:\\.\\d+)?)`, 'g'), p: (x, [d]) => chiSquare.sf(x, d), name: (x, d) => `\u03c7\u00b2(${d[0]}) = ${x}` },
  { id: 'z', re: new RegExp(`${B}([zZ])(?:[- ]?(?:value|statistics?|test|score))?${EQ}(-?\\d+(?:\\.\\d+)?)`, 'g'), one: true, p: (x) => 2 * normal.sf(x), name: (x) => `z = ${x}` },
];
const DFS = /\b(?:d\.?f\.?|degrees? of freedom)\s*(?:=|:|was|of|is)?\s*(\d+(?:\.\d+)?)/i;

function testsIn(sentence, place, oneSided) {
  const s = flat(sentence), found = [];
  if (/\bsample size\b|\bformula\b|\b(?:allowable|absolute|relative) (?:error|precision)\b/i.test(s) || /\b[dlLe]\s*=\s*\d/.test(s)) return [];
  for (const T of STATS) for (const m of s.matchAll(T.re)) { const g = m.slice(2); found.push({ T, at: m.index + m[0].indexOf(m[1]), end: m.index + m[0].length, x: g[g.length - 1], df: g.slice(0, -1).filter((v) => v !== undefined) }); }
  found.sort((a, b) => a.at - b.at);
  return found.flatMap((f, i) => {
    let rest = s.slice(f.end, Math.min(f.end + 70, found[i + 1]?.at ?? Infinity)); const shut = rest.search(/[)\]]/);
    /* p stands after the statistic, in the same bracket; or before it: "(P < 0.001, df = 3, \u03c7\u00b2 = 45.6)". */
    const before = s.slice(Math.max(0, f.at - 60), f.at).replace(/^.*[([;]/, ''), first = readP(before);
    if (first && /^[\s,]*(?:d\.?f\.?\s*[=:]?\s*\d+[\s,]*)?$/i.test(before.slice(first.end))) { rest = before; }
    else if (shut >= 0 && !/[([]/.test(rest.slice(0, shut))) rest = rest.slice(0, shut);
    const p = readP(rest);
    if (!p) return [];
    const { T, x } = f, a = Math.abs(num(x)), h = 2 * half(x), from = rest === before ? f.at - before.length + p.index : f.at, to = rest === before ? f.end : f.end + p.end, at = { ...excerpt(sentence, { index: from, 0: sentence.slice(from, to) }), place };
    let df = f.df; if (!df.length && T.id !== 'z') { const m = DFS.exec(rest) || DFS.exec(s.slice(Math.max(0, f.at - 25), f.at)); if (m) df = [m[1]]; }
    const range = (d) => [T.p(a + h, d.map(Number)), T.p(Math.max(0, a - h), d.map(Number))], item = (verdict, text) => [{ kind: 'test', verdict, at, text }];
    if (T.id !== 'z' && !df.length) {
      if (T.id === 'chi') {
        const k = Array.from({ length: 60 }, (_, j) => j + 1).find((d) => pAgrees(p, range([d])));
        return k === undefined ? item('look', `No degrees of freedom from 1 to 60 give ${pText(p)} for \u03c7\u00b2 = ${x}.`) : item('unmatched', `The degrees of freedom are not given; the p-value fits ${k === 1 ? '1 degree' : `${k} degrees`} of freedom.`);
      }
      const least = 2 * normal.sf(a + h); // t with endless degrees of freedom
      return p.op === '=' && num(p.v) + half(p.v) < least - EPS ? item('differs', `t = ${x} gives p of at least ${P(least).replace(/^p = /, '')}, whatever the degrees of freedom; the text gives ${pText(p)}.`) : item('unmatched', 'The degrees of freedom are not given, so the p-value cannot be worked out.');
    }
    const r = range(df), mid = T.p(a, df.map(Number)), name = T.name(x, df);
    if (pAgrees(p, r)) return item('ok', `${name} gives ${P(mid)}.`);
    if (T.one && pAgrees(p, r.map((v) => v / 2))) return oneSided ? item('ok', `${name} gives ${P(mid / 2)}, one-sided.`) : item('look', `${name} gives ${P(mid)}; ${pText(p)} fits a one-sided test. Say so if it was one.`);
    const c = claims(p), w = shows(r), flip = c !== null && w !== null && c !== w;
    if (!flip && p.op === '=' && pAgrees({ op: '=', v: p.v }, [r[0] - 2 * half(p.v), r[1] + 2 * half(p.v)]) && Math.abs(num(p.v) - mid) <= 0.1 * mid) return item('round', `${name} gives ${P(mid)}, not ${pText(p)}.`);
    return item('differs', `${name} gives ${P(mid)}, not ${pText(p)}.${flip ? FLIP : ''}`);
  });
}

/* ----------------------------------------------- confidence intervals --- */

const REAL = '(?:-\\s?)?(?:\\d{1,3}(?:,\\d{3})+(?!\\d)|\\d+)(?:\\.\\d+)?';
const CI = new RegExp(`(9[059](?:\\.\\d)?)\\s*%\\s*(?:-\\s*)?(?:CIs?|C\\.I\\.?|confidence\\s+intervals?(?:\\s*[([]CI[)\\]])?|CrIs?|UIs?|(?:credible|uncertainty) intervals?(?:\\s*[([]UI[)\\]])?)(\\s*[:=,]?\\s*[([]?\\s*(?:(?:of|from|was)\\s+)?)(${REAL})\\s*%?\\s*(?:to|--|-|,|;|and)\\s*(${REAL})`, 'g');
const SCALE = 'mm ?Hg|cm|kg|mm|ml|g|mg|%|per ?cent|(?:m?g|mmol|mol|IU|\u00b5g)\\/(?:d?L|kg|day)|years?|months?|weeks?|days?|hours?|minutes?|points?|units?|episodes?|times|kcal|beats?(?: per minute)?|percentage points?';
const EST = new RegExp(`((?:-\\s?)?\\d[\\d,]*(?:\\.\\d+)?)\\s*(${SCALE})?\\s*[([,;:]?\\s*(?:with (?:a )?)?$`);
const SHARE = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(%)\\s*[([]\\s*(?:n\\s*=\\s*)?${INT}\\s*(?:\\/|of|out of)\\s*${INT}\\s*[,;:]?\\s*$`);
/** Numbers that are not an estimate: a p-value, a sample size, I\u00b2, a denominator. */
const NOT_EST = /(?:\bp\s*(?:-?\s*values?)?\s*(?:(?:was|is|of|were)\s+)?[=<>\u2264\u2265:\s]*|\b(?:SD|SE|SEM)\s*[=:,]?\s*|\b[nNQ]\s*[=:]\s*|\bI\s*\^?2\^?\s*(?:=|:|was|of|,|<|>)?\s*|[\u03c4\u03c7]\s*\^?2\^?\s*[=:]?\s*|[/\u00b1]\s*|\b(?:of|df|d\.f\.)\s*=?\s*)$/i;
const RATIO = /\b(?:[acu]|adj\.?\s*)?(?:OR|RR|HR|PR|IRR|POR|PRR|SMR|DOR)s?\b|\b(?:[Oo]dds|[Rr]isk|[Hh]azards?|[Rr]ate|[Pp]revalence|[Ii]ncidence|[Mm]ortality|[Rr]eporting) [Rr]atios?\b|\b[Rr]elative [Rr]isks?\b/g;
const DIFF = /\b[Dd]ifferences?\b|\b(?:[SW]?MD|RD|ARR)s?\b|\b[Bb]eta\b|\u03b2|\b[Cc]oefficients?\b/g;
const lastAt = (re, t) => { let at = -1; for (const m of t.matchAll(re)) at = m.index; return at; };

function intervalsIn(sentence, place) {
  const s = flat(sentence), out = [];
  /* A hyphen set close after a word or a number is a dash, not a minus sign: "OR-1.86", "CI-1.03". */
  const signed = (t, i) => (t[0] === '-' && sentence[i] !== '\u2212' && (/[A-Za-z0-9)\]%]/.test(s[i - 1] || ' ') || /^-\s/.test(t)) ? t.replace(/^-\s*/, '') : t.replace(/^-\s+/, '-'));
  for (const m of s.matchAll(CI)) {
    const left = s.slice(0, m.index), level = m[1], atL = m.index + m[0].lastIndexOf(m[2] + m[3]) + m[2].length, H = m[4], hi = num(H);
    let L = signed(m[3], atL), lo = num(L);
    if (lo > hi && L !== m[3] && -lo <= hi) { L = `-${L}`; lo = -lo; } // the hyphen was a minus sign after all
    let e = SHARE.exec(left) || EST.exec(left), E = null;
    if (e && !NOT_EST.test(left.slice(0, e.index)) && !(/^(?:19|20)\d\d$/.test(e[1]) && !e[2])) E = signed(e[1], e.index); else e = null; // "by 2030 (95% UI ...)" 
    const at = e ? { ...excerpt(sentence, { index: e.index, 0: sentence.slice(e.index, m.index + m[0].length) }), place } : { ...excerpt(sentence, m), place }, item = (verdict, text) => out.push({ kind: 'interval', verdict, at, text });
    if (lo > hi) { item('differs', `The lower limit, ${L}, is above the upper limit, ${H}.`); continue; }
    // "in 6 months (95% CI 1.3 to 2.5%)", "per unit of IL-6 (95% CI ...)": an estimate is printed with decimals if its limits are.
    if (!e || (!dec(E) && dec(L) + dec(H)) || (/[A-Za-z]-?$/.test(left.slice(0, e.index)) && !/(?:^|[^A-Za-z])[acu]?(?:OR|RR|HR|PR|IRR|SMR|MD|SMD|WMD|RD)-?$/i.test(left.slice(0, e.index)))) continue;
    const est = num(E);
    if (est < lo - half(L) - half(E) || est > hi + half(H) + half(E)) {
      if (e[2] === '%' && hi <= 1 && est / 100 >= lo - half(L) && est / 100 <= hi + half(H)) item('look', `The estimate is a percentage and its interval, ${L} to ${H}, a proportion. Give both in the same unit.`);
      else if (-est >= lo && -est <= hi) item('look', `The estimate, ${E}, and its interval, ${L} to ${H}, have opposite signs. Give both the same way round.`);
      else item('differs', `The estimate, ${E}, lies outside its interval, ${L} to ${H}.`);
      continue;
    }
    const near = left.slice(Math.max(0, e.index - 90), e.index), r = lastAt(RATIO, near), d = lastAt(DIFF, near), kind = e[2] && d < 0 ? 'share' : r < 0 && d < 0 ? null : r > d ? 'ratio' : 'diff';
    const after = s.slice(m.index + m[0].length, m.index + m[0].length + 32), q = /^\s*%?\s*[)\]]?\s*[,;:([]?\s*(?:with\s+)?p\b/i.test(after) ? readP(after) : null;
    if (kind === null || kind === 'share' || /\bNN[TH]\w*\W*$/.test(near) || (kind === 'ratio' && !(lo > 0))) { item('ok', `The estimate lies inside its interval.`); continue; }
    const f = kind === 'ratio' ? Math.log : (v) => v, none = kind === 'ratio' ? 1 : 0, lowest = kind === 'ratio' ? 1e-9 : -Infinity;
    const [e0, e1, l0, l1, h0, h1] = [est - half(E), est + half(E), lo - half(L), lo + half(L), hi - half(H), hi + half(H)].map((v) => f(Math.max(v, lowest)));
    const wide = [(h0 - l1) / 2, (h1 - l0) / 2], mid = [(l0 + h0) / 2, (l1 + h1) / 2], off = Math.max(0, e0 - mid[1], mid[0] - e1), z = normal.isf((1 - num(level) / 100) / 2);
    // The p-value that the interval implies, for every value that prints as these numbers.
    const far = Math.max(Math.abs(e0 - f(none)), Math.abs(e1 - f(none))), nearest = e0 <= f(none) && e1 >= f(none) ? 0 : Math.min(Math.abs(e0 - f(none)), Math.abs(e1 - f(none)));
    const range = [2 * normal.sf((z * far) / Math.max(wide[0], 1e-12)), 2 * normal.sf((z * nearest) / wide[1])], excludes = lo > none + half(L) ? true : hi < none - half(H) ? true : lo < none - half(L) && hi > none + half(H) ? false : null;
    const c = q ? claims(q) : null;
    if (q && num(level) === 95 && c !== null && excludes !== null && c !== excludes) { item('differs', `The interval ${excludes ? 'excludes' : 'includes'} ${none}, which goes with p ${excludes ? 'below' : 'above'} 0.05; the text gives ${pText(q)}.`); continue; }
    if (off > 0.2 * wide[1]) { item('look', `The estimate is not in the middle of its interval${kind === 'ratio' ? ' on the log scale' : ''}, where the usual methods put it. Check the three numbers; exact and bootstrap intervals can differ.`); continue; }
    if (q && q.op === '=' && !pAgrees(q, [range[0] / 3, range[1] * 3]) && Math.min(Math.abs(num(q.v) - range[0]), Math.abs(num(q.v) - range[1])) > 0.02) { item('look', `The interval implies p of about ${P(2 * normal.sf((z * Math.abs(f(est) - f(none))) / ((f(hi) - f(lo)) / 2))).replace(/^p [=<] /, (t) => (t.includes('<') ? 'less than ' : ''))}; the text gives ${pText(q)}.`); continue; }
    item('ok', `The estimate, the interval${q ? ' and the p-value' : ''} fit together.`);
  }
  return out;
}

/* ------------------------------------------------------ pasted tables --- */

/** Tables pasted from Word or Excel: runs of lines whose cells are set apart by tabs, with the caption before them: [{ title, rows }]. */
export function tablesIn(raw) {
  const lines = String(raw ?? '').replace(/\r\n?/g, '\n').split('\n'), out = [];
  let run = null, caption = '';
  for (let i = 0; i <= lines.length; i++) {
    const l = lines[i] ?? '';
    if (l.includes('\t')) { if (!run) run = { title: caption, rows: [] }; run.rows.push(l.split('\t').map((c) => c.replace(/\s+/g, ' ').trim())); continue; }
    // A row of one cell, such as the name of a group of rows, does not end a table.
    if (run && l.trim() && l.length < 70 && (lines[i + 1] || '').includes('\t') && !/^\s*(table|fig)/i.test(l)) { run.rows.push([l.replace(/\s+/g, ' ').trim()]); continue; }
    if (run) { if (run.rows.length > 2) out.push(run); run = null; caption = ''; }
    if (/^\s*(supplementary )?table\b/i.test(l)) caption = l.replace(/\s+/g, ' ').trim(); else if (l.trim()) caption = '';
  }
  return out;
}
const CELL = new RegExp(`^${INT}\\s*[([]\\s*(\\d{1,3}(?:\\.\\d+)?)\\s*%?\\s*[)\\]]\\s*[^\\d\\s]{0,3}$`), WHOLE = new RegExp(`^${INT}$`), PERCENT = /^(\d{1,3}(?:\.\d+)?)\s*%?$/;
const MEANS = /\b(mean|median|s\.?d\.?|iqr|range|average|score|quartiles?)\b|\u00b1/i;
/** The name of a row that ends in a unit: its cells are a mean with its SD, not a count. */
const MEASURE = /[(,]\s*(?:in )?(?:mm ?hg|kg(?:\/m\^?[2\u00b2]\^?)?|cm|m?g\/d?l|[mu\u00b5]?mol\/l|years?|yrs?|months?|weeks?|days?|hours?|min(?:ute)?s?|beats?\/min|bpm)\s*\)?\s*[*\u2020]?$/i;
const NEQ = new RegExp(`\\bn\\s*=\\s*${INT}`, 'gi');

/** The counts of a table with their percentages: "45 (36.3)" in one cell, or a column of numbers beside one of percentages. */
function cellsOf(rows) {
  const cells = [], width = Math.max(...rows.map((r) => r.length)), pctCol = new Set();
  const first = rows.findIndex((r) => r.slice(1).some((c) => CELL.test(flat(c)) || (WHOLE.test(flat(c)) && num(flat(c)) < 1e7))), head = rows.slice(0, Math.max(1, first));
  for (let j = 2; j < width; j++) if (head.some((r) => /(^|[^\d.])%|\bper ?cent/i.test(r[j] || ''))) pctCol.add(j);
  rows.forEach((r, i) => {
    if (i < first || MEANS.test(r[0]) || MEASURE.test(r[0]) || MEANS.test(rows.slice(0, i).reverse().find((q) => q.filter(Boolean).length === 1)?.[0] || '')) return;
    for (let j = 1; j < r.length; j++) {
      const m = CELL.exec(flat(r[j]));
      if (m) { cells.push({ i, j, n: num(m[1]), p: m[2], text: r[j] }); continue; }
      if (pctCol.has(j) && WHOLE.test(flat(r[j - 1] || '')) && PERCENT.test(flat(r[j]))) cells.push({ i, j: j - 1, n: num(flat(r[j - 1])), p: PERCENT.exec(flat(r[j]))[1], text: `${r[j - 1]}, ${r[j]}` });
    }
  });
  return { cells: cells.filter((c) => num(c.p) <= 100), head, first };
}
/** The cells of one table against the totals of its columns, or of its rows. */
function tableItems(table, no, known) {
  const { cells, head } = cellsOf(table.rows), named = [...[table.title, ...head.flat()].join(' | ').replace(/\u00a0/g, ' ').matchAll(NEQ)].map((m) => num(m[1])), out = [];
  const place = /^\s*(?:supplementary )?table\s+(?:no\.?\s*)?\S+/i.exec(table.title)?.[0].replace(/[.:]$/, '') || `Pasted table ${no}`, label = (c) => { const r = table.rows[c.i][0]; return r || table.rows.slice(0, c.i).reverse().find((q) => q[0])?.[0] || `row ${c.i + 1}`; };
  /* "Investigated (n = 86)" as the name of a row or of a group gives the total of its rows. */
  const byRow = []; { let N = null; table.rows.forEach((r, i) => { const m = [...flat(r[0] || '').matchAll(NEQ)][0]; if (m) N = num(m[1]); else if (r.filter(Boolean).length === 1) N = null; byRow[i] = N; }); }
  const isTotal = (c) => /^\s*(grand |sub-?)?total\b/i.test(table.rows[c.i][0] || '');
  const good = (c, N) => N >= c.n && fitOf(c.n, N, c.p) !== 'no', at = (c) => ({ place: `${place}, ${label(c).slice(0, 60)}`, before: '', match: c.text, after: '' });
  const cols = [...new Set(cells.map((c) => c.j))].map((j) => {
    const own = cells.filter((c) => c.j === j && c.n > 0 && !isTotal(c)), total = table.rows.map((r) => (/^\s*(grand )?total\b/i.test(r[0] || '') ? num((/^\s*([\d,]+)/.exec(flat(r[j] || '')) || [])[1]) : NaN)).find((v) => v > 0), inHead = [...head.map((r) => r[j] || '').join(' ').matchAll(NEQ)].map((m) => num(m[1]));
    const tight = [...own].sort((a, b) => b.n - a.n).slice(0, 4).flatMap((c) => { const [lo, hi] = totalsFor(c.n, c.p); return hi - lo < 25 ? Array.from({ length: Math.max(0, hi - lo + 1) }, (_, k) => lo + k) : []; });
    let best = null;
    for (const N of new Set([...inHead, ...(total ? [total] : []), ...named, ...tight, ...known])) { const k = own.filter((c) => good(c, N)).length; if (!best || k > best.k) best = { N, k, told: inHead.includes(N) || N === total || named.includes(N) }; }
    return { j, own, best };
  });
  /* The percentages of a row can be shares of that row's sum instead. */
  const rowsum = new Map(); for (const c of cells) rowsum.set(c.i, (rowsum.get(c.i) || 0) + c.n);
  const several = cells.filter((c) => !isTotal(c) && cells.some((d) => d.i === c.i && d.j !== c.j)), inRow = (c) => [rowsum.get(c.i), rowsum.get(c.i) / 2].some((N) => Number.isInteger(N) && good(c, N)), rowFit = several.filter(inRow).length;
  const colFit = cols.reduce((t, c) => t + (c.best?.k || 0), 0);
  if (cells.length < 4) return [];
  /* Where answers are missing, the categories of one question add up to a total of their own: a run of rows that are shares of their sum. */
  const ownSum = (own, k) => { for (let a = k; a >= 0 && k - a < 14; a--) { let S = 0; for (let b = a; b < own.length && b - a < 15; b++) { S += own[b].n; if (b >= k && b > a && own.slice(a, b + 1).every((c) => good(c, S))) return S; } } return null; };
  const verdictOf = (c, N) => (slight(c.n, N, c.p) ? 'round' : 'look'), told = (c, N) => `${count(c.n)} of ${count(N)} is ${say((100 * c.n) / N, Math.max(1, dec(c.p)))}%, not ${c.p}%.`;
  if (several.length >= 6 && rowFit >= 0.75 * several.length && rowFit > colFit) {
    for (const c of several) {
      const N = rowsum.get(c.i), col = cols.find((x) => x.j === c.j), k = col.own.indexOf(c), ok = inRow(c) || (byRow[c.i] && good(c, byRow[c.i])) || (k >= 0 && !!ownSum(col.own, k));
      out.push({ kind: 'table', verdict: ok ? 'ok' : verdictOf(c, N), at: at(c), text: ok ? `${count(c.n)} is ${c.p}% of its row.` : `${told(c, N)} The other percentages of the table are shares of their row.` });
    }
    return out;
  }
  /* A row can be a share of a row above it ("Sought care, 43 (49.4)" under "Injured, 87"), and several rows can share another total that the table does not give. */
  const others = (own, bad) => {
    const out = new Map();
    for (const k of bad) { const up = own.slice(Math.max(0, k - 8), k).reverse().find((d, i) => d.n > own[k].n && (dec(own[k].p) || i === 0) && fitOf(own[k].n, d.n, own[k].p) === 'ok'); if (up) out.set(k, up.n); }
    const left = bad.filter((k) => !out.has(k)), tried = new Set(left.flatMap((k) => { const [lo, hi] = totalsFor(own[k].n, own[k].p); return hi - lo < 25 ? Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i) : []; }));
    let N2 = null, fits = [];
    for (const N of tried) { const f = left.filter((k) => own[k].n < N && good(own[k], N)); if (f.length > fits.length) { N2 = N; fits = f; } }
    if (fits.length >= (fits.some((k) => dec(own[k].p)) ? 3 : 5)) for (const k of fits) out.set(k, N2);
    return out;
  };
  for (const { own, best } of cols) {
    if (own.length < 4 || !best) continue;
    const sums = own.map((c, k) => (good(c, best.N) ? best.N : byRow[c.i] && good(c, byRow[c.i]) ? byRow[c.i] : ownSum(own, k)));
    for (const [k, N] of others(own, sums.flatMap((v, k) => (v ? [] : [k])))) sums[k] = N;
    const fit = sums.filter(Boolean).length;
    if (fit < 0.7 * own.length) { out.push({ kind: 'table', verdict: 'unmatched', at: { place, before: '', match: own[0].text, after: '' }, text: `Most percentages of this column fit neither one total nor the sum of their group (${count(best.k)} of ${count(own.length)} fit ${count(best.N)}). Say below the table what they are percentages of, and whether they are weighted.` }); continue; }
    own.forEach((c, k) => {
      const N = sums[k];
      // More than the total, or the total itself with another percentage: not a count of this column.
      if (!N && c.n >= best.N) return;
      out.push({ kind: 'table', verdict: N ? 'ok' : verdictOf(c, best.N), at: at(c), text: N ? `${count(c.n)} of ${count(N)} is ${c.p}%.` : `${told(c, best.N)} The other percentages of this column fit ${count(best.N)}. If some answers are missing here, give the total of this row.` });
    });
  }
  return out;
}

/* -------------------------------------------- the abstract and the paper --- */

const ANY = /\d[\d,]*(?:\.\d+)?/g;
/** Numbers of the abstract that stand nowhere in the rest of the paper, its tables included. A rounded number is found by a longer one. */
function strayNumbers(draft, raw) {
  const own = draft.paras.filter((p) => p.part === 'abstract'), rest = draft.paras.filter((p) => p.part !== 'abstract' && p.part !== 'other');
  if (!own.length || rest.reduce((t, p) => t + p.text.length, 0) < 800) return null;
  const cells = String(raw).split(/\r?\n/).filter((l) => /\S\t+\S/.test(l)), all = new Map();
  for (const t of [...rest.map((p) => p.text), ...cells]) for (const m of flat(t).replace(/(\d) (?=\d{3}(?!\d))/g, '$1,').matchAll(ANY)) { const v = num(m[0].replace(/,+$/, '')); all.set(v, Math.max(all.get(v) ?? 0, dec(m[0]))); }
  const values = [...all], items = []; let looked = 0, missing = 0;
  for (const p of own) for (const s of sentences(p.text)) {
    // Citations, links and registration numbers are blanked, letter for letter.
    const f = flat(s).replace(/\[[\d\s,;-]+\]|\bhttps?:\S+|\b10\.\d{4,}\/\S+|\b(?:CTRI|NCT|CRD|ISRCTN|ACTRN|PACTR)\S*/g, (t) => ' '.repeat(t.length)), miss = [];
    for (const m of f.matchAll(ANY)) {
      const t = m[0].replace(/,+$/, ''), v = num(t), d = dec(t), left = f.slice(0, m.index), right = f.slice(m.index + t.length);
      // Not a result: a level, a year, a small count, part of a name such as NFHS-5
      if ((v < 10 && !d) || (!d && v >= 1900 && v <= 2099) || /^\s*%\s*(-\s*)?(CI|confidence|level|power|cred)/i.test(right) || /[A-Za-z]-?$|(^|[^A-Za-z])(?!(?:CIs?|[A-Z]?ORs?|RRs?|[A-Z]?HRs?|[A-Z]?PRs?|IRR|[SW]?MD|SDs?|SEM?|IQR|RD|NNT)[ /-]?$)[A-Z]{2,}[ /-]?$|\d\/$|\d{5,}-$|#\s*$/.test(left) || (/\d-$/.test(left) && (/^-\d/.test(right) || /^\d{5,}$/.test(t))) || /^(\/|-?[A-Za-z]{1,2}\d|\s*(million|billion|lakhs?|crores?|thousand)\b)/.test(right)) continue;
      looked += 1;
      if (!all.has(v) && !values.some(([x, e]) => e > d && Math.abs(x - v) <= half(t) + EPS)) miss.push({ t, at: m.index });
    }
    if (!miss.length) continue;
    missing += miss.length;
    const list = [...new Set(miss.map((x) => x.t))];
    items.push({ kind: 'abstract', verdict: 'look', at: { ...excerpt(s, { index: miss[0].at, 0: s.slice(miss[0].at, miss[0].at + miss[0].t.length) }), place: 'Abstract' }, text: `${list.length > 9 ? `${list.slice(0, 8).join(', ')} and ${count(list.length - 8)} more` : andList(list)} ${list.length > 1 ? 'are' : 'is'} not in the rest of the paper.` });
  }
  return { looked, missing, items };
}

/** "10 503" with a plain space, in a paper that writes its thousands so and hardly uses commas: the space is marked, and read as a comma. */
function spaced(t) {
  const re = /(^|[^\d.,])(\d{1,3}) (?=\d{3}(?![\d.]))/g;
  const n = (t.match(re) || []).length;
  return n > 2 && n > (t.match(/\d,\d{3}(?!\d)/g) || []).length ? t.replace(re, '$1$2\u2060') : t;
}

/* ------------------------------------------------------------ the check --- */

export const KINDS = [['percent', 'Percentages in the text'], ['table', 'Percentages in tables'], ['test', 'p-values from a test statistic'], ['interval', 'Confidence intervals'], ['abstract', 'Numbers of the abstract']];
/** How serious each verdict is: a number that cannot be right, one to look at again, one that could not be checked. */
export const LEVELS = [['differs', 'wrong'], ['look', 'look'], ['round', 'round'], ['unmatched', 'open'], ['ok', 'ok']];

/**
 * Check the numbers of a draft pasted as text: { draft, tables, items, sums }. Each item is
 * { kind, verdict, at: { place, before, match, after }, text, also }, where `also` names the other
 * places in which the same words stand. Verdicts: 'differs' (the numbers contradict each other), 'look'
 * (unusual, or it fits only on a condition), 'round' (the last digit is off), 'unmatched' (what is
 * needed for the check is not in the text) and 'ok'.
 */
export function checkNumbers(raw) {
  const text = spaced(String(raw ?? '')), draft = readDraft(text), tables = tablesIn(text), known = totalsIn(draft.paras.map((p) => p.text).join('\n')), oneSided = /\bone[- ](?:sided|tailed)\b/i.test(text), found = [];
  for (const p of draft.paras) {
    let before = []; const place = placeOf(p);
    for (const s of sentences(p.text)) { found.push(...percentsIn(s, before, place), ...testsIn(s, place, oneSided), ...intervalsIn(s, place)); before = [...totalsIn(s), ...before].slice(0, 12); }
  }
  tables.forEach((t, i) => found.push(...tableItems(t, i + 1, known)));
  const stray = strayNumbers(draft, text), items = [], seen = new Map(), sums = Object.fromEntries(KINDS.map(([k]) => [k, { all: 0, differs: 0, look: 0, round: 0, unmatched: 0, ok: 0 }]));
  const inTables = tables.flatMap((t) => cellsOf(t.rows).cells.map((c) => c.n)).filter((n) => n > 9);
  for (const x of [...settlePercents(found, known, inTables), ...(stray?.items || [])]) {
    const { kind, verdict, at, text: words } = x, key = `${kind}|${verdict}|${at.match}|${words}`, twin = kind === 'table' ? null : seen.get(key);
    if (twin) { if (at.place !== twin.at.place && !twin.also.includes(at.place)) twin.also.push(at.place); continue; }
    sums[kind].all += 1; sums[kind][verdict] += 1;
    const plain = (t) => t.replace(/\u2060/g, ' '), item = { kind, verdict, at: { place: at.place, before: plain(at.before), match: plain(at.match), after: plain(at.after) }, text: words, also: [] };
    seen.set(key, item); items.push(item);
  }
  if (stray) Object.assign(sums.abstract, { all: stray.looked, look: stray.missing, ok: stray.looked - stray.missing });
  return { draft, tables: tables.length, items, sums, looked: Object.values(sums).reduce((t, x) => t + x.all, 0) };
}

/** A short made-up draft with mistakes put in on purpose. */
export const NUMBERS_EXAMPLE = [
  'Effect of iron tablets on anaemia among women of a rural block: a cross-sectional study (made-up example)', '',
  'Abstract', '',
  'Background: Anemia is common among women. Methods: We surveyed 302 women aged 15 to 49 years in 2025. Results: Anaemia was found in 58.1% (95% CI 52.6 to 63.4), and more often among those with a low BMI (p < 0.05). Conclusion: Not taking iron tablets led to anaemia.', '',
  'Introduction', '',
  'Anaemia lowers the capacity to work [1]. Few data are available from tribal blocks [3], and women with a low body mass index (BMI) may need more iron [2].', '',
  'Methods', '',
  'A cross-sectional study was done among women aged 15 to 49 years in 16 villages from January to June 2025. The sample size was worked out with P = 0.5 and L = 0.06. Haemoglobin was measured with a HemoCue. A multivariate logistic regression was used, and p < 0.05 was considered significant.', '',
  'Results', '',
  'Of the 320 women, 186 (58.1%) had anaemia. The mean haemoglobin was 11.4 \u00b1 1.6 g/dL. Anaemia was found in 102 of 150 women with a low BMI (68.0%) and in 84 of 170 others (59.4%). Mean haemoglobin was lower in women with a low BMI, t(318) = 2.41, p = 0.16. Women who had not taken iron tablets were 2.1 times more likely to have anaemia (AOR 2.14, 95% CI 1.31 to 1.96, p = 0.000). Schooling was significantly associated with anaemia (Table 1). There was no difference by residence (p = 0.21).', '',
  'Table 1. Women by schooling and anaemia (n = 320)',
  'Characteristic\tAnaemia (n = 186)\tNo anaemia (n = 134)',
  'Schooling', 'None\t74 (39.8)\t32 (23.9)', 'Primary\t63 (33.9)\t41 (30.6)', 'Secondary or more\t49 (29.3)\t61 (45.5)',
  'Residence', 'Village centre\t104 (55.9)\t81 (60.4)', 'Hamlet\t82 (44.1)\t53 (39.6)', '',
  'Discussion', '',
  'More than half of the women had anaemia, as in other surveys [4,5]. To our knowledge, this is the first study of its kind in the district. The hemoglobin of women with a low BMI was lower. The PHC staff can use these findings.', '',
  'References', '', '1. A made-up reference. 2020.', '2. A made-up reference. 2021.', '3. A made-up reference. 2022.', '4. A made-up reference. 2023.', '5. A made-up reference. 2024.', '6. A made-up reference. 2025.',
].join('\n');
