/* JH TALK SHOW — sessioni originali, pubblicate e verificate, dati per la messa in onda e per la pagina (js/jhtv-talk-pagina.js). */
(function(){
"use strict";
const RAW="https://raw.githubusercontent.com/jhcreator27/jh-tv/main/media/talk/episodes.json",LOCAL="./media/talk/episodes.json";
const dateRE=/^\d{4}-\d{2}-\d{2}$/,idRE=/^\d{4}-\d{2}-\d{2}-[a-z0-9-]{1,60}$/;
const validDate=d=>typeof d==="string"&&dateRE.test(d)&&Number.isFinite(Date.parse(d+"T00:00:00Z"))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d;
const clean=(s,max)=>String(s||"").trim().slice(0,max);
function videoURL(raw){try{const input=String(raw);if(/^(?:\.\/)?media\/talk\/[a-zA-Z0-9_-]+\.mp4$/.test(input))return "./"+input.replace(/^\.\//,"");const u=new URL(input);if(u.protocol!=="https:"||!["jhtv.eu","www.jhtv.eu"].includes(u.hostname)||u.username||u.password||u.port||u.hash||!/^\/(?:media\/talk|talk-archive)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.mp4$/.test(u.pathname))return "";return u.href}catch(e){return ""}}
function validate(m,now=Date.now()){
 if(!m||m.version!==1||!Array.isArray(m.episodes)||!Number.isFinite(Date.parse(m.updatedAt))||Date.parse(m.updatedAt)>now+300000)return null;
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
  // Una sola puntata per data: conserva la prima pubblicata, non sostituisce retroattivamente una puntata già trasmessa.
  const current=byDate.get(ep.date);
  if(!current||Date.parse(ep.publishedAt)<Date.parse(current.publishedAt)){byDate.set(ep.date,ep);ids.add(ep.id)}
 }
 return {updatedAt:m.updatedAt,episodes:[...byDate.values()].sort((a,b)=>b.date.localeCompare(a.date))};
}
let data=null,pending=false,timer=null,attempted=false;
function snapshot(){return data?data.episodes.slice():[]}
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
window.JHTalk={validate,snapshot,forDate,byId,start,load,tried:()=>attempted};
})();
