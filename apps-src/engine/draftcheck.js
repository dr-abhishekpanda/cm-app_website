/* Check a pasted draft against a reporting guideline by its words: for each entry of the checklist, the
 * sentence that seems to report it and where it stands, or nothing if no such words were found. The
 * match shows where to look; it cannot judge whether an entry is reported well. Nothing is stored. */
import { entriesOf } from './reporting.js';

/* --------------------------------------------------- reading a draft --- */

const PARTS = [
  ['abstract', /^(structured )?(abstract|summary)$/],
  ['introduction', /^(introduction|background|background and (objectives?|rationale)|rationale)$/],
  ['methods', /^((materials?|patients?|subjects?|participants?) (and|&) methods?|methods? (and|&) materials?|methods?|methodology)$/],
  ['results', /^(results?|findings|observations?|results? and (analysis|discussion))$/],
  ['discussion', /^(discussions?|conclusions?|discussion and conclusions?|(strengths? and )?limitations?( of (the|this|our)( present)? study)?|recommendations?)$/],
  ['other', /^(funding|financial (support|disclosure)s?|financial support and sponsorship|sources? of (funding|support)|conflicts? of interests?|competing interests?|declarations?|acknowledge?ments?|authors?'? contributions?|contributors|data (availability|sharing)( statement)?|availability of data.*|trial registration|registration|ethic(s|al).*)$/],
  ['end', /^(references|bibliography|appendi(x|ces)|supplementary (material|information|data)s?|supporting information)$/],
];
export const PART_NAME = { title: 'Title', abstract: 'Abstract', introduction: 'Introduction', methods: 'Methods', results: 'Results', discussion: 'Discussion', other: 'Other information', text: 'Text' };

/** A heading's words: no numbering, no closing mark, lower case. */
const plain = (line) => line.replace(/^\s*(\d+(\.\d+)*[.)]?|[ivx]+[.)])\s+/i, '').replace(/[\s:.]+$/, '').replace(/\s+/g, ' ').trim().toLowerCase().replace(/\u2019/g, "'");
const partOf = (line) => { const t = plain(line); return t.length < 60 ? PARTS.find(([, re]) => re.test(t))?.[0] || null : null; };

/** The same text for matching, letter for letter: long dashes, no-break spaces and curly quotes made plain. */
export const even = (t) => t.replace(/[\u2010-\u2014\u2212]/g, '-').replace(/[\u00a0\u2009\u202f]/g, ' ').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');
/** Words whose full stop does not end a sentence, and initials ("S. typhi"); a unit ("12 g.") does end one. */
const SHORT = /\b(?:e\.g|i\.e|et al|vs|fig|figs|dr|no|nos|approx|viz|cf|ca|st|vol|ref|refs|reg|eq|inc|ltd|resp|dept|govt)\.$/i, INITIAL = /\b[A-Z]\.$/;
/** The sentences of a paragraph. */
export function sentences(text) {
  const out = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (!'.?!'.includes(text[i])) continue;
    let j = i + 1;
    while (j < text.length && ')]"\u201d\''.includes(text[j])) j += 1;
    const rest = text.slice(j, j + 3);
    if (j < text.length && !/^\s+["(\u201c[]?[A-Z0-9]/.test(rest)) continue;
    if (text[i] === '.') { const end = text.slice(Math.max(start, i - 8), i + 1); if (SHORT.test(end) || INITIAL.test(end)) continue; }
    const s = text.slice(start, j).trim();
    if (s) out.push(s);
    start = j;
  }
  const tail = text.slice(start).trim();
  if (tail) out.push(tail);
  return out;
}

/* Headings that belong to a section even when the draft does not name the section itself. */
const METHOD_HEAD = /^(study (design|setting|site|area|period|population|participants|selection|type)\b.*|(source|target) population|search strateg(y|ies).*|(inclusion|exclusion|eligibility|selection)\b.*criteria.*|data (collection|extraction|sources?|analys[ei]s|synthesis|management)\b.*|sampl(e|ing)\b.*|statistical (analys[ei]s|methods?).*|setting|participants|variables|outcome measures?)$/;
const CAPTION = /^(supplementary )?(table|figure|fig\.?)\s*(s?\d+|[ivx]+)\b/i;
/** A short line that names what follows: no numbers, no closing mark. */
const isSubhead = (line) => {
  const t = line.replace(/^\s*\d+(\.\d+)*[.)]?\s+/, '').replace(/:$/, '');
  return t.length > 2 && t.length < 80 && t.split(' ').length <= 11 && /^[A-Z]/.test(t) && !/[.?!;,]$/.test(t) && !/[\d%=<>\u00b1]/.test(t);
};
/** An answer under a heading such as Funding, often without a full stop: "Nil", "None declared". */
const isAnswer = (line) => /^(nil|none|no|not|n\/?a|self)\b/i.test(line);
/** "Study period: The study was conducted..." gives "Study period". */
const inlineHead = (line) => { const m = /^([A-Z][A-Za-z ,/&-]{2,48}?):\s+\S/.exec(line); return m && m[1].split(' ').length <= 6 ? m[1] : ''; };

/**
 * Where the paper itself begins. A structured abstract has headings of its own, so the introduction,
 * the methods or the results come twice: the first round is the abstract. Without a second round the
 * abstract ends at the first heading, and 0 is returned.
 */
function paperStart(heads, abs) {
  const seen = {};
  for (let i = abs + 1; i < heads.length; i++) {
    const h = heads[i];
    if (!['introduction', 'methods', 'results', 'discussion'].includes(h)) continue;
    const others = Object.keys(seen).filter((k) => k !== h && seen[k] > seen[h]);
    if (h !== 'discussion' && seen[h] !== undefined && others.length) return i;
    seen[h] = i;
  }
  return 0;
}

/**
 * A draft pasted as text, line by line: { title, paras: [{ part, sub, n, text }], parts: [names found],
 * words }. A line that is only the name of a section starts it; a short line without numbers is a
 * subheading; rows of tables (cells between tabs) are left out and captions kept; so is everything
 * after the references.
 */
export function readDraft(text) {
  const raw = String(text ?? '').replace(/\r\n?/g, '\n').split('\n').filter((l) => l.trim() && !/\S\t+\S/.test(l));
  const lines = raw.map((l) => l.replace(/\s+/g, ' ').trim()), heads = lines.map(partOf);
  const abs = heads.indexOf('abstract'), paras = [], count = {};
  let start = paperStart(heads, abs), part = null, sub = '', title = '', words = 0;
  const headed = heads.some((h, i) => h === 'introduction' && i > abs && i >= start); // the introduction has its heading
  let inAbs = 0, ending = false, closed = false; // words of the abstract so far; its conclusion is next; it has ended
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i], t = plain(line), size = line.split(' ').length;
    let first = i > abs && i < start; // still in the first round of headings, which is the abstract's
    if (first && (heads[i] || isSubhead(line))) { ending = ending || /conclusion|interpretation/.test(t); continue; }
    let h = heads[i];
    if (h === 'other' && part === 'methods' && /^ethic/.test(t)) h = null; // "Ethical considerations" in the methods
    if (h === 'end') { if (paras.length) break; continue; }
    if (h) { part = h; sub = h === 'other' || (h === 'discussion' && !/^discussion/.test(t)) ? line.replace(/[:.]$/, '') : ''; continue; }
    if (!part && !title && size <= 45 && !paras.length && sentences(line).length === 1) { title = line; continue; }
    const reply = part === 'other' && (isAnswer(line) || (heads[i - 1] === 'other' && !/^declaration/.test(plain(lines[i - 1]))));
    if (isSubhead(line) && !reply) {
      if (METHOD_HEAD.test(t) && [null, 'abstract', 'introduction'].includes(part)) part = 'methods';
      if (part && part !== 'abstract') sub = line.replace(/[:.]$/, '');
      if (part) continue;
    }
    // An introduction without a heading follows the abstract's conclusion, or an abstract that has run its length.
    if (!headed && (first || part === 'abstract') && inAbs && !inlineHead(line) && (closed || inAbs + size > 400)) { part = 'introduction'; first = false; start = i; }
    const p = first ? 'abstract' : part || 'text', cap = CAPTION.exec(line);
    if (p === 'abstract') { inAbs += size; closed = closed || ending || /\b(conclusions?|interpretation)\s*:/i.test(line); }
    count[p] = (count[p] || 0) + 1;
    words += size;
    paras.push({ part: p, sub: p === 'abstract' ? '' : cap ? cap[0].trim() : inlineHead(line) || sub, n: count[p], text: line });
  }
  return { title, paras, parts: [...new Set(paras.map((x) => x.part))], words };
}

/** Where a paragraph stands: "Methods, Sample size" or "Results, paragraph 2". */
export const placeOf = (p) => (p.part === 'title' ? 'Title' : p.part === 'abstract' ? 'Abstract' : p.sub ? (p.part === 'other' ? p.sub : `${PART_NAME[p.part]}, ${p.sub}`) : p.part === 'other' ? 'Other information' : p.part === 'text' ? `Paragraph ${p.n}` : `${PART_NAME[p.part]}, paragraph ${p.n}`);

/* ------------------------------------------------- words to look for --- */

/* For each entry: `in`, the sections where it belongs, in the order to look; `re`, words that point to
 * it well; `weak`, words tried only if `re` finds nothing, in a sentence or a subheading; `head`, a
 * subheading that settles it, tried first; `and`, words the sentence must also hold; `not`, words that
 * rule a sentence out; `last`, to take the last such sentence, not the first. Entries that differ
 * between variants of a guideline hold one of these for each variant. */
const T = 'title', A = 'abstract', I = 'introduction', M = 'methods', R = 'results', D = 'discussion', O = 'other';
const ALL = [O, M, D, R, I, A];
/** Up to n characters of the same sentence; a decimal point does not end it. */
const G = (n) => `(?:[^.]|\\.\\d){0,${n}}`;
const NUM = '\\d[\\d,]*(?:\\.\\d+)?';
const YEAR = /\b(19|20)\d\d\b/;
const rx = (...parts) => new RegExp(parts.join(''), 'i');
const FUNDS = { in: ALL, head: /\b(fund(s|ing)?|financial|support)\b/i, re: /\b(funded by|(no|any|specific|external|extramural) funding|funding (was|for this|sources?|agency|body|statement)|receiv(e|ed) (\w+ ){0,3}(funding|funds|grants?|financial)|grants? (from|number|no\b)|financial(ly)? support(ed)?|financial assistance|sources? of (support|funding)|sponsored by|self-?financed|supported by (a |the )?(\w+ ){0,4}(grant|fund\w*|council|ministry|foundation|department))\b/i };
const TOTEST = '(estimate|assess|determine|find( out)?|study|examine|evaluate|identify|compare|measure|explore|investigate|describe|analy[sz]e|know|test)';
const SOFTWARE = '\\b(SPSS|Stata|STATA|SAS|Epi ?Info|EpiInfo|R (version|software|statistical|studio|package)|RStudio|Jamovi|JASP)\\b';

const STROBE = {
  '1a': { in: [T, A], re: /\b(cohort|case[- ]control|cross[- ]sectional|longitudinal|follow-?up study)\b/i, weak: /\bsurvey\b/i },
  '1b': { in: [A], last: true, re: rx(`${NUM} ?%|\\b(OR|RR|HR|AOR|PR|CI)\\b${G(20)}\\d|\\b${NUM} (participants|patients|children|women|men|households|people|cases|subjects|adults)\\b`), weak: /\b(results?|findings|conclusions?|associated)\b/i },
  2: { in: [I], re: /\b(few (studies|data|reports)|no (study|studies|data|published)|little (is|was) known|(limited|inadequate|insufficient|scant) (data|evidence|information|literature|number)|scarc\w+|paucity|dearth|gaps?|inadequacy|not (been )?(well )?(studied|known|documented|understood)|lack of (data|evidence|information|studies|knowledge)|remains? (un\w+|poorly))\b/i, weak: /\b(burden|leading cause|public health (problem|concern|importance)|prevalence|however)\b/i },
  3: { in: [I, M, A], not: /\b(consent|explain\w*|informed)\b/i, re: rx(`\\b(aim(s|ed)?|objectives?|hypothes[ie][sz]\\w*|purpose) (of|was|were|is|to|that)\\b|\\bwe (sought|set out|aimed|planned|hypothesi[sz]ed)\\b|\\b(study|survey|research|review)\\b${G(60)}\\bto ${TOTEST}\\b`), weak: rx(`\\b(conducted|carried out|undertaken|undertook|done|performed)\\b${G(60)}\\bto ${TOTEST}\\b|\\b(aims?|objectives?)\\b`) },
  4: { in: [M, A], re: rx(`\\b(cohort|case[- ]control|cross[- ]sectional|longitudinal|prospective|retrospective)\\b${G(60)}\\b(study|survey|design|analysis)\\b`) },
  5: { in: [M], re: rx(`\\b(from|between|during|in|since|over|until)\\b${G(60)}\\b(19|20)\\d\\d\\b`), and: /\b(conducted|carried out|undertaken|performed|done|collected|collection|recruit\w*|enrol\w*|admitted|attend\w*|visit\w*|survey\w*|study|diagnosed|present(ed|ing)|follow-?(up|ed)|registered|baseline|included)\b/i, not: /\b(census|guidelines?|version|Corp|Inc|released|published|software|criteria)\b/i, weak: /\b((tertiary|quaternary) care|(district|teaching|sub-?district|medical college) hospital|(primary|community|urban) health cent(re|er)s?|study (site|setting)|located in)\b/i },
  '6a': { in: [M], re: /\b((inclusion|exclusion|eligibility|selection) criteria|eligible|were (excluded|recruited|enrolled|invited)|(simple |systematic |stratified |multi-?stage |cluster )?random(ly)? (sampl\w+|selected|chosen)|sampling (technique|method|frame|procedure)|consecutive(ly)?|cases (were|was) (defined|selected|identified)|controls (were|was))\b/i, weak: /\bwere (included|selected)\b/i },
  '6b': { in: [M], re: /\bmatch(ed|ing)\b/i, not: /\bunmatched\b/i },
  7: { in: [M], re: /\b((was|were|is|are) (defined|considered|classified|diagnosed) (as|if|by|when|according|using)|defined as|operational definitions?|dependent variables?|independent variables?|explanatory variables?|outcome (variables?|measures?|of interest)|(primary|main) outcomes?|(potential |possible |probable )?confounders?|case definition)\b/i, weak: /\b(cut-?offs?|categori[sz]ed (as|into)|criteria)\b/i, not: /\b(inclusion|exclusion) criteria|sample size\b/i },
  8: { in: [M], re: /\b(questionnaires?|interview schedule|schedule|proforma|performa|measured (using|with|by|to)|weighing|stadiometer|sphygmomanometer|h(a)?emoglobinometer|HemoCue|glucometer|case records?|medical records?|records (were|was) (reviewed|abstracted)|validated|calibrated|assay|ELISA|PCR|scale)\b/i, weak: /\b(interview(s|ed|ers?|ing)?|collected (using|by|through|from)|instruments?)\b/i, not: /\b(multi-?stage|sampling)\b/i },
  9: { in: [M], re: /\b(bias(es)?|blind(ed|ing)|trained|training (of|was|for)|calibrat\w+|standardi[sz]ed|pilot(ed|-tested| tested| study)?|pre-?test(ed|ing)?|cross-?check\w*|double (data )?entry|quality (control|assurance))\b/i, weak: /\b(supervis\w+|checked)\b/i, not: /\bstandardi[sz]ed (mean|beta|coefficient)/i },
  10: { in: [M], re: /\b(sample size|required sample|minimum sample|power (of|calculation)|\d+% power)\b/i, weak: /\b(absolute error|relative error|precision of|design effect)\b/i },
  11: { in: [M], re: /\b(categori[sz]ed (into|as|by)|grouped (into|as)|tertiles?|quartiles?|quintiles?|continuous (variables?|data)|quantitative (variables?|data)|normal(ly)? distribut\w+|log-?transform\w+|dichotomi[sz]ed|mean(s)?,? (and|with|\u00b1|\(?SD)|median(s)?,? (and|with|\(?IQR))/i },
  '12a': { in: [M], re: rx('\\b(regression|chi-?squared?|chi squared?|t-?tests?|ANOVA|Mann[- ]Whitney|Mantel|Fisher\\w*|univariate|bivariate|multivaria\\w+)\\b|\u03c7'), weak: new RegExp(`${SOFTWARE}|\\b([Oo]dds ratios?|[Pp]revalence ratios?|[Hh]azard ratios?)\\b`), not: /\bsample size\b/i },
  '12b': { in: [M], re: /\b(sub-?groups?|interactions?|effect modif\w+|stratified analys\w+|stratified by)\b/i, not: /\bsampl(e|ing)\b/i },
  '12c': { in: [M], re: /\b(missing|imput(ed|ation)|complete[- ]cases?|incomplete (records?|questionnaires?|forms?|data|information))\b/i },
  '12d': {
    'cross-sectional': { in: [M], re: /\b(sampling weights?|weight(ed|ing)|weights (were|was)|survey (weights?|design|commands?|package)|svy\w*|complex (survey|sampl\w+)|(account|adjust|correct|allow)\w* for (the )?(cluster\w*|sampling|complex|multi-?stage|survey|design)|cluster(ing)? effects?|multi-?level|mixed[- ]effects?|generali[sz]ed estimating|robust standard errors?)\b/i, not: /\b(sample size|weighing|body weight)\b/i },
    'case-control': { in: [M], re: /\b(conditional logistic|matched (analys\w+|pairs?|odds)|McNemar\w*)\b/i },
    cohort: { in: [M], re: /\b(loss(es)? to follow-?up|lost to follow-?up|censor\w+|attrition|drop-?outs?)\b/i, not: /\bsample size\b/i },
  },
  '12e': { in: [M], re: /\bsensitivity analys[ei]s\b/i },
  '13a': { in: [R], re: rx(`\\b(${NUM}|one|two|three|all)\\b${G(70)}\\b(eligible|approached|screened|enrolled|recruited|included in (the|this|our) (study|analysis)|consented|responded|participated|completed the|were (analy[sz]ed|surveyed|examined))\\b|\\bresponse rate\\b`), weak: rx(`\\b(total of|of the|out of|included) ${NUM}\\b${G(30)}\\b(participants|patients|women|men|mothers|children|adolescents|adults|people|persons|individuals|households|respondents|subjects|cases|students|samples|villages)\\b`) },
  '13b': { in: [R, M], re: /\b(refus\w+|declin\w+ to|did not (consent|participate|respond|give)|non-?respon\w+|(were |was )?not (available|at home)|could not be (contacted|traced|reached)|locked|migrated|absen(t|ce) (after|during|at|on)|reasons? for (non-?|exclu|refus))\b/i, not: /\bsample size\b/i },
  '13c': { in: [R, M], re: /\b(flow ?(diagram|chart)|study flow|flow of (the )?(participants|patients|study))\b/i },
  '14a': { in: [R], re: rx(`\\b((baseline|socio-?demographic|demographic|general|clinical) (and \\w+ )?(characteristics?|profile|details|features)|characteristics of (the )?(study )?(participants|population|respondents|subjects|cases)|(mean|median|average) age|age distribution)\\b|${NUM} ?%?\\)? (of (the )?(participants|respondents|patients|subjects) )?(were |was )?(males?|females?|women|men|boys|girls)\\b`), weak: /\b(males?|females?|women|men|age groups?)\b/i },
  '14b': { in: [R, M], re: /\b(missing|incomplete (records?|data|information)|data (were|was) (not )?available (for|in|on))\b/i },
  '14c': { in: [R], re: rx(`\\b((mean|median|average|total) (duration of )?follow-?up|person-?\\s?(years|months|days|time))\\b|\\bfollowed (up )?for (a|an|\\d)`) },
  15: {
    'cross-sectional': { in: [R], re: rx(`\\bprevalence\\b${G(110)}\\d|\\d${G(60)}\\bprevalence\\b`), weak: rx(`\\b(proportion|magnitude)\\b${G(110)}\\d|${NUM} ?%\\)?${G(40)}\\b(had|suffer\\w+|were found to|reported|positive)\\b|\\b(had|suffer\\w+|were found to|reported|positive)\\b${G(60)}${NUM} ?%`) },
    'case-control': { in: [R], re: rx(`${NUM} ?%?\\)?${G(50)}\\b(cases|controls)\\b|\\b(cases|controls)\\b${G(50)}${NUM} ?%`) },
    cohort: { in: [R], re: rx(`\\b(incidence|events?|deaths?|died|developed|progressed|occurred|new cases)\\b${G(80)}\\d|\\d${G(50)}\\b(events?|deaths?|died|developed|progressed|occurred|new cases)\\b`), weak: rx(`\\bmortality\\b${G(60)}\\d`) },
  },
  '16a': { in: [R], re: /\b((adjusted|crude|unadjusted) (odds|risk|hazard|prevalence|rate|relative|OR|RR|HR|PR)\w*|[aA]ORs?|[aA]PRs?|[aA]HRs?|on adjust\w+|after adjust\w+|(OR|RR|HR|PR)\b[^.]{0,20}\(?95 ?%)/, weak: /95 ?% ?(CI|confidence)|\bconfidence intervals?\b|\b[Mm]ultivaria\w+ (analys\w+|model|regression|logistic)/ },
  '16b': { in: [R, M], re: rx(`\\b\\d+ ?(-|to) ?\\d+[- ]?(years?|yrs?|months?)?( old)?( of)?( age)? (age )?groups?\\b|\\bage[- ]groups?( of| was| were|:)? ?\\(?\\d+ ?(-|to) ?\\d+|(\\bless than|\\bmore than|\\bat least|\\babove|\\bbelow|[<>\u2264\u2265]) ?\\d+(\\.\\d+)? ?(years|yrs?|months|kg|g\\b|mm|cm|mg|hours)`), not: /\b(eligible|criteria|(ex|in)cluded|sample size|p ?[<=>])\b/i },
  '16c': { in: [R, D], re: /\b(absolute risks?|risk differences?|attributable (risk|fraction|proportion)|number needed|excess (risk|cases))\b/i },
  17: { in: [R], re: /\b(sub-?groups?|interactions?|sensitivity analys[ei]s|stratif\w+|secondary analys[ei]s)\b/i },
  18: { in: [D], re: /\b((this|our|the present|the current) (study|survey|analysis|results|findings?|cohort) (\w+ ){0,2}(found|shows?|showed|reveal\w*|observed|demonstrat\w+|report\w*|highlight\w*|indicat\w+|estimat\w+|identified)|we (found|observed|estimated|report|identified) (that|a|an|the|no)|(main|key|principal|major) findings?)\b/i, weak: /\b(in|from) (this|our|the present|the current) (study|survey)\b/i },
  19: { in: [D], re: /\blimitations?\b/i, weak: /\b(limited by|recall bias|selection bias|social desirability|information bias|cannot (be )?(establish\w*|infer\w*|determin\w*|ascertain\w*)|could not (be )?(establish\w*|assess\w*|prove\w*)|temporal(ity)?|residual confounding|small sample|causality)\b/i },
  20: { in: [D], re: /\b(similar (to|findings|results|prevalence)|consistent with|in line with|in contrast|contrary to|comparable (to|with)|(higher|lower) than (that|those|the)|(other|previous|earlier) stud\w+|reported by|stud(y|ies) (done|conducted|carried out|by|from))\b/i },
  21: { in: [D], re: /\b(generali[sz]\w*|external validity|not representative|representative of|extrapolat\w+|appl(y|ied|icable) to (other|the general|all)|single[- ]cent(re|er))\b/i },
  22: FUNDS,
};
const RECORD = {
  'record-1.1': { in: [T, A], re: /\b(HMIS|registers?|registry|registries|databases?|administrative data|routine(ly)?( collected)?|claims|surveillance|electronic (health|medical) records?)\b/i, weak: /\brecords?\b/i },
  'record-1.2': { in: [T, A], re: YEAR, weak: /\b(India|Odisha|districts?|states?)\b/i },
  'record-1.3': { in: [T, A], re: /\blink(ed|age|ing)\b/i },
  'record-6.1': { in: [M], re: /\b(ICD-?\s?\d+|codes?|algorithms?|case definitions?)\b/i, weak: /\b(extracted|identified) (from|using|by)\b/i },
  'record-6.2': { in: [M, D], re: /\bvalidat(ed|ion)\b/i, not: /\bquestionnaire\b/i },
  'record-6.3': { in: [M, R], re: rx(`\\blink(ed|age)\\b${G(100)}\\b(figure|flow|diagram|n ?=)`) },
  'record-7.1': { in: [M, O], re: /\b(ICD-?\s?\d+|code ?lists?|codes? (for|used|were))\b/i, weak: /\bsupplement\w*\b/i },
  'record-12.1': { in: [M], re: /\b(access to|accessed|downloaded|data (were|was) (obtained|extracted)|permission)\b/i },
  'record-12.2': { in: [M], re: /\b(clean(ed|ing)|duplicates?|inconsisten\w+|implausible|outliers?|checked for)\b/i },
  'record-12.3': { in: [M], re: /\b(link(ed|age|ing)|merged|unique (identif\w+|ID))\b/i },
  'record-13.1': { in: [R, M], re: /\b(excluded|after (removing|excluding|exclusion)|final (sample|dataset))\b/i },
  'record-19.1': { in: [D], re: /\b(secondary data|routine(ly)?( collected)?|not (collected|recorded) for|under-?report\w+|data quality|misclassif\w+|incomplete)\b/i },
  'record-22.1': { in: ALL, head: /\b(data (availability|sharing)|availability of data)\b/i, re: /\b(data (are|is) (\w+ )?available|data (availability|sharing)|available (on|upon) (reasonable )?request|repository|protocol (is|can|was) (available|registered|published))\b/i },
};
const RECORDS = '(records?|articles?|studies|citations?|references|papers|publications|titles)';
const PEOPLE = '(independent\\w*|two|2|both|reviewers?|authors?|investigators?|researchers?)';
const PRISMA = {
  1: { in: [T], re: /\b(systematic review|meta-?analys[ei]s)\b/i },
  2: { in: [A], re: /\b(searched|databases?|studies|trials)\b/i },
  3: { in: [I], re: /\b(no (previous |prior |recent |published )?(systematic )?(reviews?|meta-?analys[ei]s)|gaps?|conflicting|inconsistent|inconclusive|unclear|controvers\w+|(limited|lack of|insufficient) (\w+ )?(evidence|data|estimates?|information)|remains? (uncertain|unclear|debat\w+|unknown)|not (been )?(systematically|well)|wide(ly)? var\w+|scarc\w+)\b/i, weak: /\b(however|burden|important)\b/i },
  4: { in: [I, A], re: rx(`\\b(aim(s|ed)?|objectives?|purpose|review questions?) (of|was|were|is|to)\\b|\\bwe (sought|set out|aimed|undertook|conducted|performed|estimated)\\b${G(80)}\\bto ${TOTEST}\\b|\\breview\\b${G(80)}\\bto ${TOTEST}\\b`), weak: /\b(aim(s|ed)?|objectives?)\b/i },
  5: { in: [M], re: /\b((inclusion|exclusion|eligibility|selection) criteria|eligible|we (included|excluded)|were (included|excluded) (if|when|in)|PICOS?)\b/i, weak: /\b(included|excluded)\b/i },
  6: { in: [M], re: /\b(PubMed|MEDLINE|Medline|Embase|EMBASE|Scopus|Cochrane|Web of Science|CINAHL|Google Scholar|IndMED|LILACS|PsycINFO|ClinicalTrials|CTRI)\b/ },
  7: { in: [M, O], re: /\b(search (strateg\w+|terms?|strings?|query)|Boolean|MeSH|key ?words)\b/i, weak: /\b(searched|search was)\b/i },
  8: { in: [M], re: rx(`\\b(screen(ed|ing)|select(ed|ion)|assessed (for eligibility|the (full|titles?)))\\b${G(140)}\\b${PEOPLE}\\b|\\b${PEOPLE}\\b${G(140)}\\b(screen(ed|ing)|selected|assessed (for eligibility|the (full|titles?)))\\b`), weak: /\b(screen(ed|ing)|study selection|titles? and abstracts?)\b/i },
  9: { in: [M], re: /\b(data (were |was )?(extract\w+|collect\w+|abstract\w+)|extract(ed|ion|ing) (of )?(the )?(data|information))\b/i, weak: /\bextract(ed|ion)\b/i },
  '10a': { in: [M], re: /\b((primary|secondary|main) outcomes?|outcomes? (of interest|was|were|measures?|included))\b/i, weak: /\boutcomes?\b|\breport(ed|ing|s)? (on )?(the )?(prevalence|incidence)\b/i, not: /\bcompar(ison|ator)s?\b/i },
  '10b': { in: [M], re: rx(`\\b(extract\\w+|collected|recorded|abstracted|following (data|information))\\b${G(260)}\\b(author|year|country|location|design|sample size|participants?|characteristics|funding|intervention)`) },
  11: { in: [M], re: /\b(risk[- ]of[- ]bias|RoB ?2?|ROBINS|Newcastle|NOS|Joanna Briggs|JBI|quality (assessment|appraisal|of (the )?(included )?studies)|QUADAS|Jadad|MINORS|AXIS|critical(ly)? apprais\w+)\b/i },
  12: { in: [M], re: /\b(risk ratios?|odds ratios?|mean differences?|standardi[sz]ed mean|SMDs?|hazard ratios?|relative risks?|rate ratios?|pooled (prevalence|proportions?|estimates?|effect|incidence)|effect (size|measure|estimate)s?)\b/i },
  '13a': { in: [M], re: rx(`\\bmeta-?analys[ei]s (was|were)( \\w+)? (if|when|where|only|for)\\b|\\b(two|three|2|3) or more studies\\b|\\bat least (two|three|2|3) studies\\b|\\bsufficiently (similar|homogen\\w+)|\\bstudies (were|was) (grouped|pooled|combined)|\\b(narrative|qualitative|descriptive)(ly)? synthes\\w+|\\bsynthesi[sz]ed (narratively|qualitatively)`) },
  '13b': { in: [M], re: /\b(convert\w+|conversion|transform\w+|imput\w+|missing (SDs?|standard deviations?|data|information|values?)|standard errors? (was|were) (calculated|computed|derived)|contacted (the )?authors)\b/i },
  '13c': { in: [M], re: /\b(forest plots?|tabulat\w+|summari[sz]ed in (a )?tables?|(displayed|presented|shown|depicted) (in|using|as|with|by))\b/i },
  '13d': { in: [M], re: /\b(random[- ]effects?|fixed[- ]effects?|common[- ]effect|DerSimonian|REML|Hartung|Mantel|I ?2|I\u00b2|I\^2|heterogeneity)\b/i, weak: new RegExp(`${SOFTWARE}|\\b(RevMan|Review Manager|metafor|MetaXL|[Mm]eta-?analys[ei]s)\\b`) },
  '13e': { in: [M], re: /\b(sub-?groups?|meta-?regression|(sources?|causes?|explor\w+) (of )?(the )?heterogeneity)\b/i },
  '13f': { in: [M], re: /\b(sensitivity analys[ei]s|leave-one-out|influence analys[ei]s)\b/i },
  14: { in: [M], re: /\b(publication bias|funnel plots?|Egger\w*|Begg\w*|small[- ]study effects?|reporting bias(es)?|trim and fill|Doi plot|LFK)\b/i },
  15: { in: [M], re: /\bGRADE\b|\b([Cc]ertainty|[Qq]uality|[Ss]trength|[Cc]onfidence) (of|in) (the )?(body of )?evidence\b/ },
  '16a': { in: [R], re: rx(`\\b${RECORDS}\\b${G(90)}\\b(identified|retrieved|screened|yielded|found|obtained)\\b|\\b(identified|yielded|retrieved|obtained)\\b${G(60)}\\b${RECORDS}\\b|\\bflow ?(diagram|chart)|\\bflow of selection`), weak: rx(`\\b${RECORDS}\\b${G(40)}\\b(included|eligible)\\b`) },
  '16b': { in: [R], re: rx(`\\bexcluded\\b${G(160)}\\b(because|reasons?|due to|since|as (they|it)|for (not|lack|the following)|owing|not (reporting|meeting|fulfilling))\\b|\\breasons? for (the )?exclusion\\b`) },
  17: { in: [R], re: /\b(characteristics of (the )?(included |selected |eligible )?(studies|trials|articles)|(studies|trials) (were|was) (conducted|published|carried out|from|performed|done)|sample sizes?|(included|eligible) studies)\b/i },
  18: { in: [R], re: /\b(risk[- ]of[- ]bias|(low|high|unclear) risk|some concerns|(low|moderate|high|good|poor|fair) quality|quality (assessment|scores?|appraisal)|NOS)\b/i },
  19: { in: [R], re: rx(`\\b(forest plots?|individual (study|studies)|each (study|trial))\\b|\\b(ranged|varied|ranging|varying) (from|between)\\b${G(60)}\\d`), weak: /\b(across|among) (the )?studies\b/i },
  '20a': { in: [R], re: rx(`\\b(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|most|all|these) (\\w+ )?(studies|trials|RCTs|surveys)\\b${G(90)}\\b(reported|contributed|provided|assessed|evaluated|involving|including|with)\\b${G(60)}\\b(participants|patients|children|adults|individuals|\\d)`) },
  '20b': { in: [R], re: rx(`\\b(pooled|overall|summary|combined|meta-?analys[ei]s)\\b${G(220)}(95 ?% ?(CI|CrI|confidence)|\\bI ?2\\b|I\u00b2|I\\^2|heterogeneity|\\bp ?[<=])`) },
  '20c': { in: [R], re: /\b(sub-?groups?|meta-?regression|(sources?|causes?) of heterogeneity)\b/i },
  '20d': { in: [R], re: /\b(sensitivity analys[ei]s|leave-one-out|influence analys[ei]s)\b/i },
  21: { in: [R], re: /\b(publication bias|funnel plots?|Egger\w*|Begg\w*|small[- ]study effects?|reporting bias(es)?|Doi plot|LFK)\b/i },
  22: { in: [R], re: /\bGRADE\b|\b((very low|low|moderate|high)[- ](certainty|quality)( of)? evidence|([Cc]ertainty|[Qq]uality) of (the )?evidence)\b/ },
  '23a': { in: [D], re: /\b((previous|earlier|other|prior|existing|recent) (systematic )?(reviews?|studies|meta-?analys[ei]s|literature|evidence|reports?)|consistent with|in line with|in contrast|contrary to|similar (to|findings|results)|comparable (to|with)|(higher|lower) than (that|those|the))\b/i, not: /\b(sub-?groups?|stratif\w+|sensitivity)\b/i },
  '23b': { in: [D], re: rx(`\\b(included|primary|available|original|eligible) (studies|trials|evidence)\\b${G(120)}\\b(limit\\w*|small|poor|low|heterogen\\w+|bias|quality|observational|retrospective)|\\bsmall number of (studies|trials)|\\bfew (studies|trials)\\b|\\blimitations?\\b`), weak: /\b(heterogeneity|limited)\b/i },
  '23c': { in: [D], re: rx(`\\b(our|this|the present) (systematic )?(review|meta-?analysis|study)\\b${G(120)}\\b(limit\\w*|restrict\\w*|English)|\\bwe (only|did not|could not|restricted|limited|may have missed|were unable)\\b|\\bEnglish(-| )language|\\blanguage (bias|restriction)|\\bgrey literature|\\bpublished in English`) },
  '23d': { in: [D], re: /\b((future|further|more|additional) (\w+ )?(research|studies|trials|reviews|work)|implications?|policy ?makers?|we recommend|(is|are|be) recommended|(clinicians?|programmes?|governments?) (should|can|need|must))\b/i, weak: /\b(should be|need(s|ed)? to be|policy|clinical practice)\b/i },
  '24a': { in: ALL, head: /\bregistration\b/i, re: /\b(PROSPERO|CRD ?42\d+|INPLASY\w*|OSF|Open Science Framework|not (prospectively )?registered|registration (number|no|ID))\b/i },
  '24b': { in: ALL, re: /\bprotocol\b/i },
  '24c': { in: ALL, re: rx(`\\bdeviat(ed|ions?) from\\b|\\bamend(ed|ments?)\\b|\\b(changes?|differences?|modifications?) (to|from|between|in)\\b${G(30)}\\b(protocol|registration)\\b`) },
  25: FUNDS,
  26: { in: ALL, head: /\b(conflicts?|competing|disclosures?)\b/i, re: /\b(conflicts? of interests?|competing interests?|declar\w+ (that )?(they (have )?)?no|nothing to (declare|disclose)|disclosures?)\b/i },
  27: { in: ALL, head: /\b(data (availability|sharing)|availability of data)\b/i, re: /\b(data (are|is|will be) (all |freely |publicly |made )?available (on|upon|from|in|at|within|through)|available (on|upon|from)( \w+){0,2} (request|author)|repository|data (availability|sharing)|supplement(ary|al) (material|file|data|table|appendix)|Dryad|Zenodo|Figshare|GitHub|osf\.io)\b/i },
};

export const SIGNALS = { strobe: { ...STROBE, ...RECORD }, prisma: PRISMA };
/** Whether a draft can be checked against this guideline. */
export const canCheck = (g) => !!SIGNALS[g?.id];

/* -------------------------------------------------------- the check --- */

/** A sentence with the words that matched set apart, shortened to about `max` characters around them. */
export function excerpt(s, m, max = 240) {
  const at = m.index, end = at + m[0].length;
  let from = 0, to = s.length;
  if (s.length > max) {
    const room = Math.max(0, max - m[0].length);
    from = Math.max(0, at - Math.floor(room / 2));
    to = Math.min(s.length, from + max);
    if (from > 0) { const sp = s.indexOf(' ', from); if (sp > 0 && sp < at) from = sp + 1; }
    if (to < s.length) { const sp = s.lastIndexOf(' ', to); if (sp > end) to = sp; }
  }
  return { before: (from > 0 ? '\u2026 ' : '') + s.slice(from, at), match: s.slice(at, end), after: s.slice(end, to) + (to < s.length ? ' \u2026' : '') };
}

/**
 * Check a draft: { draft, rows: [{ id, no, name, what, hit }], found, total }. `hit` is null, or
 * { place, before, match, after } for the first sentence, in the sections where the entry belongs,
 * that holds such words. A draft without section headings is searched as a whole.
 */
export function checkDraft(g, opts, text) {
  const draft = readDraft(text), words = SIGNALS[g.id] || {}, v = opts?.variant;
  const all = [...(draft.title ? [{ part: 'title', sub: '', n: 1, text: draft.title }] : []), ...draft.paras];
  const flat = !draft.parts.some((p) => [M, R].includes(p));
  /* The first sentence that fits, over the sections in their order; with `headed`, the first sentence
   * under a subheading that names the entry. */
  const seek = (pool, re, { and, not, last }, headed = false) => {
    for (const p of last ? [...pool].reverse() : pool) {
      if (headed && !(p.sub && !CAPTION.test(p.sub) && re.test(even(p.sub)) && !(not && not.test(even(p.sub))))) continue;
      const all = sentences(p.text);
      for (const t of last ? all.reverse() : all) {
        const u = even(t), m = headed ? { index: 0, 0: '' } : re.exec(u);
        if (!m || (and && !and.test(u)) || (not && not.test(u)) || (t.split(' ').length < 4 && !headed)) continue;
        return { place: placeOf(p), ...excerpt(t, m) };
      }
    }
    return null;
  };
  const rows = entriesOf(g, opts).map((e) => {
    let sig = words[e.id];
    if (sig && !sig.in) sig = sig[v] || sig[g.variants?.[0]?.id];
    if (!sig) return { ...e, hit: null };
    const pool = flat ? all : sig.in.flatMap((p) => all.filter((x) => x.part === p));
    return { ...e, hit: (sig.head ? seek(pool, sig.head, {}, true) : null) || seek(pool, sig.re, sig) || seek(pool, sig.re, sig, true) || (sig.weak ? seek(pool, sig.weak, { not: sig.not }) : null) };
  });
  return { draft, rows, found: rows.filter((r) => r.hit).length, total: rows.length };
}

/** A made-up draft that leaves several entries out, to show what the check finds and misses. */
export const DRAFT_EXAMPLE = `Anaemia among women aged 15 to 49 years in a rural block: a community-based cross-sectional study

Abstract
Background: Anaemia is common among women in rural areas, but few studies have looked at forest villages. Methods: A community-based cross-sectional study was done among 420 women aged 15 to 49 years. Results: The prevalence of anaemia was 57.1% (95% CI 52.4 to 61.8). Conclusion: More than half of the women had anaemia.

Introduction
Anaemia in women of reproductive age is a public health problem. There is limited information on its prevalence in the forest villages of this block.
The study aimed to estimate the prevalence of anaemia and to find the factors associated with it.

Methods
Study design and setting
A community-based cross-sectional study was conducted in 30 villages of one rural block from January to June 2025.
Participants
Women aged 15 to 49 years who had lived in the village for at least six months were eligible. Pregnant women were excluded.
Sample size and sampling
The sample size was calculated from an expected prevalence of 50%, an absolute error of 7% and a design effect of 2. Villages were selected with probability proportional to size, and 14 women were randomly selected in each.
Data collection
Trained field workers used a pre-tested questionnaire. Haemoglobin was measured with a digital haemoglobinometer, which was calibrated every day.
Variables
Anaemia was defined as haemoglobin below 12 g/dL.
Statistical analysis
Age was grouped into 15 to 24, 25 to 34 and 35 to 49 years. Multivariable logistic regression was used to adjust for age and education.

Results
Of 436 women approached, 420 took part; 16 refused or were not at home.
The mean age was 30.2 years (SD 8.9).
The prevalence of anaemia was 57.1% (240 of 420).
Women in the 15 to 24 years age group had higher odds of anaemia than older women (adjusted odds ratio 1.6, 95% CI 1.1 to 2.4).

Discussion
This study found that more than half of the women had anaemia.
The prevalence was similar to that reported by earlier studies in rural areas.
The study has limitations: diet was self-reported, and a cross-sectional study cannot show what causes anaemia.

Conflicts of interest
None declared.`;
