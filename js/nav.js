/* Status bar, sticky Return-to-Test bar, 30 second nudge and keyboard shortcuts. */
function statusDraw(r,k){const el=document.getElementById("status");if(!el)return;
const md=r=="regs"?"REGS CHECK":r=="tools"&&typeof TLS!=="undefined"&&TLS.tab=="lab"?"PRACTICE LAB":r=="drill"?({quiz:"QUIZ",flash:"FLASHCARDS",acr:"ACRONYMS",conf:"CONFUSION PAIRS",calc:"CALC DRILL",exam:EX&&!EX.done?"MOCK EXAM, TIMED":"MOCK EXAM",incose:"INCOSE ASEP"}[mode]||"QUIZ"):k=="case"?"CASE FILE":r=="home"?"HOME":"DESK REF";
el.innerHTML=`<span>DOMAIN: ${esc((DL[DOM]||DOM).toUpperCase())}</span><span>PROGRESS: ${Q.filter(q=>S.qok[q.id]).length}/${Q.length}</span><span>XP: ${S.xp}</span><span>STREAK: ${streak()}D</span><span>MODE: ${md}</span><button data-pal>[CTRL+K SEARCH]</button>`}
function retDraw(r){const el=document.getElementById("retbar");if(!el)return;
const inLab=r=="tools"&&typeof TLS!=="undefined"&&TLS.tab=="lab";
const labBar=()=>{const L=labOf(LB.ex),u=L.unit[0].toUpperCase()+L.unit.slice(1),nSel=Object.values(LB.sel).filter(v=>v!==""&&v!=null).length;
  return`<a href="#tools" data-return-test="lab">← Return to ${esc(L.name)} (${esc(u)} ${LB.i+1}/${L.items.length})</a><span>${LB.done?`${LB.score}/${labCount()} checked`:`${nSel}/${labCount()} answered`}</span>`};
const quizBar=()=>`<a href="#drill" data-return-test="quiz" data-retmode="quiz">← Return to Quiz (Question ${QZ.k+1}/${QZ.l.length})</a><span>${esc(QZ.lab)}</span>`;
const examBar=()=>`<a href="#drill" data-return-test="exam" data-retmode="exam">← Return to Mock Exam (Question ${EX.k+1}/${EX.l.length})</a><span>The clock is still running.</span>`;
const incS=typeof INC_STATE!=="undefined"?INC_STATE.session:null;
const incBar=()=>`<a href="#drill" data-return-test="incose" data-retmode="incose">← Return to INCOSE ASEP (Question ${incS.idx+1}/${incS.items.length})</a><span>${esc(incS.title)}</span>`;
const hasExam=EX&&!EX.done&&!(r=="drill"&&mode=="exam"),hasInc=incS&&!incS.done&&!(r=="drill"&&mode=="incose"&&INC_STATE.tab=="exam"),hasQuiz=QZ&&QZ.k<QZ.l.length&&!(r=="drill"&&mode=="quiz"),hasLab=LB&&!inLab;
let h="";
if(hasExam)h=examBar();
else if(LAST_TEST=="incose"&&hasInc)h=incBar();
else if(LAST_TEST=="lab"&&hasLab)h=labBar();
else if(LAST_TEST=="quiz"&&hasQuiz)h=quizBar();
else if(hasInc)h=incBar();
else if(hasQuiz)h=quizBar();
else if(hasLab)h=labBar();
el.innerHTML=h;el.classList.toggle("on",!!h)}
/* 30 second nudge. Counts only while the tab is visible, fires once per page or question, stops on hover, focus, click or dismiss. */
const NG={key:"none",t:0,on:false,dis:false,sel:null,ms:30000,cond:null,tag:"[NEXT →]"};
const nudgeEl=()=>!NG.sel?null:typeof NG.sel=="function"?NG.sel():document.querySelector(NG.sel);
const caseQ=()=>matchMedia("(min-width:900px)").matches?document.querySelector("#main .qbtn"):(document.querySelector(".dock.show .dockq")||document.querySelector(".chead .hbtns .go"));
let DOBS=null;function dockWatch(){if(DOBS){DOBS.disconnect();DOBS=null}const dk=document.querySelector(".dock");if(!dk||!window.IntersectionObserver)return;const seen=new Set();DOBS=new IntersectionObserver(es=>{es.forEach(x=>x.isIntersecting?seen.add(x.target):seen.delete(x.target));const sh=!seen.size;if(sh!=dk.classList.contains("show")){dk.classList.toggle("show",sh);if(NG.on&&!NG.dis)nudgeApply()}});document.querySelectorAll(".chead .hbtns,.actbar").forEach(el=>DOBS.observe(el))}
function nudgeClear(){document.querySelectorAll(".nudge-active").forEach(el=>{el.classList.remove("nudge-active");const g=el.querySelector(".ntag");g&&g.remove()});document.querySelectorAll(".ndis").forEach(x=>x.remove())}
function nudgeApply(){const el=nudgeEl();if(!el)return;nudgeClear();el.classList.add("nudge-active");
if(!el.querySelector(".ntag"))el.insertAdjacentHTML("beforeend",`<span class="ntag" aria-hidden="true">${NG.tag}</span>`);
if(!(el.nextElementSibling&&el.nextElementSibling.matches(".ndis")))el.insertAdjacentHTML("afterend",'<button class="ndis" data-ndis aria-label="Stop the highlight">×</button>');
["mouseenter","focus","click"].forEach(t=>el.addEventListener(t,nudgeStop,{once:true}))}
function nudgeStop(){if(NG.sel)NG.dis=true;nudgeClear()}
function startNudgeTimer(sel,ms,key,o={}){if(NG.key!==key){NG.key=key;NG.t=0;NG.on=false;NG.dis=false}NG.sel=sel;NG.ms=ms;NG.cond=o.cond||null;NG.tag=o.tag||"[NEXT →]";if(NG.on&&!NG.dis)nudgeApply()}
function nudgeSync(r,k){
if(k=="case"){dockWatch();return startNudgeTimer(caseQ,30000,"case:"+r,{tag:"[READY]",cond:()=>window.innerHeight+window.scrollY<document.documentElement.scrollHeight-120})}
if(k=="term"||k=="theory")return startNudgeTimer("#main [data-nudge]:not([disabled])",30000,"pg:"+r);
if(r=="drill"&&mode=="quiz"&&QZ&&QZ.k<QZ.l.length&&QZ.p[QZ.k]==null)return startNudgeTimer("#main .refr .chip",30000,"q:"+QZ.k+":"+QZ.l[QZ.k].q.id,{tag:"[HINT]"});
NG.key="none";NG.sel=null}
setInterval(()=>{if(!NG.sel||NG.on||NG.dis||document.visibilityState!="visible"||document.querySelector(".pal.open,.sheet.open"))return;NG.t+=1000;if(NG.t<NG.ms||(NG.cond&&!NG.cond())||!nudgeEl())return;NG.on=true;nudgeApply()},1000);
/* Keyboard: 1 to 4 pick, Enter next, C opens the linked case, Space flips a flashcard, R toggles Regs Reference Drawer, F flags INCOSE question */
const qCtx=q=>{const r=q.r.filter(id=>ALL[id]);return r.find(id=>kind(id)=="case")||r[0]};
document.addEventListener("keydown",e=>{const t=e.target;if(e.ctrlKey||e.metaKey||e.altKey)return;if(t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable))return;if(document.querySelector(".pal.open,.sheet.open,#rdp.open"))return;const cur=route(),onB=t&&/^(BUTTON|A)$/.test(t.tagName);
if(cur=="regs"){if(/^[1-4]$/.test(e.key)){const b=main.querySelectorAll(".opts [data-reg-pick]")[+e.key-1];if(b&&b.getAttribute("aria-disabled")!="true"){e.preventDefault();b.click()}return}
if(e.key=="Enter"&&!onB){const b=main.querySelector("[data-reg-next]");if(b){e.preventDefault();b.click()}return}
if((e.key=="r"||e.key=="R")&&!onB){const b=main.querySelector("[data-reg-drawer]");if(b){e.preventDefault();b.click()}}return}
if(cur!="drill")return;
if(mode=="incose"&&typeof INC_STATE!=="undefined"){
if(INC_STATE.tab=="flashcards"&&e.key==" "&&!onB){const b=main.querySelector("[data-inc-flip]");if(b){e.preventDefault();b.click()}return}
if(INC_STATE.tab=="exam"&&INC_STATE.session&&!INC_STATE.session.done&&!INC_STATE.session.paused){
if(/^[1-4]$/.test(e.key)){const b=main.querySelectorAll(".opts [data-inc-pick]")[+e.key-1];if(b&&b.getAttribute("aria-disabled")!="true"){e.preventDefault();b.click()}return}
if(e.key=="Enter"&&!onB){const b=main.querySelector("[data-inc-next]");if(b){e.preventDefault();b.click()}return}
if((e.key=="f"||e.key=="F")&&!onB){const b=main.querySelector("[data-inc-flag]");if(b){e.preventDefault();b.click()}}}return}
if(mode=="quiz"&&QZ&&QZ.k<QZ.l.length){const pk=QZ.p[QZ.k];
if(pk==null&&/^[1-4]$/.test(e.key)){const b=main.querySelectorAll(".opts [data-m]")[+e.key-1];if(b){e.preventDefault();b.click()}return}
if(pk!=null&&e.key=="Enter"&&!onB){const b=main.querySelector("[data-qnext]");if(b){e.preventDefault();b.click()}return}
if(e.key=="c"||e.key=="C"){const h=qCtx(QZ.l[QZ.k].q);if(h){e.preventDefault();if(typeof navigateTo==="function")navigateTo(h);else location.hash=h}}return}
if((mode=="flash"||mode=="acr")&&e.key==" "&&!onB){const b=main.querySelector("[data-show]");if(b){e.preventDefault();b.click()}return}
if(mode=="exam"&&EX&&!EX.done&&/^[1-4]$/.test(e.key)){const b=main.querySelectorAll("[data-exm]")[+e.key-1];if(b){e.preventDefault();b.click()}}});
