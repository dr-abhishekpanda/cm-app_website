/* Word documents (.docx) written in the browser, with no library: the few XML parts Word needs,
 * packed in a ZIP archive without compression. Blocks are a title, headings, paragraphs, bullets and
 * signature lines; [INSERT: ...] placeholders are highlighted in yellow so they are easy to find.
 * The archive is checked in the tests by its CRC-32 check value and by python-docx when present.
 */

const enc = new TextEncoder();

/* ------------------------------------------------------------ ZIP --- */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();

/** CRC-32 (IEEE 802.3, as ZIP uses) of bytes. */
export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A ZIP archive (stored, not compressed) of files [{ name, data }]; dates fixed at 1980-01-01. */
export function zipStore(files) {
  const parts = [], central = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true); local.setUint16(8, 0, true);
    local.setUint16(10, 0, true); local.setUint16(12, 0x21, true); local.setUint32(14, crc, true); local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true); local.setUint16(26, name.length, true); local.setUint16(28, 0, true);
    parts.push(new Uint8Array(local.buffer), name, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
    c.setUint16(28, name.length, true); c.setUint32(42, offset, true);
    central.push(new Uint8Array(c.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const size = central.reduce((s, b) => s + b.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((s, b) => s + b.length, 0));
  let p = 0;
  for (const b of all) { out.set(b, p); p += b.length; }
  return out;
}

/* ----------------------------------------------------------- Word --- */

/** Characters XML 1.0 does not allow: text copied from a PDF or from Word can carry them unseen, and one of them stops the file from opening. A vertical tab or form feed (a line or page break) becomes a space. */
export const xmlSafe = (s) => [...String(s ?? '').replace(/[\u000B\u000C]/g, ' ')].filter((c) => { // one character at a time, so half of a surrogate pair is dropped
  const p = c.codePointAt(0);
  return p === 9 || p === 10 || p === 13 || (p >= 0x20 && p < 0xD800) || (p > 0xDFFF && p < 0xFFFE) || p > 0xFFFF;
}).join('');
const esc = (s) => xmlSafe(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', R = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
/** The page number in the middle of the foot, outside the line numbers. */
const FOOTER = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr ${W}><w:p><w:pPr><w:suppressLineNumbers/><w:jc w:val="center"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`;

/** Runs for a line of text, with [INSERT: ...] highlighted; `size` in half points. */
function runs(text, { bold = false, size = 0 } = {}) {
  return String(text).split(/(\[INSERT:[^\]]*\])/).filter((s) => s !== '').map((s) => {
    const mark = /^\[INSERT:/.test(s);
    const pr = `${bold ? '<w:b/>' : ''}${size ? `<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>` : ''}${mark ? '<w:highlight w:val="yellow"/>' : ''}`;
    return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${esc(s)}</w:t></w:r>`;
  }).join('');
}

const STYLE = { title: 'Title', h1: 'Heading1', h2: 'Heading2' };
/** Every kind of block there is: the tests check that no other is used, because Word would show it as plain text. */
export const BLOCK_KINDS = ['title', 'h1', 'h2', 'p', 'bullet', 'sign', 'break', 'table'];
const WIDTH = 9638; // A4 (11 906 twips) less two 2 cm margins

/** A cell is text, or { lead, text, fill }: a first line in bold, and a grey behind it (six hex digits). An empty cell keeps one empty line: Word refuses a cell without a paragraph. */
function cellParts(c) {
  if (!c || typeof c !== 'object') return String(c ?? '').split('\n').map((t) => ({ t }));
  const parts = [{ t: String(c.lead ?? ''), bold: true }, ...String(c.text ?? '').split('\n').map((t) => ({ t }))].filter((x) => x.t !== '');
  return parts.length ? parts : [{ t: '' }];
}

/** A table: a shaded header row repeated on each page, thin grey borders, column widths as fractions. */
function table(b) {
  const cols = b.columns || [], n = cols.length || (b.rows?.[0]?.length ?? 1);
  const fr = b.widths && b.widths.length === n ? b.widths : Array(n).fill(1);
  const sum = fr.reduce((a, x) => a + x, 0);
  const w = fr.map((x) => Math.round((WIDTH * x) / sum));
  const size = b.tight ? 16 : b.small ? 18 : 0, gap = b.tight ? 20 : b.small ? 55 : 85; // 9 or 8 points and a narrower margin, for tables with many columns
  const line = (side) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="8C8C8C"/>`;
  const cell = (text, i, head) => {
    const fill = head ? 'E6E6E6' : text?.fill;
    return `<w:tc><w:tcPr><w:tcW w:w="${w[i]}" w:type="dxa"/>${fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>` : ''}</w:tcPr>${
      cellParts(text).map((x) => `<w:p><w:pPr><w:spacing w:after="40" w:line="276" w:lineRule="auto"/></w:pPr>${runs(x.t, { bold: head || x.bold, size })}</w:p>`).join('')}</w:tc>`;
  };
  const row = (cells, head) => `<w:tr><w:trPr><w:cantSplit/>${head ? '<w:tblHeader/>' : ''}</w:trPr>${Array.from({ length: n }, (_, i) => cell(cells[i], i, head)).join('')}</w:tr>`;
  return `<w:tbl><w:tblPr><w:tblW w:w="${WIDTH}" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(line).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="${gap}" w:type="dxa"/><w:right w:w="${gap}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${w.map((x) => `<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid>${
    cols.length ? row(cols, true) : ''}${(b.rows || []).map((r) => row(r, false)).join('')}</w:tbl><w:p/>`;
}

/* The properties of a paragraph have a fixed order in the Word schema (keepNext, spacing, ind, jc, outlineLvl);
 * LibreOffice reads them in any order, Word may not. The tests check it. */
function paragraph(b) {
  if (b.kind === 'bullet') return `<w:p><w:pPr><w:spacing w:after="80"/><w:ind w:left="567" w:hanging="283"/></w:pPr>${runs(`•\t${b.text}`)}</w:p>`;
  if (b.kind === 'sign') return `<w:p><w:pPr><w:spacing w:before="360" w:after="60"/></w:pPr>${runs(b.text)}</w:p>`;
  const style = STYLE[b.kind];
  return `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : `<w:pPr>${b.keep ? '<w:keepNext/>' : ''}<w:spacing w:after="120"/></w:pPr>`}${b.lead ? runs(b.lead, { bold: true }) : ''}${runs(b.text, { bold: b.bold })}</w:p>`;
}

/* Two layouts: 'plain', and 'manuscript' as many journals ask for it: 12-point Times New Roman, double spacing, line and page numbers. */
const LAYOUTS = { plain: { font: 'Calibri', size: 22, line: 276 }, manuscript: { font: 'Times New Roman', size: 24, line: 480, numbers: true } };
const styles = ({ font, size, line }) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}"/><w:sz w:val="${size}"/><w:szCs w:val="${size}"/><w:lang w:val="en-IN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="${line}" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="240"/><w:jc w:val="center"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="180" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>
</w:styles>`;

/**
 * A .docx file from blocks [{ kind: 'title' | 'h1' | 'h2' | 'p' | 'bullet' | 'sign' | 'break', text, bold, keep, lead }]
 * (keep holds a paragraph on the page of the next one; lead opens it with words in bold) and tables { kind: 'table', columns: [...], rows: [[...]],
 * widths: [fractions], small: true for 9 points, tight: true for 8 points and a column for each month } (a cell's \n starts a new paragraph; { lead, text, fill } begins with a line in bold
 * and can be shaded), on A4 paper with 2 cm margins. layout 'manuscript' is double-spaced, with line and page numbers.
 * Returns the bytes.
 */
export function docxBytes(blocks, { title = 'Document', layout = 'plain' } = {}) {
  const look = LAYOUTS[layout] || LAYOUTS.plain;
  const body = blocks.map((b) => (b.kind === 'break' ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' : b.kind === 'table' ? table(b) : paragraph(b))).join('');
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document ${W}${look.numbers ? ` ${R}` : ''}><w:body>${body}<w:sectPr>${look.numbers ? '<w:footerReference w:type="default" r:id="rId2"/>' : ''}<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/>${look.numbers ? '<w:lnNumType w:countBy="1" w:restart="continuous"/>' : ''}</w:sectPr></w:body></w:document>`;
  return zipStore([
    { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' + (look.numbers ? '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : '') + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>' },
    { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' },
    { name: 'docProps/core.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(title)}</dc:title><dc:language>en-IN</dc:language></cp:coreProperties>` },
    { name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' + (look.numbers ? '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' : '') + '</Relationships>' },
    { name: 'word/styles.xml', data: styles(look) },
    ...(look.numbers ? [{ name: 'word/footer1.xml', data: FOOTER }] : []),
    { name: 'word/document.xml', data: doc },
  ]);
}

/** The blocks as plain text, for copying: one block per paragraph, bullets kept, tables as tab-separated rows. */
export const blocksText = (blocks) => blocks.filter((b) => b.kind !== 'break').map((b) => (b.kind === 'bullet' ? `• ${b.text}`
  : b.kind === 'table' ? [...(b.columns?.length ? [b.columns] : []), ...(b.rows || [])].map((r) => r.map((c) => cellParts(c).map((x) => x.t).join(' ').replace(/\s+/g, ' ').trim()).join('\t')).join('\n')
  : `${b.lead || ''}${b.text}`)).join('\n\n');

/** The MIME type to save .docx bytes with (ui/core.jsx downloadText takes bytes too). */
export const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
