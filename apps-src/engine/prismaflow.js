/* The PRISMA 2020 flow diagram (Page and colleagues 2021, figure 1): how many records a review found and
 * what became of them. The numbers are checked against each other, a box left empty is worked out where
 * the others allow it, and the diagram comes as an SVG in black, white and grey, in our own drawing. */
import { FONT, LINE, PAD, wrap, boxHeight, svgEsc as esc } from './svgtext.js';
import { count as say, andList } from './format.js';

const has = (x) => String(x ?? '').trim() !== '';
const trim = (x) => String(x ?? '').trim();
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const list = (x) => (Array.isArray(x) ? x.map(obj) : []);
/** A count as typed: null if blank, NaN if it is not a whole number. "1,284" is read as 1284. */
const read = (x) => { const t = trim(x).replace(/[,\s\u00a0]/g, ''); return t === '' ? null : /^\d{1,9}$/.test(t) ? Number(t) : NaN; };
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
/** The sum of the counts given, or null if none was. */
const total = (xs) => { const g = xs.filter((x) => x !== null); return g.length ? sum(g) : null; };

const NAMES = {
  dup: 'duplicates removed', auto: 'records marked as ineligible by automation tools', gone: 'records removed for other reasons',
  screened: 'records screened', out: 'records excluded', sought: 'reports sought', missing: 'reports not retrieved', assessed: 'reports assessed',
  xsought: 'reports sought from other sources', xmissing: 'reports not retrieved from other sources', xassessed: 'reports assessed from other sources',
  studies: 'studies included', reports: 'reports of included studies', oldStudies: 'studies in the previous version', oldReports: 'reports in the previous version',
};

/**
 * Read and check the counts. f holds text fields: databases, registers and sources as [{ name, n }];
 * dup, auto, gone; screened, out; sought, missing; assessed; reasons as [{ why, n }]; the same for other
 * sources as xsought, xmissing, xassessed, xreasons, used only when `more` is on; studies, reports; and
 * oldStudies, oldReports, used only when `update` is on.
 * Returns { v, made, databases, registers, sources, reasons, xreasons, more, update, errors, checks }:
 * v has every number (null when unknown), made the names of those worked out here.
 */
export function readFlow(f = {}) {
  const errors = [], made = new Set(), v = {};
  const bad = (what) => errors.push(`Enter a whole number for ${what}.`);
  const rows = (xs, key, fallback) => list(xs).map((r, i) => ({ name: trim(r[key]) || (has(r.n) ? `${fallback} ${i + 1}` : ''), n: read(r.n) })).filter((r) => r.name || r.n !== null);
  const more = f.more === true, update = f.update === true;
  const databases = rows(f.databases, 'name', 'Database'), registers = rows(f.registers, 'name', 'Register');
  const sources = more ? rows(f.sources, 'name', 'Source') : [], reasons = rows(f.reasons, 'why', 'Reason'), xreasons = more ? rows(f.xreasons, 'why', 'Reason') : [];
  for (const r of [...databases, ...registers, ...sources, ...reasons, ...xreasons]) if (Number.isNaN(r.n)) { bad(`"${r.name}"`); r.n = null; }
  for (const k of Object.keys(NAMES)) {
    v[k] = (k[0] === 'x' && !more) || (k.startsWith('old') && !update) ? null : read(f[k]);
    if (Number.isNaN(v[k])) { bad(NAMES[k]); v[k] = null; }
  }
  /** Fill an empty box from the others. */
  const fill = (k, x) => { if (v[k] === null && x !== null && x >= 0) { v[k] = x; made.add(k); } };
  const less = (a, b) => (a === null ? null : a - (b ?? 0));
  v.inDatabases = total(databases.map((r) => r.n));
  v.inRegisters = total(registers.map((r) => r.n));
  v.found = total([v.inDatabases, v.inRegisters]);
  v.removed = total([v.dup, v.auto, v.gone]);
  fill('screened', less(v.found, v.removed));
  fill('sought', v.out === null ? null : less(v.screened, v.out));
  fill('assessed', less(v.sought, v.missing));
  v.dropped = total(reasons.map((r) => r.n));
  v.kept = v.dropped === null ? null : less(v.assessed, v.dropped);
  if (more) {
    v.xfound = total(sources.map((r) => r.n));
    fill('xsought', v.xfound);
    fill('xassessed', less(v.xsought, v.xmissing));
    v.xdropped = total(xreasons.map((r) => r.n));
    v.xkept = v.xassessed === null ? null : less(v.xassessed, v.xdropped);
  }
  // Every report that was assessed and not excluded belongs to an included study.
  v.left = v.kept === null || (more && v.xkept === null) ? null : v.kept + (more ? v.xkept : 0);
  fill('reports', v.left);
  v.allStudies = update && v.studies !== null && v.oldStudies !== null ? v.studies + v.oldStudies : null;
  v.allReports = update && v.reports !== null && v.oldReports !== null ? v.reports + v.oldReports : null;
  return { v, made: [...made], databases, registers, sources, reasons, xreasons, more, update, errors, checks: errors.length ? [] : flowChecks({ v, made, databases, registers, reasons, xreasons, more }) };
}

function flowChecks({ v, made, databases, registers, reasons, xreasons, more }) {
  const out = [], known = (...xs) => xs.every((x) => x !== null);
  /** One line for each step whose numbers were all typed. */
  const step = (k, right, how) => {
    if (made.has(k) || !known(v[k], right)) return;
    out.push(v[k] === right ? { ok: true, text: `${NAMES[k][0].toUpperCase()}${NAMES[k].slice(1)}: ${say(v[k])}, as the numbers before it give.` }
      : { ok: false, text: `You typed ${say(v[k])} ${NAMES[k]}, but ${how} gives ${say(right)}.` });
  };
  const minus = (a, b) => (a === null ? null : a - (b ?? 0));
  if (v.found !== null && v.removed !== null && v.removed > v.found) out.push({ ok: false, text: `More records were removed (${say(v.removed)}) than found (${say(v.found)}).` });
  else step('screened', minus(v.found, v.removed), `${say(v.found ?? 0)} found less ${say(v.removed ?? 0)} removed`);
  if (known(v.screened, v.out) && v.out > v.screened) out.push({ ok: false, text: `More records were excluded (${say(v.out)}) than screened (${say(v.screened)}).` });
  else if (v.out !== null) step('sought', minus(v.screened, v.out), `${say(v.screened ?? 0)} screened less ${say(v.out)} excluded`);
  if (known(v.sought, v.missing) && v.missing > v.sought) out.push({ ok: false, text: `More reports were not retrieved (${say(v.missing)}) than sought (${say(v.sought)}).` });
  else step('assessed', minus(v.sought, v.missing), `${say(v.sought ?? 0)} sought less ${say(v.missing ?? 0)} not retrieved`);
  if (known(v.assessed, v.dropped) && v.dropped > v.assessed) out.push({ ok: false, text: `More reports were excluded (${say(v.dropped)}) than assessed (${say(v.assessed)}).` });
  if (more) {
    if (known(v.xfound, v.xsought) && v.xsought > v.xfound) out.push({ ok: false, text: `More reports were sought from other sources (${say(v.xsought)}) than found there (${say(v.xfound)}).` });
    if (known(v.xsought, v.xmissing) && v.xmissing > v.xsought) out.push({ ok: false, text: `More reports from other sources were not retrieved (${say(v.xmissing)}) than sought (${say(v.xsought)}).` });
    else step('xassessed', minus(v.xsought, v.xmissing), `${say(v.xsought ?? 0)} sought less ${say(v.xmissing ?? 0)} not retrieved`);
    if (known(v.xassessed, v.xdropped) && v.xdropped > v.xassessed) out.push({ ok: false, text: `More reports from other sources were excluded (${say(v.xdropped)}) than assessed (${say(v.xassessed)}).` });
  }
  if (v.left !== null && v.left >= 0) step('reports', v.left, `${say(v.assessed ?? 0)}${more && v.xassessed ? ` and ${say(v.xassessed)}` : ''} assessed less ${say((v.dropped ?? 0) + (v.xdropped ?? 0))} excluded`);
  if (known(v.studies, v.reports) && v.studies > v.reports) out.push({ ok: false, text: `There are more studies (${say(v.studies)}) than reports of them (${say(v.reports)}). A study has at least one report; several reports can belong to one study.` });
  if (v.studies === null && known(v.reports)) out.push({ text: 'Give the number of studies included: reports of the same study count once.' });
  if ([...databases, ...registers].filter((r) => r.n !== null).length === 1 && databases[0]?.n !== null && /^databases?( \d+)?$/i.test(databases[0]?.name || '')) out.push({ text: 'PRISMA asks for the number of records from each database, not only the total.' });
  if ([...reasons, ...xreasons].some((r) => r.n !== null && /^Reason \d+$/.test(r.name))) out.push({ ok: false, text: 'Give the reason for each group of excluded reports.' });
  if (known(v.assessed, v.dropped, v.reports) && v.dropped === 0 && v.assessed > v.reports) out.push({ ok: false, text: 'Reports were excluded, but no reasons are given.' });
  return out;
}

/** A paragraph for the results section (PRISMA 2020, item 16a). */
export function flowText(r) {
  const { v } = r, s = [], were = (n) => (n === 1 ? 'was' : 'were'), one = (n, x) => `${say(n)} ${n === 1 ? x : `${x}s`}`;
  const low = (t) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t), why = (xs) => andList(xs.filter((x) => x.n).map((x) => `${low(x.name)} (n\u00a0=\u00a0${say(x.n)})`));
  const named = (xs) => andList(xs.filter((x) => x.n !== null).map((x) => `${x.name} ${say(x.n)}`));
  if (v.found === null) return '';
  const src = [...r.databases, ...r.registers].filter((x) => x.n !== null);
  s.push(`The search found ${one(v.found, 'record')}${src.length > 1 ? ` (${named(src)})` : src.length ? ` in ${src[0].name}` : ''}.`);
  const gone = [[v.dup, 'as duplicates'], [v.auto, 'by automation tools'], [v.gone, 'for other reasons']].filter(([n]) => n);
  if (v.screened !== null) s.push(`${gone.length ? `After ${say(v.removed)} ${were(v.removed)} removed${gone.length > 1 ? ` (${andList(gone.map(([n, how]) => `${say(n)} ${how}`))})` : ` ${gone[0][1]}`}, ` : ''}${say(v.screened)} ${were(v.screened)} screened${v.out !== null ? ` and ${say(v.out)} excluded` : ''}.`.replace(/^./, (c) => c.toUpperCase()));
  if (v.sought !== null) {
    s.push(`${v.missing ? `Of ${one(v.sought, 'report')} sought, ${say(v.missing)} could not be retrieved` : `${one(v.sought, 'report')} ${were(v.sought)} sought and retrieved`}.`);
    s.push(v.assessed === null ? '[INSERT: number] reports were assessed for eligibility.' : v.dropped ? `Of the ${say(v.assessed)} assessed for eligibility, ${say(v.dropped)} ${were(v.dropped)} excluded: ${why(r.reasons)}.` : `${one(v.assessed, 'report')} ${were(v.assessed)} assessed for eligibility.`);
  }
  if (r.more && v.xfound !== null) s.push(`Other sources gave ${one(v.xfound, 'record')} (${named(r.sources)}); ${say(v.xassessed ?? 0)} ${were(v.xassessed)} assessed${v.xdropped ? ` and ${say(v.xdropped)} excluded: ${why(r.xreasons)}` : ''}.`);
  const inc = `${v.studies === null ? '[INSERT: number]' : say(v.studies)} ${v.studies === 1 ? 'study' : 'studies'}${v.reports !== null && v.reports !== v.studies ? ` in ${one(v.reports, 'report')}` : ''}`;
  s.push(r.update ? `The update adds ${inc}${v.oldStudies !== null ? ` to the ${say(v.oldStudies)} of the previous version${v.allStudies !== null ? `, which makes ${say(v.allStudies)} in all` : ''}` : ''} (Figure 1).` : `The review includes ${inc} (Figure 1).`);
  return s.join(' ');
}

/* ------------------------------------------------------- the figure --- */

const n = (x) => (x === null || x === undefined ? '(n\u00a0=\u00a0\u00a0)' : `(n\u00a0=\u00a0${say(x)})`);

/** The flow diagram as an SVG string. */
export function prismaSvg(r) {
  if (!r || r.errors.length || r.v.found === null) return '';
  const { v, more, update } = r, M = 14, STRIP = 26, GAP = 12, AG = 30, ROW = 26;
  const MW = 236, SW = 236, XW = 196, PW = 176;
  const xPrev = M + STRIP + GAP, x0 = xPrev + (update ? PW + 28 : 0), xSide = x0 + MW + AG, xMore = xSide + SW + 28, xMoreSide = xMore + XW + AG;
  const width = (more ? xMoreSide + XW : xSide + SW) + M;
  const out = [], box = (x, y, w, h, ls, { bold = false, fill = '#fff', center = false } = {}) => {
    out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="#000" stroke-width="1"/>`);
    const top = y + (h - ls.length * LINE) / 2 + FONT - 1;
    ls.forEach((l, i) => out.push(`<text x="${center ? x + w / 2 : x + PAD + l.dx}" y="${top + i * LINE}"${center ? ' text-anchor="middle"' : ''}${bold || l.b ? ' font-weight="bold"' : ''}>${esc(l.t)}</text>`));
  };
  const line = (x1, y1, x2, y2, head = false) => out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="1"${head ? ' marker-end="url(#pf)"' : ''}/>`);
  const text = (items, w) => items.flatMap((t) => wrap(t, w));
  const dot = (xs) => xs.filter((x) => x.n !== null).map((x) => `\u2022 ${x.name} ${n(x.n)}`);

  /* What each box says. */
  const fromDb = [...(r.databases.length || !r.registers.length ? [`Databases ${n(v.inDatabases)}${r.databases.length > 1 ? ':' : ''}`, ...(r.databases.length > 1 ? dot(r.databases) : [])] : []), ...(r.registers.length ? [`Registers ${n(v.inRegisters)}${r.registers.length > 1 ? ':' : ''}`, ...(r.registers.length > 1 ? dot(r.registers) : [])] : [])];
  const one = r.databases.length === 1 && !r.registers.length;
  const removed = [`Duplicate records ${n(v.dup ?? 0)}`, ...(v.auto !== null ? [`Marked as ineligible by automation tools ${n(v.auto)}`] : []), ...(v.gone !== null ? [`Removed for other reasons ${n(v.gone)}`] : [])];
  const why = (xs, none) => (xs.length ? ['Reports excluded:', ...dot(xs)] : [`Reports excluded ${n(none)}`]);
  const T = {
    a: text([one ? `Records identified from ${r.databases[0].name} ${n(v.found)}` : 'Records identified from:', ...(one ? [] : fromDb)], MW),
    aSide: text(['Records removed before screening:', ...removed.map((t) => `\u2022 ${t}`)], SW),
    aMore: more ? text(['Records identified from:', ...(r.sources.length ? dot(r.sources) : [`Other sources ${n(null)}`])], XW) : [],
    b: text([`Records screened ${n(v.screened)}`], MW), bSide: text([`Records excluded ${n(v.out)}`], SW),
    c: text([`Reports sought for retrieval ${n(v.sought)}`], MW), cSide: text([`Reports not retrieved ${n(v.missing ?? 0)}`], SW),
    cMore: more ? text([`Reports sought for retrieval ${n(v.xsought)}`], XW) : [], cMoreSide: more ? text([`Reports not retrieved ${n(v.xmissing ?? 0)}`], XW) : [],
    d: text([`Reports assessed for eligibility ${n(v.assessed)}`], MW), dSide: text(why(r.reasons, v.dropped ?? (v.assessed !== null && v.reports !== null && !more ? v.assessed - v.reports : null)), SW),
    dMore: more ? text([`Reports assessed for eligibility ${n(v.xassessed)}`], XW) : [], dMoreSide: more ? text(why(r.xreasons, v.xdropped ?? 0), XW) : [],
    e: text([`${update ? 'New studies' : 'Studies'} included in review ${n(v.studies)}`, `Reports of ${update ? 'new ' : ''}included studies ${n(v.reports)}`], MW),
    f: update ? text([`Total studies included in review ${n(v.allStudies)}`, `Reports of total included studies ${n(v.allReports)}`], MW) : [],
    prev: update ? text([`Studies included in previous version of review ${n(v.oldStudies)}`, `Reports of studies included in previous version of review ${n(v.oldReports)}`], PW) : [],
  };
  const heads = [[x0, MW + AG + SW, `Identification of ${update ? 'new ' : ''}studies via databases and registers`], ...(more ? [[xMore, XW * 2 + AG, `Identification of ${update ? 'new ' : ''}studies via other methods`]] : []), ...(update ? [[xPrev, PW, 'Previous studies']] : [])]
    .map(([x, w, t]) => [x, w, wrap(t, w, 1.12)]);
  let y = M;
  const hh = Math.max(...heads.map(([, , ls]) => boxHeight(ls)));
  heads.forEach(([x, w, ls]) => box(x, y, w, hh, ls, { bold: true, fill: '#E6E6E6', center: true }));
  y += hh + 16;

  /* Rows: every box is centred on the middle of its row, so the side arrows run level. */
  const at = {}, row = (cells) => {
    const h = Math.max(...cells.filter(([, , ls]) => ls.length).map(([, , ls]) => boxHeight(ls)));
    for (const [key, x, ls, w] of cells) if (ls.length) { const bh = boxHeight(ls), by = y + (h - bh) / 2; at[key] = { x, w, y: by, b: by + bh, m: y + h / 2 }; box(x, by, w, bh, ls); }
    const top = y;
    y += h + ROW;
    return [top, top + h];
  };
  const A = row([['a', x0, T.a, MW], ['aSide', xSide, T.aSide, SW], ['aMore', xMore, T.aMore, XW], ['prev', xPrev, T.prev, PW]]);
  const B = row([['b', x0, T.b, MW], ['bSide', xSide, T.bSide, SW]]);
  row([['c', x0, T.c, MW], ['cSide', xSide, T.cSide, SW], ['cMore', xMore, T.cMore, XW], ['cMoreSide', xMoreSide, T.cMoreSide, XW]]);
  const D = row([['d', x0, T.d, MW], ['dSide', xSide, T.dSide, SW], ['dMore', xMore, T.dMore, XW], ['dMoreSide', xMoreSide, T.dMoreSide, XW]]);
  const E = row([['e', x0, T.e, MW]]);
  const F = update ? row([['f', x0, T.f, MW]]) : E;
  const down = (p, q) => line(at[p].x + at[p].w / 2, at[p].b, at[q].x + at[q].w / 2, at[q].y, true);
  const side = (p, q) => line(at[p].x + at[p].w, at[p].m, at[q].x, at[p].m, true);
  [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ...(update ? [['e', 'f']] : []), ...(more ? [['aMore', 'cMore'], ['cMore', 'dMore']] : [])].forEach(([p, q]) => down(p, q));
  [['a', 'aSide'], ['b', 'bSide'], ['c', 'cSide'], ['d', 'dSide'], ...(more ? [['cMore', 'cMoreSide'], ['dMore', 'dMoreSide']] : [])].forEach(([p, q]) => side(p, q));
  if (more) { const cx = at.dMore.x + at.dMore.w / 2; line(cx, at.dMore.b, cx, at.e.m); line(cx, at.e.m, at.e.x + at.e.w, at.e.m, true); }
  if (update) { const cx = at.prev.x + at.prev.w / 2; line(cx, at.prev.b, cx, at.f.m); line(cx, at.f.m, at.f.x, at.f.m, true); }

  /* The stages, up the left side. */
  for (const [t, from, to] of [['Identification', A[0], A[1]], ['Screening', B[0], D[1]], ['Included', E[0], F[1]]]) {
    const need = t.length * 7.4 + 10, h = Math.max(to - from, need), top = from - (h - (to - from)) / 2;
    out.push(`<rect x="${M}" y="${top}" width="${STRIP}" height="${h}" fill="#E6E6E6" stroke="#000" stroke-width="1"/>`);
    out.push(`<text transform="translate(${M + STRIP / 2 + 4.5} ${top + h / 2}) rotate(-90)" text-anchor="middle" font-weight="bold">${t}</text>`);
  }
  const height = Math.ceil(y - ROW + M);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Arial, Helvetica, sans-serif" font-size="${FONT}" fill="#000">`
    + '<defs><marker id="pf" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#000"/></marker></defs>'
    + `<rect width="100%" height="100%" fill="#fff"/>${out.join('')}</svg>`;
}

/** The numbers as a Word file: the paragraph, the sources, and the reports excluded with their reasons. */
export function flowBlocks(r, { title = '', credit = '' } = {}) {
  const { v } = r, cell = (x) => (x === null ? '[INSERT: number]' : say(x));
  const src = [...r.databases.map((x) => ['Database', x]), ...r.registers.map((x) => ['Register', x]), ...r.sources.map((x) => ['Other source', x])];
  const ex = [...r.reasons.map((x) => ['Databases and registers', x]), ...r.xreasons.map((x) => ['Other sources', x])];
  return [
    { kind: 'title', text: 'Study Selection' },
    ...(has(title) ? [{ kind: 'p', text: `Review: ${trim(title)}`, bold: true }] : []),
    { kind: 'p', text: flowText(r) },
    { kind: 'heading', text: 'Records from each source' },
    { kind: 'table', columns: ['Kind', 'Source', 'Date last searched', 'Records'], widths: [1.4, 3, 2, 1], rows: src.map(([kind, x]) => [kind, x.name, '[INSERT: date]', cell(x.n)]) },
    ...(ex.length ? [{ kind: 'heading', text: 'Reports excluded, with reasons' }, { kind: 'table', columns: ['Found through', 'Reason', 'Reports'], widths: [2, 4, 1], rows: ex.map(([from, x]) => [from, x.name, cell(x.n)]) },
      { kind: 'p', text: 'PRISMA 2020 (item 16b) also asks for a citation of each study that seemed to meet the criteria but was excluded, with the reason: [INSERT: list, or the supplementary table that holds it].' }] : []),
    { kind: 'p', text: `Figure 1. PRISMA 2020 flow diagram. [INSERT: the figure, downloaded as PNG]${v.studies === null ? ' Add the number of studies before you use it.' : ''}` },
    { kind: 'p', text: `After: ${credit}` },
  ];
}

/** A made-up review, to show how the boxes are filled. */
export const FLOW_EXAMPLE = {
  databases: [{ name: 'PubMed', n: '512' }, { name: 'Scopus', n: '640' }, { name: 'Embase', n: '418' }], registers: [{ name: 'CTRI', n: '14' }],
  dup: '498', auto: '', gone: '6', screened: '', out: '968', sought: '', missing: '4', assessed: '',
  reasons: [{ why: 'Not a population-based sample', n: '41' }, { why: 'No estimate for women aged 15 to 49', n: '23' }, { why: 'Haemoglobin not measured', n: '9' }],
  more: false, sources: [], studies: '31', reports: '', update: false,
};
