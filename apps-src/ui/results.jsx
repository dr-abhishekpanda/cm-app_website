/* Result building blocks: tables that copy cleanly into Word or Excel, report sentences,
 * and the method note every result carries. */
import { useState, useLayoutEffect, useRef } from 'preact/hooks';
import { Icon, CopyButton } from './core.jsx';
import { AddToResults, notebookHtml } from './notebook.jsx';

/** Marks a frame whose table is wider than it is: the first column then stays in view (app.css), and the arrow keys can scroll it. */
function useScrolls() {
  const frame = useRef(null);
  useLayoutEffect(() => {
    const look = () => {
      const el = frame.current;
      if (!el) return;
      el.classList.remove('scrolls'); // measured without it: it makes the first column narrower, and the table would be marked every other time
      const on = el.scrollWidth > el.clientWidth + 1;
      el.classList.toggle('scrolls', on);
      if (on) el.setAttribute('tabindex', '0'); else el.removeAttribute('tabindex');
    };
    look();
    window.addEventListener('resize', look);
    return () => window.removeEventListener('resize', look);
  });
  return frame;
}

/** A results table with a "Copy table" button that puts tab-separated text on the clipboard.
 * wrap: let the row labels and headings wrap, so a narrow table fits a phone without scrolling;
 * wrap="all" lets every cell wrap, for tables of words. */
export function DataTable({ columns, rows, caption, note, numeric = [], add = true, wrap = false }) {
  const plain = rows.map((r) => r.map((c) => String(typeof c === 'object' && c?.text !== undefined ? c.text : c ?? '')));
  const tsv = [columns.join('\t'), ...plain.map((r) => r.join('\t'))].join('\n');
  const item = { kind: 'table', title: caption || '', columns, rows: plain, note: note || '' }, frame = useScrolls();
  return (
    <div class="restable">
      <div class="tablewrap" ref={frame}>
        <table class={`table compact${wrap ? ' wrap1' : ''}${wrap === 'all' ? ' wrapall' : ''}`}>
          {caption ? <caption><span>{caption}</span></caption> : null}
          <thead><tr>{columns.map((c, i) => <th scope="col" class={numeric.includes(i) ? 'num' : undefined}>{c}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => <tr>{r.map((c, i) => {
              const v = typeof c === 'object' && c?.text !== undefined ? c : { text: c };
              return i === 0 ? <th scope="row" class={v.cls}>{v.text}</th> : <td class={[numeric.includes(i) ? 'num' : '', v.cls || ''].join(' ').trim() || undefined}>{v.text}</td>;
            })}</tr>)}
          </tbody>
        </table>
      </div>
      <div class="copyrow">
        {note ? <p class="small" style="margin:0;flex:1">{note}</p> : <span style="flex:1" />}
        <CopyButton text={tsv} html={() => notebookHtml([item])} label="Copy table" />
        {add ? <AddToResults item={item} label="Add to my results" /> : null}
      </div>
    </div>
  );
}

/** The sentence to paste into a results section, a protocol or the methods: the label says which, and "My results" keeps it with the
 * sentence. add: false for words that belong nowhere else, such as a statement on funding. */
export function Report({ text, label = 'For your results section', add = true }) {
  if (!text) return null;
  const part = /protocol|methods/i.test(label) ? 'methods' : /results/i.test(label) ? 'results' : undefined;
  return (
    <div class="report">
      <p class="label">{label}</p>
      <p class="say">{text}</p>
      <div class="copyrow"><CopyButton text={text} label={add ? undefined : 'Copy'} />{add ? <AddToResults item={{ kind: 'text', text, ...(part ? { part } : {}) }} /> : null}</div>
    </div>
  );
}

/** Small key-value grid for a test result. */
export function Stats({ items }) {
  return (
    <dl class="stats">
      {items.filter(Boolean).map(([k, v]) => <div><dt>{k}</dt><dd>{v}</dd></div>)}
    </dl>
  );
}

/** A collapsible note: method, assumptions, references. */
export function Disclose({ title, children, open: start = false }) {
  const [open, setOpen] = useState(start);
  return (
    <div class={`disclose${open ? ' open' : ''}`}>
      <button type="button" class="dhead" aria-expanded={open ? 'true' : 'false'} onClick={() => setOpen(!open)}>
        <span>{title}</span><Icon name="arrow" />
      </button>
      {open ? <div class="dbody prose">{children}</div> : null}
    </div>
  );
}

/** A reference list from the checked registry in modules/refs.js. */
export function Refs({ ids, refs }) {
  return (
    <ul class="refs">
      {ids.map((id) => {
        const r = refs[id];
        if (!r) return null;
        return <li>{r.text}{r.doi ? <> doi:<a href={`https://doi.org/${r.doi}`} rel="noopener" target="_blank">{r.doi}</a></> : r.url ? <> <a href={r.url} rel="noopener" target="_blank">{r.urlLabel || 'Full text'}</a></> : null}</li>;
      })}
    </ul>
  );
}
