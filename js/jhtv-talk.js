/* JH TALK SHOW — sessioni originali, pubblicate e verificate, archivio e messa in onda. */
(function(){
"use strict";
const RAW="https://raw.githubusercontent.com/jhcreator27/jh-tv/main/media/talk/episodes.json",LOCAL="./media/talk/episodes.json";
const dateRE=/^\d{4}-\d{2}-\d{2}$/,idRE=/^\d{4}-\d{2}-\d{2}-[a-z0-9-]{1,60}$/;
const validDate=d=>typeof d==="string"&&dateRE.test(d)&&Number.isFinite(Date.parse(d+"T00:00:00Z"))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d;
const clean=(s,max)=>String(s||"").trim().slice(0,max);
const esc=s=>String(s??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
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
  const ep={id:x.id,date:x.date,title:clean(x.title,140),description:clean(x.description,1200),duration:x.duration,url:videoURL(x.url),publishedAt:new Date(published).toISOString(),verifiedAt:new Date(verified).toISOString(),sources};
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
function mount(){
 const root=document.querySelector("#talk-archive");if(!root)return;
 let active=null;
 const format=d=>new Intl.DateTimeFormat("it-IT",{dateStyle:"long",timeZone:"UTC"}).format(new Date(d+"T00:00:00Z"));
 const draw=()=>{const now=Date.now(),list=snapshot().filter(e=>Date.parse(e.publishedAt)<=now);
  const el=root.querySelector("#talk-list");el.innerHTML=list.length?list.map(e=>`<article class="talk-episode"><div><p class="talk-kicker">Puntata del ${esc(format(e.date))} · ${Math.floor(e.duration/60)} min</p><h2>${esc(e.title)}</h2><p>${esc(e.description||"Approfondimento quotidiano di JH TALK SHOW.")}</p><button type="button" class="talk-play" data-talk-id="${esc(e.id)}">▶ Guarda la puntata</button><details><summary>Fonti della puntata</summary><ul>${e.sources.map(s=>`<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a></li>`).join("")}</ul></details></div></article>`).join(""):"<p class=\"talk-empty\">Nessuna puntata pubblicata al momento. Le puntate verificate compariranno qui.</p>";
  root.querySelector("#talk-status").textContent=data?"Archivio aggiornato":attempted?"Archivio temporaneamente non disponibile":"Caricamento dell’archivio…";
 };
 root.addEventListener("click",e=>{const b=e.target.closest("[data-talk-id]");if(!b)return;const ep=byId(b.dataset.talkId);if(!ep||Date.parse(ep.publishedAt)>Date.now())return;
  active=ep.id;const player=root.querySelector("#talk-player");player.hidden=false;player.querySelector("h2").textContent=ep.title;const v=player.querySelector("video");v.src=ep.url;player.querySelector(".talk-error").hidden=true;v.load();v.play().catch(()=>{});player.scrollIntoView({block:"start"});
 });
 const v=root.querySelector("video");v.addEventListener("error",()=>{if(active)root.querySelector(".talk-error").hidden=false});document.addEventListener("jh-talk-update",draw);draw();start();
}
window.JHTalk={validate,snapshot,forDate,byId,start,load};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);else mount();
})();
