/* Questionnaires: content validity from expert ratings, and prompts for item wording.
 *
 * Content validity index (Lynn 1986; Polit and Beck 2006; Polit, Beck and Owen 2007): each expert
 * rates each item's relevance from 1 to 4; the item CVI is the share rating 3 or 4. The modified
 * kappa adjusts it for chance: pc = C(N, A) 0.5^N and k* = (I-CVI - pc) / (1 - pc), judged fair from
 * .40, good from .60 and excellent above .74 (Cicchetti and Sparrow; Fleiss). Items with an I-CVI of
 * .78 or more, and a scale with an S-CVI/Ave of .90 or more, show good content validity.
 *
 * Content validity ratio (Lawshe 1975): CVR = (ne - N/2) / (N/2), where ne experts of N call the
 * item essential. The critical value is the smallest CVR whose one-tailed exact binomial probability
 * under p = 1/2 is at most .05 (Ayre and Scally 2014).
 */
import { binomial } from './dist.js';
import { lnChoose } from './special.js';

/* -------------------------------------------------- content validity --- */

/** The modified kappa's chance agreement: pc = C(N, A) x 0.5^N. */
export const chanceAgreement = (N, A) => Math.exp(lnChoose(N, A) - N * Math.LN2);

/** Polit, Beck and Owen's rating of a modified kappa. */
export const kappaRating = (k) => (k > 0.74 ? 'Excellent' : k >= 0.6 ? 'Good' : k >= 0.4 ? 'Fair' : 'Poor');

/** One item from the number of experts rating it 3 or 4 (A) out of N. */
export function cviItem(A, N) {
  if (!(Number.isInteger(N) && N >= 1 && Number.isInteger(A) && A >= 0 && A <= N)) throw new Error('Need whole numbers with 0 <= A <= N.');
  const icvi = A / N, pc = chanceAgreement(N, A);
  const kstar = (icvi - pc) / (1 - pc);
  // The .78 rule applies to the I-CVI as reported, to two decimals: 7 of 9 (.778) counts as .78 (Polit and colleagues 2007).
  return { A, N, icvi, pc, kstar, rating: kappaRating(kstar), keep: Math.round(icvi * 100) >= 78 };
}

/** The item count rated 3 or 4 from one item's ratings (1 to 4). */
export const relevantCount = (ratings) => ratings.filter((r) => r >= 3).length;

/**
 * The scale: items as counts [{ label, A }] with N experts. S-CVI/Ave is the mean I-CVI; S-CVI/UA the
 * share of items every expert rated 3 or 4.
 */
export function cviScale(items, N) {
  const rows = items.map((it) => ({ label: it.label, ...cviItem(it.A, N) }));
  const ave = rows.reduce((s, r) => s + r.icvi, 0) / rows.length;
  const ua = rows.filter((r) => r.A === N).length / rows.length;
  return { rows, N, ave, ua, kept: rows.filter((r) => r.keep).length, aveOk: Math.round(ave * 100) >= 90 };
}

/* --------------------------------------------- content validity ratio --- */

/** Lawshe's CVR for ne of N experts calling the item essential. */
export const cvr = (ne, N) => (ne - N / 2) / (N / 2);

/** P(X >= ne) for X ~ Binomial(N, 1/2): the one-tailed exact probability. */
export const cvrP = (ne, N) => binomial.sf(ne - 1, N, 0.5);

/** The fewest experts who must call an item essential, and the critical CVR, for a panel of N (null below 5). */
export function cvrCritical(N, alpha = 0.05) {
  for (let ne = Math.floor(N / 2) + 1; ne <= N; ne++) if (cvrP(ne, N) <= alpha) return { ne, cvr: cvr(ne, N), p: cvrP(ne, N) };
  return null;
}

/** Items as counts [{ label, ne }] with N experts: CVR, exact p, kept or not; the mean CVR of the kept items. */
export function cvrScale(items, N) {
  const crit = cvrCritical(N);
  const rows = items.map((it) => {
    if (!(Number.isInteger(it.ne) && it.ne >= 0 && it.ne <= N)) throw new Error('Need whole numbers with 0 <= essential <= N.');
    const v = cvr(it.ne, N);
    return { label: it.label, ne: it.ne, N, cvr: v, p: cvrP(it.ne, N), keep: !!crit && it.ne >= crit.ne };
  });
  const kept = rows.filter((r) => r.keep);
  return { rows, N, crit, kept: kept.length, meanKept: kept.length ? kept.reduce((s, r) => s + r.cvr, 0) / kept.length : NaN };
}

/* ------------------------------------------------- wording prompts --- */

const words = (s) => (String(s).match(/[A-Za-z'\u2019-]+/g) || []);
const NEG = /\b(not|never|no|none|nobody|nothing|neither|nor|cannot)\b|n['\u2019]t\b/gi;
const LEADING = /^(don['\u2019]t you|do you agree|isn['\u2019]t it|wouldn['\u2019]t you|shouldn['\u2019]t|aren['\u2019]t you|most people|everyone knows|surely)\b/i;
// "How often" and "how many" are good question stems, so those words count as vague only elsewhere.
const VAGUE = /(how\s)?\b(often|regularly|frequently|sometimes|usually|rarely|seldom|occasionally|recently|a lot|many|much|several|normally|generally)\b/gi;
const vagueWord = (s) => { for (const m of s.matchAll(VAGUE)) if (!m[1]) return m[2]; return null; }; // no lookbehind: Safari before 16.4 cannot read one
const ABSOLUTE = /\b(always|never|all|every|everyone|everything|only)\b/i;
const TIMEFRAME = /\b(last|past|during|since|today|yesterday|tonight|week|weeks|month|months|year|years|day|days|ever|currently|now|at present|at the moment|this|before|after)\b/i;
const BEHAVIOUR = /^(do|did|does|have|has|had|how often|how many|how much|when did)\b/i;
const QUESTION = /^(who|what|when|where|why|how|which|whose|whom|do|does|did|is|are|was|were|have|has|had|can|could|will|would|should|may|might|shall)\b/i;
const SENSITIVE = /\b(income|salary|caste|religion|sex|sexual|condom|contracepti\w*|abortion|alcohol|tobacco|smok\w*|drug|drugs|violence|abuse|hiv|sti|suicid\w*|debt|loan|police|pregnan\w*|menstrua\w*)\b/i;

/**
 * Prompts for one item, after the questionnaire-design literature (Artino and colleagues 2014, AMEE
 * Guide 87: one idea per item, yes means yes, questions rather than statements, clear vocabulary).
 * They point at wording to look at again; they are not rules.
 */
export function itemPrompts(item) {
  const s = String(item).trim();
  if (!s) return [];
  const out = [];
  const w = words(s);
  if (/\b(and|or)\b/i.test(s) && w.length > 4) out.push({ key: 'double', text: 'Contains "and" or "or": if it joins two different things (useful and easy to use), ask them separately; one thing (iron and folic acid) is fine.' });
  const neg = (s.match(NEG) || []).length;
  if (neg >= 2) out.push({ key: 'negative', text: 'Two negatives: hard to answer correctly. Word it positively.' });
  else if (neg === 1) out.push({ key: 'negative', text: 'Negatively worded: make sure yes means yes. Word it positively unless a reversed item is intended.' });
  if (LEADING.test(s)) out.push({ key: 'leading', text: 'Leading wording suggests the expected answer. Ask neutrally.' });
  const vague = vagueWord(s);
  if (vague) out.push({ key: 'vague', text: `"${vague}" means different things to different people. Give a time frame and a number instead.` });
  if (ABSOLUTE.test(s) && !/^(have you ever|did you ever)/i.test(s)) out.push({ key: 'absolute', text: `"${s.match(ABSOLUTE)[0]}" is absolute; few people can agree honestly. Check that it is meant.` });
  const abbr = (s.match(/\b[A-Z]{2,6}s?\b/g) || []).filter((a) => !['I', 'OK', 'TV'].includes(a));
  if (abbr.length) out.push({ key: 'abbreviation', text: `${[...new Set(abbr)].join(', ')}: spell out unless every respondent knows it.` });
  if (w.length > 25) out.push({ key: 'long', text: `${w.length} words: long items are misread. Shorten or split it.` });
  if (BEHAVIOUR.test(s) && !TIMEFRAME.test(s)) out.push({ key: 'time', text: 'No time frame: add a recall period, such as "in the last 7 days".' });
  if (!/\?$/.test(s) && !QUESTION.test(s) && w.length > 3) out.push({ key: 'statement', text: 'A statement to agree or disagree with: a question with answers about the construct itself is often clearer (How confident are you...?).' });
  if (SENSITIVE.test(s)) out.push({ key: 'sensitive', text: 'Sensitive topic: ask it later in the interview, explain confidentiality, and consider self-completion.' });
  return out;
}

/** Notes on a set of answer options for a rating scale. */
export function optionPrompts(options) {
  const xs = options.map((o) => String(o).trim()).filter(Boolean);
  if (!xs.length) return [];
  const out = [];
  if (xs.length < 5 && xs.length > 2) out.push({ key: 'few', text: `${xs.length} options: five or more give steadier answers on a rating scale; more than seven to nine adds little (Artino and colleagues 2014).` });
  if (xs.length > 9) out.push({ key: 'many', text: `${xs.length} options: more than seven to nine is unlikely to be meaningful (Artino and colleagues 2014).` });
  if (xs.some((o) => /\b(agree|disagree)\b/i.test(o))) out.push({ key: 'agree', text: 'Agree-disagree options: options that name the construct (not at all confident ... extremely confident) are recommended (Artino and colleagues 2014).' });
  const seen = new Set(xs.map((o) => o.toLowerCase()));
  if (seen.size < xs.length) out.push({ key: 'repeat', text: 'The same option appears twice.' });
  return out;
}

/* ----------------------------------------------------- translation --- */

/** The stages of cross-cultural adaptation (Beaton and colleagues 2000). */
export const ADAPTATION = [
  { stage: 'I', name: 'Forward translation', what: 'At least two independent translations into the target language, by bilingual translators whose mother tongue is the target language; one aware of the concepts measured, one not.' },
  { stage: 'II', name: 'Synthesis', what: 'The translators and an observer reconcile the two versions into one, with a written report of each issue and how it was resolved.' },
  { stage: 'III', name: 'Back translation', what: 'At least two back translations into the source language, by translators whose mother tongue is the source language, who have not seen the original and are not told the concepts it measures.' },
  { stage: 'IV', name: 'Expert committee', what: 'Methodologists, health professionals, language professionals and the translators review every version and agree a prefinal version, checking semantic, idiomatic, experiential and conceptual equivalence.' },
  { stage: 'V', name: 'Test of the prefinal version', what: 'Pretest with people from the target setting, ideally 30 to 40, asking what each item and response meant to them.' },
  { stage: 'VI', name: 'Documentation', what: 'All the reports and forms go to the developers or the committee that keeps the translated versions.' },
];
