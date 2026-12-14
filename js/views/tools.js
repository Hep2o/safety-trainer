/* Labs & Tools page (#tools): single home for 14 grouped Practice Lab areas, Risk Matrix, Compare Cases, and Cheat Sheets. */
const TLS={tab:"risk"};
const TLTABS=[["risk","Risk & matrix"],["compare","Compare cases"],["lab","Practice lab"],["methods","Methods & SIL"],["refs","Standards & refs"],["life","Lifecycle"]];
const TL_SEC_TAB={"sec-rm":"risk","sec-tol":"risk","sec-hoc":"risk","sec-ms":"methods","sec-sil":"methods","sec-dg":"methods","sec-std":"refs","sec-ref":"refs","sec-lc":"life","sec-cmp":"compare"};
function labsNavAccordion(active){
  const activeLab=active=="lab"&&LB&&LABS.length?labOf(LB.ex):null;
  const activeSec=(TLTABS.find(([k])=>k==active)||TLTABS[0])[1];
  const sumLabel=activeLab?`Lab: <b>${esc(activeLab.name)}</b>`:`Labs: <b>${esc(activeSec)}</b>`;
  const toolBtns=[["risk","Risk & matrix"],["compare","Compare cases"],["methods","Methods & SIL"],["refs","Standards & refs"],["life","Lifecycle"]].map(([k,n])=>`<button role="tab" data-tltab="${k}" aria-selected="${k==active}" class="${k==active?"on":""}">${n}</button>`).join("");
  const groupsHtml=LABS.length?LAB_GROUPS.map(([gName,ids])=>{
    const items=ids.map(id=>LABS.find(l=>l.id==id)).filter(Boolean);
    return`<div class="lab-group"><div class="lab-group-h">${esc(gName)} <span class="mono sm">(${items.length})</span></div><div class="seg" style="margin:4px 0 0">${items.map(l=>`<button data-labgo="${esc(l.id)}" class="${active=="lab"&&LB&&LB.ex==l.id?"on":""}">${esc(l.name)} <span class="mono sm">(${l.items.length})</span></button>`).join("")}</div></div>`;
  }).join(""):"";
  return`<details class="nav-accordion ftabs" data-acc="labs"${NAV_ACC_OPEN.labs?" open":""}><summary class="nav-acc-sum"><span>${sumLabel}</span><span class="nav-acc-btn">[ Change ▾ ]</span></summary><div class="nav-acc-body"><div class="lab-group"><div class="lab-group-h">Tools &amp; Cheat Sheets</div><div class="seg" role="tablist" aria-label="Labs sections" style="margin:4px 0 0">${toolBtns}</div></div>${groupsHtml}</div></details>`;
}
function tlRisk(){
  const c=MX[S.lk][S.sv],d=CL[c];
  return`<div class="sec" id="sec-rm" style="margin-top:10px"><h3>Risk matrix and tolerability</h3><p class="note">Illustrative only. There is no single MOD risk matrix. Each regulator and Duty Holder sets its own. This example follows the older published Def Stan 00-056 style classes.</p>
<div class="two" style="margin-top:12px"><div class="card"><div class="mx-wrap"><div class="mx"><div></div>${SV.map(s=>`<div class="h h-col">${s}</div>`).join("")}${LK.map((l,i)=>`<div class="h h-row">${l}</div>${[0,1,2,3].map(j=>`<button class="cell c${MX[i][j]} ${i==S.lk&&j==S.sv?"sel":""}" data-cell="${i},${j}" aria-label="${l}, ${SV[j]}, class ${MX[i][j]}">${MX[i][j]}</button>`).join("")}`).join("")}</div></div><p class="mut sm">Tap a cell. Reducing likelihood moves down, reducing severity moves right.</p></div>
<div class="card"><div class="read">Class ${c}</div><h2 style="font-size:24px;margin-top:8px">${d[0]}</h2><p>${L(d[1])}</p><p class="mut sm">Nearest HSE tolerability region. ${d[2]}.</p><div>${["term-tolerability","term-alarp","term-residual-risk","term-duty-holder"].map(chip).join("")}</div></div></div></div>
<div class="sec card" id="sec-tol"><button class="prt" data-print="sec-tol">Print or save as PDF</button><h2>HSE tolerability of risk (R2P2)</h2>${DG.html("tol")}<ul class="pts"><li>Unacceptable. Cannot be justified except in extraordinary circumstances.</li><li>Tolerable. Accepted only if reduced ALARP, with the duty holder showing it.</li><li>Broadly acceptable. Normally no further action, but keep under review.</li></ul><div style="margin-top:8px">${["term-tolerability","term-alarp","term-sfairp"].map(chip).join("")}</div></div>
<div class="sec card" id="sec-hoc"><button class="prt" data-print="sec-hoc">Print or save as PDF</button><h2>Hierarchy of control</h2>${DG.html("hoc")}<ul class="pts">${HOC.map(h=>`<li>${esc(h[0])}. ${L(h[1])}</li>`).join("")}</ul><div style="margin-top:8px">${["term-mitigation","term-residual-risk","term-hfi"].map(chip).join("")}</div></div>`;
}
function tlLab(){
  if(LABS.length&&!LB)labNew(LABS[0].id,0);
  return labV();
}
function tlMethods(){
  return`<div class="sec card" id="sec-ms" style="margin-top:10px"><button class="prt" data-print="sec-ms">Print or save as PDF</button><h2>Method selector</h2><table class="stack"><thead><tr><th>What do you need to know?</th><th>Methods</th></tr></thead><tbody>${MSEL.map(r=>`<tr><td>${esc(r[0])}</td><td>${r[1].map(chip).join("")}</td></tr>`).join("")}</tbody></table></div>
${silSheet()}
<div class="sec card" id="sec-dg"><h2>Diagrams</h2><p class="sm mut">${DG.keys.length} pictures of the ideas that are hardest to get from text. Each one also appears on its own page.</p><div class="grid2">${DG.keys.map(k=>`<div><div class="lab">${esc(DG.title(k))}</div>${DG.html(k,label(DG.first(k)))}</div>`).join("")}</div></div>`;
}
function tlRefs(){
  return`<div class="sec card" id="sec-std" style="margin-top:10px"><button class="prt" data-print="sec-std">Print or save as PDF</button><h2>Standards map</h2><p class="sm mut">The main safety standards by sector. Editions change, so check the current one.</p><div class="grid3">${STD.map(g=>`<div><div class="lab">${esc(g[0])}</div><ul class="pts">${g[1].map(x=>`<li>${L(x)}</li>`).join("")}</ul></div>`).join("")}</div></div>
<div class="sec card" id="sec-ref"><h2>Reference library</h2><p class="sm mut">Official public sources. Links checked December 2026. Always check the live issue before relying on it professionally.</p>${["Joint","Air","Land","Maritime","Space","Civil law"].map(dd=>{const l=RF.filter(r=>r.d==dd);return l.length?`<div class="lab" style="margin-top:12px">${esc(DL[dd]||dd)}</div><ul class="pts">${l.map(r=>`<li>${r.u?`<a href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.t)}</a>`:esc(r.t)}${r.n?` <span class="mut sm">${esc(r.n)}</span>`:""}</li>`).join("")}</ul>`:""}).join("")}</div>`;
}
function tlLife(){
  const p=PH[S.ph];
  return`<div class="sec" id="sec-lc" style="margin-top:10px"><h3>CADMID lifecycle</h3><div class="seg">${PH.map((x,i)=>`<button data-ph="${i}" class="${i==S.ph?"on":""}">${x[0]}</button>`).join("")}</div><div class="card"><div class="kick">Phase ${S.ph+1} of 6</div><h2 style="font-size:26px;margin:4px 0">${p[0]}</h2><p class="big" style="margin-top:0">${L(p[1])}</p></div></div>
<div class="sec card"><h2>Who does what</h2><table class="stack"><thead><tr><th>Artefact</th><th>Delivery team</th><th>Operating Duty Holder</th><th>Senior Duty Holder</th><th>Regulator</th></tr></thead><tbody>${RA.map(r=>`<tr>${r.map((x,i)=>i?`<td>${esc(x)}</td>`:`<td><b>${esc(x)}</b></td>`).join("")}</tr>`).join("")}</tbody></table><p class="mut sm">Simplified illustration. Real responsibilities are set by JSP 815 and the domain regulator.</p></div>`;
}
Object.assign(views,{
tools(){
  if(TLS.tab=="lab"&&LABS.length&&!LB)labNew(LABS[0].id,0);
  const cur=TLS.tab=="lab"&&LB&&LABS.length?labOf(LB.ex).name:(TLTABS.find(([k])=>k==TLS.tab)||TLTABS[0])[1];
  const f={risk:tlRisk,lab:tlLab,methods:tlMethods,refs:tlRefs,life:tlLife}[TLS.tab]||tlRisk;
  return`${labsNavAccordion(TLS.tab)}<div id="active-panel"><h1 style="font-size:clamp(28px,4vw,40px)">Labs</h1><h2 class="tl-subhead" style="font-size:22px;margin:8px 0 6px">${esc(cur)}</h2>${f()}</div>`;
}
});
