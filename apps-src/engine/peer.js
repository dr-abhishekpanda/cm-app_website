/* Choosing a journal, and answering its reviewers. The signs of a predatory journal are the 13 of
 * Shamseer and colleagues (2017), in our own words, and the unwanted invitations of the consensus
 * definition of Grudniewicz and colleagues (2019). A letter of decision is split into its reviewers and
 * their points, so that each gets a reply, as Noble (2017) advises: every point answered, the change
 * quoted, and the review, the reply and the change set apart. */
import { andList, count, inner, oneOf } from './format.js';
import { readIssn } from './authors.js';

const str = (x) => (typeof x === 'string' ? x.trim() : typeof x === 'number' ? String(x) : '');
const list = (x) => (Array.isArray(x) ? x : []);
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const need = (v, what) => str(v) || `[INSERT: ${what}]`;
const whole = (v) => { const t = str(v).replace(/[,\s]/g, ''); return /^\d{1,7}$/.test(t) ? Number(t) : null; };

/* ------------------------------------------------------------ journals --- */

/** The indexes to look a journal up in: [id, name, where]. The regulations of the NMC of 2025 count papers in journals of these six (PROMOTION in authors.js). */
export const INDEXES = [
  ['medline', 'MEDLINE', 'NLM Catalog'], ['pmc', 'PubMed Central', 'PMC journal list'], ['scie', 'Science Citation Index Expanded', 'Master Journal List'],
  ['scopus', 'Scopus', 'Scopus source list'], ['embase', 'Embase', 'Embase journal list'], ['doaj', 'DOAJ', 'doaj.org'],
];
/** Signs of a predatory journal: [id, the sign]. */
export const SIGNS = [
  ['invites', 'It writes to you, praising your work and asking for papers, though you never wrote to it'],
  ['scope', 'Its scope puts medicine beside subjects that have nothing to do with it'],
  ['spelling', 'The website has mistakes of spelling and grammar'],
  ['images', 'Pictures or logos are blurred, stretched, or copied from others'],
  ['authors', 'The home page speaks to authors, not to readers'],
  ['icv', 'It advertises an Index Copernicus Value'],
  ['process', 'It does not say what happens to a paper after it is sent in'],
  ['email', 'Papers are to be sent by email'],
  ['rapid', 'It promises rapid publication'],
  ['retraction', 'It has no policy on retractions'],
  ['archive', 'It does not say how papers will be preserved'],
  ['cheap', 'Its charge is very low (under 150 US dollars in the study of 2017)'],
  ['copyright', 'It calls itself open access, but keeps the copyright or says nothing about it'],
  ['contact', 'Its contact address is a free one, such as Gmail or Yahoo'],
];
/** Two rules on journals in India, each with its dates; both read on 1 January 2027. */
export const CARE_LIST = 'The UGC ended its CARE list on 11 February 2025, and on 16 July 2025 published criteria for choosing a journal instead.';
export const OPEN_CHARGES = 'The scheme One Nation One Subscription can pay the charge for a few leading open access journals. It publishes their list every year. The first or the corresponding author applies, through a public institute that belongs to the scheme, after the paper has been accepted and if no other fund pays.';
export const LIMIT_KEYS = [['abstract', 'Words in the abstract'], ['text', 'Words in the text'], ['items', 'Tables and figures'], ['references', 'References']];
export const journalName = (j, i = 0) => str(j?.name) || `Journal ${i + 1}`;

/** What is known of one journal: [{ ok, text }]. ours: { abstract, text, items, references } of the paper, where known. */
export function journalChecks(j = {}, ours = {}) {
  const out = [], no = (text) => out.push({ ok: false, text }), yes = (text) => out.push({ ok: true, text }), id = readIssn(j.issn), signs = SIGNS.filter(([k]) => list(j.signs).includes(k)), idx = INDEXES.filter(([k]) => list(j.indexed).includes(k)).map((x) => x[1]);
  if (id && !id.ok) no(id.error);
  if (idx.length) (j.seen ? yes : no)(j.seen ? `Found in ${andList(idx)}, in the index itself.` : `Said to be in ${andList(idx)}. Look it up in the index itself, and open the journal's site from there: a copied site can use the name and ISSN of a real journal.`);
  else no('In none of the six indexes, as far as you have ticked.');
  if (signs.length) no(`${count(signs.length)} warning ${signs.length === 1 ? 'sign' : 'signs'}: ${signs.map((s) => inner(s[1])).join('; ')}.`);
  if (j.fit === 'no') no('The subject does not fit its scope: many papers are returned unread for this reason.');
  if (j.fit === 'yes') yes('It publishes work like yours.');
  for (const [k, label] of LIMIT_KEYS) { const max = whole(j[k]), n = ours[k]; if (max !== null && Number.isFinite(n) && n > max) no(`${label}: ${count(n)} now, ${count(max)} allowed.`); }
  return out;
}

const REVIEW = { single: 'Reviewers see the names', double: 'Names hidden from reviewers', open: 'Open' };
/** The journals side by side: { columns, rows }. */
export function journalTable(journals) {
  const js = list(journals).map(obj), row = (name, f) => [name, ...js.map((j) => f(j) || '')], lim = (k) => (j) => { const n = whole(j[k]); return n === null ? str(j[k]) : count(n); };
  const rows = [
    row('Fits the subject', (j) => oneOf({ yes: 'Yes', unsure: 'Not sure', no: 'No' }, j.fit)),
    row('Indexed in', (j) => { const x = INDEXES.filter(([k]) => list(j.indexed).includes(k)).map((i) => i[1]); return x.length ? `${x.join(', ')}${j.seen ? '' : ' (not looked up yet)'}` : 'None ticked'; }),
    row('Warning signs', (j) => { const n = SIGNS.filter(([k]) => list(j.signs).includes(k)).length; return n ? count(n) : 'None ticked'; }),
    row('Peer review', (j) => oneOf(REVIEW, j.review)), row('Charge', (j) => str(j.charge)), row('First decision', (j) => str(j.time)),
    ...LIMIT_KEYS.map(([k, label]) => row(label, lim(k))), row('ISSN', (j) => readIssn(j.issn)?.value || str(j.issn)), row('Notes', (j) => str(j.notes)),
  ];
  return { columns: ['', ...js.map(journalName)], rows: rows.filter((r) => r.slice(1).some(Boolean)) };
}
export const journalBlocks = (journals, { title = '', credit = '' } = {}) => {
  const t = journalTable(journals);
  return [
    { kind: 'title', text: 'Choosing a Journal' }, { kind: 'p', text: `Paper: ${need(title, 'title')}`, bold: true },
    { kind: 'table', columns: t.columns, rows: t.rows, widths: t.columns.map((_, i) => (i ? 2 : 1.4)), small: t.columns.length > 4 },
    ...list(journals).map(obj).flatMap((j, i) => { const s = SIGNS.filter(([k]) => list(j.signs).includes(k)); return s.length ? [{ kind: 'h2', text: `Warning Signs: ${journalName(j, i)}` }, ...s.map((x) => ({ kind: 'bullet', text: x[1] }))] : []; }),
    ...(credit ? [{ kind: 'p', text: `Warning signs after: ${credit}` }] : []),
  ];
};

/* ------------------------------------------- the letter, point by point --- */

const NUM = { one: '1', two: '2', three: '3', four: '4', five: '5', i: '1', ii: '2', iii: '3', iv: '4' };
/* A line that opens the comments of one person, with what may follow it on the same line: "Reviewer #1: ..." (Editorial
 * Manager), "Reviewer: 1" (ScholarOne), "Reviewer A:" (Open Journal Systems), "Reviewer #1 (Remarks to the Author):". */
const PERSON = new RegExp(['^\\W*(?:(?:comments?|reports?|remarks)\\s+(?:from|by|of)\\s+(?:the\\s+)?)?',
  "((?:(?:academic|associate|section|handling|managing|guest|statistical|chief|deputy|senior)\\s+)?editor(?:-in-chief)?|(?:peer\\s+)?(?:reviewer|referee))(?:\\(s\\))?(?:['\u2019]?s?['\u2019]?)",
  '\\s*(?:reports?|comments?|remarks)?\\s*[#:.-]?\\s*(?:no\\.?|number)?\\s*#?\\s*(\\d{1,2}|one|two|three|four|five|i{1,3}|iv|[A-H])?(?![\\w])',
  "(?:['\u2019]s?)?\\s*(?:\\([^)]*\\)+)?\\s*(?:reports?|comments?|remarks)?\\s*(?:(?:to|for)\\s+(?:the\\s+)?authors?)?\\s*(?:[:.)-]+\\s*(.*))?$"].join(''), 'i');
/** Headings and rubrics of the systems, which are not points. */
const RUBRIC = /^\W*((?:confidential\s+)?(?:comments?|remarks)\s+(?:to|for)\s+(?:the\s+)?authors?|(?:editor['\u2019]?s?|reviewers?['\u2019]?s?(?:\(s\)['\u2019]?)?)\s+(?:comments?|reports?|responses? to questions)(?:\s+(?:to|for)\s+(?:the\s+)?authors?)?|(?:decision|recommendation)\s*:.*|our decision is\s*:.*|overall\s+recommendation.*|\(?there are no comments.*|see attached.*)\W*$/i;
/** The courtesies of a letter, which need no reply. */
const COURTESY = /^(dear\b.{0,80}[,:]?|(?:dr|prof|mr|mrs|ms)?\.?\s?(?:[A-Z][\w.'-]*\s){1,4}[A-Z][\w.'-]*:|(?:yours?\s+(?:sincerely|faithfully|truly)|(?:kind|best|warm)?\s*regards|sincerely|with best wishes)\b.{0,20})$/i;
const PART = /^\W*((?:major|minor|general|specific|other|additional|essential|further|statistical)\s+(?:comments?|points?|issues?|concerns?|revisions?|remarks?|corrections?)|title(?:\s+and\s+abstract)?|abstract|introduction|background|(?:materials?\s+and\s+)?methods?|methodology|results?|discussion|conclusions?|references?|tables?(?:\s+and\s+figures?)?|figures?|language|ethics|limitations?)\s*[:.-]?\s*$/i;
/* The start of a numbered, lettered or bulleted point. A capital with a full stop needs a capital after it: "E. coli" opens no point. */
const MARK = /^\s*(?:\(?(\d{1,2})\s*[.)\]:]\)?(?!\d)|(\d{1,2})\s*[-\u2013]\s+|(?:[Cc]omment|COMMENT|[Pp]oint|POINT|[Qq]uery|[Qq]|[Cc])\s*#?\s*(\d{1,2})\s*[.:)-]|[\u2022\u25cf\u25aa\u25e6*\u2013\u2014-]\s+|\(?[A-Ha-h]\)\s+|[a-h]\.\s+|[A-H]\.\s+(?=["'(\u201c]?[A-Z]))\s*/;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** The same text whatever its spaces and case, to find the reply again when the letter is edited. */
export const keyOf = (text) => { let h = 5381; for (const c of str(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 160)) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };

/** Points numbered within one run of text, as when the line breaks were lost on copying; `n` is the number the run began with. */
function inline(text, n = 0) {
  const cuts = [];
  let want = n + 1, from = 0;
  for (;;) {
    const re = new RegExp(`(^|[.?!:;)]\\s+)\\(?${want}[.)]\\s+(?=[A-Z"'(\\u201c])`, 'g');
    re.lastIndex = from;
    const m = re.exec(text);
    if (!m) break;
    cuts.push({ at: m.index + m[1].length, end: m.index + m[0].length }); from = m.index + m[0].length; want += 1;
  }
  if (cuts.length < (n ? 1 : 2)) return [text];
  const head = text.slice(0, cuts[0].at).trim(), out = cuts.map((c, i) => text.slice(c.end, cuts[i + 1]?.at).trim());
  return [...(head ? [head] : []), ...out].filter(Boolean);
}

/**
 * A letter split into points: [{ id: '1.2', who: 'Reviewer 1', part: 'Major comments', text, key }]. Numbered or bulleted points are
 * kept whole, with the paragraphs under them; without numbers, each paragraph is a point.
 */
export function splitReview(raw) {
  const lines = String(raw ?? '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').split('\n').map((l) => l.trim()), people = [];
  let now = null, part = '', signed = false;
  const open = (who) => { now = { who, items: [] }; people.push(now); part = ''; signed = false; };
  for (const line of lines) {
    if (/^[\s*=_~#-]*$/.test(line)) { if (now && !line) now.items.push({ gap: true }); continue; }
    if (COURTESY.test(line) && !MARK.test(line) && !PERSON.test(line)) { signed = signed || !/^dear\b|:$/i.test(line); continue; } // after "Yours sincerely" stands the name
    const p = line.length < 4000 && line.match(PERSON), tail = p ? str(p[3]) : '', solo = p && (p[2] || /^\W*(\w+\s+)?editor/i.test(line));
    // A sentence such as "The reviewer found ..." opens nobody: a heading is short, or has a number.
    if (p && solo && (tail || line.length <= 70) && !RUBRIC.test(line)) {
      const role = /editor/i.test(p[1]) ? 'Editor' : 'Reviewer', no = str(p[2]).toLowerCase(), id = NUM[no] || no.toUpperCase();
      open(`${role}${id ? ` ${id}` : ''}`);
      if (tail && !RUBRIC.test(tail)) now.items.push({ text: tail });
      continue;
    }
    if (RUBRIC.test(line)) { if (/^\W*editor/i.test(line)) open('Editor'); continue; }
    if (signed && line.length < 80) continue;
    if (!now) open('?');
    const h = line.match(PART);
    if (h) now.items.push({ part: cap(h[1].toLowerCase()) }); else now.items.push({ text: line });
  }
  // What stands before the first reviewer is from the editor; a letter that names nobody is from one reviewer.
  people.forEach((x) => { if (x.who === '?') x.who = people.length > 1 ? 'Editor' : 'Reviewer'; });
  const out = [];
  people.forEach((person) => {
    const marked = person.items.filter((x) => x.text && MARK.test(x.text)).length > 0, gaps = person.items.some((x, i) => x.gap && i > 0 && person.items.slice(0, i).some((y) => y.text) && person.items.slice(i).some((y) => y.text)), points = [];
    let last = null, fresh = true;
    part = '';
    for (const x of person.items) {
      if (x.part) { part = x.part; last = null; fresh = true; continue; }
      if (x.gap) { fresh = true; continue; }
      const m = marked && x.text.match(MARK);
      if (m) { last = { part, text: x.text.slice(m[0].length), own: true, n: Number(m[1] || m[2] || m[3]) || 0 }; points.push(last); }
      else if (!last || (!last.own && (fresh || !gaps)) ) { last = { part, text: x.text, own: false }; points.push(last); }
      else last.text += `${fresh ? '\n' : ' '}${x.text}`;
      fresh = false;
    }
    const next = (i) => points[i].n && points[i + 1]?.n === points[i].n + 1; // the numbers go on in the next line
    for (const [i, q] of points.entries()) for (const t of next(i) ? [q.text] : inline(q.text, q.n)) if (t) out.push({ id: '', who: person.who, part: q.part, text: t, key: keyOf(t) });
  });
  // Number the points: 1.1, 1.2 for reviewers with a number, E.1 for the editor.
  const seen = {};
  for (const p of out) { seen[p.who] = (seen[p.who] || 0) + 1; const id = p.who.match(/^Reviewer (\w+)$/)?.[1]; p.id = `${id || (p.who === 'Editor' ? 'E' : p.who.startsWith('Editor') ? `E${p.who.slice(7)}` : 'R')}.${seen[p.who]}`; }
  const used = {};
  for (const p of out) { used[p.key] = (used[p.key] || 0) + 1; if (used[p.key] > 1) p.key += `-${used[p.key]}`; }
  return out;
}

const RUDE = /\b(obviously|clearly,? (?:the reviewer|you)|(?:the )?reviewer (?:has )?(?:failed|misunderstood|misread|is wrong|does not understand|did not understand|did not read)|you (?:have )?(?:failed|misunderstood|misread)|nonsense|ridiculous|pointless|waste of)\b/i;
const VAGUE = /\b(?:is|are|was|were|has been|have been) (?:already )?(?:addressed|mentioned|described|explained|discussed|given|stated) in\b/i;
/** Points to settle in the replies: [{ ok, text }]. replies: { [key]: { reply, change, where, skip } }; skip: a courtesy that needs no reply. */
export function replyChecks(all, replies = {}) {
  const out = [], no = (text) => out.push({ ok: false, text }), of = (p) => obj(obj(replies)[p.key]), ids = (xs) => andList(xs.map((p) => p.id)), points = all.filter((p) => !of(p).skip);
  if (!points.length) return out;
  const blank = points.filter((p) => !str(of(p).reply)), done = points.filter((p) => str(of(p).reply));
  if (blank.length) no(`${count(blank.length)} of ${count(points.length)} points have no reply yet${blank.length <= 12 ? `: ${ids(blank)}` : ''}. Answer every one, also those you disagree with.`);
  else out.push({ ok: true, text: `All ${count(points.length)} points have a reply.` });
  const many = done.filter((p) => (p.text.match(/\?/g) || []).length > 1);
  if (many.length) no(`${ids(many)}: ${many.length === 1 ? 'the reviewer asks' : 'the reviewers ask'} more than one thing here. Make sure that the reply answers each.`);
  const rude = done.filter((p) => RUDE.test(str(of(p).reply)));
  if (rude.length) no(`${ids(rude)}: the tone may offend. If a reviewer did not follow the text, other readers will not either: make the text clearer and say so.`);
  const vague = done.filter((p) => VAGUE.test(str(of(p).reply)) && !str(of(p).change));
  if (vague.length) no(`${ids(vague)}: say whether those words were there before or are new, and quote them.`);
  const bare = done.filter((p) => str(of(p).change) && !str(of(p).where));
  if (bare.length) no(`${ids(bare)}: give the page and the lines of the change in the revised paper.`);
  return out;
}

/** The reply as blocks for docxBytes. o: { title, number, summary }. */
export function replyBlocks(points, replies = {}, o = {}) {
  const of = (p) => obj(obj(replies)[p.key]), B = [
    { kind: 'title', text: 'Reply to the Reviewers' }, { kind: 'p', text: `Paper: ${need(o.title, 'title')}`, bold: true }, { kind: 'p', text: need(o.number, 'number that the journal gave the paper'), lead: 'Manuscript number: ' },
    { kind: 'p', text: 'We thank the editor and the reviewers for their time and their comments. Each comment is given in full in a grey box, with our reply and the change below it. Pages and lines are those of the revised paper.' },
    { kind: 'h1', text: 'Main Changes' }, { kind: 'p', text: need(o.summary, 'the new data or analyses and the largest changes, in a few sentences, with any point that several reviewers raised') },
  ];
  let who = '', part = '';
  for (const p of points) {
    if (of(p).skip) continue;
    if (p.who !== who) { who = p.who; part = ''; B.push({ kind: 'h1', text: who }); }
    if (p.part && p.part !== part) { part = p.part; B.push({ kind: 'h2', text: part.replace(/ (?!and\b)[a-z]/g, (c) => c.toUpperCase()) }); }
    const a = of(p), rows = [[{ lead: `Comment ${p.id}`, fill: 'E6E6E6' }, { text: p.text, fill: 'E6E6E6' }], [{ lead: 'Reply' }, need(a.reply, 'reply')]];
    if (str(a.change) || str(a.where)) rows.push([{ lead: 'Change' }, `${str(a.change)}${str(a.where) ? `${str(a.change) ? '\n' : ''}(${str(a.where)})` : ''}`]); else rows.push([{ lead: 'Change' }, str(a.reply) ? 'No change to the text.' : '[INSERT: the new words, with page and lines]']);
    B.push({ kind: 'table', columns: [], rows, widths: [1, 5] });
  }
  return B;
}

/** A made-up letter, to see how the reply works. */
export const LETTER_EXAMPLE = `Dear Author,

Thank you for sending your paper to the journal. It may be suitable after a major revision. Please keep the text within 3,000 words.

Reviewer #1:
This is a useful survey from a district with little published data.
1. The title should name the study design.
2. How were the villages chosen, and what design effect was used for the sample size?
3. In Table 2 the percentages of the last row do not add up to 100.

Reviewer #2:
Major comments
1. A single HPLC run cannot tell sickle beta-thalassaemia from sickle cell anaemia in every child. Please discuss this.
2. The conclusion says that screening will reduce deaths. A survey cannot show that.
Minor comments
1. Line 45: "data was" should be "data were".

Yours sincerely,
The Editor`;
