// Ranking page: sort by category, and compare two empires. The full list is already in the HTML.
{
const D=JSON.parse(document.getElementById('d').textContent),$=i=>document.getElementById(i);
const L=$('rang'),li=Object.fromEntries([...L.children].map(e=>[e.dataset.id,e]));
const fill=(s,o)=>s.replace(/\{(\w)\}/g,(_,k)=>o[k]);
let cat=0;
function sorteaza(k){cat=k;
 const mx=Math.max(...D.imp.map(e=>e.v[k]??0)),o=[...D.imp].sort((a,b)=>(b.v[k]??-1)-(a.v[k]??-1));let loc=0;
 o.forEach((e,j)=>{const el=li[e.id];if(!j||e.v[k]!==o[j-1].v[k])loc=j+1;
  el.querySelector('.loc').textContent=e.v[k]==null?'–':loc;
  el.querySelector('summary b').textContent=e.t[k];
  el.querySelector('summary u').style.width=(e.v[k]??0)/mx*100+'%';L.append(el)});
 $('expl').textContent=D.expl[k];
 [...$('cat').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===k))}
$('cat').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=[...$('cat').children].indexOf(b);
 sorteaza(k);
 history.replaceState(null,'','#'+D.slug[k])};

const A=$('a'),B=$('b'),get=id=>D.imp.find(e=>e.id===id);
function duel(scrie){const a=get(A.value),b=get(B.value);let x=0,y=0;
 $('rez').innerHTML=D.cat.map((c,k)=>{const p=a.v[k],q=b.v[k],mx=Math.max(...D.imp.map(e=>e.v[k]??0)),ok=p!=null&&q!=null;if(ok&&k){x+=p>q;y+=q>p}
  const bar=(e,v,w)=>`<div${ok&&w?' class="cast"':''} style="--c:${e.c}"><u style="width:${(v??0)/mx*100}%"></u><b>${e.t[k]}</b></div>`;
  return`<div class="dr">${bar(a,p,p>q)}<span>${c}</span>${bar(b,q,q>p)}</div>`}).join('');
 $('scor').textContent=fill(D.scor,{a:a.n,b:b.n,x,y});
 if(scrie)history.replaceState(null,'','#'+a.id+'-vs-'+b.id)}
A.onchange=B.onchange=()=>duel(true);
L.addEventListener('click',e=>{const b=e.target.closest('button[data-cu]');if(!b)return;A.value=b.dataset.cu;if(B.value===A.value)B.value=A.value==='rome'?'mongols':'rome';duel(true);$('duel').scrollIntoView();A.focus({preventScroll:true})});

function dinAdresa(){const h=location.hash.slice(1),[p,q]=h.split('-vs-'),k=D.slug.indexOf(h);
 if(k>0)sorteaza(k);else if(get(p)&&get(q)){A.value=p;B.value=q;duel();$('duel').scrollIntoView();return}
 else if(li[p]){li[p].querySelector('details').open=true;li[p].scrollIntoView({block:'center'})}
 duel()}
$('cat').hidden=$('duel').hidden=false;dinAdresa();
}
