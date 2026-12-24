/* Trials and operational research.
 *
 * Participant flow (CONSORT 2025, items 22a and 22b, and its flow diagram through enrolment,
 * allocation, follow-up and analysis), with checks that every participant is accounted for, drawn as
 * SVG. The CONSORT 2025 checklist of 30 items (Hopewell and colleagues 2025), item by item as
 * published. PRECIS-2: nine domains, each scored from 1 (very explanatory) to 5 (very pragmatic), drawn
 * as a wheel (Loudon and colleagues 2015). TIDieR: the 12 items that describe an intervention
 * (Hoffmann and colleagues 2014). Implementation outcomes: the eight of Proctor and colleagues (2011)
 * and the five RE-AIM dimensions (Glasgow and colleagues 2019), as indicators to plan, with the three
 * effectiveness-implementation hybrid types (Curran and colleagues 2012) for studies that ask both
 * whether an intervention works and how best to deliver it.
 */
import { xmlSafe } from './docx.js';

const esc = (s) => xmlSafe(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const has = (s) => String(s ?? '').trim() !== '';

/* --------------------------------------------------- CONSORT 2025 --- */

/** The CONSORT 2025 checklist (Hopewell and colleagues 2025, table 1): [section, topic, item, text]. */
export const CONSORT2025 = [
  ['Title and abstract', 'Title and structured abstract', '1a', 'Identification as a randomised trial'],
  ['Title and abstract', 'Title and structured abstract', '1b', 'Structured summary of the trial design, methods, results, and conclusions'],
  ['Open science', 'Trial registration', '2', 'Name of trial registry, identifying number (with URL) and date of registration'],
  ['Open science', 'Protocol and statistical analysis plan', '3', 'Where the trial protocol and statistical analysis plan can be accessed'],
  ['Open science', 'Data sharing', '4', 'Where and how the individual de-identified participant data (including data dictionary), statistical code and any other materials can be accessed'],
  ['Open science', 'Funding and conflicts of interest', '5a', 'Sources of funding and other support (eg, supply of drugs), and role of funders in the design, conduct, analysis and reporting of the trial'],
  ['Open science', 'Funding and conflicts of interest', '5b', 'Financial and other conflicts of interest of the manuscript authors'],
  ['Introduction', 'Background and rationale', '6', 'Scientific background and rationale'],
  ['Introduction', 'Objectives', '7', 'Specific objectives related to benefits and harms'],
  ['Methods', 'Patient and public involvement', '8', 'Details of patient or public involvement in the design, conduct and reporting of the trial'],
  ['Methods', 'Trial design', '9', 'Description of trial design including type of trial (eg, parallel group, crossover), allocation ratio, and framework (eg, superiority, equivalence, non-inferiority, exploratory)'],
  ['Methods', 'Changes to trial protocol', '10', 'Important changes to the trial after it commenced including any outcomes or analyses that were not prespecified, with reason'],
  ['Methods', 'Trial setting', '11', 'Settings (eg, community, hospital) and locations (eg, countries, sites) where the trial was conducted'],
  ['Methods', 'Eligibility criteria', '12a', 'Eligibility criteria for participants'],
  ['Methods', 'Eligibility criteria', '12b', 'If applicable, eligibility criteria for sites and for individuals delivering the interventions (eg, surgeons, physiotherapists)'],
  ['Methods', 'Intervention and comparator', '13', 'Intervention and comparator with sufficient details to allow replication. If relevant, where additional materials describing the intervention and comparator (eg, intervention manual) can be accessed'],
  ['Methods', 'Outcomes', '14', 'Prespecified primary and secondary outcomes, including the specific measurement variable (eg, systolic blood pressure), analysis metric (eg, change from baseline, final value, time to event), method of aggregation (eg, median, proportion), and time point for each outcome'],
  ['Methods', 'Harms', '15', 'How harms were defined and assessed (eg, systematically, non-systematically)'],
  ['Methods', 'Sample size', '16a', 'How sample size was determined, including all assumptions supporting the sample size calculation'],
  ['Methods', 'Sample size', '16b', 'Explanation of any interim analyses and stopping guidelines'],
  ['Methods', 'Randomisation: sequence generation', '17a', 'Who generated the random allocation sequence and the method used'],
  ['Methods', 'Randomisation: sequence generation', '17b', 'Type of randomisation and details of any restriction (eg, stratification, blocking and block size)'],
  ['Methods', 'Randomisation: allocation concealment mechanism', '18', 'Mechanism used to implement the random allocation sequence (eg, central computer/telephone; sequentially numbered, opaque, sealed containers), describing any steps to conceal the sequence until interventions were assigned'],
  ['Methods', 'Randomisation: implementation', '19', 'Whether the personnel who enrolled and those who assigned participants to the interventions had access to the random allocation sequence'],
  ['Methods', 'Blinding', '20a', 'Who was blinded after assignment to interventions (eg, participants, care providers, outcome assessors, data analysts)'],
  ['Methods', 'Blinding', '20b', 'If blinded, how blinding was achieved and description of the similarity of interventions'],
  ['Methods', 'Statistical methods', '21a', 'Statistical methods used to compare groups for primary and secondary outcomes, including harms'],
  ['Methods', 'Statistical methods', '21b', 'Definition of who is included in each analysis (eg, all randomised participants), and in which group'],
  ['Methods', 'Statistical methods', '21c', 'How missing data were handled in the analysis'],
  ['Methods', 'Statistical methods', '21d', 'Methods for any additional analyses (eg, subgroup and sensitivity analyses), distinguishing prespecified from post hoc'],
  ['Results', 'Participant flow, including flow diagram', '22a', 'For each group, the numbers of participants who were randomly assigned, received intended intervention, and were analysed for the primary outcome'],
  ['Results', 'Participant flow, including flow diagram', '22b', 'For each group, losses and exclusions after randomisation, together with reasons'],
  ['Results', 'Recruitment', '23a', 'Dates defining the periods of recruitment and follow-up for outcomes of benefits and harms'],
  ['Results', 'Recruitment', '23b', 'If relevant, why the trial ended or was stopped'],
  ['Results', 'Intervention and comparator delivery', '24a', 'Intervention and comparator as they were actually administered (eg, where appropriate, who delivered the intervention/comparator, how participants adhered, whether they were delivered as intended (fidelity))'],
  ['Results', 'Intervention and comparator delivery', '24b', 'Concomitant care received during the trial for each group'],
  ['Results', 'Baseline data', '25', 'A table showing baseline demographic and clinical characteristics for each group'],
  ['Results', 'Numbers analysed, outcomes and estimation', '26', 'For each primary and secondary outcome, by group: the number of participants included in the analysis; the number of participants with available data at the outcome time point; result for each group, and the estimated effect size and its precision (such as 95% confidence interval); for binary outcomes, presentation of both absolute and relative effect size'],
  ['Results', 'Harms', '27', 'All harms or unintended events in each group'],
  ['Results', 'Ancillary analyses', '28', 'Any other analyses performed, including subgroup and sensitivity analyses, distinguishing pre-specified from post hoc'],
  ['Discussion', 'Interpretation', '29', 'Interpretation consistent with results, balancing benefits and harms, and considering other relevant evidence'],
  ['Discussion', 'Limitations', '30', 'Trial limitations, addressing sources of potential bias, imprecision, generalisability, and, if relevant, multiplicity of analyses'],
].map(([section, topic, item, text]) => ({ section, topic, item, text }));

/** The completed checklist as blocks for docxBytes: one table, with where each item is reported. */
export function consortBlocks(where = {}, title = '') {
  const rows = CONSORT2025.map((c, i) => [i && CONSORT2025[i - 1].section === c.section ? '' : c.section, c.topic, c.item, c.text, has(where[c.item]) ? String(where[c.item]).trim() : '[INSERT: page or section]']);
  return [
    { kind: 'title', text: 'CONSORT 2025 Checklist' },
    { kind: 'p', text: `Trial: ${has(title) ? title.trim() : '[INSERT: title of the trial]'}`, bold: true },
    { kind: 'table', columns: ['Section', 'Topic', 'No', 'Checklist item', 'Reported on page or section'], widths: [1.5, 1.9, 0.6, 4.3, 1.7], rows },
    { kind: 'p', text: 'Checklist items from: Hopewell S, Chan AW, Collins GS, Hróbjartsson A, Moher D, Schulz KF, et al. CONSORT 2025 statement: updated guideline for reporting randomised trials. BMJ. 2025;389:e081123. Open access under a Creative Commons Attribution licence.' },
  ];
}

/* ------------------------------------------------- participant flow --- */

const FLOW_FIELDS = [
  ['assessed', 'Assessed for eligibility'], ['notEligible', 'Not meeting inclusion criteria'], ['declined', 'Declined to participate'], ['otherReasons', 'Other reasons'], ['randomised', 'Randomised'],
];
const ARM_FIELDS = [
  ['allocated', 'Allocated'], ['received', 'Received the allocated intervention'], ['notReceived', 'Did not receive it'], ['lost', 'Lost to follow-up'],
  ['discontinued', 'Discontinued the intervention'], ['analysed', 'Analysed'], ['excluded', 'Excluded from analysis'],
];
/* Cluster trials also count clusters at each stage (items 13a, 13b and 16 of the cluster extension). */
const CLUSTER_FIELDS = [['clustersAssessed', 'Clusters assessed'], ['clustersRandomised', 'Clusters randomised']];
const CLUSTER_ARM_FIELDS = [['clustersAllocated', 'Clusters allocated'], ['clustersReceived', 'Clusters that received the intervention'], ['clustersLost', 'Clusters lost'], ['clustersAnalysed', 'Clusters analysed']];
/** A count typed in a field: null if blank, NaN if not a whole number. */
const count = (v) => { const t = String(v ?? '').trim(); if (t === '') return null; return /^\d+$/.test(t) ? Number(t) : NaN; };

/**
 * Read and check the participant flow. f = { assessed, notEligible, declined, otherReasons, otherWhy,
 * randomised, cluster, clustersAssessed, clustersRandomised, arms: [{ name, allocated, received,
 * notReceived, notReceivedWhy, lost, lostWhy, discontinued, discontinuedWhy, analysed, excluded,
 * excludedWhy, clustersAllocated, clustersReceived, clustersLost, clustersAnalysed }] }. Cluster counts
 * are read only when `cluster` is on. Returns { v, arms, excludedTotal, otherWhy, cluster, checks: [{ ok, text }], errors: [] }.
 */
export function consortFlow(f = {}) {
  const cluster = !!f.cluster, errors = [], v = {};
  for (const [k, label] of [...FLOW_FIELDS, ...(cluster ? CLUSTER_FIELDS : [])]) { v[k] = count(f[k]); if (Number.isNaN(v[k])) errors.push(`${label}: enter a whole number.`); }
  const armsIn = Array.isArray(f.arms) ? f.arms : [];
  if (armsIn.length < 2) errors.push('A trial has at least two groups.');
  const arms = armsIn.map((a, i) => {
    const o = { name: has(a?.name) ? String(a.name).trim() : `Group ${i + 1}` };
    o.label = o.name[0].toUpperCase() + o.name.slice(1);
    for (const [k, label] of [...ARM_FIELDS, ...(cluster ? CLUSTER_ARM_FIELDS : [])]) { o[k] = count(a?.[k]); if (Number.isNaN(o[k])) errors.push(`${o.label}, ${label.toLowerCase()}: enter a whole number.`); }
    for (const k of ['notReceivedWhy', 'lostWhy', 'discontinuedWhy', 'excludedWhy']) o[k] = has(a?.[k]) ? String(a[k]).trim() : '';
    return o;
  });
  const reasons = [v.notEligible, v.declined, v.otherReasons].filter((x) => x !== null);
  const excludedTotal = reasons.length && !errors.length ? reasons.reduce((s, x) => s + x, 0) : null;
  const checks = [], out = { v, arms, excludedTotal, checks, errors, otherWhy: has(f.otherWhy) ? String(f.otherWhy).trim() : '', cluster };
  if (errors.length) return out;
  const n = (x) => x.toLocaleString('en-IN');
  const total = (key) => (arms.every((a) => a[key] !== null) ? arms.reduce((s, a) => s + a[key], 0) : null);
  if (v.assessed !== null && v.randomised !== null) {
    if (v.randomised > v.assessed) checks.push({ ok: false, text: `More were randomised (${n(v.randomised)}) than assessed for eligibility (${n(v.assessed)}).` });
    else if (excludedTotal === null) { if (v.assessed > v.randomised) checks.push({ text: `${n(v.assessed - v.randomised)} of the ${n(v.assessed)} assessed were not randomised: give the reasons (not eligible, declined, other).` }); }
    else if (v.assessed - excludedTotal === v.randomised) checks.push({ ok: true, text: `Everyone assessed is accounted for: ${n(v.assessed)} assessed, ${n(excludedTotal)} excluded, ${n(v.randomised)} randomised.` });
    else checks.push({ ok: false, text: `${n(v.assessed)} assessed less ${n(excludedTotal)} excluded is ${n(v.assessed - excludedTotal)}, but ${n(v.randomised)} were randomised: check the counts.` });
  }
  const sum = total('allocated');
  if (v.randomised !== null && sum !== null) checks.push(sum === v.randomised ? { ok: true, text: `The ${n(v.randomised)} randomised are all allocated to a group.` } : { ok: false, text: `${n(v.randomised)} were randomised, but the groups add up to ${n(sum)}.` });
  if (cluster) {
    const cs = total('clustersAllocated');
    if (v.clustersAssessed !== null && v.clustersRandomised !== null && v.clustersRandomised > v.clustersAssessed) checks.push({ ok: false, text: `More clusters were randomised (${n(v.clustersRandomised)}) than assessed (${n(v.clustersAssessed)}).` });
    if (v.clustersRandomised !== null && cs !== null && cs !== v.clustersRandomised) checks.push({ ok: false, text: `${n(v.clustersRandomised)} clusters were randomised, but the groups add up to ${n(cs)}.` });
  }
  for (const a of arms) {
    if (a.allocated === null) { checks.push({ text: `${a.label}: enter the number allocated.` }); continue; }
    if (a.received !== null && a.notReceived !== null && a.received + a.notReceived !== a.allocated) checks.push({ ok: false, text: `${a.label}: ${n(a.received)} received and ${n(a.notReceived)} did not receive the intervention, which is not the ${n(a.allocated)} allocated.` });
    if (a.notReceived > 0 && !a.notReceivedWhy) checks.push({ ok: false, text: `${a.label}: give the reasons why ${n(a.notReceived)} did not receive the allocated intervention (item 22b).` });
    if (a.lost > 0 && !a.lostWhy) checks.push({ ok: false, text: `${a.label}: give the reasons for the ${n(a.lost)} lost to follow-up (item 22b).` });
    if (a.discontinued > 0 && !a.discontinuedWhy) checks.push({ ok: false, text: `${a.label}: give the reasons why ${n(a.discontinued)} discontinued the intervention (item 22b).` });
    if (a.excluded > 0 && !a.excludedWhy) checks.push({ ok: false, text: `${a.label}: give the reasons for the ${n(a.excluded)} excluded from the analysis (item 22b).` });
    if (a.analysed !== null && a.analysed > a.allocated) checks.push({ ok: false, text: `${a.label}: more analysed (${n(a.analysed)}) than allocated (${n(a.allocated)}).` });
    else if (a.analysed !== null) {
      const acc = a.analysed + (a.lost || 0) + (a.excluded || 0);
      if (acc === a.allocated) checks.push({ ok: true, text: `${a.label}: all ${n(a.allocated)} allocated are accounted for (${n(a.analysed)} analysed${a.lost ? `, ${n(a.lost)} lost to follow-up` : ''}${a.excluded ? `, ${n(a.excluded)} excluded from analysis` : ''}).` });
      else if (acc < a.allocated) checks.push({ ok: false, text: `${a.label}: ${n(a.allocated - acc)} of the ${n(a.allocated)} allocated are not accounted for: analysed, lost to follow-up, or excluded from analysis?` });
      else checks.push({ text: `${a.label}: analysed, lost and excluded add up to more than the ${n(a.allocated)} allocated. If missing outcomes were imputed, or those lost were analysed in some other way, say so in the diagram and in the methods (item 21c).` });
    }
    if (cluster) {
      if (a.clustersAllocated === null) checks.push({ text: `${a.label}: enter the number of clusters allocated.` });
      else {
        if (a.clustersReceived !== null && a.clustersReceived > a.clustersAllocated) checks.push({ ok: false, text: `${a.label}: more clusters received the intervention (${n(a.clustersReceived)}) than were allocated (${n(a.clustersAllocated)}).` });
        if (a.clustersAnalysed !== null) {
          const left = a.clustersAllocated - a.clustersAnalysed - (a.clustersLost || 0);
          if (a.clustersAnalysed > a.clustersAllocated) checks.push({ ok: false, text: `${a.label}: more clusters analysed (${n(a.clustersAnalysed)}) than allocated (${n(a.clustersAllocated)}).` });
          else if (left > 0) checks.push({ ok: false, text: `${a.label}: ${n(left)} of the ${n(a.clustersAllocated)} clusters allocated ${left === 1 ? 'is' : 'are'} not accounted for: analysed or lost?` });
          else if (left < 0) checks.push({ ok: false, text: `${a.label}: clusters analysed and lost add up to more than the ${n(a.clustersAllocated)} allocated.` });
        }
      }
    }
  }
  if ((v.otherReasons || 0) > 0 && !out.otherWhy) checks.push({ ok: false, text: `Give the other reasons for the ${n(v.otherReasons)} excluded before randomisation.` });
  return out;
}

const N = (x) => (x === null || x === undefined ? '[INSERT]' : x.toLocaleString('en-IN'));
const andList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const why = (s) => (s ? ` (${s})` : '');
const was = (x) => (x === 1 ? 'was' : 'were');

/** A paragraph for the results section (CONSORT 2025, items 22a and 22b). */
export function flowReport(r) {
  if (!r || r.errors?.length) return '';
  const { v, arms, cluster } = r;
  const inCl = (k) => (cluster ? ` in ${N(k)} ${k === 1 ? 'cluster' : 'clusters'}` : '');
  const parts = [`Of ${N(v.assessed)} people${inCl(v.clustersAssessed)} assessed for eligibility, ${N(r.excludedTotal)} were excluded (${N(v.notEligible)} did not meet the inclusion criteria, ${N(v.declined)} declined to participate and ${N(v.otherReasons)} for other reasons${r.otherWhy ? `: ${r.otherWhy}` : ''}), and ${N(v.randomised)}${inCl(v.clustersRandomised)} were randomised: ${andList(arms.map((a) => `${N(a.allocated)}${inCl(a.clustersAllocated)} to ${a.name}`))}.`];
  for (const a of arms) {
    const bits = [`${N(a.received)}${inCl(a.clustersReceived)} received the allocated intervention`];
    if (a.notReceived) bits.push(`${N(a.notReceived)} did not${why(a.notReceivedWhy)}`);
    bits.push(`${N(a.lost)}${cluster && a.clustersLost ? `, with ${N(a.clustersLost)} whole ${a.clustersLost === 1 ? 'cluster' : 'clusters'},` : ''} ${was(a.lost)} lost to follow-up${why(a.lostWhy)}`);
    if (a.discontinued) bits.push(`${N(a.discontinued)} discontinued the intervention${why(a.discontinuedWhy)}`);
    let s = `In the ${a.name} group, ${andList(bits)}; ${N(a.analysed)}${inCl(a.clustersAnalysed)} ${was(a.analysed)} analysed for the primary outcome`;
    if (a.excluded) s += `, and ${N(a.excluded)} ${was(a.excluded)} excluded from the analysis${why(a.excludedWhy)}`;
    parts.push(`${s}.`);
  }
  return parts.join(' ');
}

/* SVG drawing, in black on white with grey bands: these figures go into papers and theses. Text is
 * wrapped by Arial's character widths (in thousandths of the font size) with a small margin for
 * other fonts, and boxes grow to fit. A line that carries on a bullet is indented under it. */
const FONT = 13, LINE = 17, PAD = 9, HANG = 9;
const WIDTHS = [["ijl'|", 222], [' \u00a0ftI!.,:;/[]', 278], ['r()-', 333], ['\u2022', 350], ['ckvxyzsJ', 500], ['=+<>', 584], ['TFZL', 611], ['ABEKPSVXY&', 667], ['CDHNRUw', 722], ['GOQ', 778], ['mM', 833], ['W%', 920]];
const WIDTH_OF = Object.fromEntries(WIDTHS.flatMap(([chars, w]) => [...chars].map((c) => [c, w])));
const textWidth = (t) => [...t].reduce((sum, c) => sum + (WIDTH_OF[c] ?? (c.charCodeAt(0) < 0x250 ? 556 : 750)), 0) * FONT * 0.00104;
function wrap(text, width) {
  const bullet = /^\u2022 /.test(text), out = [];
  const max = width - 2 * PAD - (bullet ? HANG : 0);
  let line = '';
  const push = () => { out.push({ t: line, dx: bullet && out.length ? HANG : 0 }); line = ''; };
  for (let word of String(text).split(/[ \n]+/).filter(Boolean)) { // no-break spaces keep "(n = 38)" on one line
    if (line && textWidth(`${line} ${word}`) > max) push();
    while (textWidth(word) > max) { let i = word.length - 1; while (i > 1 && textWidth(word.slice(0, i)) > max) i -= 1; line = word.slice(0, i); push(); word = word.slice(i); }
    line = line ? `${line} ${word}` : word;
  }
  push();
  return out;
}
const nn = (x) => (x === null || x === undefined ? '(n\u00a0=\u00a0\u00a0)' : `(n\u00a0=\u00a0${x.toLocaleString('en-IN')})`);
const boxHeight = (ls) => ls.length * LINE + 2 * PAD - 4;

/** The flow diagram as an SVG string, ready to save or paste. */
export function flowSvg(r) {
  if (!r || r.errors?.length || !r.arms?.length) return '';
  const { v, arms, cluster } = r;
  const k = arms.length, W = k < 3 ? 306 : k === 3 ? 260 : 216, GAP = 22, M = 14, AW = 270, EW = 296;
  const rowW = k * W + (k - 1) * GAP;
  const width = Math.max(rowW, 2 * (34 + EW)) + 2 * M, cx = width / 2;
  const out = [];
  let y = M;
  const box = (x, yy, w, ls, { center = false, h = boxHeight(ls) } = {}) => {
    out.push(`<rect x="${x}" y="${yy}" width="${w}" height="${h}" fill="#fff" stroke="#000" stroke-width="1"/>`);
    ls.forEach((l, i) => out.push(`<text x="${center ? x + w / 2 : x + PAD + l.dx}" y="${yy + PAD + FONT - 1 + i * LINE}"${center ? ' text-anchor="middle"' : ''}>${esc(l.t)}</text>`));
    return h;
  };
  const band = (label) => {
    out.push(`<rect x="${M}" y="${y}" width="${width - 2 * M}" height="22" fill="#E6E6E6" stroke="none"/>`);
    out.push(`<text x="${cx}" y="${y + 15.5}" text-anchor="middle" font-weight="bold">${esc(label)}</text>`);
    y += 34;
  };
  const line = (x1, y1, x2, y2, head = false) => out.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="1"${head ? ' marker-end="url(#ah)"' : ''}/>`);
  const lines = (items, w) => items.flatMap((t) => wrap(t, w));
  /** "Randomised (n = 356)", or "Randomised: 24 clusters (n = 356)" in a cluster trial. */
  const lab = (text, clusters, people) => (cluster ? `${text}: ${clusters ?? '__'}\u00a0${clusters === 1 ? 'cluster' : 'clusters'} ${nn(people)}` : `${text} ${nn(people)}`);
  const reason = (s) => (s ? `: ${s}` : '');

  band('Enrolment');
  const ah = box(cx - AW / 2, y, AW, lines([lab('Assessed for eligibility', v.clustersAssessed, v.assessed)], AW), { center: true });
  const eLines = lines([`Excluded ${nn(r.excludedTotal)}`, `• Not meeting inclusion criteria ${nn(v.notEligible)}`, `• Declined to participate ${nn(v.declined)}`, `• Other reasons ${nn(v.otherReasons)}${reason(r.otherWhy)}`], EW);
  const ey = y + ah + 16, eh = boxHeight(eLines), ex = cx + 34, ry = ey + eh + 16;
  box(ex, ey, EW, eLines);
  line(cx, y + ah, cx, ry, true);
  line(cx, ey + eh / 2, ex, ey + eh / 2, true);
  const rh = box(cx - AW / 2, ry, AW, lines([lab('Randomised', v.clustersRandomised, v.randomised)], AW), { center: true });
  y = ry + rh + 14;

  const xs = arms.map((_, i) => (width - rowW) / 2 + i * (W + GAP));
  /* One row of boxes of equal height, under its band; `from` is where the arrows into the row start. */
  const stage = (label, from, perArm) => {
    xs.forEach((x) => line(x + W / 2, from, x + W / 2, y + 34, true));
    band(label);
    const ls = arms.map((a) => lines(perArm(a), W)), h = Math.max(...ls.map(boxHeight));
    ls.forEach((l, i) => box(xs[i], y, W, l, { h }));
    y += h;
    const end = y;
    y += 14;
    return end;
  };
  const fork = y - 4;
  line(cx, ry + rh, cx, fork);
  line(xs[0] + W / 2, fork, xs[k - 1] + W / 2, fork);
  let from = stage('Allocation', fork, (a) => [
    lab(`Allocated to ${a.name}`, a.clustersAllocated, a.allocated),
    `• ${lab('Received allocated intervention', a.clustersReceived, a.received)}`,
    `• Did not receive allocated intervention ${nn(a.notReceived)}${reason(a.notReceivedWhy)}`,
  ]);
  from = stage('Follow-up', from, (a) => [
    `${lab('Lost to follow-up', a.clustersLost, a.lost)}${reason(a.lostWhy)}`,
    `Discontinued intervention ${nn(a.discontinued)}${reason(a.discontinuedWhy)}`,
  ]);
  const last = stage('Analysis', from, (a) => [
    lab('Analysed', a.clustersAnalysed, a.analysed),
    `• Excluded from analysis ${nn(a.excluded)}${reason(a.excludedWhy)}`,
  ]);
  const w = Math.ceil(width), h = Math.ceil(last + M);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Arial, Helvetica, sans-serif" font-size="${FONT}" fill="#000">`
    + '<defs><marker id="ah" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#000"/></marker></defs>'
    + `<rect width="100%" height="100%" fill="#fff"/>${out.join('')}</svg>`;
}

/* --------------------------------------------------------- PRECIS-2 --- */

/** The nine PRECIS-2 domains (Loudon and colleagues 2015), each with the question to score it by. */
export const PRECIS2 = [
  { id: 'eligibility', name: 'Eligibility', q: 'How similar are the participants to those who would receive this intervention in usual care?' },
  { id: 'recruitment', name: 'Recruitment', q: 'How much extra effort goes into recruiting participants, beyond what usual care would do to engage them?' },
  { id: 'setting', name: 'Setting', q: "How different is the trial's setting from the usual care setting?" },
  { id: 'organisation', name: 'Organisation', q: 'How different are the resources, provider expertise and organisation of care from usual care?' },
  { id: 'delivery', name: 'Flexibility (delivery)', q: 'How different is the flexibility in how the intervention is delivered from usual care?' },
  { id: 'adherence', name: 'Flexibility (adherence)', q: 'How different is the flexibility in how participants are monitored and encouraged to adhere from usual care?' },
  { id: 'followup', name: 'Follow-up', q: 'How different is the intensity of measurement and follow-up from usual care?' },
  { id: 'outcome', name: 'Primary outcome', q: 'How relevant is the primary outcome to participants?' },
  { id: 'analysis', name: 'Primary analysis', q: 'To what extent are all the data included in the analysis of the primary outcome?' },
];

/** Scores 1 (very explanatory) to 5 (very pragmatic) by domain id: counts at each end, and a sentence. */
export function precisSummary(scores = {}) {
  const got = PRECIS2.filter((d) => [1, 2, 3, 4, 5].includes(Number(scores[d.id])));
  const s = (d) => Number(scores[d.id]);
  const pragmatic = got.filter((d) => s(d) >= 4).length, explanatory = got.filter((d) => s(d) <= 2).length, middle = got.filter((d) => s(d) === 3).length;
  const missing = PRECIS2.filter((d) => !got.includes(d)).map((d) => d.name);
  const lean = pragmatic > explanatory ? 'towards the pragmatic end' : explanatory > pragmatic ? 'towards the explanatory end' : 'between the two ends';
  const sentence = got.length
    ? `The design was assessed with PRECIS-2 by [INSERT: who scored it, and how disagreements were resolved], scoring each domain from 1 (very explanatory) to 5 (very pragmatic): ${got.map((d) => `${d.name.toLowerCase()} ${s(d)}`).join(', ')}. ${pragmatic} of the ${got.length} domains scored sat at the pragmatic end (4 or 5) and ${explanatory} at the explanatory end (1 or 2).`
    : '';
  return { scored: got.length, pragmatic, explanatory, middle, missing, lean, sentence };
}

/** The PRECIS-2 wheel as SVG, in black and grey: 1 at the hub, 5 at the rim; the scored domains joined as a polygon. */
export function precisSvg(scores = {}) {
  const W = 440, H = 398, cx = W / 2, cy = 184, R = 132, n = PRECIS2.length;
  const ang = (i) => -Math.PI / 2 + (2 * Math.PI * i) / n;
  const pt = (i, rr) => [cx + rr * Math.cos(ang(i)), cy + rr * Math.sin(ang(i))];
  const f = (x) => Math.round(x * 10) / 10;
  const score = (d) => (/^[1-5]$/.test(String(scores[d.id] ?? '')) ? Number(scores[d.id]) : null);
  const out = [];
  for (let k = 1; k <= 5; k++) out.push(`<circle cx="${cx}" cy="${cy}" r="${f((R * k) / 5)}" fill="none" stroke="#BDBDBD" stroke-width="${k === 5 ? 1.3 : 0.8}"/>`);
  PRECIS2.forEach((d, i) => {
    const [x, y] = pt(i, R);
    out.push(`<line x1="${cx}" y1="${cy}" x2="${f(x)}" y2="${f(y)}" stroke="#BDBDBD" stroke-width="0.8"/>`);
    const [lx, ly] = pt(i, R + 14);
    const anchor = Math.abs(lx - cx) < 8 ? 'middle' : lx > cx ? 'start' : 'end';
    const words = d.name.replace(/^(Primary|Flexibility) /, '$1\n').split('\n');
    words.forEach((w, j) => out.push(`<text x="${f(lx)}" y="${f(ly + (j - (words.length - 1) / 2) * 15 + (anchor === 'middle' ? -2 : 4))}" text-anchor="${anchor}">${esc(w)}</text>`));
  });
  const pts = PRECIS2.map((d, i) => { const s = score(d); return s ? pt(i, (R * s) / 5) : null; });
  const at = (list) => list.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
  if (pts.every(Boolean)) out.push(`<polygon points="${at(pts)}" fill="#000" fill-opacity="0.1" stroke="#222" stroke-width="2"/>`);
  else pts.forEach((p, i) => { const q = pts[(i + 1) % n]; if (p && q) out.push(`<polyline points="${at([p, q])}" fill="none" stroke="#222" stroke-width="2"/>`); });
  pts.filter(Boolean).forEach(([x, y]) => out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="4" fill="#222"/>`));
  for (let k = 1; k <= 5; k++) { // the scale, halfway between the first two spokes
    const a = -Math.PI / 2 + Math.PI / n, r = (R * k) / 5;
    out.push(`<text x="${f(cx + r * Math.cos(a))}" y="${f(cy + r * Math.sin(a) + 3.5)}" font-size="10" text-anchor="middle" fill="#444" stroke="#fff" stroke-width="3" paint-order="stroke">${k}</text>`);
  }
  out.push(`<text x="${cx}" y="${H - 14}" text-anchor="middle" font-size="12" fill="#444">1 = very explanatory (hub), 5 = very pragmatic (rim)</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Arial, Helvetica, sans-serif" font-size="13" fill="#000"><rect width="100%" height="100%" fill="#fff"/>${out.join('')}</svg>`;
}

/* ----------------------------------------------------------- TIDieR --- */

/** The 12 TIDieR items (Hoffmann and colleagues 2014), with what each asks for. */
export const TIDIER = [
  { n: 1, id: 'name', name: 'Brief name', hint: 'A name or phrase that describes the intervention' },
  { n: 2, id: 'why', name: 'Why', hint: 'The rationale, theory or goal of the elements essential to the intervention' },
  { n: 3, id: 'materials', name: 'What (materials)', hint: 'Physical or informational materials used, including those given to participants or used to train providers, and where they can be found' },
  { n: 4, id: 'procedure', name: 'What (procedure)', hint: 'Each procedure, activity or process, including any enabling or support activities' },
  { n: 5, id: 'who', name: 'Who provided', hint: 'Each type of provider, with their expertise, background and any training given for this intervention' },
  { n: 6, id: 'how', name: 'How', hint: 'Modes of delivery (face to face, telephone, online) and whether one to one or in a group' },
  { n: 7, id: 'where', name: 'Where', hint: 'The types of location where it is delivered, with any infrastructure or features needed' },
  { n: 8, id: 'when', name: 'When and how much', hint: 'Number of sessions, their schedule, duration, intensity or dose' },
  { n: 9, id: 'tailoring', name: 'Tailoring', hint: 'If it is personalised or adapted: what, why, when and how' },
  { n: 10, id: 'modifications', name: 'Modifications', hint: 'If it was modified during the study: what, why, when and how', after: true },
  { n: 11, id: 'planned', name: 'How well (planned)', hint: 'How adherence or fidelity will be assessed, by whom, and how it will be kept up' },
  { n: 12, id: 'actual', name: 'How well (actual)', hint: 'The extent to which it was delivered as planned', after: true },
];

/** The description as blocks for docxBytes. In a protocol, items 10 and 12 wait for the end of the study. */
export function tidierBlocks(fields = {}, { stage = 'protocol', title = '' } = {}) {
  const B = [{ kind: 'title', text: `Intervention Description (TIDieR)${has(fields.name) ? `: ${String(fields.name).trim()}` : ''}` }];
  if (has(title)) B.push({ kind: 'p', text: `Study: ${title.trim()}`, bold: true });
  for (const it of TIDIER) {
    B.push({ kind: 'h2', text: `${it.n}. ${it.name}` });
    const v = has(fields[it.id]) ? String(fields[it.id]).trim() : '';
    B.push({ kind: 'p', text: v || (it.after && stage === 'protocol' ? 'To be reported at the end of the study.' : `[INSERT: ${it.hint.toLowerCase()}]`) });
  }
  return B;
}

/** How many of the items that apply now are filled in. */
export function tidierCount(fields = {}, stage = 'protocol') {
  const due = TIDIER.filter((it) => !(it.after && stage === 'protocol'));
  return { done: due.filter((it) => has(fields[it.id]) && !/\[INSERT/.test(fields[it.id])).length, due: due.length };
}

/* ------------------------------------------- implementation outcomes --- */

/** Proctor and colleagues' (2011) implementation outcomes, as their table 1 describes them. */
export const PROCTOR = [
  { id: 'acceptability', name: 'Acceptability', def: 'Whether stakeholders find the intervention agreeable, palatable or satisfactory', level: 'Providers; patients or clients', stage: 'Early for adoption; ongoing for penetration; late for sustainability', measures: 'Survey; qualitative or semi-structured interviews; administrative data; refusals' },
  { id: 'adoption', name: 'Adoption', def: 'The intention, initial decision or action to try or use the intervention (uptake)', level: 'Providers; organisations or settings', stage: 'Early to mid', measures: 'Administrative data; observation; interviews; survey' },
  { id: 'appropriateness', name: 'Appropriateness', def: 'Its perceived fit, relevance or compatibility for the setting, provider or patient, or for the problem', level: 'Providers; patients; organisations or settings', stage: 'Early, before adoption', measures: 'Survey; interviews; focus groups' },
  { id: 'feasibility', name: 'Feasibility', def: 'The extent to which it can be used or carried out successfully in the setting', level: 'Providers; organisations or settings', stage: 'Early, during adoption', measures: 'Survey; administrative data' },
  { id: 'fidelity', name: 'Fidelity', def: 'The degree to which it was delivered as the protocol prescribed or its developers intended: adherence, dose and quality of delivery', level: 'Providers', stage: 'Early to mid', measures: 'Observation; checklists; self-report' },
  { id: 'cost', name: 'Implementation cost', def: 'The cost of the implementation effort, which depends on the intervention, the implementation strategy and the setting', level: 'Provider or institution', stage: 'Early for adoption and feasibility; mid for penetration; late for sustainability', measures: 'Administrative data' },
  { id: 'penetration', name: 'Penetration', def: 'Its integration within the service and its subsystems: eligible people who use it out of all eligible, or providers delivering it out of those trained or expected to', level: 'Organisations or settings', stage: 'Mid to late', measures: 'Case audit; checklists' },
  { id: 'sustainability', name: 'Sustainability', def: "The extent to which it is maintained or institutionalised within the setting's ongoing, stable operations", level: 'Administrators; organisations or settings', stage: 'Late', measures: 'Case audit; interviews; questionnaires; checklists' },
];

/** The RE-AIM dimensions, as Glasgow and colleagues (2019) define them. */
export const REAIM = [
  { id: 'reach', name: 'Reach', level: 'Individual', def: 'The number, proportion and representativeness of people willing to take part' },
  { id: 'effectiveness', name: 'Effectiveness', level: 'Individual', def: 'The effect on important outcomes, including negative effects, quality of life and economic outcomes' },
  { id: 'adoption', name: 'Adoption', level: 'Setting and staff', def: 'The number, proportion and representativeness of settings, and of the staff who deliver the programme, willing to start it' },
  { id: 'implementation', name: 'Implementation', level: 'Setting and individual', def: 'How faithfully staff deliver the protocol, with adaptations and costs; and how participants use the intervention' },
  { id: 'maintenance', name: 'Maintenance', level: 'Individual and setting', def: 'Whether effects last six months or more after the intervention, and whether the programme becomes routine practice' },
];

/**
 * Check planned indicators [{ framework: 'proctor' | 'reaim', outcome, indicator, numerator, denominator, source, when }].
 * Returns [{ row, text }] for rows that need attention.
 */
export function indicatorChecks(rows = []) {
  const out = [];
  rows.forEach((r, i) => {
    const row = i + 1;
    if (!has(r.indicator)) { if (has(r.numerator) || has(r.denominator) || has(r.source)) out.push({ row, text: `Row ${row}: name the indicator.` }); return; }
    if (has(r.numerator) !== has(r.denominator)) out.push({ row, text: `Row ${row}: a proportion needs both a numerator and a denominator.` });
    if (!has(r.source)) out.push({ row, text: `Row ${row}: say where the data come from (a register, a portal such as Nikshay or HMIS, a survey, observation).` });
    if (!has(r.when)) out.push({ row, text: `Row ${row}: say when it is measured.` });
  });
  return out;
}

/** What the study asks first, and the design that follows: Curran and colleagues' (2012) three hybrid types, in our words, and operational research on a programme as it runs. */
export const HYBRIDS = [
  { id: 'type1', name: 'Hybrid type 1', ask: 'Does it work here?', sub: 'And, while testing that, what helps or hinders its delivery',
    primary: 'Whether the intervention works in this setting and population', secondary: 'What would help or hinder its wider use',
    unit: 'Patients or clinical units', compare: 'Placebo, usual care or another treatment',
    methods: 'The effect is measured quantitatively at the end; delivery is studied alongside, mostly with qualitative or mixed methods.',
    when: ['It looks right for this setting (face validity)', 'There is at least indirect evidence, from related populations, that it works', 'The risk is minimal, including the risk of displacing care known to work'] },
  { id: 'type2', name: 'Hybrid type 2', ask: 'Both together', sub: 'Does it work, and does our way of delivering it work',
    primary: 'Two aims of equal weight: whether the intervention works, and whether the strategy for delivering it is feasible and promising', secondary: '',
    unit: 'Patients or clinical units for the effect; providers, facilities or systems for the strategy, which need not be randomised', compare: 'Usual care or another treatment; and, for the strategy, delivery as usual or another strategy',
    methods: 'The effect is measured quantitatively at the end; the strategy is studied with mixed methods, during the study and at its end.',
    when: ['Both the intervention and the strategy look right for this setting, with strong indirect evidence for each', 'The risk of both is minimal', 'There is momentum to adopt it: a policy, a programme or a demand from administrators', 'The setting can support the strategy', 'There is a reason to collect more evidence of effect, such as a new setting or format'] },
  { id: 'type3', name: 'Hybrid type 3', ask: 'How best to deliver it?', sub: 'It is known to work; we test a way of delivering it, and watch the health outcomes',
    primary: 'Which strategy delivers the intervention better', secondary: 'Whether the health outcomes that go with it are acceptable',
    unit: 'Providers, clinical units, facilities or systems', compare: 'Delivery as usual, or another strategy',
    methods: 'Delivery is studied with mixed methods, during the study and at its end; the health outcomes are measured quantitatively.',
    when: ['Both the intervention and the strategy look right for this setting, with strong indirect evidence for each', 'The risk of both is minimal', 'There is strong momentum to adopt it, such as a mandate', 'The strategy is known to be feasible in the setting'] },
  { id: 'programme', name: 'Operational research on a running programme', ask: 'How is the programme doing?', sub: 'Nothing is assigned: we describe it, find the gaps and what goes with them',
    primary: 'How well the programme reaches people and delivers what it should, and where it falls short', secondary: 'What goes with the gaps: places, groups, supplies or staffing',
    unit: 'None: nobody is assigned to anything', compare: 'Districts, facilities, periods or groups as they are',
    methods: 'Routine records or a survey, analysed as a cross-sectional or cohort study; interviews or group discussions help to explain the gaps.',
    when: ['The question comes from the programme, and its managers will use the answer', 'Routine records are complete enough to answer it, or a survey is affordable'] },
];

/** A sentence for the protocol naming the type of study. */
export function hybridReport(id) {
  if (id === 'type1') return 'This is an effectiveness-implementation hybrid type 1 study (Curran and colleagues 2012). Its primary aim is to estimate the effect of [INSERT: intervention] on [INSERT: primary outcome]; its secondary aim is to describe [INSERT: what helps or hinders delivery, and how it will be studied].';
  if (id === 'type2') return 'This is an effectiveness-implementation hybrid type 2 study (Curran and colleagues 2012). Its two primary aims are to estimate the effect of [INSERT: intervention] on [INSERT: primary outcome], and to assess [INSERT: implementation strategy] by [INSERT: implementation outcome and indicator].';
  if (id === 'type3') return 'This is an effectiveness-implementation hybrid type 3 study (Curran and colleagues 2012). Its primary aim is to compare [INSERT: implementation strategy] with [INSERT: delivery as usual, or another strategy] by [INSERT: implementation outcome and indicator]; its secondary aim is to observe [INSERT: health outcome].';
  if (id === 'programme') return 'This is operational research on [INSERT: programme] as it runs in [INSERT: area], using [INSERT: routine records or survey]. No intervention will be assigned. It will describe [INSERT: indicators], and examine what goes with the gaps.';
  return '';
}

const OUTCOMES = { proctor: PROCTOR, reaim: REAIM };
/** "Reach (RE-AIM)" for an indicator row, or an empty string. */
export function outcomeName(row = {}) {
  const o = (OUTCOMES[row.framework] || []).find((x) => x.id === row.outcome);
  return o ? `${o.name} (${row.framework === 'reaim' ? 'RE-AIM' : 'Proctor'})` : '';
}

/** The evaluation plan as blocks for docxBytes: the type of study, then one table of indicators. */
export function indicatorBlocks(rows = [], { hybrid = '', title = '' } = {}) {
  const used = rows.filter((r) => has(r?.indicator));
  const says = hybridReport(hybrid);
  return [
    { kind: 'title', text: 'Implementation Outcomes and Indicators' },
    { kind: 'p', text: `Study: ${has(title) ? title.trim() : '[INSERT: title of the study]'}`, bold: true },
    ...(says ? [{ kind: 'p', text: says }] : []),
    { kind: 'table', columns: ['Outcome', 'Indicator', 'Numerator and denominator', 'Source of data', 'When'], widths: [1.8, 2.1, 2.5, 1.6, 1.1],
      rows: used.map((r) => [outcomeName(r) || '[INSERT: outcome]', String(r.indicator).trim(),
        has(r.numerator) || has(r.denominator) ? `Numerator: ${has(r.numerator) ? String(r.numerator).trim() : '[INSERT]'}\nDenominator: ${has(r.denominator) ? String(r.denominator).trim() : '[INSERT]'}` : 'Not a proportion',
        has(r.source) ? String(r.source).trim() : '[INSERT: source]', has(r.when) ? String(r.when).trim() : '[INSERT: time]']) },
    { kind: 'p', text: 'Outcomes after Proctor E, Silmere H, Raghavan R, Hovmand P, Aarons G, Bunger A, et al. Adm Policy Ment Health. 2011;38(2):65-76, and Glasgow RE, Harden SM, Gaglio B, Rabin B, Smith ML, Porter GC, et al. Front Public Health. 2019;7:64.' },
  ];
}

/* ---------------------------------------------------------- examples --- */

/** Invented counts for a two-group trial, with cluster counts for when the groups are schools. */
export const FLOW_EXAMPLE = {
  assessed: '412', notEligible: '38', declined: '14', otherReasons: '4', otherWhy: 'family moving away', randomised: '356', clustersAssessed: '26', clustersRandomised: '24',
  arms: [
    { name: 'SMS reminders', allocated: '178', received: '172', notReceived: '6', notReceivedWhy: 'phone not working', lost: '9', lostWhy: 'left the school 6, withdrew 3', discontinued: '4', discontinuedWhy: 'asked to stop the messages', analysed: '169', excluded: '0', clustersAllocated: '12', clustersReceived: '12', clustersLost: '0', clustersAnalysed: '12' },
    { name: 'usual care', allocated: '178', received: '178', notReceived: '0', lost: '11', lostWhy: 'left the school 7, withdrew 4', discontinued: '0', analysed: '167', excluded: '0', clustersAllocated: '12', clustersReceived: '12', clustersLost: '0', clustersAnalysed: '12' },
  ],
};
export const PRECIS_EXAMPLE = { eligibility: 5, recruitment: 4, setting: 5, organisation: 4, delivery: 3, adherence: 4, followup: 2, outcome: 5, analysis: 5 };
export const TIDIER_EXAMPLE = {
  name: 'Weekly SMS reminders for iron and folic acid (IFA) tablets',
  why: 'A message on the fixed day may prompt a girl who would otherwise forget the tablet. [INSERT: evidence that forgetting is a reason for missed doses, with its reference]',
  materials: 'The text of the message in Odia and English (supplement 1), and a list of parents\' mobile numbers collected at enrolment.',
  procedure: 'An automated service sends one SMS to the parent\'s phone on the morning of the supplementation day. The comparison schools give the tablets as usual, with no messages.',
  who: 'The study\'s data manager schedules the messages. Class teachers give the tablets, as in the routine programme, with no extra training.',
  how: 'By SMS, to each family separately.',
  where: 'Government high schools in [INSERT: block], Sundaragada district.',
  when: 'One message a week for 12 weeks.',
  tailoring: 'The family chooses Odia or English at enrolment; the message is otherwise the same for all.',
  planned: 'The service\'s delivery reports count the messages delivered. Each month the study team telephones a random tenth of the families to ask whether the message was read.',
};
export const INDICATOR_EXAMPLE = [
  { framework: 'reaim', outcome: 'reach', indicator: 'Eligible villagers screened for TB', numerator: 'People aged 15 years or more screened', denominator: 'People aged 15 years or more on the village list', source: 'Screening register and village list', when: 'Monthly' },
  { framework: 'proctor', outcome: 'adoption', indicator: 'Health centres that start the screening camps', numerator: 'Centres that held at least one camp', denominator: 'Centres in the study blocks', source: 'Block programme records', when: 'Month 3' },
  { framework: 'proctor', outcome: 'fidelity', indicator: 'Camps run as planned', numerator: 'Observed camps with every step on the checklist done', denominator: 'Camps observed', source: 'Observation checklist', when: 'One camp in five' },
  { framework: 'proctor', outcome: 'acceptability', indicator: 'What villagers and staff think of the camps', numerator: '', denominator: '', source: 'Group discussions and interviews', when: 'Month 6' },
  { framework: 'proctor', outcome: 'cost', indicator: 'Cost per person screened', numerator: 'Total cost of the camps', denominator: 'People screened', source: 'Expenditure records', when: 'At the end' },
  { framework: 'reaim', outcome: 'maintenance', indicator: 'Centres still holding camps', numerator: 'Centres that held a camp in the sixth month after study support ended', denominator: 'Centres that started', source: 'Block programme records', when: '6 months after the end' },
];
