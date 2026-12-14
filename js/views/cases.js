/* Case list with filters, multi-case comparison matrix (renderComparisonMatrix), and case pages (built by caseV3 in js/case.js). */
let CLF={l:"",m:"",flagged:false};
let CMP=[];
const CMP_BST={held:["Held","var(--ok)"],weak:["Weak","#c98a1e"],failed:["Failed","var(--bad)"],missing:["Missing","#6b7b8c"],overwhelmed:["Overwhelmed","#9b59b6"]};
const cmpTrackInfo=id=>(typeof TR!=="undefined"&&TR&&TR.cases&&TR.cases[id])||{sectors:[],e:[],seed:"",org:[],hf:[]};
const clfOk=c=>(!CLF.l||c.lenses.some(l=>l[0]==CLF.l))&&(!CLF.m||c.methods.includes(CLF.m))&&(!CLF.flagged||RevisionStore.isCaseFlagged(c.id));

function renderComparisonMatrix(caseIds){
  const ids=(Array.isArray(caseIds)?caseIds:CMP).filter(id=>ALL[id]&&ALL[id].k=="case").slice(0,3);
  if(ids.length<2)return`<div class="card cmp-empty" id="compare-matrix"><p class="sm mut" style="margin:0">Select 2 or 3 cases above to compare their bow-tie barrier states, primary and counter theories, lifecycle failure stage, and management warning signs side by side.</p></div>`;
  const cs=ids.map(id=>ALL[id].o);
  const barList=list=>{
    if(!list||!list.length)return`<span class="sm mut">None recorded</span>`;
    return`<ul class="cmp-list">${list.map(([tx,st])=>{const b=CMP_BST[st]||CMP_BST.weak;return`<li><span class="pill bst-pill" style="background:${b[1]};color:#fff;border-color:${b[1]}">[${b[0]}]</span> ${esc(tx)}</li>`}).join("")}</ul>`;
  };
  const primaryTheories=c=>{
    const cx=new Set((c.t2&&c.t2.cx)||[]);
    const ls=(c.lenses||[]).filter(l=>!cx.has(l[0]));
    return ls.length?ls.map(l=>`<span class="cmp-tag">${chip(l[0])}</span>`).join(" "):`<span class="sm mut">None recorded</span>`;
  };
  const counterTheories=c=>{
    const cx=(c.t2&&c.t2.cx)||[];
    return cx.length?cx.map(id=>`<span class="pill cxp">[Counter]</span> ${chip(id)}`).join(" "):`<span class="sm mut">None recorded</span>`;
  };
  const orgSigns=c=>{
    const orgs=cmpTrackInfo(c.id).org||[],O=(typeof TR!=="undefined"&&TR&&TR.org)||{};
    return orgs.length?orgs.map(k=>`<span class="pill">${esc(O[k]?O[k][0]:k)}</span>`).join(" "):`<span class="sm mut">None tagged</span>`;
  };
  const rows=[
    ["Sector & date",c=>`<b>${esc(c.sector)}</b><br><span class="sm mut">${esc(c.date)} · ${esc(c.domain)}</span>`],
    ["Lifecycle failure stage",c=>`<span class="pill">${esc(cmpTrackInfo(c.id).seed||"Not tagged")}</span>`],
    ["Bow-tie top event",c=>c.t2&&c.t2.bow?esc(c.t2.bow.top):`<span class="sm mut">Not recorded</span>`],
    ["Preventive barriers",c=>c.t2&&c.t2.bow?barList(c.t2.bow.prev):`<span class="sm mut">Not recorded</span>`],
    ["Mitigative barriers",c=>c.t2&&c.t2.bow?barList(c.t2.bow.rec):`<span class="sm mut">Not recorded</span>`],
    ["Primary theories",primaryTheories],
    ["Counter theory",counterTheories],
    ["Management warning signs",orgSigns],
    ["Key lesson",c=>esc((c.t2&&c.t2.defl)||c.summary)]
  ];
  return`<div class="card cmp-wrap" id="compare-matrix" role="region" aria-label="Side-by-side case comparison"><div class="cmp-head"><div class="kick">COMPARE CASES // ${cs.length} SELECTED</div><button class="sm-btn" data-cmp-clear>Clear comparison</button></div><div class="cmp-scroll"><table class="cmp-table"><thead><tr><th scope="col">Dimension</th>${cs.map(c=>`<th scope="col" style="border-top:4px solid ${SC[c.sector]||"var(--ink)"}"><div class="cmp-col-head"><a class="lk" href="#${c.id}">${esc(c.short)}</a><button class="cmp-rm" data-cmp-remove="${c.id}" aria-label="Remove ${esc(c.short)} from comparison">×</button></div></th>`).join("")}</tr></thead><tbody>${rows.map(([dim,fn])=>`<tr><th scope="row">${esc(dim)}</th>${cs.map(c=>`<td data-case="${esc(c.short)}">${fn(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>`;
}
window.renderComparisonMatrix=renderComparisonMatrix;

function renderCompareBar(){
  const sorted=D.cases.slice().sort((a,b)=>a.short.localeCompare(b.short));
  const opts=sel=>`<option value="">— Choose case —</option>`+sorted.map(c=>`<option value="${c.id}"${sel==c.id?" selected":""}>${esc(c.short)} (${c.year})</option>`).join("");
  return`<section class="card cmp-bar noprint" aria-label="Compare Cases selector"><div class="cmp-bar-top"><div><div class="kick">Compare Cases</div><p class="sm mut" style="margin:2px 0 0">Pick 2 or 3 cases to compare Bow-Tie barrier states, theories, lifecycle failure stage and management warning signs.</p></div><div class="seg" style="margin:0"><button class="sm-btn" data-cmp-preset="case-piper-alpha,case-buncefield">Piper Alpha vs Buncefield</button><button class="sm-btn" data-cmp-preset="case-challenger,case-columbia,case-titan">Challenger vs Columbia vs Titan</button>${CMP.length?`<button class="sm-btn" data-cmp-clear>Clear (${CMP.length})</button>`:""}</div></div><div class="cmp-slots">${[0,1,2].map(i=>`<label class="sm"><span>Case ${i+1}${i==2?" (optional)":""}</span><select data-cmp-slot="${i}" aria-label="Compare case ${i+1}">${opts(CMP[i]||"")}</select></label>`).join("")}</div></section>${renderComparisonMatrix(CMP)}`;
}

const clfBar=()=>{const ths=D.theories.map(t=>[t.id,t.name]),ms=[...new Set(D.cases.flatMap(c=>c.methods))].filter(id=>ALL[id]).map(id=>[id,label(id)]).sort((a,b)=>a[1].localeCompare(b[1])),flCnt=RevisionStore.getFlaggedCases().length;
return`<div class="clf"><label>Theory lens <select data-clf="l"><option value="">Any</option>${ths.map(([i,n])=>`<option value="${i}"${CLF.l==i?" selected":""}>${esc(n)}</option>`).join("")}</select></label><label>Method <select data-clf="m"><option value="">Any</option>${ms.map(([i,n])=>`<option value="${i}"${CLF.m==i?" selected":""}>${esc(n)}</option>`).join("")}</select></label><button class="sm-btn${CLF.flagged?" on":""}" data-clf-flagged aria-pressed="${!!CLF.flagged}">⚑ Flagged for Review (${flCnt})</button><a class="btn sm-btn${CMP.length>=2?" go":""}" href="#compare">Compare Cases${CMP.length?` (${CMP.length}/3)`:""} →</a><span class="sm mut">${D.cases.filter(c=>inDom(c)&&clfOk(c)).length} cases. ${D.cases.filter(c=>c.v=="checked").length} checked against their sources.</span></div>`};

Object.assign(views,{
cases(){
  const visN=D.cases.filter(c=>inDom(c)&&clfOk(c)).length;
  const activeBits=[DOM!="All"?(DL[DOM]||DOM):"",CLF.l?label(CLF.l):"",CLF.m?label(CLF.m):"",CLF.flagged?"Flagged":"",CMP.length?`Compare ${CMP.length}/3`:""].filter(Boolean);
  const flAcc=`<details class="nav-accordion" data-acc="cases"${NAV_ACC_OPEN.cases?" open":""}><summary class="nav-acc-sum"><span><b>Filters &amp; Compare</b>${activeBits.length?` <span class="mono sm">(${esc(activeBits.join(" · "))})</span>`:` <span class="mono sm">(${visN} cases)</span>`}</span><span class="nav-acc-btn">[ ▾ ]</span></summary><div class="nav-acc-body">${pills()}${clfBar()}</div></details>`;
  return`${flAcc}<div id="active-panel"><h1 style="font-size:clamp(28px,4vw,40px)">Case studies</h1><p class="mut">${D.cases.length} published inquiries across ${SORD.length} sectors, defence first. Each case is read through theory, linked to methods and terms, and has its own quiz. <a class="lk" href="#timeline">See them on the timeline</a>, <a class="lk" href="#compare">compare 2–3 side by side</a>, or study them in <a class="lk" href="#tracks">Study</a>.</p>${SORD.filter(s=>D.cases.some(c=>c.sector==s&&inDom(c)&&clfOk(c))).map(s=>`<h2 style="font-size:20px;margin:20px 0 10px;display:flex;align-items:center;gap:8px"><span style="width:12px;height:12px;border-radius:50%;background:${SC[s]}"></span>${esc(s)}</h2><div class="grid3">${D.cases.filter(c=>c.sector==s&&inDom(c)&&clfOk(c)).map(c=>{const fl=RevisionStore.isCaseFlagged(c.id),sel=CMP.includes(c.id);return`<div class="card tile case-card" style="border-top:4px solid ${SC[s]}"><a class="case-card-link" href="#${c.id}"><span class="pill">${esc(c.date)}</span>${c.live?' <span class="pill livep">● Live</span>':""}${c.v=="checked"?' <span class="pill okp">✓ Checked</span>':""}<h3>${esc(c.title)}</h3><p class="sm mut" style="margin:0">${esc(c.domain)}. ${c.lenses.map(l=>label(l[0])).join(", ")}</p></a><div class="case-card-actions"><button class="sm-btn flag-btn${fl?" on":""}" data-flag-case="${c.id}" aria-pressed="${fl}">${fl?"⚑ Flagged for Review":"⚐ Flag for Review"}</button><button class="sm-btn cmp-btn${sel?" on":""}" data-cmp-toggle="${c.id}" aria-pressed="${sel}" ${!sel&&CMP.length>=3?"disabled":""}>${sel?"✓ Comparing":"+ Compare"}</button></div></div>`}).join("")}</div>`).join("")||'<p class="mut">No cases match the current filters.</p>'}</div>`;
},
compare(){return`${typeof labsNavAccordion==="function"?labsNavAccordion("compare"):""}<div id="active-panel"><h1 style="font-size:clamp(28px,4vw,40px)">Labs</h1><h2 class="tl-subhead" style="font-size:22px;margin:8px 0 6px">Compare cases</h2><p class="mut" style="margin-top:0">Compare 2 or 3 published inquiries side by side across Bow-Tie barrier states, primary and counter theories, lifecycle failure stage, and management warning signs.</p>${renderCompareBar()}</div>`},
case(c){return`<div id="active-panel">${caseV3(c)}</div>`}
});
