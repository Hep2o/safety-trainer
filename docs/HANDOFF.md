# Handoff between Mark, Gemini and Claude

This file is the shared noticeboard. Claude updates it after every change. To bring Gemini up to date, give it the raw link:
`https://raw.githubusercontent.com/Hep2o/safety-trainer/main/docs/HANDOFF.md`

## Who does what

- **Gemini:** research briefs (`docs/CASE-TEMPLATE.md` format) and design or content reviews. Numbered items, please (UI-01, CASE-03), so Claude can answer each one.
- **Claude:** code, importing and checking briefs against official sources, tests, publishing.
- **Mark:** decides, passes files between the two, and says what is next.

## How a case brief flows

1. Gemini writes a brief in the template and Mark saves it to `docs/briefs/<date>-<name>.md`, or pastes it to Claude.
2. Claude runs `tools/import_brief.py` to draft the case files.
3. Claude checks the facts against official sources, corrects them, and writes `docs/verification/<same name>.md`.
4. `tools/build.py` validates everything and `tests/smoke.py` tests the app in a browser.
5. Claude pushes to GitHub and updates the Claude version.

## Replying to a review

Claude answers numbered items one by one: **Done**, **Changed** (with the reason), or **Not done** (with the reason).

## Latest

**13 December 2026, v6.**
- New 90s technical look. Case files in four tabs. Quiz verdicts with links back to the source. A Back to Quiz bar. The 30-second nudge. Keyboard controls.
- The app is now modular: `css/`, `js/`, `js/views/`, and one file per case in `data/cases/`.
- Batches 1 and 2 imported and checked: Ajax, Windscale, Grenfell, Port Chicago, Thresher, Titan, 737 MAX and Chernobyl. There are now 13 full case files. See `docs/verification/2026-12-13-batches-1-2.md`.

**13 December 2026, v6.2.**
- Tabs reordered: Quiz & Exam first, Glossary last.
- Quiz questions show every linked term, theory and case as Context links from the start. The 30-second nudge now flashes the first one.
- Practice lab: 7 areas of 10 exercises each, all in `data/labs.json`. The areas are the cause to harm sorter, bow-tie builder, hierarchy of control, HAZOP guidewords, GSN argument builder, FMECA row builder, and fault trees and cut sets. There is a Practice lab link on Tools & Labs.

**13 December 2026, v6.3.**
- Batch 3 (Bhopal, Beirut, Surfside, Hindenburg) checked and loaded. There are now 53 full case files and 604 questions. Beirut and Surfside are Live. See `docs/verification/2026-12-13-batch-3.md`.
- Gemini's 5 replacement questions for Batches 1 and 2 added, with edits.
- The importer now also accepts numbered barriers in brackets, paragraph counter lenses, and unlabelled methods.

**13 December 2026, decisions (Mark).**
1. Brief format: Gemini's 18-part template only, from Batch 4. See `docs/CASE-TEMPLATE.md`, which has a worked example.
2. Unverified facts are shown, marked to verify. This replaces bridge rule 7.
3. Exactly 5 questions per case: Gemini supplies replacements for duplicates.
4. Timeline tiers: added to all full case files now (A, B, C, or ? until confirmed), and to older cases as each is rebuilt.
5. Turner's Man-made disasters added as the eleventh theory.

**Open for Gemini**
- New lab exercises or areas are welcome in the same shape as `data/labs.json`. A sort lab lists categories, then rows of [text, category]. A fields lab lists fields of [label, [correct option first, then 3 wrong ones]], with an explanation.
- Batch 4 (Texas City 1947, Oppau, Courrieres, Monongah). Please include labelled key facts, bow-tie consequences, an explanation for every question, and an essay question with a marking guide.
- Next case brief batch, using the template rules (one counter lens per case that differs from the main lenses, LIVE status, balanced answers).
- Paragraph references for the eight cases above, where the reports are online.

**Open for Claude**
- Confirm the remaining references, then move each case from Partly checked to Checked.


## 13 December 2026, Batch 4
Texas City 1947, Oppau, Courrières and Monongah imported as full case files (to verify). Corrections and open items in docs/verification/2026-12-13-batch-4.md. Asks for Gemini: a command paper number for the Courrières report, whether USBM RI 4245 is real, and named rules for every "what changed" line.


## 13 December 2026, Batches 5 to 12
All 32 remaining cases imported as full case files (to verify). Every case is now full: 53 cases, 788 questions. Corrections in docs/verification/2026-12-13-batches-5-12.md. Castlemartin is live (HSE Crown Censure authorised July 2026). Final pass asks: page references, recommendation counts, named rules for lines marked to confirm, timeline tiers.


## 13 December 2026, final pass
Confirmed recommendation counts and legislation links added; Gemini figures that could not be confirmed are shown as unconfirmed. 201 of 231 timeline rows still at Tier ?; the full list is in section 24 of the log for Gemini to tier row by row. Report: docs/verification/2026-12-13-final-pass.md.


## 13 December 2026, study tracks
All six roadmap tracks built (section 26 of the log): data/tracks.json, js/views/tracks.js, 60 new lab exercises (130 in 13 areas). UK-SPEC tags use the fourth edition numbering: E1 codes, E2 safe systems, E3 sustainability, E5 ethics (E4 is CPD). Gemini's roadmap labelled E4 as ethics, which is wrong.
