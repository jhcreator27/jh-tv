/* Pagina Meteo di JH NEWS (meteo.html). I dati e le regole di freschezza stanno in jhmeteo.js. */
(function(){
"use strict";
const W=window.JHWeather,{fmt,dec,esc,dateKey,state,sky}=W,$=s=>document.querySelector(s),ORA=3600000;
const ora=t=>new Intl.DateTimeFormat("it-IT",{timeZone:"Europe/Rome",hour:"numeric",minute:"2-digit"}).format(new Date(t));
const soloOra=t=>+new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Rome",hour:"2-digit",hourCycle:"h23"}).format(new Date(t));
let id="palermo",scope="sicilia",ahead=0,firma="";
const q=new URLSearchParams(location.search).get("citta");
try{id=q||localStorage.getItem("jh_meteo")||id}catch(e){id=q||id}

/* alba e tramonto (formula NOAA semplificata, errore di pochi minuti) */
function sole(p,t){
 const r=Math.PI/180,g=Math.floor(t/864e5+2440587.5-2451545+.0008-p.lon/360+.5),m=g-p.lon/360,M=(357.5291+.98560028*m)%360;
 const C=1.9148*Math.sin(M*r)+.02*Math.sin(2*M*r),L=(M+C+282.9372)%360,mezzo=2451545+m+.0053*Math.sin(M*r)-.0069*Math.sin(2*L*r);
 const d=Math.asin(Math.sin(L*r)*Math.sin(23.4397*r)),w=Math.acos((Math.sin(-.833*r)-Math.sin(p.lat*r)*Math.sin(d))/(Math.cos(p.lat*r)*Math.cos(d)))/r/360;
 const ms=j=>(j-2440587.5)*864e5;return{alba:ms(mezzo-w),tramonto:ms(mezzo+w)}
}
const notte=(p,t)=>{const s=sole(p,t);return t<s.alba||t>s.tramonto};

/* icone disegnate per JH NEWS */
const SOLE='<circle class="s" cx="24" cy="24" r="9"/><path class="r" d="M24 6v5M24 37v5M6 24h5M37 24h5M11.3 11.3l3.5 3.5M33.2 33.2l3.5 3.5M36.7 11.3l-3.5 3.5M14.8 33.2l-3.5 3.5"/>',LUNA='<path class="s" d="M31 33A14 14 0 0 1 21 9a14.500 14.500 0 1 0 17 20 14 14 0 0 1-7 4z"/>';
const NUBE='<path class="n" d="M15 36a8 8 0 0 1-.6-16A11 11 0 0 1 35.500 22.400 7 7 0 0 1 34.500 36z"/>',ALTA='<g transform="translate(0 -6)">'+NUBE+"</g>";
const ICO={sole:SOLE,luna:LUNA,poco:'<g transform="translate(9 -5) scale(.8)">'+SOLE+"</g>"+NUBE,poconotte:'<g transform="translate(14 -2) scale(.7)">'+LUNA+"</g>"+NUBE,nubi:NUBE,pioggia:ALTA+'<path class="a" d="M17 35l-2 6M25 35l-2 6M33 35l-2 6"/>',temporale:ALTA+'<path class="f" d="M26 31l-7 8h5l-2 6 8-9h-5l3-5z"/>',neve:ALTA+'<path class="a" d="M17 38h.1M25 41h.1M32 38h.1"/>',nebbia:'<path class="b" d="M9 17h30M13 24h26M9 31h26M15 38h20"/>'};
function icona(label,buio){
 const k=/Temporal/.test(label)?"temporale":/Neve/.test(label)?"neve":/Precip|Piogg/.test(label)?"pioggia":/Nebb|Fosch/.test(label)?"nebbia":/^Nuvoloso/.test(label)?"nubi":/Parzial|^Poco/.test(label)?(buio?"poconotte":"poco"):/Sereno/.test(label)?(buio?"luna":"sole"):"";
 return k?`<svg class="mt-ic" viewBox="0 0 48 48" aria-hidden="true">${ICO[k]}</svg>`:'<span class="mt-ic" aria-hidden="true"></span>'
}
const parole=l=>l==="Precipitazioni"?"Pioggia":l==="Sereno / poco nuvoloso"?"Sereno o poco nuvoloso":l;

const ore=(p,now,n)=>!p.issued||W.age(p.issued,now)>=24?[]:(p.hours||[]).filter(h=>Date.parse(h.at)>now-ORA/2).slice(0,n);
const bagnata=h=>h.ww>=50||h.precip>=.2||h.prob>=55;
/* frasi utili ricavate solo dai dati presenti */
function inBreve(p,v,now){
 const o=ore(p,now,12),f=[];if(o.length>=8){
  const i=o.findIndex(bagnata);
  if(v.observed&&/Piogg|Temporal/.test(v.label))f.push("Sta piovendo: serve l’ombrello.");
  else if(i>=0)f.push(i<1?"Pioggia probabile a breve: porta l’ombrello.":`Pioggia probabile verso ${alle(o[i].at,1)}: porta l’ombrello.`);
  else if(o.every(h=>Number.isFinite(h.precip))){const m=Math.max(...o.map(h=>h.prob??0));f.push(m>=30?`Pioggia poco probabile, al massimo ${fmt(m,"%")}.`:"Niente pioggia prevista nelle prossime ore.")};
  const vm=Math.max(...o.map(h=>h.wind??0));if(vm>=38)f.push(`Vento forte, fino a ${fmt(vm)} km/h.`);
  const t=o.map(h=>h.temp).filter(Number.isFinite);if(t.length){const m=Math.min(...t);if(v.temp-m>=2)f.push(`Si scende fino a ${fmt(m)}°.`);else if(Math.max(...t)-v.temp>=2)f.push(`Si sale fino a ${fmt(Math.max(...t))}°.`)}
 }return f.join(" ")
}
const alle=(t,le)=>{const h=soloOra(t);return h===0?"mezzanotte":h===1?(le?"l’una":"all’una"):(le?"le ":"alle ")+h};
const mare=h=>h<.1?"Calmo":h<.5?"Poco mosso":h<1.25?"Mosso":h<2.5?"Molto mosso":h<4?"Agitato":h<6?"Molto agitato":"Grosso";

function adesso(p,now){
 const v=state(p,now);if(!v)return`<p class="mt-no">Per ${esc(p.region)} non ci sono dati recenti. Riprova più tardi o guarda il sito di <a href="https://www.meteoam.it/it" target="_blank" rel="noopener">MeteoAM</a>.</p>`;
 const s=sole(p,now),h=v.forecast;
 return`<div class="mt-gr">${icona(v.label,notte(p,now))}<b>${fmt(v.temp,"°")}</b><p>${esc(parole(v.label))}</p></div><div class="mt-det"><p class="mt-brv">${esc(inBreve(p,v,now))}</p><dl><div><dt>Vento</dt><dd>${fmt(v.wind," km/h")} ${W.direction(v.dir)}</dd></div><div><dt>Pioggia, probabilità</dt><dd>${fmt(h?.prob,"%")}</dd></div><div><dt>Alba</dt><dd>${ora(s.alba)}</dd></div><div><dt>Tramonto</dt><dd>${ora(s.tramonto)}</dd></div></dl><p class="mt-src">${v.observed?"Misurato":"Stimato"} a ${esc(p.place)} alle ${ora(v.at)}${v.stale?", dato non recente":""}<button type="button" id="mw-condividi">Condividi</button></p></div>`
}
function striscia(p,now){
 const o=ore(p,now,24);if(!o.length)return'<p class="mt-no">Previsioni orarie non disponibili in questo momento.</p>';
 const t=o.map(h=>h.temp).filter(Number.isFinite),a=Math.min(...t),b=Math.max(...t);let g=dateKey(new Date(now));
 return`<ol class="mt-ore" tabindex="0" aria-label="Previsioni ora per ora">${o.map((h,i)=>{const k=dateKey(new Date(h.at)),nuovo=k!==g;g=k;const v=i?null:state(p,now),c=v?v.label:sky(h),l=parole(c);return`<li${nuovo?' class="dom"':""}><time>${nuovo?"Domani":i?soloOra(h.at):"Ora"}</time><span title="${esc(l)}">${icona(c,notte(p,Date.parse(h.at)))}<em class="mt-sr">${esc(l)}</em></span><i style="--y:${b>a?((b-h.temp)/(b-a)).toFixed(2):.5}">${fmt(v?v.temp:h.temp,"°")}</i><small>${h.prob>=15?fmt(h.prob,"%"):""}</small></li>`}).join("")}</ol><p class="mt-nota">In blu la probabilità di pioggia, quando supera il 15%.</p>`
}
function giorni(p,now){
 const oggi=dateKey(new Date(now)),d=!p.issued||W.age(p.issued,now)>=24?[]:(p.days||[]).filter(x=>x.date>=oggi);if(!d.length)return'<p class="mt-no">Previsioni dei prossimi giorni non disponibili in questo momento.</p>';
 const a=Math.min(...d.map(x=>x.min)),b=Math.max(...d.map(x=>x.max)),r=Math.max(1,b-a),dom=dateKey(new Date(now+864e5));
 return`<ol class="mt-gio">${d.map(x=>{const l=sky({ww:x.precip>=.3||!(x.ww>=50)?x.ww:null,cloud:x.cloud}),n=x.date===oggi?"Oggi":x.date===dom?"Domani":new Intl.DateTimeFormat("it-IT",{weekday:"long",day:"numeric",timeZone:"UTC"}).format(new Date(x.date+"T12:00Z"));return`<li><b>${n}</b><span class="mt-ci">${icona(l)}<em>${esc(parole(l))}</em></span><small>${x.prob>=15?fmt(x.prob,"%"):""}</small><span class="mt-bar"><u>${fmt(x.min,"°")}</u><s aria-hidden="true"><i style="left:${((x.min-a)/r*100).toFixed(0)}%;right:${((b-x.max)/r*100).toFixed(0)}%"></i></s><strong>${fmt(x.max,"°")}</strong></span></li>`}).join("")}</ol><p class="mt-nota">Minima e massima di ogni giorno. Per oggi contano solo le ore che restano.</p>`
}
function mappa(items,now){
 const sic=scope==="sicilia",box=sic?"110 112 600 392":{nord:"60 30 560 330",centro:"230 190 380 260",sud:"150 330 620 330"}[scope];
 const k=+box.split(" ")[2]/600;
 return`<svg class="mt-map" viewBox="${box}" role="group" aria-label="Mappa: scegli una città"><image href="./img/meteo/${sic?"sicilia":"italia"}.svg" width="800" height="700"/>${items.map(p=>{const[x,y]=W.markerCoords(p,scope),v=state(p,now,ahead);return`<g class="mt-pin${p.id===id?" on":""}" transform="translate(${x} ${y}) scale(${k.toFixed(2)})" role="button" tabindex="0" data-mw-citta="${esc(p.id)}" aria-label="${esc(p.region)} ${fmt(v?.temp," gradi")}"><circle r="26" class="t"/><g class="z"><rect x="-23" y="-15" width="46" height="30" rx="15"/><text y="6.500" text-anchor="middle">${fmt(v?.temp,"°")}</text></g></g>`}).join("")}</svg>`
}
function allerta(now){
 const a=W.alerts(now),max=/ROSSA/i.test(a.body)?"rossa":/ARANCIONE/i.test(a.body)?"arancione":/GIALLA/i.test(a.body)?"gialla":"",vuota=/NESSUNA ALLERTA/i.test(a.body)&&!max;
 const t=!a.ok?"Il bollettino di oggi non è disponibile: controlla il sito della Protezione Civile.":vuota?"Nessuna allerta meteo in Italia per oggi.":max?`Allerta ${max} oggi in alcune zone d’Italia${/SICILIA/i.test(a.body)?", nel bollettino c’è anche la Sicilia":""}.`:"Oggi ci sono avvisi nel bollettino: leggi il testo ufficiale.";
 return{cls:!a.ok?"":vuota?"ok":max||"gialla",html:`<b>${t}</b><details><summary>Protezione Civile: leggi il bollettino</summary>${a.title?`<p>${esc(a.title)}</p>`:""}${a.body?`<p>${esc(a.body)}</p>`:""}${a.next?`<p><strong>Domani.</strong> ${esc(a.next)}</p>`:""}<p>Non sostituisce le comunicazioni del tuo Comune e della Regione. <a href="${W.DPC}" target="_blank" rel="noopener">Bollettino ufficiale ↗</a></p></details>`}
}
function onde(now){
 const w=W.sea(now),d=W.snapshot()?.sea;return w.length?`<ul class="mt-mare">${w.map(x=>`<li><span>${esc(x.name)}</span><b>${mare(x.height)}</b><small>onde di ${x.height.toLocaleString("it-IT",{maximumFractionDigits:1})} m</small></li>`).join("")}</ul><p class="mt-nota">Previsione al largo per le ${ora(d.at)}. Vicino alla costa il mare può essere diverso.</p>`:'<p class="mt-no">Le previsioni del mare non sono recenti: guarda il bollettino Meteomar.</p>'
}
const metti=(el,h)=>{if(el&&el._h!==h){el._h=h;el.innerHTML=h}};   // non ridisegna ciò che non cambia (scorrimento e fuoco restano)
function draw(){
 const d=W.snapshot(),now=Date.now();
 $("#mw-time").textContent=!d?"Dati in caricamento…":"Aggiornato "+(dateKey(new Date(d.retrieved))===dateKey(new Date(now))?"alle "+ora(d.retrieved):"il "+W.time(d.retrieved))+(W.age(d.retrieved,now)>6?", in ritardo":"");
 const al=allerta(now),A=$("#mw-alert");if(!d){A.hidden=true;return}A.hidden=false;A.className="mt-al "+al.cls;metti(A,al.html);
 const p=d.stations.find(x=>x.id===id)||d.stations[0];id=p.id;
 const f=d.stations.map(x=>x.id).join();if(f!==firma){firma=f;$("#mw-sel").innerHTML=W.groups.map(g=>`<optgroup label="${esc(W.names[g])}">${W.group(g).map(x=>`<option value="${esc(x.id)}">${esc(x.region)}${g==="sicilia"||x.region===x.place?"":" · "+esc(x.place)}</option>`).join("")}</optgroup>`).join("")}
 $("#mw-sel").value=id;$("#mw-citta").textContent=p.group==="sicilia"?p.region:p.place;const v=state(p,now);
 document.title=`Meteo ${$("#mw-citta").textContent}${v?": "+fmt(v.temp,"°"):""} · JH NEWS`;
 metti($("#mw-adesso"),adesso(p,now));metti($("#mw-ore"),striscia(p,now));metti($("#mw-giorni"),giorni(p,now));
 const items=W.group(scope);
 $("#mw-map-heading").textContent=W.names[scope]+", "+quando(ahead,now);
 metti($("#mw-quando"),[0,3,6,12,24].map(h=>`<button data-mw-hour="${h}" aria-pressed="${h===ahead}">${maiu(quando(h,now))}</button>`).join(""));
 metti($("#mw-map"),mappa(items,now));
 metti($("#mw-grid"),items.map(x=>{const s=state(x,now,ahead);return`<li><button type="button" data-mw-citta="${esc(x.id)}" aria-pressed="${x.id===id}">${icona(s?.label||"",notte(x,now+ahead*ORA))}<span><b>${esc(x.region)}</b><small>${esc(x.place===x.region?parole(s?.label||"Dato non disponibile"):x.place)}</small></span><strong>${fmt(s?.temp,"°")}</strong></button></li>`}).join("")+(scope==="sicilia"?'<li class="mt-enna">Per Enna non c’è una stazione nelle nostre fonti: <a href="https://www.meteoam.it/it" target="_blank" rel="noopener">guarda MeteoAM ↗</a></li>':""));
 metti($("#mw-mare"),onde(now))
}
const maiu=s=>s[0].toUpperCase()+s.slice(1);
const quando=(h,now)=>{if(!h)return"adesso";const t=now+h*ORA;return(dateKey(new Date(t))!==dateKey(new Date(now))?"domani ":"")+alle(t)};
function scegli(n){
 const p=W.snapshot()?.stations.find(x=>x.id===n);if(!p)return;id=n;scope=p.group;
 try{localStorage.setItem("jh_meteo",n)}catch(e){}history.replaceState(null,"","?citta="+n);zone();draw();$(".mt-ore")?.scrollTo(0,0);
 if($("#mw-ora").getBoundingClientRect().bottom<120)$("#mw-page").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})
}
const zone=()=>document.querySelectorAll("[data-mw-group]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.mwGroup===scope));
async function condividi(b){
 const v=state(W.snapshot().stations.find(x=>x.id===id)),n=$("#mw-citta").textContent,url="https://jhtv.eu/meteo.html?citta="+id,text=`${n}: ${fmt(v.temp,"°")}, ${parole(v.label).toLowerCase()}. ${$(".mt-brv")?.textContent||""}`.trim();
 try{if(navigator.share)await navigator.share({title:"Meteo "+n,text,url});else{await navigator.clipboard.writeText(text+" "+url);b.textContent="Copiato"}}catch(e){}
}
document.addEventListener("click",e=>{
 const c=e.target.closest("[data-mw-citta]");if(c)return scegli(c.dataset.mwCitta);if(e.target.id==="mw-condividi")return condividi(e.target);
 const b=e.target.closest("[data-mw-group],[data-mw-hour]");if(!b)return;
 if(b.dataset.mwGroup){scope=b.dataset.mwGroup;zone()}else ahead=+b.dataset.mwHour;draw();if(b.dataset.mwHour)$(`[data-mw-hour="${ahead}"]`)?.focus()
});
document.addEventListener("keydown",e=>{const c=e.target.closest?.("g[data-mw-citta]");if(c&&(e.key==="Enter"||e.key===" ")){e.preventDefault();scegli(c.dataset.mwCitta)}});
$("#mw-sel").addEventListener("change",e=>scegli(e.target.value));
let primo=true;document.addEventListener("jh-weather-update",()=>{if(primo&&W.snapshot()){primo=false;const p=W.snapshot().stations.find(x=>x.id===id);if(p){scope=p.group;zone()}}draw()});
setInterval(draw,60000);W.start();
})();
