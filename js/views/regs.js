/* Optional Regulatory Reference & Knowledge Check module (#regs).
   Consumes versioned GOV.UK regulatory JSON packs (data/regs_dmr_2027.json, data/regs_dlsr_2026.json)
   completely separately from the core disaster case-study and bow-tie datasets. */

const RegsStore = {
  KEY: "st_regs_progress_v1",
  _readAll() {
    try {
      const raw = JSON.parse(localStorage.getItem(this.KEY) || "{}");
      return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    } catch (e) {
      return {};
    }
  },
  _writeAll(obj) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(obj));
    } catch (e) {}
  },
  getPack(packId) {
    const all = this._readAll();
    const p = all[packId];
    if (!p || typeof p !== "object") {
      return { attempted: 0, correct: 0, answered: {}, missed: [] };
    }
    return {
      attempted: Number(p.attempted) || 0,
      correct: Number(p.correct) || 0,
      answered: p.answered && typeof p.answered === "object" ? p.answered : {},
      missed: Array.isArray(p.missed) ? [...new Set(p.missed)] : []
    };
  },
  record(packId, itemId, ok) {
    if (!packId || !itemId) return;
    const all = this._readAll();
    const p = this.getPack(packId);
    p.attempted += 1;
    if (ok) {
      p.correct += 1;
      p.answered[itemId] = true;
      p.missed = p.missed.filter(id => id !== itemId);
    } else {
      if (!p.answered[itemId]) p.answered[itemId] = false;
      if (!p.missed.includes(itemId)) p.missed.push(itemId);
    }
    all[packId] = p;
    this._writeAll(all);
  },
  getMissed(packId) {
    return this.getPack(packId).missed;
  },
  stats(packId, totalItems) {
    const p = this.getPack(packId);
    const mastered = Object.values(p.answered).filter(Boolean).length;
    const pct = p.attempted ? Math.round((100 * p.correct) / p.attempted) : 0;
    return {
      attempted: p.attempted,
      correct: p.correct,
      pct,
      mastered,
      total: totalItems || 0,
      missed: p.missed.length
    };
  },
  resetPack(packId) {
    const all = this._readAll();
    delete all[packId];
    this._writeAll(all);
  },
  resetAll() {
    try {
      localStorage.removeItem(this.KEY);
    } catch (e) {}
  }
};
window.RegsStore = RegsStore;

let REG_PACKS = [];
const REG_STATE = {
  packId: "",
  mode: "def", // "def" = Definitions & Roles, "scen" = Scenario-to-Regulation, "index" = Full Regs Index
  series: "all",
  query: "",
  weakOnly: false,
  deck: [],
  idx: 0,
  picks: [],
  drawerOpen: true
};

const RegsKnowledgeCheck = {
  init(packs) {
    REG_PACKS = (packs || []).filter(p => p && p.pack_id && Array.isArray(p.items));
    if (REG_PACKS.length && !REG_PACKS.some(p => p.pack_id === REG_STATE.packId)) {
      REG_STATE.packId = REG_PACKS[0].pack_id;
    }
    this.buildDeck(false);
  },
  activePack() {
    return REG_PACKS.find(p => p.pack_id === REG_STATE.packId) || REG_PACKS[0] || null;
  },
  totalItemsAllPacks() {
    return REG_PACKS.reduce((a, p) => a + (p.items ? p.items.length : 0), 0);
  },
  totalIndexedRegsAllPacks() {
    return REG_PACKS.reduce((a, p) => a + (Array.isArray(p.regulations_index) ? p.regulations_index.length : 0), 0);
  },
  itemsForMode(pack, md, series) {
    if (!pack) return [];
    if (md === "def") return pack.items.filter(it => it.category === "definition");
    const base = pack.items.filter(it => it.category === "regulation" || it.category === "compliance");
    if (series && series !== "all") return base.filter(it => it.series === series);
    return base;
  },
  availableSeries(pack) {
    if (!pack) return [];
    const labels = pack.series_labels || {};
    const keys = Object.keys(labels);
    if (keys.length) return keys.sort((a, b) => +a - +b);
    const set = new Set();
    (pack.regulations_index || []).forEach(r => r.series && set.add(r.series));
    (pack.items || []).forEach(it => it.series && set.add(it.series));
    return [...set].sort((a, b) => +a - +b);
  },
  buildDeck(preserveIfActive) {
    const pack = this.activePack();
    if (!pack) {
      REG_STATE.deck = [];
      REG_STATE.idx = 0;
      REG_STATE.picks = [];
      return;
    }
    if (REG_STATE.mode === "index") return;
    if (preserveIfActive && REG_STATE.deck.length && REG_STATE.idx < REG_STATE.deck.length) return;
    const pData = RegsStore.getPack(pack.pack_id);
    const missedSet = new Set(pData.missed);
    let pool = [];
    if (REG_STATE.weakOnly) {
      const modeMissed = this.itemsForMode(pack, REG_STATE.mode, REG_STATE.series).filter(it => missedSet.has(it.id));
      pool = modeMissed.length ? modeMissed : pack.items.filter(it => missedSet.has(it.id));
    } else {
      const base = this.itemsForMode(pack, REG_STATE.mode, REG_STATE.series);
      const missedFirst = shuf(base.filter(it => missedSet.has(it.id)));
      const unseen = shuf(base.filter(it => !missedSet.has(it.id) && pData.answered[it.id] == null));
      const mastered = shuf(base.filter(it => !missedSet.has(it.id) && pData.answered[it.id] === true));
      pool = [...missedFirst, ...unseen, ...mastered].slice(0, 10);
    }
    REG_STATE.deck = pool.map(item => ({
      item,
      order: shuf([0, 1, 2, 3].slice(0, item.options.length))
    }));
    REG_STATE.idx = 0;
    REG_STATE.picks = [];
    REG_STATE.drawerOpen = true;
  },
  setPack(packId) {
    if (!REG_PACKS.some(p => p.pack_id === packId)) return;
    REG_STATE.packId = packId;
    REG_STATE.series = "all";
    REG_STATE.query = "";
    REG_STATE.weakOnly = false;
    NAV_ACC_OPEN.regs = false;
    if (REG_STATE.mode !== "index") this.buildDeck(false);
  },
  setMode(md) {
    REG_STATE.mode = md === "scen" ? "scen" : md === "index" ? "index" : "def";
    REG_STATE.weakOnly = false;
    if (REG_STATE.mode !== "index") this.buildDeck(false);
  },
  setSeries(series) {
    REG_STATE.series = series || "all";
    if (REG_STATE.mode !== "index") this.buildDeck(false);
  },
  toggleWeak(forceOn) {
    const pack = this.activePack();
    const missedCount = pack ? RegsStore.getMissed(pack.pack_id).length : 0;
    const next = typeof forceOn === "boolean" ? forceOn : !REG_STATE.weakOnly;
    if (next && REG_STATE.mode === "index") REG_STATE.mode = "scen";
    REG_STATE.weakOnly = missedCount > 0 ? next : false;
    this.buildDeck(false);
  },
  pick(origIdx) {
    if (REG_STATE.idx >= REG_STATE.deck.length) return;
    if (REG_STATE.picks[REG_STATE.idx] != null) return;
    const pack = this.activePack();
    const entry = REG_STATE.deck[REG_STATE.idx];
    const ok = origIdx === entry.item.correct_index;
    REG_STATE.picks[REG_STATE.idx] = origIdx;
    REG_STATE.drawerOpen = true;
    if (pack) RegsStore.record(pack.pack_id, entry.item.id, ok);
  },
  next() {
    if (REG_STATE.idx < REG_STATE.deck.length) {
      REG_STATE.idx += 1;
      REG_STATE.drawerOpen = true;
    }
  },
  toggleDrawer() {
    REG_STATE.drawerOpen = !REG_STATE.drawerOpen;
  },
  resetActivePack() {
    const pack = this.activePack();
    if (!pack) return;
    RegsStore.resetPack(pack.pack_id);
    REG_STATE.weakOnly = false;
    if (REG_STATE.mode !== "index") this.buildDeck(false);
  },
  sourceMeta(pack, sourceCode) {
    if (!pack || !Array.isArray(pack.sources)) return null;
    return pack.sources.find(s => s.code === sourceCode) || pack.sources[0] || null;
  },
  renderPackAccordion(pack) {
    const packBtns = REG_PACKS.map(p => {
      const regCount = Array.isArray(p.regulations_index) ? p.regulations_index.length : 0;
      return `<button data-reg-pack="${esc(p.pack_id)}" class="${p.pack_id === pack.pack_id ? "on" : ""}">${esc(p.short_title || p.title)} <span class="mono sm">(${p.items.length} Qs${regCount ? ` · ${regCount} regs` : ""})</span></button>`;
    }).join("");
    const srcLinks = (pack.sources || []).map(s =>
      `<li><a class="lk" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a> <span class="mut sm">(${esc(s.edition_date)})</span></li>`
    ).join("");
    const idxCount = Array.isArray(pack.regulations_index) ? pack.regulations_index.length : 0;
    return `<details class="nav-accordion" data-acc="regs"${NAV_ACC_OPEN.regs ? " open" : ""}>
      <summary class="nav-acc-sum"><span>Pack: <b>${esc(pack.short_title || pack.title)}</b> <span class="mono sm">(${pack.items.length} checks${idxCount ? ` · ${idxCount} regs` : ""})</span></span><span class="nav-acc-btn">[ Change ▾ ]</span></summary>
      <div class="nav-acc-body">
        <div class="lab-group">
          <div class="lab-group-h">Available GOV.UK Regulatory Packs (${REG_PACKS.length})</div>
          <div class="seg" style="margin:4px 0 0">${packBtns}</div>
        </div>
        ${srcLinks ? `<div class="lab-group" style="margin-top:10px"><div class="lab-group-h">Official Source Documents (GOV.UK Public Guidance)</div><ul class="pts sm" style="margin:4px 0 0">${srcLinks}</ul></div>` : ""}
      </div>
    </details>`;
  },
  renderSeriesFilter(pack) {
    const seriesList = this.availableSeries(pack);
    if (!seriesList.length) return "";
    const labels = pack.series_labels || {};
    const btns = [`<button data-reg-series="all" class="${REG_STATE.series === "all" ? "on" : ""}">All Series</button>`]
      .concat(seriesList.map(sr => {
        const lbl = labels[sr] ? `${sr} · ${labels[sr]}` : `${sr} Series`;
        return `<button data-reg-series="${esc(sr)}" class="${REG_STATE.series === sr ? "on" : ""}">${esc(lbl)}</button>`;
      })).join("");
    return `<div class="reg-series-bar" role="group" aria-label="Filter by regulation series"><span class="dlab mono sm">SERIES:</span><div class="seg" style="margin:0">${btns}</div></div>`;
  },
  renderIndex(pack) {
    const regs = Array.isArray(pack.regulations_index) ? pack.regulations_index : [];
    const labels = pack.series_labels || {};
    const q = (REG_STATE.query || "").trim().toLowerCase();
    const filtered = regs.filter(r => {
      if (REG_STATE.series !== "all" && r.series !== REG_STATE.series) return false;
      if (!q) return true;
      return `${r.code} ${r.title} ${r.summary} ${r.status} ${labels[r.series] || ""}`.toLowerCase().includes(q);
    });
    const rows = filtered.map(r => {
      const isUpdated = /new|created|amended|updated|moved|renumbered/i.test(r.status || "");
      const seriesName = labels[r.series] ? `${r.series} · ${labels[r.series]}` : `${r.series} Series`;
      return `<details class="th-item reg-idx-item">
        <summary class="th-sum">
          <span class="pill">${esc(r.code)}</span>
          <span class="th-name">${esc(r.title)}</span>
          <span class="th-meta">${esc(seriesName)}</span>
          <span class="pill ${isUpdated ? "ver-pill" : ""} th-cnt">${esc(r.status)}</span>
        </summary>
        <div class="th-body">
          <p style="margin:0 0 8px">${esc(r.summary)}</p>
          <div class="seg" style="margin:0">
            <button class="sm-btn go" data-reg-drill-series="${esc(r.series)}">Drill ${esc(r.series)} Series Scenarios →</button>
            <a class="btn sm-btn" href="${esc(pack.source_url)}" target="_blank" rel="noopener">Open GOV.UK Source ↗</a>
          </div>
        </div>
      </details>`;
    }).join("");
    return `<div class="card reg-index-card">
      <div class="reg-head" style="margin-bottom:8px">
        <div>
          <div class="kick">COMPLETE VERBATIM REGULATION INDEX // ${esc(pack.short_title)}</div>
          <h2 style="font-size:20px;margin:4px 0 0">${filtered.length} of ${regs.length} Active Regulations</h2>
        </div>
        <input id="reg-idx-q" type="search" value="${esc(REG_STATE.query)}" placeholder="Filter regulations (e.g. DSEAR, 405, Waiver, 904)..." aria-label="Filter regulations" style="min-width:240px;max-width:100%">
      </div>
      ${this.renderSeriesFilter(pack)}
      <div class="th-list">${rows || `<p class="mut">No regulations match "${esc(REG_STATE.query)}".</p>`}</div>
      <div class="reg-crown" role="note">
        <b>Crown Copyright &amp; Study Notice:</b> Regulation summaries are extracted verbatim from publicly available GOV.UK Ministry of Defence / Defence Safety Authority (DSA) publications (Open Government Licence v3.0, © Crown copyright). Uncontrolled copy for personal study only — always verify against the live edition on GOV.UK.
      </div>
    </div>`;
  },
  renderReferenceDrawer(pack, item) {
    const src = this.sourceMeta(pack, item.source);
    const edDate = item.edition_date || (src && src.edition_date) || pack.edition || "";
    const docUrl = (src && src.url) || pack.source_url || "";
    if (!REG_STATE.drawerOpen) {
      return `<div class="reg-drawer-collapsed"><button class="sm-btn" data-reg-drawer aria-expanded="false" aria-controls="reg-ref-drawer">▸ Open Reference Drawer (${esc(item.ref_code)})</button></div>`;
    }
    return `<aside class="card reg-drawer" id="reg-ref-drawer" aria-label="Regulatory Reference Drawer">
      <div class="reg-drawer-head">
        <div>
          <div class="kick">REFERENCE DRAWER // AUDITABLE CITATION</div>
          <h3 style="margin:4px 0 0;font-size:17px">${esc(item.ref_code)}</h3>
        </div>
        <button class="sm-btn" data-reg-drawer aria-expanded="true" aria-controls="reg-ref-drawer">▾ Hide</button>
      </div>
      <div class="reg-meta-grid">
        <div><span class="lab">Source</span><div><b>${esc(item.source)}</b></div></div>
        <div><span class="lab">Edition</span><div>${esc(edDate)}</div></div>
        <div><span class="lab">Category</span><div><span class="pill">${esc(item.category)}</span></div></div>
      </div>
      <div class="lab" style="margin-top:10px">Verbatim Source Excerpt</div>
      <blockquote class="reg-excerpt">${esc(item.source_excerpt)}</blockquote>
      ${docUrl ? `<p class="sm" style="margin:8px 0 0"><a class="lk" href="${esc(docUrl)}" target="_blank" rel="noopener">View live source on GOV.UK ↗</a></p>` : ""}
      <div class="reg-crown" role="note">
        <b>Crown Copyright &amp; Study Notice:</b> Source material is drawn from publicly available GOV.UK Ministry of Defence / Defence Safety Authority (DSA) regulatory guidance (Open Government Licence v3.0, © Crown copyright). Uncontrolled copy for personal study only — always verify against the live issue on GOV.UK.
      </div>
    </aside>`;
  },
  renderSummary(pack, st) {
    const total = REG_STATE.deck.length;
    const score = REG_STATE.deck.filter((e, i) => REG_STATE.picks[i] === e.item.correct_index).length;
    const wrong = REG_STATE.deck.filter((e, i) => REG_STATE.picks[i] !== e.item.correct_index);
    const pct = total ? Math.round((100 * score) / total) : 0;
    const modeLabel = REG_STATE.weakOnly
      ? "Weak Areas / Retry Missed"
      : REG_STATE.mode === "def" ? "Definitions & Roles" : "Scenario-to-Regulation";
    return `<div class="card reg-summary">
      <div class="kick">${esc(pack.short_title)} // ${esc(modeLabel)} // ROUND COMPLETE</div>
      <div class="read" style="margin-top:6px">${score} of ${total} (${pct}%)</div>
      <p class="big">${pct >= 80 ? "Strong regulatory recall. Check any missed citations below to close gaps." : "Review the verbatim regulatory excerpts below and retry your weak areas."}</p>
      ${wrong.length ? `<div class="sec"><h2>Missed Items to Review</h2>${wrong.map(w => `<div class="lens">
        <div><span class="pill">${esc(w.item.source)}</span> <b class="mono sm">${esc(w.item.ref_code)}</b></div>
        <p style="margin:6px 0 4px"><b>${esc(w.item.prompt)}</b></p>
        <p class="sm" style="margin:0 0 4px"><b>Correct answer:</b> ${esc(w.item.options[w.item.correct_index])}</p>
        <p class="sm mut" style="margin:0 0 6px">${esc(w.item.explanation)}</p>
        <blockquote class="reg-excerpt sm">${esc(w.item.source_excerpt)}</blockquote>
      </div>`).join("")}</div>` : `<p class="note">Full marks on this round — zero missed items remaining from this set.</p>`}
      <div class="seg">
        <button class="go" data-reg-restart>Start New Round</button>
        ${st.missed ? `<button class="rev-hot" data-reg-weak="1">Retry Missed (${st.missed})</button>` : ""}
        <button data-reg-mode="${REG_STATE.mode === "def" ? "scen" : "def"}">Switch to ${REG_STATE.mode === "def" ? "Scenario-to-Regulation" : "Definitions & Roles"}</button>
      </div>
    </div>`;
  },
  render() {
    const pack = this.activePack();
    if (!pack) {
      return `<div id="active-panel"><div class="card"><h1>Regulatory Reference &amp; Knowledge Check</h1><p class="mut">No regulatory data packs loaded.</p></div></div>`;
    }
    if (REG_STATE.mode !== "index" && !REG_STATE.deck.length && !REG_STATE.weakOnly) this.buildDeck(false);
    const st = RegsStore.stats(pack.pack_id, pack.items.length);
    const defCount = this.itemsForMode(pack, "def").length;
    const scenCount = this.itemsForMode(pack, "scen", "all").length;
    const idxCount = Array.isArray(pack.regulations_index) ? pack.regulations_index.length : 0;
    const modeLabel = REG_STATE.weakOnly
      ? `${pack.short_title} // Weak Areas / Retry Missed`
      : REG_STATE.mode === "def" ? `${pack.short_title} // Definitions & Roles` : `${pack.short_title} // Scenario-to-Regulation${REG_STATE.series !== "all" ? ` (${REG_STATE.series} Series)` : ""}`;

    const headerBar = `<div class="reg-head">
      <div>
        <div class="hero-meta" style="margin-bottom:6px">
          <span class="pill ver-pill">${esc(pack.edition)}</span>
          <span class="pill">PACK v${esc(pack.version)}</span>
          <span class="pill okp">GOV.UK PUBLIC GUIDANCE</span>
        </div>
        <h1 style="font-size:clamp(24px,3.6vw,36px);margin:0">Regs &amp; Knowledge Check</h1>
        <p class="sm mut" style="margin:4px 0 0">${esc(pack.title)} — optional regulatory reference module (core case studies &amp; bow-tie trainer untouched).</p>
      </div>
      <div class="reg-stats" aria-label="Pack accuracy and progress">
        <span class="tele-chip">ACCURACY: ${st.attempted ? st.pct + "%" : "—"}</span>
        <span class="tele-chip">MASTERED: ${st.mastered}/${st.total}</span>
        <span class="tele-chip">MISSED: ${st.missed}</span>
        <button class="sm-btn" data-reg-reset title="Reset saved accuracy and missed items for this pack">↺ Reset Pack</button>
      </div>
    </div>`;

    const modeBar = `<div class="seg reg-modes" role="tablist" aria-label="Regulatory drill modes">
      <button role="tab" aria-selected="${!REG_STATE.weakOnly && REG_STATE.mode === "def"}" class="${!REG_STATE.weakOnly && REG_STATE.mode === "def" ? "on" : ""}" data-reg-mode="def">Definitions &amp; Roles <span class="mono sm">(${defCount})</span></button>
      <button role="tab" aria-selected="${!REG_STATE.weakOnly && REG_STATE.mode === "scen"}" class="${!REG_STATE.weakOnly && REG_STATE.mode === "scen" ? "on" : ""}" data-reg-mode="scen">Scenario-to-Regulation <span class="mono sm">(${scenCount})</span></button>
      <button role="tab" aria-selected="${REG_STATE.weakOnly}" class="${REG_STATE.weakOnly ? "on" : st.missed ? "rev-hot" : ""}" data-reg-weak${st.missed ? "" : " disabled"}>Weak Areas / Retry Missed <span class="mono sm">(${st.missed})</span></button>
      ${idxCount ? `<button role="tab" aria-selected="${!REG_STATE.weakOnly && REG_STATE.mode === "index"}" class="${!REG_STATE.weakOnly && REG_STATE.mode === "index" ? "on" : ""}" data-reg-mode="index">Full Regs Index <span class="mono sm">(${idxCount})</span></button>` : ""}
    </div>`;

    let body = "";
    if (REG_STATE.mode === "index" && !REG_STATE.weakOnly) {
      body = this.renderIndex(pack);
    } else if (!REG_STATE.deck.length) {
      body = `<div class="card"><p class="big">No items match this filter.</p><p class="mut">Switch to All Series or start a Definitions &amp; Roles / Scenario-to-Regulation round.</p><div class="seg"><button class="go" data-reg-series="all">All Series</button><button data-reg-mode="def">Definitions &amp; Roles</button><button data-reg-mode="scen">Scenario-to-Regulation</button></div></div>`;
    } else if (REG_STATE.idx >= REG_STATE.deck.length) {
      body = this.renderSummary(pack, st);
    } else {
      const seriesFilter = !REG_STATE.weakOnly && REG_STATE.mode === "scen" ? this.renderSeriesFilter(pack) : "";
      const entry = REG_STATE.deck[REG_STATE.idx];
      const item = entry.item;
      const pk = REG_STATE.picks[REG_STATE.idx];
      const answered = pk != null;
      const ok = answered && pk === item.correct_index;
      const pctBar = (100 * REG_STATE.idx) / REG_STATE.deck.length;
      const qCard = `<div class="card reg-qcard">
        <div class="reg-qmeta">
          <span class="kick">${esc(modeLabel)} // Q ${REG_STATE.idx + 1}/${REG_STATE.deck.length}</span>
          <span class="pill">${esc(item.source)}</span>
          <span class="pill">${esc(item.category)}</span>
        </div>
        <div class="bar" style="margin-top:8px"><i style="width:${pctBar}%"></i></div>
        <p class="big">${esc(item.prompt)}</p>
        <div class="opts">${entry.order.map((origIdx, slot) => {
          let cls = "";
          if (answered) {
            if (origIdx === item.correct_index) cls = "good";
            else if (origIdx === pk) cls = "no";
          }
          return `<button data-reg-pick="${origIdx}" class="${cls}"${answered ? ' aria-disabled="true"' : ""}><span class="key">${slot + 1}</span><span>${esc(item.options[origIdx])}</span></button>`;
        }).join("")}</div>
        ${answered ? `<div class="verdict ${ok ? "ok" : "bad"}" role="status">
          <b>${ok ? "CORRECT" : "INCORRECT"}</b>
          <span>${esc(item.ref_code)}</span>
        </div>
        <p style="margin-top:12px">${esc(item.explanation)}</p>
        <div class="actrow">
          <button class="sm-btn" data-reg-drawer aria-expanded="${REG_STATE.drawerOpen}" aria-controls="reg-ref-drawer">${REG_STATE.drawerOpen ? "▾ Hide Reference Drawer" : "▸ Show Reference Drawer"}</button>
          <button class="go" data-reg-next>→ ${REG_STATE.idx + 1 < REG_STATE.deck.length ? "Next item" : "See round summary"} <span class="key">Enter</span></button>
        </div>` : `<p class="sm mut" style="margin:10px 0 0">Submit an answer to reveal the auditable Reference Drawer with verbatim GOV.UK regulatory excerpt and citation.</p>`}
        <p class="khelp">1–4 PICK · ENTER NEXT${answered ? " · R TOGGLE REFERENCE DRAWER" : ""}</p>
      </div>`;

      const drawer = answered ? this.renderReferenceDrawer(pack, item) : "";
      body = `${seriesFilter}<div class="reg-layout${answered && REG_STATE.drawerOpen ? " has-drawer" : ""}">${qCard}${drawer}</div>`;
    }

    const crownBar = `<div class="reg-footer-note sm mut">Regulatory reference source: <a class="lk" href="${esc(pack.source_url)}" target="_blank" rel="noopener">GOV.UK — ${esc(pack.title)}</a> · © Crown copyright (MOD / DSA). Uncontrolled copy for personal study.</div>`;

    return `${this.renderPackAccordion(pack)}<div id="active-panel">${headerBar}${modeBar}${body}${crownBar}</div>`;
  }
};
window.RegsKnowledgeCheck = RegsKnowledgeCheck;

Object.assign(views, {
  regs() {
    return RegsKnowledgeCheck.render();
  }
});
