/* ===== HOME stile Pluto TV (14/12/2026): carosello di locandine, sezioni orizzontali, tutto letto da palinsesto e catalogo reali ===== */
const PH={sig:"",live:"",act:-1,bgOn:0};
const phT=t=>String(t||"").replace(/^(🎄|✝)\s*/,"");
const phYear=it=>{if(it.yr&&/\d{4}/.test(it.yr))return it.yr.match(/\d{4}/)[0];const m=String(it.title||"").match(/\((1[89]\d\d|20\d\d)\)/);return m?m[1]:""};
const phGen=it=>(it.cats||[])[0]||odLabel(odCatOf(it));
const phDur=s=>{const m=Math.round((s||0)/60);return!m?"":m>=60?Math.floor(m/60)+" h"+(m%60?" "+m%60+" min":""):m+" min"};
/* locandine: si parte dalla qualità più alta disponibile e si scende se YouTube non la ha (caricamento progressivo, solo copertine ufficiali dei video) */
const PHQ=["maxresdefault","sddefault","hqdefault"];
function phFix(img,err){const q=+(img.dataset.q||0);if(!err&&img.naturalWidth>120){img.classList.add("phok");return}if(q+1<PHQ.length){img.dataset.q=q+1;img.src=`https://i.ytimg.com/vi/${img.dataset.v}/${PHQ[q+1]}.jpg`}else img.classList.add("phok")}
const phImg=(v,hi,cls)=>v?risp()?`<img class="${cls||""}" alt="" loading="lazy" decoding="async" data-v="${esc(v)}" data-q="2" src="https://i.ytimg.com/vi/${esc(v)}/mqdefault.jpg" onload="phFix(this)" onerror="phFix(this,1)">`:`<img class="${cls||""}" alt="" loading="lazy" decoding="async" data-v="${esc(v)}" data-q="${hi?0:2}" src="https://i.ytimg.com/vi/${esc(v)}/${hi?PHQ[0]:PHQ[2]}.jpg" onload="phFix(this)" onerror="phFix(this,1)">`:"";
const phOD=()=>{const xm=isXmasDay(new Date());return odItems().filter(it=>it.vid&&!(odCatOf(it)==="natale"&&!xm)&&!(it.tipo==="pasqua"&&!isEasterDay(new Date())))};
/* quello che va in onda adesso su ogni canale */
function phLive(){const n=new Date(),m=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;return[CH].concat(CHORD.filter(c=>c!==CH)).map(c=>{const r=oaChNow(c);if(!r)return null;const q=r.q;const it=q[3]?(odFind(q[3])||(LIB||[]).find(x=>x.vid===q[3])||{}):{};
 return{kind:"live",ch:c,vid:q[3],title:phT(q[1]),sub:q[2]||"",it,soon:r.soon,pct:r.pct,start:((q[5]%1440)+1440)%1440,end:((Math.round(r.end)%1440)+1440)%1440,rem:Math.max(0,Math.round(r.end-m)),live:!!q[7]}}).filter(Boolean)}
function phHeroItems(){const A=phLive().filter(x=>x.vid||x.ch===CH),oth=A.filter(x=>x.ch!==CH&&!x.soon&&x.it.tipo!=="adulti").sort((a,b)=>a.pct-b.pct)[0];
 const L=A.filter(x=>x.ch===CH||x===oth);const seen=new Set(L.map(x=>x.vid).filter(Boolean));const out=L.slice();
 const pool=phOD().filter(it=>!seen.has(it.vid)&&!serKey(it));const add=f=>{for(const it of pool){if(out.length>=7)return;if(seen.has(it.vid)||!f(it))continue;seen.add(it.vid);out.push({kind:"od",vid:it.vid,title:phT(it.title),sub:it.sub,it})}};
 add(it=>it.ev);add(it=>it.tipo==="originals"&&it.dur>=600);const byNew=pool.slice().sort((a,b)=>pubDn(b)-pubDn(a));for(const it of byNew){if(out.length>=7)break;if(seen.has(it.vid)||it.dur<1500||it.tipo==="adulti")continue;seen.add(it.vid);out.push({kind:"od",vid:it.vid,title:phT(it.title),sub:it.sub,it})}
 return out}
function phMeta(x){const it=x.it||{},yr=phYear(it.title?it:{title:x.title}),g=it.cats?phGen(it):(x.kind==="live"?CHS[x.ch].name:"");
 const t=x.kind==="live"?(x.soon?"alle "+hhmm(x.start):x.live?"in diretta":x.rem+" min rimasti"):phDur(it.dur);
 return[g&&`<span>${esc(g)}</span>`,it.tipo==="adulti"?'<span class="vm" title="Vietato ai minori di 14 anni">VM 14</span>':"",t&&`<span>${esc(t)}</span>`,yr&&`<span>${yr}</span>`].filter(Boolean).join("")}
function phHero(){const box=document.getElementById("phHero");if(!box)return;const L=phHeroItems();if(!L.length)return;
 const key=L.map(x=>x.kind+x.vid+x.title+(x.soon?1:0)).join("|");
 if(key===PH.live){L.forEach((x,i)=>{const m=box.querySelector(`[data-i="${i}"] .phmeta`);if(m)m.innerHTML=phMeta(x);const b=box.querySelector(`[data-i="${i}"] .phbar i`);if(b)b.style.width=Math.round(x.pct||0)+"%"});return}
 PH.live=key;const sl=box.scrollLeft;PH.items=L;
 box.innerHTML=L.map((x,i)=>{const c=x.kind==="live"?x.ch:CH;const chip=x.kind==="live"?`<span class="phchip c-${x.ch}"><b>${CHNUM[x.ch]}</b>${esc(CHS[x.ch].name)}${x.soon?" · tra poco":x.pct<15&&x.vid?" · appena iniziato":" · ora in onda"}</span>`:x.it.tipo==="originals"?'<span class="phchip og">JH ORIGINALS</span>':pubDn(x.it)>=dnum(new Date())-7?'<span class="phchip nw">NUOVO</span>':"";
  const od=x.vid&&odFind(x.vid);
  return`<article class="phc" data-i="${i}" role="group" aria-roledescription="slide" aria-label="${i+1} di ${L.length}: ${esc(x.title)}">
  <div class="phpost${x.vid?"":" noimg c-"+c}">${phImg(x.vid,1)}</div>${chip}
  <div class="phinfo"><h2>${esc(x.title)}</h2><p class="phmeta">${phMeta(x)}</p>${x.it&&x.it.plot?`<p class="phplot">${esc(x.it.plot)}</p>`:""}${x.kind==="live"&&!x.soon?`<span class="phbar"><i style="width:${Math.round(x.pct||0)}%"></i></span>`:""}
  <div class="phbtns">${x.kind==="live"?`<button type="button" class="phgo" data-pa="live" data-ch="${x.ch}"><svg aria-hidden="true"><use href="#i-play"/></svg>Guarda in diretta</button>`:`<button type="button" class="phgo" data-pa="play" data-v="${esc(x.vid)}"><svg aria-hidden="true"><use href="#i-play"/></svg>Guarda ora</button>`}
  <button type="button" class="phinf" data-pa="${od?"info":"guide"}" data-v="${esc(x.vid||"")}" data-ch="${x.kind==="live"?x.ch:CH}">Dettagli</button>${od?`<button type="button" class="phinf phadd" data-pa="my" data-v="${esc(x.vid)}" aria-pressed="${myList().includes(x.vid)}" aria-label="La mia lista: ${esc(x.title)}">${myList().includes(x.vid)?"✓":"＋"}</button>`:""}</div></div></article>`}).join("");
 document.getElementById("phDots").innerHTML=L.map((x,i)=>`<i data-d="${i}"></i>`).join("");box.scrollLeft=sl;PH.act=-1;phObs()}
let phIO=null;
function phObs(){const box=document.getElementById("phHero");if(phIO)phIO.disconnect();phIO=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting&&e.intersectionRatio>.6)phActive(+e.target.dataset.i)})},{root:box,threshold:[.6]});box.querySelectorAll(".phc").forEach(c=>phIO.observe(c));if(PH.act<0)phActive(0)}
/* sfondo sfocato che prende i colori della locandina selezionata (dissolvenza tra due livelli) */
function phActive(i){if(i===PH.act||!PH.items||!PH.items[i])return;PH.act=i;const x=PH.items[i];document.querySelectorAll("#phDots i").forEach((d,k)=>d.classList.toggle("on",k===i));document.querySelectorAll("#phHero .phc").forEach((c,k)=>c.classList.toggle("on",k===i));
 const A=document.getElementById("phBgA"),B=document.getElementById("phBgB");const [on,off]=PH.bgOn?[A,B]:[B,A];PH.bgOn=!PH.bgOn;
 on.style.backgroundImage=x.vid?`url(https://i.ytimg.com/vi/${x.vid}/hqdefault.jpg)`:"";on.className="c-"+(x.kind==="live"?x.ch:CH)+(x.vid?"":" noimg");on.style.opacity=1;off.style.opacity=0}
/* --- sezioni orizzontali --- */
function phCard(x,o){o=o||{};const it=x.it||{};const pct=o.pct!=null?o.pct:x.pct;const t=phT(x.title||it.title);
 const act=o.act||(x.kind==="live"?`data-pa="live" data-ch="${x.ch}"`:x.ser?`data-pa="ser" data-k="${esc(x.ser)}"`:`data-pa="play" data-v="${esc(x.vid)}"`);
 return`<button type="button" class="phk${o.poster?" php":""}" ${act}><span class="phth${x.vid?"":" noimg c-"+(x.ch||CH)}">${phImg(x.vid,o.poster)}${o.chip?`<em class="phcp${o.chipc?" "+o.chipc:""}">${esc(o.chip)}</em>`:""}${it.tipo==="adulti"?'<em class="phvm">VM 14</em>':""}${o.time?`<em class="phtm">${esc(o.time)}</em>`:""}${pct?`<span class="phpb"><i style="width:${Math.round(pct)}%"></i></span>`:""}</span><b>${esc(t)}</b><small>${esc(o.lab!=null?o.lab:(it.cats?phGen(it)+(it.dur?" · "+phDur(it.dur):""):x.sub||""))}</small></button>`}
const phRow=(id,title,cards,more,cls)=>cards.length?`<section class="phrow${cls?" "+cls:""}" id="ph-${id}" aria-labelledby="phh-${id}"><div class="phrh"><h3 id="phh-${id}">${esc(title)}</h3><span class="pharr" aria-hidden="true"><button type="button" aria-hidden="true" tabindex="-1" data-scr="row" data-dir="-1"><svg><use href="#i-chev"/></svg></button><button type="button" aria-hidden="true" tabindex="-1" data-scr="row" data-dir="1"><svg><use href="#i-chev"/></svg></button></span>${more?`<button type="button" class="phall" data-pa="${more[0]}" data-k="${esc(more[1])}">Vedi tutto<svg aria-hidden="true"><use href="#i-chev"/></svg></button>`:""}</div><div class="phs">${cards.join("")}</div></section>`:"";
const PH_SIC=/sicili|palerm|catani|messin|trapan|agrigent|siracus|ragus|caltanisset|\benna\b|mistretta|telejato|cefal|monreale|marsala|etna|mondello|taormin/i;
function phSeries(){const S={};for(const it of phOD()){const k=serKey(it);if(!k)continue;const key=k.name.toLowerCase();if(!S[key])S[key]={name:k.name,gen:(it.cats||[])[0]||"Serie",eps:[]};S[key].eps.push(Object.assign({ep:k.ep},it))}
 Object.values(S).forEach(s=>s.eps.sort((a,b)=>a.ep-b.ep));Object.keys(S).forEach(k=>{if(!SERIES[k])SERIES[k]=S[k]});return S}
/* «Riprendi da dove eri anche in TV»: cerca in onda ora (o entro 30 minuti) un titolo di «La mia lista» o di «Continua a guardare» */
function phLiveMine(p){let x=null;try{let hid=[];try{hid=JSON.parse(sessionStorage.getItem("jh_lvx")||"[]")}catch(e){}
 const mine=new Set((PH.my||myList()).concat(Object.keys(p).filter(v=>pfOpen(p[v]))));
 for(const ch of [CH].concat(CHORD.filter(c=>c!==CH))){const o=gOn(ch);if(!o||!o.q[3]||!mine.has(o.q[3])||(o.soon&&o.left>30))continue;const k=o.q[3]+"@"+ch+"@"+Math.round(o.q[5]);if(hid.includes(k))continue;x={o,ch,k};break}}catch(e){}
 if(!x)return"";const q=x.o.q,v=q[3],it=odFind(v),pr=pfOpen(p[v])&&p[v],t=esc(phT(q[1]));
 const when=x.o.soon?"Inizia tra "+x.o.left+" min su "+esc(CHS[x.ch].name):"In onda ora su "+esc(CHS[x.ch].name)+" · fino alle "+hhmm(Math.floor(((x.o.end%1440)+1440)%1440));
 return`<section class="phlive" aria-label="Un tuo titolo è in TV"><span class="phlth">${phImg(v)}</span><div class="phltx"><em>${pr?"Lo stavi guardando":"Dalla tua lista"}</em><b>${t}</b><small>${when}</small></div><div class="phlbt"><button type="button" class="phlgo" data-pa="live" data-ch="${x.ch}">${x.o.soon?"Vai al canale":"Guarda in diretta"}</button>${pr&&it?`<button type="button" class="phlrs" data-pa="play" data-v="${esc(v)}">Riprendi<span class="phlfull"> da dove eri</span>${pr.d?" · "+Math.max(1,Math.round((pr.d-pr.t)/60))+" min":""}</button>`:""}</div><button type="button" class="phlx" data-pa="lvx" data-k="${esc(x.k)}" aria-label="Chiudi l'avviso"><svg aria-hidden="true"><use href="#i-close"/></svg></button></section>`}
/* «Cosa guardiamo?»: umore + tempo a disposizione → 3 idee dal catalogo */
const PHMOOD=[["adre","💥 Adrenalina",["Azione","Azione e avventura","Avventura","Guerra","Western"]],["ris","😄 Risate",["Commedia"]],["cuore","❤️ Emozioni",["Romantico","Drammatico"]],["susp","🔪 Suspense",["Thriller","Crime","Mistero","Horror"]],["vere","🏛️ Storie vere",["Documentari","Storia"]],["fam","👨‍👩‍👧 In famiglia",["Famiglia","Kids","Animazione"]]];
const PHTIME=[["b","Mezz'ora",0,40],["m","Un'ora",40,75],["l","Un film intero",75,1e4]];
function phIdee(all,p,k){const M=PHMOOD.find(x=>x[0]===k.m),T=PHTIME.find(x=>x[0]===k.t),min=it=>(it.dur||0)/60;
 const L=all.filter(it=>it.dur&&!serKey(it)&&!pfDone(p[it.vid])&&(!M||(it.cats||[]).some(c=>M[2].includes(c)))&&!(k.m==="fam"&&it.tipo==="adulti"));
 const H=it=>h32(it.vid+dnum(new Date())+"pk"),R=T?L.filter(it=>min(it)>=T[2]&&min(it)<T[3]):L;
 if(R.length||!T)return{L:R.sort((a,b)=>H(a)-H(b)),near:false};
 const far=it=>Math.max(T[2]-min(it),min(it)-T[3]);return{L:L.sort((a,b)=>far(a)-far(b)).slice(0,3),near:true}}
function phScelta(all,p){const k=PH.pk||(PH.pk={m:"",t:"",n:0}),h=new Date().getHours();if(all.length<10)return"";
 const chip=(g,x)=>`<button type="button" class="pkc" data-pa="pk" data-g="${g}" data-k="${x[0]}" aria-pressed="${k[g]===x[0]}">${x[1]}</button>`;let r="";
 if(k.m||k.t){const {L,near}=phIdee(all,p,k),n=L.length,at=n>3?(k.n*3)%n:0,S=n>3?L.concat(L).slice(at,at+3):L;
  r=n?`<div class="pkr"><p>${near?"Di quella durata non c'è niente: ecco i più vicini.":n===1?"C'è un titolo per te:":n<=3?"Ecco le idee per te:":"3 idee su "+n+" titoli:"}</p>${n>3?'<button type="button" class="pkm" data-pa="pk" data-g="n" data-k="+">Altre idee</button>':""}</div><div class="phs">${S.map(it=>phCard({vid:it.vid,title:it.title,it},{act:`data-pa="info" data-v="${esc(it.vid)}"`})).join("")}</div>`:'<div class="pkr"><p>Qui non c\'è ancora niente: prova un altro umore.</p></div>'}
 return`<section class="phrow pk" id="ph-scelta" aria-labelledby="phh-scelta"><div class="pkh"><img class="buddy" src="img/buddy/curioso.webp" width="204" height="300" alt="" loading="lazy" decoding="async"><div><h3 id="phh-scelta">${h>=18||h<5?"Stasera cosa guardiamo?":"Cosa guardiamo?"}</h3><div class="pkg" role="group" aria-label="Di che umore sei">${PHMOOD.map(x=>chip("m",x)).join("")}</div><div class="pkg" role="group" aria-label="Quanto tempo hai">${PHTIME.map(x=>chip("t",x)).join("")}</div><button type="button" class="pkuno" data-pa="uttv">Non lo so: mostrami un titolo alla volta</button></div></div>${r}</section>`}
/* riconosce un pulsante anche se dopo l'aggiornamento cambiano testo o avanzamento: il cursore (TV, tastiera) non si perde */
const phKey=b=>(b.closest(".phrow")||{}).id+["pa","v","k","ch","at","g","scr","dir"].map(k=>b.dataset[k]||"").join("|")+(b.getAttribute("href")||"");
/* scheda con «+» per La mia lista e tessera di un genere: le stesse in Home e On Demand */
function phCardP(it,o){const on=myList().includes(it.vid);return`<div class="phkw">${phCard({vid:it.vid,title:it.title,it},o)}<button type="button" class="phx2 phpl" data-pa="my" data-v="${esc(it.vid)}" aria-pressed="${on}" aria-label="La mia lista: ${esc(phT(it.title))}">${on?"✓":"＋"}</button></div>`}
function phMyPaint(v){const on=myList().includes(v);document.querySelectorAll("[data-pa=my]").forEach(x=>{if(x.dataset.v===v){x.setAttribute("aria-pressed",on);x.textContent=on?"✓":"＋"}})}
function phGenere(c,all,n,pa){const L=all.filter(it=>(it.cats||[]).includes(c)&&it.tipo!=="adulti");return`<button type="button" class="phgn im" data-pa="${pa}" data-k="${esc(c)}">${L.length?phImg(L[h32(c+dnum(new Date()))%L.length].vid):""}<b>${esc(c)}</b><small>${n} titoli</small></button>`}
/* Dall'ultima visita: cosa è cambiato da quando la persona è passata (almeno tre ore fa). La data resta su questo dispositivo. */
const PHVIS=(()=>{if(top!==self)return 0;/* dentro JH NEWS non è una visita alla Home */try{const o=JSON.parse(localStorage.getItem("jh_vis")||"{}")||{},n=Date.now(),p=o.l&&n-o.l>108e5?o.l:o.p||0;localStorage.setItem("jh_vis",JSON.stringify({l:n,p}));return p}catch(e){return 0}})();
document.addEventListener("visibilitychange",()=>{if(document.hidden&&top===self)try{localStorage.setItem("jh_vis",JSON.stringify({l:Date.now(),p:PHVIS}))}catch(e){}});
function phNovi(all){const now=Date.now(),I=[],r=remList().filter(x=>x.at>now&&x.at<now+36*36e5).sort((a,b)=>a.at-b.at)[0];
 if(r){const d=new Date(r.at);I.push(`<button type="button" data-pa="page" data-k="profilo"><b>${d.getDate()!==new Date().getDate()?"Domani ":""}${hhmm(d.getHours()*60+d.getMinutes())}</b> ${esc(phT(r.t||"Promemoria"))}</button>`)}
 if(PHVIS){const a=(ARTS||[]).filter(x=>x.ver&&x.at>PHVIS&&x.at<=now).length,f=all.filter(it=>pubDn(it)>dnum(new Date(PHVIS))&&pubDn(it)<=dnum(new Date())).length;
  if(a)I.push(`<button type="button" data-pa="tab" data-k="news"><b>${a}</b> ${a===1?"notizia nuova":"notizie nuove"}</button>`);
  if(f)I.push(`<button type="button" data-pa="phrac" data-k="nuovi" data-go="1"><b>${f}</b> ${f===1?"titolo arrivato":"titoli arrivati"}</button>`)}
 return I.length?`<section class="phnovi" aria-label="${PHVIS?"Novità dalla tua ultima visita":"I tuoi appuntamenti"}"><h3>${PHVIS?"Bentornato":"In programma"}</h3><div>${I.join("")}</div></section>`:""}
/* Le ultime di JH NEWS: le locandine intere (3:4) in fila, si aprono sul portale (stesso indirizzo di js/jhnews-regia.js) */
const phSlug=t=>String(t).trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim().replace(/ /g,"-").slice(0,90).replace(/-$/,"");
function phFa(t){const m=Math.round((Date.now()-t)/6e4),d=new Date(t);return m<60?"Ultima ora":d.toDateString()===new Date().toDateString()?"Oggi alle "+hhmm(d.getHours()*60+d.getMinutes()):d.toLocaleDateString("it-IT",{day:"numeric",month:"long"})}
function phNews(){const L=(ARTS||[]).filter(a=>a.ver&&a.at&&a.at<=Date.now()).sort((a,b)=>b.at-a.at).slice(0,10);if(L.length<3)return"";
 const A=a=>{const ok=/^https:\/\/jhtv\.eu\/img\/news\/[\w-]+\.(webp|jpg|png)$/i.test(a.image);return`<a class="phk" href="./news.html#articolo/${esc(phSlug(a.title))}"><span class="phth${ok?"":" noimg c-news"}">${ok?`<img class="phok" src="${esc(a.image.slice(16))}" alt="" width="810" height="1080" loading="lazy" decoding="async" onerror="this.remove()">`:""}</span><small>${esc(a.rub)}<br>${phFa(a.at)}</small><b>${esc(a.title)}</b></a>`};
 return phRow("news","Le ultime di JH NEWS",L.map(A),null,"phnews").replace('<div class="phs">','<div class="phs" role="group" aria-label="Notizie">').replace(/(<div class="phrh">.*?<\/h3>)/,'$1<a class="phall" href="./news.html">Tutte le notizie<svg aria-hidden="true"><use href="#i-chev"/></svg></a>')}
/* On Demand in una riga sola: si cambia raccolta con le etichette */
function phRacc(all,cardP){const oggi=dnum(new Date()),caso=L=>L.sort((a,b)=>h32(a.vid+oggi)-h32(b.vid+oggi)).slice(0,20).map(it=>cardP(it)),S=phSeries();
 const T=[["nuovi","Ultimi arrivi",all.filter(it=>it.pub&&!serKey(it)).sort((a,b)=>pubDn(b)-pubDn(a)).slice(0,20).map(it=>cardP(it,{chip:pubDn(it)>=oggi-2?"NUOVO":""})),""],
  ["natale","Natale",isXmasDay(new Date())?caso(all.filter(it=>odCatOf(it)==="natale")):[],"natale"],
  ["film","Film",caso(all.filter(it=>["film","film fantasy"].includes(odCatOf(it))&&!serKey(it))),"film"],
  ["serie","Serie TV",Object.keys(S).filter(k=>S[k].eps.length>1).map(k=>phCard({vid:S[k].eps[0].vid,title:S[k].name,ser:k,it:{}},{lab:S[k].gen+" · "+S[k].eps.length+" episodi",chip:"SERIE"})),""],
  ["sicilia","Sicilia",all.filter(it=>(it.cats||[]).includes("Sicilia Vision")||PH_SIC.test([it.title,it.sub,it.cr,(it.cats||[]).join(" ")].join(" "))).slice(0,20).map(it=>cardP(it)),""]].filter(t=>t[2].length>2),r=T.find(t=>t[0]===PH.rac)||T[0];
 return r?phRow("nuovi","Da vedere quando vuoi",r[2],["cat",r[3]]).replace('<div class="phs">',`<div class="odchips odrc" role="group" aria-label="Scegli la raccolta">${T.map(t=>`<button type="button" data-pa="phrac" data-k="${t[0]}" aria-pressed="${t===r}" class="${t===r?"on":""}">${t[1]}</button>`).join("")}</div><div class="phs">`):""}
function phRows(){const box=document.getElementById("phRows");if(!box||!LIB)return;const all=phOD(),p=odProg(),out=[];const has=(it,c)=>(it.cats||[]).includes(c);
 const card=(it,o)=>phCard({vid:it.vid,title:it.title,it},o),my=myList(),R=[];
 const cardP=phCardP;
 /* Continua a guardare: dallo storico di visione On Demand salvato su questo dispositivo */
 const cont=Object.keys(p).filter(v=>pfOpen(p[v])).map(v=>({it:odFind(v),p:p[v]})).filter(x=>x.it).sort((a,b)=>b.p.at-a.p.at).slice(0,15);
 R.push(["cont","Continua a guardare",cont.map(x=>`<div class="phkw">${card(x.it,{pct:x.p.d?x.p.t/x.p.d*100:0,lab:"Riprendi · "+(x.p.d?Math.max(1,Math.round((x.p.d-x.p.t)/60))+" min rimasti":"")}).replace('',"")}<button type="button" class="phx2" data-pa="contrm" data-v="${esc(x.it.vid)}" aria-label="Togli ${esc(phT(x.it.title))} da Continua a guardare"><svg aria-hidden="true"><use href="#i-close"/></svg></button></div>`)]);
 /* Avviso: un titolo della tua lista o che stavi guardando è in onda (o sta per iniziare) su un canale */
 R.unshift({raw:phNovi(all)},{raw:phLiveMine(p)});
 R.push({raw:phNow()});
 R.push({raw:phNews()});
 R.push({raw:phSera()});
 /* La mia lista e «Scelti per te»: com'erano all'arrivo, così salvando un titolo la pagina non si sposta sotto il dito */
 PH.my=PH.my||my;R.push(["mia","La mia lista",PH.my.map(odFind).filter(it=>it&&my.includes(it.vid)).slice(0,15).map(it=>cardP(it)),["page","profilo"]]);
 /* Dai creator che segui (pagina del canale, «Segui») */
 let fo={};try{fo=JSON.parse(localStorage.getItem("jh_follow")||"{}")||{}}catch(e){}
 R.push(["segui","Da chi segui",all.filter(it=>pfBy(it,fo)).sort((a,b)=>pubDn(b)-pubDn(a)).slice(0,15).map(it=>cardP(it,{lab:pfBy(it,fo)}))]);
 /* Scelti per te */
 R.push(["perte","Scelti per te",(PH.fy=PH.fy||phForYou(all)).map(it=>cardP(it))]);
 R.push({raw:phScelta(all,p)});
 R.push(["originals","JH TV Originals",all.filter(it=>it.tipo==="originals"||/^apex frame\b/i.test(it.title)).map(it=>cardP(it)),["page","originals"],"big"]);
 R.push({raw:phRacc(all,cardP)});
 const n={};all.forEach(it=>(it.cats||[]).forEach(c=>{n[c]=(n[c]||0)+1}));R.push(["generi","Esplora per genere",CATS.filter(c=>n[c]>2).sort((a,b)=>n[b]-n[a]).map(c=>phGenere(c,all,n[c],"gen")),null,"gen"]);
 /* Home corta: In arrivo, APEX FRAME, Cortometraggi, Documentari, Film cristiani e Replay restano in On Demand e nelle loro pagine (da «Esplora per genere»).
    Le file con meno di 3 titoli non compaiono; «Continua a guardare» e le JH Originals (la vetrina di JH STUDIOS) bastano con 1. */
 const html=R.filter(r=>r.raw!=null||(["cont","mia","originals"].includes(r[0])?(r[2]||[]).length>=1:(r[2]||[]).length>=3)).map(r=>r.raw!=null?r.raw:phRow(r[0],r[1],r[2],r[3],r[4])).join("");
 if(html!==PH.rows){PH.rows=html;const f=document.activeElement&&box.contains(document.activeElement)?phKey(document.activeElement):null;/* la guida cambia ogni 30 secondi: le righe restano dove le avevi fatte scorrere */
 const SC=()=>[...box.querySelectorAll(".phrow")].flatMap(r=>[...r.querySelectorAll(".phs,.pkg")].map((e,i)=>[r.id+i+e.className,e])),pos=new Map(SC().map(([k,e])=>[k,e.scrollLeft]));
 box.innerHTML=html;SC().forEach(([k,e])=>{if(pos.get(k))e.scrollLeft=pos.get(k)});phTabs();if(f){const el=[...box.querySelectorAll("button,a")].find(b=>phKey(b)===f);if(el)el.focus({preventScroll:true})}}}
const PHTABS=[["top","In evidenza"],["now","Canali"],["news","Notizie"],["stasera","Stasera"],["mia","La mia lista"],["perte","Per te"],["scelta","Cosa guardo?"],["originals","Originals"],["nuovi","On Demand"],["generi","Generi"]];
function phTabs(){const T=document.getElementById("phTabs");const av=PHTABS.filter(t=>t[0]==="top"||document.getElementById("ph-"+t[0]));const h=av.map(t=>`<button type="button" data-pa="tab" data-k="${t[0]}"${t[0]==="top"?' class="on" aria-current="true"':""}>${t[1]}</button>`).join("");if(T.dataset.h!==h){T.dataset.h=h;T.innerHTML=h;phSpy()}}
let phSIO=null;function phSpy(){if(phSIO)phSIO.disconnect();phSIO=new IntersectionObserver(es=>{es.forEach(e=>{if(!e.isIntersecting)return;const id=e.target.id==="phHero"?"top":e.target.id.replace(/^ph-/,"");const T=document.getElementById("phTabs");T.querySelectorAll("button").forEach(b=>{const on=b.dataset.k===id;b.classList.toggle("on",on);if(on){b.setAttribute("aria-current","true");T.scrollTo({left:b.offsetLeft-T.clientWidth/2+b.clientWidth/2,behavior:"smooth"})}else b.removeAttribute("aria-current")})})},{rootMargin:"-40% 0px -55% 0px"});
 [document.getElementById("phHero")].concat(PHTABS.map(t=>document.getElementById("ph-"+t[0]))).filter(Boolean).forEach(el=>phSIO.observe(el))}
function phRender(){if(curPage!=="home"&&PH.sig)return;try{phHero();phRows();PH.sig=LIBSIG}catch(e){console.warn("home",e)}}
function odGo(mode,cat){location.hash="#ondemand";setTimeout(()=>{try{odVai(mode==="gen"?"g":"c",cat)}catch(e){}},60)}
function phGoLive(ch){tvUser=true;if(ch!==CH){try{chSwitch(ch)}catch(e){}}if(ch===CH){location.hash="#top";setTimeout(()=>{try{if(!playing)start()}catch(e){}try{box.scrollIntoView({block:"center"})}catch(e){}},150)}else{const u=new URL(CHS[ch].url,location.href);u.searchParams.set("play","1");u.hash="top";location.href=u.href}}
document.getElementById("phome").addEventListener("click",e=>{const b=e.target.closest("[data-pa]");if(!b)return;const a=b.dataset.pa,v=b.dataset.v,k=b.dataset.k;
 if(a==="live")phGoLive(b.dataset.ch);else if(a==="play"){if(odFind(v))odOpen(v);else location.hash="#guarda/"+v}else if(a==="info")location.hash="#guarda/"+v;
 else if(a==="guide"){location.hash="#jhtv"}else if(a==="ser"){phSeries();odOpenSeries(k)}else if(a==="gen")odGo("gen",k);else if(a==="cat")odGo("cat",k);else if(a==="page")location.hash="#"+k;
 else if(a==="rem"){const on=remToggle({vid:k,at:+b.dataset.at,t:b.dataset.t,ch:b.dataset.ch});PH.rows="";phRows();return}
 else if(a==="lvx"){try{const h=JSON.parse(sessionStorage.getItem("jh_lvx")||"[]");h.push(k);sessionStorage.setItem("jh_lvx",JSON.stringify(h.slice(-20)))}catch(x){}PH.rows="";phRows();return}
 else if(a==="pk"){const g=b.dataset.g,K=PH.pk;if(g==="n")K.n++;else{K[g]=K[g]===k?"":k;K.n=0}phRows();const f=document.querySelector(`#ph-scelta [data-g="${g}"][data-k="${k}"]`);if(f)f.focus({preventScroll:true});return}
 else if(a==="my"){myToggle(v);phMyPaint(v);return}
 else if(a==="contrm"){try{const o=odProg();delete o[v];localStorage.setItem("jh_od",JSON.stringify(o))}catch(x){}toast("Tolto da Continua a guardare");PH.rows="";phRows();return}
 else if(a==="menu")openDrawer();
 else if(a==="serata"){seOpen(0);return}
 else if(a==="uttv"){utOpen({});return}
 else if(a==="phrac"){PH.rac=k;phRows();const x=document.querySelector("#ph-nuovi .phs"),f=document.querySelector(`#ph-nuovi [data-k="${k}"]`);if(x)x.scrollLeft=0;if(f)f.focus({preventScroll:!b.dataset.go});return}
 else if(a==="tab"){const el=k==="top"?document.getElementById("phome"):document.getElementById("ph-"+k);if(el){const y=el.getBoundingClientRect().top+scrollY-(k==="top"?0:document.getElementById("phTabs").offsetHeight+12);window.scrollTo({top:Math.max(0,y),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}}});
setInterval(()=>{if(curPage==="home"&&!document.hidden){phHero();phRows()}},30000);
addEventListener("hashchange",()=>{PH.my=PH.fy=null;if(curPage==="home")phRows()});
/* ===== Profilo e La mia lista (riprogetto 19/12/2026): schede, lista ordinabile e filtrabile, «In TV oggi», promemoria e cronologia gestibili ===== */
let PFTAB=(()=>{try{return localStorage.getItem("jh_pftab")||"lista"}catch(e){return"lista"}})(),PFSORT="rec",PFCAT="",PFDUR="",PFFIL=false,PFUNDO=null;
const PFTABS=[["lista","La mia lista"],["cont","Continua"],...(annoFin()?[["anno","Il tuo "+annoFin()]]:[]),["rem","Avvisi"],["seg","Seguiti"],["imp","Impostazioni"],["altro","Tutto JH TV"]];
/* Lista ricevuta da un amico: jhtv.eu/?lista=ID,ID#profilo */
let PFSHARE=(()=>{try{return[...new Set((new URLSearchParams(location.search).get("lista")||"").split(",").filter(x=>/^[\w-]{11}$/.test(x)))].slice(0,30)}catch(e){return[]}})();if(PFSHARE.length)PFTAB="lista";
function pfShareEnd(){PFSHARE=[];try{const u=new URL(location.href);u.searchParams.delete("lista");history.replaceState(null,"",u.href)}catch(e){}}
/* chi segui tra creator (uid) e case di produzione («studio:apexframe»): nome di chi firma il titolo, o vuoto */
function pfBy(it,fo){if(fo["studio:jhtv-ufficiale"]&&officialOwn(it))return "JH TV";if(it.owner&&fo[it.owner])return it.cr||fo[it.owner];const S=STUDI.find(x=>fo["studio:"+x.id]&&x.re.test(it.title));return S?S.name:""}
const pfFollow=()=>{try{return JSON.parse(localStorage.getItem("jh_follow")||"{}")||{}}catch(e){return{}}};
/* titoli della lista con i filtri scelti (usati anche da «Scegli tu per me») */
const pfFil=L=>L.filter(it=>(!PFCAT||(it.cats||[])[0]===PFCAT)&&(!PFDUR||(PFDUR==="s"?it.dur<3600:PFDUR==="m"?it.dur>=3600&&it.dur<=7200:it.dur>7200)));
const pfDay=at=>{const a=new Date(at),n=new Date();a.setHours(0,0,0,0);n.setHours(0,0,0,0);const k=Math.round((a-n)/864e5);return k===0?"Oggi":k===1?"Domani":GGL[a.getDay()]+" "+a.getDate()};
/* promemoria nel calendario del telefono o del computer (file .ics) */
function pfIcs(r){const z=t=>new Date(t).toISOString().replace(/[-:]|\.\d{3}/g,""),e=x=>String(x).replace(/([,;\\])/g,"\\$1"),it=odFind(r.vid),ch=CHS[r.ch]?CHS[r.ch].name:"JH TV";
 const t=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//JH TV//Promemoria//IT","BEGIN:VEVENT","UID:"+r.vid+"-"+r.at+"@jhtv.eu","DTSTAMP:"+z(Date.now()),"DTSTART:"+z(r.at),"DTEND:"+z(r.at+((it&&it.dur)||3600)*1000),"SUMMARY:"+e(phT(r.t||"Programma")+" su "+ch),"URL:https://jhtv.eu/?ch="+(r.ch||"jhtv")+"#top","DESCRIPTION:"+e("Guardalo gratis su https://jhtv.eu"),"BEGIN:VALARM","TRIGGER:-PT5M","ACTION:DISPLAY","DESCRIPTION:JH TV","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/calendar"}));a.download="jhtv-promemoria.ics";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
async function pfShareList(){const L=pfFil(myList().map(v=>odFind(v)).filter(Boolean)).slice(0,30);if(!L.length)return;const url="https://jhtv.eu/?lista="+L.map(x=>x.vid).join(",")+"#profilo",text="La mia lista su JH TV, da guardare gratis:\n"+L.slice(0,5).map(x=>"• "+phT(x.title)).join("\n")+(L.length>5?"\ne altri "+(L.length-5):"");
 if(navigator.share){try{await navigator.share({title:"La mia lista su JH TV",text,url})}catch(e){}}else try{await navigator.clipboard.writeText(text+"\n"+url);toast("Lista copiata: incollala in un messaggio")}catch(e){toast("Non riesco a copiare la lista su questo browser")}}
/* Continua a guardare = iniziato e non finito (stessa regola della sincronizzazione account). */
const pfOpen=x=>x&&x.d&&x.t>30&&x.t/x.d<.95,pfDone=x=>x&&x.d&&x.t/x.d>=.95;
/* Quando un titolo della lista passa in TV oggi o domani, su uno dei canali. */
function pfOnTv(){const M={},n=new Date(),now=n.getHours()*60+n.getMinutes(),tom=new Date(n);tom.setDate(n.getDate()+1);
 for(const c of CHORD)for(const[day,d]of[[0,null],[1,tom]]){let L=[];try{L=buildToday(d,c)}catch(e){}
  L.forEach(q=>{const v=q[3];if(!v||q[7]||isSpot(q))return;const st=q[5]+day*1440,en=st+(q[6]||0)/60;if(en<=now||st>=2880)return;
   if(!M[v]||st<M[v].st)M[v]={st,ch:c,live:st<=now,t:q[1],day:st>=1440?1:0}})}
 return M}
const pfTvLab=x=>x.live?"In onda ora · "+CHS[x.ch].name:(x.day?"Domani ":"Oggi ")+hhmm(((x.st%1440)+1440)%1440)+" · "+CHS[x.ch].name;
const pfAt=x=>{const d=new Date();d.setHours(0,0,0,0);return d.getTime()+x.st*60000};
function pfMonth(p){let sec=0,done=0;const g={},lim=Date.now()-30*864e5;
 for(const v in p){const x=p[v];if(!x||(x.at||0)<lim)continue;sec+=Math.min(x.t||0,x.d||x.t||0);if(pfDone(x))done++;const it=odFind(v);const c=it&&(it.cats||[])[0];if(c)g[c]=(g[c]||0)+(x.t||0)}
 const top=Object.keys(g).sort((a,b)=>g[b]-g[a])[0]||"";return{sec,done,top}}
/* promemoria giorno per giorno: ognuno può anche cambiare canale da solo (come «La tua serata» nella Guida TV) */
function pfRem(rem){let g="",h="";rem.forEach(r=>{const d=new Date(r.at),m=Math.round((r.at-Date.now())/60000),k=pfDay(r.at),q=`data-v="${esc(r.vid||"")}" data-at="${r.at}"`,t=esc(phT(r.t||""));
 if(k!==g){h+=(g?"</ul>":"")+`<h4 class="pfgg">${k}</h4><ul class="profrem">`;g=k}
 h+=`<li>${phImg(r.vid)}<span><time datetime="${d.toISOString()}">${hhmm(d.getHours()*60+d.getMinutes())}${m<120?" · tra "+(m<60?m+" min":"1 h"+(m>60?" "+(m-60)+" min":"")):""}</time><b>${t}</b>${r.ch&&CHS[r.ch]?`<small>${esc(CHS[r.ch].name)}</small>`:""}</span><div class="pfbt"><button type="button" class="pfsw" role="switch" data-pf="auto" ${q} aria-checked="${!!r.auto}" aria-label="Cambia canale da solo per ${t}">Cambia canale<i aria-hidden="true"></i></button><button type="button" class="pfb" data-pf="ics" ${q} aria-label="Metti ${t} nel calendario">Calendario</button><button type="button" class="pfb pfic" data-pf="unrem" ${q} aria-label="Togli il promemoria di ${t}"><svg aria-hidden="true"><use href="#i-close"/></svg></button></div></li>`});
 return h+"</ul>"+(rem.some(r=>r.auto)?'<p class="bkn">«Cambia canale» funziona mentre stai guardando la diretta: hai 10 secondi per restare dove sei.</p>':"")}
function renderProfile(){const b=document.getElementById("profBody");if(!b)return;if(!LIB){b.innerHTML='<p class="profempty" role="status">Caricamento della tua lista…</p>';return}const p=odProg(),LS=myList();
 const my=LS.map(v=>odFind(v)).filter(Boolean),gone=LS.filter(v=>!odFind(v));
 const cont=Object.keys(p).filter(v=>pfOpen(p[v])).map(v=>({it:odFind(v),p:p[v]})).filter(x=>x.it).sort((a,c)=>c.p.at-a.p.at);
 const seen=Object.keys(p).filter(v=>pfDone(p[v])).map(v=>({it:odFind(v),p:p[v]})).filter(x=>x.it).sort((a,c)=>c.p.at-a.p.at).slice(0,12);
 const rem=remList().filter(r=>r.at>Date.now()).sort((a,c)=>a.at-c.at);const M=pfMonth(p);
 if(!PFTABS.some(t=>t[0]===PFTAB))PFTAB="lista";
 const fo=pfFollow(),fk=Object.keys(fo),fc=favCh().filter(c=>CHS[c]);const n={lista:my.length,cont:cont.length,rem:rem.length,seg:fk.length+fc.length};
 const hrs=M.sec>=3600?Math.floor(M.sec/3600)+" h "+Math.round(M.sec%3600/60)+" min":Math.round(M.sec/60)+" min";
 const head=`<div class="pftabs" role="tablist" aria-label="Sezioni del profilo">${PFTABS.map(([k,l])=>`<button type="button" role="tab" id="pft-${k}" aria-controls="pfp" aria-selected="${PFTAB===k}" tabindex="${PFTAB===k?0:-1}" data-pt="${k}">${l}${n[k]?`<em>${n[k]}</em>`:""}</button>`).join("")}</div>`;
 const empty=(t,s,btns,bud)=>`<div class="pfempty2">${bud?`<img class="buddy pfbud" src="img/buddy/${bud}.webp" width="200" height="240" alt="">`:""}<b>${t}</b><p>${s}</p><div>${btns.map(([h,l])=>`<a class="pfb" href="${h}">${l}</a>`).join("")}</div></div>`;
 let body="";
 if(PFTAB==="lista"){
  const tv=my.length?pfOnTv():{};const cats=[...new Set(my.map(it=>(it.cats||[])[0]).filter(Boolean))];if(PFCAT&&!cats.includes(PFCAT))PFCAT="";
  let L=pfFil(my);
  if(PFSORT==="az")L=L.slice().sort((a,c)=>phT(a.title).localeCompare(phT(c.title),"it"));
  else if(PFSORT==="dur")L=L.slice().sort((a,c)=>(a.dur||0)-(c.dur||0));
  else if(PFSORT==="tv")L=L.slice().sort((a,c)=>(tv[a.vid]?tv[a.vid].st:1e9)-(tv[c.vid]?tv[c.vid].st:1e9));
  const opt=(v,l,on)=>`<option value="${esc(v)}"${on?" selected":""}>${esc(l)}</option>`;
  const onTv=my.filter(it=>tv[it.vid]).sort((a,c)=>tv[a.vid].st-tv[c.vid].st).slice(0,3);const sh=PFSHARE.map(v=>odFind(v)).filter(Boolean),shN=sh.filter(it=>!LS.includes(it.vid));
  if(sh.length)body+=`<section class="pfgift"><h3>Ti hanno mandato una lista</h3><p>${sh.length===1?"1 titolo":sh.length+" titoli"} da guardare gratis.${shN.length?"":" Li hai già tutti nella tua."}</p><div class="phs">${sh.map(it=>phCard({vid:it.vid,title:it.title,it})).join("")}</div><div class="pfbt">${shN.length?`<button type="button" class="pfb pri" data-pf="shadd">Aggiungi alla mia lista</button>`:""}<button type="button" class="pfb" data-pf="shno">Chiudi</button></div></section>`;
  const rec=phRow("pfy",my.length?"Potrebbe piacerti":"Per iniziare",(my.length?phForYou(phOD()):phOD().filter(it=>it.dur>=1500&&it.pub&&it.tipo!=="adulti"&&!serKey(it)).sort((a,c)=>pubDn(c)-pubDn(a))).slice(0,12).map(it=>`<div class="pfit">${phCard({vid:it.vid,title:it.title,it})}<button type="button" class="pfadd" data-pf="add" data-v="${esc(it.vid)}" aria-label="Aggiungi «${esc(phT(it.title))}» alla lista"><svg aria-hidden="true"><use href="#i-plus"/></svg></button></div>`));
  /* chi ha iniziato un video lo ritrova qui anche con la lista vuota */
  if(cont.length||onTv.length)body+=`<div class="pfini">${cont.length?`<section class="pfri"><h3>Riprendi</h3><button type="button" data-pa="play" data-v="${esc(cont[0].it.vid)}"><span class="phth">${phImg(cont[0].it.vid)}<svg aria-hidden="true"><use href="#i-play"/></svg><span class="phpb"><i style="width:${Math.round(cont[0].p.t/cont[0].p.d*100)}%"></i></span></span><span><b>${esc(phT(cont[0].it.title))}</b><small>Mancano ${phDur(cont[0].p.d-cont[0].p.t)||"pochi secondi"}</small></span></button>${cont.length>1?`<button type="button" class="pflink" data-pf="cont">${cont.length===2?"Un altro video iniziato":"Altri "+(cont.length-1)+" video iniziati"}</button>`:""}</section>`:""}${onTv.length?`<section class="pfon"><h3>Dalla tua lista, presto in TV</h3><ul>${onTv.map(it=>{const x=tv[it.vid],at=x.live?0:pfAt(x),on=at&&remHas(it.vid,at);return`<li>${phImg(it.vid)}<span><b>${esc(phT(it.title))}</b><small>${esc(pfTvLab(x))}</small></span><button type="button" class="pfb pftv${x.live?" pri":on?" on":""}" ${x.live?`data-pa="live" data-ch="${x.ch}"`:`data-pf="rem" data-v="${esc(it.vid)}" data-at="${at}" data-ch="${x.ch}" aria-pressed="${!!on}"`}>${x.live?"Guarda":on?"✓ Ti avviso":"Ricordamelo"}</button></li>`}).join("")}</ul></section>`:""}</div>`;
  body+=!my.length?empty("La tua lista è vuota","Tocca + su un titolo qui sotto: lo ritrovi qui, con l'avviso quando passa in TV.",[["#ondemand","Esplora l'On Demand"]],"relax")
  :`${my.length>1?`<div class="pftool"><details class="pffil"${innerWidth>760||PFFIL?" open":""}><summary>Ordina e filtra${PFCAT||PFDUR||PFSORT!=="rec"?" <em>attivi</em>":""}</summary><div><label>Ordina<select data-ps="1">${opt("rec","Ultimi aggiunti",PFSORT==="rec")+opt("tv","Prima in TV",PFSORT==="tv")+opt("az","A–Z",PFSORT==="az")+opt("dur","Più brevi",PFSORT==="dur")}</select></label><label>Durata<select data-ps="d">${opt("","Tutte",!PFDUR)+opt("s","Meno di 1 ora",PFDUR==="s")+opt("m","1–2 ore",PFDUR==="m")+opt("l","Più di 2 ore",PFDUR==="l")}</select></label>${cats.length>1?`<label>Genere<select data-ps="c">${opt("","Tutti",!PFCAT)+cats.map(c=>opt(c,c,PFCAT===c)).join("")}</select></label>`:""}</div></details><div class="pfbt"><button type="button" class="pfb pri" data-pf="rand"><svg aria-hidden="true"><use href="#i-shuffle"/></svg>Scegli tu per me</button><button type="button" class="pfb" data-pf="shlist"><svg aria-hidden="true"><use href="#i-share"/></svg>Condividi</button></div></div>`:""}
   ${L.length?`<div class="pfgl">${L.map(it=>`<div class="pfit">${phCard({vid:it.vid,title:it.title,it},pfOpen(p[it.vid])?{pct:p[it.vid].t/p[it.vid].d*100}:{})}<button type="button" class="pfx" data-pf="del" data-v="${esc(it.vid)}" aria-label="Togli «${esc(phT(it.title))}» dalla lista"><svg aria-hidden="true"><use href="#i-close"/></svg></button></div>`).join("")}</div>`
   :`<p class="profempty">Nessun titolo con questi filtri. <button type="button" class="pflink" data-pf="nofil">Togli i filtri</button></p>`}
   ${gone.length?`<p class="pfnote">${gone.length===1?"1 titolo salvato non è più disponibile":gone.length+" titoli salvati non sono più disponibili"}. <button type="button" class="pflink" data-pf="gone">Togli</button></p>`:""}`;
  body+=rec;
 }else if(PFTAB==="cont"){
  body=(M.sec?`<p class="pfmese">Negli ultimi 30 giorni hai guardato <b>${hrs}</b> di JH TV${M.done?" e finito <b>"+(M.done===1?"1 video":M.done+" video")+"</b>":""}${M.top?". Il tuo genere: <b>"+esc(M.top)+"</b>":""}.</p>`:"")
   +(cont.length?`<div class="pfgl">${cont.map(x=>`<div class="pfit">${phCard({vid:x.it.vid,title:x.it.title,it:x.it},{pct:x.p.t/x.p.d*100,lab:"Riprendi · mancano "+(phDur(x.p.d-x.p.t)||"pochi secondi")})}<button type="button" class="pfx" data-pf="hide" data-v="${esc(x.it.vid)}" aria-label="Togli «${esc(phT(x.it.title))}» da Continua a guardare"><svg aria-hidden="true"><use href="#i-close"/></svg></button></div>`).join("")}</div>`
   :empty("Niente da riprendere","Quando inizi un video On Demand e lo interrompi, lo ritrovi qui dal punto in cui eri.",[["#ondemand","Vai all'On Demand"]],"curioso"))
   +(seen.length?phRow("pseen","Visti di recente",seen.map(x=>phCard({vid:x.it.vid,title:x.it.title,it:x.it},{lab:"Rivedi"}))):"")
   +(Object.keys(p).length?`<div class="psr2"><span><b>Cronologia On Demand</b><small>${Object.keys(p).length} video guardati o iniziati</small></span><button type="button" class="pfb" data-pf="clear">Cancella tutto</button></div>`:"");
 }else if(PFTAB==="anno"){body=annoHtml();
 }else if(PFTAB==="rem"){
  body=avvHtml(rem.length?pfRem(rem):"");
 }else if(PFTAB==="seg"){
  body=`<section class="pfsec"><h3>Canali preferiti</h3><p class="bkn">Tocca il cuore: i preferiti salgono in cima nella Diretta TV.</p><ul class="pfseg">${CHORD.map(c=>{const o=gOn(c),on=fc.includes(c);return`<li><span class="sqb c-${c}">${CHNUM[c]}</span><span><b>${esc(CHS[c].name)}</b><small>${o?esc((o.soon?"Tra poco: ":"In onda: ")+gTitle(o.q)):""}</small></span><button type="button" class="pfb" data-pa="live" data-ch="${c}">Guarda</button><button type="button" class="pfhe" data-pf="favch" data-v="${c}" aria-pressed="${on}" aria-label="${esc(CHS[c].name)} tra i preferiti"><svg aria-hidden="true"><use href="#i-heart"/></svg></button></li>`}).join("")}</ul></section>
  <section class="pfsec"><h3>Creator e case di produzione</h3>${fk.length?`<ul class="pfseg">${fk.map(u=>{const st=u.startsWith("studio:")?u.slice(7):"",V=phOD().filter(it=>pfBy(it,{[u]:fo[u]})).sort((a,c)=>pubDn(c)-pubDn(a));return`<li><span class="sqb av" style="background:${avCol(fo[u])}" aria-hidden="true">${esc((String(fo[u]).match(/[\p{L}\p{N}]/u)||["?"])[0].toUpperCase())}</span><span><b>${esc(fo[u])}</b><small>${V.length?"Ultimo video: "+esc(phT(V[0].title)):"Nessun video in catalogo adesso"}</small></span><a class="pfb" href="${st?"#"+esc(st):"./canale.html?c="+encodeURIComponent(u)}">Apri</a><button type="button" class="pfb" data-pf="unfol" data-v="${esc(u)}">Non seguire</button></li>`}).join("")}</ul>`:'<p class="bkn">Tocca «Segui» sulla pagina di un creator, di APEX FRAME o di RAWFFAME: i nuovi video arrivano nella Home e negli Avvisi.</p>'}</section>`;
 }else if(PFTAB==="imp"){
  const th=(()=>{try{return localStorage.getItem("jh_theme")||"light"}catch(e){return"light"}})();
  body=`<section class="pfsec"><h3>Preferenze</h3><div class="profset">
  <div class="psr2"><span><b>Tema</b><small>${jhTemi.attuale()?"Scegline uno per tornare ai colori di JH TV":"Home, Dirette TV e On Demand restano in stile cinema"}</small></span><span class="seg2">${[["light","Chiaro"],["dark","Scuro"],["auto","Auto"]].map(([v,l])=>`<button type="button" data-pf="theme:${v}" aria-pressed="${!jhTemi.attuale()&&th===v}" class="${!jhTemi.attuale()&&th===v?"on":""}">${l}</button>`).join("")}</span></div>
  <div class="psr2"><span><b>Sottotitoli</b><small>Quando il video li ha</small></span><button type="button" class="tg2${A11Y&&A11Y.cc?" on":""}" data-pf="cc" role="switch" aria-checked="${!!(A11Y&&A11Y.cc)}" aria-label="Sottotitoli"><i></i></button></div>
  <div class="psr2"><span><b>Risparmio dati</b><small>La diretta parte solo se la tocchi, copertine più leggere, niente animazioni di sfondo</small></span><button type="button" class="tg2${risp()?" on":""}" data-pf="risp" role="switch" aria-checked="${risp()}" aria-label="Risparmio dati"><i></i></button></div>
  <div class="psr2"><span><b>Accessibilità</b><small>Testo più grande, alto contrasto, movimento ridotto</small></span><button type="button" class="pfb" data-pf="a11y">Apri</button></div>
  </div></section>
  ${pfTemi()}<section class="pfsec"><h3>Backup dei tuoi dati</h3><p class="bkn">Senza accesso Google, lista, preferiti, progressi e promemoria restano su questo dispositivo. Con un file li porti su un altro.</p><div class="bkb"><button type="button" class="pfb" data-bk="exp">Esporta</button><button type="button" class="pfb" data-bk="imp">Importa</button><input type="file" id="bkFile" accept="application/json,.json" hidden aria-label="File di backup da importare"></div><p class="bkn" id="bkmsg" role="status"></p></section>
  ${my.length?`<section class="pfsec"><h3>I tuoi dati</h3><div class="profset"><div class="psr2"><span><b>La mia lista</b><small>${my.length} titoli salvati</small></span><button type="button" class="pfb" data-pf="clearlist">Svuota</button></div></div></section>`:""}`;
 }else{
  const canInst=!document.getElementById("inst").hidden;
  const tile=(href,ic,t,s)=>`<a class="pft" href="${href}"><span class="pfi"><svg aria-hidden="true"><use href="#i-${ic}"/></svg></span><span><b>${t}</b><small>${s}</small></span></a>`;
  const act=(k,ic,t,s)=>`<button type="button" class="pft" data-pf="${k}"><span class="pfi"><svg aria-hidden="true"><use href="#i-${ic}"/></svg></span><span><b>${t}</b><small>${s}</small></span></button>`;
  body=`<section class="pfsec"><h3>Scopri</h3><div class="pfgrid">${tile("#jhtv","guide","Guida TV","Il palinsesto ora per ora")+tile("#originals","star","JH Originals","Le produzioni di JH STUDIOS")+tile("#apexframe","film","APEX FRAME","Cinema breve")+tile("#rawffame","film","RAWFFAME","Cinema indipendente")+tile("#associazioni","star","JH Associazioni","Persone, progetti e territorio")}</div></section>
  <section class="pfsec"><h3>Partecipa</h3><div class="pfgrid">${tile("./social.html","user","JH Social","Post, storie e messaggi")+tile("#community","chat","Community","Saluti, proposte, commenti")+tile("#proponi","film","Proponi il tuo programma","Spazio agli autori indipendenti")}</div></section>
  <section class="pfsec"><h3>App e condivisione</h3><div class="pfgrid">${(canInst?act("inst","download","Installa l'app","JH TV sulla schermata Home"):"")+act("share","share","Condividi JH TV","Invia il link a chi vuoi")}<a class="pft" href="https://whatsapp.com/channel/0029VbEWqcyDeOMyDoRgsE3H" target="_blank" rel="noopener"><span class="pfi wa"><svg aria-hidden="true"><use href="#i-chat"/></svg></span><span><b>Canale WhatsApp</b><small>Palinsesto e prima serata ogni giorno</small></span></a><a class="pft" href="https://t.me/jh_television" target="_blank" rel="noopener"><span class="pfi tg"><svg aria-hidden="true"><use href="#i-send"/></svg></span><span><b>Canale Telegram</b><small>Novità e dirette</small></span></a></div></section>
  <section class="pfsec"><h3>JH TV</h3><div class="pfgrid">${tile("#chisiamo","info","Chi siamo","Identità, redazione e missione")+tile("#contatti","chat","Contatti","Rimozioni, problemi e richieste")+tile("#lavora","brief","Lavora con noi","Candidature e collaborazioni")+tile("#pubblicita","mega","Pubblicità","Sponsor e attività commerciali")+tile("#legale","shield","Note legali e diritti","Contenuti, privacy, rimozioni")}</div></section>`}
 const undo=PFUNDO?`<div class="pfundo" role="status"><span>${esc(PFUNDO.msg)}</span><button type="button" class="pflink" data-pf="undo">Annulla</button></div>`:"";
 const keep=(b.querySelector(".pftabs")||{}).scrollLeft||0;
 const foc=document.activeElement&&b.contains(document.activeElement)?document.activeElement.closest("[data-pt]"):null;
 b.innerHTML=head+`<div class="pfpanel" id="pfp" role="tabpanel" aria-labelledby="pft-${PFTAB}">${body}</div>`+undo;if(PFTAB==="anno")annoDisegna();{const f=b.querySelector(".pffil");if(f)f.addEventListener("toggle",()=>{PFFIL=f.open})}
 {const T=b.querySelector(".pftabs"),t=T.querySelector("[aria-selected=true]");T.scrollLeft=keep;if(t.offsetLeft-T.offsetLeft<T.scrollLeft||t.offsetLeft-T.offsetLeft+t.offsetWidth>T.scrollLeft+T.clientWidth)T.scrollLeft=t.offsetLeft-T.offsetLeft-40}
 if(foc){const t=b.querySelector(`.pftabs [data-pt="${PFTAB}"]`);if(t)t.focus()}}
function pfUndo(msg,restore){clearTimeout(pfUndo.t);PFUNDO={msg,restore};pfUndo.t=setTimeout(()=>{PFUNDO=null;if(curPage==="profilo")renderProfile()},7000)}
/* temi speciali a tempo (js/jhtv-temi.js): solo per chi ha fatto l'accesso */
function pfTemi(){const D=jhTemi.disponibili();if(!D.length)return"";const on=jhTemi.entrato(),ora=jhTemi.attuale(),card=(t,n)=>`<button type="button" class="tmc" data-pf="tema" data-t="${t}" aria-pressed="${ora===t}"${on||!t?"":" disabled"}><i aria-hidden="true"></i><span><b>${n}</b><small>${ora===t?"In uso":""}</small></span></button>`;
 return`<section class="pfsec" id="temi"><h3>Temi speciali</h3>${on?"":'<div class="tmlog"><span><b>Sono riservati agli utenti registrati.</b> Accedi con Google, è gratis, e scegli il tuo.</span><button type="button" class="pfb pri" data-pf="entra">Vai all\'accesso</button></div>'}
 ${D.map((g,i)=>{const f=new Date(jhTemi.fine(g)-1);return`<div class="tmgr"><h4>${jhTemi.G[g].nome}</h4><p>Fino al ${f.getDate()} ${MESI[f.getMonth()]} ${f.getFullYear()}, poi tornano i colori di JH TV.</p><div class="tmg">${i?"":card("","JH TV")}${jhTemi.G[g].temi.map(([t,n])=>card(t,n)).join("")}</div></div>`}).join("")}</section>`}
addEventListener("jh-tema",()=>{themeApply(themeGet());if(curPage==="profilo"&&PFTAB==="imp")renderProfile();try{avvBadge()}catch(e){}});
function pfTab(k){PFTAB=k;try{localStorage.setItem("jh_pftab",k)}catch(e){}renderProfile()}
document.getElementById("profilo").addEventListener("change",e=>{if(e.target.matches("[data-ps]")){const k=e.target.dataset.ps,v=e.target.value;if(k==="d")PFDUR=v;else if(k==="c")PFCAT=v;else PFSORT=v;renderProfile();const s=document.querySelector(`#profBody [data-ps="${k}"]`);if(s)s.focus()}});
document.getElementById("profilo").addEventListener("keydown",e=>{const t=e.target.closest(".pftabs [data-pt]");if(!t||!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;e.preventDefault();e.stopPropagation();
 const K=PFTABS.map(x=>x[0]),i=K.indexOf(t.dataset.pt);const j=e.key==="Home"?0:e.key==="End"?K.length-1:(i+(e.key==="ArrowRight"?1:-1)+K.length)%K.length;pfTab(K[j])});
document.getElementById("profilo").addEventListener("click",e=>{
 const tb=e.target.closest("[data-pt]");if(tb){pfTab(tb.dataset.pt);return}
 const pf=e.target.closest("[data-pf]");if(pf){const v=pf.dataset.pf;
  if(v.startsWith("theme:"))themeSet(v.slice(6));else if(v==="cc")setA11y("cc",!A11Y.cc);else if(v==="risp"){const on=!risp();try{localStorage.setItem("jh_risp",on?"1":"0")}catch(e){}document.documentElement.classList.toggle("risp",on);PH.rows="";toast(on?"Risparmio dati attivo":"Risparmio dati spento")}else if(v==="a11y"){try{a11yP.classList.add("on")}catch(e){}}
  else if(v==="clear"){if(confirm("Cancellare tutta la cronologia? Se hai fatto l'accesso, sparisce anche dagli altri dispositivi.")){try{localStorage.removeItem("jh_od")}catch(e){}if(window.jhHistClear)window.jhHistClear();toast("Cronologia cancellata")}}
  else if(v==="clearlist"){if(confirm("Svuotare «La mia lista»?")){mySave([]);toast("Lista svuotata")}}
  else if(v==="inst"){document.getElementById("inst").click();return}else if(v==="share"){document.getElementById("share").click();return}
  else if(v==="del"){const L0=myList(),it=odFind(pf.dataset.v);mySave(L0.filter(x=>x!==pf.dataset.v));pfUndo("«"+phT(it?it.title:"Titolo")+"» tolto dalla lista",()=>mySave(L0))}
  else if(v==="gone"){const L0=myList();mySave(L0.filter(x=>odFind(x)));pfUndo("Titoli non disponibili tolti",()=>mySave(L0))}
  else if(v==="hide"){const P=odProg(),x=P[pf.dataset.v];if(x){const old=Object.assign({},x);P[pf.dataset.v]=Object.assign({},x,{t:x.d,at:Date.now()});try{localStorage.setItem("jh_od",JSON.stringify(P))}catch(e){}
    const it=odFind(pf.dataset.v);pfUndo("«"+phT(it?it.title:"Video")+"» tolto da Continua a guardare",()=>{const Q=odProg();Q[pf.dataset.v]=Object.assign(old,{at:Date.now()});try{localStorage.setItem("jh_od",JSON.stringify(Q))}catch(e){}})}}
  else if(v==="rem"){const it=odFind(pf.dataset.v);remToggle({vid:pf.dataset.v,at:+pf.dataset.at,t:pf.dataset.t||(it?phT(it.title):""),ch:pf.dataset.ch})}
  else if(v==="tema"){const t=pf.dataset.t;if(jhTemi.scegli(t))toast(t?"Tema «"+pf.querySelector("b").textContent+"» attivo":"Sei tornato ai colori di JH TV");return}
  else if(v==="temi"){pfTab("imp");const s=document.getElementById("temi");if(s)s.scrollIntoView({block:"start"});return}
  else if(v==="entra"){const a=document.getElementById("accBox"),b=a&&a.querySelector("button");if(a)a.scrollIntoView({block:"center"});if(b)b.focus({preventScroll:true});return}
  else if(v==="cont"||v==="anno"){pfTab(v);scrollTo(0,0);return}
  else if(v==="annosh"){annoShare();return}
  else if(v==="serata"){seOpen(0);return}
  else if(v==="auto"){const L=remList(),x=L.find(r=>(r.vid||"")===pf.dataset.v&&r.at===+pf.dataset.at);if(x){x.auto=!x.auto;remSave(L);renderProfile();const f=document.querySelector(`#profBody [data-pf=auto][data-at="${pf.dataset.at}"][data-v="${pf.dataset.v}"]`);if(f)f.focus({preventScroll:true})}return}
  else if(v==="notif"){avvAttiva();return}
  else if(v==="notiftest"){notif("JH TV",{body:"Gli avvisi funzionano: li vedrai così.",icon:"icon.png",tag:"jh-prova",data:{url:"./#profilo"}}).then(ok=>toast(ok?"Notifica inviata: se non la vedi, controlla che il telefono o il computer non sia in Non disturbare.":"Il browser non ha mostrato la notifica."));return}
  else if(v==="unrem"){const L=remList(),x=L.find(r=>(r.vid||"")===pf.dataset.v&&r.at===+pf.dataset.at);remSave(L.filter(r=>r!==x));if(x)pfUndo("Promemoria tolto",()=>{delete x.pid;remSave(remList().concat(x));if(avvOn())remPush(x)})}
  else if(v==="rand"){const L=pfFil(myList().map(x=>odFind(x)).filter(Boolean));if(L.length){const it=L[Math.floor(Math.random()*L.length)];toast("Stasera: "+phT(it.title));odOpen(it.vid);return}}
  else if(v==="add"){myToggle(pf.dataset.v)}
  else if(v==="shlist"){pfShareList();return}
  else if(v==="shadd"){const L0=myList(),N=PFSHARE.filter(x=>odFind(x)&&!L0.includes(x));mySave(N.concat(L0));pfShareEnd();toast(N.length===1?"1 titolo aggiunto alla tua lista":N.length+" titoli aggiunti alla tua lista")}
  else if(v==="shno")pfShareEnd();
  else if(v==="ics"){const x=remList().find(r=>(r.vid||"")===pf.dataset.v&&r.at===+pf.dataset.at);if(x)pfIcs(x);return}
  else if(v==="favch"){const c=pf.dataset.v;toast(favChToggle(c)?CHS[c].name+" è tra i preferiti":CHS[c].name+" tolto dai preferiti")}
  else if(v==="unfol"){const F=pfFollow(),k=pf.dataset.v,nm=F[k];delete F[k];try{localStorage.setItem("jh_follow",JSON.stringify(F))}catch(e){}pfUndo("Non segui più "+nm,()=>{const G=pfFollow();G[k]=nm;try{localStorage.setItem("jh_follow",JSON.stringify(G))}catch(e){}})}
  else if(v==="nofil"){PFCAT="";PFDUR=""}
  else if(v==="undo"){if(PFUNDO){PFUNDO.restore();PFUNDO=null;clearTimeout(pfUndo.t);toast("Ripristinato")}}
  renderProfile();return}
 const b=e.target.closest("[data-pa]");if(!b)return;if(b.dataset.pa==="play"){if(odFind(b.dataset.v))odOpen(b.dataset.v)}else if(b.dataset.pa==="live")phGoLive(b.dataset.ch)});
/* ===== Home v2 (14/12/2026): guida rapida dei canali, Scelti per te, In arrivo con promemoria, frecce e scorrimento automatico ===== */
/* palinsesto di un canale da oggi a domani, senza spot: [programma, fine] in minuti da mezzanotte */
function phDue(c){const t=new Date();t.setDate(t.getDate()+1);let L=[];try{L=buildToday(null,c).concat(buildToday(t,c).map(p=>{const q=p.slice();q[5]+=1440;return q}).filter(q=>q[5]>=1440));L=tgMerge(L)}catch(e){}const E=epgEnds(L);return L.map((q,i)=>[q,E[i]]).filter(([q])=>q[1]&&!isSpot(q))}
const phOra=m=>hhmm(((Math.round(m)%1440)+1440)%1440),phAt=m=>new Date().setHours(0,0,0,0)+m*60000;
const phBell=(q,ch,cls,tx)=>{const k=q[3]||q[1],at=phAt(q[5]),on=remHas(k,at);return`<button type="button" class="${cls}" data-pa="rem" data-k="${esc(k)}" data-at="${at}" data-t="${esc(oaClean(q[1]))}" data-ch="${ch}" aria-pressed="${on}">${tx(on)}</button>`};
/* I canali: cosa c'è adesso, quanto manca e cosa viene dopo */
function phNow(){const n=new Date(),now=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;
 return`<section class="phrow phnow" id="ph-now" aria-labelledby="phh-now"><div class="phrh"><h3 id="phh-now">Adesso sui canali</h3><button type="button" class="phall" data-pa="page" data-k="jhtv">Guida TV<svg aria-hidden="true"><use href="#i-chev"/></svg></button></div><div class="phng">${CHORD.map(c=>{
  const L=phDue(c),o=L.find(([q,e])=>q[5]<=now&&e>now),x=L.find(([q])=>q[5]>now),q=o?o[0]:null;
  return`<div class="phn"><button type="button" class="phnb" data-pa="live" data-ch="${c}"><span class="phth${q&&q[3]?"":" noimg c-"+c}">${phImg(q&&q[3])}${o?`<span class="phpb"><i style="width:${Math.round((now-q[5])/(o[1]-q[5])*100)}%"></i></span>`:""}</span><span class="phnt"><em class="phcp c-${c}">${CHNUM[c]} · ${esc(CHS[c].name)}</em><b>${esc(q?phT(oaClean(q[1])):"Tra poco")}</b><small>${o?tgSempre(q)?"Sempre in onda":"Fino alle "+phOra(o[1]):x?"Inizia alle "+phOra(x[0][5]):""}</small></span></button>${x?phBell(x[0],c,"phnx",on=>`<span><small>${phOra(x[0][5])}</small> ${esc(phT(oaClean(x[0][1])))}</span><svg aria-hidden="true"><use href="#i-bell${on?"on":""}"/></svg><span class="sr">, ${on?"promemoria attivo":"attiva il promemoria"}</span>`):""}</div>`}).join("")}</div></section>`}
/* La serata di JH TV: il film di prima serata in grande e gli altri orari accanto */
function phSera(){const t=tonight("jhtv");if(!t)return"";const n=new Date(),now=n.getHours()*60+n.getMinutes(),off=t.day*1440;
 /* un film che riprende dopo il TG non è un altro programma */
 const D=phDue("jhtv"),P=D.map(x=>x[0]),S=D.filter(([p,e])=>p[3]&&!(tgOffset(p)>0&&p[5]>now)&&p[5]>=off+1140&&p[5]<off+1500&&e>now);let q=t.q.slice();q[5]+=off;
 /* già cominciato: è in apertura e fra i canali, qui conviene il prossimo film */
 const dopo=t.live&&S.find(([p])=>p[5]>now&&tgFilm(P,p).sec>=3000);if(dopo){q=dopo[0];t.live=false}
 const it=odFind(q[3])||(LIB||[]).find(x=>x.vid===q[3])||{dur:q[6]},L=S.filter(([p])=>p[3]!==q[3]).slice(0,4),apri=p=>odFind(p[3])?`data-pa="info" data-v="${esc(p[3])}"`:'data-pa="guide"';
 return`<section class="phrow phsera" id="ph-stasera" aria-labelledby="phh-stasera"><div class="phrh"><h3 id="phh-stasera">${t.day?"Domani sera":"Stasera"} su JH TV</h3><button type="button" class="phall" data-pa="serata">Componi la tua serata<svg aria-hidden="true"><use href="#i-chev"/></svg></button></div><div class="phsg"><article class="phsf"><span class="phth">${phImg(q[3],1)}</span><div class="phsx"><p class="phso">${t.live?"In onda adesso":(t.day?"Domani":"Stasera")+" alle "+phOra(q[5])}</p><h4>${esc(phT(oaClean(q[1])))}</h4><p class="phmeta">${phMeta({kind:"od",title:q[1],it})}</p>${it.plot?`<p class="phsp2">${esc(it.plot)}</p>`:""}
  <div class="phbtns">${t.live?'<button type="button" class="phgo" data-pa="live" data-ch="jhtv">Guarda in diretta</button>':phBell(q,"jhtv","phgo",on=>on?"Promemoria attivo":"Ricordamelo")}<button type="button" class="phinf" ${apri(q)}>Dettagli</button></div></div></article>
  ${L.length?`<ol class="phsl">${L.map(([p,e])=>`<li><button type="button" ${p[5]<=now?'data-pa="live" data-ch="jhtv"':apri(p)}><time>${phOra(p[5])}</time><b>${esc(phT(oaClean(p[1])))}</b>${p[5]<=now?"<small>In onda</small>":""}</button></li>`).join("")}</ol>`:""}</div></section>`}
/* Scelti per te: dai generi che guardi e salvi di più, senza dati inviati */
function phForYou(all){const p=odProg(),my=myList();const w={};const add=(it,k)=>(it.cats||[]).forEach((c,i)=>{w[c]=(w[c]||0)+k/(i+1)});
 Object.keys(p).forEach(v=>{const it=odFind(v);if(it)add(it,p[v].d&&p[v].t/p[v].d>.6?3:2)});my.forEach(v=>{const it=odFind(v);if(it)add(it,2)});
 if(!Object.keys(w).length)return[];const seen=new Set(Object.keys(p).concat(my));
 return all.filter(it=>!seen.has(it.vid)&&!serKey(it)&&it.dur>=600).map(it=>({it,s:(it.cats||[]).reduce((a,c,i)=>a+(w[c]||0)/(i+1),0)+(pubDn(it)>=dnum(new Date())-14?.5:0)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s||h32(a.it.vid)-h32(b.it.vid)).slice(0,15).map(x=>x.it)}
/* In arrivo: prime visioni e programmi di stasera e domani, con promemoria */
/* carosello principale: avanza da solo, si ferma quando lo tocchi o ci passi sopra */
let phAuto=null,phPauseT=0;function phAutoGo(){clearInterval(phAuto);if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;phAuto=setInterval(()=>{const box=document.getElementById("phHero");if(curPage!=="home"||document.hidden||!box||PH.stop||Date.now()<phPauseT||box.matches(":hover")||box.contains(document.activeElement))return;const cs=[...box.querySelectorAll(".phc")];if(cs.length<2)return;const i=(PH.act+1)%cs.length;box.scrollTo({left:i?cs[i].offsetLeft-(box.clientWidth-cs[i].clientWidth)/2:0,behavior:"smooth"})},7000)}
["pointerdown","wheel","touchstart","keydown"].forEach(ev=>document.getElementById("phHero").addEventListener(ev,()=>{phPauseT=Date.now()+20000},{passive:true}));
phAutoGo();
{const b=document.getElementById("phPause");if(matchMedia("(prefers-reduced-motion: reduce)").matches)b.hidden=true;b.addEventListener("click",()=>{PH.stop=!PH.stop;b.setAttribute("aria-pressed",PH.stop);b.textContent=PH.stop?"▶":"❚❚"})}
/* frecce per le righe e per il carosello (computer e Smart TV) */
document.getElementById("phome").addEventListener("click",e=>{const b=e.target.closest("[data-scr]");if(!b)return;e.stopPropagation();const sc=b.dataset.scr==="hero"?document.getElementById("phHero"):b.closest(".phrow").querySelector(".phs");if(!sc)return;phPauseT=Date.now()+20000;sc.scrollBy({left:(+b.dataset.dir)*sc.clientWidth*.85,behavior:"smooth"})},true);
/* la Home ricorda dove eri arrivato */
let phScroll=0;addEventListener("scroll",()=>{if(curPage==="home")phScroll=scrollY},{passive:true});
function phRestore(){if(phScroll>0)setTimeout(()=>window.scrollTo({top:phScroll}),60)}
function phHH(){const h=document.querySelector("header#top");document.documentElement.style.setProperty("--hh",(innerWidth>760&&h?h.offsetHeight:0)+"px")}addEventListener("resize",phHH);try{new ResizeObserver(phHH).observe(document.querySelector("header#top"))}catch(e){}
setInterval(()=>{if(curPage==="home"&&LIB&&PH.sig!==LIBSIG){PH.rows=PH.live="";PH.my=PH.fy=null;phRender()}},1500);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.body.classList.contains("hsearching")){document.body.classList.remove("hsearching")}});
document.addEventListener("click",e=>{if(document.body.classList.contains("hsearching")&&!e.target.closest("header#top")&&!e.target.closest(".tabbar"))document.body.classList.remove("hsearching")});
const drawer=document.getElementById("drawer"),hamb=document.getElementById("hamb");
function openDrawer(){drawer.hidden=false;requestAnimationFrame(()=>drawer.classList.add("open"));hamb.setAttribute("aria-expanded","true");document.body.classList.add("noscroll");
 document.getElementById("dinst").hidden=document.getElementById("inst").hidden;document.querySelectorAll(".dch a").forEach(a=>a.classList.toggle("on",a.dataset.ch===CH));
 setTimeout(()=>{const a=drawer.querySelector(".dnav a.on")||drawer.querySelector(".dnav a");a&&a.focus()},60)}
function closeDrawer(silent){if(drawer.hidden)return;drawer.classList.remove("open");hamb.setAttribute("aria-expanded","false");document.body.classList.remove("noscroll");setTimeout(()=>{drawer.hidden=true},250);if(!silent)hamb.focus()}
hamb.addEventListener("click",()=>drawer.hidden?openDrawer():closeDrawer());
drawer.addEventListener("click",e=>{if(e.target.closest("[data-dclose]")){closeDrawer();return}const a=e.target.closest("[data-dact]");if(a){const k=a.dataset.dact;closeDrawer(true);setTimeout(()=>{document.getElementById(k==="a11y"?"a11yb":k==="inst"?"inst":"share").click()},260);return}
 const l=e.target.closest(".dnav a");if(l&&l.getAttribute("href")===location.hash){e.preventDefault();closeDrawer(true);window.scrollTo({top:0,behavior:"smooth"})}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!drawer.hidden)closeDrawer()});
window.addEventListener("hashchange",route);route();

/* Chi siamo: numeri e cosa va in onda ora sui canali */
function chiUpdate(){try{if(!LIB||!LIB.length)return;const L=LIB.filter(it=>it.vid);document.getElementById("cn1").textContent=CHORD.length;document.getElementById("cn2").textContent=L.length;
 const ch=new Set();L.forEach(it=>{const m=String(it.sub||"").match(/da (.+)$/);if(m)ch.add(m[1].split(/ e | · /)[0].trim().toLowerCase())});document.getElementById("cn3").textContent=ch.size||"—";
 document.querySelectorAll("[data-cnow]").forEach(a=>{const o=gOn(a.dataset.cnow);if(!o)return;const im=a.querySelector("img"),v=o.q[3];if(v&&!im.src.includes(v)){im.src="https://i.ytimg.com/vi/"+v+"/mqdefault.jpg";im.hidden=false}
  a.querySelector("i").textContent=(o.soon?"Tra poco: ":"In onda ora: ")+gTitle(o.q)})}catch(e){}}
setTimeout(chiUpdate,2500);setInterval(chiUpdate,60000);
/* Canale attivo: marchio, selettore e "ora sull'altro canale" */
(function(){try{if(localStorage.getItem("jh_bugw")!=="0")document.documentElement.classList.add("bug-white")}catch(e){document.documentElement.classList.add("bug-white")}})();
(function(){document.documentElement.classList.add("ch-"+CH);document.querySelectorAll(".chsw a").forEach(a=>{const on=a.dataset.ch===CH;a.classList.toggle("on",on);if(on)a.setAttribute("aria-current","page")});
 if(CH==="news"){document.title="JH NEWS · JH TV";const b=document.querySelector(".brandline");if(b)b.innerHTML='JH NEWS <span>· l\'informazione di JH STUDIOS</span>'}
 if(CH==="azione"){document.title="JH Azione · JH TV";const b=document.querySelector(".brandline");if(b)b.innerHTML='JH Azione <span>· il canale d\'azione di JH TV</span>';
  const h=document.querySelector("#jhtv .epgh h2");if(h)h.textContent="Il palinsesto di JH Azione"}
 if(CH==="avventura"){document.title="JH Avventura · JH TV";const b=document.querySelector(".brandline");if(b)b.innerHTML='JH Avventura <span>· il canale dell\'avventura di JH TV</span>';
  const h=document.querySelector("#jhtv .epgh h2");if(h)h.textContent="Il palinsesto di JH Avventura"}
 if(CH==="crime"){document.title="JH Crime · JH TV";const b=document.querySelector(".brandline");if(b)b.innerHTML="JH Crime <span>· inchieste, documentari e film crime</span>";const h=document.querySelector("#jhtv .epgh h2");if(h)h.textContent="Il palinsesto di JH Crime"}
 if(CH==="commedia"){document.title="JH Commedia · JH TV";const b=document.querySelector(".brandline");if(b)b.innerHTML='JH Commedia <span>· il canale della commedia di JH TV</span>';const h=document.querySelector("#jhtv .epgh h2");if(h)h.textContent="Il palinsesto di JH Commedia"}
 if(CH==="animazione"){document.title="JH Animazione · JH TV";const b=document.querySelector(".brandline");if(b)b.innerHTML='JH Animazione <span>· il canale dell\'animazione di JH TV</span>';const h=document.querySelector("#jhtv .epgh h2");if(h)h.textContent="Il palinsesto di JH Animazione"}
 const keep=()=>{const q=CH==="azione"?"?ch=azione":"";document.querySelectorAll('a[href^="./?app=1"]').forEach(a=>{})};keep()})();
