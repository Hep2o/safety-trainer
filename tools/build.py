#!/usr/bin/env python3
"""Build and check the Safety Engineering Trainer content.

Run from the repository root after any content or code change:

    python3 tools/build.py

It does four things:
1. Reads every case file in data/cases/ and checks it against the case rules below.
2. Writes data/cases.json (all cases) and data/q-cases.json (questions stored inside case files).
3. Checks every question file and every link to a term, theory or case.
4. Rewrites the file list and version in sw.js so installed apps pick up the change.

It stops with a list of problems, and writes nothing, if any check fails.
"""
import glob, hashlib, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
ERR = []
def err(where, msg): ERR.append(f"{where}: {msg}")

def load(p):
    with open(p, encoding="utf-8") as f: return json.load(f)

TOPICS = {"Foundations", "Safety case", "Framework", "Law", "Reliability", "Methods", "Theory", "Cases"}
TIERS = {"A", "B", "C"}
BARRIER = {"failed", "missing", "weak", "overwhelmed", "held"}
SPEC = set("ABCDE")
V = {"checked", "to_verify"}
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

terms = sum((load(f"data/{f}.json") for f in ("terms", "law-terms", "terms3", "terms4")), [])
theories = load("data/theories.json")
case_files = sorted(glob.glob("data/cases/*.json"))
cases, case_qs = [], []
for p in case_files:
    try: cases.append((p, load(p)))
    except Exception as e: err(p, f"not valid JSON ({e})")
IDS = {t["id"] for t in terms} | {t["id"] for t in theories} | {c["id"] for _, c in cases}
THEORY = {t["id"] for t in theories}

def s(o, k, w, req=True):
    v = o.get(k)
    if v is None:
        if req: err(w, f"missing '{k}'")
        return False
    if not isinstance(v, str) or not v.strip(): err(w, f"'{k}' must be non-empty text"); return False
    return True
def lst(o, k, w, req=True):
    v = o.get(k)
    if v is None:
        if req: err(w, f"missing '{k}'")
        return []
    if not isinstance(v, list): err(w, f"'{k}' must be a list"); return []
    return v
def ref(i, w):
    if i and i not in IDS: err(w, f"links to '{i}', which does not exist")

def check_q(q, w):
    if not isinstance(q, list) or len(q) not in (5, 6): err(w, "question must be [topic, question, [4 options, correct first], explanation, [links]] with optional 's'"); return
    t, text, opts, x, refs = q[:5]
    if t not in TOPICS: err(w, f"topic '{t}' not one of {sorted(TOPICS)}")
    if not isinstance(opts, list) or len(opts) != 4 or len(set(opts)) != 4: err(w, f"needs 4 different options: {text[:50]}")
    for r in refs: ref(r, w)
    if len(q) == 6 and q[5] != "s": err(w, "sixth item may only be 's' (applied scenario)")

seen = {}
for p, c in cases:
    w = p
    cid = c.get("id", "")
    if not cid.startswith("case-"): err(w, "id must start with 'case-'")
    if os.path.basename(p) != cid[5:] + ".json": err(w, f"file name must be {cid[5:]}.json")
    for k in ("title", "short", "date", "domain", "track", "source", "summary", "org", "after", "sector"): s(c, k, w)
    if not isinstance(c.get("year"), int): err(w, "'year' must be a whole number")
    if not DATE.match(str(c.get("d", ""))): err(w, "'d' must be a sort date YYYY-MM-DD")
    if c.get("v") not in V: err(w, f"'v' must be one of {sorted(V)}")
    if "lc" in c and not DATE.match(str(c["lc"])): err(w, "'lc' (last checked) must be YYYY-MM-DD")
    if "live" in c and not isinstance(c["live"], str): err(w, "'live' must be a short note saying what is still moving")
    for x in lst(c, "tl", w):
        if not (isinstance(x, list) and len(x) >= 2): err(w, "timeline rows are [when, what, verified 1 or 0, optional reference]")
        elif "t2" in c and (len(x) < 5 or x[4] not in ("A", "B", "C", "?")): err(w, f"full case timeline rows need a tier (A, B, C or ? to confirm) as the fifth item: {x[0]}")
    for l in lst(c, "lenses", w):
        if l[0] not in THEORY: err(w, f"lens '{l[0]}' is not a theory")
    for i in lst(c, "methods", w) + lst(c, "terms", w): ref(i, w)
    lst(c, "q", w)
    t = c.get("t2")
    if t is not None:
        w2 = w + " t2"
        for k in ("status", "tech", "why", "nrec", "defl", "hook"): s(t, k, w2)
        for x in lst(t, "src", w2):
            if len(x) != 4 or x[3] not in TIERS: err(w2, f"source must be [title, year, url or '', tier A/B/C]: {x}")
        for x in lst(t, "kf", w2):
            if len(x) != 4 or x[3] not in TIERS | {"?"}: err(w2, f"key fact must be [label, value, reference, tier A/B/C or ?]: {x}")
        b = t.get("bow") or {}
        for k in ("threats", "prev", "top", "rec", "cons"):
            if k not in b: err(w2, f"bow tie missing '{k}'")
        for k in ("prev", "rec"):
            for x in b.get(k, []):
                if len(x) != 2 or x[1] not in BARRIER: err(w2, f"barrier must be [text, {'/'.join(sorted(BARRIER))}]: {x}")
        for x in lst(t, "finds", w2):
            if len(x) != 2: err(w2, f"finding must be [text, reference]: {x}")
        for x in lst(t, "changed", w2):
            if len(x) != 2: err(w2, f"change must be [text, linked id or '']: {x}")
            else: ref(x[1], w2)
        for x in lst(t, "mx", w2):
            if len(x) != 3: err(w2, f"method must be [term id, what it could surface, stage]: {x}")
            else: ref(x[0], w2)
        for x in t.get("spec", []):
            if x not in SPEC: err(w2, f"UK-SPEC tag '{x}' must be A to E")
        for x in t.get("cx", []):
            if x not in THEORY: err(w2, f"counter lens '{x}' is not a theory")
            elif x not in [l[0] for l in c.get("lenses", [])]: err(w2, f"counter lens '{x}' must also be in lenses")
        lst(t, "contested", w2)
        e = t.get("essay") or {}
        if not e.get("q") or not isinstance(e.get("guide"), list): err(w2, "essay needs 'q' and a 'guide' list")
    for i, q in enumerate(c.get("questions", [])):
        check_q(q, f"{w} question {i+1}")
        if cid not in q[4]: err(f"{w} question {i+1}", f"must link to its own case '{cid}'")
        case_qs.append(q)

# Practice lab exercises (data/labs.json)
LAB_IDS = set()
LAB_DATA = load("data/labs.json")
for L in LAB_DATA:
    w = f"data/labs.json {L.get('id')}"
    if L.get("id") in LAB_IDS: err(w, "duplicate lab id")
    LAB_IDS.add(L.get("id"))
    for k in ("name", "unit", "prompt"): s(L, k, w)
    if L.get("kind") not in ("sort", "fields"): err(w, "kind must be 'sort' or 'fields'")
    for i in L.get("links", []): ref(i, w)
    for n, it in enumerate(lst(L, "items", w)):
        wi = f"{w} item {n+1}"
        s(it, "t", wi)
        if L.get("kind") == "sort":
            cats = L.get("cats", [])
            for r in lst(it, "rows", wi):
                if len(r) != 2 or r[1] not in cats: err(wi, f"row must be [text, one of {cats}]: {r}")
        else:
            for f in lst(it, "f", wi):
                if len(f) != 2 or len(f[1]) < 2 or len(set(f[1])) != len(f[1]): err(wi, f"field must be [label, [correct first, then other distinct options]]: {f[0] if f else f}")

# Phase 2 assertions: Practice Area 14 (area-14-bowtie-sandbox) + responsive comparison & print CSS
area14 = next((L for L in LAB_DATA if L.get("id") == "area-14-bowtie-sandbox"), None)
if area14 is None:
    err("data/labs.json", "missing Practice Area 14 ('area-14-bowtie-sandbox')")
else:
    a14_items = area14.get("items", [])
    if len(a14_items) != 10:
        err("data/labs.json area-14-bowtie-sandbox", f"expected 10 exercises, found {len(a14_items)}")
    flagships = ("Buncefield", "Texas City", "Piper Alpha", "Grenfell", "Challenger", "Clapham", "Aberfan", "Titan", "Three Mile Island", "Flixborough")
    titles = " | ".join(it.get("t", "") for it in a14_items)
    for name in flagships:
        if name.lower() not in titles.lower():
            err("data/labs.json area-14-bowtie-sandbox", f"missing flagship case '{name}'")
if len(LAB_DATA) < 14 or sum(len(L.get("items", [])) for L in LAB_DATA) < 140:
    err("data/labs.json", f"expected at least 14 areas and 140 lab exercises, found {len(LAB_DATA)} areas / {sum(len(L.get('items', [])) for L in LAB_DATA)} exercises")
skin_css = open("css/skin.css", encoding="utf-8").read()
for needle in (".cmp-table", "@media(max-width:680px)", "@media print", ".rev-print-sheet", ".disco-mode", ".telemetry-ticker", ".smodal", ".smodal-dlg", ".mx-wrap", ".nav-accordion", ".whats-new", ".reg-drawer"):
    if needle not in skin_css:
        err("css/skin.css", f"missing Phase 2/v6.3 stylesheet rule '{needle}'")

# Optional Regulatory Reference & Knowledge Check data packs (data/regs_*.json)
REG_CATS = {"definition", "regulation", "compliance"}
reg_files = sorted(glob.glob("data/regs_*.json"))
for req_rf in ("data/regs_dmr_2027.json", "data/regs_dlsr_2026.json"):
    if req_rf not in reg_files:
        err(req_rf, "missing required regulatory pack")
reg_item_total = 0
reg_idx_total = 0
for rf in reg_files:
    try:
        rp = load(rf)
    except Exception as e:
        err(rf, f"not valid JSON ({e})")
        continue
    for k in ("pack_id", "version", "title", "edition"):
        s(rp, k, rf)
    r_items = lst(rp, "items", rf)
    if len(r_items) < 10:
        err(rf, f"expected at least 10 regulatory items, found {len(r_items)}")
    seen_rids = set()
    for idx_r, it in enumerate(r_items):
        wr = f"{rf} item {idx_r+1}"
        if s(it, "id", wr):
            if it["id"] in seen_rids:
                err(wr, f"duplicate item id '{it['id']}'")
            seen_rids.add(it["id"])
        for k in ("source", "ref_code", "prompt", "explanation", "source_excerpt"):
            s(it, k, wr)
        if it.get("category") not in REG_CATS:
            err(wr, f"category must be one of {sorted(REG_CATS)}")
        opts = lst(it, "options", wr)
        if len(opts) != 4 or len(set(opts)) != 4 or any(not isinstance(x, str) or not x.strip() for x in opts):
            err(wr, "options must be 4 distinct non-empty strings")
        ci = it.get("correct_index")
        if not isinstance(ci, int) or isinstance(ci, bool) or not (0 <= ci < len(opts)):
            err(wr, f"correct_index must be integer 0..{len(opts)-1}")
    reg_item_total += len(r_items)
    r_index = rp.get("regulations_index")
    if r_index is not None:
        if not isinstance(r_index, list):
            err(rf, "'regulations_index' must be a list")
        else:
            seen_codes = set()
            for idx_i, ri in enumerate(r_index):
                wi = f"{rf} regulations_index {idx_i+1}"
                for k in ("series", "code", "title", "summary"):
                    s(ri, k, wi)
                if ri.get("code") in seen_codes:
                    err(wi, f"duplicate regulation code '{ri['code']}'")
                seen_codes.add(ri.get("code"))
            reg_idx_total += len(r_index)

# INCOSE ASEP / CSEP Systems Engineering Handbook v5 pack (data/incose_asep_v5.json)
inc_q_total = 0
inc_proc_total = 0
if not os.path.exists("data/incose_asep_v5.json"):
    err("data/incose_asep_v5.json", "missing INCOSE ASEP v5 pack")
else:
    try:
        inc = load("data/incose_asep_v5.json")
        inc_procs = lst(inc, "processes", "data/incose_asep_v5.json")
        inc_qs = lst(inc, "questions", "data/incose_asep_v5.json")
        inc_fcs = lst(inc, "flashcards", "data/incose_asep_v5.json")
        inc_acrs = lst(inc, "acronyms", "data/incose_asep_v5.json")
        if len(inc_procs) < 31:
            err("data/incose_asep_v5.json", f"expected at least 31 ISO 15288 processes, found {len(inc_procs)}")
        if len(inc_qs) < 100:
            err("data/incose_asep_v5.json", f"expected at least 100 ASEP questions, found {len(inc_qs)}")
        if len(inc_fcs) < 50:
            err("data/incose_asep_v5.json", f"expected at least 50 SM-2 flashcards, found {len(inc_fcs)}")
        if len(inc_acrs) < 60:
            err("data/incose_asep_v5.json", f"expected at least 60 SE acronyms, found {len(inc_acrs)}")
        p_ids = {p.get("id") for p in inc_procs}
        for idx_p, p in enumerate(inc_procs):
            wp = f"data/incose_asep_v5.json process {idx_p+1}"
            for k in ("id", "name", "group", "chapter", "purpose", "examTips"):
                s(p, k, wp)
            for lk in p.get("upstream", []) + p.get("downstream", []):
                if lk not in p_ids:
                    err(wp, f"unknown process link '{lk}'")
        seen_iq, seen_iqtxt = set(), set()
        for idx_q, iq in enumerate(inc_qs):
            wq = f"data/incose_asep_v5.json question {idx_q+1}"
            if s(iq, "id", wq):
                if iq["id"] in seen_iq: err(wq, f"duplicate id '{iq['id']}'")
                seen_iq.add(iq["id"])
            for k in ("question", "explanation", "handbookRef", "category", "difficulty"):
                s(iq, k, wq)
            qnorm = re.sub(r"\W+", " ", str(iq.get("question", "")).lower()).strip()
            if qnorm in seen_iqtxt: err(wq, "duplicate question prompt")
            seen_iqtxt.add(qnorm)
            opts = lst(iq, "options", wq)
            if len(opts) != 4 or len(set(opts)) != 4 or any(not isinstance(x, str) or not x.strip() for x in opts):
                err(wq, "options must be 4 distinct non-empty strings")
            ca = iq.get("correctAnswer")
            if not isinstance(ca, int) or isinstance(ca, bool) or not (0 <= ca < 4):
                err(wq, "correctAnswer must be integer 0..3")
            if iq.get("processId") and iq["processId"] not in p_ids:
                err(wq, f"unknown processId '{iq['processId']}'")
        inc_q_total = len(inc_qs)
        inc_proc_total = len(inc_procs)
    except Exception as e:
        err("data/incose_asep_v5.json", f"not valid JSON ({e})")

# Study tracks (data/tracks.json): every case tagged, every tag valid
TRK = load("data/tracks.json")
SORD = {"Defence","Space","Aviation","Maritime","Rail","Nuclear","Process and chemical","Offshore","Mining","Manufacturing","Civil engineering","Buildings","Medical"}
case_ids = {c["id"]: c for _, c in cases}
for cid in case_ids:
    if cid not in TRK["cases"]: err("data/tracks.json", f"{cid} has no track tags")
for cid, t in TRK["cases"].items():
    w = f"data/tracks.json {cid}"
    if cid not in case_ids: err(w, "no such case"); continue
    if not t["sectors"] or t["sectors"][0] != case_ids[cid]["sector"]: err(w, "first sector must match the case's sector")
    for s in t["sectors"]:
        if s not in SORD: err(w, f"unknown sector {s}")
    if not t["e"]: err(w, "needs at least one UK-SPEC E tag")
    for x in t["e"]:
        if x not in TRK["ukspec"]: err(w, f"unknown UK-SPEC tag {x}")
    if t["seed"] not in TRK["stages"]: err(w, f"unknown lifecycle stage {t['seed']}")
    for x in t["org"]:
        if x not in TRK["org"]: err(w, f"unknown organisational indicator {x}")
    for x in t["hf"]:
        if x not in TRK["hf"]: err(w, f"unknown human factors tag {x}")
    c = case_ids[cid]
    if "t2" in c and not (c["t2"].get("hook") and c["t2"].get("essay", {}).get("q")): err(w, "chartership prep needs an interview hook and essay question")

qfiles = sorted(glob.glob("data/q[0-9].json"))
for f in qfiles:
    for i, q in enumerate(load(f)): check_q(q, f"{f} item {i+1}")
allq = sum((load(f) for f in qfiles), []) + case_qs
texts = {}
for q in allq:
    k = re.sub(r"\W+", " ", q[1].lower()).strip()
    if k in texts: err("questions", f"duplicate question: {q[1][:70]}")
    texts[k] = 1

if ERR:
    print(f"{len(ERR)} problem(s). Nothing written.\n" + "\n".join(" - " + e for e in ERR))
    sys.exit(1)

def dump(p, data):
    with open(p, "w", encoding="utf-8") as f: json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
bundle = []
for _, c in cases:
    c = dict(c); c.pop("questions", None); bundle.append(c)
bundle.sort(key=lambda c: c["d"])
dump("data/cases.json", bundle)
dump("data/q-cases.json", case_qs)

shell = ["./", "index.html", "manifest.webmanifest"]
for pat in ("css/*.css", "js/*.js", "js/views/*.js", "data/*.json", "fonts/*", "icons/*"):
    shell += sorted(glob.glob(pat))
h = hashlib.sha256()
for f in shell[1:]:
    with open(f, "rb") as fh: h.update(f.encode() + fh.read())
ver = "st-" + h.hexdigest()[:10]
sw = open("sw.js", encoding="utf-8").read()
sw = re.sub(r'const VERSION = "[^"]*";', f'const VERSION = "{ver}";', sw)
sw = re.sub(r"const SHELL = \[[^\]]*\];", "const SHELL = [\n" + ",\n".join(f'  "{x}"' for x in shell) + "\n];", sw, flags=re.S)
open("sw.js", "w", encoding="utf-8").write(sw)
full = sum(1 for _, c in cases if "t2" in c)
labs = load("data/labs.json")
print(f"OK. {len(cases)} cases ({full} full case files), {len(allq)} questions, {sum(len(l['items']) for l in labs)} lab exercises in {len(labs)} areas, {len(terms)} terms, {len(theories)} theories, {reg_item_total} reg items / {reg_idx_total} indexed regs in {len(reg_files)} pack(s), {inc_q_total} INCOSE ASEP Qs / {inc_proc_total} ISO 15288 procs. Offline cache {ver}, {len(shell)} files.")
