/* Router, drawing, click handling, install prompt, offline cache and content loading. Loaded last. */
const supify=h=>h.replace(/10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,(m,x)=>"10<sup>"+x.split("").map(c=>UNSUP[c]).join("")+"</sup>");
const route=()=>{const h=location.hash.slice(1);if(ALL[h])return h;return views[h]&&!["term","theoryd","case"].includes(h)?h:"home"};
const smodal=document.getElementById("start-modal"),smodalDlg=document.getElementById("start-modal-dlg");
function navHtml(nk){return V.map(([v,l])=>`<a href="#${v}" class="${v==nk?"on":""}"${v==nk?' aria-current="page"':""}>${l}</a>`).join("")}
function renderStartModal(){
  if(!smodalDlg||!D||!D.cases)return;
  const examQ=Q.filter(q=>!q.gen).length,labsN=LABS.reduce((a,l)=>a+l.items.length,0),rc=RevisionStore.counts(),wq=rc.mcqs+rc.cases,isDisco=getUiMode()==="disco";
  const regQ=typeof RegsKnowledgeCheck!=="undefined"?RegsKnowledgeCheck.totalItemsAllPacks():0;
  const regIdx=typeof RegsKnowledgeCheck!=="undefined"?RegsKnowledgeCheck.totalIndexedRegsAllPacks():0;
  const incQ=typeof IncoseAsep!=="undefined"?IncoseAsep.totalQuestions():0;
  const incP=typeof IncoseAsep!=="undefined"?IncoseAsep.totalProcesses():0;
  const tickerText=`${D.cases.length} CASE STUDIES • ${examQ} EXAM QUESTIONS • ${labsN} PRACTICE LABS • ${incQ} INCOSE ASEP Qs (${incP} ISO 15288 PROCS) • ${regQ} REG CHECKS (${regIdx} DSA REGS)`;
  smodalDlg.innerHTML=`<div class="smodal-head"><span id="smodal-title" class="smodal-title">SAFETY_TRAINER // ${APP_VER} (${APP_DATE})</span><div class="smodal-acts"><button id="smodal-mode-btn" data-ui-mode class="hbtn mode-toggle${isDisco?" on":""}" aria-pressed="${isDisco}" title="Switch between Clean Mode and Disco Neon Mode">${isDisco?"[ DISCO ]":"[ CLEAN ]"}</button><button id="smodal-close" data-menu-close class="hbtn smodal-x" aria-label="Close menu">[ X ]</button></div></div>
  <div class="telemetry-ticker smodal-ticker" role="region" aria-label="Live application telemetry"><div class="ticker-track"><span class="ticker-item">${esc(tickerText)}</span><span class="ticker-item" aria-hidden="true">${esc(tickerText)}</span></div></div>
  <div class="smodal-grid" role="navigation" aria-label="Quick launch navigation">
    <button class="smodal-btn go" data-go-incose="home">INCOSE ASEP / ISO 15288 (100 Qs)</button>
    <button class="smodal-btn" data-go-incose="processes">ISO 15288 IPO Explorer (31 Procs)</button>
    <button class="smodal-btn" data-go-regs="regs_dlsr_2026">DSA Land / DLSR (v3.0 · 53 Regs)</button>
    <button class="smodal-btn" data-go-regs="regs_dmr_2027">DSA Maritime / DMR (2027 · 62 Regs)</button>
    <button class="smodal-btn" data-go-track="ethics" data-go-e="E5">Chartership &amp; Ethics (UK-SPEC E5)</button>
    <button class="smodal-btn" data-go-track="ram">Barriers &amp; RAM (Bow-Tie / RCM)</button>
    <button class="smodal-btn" data-labgo="area-14-bowtie-sandbox">Area 14: Bow-Tie Sandbox</button>
    <button class="smodal-btn" data-go-compare>Compare Cases Matrix</button>
    <button class="smodal-btn${wq?" rev-hot":""}" data-weak>Review Weak Areas${wq?` (${wq})`:""}</button>
    <button class="smodal-btn" data-go-track="sectors">Sectors &amp; Regulators</button>
    <button class="smodal-btn" data-go-track="hf">Human Factors (HFI / CRM)</button>
    <button class="smodal-btn" data-go-track="mgmt">Management &amp; Drift Briefs</button>
  </div>
  <div class="smodal-note"><b>What's New (${APP_VER}):</b> INCOSE ASEP/CSEP Master inside Quiz &amp; Exam (100-min mock exam, 31 ISO 15288 IPO processes, 50 SM-2 flashcards, 65 SE acronyms), plus DLSR v3.0 &amp; DMR 2027 Regs, Area 14 Bow-Tie Sandbox &amp; Clean / Disco Mode.</div>
  <div class="smodal-foot"><label class="smodal-chk"><input type="checkbox" id="smodal-nostart"${isStartModalHidden()?" checked":""}><span>Don't show on startup</span></label></div>`;
}
function openStartModal(){if(!smodal)return;renderStartModal();smodal.hidden=false;syncUiMode()}
function closeStartModal(){if(!smodal)return;smodal.hidden=true}
window.openStartModal=openStartModal;window.closeStartModal=closeStartModal;
function draw(){const r=route(),k=ALL[r]?.k,navk=k=="term"?"glossary":k=="theory"?"theory":k=="case"?"cases":r;
const nk=NAVOF[navk]||navk;nav.innerHTML=navHtml(nk);syncUiMode();document.getElementById("cpdb").classList.toggle("on",["progress","cpd","saved"].includes(r));statusDraw(r,k);
main.innerHTML=supify(k?views[k=="theory"?"theoryd":k](ALL[r].o):views[r]());retDraw(r);const hs=document.getElementById("hs");if(hs){const y=HSY==null?(hs.clientWidth<700?1900:1820):HSY;hs.scrollLeft=(y-1760)*PX;hs.addEventListener("scroll",()=>{HSY=hs.scrollLeft/PX+1760},{passive:true});let px=null,sl=0,mv=false;hs.addEventListener("pointerdown",e=>{if(e.pointerType!="mouse")return;px=e.clientX;sl=hs.scrollLeft;mv=false});hs.addEventListener("pointermove",e=>{if(px==null)return;const dx=e.clientX-px;if(Math.abs(dx)>5)mv=true;if(mv)hs.scrollLeft=sl-dx});["pointerup","pointerleave"].forEach(t=>hs.addEventListener(t,()=>{px=null}));hs.addEventListener("click",e=>{if(mv){e.stopPropagation();e.preventDefault();mv=false}},true);hs.addEventListener("keydown",e=>{if(e.key=="ArrowRight")hs.scrollLeft+=240;if(e.key=="ArrowLeft")hs.scrollLeft-=240})}
const gi=document.getElementById("gq");if(gi&&gq){gi.focus();gi.setSelectionRange(gq.length,gq.length)}nudgeSync(r,k)}
let LASTR="",_navLastHash="";
function scrollActivePanel(secId){
  const hh=(document.querySelector("header.top")?.offsetHeight||0)+12;
  const target=secId?document.getElementById(secId):(document.getElementById("active-panel")||main);
  if(secId&&target&&target.scrollIntoView){
    target.style.scrollMarginTop=hh+"px";
    target.scrollIntoView({behavior:"instant",block:"start"});
    return;
  }
  if(main&&main.scrollIntoView){
    main.style.scrollMarginTop=hh+"px";
    main.scrollIntoView({behavior:"instant",block:"start"});
  }
  window.scrollTo({top:0,behavior:"instant"});
}
function navigateTo(tab,targetId,opts={}){
  if(targetId&&typeof targetId==="object"){opts=targetId;targetId=null}
  closeStartModal();closeSheet();if(typeof palClose==="function")palClose();
  gway="plain";
  let h=targetId||tab||"home";
  if(h.startsWith("#"))h=h.slice(1);
  if(h=="drill"&&opts.mode=="lab"){h="tools";opts=Object.assign({},opts,{tlTab:"lab"})}
  if(opts.labId){h="tools";opts=Object.assign({},opts,{tlTab:"lab"})}
  if(h=="tools"&&opts.tlTab=="compare")h="compare";
  if(h=="drill"){
    if(opts.mode&&opts.mode!="lab"){mode=opts.mode;if(!opts.preserveTest){fc=null;cf=null;CZ=null;CMSG=""}}
    if(opts.calcType){mode="calc";CT=opts.calcType;CZ=null;CMSG=""}
    if(opts.incTab&&typeof IncoseAsep!=="undefined")IncoseAsep.setTab(opts.incTab);
    if(mode=="quiz"&&QZ)LAST_TEST="quiz";
    else if(mode=="exam"&&EX&&!EX.done)LAST_TEST="exam";
    else if(mode=="incose"&&typeof INC_STATE!=="undefined"&&INC_STATE.session&&!INC_STATE.session.done)LAST_TEST="incose";
  }else if(h=="tools"){
    if(opts.tlTab&&opts.tlTab!="compare")TLS.tab=opts.tlTab;
    if(opts.labId){TLS.tab="lab";if(!opts.preserveLab)labNew(opts.labId,opts.labIdx||0);else LAST_TEST="lab"}
    else if(TLS.tab=="lab"&&LB)LAST_TEST="lab";
  }else if(h=="tracks"){
    if(opts.trTab){TRS.tab=opts.trTab;TRS.e=opts.trE||"";TRS.open="";TRS.show=false}
  }else if(h=="regs"&&typeof RegsKnowledgeCheck!=="undefined"){
    if(opts.regPack)RegsKnowledgeCheck.setPack(opts.regPack);
    if(opts.regMode)RegsKnowledgeCheck.setMode(opts.regMode);
    if(opts.regSeries)RegsKnowledgeCheck.setSeries(opts.regSeries);
  }
  if(opts.collapse!==false){
    const accMap={drill:"quiz",tools:"labs",compare:"labs",tracks:"study",cases:"cases",theory:"theory",regs:"regs"};
    const k=ALL[h]?.k,accKey=k=="case"?"cases":k=="theory"?"theory":accMap[h];
    if(accKey&&accKey in NAV_ACC_OPEN)NAV_ACC_OPEN[accKey]=false;
  }
  if(h!=LASTR){CTAB=0;CEXP=false}
  LASTR=h;
  const targetHash="#"+h;
  if(location.hash!==targetHash){_navLastHash=targetHash;location.hash=h}
  draw();
  scrollActivePanel(opts.section||null);
}
window.navigateTo=navigateTo;
window.addEventListener("hashchange",()=>{
  if(_navLastHash&&location.hash===_navLastHash){_navLastHash="";return}
  _navLastHash="";
  closeStartModal();closeSheet();gway="plain";
  const r=route();if(r!=LASTR){CTAB=0;CEXP=false}LASTR=r;
  const accMap={drill:"quiz",tools:"labs",compare:"labs",tracks:"study",cases:"cases",theory:"theory",regs:"regs"};
  const k=ALL[r]?.k,accKey=k=="case"?"cases":k=="theory"?"theory":accMap[r];
  if(accKey&&accKey in NAV_ACC_OPEN)NAV_ACC_OPEN[accKey]=false;
  draw();
  scrollActivePanel(null);
});

const answer=(ok,xp,kd)=>{const d=S.days[today()]||{n:0,c:0};d.n++;if(ok){d.c++;S.xp+=xp}S.days[today()]=d;cpdQ(ok,kd);save()};
function click(e){
const b=e.target.closest("button,a");if(!b)return;const d=b.dataset;
if(b.hasAttribute("data-menu-open")){openStartModal();return}
if(b.hasAttribute("data-menu-close")){closeStartModal();return}
if(b.hasAttribute("data-ui-mode")){setUiMode(getUiMode()==="disco"?"clean":"disco");draw();if(smodal&&!smodal.hidden)renderStartModal();return}
if(b.closest("#start-modal"))closeStartModal();
if(d.returnTest){e.preventDefault();if(d.returnTest=="lab")navigateTo("tools",null,{tlTab:"lab",preserveLab:true});else if(d.returnTest=="incose")navigateTo("drill",null,{mode:"incose",incTab:"exam",preserveTest:true});else navigateTo("drill",null,{mode:d.returnTest,preserveTest:true});return}
if(d.retmode){e.preventDefault();navigateTo("drill",null,{mode:d.retmode,incTab:d.retmode=="incose"?"exam":undefined,preserveTest:true});return}
if(d.goTrack){navigateTo("tracks",null,{trTab:d.goTrack,trE:d.goE||""});return}
if(b.hasAttribute("data-go-compare")){if(CMP.length<2)CMP=["case-piper-alpha","case-buncefield"];navigateTo("compare");return}
if(d.tltab){if(d.tltab=="compare")navigateTo("compare");else navigateTo("tools",null,{tlTab:d.tltab});return}
if(d.labgo){navigateTo("tools",null,{labId:d.labgo,labIdx:0});return}
if(d.thGo!=null){navigateTo("theory",d.thGo||null);return}
if(d.goRegs!=null){navigateTo("regs",null,{regPack:d.goRegs||undefined,regMode:d.goRegsMode||undefined});return}
if(d.goIncose!=null){navigateTo("drill",null,{mode:"incose",incTab:d.goIncose||"home"});return}
if(d.incTab){IncoseAsep.setTab(d.incTab);draw();scrollActivePanel(null);return}
if(d.incStart){if(d.incStart=="mock")IncoseAsep.startSession({kind:"mock"});else if(d.incStart=="sprint25")IncoseAsep.startSession({kind:"practice",count:25,timedSec:25*60});else if(d.incStart=="missed")IncoseAsep.startSession({kind:"practice",missedOnly:true});else IncoseAsep.startSession({kind:"practice",count:10});draw();scrollActivePanel(null);return}
if(d.incCat){IncoseAsep.startSession({kind:"practice",category:d.incCat,count:10});draw();scrollActivePanel(null);return}
if(d.incQuizProc){IncoseAsep.startSession({kind:"practice",processId:d.incQuizProc});draw();scrollActivePanel(null);return}
if(d.incPick!=null){IncoseAsep.pickOption(+d.incPick);draw();return}
if(b.hasAttribute("data-inc-prev")){IncoseAsep.goQuestion((INC_STATE.session?.idx||0)-1);draw();scrollActivePanel(null);return}
if(b.hasAttribute("data-inc-next")){IncoseAsep.goQuestion((INC_STATE.session?.idx||0)+1);draw();scrollActivePanel(null);return}
if(d.incJump!=null){IncoseAsep.goQuestion(+d.incJump);if(INC_STATE.session)INC_STATE.session.paletteOpen=false;draw();scrollActivePanel(null);return}
if(b.hasAttribute("data-inc-flag")){IncoseAsep.toggleFlag();draw();return}
if(b.hasAttribute("data-inc-pause")){IncoseAsep.togglePause();draw();return}
if(b.hasAttribute("data-inc-palette")){if(INC_STATE.session)INC_STATE.session.paletteOpen=!INC_STATE.session.paletteOpen;draw();return}
if(d.incSubmit){IncoseAsep.requestSubmit(d.incSubmit=="force");draw();scrollActivePanel(null);return}
if(b.hasAttribute("data-inc-cancel-sub")){if(INC_STATE.session)INC_STATE.session.confirmSubmit=false;draw();return}
if(d.incRev){if(INC_STATE.session)INC_STATE.session.reviewFilter=d.incRev;draw();return}
if(d.incProc!=null){IncoseAsep.openProcess(d.incProc);draw();scrollActivePanel(d.incProc?"inc-proc-detail":null);return}
if(d.incPgroup){INC_STATE.procGroup=d.incPgroup;draw();return}
if(d.incBmProc){IncoseStore.toggleBm("bmProc",d.incBmProc);draw();return}
if(d.incFccat){INC_STATE.fcCat=d.incFccat;INC_STATE.fcId="";INC_STATE.fcFlipped=false;draw();return}
if(b.hasAttribute("data-inc-flip")){INC_STATE.fcFlipped=true;draw();return}
if(d.incSm2){IncoseAsep.rateFlashcard(d.incSm2);draw();return}
if(b.hasAttribute("data-inc-acr-bm")){INC_STATE.acrBmOnly=!INC_STATE.acrBmOnly;draw();return}
if(d.incBmAcr){IncoseStore.toggleBm("bmAcr",d.incBmAcr);draw();return}
if(b.hasAttribute("data-inc-reset")){IncoseAsep.resetAll();draw();return}
if(d.regPack){RegsKnowledgeCheck.setPack(d.regPack);draw();return}
if(d.regMode){RegsKnowledgeCheck.setMode(d.regMode);draw();return}
if(d.regSeries!=null){RegsKnowledgeCheck.setSeries(d.regSeries);draw();return}
if(d.regDrillSeries){REG_STATE.mode="scen";REG_STATE.weakOnly=false;RegsKnowledgeCheck.setSeries(d.regDrillSeries);draw();scrollActivePanel(null);return}
if(b.hasAttribute("data-reg-weak")){RegsKnowledgeCheck.toggleWeak(d.regWeak==="1"?true:undefined);draw();return}
if(d.regPick!=null){RegsKnowledgeCheck.pick(+d.regPick);draw();return}
if(b.hasAttribute("data-reg-next")){RegsKnowledgeCheck.next();draw();scrollActivePanel(null);return}
if(b.hasAttribute("data-reg-drawer")){RegsKnowledgeCheck.toggleDrawer();draw();return}
if(b.hasAttribute("data-reg-restart")){RegsKnowledgeCheck.buildDeck(false);draw();scrollActivePanel(null);return}
if(b.hasAttribute("data-reg-reset")){RegsKnowledgeCheck.resetActivePack();draw();return}
if(b.hasAttribute("data-rd")){const p=document.getElementById("rdp");const o=!p.classList.contains("open");p.classList.toggle("open",o);b.setAttribute("aria-expanded",o);if(o)rdDraw();return}
if(d.rfs!=null){S.rd.fs=+d.rfs;save();applyRd();rdDraw();return}if(d.rls!=null){S.rd.ls=+d.rls;save();applyRd();rdDraw();return}if(b.hasAttribute("data-rdx")){S.rd.dx=S.rd.dx?0:1;save();applyRd();rdDraw();return}if(b.hasAttribute("data-rdclose")){document.getElementById("rdp").classList.remove("open");return}
if(d.ct){CT=d.ct;CZ=null;CMSG="";draw();return}
if(b.hasAttribute("data-csub")&&CZ&&!CZ.r){const v=(document.getElementById("cin")||{}).value,ok=calcCheck(CZ.g,v);if(ok==null){CMSG="Type a number, such as 0.995, 99.5% or 2.4e-3.";draw();const i=document.getElementById("cin");i&&i.focus();return}calcDone(ok,v);return}
if(d.cch!=null&&CZ&&!CZ.r){calcDone(+d.cch==CZ.g.ci,"",+d.cch);return}
if(b.hasAttribute("data-cnext")){CZ=null;CMSG="";draw();const i=document.getElementById("cin");i&&i.focus();return}
if(d.mode2){if(d.mode2=="lab")navigateTo("tools",null,{tlTab:"lab",preserveLab:!!LB});else navigateTo("drill",null,{mode:d.mode2});return}
if(d.gosec){e.preventDefault();const tlTab=(typeof TL_SEC_TAB!=="undefined"&&TL_SEC_TAB[d.gosec])||"risk";navigateTo("tools",null,{tlTab,section:d.gosec});return}
if(d.labex){navigateTo("tools",null,{labId:d.labex,labIdx:0});return}
if(b.hasAttribute("data-labchk")){labCheck();return}if(b.hasAttribute("data-labnext")){labNew(LB.ex,LB.i+1);draw();const p=document.getElementById("active-panel");p&&p.scrollIntoView({behavior:"instant",block:"start"});return}
if(b.hasAttribute("data-exgo")){exStart();const p=document.getElementById("active-panel");p&&p.scrollIntoView({behavior:"instant",block:"start"});return}if(b.hasAttribute("data-exreset")){EX=null;draw();return}
if(d.exm!=null&&EX&&!EX.done){exAnswer(+d.exm);return}if(b.hasAttribute("data-exrev")){EX.rv=true;draw();return}if(d.exself!=null&&EX&&!EX.done){exAnswer(d.exself=="1"?0:1);return}if(b.hasAttribute("data-exend")){exFinish();window.scrollTo(0,0);return}
if(d.bm){S.bm[d.bm]=S.bm[d.bm]?0:1;if(!S.bm[d.bm])delete S.bm[d.bm];save();draw();return}
if(b.hasAttribute("data-bmquiz")){startQuiz(q=>q.r.some(r=>S.bm[r]),"My bookmarks");return}
if(d.speak){speak(d.speak);return}
if(d.cpdx){const ext={txt:"txt",md:"md",csv:"csv"}[d.cpdx],ty={txt:"text/plain",md:"text/markdown",csv:"text/csv"}[d.cpdx];dl("cpd-log."+ext,cpdExport(d.cpdx),ty+";charset=utf-8",t=>{CPDMSG=t;const m=document.getElementById("cpdmsg");if(m)m.textContent=t});return}
if(b.hasAttribute("data-cpdc")){const t=cpdExport("txt"),m=document.getElementById("cpdmsg");(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>{m&&(m.textContent="Copied.")},()=>{m&&(m.textContent="Copy was blocked by the browser. Use a download instead.")});return}
if(d.print){const el=document.getElementById(d.print);if(!el)return;document.body.classList.add("printing");el.classList.add("ptarget");const done=()=>{document.body.classList.remove("printing");el.classList.remove("ptarget");window.removeEventListener("afterprint",done)};window.addEventListener("afterprint",done);try{window.print()}catch(x){}setTimeout(done,1500);return}
if(b.id=="dlb"){dl("safety-progress.json",JSON.stringify(S,null,1),"application/json",t=>{const m=document.getElementById("msg");if(m)m.textContent=t=="Download started."||t=="Saved."?"Backup file saved. Keep it somewhere safe.":t});return}
if(b.hasAttribute("data-pal")){palOpen();return}
if(d.go!=null&&b.closest("#pal")){palGo(+d.go);return}
if(d.abbr){e.preventDefault();abbrSheet(d.abbr);return}
if(d.peek&&!b.closest(".sheet")&&!b.classList.contains("tile")){e.preventDefault();openSheet(d.peek);return}
if(d.close!=null){if(d.gm)gmod=d.gm;closeSheet();const href=b.getAttribute("href")||"";if(href.startsWith("#")&&href.length>1){e.preventDefault();navigateTo(href.slice(1));return}if(b.tagName=="BUTTON"||href==location.hash){e.preventDefault();draw()}return}
if(d.qref){closeSheet();startQuiz(q=>q.r.includes(d.qref),"On "+label(d.qref),d.qref);return}
if(d.drill){navigateTo("drill",null,{calcType:d.drill});return}
if(d.ctab!=null){CTAB=+d.ctab;CEXP=false;draw();const tb=document.querySelector(".ftabs");tb&&tb.getBoundingClientRect().top<0&&tb.scrollIntoView({behavior:"instant",block:"start"});return}
if(b.hasAttribute("data-cexp")){CEXP=!CEXP;draw();return}
if(b.hasAttribute("data-ndis")){nudgeStop();return}
if(d.th!=null){S.rd.th=+d.th;save();applyRd();rdDraw();return}
if(d.qtopic){closeSheet();const s=ST.find(x=>x[2]==d.qtopic);startQuiz(q=>q.t==d.qtopic,s[1]);return}
if(b.hasAttribute("data-quick")){startQuiz(()=>true,"Mixed round");return}
if(b.hasAttribute("data-scen")){startQuiz(q=>q.s,"Applied scenarios");return}
if(b.hasAttribute("data-weak")){const weakIds=new Set([...RevisionStore.getWeakMcqs(),...Object.keys(S.qbad||{})]),flagged=new Set(RevisionStore.getFlaggedCases());if(weakIds.size)startQuiz(q=>weakIds.has(q.id),"Review Weak Areas");else if(flagged.size)startQuiz(q=>q.r.some(r=>flagged.has(r)),"Review Weak Areas (Flagged Cases)");else startQuiz(()=>true,"Review Weak Areas");return}
if(d.flagCase){RevisionStore.toggleFlaggedCase(d.flagCase);draw();return}
if(b.hasAttribute("data-lab-weak")){const wl=RevisionStore.getWeakLabs();if(wl.length){const[lid,idx]=wl[0].split(":");navigateTo("tools",null,{labId:lid,labIdx:+idx||0})}return}
if(b.hasAttribute("data-reset-progress")){RevisionStore.resetAll();draw();const m=document.getElementById("msg");if(m)m.textContent="Progress and revision queue reset.";return}
if(b.hasAttribute("data-clf-flagged")){CLF.flagged=!CLF.flagged;draw();return}
if(d.cmpToggle){const i=CMP.indexOf(d.cmpToggle);if(i>=0)CMP.splice(i,1);else if(CMP.length<3)CMP.push(d.cmpToggle);draw();return}
if(d.cmpRemove){CMP=CMP.filter(x=>x!==d.cmpRemove);draw();return}
if(b.hasAttribute("data-cmp-clear")){CMP=[];draw();return}
if(d.cmpPreset){CMP=d.cmpPreset.split(",").filter(id=>ALL[id]&&ALL[id].k=="case").slice(0,3);navigateTo("compare",null,{section:"compare-matrix"});return}
if(b.hasAttribute("data-again")){const lab=QZ.lab,ret=QZ.ret,ids=new Set(QZ.l.map(x=>x.q.id));startQuiz(q=>ids.has(q.id),lab,ret);return}
if(b.hasAttribute("data-fc-go")){navigateTo("drill",null,{mode:"flash"});return}
if(d.stop){stopSheet(d.stop);return}
if(d.dom){DOM=d.dom;draw();return}
if(b.hasAttribute("data-exp")){S.exp=S.exp?0:1;save();draw();return}
if(b.hasAttribute("data-confgo")){navigateTo("drill",null,{mode:"conf"});return}
if(d.sec){const el=document.getElementById(d.sec);el&&el.scrollIntoView({behavior:"smooth",block:"start"});return}
if(d.tsec){tsec=d.tsec;draw();return}
if(d.hz){const hs=document.getElementById("hs");hs&&hs.scrollBy({left:+d.hz*hs.clientWidth*.8,behavior:"smooth"});return}
if(d.zoom){const hs=document.getElementById("hs");if(hs)HSY=(hs.scrollLeft+hs.clientWidth/2)/PX+1760;const Z=[14,20,30,44,64];PX=Z[Math.max(0,Math.min(Z.length-1,Z.indexOf(PX)+(+d.zoom)))];draw();const h2=document.getElementById("hs");if(h2&&HSY!=null){h2.scrollLeft=(HSY-1760)*PX-h2.clientWidth/2}return}
if(b.hasAttribute("data-hzshow")){HZH=!HZH;draw();return}
if(b.hasAttribute("data-hzd")){HZD=!HZD;draw();return}
if(d.hl){HL[d.hl]=HL[d.hl]?0:1;draw();return}
if(d.first!=null){const f=ER.firsts[+d.first];sheetc.innerHTML=`<div class="kick">First</div><h2 style="font-size:28px;margin:6px 0 8px">${f.y}</h2><p class="big" style="margin-top:0">${esc(f.t)}</p><div class="seg"><button data-close>Close</button></div>`;sheet.classList.add("open");return}
if(d.era){const hs=document.getElementById("hs");hs&&hs.scrollTo({left:(+d.era-1760)*PX-20,behavior:"smooth"});return}
if(d.msi!=null){const m=D.ms[+d.msi];sheetc.innerHTML=`<div class="kick">${esc(MLAB(m))}</div><h2 style="font-size:28px;margin:6px 0 8px">${m.y}</h2><p class="big" style="margin-top:0">${L(m.t)}</p><div class="seg"><button data-close>Close</button></div>`;sheet.classList.add("open");return}
if(d.tk){TK[d.tk]=TK[d.tk]?0:1;ukOnly=0;draw();return}
if(b.hasAttribute("data-uk")){ukOnly=ukOnly?0:1;if(ukOnly){TK={acc:0,law:1,rep:0,the:0};tsec="All"}else TK={acc:1,law:1,rep:1,the:1};draw();return}
if(d.jump){if(tsec!="All"&&ALL[d.jump].o.sector!=tsec){tsec="All";draw()}const el=document.getElementById("tl-"+d.jump);if(el){el.scrollIntoView({behavior:window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth",block:"center"});el.animate&&el.animate([{background:"var(--accs)"},{background:"transparent"}],{duration:1500})}return}
if(d.way){gway=d.way;draw();return}
if(d.gmod){gmod=d.gmod;draw();return}
if(d.mode){navigateTo("drill",null,{mode:d.mode});return}
if(d.m!=null&&QZ&&QZ.p[QZ.k]==null){const q=QZ.l[QZ.k].q,ok=d.m=="0";QZ.p[QZ.k]=+d.m;LAST_TEST="quiz";if(ok){S.qok[q.id]=1;delete S.qbad[q.id];RevisionStore.removeWeakMcq(q.id)}else{S.qbad[q.id]=1;RevisionStore.addWeakMcq(q.id)}answer(ok,10);draw();return}
if(b.hasAttribute("data-qnext")){QZ.k++;draw();const p=document.getElementById("active-panel");p&&p.scrollIntoView({behavior:"instant",block:"start"});return}
if(b.hasAttribute("data-show")){shown=true;draw();return}
if(d.fc!=null){const n=S.box[fc.k]||1;S.box[fc.k]=d.fc=="1"?Math.min(5,n+1):1;if(d.fc=="1")S.xp+=2;save();fc=null;draw();return}
if(d.cf!=null&&cfa==null){cfa=+d.cf;answer(cfa==1,5);draw();return}
if(b.hasAttribute("data-cfn")){cf=null;draw();return}
if(d.cell){const[i,j]=d.cell.split(",");S.lk=+i;S.sv=+j;save();draw();return}
if(d.ph!=null){S.ph=+d.ph;save();draw();return}
const msg=document.getElementById("msg");
if(b.id=="cp"){navigator.clipboard.writeText(JSON.stringify(S)).then(()=>msg.textContent="Backup copied.",()=>{document.getElementById("bk").select();msg.textContent="Copy was blocked. The text is selected, so copy it by hand."})}
if(b.id=="ld"){try{const v=JSON.parse(document.getElementById("bk").value);if(typeof v!="object"||!v.qok)throw 0;S=Object.assign(S,v);save();draw();document.getElementById("msg").textContent="Backup loaded."}catch(x){msg.textContent="That text is not a valid backup."}}
if(b.id=="rs"){if(b.dataset.sure){RevisionStore.resetAll();draw()}else{b.dataset.sure=1;b.textContent="Tap again to confirm reset"}}
if(b.tagName=="A"&&!b.hasAttribute("target")){const href=b.getAttribute("href")||"";if(href.startsWith("#")&&href.length>1){e.preventDefault();navigateTo(href.slice(1));return}}}
document.addEventListener("click",click);
document.addEventListener("toggle",e=>{const el=e.target;if(el&&el.matches&&el.matches("details.nav-accordion[data-acc]"))NAV_ACC_OPEN[el.dataset.acc]=el.open},true);
main.addEventListener("change",e=>{const t=e.target;if(t.dataset.labsel!=null&&LB){const j=t.dataset.labsel;LB.sel[j]=labOf(LB.ex).kind=="sort"?t.value:(t.value===""?"":+t.value);LAST_TEST="lab";const n=Object.values(LB.sel).filter(v=>v!==""&&v!=null).length,bt=main.querySelector("[data-labchk]");if(bt)bt.disabled=n<labCount();return}
if(t.id=="exo"){EXO=t.checked;return}
if(t.dataset.clf){CLF[t.dataset.clf]=t.value;draw();return}
if(t.dataset.cmpSlot!=null){const i=+t.dataset.cmpSlot,v=t.value,next=[CMP[0]||"",CMP[1]||"",CMP[2]||""];next[i]=v;CMP=[...new Set(next.filter(Boolean))].slice(0,3);draw();return}
if(t.id=="ulb"&&t.files&&t.files[0]){const r=new FileReader();r.onload=()=>{const msg=document.getElementById("msg");try{const v=JSON.parse(r.result);if(typeof v!="object"||!v.qok)throw 0;S=Object.assign(S,v);save();applyRd();draw();const m2=document.getElementById("msg");if(m2)m2.textContent="Backup restored from file."}catch(x){if(msg)msg.textContent="That file is not a valid backup."}};r.readAsText(t.files[0])}});
main.addEventListener("keydown",e=>{if(e.key=="Enter"&&e.target.id=="cin"){e.preventDefault();const b=main.querySelector("[data-csub]");b&&b.click()}});
document.getElementById("pal").addEventListener("click",e=>{if(e.target.id=="pal")palClose()});
document.getElementById("palq").addEventListener("input",e=>palRun(e.target.value));
document.getElementById("palq").addEventListener("keydown",e=>{if(e.key=="ArrowDown"){PSEL=Math.min(PRES.length-1,PSEL+1);palDraw();e.preventDefault()}else if(e.key=="ArrowUp"){PSEL=Math.max(0,PSEL-1);palDraw();e.preventDefault()}else if(e.key=="Enter"){palGo(PSEL);e.preventDefault()}else if(e.key=="Escape")palClose()});
document.addEventListener("keydown",e=>{const t=e.target,typing=t&&(t.tagName=="INPUT"||t.tagName=="TEXTAREA");if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=="k"){e.preventDefault();palOpen()}else if(e.key=="/"&&!typing){e.preventDefault();palOpen()}});
sheet.addEventListener("click",e=>{if(e.target==sheet)closeSheet()});
if(smodal){smodal.addEventListener("click",e=>{if(e.target==smodal)closeStartModal()});smodal.addEventListener("change",e=>{if(e.target&&e.target.id=="smodal-nostart")setStartModalHidden(e.target.checked)})}
document.addEventListener("keydown",e=>{if(e.key=="Escape"){closeSheet();closeStartModal()}});
main.addEventListener("input",e=>{const t=e.target;if(t.dataset.pnote!=null){const k=t.dataset.pnote,v=t.value;if(v.trim())S.pn[k]=v;else delete S.pn[k];save()}if(t.dataset.refl){cpdDay();(S.cpd[t.dataset.refl]||{}).r=t.value;save()}if(t.id=="gq"){gq=t.value;draw()}if(t.id=="reg-idx-q"&&typeof REG_STATE!=="undefined"){REG_STATE.query=t.value;draw();const ri=document.getElementById("reg-idx-q");if(ri){ri.focus();ri.setSelectionRange(REG_STATE.query.length,REG_STATE.query.length)}}if(t.id=="inc-proc-q"&&typeof INC_STATE!=="undefined"){INC_STATE.procQuery=t.value;draw();const pi=document.getElementById("inc-proc-q");if(pi){pi.focus();pi.setSelectionRange(INC_STATE.procQuery.length,INC_STATE.procQuery.length)}}if(t.id=="inc-acr-q"&&typeof INC_STATE!=="undefined"){INC_STATE.acrQuery=t.value;draw();const ai=document.getElementById("inc-acr-q");if(ai){ai.focus();ai.setSelectionRange(INC_STATE.acrQuery.length,INC_STATE.acrQuery.length)}}if(t.dataset.note){S.notes[t.dataset.note]=t.value;save()}});

let dp=null;const ib=document.getElementById("inst");window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();dp=e;ib.hidden=false});ib.addEventListener("click",async()=>{if(!dp)return;dp.prompt();try{await dp.userChoice}catch(x){}dp=null;ib.hidden=true});window.addEventListener("appinstalled",()=>{ib.hidden=true});
try{if("serviceWorker" in navigator&&(location.protocol=="https:"||location.hostname=="localhost"))navigator.serviceWorker.register("sw.js").catch(()=>{})}catch(e){}
/* Content files. cases.json and q-cases.json are built from data/cases/ by tools/build.py. */
const DATA=["terms","law-terms","terms3","terms4","theories","cases","milestones","acronyms","eras","abbr","refs","q1","q2","q3","q4","q5","q6","q7","q8","q9","q-cases","labs","tracks"];
const REG_PACK_FILES=["regs_dmr_2027","regs_dlsr_2026"];
const EXTRA_PACKS=["incose_asep_v5"];
Promise.all([...DATA,...REG_PACK_FILES,...EXTRA_PACKS].map(f=>fetch("data/"+f+".json").then(r=>{if(!r.ok)throw new Error(f);return r.json()}))).then(arr=>{const allFiles=[...DATA,...REG_PACK_FILES,...EXTRA_PACKS],g=Object.fromEntries(allFiles.map((f,i)=>[f,arr[i]]));ACR=g.acronyms;LABS=g.labs;TR=g.tracks;ER=g.eras;AB=g.abbr;RF=g.refs;const terms=g.terms.concat(g["law-terms"],g.terms3,g.terms4),theories=g.theories,ms=g.milestones;
const cases=g.cases.sort((a,b)=>(a.d||"").localeCompare(b.d||""));D={terms,theories,cases,ms};terms.forEach(o=>ALL[o.id]={k:"term",o});theories.forEach(o=>ALL[o.id]={k:"theory",o});cases.forEach(o=>ALL[o.id]={k:"case",o});
if(typeof RegsKnowledgeCheck!=="undefined")RegsKnowledgeCheck.init(REG_PACK_FILES.map(f=>g[f]));
if(typeof IncoseAsep!=="undefined")IncoseAsep.init(g.incose_asep_v5);
buildLinks();buildQ(DATA.filter(f=>/^q/.test(f)).flatMap(f=>g[f]));buildIdx();draw();if(!isStartModalHidden()&&(!location.hash||location.hash=="#home"))openStartModal()}).catch(err=>{main.innerHTML=`<div class="card"><h2>Could not load the content</h2><p class="mut">${esc(err.message)} did not load. Refresh to try again.</p></div>`});
