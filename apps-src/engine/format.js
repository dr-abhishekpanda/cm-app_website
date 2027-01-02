/* Number formatting shared by every app. Indian English conventions:
 * decimal point, en-IN digit grouping for counts (1,00,000), minus sign U+2212 in display text.
 * Numbers are never rounded away silently: reports carry the conventional form and the exact value.
 */

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const MINUS = '−';

const toSup = (n) => String(n).split('').map((c) => SUP[c] ?? c).join('');
const fixMinus = (s) => s.replace(/^-/, MINUS).replace(/e-/, 'e' + MINUS);

/** "2.345 × 10⁻⁵" with n significant figures. */
export function sci(x, n = 4) {
  if (!Number.isFinite(x)) return special(x);
  if (x === 0) return '0';
  const [m, e] = x.toExponential(n - 1).split('e');
  return `${fixMinus(m)} × 10${toSup(Number(e))}`;
}

function special(x) {
  if (Number.isNaN(x)) return '—';
  return x > 0 ? '∞' : MINUS + '∞';
}

/** n significant figures, switching to scientific form below 1e-4 or at and above 1e7. */
export function sig(x, n = 4) {
  if (x === null || x === undefined) return '—';
  if (!Number.isFinite(x)) return special(x);
  if (x === 0) return '0';
  const ax = Math.abs(x);
  if (ax < 1e-4 || ax >= 1e7) return sci(x, n);
  // toPrecision, then drop the exponent form JavaScript uses for some magnitudes
  let s = Number(x.toPrecision(n)).toString();
  if (/e/.test(s)) s = x.toFixed(Math.max(0, n - 1 - Math.floor(Math.log10(ax))));
  return fixMinus(s);
}

/** Fixed decimals; dashes for missing values; a true minus sign. */
export function fixed(x, d = 2) {
  if (x === null || x === undefined) return '—';
  if (!Number.isFinite(x)) return special(x);
  const s = (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d);
  return fixMinus(s);
}

/** Counts with Indian digit grouping: 125000 -> 1,25,000. */
export function count(n) {
  if (!Number.isFinite(n)) return special(n);
  return fixMinus(Math.round(n).toLocaleString('en-IN'));
}

/**
 * A p-value in two forms: `report` follows the usual journal style
 * (three decimals, or "< 0.001"); `exact` keeps four significant figures.
 */
export function pValue(p) {
  if (p === null || p === undefined || Number.isNaN(p)) return { report: 'p = —', exact: '—', value: NaN };
  const exact = p >= 1e-4 ? sig(p, 4) : sci(p, 3);
  if (p < 0.001) return { report: 'p < 0.001', exact, value: p };
  if (p > 0.999) return { report: 'p > 0.999', exact, value: p };
  // Just below 0.05 would print as "0.050"; a fourth decimal keeps the reader from misreading it.
  if (p < 0.05 && p >= 0.0495) return { report: `p = ${p.toFixed(4)}`, exact, value: p };
  return { report: `p = ${p.toFixed(3)}`, exact, value: p };
}

/** Parse a number typed by a user: accepts "1,25,000", "2.1", "−3", "1e-5". Returns NaN when it is not a number. */
export function parseNumber(text) {
  if (typeof text === 'number') return text;
  if (text === null || text === undefined) return NaN;
  const s = String(text).trim().replace(/[−–]/g, '-').replace(/,/g, '').replace(/\s+/g, '');
  if (s === '' || !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return NaN;
  return Number(s);
}

/** Decimal places for a summary of data recorded to `d` decimals: one more than the data, 1 to 4. */
export const dpFor = (d) => Math.min(4, Math.max(1, (d || 0) + 1));

/** "a to b" interval text, the form journals prefer over "a-b" when values can be negative. */
export const interval = (ci, d = 2, f = fixed) => `${f(ci[0], d)} to ${f(ci[1], d)}`;

/** Odds, risk and hazard ratios as journals print them: two decimals, more below 0.1, one decimal from 10. */
export function ratio(x) {
  if (!Number.isFinite(x)) return x === Infinity ? '∞' : '—';
  if (x < 0.1) return sig(x, 2);
  if (x < 10) return fixed(x, 2);
  return fixed(x, 1);
}

/* Words that keep their capital inside a sentence: places and peoples, organisms, and what is named after a person or is a brand. */
const PROPER = new Set(('India Indian Odisha Odia Orissa Sundaragada Sundargarh Rourkela Cuttack Bhubaneswar Berhampur Brahmapur Balangir Koraput Kalahandi Mayurbhanj Keonjhar Kendujhar Sambalpur Jharsuguda Bargarh Deogarh Angul Dhenkanal Jajpur Balasore Baleshwar Bhadrak Kendrapara Jagatsinghpur Puri Khordha Nayagarh Ganjam Gajapati Kandhamal Rayagada Nabarangpur Malkangiri Nuapada Boudh Subarnapur '
  + 'Andhra Arunachal Assam Assamese Bihar Bihari Chhattisgarh Goa Gujarat Gujarati Haryana Himachal Jharkhand Jammu Kashmir Karnataka Kerala Ladakh Lakshadweep Madhya Maharashtra Manipur Meghalaya Mizoram Nagaland Puducherry Punjab Punjabi Rajasthan Sikkim Tamil Telangana Tripura Uttar Uttarakhand Bengal Bengali Hindi Telugu Marathi Delhi Mumbai Kolkata Chennai Bengaluru Hyderabad Santal Santali Santhal Oraon Munda Kharia Gond Khond Kandha Ho '
  + 'Asia Asian Africa African America American Europe European Bangladesh Nepal Nepali Pakistan China Chinese English Japan Japanese Hindu Muslim Christian Sikh '
  + 'Plasmodium Mycobacterium Escherichia Staphylococcus Streptococcus Enterococcus Salmonella Vibrio Shigella Klebsiella Pseudomonas Acinetobacter Candida Helicobacter Haemophilus Neisseria Clostridium Clostridioides Leptospira Orientia Rickettsia Wuchereria Leishmania Toxoplasma Aedes Anopheles Culex '
  + 'Nipah Ebola Alzheimer Apgar Bell Chagas Crohn Cushing Down Glasgow Graves Hansen Hodgkin Kaposi Kawasaki Mantoux Pap Papanicolaou Parkinson Turner Wernicke Widal Wilson Ziehl Xpert Truenat Covaxin Covishield Corbevax Nikshay Ayushman Mission Janani Pradhan Poshan').split(' '));
/** The value under a key that comes from storage: only a key of the object itself counts, so "constructor" gives undefined. */
export const oneOf = (map, key) => (Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined);
/** A name or phrase inside a sentence: "Anaemia" becomes "anaemia"; "BMI", "HbA1c", "ASHA workers", "Bio-Rad", "Indian women", "X-ray" and "Kangaroo Mother Care" stay. */
export function inner(text) {
  const t = String(text ?? '').trim(), m = /^(?:A|[A-Z][a-z]+)(?=$|[^A-Za-z0-9])/.exec(t);
  if (!m || (m[0] === 'A' && !/^A\s+[a-z]/.test(t)) || PROPER.has(m[0]) || /^\S+[-/][A-Z][a-z]/.test(t) || /^[A-Z][a-z]+\s+[A-Z][a-z]+(?![A-Za-z0-9])/.test(t)) return t;
  return t[0].toLowerCase() + t.slice(1);
}

/** "a, b and c". */
export const andList = (xs, word = 'and') => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${word} ${xs[xs.length - 1]}`);
