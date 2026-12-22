// ================= JH ORIGINALS =================
const ORIGINALS=[
 {key:"dentro la creatività",name:"Dentro la creatività",desc:"Le persone e le storie dietro le idee. Ideato e condotto da Julian Haramis.",promo:"orig_dentro_la_creativita"},
 {key:"captain sicilia",name:"Captain Sicilia",desc:"La serie animata del JH Superheroverse: a Palermo nasce un eroe.",promo:"orig_captain_sicilia"},
 {key:"officina mente",name:"Officina Mente",desc:"Il format sul lavoro e sulle idee che diventano mestiere. Creiamo lavoro.",promo:"orig_officina_mente"},
 {key:"cos'è l'amore",name:"Cos'è l'amore?",desc:"Le risposte delle persone alla domanda più semplice e più difficile.",promo:"orig_cose_lamore"},
 {key:"il vespro",name:"Il Vespro",desc:"Attualità, territorio, cultura e storie delle persone di Palermo.",promo:"orig_il_vespro"}];
let ORIG={};
const normT=t=>String(t).toLowerCase().replace(/[’`]/g,"'").replace(/^🎄\s*/,"");
function origData(){ORIG={};const extra=[];for(const it of (LIB||[])){if(it.tipo!=="originals"||/^(apex frame|rawffame)\b/i.test(it.title))continue;const t=normT(it.title);const f=ORIGINALS.find(o=>t.startsWith(o.key.replace(/\?/g,"")));
  const m=String(it.title).match(/(?:ep\.?|episodio|puntata)\s*(\d+)/i);const e=Object.assign({ep:m?+m[1]:0},it);
  if(f)(ORIG[f.key]=ORIG[f.key]||[]).push(e);else extra.push(e)}
 Object.values(ORIG).forEach(a=>a.sort((x,y)=>x.ep-y.ep));return extra}
const ogPub=it=>{const m=String(it.pub||"").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?new Date(+m[3],+m[2]-1,+m[1]).getTime():0};
const ogNew=it=>{const t=ogPub(it);return t&&Date.now()-t<14*864e5&&Date.now()>=t};
const ogShort=(it,o)=>{let t=String(it.title);if(o){const k=o.name.replace(/\?/g,"");t=t.replace(new RegExp("^"+k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\??\\s*[–—:·|-]*\\s*","i"),"")}return t||it.title};
const ogImg=(v,q)=>"https://i.ytimg.com/vi/"+esc(v)+"/"+(q||"mqdefault")+".jpg";
function ogEp(it,o,lab){const nw=ogNew(it);return`<button type="button" class="ogc" data-od="${esc(it.vid)}"><span class="th"><img loading="lazy" alt="" src="${ogImg(it.vid)}" onerror="this.remove()">${nw?`<span class="nw">NUOVO</span>`:""}<span class="du">${esc(odFmt(it.dur))}</span></span><b>${esc(ogShort(it,o))}</b><small>${esc(lab||(o?o.name:(it.sub||"JH STUDIOS")))}</small></button>`}
function ogAll(){const extra=origData();const out=[];ORIGINALS.forEach(o=>(ORIG[o.key]||[]).forEach(e=>out.push({it:e,o})));extra.forEach(e=>out.push({it:e,o:null}));let AX=[];try{AX=apxItems().concat(stItems(STUDI[1]))}catch(e){}return{items:out,AX,extra}}
function ogAir(){const box=document.getElementById("ogair");if(!box)return;const now=Date.now();const R=[];const seen=new Set();
 try{CHORD.forEach(ch=>{const d0=new Date();d0.setHours(12,0,0,0);const base=new Date(d0);base.setHours(0,0,0,0);let L=[];try{L=ch===CH?PAL:buildToday(null,ch)}catch(e){}L.forEach(p=>{if(isSpot(p)||!p[3])return;const it=odFind(p[3]);if(!it||it.tipo!=="originals")return;const at=base.getTime()+p[5]*60000;if(at<now-300000)return;const k=ch+p[3]+p[5];if(seen.has(k))return;seen.add(k);R.push({ch,p,at,it})})})}catch(e){}
 R.sort((a,b)=>a.at-b.at);if(!R.length){box.hidden=true;box.innerHTML="";return}
 box.hidden=false;box.innerHTML=`<div class="ogsh"><h3>In onda oggi su JH TV</h3><span>${R.length} ${R.length===1?"programmazione":"programmazioni"}</span></div><div class="ogair">${R.slice(0,8).map(r=>{const on=remHas(r.p[3],r.at);const live=r.at<=now;const hm=new Date(r.at);return`<div class="oga"><span class="ogt">${live?"<i></i>ORA":String(hm.getHours()).padStart(2,"0")+":"+String(hm.getMinutes()).padStart(2,"0")}</span><span class="ogx"><b>${esc(ogShort(r.it,ORIGINALS.find(o=>normT(r.it.title).startsWith(o.key.replace(/\?/g,"")))))}</b><small>${esc(CHS[r.ch]?CHS[r.ch].name:"JH TV")}${new Date(r.at).getDate()!==new Date().getDate()?" · domani":""}</small></span>${live?`<button type="button" class="ogbell go" data-ogwatch="${r.ch}" aria-label="Guarda ora">▶</button>`:`<button type="button" class="ogbell${on?" on":""}" data-ogrem="${esc(r.p[3])}|${r.at}|${esc(r.p[1])}|${r.ch}" aria-pressed="${on}" aria-label="${on?"Togli promemoria":"Ricordamelo"}">🔔</button>`}</div>`}).join("")}</div>`}
function renderOrig(){const {items,AX,extra}=ogAll();const g=document.getElementById("ogrid");
 // statistiche
 const nSer=ORIGINALS.filter(o=>(ORIG[o.key]||[]).length).length,nEp=items.length+AX.length,tot=items.reduce((a,x)=>a+(x.it.dur||0),0)+AX.reduce((a,x)=>a+(x.dur||0),0);
 document.getElementById("ogstats").innerHTML=`<div><b>${nSer+(AX.length?1:0)}</b><span>${nSer+(AX.length?1:0)===1?"serie":"serie e format"}</span></div><div><b>${nEp}</b><span>${nEp===1?"episodio":"episodi e corti"}</span></div><div><b>${tot>=3600?Math.round(tot/360)/10:Math.round(tot/60)}</b><span>${tot>=3600?"ore di video":"minuti di video"}</span></div><div><b>${ORIGINALS.filter(o=>!(ORIG[o.key]||[]).length).length}</b><span>in arrivo</span></div>`;
 // hero: l'ultimo episodio uscito
 const hh=document.getElementById("oghero");const cand=items.concat(AX.map(x=>({it:x,o:null,apx:1})));
 cand.sort((a,b)=>(ogPub(b.it)-ogPub(a.it))||((b.it.id||0)-(a.it.id||0)));const F=cand[0];
 if(F){const it=F.it,o=F.o;const sk=o?o.name:F.apx?(/^rawffame/i.test(it.title)?"RAWFFAME":"APEX FRAME"):"JH ORIGINALS";const my=myList().includes(it.vid);const eps=o?(ORIG[o.key]||[]):[];
  hh.innerHTML=`<img class="hbg" alt="" src="${ogImg(it.vid,"maxresdefault")}" onerror="this.src='${ogImg(it.vid,"hqdefault")}'"><div class="hsh"></div><div class="hin"><span class="hk">${ogNew(it)?"NUOVO · ":""}IN EVIDENZA</span><small class="hs">${esc(sk)}</small><h3>${esc(it.title)}</h3><p>${esc(it.plot||(o?o.desc:"Una produzione originale JH STUDIOS."))}</p><div class="hm"><span>${esc(odFmt(it.dur))}</span>${it.yr?`<span>${esc(it.yr)}</span>`:""}${eps.length>1?`<span>${eps.length} episodi</span>`:""}</div><div class="hb"><button type="button" class="ogb big" data-od="${esc(it.vid)}"><svg width="20" height="20" aria-hidden="true"><use href="#i-play"/></svg>Guarda ora</button><button type="button" class="ogb ghost" data-ogmy="${esc(it.vid)}" aria-pressed="${my}">${my?"✓ Nella tua lista":"＋ La mia lista"}</button>${o&&eps.length>1?`<button type="button" class="ogb ghost" data-orig="${esc(o.key)}">Tutti gli episodi</button>`:""}</div></div>`;hh.hidden=false}
 else{const o=ORIGINALS[0];hh.innerHTML=`<img class="hbg" alt="" src="${o.promo}.jpg" onerror="this.remove()"><div class="hsh"></div><div class="hin"><span class="hk">PROSSIMAMENTE</span><h3>Nuove produzioni originali in arrivo</h3><p>${ORIGINALS.length} format ideati e realizzati a Palermo da JH STUDIOS. Guarda i promo.</p><div class="hb"><button type="button" class="ogb big" data-orig="${esc(o.key)}"><svg width="20" height="20" aria-hidden="true"><use href="#i-play"/></svg>Guarda il promo</button></div></div>`;hh.hidden=false}
 // ultimi episodi
 const lw=document.getElementById("oglast");const last=cand.slice().filter(x=>!x.apx).slice(0,10);
 if(last.length>1){lw.hidden=false;lw.innerHTML=`<div class="ogsh"><h3>Ultimi episodi</h3><span>appena arrivati</span></div><div class="ogstrip">${last.map(x=>ogEp(x.it,x.o)).join("")}</div>`}else{lw.hidden=true;lw.innerHTML=""}
 // scaffali per serie
 let H="";
 const AP=AX.filter(x=>/^apex frame/i.test(x.title)),RW=AX.filter(x=>/^rawffame/i.test(x.title));
 if(AP.length)H+=`<section class="ogshelf" data-k="corti"><div class="ogsh"><div><h3>APEX FRAME</h3><p>Il cinema breve di APEX FRAME: cortometraggi in onda ogni sera su JH TV.</p></div><a class="ogall" href="#apexframe">Pagina dedicata ›</a></div><div class="ogstrip">${AP.slice().reverse().slice(0,10).map(x=>ogEp(x,null,"APEX FRAME · cortometraggio")).join("")}</div></section>`;
 H+=`<section class="ogshelf" data-k="film"><div class="ogsh"><div><h3>RAWFFAME</h3><p>Independent Film Production: il cinema indipendente di RAWFFAME su JH TV.</p></div><a class="ogall" href="#rawffame">Pagina dedicata ›</a></div>${RW.length?`<div class="ogstrip">${RW.slice().reverse().slice(0,10).map(x=>ogEp(x,null,"RAWFFAME · film")).join("")}</div>`:'<p class="ogsoon">I primi film arrivano presto.</p>'}</section>`;
 H+=ORIGINALS.map(o=>{const eps=ORIG[o.key]||[];if(eps.length){return`<section class="ogshelf" data-k="serie"><div class="ogsh"><div><h3>${esc(o.name)}</h3><p>${esc(o.desc)}</p></div><button type="button" class="ogall" data-orig="${esc(o.key)}">${eps.length===1?"1 episodio":eps.length+" episodi"} · Tutti ›</button></div><div class="ogstrip">${eps.slice(0,10).map(e=>ogEp(e,o,e.ep?"Episodio "+e.ep:o.name)).join("")}</div></section>`}
  return`<section class="ogshelf soon" data-k="soon"><button type="button" class="ogpromo" data-orig="${esc(o.key)}"><span class="th"><img loading="lazy" alt="" src="${o.promo}.jpg" onerror="this.remove()"><span class="bd">PROSSIMAMENTE</span><span class="pl">▶</span></span><span class="tx"><b>${esc(o.name)}</b><small>${esc(o.desc)}</small><em>Guarda il promo ›</em></span></button></section>`}).join("");
 if(extra.length)H+=`<section class="ogshelf" data-k="serie"><div class="ogsh"><div><h3>Altre produzioni</h3><p>Speciali, inchieste e reportage di JH STUDIOS.</p></div></div><div class="ogstrip">${extra.map(e=>ogEp(e,null,e.sub||"JH STUDIOS")).join("")}</div></section>`;
 g.innerHTML=H;ogAir();ogTab(document.getElementById("originals").dataset.f||"all")}
function ogTab(f){const sec=document.getElementById("originals");sec.dataset.f=f;document.querySelectorAll("#ogtabs [data-ogf]").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.ogf===f)));
 sec.querySelectorAll("[data-k]").forEach(e=>{e.classList.toggle("ogoff",f!=="all"&&!e.dataset.k.split(" ").includes(f))});
 const hero=document.getElementById("oghero");if(hero)hero.classList.toggle("ogoff",f==="soon"||f==="corti")}
(()=>{const sec=document.getElementById("originals");sec.addEventListener("click",e=>{
 const t=e.target.closest("[data-ogf]");if(t){ogTab(t.dataset.ogf);return}
 if(e.target.closest("#ogrid"))return;
 const d=e.target.closest("[data-od]");if(d){odOpen(d.dataset.od);return}
 const so=e.target.closest("[data-orig]");if(so){const o=ORIGINALS.find(x=>x.key===so.dataset.orig),eps=ORIG[o.key]||[];if(eps.length){SERIES["orig:"+o.key]={name:o.name,eps};odOpenSeries("orig:"+o.key)}else odOpenPromo(o);return}
 const my=e.target.closest("[data-ogmy]");if(my){const on=myToggle(my.dataset.ogmy);my.textContent=on?"✓ Nella tua lista":"＋ La mia lista";my.setAttribute("aria-pressed",on);toast(on?"Aggiunto a «La mia lista»":"Tolto dalla tua lista");return}
 const w=e.target.closest("[data-ogwatch]");if(w){phGoLive(w.dataset.ogwatch);return}
 const r=e.target.closest("[data-ogrem]");if(r){const[v,at,t,ch]=r.dataset.ogrem.split("|");const on=remToggle({vid:v,at:+at,t,ch});r.classList.toggle("on",on);r.setAttribute("aria-pressed",on);try{hxSync()}catch(err){}return}
 if(e.target.closest("#ogRand")){const {items,AX}=ogAll();const pool=items.map(x=>x.it).concat(AX);if(!pool.length){toast("I primi episodi arrivano presto");return}odOpen(pool[Math.floor(Math.random()*pool.length)].vid);return}
 if(e.target.closest("#ogShare")){const u=new URL("#originals",location.href).href;const txt="JH Originals su JH TV: le produzioni esclusive di JH STUDIOS.\n"+u;if(navigator.share)navigator.share({title:"JH Originals · JH TV",text:txt}).catch(()=>{});else navigator.clipboard.writeText(txt).then(()=>toast("Link copiato")).catch(()=>{})}});
 setInterval(()=>{if(curPage==="originals")ogAir()},60000)})();
document.getElementById("ogrid").addEventListener("click",e=>{const d=e.target.closest("[data-od]");if(d){odOpen(d.dataset.od);return}const b=e.target.closest("[data-orig]");if(!b)return;
 const o=ORIGINALS.find(x=>x.key===b.dataset.orig),eps=ORIG[o.key]||[];
 if(eps.length){SERIES["orig:"+o.key]={name:o.name,eps};odOpenSeries("orig:"+o.key);return}
 odOpenPromo(o)});
function odOpenPromo(o){odCur=null;odWasLive=playing&&(mode==="prog"||mode==="intro");try{player&&player.pauseVideo&&player.pauseVideo()}catch(e){}tv.querySelectorAll("video").forEach(v=>{try{v.pause()}catch(e){}});
 document.getElementById("oeps").hidden=true;document.getElementById("odt").textContent=o.name+" · Prossimamente";document.getElementById("ods").textContent="Una produzione originale JH STUDIOS";
 document.getElementById("odyt").href="https://www.youtube.com/@jh_play-p2g";document.getElementById("odp").outerHTML='<video id="odp" src="'+o.promo+'.mp4" autoplay playsinline style="position:absolute;top:0;left:0;width:100%;height:100%;background:#000"></video>';odUI.reset();odUI.attach(videoAdapter(document.getElementById("odp")));
 document.getElementById("odm").classList.add("on");document.body.style.overflow="hidden";setTimeout(()=>document.getElementById("odx").focus(),300)}
renderOrig();
// --- Replay: trasmissioni degli ultimi 7 giorni ---
let rpDay=0;
function rpItems(k){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-k);const now=new Date(),nm=now.getHours()*60+now.getMinutes();
 const seen=new Set();return buildToday(d).filter(p=>p[3]&&!/^Replica/.test(p[1])&&!(k===0&&p[5]>nm-2)&&!isSpot(p)&&odFind(p[3])).filter(p=>{if(seen.has(p[3]))return false;seen.add(p[3]);return true}).reverse()}
function renderRP(){const dd=document.getElementById("rpdays");dd.innerHTML=[0,1,2,3,4,5,6].map(k=>{const d=new Date();d.setDate(d.getDate()-k);
  return`<button role="tab" aria-selected="${k===rpDay}" class="${k===rpDay?"on":""}" data-rpd="${k}">${k===0?"Oggi":k===1?"Ieri":GGL[d.getDay()]+" "+d.getDate()}</button>`}).join("");
 let L=[];try{L=rpItems(rpDay)}catch(e){}
 document.getElementById("rplist").innerHTML=L.length?L.map(p=>`<button class="rpi" data-rpv="${esc(p[3])}" data-rpt="${esc(p[1])}" data-rps="${esc(p[2]||"")}"><span class="tm">${esc(p[0])}</span><span class="th"><img loading="lazy" src="https://i.ytimg.com/vi/${esc(p[3])}/mqdefault.jpg" alt=""></span><span><b>${esc(String(p[1]).replace(/^🎄\s*(Natale su JH TV · )?/,""))}</b><small>${esc(p[2]||"JH TV")}${p[6]?" · "+odFmt(p[6]):""}</small></span><span class="go">▶ Rivedi</span></button>`).join("")
  :'<div class="odempty glass">'+(rpDay===0?"Oggi non è ancora andato in onda nessun programma da rivedere.":"Nessuna trasmissione da rivedere per questo giorno.")+'</div>'}
document.querySelector(".odseg").addEventListener("click",e=>{const b=e.target.closest("[data-odv]");if(!b)return;odSetView(b.dataset.odv)});
if(location.hash==="#film")setTimeout(()=>{document.querySelector('[data-odv="fs"]').click()},600);
if(location.hash==="#replay")setTimeout(()=>{document.querySelector('[data-odv="rep"]').click()},600);
document.getElementById("rpdays").addEventListener("click",e=>{const b=e.target.closest("[data-rpd]");if(b){rpDay=+b.dataset.rpd;renderRP()}});
document.getElementById("rplist").addEventListener("click",e=>{const b=e.target.closest("[data-rpv]");if(b)odOpen(b.dataset.rpv,{title:b.dataset.rpt,sub:b.dataset.rps})});

// --- pannello Accessibilità ---
function setA11y(k,v){A11Y[k]=v;try{localStorage.setItem("jh_a11y",JSON.stringify(A11Y))}catch(e){}a11yApply();
 document.querySelectorAll('[data-a11y="'+k+'"]').forEach(b=>b.setAttribute("aria-checked",v));
 if(k==="cc"){if(player&&mode==="prog"){try{if(v){player.loadModule("captions");player.setOption("captions","track",{languageCode:"it"})}else player.unloadModule("captions")}catch(e){}
   const b=tv.querySelector("[data-cc]");if(b){b.classList.toggle("on",v);b.setAttribute("aria-pressed",v)}}
  try{toast(v?"Sottotitoli attivati (se il video li ha)":"Sottotitoli disattivati")}catch(e){}}
 if(k==="simple"&&v)showUI();}
document.querySelectorAll("[data-a11y]").forEach(b=>{b.setAttribute("aria-checked",!!A11Y[b.dataset.a11y]);b.addEventListener("click",()=>setA11y(b.dataset.a11y,!A11Y[b.dataset.a11y]))});
const a11yP=document.getElementById("a11yp");
document.getElementById("a11yb").addEventListener("click",()=>{a11yP.classList.add("on");setTimeout(()=>a11yP.querySelector(".sw").focus(),50)});
document.getElementById("a11yclose").addEventListener("click",()=>{a11yP.classList.remove("on");document.getElementById("a11yb").focus()});
a11yP.addEventListener("click",e=>{if(e.target===a11yP)a11yP.classList.remove("on")});

/* ===== Tema chiaro (come YouTube) / scuro / automatico ===== */
function themeGet(){try{return localStorage.getItem("jh_theme")||"light"}catch(e){return"light"}}
function themeApply(t){const d=t==="auto"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):t;const H=document.documentElement;H.classList.toggle("light",d==="light");H.dataset.jhtheme=t;
 const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=d==="light"?"#ffffff":"#0b0b0b";
 const i=document.getElementById("themei");if(i)i.textContent=d==="light"?"🌙":"☀️";const b=document.getElementById("themeb");if(b){b.setAttribute("aria-label",d==="light"?"Passa al tema scuro":"Passa al tema chiaro");b.title=b.getAttribute("aria-label")}
 document.querySelectorAll("[data-theme-set]").forEach(x=>{const on=x.dataset.themeSet===t;x.setAttribute("aria-checked",on);x.classList.toggle("on",on)})}
function themeSet(t){try{localStorage.setItem("jh_theme",t)}catch(e){}themeApply(t);try{toast(t==="light"?"Tema chiaro":t==="dark"?"Tema scuro":"Tema automatico, come il tuo dispositivo")}catch(e){}}
document.getElementById("themeb").addEventListener("click",()=>themeSet(document.documentElement.classList.contains("light")?"dark":"light"));
document.querySelectorAll("[data-theme-set]").forEach(b=>b.addEventListener("click",()=>themeSet(b.dataset.themeSet)));
try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{if(themeGet()==="auto")themeApply("auto")})}catch(e){}
themeApply(themeGet());
/* ===== Ricerca in alto, come YouTube: film, programmi, creator, canali e sezioni ===== */
(()=>{const f=document.getElementById("hsearch"),q=document.getElementById("hsq"),box=document.getElementById("hsres"),hdr=document.querySelector("header#top");let sel=-1,items=[];
 const N=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
 const PG=[["Diretta","#top","📺"],["Guida TV","#jhtv","🗓️"],["On Demand","#ondemand","▶"],["Originals","#originals","★"],["APEX FRAME","#apexframe","🎬"],["RAWFFAME","#rawffame","🎞️"],["JH NEWS, il quotidiano","./news.html","📰"],["Community","#community","💬"],["Chi siamo","#chisiamo","ℹ️"],["Lavora con noi","#lavora","💼"],["Pubblicità","#pubblicita","📣"]];
 function close(){box.hidden=true;q.setAttribute("aria-expanded","false");sel=-1}
 function go(i){const it=items[i];if(!it)return;close();q.blur();hdr.classList.remove("hs-on");
  if(it.k==="vid"){try{if(document.getElementById("odm").classList.contains("on"))odClose(1)}catch(e){}setTimeout(()=>{try{wpGo?wpGo(it.v):odOpen(it.v)}catch(e){odOpen(it.v)}},60)}
  else if(it.k==="ch")location.href=it.v;else if(it.k==="all"){location.hash="#ondemand";setTimeout(()=>{const o=document.getElementById("odq");o.value=it.v;renderOD();o.scrollIntoView({block:"center"})},120)}else if(/^\.\//.test(it.v))location.href=it.v;else location.hash=it.v}
 function render(){const t=N(q.value.trim());if(t.length<2){close();return}const W=t.split(/\s+/);const hit=s=>{const n=N(s);return W.every(w=>n.includes(w))};
  let V=[];try{V=odItems().filter(it=>hit(it.title+" "+it.sub+" "+wpCreator(it)+" "+(it.gen||""))).sort((a,b)=>(N(a.title).startsWith(t)?0:1)-(N(b.title).startsWith(t)?0:1)).slice(0,7)}catch(e){}
  const C=CHORD.filter(c=>hit(CHS[c].name+" "+CHS[c].sub));const P=PG.filter(p=>hit(p[0]));
  items=[...C.map(c=>({k:"ch",v:CHS[c].url,h:`<span class="hsi ch">${CHNUM[c]}</span><span><b>${esc(CHS[c].name)}</b><small>Canale ${CHNUM[c]} · ${esc(CHS[c].sub)}</small></span>`})),
   ...V.map(it=>({k:"vid",v:it.vid,h:`<img src="https://i.ytimg.com/vi/${esc(it.vid)}/default.jpg" alt="" loading="lazy"><span><b>${esc(String(it.title).replace(/^🎄\s*/,""))}</b><small>${esc(wpCreator(it))} · ${esc(odFmt(it.dur))}</small></span>`})),
   ...P.map(p=>({k:"pg",v:p[1],h:`<span class="hsi">${p[2]}</span><span><b>${esc(p[0])}</b><small>Sezione del sito</small></span>`})),
   {k:"all",v:q.value.trim(),h:`<span class="hsi">🔍</span><span><b>Cerca «${esc(q.value.trim())}» nell'On Demand</b><small>${V.length?"Tutti i risultati":"Nessun video trovato: prova un'altra parola"}</small></span>`}];
  sel=-1;box.innerHTML=items.map((it,i)=>`<button type="button" role="option" class="hsr" data-i="${i}" aria-selected="false">${it.h}</button>`).join("");box.hidden=false;q.setAttribute("aria-expanded","true")}
 const mark=()=>box.querySelectorAll(".hsr").forEach((b,i)=>{b.setAttribute("aria-selected",i===sel);if(i===sel)b.scrollIntoView({block:"nearest"})});
 q.addEventListener("input",render);q.addEventListener("focus",()=>{if(q.value.trim().length>1)render()});
 q.addEventListener("keydown",e=>{if(box.hidden)return;if(e.key==="ArrowDown"){e.preventDefault();sel=Math.min(items.length-1,sel+1);mark()}else if(e.key==="ArrowUp"){e.preventDefault();sel=Math.max(-1,sel-1);mark()}else if(e.key==="Escape"){close();hdr.classList.remove("hs-on")}});
 f.addEventListener("submit",e=>{e.preventDefault();if(!q.value.trim())return;if(box.hidden)render();go(sel>=0?sel:items.length-1)});
 box.addEventListener("click",e=>{const b=e.target.closest(".hsr");if(b)go(+b.dataset.i)});
 document.addEventListener("click",e=>{if(!f.contains(e.target)&&e.target.closest("#hsopen")==null){close();if(!q.value)hdr.classList.remove("hs-on")}});
 document.getElementById("hsopen").addEventListener("click",()=>{hdr.classList.add("hs-on");setTimeout(()=>q.focus(),30)});
 document.addEventListener("keydown",e=>{if(e.key==="/"&&!e.target.closest("input,textarea,select")){e.preventDefault();hdr.classList.add("hs-on");q.focus()}})})();
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&a11yP.classList.contains("on")){a11yP.classList.remove("on");document.getElementById("a11yb").focus()}
 if((e.key==="c"||e.key==="C")&&!/input|textarea|select/i.test((e.target.tagName||""))&&mode==="prog")setA11y("cc",!A11Y.cc)});
