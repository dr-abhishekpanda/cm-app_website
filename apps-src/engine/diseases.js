/* Incubation periods, reproduction numbers and intervals between cases, as reviews and field studies give them. Days throughout.
 * Each figure names its source (modules/refs.js). What was not found in one is left out, not filled in from memory.
 *   way: how the disease reaches people
 *   inc: { mid, what: 'median' | 'mean' } and, where known, { lo, hi, span: what the two limits are }
 *   r:   people infected by one case: { lo, hi } or { mid } with `say`, in words; basic: false when it is not the basic number
 *   gap: mean days between the onsets of a case and of those it infected (serial interval)
 *   vaccine: true when a vaccine exists that lowers transmission, and the number of people infected by one case is the basic one
 *   direct: false when one person does not infect the next without a mosquito, a mite or an animal */
export const DISEASES = [
  { id: 'chickenpox', vaccine: true, name: 'Chickenpox', way: 'Air and blisters', r: { lo: 3.3, hi: 16.9, say: 'in 11 countries of Europe', ref: 'nardone2007' }, gap: { mean: 14, ref: 'vink2014' } },
  { id: 'chikungunya', direct: false, name: 'Chikungunya', way: 'Aedes mosquitoes', inc: { lo: 1, hi: 12, span: 'range', ref: 'vairo2019' } },
  { id: 'cholera', name: 'Cholera', way: 'Water and food', inc: { mid: 1.4, what: 'median', lo: 0.5, hi: 4.4, span: '5% to 95% of cases', ref: 'azman2013' } },
  { id: 'covid', vaccine: true, name: 'COVID-19 (Omicron)', way: 'Air', inc: { mid: 3.5, what: 'mean', ref: 'xu2023' }, r: { mid: 8.2, say: 'mean of the early estimates, when few were immune to it', ref: 'liu2022omicron' }, gap: { mean: 2.4, ref: 'xu2023' } },
  { id: 'dengue', direct: false, name: 'Dengue', way: 'Aedes mosquitoes', inc: { mid: 5.9, what: 'mean', lo: 3, hi: 10, span: '95% of cases', ref: 'chan2012' } },
  { id: 'diphtheria', vaccine: true, name: 'Diphtheria', way: 'Droplets', inc: { mid: 1.4, what: 'median', ref: 'truelove2020' }, r: { lo: 1.7, hi: 4.3, ref: 'truelove2020' } },
  { id: 'hepa', name: 'Hepatitis A', way: 'Water and food', inc: { mid: 28, what: 'mean', lo: 15, hi: 50, span: 'range', ref: 'nelson2020' } },
  { id: 'hepe', name: 'Hepatitis E', way: 'Water', inc: { mid: 29.8, what: 'median', lo: 14.3, hi: 61.9, span: '5% to 95% of cases', ref: 'azman2018' } },
  { id: 'influenza', name: 'Influenza A', way: 'Droplets and air', inc: { mid: 1.4, what: 'median', ref: 'lessler2009' }, r: { mid: 1.28, lo: 1.19, hi: 1.37, say: 'in seasonal epidemics (median and middle half), when many are immune already', basic: false, ref: 'biggerstaff2014' }, gap: { mean: 2.2, ref: 'vink2014' } },
  { id: 'leptospirosis', direct: false, name: 'Leptospirosis', way: 'Water and mud soiled by animals', inc: { lo: 5, hi: 14, span: 'usual range', ref: 'waranius2024' } },
  { id: 'measles', vaccine: true, name: 'Measles', way: 'Air', inc: { mid: 12.5, what: 'median', ref: 'lessler2009' }, r: { lo: 12, hi: 18, say: 'the range most often quoted; careful estimates run from 3.7 to 203', ref: 'guerra2017' }, gap: { mean: 11.7, ref: 'vink2014' } },
  { id: 'mumps', name: 'Mumps', way: 'Droplets', gap: { mean: 18, ref: 'vink2014' } },
  { id: 'nipah', name: 'Nipah', way: 'Fruit bats, then close contact', inc: { mid: 9.5, what: 'median', lo: 6, hi: 14, span: 'range in Kerala, 2018', ref: 'arunkumar2019' }, r: { mid: 0.33, lo: 0.19, hi: 0.59, say: 'from person to person in Bangladesh, with the 95% CI', ref: 'nikolay2019' } },
  { id: 'norovirus', name: 'Norovirus', way: 'Food, water and hands', inc: { mid: 1.2, what: 'median', ref: 'lee2013' } },
  { id: 'pertussis', vaccine: true, name: 'Pertussis', way: 'Droplets', r: { mid: 5.5, say: 'in five countries of Europe', ref: 'kretzschmar2010' }, gap: { mean: 22.8, ref: 'vink2014' } },
  { id: 'rabies', direct: false, name: 'Rabies', way: 'Bites, in India mostly of dogs', inc: { lo: 14, hi: 180, span: 'range in the Indian survey of 2003', ref: 'sudarshan2007' } },
  { id: 'rsv', name: 'Respiratory syncytial virus', way: 'Droplets and hands', inc: { mid: 4.4, what: 'median', ref: 'lessler2009' }, gap: { mean: 7.5, ref: 'vink2014' } },
  { id: 'rotavirus', name: 'Rotavirus', way: 'Hands, water and food', inc: { mid: 2, what: 'median', ref: 'lee2013' } },
  { id: 'rubella', vaccine: true, name: 'Rubella', way: 'Droplets', r: { hi: 5, say: 'in 81 of 98 settings', ref: 'papadopoulos2022' }, gap: { mean: 18.3, ref: 'vink2014' } },
  { id: 'scrub', direct: false, name: 'Scrub typhus', way: 'Larvae of mites', inc: { lo: 6, hi: 21, span: 'range', ref: 'rapsang2013' } },
  { id: 'smallpox', vaccine: true, name: 'Smallpox (eradicated)', way: 'Droplets and contact', r: { lo: 3.5, hi: 6, ref: 'gani2001' }, gap: { mean: 17.7, ref: 'vink2014' } },
  { id: 'tb', name: 'Tuberculosis', way: 'Air', r: { lo: 0.24, hi: 4.3, say: 'from the Netherlands, 1933 to 2007, to China, 2012', ref: 'ma2018' } },
  { id: 'typhoid', name: 'Typhoid', way: 'Water and food', inc: { lo: 9.7, hi: 21.2, span: 'means of five groups of outbreaks', ref: 'awofisayo2018' } },
];
export const diseaseOf = (id) => DISEASES.find((d) => d.id === id) || null;

const num = (x) => String(Number(x));
const many = (x) => `${num(x)} ${x === 1 ? 'day' : 'days'}`;
/** "median 1.4 days; 0.5 to 4.4 days (5% to 95% of cases)" */
export const incubationWords = (i) => (!i ? '' : [i.mid !== undefined ? `${i.what} ${many(i.mid)}` : '', i.lo !== undefined ? `${num(i.lo)} to ${many(i.hi)} (${i.span})` : ''].filter(Boolean).join('; '));
/** "12 to 18", "5.5", "below 5", "0.33 (0.19 to 0.59)" */
export const numberWords = (r) => (!r ? '' : r.mid !== undefined ? `${num(r.mid)}${r.lo !== undefined ? ` (${num(r.lo)} to ${num(r.hi)})` : ''}` : r.lo !== undefined ? `${num(r.lo)} to ${num(r.hi)}` : `below ${num(r.hi)}`);
/** The value from which a calculation starts, and the two ends of the range. */
export const numberStart = (r) => (!r ? null : r.mid ?? (r.lo !== undefined ? Number(((r.lo + r.hi) / 2).toPrecision(2)) : r.hi));
/** How many days after the last contact somebody can still fall ill: the upper limit, in whole days. Null when only the middle is known. */
export const lastDay = (d) => (d?.inc?.hi !== undefined ? Math.ceil(d.inc.hi) : null);
