/* INCOSE ASEP / CSEP Systems Engineering Master module (inside Quiz & Exam #drill, mode === "incose").
   Implements the INCOSE SE Handbook v5 (ISO/IEC/IEEE 15288:2023) spec:
   - Readiness Dashboard & Practice Launcher
   - 100-Question / 100-Minute Timed ASEP Mock Exam Simulator with Pause, Flag, Question Navigator Grid & Domain Breakdown
   - Daily 10 / 25-Q / Category / Missed / Process Practice Rounds
   - Interactive 31-Process ISO 15288 IPO Explorer with Upstream/Downstream links & Exam Trap alerts
   - SM-2 Spaced Repetition Flashcards (exact port of SM2Scheduler.kt)
   - Live-Search SE Acronym Decoder with bookmarks & Web Speech pronunciation */

const IncoseSM2 = {
  DAY_MS: 24 * 60 * 60 * 1000,
  QUALITIES: [
    { key: "again", label: "Again", score: 1 },
    { key: "hard", label: "Hard", score: 3 },
    { key: "good", label: "Good", score: 4 },
    { key: "easy", label: "Easy", score: 5 }
  ],
  defaultState() {
    return { repetitions: 0, intervalDays: 0, easeFactor: 2.5, nextReviewEpochMs: 0 };
  },
  scheduleNext(cardState, qualityKey, nowMs = Date.now()) {
    const cur = Object.assign(this.defaultState(), cardState || {});
    const qObj = this.QUALITIES.find(x => x.key === qualityKey) || this.QUALITIES[2];
    const q = qObj.score;
    const newEase = Math.max(1.3, +(cur.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2));
    let newReps = 0, newInterval = 1;
    if (q < 3) {
      newReps = 0;
      newInterval = 1;
    } else {
      newReps = cur.repetitions + 1;
      if (newReps === 1) newInterval = qualityKey === "easy" ? 4 : 1;
      else if (newReps === 2) newInterval = qualityKey === "easy" ? 10 : 6;
      else newInterval = Math.max(1, Math.round(cur.intervalDays * newEase));
    }
    const nextDue = qualityKey === "again"
      ? nowMs + 60 * 1000
      : qualityKey === "hard" && cur.repetitions === 0
        ? nowMs + 12 * 60 * 60 * 1000
        : nowMs + newInterval * this.DAY_MS;
    return {
      repetitions: newReps,
      intervalDays: newInterval,
      easeFactor: newEase,
      nextReviewEpochMs: nextDue
    };
  },
  previewLabel(cardState, qualityKey) {
    if (qualityKey === "again") return "< 1 min";
    const cur = Object.assign(this.defaultState(), cardState || {});
    if (qualityKey === "hard" && cur.repetitions === 0) return "12 hrs";
    const nxt = this.scheduleNext(cur, qualityKey, 0);
    return nxt.intervalDays === 1 ? "1 day" : `${nxt.intervalDays} days`;
  }
};
window.IncoseSM2 = IncoseSM2;

const IncoseStore = {
  KEY: "st_incose_v1",
  _empty() {
    return {
      attempted: 0,
      correct: 0,
      answered: {},
      missed: [],
      sessions: [],
      sm2: {},
      bmProc: {},
      bmAcr: {}
    };
  },
  read() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.KEY) || "null");
      if (!raw || typeof raw !== "object") return this._empty();
      return Object.assign(this._empty(), raw, {
        answered: raw.answered && typeof raw.answered === "object" ? raw.answered : {},
        missed: Array.isArray(raw.missed) ? [...new Set(raw.missed)] : [],
        sessions: Array.isArray(raw.sessions) ? raw.sessions : [],
        sm2: raw.sm2 && typeof raw.sm2 === "object" ? raw.sm2 : {},
        bmProc: raw.bmProc && typeof raw.bmProc === "object" ? raw.bmProc : {},
        bmAcr: raw.bmAcr && typeof raw.bmAcr === "object" ? raw.bmAcr : {}
      });
    } catch (e) {
      return this._empty();
    }
  },
  write(data) {
    try { localStorage.setItem(this.KEY, JSON.stringify(data)); } catch (e) {}
  },
  recordAnswer(qid, ok) {
    const st = this.read();
    st.attempted += 1;
    if (ok) {
      st.correct += 1;
      st.answered[qid] = true;
      st.missed = st.missed.filter(id => id !== qid);
    } else {
      if (!st.answered[qid]) st.answered[qid] = false;
      if (!st.missed.includes(qid)) st.missed.push(qid);
    }
    this.write(st);
  },
  recordSession(sess) {
    const st = this.read();
    st.sessions.push(sess);
    if (st.sessions.length > 20) st.sessions = st.sessions.slice(-20);
    this.write(st);
  },
  rateFlashcard(fcId, qualityKey) {
    const st = this.read();
    st.sm2[fcId] = IncoseSM2.scheduleNext(st.sm2[fcId], qualityKey);
    this.write(st);
  },
  toggleBm(bucket, key) {
    const st = this.read();
    if (st[bucket][key]) delete st[bucket][key];
    else st[bucket][key] = 1;
    this.write(st);
  },
  reset() {
    try { localStorage.removeItem(this.KEY); } catch (e) {}
  }
};
window.IncoseStore = IncoseStore;

let INCOSE_DATA = null;
const INC_STATE = {
  tab: "home",        // "home" | "exam" | "processes" | "flashcards" | "acronyms"
  procGroup: "All",
  procQuery: "",
  procId: "",
  fcCat: "All",
  fcId: "",
  fcFlipped: false,
  acrQuery: "",
  acrBmOnly: false,
  session: null       // active practice or 100-min mock exam
};

const IncoseAsep = {
  init(pack) {
    INCOSE_DATA = pack && Array.isArray(pack.processes) ? pack : null;
  },
  ready() {
    return !!(INCOSE_DATA && INCOSE_DATA.questions && INCOSE_DATA.questions.length);
  },
  totalQuestions() {
    return this.ready() ? INCOSE_DATA.questions.length : 0;
  },
  totalProcesses() {
    return this.ready() ? INCOSE_DATA.processes.length : 0;
  },
  processById(id) {
    return this.ready() ? INCOSE_DATA.processes.find(p => p.id === id) || null : null;
  },
  dueFlashcards(cat) {
    if (!this.ready()) return [];
    const st = IncoseStore.read(), now = Date.now();
    return INCOSE_DATA.flashcards.filter(fc => {
      if (cat && cat !== "All" && fc.category !== cat) return false;
      const s = st.sm2[fc.id];
      return !s || (s.nextReviewEpochMs || 0) <= now;
    });
  },
  readiness() {
    if (!this.ready()) return { pct: 0, mastered: 0, acc: 0, mockBest: null, due: 0, missed: 0 };
    const st = IncoseStore.read();
    const totalQ = INCOSE_DATA.questions.length;
    const mastered = Object.values(st.answered).filter(Boolean).length;
    const acc = st.attempted ? Math.round((100 * st.correct) / st.attempted) : 0;
    const mocks = st.sessions.filter(x => x.kind === "mock");
    const mockBest = mocks.length ? Math.max(...mocks.map(x => x.pct)) : null;
    const fcTotal = INCOSE_DATA.flashcards.length;
    const fcReviewed = Object.values(st.sm2).filter(x => x.repetitions >= 1).length;
    const masteryPct = totalQ ? (100 * mastered) / totalQ : 0;
    const fcPct = fcTotal ? (100 * fcReviewed) / fcTotal : 0;
    let score = 0;
    if (st.attempted > 0 || fcReviewed > 0 || mockBest != null) {
      const base = mockBest != null
        ? (mockBest * 0.5 + acc * 0.25 + masteryPct * 0.15 + fcPct * 0.1)
        : (acc * 0.5 + masteryPct * 0.35 + fcPct * 0.15);
      score = Math.min(100, Math.round(base));
    }
    return {
      pct: score,
      mastered,
      totalQ,
      acc,
      attempted: st.attempted,
      mockBest,
      due: this.dueFlashcards("All").length,
      missed: st.missed.length,
      sessions: st.sessions
    };
  },
  setTab(tab) {
    INC_STATE.tab = ["home", "exam", "processes", "flashcards", "acronyms"].includes(tab) ? tab : "home";
  },
  startSession(opts = {}) {
    if (!this.ready()) return;
    const kind = opts.kind || "practice"; // "mock" | "practice"
    const st = IncoseStore.read();
    const missedSet = new Set(st.missed);
    let pool = INCOSE_DATA.questions.slice();
    let title = "Daily 10 Practice";
    if (opts.category && opts.category !== "All") {
      pool = pool.filter(q => q.category === opts.category);
      title = `${opts.category} Practice`;
    } else if (opts.processId) {
      const pr = this.processById(opts.processId);
      const exact = pool.filter(q => q.processId === opts.processId);
      const grpMap = {
        "Technical": "Technical Processes",
        "Technical Management": "Technical Management",
        "Agreement": "Agreement Processes",
        "Organizational": "Organizational Processes",
        "Cross-Cutting": "Cross-Cutting"
      };
      const grpCat = pr ? grpMap[pr.group] : null;
      const extras = grpCat ? shuf(pool.filter(q => q.processId !== opts.processId && q.category === grpCat)) : [];
      pool = [...shuf(exact), ...extras].slice(0, Math.max(5, exact.length));
      title = pr ? `Process Quiz: ${pr.name}` : "Process Quiz";
    } else if (opts.missedOnly) {
      pool = pool.filter(q => missedSet.has(q.id));
      title = "Weak Areas / Retry Missed";
    } else if (kind === "mock") {
      title = "ASEP Full Mock Exam (100 Q · 100 Min)";
    } else if (opts.count === 25) {
      title = "25-Question Timed Sprint";
    }

    if (!pool.length) pool = INCOSE_DATA.questions.slice();
    const targetCount = kind === "mock"
      ? Math.min(100, pool.length)
      : opts.missedOnly
        ? pool.length
        : Math.min(opts.count || 10, pool.length);

    let ordered;
    if (kind === "mock") {
      ordered = shuf(pool).slice(0, targetCount);
    } else if (opts.processId || opts.missedOnly) {
      ordered = pool.slice(0, targetCount);
    } else {
      const missedFirst = shuf(pool.filter(q => missedSet.has(q.id)));
      const unseen = shuf(pool.filter(q => !missedSet.has(q.id) && st.answered[q.id] == null));
      const known = shuf(pool.filter(q => !missedSet.has(q.id) && st.answered[q.id] === true));
      ordered = [...missedFirst, ...unseen, ...known].slice(0, targetCount);
    }

    const limitSec = kind === "mock" ? 100 * 60 : opts.timedSec || 0;
    INC_STATE.session = {
      kind,
      title,
      items: ordered.map(q => ({ q, order: shuf([0, 1, 2, 3]) })),
      idx: 0,
      picks: {},        // idx -> original option index
      flags: {},        // idx -> true
      paletteOpen: false,
      confirmSubmit: false,
      reviewFilter: "all",
      limitSec,
      elapsedSec: 0,
      paused: false,
      done: false
    };
    INC_STATE.tab = "exam";
    LAST_TEST = "incose";
    NAV_ACC_OPEN.quiz = false;
  },
  pickOption(origIdx) {
    const s = INC_STATE.session;
    if (!s || s.done) return;
    if (s.kind === "practice" && s.picks[s.idx] != null) return;
    s.picks[s.idx] = origIdx;
    s.confirmSubmit = false;
    if (s.kind === "practice") {
      const q = s.items[s.idx].q;
      IncoseStore.recordAnswer(q.id, origIdx === q.correctAnswer);
    }
  },
  goQuestion(idx) {
    const s = INC_STATE.session;
    if (!s || s.done) return;
    s.idx = Math.max(0, Math.min(s.items.length - 1, idx));
    s.confirmSubmit = false;
  },
  toggleFlag() {
    const s = INC_STATE.session;
    if (!s || s.done) return;
    if (s.flags[s.idx]) delete s.flags[s.idx];
    else s.flags[s.idx] = true;
  },
  togglePause() {
    const s = INC_STATE.session;
    if (!s || s.done || !s.limitSec) return;
    s.paused = !s.paused;
  },
  requestSubmit(force) {
    const s = INC_STATE.session;
    if (!s || s.done) return;
    const answeredCount = Object.keys(s.picks).length;
    if (!force && s.kind === "mock" && answeredCount < s.items.length) {
      s.confirmSubmit = true;
      return;
    }
    this.finishSession();
  },
  finishSession() {
    const s = INC_STATE.session;
    if (!s || s.done) return;
    s.done = true;
    s.paused = false;
    s.confirmSubmit = false;
    let correct = 0;
    s.items.forEach((it, i) => {
      const ok = s.picks[i] === it.q.correctAnswer;
      if (ok) correct += 1;
      if (s.kind === "mock") {
        IncoseStore.recordAnswer(it.q.id, ok);
      }
    });
    const pct = s.items.length ? Math.round((100 * correct) / s.items.length) : 0;
    IncoseStore.recordSession({
      d: isoDay(),
      kind: s.kind,
      title: s.title,
      s: correct,
      n: s.items.length,
      pct,
      dur: s.elapsedSec
    });
    if (typeof cpdDay === "function") {
      cpdDay().exam += s.kind === "mock" ? 1 : 0;
      save();
    }
  },
  openProcess(pid) {
    INC_STATE.procId = pid || "";
    INC_STATE.tab = "processes";
  },
  pickNextFlashcard() {
    if (!this.ready()) return null;
    const due = this.dueFlashcards(INC_STATE.fcCat);
    const pool = due.length ? due : INCOSE_DATA.flashcards.filter(fc => INC_STATE.fcCat === "All" || fc.category === INC_STATE.fcCat);
    if (!pool.length) return null;
    const existing = pool.find(fc => fc.id === INC_STATE.fcId);
    if (existing) return existing;
    INC_STATE.fcId = pool[0].id;
    INC_STATE.fcFlipped = false;
    return pool[0];
  },
  rateFlashcard(qualityKey) {
    if (!INC_STATE.fcId) return;
    IncoseStore.rateFlashcard(INC_STATE.fcId, qualityKey);
    INC_STATE.fcId = "";
    INC_STATE.fcFlipped = false;
    this.pickNextFlashcard();
  },
  resetAll() {
    IncoseStore.reset();
    INC_STATE.session = null;
    INC_STATE.fcId = "";
    INC_STATE.fcFlipped = false;
  },
  fmtTime(sec) {
    const t = Math.max(0, Math.floor(sec));
    const m = Math.floor(t / 60), s = t % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  },
  renderSubnav() {
    const r = this.readiness();
    const s = INC_STATE.session;
    const examBadge = s && !s.done ? ` (${s.idx + 1}/${s.items.length})` : "";
    const tabs = [
      ["home", "Dashboard"],
      ["exam", `Exam & Practice${examBadge}`],
      ["processes", `ISO 15288 Processes (${this.totalProcesses()})`],
      ["flashcards", `SM-2 Flashcards (${r.due} due)`],
      ["acronyms", `SE Acronyms (${INCOSE_DATA.acronyms.length})`]
    ];
    return `<div class="subtabs inc-subtabs" role="tablist" aria-label="INCOSE ASEP sections">${tabs.map(([k, l]) =>
      `<button role="tab" aria-selected="${INC_STATE.tab === k}" class="${INC_STATE.tab === k ? "on" : ""}" data-inc-tab="${k}">${esc(l)}</button>`
    ).join("")}</div>`;
  },
  renderDashboard() {
    const r = this.readiness();
    const st = IncoseStore.read();
    const groups = ["Technical", "Technical Management", "Organizational", "Agreement", "Cross-Cutting"];
    const catMap = {
      "Technical": "Technical Processes",
      "Technical Management": "Technical Management",
      "Organizational": "Organizational Processes",
      "Agreement": "Agreement Processes",
      "Cross-Cutting": "Cross-Cutting"
    };
    const groupBars = groups.map(g => {
      const cat = catMap[g];
      const qs = INCOSE_DATA.questions.filter(q => q.category === cat);
      const done = qs.filter(q => st.answered[q.id] === true).length;
      const pct = qs.length ? Math.round((100 * done) / qs.length) : 0;
      return `<div class="inc-grp-row">
        <div class="inc-grp-top"><span><b>${esc(g)}</b> <span class="mut sm">(${INCOSE_DATA.processes.filter(p => p.group === g).length} procs)</span></span><span class="mono sm">${done}/${qs.length} Qs (${pct}%)</span></div>
        <div class="bar"><i style="width:${pct}%"></i></div>
      </div>`;
    }).join("");
    const cats = INCOSE_DATA.examBlueprint.categories;
    const recentSessions = r.sessions.slice(-5).reverse().map(x =>
      `<li><span class="mono sm">${esc(nice(x.d))}</span> · <b>${esc(x.title)}</b> — ${x.s}/${x.n} (${x.pct}%)${x.kind === "mock" ? (x.pct >= 75 ? ' <span class="pill okp">PASS</span>' : ' <span class="pill">BELOW 75%</span>') : ""}</li>`
    ).join("");
    return `<div class="card inc-dash">
      <div class="reg-head" style="margin-bottom:10px">
        <div>
          <div class="hero-meta" style="margin-bottom:6px">
            <span class="pill ver-pill">INCOSE SE HANDBOOK v5</span>
            <span class="pill">ISO/IEC/IEEE 15288:2023</span>
            <span class="pill okp">ASEP / CSEP READY</span>
          </div>
          <h2 style="font-size:clamp(22px,3vw,30px);margin:0">INCOSE ASEP / CSEP Master</h2>
          <p class="sm mut" style="margin:4px 0 0">31 ISO 15288 processes, 100-question / 100-minute timed exam simulator, SM-2 flashcards &amp; 65 SE acronyms.</p>
        </div>
        <div class="inc-gauge" aria-label="ASEP Exam Readiness ${r.pct} percent">
          <div class="inc-gauge-val">${r.pct}%</div>
          <div class="inc-gauge-lbl">EXAM READINESS</div>
        </div>
      </div>
      <div class="tele-grid" style="margin-bottom:12px">
        <span class="tele-chip">ACCURACY: ${r.attempted ? r.acc + "%" : "—"}</span>
        <span class="tele-chip">MASTERED: ${r.mastered}/${r.totalQ}</span>
        <span class="tele-chip">DUE CARDS: ${r.due}</span>
        <span class="tele-chip">MOCK BEST: ${r.mockBest != null ? r.mockBest + "%" : "—"}</span>
        <button class="sm-btn" data-inc-reset title="Reset saved INCOSE ASEP progress">↺ Reset INCOSE</button>
      </div>
      <div class="inc-actions">
        <button class="launch-btn go" data-inc-start="mock"><span>100-Min ASEP Mock Exam</span><span class="mono sm">100 Qs · 75% PASS →</span></button>
        <button class="launch-btn" data-inc-start="daily10"><span>Daily 10 Practice</span><span class="mono sm">INSTANT RATIONALE →</span></button>
        <button class="launch-btn" data-inc-start="sprint25"><span>25-Question Timed Sprint</span><span class="mono sm">25 MIN →</span></button>
        <button class="launch-btn${r.missed ? " rev-hot" : ""}" data-inc-start="missed"${r.missed ? "" : " disabled"}><span>Weak Areas / Retry Missed (${r.missed})</span><span class="mono sm">QUEUE →</span></button>
        <button class="launch-btn" data-inc-tab="processes"><span>ISO 15288 Process IPO Explorer</span><span class="mono sm">31 PROCESSES →</span></button>
        <button class="launch-btn" data-inc-tab="flashcards"><span>SM-2 Spaced Flashcards</span><span class="mono sm">${r.due} DUE →</span></button>
      </div>
      <div class="sec">
        <h3 style="margin:0 0 8px">Practice by Handbook Category</h3>
        <div class="seg" style="margin:0">${cats.map(c => {
          const n = INCOSE_DATA.questions.filter(q => q.category === c).length;
          return `<button data-inc-cat="${esc(c)}">${esc(c)} <span class="mono sm">(${n})</span></button>`;
        }).join("")}</div>
      </div>
      <div class="sec">
        <h3 style="margin:0 0 8px">Handbook Process Group Mastery</h3>
        <div class="inc-grp-grid">${groupBars}</div>
      </div>
      ${recentSessions ? `<div class="sec"><h3 style="margin:0 0 6px">Recent ASEP Sessions</h3><ul class="pts sm">${recentSessions}</ul></div>` : ""}
    </div>`;
  },
  renderExamResults(s) {
    const total = s.items.length;
    const correct = s.items.filter((it, i) => s.picks[i] === it.q.correctAnswer).length;
    const pct = total ? Math.round((100 * correct) / total) : 0;
    const passed = pct >= 75;
    const byCat = {};
    s.items.forEach((it, i) => {
      const c = it.q.category;
      const b = byCat[c] = byCat[c] || { n: 0, c: 0 };
      b.n += 1;
      if (s.picks[i] === it.q.correctAnswer) b.c += 1;
    });
    const revItems = s.items.map((it, i) => ({ it, i, pk: s.picks[i], ok: s.picks[i] === it.q.correctAnswer }))
      .filter(x => s.reviewFilter === "missed" ? !x.ok : true);
    return `<div class="card inc-results">
      <div class="kick">${esc(s.title)} // RESULTS</div>
      <div class="reg-head" style="margin-top:6px">
        <div>
          <div class="read">${correct} of ${total} (${pct}%)</div>
          <p class="big" style="margin:6px 0 0">${passed ? "PASS — meets or exceeds the INCOSE ~75% ASEP passing benchmark." : "BELOW 75% — review missed questions and handbook citations below."}${s.elapsedSec ? ` Time: ${this.fmtTime(s.elapsedSec)}.` : ""}</p>
        </div>
        <span class="pill ${passed ? "okp" : "ver-pill"}" style="font-size:14px">${passed ? "ASEP PASS (≥75%)" : "NEEDS REVIEW (<75%)"}</span>
      </div>
      <div class="sec">
        <h3 style="margin:0 0 8px">Domain-by-Domain Diagnostic</h3>
        <div class="inc-grp-grid">${Object.entries(byCat).map(([cat, b]) => {
          const p = b.n ? Math.round((100 * b.c) / b.n) : 0;
          return `<div class="inc-grp-row">
            <div class="inc-grp-top"><b>${esc(cat)}</b><span class="mono sm">${b.c}/${b.n} (${p}%)</span></div>
            <div class="bar"><i style="width:${p}%;${p < 75 ? "background:var(--bad)" : ""}"></i></div>
          </div>`;
        }).join("")}</div>
      </div>
      <div class="seg">
        <button class="go" data-inc-start="${s.kind === "mock" ? "mock" : "daily10"}">Start New Round</button>
        <button data-inc-tab="home">Back to ASEP Dashboard</button>
        <button class="${s.reviewFilter === "all" ? "on" : ""}" data-inc-rev="all">Review All (${total})</button>
        <button class="${s.reviewFilter === "missed" ? "on" : ""}" data-inc-rev="missed">Missed Only (${total - correct})</button>
      </div>
      <div class="sec">
        <h3 style="margin:0 0 8px">Handbook-Cited Question Review</h3>
        ${revItems.length ? revItems.map(({ it, i, pk, ok }) => {
          const q = it.q;
          const pr = this.processById(q.processId);
          return `<div class="lens inc-rev-item">
            <div class="reg-qmeta">
              <span class="pill ${ok ? "okp" : ""}">${ok ? "CORRECT" : "MISSED"} · Q${i + 1}</span>
              <span class="pill">${esc(q.handbookRef)}</span>
              <span class="pill">${esc(q.category)}</span>
            </div>
            <p style="margin:6px 0 4px"><b>${esc(q.question)}</b></p>
            <p class="sm" style="margin:0 0 3px"><b>Your choice:</b> ${pk != null ? esc(q.options[pk]) : "<em>Unanswered</em>"}</p>
            <p class="sm" style="margin:0 0 4px"><b>Correct answer:</b> ${esc(q.options[q.correctAnswer])}</p>
            <p class="sm mut" style="margin:0 0 6px">${esc(q.explanation)}</p>
            ${pr ? `<button class="sm-btn" data-inc-proc="${esc(pr.id)}">→ Open Process IPO: ${esc(pr.name)}</button>` : ""}
          </div>`;
        }).join("") : `<p class="note">Full marks — zero missed questions in this session.</p>`}
      </div>
    </div>`;
  },
  renderExam() {
    const s = INC_STATE.session;
    if (!s) {
      return `<div class="card">
        <div class="kick">INCOSE ASEP // EXAM &amp; PRACTICE SIMULATOR</div>
        <h2 style="font-size:24px;margin-top:4px">Choose a Mode</h2>
        <p class="mut">Run a full 100-question / 100-minute timed ASEP mock exam with question navigator &amp; flagging, or drill focused rounds with instant Handbook v5 citations.</p>
        <div class="seg">
          <button class="go" data-inc-start="mock">100-Min Mock Exam (100 Qs)</button>
          <button data-inc-start="daily10">Daily 10 Practice</button>
          <button data-inc-start="sprint25">25-Q Timed Sprint</button>
          <button data-inc-tab="home">Dashboard</button>
        </div>
      </div>`;
    }
    if (s.done) return this.renderExamResults(s);

    const entry = s.items[s.idx];
    const q = entry.q;
    const pk = s.picks[s.idx];
    const isPractice = s.kind === "practice";
    const answered = pk != null;
    const ok = answered && pk === q.correctAnswer;
    const flagged = !!s.flags[s.idx];
    const answeredCount = Object.keys(s.picks).length;
    const remainingSec = s.limitSec ? Math.max(0, s.limitSec - s.elapsedSec) : 0;
    const pr = this.processById(q.processId);

    const paletteHtml = s.paletteOpen ? `<div class="inc-palette" role="region" aria-label="Question navigator palette">
      <div class="inc-pal-legend sm mut">
        <span><i class="inc-dot ans"></i> Answered (${answeredCount})</span>
        <span><i class="inc-dot flg"></i> Flagged (${Object.keys(s.flags).length})</span>
        <span><i class="inc-dot"></i> Unanswered (${s.items.length - answeredCount})</span>
      </div>
      <div class="inc-pal-grid">${s.items.map((_, i) => {
        const cls = [
          "inc-pal-btn",
          i === s.idx ? "cur" : "",
          s.picks[i] != null ? "ans" : "",
          s.flags[i] ? "flg" : ""
        ].filter(Boolean).join(" ");
        return `<button class="${cls}" data-inc-jump="${i}" aria-label="Question ${i + 1}">${i + 1}</button>`;
      }).join("")}</div>
    </div>` : "";

    const confirmHtml = s.confirmSubmit ? `<div class="inc-warn" role="alert">
      <b>Unanswered questions remaining:</b> You have answered ${answeredCount} of ${s.items.length} questions (${s.items.length - answeredCount} blank). Submit and score now?
      <div class="seg" style="margin:8px 0 0"><button class="go" data-inc-submit="force">Confirm Submit Exam</button><button data-inc-cancel-sub>Keep Working</button></div>
    </div>` : "";

    const topBar = `<div class="inc-exam-top">
      <div>
        <div class="kick">${esc(s.title)} // Q ${s.idx + 1}/${s.items.length}</div>
        <div class="reg-qmeta" style="margin-top:4px">
          <span class="pill">${esc(q.category)}</span>
          <span class="pill">${esc(q.difficulty)}</span>
          ${isPractice && answered ? `<span class="pill ver-pill">${esc(q.handbookRef)}</span>` : ""}
        </div>
      </div>
      <div class="inc-exam-ctrls">
        ${s.limitSec ? `<span class="tele-chip" id="inc-timer">${s.paused ? "PAUSED" : "TIME"}: ${this.fmtTime(remainingSec)}</span><button class="sm-btn" data-inc-pause>${s.paused ? "▶ Resume" : "❚❚ Pause"}</button>` : ""}
        <button class="sm-btn${flagged ? " rev-hot" : ""}" data-inc-flag aria-pressed="${flagged}">${flagged ? "★ Flagged" : "☆ Flag"}</button>
        <button class="sm-btn${s.paletteOpen ? " on" : ""}" data-inc-palette aria-expanded="${s.paletteOpen}">Grid (${answeredCount}/${s.items.length})</button>
      </div>
    </div>`;

    if (s.paused) {
      return `<div class="card inc-qcard">${topBar}<div class="inc-paused"><p class="big">Exam timer paused at ${this.fmtTime(remainingSec)}.</p><p class="mut">Question text is hidden while paused.</p><button class="go" data-inc-pause>▶ Resume Exam</button></div></div>`;
    }

    const optsHtml = entry.order.map((origIdx, slot) => {
      let cls = "";
      if (isPractice && answered) {
        if (origIdx === q.correctAnswer) cls = "good";
        else if (origIdx === pk) cls = "no";
      } else if (!isPractice && pk === origIdx) {
        cls = "inc-sel";
      }
      const letter = String.fromCharCode(65 + slot);
      return `<button data-inc-pick="${origIdx}" class="${cls}"${isPractice && answered ? ' aria-disabled="true"' : ""}><span class="key">${letter}</span><span>${esc(q.options[origIdx])}</span></button>`;
    }).join("");

    const feedbackHtml = isPractice && answered ? `<div class="verdict ${ok ? "ok" : "bad"}" role="status">
      <b>${ok ? "CORRECT" : "INCORRECT"}</b>
      <span>${esc(q.handbookRef)}</span>
    </div>
    <p style="margin-top:10px">${esc(q.explanation)}</p>
    ${pr ? `<p class="sm" style="margin:4px 0 0"><button class="sm-btn" data-inc-proc="${esc(pr.id)}">→ Open ISO 15288 Process: ${esc(pr.name)} (Sec ${esc(pr.chapter)})</button></p>` : ""}` : "";

    return `<div class="card inc-qcard">
      ${topBar}
      <div class="bar" style="margin-top:8px"><i style="width:${(100 * (s.idx + 1)) / s.items.length}%"></i></div>
      ${paletteHtml}
      ${confirmHtml}
      <p class="big">${esc(q.question)}</p>
      <div class="opts">${optsHtml}</div>
      ${feedbackHtml}
      <div class="actrow" style="margin-top:14px">
        <button data-inc-prev${s.idx === 0 ? " disabled" : ""}>← Previous</button>
        ${s.idx + 1 < s.items.length
          ? `<button class="go" data-inc-next>Next → <span class="key">Enter</span></button>`
          : `<button class="go" data-inc-submit="1">Finish &amp; Score</button>`}
        ${!isPractice ? `<button data-inc-submit="1">Submit Exam</button>` : `<button data-inc-submit="force">End Round</button>`}
      </div>
      <p class="khelp">1–4 PICK · ENTER NEXT · F FLAG FOR REVIEW</p>
    </div>`;
  },
  renderProcesses() {
    const st = IncoseStore.read();
    const groups = ["All", "Technical", "Technical Management", "Organizational", "Agreement", "Cross-Cutting"];
    const q = (INC_STATE.procQuery || "").trim().toLowerCase();
    const list = INCOSE_DATA.processes.filter(p => {
      if (INC_STATE.procGroup !== "All" && p.group !== INC_STATE.procGroup) return false;
      if (!q) return true;
      return `${p.chapter} ${p.name} ${p.group} ${p.purpose} ${p.inputs.join(" ")} ${p.outputs.join(" ")} ${p.keyConcepts.join(" ")}`.toLowerCase().includes(q);
    });
    const active = INC_STATE.procId ? this.processById(INC_STATE.procId) : null;

    const detailHtml = active ? (() => {
      const bm = !!st.bmProc[active.id];
      const upLinks = (active.upstream || []).map(id => this.processById(id)).filter(Boolean);
      const dnLinks = (active.downstream || []).map(id => this.processById(id)).filter(Boolean);
      const qCount = INCOSE_DATA.questions.filter(x => x.processId === active.id).length;
      return `<div class="card inc-proc-detail" id="inc-proc-detail">
        <div class="reg-head" style="margin-bottom:8px">
          <div>
            <div class="hero-meta" style="margin-bottom:4px">
              <span class="pill ver-pill">SEC ${esc(active.chapter)}</span>
              <span class="pill">${esc(active.group)}</span>
            </div>
            <h2 style="font-size:22px;margin:0">${esc(active.name)}</h2>
          </div>
          <div class="seg" style="margin:0">
            <button class="sm-btn${bm ? " on" : ""}" data-inc-bm-proc="${esc(active.id)}">${bm ? "★ Bookmarked" : "☆ Bookmark"}</button>
            <button class="sm-btn go" data-inc-quiz-proc="${esc(active.id)}">Quiz This Process (${Math.max(5, qCount)}) →</button>
            <button class="sm-btn" data-inc-proc="">✕ Close</button>
          </div>
        </div>
        <p style="margin:4px 0 10px">${esc(active.purpose)}</p>
        <div class="inc-trap" role="note">
          <b>⚠ ASEP EXAM TRAP ALERT:</b> ${esc(active.examTips)}
        </div>
        <div class="inc-ipo-grid">
          <div class="inc-ipo-col">
            <div class="lab">Inputs (Upstream)</div>
            <ul class="pts sm">${active.inputs.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
            ${upLinks.length ? `<div class="lab" style="margin-top:8px">From Upstream Processes</div><div class="seg" style="margin:4px 0 0">${upLinks.map(u => `<button class="sm-btn" data-inc-proc="${esc(u.id)}">← ${esc(u.chapter)} ${esc(u.name.replace(/ Process$/, ""))}</button>`).join("")}</div>` : ""}
          </div>
          <div class="inc-ipo-col inc-ipo-mid">
            <div class="lab">Process Activities</div>
            <ul class="pts sm">${active.activities.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
            <div class="lab" style="margin-top:8px">Key Concepts</div>
            <div class="tele-grid" style="margin:4px 0 0">${active.keyConcepts.map(c => `<span class="pill">${esc(c)}</span>`).join("")}</div>
          </div>
          <div class="inc-ipo-col">
            <div class="lab">Outputs (Downstream)</div>
            <ul class="pts sm">${active.outputs.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
            ${dnLinks.length ? `<div class="lab" style="margin-top:8px">Feeds Downstream Processes</div><div class="seg" style="margin:4px 0 0">${dnLinks.map(d => `<button class="sm-btn" data-inc-proc="${esc(d.id)}">${esc(d.chapter)} ${esc(d.name.replace(/ Process$/, ""))} →</button>`).join("")}</div>` : ""}
          </div>
        </div>
      </div>`;
    })() : "";

    return `${detailHtml}<div class="card">
      <div class="reg-head" style="margin-bottom:8px">
        <div>
          <div class="kick">ISO/IEC/IEEE 15288:2023 // INTERACTIVE IPO CATALOG</div>
          <h2 style="font-size:20px;margin:4px 0 0">${list.length} of ${INCOSE_DATA.processes.length} Processes</h2>
        </div>
        <input id="inc-proc-q" type="search" value="${esc(INC_STATE.procQuery)}" placeholder="Search process, input, output (e.g. ConOps, VCM, SEMP)..." aria-label="Search ISO 15288 processes" style="min-width:240px;max-width:100%">
      </div>
      <div class="seg" style="margin:0 0 12px">${groups.map(g => {
        const cnt = g === "All" ? INCOSE_DATA.processes.length : INCOSE_DATA.processes.filter(p => p.group === g).length;
        return `<button data-inc-pgroup="${esc(g)}" class="${INC_STATE.procGroup === g ? "on" : ""}">${esc(g)} (${cnt})</button>`;
      }).join("")}</div>
      <div class="inc-proc-list">${list.map(p => `<button class="inc-proc-card${active && active.id === p.id ? " on" : ""}" data-inc-proc="${esc(p.id)}">
        <div class="inc-proc-head"><span class="pill">Sec ${esc(p.chapter)}</span><span class="mono sm mut">${esc(p.group)}</span>${st.bmProc[p.id] ? '<span class="pill ver-pill">★</span>' : ""}</div>
        <b>${esc(p.name)}</b>
        <span class="sm mut">${esc(p.purpose)}</span>
      </button>`).join("") || `<p class="mut">No processes match "${esc(INC_STATE.procQuery)}".</p>`}</div>
    </div>`;
  },
  renderFlashcards() {
    const st = IncoseStore.read();
    const cats = ["All", ...new Set(INCOSE_DATA.flashcards.map(f => f.category))];
    const dueCount = this.dueFlashcards(INC_STATE.fcCat).length;
    const card = this.pickNextFlashcard();
    if (!card) return `<div class="card"><p class="mut">No flashcards available.</p></div>`;
    const cState = st.sm2[card.id] || IncoseSM2.defaultState();
    const totalPool = INCOSE_DATA.flashcards.filter(f => INC_STATE.fcCat === "All" || f.category === INC_STATE.fcCat).length;
    const masteredCount = INCOSE_DATA.flashcards.filter(f => (INC_STATE.fcCat === "All" || f.category === INC_STATE.fcCat) && st.sm2[f.id] && st.sm2[f.id].repetitions >= 2).length;
    return `<div class="card">
      <div class="reg-head" style="margin-bottom:8px">
        <div>
          <div class="kick">SUPERMEMO-2 (SM-2) SPACED REPETITION</div>
          <h2 style="font-size:20px;margin:4px 0 0">${dueCount} cards due now · ${masteredCount}/${totalPool} strong</h2>
        </div>
        <span class="tele-chip">EASE: ${cState.easeFactor.toFixed(2)} · REPS: ${cState.repetitions}</span>
      </div>
      <div class="seg" style="margin:0 0 12px">${cats.map(c => `<button data-inc-fccat="${esc(c)}" class="${INC_STATE.fcCat === c ? "on" : ""}">${esc(c)}</button>`).join("")}</div>
      <div class="card flash inc-flash">
        <div class="reg-qmeta" style="justify-content:center;margin-bottom:8px">
          <span class="pill">${esc(card.category)}</span>
          <span class="pill">${dueCount ? "DUE FOR REVIEW" : "EARLY REVIEW"}</span>
        </div>
        <div class="front" style="margin:10px 0">${esc(card.front)}</div>
        ${INC_STATE.fcFlipped
          ? `<div class="inc-fc-back">${esc(card.back).replace(/\n/g, "<br>")}</div>
             <div class="inc-sm2-row">
               ${IncoseSM2.QUALITIES.map(q => `<button data-inc-sm2="${q.key}" class="${q.key === "good" ? "go" : ""}"><b>${q.label}</b><small class="mono">${IncoseSM2.previewLabel(cState, q.key)}</small></button>`).join("")}
             </div>`
          : `<div><button class="go" data-inc-flip>Flip Card <span class="key">Space</span></button></div>`}
      </div>
    </div>`;
  },
  renderAcronyms() {
    const st = IncoseStore.read();
    const q = (INC_STATE.acrQuery || "").trim().toLowerCase();
    const list = INCOSE_DATA.acronyms.filter(a => {
      if (INC_STATE.acrBmOnly && !st.bmAcr[a.abbr]) return false;
      if (!q) return true;
      return `${a.abbr} ${a.full} ${a.definition} ${a.handbookRef}`.toLowerCase().includes(q);
    });
    const bmCount = Object.keys(st.bmAcr).length;
    return `<div class="card">
      <div class="reg-head" style="margin-bottom:8px">
        <div>
          <div class="kick">INCOSE SE ACRONYM &amp; GLOSSARY DECODER</div>
          <h2 style="font-size:20px;margin:4px 0 0">${list.length} of ${INCOSE_DATA.acronyms.length} Terms</h2>
        </div>
        <div class="seg" style="margin:0;align-items:center">
          <input id="inc-acr-q" type="search" value="${esc(INC_STATE.acrQuery)}" placeholder="Search acronym or meaning (e.g. MOE, SEMP, PCA)..." aria-label="Search SE acronyms" style="min-width:220px;max-width:100%">
          <button class="sm-btn${INC_STATE.acrBmOnly ? " on" : ""}" data-inc-acr-bm>★ Saved (${bmCount})</button>
        </div>
      </div>
      <div class="inc-acr-grid">${list.map(a => {
        const bm = !!st.bmAcr[a.abbr];
        return `<div class="lens inc-acr-card">
          <div class="inc-proc-head">
            <b style="font-size:18px;font-family:var(--mono)">${esc(a.abbr)}</b>
            <span class="pill">${esc(a.handbookRef)}</span>
            <div style="margin-left:auto;display:flex;gap:4px">
              <button class="sm-btn" data-speak="${esc(a.abbr + ". " + a.full)}" title="Pronounce acronym" aria-label="Speak ${esc(a.abbr)}">🔊</button>
              <button class="sm-btn${bm ? " on" : ""}" data-inc-bm-acr="${esc(a.abbr)}" aria-label="Bookmark ${esc(a.abbr)}">${bm ? "★" : "☆"}</button>
            </div>
          </div>
          <div style="font-weight:700;margin:4px 0 2px">${esc(a.full)}</div>
          <p class="sm mut" style="margin:0">${esc(a.definition)}</p>
        </div>`;
      }).join("") || `<p class="mut">No acronyms match "${esc(INC_STATE.acrQuery)}".</p>`}</div>
    </div>`;
  },
  render() {
    if (!this.ready()) {
      return `<div class="card"><h2>INCOSE ASEP / CSEP Master</h2><p class="mut">Loading INCOSE SE Handbook v5 data pack…</p></div>`;
    }
    let body = "";
    if (INC_STATE.tab === "exam") body = this.renderExam();
    else if (INC_STATE.tab === "processes") body = this.renderProcesses();
    else if (INC_STATE.tab === "flashcards") body = this.renderFlashcards();
    else if (INC_STATE.tab === "acronyms") body = this.renderAcronyms();
    else body = this.renderDashboard();
    return `${this.renderSubnav()}${body}`;
  }
};
window.IncoseAsep = IncoseAsep;

setInterval(() => {
  const s = INC_STATE.session;
  if (!s || s.done || s.paused || !s.limitSec) return;
  s.elapsedSec += 1;
  const rem = Math.max(0, s.limitSec - s.elapsedSec);
  const el = document.getElementById("inc-timer");
  if (el) el.textContent = `TIME: ${IncoseAsep.fmtTime(rem)}`;
  if (rem <= 0) {
    IncoseAsep.finishSession();
    if (typeof draw === "function") draw();
  }
}, 1000);
