/* JH NEWS Meteo - grafica originale e dati pubblici derivati.
 * Ogni dato conserva la validità della fonte. Nessuna geolocalizzazione utente. */
(function(){
"use strict";
const URL="https://raw.githubusercontent.com/jhcreator27/jh-tv/main/media/meteo/latest.json",LOCAL="./media/meteo/latest.json";
const DPC="https://mappe.protezionecivile.gov.it/it/mappe-rischi/bollettino-di-criticita/",MAR="https://www-static.meteoam.it/maps/index.html?flyto=40%2C14%2C5&map=meteomar";
const fmt=(x,unit="")=>Number.isFinite(x)?Math.round(x).toLocaleString("it-IT")+unit:"—";
const dec=(x,unit="")=>Number.isFinite(x)?x.toLocaleString("it-IT",{maximumFractionDigits:2})+unit:"—";
const esc=s=>String(s??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const dateKey=(now=new Date())=>new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
const time=s=>Number.isFinite(Date.parse(s))?new Intl.DateTimeFormat("it-IT",{timeZone:"Europe/Rome",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}).format(new Date(s)):"—";
const age=(s,n=Date.now())=>Number.isFinite(Date.parse(s))?(n-Date.parse(s))/3600000:Infinity;
let data=null,checking=false,last=0;
function valid(x){return x&&x.version===1&&Array.isArray(x.stations)&&Number.isFinite(Date.parse(x.retrieved))&&Date.parse(x.retrieved)<=Date.now()+300000}
async function load(){
 if(checking)return data;checking=true;
 try{
  // GitHub raw offre il dato aggiornato indipendentemente dal tempo del deploy Hostinger.
  const opts={cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(9000)};
  const answers=await Promise.allSettled([fetch(URL,opts).then(r=>r.ok?r.json():null),fetch(LOCAL,opts).then(r=>r.ok?r.json():null)]);
  for(const a of answers){const x=a.value;if(valid(x)&&(!data||Date.parse(x.retrieved)>=Date.parse(data.retrieved)))data=x}
  last=Date.now();return data
 }finally{checking=false;document.dispatchEvent(new CustomEvent("jh-weather-update"))}
}
function start(){if(!last&&!checking)load();if(!start.timer)start.timer=setInterval(load,300000)}
function snapshot(){return data}
function state(p,now=Date.now(),ahead=0){
 if(!p)return null;
 const issued=age(p.issued,now),obs=p.observation,usable=issued>=-.1&&issued<24;
 const hours=usable?(p.hours||[]).filter(h=>Number.isFinite(Date.parse(h.at))):[];
 const target=now+ahead*3600000;let h=hours.slice().sort((a,b)=>Math.abs(Date.parse(a.at)-target)-Math.abs(Date.parse(b.at)-target))[0];
 if(h&&Math.abs(Date.parse(h.at)-target)>5400000)h=null;
 const actual=ahead===0&&obs&&age(obs.at,now)>=-.1&&age(obs.at,now)<=2?obs:null;
 if(!actual&&!h)return null;
 const recent=actual||h;
 let label;
 if(actual){const wx=String(actual.wx||"");label=/TS/.test(wx)?"Temporale":/SN/.test(wx)?"Neve":/RA|DZ/.test(wx)?"Pioggia":/FG|BR/.test(wx)?"Foschia":/OVC|BKN/.test(actual.cover)?"Nuvoloso":/SCT|FEW/.test(actual.cover)?"Poco nuvoloso":/CLR|SKC|NSC|CAVOK|NCD/.test(actual.cover)?"Sereno / poco nuvoloso":"Condizioni non disponibili"}
 else{const ww=h.ww;label=ww>=95?"Temporali":ww>=70&&ww<80?"Neve":ww>=50?"Precipitazioni":ww>=40&&ww<50?"Nebbia":h.cloud>=80?"Nuvoloso":h.cloud>=40?"Parzialmente nuvoloso":h.cloud===null?"Condizioni non disponibili":"Sereno / poco nuvoloso"}
 return {temp:recent.temp,wind:recent.wind,dir:recent.dir,precip:h?.precip,prob:h?.prob,label,at:recent.at,observed:!!actual,issued:p.issued,stale:actual?age(actual.at,now)>1:issued>9,forecast:h,days:usable?(p.days||[]):[]}
}
function markerCoords(p,scope){
 const b=scope==="sicilia"?[11.5,35.8,16,39]:[6,36,19,48],c=Math.cos((b[1]+b[3])/2*Math.PI/180),scale=Math.min(640/((b[2]-b[0])*c),580/(b[3]-b[1]));
 return [((p.lon-(b[0]+b[2])/2)*c*scale+400).toFixed(1),(((b[1]+b[3])/2-p.lat)*scale+350).toFixed(1)]
}
const groups=["sicilia","nord","centro","sud"],names={sicilia:"Sicilia",nord:"Nord Italia",centro:"Centro Italia",sud:"Sud e Sardegna"};
function group(scope){return (data?.stations||[]).filter(p=>p.group===scope)}
function map(scope,items,now,ahead){
 const marks=items.filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)).map((p,i)=>{
  const [x,y]=markerCoords(p,scope),v=state(p,now,ahead);
  return `<g class="mw-point" style="--d:${(i%5)*.12}s"><title>${esc(p.place)} · ${fmt(v?.temp,"°")}</title><circle cx="${x}" cy="${y}" r="8"/><text x="${x}" y="${Number(y)-13}" text-anchor="middle">${fmt(v?.temp,"°")}</text></g>`
 }).join("");
 return `<svg class="mw-map" viewBox="0 0 800 700" role="img" aria-label="Mappa geografica con temperature dei punti disponibili"><image href="./img/meteo/${scope==="sicilia"?"sicilia":"italia"}.svg" width="800" height="700"/>${marks}</svg>`
}
function alerts(now=Date.now()){
 const a=data?.alerts,day=dateKey(new Date(now)),tom=dateKey(new Date(now+86400000));
 const txt=a?.days?.[day],next=a?.days?.[tom];
 if(!txt)return{summary:"Bollettino di oggi non aggiornato o non disponibile. Consultare il sito ufficiale.",body:"",next:"",ok:false};
 const clear=/NESSUNA ALLERTA/i.test(txt)&&!/ALLERTA (GIALLA|ARANCIONE|ROSSA)/i.test(txt);
 return{summary:clear?"Il bollettino nazionale non segnala allerte per oggi.":"Consultare le criticità e i livelli di allerta nel bollettino ufficiale.",body:txt,next:next||"",title:a.title,ok:true}
}
function sea(now=Date.now()){
 const a=data?.sea;if(!a||Math.abs(age(a.at,now))>7)return[];
 return Array.isArray(a.points)?a.points.filter(p=>Number.isFinite(p.height)&&p.height>=0&&p.height<=30):[]
}
function direction(d){return Number.isFinite(d)?["N","NE","E","SE","S","SO","O","NO"][Math.round(d/45)%8]:""}
function compact(p,v){
 const source=!v?"Dato non disponibile":v.observed?"METAR "+time(v.at):"Stima DWD "+time(v.at);
 return `<div class="mw-small"><b>${esc(p.region)}</b><strong>${fmt(v?.temp,"°")}</strong><span>${esc(v?.label||"—")} · Vento ${fmt(v?.wind," km/h")} · Pioggia/h ${dec(v?.precip," mm")}</span><small>${esc(v?.stale?"Dato non recente · "+source:source)}</small></div>`
}
function renderBroadcast(el,scope="sicilia",offset=0){
 start();if(!el)return;
 const now=Date.now(),a=group(scope),p=a.slice(offset%Math.max(1,a.length),offset%Math.max(1,a.length)+3);
 const w=sea(now).filter(x=>["tirreno","canale","ionio"].includes(x.id)).slice(0,3);
 const alert=alerts(now);
 el.innerHTML=`<section class="mw-broadcast" aria-label="JH NEWS Meteo"><header><b>JH <em>NEWS</em></b><span>METEO · ${esc(names[scope])}</span><a href="./meteo.html">Tutte le previsioni ›</a></header><main>${map(scope,p,now,0)}<div class="mw-bdata">${p.length?p.map(x=>compact(x,state(x,now))).join(""):"<p>Dati in aggiornamento</p>"}<div class="mw-marine">${w.length?w.map(x=>esc(x.name)+" "+dec(x.height," m")).join(" · "):"Mare: dati non disponibili"}</div></div></main><footer><span>${esc(alert.summary)}</span><span>DWD · METAR/AWC · NOAA GFS-Wave · DPC</span></footer></section>`
}
function conditionCard(p,now,ahead){
 const v=state(p,now,ahead),tom=dateKey(new Date(now+86400000)),d=v?.days?.find(x=>x.date===tom),d2=v?.days?.find(x=>x.date===dateKey(new Date(now+2*86400000)));
 return `<article class="mw-station"><header><div><h3>${esc(p.region)}</h3><span>${esc(p.place)}</span></div><b>${fmt(v?.temp,"°C")}</b></header><p>${esc(v?.label||"Dato non disponibile")}</p><dl><div><dt>Vento</dt><dd>${fmt(v?.wind," km/h")} ${direction(v?.dir)}</dd></div><div><dt>Precipitazioni previste/h</dt><dd>${dec(v?.precip," mm")}</dd></div><div><dt>Domani min / max</dt><dd>${fmt(d?.min,"°")} / ${fmt(d?.max,"°")}</dd></div><div><dt>Dopodomani min / max</dt><dd>${fmt(d2?.min,"°")} / ${fmt(d2?.max,"°")}</dd></div></dl><small>${v?esc((v.stale?"Dato non recente · ":"")+(v.observed?"Osservazione METAR: ":"Stima DWD valida: ")+time(v.at)):"Fonte non disponibile o scaduta"}${v?.issued?" · DWD emesso "+time(v.issued):""}</small></article>`
}
function mountPage(){
 const root=document.querySelector("#mw-page");if(!root)return;
 let scope="sicilia",ahead=0;
 const draw=()=>{
  const now=Date.now(),items=group(scope),a=alerts(now),w=sea(now);
  root.querySelector("#mw-time").textContent=data?"Ultimo recupero "+time(data.retrieved)+(age(data.retrieved,now)>1.5?" · aggiornamento in ritardo":""):"Dati in caricamento / non disponibili";
  root.querySelector("#mw-map").innerHTML=map(scope,items,now,ahead);
  root.querySelector("#mw-grid").innerHTML=(items.map(p=>conditionCard(p,now,ahead)).join("")||"<p>Dati delle stazioni non disponibili.</p>")+(scope==="sicilia"?`<article class="mw-station"><header><div><h3>Enna</h3><span>Provincia di Enna</span></div><b>—</b></header><p>Dato puntuale non disponibile dalla fonte DWD.</p><small><a href="https://www.meteoam.it/it" target="_blank" rel="noopener">Consulta il servizio meteorologico ufficiale ↗</a></small></article>`:"");
  root.querySelector("#mw-map-heading").textContent=names[scope]+" · "+(ahead?"tra "+ahead+" ore":"adesso");
  root.querySelector("#mw-mare").innerHTML=w.length?`<p>Altezza significativa dell'onda al largo, previsione valida ${time(data.sea.at)}. Non è un dato osservato sulla costa.</p><div class="mw-seagrid">${w.map(x=>`<article><b>${esc(x.name)}</b><strong>${dec(x.height," m")}</strong></article>`).join("")}</div>`:"<p>Previsioni marine non disponibili o non recenti.</p>";
  root.querySelector("#mw-alert").innerHTML=`<h3>${esc(a.summary)}</h3><p>${esc(a.title||"")}</p>${a.body?`<p>${esc(a.body)}</p>`:""}${a.next?`<p><b>Domani</b> · ${esc(a.next)}</p>`:""}<p>Non sostituisce le comunicazioni ufficiali locali. <a href="${DPC}" target="_blank" rel="noopener">Bollettino Protezione Civile ↗</a></p>`;
 };
 root.addEventListener("click",e=>{const b=e.target.closest("[data-mw-group],[data-mw-hour]");if(!b)return;if(b.dataset.mwGroup&&groups.includes(b.dataset.mwGroup)){scope=b.dataset.mwGroup;root.querySelectorAll("[data-mw-group]").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false"))}if(b.dataset.mwHour!==undefined){ahead=Number(b.dataset.mwHour);root.querySelectorAll("[data-mw-hour]").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false"))}draw()});
 document.addEventListener("jh-weather-update",draw);setInterval(draw,60000);draw();start();
}
window.JHWeather={start,snapshot,state,renderBroadcast,groups,names,group,alerts,sea,fmt,dec,time,age};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mountPage);else mountPage();
})();
