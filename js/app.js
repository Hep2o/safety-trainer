/* Router, drawing, click handling, install prompt, offline cache and content loading. Loaded last. */
const supify=h=>h.replace(/10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,(m,x)=>"10<sup>"+x.split("").map(c=>UNSUP[c]).join("")+"</sup>");
const route=()=>{const h=location.hash.slice(1);if(ALL[h])return h;return views[h]&&!["term","theoryd","case"].includes(h)?h:"home"};
const NAV_TRACKS=[["ethics","Chartership & Ethics (UK-SPEC E)",""],["ethics","Ethics Focus: UK-SPEC E5","E5"],["sectors","Sectors",""],["hf","Human Factors",""],["ram","Barriers & RAM Explorer",""],["life","Lifecycle Assurance",""],["mgmt","Management & Exec Briefs",""]];
function closeNavMenus(){document.querySelectorAll(".nav-dd.open").forEach(el=>{el.classList.remove("open");const a=el.querySelector(".nav-dd-a");a&&a.setAttribute("aria-expanded","false")})}
function navHtml(nk){
  const item=([v,l])=>{
    const on=v==nk;
    if(v=="tracks"){
      return`<div class="nav-dd"><a href="#tracks" class="nav-dd-a${on?" on":""}" aria-haspopup="menu" aria-expanded="false"${on?' aria-current="page"':""}>Study Tracks <span class="caret" aria-hidden="true">▾</span></a><div class="nav-dd-menu" role="menu" aria-label="Study Tracks"><a role="menuitem" href="#tracks">All Study Tracks</a>${NAV_TRACKS.map(([t,lbl,e])=>`<button role="menuitem" data-go-track="${t}"${e?` data-go-e="${e}"`:""}>${esc(lbl)}</button>`).join("")}</div></div>`;
    }
    if(v=="tools"){
      return`<div class="nav-dd nav-dd-r"><a href="#tools" class="nav-dd-a${on?" on":""}" aria-haspopup="menu" aria-expanded="false"${on?' aria-current="page"':""}>Tools<span class="nx">&nbsp;&amp; Labs</span> <span class="caret" aria-hidden="true">▾</span></a><div class="nav-dd-menu" role="menu" aria-label="Tools and Labs"><a role="menuitem" href="#tools">Tools &amp; Cheat Sheets</a><button role="menuitem" data-mode2="lab">Practice Lab (14 Areas)</button><button role="menuitem" data-labgo="area-14-bowtie-sandbox">Area 14: Bow-Tie Sandbox</button><button role="menuitem" data-go-compare>Compare Cases Matrix</button><button role="menuitem" data-mode2="calc">Calculations Drill</button><button role="menuitem" data-mode2="exam">Mock Exam</button><a role="menuitem" href="#timeline">Historical Timeline</a></div></div>`;
    }
    return`<a href="#${v}" class="${on?"on":""}"${on?' aria-current="page"':""}>${l}</a>`;
  };
  return V.map(item).join("");
}
function draw(){const r=route(),k=ALL[r]?.k,navk=k=="term"?"glossary":k=="theory"?"theory":k=="case"?"cases":r;
const nk=NAVOF[navk]||navk;nav.innerHTML=navHtml(nk);syncUiMode();document.getElementById("cpdb").classList.toggle("on",["progress","cpd","saved"].includes(r));statusDraw(r,k);
main.innerHTML=supify(k?views[k=="theory"?"theoryd":k](ALL[r].o):views[r]());retDraw(r);const hs=document.getElementById("hs");if(hs){const y=HSY==null?(hs.clientWidth<700?1900:1820):HSY;hs.scrollLeft=(y-1760)*PX;hs.addEventListener("scroll",()=>{HSY=hs.scrollLeft/PX+1760},{passive:true});let px=null,sl=0,mv=false;hs.addEventListener("pointerdown",e=>{if(e.pointerType!="mouse")return;px=e.clientX;sl=hs.scrollLeft;mv=false});hs.addEventListener("pointermove",e=>{if(px==null)return;const dx=e.clientX-px;if(Math.abs(dx)>5)mv=true;if(mv)hs.scrollLeft=sl-dx});["pointerup","pointerleave"].forEach(t=>hs.addEventListener(t,()=>{px=null}));hs.addEventListener("click",e=>{if(mv){e.stopPropagation();e.preventDefault();mv=false}},true);hs.addEventListener("keydown",e=>{if(e.key=="ArrowRight")hs.scrollLeft+=240;if(e.key=="ArrowLeft")hs.scrollLeft-=240})}
const gi=document.getElementById("gq");if(gi&&gq){gi.focus();gi.setSelectionRange(gq.length,gq.length)}nudgeSync(r,k)}
let LASTR="";window.addEventListener("hashchange",()=>{closeNavMenus();closeSheet();gway="plain";const r=route();if(r!=LASTR){CTAB=0;CEXP=false}LASTR=r;draw();window.scrollTo(0,0)});

const answer=(ok,xp,kd)=>{const d=S.days[today()]||{n:0,c:0};d.n++;if(ok){d.c++;S.xp+=xp}S.days[today()]=d;cpdQ(ok,kd);save()};
function click(e){
if(!e.target.closest(".nav-dd"))closeNavMenus();
const b=e.target.closest("button,a");if(!b)return;const d=b.dataset;
if(b.classList.contains("nav-dd-a")){
  const dd=b.closest(".nav-dd"),isNarrow=window.matchMedia("(max-width:760px),(hover:none)").matches;
  if(isNarrow&&dd){
    e.preventDefault();
    const wasOpen=dd.classList.contains("open");
    closeNavMenus();
    if(!wasOpen){dd.classList.add("open");b.setAttribute("aria-expanded","true")}
    return;
  }
  closeNavMenus();return;
}
if(b.closest(".nav-dd-menu")){closeNavMenus();b.blur&&b.blur()}
if(b.hasAttribute("data-ui-mode")){setUiMode(getUiMode()==="disco"?"clean":"disco");draw();return}
if(d.goTrack){TRS.tab=d.goTrack;TRS.e=d.goE||"";TRS.open="";TRS.show=false;if(location.hash=="#tracks")draw();else location.hash="tracks";window.scrollTo(0,0);return}
if(b.hasAttribute("data-go-compare")){if(CMP.length<2)CMP=["case-piper-alpha","case-buncefield"];if(location.hash=="#cases")draw();else location.hash="cases";setTimeout(()=>{const m=document.getElementById("compare-matrix")||document.querySelector(".cmp-bar");m&&m.scrollIntoView({block:"start"})},60);return}
if(d.retmode){mode=d.retmode;if(location.hash=="#drill"){e.preventDefault();draw();window.scrollTo(0,0)}return}
if(b.hasAttribute("data-rd")){const p=document.getElementById("rdp");const o=!p.classList.contains("open");p.classList.toggle("open",o);b.setAttribute("aria-expanded",o);if(o)rdDraw();return}
if(d.rfs!=null){S.rd.fs=+d.rfs;save();applyRd();rdDraw();return}if(d.rls!=null){S.rd.ls=+d.rls;save();applyRd();rdDraw();return}if(b.hasAttribute("data-rdx")){S.rd.dx=S.rd.dx?0:1;save();applyRd();rdDraw();return}if(b.hasAttribute("data-rdclose")){document.getElementById("rdp").classList.remove("open");return}
if(d.ct){CT=d.ct;CZ=null;CMSG="";draw();return}
if(b.hasAttribute("data-csub")&&CZ&&!CZ.r){const v=(document.getElementById("cin")||{}).value,ok=calcCheck(CZ.g,v);if(ok==null){CMSG="Type a number, such as 0.995, 99.5% or 2.4e-3.";draw();const i=document.getElementById("cin");i&&i.focus();return}calcDone(ok,v);return}
if(d.cch!=null&&CZ&&!CZ.r){calcDone(+d.cch==CZ.g.ci,"",+d.cch);return}
if(b.hasAttribute("data-cnext")){CZ=null;CMSG="";draw();const i=document.getElementById("cin");i&&i.focus();return}
if(d.mode2){mode=d.mode2;CZ=null;closeSheet();if(location.hash=="#drill")draw();else location.hash="drill";return}
if(d.gosec){e.preventDefault();const f=()=>{const el=document.getElementById(d.gosec);el&&el.scrollIntoView({block:"start"})};if(location.hash!="#tools"){location.hash="tools";setTimeout(f,80)}else f();return}
if(d.labex){labNew(d.labex,0);draw();return}
if(b.hasAttribute("data-labchk")){labCheck();return}if(b.hasAttribute("data-labnext")){labNew(LB.ex,LB.i+1);draw();window.scrollTo(0,0);return}
if(b.hasAttribute("data-exgo")){exStart();window.scrollTo(0,0);return}if(b.hasAttribute("data-exreset")){EX=null;draw();return}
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
if(d.close!=null){if(d.gm)gmod=d.gm;closeSheet();if(b.tagName=="BUTTON"||b.getAttribute("href")==location.hash){e.preventDefault();draw()}return}
if(d.qref){closeSheet();startQuiz(q=>q.r.includes(d.qref),"On "+label(d.qref),d.qref);return}
if(d.drill){mode="calc";CT=d.drill;CZ=null;CMSG="";closeSheet();if(location.hash=="#drill")draw();else location.hash="drill";return}
if(d.ctab!=null){CTAB=+d.ctab;CEXP=false;draw();const tb=document.querySelector(".ftabs");tb&&tb.getBoundingClientRect().top<0&&tb.scrollIntoView({block:"start"});return}
if(b.hasAttribute("data-cexp")){CEXP=!CEXP;draw();return}
if(b.hasAttribute("data-ndis")){nudgeStop();return}
if(d.th!=null){S.rd.th=+d.th;save();applyRd();rdDraw();return}
if(d.qtopic){closeSheet();const s=ST.find(x=>x[2]==d.qtopic);startQuiz(q=>q.t==d.qtopic,s[1]);return}
if(b.hasAttribute("data-quick")){startQuiz(()=>true,"Mixed round");return}
if(b.hasAttribute("data-scen")){startQuiz(q=>q.s,"Applied scenarios");return}
if(b.hasAttribute("data-weak")){const weakIds=new Set([...RevisionStore.getWeakMcqs(),...Object.keys(S.qbad||{})]),flagged=new Set(RevisionStore.getFlaggedCases());if(weakIds.size)startQuiz(q=>weakIds.has(q.id),"Review Weak Areas");else if(flagged.size)startQuiz(q=>q.r.some(r=>flagged.has(r)),"Review Weak Areas (Flagged Cases)");else startQuiz(()=>true,"Review Weak Areas");return}
if(d.flagCase){RevisionStore.toggleFlaggedCase(d.flagCase);draw();return}
if(b.hasAttribute("data-lab-weak")){const wl=RevisionStore.getWeakLabs();if(wl.length){const[lid,idx]=wl[0].split(":");labNew(lid,+idx||0);mode="lab";if(location.hash=="#drill")draw();else location.hash="drill"}return}
if(b.hasAttribute("data-reset-progress")){RevisionStore.resetAll();draw();const m=document.getElementById("msg");if(m)m.textContent="Progress and revision queue reset.";return}
if(b.hasAttribute("data-clf-flagged")){CLF.flagged=!CLF.flagged;draw();return}
if(d.cmpToggle){const i=CMP.indexOf(d.cmpToggle);if(i>=0)CMP.splice(i,1);else if(CMP.length<3)CMP.push(d.cmpToggle);draw();return}
if(d.cmpRemove){CMP=CMP.filter(x=>x!==d.cmpRemove);draw();return}
if(b.hasAttribute("data-cmp-clear")){CMP=[];draw();return}
if(d.cmpPreset){CMP=d.cmpPreset.split(",").filter(id=>ALL[id]&&ALL[id].k=="case").slice(0,3);draw();const m=document.getElementById("compare-matrix");if(m)m.scrollIntoView({block:"start"});return}
if(b.hasAttribute("data-again")){const lab=QZ.lab,ret=QZ.ret,ids=new Set(QZ.l.map(x=>x.q.id));startQuiz(q=>ids.has(q.id),lab,ret);return}
if(b.hasAttribute("data-fc-go")){mode="flash";fc=null;location.hash="drill";return}
if(d.stop){stopSheet(d.stop);return}
if(d.dom){DOM=d.dom;draw();return}
if(b.hasAttribute("data-exp")){S.exp=S.exp?0:1;save();draw();return}
if(b.hasAttribute("data-confgo")){mode="conf";cf=null;location.hash="drill";return}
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
if(d.mode){mode=d.mode;fc=null;cf=null;draw();return}
if(d.m!=null&&QZ&&QZ.p[QZ.k]==null){const q=QZ.l[QZ.k].q,ok=d.m=="0";QZ.p[QZ.k]=+d.m;if(ok){S.qok[q.id]=1;delete S.qbad[q.id];RevisionStore.removeWeakMcq(q.id)}else{S.qbad[q.id]=1;RevisionStore.addWeakMcq(q.id)}answer(ok,10);draw();return}
if(b.hasAttribute("data-qnext")){QZ.k++;draw();window.scrollTo(0,0);return}
if(b.hasAttribute("data-show")){shown=true;draw();return}
if(d.fc!=null){const n=S.box[fc.k]||1;S.box[fc.k]=d.fc=="1"?Math.min(5,n+1):1;if(d.fc=="1")S.xp+=2;save();fc=null;draw();return}
if(d.cf!=null&&cfa==null){cfa=+d.cf;answer(cfa==1,5);draw();return}
if(b.hasAttribute("data-cfn")){cf=null;draw();return}
if(d.cell){const[i,j]=d.cell.split(",");S.lk=+i;S.sv=+j;save();draw();return}
if(d.ph!=null){S.ph=+d.ph;save();draw();return}
const msg=document.getElementById("msg");
if(b.id=="cp"){navigator.clipboard.writeText(JSON.stringify(S)).then(()=>msg.textContent="Backup copied.",()=>{document.getElementById("bk").select();msg.textContent="Copy was blocked. The text is selected, so copy it by hand."})}
if(b.id=="ld"){try{const v=JSON.parse(document.getElementById("bk").value);if(typeof v!="object"||!v.qok)throw 0;S=Object.assign(S,v);save();draw();document.getElementById("msg").textContent="Backup loaded."}catch(x){msg.textContent="That text is not a valid backup."}}
if(b.id=="rs"){if(b.dataset.sure){RevisionStore.resetAll();draw()}else{b.dataset.sure=1;b.textContent="Tap again to confirm reset"}}}
document.addEventListener("click",click);
main.addEventListener("change",e=>{const t=e.target;if(t.dataset.labsel!=null&&LB){const j=t.dataset.labsel;LB.sel[j]=labOf(LB.ex).kind=="sort"?t.value:(t.value===""?"":+t.value);const n=Object.values(LB.sel).filter(v=>v!==""&&v!=null).length,bt=main.querySelector("[data-labchk]");if(bt)bt.disabled=n<labCount();return}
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
document.addEventListener("keydown",e=>{if(e.key=="Escape"){closeSheet();closeNavMenus()}});
main.addEventListener("input",e=>{const t=e.target;if(t.dataset.pnote!=null){const k=t.dataset.pnote,v=t.value;if(v.trim())S.pn[k]=v;else delete S.pn[k];save()}if(t.dataset.refl){cpdDay();(S.cpd[t.dataset.refl]||{}).r=t.value;save()}if(t.id=="gq"){gq=t.value;draw()}if(t.dataset.note){S.notes[t.dataset.note]=t.value;save()}});

let dp=null;const ib=document.getElementById("inst");window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();dp=e;ib.hidden=false});ib.addEventListener("click",async()=>{if(!dp)return;dp.prompt();try{await dp.userChoice}catch(x){}dp=null;ib.hidden=true});window.addEventListener("appinstalled",()=>{ib.hidden=true});
try{if("serviceWorker" in navigator&&(location.protocol=="https:"||location.hostname=="localhost"))navigator.serviceWorker.register("sw.js").catch(()=>{})}catch(e){}
/* Content files. cases.json and q-cases.json are built from data/cases/ by tools/build.py. */
const DATA=["terms","law-terms","terms3","terms4","theories","cases","milestones","acronyms","eras","abbr","refs","q1","q2","q3","q4","q5","q6","q7","q8","q9","q-cases","labs","tracks"];
Promise.all(DATA.map(f=>fetch("data/"+f+".json").then(r=>{if(!r.ok)throw new Error(f);return r.json()}))).then(arr=>{const g=Object.fromEntries(DATA.map((f,i)=>[f,arr[i]]));ACR=g.acronyms;LABS=g.labs;TR=g.tracks;ER=g.eras;AB=g.abbr;RF=g.refs;const terms=g.terms.concat(g["law-terms"],g.terms3,g.terms4),theories=g.theories,ms=g.milestones;
const cases=g.cases.sort((a,b)=>(a.d||"").localeCompare(b.d||""));D={terms,theories,cases,ms};terms.forEach(o=>ALL[o.id]={k:"term",o});theories.forEach(o=>ALL[o.id]={k:"theory",o});cases.forEach(o=>ALL[o.id]={k:"case",o});
buildLinks();buildQ(DATA.filter(f=>/^q/.test(f)).flatMap(f=>g[f]));buildIdx();draw()}).catch(err=>{main.innerHTML=`<div class="card"><h2>Could not load the content</h2><p class="mut">${esc(err.message)} did not load. Refresh to try again.</p></div>`});
