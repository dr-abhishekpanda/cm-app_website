/* Word files written without a library: the CRC-32 check values, a ZIP archive read back entry by
 * entry, the document's paragraphs and highlighted placeholders, every element in the order the Word
 * schema fixes, and (when Python and python-docx are installed) the file opened by python-docx, an
 * independent reader. With WML_XSD set to the ISO/IEC 29500 transitional wml.xsd, the parts are also
 * validated against that schema (needs lxml). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crc32, zipStore, docxBytes, blocksText, xmlSafe } from '../../engine/docx.js';

const enc = new TextEncoder(), dec = new TextDecoder();

/** Entries of a stored ZIP archive, read from its central directory. */
function unzip(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let e = bytes.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e -= 1;
  const n = v.getUint16(e + 10, true);
  let p = v.getUint32(e + 16, true);
  const out = [];
  for (let i = 0; i < n; i++) {
    assert.equal(v.getUint32(p, true), 0x02014b50);
    const crc = v.getUint32(p + 16, true), size = v.getUint32(p + 24, true), nameLen = v.getUint16(p + 28, true), extra = v.getUint16(p + 30, true), comment = v.getUint16(p + 32, true), local = v.getUint32(p + 42, true);
    const name = dec.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
    out.push({ name, crc, data: bytes.subarray(start, start + size) });
    p += 46 + nameLen + extra + comment;
  }
  return out;
}

test('CRC-32 matches the standard check values', () => {
  assert.equal(crc32(enc.encode('123456789')), 0xcbf43926);
  assert.equal(crc32(enc.encode('The quick brown fox jumps over the lazy dog')), 0x414fa339);
  assert.equal(crc32(new Uint8Array(0)), 0);
});

test('a stored ZIP reads back with matching CRCs', () => {
  const files = unzip(zipStore([{ name: 'a.txt', data: 'hello' }, { name: 'dir/b.txt', data: 'ଓଡ଼ିଆ' }]));
  assert.deepEqual(files.map((f) => f.name), ['a.txt', 'dir/b.txt']);
  for (const f of files) assert.equal(crc32(f.data), f.crc);
  assert.equal(dec.decode(files[1].data), 'ଓଡ଼ିଆ');
});

const BLOCKS = [
  { kind: 'title', text: 'Participant Information Sheet' },
  { kind: 'h1', text: 'What is this study about?' },
  { kind: 'p', text: 'This study is about [INSERT: purpose in simple words] & its benefits.' },
  { kind: 'bullet', text: 'You may stop at any time.' },
  { kind: 'sign', text: 'Signature or thumb impression: ______________' },
  { kind: 'break' },
  { kind: 'h2', text: 'Consent' },
];

test('a .docx has the parts Word needs, styled headings and highlighted placeholders', () => {
  const files = unzip(docxBytes(BLOCKS, { title: 'PIS' }));
  assert.deepEqual(files.map((f) => f.name), ['[Content_Types].xml', '_rels/.rels', 'docProps/core.xml', 'word/_rels/document.xml.rels', 'word/styles.xml', 'word/document.xml']);
  const doc = dec.decode(files.find((f) => f.name === 'word/document.xml').data);
  assert.ok(doc.includes('<w:pStyle w:val="Title"/>') && doc.includes('<w:pStyle w:val="Heading1"/>') && doc.includes('<w:pStyle w:val="Heading2"/>'));
  assert.ok(doc.includes('<w:rPr><w:highlight w:val="yellow"/></w:rPr><w:t xml:space="preserve">[INSERT: purpose in simple words]</w:t>'));
  assert.ok(doc.includes('&amp; its benefits.') && doc.includes('<w:br w:type="page"/>') && doc.includes('<w:pgSz w:w="11906" w:h="16838"/>'));
  assert.equal(blocksText(BLOCKS).split('\n\n').length, 6);
});

/* Word can refuse a file whose elements are out of order; LibreOffice and python-docx do not notice.
 * These are the sequences of ISO/IEC 29500-1 for the elements the app writes. */
const ORDER = {
  'w:document': ['w:body'], 'w:p': ['w:pPr', 'w:r'], 'w:r': ['w:rPr', 'w:br', 'w:fldChar', 'w:instrText', 'w:t'], 'w:ftr': ['w:p'],
  'w:pPr': ['w:pStyle', 'w:keepNext', 'w:suppressLineNumbers', 'w:spacing', 'w:ind', 'w:jc', 'w:outlineLvl'],
  'w:rPr': ['w:rFonts', 'w:b', 'w:sz', 'w:szCs', 'w:highlight', 'w:lang'],
  'w:tbl': ['w:tblPr', 'w:tblGrid', 'w:tr'], 'w:tblPr': ['w:tblW', 'w:tblBorders', 'w:tblLayout', 'w:tblCellMar'],
  'w:tblBorders': ['w:top', 'w:left', 'w:bottom', 'w:right', 'w:insideH', 'w:insideV'], 'w:tblCellMar': ['w:left', 'w:right'],
  'w:tr': ['w:trPr', 'w:tc'], 'w:tc': ['w:tcPr', 'w:p'], 'w:tcPr': ['w:tcW', 'w:shd'], 'w:sectPr': ['w:footerReference', 'w:pgSz', 'w:pgMar', 'w:lnNumType'],
  'w:style': ['w:name', 'w:basedOn', 'w:next', 'w:qFormat', 'w:pPr', 'w:rPr'], 'w:docDefaults': ['w:rPrDefault', 'w:pPrDefault'], 'w:styles': ['w:docDefaults', 'w:style'],
};
/** Elements whose children are out of order, or not in the list above. */
function misplaced(xml) {
  const stack = [], bad = [];
  for (const m of xml.matchAll(/<(\/?)([\w:]+)(?:\s[^>]*?)?(\/?)>/g)) {
    const [, close, name, self] = m;
    if (close) { stack.pop(); continue; }
    const up = stack[stack.length - 1], order = up && ORDER[up.name];
    if (order) { const i = order.indexOf(name); if (i < 0) bad.push(`${name} in ${up.name}`); else if (i < up.at) bad.push(`${name} after ${order[up.at]} in ${up.name}`); else up.at = i; }
    if (!self) stack.push({ name, at: 0 });
  }
  return bad;
}
const EVERY = [...BLOCKS, { kind: 'p', text: 'Bold [INSERT: x]', bold: true }, { kind: 'p', lead: 'Methods: ', text: 'We asked [INSERT: whom].' }, { kind: 'table', columns: ['Item', 'Text'], widths: [1, 3], rows: [['1', 'One\nTwo'], ['2', '[INSERT: y]'], ['', '']] }, { kind: 'table', rows: [['Date', '']] },
  { kind: 'table', tight: true, columns: ['Activity', '1', '2'], rows: [['Pilot', { text: '', fill: 'BFBFBF' }, { fill: '7F7F7F' }], ['Report', null, { lead: 'x', fill: 'BFBFBF' }]] }];

test('every element is in the order the Word schema fixes', () => {
  for (const layout of ['plain', 'manuscript']) {
    const files = unzip(docxBytes(EVERY, { layout })), parts = files.map((f) => f.name).filter((n) => /^word\/(document|styles|footer1)\.xml$/.test(n));
    assert.equal(parts.length, layout === 'plain' ? 2 : 3);
    for (const n of parts) assert.deepEqual(misplaced(dec.decode(files.find((f) => f.name === n).data)), [], n);
  }
  assert.deepEqual(misplaced('<w:p><w:pPr><w:ind/><w:spacing/></w:pPr></w:p>'), ['w:spacing after w:ind in w:pPr']); // the check itself works
  // A cell without a paragraph passes the schema, and Word still calls the file damaged.
  const cells = dec.decode(unzip(docxBytes(EVERY)).find((f) => f.name === 'word/document.xml').data).split('<w:tc>').slice(1);
  assert.ok(cells.length > 15 && cells.every((c) => c.slice(0, c.indexOf('</w:tc>')).includes('<w:p>')));
});

test('the parts validate against the ISO/IEC 29500 schema (when WML_XSD names it)', (t) => {
  if (!process.env.WML_XSD) { t.skip('WML_XSD is not set'); return; }
  for (const layout of ['plain', 'manuscript']) {
    const file = join(mkdtempSync(join(tmpdir(), 'docx-')), 'every.docx');
    writeFileSync(file, docxBytes(EVERY, { layout }));
    const r = spawnSync('python3', ['-I', '-c', "import sys,io,zipfile\nfrom lxml import etree\nx=etree.XMLSchema(etree.parse(sys.argv[2])); z=zipfile.ZipFile(sys.argv[1])\nfor n in z.namelist():\n  if n.startswith('word/') and n.endswith('.xml'): x.assertValid(etree.parse(io.BytesIO(z.read(n)))); print(n)", file, process.env.WML_XSD], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout.trim().split('\n').length, layout === 'plain' ? 2 : 3);
  }
});

test('the layout of a manuscript: double spacing, page and line numbers, and every part named', () => {
  const files = unzip(docxBytes(EVERY, { layout: 'manuscript' })), read = (n) => dec.decode(files.find((f) => f.name === n).data);
  assert.ok(read('word/styles.xml').includes('w:ascii="Times New Roman"') && read('word/styles.xml').includes('<w:sz w:val="24"/>') && read('word/styles.xml').includes('w:line="480"'));
  assert.ok(read('word/document.xml').includes('<w:lnNumType w:countBy="1" w:restart="continuous"/>') && read('word/document.xml').includes('<w:footerReference w:type="default" r:id="rId2"/>'));
  assert.ok(read('word/footer1.xml').includes(' PAGE ') && read('[Content_Types].xml').includes('/word/footer1.xml') && read('word/_rels/document.xml.rels').includes('Id="rId2"'));
  const plain = unzip(docxBytes(EVERY));
  assert.ok(!plain.some((f) => /footer1|footerReference|lnNumType/.test(f.name + dec.decode(f.data))));
  assert.ok(blocksText(EVERY).includes('Methods: We asked [INSERT: whom].') && read('word/document.xml').includes('<w:rPr><w:b/></w:rPr><w:t xml:space="preserve">Methods: </w:t>'));
});

test('python-docx opens the file and reads the same paragraphs (skipped without it)', (t) => {
  const py = spawnSync('python3', ['-I', '-c', 'import docx'], { encoding: 'utf8' });
  if (py.status !== 0) { t.skip('python-docx is not installed'); return; }
  const dir = mkdtempSync(join(tmpdir(), 'docx-'));
  const file = join(dir, 'pis.docx');
  writeFileSync(file, docxBytes(BLOCKS));
  const r = spawnSync('python3', ['-I', '-c', 'import docx,sys,json; d=docx.Document(sys.argv[1]); print(json.dumps([[p.style.name, p.text] for p in d.paragraphs]))', file], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const paras = JSON.parse(r.stdout);
  assert.deepEqual(paras.filter(([, text]) => text.trim()).map(([style, text]) => [style, text]), [
    ['Title', 'Participant Information Sheet'], ['Heading 1', 'What is this study about?'],
    ['Normal', 'This study is about [INSERT: purpose in simple words] & its benefits.'], ['Normal', '•\tYou may stop at any time.'],
    ['Normal', 'Signature or thumb impression: ______________'], ['Heading 2', 'Consent'],
  ]);
});

test('tables: header row repeated on each page, widths from fractions, read back by python-docx', (t) => {
  const TB = [{ kind: 'p', text: 'Before' }, { kind: 'table', columns: ['Item', 'Where reported'], widths: [3, 1], rows: [['1a. Identification as a randomised trial', 'Title'], ['Two\nlines', '[INSERT: page]']] }];
  const zip = docxBytes(TB);
  const doc = dec.decode(unzip(zip).find((f) => f.name === 'word/document.xml').data);
  assert.equal((doc.match(/<w:tbl>/g) || []).length, 1);
  assert.equal((doc.match(/<w:tr>/g) || []).length, 3);
  assert.ok(doc.includes('<w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>'));
  assert.equal((doc.match(/<w:cantSplit\/>/g) || []).length, 3, 'no row splits across pages');
  assert.ok(doc.includes('<w:gridCol w:w="7229"/><w:gridCol w:w="2410"/>'));
  assert.ok(doc.includes('<w:highlight w:val="yellow"/></w:rPr><w:t xml:space="preserve">[INSERT: page]</w:t>'));
  assert.ok(/<\/w:tbl><w:p\/>/.test(doc), 'a paragraph follows each table');
  assert.equal(blocksText(TB), 'Before\n\nItem\tWhere reported\n1a. Identification as a randomised trial\tTitle\nTwo lines\t[INSERT: page]');
  const py = spawnSync('python3', ['-I', '-c', 'import docx'], { encoding: 'utf8' });
  if (py.status !== 0) { t.skip('python-docx is not installed'); return; }
  const dir = mkdtempSync(join(tmpdir(), 'docx-'));
  const file = join(dir, 'table.docx');
  writeFileSync(file, zip);
  const r = spawnSync('python3', ['-I', '-c', 'import docx,sys,json; d=docx.Document(sys.argv[1]); print(json.dumps([[c.text for c in row.cells] for row in d.tables[0].rows]))', file], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), [['Item', 'Where reported'], ['1a. Identification as a randomised trial', 'Title'], ['Two\nlines', '[INSERT: page]']]);
});

test('characters XML does not allow are dropped, so pasted text cannot stop the file from opening', (t) => {
  assert.equal(xmlSafe('a\u0007b\u0000c'), 'abc');
  assert.equal(xmlSafe('line one\u000Bline two\u000Cpage two'), 'line one line two page two');
  assert.equal(xmlSafe('tab\tand\nnewline'), 'tab\tand\nnewline');
  assert.equal(xmlSafe('ଓଡ଼ିଆ \u{1F9EA} \uD83E'), 'ଓଡ଼ିଆ \u{1F9EA} '); // a whole pair stays; half of one goes
  const bytes = docxBytes([{ kind: 'title', text: 'T\u0007' }, { kind: 'p', text: 'Copied\u000Bfrom a PDF \uFFFF' }, { kind: 'table', columns: ['A\u0001'], rows: [['b\u001F']] }], { title: 'x\u0002' });
  for (const f of unzip(bytes)) assert.ok(!/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(dec.decode(f.data)), f.name);
  const py = spawnSync('python3', ['-I', '-c', 'import docx'], { encoding: 'utf8' });
  if (py.status !== 0) { t.skip('python-docx is not installed'); return; }
  const file = join(mkdtempSync(join(tmpdir(), 'docx-')), 'ctrl.docx');
  writeFileSync(file, bytes);
  const r = spawnSync('python3', ['-I', '-c', 'import docx,sys; d=docx.Document(sys.argv[1]); print(d.paragraphs[1].text.strip(), "|", d.tables[0].rows[1].cells[0].text)', file], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), 'Copied from a PDF | b');
});
