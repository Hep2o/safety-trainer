/* Core: helpers, saved progress, content index, auto-links, question bank, quiz start, shared constants. Loaded before every other app file. */
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const hsh=s=>{let h=5381;for(const c of s)h=((h<<5)+h+c.charCodeAt(0))|0;return"q"+(h>>>0).toString(36)};
const today=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()};
const main=document.getElementById("main"),nav=document.getElementById("nav"),sheet=document.getElementById("sheet"),sheetc=document.getElementById("sheetc");

const ST=[["foundations","Foundations","Foundations"],["safety-case","Safety case","Safety case"],["framework","Defence framework","Framework"],["law","Law and regulation","Law"],["reliability","Reliability and integrity","Reliability"],["methods","Analysis methods","Methods"],["theory","Accident theory","Theory"],["cases","Case studies","Cases"]];
const TOPIC={foundations:"Foundations","safety-case":"Safety case",framework:"Framework",law:"Law",reliability:"Reliability",methods:"Methods"};
const LK=["Frequent","Probable","Occasional","Remote","Improbable","Incredible"],SV=["Catastrophic","Critical","Marginal","Negligible"],MX=["AAAB","AABC","ABCC","BCCD","CCDD","CDDD"];
const CL={A:["Intolerable","The risk must be reduced before operation continues.","Unacceptable region"],B:["Undesirable","Accepted only with strong ALARP justification at a senior Duty Holder level.","Tolerable only if ALARP, upper part"],C:["Tolerable","Accepted with an ALARP argument at an operating or delivery level.","Tolerable if ALARP"],D:["Broadly acceptable","Managed by normal processes, with monitoring.","Broadly acceptable region"]};
const PH=[["Concept","Safety and environmental management plan started. Preliminary hazard analysis and HAZID build the first hazard log and safety requirements."],["Assessment","Safety requirements set in the system requirements. Hazard analysis of design options, including FMEA and fault tree analysis. Safety case strategy agreed."],["Demonstration","Safety evidence from trials and analysis. Hazard log matured. Interim safety case report."],["Manufacture","Production and build assurance. Safety case report supporting acceptance into service."],["In-service","Hazard log kept live. FRACAS data fed back as safety evidence. Safety case updated for changes and new uses, with Duty Holders accepting residual risk."],["Disposal","Disposal hazards assessed. Records closed and archived. Final safety case update."]];
const RA=[["Hazard log","Creates and maintains","Reviews","Is informed","Audits"],["Safety case","Creates and maintains","Relies on","Relies on","Audits"],["Safety case report","Writes and issues","Reviews","Reviews if referred","Audits"],["Residual Risk to Life","Provides evidence","Accepts at its level","Accepts higher risks","Regulates"]];

let S={qok:{},qbad:{},box:{},days:{},notes:{},xp:0,lk:3,sv:1,ph:4};
try{const v=JSON.parse(localStorage.getItem("safety-progress-v2"));if(v)S=Object.assign(S,v);else{const o=JSON.parse(localStorage.getItem("safety-progress-v1"));if(o){if(o.box)S.box=o.box;["lk","sv","ph"].forEach(k=>{if(o[k]!=null)S[k]=o[k]});if(o.notes)Object.entries(o.notes).forEach(([i,t])=>S.notes["case-nimrod-xv230:"+i]=t)}}}catch(e){}
const save=()=>{try{localStorage.setItem("safety-progress-v2",JSON.stringify(S))}catch(e){}};

/* Phase 2: Spaced-repetition / weak-area revision queue backed by dedicated localStorage keys. */
const RevisionStore={
  KEYS:{mcqs:"st_weak_mcqs",labs:"st_weak_labs",cases:"st_flagged_cases"},
  _read(k){try{const v=JSON.parse(localStorage.getItem(k)||"[]");return Array.isArray(v)?v:[]}catch(e){return[]}},
  _write(k,arr){try{localStorage.setItem(k,JSON.stringify([...new Set(arr)]))}catch(e){}},
  getWeakMcqs(){return this._read(this.KEYS.mcqs)},
  addWeakMcq(id){if(!id)return;const a=this.getWeakMcqs();if(!a.includes(id)){a.push(id);this._write(this.KEYS.mcqs,a)}},
  removeWeakMcq(id){if(!id)return;const a=this.getWeakMcqs().filter(x=>x!==id);this._write(this.KEYS.mcqs,a)},
  getWeakLabs(){return this._read(this.KEYS.labs)},
  addWeakLab(key){if(!key)return;const a=this.getWeakLabs();if(!a.includes(key)){a.push(key);this._write(this.KEYS.labs,a)}},
  removeWeakLab(key){if(!key)return;const a=this.getWeakLabs().filter(x=>x!==key);this._write(this.KEYS.labs,a)},
  getFlaggedCases(){return this._read(this.KEYS.cases)},
  isCaseFlagged(id){return this.getFlaggedCases().includes(id)},
  toggleFlaggedCase(id){if(!id)return false;const a=this.getFlaggedCases(),i=a.indexOf(id);if(i>=0){a.splice(i,1);this._write(this.KEYS.cases,a);return false}a.push(id);this._write(this.KEYS.cases,a);return true},
  counts(){const mcqs=new Set([...this.getWeakMcqs(),...Object.keys(S.qbad||{})]).size,labs=this.getWeakLabs().length,cases=this.getFlaggedCases().length;return{mcqs,labs,cases,total:mcqs+labs+cases}},
  resetAll(){
    Object.values(this.KEYS).forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});
    if(typeof RegsStore!=="undefined")RegsStore.resetAll();
    if(typeof IncoseAsep!=="undefined")IncoseAsep.resetAll();
    S=Object.assign(S,{qok:{},qbad:{},box:{},days:{},notes:{},xp:0,calc:{n:0,c:0},lab:{n:0,c:0},ex:[]});
    QZ=null;LB=null;EX=null;LAST_TEST="";fc=null;cf=null;save();
    if(typeof RegsKnowledgeCheck!=="undefined")RegsKnowledgeCheck.buildDeck(false);
  }
};
window.RevisionStore=RevisionStore;

let AB=[],RF=[],DOM="All",IDX=[],PSEL=0,PRES=[],D,ALL={},Q=[],RX,MAP={},ACR={},ER={eras:[],firsts:[]},PX=30,HSY=null,HZD=false,HZH=false,HL={era:1,first:1,acc:1,law:1};
let gway="plain",gmod="all",gq="",mode="quiz",QZ=null,fc=null,shown=false,cf=null,cfa=null,LAST_TEST="";
const NAV_ACC_OPEN={quiz:false,labs:false,study:false,cases:false,theory:false,regs:false};

const kind=id=>ALL[id]?.k;
const label=id=>{const r=ALL[id];if(!r)return id.replace(/^\w+-/,"").replace(/-/g," ");const o=r.o;return r.k=="term"?(o.acronym&&o.acronym!=o.term?o.acronym:o.term):r.k=="theory"?o.name:o.short};
const blurb=id=>{const r=ALL[id];if(!r)return"";return r.k=="term"?r.o.e.plain:r.k=="theory"?r.o.idea:r.o.summary};
const chip=id=>ALL[id]?`<a class="chip lk k-${kind(id)}" href="#${id}" data-peek="${id}"><i></i>${esc(label(id))}</a>`:`<span class="chip miss" title="Not written yet">${esc(label(id))}</span>`;
const qFor=id=>Q.filter(q=>q.r.includes(id));

function buildLinks(){const P=[];const add=(p,id)=>P.push([p,id]);
D.terms.forEach(t=>{add(t.term,t.id);if(t.acronym&&t.acronym!="DH")add(t.acronym,t.id)});
D.theories.forEach(t=>add(t.name,t.id));D.cases.forEach(c=>add(c.short,c.id));
[["FMECA","term-fmea"],["CADMIT","term-cadmid"],["bow-tie","term-bow-tie"],["fault tree","term-fta"],["event tree","term-eta"],["zonal safety analysis","term-zha"],["zonal analysis","term-zha"],["common cause","term-ccf"],["Duty Holder","term-duty-holder"],["near misses","term-near-miss"],["Swiss cheese","theory-swiss-cheese"],["domino","theory-heinrich"],["Heinrich","theory-heinrich"],["Perrow","theory-normal-accidents"],["normal accidents","theory-normal-accidents"],["high reliability","theory-hro"],["HRO","theory-hro"],["Rasmussen","theory-rasmussen"],["AcciMap","theory-rasmussen"],["STAMP","theory-stamp"],["Leveson","theory-stamp"],["drift into failure","theory-drift"],["Dekker","theory-drift"],["normalisation of deviance","theory-normalisation"],["normalised deviance","theory-normalisation"],["Vaughan","theory-normalisation"],["Safety-II","theory-safety-ii"],["Safety-I","theory-safety-ii"],["Hollnagel","theory-safety-ii"],["just culture","theory-just-culture"],["Nimrod","case-nimrod-xv230"],["Herald of Free Enterprise","case-herald"],["MCAS","case-737-max"],["Mull of Kintyre","case-chinook-zd576"],["SUBSAFE","case-thresher"],["Macondo","case-deepwater-horizon"],["Hackitt","case-grenfell"],["Building Safety Act","term-bsa"],["Corporate Manslaughter Act","term-cmcha"],["1974 Act","term-hswa"],["Health and Safety at Work Act","term-hswa"],["Management Regulations","term-mhswr"],["Fire Safety Order","term-fire-safety-order"],["COMAH Regulations","term-comah"],["Kemeny","case-tmi"],["INSAG","case-chernobyl"],["Air France 447","case-af447"],["Pantglas","case-aberfan"],["Cullen","case-piper-alpha"],["Haddon-Cave","case-nimrod-xv230"]].forEach(([p,id])=>add(p,id));
AB.forEach(x=>add(x.a,"abbr:"+x.a));
const parts=[];P.sort((a,b)=>b[0].length-a[0].length).forEach(([p,id])=>{const k=p.toLowerCase();if(MAP[k])return;MAP[k]=id;const cs=/^[A-Z0-9][A-Z0-9 -]*$/.test(p)&&p.length<=8;const e=p.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");parts.push(cs?e:e.split(" ").map(w=>/^[a-z]/i.test(w)?`[${w[0].toUpperCase()}${w[0].toLowerCase()}]${w.slice(1)}`:w).join(" ")+(/[a-z]$/i.test(p)?"s?":""))});
RX=new RegExp("\\b("+parts.join("|")+")\\b","g")}
const isAcr=m=>m===m.toUpperCase()&&/[A-Z]/.test(m)&&m.length<=9;
const fullOf=id=>{if(id.startsWith("abbr:")){const x=AB.find(y=>y.a==id.slice(5));return x?x.f:""}const r=ALL[id];return r&&r.k=="term"?r.o.term:""};
const L=(text,self)=>{const seen=new Set([self]);return esc(text).replace(RX,m=>{const id=MAP[m.toLowerCase()]||MAP[m.toLowerCase().replace(/s$/,"")];if(!id||seen.has(id))return m;seen.add(id);let disp=m;if(S.exp&&isAcr(m)){const f=fullOf(id);if(f&&f.toUpperCase()!=m)disp=`${esc(f)} (${m})`}if(id.startsWith("abbr:"))return`<a class="lk ab" href="#" data-abbr="${esc(id.slice(5))}">${disp}</a>`;return`<a class="lk" href="#${id}" data-peek="${id}">${disp}</a>`})};

function buildQ(raw){raw.forEach(r=>Q.push({id:hsh(r[1]),t:r[0],q:r[1],o:r[2],x:r[3],r:r[4]||[],s:r[5]=="s"}));
const byM={};D.terms.forEach(t=>(byM[t.module]=byM[t.module]||[]).push(t));
D.terms.forEach(t=>{const pool=byM[t.module].length>=4?byM[t.module]:D.terms;const ds=shuf(pool.filter(x=>x.id!=t.id)).slice(0,3);const gives=[t.term,t.acronym].filter(Boolean).some(w=>new RegExp("\\b"+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\b","i").test(t.e.plain));
if(!gives)Q.push({id:hsh("def:"+t.id),t:TOPIC[t.module],q:"Which term matches this description? "+t.e.plain,o:[t.term,...ds.map(x=>x.term)],x:(t.cc?t.cc.sum:t.e.uni),r:[t.id],gen:1});
const aq=`What does ${t.acronym} stand for?`;if(t.acronym&&ACR[t.id]&&!raw.some(r=>r[1]==aq))Q.push({id:hsh("acr:"+t.id),t:TOPIC[t.module],q:aq,o:[t.term.replace(/( Regulations)?( \d{4})?$/,""),...ACR[t.id]],x:t.e.plain,r:[t.id],gen:1})});
const QN={"theory-heinrich":"the domino model","theory-swiss-cheese":"the Swiss cheese model","theory-normal-accidents":"normal accident theory","theory-hro":"the study of high reliability organisations","theory-rasmussen":"migration to the boundary","theory-stamp":"STAMP","theory-drift":"drift into failure","theory-normalisation":"normalisation of deviance","theory-safety-ii":"Safety-I and Safety-II","theory-just-culture":"the idea of just culture"};
const sn=w=>w.split(/[ ,]+/).filter(x=>/^[A-Z]/.test(x)&&x!="and"&&x!="then");
D.theories.forEach(t=>{const mine=sn(t.who);const ds=shuf(D.theories.filter(x=>x.id!=t.id&&!sn(x.who).some(n=>mine.includes(n)))).slice(0,3);Q.push({id:hsh("who:"+t.id),t:"Theory",q:`Who is most associated with ${QN[t.id]||t.name}?`,o:[t.who,...ds.map(x=>x.who)],x:`${t.who}, ${t.year}. ${t.src}.`,r:[t.id],gen:1})})}

const topicQs=tp=>Q.filter(q=>q.t==tp);
const mast=tp=>{const qs=topicQs(tp);return qs.length?Math.round(100*qs.filter(q=>S.qok[q.id]).length/qs.length):0};
const streak=()=>{let n=0;const d=new Date();if(!S.days[today()])d.setDate(d.getDate()-1);for(;;){const k=d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();if(S.days[k]&&S.days[k].n)n++;else break;d.setDate(d.getDate()-1)}return n};
const dayIdx=()=>Math.floor(Date.now()/864e5);

function startQuiz(filter,lab,ret){const pool=Q.filter(filter);const un=shuf(pool.filter(q=>!S.qok[q.id]&&!S.qbad[q.id])),bad=shuf(pool.filter(q=>S.qbad[q.id])),ok=shuf(pool.filter(q=>S.qok[q.id]&&!S.qbad[q.id]));
QZ={l:[...bad.slice(0,3),...un,...bad.slice(3),...ok].slice(0,ret?40:10).map(q=>({q,o:shuf([0,1,2,3])})),k:0,p:[],lab,xp0:S.xp,ret:ret&&ALL[ret]?ret:null};QZ.l=shuf(QZ.l);mode="quiz";LAST_TEST="quiz";NAV_ACC_OPEN.quiz=false;
if(typeof navigateTo==="function")navigateTo("drill",null,{mode:"quiz",preserveTest:true});else if(location.hash!="#drill")location.hash="drill";else draw()}

const SC={"Defence":"#ff4f00","Space":"#4a68b8","Aviation":"#2a9d8f","Maritime":"#2d6aa3","Nuclear":"#9b59b6","Process and chemical":"#c98a1e","Offshore":"#6b7b8c","Rail":"#c0392b","Mining":"#8d6e63","Buildings":"#7f8c8d","Medical":"#16a085","Manufacturing":"#b39b2e","Civil engineering":"#c2557d"};
const SORD=["Defence","Space","Aviation","Maritime","Rail","Nuclear","Process and chemical","Offshore","Mining","Manufacturing","Civil engineering","Buildings","Medical"];
let tsec="All",TK={acc:1,law:1,rep:1,the:1},ukOnly=0;const MK={law:"law",report:"rep",theory:"the",standard:"the",defence:"the"};const MLAB=m=>m.k=="law"?m.j+" law":{report:"Report",theory:"Theory",standard:"Standard",defence:"Defence"}[m.k];
const first=s=>(s.match(/^.*?\.(?=\s|$)/)||[s])[0];
const similar=c=>D.cases.filter(x=>x.id!=c.id).map(x=>({x,s:x.lenses.filter(l=>c.lenses.some(m=>m[0]==l[0])).length*2+x.terms.filter(t=>c.terms.includes(t)).length+(x.sector==c.sector?1:0)})).filter(o=>o.s>1).sort((a,b)=>b.s-a.s).slice(0,4).map(o=>o.x.id);
const V=[["drill","Quiz<span class=\"nx\">&nbsp;&amp; Exam</span>"],["cases","Cases"],["theory","Theories"],["timeline","Timeline"],["tracks","Study"],["tools","Labs"],["glossary","Glossary"],["regs","Regs<span class=\"nx\">&nbsp;&amp; Check</span>"]];
const NAVOF={compare:"tools",confusion:"glossary"};
const APP_VER="v6.5.0",APP_DATE="31 Dec 2026";
function getUiMode(){try{return localStorage.getItem("st_ui_mode")==="disco"?"disco":"clean"}catch(e){return"clean"}}
function isStartModalHidden(){try{return localStorage.getItem("st_hide_start_modal")==="1"}catch(e){return false}}
function setStartModalHidden(v){try{if(v)localStorage.setItem("st_hide_start_modal","1");else localStorage.removeItem("st_hide_start_modal")}catch(e){}}
function syncUiMode(){
  const m=getUiMode(),isDisco=m==="disco",h=document.documentElement;
  h.dataset.uiMode=m;h.classList.toggle("disco-mode",isDisco);
  const btn=document.getElementById("ui-mode-btn");
  if(btn){
    btn.setAttribute("aria-pressed",String(isDisco));
    btn.classList.toggle("on",isDisco);
    btn.innerHTML=isDisco?'<span>[ DISCO<span class="hl"> NEON</span> ]</span>':'<span>[ CLEAN<span class="hl"> MODE</span> ]</span>';
  }
  const mbtn=document.getElementById("smodal-mode-btn");
  if(mbtn){
    mbtn.setAttribute("aria-pressed",String(isDisco));
    mbtn.classList.toggle("on",isDisco);
    mbtn.textContent=isDisco?"[ DISCO ]":"[ CLEAN ]";
  }
}
function setUiMode(m){
  const v=m==="disco"?"disco":"clean";
  try{localStorage.setItem("st_ui_mode",v)}catch(e){}
  syncUiMode();
}
window.getUiMode=getUiMode;window.setUiMode=setUiMode;window.isStartModalHidden=isStartModalHidden;window.setStartModalHidden=setStartModalHidden;
syncUiMode();

/* ===== v4: calculations, practice lab, mock exam, CPD log, notes, reading ===== */
S.cpd=S.cpd||{};S.pn=S.pn||{};S.bm=S.bm||{};S.rd=S.rd||{fs:0,ls:0,dx:0};S.calc=S.calc||{n:0,c:0};S.lab=S.lab||{n:0,c:0};S.ex=S.ex||[];
const isoDay=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const nice=iso=>{const[y,m,d]=iso.split("-");return`${+d} ${MON[+m-1]} ${y}`};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const views={};
