/* Literature search: a PubMed search built from concepts (free-text words and MeSH headings), joined
 * with OR inside a concept and AND between concepts, with the rules of the PubMed User Guide (field
 * tags, phrases, proximity) and of the June 2024 wildcard update (at least four characters before
 * the first *); British and American spellings; the Cochrane Highly Sensitive Search Strategies for
 * randomised trials (2008 revision, PubMed format); and checks drawn from PRESS 2015.
 * Nothing here touches the network: the app shows a link that opens the search in PubMed.
 */

/** Free-text fields that accept proximity searching (PubMed User Guide). */
export const TEXT_FIELDS = [
  { value: 'tiab', label: 'Title and abstract [tiab]' },
  { value: 'tw', label: 'Text words [tw]' },
  { value: 'ti', label: 'Title only [ti]' },
];
const PROXIMITY_FIELDS = new Set(['tiab', 'ti']);
export const MESH_MODES = [
  { value: 'explode', label: 'With narrower headings', tag: 'Mesh' },
  { value: 'noexp', label: 'This heading only', tag: 'Mesh:NoExp' },
  { value: 'major', label: 'Major topic only', tag: 'Majr' },
];

/* The Cochrane Highly Sensitive Search Strategies for identifying randomised trials in MEDLINE,
 * PubMed format, 2008 revision, as published by Cochrane (Cochrane Work, "PubMed"). The last two
 * lines of each (animal studies removed) are added by buildSearch. */
export const RCT_FILTERS = {
  sensitive: {
    label: 'Cochrane, sensitivity-maximising (2008)',
    name: 'the Cochrane Highly Sensitive Search Strategy for randomised trials (2008 revision, sensitivity-maximising version)',
    lines: ['randomized controlled trial [pt]', 'controlled clinical trial [pt]', 'randomized [tiab]', 'placebo [tiab]', 'drug therapy [sh]', 'randomly [tiab]', 'trial [tiab]', 'groups [tiab]'],
  },
  precise: {
    label: 'Cochrane, sensitivity- and precision-maximising (2008)',
    name: 'the Cochrane Highly Sensitive Search Strategy for randomised trials (2008 revision, sensitivity- and precision-maximising version)',
    lines: ['randomized controlled trial [pt]', 'controlled clinical trial [pt]', 'randomized [tiab]', 'placebo [tiab]', 'clinical trials as topic [mesh: noexp]', 'randomly [tiab]', 'trial [ti]'],
  },
};
const ANIMALS = 'animals [mh] NOT humans [mh]';

/* ------------------------------------------------------------ terms --- */

/**
 * One free-text line as PubMed syntax: a word, or a phrase in quotes, with a field tag. A trailing
 * "~N" asks for the words within N words of each other. A line that already ends in a field tag is
 * kept as typed. Returns { text } or { error }, or null for a blank line.
 */
export function freeTerm(line, field = 'tiab') {
  const raw = String(line).replace(/[\u201C\u201D]/g, '"').replace(/\s+/g, ' ').trim();
  if (!raw) return null;
  if (/\[[a-z][a-z :~0-9]*\]$/i.test(raw)) return { text: raw, typed: true };
  let s = raw.replace(/"/g, '').trim();
  if (/\b(AND|OR|NOT)\b/.test(s)) return { error: `"${s}": put each word or phrase on its own line; the search adds OR between lines and AND between concepts.` };
  let near = null;
  const m = s.match(/^(.*\S)\s*~\s*(\d+)$/);
  if (m) { s = m[1]; near = Number(m[2]); }
  const words = s.split(' ');
  for (const w of words) {
    const i = w.indexOf('*');
    if (i >= 0 && i < 4) return { error: `"${w}": PubMed needs at least four letters before *.` };
  }
  if (near !== null && words.length < 2) return { error: `"${s} ~${near}": proximity needs two or more words.` };
  if (near !== null && !PROXIMITY_FIELDS.has(field)) return { error: `"${s} ~${near}": proximity works only in title and abstract or in title.` };
  const quoted = words.length > 1 || /[^A-Za-z0-9*]/.test(s) ? `"${s}"` : s;
  return { text: `${quoted}[${near !== null ? `${field}:~${near}` : field}]` };
}

/** One MeSH heading (optionally with a subheading, "Anemia/therapy") as PubMed syntax. */
export function meshTerm(line, mode = 'explode') {
  const s = String(line).replace(/[\u201C\u201D"]/g, '').replace(/\[[^\]]*\]\s*$/, '').replace(/\s+/g, ' ').trim();
  if (!s) return null;
  const tag = MESH_MODES.find((x) => x.value === mode)?.tag || 'Mesh';
  return { text: `"${s}"[${tag}]` };
}

const lines = (text) => String(text || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);

/** A concept as one OR line, with its errors and counts. */
export function conceptLine(c) {
  const free = lines(c.terms).map((t) => freeTerm(t, c.field || 'tiab')).filter(Boolean);
  const mesh = lines(c.mesh).map((t) => meshTerm(t, c.meshMode || 'explode')).filter(Boolean);
  const errors = free.filter((t) => t.error).map((t) => t.error);
  const parts = [...free.filter((t) => t.text), ...mesh].map((t) => t.text);
  const seen = new Set(), dup = [];
  for (const p of parts) { const k = p.toLowerCase(); if (seen.has(k)) dup.push(p); seen.add(k); }
  return {
    line: parts.length > 1 ? `(${parts.join(' OR ')})` : parts[0] || '',
    errors, dup, nFree: free.filter((t) => t.text).length, nMesh: mesh.length,
  };
}

/* ------------------------------------------------------ the search --- */

const year = (v) => { const t = String(v ?? '').trim(); return /^\d{4}$/.test(t) ? Number(t) : null; };

/**
 * The search, line by line (as in a database's search history) and as one line to paste or open in
 * PubMed. concepts: [{ label, terms, mesh, field, meshMode, on }];
 * filters: { rct: 'none' | 'sensitive' | 'precise', animals, english, from, to, not }.
 */
export function buildSearch(concepts, filters = {}) {
  const used = [], skipped = [], errors = [];
  for (const c of concepts) {
    if (c.on === false) continue;
    const r = conceptLine(c);
    errors.push(...r.errors.map((e) => `${c.label || 'Concept'}: ${e}`));
    if (r.line) used.push({ ...c, ...r }); else skipped.push(c.label || 'Concept');
  }
  const out = [], add = (text, note = '') => { out.push({ n: out.length + 1, text, note }); return out.length; };
  if (!used.length) return { lines: [], query: '', used, skipped, errors, empty: true };
  const ids = used.map((c) => add(c.line, c.label));
  let last = ids.length > 1 ? add(ids.map((i) => `#${i}`).join(' AND '), 'All concepts') : ids[0];
  let query = used.length > 1 ? used.map((c) => (c.line.startsWith('(') ? c.line : `(${c.line})`)).join(' AND ') : used[0].line;

  const rct = RCT_FILTERS[filters.rct];
  if (rct) {
    const f = rct.lines.map((l) => add(l, 'Randomised trials filter'));
    const any = add(f.map((i) => `#${i}`).join(' OR '), 'Randomised trials filter');
    const animals = add(ANIMALS, 'Animal-only studies');
    const trials = add(`#${any} NOT #${animals}`, 'Randomised trials filter');
    last = add(`#${last} AND #${trials}`, 'Concepts and filter');
    query = `(${query}) AND ((${rct.lines.join(' OR ')}) NOT (${ANIMALS}))`;
  } else if (filters.animals) {
    const animals = add(ANIMALS, 'Animal-only studies');
    last = add(`#${last} NOT #${animals}`, 'Animal-only studies removed');
    query = `(${query}) NOT (${ANIMALS})`;
  }
  const from = year(filters.from), to = year(filters.to);
  const typed = (v) => String(v ?? '').trim() !== '';
  if (typed(filters.from) && !from) errors.push(`Write the first year as four digits, such as 2015: "${String(filters.from).trim()}" was left out of the search.`);
  if (typed(filters.to) && !to) errors.push(`Write the last year as four digits, such as 2026: "${String(filters.to).trim()}" was left out of the search.`);
  if (from && to && from > to) errors.push('The first year comes after the last year.');
  let dates = '';
  if (from || to) {
    dates = `${from || 1800}:${to || 3000}[dp]`;
    last = add(`#${last} AND ${dates}`, 'Publication dates');
    query = `(${query}) AND ${dates}`;
  }
  if (filters.english) {
    last = add(`#${last} AND english[la]`, 'English only');
    query = `(${query}) AND english[la]`;
  }
  const not = String(filters.not || '').trim();
  if (not) {
    last = add(`#${last} NOT (${not})`, 'Excluded');
    query = `(${query}) NOT (${not})`;
  }
  return { lines: out, query, used, skipped, errors, final: last, dates: { from, to }, rct: rct || null };
}

/** The address that runs a search in PubMed, and one that looks a word up in the MeSH database. */
export const pubmedUrl = (query) => `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(query)}`;
export const meshUrl = (term) => `https://www.ncbi.nlm.nih.gov/mesh/?term=${encodeURIComponent(term)}`;

/* ------------------------------------------- British and American --- */

/* British to American spellings in medical words. Rules apply anywhere in a word (anaemia, glycaemic,
 * haemoglobin, paediatric) or to listed words only (tumour, centre); American to British works from
 * the list below, so a rule never turns "epidemic" into "epidaemic". */
const B2A_RULES = [
  [/haem/g, 'hem'], [/aem(?=i|\*|$)/g, 'em'], [/^anaesth/, 'anesth'], [/^aetiol/, 'etiol'], [/^oedem/, 'edem'],
  [/^oesophag/, 'esophag'], [/^oestr/, 'estr'], [/foet/g, 'fet'], [/faec/g, 'fec'], [/paed/g, 'ped'], [/gynaec/g, 'gynec'],
  [/^caesar/, 'cesar'], [/^coeli/, 'celi'], [/rrhoe/g, 'rrhe'], [/pnoe/g, 'pne'], [/^leuco(?!vorin)/, 'leuko'], [/^sulph/, 'sulf'],
];
const B2A_WORDS = {
  tumour: 'tumor', tumours: 'tumors', behaviour: 'behavior', behaviours: 'behaviors', behavioural: 'behavioral', colour: 'color', labour: 'labor',
  odour: 'odor', humour: 'humor', centre: 'center', centres: 'centers', litre: 'liter', litres: 'liters', fibre: 'fiber', fibres: 'fibers', programme: 'program',
  programmes: 'programs', ageing: 'aging', counselling: 'counseling', counsellor: 'counselor', modelling: 'modeling', travelling: 'traveling',
  labelled: 'labeled', labelling: 'labeling', mould: 'mold', moulds: 'molds', manoeuvre: 'maneuver', analogue: 'analog', analogues: 'analogs',
  catalogue: 'catalog', defence: 'defense', licence: 'license', practise: 'practice', grey: 'gray',
};
const IZE = ['immunis', 'randomis', 'hospitalis', 'organis', 'utilis', 'standardis', 'optimis', 'characteris', 'recognis', 'sensitis', 'specialis',
  'urbanis', 'stigmatis', 'prioritis', 'categoris', 'stabilis', 'neutralis', 'sterilis', 'institutionalis', 'decentralis', 'operationalis', 'minimis',
  'maximis', 'mobilis', 'visualis', 'normalis', 'generalis', 'personalis'];
const IZE_END = /^(ation|ations|e|ed|es|er|ers|ing|able)?$/;
/** Common British spellings in health research, from which the American list is made. */
const BRITISH = ['anaemia', 'anaemic', 'ischaemia', 'ischaemic', 'hypoglycaemia', 'hyperglycaemia', 'glycaemic', 'septicaemia', 'bacteraemia', 'leukaemia',
  'haemoglobin', 'haemorrhage', 'haematology', 'haematoma', 'haemolysis', 'haemodialysis', 'haemophilia', 'haematuria', 'haemoptysis', 'haemodynamic',
  'oedema', 'oesophagus', 'oesophageal', 'oestrogen', 'foetus', 'foetal', 'faeces', 'faecal', 'paediatric', 'paediatrics', 'orthopaedic', 'gynaecology',
  'gynaecological', 'caesarean', 'coeliac', 'diarrhoea', 'gonorrhoea', 'amenorrhoea', 'dyspnoea', 'apnoea', 'anaesthesia', 'anaesthetic', 'aetiology',
  'leucocyte', 'leucopenia', 'sulphur', 'immunisation', 'immunised', 'randomisation', 'randomised', 'hospitalisation', 'hospitalised', 'organisation',
  'utilisation', 'standardisation', 'standardised', ...Object.keys(B2A_WORDS)];

function b2aWord(w) {
  const star = w.endsWith('*'), base = star ? w.slice(0, -1) : w;
  if (B2A_WORDS[base]) return B2A_WORDS[base] + (star ? '*' : '');
  let s = w;
  // -ise and -isation only after listed stems, and only with an ending (or a wildcard) after them
  const stem = IZE.find((x) => base.startsWith(x) && (star || base.length > x.length) && IZE_END.test(base.slice(x.length)));
  if (stem) s = stem.slice(0, -1) + 'z' + s.slice(stem.length);
  for (const [re, to] of B2A_RULES) s = s.replace(re, to);
  return s;
}
const A2B = new Map(BRITISH.map((b) => [b2aWord(b), b]).filter(([a, b]) => a !== b));

function a2bWord(w) {
  const star = w.endsWith('*'), base = star ? w.slice(0, -1) : w;
  if (!star) return A2B.get(base) || w;
  // A truncated American stem: find a British word whose American form starts with it, and the
  // shortest piece of that word whose American form is the stem.
  for (const [am, br] of A2B) {
    if (!am.startsWith(base)) continue;
    for (let k = 1; k <= br.length; k++) if (b2aWord(br.slice(0, k) + '*') === `${base}*`) return `${br.slice(0, k)}*`;
  }
  return w;
}

const IZE_AM = IZE.map((x) => `${x.slice(0, -1)}z`);
/** The spelling of one word in lower case: { kind: 'british', 'american', 'ise' or 'ize', other: the other spelling }, or null if it has only one. */
export function spellingOf(w) {
  const am = b2aWord(w);
  if (am !== w) return { kind: /is(ation|ed|e|es|er|ers|ing|able|ations)$/.test(w) && am === w.replace(/is(?=(ation|ed|e|es|er|ers|ing|able|ations)$)/, 'iz') ? 'ise' : 'british', other: am };
  const k = IZE_AM.findIndex((x) => w.startsWith(x) && w.length > x.length && IZE_END.test(w.slice(x.length)));
  if (k >= 0) return { kind: 'ize', other: IZE[k] + w.slice(IZE[k].length) };
  const br = A2B.get(w);
  return br ? { kind: 'american', other: br } : null;
}

/** The other spelling of a term (British or American), or [] when there is none. */
export function spellingVariants(term) {
  const t = String(term).trim();
  if (!t || /\[/.test(t)) return [];
  const words = t.toLowerCase().split(/(\s+|-)/);
  const am = words.map((w) => (/^[a-z*]+$/.test(w) ? b2aWord(w) : w)).join('');
  const br = words.map((w) => (/^[a-z*]+$/.test(w) ? a2bWord(w) : w)).join('');
  return [...new Set([am, br])].filter((v) => v !== t.toLowerCase());
}

/* --------------------------------------------------------- checks --- */

/** Checks on the search, after PRESS 2015 (McGowan and colleagues 2016). */
export function searchChecks(concepts, filters = {}) {
  const out = [];
  const on = concepts.filter((c) => c.on !== false);
  for (const c of on) {
    const r = conceptLine(c);
    const name = c.label || 'A concept';
    if (!r.nFree && !r.nMesh) continue;
    if (!r.nMesh) out.push({ text: `${name}: free text only. Add the matching MeSH headings: indexed records may use other words.` });
    if (!r.nFree) out.push({ text: `${name}: MeSH only. The newest records have no MeSH yet, so add free-text words.` });
    const have = new Set(lines(c.terms).map((t) => t.toLowerCase()));
    const missing = [...new Set(lines(c.terms).flatMap(spellingVariants))].filter((v) => !have.has(v));
    if (missing.length) out.push({ text: `${name}: add the other spelling of ${missing.map((m) => `"${m}"`).join(', ')}. With a field tag, PubMed does not map British and American spellings for you.`, missing, concept: c.id });
    if (r.dup.length) out.push({ text: `${name}: ${r.dup.join(', ')} appears twice.` });
  }
  const live = on.filter((c) => conceptLine(c).line);
  if (live.length === 1) out.push({ text: 'One concept finds a great deal. Most searches combine two or three, such as the condition or population and the intervention or exposure.' });
  if (live.length > 4) out.push({ text: `${live.length} concepts are joined by AND, and each one narrows the search. Outcomes and comparators are often left out, because titles and abstracts may not mention them.` });
  if (filters.english) out.push({ text: 'Limiting to English can miss relevant studies; systematic reviews usually search every language.' });
  if (String(filters.not || '').trim()) out.push({ text: 'NOT also removes relevant records that happen to mention the excluded words. Use it sparingly.' });
  if (filters.rct && filters.rct !== 'none') out.push({ text: 'The Cochrane filters were designed for MEDLINE. Records not yet indexed can still be missed, so the free-text words carry weight.' });
  return out;
}
