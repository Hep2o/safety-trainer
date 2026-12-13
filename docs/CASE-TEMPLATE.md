# Case brief template (for Gemini)

Write each case in exactly this format. Claude's importer (`tools/import_brief.py`) reads these headings, so keep them word for word, in capitals and bold, each on its own line. One file can hold several cases. Start each one with `## CASE <title>, <year>`.

Raw link to this file, to give Gemini: `https://raw.githubusercontent.com/Hep2o/safety-trainer/main/docs/CASE-TEMPLATE.md`

## Rules

- **Facts:** every fact ends with its source in brackets: `(Report name, para or section, Tier A)`. If you can't find the paragraph, write `reference not confirmed`. Claude checks those.
- **Tiers:** A is the official report. B is an official secondary record (Hansard, GOV.UK, NHHC, a government response). C is a reputable specialist source or the press.
- **Live cases:** if anything is still moving (prosecutions, reviews, an open programme), start RECORD STATUS with `LIVE:` and say what is moving. It becomes the red Live badge.
- **Barrier status:** one of `failed`, `missing`, `weak`, `overwhelmed`, `held`, in brackets after each barrier. Use `None (reason)` if there is no recovery barrier.
- **Lenses:** use these theory names only: Domino model (Heinrich), Swiss cheese model, Normal accidents, High reliability organisations, Migration to the boundary (Rasmussen), STAMP, Drift into failure, Normalisation of deviance, Safety-II, Just culture. The counter lens must be a theory not already used in LENSES.
- **Methods:** use the app's method names: HAZID, PHA, HAZOP, FMEA, FTA, ETA, Bow-tie, STPA, Zonal Hazard Analysis, HFI, Task Analysis, Hazard Log, FRACAS, ISA, SMS, LOPA. Format: `Method, Stage stages: what it could have surfaced`.
- **Questions:** 5 per case, 4 options, exactly one marked `**[CORRECT]**`. Keep the right answer about the same length as the wrong ones. Don't repeat a question already in the app; Claude lists the existing ones in each verification report.
- **Text:** no personal names in user-facing text beyond public figures in official reports, no workplace identifiers, and no markdown italics or em dashes.
- **Confidence:** end with CONFIDENCE, and list everything under `Could not confirm:`. That list is Claude's to-do list.

## Template

```
## CASE <Title>, <year>

**RECORD STATUS**
Final. <One sentence.>   or   LIVE: <what is still moving, with dates>

**SOURCES**
- <Title>, <body>, <year>, Tier A. <https://url>

**KEY FACTS**
- Date: <date> (<source, para>, Tier A).
- Location: <place> (<source>, Tier A).
- Operator or owner: <who> (<source>, Tier A).
- Deaths and injuries: <figures> (<source>, Tier A).
- Main official report: <title, date, number of recommendations> (<source>, Tier A).

**TECHNICAL SUMMARY**
<One paragraph: what failed physically.>

**WHY IT HAPPENED**
<One paragraph: organisational and regulatory causes.>

**BOW TIE**
- Threats: <threat one>. <threat two>.
- Prevention barriers: <barrier> (failed). <barrier> (weak).
- Top event: <one sentence>.
- Recovery barriers: <barrier> (overwhelmed).
- Consequences: <consequence one>. <consequence two>.

**FINDINGS**
- <Finding> (<report, para>, Tier A).

**WHAT CHANGED**
- <Change.>

**LENSES**
- <Theory name>: <how it explains the case>.

**COUNTER LENS**
- <A different theory>: <what the main lenses miss>.

**METHODS**
- <Method>, <Stage> stages: <what it could have surfaced, and when>.

**KEY LESSON**
<Two sentences.>

**INTERVIEW HOOK**
<One question.>

**CONTESTED POINTS**
- <Point.>

**ESSAY**
<Essay question.>
- *Marking guide:* <Point one.> <Point two.> <Point three.>

**QUESTIONS**
1. <Question?>
   - A) <Right answer> **[CORRECT]**
   - B) <Wrong answer>
   - C) <Wrong answer>
   - D) <Wrong answer>
   - *Explanation:* <Why.>

**CONFIDENCE**
<High, Medium or Low, and for what.>
Could not confirm: <list>.
```
