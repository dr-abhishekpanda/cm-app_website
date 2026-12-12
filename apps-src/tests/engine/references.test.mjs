/* References: PubMed, RIS and BibTeX exports read correctly; Vancouver output matches the NLM's
 * samples of formatted references for the ICMJE Recommendations, character for character; page
 * ranges elided as NLM does; RIS round trip; duplicates and missing details found.
 * Expected strings are the NLM samples (nlm.nih.gov/bsd/uniform_requirements.html) or PubMed's own
 * records (pages, issue and date as PubMed lists them), typed out by hand, not taken from the code. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseName, elidePages, expandPages, detectFormat, parseMedline, parseRis, parseBibtex, parseReferences, vancouver, toRis, findDuplicates, referenceChecks } from '../../engine/references.js';

const MEDLINE = `PMID- 10480833
OWN - NLM
STAT- MEDLINE
VI  - 319
IP  - 7211
DP  - 1999 Sep 11
TI  - How to randomise.
PG  - 703-4
LID - 10.1136/bmj.319.7211.703 [doi]
FAU - Altman, D G
AU  - Altman DG
AD  - ICRF Medical Statistics Group, Centre for Statistics in Medicine, Institute of Health
      Sciences, Oxford OX3 7LF.
FAU - Bland, J M
AU  - Bland JM
LA  - eng
PT  - Journal Article
TA  - BMJ
JT  - BMJ (Clinical research ed.)
PMC - PMC1116549
PST - ppublish
SO  - BMJ. 1999 Sep 11;319(7211):703-4. doi: 10.1136/bmj.319.7211.703.

PMID- 33499930
VI  - 10
IP  - 1
DP  - 2021 Jan 26
TI  - PRISMA-S: an extension to the PRISMA Statement for Reporting Literature Searches in
      Systematic Reviews.
PG  - 39
LID - 10.1186/s13643-020-01542-z [doi]
LID - 39
AU  - Rethlefsen ML
AU  - Kirtley S
AU  - Waffenschmidt S
AU  - Ayala AP
AU  - Moher D
AU  - Page MJ
AU  - Koffel JB
CN  - PRISMA-S Group
LA  - eng
PT  - Journal Article
TA  - Syst Rev
JT  - Systematic reviews
PST - epublish
`;

const RIS = `TY  - JOUR
AU  - McGowan, Jessie
AU  - Sampson, Margaret
AU  - Salzwedel, Douglas M.
AU  - Cogo, Elise
AU  - Foerster, Vicki
AU  - Lefebvre, Carol
TI  - PRESS Peer Review of Electronic Search Strategies: 2015 Guideline Statement
T2  - Journal of Clinical Epidemiology
J2  - J Clin Epidemiol
VL  - 75
SP  - 40
EP  - 46
PY  - 2016
DO  - 10.1016/j.jclinepi.2016.01.021
ER  -
`;

const BIBTEX = `@article{doig2005randomization,
  title={Randomization and allocation concealment: a practical guide for researchers},
  author={Doig, Gordon S and Simpson, Fiona},
  journal={Journal of critical care},
  volume={20},
  number={2},
  pages={187--191},
  year={2005},
  publisher={Elsevier}
}`;

test('names: PubMed, RIS and BibTeX forms, particles, and organisations', () => {
  assert.deepEqual(parseName('Altman DG', { medline: true }), { family: 'Altman', initials: 'DG', suffix: '' });
  assert.deepEqual(parseName('van der Meer J', { medline: true }), { family: 'van der Meer', initials: 'J', suffix: '' });
  assert.deepEqual(parseName('Altman, D. G.'), { family: 'Altman', initials: 'DG', suffix: '' });
  assert.deepEqual(parseName('Salzwedel, Douglas M.'), { family: 'Salzwedel', initials: 'DM', suffix: '' });
  assert.deepEqual(parseName('Douglas G. Altman'), { family: 'Altman', initials: 'DG', suffix: '' });
  assert.deepEqual(parseName('Ludwig van Beethoven'), { family: 'van Beethoven', initials: 'L', suffix: '' });
  assert.deepEqual(parseName('Dupont, Jean-Pierre'), { family: 'Dupont', initials: 'JP', suffix: '' });
  assert.deepEqual(parseName('World Health Organization'), { org: 'World Health Organization' });
  assert.deepEqual(parseName('International Institute for Population Sciences'), { org: 'International Institute for Population Sciences' });
});

test('page ranges drop repeated digits as NLM does, and expand back for RIS', () => {
  for (const [a, b, want] of [['703', '704', '703-4'], ['1234', '1239', '1234-9'], ['123', '145', '123-45'], ['99', '101', '99-101'], ['1000', '1002', '1000-2'], ['187', '191', '187-91'], ['93', '113', '93-113'], ['39', '39', '39'], ['e123', '', 'e123']]) {
    assert.equal(elidePages(a, b), want, `${a}-${b}`);
  }
  assert.equal(elidePages('284–287'), '284-7');
  assert.deepEqual(expandPages('703-4'), ['703', '704']);
  assert.deepEqual(expandPages('99-101'), ['99', '101']);
  assert.deepEqual(expandPages('e123'), ['e123', '']);
});

test('PubMed format: records, continuation lines, DOI, collective author; Vancouver as PubMed lists them', () => {
  assert.equal(detectFormat(MEDLINE), 'medline');
  const [a, b] = parseMedline(MEDLINE);
  assert.equal(a.pmid, '10480833');
  assert.equal(a.doi, '10.1136/bmj.319.7211.703');
  assert.equal(vancouver(a), 'Altman DG, Bland JM. How to randomise. BMJ. 1999;319(7211):703-4. doi:10.1136/bmj.319.7211.703');
  assert.equal(vancouver(a, { date: 'full', doi: 'none', pmid: true }), 'Altman DG, Bland JM. How to randomise. BMJ. 1999 Sep 11;319(7211):703-4. PubMed PMID: 10480833.');
  assert.equal(b.title, 'PRISMA-S: an extension to the PRISMA Statement for Reporting Literature Searches in Systematic Reviews.');
  // More than six authors: the first six, then et al. (ICMJE); with every author, the group follows a semicolon.
  assert.equal(vancouver(b), 'Rethlefsen ML, Kirtley S, Waffenschmidt S, Ayala AP, Moher D, Page MJ, et al. PRISMA-S: an extension to the PRISMA Statement for Reporting Literature Searches in Systematic Reviews. Syst Rev. 2021;10(1):39. doi:10.1186/s13643-020-01542-z');
  assert.ok(vancouver(b, { etal: 0, doi: 'none' }).startsWith('Rethlefsen ML, Kirtley S, Waffenschmidt S, Ayala AP, Moher D, Page MJ, Koffel JB; PRISMA-S Group. PRISMA-S:'));
  assert.ok(vancouver(b, { etal: 3, doi: 'url' }).startsWith('Rethlefsen ML, Kirtley S, Waffenschmidt S, et al. PRISMA-S'));
  assert.ok(vancouver(b, { doi: 'url' }).endsWith('Syst Rev. 2021;10(1):39. https://doi.org/10.1186/s13643-020-01542-z'));
});

test('the NLM samples for the ICMJE Recommendations, character for character', () => {
  const halpern = { type: 'JOUR', authors: ['Halpern SD', 'Ubel PA', 'Caplan AL'].map((n) => parseName(n, { medline: true })), title: 'Solid-organ transplantation in HIV-infected patients', journal: 'N Engl J Med', year: '2002', date: '2002 Jul 25', volume: '347', issue: '4', pages: '284-7' };
  assert.equal(vancouver(halpern, { date: 'full' }), 'Halpern SD, Ubel PA, Caplan AL. Solid-organ transplantation in HIV-infected patients. N Engl J Med. 2002 Jul 25;347(4):284-7.');
  assert.equal(vancouver({ ...halpern, issue: '' }), 'Halpern SD, Ubel PA, Caplan AL. Solid-organ transplantation in HIV-infected patients. N Engl J Med. 2002;347:284-7.');
  const book = { type: 'BOOK', authors: ['Murray, P R', 'Rosenthal, K S', 'Kobayashi, G S', 'Pfaller, M A'].map((n) => parseName(n)), title: 'Medical microbiology', edition: '4', place: 'St. Louis', publisher: 'Mosby', year: '2002' };
  assert.equal(vancouver(book), 'Murray PR, Rosenthal KS, Kobayashi GS, Pfaller MA. Medical microbiology. 4th ed. St. Louis: Mosby; 2002.');
  const chapter = { type: 'CHAP', authors: ['Meltzer PS', 'Kallioniemi A', 'Trent JM'].map((n) => parseName(n, { medline: true })), title: 'Chromosome alterations in human solid tumors', editors: ['Vogelstein B', 'Kinzler KW'].map((n) => parseName(n, { medline: true })), bookTitle: 'The genetic basis of human cancer', place: 'New York', publisher: 'McGraw-Hill', year: '2002', pages: '93-113' };
  assert.equal(vancouver(chapter), 'Meltzer PS, Kallioniemi A, Trent JM. Chromosome alterations in human solid tumors. In: Vogelstein B, Kinzler KW, editors. The genetic basis of human cancer. New York: McGraw-Hill; 2002. p. 93-113.');
  const thesis = { type: 'THES', authors: [parseName('Borkowski MM', { medline: true })], title: 'Infant sleep and feeding: a telephone survey of Hispanic Americans', place: 'Mount Pleasant (MI)', publisher: 'Central Michigan University', year: '2002' };
  assert.equal(vancouver(thesis), 'Borkowski MM. Infant sleep and feeding: a telephone survey of Hispanic Americans [dissertation]. Mount Pleasant (MI): Central Michigan University; 2002.');
  const web = { type: 'ELEC', authors: [], title: 'eatright.org', place: 'Chicago', publisher: 'Academy of Nutrition and Dietetics', year: 'c2016', cited: '2016 Dec 27', url: 'http://www.eatright.org/' };
  assert.equal(vancouver(web), 'eatright.org [Internet]. Chicago: Academy of Nutrition and Dietetics; c2016 [cited 2016 Dec 27]. Available from: http://www.eatright.org/.');
  // A report on the internet, in the same pattern (WHO's guideline, as cited elsewhere in this app).
  const who = { type: 'RPRT', authors: [parseName('World Health Organization')], title: 'Foodborne disease outbreaks: guidelines for investigation and control', place: 'Geneva', publisher: 'World Health Organization', year: '2008', url: 'https://www.who.int/publications/i/item/9789241547222', cited: '2026 Dec 12' };
  assert.equal(vancouver(who), 'World Health Organization. Foodborne disease outbreaks: guidelines for investigation and control [Internet]. Geneva: World Health Organization; 2008 [cited 2026 Dec 12]. Available from: https://www.who.int/publications/i/item/9789241547222');
  assert.equal(vancouver({ ...who, url: '', cited: '' }), 'World Health Organization. Foodborne disease outbreaks: guidelines for investigation and control. Geneva: World Health Organization; 2008.');
  const group = { type: 'JOUR', authors: [{ org: 'Diabetes Prevention Program Research Group' }], title: 'Hypertension, insulin, and proinsulin in participants with impaired glucose tolerance', journal: 'Hypertension', year: '2002', volume: '40', issue: '5', pages: '679-86' };
  assert.equal(vancouver(group), 'Diabetes Prevention Program Research Group. Hypertension, insulin, and proinsulin in participants with impaired glucose tolerance. Hypertension. 2002;40(5):679-86.');
});

test('RIS and BibTeX: abbreviations, page ranges, accents; checks; RIS round trip; duplicates', () => {
  assert.equal(detectFormat(RIS), 'ris');
  const [press] = parseRis(RIS);
  assert.equal(vancouver(press), 'McGowan J, Sampson M, Salzwedel DM, Cogo E, Foerster V, Lefebvre C. PRESS Peer Review of Electronic Search Strategies: 2015 Guideline Statement. J Clin Epidemiol. 2016;75:40-6. doi:10.1016/j.jclinepi.2016.01.021');
  assert.deepEqual(referenceChecks(press), []);
  assert.equal(detectFormat(BIBTEX), 'bibtex');
  const [doig] = parseBibtex(BIBTEX);
  assert.equal(vancouver(doig), 'Doig GS, Simpson F. Randomization and allocation concealment: a practical guide for researchers. Journal of critical care. 2005;20(2):187-91.');
  assert.ok(referenceChecks(doig).some((c) => c.includes('NLM Catalog')));
  assert.equal(parseBibtex('@article{x, author={M{\\"u}ller, Hans and Garc{\\\'\\i}a, Ana}, title={T}, journal={J}, year={2020}}')[0].authors.map((a) => a.family).join(';'), 'Müller;García');
  // Round trip through RIS keeps what Vancouver needs.
  const { records } = parseReferences(MEDLINE);
  const again = parseRis(toRis(records));
  assert.deepEqual(again.map((r) => vancouver(r)), records.map((r) => vancouver(r)));
  // The same article from two sources, and a different one.
  const dup = [...parseMedline(MEDLINE), ...parseRis(RIS), { ...parseMedline(MEDLINE)[0], pmid: '', doi: '' }];
  assert.deepEqual(findDuplicates(dup), [[0, 3]]);
  // Missing details are named.
  assert.ok(referenceChecks({ type: 'JOUR', authors: [], title: 'A STUDY OF ANAEMIA IN SCHOOLS', journal: 'Indian J Community Med', year: '2026' }).length === 3);
});
