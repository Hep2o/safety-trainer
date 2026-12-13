/* Accident theory list and theory pages. */
Object.assign(views,{
theory(){return`<h1 style="font-size:clamp(28px,4vw,40px)">Accident theory</h1><p class="mut">${D.theories.length} lenses for explaining why accidents happen. Each one is applied to real cases.</p><div class="grid3">${D.theories.map(t=>`<a class="card tile" href="#${t.id}"><span class="pill">${esc(t.who)}, ${esc(t.year)}</span><h3>${esc(t.name)}</h3><p class="sm mut" style="margin:0">${esc(t.idea)}</p></a>`).join("")}</div>`},
theoryd(t){const cs=D.cases.filter(c=>c.lenses.some(l=>l[0]==t.id));
return`<div class="two dt"><div class="card"><span class="pill">${esc(t.who)}, ${esc(t.year)}</span><h1>${esc(t.name)}</h1>${pbar(t.id)}<p class="big">${L(t.idea,t.id)}</p>${linkRow(t.id,cs.map(c=>c.id),qFor(t.id).length,"theory")}${DG.forId(t.id)}
<div class="sec"><h2>Key ideas</h2><ul class="pts">${t.key.map(k=>`<li>${L(k,t.id)}</li>`).join("")}</ul></div>
<div class="sec"><h2>In defence practice</h2><p>${L(t.use,t.id)}</p></div><div class="sec"><h2>Critique</h2><p>${L(t.critique,t.id)}</p></div>
<div class="sec"><h2>Applied to cases</h2>${cs.map(c=>`<div class="lens"><a class="lk" href="#${c.id}" data-peek="${c.id}"><b>${esc(c.short)}</b></a>. ${L(c.lenses.find(l=>l[0]==t.id)[1],t.id)}</div>`).join("")||'<p class="mut">No case uses this lens yet.</p>'}</div>
${pnote(t.id)}<p class="mut sm">Source ${esc(t.src)}.</p></div><div>${side(t.id,qFor(t.id).length,[["Connected terms",t.rel],["Cases",t.cases]])}</div></div>`}
});
