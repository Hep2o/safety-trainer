/* Timeline page and the horizontal scrolling timeline. */
Object.assign(views,{
timeline(){const cs=D.cases.filter(c=>TK.acc&&(tsec=="All"||c.sector==tsec)),ms=tsec=="All"?D.ms.filter(m=>TK[MK[m.k]]&&(!ukOnly||m.j=="UK")):[],ev=cs.map(c=>({y:c.year,c})).concat(ms.map(m=>({y:m.y,m}))).sort((a,b)=>a.y-b.y||(a.c?-1:1)),y0=1900,y1=2027,pc=y=>(100*(y-y0)/(y1-y0)).toFixed(2);let dec=0;
const tog=(k,l)=>`<button data-tk="${k}" class="${TK[k]?"on":""}">${l}</button>`;
return`<h1 style="font-size:clamp(28px,5vw,44px)">From the Industrial Revolution to today</h1><p class="mut">${D.cases.length} accidents, ${D.ms.filter(m=>m.k=="law").length} laws and the eras that shaped them. Swipe the timeline sideways and tap anything for a quick look. The full list is below.</p>
${hz()}
<div class="seg">${tog("acc","Accidents")}${tog("law","Laws")}${tog("rep","Reports")}${tog("the","Theory and standards")}<button data-uk class="${ukOnly?"go":""}">UK law story</button></div>
<div class="seg"><button data-tsec="All" class="${tsec=="All"?"on":""}">All sectors</button>${SORD.filter(s=>D.cases.some(c=>c.sector==s)).map(s=>`<button data-tsec="${esc(s)}" class="${tsec==s?"on":""}"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${SC[s]};margin-right:6px"></span>${esc(s)}</button>`).join("")}</div>
${tsec!="All"?'<p class="sm mut">Laws and reports are shown when all sectors are selected.</p>':""}
<ol class="tl" style="margin-top:12px">${ev.map(e=>{const d=e.y<1900?Math.floor(e.y/10)*10:Math.floor(e.y/10)*10,hd=d!=dec?(dec=d,`<li style="border-left-color:transparent;padding-left:0;margin-top:10px"><h2 style="font-size:24px;color:var(--mut)">${d}s</h2></li>`):"";
if(e.c){const c=e.c;return hd+`<li id="tl-${c.id}" class="tc" style="padding-bottom:20px;--c:${SC[c.sector]}"><div class="kick">${esc(c.date)}. <span style="color:${SC[c.sector]}">${esc(c.sector)}</span></div><h3 style="font-size:21px;margin:4px 0"><a class="lk" href="#${c.id}">${esc(c.title)}</a></h3><p style="margin:0 0 6px">${L(first(c.summary),c.id)}</p><div>${c.lenses.slice(0,2).map(l=>chip(l[0])).join("")}<button data-qref="${c.id}" style="min-height:36px;padding:4px 12px;border-radius:999px;font-size:14px">Quiz</button></div></li>`}
const m=e.m;return hd+`<li class="ms k-${m.k}${m.j=="UK"?" uk":""}" style="padding-bottom:14px"><div class="${m.k=="law"?"":"sm"}"><b>${m.y}</b> <span class="pill${m.k=="law"&&m.j=="UK"?" ukp":""}">${esc(MLAB(m))}</span> ${L(m.t,m.id)}${m.v===0?' <span class="mut sm">(to verify)</span>':""} ${m.id?chip(m.id):""}</div></li>`}).join("")}</ol>`}
});
function hz(){const y0=1760,y1=2030,W=(y1-y0)*PX,X=y=>(y-y0)*PX,dt=HZD;
const lanes=(it,w,max)=>{const end=[];return it.map(o=>{let l=end.findIndex(e=>o.x>=e+6);if(l<0){if(end.length<max){l=end.length;end.push(-1e9)}else{l=end.indexOf(Math.min(...end))}}end[l]=o.x+w;return l})};
const lb=(k,l)=>`<button class="chip${HL[k]?" on":""}" data-hl="${k}" aria-pressed="${!!HL[k]}">${l}</button>`;
const ctl=`<div class="hz-ctl"><button data-hzshow aria-expanded="${!HZH}">${HZH?"Show timeline":"Hide timeline"}</button>${HZH?"":`<button data-hz="-1" aria-label="Earlier">‹</button><button data-hz="1" aria-label="Later">›</button><button data-zoom="-1" aria-label="Zoom out">−</button><button data-zoom="1" aria-label="Zoom in">+</button><button data-hzd class="${dt?"on":""}" aria-pressed="${dt}">Detail</button><span class="sm mut">Show</span>${lb("era","Eras")}${lb("first","Firsts")}${lb("acc","Accidents")}${lb("law","Laws")}`}</div>`;
if(HZH)return ctl;
let y=6,out="";
if(HL.era){const EH=dt?22:14,G=3,rE=[],rows=new Map();[...ER.eras].sort((a,b)=>a.a-b.a).forEach(e=>{const st=X(e.a),en=Math.max(X(Math.min(e.b,y1)),st+(e.n.length*(dt?7:6)+(dt?90:70)));let r=rE.findIndex(v=>st>=v+6);if(r<0){r=rE.length;rE.push(0)}rE[r]=en;rows.set(e,r)});
out+=ER.eras.map(e=>`<div class="hz-era${dt?"":" sm"}" title="${esc(e.t)}" style="left:${X(e.a)}px;width:${X(Math.min(e.b,y1))-X(e.a)}px;top:${y+rows.get(e)*(EH+G)}px;height:${EH}px;--e:${e.c}"><span>${esc(e.n)}, ${e.a}${e.b<2030?" to "+e.b:" on"}</span></div>`).join("");y+=rE.length*(EH+G)+6}
const AXfirst=y;let fH=0,fi=[],fl=[];
if(HL.first){const fw=dt?150:118,LH=dt?32:16,N=dt?3:2;fi=ER.firsts.map(f=>({x:X(f.y),f}));fl=lanes(fi,fw,N);fH=Math.max(...fl)+1;fH=fH*LH+6;y+=fH;}
const AX=y+4;
if(HL.first){const LH=dt?32:16;out+=fi.map((o,k)=>`<button class="hz-first${dt?"":" sm"}" data-first="${ER.firsts.indexOf(o.f)}" title="${o.f.y}. ${esc(o.f.t)}" style="left:${o.x}px;top:${AXfirst+fl[k]*LH}px;height:${AX-AXfirst-fl[k]*LH}px"><span>${o.f.y}. ${esc(o.f.t)}</span></button>`).join("")}
const step=PX<24?20:10;out+=`<div class="hz-axis" style="top:${AX}px"></div>`;for(let yy=1760;yy<=2030;yy+=step)out+=`<span class="hz-tk" style="left:${X(yy)}px;top:${AX}px"><b>${yy}</b></span>`;
y=AX+28;
const mi=D.ms.filter(m=>TK[MK[m.k]]&&(!ukOnly||m.j=="UK")).map(m=>({x:X(m.y),m}));
if(HL.law&&!dt){out+=mi.map(o=>{const m=o.m,n=D.ms.indexOf(m);return`<button class="hz-lt k-${m.k}${m.j=="UK"?" uk":""}" ${m.id?`data-peek="${m.id}"`:`data-msi="${n}"`} title="${m.y}. ${esc(m.t)}" aria-label="${m.y}. ${esc(m.t)}" style="left:${o.x-4}px;top:${y}px"></button>`}).join("");y+=22}
if(HL.acc){const cw=dt?158:116,cH=dt?60:24,ci=D.cases.map(c=>({x:X(c.year),c})),cl=lanes(ci,cw,dt?12:9);
out+=ci.map((o,k)=>{const c=o.c,on=TK.acc&&(tsec=="All"||c.sector==tsec);return dt?`<button class="hz-c" data-peek="${c.id}" style="left:${o.x}px;top:${y+cl[k]*cH}px;width:${cw}px;--c:${SC[c.sector]};opacity:${on?1:.18}"><span class="t1"><b>${c.year}</b> ${esc(c.short)}</span><small>${esc(c.sector)}</small></button>`:`<button class="hz-p" data-peek="${c.id}" title="${c.year}. ${esc(c.title)}, ${esc(c.sector)}" style="left:${o.x}px;top:${y+cl[k]*cH}px;width:${cw}px;--c:${SC[c.sector]};opacity:${on?1:.18}"><b>${c.year}</b> ${esc(c.short)}</button>`}).join("");y+=(Math.max(...cl)+1)*cH+8}
if(HL.law&&dt){const mw=150,mH=50,ml=lanes(mi,mw,14);out+=`<div class="hz-lab" style="top:${y}px">Laws, reports and theory</div>`;y+=20;out+=mi.map((o,k)=>{const m=o.m,n=D.ms.indexOf(m);return`<button class="hz-m k-${m.k}${m.j=="UK"?" uk":""}" ${m.id?`data-peek="${m.id}"`:`data-msi="${n}"`} title="${esc(m.t)}" style="left:${o.x}px;top:${y+ml[k]*mH}px;width:${mw}px"><span class="t2"><b>${m.y}</b> ${esc(m.t.split(". ")[0])}</span></button>`}).join("");y+=(Math.max(0,...ml)+1)*mH}
const H=y+10;
return ctl+`<div class="hz-jump"><span class="sm mut">Jump to</span>${ER.eras.map(e=>`<button class="chip" data-era="${e.a}" style="min-height:34px"><i style="background:${e.c}"></i>${esc(e.n)}</button>`).join("")}</div>
<div class="hz" id="hs" tabindex="0" aria-label="Scrolling timeline from 1760 to today"><div class="hz-in" style="width:${W}px;height:${H}px">${out}</div></div>
<p class="sm mut" style="margin:6px 0 0">${dt?"":"Laws are the small marks under the dates, dark for UK law. "}Drag or swipe sideways. Tap anything for a quick look.</p>`}
