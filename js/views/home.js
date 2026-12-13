/* Home: route map, stats, case and term of the day. */
Object.assign(views,{
home(){const cd=D.cases[dayIdx()%D.cases.length],td=D.terms[(dayIdx()*7)%D.terms.length],due=fcards().filter(c=>(S.box[c.k]||1)<=2).length,tot=Q.filter(q=>S.qok[q.id]).length,rc=RevisionStore.counts(),wq=rc.mcqs+rc.cases;
return`<section class="hero"><div><h1>Your route through system safety</h1><p>Eight stops from first principles and the law to the accidents that rewrote the rules. Every term, theory and case links to the next.</p>
<div class="stats"><div><b>${streak()}</b><small>day streak</small></div><div><b>${tot}</b><small>of ${Q.length} questions mastered</small></div><div><b>${S.xp}</b><small>XP</small></div></div>
<button class="go" data-quick>Quick 10, mixed</button> <button data-scen>Applied scenarios</button> <button data-weak>Review Weak Areas${wq?` (${wq})`:""}</button></div>
<ol class="route">${ST.map(([k,n,tp],i)=>{const p=mast(tp);return`<li><button class="st" style="--p:${p}" data-stop="${k}" aria-label="${n}, ${p} percent"><span>${p}%</span></button><button class="nm" data-stop="${k}"><b>${i+1}. ${n}</b><small>${topicQs(tp).length} questions${k=="theory"?`, ${D.theories.length} theories`:k=="cases"?`, ${D.cases.length} cases`:`, ${D.terms.filter(t=>t.module==k).length} terms`}</small></button></li>`}).join("")}</ol></section>
<div class="today"><div class="card"><div class="kick">Case of the day</div><h3><a class="lk" href="#${cd.id}">${esc(cd.title)}</a></h3><p class="sm">${L(cd.summary,cd.id)}</p><button data-qref="${cd.id}">Quiz this case</button></div>
<div class="card"><div class="kick">Term of the day</div><h3><a class="lk" href="#${td.id}">${esc(td.term)}</a></h3><p class="sm">${L(td.e.plain,td.id)}</p><button data-qref="${td.id}">Quiz this term</button></div>
<div class="card"><div class="kick">Flashcards</div><h3>${due} cards need work</h3><p class="sm mut">Cards in boxes 1 and 2 come round first. Answer them to move them up.</p><button data-fc-go>Open flashcards</button></div></div>`}
});
