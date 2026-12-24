/* Qualitative and mixed methods research.
 *
 * Five approaches, with whom to choose, what to collect and how many (Korstjens and Moser 2017; Moser
 * and Korstjens 2018), the numbers at which empirical studies reached saturation (Hennink and Kaiser
 * 2022), and the five things information power depends on (Malterud and colleagues 2016). Prompts on the
 * wording of a topic guide. Thematic saturation by base size, run length and new information threshold
 * (Guest, Namey and Chen 2020), for work with an agreed codebook; Braun and Clarke (2021) hold that it does
 * not fit reflexive thematic analysis, so the protocol text and the checks keep the two apart. Ways to
 * analyse, and strategies for trustworthiness (Korstjens and Moser 2018). Themes, codes and quotations as tables. Mixed methods designs and the joint display (Fetters,
 * Curry and Creswell 2013). The items of COREQ, SRQR and GRAMMS, named as published and described in our
 * own words. Word files are built from blocks (engine/docx.js); figures are neutral SVG.
 */
import { andList } from './format.js';
import { mulberry32 } from './random.js';
import { FONT, LINE, PAD, wrap, boxHeight, textWidth, svgEsc as esc } from './svgtext.js';

const str = (x) => (typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '');
const has = (x) => str(x).trim() !== '';
const trim = (x) => str(x).trim();
const list = (x) => (Array.isArray(x) ? x : []);
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/** A count typed by a person: null when blank, NaN when it is not a whole number. */
const whole = (x) => (!has(x) ? null : /^\d{1,4}$/.test(trim(x)) ? Number(trim(x)) : NaN);
const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;

/* ---------------------------------------------- approach and sample --- */

/** The approaches: what each asks, whom it needs and what it gives. `numbers` are the tentative estimates of Moser and Korstjens (2018), or from the review named in `from`. */
export const APPROACHES = [
  {
    id: 'descriptive', name: 'Qualitative description', says: 'a qualitative descriptive approach',
    ask: 'What do people think, do or need?', sub: 'A plain account, close to their own words',
    about: 'Reports what participants say and do in everyday terms, without building a theory. It suits questions that come from a programme or a clinic.',
    sampling: 'maxvar', who: 'People with direct experience of the topic, who differ in ways that might matter, such as age, distance or role',
    data: 'In-depth interviews, focus group discussions, or both', analysis: 'thematic', findings: 'Themes, each shown with quotations',
    numbers: '9 to 17 interviews or 4 to 8 focus group discussions with each kind of participant', from: 'Hennink and Kaiser 2022',
  },
  {
    id: 'phenomenology', name: 'Phenomenology', says: 'a phenomenological approach',
    ask: 'What is it like to live through this?', sub: 'What an experience means to those who have had it',
    about: 'Explores how individuals make sense of an experience they share, such as living with sickle cell disease.',
    sampling: 'criterion', who: 'People who have all had the experience, and differ in other ways',
    data: 'Individual in-depth interviews', analysis: 'phenomenological', findings: 'A narrative of what the experience is at its core',
    numbers: 'Fewer than 10 interviews',
  },
  {
    id: 'grounded', name: 'Grounded theory', says: 'a grounded theory approach',
    ask: 'How does this come about?', sub: 'An explanation of a process, built from the data',
    about: 'Builds a theory of a social process, such as how families decide on hospital care. Sampling, interviews and analysis go on together, each shaping the next.',
    sampling: 'theoretical', who: 'People chosen on purpose at first, and later for what the emerging theory still needs',
    data: 'In-depth interviews, with observation or group discussions when they help', analysis: 'grounded', findings: 'A theory, often drawn as a diagram',
    numbers: '20 to 30 interviews',
  },
  {
    id: 'ethnography', name: 'Ethnography', says: 'an ethnographic approach',
    ask: 'How does this group live or work?', sub: 'A culture, seen from the inside',
    about: 'Describes the shared ways of a group, such as birth customs in a village or the routines of a ward, from time spent with its members.',
    sampling: 'purposive', who: 'Key informants who know the culture well and can explain it to others',
    data: 'Observation and field notes, with interviews and group discussions', analysis: 'ethnographic', findings: 'A detailed description of the culture and how it works',
    numbers: '25 to 50 interviews and observations, including 4 to 6 focus group discussions',
  },
  {
    id: 'case', name: 'Case study', says: 'a qualitative case study design',
    ask: 'What happened in this case?', sub: 'One facility, event or programme, in depth',
    about: 'Studies one case, or a few, from several sides: a health centre, an outbreak response, a pilot project.',
    sampling: 'purposive', who: 'People who saw the case from different positions',
    data: 'Interviews, documents, records and observation together', analysis: 'thematic', findings: 'An account of the case that brings its sources together',
    numbers: '',
  },
];
const approachOf = (id) => APPROACHES.find((a) => a.id === id) || null;

/** Ways of choosing participants, in our words, after the list in Moser and Korstjens (2018, box 1). `say` completes "Participants will be chosen ...". */
export const SAMPLING = [
  { id: 'purposive', name: 'Purposive', def: 'The people judged most able to tell you about the topic', say: 'purposively, as those most able to speak about the topic: [INSERT: who, and why them]' },
  { id: 'maxvar', name: 'Maximum variation', def: 'People who differ widely in what might matter, such as age, distance or role', say: 'by maximum variation sampling, to differ in [INSERT: characteristics, such as age, distance and role]' },
  { id: 'criterion', name: 'Criterion', def: 'Everyone chosen meets a set criterion, such as having had the experience', say: 'by criterion sampling: each will have [INSERT: the experience they must share]' },
  { id: 'theoretical', name: 'Theoretical', def: 'Each round is chosen for what the emerging theory still needs', say: 'purposively at first, and then by theoretical sampling, for what the emerging theory still needs' },
  { id: 'snowball', name: 'Snowball', def: 'Participants lead you to others; useful for groups that are hard to reach', say: 'by snowball sampling, starting from [INSERT: first contacts]' },
  { id: 'typical', name: 'Typical case', def: 'Average members of the group', say: 'as typical cases of [INSERT: the group]' },
  { id: 'extreme', name: 'Extreme case', def: 'The most unusual cases, such as the villages with the best and the worst coverage', say: 'as extreme cases, standing out by [INSERT: how]' },
  { id: 'confirming', name: 'Confirming and disconfirming cases', def: 'People likely to support, or to challenge, the pattern seen so far', say: 'to confirm or to challenge the pattern seen in earlier interviews' },
  { id: 'convenience', name: 'Convenience', def: 'Whoever is easily available; say why no better choice was possible', say: 'by convenience, because [INSERT: why no better choice was possible]' },
];

/** What information power depends on (Malterud and colleagues 2016): `few` lets the sample be smaller, `many` asks for a larger one. */
export const INFO_POWER = [
  { id: 'aim', name: 'Aim of the study', few: 'Narrow', many: 'Broad', fewSay: 'the aim is narrow', manySay: 'the aim is broad' },
  { id: 'specificity', name: 'Participants', few: 'All have the exact experience', many: 'Experience varies', fewSay: 'the participants all have the experience being studied', manySay: 'the participants vary in how much of the experience they have had' },
  { id: 'theory', name: 'Established theory', few: 'Guides the study', many: 'Not used', fewSay: 'an established theory guides the study', manySay: 'no established theory guides the study' },
  { id: 'dialogue', name: 'Quality of the dialogue', few: 'Strong', many: 'Weak or uncertain', fewSay: 'the interviews are expected to be rich', manySay: 'some interviews may be thin' },
  { id: 'analysis', name: 'Analysis', few: 'A few accounts in depth', many: 'Comparison across accounts', fewSay: 'a few accounts are analysed in depth', manySay: 'accounts are compared across participants' },
];

/** Answers { aim: 'few' | 'many', ... }: which way each points, and a sentence for the protocol. The model gives a direction, never a number. */
export function infoPower(answers = {}) {
  const a = obj(answers);
  const few = INFO_POWER.filter((x) => a[x.id] === 'few'), many = INFO_POWER.filter((x) => a[x.id] === 'many');
  const answered = few.length + many.length;
  const sentence = answered < INFO_POWER.length ? '' : `The number was judged by information power (Malterud and colleagues 2016)${few.length ? `: ${andList(few.map((x) => x.fewSay))}, which ${few.length === 1 ? 'allows' : 'allow'} a smaller sample` : ''}${many.length ? `${few.length ? '; ' : ': '}${andList(many.map((x) => x.manySay))}, which ${many.length === 1 ? 'asks' : 'ask'} for a larger one` : ''}.`;
  return { few: few.length, many: many.length, answered, missing: INFO_POWER.filter((x) => !few.includes(x) && !many.includes(x)).map((x) => x.name), lean: few.length > many.length ? 'smaller' : many.length > few.length ? 'larger' : 'between', sentence };
}

/** The chance that a view held by a share p of the group is voiced at least once in n interviews, if they were a random sample and everyone who held it said so. */
export const heard = (n, p) => 1 - (1 - p) ** n;

const RANGE = { idi: [9, 17], fgd: [4, 8] }; // interviews and focus groups at saturation, in fairly similar groups (Hennink and Kaiser 2022)

/**
 * The planned sample: rows [{ name, idi, fgd }], one for each kind of participant, with the length of an
 * interview (idiMin) and of a discussion (fgdMin) in minutes and the people in each discussion (people).
 * Gives the totals, hours of recording, and the work they bring: 15 to 30 pages of transcript and about half
 * a day of coding and charting for each hour (Gale and colleagues 2013).
 */
export function samplePlan(input = {}, approachId = 'descriptive') {
  const f = obj(input), a = approachOf(approachId) || APPROACHES[0];
  const errors = [], checks = [];
  const minutes = (v, label, or) => { const n = has(v) ? whole(v) : or; if (!(n >= 5 && n <= 480)) { errors.push(`${label}: enter minutes, from 5 to 480.`); return null; } return n; };
  const idiMin = minutes(f.idiMin, 'Length of an interview', 60), fgdMin = minutes(f.fgdMin, 'Length of a discussion', 90);
  const people = has(f.people) ? whole(f.people) : 8;
  if (!(people >= 2 && people <= 30)) errors.push('People in each discussion: enter a whole number from 2 to 30.');
  const rows = list(f.rows).map(obj).map((r, i) => {
    const name = trim(r.name) || `Group ${i + 1}`, idi = whole(r.idi), fgd = whole(r.fgd);
    if (Number.isNaN(idi)) errors.push(`${name}, interviews: enter a whole number.`);
    if (Number.isNaN(fgd)) errors.push(`${name}, group discussions: enter a whole number.`);
    return { name, named: has(r.name), idi: idi || 0, fgd: fgd || 0 };
  }).filter((r) => r.named || r.idi || r.fgd);
  const out = { rows, errors, checks, idi: 0, fgd: 0, idiMin, fgdMin, people };
  if (errors.length) return out;
  out.idi = rows.reduce((s, r) => s + r.idi, 0); out.fgd = rows.reduce((s, r) => s + r.fgd, 0);
  out.participants = out.idi + out.fgd * people;
  out.hours = (out.idi * idiMin + out.fgd * fgdMin) / 60;
  out.pages = [Math.round(out.hours * 15), Math.round(out.hours * 30)];
  out.days = out.hours / 2;
  if (!out.idi && !out.fgd) return out;
  if (a.id === 'descriptive') {
    for (const r of rows) {
      const inI = r.idi >= RANGE.idi[0], inF = r.fgd >= RANGE.fgd[0];
      if (!r.idi && !r.fgd) checks.push({ ok: false, text: `${cap(r.name)}: give the number of interviews or group discussions.` });
      else if (inI && r.idi <= RANGE.idi[1]) checks.push({ ok: true, text: `${cap(r.name)}: ${plural(r.idi, 'interview')}, within the 9 to 17 at which studies of fairly similar people reached saturation.` });
      else if (inF && r.fgd <= RANGE.fgd[1]) checks.push({ ok: true, text: `${cap(r.name)}: ${plural(r.fgd, 'group discussion')}, within the 4 to 8 at which studies of fairly similar people reached saturation.` });
      else if (inI) checks.push({ text: `${cap(r.name)}: ${plural(r.idi, 'interview')}, more than the 9 to 17 that most studies of similar people needed. A broad aim or varied participants can justify it.` });
      else if (inF) checks.push({ text: `${cap(r.name)}: ${plural(r.fgd, 'group discussion')}, more than the 4 to 8 that most studies of similar people needed. A broad aim or varied participants can justify it.` });
      else checks.push({ text: `${cap(r.name)}: ${r.idi && r.fgd ? `${plural(r.idi, 'interview')} and ${plural(r.fgd, 'group discussion')}` : r.idi ? plural(r.idi, 'interview') : plural(r.fgd, 'group discussion')} may be too few to reach saturation in this group on its own (studies needed 9 to 17 interviews or 4 to 8 discussions). Information power can justify a smaller number.` });
    }
  } else if (a.id === 'phenomenology') {
    checks.push(out.idi && out.idi < 10 ? { ok: true, text: `${plural(out.idi, 'interview')}: phenomenology usually has fewer than 10, each explored in depth.` } : { text: `Phenomenology usually has fewer than 10 interviews, each explored in depth; you plan ${out.idi || 'none'}.` });
    if (out.fgd) checks.push({ text: 'Phenomenology rests mainly on individual interviews. Say what a group discussion adds.' });
  } else if (a.id === 'grounded') {
    checks.push(out.idi >= 20 && out.idi <= 30 ? { ok: true, text: `${plural(out.idi, 'interview')}, within the 20 to 30 usual for grounded theory.` } : { text: `Grounded theory usually has 20 to 30 interviews; you plan ${out.idi || 'none'}. The final number follows the theory as it develops.` });
  } else if (a.id === 'ethnography') {
    const n = out.idi + out.fgd;
    checks.push(n >= 25 && n <= 50 ? { ok: true, text: `${n} interviews and discussions, within the 25 to 50 interviews and observations usual for ethnography.` } : { text: `Ethnography usually has 25 to 50 interviews and observations, including 4 to 6 group discussions; you plan ${n} besides the observations.` });
  } else checks.push({ text: 'A case study has no usual number: include enough people, documents and observation to see the case from each side.' });
  if (out.fgd && (people < 6 || people > 12)) checks.push({ text: `${people} people in a discussion: 6 to 12 is usual. A smaller group gives each person more time, and suits a sensitive or complex topic.` });
  return out;
}

/** What ends the sampling, for approaches that can go either way. Grounded theory has its own rule (theoretical saturation). */
export const STOP_RULES = [
  { id: 'saturation', name: 'Saturation', def: 'New interviews bring almost no new themes. It suits coding with an agreed codebook.' },
  { id: 'power', name: 'Information power', def: 'The interviews hold enough to answer the question. It suits reflexive thematic analysis, phenomenology, ethnography and case studies.' },
];
/** The rule in force: the one chosen, or the one that fits the approach. */
export const stopRule = (approach, chosen) => (approach === 'grounded' ? 'theoretical' : STOP_RULES.some((r) => r.id === chosen) ? chosen : ['phenomenology', 'ethnography', 'case'].includes(approach) ? 'power' : 'saturation');

/** Groups with too few interviews for the saturation rule to be applied: it needs a base and a run. */
export const ruleChecks = (plan, { base = 4, run = 2 } = {}) => list(plan?.rows).filter((r) => r.idi > 0 && r.idi < base + run).map((r) => ({ ok: false, text: `${cap(r.name)}: your saturation rule needs at least ${base + run} interviews in this group (a base of ${base} and a run of ${run}).` }));

/** The design, sampling and numbers as a paragraph for the protocol; `sat` is the saturation rule { base, run, threshold }. */
export function approachReport({ approach, sampling, plan, power, topic, stop, sat = {} } = {}) {
  const a = approachOf(approach);
  if (!a) return '';
  const s = SAMPLING.find((x) => x.id === sampling) || SAMPLING.find((x) => x.id === a.sampling);
  const P = plan && !plan.errors?.length ? plan : null, out = [];
  out.push(`This will be a qualitative study using ${a.says}${has(topic) ? ` to explore ${trim(topic).replace(/[.?]$/, '')}` : ' to explore [INSERT: the phenomenon or question]'}.`);
  out.push(`Participants will be chosen ${s.say}.`);
  if (P && (P.idi || P.fgd)) {
    const what = [P.idi ? plural(P.idi, 'in-depth interview') : '', P.fgd ? `${plural(P.fgd, 'focus group discussion')} of about ${P.people} people each` : ''].filter(Boolean);
    const used = P.rows.filter((r) => r.idi || r.fgd);
    const each = used.length > 1 ? `: ${andList(used.map((r) => `${[r.idi ? plural(r.idi, 'interview') : '', r.fgd ? plural(r.fgd, 'discussion') : ''].filter(Boolean).join(' and ')} with ${r.named ? r.name : '[INSERT: group]'}`))}` : used[0].named ? ` with ${used[0].name}` : ' with [INSERT: participants]';
    out.push(`We plan ${andList(what)}${each}.`);
  } else out.push('We plan [INSERT: number of interviews or group discussions, and with whom].');
  const rule = stopRule(a.id, stop), { base = 4, run = 2, threshold = 5 } = sat, groups = P && P.rows.filter((r) => r.idi).length > 1;
  if (a.id === 'descriptive') { if (rule === 'saturation') out.push('In studies of fairly similar people, saturation was reached with 9 to 17 interviews or 4 to 8 focus group discussions (Hennink and Kaiser 2022).'); } else if (a.numbers) out.push(`A tentative guide for this approach is ${a.numbers[0].toLowerCase()}${a.numbers.slice(1)} (Moser and Korstjens 2018).`);
  if (power) out.push(power);
  out.push(rule === 'theoretical' ? 'Sampling will stop when new data no longer add to the categories of the theory (theoretical saturation).'
    : rule === 'power' ? 'The number will be reviewed as the analysis goes on, and sampling will stop when the interviews hold enough information to answer the question.'
    : P && P.fgd && !P.idi ? 'Sampling will stop at saturation: when one more discussion adds nothing new.' // Guest's rule was tested on interviews
    : `Sampling will stop at saturation, assessed${groups ? ' in each group' : ''} as Guest and colleagues (2020) describe: when ${run} further interviews add ${threshold ? `no more than ${threshold}%` : 'nothing'} to the themes of the first ${base}.${P && P.fgd ? ' The group discussions will stop when one more adds nothing new.' : ''}`);
  return out.join(' ');
}

/** The sampling plan as blocks for docxBytes. */
export function sampleBlocks(plan, report, { title = '' } = {}) {
  const rows = list(plan?.rows).map((r) => [r.named ? cap(r.name) : '[INSERT: group]', String(r.idi), String(r.fgd)]);
  return [
    { kind: 'title', text: 'Design, Sampling and Sample Size (Qualitative)' },
    ...(has(title) ? [{ kind: 'p', text: `Study: ${trim(title)}`, bold: true }] : []),
    { kind: 'p', text: report },
    ...(rows.length ? [{ kind: 'table', columns: ['Participants', 'In-depth interviews', 'Focus group discussions'], widths: [3, 1.2, 1.3], rows: [...rows, ['Total', String(plan.idi), String(plan.fgd)]] }] : []),
    { kind: 'p', text: 'References: Hennink M, Kaiser BN. Soc Sci Med. 2022;292:114523. Moser A, Korstjens I. Eur J Gen Pract. 2018;24(1):9-18. Malterud K, Siersma VD, Guassora AD. Qual Health Res. 2016;26(13):1753-60.' },
  ];
}

/* ------------------------------------------------------- topic guide --- */

export const GUIDE_KINDS = [
  { id: 'idi', name: 'In-depth interview', title: 'Topic Guide: In-depth Interview', who: 'the participant', minutes: 60 },
  { id: 'fgd', name: 'Focus group discussion', title: 'Discussion Guide: Focus Group', who: 'the group', minutes: 90 },
  { id: 'kii', name: 'Key informant interview', title: 'Topic Guide: Key Informant Interview', who: 'the informant', minutes: 45 },
];
const guideKind = (id) => GUIDE_KINDS.find((k) => k.id === id) || GUIDE_KINDS[0];

const ASK = /^(can|could|would|will) you (please )?(tell|describe|explain|share|walk|talk|show|give|help|say)\b/i;
const CLOSED = /^(do|does|did|is|are|was|were|have|has|had|can|could|will|would|should|may|might|am)\b/i;
const LEADS = /^(don['\u2019]t|didn['\u2019]t|isn['\u2019]t|aren['\u2019]t|wasn['\u2019]t|weren['\u2019]t|won['\u2019]t|wouldn['\u2019]t|shouldn['\u2019]t|do you agree|surely)\b|\b(don['\u2019]t you|isn['\u2019]t it|aren['\u2019]t they|wouldn['\u2019]t you|do you agree that|right\s*\?|correct\s*\?)/i;
const TROUBLE = /^(what|which)\b.*\b(problems?|difficult(y|ies)|barriers?|challenges?|obstacles?|hurdles?)\b/i;
const JOINED = /\b(and|or)\s+(how|what|why|when|where|who|which|do|did|does|is|are|was|were|should|would|could|can|have|has)\b/i;
const FACT = /^(how many|how much|how often|how long|how old|how far|when|where|who|which|at what)\b/i;
const WHY = /\bwhy\s+(do|did|does|don['\u2019]t|didn['\u2019]t|doesn['\u2019]t|have|haven['\u2019]t|has|are|were|was|is)\b|^why\b/i;

/** Prompts on one key question of a guide. They point at wording to look at again; they are not rules. */
export function questionPrompts(question) {
  const s = trim(question);
  if (!s) return [];
  const out = [], n = (s.match(/[A-Za-z'\u2019-]+/g) || []).length;
  if (LEADS.test(s)) out.push({ key: 'leading', text: 'Suggests the answer you expect. Ask it neutrally.' });
  else if (CLOSED.test(s) && !ASK.test(s)) out.push({ key: 'closed', text: 'Can be answered with yes or no. Begin with "how" or "what", or with "Tell me about".' });
  if (FACT.test(s) && !TROUBLE.test(s)) out.push({ key: 'fact', text: 'Asks for a fact, so the answer will be short. Keep facts for the participant sheet, and ask here for the story behind them.' });
  if (WHY.test(s)) out.push({ key: 'why', text: '"Why" can sound like blame. Try "What made you ...?" or "How did you come to ...?"' });
  if (TROUBLE.test(s)) out.push({ key: 'trouble', text: 'Takes for granted that there were problems. Ask first how it went, and probe for the difficulties.' });
  if ((s.match(/\?/g) || []).length > 1 || JOINED.test(s)) out.push({ key: 'double', text: 'More than one question. Ask them one at a time, or make the second a probe.' });
  const abbr = [...new Set((s.match(/\b[A-Z]{2,6}s?\b/g) || []).filter((a) => !['OK', 'TV'].includes(a)))];
  if (abbr.length) out.push({ key: 'abbreviation', text: `${abbr.join(', ')}: use the words the participants use, unless everyone knows it.` });
  if (n > 25) out.push({ key: 'long', text: `${n} words: a long question is lost when it is spoken. Shorten it.` });
  return out;
}

/** Time for each question, and for each person on it in a group: minutes in all, minutes for the opening and closing, questions, people. */
export function guideTime({ minutes, opening, questions, people }) {
  const left = minutes - opening;
  if (!(left > 0 && questions > 0)) return null;
  const each = left / questions;
  return { left, each, person: people > 0 ? each / people : null };
}

/** The guide as a whole: { kind, topic, opening, questions: [{ q, probes }], closing, minutes, people }. */
export function guideChecks(guide = {}) {
  const g = obj(guide), k = guideKind(g.kind), out = [];
  const qs = list(g.questions).map(obj).filter((x) => has(x.q)), n = qs.length;
  if (!has(g.opening)) out.push({ ok: false, text: 'Add an opening question: easy, general, and one that everyone can answer.' });
  if (!n) out.push({ ok: false, text: 'Add the key questions.' });
  else if (k.id !== 'fgd' && (n < 5 || n > 10)) out.push({ text: `${plural(n, 'key question')}: five to ten are usual in an interview (DeJonckheere and Vaughn 2019), with probes for detail.` });
  const bare = qs.filter((x) => !has(x.probes)).length;
  if (n && bare) out.push({ text: bare === n ? 'No probes yet: write two or three under each question, for when the first answer is short.' : `${plural(bare, 'question has', 'questions have')} no probes yet.` });
  if (!has(g.closing)) out.push({ ok: false, text: 'Add a closing question that lets people raise what you did not ask.' });
  const minutes = has(g.minutes) ? whole(g.minutes) : k.minutes, people = k.id === 'fgd' ? (has(g.people) ? whole(g.people) : 8) : null;
  if (!(minutes >= 15 && minutes <= 480)) out.push({ ok: false, text: 'Minutes in all: enter a whole number from 15 to 480.' });
  else if (k.id === 'fgd' && !(people >= 2 && people <= 30)) out.push({ ok: false, text: 'People in the group: enter a whole number from 2 to 30.' });
  else if (n) {
    const t = guideTime({ minutes, opening: k.id === 'fgd' ? 15 : 10, questions: n, people });
    if (t && k.id === 'fgd') out.push({ ok: t.person < 1 ? false : undefined, text: `${plural(minutes, 'minute')} less 15 for the introduction and summary leaves about ${plural(Math.floor(t.each), 'minute')} for each question, or ${t.person < 1 ? 'less than a minute' : `about ${plural(Math.round(t.person), 'minute')}`} for each person on it.${t.person < 1 ? ' Ask fewer questions, or invite fewer people.' : ''}` });
    else if (t) out.push({ ok: t.each < 3 ? false : undefined, text: `${plural(minutes, 'minute')} less 10 for the introduction and closing leaves about ${plural(Math.floor(t.each), 'minute')} for each question.${t.each < 3 ? ' Ask fewer questions.' : ''}` });
  }
  return out;
}

/** Ways to get a fuller answer, in our words, after DeJonckheere and Vaughn (2019, table 6). */
export const PROBES = [
  ['Wait', 'Stay silent after the question, and give the person time to think.'],
  ['Echo', "Repeat the last point in the person's own words."],
  ['Encourage', 'Nod, or say "yes" or "I see".'],
  ['Ask for more', '"Tell me more about that." "Can you give me an example?"'],
  ['Ask what it means', '"What do you mean when you say ...?"'],
  ['Ask how it came about', '"How did you come to that decision?"'],
];

/** The steps of developing a guide (Kallio and colleagues 2016), in our words. */
export const GUIDE_STEPS = [
  'Check that a semi-structured interview suits the question.',
  'Learn what is known already, from the literature and from people who know the field.',
  'Write a first guide: main themes, with follow-up questions.',
  'Pilot test it, to see whether it covers the topic and whether the questions are understood. Then revise it.',
  'Give the final guide in the protocol and in the paper.',
];

/** The guide as blocks for docxBytes. */
export function guideBlocks(guide = {}, { title = '' } = {}) {
  const g = obj(guide), k = guideKind(g.kind), fgd = k.id === 'fgd', B = [];
  const p = (text, bold, keep) => B.push({ kind: 'p', text, bold, keep }), h = (text) => B.push({ kind: 'h2', text }), b = (text) => B.push({ kind: 'bullet', text });
  B.push({ kind: 'title', text: k.title });
  if (has(title)) p(`Study: ${trim(title)}`, true);
  p(`Topic: ${has(g.topic) ? trim(g.topic) : '[INSERT: topic]'}`);
  B.push({ kind: 'table', widths: [1.4, 2, 1.2, 2], rows: [
    [fgd ? 'Group code' : 'Participant code', '', 'Date', ''], ['Place', '', 'Language', ''], [fgd ? 'Moderator' : 'Interviewer', '', fgd ? 'Note-taker' : 'Recorded (yes or no)', ''], ['Start time', '', 'End time', ''],
    ...(fgd ? [['People present', '', 'Recorded (yes or no)', '']] : []),
  ] });
  h('Before you start');
  b(`Check the recorder, and find a quiet, private place${fgd ? ' where everyone can sit in a circle' : ''}.`);
  b(`Greet ${k.who}. Say who you are, what the study is about, why ${fgd ? 'they were' : 'this person was'} invited and how long it will take.`);
  b(`Take ${fgd ? "each person's" : 'written'} informed consent${fgd ? ' in writing' : ''}. Say that any question can be left unanswered, and that ${fgd ? 'anyone' : 'the person'} can stop at any time.`);
  b('Ask permission to record. If it is refused, take notes instead.');
  if (fgd) {
    b('Number the seats: the note-taker writes who is speaking by number, never by name.');
    b('Ask everyone to keep what is said to themselves. Say that the study team will do so, but cannot promise it for the others.');
    b('Say that there are no right or wrong answers, and that people may disagree.');
  }
  h('Opening question');
  p(has(g.opening) ? trim(g.opening) : '[INSERT: an easy, general question that everyone can answer]');
  h('Key questions');
  const qs = list(g.questions).map(obj).filter((x) => has(x.q));
  if (!qs.length) p('[INSERT: the key questions, with probes]');
  qs.forEach((x, i) => { const probes = lines(x.probes); p(`${i + 1}. ${trim(x.q)}`, true, probes.length > 0); probes.forEach((t) => b(t)); });
  h('Closing question');
  p(has(g.closing) ? trim(g.closing) : '[INSERT: an open question for what was not asked]');
  h('Ways to get a fuller answer');
  PROBES.forEach(([name, text]) => b(`${name}: ${text}`));
  h('Afterwards');
  b(`Thank ${k.who}, and answer any questions.`);
  b('On the same day, write down the setting, the mood and your first impressions.');
  b('Save the recording under the code, with no names.');
  return B;
}
const lines = (x) => str(x).split('\n').map((t) => t.trim().replace(/^[-\u2022*]\s*/, '')).filter(Boolean);

/* -------------------------------------------------------- saturation --- */

/** New themes in each interview, in order, from typed or pasted text ("17, 8, 5" or one to a line). */
export function parseCounts(text) {
  const parts = str(text).split(/[\s,;]+/).filter(Boolean), errors = [];
  const counts = parts.map((x, i) => { if (/^\d{1,4}$/.test(x)) return Number(x); errors.push(`Entry ${i + 1} ("${x.slice(0, 20)}") is not a whole number.`); return NaN; });
  return { counts: errors.length ? [] : counts, errors };
}

const key = (s) => s.toLowerCase().replace(/\s+/g, ' ').replace(/[.]+$/, '').trim();
/** Codes found in each interview, one interview to a line and codes separated by commas: the new ones in each, and codes heard only once. */
export function parseCodeLists(text) {
  const rows = str(text).split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.match(/^([^,;:]{1,24}):\s*(.*)$/); // "P01: cost, distance" names the interview
    const body = m ? m[2] : l, seen = new Set();
    return { label: m ? m[1].trim() : '', codes: body.split(/[,;]/).map((c) => c.trim()).filter((c) => { const k = key(c); if (!k || k === '-' || seen.has(k)) return false; seen.add(k); return true; }) };
  });
  const first = new Map(), times = new Map();
  const interviews = rows.map((r, i) => ({ ...r, fresh: r.codes.filter((c) => { const k = key(c); times.set(k, (times.get(k) || 0) + 1); if (first.has(k)) return false; first.set(k, { i, name: c }); return true; }) }));
  return { interviews, counts: interviews.map((r) => r.fresh.length), unique: first.size, once: [...first].filter(([k]) => times.get(k) === 1).map(([, v]) => v.name) };
}

/**
 * Saturation as Guest, Namey and Chen (2020) calculate it. `counts` are the new themes in each interview, in
 * order; the themes of the first `base` interviews are the denominator; each run is the next `run`
 * interviews, moving forward one at a time; saturation is reached at the first interview after which a run
 * brings new information at or below the threshold (in per cent).
 */
export function saturation(counts, { base = 4, run = 2, threshold = 5, noun = 'theme' } = {}) {
  const xs = list(counts), n = xs.length, need = base + run;
  const baseThemes = xs.slice(0, base).reduce((s, x) => s + x, 0);
  const total = xs.reduce((s, x) => s + x, 0);
  const out = { n, base, run, threshold, noun, need, baseThemes, total, runs: [], reached: null, later: [] };
  if (n < need || !baseThemes) return out;
  for (let at = base; at + run <= n; at++) {
    const fresh = xs.slice(at, at + run).reduce((s, x) => s + x, 0), pct = (100 * fresh) / baseThemes;
    out.runs.push({ at, from: at + 1, to: at + run, fresh, pct, met: pct <= threshold });
  }
  const first = out.runs.find((r) => r.met);
  if (first) { out.reached = first.at; out.first = first; out.later = out.runs.filter((r) => r.at > first.at && !r.met); }
  return out;
}

/** The same interviews in many random orders (seeded, so the answer does not change): how often the threshold is met, and at which interview. */
export function saturationOrders(interviews, opts = {}, times = 1000) {
  // Codes become numbers and `seen` holds the round in which each was last met: this runs again at every key typed, on phones too.
  const ids = new Map(), at = [], rnd = mulberry32(20201);
  const sets = list(interviews).map((r) => r.codes.map((c) => { const k = key(c); if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); }));
  const n = sets.length, idx = new Array(n), counts = new Array(n), seen = new Int32Array(ids.size);
  if (n < 2) return null;
  for (let t = 1; t <= times; t++) {
    for (let i = 0; i < n; i++) idx[i] = i;
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), x = idx[i]; idx[i] = idx[j]; idx[j] = x; }
    for (let i = 0; i < n; i++) { let fresh = 0; for (const c of sets[idx[i]]) if (seen[c] !== t) { seen[c] = t; fresh++; } counts[i] = fresh; }
    const r = saturation(counts, opts);
    if (r.reached !== null) at.push(r.reached);
  }
  at.sort((a, b) => a - b);
  const q = (p) => at[Math.min(at.length - 1, Math.max(0, Math.ceil(p * at.length) - 1))];
  return { times, met: at.length, median: at.length ? q(0.5) : null, low: at.length ? q(0.05) : null, high: at.length ? q(0.95) : null };
}

const pct = (x) => `${x > 0 && x < 1 ? x.toFixed(1) : Math.round(x)}%`;
/** How to describe a run: "interviews 7 and 8", or "interviews 7 to 9". */
export const runName = (r) => (r.to - r.from === 1 ? `interviews ${r.from} and ${r.to}` : r.to === r.from ? `interview ${r.from}` : `interviews ${r.from} to ${r.to}`);

/** A sentence for the paper. */
export function saturationReport(r) {
  if (!r?.runs?.length) return '';
  const how = `Saturation was assessed as Guest and colleagues (2020) describe, with a base size of ${r.base} interviews, a run length of ${r.run} and a new information threshold of ${r.threshold ? `${r.threshold}% or less` : '0%'}.`;
  const things = r.noun || 'theme', gave = `The first ${r.base} interviews gave ${plural(r.baseThemes, things)}.`;
  if (r.reached === null) { const last = r.runs[r.runs.length - 1]; return `${how} ${gave} The last run, ${runName(last)}, still added ${pct(last.pct)} new information (${last.fresh} of ${r.baseThemes}), so the threshold was not reached in ${plural(r.n, 'interview')}.`; }
  const f = r.first;
  return `${how} ${gave} New information fell to ${pct(f.pct)} (${f.fresh} of ${r.baseThemes}) in ${runName(f)}, so the threshold was reached at interview ${r.reached} (${r.reached}+${r.run}). ${r.n > f.to ? `In all, ${r.n} interviews were held, giving ${plural(r.total, things)}.` : `The ${r.n} interviews gave ${plural(r.total, things)} in all.`}`;
}

const ticks = (max) => { const raw = Math.max(1, max) / 5, mag = 10 ** Math.floor(Math.log10(raw)), e = raw / mag, step = Math.max(1, (e > 5 ? 10 : e > 2 ? 5 : e > 1 ? 2 : 1) * mag), out = []; for (let v = 0; v < max + step; v += step) { out.push(v); if (v >= max) break; } return out; };

/** New themes in each interview (bars) and all themes so far (line), with the base and the point of saturation, as neutral SVG. W is the width: 560 for a page, 320 for a phone. */
export function saturationSvg(counts, r, W = 560) {
  const xs = list(counts), n = xs.length;
  if (!n || !r) return '';
  const nb = Math.min(r.base, n), named = [`New ${r.noun || 'theme'}s in the interview`, `All ${r.noun || 'theme'}s so far`, `Base (first ${nb})`];
  let sum = 0;
  const all = xs.map((x) => (sum += x)), ty = ticks(sum), top = ty[ty.length - 1] || 1;
  const L = Math.max(W < 420 ? 34 : 46, Math.ceil(textWidth(String(top))) + 11), R = W < 420 ? 8 : 14, two = L + named.reduce((sum, t) => sum + 28 + textWidth(t) + 14, 0) > W; // the legend on two lines
  const T = two ? 80 : 62, B = 46, H = T + 236 + B, w = W - L - R, h = H - T - B, f1 = (x) => Math.round(x * 10) / 10;
  const slot = w / n;
  const X = (i) => L + slot * (i + 0.5), Y = (v) => T + h - (h * v) / top, out = [];
  const text = (x, y, t, more = '') => out.push(`<text x="${f1(x)}" y="${f1(y)}"${more}>${esc(t)}</text>`);
  out.push(`<rect x="${L}" y="${T}" width="${f1(slot * nb)}" height="${h}" fill="#F0F0F0"/>`);
  for (const v of ty) { out.push(`<line x1="${L}" x2="${W - R}" y1="${f1(Y(v))}" y2="${f1(Y(v))}" stroke="${v ? '#D9D9D9' : '#000'}" stroke-width="${v ? 0.7 : 1}"/>`); text(L - 7, Y(v) + 4, String(v), ' text-anchor="end"'); }
  const bw = Math.min(26, slot * 0.62);
  xs.forEach((v, i) => { if (v) out.push(`<rect x="${f1(X(i) - bw / 2)}" y="${f1(Y(v))}" width="${f1(bw)}" height="${f1(Y(0) - Y(v))}" fill="#8C8C8C"/>`); });
  const every = [1, 2, 5, 10, 20, 50].find((k) => k * slot >= (n > 9 ? 19 : 11)) || 100;
  xs.forEach((_, i) => { if ((i + 1) % every === 0) text(X(i), T + h + 17, String(i + 1), ' text-anchor="middle"'); });
  out.push(`<polyline points="${all.map((v, i) => `${f1(X(i))},${f1(Y(v))}`).join(' ')}" fill="none" stroke="#000" stroke-width="1.8"/>`);
  all.forEach((v, i) => out.push(`<circle cx="${f1(X(i))}" cy="${f1(Y(v))}" r="${n > 30 ? 2 : 3}" fill="#000"/>`));
  if (r.reached !== null && r.reached !== undefined) {
    const x = L + slot * r.reached, says = `Threshold reached at interview ${r.reached} (${r.reached}+${r.run})`, long = (textWidth(says) * 12) / FONT;
    const at = x + 5 + long <= W - R ? x + 5 : x - 5 - long >= L ? x - 5 - long : Math.max(4, W - R - long); // beside the line, or above it where neither side has room
    out.push(`<line x1="${f1(x)}" x2="${f1(x)}" y1="${T - (at < x && at + long > x ? 3 : 10)}" y2="${T + h}" stroke="#000" stroke-width="1.2" stroke-dasharray="5 4"/>`);
    text(at, T - 6, says, ' font-size="12"');
  }
  // The legend: bars, line and the shaded base; on a narrow figure the last two go to a second line.
  let x = L;
  const key3 = [(y) => `<rect x="${f1(x)}" y="${y - 6}" width="12" height="12" fill="#8C8C8C"/>`,
    (y) => `<line x1="${f1(x)}" x2="${f1(x + 20)}" y1="${y}" y2="${y}" stroke="#000" stroke-width="1.8"/><circle cx="${f1(x + 10)}" cy="${y}" r="3" fill="#000"/>`,
    (y) => `<rect x="${f1(x)}" y="${y - 6}" width="12" height="12" fill="#F0F0F0" stroke="#8C8C8C" stroke-width="0.8"/>`];
  named.forEach((t, i) => {
    const y = two && i ? 37 : 19, gap = i === 1 ? 26 : 18;
    if (two && i === 1) x = L;
    out.push(key3[i](y)); text(x + gap, y + 5, t);
    x += gap + textWidth(t) + 20;
  });
  text(L + w / 2, H - 9, 'Interview, in the order analysed', ' text-anchor="middle"');
  return svg(W, H, out);
}
/* The arrowhead's id carries the width: the page and phone versions of a figure share a page, and one that is hidden cannot lend its arrowhead to the other. */
const svg = (w, h, out) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Arial, Helvetica, sans-serif" font-size="${FONT}" fill="#000">`
  + `<defs><marker id="qh${w}" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#000"/></marker></defs>`
  + `<rect width="100%" height="100%" fill="#fff"/>${out.join('')}</svg>`;

/* ---------------------------------------------------------- analysis --- */

/** Two ways of doing thematic analysis: they differ in what the codes are, and so in what can justify the number of interviews. */
export const CODING = [
  { id: 'codebook', name: 'With an agreed codebook', def: 'The team agrees on the codes and applies them alike. Saturation can be assessed, and agreement between coders measured.', say: 'thematic analysis in six steps (Braun and Clarke 2006), with a codebook agreed by the team' },
  { id: 'reflexive', name: 'Reflexive', def: 'Codes grow with the reading of the researcher, who reflects on it openly. Justify the number of interviews by information power; Braun and Clarke (2021) hold that saturation does not fit, and agreement between coders is not the aim.', say: 'reflexive thematic analysis in six steps (Braun and Clarke 2006)' },
];
/** True when the protocol would claim both reflexive thematic analysis and saturation. */
export const clash = ({ approach, analysis, coding, stop } = {}) => analysis === 'thematic' && coding === 'reflexive' && stopRule(approach, stop) === 'saturation';

/** Ways to analyse. The first three suit most studies; the last three belong to their approach (Moser and Korstjens 2018, box 4). */
export const ANALYSES = [
  { id: 'thematic', name: 'Thematic analysis', sub: 'Patterns of meaning across the interviews',
    fits: 'Most questions about views and experiences; it can be used with many approaches.',
    steps: ['Read and reread the transcripts until you know them', 'Code interesting features across all the data', 'Collect the codes into possible themes', 'Check the themes against the coded extracts and the whole data set', 'Define and name each theme', 'Write the report, with extracts that show each theme'], refs: ['braunClarke2006', 'kiger2020'] },
  { id: 'framework', name: 'Framework method', sub: 'A matrix of participants by codes', say: 'the framework method in seven stages (Gale and colleagues 2013)',
    fits: 'Teams with several researchers, interviews that cover the same topics, and comparison between people or groups. An experienced qualitative researcher should lead it, and it does not suit very different kinds of data.',
    steps: ['Transcribe the recordings word for word', 'Get to know each interview', 'Code the first few transcripts, two researchers separately', 'Agree on a set of codes, grouped into categories: the working framework', 'Apply the framework to every transcript', 'Chart a summary of each interview into the matrix, with references to good quotations', 'Interpret the matrix: compare people and categories, and look for explanations'], refs: ['gale2013'] },
  { id: 'content', name: 'Content analysis', sub: 'Categories that sum up what was said', say: 'content analysis, from initial codes to categories (Moser and Korstjens 2018)',
    fits: 'A descriptive summary of a fairly clear topic, from interviews, discussions or documents.',
    steps: ['Read through the transcripts and make notes in the margin', 'Assign initial codes', 'Sort the codes into descriptive categories and subcategories', 'Bring them together into main categories', 'Write a narrative summary of the main findings'], refs: ['moser2018'] },
  { id: 'phenomenological', name: 'Phenomenological analysis', sub: 'From statements to the core of the experience', only: 'phenomenology', say: 'phenomenological analysis, following [INSERT: the author whose method you use]',
    fits: "Phenomenology. Follow one author's method throughout, from a handbook.",
    steps: ['Read the transcripts, make notes and define first codes', "Describe each person's experience", 'Order the major and subordinate statements into units of meaning', 'Develop the essence of the experience', 'Write a narrative of it'], refs: ['moser2018'] },
  { id: 'grounded', name: 'Grounded theory analysis', sub: 'Open, axial and selective coding', only: 'grounded', say: 'grounded theory methods, with open, axial and selective coding, following [INSERT: the author whose method you use]',
    fits: "Grounded theory. Follow one author's method throughout, from a handbook.",
    steps: ['Code openly while the interviews go on, and write memos', 'Relate the codes to each other (axial coding)', 'Choose the core category and connect the rest to it (selective coding)', 'Write the storyline of the process', 'Present the theory, often as a diagram'], refs: ['moser2018'] },
  { id: 'ethnographic', name: 'Ethnographic analysis', sub: 'Patterns in how a group lives', only: 'ethnography', say: 'ethnographic analysis, following [INSERT: the author whose method you use]',
    fits: "Ethnography. Follow one author's method throughout, from a handbook.",
    steps: ['Read the transcripts and field notes, make notes and assign preliminary codes', 'Describe the setting, the people and the events', 'Find themes, patterns and regularities', 'Work out how the culture functions', 'Write a detailed description of it'], refs: ['moser2018'] },
];

/** Strategies for trustworthiness (Korstjens and Moser 2018, boxes 1 and 2), in our words. `say` completes "To make the findings trustworthy, ...". */
export const TRUST = [
  { id: 'coders', criterion: 'Credibility', name: 'Two people code', def: 'Two researchers code the first transcripts separately, then compare and settle the differences', say: 'two researchers will code the first [INSERT: number] transcripts separately and settle differences by discussion' },
  { id: 'triangulation', criterion: 'Credibility', name: 'Triangulation', def: 'More than one source, method or place, such as mothers, ASHAs and records', say: 'findings will be compared between [INSERT: sources, methods or places]' },
  { id: 'member', criterion: 'Credibility', name: 'Member check', def: 'Take the findings back to participants and note what they correct. A meeting works better than a paper for people who read little', say: 'the main findings will be taken back to participants for comment at [INSERT: a meeting, or how]' },
  { id: 'engagement', criterion: 'Credibility', name: 'Time in the field', def: 'Spend enough time to know the setting and to be trusted', say: 'the interviewers will spend [INSERT: time] in the setting before the interviews begin' },
  { id: 'thick', criterion: 'Transferability', name: 'Thick description', def: 'Describe the people and the setting fully, so that readers can judge whether the findings apply to theirs', say: 'the setting and the participants will be described in full, so that readers can judge how far the findings apply elsewhere' },
  { id: 'audit', criterion: 'Dependability and confirmability', name: 'Audit trail', def: 'Keep a dated record of every decision on sampling, codes and themes', say: 'a dated record will be kept of decisions on sampling, codes and themes (audit trail)' },
  { id: 'reflexive', criterion: 'Reflexivity', name: 'Reflexive notes', def: 'Write down who you are to the participants, what you expected, and how both may have shaped what they said', say: 'the researchers will keep reflexive notes on their own role and expectations' },
];

/** The analysis as a paragraph for the protocol: { analysis, coding, trust: { id: true }, translate }. */
export function analysisReport({ analysis, coding, trust, translate } = {}) {
  const a = ANALYSES.find((x) => x.id === analysis);
  if (!a) return '';
  const chosen = TRUST.filter((t) => obj(trust)[t.id] === true), say = a.say || (CODING.find((c) => c.id === coding) || CODING[0]).say;
  return [
    `Interviews and discussions will be audio-recorded with consent and transcribed word for word${translate ? ', then translated from [INSERT: language] into English by [INSERT: whom], with a second person checking a sample against the recordings' : ''}.`,
    'Names and other details that identify people will be removed.',
    `We will use ${say}, starting while data collection continues. [INSERT: software used, or "Coding will be done by hand"].`,
    chosen.length ? `To make the findings trustworthy, ${chosen.map((t) => t.say).join('; ')}.` : '',
  ].filter(Boolean).join(' ');
}

/* ----------------------------------------------------------- themes --- */

/** "Distance: how far the centre is" to { code, meaning }, one to a line; the meaning begins with a capital. */
export const parseCodes = (text) => lines(text).map((l) => { const m = l.match(/^([^:\t]+)[:\t]\s*(.*)$/); return m ? { code: m[1].trim(), meaning: cap(m[2].trim()) } : { code: l, meaning: '' }; });
/** "The bus comes twice a day. | P07, mother, 24" to { quote, who }, one to a line; quotation marks around the words are dropped. */
export const parseQuotes = (text) => lines(text).map((l) => { const i = Math.max(l.lastIndexOf('|'), l.lastIndexOf('\t')); const q = (i > 0 ? l.slice(0, i) : l).trim().replace(/^["'\u201C\u2018]+|["'\u201D\u2019]+$/g, '').trim(); return { quote: q, who: i > 0 ? l.slice(i + 1).trim() : '' }; });

const NAMED = /\b(Dr|Mr|Mrs|Ms|Smt|Shri|Sri|Kumari|Prof)\b\.?\s+[A-Z]/;
/** Themes [{ name, meaning, codes, quotes }], codes and quotations one to a line: what to look at again. */
export function themeChecks(themes = []) {
  const T = list(themes).map(obj).filter((t) => has(t.name) || has(t.codes) || has(t.quotes)), out = [];
  const where = new Map(), voices = new Map();
  let quotes = 0;
  T.forEach((t, i) => {
    const name = trim(t.name) || `Theme ${i + 1}`, codes = parseCodes(t.codes), qs = parseQuotes(t.quotes);
    if (!has(t.name)) out.push({ ok: false, text: `Theme ${i + 1}: give it a name.` });
    else if (trim(t.name).split(/\s+/).length < 3) out.push({ text: `"${name}" names a topic. A theme says what was found: "Distance decides who comes", say, in place of "Access".` });
    if (!has(t.meaning)) out.push({ ok: false, text: `${name}: say what the theme means, in a sentence or two.` });
    if (codes.length === 1) out.push({ text: `${name}: only one code. It may belong inside another theme.` });
    if (!codes.length) out.push({ ok: false, text: `${name}: list the codes that make it up.` });
    if (!qs.length) out.push({ ok: false, text: `${name}: add a quotation that shows it.` });
    const no = qs.filter((q) => !q.who).length;
    if (no) out.push({ ok: false, text: `${name}: ${no === 1 ? 'one quotation has' : `${no} quotations have`} no participant code (COREQ item 29). Add it after a bar: | P07, mother.` });
    if (qs.some((q) => NAMED.test(q.quote) || NAMED.test(q.who))) out.push({ ok: false, text: `${name}: a quotation may name someone. Put the role in place of the name.` });
    codes.forEach((c) => where.set(key(c.code), [...(where.get(key(c.code)) || []), name]));
    qs.forEach((q) => { quotes++; const id = key(q.who.split(/[,;(]/)[0]); if (id) voices.set(id, { n: (voices.get(id)?.n || 0) + 1, who: q.who.split(/[,;(]/)[0].trim() }); });
  });
  for (const [c, names] of where) if (names.length > 1) out.push({ text: `The code "${c}" is in more than one theme (${andList([...new Set(names)])}). Check that this is meant.` });
  const top = [...voices.values()].sort((a, b) => b.n - a.n)[0];
  if (top && quotes >= 4 && top.n > quotes / 2) out.push({ text: `${top.n} of the ${quotes} quotations are from ${top.who}. Show more of the voices.` });
  return out;
}

const quoteText = (q) => `"${q.quote}"${q.who ? ` (${q.who})` : ' [INSERT: participant code]'}`;
/** The table of themes with codes and quotations, then the codebook, as blocks for docxBytes. */
export function themeBlocks(themes = [], { title = '' } = {}) {
  const T = list(themes).map(obj).filter((t) => has(t.name) || has(t.codes) || has(t.quotes)).map((t) => ({ name: trim(t.name) || '[INSERT: theme]', meaning: trim(t.meaning), codes: parseCodes(t.codes), quotes: parseQuotes(t.quotes) }));
  return [
    { kind: 'title', text: 'Themes, Codes and Quotations' },
    ...(has(title) ? [{ kind: 'p', text: `Study: ${trim(title)}`, bold: true }] : []),
    { kind: 'h1', text: 'Table 1. Themes with quotations' },
    { kind: 'table', columns: ['Theme', 'Codes', 'Quotations'], widths: [2.2, 1.6, 3.2],
      rows: T.map((t) => [{ lead: t.name, text: t.meaning || '[INSERT: what it means]' }, t.codes.map((c) => c.code).join('\n') || '[INSERT: codes]', t.quotes.map(quoteText).join('\n') || '[INSERT: quotation, with the participant code]']) },
    { kind: 'h1', text: 'Table 2. Codebook' },
    { kind: 'table', columns: ['Code', 'What it means', 'Theme'], widths: [1.6, 3.4, 2],
      rows: T.flatMap((t) => t.codes.map((c) => [c.code, c.meaning || '[INSERT: what counts, and what does not]', t.name])) },
  ];
}

/* ---------------------------------------------------- mixed methods --- */

/** Mixed methods designs (Fetters, Curry and Creswell 2013), in our words, with how the strands are joined. */
export const MIXED = [
  { id: 'convergent', name: 'Convergent design', ask: 'Both at about the same time', sub: 'Then set the two results side by side', link: 'Merging',
    about: 'The survey and the interviews run in the same period and are analysed separately. The two sets of results are then brought together and compared, topic by topic.',
    use: 'When you want a fuller picture, or a check of one kind of data against the other.', step: 'Merging: the two sets of results are compared, topic by topic, in a joint display', end: 'Interpretation: where they agree, add to each other or disagree' },
  { id: 'explanatory', name: 'Explanatory sequential design', ask: 'Numbers first', sub: 'Then interviews, to explain them', link: 'Connecting',
    about: 'The quantitative results come first. They show whom to interview and what to ask, and the interviews explain them.',
    use: 'When a survey or register shows a pattern you cannot explain, such as low coverage in one block.', step: 'Connecting: the results show whom to interview, and about what', end: 'Interpretation: how the interviews explain the numbers' },
  { id: 'exploratory', name: 'Exploratory sequential design', ask: 'Interviews first', sub: 'Then a survey or a tool built on them', link: 'Building',
    about: 'The interviews come first. What they show is built into a questionnaire, an intervention or a set of variables, which is then tested in larger numbers.',
    use: 'When little is known, or no questionnaire fits the people you study.', step: 'Building: the themes become questionnaire items, variables or an intervention', end: 'Interpretation: how widely the findings hold' },
  { id: 'embedded', name: 'Intervention design', ask: 'Inside a trial or programme', sub: 'Interviews before, during or after it', link: 'Embedding',
    about: 'Interviews are placed inside a trial or a programme evaluation: before it to shape the intervention, during it to see how it is delivered, or after it to explain the result.',
    use: 'When you test an intervention and need to know how it was received, or why it did or did not work.', step: '', end: 'Interpretation: how the intervention worked, for whom, and why' },
];
export const FIT = [
  { id: 'confirmation', name: 'Confirmation', def: 'Both say the same' },
  { id: 'expansion', name: 'Expansion', def: 'They show different sides of it, and together say more' },
  { id: 'discordance', name: 'Discordance', def: 'They disagree' },
];
export const PRIORITY = [
  { id: 'equal', name: 'Both equally', say: 'Both strands carry equal weight.' },
  { id: 'quan', name: 'The quantitative strand', say: 'The quantitative strand carries more weight.' },
  { id: 'qual', name: 'The qualitative strand', say: 'The qualitative strand carries more weight.' },
];

/** The design as a paragraph for the protocol: { design, quan, qual, priority }. */
export function mixedReport({ design, quan, qual, priority } = {}) {
  const d = MIXED.find((x) => x.id === design);
  if (!d) return '';
  const N = trim(quan).replace(/\.$/, '') || '[INSERT: the quantitative study, its participants and its size]', Q = trim(qual).replace(/\.$/, '') || '[INSERT: the interviews or discussions, with whom, and how many]';
  const body = {
    convergent: `This will be a convergent mixed methods study (Fetters and colleagues 2013). Two strands will run in the same period and be analysed separately. Quantitative: ${N}. Qualitative: ${Q}. The two sets of results will then be merged in a joint display and compared, topic by topic, for confirmation, expansion or discordance.`,
    explanatory: `This will be an explanatory sequential mixed methods study (Fetters and colleagues 2013). The quantitative strand comes first: ${N}. Its results will decide whom to interview and what to ask in the qualitative strand: ${Q}. The strands are thus connected through sampling, and the interviews will explain [INSERT: the results that need explaining]. Both will be shown together in a joint display.`,
    exploratory: `This will be an exploratory sequential mixed methods study (Fetters and colleagues 2013). The qualitative strand comes first: ${Q}. Its findings will be built into [INSERT: the questionnaire, variables or intervention] for the quantitative strand: ${N}. A joint display will show how each theme led to an item, and what the numbers then showed.`,
    embedded: `This will be a mixed methods intervention study (Fetters and colleagues 2013). The main study is quantitative: ${N}. The qualitative strand is embedded in it: ${Q}, held [INSERT: before, during or after the intervention] to learn [INSERT: what the numbers cannot show]. The two will be brought together in a joint display.`,
  }[d.id];
  const p = PRIORITY.find((x) => x.id === priority);
  return `${body} ${p ? p.say : 'Priority: [INSERT: which strand carries more weight, or both equally].'}`;
}

/** The design as a neutral diagram, for a protocol. W is the width: 560 for a page, 320 for a phone. */
export function mixedSvg({ design, quan, qual } = {}, W = 560) {
  const d = MIXED.find((x) => x.id === design);
  if (!d) return '';
  const small = W < 420, M = small ? 8 : 14, out = [];
  let y = M;
  const N = cap(trim(quan)) || 'Survey, records or trial: [INSERT]', Q = cap(trim(qual)) || 'Interviews or group discussions: [INSERT]';
  const shape = (w, head, text) => ({ hs: head ? wrap(head, w, 1.1) : [], ts: text ? wrap(text, w) : [] });
  const tall = (s) => boxHeight([...s.hs, ...s.ts]);
  const box = (x, yy, w, s, { fill = '#fff', center = false, h = tall(s) } = {}) => {
    out.push(`<rect x="${x}" y="${yy}" width="${w}" height="${h}" fill="${fill}" stroke="#000" stroke-width="1"/>`);
    [...s.hs, ...s.ts].forEach((l, i) => out.push(`<text x="${center ? x + w / 2 : x + PAD + l.dx}" y="${yy + PAD + FONT - 1 + i * LINE}"${center ? ' text-anchor="middle"' : ''}${i < s.hs.length ? ' font-weight="bold"' : ''}>${esc(l.t)}</text>`));
    return h;
  };
  const arrow = (x1, y1, x2, y2) => out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="1" marker-end="url(#qh${W})"/>`);
  const cx = W / 2, GAP = 26, wide = Math.min(430, W - 2 * M), wx = (W - wide) / 2;
  const down = (from, x = cx) => { arrow(x, from, x, from + GAP); return from + GAP; };
  const qn = 'Quantitative strand', ql = 'Qualitative strand';
  if (d.id === 'convergent') {
    const w = (W - 2 * M - (small ? 12 : 28)) / 2, a = shape(w, qn, N), b = shape(w, ql, Q), h = Math.max(tall(a), tall(b)), x2 = W - M - w;
    box(M, y, w, a, { h }); box(x2, y, w, b, { h });
    y += h; down(y, M + w / 2); y = down(y, x2 + w / 2);
    y += box(M, y, W - 2 * M, shape(W - 2 * M, '', d.step), { fill: '#E6E6E6', center: true });
  } else if (d.id === 'embedded') {
    y += box(M, y, W - 2 * M, shape(W - 2 * M, 'Trial or programme evaluation', N));
    const parts = [['Before', 'Shape the intervention and the tools'], ['During', 'See how it is delivered and received'], ['After', 'Explain the result']], g = small ? 7 : 14, w = (W - 2 * M - 2 * g) / 3;
    const ss = parts.map(([h, t]) => shape(w, h, t)), h = Math.max(...ss.map(tall)), top = y + GAP;
    ss.forEach((s, i) => { const x = M + i * (w + g); box(x, top, w, s, { h, fill: '#E6E6E6' }); arrow(x + w / 2, top, x + w / 2, y); });
    y = top + h + 10;
    y += box(M, y, W - 2 * M, shape(W - 2 * M, `${ql}, embedded at one or more of these points`, Q));
  } else {
    const first = d.id === 'explanatory' ? [`1. ${qn}`, N] : [`1. ${ql}`, Q], second = d.id === 'explanatory' ? [`2. ${ql}`, Q] : [`2. ${qn}`, N];
    y += box(wx, y, wide, shape(wide, ...first)); y = down(y);
    y += box(wx, y, wide, shape(wide, '', d.step), { fill: '#E6E6E6', center: true }); y = down(y);
    y += box(wx, y, wide, shape(wide, ...second));
  }
  y = down(y);
  y += box(wx, y, wide, shape(wide, '', d.end), { center: true });
  return svg(W, Math.ceil(y + M), out);
}

/** Joint display rows [{ topic, quan, qual, fit, means }]: what to look at again. */
export function jointChecks(rows = []) {
  const R = list(rows).map(obj), out = [];
  const used = R.map((r, i) => ({ r, n: i + 1 })).filter(({ r }) => has(r.topic) || has(r.quan) || has(r.qual));
  for (const { r, n } of used) {
    const at = trim(r.topic) || `Row ${n}`;
    if (!has(r.topic)) out.push({ ok: false, text: `Row ${n}: name the topic.` });
    if (!has(r.quan) || !has(r.qual)) out.push({ text: `${at}: only the ${has(r.quan) ? 'numbers' : 'interviews'} speak to this. Say so, or drop the row.` });
    else if (!FIT.some((f) => f.id === r.fit)) out.push({ ok: false, text: `${at}: do the two confirm, expand or disagree?` });
    if (r.fit === 'discordance' && !has(r.means)) out.push({ ok: false, text: `${at}: the two disagree. Say what may explain it (different people, times or wording, or answers given to please), and whether more data are needed.` });
    else if (has(r.quan) && has(r.qual) && !has(r.means)) out.push({ ok: false, text: `${at}: say what the two mean together.` });
  }
  if (used.length > 2 && used.every(({ r }) => r.fit === 'confirmation')) out.push({ text: 'Every row confirms. Look again for what the interviews add to the numbers, or for cases that do not fit.' });
  return out;
}

/** The joint display and the GRAMMS items as blocks for docxBytes. */
export function mixedBlocks({ design, quan, qual, priority, rows, where } = {}, { title = '' } = {}) {
  const report = mixedReport({ design, quan, qual, priority }), w = obj(where);
  const R = list(rows).map(obj).filter((r) => has(r.topic) || has(r.quan) || has(r.qual));
  const or = (x, y) => (has(x) ? trim(x) : `[INSERT: ${y}]`);
  return [
    { kind: 'title', text: 'Mixed Methods: Design and Joint Display' },
    ...(has(title) ? [{ kind: 'p', text: `Study: ${trim(title)}`, bold: true }] : []),
    ...(report ? [{ kind: 'p', text: report }] : []),
    { kind: 'h1', text: 'Joint display' },
    { kind: 'table', columns: ['Topic', 'Quantitative finding', 'Qualitative finding', 'What they mean together'], widths: [1.3, 2, 2.2, 2.2],
      rows: (R.length ? R : [{}]).map((r) => [or(r.topic, 'topic'), or(r.quan, 'result with its confidence interval'), or(r.qual, 'theme, with a quotation'), { lead: FIT.find((f) => f.id === r.fit)?.name || '[INSERT: confirmation, expansion or discordance]', text: or(r.means, 'what they mean together') }]) },
    { kind: 'h1', text: 'Reporting a mixed methods study (GRAMMS)' },
    { kind: 'table', columns: ['Item', 'What to report', 'Reported in'], widths: [1.7, 3.6, 1.4], rows: GRAMMS.map((g) => [`${g.n}. ${g.name}`, g.what, or(w[`g${g.n}`], 'page or section')]) },
    { kind: 'p', text: "Designs and fit after Fetters MD, Curry LA, Creswell JW. Health Serv Res. 2013;48(6 Pt 2):2134-56. GRAMMS items after O'Cathain A, Murphy E, Nicholl J. J Health Serv Res Policy. 2008;13(2):92-8, described in other words." },
  ];
}

/* ------------------------------------------------------- checklists --- */

/** The six items of GRAMMS (O'Cathain and colleagues 2008), in our words. */
export const GRAMMS = [
  { n: 1, name: 'Reason', what: 'Why the question needs both kinds of data' },
  { n: 2, name: 'Design', what: 'The purpose of the design, which strand has priority, and the order of the strands' },
  { n: 3, name: 'Each method', what: 'Sampling, data collection and analysis for each strand' },
  { n: 4, name: 'Integration', what: 'Where and how the strands were joined, and who took part in joining them' },
  { n: 5, name: 'Limits', what: 'How the presence of one method limited the other' },
  { n: 6, name: 'Insight', what: 'What was learnt from joining them' },
];

const RT = 'Research team and reflexivity', SD = 'Study design', AF = 'Analysis and findings';
/** The 32 items of COREQ (Tong and colleagues 2007): domain and item names as published, described in our words. */
export const COREQ = [
  [RT, 'Interviewer or facilitator', 'Which of the authors held the interviews or discussions'],
  [RT, 'Credentials', "The researchers' degrees"],
  [RT, 'Occupation', 'The work they did at the time of the study'],
  [RT, 'Gender', "The researchers' gender"],
  [RT, 'Experience and training', 'Their training in qualitative research, and experience of it'],
  [RT, 'Relationship established', 'Whether they knew the participants before the study began'],
  [RT, 'Participant knowledge of the interviewer', 'What participants knew about the researcher, such as the reasons for the study'],
  [RT, 'Interviewer characteristics', 'What is reported about the interviewer: assumptions, interests and possible bias'],
  [SD, 'Methodological orientation and theory', 'The approach behind the study, such as phenomenology or content analysis'],
  [SD, 'Sampling', 'How participants were chosen: purposive, snowball, convenience or another way'],
  [SD, 'Method of approach', 'How they were contacted: in person, by telephone, by letter'],
  [SD, 'Sample size', 'How many took part'],
  [SD, 'Non-participation', 'How many refused or dropped out, and why'],
  [SD, 'Setting of data collection', 'Where the data were collected: home, clinic or workplace'],
  [SD, 'Presence of non-participants', 'Whether anyone else was there'],
  [SD, 'Description of sample', 'The characteristics that matter, such as age and sex, and the dates'],
  [SD, 'Interview guide', 'Whether the questions and prompts are given, and whether they were pilot tested'],
  [SD, 'Repeat interviews', 'Whether anyone was interviewed again, and how many times'],
  [SD, 'Audio or visual recording', 'Whether the sessions were recorded, and how'],
  [SD, 'Field notes', 'Whether notes were made during or after the sessions'],
  [SD, 'Duration', 'How long the interviews or discussions lasted'],
  [SD, 'Data saturation', 'Whether saturation was considered, and how it was judged'],
  [SD, 'Transcripts returned', 'Whether participants saw their transcripts, to comment on or correct'],
  [AF, 'Number of data coders', 'How many people coded the data'],
  [AF, 'Description of the coding tree', 'Whether the codes, and how they are arranged, are described'],
  [AF, 'Derivation of themes', 'Whether the themes were set beforehand or came from the data'],
  [AF, 'Software', 'The software used to manage the data, if any'],
  [AF, 'Participant checking', 'Whether participants commented on the findings'],
  [AF, 'Quotations presented', 'Quotations that show the themes, each with a participant number'],
  [AF, 'Data and findings consistent', 'Whether the findings follow from the data shown'],
  [AF, 'Clarity of major themes', 'Whether the major themes are clear'],
  [AF, 'Clarity of minor themes', 'Whether minor themes, and cases that do not fit, are discussed'],
].map(([section, name, what], i) => ({ id: `c${i + 1}`, n: i + 1, section, name, what }));

/** The 21 items of SRQR (O'Brien and colleagues 2014): names as published, described in our words. */
export const SRQR = [
  ['Title and abstract', 'Title', 'What was studied, and that the study is qualitative: name the approach or how the data were collected'],
  ['Title and abstract', 'Abstract', "The main points in the journal's format"],
  ['Introduction', 'Problem formulation', 'The problem and why it matters, with the theory and earlier work behind it'],
  ['Introduction', 'Purpose or research question', 'The aim, with the specific objectives or questions'],
  ['Methods', 'Qualitative approach and research paradigm', 'The approach, the guiding theory and the paradigm, with reasons'],
  ['Methods', 'Researcher characteristics and reflexivity', 'Who the researchers are, how they relate to the participants, what they assumed, and how this may have shaped the study'],
  ['Methods', 'Context', 'The setting, and what about it matters to the study'],
  ['Methods', 'Sampling strategy', 'How and why people, documents or events were chosen, and how you knew when to stop'],
  ['Methods', 'Ethical issues pertaining to human subjects', 'Ethics committee approval and consent, or why there was none; confidentiality and data security'],
  ['Methods', 'Data collection methods', 'What was collected, how and when, and any change of procedure as the study went on'],
  ['Methods', 'Data collection instruments and technologies', 'Interview guides and recorders, and how the guides changed'],
  ['Methods', 'Units of study', 'How many participants, documents or events, and the characteristics that matter'],
  ['Methods', 'Data processing', 'Transcription, data entry, security, checking, coding and the removal of names'],
  ['Methods', 'Data analysis', 'How the themes were reached, by whom, and by which method'],
  ['Methods', 'Techniques to enhance trustworthiness', 'Such as member checks, an audit trail or triangulation, with reasons'],
  ['Results', 'Synthesis and interpretation', 'The main findings: interpretations, themes, or a theory or model'],
  ['Results', 'Links to empirical data', 'Quotations, field notes or extracts that support them'],
  ['Discussion', 'Integration with prior work, implications, transferability and contribution to the field', 'How the findings fit with earlier work, what they add, and where else they may apply'],
  ['Discussion', 'Limitations', 'The limits of the study and of its trustworthiness'],
  ['Other', 'Conflicts of interest', 'Interests that could have influenced the study, and how they were handled'],
  ['Other', 'Funding', "Sources of support, and the funders' role"],
].map(([section, name, what], i) => ({ id: `s${i + 1}`, n: i + 1, section, name, what }));

const LISTS = {
  coreq: { items: COREQ, title: 'COREQ Checklist', credit: 'Items after Tong A, Sainsbury P, Craig J. Int J Qual Health Care. 2007;19(6):349-57, described in other words. If the journal has its own form, copy these entries into it.' },
  srqr: { items: SRQR, title: 'SRQR Checklist', credit: "Items after O'Brien BC, Harris IB, Beckman TJ, Reed DA, Cook DA. Acad Med. 2014;89(9):1245-51, described in other words. If the journal has its own form, copy these entries into it." },
};
/** A reporting checklist (kind 'coreq' or 'srqr') with where each item is reported, as blocks for docxBytes. */
export function checklistBlocks(kind, where = {}, { title = '' } = {}) {
  const L = LISTS[kind] || LISTS.coreq, w = obj(where);
  let last = '';
  return [
    { kind: 'title', text: L.title },
    ...(has(title) ? [{ kind: 'p', text: `Study: ${trim(title)}`, bold: true }] : []),
    { kind: 'table', columns: ['Section', 'Item', 'What to report', 'Reported in'], widths: [1.3, 1.9, 3, 1.2],
      rows: L.items.map((x) => { const s = x.section === last ? '' : x.section; last = x.section; return [s, `${x.n}. ${x.name}`, x.what, has(w[x.id]) ? trim(w[x.id]) : '[INSERT: page or section]']; }) },
    { kind: 'p', text: L.credit },
  ];
}

/* ---------------------------------------------------------- examples --- */

export const TOPIC_EXAMPLE = 'why some mothers register late for antenatal care';
export const PLAN_EXAMPLE = { idiMin: '45', fgdMin: '90', people: '8', rows: [{ name: 'mothers who registered after 12 weeks', idi: '12', fgd: '' }, { name: 'mothers-in-law', idi: '', fgd: '4' }, { name: 'health workers', idi: '10', fgd: '' }] };
export const GUIDE_EXAMPLE = {
  kind: 'idi', topic: TOPIC_EXAMPLE, minutes: '60', opening: 'Tell me about your family, and how this pregnancy has been so far.',
  questions: [
    { q: 'Tell me about the time you found out that you were pregnant.', probes: 'Whom did you tell first?\nWhat did they say?\nWhat happened next?' },
    { q: 'How do women in your village usually decide to go for a check-up?', probes: 'Who has a say in it?\nWhat do the elders advise?' },
    { q: 'Describe your first visit to the health centre in this pregnancy.', probes: 'How did you get there?\nHow were you spoken to?\nWhat did the day cost you, in money and in work?' },
    { q: 'What was going on at home and at work in the months before that visit?', probes: 'Children\nWork in the fields\nTravel for work' },
    { q: 'How does the health worker talk with you and your family about pregnancy?', probes: 'What does she explain?\nWhat is left unsaid?' },
    { q: 'What would you tell a friend who has just found out that she is pregnant?', probes: 'When should she go?\nWhat would make it easier for her?' },
  ],
  closing: 'Is there anything about your care in pregnancy that we have not talked about and that matters to you?',
};
/** The worked example of Guest, Namey and Chen (2020): new themes in interviews 1 to 8. */
export const SATURATION_EXAMPLE = '17, 8, 5, 7, 4, 3, 1, 0';
export const CODES_EXAMPLE = 'P01: distance, cost of travel, field work, family decides\nP02: distance, unsure of dates, kept quiet at first\nP03: family decides, first child, fear of tests\nP04: cost of travel, field work, past bad visit\nP05: distance, unsure of dates, health worker absent\nP06: kept quiet at first, family decides\nP07: field work, distance, waiting time\nP08: cost of travel, past bad visit\nP09: distance, family decides, unsure of dates';
export const THEMES_EXAMPLE = [
  { name: 'Distance and lost wages decide the day', meaning: 'Mothers went when transport, money and a free day came together, whatever the week of pregnancy.', codes: 'Distance: how far the centre is, and how they travel\nCost of travel: money spent to reach care\nField work: days that cannot be missed', quotes: 'The bus comes twice a day. If I miss it, the day is gone. | P07, mother, 24 years\nIn the harvest nobody goes anywhere. | P01, mother, 29 years' },
  { name: 'The family decides, and the news is kept quiet', meaning: 'Pregnancy is told late, and elders choose when a check-up is due.', codes: 'Family decides: who gives permission\nKept quiet at first: reasons for not telling early', quotes: 'My mother-in-law said, wait till it shows. | P06, mother, 21 years\nWe do not tell it early. We wait until it is sure. | F2-4, mother-in-law' },
];
export const JOINT_EXAMPLE = {
  design: 'explanatory', priority: 'equal', quan: 'cross-sectional survey of 420 mothers with a child under one year, in 30 villages', qual: 'in-depth interviews with 12 mothers from the survey who had registered after 12 weeks',
  rows: [
    { topic: 'Distance', quan: 'Registered late: 46% beyond 5 km, 24% within 5 km (prevalence ratio 1.9)', qual: '"The bus comes twice a day. If I miss it, the day is gone."', fit: 'confirmation', means: 'Distance delays registration through the lost day as much as the travel itself.' },
    { topic: 'Who decides', quan: '61% said they decided on their own', qual: 'Most described waiting for the elders to agree', fit: 'discordance', means: 'The survey was answered with elders near by. The interviews were held alone, and show the family deciding.' },
    { topic: 'Knowledge of dates', quan: '38% knew the week by which to register', qual: 'Several counted from when the pregnancy showed', fit: 'expansion', means: 'Not knowing the week is partly not knowing when the pregnancy began. Teach how to count from the last period.' },
  ],
};
