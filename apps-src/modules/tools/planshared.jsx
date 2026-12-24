/* Small pieces shared by the planning tools that keep their entries in the study plan (trials;
 * qualitative and mixed methods): safe reading of what is saved, a text box with its hint, the Word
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

/** Buttons that save blocks as a Word file, or copy them as text. */
export function SaveWord({ blocks, file, title, label = 'Download as Word (.docx)' }) {
  const [msg, setMsg] = useState('');
  const save = () => setMsg(downloadText(file, docxBytes(blocks, { title }), DOCX_TYPE) ? `Saved ${file}.` : 'This browser did not allow the download; copy the text instead.');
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
