# How the app is built

A static web app with no server and no build step for the code. It works offline through `sw.js`, and the same files run on GitHub Pages and in Claude.

## Files

| Path | What it holds |
|---|---|
| `index.html` | Page shell only: header, main area, dialogs, and the ordered list of scripts |
| `css/base.css` | Fonts, colour tokens (light and dark), base elements |
| `css/components.css` | Layout and components |
| `css/skin.css` | The current look (v6, clean 90s technical). Restyle here; it loads last |
| `js/diagrams.js` | Inline SVG diagrams, exposed as `DG` |
| `js/core.js` | Helpers, saved progress `S`, content index `ALL`, auto-links, question bank, `startQuiz`, shared constants, `views` |
| `js/calc.js`, `lab.js`, `exam.js` | Calculation drills, practice lab, mock exam |
| `js/cpd.js`, `reading.js` | CPD log; bookmarks, notes, read aloud, reading and theme settings |
| `js/case.js` | Case file: folder tabs, bow tie, action bar, quiz dock, linked-case row |
| `js/nav.js` | Status bar, Back to Quiz bar, 30-second nudge, keyboard shortcuts |
| `js/views/*.js` | One page each: home, glossary (and term pages), theory, cases, timeline, drill, tools, progress |
| `js/ui.js`, `search.js` | Shared widgets and sheets; search palette |
| `js/app.js` | Router, drawing, clicks, install prompt, content loading. Loads last |
| `data/labs.json` | Practice lab: 7 areas of 10 exercises. `sort` labs put rows into categories; `fields` labs list the correct option first |
| `data/cases/<id>.json` | **One file per case. Edit these, not `data/cases.json`** |
| `data/*.json` | Terms, theories, questions, timeline and references. `cases.json` and `q-cases.json` are built |
| `tools/build.py` | Checks all content, builds the case bundles, refreshes the offline file list and version |
| `tools/import_brief.py` | Turns a Gemini brief into draft case files |
| `tests/smoke.py` | Browser test of every page and feature |

## Rules for changes

- Scripts are classic scripts loaded in order and share one global scope. Each file may use anything from files above it. A new file goes into the list in `index.html` and into the order in this table.
- A new page is a new file in `js/views/` that adds itself with `Object.assign(views,{name(){...}})`.
- After any change, run `python3 tools/build.py`, then `python3 tests/smoke.py`. Both must be clean before pushing.
- Saved progress lives in the browser under `safety-progress-v2`. Keep existing keys working.

## Study tracks (added 13 December 2026)
- data/tracks.json: per-case tags for the six tracks (sectors, UK-SPEC E1/E2/E3/E5, lifecycle stage where the failure was seeded, organisational warning signs, human factors tags) plus the tag definitions. tools/build.py checks every case is tagged and every tag is valid; the first sector must match the case's own sector.
- js/views/tracks.js: the #tracks page, reached from Tools & Labs and Cases. Tabs: Chartership prep (interview hook, notes, marking guide), Sectors (multi-sector filter and sector quiz), Human factors, Barriers (every bow-tie barrier by state), Lifecycle (cases by seed stage, method entries mapped to a standard stage), Management (warning sign matrix and executive briefs).
- data/labs.json: six new practice areas, 10 exercises each: escalate (fields), sectorreg, errtype, barrier, seedstage, warnsign (sort).
