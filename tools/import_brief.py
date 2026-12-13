#!/usr/bin/env python3
"""Turn a Gemini case brief (markdown, docs/CASE-TEMPLATE.md format) into draft case files.

    python3 tools/import_brief.py path/to/brief.md            # report only, writes nothing
    python3 tools/import_brief.py path/to/brief.md --write    # update data/cases/<id>.json

Reads Gemini's 18-part template (each case starts '### 1. CASE'), see docs/CASE-TEMPLATE.md.
The older '## CASE <title>, <year>' format used for Batches 1 to 3 is still read.
Each case becomes the full 11-part record (t2) plus questions,
merged into the existing case file when one matches, or a new file otherwise.
Everything imported is marked to_verify until Claude has checked it. The report lists
names it could not match to a theory or method, and every 'Could not confirm' line,
which becomes the verification to-do list.
"""
import unicodedata, json, os, re, sys, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

THEORY = {"normalisation of deviance": "theory-normalisation", "migration to the boundary": "theory-rasmussen",
          "rasmussen": "theory-rasmussen", "stamp": "theory-stamp", "swiss cheese": "theory-swiss-cheese",
          "high reliability": "theory-hro", "normal accident": "theory-normal-accidents", "drift into failure": "theory-drift",
          "just culture": "theory-just-culture", "safety-ii": "theory-safety-ii", "safety ii": "theory-safety-ii",
          "heinrich": "theory-heinrich", "domino": "theory-heinrich", "man-made": "theory-turner", "turner": "theory-turner"}
METHOD = [("task analysis", "term-task-analysis"), ("human factors", "term-hfi"), ("hfi", "term-hfi"), ("hazard log", "term-hazard-log"),
          ("fracas", "term-fracas"), ("independent safety", "term-isa"), ("isa", "term-isa"), ("hazop", "term-hazop"),
          ("fmea", "term-fmea"), ("failure modes", "term-fmea"), ("zonal", "term-zha"), ("event tree", "term-eta"), ("eta", "term-eta"), ("fault tree", "term-fta"),
          ("hazid", "term-hazid"), ("safety management system", "term-sms"), ("sms", "term-sms"), ("stpa", "term-stpa"), ("system-theoretic", "term-stpa"),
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
    if not m: return t.strip().rstrip("."), "Reference to confirm", "?"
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
        src.append([text, yr[-1] if yr else "", url, tier(b)])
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
        items = [x for x in re.split(r";\s*", t) if x.strip()] if ";" in t else \
                [m.group(0) for m in re.finditer(r"[^.\[\]]+?\s*[\(\[][^)\]]*[\)\]]\.?", t)]
        for it in items:                     # status is the last bracket, so names like "(IHLS)" survive
            m = re.search(r"^(.*?)\s*[\(\[]([^()\[\]]*)[\)\]]\s*\.?\s*$", it.strip())
            st = m.group(2).lower() if m else ""
            k = next((s for s in ("failed", "missing", "overwhelmed", "weak", "held") if s in st), None)
            if k: out.append([m.group(1).strip(" .;,"), k])
            else: todo.append(f"{w}: barrier status not understood: {it.strip()}")
        return out
    for b in bullets(p.get("BOW TIE", "")):
        k, _, t = b.partition(":"); k = k.lower(); t = t.strip()
        sent = [x.strip() + "." for x in re.split(r"(?<=\.)\s+|;\s*", t) if x.strip()]
        sent = [x.rstrip(".") .rstrip(".") for x in sent]
        if k.startswith("hazard"): bow["hazard"] = t.rstrip(".")
        elif k.startswith("threat"): bow["threats"] += sent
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
    cont = [x for x in cont if not x.lower().startswith("none recorded")]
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

H18 = {"CASE", "RECORD STATUS", "SOURCES", "KEY FACTS", "TECHNICAL SUMMARY", "WHY IT HAPPENED", "BOW TIE", "FINDINGS", "WHAT CHANGED",
       "LENSES", "COUNTER LENS", "METHODS", "KEY LESSON", "INTERVIEW HOOK", "CONTESTED POINTS", "ESSAY", "QUESTIONS", "CONFIDENCE"}
SEC18 = re.compile(r"^\s*(?:#{1,4}\s*)?\**\s*(\d{1,2})\.\s+([A-Z][A-Z ]+?)\s*\**\s*$", re.M)

def sections18(md):
    """Gemini's 18-part template, converted to the parts that build() reads."""
    out = {}
    md = re.sub(r"^\s*[*\u2022]\s+", "- ", md, flags=re.M)          # * and bullet characters become -
    starts = [m for m in SEC18.finditer(md) if m.group(2).strip() == "CASE" and m.group(1) == "1"]
    for n, m0 in enumerate(starts):
        end = starts[n + 1].start() if n + 1 < len(starts) else len(md)
        block = md[m0.start():end]
        secs = {}
        heads = [m for m in SEC18.finditer(block) if m.group(2).strip() in H18]
        for k, m in enumerate(heads):
            e = heads[k + 1].start() if k + 1 < len(heads) else len(block)
            secs[m.group(2).strip()] = block[m.end():e].strip().strip("`").strip()
        title = next((l.strip(" -") for l in secs.get("CASE", "").split("\n") if l.strip()), "Untitled")
        p = {k: v for k, v in secs.items() if k not in ("SOURCES", "METHODS", "ESSAY", "QUESTIONS")}
        rs = secs.get("RECORD STATUS", "")
        if "LIVE:" in rs: p["RECORD STATUS"] = "LIVE:" + rs.split("LIVE:", 1)[1]
        src, tr = [], "C"                                                # Tier A: / Tier B: / Tier C: subheadings
        for l in secs.get("SOURCES", "").split("\n"):
            h = re.match(r"^\s*-?\s*\**Tier ([ABC])\b[^:]*:\**\s*$", l)
            if h: tr = h.group(1); continue
            if l.strip().startswith("- "):
                b = l.strip()[2:]
                src.append("- " + (b if "Tier " in b else b.rstrip(".") + f", Tier {tr}."))
        p["SOURCES"] = "\n".join(src)
        meth, cur = [], {}                                               # Method / Applicable Lifecycle Stage / Mechanism of Detection
        for l in secs.get("METHODS", "").split("\n"):
            mm = re.match(r"^\s*-?\s*(Method|Applicable Lifecycle Stage|Lifecycle Stage|Mechanism of Detection)\s*:\s*(.+)$", l, re.I)
            if not mm: continue
            key = mm.group(1).lower()
            if key == "method" and cur: meth.append(cur); cur = {}
            cur["m" if key == "method" else "s" if "stage" in key else "d"] = mm.group(2).strip()
        if cur: meth.append(cur)
        p["METHODS"] = "\n".join(f"- {x.get('m','')}, {x.get('s','')} stages: {x.get('d','')}" for x in meth)
        es = secs.get("ESSAY", "")
        pr = re.search(r"Prompt\s*:\s*(.+)", es)
        rb = re.search(r"Marking Rubric\s*:\s*(.*)", es, re.S)
        if pr:
            rub = rb.group(1).strip() if rb else ""
            rub = " ".join(x.strip()[2:].rstrip(".") + "." if x.strip().startswith("- ") else x.strip() for x in rub.split("\n") if x.strip())
            p["ESSAY"] = pr.group(1).strip() + ("\n- *Marking guide:* " + rub if rub else "")
        qs = []                                                          # A) to D), then Answer: X and Rationale:
        for m in re.finditer(r"^\s*(\d+)\.\s+(.+?)\n(.*?)(?=^\s*\d+\.\s|\Z)", secs.get("QUESTIONS", ""), re.S | re.M):
            body = m.group(3)
            opts = re.findall(r"^\s*-?\s*([A-D])\)\s+(.+)$", body, re.M)
            ans = re.search(r"Answer\s*:\s*\(?([A-D])\b", body)
            rat = re.search(r"Rationale\s*:\s*(.+)", body)
            lines = []
            for letter, text in opts:
                mark = "[CORRECT]" in text or (ans and ans.group(1) == letter)
                lines.append(f"   - {letter}) " + text.replace("**[CORRECT]**", "").replace("[CORRECT]", "").strip() + (" **[CORRECT]**" if mark else ""))
            if rat: lines.append("   - *Explanation:* " + rat.group(1).strip())
            qs.append(f"{m.group(1)}. {m.group(2).strip()}\n" + "\n".join(lines))
        p["QUESTIONS"] = "\n".join(qs)
        out[title] = p
    return out

def _fold(s):                                # lower case without accents, so Courrieres matches Courrières
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()

def match_case(title, cases):
    yr = re.findall(r"\b(1[6-9]\d\d|20\d\d)\b", title)
    t = _fold(re.sub(r",\s*\d{4}.*$", "", title))
    same = [pc for pc in cases if yr and str(pc[1].get("year")) == yr[-1]]
    for pool in (same, cases):              # cases from the brief's year first (Texas City 1947 against 2005)
        for p, c in pool:                   # a case's short name inside the brief title wins
            if re.search(r"\b" + re.escape(_fold(c["short"])) + r"\b", t): return p, c
        for p, c in pool:
            ct = re.sub(r",?\s*\d{4}$", "", _fold(c["title"]))
            if ct in t or t in ct: return p, c

def main():
    md = open(sys.argv[1], encoding="utf-8").read(); write = "--write" in sys.argv
    md = re.sub(r"\\([#\[\]*_~>.\-&])", r"\1", md)                 # undo Google Docs markdown escaping (\#\#\# and \[CORRECT\])
    cases = [(p, json.load(open(p, encoding="utf-8"))) for p in sorted(glob.glob(os.path.join(ROOT, "data/cases/*.json")))]
    todo = []
    parts_by_case = sections18(md) if SEC18.search(md) and re.search(r"^\s*(?:#{1,4}\s*)?\**\s*1\.\s+CASE\b", md, re.M) else sections(md)
    for title, parts in parts_by_case.items():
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
            for r in c["tl"]:                                            # full case timelines carry a tier, ? until confirmed
                while len(r) < 4: r.append(1 if len(r) == 2 else "")
                if len(r) < 5: r.append("?")
            json.dump(c, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("\nTO VERIFY OR FIX\n" + "\n".join(" - " + t for t in todo))

if __name__ == "__main__": main()
