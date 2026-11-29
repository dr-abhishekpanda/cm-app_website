# AMR Tools Compendium: Source

This folder builds [`/amr-tools-compendium/`](https://dr-abhishekpanda-cm.app/amr-tools-compendium/), the #CM-APP web app that brings published checklists for antimicrobial stewardship (AMS), infection prevention and control (IPC) and One Health into one page. Users fill in a tool, see the score as its publisher defines it, and download the result as Excel, Word or PDF.

Answers and saved records stay in the browser's local storage. The page makes no network calls except for the Google Fonts stylesheet; without a connection it falls back to system fonts.

Cloudflare does not serve this folder (it is listed in `/.assetsignore`). The served file is `../amr-tools-compendium/index.html`, and it is committed together with any change made here.

**Version 1.4, 29 November 2026:** 32 interactive tools and 36 reference documents.

## Build

```
python3 build.py              # writes ../amr-tools-compendium/index.html
python3 build.py other.html   # or any other path
```

Python 3.10 or later, standard library only. The build also writes `out/tools.json` (every tool's data, for inspection; not committed). It stops with an error if a finder recommendation points to a tool or reference that does not exist. A tool whose licence status is `pending` ships as a title-and-credit stub until `INCLUDE_PENDING` is set to `True`; no tool is pending in 1.4.

## What Each File Holds

| File | Holds |
|---|---|
| `app_head.html` | Page head and all CSS (EWS v1.0 tokens) |
| `app.js` | The app: guided finder, library, forms, scoring, saved records, Excel, Word and PDF export. `VERSION` is at the top |
| `build.py` | Tool order, citations, extra links and licence URLs; checks the finder; writes the page |
| `d_*.py` | One module per source document or family of documents: items as published, scoring rules, credit and licence lines |
| `d_catalogue.py` | The 36 reference documents in the library |
| `d_finder.py` | The guided finder: roles, settings, needs, and the tools and references for each |
| `kayakalp.json`, `nqas_raw.json` | Kayakalp and NQAS Area of Concern F items, read from the NHSRC and MoHFW workbooks |
| `washfit_raw.json` | WASH FIT indicators, read from the 2022 PDF |
| `tracss_raw.json`, `tracss_items.json` | TrACSS 2026 questionnaire text and draft items, read from the PDF; `d_tracss.py` overrides the special cases |
| `parsers/` | The scripts that read those files from the publishers' PDFs and workbooks |
| `checks/` | Fidelity checks: every item in the app against the source text |
| `tests/` | Browser tests of the built page |

## Tools, Modules and Checks

| Tool | Publisher | Year | Module | Licence | Fidelity check |
|---|---|---|---|---|---|
| AMS core elements (facility) | World Health Organization | 2019 | `d_others` | open | `check_others` |
| CDC hospital core elements | US Centers for Disease Control and Prevention | 2019 | `d_cdc` | open | none kept |
| G-ASET | US Centers for Disease Control and Prevention | 2024 | `d_gaset` | open | `check_gaset` |
| Global hospital AMS checklist | Pulcini C, et al. Clinical Microbiology and Infection | 2019 | `d_pulcini` | permitted | `check_pulcini` |
| CDC outpatient core elements | US Centers for Disease Control and Prevention | 2026 | `d_cdc_out` | open | `check_cdcout` |
| AMS core elements (national) | World Health Organization | 2019 | `d_others` | open | `check_others` |
| TrACSS 2026 | FAO, UNEP, WHO and WOAH | 2026 | `d_tracss` | permitted | `check_tracss` |
| Four Moments of Antibiotic Decision Making | AHRQ | 2019 | `d_others` | open | `check_others` |
| Start smart then focus | UK Health Security Agency | 2023 | `d_others` | open | `check_others` |
| IVOS decision aid (adults) | UK Health Security Agency | 2023 | `d_ivos` | open | `check_ivos` |
| IVOS decision aid (paediatrics) | UK Health Security Agency | 2024 | `d_ivos` | open | `check_ivos` |
| IPCAF | World Health Organization | 2018 | `d_ipcaf` | open | `check_ipcaf` |
| HHSAF | World Health Organization | 2010 | `d_hhsaf` | permitted | none kept |
| Hand hygiene observation form | WHO (2009), as reproduced by NCDC (2020) | 2009, 2020 | `d_others` | permitted | none kept |
| IPC minimum requirements (primary) | World Health Organization | 2023 | `d_others` | open | `check_others` |
| IPC minimum requirements (secondary, tertiary) | World Health Organization | 2023 | `d_ipcmr` | open | `check_ipcmr` |
| WASH FIT | WHO and UNICEF | 2022 | `d_washfit` | open | none kept |
| Surgical Safety Checklist | World Health Organization | 2009 | `d_others` | permitted | `check_others` |
| VAP, CLABSI and CAUTI bundles | National Centre for Disease Control | 2020 | `d_others` | permitted | `check_others` |
| Kayakalp (4 facility types) | MoHFW and NHSRC | 2024 | `d_nhsrc` | permitted | in the parser |
| NQAS Area of Concern F (6 facility types) | NHSRC | as each workbook | `d_nhsrc` | permitted | in the parser |

"Open" means published under an open licence or as public guidance; "permitted" means reproduced with the publisher's permission. Every tool shows its citation, a link to the source and its licence or permission line. "In the parser" means `parse_kayakalp.py` and `parse_nqas.py` compare every total with the workbook's own formulas.

## Tests

```
for t in tests/t*.py; do python3 "$t"; done
```

The tests need Playwright for Python. They use `/usr/bin/google-chrome` if it exists, the browser named in `CHROME` if set, and otherwise Playwright's own Chromium. `AMR_APP` points them at another copy of the page. Each test ends with `ERRORS []` when the page raised no script errors; screenshots and downloaded files go to `tests/output/` (not committed).

| Test | Covers |
|---|---|
| `t1.py` | Every scored tool: all best answers give 100%, all worst answers give 0% |
| `t2.py` | IPCAF, HHSAF, WHO AMS facility, IPC-MR primary and the hand hygiene observation form; downloads; saved records; phone screens (390 px) |
| `t3.py` | Library filters, About, saved records, Surgical Safety Checklist |
| `t4.py` | The guided finder at 1280 px and 390 px; library filters (no "Coming next" left) |
| `t5.py` | NQAS department choice and scoring, Kayakalp, CDC hospital core elements; downloads |
| `t6.py` | IPC-MR secondary and tertiary, IVOS adults and paediatrics, WASH FIT; downloads |
| `t7.py` | G-ASET rubric edge cases, Pulcini checklist, CDC outpatient, TrACSS 2026; downloads; phone screens (390 px) |

## Fidelity Checks

```
export AMR_SOURCES=/path/to/AMR-Compendium-Sources   # the publishers' PDFs
export AMR_TEXT=/tmp/amr-text
python3 checks/make_text.py                          # pdftotext (poppler) into AMR_TEXT
for c in checks/check_*.py; do python3 "$c"; done
```

Each check reduces every piece of text in the app, and the source, to lowercase letters (some checks keep digits, and the G-ASET check keeps ≥), so line breaks, hyphenation and spacing do not count. Anything not found is printed. Results for 1.4:

| Check | Pieces | Not found |
|---|---|---|
| `check_others` (9 tools) | 326 | 0 |
| `check_ipcaf` | 427 | 1: the note to core component 8 leaves out a 2018 WHO web address and its access date |
| `check_ipcmr` | 178 | 0 |
| `check_ivos` | 81 | 3: the introduction (both aids) and one paediatric bullet; text split by the PDF layout, checked by eye |
| `check_pulcini` | 51 | 0 |
| `check_gaset` | 452 | 0 |
| `check_cdcout` | 63 | 0 |
| `check_tracss` | 696 | 24: text split by the PDF layout, checked by eye |

## Reading a New Edition

Put the new file in `AMR_SOURCES`, run its parser, rebuild, then run its check and the tests.

| Parser | Reads | Writes |
|---|---|---|
| `parsers/parse_kayakalp.py` | The four Kayakalp toolkit workbooks (July 2024) | `kayakalp.json` |
| `parsers/parse_nqas.py` | The six NQAS checklist workbooks | `nqas_raw.json` |
| `parsers/parse_washfit.py PDF OUT` | WASH FIT 2nd edition, assessment form (PDF pages 65 to 77) | `washfit_raw.json` |
| `parsers/parse_tracss.py PDF OUT` | TrACSS 10.0 (2026) questionnaire (PDF pages 7 to 41) | `tracss_raw.json` |
| `parsers/tracss_struct.py`, then `parsers/tracss_items.py` | `tracss_raw.json` | `tracss_blocks.json`, then `tracss_items.json` |
| `parsers/parse_ipcmr.py` | IPC-MR secondary and tertiary text (`AMR_TEXT`) | Prints the footnotes |
| `parsers/parse_qas.py TEXT OUT`, `parsers/parse_hhsaf.py TEXT` | WHO "Question, Answer, Score" layout text | Question blocks, used to draft `d_ipcaf.py` and `d_hhsaf.py` |
| `parsers/decode_shift.py FILE A B` | Text whose glyphs are shifted by 29 code points (NCDC annex) | Prints lines A to B decoded |

## Decisions on Record

- Tools are reproduced as published: wording, order, options, scoring and cut-offs. Anything the app adds is marked "App note". The compendium creates no new tool, so it needs no separate validation.
- G-ASET: items 6 and 11 apply "if pharmacists/microbiologist present at HCF". The app reads presence from item 14, which earns 5 points only when all three groups are present. If item 14 is unanswered, items 6 and 11 are scored as if the staff were present (the stricter reading). An App note in the tool says so.
- TrACSS 2026 has no total score. The results list the A to E rating chosen for each question, by section.
- CDC outpatient: CDC's suggested citation gives 2025, while Appendix B is dated 1 July 2026. The citation in the app carries both.
- Pulcini et al.: the credit line follows Elsevier's standard wording for permitted reuse. Keep it identical to the wording in the licence.

## Changing the App

1. Edit the module, `app.js` or `app_head.html`, and bump `VERSION` in `app.js`.
2. `python3 build.py`, then the tests, and the check for any tool whose text changed.
3. Commit this folder and `../amr-tools-compendium/index.html` together on a feature branch and open a pull request.

Site settings outside this folder: `/_headers` sets `Cache-Control: no-cache` for `/amr-tools-compendium/*` so a new version reaches users on their next visit, and `/worker/index.js` redirects any other capitalisation of the address (for example `/AMR-Tools-Compendium`) to `/amr-tools-compendium/`.
