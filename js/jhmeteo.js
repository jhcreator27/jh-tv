/* JH NEWS Meteo - grafica originale e dati pubblici derivati.
 * Ogni dato conserva la validità della fonte. Nessuna geolocalizzazione utente. */
(function(){
"use strict";
const URL="https://raw.githubusercontent.com/jhcreator27/jh-tv/main/media/meteo/latest.json",LOCAL="./media/meteo/latest.json";
const DPC="https://mappe.protezionecivile.gov.it/it/mappe-rischi/bollettino-di-criticita/";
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
function sky(h){const ww=h.ww;return ww>=95?"Temporali":ww>=70&&ww<80?"Neve":ww>=50?"Precipitazioni":ww>=40&&ww<50?"Nebbia":h.cloud>=80?"Nuvoloso":h.cloud>=40?"Parzialmente nuvoloso":!Number.isFinite(h.cloud)?"Condizioni non disponibili":"Sereno / poco nuvoloso"}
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
 else label=sky(h);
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
// La città scelta in meteo.html compare anche nella testata di JH NEWS: <a data-meteo>
function chip(){
 const a=document.querySelector("[data-meteo]");if(!a||!data)return;
 let id="palermo";try{id=localStorage.getItem("jh_meteo")||id}catch(e){}
 const p=data.stations.find(x=>x.id===id)||data.stations[0],v=state(p);if(!Number.isFinite(v?.temp))return;
 a.textContent=p.region+" "+fmt(v.temp,"°");a.setAttribute("aria-label","Meteo: "+p.region+" "+fmt(v.temp," gradi")+", "+v.label)
}
window.JHWeather={start,snapshot,state,sky,markerCoords,direction,esc,dateKey,DPC,renderBroadcast,groups,names,group,alerts,sea,fmt,dec,time,age};
if(document.querySelector("[data-meteo]")){document.addEventListener("jh-weather-update",chip);start()}
})();
