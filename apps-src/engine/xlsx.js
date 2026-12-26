/* A small writer of Excel workbooks (.xlsx): text, numbers, formulas with their results, column widths,
 * a frozen heading, and a fixed set of cell styles. Text is stored in the cells themselves, so a text
 * that begins with "=" stays text. The parts follow ISO/IEC 29500 (checked against its schema in the
 * tests); LibreOffice, openpyxl and Excel read the same file. */
import { xmlSafe, zipStore } from './docx.js';

const esc = (s) => xmlSafe(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', MAIN = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', RELS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PKG = 'http://schemas.openxmlformats.org/package/2006';
export const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** The letters of a column: 0 is A, 26 is AA. */
export function colName(i) { let s = ''; for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; }
/** The name of a cell: ref(0, 4) is A5. */
export const ref = (col, row) => `${colName(col)}${row + 1}`;

/* Whole rupees with the digits grouped in the Indian way, for every version of Excel. */
const RUPEES = '[&gt;=10000000]##\\,##\\,##\\,##0;[&gt;=100000]##\\,##\\,##0;#,##0';
/* The styles: [name, font, fill, number format, how the text sits]. font: 0 plain, 1 bold, 2 large and bold, 3 grey. fill: 0 none, 2 light, 3 mid, 4 dark, 5 pale yellow. */
const STYLES = [
  ['plain', 0, 0, 0, ''], ['wrap', 0, 0, 0, 'wrap'], ['bold', 1, 0, 0, ''], ['title', 2, 0, 0, ''], ['note', 3, 0, 0, ''], ['head', 1, 2, 0, 'head'],
  ['money', 0, 0, 164, ''], ['moneyBold', 1, 0, 164, ''], ['percent', 0, 0, 10, ''], ['input', 0, 5, 164, ''], ['percentIn', 0, 5, 10, ''], ['number', 0, 5, 0, ''], ['bar', 0, 3, 0, ''], ['barDark', 0, 4, 0, ''], ['cell', 0, 0, 0, ''], ['total', 1, 2, 164, ''], ['totalText', 1, 2, 0, ''], ['money2', 1, 0, 4, ''],
];
const STYLE_OF = new Map(STYLES.map((s, i) => [s[0], i]));
const SIT = { wrap: '<alignment vertical="top" wrapText="1"/>', head: '<alignment horizontal="center" vertical="center" wrapText="1"/>', '': '<alignment vertical="top"/>' };
const stylesXml = () => {
  const solid = (c) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`, side = (n) => `<${n} style="thin"><color rgb="FFBFBFBF"/></${n}>`;
  return `${HEAD}<styleSheet ${MAIN}><numFmts count="1"><numFmt numFmtId="164" formatCode="${RUPEES}"/></numFmts>`
    + '<fonts count="4"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="14"/><name val="Calibri"/><family val="2"/></font><font><sz val="10"/><color rgb="FF595959"/><name val="Calibri"/><family val="2"/></font></fonts>'
    + `<fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${['E6E6E6', 'BFBFBF', '7F7F7F', 'FFF9E5'].map(solid).join('')}</fills>`
    + `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${['left', 'right', 'top', 'bottom'].map(side).join('')}<diagonal/></border></borders>`
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + `<cellXfs count="${STYLES.length}">${STYLES.map(([name, font, fill, fmt, sit]) => `<xf numFmtId="${fmt}" fontId="${font}" fillId="${fill}" borderId="${['plain', 'title', 'note', 'bold'].includes(name) ? 0 : 1}" xfId="0"${fmt ? ' applyNumberFormat="1"' : ''} applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${SIT[sit]}</xf>`).join('')}</cellXfs>`
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
};

/** A cell is text, a number, null, or { v, f, s }: the value, a formula without its "=" sign, the name of a style. */
function cellXml(c, col, row) {
  const o = c && typeof c === 'object' ? c : { v: c }, s = STYLE_OF.get(o.s) ?? 0, at = `r="${ref(col, row)}"${s ? ` s="${s}"` : ''}`, f = o.f ? `<f>${esc(o.f)}</f>` : '';
  if (typeof o.v === 'number' && Number.isFinite(o.v)) return `<c ${at}>${f}<v>${o.v}</v></c>`;
  const text = o.v === null || o.v === undefined ? '' : String(o.v);
  if (f) return `<c ${at}${text ? ' t="str"' : ''}>${f}${text ? `<v>${esc(text)}</v>` : ''}</c>`;
  return text.trim() ? `<c ${at} t="inlineStr"><is><t>${esc(text.trim().slice(0, 32767))}</t></is></c>` : s ? `<c ${at}/>` : '';
}

/** A name that Excel accepts for a sheet: 31 characters at most, without []:*?/\ or a quote at its ends. */
export const sheetName = (s) => String(s).replace(/[[\]:*?/\\]/g, ' ').replace(/\s+/g, ' ').replace(/^'+|'+$/g, '').trim().slice(0, 31).trim() || 'Sheet';

/**
 * The bytes of a workbook. sheets: [{ name, cols: [widths in characters], freeze: { row, col }, wide: true to print across the page,
 * merge: ['A1:C1'], lists: [{ at: 'A5:A20', from: 'Summary!$A$5:$A$8' }] to choose from, rows: [[cell, ...], ...] }].
 */
export function xlsxBytes(sheets, { title = 'Workbook' } = {}) {
  const used = new Set(), names = sheets.map((s) => { const base = sheetName(s.name); let n = base, k = 2; while (used.has(n.toLowerCase())) { n = `${base.slice(0, 27)} ${k}`; k += 1; } used.add(n.toLowerCase()); return n; });
  const sheet = (s, i) => {
    const wide = Math.max(1, ...s.rows.map((r) => r.length)), fr = s.freeze && (s.freeze.row || s.freeze.col) ? s.freeze : null;
    const pane = fr ? `<pane${fr.col ? ` xSplit="${fr.col}"` : ''}${fr.row ? ` ySplit="${fr.row}"` : ''} topLeftCell="${ref(fr.col || 0, fr.row || 0)}" activePane="${fr.col && fr.row ? 'bottomRight' : fr.row ? 'bottomLeft' : 'topRight'}" state="frozen"/>` : '';
    return `${HEAD}<worksheet ${MAIN}><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${ref(wide - 1, Math.max(0, s.rows.length - 1))}"/><sheetViews><sheetView${i === 0 ? ' tabSelected="1"' : ''} workbookViewId="0">${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>`
      + `${s.cols?.length ? `<cols>${s.cols.map((w, k) => `<col min="${k + 1}" max="${k + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : ''}`
      + `<sheetData>${s.rows.map((r, y) => { const cells = r.map((c, x) => cellXml(c, x, y)).join(''); return cells ? `<row r="${y + 1}">${cells}</row>` : ''; }).join('')}</sheetData>`
      + `${s.merge?.length ? `<mergeCells count="${s.merge.length}">${s.merge.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}${s.lists?.length ? `<dataValidations count="${s.lists.length}">${s.lists.map((l) => `<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="${l.at}"><formula1>${esc(l.from)}</formula1></dataValidation>`).join('')}</dataValidations>` : ''}<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="${s.wide ? 'landscape' : 'portrait'}" fitToHeight="0"/></worksheet>`;
  };
  const part = (n, t) => `<Override PartName="${n}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${t}+xml"/>`;
  return zipStore([
    { name: '[Content_Types].xml', data: `${HEAD}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${part('/xl/workbook.xml', 'sheet.main')}${sheets.map((_, i) => part(`/xl/worksheets/sheet${i + 1}.xml`, 'worksheet')).join('')}${part('/xl/styles.xml', 'styles')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>` },
    { name: '_rels/.rels', data: `${HEAD}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${RELS}/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="${PKG}/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>` },
    { name: 'docProps/core.xml', data: `${HEAD}<cp:coreProperties xmlns:cp="${PKG}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(title)}</dc:title><dc:language>en-IN</dc:language></cp:coreProperties>` },
    // Excel works every formula out again when it opens the file.
    { name: 'xl/workbook.xml', data: `${HEAD}<workbook ${MAIN} xmlns:r="${RELS}"><bookViews><workbookView/></bookViews><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: `${HEAD}<Relationships xmlns="${PKG}/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${RELS}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${RELS}/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: stylesXml() },
    ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheet(s, i) })),
  ]);
}
