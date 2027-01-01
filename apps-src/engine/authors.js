/* Who wrote the paper, and the statements a journal asks for. Authorship follows the four conditions of
 * the ICMJE; contributions use the 14 roles of CRediT, described in our own words; the use of AI follows
 * the nine items of GAMER, and is placed where the ICMJE or a publisher such as Elsevier wants it. From
 * these come the title page, the statements and the cover letter. Anything not given stays a place to
 * fill in, [INSERT: ...]. */
import { andList, count, inner, oneOf } from './format.js';
import { ethicsReport } from './ethics.js';

const str = (x) => (typeof x === 'string' ? x.trim() : typeof x === 'number' ? String(x) : '');
const list = (x) => (Array.isArray(x) ? x : []);
const need = (v, what) => str(v) || `[INSERT: ${what}]`;
const dot = (s) => (!s || /[.!?]$/.test(s) ? s : `${s}.`);
const bare = (s) => str(s).replace(/[.\s]+$/, '');

/* ----------------------------------------------------- check digits --- */

/** The check character of ISO 7064 MOD 11-2 (ORCID iDs) for 15 digits. */
export function mod112(digits) {
  let t = 0;
  for (const c of digits) t = (t + Number(c)) * 2;
  const r = (12 - (t % 11)) % 11;
  return r === 10 ? 'X' : String(r);
}
/** An ORCID iD: { ok, value } in its usual form, or { ok: false, error }; null when blank. */
export function readOrcid(text) {
  const s = str(text);
  if (!s) return null;
  const d = s.replace(/^.*orcid\.org\//i, '').replace(/[\s-]/g, '').toUpperCase();
  if (!/^\d{15}[\dX]$/.test(d)) return { ok: false, error: 'An ORCID iD has 16 digits; the last can be X.' };
  if (mod112(d.slice(0, 15)) !== d[15]) return { ok: false, error: 'The last digit does not fit the others: check for a typing slip.' };
  return { ok: true, value: d.replace(/(.{4})(?=.)/g, '$1-') };
}
/** An ISSN, checked by its last digit: the same shapes of answer. */
export function readIssn(text) {
  const s = str(text);
  if (!s) return null;
  const d = s.replace(/^(e-?|p-?)?issn[:\s]*/i, '').replace(/[\s-]/g, '').toUpperCase();
  if (!/^\d{7}[\dX]$/.test(d)) return { ok: false, error: 'An ISSN has eight digits; the last can be X.' };
  const r = (11 - ([...d.slice(0, 7)].reduce((t, c, i) => t + Number(c) * (8 - i), 0) % 11)) % 11;
  if ((r === 10 ? 'X' : String(r)) !== d[7]) return { ok: false, error: 'The last digit does not fit the others: check the ISSN on the ISSN Portal, because an invented one often fails here.' };
  return { ok: true, value: `${d.slice(0, 4)}-${d.slice(4)}` };
}
export const emailOk = (s) => /^[^\s@,;]+@[^\s@,;]+\.[A-Za-z]{2,}$/.test(str(s));

/* -------------------------------------------------- roles, conditions --- */

/** CRediT: [id, name as in the taxonomy, what it is in our words, what to thank a person for]. */
export const ROLES = [
  ['concept', 'Conceptualization', 'The idea and the aims', 'ideas'],
  ['curation', 'Data curation', 'Cleaning, documenting and keeping the data', 'managing the data'],
  ['analysis', 'Formal analysis', 'The statistical or other formal analysis', 'the analysis'],
  ['funding', 'Funding acquisition', 'Finding the money', 'obtaining funds'],
  ['investigation', 'Investigation', 'Collecting the data: interviews, examinations, tests', 'collecting data'],
  ['methodology', 'Methodology', 'Working out the methods', 'advice on the methods'],
  ['administration', 'Project administration', 'Running and coordinating the work', 'coordinating the work'],
  ['resources', 'Resources', 'Patients, samples, instruments, reagents or computers', 'providing patients, samples or equipment'],
  ['software', 'Software', 'Writing or testing code', 'programming'],
  ['supervision', 'Supervision', 'Leading and mentoring', 'supervision'],
  ['validation', 'Validation', 'Checking that the results can be reproduced', 'checking the results'],
  ['visualization', 'Visualization', 'Making the tables and figures', 'preparing the figures'],
  ['draft', 'Writing \u2013 original draft', 'Writing the first draft', 'help with writing'],
  ['review', 'Writing \u2013 review & editing', 'Critical review and revision of the text', 'comments on the draft'],
];
/** The four conditions of authorship (ICMJE), all of which an author meets. */
export const CONDITIONS = [
  ['work', 'Did the work', 'A substantial part in the idea or the design, or in collecting, analysing or interpreting the data'],
  ['wrote', 'Wrote or revised', 'Drafted the paper, or revised it critically for its content'],
  ['approved', 'Approved it', 'Approved the final version to be published'],
  ['answers', 'Answers for it', 'Agrees to answer for the whole work, and to see that any question about it is looked into'],
];
/** Papers that count for the promotion of a teacher in a medical college: clause 2(1)(j) and Table E of the regulations,
 * read on 1 January 2027. They have changed often. Look here first when they change again. */
export const PROMOTION = 'The regulations of the National Medical Commission of 30 June 2025 count original papers, meta-analyses, systematic reviews and case series, in journals that are indexed in MEDLINE, PubMed Central, the Science Citation Index, Embase, Scopus or DOAJ. The teacher must be among the first three authors. An associate professor needs two such papers from the time as assistant professor, and a professor two from the time as associate professor.';
/** Matching text in a thesis by the UGC regulations of 23 July 2018: [share, what follows]. */
export const MATCHING = [
  ['Up to 10%', 'No penalty'], ['Above 10%, up to 40%', 'A new version within six months'], ['Above 40%, up to 60%', 'No new version for one year'], ['Above 60%', 'The registration is cancelled'],
];
/** Roles that do not make an author on their own (ICMJE). */
const NOT_ENOUGH = ['funding', 'supervision', 'administration', 'resources'];

const TITLES = /^(?:(?:dr|prof(?:essor)?|mr|mrs|ms|miss|shri|smt|sri|er)\.?\s+)+/i;
export const cleanName = (s) => str(s).replace(TITLES, '').replace(/\s*,.*$/, '').replace(/\s+/g, ' ').trim();
/** Initials for each person, "A.P."; people who share them get initials and surname, "A. Panda". */
export function initialsOf(people) {
  const names = people.map((p) => cleanName(p?.name)), parts = names.map((n) => n.split(/[\s.]+/).filter(Boolean));
  const short = parts.map((w) => w.map((x) => `${x[0].toUpperCase()}.`).join('')), twice = (xs, x) => x && xs.filter((y) => y === x).length > 1;
  const longer = parts.map((w, i) => (w.length > 1 ? `${w.slice(0, -1).map((x) => `${x[0].toUpperCase()}.`).join('')} ${w[w.length - 1]}` : names[i]));
  return names.map((n, i) => (!twice(short, short[i]) ? short[i] : !twice(longer, longer[i]) ? longer[i] : n));
}
/** Name for a person not named yet. */
const nameOf = (p, i) => cleanName(p?.name) || `[INSERT: name of author ${i + 1}]`;
export const authorsOf = (people) => list(people).filter((p) => p && p.kind !== 'thanks');
export const thankedOf = (people) => list(people).filter((p) => p && p.kind === 'thanks');
const AI_NAME = /\b(chat\s?gpt|gpt[\s-]?\d|open\s?ai|google (bard|gemini)|gemini\s*(\d|pro|$)|copilot|deepseek|perplexity|mistral ai|llama\s*\d|claude\s*(ai|opus|sonnet|haiku|\d|$))/i;

/** Points to settle about the people: [{ ok, text }]. */
export function authorChecks(people) {
  const out = [], no = (text) => out.push({ ok: false, text }), A = authorsOf(people), T = thankedOf(people), named = [...A, ...T].filter((p) => cleanName(p.name)), roles = (p) => list(p.roles), who = (p) => cleanName(p.name);
  if (!A.some((p) => cleanName(p.name))) return [{ ok: false, text: 'Add the authors, in the order agreed.' }];
  for (const p of A) if (AI_NAME.test(str(p.name))) no(`${str(p.name)} cannot be an author: an AI tool cannot approve the paper or answer for it. Declare its use under Statements.`);
  const same = named.filter((p, i) => named.findIndex((q) => who(q).toLowerCase() === who(p).toLowerCase()) < i);
  if (same.length) no(`${andList([...new Set(same.map(who))])}: entered twice.`);
  const lead = A.filter((p) => p.corresponding);
  if (lead.length !== 1) no(lead.length ? 'More than one corresponding author is marked. Most journals want one.' : 'Mark the corresponding author.');
  else if (!str(lead[0].email)) no(`Give an email address for ${who(lead[0]) || 'the corresponding author'}, one that will still work in some years.`);
  if (A.some((p) => list(p.meets).length)) {
    for (const p of A) { const gap = CONDITIONS.filter(([id]) => !list(p.meets).includes(id)); if (who(p) && gap.length) no(`${who(p)}: ${gap.length === 4 ? 'none of the four conditions is' : `${andList(gap.map((g) => `"${g[1]}"`))} ${gap.length === 1 ? 'is' : 'are'} not`} ticked. An author meets all four: let ${who(p)} do that part, or give thanks instead.`); }
    for (const p of T) if (who(p) && CONDITIONS.every(([id]) => list(p.meets).includes(id))) no(`${who(p)} meets all four conditions, and so belongs among the authors.`);
  } else no('Tick the four conditions of authorship for each person.');
  if (named.some((p) => roles(p).length)) {
    for (const p of A) { if (!who(p)) continue; if (!roles(p).length) no(`${who(p)} has no role yet.`); else if (roles(p).every((r) => NOT_ENOUGH.includes(r))) no(`${who(p)} has only ${andList(roles(p).map((r) => ROLES.find((x) => x[0] === r)?.[1].toLowerCase()).filter(Boolean))}. The ICMJE does not count this as authorship on its own.`); }
    const nobody = ['draft', 'analysis'].filter((r) => !named.some((p) => roles(p).includes(r)));
    if (nobody.length) no(`Nobody has the role ${andList(nobody.map((r) => `"${ROLES.find((x) => x[0] === r)[1]}"`))}. Whoever did it should be named: a writer or an analyst left out is a ghost author.`);
  } else no('Give each person their roles.');
  if (!out.length) out.push({ ok: true, text: `${A.length === 1 ? 'The author meets' : `All ${A.length} authors meet`} the four conditions of authorship, and every author has a role.` });
  return out;
}

/** Who did what, by person or by role. */
export function contributionsText(people, { by = 'person' } = {}) {
  const A = authorsOf(people), ini = initialsOf(A), has = A.some((p) => list(p.roles).length);
  if (!has) return '';
  const label = (i) => ini[i] || nameOf(A[i], i);
  const body = by === 'role'
    ? ROLES.map(([id, name]) => { const w = A.map((p, i) => (list(p.roles).includes(id) ? label(i) : null)).filter(Boolean); return w.length ? `${name}: ${w.join(', ')}` : null; }).filter(Boolean).join('; ')
    : A.map((p, i) => { const r = ROLES.filter(([id]) => list(p.roles).includes(id)).map(([, name]) => name); return r.length ? `${label(i)}: ${r.join(', ')}` : null; }).filter(Boolean).join('; ');
  const all = A.every((p) => ['approved', 'answers'].every((c) => list(p.meets).includes(c)));
  const g = A.findIndex((p) => p.guarantor);
  return `${dot(body)}${all ? ` ${A.length === 1 ? 'The author approved' : 'All authors approved'} the final version and ${A.length === 1 ? 'answers' : 'answer'} for the whole of the work.` : ''}${g >= 0 ? ` ${label(g)} is the guarantor.` : ''}`;
}

const SUP = '\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079';
const sup = (n) => String(n).replace(/\d/g, (d) => SUP[d]);
/** The line of authors with their affiliations numbered: { line, places }. */
export function byline(people) {
  const A = authorsOf(people), places = [];
  const at = (text) => { const key = text.toLowerCase().replace(/[\s,.]+/g, ' ').trim(); let i = places.findIndex((p) => p.key === key); if (i < 0) { places.push({ key, text }); i = places.length - 1; } return i + 1; };
  const rows = A.map((p) => ({ p, n: str(p.place).split(/\s*[;\n]+\s*/).filter(Boolean).map((t) => at(bare(t))) }));
  const line = rows.map(({ p, n }, i) => `${nameOf(p, i)}${str(p.degrees) ? `, ${str(p.degrees)}` : ''}${places.length > 1 ? n.map(sup).join(',') : ''}${p.corresponding && A.length > 1 ? '*' : ''}`);
  return { line: line.length < 2 ? line.join('') : A.some((p) => str(p.degrees)) ? `${line.slice(0, -1).join('; ')}; and ${line[line.length - 1]}` : andList(line), places: places.map((x, i) => `${places.length > 1 ? sup(i + 1) : ''}${x.text}`) };
}

/* ---------------------------------------------------------- statements --- */

/** What an AI tool was used for: [id, label, words for the sentence, where the ICMJE wants it]. */
export const AI_TASKS = [
  ['language', 'Correcting the language', 'correct the language', 'thanks'], ['draft', 'Drafting text', 'draft text', 'thanks'], ['translate', 'Translating', 'translate text', 'thanks'], ['ideas', 'Exploring ideas', 'explore ideas', 'thanks'],
  ['search', 'Finding literature', 'find literature', 'methods'], ['transcribe', 'Transcribing or coding interviews', 'transcribe or code interviews', 'methods'], ['code', 'Writing or checking code', 'write or check code', 'methods'],
  ['analysis', 'Analysing data', 'analyse data', 'methods'], ['figures', 'Making figures', 'make figures', 'methods'],
];
export const AI_DATA = [['none', 'No'], ['deid', 'Yes, with identifiers removed'], ['personal', 'Yes, with identifiers']];
const tasksOf = (ai) => AI_TASKS.filter(([id]) => list(ai.tasks).includes(id));

/** The sentences on AI: { all, thanks, methods }: the whole statement, and the parts for the acknowledgements and the methods. */
export function aiText(ai = {}) {
  if (ai.used === 'no') { const t = 'No generative AI tool was used in this study or in writing this paper.'; return { all: t, thanks: t, methods: '' }; }
  if (ai.used !== 'yes') return { all: '', thanks: '', methods: '' };
  const named = need(ai.tools, 'the AI tool, with its version and its maker'), when = need(ai.dates, 'when it was used'), tool = /[^)]\)$/.test(named) ? `${named.slice(0, -1)}; ${when})` : `${named} (${when})`, writing = ['language', 'draft', 'translate'];
  const check = str(ai.checked) ? `${str(ai.checked).replace(/([^.A-Z])\.$/, '$1').replace(/^./, (c) => c.toUpperCase())} checked and corrected its output` : '[INSERT: who checked its output, and how]', data = oneOf({ none: 'No information about participants was entered.', deid: 'Data about participants were entered only after identifiers had been removed.', personal: 'Data with identifiers were entered: [INSERT: with what consent and approval, and how they were protected].' }, ai.data) || '[INSERT: whether data about participants were entered].';
  const prompts = oneOf({ supplement: ' The prompts and the unedited responses are in the supplementary files.', request: ' The prompts and the unedited responses are available from the authors.' }, ai.prompts) || '';
  const effect = str(ai.effect) ? ` ${dot(str(ai.effect).replace(/^./, (c) => c.toUpperCase()))}` : '';
  const of = (part) => { const t = tasksOf(ai).filter((x) => part === 'all' || x[3] === part), text = t.filter((x) => writing.includes(x[0])), rest = t.filter((x) => !writing.includes(x[0])), where = str(ai.sections) && text.length ? ` in ${inner(bare(ai.sections)).replace(/^in\s+/, '')}` : ''; const did = where && rest.length ? `${andList(text.map((x) => x[2]))}${where}, and to ${andList(rest.map((x) => x[2]))}` : `${andList(t.map((x) => x[2]))}${where}`; return t.length || part === 'all' ? `We used ${tool} to ${t.length ? did : '[INSERT: what it was used for]'}. ${check}, and the authors take full responsibility for the content. ${data}${prompts}${effect}` : ''; };
  return { all: of('all'), thanks: of('thanks'), methods: of('methods') };
}

/** The nine items of GAMER, filled from the same answers: [[number, item, text]]. */
export function gamerRows(ai = {}) {
  const yes = ai.used === 'yes', na = ai.used === 'no' ? 'Not applicable' : '[INSERT: yes or no]', t = tasksOf(ai);
  return [
    [1, 'General declaration', yes ? 'Yes' : ai.used === 'no' ? 'No generative AI tool was used' : '[INSERT: yes or no]'],
    [2, 'Tools, versions and dates', yes ? `${need(ai.tools, 'tools and versions')}; ${need(ai.dates, 'dates of use')}` : na],
    [3, 'Prompting technique', yes ? `${need(ai.prompting, 'how you prompted it, if in a particular way')}. Prompts and unedited responses: ${oneOf({ supplement: 'in the supplementary files', request: 'from the authors on request', none: 'not kept' }, ai.prompts) || '[INSERT: where they are]'}` : na],
    [4, 'New or fine-tuned model', yes ? str(ai.model) || 'None developed' : na],
    [5, 'Role of the tool in the study', yes ? (t.length ? t.map((x) => x[1]).join('; ') : '[INSERT: what it was used for]') : na],
    [6, 'Sections it contributed to', yes ? need(ai.sections, 'sections or paragraphs') : na],
    [7, 'How its content was checked', yes ? (str(ai.checked) ? `Checked and corrected by ${inner(str(ai.checked))}` : '[INSERT: who checked it, and how]') : na],
    [8, 'Privacy and confidentiality', yes ? oneOf({ none: 'No data about participants were entered', deid: 'Identifiers were removed before data were entered', personal: 'Data with identifiers were entered: [INSERT: consent, approval and protection]' }, ai.data) || '[INSERT: whether data about participants were entered]' : na],
    [9, 'Influence on the conclusions', yes ? need(ai.effect, 'whether it may have influenced the results or the conclusions, and how') : na],
  ];
}

/** Ethics approval and consent, from the review in the study plan: { committee, number, date, res }. */
export function ethicsText({ committee, number, date, res } = {}) {
  const base = res && !res.error ? ethicsReport(res) : str(committee) || str(number) ? 'The [INSERT: name of the ethics committee] approved the study ([INSERT: reference number], dated [INSERT: date]). [INSERT: how consent was taken.] The study followed the ICMR National Ethical Guidelines for Biomedical and Health Research Involving Human Participants (2017).' : '';
  const put = (t, slot, v) => (str(v) ? t.replace(slot, () => str(v).replace(/^the\s+/i, '')) : t);
  const name = str(committee); // "The Institutional Ethics Committee, X, approved": a comma opened inside the name is closed after it
  return put(put(put(base, '[INSERT: name of the ethics committee]', name.includes(',') && !/,$/.test(name) ? `${name},` : name), '[INSERT: reference number]', number), '[INSERT: date]', date);
}

const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
/** Year and month as one number from "June 2026", "5 June 2026", "2026-06-05" or "05/06/2026" (day first); NaN if it cannot be read. */
export function monthOf(text) {
  const s = str(text).toLowerCase(), y = s.match(/\b(19|20)\d{2}\b/);
  if (!y) return NaN;
  const w = MONTHS.findIndex((m) => new RegExp(`\\b${m}`).test(s)), iso = s.match(/^(\d{4})-(\d{1,2})/), dmy = s.match(/^\d{1,2}[/.-](\d{1,2})[/.-]\d{4}$/);
  const m = w >= 0 ? w : iso ? Number(iso[2]) - 1 : dmy ? Number(dmy[1]) - 1 : NaN;
  return m >= 0 && m < 12 ? Number(y[0]) * 12 + m : NaN;
}

const REGISTRIES = [['CTRI', 'the Clinical Trials Registry - India', /^CTRI\/\d{4}\/\d{2}\/\d{6}$/, 'CTRI/2026/01/012345'], ['PROSPERO', 'PROSPERO', /^CRD42\d{9,10}$/, 'CRD42 and nine or ten more digits'], ['ClinicalTrials.gov', 'ClinicalTrials.gov', /^NCT\d{8}$/, 'NCT and eight digits'], ['OSF', 'the Open Science Framework', null, ''], ['other', '', null, '']];
export const REGISTRY_NAMES = REGISTRIES.map((r) => r[0]);
/** r: { status: 'yes' | 'no', registry, other, number, date, start }; start is when the study began. */
export function registrationText(r = {}, what = 'study') {
  if (r.status === 'no') return `The ${what} was not registered.`;
  if (r.status !== 'yes') return '';
  const reg = REGISTRIES.find((x) => x[0] === r.registry) || REGISTRIES[0], name = reg[0] === 'other' ? need(r.other, 'name of the registry') : reg[1];
  const a = monthOf(r.date), b = monthOf(r.start), before = Number.isFinite(a) && Number.isFinite(b) && what !== 'review' ? (a < b ? ', before the first participant was enrolled' : a > b ? ', after enrolment had begun' : '') : '';
  return `The ${what} was registered in ${name} (${need(r.number, 'registration number')}) on ${need(r.date, 'date of registration')}${before}.`;
}
export function registrationChecks(r = {}, what = 'study') {
  const out = [], reg = REGISTRIES.find((x) => x[0] === r.registry) || REGISTRIES[0], n = str(r.number).toUpperCase().replace(/\s/g, '');
  if (r.status === 'yes' && n && reg[2] && !reg[2].test(n)) out.push({ ok: false, text: `The number does not look like one from ${reg[0]}, such as ${reg[3]}. Copy it from the registry.` });
  if (r.status === 'yes' && / after enrolment/.test(registrationText(r, what))) out.push({ ok: false, text: 'The trial was registered after enrolment had begun. Journals that follow the ICMJE may refuse it: say so in the cover letter, with the reason.' });
  if (r.status === 'no' && what === 'trial') out.push({ ok: false, text: 'Journals that follow the ICMJE publish a trial only if it was registered before the first participant was enrolled.' });
  return out;
}

/** f: { kind: 'none' | 'funded', source, role: 'none' | 'some', part } */
export const fundingText = (f = {}) => (f.kind === 'none' ? 'This work received no specific funding.' : f.kind === 'funded' ? `This work was funded by ${bare(need(f.source, 'the funder, with the number of the grant'))}. ${f.role === 'none' ? 'The funder had no part in the design, the conduct, the analysis, the writing or the decision to publish.' : `The funder's part: ${dot(need(f.part, 'what the funder did in the design, the conduct, the analysis, the writing and the decision to publish'))}`}` : '');
export const conflictText = (c = {}, n = 2) => (c.kind === 'none' ? `The ${n === 1 ? 'author has' : 'authors have'} no conflicts of interest to declare.` : c.kind === 'some' ? dot(need(c.text, 'who has which interest, by initials')) : '');

/** The seven questions of the ICMJE's data sharing statement for trials. */
export const SHARING = [
  ['ipd', 'Will individual participant data be available, with data dictionaries?', 'Yes or no'], ['what', 'Which data?', 'The data behind the results in this paper, after identifiers are removed'], ['documents', 'Which other documents?', 'Protocol and statistical analysis plan'],
  ['when', 'From when, and until when?', 'From three months to five years after publication'], ['whom', 'With whom?', 'Researchers with a sound proposal'], ['purpose', 'For what kind of analysis?', 'To reach the aims of the approved proposal'], ['how', 'How?', 'By writing to the corresponding author; a data access agreement is signed'],
];
/** d: { kind: 'paper' | 'repository' | 'request' | 'no' | 'trial', where, reason, ...answers }. */
export function dataText(d = {}) {
  if (d.kind === 'paper') return 'All the data behind the findings are in this paper and its supplementary files.';
  if (d.kind === 'repository') return `The data, with identifiers removed, are in ${bare(need(d.where, 'the repository, with its address or DOI'))}.`;
  if (d.kind === 'request') return `The data, with identifiers removed, are available from the corresponding author on request${str(d.where) ? `, ${inner(bare(d.where))}` : ''}.`;
  if (d.kind === 'no') return `The data cannot be shared: ${inner(dot(need(d.reason, 'why')))}`;
  if (d.kind === 'trial') return SHARING.map(([k, q]) => `${q} ${/^no\b/i.test(str(d.ipd)) && k !== 'ipd' && !str(d[k]) ? 'Not applicable.' : dot(need(d[k], 'answer'))}`).join(' ');
  return '';
}

/** e: { kind: 'none' | 'thesis' | 'conference' | 'preprint' | 'other', text } */
export function earlierText(e = {}) {
  const t = bare(e.text);
  return e.kind === 'none' ? 'No part of this work has been published or presented before.'
    : e.kind === 'thesis' ? `This paper comes from ${t ? inner(t) : 'the thesis of [INSERT: name, degree, university and year]'}.`
    : e.kind === 'conference' ? `Part of this work was presented at ${t || '[INSERT: conference, place and date]'}.`
    : e.kind === 'preprint' ? `An earlier version is a preprint: ${t || '[INSERT: server and DOI]'}.`
    : e.kind === 'other' ? dot(need(e.text, 'where the work has appeared before')) : '';
}

/** Thanks for those who helped, with the free text and, where it belongs here, the use of AI. */
export function thanksText(people, { text = '', ai = '' } = {}) {
  const T = thankedOf(people).filter((p) => cleanName(p.name));
  const say = T.map((p) => { const r = ROLES.filter(([id]) => list(p.roles).includes(id)).map((x) => x[3]); return `${str(p.name)} for ${r.length ? andList(r) : '[INSERT: what they did]'}`; });
  return [T.length ? `We thank ${say.length > 2 ? `${say.slice(0, -1).join('; ')}; and ${say[say.length - 1]}` : andList(say)}.` : '', str(text) ? dot(str(text)) : '', ai].filter(Boolean).join(' ');
}

/** Points to settle about the statements: [{ ok, text }]. */
export function statementChecks({ ai = {}, people = [], thanks = '', trial = false, review = false, registration = {}, data = {} } = {}) {
  const what = trial ? 'trial' : review ? 'review' : 'study', out = registrationChecks(registration, what), no = (text) => out.push({ ok: false, text });
  if (ai.used === 'yes' && ai.data === 'personal') no('Data with identifiers went into an AI tool. Tell the ethics committee, find out what the maker keeps, and be ready to show the approval.');
  if (ai.used === 'yes' && list(ai.tasks).includes('search')) no('Open every reference the AI tool gave and read it: such tools invent references. An answer of the tool is not a source to cite.');
  if (ai.used === 'yes' && !str(ai.checked)) no('Say who checked the output of the AI tool.');
  if (thankedOf(people).some((p) => cleanName(p.name)) || str(thanks)) no('Ask everyone you thank for their agreement in writing: a reader may take thanks as their support of the paper.');
  if (trial && data.kind && data.kind !== 'trial') no('A trial needs the longer data sharing statement of the ICMJE, with its seven questions.');
  return out;
}

/* ----------------------------------------------------------- documents --- */
const tally = (n) => (Number.isFinite(n) ? count(n) : '[INSERT: number]');

/**
 * The title page. o: { title, short, type, people, counts: { abstract, text, table, figure, references }, statements: [[name, text]] };
 * the counts are those of the finished draft.
 * The names are here and not in the manuscript, because many journals send the paper to reviewers without them.
 */
export function titlePageBlocks(o) {
  const A = authorsOf(o.people), { line, places } = byline(o.people), lead = A.find((p) => p.corresponding) || (A.length === 1 ? A[0] : null), i = A.indexOf(lead);
  const ids = A.map((p, k) => { const r = readOrcid(p.orcid); return r?.ok ? `${nameOf(p, k)}: https://orcid.org/${r.value}` : null; }).filter(Boolean), p = (text, more) => ({ kind: 'p', text, ...more });
  return [
    { kind: 'title', text: need(o.title, 'title, with the study design in it') },
    p(need(o.short, 'short title, if the journal asks for one'), { lead: 'Short title: ' }), p(need(o.type, 'type of article'), { lead: 'Type of article: ' }),
    { kind: 'h2', text: 'Authors' }, p(line || '[INSERT: the authors, in the order agreed]'), ...(places.length ? places : ['[INSERT: departments, institutions and places]']).map((t) => p(t)),
    { kind: 'h2', text: 'Corresponding Author' }, p([lead ? nameOf(lead, i) : '[INSERT: name]', str(lead?.address) || str(lead?.place) || '[INSERT: address]', `Email: ${need(lead?.email, 'email')}`, `Phone: ${need(lead?.phone, 'phone')}`].join('. ').replace(/\.\./g, '.')),
    ...(ids.length ? [{ kind: 'h2', text: 'ORCID iDs' }, ...ids.map((t) => p(t))] : []),
    { kind: 'h2', text: 'Counts' }, p(`Words in the abstract: ${tally(o.counts?.abstract)}. Words in the text: ${tally(o.counts?.text)}. Tables: ${tally(o.counts?.table)}. Figures: ${tally(o.counts?.figure)}. References: ${tally(o.counts?.references)}.`),
    ...(o.statements || []).filter(([, t]) => str(t)).flatMap(([name, t]) => [{ kind: 'h2', text: name }, p(t)]),
  ];
}

/** The statements on their own. */
export const statementBlocks = (rows, { title = '', gamer = null, credit = '' } = {}) => [
  { kind: 'title', text: 'Statements' }, { kind: 'p', text: `Paper: ${need(title, 'title')}`, bold: true },
  ...rows.flatMap(([name, t, ask]) => [{ kind: 'h2', text: name }, { kind: 'p', text: str(t) || `[INSERT: ${ask}]` }]),
  ...(gamer ? [{ kind: 'break' }, { kind: 'h1', text: 'Use of Generative AI: The GAMER Items' }, { kind: 'table', columns: ['No.', 'Item', 'Answer'], widths: [0.5, 2, 4], rows: gamer.map((r) => r.map(String)) }, { kind: 'p', text: credit }] : []),
];

/**
 * The cover letter. l: { journal, editor, type, finding, why, others, reviewers, date, agreed, sole }; o: { title, people, earlier,
 * conflicts, ai, registration }. What the authors declare (that all agree, that the paper is with no other journal) is written only
 * when they have ticked it: agreed, sole.
 */
export function letterBlocks(l = {}, o = {}) {
  const A = authorsOf(o.people), lead = A.find((p) => p.corresponding) || A[0], one = A.length === 1, p = (text, more) => ({ kind: 'p', text, ...more }), editor = str(l.editor);
  const finding = str(l.finding) ? dot(str(l.finding)) : '[INSERT: what you found, in one or two sentences, with the number that matters most]', why = str(l.why) ? dot(str(l.why)) : '[INSERT: why the readers of this journal need to know]';
  return [
    p(need(l.date, 'date')), p(editor ? `${editor}, Editor` : 'The Editor'), p(need(l.journal, 'name of the journal')), p(`Dear ${editor || 'Editor'},`),
    p(`Please consider our paper "${need(o.title, 'title')}" for publication in ${need(l.journal, 'name of the journal')}${str(l.type) ? ` as ${/^[aeiou]/i.test(str(l.type)) ? 'an' : 'a'} ${inner(str(l.type))}` : ''}.`),
    p(`${finding} ${why}`),
    p([!l.agreed ? '[INSERT: that all authors have read and approved the manuscript, agree to its submission, and meet the ICMJE conditions of authorship]' : one ? 'I have approved the manuscript, and I meet the ICMJE conditions of authorship.' : 'All authors have read and approved the manuscript, agree to its submission, and meet the ICMJE conditions of authorship.',
      l.sole ? 'The paper is not under consideration by another journal.' : '[INSERT: that the paper is not under consideration by another journal]', str(o.earlier) || '[INSERT: whether any part has been published, presented or posted before]'].join(' ')),
    ...(str(o.registration) ? [p(str(o.registration))] : []),
    p([str(o.conflicts) || '[INSERT: conflicts of interest, or that there are none]', str(o.ai) || '[INSERT: whether a generative AI tool was used, for what, and who checked it]'].join(' ')),
    ...(str(l.others) ? [p(dot(str(l.others)))] : []), ...(str(l.reviewers) ? [p(`We suggest these reviewers, with whom we have no close ties: ${dot(str(l.reviewers))}`)] : []),
    p('Thank you for your time.'), p('Yours sincerely,'), p([lead ? nameOf(lead, 0) : '[INSERT: name]', str(lead?.degrees)].filter(Boolean).join(', ')), ...(one ? [] : [p('For all the authors')]),
    p([str(lead?.address) || str(lead?.place) || '[INSERT: address]', `Email: ${need(lead?.email, 'email')}`, `Phone: ${need(lead?.phone, 'phone')}`].join('. ')),
  ];
}
