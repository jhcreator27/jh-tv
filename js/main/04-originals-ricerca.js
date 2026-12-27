// ================= JH ORIGINALS =================
const ORIGINALS=[
 {key:"dentro la creatività",name:"Dentro la creatività",desc:"Le persone e le storie dietro le idee.",promo:"orig_dentro_la_creativita",q:"Qual è la cosa più creativa che hai fatto?",tag:"dentrolacreativita"},
 {key:"captain sicilia",name:"Captain Sicilia",desc:"La serie animata del JH Superheroverse: a Palermo nasce un eroe.",promo:"orig_captain_sicilia",q:"Che potere dovrebbe avere l'eroe di Palermo?",tag:"captainsicilia"},
 {key:"officina mente",name:"Officina Mente",desc:"Il format sul lavoro e sulle idee che diventano mestiere. Creiamo lavoro.",promo:"orig_officina_mente",q:"Quale lavoro vorresti inventare?",tag:"officinamente"},
 {key:"cos'è l'amore",name:"Cos'è l'amore?",desc:"Le risposte delle persone alla domanda più semplice e più difficile.",promo:"orig_cose_lamore",q:"Per te, cos'è l'amore?",tag:"coselamore"},
 {key:"il vespro",name:"Il Vespro",desc:"Attualità, territorio, cultura e storie delle persone di Palermo.",promo:"orig_il_vespro",q:"Quale storia di Palermo vorresti sentire?",tag:"ilvespro"}];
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
const ogKind=it=>String(it.sub||"").split(" · ")[0]||"Una produzione originale"; // genere scritto nel foglio: «Documentario …», «Cortometraggio …»
const ogPct=v=>{const x=odProg()[v];return x&&x.d?Math.min(100,Math.round(x.t/x.d*100)):0};
function ogEp(it,o,lab){const nw=ogNew(it),pc=ogPct(it.vid);return`<button type="button" class="ogc" data-od="${esc(it.vid)}"><span class="th"><img loading="lazy" alt="" src="${ogImg(it.vid)}" onerror="this.remove()">${nw?`<span class="nw">NUOVO</span>`:""}<span class="du">${esc(odFmt(it.dur))}</span>${pc?`<i class="pg" style="width:${pc}%"></i>`:""}</span><b>${esc(ogShort(it,o))}</b><small>${esc(lab||(o?o.name:ogKind(it)))}</small></button>`}
function ogAll(){const extra=origData();const out=[];ORIGINALS.forEach(o=>(ORIG[o.key]||[]).forEach(e=>out.push({it:e,o})));extra.forEach(e=>out.push({it:e,o:null}));let AX=[];try{AX=apxItems().concat(stItems(STUDI[1]))}catch(e){}return{items:out,AX,extra}}
const ogO=it=>ORIGINALS.find(o=>normT(it.title).startsWith(o.key.replace(/\?/g,"")));
const ogName=it=>{const S=STUDI.find(x=>x.re.test(it.title));return S?stT(S,it.title):ogShort(it,ogO(it))};
const ogDay=r=>{const d=new Date(r.at);return r.dd===0?"Oggi":r.dd===1?"Domani":GGL[d.getDay()]+" "+d.getDate()};
const ogHM=at=>{const d=new Date(at);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
/* passaggi in TV dei prossimi 7 giorni, su tutti i canali (stesso indice della ricerca nella Guida) */
function ogAirs(){const now=Date.now();try{return esIndex().filter(r=>{if(r.atE<=now||!r.p[3])return false;const it=odFind(r.p[3]);return it&&it.tipo==="originals"}).sort((a,b)=>a.at-b.at)}catch(e){return[]}}
const ogBell=r=>{const on=remHas(r.p[3],r.at);return`<button type="button" class="ogbell${on?" on":""}" data-ogrem="${esc(r.p[3])}|${r.at}|${esc(r.p[1])}|${r.ch}" aria-pressed="${on}" aria-label="Promemoria: ${esc(ogName(odFind(r.p[3])))}, ${ogDay(r)} alle ${ogHM(r.at)}">🔔</button>`};
function ogAir(){const box=document.getElementById("ogair"),seen=new Set(),R=ogAirs().filter(r=>!seen.has(r.p[3])&&seen.add(r.p[3])),now=Date.now();/* solo il prossimo passaggio di ogni titolo */box.hidden=!R.length;
 box.innerHTML=R.length?`<div class="ogsh"><h3>Quando li vedi in TV</h3><a class="ogall" href="#jhtv">Guida TV ›</a></div><div class="ogair">${R.slice(0,6).map(r=>{const live=r.at<=now;return`<div class="oga"><span class="ogt">${live?"<small>In onda</small>ORA":`<small>${ogDay(r)}</small>${ogHM(r.at)}`}</span><span class="ogx"><b>${esc(ogName(odFind(r.p[3])))}</b><small>${esc(CHS[r.ch].name)}</small></span>${live?`<button type="button" class="ogbell go" data-ogwatch="${r.ch}" aria-label="Guarda ora in diretta">▶</button>`:ogBell(r)}</div>`}).join("")}</div>`:""}
/* «Avvisami»: format in arrivo che la persona vuole seguire (solo su questo dispositivo) */
const ogW=()=>{try{return JSON.parse(localStorage.getItem("jh_ogw")||"[]")}catch(e){return[]}};
const ogWTx=on=>`<svg width="18" height="18" aria-hidden="true"><use href="#i-bell${on?"on":""}"/></svg>${on?"Ti avvisiamo":"Avvisami"}`;
const ogWSave=L=>{try{localStorage.setItem("jh_ogw",JSON.stringify(L))}catch(e){}};
let ogTold=false;
function ogOut(){const L=ORIGINALS.filter(o=>ogW().includes(o.key)&&(ORIG[o.key]||[]).length),box=document.getElementById("ogout");
 box.innerHTML=L.map(o=>`<div class="ogoutc"><span><b>È uscito «${esc(o.name)}»</b><small>Ci avevi chiesto di avvisarti.</small></span><button type="button" class="ogb" data-orig="${esc(o.key)}">Guarda</button><button type="button" class="ogbell" data-ogwx="${esc(o.key)}" aria-label="Chiudi l'avviso">×</button></div>`).join("");
 if(L.length&&!ogTold&&curPage!=="originals"){ogTold=true;toast("È uscito «"+L[0].name+"»: lo trovi in JH Originals")}}
/* Apertura: il titolo che stavi guardando, altrimenti l'ultimo uscito; accanto, gli altri si aprono con un tocco */
const OGMAX=5;
const ogTutti=()=>{const {items,AX}=ogAll();return items.map(x=>x.it).concat(AX).sort((a,b)=>(ogPub(b)-ogPub(a))||((b.id||0)-(a.id||0)))};
function ogHero(){const C=ogTutti(),hh=document.getElementById("oghero");
 if(!C.length){const o=ORIGINALS[0];hh.innerHTML=`<img class="hbg" alt="" src="${o.promo}.jpg" onerror="this.remove()"><div class="hsh"></div><div class="hin"><span class="hk">PROSSIMAMENTE</span><h3>Nuove produzioni originali in arrivo</h3><p>${ORIGINALS.length} format ideati e realizzati a Palermo da JH STUDIOS. Guarda i promo.</p><div class="hb"><button type="button" class="ogb big" data-orig="${esc(o.key)}"><svg width="20" height="20" aria-hidden="true"><use href="#i-play"/></svg>Guarda il promo</button></div></div>`;return}
 const it=C.find(x=>pfOpen(odProg()[x.vid]))||C[0],resto=C.filter(x=>x!==it).slice(0,OGMAX-1),o=ogO(it),S=STUDI.find(x=>x.re.test(it.title)),eps=o?ORIG[o.key]||[]:[],my=myList().includes(it.vid),x=(z=>odSeenIt(z)?null:z)(odProg()[it.vid]),left=x&&x.d?Math.max(1,Math.round((x.d-x.t)/60)):0,air=ogAirs().find(r=>r.p[3]===it.vid),live=air&&air.at<=Date.now();
 hh.innerHTML=`<div class="ogmain"><img class="hbg" alt="" src="${ogImg(it.vid,"maxresdefault")}" onerror="this.onerror=null;this.src='${ogImg(it.vid,"hqdefault")}'"><div class="hsh"></div><div class="hin"><span class="hk">${ogNew(it)?"NUOVO · ":""}${esc(o?o.name:S?S.name:"JH STUDIOS")}</span><h3>${esc(ogName(it))}</h3><p>${esc(it.plot||(o?o.desc:ogKind(it)+"."))}</p>
 <div class="hm"><span>${esc(odFmt(it.dur))}</span>${it.yr?`<span>${esc(it.yr)}</span>`:""}${eps.length>1?`<span>${eps.length} episodi</span>`:""}${air?`<span class="tvn">${live?"In onda ora su ":"In TV "+ogDay(air).toLowerCase()+" alle "+ogHM(air.at)+" · "}${esc(CHS[air.ch].name)}</span>`:""}</div>
 <div class="hb"><button type="button" class="ogb big" data-od="${esc(it.vid)}"><svg width="20" height="20" aria-hidden="true"><use href="#i-play"/></svg>${left?"Riprendi · "+left+" min":"Guarda ora"}</button><button type="button" class="ogb ghost" data-ogmy="${esc(it.vid)}" aria-pressed="${my}">${my?"✓ Nella tua lista":"＋ La mia lista"}</button>${eps.length>1?`<button type="button" class="ogb ghost" data-orig="${esc(o.key)}">Tutti gli episodi</button>`:""}</div></div>
 </div>${resto.length?`<div class="ogaltri"><h3>Da vedere anche</h3>${resto.map(c=>{const pc=ogPct(c.vid);return`<button type="button" data-od="${esc(c.vid)}"><span class="th"><img alt="" src="${ogImg(c.vid)}" onerror="this.remove()">${pc?`<i class="pg" style="width:${pc}%"></i>`:""}</span><span><b>${esc(ogName(c))}</b><small>${esc([ogKind(c),odFmt(c.dur)].join(" · "))}</small></span></button>`}).join("")}<button type="button" class="ogb ghost" id="ogTutti"><svg width="18" height="18" aria-hidden="true"><use href="#i-play"/></svg>Guardali tutti di fila · ${esc(fmtDur(C.reduce((n,c)=>n+c.dur,0)))}</button></div>`:""}`}
/* ogni giorno apre un format diverso */
const ogSoon=()=>{const L=ORIGINALS.filter(o=>!(ORIG[o.key]||[]).length),k=L.length?Math.floor(Date.now()/864e5)%L.length:0;return L.slice(k).concat(L.slice(0,k))};
/* le ultime risposte alla domanda del format, dai post di JH Social con il suo hashtag */
function ogRisp(){document.querySelectorAll("#ogrid [data-ogri]").forEach(el=>{const o=ORIGINALS.find(x=>x.tag===el.dataset.ogri),L=SPOSTS.filter(p=>p.tags.includes(o.tag)).map(p=>({n:p.nome,id:p.soc,t:String(p.msg).replace(o.q,"").replace(/#[\p{L}\p{N}_]+/gu,"").trim()})).filter(p=>p.t).slice(0,2);
 el.innerHTML=L.map(p=>`<a href="./social.html#p/${esc(p.id)}"><b>${esc(p.n)}</b> ${esc(p.t.slice(0,110))}</a>`).join("")+(L.length?`<a class="ogall" href="./social.html#tag/${o.tag}">Tutte le risposte ›</a>`:"")})}
addEventListener("jh-soc",ogRisp);
function renderOrig(){const {items,AX,extra}=ogAll(),A=stItems(STUDI[0]),R=stItems(STUDI[1]),soon=ogSoon(),W=ogW(),tanti=items.length+AX.length>OGMAX;/* pochi titoli: sono già tutti in apertura */
 const strip=h=>`<div class="ogstrip">${h}</div>`,n=(k,one,many)=>k===1?"1 "+one:k+" "+many;let H="";
 if(tanti&&items.length>1){const L=items.slice().sort((a,b)=>(ogPub(b.it)-ogPub(a.it))||((b.it.id||0)-(a.it.id||0))).slice(0,10);H+=`<section class="ogshelf" data-k="serie"><div class="ogsh"><h3>Ultimi episodi</h3></div>${strip(L.map(x=>ogEp(x.it,x.o)).join(""))}</section>`}
 if(tanti)H+=ORIGINALS.filter(o=>(ORIG[o.key]||[]).length).map(o=>{const eps=ORIG[o.key];return`<section class="ogshelf" data-k="serie"><div class="ogsh"><div><h3>${esc(o.name)}</h3><p>${esc(o.desc)}</p></div><button type="button" class="ogall" data-orig="${esc(o.key)}">${n(eps.length,"episodio","episodi")} ›</button></div>${strip(eps.slice(0,10).map(e=>ogEp(e,o,e.ep?"Episodio "+e.ep:o.name)).join(""))}</section>`}).join("");
 if(tanti&&extra.length)H+=`<section class="ogshelf" data-k="serie"><div class="ogsh"><div><h3>Speciali di JH STUDIOS</h3><p>Inchieste e reportage.</p></div></div>${strip(extra.map(e=>ogEp(e,null)).join(""))}</section>`;
 [[STUDI[0],A,"apex"],[STUDI[1],R,"raw"]].forEach(([S,L,k])=>{if(tanti&&L.length)H+=`<section class="ogshelf" data-k="${k}"><div class="ogsh"><h3>${S.name}</h3><a class="ogall" href="#${S.id}">Tutti i titoli ›</a></div>${strip(L.slice().reverse().slice(0,10).map(x=>ogEp(x,null).replace(`<b>${esc(x.title)}</b>`,`<b>${esc(stT(S,x.title))}</b>`)).join(""))}</section>`});
 if(soon.length)H+=`<section class="ogshelf" data-k="soon"><div class="ogsh"><div><h3>I prossimi format</h3><p>Ogni format parte da una domanda. Rispondi adesso su JH Social, prima che esca la prima puntata.</p></div></div><div class="ogsoong">${soon.map(o=>{const on=W.includes(o.key);return`<article class="ogsc"><button type="button" class="th" data-orig="${esc(o.key)}" aria-label="Guarda il promo di ${esc(o.name)}, 10 secondi"><img loading="lazy" alt="" src="${o.promo}.jpg" onerror="this.remove()"><span class="pl" aria-hidden="true"><svg width="14" height="14"><use href="#i-play"/></svg>Promo · 10 s</span></button><div><h4>${esc(o.name)}</h4><p>${esc(o.desc)}</p><strong>${esc(o.q)}</strong><div class="ogri" data-ogri="${o.tag}"></div><span class="ogsb"><a class="ogb" href="./social.html?testo=${encodeURIComponent(o.q+"\n\n\n#"+o.tag)}">Rispondi</a><button type="button" class="ogb ghost" data-ogw="${esc(o.key)}" aria-pressed="${on}">${ogWTx(on)}</button></span></div></article>`}).join("")}</div></section>`;
 const nJ=items.length;
 H=`<section class="ogshelf" data-k="case"><div class="ogsh"><h3>Le case di produzione</h3></div><div class="ogcase"><a class="ogcasa jhoffcasa" href="#jhtv-ufficiale"><img src="logo-bug.png" alt="" width="480" height="480"><strong>JH TV</strong><small>Pagina ufficiale · JH STUDIOS</small></a><a class="ogcasa" href="#apexframe"><img src="apexframe-logo-white.png" width="1056" height="288" alt="APEX FRAME" loading="lazy"><small>${A.length?n(A.length,"titolo","titoli"):"In arrivo"}</small></a><a class="ogcasa" href="#rawffame"><img src="rawffame-logo-white.webp" width="1100" height="205" alt="RAWFFAME" loading="lazy"><small>${R.length?n(R.length,"film","film"):"Primi film in arrivo"}</small></a></div></section>`+H;
 document.getElementById("ogrid").innerHTML=H;ogRisp();
 // filtri: solo quelli che hanno qualcosa dentro
 const T=!tanti?[["all","Tutto"]]:[["all","Tutto"],nJ&&["serie","JH STUDIOS"],A.length&&["apex","APEX FRAME"],R.length&&["raw","RAWFFAME"],soon.length&&["soon","Prossimamente"]].filter(Boolean),tb=document.getElementById("ogtabs");
 tb.hidden=!tanti||T.length<3;tb.innerHTML=T.map(([k,t])=>`<button type="button" data-ogf="${k}">${t}</button>`).join("");
 ogHero();ogAir();ogOut();renderOfficial();const f=document.getElementById("originals").dataset.f;ogTab(T.some(t=>t[0]===f)?f:"all")}
function ogTab(f){const sec=document.getElementById("originals");sec.dataset.f=f;document.querySelectorAll("#ogtabs [data-ogf]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.ogf===f)));
 sec.querySelectorAll("[data-k]").forEach(e=>e.classList.toggle("ogoff",f!=="all"&&e.dataset.k!==f))}
(()=>{const sec=document.getElementById("originals");sec.addEventListener("click",e=>{
 const t=e.target.closest("[data-ogf]");if(t){ogTab(t.dataset.ogf);if(t.closest(".ogcase"))document.getElementById("ogtabs").scrollIntoView({block:"start"});return}
 const wb=e.target.closest("[data-ogw]");if(wb){const k=wb.dataset.ogw,L=ogW(),on=!L.includes(k);ogWSave(on?L.concat(k):L.filter(x=>x!==k));wb.setAttribute("aria-pressed",on);wb.innerHTML=ogWTx(on);toast(on?"Te lo diciamo qui su JH TV quando esce":"Avviso tolto");return}
 const wx=e.target.closest("[data-ogwx]");if(wx){ogWSave(ogW().filter(x=>x!==wx.dataset.ogwx));ogOut();return}
 const d=e.target.closest("[data-od]");if(d){odOpen(d.dataset.od);return}
 const so=e.target.closest("[data-orig]");if(so){const o=ORIGINALS.find(x=>x.key===so.dataset.orig),eps=ORIG[o.key]||[];if(so.closest("#ogout")){ogWSave(ogW().filter(x=>x!==o.key));ogOut()}if(eps.length){SERIES["orig:"+o.key]={name:o.name,eps};odOpenSeries("orig:"+o.key)}else odOpenPromo(o);return}
 const my=e.target.closest("[data-ogmy]");if(my){const on=myToggle(my.dataset.ogmy);my.textContent=on?"✓ Nella tua lista":"＋ La mia lista";my.setAttribute("aria-pressed",on);toast(on?"Aggiunto a «La mia lista»":"Tolto dalla tua lista");return}
 const w=e.target.closest("[data-ogwatch]");if(w){phGoLive(w.dataset.ogwatch);return}
 const r=e.target.closest("[data-ogrem]");if(r){const[v,at,t,ch]=r.dataset.ogrem.split("|");const on=remToggle({vid:v,at:+at,t,ch});r.classList.toggle("on",on);r.setAttribute("aria-pressed",on);try{hxSync()}catch(err){}return}
 if(e.target.closest("#ogTutti")){SERIES["orig:tutti"]={name:"JH Originals",lab:"Video",eps:ogTutti().map((x,i)=>Object.assign({},x,{ep:i+1}))};odOpenSeries("orig:tutti");return}
 if(e.target.closest("#ogShare")){const u=new URL("#originals",location.href).href;const txt="JH Originals su JH TV: le produzioni esclusive di JH STUDIOS.\n"+u;if(navigator.share)navigator.share({title:"JH Originals · JH TV",text:txt}).catch(()=>{});else navigator.clipboard.writeText(txt).then(()=>toast("Link copiato")).catch(()=>{})}});
 // tornando sulla pagina si aggiornano «Riprendi», barre e passaggi in TV
 addEventListener("hashchange",()=>{if(location.hash==="#originals")setTimeout(renderOrig,0)});
 setInterval(()=>{if(curPage==="originals")ogAir()},60000)})();
function odOpenPromo(o){odCur=null;odWasLive=playing&&(mode==="prog"||mode==="intro");try{player&&player.pauseVideo&&player.pauseVideo()}catch(e){}tv.querySelectorAll("video").forEach(v=>{try{v.pause()}catch(e){}});
 document.getElementById("oeps").hidden=true;document.getElementById("odt").textContent=o.name+" · Prossimamente";document.getElementById("ods").textContent="Una produzione originale JH STUDIOS";
 document.getElementById("odyt").href="https://www.youtube.com/@jh_play-p2g";document.getElementById("odp").outerHTML='<video id="odp" src="'+o.promo+'.mp4" autoplay playsinline style="position:absolute;top:0;left:0;width:100%;height:100%;background:#000"></video>';odUI.reset();odUI.attach(videoAdapter(document.getElementById("odp")));
 document.getElementById("odm").classList.add("on");document.body.style.overflow="hidden";setTimeout(()=>document.getElementById("odx").focus(),300)}
/* Profilo ufficiale della piattaforma: solo produzioni attribuite a JH STUDIOS/JH TV, mai altri studi. */
function officialOwn(it){
 if(!it||!it.on||!it.vid||it.tipo!=="originals"||/^(apex frame|rawffame)\b/i.test(it.title)||it.src==="creator")return false;
 const cr=String(it.cr||"").trim();
 return cr?/^(?:jh studios|jh tv|jhtv)$/i.test(cr):!!ogO(it);
}
function officialFollowPaint(){const b=document.getElementById("jhofffol");if(!b)return;let on=false;try{on=!!JSON.parse(localStorage.getItem("jh_follow")||"{}")["studio:jhtv-ufficiale"]}catch(e){}b.setAttribute("aria-pressed",on);b.textContent=on?"✓ Segui già":"Segui"}
function renderOfficial(){
 const sec=document.getElementById("jhtv-ufficiale");if(!sec)return;officialFollowPaint();
 const L=(LIB||[]).filter(officialOwn),own=L.slice().sort((a,b)=>ogPub(b)-ogPub(a));
 sec.querySelector("#jhofflibrary").innerHTML=own.length?'<h3 class="apxh3">Le nostre produzioni</h3><div class="apxgrid">'+own.map(it=>`<button type="button" class="apxc" data-jhoffod="${esc(it.vid)}"><span class="th"><img loading="lazy" src="${ogImg(it.vid)}" alt=""><em>${esc(it.dur<60?Math.round(it.dur)+" sec":odFmt(it.dur))}</em></span><b>${esc(it.title)}</b><small>${esc(stSub(it))}</small></button>`).join("")+'</div>':"";
 sec.querySelector("#jhoffformats").innerHTML=ORIGINALS.map(o=>{const eps=L.filter(it=>ogO(it)===o);return `<button type="button" class="apxc" data-jhoffformat="${esc(o.key)}"><span class="th"><img loading="lazy" src="${o.promo}.jpg" alt=""><em>${eps.length?eps.length+" episodi":"Promo"}</em></span><b>${esc(o.name)}</b><small>${esc(o.desc)}</small></button>`}).join("");
}
(()=>{const sec=document.getElementById("jhtv-ufficiale");if(!sec)return;
 sec.addEventListener("click",e=>{
  if(e.target.closest("#jhoffplay")){const v=document.getElementById("jhoffspot");v.play().catch(()=>toast("Premi play sul video"));return}
  if(e.target.closest("#jhofffol")){let F={};try{F=JSON.parse(localStorage.getItem("jh_follow")||"{}")||{}}catch(x){}const k="studio:jhtv-ufficiale";if(F[k])delete F[k];else F[k]="JH TV";try{localStorage.setItem("jh_follow",JSON.stringify(F))}catch(x){}officialFollowPaint();return}
  if(e.target.closest("#jhoffshare")){const u="https://jhtv.eu/#jhtv-ufficiale";if(navigator.share)navigator.share({title:"JH TV · Pagina ufficiale",url:u}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>toast("Link copiato")).catch(()=>{});return}
  const od=e.target.closest("[data-jhoffod]");if(od){document.getElementById("jhoffspot").pause();odOpen(od.dataset.jhoffod);return}
  const x=e.target.closest("[data-jhoffformat]");if(x){const o=ORIGINALS.find(o=>o.key===x.dataset.jhoffformat);if(!o)return;document.getElementById("jhoffspot").pause();const eps=(LIB||[]).filter(it=>officialOwn(it)&&ogO(it)===o).map(it=>Object.assign({ep:+(it.title.match(/(?:ep\.?|episodio|puntata)\s*(\d+)/i)?.[1]||0)},it)).sort((a,b)=>a.ep-b.ep);if(eps.length){SERIES["official:"+o.key]={name:o.name,eps};odOpenSeries("official:"+o.key)}else odOpenPromo(o)}
 });
})();
addEventListener("hashchange",()=>{if(location.hash==="#jhtv-ufficiale")renderOfficial()});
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
if(location.hash==="#film")setTimeout(()=>{document.querySelector('[data-odv="cat"]').click()},600);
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
function themeApply(t){const d=jhTemi.attuale()?"dark":t==="auto"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):t;const H=document.documentElement;H.classList.toggle("light",d==="light");H.dataset.jhtheme=t;
 const m=document.querySelector('meta[name="theme-color"]');if(m)m.content=d==="light"?"#ffffff":"#0b0b0b";
 const i=document.getElementById("themei");if(i)i.textContent=d==="light"?"🌙":"☀️";const b=document.getElementById("themeb");if(b){b.setAttribute("aria-label",d==="light"?"Passa al tema scuro":"Passa al tema chiaro");b.title=b.getAttribute("aria-label")}
 document.querySelectorAll("[data-theme-set]").forEach(x=>{const on=x.dataset.themeSet===t;x.setAttribute("aria-checked",on);x.classList.toggle("on",on)})}
function themeSet(t){jhTemi.scegli("");try{localStorage.setItem("jh_theme",t)}catch(e){}themeApply(t);try{toast(t==="light"?"Tema chiaro":t==="dark"?"Tema scuro":"Tema automatico, come il tuo dispositivo")}catch(e){}}
document.getElementById("themeb").addEventListener("click",()=>themeSet(document.documentElement.classList.contains("light")?"dark":"light"));
document.querySelectorAll("[data-theme-set]").forEach(b=>b.addEventListener("click",()=>themeSet(b.dataset.themeSet)));
try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{if(themeGet()==="auto")themeApply("auto")})}catch(e){}
themeApply(themeGet());
/* ===== Ricerca in alto, come YouTube: film, programmi, creator, canali e sezioni ===== */
(()=>{const f=document.getElementById("hsearch"),q=document.getElementById("hsq"),box=document.getElementById("hsres"),hdr=document.querySelector("header#top");let sel=-1,items=[];
 const N=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
 const PG=[["Diretta","#top","📺"],["Guida TV","#jhtv","🗓️"],["On Demand","#ondemand","▶"],["Originals","#originals","★"],["JH TV ufficiale","#jhtv-ufficiale","📺"],["APEX FRAME","#apexframe","🎬"],["RAWFFAME","#rawffame","🎞️"],["JH NEWS, il quotidiano","./news.html","📰"],["JH Associazioni","#associazioni","🤝"],["Community","#community","💬"],["Chi siamo","#chisiamo","ℹ️"],["Contatti","#contatti","✉️"],["Lavora con noi","#lavora","💼"],["Pubblicità","#pubblicita","📣"]];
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
