/* Accident theory collapsible mini-list, 11-theory picker accordion, and full theory pages. */
function theoryNavAccordion(activeId){
  const activeName=activeId&&ALL[activeId]?ALL[activeId].o.name:`All ${D.theories.length} Theories`;
  return`<details class="nav-accordion" data-acc="theory"${NAV_ACC_OPEN.theory?" open":""}><summary class="nav-acc-sum"><span>Theory: <b>${esc(activeName)}</b></span><span class="nav-acc-btn">[ Change ▾ ]</span></summary><div class="nav-acc-body"><div class="seg" style="margin:0">${activeId?`<button data-th-go="">All ${D.theories.length} theories</button>`:""}${D.theories.map(t=>`<button data-th-go="${esc(t.id)}" class="${t.id==activeId?"on":""}">${esc(t.name)}</button>`).join("")}</div></div></details>`;
}
Object.assign(views,{
theory(){
  return`${theoryNavAccordion(null)}<div id="active-panel"><div class="th-head"><div><h1 style="font-size:clamp(28px,4vw,40px)">Accident theory</h1><p class="mut" style="margin:4px 0 0">${D.theories.length} lenses for explaining why accidents happen. Tap any row to expand a summary, then open for full details.</p></div><button class="sm-btn" data-th-all="1">Expand all</button></div>
<div class="th-list">${D.theories.map(t=>{
    const nCases=D.cases.filter(c=>c.lenses.some(l=>l[0]==t.id)).length,nQ=qFor(t.id).length;
    return`<details class="th-item" data-th-id="${esc(t.id)}"><summary class="th-sum"><span class="th-name">${esc(t.name)}</span><span class="th-meta">${esc(t.who)}, ${esc(t.year)}</span><span class="pill th-cnt">${nCases} cases</span></summary><div class="th-body"><p style="margin:0 0 8px">${esc(t.idea)}</p>${t.key&&t.key.length?`<ul class="pts sm" style="margin:0 0 10px">${t.key.slice(0,2).map(k=>`<li>${esc(k)}</li>`).join("")}</ul>`:""}<div class="seg" style="margin:0"><a class="btn go sm-btn" href="#${t.id}">Open full details →</a>${nQ?`<button class="sm-btn" data-qref="${t.id}">Quiz (${nQ})</button>`:""}</div></div></details>`;
  }).join("")}</div></div>`;
},
theoryd(t){const cs=D.cases.filter(c=>c.lenses.some(l=>l[0]==t.id));
return`${theoryNavAccordion(t.id)}<div id="active-panel"><div class="two dt"><div class="card"><span class="pill">${esc(t.who)}, ${esc(t.year)}</span><h1>${esc(t.name)}</h1>${pbar(t.id)}<p class="big">${L(t.idea,t.id)}</p>${linkRow(t.id,cs.map(c=>c.id),qFor(t.id).length,"theory")}${DG.forId(t.id)}
<div class="sec"><h2>Key ideas</h2><ul class="pts">${t.key.map(k=>`<li>${L(k,t.id)}</li>`).join("")}</ul></div>
<div class="sec"><h2>In defence practice</h2><p>${L(t.use,t.id)}</p></div><div class="sec"><h2>Critique</h2><p>${L(t.critique,t.id)}</p></div>
<div class="sec"><h2>Applied to cases</h2>${cs.map(c=>`<div class="lens"><a class="lk" href="#${c.id}" data-peek="${c.id}"><b>${esc(c.short)}</b></a>. ${L(c.lenses.find(l=>l[0]==t.id)[1],t.id)}</div>`).join("")||'<p class="mut">No case uses this lens yet.</p>'}</div>
${pnote(t.id)}<p class="mut sm">Source ${esc(t.src)}.</p></div><div>${side(t.id,qFor(t.id).length,[["Connected terms",t.rel],["Cases",t.cases]])}</div></div></div>`}
});
document.addEventListener("click",e=>{const b=e.target.closest("[data-th-all]");if(!b)return;const open=b.dataset.thAll=="1";document.querySelectorAll(".th-item").forEach(el=>{el.open=open});b.dataset.thAll=open?"0":"1";b.textContent=open?"Collapse all":"Expand all"});
