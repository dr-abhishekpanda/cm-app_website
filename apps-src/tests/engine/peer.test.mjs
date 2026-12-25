/* Journals and reviewers. The letters below are made up; their headings are laid out as Editorial Manager,
 * ScholarOne, Open Journal Systems, Springer Nature and Medknow send them. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INDEXES, SIGNS, LIMIT_KEYS, LETTER_EXAMPLE, journalBlocks, journalChecks, journalTable, keyOf, replyBlocks, replyChecks, splitReview } from '../../engine/peer.js';
import { blocksText, docxBytes } from '../../engine/docx.js';

const ids = (t) => splitReview(t).map((p) => p.id).join(' ');
const texts = (t) => splitReview(t).map((p) => p.text);
const said = (checks) => checks.filter((x) => !x.ok).map((x) => x.text).join(' | ');

test('a letter of Editorial Manager: the editor, then the reviewers on the line of their first words', () => {
  const p = splitReview(`Dear Dr Naik,

We have received the reports of our reviewers on your manuscript, "Prevalence of sickle cell trait". Based on their advice, I have decided that it needs a major revision.

Please submit the revised paper within 60 days.

Reviewers' comments:

Reviewer #1: This is an interesting study. I have some comments.

1. The title should name the design.

2. How were the villages chosen? What was the design effect?

3. Table 2: the totals do not add up to 385.

Please also give the response rate.

Reviewer #2: The paper is well written. However, the discussion is too long.

The reviewer suggests that the authors compare their results with NFHS-5.

References 4 and 9 are old.

**********`);
  assert.deepEqual(p.map((x) => x.id), ['E.1', 'E.2', '1.1', '1.2', '1.3', '1.4', '2.1', '2.2', '2.3']);
  assert.equal(p[5].text, 'Table 2: the totals do not add up to 385.\nPlease also give the response rate.'); // a paragraph under a numbered point belongs to it
  assert.equal(p[7].text, 'The reviewer suggests that the authors compare their results with NFHS-5.'); // and this sentence opens no reviewer
  assert.deepEqual([...new Set(p.map((x) => x.who))], ['Editor', 'Reviewer 1', 'Reviewer 2']);
});

test('a letter of ScholarOne: rubrics are left out, and the parts of a review are kept', () => {
  const p = splitReview(`Editor's Comments to Author:
Please shorten the paper to 3,000 words.

Reviewer(s)' Comments to Author:

Reviewer: 1

Comments to the Author
Major comments
1) The sample size assumes 50%. Why?
2) HPLC alone cannot tell HbS/beta-thalassaemia from HbSS in every case.
Minor comments
1) Line 45: "data was" should be "data were".

Reviewer: 2

Comments to the Author
A useful paper. The authors should state
how consent was taken from parents.

Methods
Describe the training of the field team.`);
  assert.deepEqual(p.map((x) => `${x.id} ${x.part}`), ['E.1 ', '1.1 Major comments', '1.2 Major comments', '1.3 Minor comments', '2.1 ', '2.2 Methods']);
  assert.equal(p[4].text, 'A useful paper. The authors should state how consent was taken from parents.'); // lines broken by the system are joined
});

test('Open Journal Systems, Springer Nature, Medknow, and letters without numbers or names', () => {
  assert.deepEqual(splitReview('Asha Rani Naik:\n\nWe have reached a decision regarding your submission.\nOur decision is: Revisions Required\n\n------\nReviewer A:\nRecommendation: Revisions Required\n\n\u2022 State the period of the study.\n\u2022 The conclusion goes beyond the data.\n  A cross-sectional study cannot show a cause.\n------\nReviewer B:\nRecommendation: Accept Submission\n\nCongratulations.\n------').map((x) => `${x.id} ${x.text}`),
    ['E.1 We have reached a decision regarding your submission.', 'A.1 State the period of the study.', 'A.2 The conclusion goes beyond the data. A cross-sectional study cannot show a cause.', 'B.1 Congratulations.']);
  assert.equal(ids('Reviewer #1 (Remarks to the Author):\n\nThe study is sound.\n\nReviewer #2 (Remarks to the Author):\n\n1. Say more.\n2. Say less.'), '1.1 2.1 2.2');
  assert.deepEqual(texts('Reviewer 1\nComment 1: Title is long.\nComment 2: Add keywords.\nReviewer 2\nQ1. What is new?\nAssociate Editor: Please follow the STROBE checklist.'), ['Title is long.', 'Add keywords.', 'What is new?', 'Please follow the STROBE checklist.']);
  assert.equal(ids('Reviewer 1\u2019s comments:\n1- First.\n2- Second.\nReviewer two:\nOne thing only.'), '1.1 1.2 2.1');
  assert.equal(ids('Comments from the Reviewer 1\n(1) Alpha beta.\n(2) Gamma delta.\nReport of Referee 2:\na) One.\nb) Two.'), '1.1 1.2 2.1 2.2');
  // Nobody is named: one reviewer, a point for each paragraph.
  assert.equal(ids('The abstract does not give the sample size.\n\nThe methods do not say how haemoglobin was measured.\nWas capillary blood used?\n\nPlease add a limitation on recall.'), 'R.1 R.2 R.3');
  // The line breaks were lost in copying: numbers in their order open the points, decimals and table numbers do not.
  assert.deepEqual(texts('Reviewer 1: The study is useful. 1. Please define anaemia. 2. The mean of 2.5 children per woman needs a source. 3. In Table 1. the totals differ.'), ['The study is useful.', 'Please define anaemia.', 'The mean of 2.5 children per woman needs a source.', 'In Table 1. the totals differ.']);
});

test('sentences about a reviewer, names of species, greetings and signatures open no point of their own', () => {
  assert.equal(ids('Reviewer 1:\nThe reviewer of the first round asked for more. Reviewer 2 raised a point about bias.\nReviewer 2 raised another point that I share.'), '1.1 1.2');
  assert.deepEqual(texts('Reviewer 1:\nE. coli isolates were not typed.\n\nH. pylori was tested by one method.\nReviewer 2:\n1. E. coli should be in italics.\n2. The aim is unclear.'), ['E. coli isolates were not typed.', 'H. pylori was tested by one method.', 'E. coli should be in italics.', 'The aim is unclear.']);
  assert.deepEqual(texts('Reviewer 1\nA. The title is long.\nB. The aim is unclear.'), ['The title is long.', 'The aim is unclear.']);
  assert.deepEqual(texts('Associate Editor\nPlease shorten.\n\nReviewer 1\n\nFine.\n\nYours sincerely,\nDr R. Rao\nEditor, Example Journal'), ['Please shorten.', 'Fine.']);
  assert.deepEqual(splitReview(LETTER_EXAMPLE).map((p) => p.id), ['E.1', '1.1', '1.2', '1.3', '1.4', '2.1', '2.2', '2.3']);
  for (const t of ['', null, undefined, 7, '***\n---\n\n', '\u0000', 'Reviewer 1', '1.', 'A'.repeat(9000), 'Reviewer 1\n'.repeat(400)]) assert.ok(Array.isArray(splitReview(t)));
});

test('a reply stays with its point when the letter is edited', () => {
  const a = splitReview('Reviewer 1\n1. Define anaemia.\n2. Give the response rate.'), b = splitReview('Dear Author,\nReviewer 1\n1. A new first point.\n2. Define  anaemia.\n3. Give the response rate.');
  assert.equal(a[0].key, b[1].key);
  assert.equal(a[1].key, b[2].key);
  assert.equal(keyOf('Define anaemia.'), a[0].key);
  const twice = splitReview('Reviewer 1\n1. See above.\nReviewer 2\n1. See above.');
  assert.notEqual(twice[0].key, twice[1].key); // the same words from two reviewers keep two replies
});

test('the replies: what is missing, rude, vague or without a place', () => {
  const p = splitReview(LETTER_EXAMPLE), all = (more = {}) => Object.fromEntries(p.map((x) => [x.key, { reply: 'Done.', ...more }]));
  assert.ok(said(replyChecks(p, {})).startsWith('8 of 8 points have no reply yet: E.1, 1.1, 1.2, 1.3, 1.4, 2.1, 2.2 and 2.3.'));
  assert.deepEqual(replyChecks(p, all()), [{ ok: true, text: 'All 8 points have a reply.' }]);
  const one = (id, a) => { const x = p.find((y) => y.id === id); return said(replyChecks(p, { ...all(), [x.key]: a })); };
  assert.ok(one('1.2', { reply: 'The reviewer has misunderstood the title.' }).startsWith('1.2: the tone may offend.'));
  assert.ok(one('1.2', { reply: 'This is described in the methods.' }).startsWith('1.2: say whether those words were there before or are new'));
  assert.ok(one('1.2', { reply: 'Yes.', change: 'a cross-sectional survey' }).startsWith('1.2: give the page and the lines'));
  const q = splitReview('Reviewer 1\n1. How were the villages chosen? What was the design effect?');
  assert.ok(said(replyChecks(q, { [q[0].key]: { reply: 'By PPS.' } })).includes('more than one thing here'));
  // A courtesy that needs no reply is neither counted nor printed.
  const kind = p.find((x) => x.id === '1.1'), skipped = { ...all(), [kind.key]: { skip: true } };
  assert.ok(replyChecks(p, skipped)[0].text === 'All 7 points have a reply.' && !blocksText(replyBlocks(p, skipped)).includes(kind.text));
  for (const junk of [null, 'x', { [p[0].key]: 5 }, { [p[0].key]: { reply: {}, change: 3 } }]) assert.ok(replyChecks(p, junk).length && replyBlocks(p, junk).length);
});

test('the file of replies: each comment in full, then the reply, then the change', () => {
  const p = splitReview(LETTER_EXAMPLE), x = p.find((y) => y.id === '1.3'), t = blocksText(replyBlocks(p, { [x.key]: { reply: 'By probability proportional to size.', change: 'a design effect of 1.5', where: 'page 4, lines 88 to 92' }, [p[0].key]: { reply: 'It has 2,950 words now.' } }, { title: 'T', number: 'EX-1' }));
  for (const y of p) assert.ok(t.includes(y.text), y.id);
  assert.ok(t.includes(`Comment 1.3\t${x.text}\nReply\tBy probability proportional to size.\nChange\ta design effect of 1.5 (page 4, lines 88 to 92)`));
  assert.ok(t.includes('Reply\tIt has 2,950 words now.\nChange\tNo change to the text.') && t.includes('Manuscript number: EX-1') && t.includes('Major Comments'));
  assert.ok(!/undefined|\[object/.test(t) && docxBytes(replyBlocks(p, {})).length > 2000);
});

test('journals: the indexes, the signs, the limits and the table', () => {
  assert.equal(INDEXES.length, 6);
  assert.equal(SIGNS.length, 14); // 13 of Shamseer 2017, and the unwanted invitations of Grudniewicz 2019
  assert.equal(new Set(SIGNS.map((s) => s[0])).size, 14);
  const good = { name: 'Example Journal', issn: '0019-5545', fit: 'yes', indexed: ['medline', 'scopus'], seen: true, signs: [], abstract: '250', text: '3,000', review: 'double', charge: 'None' };
  assert.deepEqual(journalChecks(good, { abstract: 240, text: 2900 }).map((x) => x.ok), [true, true]);
  assert.equal(said(journalChecks(good, { abstract: 260, text: 3400, items: 9 })), 'Words in the abstract: 260 now, 250 allowed. | Words in the text: 3,400 now, 3,000 allowed.');
  assert.ok(said(journalChecks({ ...good, seen: false })).startsWith('Said to be in MEDLINE and Scopus. Look it up in the index itself'));
  const bad = said(journalChecks({ name: 'B', issn: '1234-5678', signs: ['rapid', 'scope', 'constructor'], fit: 'no', text: 'x' }, { text: 9999 }));
  assert.ok(bad.includes('The last digit does not fit the others') && bad.includes('In none of the six indexes') && bad.includes('2 warning signs: its scope puts medicine beside') && bad.includes('does not fit its scope') && !bad.includes('allowed'));
  const t = journalTable([good, { name: '', indexed: ['doaj'], signs: ['rapid'] }]);
  assert.deepEqual(t.columns, ['', 'Example Journal', 'Journal 2']);
  assert.deepEqual(t.rows.find((r) => r[0] === 'Indexed in'), ['Indexed in', 'MEDLINE, Scopus', 'DOAJ (not looked up yet)']);
  assert.deepEqual(t.rows.find((r) => r[0] === 'Words in the text'), ['Words in the text', '3,000', '']);
  assert.ok(!t.rows.some((r) => r[0] === 'Notes') && LIMIT_KEYS.length === 4); // rows with nothing in them are left out
  assert.ok(blocksText(journalBlocks([good, { signs: ['rapid'] }])).includes('Warning Signs: Journal 2'));
  for (const junk of [null, [null], [{ indexed: 'x', signs: 5, fit: 'constructor', review: 'toString', name: {} }]]) assert.ok(!/undefined|function|\[object/.test(blocksText(journalBlocks(junk))));
});
