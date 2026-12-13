/* Practice lab engine. The exercises live in data/labs.json, loaded into LABS by app.js.
   kind "sort": put each row into one of the lab's categories.
   kind "fields": pick the right option for each field; the correct option is listed first in the data and shuffled on screen. */
let LABS=[],LB=null;
const labOf=id=>LABS.find(l=>l.id==id)||LABS[0];
const labItem=()=>labOf(LB.ex).items[LB.i];
const labCount=()=>{const L=labOf(LB.ex),it=labItem();return L.kind=="sort"?it.rows.length:it.f.length};
function labNew(id,i){const L=labOf(id),n=L.items.length;i=((i%n)+n)%n;const it=L.items[i];
LB={ex:L.id,i,sel:{},done:false,ord:L.kind=="sort"?shuf(it.rows.map((_,j)=>j)):it.f.map(f=>shuf(f[1].map((_,k)=>k)))}}
function labV(){if(!LABS.length)return'<p class="mut">The practice lab did not load.</p>';if(!LB)labNew(LABS[0].id,0);
const L=labOf(LB.ex),it=labItem(),X=LB,unit=L.unit[0].toUpperCase()+L.unit.slice(1);
const seg=`<div class="seg">${LABS.map(l=>`<button data-labex="${l.id}" class="${l.id==X.ex?"on":""}">${esc(l.name)} <span class="mono sm">(${l.items.length})</span></button>`).join("")}</div>`;
const res=(ok,ans)=>X.done?`<div class="${ok?"ok":"bad"} sm">${ok?"Correct":"Answer. "+esc(ans)}</div>`:"";
let body=`<div class="kick">${esc(unit)} ${X.i+1} of ${L.items.length}. ${esc(it.t)}</div>${(it.intro||[]).map(([h,v])=>`<p><b>${esc(h)}.</b> ${esc(v)}</p>`).join("")}${it.q?`<p class="big">${esc(it.q)}</p><p class="sm mut">${esc(L.prompt)}</p>`:`<p class="big">${esc(L.prompt)}</p>`}`;
if(L.kind=="sort")body+=X.ord.map(j=>{const[tx,a]=it.rows[j],v=X.sel[j]||"";return`<div class="labrow"><div>${esc(tx)}${res(v==a,a)}</div><select data-labsel="${j}" aria-label="Category for ${esc(tx)}" ${X.done?"disabled":""}><option value="">Choose</option>${L.cats.map(c=>`<option${v==c?" selected":""}>${esc(c)}</option>`).join("")}</select></div>`}).join("");
else body+=it.f.map(([h,os],j)=>{const v=X.sel[j];return`<div class="labrow"><div><b>${esc(h)}</b>${res(v===0,os[0])}</div><select data-labsel="${j}" aria-label="${esc(h)}" ${X.done?"disabled":""}><option value="">Choose</option>${X.ord[j].map(o=>`<option value="${o}"${v===o?" selected":""}>${esc(os[o])}</option>`).join("")}</select></div>`}).join("");
if(X.done)body+=`<p class="sm" style="margin-top:10px">${esc(it.w||L.note||"")}</p><div>${L.links.map(chip).join("")}</div>`;
const cnt=labCount(),filled=Object.values(X.sel).filter(v=>v!==""&&v!=null).length,wl=RevisionStore.getWeakLabs();
return`<div class="card"><h2 style="font-size:24px">Practice lab</h2><p class="mut sm">${LABS.length} areas, ${LABS.reduce((a,l)=>a+l.items.length,0)} hands-on exercises, marked straight away.</p>${seg}${wl.length?`<div class="seg" style="margin:6px 0"><button data-lab-weak class="rev-hot">Review Weak Lab Rows (${wl.length}) →</button></div>`:""}${body}<div class="seg" style="margin-top:12px">${X.done?`<button class="go" data-labnext>Next ${esc(L.unit)}</button><span class="sm"><b>${X.score} of ${cnt}</b> right</span>`:`<button class="go" data-labchk ${filled<cnt?"disabled":""}>Check my answers</button>`}</div><p class="sm mut">${S.lab.c} of ${S.lab.n} exercises fully right so far.</p></div>`}
function labCheck(){const L=labOf(LB.ex),it=labItem();let sc=0;
if(L.kind=="sort")it.rows.forEach(([,a],j)=>{const rk=`${L.id}:${LB.i}:${j}`;if(LB.sel[j]==a){sc++;RevisionStore.removeWeakLab(rk)}else RevisionStore.addWeakLab(rk)});
else it.f.forEach((_,j)=>{const rk=`${L.id}:${LB.i}:${j}`;if(LB.sel[j]===0){sc++;RevisionStore.removeWeakLab(rk)}else RevisionStore.addWeakLab(rk)});
const cnt=labCount();LB.done=true;LB.score=sc;S.lab.n++;if(sc==cnt)S.lab.c++;answer(sc==cnt,sc*3,"lab");draw()}
