/* Small pieces shared by the tools that keep their entries in the study plan (trials; stepped-wedge
 * trials; qualitative and mixed methods; critical appraisal; GRADE; reporting checklists): safe reading of
 * what is saved, text boxes, the rows of a checklist, the button that asks before it clears, the Word
 * download, and the links to the other steps. */
import { useState } from 'preact/hooks';
import { docxBytes, blocksText, DOCX_TYPE } from '../../engine/docx.js';
import { CopyButton, Icon, downloadText, useGrow } from '../../ui/core.jsx';
import { toolHref } from '../presets.js';

// A saved plan may be damaged, or come from another version: read each value as the kind it should be.
export const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
export const list = (x) => (Array.isArray(x) ? x : []);
export const str = (x) => (typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '');
export const has = (x) => str(x).trim() !== '';
/** The title given in the ethics tool, for the heading of Word files. */
export const studyTitle = (plan) => str(obj(obj(plan.ethics).consent).title);

/** A pasted draft. It stays in memory while the app is open, so that the tools that read a draft share it, and is never stored. */
let pasted = '';
export function useDraft() {
  const [text, setText] = useState(pasted);
  return [text, (t) => { pasted = t; setText(t); }];
}

export function Area({ id, label, value, onInput, hint, rows = 3, placeholder }) {
  const box = useGrow(value);
  return (
    <div class="field long">
      <label for={id}>{label}</label>
      <textarea ref={box} id={id} rows={rows} value={value} placeholder={placeholder} aria-describedby={hint ? `${id}-h` : undefined} onInput={(e) => onInput(e.currentTarget.value)} />
      {hint ? <div class="hint" id={`${id}-h`}>{hint}</div> : null}
    </div>
  );
}

/** A button that asks once more before it clears what was typed. */
export function Clear({ label, yes, no = 'Keep them', onClear }) {
  const [asked, setAsked] = useState(false);
  if (!asked) return <div><button type="button" class="btn ghost small" onClick={() => setAsked(true)}>{label}</button></div>;
  return (
    <div class="btn-row" role="group" aria-label={`${label}?`}>
      <button type="button" class="btn primary small" onClick={() => { setAsked(false); onClear(); }}>{yes}</button>
      <button type="button" class="btn ghost small" onClick={() => setAsked(false)}>{no}</button>
    </div>
  );
}

/** A box for a short text that grows with it: a reason, a place, a footnote. */
export function Note({ label, value, onInput, placeholder }) {
  const box = useGrow(value);
  return <textarea ref={box} class="note" rows={1} aria-label={label} placeholder={placeholder} value={value} onInput={(e) => onInput(e.currentTarget.value)} />;
}

/** Entries of a checklist, each with a box for the place where it is reported: [{ id or n, name, what, link }]. */
export function WhereList({ items, prefix = '', where, setWhere }) {
  return (
    <div class="ckl">{items.map((x) => {
      const id = x.id || `${prefix}${x.n}`;
      return (
        <div class="ckrow">
          <p><strong>{x.n}</strong> {x.name}</p>
          <p class="small">{x.what}{x.link ? <> <a href={x.link.href}>{x.link.label}</a></> : null}</p>
          <input type="text" aria-label={`Item ${x.n}, ${x.name}: reported in`} placeholder="Page or section" value={str(where[id])} onInput={(e) => setWhere({ ...where, [id]: e.currentTarget.value })} />
        </div>
      );
    })}</div>
  );
}

/** A text with its places to fill in, [INSERT: ...], marked. */
export const mark = (s) => String(s).split(/(\[INSERT:[^\]]*\])/).map((x) => (/^\[INSERT:/.test(x) ? <mark class="ins">{x}</mark> : x));

/** The blocks of a Word file as they will read. */
export function DocPreview({ blocks }) {
  return (
    <div class="docprev" tabindex="0" role="region" aria-label="Preview of the document">
      {blocks.map((b) => (b.kind === 'title' ? <p class="dt">{b.text}</p>
        : b.kind === 'h1' || b.kind === 'h2' ? <h4>{b.text}</h4>
        : b.kind === 'break' ? <hr />
        : b.kind === 'table' ? (b.rows || []).map((r) => <p>{r.map((c, i) => <>{i ? ': ' : ''}{mark(typeof c === 'object' && c ? [c.lead, c.text].filter(Boolean).join(' ') : c)}</>)}</p>)
        : <p class={b.kind === 'sign' ? 'sign' : undefined}>{b.kind === 'bullet' ? '\u2022 ' : ''}{b.lead ? <strong>{b.lead}</strong> : null}{b.bold ? <strong>{mark(b.text)}</strong> : mark(b.text)}</p>))}
    </div>
  );
}

/** Buttons that save blocks as a Word file, or copy them as text. */
export function SaveWord({ blocks, file, title, label = 'Download as Word (.docx)', layout }) {
  const [msg, setMsg] = useState('');
  const save = () => setMsg(downloadText(file, docxBytes(blocks, { title, layout }), DOCX_TYPE) ? `Saved ${file}.` : 'This browser did not allow the download; copy the text instead.');
  return (
    <>
      <div class="btn-row">
        <button type="button" class="btn primary" onClick={save}>{label}</button>
        <CopyButton text={() => blocksText(blocks)} label="Copy the text" />
      </div>
      {msg ? <p class="small" role="status">{msg}</p> : null}
    </>
  );
}

/** Links to the other steps of a study: [[tool, preset, title, what it does]], for the tools this app has. */
export function StepLinks({ modules, title, steps }) {
  const ready = steps.filter(([id]) => list(modules).some((m) => m.id === id && m.status === 'ready'));
  if (!ready.length) return null;
  return (
    <section class="panel" aria-labelledby="os-h">
      <h2 id="os-h">{title}</h2>
      <ul class="handovers">
        {ready.map(([id, preset, t, text]) => <li><a class="handover" href={toolHref(id, preset)}><span class="t">{t}</span><span class="d">{text}</span><Icon name="arrow" /></a></li>)}
      </ul>
    </section>
  );
}
