// The interactive map. Plain script, runs after d3 and topojson-client.
// Territories are keyed by their Romanian name; N() gives the name in the page language.
{
const T=JSON.parse(document.getElementById('t').textContent),EN=T.lang==='en';
const E=[-5000,-1000,500,1500,1800];
const PAL=['#e2664f','#e9a23b','#f0cf65','#9dbb61','#5fa777','#57b3a6','#7fc4d6','#6b93d1','#a593d8','#c983bd','#e99aa8','#c9a27a','#cd8350','#ded6b0'];
// Per era: deep sea and the colour of land without data (same order as data-e in style.css)
const MARE=['#2a1b04','#330d07','#0b1a4d','#06291e','#05070b'],GOL=['#4a3712','#54251d','#243774','#214a3c','#1f242d'];
let era=1;const linistit=matchMedia('(prefers-reduced-motion:reduce)');
const USCAT=135e6; // km², without Antarctica
const t=(k,v)=>T[k].replaceAll(/\{(\w*)\}/g,(_,p)=>p?v[p]:v);
const $=i=>document.getElementById(i),cv=$('c'),x=cv.getContext('2d');
const ani=y=>y<0?t('iHr',-y):y<1000?t('dHr',y):''+y;
const esc=s=>s.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const nr=(v,d)=>EN?v.toFixed(d):v.toFixed(d).replace('.',',');
const km=a=>a>=1e6?t('milKm',nr(a/1e6,1)):t('miiKm',Math.max(1,Math.round(a/1e3)).toLocaleString(T.lang));
const lume=m=>m>=1000?t('miliarde',nr(m/1000,2)):t('mil',m);
const get=f=>fetch('/d/'+f+'.json').then(r=>{if(!r.ok)throw Error(f);return r.json()});
const prj=d3.geoEqualEarth().scale(180).translate([0,0]).rotate([0,0]);
const X0=prj([-168,62])[0]-6,X1=prj([179,-38])[0]+4,T0=prj([0,83])[1],T1=prj([0,-56])[1];
let Y=[],col={},fise={},ist={},nume={},invers={},cache={},cur=null,sel=null,i=0,W=0,H=0,R=1,z=d3.zoomIdentity,timer=0,tok=0;
const N=n=>nume[n]||n,cheie=s=>Object.hasOwn(ist,s)?s:invers[s];
const culoare=g=>g?PAL[col[g]??0]:GOL[era];

// Labels follow the land, as on a printed map. For every territory: turn the shape to a set of angles, take the
// middle of the land in N columns, lay a parabola through it and keep the largest text (1-3 lines) that stays inside.
// Returns the best level, slightly tilted and free label; orizontal() takes the most level one that is large enough.
const QMIN=8,QMAX=20,FM=20,FONT=`700 ${FM}px Schibsted,sans-serif`,UNGHI=[0,-15,15,-30,30,-45,45,-60,60,-75,75,-90];
const lat=s=>{x.font=FONT;return x.measureText(s).width/FM}; // width in em
function randuri(nume){ // the most even way to break the name into 1, 2 and 3 lines
 const w=nume.split(' '),out=[[nume]],rup=(from,n)=>{if(n===1)return[[w.slice(from).join(' ')]];const r=[];for(let j=from+1;j<=w.length-n+1;j++)for(const rest of rup(j,n-1))r.push([w.slice(from,j).join(' '),...rest]);return r};
 for(let n=2;n<=Math.min(3,w.length);n++)out.push(d3.least(rup(0,n),L=>Math.max(...L.map(lat))));
 return out.map(L=>({L,w:Math.max(...L.map(lat)),h:.8+.95*(L.length-1)}))}
function eticheta(rings,nume){
 const N=18,forme=randuri(nume),best=[null,null,null],bs=[0,0,0];
 for(const g of UNGHI){const t=g*Math.PI/180,c=Math.cos(t),s=Math.sin(t),gr=g?Math.abs(g)<=30?1:2:0,P=rings.map(r=>r.map(p=>[p[0]*c+p[1]*s,p[1]*c-p[0]*s]));
  let x0=1e9,x1=-1e9;for(const p of P[0]){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0]}
  const d=(x1-x0)/N,col=Array.from({length:N},()=>[]);
  for(const r of P)for(let j=1;j<r.length;j++){let a=r[j-1],b=r[j];if(a[0]>b[0])[a,b]=[b,a];if(a[0]===b[0])continue;
   for(let k=Math.max(0,Math.ceil((a[0]-x0)/d-.5));k<N;k++){const X=x0+(k+.5)*d;if(X>=b[0])break;if(X>=a[0])col[k].push(a[1]+(X-a[0])/(b[0]-a[0])*(b[1]-a[1]))}}
  const seg=[];col.forEach((ys,k)=>{ys.sort((m,n)=>m-n);for(let j=1;j<ys.length;j+=2)seg.push({k,a:ys[j-1],b:ys[j]})});
  const liber=new Set(seg.sort((m,n)=>n.b-n.a-m.b+m.a));
  for(let tura=0;tura<4&&liber.size;tura++){ // up to four separate strips of land
   const st=liber.values().next().value,lant=[st];liber.delete(st);
   for(const dir of[1,-1])for(let u=st;;){let v=null,o=0;for(const q of seg)if(q.k===u.k+dir){const m=Math.min(q.b,u.b)-Math.max(q.a,u.a);if(m>o){o=m;v=q}}if(!v)break;liber.delete(v);dir>0?lant.push(v):lant.unshift(v);u=v}
   const M=lant.map(q=>(q.a+q.b)/2),J=lant.map(q=>(q.b-q.a)/2),n=lant.length,k0=lant[0].k;
   for(let i=0;i<n;i++)for(let j=i;j<n;j++){const m=j-i+1,len=m*d,h=(m-1)/2;
    if(len/forme.at(-1).w<=bs[gr])continue;
    const pune=(z,lib,A,B,C,p)=>{for(const F of forme){const f=Math.min(2*lib*.92/F.h,len*.94/F.w),sc=f*(1-.2*Math.min(1,p))*(1-.04*F.L.length);
     if(sc>bs[z]){bs[z]=sc;best[z]={f,L:F.L,W:F.L.map(lat),w:F.w,c,s,t,X:x0+(k0+i+h+.5)*d,A:A/d/d,B:B/d,C}}}};
    if(!g){let a=-1e9,b=1e9;for(let q=i;q<=j;q++){a=Math.max(a,lant[q].a);b=Math.min(b,lant[q].b)}if(b>a)pune(0,(b-a)/2,0,0,(a+b)/2,0)}
    let A=0,B=0,C=0,S2=0,S4=0,Y0=0,Y1=0,Y2=0;for(let q=0;q<m;q++){const u=q-h,y=M[i+q];S2+=u*u;S4+=u**4;Y0+=y;Y1+=u*y;Y2+=u*u*y}
    if(m>2){B=Y1/S2;A=(m*Y2-S2*Y0)/(m*S4-S2*S2)||0;const mx=.4/m;A=Math.max(-mx*d,Math.min(mx*d,A))}C=(Y0-A*S2)/m; // bend limit: a gentle arc
    const pmax=(Math.abs(B)+2*Math.abs(A)*h)/d;if(pmax>.8||Math.abs(g+Math.atan(B/d)*180/Math.PI)>91)continue;
    let lib=1e9;for(let q=0;q<m;q++){const u=q-h;lib=Math.min(lib,J[i+q]-Math.abs(M[i+q]-(A*u*u+B*u+C)))}
    if(lib>0)pune(Math.abs(g)+Math.atan(pmax)*180/Math.PI<38?1:2,lib/Math.hypot(1,pmax),A,B,C,pmax)}}}
 return best.filter(Boolean).map(l=>{const{c,s,X,C}=l;l.x=X*c-C*s;l.y=X*s+C*c;
  l.drept=Math.abs(l.A)*(l.w*l.f/2)**2<.12*l.f; // almost straight: draw the line in one go
  if(!l.drept)l.P=l.L.map(v=>[...v].map((ch,j)=>[ch,(lat(v.slice(0,j))+lat(v.slice(0,j+ch.length)))/2]));return l})}
const orizontal=(ls,k)=>{const m=Math.max(0,...ls.map(l=>l.f));return ls.find(l=>l.f*k>=12||l.f>=.8*m)};
// Draws one label at q px. Glyphs of a bent label sit on the parabola, each turned to its slope.
// `ocupat` holds the discs already covered by names. A name that spills over its border is dropped if it would touch one.
function scrie(l,q,k,tx,ty,ocupat,iese){const e=q/k,sc=q/FM,n=l.L.length,G=[],D=[],cv=2*l.A/Math.hypot(1,l.B)**3;
 const loc=(u,v)=>{u/=Math.max(.5,1-v*cv);let X=0;for(let r=0;r<6;r++)X=u/Math.hypot(1,l.A*X+l.B); // arc length to x
  const p=2*l.A*X+l.B,m=Math.hypot(1,p),lx=l.X+X-v*p/m,ly=l.C+l.B*X+l.A*X*X+v/m;return[(lx*l.c-ly*l.s)*k+tx,(lx*l.s+ly*l.c)*k+ty,l.t+Math.atan(p)]};
 l.L.forEach((s,j)=>{const v=(j-(n-1)/2)*.95*e,w=l.W[j];for(let u=-w/2+.4;u<w/2;u+=.7){const[a,b]=loc(u*e,v);D.push([a,b,0,q*.5])};
  if(l.drept)G.push([s,...loc(0,v)]);else for(const[ch,m]of l.P[j])if(ch!==' ')G.push([ch,...loc((m-w/2)*e,v)])});
 if(iese&&D.some(a=>ocupat.some(b=>Math.hypot(a[0]-b[0],a[1]-b[1])<a[3]+b[3])))return;
 ocupat.push(...D);
 for(const pas of['strokeText','fillText'])for(const[ch,X,Y,al]of G){const c=Math.cos(al)*sc*R,s=Math.sin(al)*sc*R;x.setTransform(c,s,-s,c,X*R,Y*R);x[pas](ch,0,0)}}
function load(k){const y=Y[k].an;return cache[y]??=Promise.all([fetch('/d/'+(y<0?'bc'+-y:'ad'+y)+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}),Promise.race([document.fonts.load(FONT,'aș'),new Promise(r=>setTimeout(r,1500))]).catch(()=>{})]).then(([t])=>t).then(t=>{
 const fs=topojson.feature(t,t.objects.m).features.filter(f=>f.geometry).map(f=>{const p=new Path2D();let ba=0,rings=[];
  const pol=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
  for(const po of pol){const rs=po.map(r=>r.map(c=>prj(c)));for(const s of rs){s.forEach((c,j)=>j?p.lineTo(c[0],c[1]):p.moveTo(c[0],c[1]));p.closePath()}const a=Math.abs(d3.polygonArea(rs[0]));if(a>ba){ba=a;rings=rs}}
  const n=f.properties.n,e=N(n);return{n,e,g:f.properties.g||n,a:f.properties.a,p,b:rings[0],r:rings,m:n?Math.sqrt(ba/(.35*e.length)):0}}); // m: no name can be larger than this
 fs.sort((a,b)=>b.a-a.a);
 const m=d3.rollups(fs.filter(f=>f.n),v=>d3.sum(v,f=>f.a),f=>f.g).sort((a,b)=>b[1]-a[1]);return{fs,m,t:topojson.mesh(t,t.objects.m,(a,b)=>a!==b)}}).catch(e=>{delete cache[y];throw e})}
function baza(){const s=Math.min(W/(X1-X0),H/(T1-T0));return[s,W/2-s*(X0+X1)/2,H/2-s*(T0+T1)/2]}
let raf=0;const draw=()=>{raf||=requestAnimationFrame(()=>{raf=0;pict()})};
function pict(){if(!cur||!W)return;const[s,ox,oy]=baza(),k=s*z.k,tx=z.x+z.k*ox,ty=z.y+z.k*oy;
 x.setTransform(R,0,0,R,0,0);x.fillStyle=MARE[era];x.fillRect(0,0,W,H);
 x.setTransform(R*k,0,0,R*k,R*tx,R*ty);x.lineJoin='round';
 const are=sel&&cur.fs.some(f=>f.g===sel.g); // a state missing from this year dims nothing
 for(const f of cur.fs){x.globalAlpha=are&&sel.g!==f.g?.32:1;x.fillStyle=culoare(f.g);x.fill(f.p,'evenodd');x.globalAlpha=1;x.strokeStyle=f.n?MARE[era]:GOL[era];x.lineWidth=.6/k;x.stroke(f.p)}
 if(sel){x.strokeStyle='#fff';x.lineWidth=1.6/k;for(const f of cur.fs)if(f.g===sel.g)x.stroke(f.p)}
 x.textAlign='center';x.textBaseline='middle';x.fillStyle='#120d04';x.strokeStyle='#ffffffd9';x.lineWidth=FM*.16;x.font=FONT;
 const ocupat=[],iese=[];
 for(const f of cur.fs){if(!f.n||are&&sel.g!==f.g)continue;const min=QMIN*(are?0:f.a>2e6&&T.pagini[f.n]?.28:.62);if(f.m*k<min)continue; // large states with a page may spill more, the chosen one always gets its name
  const l=orizontal(f.l??=eticheta(f.r,f.e),k);if(!l)continue;let q=l.f*k;if(q<min)continue;
  const cx=l.x*k+tx,cy=l.y*k+ty,m=l.w*Math.max(q,QMIN)/2;if(cx+m<0||cx-m>W||cy+m<0||cy-m>H)continue;
  q<QMIN*.92?iese.push(l):scrie(l,Math.max(QMIN,Math.min(QMAX,q)),k,tx,ty,ocupat)}
 for(const l of iese)scrie(l,QMIN,k,tx,ty,ocupat,true)}

// Fact card. sel={n,g}: n = the territory selected, g = who ruled it (both Romanian keys).
function fisa(){
 if(!sel){$('fisa').innerHTML=`<p>${T.atinge}</p>`;return}
 const{n,g}=sel;
 const h=ist[g]||{},ys=Object.keys(h).map(Number).sort((a,b)=>a-b),an=Y[i].an,mx=Math.max(...Object.values(h)),vf=ys.find(y=>h[y]===mx),acum=h[an],nn=esc(N(n)),ng=esc(N(g));
 const d=fise[n]||fise[g],pg=T.pagini[n]?n:T.pagini[g]?g:'',proc=a=>t('uscat',nr(a/USCAT*100,a/USCAT<.01?2:1)),sari=y=>`<button data-y="${y}">${ani(y)}</button>`,et=y=>ani(y)+': '+(h[y]?km(h[y]):T.nuApare);
 $('fisa').innerHTML=`<div id="cap"><h2><i style="background:${culoare(g)}"></i>${nn}</h2><button id="gata" aria-label="${T.inchide}">×</button></div>
<div id="fg"><div>${n!==g?`<p>${t('sub',{an:ani(an),g:ng})}</p>`:''}${d?`<p>${esc(d)}</p>`:''}
<dl class="dl"><dt>${t('in',ani(an))}</dt><dd>${acum?'≈ '+km(acum)+' · '+proc(acum):T.nuApare}</dd>
<dt>${T.maxim}</dt><dd>${t('maximV',{a:km(mx),y:sari(vf)})}</dd>
<dt>${T.peHarta}</dt><dd>${ys.length>1?t('dinPana',{a:sari(ys[0]),b:sari(ys.at(-1))}):t('doar',sari(ys[0]))}</dd></dl>
<p class="leg">${pg?`<a class="btn" href="${T.pagini[pg]}">${t('pagina',esc(N(pg)))}</a>`:''}<a target="_blank" rel="noopener" href="https://${T.lang}.wikipedia.org/w/index.php?search=${encodeURIComponent(N(n))}">${t('wiki',nn)}</a></p></div>
${ys.length>1?`<div><div id="evo">${Y.filter(m=>m.an>=ys[0]&&m.an<=ys.at(-1)).map(m=>`<button data-y="${m.an}"${h[m.an]?'':' disabled'}${m.an===an?' aria-current="true"':''} aria-label="${et(m.an)}" title="${et(m.an)}"><u style="height:${(h[m.an]||0)/mx*100}%;background:${culoare(g)}"></u></button>`).join('')}</div><div class="cap2"><span>${ani(ys[0])}</span><span>${T.suprafata}</span><span>${ani(ys.at(-1))}</span></div></div>`:''}</div>`}
// Info panel: 0 the period, 1 the largest, 2 peoples, 3 more. On phones it can cover the map (.inalt).
const pan=[...document.querySelectorAll('.pan')],file=[...document.querySelectorAll('#file button:not(#sus)')];
function fila(k){pan.forEach((p,j)=>p.hidden=j!==k);file.forEach((b,j)=>b.setAttribute('aria-pressed',j===k))}
function inalt(v){$('info').classList.toggle('inalt',v);$('sus').setAttribute('aria-expanded',v)}
file.forEach((b,j)=>b.onclick=()=>fila(j));
// Fly to a state picked from the list or the search: on a phone the small ones are only a few pixels wide.
function zboara(){const P=cur.fs.filter(f=>f.g===sel?.g&&f.b).flatMap(f=>f.b);if(!P.length)return;
 const[a,b]=d3.extent(P,p=>p[0]),[c,d]=d3.extent(P,p=>p[1]),[s,ox,oy]=baza(),k=Math.max(1,Math.min(7,.55*Math.min(W/(b-a),H/(d-c))/s));
 D.transition().duration(linistit.matches?0:700).call(zm.transform,d3.zoomIdentity.translate(W/2-k*(ox+s*(a+b)/2),H/2-k*(oy+s*(c+d)/2)).scale(k))}
const intreaga=()=>D.transition().duration(linistit.matches?0:500).call(zm.transform,d3.zoomIdentity);
$('sus').onclick=()=>inalt(!$('info').classList.contains('inalt'));
let y0=null;$('file').onpointerdown=e=>y0=e.clientY;
$('file').onpointerup=e=>{if(y0!==null&&Math.abs(e.clientY-y0)>24)inalt(e.clientY<y0);y0=null};
$('file').onpointercancel=()=>y0=null;
function alege(s){if(s&&s.n!==sel?.n&&s.g!==sel?.g){fila(2);pan[2].scrollTop=0}
 sel=s;fisa();lista();draw();adresa()}
function lista(){const m=cur.m.slice(0,12),mx=m[0]?.[1]||1;$('top').innerHTML=m.map(([g,a],j)=>`<button data-j="${j}" aria-pressed="${sel?.g===g}"><u style="width:${a/mx*100}%;background:${culoare(g)}"></u><span class="et">${esc(N(g))}</span><small class="et">${km(a)}</small></button>`).join('')}

// The address keeps the year and territory: #1279 or #1279/Mongol%20Empire
const limba=$('limba').getAttribute('href');
function adresa(){history.replaceState(null,'','#'+Y[i].an+(sel?.n?'/'+encodeURIComponent(N(sel.g)):''));$('limba').href=limba+'#'+Y[i].an+(sel?.n?'/'+encodeURIComponent(sel.g):'')}
function dinAdresa(){const[a,...b]=location.hash.slice(1).split('/'),k=Y.findIndex(m=>m.an===+a);let g='';try{g=cheie(decodeURIComponent(b.join('/')))}catch{}
 return[k<0||!a?Y.findIndex(m=>m.an===100):k,g?{n:g,g}:null]}

function show(k,s=sel){i=Math.max(0,Math.min(Y.length-1,k));const m=Y[i],me=++tok;
 $('s').value=i;$('s').setAttribute('aria-valuetext',ani(m.an));if($('an').textContent!==ani(m.an)){$('an').textContent=ani(m.an);if(!linistit.matches)$('an').animate([{transform:'translateY(60%)'},{transform:'none'}],{duration:450,easing:'cubic-bezier(.16,1,.3,1)'})}$('ce').textContent=m.text;
 $('po').innerHTML=t('populatia',lume(m.pop))+(m.interpolat?` <small>(${T.interpolat})</small>`:'');
 $('lume').innerHTML=m.lume.map((q,j)=>`<p><b>${T.regiuni[j]}</b> ${esc(q)}</p>`).join('');
 era=E.findLastIndex(q=>m.an>=q);document.documentElement.dataset.e=era;[...$('ere').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===era));
 $('topt').textContent=t('topAn',ani(m.an));$('ep').textContent=t('eraPag',T.ere[era]);$('ep').href=T.eraUrl[era];if(!s)for(const p of pan)p.scrollTop=0;
 graf();$('tip').hidden=true;
 return load(i).then(d=>{if(me!==tok)return;cur=d;
  // The selection survives a year change, so you can watch a state grow or shrink.
  alege(s?.n?{n:s.g,g:s.g}:null);
  for(const n of[i+1,i-1])if(Y[n])load(n).catch(()=>{})}).catch(e=>{console.error(e);if(me===tok){$('ce').textContent=T.eroareAn;fila(0)}})}
const laAn=y=>{stop();return show(Y.findIndex(m=>m.an===y))};

// One bar per map. Heights are world population; the current map takes the accent.
function graf(){const mx=Y.at(-1).pop;
 if(!$('graf').children.length)$('graf').innerHTML=Y.map(m=>`<u title="${ani(m.an)}: ${lume(m.pop)}" style="height:${Math.max(.6,m.pop/mx*100)}%"></u>`).join('');
 [...$('graf').children].forEach((u,j)=>u.classList.toggle('acum',j===i))}

const buton=()=>{$('play').classList.toggle('merge',!!timer);$('play').lastChild.textContent=timer?T.opreste:T.porneste};
function stop(){clearTimeout(timer);timer=0;buton()}
function pas(){timer=setTimeout(()=>show(i+1).then(()=>{if(timer)i<Y.length-1?pas():stop()}),1800)}
$('play').onclick=()=>{if(timer)return stop();if(i===Y.length-1)show(0);pas();buton()};
$('s').oninput=e=>{stop();show(+e.target.value)};
$('pv').onclick=()=>{stop();show(i-1)};
$('nx').onclick=()=>{stop();show(i+1)};
$('ere').innerHTML=T.ere.map(e=>`<button data-e="${T.ere.indexOf(e)}">${e}</button>`).join('');
[...$('ere').children].forEach((b,j)=>b.onclick=()=>{stop();show(Y.findIndex(m=>m.an>=E[j]))});
$('top').onclick=e=>{const b=e.target.closest('button');if(!b)return;const g=cur.m[b.dataset.j][0];inalt(false);alege({n:g,g});fila(2);zboara()};
$('fisa').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='gata'){alege(null);intreaga()}else laAn(+b.dataset.y)};
$('graf').onclick=e=>{const b=$('graf').getBoundingClientRect();stop();show(Math.floor((e.clientX-b.left)/b.width*Y.length))};

const simplu=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function cauta(){const q=simplu($('q').value);if(!q)return;const K=Object.keys(ist),varf=g=>Math.max(...Object.values(ist[g]));
 const g=K.find(n=>simplu(N(n))===q)||K.find(n=>simplu(n)===q)||d3.greatest(K.filter(n=>simplu(N(n)).includes(q)||simplu(n).includes(q)),varf);
 $('q').setCustomValidity(g?'':T.negasit);if(!g)return $('q').reportValidity();
 $('q').value='';$('q').blur();inalt(false);stop();const mx=varf(g);show(Y.findIndex(m=>ist[g][m.an]===mx),{n:g,g}).then(zboara)}
$('cauta').onsubmit=e=>{e.preventDefault();cauta()};
$('q').oninput=e=>{$('q').setCustomValidity('');if(e.inputType==='insertReplacementText'||!e.inputType){if(cheie($('q').value))cauta()}};

const zm=d3.zoom().scaleExtent([1,16]).on('zoom',e=>{z=e.transform;$('tip').hidden=true;$('zr').hidden=z.k===1;draw()});
const D=d3.select(cv).call(zm);
$('zp').onclick=()=>D.call(zm.scaleBy,1.7);$('zm').onclick=()=>D.call(zm.scaleBy,1/1.7);$('zr').onclick=intreaga;
function sub(e){if(!cur)return;const[s,ox,oy]=baza(),k=s*z.k,b=cv.getBoundingClientRect();x.setTransform(1,0,0,1,0,0);
 // Land without data for this year cannot be selected.
 return cur.fs.findLast(f=>f.n&&x.isPointInPath(f.p,(e.clientX-b.left-z.x-z.k*ox)/k,(e.clientY-b.top-z.y-z.k*oy)/k,'evenodd'))}
cv.addEventListener('click',e=>{const f=sub(e);if(f||sel)alege(!f||sel?.n===f.n?null:{n:f.n,g:f.g})});
cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.buttons)return;const f=sub(e),t=$('tip'),b=cv.getBoundingClientRect(),px=e.clientX-b.left;t.hidden=!f;cv.style.cursor=f?'pointer':'';if(t.hidden)return;
 t.textContent=N(f.n)+(f.g!==f.n?' ('+N(f.g)+')':'');t.style.transform=`translate(${Math.min(px+14,W-t.offsetWidth-4)}px,${Math.max(0,e.clientY-b.top-34)}px)`});
cv.addEventListener('pointerleave',()=>$('tip').hidden=true);
const ro=new ResizeObserver(()=>{W=$('h').clientWidth;H=$('h').clientHeight;R=Math.min(3,devicePixelRatio||1);cv.width=W*R;cv.height=H*R;zm.extent([[0,0],[W,H]]).translateExtent([[0,0],[W,H]]);draw()});
ro.observe($('h'));
document.fonts?.ready.then(draw);
addEventListener('hashchange',()=>{if(Y.length){stop();show(...dinAdresa())}});

Promise.all(['momente','culori','fise','istoric',...(EN?['en']:[])].map(get)).then(r=>{let en;[Y,col,fise,ist,en]=r;
 if(en){nume=en.nume;fise=en.fise;Y=Y.map(m=>({...m,...en.momente[m.an]}));for(const k in nume)if(ist[k])invers[nume[k]]??=k}$('s').max=Y.length-1;
 $('nume').innerHTML=[...new Set(Object.keys(ist).map(N))].sort((a,b)=>a.localeCompare(b,T.lang)).map(n=>`<option value="${esc(n)}">`).join('');
 return show(...dinAdresa())}).catch(e=>{console.error(e);$('ce').textContent=T.eroare});
}
