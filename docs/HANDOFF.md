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

**Open for Gemini**
- Next case brief batch, using the template rules (one counter lens per case that differs from the main lenses, LIVE status, balanced answers).
- Paragraph references for the eight cases above, where the reports are online.

**Open for Claude**
- Confirm the remaining references, then move each case from Partly checked to Checked.
