/* Tool: ethics and registration. What to expect from the ethics committee under the ICMR 2017
 * guidelines (risk category, type of review, consent); the participant information sheet, consent
 * form and assent forms as a Word file; and trial registration in CTRI, with the WHO data set filled
 * in from the study plan. Answers and fields are kept in the study plan (plan.ethics). */
import { useState } from 'preact/hooks';
import { ethicsReview, ethicsReport, RISKS, REVIEWS, SOURCES, PROCEDURES, VULNERABLE, EXEMPT_KINDS, consentBlocks, consentChecks, consentDefaults, registrationAdvice, trdsRows, trdsBlocks } from '../../engine/ethics.js';
import { docxBytes, blocksText, DOCX_TYPE } from '../../engine/docx.js';
import { FRAMES, titleOptions } from '../../engine/question.js';
import { count } from '../../engine/format.js';
import { PageHead, Seg, Callout, TextField, SelectField, CopyButton, downloadText } from '../../ui/core.jsx';
import { DataTable, Report, Refs, Disclose } from '../../ui/results.jsx';
import { usePlan } from '../../ui/plan.jsx';
import { REFS } from '../refs.js';
import { pick, toolHref } from '../presets.js';
import { designById, designName } from '../designs.js';

const TABS = [{ value: 'review', label: 'Review category' }, { value: 'consent', label: 'Consent documents' }, { value: 'registration', label: 'Trial registration' }];
const has = (s) => !!String(s ?? '').trim();
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const list = (x) => (Array.isArray(x) ? x : []);
const planDesign = (plan) => { const id = obj(plan.design).id; return typeof id === 'string' && Object.hasOwn(designById, id) ? designById[id] : null; };
const planDesignName = (plan) => { const d = planDesign(plan); return d ? designName(d, plan.design.variant) : ''; };

/** The descriptive title the question tool would offer, when the plan has a question. */
function planTitle(plan) {
  const frame = plan.frame, vals = obj(obj(plan.values)[frame]);
  if (typeof frame !== 'string' || !Object.hasOwn(FRAMES, frame) || !Object.values(vals).some(has)) return '';
  return titleOptions(frame, vals, { designName: planDesignName(plan), place: plan.place || '', measure: plan.measure || 'prevalence' })[0].text;
}

/** Answers to start from, read from the design in the plan. */
function startReview(plan) {
  const id = plan.design?.id;
  if (id === 'srma' || id === 'narrative') return { source: 'public' };
  if (id === 'ecological' || (id === 'cohort' && plan.design?.variant === 'retrospective')) return { source: 'records' };
  return { source: 'new', procedures: ['talk'] };
}

function NoteList({ title, items }) {
  const xs = items.filter(Boolean);
  if (!xs.length) return null;
  return (
    <div>
      <h3 class="sub">{title}</h3>
      <ul class="checks">{xs.map((c) => <li class={c.ok === true ? 'ok' : c.ok === false ? 'no' : 'info'}><span class="mk">{c.ok === true ? 'OK' : c.ok === false ? 'To do' : 'Note'}</span><span>{c.text}</span></li>)}</ul>
    </div>
  );
}

function Check({ label, checked, onChange }) {
  return <label class="check"><input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.currentTarget.checked)} /> {label}</label>;
}

function Area({ id, label, value, onInput, rows = 3, placeholder, hint, reset }) {
  return (
    <div class="field">
      <label for={id}>{label}</label>
      <textarea id={id} rows={rows} value={value} onInput={(e) => onInput(e.currentTarget.value)} placeholder={placeholder} />
      {hint || reset ? <p class="small hintrow">{hint ? <span>{hint}</span> : null}{reset ? <button type="button" class="btn ghost small" onClick={reset}>Use the standard wording</button> : null}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------ review --- */

const FLAGS = [
  ['identifiable', 'Names or other identifiers will be recorded with the data'],
  ['literacy', 'Some participants may not be able to read'],
  ['sensitive', 'Questions on sensitive matters (sexual behaviour, substance use, violence, HIV or mental health)'],
  ['withhold', 'A control group gets a placebo, or a proven intervention is withheld or delayed'],
  ['deception', 'Participants will not be told the full purpose at the start'],
];

function ReviewPanel({ a, set, plan, res }) {
  const toggle = (key, v, on) => { const s = new Set(list(a[key])); if (on) s.add(v); else s.delete(v); set({ [key]: [...s] }); };
  const dn = planDesignName(plan);
  return (
    <>
      <section class="panel stack" aria-labelledby="er-h">
        <h2 id="er-h">About the study</h2>
        {dn ? <p class="small" style="margin:0">Your study plan names {/^[aeiou]/i.test(dn) ? 'an' : 'a'} {dn.toLowerCase()}.</p> : null}
        <fieldset class="q">
          <legend>What will the study use?</legend>
          <div class="choices">
            {SOURCES.map((o) => <button type="button" aria-pressed={a.source === o.value ? 'true' : 'false'} onClick={() => set({ source: o.value })}><span class="t">{o.label}</span></button>)}
          </div>
        </fieldset>
        {a.source === 'records' ? <div class="checklist"><Check label="The records or samples carry names or other identifiers" checked={a.identifiable} onChange={(v) => set({ identifiable: v })} /></div> : null}
        {a.source === 'new' ? (
          <>
            <fieldset class="q">
              <legend>What will participants go through? Tick all that apply.</legend>
              <div class="checklist">{PROCEDURES.map((o) => <Check label={o.label} checked={list(a.procedures).includes(o.value)} onChange={(v) => toggle('procedures', o.value, v)} />)}</div>
            </fieldset>
            <fieldset class="q">
              <legend>Are any participants in these groups?</legend>
              <div class="checklist">{VULNERABLE.map((o) => <Check label={o.label} checked={list(a.vulnerable).includes(o.value)} onChange={(v) => toggle('vulnerable', o.value, v)} />)}</div>
            </fieldset>
            <fieldset class="q">
              <legend>Does any of this apply?</legend>
              <div class="checklist">
                {FLAGS.map(([k, label]) => <Check label={label} checked={a[k]} onChange={(v) => set({ [k]: v })} />)}
                {list(a.vulnerable).includes('pregnant') ? <Check label="A new diagnostic technique is tried in pregnant or breastfeeding women" checked={a.pregnantDx} onChange={(v) => set({ pregnantDx: v })} /> : null}
              </div>
            </fieldset>
            <SelectField label="Is the study one of these kinds?" value={a.exemptKind || 'none'} onChange={(v) => set({ exemptKind: v })} options={EXEMPT_KINDS} hint="ICMR 2017 (Table 4.2) allows exemption for these, when there is nothing that identifies participants" />
          </>
        ) : null}
      </section>
      {res.error ? <Callout kind="warn" mark="Check"><p>{res.error}</p></Callout> : <ReviewResult res={res} a={a} />}
    </>
  );
}

function ReviewResult({ res, a }) {
  const r = RISKS[res.risk], v = REVIEWS[res.review];
  const trial = list(a.procedures).some((p) => p === 'drug' || p === 'invasive' || p === 'education') || a.withhold;
  const send = [
    { text: "The committee's application form, with the declarations and conflict-of-interest statements it asks for." },
    { text: 'The protocol, with the questionnaire or case record form.' },
    res.consentMode === 'waiver'
      ? { text: 'A request to waive consent, saying how the study meets section 5.7 and Box 5.2.' }
      : { text: 'The participant information sheet and consent form in English and in each language participants use, with the back-translations (Consent documents tab).' },
    res.flags.children ? { text: 'Assent forms for children aged 7 years or more (Consent documents tab).' } : null,
    a.source === 'records' ? { text: 'Written permission from whoever holds the records or samples.' } : null,
    { text: "The investigators' brief CVs, with any training in research ethics or good clinical practice the committee asks for." },
    trial ? { text: 'If participants are assigned to an intervention, the trial must be registered in CTRI before the first enrolment (Trial registration tab).' } : null,
  ];
  return (
    <section class="panel stack result-panel" aria-labelledby="err-h" aria-live="polite">
      <div>
        <h2 id="err-h" style="margin-bottom:6px">Expect {v.name.toLowerCase()}</h2>
        <p class="verdict-line mono">The committee decides (ICMR 2017, section 4.8)</p>
      </div>
      <div>
        <h3 class="sub">Risk: {r.name}</h3>
        <p class="small" style="margin:0">{r.what}</p>
      </div>
      <div>
        <h3 class="sub">Review: {v.name}</h3>
        <p class="small" style="margin:0">{v.what}</p>
      </div>
      <h3 class="sub">Why</h3>
      <ul class="tight">{res.why.map((w) => <li class="small">{w}</li>)}</ul>
      <h3 class="sub">Consent</h3>
      <ul class="tight">{res.consent.map((c) => <li class="small">{c}</li>)}</ul>
      <NoteList title="Also" items={res.notes.map((text) => ({ text }))} />
      <h3 class="sub">What to send the committee</h3>
      <ul class="tight">{send.filter(Boolean).map((x) => <li class="small">{x.text}</li>)}</ul>
      <Report label="For your methods section, once approved" text={ethicsReport(res)} />
      <h3>References</h3>
      <Refs ids={['icmr2017']} refs={REFS} />
    </section>
  );
}

/* ----------------------------------------------------------- consent --- */

const mark = (s) => String(s).split(/(\[INSERT:[^\]]*\])/).map((x) => (/^\[INSERT:/.test(x) ? <mark class="ins">{x}</mark> : x));

function DocPreview({ blocks }) {
  return (
    <div class="docprev" tabindex="0" role="region" aria-label="Preview of the document">
      {blocks.map((b) => (b.kind === 'title' ? <p class="dt">{b.text}</p>
        : b.kind === 'h2' ? <h4>{b.text}</h4>
        : b.kind === 'break' ? <hr />
        : <p class={b.kind === 'sign' ? 'sign' : undefined}>{b.bold ? <strong>{mark(b.text)}</strong> : mark(b.text)}</p>))}
    </div>
  );
}

const WHO_OPTS = [{ value: 'adult', label: 'Adult participants' }, { value: 'parent', label: 'Parents of children' }, { value: 'lar', label: 'Representatives (LAR)' }];

function ConsentPanel({ E, setE, plan, res, a }) {
  const c = obj(E.consent);
  const o0 = obj(E.opts);
  const flags = res.error ? {} : res.flags;
  const o = {
    who: o0.who || (flags.children ? 'parent' : flags.lar ? 'lar' : 'adult'),
    witness: o0.witness ?? !!a.literacy,
    samples: o0.samples ?? !!flags.samples,
    recording: o0.recording ?? false,
    alternatives: o0.alternatives ?? (!!flags.drug || !!a.withhold),
    assentOlder: o0.assentOlder ?? !!flags.children,
    assentYounger: o0.assentYounger ?? !!flags.children,
  };
  const setC = (patch) => setE({ consent: { ...c, ...patch } });
  const setO = (patch) => setE({ opts: { ...o0, ...patch } });
  const d = consentDefaults(o.who);
  const val = (k) => (c[k] === undefined && d[k] !== undefined ? d[k] : c[k] ?? '');
  const fld = (k) => ({ value: val(k), onInput: (v) => setC({ [k]: v }) });
  const title = planTitle(plan);
  const blocks = consentBlocks(c, o);
  const checks = consentChecks(c, o.who);
  const okN = checks.filter((x) => x.ok).length;
  const [msg, setMsg] = useState('');
  const assent = o.who === 'parent' && (o.assentOlder || o.assentYounger);
  const save = () => setMsg(downloadText('information-sheet-and-consent.docx', docxBytes(blocks, { title: 'Participant information sheet and consent form' }), DOCX_TYPE) ? 'Saved information-sheet-and-consent.docx.' : 'This browser did not allow the download; copy the text instead.');
  return (
    <>
      <section class="panel stack" aria-labelledby="ec-h">
        <h2 id="ec-h">The study and the team</h2>
        <TextField label="Title of the study" {...fld('title')} placeholder="Anaemia and adherence to iron and folic acid among adolescent girls in Sundaragada district" />
        {title && title !== c.title ? <div><button type="button" class="btn ghost small" onClick={() => setC({ title })}>Use the title from my study plan</button></div> : null}
        <div class="fields">
          <TextField label="Principal investigator" {...fld('pi')} placeholder="Dr [name]" />
          <TextField label="Designation" {...fld('designation')} placeholder="Assistant Professor, Community Medicine" />
        </div>
        <TextField label="Institution" {...fld('institution')} placeholder="Government Medical College and Hospital, Sundaragada" />
        <div class="fields">
          <TextField label="Phone" {...fld('phone')} placeholder="Mobile number for participants" />
          <TextField label="Email (optional)" {...fld('email')} />
        </div>
        <div class="fields">
          <TextField label="Ethics committee" {...fld('ecName')} placeholder="Institutional Ethics Committee, [institution]" />
          <TextField label="Committee contact" {...fld('ecContact')} placeholder="Member Secretary, [name], [phone]" />
        </div>
      </section>

      <section class="panel stack" aria-labelledby="ec2-h">
        <h2 id="ec2-h">Who reads it, and what it covers</h2>
        <Seg label="Addressed to" value={o.who} onChange={(v) => setO({ who: v })} options={WHO_OPTS} />
        <div class="checklist">
          <Check label="Some participants may not be able to read (impartial witness and thumb impression)" checked={o.witness} onChange={(v) => setO({ witness: v })} />
          <Check label="Samples or data will be stored for future use" checked={o.samples} onChange={(v) => setO({ samples: v })} />
          <Check label="Interviews will be audio-recorded" checked={o.recording} onChange={(v) => setO({ recording: v })} />
          <Check label="The study tests an intervention (say what the other choices are)" checked={o.alternatives} onChange={(v) => setO({ alternatives: v })} />
          {o.who === 'parent' ? <Check label="Children aged 12 to 17: written assent form" checked={o.assentOlder} onChange={(v) => setO({ assentOlder: v })} /> : null}
          {o.who === 'parent' ? <Check label="Children aged 7 to 11: record of oral assent" checked={o.assentYounger} onChange={(v) => setO({ assentYounger: v })} /> : null}
        </div>
        {o.who === 'parent' ? <p class="small" style="margin:0">Under 7 years, the parent's consent alone; no assent form (ICMR 2017, Box 6.6).</p> : null}
        <h3>In simple words</h3>
        <Area id="ec-purpose" label="Why the study is being done" {...fld('purpose')} placeholder="To find out how many adolescent girls in our district have anaemia, and how many take the weekly iron and folic acid tablet." />
        <Area id="ec-proc" label="What participants will do" {...fld('procedures')} rows={4} placeholder="You will answer questions about your diet and the iron tablets, which takes about 20 minutes. A drop of blood will be taken from your fingertip to measure haemoglobin." />
        <div class="fields">
          <TextField label="Time and visits" {...fld('duration')} placeholder="One visit of about 30 minutes." />
          <TextField label="Number of participants" {...fld('number')} placeholder="380" />
        </div>
        <Area id="ec-ben" label="Benefits" {...fld('benefits')} placeholder="You will learn your haemoglobin level, and girls with anaemia will be referred for free treatment. The findings will help the district plan the programme." />
        <Area id="ec-risk" label="Risks or discomforts" {...fld('risks')} placeholder="A brief prick at the fingertip, which may hurt a little. No other risk is expected." />
        <Area id="ec-conf" label="Confidentiality" {...fld('confidentiality')} rows={4} reset={c.confidentiality !== undefined ? () => setC({ confidentiality: undefined }) : null} />
        <Area id="ec-pay" label="Payment or costs" {...fld('payment')} placeholder="You will not be paid, and the study costs you nothing." />
        <Area id="ec-inj" label="Treatment and compensation for injury" {...fld('injury')} reset={c.injury !== undefined ? () => setC({ injury: undefined }) : null} />
        {o.samples ? <Area id="ec-samp" label="Storage and future use of samples and data" {...fld('samplesUse')} placeholder="Samples will be stored at [place] for [period] and used for other research only with ethics approval and your agreement." /> : null}
        {o.alternatives ? <Area id="ec-alt" label="Other choices" {...fld('alternatives')} placeholder="If you do not take part, you will receive the usual care at the health centre." /> : null}
        {assent ? (
          <>
            <TextField label="For the child: what the study is about" {...fld('simple')} placeholder="to find out if girls your age have enough blood" hint={'Completes the sentence "We are doing a study ..."'} />
            <TextField label="For the child: what will happen" {...fld('childSteps')} placeholder="we will ask you some questions and take a drop of blood from your finger" hint={'Completes "If you take part, ..."'} />
          </>
        ) : null}
      </section>

      <section class="panel stack result-panel" aria-labelledby="ecr-h" aria-live="polite">
        <div>
          <h2 id="ecr-h" style="margin-bottom:6px">{okN === 10 ? 'All ten essential elements are filled in' : `${count(okN)} of 10 essential elements filled in`}</h2>
          <p class="verdict-line mono">ICMR 2017, Box 5.1; [INSERT] marks what is left</p>
        </div>
        <div class="btn-row">
          <button type="button" class="btn" onClick={save}>Download as Word (.docx)</button>
          <CopyButton text={() => blocksText(blocks)} label="Copy the text" />
        </div>
        {msg ? <p class="small" role="status">{msg}</p> : null}
        <NoteList title="Box 5.1 elements" items={checks.filter((x) => !x.ok).map((x) => ({ ok: false, text: `${x.n}. ${x.name}` }))} />
        <Disclose title="Preview the documents">
          <DocPreview blocks={blocks} />
        </Disclose>
        <NoteList title="Before you submit" items={[
          { text: 'Translate the documents into the language participants use, such as Odia, and have them translated back; give the committee both (ICMR 2017, sections 5.2.1 and 5.3.2).' },
          { text: 'Number and date each version; the committee approves a version, and that version is the one you use.' },
          o.witness ? { text: 'The impartial witness can read and is present throughout the consent discussion (sections 5.3.6 and 5.4.3); choose someone independent of the research team.' } : null,
        ]} />
        <h3>References</h3>
        <Refs ids={['icmr2017']} refs={REFS} />
      </section>
    </>
  );
}

/* ------------------------------------------------------ registration --- */

const ASSIGN_OPTS = [
  { value: 'yes', label: 'Yes: the investigators assign people, or groups, to an intervention' },
  { value: 'unsure', label: 'Not sure' },
  { value: 'no', label: 'No: the study observes, without assigning anything' },
];

function RegistrationPanel({ E, setE, plan }) {
  const reg = obj(E.reg);
  const d = planDesign(plan);
  const fam = d?.family;
  const assigns = reg.assigns || (fam === 'trials' ? 'yes' : fam === 'evaluations' ? 'unsure' : fam ? 'no' : '');
  const setR = (patch) => setE({ reg: { ...reg, ...patch } });
  const adv = registrationAdvice({ assigns, regulated: !!reg.regulated, review: d?.id === 'srma' });
  const c = obj(E.consent);
  const pico = obj(obj(plan.values).pico);
  const rows = trdsRows({ title: c.title || planTitle(plan), pi: c.pi, institution: c.institution, phone: c.phone, email: c.email, ecName: c.ecName, ecContact: c.ecContact, population: pico.P, intervention: pico.I, comparison: pico.C, outcome: pico.O, time: pico.T, design: d ? planDesignName(plan) : '', sampleSize: reg.sampleSize });
  const fromPlan = rows.filter((r) => r.fromPlan).length;
  const [msg, setMsg] = useState('');
  const save = () => setMsg(downloadText('trial-registration-worksheet.docx', docxBytes(trdsBlocks(rows, c.title || planTitle(plan)), { title: 'Trial registration worksheet' }), DOCX_TYPE) ? 'Saved trial-registration-worksheet.docx.' : 'This browser did not allow the download; copy the text instead.');
  const worksheet = adv.status === 'required' || adv.status === 'unsure';
  return (
    <>
      <section class="panel stack" aria-labelledby="rg-h">
        <h2 id="rg-h">Is it a clinical trial?</h2>
        <fieldset class="q">
          <legend>Do the investigators assign participants, or groups such as villages or schools, to an intervention, to see its effect on health?</legend>
          <p class="small qhint">Drugs and devices, but also health education, behaviour change, training and changes in how a service runs.</p>
          <div class="choices">
            {ASSIGN_OPTS.map((x) => <button type="button" aria-pressed={assigns === x.value ? 'true' : 'false'} onClick={() => setR({ assigns: x.value })}><span class="t">{x.label}</span></button>)}
          </div>
        </fieldset>
        {assigns === 'yes' ? <div class="checklist"><Check label="A trial of a drug, vaccine or device under the drug law, which needs the regulator's permission" checked={reg.regulated} onChange={(v) => setR({ regulated: v })} /></div> : null}
        {worksheet ? <TextField label="Target sample size, for the worksheet" value={reg.sampleSize || ''} onInput={(v) => setR({ sampleSize: v })} placeholder="2 arms of 190 (380 in all)" /> : null}
      </section>
      {adv.error ? <Callout mark="Start"><p>Answer the question above. If your study plan names a design, the answer starts from it.</p></Callout> : (
        <section class="panel stack result-panel" aria-labelledby="rgr-h" aria-live="polite">
          <div>
            <h2 id="rgr-h" style="margin-bottom:6px">{adv.head}</h2>
            <p class="verdict-line mono">{adv.status === 'required' ? 'CTRI, before the first enrolment' : adv.status === 'prospero' ? 'PROSPERO' : adv.status === 'unsure' ? 'Decide before the first enrolment' : 'Optional; encouraged'}</p>
          </div>
          <ul class="tight">{adv.lines.map((l) => <li class="small">{l}</li>)}</ul>
          {worksheet ? (
            <>
              <h3>The WHO data set: what to enter</h3>
              <p class="small" style="margin:0">{count(fromPlan)} of the 24 items come from your study plan and the Consent documents tab; [INSERT] marks the rest.</p>
              <DataTable wrap caption="WHO Trial Registration Data Set (version 1.3.1)" columns={['Item', 'What to enter']} rows={rows.map((r) => [`${r.n}. ${r.item}`, { text: r.value, cls: 'wn' }])} add={false} />
              <div class="btn-row"><button type="button" class="btn" onClick={save}>Download the worksheet (.docx)</button></div>
              {msg ? <p class="small" role="status">{msg}</p> : null}
              <p class="small">CTRI asks for these items and more, such as each site and its investigator: keep the protocol and the committee's approval letter at hand. Fill in the research question in the <a href={toolHref('question', { tab: 'frame' })}>Research Question Builder</a> to carry the population, intervention and outcome across.</p>
            </>
          ) : null}
          <h3>References</h3>
          <Refs ids={adv.status === 'required' || adv.status === 'unsure' ? ['icmjeTrials', 'whoTrds', 'ctri', 'icmr2017'] : adv.status === 'prospero' ? ['icmjeTrials'] : ['icmjeTrials', 'icmr2017']} refs={REFS} />
        </section>
      )}
    </>
  );
}

export default function EthicsTool({ preset, config }) {
  const [tab, setTab] = useState(() => pick(preset, 'ethics', 'tab', 'review'));
  const [plan, update] = usePlan(config?.id || 'research');
  const E = obj(plan.ethics);
  const setE = (patch) => update({ ethics: { ...E, ...patch } });
  const a = obj(E.review).source ? obj(E.review) : startReview(plan);
  const setA = (patch) => setE({ review: { ...a, ...patch } });
  const res = ethicsReview(a);
  return (
    <div>
      <PageHead crumbs={[{ label: 'Tools', href: '#/' }, { label: 'Prepare' }]} title="Ethics and Registration"
        lede="What to expect from the ethics committee under the ICMR 2017 guidelines, the participant information sheet and consent forms as a Word file, and trial registration in CTRI with the WHO data set filled in from your study plan." />
      <div class="stack">
        <div><Seg wide value={tab} onChange={setTab} options={TABS} /></div>
        {tab === 'review' ? <ReviewPanel a={a} set={setA} plan={plan} res={res} />
          : tab === 'consent' ? <ConsentPanel E={E} setE={setE} plan={plan} res={res} a={a} />
          : <RegistrationPanel E={E} setE={setE} plan={plan} />}
      </div>
    </div>
  );
}
