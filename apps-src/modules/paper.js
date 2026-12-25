/* What the study plan says about the paper: the context for the manuscript, the title page, the
 * statements and the cover letter (engine/manuscript.js, engine/authors.js). Saved values may be damaged
 * or come from another version, so each is read as the kind it should be. */
import { objectivesFor, titleOptions, FRAMES } from '../engine/question.js';
import { ethicsReview } from '../engine/ethics.js';
import { buildManuscript, paperById, paperFor, placesFor, usualPlace } from '../engine/manuscript.js';
import { aiText, authorsOf, conflictText, contributionsText, dataText, earlierText, ethicsText, fundingText, registrationText, thanksText } from '../engine/authors.js';
import { planDesign, designName } from './designs.js';
import { REFS } from './refs.js';

const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const list = (x) => (Array.isArray(x) ? x : []);
const str = (x) => (typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '');
const texts = (o) => Object.fromEntries(Object.entries(obj(o)).map(([k, v]) => [k, typeof v === 'boolean' || Array.isArray(v) ? v : str(v)]));

/** The question of the plan: { frame, values, measure }. */
function questionOf(plan) {
  const frame = FRAMES[plan.frame] ? plan.frame : null;
  return { frame, values: frame ? texts(obj(plan.values)[frame]) : {}, measure: str(plan.measure) || 'prevalence' };
}
/** The objectives, the primary first; `drafted` when they are still the suggestions of the app. */
export function objectivesOf(plan) {
  const { frame, values, measure } = questionOf(plan), own = obj(plan.objectives), sug = frame ? objectivesFor(frame, values, { measure, design: planDesign(plan)?.id }) : { primary: '', secondary: [] };
  const saved = typeof own.primary === 'string' || Array.isArray(own.secondary), primary = typeof own.primary === 'string' ? own.primary : sug.primary;
  return { objectives: [primary, ...(saved ? (Array.isArray(own.secondary) ? own.secondary.map(str) : sug.secondary) : [])].filter((x) => x.trim() !== ''), drafted: !saved && !!primary };
}
/** The title in use: the one typed here, the one of the ethics documents, or a suggestion from the question. */
export function titleOf(plan) {
  const W = obj(plan.writing), q = questionOf(plan), d = planDesign(plan);
  if (typeof W.title === 'string') return W.title;
  const own = str(obj(obj(plan.ethics).consent).title);
  if (own.trim()) return own;
  return q.frame ? titleOptions(q.frame, q.values, { designName: d ? designName(d, plan.design?.variant) : '', place: str(plan.place), measure: q.measure })[0].text : '';
}
/** The people of the paper. */
export const peopleOf = (plan) => list(obj(plan.writing).people).filter((p) => p && typeof p === 'object').map((p) => ({ ...texts(p), roles: list(p.roles).map(str), meets: list(p.meets).map(str) }));

/** Every statement in words: { ethics, registration, funding, ... }, and the kind of study it is. */
export function statementsOf(plan) {
  const W = obj(plan.writing), S = obj(W.statements), c = obj(obj(plan.ethics).consent), d = planDesign(plan), paper = paperById(typeof W.paper === 'string' ? W.paper : paperFor(d));
  const people = peopleOf(plan), what = paper.id === 'trial' ? 'trial' : ['review', 'scoping'].includes(paper.id) ? 'review' : 'study', ai = { ...texts(S.ai), tasks: list(obj(S.ai).tasks).map(str) }, said = aiText(ai), own = W.aiPlace === 'own';
  const e = texts(S.ethics), a = obj(obj(plan.ethics).review), res = str(a.source) ? ethicsReview(a) : null, committee = e.committee ?? str(c.ecName);
  const hide = (v, what) => (str(v).trim() ? `[${what} removed for review]` : ''); // for reviewers who must not see where the work was done
  return {
    paper, what, people, ai, said, own,
    ethics: ethicsText({ committee, number: e.number, date: e.date, res }), ethicsBlind: ethicsText({ committee: hide(committee, 'name of the committee'), number: hide(e.number, 'number'), date: e.date, res }), reviewed: !!res && !res.error,
    registration: registrationText({ ...texts(S.registration), start: str(W.from) }, what), funding: fundingText(texts(S.funding)), conflicts: conflictText(texts(S.conflicts), authorsOf(people).length || 2),
    data: dataText(texts(S.data)), earlier: earlierText(texts(S.earlier)), protocol: str(S.protocol).trim(), consent: str(S.consent).trim(), patient: str(S.patient).trim(),
    contributions: contributionsText(people, { by: W.by === 'role' ? 'role' : 'person' }), thanks: thanksText(people, { text: str(S.thanks), ai: own ? '' : said.thanks }),
  };
}

/** The version and add-on of the guideline that the design asks for. */
function guideOf(plan, paper) {
  const W = obj(plan.writing), d = planDesign(plan), fill = (d?.report?.fill || []).filter((h) => h.tool === 'reporting' && h.preset.list === paper.guide).slice(-1)[0]?.preset || {};
  return { variant: str(obj(W.variant)[paper.guide]) || fill.variant, addOn: paper.guide === 'strobe' && (typeof W.record === 'boolean' ? W.record : fill.record === 'yes') };
}

/**
 * The context for buildManuscript, from the plan and the items of My results.
 * o: { items, modules, config }.
 */
export function paperContext(plan, { items = [], modules = [], config = {} } = {}) {
  const W = obj(plan.writing), q = questionOf(plan), d = planDesign(plan), S = statementsOf(plan), { paper } = S, g = guideOf(plan, paper), { objectives, drafted } = objectivesOf(plan);
  const places = new Set(placesFor(paper.guide, objectives).map((p) => p.id)), chosen = obj(W.place), toolOf = new Map(list(modules).map((m) => [m.title, m.id]));
  const results = list(items).filter((x) => x && typeof x === 'object').map((x) => { const item = { ...x, text: str(x.text), title: str(x.title), columns: list(x.columns).map(str), rows: list(x.rows).map((r) => list(r).map(str)), note: str(x.note), tool: toolOf.get(x.source) || '' }, usual = usualPlace(item, paper.guide); return { ...item, usual, at: places.has(chosen[x.id]) ? chosen[x.id] : usual }; });
  const guide = paper.guide === 'consort' ? ['consort2025'] : paper.guide === 'srqr' ? ['srqr'] : d?.report?.refs || [];
  const unguided = !!d && !d.report && paper.id !== 'case', cite = [...(unguided ? [] : guide), ...(paper.id !== 'review' && paper.id !== 'scoping' && S.ethics ? ['icmr2017'] : [])].map((id) => REFS[id]).filter(Boolean).map((r) => `${r.text}${r.doi ? ` doi:${r.doi}` : ''}`);
  return {
    paper: paper.id, ...g, title: titleOf(plan), keywords: str(W.keywords), place: str(plan.place), from: str(W.from), to: str(W.to), design: d ? { ...d, name: designName(d, plan.design?.variant) } : null, ...q, objectives, drafted, unguided,
    variables: list(plan.variables).filter((v) => v && typeof v === 'object').map(texts), results, ethics: W.blind !== false ? S.ethicsBlind : S.ethics, software: results.some((r) => r.at !== 'leave' && r.part !== 'methods') && config.name ? `${config.name}, version ${config.version}` : '',
    statements: { registration: S.registration, protocol: S.protocol, patient: S.patient, consent: S.consent, funding: S.funding, conflicts: S.conflicts, data: S.data }, cite, blind: W.blind !== false, marks: W.marks !== false, limits: Object.fromEntries(Object.entries(obj(obj(plan.proof).limits)).map(([k, v]) => [k, Number(str(v).replace(/[,\s]/g, '')) || 0])),
  };
}
export const manuscriptOf = (plan, o) => { const ctx = paperContext(plan, o); return { ctx, m: buildManuscript(ctx) }; };

/** The statements by name, for the title page and for the file of statements: [[name, text, what to fill in]]. */
export function statementRows(S) {
  const trial = S.what === 'trial', review = S.what === 'review';
  return [
    ['Contributions of the Authors', S.contributions, 'who did what'],
    ...(review ? [] : [['Ethics', S.ethics, 'the ethics committee, the number and date of its approval, and how consent was taken']]),
    ...(S.registration || trial || review ? [['Registration', S.registration, 'the registry, the number and the date, or that it was not registered']] : []),
    ...(S.protocol ? [['Protocol', S.protocol, 'where the protocol is']] : []),
    ...(S.paper.id === 'case' ? [['Consent for Publication', S.consent, 'that the patient agreed in writing to the publication'], ['Patient Perspective', S.patient, 'the patient\'s own account']] : []),
    ['Funding', S.funding, 'who paid, with the number of the grant, or that there was no funding'],
    ['Conflicts of Interest', S.conflicts, 'the interests of each author, or that there are none'],
    ['Data Sharing', S.data, 'whether and how others can get the data'],
    ['Earlier Versions', S.earlier, 'whether any part has been published, presented or posted before'],
    ...(S.own ? [['Declaration of Generative AI', S.said.all, 'whether a generative AI tool was used, for what, and who checked it']] : []),
    ['Acknowledgements', S.thanks, 'whom to thank and for what, or nobody'],
  ];
}
