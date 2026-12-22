/* 3Dlab.xyz: segítség ablak. Az útmutató egyetlen fejezetét mutatja meg egy előugró ablakban, ugyanazzal a görgethető animációval.
   Bezárás után pontosan ott folytatod, ahol voltál. Megnyitja: <a data-ablak="felulet" href="utmutato.html#felulet">, és a cikkekben minden
   a.go link, ami az útmutatóra mutat. Új lapra nyitva (Ctrl, középső gomb) a link továbbra is az egész útmutatót adja.
   A kalkulátor a window.SEGITO-n keresztül mondja meg, mi van most beállítva, és ott veszi át a választást (lásd index.html). */
(function(){
'use strict';
if(!window.HTMLDialogElement||!HTMLDialogElement.prototype.showModal||!window.URLSearchParams)return;
var FEJ={'mi-ez':['Mi a 3D nyomtatás?'],'mit-kuldj':['Mit küldj el?','torott-darab','rajz','modell'],anyag:['Anyag','pla','szalas','tpu','paht-cf','nylon'],erosseg:['Erősség','disz','hetkoznapi','eros','extra-eros'],
  felulet:['Felület minősége','durva','atlagos','finom'],ar:['Miből áll az ár?'],rendeles:['Rendelés','atnezes','ajanlat','nyomtatas','atadas']};
var HOL={};Object.keys(FEJ).forEach(function(f){FEJ[f].forEach(function(o,i){HOL[i?o:f]=f})});
var CEL=location.origin==='null'?'*':location.origin,nyug=matchMedia('(prefers-reduced-motion:reduce)').matches;
var d,cim,sor,keret,vissza,valaszt,ker=null,fej='',K=null,most=-1,all=null,nyitva=false,kesz=0,elo=false;

function epit(){
  d=document.createElement('dialog');d.className='belep segito';d.setAttribute('aria-labelledby','sgT');
  d.innerHTML='<div class="sf"><h2 id="sgT" tabindex="-1" autofocus></h2><p></p></div><div class="sk"><p class="sv">Betöltés…</p></div><div class="sa"><button type="button" class="vi"></button></div><button type="button" class="bx" aria-label="Bezárás" title="Bezárás"></button>';
  cim=d.querySelector('h2');sor=d.querySelector('.sf p');keret=d.querySelector('.sk');vissza=d.querySelector('.vi');
  document.body.appendChild(d);
  d.addEventListener('cancel',function(e){e.preventDefault();zar()});
  d.addEventListener('click',function(e){
    if(e.target.closest('.bx,.vi'))return zar();
    if(e.target===d&&performance.now()>kesz){var r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)zar()}
  });
  /* a fejlécen és a gombokon is lehet görgetni, a kép mozog tőle */
  d.addEventListener('wheel',function(e){if(ker&&e.target!==ker)uzen({segito:'gorget',d:e.deltaMode?e.deltaY*32:e.deltaY})},{passive:true});
  addEventListener('dragenter',function(e){if(nyitva&&e.dataTransfer&&[].slice.call(e.dataTransfer.types).includes('Files'))zar()},true);
}
function uzen(o){if(ker&&ker.contentWindow)ker.contentWindow.postMessage(o,CEL)}
function meres(n){if(window.goatcounter&&goatcounter.count)try{goatcounter.count({path:n,title:n,event:true,no_session:true})}catch(e){}}

/* a két gomb: mindig van vissza, a kalkulátorban a látott lehetőséget is ki lehet választani */
function gombok(id){
  var a=d.querySelector('.sa');if(valaszt)valaszt.remove();
  vissza.textContent=K?'Vissza a kalkulátorhoz':'Vissza az oldalra';
  valaszt=document.createElement(K?'button':'a');valaszt.className='va';a.appendChild(valaszt);
  if(K){valaszt.type='button';valaszt.onclick=function(){if(!all||valaszt.disabled)return;var i=all.i;meres('segitseg-valasztas-'+fej);zar();SEGITO.valaszt(fej,i)}}
  else{valaszt.href='utmutato.html#'+id;valaszt.textContent='Az egész útmutató'}
  felirat();
}
function felirat(){
  if(!K)return;var egy=!all||all.i===most;
  valaszt.disabled=egy||!all.jo;
  valaszt.innerHTML=egy?'<small>Most ez van beállítva</small><b></b>':all.jo?'<small>Ezt választom</small><b></b>':'<small>Ehhez az anyaghoz nem választható</small><b></b>';
  valaszt.lastChild.textContent=egy?K.nev[fej]:all.nev;
}
function nyit(id){
  if(nyitva)return;if(!d)epit();fej=HOL[id];nyitva=true;all=null;K=window.SEGITO&&FEJ[fej][1]&&SEGITO.allas(fej)||null;most=K?K[fej]:-1;
  var q=new URLSearchParams({ablak:fej});if(K){['anyag','erosseg','felulet'].forEach(function(k){q.set(k,K[k])});q.set('nev',K.nev.anyag);if(K.finomNem)q.set('finom','nem');if(most>=0)id=FEJ[fej][most+1]}
  cim.textContent=FEJ[fej][0];sor.textContent=FEJ[fej][1]?'Görgess, vagy válassz egy sort.':'Görgess, és megmutatjuk.';gombok(id);
  if(K&&most<0){all=null;valaszt.disabled=true;valaszt.innerHTML='<small>Nézd meg, melyik kell</small><b>'+FEJ[fej][0]+'</b>'}
  keret.classList.remove('kesz');kesz=Infinity;d.classList.remove('ki');d.showModal();
  /* a telefon Vissza gombja az ablakot zárja be, ne az oldalt hagyja el: a feltöltött fájl így megmarad */
  try{history.pushState({segito:1},'')}catch(e){}
  var be=function(){kesz=performance.now();if(!nyitva)return;ker=document.createElement('iframe');ker.title='Útmutató: '+FEJ[fej][0];ker.src='utmutato.html?'+q+'#'+id;
    ker.onload=function(){var k=ker;setTimeout(function(){if(ker===k)mutat()},1500)};keret.appendChild(ker)};
  if(nyug)be();else Promise.all(d.getAnimations().map(function(a){return a.finished}).concat(new Promise(function(r){setTimeout(r,330)}))).then(be,be);
  document.documentElement.classList.add('segito-be');meres('segitseg-'+fej);
}
function mutat(){if(keret.classList.contains('kesz'))return;keret.classList.add('kesz');if(ker&&d.contains(document.activeElement))ker.focus({preventScroll:true})}
function zar(vissza){
  if(!nyitva)return;nyitva=false;var y=scrollY;
  if(vissza!==true&&history.state&&history.state.segito)history.back();
  var v=function(){d.classList.remove('ki');d.close();if(ker){ker.remove();ker=null}document.documentElement.classList.remove('segito-be');if(Math.abs(scrollY-y)>1)scrollTo({top:y,behavior:'instant'})};
  if(nyug)return v();d.classList.add('ki');setTimeout(v,190);
}
if(history.state&&history.state.segito)try{history.replaceState(null,'')}catch(e){}
addEventListener('popstate',function(){if(nyitva&&!(history.state&&history.state.segito))zar(true)});
addEventListener('message',function(e){
  if(!ker||e.source!==ker.contentWindow||(CEL!=='*'&&e.origin!==CEL)||!e.data)return;var m=e.data;
  if(m.segito==='kesz')mutat();else if(m.segito==='bezar')zar();else if(m.segito==='all'&&nyitva){all={i:+m.i,nev:String(m.nev),jo:!!m.jo};felirat()}
});
function link(e){var a=e.target.closest&&e.target.closest('a[data-ablak],a.go[href^="utmutato.html#"]');if(!a||a.closest('dialog'))return null;var id=a.dataset.ablak||a.getAttribute('href').split('#')[1];return HOL[id]?id:null}
document.addEventListener('click',function(e){if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;var id=link(e);if(id){e.preventDefault();nyit(id)}});
/* rámutatáskor előre letöltjük, ami kell hozzá, így az ablak nem vár a hálózatra */
document.addEventListener('pointerover',function(e){if(elo||!link(e))return;elo=true;['utmutato.html','https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'].forEach(function(u,i){var l=document.createElement('link');l.rel='prefetch';l.href=u;l.as=i?'script':'document';document.head.appendChild(l)})},{passive:true});
})();
