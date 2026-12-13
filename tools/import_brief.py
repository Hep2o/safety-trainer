#!/usr/bin/env python3
"""Turn a Gemini case brief (markdown, docs/CASE-TEMPLATE.md format) into draft case files.

    python3 tools/import_brief.py path/to/brief.md            # report only, writes nothing
    python3 tools/import_brief.py path/to/brief.md --write    # update data/cases/<id>.json

Each '## CASE <title>, <year>' section becomes the full 11-part record (t2) plus questions,
merged into the existing case file when one matches, or a new file otherwise.
Everything imported is marked to_verify until Claude has checked it. The report lists
names it could not match to a theory or method, and every 'Could not confirm' line,
which becomes the verification to-do list.
"""
import json, os, re, sys, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

THEORY = {"normalisation of deviance": "theory-normalisation", "migration to the boundary": "theory-rasmussen",
          "rasmussen": "theory-rasmussen", "stamp": "theory-stamp", "swiss cheese": "theory-swiss-cheese",
          "high reliability": "theory-hro", "normal accident": "theory-normal-accidents", "drift into failure": "theory-drift",
          "just culture": "theory-just-culture", "safety-ii": "theory-safety-ii", "safety ii": "theory-safety-ii",
          "heinrich": "theory-heinrich", "domino": "theory-heinrich"}
METHOD = [("task analysis", "term-task-analysis"), ("human factors", "term-hfi"), ("hfi", "term-hfi"), ("hazard log", "term-hazard-log"),
          ("fracas", "term-fracas"), ("independent safety", "term-isa"), ("isa", "term-isa"), ("hazop", "term-hazop"),
          ("fmea", "term-fmea"), ("failure modes", "term-fmea"), ("zonal", "term-zha"), ("event tree", "term-eta"), ("fault tree", "term-fta"),
          ("hazid", "term-hazid"), ("safety management system", "term-sms"), ("stpa", "term-stpa"), ("system-theoretic", "term-stpa"),
          ("lopa", "term-lopa"), ("bow", "term-bow-tie"), ("pha", "term-pha")]

def theory_id(name):
    n = name.lower()
    for k, v in THEORY.items():
        if k in n: return v
def method_id(name):
    n = name.lower()
    for k, v in METHOD:
        if re.search(r"\b" + re.escape(k) + r"\b", n): return v

def sections(md):
    out = {}
    for m in re.finditer(r"^## CASE (.+?)\n(.*?)(?=^## CASE |^# |\Z)", md, re.S | re.M):
        title, body = m.group(1).strip(), m.group(2)
        parts = {}
        for h in re.finditer(r"^\*\*([A-Z][A-Z ]+)\*\*\s*\n(.*?)(?=^\*\*[A-Z][A-Z ]+\*\*\s*$|\Z)", body, re.S | re.M):
            parts[h.group(1).strip()] = h.group(2).strip().rstrip("-").strip()
        out[title] = parts
    return out

bullets = lambda t: [re.sub(r"^\s*[-*]\s+", "", l).strip() for l in t.split("\n") if re.match(r"^\s*[-*]\s+", l)]
def tier(t):
    m = re.search(r"Tier ([ABC])", t); return m.group(1) if m else "C"
def paren_ref(t):
    """'value (Report, para 3, Tier A)' -> value, 'Report, para 3', tier"""
    m = re.search(r"\(([^()]*Tier [ABC][^()]*)\)\s*\.?$", t)
    if not m: return t.strip().rstrip("."), "", "C"
    inner = m.group(1); ref = re.sub(r",?\s*Tier [ABC].*$", "", inner).strip(" ,;")
    ref = re.sub(r",?\s*reference not confirmed", ", reference to confirm", ref).strip(" ,")
    return t[:m.start()].strip().rstrip("."), ref or "Reference to confirm", tier(inner)

def build(title, p, cid, todo):
    w = title
    src = []
    for b in bullets(p.get("SOURCES", "")):
        url = (re.search(r"https?://\S+", b) or [None])[0] if re.search(r"https?://\S+", b) else ""
        url = (url or "").rstrip(".,)")
        text = re.sub(r"https?://\S+", "", b)
        text = re.sub(r",?\s*Tier [ABC]\.?", "", text).strip(" .,")
        yr = re.findall(r"\b(1[89]\d\d|20\d\d)\b", text)
        src.append([text, yr[0] if yr else "", url, tier(b)])
    kf = []
    for b in bullets(p.get("KEY FACTS", "")):
        if ":" not in b: continue
        lab, rest = b.split(":", 1); v, r, t = paren_ref(rest.strip())
        kf.append([lab.strip(), v, r, t])
    bow = {"threats": [], "prev": [], "top": "", "rec": [], "cons": []}
    def barriers(t):
        if t.strip().lower().startswith("none"):
            why = re.search(r"\((.*)\)", t)
            return [["No recovery barrier" + (": " + why.group(1).rstrip(".") if why else ""), "missing"]]
        out = []
        for m in re.finditer(r"([^.()\[\]]+?)\s*[\(\[]([^)\]]*)[\)\]]\.?", t):
            st = m.group(2).lower(); k = next((s for s in ("failed", "missing", "overwhelmed", "weak", "held") if s in st), None)
            if k: out.append([m.group(1).strip(" ."), k])
            else: todo.append(f"{w}: barrier status not understood: {m.group(0)}")
        return out
    for b in bullets(p.get("BOW TIE", "")):
        k, _, t = b.partition(":"); k = k.lower(); t = t.strip()
        sent = [x.strip() + "." for x in re.split(r"(?<=\.)\s+", t) if x.strip()]
        sent = [x.rstrip(".") .rstrip(".") for x in sent]
        if k.startswith("threat"): bow["threats"] += sent
        elif k.startswith("prevention") or k.startswith("preventive"): bow["prev"] += barriers(t)
        elif k.startswith("top"): bow["top"] = t.rstrip(".")
        elif k.startswith("recovery") or k.startswith("mitigat"): bow["rec"] += barriers(t)
        elif k.startswith("consequence"): bow["cons"] += sent
    if not bow["cons"]: todo.append(f"{w}: bow tie has no consequences; add them")
    finds = [list(paren_ref(b)[:2]) for b in bullets(p.get("FINDINGS", ""))]
    changed = [[b.rstrip("."), ""] for b in bullets(p.get("WHAT CHANGED", ""))]
    lenses, cx = [], []
    for b in bullets(p.get("LENSES", "")):
        n, _, t = b.partition(":"); i = theory_id(n)
        if i: lenses.append([i, t.strip()])
        else: todo.append(f"{w}: lens not matched: {n}")
    for b in (bullets(p.get("COUNTER LENS", "")) or [x for x in p.get("COUNTER LENS", "").split("\n") if ":" in x]):
        n, _, t = b.partition(":"); i = theory_id(n)
        if not i: todo.append(f"{w}: counter lens not matched: {n}"); continue
        if any(l[0] == i for l in lenses):
            todo.append(f"{w}: counter lens {i} repeats a main lens; texts merged, needs a look")
            for l in lenses:
                if l[0] == i: l[1] += " Counter view: " + t.strip()
        else: lenses.append([i, t.strip()])
        cx.append(i)
    mx = []
    for b in bullets(p.get("METHODS", "")):
        head, _, t = b.partition(":"); name, _, stage = head.partition(",")
        i = method_id(name)
        t = re.sub(r"^\s*what it could have surfaced:\s*", "", t.strip(), flags=re.I)
        if i: mx.append([i, t.strip(), re.sub(r"\s*stages?$", "", stage.strip())])
        else: todo.append(f"{w}: method not matched: {name}")
    cont = bullets(p.get("CONTESTED POINTS", "")) or [x.strip() for x in p.get("CONTESTED POINTS", "").split("\n") if x.strip()]
    ess = p.get("ESSAY", "")
    eq = ess.split("\n")[0].strip()
    g = re.search(r"Marking guide:\*?\s*(.*)", ess, re.S)
    guide = [x.strip().rstrip(".") for x in re.split(r"(?<=\.)\s+", g.group(1).strip())] if g else []
    if not g: todo.append(f"{w}: essay has no question and marking guide; write them")
    qs = []
    for m in re.finditer(r"^\d+\.\s+(.+?)\n(.*?)(?=^\d+\.\s|\Z)", p.get("QUESTIONS", ""), re.S | re.M):
        q, body = m.group(1).strip(), m.group(2)
        opts = [o for o in re.findall(r"^\s*-\s+(?:[A-D]\)\s+)?(.+)$", body, re.M) if not o.startswith("*Explanation")]
        right = [o.replace("**[CORRECT]**", "").replace("[CORRECT]", "").strip() for o in opts if "[CORRECT]" in o]
        wrong = [o.strip() for o in opts if "[CORRECT]" not in o]
        ex = re.search(r"\*Explanation:\*\s*(.+)", body)
        if len(right) != 1 or len(wrong) != 3: todo.append(f"{w}: question not parsed: {q[:60]}"); continue
        if not ex: todo.append(f"{w}: question has no explanation; write one: {q[:50]}")
        qs.append(["Cases", q, [right[0]] + wrong, ex.group(1).strip() if ex else "", [cid]])
    conf = p.get("CONFIDENCE", "")
    for l in conf.split("\n"):
        if "could not confirm" in l.lower() or "verify" in l.lower(): todo.append(f"{w}: {l.strip()}")
    for k in ("KEY FACTS", "FINDINGS"):
        for b in bullets(p.get(k, "")):
            if "not confirmed" in b or "verify" in b.lower(): todo.append(f"{w}: {k.title()} to confirm: {b[:110]}")
    rs = p.get("RECORD STATUS", "")
    t2 = {"status": re.split(r"(?<=\.)\s", rs)[0].rstrip(".") if rs else "", "tnote": rs, "src": src, "kf": kf,
          "tech": p.get("TECHNICAL SUMMARY", ""), "why": p.get("WHY IT HAPPENED", ""), "bow": bow, "finds": finds,
          "nrec": "", "changed": changed, "mx": mx, "defl": p.get("KEY LESSON", ""), "spec": ["A", "E"],
          "hook": p.get("INTERVIEW HOOK", ""), "contested": cont, "essay": {"q": eq, "guide": guide}, "cx": cx}
    return t2, lenses, qs

def match_case(title, cases):
    t = re.sub(r",\s*\d{4}.*$", "", title).lower()
    for p, c in cases:                      # a case's short name inside the brief title wins
        if re.search(r"\b" + re.escape(c["short"].lower()) + r"\b", t): return p, c
    for p, c in cases:
        if c["title"].lower() in t or t in c["title"].lower(): return p, c

def main():
    md = open(sys.argv[1], encoding="utf-8").read(); write = "--write" in sys.argv
    cases = [(p, json.load(open(p, encoding="utf-8"))) for p in sorted(glob.glob(os.path.join(ROOT, "data/cases/*.json")))]
    todo = []
    for title, parts in sections(md).items():
        m = match_case(title, cases)
        if not m: todo.append(f"{title}: no existing case matched; create the file by hand first"); continue
        p, c = m
        t2, lenses, qs = build(title, parts, c["id"], todo)
        print(f"{title} -> {os.path.basename(p)}: {len(t2['kf'])} key facts, {len(t2['src'])} sources, {len(t2['finds'])} findings, {len(lenses)} lenses, {len(t2['mx'])} methods, {len(qs)} questions")
        if write:
            c["t2"] = t2; c["lenses"] = lenses or c["lenses"]; c["questions"] = qs; c["v"] = "to_verify"
            rs = parts.get("RECORD STATUS", "")
            if rs.upper().startswith("LIVE:"): c["live"] = rs[5:].strip()
            c["methods"] = list(dict.fromkeys(c.get("methods", []) + [x[0] for x in t2["mx"]]))
            json.dump(c, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("\nTO VERIFY OR FIX\n" + "\n".join(" - " + t for t in todo))

if __name__ == "__main__": main()
