/* Small helpers for the words of practice questions. */
/** 1st, 2nd, 3rd, 11th. */
export const ord = (n) => { const r = n % 100; return `${n}${r > 10 && r < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`; };
/** A 2 × 2 table as a question shows it. */
export const two = (head, r1, r2, c1, c2, a, b, c, e) => ({ columns: [head, c1, c2, 'Total'], rows: [[r1, a, b, a + b], [r2, c, e, c + e], ['Total', a + c, b + e, a + b + c + e]].map((r) => r.map(String)) });
