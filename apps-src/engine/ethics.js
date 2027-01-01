/* Ethics review and trial registration, after the ICMR National Ethical Guidelines for Biomedical and
 * Health Research Involving Human Participants (2017).
 *
 * Risk: the four categories of Table 2.1. Review: exemption, expedited or full review, as in section 4.8
 * and Table 4.2. Consent: written informed consent (section 5) with the essential elements of Box 5.1;
 * waiver for research of less than minimal risk (section 5.7, Box 5.2); assent of children by age
 * (section 6.5.4, Box 6.6); an impartial witness and thumb impression for those who cannot read
 * (sections 5.3.6, 5.4.3, 5.4.4). Registration: the Clinical Trials Registry-India (section 3.7), the
 * ICMJE's definition of a clinical trial, and the 24 items of the WHO Trial Registration Data Set
 * (version 1.3.1).
 *
 * The ethics committee, not the researcher, decides the risk category and the type of review
 * (section 4.8): these functions say what to expect and what to prepare.
 */

const RANK = { less: 0, minimal: 1, minor: 2, more: 3 };
const higher = (r, s) => (RANK[s] > RANK[r] ? s : r);
const byValue = (xs) => Object.assign(Object.create(null), Object.fromEntries(xs.map((x) => [x.value, x])));
const list = (x) => (Array.isArray(x) ? x : []);
/** True when a field has text and no [INSERT: ...] left in it. */
export const filled = (s) => !!String(s ?? '').trim() && !/\[INSERT/.test(String(s));
const ins = (v, what) => (String(v ?? '').trim() ? String(v).trim() : `[INSERT: ${what}]`);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/* -------------------------------------------------------- categories --- */

export const RISKS = {
  less: { name: 'Less than minimal risk', what: 'No harm or discomfort is expected: research on anonymous data or samples, data in the public domain, or a meta-analysis.' },
  minimal: { name: 'Minimal risk', what: 'Harm or discomfort no greater than in daily life or a routine physical or psychological examination: history, observation, examination, a chest X-ray, or urine, saliva or hair samples.' },
  minor: { name: 'Minor increase over minimal risk (low risk)', what: 'A little more than minimal risk: routine research on children and adolescents, research on people who cannot consent, a placebo or a proven intervention withheld or delayed, minimally invasive procedures such as a small blood sample, or a new diagnostic technique in pregnant or breastfeeding women.' },
  more: { name: 'More than minimal risk (high risk)', what: 'A significant increase in the probability of harm: any interventional study of a drug or device, or an invasive procedure such as a lumbar puncture, a biopsy, an endoscopy or intravenous sedation.' },
};

export const REVIEWS = {
  exempt: { name: 'Exemption from review', what: 'The proposal still goes to the committee, which decides whether to exempt it.' },
  expedited: { name: 'Expedited review', what: 'Reviewed by designated members of the committee instead of at a full meeting.' },
  full: { name: 'Full committee review', what: 'Reviewed at a meeting of the full committee.' },
};

/* ----------------------------------------------------------- answers --- */

export const SOURCES = [
  { value: 'new', label: 'New data or samples from participants' },
  { value: 'records', label: 'Existing records or leftover samples from routine care' },
  { value: 'public', label: 'Only published or public data (a systematic review, a meta-analysis or a public dataset)' },
];

export const PROCEDURES = [
  { value: 'talk', label: 'Interview, questionnaire, focus group or observation', risk: 'minimal' },
  { value: 'exam', label: 'Physical examination, anthropometry or blood pressure', risk: 'minimal' },
  { value: 'education', label: 'Health education, counselling or another behavioural intervention', risk: 'minimal' },
  { value: 'noninvasive', label: 'Urine, saliva or hair samples, or a routine chest X-ray', risk: 'minimal' },
  { value: 'blood', label: 'A small blood sample, by finger-prick or venepuncture', risk: 'minor' },
  { value: 'drug', label: 'A drug, vaccine or device given as part of the study', risk: 'more' },
  { value: 'invasive', label: 'An invasive procedure: biopsy, lumbar puncture, endoscopy or intravenous sedation', risk: 'more' },
];

export const VULNERABLE = [
  { value: 'children', short: 'children', label: 'Children or adolescents (under 18 years)' },
  { value: 'pregnant', short: 'pregnant or breastfeeding women', label: 'Pregnant or breastfeeding women' },
  { value: 'incapable', short: 'people who cannot consent', label: 'People who cannot consent for themselves (mental illness, cognitive impairment, unconsciousness)' },
  { value: 'tribal', short: 'tribal or marginalised communities', label: 'Tribal or other marginalised communities' },
  { value: 'dependent', short: 'students, employees or health workers', label: 'Students, employees, health workers or others in a hierarchy with the investigators' },
];

export const EXEMPT_KINDS = [
  { value: 'none', label: 'None of these' },
  { value: 'public-behaviour', label: 'Observation of public behaviour, recording nothing that identifies anyone' },
  { value: 'audit', label: 'A quality control or quality assurance audit in the institution' },
  { value: 'teaching', label: 'A comparison of teaching methods, curricula or classroom management' },
  { value: 'taste', label: 'A consumer acceptance study of taste and food quality' },
  { value: 'programme', label: 'Evaluation or monitoring of a government public health programme, with no individual identifiers' },
];

const SOURCE = byValue(SOURCES), PROC = byValue(PROCEDURES), VUL = byValue(VULNERABLE), EXEMPT = byValue(EXEMPT_KINDS);
const LOW_PROCS = new Set(['talk', 'exam', 'education']);

/* ------------------------------------------------------------ review --- */

/** Several institutions (ICMR operational guidelines of 2026; figures and rules that age stand here once). */
export const SINGLE_REVIEW = 'Several institutions: one ethics committee can review for all of them, if the sites agree on it and it is registered with the Department of Health Research or the CDSCO. It then reviews alone, and sites without a committee of their own can take part. Ask each institution whether it accepts this. Trials under the New Drugs and Clinical Trials Rules, 2019 are not covered yet (ICMR operational guidelines for single ethics review, 2026).';

/**
 * The risk category, type of review and consent to expect, with the reasons (each citing ICMR 2017).
 * a = { source, identifiable, procedures[], withhold, pregnantDx, deception, sensitive, literacy,
 *       vulnerable[], exemptKind, sites (more than one institution) }.
 * Returns { risk, review, why[], consent[], notes[], consentMode: 'written' | 'waiver' | 'ask', flags } or { error }.
 */
export function ethicsReview(a = {}) {
  if (!a || !SOURCE[a.source]) return { error: 'Choose what the study will use.' };
  const why = [], consent = [], notes = [];
  let risk, review, consentMode = 'written';
  const flags = { children: false, lar: false, literacy: false, drug: false, samples: false, tribal: false };
  const done = () => {
    if (a.sites && a.source !== 'public') notes.push(SINGLE_REVIEW);
    return { risk, review, why, consent, notes, consentMode, flags };
  };

  if (a.source === 'public') {
    risk = 'less'; review = 'exempt'; consentMode = 'waiver';
    why.push('Data in the public domain, systematic reviews and meta-analyses are less than minimal risk (Table 2.1) and can be exempted from review (Table 4.2).');
    consent.push('Consent: the committee can waive it for research on data in the public domain (section 5.7 and Box 5.2).');
    notes.push('Send the proposal to the committee even so: many journals ask for its letter granting the exemption.');
    return done();
  }

  if (a.source === 'records') {
    review = 'expedited';
    if (a.identifiable) {
      risk = 'minimal'; consentMode = 'ask';
      why.push('Records or samples that identify people carry an indirect risk: social or psychological harm if confidentiality fails (Table 2.1).');
      why.push('Research of no more than minimal risk can have expedited review (section 4.8).');
      consent.push('A waiver of consent is for research of less than minimal risk (section 5.7). Remove the identifiers before analysis and ask for the waiver, or plan to seek consent.');
    } else {
      risk = 'less'; consentMode = 'waiver';
      why.push('Anonymous records or samples are less than minimal risk (Table 2.1).');
      why.push('Research on non-identifiable records and leftover samples from routine care goes to expedited review (Table 4.2).');
      consent.push('Ask the committee to waive consent: retrospective records of people who cannot be identified or contacted, and anonymised samples or data, are among the situations where it can (section 5.7 and Box 5.2).');
    }
    notes.push('If the records are of children or another vulnerable group, the committee may still ask for full review.');
    notes.push('Get the written permission of whoever holds the records, such as the medical superintendent or the programme officer, as well.');
    return done();
  }

  const procs = list(a.procedures).filter((p) => PROC[p]);
  if (!procs.length) return { error: 'Tick what participants will go through.' };
  const vul = list(a.vulnerable).filter((v) => VUL[v]);
  const has = (v) => vul.includes(v), did = (p) => procs.includes(p);
  Object.assign(flags, { children: has('children'), lar: has('incapable'), literacy: !!a.literacy, drug: did('drug'), samples: did('blood') || did('noninvasive') || did('invasive'), tribal: has('tribal') });

  risk = procs.reduce((r, p) => higher(r, PROC[p].risk), 'minimal');
  if (risk === 'more') why.push('Any interventional study of a drug, vaccine or device, and invasive procedures such as a biopsy, a lumbar puncture, an endoscopy or intravenous sedation, are more than minimal risk (Table 2.1).');
  else if (did('blood')) why.push('A small blood sample is a minimally invasive procedure (brief pain, perhaps a small bruise): a minor increase over minimal risk (Table 2.1).');
  else why.push(`Interviews, observation, examination and non-invasive samples are minimal risk (Table 2.1).${did('education') ? ' A health education or counselling session usually adds little to that, but the committee judges it.' : ''}`);
  const bump = (cond, text) => { if (cond) { risk = higher(risk, 'minor'); why.push(text); } };
  bump(a.withhold, 'A placebo, or a proven intervention withheld or delayed in a control group, is a minor increase over minimal risk (Table 2.1).');
  bump(a.pregnantDx, 'A new diagnostic technique tried in pregnant or breastfeeding women is a minor increase over minimal risk (Table 2.1).');
  bump(has('children'), 'Routine research on children and adolescents is a minor increase over minimal risk (Table 2.1).');
  bump(has('incapable'), 'Research on people who cannot give consent is a minor increase over minimal risk (Table 2.1).');

  const ek = a.exemptKind && a.exemptKind !== 'none' && EXEMPT[a.exemptKind] ? a.exemptKind : null;
  if (ek) {
    const vulOk = vul.every((v) => ek === 'teaching' && v === 'dependent');
    if (!a.identifiable && risk === 'minimal' && procs.every((p) => LOW_PROCS.has(p)) && !a.deception && vulOk) {
      risk = 'less'; review = 'exempt'; consentMode = 'ask';
      why.push(`${EXEMPT[ek].label}: of less than minimal risk, with no linked identifiers, such a study can be exempted from review (Table 4.2).`);
      consent.push('The committee decides whether consent can be waived (section 5.7 and Box 5.2). Where it is needed, make the information sheet and form on the Consent tab.');
      if (has('dependent')) notes.push('Students taught or assessed by the investigators may feel obliged to take part: let someone else invite them, and make sure that refusing cannot affect their marks.');
    } else {
      notes.push('Exemption (Table 4.2) is for studies of less than minimal risk with no linked identifiers: with the answers above, this study does not qualify.');
    }
  }

  if (!review) {
    if (a.deception) { review = 'full'; why.push('Studies that deceive participants, or do not tell them the full purpose at the start, need full review (section 4.8).'); }
    if (RANK[risk] >= RANK.minor) { review = 'full'; why.push(risk === 'more' ? 'More than minimal risk needs full review (section 4.8).' : 'A minor increase over minimal risk needs full review (section 4.8).'); }
    if (vul.length) { review = 'full'; why.push(`Vulnerable participants (${vul.map((v) => VUL[v].short).join('; ')}) need full review even when the risk is minimal (section 4.8).`); }
    if (!review) { review = 'expedited'; why.push('Research of no more than minimal risk can have expedited review (section 4.8).'); }
  }

  if (a.identifiable) notes.push('Names or other identifiers kept with the data add an indirect risk if confidentiality fails (Table 2.1): keep them in a separate, locked key file, and limit who can see it.');
  if (a.sensitive) notes.push('Sensitive questions raise the harm a breach of confidentiality could do: say in the information sheet how answers will be kept private, and plan a referral for anyone who needs help.');

  if (review !== 'exempt') consent.push('Written informed consent from each participant, after they have read the information sheet or had it read to them (section 5).');
  if (has('children')) consent.push("Children: consent from a parent or legally acceptable representative (LAR), and the child's assent by age (Box 6.6). Under 7 years, the parent's or LAR's consent alone; 7 to 11 years, oral assent in the presence of the parent or LAR, recorded on a form; 12 to 17 years, written assent, signed by the parent or LAR as well.");
  if (has('incapable')) consent.push("People who cannot consent for themselves: consent from a legally acceptable representative, with the participant's own agreement as far as they can give it.");
  if (has('tribal')) consent.push("Seek the community's permission through its leaders before approaching anyone; that permission does not replace each person's own consent (sections 8.4.1, 8.4.2 and 10.4.6).");
  if (has('dependent') && review !== 'exempt') consent.push('Students, employees and health workers may feel obliged to agree: let someone outside their line of authority invite them, and make sure that refusing has no effect on marks or work.');
  if (a.literacy) consent.push('Participants who cannot read: an impartial literate witness is present throughout the consent discussion and signs the form, and the participant signs or gives a thumb impression (sections 5.3.6, 5.4.3 and 5.4.4).');
  consent.push('Give the information sheet and form in a language the participant understands (sections 5.2.1 and 5.3.2); most committees ask for the translation and a back-translation as well.');
  if (did('drug')) consent.push('For a trial of a drug, vaccine or device, follow the current CDSCO rules as well, including any audio-video recording of the consent process they require (section 5.3.8).');
  return done();
}

/** A sentence for the methods section, with [INSERT: ...] for the committee's name and reference. */
export function ethicsReport(res) {
  if (!res || res.error) return '';
  const ec = '[INSERT: name of the ethics committee]', ref = '([INSERT: reference number], dated [INSERT: date])';
  const first = res.review === 'exempt' ? `The ${ec} granted the study exemption from review ${ref}.` : `The ${ec} approved the study after ${res.review} review ${ref}.`;
  let consent;
  if (res.consentMode === 'waiver') consent = 'The committee waived the requirement for informed consent.';
  else if (res.consentMode === 'ask') consent = '[INSERT: Written informed consent was obtained from all participants, or: The committee waived the requirement for informed consent.]';
  else {
    const who = [
      res.flags.children ? "from a parent or legally acceptable representative of each child, with the child's assent from the age of 7 years" : '',
      res.flags.lar ? 'from a legally acceptable representative of each participant who could not consent' : '',
    ].filter(Boolean);
    consent = `Written informed consent was obtained from all participants${who.length ? `, or ${who.join(', and ')}` : ''}.`;
    if (res.flags.literacy) consent += ' Participants who could not read gave a thumb impression in the presence of an impartial witness.';
  }
  return `${first} ${consent} The study followed the ICMR National Ethical Guidelines for Biomedical and Health Research Involving Human Participants (2017).`;
}

/* ----------------------------------------------------------- consent --- */

/** The ten essential elements of an informed consent document (ICMR 2017, Box 5.1), in order, with the fields that carry each. */
export const ESSENTIAL = [
  { n: 1, name: 'A statement that the study is research', fields: [] },
  { n: 2, name: 'Purpose and methods, in simple language', fields: ['purpose', 'procedures'] },
  { n: 3, name: 'Duration, contacts, number of participants and how data are collected', fields: ['duration', 'number'] },
  { n: 4, name: 'Benefits to the participant, the community or others', fields: ['benefits'] },
  { n: 5, name: 'Foreseeable risks, discomfort or inconvenience', fields: ['risks'] },
  { n: 6, name: 'How far confidentiality can be kept, and its limits', fields: ['confidentiality'] },
  { n: 7, name: 'Payment or reimbursement for taking part', fields: ['payment'] },
  { n: 8, name: 'Free treatment and compensation for research-related injury', fields: ['injury'] },
  { n: 9, name: 'Freedom to take part or withdraw at any time without penalty', fields: [] },
  { n: 10, name: 'The research team and the ethics committee, with contacts', fields: ['pi', 'phone', 'ecName', 'ecContact'] },
];

const WHO = {
  adult: { you: 'you', your: 'your', You: 'You' },
  parent: { you: 'your child', your: "your child's", You: 'Your child' },
  lar: { you: 'the person you represent', your: "that person's", You: 'The person you represent' },
};
const COMP = '[INSERT: compensation for research-related injury, as approved by the ethics committee]';

/** Default wording, for the person the sheet is addressed to, of fields most studies can keep and edit. */
export function consentDefaults(who = 'adult') {
  if (who === 'parent') return {
    confidentiality: "Your child's information will be kept confidential. Your child's name will be replaced by a code number, and the list linking names to codes will be kept locked and seen only by the research team. Your child's name will not appear in any report or publication. Confidentiality can be broken only if the law requires it.",
    injury: `If your child is harmed because of taking part in this study, your child will be treated free of cost. ${COMP}`,
  };
  if (who === 'lar') return {
    confidentiality: "The participant's information will be kept confidential. Their name will be replaced by a code number, and the list linking names to codes will be kept locked and seen only by the research team. Their name will not appear in any report or publication. Confidentiality can be broken only if the law requires it.",
    injury: `If the participant is harmed because of taking part in this study, they will be treated free of cost. ${COMP}`,
  };
  return {
    confidentiality: 'Your information will be kept confidential. Your name will be replaced by a code number, and the list linking names to codes will be kept locked and seen only by the research team. Your name will not appear in any report or publication. Confidentiality can be broken only if the law requires it.',
    injury: `If you are harmed because you took part in this study, you will be treated free of cost. ${COMP}`,
  };
}

/** The fields with the defaults filled in where a field has never been set (undefined); an emptied field stays empty. */
export function withDefaults(f = {}, who = 'adult') {
  const out = { ...consentDefaults(who) };
  for (const [k, v] of Object.entries(f)) if (v !== undefined) out[k] = v;
  return out;
}

/** Each essential element with whether its fields are filled in: [{ n, name, ok }]. */
export const consentChecks = (f = {}, who = 'adult') => {
  const g = withDefaults(f, who);
  return ESSENTIAL.map((e) => ({ ...e, ok: e.fields.every((k) => filled(g[k])) }));
};

/**
 * The participant information sheet, the consent form and any assent forms, as blocks for docxBytes.
 * fields: { title, pi, designation, institution, phone, email, ecName, ecContact, purpose, procedures, duration,
 *      number, benefits, risks, confidentiality, payment, injury, samplesUse, alternatives, simple, childSteps };
 * confidentiality and injury take consentDefaults(who) while undefined.
 * o: { who: 'adult' | 'parent' | 'lar', witness, samples, recording, alternatives, assentOlder, assentYounger }
 */
export function consentBlocks(fields = {}, o = {}) {
  const who = WHO[o.who] ? o.who : 'adult';
  const w = WHO[who], f = withDefaults(fields, who);
  const B = [], p = (text, bold) => B.push({ kind: 'p', text, bold }), h = (text) => B.push({ kind: 'h2', text }), s = (text) => B.push({ kind: 'sign', text });
  const title = ins(f.title, 'title of the study');
  const pi = ins(f.pi, 'name of the principal investigator'), inst = ins(f.institution, 'institution');
  const line = '______________________________', short = '______________';

  B.push({ kind: 'title', text: who === 'parent' ? 'Information Sheet for Parents' : who === 'lar' ? 'Information Sheet for the Legally Acceptable Representative' : 'Participant Information Sheet' });
  p(`Study title: ${title}`, true);
  p(`Principal investigator: ${pi}${String(f.designation ?? '').trim() ? `, ${f.designation.trim()}` : ''}, ${inst}`);
  p('Version [INSERT: version number], dated [INSERT: date]');

  h('This is a research study');
  p(who === 'lar'
    ? 'The person you represent is invited to take part in a research study. Because they cannot decide for themselves now, we are asking you to decide for them. This sheet explains why the study is being done and what it would involve. Please read it, or have it read to you, and ask us about anything that is not clear. Take your time to decide.'
    : `${w.You} ${who === 'adult' ? 'are' : 'is'} invited to take part in a research study. This sheet explains why it is being done and what it would involve for ${w.you}. Please read it, or have it read to you, and ask us about anything that is not clear. Take your time to decide.`);

  h('Why is this study being done?');
  p(ins(f.purpose, 'purpose of the study, in simple words'));
  h(who === 'adult' ? 'What will happen if I take part?' : who === 'parent' ? 'What will happen if my child takes part?' : 'What will happen if they take part?');
  p(ins(f.procedures, 'what participants will do, step by step, including any samples or tests'));
  if (o.recording) p('Interviews will be audio-recorded only if you agree to it on the consent form. Recordings will be kept securely and destroyed after [INSERT: period].');
  h('How long will it take, and how many people will take part?');
  p(`${ins(f.duration, 'time each visit takes, the number of visits, and over how long')} About ${ins(f.number, 'number')} people will take part.`);
  h('What are the possible benefits?');
  p(ins(f.benefits, 'benefits to the participant, the community or others; say so if there is no direct benefit'));
  h('What are the possible risks or discomforts?');
  p(ins(f.risks, 'risks, discomfort or inconvenience, and what will be done about them'));
  h(who === 'adult' ? 'Will my information be kept private?' : 'Will the information be kept private?');
  p(ins(f.confidentiality, 'how records will be kept confidential, and the limits of confidentiality'));
  h(who === 'adult' ? 'Will I be paid, or will I have to pay?' : 'Will there be any payment or cost?');
  p(ins(f.payment, 'payment or reimbursement of travel and other expenses, or say there is none'));
  h(who === 'adult' ? 'What if I am harmed by taking part?' : who === 'parent' ? 'What if my child is harmed by taking part?' : 'What if they are harmed by taking part?');
  p(ins(f.injury, 'free treatment and compensation for research-related injury'));
  h(who === 'adult' ? 'Do I have to take part? Can I stop?' : 'Is taking part voluntary?');
  p(who === 'adult'
    ? 'No, you do not have to take part. You may refuse, or stop at any time, without giving a reason. Your treatment and any benefits you are entitled to will not be affected.'
    : `Yes. You may refuse, or withdraw ${w.you} at any time, without giving a reason. ${cap(w.your)} treatment and any benefits ${who === 'parent' ? 'your family is' : 'they are'} entitled to will not be affected.`);
  if (o.samples) {
    h('What will happen to the samples and data after the study?');
    p(ins(f.samplesUse, 'where samples and data will be stored, for how long, and that any future use needs ethics approval and the participant\'s agreement'));
  }
  if (o.alternatives) {
    h('What are the other choices?');
    p(ins(f.alternatives, 'the usual care or other options available without the study'));
  }
  h('Whom can I contact?');
  p(`For questions about the study: ${pi}, ${inst}; phone ${ins(f.phone, 'phone number')}${String(f.email ?? '').trim() ? `; email ${f.email.trim()}` : ''}.`);
  p(`For questions about ${who === 'adult' ? 'your' : 'the participant\'s'} rights, or to complain: ${ins(f.ecContact, 'Chairperson or Member Secretary of the ethics committee, with phone number')}, ${ins(f.ecName, 'name of the ethics committee')}.`);

  B.push({ kind: 'break' });
  B.push({ kind: 'title', text: who === 'parent' ? 'Informed Consent Form for Parents' : who === 'lar' ? 'Informed Consent Form for the Legally Acceptable Representative' : 'Informed Consent Form' });
  p(`Study title: ${title}`, true);
  p('Participant ID: ______________');
  p('Put your initials or thumb impression in each box.');
  const items = [
    'I confirm that I have read, or had read to me, the information sheet dated [INSERT: date] for this study. I have had the chance to ask questions, and they were answered to my satisfaction.',
    who === 'adult'
      ? 'I understand that taking part is voluntary, and that I may withdraw at any time without giving a reason, without my medical care or legal rights being affected.'
      : `I understand that taking part is voluntary, and that I may withdraw ${w.you} at any time without giving a reason, without ${w.your} medical care or legal rights being affected.`,
    `I understand that the research team, the ethics committee and the regulatory authorities may look at ${who === 'adult' ? 'my' : w.your} records for this study, and that ${who === 'adult' ? 'my' : w.your} identity will not be revealed in any report or publication.`,
    ...(o.samples ? [`I agree that ${who === 'adult' ? 'my' : w.your} samples and data may be stored and used for future research approved by an ethics committee.   Yes [   ]   No [   ]`] : []),
    ...(o.recording ? ['I agree to the interview being audio-recorded.   Yes [   ]   No [   ]'] : []),
    who === 'adult' ? 'I agree to take part in this study.' : `I agree to ${w.you} taking part in this study.`,
  ];
  items.forEach((t, i) => p(`${i + 1}. ${t}${/\[ {3}\]$/.test(t) ? '' : '   [   ]'}`));
  if (who === 'parent') { s(`Name of the child: ${line}`); s(`Name of the parent or legally acceptable representative: ${line}`); s(`Relationship to the child: ${short}`); }
  else if (who === 'lar') { s(`Name of the participant: ${line}`); s(`Name of the legally acceptable representative: ${line}`); s(`Relationship to the participant: ${short}`); }
  else s(`Name of the participant: ${line}`);
  s(`Signature or thumb impression: ${line}   Date: ${short}`);
  if (o.witness) {
    p('Impartial witness, when the participant or representative cannot read: I was present throughout the consent discussion. The information was explained accurately, and consent was given freely.');
    s(`Name of the impartial witness: ${line}`);
    s(`Signature: ${line}   Date: ${short}`);
  }
  s(`Name of the person obtaining consent: ${line}`);
  s(`Signature: ${line}   Date: ${short}`);

  const simple = ins(f.simple, 'what the study is about, in words a child understands');
  const steps = ins(f.childSteps, 'what the child will do, in simple words');
  if (who === 'parent' && o.assentOlder) {
    B.push({ kind: 'break' });
    B.push({ kind: 'title', text: 'Assent Form for Children Aged 12 to 17 Years' });
    p(`Study title: ${title}`, true);
    p(`We are doing a study ${simple}. Your parent or guardian has agreed that we may ask you to take part.`);
    p(`If you take part, ${steps}.`);
    p('Taking part is up to you. You can say no, or stop at any time, and nobody will be upset with you. You can ask us questions at any time.');
    p('I have understood what this study is about, and I agree to take part.   [   ]');
    s(`Name of the child: ${line}`);
    s(`Signature of the child: ${line}   Date: ${short}`);
    s(`Name of the parent or legally acceptable representative: ${line}`);
    s(`Signature or thumb impression: ${line}   Date: ${short}`);
    s(`Name of the person taking assent: ${line}`);
    s(`Signature: ${line}   Date: ${short}`);
  }
  if (who === 'parent' && o.assentYounger) {
    B.push({ kind: 'break' });
    B.push({ kind: 'title', text: 'Record of Oral Assent for Children Aged 7 to 11 Years' });
    p(`Study title: ${title}`, true);
    p('Read this to the child in a language the child understands, with the parent or legally acceptable representative present.');
    p(`"We are doing a study ${simple}. If you agree, ${steps}. You can say no, or stop at any time, and nobody will be upset with you. Do you have any questions? Would you like to take part?"`);
    p('The child agreed to take part:   Yes [   ]   No [   ]');
    s(`Name of the child: ${line}`);
    s(`Name of the person who took assent: ${line}`);
    s(`Signature: ${line}   Date: ${short}`);
    s(`Name of the parent or legally acceptable representative present: ${line}`);
    s(`Signature or thumb impression: ${line}   Date: ${short}`);
  }
  return B;
}

/* ------------------------------------------------------ registration --- */

/**
 * Whether and where to register. assigns: 'yes' | 'no' | 'unsure' (do the investigators assign people,
 * or groups, to an intervention to see its effect on health?); regulated: true for a drug, vaccine or
 * device trial under the drug law; review: true for a systematic review.
 * Returns { status: 'required' | 'unsure' | 'optional' | 'prospero', head, lines[] } or { error }.
 */
export function registrationAdvice({ assigns, regulated = false, review = false } = {}) {
  if (!['yes', 'no', 'unsure'].includes(assigns)) return { error: 'Answer whether the investigators assign the intervention.' };
  if (assigns === 'yes') {
    const lines = [
      'A study in which the investigators assign people, or groups such as villages or schools, to an intervention to see its effect on a health outcome is a clinical trial (ICMJE). Health education, behaviour change and changes in how care is delivered count, not only drugs and devices.',
      'Journals that follow the ICMJE recommendations consider a trial only if it was registered at or before the enrolment of the first participant.',
      'Register in the Clinical Trials Registry-India (CTRI), set up by ICMR in July 2007 (ICMR 2017, section 3.7); it is one of the primary registries of the WHO network.',
    ];
    if (regulated) lines.push('For trials under the drug law, registration in CTRI before enrolment has been mandatory since 15 June 2009 (ICMR 2017, section 3.7).');
    lines.push('Quote the registration number in the manuscript; journals check it.');
    return { status: 'required', head: 'Register the trial in CTRI before the first participant is enrolled', lines };
  }
  if (assigns === 'unsure') {
    return {
      status: 'unsure', head: 'If the investigators decide who gets the intervention, it is a trial: register it',
      lines: [
        'If the investigators decide who receives an intervention (even a training session, or a change in how a service runs) and measure its effect on health, it is a clinical trial (ICMJE): register it in CTRI before the first enrolment.',
        'If you only observe an intervention that others decided on, such as a programme already running, the study is observational, and registration is optional.',
      ],
    };
  }
  if (review) {
    return {
      status: 'prospero', head: 'Register the review protocol in PROSPERO',
      lines: ['A systematic review is registered in PROSPERO, the international register of systematic review protocols, before data extraction starts; trial registries are for primary studies.', 'Quote the PROSPERO number in the methods.'],
    };
  }
  return {
    status: 'optional', head: 'Registration is optional for this study',
    lines: [
      'Observational studies need not be registered (ICMJE), though registration is encouraged; ICMR 2017 (section 3.7.1) allows studies other than trials to be registered prospectively in CTRI.',
      'Some journals ask for registration of observational studies as well: check the target journal.',
    ],
  };
}

/** The 24 items of the WHO Trial Registration Data Set (version 1.3.1), with what each needs. */
export const TRDS = [
  { n: 1, item: 'Primary registry and trial identifying number', hint: 'given by the registry once the record is accepted' },
  { n: 2, item: 'Date of registration in primary registry', hint: 'given by the registry' },
  { n: 3, item: 'Secondary identifying numbers', hint: 'other numbers for this trial, such as a protocol or grant number, or none' },
  { n: 4, item: 'Source(s) of monetary or material support', hint: 'who funds the trial or supplies the intervention, or self-funded' },
  { n: 5, item: 'Primary sponsor', hint: 'the organisation that takes responsibility for the trial; for an investigator-initiated trial, usually the institution' },
  { n: 6, item: 'Secondary sponsor(s)', hint: 'others who share that responsibility, or none' },
  { n: 7, item: 'Contact for public queries', hint: 'name, address, phone and email' },
  { n: 8, item: 'Contact for scientific queries', hint: 'the principal investigator, with address, phone and email' },
  { n: 9, item: 'Public title', hint: 'the title in plain language' },
  { n: 10, item: 'Scientific title', hint: 'the title of the protocol, naming the design' },
  { n: 11, item: 'Countries of recruitment', hint: 'countries' },
  { n: 12, item: 'Health condition(s) or problem(s) studied', hint: 'the condition or problem' },
  { n: 13, item: 'Intervention(s)', hint: 'each arm, including the comparator, in enough detail to repeat it' },
  { n: 14, item: 'Key inclusion and exclusion criteria', hint: 'including age and sex' },
  { n: 15, item: 'Study type', hint: 'interventional; allocation, masking, assignment, purpose and phase' },
  { n: 16, item: 'Date of first enrolment', hint: 'anticipated date of the first enrolment' },
  { n: 17, item: 'Sample size', hint: 'target sample size' },
  { n: 18, item: 'Recruitment status', hint: 'recruitment status' },
  { n: 19, item: 'Primary outcome(s)', hint: 'the outcome, how it is measured and when' },
  { n: 20, item: 'Key secondary outcomes', hint: 'each secondary outcome with its time point' },
  { n: 21, item: 'Ethics review', hint: 'status, date of approval, and the committee\'s name and contact' },
  { n: 22, item: 'Completion date', hint: 'anticipated date of the last data collection' },
  { n: 23, item: 'Summary results', hint: 'added when the results are available' },
  { n: 24, item: 'IPD sharing statement', hint: 'whether de-identified individual participant data will be shared, what, when and how' },
];

/**
 * The registration worksheet: each TRDS item with what the study plan and the consent fields already give.
 * ctx: { title, pi, institution, phone, email, ecName, ecContact, population, intervention, comparison,
 *        outcome, time, design, sampleSize }
 */
export function trdsRows(ctx = {}) {
  const t = (k) => String(ctx[k] ?? '').trim();
  const contact = [t('pi') || '[INSERT: name]', t('institution') || '[INSERT: address]', t('phone') || '[INSERT: phone]', t('email') || '[INSERT: email]'].join('; ');
  const given = {
    5: t('institution'),
    7: t('pi') || t('phone') ? contact : '',
    8: t('pi') || t('phone') ? contact : '',
    10: t('title'),
    11: 'India',
    13: t('intervention') ? `Intervention: ${t('intervention')}. Comparator: ${t('comparison') || '[INSERT: comparator]'}.` : '',
    14: t('population') ? `Inclusion: ${t('population')}. Exclusion: [INSERT: exclusion criteria].` : '',
    15: t('design') ? `Interventional: ${t('design')}. [INSERT: masking, purpose and phase, if any]` : '',
    17: t('sampleSize'),
    18: 'Not yet recruiting',
    19: t('outcome') ? `${t('outcome')}${t('time') ? `, at ${t('time')}` : ''}. [INSERT: how it is measured]` : '',
    21: t('ecName') ? `Approved by ${t('ecName')} on [INSERT: date of approval]${t('ecContact') ? `; contact: ${t('ecContact')}` : ''}.` : '',
    23: 'Not yet available; added when the results are ready.',
  };
  return TRDS.map((r) => ({ ...r, value: given[r.n] || `[INSERT: ${r.hint}]`, fromPlan: !!given[r.n] }));
}

/** The worksheet as blocks for docxBytes. */
export const trdsBlocks = (rows, title = '') => [
  { kind: 'title', text: 'Trial Registration Worksheet' },
  { kind: 'p', text: `Study: ${title || '[INSERT: title of the study]'}`, bold: true },
  { kind: 'p', text: 'The 24 items of the WHO Trial Registration Data Set (version 1.3.1). CTRI asks for these and more: keep the protocol and the ethics approval letter at hand.' },
  ...rows.flatMap((r) => [{ kind: 'h2', text: `${r.n}. ${r.item}` }, { kind: 'p', text: r.value }]),
];
