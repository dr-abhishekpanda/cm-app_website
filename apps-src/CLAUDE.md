# apps-src: Shared Source for the #CM-APP Family

One source tree builds five offline web apps for dr-abhishekpanda-cm.app. Each app is a subset of the same tested engine, UI kit and content library, so the same data give the same answer everywhere.

| App | Site path | Phase |
|---|---|---|
| #RESEARCH-APP | /research-app/ | Built first; ships in waves from Phase 0 |
| #EPI-APP | /epi-app/ | Begun in Phase 2f for the outbreak toolkit; completed in Phase 6 |
| #BIOSTATS-APP | /biostats-app/ | Phase 6a, from the shared modules |
| #CM-EPI-BIO-APP | /cm-app/cm-epi-bio/ | Phase 7 |
| #CM-APP | /cm-app/ | Phase 7, the full toolkit hub |

ROADMAP.md has the phase plan, BUILD-LOG.md the dated record, DEPLOY.md the release steps.

## Commands

Run from `apps-src/`.

| Task | Command |
|---|---|
| Install dev dependencies | `npm install` |
| Engine tests (SciPy, statsmodels, mpmath and R references) | `npm test` |
| Run every generated R and Python script against the app (needs R with survival, psych, metafor, car, pROC, afex, epitools, deSolve, and Python with SciPy, statsmodels, pingouin, lifelines, scikit-posthocs, scikit-learn; R is skipped with a note if absent) | `npm run test:code` |
| Build one app, or all | `npm run build -- research-app` / `npm run build` |
| Smoke test a built app | `npm run e2e -- research-app`, `npm run e2e -- epi-app` or `npm run e2e -- biostats-app` (add `--shots <dir>` for screenshots; each app other than #RESEARCH-APP has its checks in `tests/e2e/<app>.mjs`, on `harness.mjs`) |
| Regenerate reference values | `python3 -I tools/refgen/engine_ref.py` (needs scipy, mpmath); for the epidemiology measures `Rscript --vanilla tools/refgen/epi_ref.R` (needs R with epiR, epitools) and `python3 -I tools/refgen/epi_ref.py` (needs statsmodels); for stratified analysis and standardisation `Rscript --vanilla tools/refgen/strat_ref.R` and `python3 -I tools/refgen/strat_ref.py`; for Mantel-Haenszel and Peto meta-analysis `Rscript --vanilla tools/refgen/meta_mh_ref.R` (needs metafor); for diagnostic accuracy and ROC `node tools/refgen/diag_input.mjs`, then `Rscript --vanilla tools/refgen/diag_ref.R` (needs epiR, pROC) and `python3 -I tools/refgen/diag_ref.py` (needs statsmodels, scikit-learn); for vaccine effectiveness `Rscript --vanilla tools/refgen/vaccine_ref.R` (needs epiR); for the outbreak tools `node tools/refgen/outbreak_input.mjs`, then `Rscript --vanilla tools/refgen/outbreak_ref.R` (needs epiR); for stepped-wedge trials `python3 -I tools/refgen/stepped_ref.py` (needs numpy, scipy), and as a check by simulation, which takes minutes, `Rscript --vanilla tools/refgen/stepped_sim.R 21 2500` (needs lmerTest); for the reporting guidelines `python3 -I tools/refgen/guidelines_ref.py <folder of saved full texts>`; for GRADE `python3 -I tools/refgen/grade_ref.py` (needs scipy); for the project tools `python3 -I tools/refgen/project_ref.py` (needs num2words); for health economics `python3 -I tools/refgen/economics_ref.py` (needs numpy, scipy; give it the folder with the saved tables of weights to read those again); for the results of a class `Rscript --vanilla tools/refgen/itemanalysis_ref.R` (needs psych, jsonlite); for QR codes `python3 -I tools/refgen/qr_ref.py` (needs qrcode); for transmission `python3 -I tools/refgen/transmission_ref.py > tests/ref/transmission.json` and for prevention and the two lists `python3 -I tools/refgen/population_ref.py > tests/ref/population.json` (need numpy, scipy, statsmodels) |
| Answers for the practice sets, worked out independently | `node tools/refgen/practice_input.mjs \| python3 -I tools/refgen/practice_ref.py > tests/ref/practice.json` (needs numpy, scipy), then `node tools/refgen/practice_sets.mjs` and `node tools/refgen/class_tests.mjs` for a new bank |
| Draw a new app icon | `python3 -I tools/outline_icon.py E apps/epi-app/icon.svg` (needs fonttools, brotli) |

The build writes `../<app-path>/`: `index.html` (one file, fonts and formulas inside), `sw.js`, `manifest.webmanifest`, `icon.svg` and four PNG icons. It also adds a `no-cache` rule for the app to the root `_headers`. The e2e test and the PNG icons use the Playwright installed on the machine; Playwright is deliberately not a dependency here.

## Layout

| Folder | Holds |
|---|---|
| `engine/` | Pure functions, no DOM: special functions, distributions, formatting. Every function has reference tests. |
| `ui/` | Preact UI kit: routing, settings, form controls, plots, shell, app CSS over `brand/ews.css`. |
| `modules/` | `tools/`, `learn/`, `practice/` per topic (`learn/page.jsx` and `practice/page.jsx` are the pages they share; `learn/paths.js` holds the paths and the competencies, `practice/test.jsx` and `practice/class-results.jsx` the class tests; `practice/index.js` lists the banks for the tests); `home/` index views; `registry.js` lists every module as plain data: its stage, phase and which apps include it; `stages.js` the headings. |
| `apps/<app>/` | `app.config.js` (names, paths, copy, headings of its own if it has any) and `icon.svg`. `apps/start.jsx` starts every app; `apps/series.js` lists those that are live. |
| `tools/` | Build (`build.mjs`, `fonts.mjs`, `icons.mjs`), icon outliner, reference generators. |
| `tests/` | `engine/` unit tests, `ref/` reference JSON, `e2e/` browser smoke test. |

**The files of a module carry its id**: `modules/tools/<id>.jsx`, `modules/learn/<id>.jsx` and `modules/practice/<id>.js`, each with a default export. The build looks them up in `registry.js` and puts into an app only the files of its own modules (`app:parts` in `tools/build.mjs`), so a new module needs no list of imports. A module without a file in `modules/tools/` is a lesson with its practice set (`epidemiology` is the first).

A tool can be opened ready for a design from its address, such as `#/tool/measures?tab=two&design=case-control`. `modules/presets.js` lists the keys and values each tool accepts; tools read them with `pick()` and fall back to their usual start for anything else. The design chooser's links are checked against that list in `tests/engine/designs.test.mjs`, and the links from a checklist entry to a tool (`modules/aids.js`) in `tests/engine/reporting.test.mjs`.

## Rules

1. **Engine first.** A new calculation gets reference values from an independent implementation (SciPy, statsmodels, R output, or a worked example in a named textbook) and a test before any UI uses it. Regenerate references only to add cases, never to make a failing test pass.
2. **Offline in public.** No network calls at run time, no CDNs: fonts are embedded, formulas are MathML made at build time (write `tex\`...\`` or `texd\`...\``). The only planned exception is AI Mode (Phase 5), behind individual access codes.
3. **No silent wrong answers.** Validate every input inline; never `alert()`. Use exact methods where the sample is small (exact p for small-sample nonparametric tests, t not z for t statistics), and say which method ran.
4. **Every result is reportable.** Give the estimate, its confidence interval where one exists, a report sentence with a copy button, and the method's reference.
5. **Benchmarks carry their source and date** (NFHS-5, SRS bulletin year, HMIS year). No benchmark without a citation.
6. **Brand.** EWS v1.0 tokens from `brand/ews.css`; app layer in `ui/css/app.css`. The epidemic curve appears only in the outbreak module. Footer credit stays exactly as in `ui/shell.jsx`. No eyebrow labels (small uppercase labels above headings): use the page title, section headings and subheadings, in normal case (owner's preference, November 2026; `brand/ews.css` stays at v1.0 until the owner issues v1.1).
7. **Language.** Indian English (programme, analyse, randomisation), straight quotes, no emoji. Avoid the owner's banned words (delve, intricate, pivotal, underscore, crucial, landscape, realm, tapestry, testament, meticulous, commendable, foster, navigate, showcase, paramount, resonate, unwavering, compelling, elevate, surpass, holistic, seamless; "robust" only in its statistical sense).
8. **References are verified.** Cite only sources checked against PubMed, the publisher, or the government portal. Never invent a DOI, PMID, page range or guideline clause.
9. **Storage** goes through `store` in `ui/core.jsx` (wrapped in try/catch); keys start with the app id (`research:`).
10. **Layouts** must not scroll sideways at 320 px, and blocks must not touch. `.stack` puts space between neighbours, but a component's own `margin:0` cancels it: give such a component its space beside the other `.stack > * + ...` rules in `ui/css/app.css`. `tests/e2e/all-tools.mjs` opens every tool on every tab at 360 px and 1280 px and checks both, and that no link leads to a module which the app does not have. A table wider than its frame scrolls inside it, with the first column in view (`useScrolls` in `ui/results.jsx`). A tool that writes to the address must first check that the address is still its own, or it undoes a link the reader has just followed.
11. **Shared code never names an app.** Only `apps/series.js` and the `elsewhere` setting of an app name the others. Tools read `config.name`; exported scripts take the app's name and file names from `setCodeApp` (called in `ui/app.jsx`).
12. **Oldest browsers: Safari 15, Chrome 87, Firefox 78.** The build converts newer syntax but not newer functions, and one unreadable regular expression blanks the whole app. No lookbehind, `Object.hasOwn`, `Array.at`, `structuredClone` or the like; `tests/engine/compat.test.mjs` and `tests/e2e/older-browser.mjs` check this.
13. **Exports are neutral.** Figures and Word files that users put in their own papers are black, white and grey, without EWS colours.
14. **Word and Excel files follow the schema.** Word can refuse a file whose elements are out of order, or a table cell without a paragraph (which the schema allows), and LibreOffice does not notice. After a change to `engine/docx.js`, or `engine/xlsx.js`, run `npm test` with `WML_XSD` set to the ISO/IEC 29500 transitional `wml.xsd` (its `sml.xsd` stands beside it). A sum in a workbook is a formula with its result beside it; the tests let LibreOffice work the formulas out from a file whose stored results are wrong.
15. **Checklists** keep the numbers, order and item names of the source, with descriptions in our own words and the source credited, whatever the licence: several (COREQ, SRQR, TIDieR, CARE, TREND, SQUIRE, GRRAS) are not open to change or copy. `engine/guidelines.js` holds the reporting guidelines; `tests/ref/guidelines.json` holds the numbers and names read from the original tables, and the tests compare the two. The appraisal tools in `engine/appraisal.js` follow the same rule: domains, judgements and the overall rule as published, questions in our own words.
16. **Checks that read a pasted text** (`engine/draftcheck.js`, `numbercheck.js`, `stylecheck.js`) are patterns, tuned on published papers. A figure for their accuracy comes only from papers not used for tuning, read once by the finished check; `tests/ref/numbercheck-papers.json` lists the PMC numbers used so far, and the full texts are not kept in the repository. A finding quotes the sentence, and the page says that it can be a misreading.
17. **What the user typed, inside a sentence**, goes through `inner()` in `engine/format.js`, never a bare `toLowerCase()` of the first letter: "ASHA workers" and "HIV infection" keep their capitals.
18. **Saved values are never trusted.** The study plan may be damaged or come from another version: read each value as the kind it should be (`str`, `list`, `obj`), and use a saved value as a key only through `oneOf()` in `engine/format.js` or a `Map`, so that "constructor" finds nothing. The damaged plan in `tests/e2e/smoke.mjs` grows with every tool that writes to the plan.
19. **Words that people sign** (authorship, conflicts, consent, sole submission, the use of AI) are written only from an answer or a tick. Anything not answered stays a place to fill in, `[INSERT: ...]`, and is marked on the page and in the Word file. `modules/paper.js` turns the plan into these statements for every tool.
20. **Figures that age** (India's cost-effectiveness threshold, WHO's standard for years lost, the GBD weights, the versions of guidelines, the promotion rules of the NMC in `engine/authors.js`, the rules of the UGC and ONOS in `engine/peer.js`, the editions of India's health data in `engine/sources.js`, the incubation periods and R₀ in `engine/diseases.js`) stand in the engine once, with their source and date beside them and on the page. Look them up again before each release: the threshold in `engine/economics.js` changed in the very month it was written.
21. **Lessons and practice sets.** A lesson is data for `modules/learn/page.jsx`: sections with a depth, whose numbers come from the engine and are never typed; every lesson has a question to check yourself, at least three references and figures to try where they help. A practice bank is data for `modules/practice/page.jsx`: at least 16 templates and four at each depth, with the working, and the usual slips named. Each calculated answer is worked out again in `tools/refgen/practice_ref.py` from the numbers in the question, never from the app's formula: `node tools/refgen/practice_input.mjs | python3 -I tools/refgen/practice_ref.py > tests/ref/practice.json`. The studies in questions are invented, and the pages say so. Code in a stem, a question or the working stands between « and ». A table must show its most important column at 360 px without a scroll.
22. **A code given to a class keeps its questions.** After a bank is live, new templates get `since: 2` and the bank `version: 2`; its new codes then read I1234.2 and the old ones stay as they were. `tests/ref/practice-sets.json` holds a print of 15 sets for each bank (`node tools/refgen/practice_sets.mjs` adds new banks). Only a mistake in a question is a reason to renew a print, and BUILD-LOG.md says so. Class tests draw on all banks: `EDITIONS` in `engine/classtest.js` lists the topics behind the bits of a code and the version of each bank. A new bank, or a new version of one, needs a new edition with the topics only added at the end (a code has room for 38 topics, and 37 are taken); then `node tools/refgen/class_tests.mjs` adds its prints to `tests/ref/class-tests.json`.
23. **The results of a class** (`modules/practice/class-results.jsx`) hold names and marks. They live in the page only: no `store`, no address, no network. Paths and competencies stand in `modules/learn/paths.js`; a lesson that an app does not have is named in its `elsewhere` setting, and a competency without a lesson says so.
24. **An app of its own.** Give `apps/<app>/` a config and an icon, add it to `APPS` in `tools/build.mjs` and to `apps/series.js`, and name it in the `apps` of its modules. With `stages` in the config it lists them under headings of its own: every module once, in the order of the page (`tests/engine/paths.test.mjs`). The page of a tool starts with `<PageHead tool …>`, which writes that heading above the title. Its checks go in `tests/e2e/<app>.mjs`.

## Git

- One feature branch and pull request per phase or wave. Merge only when the owner asks: on 7 November 2026 the owner asked Claude to merge the Phase 0 and 1 stack; on 12 December 2026, the pending stack (#11 to #19), and then to review and merge each wave as it is finished. So: run every suite, review the diff, open the pull request, merge it, and check the deploy. Never push to `main` directly.
- The clone is shallow: `git fetch origin main` before pushing or opening a PR.
- Never commit `node_modules`. Keep `package.json` inside `apps-src/` (a root `package.json` makes Workers Builds install and upload dependencies).
- Commit the built app folders; Cloudflare serves them as plain files.
- Do not move or edit `/imnci/` or `/kavach/`. Retire an old build only when its replacement is live.
