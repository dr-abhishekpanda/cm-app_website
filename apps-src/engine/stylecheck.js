/* Points that editors and statistical reviewers raise, looked for in a pasted draft by its words: how
 * p-values and digits are given, words that say more than the data, abbreviations, the order of tables,
 * figures and references, spelling, and length. A point shows where to look; the author decides, and a
 * journal's own instructions come first. Nothing is stored. */
import { readDraft, sentences, placeOf, even, excerpt } from './draftcheck.js';
import { spellingOf } from './literature.js';
import { tablesIn } from './numbercheck.js';
import { count, andList } from './format.js';

export const GROUPS = [['stats', 'Statistics'], ['words', 'Wording'], ['form', 'Abbreviations, order and spelling']];
const MOST = 6; // excerpts kept for a point

/* ------------------------------------------------------- the sentences --- */

/** Every sentence with its place, and whether it belongs to a conclusion. */
function walk(draft) {
  const out = [], lastOf = draft.paras.map((p) => p.part).lastIndexOf('discussion'), named = draft.paras.some((p) => p.part === 'discussion' && /conclusion/i.test(p.sub));
  draft.paras.forEach((p, k) => {
    const list = sentences(p.text), caption = isCaption(p), note = /^\s*[*\u2020#]/.test(p.text);
    const from = p.part === 'abstract' ? list.findIndex((s) => /^\W*(conclusions?|interpretation)\b/i.test(s)) : -1, absEnd = p.part === 'abstract' && draft.paras[k + 1]?.part !== 'abstract';
    list.forEach((s, i) => out.push({ s, f: even(s), part: p.part, place: placeOf(p), caption: caption || note,
      end: p.part === 'abstract' ? (from >= 0 ? i >= from : absEnd && i >= list.length - 2) || /^conclusion/i.test(p.sub) : p.part === 'discussion' && (named ? /conclusion/i.test(p.sub) : k === lastOf) }));
  });
  return out;
}

/* ----------------------------------------------- statistics and wording --- */

const PVAL = '\\bp\\s*(?:-?\\s*values?)?\\s*(?:(?:was|is|of|were)\\s+)?';
/** A sentence that sets the level of significance, or says what an asterisk stands for. */
const LEVEL = /\b(consider\w*|regarded|deemed|taken (as|to be)|(set|fixed|kept) (at|as)|cut-?offs?|thresholds?|levels? of (statistical )?significance|significance levels?|(statistical )?significance (was|is|were) \w+|alpha|denot\w+|defined|entered|(included|retained|selected|eligible) (in(to)?|for) (the )?(multi|final|adjusted|regression)\w*|significant (if|when|at)|(used|applied|chosen|adopted|preferred) (when|if|for)|indicat\w+ (a )?(statistical\w* )?significan\w+)\b|\*\s*p\b/i;
const OWN = ['abstract', 'results', 'discussion', 'text'], FOUND = ['abstract', 'results', 'text'];
const NAMED = /\b(tables?|figures?|figs?\.?|supplementary|appendix|annexures?)\s*[s(]?\d+[a-z]?(\s*(,|and|&|-|to)\s*\d+[a-z]?)*\)?|\[\s*\d[\d\s,-]*\]|\b(19|20)\d\d\b/gi;
const NONE = /\b(?:(?:there (?:was|is|were|are)|had|has|have|show(?:ed|s)?|found|observed|with) (?:no|not any)) (?:[a-z]+ ){0,2}?(?:differences?|associations?|relationships?|relations?|effects?|correlations?|impact|links?)\b|\b(?:did|does|do) not (?:differ|affect|influence)\b|\bno (?:differences?|associations?|relationships?|relations?|effects?|correlations?) (?:was|were|is|are|between|of|with)\b/i;

/* Each rule: where it looks (`in`), what it looks for (`re`) in a sentence, words that rule a sentence out
 * (`not`), words it must also hold (`and`), and the design it is meant for (`when`). */
const RULES = [
  { id: 'p-zero', group: 'stats', each: true, name: 'A p-value given as zero', why: 'Software prints 0.000 for every p-value below 0.0005, and none is zero. Write p < 0.001.', refs: ['assel2019', 'cole2015'], in: null, re: new RegExp(`${PVAL}(?:=|<|:|<\\s*=)?\\s*0(?:\\.0+)?(?![\\d.,]*\\d)`, 'gi'), cell: /^[=<]?\s*0?\.0+\s*\W{0,3}$/ },
  { id: 'p-level', group: 'stats', each: true, name: 'p < 0.05 in place of the p-value', why: 'Give the value itself, such as p = 0.03 or p = 0.4. Only a very small one is given as p < 0.001.', refs: ['assel2019', 'cole2015'], in: OWN, re: new RegExp(`${PVAL}(?:<\\s*=?|>\\s*=?|\\u2264|\\u2265|less than|(?:more|greater) than)\\s*0?\\.(?:05|01|10?|5)0*(?!\\d)`, 'gi'), not: LEVEL, cell: /^[<>]\s*0?\.0[15]\s*\W{0,3}$/ },
  { id: 'ns', group: 'stats', each: true, name: 'NS in place of the p-value', why: 'Give the value, also when it is above 0.05. The reader cannot tell p = 0.06 from p = 0.9.', refs: ['assel2019'], in: OWN, re: /\(\s*(?:p\s*[=:-]?\s*)?N\.?S\.?\s*\)|\b[pP]\s*[=:]\s*N\.?S\b/g, cell: /^\(?N\.?S\.?\)?\s*\W{0,3}$/ },
  { id: 'digits', group: 'stats', each: true, name: 'More digits than the reader needs', why: 'A percentage needs a whole number, or one decimal place. A p-value needs one significant digit, or two when it is near 0.05.', refs: ['cole2015', 'assel2019'], least: 3, in: ['abstract', 'methods', 'results', 'discussion', 'text'], re: /\b\d{2}\.\d{2,}\s?%|\bp\s*(?:-?\s*values?)?\s*[=:]\s*0?\.(?!000)\d{4,}/gi, cellAny: /^[\d,]+\s*[([]\s*\d{2}\.\d{2,}\s*%?\s*[)\]]|^\d{2}\.\d{2,}\s*%$/ },
  { id: 'significant', group: 'stats', name: 'Significant, without a number', why: 'Say how large the difference or the association was: the estimate with its confidence interval and p-value.', refs: ['assel2019', 'icmje2026'], in: FOUND, re: /\b(?:statistically )?significant(?:ly)?\b/gi, not: /\*\s*(statistically )?significant|\b(clinical\w*|practical\w*|public health|considered|tested|significant (other|proportion|number|burden|role|challenge|gap|public))\b/i, bare: true },
  { id: 'trend', group: 'stats', name: 'A trend towards significance', why: 'A p-value just above 0.05 is not a trend and does not approach anything. Give the estimate and its interval.', refs: ['assel2019'], in: OWN, re: /\btrend(?:s|ing|ed)? (?:towards?|to) (?:being )?(?:statistical(?:ly)? )?significan\w+|\b(?:approach(?:es|ed|ing)?|near(?:ly|ed|ing)?|borderline|marginal(?:ly)?|almost|close to|(?:on the )?verge of) (?:being )?(?:statistical(?:ly)? )?significan\w+/gi },
  { id: 'no-difference', group: 'stats', name: 'No difference, from a test that found none', why: 'A large p-value does not show that there is no difference. Write that the study found no evidence of one, and give the interval.', refs: ['altmanAbsence', 'assel2019'], in: OWN, re: new RegExp(NONE.source, 'gi'), not: /significan|evidence|statistic|clear|consistent|data|information|studies/i, large: true },
  { id: 'odds', group: 'stats', name: 'An odds ratio read as a risk', why: 'Write "times the odds". The odds ratio lies further from 1 than the risk ratio, and much further when the outcome is common.', refs: ['davies1998'], in: OWN, re: /\b(?:times|fold|twice|thrice)\b[^.;,(]{0,40}?\b(?:likely|likelihood|risk|chances?|prone|probab\w+)\b/gi, and: /\b[Oo]dds ratios?\b|\b[acuAC]?ORs?\b/ },
  { id: 'multivariate', group: 'stats', name: 'Multivariate, for a model with one outcome', why: 'Multivariate means several outcomes at once. A model with one outcome and several predictors is multivariable.', refs: ['hidalgo2013'], in: null, re: /\bmultivariate (?:binary |binomial |multiple |adjusted )?(?:logistic|linear|cox|poisson|regressions?|analys[ie]s|models?|modelling|modeling)\b/gi, not: /multivariate (analysis of (co)?variance|normal|meta)|\bMANOVA\b/i },
  { id: 'correlation', group: 'words', name: 'Correlation, without a coefficient', why: 'Correlation is a statistical term for two measurements, with a coefficient. For categories, write "associated with".', refs: ['icmje2026'], in: OWN, re: /\bcorrelat(?:ed|ions?)\b|\bcorrelates? (?:with|well|closely|positively|negatively|directly|strongly)\b/gi, unless: /\b(pearson|spearman|kendall)\b|\bcorrelation coefficients?\b|\br\s*=\s*-?0?\.\d|\brho\b|\u03c1/i },
  { id: 'incidence', group: 'words', name: 'Incidence, from a cross-sectional study', why: 'Incidence counts new cases over a period. A cross-sectional study measures prevalence.', refs: [], in: ['title', 'results'], when: 'cross', re: /\bincidence\b/gi, not: /\bincidence (rate )?ratios?\b/i },
  { id: 'cause', group: 'words', name: 'Words of cause, in an observational study', why: 'Words such as effect, impact and leads to say that one thing caused the other. Keep to association, or state the causal question and what must hold for the answer.', refs: ['assel2019', 'hernan2018'], in: ['title', 'end'], when: 'observational', title: /\b(?:effects?|impacts?|influence) (?:of|on)\b/gi, re: /\b(?:(?:significant|strong|positive|negative|direct|major|considerable|important|profound|great) (?:effects?|impacts?|influence) (?:of|on)|(?:was|were|is|are) (?:[a-z]+ )?(?:influenced|caused) by|leads to|led to|results? in (?:an?|the|higher|lower|more|less|poor\w*|increased|reduced|decreased)|resulted in|prevents|reduces|improves|increases the risk)\b/gi, not: /\b(bias\w*|(over|under)estimat\w+|limitations?|generali[sz]\w+|should|needs?|needed|must|recommend\w*|aware\w*|counsel\w*|further|future|program\w*|polic(y|ies)|may|might|could|can)\b/i },
  { id: 'first', group: 'words', name: 'A claim to be the first', why: 'Editors ask authors not to claim priority. Say what the study adds, or give the search that found nothing earlier.', refs: ['icmje2026'], in: ['abstract', 'discussion', 'text'], re: /\b(?:the|our|its|a) (?:very )?first (?:of its kind|(?:[a-z-]+ ){0,3}?(?:study|report|trial|attempt|investigation|survey|review|research|analysis) (?:to|of|from|in|that|on)\b)|\bfor the first time\b|\bto (?:the best of )?(?:our|the authors'?) knowledge\b|\bno (?:previous|prior|earlier) (?:[a-z-]+ )?stud(?:y|ies) (?:has|have|had)\b/gi, keep: (m, f) => !/first time/i.test(m) || /\b(we|our|(this|the present|the current) (study|review|survey|analysis|paper|work|report))\b/i.test(f) },
  { id: 'gender', group: 'words', name: 'Gender, for male and female', why: 'Use sex for the biological category, and gender for identity and social role. Say how it was asked.', refs: ['sager', 'icmje2026'], in: ['abstract', 'methods', 'results', 'text'], re: /\bgenders?\b/gi, whole: /\b(male|female)s?\b/i, unless: /\b(gender identity|transgender|gender-?(?:based|related) violence|gender norms?|gender roles?)\b/i, cell: /^gender\b/i },
];
const tableName = (t, k) => /^\s*(?:supplementary )?table\s+(?:no\.?\s*)?\S+/i.exec(t.title)?.[0].trim().replace(/[.:]$/, '') || `Pasted table ${k + 1}`;
const PCOL = /^\s*[*]?\s*p\b(?!\s*(to|for) )|\bp\s*[- ]?\s*value/i;

function rules(draft, tables, design) {
  const all = walk(draft), whole = draft.paras.map((p) => even(p.text)).join('\n'), title = draft.title ? [{ s: draft.title, f: even(draft.title), part: 'title', place: 'Title' }] : [];
  return RULES.flatMap((R) => {
    if (R.when && !design[R.when]) return [];
    if (R.unless?.test(whole) || (R.whole && !R.whole.test(whole + tables.map((t) => t.rows.flat().join(' ')).join(' ')))) return [];
    const hits = []; let n = 0;
    const add = (h, more = 1) => { n += more; if (hits.length < MOST) hits.push(h); };
    for (const x of [...title, ...all]) {
      if (x.caption || (R.in ? !(R.in.includes(x.part) || (R.in.includes('end') && x.end)) : x.part === 'title')) continue;
      if (R.not?.test(x.f) || (R.and && !R.and.test(x.f))) continue;
      if (R.bare && /\d/.test(x.f.replace(NAMED, ''))) continue;
      const found = [...x.f.matchAll(x.part === 'title' && R.title ? R.title : R.re)].filter((m) => !R.keep || R.keep(m[0], x.f));
      if (!found.length) continue;
      if (R.large) { const m = new RegExp(`${PVAL}(=|>|:)\\s*(0?\\.\\d+)`, 'i').exec(x.f); if (!(m && (m[1] === '>' ? Number(m[2]) >= 0.05 : Number(m[2]) > 0.05)) && !x.end) continue; }
      // One excerpt for a sentence. Values are counted one by one, words by the sentence.
      add({ ...excerpt(x.s, found[0]), place: x.place }, R.each ? found.length : 1);
    }
    tables.forEach((t, k) => {
      const place = tableName(t, k), cols = R.cell && R.id !== 'gender' ? t.rows[0].map((c, j) => (PCOL.test(c) || PCOL.test(t.rows[1]?.[j] || '') ? j : -1)).filter((j) => j >= 0) : [0];
      for (const r of t.rows) {
        if (R.cell) for (const j of cols) if (R.cell.test(even(r[j] || ''))) add({ place: `${place}${r[0] && j ? `, ${r[0].slice(0, 60)}` : ''}`, before: '', match: r[j], after: '' });
        if (R.cellAny) r.forEach((c, j) => { if (j && R.cellAny.test(even(c))) add({ place: `${place}${r[0] ? `, ${r[0].slice(0, 60)}` : ''}`, before: '', match: c, after: '' }); });
      }
    });
    return n >= (R.least || 1) ? [{ id: R.id, group: R.group, name: R.name, why: R.why, refs: R.refs, n, hits }] : [];
  });
}

/** The plus-minus sign: what it stands for, and the form that journals ask for. */
function plusMinus(draft, tables, raw) {
  const VALUE = /[\d.,]*\d\s*%?\s*\(?\u00b1\s*(?!1\.96)[\d.,]*\d%?|\b[Mm]ean\s*\(?\u00b1\s*(?:SD|SE|S\.D|S\.E|standard)\w*/g, all = [];
  let n = 0;
  for (const p of draft.paras) for (const s of sentences(p.text)) if (/\b(mean|average|SDs?|SEM|standard deviations?)\b/i.test(s)) { const found = [...s.matchAll(VALUE)]; n += found.length; if (found.length) all.push({ ...excerpt(s, found[0]), place: placeOf(p) }); }
  tables.forEach((t, k) => { for (const r of t.rows) r.forEach((c, j) => { if (j && /\d\s*\(?\u00b1\s*\d/.test(c)) { n += 1; all.push({ place: `${tableName(t, k)}${r[0] ? `, ${r[0].slice(0, 60)}` : ''}`, before: '', match: c, after: '' }); } }); });
  if (!all.length) return [];
  const told = /\b(SDs?|S\.D\.?|standard deviations?|SEM?|S\.E\.?|standard errors?)\b/.test(raw), hits = all.slice(0, MOST);
  return [{ id: 'plus-minus', group: 'stats', name: told ? 'Mean \u00b1 SD' : '\u00b1, without saying what follows it', why: told ? 'The sign can stand for a standard deviation, a standard error or an interval. The SAMPL guidelines ask for mean (SD) instead.' : 'Say whether it is the standard deviation or the standard error; the two mean different things. The SAMPL guidelines ask for mean (SD).', refs: ['sampl', 'leucuta2015', 'altmanSDSE'], n, hits }];
}

/* -------------------------------------------------------- abbreviations --- */

const ABBR = /(?:^|[^A-Za-z0-9])([a-z]?[A-Z][A-Za-z]*[A-Z0-9][A-Za-z0-9]*(?:-(?:\d+|[A-Z]+))?)(?![A-Za-z])/g;
/** Units, names and degrees that are not spelt out. */
const PLAIN = new Set('TABLE TABLES FIGURE FIGURES METHOD METHODS RESULTS CONCLUSION CONCLUSIONS BACKGROUND OBJECTIVE OBJECTIVES INTRODUCTION DISCUSSION ABSTRACT NOTE TOTAL YES NO ALL GRADE GRADEPRO ROBINS ROB ROB2 TRIPOD PROBAST AMSTAR QUADAS SPIRIT CARE ARRIVE COREQ SRQR SQUIRE MOOSE STARD REDCAP NVIVO MAXQDA ATLAS EPI INFO EPIINFO MEDCALC JAMOVI JASP GLOBOCAN IGG IGM IGA IGE ABO AB RH IU CHATGPT OPENAI GPT SARS COV MERS DNA RNA HIV AIDS COVID COVID-19 SARS-COV-2 USA US UK UN EU WHO UNICEF UNESCO UNAIDS SPSS SAS STATA IBM ID IQ TV PDF SMS OK PH MBBS MD MS PHD MPH DNB DM MCH BSC MSC DR NOT AND OR THE STROBE CONSORT PRISMA CASP PICO MEDLINE EMBASE CINAHL PUBMED PROSPERO CTRI GPS QR CD4 CD8 CD I II III IV V VI VII VIII IX X XI XII AM PM AD BC NCT ISBN DOI URL INC LTD NY CA NC LTD'.split(' '));
const isAbbr = (t) => { const caps = (t.match(/[A-Z]/g) || []).length, size = t.replace(/[^A-Za-z0-9]/g, '').length, digits = (t.match(/\d/g) || []).length; return caps >= 2 && (caps + digits) / size >= 0.5 && size <= 10 && !PLAIN.has(t.toUpperCase()) && !PLAIN.has(t.toUpperCase().replace(/-.*$/, '')); };
/** Without a plural s and without the number of a round or version: NFHS-5, HDRS-17. */
const one = (t) => t.replace(/([A-Z])s$/, '$1').replace(/^([A-Za-z]{3,})-\d+$/, '$1');
/** A caption, or a line under a table that begins as one. */
const isCaption = (p) => /^(supplementary )?(table|fig)/i.test(p.sub) && p.text.startsWith(p.sub);
const initials = (words) => words.map((w) => w[0]?.toLowerCase() || '').join('');
const within = (letters, t) => { let k = 0; for (const c of t) if (c === letters[k]) k += 1; return k === letters.length; };
/** Whether the words before a bracket can be the long form of the abbreviation in it: by their first letters, or by one word that holds its letters in order (tuberculosis, TB). */
function longForm(before, ab) {
  const words = before.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), a = ab.toLowerCase().replace(/[^a-z]/g, ''), near = words.slice(-(a.length + 4)), last = near.slice(-2);
  const first = near.findIndex((w) => w[0] === a[0]), got = first < 0 ? 0 : near.filter((w) => a.includes(w[0])).length;
  return (got >= Math.min(2, a.length) && (a.length < 3 || got >= Math.ceil(a.length / 2))) || last.some((w) => w.length > a.length + 2 && w[0] === a[0] && within(a, w));
}
/** The words after "BMI:" or "BMI =" as its long form: their first letters give it, in order. */
function expands(after, ab) {
  const a = ab.toLowerCase().replace(/[^a-z]/g, ''), i = initials(after.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).slice(0, a.length + 3));
  let k = 0; for (const c of i) if (c === a[k]) k += 1;
  return i[0] === a[0] && k >= Math.min(2, a.length);
}
/** Initials of the authors who screened the records: "two reviewers (PA and RK)". */
function authorsIn(texts) {
  const out = new Set();
  for (const t of texts) for (const m of even(t).matchAll(/\b(?:authors?|reviewers?|researchers?|investigators?|independently|screened by|extracted by|resolved by|arbitrated by|checked by|initials)\b[^.;]{0,60}?[([]?\b([A-Z]{2,4})\b((?:\s*(?:[,;/]|and|&|or)\s*(?:and\s+)?[A-Z]{2,4}\b)*)/g)) if (m[2] || /^[)\]]/.test(even(t).slice(m.index + m[0].length))) for (const k of `${m[1]} ${m[2]}`.match(/[A-Z]{2,4}/g)) out.add(k);
  return out;
}
/** The abbreviations of a stretch of text: how often each is used, and how often it is spelt out. */
function abbreviations(texts, names = new Set()) {
  const seen = new Map(), get = (k) => { if (!seen.has(k)) seen.set(k, { uses: 0, defs: 0, brackets: 0 }); return seen.get(k); };
  for (const t of texts) {
    const f = even(t);
    for (const m of f.matchAll(ABBR)) {
      const k = one(m[1]); if (!isAbbr(k) || names.has(k)) continue;
      const at = m.index + m[0].indexOf(m[1]), left = f.slice(0, at), right = f.slice(at + m[1].length), x = get(k);
      const open = Math.max(left.lastIndexOf('('), left.lastIndexOf('[')), inside = open >= 0 && /[)\]]/.exec(right) ? left.slice(open + 1) + m[1] + right.slice(0, /[)\]]/.exec(right).index) : '';
      // "(BMI)", "(BMI; kg/m2)", "(95% CI)", "(hereafter ASHA)"; not "(AOR 2.14, 95% CI ...)", which is a use
      const lead = inside.split(/[;,=:]/)[0].replace(/^\s*9[059]\s*% ?/, '').replace(/hence\w+|here\w+/g, ''), inBracket = inside && inside.length < 60 && !/[)\]]/.test(left.slice(open)) && lead.includes(m[1]) && !/\b[a-z]{5,}\b/.test(lead) && !/\d/.test(lead.replace(m[1], '')) && longForm(left.slice(0, open), k);
      const after = /^\s*[([]\s*([A-Za-z][^()[\]]{4,90})[)\]]/.exec(right), opened = after && !/\d/.test(after[1]) && after[1].split(/\s+/).length >= 2 && longForm(`${after[1]} `, k);
      const listed = /^\s*(?:=|:|-|,)\s*([A-Za-z][^;.()]{3,90})/.exec(right), inList = listed && (/^\s*[=:]/.test(right) || /\babbreviations?\b/i.test(f.slice(0, 200))) && expands(listed[1], k);
      if (inBracket || opened) { x.defs += 1; x.brackets += 1; } else if (inList) x.defs += 1; else x.uses += 1;
    }
  }
  return seen;
}
function abbreviationPoints(draft, tables) {
  const body = draft.paras.filter((p) => !['abstract', 'other'].includes(p.part) && !isCaption(p)).map((p) => p.text), note = draft.paras.filter((p) => /\babbreviations?\b/i.test(p.sub) || /^abbreviations?\b/i.test(p.text)).map((p) => `Abbreviations: ${p.text}`), out = [];
  const names = authorsIn(body), inText = abbreviations([...body, ...note], names), inTitle = abbreviations([draft.title]), inAbs = abbreviations(draft.paras.filter((p) => p.part === 'abstract').map((p) => p.text), names);
  for (const [k, x] of abbreviations([...tables.flatMap((t) => t.rows.map((r) => r.join('; '))), ...draft.paras.filter(isCaption).map((p) => p.text)])) if (inText.has(k)) inText.get(k).seen = x.uses;
  const point = (id, name, why, list) => { if (list.length) out.push({ id, group: 'form', name, why, refs: ['icmje2026'], n: list.length, list }); };
  if (!body.length) return out;
  const text = [...inText].sort((a, b) => b[1].uses - a[1].uses);
  point('ab-title', 'Abbreviations in the title', 'Spell them out: the title is read alone, in search results and reference lists.', [...inTitle.keys()].filter((k) => !/-\d+$/.test(k)));
  point('ab-none', 'Abbreviations that the text does not spell out', 'Give the full term at first use, with the abbreviation in brackets. The abstract stands alone, so the main text needs it again.', text.filter(([, x]) => !x.defs).map(([k, x]) => `${k}${x.uses > 1 ? ` (used ${count(x.uses)} times)` : ''}${inAbs.get(k)?.defs ? ', spelt out only in the abstract' : ''}`));
  point('ab-twice', 'Abbreviations spelt out more than once', 'Once in the main text is enough; after that, use the abbreviation.', text.filter(([, x]) => x.brackets > 1).map(([k, x]) => `${k} (${count(x.brackets)} times)`));
  point('ab-idle', 'Abbreviations that are hardly used', 'An abbreviation used once or never after it is spelt out only slows the reader. Write the full term.', text.filter(([, x]) => x.defs && x.uses < 2 && !x.seen).map(([k]) => k));
  return out;
}

/* ------------------------------------- order of tables and references --- */

const numbers = (s) => s.replace(/\s+/g, '').split(/,|and|&/).filter(Boolean).flatMap((x) => { const m = /^(\d+)[a-z]?-(\d+)[a-z]?$/i.exec(x); return m && Number(m[2]) >= Number(m[1]) && m[2] - m[1] < 60 ? Array.from({ length: m[2] - m[1] + 1 }, (_, i) => Number(m[1]) + i) : [Number.parseInt(x, 10)]; }).filter((v) => v > 0);
const inOrder = (list) => { const first = [...new Set(list)], late = []; let top = 0; for (const v of first) { if (v < top) late.push(v); top = Math.max(top, v); } return { first, late }; };

function orderPoints(draft, raw, tables) {
  const out = [], put = (id, name, why, list, refs = ['icmje2026']) => { if (list.length) out.push({ id, group: 'form', name, why, refs, n: list.length, list }); };
  const lines = raw.replace(/\r\n?/g, '\n').split('\n'), size = {};
  /* "Table 2. Outcomes" and "Table 2 Outcomes" are captions; "Table 2 and Table 3 show" and "Fig 2 outlines" are sentences. */
  const captionOf = (l, word) => new RegExp(`^\\s*${word}\\s*\\d+[a-zA-Z]?\\s*([.:|-]|\\s["(]?[A-Z])`).test(l) && !/^\S+\s*\S+\s+(and\s|&|[a-z]+s\s)/.test(l.trim());
  for (const [kind, word, plural] of [['table', '(?:Table|TABLE|table)', 'Tables'], ['figure', '(?:Fig(?:ure|\\.)?|FIG(?:URE|\\.)?|figure)', 'Figures']]) {
    const captions = [...new Set(lines.filter((l) => captionOf(even(l), word)).map((l) => Number(/\d+/.exec(l)[0])))].sort((a, b) => a - b), said = [];
    for (const p of draft.paras) { const f = even(p.text); if (captionOf(f, word)) continue; for (const m of f.matchAll(new RegExp(`(supplementary |online |additional |appendix |annexure )?\\b${kind === 'table' ? 'tables?' : 'fig(?:ure)?s?\\.?'}\\s*(\\d+[a-z]?(?:\\s*(?:,|and|&|-|to)\\s*\\d+[a-z]?(?![\\d.%]))*)`, 'gi'))) if (!m[1]) said.push(...numbers(m[2].replace(/\bto\b/g, '-'))); }
    const { first, late } = inOrder(said);
    size[kind] = captions.length || new Set(said).size;
    if (late.length) put(`${kind}-order`, `${plural} not mentioned in order`, `Number them by first mention. In the text they come as ${andList(first.map(String))}.`, late.map((v) => `${plural.slice(0, -1)} ${v}`));
    if (said.length || captions.length) put(`${kind}-silent`, `${plural} not mentioned in the text`, `The text should send the reader to each ${kind}.`, captions.filter((v) => !said.includes(v)).map((v) => `${plural.slice(0, -1)} ${v}`));
    if (captions.length > 1) put(`${kind}-missing`, `${plural} mentioned, without a caption here`, 'Either the caption was not pasted, or the number is wrong.', [...new Set(said)].filter((v) => !captions.includes(v)).sort((a, b) => a - b).map((v) => `${plural.slice(0, -1)} ${v}`));
  }
  if (!size.table) size.table = tables.length;
  /* References by number in square brackets, as in "[3,5-7]"; "12 [10-15]" is a range. */
  const cited = [], aside = new Set(), read = (t, take) => { const f = even(t).replace(/\[(\d[\d\s,;-]*)(?=\[)/g, '[$1]').replace(/\]\]+/g, ']'); for (const m of f.matchAll(/\[\s*(\d{1,3}(?:(?:\s*[-,;]\s*|\s+)\d{1,3})*)\s*\]/g)) if (!(/[-,;]/.test(m[1]) && /\d\s*(%|[a-z]{1,8})?\s*$/i.test(f.slice(0, m.index)) && /\b(median|IQR|inter-?quartile|quartiles?|range|aged?)\b/i.test(f.slice(Math.max(0, m.index - 200), m.index + 60)))) take(numbers(m[1].replace(/;|(\d)\s+(?=\d)/g, '$1,'))); };
  for (const p of draft.paras) read(p.text, (v) => (isCaption(p) ? v.forEach((x) => aside.add(x)) : cited.push(...v)));
  for (const t of tables) for (const r of t.rows) for (const c of r) read(c, (v) => v.forEach((x) => aside.add(x)));
  const at = lines.findIndex((l) => /^\s*(\d+\.?\s*)?(references|bibliography)\s*:?\s*$/i.test(l)), rest = at < 0 ? [] : lines.slice(at + 1).filter((l) => l.trim());
  const nos = rest.map((l) => Number(/^\s*\[?(\d{1,3})[\].)\t]/.exec(l)?.[1])).filter((v) => v > 0), listed = nos.length > 2 && Math.max(...nos) <= nos.length + 3 ? Math.max(...nos) : rest.filter((l) => l.length > 40 && /\b(19|20)\d\d\b/.test(l)).length;
  size.references = listed || (cited.length > 2 ? Math.max(...cited) : 0);
  if (cited.length > 2) {
    const late = inOrder(cited).late.filter((v) => !aside.has(v)), top = Math.max(...cited), used = new Set([...cited, ...aside]), missing = Array.from({ length: Math.max(top, listed) }, (_, i) => i + 1).filter((v) => !used.has(v));
    put('ref-order', 'References not cited in order', 'Journals that number references want them in the order of first mention. These come after a higher number.', late.map((v) => `[${v}]`));
    if (missing.length <= 0.4 * top) put('ref-silent', 'References never cited', 'Each reference in the list must be cited in the text.', missing.map((v) => `[${v}]`));
    if (listed && top > listed) put('ref-beyond', 'Citations beyond the list', `The list has ${count(listed)} references.`, [...used].filter((v) => v > listed).map((v) => `[${v}]`));
  }
  return { points: out, size };
}

/* ------------------------------------------------------------- spelling --- */

/** Words with two meanings or no settled difference: left alone. */
const EITHER = new Set('practice practise practises practised license licence licenses analog analogs analogue analogues catalog catalogue defense defence gray grey fetus fetal foetus foetal fetuses foetuses leukocyte leukocytes leucocyte leucocytes sulfur sulphur mold mould molds moulds program programs'.split(' '));
function spellingPoints(draft) {
  const found = { british: new Map(), american: new Map(), ise: new Map(), ize: new Map() };
  for (const p of draft.paras) for (const s of [p.text]) {
    const f = even(s);
    for (const m of f.matchAll(/[A-Za-z]{4,}/g)) {
      const w = m[0].toLowerCase(), before = f.slice(Math.max(0, m.index - 12), m.index);
      if (/^[A-Z]/.test(m[0]) && !/(^|[.:?!]\s*)$/.test(before)) continue; // a name: Centers for Disease Control
      if (EITHER.has(w) && !(/^programs?$/.test(w) && /\b(health|national|control|immuni[sz]ation|training|education\w*|elimination|government) $/i.test(f.slice(Math.max(0, m.index - 30), m.index)))) continue;
      const x = /^programs?$/.test(w) ? { kind: 'american', other: w === 'program' ? 'programme' : 'programmes' } : /^(sulf|sulph|fet|foet|leuko|leuco)/.test(w) ? null : spellingOf(w);
      if (x) { const box = found[x.kind], y = box.get(w) || { n: 0, other: x.other }; y.n += 1; box.set(w, y); }
    }
  }
  const sum = (k) => [...found[k].values()].reduce((t, x) => t + x.n, 0), out = [];
  for (const [a, b, name, why] of [['british', 'american', 'British and American spelling mixed', (most) => `Most of the draft uses ${most === 'british' ? 'British' : 'American'} spelling. Keep to one, the one your journal asks for.`], ['ise', 'ize', '-ise and -ize mixed', (most) => `Most of the draft uses ${most === 'ise' ? '-ise' : '-ize'}. Both are in use in India and Britain; keep to one.`]]) {
    if (!found[a].size || !found[b].size) continue;
    const most = sum(a) >= sum(b) ? a : b, few = most === a ? b : a;
    out.push({ id: `spelling-${a}`, group: 'form', name, why: why(most), refs: [], n: sum(few), list: [...found[few]].sort((x, y) => y[1].n - x[1].n).map(([w, x]) => `${w}${x.n > 1 ? ` (${count(x.n)} times)` : ''}: ${x.other}`) });
  }
  return out;
}

/* --------------------------------------------------------------- length --- */

const wordsOf = (t) => t.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
function lengthOf(draft) {
  const text = (parts) => draft.paras.filter((p) => parts.includes(p.part) && !isCaption(p) && !/^key ?words\b/i.test(p.text)).reduce((t, p) => t + wordsOf(p.text), 0);
  return { title: wordsOf(draft.title), abstract: text(['abstract']), text: text(['introduction', 'methods', 'results', 'discussion', 'text']) };
}

/* ------------------------------------------------------------ the check --- */

/** The design, from the study plan ({ family, id }) or from the words of the draft. */
function designOf(draft, plan) {
  const t = even([draft.title, ...draft.paras.filter((p) => ['abstract', 'methods', 'text'].includes(p.part)).map((p) => p.text)].join('\n')), says = (re) => re.test(t);
  if (plan?.id) return { cross: ['cross-sectional', 'survey'].includes(plan.id), observational: ['analytical', 'descriptive'].includes(plan.family), from: 'plan' };
  const trial = says(/\b(randomi[sz]ed|quasi-?experimental|clinical trial|intervention(al)? (study|group|arm)|systematic review|meta-?analysis)\b/i), cross = says(/\bcross[- ]sectional\b/i), other = says(/\b(cohort|case[- ]control|longitudinal|person-?years)\b/i);
  return { cross: cross && !other && !trial, observational: (cross || other || says(/\bobservational\b/i)) && !trial, from: cross || other || trial ? 'text' : null };
}

/** Look through a draft pasted as text: { draft, points, length, design }. `plan` is the design in the study plan, if there is one. */
export function checkStyle(raw, plan) {
  const text = String(raw ?? ''), draft = readDraft(text), tables = tablesIn(text), design = designOf(draft, plan), order = orderPoints(draft, text, tables);
  const points = [...rules(draft, tables, design), ...plusMinus(draft, tables, text), ...abbreviationPoints(draft, tables), ...order.points, ...spellingPoints(draft)];
  return { draft, design, points: GROUPS.flatMap(([g]) => points.filter((p) => p.group === g)), length: { ...lengthOf(draft), ...order.size } };
}

/* --------------------------------------------------- the list for Word --- */

const where = (x) => [x.at.place, ...x.also].join('; ');
/** The points as blocks for the Word file, for the author or for the student. `numbers` and `style` are the results of the two checks. */
export function draftBlocks(numbers, style, { over = [] } = {}) {
  const pick = (...v) => numbers.items.filter((x) => v.includes(x.verdict)), table = (items) => ({ kind: 'table', columns: ['Where', 'In the draft', 'The point'], widths: [1.6, 3.2, 3.2], small: true, rows: items.map((x) => [where(x), `${x.at.before}${x.at.match}${x.at.after}`.trim(), x.text]) });
  const wrong = pick('differs'), look = pick('look'), round = pick('round'), out = [{ kind: 'title', text: 'Points to Correct in the Draft' }, { kind: 'p', text: `Title of the draft: ${numbers.draft.title || '[INSERT: title]'}`, bold: true }, { kind: 'p', text: 'Read each point beside the draft. The check compares what is printed; it cannot tell which of two numbers is wrong, and it can misread a sentence.' }];
  for (const [name, items] of [['Numbers That Do Not Agree', wrong], ['Numbers to Look at Again', look], ['Last Digit Off', round]]) if (items.length) out.push({ kind: 'h1', text: name }, table(items));
  for (const [g, name] of [['stats', 'Statistics'], ['words', 'Wording'], ['form', 'Abbreviations, Order and Spelling']]) {
    const points = style.points.filter((p) => p.group === g);
    if (!points.length) continue;
    out.push({ kind: 'h1', text: name });
    for (const p of points) out.push({ kind: 'h2', text: `${p.name} (${count(p.n)})` }, { kind: 'p', text: p.why }, ...(p.list ? [{ kind: 'p', text: `${p.list.slice(0, 40).join('; ')}${p.list.length > 40 ? `; and ${count(p.list.length - 40)} more` : ''}.` }] : p.hits.map((h) => ({ kind: 'bullet', text: `${h.place}: ${`${h.before}${h.match}${h.after}`.trim()}` }))));
  }
  if (over.length) out.push({ kind: 'h1', text: 'Length' }, ...over.map((t) => ({ kind: 'bullet', text: t })));
  return out;
}
