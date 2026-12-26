import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { xlsxBytes } from '../../engine/xlsx.js';

const here = dirname(fileURLToPath(import.meta.url));

export function loadRef(name) {
  return JSON.parse(readFileSync(join(here, '..', 'ref', name), 'utf8'));
}

export function num(v) {
  if (v === 'inf') return Infinity;
  if (v === '-inf') return -Infinity;
  if (v === 'nan') return NaN;
  return v;
}

/**
 * True when got matches want within a relative tolerance, with an absolute floor
 * for values near zero. Infinities must match exactly.
 */
export function close(got, want, rel = 1e-11, abs = 1e-300) {
  if (Number.isNaN(want)) return Number.isNaN(got);
  if (!Number.isFinite(want)) return got === want;
  if (!Number.isFinite(got)) return false;
  const diff = Math.abs(got - want);
  return diff <= abs || diff <= rel * Math.abs(want);
}

/** Collect failures instead of stopping at the first, so one run shows every problem. */
export function check(label, cases, fn, rel, abs) {
  const failures = [];
  let worst = 0;
  for (const c of cases) {
    const want = num(c[c.length - 1]);
    const args = c.slice(0, -1).map(num);
    const got = fn(...args);
    if (Number.isFinite(want) && want !== 0 && Number.isFinite(got)) {
      worst = Math.max(worst, Math.abs(got - want) / Math.abs(want));
    }
    if (!close(got, want, rel, abs)) failures.push(`${label}(${args.join(', ')}) = ${got}, want ${want}`);
  }
  return { failures, worst };
}

/** True when a program is installed. */
export const has = (cmd) => spawnSync(cmd, ['--version'], { encoding: 'utf8' }).status === 0;
/** True when LibreOffice and openpyxl are there to work out a workbook's formulas. */
export const canCalculate = () => has('soffice') && spawnSync('python3', ['-c', 'import openpyxl']).status === 0;

/**
 * What LibreOffice makes of the formulas in workbooks (each a list of sheets for xlsxBytes): the values of one
 * sheet of each, row by row. The stored results are made wrong first, so a formula that is not worked out shows.
 */
export function calculated(books, sheet) {
  const dir = mkdtempSync(join(tmpdir(), 'calc-')), user = join(dir, 'user', 'user'), wrong = (s) => ({ ...s, rows: s.rows.map((r) => r.map((c) => (c && c.f ? { ...c, v: -1 } : c))) });
  mkdirSync(user, { recursive: true }); mkdirSync(join(dir, 'in'));
  // Ask for every formula to be worked out on opening.
  writeFileSync(join(user, 'registrymodifications.xcu'), '<?xml version="1.0" encoding="UTF-8"?>\n<oor:items xmlns:oor="http://openoffice.org/2001/registry"><item oor:path="/org.openoffice.Office.Calc/Formula/Load"><prop oor:name="OOXMLRecalcMode" oor:op="fuse"><value>0</value></prop></item></oor:items>');
  books.forEach((b, k) => writeFileSync(join(dir, 'in', `b${k}.xlsx`), xlsxBytes(b.map(wrong))));
  const convert = (to, from, out) => { const r = spawnSync('soffice', [`-env:UserInstallation=file://${join(dir, 'user')}`, '--headless', '--convert-to', to, '--outdir', join(dir, out), ...books.map((_, k) => join(dir, ...from(k)))], { encoding: 'utf8', timeout: 120000 }); if (r.status !== 0) throw new Error(r.stderr); };
  convert('ods', (k) => ['in', `b${k}.xlsx`], 'ods'); convert('xlsx', (k) => ['ods', `b${k}.ods`], 'back');
  const py = spawnSync('python3', ['-c', "import sys,json,openpyxl\nprint(json.dumps([[list(r) for r in openpyxl.load_workbook(f'{sys.argv[1]}/back/b{k}.xlsx',data_only=True)[sys.argv[3]].iter_rows(values_only=True)] for k in range(int(sys.argv[2]))]))", dir, String(books.length), sheet], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (py.status !== 0) throw new Error(py.stderr);
  return JSON.parse(py.stdout);
}
