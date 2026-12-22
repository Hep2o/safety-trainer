/* Optional Regulatory Reference & Knowledge Check module (#regs).
   Consumes versioned GOV.UK regulatory JSON packs (e.g., data/regs_dmr_2027.json)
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
  mode: "def", // "def" = Definitions & Roles, "scen" = Scenario-to-Regulation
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
  itemsForMode(pack, md) {
    if (!pack) return [];
    if (md === "def") return pack.items.filter(it => it.category === "definition");
    return pack.items.filter(it => it.category === "regulation" || it.category === "compliance");
  },
  buildDeck(preserveIfActive) {
    const pack = this.activePack();
    if (!pack) {
      REG_STATE.deck = [];
      REG_STATE.idx = 0;
      REG_STATE.picks = [];
      return;
    }
    if (preserveIfActive && REG_STATE.deck.length && REG_STATE.idx < REG_STATE.deck.length) return;
    const pData = RegsStore.getPack(pack.pack_id);
    const missedSet = new Set(pData.missed);
    let pool = [];
    if (REG_STATE.weakOnly) {
      const modeMissed = this.itemsForMode(pack, REG_STATE.mode).filter(it => missedSet.has(it.id));
      pool = modeMissed.length ? modeMissed : pack.items.filter(it => missedSet.has(it.id));
    } else {
      const base = this.itemsForMode(pack, REG_STATE.mode);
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
    REG_STATE.weakOnly = false;
    NAV_ACC_OPEN.regs = false;
    this.buildDeck(false);
  },
  setMode(md) {
    REG_STATE.mode = md === "scen" ? "scen" : "def";
    REG_STATE.weakOnly = false;
    this.buildDeck(false);
  },
  toggleWeak(forceOn) {
    const pack = this.activePack();
    const missedCount = pack ? RegsStore.getMissed(pack.pack_id).length : 0;
    const next = typeof forceOn === "boolean" ? forceOn : !REG_STATE.weakOnly;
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
    this.buildDeck(false);
  },
  sourceMeta(pack, sourceCode) {
    if (!pack || !Array.isArray(pack.sources)) return null;
    return pack.sources.find(s => s.code === sourceCode) || pack.sources[0] || null;
  },
  renderPackAccordion(pack) {
    const packBtns = REG_PACKS.map(p =>
      `<button data-reg-pack="${esc(p.pack_id)}" class="${p.pack_id === pack.pack_id ? "on" : ""}">${esc(p.short_title || p.title)} <span class="mono sm">(${p.items.length})</span></button>`
    ).join("");
    const srcLinks = (pack.sources || []).map(s =>
      `<li><a class="lk" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a> <span class="mut sm">(${esc(s.edition_date)})</span></li>`
    ).join("");
    return `<details class="nav-accordion" data-acc="regs"${NAV_ACC_OPEN.regs ? " open" : ""}>
      <summary class="nav-acc-sum"><span>Pack: <b>${esc(pack.short_title || pack.title)}</b> <span class="mono sm">(${pack.items.length} items)</span></span><span class="nav-acc-btn">[ Change ▾ ]</span></summary>
      <div class="nav-acc-body">
        <div class="lab-group">
          <div class="lab-group-h">Available Regulatory Data Packs</div>
          <div class="seg" style="margin:4px 0 0">${packBtns}</div>
        </div>
        ${srcLinks ? `<div class="lab-group" style="margin-top:10px"><div class="lab-group-h">Source Documents (GOV.UK Public Guidance)</div><ul class="pts sm" style="margin:4px 0 0">${srcLinks}</ul></div>` : ""}
        <p class="sm mut" style="margin:8px 0 0">Modular pack format: additional packs (such as Defence Land Safety &amp; Environmental Regulations v3.0) can be added as versioned JSON files under <code>data/</code> without modifying core case studies or bow-tie labs.</p>
      </div>
    </details>`;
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
    if (!REG_STATE.deck.length && !REG_STATE.weakOnly) this.buildDeck(false);
    const st = RegsStore.stats(pack.pack_id, pack.items.length);
    const defCount = this.itemsForMode(pack, "def").length;
    const scenCount = this.itemsForMode(pack, "scen").length;
    const modeLabel = REG_STATE.weakOnly
      ? `${pack.short_title} // Weak Areas / Retry Missed`
      : REG_STATE.mode === "def" ? `${pack.short_title} // Definitions & Roles` : `${pack.short_title} // Scenario-to-Regulation`;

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
    </div>`;

    let body = "";
    if (!REG_STATE.deck.length) {
      body = `<div class="card"><p class="big">No missed items queued for retry.</p><p class="mut">Answer questions in Definitions &amp; Roles or Scenario-to-Regulation to populate your weak-area queue automatically.</p><div class="seg"><button class="go" data-reg-mode="def">Definitions &amp; Roles</button><button data-reg-mode="scen">Scenario-to-Regulation</button></div></div>`;
    } else if (REG_STATE.idx >= REG_STATE.deck.length) {
      body = this.renderSummary(pack, st);
    } else {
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
      body = `<div class="reg-layout${answered && REG_STATE.drawerOpen ? " has-drawer" : ""}">${qCard}${drawer}</div>`;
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
