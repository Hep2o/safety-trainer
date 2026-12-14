/* Study tracks page (#tracks): six ways through the same 53 cases.
   Tags live in data/tracks.json (loaded into TR by app.js); everything else comes from the case files.
   Tabs: chartership prep, sectors, human factors, barriers (RAM), lifecycle, management. */
let TR=null;
const TRS={tab:"ethics",e:"",sec:"",hf:"",bs:"",side:"all",st:"",open:"",show:false,notes:{}};
const TRTABS=[["ethics","Chartership prep"],["sectors","Sectors"],["hf","Human factors"],["ram","Barriers"],["life","Lifecycle"],["mgmt","Management"]];
const TRBST={held:["Held","var(--ok)"],weak:["Weak","#c98a1e"],failed:["Failed","var(--bad)"],missing:["Missing","#6b7b8c"],overwhelmed:["Overwhelmed","#9b59b6"]};
const trTag=id=>TR&&TR.cases[id]||{sectors:[],e:[],seed:"",org:[],hf:[]};
const trCases=f=>D.cases.filter(c=>f(trTag(c.id),c));
const trChips=(key,list,count)=>`<div class="seg" style="flex-wrap:wrap">${[["","All"]].concat(list).map(([v,n])=>`<button data-trf="${key}" data-v="${esc(v)}" class="${TRS[key]==v?"on":""}">${esc(n)}${count&&v?` <span class="mono sm">(${count(v)})</span>`:""}</button>`).join("")}</div>`;
const trLab=(id,n)=>`<button class="chip go" data-labgo="${id}" style="min-height:36px">Practice lab: ${esc(n)} →</button>`;
const trTile=(c,extra)=>`<a class="card tile" href="#${c.id}" style="border-top:4px solid ${SC[c.sector]||"var(--line)"}"><span class="pill">${esc(c.date)}</span>${c.live?' <span class="pill livep">● Live</span>':""}<h3>${esc(c.title)}</h3>${extra||""}</a>`;
/* Method entries record their lifecycle stage in free text. Map each to the standard stage named first in it. */
const TRKEY=[["Concept",/concept|assessment/],["Design",/design|subsystem|safety case|facility/],["Construction",/construct|manufactur/],["Trials and acceptance",/trial|accept|commission|demonstr|certif|test planning/],["Operations",/operat|in.service|storage|emergency/],["Maintenance",/mainten|overhaul|recert|refurb/],["Modification",/modif/]];
function trStage(s){s=(s||"").toLowerCase();let best=null,at=1e9;for(const[n,re]of TRKEY){const m=s.search(re);if(m>=0&&m<at){at=m;best=n}}return best||"Operations"}

function trPrintSheet(o){
  const t=o.t2||{},bow=t.bow||{},cx=new Set(t.cx||[]),E=TR.ukspec;
  const barLines=list=>(list||[]).map(([tx,st])=>{const b=TRBST[st]||TRBST.weak;return`<li><span class="pill bst-pill">[${b[0]}]</span> ${esc(tx)}</li>`}).join("")||"<li>None recorded</li>";
  const primary=(o.lenses||[]).filter(l=>!cx.has(l[0])).map(l=>`<li><b>${esc(label(l[0]))}:</b> ${esc(l[1])}</li>`).join("");
  const counter=(o.lenses||[]).filter(l=>cx.has(l[0])).map(l=>`<li><b>[Counter] ${esc(label(l[0]))}:</b> ${esc(l[1])}</li>`).join("");
  const kfRows=(t.kf||[]).slice(0,6).map(k=>`<tr><th scope="row">${esc(k[0])}</th><td>${esc(k[1])}</td></tr>`).join("");
  const guide=(t.essay&&t.essay.guide||[]).map(g=>`<li>${esc(g)}</li>`).join("");
  return`<div class="rev-print-sheet" aria-label="Printable revision sheet">
    <div class="rev-print-grid">
      <div>
        <h3>Key Facts</h3>
        <table class="kf"><tbody>${kfRows}</tbody></table>
        <h3>Theories (Primary &amp; Counter)</h3>
        <ul class="pts">${primary}${counter}</ul>
      </div>
      <div>
        <h3>Bow-Tie Barrier Summary</h3>
        <p class="sm"><b>Top event:</b> ${esc(bow.top||"")}</p>
        <p class="sm"><b>Preventive barriers:</b></p><ul class="pts">${barLines(bow.prev)}</ul>
        <p class="sm"><b>Mitigative barriers:</b></p><ul class="pts">${barLines(bow.rec)}</ul>
      </div>
    </div>
    <h3>Interview Hook</h3>
    <p class="sm">${esc(t.hook||"")}</p>
    <h3>Essay Rubric</h3>
    <p class="sm"><b>Prompt:</b> ${esc(t.essay&&t.essay.q||"")}</p>
    <ul class="pts">${guide}</ul>
    <h3>Key Lesson</h3>
    <p class="sm">${esc(t.defl||"")}</p>
    <p class="sm mut">UK-SPEC: ${trTag(o.id).e.map(x=>esc(x+" "+E[x][0])).join(", ")} · Lifecycle stage: ${esc(trTag(o.id).seed||"")}</p>
  </div>`;
}

function trEthics(){const E=TR.ukspec,list=trCases(t=>!TRS.e||t.e.includes(TRS.e)),o=TRS.open&&ALL[TRS.open]?ALL[TRS.open].o:null;
const prac=o?`<div class="card" id="trprac" style="border-left:6px solid var(--acc)"><div class="kick">Chartership Revision Sheet // ${esc(o.short)} // ${esc(o.date)}</div><h2 style="font-size:22px;margin:4px 0 6px">${esc(o.title)}</h2><p class="big noprint">${esc(o.t2.hook)}</p><p class="sm mut noprint">Answer out loud or make notes, then compare with the marking guide. Use a real example from your own work if you can.</p><textarea data-trnote="${o.id}" rows="5" style="width:100%" aria-label="Your answer notes">${esc(TRS.notes[o.id]||"")}</textarea><div class="seg noprint" style="margin-top:8px"><button class="go" data-trshow>${TRS.show?"Hide":"Show"} the marking guide</button><button class="prt-sheet" data-print="trprac">Print Revision Sheet</button><a class="btn" href="#${o.id}">Open the case →</a><button data-tropen="">Close</button></div>
${TRS.show?`<div class="sec noprint"><h3>Essay question</h3><p>${esc(o.t2.essay.q)}</p><h3>What a good answer covers</h3><ul class="pts">${(o.t2.essay.guide||[]).map(g=>`<li>${esc(g)}</li>`).join("")}</ul><h3>Where people disagree</h3><ul class="pts">${o.t2.contested.map(g=>`<li>${esc(g)}</li>`).join("")}</ul><h3>Key lesson</h3><p>${esc(o.t2.defl)}</p><p class="sm mut">UK-SPEC areas: ${trTag(o.id).e.map(x=>esc(x+" "+E[x][0])).join(", ")}.</p></div>`:""}${trPrintSheet(o)}</div>`:"";
return`<p class="mut">Practise for a professional review interview with real cases. Each case is tagged to the UK-SPEC Competence E areas it shows best.</p>
<div class="seg" style="margin:8px 0">${trLab("escalate","ethics and escalation")}</div>
${trChips("e",Object.entries(E).map(([k,[n]])=>[k,k+" "+n]),v=>trCases(t=>t.e.includes(v)).length)}${prac}
<div class="grid3">${list.map(c=>`<div class="card"><span class="pill">${esc(c.date)}</span> ${trTag(c.id).e.map(x=>`<span class="pill">${x}</span>`).join(" ")}<h3 style="font-size:18px;margin:6px 0"><a class="lk" href="#${c.id}">${esc(c.short)}</a></h3><p class="sm">${esc(c.t2.hook)}</p><button class="go" data-tropen="${c.id}">Practise this question</button></div>`).join("")}</div>
<div class="sec"><h3 style="margin-bottom:8px">UK-SPEC Competence E reference</h3><div class="grid2">${Object.entries(E).map(([k,[n,d]])=>`<div class="card"><div class="lab">${k} ${esc(n)}</div><p class="sm" style="margin:4px 0 0">${esc(d)}</p></div>`).join("")}</div><p class="sm mut">${esc(TR.ukspec_note)}</p></div>`}

function trSectors(){const secs=SORD.filter(s=>trCases(t=>t.sectors.includes(s)).length),list=TRS.sec?trCases(t=>t.sectors.includes(TRS.sec)):[],ids=new Set(list.map(c=>c.id)),nq=TRS.sec?Q.filter(q=>q.r.some(r=>ids.has(r))).length:0;
return`<p class="mut">Filter the cases by sector. Cases that span two sectors, such as a munitions ship, appear in both.</p>${trChips("sec",secs.map(s=>[s,s]),v=>trCases(t=>t.sectors.includes(v)).length)}
<div class="seg" style="margin:8px 0">${TRS.sec?`<button class="go" data-trq ${nq?"":"disabled"}>Quiz on ${esc(TRS.sec)} cases (${nq} questions)</button>`:""}${trLab("sectorreg","sector regulators")}</div>
${TRS.sec?`<div class="grid3">${list.map(c=>trTile(c,`<p class="sm mut" style="margin:0">${esc(c.domain)}</p>`)).join("")}</div>`:`<div class="grid3">${secs.map(s=>`<button class="card tile" data-trf="sec" data-v="${esc(s)}" style="text-align:left;border-top:4px solid ${SC[s]}"><h3>${esc(s)}</h3><p class="sm mut" style="margin:0">${trCases(t=>t.sectors.includes(s)).map(c=>esc(c.short)).join(", ")}</p></button>`).join("")}</div>`}`}

function trHF(){const H=TR.hf,list=trCases(t=>t.hf.length&&(!TRS.hf||t.hf.includes(TRS.hf)));
const tree=`<div class="card"><h3>Reason's unsafe acts</h3><div class="grid2"><div><div class="lab">Unintended actions</div><ul class="pts"><li><b>Slip.</b> Attention failure: the right plan, done wrongly.</li><li><b>Lapse.</b> Memory failure: a step forgotten.</li></ul></div><div><div class="lab">Intended actions</div><ul class="pts"><li><b>Mistake.</b> The plan is wrong, through a misapplied rule or poor knowledge.</li><li><b>Violation.</b> A deliberate departure from a rule, often routine or to get the job done.</li></ul></div></div><p class="sm mut">${esc(TR.hf_note)} Interface design, alarms, teamwork, fatigue and procedures are the conditions that make these errors likely.</p></div>`;
return`<p class="mut">Human factors integration looks at how people, equipment and organisations fit together. These cases show errors at the sharp end and the design and management conditions behind them.</p>${tree}
<div class="seg" style="margin:8px 0">${trLab("errtype","human error types")}</div>
${trChips("hf",Object.entries(H).map(([k,[n]])=>[k,n]),v=>trCases(t=>t.hf.includes(v)).length)}${TRS.hf?`<p class="sm">${esc(H[TRS.hf][1])}</p>`:""}
<div class="grid3">${list.map(c=>trTile(c,`<p class="sm" style="margin:0">${trTag(c.id).hf.map(x=>`<span class="pill">${esc(H[x][0])}</span>`).join(" ")}</p><p class="sm mut">${esc(c.t2.defl)}</p>`)).join("")}</div>${chip("term-hfi")}`}

function trRAM(){const rows=[];D.cases.forEach(c=>{const b=c.t2.bow;[["prev","Prevention"],["rec","Recovery"]].forEach(([k,side])=>(b[k]||[]).forEach(([t,s])=>rows.push({c,t,s,side})))});
const inSide=r=>TRS.side=="all"||r.side==TRS.side,cnt=s=>rows.filter(r=>r.s==s&&inSide(r)).length,sel=rows.filter(r=>inSide(r)&&(!TRS.bs||r.s==TRS.bs)),tot=rows.filter(inSide).length;
const by={};sel.forEach(r=>{(by[r.c.id]=by[r.c.id]||[]).push(r)});
return`<p class="mut">Every barrier from all ${D.cases.length} bow ties, colour coded by how it performed. Use it to see which kinds of barrier fail most and why.</p>
<div class="card"><div class="lab">${tot} barriers</div><div style="display:flex;height:22px;border:2px solid var(--ink);margin:8px 0">${Object.entries(TRBST).map(([k,[n,col]])=>{const v=cnt(k);return v?`<span title="${n}: ${v}" style="flex:${v};background:${col}"></span>`:""}).join("")}</div><p class="sm">${Object.entries(TRBST).map(([k,[n,col]])=>`<span style="display:inline-block;width:10px;height:10px;background:${col};margin-right:4px"></span>${n} ${cnt(k)}`).join(" · ")}</p></div>
<div class="seg" style="margin:8px 0"><button data-trside="all" class="${TRS.side=="all"?"on":""}">Both sides</button><button data-trside="Prevention" class="${TRS.side=="Prevention"?"on":""}">Prevention</button><button data-trside="Recovery" class="${TRS.side=="Recovery"?"on":""}">Recovery</button>${trLab("barrier","barrier degradation")}${trLab("area-14-bowtie-sandbox","bow-tie barrier sandbox")}</div>
${trChips("bs",Object.entries(TRBST).map(([k,[n]])=>[k,n]),cnt)}
<div class="grid2">${Object.entries(by).map(([id,rs])=>`<div class="card"><h3 style="font-size:17px;margin:0 0 6px"><a class="lk" href="#${id}">${esc(rs[0].c.short)}</a></h3><ul class="pts">${rs.map(r=>`<li><span class="pill" style="background:${TRBST[r.s][1]};color:#fff;border-color:${TRBST[r.s][1]}">${TRBST[r.s][0]}</span> ${esc(r.t)} <span class="sm mut">${r.side}</span></li>`).join("")}</ul></div>`).join("")}</div>
<p class="sm mut">Barrier states come from each case's bow tie. A barrier marked held worked as intended; weak or failed ones were there but did not do the job; missing ones were never in place.</p><div>${["term-bow-tie","term-proof-test"].map(chip).join("")}</div>`}

function trLife(){const ST=TR.stages,seeded=s=>trCases(t=>t.seed==s),mx=[];D.cases.forEach(c=>(c.t2.mx||[]).forEach(m=>mx.push({c,id:m[0],t:m[1],s:trStage(m[2])})));
const cur=TRS.st,cs=cur?seeded(cur):[],ms=cur?mx.filter(m=>m.s==cur):[];
return`<p class="mut">Accidents happen in operation, but most are seeded earlier. Pick a stage to see the cases whose main failure began there, and the methods that could have caught problems at that stage.</p>
<div class="hz-jump" style="display:flex;gap:4px;flex-wrap:wrap;margin:8px 0">${ST.map((s,i)=>`<button data-trf="st" data-v="${esc(s)}" class="chip ${cur==s?"on":""}" style="min-height:36px">${i+1}. ${esc(s)} <span class="mono sm">(${seeded(s).length})</span></button>`).join("")}</div>
<div class="seg" style="margin:8px 0">${trLab("seedstage","where the failure started")}</div>
${cur?`<div class="card"><div class="lab">${esc(cur)}</div><p class="sm">${esc(TR.stage_note[cur])}</p></div><h2 style="font-size:20px">Cases seeded at this stage (${cs.length})</h2><div class="grid3">${cs.map(c=>trTile(c,`<p class="sm mut" style="margin:0">${esc(c.t2.defl)}</p>`)).join("")||'<p class="mut">None in the current set.</p>'}</div>
<h2 style="font-size:20px">Methods that apply at this stage (${ms.length})</h2><table class="stack"><thead><tr><th>Method</th><th>Case</th><th>What it would have done</th></tr></thead><tbody>${ms.map(m=>`<tr><td data-l="Method">${chip(m.id)}</td><td data-l="Case"><a class="lk" href="#${m.c.id}">${esc(m.c.short)}</a></td><td data-l="Would have">${esc(m.t)}</td></tr>`).join("")}</tbody></table>`:`<p class="mut">Choose a stage above.</p>`}
<div>${["term-cadmid","term-isa","term-sms"].map(chip).join("")}</div>`}

function trMgmt(){const O=TR.org,keys=Object.keys(O),list=trCases(t=>t.org.length),o=TRS.open&&ALL[TRS.open]?ALL[TRS.open].o:null;
const brief=o?`<div class="card" id="trbrief" style="border-left:6px solid var(--acc)"><div class="kick">Executive Brief // ${esc(o.short)} // ${esc(o.date)}</div><h2 style="font-size:24px;margin:4px 0">${esc(o.title)}</h2><div class="noprint"><p>${esc(o.summary)}</p><h3>Warning signs</h3><ul class="pts">${trTag(o.id).org.map(k=>`<li><b>${esc(O[k][0])}.</b> ${esc(O[k][1])}</li>`).join("")}</ul><h3>Why it happened</h3><p>${esc(o.t2.why)}</p><h3>The lesson for leaders</h3><p>${esc(o.t2.defl)}</p><h3>Question to ask your own project</h3><p>${esc(o.t2.hook)}</p><div class="seg"><button class="prt-sheet" data-print="trbrief">Print Revision Sheet</button><a class="btn go" href="#${o.id}">Open the full case →</a><button data-tropen="">Close</button></div></div>${trPrintSheet(o)}</div>`:"";
return`<p class="mut">The commercial, schedule and cultural forces behind the accidents, for project and engineering managers. Tap a case for its executive brief.</p>${brief}
<div class="seg" style="margin:8px 0">${trLab("warnsign","management warning signs")}</div>
<div style="overflow-x:auto"><table class="trm"><thead><tr><th>Case</th>${keys.map(k=>`<th title="${esc(O[k][1])}"><span>${esc(O[k][0])}</span></th>`).join("")}</tr></thead><tbody>${list.map(c=>`<tr><td><button class="lk" data-tropen="${c.id}" style="background:none;border:0;padding:0;text-align:left">${esc(c.short)}</button></td>${keys.map(k=>`<td>${trTag(c.id).org.includes(k)?"●":""}</td>`).join("")}</tr>`).join("")}<tr><td><b>Cases</b></td>${keys.map(k=>`<td><b>${list.filter(c=>trTag(c.id).org.includes(k)).length}</b></td>`).join("")}</tr></tbody></table></div>
<div class="grid3" style="margin-top:12px">${keys.map(k=>`<div class="card"><div class="lab">${esc(O[k][0])}</div><p class="sm" style="margin:4px 0 0">${esc(O[k][1])}</p></div>`).join("")}</div><div>${["theory-turner","theory-normalisation","theory-rasmussen","theory-drift"].map(chip).join("")}</div>`}

Object.assign(views,{
tracks(){if(!TR)return'<p class="mut">The study tracks did not load.</p>';const f={ethics:trEthics,sectors:trSectors,hf:trHF,ram:trRAM,life:trLife,mgmt:trMgmt}[TRS.tab]||trEthics,curTab=(TRTABS.find(([k])=>k==TRS.tab)||TRTABS[0])[1];
return`<details class="nav-accordion ftabs" data-acc="study"${NAV_ACC_OPEN.study?" open":""}><summary class="nav-acc-sum"><span>Track: <b>${esc(curTab)}${TRS.tab=="ethics"&&TRS.e?` (UK-SPEC ${esc(TRS.e)})`:""}</b></span><span class="nav-acc-btn">[ Change ▾ ]</span></summary><div class="nav-acc-body"><div class="seg" role="tablist" aria-label="Study tracks" style="margin:0">${TRTABS.map(([k,n])=>`<button role="tab" data-trtab="${k}" aria-selected="${k==TRS.tab}" class="${k==TRS.tab?"on":""}">${n}</button>`).join("")}</div></div></details>
<div id="active-panel"><h1 style="font-size:clamp(28px,4vw,40px)">Study</h1>
<h2 class="tr-subhead" style="font-size:22px;margin:8px 0 6px">${esc(curTab)}${TRS.tab=="ethics"&&TRS.e?` — UK-SPEC ${esc(TRS.e)}`:""}</h2>
<p class="mut" style="margin-top:0">Six ways through the same ${D.cases.length} cases: for chartership, for your sector, and for human factors, reliability, lifecycle assurance and management.</p>${f()}</div>`}
});

document.addEventListener("click",e=>{const b=e.target.closest("button,a");if(!b||!TR)return;const d=b.dataset;
if(d.trtab){navigateTo("tracks",null,{trTab:d.trtab});return}
if(d.trf){TRS[d.trf]=TRS[d.trf]==d.v?"":d.v;draw();return}
if(d.trside){TRS.side=d.trside;draw();return}
if(d.tropen!=null){TRS.open=d.tropen;TRS.show=false;draw();const p=document.getElementById(TRS.tab=="mgmt"?"trbrief":"trprac");if(p)p.scrollIntoView({behavior:"instant",block:"start"});return}
if(b.hasAttribute("data-trshow")){TRS.show=!TRS.show;draw();return}
if(b.hasAttribute("data-trq")){const ids=new Set(trCases(t=>t.sectors.includes(TRS.sec)).map(c=>c.id));startQuiz(q=>q.r.some(r=>ids.has(r)),TRS.sec+" cases");return}
});
document.addEventListener("input",e=>{const t=e.target;if(t.dataset&&t.dataset.trnote)TRS.notes[t.dataset.trnote]=t.value});
