/* JH TALK SHOW · la pagina del programma (talk.html): puntata, temi, orari di oggi, archivio. I dati arrivano da js/jhtv-talk.js. */
(function(){
"use strict";
const $=id=>document.getElementById(id),root=$("talk-archive"),box=$("talk-player"),v=box.querySelector("video"),err=box.querySelector(".talk-error");
const esc=s=>String(s??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const giorno=(d,o)=>new Intl.DateTimeFormat("it-IT",{...(o||{weekday:"long",day:"numeric",month:"long"}),timeZone:"UTC"}).format(new Date(d+"T00:00:00Z"));
const mmss=s=>{s=Math.floor(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return(h?h+":"+String(m).padStart(2,"0"):m)+":"+String(s%60).padStart(2,"0")};
const semplice=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const minuti=e=>Math.round(e.duration/60)+" min";
/* a che punto sei, puntata per puntata: resta su questo dispositivo */
const KEY="jh_talk";
const leggi=()=>{try{const x=JSON.parse(localStorage.getItem(KEY)||"{}");return x&&typeof x==="object"&&!Array.isArray(x)?x:{}}catch(e){return{}}};
const punto=e=>{const t=+leggi()[e.id]||0;return t>e.duration-45?{t:0,vista:true}:{t:t>15?t:0,vista:false}};
const salva=()=>{if(!ep||!v.currentTime)return;try{const x=leggi();x[ep.id]=Math.floor(v.currentTime);localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(Object.entries(x).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,40))))}catch(e){}};
let ep=null,da=0,tm=0,capOra=-1;
const toast=t=>{const b=$("tk-toast");b.textContent=t;b.classList.add("on");clearTimeout(tm);tm=setTimeout(()=>b.classList.remove("on"),3200)};
const link=()=>{const m=/^#(\d{4}-\d{2}-\d{2}-[a-z0-9-]{1,60})(?:&t=(\d{1,5}))?$/.exec(location.hash);return m&&{id:m[1],t:+m[2]||0}};
const puntate=()=>typeof JHTalk.available==="function"?JHTalk.available():[];

/* ---------- puntata scelta ---------- */
function scegli(e,t){
 if(ep&&ep.id!==e.id)salva();
 const cambia=!ep||ep.id!==e.id;ep=e;const p=punto(e);da=t!=null?Math.min(t,e.duration-5):p.t;
 if(cambia){v.pause();v.removeAttribute("src");v.poster=e.visualIdentity==="talk-2027"?"media/talk/studio-2027.webp":"media/talk/studio.jpg";v.load();v.controls=false;err.hidden=true;capOra=-1;$("tk-big").hidden=false}
 box.hidden=false;$("tk-title").textContent=e.title;$("tk-meta").textContent=giorno(e.date)+" · "+minuti(e)+(p.vista?" · già vista":"");$("tk-desc").textContent=e.description;box.querySelector(".tk-desc").hidden=!e.description;
 $("tk-bigt").textContent=da?"Riprendi da "+mmss(da):"Guarda la puntata";
 const C=e.chapters;$("tk-cap").hidden=!C.length;box.classList.toggle("nocap",!C.length);
 $("tk-chapters").innerHTML=C.map((c,i)=>`<li><button type="button" data-t="${c.t}"><time>${mmss(c.t)}</time><span>${esc(c.title)}</span></button></li>`).join("");
 $("tk-fonti").hidden=!e.sources.length;$("tk-fon").textContent=e.sources.length+(e.sources.length===1?" collegamento":" collegamenti");
 $("tk-src").innerHTML=e.sources.map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a><small>${esc(new URL(s.url).hostname.replace(/^www\./,""))}</small></li>`).join("");
 segna(da);condividiT();
}
function parti(t){
 if(!ep||!puntate().some(e=>e.id===ep.id))return;err.hidden=true;$("tk-big").hidden=true;v.controls=true;
 const vai=()=>{if(t!=null&&Math.abs(v.currentTime-t)>1)v.currentTime=t};
 if(!v.getAttribute("src")){v.src=ep.url;v.playbackRate=vel;v.addEventListener("loadedmetadata",()=>{v.playbackRate=vel;vai()},{once:true})}else vai();
 v.play().catch(()=>{});
}
function segna(s){if(!ep)return;let i=-1;ep.chapters.forEach((c,k)=>{if(c.t<=s+.5)i=k});if(i===capOra)return;capOra=i;
 const L=$("tk-chapters");[...L.children].forEach((li,k)=>{const b=li.firstChild;if(k===i)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current")});
 const li=L.children[i];if(li&&!v.paused&&L.scrollHeight>L.clientHeight)L.scrollTop=li.offsetTop-L.clientHeight/3}
const condividiT=()=>{const s=v.currentTime;$("tk-share").textContent=s>30?"Condividi da "+mmss(s):"Condividi"};

/* ---------- oggi in TV: stessi orari del palinsesto (js/main/01-informazione.js, TALK_PRINCIPAL e JH NEWS alle 21) ---------- */
const ORARI=[[450,"jhtv"],[753,"jhtv"],[1203,"jhtv"],[1260,"news"],[1385,"jhtv"]];
function roma(d){const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(d).map(x=>[x.type,x.value]));return{data:p.year+"-"+p.month+"-"+p.day,min:+p.hour*60+ +p.minute,exact:+p.hour*60+ +p.minute+ +p.second/60}}
function orari(){
 const n=roma(new Date()),oggi=JHTalk.forDate(n.data),dur=oggi?oggi.duration/60:35;let primo=true;
 $("tk-onmsg").textContent=oggi?"«"+oggi.title+"»":"La puntata di oggi non è ancora uscita. Questi sono gli orari di ogni giorno.";
 $("tk-on").innerHTML=ORARI.filter(([m,c])=>!(n.data==="2026-12-31"&&c==="jhtv"&&m===1385)).map(([m,c])=>{const h=String(m/60|0).padStart(2,"0")+":"+String(m%60).padStart(2,"0"),pronta=oggi&&typeof JHTalk.canAir==="function"&&JHTalk.canAir(oggi,n.data,m,c),ora=pronta&&n.exact>=m&&n.exact<m+dur+(typeof JHTalk.playoutPadding==="function"?JHTalk.playoutPadding(oggi,n.data,m,c)/60:0),pas=n.min>=m&&!ora,poi=!pas&&!ora&&primo&&(!oggi||pronta);if(ora||poi)primo=false;
  const q=m-n.min,pend=oggi?.premiereAt&&!oggi.firstTvCompletedAt,rec=c==="jhtv"&&[oggi?.recoveryAt,oggi?.recoveryRetryAt].some(t=>t&&roma(new Date(t)).min===m),st=ora?(rec?"Recupero in onda":"In onda adesso"):pend&&pas&&pronta?(rec?"Recupero da verificare":"Prima TV da verificare"):rec&&pronta&&!pas?"Recupero programmato":!pronta&&oggi?.premiereAt?(pas?"Non trasmessa":"In attesa della prima TV"):pas?"Già andata in onda":poi&&oggi?"Tra "+(q>=60?(q/60|0)+" h"+(q%60?" "+q%60+" min":""):q+" min"):"Più tardi";
  return`<li class="${ora?"ora":pas?"pas":poi?"poi":""}"><a href="./?ch=${c}#top"><time>${h}</time><b>${c==="news"?"JH NEWS":"JH TV"}</b><small>${pas&&!pronta&&!oggi?.premiereAt?"Passata":st}</small></a></li>`}).join("")}
function calendario(){
 const d=roma(new Date()).data.replace(/-/g,"");
 const t=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//JH TV//JH TALK SHOW//IT","BEGIN:VTIMEZONE","TZID:Europe/Rome","BEGIN:STANDARD","DTSTART:19701025T030000","RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU","TZOFFSETFROM:+0200","TZOFFSETTO:+0100","END:STANDARD","BEGIN:DAYLIGHT","DTSTART:19700329T020000","RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU","TZOFFSETFROM:+0100","TZOFFSETTO:+0200","END:DAYLIGHT","END:VTIMEZONE","BEGIN:VEVENT","UID:jh-talk-show-quotidiano@jhtv.eu","DTSTAMP:"+new Date().toISOString().replace(/[-:]|\.\d+/g,""),"DTSTART;TZID=Europe/Rome:"+d+"T200300","DURATION:PT40M","RRULE:FREQ=DAILY","SUMMARY:JH TALK SHOW su JH TV","URL:https://jhtv.eu/talk.html","DESCRIPTION:La puntata del giorno: https://jhtv.eu/talk.html","BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Tra 5 minuti JH TALK SHOW","TRIGGER:-PT5M","END:VALARM","END:VEVENT","END:VCALENDAR",""].join("\r\n");
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/calendar"}));a.download="jh-talk-show.ics";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000);toast("Apri il file: avviso ogni sera alle 19:58")}

/* ---------- archivio e ricerca dei temi ---------- */
function archivio(){
 const q=semplice($("tk-q").value.trim()),P=puntate(),L=$("talk-list");
 if(q.length<2){$("tk-qn").textContent="";L.className="tk-list";
  L.innerHTML=P.map(e=>{const p=punto(e),pc=p.vista?100:p.t/e.duration*100,on=ep&&ep.id===e.id;return`<article class="talk-episode${on?" on":""}"><button type="button" data-talk-id="${esc(e.id)}"${on?' aria-current="true"':""}><span class="tk-dt"><b>${giorno(e.date,{day:"numeric"})}</b>${giorno(e.date,{month:"short"})}</span><span class="tk-tx"><strong>${esc(e.title)}</strong><small>${minuti(e)}${e.chapters.length?" · "+e.chapters.length+" temi":""}${p.vista?" · Vista":p.t?" · Riprendi da "+mmss(p.t):""}</small>${pc?`<i class="tk-pg"><u style="width:${pc.toFixed(1)}%"></u></i>`:""}</span></button></article>`}).join("");return}
 const R=P.flatMap(e=>{const C=e.chapters.filter(c=>semplice(c.title).includes(q));return C.length?C.map(c=>[e,c]):semplice(e.title+" "+e.description).includes(q)?[[e,{t:0,title:e.title}]]:[]});
 $("tk-qn").textContent=R.length===1?"1 risultato":R.length+" risultati";L.className="tk-list ris";
 L.innerHTML=R.length?R.slice(0,60).map(([e,c])=>`<article><button type="button" data-talk-id="${esc(e.id)}" data-t="${c.t}"><time>${mmss(c.t)}</time><span class="tk-tx"><strong>${esc(c.title)}</strong><small>Puntata del ${giorno(e.date,{day:"numeric",month:"long"})}</small></span></button></article>`).join(""):`<p class="tk-vuoto">Nessun tema con «${esc($("tk-q").value.trim())}». Prova con una parola sola, per esempio «Palermo».</p>`}

/* ---------- disegno e comandi ---------- */
function disegna(){
 const P=puntate(),m=$("talk-status");
 if(ep&&!P.some(e=>e.id===ep.id)){v.pause();v.removeAttribute("src");v.load();box.hidden=true;ep=null}
 m.hidden=!!P.length;if(!P.length)m.textContent=JHTalk.tried()?"Le puntate non si caricano in questo momento. Riproviamo da soli tra un minuto.":"Caricamento della puntata…";
 if(P.length&&!ep){const l=link(),e=l&&P.find(x=>x.id===l.id);scegli(e||P[0],e&&l.t?l.t:null)}
 else if(ep){const e=P.find(x=>x.id===ep.id);if(e&&JSON.stringify(e)!==JSON.stringify(ep)&&v.paused&&!v.currentTime)scegli(e)}
 orari();archivio()}
let vel=1;try{vel=[1,1.25,1.5,2].includes(+localStorage.getItem("jh_talk_vel"))?+localStorage.getItem("jh_talk_vel"):1}catch(e){}
function velocita(){const s=String(vel).replace(".",",")+"×",b=$("tk-speed");b.textContent="Velocità "+s;b.setAttribute("aria-label","Velocità "+s+". Tocca per cambiare");v.playbackRate=vel}
$("tk-speed").onclick=()=>{const V=[1,1.25,1.5,2];vel=V[(V.indexOf(vel)+1)%4];try{localStorage.setItem("jh_talk_vel",vel)}catch(e){}velocita()};
$("tk-big").onclick=()=>parti(da);$("tk-retry").onclick=()=>{const t=v.currentTime||da;v.removeAttribute("src");parti(t)};$("tk-cal").onclick=calendario;
$("tk-share").onclick=async()=>{const s=Math.floor(v.currentTime),url="https://jhtv.eu/talk.html#"+ep.id+(s>30?"&t="+s:"");
 if(navigator.share)try{await navigator.share({title:"JH TALK SHOW · "+ep.title,url});return}catch(e){if(e.name==="AbortError")return}
 try{await navigator.clipboard.writeText(url);toast(s>30?"Link copiato: parte da "+mmss(s):"Link copiato")}catch(e){toast("Copia il link dalla barra degli indirizzi")}};
$("tk-q").oninput=archivio;
root.addEventListener("click",e=>{const c=e.target.closest("#tk-chapters [data-t]");if(c){parti(+c.dataset.t);segna(+c.dataset.t);if(innerWidth<900)box.scrollIntoView({block:"start"});return}
 const b=e.target.closest("[data-talk-id]");if(!b)return;const x=puntate().find(p=>p.id===b.dataset.talkId);if(!x)return;const t=b.dataset.t!=null?+b.dataset.t:null;
 if(!ep||ep.id!==x.id)scegli(x,t);history.replaceState(null,"","#"+x.id);parti(t!=null?t:v.currentTime||da);if(t==null)archivio();box.scrollIntoView({block:"start"});v.focus({preventScroll:true})});
v.addEventListener("error",()=>{if(v.getAttribute("src"))err.hidden=false});
let ult=0;v.addEventListener("timeupdate",()=>{segna(v.currentTime);if(Math.abs(v.currentTime-ult)>=5){ult=v.currentTime;salva();condividiT()}});
for(const n of["pause","seeked"])v.addEventListener(n,()=>{salva();condividiT();archivio()});v.addEventListener("play",()=>{$("tk-big").hidden=true;err.hidden=true});
addEventListener("pagehide",salva);addEventListener("hashchange",()=>{const l=link(),e=l&&puntate().find(x=>x.id===l.id);if(e){scegli(e,l.t||null);if(v.getAttribute("src"))v.currentTime=da;archivio()}});
document.addEventListener("jh-talk-update",disegna);setInterval(orari,30000);velocita();disegna();JHTalk.start();
})();
