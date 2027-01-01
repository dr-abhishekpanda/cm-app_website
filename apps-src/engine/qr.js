/* QR codes (ISO/IEC 18004) for links: byte mode, error correction level M, versions 1 to 10, which is enough for 213 bytes.
 * Compared module by module with the segno library for every mask (tests/ref/qr.json). No DOM here. */

/** By version: error correction bytes in a block, and the data bytes of each block. */
const BLOCKS = [
  null, [10, [16]], [16, [28]], [26, [44]], [18, [32, 32]], [24, [43, 43]], [16, [27, 27, 27, 27]], [18, [31, 31, 31, 31]],
  [22, [38, 38, 39, 39]], [22, [36, 36, 36, 37, 37]], [26, [43, 43, 43, 43, 44]],
];
/** Centres of the small squares that hold the pattern in line. */
const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

/* ------------------------------------------- arithmetic in GF(256) --- */
const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
const times = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

/** The n error correction bytes of Reed and Solomon for a block of data. */
function correction(data, n) {
  let g = [1];
  for (let i = 0; i < n; i++) g = [...g, 0].map((c, j) => c ^ (j ? times(g[j - 1], EXP[i]) : 0));
  const rest = Array(n).fill(0);
  for (const b of data) {
    const f = b ^ rest.shift();
    rest.push(0);
    for (let j = 0; j < n; j++) rest[j] ^= times(g[j + 1], f);
  }
  return rest;
}

/* -------------------------------------------------- text to bytes --- */
const utf8 = (text) => Array.from(unescape(encodeURIComponent(text)), (c) => c.charCodeAt(0));
const roomOf = (v) => BLOCKS[v][1].reduce((s, n) => s + n, 0) - (v > 9 ? 3 : 2);

/** The bytes in the order in which they are drawn: the blocks interleaved, data first. */
function codewords(bytes, v) {
  const [ec, sizes] = BLOCKS[v], room = sizes.reduce((s, n) => s + n, 0), bits = [];
  const put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); };
  put(4, 4); put(bytes.length, v > 9 ? 16 : 8);
  for (const b of bytes) put(b, 8);
  for (let i = 0; i < 4 && bits.length < 8 * room; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0xec; data.length < room; pad ^= 0xec ^ 0x11) data.push(pad);
  let at = 0;
  const blocks = sizes.map((n) => data.slice(at, (at += n))), checks = blocks.map((b) => correction(b, ec)), out = [];
  for (let i = 0; i < sizes[sizes.length - 1]; i++) for (const b of blocks) if (i < b.length) out.push(b[i]);
  for (let i = 0; i < ec; i++) for (const c of checks) out.push(c[i]);
  return out;
}

/* ------------------------------------------------------ the drawing --- */
const MASKS = [
  (r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
  (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];
/** The remainder of a division of polynomials over GF(2), for the format and the version. */
function remainder(x, by, n) {
  let v = x << n;
  for (let i = 31 - Math.clz32(v); v && i >= n; i = 31 - Math.clz32(v)) v ^= by << (i - n);
  return (x << n) | v;
}

/** The fixed parts: { cell, fixed }, both as rows of 0 and 1. */
function frame(v) {
  const n = 17 + 4 * v, cell = Array.from({ length: n }, () => Array(n).fill(0)), fixed = Array.from({ length: n }, () => Array(n).fill(0));
  const set = (r, c, on) => { if (r >= 0 && c >= 0 && r < n && c < n) { cell[r][c] = on ? 1 : 0; fixed[r][c] = 1; } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [r0, c0] of [[3, 3], [3, n - 4], [n - 4, 3]]) {
    for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) { const d = Math.max(Math.abs(r), Math.abs(c)); set(r0 + r, c0 + c, d !== 2 && d !== 4); }
  }
  const A = ALIGN[v], last = A[A.length - 1];
  for (const r0 of A) {
    for (const c0 of A) {
      if ((r0 === 6 && (c0 === 6 || c0 === last)) || (r0 === last && c0 === 6)) continue;
      for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(r0 + r, c0 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
    }
  }
  for (let i = 0; i < 9; i++) { if (i !== 6) { set(8, i, 0); set(i, 8, 0); } }
  for (let i = 0; i < 8; i++) { set(8, n - 1 - i, 0); set(n - 1 - i, 8, 0); }
  set(n - 8, 8, 1);
  if (v > 6) {
    const bits = remainder(v, 0x1f25, 12);
    for (let i = 0; i < 18; i++) { const a = Math.floor(i / 3), b = n - 11 + (i % 3), on = (bits >> i) & 1; set(a, b, on); set(b, a, on); }
  }
  return { n, cell, fixed };
}

function draw(words, v, mask) {
  const { n, cell, fixed } = frame(v), flip = MASKS[mask];
  let i = 0;
  for (let right = n - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < n; k++) {
      const r = ((right + 1) & 2) === 0 ? n - 1 - k : k;
      for (const c of [right, right - 1]) {
        if (fixed[r][c]) continue;
        const bit = i < 8 * words.length ? (words[i >> 3] >> (7 - (i & 7))) & 1 : 0;
        cell[r][c] = bit ^ (flip(r, c) ? 1 : 0);
        i++;
      }
    }
  }
  // Level M is 00 in the format; the mask stands in its last three bits.
  const f = remainder(mask, 0x537, 10) ^ 0x5412, on = (k) => (f >> k) & 1;
  for (let k = 0; k < 6; k++) { cell[k][8] = on(k); cell[8][k] = on(14 - k); }
  cell[7][8] = on(6); cell[8][8] = on(7); cell[8][7] = on(8);
  for (let k = 0; k < 8; k++) cell[8][n - 1 - k] = on(k);
  for (let k = 0; k < 7; k++) cell[n - 1 - k][8] = on(14 - k);
  return cell;
}

/** How hard a pattern is to read, by the four rules of the standard. */
function penalty(cell) {
  const n = cell.length, cols = cell.map((_, c) => cell.map((r) => r[c]));
  let p = 0, dark = 0;
  for (const line of [...cell, ...cols]) {
    for (let i = 0, run = 1; i < n; i++, run++) if (line[i + 1] !== line[i]) { if (run > 4) p += run - 2; run = 0; }
    const s = `0000${line.join('')}0000`;
    for (let i = 0; i + 11 <= s.length; i++) { const t = s.slice(i, i + 11); if (t === '10111010000' || t === '00001011101') p += 40; }
  }
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { dark += cell[r][c]; if (r && c && cell[r][c] === cell[r - 1][c] && cell[r][c] === cell[r][c - 1] && cell[r][c] === cell[r - 1][c - 1]) p += 3; }
  return p + 10 * Math.floor(Math.abs((20 * dark) / (n * n) - 10));
}

/** The code of a text: { version, mask, size, cells: rows of 0 and 1 }, or null when the text is too long. */
export function qrCode(text, { mask } = {}) {
  const bytes = utf8(String(text));
  let v = 1;
  while (v <= 10 && roomOf(v) < bytes.length) v++;
  if (v > 10) return null;
  const words = codewords(bytes, v);
  const tries = (mask === undefined ? MASKS.map((_, i) => i) : [mask]).map((m) => { const cells = draw(words, v, m); return { m, cells, p: penalty(cells) }; });
  const best = tries.reduce((a, b) => (b.p < a.p ? b : a));
  return { version: v, mask: best.m, size: 17 + 4 * v, cells: best.cells };
}

/** The dark cells as one SVG path, each row as its runs, for a viewBox of size + 8 (four empty cells on every side). */
export function qrPath({ cells }) {
  const out = [];
  cells.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (!row[c]) continue;
      let to = c;
      while (row[to + 1]) to++;
      out.push(`M${c + 4} ${r + 4}h${to - c + 1}v1h-${to - c + 1}z`);
      c = to;
    }
  });
  return out.join('');
}
