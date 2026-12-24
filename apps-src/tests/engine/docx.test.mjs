/* Word files written without a library: the CRC-32 check values, a ZIP archive read back entry by
 * entry, the document's paragraphs and highlighted placeholders, and (when Python and python-docx
 * are installed) the file opened by python-docx, an independent reader. */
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
