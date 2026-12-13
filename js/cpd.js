/* CPD log: study time, topics, UK-SPEC tags and export. */
let LASTACT=Date.now();["click","keydown","input","scroll","touchstart"].forEach(t=>window.addEventListener(t,()=>{LASTACT=Date.now()},{passive:true}));
const cpdDay=()=>{const k=isoDay();return S.cpd[k]=Object.assign({m:0,v:{},q:0,qc:0,calc:0,lab:0,exam:0,r:""},S.cpd[k]||{})};
setInterval(()=>{if(document.visibilityState=="visible"&&Date.now()-LASTACT<5*60e3){cpdDay().m+=.5;save()}},30e3);
const cpdQ=(ok,kd)=>{const d=cpdDay();if(kd)d[kd]=(d[kd]||0)+1;else{d.q++;if(ok)d.qc++}};
const CPDT={term:null,theory:"Accident theory",case:"Case studies",timeline:"Timeline and history",tools:"Tools and cheat sheets",confusion:"Confusion cards"};
function cpdView(){const h=location.hash.slice(1),r=ALL[h];let n=null;if(r)n=r.k=="term"?(ST.find(s=>s[0]==r.o.module)||[0,"Glossary"])[1]:CPDT[r.k];else n=CPDT[h]||null;if(!n)return;const d=cpdDay();d.v[n]=(d.v[n]||0)+1;save()}
window.addEventListener("hashchange",cpdView);
const SPEC={A:"Knowledge and understanding",B:"Design and development",E:"Professional commitment, including safety and law"};
function cpdTags(d){const v=Object.keys(d.v),t=new Set();const has=a=>a.some(x=>v.includes(x));if(has(["Foundations","Accident theory","Reliability and integrity","Analysis methods","Timeline and history"])||d.q||d.calc)t.add("A");if(has(["Analysis methods","Safety case","Reliability and integrity","Tools and cheat sheets"])||d.calc||d.lab)t.add("B");if(has(["Law and regulation","Defence framework","Case studies","Safety case"])||d.exam)t.add("E");return[...t].sort()}
const pl=(n,w)=>`${n} ${w}${n==1?"":"s"}`;const cpdAct=d=>[d.q?`${pl(d.q,"quiz question")} (${d.qc} correct)`:"",d.calc?pl(d.calc,"calculation drill"):"",d.lab?pl(d.lab,"practice exercise"):"",d.exam?`${d.exam} mock exam${d.exam>1?"s":""}`:""].filter(Boolean).join(", ");
const cpdTop=d=>Object.entries(d.v).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`${k} (${n})`).join(", ");
const cpdRows=()=>Object.entries(S.cpd).filter(([,d])=>d.m>=1||d.q||d.calc||d.lab||d.exam||Object.keys(d.v).length).sort((a,b)=>b[0].localeCompare(a[0]));
function cpdExport(f){const rows=cpdRows().slice().reverse(),tot=Math.round(rows.reduce((a,[,d])=>a+d.m,0));
if(f=="csv"){const q=s=>`"${String(s).replace(/"/g,'""')}"`;return["Date,Minutes,Topics,Activities,UK-SPEC,Reflection",...rows.map(([k,d])=>[k,Math.round(d.m),q(cpdTop(d)),q(cpdAct(d)),q(cpdTags(d).join(" ")),q(d.r||"")].join(","))].join("\r\n")}
if(f=="md")return`# CPD record. Safety engineering self-study\n\nTotal ${tot} minutes across ${pl(rows.length,"day")}.\n\n| Date | Minutes | Topics | Activities | UK-SPEC | Reflection |\n|---|---|---|---|---|---|\n`+rows.map(([k,d])=>`| ${nice(k)} | ${Math.round(d.m)} | ${cpdTop(d)||"None"} | ${cpdAct(d)||"Reading"} | ${cpdTags(d).join(", ")} | ${(d.r||"").replace(/\|/g,"/")} |`).join("\n")+`\n\nUK-SPEC key. A ${SPEC.A}. B ${SPEC.B}. E ${SPEC.E}.\n`;
return`CPD record. Safety engineering self-study\nTotal ${tot} minutes across ${pl(rows.length,"day")}.\n\n`+rows.map(([k,d])=>`${nice(k)}. ${Math.round(d.m)} minutes. UK-SPEC ${cpdTags(d).join(", ")||"none"}.\nTopics. ${cpdTop(d)||"None recorded"}.\nActivities. ${cpdAct(d)||"Reading and review"}.\n${d.r?`Reflection. ${d.r}\n`:""}`).join("\n")+`\nUK-SPEC key. A ${SPEC.A}. B ${SPEC.B}. E ${SPEC.E}.\n`}
let DLNS=null;try{if(window.claude&&typeof claude.use=="function")claude.use("downloads").then(n=>{DLNS=n}).catch(()=>{})}catch(e){}
function dl(name,text,type,cb){if(DLNS){DLNS.save({filename:name,data:text}).then(()=>cb&&cb("Saved."),er=>cb&&cb(er&&er.code=="declined"?"Save cancelled.":"Saving a file is not available here. Use copy instead."));return}
try{const b=new Blob([text],{type});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800);cb&&cb("Download started.")}catch(e){cb&&cb("Download was blocked. Use copy instead.")}}
let CPDMSG="";

/* Notes, bookmarks, verification badge, read aloud */
