/* JH TALK SHOW — sessioni originali, pubblicate e verificate, dati per la messa in onda e per la pagina (js/jhtv-talk-pagina.js). */
(function(){
"use strict";
const RAW="https://raw.githubusercontent.com/jhcreator27/jh-tv/main/media/talk/episodes.json",LOCAL="./media/talk/episodes.json";
const dateRE=/^\d{4}-\d{2}-\d{2}$/,idRE=/^\d{4}-\d{2}-\d{2}-[a-z0-9-]{1,60}$/;
const validDate=d=>typeof d==="string"&&dateRE.test(d)&&Number.isFinite(Date.parse(d+"T00:00:00Z"))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d;
const clean=(s,max)=>String(s||"").trim().slice(0,max);
function videoURL(raw){try{const input=String(raw);if(/^(?:\.\/)?media\/talk\/[a-zA-Z0-9_-]+\.mp4$/.test(input))return "./"+input.replace(/^\.\//,"");const u=new URL(input);if(u.protocol!=="https:"||!["jhtv.eu","www.jhtv.eu"].includes(u.hostname)||u.username||u.password||u.port||u.hash||!/^\/(?:media\/talk|talk-archive)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.mp4$/.test(u.pathname))return "";return u.href}catch(e){return ""}}
// Dal 30/12 la prima TV generalista e l'archivio sono indipendenti.
const PREMIERE_START= "2026-12-30", PREMIERE_SLOTS=new Set([450,753,1203,1385]);
const gated=e=>!!e&&(e.date>=PREMIERE_START||Object.prototype.hasOwnProperty.call(e,"premiereAt")||Object.prototype.hasOwnProperty.call(e,"firstTvCompletedAt")||Object.prototype.hasOwnProperty.call(e,"recoveryAt")||Object.prototype.hasOwnProperty.call(e,"recoveryRetryAt"));
function utcStamp(value){
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value))return NaN;
 const t=Date.parse(value);return Number.isFinite(t)&&new Date(t).toISOString()===(value.includes(".")?value:value.replace(/Z$/,".000Z"))?t:NaN;
}
function romeStamp(t){
 if(!Number.isFinite(t))return null;
 const x=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(new Date(t)).map(p=>[p.type,p.value]));
 return {date:x.year+"-"+x.month+"-"+x.day,minutes:+x.hour*60 + +x.minute + +x.second/60+(t%1000)/60000};
}
function atOrBefore(t,date,start){const p=romeStamp(t);return !!p&&(p.date<date||p.date===date&&p.minutes<=start)}
// Il recupero conserva la prima TV storica; non sblocca archivio né repliche.
// Per le puntate successive al 30/12, deve essere programmato dopo la
// finestra originale e prima dello slot di recupero, nello stesso giorno.
function recoveryStamp(ep){
 if(!Object.prototype.hasOwnProperty.call(ep,"recoveryAt"))return Object.prototype.hasOwnProperty.call(ep,"recoveryScheduledAt")?NaN:null;
 const t=utcStamp(ep.recoveryAt),p=utcStamp(ep.premiereAt);
 if(ep.id==="2026-12-30-quotidiano"&&ep.date==="2026-12-30")
  return p===Date.parse("2026-12-30T06:30:00Z")&&t===Date.parse("2026-12-30T11:33:00Z")?t:NaN;
 const r=romeStamp(t),s=utcStamp(ep.recoveryScheduledAt),orig=romeStamp(p);
 return ep.date>="2026-12-31"&&ep.id===ep.date+"-quotidiano"&&
  orig?.date===ep.date&&PREMIERE_SLOTS.has(orig.minutes)&&r?.date===ep.date&&[753,1203].includes(r.minutes)&&
  !(ep.date==="2026-12-31"&&r.minutes===1203&&ep.duration+15>3420)&&
  Number.isFinite(s)&&s>=p+ep.duration*1000&&s<t?t:NaN;
}
// Il recupero delle 12:33 resta storico: non ha completato la riproduzione.
function retryStamp(ep){
 if(!Object.prototype.hasOwnProperty.call(ep,"recoveryRetryAt"))return null;
 const t=utcStamp(ep.recoveryRetryAt),r=recoveryStamp(ep);
 return r===Date.parse("2026-12-30T11:33:00Z")&&t===Date.parse("2026-12-30T19:03:00Z")?t:NaN;
}
// Riserva tecnica per il secondo recupero, non modifica la durata del contenuto
// e non retrodata/riscrive le finestre della mattina o delle 12:33.
function playoutPadding(ep,date,start,channel="jhtv"){
 if(!ep||channel!=="jhtv"||date!==ep.date)return 0;
 const r=retryStamp(ep),p=romeStamp(r),q=ep.date>="2026-12-31"?romeStamp(recoveryStamp(ep)):null;
 return (p&&p.date===date&&p.minutes===start)||(q&&q.date===date&&q.minutes===start)?15:0;
}
function completionFloor(ep){
 const p=utcStamp(ep.premiereAt),r=recoveryStamp(ep),retry=retryStamp(ep);
 return Math.max(p,r===null?p:r,retry===null?p:retry)+ep.duration*1000;
}
function canAir(ep,date,start,channel="jhtv"){
 if(!ep||date!==ep.date||!Number.isInteger(ep.duration)||ep.duration<1800||ep.duration>3600||!atOrBefore(Date.parse(ep.publishedAt),date,start))return false;
 if(!gated(ep))return true;
 const p=romeStamp(utcStamp(ep.premiereAt));
 if(!p||p.date!==date||!PREMIERE_SLOTS.has(p.minutes))return false;
 if(channel==="jhtv"&&!PREMIERE_SLOTS.has(start)||channel==="news"&&start!==1260||channel!=="jhtv"&&channel!=="news")return false;
 const r=recoveryStamp(ep),retry=retryStamp(ep),c=utcStamp(ep.firstTvCompletedAt),floor=completionFloor(ep);
 if(!Number.isFinite(floor)||(ep.firstTvCompletedAt!==null&&(!Number.isFinite(c)||c<floor)))return false;
 if(channel==="jhtv"&&start===p.minutes)return true;
 // Conserva la riga storica del recupero anche dopo la sua conferma.
 if(channel==="jhtv"&&r!==null&&start===romeStamp(r).minutes)return true;
 if(channel==="jhtv"&&retry!==null&&start===romeStamp(retry).minutes)return true;
 return Number.isFinite(c)&&c>=floor&&atOrBefore(c,date,start);
}
function canOnDemand(ep,now=Date.now()){
 if(!ep||!(Date.parse(ep.publishedAt)<=now))return false;
 if(!gated(ep))return true;
 const floor=completionFloor(ep),c=utcStamp(ep.firstTvCompletedAt);
 return Number.isFinite(floor)&&Number.isFinite(c)&&c>=floor&&c<=now;
}
function validate(m,now=Date.now()){
 if(!Number.isFinite(now)||!m||m.version!==1||!Array.isArray(m.episodes)||!Number.isFinite(Date.parse(m.updatedAt))||Date.parse(m.updatedAt)>now+300000)return null;
 const byDate=new Map(),ids=new Set();
 for(const x of m.episodes){
  if(!x||x.status!=="published"||!validDate(x.date)||!idRE.test(x.id)||!x.id.startsWith(x.date+"-")||ids.has(x.id)||!Number.isInteger(x.duration)||x.duration<1800||x.duration>3600||!videoURL(x.url))continue;
  const published=Date.parse(x.publishedAt),verified=Date.parse(x.verifiedAt);
  if(!Number.isFinite(published)||!Number.isFinite(verified)||published<verified||published>now+300000||published>Date.parse(m.updatedAt)+300000)continue;
  const sources=(Array.isArray(x.sources)?x.sources:[]).slice(0,40).map(s=>{try{const u=new URL(s.url);return u.protocol==="https:"&&s.title?{title:clean(s.title,180),url:u.href}:null}catch(e){return null}}).filter(Boolean);
  if(!sources.length||!clean(x.title,140))continue;
  // Capitoli facoltativi: secondi crescenti dentro la durata. Se uno è sbagliato si scarta solo quello.
  let last=-1;const chapters=(Array.isArray(x.chapters)?x.chapters:[]).slice(0,80).filter(c=>c&&Number.isInteger(c.t)&&c.t>last&&c.t<x.duration&&clean(c.title,120)&&((last=c.t),true)).map(c=>({t:c.t,title:clean(c.title,120)}));
  const ep={id:x.id,date:x.date,title:clean(x.title,140),description:clean(x.description,1200),duration:x.duration,url:videoURL(x.url),publishedAt:new Date(published).toISOString(),verifiedAt:new Date(verified).toISOString(),sources,chapters};
  // Segnalazione editoriale facoltativa: solo una nuova puntata realmente montata con il nuovo marchio.
  if(x.date>="2027-01-02"&&x.visualIdentity==="talk-2027")ep.visualIdentity="talk-2027";
  if(gated(x)){
   const p=utcStamp(x.premiereAt),r=romeStamp(p),c=utcStamp(x.firstTvCompletedAt);
   if(!r||r.date!==x.date||!PREMIERE_SLOTS.has(r.minutes)||published>p||published>now)continue;
   // NULL esplicito fino a riscontro operativo. Un orario teorico non sblocca alcun archivio.
   const recovery=recoveryStamp(x),retry=retryStamp(x),floor=completionFloor(x);
   if(!Number.isFinite(floor))continue;
   if(x.firstTvCompletedAt!==null&&(!Number.isFinite(c)||c<floor||c>now||c>Date.parse(m.updatedAt)))continue;
   if(recovery!==null){ep.recoveryAt=new Date(recovery).toISOString();if(x.date>="2026-12-31"){const scheduled=utcStamp(x.recoveryScheduledAt);if(scheduled>Date.parse(m.updatedAt)||scheduled>now)continue;ep.recoveryScheduledAt=new Date(scheduled).toISOString();}}
   if(retry!==null)ep.recoveryRetryAt=new Date(retry).toISOString();
   ep.premiereAt=new Date(p).toISOString();ep.firstTvCompletedAt=x.firstTvCompletedAt===null?null:new Date(c).toISOString();
  }
  // Una sola puntata per data: conserva la prima pubblicata, non sostituisce retroattivamente una puntata già trasmessa.
  const current=byDate.get(ep.date);
  if(!current||Date.parse(ep.publishedAt)<Date.parse(current.publishedAt)){byDate.set(ep.date,ep);ids.add(ep.id)}
 }
 return {updatedAt:m.updatedAt,episodes:[...byDate.values()].sort((a,b)=>b.date.localeCompare(a.date))};
}
let data=null,pending=false,timer=null,attempted=false;
function snapshot(){return data?data.episodes.slice():[]}
function available(now=Date.now()){return snapshot().filter(e=>canOnDemand(e,now))}
function forDate(date){return snapshot().find(x=>x.date===date)||null}
function byId(id){return snapshot().find(x=>x.id===id)||null}
async function load(){
 if(pending)return;pending=true;
 try{
  const opts={cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(10000)};
  const answers=await Promise.allSettled([fetch(LOCAL,opts).then(r=>r.ok?r.json():null),fetch(RAW,opts).then(r=>r.ok?r.json():null)]);
  let next=data;for(const a of answers){const x=validate(a.value);if(x&&(!next||Date.parse(x.updatedAt)>Date.parse(next.updatedAt)))next=x}
  if(next!==data||!attempted){data=next;attempted=true;document.dispatchEvent(new CustomEvent("jh-talk-update"))}
 }finally{pending=false}
}
function start(){if(!data&&!pending)load();if(!timer)timer=setInterval(load,60000)}
window.JHTalk={validate,snapshot,available,canAir,canOnDemand,playoutPadding,forDate,byId,start,load,tried:()=>attempted};
})();
