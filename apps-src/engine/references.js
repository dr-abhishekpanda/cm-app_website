/* References: read the files that PubMed (PubMed format, .nbib), journals and reference managers
 * (RIS) and Google Scholar (BibTeX) export; write them in Vancouver style as in the NLM's samples of
 * formatted references for the ICMJE Recommendations (first six authors, then et al.; journal titles
 * abbreviated without full stops; page ranges with repeated digits dropped, 703-4); write RIS for
 * Zotero, Mendeley or EndNote; and point out duplicates and missing details.
 *
 * A record: { type: 'JOUR' | 'BOOK' | 'CHAP' | 'THES' | 'ELEC' | 'RPRT', authors: [{ family, initials } | { org }],
 * editors, title, journal, journalFull, bookTitle, year, date, volume, issue, pages, edition, place,
 * publisher, url, cited, doi, pmid, degree, reportNo, aheadOfPrint }.
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const ORG_WORDS = /\b(group|organi[sz]ation|ministry|institute|committee|collaboration|consortium|council|association|society|department|centre|center|board|agency|programme|program|investigators|university|bureau|office|commission|foundation|network|government|unicef|who|icmr|iips|icf|nhsrc|ncdc)\b/i;

/* ---------------------------------------------------------- names --- */

const PARTICLES = new Set(['van', 'von', 'der', 'den', 'de', 'del', 'della', 'da', 'di', 'du', 'la', 'le', 'dos', 'das', 'ter', 'ten', 'bin', 'al', 'el']);
/** Initials from given names: "Douglas G." and "D.G." give DG; "Jean-Pierre" gives JP. */
const initialsOf = (given) => clean(given).split(/[\s.\-]+/).filter(Boolean).map((p) => p[0].toUpperCase()).join('');

/** A person or an organisation from the ways exports write names. */
export function parseName(raw, { medline = false } = {}) {
  let s = clean(raw).replace(/^\{+|\}+$/g, '');
  if (!s) return null;
  if (/^\{.*\}$/.test(clean(raw)) || (!s.includes(',') && ORG_WORDS.test(s) && s.split(' ').length > 1)) return { org: s };
  if (medline) {
    // PubMed's AU: "Altman DG", "van der Meer J", "Smith J Jr"
    const m = s.match(/^(.*\S)\s+([A-Z]{1,4})(\s+(Jr|Sr|2nd|3rd|II|III|IV))?$/);
    return m ? { family: m[1], initials: m[2], suffix: m[4] || '' } : { org: s };
  }
  if (s.includes(',')) {
    const [family, given = '', suffix = ''] = s.split(',').map(clean);
    const sfx = /^(Jr|Sr|II|III|IV)\.?$/i.test(suffix) ? suffix.replace(/\.$/, '') : '';
    // "Altman, DG" is already initials
    const ini = /^[A-Z]{1,4}$/.test(given.replace(/[.\s]/g, '')) ? given.replace(/[.\s]/g, '') : initialsOf(given);
    return { family, initials: ini, suffix: sfx };
  }
  const parts = s.split(' ');
  if (parts.length === 1) return { family: s, initials: '' };
  // "Douglas G Altman", "Ludwig van Beethoven"
  let i = parts.length - 1;
  while (i > 1 && PARTICLES.has(parts[i - 1].toLowerCase())) i -= 1;
  const last = parts.slice(-1)[0];
  if (/^[A-Z]{1,4}$/.test(last) && parts.length === 2) return { family: parts[0], initials: last, suffix: '' };
  return { family: parts.slice(i).join(' '), initials: initialsOf(parts.slice(0, i).join(' ')), suffix: '' };
}

const nameText = (n) => (n.org ? n.org : `${n.family}${n.initials ? ` ${n.initials}` : ''}${n.suffix ? ` ${n.suffix}` : ''}`);

/* ---------------------------------------------------------- pages --- */

/** A page range in NLM style: 703-704 becomes 703-4; 99-101 and e123 stay as they are. */
export function elidePages(sp, ep) {
  let a = clean(sp), b = clean(ep);
  if (!b) { const m = a.match(/^([A-Za-z]?\d+)\s*[-–—]+\s*([A-Za-z]?\d+)$/); if (m) [, a, b] = m; else return a; }
  if (a === b) return a;
  if (/^\d+$/.test(a) && /^\d+$/.test(b) && a.length === b.length) {
    let i = 0;
    while (i < a.length - 1 && a[i] === b[i]) i += 1;
    return `${a}-${b.slice(i)}`;
  }
  return `${a}-${b}`;
}

/** Start and end pages from an NLM range (703-4 gives 703 and 704), for RIS. */
export function expandPages(pg) {
  const m = clean(pg).match(/^([A-Za-z]?)(\d+)\s*[-–]\s*([A-Za-z]?)(\d+)$/);
  if (!m) return [clean(pg), ''];
  const [, pa, a, pb, b] = m;
  const end = b.length < a.length ? a.slice(0, a.length - b.length) + b : b;
  return [`${pa}${a}`, `${pb || pa}${end}`];
}

/* -------------------------------------------------------- parsers --- */

const typeFromRis = (t) => ({ JOUR: 'JOUR', JFULL: 'JOUR', EJOUR: 'JOUR', ABST: 'JOUR', MGZN: 'JOUR', NEWS: 'JOUR', INPR: 'JOUR', BOOK: 'BOOK', EBOOK: 'BOOK', EDBOOK: 'BOOK', CHAP: 'CHAP', ECHAP: 'CHAP', THES: 'THES', ELEC: 'ELEC', WEB: 'ELEC', BLOG: 'ELEC', RPRT: 'RPRT', GOVDOC: 'RPRT', STAND: 'RPRT', GEN: 'RPRT' }[String(t).toUpperCase()] || 'JOUR');

/** Which export a block of text is: 'medline', 'ris', 'bibtex', or null. */
export function detectFormat(text) {
  const t = String(text || '');
  if (/^TY {2}- /m.test(t)) return 'ris';
  if (/^\s*PMID-\s*\d+/m.test(t) || /^TI {2}- /m.test(t)) return 'medline';
  if (/@\w+\s*\{/.test(t)) return 'bibtex';
  return null;
}

/** Records from PubMed format (MEDLINE tags, as in PubMed's .nbib files). */
export function parseMedline(text) {
  const raw = [];
  let cur = null, tag = null;
  for (const line of String(text).split(/\r?\n/)) {
    if (!line.trim()) { if (cur) raw.push(cur); cur = null; tag = null; continue; }
    const m = line.match(/^([A-Z][A-Z0-9]{1,3})\s*- (.*)$/);
    if (m) { tag = m[1]; if (!cur) cur = {}; (cur[tag] = cur[tag] || []).push(m[2].trim()); }
    else if (cur && tag && /^\s+\S/.test(line)) { const a = cur[tag]; a[a.length - 1] += ` ${line.trim()}`; }
  }
  if (cur) raw.push(cur);
  return raw.filter((r) => r.TI || r.PMID).map((r) => {
    const g = (k) => (r[k] ? r[k][0] : '');
    const dp = g('DP');
    const ids = [...(r.LID || []), ...(r.AID || [])];
    const doi = (ids.find((x) => /\[doi\]$/.test(x)) || '').replace(/\s*\[doi\]$/, '');
    const authors = [...(r.AU || []).map((a) => parseName(a, { medline: true })), ...(r.CN || []).map((o) => ({ org: o, collective: true }))].filter(Boolean);
    return {
      type: /Book|Chapter/.test((r.PT || []).join(' ')) && !g('TA') ? 'BOOK' : 'JOUR',
      authors, title: clean(g('TI')), journal: clean(g('TA')), journalFull: clean(g('JT')),
      year: (dp.match(/\d{4}/) || [''])[0], date: clean(dp), volume: g('VI'), issue: g('IP'), pages: g('PG'),
      doi, pmid: g('PMID'), aheadOfPrint: (r.PST || []).includes('aheadofprint') || (!g('VI') && !g('PG') && !!g('DEP')),
    };
  });
}

/** Records from RIS, the export of journals, Zotero, Mendeley and EndNote. */
export function parseRis(text) {
  const out = [];
  let cur = null, tag = null;
  for (const line of String(text).split(/\r?\n/)) {
    const m = line.match(/^([A-Z][A-Z0-9])  - ?(.*)$/);
    if (m) {
      tag = m[1];
      const v = m[2].trim();
      if (tag === 'TY') { cur = { TY: [v] }; continue; }
      if (tag === 'ER') { if (cur) out.push(cur); cur = null; continue; }
      if (cur) (cur[tag] = cur[tag] || []).push(v);
    } else if (cur && tag && line.trim()) { const a = cur[tag]; if (a) a[a.length - 1] += ` ${line.trim()}`; }
  }
  if (cur) out.push(cur);
  return out.map((r) => {
    const g = (...ks) => { for (const k of ks) if (r[k]?.[0]) return clean(r[k][0]); return ''; };
    const type = typeFromRis(g('TY'));
    const all = Object.values(r).flat().join(' ');
    const doi = g('DO') || ((all.match(/doi\.org\/(10\.\S+)/i) || [])[1] || '').replace(/[.,;]$/, '');
    const pmid = ((all.match(/PMID:?\s*(\d{5,9})/) || [])[1]) || '';
    const yearText = g('PY', 'Y1', 'DA');
    const sp = g('SP'), ep = g('EP');
    const abbrev = g('J2', 'JA') || (r.JO && r.JF ? g('JO') : '');
    const full = type === 'JOUR' ? g('T2', 'JF', 'JO') : '';
    return {
      type, authors: [...(r.AU || []), ...(r.A1 || [])].map((a) => parseName(a)).filter(Boolean),
      editors: [...(r.A2 || []), ...(r.ED || [])].map((a) => parseName(a)).filter(Boolean),
      title: g('TI', 'T1', 'CT'), journal: abbrev || full, journalFull: full, abbreviated: !!abbrev,
      bookTitle: type === 'CHAP' ? g('T2', 'BT') : '', year: (yearText.match(/\d{4}/) || [''])[0],
      volume: g('VL'), issue: g('IS'), pages: sp ? elidePages(sp, ep) : '', edition: g('ET'),
      place: g('CY', 'PP'), publisher: g('PB'), url: g('UR', 'L2'), cited: g('Y2'), doi, pmid,
      degree: /master/i.test(g('M3')) ? "master's thesis" : 'dissertation', reportNo: type === 'RPRT' ? g('M1', 'IS') : '',
    };
  });
}

/* BibTeX: fields in braces or quotes, with the accents Google Scholar writes. */
const ACCENTS = { "'": { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', c: 'ć', n: 'ń', s: 'ś', y: 'ý' }, '`': { a: 'à', e: 'è', i: 'ì', o: 'ò', u: 'ù' }, '"': { a: 'ä', e: 'ë', i: 'ï', o: 'ö', u: 'ü' }, '^': { a: 'â', e: 'ê', i: 'î', o: 'ô', u: 'û' }, '~': { a: 'ã', n: 'ñ', o: 'õ' }, c: { c: 'ç' } };
const unTex = (s) => String(s)
  .replace(/\\i(?![A-Za-z])/g, 'i')
  .replace(/\{?\\([`'"^~])\s*\{?([A-Za-z])\}?\}?/g, (m, a, ch) => {
    const lower = ACCENTS[a]?.[ch.toLowerCase()];
    return lower ? (ch === ch.toUpperCase() ? lower.toUpperCase() : lower) : ch;
  })
  .replace(/\{?\\c\s*\{?([cC])\}?\}?/g, (m, ch) => (ch === 'c' ? 'ç' : 'Ç'))
  .replace(/\\&/g, '&').replace(/\{\\o\}/g, 'ø').replace(/--/g, '-');

/** Records from BibTeX, the export of Google Scholar. */
export function parseBibtex(text) {
  const out = [], src = String(text);
  const re = /@(\w+)\s*\{/g;
  let m;
  while ((m = re.exec(src))) {
    let i = re.lastIndex, depth = 1;
    while (i < src.length && depth > 0) { if (src[i] === '{') depth += 1; else if (src[i] === '}') depth -= 1; i += 1; }
    const body = src.slice(re.lastIndex, i - 1);
    re.lastIndex = i;
    const f = {};
    const fr = /(\w+)\s*=\s*/g;
    let k;
    fr.lastIndex = body.indexOf(',') + 1;
    while ((k = fr.exec(body))) {
      let j = fr.lastIndex, v = '';
      if (body[j] === '{') { let d = 1; j += 1; const s0 = j; while (j < body.length && d > 0) { if (body[j] === '{') d += 1; else if (body[j] === '}') d -= 1; j += 1; } v = body.slice(s0, j - 1); }
      else if (body[j] === '"') { const e = body.indexOf('"', j + 1); v = body.slice(j + 1, e); j = e + 1; }
      else { const e = body.slice(j).search(/[,\n}]/); v = body.slice(j, e < 0 ? undefined : j + e); j += e < 0 ? body.length : e; }
      f[k[1].toLowerCase()] = v;
      fr.lastIndex = j;
    }
    const kind = m[1].toLowerCase();
    const type = { article: 'JOUR', book: 'BOOK', incollection: 'CHAP', inbook: 'CHAP', phdthesis: 'THES', mastersthesis: 'THES', techreport: 'RPRT', online: 'ELEC', electronic: 'ELEC', misc: f.url && !f.journal ? 'ELEC' : 'RPRT' }[kind] || 'JOUR';
    const names = (s) => (s ? s.split(/\s+and\s+/).map((n) => (/^\{.*\}$/.test(n.trim()) ? { org: unTex(n.trim().slice(1, -1)).replace(/[{}]/g, '') } : parseName(unTex(n).replace(/[{}]/g, '')))).filter(Boolean) : []);
    const t = (x) => clean(unTex(String(x || '').replace(/[{}]/g, '')));
    out.push({
      type, authors: names(f.author), editors: names(f.editor), title: t(f.title), journal: t(f.journal), journalFull: t(f.journal), abbreviated: false,
      bookTitle: t(f.booktitle), year: (t(f.year).match(/\d{4}/) || [''])[0], volume: t(f.volume), issue: t(f.number), pages: f.pages ? elidePages(t(f.pages)) : '',
      edition: t(f.edition), place: t(f.address), publisher: t(f.publisher || f.school || f.institution), url: t(f.url), doi: t(f.doi), pmid: t(f.pmid),
      degree: kind === 'mastersthesis' ? "master's thesis" : 'dissertation', reportNo: t(f.number && type === 'RPRT' ? f.number : ''),
    });
  }
  return out;
}

/** Records from any of the three formats. */
export function parseReferences(text) {
  const format = detectFormat(text);
  const records = format === 'medline' ? parseMedline(text) : format === 'ris' ? parseRis(text) : format === 'bibtex' ? parseBibtex(text) : [];
  return { format, records };
}

/* ------------------------------------------------------- Vancouver --- */

const endDot = (s) => (/[.?!]$/.test(s) ? s : `${s}.`);
const ordinal = (e) => { const n = Number(String(e).replace(/\D/g, '')); if (!n) return clean(e); const t = n % 100, u = n % 10; return `${n}${t >= 11 && t <= 13 ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th'}`; };

function authorList(list, etal) {
  const people = list.filter((n) => !n.collective);
  const group = list.find((n) => n.collective);
  if (!people.length) return group ? group.org : '';
  if (etal && people.length > etal) return `${people.slice(0, etal).map(nameText).join(', ')}, et al`;
  return `${people.map(nameText).join(', ')}${group ? `; ${group.org}` : ''}`;
}

/**
 * A reference in Vancouver style. opts: { etal: 6 (ICMJE), 3, or 0 for all; date: 'year' | 'full';
 * doi: 'doi' | 'url' | 'none'; pmid: false }.
 */
export function vancouver(r, { etal = 6, date = 'year', doi = 'doi', pmid = false } = {}) {
  const who = authorList(r.authors || [], etal);
  const eds = (r.editors || []).length ? `${authorList(r.editors, etal)}, editor${r.editors.length > 1 ? 's' : ''}` : '';
  const lead = who ? `${endDot(who)} ` : eds && r.type !== 'CHAP' ? `${eds}. ` : '';
  const title = r.title ? endDot(clean(r.title)) : '';
  const ed = r.edition ? `${/ed\.?$/i.test(r.edition) ? clean(r.edition) : `${ordinal(r.edition)} ed.`} ` : '';
  const pub = [r.place ? `${r.place}: ` : '', r.publisher || '', r.year ? `; ${r.year}` : ''].join('');
  let s;
  switch (r.type) {
    case 'BOOK': case 'RPRT':
      // On the internet: "Title [Internet]. Place: Publisher; Year [cited date]. Available from: URL"
      s = r.url
        ? `${lead}${title.replace(/\.$/, '')} [Internet]. ${ed}${pub}${r.cited ? ` [cited ${r.cited}]` : ''}.${r.reportNo ? ` Report No.: ${r.reportNo}.` : ''} Available from: ${r.url}${r.url.endsWith('/') ? '.' : ''}`
        : `${lead}${title} ${ed}${pub}.${r.reportNo ? ` Report No.: ${r.reportNo}.` : ''}`;
      break;
    case 'CHAP':
      s = `${lead}${title} In: ${eds ? `${eds}. ` : ''}${r.bookTitle ? endDot(r.bookTitle) : ''} ${ed}${pub}.${r.pages ? ` p. ${r.pages}.` : ''}`;
      break;
    case 'THES':
      s = `${lead}${title.replace(/\.$/, '')} [${r.degree || 'dissertation'}]. ${pub}.`;
      break;
    case 'ELEC': {
      const t = (r.title || r.url || '').replace(/\.$/, '');
      s = `${lead}${t} [Internet]. ${r.place ? `${r.place}: ` : ''}${r.publisher ? `${r.publisher}; ` : ''}${r.year || '[date unknown]'}${r.cited ? ` [cited ${r.cited}]` : ''}.${r.url ? ` Available from: ${r.url}${r.url.endsWith('/') ? '.' : ''}` : ''}`;
      break;
    }
    default: {
      const j = clean(r.journal).replace(/\./g, '');
      const when = date === 'full' && r.date ? r.date : r.year;
      const vi = `${r.volume || ''}${r.issue ? `(${r.issue})` : ''}`;
      const loc = vi && r.pages ? `;${vi}:${r.pages}` : vi ? `;${vi}` : r.pages ? `:${r.pages}` : '';
      s = `${lead}${title} ${j ? `${j}. ` : ''}${when || ''}${loc}.`;
    }
  }
  s = s.replace(/\s+\./g, '.').replace(/\.\./g, '.').replace(/\s{2,}/g, ' ').trim();
  if (r.doi && doi !== 'none') s += doi === 'url' ? ` https://doi.org/${r.doi}` : ` doi:${r.doi}`;
  if (r.pmid && pmid) s += ` PubMed PMID: ${r.pmid}.`;
  return s;
}

/* ------------------------------------------------------ RIS and checks --- */

/** RIS text for Zotero, Mendeley or EndNote. */
export function toRis(records) {
  const out = [];
  for (const r of records) {
    const L = (t, v) => { if (v !== undefined && v !== null && String(v).trim()) out.push(`${t}  - ${clean(v)}`); };
    L('TY', r.type === 'ELEC' ? 'ELEC' : r.type);
    for (const a of r.authors || []) L('AU', a.org ? a.org : `${a.family}, ${a.initials}${a.suffix ? `, ${a.suffix}` : ''}`);
    for (const a of r.editors || []) L('A2', a.org ? a.org : `${a.family}, ${a.initials}`);
    L('TI', r.title);
    if (r.type === 'JOUR') { L('J2', r.journal); L('T2', r.journalFull || r.journal); }
    if (r.type === 'CHAP') L('T2', r.bookTitle);
    L('PY', r.year); L('VL', r.volume); L('IS', r.issue);
    if (r.pages) { const [sp, ep] = expandPages(r.pages); L('SP', sp); L('EP', ep); }
    L('ET', r.edition); L('CY', r.place); L('PB', r.publisher); L('DO', r.doi); L('UR', r.url); L('Y2', r.cited);
    if (r.pmid) L('AN', r.pmid);
    out.push('ER  - ', '');
  }
  return out.join('\r\n');
}

const titleKey = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Groups of positions that look like the same reference (same DOI, PMID, or title and year). */
export function findDuplicates(records) {
  const seen = new Map(), groups = new Map();
  records.forEach((r, i) => {
    const keys = [r.doi && `doi:${r.doi.toLowerCase()}`, r.pmid && `pmid:${r.pmid}`, r.title && `t:${titleKey(r.title)}:${r.year}`].filter(Boolean);
    const hit = keys.map((k) => seen.get(k)).find((x) => x !== undefined);
    if (hit !== undefined) { if (!groups.has(hit)) groups.set(hit, [hit]); groups.get(hit).push(i); }
    for (const k of keys) if (!seen.has(k)) seen.set(k, hit ?? i);
  });
  return [...groups.values()];
}

/** What a reference is missing, or looks wrong, before it goes into a manuscript. */
export function referenceChecks(r) {
  const out = [];
  if (!(r.authors || []).length && !(r.editors || []).length && r.type !== 'ELEC') out.push('No authors: give the authors, or the organisation that wrote it.');
  if (!r.title) out.push('No title.');
  else if (/[A-Z]{3}/.test(r.title) && r.title === r.title.toUpperCase()) out.push('The title is in capitals: copy it as the article prints it.');
  if (!r.year && r.type !== 'ELEC') out.push('No year.');
  if (r.type === 'JOUR') {
    if (!r.journal) out.push('No journal.');
    else if (r.abbreviated === false && /\s/.test(r.journal) && /[a-z]{5,}/.test(r.journal)) out.push('The journal title looks unabbreviated: use its abbreviation from the NLM Catalog.');
    if (r.aheadOfPrint || (!r.volume && !r.pages)) out.push('No volume or pages: if it was published ahead of print, update the reference once it appears in an issue.');
  }
  if (r.type === 'ELEC' && !r.cited) out.push('Add the date you consulted the page ([cited ...]).');
  if (r.type === 'ELEC' && !r.url) out.push('No web address.');
  return out;
}

/** Today as NLM writes a citation date: 2026 Dec 12. */
export const citedToday = (d = new Date()) => `${d.getFullYear()} ${MONTHS[d.getMonth()]} ${d.getDate()}`;
