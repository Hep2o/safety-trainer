/* Quiz and Exam page: 7 drill modes (quiz rounds, flashcards, acronyms, confusion pairs, calculations, mock exam, INCOSE ASEP). Practice Labs live under Labs. */
const DRILL_MODES=[["quiz","Quiz"],["flash","Flashcards"],["acr","Acronyms"],["conf","Confusion pairs"],["calc","Calculations"],["exam","Mock exam"],["incose","INCOSE ASEP"]];
Object.assign(views,{
drill(){
  if(mode=="lab")mode="quiz";
  const curLabel=(DRILL_MODES.find(([k])=>k==mode)||DRILL_MODES[0])[1];
  const acc=`<details class="nav-accordion" data-acc="quiz"${NAV_ACC_OPEN.quiz?" open":""}><summary class="nav-acc-sum"><span>Mode: <b>${esc(curLabel)}</b></span><span class="nav-acc-btn">[ Change ▾ ]</span></summary><div class="nav-acc-body"><div class="seg" style="margin:0">${DRILL_MODES.map(([k,l])=>`<button data-mode="${k}" class="${k==mode?"on":""}">${l}</button>`).join("")}</div></div></details>`;
  let body="";
  if(mode=="flash"||mode=="acr")body=flashV()+(mode=="acr"?`<p class="sm mut">${acrCards().length} acronym cards, both ways round.</p>`:"");
  else if(mode=="conf")body=confV();
  else if(mode=="calc")body=calcV();
  else if(mode=="exam")body=examV();
  else if(mode=="incose")body=typeof IncoseAsep!=="undefined"?IncoseAsep.render():`<div class="card"><p class="mut">Loading INCOSE ASEP…</p></div>`;
  else if(!QZ){
    const rc=RevisionStore.counts(),wq=rc.mcqs+rc.cases;
    body=`<div class="card"><h2 style="font-size:24px">Start a round</h2><p class="mut">10 questions per round. Unseen and missed questions come first.</p>${rc.total?`<p class="sm" id="rev-queue-status"><b>Revision queue:</b> ${rc.mcqs} missed MCQ${rc.mcqs==1?"":"s"} · ${rc.labs} missed lab row${rc.labs==1?"":"s"} · ${rc.cases} flagged case${rc.cases==1?"":"s"}</p>`:""}<div class="seg"><button class="go" data-quick>Mixed</button><button data-scen>Applied scenarios</button><button data-weak class="${wq?"rev-hot":""}">Review Weak Areas${wq?` (${wq})`:""}</button><button data-mode="incose">INCOSE ASEP / ISO 15288 (100 Qs)</button>${ST.map(s=>`<button data-qtopic="${s[2]}">${s[1]}</button>`).join("")}</div></div>`;
  }else if(QZ.k>=QZ.l.length){
    const sc=QZ.p.filter(p=>p==0).length,wr=QZ.l.filter((_,n)=>QZ.p[n]!=0),rc=RevisionStore.counts(),wq=rc.mcqs+rc.cases;
    body=`<div class="card"><div class="kick">${esc(QZ.lab)}</div><div class="read" style="margin-top:6px">${sc} of ${QZ.l.length}</div><p class="big">${sc/QZ.l.length>=.9?"Gate standard. 90 percent or better.":"Keep going. The gate is 90 percent."} Plus ${S.xp-QZ.xp0} XP.</p>
${wr.length?`<div class="sec"><h2>Review what you missed</h2>${wr.map(w=>`<div class="lens"><b>${esc(w.q.q)}</b><br>${esc(w.q.o[0])}. <span class="mut">${L(w.q.x)}</span><div style="margin-top:6px">${w.q.r.map(chip).join("")}</div></div>`).join("")}</div>`:""}<div class="seg">${QZ.ret?`<a class="btn go" href="#${QZ.ret}">← Return to ${esc(label(QZ.ret))}</a>`:""}<button class="${QZ.ret?"":"go"}" data-again>Same again</button><button data-quick>Mixed round</button><button data-weak>Review Weak Areas${wq?` (${wq})`:""}</button></div></div>`;
  }else{
    const it=QZ.l[QZ.k],q=it.q,pk=QZ.p[QZ.k],refs=q.r.filter(id=>ALL[id]),hc=qCtx(q);
    body=`<div class="card qcard"><div class="kick">${esc(QZ.lab)} // ${esc(q.t)} // Q ${QZ.k+1}/${QZ.l.length}</div><div class="bar" style="margin-top:8px"><i style="width:${100*QZ.k/QZ.l.length}%"></i></div><p class="big">${esc(q.q)}</p>
${pk==null?refresh(q):""}<div class="opts">${it.o.map((o,i)=>`<button data-m="${o}" class="${pk!=null?(o==0?"good":o==pk?"no":""):""}"><span class="key">${i+1}</span><span>${esc(q.o[o])}</span></button>`).join("")}</div>
${pk!=null?`<div class="verdict ${pk==0?"ok":"bad"}" role="status"><b>${pk==0?"CORRECT":"INCORRECT"}</b><span>${pk==0?"+10 XP":"Correct answer marked in green"}</span></div><p style="margin-top:12px">${L(q.x)}</p><div class="actrow">${refs.map(id=>`<a class="apill k-${kind(id)}" href="#${id}">→ Open ${KN[kind(id)]}: ${esc(label(id))}</a>`).join("")}<button class="go" data-qnext>→ ${QZ.k+1<QZ.l.length?"Next question":"See results"} <span class="key">Enter</span></button></div>`:""}
<p class="khelp">1–4 PICK · ENTER NEXT${hc?` · C OPEN ${KN[kind(hc)].toUpperCase()}`:""}</p></div>`;
  }
  return`${acc}<div id="active-panel">${body}</div>`;
}
});
