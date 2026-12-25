/* Reporting checklists: which entries of a guideline apply to a study, how far a checklist is filled,
 * and the filled checklist as a Word file. The guidelines themselves are in guidelines.js. */
import { GUIDELINES } from './guidelines.js';

export const has = (x) => (typeof x === 'string' || typeof x === 'number') && String(x).trim() !== '';
const trim = (x) => String(x).trim();
const itemOf = (no) => no.replace(/[a-g]$/, '');

export const guidelineById = (id) => GUIDELINES.find((g) => g.id === id) || null;
/** The variant asked for, or the first one; null for a guideline without variants. */
export const variantOf = (g, variant) => (g.variants ? g.variants.find((x) => x.id === variant) || g.variants[0] : null);

/**
 * The entries that apply: [{ id, no, name, what, section, added }]. The entries of an add-on (RECORD
 * beside STROBE) follow the last entry of their item. `id` is the key under which an answer is kept.
 */
export function entriesOf(g, { variant, addOn = false } = {}) {
  const v = variantOf(g, variant)?.id, out = [];
  for (const [section, rows] of g.sections) {
    for (const [no, name, what, extra = {}] of rows) {
      const words = extra.by ? extra.by[v] : what;
      if (!words || (extra.use && !extra.use.includes(v))) continue;
      out.push({ id: no, no, name, what: words, section, added: false });
    }
  }
  if (g.addOn && addOn) {
    for (const [no, name, what] of g.addOn.rows) {
      const item = no.split('.')[0];
      let at = -1;
      out.forEach((x, i) => { if (itemOf(x.no) === item || (x.added && x.item === item)) at = i; });
      out.splice(at + 1, 0, { id: `${g.addOn.id}-${no}`, no: `${g.addOn.name} ${no}`, name, what, section: out[at].section, added: true, item });
    }
  }
  return out;
}

/** "STROBE for a cross-sectional study, with RECORD" */
export function checklistName(g, { variant, addOn = false } = {}) {
  const v = variantOf(g, variant);
  const kind = !v ? '' : g.id === 'strobe' ? ` for a ${v.label.toLowerCase()} study` : v.id === 'develop' ? ' for developing a model' : v.id === 'evaluate' ? ' for evaluating a model' : ' for developing and evaluating a model';
  return `${g.name}${kind}${g.addOn && addOn ? `, with ${g.addOn.name}` : ''}`;
}

/** How far the checklist is filled: { done, total, blank: [numbers] }. */
export function progressOf(list, where = {}) {
  const blank = list.filter((x) => !has(where[x.id])).map((x) => x.no);
  return { done: list.length - blank.length, total: list.length, blank };
}

/** The filled checklist as blocks for docxBytes; `credit` is the reference of the guideline. */
export function guidelineBlocks(g, opts = {}, where = {}, { title = '', credit = '' } = {}) {
  const list = entriesOf(g, opts);
  return [
    { kind: 'title', text: `${checklistName(g, opts)}: Checklist` },
    { kind: 'p', text: `Study: ${has(title) ? trim(title) : '[INSERT: title of the study]'}`, bold: true },
    { kind: 'table', columns: ['Section', 'Item', 'What to report', 'Reported in'], widths: [1.4, 1.9, 3.7, 1.5],
      rows: list.map((x, i) => [i && list[i - 1].section === x.section ? '' : x.section, `${x.no}. ${x.name}`, x.what, has(where[x.id]) ? trim(where[x.id]) : '[INSERT: page or section]']) },
    ...(g.note ? [{ kind: 'p', text: g.note }] : []),
    { kind: 'p', text: `Item numbers and names: ${credit} What to report is described in other words. If the journal has its own form, copy these entries into it.` },
  ];
}
