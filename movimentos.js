// Boneco 3D próprio: poses-chave por movimento, desenhadas em WebGL. x = frente, y = cima, z = lado direito.
window.MOV=(()=>{
const {sin,cos,PI,sqrt,min,max,acos,abs}=Math,R=PI/180;
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>add(a,b,-1),mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>sqrt(dot(a,a)),nor=a=>{const l=len(a)||1;return mul(a,1/l)},cro=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,t)=>a+(b-a)*t,mixv=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const slerp=(a,b,t)=>{a=nor(a);b=nor(b);const d=min(1,max(-1,dot(a,b))),w=acos(d);if(w<.01)return nor(mixv(a,b,t));if(w>2.9){const o=nor(perp([.35,.9,.12],a)),k=t*2;return k<1?slerp(a,o,k):slerp(o,b,k-1)}const s=sin(w);return add(mul(a,sin((1-t)*w)/s),b,sin(t*w)/s)};
const perp=(v,d)=>sub(v,mul(d,dot(v,d))),esp=v=>[v[0],v[1],-v[2]];
// direção de membro: graus a partir de "para baixo", girando para a frente; o = abertura lateral
const a=(g,o=0)=>[sin(g*R)*cos(o*R),-cos(g*R)*cos(o*R),sin(o*R)];
const L={co:.44,ca:.43,br:.28,an:.265,om:.198,qu:.1};
function ik(o,alvo,l1,l2,polo){let d=sub(alvo,o),D=len(d);const m=l1+l2-.004;if(D>m){d=mul(d,m/D);D=m}const u=nor(d),c=(l1*l1+D*D-l2*l2)/(2*l1*D),h=sqrt(max(0,1-c*c)),p=nor(perp(polo,u));return[add(add(o,u,l1*c),p,l1*h),add(o,d)]}
// --- resolve o esqueleto de uma pose
function osso(P){const t=P.t*R,tb=(P.t+(P.b||0))*R,y=(P.y||0)*R,ro=(P.r||0)*R,gir=(v,g)=>[v[0]*cos(g)+v[2]*sin(g),v[1],-v[0]*sin(g)+v[2]*cos(g)],rol=v=>[v[0],v[1]*cos(ro)-v[2]*sin(ro),v[1]*sin(ro)+v[2]*cos(ro)];
 const G=P.g||0,W=v=>gir(v,G*R),J={};
 const U0=rol([sin(t),cos(t),0]),N0=rol([cos(t),-sin(t),0]),lt=P.lat||0,U1=nor(rol([sin(tb),cos(tb),lt])),Z0=rol([0,0,1]);let N1=rol([cos(tb),-sin(tb),0]),Z1=rol([0,0,1]);Z1=nor(cro(N1,U1));
 if(y){const n=add(mul(N1,cos(y)),Z1,sin(y));Z1=add(mul(Z1,cos(y)),N1,-sin(y));N1=n}
 const p=[P.p[0],P.p[1],P.p[2]||0];J.p=p;J.U0=U0;J.N0=N0;J.Z0=Z0;J.U1=U1;J.N1=N1;J.Z1=Z1;J.m=add(p,U0,.215);J.c=add(J.m,U1,.26);const hn=(P.n||0)*R,Hd=nor(add(mul(U1,cos(hn)),N1,sin(hn)));J.nk=add(J.c,U1,.06);J.hd=add(J.nk,Hd,.15);J.Hd=Hd;
 for(const s of[1,-1]){const k=s>0?'R':'L',v=(n)=>{const e=s<0&&P[n+'L']!==undefined?P[n+'L']:P[n];return e},ms=q=>s>0?q:esp(q),rel=q=>P.w?ms(q):add(add(mul(N1,q[0]),U1,q[1]),Z1,q[2]*s);
  const sh=add(add(J.c,Z1,L.om*s),U1,-.02+(P.sh||0));let el,ha;
  const H=s<0&&P.HL!==undefined?P.HL:s<0&&P.uL!==undefined?null:P.H;
  if(H){const al=s<0&&P.HL?H:ms(H);[el,ha]=ik(sh,al,L.br,L.an,ms(v('e')||[-.5,-.6,.6]))}else{const u=nor(rel(v('u'))),f=nor(rel(v('f')));el=add(sh,u,L.br);ha=add(el,f,L.an)}
  const hp=add(add(p,Z0,L.qu*s),U0,-.04);let kn,ak,fd;const F=s<0&&P.FL!==undefined?P.FL:s<0&&P.cL!==undefined?null:P.F;
  if(F){const al=s<0&&P.FL?F:ms(F);[kn,ak]=ik(hp,al,L.co,L.ca,ms(v('k')||[1,.1,.22]));const fa=(v('fa')||0)*R;fd=ms([cos(fa)*.96,-sin(fa),P.fz??.2])}else{const c=nor(ms(v('c'))),q=nor(ms(v('q')));kn=add(hp,c,L.co);ak=add(kn,q,L.ca);const fa=(v('fa')||0)*R;fd=[-q[1]*cos(fa)+q[0]*sin(fa),q[0]*cos(fa)+q[1]*sin(fa),q[2]*.2]}
  Object.assign(J,{['sh'+k]:sh,['el'+k]:el,['ha'+k]:ha,['hp'+k]:hp,['kn'+k]:kn,['ak'+k]:ak,['fd'+k]:nor(fd),['gr'+k]:add(ha,nor(sub(ha,el)),.055)})}
 if(G)for(const q in J)J[q]=W(J[q]);return J}
const DIR=new Set(['u','f','uL','fL','c','q','cL','qL']);
function entre(A,B,t){const o={...A};for(const k in B){const x=A[k],y=B[k];if(x===undefined){o[k]=typeof y==='number'?y*t:y;continue}if(x===null||y===null||typeof y==='boolean')continue;o[k]=Array.isArray(y)?DIR.has(k)?slerp(x,y,t):y.map((v,i)=>mix(x[i]||0,v,t)):mix(x,y,t)}return o}
// --- cargas: o que está nas mãos ou no corpo
const D=a(4,4),ARM={
 bw:{A:{u:a(8,8),f:a(20,2)},B:{u:a(82,4),f:a(88,-4)}},sd:{A:{u:a(2,7),f:a(4,4)},w:1,eq:['dbn']},kbs:{A:{u:a(2,8),f:a(4,4)},w:1,eq:['kb']},
 bk:{A:{u:[-.42,-.72,.62],f:[.25,.95,.05]},eq:['barB']},fr:{A:{u:[.93,-.08,.1],f:[-.72,.42,-.12]},eq:['barF']},gob:{A:{u:[.42,-.88,.12],f:[.52,.72,-.62]},eq:['gob']},kbg:{A:{u:[.42,-.88,.12],f:[.52,.72,-.62]},eq:['kbg']},zer:{A:{u:[.35,-.92,.1],f:[.9,.35,-.15]},eq:['barE']},fdb:{A:{u:[.7,-.6,.2],f:[-.45,.95,-.05]},eq:['dbn']},
 oh:{A:{u:[.02,1,.35],f:[0,1,.18]},eq:['bar']},pl:{A:{u:[.42,-.88,.12],f:[.62,.55,-.45]},eq:['plate']},hd:{A:{u:a(70,8),f:a(95,-10)},w:1,eq:['pega']},trx:{A:{u:a(45,6),f:a(110,-4)},w:1,eq:['trx']},no:{A:{u:[-.2,-.8,.45],f:[.75,-.2,-.75]}},cr:{A:{u:[.55,-.75,.3],f:[.35,.55,-1]}}};
const C=(l,A,B)=>{const g=ARM[l]||ARM.bw,b=g.B||g.A,x=g.w?{w:1}:{};return{A:{...g.A,...x,...A},B:{...b,...x,...B},eq:[...(g.eq||[])]}};
// --- movimentos
const pe=(x=0,z=.13,y=.08)=>[x,y,z],EM={p:[0,.985],t:3,F:pe()},SUP={p:[.25,.55],t:-90,F:pe(.68,.24),k:[.1,1,.3]},CHAO={p:[.2,.12],t:-90,F:pe(.72,.13),k:[0,1,.12]},SEN={p:[0,.55],t:-8,F:pe(.46,.18),k:[.3,1,.2]},IN=g=>({p:[.12,.55],t:-90+g,F:pe(.56,.24),k:[.1,1,.3]});
const dois=(A,B,o={})=>({K:[A,{...A,...B}],...o});
const T={
squat(o){const c=C(o.l||'bw',{...EM,F:pe(0,o.z||.17),k:[1,0,o.kz||.45],fz:o.z?.6:.4},{p:o.meia?[-.2,.66]:[-.2,.46],t:o.t??(o.l==='bk'?40:26),n:o.l==='bk'?-20:-12,F:pe(0,o.z||.17),k:[1,0,o.kz||.45],fz:o.z?.6:.4});return{K:[c.A,c.B],eq:c.eq,pr:o.pr,h:.25}},
salto(o){const c=C('bw',{...EM,p:[0,1.18],F:pe(0,.13,.32),fa:50},{p:[-.2,.6],t:38,F:pe(0,.13),fa:0});return{K:[{...c.B,u:a(-40,8),f:a(-30,4)},{...c.A,u:a(165,10),f:a(170,4)}],v:1.7,pr:o.pr}},
hack(){const b={p:[-.12,.98],t:-20,F:pe(.2,.15),k:[1,.2,.3],...ARM.fr.A,u:[.35,-.75,.45],f:[-.2,.95,-.1]};return dois(b,{p:[.06,.52]},{pr:['carro'],cam:38})},
legpress(){return dois({p:[-.25,.42],t:-48,F:[.42,.86,.17],k:[-.4,1,.3],fa:-55,u:a(12,14),f:a(18,4)},{F:[.24,.62,.17],k:[-.6,.9,.5]},{pr:['enc','plat'],cam:25})},
legpressH(){return dois({p:[-.3,.5],t:-25,F:[.5,.62,.15],k:[0,1,.2],fa:-85,u:a(12,14),f:a(18,4)},{F:[.16,.6,.15],k:[.1,1,.3]},{pr:['enc','plat'],cam:25})},
panlp(){const b={p:[-.3,.5],t:-25,F:[.5,.62,.13],k:[0,1,.2],u:a(12,14),f:a(18,4)};return{K:[{...b,fa:-100},{...b,p:[-.34,.5],fa:-60}],pr:['enc','plat'],cam:25}},
wallsit(){return{K:[{p:[-.12,.5],t:0,F:pe(.34,.13),u:a(5,8),f:a(20,2)},{p:[-.12,.505],t:0,F:pe(.34,.13),u:a(5,8),f:a(20,2)}],pr:['parede']}},
sissy(o){const c=C(o.l||'bw',{...EM},{p:[.12,.62],t:-28,F:pe(-.12,.13),fa:40});return{K:[{...c.A,F:pe(-.12),fa:15},c.B],eq:c.eq}},
pistola(o){const c=C(o.l||'bw',{...EM,F:pe(0,.04),cL:a(20),qL:a(30)},{p:[-.2,.4],t:38,cL:a(92),qL:a(95),F:pe(0,.04)});return{K:[c.A,c.B],eq:c.eq}},
descida(o){const b=.3,c=C(o.l||'no',{p:[0,.93+b],t:3,F:pe(0,.1,.08+b),cL:a(18),qL:a(5)},{p:[-.13,.66+b],t:22,F:pe(0,.1,.08+b),cL:a(38),qL:a(-22)});return{K:[c.A,c.B],eq:c.eq,pr:[['caixa',0,b,.14]]}},
afundo(o){const c=C(o.l||'bw',{p:[0,.9],t:3,F:pe(.33,.1),FL:[-.38,.12,-.1],faL:55,k:[1,.1,.1]},{p:[-.02,.52],t:o.t||8,F:pe(.33,.1),FL:[-.42,.13,-.1],faL:62});if((o.l||'bw')==='bw'){c.A={...c.A,...ARM.no.A};c.B={...c.B,...ARM.no.A}}return{K:[c.A,c.B],eq:c.eq,pr:o.pr}},
passo(o){const x=o.tr?-.62:.62,c=C(o.l||'no',{...EM,F:pe(0,.1),FL:[0,.08,-.1]},{p:[x*.5,.55],t:8,...(o.tr?{F:pe(0,.1),FL:[x,.13,-.1],faL:62}:{F:pe(x,.1),FL:[0,.13,-.1],faL:62})});return{K:[c.A,c.B],eq:c.eq}},
bulgaro(o){const c=C(o.l||'no',{p:[-.02,.9],t:6,F:pe(.22,.1),FL:[-.5,.47,-.1],faL:80},{p:[-.1,.56],t:18,F:pe(.22,.1),FL:[-.5,.47,-.1],faL:80});return{K:[c.A,c.B],eq:c.eq,pr:[['caixa',-.6,.38,.16]]}},
lateral(o){const c=C(o.l||'cr',{...EM,F:pe(0,.12),FL:[0,.08,-.12]},{p:[-.12,.56,.34],t:32,F:pe(0,.62),FL:[0,.08,-.3],k:[1,0,.6]});return{K:[c.A,c.B],eq:c.eq,cam:60}},
cruzado(o){const c=C(o.l||'cr',{...EM,F:pe(0,.12),FL:[0,.08,-.12]},{p:[-.05,.56],t:14,F:pe(.1,.12),FL:[-.5,.13,.24],faL:60});return{K:[c.A,c.B],eq:c.eq,cam:50}},
subida(o){const b=.42,c=C(o.l||'no',{p:[-.22,.9],t:12,F:pe(.2,.1,.08+b),FL:[-.3,.08,-.1]},{p:[.2,.93+b],t:3,F:pe(.2,.1,.08+b),FL:[.18,.1+b,-.1]});return{K:[c.A,c.B],eq:c.eq,pr:[['caixa',.24,b,.2]]}},
terra(o){const c=C('sd',{p:[-.24,.62],t:o.sumo?38:52,n:-22,F:pe(0,o.sumo?.36:.12),k:[1,0,o.sumo?1:.2],fz:o.sumo?.8:.2},{...EM,t:0,n:0,F:pe(0,o.sumo?.36:.12),k:[1,0,o.sumo?1:.2],fz:o.sumo?.8:.2});const H=[.1,.31+(o.def||0),o.sumo?.14:.24],Hb=[.1,.92,o.sumo?.14:.22];return{K:[{...c.A,H,e:[-1,0,.3]},{...c.B,H:Hb,e:[-1,0,.3]}],eq:[o.e||'bar'],pr:o.pr}},
stiff(o){const g=o.uni,b={p:[0,.985],t:2,F:pe(0,.12),k:[1,0,.1],u:a(4,3),f:a(6,2),w:1},B={p:[-.17,.88],t:o.g||72,n:-14,u:a(4,2),f:a(4,1),k:[1,0,.1]};if(g){b.cL=a(-4);b.qL=a(-8);b.F=pe(0,.03);B.cL=a(-68);B.qL=a(-74);B.p=[-.05,.91]}if(o.kick){b.FL=B.FL=[-.26,.1,-.1];b.faL=B.faL=40}if(o.sumo){b.F=B.F=pe(0,.36);b.fz=B.fz=.8}return dois(b,B,{eq:[o.e||'bar']})},
bomdia(o){const c=C(o.l||'bk',{...EM,k:[1,0,.1]},{p:[-.2,.88],t:74,n:-16,k:[1,0,.1]});return{K:[c.A,c.B],eq:c.eq}},
swing(){return dois({p:[-.22,.78],t:62,n:-20,F:pe(0,.2),u:a(-22,2),f:a(-28,-8),w:1},{p:[0,.985],t:-2,n:0,u:a(82,2),f:a(86,-8)},{eq:['kbg'],v:1.4})},
puxaentre(){return dois({p:[-.22,.8],t:66,n:-20,F:pe(0,.2),u:a(-20,2),f:a(-26,-8),w:1},{p:[0,.985],t:-3,n:0,u:a(14,3),f:a(20,-10)},{eq:['corda',['cabo',-1.1,.35]]})},
ponte(o){const b={p:[.2,.13],t:-90,F:pe(.62,.14),k:[0,1,.1],u:a(-8,14),f:a(0,4)},B={p:[.2,.38],t:-118,b:0};if(o.uni){b.cL=a(120);b.qL=a(120);B.cL=a(120);B.qL=a(120)}return dois(b,B,{eq:o.e?[o.e]:[],pr:o.pe?[['caixa',.72,.3,.16]]:[],...(o.pe?{}:{})})},
elevpel(o){const b={p:[.12,.3],t:-52,n:20,F:pe(.62,.17),k:[0,1,.2],u:[.25,-.85,.45],f:[.75,-.5,-.1]},B={p:[.16,.5],t:-90,n:28};if(!o.e||o.e==='barH'){b.H=[.15,.44,.34];B.H=[.1,.67,.34]}if(o.uni){b.cL=a(110);b.qL=a(60);B.cL=a(110);B.qL=a(50)}return dois(b,B,{eq:[o.e||'barH'],pr:[['banco2',-.34,.4]]})},
hiperext(){return dois({p:[0,.95],t:135,n:0,c:a(-42),q:a(-42),cL:a(-42),qL:a(-42),...ARM.cr.A},{t:46},{pr:['romana']})},
revhiper(){return dois({p:[-.05,.82],t:88,c:a(8),q:a(8),u:a(80,10),f:a(130,0)},{c:a(-88),q:a(-88)},{pr:[['mesa',.32,.68]]})},
coice(o){return dois({p:[0,.92],t:28,F:pe(0,.05),cL:a(14),qL:a(4),H:[.52,1.16,.16],e:[-.3,-1,.2]},{cL:a(-48),qL:a(-46)},{pr:['apoio'],eq:o.e?[['cabope',.9,.2]]:[]})},
quatro(o){const b={p:[-.25,.5],t:86,n:-10,H:[.26,.06,.18],e:[-1,0,.3],c:a(0),q:a(-90),fa:0,cL:a(0),qL:a(-90)},B=o.dog?{HL:[.78,.62,-.2],cL:a(-90),qL:a(-92)}:o.fire?{cL:a(10,62),qL:a(-88)}:o.gato?{}:{cL:a(-92),qL:a(-178)};if(o.gato)return{K:[{...b,t:72,b:34,n:-40},{...b,t:104,b:-34,n:40}]};if(o.dog)b.HL=[.26,.06,-.18];return dois(b,B)},
panturrilha(o){const c=C(o.l||'no',{p:[0,1.07],t:0,F:pe(0,.1,.18),fa:-14},{p:[0,1.18],t:0,F:pe(.02,.1,.28),fa:42});const K=[c.A,c.B];if(o.uni)K.forEach(k=>{k.cL=a(8);k.qL=a(-55)});if(o.burro)K.forEach(k=>{k.t=80;k.n=-10;k.p=[-.12,k.p[1]];k.H=[.56,1.17,.2];k.e=[0,-1,.3]});return{K,eq:c.eq,pr:[['degrau',.13,.1],...(o.burro?['apoio']:[])],cam:-35}},
pansent(o){return dois({...SEN,t:-2,F:pe(.42,.13,.16),fa:-12,u:a(25,6),f:a(70,-6)},{F:pe(.44,.13,.25),fa:36},{pr:['seat',['degrau',.55,.08],'coxa']})},
tibial(){return dois({...EM,p:[-.05,.93],t:-3,F:pe(.05,.1),fa:8,...ARM.no.A},{fa:-32},{cam:25})},
extensora(){return dois({p:[-.1,.62],t:-14,c:a(86,8),q:a(-8,2),u:a(-4,8),f:a(10,2)},{q:a(84,2)},{pr:['enc','seat'],eq:['rolo'],lim:1})},
flexsent(){return dois({p:[-.1,.62],t:-14,c:a(86,8),q:a(82,2),u:a(-4,8),f:a(10,2)},{q:a(-18,2)},{pr:['enc','seat'],eq:['roloT']})},
flexdeit(o){return dois({p:[0,.58],t:90,n:-14,c:a(-88,4),q:a(-88,2),u:a(60,14),f:a(120,0)},{q:a(-196,2)},{pr:[['mesa',.02,.46,.62]],eq:o.e?[o.e]:['roloT']})},
flexpe(){return dois({...EM,F:pe(0,.1),cL:a(0),qL:a(-4),H:[.42,1.15,.16]},{cL:a(0),qL:a(-108)},{pr:['apoio']})},
nordico(){return dois({p:[0,.52],t:2,c:a(0),q:a(-90),...ARM.cr.A},{p:[.3,.36],t:50,c:a(-44),q:a(-90)},{pr:['colch']})},
desliza(o){return dois({p:[.1,.36],t:-116,F:pe(.5,.13),k:[0,1,.1],u:a(-8,14),f:a(0,4)},{p:[.1,.3],t:-108,F:pe(.92,.13)},{pr:o.b?[['bola']]:[]})},
abdut(o){const s=o.ad;const f={p:[-.1,.6],t:-12,k:[.3,1,.05],u:a(-4,10),f:a(14,2)},x={...f,F:pe(.36,.1,.16),k:[.4,1,-.05]},y={...f,F:pe(.3,.42,.16),k:[.3,.8,1.2]};return{K:s?[y,x]:[x,y],pr:['enc','seat'],eq:['almo'],cam:62}},
abdpe(o){const b={...EM,F:pe(0,.03),cL:a(0,3),qL:a(0,3),...ARM.no.A};return dois(b,{cL:a(0,40),qL:a(0,40)},{cam:78,eq:o.e?[['cabope',0,.15,.9]]:[]})},
concha(){return dois({p:[0,.14],t:0,r:0,g:0,...{}},{} )},
prancha(o){const b=o.alta?{p:[-.1,.6],t:72,n:-6,H:[.38,.06,.18],e:[-1,0,.2],F:pe(-.92,.1,.13),fa:75,k:[0,-1,0]}:{p:[-.12,.36],t:82,n:-6,u:a(80,2),f:[0,-.0,0],F:pe(-.96,.1,.13),fa:75,k:[0,-1,0]};if(!o.alta){b.w=1;b.u=a(6,2);b.f=a(90,-6)}const B={p:[b.p[0],b.p[1]+.012]};if(o.toca)return{K:[{...b,t:70},{...b,cL:null}]};return dois(b,o.serra?{p:[b.p[0]-.12,b.p[1]]}:B,{v:.8})},
pranchalat(){return{K:[{p:[0,.26],t:0,r:-72,lat:0,c:[0,-.31,.95].map((v,i)=>[0,-.31,-.95][i]),q:[0,-.31,-.95],u:[0,-1,.1],f:[1,0,0],uL:[0,-.2,-1],fL:[0,-.2,-1]},{p:[0,.38],t:0,r:-72}],cam:0,xx:1}},
montanha(){return{K:[{p:[-.1,.62],t:72,n:-6,H:[.38,.06,.18],e:[-1,0,.2],F:pe(-.92,.1,.13),fa:75,k:[0,-1,0],FL:[-.12,.2,-.1],kL:[1,-.4,0],faL:60},{p:[-.1,.62],t:72,n:-6,H:[.38,.06,.18],e:[-1,0,.2],FL:[-.92,.13,-.1],faL:75,kL:[1,-.4,0],F:pe(-.12,.1,.2),k:[1,-.4,0],fa:60}],v:2}},
flexao(o){const y=o.mao||0,q=o.pes||0,z=o.z??.3,j=o.joelho,at=(p,t)=>j?{p:[p[0]-.02,p[1]],t,c:a(-62),q:a(-118),fa:0}:{p,t,F:pe(-.95,.1,.13+q),fa:75,k:[0,-1,0]};const b={n:-8,H:[.36,.06+y,z],e:[-.7,.25,o.z<.2?.15:.9]};return{K:[{...b,...(j?at([-.1,.42],63):at([-.12,.55+y*.55+q*.5],72+q*36-y*36))},{...b,...(j?at([-.05,.24],84):at([-.14,.26+y*.6+q*.45],86+q*36-y*40))}],pr:[y?['caixa',.42,y,.16]:0,q?['caixa',-1,q,.16]:0].filter(Boolean),eq:o.e?[o.e]:[]}},
pike(){return dois({p:[-.2,.88],t:128,n:-8,H:[.4,.06,.24],e:[-.8,.2,.7],F:pe(-.62,.1,.12),fa:40},{p:[-.12,.76],t:142})},
mergulho(o){return dois({p:[0,1.02],t:10,H:[.06,1.0,.29],e:[-1,.2,.3],c:a(-12),q:a(-70)},{p:[-.06,.76],t:26},{pr:['paral']})},
mergbanco(){return dois({p:[.12,.5],t:0,H:[-.16,.43,.2],e:[-1,.3,.1],F:pe(.86,.12),fa:-35,k:[0,1,0]},{p:[.12,.27],t:3},{pr:[['caixa',-.27,.4,.16]]})},
supino(o){const g=o.g??0,b=o.maq?{p:[0,.58],t:-10,F:pe(.46,.2),k:[.3,1,.2]}:o.chao?CHAO:g?IN(g):SUP,z=o.fe?.35:.85,u0=o.fe?[-.12,-.92,.35]:[-.2,-.52,.83],f0=[1,.02,o.fe?-.06:-.06],top=o.db?[1,.03,.03]:[1,.03,o.fe?.02:.26];const A={...b,u:top,f:[1,.03,o.db?-.03:o.fe?0:.18]},B={u:o.chao?[-.02,-.6,.78]:u0,f:f0};if(o.uni){A.uL=B.uL=[-.05,-.9,.35];A.fL=B.fL=[.5,-.6,-.6]}return dois(A,B,{eq:[...(o.e?[].concat(o.e):['bar'])],pr:o.chao?[]:[...(o.maq?['enc','seat']:['enc'])]})},
fly(o){const b=o.pe?{...EM,t:10,F:pe(.12,.12),FL:[-.2,.1,-.12],faL:25}:o.maq?{p:[0,.58],t:-6,F:pe(.46,.2),k:[.3,1,.2]}:o.g?IN(o.g):SUP,v=o.v||0,A={...b,u:[.12,.0-v*.8,1],f:[.42,-v*.6,.9]},B={u:[.96,v*.3,.12],f:[.95,v*.35,-.34]};return dois(A,B,{eq:[].concat(o.e||'dbz'),pr:o.pe?[]:['enc',...(o.maq?['seat']:[])],cam:o.pe||o.maq?55:undefined,h:.2})},
flyinv(o){const b=o.maq?{p:[0,.58],t:6,F:pe(.46,.24),k:[.3,1,.4]}:o.pr?{p:[-.2,.62],t:62,F:pe(-.52,.14),k:[1,-.2,.1],fa:20}:{p:[-.18,.86],t:72,n:-10,F:pe(0,.14)};return dois({...b,u:[1,0,.14],f:[1,0,-.05]},{u:[.22,.05,1],f:[.34,.05,.95]},{eq:[].concat(o.e||'dbz'),pr:o.pr?['encF']:o.maq?['seat','encF']:[],cam:o.maq?215:20})},
desenv(o){const b=o.sen?SEN:o.chao?{p:[0,.12],t:0,c:a(88,16),q:a(88,6)}:EM,A={...b,u:o.fr?[.55,-.75,.25]:[.18,-.66,.72],f:[.06,1,o.fr?.04:.05]},B={u:[.06,1,.32],f:[0,1,o.db?-.12:.08]};if(o.arn){A.u=[.75,-.6,.15];A.f=[-.1,1,-.1]}if(o.uni){A.uL=B.uL=[-.1,-.8,.5];A.fL=B.fL=[.6,-.1,-.8]}if(o.imp){A.p=[-.05,.84];A.F=pe();B.p=[0,.94]}return dois(A,B,{eq:[].concat(o.e||'bar'),pr:o.sen?['enc','seat']:[],cam:o.cam??42})},
landp(o){const b=o.aj?{p:[0,.5],t:6,c:a(0),q:a(-90),FL:[.42,.08,-.1]}:{...EM,F:pe(-.12,.12),FL:[.16,.08,-.12]},A={...b,u:[.42,-.85,.2],f:[.55,.8,-.1]},B={u:[.75,.72,.02],f:[.72,.72,-.04]};if(o.uni){A.uL=B.uL=[-.1,-.8,.5];A.fL=B.fL=[.6,-.1,-.8]}return dois(A,B,{eq:['land']})},
latraise(o){const b=o.sen?SEN:EM,A={...b,u:[.05,-1,.12],f:[.1,-1,.06]},B={u:[.12,o.y?.75:.04,1],f:[.2,o.y?.8:.0,.98]};if(o.uni){A.uL=B.uL=[-.1,-.8,.5];A.fL=B.fL=[.6,-.1,-.8]}return dois(A,B,{eq:[].concat(o.e||'dbz'),pr:o.sen?['seat']:[],cam:62})},
frontal(o){const b=o.inc?IN(40):EM,A={...b,u:[.1,-1,.08],f:[.16,-1,.02]},B={u:[1,.06,.08],f:[1,.08,-.02]};return dois(A,B,{eq:[].concat(o.e||'dbz'),pr:o.inc?['enc']:[],cam:o.cam??25})},
encolhe(o){const b=o.sen?SEN:EM;return dois({...b,u:o.tr?[-.18,-1,.1]:[.08,-1,.14],f:o.tr?[-.1,-1,.02]:[.12,-1,.06],sh:-.015},{sh:.075},{eq:[].concat(o.e||'bar'),pr:o.sen?['seat']:[],cam:50})},
remalta(o){return dois({...EM,u:[.12,-1,.05],f:[.2,-1,-.08]},{u:[.22,.2,1],f:[.25,-.72,-.75]},{eq:[].concat(o.e||'bar'),cam:50})},
curvada(o){const b=o.pe?{p:[-.13,.88],t:o.t||48,n:-14,F:pe(0,.13)}:{p:[-.18,.84],t:o.t||66,n:-14,F:pe(0,.13)},A={...b,w:1,u:a(6,o.ab?14:4),f:a(8,2)},B={u:a(-58,o.ab?38:12),f:a(o.sup?18:12,2)};return dois(A,B,{eq:[].concat(o.e||'bar')})},
serrote(o){const A={p:[-.22,.84],t:74,n:-8,F:pe(-.2,.12),FL:[.1,.08,-.14],w:1,u:a(4,3),f:a(6,1),HL:o.liv?[.12,.52,-.16]:[.36,.48,-.18]},B={u:a(-62,8),f:a(4,2)};if(!o.liv){A.cL=a(8);A.qL=a(-90);A.FL=null}return dois(A,B,{eq:[].concat(o.e||'dbn1'),pr:o.liv?[]:[['mesa',.12,.41,.55]],lg:1})},
apoiada(o){return dois({p:[-.32,.66],t:52,F:pe(-.62,.16),k:[1,-.2,.1],fa:25,w:1,u:a(4,4),f:a(6,2)},{u:a(-62,o.ab?36:14),f:a(4,2)},{eq:[].concat(o.e||'dbn'),pr:['encF']})},
seal(o){return dois({p:[-.25,.82],t:88,c:a(-88,3),q:a(-88,2),w:1,u:a(2,6),f:a(4,2)},{u:a(-70,24),f:a(4,2)},{eq:[].concat(o.e||'bar'),pr:[['mesa',-.02,.68,.66]]})},
remsent(o){const A={p:[-.2,o.alto?.55:.42],t:8,F:o.alto?pe(.28,.16):[.46,.3,.13],fa:o.alto?0:-50,k:[.2,1,.15],w:1,u:a(o.hi?115:82,3),f:a(o.hi?115:84,-2)},B={t:-6,u:a(-38,o.ab?40:10),f:a(o.hi?118:92,o.ab?4:-6)};if(o.uni){A.uL=B.uL=a(10,-8);A.fL=B.fL=a(50,0)}if(o.uni){A.uL=B.uL=[.17,-.97,.15];A.fL=B.fL=[.75,-.6,-.1]}return dois(A,B,{eq:[].concat(o.e||['mb',['cabo',1.15,.95]]),pr:[o.alto?'seat':['mesa',-.2,.28,.3],...(o.peito?['encF']:[])]})},
invertida(o){return dois({p:[.06,.5],t:-68,F:pe(1.0,.12),fa:-45,k:[0,1,0],H:[-.12,1.38,.27],e:[.5,-.6,.8],n:6},{p:[.0,.86],t:-61},{pr:o.trx?[]:[['barra',-.12,1.4]],eq:o.trx?['trx']:[]})},
remtrx(o){return dois({p:[.14,.74],t:-32,F:pe(.62,.12),fa:-22,k:[0,1,0],H:[.42,1.28,.18],e:[-.3,-1,.5],n:4},{p:[.34,.86],t:-18,H:[.42,1.18,.26]},{eq:['trx']})},
presstrx(o){return dois({p:[-.12,.82],t:32,F:pe(-.72,.12),fa:35,k:[0,-1,0],w:0,u:[1,.1,.12],f:[1,.1,.02]},{p:[-.06,.72],t:44,u:o.fly?[.35,.05,1]:o.tri?[1,.45,.05]:[-.1,-.35,.9],f:o.fly?[.55,.05,.85]:o.tri?[-.2,.95,.0]:[1,.05,-.05]},{eq:['trxA']})},
puxada(o){const z=o.z||.32,A={p:[0,.6],t:-4,F:pe(.4,.16),k:[.3,1,.2],H:[.12,1.62,z],e:[-.3,-1,.6]},B={t:-14,H:[.2,1.17,z*.96],e:[-.7,-1,.5]};if(o.uni){A.HL=undefined;A.uL=B.uL=[.17,-.97,.15];A.fL=B.fL=[.75,-.6,-.1]}return dois(A,B,{eq:[].concat(o.e||['mbl',['cabo',.14,2.3]]),pr:['seat','coxa'],cam:40})},
barraf(o){const z=o.z||.3,A={p:[0,1.24],t:0,H:[0,2.24,z],e:[-.2,-1,.7],c:a(2),q:a(-30),n:-6};if(o.l){A.c=a(88);A.q=a(90)}return dois(A,{p:[-.06,1.62],t:-10,...(o.meio?{p:[0,1.31],t:0}:{})},{pr:[['barra',0,2.24]],cam:o.cam??40,eq:o.e?[o.e]:[]})},
pendura(){return T.barraf({meio:1})},
bracoret(o){return dois({p:[-.08,.9],t:18,F:pe(0,.13),u:[.72,.75,.08],f:[.8,.62,.02]},{t:12,u:[.2,-1,.1],f:[.28,-1,.04]},{eq:[].concat(o.e||['mb',['cabo',.95,2.1]])})},
pullover(o){return dois({...SUP,u:[.95,.05,.06],f:[1,.1,-.1]},{u:[.18,1,.06],f:[.34,1,-.14]},{pr:['enc'],eq:[].concat(o.e||'gob2')})},
facepull(o){const b=o.sen?{...SEN,t:0}:EM;return dois({...b,u:[1,.1,.1],f:[1,.12,.02]},{u:[.05,.12,1],f:[.55,.85,-.15]},{eq:[].concat(o.e||['corda',['cabo',1.2,1.6]]),pr:o.sen?['seat']:[]})},
rosca(o){const b=o.sen?{...SEN,t:-6}:o.inc?IN(48):o.t?{p:[-.1,.9],t:o.t,F:pe(0,.13)}:EM,z=o.z??.06,w=o.inc?1:0,A={...b,u:[o.arr?-.02:.05,-1,.08+z*.4],f:[.12,-1,z]},B={u:[o.arr?-.5:.16,-1,.08+z*.4],f:[.62,.95,z*.6]};if(w){A.w=1;B.w=1;A.u=a(-6,5);A.f=a(2,2);B.u=a(4,5);B.f=a(140,2)}if(o.t){A.w=1;A.u=a(2,4);A.f=a(6,1);B.u=a(8,4);B.f=a(128,1)}if(o.uni){A.uL=B.uL=[-.05,-.95,.3];A.fL=B.fL=[.25,-.95,0]}return dois(A,B,{eq:[].concat(o.e||'ez'),pr:o.sen?['seat']:o.inc?['enc']:o.t&&o.pr?['encF']:[]})},
scott(o){return dois({p:[-.18,.6],t:16,F:pe(.2,.2),k:[1,.6,.3],w:1,u:a(48,3),f:a(54,1)},{f:a(168,1)},{eq:[].concat(o.e||'ez'),pr:['seat','scott']})},
concentr(){return dois({p:[-.1,.55],t:34,F:pe(.34,.3),k:[.3,1,.6],w:1,u:a(6,-4),f:a(8,-6),uL:a(6,6),fL:a(24,2)},{f:a(140,-14)},{pr:['seat'],eq:['dbz1'],cam:50})},
punho(o){return dois({...SEN,t:18,w:1,u:a(18,6),f:a(84,0),wr:o.inv?30:38},{wr:o.inv?-32:-34},{pr:['seat'],eq:[o.e||'barW']})},
polia(o){const A={p:[-.04,.92],t:12,F:pe(0,.12),u:[.12,-1,.1],f:[.82,.55,-.02]},B={f:[.2,-1,.02]};if(o.uni){A.uL=B.uL=[-.1,-.8,.5];A.fL=B.fL=[.6,-.1,-.8]}return dois(A,B,{eq:[].concat(o.e||['mb',['cabo',.42,2.15]])})},
testa(o){const b=o.g?IN(o.g):SUP;return dois({...b,u:[.92,.34,.06],f:[1,.28,-.02]},{f:[-.42,.92,-.02]},{pr:['enc'],eq:[].concat(o.e||'ez')})},
frances(o){const b=o.sen?SEN:o.pe?{p:[-.06,.88],t:26,F:pe(.18,.12),FL:[-.32,.1,-.12],faL:28}:EM,A={...b,u:[.16,1,.08],f:[.06,1,-.12]},B={u:[.22,1,.1],f:[-.5,-.82,-.12]};if(o.uni){A.uL=B.uL=[-.1,-.8,.5];A.fL=B.fL=[.6,-.1,-.8]}return dois(A,B,{eq:[].concat(o.e||'gob2'),pr:o.sen?['enc','seat']:[]})},
tricoice(o){return dois({p:[-.18,.86],t:66,n:-10,F:pe(0,.13),w:1,u:a(-76,4),f:a(6,2)},{f:a(-80,2)},{eq:[].concat(o.e||'dbn')})},
rotacao(o){const A={...EM,u:[.08,-1,.1],f:[.7,0,-.75]},B={f:[.35,0,1]};A.uL=B.uL=[-.05,-1,.2];A.fL=B.fL=[.2,-1,0];return{K:o.int?[{...A,...B},A]:[A,{...A,...B}],eq:[['cabo1',.3,1.12,o.int?1:-1]],cam:60}},
abdominal(o){const b={...CHAO,F:pe(.62,.13),u:[.3,.55,.85],f:[-.35,.35,-1]};return dois(b,o.sit?{t:-28,b:16}:{b:38,n:14},{pr:o.dec?[]:[],eq:o.e?[o.e]:[]})},
abdpolia(){return dois({p:[-.1,.6],t:26,c:a(8),q:a(-90),u:[.75,.55,.2],f:[-.2,.9,-.3]},{t:44,b:58,n:16},{eq:['corda',['cabo',.55,2.2]]})},
abdmaq(){return dois({p:[0,.58],t:-6,F:pe(.44,.16),k:[.3,1,.2],u:[.55,.3,.5],f:[-.3,.9,-.3]},{t:4,b:52,n:14},{pr:['seat','enc']})},
bicicleta(){const b={p:[.1,.13],t:-90,b:34,n:12,u:[.3,.55,.85],f:[-.35,.35,-1]};return{K:[{...b,y:26,c:a(98),q:a(94),cL:a(158),qL:a(62)},{...b,y:-26,c:a(158),q:a(62),cL:a(98),qL:a(94)}],v:1.4}},
infra(o){const b={p:[.1,.12],t:-90,u:a(-80,20),f:a(-80,4)};b.u=[-.05,-1,.35];b.f=[-.1,-1,.1];return o.rev?dois({...b,c:a(165),q:a(80)},{p:[.06,.24],t:-112,c:a(214),q:a(120)}):dois({...b,c:a(96),q:a(94)},{c:a(172),q:a(170)})},
canivete(){return dois({p:[.1,.12],t:-90,u:[.15,1,.2],f:[.1,1,.1],c:a(94),q:a(92)},{t:-42,b:16,c:a(140),q:a(138),w:1,u:a(118,4),f:a(122,0)})},
oco(){return{K:[{p:[.1,.12],t:-84,b:20,u:[.2,1,.2],f:[.1,1,.1],c:a(106),q:a(104)},{p:[.1,.125],t:-82,b:21,u:[.2,1,.2],f:[.1,1,.1],c:a(108),q:a(106)}],v:.8}},
inseto(){const b={p:[.1,.12],t:-90,u:[1,.05,.1],f:[1,.05,0],c:a(178),q:a(90)};return{K:[{...b},{...b,uL:[.12,1,.1],fL:[.12,1,.05],c:a(100),q:a(97),cL:a(178),qL:a(90)}]}},
suspenso(o){const b=o.ap?{p:[0,1.12],t:0,H:[.1,1.32,.28],e:[-1,.1,.2]}:{p:[0,1.24],t:0,H:[0,2.24,.27],e:[-.2,-1,.7]};return dois({...b,c:a(2),q:a(-2)},o.j?{t:-14,c:a(112),q:a(8)}:o.barra?{t:-62,p:[.12,1.3],c:a(176),q:a(174)}:{t:-14,c:a(96),q:a(94)},{pr:o.ap?['cadeira']:[['barra',0,2.24]]})},
lsit(){return{K:[{p:[0,.7],t:2,H:[.03,.74,.26],e:[-1,0,.2],c:a(90),q:a(90)},{p:[0,.71],t:2,H:[.03,.74,.26],e:[-1,0,.2],c:a(91),q:a(91)}],pr:['paralB']}},
inclat(o){const b={...EM,F:pe(0,.15),u:[.03,-1,.08],f:[.05,-1,.04],uL:[-.05,-1,.2],fL:[.1,-1,.05]};return dois({...b,lat:.42},{lat:-.2},{eq:[].concat(o.e||'dbn1'),cam:82})},
russo(o){const b={p:[0,.14],t:-38,b:12,F:pe(.62,.12,.1),k:[0,1,.1],u:[.45,-.72,.12],f:[.95,.0,-.62]};return dois({...b,y:42},{y:-42},{eq:o.e?[o.e]:[],cam:55})},
lenhador(o){const b={...EM,F:pe(0,.26),k:[1,0,.4]},al={u:[.72,.62,.0],f:[.8,.55,-.3]},ba={u:[.62,-.7,.0],f:[.68,-.68,-.3]};const A={...b,y:48,...(o.sob?ba:al),p:o.sob?[-.08,.82]:[0,.93],t:o.sob?16:2},B={...b,y:-48,...(o.sob?al:ba),p:o.sob?[0,.93]:[-.08,.82],t:o.sob?2:16};return{K:[A,B],eq:o.e||['corda',['cabo',.2,o.sob?.3:2.1,1.2]],cam:45}},
pallof(){return dois({...EM,F:pe(0,.18),u:[.3,-.85,.35],f:[.85,.35,-.85]},{u:[.95,-.1,.1],f:[.95,-.05,-.4]},{eq:['mao2',['cabo',.2,1.25,1.3]],cam:40})},
torcao(){return dois({...SEN,t:0,y:44,u:[.4,-.4,.75],f:[.6,.6,-.7]},{y:-44},{pr:['seat'],cam:50})},
roda(o){return dois({p:[-.32,.52],t:52,n:-6,c:a(6),q:a(-90),H:[.26,.4,.12],e:[-1,.4,.2]},{p:[.04,.42],t:76,c:a(-42),q:a(-90),H:[.88,.34,.12]},{eq:['trx']})},
supermans(){return dois({p:[0,.13],t:90,u:[.12,1,.2],f:[.1,1,.1],c:a(-90,5),q:a(-90,3)},{t:88,b:-24,n:-12,c:a(-104,5),q:a(-104,3)})},
esfinge(){return dois({p:[0,.12],t:88,H:[.42,.06,.24],e:[-.8,.4,.4],c:a(-90,4),q:a(-90,2)},{t:60,b:-28,n:-10})},
arremesso(o){const l=o.db?'dbn':o.kb?'kb':'bar',h=o.sus;const K=[{p:[-.24,h?.8:.62],t:h?42:50,n:-20,F:pe(0,.14),w:1,u:a(4,o.larg?28:5),f:a(4,o.larg?26:4)},{p:[0,.95],t:0,n:0,F:pe(0,.14),w:1,u:a(4,o.larg?30:14),f:a(8,o.larg?18:4)}];if(o.puxa)K.push({...K[1],p:[0,.98],F:pe(0,.14,.12),fa:25,u:a(-20,60),f:a(4,2)});else if(o.larg)K.push({p:[-.16,.62],t:18,F:pe(0,.2),k:[1,0,.4],w:0,u:[.04,1,.5],f:[0,1,.35]},{p:[0,.985],t:0,F:pe(0,.2),k:[1,0,.4],w:0,u:[.04,1,.5],f:[0,1,.35]});else{K.push({p:[-.14,.68],t:12,F:pe(0,.18),w:0,u:[.93,-.08,.12],f:[-.72,.42,-.1]},{p:[0,.985],t:0,F:pe(0,.18),w:0,u:[.93,-.08,.12],f:[-.72,.42,-.1]});if(o.sobe)K.push({p:[0,.985],t:0,F:pe(0,.18),w:0,u:[.05,1,.34],f:[0,1,.1]})}return{K,eq:[l],volta:1,seq:1,cam:35}},
thruster(o){const c=C(o.e==='bar'?'fr':'fdb',{p:[-.18,.48],t:20,n:-8,F:pe(0,.17),k:[1,0,.4]},{...EM,F:pe(0,.17),k:[1,0,.4],n:0});return{K:[c.A,{...c.B,...{}},{...c.B,u:[.05,1,.3],f:[0,1,.06]}],seq:1,eq:[o.e||'dbn'],cam:40}},
carrega(o){const b={p:[0,.92],t:2,u:[.03,-1,.1],f:[.05,-1,.05]};if(o.uni){b.uL=[-.05,-.9,.45];b.fL=[.2,-.95,-.1]}return{K:[{...b,F:pe(.24,.1),FL:[-.28,.14,-.1],faL:35},{...b,F:pe(-.28,.1,.14),fa:35,FL:[.24,.08,-.1],faL:0}],eq:[o.e||(o.uni?'dbn1':'dbn')]}},
corre(o){const v=o.anda,b={p:[0,v?.95:.95],t:v?4:10};const f=v?{c:a(24),q:a(12),cL:a(-20),qL:a(-38)}:{c:a(58),q:a(-22),cL:a(-26),qL:a(-78)},g=v?{cL:a(24),qL:a(12),c:a(-20),q:a(-38)}:{cL:a(58),qL:a(-22),c:a(-26),q:a(-78)},r=v?20:55,u1={u:a(-38,5),f:a(-38+r+20,2),uL:a(30,5),fL:a(30+r+20,2)},u2={uL:a(-38,5),fL:a(-38+r+20,2),u:a(30,5),f:a(30+r+20,2)};return{K:[{...b,...f,...u1},{...b,...g,...u2}],v:v?1.3:2.6,pr:o.est?['esteira']:o.escada?['escada']:[]}},
joelhoalto(){const t=T.corre({});t.K.forEach(k=>{k.t=2;for(const c of['c','cL']){const q=c==='c'?'q':'qL';if(k[c][0]>0){k[c]=a(88);k[q]=a(-6)}else{k[c]=a(-3);k[q]=a(-8)}}});return t},
bike(o){const K=[];for(let i=0;i<8;i++){const g=i*45*R,c=[.16,.42],r=.16;K.push({p:[-.24,.98],t:o.air?18:34,n:-10,H:[.42,1.16,.2],e:[-.3,-1,.3],F:[c[0]+r*sin(g),c[1]+r*cos(g),.1],FL:[c[0]-r*sin(g),c[1]-r*cos(g),-.1],fa:12,faL:12,k:[1,.5,0]})}return{K,volta:1,seq:1,v:4,pr:['bike'],liso:1}},
elip(){return{K:[{p:[0,1.12],t:4,F:[.24,.32,.1],FL:[-.24,.24,-.1],faL:20,H:[.42,1.42,.24],HL:[.18,1.36,-.24],e:[-.3,-1,.4]},{p:[0,1.12],t:4,F:[-.24,.24,.1],fa:20,faL:0,FL:[.24,.32,-.1],H:[.18,1.36,.24],HL:[.42,1.42,-.24],e:[-.3,-1,.4]}],v:1.8,pr:['elip']}},
remoerg(){return{K:[{p:[.12,.38],t:24,F:[.5,.3,.1],fa:-30,k:[-.1,1,.2],w:1,u:a(76,2),f:a(80,-3)},{p:[-.3,.38],t:4,F:[.5,.3,.1],fa:-30,k:[-.1,1,.2],w:1,u:a(74,2),f:a(78,-3)},{p:[-.36,.38],t:-22,F:[.5,.3,.1],fa:-30,k:[-.1,1,.2],w:1,u:a(-34,14),f:a(86,-6)}],seq:1,v:1.5,eq:['mb',['fio',.95,.5]],pr:['remo']}},
skierg(){return dois({p:[0,.96],t:2,F:pe(),u:[.7,.85,.08],f:[.55,.9,0]},{p:[-.2,.78],t:54,u:[-.1,-1,.1],f:[-.05,-1,.05]},{eq:['pega',['cabo2',.6,2.15]],v:1.4})},
cordas(){const b={p:[-.14,.8],t:26,F:pe(0,.2),k:[1,0,.4],w:1};return{K:[{...b,u:a(32,6),f:a(112,-2),uL:a(18,6),fL:a(56,-2)},{...b,uL:a(32,6),fL:a(112,-2),u:a(18,6),f:a(56,-2)}],v:3,eq:['ropes']}},
polichinelo(){return dois({...EM,F:pe(0,.08),u:[0,-1,.15],f:[0,-1,.1]},{p:[0,.96],F:pe(0,.42,.12),k:[1,0,.6],u:[0,.75,.7],f:[0,1,-.1]},{v:2.2,cam:80})},
corda(){return dois({p:[0,.92],t:2,F:pe(0,.07),u:[-.1,-1,.35],f:[.4,-.5,.8]},{p:[0,1.08],F:pe(0,.07,.22),fa:35},{v:3,cam:40})},
burpee(o){return{K:[{...EM,...{u:[.1,-1,.1],f:[.2,-1,0]}},{p:[-.2,.42],t:62,F:pe(0,.14),fa:20,w:0,u:[.95,-.2,.1],f:[1,0,0]},{p:[-.32,.52],t:74,F:pe(-1.1,.12,.13),fa:75,k:[0,-1,0],w:0,u:[1,.25,.1],f:[1,.2,0]},{p:[-.2,.42],t:62,F:pe(0,.14),fa:20,w:0,u:[.95,-.2,.1],f:[1,0,0]},{p:[0,1.12],t:0,F:pe(0,.12,.28),fa:45,u:[.1,1,.25],f:[0,1,.1]}],volta:1,seq:1,v:2,eq:o.e?[o.e]:[]}},
flexquad(){return{K:[{p:[-.02,.52],t:6,c:a(0),q:a(-90),cL:null,FL:[.45,.08,-.1],u:[-.1,-.8,.5],f:[.6,-.2,-.8]},{p:[.14,.48],t:0,c:a(-28),q:a(-90),FL:[.45,.08,-.1],u:[-.1,-.8,.5],f:[.6,-.2,-.8]}],v:.7}},
jefferson(o){return dois({...EM,w:1,u:a(3,3),f:a(4,2)},{p:[-.08,.93],t:62,b:62,n:20,u:a(4,2),f:a(4,1)},{eq:o.e?[o.e]:[],v:.7})},
halo(o){return{K:[{...EM,u:[.7,.1,.4],f:[.1,.9,-.7]},{...EM,u:[.2,.75,.8],f:[-.3,.6,-.8]}],eq:['kbg'],cam:30}},
bracosroda(){return{K:[0,90,180,270].map(g=>({...EM,u:a(g,16),f:a(g,12)})),volta:1,seq:1,v:1.6,liso:1}},
balanca(){return dois({...EM,F:pe(0,.03),cL:a(-36),qL:a(-46),...ARM.no.A},{cL:a(66),qL:a(60)},{v:1.5})},
manga(){return dois({...EM,F:pe(.0,.12),u:[.9,.1,.1],f:[1,.1,0]},{},{} )}};
delete T.concha;delete T.pranchalat;delete T.manga;delete T.flexquad;
// --- qual movimento serve para cada exercício (pelo nome em inglês do catálogo)
const car=s=>/smith/.test(s)?'bk':/goblet/.test(s)?/kettle/.test(s)?'kbg':'gob':/front-rack|barbell-front|^front-squat/.test(s)?'fr':/plate-/.test(s)?'pl':/kettlebell/.test(s)?'kbs':/dumbbell/.test(s)?'sd':/barbell/.test(s)?'bk':/suspension/.test(s)?'trx':null;
const maoD=(s,n='dbz')=>/kettlebell/.test(s)?'kb':/dumbbell/.test(s)?n:/ez-bar/.test(s)?'ez':/band/.test(s)?'elas':'bar';
const NAO=/isometric|test|stretch|foam|swim|slider-adductor|clean-to|windmill|get-up|man-maker|devil|spider-?man|ankle|wrist-ext.*stretch|pilates|open-book|quadruped-thoracic|copenhagen|side-plank|clamshell|hip-circles|chin-tuck|pelvic|knee-hugs|balance-reach|pass-through|dislocat|90-90|rock-backs|prying|greatest|atomic|half-kneeling|sprinter-start|clock|i-raise|y-raise|suspension-(w|t|split)-fly|scarecrow|assisted-hip-hinge|assisted-single-leg-hinge|hip-press|inverted-shoulder|crossing-balance|dragon|figure-four|cross-body-cable-tricep|supported-hold|support-hold|overhead-hold|plate-pinch|roller|pronation|swim|hamstring-sweeps|muscle-up|press-sit-up|bear-crawl|depth-jump|medicine|wall-ball|squat-row|power-pull|resisted-rotation|single-leg-hop|side-hop|bound|skater|landing|snap-down|^neck|lateral-neck|neck-retraction|shoulder-rolls|chest-opener|walking-lunge-with-twist|lateral-raise-to-front|front-raise-and|cuban|fly-with-twist|lunge-sprint|knee-tuck|suspension-pike|knee-flexion|prone-y|scapular|figure|cable-high-row-bench|^tate|l-sit-pull|balance|heel-and-toe|towel-doorframe|curtsy.*band/;
const RG=[
[/side-plank-lateral/,0],[/l-sit-hold/,'lsit'],[/thruster/,s=>['thruster',{e:maoD(s,'dbn')}]],
[/clean-and-press|clean-and-jerk/,s=>['arremesso',{sobe:1,db:/dumbbell/.test(s),kb:/kettle/.test(s)}]],[/snatch-pull|snatch-grip-high-pull/,['arremesso',{puxa:1,larg:1}]],[/snatch-grip-deadlift/,['terra',{}]],[/single-arm-dumbbell-snatch/,0],[/snatch/,s=>['arremesso',{larg:1,sus:/hang/.test(s)}]],[/clean/,s=>['arremesso',{sus:/hang/.test(s)}]],
[/jefferson/,s=>['jefferson',{e:/barbell/.test(s)?'bar':/dumb/.test(s)?'dbn':/kettle/.test(s)?'kbg':0}]],
[/cat-camel/,['quatro',{gato:1}]],[/bird-dog/,['quatro',{dog:1}]],[/fire-hydrant/,['quatro',{fire:1}]],[/quadruped-bent|glute-kickback-machine/,['quatro',{}]],[/prone-press-up/,'esfinge'],[/superman/,'supermans'],
[/leg-swings/,'balanca'],[/arm-circles/,'bracosroda'],[/halo/,'halo'],
[/upright-row/,s=>/single/.test(s)?0:['remalta',{e:/cable/.test(s)?['mb',['cabo',.3,.1]]:maoD(s)}]],
[/tricep-kickback/,s=>['tricoice',{e:/cable|band/.test(s)?['pega',['cabo',.75,.75]]:'dbn'}]],
[/skullcrusher|jm-press/,s=>['testa',{g:/decline/.test(s)?-16:0,e:maoD(s,'dbn')}]],
[/suspension-(kneeling|standing)-triceps/,['presstrx',{tri:1}]],
[/overhead.*(tricep|extension|bar-ext)/,s=>['frances',{sen:/seated/.test(s),pe:/cable/.test(s),uni:/single/.test(s),e:/cable/.test(s)?[/rope/.test(s)?'corda':/single/.test(s)?'pega1':'mb',['cabo',-.9,1.1]]:'gob2'}]],
[/pushdown|push-downs|tricep-extension/,s=>['polia',{uni:/single/.test(s),e:[/rope/.test(s)?/single/.test(s)?'pega1':'corda':/single/.test(s)?'pega1':'mb',['cabo',.42,2.15]]}]],
[/wrist-(curl|ext|flex)/,s=>['punho',{inv:/ext/.test(s),e:/dumb|load/.test(s)?'dbW':'barW'}]],
[/preacher/,s=>['scott',{e:/hammer/.test(s)?'dbn':/dumbbell/.test(s)?'dbz':/machine/.test(s)?'mb':'ez'}]],[/spider-curl/,['rosca',{t:52,pr:1,e:'dbz'}]],[/concentration/,'concentr'],
[/suspension.*(biceps)/,0],[/leg-curl|hamstring-curl/,s=>/nordic/.test(s)?'nordico':/slide|ball|suspension/.test(s)?['desliza',{b:/ball/.test(s)}]:/seated/.test(s)?'flexsent':['flexdeit',{}]],[/nordic/,'nordico'],
[/curl/,s=>['rosca',{sen:/seated/.test(s),inc:/incline/.test(s),arr:/drag|bayesian/.test(s),uni:/single|bayesian/.test(s),z:/wide/.test(s)?.35:/close/.test(s)?-.1:.06,e:/single-arm/.test(s)?/hammer/.test(s)?'dbn1':'dbz1':/bayesian/.test(s)?['pega1',['cabo',-.8,.2]]:/cable/.test(s)?[/rope/.test(s)?'corda':'mb',['cabo',.55,.1]]:/goblet/.test(s)?'kbg':/hammer/.test(s)?'dbn':/kettle/.test(s)?'kb':/dumbbell/.test(s)?'dbz':/zottman/.test(s)?'dbz':/band/.test(s)?'elas':/backpack/.test(s)?'plate':/barbell/.test(s)?'bar':'ez'}]],
[/shrug/,s=>['encolhe',{sen:/seated/.test(s),tr:/behind/.test(s),e:/dumbbell/.test(s)?'dbn':/kettle/.test(s)?'kb':/cable/.test(s)?['mb',['cabo',.4,.1]]:/band/.test(s)?'elas':/trap/.test(s)?'trap':'bar'}]],
[/external-rotation/,['rotacao',{}]],[/internal-rotation/,['rotacao',{int:1}]],
[/face-pull/,s=>/suspension/.test(s)?0:['facepull',{sen:/seated/.test(s)}]],
[/rear-delt-fly|reverse-fly|rear-lateral|reverse-pec|prone-lateral/,s=>/single|side/.test(s)?0:['flyinv',{maq:/pec-deck/.test(s),pr:/laying|prone/.test(s),e:/cable/.test(s)?0:/pec-deck/.test(s)?'alav':'dbz'}]],
[/lying-single-arm-lateral|incline-lateral/,0],[/lateral-raise/,s=>['latraise',{sen:/seated/.test(s),y:/full/.test(s),uni:/single|leaning/.test(s),e:/cable/.test(s)?['pega1',['cabo1',.1,.12,-1]]:/band/.test(s)?/single/.test(s)?'elas1':'elas':/single/.test(s)?'dbz1':/machine/.test(s)?'alav':'dbz'}]],
[/front-raise/,s=>['frontal',{inc:/incline/.test(s),e:/plate/.test(s)?'plate':/cable/.test(s)?['mb',['cabo',-.6,.1]]:/barbell/.test(s)?'bar':maoD(s)}]],
[/suspension-chest-fly/,['presstrx',{fly:1}]],
[/chest-fly|pec-fly|low-to-high-fly|high-to-low-fly|single-arm-cable-fly/,s=>/single/.test(s)?0:['fly',{maq:/machine/.test(s),pe:/cable/.test(s)&&!/bench/.test(s),v:/low-to/.test(s)?.9:/high-to/.test(s)?-.8:0,g:/incline/.test(s)?35:/decline/.test(s)?-16:0,e:/cable-bench/.test(s)?['pega',['cabo2',0,.3,1.5]]:/cable/.test(s)?['pega',['cabo2',-.35,/low-to/.test(s)?.2:/high-to/.test(s)?2.2:1.35,1.3]]:/machine/.test(s)?'alav':'dbn'}]],
[/pullover/,s=>/cable|machine/.test(s)?['bracoret',{e:[/rope/.test(s)?'corda':'mb',['cabo',.95,2.1]]}]:['pullover',{e:/barbell/.test(s)?'bar':/band/.test(s)?'elas':'gob2'}]],[/straight-arm/,['bracoret',{}]],
[/pulldown/,s=>['puxada',{uni:/single/.test(s),z:/wide/.test(s)?.48:/narrow|neutral/.test(s)?.12:.34,e:/single/.test(s)?['pega1',['cabo',.14,2.3]]:0}]],
[/dead-hang|towel-hang/,'pendura'],[/pull-up|chin-up/,s=>['barraf',{z:/wide/.test(s)?.5:/chin|neutral/.test(s)?.2:.32,e:/weighted/.test(s)?'plateP':0}]],
[/renegade|cable-single-arm-high-row|single-arm-rear-delt-row|seal-row|straight-bar-bench|cambered/,s=>/seal|cambered|straight-bar/.test(s)?['seal',{}]:0],
[/chest-supported|incline-row/,s=>['apoiada',{e:/t-bar/.test(s)?'bar':'dbn'}]],[/suspension-inverted-row|^inverted-row/,s=>['invertida',{trx:/susp/.test(s)}]],[/suspension-row/,['remtrx',{}]],[/suspension.*row/,0],
[/rowing/,'remoerg'],[/throw/,0],
[/landmine-(row|t-bar)|landmine-row|t-bar-row/,s=>/single/.test(s)?['serrote',{liv:1,e:'dbn1'}]:['curvada',{t:52,e:'landR'}]],
[/hammer-strength.*row|machine-(neutral|underhand|seated)-?.*row|machine-.*row/,s=>/smith/.test(s)?['curvada',{}]:/seated-cable/.test(s)?['remsent',{}]:/plate-loaded-t/.test(s)?['curvada',{t:52,e:'landR'}]:['remsent',{alto:1,peito:1,hi:/high/.test(s),uni:/single/.test(s),e:/single/.test(s)?'alav1':'alav'}]],
[/standing-row/,['curvada',{pe:1,t:22,e:['mb',['cabo',1.1,.7]]}]],[/cable.*row/,s=>/single/.test(s)?['remsent',{uni:1,e:['pega1',['cabo',1.15,.95]]}]:['remsent',{ab:/wide/.test(s)}]],
[/single-arm-row|row-single|row-unilateral|meadows/,s=>['serrote',{liv:/kettle|meadows/.test(s),e:/kettle/.test(s)?'kb1':'dbn1'}]],[/band-row/,['remsent',{e:['pega',['cabo',.55,.3]]}]],
[/row$|row-|yates/,s=>['curvada',{ab:/rear-delt|pendlay/.test(s),sup:/underhand/.test(s),t:/yates/.test(s)?44:0,e:/dumbbell/.test(s)?'dbn':/kettle/.test(s)?'kb':/backpack/.test(s)?'plate':'bar'}]],
[/battle/,'cordas'],[/burpee/,s=>/susp/.test(s)?0:['burpee',{}]],[/squat-thrust/,['burpee',{}]],[/jumping-jack/,'polichinelo'],[/jump-rope|pogo/,'corda'],[/high-knees/,'joelhoalto'],[/mountain-climber/,s=>/susp/.test(s)?0:'montanha'],
[/jump-squat|tuck-jump|vertical-jump|broad-jump/,s=>/susp/.test(s)?0:['salto',{}]],[/box-jump/,0],
[/cycl|bike|ride/,s=>/bicycle/.test(s)?'bicicleta':['bike',{air:/assault/.test(s)}]],[/elliptical|arc-trainer/,'elip'],[/ski-erg/,'skierg'],[/stair-climber|versa/,s=>/versa/.test(s)?0:['corre',{anda:1,escada:1}]],[/treadmill-walk|hiking/,s=>['corre',{anda:1,est:/tread/.test(s)}]],[/\brun\b|running|hill-climb/,s=>['corre',{est:/tread/.test(s)}]],[/shadow|sled/,0],
[/carry/,s=>['carrega',{uni:/suitcase/.test(s),e:/kettle/.test(s)?/suit/.test(s)?'kb1':'kb':/suit/.test(s)?'dbn1':'dbn'}]],
[/arnold/,['desenv',{sen:1,db:1,arn:1,e:'dbn'}]],[/z-press/,['desenv',{chao:1,fr:1}]],[/landmine-press/,s=>['landp',{uni:/single/.test(s)}]],[/bradford|behind-the-neck|anti-gravity|side-on|alternating-dumbbell-overhead|press-to-side/,s=>/behind/.test(s)?['desenv',{}]:/alternating/.test(s)?['desenv',{db:1,e:'dbz'}]:0],
[/jerk|push-press/,s=>/split/.test(s)?0:['desenv',{imp:1,fr:1,e:maoD(s,'dbn'),db:/dumb|kett/.test(s)}]],
[/overhead-press|military-press/,s=>['desenv',{sen:/seated|machine-front|selectorized/.test(s)&&!/standing/.test(s),fr:/barbell|neutral|kettle/.test(s),db:/dumb|kett/.test(s),uni:/single/.test(s),e:/single/.test(s)?/kettle/.test(s)?'kb1':'dbz1':/machine|selector/.test(s)&&!/smith/.test(s)?'alav':/cable/.test(s)?['mb',['cabo',.25,.1]]:/neutral/.test(s)?'dbn':maoD(s)}]],
[/pike-push/,'pike'],[/archer/,0],[/push-?up/,s=>/suspension|ball/.test(s)?0:['flexao',{joelho:/knee/.test(s),mao:/incline|elevated-push|elevated/.test(s)&&!/feet|decline/.test(s)?.4:0,pes:/decline|feet/.test(s)?.4:0,z:/diamond/.test(s)?.06:/close/.test(s)?.17:/wide/.test(s)?.44:.28}]],
[/bench-dips/,'mergbanco'],[/dip-bar-knee|captain/,['suspenso',{ap:1,j:1}]],[/parallel-bar-straight/,['suspenso',{ap:1}]],[/machine-dips|bar-dips|parralel/,'mergulho'],
[/suspension.*chest-press/,s=>/single/.test(s)?0:['presstrx',{}]],
[/standing-single-arm-chest|single-arm-chest-press$/,s=>/dumbbell/.test(s)?['supino',{uni:1,db:1,e:'dbz1'}]:0],
[/(bench|chest|floor)-press/,s=>{const m=/(machine-chest|lever|hammer|cable-chest)/.test(s)&&!/lying/.test(s);return['supino',{maq:m,g:m?0:/high-incline/.test(s)?55:/incline/.test(s)?36:/decline/.test(s)?-16:0,chao:/floor/.test(s),fe:/close|neutral/.test(s),uni:/single/.test(s),db:/dumb|kett/.test(s),e:/single/.test(s)?/lever/.test(s)?'alav1':'dbz1':/cable/.test(s)?['pega',['cabo2',m?-.5:0,m?1.1:.3,m?.9:1.4]]:m||/lever/.test(s)?'alav':/neutral.*dumb|dumbbell-neutral/.test(s)?'dbn':maoD(s)}]}],
[/hip-thrust/,s=>['elevpel',{uni:/single|b-stance/.test(s),e:/barbell|machine|b-st/.test(s)?'barH':'gobH'}]],[/glute-bridge|frog-pump/,s=>['ponte',{uni:/single/.test(s),pe:/feet/.test(s),e:/barbell/.test(s)?'barH':/dumb/.test(s)?'gobH':0}]],
[/reverse-hyper/,'revhiper'],[/back-extension/,s=>/machine-back/.test(s)?0:'hiperext'],[/good-morning/,s=>['bomdia',{l:/dumb/.test(s)?'gob':/band/.test(s)?'no':'bk'}]],[/pull-through/,'puxaentre'],[/kettlebell-swing/,'swing'],
[/hip-hinge-drill/,['bomdia',{l:'cr'}]],[/romanian|stiff|speed/,s=>['stiff',{uni:/single/.test(s),kick:/kickstand/.test(s),sumo:/sumo/.test(s),e:/kettle/.test(s)?'kb':/dumb|single/.test(s)?'dbz':/band/.test(s)?'elas':'bar'}]],
[/deadlift|rack-pull/,s=>['terra',{sumo:/sumo/.test(s),def:/rack/.test(s)?.25:0,e:/dumb/.test(s)?'dbn':/kettle/.test(s)?'kbg':/trap/.test(s)?'trap':/body/.test(s)?'nada':'bar'}]],
[/leg-press-calf|calf-press/,'panlp'],[/seated-calf|calf-raise-seated|seated-calf|bent-knee-soleus/,'pansent'],[/donkey/,['panturrilha',{burro:1}]],[/squat-to-calf/,['squat',{}]],[/calf/,s=>['panturrilha',{uni:/single/.test(s),l:/dumb/.test(s)?'sd':/kettle/.test(s)?'kbs':/smith/.test(s)?'bk':'no'}]],[/tibialis/,s=>/band|dumb/.test(s)?0:'tibial'],
[/leg-extension/,'extensora'],[/leg-press/,s=>/single/.test(s)?0:/horiz/.test(s)?'legpressH':'legpress'],
[/hip-adduction|adductor/,s=>/machine/.test(s)?['abdut',{ad:1}]:0],[/machine-hip-abduction/,['abdut',{}]],[/hip-abduction/,s=>['abdpe',{e:/cable/.test(s)}]],[/monster/,0],[/kickback/,['coice',{e:1}]],
[/step-down/,s=>['descida',{}]],[/step-up/,s=>['subida',{l:car(s)}]],
[/bulgarian/,s=>['bulgaro',{l:car(s)}]],[/split-squat/,s=>['afundo',{l:car(s)}]],[/curtsy/,s=>['cruzado',{l:car(s)}]],[/lateral-lunge|cossack/,s=>['lateral',{l:/assisted/.test(s)?'cr':/kett|dumb/.test(s)?'gob':0}]],
[/lunge/,s=>/suspension-lunge/.test(s)?0:['passo',{tr:/reverse/.test(s),l:car(s)}]],
[/wall-sit/,'wallsit'],[/pistol|single-leg-squat/,['pistola',{}]],[/single-leg-barbell/,0],[/sissy/,['sissy',{}]],
[/overhead-squat/,['squat',{l:'oh'}]],[/zercher/,['squat',{l:'zer'}]],[/machine-hack/,'hack'],[/squat/,s=>['squat',{l:/hack/.test(s)?/barbell/.test(s)?'sd':'no':/pendulum|belt/.test(s)?'no':/box/.test(s)?/body/.test(s)?0:'bk':/dumbbell-(front|squat)|heel/.test(s)?/squat$/.test(s)&&!/front/.test(s)?'sd':'fdb':/pause/.test(s)?'bk':/smith-machine-front/.test(s)?'fr':car(s),z:/sumo/.test(s)?.34:0,kz:/sumo/.test(s)?1:0,pr:/box/.test(s)?[['caixa',-.36,.36,.18]]:0}]],
[/v-up/,'canivete'],[/hollow/,'oco'],[/dead-bug/,'inseto'],[/bicycle/,'bicicleta'],[/reverse-crunch/,['infra',{rev:1}]],[/lying-straight/,['infra',{}]],[/kneeling-cable-crunch/,'abdpolia'],[/machine-crunch/,'abdmaq'],
[/crunch|sit-?up/,s=>['abdominal',{sit:/sit/.test(s)}]],[/toes-to-bar/,['suspenso',{barra:1}]],[/hanging-knee/,['suspenso',{j:1}]],[/hanging-leg/,['suspenso',{}]],
[/roman-chair/,0],[/side-bend/,s=>['inclat',{e:/cable/.test(s)?['pega1',['cabo1',.05,.12,1]]:'dbn1'}]],[/russian/,s=>['russo',{e:/dumb/.test(s)?'gob':0}]],[/torso-rotation/,'torcao'],[/pallof/,'pallof'],[/chop|wood/,s=>['lenhador',{sob:/low-to/.test(s)}]],
[/rollout/,['roda',{}]],[/body-saw/,s=>/susp/.test(s)?0:['prancha',{serra:1}]],[/hand-plank|high-plank/,s=>/susp/.test(s)?0:['prancha',{alta:1}]],[/plank/,['prancha',{}]]];
const cache={};
// deixa todas as poses de um movimento com os mesmos campos e a mesma referência, para nada mudar de repente no meio
function normal(m){const K=m.K,num={fa:0,faL:0,y:0,r:0,lat:0,b:0,n:0,sh:0,g:0,wr:0,fz:.2,t:0};const tem=k=>K.some(P=>P[k]!==undefined);
 const cp=K.map(P=>({...P}));for(const P of cp){for(const k in num)if(tem(k)&&P[k]===undefined)P[k]=num[k];if(tem('k')&&P.k===undefined)P.k=[1,.1,.22];if(tem('kL')&&P.kL===undefined)P.kL=P.k||[1,.1,.22];if(tem('e')&&P.e===undefined)P.e=[-.5,-.6,.6]}
 const usaU=cp.filter(P=>P.u);if(usaU.some(P=>P.w)&&usaU.some(P=>!P.w))for(const P of usaU){if(P.w)continue;const J=osso(P),re=(q,sg)=>add(add(mul(J.N1,q[0]),J.U1,q[1]),J.Z1,q[2]*sg);for(const n of['u','f']){const L=P[n+'L']??P[n],R0=P[n];P[n+'L']=esp(re(L,-1));P[n]=re(R0,1)}P.w=1}
 if(usaU.some(P=>P.uL))for(const P of usaU)for(const n of['u','f'])P[n+'L']??=P[n];
 for(let i=0;i<K.length;i++)K[i]=cp[i]}
function acha(x){if(x.i in cache)return cache[x.i];const s=x.s;let r=null;if(!NAO.test(s)||/leg-swings|front-to-back|squat-hold-x/.test(s))for(const [re,v] of RG)if(re.test(s)){r=typeof v==='function'?v(s):v;break}
 if(typeof r==='string')r=[r,{}];if(!r||!T[r[0]])return cache[x.i]=null;const o={...r[1]};for(const k in o)if(o[k]===0||o[k]===null)delete o[k];const m=T[r[0]](o);normal(m);m.nome=r[0];if(/^(puxada|barraf|bracoret)$/.test(m.nome))m.cam=m.nome==='bracoret'?-20:-38;m.sup=/chin-?up|supinat|underhand|reverse-grip-(row|bent|lat|pull|barbell-row|cable-row)/.test(s);m.pron=/reverse.*curl|curl.*reverse|pronat|overhand/.test(s);return cache[x.i]=m}
// --- tempo → pose
const suave=t=>t*t*(3-2*t);
function pose(m,t){const K=m.K,n=K.length;t*=.42*(m.v||1);
 if(n===2&&!m.volta){const h=m.h??.12;let f=t%1;f=f<.5?f*2:2-f*2;f=min(1,max(0,(f-h/2)/(1-h)));return entre(K[0],K[1],suave(f))}
 if(m.volta){const T=n,u=(t*1.0)%1*T,i=u|0,f=u-i;return entre(K[i],K[(i+1)%n],m.liso?f:suave(min(1,f*1.25)))}
 let u=t%1;u=u<.5?u*2:2-u*2;u*=n-1;const i=min(n-2,u|0);return entre(K[i],K[i+1],suave(u-i))}
// --- WebGL
let mkG,gl,cv,pr,pt,qd,fb,tx,rb,fw=0,fh=0,geo={},loc={},lp={};
// textura onde a passada 1 guarda normal e distância, para achar os contornos
function alvo(w,h){if(fw===w&&fh===h)return;fw=w;fh=h;gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const [k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tx,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb)}
const falha=()=>{gl=null;cv=0};
function liga(){if(cv!==undefined)return!!gl;cv=document.createElement('canvas');gl=cv.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true,premultipliedAlpha:false});if(!gl){falha();return false}
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o};
 pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,`attribute vec3 p,n;uniform mat4 M,V;uniform vec2 r;uniform mediump float s;varying mediump vec3 N;varying mediump vec3 W;varying mediump float D;void main(){float k=mix(r.x,r.y,p.y);vec4 w=M*vec4(p.x*k,p.y,p.z*k,1.);N=mat3(M)*n;W=w.xyz;gl_Position=V*w;D=gl_Position.w;}`));
 gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 N,W;varying float D;uniform vec3 c,E;uniform float s;uniform vec2 z;void main(){vec3 n=normalize(N);if(s>.5){gl_FragColor=vec4(n*.5+.5,clamp((D-z.x)/z.y,0.,.98));return;}float d=max(dot(n,normalize(vec3(.35,.85,.55))),0.),b=max(dot(n,normalize(vec3(-.6,.2,-.5))),0.),h=.5+.5*n.y;vec3 e=normalize(E);float f=pow(1.-max(dot(n,e),0.),3.);vec3 hf=normalize(normalize(vec3(.35,.85,.55))+e);float m=smoothstep(.45,.6,c.r),sp=pow(max(dot(n,hf),0.),mix(18.,60.,m))*mix(.10,.55,m);gl_FragColor=vec4(c*(.46+.2*h+.5*d+.12*b)+f*.09+sp,1.);}`));
 gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){falha();return false}gl.useProgram(pr);for(const u of['M','V','r','s','c','E','z'])loc[u]=gl.getUniformLocation(pr,u);
 pt=gl.createProgram();gl.attachShader(pt,sh(gl.VERTEX_SHADER,`attribute vec2 q;varying mediump vec2 u;void main(){u=q*.5+.5;gl_Position=vec4(q,0.,1.);}`));
 gl.attachShader(pt,sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec2 u;uniform sampler2D T;uniform vec2 d;uniform vec4 l;void main(){vec4 a=texture2D(T,u+d*vec2(-1.,-1.)),b=texture2D(T,u+d),e=texture2D(T,u+d*vec2(1.,-1.)),f=texture2D(T,u+d*vec2(-1.,1.));float n=length(a.rgb-b.rgb)+length(e.rgb-f.rgb),z=abs(a.a-b.a)+abs(e.a-f.a);float k=max(smoothstep(.72,1.15,n)*l.a,smoothstep(.045,.09,z));gl_FragColor=vec4(l.rgb,k);}`));
 gl.linkProgram(pt);if(!gl.getProgramParameter(pt,gl.LINK_STATUS)){falha();return false}for(const u of['T','d','l'])lp[u]=gl.getUniformLocation(pt,u);
 qd=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,qd);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);fb=gl.createFramebuffer();tx=gl.createTexture();rb=gl.createRenderbuffer();fw=0;
 const mk=mkG=(P,N,I)=>{const b=[P,N].map(d=>{const q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);return q}),i=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STATIC_DRAW);return{b,i,n:I.length}};
 {const P=[],I=[],a=14,b=20;for(let i=0;i<=a;i++)for(let j=0;j<=b;j++){const u=i/a*PI,v=j/b*2*PI;P.push(sin(u)*cos(v),cos(u),sin(u)*sin(v));if(i<a&&j<b){const q=i*(b+1)+j;I.push(q,q+1,q+b+1,q+1,q+b+2,q+b+1)}}geo.e=mk(P,P,I)}
 {const P=[],N=[],I=[],b=40;for(let j=0;j<=b;j++){const v=j/b*2*PI,x=cos(v),z=sin(v);P.push(x,0,z,x,1,z);N.push(x,0,z,x,0,z);if(j<b){const q=j*2;I.push(q,q+1,q+2,q+1,q+3,q+2)}}for(const y of[0,1]){const c=P.length/3;P.push(0,y,0);N.push(0,y*2-1,0);for(let j=0;j<=b;j++){const v=j/b*2*PI;P.push(cos(v),y,sin(v));N.push(0,y*2-1,0);if(j<b)I.push(c,c+j+1,c+j+2)}}geo.c=mk(P,N,I)}
 {const P=[],N=[],I=[];for(let k=0;k<3;k++)for(const s of[-1,1]){const c=P.length/3;for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=[0,0,0];p[k]=s;p[(k+1)%3]=u;p[(k+2)%3]=v;P.push(p[0]*.5,p[1]*.5,p[2]*.5);const n=[0,0,0];n[k]=s;N.push(...n)}I.push(c,c+1,c+2,c,c+2,c+3)}geo.b=mk(P,N,I)}
 gl.enable(gl.DEPTH_TEST);cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cv=undefined;gl=null;H=null});return true}
function caixa(sx,sy,sz){const k='b'+[sx,sy,sz].map(v=>Math.round(v*200)).join();if(geo[k])return k;const h=[sx/2,sy/2,sz/2],q=min(.022,min(...h)*.55),P=[],N=[],I=[],n=4;
 for(let f=0;f<3;f++)for(const s of[-1,1]){const c=P.length/3,u=(f+1)%3,v=(f+2)%3;const T=i=>i<=n?[-1,i/n-1]:[1,(i-n-1)/n],m=2*n+2;for(let i=0;i<m;i++)for(let j=0;j<m;j++){const [a,ta]=T(i),[b,tb]=T(j),d=[0,0,0];d[f]=s;d[u]=Math.tan(ta*PI/4);d[v]=Math.tan(tb*PI/4);const e=nor(d),o=[0,0,0];o[f]=s*(h[f]-q);o[u]=a*(h[u]-q);o[v]=b*(h[v]-q);P.push(o[0]+e[0]*q,o[1]+e[1]*q,o[2]+e[2]*q);N.push(...e);if(i<m-1&&j<m-1){const g=c+i*m+j;s>0?I.push(g,g+m,g+1,g+1,g+m,g+m+1):I.push(g,g+1,g+m,g+1,g+m+1,g+m)}}}
 geo[k]=mkG(P,N,I);return k}
// --- cena: lista de peças [geometria, matriz, r1, r2, cor]
const COR3={corpo:[.80,.79,.77],pele:[.70,.69,.675],ferro:[.20,.215,.235],aco:[.66,.68,.70],pad:[.17,.27,.31],cabo:[.4,.4,.41]};let cor=[.86,.56,.16];
function peças(m,P,x){const J=osso(P),O=[],prim=new Set(x.p),sec=new Set(x.x),tom=(...ms)=>ms.some(q=>prim.has(q))?cor:ms.some(q=>sec.has(q))?cor.map((v,i)=>v*.5+COR3.corpo[i]*.5):COR3.corpo;
 const M=(o,X,Y,Z)=>[X[0],X[1],X[2],0,Y[0],Y[1],Y[2],0,Z[0],Z[1],Z[2],0,o[0],o[1],o[2],1];
 const cil=(p,q,r1,r2,c,sem)=>{const d=sub(q,p),l=len(d);if(l<.001)return;const Y=mul(d,1/l),X=nor(cro(abs(Y[1])<.9?[0,1,0]:[1,0,0],Y)),Z=cro(X,Y);O.push(['c',M(p,X,d,Z),r1,r2,c]);if(!sem){bol(p,r1,c);bol(q,r2,c)}};
 const bol=(p,r,c)=>O.push(['e',M(p,[r,0,0],[0,r,0],[0,0,r]),1,1,c]);
 const eli=(p,Y,N,ry,rn,rs,c)=>{Y=nor(Y);N=nor(perp(N,Y));const S=cro(N,Y);O.push(['e',M(p,mul(N,rn),mul(Y,ry),mul(S,rs)),1,1,c])};
 const cx=(p,X,Y,sx,sy,sz,c)=>{X=nor(X);Y=nor(perp(Y,X));O.push([caixa(sx,sy,sz),M(p,X,Y,cro(X,Y)),1,1,c])};
 const pt=(o,...k)=>{let p=o;for(let i=0;i<k.length;i+=2)p=add(p,k[i],k[i+1]);return p};
 const {U0,N0,Z0,U1,N1,Z1}=J,b=COR3.corpo,pe=COR3.pele;
 // equipamento
 const ferro=COR3.ferro,aco=COR3.aco,mid=mul(add(J.grR,J.grL),.5),Z=[0,0,1],lin=(p,q,r,c)=>cil(p,q,r,r,c,1),disco=(p,ax,r,e,c)=>lin(add(p,ax,-e/2),add(p,ax,e/2),r,c);
 const halt=(p,ax)=>{ax=nor(ax);lin(add(p,ax,-.12),add(p,ax,.12),.014,aco);for(const s of[1,-1]){disco(add(p,ax,.088*s),ax,.05,.03,ferro);disco(add(p,ax,.118*s),ax,.061,.034,ferro);disco(add(p,ax,.139*s),ax,.022,.012,aco)}};
 const barra=(p,l=1.75,ax=Z,r=.21)=>{lin(add(p,ax,-l/2),add(p,ax,l/2),.014,aco);for(const s of[1,-1]){const q=l/2-.17;lin(add(p,ax,(q-.05)*s),add(p,ax,(l/2)*s),.022,aco);disco(add(p,ax,(q-.045)*s),ax,.036,.02,aco);disco(add(p,ax,q*s),ax,r,.046,ferro);disco(add(p,ax,q*s),ax,r*.84,.034,PLA);disco(add(p,ax,q*s),ax,r*.80,.05,ferro);disco(add(p,ax,(q+.055)*s),ax,r*.74,.04,ferro);disco(add(p,ax,(q+.055)*s),ax,r*.5,.046,PLA);disco(add(p,ax,(q+.055)*s),ax,r*.46,.05,ferro);disco(add(p,ax,(q+.09)*s),ax,.034,.024,aco)}},PLA=[.40,.43,.45];
 const kett=(p,d=[0,-1,0])=>{const c=add(p,d,.15);bol(c,.09,ferro);for(const s of[1,-1])lin(add(p,Z,.045*s),add(c,Z,.06*s),.013,ferro);lin(add(p,Z,-.045),add(p,Z,.045),.014,ferro)};
 const neu=k=>nor(perp(add([1,0,0],[0,.4,0]),nor(sub(J['ha'+k],J['el'+k])))),maos=q=>/1$/.test(q)?['R']:['R','L'],post=(p,al)=>{const h=max(2.25,p[1]+.05);const x=p[0]+(al||0),z=p[2],d=Math.sign(al||1);for(const s of[1,-1])cx([x,h/2,z+.13*s],[1,0,0],[0,1,0],.05,h,.045,QUA);cx([x,h-.03,z],[1,0,0],[0,1,0],.06,.06,.3,QUA);cx([x,.03,z],[1,0,0],[0,1,0],.42,.05,.36,ferro);for(let k=0;k<9;k++)cx([x+.02*d,.1+k*.062,z],[1,0,0],[0,1,0],.1,.052,.2,ferro);lin([x+.02*d,.6,z],[x+.02*d,h-.05,z],.006,aco)},QUA=[.80,.82,.83];
 for(const e0 of m.eq||[]){const e=Array.isArray(e0)?e0[0]:e0,v=Array.isArray(e0)?e0:[];
  if(e==='bar'){const s=nor(sub(J.grR,J.grL));barra(mid,1.75,len(sub(J.grR,J.grL))>.12?s:Z)}else if(e==='ez'){barra(mid,1.05,Z,.12)}else if(e==='barB')barra(pt(J.c,U1,.03,N1,-.115));else if(e==='barF')barra(pt(J.c,U1,.0,N1,.15));else if(e==='barE')barra(mul(add(add(J.elR,J.elL),[.16,.12,0]),.5));else if(e==='barH')barra(pt(J.p,N0,.14),1.75);
  else if(/^dbn/.test(e))for(const k of maos(e))halt(J['gr'+k],neu(k));else if(/^dbz/.test(e))for(const k of maos(e)){const d=nor(sub(J['ha'+k],J['el'+k]));halt(J['gr'+k],perp(add(mul(Z1,1),[0,.001,0]),d))}
  else if(e==='kb'||e==='kb1')for(const k of maos(e)){const d=nor(sub(J['ha'+k],J['el'+k]));kett(J['gr'+k],d[1]>.3?[-.55,-.6,k==='R'?.55:-.55]:[0,-1,0])}else if(e==='kbg')kett(mid,m.nome==='swing'?nor(sub(J.haR,J.elR)):[0,-1,0]);
  else if(e==='gob')halt(add(mid,[0,-.06,0]),U1);else if(e==='gob2'){const d=nor(add(sub(J.haR,J.elR),sub(J.haL,J.elL)));halt(add(mid,d,.08),d)}else if(e==='gobH')halt(pt(J.p,N0,.15),Z);
  else if(e==='plate')disco(mid,nor(cro(sub(J.haR,J.elR),Z)),.17,.045,ferro);else if(e==='plateP'){disco(pt(J.p,[0,-1,0],.5),[1,0,0],.15,.05,ferro);lin(J.p,pt(J.p,[0,-1,0],.42),.007,COR3.cabo)}
  else if(e==='trap'){for(const s of[1,-1])lin([mid[0]-.38,mid[1],.26*s],[mid[0]+.38,mid[1],.26*s],.014,aco);for(const s of[1,-1]){lin([mid[0]+.38*s,mid[1],-.26],[mid[0]+.38*s,mid[1],.26],.014,aco)}barra([mid[0],mid[1],0],1.5)}
  else if(e==='mb')lin(add(mid,Z,-.27),add(mid,Z,.27),.016,aco);else if(e==='mbl'){lin(add(mid,Z,-.6),add(mid,Z,.6),.016,aco)}else if(e==='corda'||e==='mao2'){const t=m.eq.find(q=>q[0]==='cabo'),al=t?[t[1],t[2],t[3]||0]:mid,n=add(mid,nor(sub(al,mid)),.13);for(const k of['R','L'])lin(J['gr'+k],n,.012,ferro)}
  else if(/^pega/.test(e)){for(const k of maos(e)){const d=nor(sub(J['ha'+k],J['el'+k])),ax=nor(perp(Z,d));lin(add(J['gr'+k],ax,-.06),add(J['gr'+k],ax,.06),.015,ferro)}}
  else if(e==='cabo'||e==='cabo1'){const al=[v[1],v[2],v[3]||0],u=e==='cabo1'||m.eq.includes('pega1'),de=u?J.grR:m.eq.includes('pega')?null:m.eq.includes('corda')||m.eq.includes('mao2')?add(mid,nor(sub(al,mid)),.13):mid;if(u&&v[3]===undefined)al[2]=J.grR[2];if(e==='cabo1')al[2]=v[3]*1.05;if(de)lin(de,al,.007,COR3.cabo);else for(const k of['R','L'])lin(J['gr'+k],al,.007,COR3.cabo);post(al,al[2]&&abs(al[2])>.6?0:.05*Math.sign(al[0]||1));bol(al,.035,aco)}
  else if(e==='fio')lin(mid,[v[1],v[2],0],.007,COR3.cabo);else if(e==='cabo2')for(const [k,s] of[['R',1],['L',-1]]){const al=[v[1],v[2],(v[3]||.2)*s];lin(J['gr'+k],al,.007,COR3.cabo);if(v[3]||s>0)post(v[3]?al:[al[0],al[1],0]);bol(al,.035,aco)}
  else if(e==='cabope'){const al=[v[1],v[2],v[3]||-.1];lin(J.akL,al,.007,COR3.cabo);post(al);cil(add(J.akL,[0,.02,0]),add(J.akL,[0,-.02,0]),.05,.05,ferro,1)}
  else if(/^trx/.test(e)){const top=e==='trxA'?[-.55,2.35]:m.nome==='roda'?[-.1,2.3]:[m.nome==='invertida'?-.12:1.0,2.35];for(const k of['R','L']){const s=k==='R'?1:-1;lin(J['gr'+k],[top[0],top[1],.05*s],.009,ferro);lin(add(J['gr'+k],Z,-.05),add(J['gr'+k],Z,.05),.017,ferro)}lin([top[0],top[1],-.4],[top[0],top[1],.4],.022,aco)}
  else if(/^elas/.test(e))for(const k of maos(e)){lin(J['gr'+k],[0,.05,k==='R'?.13:-.13],.009,COR3.cabo)}
  else if(e==='land'||e==='landR'){const pv=[1.55,.05,0],de=e==='landR'?add(mid,[-.22,0,0]):mid;if(e==='landR'){const p2=[1.3,.05,0],d=nor(sub(p2,mid)),fim=add(mid,d,-.3);lin(fim,p2,.017,aco);disco(add(mid,d,.32),d,.19,.05,ferro)}else{const p2=[-1.2,.05,0];lin(p2,mid,.017,aco);disco(add(mid,nor(sub(p2,mid)),.16),nor(sub(p2,mid)),.15,.05,ferro)}}
  else if(/^alav/.test(e))for(const k of maos(e)){const s=k==='R'?1:-1,g=J['gr'+k],pv=[-.42,/desenv|latraise/.test(m.nome)?1.25:1.5,.52*s];if(m.nome==='remsent')pv[0]=.85;lin(g,add(g,Z,.1*s),.017,ferro);lin(add(g,Z,.1*s),pv,.02,aco);lin([pv[0],0,pv[2]],[pv[0],pv[1]+.05,pv[2]],.028,ferro)}
  else if(e==='rolo'||e==='roloT'){const s=e==='rolo'?1:-1;for(const k of['R','L']){const up=nor(sub(J['ak'+k],J['kn'+k])),fp=nor(perp(J['fd'+k],up)),c=add(add(J['ak'+k],up,-.05),fp,.075*s);lin(add(c,Z,-.09),add(c,Z,.09),.045,COR3.pad)}const up=nor(sub(J.akR,J.knR)),c=add(add(J.akR,up,-.05),nor(perp(J.fdR,up)),.075*s);lin([c[0],c[1],.27],[J.knR[0],J.knR[1],.27],.02,aco);lin([c[0],c[1],-.24],[c[0],c[1],.27],.014,aco)}
  else if(e==='almo')for(const s of[1,-1]){const k=J[s>0?'knR':'knL'],ad=m.K[0].F[2]>.2;cx(add(k,[-.05,0,(ad?-.08:.08)*s]),[1,0,0],[0,1,0],.2,.14,.04,COR3.pad)}
  else if(e==='barW'||e==='dbW'){const g=(P.wr||0)*R;for(const k of['R','L']){const d=[cos(g),-sin(g),0],h=add(J['ha'+k],d,.06);if(e==='dbW')halt(h,Z)}if(e==='barW')barra(add(mul(add(J.haR,J.haL),.5),[cos(g),-sin(g),0],.075),1.15,Z,.12)}
  else if(e==='ropes')for(const k of['R','L']){let p=J['gr'+k];const y0=p[1];for(let i=1;i<=9;i++){const q=[.42+i*.17,max(.04,mix(y0,.04,min(1,i/8))+(k==='R'?1:-1)*sin(i*1.1)*.1*(1-i/10)+.04),(k==='R'?.2:-.2)*(1-i/12)];lin(p,q,.02,ferro);p=q}}
 }
 // cenário fixo (calculado da primeira pose)
 const A=m._o||(m._o=osso(m.K[0])),pad=COR3.pad,placa=(c,U,N,l,e)=>cx(c,U,N,l,e,.27,pad);
 const enc=(s)=>{const c=add(mul(add(A.p,A.c),.5),A.N1,s*.15);const u=nor(sub(A.c,A.p));placa(add(c,u,s<0?.05:-.02),u,A.N1,s<0?.86:.6,.065);const h=c[1]-.05;if(h>.12)cx([c[0]-(s<0?.03:-.05),h/2,0],[1,0,0],[0,1,0],.06,h,.06,ferro);cx([c[0],.025,0],[1,0,0],[0,1,0],.55,.05,.34,ferro)};
 for(const c0 of m.pr||[]){const c=Array.isArray(c0)?c0[0]:c0,v=Array.isArray(c0)?c0:[];
  if(c==='enc')enc(-1);else if(c==='encF')enc(1);else if(c==='seat'){const y=A.p[1]-.13;cx([A.p[0]+.08,y,0],[1,0,0],[0,1,0],.4,.07,.34,pad);cx([A.p[0]+.02,y/2,0],[1,0,0],[0,1,0],.07,y,.07,ferro);cx([A.p[0]+.02,.02,0],[1,0,0],[0,1,0],.5,.04,.36,ferro)}
  else if(c==='carro'){const N=[cos(-20*R),-sin(-20*R),0],U=[sin(-20*R),cos(-20*R),0],q=add(mul(add(J.p,J.c),.5),N,-.16);placa(q,U,N,.8,.07);for(const s of[1,-1]){cx(add(add(J['sh'+(s>0?'R':'L')],U,.09),N,-.02),N,U,.24,.06,.1,pad);const b=add(add(A.p,N,-.24),Z,.2*s);lin(add(b,U,-.98),add(b,U,1.0),.02,aco)}cx([.32,.04,0],[1,0,0],[0,1,0],.42,.06,.6,ferro)}
  else if(c==='caixa'||c==='banco2'){const y=v[2],e=v[3]||.17;cx([v[1],y-.035,0],[1,0,0],[0,1,0],e*2,.07,.62,pad);for(const s of[1,-1])cx([v[1],y/2-.035,.24*s],[1,0,0],[0,1,0],e*1.6,y-.07,.05,ferro)}
  else if(c==='mesa'){const l=v[3]||.7,y=v[2];cx([v[1],y-.03,0],[1,0,0],[0,1,0],l*1.5,.07,.3,pad);for(const s of[1,-1])cx([v[1]+l*.55*s,(y-.06)/2,0],[1,0,0],[0,1,0],.05,y-.06,.24,ferro)}
  else if(c==='degrau')cx([v[1]+.05,v[2]/2,0],[1,0,0],[0,1,0],.26,v[2],.62,ferro);else if(c==='coxa'){const k=mul(add(A.knR,A.knL),.5);lin([k[0]-.1,k[1]+.12,-.24],[k[0]-.1,k[1]+.12,.24],.05,pad);cx([k[0]+.12,(k[1]+.12)/2,0],[1,0,0],[0,1,0],.05,k[1]+.12,.05,ferro)}
  else if(c==='barra'){lin([v[1],v[2],-.75],[v[1],v[2],.75],.018,aco);for(const s of[1,-1])cx([v[1],v[2]/2,.75*s],[1,0,0],[0,1,0],.06,v[2]+.05,.06,ferro)}
  else if(c==='paral'||c==='paralB'){const y=c==='paral'?.96:.7;for(const s of[1,-1]){lin([-.4,y,.28*s],[.4,y,.28*s],.022,aco);for(const q of[1,-1])cx([.36*q,y/2,.28*s],[1,0,0],[0,1,0],.05,y,.05,ferro)}}
  else if(c==='cadeira'){cx([-.17,1.3,0],[0,1,0],[1,0,0],.6,.07,.3,pad);for(const s of[1,-1]){cx([.04,1.24,.28*s],[1,0,0],[0,1,0],.42,.06,.1,pad);cx([-.2,.62,.28*s],[1,0,0],[0,1,0],.06,1.25,.06,ferro)}}
  else if(c==='parede')cx([-.31,.75,0],[1,0,0],[0,1,0],.05,1.5,1.1,aco);else if(c==='plat'){const p=mul(add(J.akR,J.akL),.5),d=nor(add(perp(sub(J.akR,J.knR),[0,0,1]),[0,0,0])),fd=nor([J.fdR[0],J.fdR[1],0]),n=[fd[1],-fd[0],0];cx(add(p,n,.09),fd,n,.62,.04,.6,ferro);const q=add(p,n,.5);for(const s of[1,-1])lin(add(add(p,n,.1),Z,.24*s),add(q,Z,.24*s),.016,aco)}
  else if(c==='apoio'){lin([.55,1.12,-.3],[.55,1.12,.3],.02,aco);for(const s of[1,-1])cx([.55,.56,.3*s],[1,0,0],[0,1,0],.05,1.12,.05,ferro)}
  else if(c==='romana'){const d=a(-42);placa(add(add(A.p,d,.17),[.68,.74,0].map((q,i)=>i<2?q*.14:0)),d,[.74,.67,0],.34,.08);cx([-.12,.4,0],[1,0,0],[0,1,0],.06,.8,.06,ferro);cx([-.2,.03,0],[1,0,0],[0,1,0],1.1,.05,.4,ferro);const k=A.akR;lin([k[0]-.07,k[1]+.09,-.25],[k[0]-.07,k[1]+.09,.25],.04,pad)}
  else if(c==='scott'){const e=A.elR,d=a(48);placa(add(add(A.shR,sub(A.elR,A.shR),.75),[.74,-.0,0],0).map((q,i)=>i===2?0:q+[-.045,-.085][i]*1),d,[.74,.67,0],.36,.07);cx([e[0]-.06,(e[1]-.12)/2,0],[1,0,0],[0,1,0],.06,e[1]-.12,.06,ferro)}
  else if(c==='colch')cx([-.15,.02,0],[1,0,0],[0,1,0],1.1,.04,.55,pad);else if(c==='bola'){const p=mul(add(J.akR,J.akL),.5);bol([p[0]+.02,.0,0].map((q,i)=>i===1?-.16:q),.24,pad)}
  else if(c==='esteira'){cx([0,.02,0],[1,0,0],[0,1,0],1.5,.05,.6,ferro);for(const s of[1,-1])lin([.68,.02,.28*s],[.6,1.12,.28*s],.022,ferro);cx([.62,1.14,0],[.4,1,0],[1,-.4,0],.18,.05,.6,ferro)}
  else if(c==='escada')for(const i of[0,1,2])cx([.1+i*.26,.05+i*.1,0],[1,0,0],[0,1,0],.28,.1+i*.2,.6,ferro);
  else if(c==='bike'){cil([-.26,.84,0],[-.12,.42,0],.022,.022,ferro);cx([-.26,.87,0],[1,0,0],[0,1,0],.24,.05,.16,pad);lin([-.12,.42,0],[.36,.5,0],.028,ferro);lin([.36,.5,0],[.34,1.12,0],.022,ferro);lin([.4,1.14,-.22],[.4,1.14,.22],.017,aco);disco([.46,.36,0],Z,.26,.05,ferro);for(const s of[1,-1])lin([.16,.4,.05*s],add(J[s>0?'akR':'akL'],[.05,-.07,0]),.016,aco);disco([.16,.4,0],Z,.09,.03,aco);cx([.1,.03,0],[1,0,0],[0,1,0],1.0,.05,.3,ferro)}
  else if(c==='elip'){for(const s of['R','L']){const k=J['ak'+s];cx([k[0]+.05,k[1]-.1,k[2]],[1,0,0],[0,1,0],.36,.04,.14,ferro);lin([k[0]+.2,k[1]-.1,k[2]],[.72,.3,k[2]],.018,aco);lin(J['gr'+s],[.62,.5,J['gr'+s][2]],.018,aco)}disco([.75,.32,0],Z,.24,.08,ferro);cx([.1,.03,0],[1,0,0],[0,1,0],1.6,.05,.4,ferro)}
  else if(c==='remo'){cx([-.05,.2,0],[1,0,0],[0,1,0],1.5,.05,.09,aco);cx([J.p[0],.265,0],[1,0,0],[0,1,0],.26,.06,.24,pad);disco([.95,.42,0],Z,.24,.09,ferro);for(const x of[-.7,.7])cx([x,.1,0],[1,0,0],[0,1,0],.06,.2,.4,ferro);for(const s of[1,-1])cx([.58,.28,.1*s],[.6,.8,0],[.8,-.6,0],.3,.03,.11,ferro)}
 }return O}
// --- corpo humano: ossos da malha seguem o esqueleto da pose
const GRU=['','Chest','Back','Shoulders','Biceps','Triceps','Quadriceps','Hamstrings','Glutes','Calves','Core','Trapezius','Forearms','Lower Back','Adductors','Tibialis','Neck'];
let H=null;
const b64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
// base ortonormal com Y no osso e X o mais perto possível de x
const bas=(o,Y,X)=>{Y=nor(Y);X=nor(perp(X,Y));return{o,Y,X,Z:cro(X,Y)}};
// leva a base b para a base a, esticando ky no osso e kx na largura; devolve 3 linhas (vec4)
function leva(b,a,ky=1,kx=1){const r=[];for(let i=0;i<3;i++){const l=[0,1,2].map(j=>a.X[i]*b.X[j]*kx+a.Y[i]*b.Y[j]*ky+a.Z[i]*b.Z[j]*kx);r.push(l[0],l[1],l[2],a.o[i]-l[0]*b.o[0]-l[1]*b.o[1]-l[2]*b.o[2])}return r}
const gira=(A,B,v)=>[0,1,2].map(i=>B.X[i]*dot(A.X,v)+B.Y[i]*dot(A.Y,v)+B.Z[i]*dot(A.Z,v)); // v na base A visto na base B
function minimo(d,e,v){const c=cro(d,e),k=1/(1+max(-.98,dot(d,e))),w=cro(c,v);return add(add(v,w),cro(c,w),k)}
function prontoCorpo(){if(H||!window.CORPO||!gl)return;const C=CORPO,v=b64(C.v),n=C.n,bt=v.length/n,d=new Uint8Array(v.length);for(let c=0;c<bt;c++)for(let i=0;i<n;i++)d[i*bt+c]=v[c*n+i];
 const vb=gl.createBuffer(),ib=gl.createBuffer(),I=b64(C.i);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);
 const tex=(im,near)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);const f=near?gl.NEAREST:gl.LINEAR;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};
 H={vb,ib,n:I.length/2,ts:tex(IMG.som),ti:tex(IMG.id,1),tl:gl.createTexture()};
 const im=IMG.som;if((im.width&(im.width-1))===0){gl.bindTexture(gl.TEXTURE_2D,H.ts);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o};
 const p=H.p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,`attribute vec3 p,g,n,m;attribute vec2 t;attribute vec4 b,w;uniform vec4 B[75];uniform mat4 V;uniform vec2 f;varying mediump vec3 N;varying highp vec2 u;varying mediump float D;
vec4 L(float i,int k){return B[int(i+.5)*3+k];}
void main(){float a=p.x<0.?f.x:f.y;vec4 q=vec4(mix(p,g,a),1.);vec3 r=mix(n,m,a);vec4 x=vec4(0.),y=vec4(0.),z=vec4(0.);
x=L(b.x,0)*w.x+L(b.y,0)*w.y+L(b.z,0)*w.z+L(b.w,0)*w.w;y=L(b.x,1)*w.x+L(b.y,1)*w.y+L(b.z,1)*w.z+L(b.w,1)*w.w;z=L(b.x,2)*w.x+L(b.y,2)*w.y+L(b.z,2)*w.z+L(b.w,2)*w.w;
N=vec3(dot(x.xyz,r),dot(y.xyz,r),dot(z.xyz,r));u=t;gl_Position=V*vec4(dot(x,q),dot(y,q),dot(z,q),1.);D=gl_Position.w;}`));
 gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 N;varying highp vec2 u;varying float D;uniform sampler2D S,I,C;uniform vec3 E;uniform float s;uniform vec2 z;
void main(){vec3 n=normalize(N);if(s>.5){gl_FragColor=vec4(n*.5+.5,clamp((D-z.x)/z.y,0.,.98));return;}
vec3 t=texture2D(S,u).rgb;float i=floor(texture2D(I,u).r*255.+.5);vec4 c=texture2D(C,vec2((i+.5)/32.,.5));float o=t.r*1.5;
float d=max(dot(n,normalize(vec3(.35,.8,.5)+E*.75)),0.),b=max(dot(n,normalize(vec3(-.6,.25,-.5))),0.),h=.5+.5*n.y,v=max(dot(n,normalize(E)),0.);
float l=.36+.15*h+.56*d+.10*b;
vec3 k=vec3(.94,.925,.905)*(o*1.1-.1);k=mix(k,vec3(.115,.118,.125)*(o*.6+.5),smoothstep(.35,.65,t.g));k=mix(k,vec3(.15,.145,.14)*o,smoothstep(.3,.7,t.b));
k=mix(k,c.rgb*(o*1.25-.25),c.a);float e=pow(1.-v,3.);
float hl=pow(max(dot(n,normalize(normalize(vec3(.35,.8,.5))+normalize(E))),0.),28.);
gl_FragColor=vec4(k*l*(1.-.28*e)+hl*.10*(1.-c.a*.4),1.);}`));
 ['p','g','n','m','t','b','w'].forEach((a,i)=>gl.bindAttribLocation(p,i,a));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.log(gl.getProgramInfoLog(p));H=null;window.CORPO=null;return}
 H.u={};for(const q of['V','f','S','I','C','E','s','z'])H.u[q]=gl.getUniformLocation(p,q);H.u.B=gl.getUniformLocation(p,'B[0]');
 const j=C.j,F=[0,0,1],K=[-1,0,0],Yc=[0,1,0];H.b={};const q=H.b;// repouso
 const m0=mul(add(j.L.hp,j.R.hp),.5),s0=mul(add(j.L.sh,j.R.sh),.5);q.pel=bas(m0,Yc,F);q.mid=bas([0,m0[1]+(s0[1]-m0[1])*.515,(m0[2]+s0[2])/2],Yc,F);q.che=bas(s0,Yc,F);q.nec=bas(j.nk,sub(j.hd,j.nk),F);q.hea=bas(j.hd,Yc,F);q.alt=s0[1]-m0[1];q.lnk=len(sub(j.nk,s0));q.lnc=len(sub(j.hd,j.nk));
 for(const s of['R','L']){const J=j[s],ub=nor(sub(J.el,J.sh)),ua=nor(sub(J.wr,J.el)),fb=nor(perp(ua,ub)),uc=nor(sub(J.kn,J.hp)),up=nor(sub(J.ak,J.kn));
  q['upA'+s]=bas(J.sh,ub,fb);q['upB'+s]=bas(J.sh,ub,fb);q['sho'+s]=q['upA'+s];q['foA'+s]=bas(J.el,ua,cro(cro(ub,fb),ua));q['foB'+s]=bas(J.el,ua,J.X);q['han'+s]=bas(J.wr,J.AL,J.X);q['thA'+s]=bas(J.hp,uc,F);q['thB'+s]=q['thA'+s];q['shi'+s]=bas(J.kn,up,F);const fd=nor([J.ft[0],0,J.ft[2]]);q['foo'+s]=bas(J.ak,fd,Yc);
  q['l'+s]=[len(sub(J.el,J.sh)),len(sub(J.wr,J.el)),len(sub(J.kn,J.hp)),len(sub(J.ak,J.kn))];q['g'+s]=add(add(J.wr,J.AL,.088),J.PA,.030)}}
const ORD=['pel','mid','che','nec','hea'];for(const s of'RL')for(const o of['sho','upA','upB','foA','foB','han','thA','thB','shi','foo'])ORD.push(o+s);
// o que cada mão segura: 0 aberta, 1 fechada; e para onde aponta o polegar
const SUPINA=/^(rosca|concentrada|scott|roscaS|inversa)/;
function maoAlvo(m,P,J,s){const k=s,ua=nor(sub(J['ha'+k],J['el'+k])),sg=s==='R'?1:-1,med=[0,0,-sg],nomes=(m.eq||[]).map(e=>Array.isArray(e)?e[0]:e),tem=r=>nomes.some(e=>r.test(e)),um=nomes.some(e=>/1$/.test(e)&&!/cabo1/.test(e))&&s==='L';
 const eq=!um&&nomes.some(e=>!/^(barB|barH|gobH|cabope|rolo|roloT|almo|plateP|barE|nada|elasp)$/.test(e))||(m.pr||[]).some(c=>/^(barra|paral|apoio|bike|elip|remo)/.test(Array.isArray(c)?c[0]:c));
 const chao=!eq&&J['ha'+k][1]<.75&&ua[1]<(J.U1[1]<.6?-.2:-.55)&&(J.p[1]<.62||J.U1[1]<.75)&&!P.aberta;
 if(tem(/^barB$/)||m.nome==='elevpel'&&tem(/^barH$/))return{f:1,X:med};if(!eq)return chao?{f:0,chao:1}:{f:P.aberta?0:.45};
 const neu=nor(perp([1,.4,0],ua));
 if(tem(/^(dbn|pega|kb|kb1|dbn1|trap|corda|trx|paral)/)||(m.pr||[]).some(c=>/^paral/.test(Array.isArray(c)?c[0]:c)))return{f:1,X:neu};
 if(tem(/^(gob|kbg|plate|mao2)/))return{f:.75,X:neu};
 if(tem(/^barF$/))return{f:.8,X:med};
 let ax=med;if(tem(/^dbz/))ax=mul(J.Z1,-sg);if(m.sup||!m.pron&&SUPINA.test(m.nome||''))ax=mul(ax,-1);return{f:1,X:ax}}
// As mãos e os braços têm escolhas que mudam de uma pose para outra (palma no chão, lado do polegar, cotovelo reto).
// Para nada pular, o ciclo inteiro é amostrado uma vez, o giro de cada osso é alisado e só então vira animação.
const NC=120,GIRAM=[];for(const s of'RL')for(const o of['sho','upA','upB','foA','foB','thA','thB','shi','foo'])GIRAM.push(o+s);
const fase=(m,t)=>{const f=(t*.42*(m.v||1))%1;return f<0?f+1:f};
// média circular; largura em amostras
const gauss=(v,L,d)=>{if(L<.3)return v;const w=[],R=Math.ceil(L*2.6);let z=0;for(let k=-R;k<=R;k++){const g=Math.exp(-(k*k)/(2*L*L));w.push(g);z+=g}return v.map((_,i)=>{let x=0;for(let k=-R;k<=R;k++){const j=i+k,n=v.length,q=((j%n)+n)%n;x+=(v[q]+d*Math.floor(j/n))*w[k+R]}return x/z})};
// alisa a direção X(k) em torno do eixo Y(k); meio = objeto simétrico, em que polegar para um lado ou outro é igual
function alisa(Y,X,meio){const n=Y.length,ref=[nor(perp(X[0],Y[0]))],per=meio?PI:2*PI;for(let k=1;k<n;k++)ref.push(nor(perp(dot(Y[k-1],Y[k])>-.95?minimo(Y[k-1],Y[k],ref[k-1]):ref[k-1],Y[k])));
 let ang=X.map((x,k)=>{const x1=nor(perp(x,Y[k]));return Math.atan2(dot(cro(Y[k],ref[k]),x1),dot(ref[k],x1))});for(let k=1;k<n;k++)ang[k]-=Math.round((ang[k]-ang[k-1])/per)*per;
 const fecho=nor(perp(minimo(Y[n-1],Y[0],ref[n-1]),Y[0])),hol=Math.atan2(dot(cro(Y[0],fecho),ref[0]),dot(fecho,ref[0]));let volta=ang[0]+hol-ang[n-1];volta-=Math.round(volta/per)*per;volta=ang[n-1]+volta-ang[0];/* ganho por volta */
 const passo=v=>{let p=0;for(let k=1;k<n;k++)p=max(p,abs(v[k]-v[k-1]));return p};let L=1,g=gauss(ang,L,volta);while(passo(g)>.075&&L<26){L*=1.45;g=gauss(ang,L,volta)}
 return g.map((t,k)=>{const b=cro(Y[k],ref[k]);return add(mul(ref[k],cos(t)),b,sin(t))})}
function prepara(m){const N=m.K.length===2&&m.K[0]===m.K[1]?1:NC,T=1/(.42*(m.v||1)),c={N,han:{},x:{}};if(N===1)return m._c=c;m._c=c;const Q=[];for(let k=0;k<N;k++){const P=pose(m,T*k/N);Q.push([P,osso(P)])}
 for(const s of['R','L']){const M=Q.map(([P,J])=>maoAlvo(m,P,J,s)),fr=M.filter(x=>x.chao).length/N,so=fr>.8?1:fr<.22?0:null;let w=M.map(x=>so??(x.chao?1:0));w=gauss(w,so===null?5:0,0);c.w??={};c.w[s]=w;c.f??={};c.f[s]=gauss(M.map(x=>x.chao?0:x.f),3,0)}
 let F=Q.map(([P,J],k)=>quadros(m,P,J,{k}));
 for(const s of['R','L']){const o='han'+s;c.han[s]=alisa(F.map(a=>a[o].Y),F.map(a=>a[o].X),F.every(a=>a['sim'+s]))}
 F=Q.map(([P,J],k)=>quadros(m,P,J,{k,h:1}));for(const o of GIRAM)c.x[o]=alisa(F.map(a=>a[o].Y),F.map(a=>a[o].X),false);return c}
const entreX=(l,u)=>{const n=l.length,i=Math.floor(u)%n,f=u-Math.floor(u);return add(mul(l[i],1-f),l[(i+1)%n],f)},entreN=(l,u)=>{const n=l.length,i=Math.floor(u)%n,f=u-Math.floor(u);return l[i]*(1-f)+l[(i+1)%n]*f};
function ossos(m,P,J,t=0){const c=m._c||prepara(m),q=H.b,O=new Float32Array(75*4),a=quadros(m,P,J,c.N===1?null:{u:fase(m,t)*c.N,h:1,x:1});ORD.forEach((o,i)=>O.set(leva(q[o],a[o],...a.S[o]),i*12));return O}
function quadros(m,P,J,A){const q=H.b,a={},K=1.04,C=m._c,u=A?A.u??A.k:0;
 const mh=mul(add(J.hpR,J.hpL),.5),cs=mul(add(J.shR,J.shL),.5),alt=len(sub(J.m,mh))+len(sub(cs,J.m)),ky=alt/q.alt;
 a.pel=bas(mh,J.U0,J.N0);a.mid=bas(J.m,add(J.U0,J.U1),add(J.N0,J.N1));a.che=bas(cs,J.U1,J.N1);const hn=nor(perp(J.N1,J.Hd));
 const nk=add(cs,J.U1,q.lnk*ky),nd=nor(add(mul(J.U1,.55),J.Hd,.6)),hd=add(nk,add(mul(nd,.95),J.N1,.18),q.lnc*K);a.nec=bas(nk,sub(hd,nk),add(J.N1,hn));a.hea=bas(hd,J.Hd,hn);
 const S={pel:[ky,K],mid:[ky,K],che:[ky,K],nec:[K,K],hea:[K,K]};
 for(const s of['R','L']){const sh=J['sh'+s],el=J['el'+s],ha=J['ha'+s],L=q['l'+s],ub=nor(sub(el,sh)),ua0=nor(sub(ha,el)),M=maoAlvo(m,P,J,s);
  // ombro: rotação mínima a partir do tronco
  const d0=gira(q.che,a.che,q['upA'+s].Y),f0=gira(q.che,a.che,q['upA'+s].X),fT=minimo(d0,ub,f0),meio=nor(add(d0,ub)),fM=minimo(d0,meio,f0);
  const dobra=perp(ua0,ub),fb=nor(add(mul(dobra,1.6),fT,.35));
  a['sho'+s]=bas(sh,meio,fM);a['upA'+s]=bas(sh,ub,nor(add(fT,fb,.7)));a['upB'+s]=bas(sh,ub,fb);
  const lat=cro(ub,fb);// punho
  const foA0=bas(el,ua0,cro(lat,ua0)),Xr=gira(q['foA'+s],foA0,q['han'+s].X);let X=M.X||Xr,Y=ua0,w=ha;
  // palma no chão: peso de 0 a 1, para apoiar e soltar sem salto
  const wc=A?entreN(C.w[s],u):M.chao?1:0;let sim=!!M.X;
  if(wc>.001){const fr=nor([J.Hd[0]*.8+(abs(J.Hd[0])+abs(J.Hd[2])<.2?1:0),0,J.Hd[2]]);let Xc=mul(cro([0,1,0],fr),s==='R'?1:-1);
   const PA=[0,-1,0],B0=q['han'+s],c=cro(Xc,fr),b=cro(B0.X,B0.Y),j=CORPO.j[s];if(dot(b,j.PA)*dot(c,PA)<0)Xc=mul(Xc,-1);X=add(mul(nor(X),1-wc),Xc,wc);Y=nor(add(mul(Y,1-wc),fr,wc));w=[ha[0]-fr[0]*.03*wc,mix(ha[1],max(ha[1],.045),wc),ha[2]-fr[2]*.03*wc];sim=false}
  const HB=bas(w,Y,A?.h?entreX(C.han[s],u):X);a['sim'+s]=sim;const fe=A?entreN(C.f[s],u):M.f;
  if(M.f>.4&&M.X){const g0=sub(q['g'+s],CORPO.j[s].wr),g1=mul(gira(q['han'+s],HB,g0),K);w=sub(J['gr'+s],g1);HB.o=w}
  if(P.wr&&M.f){const t=P.wr*R,c=HB;HB.Y=nor(add(mul(c.Y,cos(t*.6)),c.Z,0));}
  const ua=nor(sub(w,el));a['foA'+s]=bas(el,ua,cro(lat,ua));const Xh=dot(Xr,HB.X)<-.6?add(HB.X,Xr,.3):HB.X;a['foB'+s]=bas(el,ua,add(nor(perp(Xr,ua)),nor(perp(Xh,ua)),1.1*(1-wc)));a['han'+s]=HB;H['f'+s]=fe*(1-wc);
  const kU=len(sub(el,sh))/L[0],kF=len(sub(w,el))/L[1];S['sho'+s]=[K,K];S['upA'+s]=S['upB'+s]=[kU,K];S['foA'+s]=S['foB'+s]=[kF,K];S['han'+s]=[K,K];
  const hp=J['hp'+s],kn=J['kn'+s],ak=J['ak'+s],uc=nor(sub(kn,hp)),up=nor(sub(ak,kn)),c0=gira(q.pel,a.pel,q['thA'+s].Y),n0=gira(q.pel,a.pel,q['thA'+s].X),nT=minimo(c0,uc,n0),fr=nor(add(mul(perp(up,uc),-1.8),nT,.45)),lq=cro(uc,fr);
  a['thA'+s]=bas(hp,uc,add(nT,fr,.6));a['thB'+s]=bas(hp,uc,fr);const fd=J['fd'+s];a['shi'+s]=bas(kn,up,add(nor(cro(lq,up)),nor(perp(fd,up)),.5));a['foo'+s]=bas(ak,fd,mul(perp(up,fd),-1));
  S['thA'+s]=S['thB'+s]=[len(sub(kn,hp))/L[2],K];S['shi'+s]=[len(sub(ak,kn))/L[3],K];S['foo'+s]=[K,K]}
 if(A?.x)for(const o of GIRAM)a[o]=bas(a[o].o,a[o].Y,entreX(C.x[o],u));a.S=S;return a}
const PRI=[.96,.60,.13],SEC=[.97,.84,.60];
function pintaCorpo(m,P,J,x,VP,zz,prof,dist,s,t){gl.useProgram(H.p);const u=H.u;gl.uniformMatrix4fv(u.V,false,VP);if(s||!H.O)H.O=ossos(m,P,J,t);gl.uniform4fv(u.B,H.O);gl.uniform2f(u.f,H.fR,H.fL);gl.uniform3fv(u.E,zz);gl.uniform1f(u.s,s);gl.uniform2f(u.z,dist-prof/2,prof);
 const c=new Uint8Array(128);GRU.forEach((g,i)=>{if(!i)return;const p=x.p.includes(g),q=(x.x||[]).includes(g),k=p?PRI:SEC;if(p||q){c.set(k.map(v=>v*255),i*4);c[i*4+3]=p?242:215}});
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,H.tl);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,32,1,0,gl.RGBA,gl.UNSIGNED_BYTE,c);for(const f of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,f,gl.NEAREST);gl.uniform1i(u.C,2);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,H.ti);gl.uniform1i(u.I,1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,H.ts);gl.uniform1i(u.S,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,H.vb);const A=[[3,gl.SHORT,0],[3,gl.SHORT,10],[3,gl.BYTE,16],[3,gl.BYTE,19],[2,gl.UNSIGNED_SHORT,6],[4,gl.UNSIGNED_BYTE,22,1],[4,gl.UNSIGNED_BYTE,26]];A.forEach(([n,t,o,cru],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,!cru,32,o)});
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,H.ib);gl.drawElements(gl.TRIANGLES,H.n,gl.UNSIGNED_SHORT,0);for(let i=0;i<7;i++)gl.disableVertexAttribArray(i)}
const IMG={};let cheg=0;const espera=[];
function carrega(){if(!window.CORPO||cheg)return;cheg=1;Promise.all(['som','id'].map(k=>{const i=new Image();i.src=CORPO[k];return i.decode().then(()=>IMG[k]=i)})).then(()=>{cheg=2;espera.splice(0).forEach(f=>f())},()=>EU.falhou())}
// --- câmera e desenho
const mat4=(a,b)=>{const o=[];for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o.push(s)}return o};
function quadro(m){if(m.q)return m.q;const n=[9,9,9],x=[-9,-9,-9],v=(p,r=.12)=>p.forEach((c,i)=>{n[i]=min(n[i],c-r);x[i]=max(x[i],c+r)});for(let i=0;i<=16;i++){const J=osso(pose(m,i/16/(.42*(m.v||1))));for(const k of['hd','p','haR','haL','elR','elL','akR','akL','knR','knL','grR','grL'])v(J[k])}n[1]=min(n[1],0);return m.q={c:mul(add(n,x),.5),d:sub(x,n),n,x}}
const desenha=(x,t,w,h,gi,fundo,fino)=>pinta3(acha(x),x,t,w,h,gi,fundo,fino);
function pinta3(m,x,t,w,h,gi=0,fundo,fino){if(!m||!liga())return null;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 const esc=fundo&&fundo[0]<.3;COR3.cabo=esc?[.62,.62,.62]:[.4,.4,.41];if(cheg!==2)return null;prontoCorpo();if(!H)return null;const PO=pose(m,t),JO=osso(PO),O=peças(m,PO,x),q=quadro(m),g=((m.cam??32)+gi)*R,e=13*R,asp=w/h,fov=20*R;
 const D=[sin(PI/2-g+0)*0+cos(g-PI/2)*0+sin(g)*cos(e)*1,sin(e),cos(g)*cos(e)];const dir=nor([sin(g)*cos(e),sin(e),cos(g)*cos(e)]),zz=dir,xx=nor(cro([0,1,0],zz)),yy=cro(zz,xx);
 let mw=0,mh=0;for(let i=0;i<8;i++){const p=[(i&1?1:-1)*q.d[0]/2,(i&2?1:-1)*q.d[1]/2,(i&4?1:-1)*q.d[2]/2];mw=max(mw,abs(dot(p,xx)));mh=max(mh,abs(dot(p,yy)))}
 const f=1/Math.tan(fov/2),dist=max(mh*f,mw*f/asp)*(fino&&!m.reto?.86:1)*1.05+(fino&&!m.reto?.42:.6),eye=add(q.c,zz,dist),V=[xx[0],yy[0],zz[0],0,xx[1],yy[1],zz[1],0,xx[2],yy[2],zz[2],0,-dot(xx,eye),-dot(yy,eye),-dot(zz,eye),1],nr=.5,fr=30,Pm=[f/asp,0,0,0,0,f,0,0,0,0,(fr+nr)/(nr-fr),-1,0,0,2*fr*nr/(nr-fr),0];
 const VP=mat4(Pm,V);gl.useProgram(pr);gl.viewport(0,0,w,h);gl.uniformMatrix4fv(loc.V,false,VP);gl.uniform3fv(loc.E,zz);const prof=len(q.d)+.8;gl.uniform2f(loc.z,dist-prof/2,prof);
 const go=(s)=>{pintaCorpo(m,PO,JO,x,VP,zz,prof,dist,s,t);gl.useProgram(pr);let ult;gl.uniform1f(loc.s,s);for(const [k,M,r1,r2,c] of O){if(k!==ult){const G=geo[k];for(const [i,n] of['p','n'].entries()){const l=gl.getAttribLocation(pr,n);gl.bindBuffer(gl.ARRAY_BUFFER,G.b[i]);if(l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0)}}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,G.i);ult=k}gl.uniformMatrix4fv(loc.M,false,M);gl.uniform2f(loc.r,k==='c'?r1:1,k==='c'?r2:1);if(!s)gl.uniform3fv(loc.c,c);gl.drawElements(gl.TRIANGLES,geo[k].n,gl.UNSIGNED_SHORT,0)}};
 const limpa=(...c)=>{gl.clearColor(...c);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)};
 alvo(w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);limpa(.5,.5,.5,1);go(1);gl.bindFramebuffer(gl.FRAMEBUFFER,null);limpa(0,0,0,0);go(0);
 const tr=m.tr?max(.6,h/m.tr):max(.55,h/(fino?800:540));gl.useProgram(pt);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindTexture(gl.TEXTURE_2D,tx);gl.uniform1i(lp.T,0);gl.uniform2f(lp.d,tr/w,tr/h);gl.uniform4f(lp.l,.085,.08,.075,fino?.4:.92);
 const aq=gl.getAttribLocation(pt,'q');gl.bindBuffer(gl.ARRAY_BUFFER,qd);gl.enableVertexAttribArray(aq);gl.vertexAttribPointer(aq,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);return cv}
// --- corpo parado, em pose anatômica: v = 1 de frente, -1 de costas
const PARADO=[{p:[0,.985],t:0,F:pe(0,.135),fz:.42,k:[1,0,.12],u:[.02,-1,.3],f:[.14,-1,.2],aberta:1}];PARADO.push(PARADO[0]);
const CX={tudo:[.93,1.68,.7],cima:[1.45,.72,.7],baixo:[.55,.92,.56]},POST=/^(Back|Triceps|Hamstrings|Glutes|Calves|Lower Back|Trapezius)$/;
const MEIO={Chest:1.4,Back:1.32,Shoulders:1.42,Biceps:1.28,Triceps:1.3,Quadriceps:.76,Hamstrings:.72,Glutes:.92,Calves:.36,Core:1.16,Trapezius:1.46,Forearms:1.08,'Lower Back':1.1,Adductors:.8,Tibialis:.32,Neck:1.6};
function corpo3(p,s,v,q,w,h,fundo,fino,gi=0){const b=typeof q==='number'?[q,.5,.42]:CX[q]||CX.tudo,m={K:PARADO,reto:1,tr:q==='tudo'?900:typeof q==='number'?560:640,cam:v*90+gi,q:{c:[0,b[0],0],d:[.02,b[1],b[2]]}};return pinta3(m,{p,x:s},0,w,h,0,fundo,fino)}
// data-corpo="principais|secundários|recorte|aspecto": frente e costas lado a lado, ou só a vista do músculo
const lerC=c=>{const [a,b,q]=c.dataset.corpo.split('|'),l=t=>t?t.split(','):[];return [l(a),l(b),q]};
function posaC(c){const r=c.getBoundingClientRect(),d=min(2,devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);if(!w||!h)return false;
 const [p,s,q]=lerC(c),um=q==='um',fino=r.height<140,k=2,V=um?[POST.test(p[0])?-1:1]:[1,-1],a=um?w:min(w/2,h*(q==='tudo'?.47:q==='cima'?.98:.68)),x0=(w-a*V.length)/2,fd=sombra(c);
 const o=document.createElement('canvas');o.width=w;o.height=h;const x=o.getContext('2d');x.imageSmoothingQuality='high';
 for(let i=0;i<V.length;i++){const g=corpo3(p,s,V[i],um?MEIO[p[0]]??1:q,Math.round(a*k),h*k,fd,fino);if(!g)return false;x.drawImage(g,x0+a*i,0,a,h)}
 c.width=w;c.height=h;c.getContext('2d').drawImage(o,0,0);return true}
const chaveC=c=>c.dataset.corpo+'|'+c.clientWidth+'x'+c.clientHeight+(document.documentElement.dataset.ct||'');
const surge=c=>{if(!calmo)c.animate([{opacity:0},{opacity:1}],{duration:260,easing:'ease-out'})};
function fazC(c){const k=chaveC(c),o=feito.get(k);if(o){c.width=o.width;c.height=o.height;c.getContext('2d').drawImage(o,0,0);return}if(posaC(c)){const n=document.createElement('canvas');n.width=c.width;n.height=c.height;n.getContext('2d').drawImage(c,0,0);feito.set(k,n);surge(c)}}
// tocar no corpo: descobre o músculo sob o dedo
function qualM(c,ev){const r=c.getBoundingClientRect(),[,,q]=lerC(c),h=r.height,a=min(r.width/2,h*.47),x=ev.clientX-r.left-(r.width-a*2)/2,y=ev.clientY-r.top,i=x<a?0:1;if(x<0||x>=a*2)return;const W=Math.round(a),H=Math.round(h),t=document.createElement('canvas');t.width=t.height=9;const g=t.getContext('2d',{willReadFrequently:true});let mx=0,me;
 for(const m of Object.keys(MEIO)){const f=corpo3([m],[],i?-1:1,q,W,H,null,1);if(!f)return;g.clearRect(0,0,9,9);g.drawImage(f,Math.round(x-a*i)-4,Math.round(y)-4,9,9,0,0,9,9);const d=g.getImageData(0,0,9,9).data;let n=0;for(let j=0;j<d.length;j+=4)if(d[j]-d[j+1]>40)n++;if(n>mx){mx=n;me=m}}return me}
document.addEventListener('click',e=>{const c=e.target.closest?.('canvas[data-toca]');if(!c)return;const m=qualM(c,e);if(m)c.closest('dialog,main')?.querySelector(`[data-a=mus][data-v="${m}"]`)?.click()});
// --- liga aos <canvas data-mov="id"> da página
let ID={},rodando=0;const est=new WeakMap(),calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
const sombra=c=>{const v=getComputedStyle(c).getPropertyValue('--sombra').trim().split(/\s+/).map(Number);return v.length===3&&!v.some(isNaN)?v:null};
function copia(c,t,gi){const r=c.getBoundingClientRect(),d=min(2,devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);if(!w||!h)return false;const mi=!!c.dataset.mini,q=mi?3/d:d<1.5?2:1.5,s=desenha(ID[c.dataset.mov||c.dataset.mini],t,Math.round(w*q),Math.round(h*q),gi,sombra(c),mi);if(!s)return false;if(c.width!==w||c.height!==h){c.width=w;c.height=h}const x=c.getContext('2d');x.imageSmoothingQuality='high';x.clearRect(0,0,w,h);x.drawImage(s,0,0,w,h);return true}
let ant=0,rel=0;function volta(ts){const l=[...document.querySelectorAll('canvas[data-mov]')];if(!l.length){rodando=0;return}requestAnimationFrame(volta);if(ts-ant<(custo>9?28:12))return;const c0=performance.now();const dt=min(.1,(ts-ant)/1000);ant=ts;const dg0=document.querySelector('dialog[open]');for(const c of l){if(dg0&&!dg0.contains(c))continue;const r=c.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight||!r.width)continue;let e=est.get(c);if(!e){e={t:calmo?1.19:tempo[c.dataset.mov]||0,g:0,p:calmo};est.set(c,e)}if(!e.p)e.t+=dt;else if(e.f)continue;tempo[c.dataset.mov]=e.t;copia(c,e.t,e.g);e.f=e.p}custo=custo*.9+(performance.now()-c0)*.1}
let custo=0;const tempo={};
const vis=new IntersectionObserver(L=>{for(const e of L)if(e.isIntersecting){vis.unobserve(e.target);fila.push(e.target)}if(fila.length&&!vis.o){vis.o=1;requestAnimationFrame(mini)}},{rootMargin:'200px'}),fila=[];
const feito=new Map(),chave=c=>c.dataset.mini+'|'+c.clientWidth+(document.documentElement.dataset.ct||'');
function mini(){if(liga()&&cheg<2&&cheg>=0){vis.o=1;espera.push(()=>requestAnimationFrame(mini));return}for(let i=0;i<5&&fila.length;i++){const c=fila.shift();if(c.dataset.corpo){if(c.isConnected)fazC(c);continue}if(c.isConnected&&copia(c,.36/.42/(acha(ID[c.dataset.mini])?.v||1),0)){const o=document.createElement('canvas');o.width=c.width;o.height=c.height;o.getContext('2d').drawImage(c,0,0);feito.set(chave(c),o);surge(c)}}if(fila.length)requestAnimationFrame(mini);else vis.o=0}
let dg=null;addEventListener('pointerdown',e=>{const c=e.target.closest?.('canvas[data-mov]');if(c&&!c.closest('button'))dg={c,x:e.clientX,m:0}});addEventListener('pointermove',e=>{if(!dg)return;const s=est.get(dg.c);if(!s)return;const d=e.clientX-dg.x;dg.m+=abs(d);dg.x=e.clientX;s.g-=d*.6;s.f=0});addEventListener('pointerup',()=>{if(dg&&dg.m<6){const s=est.get(dg.c);if(s){s.p=!s.p;s.f=0;dg.c.parentElement.classList.toggle('parado',s.p)}}dg=null});addEventListener('pointercancel',()=>dg=null);
new MutationObserver(()=>{if(EU.pronto)EU.ativa()}).observe(document.documentElement,{childList:true,subtree:true});
const EU={pronto:0,acha,desenha,corpo3,usa(o){ID=o;EU.pronto=1;EU.ativa()},tem:x=>!!x&&!!acha(x)&&liga()&&cheg>=0,liga:()=>!!liga()&&cheg>=0,nome:x=>x&&acha(x)?.nome,corpo:carrega,falhou(){cheg=-1;espera.splice(0).forEach(f=>f())},espera:f=>cheg===2?f():espera.push(f),ativa(){document.querySelectorAll('canvas[data-corpo]:not([data-v])').forEach(c=>{c.dataset.v=1;if(feito.has(chaveC(c)))fazC(c);else vis.observe(c)});document.querySelectorAll('canvas[data-mini]:not([data-v])').forEach(c=>{c.dataset.v=1;const o=feito.get(chave(c));if(o){c.width=o.width;c.height=o.height;c.getContext('2d').drawImage(o,0,0)}else vis.observe(c)});if(!rodando&&document.querySelector('canvas[data-mov]')){rodando=1;requestAnimationFrame(volta)}},T};return EU;
})();
