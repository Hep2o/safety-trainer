#!/usr/bin/env python3
"""Checks that tools/import_brief.py reads the 18-part template correctly. Run: python3 tests/test_import.py"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
import import_brief as ib
md = open(os.path.join(ROOT, "tests/fixtures/brief-18part.md"), encoding="utf-8").read()
parts = ib.sections18(md)
assert list(parts) == ["Hindenburg disaster, Lakehurst, New Jersey, 6 May 1937"], parts.keys()
todo = []
t2, lenses, qs = ib.build(list(parts)[0], list(parts.values())[0], "case-hindenburg", todo)
b = t2["bow"]
checks = {
 "sources": len(t2["src"]) == 2 and t2["src"][0][3] == "A" and t2["src"][1][3] == "C",
 "key facts": len(t2["kf"]) == 4 and t2["kf"][2][3] == "?" and t2["kf"][0][3] == "A",
 "hazard": b.get("hazard") == "Hydrogen lifting gas",
 "threats": len(b["threats"]) == 2,
 "barriers": b["prev"] == [["Use of an inert lifting gas, helium", "missing"], ["Gas cell integrity", "failed"]] and b["rec"][1] == ["Ground crew rescue", "held"],
 "consequences": len(b["cons"]) == 2,
 "lenses": [l[0] for l in lenses] == ["theory-normal-accidents", "theory-swiss-cheese", "theory-rasmussen", "theory-just-culture"] and t2["cx"] == ["theory-just-culture"],
 "methods": [m[0] for m in t2["mx"]] == ["term-hazid", "term-fmea"] and t2["mx"][0][2] == "Concept",
 "contested none": t2["contested"] == [],
 "essay": t2["essay"]["q"].startswith("Using the Hindenburg") and len(t2["essay"]["guide"]) == 3,
 "question": len(qs) == 1 and qs[0][2][0] == "US export restrictions on helium" and qs[0][3].startswith("The airship"),
}
bad = [k for k, v in checks.items() if not v]
print("importer 18-part test:", "OK" if not bad else "FAILED " + ", ".join(bad))
if bad:
    import json; print(json.dumps(t2, indent=1)[:3000]); sys.exit(1)
