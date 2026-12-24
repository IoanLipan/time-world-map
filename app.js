// Harta popoarelor lumii. No build step: plain script, runs after d3 and topojson-client.
{
const E=[['Începuturi',-5000],['Antichitate',-1000],['Evul Mediu',500],['Epoca modernă',1500],['Epoca contemporană',1800]];
const PAL=['#e2664f','#e9a23b','#f0cf65','#9dbb61','#5fa777','#57b3a6','#7fc4d6','#6b93d1','#a593d8','#c983bd','#e99aa8','#c9a27a','#cd8350','#ded6b0'],GRI='#44636c';
const REG=['Europa','Asia','Africa','Americi și Oceania'],USCAT=135e6; // km², fără Antarctica
const $=i=>document.getElementById(i),cv=$('c'),x=cv.getContext('2d');
const ani=y=>y<0?-y+' î.Hr.':y<1000?y+' d.Hr.':''+y;
const esc=s=>s.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const nr=(v,d)=>v.toFixed(d).replace('.',',');
const km=a=>a>=1e6?nr(a/1e6,1)+' mil. km²':Math.max(1,Math.round(a/1e3)).toLocaleString('ro')+' mii km²';
const lume=m=>m>=1000?nr(m/1000,2)+' miliarde':m+' mil.';
const get=f=>fetch('d/'+f+'.json').then(r=>{if(!r.ok)throw Error(f);return r.json()});
const prj=d3.geoEqualEarth().scale(180).translate([0,0]).rotate([0,0]);
const X0=prj([-168,62])[0]-6,X1=prj([179,-38])[0]+4,T0=prj([0,83])[1],T1=prj([0,-56])[1];
let Y=[],col={},fise={},ist={},cache={},cur=null,sel=null,i=0,W=0,H=0,R=1,z=d3.zoomIdentity,timer=0,tok=0;
const culoare=g=>g?PAL[col[g]??0]:GRI;

function eticheta(ring){ // cel mai lat segment orizontal din interior
 let y0=1e9,y1=-1e9;for(const p of ring){y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
 let b=[0,0,0];for(let k=1;k<12;k++){const y=y0+(y1-y0)*k/12,xs=[];for(let j=1;j<ring.length;j++){const a=ring[j-1],c=ring[j];if((a[1]>y)!==(c[1]>y))xs.push(a[0]+(y-a[1])/(c[1]-a[1])*(c[0]-a[0]))}
  xs.sort((m,n)=>m-n);for(let j=1;j<xs.length;j+=2){const w=(xs[j]-xs[j-1])*(1-Math.abs(k-6)/14);if(w>b[2])b=[(xs[j]+xs[j-1])/2,y,w]}}
 return b}
function load(k){const y=Y[k].an;return cache[y]??=fetch('d/'+(y<0?'bc'+-y:'ad'+y)+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(t=>{
 const fs=topojson.feature(t,t.objects.m).features.filter(f=>f.geometry).map(f=>{const p=new Path2D();let best=null,ba=0;
  const pol=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
  for(const po of pol)po.forEach((r,q)=>{const s=r.map(c=>prj(c));s.forEach((c,j)=>j?p.lineTo(c[0],c[1]):p.moveTo(c[0],c[1]));p.closePath();if(!q){const a=Math.abs(d3.polygonArea(s));if(a>ba){ba=a;best=s}}});
  const n=f.properties.n;return{n,g:f.properties.g||n,a:f.properties.a,p,l:n&&best?eticheta(best):null}});
 fs.sort((a,b)=>b.a-a.a);
 const m=d3.rollups(fs.filter(f=>f.n),v=>d3.sum(v,f=>f.a),f=>f.g).sort((a,b)=>b[1]-a[1]);return{fs,m,t:topojson.mesh(t,t.objects.m,(a,b)=>a!==b)}}).catch(e=>{delete cache[y];throw e})}
function baza(){const s=Math.min(W/(X1-X0),H/(T1-T0));return[s,W/2-s*(X0+X1)/2,H/2-s*(T0+T1)/2]}
let raf=0;const draw=()=>{raf||=requestAnimationFrame(()=>{raf=0;pict()})};
function pict(){if(!cur||!W)return;const[s,ox,oy]=baza(),k=s*z.k,tx=z.x+z.k*ox,ty=z.y+z.k*oy;
 x.setTransform(R,0,0,R,0,0);x.fillStyle='#0b2833';x.fillRect(0,0,W,H);
 x.setTransform(R*k,0,0,R*k,R*tx,R*ty);x.lineJoin='round';
 for(const f of cur.fs){x.globalAlpha=sel&&sel.g!==f.g?.4:1;x.fillStyle=culoare(f.g);x.fill(f.p,'evenodd');x.globalAlpha=1;x.strokeStyle=f.n?'#12394a':GRI;x.lineWidth=.6/k;x.stroke(f.p)}
 if(sel){x.strokeStyle='#fff';x.lineWidth=1.6/k;for(const f of cur.fs)if(f.g===sel.g)x.stroke(f.p)}
 x.setTransform(R,0,0,R,0,0);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#10242c';const box=[];
 for(const f of cur.fs){if(!f.l||sel&&sel.g!==f.g)continue;const cx=f.l[0]*k+tx,cy=f.l[1]*k+ty,w=f.l[2]*k*.94;if(w<26||cx<0||cx>W||cy<0||cy>H)continue;
  const ws=f.n.split(' ');let L=[f.n];const F=q=>`700 ${q}px "Alegreya Sans",sans-serif`;x.font=F(10);let tw=x.measureText(f.n).width;
  if(ws.length>1&&tw>w*.8){let bm=1e9;for(let j=1;j<ws.length;j++){const a=ws.slice(0,j).join(' '),b=ws.slice(j).join(' '),m=Math.max(x.measureText(a).width,x.measureText(b).width);if(m<bm){bm=m;L=[a,b]}}tw=bm}
  const q=Math.min(19,10*w/tw);if(q<10)continue;const hw=tw*q/20+2,hh=q*L.length*.52;
  if(box.some(b=>Math.abs(b[0]-cx)<b[2]+hw&&Math.abs(b[1]-cy)<b[3]+hh))continue;box.push([cx,cy,hw,hh]);x.font=F(q);x.lineWidth=2.5;x.strokeStyle='#f4f1e4b0';L.forEach((t,j)=>x.strokeText(t,cx,cy+(j-(L.length-1)/2)*q));L.forEach((t,j)=>x.fillText(t,cx,cy+(j-(L.length-1)/2)*q))}}

// Fișa teritoriului ales. sel={n,g}: n = numele atins, g = cine îl stăpânea.
function fisa(){
 if(!sel){$('fisa').innerHTML='<p>Atinge un teritoriu ca să afli cine locuia acolo.</p>';return}
 const{n,g}=sel;
 if(!n){$('fisa').innerHTML='<p>Sursa nu are date despre această zonă în anul ales.</p>';return}
 const h=ist[g]||{},ys=Object.keys(h).map(Number).sort((a,b)=>a-b),an=Y[i].an,mx=Math.max(...Object.values(h)),vf=ys.find(y=>h[y]===mx),acum=h[an];
 const d=fise[n]||fise[g],proc=a=>nr(a/USCAT*100,a/USCAT<.01?2:1)+'% din uscat',sari=y=>`<button data-y="${y}">${ani(y)}</button>`;
 $('fisa').innerHTML=`<div id="cap"><h2><i style="background:${culoare(g)}"></i>${esc(n)}</h2><button id="gata" aria-label="Închide fișa">✕</button></div>
<div id="fg"><div>${n!==g?`<p>În ${ani(an)}, sub stăpânirea: <b>${esc(g)}</b>. Cifrele de mai jos sunt pentru ${esc(g)}.</p>`:''}${d?`<p>${esc(d)}</p>`:''}
<dl><dt>În ${ani(an)}</dt><dd>${acum?'≈ '+km(acum)+' · '+proc(acum):'nu apare pe hartă'}</dd>
<dt>Cel mai întins</dt><dd>≈ ${km(mx)}, în ${sari(vf)}</dd>
<dt>Pe hartă</dt><dd>${ys.length>1?`din ${sari(ys[0])} până în ${sari(ys.at(-1))}`:`doar în ${sari(ys[0])}`}</dd></dl>
<p style="margin-top:12px"><a target="_blank" rel="noopener" href="https://ro.wikipedia.org/w/index.php?search=${encodeURIComponent(n)}">Caută „${esc(n)}” pe Wikipedia</a></p></div>
${ys.length>1?`<div><div id="evo">${Y.filter(m=>m.an>=ys[0]&&m.an<=ys.at(-1)).map(m=>`<button data-y="${m.an}"${m.an===an?' aria-current="true"':''} aria-label="${ani(m.an)}: ${h[m.an]?km(h[m.an]):'nu apare'}" title="${ani(m.an)}: ${h[m.an]?km(h[m.an]):'nu apare'}"><u style="height:${(h[m.an]||0)/mx*100}%;background:${culoare(g)}"></u></button>`).join('')}</div><div class="cap2"><span>${ani(ys[0])}</span><span>Suprafața la fiecare hartă</span><span>${ani(ys.at(-1))}</span></div></div>`:''}</div>`}
function alege(s){sel=s;fisa();lista();draw();adresa()}
function lista(){const m=cur.m.slice(0,12),mx=m[0]?.[1]||1;$('top').innerHTML=m.map(([g,a],j)=>`<button data-j="${j}" aria-pressed="${sel?.g===g}"><span>${esc(g)}</span><small>≈ ${km(a)}</small><u style="width:${a/mx*100}%;background:${culoare(g)}"></u></button>`).join('')}

// Adresa păstrează anul și teritoriul: #1279 sau #1279/Imperiul%20Mongol
function adresa(){history.replaceState(null,'','#'+Y[i].an+(sel?.n?'/'+encodeURIComponent(sel.g):''))}
function dinAdresa(){const[a,...b]=location.hash.slice(1).split('/'),k=Y.findIndex(m=>m.an===+a);let g='';try{g=decodeURIComponent(b.join('/'))}catch{}
 return[k<0||!a?Y.findIndex(m=>m.an===100):k,Object.hasOwn(ist,g)?{n:g,g}:null]}

function show(k,s=sel){i=Math.max(0,Math.min(Y.length-1,k));const m=Y[i],me=++tok;
 $('s').value=i;$('s').setAttribute('aria-valuetext',ani(m.an));$('an').textContent=ani(m.an);$('ce').textContent=m.text;
 $('po').innerHTML='Populația lumii: ≈ '+lume(m.pop)+(m.interpolat?' <small>(interpolat)</small>':'');
 $('lume').innerHTML=m.lume.map((t,j)=>`<div><h3>${REG[j]}</h3><p>${esc(t)}</p></div>`).join('');
 const e=E.findLastIndex(q=>m.an>=q[1]),B=[...$('ere').children];B.forEach((b,j)=>b.setAttribute('aria-pressed',j===e));$('ere').scrollLeft=B[e].offsetLeft-$('ere').offsetLeft-16;
 graf();$('tip').hidden=true;
 return load(i).then(d=>{if(me!==tok)return;cur=d;
  // Alegerea rămâne între ani, ca să se vadă cum crește sau scade un stat.
  alege(s?.n?{n:s.g,g:s.g}:null);
  for(const n of[i+1,i-1])if(Y[n])load(n).catch(()=>{})}).catch(e=>{console.error(e);if(me===tok)$('fisa').innerHTML='<p>Harta acestui an nu s-a încărcat. Încearcă din nou.</p>'})}
const laAn=y=>{stop();return show(Y.findIndex(m=>m.an===y))};

function graf(){const w=$('graf').clientWidth,h=260;if(!w)return;
 const X=d3.scaleLinear([-5000,2010],[0,w-8]),V=d3.scaleLinear([0,7500],[h-26,8]),m=Y[i],cx=X(m.an),dr=cx>w/2;
 $('graf').innerHTML=[2000,4000,6000].map(v=>`<line x2="${w}" y1="${V(v)}" y2="${V(v)}" stroke="#2c5968"/><text y="${V(v)-5}">${v/1000} miliarde</text>`).join('')
 +`<path d="${d3.area(d=>X(d.an),V(0),d=>V(d.pop))(Y)}" fill="#f0cf65" opacity=".25"/><path d="${d3.line(d=>X(d.an),d=>V(d.pop))(Y)}" fill="none" stroke="#f0cf65" stroke-width="2"/>`
 +[-5000,-3000,-1000,1000].map(y=>`<text x="${X(y)}" y="${h-6}" text-anchor="${y===-5000?'start':'middle'}">${ani(y)}</text>`).join('')+`<text x="${w}" y="${h-6}" text-anchor="end">2010</text>`
 +`<line x1="${cx}" x2="${cx}" y1="${V(m.pop)}" y2="${V(0)}" stroke="#f4f1e4"/><circle cx="${cx}" cy="${V(m.pop)}" r="6" fill="#f4f1e4"/><text class="acum" x="${cx+(dr?-12:cx<20?10:0)}" y="${V(m.pop)-(m.pop>3000?0:14)}" text-anchor="${dr?'end':cx<60?'start':'middle'}">${ani(m.an)}: ${lume(m.pop)}</text>`}

function stop(){clearTimeout(timer);timer=0;$('play').textContent='▶';$('play').setAttribute('aria-label','Pornește derularea')}
function pas(){timer=setTimeout(()=>show(i+1).then(()=>{if(timer)i<Y.length-1?pas():stop()}),1800)}
$('play').onclick=()=>{if(timer)return stop();$('play').textContent='❚❚';$('play').setAttribute('aria-label','Oprește derularea');if(i===Y.length-1)show(0);pas()};
$('s').oninput=e=>{stop();show(+e.target.value)};
$('pv').onclick=()=>{stop();show(i-1)};
$('nx').onclick=()=>{stop();show(i+1)};
$('ere').innerHTML=E.map(e=>`<button>${e[0]}</button>`).join('');
[...$('ere').children].forEach((b,j)=>b.onclick=()=>{stop();show(Y.findIndex(m=>m.an>=E[j][1]))});
$('top').onclick=e=>{const b=e.target.closest('button');if(!b)return;const g=cur.m[b.dataset.j][0];alege(sel?.g===g?null:{n:g,g});$('h').scrollIntoView({block:'nearest'})};
$('fisa').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='gata')alege(null);else laAn(+b.dataset.y)};
$('graf').onclick=e=>{const w=$('graf').clientWidth-8,y=-5000+(e.clientX-$('graf').getBoundingClientRect().left)/w*7010;laAn(d3.least(Y,m=>Math.abs(m.an-y)).an)};

const simplu=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function cauta(){const q=simplu($('q').value);if(!q)return;const N=Object.keys(ist),varf=g=>Math.max(...Object.values(ist[g]));
 const g=N.find(n=>simplu(n)===q)||d3.greatest(N.filter(n=>simplu(n).includes(q)),varf);
 $('q').setCustomValidity(g?'':'Nu am găsit acest nume pe hartă.');if(!g)return $('q').reportValidity();
 $('q').value=g;$('q').blur();stop();const mx=varf(g);show(Y.findIndex(m=>ist[g][m.an]===mx),{n:g,g})}
$('cauta').onsubmit=e=>{e.preventDefault();cauta()};
$('q').oninput=e=>{$('q').setCustomValidity('');if(e.inputType==='insertReplacementText'||!e.inputType){if(Object.hasOwn(ist,$('q').value))cauta()}};

const zm=d3.zoom().scaleExtent([1,16]).filter(e=>e.type==='wheel'?e.ctrlKey||z.k>1||e.metaKey:!e.button&&!(e.type==='touchstart'&&e.touches.length<2&&z.k===1)).on('zoom',e=>{z=e.transform;cv.style.touchAction=z.k>1?'none':'pan-y';$('tip').hidden=true;draw()});
const D=d3.select(cv).call(zm);cv.style.touchAction='pan-y';
$('zp').onclick=()=>D.call(zm.scaleBy,1.7);$('zm').onclick=()=>D.call(zm.scaleBy,1/1.7);$('zr').onclick=()=>D.call(zm.transform,d3.zoomIdentity);
function sub(e){if(!cur)return;const[s,ox,oy]=baza(),k=s*z.k,b=cv.getBoundingClientRect();x.setTransform(1,0,0,1,0,0);
 return cur.fs.findLast(f=>x.isPointInPath(f.p,(e.clientX-b.left-z.x-z.k*ox)/k,(e.clientY-b.top-z.y-z.k*oy)/k,'evenodd'))}
cv.addEventListener('click',e=>{const f=sub(e);alege(!f||sel&&f.n&&sel.n===f.n?null:{n:f.n,g:f.g})});
cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.buttons)return;const f=sub(e),t=$('tip'),b=cv.getBoundingClientRect(),px=e.clientX-b.left;t.hidden=!f?.n;if(t.hidden)return;
 t.textContent=f.n+(f.g!==f.n?' ('+f.g+')':'');t.style.transform=`translate(${Math.min(px+14,W-t.offsetWidth-4)}px,${Math.max(0,e.clientY-b.top-34)}px)`});
cv.addEventListener('pointerleave',()=>$('tip').hidden=true);
const ro=new ResizeObserver(()=>{W=$('h').clientWidth;H=Math.round(Math.max(230,Math.min(W*(T1-T0)/(X1-X0)+12,innerHeight*.62)));R=Math.min(3,devicePixelRatio||1);cv.style.height=H+'px';cv.width=W*R;cv.height=H*R;zm.extent([[0,0],[W,H]]).translateExtent([[0,0],[W,H]]);draw();if(Y.length)graf()});
ro.observe($('h'));
document.fonts?.ready.then(draw);
addEventListener('hashchange',()=>{if(Y.length){stop();show(...dinAdresa())}});

Promise.all(['momente','culori','fise','istoric'].map(get)).then(r=>{[Y,col,fise,ist]=r;$('s').max=Y.length-1;
 $('nume').innerHTML=Object.keys(ist).sort((a,b)=>a.localeCompare(b,'ro')).map(n=>`<option value="${esc(n)}">`).join('');
 return show(...dinAdresa())}).catch(e=>{console.error(e);$('fisa').innerHTML='<p>Harta nu s-a încărcat. Reîncarcă pagina.</p>'});
}
