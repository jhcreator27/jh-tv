// ================= MODALITÀ TV (Smart TV e telecomando) · riprogetto 24/12/2026 =================
/* Su un televisore (o con ?tv=1): barra a sinistra, tutto più grande, e il telecomando raggiunge ogni pulsante di ogni pagina. */
(function(){const R=document.documentElement,$=i=>document.getElementById(i);
 /* Il riconoscimento viene eseguito una sola volta da boot-smart-tv, prima del disegno. */
 if(!R.classList.contains("tvmode"))return;
 /* da lontano si legge come su uno schermo da 1280: più pixel ha il televisore, più ingrandiamo */
 const fit=()=>R.style.setProperty("--tvz",Math.min(3,Math.max(1,innerWidth/1280)).toFixed(3));fit();addEventListener("resize",fit);
 try{if(!localStorage.getItem("jh_theme"))themeApply("dark")}catch(e){}
 const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
 const RAIL=[["cerca","search","Cerca"],["home","home","Home"],["top","tv","Diretta"],["jhtv","guide","Guida TV"],["ondemand","film","On Demand"],["originals","star","Originals"],["profilo","heart","La mia lista"],["aiuto","remote","Telecomando"]];
 const rail=document.createElement("nav");rail.id="tvrail";rail.setAttribute("aria-label","Menu");
 rail.innerHTML=`<img src="logo-bug.png" alt="JH TV">${RAIL.map(([k,ic,t])=>`<button type="button" data-tvr="${k}"><svg aria-hidden="true"><use href="#i-${ic}"/></svg><span>${t}</span></button>`).join("")}<time id="tvclk"></time>`;document.body.prepend(rail);
 const clk=()=>{const n=new Date();$("tvclk").textContent=hhmm(n.getHours()*60+n.getMinutes())};clk();setInterval(clk,10000);
 const railPaint=()=>rail.querySelectorAll("[data-tvr]").forEach(b=>{if(b.dataset.tvr===curPage)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
 rail.addEventListener("click",e=>{const b=e.target.closest("[data-tvr]");if(!b)return;const k=b.dataset.tvr;if(k==="cerca")openSearch();else if(k==="aiuto")help();else go(k)});
 function go(k){if(k==="profilo")put("jh_pftab","lista");if(curPage===k){scrollTo(0,0);first()}else location.hash="#"+k}

 /* cosa si può raggiungere: se è aperta una finestra, solo quello che c'è dentro */
 const Q='button,a[href],input:not([type=hidden]),select,textarea,summary,[data-go],[tabindex="0"]';
 const shown=el=>{const r=el.getBoundingClientRect();return r.width>1&&r.height>1};
 const vis=el=>{const c=getComputedStyle(el);return c.visibility!=="hidden"&&c.pointerEvents!=="none"&&+c.opacity>.05};
 function modal(){const L=[...document.querySelectorAll('dialog[open],[role="dialog"][aria-modal="true"],#wshr')].filter(d=>!d.hidden&&shown(d)&&vis(d));return L[L.length-1]||null}
 const film=()=>$("odm").classList.contains("on"),isFull=()=>{try{return isFS()&&!film()}catch(e){return false}}; /* il film a schermo intero ha i suoi comandi */
 function els(){const box=isFull()?tv:modal()||document;return[...box.querySelectorAll(Q)].filter(el=>!el.disabled&&el.tabIndex>=0&&!el.closest("[hidden],[aria-hidden=true],.skip,.pgoff")&&shown(el))}
 let last=null,lastSig="",lastBox=null;
 const sig=el=>el.id?"#"+el.id:el.tagName+"|"+[...el.attributes].filter(a=>/^data-|^href$/.test(a.name)).map(a=>a.name+"="+a.value).join("|");
 function to(el){if(!el)return false;el.focus({preventScroll:true});if(document.activeElement!==el)return false;last=el;lastSig=sig(el);lastBox=el.getBoundingClientRect();
  if(el.closest(".odctl"))$("odm").scrollTo({top:0});else if(!rail.contains(el)&&!isFull())el.scrollIntoView({block:"center",inline:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});return true}
 /* primo pulsante utile di ogni pagina */
 const START={home:"#phHero .phc.on .phgo,#phHero .phgo",top:"#dkfs,#pdeck button",jhtv:"#gnow .gnw,#gnow .gnb",ondemand:"#odSpot .phgo,#odlist .odc,#odexpv button",originals:"#originals .ogb.big,#ogrid button",profilo:"#profBody .pfgl .phk,#profBody .pfit .phk,#profBody [data-pt]"};
 function first(){const m=modal();if(m){const L=els();return to(L.find(e=>e.id==="odfs")||L.find(e=>!/chiudi/i.test((e.getAttribute("aria-label")||"")+e.textContent))||L[0])}
  if(curPage==="top"&&muted){const e=pdeck.querySelector("[data-dk=audio]");if(e&&shown(e)&&to(e))return true} /* la TV parte senza audio: il primo OK lo accende */
  for(const q of(START[curPage]||"").split(",").filter(Boolean)){const e=[...document.querySelectorAll(q)].find(x=>shown(x)&&vis(x)&&!x.closest(".pgoff"));if(e&&to(e))return true}
  const L=els().filter(e=>!rail.contains(e)&&vis(e));return to(L[0]||rail.querySelector("[aria-current]"))}
 function move(dir){const L=els(),cur=document.activeElement;if(!cur||cur===document.body||!L.includes(cur))return first();
  if(cur.id==="odtr"&&(dir==="left"||dir==="right")){const b=document.querySelector(`#odm [data-odsk="${dir==="left"?-10:10}"]`);if(b)b.click();return true} /* sulla barra del film: 10 secondi indietro o avanti */
  const a=cur.getBoundingClientRect(),hz=dir==="left"||dir==="right",inRail=rail.contains(cur);if(inRail&&dir==="right")return back2();
  const C=[];for(const el of L){if(el===cur||el.contains(cur)||cur.contains(el))continue;if(rail.contains(el)!==inRail)continue;const b=el.getBoundingClientRect();
   const gap=dir==="right"?b.left-a.right:dir==="left"?a.left-b.right:dir==="down"?b.top-a.bottom:a.top-b.bottom,adv=dir==="right"?b.left-a.left:dir==="left"?a.right-b.right:dir==="down"?b.top-a.top:a.bottom-b.bottom;if(gap<-Math.min(hz?a.width:a.height,hz?b.width:b.height)*.4||adv<4)continue;
   const side=hz?Math.max(0,b.top-a.bottom,a.top-b.bottom):Math.max(0,b.left-a.right,a.left-b.right);
   if(hz&&side>0)continue; /* destra e sinistra restano sulla stessa riga */
   if(!hz&&(b.right<0||b.left>innerWidth))continue; /* su e giù non finiscono su schede fuori dallo schermo */
   const ctr=hz?Math.abs((b.top+b.bottom)-(a.top+a.bottom))/2:Math.abs(b.left-a.left)/2;C.push([Math.max(0,gap)+side*2+ctr*.3,el])}
  C.sort((x,y)=>x[0]-y[0]);for(const[,el]of C.slice(0,12))if(vis(el)&&to(el))return true;
  if(dir==="left"&&!inRail&&!modal()&&!isFull()){home=cur;return to(rail.querySelector("[aria-current]")||rail.querySelector("button"))}return false}
 let home=null;function back2(){if(home&&home.isConnected&&shown(home)&&to(home))return true;return first()}
 /* gli elenchi si aggiornano da soli: se il pulsante scelto sparisce, il cursore torna dov'era */
 const over=()=>R.classList.toggle("tvover",film()||nativeFS());["fullscreenchange","webkitfullscreenchange"].forEach(x=>document.addEventListener(x,over));new MutationObserver(over).observe($("odm"),{attributes:true,attributeFilter:["class"]});
 setInterval(()=>{const a=document.activeElement;if(document.hidden||(a&&a!==document.body&&a.isConnected&&shown(a))){if(a&&a!==document.body&&a!==last){last=a;lastSig=sig(a);lastBox=a.getBoundingClientRect()}return}if(!lastSig||isFull())return;
  const m=modal();if(!m&&lastBox){const e=els().find(x=>sig(x)===lastSig);if(e){e.focus({preventScroll:true});last=e;return}}first()},500);
 addEventListener("hashchange",()=>{lastSig="";let n=0;const t=setInterval(()=>{railPaint();n++;const a=document.activeElement;if(a&&a.matches&&a.matches("input")||n>16){clearInterval(t);return}if(n>1&&first()&&!rail.contains(document.activeElement))clearInterval(t)},250)});

 function goBack(){const h=$("tvhelp");if(h){h.remove();first();return true}
  const m=modal();if(nativeFS()||isFull()){exitFS();setTimeout(first,400);return true}
  if(m){if(m.id==="odm"){$("odx").click()}else if(m.tagName==="DIALOG")m.close();else{const x=[...m.querySelectorAll("button")].find(b=>/chiudi|annulla/i.test((b.getAttribute("aria-label")||"")+" "+b.textContent)||b.textContent.trim()==="✕");if(x)x.click();else m.classList.remove("on")}setTimeout(first,350);return true}
  if(pdOpen){const k=pdOpen;pdToggle(k);const b=pdeck.querySelector(`[data-dk="${k}"]`);if(b)to(b);return true}
  if(curPage==="ondemand"&&$("odq").value){$("odqx").click();$("odq").blur();setTimeout(first,200);return true}
  if(curPage!=="home"){location.hash="#home";return true}return false}
 function help(){if($("tvhelp"))return;const au=get("jh_tvauto")!=="0",d=document.createElement("div");d.id="tvhelp";d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-label","Come si usa il telecomando");
  d.innerHTML=`<div><h2>JH TV con il telecomando</h2><dl><div><dt>Frecce</dt><dd>Ti muovi. A sinistra trovi il menu.</dd></div><div><dt>OK</dt><dd>Apri o guardi.</dd></div><div><dt>Indietro</dt><dd>Chiudi o torni alla Home.</dd></div><div><dt>1 – 5</dt><dd>Cambi canale da qualsiasi pagina. 0 torna al precedente.</dd></div><div><dt>A schermo intero</dt><dd>Su e giù cambiano canale, OK mostra i comandi.</dd></div><div><dt>Tasti colorati</dt><dd><i class="r"></i>Diretta <i class="g"></i>Guida <i class="y"></i>La mia lista <i class="b"></i>Cerca</dd></div></dl><div class="tvhb"><button type="button" data-tvh="ok">Ho capito</button><button type="button" data-tvh="auto" aria-pressed="${au}">${au?"✓ ":""}Apri JH TV già in onda</button></div></div>`;
  document.body.append(d);put("jh_tvh","1");to(d.querySelector("button"));
  d.addEventListener("click",e=>{const b=e.target.closest("[data-tvh]");if(!b)return;if(b.dataset.tvh==="ok"){d.remove();first();return}const on=b.getAttribute("aria-pressed")!=="true";put("jh_tvauto",on?"1":"0");b.setAttribute("aria-pressed",on);b.textContent=(on?"✓ ":"")+"Apri JH TV già in onda"})}

 const DIR={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down",Left:"left",Right:"right",Up:"up",Down:"down",37:"left",38:"up",39:"right",40:"down"};
 const COL={403:"top",404:"jhtv",405:"profilo",ColorF0Red:"top",ColorF1Green:"jhtv",ColorF2Yellow:"profilo"};let rep=0;
 const live=()=>{try{return{on:isPlaying(),p:()=>player.playVideo(),s:()=>player.pauseVideo()}}catch(e){return null}};
 document.addEventListener("keydown",e=>{const k=e.key||"",c=e.keyCode,dir=DIR[k]||(k.length>1||!k?DIR[c]:""),a=document.activeElement,inp=a&&/^(INPUT|TEXTAREA)$/.test(a.tagName)&&!/checkbox|radio|button|range/.test(a.type);const eat=()=>{e.preventDefault();e.stopImmediatePropagation()};
  if(dir){if(inp&&a.value&&(dir==="left"&&a.selectionStart>0||dir==="right"&&a.selectionStart<a.value.length))return;eat();const n=Date.now();if(e.repeat&&n-rep<110)return;rep=n;
   if(isFull()){if(dir==="up"||dir==="down"){zapStep(dir==="up"?1:-1);return}showUI();fsWake();move(dir);return}
   move(dir);return}
  if(k==="Enter"||c===13||c===29443){if(isFull()&&(!a||!tv.contains(a)||a===tv)){eat();fsWake();fsOsd(true);showUI();first();return}
   if(inp){setTimeout(()=>{a.blur();const r=document.querySelector("#odlist .odc,#odQuick button");if(curPage==="ondemand"&&r)to(r)},150);return}
   if(a&&a!==document.body&&a.tagName!=="SELECT"){eat();if(a.tagName==="SUMMARY"){a.parentNode.open=!a.parentNode.open;return}const was=modal();if(curPage==="top"&&playing&&a.matches(".chmain[aria-current=true]")){fsb.click();return} /* OK sul canale già in onda: schermo intero */
    a.click();setTimeout(()=>{const m=modal();if(m&&m!==was&&!m.contains(document.activeElement)||m&&m!==was&&m.id==="odm")first()},m0)}else if(!a||a===document.body){eat();first()}return}
  if(["Back","GoBack","BrowserBack","XF86Back","Escape"].includes(k)||c===10009||c===461||c===27||(c===8&&!inp)){if(inp){eat();a.blur();first();return}if(goBack())eat();return}
  const col=COL[k]||COL[c];if(col){eat();go(col);return}
  if(k==="Info"||c===457){eat();if(curPage==="top"&&!isFull())pdToggle("info",true);else if(isFull())fsOsd(true);else help();return}
  const om=$("odm").classList.contains("on");const od=q=>{const b=document.querySelector("#odm "+q);if(b)b.click()};
  if(["MediaPlayPause","MediaPlay","MediaPause","MediaStop"].includes(k)||[10252,415,19,413].includes(c)){eat();if(om)od("#odpp");else{const l=live();if(!l){if(!playing)start();return}try{const want=k==="MediaPlay"||c===415?true:k==="MediaPause"||k==="MediaStop"||c===19||c===413?false:!l.on;want?l.p():l.s()}catch(x){}}return}
  if(om&&(k==="MediaFastForward"||c===417||k==="MediaRewind"||c===412)){eat();od(k==="MediaRewind"||c===412?'[data-odsk="-10"]':'[data-odsk="10"]')}},true);
 const m0=450;
 railPaint();
 /* Entrata automatica: nessun tutorial a bloccare la diretta; Telecomando resta nel menu. */
 setTimeout(()=>{if(R.getAttribute("data-jh-tv")==="manual"&&!R.hasAttribute("data-jh-tv-start")&&get("jh_tvh")!=="1")help();else first()},1600)
})();

/* ===== Guida TV v2: In onda adesso, Stasera in TV, I miei promemoria, vista Elenco/Griglia ===== */
let GV="";try{GV=localStorage.getItem("jh_gview")||""}catch(e){}
if(innerWidth<=760)GV="list";/* sul telefono solo l'elenco: la griglia non ci sta */else if(GV!=="list"&&GV!=="grid")GV=innerWidth>=1051?"grid":"list";
function gvSet(v){GV=v;try{localStorage.setItem("jh_gview",v)}catch(e){}const sec=document.getElementById("jhtv");sec.dataset.gv=v;document.querySelectorAll("#gview [data-gv]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.gv===v)))}
function gOn(ch){try{const L=epgList(ch,0);if(!L.length)return null;const E=epgEnds(L);const n=new Date(),m=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;
 let j=L.findIndex((q,k)=>q[5]<=m&&E[k]>m&&!isSpot(q));let soon=false;if(j<0){j=L.findIndex(q=>q[5]>m&&!isSpot(q));if(j<0)return null;soon=true}
 const q=L[j];const pct=soon?0:Math.min(100,Math.max(0,(m-q[5])/(E[j]-q[5])*100));let nx=L.slice(j+1).find(p=>!isSpot(p)&&p[1]);if(!nx)try{nx=epgList(ch,1).find(p=>!isSpot(p)&&p[1]&&p[5]>=0)}catch(e){}if(nx&&tgIs(q)&&nx[1]===q[1])nx=null;/* dopo mezzanotte: il primo di domani */return{ch,j,q,soon,pct,nx,end:E[j],left:soon?Math.round(q[5]-m):Math.max(1,Math.round(E[j]-m))}}catch(e){return null}}
function gTitle(p){return String(p[1]).replace(/^🎄\s*/,"")}
function gNow(){const box=document.getElementById("gnow");if(!box)return;const ord=[CH].concat(CHORD.filter(c=>c!==CH));
 box.innerHTML=ord.map(ch=>{const o=gOn(ch);if(!o)return"";const q=o.q;const cls=chCls(ch).trim();
  return`<div class="gn ${cls}${o.soon?" soon":""}" role="listitem"><button type="button" class="gnb" data-gnd="${ch}" data-gnj="${o.j}">${q[3]?`<img alt="" loading="lazy" src="https://i.ytimg.com/vi/${esc(q[3])}/mqdefault.jpg" onerror="this.remove()">`:""}<span class="gnc"><em>${CHNUM[ch]}</em>${esc(CHS[ch].name)}</span>${o.soon?"":`<span class="gnl"><i></i>IN ONDA</span>`}<span class="gnt"><small>${o.soon?"Tra "+(o.left<60?o.left+" min":Math.floor(o.left/60)+" h "+String(o.left%60).padStart(2,"0")+" min")+" · "+hhmm(Math.floor(((q[5]%1440)+1440)%1440)):tgSempre(q)?"Sempre in onda":"Fino alle "+hhmm(Math.floor(((o.end%1440)+1440)%1440))+" · "+(o.left>90?fmtDur(o.left*60):o.left+" min")}</small><b>${esc(gTitle(q))}</b>${o.nx?`<small class="gnx">Poi ${hhmm(Math.floor(((o.nx[5]%1440)+1440)%1440))} · ${esc(gTitle(o.nx))}</small>`:""}</span>${o.soon?"":`<i class="gnp"><u style="width:${o.pct.toFixed(1)}%"></u></i>`}</button>${o.soon?"":`<button type="button" class="gnw" data-gnw="${ch}" aria-label="Guarda ${esc(CHS[ch].name)}">${oaSvg("play")}</button>`}</div>`}).join("")}
function gPrime(){const box=document.getElementById("gprime");if(!box)return;const d0=new Date();d0.setDate(d0.getDate()+selDay);d0.setHours(12,0,0,0);const base=new Date(d0);base.setHours(0,0,0,0);const now=Date.now();const R=[];
 CHORD.forEach(ch=>{let L=[];try{L=epgList(ch,selDay)}catch(e){}const E=epgEnds(L);
  let best=-1;L.forEach((p,j)=>{if(isSpot(p)||p[5]<1170||p[5]>1380||!p[3]||tgOffset(p)>0)return;const f=tgFilm(L,p);if(f.sec<3000||base.getTime()+Math.max(E[j],f.end)*60000<now)return;if(best<0||Math.abs(p[5]-1230)<Math.abs(L[best][5]-1230))best=j});
  if(best>=0)R.push({ch,j:best,p:L[best],at:base.getTime()+L[best][5]*60000})});
 if(!R.length){box.hidden=true;return}R.sort((a,b)=>a.at-b.at);
 const lab=selDay===0?"Stasera in TV":selDay===1?"Domani sera in TV":"In prima serata · "+GGL[d0.getDay()];
 box.hidden=false;box.innerHTML=`<div class="gsh"><h3>${lab}</h3></div><div class="gpr">${R.map(r=>{const p=r.p,ron=remHas(p[3]||p[1],r.at),fut=r.at>now;
  return`<div class="gpc ${chCls(r.ch).trim()}"><button type="button" class="gpb" data-gpd="${r.ch}" data-gpj="${r.j}">${p[3]?`<img alt="" loading="lazy" src="https://i.ytimg.com/vi/${esc(p[3])}/mqdefault.jpg" onerror="this.remove()">`:""}<span class="gpt"><small>${hhmm(((p[5]%1440)+1440)%1440)} · ${CHNUM[r.ch]} ${esc(CHS[r.ch].name)}</small><b>${esc(gTitle(p))}</b></span></button>${fut?`<button type="button" class="gpbell${ron?" on":""}" data-gprem="${r.ch}|${r.j}|${r.at}" aria-pressed="${ron}" aria-label="${ron?"Togli promemoria":"Ricordamelo"}: ${esc(gTitle(p))}">${oaSvg(ron?"bellon":"bell")}</button>`:""}</div>`}).join("")}</div>`}
function gMine(){const box=document.getElementById("gmine");if(!box)return;const now=Date.now();const L=remList().filter(r=>r.at>now-600000).sort((a,b)=>a.at-b.at);if(!L.length){box.hidden=true;box.innerHTML="";return}
 const lab=at=>{const d=new Date(at),t=new Date();const k=Math.round((new Date(d).setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/864e5);return(k===0?"Oggi":k===1?"Domani":GGL[d.getDay()]+" "+d.getDate())+" · "+hhmm(d.getHours()*60+d.getMinutes())};
 box.hidden=false;box.innerHTML=`<div class="gsh"><h3>I miei promemoria</h3><span>${L.length} ${L.length===1?"programma":"programmi"} · ti avviso 5 minuti prima</span><button type="button" class="gfb gics" data-gics="1">Aggiungi al calendario</button></div><div class="gmr">${L.map(r=>`<div class="gm"><span class="gmt"><small>${lab(r.at)}${r.ch&&CHS[r.ch]?" · "+esc(CHS[r.ch].name):""}</small><b>${esc(gTitle([0,r.t||"Programma"]))}</b></span><button type="button" data-gmx="${esc(r.vid)}|${r.at}" aria-label="Togli promemoria: ${esc(r.t||"")}">✕</button></div>`).join("")}</div>`}
/* ===== La tua serata: due o tre programmi in fila, senza sovrapposizioni, con promemoria e cambio canale automatico ===== */
let SE=null;
const seAlle=t=>{const d=new Date(t);return hhmm(d.getHours()*60+d.getMinutes())};
/* candidati della sera: film e programmi da 40 minuti in su, niente notizie né titoli per adulti; un film interrotto dal TG finisce quando finisce l'ultima ripresa */
function sePool(){const g=epgDay(SE.dd).setHours(0,0,0,0),now=Date.now();const T=esIndex().filter(r=>r.at>now+6e4&&r.at>=g+17.5*36e5&&r.at<g+30*36e5&&r.p[3]&&!tgIs(r.p)&&!vmOf(r.p[3]));
 return T.filter(r=>r.at<g+26*36e5&&!(tgOffset(r.p)>0)).map(r=>({...r,atE:T.filter(x=>x.ch===r.ch&&x.p[3]===r.p[3]&&tgOffset(x.p)>0&&x.at>r.at&&x.at<r.at+5*36e5).reduce((e,x)=>Math.max(e,x.atE),r.atE)})).filter(r=>r.atE-r.at>=24e5)}
function seScelte(i){const g=epgDay(SE.dd).setHours(0,0,0,0),P=sePool().filter(r=>!SE.gen||catsOf(r.p).includes(SE.gen)),prima=SE.L[i-1],da=prima?prima.atE:g+SE.h*36e5,L=SE.L.slice(0,i).map(r=>r.p[3]);
 return P.filter(r=>!L.includes(r.p[3])&&(prima?r.at>=da-6e4&&r.at<=da+45*6e4:r.at>=da-15*6e4&&r.at<=da+75*6e4)).map(r=>({...r,seg:r.atE>g+25*36e5||P.some(n=>n.p[3]!==r.p[3]&&n.at>=r.atE-6e4&&n.at<=r.atE+45*6e4)})).sort((a,b)=>b.seg-a.seg||Math.abs(a.at-da)-Math.abs(b.at-da)||CHORD.indexOf(a.ch)-CHORD.indexOf(b.ch))}
function seFai(i=0){SE.L.length=i;const g=epgDay(SE.dd).setHours(0,0,0,0);for(let k=i;k<3;k++){const p=SE.L[k-1];if(p&&p.atE>g+25*36e5)break;const S=seScelte(k);if(!S.length)break;SE.L.push(S[(SE.k[k]||0)%S.length])}}
const seOre=()=>{const n=new Date(),m=n.getHours()+n.getMinutes()/60;return[18,19,20,21,22].filter(x=>SE.dd>0||x>m-.25)};
function seOpen(dd=selDay){SE={dd,h:20.5,gen:"",k:[],L:[],auto:true};if(!dd&&!seOre().length)SE.dd=1;const O=seOre();SE.h=O.includes(20)?20:O[O.length-1];
 let d=document.getElementById("seD");if(!d){d=document.createElement("dialog");d.id="seD";d.className="seD";d.setAttribute("aria-labelledby","seH");document.body.append(d);d.addEventListener("click",seClick);d.addEventListener("close",()=>{if(curPage==="profilo")renderProfile()})}
 seFai();seDraw();d.showModal();seDraw()}
function seDraw(){const d=document.getElementById("seD"),L=SE.L,G={};sePool().forEach(r=>catsOf(r.p).forEach(c=>{G[c]=(G[c]||0)+1}));const gen=Object.keys(G).filter(c=>G[c]>=2||c===SE.gen).sort((a,b)=>G[b]-G[a]).slice(0,7),gg=SE.dd===0?"Stasera":SE.dd===1?"Domani sera":DAYS[epgDay(SE.dd).getDay()]+" sera",salvata=L.length&&L.every(r=>remHas(r.p[3],r.at)),a=document.activeElement,fo=a&&d.contains(a)&&a.dataset.se?`[data-se="${a.dataset.se}"][data-v="${a.dataset.v||""}"]`:"";
 d.innerHTML=`<div class="seW"><header><h3 id="seH" tabindex="-1" autofocus>La tua serata</h3><button type="button" class="seX" data-se="x" data-v="" aria-label="Chiudi">✕</button></header>
 <div class="seC" role="group" aria-label="Quando">${[0,1].map(x=>`<button type="button" data-se="dd" data-v="${x}" aria-pressed="${SE.dd===x}">${x?"Domani":"Oggi"}</button>`).join("")}<i></i>${seOre().map(x=>`<button type="button" data-se="h" data-v="${x}" aria-pressed="${SE.h===x}">dalle ${x}</button>`).join("")}</div>
 <div class="seC" role="group" aria-label="Genere"><button type="button" data-se="g" data-v="" aria-pressed="${!SE.gen}">Di tutto</button>${gen.map(c=>`<button type="button" data-se="g" data-v="${esc(c)}" aria-pressed="${SE.gen===c}">${esc(c)}</button>`).join("")}</div>
 ${L.length?`<p class="seS" role="status">${esc(gg)} dalle ${seAlle(L[0].at)} alle ${seAlle(L[L.length-1].atE)}</p><ol class="seL">${L.map((r,i)=>`<li class="${chCls(r.ch).trim()}"><time>${seAlle(r.at)}</time><img alt="" src="https://i.ytimg.com/vi/${esc(r.p[3])}/mqdefault.jpg" onerror="this.style.visibility='hidden'"><div><b>${esc(gTitle(r.p))}</b><small>${CHNUM[r.ch]} ${esc(CHS[r.ch].name)} · ${esc(fmtDur((r.atE-r.at)/1000))}</small></div>${seScelte(i).length>1?`<button type="button" data-se="k" data-v="${i}" aria-label="Cambia ${esc(gTitle(r.p))}">Cambia</button>`:""}</li>`).join("")}</ol>
 <button type="button" class="seA" role="switch" data-se="auto" data-v="" aria-checked="${SE.auto}"><span>Cambia canale da solo<small>Se stai guardando la diretta, con 10 secondi per restare</small></span><i aria-hidden="true"></i></button>
 <div class="seB"><button type="button" class="main" data-se="ok" data-v=""${salvata?" disabled":""}>${salvata?"Serata salvata":"Salva la serata"}</button><button type="button" data-se="share" data-v="">Condividi</button><a href="./social.html?testo=${encodeURIComponent(seTesto()+"\n\n#staserasujhtv")}">Dillo su JH Social</a></div>${salvata&&SE.msg?`<p class="seN" role="status">${SE.msg}</p>`:""}`
 :`<p class="seS" role="status">Non trovo una serata con queste scelte. Prova un altro orario o «Di tutto».</p>`}</div>`;
 if(fo){const e=d.querySelector(fo);if(e)e.focus({preventScroll:true})}
 d.querySelectorAll('.seC [aria-pressed="true"]').forEach(b=>{const c=b.parentElement;if(b.offsetLeft+b.offsetWidth>c.clientWidth)c.scrollLeft=b.offsetLeft-c.clientWidth/2})}
const seTesto=()=>(SE.dd===0?"La mia serata su JH TV":SE.dd===1?"La mia serata di domani su JH TV":"La mia serata su JH TV")+"\n"+SE.L.map(r=>seAlle(r.at)+" "+gTitle(r.p)+" ("+CHS[r.ch].name+")").join("\n");
function seClick(e){const d=e.currentTarget,b=e.target.closest("[data-se]");if(e.target===d){d.close();return}if(!b)return;const k=b.dataset.se,v=b.dataset.v;
 if(k==="x"){d.close();return}
 if(k==="share"){const t=seTesto()+"\nhttps://jhtv.eu/#jhtv";if(navigator.share)navigator.share({title:"La mia serata su JH TV",text:t}).catch(()=>{});else navigator.clipboard.writeText(t).then(()=>toast("Copiato: incollalo dove vuoi")).catch(()=>{});return}
 if(k==="ok"){const R=remList();SE.L.forEach(r=>{const x=R.find(y=>y.vid===r.p[3]&&y.at===r.at);if(x)x.auto=SE.auto;else R.push({vid:r.p[3],at:r.at,t:r.p[1],ch:r.ch,auto:SE.auto})});remSave(R);
  const push=SE.L.map(r=>remPush(R.find(y=>y.vid===r.p[3]&&y.at===r.at))).some(Boolean);if(!push)try{if("Notification"in window&&Notification.permission==="default")Notification.requestPermission()}catch(x){}
  SE.msg=push?"Ti avvisiamo 5 minuti prima di ogni programma.":"Ti avviso 5 minuti prima, se JH TV è aperta nel browser.";try{hxSync()}catch(x){}renderPal();seDraw();return}
 if(k==="auto")SE.auto=!SE.auto;
 else if(k==="k"){const i=+v;SE.k[i]=(SE.k[i]||0)+1;SE.k.length=i+1;seFai(i)}
 else{if(k==="dd"){SE.dd=+v;const O=seOre();if(!O.length)SE.dd=1;if(!seOre().includes(SE.h))SE.h=seOre()[0]}else if(k==="h")SE.h=+v;else SE.gen=v;SE.k=[];seFai()}
 seDraw()}
function gExtras(){try{gNow()}catch(e){}try{gPrime()}catch(e){}try{gMine()}catch(e){}
 try{const n=new Date();document.getElementById("gclk").textContent=hhmm(n.getHours()*60+n.getMinutes());document.getElementById("gjump").hidden=selDay!==0;
  const sub=document.getElementById("gsub");["gnow","gnowh"].forEach(k=>{document.getElementById(k).hidden=selDay!==0});if(sub)sub.textContent=selDay===0?"Cosa c'è oggi sui "+CHORD.length+" canali di JH TV.":"Palinsesto di "+(selDay===1?"domani":GGL[new Date(Date.now()+selDay*864e5).getDay()].toLowerCase())+": gli orari possono variare."}catch(e){}}
const _rpG=renderPal;renderPal=function(){_rpG.apply(this,arguments);gExtras()};
(()=>{const sec=document.getElementById("jhtv");
 sec.addEventListener("click",e=>{
  if(e.target.closest("[data-serata]")){seOpen(Math.min(selDay,1));return}
  const gv=e.target.closest("#gview [data-gv]");if(gv){gvSet(gv.dataset.gv);return}
  const d=e.target.closest("[data-gnd]");if(d){epgDetail(d.dataset.gnd,0,+d.dataset.gnj);return}
  const w=e.target.closest("[data-gnw]");if(w){phGoLive(w.dataset.gnw);return}
  const pd=e.target.closest("[data-gpd]");if(pd){epgDetail(pd.dataset.gpd,selDay,+pd.dataset.gpj);return}
  const pr=e.target.closest("[data-gprem]");if(pr){const[ch,j,at]=pr.dataset.gprem.split("|");let L=[];try{L=epgList(ch,selDay)}catch(err){}const p=L[+j];if(!p)return;const on=remToggle({vid:p[3]||p[1],at:+at,t:p[1],ch});pr.classList.toggle("on",on);pr.setAttribute("aria-pressed",on);try{hxSync()}catch(err){}renderPal();return}
  if(e.target.closest("[data-gics]")){const L=remList().filter(r=>r.at>Date.now());icsSave(icsFile(L.map(r=>{const it=odFind(r.vid)||(LIB||[]).find(x=>x.vid===r.vid)||{};return icsEvent([0,r.t||"Programma",it.sub||"",r.vid,"",0,it.dur||0],r.at,CHS[r.ch]?r.ch:"jhtv")})),"I miei programmi su JH TV");return}
  const mx=e.target.closest("[data-gmx]");if(mx){const[v,at]=mx.dataset.gmx.split("|");remSave(remList().filter(r=>!(String(r.vid)===v&&String(r.at)===at)));toast("Promemoria tolto");try{hxSync()}catch(err){}renderPal();return}
  if(e.target.closest("#gjump")){if(GV==="grid"){document.getElementById("egoto").click();return}const on=document.querySelector("#sl li.on")||[...document.querySelectorAll("#sl li[data-j]:not(.past)")][0];if(on){on.scrollIntoView({behavior:"smooth",block:"center"});on.classList.add("flash");setTimeout(()=>on.classList.remove("flash"),1700)}}
 });
 gvSet(GV);gExtras();setInterval(()=>{if(curPage==="jhtv"||!curPage)gExtras()},30000)})();
