/* Diagrams. Self-contained; exposes window.DG. */
/* Diagrams. Inline SVG drawn from theme colours so they work offline and in dark mode. */
(function(){
const E=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");
const F=n=>Math.round(n*10)/10;
const T=(x,y,s,o={})=>{const fs=o.fs||12,lh=o.lh||fs*1.2,ls=String(s).split("|"),a=o.a||"middle";const y0=o.v===false?y:y-(ls.length-1)*lh/2+fs*0.35;
return`<text x="${F(x)}" y="${F(y0)}" font-size="${fs}" text-anchor="${a}"${o.w?` font-weight="${o.w}"`:""}${o.c?` class="${o.c}"`:""}${o.r?` transform="rotate(${o.r} ${F(x)} ${F(y)})"`:""}>${ls.map((l,i)=>`<tspan x="${F(x)}" dy="${i?lh:0}">${E(l)}</tspan>`).join("")}</text>`};
const B=(x,y,w,h,s,o={})=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r==null?6:o.r}" class="${o.c||"bx"}"${o.st?` style="${o.st}"`:""}/>`+T(x+w/2,y+h/2,s,{fs:o.fs||11.5,w:o.w,c:o.tc});
const A=(x1,y1,x2,y2,o={})=>{const dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,h=o.h||7,bx=x2-ux*h,by=y2-uy*h,px=-uy*h*.55,py=ux*h*.55,col=o.col||"var(--ink)";
return`<line x1="${F(x1)}" y1="${F(y1)}" x2="${F(bx)}" y2="${F(by)}" stroke="${col}" stroke-width="${o.sw||1.5}"${o.d?` stroke-dasharray="${o.d}"`:""}/><polygon points="${F(x2)},${F(y2)} ${F(bx+px)},${F(by+py)} ${F(bx-px)},${F(by-py)}" fill="${o.hollow?"var(--card)":col}" stroke="${col}" stroke-width="1.2"/>`};
const Ln=(d,o={})=>`<path d="${d}" fill="none" stroke="${o.col||"var(--ink)"}" stroke-width="${o.sw||1.5}"${o.d?` stroke-dasharray="${o.d}"`:""}/>`;
const X=(cx,cy)=>`<circle cx="${cx}" cy="${cy}" r="9" fill="var(--bad)"/>`+Ln(`M${cx-4},${cy-4} L${cx+4},${cy+4} M${cx+4},${cy-4} L${cx-4},${cy+4}`,{col:"#fff",sw:2.2});
const S=(w,h,body,label)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${E(label)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const OR=(cx,cy)=>`<path d="M${cx-15},${cy+13} Q${cx},${cy+5} ${cx+15},${cy+13} Q${cx+14},${cy-4} ${cx},${cy-15} Q${cx-14},${cy-4} ${cx-15},${cy+13} Z" class="bx"/>`+T(cx,cy+4,"OR",{fs:8.5,w:700});
const AND=(cx,cy)=>`<path d="M${cx-15},${cy+13} L${cx-15},${cy} A15,15 0 0 1 ${cx+15},${cy} L${cx+15},${cy+13} Z" class="bx"/>`+T(cx,cy+3,"AND",{fs:8.5,w:700});
const EV=(cx,cy,s)=>`<circle cx="${cx}" cy="${cy}" r="27" class="bx"/>`+T(cx,cy,s,{fs:10});
/* arrow between two boxes centred at p and q with half sizes */
const AB=(p,q,hw,hh,o)=>{const dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,t=Math.min(Math.abs(ux)>1e-6?(hw+5)/Math.abs(ux):1e9,Math.abs(uy)>1e-6?(hh+5)/Math.abs(uy):1e9);return A(p[0]+ux*t,p[1]+uy*t,q[0]-ux*t,q[1]-uy*t,o)};

const D={
tol:{t:"HSE tolerability of risk (R2P2)",c:"Individual risk of death per person per year. Between the two limits a risk is tolerable only once it has been reduced ALARP.",f:["term-tolerability","term-alarp","term-sfairp"],
d(){const hw=y=>110*(290-y)/280,band=(y1,y2,col)=>`<polygon points="${F(120-hw(y1))},${y1} ${F(120+hw(y1))},${y1} ${F(120+hw(y2))},${y2} ${F(120-hw(y2))},${y2}" fill="${col}"/>`;
return S(360,312,band(10,98,"#a3241a")+band(102,208,"#b87a14")+band(212,290,"#1d6b45")
+T(120,52,"Unacceptable",{fs:14,w:700,c:"wt"})+T(120,150,"Tolerable|if ALARP",{fs:13.5,w:700,c:"wt"})
+Ln(`M${F(120+hw(100))},100 H356`,{d:"4 3",sw:1.2})+Ln(`M${F(120+hw(210))},210 H356`,{d:"4 3",sw:1.2})
+T(356,80,"Workers 1 in 1,000|Public 1 in 10,000",{fs:11.5,a:"end"})+T(356,198,"About 1 in 1,000,000",{fs:11.5,a:"end"})
+Ln("M140,252 H226",{col:"var(--mut)",sw:1})+T(356,252,"Broadly acceptable",{fs:12.5,w:700,a:"end"})
+T(180,304,"Individual risk of death per year",{fs:11,c:"mu"}),this.t)}},

bow:{t:"Bow tie",c:"Prevention barriers on the left stop the top event happening. Recovery barriers on the right limit how bad it gets. An escalation factor weakens a barrier.",f:["term-bow-tie"],
d(){let s="";const cy=130,lx=150,rx=210;
s+=T(38,14,"Threats",{fs:11,w:700})+T(112,14,"Prevention",{fs:11,w:700})+T(250,14,"Recovery",{fs:11,w:700})+T(322,14,"Outcomes",{fs:11,w:700});
s+=Ln(`M180,52 V${cy-32}`);
[70,130,190].forEach(y=>{s+=Ln(`M71,${y} L${lx},${cy} M${rx},${cy} L289,${y}`)});
s+=B(145,26,70,26,"Hazard",{fs:12,w:700});
s+=`<circle cx="180" cy="${cy}" r="32" class="bx" style="stroke:var(--acc);stroke-width:2.5"/>`+T(180,cy,"Top|event",{fs:12,w:700});
[70,130,190].forEach((y,i)=>{s+=B(4,y-16,67,32,"Threat "+(i+1),{fs:11})+B(289,y-16,67,32,"Outcome "+(i+1),{fs:11});
[96,124].forEach((x,j)=>{const yy=y+(cy-y)*(x-71)/(lx-71),weak=i==2&&j==1;s+=`<rect x="${x-4}" y="${F(yy-12)}" width="8" height="24" rx="2" fill="${weak?"var(--card)":"var(--acc)"}" stroke="var(--acc)" stroke-width="1.6"${weak?' stroke-dasharray="3 2"':""}/>`});
[236,262].forEach(x=>{const yy=cy+(y-cy)*(x-rx)/(289-rx);s+=`<rect x="${x-4}" y="${F(yy-12)}" width="8" height="24" rx="2" fill="var(--ok)"/>`})});
s+=B(76,214,96,30,"Escalation factor",{fs:10.5,st:"stroke:var(--bad)"})+A(124,214,124,164,{col:"var(--bad)"});
s+=T(180,266,"Orange bars prevent. Green bars recover. Dashed bar is weakened.",{fs:10,c:"mu"});
return S(360,276,s,this.t)}},

ftaeta:{t:"Fault tree and event tree",c:"A fault tree works backwards from one top event through AND and OR gates. An event tree works forwards from one initiating event as each safety function works or fails.",f:["term-fta","term-eta"],
d(){let s=T(180,12,"Fault tree. Top down. What could cause it?",{fs:11.5,w:700});
s+=Ln("M180,54 V73 M180,99 V112 H100 V125 M180,112 H270 V127 M100,153 V164 H60 V171 M100,164 H140 V171");
s+=B(110,24,140,30,"Top event|Loss of braking",{fs:10.5})+OR(180,88)+AND(100,140)+EV(60,198,"Pump A|fails")+EV(140,198,"Pump B|fails")+EV(270,154,"Fluid|leak");
s+=T(230,206,"Both pumps must fail (AND)|or the fluid leaks (OR)",{fs:9.5,a:"start",c:"mu"});
s+=Ln("M10,236 H350",{col:"var(--line)",sw:1});
s+=T(180,254,"Event tree. Left to right. What happens next?",{fs:11.5,w:700});
s+=T(135,276,"Alarm",{fs:10.5,w:700})+T(210,276,"Sprinkler",{fs:10.5,w:700})+T(300,276,"Outcome",{fs:10.5,w:700});
s+=Ln("M76,350 H100 M100,312 V388 M100,312 H170 M100,388 H170 M170,294 V330 M170,294 H250 M170,330 H250 M170,370 V406 M170,370 H250 M170,406 H250");
s+=B(4,332,72,36,"Fire|starts",{fs:11,w:700});
s+=T(135,305,"works",{fs:9.5,c:"mu"})+T(135,381,"fails",{fs:9.5,c:"mu"})+T(210,288,"works",{fs:9.5,c:"mu"})+T(210,324,"fails",{fs:9.5,c:"mu"})+T(210,364,"works",{fs:9.5,c:"mu"})+T(210,400,"fails",{fs:9.5,c:"mu"});
[[294,"Out fast, minor"],[330,"Damage, all out"],[370,"Out, found late"],[406,"Major fire, harm"]].forEach(([y,t],i)=>{s+=`<circle cx="254" cy="${y}" r="3" fill="${i==3?"var(--bad)":"var(--ink)"}"/>`+T(261,y,t,{fs:10.5,a:"start"})});
return S(360,420,s,this.t)}},

gsn:{t:"GSN argument and the same idea in CAE",c:"GSN calls the top claim a Goal and the evidence a Solution. CAE uses Claim, Argument and Evidence for the same structure.",f:["term-gsn","term-cae"],
d(){let s="";
s+=A(265,28,279,28,{hollow:1})+A(180,48,180,69)+A(180,106,95,129)+A(180,106,265,129)+A(95,168,95,177)+A(265,168,265,177);
s+=B(95,8,170,40,"G1 System is|acceptably safe",{fs:11,r:0});
s+=`<rect x="280" y="12" width="76" height="32" rx="16" class="bx"/>`+T(318,28,"C1 Defined|use",{fs:10});
s+=`<path d="M108,106 L124,70 L262,70 L246,106 Z" class="bx"/>`+T(185,88,"S1 Argue over|each hazard",{fs:11});
s+=B(30,130,130,38,"G2 Hazard H1|controlled",{fs:10.5,r:0})+B(200,130,130,38,"G3 Hazard H2|controlled",{fs:10.5,r:0});
s+=`<circle cx="95" cy="207" r="29" class="bx"/>`+T(95,207,"Sn1 FTA|result",{fs:10})+`<circle cx="265" cy="207" r="29" class="bx"/>`+T(265,207,"Sn2 Test|report",{fs:10});
s+=T(180,256,"Rectangle Goal. Parallelogram Strategy.|Circle Solution. Rounded box Context.",{fs:10,c:"mu"});
s+=Ln("M10,276 H350",{col:"var(--line)",sw:1})+T(180,292,"The same idea in CAE",{fs:11,w:700});
s+=B(8,304,96,30,"Claim",{fs:11.5,w:700})+B(132,304,96,30,"Argument",{fs:11.5,w:700})+B(256,304,96,30,"Evidence",{fs:11.5,w:700})+Ln("M104,319 H132 M228,319 H256");
s+=T(56,348,"GSN Goal",{fs:10,c:"mu"})+T(180,348,"GSN Strategy",{fs:10,c:"mu"})+T(304,348,"GSN Solution",{fs:10,c:"mu"});
return S(360,358,s,this.t)}},

bath:{t:"Bathtub curve",c:"Failure rate falls as early defects are found, stays roughly constant through useful life, then rises with wear. MTBF equals 1 divided by the failure rate only in the flat part.",f:["term-failure-rate","term-mtbf"],
d(){let s=Ln("M40,14 V200 H352")+Ln("M125,20 V200 M265,20 V200",{d:"4 4",col:"var(--mut)",sw:1});
s+=Ln("M45,30 C65,115 90,148 125,150 L265,150 C300,150 322,118 342,34",{col:"var(--acc)",sw:3});
s+=T(195,136,"Constant λ, MTBF = 1/λ",{fs:11,w:700})+T(84,178,"Infant|mortality",{fs:10.5})+T(195,178,"Useful life",{fs:10.5})+T(305,178,"Wear out",{fs:10.5});
s+=T(20,108,"Failure rate λ",{fs:11,r:-90})+T(196,218,"Time in service",{fs:11});
return S(360,228,s,this.t)}},

rbd:{t:"Series and parallel reliability",c:"In series every block must work, so reliability multiplies down. In parallel the system only fails if every block fails.",f:["term-rbd"],
d(){let s=T(10,16,"Series. Both must work",{a:"start",fs:12,w:700,v:false});
s+=Ln("M12,50 H348")+`<circle cx="12" cy="50" r="4" fill="var(--ink)"/><circle cx="348" cy="50" r="4" fill="var(--ink)"/>`+B(90,32,70,36,"A|0.9",{fs:11.5,w:700})+B(200,32,70,36,"B|0.9",{fs:11.5,w:700});
s+=T(180,90,"R = 0.9 × 0.9 = 0.81",{fs:12.5,w:700});
s+=T(10,124,"Parallel. Either one is enough",{a:"start",fs:12,w:700,v:false});
s+=Ln("M12,185 H60 M60,155 V215 M60,155 H300 M60,215 H300 M300,155 V215 M300,185 H348")+`<circle cx="12" cy="185" r="4" fill="var(--ink)"/><circle cx="348" cy="185" r="4" fill="var(--ink)"/>`;
s+=B(145,137,70,36,"A|0.9",{fs:11.5,w:700})+B(145,197,70,36,"B|0.9",{fs:11.5,w:700});
s+=T(180,252,"R = 1 − (0.1 × 0.1) = 0.99",{fs:12.5,w:700})+T(180,274,"0.1 is the chance that each block fails",{fs:10.5,c:"mu"});
return S(360,284,s,this.t)}},

hoc:{t:"Hierarchy of control",c:"The higher controls remove or reduce the hazard itself. The lower ones rely on people doing the right thing every time.",f:["term-mitigation","term-residual-risk"],
d(){let s="";const cols=["#ff4f00","#e0561e","#c45d36","#a3614a","#7f645e"],lab=["Eliminate","Substitute","Engineering controls","Administrative","PPE"];
for(let i=0;i<5;i++){const y1=10+i*42,y2=y1+40,w1=(300-50*i)/2;const ww2=(300-50*i-50*40/42)/2;
s+=`<polygon points="${F(205-w1)},${y1} ${F(205+w1)},${y1} ${F(205+ww2)},${y2} ${F(205-ww2)},${y2}" fill="${cols[i]}"/>`+T(205,y1+20,lab[i],{fs:12.5,w:700,c:"wt"})}
s+=A(22,212,22,14,{sw:2})+T(36,112,"More effective",{fs:11,r:-90,c:"mu"});
s+=T(180,232,"Top levels remove the hazard. Bottom levels rely on people.",{fs:10.5,c:"mu"});
return S(360,242,s,this.t)}},

chain:{t:"From cause to harm",c:"A cause creates the hazard. The hazard can become an accident. The accident does harm. A barrier can break the chain at each step.",f:["term-hazard","term-harm","term-accident"],
d(){let s="";const xs=[0,96,192,288],h=["Cause","Hazard","Accident","Harm"],b=["Frayed|hydraulic|hose","Loss of|hydraulic|pressure","Loss of|control,|crash","Injury|or death"];
xs.forEach((x,i)=>{s+=T(x+36,14,h[i],{fs:11.5,w:700});if(i<3)s+=A(x+72,63,x+96,63)});
xs.forEach((x,i)=>{s+=B(x,28,72,70,b[i],{fs:10.5})});
[84,180,276].forEach((x,i)=>{s+=`<rect x="${x-4}" y="22" width="8" height="82" rx="2" fill="var(--acc)"/>`+T(x,118,["Prevent","Control","Protect"][i],{fs:10,w:700})});
s+=T(180,146,"The hazard is the state before anything goes wrong.|Harm is the damage done.",{fs:10.5,c:"mu"});
return S(360,166,s,this.t)}},

dh:{t:"Duty holder chain",c:"Duty holders own Risk to Life, with more serious risks held higher up. The delivery team, and the TAA in the air domain, supply evidence and advice but do not accept the risk.",f:["term-duty-holder"],
d(){let s="";const hw=y=>110*(y-30)/220,band=(y1,y2,col)=>`<polygon points="${F(115-hw(y1))},${y1} ${F(115+hw(y1))},${y1} ${F(115+hw(y2))},${y2} ${F(115-hw(y2))},${y2}" fill="${col}"/>`;
s+=band(30,98,"#ff4f00")+band(102,173,"#c45d36")+band(177,250,"#7f645e");
s+=T(115,16,"Senior Duty Holder",{fs:11,w:700})+T(115,80,"SDH",{fs:12,w:700,c:"wt"})+T(115,140,"Operating|Duty Holder|ODH",{fs:10.5,w:700,c:"wt"})+T(115,215,"Delivery Duty Holder|DDH",{fs:11,w:700,c:"wt"});
s+=A(236,96,236,38,{col:"var(--mut)"})+T(244,66,"More serious|risk held|higher up",{fs:10,a:"start"});
s+=B(262,124,94,50,"Delivery team|and TAA (air)",{fs:10.5})+A(262,149,184,149,{d:"4 3"})+T(222,140,"Evidence",{fs:9.5,c:"mu"});
s+=T(180,272,"Duty holders own and accept Risk to Life.|Delivery teams and the TAA inform, they do not accept.",{fs:10.5,c:"mu"});
return S(360,292,s,this.t)}},

cadmid:{t:"Safety across CADMID",c:"Typical safety activity in each phase. Exact products vary by project and domain.",f:["term-cadmid"],
d(){let s="";const rows=[["Concept","PHA and HAZID,|safety requirements set"],["Assessment","Safety plan agreed,|hazard log opened"],["Demonstration","Hazard analysis,|safety case grows"],["Manufacture","Verification evidence,|safety case report"],["In-service","FRACAS feeds the hazard log,|safety case kept live"],["Disposal","Disposal hazards assessed,|log closed out"]];
rows.forEach(([p,t],i)=>{const y=8+i*42;s+=`<polygon points="4,${y} 106,${y} 120,${y+17} 106,${y+34} 4,${y+34}" fill="var(--acc)" fill-opacity="${1-i*.11}"/>`+T(58,y+17,p,{fs:11,w:700,c:"wt"})+T(130,y+17,t,{fs:11,a:"start"})});
s+=T(180,272,"CADMIT swaps Disposal for Termination for services",{fs:10.5,c:"mu"});
return S(360,282,s,this.t)}},

spf:{t:"Single point and common cause failure",c:"A single point of failure has no backup. A common cause failure defeats the backup because one shared event hits every channel at once.",f:["term-spf","term-ccf"],
d(){let s=T(10,16,"Single point of failure",{a:"start",fs:12,w:700,v:false});
s+=A(70,50,150,50)+A(210,50,290,50,{d:"4 3",col:"var(--mut)"})+B(10,34,60,32,"Input",{fs:11})+B(150,34,60,32,"Pump",{fs:11,w:700})+B(290,34,60,32,"Output",{fs:11})+X(210,34);
s+=T(180,90,"One item fails and the only path is lost",{fs:10.5,c:"mu"});
s+=T(10,124,"Common cause failure",{a:"start",fs:12,w:700,v:false});
s+=`<rect x="130" y="134" width="100" height="116" rx="8" fill="var(--bad)" fill-opacity=".1" stroke="var(--bad)" stroke-dasharray="5 4"/>`;
s+=Ln("M70,192 H100 M100,160 V224 M100,160 H150 M100,224 H150 M210,160 H260 M210,224 H260 M260,160 V224 M260,192 H290");
s+=B(10,176,60,32,"Input",{fs:11})+B(150,144,60,32,"Channel A",{fs:10})+B(150,208,60,32,"Channel B",{fs:10})+B(290,176,60,32,"Output",{fs:11})+X(210,144)+X(210,208);
s+=T(180,272,"One shared cause, such as a flooded bay or the|same software bug, takes out both channels",{fs:10.5,c:"mu"});
return S(360,292,s,this.t)}},

fracas:{t:"FRACAS loop",c:"Failures found in service are reported, analysed to root cause and fixed, and what is learned flows back into the hazard log and safety case.",f:["term-fracas"],
d(){const P=[-90,-18,54,126,198].map(a=>[180+105*Math.cos(a*Math.PI/180),150+105*Math.sin(a*Math.PI/180)]),lab=["Defect in|service","Report|raised","Root cause|analysis","Corrective|action","Hazard log,|safety case|updated"];
let s="";P.forEach((p,i)=>{s+=AB(p,P[(i+1)%5],52,22,{col:"var(--acc)",sw:2})});
P.forEach((p,i)=>{s+=B(F(p[0]-52),F(p[1]-22),104,44,lab[i],{fs:10.5,w:i==0?700:null})});
s+=T(180,152,"FRACAS|closed loop",{fs:13,w:700});
return S(360,274,s,this.t)}},

swiss:{t:"Swiss cheese model",c:"Each slice is a layer of defence with holes in it. Latent conditions sit in the system for a long time. Active failures happen at the sharp end. Harm happens when the holes line up.",f:["theory-swiss-cheese"],
d(){let s="";const holes=[[62,150],[150,70],[80,158],[60,150]];
for(let i=0;i<4;i++){const x=45+i*72;s+=`<polygon points="${x},46 ${x+26},34 ${x+26},174 ${x},186" fill="#f2c14e" stroke="#b8892a" stroke-width="1.2"/>`;
[112].concat(holes[i]).forEach((y,j)=>{s+=`<ellipse cx="${x+13}" cy="${y}" rx="${j?6:7}" ry="${j?9:11}" fill="var(--card)"/>`})}
s+=A(6,112,348,112,{col:"var(--bad)",sw:2.5});
s+=T(6,98,"Hazard",{a:"start",fs:11,w:700,v:false})+T(352,98,"Harm",{a:"end",fs:11,w:700,v:false});
["Organisation","Supervision","Preconditions","Unsafe acts"].forEach((t,i)=>{s+=T(58+i*72,202,t,{fs:9.8})});
s+=Ln("M45,214 V220 H215 V214 M261,214 V220 H287 V214",{col:"var(--mut)"})+T(130,234,"Latent conditions",{fs:11,w:700})+T(274,240,"Active|failures",{fs:11,w:700});
return S(360,258,s,this.t)}},

ras:{t:"Migration to the boundary",c:"Pressure for efficiency and the pull toward least effort push work steadily toward the safety boundary. Safety campaigns push back, but the drift is often invisible until an accident.",f:["theory-rasmussen"],
d(){let s=`<path d="M296,20 Q314,140 296,260 H358 V20 Z" fill="var(--bad)" fill-opacity=".14"/>`;
s+=Ln("M44,20 Q26,140 44,260",{sw:2})+Ln("M44,260 Q170,236 296,260",{sw:2})+Ln("M296,20 Q314,140 296,260",{sw:2.5,col:"var(--bad)"});
s+=T(22,140,"Boundary to economic failure",{fs:10,r:-90})+T(170,276,"Boundary to unacceptable workload",{fs:10})+T(330,140,"Safety boundary, accidents past it",{fs:10,r:90});
s+=A(60,72,178,72,{col:"var(--acc)",sw:2.2})+T(60,60,"Management pressure for efficiency",{a:"start",fs:10,v:false});
s+=A(60,200,172,174,{col:"var(--acc)",sw:2.2})+T(60,224,"Gradient toward least effort",{a:"start",fs:10,v:false});
s+=A(290,104,246,112,{col:"var(--ok)",sw:2})+T(266,88,"Safety|campaigns",{fs:9.5});
s+=`<circle cx="120" cy="150" r="3" fill="var(--mut)"/><circle cx="155" cy="145" r="3.5" fill="var(--mut)"/><circle cx="192" cy="140" r="4.5" fill="var(--mut)"/><circle cx="232" cy="135" r="7" fill="var(--acc)"/>`;
s+=T(232,160,"Operating|point",{fs:10});
return S(360,286,s,this.t)}},

stamp:{t:"STAMP control loop",c:"Accidents come from inadequate control, not just broken parts. A controller acts on its process model. If that model is wrong, or feedback is missing, it can issue an unsafe control action. STPA looks for these.",f:["theory-stamp","term-stpa"],
d(){let s=`<rect x="40" y="10" width="280" height="110" rx="8" class="bx" style="stroke:var(--acc);stroke-width:2"/>`+T(180,28,"Controller",{fs:13,w:700});
s+=B(56,46,118,58,"Control|algorithm",{fs:10.5})+B(186,46,118,58,"Process model|what it believes",{fs:10.5});
s+=B(40,200,280,46,"Controlled process",{fs:13,w:700});
s+=A(110,120,110,200,{sw:2})+A(250,200,250,120,{sw:2});
s+=`<circle cx="110" cy="160" r="9" fill="var(--bad)"/>`+T(110,160,"!",{fs:12,w:700,c:"wt"});
s+=T(94,160,"Control|actions",{a:"end",fs:10.5})+T(258,160,"Feedback",{a:"start",fs:10.5});
s+=T(180,264,"Four kinds of unsafe control action",{fs:11,w:700});
s+=T(180,294,"Not given. Given when unsafe.|Too early, too late or out of order.|Stopped too soon or applied too long.",{fs:10.5,c:"mu"});
return S(360,320,s,this.t)}}
};
const FOR={};Object.keys(D).forEach(k=>D[k].f.forEach(id=>(FOR[id]=FOR[id]||[]).push(k)));
const fig=(k,link)=>{const x=D[k];return`<figure class="dg">${x.d()}<figcaption>${E(x.c)}${link?` <a class="lk" href="#${x.f[0]}">Open ${E(link)}</a>`:""}</figcaption></figure>`};
window.DG={keys:Object.keys(D),title:k=>D[k].t,first:k=>D[k].f[0],html:fig,
forId:id=>(FOR[id]||[]).map(k=>`<div class="sec"><h2>Picture it. ${E(D[k].t)}</h2>${fig(k)}</div>`).join("")};
})();
