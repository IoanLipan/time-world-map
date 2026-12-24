// Google Analytics loads only after the visitor accepts. The answer is kept in this browser.
{
const bar=document.getElementById('cookie'),id=bar.dataset.ga,KEY='ga-consent';
(document.getElementById('info')||document.body)[document.getElementById('info')?'append':'prepend'](bar); // never covers the map or timeline
const read=()=>{try{return localStorage.getItem(KEY)}catch{return null}};
const save=v=>{try{localStorage.setItem(KEY,v)}catch{}};
function load(){
 window['ga-disable-'+id]=false;
 if(window.gtag)return;
 window.dataLayer=window.dataLayer||[];
 window.gtag=function(){dataLayer.push(arguments)};
 gtag('js',new Date());
 gtag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false});
 const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+id;document.head.append(s);
}
function refuse(){
 window['ga-disable-'+id]=true;
 const host=location.hostname.split('.');
 for(const c of document.cookie.split('; ')){const n=c.split('=')[0];if(!n.startsWith('_ga'))continue;
  for(let i=0;i<host.length;i++)document.cookie=`${n}=; Max-Age=0; path=/; domain=${host.slice(i).join('.')}`;
  document.cookie=`${n}=; Max-Age=0; path=/`}
}
document.getElementById('da').onclick=()=>{save('yes');bar.hidden=true;load()};
document.getElementById('nu').onclick=()=>{save('no');bar.hidden=true;refuse()};
for(const b of document.querySelectorAll('.setari-cookie'))b.onclick=()=>{bar.hidden=false;document.getElementById('nu').focus()};
const v=read();if(v==='yes')load();else if(v!=='no')bar.hidden=false;
}
