/* Ethics review and registration: the examples of ICMR 2017 Table 2.1 (risk categories) and Table 4.2
 * (types of review) give the expected category and review; Box 5.1 the order of the consent document;
 * Box 6.6 the assent forms by age; the WHO Trial Registration Data Set (version 1.3.1) its 24 items. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ethicsReview, SINGLE_REVIEW, ethicsReport, consentBlocks, consentChecks, consentDefaults, withDefaults, ESSENTIAL, registrationAdvice, TRDS, trdsRows, trdsBlocks, filled, PROCEDURES, VULNERABLE, EXEMPT_KINDS } from '../../engine/ethics.js';
import { docxBytes, blocksText } from '../../engine/docx.js';

const rv = (a) => { const r = ethicsReview(a); return r.error ? r.error : `${r.risk}/${r.review}/${r.consentMode}`; };
const NEW = (extra) => ({ source: 'new', procedures: ['talk'], ...extra });

test('risk categories and review types follow the examples of Table 2.1 and Table 4.2', () => {
  // Less than minimal: public data, meta-analysis; exempt (Table 4.2).
  assert.equal(rv({ source: 'public' }), 'less/exempt/waiver');
  // Anonymous records or leftover samples: less than minimal; expedited (Table 4.2).
  assert.equal(rv({ source: 'records' }), 'less/expedited/waiver');
  // Identifiable records: indirect risk, so minimal; expedited; no automatic waiver.
  assert.equal(rv({ source: 'records', identifiable: true }), 'minimal/expedited/ask');
  // Minimal: history, observation, examination, non-invasive samples, chest X-ray.
  assert.equal(rv(NEW()), 'minimal/expedited/written');
  assert.equal(rv(NEW({ procedures: ['talk', 'exam', 'noninvasive'] })), 'minimal/expedited/written');
  // Minor increase: a small blood draw; a placebo or withheld proven intervention; children; people unable to consent;
  // a new diagnostic technique in pregnant or breastfeeding women. All need full review.
  assert.equal(rv(NEW({ procedures: ['talk', 'blood'] })), 'minor/full/written');
  assert.equal(rv(NEW({ withhold: true })), 'minor/full/written');
  assert.equal(rv(NEW({ vulnerable: ['children'] })), 'minor/full/written');
  assert.equal(rv(NEW({ vulnerable: ['incapable'] })), 'minor/full/written');
  assert.equal(rv(NEW({ pregnantDx: true })), 'minor/full/written');
  // More than minimal: a drug, device or invasive procedure.
  assert.equal(rv(NEW({ procedures: ['drug'] })), 'more/full/written');
  assert.equal(rv(NEW({ procedures: ['exam', 'invasive'] })), 'more/full/written');
  // Vulnerable groups need full review even at minimal risk; so does deception.
  assert.equal(rv(NEW({ vulnerable: ['pregnant'] })), 'minimal/full/written');
  assert.equal(rv(NEW({ vulnerable: ['tribal'] })), 'minimal/full/written');
  assert.equal(rv(NEW({ deception: true })), 'minimal/full/written');
  // Identifiers and sensitive questions add notes, not a category.
  const idf = ethicsReview(NEW({ identifiable: true, sensitive: true }));
  assert.equal(idf.risk, 'minimal');
  assert.equal(idf.notes.length, 2);
});

test('exemption only for the Table 4.2 kinds, with no identifiers and no added risk', () => {
  assert.equal(rv(NEW({ exemptKind: 'programme' })), 'less/exempt/ask');
  assert.equal(rv(NEW({ exemptKind: 'public-behaviour' })), 'less/exempt/ask');
  assert.equal(rv(NEW({ exemptKind: 'audit' })), 'less/exempt/ask');
  assert.equal(rv(NEW({ exemptKind: 'taste' })), 'less/exempt/ask');
  // Teaching research is exempt although students are in a hierarchy, with a note on voluntariness.
  const t = ethicsReview(NEW({ exemptKind: 'teaching', procedures: ['education', 'talk'], vulnerable: ['dependent'] }));
  assert.equal(`${t.risk}/${t.review}`, 'less/exempt');
  assert.ok(t.notes.some((n) => /marks/.test(n)));
  // Identifiers, blood, children or deception take the exemption away.
  for (const extra of [{ identifiable: true }, { procedures: ['talk', 'blood'] }, { vulnerable: ['children'] }, { deception: true }, { procedures: ['noninvasive'] }]) {
    const r = ethicsReview(NEW({ exemptKind: 'programme', ...extra }));
    assert.notEqual(r.review, 'exempt', JSON.stringify(extra));
    assert.ok(r.notes.some((n) => /does not qualify/.test(n)), JSON.stringify(extra));
  }
  assert.equal(rv(NEW({ exemptKind: 'none' })), 'minimal/expedited/written');
});

test('several institutions: the note on a single ethics review, for new data and for records, not for public data', () => {
  for (const a of [NEW({ sites: true }), { source: 'records', sites: true }]) {
    const without = ethicsReview({ ...a, sites: false }), r = ethicsReview(a);
    assert.deepEqual(r.notes, [...without.notes, SINGLE_REVIEW]);
    assert.equal(`${r.risk}/${r.review}/${r.consentMode}`, rv({ ...a, sites: false }), 'the category does not change');
  }
  assert.ok(!ethicsReview({ source: 'public', sites: true }).notes.includes(SINGLE_REVIEW));
});

test('consent requirements: assent by age, representatives, community permission, witness, language', () => {
  const kids = ethicsReview(NEW({ vulnerable: ['children'], literacy: true }));
  const text = kids.consent.join(' ');
  assert.match(text, /Under 7 years, the parent's or LAR's consent alone; 7 to 11 years, oral assent .* recorded on a form; 12 to 17 years, written assent, signed by the parent or LAR as well/);
  assert.match(text, /impartial literate witness/);
  assert.match(text, /thumb impression/);
  assert.match(text, /language the participant understands/);
  assert.ok(kids.flags.children && kids.flags.literacy && !kids.flags.lar);
  const tribal = ethicsReview(NEW({ vulnerable: ['tribal'] }));
  assert.match(tribal.consent.join(' '), /does not replace each person's own consent/);
  const lar = ethicsReview(NEW({ vulnerable: ['incapable'] }));
  assert.match(lar.consent.join(' '), /legally acceptable representative/);
  const drug = ethicsReview(NEW({ procedures: ['drug'] }));
  assert.match(drug.consent.join(' '), /CDSCO/);
  // Every reason cites ICMR 2017 by table, section or box.
  for (const a of [{ source: 'public' }, { source: 'records' }, NEW({ procedures: ['blood'], vulnerable: ['children', 'tribal'], deception: true, withhold: true })]) {
    for (const w of ethicsReview(a).why) assert.match(w, /\((Table|section|sections|Box) [\d.]+/, w);
  }
  assert.match(rv({}), /Choose what the study will use/);
  assert.match(rv({ source: 'new', procedures: [] }), /Tick what participants will go through/);
  assert.match(rv({ source: 'new', procedures: ['nothing'] }), /Tick/);
});

test('the report sentence says which review and how consent was obtained', () => {
  assert.match(ethicsReport(ethicsReview({ source: 'public' })), /granted the study exemption from review .* waived the requirement for informed consent\. The study followed the ICMR National Ethical Guidelines/);
  assert.match(ethicsReport(ethicsReview(NEW())), /approved the study after expedited review .*Written informed consent was obtained from all participants\./);
  const kids = ethicsReport(ethicsReview(NEW({ vulnerable: ['children', 'incapable'], literacy: true })));
  assert.match(kids, /after full review/);
  assert.match(kids, /or from a parent or legally acceptable representative of each child, with the child's assent from the age of 7 years, and from a legally acceptable representative of each participant who could not consent\./);
  assert.match(kids, /thumb impression in the presence of an impartial witness/);
  assert.match(ethicsReport(ethicsReview(NEW({ exemptKind: 'programme' }))), /\[INSERT: Written informed consent was obtained from all participants, or: The committee waived/);
  assert.equal(ethicsReport({ error: 'x' }), '');
});

test('consent documents follow the order of Box 5.1, with assent forms by age (Box 6.6)', () => {
  const f = { title: 'Anaemia among adolescent girls in Sundaragada', pi: 'Dr A', institution: 'GMCH', phone: '000', ecName: 'IEC', ecContact: 'Member Secretary, 111', purpose: 'p', procedures: 'q', duration: 'd', number: '300', benefits: 'b', risks: 'r', payment: 'none' };
  const adult = consentBlocks(f, { who: 'adult' });
  const heads = adult.filter((b) => b.kind === 'h2').map((b) => b.text);
  assert.deepEqual(heads, ['This is a research study', 'Why is this study being done?', 'What will happen if I take part?', 'How long will it take, and how many people will take part?', 'What are the possible benefits?', 'What are the possible risks or discomforts?', 'Will my information be kept private?', 'Will I be paid, or will I have to pay?', 'What if I am harmed by taking part?', 'Do I have to take part? Can I stop?', 'Whom can I contact?']);
  const titles = adult.filter((b) => b.kind === 'title').map((b) => b.text);
  assert.deepEqual(titles, ['Participant Information Sheet', 'Informed Consent Form']);
  const txt = blocksText(adult);
  assert.match(txt, /About 300 people will take part/);
  assert.match(txt, /\n4\. I agree to take part in this study\. {3}\[ {3}\]\n/);
  assert.match(txt, /Your name will be replaced by a code number/);
  assert.ok(!/impartial witness/.test(txt));
  assert.ok(!/Assent/.test(txt));

  const all = consentBlocks(f, { who: 'parent', witness: true, samples: true, recording: true, alternatives: true, assentOlder: true, assentYounger: true });
  const t2 = all.filter((b) => b.kind === 'title').map((b) => b.text);
  assert.deepEqual(t2, ['Information Sheet for Parents', 'Informed Consent Form for Parents', 'Assent Form for Children Aged 12 to 17 Years', 'Record of Oral Assent for Children Aged 7 to 11 Years']);
  const x2 = blocksText(all);
  assert.match(x2, /Your child is invited to take part/);
  assert.match(x2, /Your child's name will be replaced by a code number/);
  assert.match(x2, /If your child is harmed because of taking part in this study, your child will be treated free of cost/);
  assert.match(x2, /I agree to your child taking part in this study/);
  assert.match(x2, /Name of the impartial witness/);
  assert.match(x2, /stored and used for future research approved by an ethics committee\. {3}Yes \[ {3}\] {3}No \[ {3}\]\n/);
  assert.match(x2, /audio-recorded\. {3}Yes \[ {3}\] {3}No \[ {3}\]\n/);
  assert.match(x2, /What are the other choices\?/);
  assert.match(x2, /Signature of the child/);
  assert.match(x2, /The child agreed to take part: {3}Yes/);
  // The written assent form is signed by the parent or LAR too (Box 6.6).
  const older = x2.split('Assent Form for Children Aged 12 to 17 Years')[1].split('Record of Oral Assent')[0];
  assert.match(older, /Name of the parent or legally acceptable representative/);
  assert.equal(all.filter((b) => b.kind === 'break').length, 3);
  // Assent forms belong only with the parents' version.
  assert.ok(!/Assent/.test(blocksText(consentBlocks(f, { who: 'adult', assentOlder: true }))));
  const lar = blocksText(consentBlocks({}, { who: 'lar' }));
  assert.match(lar, /The person you represent is invited/);
  assert.match(lar, /That person's treatment/);
  // Empty fields become highlighted placeholders, and the file opens.
  const empty = consentBlocks({}, { who: 'adult' });
  assert.ok(blocksText(empty).match(/\[INSERT:/g).length >= 12);
  const bytes = docxBytes(all, { title: 'Consent' });
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
});

test('the Box 5.1 checklist counts elements filled in', () => {
  assert.equal(ESSENTIAL.length, 10);
  assert.deepEqual(ESSENTIAL.map((e) => e.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  // Unset fields take the defaults: confidentiality counts as filled; the injury default still has an [INSERT].
  assert.deepEqual(consentChecks({}, 'parent').filter((e) => e.ok).map((e) => e.n), [1, 6, 9]);
  // An emptied field stays empty.
  assert.deepEqual(consentChecks({ confidentiality: '' }).filter((e) => e.ok).map((e) => e.n), [1, 9]);
  assert.match(withDefaults({ confidentiality: undefined, injury: 'Free treatment and compensation as per the rules.' }, 'lar').confidentiality, /^The participant's information/);
  assert.equal(withDefaults({ injury: 'x' }).injury, 'x');
  for (const w of ['adult', 'parent', 'lar']) assert.deepEqual(Object.keys(consentDefaults(w)), ['confidentiality', 'injury']);
  assert.equal(filled('[INSERT: x]'), false);
  assert.equal(filled('  '), false);
  assert.equal(filled('text'), true);
});

test('registration: trials in CTRI before the first enrolment; observational optional; reviews in PROSPERO', () => {
  const yes = registrationAdvice({ assigns: 'yes', regulated: true });
  assert.equal(yes.status, 'required');
  assert.match(yes.lines.join(' '), /15 June 2009/);
  assert.match(yes.lines.join(' '), /July 2007/);
  assert.ok(!/15 June 2009/.test(registrationAdvice({ assigns: 'yes' }).lines.join(' ')));
  assert.equal(registrationAdvice({ assigns: 'unsure' }).status, 'unsure');
  assert.equal(registrationAdvice({ assigns: 'no' }).status, 'optional');
  assert.equal(registrationAdvice({ assigns: 'no', review: true }).status, 'prospero');
  assert.ok(registrationAdvice({}).error);
});

test('the WHO Trial Registration Data Set has its 24 items in order (version 1.3.1)', () => {
  const who = ['Primary registry and trial identifying number', 'Date of registration in primary registry', 'Secondary identifying numbers', 'Source(s) of monetary or material support',
    'Primary sponsor', 'Secondary sponsor(s)', 'Contact for public queries', 'Contact for scientific queries', 'Public title', 'Scientific title', 'Countries of recruitment',
    'Health condition(s) or problem(s) studied', 'Intervention(s)', 'Key inclusion and exclusion criteria', 'Study type', 'Date of first enrolment', 'Sample size', 'Recruitment status',
    'Primary outcome(s)', 'Key secondary outcomes', 'Ethics review', 'Completion date', 'Summary results', 'IPD sharing statement'];
  assert.deepEqual(TRDS.map((r) => r.item), who);
  assert.deepEqual(TRDS.map((r) => r.n), who.map((_, i) => i + 1));
  const rows = trdsRows({ title: 'T', pi: 'Dr A', institution: 'GMCH', phone: '000', ecName: 'IEC', population: 'adolescent girls', intervention: 'weekly IFA', comparison: 'usual care', outcome: 'haemoglobin', time: '12 weeks', design: 'Cluster randomised trial' });
  const v = Object.fromEntries(rows.map((r) => [r.n, r.value]));
  assert.equal(v[11], 'India');
  assert.equal(v[13], 'Intervention: weekly IFA. Comparator: usual care.');
  assert.match(v[14], /^Inclusion: adolescent girls\. Exclusion: \[INSERT/);
  assert.match(v[15], /^Interventional: Cluster randomised trial\./);
  assert.match(v[19], /^haemoglobin, at 12 weeks\./);
  assert.match(v[21], /^Approved by IEC on \[INSERT: date of approval\]\.$/);
  assert.equal(v[7], 'Dr A; GMCH; 000; [INSERT: email]');
  assert.match(v[9], /^\[INSERT: the title in plain language\]$/);
  assert.equal(rows.filter((r) => r.fromPlan).length, 12);
  assert.equal(trdsRows({}).filter((r) => r.fromPlan).length, 3); // India, recruitment status, results
  const blocks = trdsBlocks(rows, 'T');
  assert.equal(blocks.filter((b) => b.kind === 'h2').length, 24);
});

test('option lists have unique values', () => {
  for (const list of [PROCEDURES, VULNERABLE, EXEMPT_KINDS]) assert.equal(new Set(list.map((x) => x.value)).size, list.length);
});
