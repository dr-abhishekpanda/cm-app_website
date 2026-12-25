/* Authors and statements. The check characters of ORCID iDs and ISSNs are compared with python-stdnum
 * (tests/ref/identifiers.json); the roles with the published CRediT taxonomy; the conditions and the
 * places for the use of AI with the ICMJE recommendations (January 2026) and the nine GAMER items. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../../engine/authors.js';
import { ethicsReview } from '../../engine/ethics.js';
import { blocksText } from '../../engine/docx.js';
import { loadRef } from './helpers.mjs';

const ALL = ['work', 'wrote', 'approved', 'answers'];
const PEOPLE = [
  { name: 'Dr. Asha Rani Naik', degrees: 'MD', place: 'Department of Community Medicine, Example Medical College, Sundaragada, Odisha, India', email: 'asha@example.org', phone: '+91 90000 00000', orcid: '0000-0002-1825-0097', corresponding: true, roles: ['concept', 'methodology', 'analysis', 'draft'], meets: ALL },
  { name: 'Prof Bikash Kumar Sahu', degrees: 'MD', place: 'department of community medicine, Example Medical College, Sundaragada, Odisha, India; Example Institute, Cuttack, Odisha, India', roles: ['supervision', 'review'], meets: ALL },
  { name: 'Anita R. Nayak', degrees: 'MSc', place: 'Example Institute, Cuttack, Odisha, India', roles: ['investigation', 'curation'], meets: ALL },
  { name: 'Mr Ramesh Kisan', kind: 'thanks', roles: ['investigation'] },
];
const AI = { used: 'yes', tools: 'ChatGPT (GPT-5, OpenAI)', dates: 'December 2026', tasks: ['language', 'draft', 'code'], sections: 'the introduction', checked: 'A.R.N.', data: 'none', prompts: 'supplement' };
const said = (checks) => checks.filter((x) => !x.ok).map((x) => x.text).join(' | ');

test('check characters of ORCID iDs and ISSNs agree with python-stdnum', () => {
  const ref = loadRef('identifiers.json');
  for (const x of ref.orcid) {
    assert.deepEqual(A.readOrcid(x), { ok: true, value: x });
    const d = x.replace(/-/g, ''), i = 5, wrong = d.slice(0, i) + ((Number(d[i]) + 1) % 10) + d.slice(i + 1);
    assert.equal(A.readOrcid(wrong).ok, false, wrong); // one digit typed wrongly is always found
    const k = [...d.slice(0, 15)].findIndex((c, j) => j < 14 && c !== d[j + 1]), swap = d.slice(0, k) + d[k + 1] + d[k] + d.slice(k + 2);
    assert.equal(A.readOrcid(swap).ok, false, swap); // and so are two digits that changed places
  }
  for (const x of ref.issn) {
    assert.deepEqual(A.readIssn(x), { ok: true, value: x });
    const d = x.replace('-', ''), wrong = d.slice(0, 2) + ((Number(d[2]) + 1) % 10) + d.slice(3);
    assert.equal(A.readIssn(wrong).ok, false, wrong);
  }
  // The usual ways to write them.
  assert.equal(A.readOrcid('https://orcid.org/0000-0002-1694-233x').value, '0000-0002-1694-233X');
  assert.equal(A.readOrcid('0000 0002 1825 0097').value, '0000-0002-1825-0097');
  assert.equal(A.readIssn('eISSN: 2049-3630').value, '2049-3630');
  assert.equal(A.readIssn('03785955').value, '0378-5955');
  assert.equal(A.readOrcid('  '), null);
  assert.equal(A.readIssn(''), null);
  assert.ok(/16 digits/.test(A.readOrcid('1234').error) && /eight digits/.test(A.readIssn('123-4567').error));
  assert.ok(A.emailOk('asha@example.org') && !A.emailOk('asha@example') && !A.emailOk('a b@example.org'));
});

test('the 14 roles of CRediT in their order, and the four conditions of the ICMJE', () => {
  assert.deepEqual(A.ROLES.map((r) => r[1]), ['Conceptualization', 'Data curation', 'Formal analysis', 'Funding acquisition', 'Investigation', 'Methodology', 'Project administration', 'Resources', 'Software', 'Supervision', 'Validation', 'Visualization', 'Writing \u2013 original draft', 'Writing \u2013 review & editing']);
  assert.equal(new Set(A.ROLES.map((r) => r[0])).size, 14);
  assert.deepEqual(A.CONDITIONS.map((c) => c[0]), ALL);
});

test('names, initials and the line of authors', () => {
  assert.equal(A.cleanName('Prof. Dr. Asha  Rani Naik, MD'), 'Asha Rani Naik');
  assert.equal(A.cleanName('Drishti Sahu'), 'Drishti Sahu'); // "Dr" opens this name, and is not a title
  assert.deepEqual(A.initialsOf(PEOPLE), ['A.R. Naik', 'B.K.S.', 'A.R. Nayak', 'R.K.']); // two people share A.R.N.
  assert.deepEqual(A.initialsOf([{ name: 'Asha Naik' }, { name: 'Amit Naik' }]), ['Asha Naik', 'Amit Naik']);
  const b = A.byline(PEOPLE);
  assert.equal(b.line, 'Asha Rani Naik, MD\u00b9*; Bikash Kumar Sahu, MD\u00b9,\u00b2; and Anita R. Nayak, MSc\u00b2');
  assert.deepEqual(b.places, ['\u00b9Department of Community Medicine, Example Medical College, Sundaragada, Odisha, India', '\u00b2Example Institute, Cuttack, Odisha, India']);
  assert.deepEqual(A.byline([{ name: 'Asha Naik', place: 'X' }]), { line: 'Asha Naik', places: ['X'] });
  assert.equal(A.byline([{}, { name: 'B C' }]).line, '[INSERT: name of author 1] and B C');
});

test('who is an author: each point that the ICMJE and CRediT raise', () => {
  assert.deepEqual(A.authorChecks(PEOPLE), [{ ok: true, text: 'All 3 authors meet the four conditions of authorship, and every author has a role.' }]);
  const but = (i, patch) => said(A.authorChecks(PEOPLE.map((p, j) => (j === i ? { ...p, ...patch } : p))));
  assert.ok(but(1, { meets: ['wrote', 'approved'] }).startsWith('Bikash Kumar Sahu: "Did the work" and "Answers for it" are not ticked.'));
  assert.ok(but(1, { roles: ['supervision', 'funding'] }).includes('Bikash Kumar Sahu has only supervision and funding acquisition. The ICMJE does not count this as authorship on its own.'));
  assert.ok(but(1, { roles: [] }).includes('Bikash Kumar Sahu has no role yet.'));
  assert.ok(but(3, { meets: ALL }).includes('Ramesh Kisan meets all four conditions, and so belongs among the authors.'));
  assert.ok(but(0, { roles: ['concept'] }).includes('Nobody has the role "Writing \u2013 original draft" and "Formal analysis".'));
  assert.ok(but(0, { corresponding: false }).includes('Mark the corresponding author.') && but(1, { corresponding: true }).includes('More than one corresponding author') && but(0, { email: '' }).includes('Give an email address for Asha Rani Naik'));
  assert.ok(but(2, { name: 'ChatGPT' }).includes('ChatGPT cannot be an author') && !but(2, { name: 'Claude Bard' }).includes('cannot be an author'));
  assert.ok(but(2, { name: 'Dr Asha Rani Naik' }).includes('entered twice'));
  assert.equal(said(A.authorChecks([])), 'Add the authors, in the order agreed.');
});

test('contributions by person and by role, and the thanks', () => {
  const two = PEOPLE.slice(0, 2);
  assert.equal(A.contributionsText(two), 'A.R.N.: Conceptualization, Formal analysis, Methodology, Writing \u2013 original draft; B.K.S.: Supervision, Writing \u2013 review & editing. All authors approved the final version and answer for the whole of the work.');
  assert.equal(A.contributionsText(two, { by: 'role' }), 'Conceptualization: A.R.N.; Formal analysis: A.R.N.; Methodology: A.R.N.; Supervision: B.K.S.; Writing \u2013 original draft: A.R.N.; Writing \u2013 review & editing: B.K.S. All authors approved the final version and answer for the whole of the work.');
  assert.ok(!A.contributionsText([{ ...two[0], meets: ['work'] }, two[1]]).includes('approved')); // said only when all have ticked it
  assert.equal(A.contributionsText([]), '');
  assert.equal(A.thanksText(PEOPLE, { text: 'We are grateful to the villagers', ai: 'AI sentence.' }), 'We thank Mr Ramesh Kisan for collecting data. We are grateful to the villagers. AI sentence.');
  assert.equal(A.thanksText([{ name: 'X Y', kind: 'thanks' }]), 'We thank X Y for [INSERT: what they did].');
});

test('the use of AI: writing help in the acknowledgements, analysis and code in the methods, all of it in the letter', () => {
  const t = A.aiText(AI), end = ' A.R.N. checked and corrected its output, and the authors take full responsibility for the content. No information about participants was entered. The prompts and the unedited responses are in the supplementary files.';
  assert.equal(t.thanks, `We used ChatGPT (GPT-5, OpenAI; December 2026) to correct the language and draft text in the introduction.${end}`);
  assert.equal(t.methods, `We used ChatGPT (GPT-5, OpenAI; December 2026) to write or check code.${end}`);
  assert.equal(t.all, `We used ChatGPT (GPT-5, OpenAI; December 2026) to correct the language and draft text in the introduction, and to write or check code.${end}`);
  assert.equal(A.aiText({ ...AI, tasks: ['language'] }).methods, '');
  assert.equal(A.aiText({ used: 'no' }).all, 'No generative AI tool was used in this study or in writing this paper.');
  assert.equal(A.aiText({}).all, '');
  assert.ok(A.aiText({ ...AI, data: 'personal' }).all.includes('Data with identifiers were entered: [INSERT: with what consent and approval'));
  // GAMER has nine items, each with an answer or a place for one.
  for (const ai of [AI, { used: 'yes' }, { used: 'no' }, {}]) { const g = A.gamerRows(ai); assert.deepEqual(g.map((r) => r[0]), [1, 2, 3, 4, 5, 6, 7, 8, 9]); assert.ok(g.every((r) => r[2] && !/undefined/.test(r[2]))); }
  assert.ok(A.gamerRows({ used: 'no' }).slice(1).every((r) => r[2] === 'Not applicable'));
  // Values that no version of the app wrote are read as not answered.
  assert.ok(!/function/.test(A.aiText({ used: 'yes', data: 'constructor', prompts: 'toString', tasks: 5 }).all + A.gamerRows({ used: 'yes', data: 'constructor', prompts: 'toString' }).join()));
  const c = said(A.statementChecks({ ai: { ...AI, data: 'personal', checked: '', tasks: ['search'] } }));
  assert.ok(/ethics committee/.test(c) && /invent references/.test(c) && /who checked/.test(c));
});

test('registration: the shape of the number, and whether it came before the first participant', () => {
  const r = { status: 'yes', registry: 'CTRI', number: 'CTRI/2026/01/012345', date: '5 January 2026' };
  assert.equal(A.registrationText({ ...r, start: 'June 2026' }, 'trial'), 'The trial was registered in the Clinical Trials Registry - India (CTRI/2026/01/012345) on 5 January 2026, before the first participant was enrolled.');
  assert.ok(A.registrationText({ ...r, date: '05/08/2026', start: 'June 2026' }, 'trial').endsWith('on 05/08/2026, after enrolment had begun.')); // day first
  assert.ok(A.registrationText({ ...r, date: '10 June 2026', start: 'June 2026' }, 'trial').endsWith('on 10 June 2026.')); // the same month: not known
  assert.equal(A.registrationText({ status: 'no' }, 'review'), 'The review was not registered.');
  assert.equal(A.registrationText({}), '');
  assert.deepEqual(A.registrationChecks({ ...r, start: 'June 2026' }, 'trial'), []);
  assert.ok(/does not look like one from CTRI/.test(said(A.registrationChecks({ ...r, number: 'CTRI/2026/01' }, 'trial'))));
  assert.ok(/after enrolment had begun/.test(said(A.registrationChecks({ ...r, date: '5 August 2026', start: 'June 2026' }, 'trial'))));
  assert.ok(/only if it was registered before/.test(said(A.registrationChecks({ status: 'no' }, 'trial'))) && !A.registrationChecks({ status: 'no' }, 'study').length);
  for (const [t, m] of [['June 2026', 2026 * 12 + 5], ['5 June 2026', 2026 * 12 + 5], ['2026-06-05', 2026 * 12 + 5], ['05/06/2026', 2026 * 12 + 5], ['Sept 2025', 2025 * 12 + 8]]) assert.equal(A.monthOf(t), m, t);
  assert.ok(Number.isNaN(A.monthOf('2026')) && Number.isNaN(A.monthOf('last year')));
});

test('ethics, funding, conflicts, data and earlier versions', () => {
  const res = ethicsReview({ source: 'new', procedures: ['talk'] });
  assert.ok(A.ethicsText({ committee: 'the Institutional Ethics Committee, Example Medical College', number: 'IEC/1', date: '1 May 2026', res }).startsWith('The Institutional Ethics Committee, Example Medical College, approved the study after expedited review (IEC/1, dated 1 May 2026). Written informed consent was obtained'));
  assert.ok(A.ethicsText({ number: 'IEC/1' }).startsWith('The [INSERT: name of the ethics committee] approved the study (IEC/1, dated [INSERT: date]). [INSERT: how consent was taken.]'));
  assert.equal(A.ethicsText({}), '');
  assert.equal(A.fundingText({ kind: 'none' }), 'This work received no specific funding.');
  assert.equal(A.fundingText({ kind: 'funded', source: 'ICMR (grant 1).', role: 'none' }), 'This work was funded by ICMR (grant 1). The funder had no part in the design, the conduct, the analysis, the writing or the decision to publish.');
  assert.equal(A.conflictText({ kind: 'none' }, 1), 'The author has no conflicts of interest to declare.');
  assert.equal(A.dataText({ kind: 'request', where: 'With the approval of the ethics committee' }), 'The data, with identifiers removed, are available from the corresponding author on request, with the approval of the ethics committee.');
  assert.equal(A.SHARING.length, 7);
  assert.equal(A.dataText({ kind: 'trial' }).split('[INSERT:').length - 1, 7);
  assert.equal(A.dataText({ kind: 'trial', ipd: 'No' }).split('Not applicable.').length - 1, 6);
  assert.ok(/seven questions/.test(said(A.statementChecks({ trial: true, data: { kind: 'request' } }))));
  assert.equal(A.earlierText({ kind: 'thesis', text: 'The MD thesis of A.R.N., 2026' }), 'This paper comes from the MD thesis of A.R.N., 2026.');
  for (const f of [A.fundingText, A.conflictText, A.dataText, A.earlierText]) { assert.equal(f({}), ''); assert.equal(f({ kind: 'constructor' }), ''); }
});

test('the title page and the letter; nothing is declared that the authors have not ticked', () => {
  const o = { title: 'Prevalence of X', people: PEOPLE, earlier: A.earlierText({ kind: 'none' }), conflicts: A.conflictText({ kind: 'none' }), ai: A.aiText(AI).all };
  const page = blocksText(A.titlePageBlocks({ ...o, short: 'X', type: 'Original article', counts: { abstract: 240, text: 2900, table: 3, figure: 1, references: 28 }, statements: [['Funding', 'None.'], ['Empty', '']] }));
  assert.ok(page.includes('Corresponding Author\n\nAsha Rani Naik. Department of Community Medicine') && page.includes('Email: asha@example.org. Phone: +91 90000 00000') && page.includes('Asha Rani Naik: https://orcid.org/0000-0002-1825-0097'));
  assert.ok(page.includes('Words in the abstract: 240. Words in the text: 2,900. Tables: 3. Figures: 1. References: 28.') && page.includes('Funding\n\nNone.') && !page.includes('Empty'));
  assert.ok(blocksText(A.titlePageBlocks({})).includes('Words in the abstract: [INSERT: number].'));
  const letter = (l) => blocksText(A.letterBlocks({ journal: 'Example Journal', type: 'Original article', date: '26 December 2026', ...l }, o));
  assert.ok(letter({}).includes('Please consider our paper "Prevalence of X" for publication in Example Journal as an original article.') && letter({}).includes('Dear Editor,') && letter({ editor: 'Dr R. Rao' }).includes('Dear Dr R. Rao,'));
  assert.ok(!letter({}).includes('All authors have read') && !letter({}).includes('The paper is not under consideration'));
  assert.ok(letter({ agreed: true, sole: true }).includes('All authors have read and approved the manuscript, agree to its submission, and meet the ICMJE conditions of authorship. The paper is not under consideration by another journal. No part of this work has been published or presented before.'));
  assert.ok(letter({}).includes('We used ChatGPT') && letter({ reviewers: 'Dr A, B' }).includes('with whom we have no close ties: Dr A, B.'));
  assert.ok(letter({}).trim().endsWith('Asha Rani Naik, MD\n\nFor all the authors\n\nDepartment of Community Medicine, Example Medical College, Sundaragada, Odisha, India. Email: asha@example.org. Phone: +91 90000 00000'));
  for (const x of [A.letterBlocks({}, {}), A.titlePageBlocks({}), A.statementBlocks([['Funding', '', 'who paid']], { gamer: A.gamerRows({}) })]) assert.ok(!/undefined|\[object/.test(blocksText(x)));
});
