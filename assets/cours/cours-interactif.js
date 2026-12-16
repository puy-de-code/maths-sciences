/*
  Moteur commun des cours interactifs (pages A4, réponses à dévoiler, graphiques animés, projection,
  couleur des réponses au choix).
  Aucun contenu de cours ici : chaque cours (stocké dans Supabase) définit avant ce script
    window.COURS = { titre: "...", entete: "Niveau <b>...</b> · ...", graphes: function(lin, C){ return {...}; } };
  puis charge ce fichier et assets/cours/cours-interactif.css.
*/
(function(){
"use strict";
var LOGO="https://puy-de-code.github.io/maths-sciences/assets/illustrations/logo-maths-trait.svg";
var NS="http://www.w3.org/2000/svg";
var C={o:"#f37825",b:"#284678",g:"#3c8c5a",gr:"#5a5a5a"};
function fr(v,d){if(d===undefined)d=2;var s=(+v.toFixed(d)).toString();return s.replace(".",",");}
function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;}

/* ------------------------------------------------------------------
   Graphiques : repère vide (comme sur la fiche élève) + calques
   qui s'animent quand on dévoile la réponse.
------------------------------------------------------------------- */
function lin(a,b){return function(x){return a*x+b;};}
var COURS=window.COURS||{};
var G=COURS.graphes?COURS.graphes(lin,C):{};
function build(box){
 var id=box.getAttribute("data-g"),g=G[id];if(!g)return;
 var W=g.w,H=g.h,L=50,R=12,T=10,B=40;
 var x0=g.x[0],x1=g.x[1],dx=g.x[2],y0=g.y[0],y1=g.y[1],dy=g.y[2];
 function sx(x){return L+(x-x0)/(x1-x0)*(W-L-R);}
 function sy(y){return H-B-(y-y0)/(y1-y0)*(H-T-B);}
 var s=el("svg",{viewBox:"0 0 "+W+" "+H,"class":"gr",role:"img"});
 var defs=el("defs",{},s),cp=el("clipPath",{id:"cp_"+id},defs);el("rect",{x:L,y:T,width:W-L-R,height:H-T-B},cp);
 var gGrid=el("g",{},s),i,v;
 var nx=Math.round((x1-x0)/dx),ny=Math.round((y1-y0)/dy);
 for(i=0;i<=2*nx;i++){v=x0+i*dx/2;el("line",{x1:sx(v),x2:sx(v),y1:sy(y0),y2:sy(y1),"class":i%2?"grid1":"grid2"},gGrid);}
 for(i=0;i<=2*ny;i++){v=y0+i*dy/2;el("line",{y1:sy(v),y2:sy(v),x1:sx(x0),x2:sx(x1),"class":i%2?"grid1":"grid2"},gGrid);}
 el("line",{x1:sx(x0),x2:sx(x1),y1:sy(y0),y2:sy(y0),"class":"ax"},s);
 el("line",{x1:sx(x0),x2:sx(x0),y1:sy(y0),y2:sy(y1),"class":"ax"},s);
 for(i=0;i<=nx;i++){v=x0+i*dx;var t=el("text",{x:sx(v),y:sy(y0)+14,"text-anchor":"middle"},s);t.textContent=fr(v);}
 for(i=0;i<=ny;i++){v=y0+i*dy;var t2=el("text",{x:sx(x0)-5,y:sy(v)+4,"text-anchor":"end"},s);t2.textContent=fr(v);}
 var xl=el("text",{x:(sx(x0)+sx(x1))/2,y:H-6,"text-anchor":"middle","class":"lab"},s);xl.textContent=g.xl;
 var yl=el("text",{x:13,y:(sy(y0)+sy(y1))/2,"text-anchor":"middle","class":"lab",transform:"rotate(-90 13 "+(sy(y0)+sy(y1))/2+")"},s);yl.textContent=g.yl;
 var layersG={};
 for(var k in g.layers){layersG[k]=el("g",{"data-layer":k,"clip-path":k==="base"||true?"url(#cp_"+id+")":"",style:"display:none"},s);}
 box.innerHTML="";box.appendChild(s);
 box._g={g:g,sx:sx,sy:sy,L:layersG,drawn:{}};
 (g.base||[]).forEach(function(k){draw(box,k,false);});
}
function clipLine(f,g){
 var a=f(1)-f(0),b=f(0),xa=g.x[0],xb=g.x[1];
 if(Math.abs(a)>1e-12){var u=(g.y[0]-b)/a,w=(g.y[1]-b)/a,lo=Math.min(u,w),hi=Math.max(u,w);xa=Math.max(xa,lo);xb=Math.min(xb,hi);}
 return [[xa,f(xa)],[xb,f(xb)]];
}
function draw(box,k,anim){
 var o=box._g;if(!o||o.drawn[k])return;o.drawn[k]=1;
 var grp=o.L[k];if(!grp)return;grp.style.display="";grp.innerHTML="";
 var sx=o.sx,sy=o.sy,delay=0;
 o.g.layers[k].forEach(function(it){
  var c=it.c||C.b,e;
  if(it.t==="pts"){
   it.p.forEach(function(p,j){
    e=el("circle",{cx:sx(p[0]),cy:sy(p[1]),r:it.hollow?3.6:3.4,fill:it.hollow?"#fff":c,stroke:c,"stroke-width":1.4},grp);
    if(anim&&!it.noanim){e.setAttribute("class","pt");e.style.animationDelay=delay+"s";delay+=0.22;}
    if(it.lab){var pos=it.lp?it.lp[j]:"nw",ddx=pos.indexOf("w")>=0?-6:6,ddy=pos.indexOf("n")>=0?-6:14;if(pos==="w"){ddy=4;}
     var t=el("text",{x:sx(p[0])+ddx,y:sy(p[1])+ddy,"text-anchor":ddx<0?"end":"start",fill:c,"font-weight":"700","font-style":"italic"},grp);t.textContent=it.lab[j];
     if(anim){t.setAttribute("class","fade");t.style.animationDelay=(delay-0.1)+"s";}}
   });
  }else if(it.t==="sq"){
   var X=sx(it.p[0]),Y=sy(it.p[1]);
   e=el("rect",{x:X-4.5,y:Y-4.5,width:9,height:9,fill:c},grp);
   var t3=el("text",{x:X-7,y:Y-7,"text-anchor":"end",fill:c,"font-weight":"700","font-style":"italic"},grp);t3.textContent=it.lab;
   if(anim){e.setAttribute("class","pt");e.style.animationDelay=delay+"s";t3.setAttribute("class","fade");t3.style.animationDelay=delay+"s";delay+=0.3;}
  }else if(it.t==="line"||it.t==="seg"){
   var pts=it.t==="line"?clipLine(it.f,o.g):it.p,d="",len=0;
   pts.forEach(function(p,j){d+=(j?"L":"M")+sx(p[0]).toFixed(1)+" "+sy(p[1]).toFixed(1);if(j){len+=Math.hypot(sx(p[0])-sx(pts[j-1][0]),sy(p[1])-sy(pts[j-1][1]));}});
   e=el("path",{d:d,fill:"none",stroke:c,"stroke-width":it.w||1.5,"stroke-linecap":"round","stroke-linejoin":"round"},grp);
   if(it.op)e.setAttribute("stroke-opacity",it.op);
   if(anim&&!it.noanim){
    if(it.dash){e.setAttribute("stroke-dasharray","5 4");e.setAttribute("class","fade");e.style.animationDelay=delay+"s";delay+=0.35;}
    else{e.setAttribute("stroke-dasharray",len.toFixed(1));e.style.setProperty("--len",len.toFixed(1));e.setAttribute("class","draw");e.style.animationDelay=delay+"s";delay+=0.9;}
   }else if(it.dash)e.setAttribute("stroke-dasharray","5 4");
  }else if(it.t==="band"){
   e=el("rect",{x:sx(it.x0),y:sy(o.g.y[1]),width:sx(it.x1)-sx(it.x0),height:sy(o.g.y[0])-sy(o.g.y[1]),fill:"#888","fill-opacity":it.op||0.08},grp);
   grp.insertBefore(e,grp.firstChild);
  }else if(it.t==="txt"){
   e=el("text",{x:sx(it.p[0])+(it.dx||0),y:sy(it.p[1]),"text-anchor":it.a||"start",fill:c,"font-weight":"700"},grp);e.textContent=it.s;
   if(anim){e.setAttribute("class","fade");e.style.animationDelay=delay+"s";}
  }
 });
 // le calque « base » doit rester sous les autres
}
function undraw(box,k){var o=box._g;if(!o)return;o.drawn[k]=0;var grp=o.L[k];if(grp){grp.innerHTML="";grp.style.display="none";}}
function boxFor(spec,ctx){var id=spec.split(":")[0];var page=ctx.closest(".page");return page.querySelector('.gbox[data-g="'+id+'"]');}

/* ------------------------------------------------------------------
   Réponses à dévoiler
------------------------------------------------------------------- */
function steps(rep){ // liste des « étapes » d'une réponse : parties, sinon la réponse entière
 var parts=rep.querySelectorAll(".ans>.part"),draws=(rep.getAttribute("data-draw")||"").split("|").filter(Boolean);
 return {parts:parts,draws:draws};
}
function setBtn(rep){
 var b=rep._btn,st=steps(rep),n=st.parts.length,k=rep._k||0;
 if(!rep.classList.contains("open")){b.innerHTML="👁 Réponse";b.classList.remove("hid");return;}
 if(n>1&&k<n){b.innerHTML="▸ Suite ("+k+"/"+n+")";b.classList.remove("hid");}
 else{b.innerHTML="Masquer";b.classList.add("hid");}
}
function drawFor(rep,upto,anim){
 var st=steps(rep);if(!st.draws.length)return;
 var n=Math.max(st.parts.length,1);
 st.draws.forEach(function(spec,j){
  // répartit les calques sur les étapes : s'il y a autant de calques que d'étapes, un par étape
  var stepIdx=st.draws.length===n?j:(st.parts.length>1?Math.min(j,n-1):0);
  if(stepIdx<upto){spec.split(",").forEach(function(sp){var bx=boxFor(sp,rep);if(bx){
    var host=bx.closest(".rep");if(host&&host!==rep&&!host.classList.contains("open"))revealAll(host,anim);
    if(!bx._g)build(bx);draw(bx,sp.split(":")[1],anim);}});}
 });
}
function advance(rep,anim){
 var st=steps(rep),n=st.parts.length;
 if(!rep.classList.contains("open")){rep.classList.add("open");rep._k=n>1?1:n;}
 else if(n>1&&rep._k<n){rep._k++;}
 else{hide(rep);return;}
 for(var i=0;i<n;i++)st.parts[i].classList.toggle("vu",i<rep._k);
 rep.querySelectorAll(".gbox").forEach(function(bx){if(!bx._g)build(bx);});
 drawFor(rep,n>1?rep._k:1,anim);
 setBtn(rep);
}
function revealAll(rep,anim){
 var st=steps(rep);rep.classList.add("open");rep._k=st.parts.length;
 st.parts.forEach(function(p){p.classList.add("vu");});
 rep.querySelectorAll(".gbox").forEach(function(bx){if(!bx._g)build(bx);});
 drawFor(rep,99,anim);setBtn(rep);
}
function hide(rep){
 rep.classList.remove("open");rep._k=0;
 steps(rep).parts.forEach(function(p){p.classList.remove("vu");});
 steps(rep).draws.forEach(function(spec){spec.split(",").forEach(function(sp){var bx=boxFor(sp,rep);if(bx&&bx._g)undraw(bx,sp.split(":")[1]);});});
 setBtn(rep);
 // les autres réponses ouvertes de la page gardent leurs tracés
 var page=rep.closest(".page");if(page)page.querySelectorAll(".rep.open").forEach(function(r){if(r!==rep)drawFor(r,steps(r).parts.length>1?r._k:1,false);});
}
function isDone(rep){var n=steps(rep).parts.length;return rep.classList.contains("open")&&(n<2||rep._k>=n);}

function initRep(rep){
 var n=+rep.getAttribute("data-l"),lns=document.createElement("div");lns.className="lns";
 for(var i=0;i<n;i++){var d=document.createElement("div");d.className="ln";lns.appendChild(d);}
 rep.insertBefore(lns,rep.firstChild);
 var b=document.createElement("button");b.className="rbtn";b.type="button";rep._btn=b;rep.insertBefore(b,rep.firstChild);
 b.addEventListener("click",function(){advance(rep,true);});
 // dans un cadre « À retenir », le bouton va dans le titre
 var ret=rep.closest(".retenir");if(ret){ret.querySelector(".dt").appendChild(b);}
 setBtn(rep);
}
function initCel(c){
 c.addEventListener("click",function(){
  var on=!c.classList.contains("vu");c.classList.toggle("vu",on);
  var page=c.closest(".page"),pair=page.querySelector(".gpair");
  var d=(c.getAttribute("data-draw")||"").split("|").filter(Boolean);
  if(on&&d.length&&pair){pair.style.display="";d.forEach(function(sp){var bx=boxFor(sp,c);if(!bx._g)build(bx);draw(bx,sp.split(":")[1],true);});}
 });
}

/* ------------------------------------------------------------------
   Pages, navigation, projection
------------------------------------------------------------------- */
var pages=[].slice.call(document.querySelectorAll(".page")),N=pages.length,cur=0;
var nav=document.getElementById("nav");
pages.forEach(function(p,i){
 var h=document.createElement("div");h.className="head";
 h.innerHTML='<img src="'+LOGO+'" alt="Logo Mathématiques"><div class="hc"><h1>'+(COURS.titre||'')+'</h1><div class="niv">'+(COURS.entete||'')+'</div></div>';
 p.insertBefore(h,p.firstChild);
 var f=document.createElement("div");f.className="foot";f.textContent=(i+1)+" / "+N;p.appendChild(f);
 var a=document.createElement("a");a.href="#"+p.id;a.textContent=i+1;nav.appendChild(a);
 a.addEventListener("click",function(e){if(document.body.classList.contains("proj")){e.preventDefault();go(i);}});
 var reps=p.querySelectorAll(".rep"),cels=p.querySelectorAll(".celw"),cdp=p.querySelectorAll(".cdp");
 if(reps.length||cels.length||cdp.length){
  var pb=document.createElement("div");pb.className="pagebtn";
  pb.innerHTML='<button type="button" data-a="show">Réponses de la page</button><button type="button" data-a="hide">Masquer</button>';
  p.appendChild(pb);
  pb.addEventListener("click",function(e){var a=e.target.getAttribute("data-a");if(!a)return;
   if(a==="show"){reps.forEach(function(r){revealAll(r,true);});cels.forEach(function(c){if(!c.classList.contains("vu"))c.click();});cdp.forEach(function(c){c.classList.add("vu");});}
   else{reps.forEach(hide);cels.forEach(function(c){c.classList.remove("vu");});cdp.forEach(function(c){c.classList.remove("vu");});var gp=p.querySelector(".gpair");if(gp){gp.style.display="none";gp.querySelectorAll(".gbox").forEach(function(bx){for(var k in (bx._g||{}).drawn)undraw(bx,k);});}}
  });
 }
});
document.querySelectorAll(".gbox").forEach(function(bx){if(!bx.closest(".ans")&&!bx.closest(".gpair"))build(bx);});
document.querySelectorAll(".rep").forEach(initRep);
document.querySelectorAll(".celw").forEach(initCel);
document.querySelectorAll(".cdp").forEach(function(c){c.addEventListener("click",function(){c.classList.toggle("vu");});});

var navA=nav.querySelectorAll("a");
function mark(i){cur=i;navA.forEach(function(a,j){a.classList.toggle("cur",j===i);});pages.forEach(function(p,j){p.classList.toggle("cur",j===i);});}
function fit(){
 if(!document.body.classList.contains("proj")){pages.forEach(function(p){p.style.zoom="";});return;}
 var p=pages[cur],w=p.offsetWidth||794;var z=Math.min(2.2,(window.innerWidth-30)/w);p.style.zoom=z;
}
function go(i){i=Math.max(0,Math.min(N-1,i));mark(i);fit();if(document.body.classList.contains("proj"))window.scrollTo(0,0);}
if("IntersectionObserver" in window){
 var io=new IntersectionObserver(function(es){if(document.body.classList.contains("proj"))return;es.forEach(function(e){if(e.isIntersecting)mark(pages.indexOf(e.target));});},{rootMargin:"-45% 0px -50% 0px"});
 pages.forEach(function(p){io.observe(p);});
}
mark(0);
/* ------------------------------------------------------------------
   Couleur des réponses (lisibilité au vidéoprojecteur) :
   orange de la charte par défaut, choix mémorisé pour tous les cours.
------------------------------------------------------------------- */
var COULEURS=[["#f37825","Orange charte"],["#c45a12","Orange foncé"],["#284678","Bleu charte"],["#c0392b","Rouge"],["#1e6b3a","Vert foncé"],["#307048","Vert d’origine"],["#1c1c1c","Noir"]];
var CLE="maths-sciences.couleurReponses";
function lireCouleur(){try{return localStorage.getItem(CLE)||COULEURS[0][0];}catch(e){return COULEURS[0][0];}}
function appliquerCouleur(c,memo){
 document.documentElement.style.setProperty("--rep",c);
 if(memo){try{localStorage.setItem(CLE,c);}catch(e){}}
}
(function(){
 var bar=document.querySelector(".bar");if(!bar)return;
 var c=lireCouleur();appliquerCouleur(c,false);
 var lab=document.createElement("label");lab.className="coul";lab.title="Couleur d’affichage des réponses (mémorisée sur cet appareil pour tous les cours)";
 var pas=document.createElement("span");pas.className="pas";
 var sel=document.createElement("select");sel.setAttribute("aria-label","Couleur des réponses");
 var pick=document.createElement("input");pick.type="color";pick.title="Choisir une autre couleur";pick.setAttribute("aria-label","Autre couleur des réponses");
 COULEURS.forEach(function(k){var o=document.createElement("option");o.value=k[0];o.textContent=k[1];sel.appendChild(o);});
 var perso=document.createElement("option");perso.value="perso";perso.textContent="Autre couleur…";sel.appendChild(perso);
 function maj(c){
  var connue=COULEURS.some(function(k){return k[0]===c;});
  sel.value=connue?c:"perso";pick.value=c;pick.style.display=connue?"none":"";
 }
 maj(c);
 sel.addEventListener("change",function(){
  if(sel.value==="perso"){pick.style.display="";pick.click();return;}
  appliquerCouleur(sel.value,true);maj(sel.value);
 });
 pick.addEventListener("input",function(){appliquerCouleur(pick.value,true);});
 pick.addEventListener("change",function(){appliquerCouleur(pick.value,true);maj(pick.value);});
 lab.appendChild(document.createTextNode("Réponses"));lab.appendChild(pas);lab.appendChild(sel);lab.appendChild(pick);
 var avant=document.getElementById("bAll");
 if(avant&&avant.parentNode===bar)bar.insertBefore(lab,avant);else bar.appendChild(lab);
 // un autre onglet change la couleur : on suit
 window.addEventListener("storage",function(e){if(e.key===CLE&&e.newValue){appliquerCouleur(e.newValue,false);maj(e.newValue);}});
})();

var bProj=document.getElementById("bProj");
bProj.addEventListener("click",function(){var on=document.body.classList.toggle("proj");bProj.classList.toggle("on",on);go(cur);if(!on)pages[cur].scrollIntoView();toast(on?"Projection : ← → pour changer de page, R pour la réponse suivante":"Mode défilement");});
window.addEventListener("resize",fit);
var allOn=false,bAll=document.getElementById("bAll");
bAll.addEventListener("click",function(){allOn=!allOn;bAll.textContent=allOn?"Tout masquer":"Tout afficher";bAll.classList.toggle("on",allOn);
 pages.forEach(function(p){var b=p.querySelector('.pagebtn [data-a="'+(allOn?"show":"hide")+'"]');if(b)b.click();});});
function nextOnPage(){
 var reps=[].slice.call(pages[cur].querySelectorAll(".rep"));
 for(var i=0;i<reps.length;i++){if(!isDone(reps[i])){advance(reps[i],true);reps[i].scrollIntoView({block:"nearest",behavior:"smooth"});return;}}
 var cels=[].slice.call(pages[cur].querySelectorAll(".celw:not(.vu)"));if(cels.length){cels[0].click();return;}
 toast("Toutes les réponses de la page sont affichées");
}
document.addEventListener("keydown",function(e){
 if(e.target.tagName==="INPUT"||e.target.tagName==="SELECT"||e.ctrlKey||e.metaKey||e.altKey)return;
 var proj=document.body.classList.contains("proj");
 if(e.key==="ArrowRight"||e.key==="PageDown"){if(proj){go(cur+1);e.preventDefault();}}
 else if(e.key==="ArrowLeft"||e.key==="PageUp"){if(proj){go(cur-1);e.preventDefault();}}
 else if(e.key==="r"||e.key==="R"){nextOnPage();}
 else if(e.key==="p"||e.key==="P"){bProj.click();}
});
if(/corrige/.test(location.search))setTimeout(function(){bAll.click();},50);
var tt;function toast(s){var t=document.getElementById("toast");t.textContent=s;t.classList.add("on");clearTimeout(tt);tt=setTimeout(function(){t.classList.remove("on");},2600);}
})();
