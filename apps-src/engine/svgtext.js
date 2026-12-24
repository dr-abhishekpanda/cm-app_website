/* Text in the figures the engine draws as SVG (participant flow, study design diagrams, saturation).
 * They go into papers and theses, so they are black on white. Text is wrapped by Arial's character
 * widths (in thousandths of the font size) with a small margin for other fonts, and boxes grow to fit.
 * A line that carries on a bullet is indented under it. */
import { xmlSafe } from './docx.js';

export const FONT = 13, LINE = 17, PAD = 9, HANG = 9;
const WIDTHS = [["ijl'|", 222], [' \u00a0ftI!.,:;/[]', 278], ['r()-', 333], ['\u2022', 350], ['ckvxyzsJ', 500], ['=+<>', 584], ['TFZL', 611], ['ABEKPSVXY&', 667], ['CDHNRUw', 722], ['GOQ', 778], ['mM', 833], ['W%', 920]];
const WIDTH_OF = Object.fromEntries(WIDTHS.flatMap(([chars, w]) => [...chars].map((c) => [c, w])));

/** Text for an SVG file: no characters XML forbids, and its own marks escaped. */
export const svgEsc = (s) => xmlSafe(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The width of a line of text in Arial at the figures' font size, in SVG units. */
export const textWidth = (t) => [...t].reduce((sum, c) => sum + (WIDTH_OF[c] ?? (c.charCodeAt(0) < 0x250 ? 556 : 750)), 0) * FONT * 0.00104;

/** Lines [{ t, dx }] that fit a box of this width; `stretch` is above 1 for bold text. */
export function wrap(text, width, stretch = 1) {
  const bullet = /^\u2022 /.test(text), out = [];
  const max = (width - 2 * PAD - (bullet ? HANG : 0)) / stretch;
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

/** The height of a box holding these lines. */
export const boxHeight = (lines) => lines.length * LINE + 2 * PAD - 4;
