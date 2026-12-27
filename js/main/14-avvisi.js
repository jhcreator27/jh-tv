/* ===== Avvisi (25/12/2026): campanella, novità di chi segui, promemoria, programmi persi, notifiche. Tutto in Profilo › Avvisi ===== */
/* notifica del browser: su Android «new Notification» è vietato, si passa dal service worker */
async function notif(t,o){try{const r=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();if(r)await r.showNotification(t,o);else new Notification(t,o);return true}catch(e){return false}}
const avvOn=()=>"Notification"in window&&Notification.permission==="granted";
function avvSeen(){try{return JSON.parse(localStorage.getItem("jh_avv")||"[]")}catch(e){return[]}}
/* le novità: k = chiave per sapere se è già stata vista */
function avvItems(){const now=Date.now(),my=myList(),tv=my.length?pfOnTv():{},fo=pfFollow(),g=dnum(new Date()),R=[];
 remList().filter(r=>r.at<=now&&r.at+((odFind(r.vid)||{}).dur||3600)*1000>now).forEach(r=>R.push({k:"r"+r.vid+r.at,v:r.vid,t:phT(r.t||"Programma"),s:"Il tuo promemoria: in onda ora su "+(CHS[r.ch]||CHS.jhtv).name,b:`data-pa="live" data-ch="${esc(r.ch||"jhtv")}"`,l:"Guarda"}));
 my.forEach(v=>{const x=tv[v];if(x&&x.live&&odFind(v)&&!R.some(r=>r.v===v))R.push({k:"v"+v+g+x.st,v,t:phT(odFind(v).title),s:"Dalla tua lista: in onda ora su "+CHS[x.ch].name,b:`data-pa="live" data-ch="${x.ch}"`,l:"Guarda"})});
 (window.JHDIR||[]).forEach(d=>R.push(d));
 ORIGINALS.filter(o=>ogW().includes(o.key)&&(ORIG[o.key]||[]).length).forEach(o=>R.push({k:"o"+o.key,v:ORIG[o.key][0].vid,t:o.name,s:"È uscito: ci avevi chiesto di avvisarti",h:"#originals",l:"Apri"}));
 phOD().filter(it=>pubDn(it)>=g-14&&pfBy(it,fo)).sort((a,b)=>pubDn(b)-pubDn(a)).slice(0,8).forEach(it=>R.push({k:"n"+it.vid,v:it.vid,t:phT(it.title),s:"Nuovo video di "+pfBy(it,fo),b:`data-pa="play" data-v="${esc(it.vid)}"`,l:"Guarda"}));
 if(annoFin()&&annoDati(annoFin()).n>2)R.push({k:"anno"+annoFin(),v:"",t:"Il tuo "+annoFin()+" su JH TV",s:"Quanto hai guardato, cosa e quando",b:'data-pf="anno"',l:"Scopri"});
 if(jhTemi.entrato()&&jhTemi.disponibili().length&&!jhTemi.attuale())R.push({k:"temi27",v:"",t:"Nuovi temi per il tuo JH TV",s:"Sette stili a tempo, solo per chi è registrato",b:'data-pf="temi"',l:"Scegli"});
 return R}
let avvDette=null;
function avvBadge(){if(!LIB)return;const S=avvSeen(),I=avvItems(),n=I.filter(x=>!S.includes(x.k)).length;
 document.querySelectorAll("[data-avv]").forEach(b=>{b.querySelector("em").textContent=n>9?"9+":n||"";b.setAttribute("aria-label",n?"Avvisi: "+n+(n===1?" nuovo":" nuovi"):"Avvisi")});
 document.querySelector('.tabbar [data-tab="profilo"]').classList.toggle("avdot",n>0);
 /* un creator che segui va in diretta mentre JH TV è in un'altra scheda */
 const D=I.filter(x=>x.live);if(avvDette&&document.hidden&&avvOn())D.filter(x=>!avvDette.has(x.k)).forEach(x=>notif(x.s,{body:x.t,icon:"icon.png",tag:x.k,data:{url:x.h}}));avvDette=new Set(D.map(x=>x.k))}
function avvStato(){const N="Notification"in window,p=N?Notification.permission:"",ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1),
 come=window.jhPushOk?"Ti avvisiamo 5 minuti prima, anche a sito chiuso.":"Ti avvisiamo 5 minuti prima se JH TV è aperta, anche in un'altra scheda. A sito chiuso usa il calendario.";
 const [t,s,b]=p==="granted"?["Notifiche attive",come,["notiftest","Fai una prova"]]:p==="denied"?["Le notifiche sono bloccate","Per riattivarle apri le impostazioni del sito, dal simbolo accanto all'indirizzo. Intanto puoi mettere i programmi nel calendario."]
  :N?["Le notifiche sono spente",come,["notif","Attiva le notifiche"]]:ios?["Su iPhone e iPad serve l'app","Aggiungi JH TV alla schermata Home: aprendola da lì puoi attivare le notifiche.",["inst","Come si fa"]]:["Questo browser non riceve notifiche","Per non perdere un programma, mettilo nel calendario."];
 return`<div class="avst${p==="granted"?" on":""}"><svg aria-hidden="true"><use href="#i-bell${p==="granted"?"on":""}"/></svg><span><b>${t}</b><small>${s}</small></span>${b?`<button type="button" class="pfb${b[0]==="notiftest"?"":" pri"}" data-pf="${b[0]}">${b[1]}</button>`:""}</div>`}
const avvRem=(v,at,ch,t)=>{const on=remHas(v,at);return`<button type="button" class="pfb${on?" on":""}" data-pf="rem" data-v="${esc(v)}" data-at="${at}" data-ch="${ch}" data-t="${esc(t)}" aria-pressed="${on}">${on?"✓ Ti avviso":"Ricordamelo"}</button>`};
const avvQuando=at=>{const d=new Date(at);return pfDay(at)+" alle "+hhmm(d.getHours()*60+d.getMinutes())};
/* passati da meno di due giorni: si recuperano On Demand o alla replica */
function avvPersi(){const now=Date.now(),R=[],S=new Set();let X=null;for(const r of remList().sort((a,b)=>b.at-a.at)){const it=odFind(r.vid);if(!r.vid||S.has(r.vid)||r.at+((it||{}).dur||3600)*1000>now)continue;S.add(r.vid);
  if(it){R.push([r,`<button type="button" class="pfb" data-pa="play" data-v="${esc(r.vid)}">Guarda</button>`,"Disponibile On Demand"]);continue}
  try{X=X||esIndex()}catch(e){X=[]}const n=X.find(a=>a.p[3]===r.vid&&a.at>now);if(n)R.push([r,avvRem(r.vid,n.at,n.ch,r.t||""),"Replica: "+avvQuando(n.at)+" su "+CHS[n.ch].name])}return R.slice(0,6)}
function avvHtml(lista){const S=avvSeen(),I=avvItems(),N=avvHtml.nu=avvHtml.nu||new Set();I.forEach(x=>{if(!S.includes(x.k))N.add(x.k)});
 const nuove=I.map(x=>x.k).filter(k=>!S.includes(k));if(nuove.length)try{localStorage.setItem("jh_avv",JSON.stringify(nuove.concat(S).slice(0,200)))}catch(e){}
 const riga=(v,t,s,btn,nu)=>`<li>${v?phImg(v):'<img src="logo-bug.png" alt="">'}<span><b>${nu?'<em class="avnu">Nuovo</em> ':""}${esc(t)}</b><small>${esc(s)}</small></span>${btn}</li>`,sez=(t,L)=>L.length?`<section class="pfon"><h3>${t}</h3><ul>${L.join("")}</ul></section>`:"";
 const sera=CHORD.map(c=>tonight(c)&&Object.assign({c},tonight(c))).filter(x=>x&&!x.live).sort((a,b)=>a.at-b.at);
 return avvStato()+sez("Novità per te",I.map(x=>riga(x.v,x.t,x.s,x.h?`<a class="pfb" href="${esc(x.h)}">${x.l}</a>`:`<button type="button" class="pfb${x.l==="Guarda"&&x.k[0]!=="n"?" pri":""}" ${x.b}>${x.l}</button>`,N.has(x.k))))
  +`<section class="avrem"><div class="avremh"><h3>I tuoi promemoria</h3><button type="button" class="pfb" data-pf="serata">Componi una serata</button></div>${lista||'<p class="bkn">Nessun promemoria: scegli un programma qui sotto o nella <a href="#jhtv">Guida TV</a>.</p>'}</section>`
  +sez("Te li sei persi?",avvPersi().map(([r,b,s])=>riga(r.vid,phT(r.t||"Programma"),s,b)))
  +sez("La prima serata dei canali",sera.map(x=>riga(x.q[3],phT(oaClean(x.q[1])),avvQuando(x.at)+" su "+CHS[x.c].name,avvRem(x.q[3],x.at,x.c,phT(oaClean(x.q[1]))))))}
async function avvAttiva(){let p="";try{p=await Notification.requestPermission()}catch(e){}
 if(p==="granted"){toast("Notifiche attive");remList().filter(r=>!r.pid&&r.at>Date.now()).forEach(remPush)}renderProfile()}
document.addEventListener("click",e=>{if(!e.target.closest("[data-avv]"))return;pfTab("rem");scrollTo(0,0)});
addEventListener("hashchange",()=>{if(location.hash!=="#profilo")avvHtml.nu=null;avvBadge()});addEventListener("jh-dir",avvBadge);
setTimeout(avvBadge,2500);setInterval(()=>{avvBadge()},20000);
