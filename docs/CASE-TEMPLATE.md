# Case brief template (for Gemini): 18-part format

Agreed 13 December 2026. Every case brief from Batch 4 onwards uses this format, which matches section 5 of the Handoff & Claude Workflow Bridge doc. Claude's importer (`tools/import_brief.py`) reads it directly. A worked example is at the end.

## Layout

- Each case starts with `### 1. CASE`. One file can hold several cases.
- Section headings are word for word, numbered 1 to 18, each on its own line: CASE, RECORD STATUS, SOURCES, KEY FACTS, TECHNICAL SUMMARY, WHY IT HAPPENED, BOW TIE, FINDINGS, WHAT CHANGED, LENSES, COUNTER LENS, METHODS, KEY LESSON, INTERVIEW HOOK, CONTESTED POINTS, ESSAY, QUESTIONS, CONFIDENCE.
- Bullets can start with `*` or `-`.

## Rules the importer relies on

1. **CASE:** first line is "Name, location, date". The name must contain the app's short name for an existing case (for example "Hindenburg").
2. **RECORD STATUS:** Draft, In Review or Checked, plus the last verified date. If anything is still moving, add `LIVE:` and what is moving. That sets the red Live badge.
3. **SOURCES:** put `Tier A:`, `Tier B:` and `Tier C:` on their own lines, with that tier's sources as bullets underneath.
4. **KEY FACTS:** `Label: value (source, para or section, Tier X)`. A fact with no bracketed source shows as "Tier ?" until checked.
5. **BOW TIE:** one line each for `Hazard:`, `Threats:`, `Preventive Barriers:`, `Top Event:`, `Mitigative Barriers:` and `Consequences:`. Separate items with semicolons. Put each barrier's state in square brackets: [Held], [Failed], [Missing], [Weak] or [Overwhelmed].
6. **LENSES:** `Theory name: how it applies`. Use the app's 11 theories: Domino model (Heinrich), Swiss cheese model (Reason), Normal Accidents (Perrow), High reliability organisations, Migration to the boundary or Risk Management Framework (Rasmussen), STAMP or CAST (Leveson), Drift into failure (Dekker), Normalisation of deviance (Vaughan), Safety-II (Hollnagel), Just culture, Man-made disasters (Turner).
7. **COUNTER LENS:** a theory not already used in LENSES.
8. **METHODS:** for each method, three lines: `Method:`, `Applicable Lifecycle Stage:` and `Mechanism of Detection:`. Use the app's method names: HAZID, PHA, HAZOP, FMEA, FTA, ETA, Bow-tie, STPA, Zonal Hazard Analysis, HFI, Task Analysis, Hazard Log, FRACAS, ISA, SMS, LOPA.
9. **CONTESTED POINTS:** bullets, or the exact line "None recorded; consensus findings reached."
10. **ESSAY:** `Prompt:` and then `Marking Rubric:` followed by bullets. Not a model answer.
11. **QUESTIONS:** 5 per case. Each has the question, options A) to D) on their own lines, then `Answer: X` and `Rationale:` with one or two sentences. Make the right answer about the same length as the wrong ones. Don't repeat a question already in the app.
12. **CONFIDENCE:** High, Medium or Low, then `Could not confirm:` and a list. That list becomes Claude's to-do list.
13. **Text:** no markdown italics, no em dashes, no personal names beyond public figures in official reports, and no workplace identifiers.

## Source tiers and checking rules (from the bridge doc)

- **Tier A:** official inquiry or investigation reports, court judgments and statutes, cited by section or paragraph.
- **Tier B:** official secondary records such as Hansard, GOV.UK summaries and regulator bulletins.
- **Tier C:** specialist literature and press.
- A case is marked Checked only when every core fact has a confirmed Tier A or B reference. Until then the app shows it as Partly checked.
- Facts that can't be confirmed are shown in the app marked "to verify". This is Mark's decision of 13 December 2026, and it replaces bridge rule 7.
- Every timeline entry in a full case carries a tier. Unknown tiers show as "Tier ?" until confirmed.

## Worked example

```
### 1. CASE
Hindenburg disaster, Lakehurst, New Jersey, 6 May 1937

### 2. RECORD STATUS
Draft, last verified 13 Dec 2026.

### 3. SOURCES
Tier A:
* Report on the Hindenburg accident, US Department of Commerce, Bureau of Air Commerce, 1937, findings section.
Tier C:
* Bain, the incendiary paint hypothesis, 1997.

### 4. KEY FACTS
* Date: 6 May 1937 (US Commerce Department report, Tier A).
* Location: Naval Air Station Lakehurst, New Jersey, USA (US Commerce Department report, Tier A).
* Operators/Duty Holders: Deutsche Zeppelin-Reederei.
* Consequences: 36 died, 13 passengers, 22 crew and 1 member of the ground crew (US Commerce Department report, Tier A).

### 5. TECHNICAL SUMMARY
Hydrogen leaked from an aft gas cell into the hull. When the landing lines earthed the frame, a static discharge ignited the hydrogen and air mixture.

### 6. WHY IT HAPPENED
The airship was designed for helium but flew on hydrogen, leaving no margin once gas escaped near an ignition source.

### 7. BOW TIE
* Hazard: Hydrogen lifting gas.
* Threats: Hydrogen leak from a holed gas cell; Static charge on the outer skin.
* Preventive Barriers: Use of an inert lifting gas, helium [Missing]; Gas cell integrity [Failed].
* Top Event: Ignition of hydrogen in the hull.
* Mitigative Barriers: Fire isolation between gas cells [Failed]; Ground crew rescue [Held].
* Consequences: 36 people killed; Total loss of the airship.

### 8. FINDINGS
* The most probable cause was a brush discharge igniting leaking hydrogen (US Commerce Department report, Tier A).

### 9. WHAT CHANGED
* Passenger travel in rigid airships ended.

### 10. LENSES
* Normal Accidents (Perrow): The energy stored in the hydrogen and the tight coupling of gas, frame and skin made recovery impossible.
* Swiss cheese model (Reason): Helium restrictions, a holed cell and static charge lined up.
* Rasmussen's Risk Management Framework: Schedule pressure encouraged landing soon after storms.

### 11. COUNTER LENS
* Just culture: Fault-finding misses the point when the design relies on hydrogen.

### 12. METHODS
* Method: HAZID
* Applicable Lifecycle Stage: Concept
* Mechanism of Detection: Would have flagged hydrogen ignition by static discharge as a catastrophic hazard.
* Method: FMEA
* Applicable Lifecycle Stage: Detailed Design
* Mechanism of Detection: Would have shown a snapped bracing wire holing a gas cell.

### 13. KEY LESSON
Material choice is an inherent safety decision that careful operation cannot make up for.

### 14. INTERVIEW HOOK
How would you argue for an inherently safer material when a cheaper hazardous one is available?

### 15. CONTESTED POINTS
None recorded; consensus findings reached.

### 16. ESSAY
* Prompt: Using the Hindenburg, explain why material choice is an inherent safety decision.
* Marking Rubric:
  * Explain why hydrogen was used.
  * Describe the likely ignition sequence.
  * Apply normal accidents and the bow tie.

### 17. QUESTIONS
1. Why did the Hindenburg fly on hydrogen?
A) US export restrictions on helium
B) Hydrogen gave too little lift
C) Helium damaged the frame
D) Hydrogen was cheaper to carry
Answer: A
Rationale: The airship was designed for helium, but US export restrictions meant hydrogen was used.

### 18. CONFIDENCE
Medium.
Could not confirm: section numbers in the US Commerce Department report.
```
