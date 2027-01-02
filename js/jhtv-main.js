/* JH TV: script principale. FILE GENERATO da tools/build-main.js: modifica le parti in js/main/, non questo file. */


// ================= ACCESSIBILITÀ =================
const A11Y=(()=>{let a={};try{a=JSON.parse(localStorage.getItem("jh_a11y")||"{}")}catch(e){}
 if(a.still==null&&window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)a.still=true;
 if(a.hc==null&&window.matchMedia&&matchMedia("(prefers-contrast: more)").matches)a.hc=true;return a})();
function a11yApply(){const h=document.documentElement;["hc","simple","big","still"].forEach(k=>h.classList.toggle(k,!!A11Y[k]))}a11yApply();
/* Risparmio dati: scelta nel Profilo; se non hai scelto, segue quella del telefono. La diretta parte solo toccandola, copertine leggere, niente animazioni di sfondo */
function risp(){let v="";try{v=localStorage.getItem("jh_risp")||""}catch(e){}return v?v==="1":!!(navigator.connection&&navigator.connection.saveData)}
document.documentElement.classList.toggle("risp",risp());

{
// ---- js/main/01-informazione.js ----
/* LA SFIDA - original daily quiz. Private answer keys never enter this manifest. */
const QUIZ_PRESERALE_FROM="2026-12-30",QUIZ_PLAYOUT_PAD=15;
// Italian wall-clock appointments, independent of viewer timezone and DST.
function quizRomeAt(day,minute){
 const [y,m,d]=day.split("-").map(Number),wall=Date.UTC(y,m-1,d,0,minute);
 const fmt=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
 let t=wall;for(let i=0;i<2;i++){const a=Object.fromEntries(fmt.formatToParts(new Date(t)).map(x=>[x.type,x.value]));t+=wall-Date.UTC(+a.year,+a.month-1,+a.day,+a.hour,+a.minute,+a.second)}
 return t;
}
const quizStartMinute=duration=>Math.min(1180,Math.floor(1200-(duration+QUIZ_PLAYOUT_PAD)/60));
const quizNextDay=day=>new Date(Date.parse(day+"T00:00:00Z")+86400000).toISOString().slice(0,10);
const quizUtc=s=>typeof s==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(s)?Date.parse(s):NaN;
const JHQuiz=(()=>{
 const local="./media/quiz/episodes.json",raw="https://raw.githubusercontent.com/jhcreator27/jh-tv/main/media/quiz/episodes.json";
 let data=[],stamp=0,pending=false,started=false;
 const dateOK=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+"T00:00:00Z"))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;
 const asset=(x,ext)=>{try{let u=new URL(String(x),"https://jhtv.eu/");return u.protocol==="https:"&&u.hostname==="jhtv.eu"&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&new RegExp("^/media/quiz/[a-zA-Z0-9_-]+\\."+ext+"$").test(u.pathname)?"."+u.pathname:""}catch(e){return""}};
 const validate=(m,now=Date.now())=>{const t=Date.parse(m?.updatedAt);if(m?.version!==1||!Number.isFinite(t)||t>now+300000||!Array.isArray(m.episodes))return null;
  const seen=new Set(),counts=new Map(),a=[];for(const e of m.episodes)if(e?.id)counts.set(e.id,(counts.get(e.id)||0)+1);for(const e of m.episodes){if(!e||!dateOK(e.date)||e.status!=="published"||e.id!=="qz_"+e.date.replaceAll("-","")||seen.has(e.id)||!Number.isInteger(e.duration)||e.duration<900||e.duration>1200||!asset(e.url,"mp4")||!asset(e.poster,"jpg"))continue;
   const pu=Date.parse(e.publishedAt),v=Date.parse(e.verifiedAt),av=Date.parse(e.availableAt),cut=Date.parse(e.cutoffAt);
   if(![pu,v,av,cut].every(Number.isFinite)||pu<v||pu>now+300000||av<pu||cut<=av||!e.title)continue;
   const legacy=e.date<QUIZ_PRESERALE_FROM,ep={id:e.id,date:e.date,title:String(e.title).slice(0,120),duration:e.duration,url:asset(e.url,"mp4"),poster:asset(e.poster,"jpg"),publishedAt:e.publishedAt,verifiedAt:e.verifiedAt,availableAt:av,cutoffAt:cut};
   if(!legacy){
    const pre=quizUtc(e.premiereAt),apr=quizUtc(e.approvedAt),actual=e.mediaDurationMs,done=e.firstTvCompletedAt===null?null:quizUtc(e.firstTvCompletedAt);
    const reserve=(e.duration+QUIZ_PLAYOUT_PAD)*1000,start=quizStartMinute(e.duration);
    if(counts.get(e.id)!==1||e.rightsLinear!==true||e.withdrawnAt!=null||!Number.isInteger(actual)||Math.ceil(actual/1000)!==e.duration||actual<900000||actual>1200000||
      ![apr,pre,quizUtc(e.publishedAt),quizUtc(e.verifiedAt),quizUtc(e.availableAt),quizUtc(e.cutoffAt)].every(Number.isFinite)||apr>pu||pu>pre||pu>t||
      pre!==quizRomeAt(e.date,start)||av!==pre+reserve||cut!==quizRomeAt(quizNextDay(e.date),1020)||
      (done!==null&&(!Number.isFinite(done)||done<pre+actual||done>av||done>t||done>now)))continue;
    Object.assign(ep,{premiereAt:pre,approvedAt:apr,firstTvCompletedAt:done,mediaDurationMs:actual,rightsLinear:true,rightsOnDemand:e.rightsOnDemand===true,indexApproved:e.indexApproved===true});
   }
   if(e.date>="2027-01-02"&&e.visualIdentity==="sfida-2027")ep.visualIdentity="sfida-2027";
   seen.add(e.id);a.push(ep)}
  return {updatedAt:t,episodes:a.sort((x,y)=>y.date.localeCompare(x.date))}};
 async function load(){if(pending)return;pending=true;try{const opts={cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(10000)};
   for(const r of await Promise.allSettled([fetch(local,opts).then(x=>x.ok?x.json():null),fetch(raw,opts).then(x=>x.ok?x.json():null)])){const m=validate(r.value);if(m&&m.updatedAt>stamp){stamp=m.updatedAt;data=m.episodes;document.dispatchEvent(new CustomEvent("jh-quiz-update"))}}
 }finally{pending=false}}
 function start(){if(started)return;started=true;load().catch(()=>{});setInterval(()=>load().catch(()=>{}),60000)}
 const byId=id=>data.find(x=>x.id===id)||null,forDate=date=>data.find(x=>x.date===date)||null;
 const canOnDemand=(x,now=Date.now())=>!!x&&x.availableAt<=now&&Date.parse(x.publishedAt)<=now&&(x.date<QUIZ_PRESERALE_FROM||(x.rightsOnDemand===true&&Number.isFinite(x.firstTvCompletedAt)&&x.firstTvCompletedAt<=now));
 const available=(now=Date.now())=>data.filter(x=>canOnDemand(x,now));
 const playoutPadding=(x,day,start,ch)=>x?.date>=QUIZ_PRESERALE_FROM&&x.date===day&&ch==="jhtv"&&start===quizStartMinute(x.duration)&&x.premiereAt===quizRomeAt(day,start)?QUIZ_PLAYOUT_PAD:0;
 /* one entry per nickname during the cutoff; client guard is supplemented by existing editorial moderation. */
 const parseAnswers=s=>{const a=String(s).trim().toUpperCase().split(/[,;\s]+/);if(a.length!==18)return null;const out={};for(const x of a){const m=x.match(/^(1[0-8]|[1-9])([ABC])$/);if(!m||out[m[1]])return null;out[m[1]]=m[2]}return Object.keys(out).length===18?out:null};
 return{validate,start,load,byId,forDate,available,canOnDemand,playoutPadding,parseAnswers};
})();
/* Speciale 2026: manifest separato, non pubblicabile senza file veri e verifica.
   Solo JH TV generalista il 31/12, tra Presepe e conto alla rovescia. */
const SP2026_DAY="2026-12-31",SP2026_START=21*3600+28*60+9,SP2026_END=23*3600+59*60+50,SP2026_GUARD=2,SP2026_PRESEPE_GUARD=15,SP2026_FINAL=14;
const SP2026_START_UTC="2026-12-31T20:28:09Z",SP2026_END_UTC="2026-12-31T22:59:50Z";
let SP2026_DATA=null,sp2026Stamp=-1,sp2026Pending=false,sp2026State="idle",SP2026_EDITORIAL=null;
const SP2026_BOOT=typeof window!=="undefined"?window.JHSpeciale2026Bootstrap:null;
const sp2026Path=id=>"media/speciale2026/"+id+".mp4";
function sp2026Validate(m,now=Date.now()){
 const stamp=Date.parse(m?.updatedAt),p=Date.parse(m?.publishedAt),a=Date.parse(m?.approvedAt),v=Date.parse(m?.verifiedAt),h=Date.parse(m?.assetPreflight?.checkedAt);
 if(m?.version!==1||m.id!=="speciale-2026"||m.date!==SP2026_DAY||m.status!=="published"||m.rightsLinear!==true||m.startAt!==SP2026_START_UTC||m.endAt!==SP2026_END_UTC||
  ![stamp,p,a,v,h].every(Number.isFinite)||a>p||v>h||h>p||p>stamp||m.assetPreflight?.method!=="HEAD+Range"||m.assetPreflight.count!==m.chapters?.length||stamp>now+300000||p>now||p>Date.parse(SP2026_START_UTC)||!Array.isArray(m.chapters)||m.chapters.length<1||m.chapters.length>40)return null;
 const seen=new Set(),chapters=[];let total=0;
 for(const c of m.chapters){
  const id="sp2026-"+String(chapters.length+1).padStart(2,"0"),url=sp2026Path(id),duration=Math.ceil(c?.durationMs/1000);
  if(c?.id!==id||!(c.url===url||c.url==="./"+url||c.url==="https://jhtv.eu/"+url)||typeof c.title!=="string"||!c.title.trim()||c.title.length>140||
   !Number.isInteger(c.durationMs)||c.durationMs<1000||c.durationMs>3600000||!Number.isInteger(c.bytes)||c.bytes<1024||c.bytes>80000000||!/^([a-f0-9]{64})$/.test(c.sha256||"")||seen.has(c.sha256)||c.rightsLinear!==true||!Number.isFinite(Date.parse(c.verifiedAt))||Date.parse(c.verifiedAt)>p)return null;
  seen.add(c.sha256);chapters.push({id,title:c.title.trim(),durationMs:c.durationMs,duration,url:"./"+url,bytes:c.bytes,sha256:c.sha256});total+=duration;
 }
 const budget=SP2026_END-SP2026_START,need=total+SP2026_GUARD*(chapters.length-1)+SP2026_FINAL,slack=budget-need;
 // A short editorial master cannot silently become minutes of repeated video or filler.
 if(slack<0||slack>15)return null;
 let start=SP2026_START;
 for(let i=0;i<chapters.length;i++){
  const e=chapters[i];e.start=start;e.padding=i===chapters.length-1?SP2026_FINAL+slack:SP2026_GUARD;e.end=e.start+e.duration+e.padding;start=e.end;
 }
 return{stamp,chapters};
}
async function sp2026VerifyAssets(x,fetcher=fetch){
 if(!x)return false;
 // Only metadata, never download videos to verify a manifest. A bounded HEAD check
 // ensures every declared MP4 is actually available before the TG override.
 try{for(let i=0;i<x.chapters.length;i+=4){const checks=await Promise.all(x.chapters.slice(i,i+4).map(async c=>{
  const r=await fetcher(c.url,{method:"HEAD",cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(10000)});
  return r.ok&&/^video\/mp4(?:;|$)/i.test(r.headers.get("content-type")||"")&&Number(r.headers.get("content-length"))===c.bytes;
 }));if(checks.some(ok=>!ok))return false}return true}catch{return false}
}
// A release generator binds a validated manifest and the already-approved Presepe
// snapshot to the static bundle. Viewers do not re-run the release HEAD checks.
const sp2026BootData=sp2026Validate(SP2026_BOOT?.special);
if(sp2026BootData){SP2026_DATA=sp2026BootData;sp2026Stamp=sp2026BootData.stamp;sp2026State="ready"}
async function sp2026Load(fetcher=fetch,now=Date.now()){
 const begins=Date.parse(SP2026_START_UTC),ends=Date.parse("2027-01-02T00:00:00Z");
 if(sp2026Pending||now<Date.parse("2026-12-30T00:00:00Z")||now>ends||sp2026BootData||now>=begins&&(SP2026_DATA||sp2026State==="absent"))return;
 sp2026Pending=true;sp2026State="checking";
 try{
  const path="media/speciale2026/episodes.json",get=async u=>{try{const r=await fetcher(u,{cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(2200)});return r.ok?sp2026Validate(await r.json(),now):null}catch{return null}};
  // Prefer local manifest. A valid local snapshot never waits for GitHub raw.
  const local=await get("./"+path),m=local||await get("https://raw.githubusercontent.com/jhcreator27/jh-tv/main/"+path);
  if(m&&m.stamp>sp2026Stamp){
   // On a fresh late-joining client without the static bundle, establish the
   // published documentary snapshot before committing the Speciale schedule.
   if(typeof fpById==="function"&&!fpById("sotto-la-stessa-stella-2026-12-31")){
    try{const r=await fetcher("./media/formats/episodes.json",{cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(2200)}),x=r.ok?fpValidate(await r.json(),now):null;if(x&&x.episodes.some(e=>e.id==="sotto-la-stessa-stella-2026-12-31")&&x.stamp>=fpStamp){FP_DATA=x.episodes;fpStamp=x.stamp}}catch{}
   }
   if(typeof fpById!=="function"||fpById("sotto-la-stessa-stella-2026-12-31")){SP2026_DATA=m;sp2026Stamp=m.stamp;document.dispatchEvent(new CustomEvent("jh-speciale2026-update"))}
  }
 }finally{sp2026Pending=false;sp2026State=SP2026_DATA?"ready":"absent"}
}
function sp2026Waiting(ch,now=Date.now()){
 return ch==="jhtv"&&now>=Date.parse(SP2026_START_UTC)&&now<Date.parse("2026-12-31T23:00:00Z")&&!SP2026_DATA&&(sp2026State==="idle"||sp2026State==="checking");
}
const sp2026ById=id=>SP2026_DATA?.chapters.find(c=>c.id===id)||null;
const special2026Is=p=>!!p&&String(p[4]||"").startsWith("sp2026:");
function sp2026Windows(d,fw){
 if(tgDateKey(d)!==SP2026_DAY||!SP2026_DATA||fw?.id!=="sotto-la-stessa-stella-2026-12-31"||fw.start!==1260||Math.round(fw.min*60)!==1674)return [];
 const chapters=SP2026_DATA.chapters.map(e=>({kind:"speciale2026",id:e.id,title:"SPECIALE 2026 · "+e.title.replace(/^speciale 2026 · /i,""),episode:e,start:e.start/60,min:(e.duration+e.padding)/60}));
 // The final ten seconds belong to the authentic system countdown, not another film.
 return chapters.concat([{kind:"speciale2026",id:"countdown",title:"Conto alla rovescia 2027",start:SP2026_END/60,min:(86400-SP2026_END)/60}]);
}
function sp2026Entry(w){return[tgClock(w.start),w.title,"JH TV · Speciale 2026","","sp2026:"+w.id,w.start,Math.round(w.min*60),0,0]}

/* Redazione JH NEWS. Gli orari sono i minuti del giorno italiano; la durata
   riservata è stabile, indipendente dalla rete e dalla durata dei file. */
const TG_LEGACY_WINDOWS=[{id:"mattina",start:420,min:120,title:"TG Mattina"},{id:"giorno",start:750,min:3,title:"TG Giorno"},{id:"sera",start:1200,min:3,title:"TG Sera"},{id:"riepilogo",start:1380,min:5,title:"TG Riepilogo"}];
/* Nuove finestre ogni mezz'ora dal 27/12 alle 21:00. La parte della
   giornata già trasmessa non viene riscritta retroattivamente. */
function tgHalfHourWindows(){
 return Array.from({length:48},(_,i)=>{
  const start=i*30,ed=[...TG_LEGACY_WINDOWS].reverse().find(x=>x.start<=start);
  if(!ed)return{id:"overnight",start,min:3,title:"JH NEWS · Notizie in breve"};
  const morning=start>=420&&start<540;
  return{id:ed.id,start,min:morning?30:ed.id==="riepilogo"?5:3,title:ed.title+(start===ed.start?"":" · replica")};
 });
}
const TG_WINDOWS=tgHalfHourWindows();
function tgWindowsFor(d){
 const day=tgDateKey(d);
 if(day<"2026-12-27")return TG_LEGACY_WINDOWS;
 if(day==="2026-12-27")return TG_LEGACY_WINDOWS.filter(x=>x.start<1260).concat(TG_WINDOWS.filter(x=>x.start>=1260));
 return TG_WINDOWS;
}
function tgRomeDate(now=new Date()){
 const a=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(now);
 const p=Object.fromEntries(a.map(x=>[x.type,x.value]));return new Date(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);
}
const tgDateKey=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const tgClock=m=>String(Math.floor(((m%1440)+1440)%1440/60)).padStart(2,"0")+":"+String(Math.floor(((m%60)+60)%60)).padStart(2,"0");
const tgIs=p=>!!p&&String(p[4]||"").startsWith("tg:");
/* JH TALK SHOW. Le puntate pubblicate prima dell'orario richiesto interrompono
   soltanto le repliche; gli orari dei quattro TG principali non slittano. */
const talkIs=p=>!!p&&String(p[4]||"").startsWith("talk:");
const quizIs=p=>!!p&&String(p[4]||"").startsWith("quiz:");
const formatIs=p=>!!p&&String(p[4]||"").startsWith("fmt:");
const nativeOriginalIs=p=>talkIs(p)||quizIs(p)||formatIs(p)||special2026Is(p);
const editorialPause=p=>tgIs(p)||nativeOriginalIs(p);
const talkEpisode=(d)=>typeof JHTalk!=="undefined"?JHTalk.forDate(tgDateKey(d)):null;
const TALK_PRINCIPAL=[{start:450},{start:753},{start:1203},{start:1385}];
const talkCanStart=(ep,d,start,ch="jhtv")=>typeof JHTalk!=="undefined"&&typeof JHTalk.canAir==="function"&&JHTalk.canAir(ep,tgDateKey(d),start,ch);
const talkWindow=(ep,start,seconds=ep.duration,offset=0)=>({kind:"talk",id:ep.id,start,min:seconds/60,title:"JH TALK SHOW · "+ep.title,episode:ep,offset});
function talkEntry(w){const e=w.episode;return[tgClock(w.start),w.title,"JH TALK SHOW · Puntata "+e.date+(w.offset?" · Ripresa":""),"","talk:"+e.id,w.start,Math.round(w.min*60),0,w.offset||0]}
function talkPrevious(d){const prev=new Date(d);prev.setDate(prev.getDate()-1);const e=talkEpisode(prev);
 if(tgDateKey(prev)<"2026-12-28"||!talkCanStart(e,prev,1385)||e.duration<=3300)return null;
 if(tgDateKey(prev)===SP2026_DAY&&editorialWindowsFor(prev).some(w=>w.kind==="speciale2026"))return null;
 return talkWindow(e,0,e.duration-3300,3300);
}
function quizAfterTalk(d,talks){
 if(tgDateKey(d)>=QUIZ_PRESERALE_FROM)return null;
 const e=JHQuiz.forDate(tgDateKey(d)),t=talks.find(x=>x.kind==="talk"&&x.start===1203);if(!e||!t)return null;
 let start=t.start+t.min;const min=e.duration/60,day=tgDateKey(d),pub=tgRomeDate(new Date(e.publishedAt));
 // Dec 31 21:00–21:28 is protected (documentary premiere). A collision means the quiz is deferred after it.
 if(day==="2026-12-31"&&start<1288&&start+min>1260)start=1289;
 // Anche l'eventuale replica autorizzata del documentario deve restare intera.
 for(const w of talks.filter(x=>x.kind==="format"))if(start<w.start+w.min&&start+min>w.start)start=Math.ceil(w.start+w.min)+1;
 // Do not overlap registered external live broadcasts. Shift only within evening; fixed TG 23:00 is absolute.
 const lives=typeof DIRS!=="undefined"&&typeof dirDay==="function"?DIRS.filter(x=>dirOn(x,"jhtv")&&dirDay(x.g,d)).sort((a,b)=>a.t-b.t):[];
 for(const l of lives)if(start<l.t+l.dur/60&&start+min>l.t)start=l.t+l.dur/60;
 if(start+min>1380||tgDateKey(pub)>day||tgDateKey(pub)===day&&(pub.getHours()*60+pub.getMinutes()+pub.getSeconds()/60)>start)return null;
 // Published On Demand must not precede the end of the actual first broadcast.
 const end=tgRomeDate(new Date(e.availableAt));
 if(tgDateKey(end)<day||tgDateKey(end)===day&&end.getHours()*60+end.getMinutes()+end.getSeconds()/60+0.02<start+min)return null;
 return{kind:"quiz",id:e.id,start,min,title:"LA SFIDA · "+e.title,episode:e,offset:0}
}
function quizPreserale(d,talks){
 const day=tgDateKey(d),e=JHQuiz.forDate(day);if(day<QUIZ_PRESERALE_FROM||!e)return null;
 const start=quizStartMinute(e.duration),min=(e.duration+QUIZ_PLAYOUT_PAD)/60,pre=quizRomeAt(day,start);
 if(!Number.isInteger(e.duration)||e.duration<900||e.duration>1200||e.rightsLinear!==true||e.premiereAt!==pre||Date.parse(e.publishedAt)>pre||e.availableAt!==pre+(e.duration+QUIZ_PLAYOUT_PAD)*1000||start+min>1200)return null;
 // Fixed premiere; conflicts fail closed, never shift an external live or cut an Original.
 const lives=typeof DIRS!=="undefined"&&typeof dirDay==="function"?DIRS.filter(x=>dirOn(x,"jhtv")&&dirDay(x.g,d)):[];
 if(talks.some(w=>start<w.start+w.min&&start+min>w.start)||lives.some(w=>start<w.t+w.dur/60&&start+min>w.t))return null;
 return{kind:"quiz",id:e.id,start,min,title:"LA SFIDA · "+e.title,episode:e,offset:0};
}
function quizEntry(w){const e=w.episode;return[tgClock(w.start),w.title,"LA SFIDA · Puntata "+e.date,e.id,"quiz:"+e.id,w.start,Math.round(w.min*60),0,0]}
function formatEntry(w){const e=w.episode;return[tgClock(w.start),w.title,e.format==="cinefumetto-news"?"JH ORIGINALS · Cinefumetto News":"JH ORIGINALS · Documentario","","fmt:"+e.id,w.start,Math.round(w.min*60),0,0]}
function editorialWindowsFor(d){
 if(tgDateKey(d)===SP2026_DAY&&SP2026_EDITORIAL)return SP2026_EDITORIAL.map(w=>({...w}));
 const regular=tgWindowsFor(d),talks=[],previous=talkPrevious(d),ep=talkEpisode(d);
 if(previous)talks.push(previous);
 // Le giornate passate non vengono riscritte: il nuovo servizio parte dal 28 dicembre.
 if(tgDateKey(d)>="2026-12-28")for(const x of TALK_PRINCIPAL)if(talkCanStart(ep,d,x.start))talks.push(talkWindow(ep,x.start,ep.duration+(typeof JHTalk.playoutPadding==="function"?JHTalk.playoutPadding(ep,tgDateKey(d),x.start,"jhtv"):0)));
 // Recupero unico della prima puntata, commissionato per il 28 dicembre:
 // dopo tutto il TG Mattina, prima che ricominci il cinema; nessun avvio retroattivo.
 if(tgDateKey(d)==="2026-12-28"&&!talkCanStart(ep,d,450)&&talkCanStart(ep,d,540))talks.push(talkWindow(ep,540));
 // Le quattro edizioni principali e il Talk integrale hanno precedenza:
 // un conflitto non autorizza a tagliare il documentario o l'altro format.
 const fw=typeof fpLinearWindow==="function"?fpLinearWindow(d):null;
 if(fw){
  const live=typeof DIRS!=="undefined"&&typeof dirDay==="function"?DIRS.filter(x=>dirOn(x,"jhtv")&&dirDay(x.g,d)):[];
  if(!talks.some(w=>w.start<fw.start+fw.min&&w.start+w.min>fw.start)&&
   !live.some(w=>w.t<fw.start+fw.min&&w.t+w.dur/60>fw.start)&&
   !regular.some(w=>[420,750,1200,1380].includes(w.start)&&w.start<fw.start+fw.min&&w.start+w.min>fw.start))talks.push(fw);
 }
 const q=tgDateKey(d)>=QUIZ_PRESERALE_FROM?quizPreserale(d,talks):quizAfterTalk(d,talks);if(q)talks.push(q);
 for(const cw of typeof fpCineWindows==="function"?fpCineWindows(d,"jhtv"):[]){
  const live=typeof DIRS!=="undefined"&&typeof dirDay==="function"?DIRS.filter(x=>dirOn(x,"jhtv")&&dirDay(x.g,d)):[];
  if(!talks.some(w=>w.start<cw.start+cw.min&&w.start+w.min>cw.start)&&
   !live.some(w=>w.t<cw.start+cw.min&&w.t+w.dur/60>cw.start)&&
   !regular.some(w=>[420,750,1200,1380].includes(w.start)&&w.start<cw.start+cw.min&&w.start+w.min>cw.start))talks.push(cw);
 }

 // The special is authorized only if the documentary genuinely occupies 21:00,
 // the approved chapter master fits, and no existing quiz/external live is cut.
 const actualFw=talks.find(w=>w===fw),sp=sp2026Windows(d,actualFw),spStart=SP2026_START/60;
 const overlap=(a,b,c,e)=>a<e&&c<b;
 const extraLives=typeof DIRS!=="undefined"&&typeof dirDay==="function"?(()=>{
  const all=DIRS.concat(typeof crLives==="function"?crLives():[]),prevDay=new Date(d);prevDay.setDate(prevDay.getDate()-1);
  return [[d,0],[prevDay,-1440]].flatMap(([when,offset])=>all.filter(x=>dirOn(x,"jhtv")&&dirDay(x.g,when)).map(x=>({...x,t:x.t+offset})));
 })():[];
 const specialActive=sp.length>0&&
  !talks.some(w=>w!==fw&&!(w.kind==="talk"&&w.start===1385)&&overlap(w.start,w.start+w.min,fw.start+fw.min,1440))&&
  !extraLives.some(w=>overlap(w.t,w.t+w.dur/60,fw.start+fw.min,1440));
 if(specialActive){
  fw.min+=SP2026_PRESEPE_GUARD/60; // preserve the documentary's last frames before the special
  const nightTalk=talks.findIndex(w=>w.kind==="talk"&&w.start===1385);if(nightTalk>=0)talks.splice(nightTalk,1);
  talks.push(...sp);
 }
 if(!talks.length)return regular;
 const mainStarts=new Set([420,750,1200,1380]);
 const remaining=[];
 for(const w of regular){
  if(specialActive&&w.start>=spStart)continue; // only the 31/12 main evening, including TG23
  if(mainStarts.has(w.start)){remaining.push(w);continue}
  const end=w.start+w.min,overlaps=talks.filter(t=>t.start<end&&t.start+t.min>w.start);
  if(!overlaps.length){remaining.push(w);continue}
  // Al mattino non cambia l'ora di rientro della programmazione: l'informazione
  // continua anche dopo una puntata che termina a metà finestra.
  if(w.start>=420&&w.start<540){
   const after=Math.max(...overlaps.map(t=>t.start+t.min));
   if(after<end)remaining.push({...w,start:after,min:end-after,title:"TG Mattina · informazione continua"});
  }
 }
 const result=remaining.concat(talks).sort((a,b)=>a.start-b.start);
 if(specialActive&&Date.now()>=Date.parse(SP2026_START_UTC))SP2026_EDITORIAL=result.map(w=>({...w}));
 return result;
}
const tgOffset=p=>Math.max(0,Number(p&&p[8])||0);
const tgSegment=(p,t,dur,off)=>{const a=p.slice();a[0]=tgClock(t);a[5]=t;a[6]=dur;a[8]=off;if(off>0&&p[3]&&!String(a[2]).includes("Ripresa"))a[2]="Ripresa · "+(p[2]||"JH TV");return a};
const tgEntry=(id,start,min,title)=>[tgClock(start),title,"JH NEWS · Informazione", "", "tg:"+id,start,Math.round(min*60),0,0];
/* Il tempo dei programmi è virtuale: una finestra di informazione congela
   il tempo dei film. Gli stessi input danno gli stessi punti di ripresa.
   Il resto della scaletta slitta; i programmi ritardati oltre mezzanotte
   vengono recuperati nella notte successiva, prima del TG Mattina. */
function tgInsertWindows(base,windows=TG_WINDOWS,preserveLive=false){
 // In the cinema rotation a real live slot pauses the films as well. Split the
 // live window around existing fixed editorial blocks, never advance a film's offset.
 if(preserveLive){
  const liveWindows=[];
  for(const p of base.filter(x=>x[7])){
   let parts=[[Math.max(0,p[5]),Math.min(1440,p[5]+p[6]/60)]];
   for(const w of windows.concat(liveWindows))parts=parts.flatMap(([a,b])=>b<=w.start||a>=w.start+w.min?[[a,b]]:[[a,Math.min(b,w.start)],[Math.max(a,w.start+w.min),b]].filter(([x,y])=>y>x));
   for(const [a,b] of parts)if(b>a)liveWindows.push({kind:"live",start:a,min:b-a,entry:p});
  }
  return tgInsertWindows(base.filter(x=>!x[7]),windows.concat(liveWindows).sort((a,b)=>a.start-b.start));
 }
 const ranges=[];let delay=0,lo=-1440;
 for(const w of windows){const hi=w.start-delay;ranges.push({lo,hi,delay});lo=hi;delay+=w.min}
 ranges.push({lo,hi:2880,delay});
 const out=windows.map(w=>w.kind==="live"?tgSegment(w.entry,w.start,Math.round(w.min*60),0):w.kind==="talk"?talkEntry(w):w.kind==="quiz"?quizEntry(w):w.kind==="format"?formatEntry(w):w.kind==="speciale2026"?sp2026Entry(w):tgEntry(w.id,w.start,w.min,w.title));
 for(let i=0;i<base.length;i++){
  const p=base[i],st=Number(p[5]);if(!Number.isFinite(st)||p[7])continue;
  const next=base[i+1]?.[5];const en=Math.min(p[6]>0?st+p[6]/60:(Number.isFinite(next)?next:1440),Number.isFinite(next)?next:2880);
  if(en<=st)continue;
  for(const r of ranges){const a=Math.max(st,r.lo),b=Math.min(en,r.hi);if(b<=a||b+r.delay<=0)continue;
   const start=a+r.delay,dur=Math.round((b-a)*60),off=tgOffset(p)+Math.round((a-st)*60);if(dur<1)continue;
   // Una diretta esterna non si può mettere in pausa: al rientro si torna live.
   out.push(tgSegment(p,start,dur,p[7]?0:off));
  }
 }
 // Le dirette reali restano all'orario originale; solo il TG ha priorità.
 const live=[];
 for(const p of base.filter(x=>x[7])){let parts=[[p[5],p[5]+p[6]/60]];for(const w of windows)parts=parts.flatMap(([a,b])=>b<=w.start||a>=w.start+w.min?[[a,b]]:[[a,Math.min(b,w.start)],[Math.max(a,w.start+w.min),b]].filter(([x,y])=>y>x));for(const[a,b]of parts)if(b>0&&a<1440)live.push(tgSegment(p,a,Math.round((b-a)*60),0))}
 const rest=out.flatMap(p=>{if(editorialPause(p))return[p];let parts=[[p[5],p[5]+p[6]/60]];for(const l of live){const a=l[5],b=a+l[6]/60;parts=parts.flatMap(([x,y])=>y<=a||x>=b?[[x,y]]:[[x,Math.min(y,a)],[Math.max(x,b),y]].filter(([m,n])=>n>m))}
 return parts.map(([a,b])=>tgSegment(p,a,Math.round((b-a)*60),tgOffset(p)+Math.round((a-p[5])*60)))});
 return rest.concat(live).sort((a,b)=>a[5]-b[5]);
}
function tgNewsSchedule(d=tgRomeDate()){
 const normal=()=>Array.from({length:96},(_,i)=>tgEntry("news",i*15,15,"JH NEWS · Notizie 24 ore su 24")),e=talkEpisode(d),windows=[];
 if(tgDateKey(d)>="2026-12-28"&&talkCanStart(e,d,1260,"news"))windows.push(talkWindow(e,1260));
 for(const cw of typeof fpCineWindows==="function"?fpCineWindows(d,"news"):[]){
  if(!windows.some(w=>w.start<cw.start+cw.min&&w.start+w.min>cw.start))windows.push(cw);
 }
 if(!windows.length)return normal();
 const rows=normal().flatMap(p=>{let parts=[[p[5],p[5]+p[6]/60]];for(const w of windows)parts=parts.flatMap(([a,b])=>b<=w.start||a>=w.start+w.min?[[a,b]]:[[a,Math.min(b,w.start)],[Math.max(a,w.start+w.min),b]].filter(([x,y])=>y>x));return parts.map(([a,b])=>tgEntry("news",a,b-a,"JH NEWS · Notizie 24 ore su 24"))});
 return rows.concat(windows.map(w=>w.kind==="format"?formatEntry(w):talkEntry(w))).sort((a,b)=>a[5]-b[5]);
}
/* Solo per mostrarlo: i pezzi di uno stesso programma tornano un titolo solo, dall'inizio alla fine vera. Le repliche del TG non fanno riga:
   il campo 9 del programma dice a che ora lo interrompono. I quattro TG principali e il talk restano. Il player usa sempre i pezzi. */
const tgPausa=p=>tgIs(p)&&(p[4]==="tg:overnight"||/· replica$/.test(p[1]));
function tgMerge(L){const R=[];let pausa=[];
 for(const p of L||[]){const a=R[R.length-1],fine=a&&a[5]+a[6]/60;
  if(tgIs(p)&&a&&a[4]===p[4]&&Math.abs(fine-p[5])<.02){a[6]+=p[6];continue}
  if(tgPausa(p)||String(p[4]||"").startsWith("clip:hourly-")){pausa.push(p[5]);continue}
  if(a&&!editorialPause(a)&&!p[7]&&tgOffset(p)>0&&a[1]===p[1]&&a[3]===p[3]){a[6]=Math.round((p[5]-a[5])*60)+p[6];a[9]=(a[9]||[]).concat(pausa);pausa=[];continue}
  pausa=[];R.push(p.slice())}
 return R}
/* Le finestre TG spostano in avanti il tempo dei film, oltre tre ore a fine giornata: senza correzione la prima serata andrebbe in onda di notte.
   La sera (serie delle 18 e film) si aggancia alla fine del TG delle 20; i programmi del pomeriggio che non ci stanno più passano dopo la seconda serata. */
function tgSerata(base,windows,d){
 const ip=base.findIndex(p=>p[5]>=1200&&p[5]<1380&&p[6]>=2400&&p[3]&&!p[7]&&!/^Serie/.test(p[2])&&!isSpot(p));if(ip<0)return base;
 let is=base.findIndex(p=>p[5]>=1080&&!p[7]&&!isSpot(p));if(is<0||is>ip)is=ip;
 const min=windows.reduce((a,w)=>w.start<1200?a+w.min:a,0),s=1200-min-base[ip][5];if(s>=0)return base;
 const lim=base[is][5]+s,sposta=(p,t)=>{const a=p.slice();a[5]=t;a[0]=tgClock(t);return a},out=[],fuori=[];
 base.forEach((p,i)=>{if(p[7])out.push(p);else if(i>=is)out.push(sposta(p,p[5]+s));else if(p[5]+p[6]/60<=lim)out.push(p);else if(p[3]&&!isSpot(p))fuori.push(p)});
 const metti=(da,a)=>{for(let k=0;k<fuori.length;){const p=fuori[k],e=da+p[6]/60;if(e<=a){out.push(sposta(p,da));da=Math.ceil(e)+1;fuori.splice(k,1)}else k++}return da};
 const fine=L=>L.reduce((m,p)=>p[7]?m:Math.max(m,p[5]+p[6]/60),0),visti=new Set(base.map(p=>p[3])),agg=(x,t)=>{visti.add(x.vid);out.push([tgClock(t),x.title,x.sub,x.vid,"",t,x.dur,0]);return Math.ceil(t+x.dur/60)+1};let t=metti(Math.ceil(fine(out.filter(p=>p[5]<lim)))+1,lim);
 /* il vuoto prima della sera: un titolo più lungo non ancora in programma oggi, poi contenuti brevi senza ripeterli */
 const n=dnum(d),liberi=max=>(typeof LIB==="undefined"||!LIB?[]:LIB).filter(x=>(typeof jhCinemaAllowed!=="function"||jhCinemaAllowed(x,d))&&x.on&&x.vid&&!visti.has(x.vid)&&x.dur>0&&x.dur/60<=max&&x.tipo!=="adulti"&&!/natale|pasqua/.test(x.tipo)&&!/fede|news|notizi/.test(x.f||"")&&!/episodio|\bep\.|puntata/i.test(x.title)).sort((a,b)=>b.dur-a.dur||(a.vid<b.vid?-1:1));
 for(let k=0;lim-t>=3&&k<8;k++){const L=liberi(lim-t);if(!L.length)break;t=agg(L[k?0:n%Math.min(4,L.length)],t)}
 metti(Math.ceil(fine(out))+1,1818-windows.reduce((a,w)=>a+w.min,0)); // tutto finito prima del TG Mattina di domani
 return out.sort((a,b)=>a[5]-b[5]);
}
const tgBase=(d,ch,windows)=>{const base=buildTodayBase(d,ch);return tgDateKey(d)<"2026-12-28"||specialName(d,ch)?base:tgSerata(base,windows,d)};
/* I TG dividono i film in parti: qui un film torna intero, dalla parte data fino all'ultima prima di un altro titolo. */
function tgFilm(L,p){let sec=0,end=p[5];for(let i=L.indexOf(p);i<L.length;i++){const q=L[i];if(editorialPause(q)||String(q[4]||"").startsWith("clip:hourly-"))continue;if(q!==p&&(!p[3]||q[3]!==p[3]||!tgOffset(q)))break;sec+=q[6];end=q[5]+q[6]/60}return{sec,end}}
/* Il film della sera: meglio uno che comincia, altrimenti uno già iniziato. */
const tgPrima=(L,ok)=>L.find(q=>!tgOffset(q)&&ok(q))||L.find(ok);
/* un canale che trasmette lo stesso programma quasi tutto il giorno non ha un «fino alle» utile */
const tgSempre=q=>tgIs(q)&&q[6]>=72000;
/* Riempie i vuoti dopo il recupero notturno con elementi interi della Libreria,
   senza alterare gli orari dei TG, delle dirette o degli Originals già fissati. */
function jhFillCinemaGaps(rows,d){
 if(typeof jhCinemaAllowed!=="function"||typeof LIB==="undefined"||!LIB?.length)return rows;
 const used=new Set(rows.map(p=>p[3])),dn=dnum(d),out=[];
 const pool=LIB.filter(it=>it.on&&it.vid&&it.dur>=60&&it.tipo!=="adulti"&&it.tipo!=="natale"&&it.tipo!=="pasqua"&&jhCinemaAllowed(it,d)&&pubDn(it)<dn&&!/news|notizi/.test(it.f||"")&&!/episodio|\bep\.|puntata/i.test(it.title));
 for(let i=0;i<rows.length;i++){
  const p=rows[i],next=rows[i+1];out.push(p);if(!next||!p[6])continue;
  let t=Math.max(0,Math.ceil(p[5]+p[6]/60)+1),limit=Math.min(1440,next[5]);
  for(let n=0;n<5&&limit-t>=5;n++){
   const eligible=pool.filter(it=>!used.has(it.vid)&&it.dur/60+1<=limit-t).sort((a,b)=>b.dur-a.dur||a.vid.localeCompare(b.vid));
   if(!eligible.length)break;const it=eligible[0];used.add(it.vid);out.push([tgClock(t),it.title,"Selezione cinema · "+it.sub,it.vid,"",t,it.dur,0,0]);t=Math.ceil(t+it.dur/60)+1;
  }
 }
 return out;
}
function buildToday(dd,ch){
 ch=ch||CH;const d=dd?new Date(dd):((ch==="jhtv"||ch==="news"||typeof isFilmTheme==="function"&&isFilmTheme(ch))?tgRomeDate():new Date());
 if(ch==="news")return tgNewsSchedule(d);
 if(ch!=="jhtv"||tgDateKey(d)<"2026-12-27")return buildTodayBase(d,ch);
 const whole=typeof jhCinemaDay==="function"&&jhCinemaDay(d),cinema=whole&&!specialName(d,ch);
 const windows=editorialWindowsFor(d),base=tgBase(d,ch,windows),main=tgInsertWindows(base,windows,cinema).filter(p=>p[5]<1440);const prev=new Date(d);prev.setDate(d.getDate()-1);
 const changedSpecial=specialName(d,ch)!==specialName(prev,ch);
 const done=rows=>cinema?jhFillCinemaGaps(rows,d):rows;
 if(tgDateKey(prev)<"2026-12-27"||(!whole&&changedSpecial))return done(main);
 const wp=editorialWindowsFor(prev),past=tgInsertWindows(tgBase(prev,ch,wp),wp,typeof jhCinemaDay==="function"&&jhCinemaDay(prev)&&!specialName(prev,ch));
 const priorTail=talkPrevious(d),tailDelay=priorTail?priorTail.min:0;
 // Recupera la coda precedente nella notte, nel tempo virtuale di oggi,
 // non sopra le nuove finestre TG. La parte sostituita del giorno non
 // viene duplicata: il programma che incrocia il confine riprende all'offset.
 const pastStarted=new Set(past.filter(p=>p[5]<1440&&p[5]+p[6]/60>0&&p[3]).map(p=>p[3]));
 const keepCarry=p=>changedSpecial&&whole?!!(p[3]&&pastStarted.has(p[3])):!cinema||!p[3]||p[7]||pastStarted.has(p[3])||!LIB?.some(it=>it.vid===p[3]&&!jhCinemaAllowed(it,d));
 const carried=past.filter(p=>keepCarry(p)&&!editorialPause(p)&&p[5]+p[6]/60>1440&&p[5]<1440+420).map(p=>{
   const a=Math.max(1440,p[5]),b=Math.min(1440+420,p[5]+p[6]/60);
   return b>a?tgSegment(p,a-1440-tailDelay,Math.round((b-a)*60),tgOffset(p)+Math.round((a-p[5])*60)):null
 }).filter(Boolean);
 if(!carried.length)return done(main);
 const cap=Math.max(...carried.map(p=>p[5]+p[6]/60));
 const remaining=base.flatMap(p=>{
   if(p[7])return [p];
   // Non iniziare un titolo nuovo a metà per recuperare la coda della notte.
   if(whole&&p[3]&&p[5]<cap)return [];
   const start=Math.max(cap,p[5]),end=p[5]+p[6]/60;
   return end>start?[tgSegment(p,start,Math.round((end-start)*60),tgOffset(p)+Math.round((start-p[5])*60))]:[];
 });
 // Sostituisci il titolo saltato durante il recupero con uno che entra per
 // intero nel tempo virtuale ancora disponibile, prima di inserire pause e TG.
 if(whole&&typeof LIB!=="undefined"&&LIB?.length){
  const used=new Set(carried.concat(remaining).map(p=>p[3])),next=remaining.find(p=>!p[7]&&p[5]>=cap);
  let t=Math.ceil(cap)+1;const limit=next?next[5]:cap;
  const kind=holidaySpecial(d,ch),category=kind==="famiglia"?"Famiglia":kind==="magia"?"Fantasy":"";
  for(let n=0;n<5&&limit-t>=10;n++){
   const eligible=LIB.filter(it=>it.on&&it.vid&&!used.has(it.vid)&&it.dur>=60&&it.dur/60+1<=limit-t&&it.tipo!=="adulti"&&jhCinemaAllowed(it,d)&&pubDn(it)<dnum(d)&&(!category||it.cats?.includes(category))&&(category||!['natale','pasqua'].includes(it.tipo))&&!/news|notizi/.test(it.f||"")&&!/episodio|\bep\.|puntata/i.test(it.title)).sort((a,b)=>b.dur-a.dur||a.vid.localeCompare(b.vid));
   if(!eligible.length)break;const it=eligible[0];used.add(it.vid);remaining.push([tgClock(t),it.title,"Selezione cinema · "+it.sub,it.vid,"",t,it.dur,0,0]);t=Math.ceil(t+it.dur/60)+1;
  }
 }
 return done(tgInsertWindows(carried.concat(remaining).sort((a,b)=>a[5]-b[5]),windows,cinema).filter(p=>p[5]<1440));
}
// ---- js/main/01-palinsesto.js ----
const esc=s=>String(s).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const JH_YT="UCAQ7OgAP_7bKdudH7Xzt-mQ"; // canale YouTube JH PLAY: va in onda quando una riga non ha un video
const JH_DEFAULT="PLJVc5Cae7nzY";let JH_LIST=JH_DEFAULT; // playlist JH TV: va in onda nelle fasce senza link e se il foglio non è raggiungibile
let JH_COUNT=72;const plSlot=()=>Math.floor(Date.now()/(30*60000));const plIndex=()=>plSlot()%JH_COUNT; // il numero esatto lo legge da YouTube
const REGIA="1k0RfKEsp_eAr22Et5erWKmaRquF-YmmuaOEw4fY2IEc"; // foglio Google "JH TV Regia"
const CSV="https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet=Palinsesto&headers=1";
const GG=["dom","lun","mar","mer","gio","ven","sab"];
const PAL0=[["07:00","Il Vespro · Buongiorno Palermo","Notizie dal territorio",""],["09:00","Il Meglio del Web","Curiosità e trend del giorno",""],["11:00","Officina Mente","Creiamo lavoro",""],["13:00","Il Vespro · Mezzogiorno","Attualità e storie di persone",""],["14:00","Cos'è l'amore?","Risposte e motivazione",""],["16:00","Captain Sicilia","JH Superheroverse",""],["18:00","Dentro la creatività","Storie dietro le idee",""],["20:00","Il Vespro · Sera","L'edizione della sera",""],["20:30","JH Studios Music","Videoclip con la voce di Adriano",""],["21:30","JH Play Doc","Reportage e documentari",""],["23:30","Il Meglio del Web · Notte","Il meglio della giornata",""]];
let PAL=[];
let fromSheet=false;
const toMin=t=>{const m=String(t).match(/(\d{1,2})[:.](\d{2})/);return m?(+m[1])*60+(+m[2]):null};
const hhmm=m=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(Math.floor(m%60)).padStart(2,"0");
function parseCSV(t){const out=[];let row=[],f="",q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===","){row.push(f);f=""}else if(c==="\n"){row.push(f);out.push(row);row=[];f=""}else if(c!=="\r")f+=c}if(f||row.length){row.push(f);out.push(row)}return out}
function listId(u){const m=String(u||"").match(/[?&]list=([\w-]{10,})/);return m?m[1]:""}
function vidId(u){u=String(u||"").trim();if(/^[\w-]{11}$/.test(u))return u;if(/\/playlist\?/.test(u))return "";const m=u.match(/(?:v=|youtu\.be\/|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/);return m?m[1]:""}
function dayMatch(g,d){const w=d.getDay();if(!g||g==="tutti")return true;if(g==="lun-ven")return w>=1&&w<=5;if(g==="sab-dom")return w===0||w===6;return g.split(/[\s,;]+/).includes(GG[w])}
const toSec=t=>{const m=String(t||"").match(/(\d+):(\d{2})(?::(\d{2}))?/);return m?(+m[1])*3600+(+m[2])*60+(+(m[3]||0)):0};
const fmtDur=sec=>{const hh=Math.floor(sec/3600),mm=Math.round(sec%3600/60);return sec?(hh?hh+" h ":"")+(mm?mm+" min":""):""};
let RAW=null;
// ================= PALINSESTO AUTOMATICO A ROTAZIONE (scheda "Libreria") =================
let AUTO=false,AUTO_NEXT=false,LIB=null,AUTO_CACHE={},LIBSIG="",ONLYAUTH=false;
/* ===== Canali: JH TV (generalista) e JH Azione (tematico) ===== */
const CHS={jhtv:{name:"JH TV",sub:"la televisione di JH STUDIOS",url:"./"},azione:{name:"JH Azione",sub:"il canale d'azione di JH TV",url:"./?ch=azione"},news:{name:"JH NEWS",sub:"l'informazione di JH STUDIOS",url:"./?ch=news"},avventura:{name:"JH Avventura",sub:"il canale dell'avventura di JH TV",url:"./?ch=avventura"},animazione:{name:"JH Animazione",sub:"il canale dell'animazione di JH TV",url:"./?ch=animazione"},commedia:{name:"JH Commedia",sub:"il canale della commedia di JH TV",url:"./?ch=commedia"},crime:{name:"JH Crime",sub:"inchieste, documentari e film crime",url:"./?ch=crime"}};
const CHNUM={jhtv:1,azione:2,news:3,avventura:4,animazione:5,commedia:6,crime:7},CHORD=["jhtv","azione","news","avventura","animazione","commedia","crime"];
const CHBADGE={jhtv:"",azione:"AZIONE",news:"NEWS",avventura:"AVVENTURA",animazione:"ANIMAZIONE",commedia:"COMMEDIA",crime:"CRIME"};
const chCls=c=>{c=c||CH;return c==="azione"?" az":c==="news"?" nw":c==="avventura"?" av":c==="animazione"?" an":c==="commedia"?" cm":c==="crime"?" crm":""};
let CH=(()=>{try{const c=new URLSearchParams(location.search).get("ch");return CHORD.includes(c)?c:"jhtv"}catch(e){return"jhtv"}})(),CH2=CH==="jhtv"?"azione":"jhtv",CHNEXT=CHORD[(CHORD.indexOf(CH)+1)%CHORD.length];
const BASE_BUG=CH==="azione"?"img/canali/jh-azione.webp":"logo-bug.png"; const NEWS_BUG="img/canali/jh-news-2027-hd.svg"; const NEWS_TV_BUG="img/canali/jh-news-2027-tvbug.png"; let BUG=CH==="news"?NEWS_BUG:BASE_BUG; // logo di rete in onda: JH Azione ha il suo, il sito resta JH TV
/* ===== Categorie dei contenuti (colonna I della Libreria, una o più separate da virgola) ===== */
const CATS=["Film cristiani","Cortometraggi","Sport","Live e dirette","Azione","Azione e avventura","Avventura","Animazione","Commedia","Crime","Documentari","Drammatico","Famiglia","Fantasy","Storia","Horror","Kids","Korean Drama","Musica","Mistero","Reality","Romantico","Sci-Fi & Fantasy","Fantascienza","Soap Opera","Thriller","Film TV","Guerra","Guerra e politica","Western"];
const CATIC={"Film cristiani":"✝","Cortometraggi":"🎬","Sport":"⚽","Live e dirette":"🔴","Azione":"💥","Azione e avventura":"🧭","Avventura":"🗺️","Animazione":"🎨","Commedia":"😄","Crime":"🕵️","Documentari":"🎥","Drammatico":"🎭","Famiglia":"👨‍👩‍👧","Fantasy":"🧙","Storia":"🏛️","Horror":"👻","Kids":"🧸","Korean Drama":"🇰🇷","Musica":"🎵","Mistero":"🔍","Reality":"📺","Romantico":"❤️","Sci-Fi & Fantasy":"🪐","Fantascienza":"🚀","Soap Opera":"💬","Thriller":"🔪","Film TV":"📼","Guerra":"🎖️","Guerra e politica":"🌍","Western":"🤠"};
const CATN={};CATS.forEach(c=>CATN[c.toLowerCase()]=c);
const CATALIAS={"biblico e fede":"Film cristiani","fede":"Film cristiani","cristiano":"Film cristiani","cristiani":"Film cristiani","arti marziali":"Azione","poliziesco":"Crime","biografico":"Storia","docuserie":"Documentari","documentario":"Documentari","serie":"Soap Opera","serie tv":"Soap Opera","cortometraggio":"Cortometraggi","corto":"Cortometraggi","corti":"Cortometraggi","natale":"Famiglia","sci-fi":"Fantascienza","scifi":"Fantascienza","kdrama":"Korean Drama","k-drama":"Korean Drama","live":"Live e dirette","diretta":"Live e dirette","dirette":"Live e dirette","ragazzi":"Kids","bambini":"Kids","giallo":"Mistero","musicale":"Musica","romantica":"Romantico","drammatica":"Drammatico","dramma":"Drammatico"};
function catParse(s,it){const out=[];String(s||"").split(/\s*[,;|]\s*/).forEach(x=>{x=x.trim().toLowerCase();if(!x)return;const c=CATN[x]||CATALIAS[x];if(c&&!out.includes(c))out.push(c)});
 if(!out.length){const f=it.f||"";if(/news|notizi/.test(f))out.push("Documentari");else{const d={"documentari e report":"Documentari","mattina":"Documentari","ragazzi e giovani":"Kids","fede":"Film cristiani","nerd":"Documentari","film fantasy":"Fantasy"}[f];if(d)out.push(d)}if(it.tipo==="natale"&&!out.includes("Famiglia"))out.push("Famiglia")}
 return out}
let GSEL=new Set();try{GSEL=new Set(JSON.parse(localStorage.getItem("jh_gsel")||"[]").filter(c=>CATS.includes(c)))}catch(e){}
const ACT=/azione|thriller|fantascienza|sci-fi|guerra(?! e politica)|crime|western|avventura/i;
/* JH Avventura: film con la categoria «Avventura» o «Azione e avventura» (o «avventura» nel sottotitolo) */
const ADV=/avventur/i;
/* JH Animazione: film e serie con la categoria «Animazione» o «Cartoon» */
const ANI=/animazion|cartoon|\banime\b/i;
/* JH Commedia: film con la categoria «Commedia» (o «commedia» nel sottotitolo) */
const COM=/commedi/i;
const REGIAM=(()=>{try{return new URLSearchParams(location.search).has("regia")}catch(e){return false}})();
if(REGIAM)window.__regia={lib:()=>LIB,auto:()=>autoFor(tgRomeDate()),build:(d,ch)=>buildToday(d,ch),act:ACT};
function dirOk(d){d=String(d||"").toLowerCase();if(/non autorizzat|bloccat/.test(d))return false;if(!ONLYAUTH)return true;return /propri|autorizzazione|creative|licenz/.test(d)}
const dkey=d=>d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();
const isXmasDay=d=>d.getMonth()===11||(d.getMonth()===0&&d.getDate()<=6);
// Speciale editoriale una tantum, solo sul canale generalista JH TV.
const isXmasSpecial=(d,ch)=>ch==="jhtv"&&d.getFullYear()===2026&&d.getMonth()===11&&(d.getDate()===25||d.getDate()===26);
const XMAS_SLATE="slate:natale";
const isFaithSpecial=(d,ch)=>ch==="jhtv"&&d.getFullYear()===2026&&d.getMonth()===11&&(d.getDate()===24||d.getDate()===27);
// Festività 2026/27: solo il canale generalista, senza toccare la rotazione ordinaria.
const holidaySpecial=(d,ch)=>ch!=="jhtv"?"":(d.getFullYear()===2026&&d.getMonth()===11&&d.getDate()===31)||(d.getFullYear()===2027&&d.getMonth()===0&&d.getDate()===1)?"famiglia":d.getFullYear()===2027&&d.getMonth()===0&&d.getDate()===6?"magia":"";
const HOLIDAY_SLATE="slate:festivita";
const specialName=(d,ch)=>isXmasSpecial(d,ch)?"Speciale Natale":isFaithSpecial(d,ch)?"Speciale Film cristiani":holidaySpecial(d,ch)==="famiglia"?"Speciale Capodanno · Famiglia":holidaySpecial(d,ch)==="magia"?"Speciale Befana · Magia":"";
const isEditorialSpecial=(d,ch)=>!!specialName(d,ch);
const FAITH_SLATE="slate:fede";
const isEasterDay=d=>{const e=easter(d.getFullYear());const x=(new Date(d.getFullYear(),d.getMonth(),d.getDate())-e)/864e5;return x>=-7&&x<=2};
/* Colonne della Libreria lette per NOME intestazione (riga 1), con la regola comune di js/jhtv-colonne.js. */
const LIB_KEYS=["title","sub","link","dur","fascia","tipo","attivo","note","gen","dir","ev","cr","pub","plot","cast","yr"];
let LIBI=null;
function libIdx(rows){const I=jhColIdx(rows[0]||[],JH_COLS.libreria,"Libreria"),m={};LIB_KEYS.forEach((k,n)=>m[k]=I[n]);return m}
function parseLib(rows){const I=LIBI||libIdx(rows);const c=(r,k)=>r[I[k]];
 return rows.slice(1).map((r,i)=>({id:i,title:String(c(r,"title")||"").trim(),sub:String(c(r,"sub")||"").trim(),vid:vidId(c(r,"link")),dur:toSec(c(r,"dur")),f:String(c(r,"fascia")||"").trim().toLowerCase(),tipo:String(c(r,"tipo")||"Normale").trim().toLowerCase(),gen:String(c(r,"gen")||"").trim(),dir:String(c(r,"dir")||"").trim(),ev:/^s[iì]$/i.test(String(c(r,"ev")||"").trim()),on:!/^no$/i.test(String(c(r,"attivo")||"").trim())&&dirOk(c(r,"dir")),note:String(c(r,"note")||"").trim(),cr:String(c(r,"cr")||"").trim(),pub:String(c(r,"pub")||"").trim(),plot:String(c(r,"plot")||"").trim(),cast:String(c(r,"cast")||"").trim(),yr:String(c(r,"yr")||"").trim()})).map(it=>{it.prio=!!(it.ev||it.tipo==="originals"||/anteprima|prima visione|novit[aà]|nuova produzione/i.test(it.note+" "+it.sub));it.cats=catParse(it.gen,it);it.gen=it.cats.join(" · ");return it})
 .filter(x=>x.title&&x.vid&&x.on).map(x=>Object.assign(x,{dur:x.dur||3600}))}
/* Video dei creator (JH STUDIO, da Firebase): entrano in On Demand, categorie, ricerca e suggerimenti come gli altri titoli.
   Non entrano mai nel palinsesto da qui (it.src==="creator"): in TV ci vanno solo se la redazione li aggiunge alla Libreria. */
let EXTRA_LIB=[];
async function loadLib(){try{const r=await fetch("https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet=Libreria&headers=1&t="+Date.now());if(!r.ok)return;const t=await r.text();if(/^\s*</.test(t))return;
 const RR=parseCSV(t);LIBI=libIdx(RR);BLOCKVID=new Set(RR.slice(1).filter(r=>/^no$/i.test(String(r[LIBI.attivo]||"").trim())||!dirOk(r[LIBI.dir])).map(r=>vidId(r[LIBI.link])).filter(Boolean));const L0=parseLib(RR),have=new Set(L0.map(x=>x.vid)),L=L0.concat(EXTRA_LIB.filter(x=>!have.has(x.vid)&&!BLOCKVID.has(x.vid)));const sig=JSON.stringify(L);if(sig===LIBSIG)return;LIBSIG=sig;LIB=L;AUTO_CACHE={};odxBuild(true);if(AUTO||AUTO_NEXT||CH!=="jhtv"||isEditorialSpecial(new Date(),CH))refreshPal();try{renderPal()}catch(e){}try{renderOrig();renderApex();renderOD();if(curPage==="profilo")renderProfile();if(curPage==="associazioni"&&location.hash.startsWith("#associazioni/"))renderAssociations(location.hash.slice(1))}catch(e){}}catch(e){}}
const c5=m=>Math.ceil(m/5)*5,c15=m=>Math.ceil((m-1)/15)*15;
const THEMES={1:["Lunedì Dramma",/drammatic|storia/i],2:["Martedì Thriller",/thriller|azione/i],3:["Mercoledì Commedia",/commedia/i],4:["Giovedì Romantico",/romantic|commedia/i],5:["Venerdì Azione",/azione|fantascienza|thriller/i]};
// Fasce: 07-12 ragazzi e giovani · 12-15 film fantasy · 15-20 documentari e report · 20-23:30 film · 23:30-07 repliche
const W_RAG=[420,720],W_FAN=[720,900],W_DOC=[900,1200],W_FILM=[1200,1410],NIGHT_END=1860,ADULT_FROM=1350; /* tutela minori: «Adulti» (VM 14) solo dopo le 22:30 */
const QMAP={"ragazzi":"ragazzi","ragazzi e giovani":"ragazzi","giovani":"ragazzi","fantasy":"fantasy","film fantasy":"fantasy","documentari":"documentari","documentari e report":"documentari","report":"documentari","film":"film",
 "mattina":"documentari","pomeriggio":"film","prima serata":"film","seconda serata":"film"};
const KIDQ=["ragazzi e giovani","nerd"];
/* pausa fissa tra un film e l'altro sui canali a rotazione (uguale su tutti i dispositivi: il palinsesto non deve dipendere dalla durata dello spot salvata nel browser) */
const BRK_MIN=1;

/* Spot Originals: unico break di 15 secondi all'ora, orario di Roma.
   Sui canali film il palinsesto include i secondi di pubblicità, non li sottrae
   al programma: il tempo di visione è congelato durante questa finestra. */
const HOURLY_SPOT_SEC=15;
const HOURLY_SPOTS=[
 {src:"media/spot/talk.mp4",sec:15,title:"Spot · JH TALK SHOW",list:"clip:hourly-talk"},
 {src:"media/spot/wrestling.mp4",sec:15,title:"Spot · JH WRESTLING SHOW",list:"clip:hourly-wrestling"},
 {src:"media/spot/batticuore.mp4",sec:15,title:"Spot · BATTICUORE ROSANERO",list:"clip:hourly-batticuore"}
];
const isFilmTheme=c=>["azione","avventura","animazione","commedia","crime"].includes(c);
const hourlyAsset=(minute)=>HOURLY_SPOTS[((Math.floor(minute/60)%3)+3)%3];
const hourlyEntry=t=>{const a=hourlyAsset(t);return{t,title:a.title,sub:"JH ORIGINALS · Spot promozionale",vid:"",list:a.list,dur:a.sec,promo:1}};
function themedSegments(start,seconds,skip=new Set()){
 let t=Math.round(start*60),left=Math.max(0,Math.round(seconds)),off=0,parts=[];
 while(left>0){
  const nextHour=(Math.floor(t/3600)+1)*3600,hour=nextHour-3600;
  if(!skip.has(hour/60)&&t<hour+HOURLY_SPOT_SEC)t=hour+HOURLY_SPOT_SEC;
  const take=Math.min(left,nextHour-t);
  if(take<=0){t=nextHour;continue}
  parts.push({t:t/60,dur:take,off});left-=take;off+=take;t+=take;
 }
 return parts
}
const themedEnd=(t,dur)=>{const a=themedSegments(t,dur),z=a[a.length-1];return z?z.t+z.dur/60:t};
function withHourlySpots(all){
 const out=[],blocked=all.filter(x=>x.live).map(x=>[x.t,x.t+x.dur/60]),skip=new Set();
 for(let at=-1440;at<1860;at+=60)if(blocked.some(([a,b])=>a<at+HOURLY_SPOT_SEC/60&&b>at))skip.add(at);
 // Le vere dirette hanno precedenza: non si interrompono né vengono falsamente ritardate.
 for(const x of all){if(x.live||!x.dur)continue;const end=themedEnd(x.t,x.dur);if(blocked.some(([a,b])=>x.t<a&&end>a&&x.t+x.dur/60<=a)){for(let at=Math.floor(x.t/60)*60;at<a;at+=60)skip.add(at)}}
 for(const x of all)if(x.live){out.push(x)}else{
   const a=themedSegments(x.t,x.dur||0,skip);
   for(const part of a)out.push({...x,...part,title:x.title,sub:part.off?"Ripresa · "+(x.sub||"JH TV"):x.sub})
 }
 // La giornata di oggi include solo i programmi iniziati prima delle 24.
 // Oltre mezzanotte mantieni gli spot che appartengono alla coda reale; il
 // resto sarà generato dal palinsesto del nuovo giorno, non da spot isolati.
 const horizon=Math.max(1440,...out.map(x=>x.t+(x.dur||0)/60));
 for(let at=-1440;at<horizon;at+=60){
  if(at<0&&!out.some(x=>x.t<=at&&x.t+x.dur/60>=at))continue;
  if(skip.has(at))continue;
  out.push(hourlyEntry(at));
 }
 return out.sort((a,b)=>a.t-b.t);
}

function planDay(d,Q,ch){const out=[],used=new Set(),aired=[],reps=new Map(),wd=d.getDay(),seasonX=isXmasDay(d),seasonE=isEasterDay(d);
 const cur=e=>e.eps?e.eps[e.i%e.eps.length]:e;
 let lastCat="";
 const take=(qn,t,end)=>{const q=Q[qn];if(!q||!q.length)return null;for(let pass=0;pass<2;pass++)for(let k=0;k<q.length;k++){const e=q[k],it=cur(e);if(used.has(e.id))continue;if(!pass&&lastCat&&it.cats&&(it.cats[0]+"|"+(it.cats[1]||""))===lastCat)continue;if(it.tipo==="adulti"&&t<ADULT_FROM)continue;if(end==null||t+it.dur/60<=end){q.splice(k,1);q.push(e);used.add(e.id);if(e.eps)e.i++;return it}}return null};
 const put=(it,t,lab,brand)=>{if(it.cats&&it.cats[0])lastCat=it.cats[0]+"|"+(it.cats[1]||"");const x={t,title:(lab||"")+it.title,sub:(brand?brand+" · ":"")+it.sub,vid:it.vid,list:"",dur:it.dur};out.push(x);if(!lab)aired.push(it);return c5(t+it.dur/60+1)};
 // priorità: nuove produzioni, anteprime, Originals e contenuti in evidenza tornano in onda ogni 2-3 giorni
 const takePrio=(qns,t,end,gapDays)=>{const dnP=Math.floor(d.getTime()/864e5),LP=Q.__last||(Q.__last={});let best=null;for(const qn of qns){const q=Q[qn];if(!q)continue;for(const e of q){if(e.eps||used.has(e.id))continue;const it=cur(e);if(!it.prio)continue;if(it.tipo==="adulti"&&t<ADULT_FROM)continue;if(t+it.dur/60>end)continue;const la=LP[e.id]==null?-1e9:LP[e.id];if(dnP-la<(gapDays||2))continue;if(!best||la<best.la)best={e,qn,la,it}}}
  if(!best)return null;const q=Q[best.qn];q.splice(q.indexOf(best.e),1);q.push(best.e);used.add(best.e.id);return best.it};
 const takeIf=(qns,ok,t,end)=>{for(const qn of qns){const q=Q[qn];if(!q)continue;for(let k=0;k<q.length;k++){const e=q[k],it=cur(e);if(used.has(e.id)||!ok(it))continue;if(it.tipo==="adulti"&&t<ADULT_FROM)continue;if(t+it.dur/60<=end){q.splice(k,1);q.push(e);used.add(e.id);if(e.eps)e.i++;return it}}}return null};
 const filler=(t,end)=>{out.push({t,title:CHS[ch].name+" · Selezione",sub:"I video della playlist JH TV",vid:"",list:JH_LIST,dur:(end-t)*60});return end};
 // riempie una fascia con le code indicate (in ordine di preferenza); se avanza tempo rimanda in replica cose della stessa fascia
 const fill=(qns,t,end,special,soft)=>{const start=t,mine=[];if(special){const s=take(special,t,end);if(s){t=put(s,t);mine.push(s)}}
  {const pr=ch==="jhtv"?takePrio(qns,t,end):null;if(pr){t=put(pr,t);mine.push(pr)}}
  // soft: l'ultimo programma può sforare di qualche minuto, così vanno in onda a turno anche i titoli più lunghi (non sempre gli stessi corti)
  let guard=0;while(end-t>=10&&guard++<60){let it=null;for(const qn of qns){it=take(qn,t,end+(soft&&end-t>=60?soft:0));if(it)break}if(!it)break;t=put(it,t);mine.push(it)}
  {const COMP={"ragazzi e giovani":["nerd","documentari e report"],"film fantasy":["film","nerd"],"documentari e report":["nerd","fede"],"film":["film fantasy"],"nerd":["film fantasy","ragazzi e giovani"],"fede":["documentari e report"]};
   const dn0=Math.floor(d.getTime()/864e5),LA=Q.__last||(Q.__last={});const alt=(COMP[qns[0]]||[]).filter(q=>!qns.includes(q));let g3=0;
   while(end-t>=10&&g3++<20){let best=null;for(const qn of qns.concat(alt)){const q=Q[qn];if(!q)continue;for(const e of q){if(e.eps||used.has(e.id))continue;const it=cur(e);if(it.tipo==="adulti"&&t<ADULT_FROM)continue;if(t+it.dur/60>end)continue;const la=LA[e.id]==null?-1e9:LA[e.id];if(dn0-la<2)continue;if(!best||la<best.la)best={e,qn,la,it}}}
    if(!best)break;const q=Q[best.qn];q.splice(q.indexOf(best.e),1);q.push(best.e);used.add(best.e.id);t=put(best.it,t);mine.push(best.it)}}
  const pool=mine.concat(aired.filter(a=>(qns.includes(a.q)||ch==="azione")&&!mine.includes(a)));let g2=0;
  while(end-t>=20&&pool.length&&g2++<20){const k=pool.findIndex(m=>(reps.get(m)||0)<1&&t+m.dur/60<=end&&!out.some(x=>x.vid===m.vid&&t-x.t<240));if(k<0)break;const rp=pool[k];reps.set(rp,(reps.get(rp)||0)+1);t=put(rp,t,"Replica · ")}
  if(end-t>=10)t=filler(t,end);return t};
 const DOC=["documentari e report"],RAG=["ragazzi e giovani","nerd"],FAN=["film fantasy"],FILM=["film"],NERD=["nerd"],FEDE=["fede"];
 // rotazione continua: chi va in onda passa in fondo alla coda, così il giorno dopo partono i programmi non ancora trasmessi
 if(ch==="news"){ // JH NEWS: documentari e report a rotazione, con le notizie in testa ogni ora (le più recenti per prime)
  const D=Q.nwdocs||[],N=Q.nwnews||[];let t=Q.__carry!=null?Math.max(420,Q.__carry):420;const END=1860;let g=0,rot=Q.__nrot||0;let brk=t;
  const pushIt=(it,lab)=>{out.push({t,title:it.title,sub:it.sub,vid:it.vid,list:it.art?"art:"+it.art:"",dur:it.dur});aired.push(it);t=Math.ceil(t+it.dur/60)+BRK_MIN+1};
  while(t<END&&g++<300){
   if(N.length&&t>=brk){pushIt(N[0]);if(N.length>1){pushIt(N[1+(rot%(N.length-1))]);rot++}brk=(Math.floor(t/60)+1)*60;continue}
   const okD=(e,strict)=>{const it=cur(e);if(it.tipo==="adulti"&&(t<ADULT_FROM||t>=END))return false;if(strict&&out.some(x=>x.vid===it.vid&&t-x.t<480))return false;return true};
   let k=D.findIndex(e=>okD(e,true));if(k<0)k=D.findIndex(e=>okD(e,false)&&!(out.length&&out[out.length-1].vid===cur(e).vid));
   if(k<0){if(N.length){brk=t;continue}break}
   const e=D.splice(k,1)[0];D.push(e);pushIt(cur(e))}
  if(t<END){out.push({t,title:"JH NEWS · Selezione",sub:"I video della playlist JH TV",vid:"",list:JH_LIST,dur:(END-t)*60});t=END}
  Q.__nrot=rot;Q.__carry=t-1440;return out}
 if(ch==="azione"||ch==="avventura"||ch==="animazione"||ch==="commedia"){ // canali tematici: rotazione continua, uno dopo l'altro 24 ore su 24 (gli «Adulti» solo tra le 22:30 e le 07:00)
  const R=Q.azr||[];let t=Q.__carry!=null?Math.max(420,Q.__carry):420;const END=1860;let g=0;
  // prime visioni: i film con la data di pubblicazione (colonna M) di oggi passano in testa alla rotazione
  {const dn=Math.floor(new Date(d.getFullYear(),d.getMonth(),d.getDate(),12).getTime()/864e5);const nw=R.filter(e=>{const it=cur(e);const m=String(it.pub||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m&&Math.floor(new Date(+m[3],+m[2]-1,+m[1],12).getTime()/864e5)===dn});nw.forEach(e=>{R.splice(R.indexOf(e),1)});R.unshift(...nw)}
  // JH Avventura non manda mai in onda lo stesso film che in quel momento è su JH Azione; JH Commedia guarda tutti gli altri canali di film
  const OTH=({avventura:["azione"],commedia:["jhtv","azione","avventura","animazione"]}[ch]||[]).flatMap(c=>{try{
   if(c==="jhtv"&&tgDateKey(d)>="2026-12-27"){const next=new Date(d);next.setDate(d.getDate()+1);return buildToday(d,c).concat(buildToday(next,c).filter(p=>p[5]>=0&&p[5]<420).map(p=>{const x=p.slice();x[5]+=1440;return x})).map(p=>({vid:p[3],t:p[5],dur:p[6]}))}
   return specialItems(d,c)||autoItems(d,c)
  }catch(e){return[]}});
  const clash=it=>OTH.length&&R.length>3&&OTH.some(x=>x.vid===it.vid&&t<x.t+(x.dur||0)/60+60&&t+it.dur/60>x.t-60);
  const dnow=Math.floor(new Date(d.getFullYear(),d.getMonth(),d.getDate(),12).getTime()/864e5);const pubOk=it=>{const m=String(it.pub||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return!m||Math.floor(new Date(+m[3],+m[2]-1,+m[1],12).getTime()/864e5)<=dnow};
  const ok=(e,strict)=>{const it=cur(e);if(it.tipo==="adulti"&&(t<ADULT_FROM||t>=END))return false;if(!pubOk(it))return false;if(clash(it))return false;const ky=it.vid||("art:"+it.art);if(strict&&out.some(x=>(x.vid||x.list)===ky&&t-x.t<(ch==="news"?45:360)))return false;return true};
  while(t<END&&g++<200){let k=R.findIndex(e=>ok(e,true));if(k<0)k=R.findIndex(e=>ok(e,false)&&(ch==="news"&&R.length<3||!(out.length&&(out[out.length-1].vid||out[out.length-1].list)===(cur(e).vid||("art:"+cur(e).art)))));if(k<0)break;
   const e=R.splice(k,1)[0];R.push(e);const it=cur(e);if(e.eps)e.i++;out.push({t,title:it.title,sub:it.sub,vid:it.vid,list:it.art?"art:"+it.art:"",dur:it.dur});aired.push(it);t=Math.ceil(themedEnd(t,it.dur))+BRK_MIN+1}
  if(t<END){const left=(END-t)*60-Math.max(0,Math.ceil(END/60)-Math.ceil(t/60))*HOURLY_SPOT_SEC;out.push({t,title:CHS[ch].name+" · Selezione",sub:"I video della playlist JH TV",vid:"",list:JH_LIST,dur:Math.max(1,left)});t=END}
  Q.__carry=t-1440;return out}
 const xmas=seasonX?"natale":seasonE?"pasqua":null;
 let t=420;
 // serie per ragazzi: appuntamento fisso ogni mattina alle 7:00, una puntata nuova al giorno
 (Q.__ser||[]).filter(e=>KIDQ.includes(e.q)).forEach(e=>{const it=cur(e);out.push({t,title:it.title,sub:"Serie · ogni mattina alle 07:00 · "+it.sub,vid:it.vid,list:"",dur:it.dur});aired.push(it);t=Math.ceil(t+it.dur/60);e.i++});
 if(wd===6){ // sabato: solo nerd e fantasy
  t=fill(RAG,t,720,null,30);t=fill(FAN.concat(NERD),Math.max(t,720),900,xmas,40);t=fill(NERD.concat(FAN),Math.max(t,900),1200);t=fill(FAN.concat(NERD),Math.max(t,1200),1410);
 }else if(wd===0){ // domenica: solo fede cristiana
  const fm=takeIf(FEDE,it=>it.dur>=4500||!!it.gen,1200,1410)||takeIf(FILM.concat(FAN),it=>/biblic|fede|cristian|avventura|commedia|animazione|famiglia/i.test(it.gen||""),1200,1410);
  t=fill(RAG,t,720,null,20);t=fill(FEDE,Math.max(t,720),900);t=fill(FEDE,Math.max(t,900),1200);t=Math.max(t,1200);
  if(fm)t=put(fm,t,"","Il film della domenica");t=fill(FEDE,t,1410);
 }else{ // da lunedì a venerdì
  // serie TV: appuntamento fisso ogni giorno alla stessa ora, una puntata nuova al giorno, subito prima della prima serata
  const SR=(Q.__ser||[]).filter(e=>!KIDQ.includes(e.q));const S=SR.reduce((a,e)=>a+Math.ceil(cur(e).dur/60),0);const ss=SR.length?Math.max(1080,Math.floor((1200-S)/15)*15):1200;
  t=fill(RAG,t,720,null,30);t=fill(FAN,Math.max(t,720),900,xmas,40);
  // venerdì pomeriggio: appuntamento fisso con un film di fede alle 15 (gira la stessa rotazione della domenica)
  if(wd===5){const ff=takeIf(FEDE,it=>it.dur>=3000,Math.max(t,900),ss);if(ff)t=put(ff,Math.max(t,900),"","Il film di fede del venerdì")}
  t=fill(DOC,Math.max(t,900),ss);
  if(SR.length){t=Math.max(t,ss);SR.forEach(e=>{const it=cur(e);out.push({t,title:it.title,sub:"Serie · ogni giorno feriale alle "+hhmm(ss)+" · "+it.sub,vid:it.vid,list:"",dur:it.dur});t=Math.ceil(t+it.dur/60);e.i++})}
  t=Math.max(t,1200);
  const th=THEMES[wd];const pp=takePrio(FILM,t,1410,3);const pf=pp||th&&(takeIf(FILM,it=>th[1].test(it.gen||""),t,1410)||takeIf(FILM,()=>true,t,1410));if(pf)t=put(pf,t,"",pp?"In evidenza":th[0]);
  t=fill(FILM,t,1410);
 }
  // APEX FRAME: il corto della sera, ogni giorno prima della seconda serata
  if(Q.__apx&&Q.__apx.length){const A=Q.__apx;A.__i=(A.__i||0)+1;t=put(A[A.__i%A.length],Math.max(t,1320),"","APEX FRAME · Il corto della sera")}
 // 23:30 seconda serata: film per adulti (VM 14), poi repliche della giornata fino alle 07:00
 t=Math.max(t,1410);if(wd!==0){const ss=takeIf(FILM,it=>it.tipo==="adulti",t,1620);if(ss)t=put(ss,t,"","Seconda serata");const sd=takeIf(DOC,it=>it.tipo==="adulti",t,1680);if(sd)t=put(sd,t,"","Seconda serata · Inchiesta")}const dn=Math.floor(d.getTime()/864e5);const LAST=Q.__last||(Q.__last={});
 // recuperi: ogni programma della lista va in onda almeno una volta a settimana; chi non è passato da 6 giorni va in onda di notte
 {const C=[];for(const qn in Q){if(qn.startsWith("__"))continue;if(qn==="natale"&&!seasonX||qn==="pasqua"&&!seasonE)continue;Q[qn].forEach(e=>{if(e.eps||used.has(e.id))return;const last=LAST[e.id];if(last!=null&&dn-last<6)return;C.push({e,qn,last:last==null?-1e9:last})})}
  C.sort((a,b)=>a.last-b.last);for(const c of C){const it=cur(c.e);if(t+it.dur/60>1860)continue;const q=Q[c.qn],i=q.indexOf(c.e);if(i>=0){q.splice(i,1);q.push(c.e)}used.add(c.e.id);t=put(it,t,"","Recupero");if(1860-t<20)break}}
 const day=aired.slice();let g=0;
 while(1860-t>=20&&day.length&&g++<40){const k=day.findIndex(m=>t+m.dur/60<=1865);if(k<0)break;const r=day.splice(k,1)[0];t=put(r,t,"Replica · ")}
 if(1860-t>=10)out.push({t,title:"Notte su JH TV",sub:"I video della playlist JH TV",vid:"",list:JH_LIST,dur:0});
 // se una coda è stata usata tutta, il giorno dopo parte da un altro programma (così l'ordine cambia sempre)
 for(const k in Q){if(k.startsWith("__"))continue;const q=Q[k];if(q.length>1&&q.every(e=>used.has(e.id)))q.push(q.shift())}
 used.forEach(id=>{LAST[id]=dn});
 return out}
/* ===== JH TV · motore del palinsesto v3 (attivo dal 14/12/2026) =====
   Regole: 24/7 senza buchi · nessun titolo ripetuto nell'arco di 7 giorni (le repliche solo se il catalogo non basta, segnate «Replica») ·
   tutto il catalogo a rotazione: chi non va in onda da più tempo passa per primo · priorità a prime visioni, novità e Originals ·
   equilibrio di generi, durate e fasce · orari diversi ogni settimana · un contenuto aggiunto oggi (colonna M = oggi) entra dal giorno dopo,
   così il programma in onda non cambia mai · storico dei passaggi calcolato giorno per giorno (stesso risultato su tutti i dispositivi). */
const JH3_START=new Date(2026,11,14);
/* Dal 16/12/2026 (v3.1): generi e fasce orarie non sono più legati ai giorni. Ogni giorno una "regia" deterministica (stesso risultato per tutti)
   assegna i generi alle quattro fasce (mattina, mezzogiorno, pomeriggio, prima serata) in un ordine che cambia di giorno in giorno e diverso dal giorno prima;
   anche gli orari di cambio fascia e della serie del giorno cambiano ogni settimana. Il passato e la giornata in corso restano invariati. */
const DYN_START=new Date(2026,11,16);
const GEN5=["film","film fantasy","documentari e report","nerd","ragazzi e giovani"];
/* Preferenze editoriali pubbliche: righe datate, senza credenziali o scritture dal player. */
const JH_BLOCK_NAMES=["mattina","mezzogiorno","pomeriggio","prima serata"];
const JH_BLOCK_HEADER=["Data","Mattina","Mezzogiorno","Pomeriggio","Prima serata","Registrato il"];
let JH_BLOCKS=new Map(), JH_BLOCK_LOG=[], JH_BLOCK_STATUS="in attesa";
const blockDateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
function parseBlockDate(raw){
 const s=String(raw||"").trim();let y,m,d;
 const it=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
 const iso=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(it){[,d,m,y]=it;}else if(iso){[,y,m,d]=iso;}else return "";
 const dt=new Date(+y,+m-1,+d,12);
 return dt.getFullYear()===+y&&dt.getMonth()===+m-1&&dt.getDate()===+d?blockDateKey(dt):"";
}
function collectBlockHistory(rows){
 const head=rows[0]||[];
 if(!JH_BLOCK_HEADER.every((x,i)=>String(head[i]||"").replace(/^\uFEFF/,"").trim()===x))return null;
 const history=[];
 for(const r of rows.slice(1)){
  const day=parseBlockDate(r[0]),recorded=parseBlockDate(r[5]);
  if(!day||!recorded||recorded>=day||["2026-12-25","2026-12-26"].includes(day)||new Date(day+"T12:00:00").getDay()===0)continue;
  const values=Array.from({length:4},(_,i)=>{
   const t=String(r[i+1]||"").trim();
   return t&&!/^automatico$/i.test(t)?CATS.find(c=>c.toLowerCase()===t.toLowerCase())||null:"";
  });
  if(!values.includes(null))history.push({day,recorded,values});
 }
 return history;
}
function latestBlockRows(history){
 const ready=new Map();
 for(const x of history)if(!ready.has(x.day)||ready.get(x.day).recorded<=x.recorded)ready.set(x.day,x);
 return new Map([...ready].filter(([,row])=>row.values.some(Boolean)).sort(([a],[b])=>a.localeCompare(b)));
}
function parseBlockRows(rows){
 const history=collectBlockHistory(rows);
 return history===null?null:latestBlockRows(history);
}
function displayBlockHistory(history){
 const sorted=history.map((row,index)=>({row,index})).sort((a,b)=>b.row.recorded.localeCompare(a.row.recorded)||b.index-a.index);
 const seen=new Set();
 return sorted.slice(0,30).map(({row})=>{
  const latest=!seen.has(row.day);seen.add(row.day);
  return {...row,latest,values:row.values.slice()};
 });
}
function categoryMatchesBlock(it,category){
 const target=String(category).toLowerCase();
 return String(it.gen||"").split(/[,;|]/).some(s=>s.trim().toLowerCase()===target);
}
function getCategoryForBlock(d,name){
 const index=JH_BLOCK_NAMES.indexOf(name);
 return index<0?"":JH_BLOCKS.get(blockDateKey(d))?.values[index]||"";
}
function observeJHBlocks(){
 if(REGIAM)document.dispatchEvent(new CustomEvent("jhtv-blocchi",{}));
}
async function loadJHBlocks(){
 try{
  const path="https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet="+encodeURIComponent("Blocchi JHTV")+"&headers=1&t="+Date.now();
  const response=await fetch(path);
  if(!response.ok)throw Error("feed");
  const history=collectBlockHistory(parseCSV(await response.text()));if(!history)throw Error("formato");
  const parsed=latestBlockRows(history),before=JSON.stringify([...JH_BLOCKS]),after=JSON.stringify([...parsed]);
  JH_BLOCK_STATUS="ok";JH_BLOCK_LOG=displayBlockHistory(history);
  if(before!==after){JH_BLOCKS=parsed;AUTO_CACHE={};JH3=null;if(LIB?.length){refreshPal();renderPal();}}
  observeJHBlocks();
 }catch(e){JH_BLOCK_STATUS="non disponibile";observeJHBlocks();}
}

function genOrder(dnx,deep){const raw=n=>{const o=GEN5.slice().sort((a,b)=>h32("g"+n+"|"+a+"|"+n*31)-h32("g"+n+"|"+b+"|"+n*31));if(o[3]==="ragazzi e giovani"){o[3]=o[4];o[4]="ragazzi e giovani"}return o};
 let o=raw(dnx);const y=deep?raw(dnx-1):genOrder(dnx-1,1);for(let r=0;r<12&&o.slice(0,4).some((g,i)=>g===y[i]);r++){o=o.slice(1).concat(o[0]);if(o[3]==="ragazzi e giovani"){o[3]=o[4];o[4]="ragazzi e giovani"}}
 return o}
const dnum=d=>Math.floor(new Date(d.getFullYear(),d.getMonth(),d.getDate(),12).getTime()/864e5);
const pubDn=it=>{const m=String(it.pub||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?dnum(new Date(+m[3],+m[2]-1,+m[1])):-1e9};
function h32(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
/* 30/12/2026: il generalista ordinario torna al cinema. La Libreria, On Demand,
   i canali tematici e le giornate speciali non vengono modificati. */
const JH_CINEMA_START=new Date(2026,11,30);
const jhCinemaDay=d=>!!d&&dnum(d)>=dnum(JH_CINEMA_START);
// Conserva il piano già pubblicato fino al 29/12; dal 30 legge solo la cella reale della Regia.
const autoFor=d=>jhCinemaDay(d)?AUTO_NEXT:AUTO;
function jhCinemaAllowed(it,d){
 if(!jhCinemaDay(d))return true;
 const isDoc=/documentari|report/i.test(it.f||"")||(it.cats||[]).includes("Documentari")||/\bdocumentar/i.test(it.gen||"");
 return !isDoc||it.tipo==="originals"||/^(?:proprio|produzione propria)$/i.test(String(it.dir||"").trim());
}
const JH_CINEMA_GENRES=["Azione","Avventura","Commedia","Drammatico","Fantascienza","Fantasy","Famiglia","Romantico","Thriller","Animazione","Film cristiani"];
function jhCinemaGenreOrder(dn){
 const g=JH_CINEMA_GENRES.filter(x=>x!=="Film cristiani").sort((a,b)=>h32(a+"|"+dn)-h32(b+"|"+dn)).slice(0,3);
 g.splice(dn%4,0,"Film cristiani");return g;
}
let JH3=null;
function jh3State(){if(JH3&&JH3.sig===LIBSIG)return JH3;
 const FN=["ragazzi e giovani","film fantasy","documentari e report","film","nerd","fede"],items=[],SER={},apx=[],seen=new Set();
 for(const it of LIB){if(!it.on||!it.vid||!(it.dur>0)||it.src==="creator")continue;
  if(/^apex frame\b/i.test(it.title)&&!stExtra(it)){apx.push(it);continue}
  let f=it.f;if(/news|notizi|telegiornal/i.test(f||""))continue;if(f==="mattina")f="documentari e report";else if(f==="pomeriggio"||f==="prima serata"||f==="seconda serata")f="film";
  const q=it.tipo==="natale"?"natale":it.tipo==="pasqua"?"pasqua":(FN.includes(f)?f:"film");
  const m=it.title.match(/^(.+?)\s*[·\-–:]\s*(?:ep\.?|episodio|puntata)\s*(\d+)/i);
  if(m){const key=q+"|"+m[1].trim().toLowerCase();if(!SER[key])SER[key]={q,eps:[],i:0};SER[key].eps.push(Object.assign({},it,{ep:+m[2]}));continue}
  if(seen.has(it.vid))continue;seen.add(it.vid);items.push({it,q,key:it.vid,pub:pubDn(it),c:(it.cats||[])[0]||""})}
 const ser=Object.values(SER);ser.forEach(s=>s.eps.sort((a,b)=>a.ep-b.ep||(/seconda/i.test(a.title)?1:-1)));
 JH3={sig:LIBSIG,items,ser,apx,hist:{},plans:{},day:dnum(JH3_START)-1,carry:null};
 /* lo storico parte dalla settimana precedente (vecchio motore), così il 14/12 non ripete ciò che è appena andato in onda */
 try{const byV={};items.forEach(x=>byV[x.key]=x);for(let i=7;i>=1;i--){const d=new Date(JH3_START);d.setDate(d.getDate()-i);const dn=dnum(d);
  (autoItems(d,"jhtv")||[]).forEach(p=>{if(!p.vid||!byV[p.vid]||/^Replica/.test(p.title))return;const h=JH3.hist[p.vid]||(JH3.hist[p.vid]={n:0,days:[]});h.last=dn;h.at=dn*1440+p.t;h.n++;h.days.push(dn)})}}catch(e){}
 return JH3}
function jh3Day(d,S){const dn=dnum(d),wd=d.getDay(),W=Math.floor((dn-dnum(JH3_START))/7),H=S.hist;
 const cinema=jhCinemaDay(d);
 const xq=!cinema&&isXmasDay(d)?"natale":isEasterDay(d)?"pasqua":null;
 const out=[],today=new Set(),dayCats={};let t=S.carry!=null?Math.max(420,S.carry):420,prevCat="",slot="";
 const DYN=dn>=dnum(DYN_START),dynDay=DYN&&wd!==0,hs=k=>h32(k+"|"+W+"|"+wd),E1=690+15*(hs("e1")%5),E2=870+15*(hs("e2")%5),PT=DYN?1170+15*(hs("e3")%5):1200;
 const GO=dynDay?genOrder(dn):null,CG=cinema?jhCinemaGenreOrder(dn):[],G=i=>{if(cinema){const preferred=["film","film fantasy","fede","ragazzi e giovani"];return{p:preferred,a:["documentari e report","nerd"]}}const g=GO[i];return{p:[g],a:GO.filter(x=>x!==g&&(i<3||x!=="ragazzi e giovani"))}};
 const indie=x=>!!(x.it.cr&&!/^jh\b/i.test(x.it.cr)||/dal canale/i.test(x.it.sub||""));
 const avail=x=>jhCinemaAllowed(x.it,d)&&x.pub<dn&&(x.q!=="natale"||xq==="natale")&&(x.q!=="pasqua"||xq==="pasqua");
 const put=(x,lab,brand,rep)=>{const it=x.it;out.push({t,title:(lab||"")+it.title,sub:(brand?brand+" · ":"")+it.sub,vid:it.vid,list:"",dur:it.dur});today.add(x.key);
  if(!rep){const h=H[x.key]||(H[x.key]={n:0,days:[]});h.last=dn;h.at=dn*1440+t;h.n++;h.days.push(dn);if(h.days.length>16)h.days.shift();h.slot=slot;h.t=t}
  prevCat=x.c;if(x.c)dayCats[x.c]=(dayCats[x.c]||0)+1;t=c5(t+it.dur/60+1)};
 /* sceglie il programma migliore per questo momento della giornata */
 const pick=(prim,alt,end,soft,o)=>{o=o||{};let best=null,bs=-1e9;const rem=end-t;
  for(const x of S.items){if(!avail(x)||today.has(x.key))continue;const isP=prim.includes(x.q);if(!isP&&!alt.includes(x.q))continue;
   const it=x.it,h=H[x.key];if(h&&dn*1440+t-h.at<10080)continue;         // niente ripetizioni nei 7 giorni (7×24 ore esatte)
   if(it.tipo==="adulti"&&!(o.adult&&t>=ADULT_FROM))continue;            // tutela minori: VM 14 solo dopo le 22:30
   if(o.only&&!o.only(it))continue;const m=it.dur/60;if(m>rem+(rem>=20?soft:0))continue;
   let s=h?Math.min(60,dn-h.last):80;                                     // chi non va in onda da più tempo passa per primo
   if(isP)s+=25;if(it.prio)s+=40;if(!h&&dn-x.pub<=7)s+=90;else if(dn-x.pub<=14&&h&&h.n<2)s+=10;
   if(x.c&&x.c===prevCat)s-=cinema?65:30;if(x.c)s-=(cinema?14:8)*(dayCats[x.c]||0);
   if(cinema){if(it.dur>=2700&&!(it.cats||[]).some(c=>/^(Documentari|Reality|Sport|Live e dirette|Soap Opera)$/.test(c)))s+=55;else if((it.cats||[]).includes("Reality"))s-=45;const idx=["mattina","mezzogiorno","pomeriggio","prima serata"].indexOf(slot);if(idx>=0&&categoryMatchesBlock(it,CG[idx]))s+=CG[idx]==="Film cristiani"?90:45;}           // varietà di generi
   if(h32(x.key+"|"+W)%7===wd)s+=12;if(h&&h.slot===slot)s-=20;if(h&&Math.abs(((h.at%1440)-t))<90)s-=10;           // giorni e orari diversi ogni settimana
   const left=rem-Math.ceil(m+1);if(left>=10&&left<20)s-=10;             // evita avanzi di tempo difficili da riempire
   if(DYN&&it.tipo==="originals")s+=25;else if(DYN&&indie(x))s+=10;
   if(o.match&&o.match(it))s+=35;s+=h32(x.key+"|"+dn)%7;
   if(s>bs){bs=s;best=x}}return best};
 const label=(x,brand)=>{const h=H[x.key];return !h&&dn-x.pub<=3?"Prima visione":x.it.prio&&brand!=null?"In evidenza":brand||""};
 const fill=(name,prim,alt,end,soft,o)=>{slot=name;o=o||{};let first=true,g=0;
  const selected=dynDay?getCategoryForBlock(d,name):"";
  if(selected){
   const qs=[...new Set(S.items.map(x=>x.q))];
   const preferred=Object.assign({},o,{brand:selected,match:null,only:it=>categoryMatchesBlock(it,selected)&&(!o.only||o.only(it))});
   while(end-t>=20&&g++<40){
    const x=pick(qs,[],end,0,preferred);
    if(!x)break;
    put(x,"",label(x,first?selected:""));first=false;
   }
   // Se la Libreria non ha un altro titolo adatto, il resto segue le regole ordinarie.
  }
  while(end-t>=20&&g++<40){const x=pick(prim,alt,end,soft,first?o:Object.assign({},o,{match:null}));if(!x)break;put(x,"",label(x,first?o.brand:""));first=false}
  /* casi straordinari: se il catalogo non basta, replica (segnata) di un titolo non trasmesso nelle ultime 48 ore */
  let g2=0;while(end-t>=30&&g2++<8){let best=null,bl=1e9;for(const x of S.items){if(!avail(x)||today.has(x.key))continue;if(!prim.includes(x.q)&&!alt.includes(x.q))continue;const h=H[x.key];if(!h||dn-h.last<2)continue;if(x.it.tipo==="adulti"&&!(o.adult&&t>=ADULT_FROM))continue;if(x.it.dur/60>end-t||(cinema&&o.only&&!o.only(x.it)))continue;if(h.last<bl){bl=h.last;best=x}}if(!best)break;put(best,"Replica · ","",true)}};
 const one=(name,q,end,o,brand)=>{slot=name;const x=pick(q,[],end,0,o);if(x)put(x,"",label(x,brand)||brand);return x};
 /* appuntamenti a orario fisso: se avanza tempo prima, lo copre un programma breve o la playlist JH TV */
 const anchor=T=>{if(T-t>=10){fill("raccordo",["documentari e report","ragazzi e giovani","nerd"],["film fantasy","film"],T,0)}if(T-t>=10)out.push({t,title:"JH TV · Selezione",sub:"I video della playlist JH TV",vid:"",list:JH_LIST,dur:(T-t)*60});t=Math.max(t,T)};
 const seriesEligible=e=>!cinema||e.eps.every(it=>jhCinemaAllowed(it,d));
 const serie=(list,txt)=>list.filter(seriesEligible).forEach(e=>{const it=e.eps[e.i%e.eps.length];out.push({t,title:it.title,sub:"Serie · "+txt+" · "+it.sub,vid:it.vid,list:"",dur:it.dur});t=Math.ceil(t+it.dur/60);e.i++});
 const RAG=["ragazzi e giovani","nerd"],X=xq?[xq]:[];
 serie(S.ser.filter(e=>KIDQ.includes(e.q)),"ogni mattina alle 07:00");
 if(dynDay)fill("mattina",G(0).p,G(0).a,E1,30);else fill("mattina",RAG,["documentari e report","film fantasy"],720,wd===0?0:30);
 if(wd===0){ // domenica: la giornata della fede (alle 12:00 l'Angelus in diretta, 20 minuti riservati)
  anchor(720);t=Math.max(t,740);
  if(xq){fill("fede",["fede"],["documentari e report"],960,20);one("speciale 2",[xq],1200,{},xq==="natale"?"Il pomeriggio di Natale":"Il pomeriggio di Pasqua")}
  fill("fede",["fede"],["documentari e report"],1200,20);anchor(1200);
  one("film della domenica",["fede"],1410,{only:it=>it.dur>=4500},"Il film della domenica")||one("film della domenica",["fede"],1410,{},"Il film della domenica");
  fill("fede sera",["fede"],["film"].concat(X),1410,30);
 }else if(dynDay){ // lunedì-sabato: generi e orari a rotazione
  const SR=S.ser.filter(e=>!KIDQ.includes(e.q)&&seriesEligible(e)),SD=SR.reduce((a,e)=>a+Math.ceil(e.eps[e.i%e.eps.length].dur/60),0),ss=SR.length?Math.max(1080,Math.floor((PT-SD)/15)*15):PT;
  if(xq)one("speciale",[xq],E2,{},xq==="natale"?"Speciale Natale":"Speciale Pasqua");
  fill("mezzogiorno",G(1).p,G(1).a.concat(X),E2,40);
  if(wd===5){anchor(E2);one("fede del venerdì",["fede"],ss,{only:it=>it.dur>=3000},"Il film di fede del venerdì")}
  if(xq){fill("pomeriggio",G(2).p,G(2).a,Math.max(t+60,ss-60),15);one("speciale 2",[xq],ss,{},xq==="natale"?"Il pomeriggio di Natale":"Il pomeriggio di Pasqua")}
  fill("pomeriggio",G(2).p,G(2).a.concat(["fede"]),ss,15);
  if(SR.length){anchor(ss);serie(SR,"una puntata al giorno")}
  anchor(PT);const th=THEMES[1+((wd+W*2)%5)],film=G(3).p[0]==="film";
  if(xq)one("speciale 3",[xq],1410,{},xq==="natale"?"Natale in prima serata":"Pasqua in prima serata");
  fill("prima serata",G(3).p,G(3).a.concat(X),1410,30,{brand:cinema?"":film?"Serata "+th[0].replace(/^\S+\s/,""):"",match:!cinema&&film?(it=>th[1].test(it.gen||"")):null});
 }else if(wd===6){ // sabato (solo prima del 16/12): nerd e fantasy
  if(xq)one("speciale",[xq],900,{},xq==="natale"?"Speciale Natale":"Speciale Pasqua");
  fill("mezzogiorno",["film fantasy","nerd"],["film"].concat(X),900,40);
  fill("pomeriggio",["nerd","film fantasy"],["documentari e report","film"],1200,15);anchor(1200);
  if(xq)one("speciale 2",[xq],1410,{},xq==="natale"?"Natale in prima serata":"Pasqua in prima serata");
  fill("prima serata",["film fantasy","nerd"],["film"].concat(X),1410,30,{brand:xq?"":"Sabato fantasy"});
 }else{ // da lunedì a venerdì
  const SR=S.ser.filter(e=>!KIDQ.includes(e.q)&&seriesEligible(e)),SD=SR.reduce((a,e)=>a+Math.ceil(e.eps[e.i%e.eps.length].dur/60),0),ss=SR.length?Math.max(1080,Math.floor((1200-SD)/15)*15):1200;
  if(xq)one("speciale",[xq],900,{},xq==="natale"?"Speciale Natale":"Speciale Pasqua");
  fill("mezzogiorno",["film fantasy"],["film","nerd"].concat(X),900,40);
  if(wd===5){anchor(900);one("fede del venerdì",["fede"],ss,{only:it=>it.dur>=3000},"Il film di fede del venerdì")}
  if(xq){fill("pomeriggio",["documentari e report"],["nerd","fede"],1020,15);one("speciale 2",[xq],ss,{},xq==="natale"?"Il pomeriggio di Natale":"Il pomeriggio di Pasqua")}
  fill("pomeriggio",["documentari e report"],["nerd","fede"],ss,15);
  if(SR.length){anchor(ss);serie(SR,"ogni giorno feriale alle "+hhmm(ss))}
  anchor(1200);const th=THEMES[wd];
  fill("prima serata",["film"],["film fantasy"].concat(X),1410,30,{brand:th?th[0]:"",match:th?(it=>th[1].test(it.gen||"")):null});
 }
 if(S.apx.length){const A=S.apx[dn%S.apx.length];t=Math.max(t,1320);out.push({t,title:A.title,sub:"APEX FRAME · Il corto della sera · "+A.sub,vid:A.vid,list:"",dur:A.dur});t=c5(t+A.dur/60+1)}
 // 23:30 → 07:00: seconda serata (VM 14), poi il resto del catalogo che in settimana non ha ancora trovato spazio
 one("seconda serata",["film"],1860,{adult:true,only:it=>it.tipo==="adulti"},"Seconda serata");
 one("seconda serata",["documentari e report"],1860,{adult:true,only:it=>it.tipo==="adulti"},"Seconda serata · Inchiesta");
 fill("notte",["film","documentari e report"],["film fantasy","fede","ragazzi e giovani","nerd"].concat(X),1860,20,{adult:true});
 if(1860-t>=10){out.push({t,title:"Notte su JH TV",sub:"I video della playlist JH TV",vid:"",list:JH_LIST,dur:(1860-t)*60});t=1860}
 S.carry=t-1440;return out}
function jh3Items(d){const S=jh3State(),target=dnum(d);
 if(S.plans[target])return S.plans[target];
 let n=0;while(S.day<target&&n++<1000){const nd=new Date(JH3_START);nd.setDate(nd.getDate()+(S.day+1-dnum(JH3_START)));S.day=dnum(nd);S.plans[S.day]=jh3Day(nd,S)}
 return S.plans[target]||[]}
/* storico per la Regia: ultimi passaggi e prossimi, per ogni titolo */
function jh3Hist(days){const t=new Date();t.setDate(t.getDate()+(days||7));jh3Items(t);const S=JH3;return S.items.map(x=>({title:x.it.title,vid:x.key,q:x.q,pub:x.it.pub,days:(S.hist[x.key]||{days:[]}).days.slice()}))}
if(REGIAM)window.__regia.hist=n=>jh3Hist(n);
function autoItems(d,ch){ch=ch||"jhtv";const k=ch+"|"+dkey(d);if(AUTO_CACHE[k])return AUTO_CACHE[k];
 if(ch==="jhtv"&&dnum(d)>=dnum(JH3_START))return(AUTO_CACHE[k]=jh3Items(d));
 const EPOCH=ch!=="jhtv"?new Date(2026,11,1):new Date(2026,11,7);let start=new Date(d.getFullYear(),d.getMonth(),d.getDate());if(start>EPOCH)start=new Date(EPOCH);
 const Q={},SER={},FN=["ragazzi e giovani","film fantasy","documentari e report","film","nerd","fede"];for(const it of LIB){if(!it.on||!it.vid||!(it.dur>0)||it.src==="creator")continue;if(/^apex frame\b/i.test(it.title)&&!stExtra(it)){if(ch==="jhtv")(Q.__apx=Q.__apx||[]).push(it);continue}let f=it.f;if(ch!=="news"&&/news|notizi|telegiornal/i.test(f||""))continue;if(f==="mattina")f="documentari e report";else if(f==="pomeriggio"||f==="prima serata"||f==="seconda serata")f="film";
  const qn=it.tipo==="natale"?"natale":it.tipo==="pasqua"?"pasqua":(FN.includes(f)?f:"film");it.q=qn;
  const m=it.title.match(/^(.+?)\s*[·\-–:]\s*(?:ep\.?|episodio|puntata)\s*(\d+)/i);
  if(m){const key=qn+"|"+m[1].trim().toLowerCase();if(!SER[key]){SER[key]={id:"s:"+key,eps:[],i:0};(Q[qn]=Q[qn]||[]).push(SER[key])}SER[key].eps.push(Object.assign({},it,{ep:+m[2]}))}
  else (Q[qn]=Q[qn]||[]).push(it)}
 if(ch==="news"){const NW=[],DOCF=[],DOCA=[];for(const qn in Q)Q[qn].forEach(e=>{const it=e.eps?e.eps[0]:e;const txt=(it.f||"")+" "+(it.gen||"")+" "+(it.q||"");if(/news|notizi|tg\b|telegiornal|informazion/i.test(txt))NW.push(e);else if(qn==="documentari e report")(it.tipo==="adulti"?DOCA:DOCF).push(e)});for(const k in Q)delete Q[k];const AR=ARTS.map(a=>({id:"art:"+a.id,title:a.title,sub:"JH NEWS · "+(a.rub||"Notizie"),vid:"",art:a.id,dur:a.dur,tipo:""}));Q.nwnews=AR.slice().reverse().concat(NW.slice().reverse());Q.nwdocs=DOCF.concat(DOCA);Q.__newsOwn=Q.nwnews.length>0}
 if(ch==="azione"){const az=[],aza=[];for(const qn in Q)if(!["natale","pasqua","ragazzi e giovani","fede"].includes(qn)&&qn!=="documentari e report"&&qn!=="nerd")Q[qn].forEach(e=>{const it=e.eps?e.eps[0]:e;if(!ACT.test(it.gen||""))return;if(/^avventura$/i.test((it.cats||[])[0]||""))return;if(it.dur<3000)return;(it.tipo==="adulti"?aza:az).push(e)});for(const k in Q)delete Q[k];const azr=[];const n=Math.max(az.length,aza.length);for(let i=0;i<n;i++){if(az[i])azr.push(az[i]);if(aza[i])azr.push(aza[i])}Q.azr=azr}
 if(ch==="avventura"){const av=[],ava=[];for(const qn in Q)if(!["natale","pasqua","fede"].includes(qn))Q[qn].forEach(e=>{const it=e.eps?e.eps[0]:e;if(!ADV.test((it.gen||"")+" "+(it.sub||"")))return;if(it.dur<3000)return;(it.tipo==="adulti"?ava:av).push(e)});for(const k in Q)delete Q[k];const azr=[];const n=Math.max(av.length,ava.length);for(let i=0;i<n;i++){if(av[i])azr.push(av[i]);if(ava[i])azr.push(ava[i])}Q.azr=azr}
 if(ch==="animazione"){const an=[],ana=[];for(const qn in Q)if(!["natale","pasqua"].includes(qn))Q[qn].forEach(e=>{const it=e.eps?e.eps[0]:e;if(!ANI.test((it.gen||"")+" "+(it.sub||"")))return;if(it.dur<3000)return;(it.tipo==="adulti"?ana:an).push(e)});for(const k in Q)delete Q[k];const azr=[];const n=Math.max(an.length,ana.length);for(let i=0;i<n;i++){if(an[i])azr.push(an[i]);if(ana[i])azr.push(ana[i])}Q.azr=azr}
 if(ch==="commedia"){const an=[],ana=[];for(const qn in Q)if(!["natale","pasqua","fede"].includes(qn))Q[qn].forEach(e=>{const it=e.eps?e.eps[0]:e;if(!COM.test((it.gen||"")+" "+(it.sub||"")))return;if(it.dur<3000)return;(it.tipo==="adulti"?ana:an).push(e)});for(const k in Q)delete Q[k];const azr=[];const n=Math.max(an.length,ana.length);for(let i=0;i<n;i++){if(an[i])azr.push(an[i]);if(ana[i])azr.push(ana[i])}Q.azr=azr}
 Object.values(SER).forEach(s=>s.eps.sort((a,b)=>a.ep-b.ep||(/seconda/i.test(a.title)?1:-1)));
 if(ch==="jhtv"){const SL=Object.values(SER);SL.forEach(x=>x.q=x.eps[0].q);for(const k in Q)Q[k]=Q[k].filter(e=>!e.eps);Q.__ser=SL}
 const target=new Date(d.getFullYear(),d.getMonth(),d.getDate());let cur=new Date(start),res=null,n=0;
 while(cur<=target&&n++<4000){const kk=ch+"|"+dkey(cur);const plan=planDay(cur,Q,ch);if(!AUTO_CACHE[kk])AUTO_CACHE[kk]=plan;res=AUTO_CACHE[kk];cur.setDate(cur.getDate()+1)}
 return res||[]}
function itemsFor(d,ch){ch=ch||CH;if(ch!=="jhtv")return LIB&&LIB.length?autoItems(d,ch):[{t:420,title:CHS[ch].name,sub:CHS[ch].sub,vid:"",list:JH_LIST,dur:0}];
 if(!RAW&&autoFor(d)&&LIB&&LIB.length)return autoItems(d,"jhtv");if(!RAW)return PAL0.map(p=>({t:toMin(p[0]),title:p[1],sub:p[2],vid:"",list:"",dur:0}));
 const items=RAW.slice(1).map(r=>({g:String(r[0]||"").trim().toLowerCase(),t:toMin(r[1]),title:String(r[2]||"").trim(),sub:String(r[3]||"").trim(),vid:vidId(r[4]),list:listId(r[4]),dur:toSec(r[6])})).filter(x=>x.t!==null&&x.title);
 const isDay=g=>{const m=g.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);return m&&+m[1]===d.getDate()&&+m[2]===d.getMonth()+1&&+m[3]===d.getFullYear()};
 const dated=items.filter(x=>isDay(x.g));
 if(autoFor(d)&&LIB&&LIB.length){const base=autoItems(d,"jhtv");if(!dated.length)return base;
  let pv=-1;const ev=dated.map(x=>{let t=x.t;while(t<pv)t+=1440;pv=t;return Object.assign({},x,{t})});
  const end=x=>x.t+(x.dur?x.dur/60:30);const keep=base.filter(b=>!ev.some(e=>b.t<end(e)&&end(b)>e.t));
  return keep.concat(ev).sort((p,q)=>p.t-q.t)}const list=dated.length?dated:items.filter(x=>!/\d/.test(x.g)&&dayMatch(x.g,d));
 let prev=-1;return list.map(x=>{let t=x.t;while(t<prev)t+=1440;prev=t;return Object.assign({},x,{t})})}
/* Due giornate autonome, senza trascinamento, notiziari, spot o playlist generiche.
   Rispetta il filtro Diritti impostato in Regia, senza cambiarlo. */
/* Ultime ore della giornata speciale: sceglie da 1 a 5 film ancora non visti oggi che arrivano più vicino a mezzanotte,
   preferendo quelli trasmessi meno. Un passaggio in più vale quanto 10 minuti scoperti. */
function specialTail(L,left,uses){let best=null,bs=left;const base=Math.min(...L.map(uses));const go=(from,sum,pen,pick)=>{const sc=left-sum+pen;if(pick.length&&sc<bs){bs=sc;best=pick}
  if(pick.length<5)for(let i=from;i<L.length&&bs>300;i++)if(sum+L[i].dur<=left)go(i+1,sum+L[i].dur,pen+600*(uses(L[i])-base),pick.concat(L[i]))};go(0,0,0,[]);return best||[]}
function xmasSpecialItems(d){
 const counts=new Map(),plans=[];let last="";
 for(let day=25;day<=d.getDate();day++){
  const dn=dnum(new Date(2026,11,day)),pool=new Map(),family=new Map();
  for(const it of LIB||[]){
   if(!it.on||!it.vid||it.src==="creator"||!dirOk(it.dir)||!Number.isInteger(it.dur)||it.dur<30||it.dur>86400||pubDn(it)>=dn)continue;
   if(it.tipo==="natale"){if(!pool.has(it.vid))pool.set(it.vid,it);continue}
   if((it.tipo==="normale"||it.tipo==="originals")&&it.dur>=2700&&
      (/^(film(?: fantasy)?|ragazzi e giovani)$/i.test(it.f||"")||(/^fede$/i.test(it.f||"")&&(it.cats||[]).includes("Kids")))&&
      (it.cats||[]).some(c=>c==="Famiglia"||c==="Kids")&&
      !/\b(?:ep\.|episodio|puntata)\s*\d*/i.test(it.title)&&
      !(it.cats||[]).some(c=>/^(documentari|serie|reality|horror)/i.test(c))&&!family.has(it.vid)){
    family.set(it.vid,it);
   }
  }
  const out=[],today=new Set();let sec=0,familyCount=0,tail=null;
  while(sec<86400){
   const remaining=86400-sec,uses=it=>counts.get(it.vid)||0;
   /* i video brevi una volta sola al giorno: prima riempivano l'ultima ora ripetendosi di continuo */
   const fitting=[...pool.values()].filter(it=>it.dur<=remaining&&!(it.dur<900&&today.has(it.vid)));
   if(!tail&&remaining<=25200)tail=specialTail([...pool.values()].filter(it=>!today.has(it.vid)&&it.dur>=900),remaining,uses);
   fitting.sort((a,b)=>uses(a)-uses(b)||Number(a.vid===last)-Number(b.vid===last));
   const backup=!fitting.length&&familyCount<2?[...family.values()]
    .filter(it=>it.dur<=remaining&&!pool.has(it.vid)&&!uses(it)).sort((a,b)=>b.dur-a.dur)[0]:null;
   const it=(tail&&tail.shift())||fitting[0]||backup;
   if(!it){
    out.push({t:sec/60,title:"🎄 Natale su JH TV",sub:"Intervallo natalizio",vid:"",list:XMAS_SLATE,dur:remaining});break;
   }
   const n=uses(it),title=it.title.replace(/^🎄\s*/,"");
   if(backup)familyCount++;
   out.push({t:sec/60,title:backup?title:(n?"Replica · ":"")+"🎄 "+title,
    sub:(backup?"Film per ragazzi · Speciale Natale":"Speciale Natale")+(it.sub?" · "+it.sub:""),vid:it.vid,list:"",dur:it.dur});
   counts.set(it.vid,n+1);today.add(it.vid);last=it.vid;sec+=it.dur;
  }
  plans.push(out);
 }
 return plans[plans.length-1];
}
/* 24 e 27 dicembre: soltanto film cristiani della Libreria, senza playlist generiche.
   Le due giornate sono indipendenti; privilegiati i titoli non ancora trasmessi nello speciale. */
function faithSpecialItems(d){
 const counts=new Map();let last="",out=[];
 for(const day of [24,27].filter(day=>day<=d.getDate())){
  const dn=dnum(new Date(2026,11,day)),pool=new Map();
  for(const it of LIB||[]){
   if(!it.on||!it.vid||it.src==="creator"||!dirOk(it.dir)||
      !(it.cats||[]).includes("Film cristiani")||it.tipo==="adulti"||
      !Number.isInteger(it.dur)||it.dur<2700||it.dur>86400||pubDn(it)>=dn||
      (it.cats||[]).some(c=>/^(documentari|serie|reality)/i.test(c)))continue;
   if(!pool.has(it.vid))pool.set(it.vid,it);
  }
  out=[];let sec=0,tail=null;const today=new Set();
  while(sec<86400){
   const remaining=86400-sec,uses=it=>counts.get(it.vid)||0;
   const fitting=[...pool.values()].filter(it=>it.dur<=remaining);
   fitting.sort((a,b)=>uses(a)-uses(b)||Number(a.vid===last)-Number(b.vid===last)||b.dur-a.dur);
   if(day===27&&!tail&&remaining<=25200)tail=specialTail([...pool.values()].filter(it=>!today.has(it.vid)),remaining,uses);
   const it=(tail&&tail.shift())||fitting[0];
   if(!it){out.push({t:sec/60,title:"Speciale Film cristiani",sub:"Intervallo",vid:"",list:FAITH_SLATE,dur:remaining});break;}
   out.push({t:sec/60,title:(uses(it)?"Replica · ":"")+it.title,
    sub:"Speciale Film cristiani"+(it.sub?" · "+it.sub:""),vid:it.vid,list:"",dur:it.dur});
   counts.set(it.vid,uses(it)+1);today.add(it.vid);last=it.vid;sec+=it.dur;
  }
 }
 return out;
}
/* Capodanno: Famiglia; Epifania: Fantasy (magia, fiabe e avventure fantastiche).
   Solo titoli interi della Libreria, con filtro diritti invariato. Si preferiscono
   film non ancora trasmessi e non natalizi a Capodanno; intervallo tematico se
   nessun titolo entra intero. Le date del Capodanno condividono il conteggio. */
function holidaySpecialItems(d,kind){
 const dates=kind==="famiglia"?(d.getFullYear()===2026?[new Date(2026,11,31)]:[new Date(2026,11,31),new Date(2027,0,1)]):[new Date(2027,0,6)];
 const counts=new Map();let out=[],last="";
 for(const date of dates){
  const dn=dnum(date),pool=new Map(),category=kind==="famiglia"?"Famiglia":"Fantasy",label=specialName(date,"jhtv");
  for(const it of LIB||[]){
   if(!it.on||!it.vid||it.src==="creator"||!dirOk(it.dir)||!(it.cats||[]).includes(category)||it.tipo==="adulti"||
      !Number.isInteger(it.dur)||it.dur<2700||it.dur>86400||pubDn(it)>=dn||
      !/^(film(?: fantasy)?|ragazzi e giovani|fede)$/i.test(it.f||"")||
      /\b(?:ep\.|episodio|puntata)\s*\d*/i.test(it.title)||
      (it.cats||[]).some(c=>/^(documentari|serie|reality|horror|live e dirette|crime|soap opera)/i.test(c)))continue;
   if(!pool.has(it.vid))pool.set(it.vid,it);
  }
  out=[];let sec=0,tail=null;const today=new Set();
  while(sec<86400){
   const left=86400-sec,uses=it=>counts.get(it.vid)||0;
   const fitting=[...pool.values()].filter(it=>it.dur<=left);
   const fresh=fitting.filter(it=>!today.has(it.vid)&&!uses(it));
   const unused=fitting.filter(it=>!today.has(it.vid));
   const eligible=fresh.length?fresh:unused.length?unused:fitting;
   const nonChristmas=eligible.filter(it=>it.tipo!=="natale");
   const preferred=kind==="famiglia"&&nonChristmas.length?nonChristmas:eligible;
   preferred.sort((a,b)=>uses(a)-uses(b)||Number(a.vid===last)-Number(b.vid===last)||b.dur-a.dur);
   if(!tail&&left<=25200){
    tail=specialTail(preferred,left,uses);
    const gap=pick=>left-pick.reduce((n,it)=>n+it.dur,0);
    // Prima i titoli nuovi; per i buchi lunghi, un altro film dello stesso genere
    // è preferibile a un cartello di quasi un'ora. Le repliche restano etichettate.
    if(gap(tail)>900){const more=specialTail(eligible,left,uses);if(gap(more)<gap(tail))tail=more;}
    if(gap(tail)>900){const more=specialTail(fitting,left,uses);if(gap(more)<gap(tail))tail=more;}
   }
   const it=(tail&&tail.shift())||preferred[0];
   if(!it){out.push({t:sec/60,title:label,sub:"Intervallo",vid:"",list:HOLIDAY_SLATE,dur:left});break;}
   out.push({t:sec/60,title:(uses(it)?"Replica · ":"")+it.title.replace(/^🎄\s*/,""),sub:label+(it.sub?" · "+it.sub:""),vid:it.vid,list:"",dur:it.dur});
   counts.set(it.vid,uses(it)+1);today.add(it.vid);last=it.vid;sec+=it.dur;
  }
 }
 return out;
}
/* giornata speciale di JH TV, se c'è: la guarda anche JH Commedia per non dare lo stesso film insieme */
function specialItems(d,ch){return isXmasSpecial(d,ch)?xmasSpecialItems(d):isFaithSpecial(d,ch)?faithSpecialItems(d):holidaySpecial(d,ch)?holidaySpecialItems(d,holidaySpecial(d,ch)):null}
/* JH Crime: la Libreria resta l'unica fonte; nessun fallback a playlist
   generiche e nessuna autorizzazione presunta. Palinsesto iniziale esplicito. */
const CRIME_SLATE="slate:crime";
const crimeRightsOk=d=>/^(produzione propria|proprio|autorizzazione (scritta|verificata)|licenza (verificata|autorizzata per jhtv))$/i.test(String(d||"").trim());
// Allowlist editorial of official YouTube embeds, not retransmission licences.
const CRIME_EMBEDS=Object.freeze({
 "lfFjJf_4jW8":[3106,"Best Documentary","doc"],
 "KFZrOQ0jH5g":[1904,"Nova Lectio","doc"],
 "ncCFgzu4U40":[4042,"il Punto Economico","doc"],
 "GmTKDWLpC1g":[2120,"il Punto Economico","doc"],
 "gOVWCyx_L2M":[3397,"Best Documentary","doc"],
 "Rtd7TeT2U0Q":[2255,"Nova Lectio","doc"],
 "hNd5lbsF6C8":[6639,"Cinema FilmIsNow","film"],
 "uIl5rnNYh6A":[5781,"Cinema FilmIsNow","film"],
 "IqPg6o1B2AE":[5634,"Film&Clips","film"],
 "3Yp5lEeW8f0":[5773,"Cinema FilmIsNow","film"],
 "XfWjBWCTcvY":[5206,"Film&Clips","film"],
 "xVFEHSFl6po":[7202,"Cinema FilmIsNow","film"],
 "eCoUuMwxZUc":[6224,"Moviedome IT","film"]
});
const crimeEmbedOk=v=>Object.prototype.hasOwnProperty.call(CRIME_EMBEDS,v);
function crimePlan(d,lib){
 const pool=(lib||[]).filter(it=>it.on&&it.vid&&it.src!=="creator"&&
   (crimeRightsOk(it.dir)||String(it.dir||"").trim().toLowerCase()==="da verificare"&&crimeEmbedOk(it.vid))&&
   (it.cats||[]).includes("Crime")&&Number.isInteger(it.dur)&&it.dur>0&&it.dur<=86400&&!/natale|pasqua/i.test(it.tipo||""))
 .filter(it=>{const pub=String(it.pub||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return !pub||new Date(+pub[3],+pub[2]-1,+pub[1],0)<=d})
 .map(it=>{const e=CRIME_EMBEDS[it.vid];return {...it,dur:crimeEmbedOk(it.vid)?e[0]:it.dur,kind:crimeEmbedOk(it.vid)?e[2]:"doc",embed:crimeEmbedOk(it.vid),night:it.tipo==="adulti"||crimeEmbedOk(it.vid)&&e[2]==="film"}});
 const day=Math.floor(new Date(d.getFullYear(),d.getMonth(),d.getDate(),12).getTime()/864e5);
 let t=0,k=((day*3%Math.max(1,pool.length))+pool.length)%Math.max(1,pool.length),last="";const out=[],END=86400,counts=new Map();
 const row=(sec,title,sub,vid,list,dur)=>out.push([hhmm(Math.floor(sec/60)),title,sub,vid,list,sec/60,dur,0,0]);
 const slate=(end)=>{if(end>t){row(t,pool.length<3?"JH Crime · Programmazione in avvio":"JH Crime · Intervallo","Inchieste, documentari e film · prossimo programma","","slate:crime",end-t);t=end}};
 while(t<END){
  const options=[];
  for(let n=0;n<pool.length;n++){const it=pool[(k+n)%pool.length];
   if(it.night&&!(t<420*60&&t+it.dur<=420*60||t>=(it.vid==="IqPg6o1B2AE"?1410:ADULT_FROM)*60&&t+it.dur<=END))continue;
   if(it.dur>END-t)continue;
   if(pool.some(x=>x.kind==="film")&&t<ADULT_FROM*60&&t>=420*60&&t+it.dur>ADULT_FROM*60)continue;
   options.push({it,n,count:counts.get(it.vid)||0});
  }
  const dark=t<420*60||t>=ADULT_FROM*60;
  options.sort((a,b)=>(dark?((b.it.kind==="film")-(a.it.kind==="film")):0)||a.count-b.count||((a.it.kind===last)-(b.it.kind===last))||a.n-b.n);
  if(!options.length){slate(Math.min(END,(Math.floor(t/900)+1)*900));continue}
  const {it:pick,n,count}=options[0];k=(k+n+1)%pool.length;counts.set(pick.vid,count+1);last=pick.kind;
  row(t,pick.title,((pool.length<3)?"Replica · palinsesto in avvio · ":count?"Replica · ":"")+(pick.embed?"YouTube · "+CRIME_EMBEDS[pick.vid][1]:pick.sub||"JH TV"),pick.vid,"",pick.dur);t+=pick.dur;
  const wait=pool.length<3?Math.ceil(t/900)*900:Math.ceil(t/60)*60;
  slate(Math.min(END,wait===t&&pool.length<3?t+60:wait));
 }
 return out;
}
function buildTodayBase(dd,ch){ch=ch||CH;const d=dd?new Date(dd):new Date(),y=new Date(d);y.setDate(d.getDate()-1);if(ch==="crime")return crimePlan(d,LIB);
 const sp=specialItems(d,ch);if(sp)return sp.map(x=>[hhmm(Math.floor(x.t)),x.title,x.sub,x.vid,x.list,x.t,x.dur,0]);
 const yi=itemsFor(y,ch);const carry=yi.filter((x,k)=>x.t>=1440||x.t*60+x.dur>(ch==='jhtv'?86400:86400-900)||k===yi.length-1).map(x=>Object.assign({},x,{t:x.t-1440}));
 const today=itemsFor(d,ch).filter(x=>x.t<1440);let all=carry.filter(x=>ch!=="jhtv"||!jhCinemaDay(d)||x.t<0||!x.vid||!LIB?.some(it=>it.vid===x.vid&&!jhCinemaAllowed(it,d))).concat(today).sort((p,q)=>p.t-q.t);
 const cinema=ch==="jhtv"&&jhCinemaDay(d);
 if(!cinema){all=mergeLive(all,d,ch);
 if(d.getDay()===0&&ch==="jhtv")all=withAngelus(all);}
 if(ch!=="jhtv"){let pe=-1e9;all=all.filter(x=>{if(x.t<pe-1)return false;pe=isFilmTheme(ch)&&!x.live?themedEnd(x.t,x.dur||0):x.t+(x.dur?x.dur/60:0);return true})}
 if(ch==="jhtv")all=gapFill(all,d);
 if(isFilmTheme(ch))all=withHourlySpots(all);else {all=withSpots(all);all=withPromos(all)}
 if(cinema){all=mergeLive(all,d,ch,true);if(d.getDay()===0)all=all.concat([{...ANGELUS}]).sort((a,b)=>a.t-b.t)}
 return all.map(x=>{const p=[hhmm(Math.floor(((x.t%1440)+1440)%1440)),x.title,x.sub,x.vid,x.list,x.t,x.dur,x.live?1:0];if(isFilmTheme(ch))p.push(x.off||0);return p})}
/* Palinsesto continuo: i minuti liberi tra un programma e l'altro si riempiono con contenuti brevi («pillole») */
function gapFill(all,d){const pool=(LIB||[]).filter(it=>jhCinemaAllowed(it,d)&&it.on&&it.vid&&it.dur>0&&it.dur<=900&&!/episodio|\bep\.|puntata/i.test(it.title)&&it.tipo!=="adulti"&&it.tipo!=="natale"&&!/news|notizi/.test(it.f||""));if(!pool.length)return all;
 const dn=Math.floor(d.getTime()/864e5);let k=0;const out=[];
 for(let i=0;i<all.length;i++){const x=all[i];out.push(x);const nx=all[i+1];if(!nx||!x.dur)continue;let t=Math.ceil(x.t+x.dur/60)+1;let left=nx.t-t;if(left<4)continue;let tries=0;
  while(left>=3&&tries++<pool.length){const it=pool[(dn*13+k++)%pool.length];const m=Math.ceil(it.dur/60);if(m+1<=left){out.push({t,title:it.title,sub:"Pillola · "+(it.sub||""),vid:it.vid,list:"",dur:it.dur});t+=m+1;left-=m+1}}}
 return out}
/* ===== JH TV LIVE: dirette vere dal foglio «Dirette» della Regia ===== */
let VOL=100;try{const v=+localStorage.getItem("jh_vol");if(v>0&&v<=100)VOL=v}catch(e){}
let DIRS=[],DIRSIG="";const LIVEST={};
/* Control Room JH NEWS: stato in tempo reale (vedi cr.js) */
let CRV={onair:null,breaking:null,news:[],live:[]};
function crLives(){return(CRV.live||[]).map(x=>{const d=new Date(x.start);return{on:true,g:String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0")+"/"+d.getFullYear(),t:d.getHours()*60+d.getMinutes(),dur:(+x.min||30)*60,title:x.title||"In collegamento",sub:"In collegamento da "+(x.place||""),vid:vidId(x.link),ch:"jh news"}}).filter(x=>x.vid)}
async function loadDirette(){try{const r=await fetch("https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet=Dirette&headers=1&t="+Date.now());if(!r.ok)return;const t=await r.text();if(/^\s*</.test(t))return;
 const L=jhByName(parseCSV(t),JH_COLS.dirette,"Dirette").slice(1).map(r=>({on:/^s[iì]/i.test(String(r[0]||"").trim()),g:String(r[1]||"").trim().toLowerCase(),t:toMin(r[2]),dur:toSec(r[3])||3600,title:String(r[4]||"").trim(),sub:String(r[5]||"").trim(),vid:vidId(r[6]),ch:String(r[7]||"").trim().toLowerCase(),od:!/^no$/i.test(String(r[8]||"").trim())})).filter(x=>x.on&&x.vid&&x.t!=null&&x.title);
 const sig=JSON.stringify(L);if(sig===DIRSIG)return;DIRSIG=sig;DIRS=L;try{if(LIB)odxRefresh()}catch(e){}try{refreshPal();renderPal()}catch(e){}}catch(e){}}
function dirOn(x,ch){const c=x.ch;if(!c||/tutt/.test(c))return true;if(ch==="azione")return/azion/.test(c);if(ch==="news")return/news/.test(c);if(ch==="avventura")return/avventur/.test(c);if(ch==="animazione")return/animaz/.test(c);if(ch==="commedia")return/commedi/.test(c);if(ch==="crime")return/crime/.test(c);return!/azion|news|avventur|animaz|commedi|crime/.test(c)}
function dirDay(g,d){if(!g||g==="oggi"){const n=new Date();return d.getDate()===n.getDate()&&d.getMonth()===n.getMonth()&&d.getFullYear()===n.getFullYear()}
 const m=g.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m)return+m[1]===d.getDate()&&+m[2]===d.getMonth()+1&&+m[3]===d.getFullYear();return dayMatch(g,d)}
function mergeLive(all,d,ch,preserve=false){const DIRS2=DIRS.concat(crLives());if(!DIRS2.length)return all;const y=new Date(d);y.setDate(d.getDate()-1);const L=[];
 for(const[dd,off]of[[y,-1440],[d,0]])for(const x of DIRS2)if(dirOn(x,ch)&&dirDay(x.g,dd))L.push({t:x.t+off,title:x.title,sub:x.sub||"In diretta su "+CHS[ch].name,vid:x.vid,list:"",dur:x.dur,live:true});
 if(!L.length)return all;if(preserve)return all.concat(L).sort((a,b)=>a.t-b.t);const out=[];
 for(const b of all){const bs=b.t,be=b.t+(b.dur?b.dur/60:30);let keep=true,cut=null;
  for(const e of L){const es=e.t,ee=e.t+e.dur/60;if(bs<ee&&be>es){if(bs<es-5)cut=Math.min(cut==null?1e9:cut,es);else keep=false}}
  if(!keep)continue;out.push(cut!=null?Object.assign({},b,{dur:Math.max(60,Math.round((cut-bs)*60))}):b)}
 return out.concat(L).sort((p,q)=>p.t-q.t)}
setInterval(loadDirette,60000);setTimeout(loadDirette,0);
if(REGIAM)window.__regia.blocchi=(day)=>({state:JH_BLOCK_STATUS,values:(JH_BLOCKS.get(day)?.values||["","","",""]).slice(),automatico:autoFor(new Date(day+"T12:00:00")),history:JH_BLOCK_LOG.map(r=>({...r,values:r.values.slice()}))});
setInterval(loadJHBlocks,60000);setTimeout(loadJHBlocks,0);

/* Pubblicità JH TV: uno spot circa ogni 60 minuti, nelle pause tra un programma e l'altro (non interrompe mai un programma) */
const SPOT={vid:"Q5Cn1NxBUBU",title:"Pubblicità",sub:"JH TV – La televisione di JH STUDIOS"};
const spotDur=()=>{let d=0;try{d=+localStorage.getItem("jh_spot_dur")||0}catch(e){}return d>5&&d<600?d:60};
/* Spot promozionali ufficiali JH TV: rotazione deterministica nelle pause; riserva la durata effettiva di ogni clip. */
const PROMO={src:"spot_jhtv.mp4",sec:8,title:"Spot JH TV",sub:"JH TV – La televisione di JH STUDIOS",list:"clip:spot",gapMin:30};
const PROMO_CINEMA={...PROMO,src:"spot_jhtv_accendi_cinema.mp4",sec:22,title:"Spot JH TV · Accendi il tuo cinema",sub:"JH TV – Diretta TV, On Demand, Originals e News"};
const PROMOS=[PROMO_CINEMA,PROMO];
const promoList=p=>p&&(Array.isArray(p)?p[4]:p.list);
const isPromo=p=>!!p&&(promoList(p)===PROMO.list||HOURLY_SPOTS.some(a=>a.list===promoList(p)));
const promoFor=p=>HOURLY_SPOTS.find(a=>a.list===promoList(p))||(isPromo(p)&&(Array.isArray(p)?p[6]:p.dur)===PROMO_CINEMA.sec?PROMO_CINEMA:PROMO);
const isSpot=p=>!!p&&((Array.isArray(p)?p[3]:p.vid)===SPOT.vid||isPromo(p));
function withSpots(all){const sd=spotDur(),sm=Math.ceil(sd/60);const out=[];let last=-1e9;
 all.forEach((x,k)=>{out.push(x);if(x.live&&!x.dur)return;const nx=all[k+1];if(!nx||!x.dur)return;const end=x.t+x.dur/60;const at=Math.ceil(end);
  if(x.live)last=end;
  if(nx.t-at>=sm&&end-last>=50){out.push({t:at,title:SPOT.title,sub:SPOT.sub,vid:SPOT.vid,list:"",dur:sd,spot:1});last=at}});
 return out}
/* Spot JH TV nel palinsesto: alla fine di ogni pausa, subito prima del programma successivo (mai dentro un programma, mai due di fila).
   Frequenza equilibrata: al massimo uno ogni 30 minuti, ma sempre prima delle prime visioni e delle produzioni Originals. */
function promoMust(x){if(!x||!x.vid)return false;if(/^Prima visione/.test(x.sub||""))return true;try{const it=(LIB||[]).find(i=>i.vid===x.vid);if(!it)return false;if(it.tipo==="originals")return true;const m=String(it.pub||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m){const d=new Date();return +m[1]===d.getDate()&&+m[2]===d.getMonth()+1&&+m[3]===d.getFullYear()}}catch(e){}return false}
function withPromos(all){const out=[];let last=-1e9,nextPromo=0;
 for(let k=0;k<all.length;k++){const x=all[k],nx=all[k+1];out.push(x);if(!nx||isSpot(nx)||isPromo(x))continue;if(x.live&&!x.dur)continue;
  const must=promoMust(nx)||(nx.vid&&nx.t>=1200&&nx.t<=1230);if(!must&&nx.t-last<PROMO.gapMin)continue;
  if(!x.dur)continue;
  // Preferisce a turno il nuovo spot lungo e quello breve; se la pausa è corta usa solo quello che entra intero.
  for(const j of [nextPromo,1-nextPromo]){const p=PROMOS[j],S=p.sec/60;let end=x.t+x.dur/60,shortened=null;
   // Si può accorciare solo una playlist di riempimento, mai un film o una diretta.
   if(nx.t-end<S+.02&&!x.vid&&x.list&&!x.live&&x.dur>p.sec+60){shortened=Object.assign({},x,{dur:Math.max(60,Math.floor((nx.t-S-x.t)*60)-2)});end=x.t+shortened.dur/60}
   if(nx.t-end<S+.02)continue;
   if(shortened)out[out.length-1]=shortened;
   out.push({t:nx.t-S,title:p.title,sub:p.sub,vid:"",list:p.list,dur:p.sec,promo:1});last=nx.t;nextPromo=1-j;break;
  }}
 return out}
/* Domenica: Angelus in diretta da Vatican News (interrompe la programmazione) */
const ANGELUS={t:720,dur:20*60,title:"✝ Angelus · in diretta",sub:"Da Piazza San Pietro · da Vatican News",vid:"r6_6NNEwFgg",list:"",live:true};
function withAngelus(all){const A=ANGELUS,end=A.t+A.dur/60;const out=[];
 all.forEach(x=>{if(x.t>=A.t&&x.t<end){const y=Object.assign({},x,{t:end});const prev=out[out.length-1];if(prev&&prev.t===end)out.pop();out.push(y)}else out.push(x)});
 out.push(Object.assign({},A));return out.sort((p,q)=>p.t-q.t)}
function slot(){const d=(CH==="jhtv"||CH==="news"||isFilmTheme(CH))?tgRomeDate():new Date(),n=d.getHours()*60+d.getMinutes()+d.getSeconds()/60;let i=-1;PAL.forEach((p,j)=>{if(p[5]<=n)i=j});
 if(i<0)i=0;const p=PAL[i],st=p[5];const nx=i+1<PAL.length?PAL[i+1]:PAL[0];const nextStart=i+1<PAL.length?nx[5]:PAL[0][5]+1440;
 const end=p[6]?Math.min(st+p[6]/60,nextStart):nextStart;const gap=n>=end&&n<nextStart;
 let uj=i+1;while(uj<PAL.length&&isSpot(PAL[uj]))uj++;const up=uj<PAL.length?PAL[uj]:nx,upAt=uj<PAL.length?hhmm(((PAL[uj][5]%1440)+1440)%1440):hhmm(((nextStart%1440)+1440)%1440);
 const base={i,p,off:Math.max(0,Math.floor((n-st)*60)),mediaOff:tgOffset(p)+Math.max(0,Math.floor((n-st)*60)),next:nx,nextAt:hhmm(((nextStart%1440)+1440)%1440),gapMin:nextStart-n,up,upAt};
 if(gap)return Object.assign(base,{gap:true,key:"gap|"+nx.join("|"),pct:100});
 return Object.assign(base,{gap:false,rem:end-n,key:p.join("|"),pct:Math.min(100,Math.max(0,(n-st)/(end-st)*100))})}
let selDay=0;const GGL=["Dom","Lun","Mar","Mer","Gio","Ven","Sab"],MM=["gen","feb","mar","apr","mag","giu","lug","ago","set","ott","nov","dic"];
function renderDays(){const el=document.getElementById("days");const t=new Date();el.innerHTML=[0,1,2,3,4,5,6].map(k=>{const d=new Date(t);d.setDate(t.getDate()+k);
 return `<button role="tab" aria-selected="${k===selDay}" data-day="${k}"><b>${k===0?"Oggi":k===1?"Domani":GGL[d.getDay()]}</b><span>${d.getDate()} ${MM[d.getMonth()]}</span></button>`}).join("")}
const EPX=4;let epgDayShown=-1,epgTouched=false;let palCh="";/* "" = canale scelto nel televisore, "all" = tutti insieme */
function epgFas(t){t=((t%1440)+1440)%1440;return t<360?"n0":t<720?"m":t<1080?"p":t<1410?"s":"n1"}
const EFN={n0:["Dalla notte","00–06"],m:["Mattina","06–12"],p:["Pomeriggio","12–18"],s:["Sera","18–23:30"],n1:["Notte","dalle 23:30"]};
function epgEnds(L){return L.map((p,j)=>{const nx=j+1<L.length?L[j+1][5]:null;let e=p[6]?p[5]+p[6]/60:(nx!=null?nx:p[5]+90);if(nx!=null)e=Math.min(e,nx);if(nx==null&&!p[6])e=Math.max(e,1440);return e})}
/* Un film ripreso dopo il TG resta un programma solo: le riprese non si elencano e la fine è quella vera. pz = [inizio, fine] della pausa */
function epgRipresa(L,p){return tgOffset(p)>0&&L.some(q=>q!==p&&q[3]===p[3]&&!tgOffset(q))}
function epgFilm(L,E,j){const p=L[j];if(!p[3]||p[7]||tgOffset(p))return{e:E[j],sec:p[6]||0,pz:null};const f=tgFilm(L,p),r=f.end>E[j]+.1?L.find((q,k)=>k>j&&q[3]===p[3]&&tgOffset(q)>0):null;return r?{e:f.end,sec:f.sec,pz:[E[j],r[5]]}:{e:E[j],sec:p[6]||0,pz:null}}
/* Metadati di presentazione: derivano esclusivamente dai pezzi realmente
   programmati, senza stimare la durata del TG né modificare la ripresa. */
const tgPauseFilm=p=>p&&p[3]&&!p[7]&&!editorialPause(p)&&!isSpot(p)&&!nativeOriginalIs(p);
const tgPauseClock=m=>{const s=((Math.round(m*60)%86400)+86400)%86400,h=Math.floor(s/3600),mi=Math.floor(s/60)%60;return hhmm(h*60+mi)+(s%60?":"+String(s%60).padStart(2,"0"):"")};
const tgPausePoint=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
const tgPauseNow=()=>{const n=tgRomeDate();return n.getHours()*60+n.getMinutes()+n.getSeconds()/60};
function tgPauseInfo(ch,R,p){
 if(ch!=="jhtv"||!tgPauseFilm(p)||!R)return[];
 let j=R.findIndex(q=>q[3]===p[3]&&q[1]===p[1]&&Math.abs(q[5]-p[5])<.001&&tgOffset(q)===tgOffset(p));
 if(j<0)return[];
 const P=[];let prev=R[j],stop=null;
 for(let k=j+1;k<R.length;k++){const q=R[k];
  if(tgIs(q)){if(!stop)stop=q;continue}
  if(editorialPause(q)||String(q[4]||"").startsWith("clip:hourly-"))continue;
  if(!tgPauseFilm(q)||q[3]!==prev[3]||q[1]!==prev[1]||tgOffset(q)!==tgOffset(prev)+prev[6])break;
  if(stop)P.push({film:p,stopAt:prev[5]+prev[6]/60,tgAt:stop[5],resumeAt:q[5],off:tgOffset(q),tgTitle:stop[1]});
  prev=q;stop=null;
 }
 return P;
}
function tgPausePick(P,m){return P.find(q=>q.stopAt<=m&&m<q.resumeAt)||P.find(q=>m<q.stopAt)||null}
function tgPauseTimeline(q,m,R,compact=false){
 if(!q)return "";
 const paused=q.stopAt<=m&&m<q.resumeAt,tg=paused&&R.some(p=>tgIs(p)&&p[5]<=m&&m<p[5]+p[6]/60);
 const title=paused?(tg?"TG in onda · film in pausa":"Film in pausa"):"Pausa TG programmata";
 const line=(paused?"Riprende alle ":"Ripresa alle ")+tgPauseClock(q.resumeAt)+" dallo stesso punto";
 if(compact)return '<span class="jh-tg-mini" data-tg-pause="'+(paused?"paused":"upcoming")+'"><span>'+title+'</span><span>TG '+tgPauseClock(q.tgAt)+' · '+line+'</span></span>';
 return '<div class="jh-tg-pausa" data-tg-pause="'+(paused?"paused":"upcoming")+'" role="group" aria-label="Pausa del film per il telegiornale"><p class="jh-tg-head"><span class="jh-tg-dot"></span><b>'+title+'</b></p><div class="jh-tg-steps"><span><small>Film</small><strong>'+tgPauseClock(q.stopAt)+'</strong><em>Pausa</em></span><span'+(tg?' aria-current="step"':'')+'><small>Telegiornale</small><strong>'+tgPauseClock(q.tgAt)+'</strong><em>'+esc(oaClean(q.tgTitle))+'</em></span><span><small>Ripresa</small><strong>'+tgPauseClock(q.resumeAt)+'</strong><em>Stesso punto</em></span></div><p>'+line+' ('+tgPausePoint(q.off)+').</p></div>';
}
function catsOf(p){if(!p)return[];if(tgIs(p))return["Notizie"];if(p[7])return["Live e dirette"];const it=p[3]&&(LIB||[]).find(x=>x.vid===p[3]);return it&&it.cats?it.cats:[]}
function gMatch(p){return !GSEL.size||catsOf(p).some(c=>GSEL.has(c))}
function renderPal(){const sl=document.getElementById("sl");const d0=new Date();d0.setDate(d0.getDate()+selDay);d0.setHours(12,0,0,0);
 const L=epgList(CH,selDay);if(!L||!L.length){sl.innerHTML=`<li><div><b>Palinsesto non ancora disponibile</b></div></li>`;return}
 const E=epgEnds(L),nowM=(()=>{const n=new Date();return n.getHours()*60+n.getMinutes()+n.getSeconds()/60})(),s=selDay===0?slot():null;
 // griglia
 let ru="";for(let m=0;m<=1440;m+=30)ru+=`<i class="${m%60?"h":"f"}" style="left:${m*EPX}px">${m%60?"":hhmm(m%1440)}</i>`;
 document.getElementById("eruler").innerHTML=ru;document.getElementById("ein").style.width=(1440*EPX+40)+"px";
 const riga=(ch,LL,EE)=>{const V=[];LL.forEach((p,j)=>{if(isSpot(p))return;const a=Math.max(0,p[5]),b=Math.min(1440,EE[j]);if(b<=a)return;const c=selDay>0?"":p[5]<=nowM&&EE[j]>nowM?"on":EE[j]<=nowM?"past":"",u=V[V.length-1],k=(b-a)*EPX<56;
   if(k&&c!=="on"&&u&&u.k&&u.c===c&&a-u.b<6){u.b=b;u.n++;return}V.push({p,j,a,b,c,k:k&&c!=="on",n:1})});
  return V.map(({p,j,a,b,c,n})=>{const w=(b-a)*EPX-4;
   if(n>1)return `<button class="eb brevi${ch===CH?"":" oth"} ${c}${w<120?" sm":""}${w<46?" xs":""}" style="left:${a*EPX}px;width:${w}px" data-brevi="${j}" data-dch="${ch}" aria-label="${n} programmi brevi su ${esc(CHS[ch].name)} dalle ${esc(p[0])}: aprili nell'elenco"><small>${esc(p[0])}</small><b>${n} brevi</b></button>`;
   return `<button class="eb${ch===CH?"":" oth"} ${c}${GSEL.size&&!gMatch(p)?" gdim":""}${vmOf(p[3])?" vm14":""}${w<120?" sm":""}${w<46?" xs":""}${w>1800?" lungo":""}" style="left:${a*EPX}px;width:${w}px" data-j="${j}" data-dch="${ch}" title="${esc(CHS[ch].name+" · "+p[0]+" · "+p[1])}"><small>${esc(p[0])}${c==="on"?' <em>IN ONDA</em>':""}</small><b>${esc(p[1])}</b>${w>220?`<span>${esc(p[2]||"")}</span>`:""}${c==="on"?`<i class="ebp" style="width:${Math.min(100,(nowM-p[5])/(EE[j]-p[5])*100).toFixed(1)}%"></i>`:""}</button>`}).join("")};
 document.getElementById("erow").innerHTML=riga(CH,L,E);
 try{const chN=c=>`<i class="${chCls(c).trim()}">${CHNUM[c]}</i>${esc(CHS[c].name)}`;const cella=(id,c)=>{const b=document.getElementById(id);b.innerHTML=chN(c);b.parentElement.dataset.gnw=c;b.parentElement.setAttribute("aria-label","Guarda "+CHS[c].name+" in diretta")};const oth=(ch,rid,nid)=>{const L2=epgList(ch,selDay);document.getElementById(rid).innerHTML=riga(ch,L2,epgEnds(L2));
   cella(nid,ch)};
  CHORD.filter(c=>c!==CH).forEach((c,i)=>oth(c,"erow"+(i+2),"ech"+(i+2)+"n"));
  cella("ech1n",CH)}catch(e){}
 const en=document.getElementById("enow");if(selDay===0){en.hidden=false;en.style.left=(nowM*EPX)+"px";en.firstChild.textContent=hhmm(Math.floor(nowM));}else{en.hidden=true}
 document.getElementById("egoto").hidden=selDay!==0;
 if(epgDayShown!==selDay||!epgTouched){if(epgDayShown!==selDay)epgTouched=false;epgDayShown=selDay;const sc=document.getElementById("escroll");const x=selDay===0?Math.max(0,(nowM-45)*EPX):360*EPX-20;sc.scrollLeft=x;requestAnimationFrame(()=>{if(!epgTouched)sc.scrollLeft=x})}
 // elenco: un canale oppure tutti insieme, in ordine d'orario
 const lch=palCh||CH,all=lch==="all";const R=[],tgRaw=(all||lch==="jhtv")?epgRawList("jhtv",selDay):[],tgNow=selDay===0?tgPauseNow():-Infinity;(all?CHORD:[lch]).forEach(ch=>{const LL=ch===CH?L:epgList(ch,selDay),EE=ch===CH?E:epgEnds(LL);
  LL.forEach((p,j)=>{if(isSpot(p)||!p[1]||epgRipresa(LL,p))return;const f=epgFilm(LL,EE,j),pause=tgPausePick(tgPauseInfo(ch,tgRaw,p),tgNow);R.push({ch,p,j,...f,pause,st:selDay>0?"":f.e<=nowM?"past":p[5]<=nowM?"on":""})})});
 if(all)R.sort((a,b)=>a.p[5]-b.p[5]||CHORD.indexOf(a.ch)-CHORD.indexOf(b.ch));
 const cats={};R.forEach(r=>catsOf(r.p).forEach(c=>{cats[c]=(cats[c]||0)+1}));
 const fb=document.getElementById("pdflt"),fx=fb.scrollLeft;fb.innerHTML=`<button type="button" data-flt="" aria-pressed="${!GSEL.size}">Tutti</button>`+CATS.filter(c=>cats[c]||GSEL.has(c)).map(c=>`<button type="button" data-flt="${esc(c)}" aria-pressed="${GSEL.has(c)}">${esc(c)} <small>${cats[c]||0}</small></button>`).join("");fb.scrollLeft=fx;
 {const g=document.getElementById("gfb");g.textContent="Generi"+(GSEL.size?" · "+GSEL.size:"");g.classList.toggle("on",!!GSEL.size)}
 document.querySelectorAll("[data-pch]").forEach(b=>{const on=b.dataset.pch===lch;b.setAttribute("aria-selected",on);b.classList.toggle("on",on);const c=b.parentElement;if(on&&b.offsetParent&&c.dataset.v!==lch){c.dataset.v=lch;c.scrollLeft+=b.getBoundingClientRect().left-c.getBoundingClientRect().left-60}});
 const S=R.filter(r=>!GSEL.size||gMatch(r.p));
 {const dn=d0.getDay(),th=all?"Tutti i canali":lch==="jhtv"?(specialName(d0,lch)||(jhCinemaDay(d0)?(dn===0?"Domenica · Fede e cinema":"Cinema · Generi a rotazione"):dn===0?"Domenica: fede, ragazzi al mattino e il film della sera":(THEMES[dn]||["Sabato nerd e fantasy"])[0])):{azione:"Film d'azione a rotazione",news:"Informazione 24 ore su 24",avventura:"Film d'avventura a rotazione",animazione:"Film d'animazione a rotazione",commedia:"Commedie a rotazione",crime:"Documentari e inchieste · palinsesto in avvio"}[lch];
  const nF=S.filter(r=>!tgIs(r.p)&&r.p[6]>=3600).length;document.getElementById("pdsum").innerHTML=`<b>${esc(th)}</b> <span>${S.length} ${S.length===1?"programma":"programmi"}${nF?" · "+nF+" film":""}</span>`}
 const dayStart=new Date(d0);dayStart.setHours(0,0,0,0);
 let h="",lastF="";S.forEach(r=>{const p=r.p,c=r.st,fk=p[5]<0?"n0":epgFas(p[5]);
  if(fk!==lastF){lastF=fk;h+=`<li class="egh${S.every(q=>(q.p[5]<0?"n0":epgFas(q.p[5]))!==fk||q.st==="past")?" past":""}" id="eg-${fk}"><b>${EFN[fk][0]}</b></li>`}
  const t=gTitle(p),vid=p[7]?(c==="past"&&odFind(p[3])?p[3]:""):p[3],at=dayStart.getTime()+p[5]*60000,fut=c===""&&at>Date.now(),ron=fut&&remHas(p[3]||p[1],at),hm=m=>hhmm(Math.floor(((m%1440)+1440)%1440));
  const badges=[p[7]?'<em class="b-live">DIRETTA</em>':"",vmOf(vid)?'<em class="vm">VM 14</em>':"",/replica/i.test(p[1]+" "+p[2])?'<em class="b-rep">Replica</em>':""].join("");
  const act=c==="on"?`<button type="button" class="glx main" data-gnw="${r.ch}" aria-label="${r.pause&&tgNow>=r.pause.stopAt&&tgNow<r.pause.resumeAt?"Guarda la diretta · film in pausa":"Guarda "+esc(t)+" su "+esc(CHS[r.ch].name)}">${oaSvg("play")}</button>`:c==="past"&&vid&&odFind(vid)?`<button type="button" class="glx" data-od="${esc(vid)}" aria-label="Rivedi ${esc(t)}">${oaSvg("restart")}</button>`:fut?`<button type="button" class="glx${ron?" on":""}" data-prem="${at}" aria-pressed="${ron}" aria-label="${ron?"Togli il promemoria di":"Ricordami"} ${esc(t)}">${oaSvg(ron?"bellon":"bell")}</button>`:"";
  h+=`<li class="${c}${chCls(r.ch)}${r.sec>=3600&&!tgIs(p)?" film":r.sec&&r.sec<=600&&c!=="on"?" breve":""}" data-ch="${r.ch}" data-j="${r.j}"><button type="button" class="glb" data-row="1"><time>${hm(p[5])}</time><span class="glt">${vid?`<img loading="lazy" decoding="async" alt="" src="https://i.ytimg.com/vi/${esc(vid)}/mqdefault.jpg">`:'<img class="elg" alt="" src="logo-bug.png">'}</span><span class="gli">${all?`<small class="glc"><i>${CHNUM[r.ch]}</i>${esc(CHS[r.ch].name)}</small>`:""}<b>${esc(t)}</b><small>${c==="on"?`<strong>${tgSempre(p)?"Sempre in onda":r.pause&&tgNow>=r.pause.stopAt&&tgNow<r.pause.resumeAt?"In pausa per il TG":"In onda fino alle "+hm(r.e)}</strong>`:esc([r.sec?fmtDur(r.sec):"",p[2]||""].filter(Boolean).join(" · "))}</small>${tgPauseTimeline(r.pause,tgNow,tgRaw,true)}${badges}${c==="on"?`<span class="glp"><i style="width:${Math.min(100,(nowM-p[5])/(r.e-p[5])*100).toFixed(1)}%"></i></span>`:""}</span></button>${act}</li>`});
 if(!S.length)h=`<li class="egh"><b>Nessun programma dei generi scelti in questo giorno</b></li><li class="glno"><button type="button" class="gfb" data-nof="1">Mostra tutti i generi</button></li>`;
 sl.innerHTML=h;const nP=S.filter(r=>r.st==="past").length,pb=document.getElementById("pastbtn"),op=sl.classList.contains("showpast");pb.hidden=!nP;pb.setAttribute("aria-expanded",op);pb.textContent=op?"Nascondi i programmi già andati in onda":nP+(nP===1?" programma già andato in onda":" programmi già andati in onda");
 document.getElementById("samp").textContent=selDay>0?"Gli orari dei prossimi giorni possono cambiare.":"";updNow()}
// ---- js/main/02-community-app.js ----
// ================= COMMUNITY =================
// Modulo Google collegato al foglio privato di moderazione. Compila dopo aver creato il modulo.
const COMM={form:"1FAIpQLSdL2DHFy2LG6uYP3OyB0sikvjDTKkCD3r0BhAYvW7VbPhlVlw",nome:"entry.1131369318",tipo:"entry.1347346503",msg:"entry.467104709",ok:"entry.324299587"};
const COMM_TIPO={"Saluto in diretta":"saluto","Proposta per JH TV":"proposta","Commento a un programma":"commento","Risposta alla domanda":"commento","Dedica":"dedica"};
const COMM_OK="Accetto il regolamento della community e confermo di non inserire dati personali";
const COMM_CSV="https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet=Community&headers=1";
let CPOSTS=[],SPOSTS=[],cShow=6;/* SPOSTS: gli ultimi post di JH Social (js/jhtv-live-list.js). Restano separati: sotto la diretta passa solo ciò che la redazione ha approvato */
addEventListener("jh-soc",e=>{SPOSTS=e.detail;renderWall();cAns()});
const BAD=/\b(cazz\w*|stronz\w*|vaffanc\w*|merd\w*|puttan\w*|troi\w*|coglion\w*|minchi\w*|bastard\w*|froci\w*|negr\w*|fottut\w*|porc[oa] ?d\w*)\b/i;
const LINKY=/(https?:\/\/|www\.|\.(com|it|net|org|ly|me)\b|@\w+\.\w+)/i,PHONE=/(\+?\d[\s.-]?){8,}/;
function cDate(t){const m=String(t).match(/Date\((\d+),(\d+),(\d+)(?:,(\d+),(\d+))?/);if(m){const d=new Date(+m[1],+m[2],+m[3],+(m[4]||0),+(m[5]||0));return d}
 const n=String(t).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);if(n)return new Date(+n[3],+n[2]-1,+n[1],+(n[4]||0),+(n[5]||0));return null}
function cWhen(d){if(!d)return"";const diff=(Date.now()-d)/6e4;if(diff<60)return Math.max(1,Math.round(diff))+" min fa";if(diff<1440)return Math.round(diff/60)+" h fa";return d.getDate()+" "+MM[d.getMonth()]}
let cFilt="";const CTY={"Dedica":["💝","ded"],"Saluto in diretta":["👋","sal"],"Proposta per JH TV":["💡","pro"],"Commento a un programma":["💬","com"],"Risposta alla domanda":["❓","ris"]};
function avCol(n){let h=0;for(const c of String(n))h=(h*31+c.charCodeAt(0))%360;return`hsl(${h} 65% 42%)`}
function renderWall(){const w=document.getElementById("cwall"),f=cFilt;const A=SPOSTS.length?CPOSTS.concat(SPOSTS).sort((a,b)=>(!!b.pin-!!a.pin)||((b.d||0)-(a.d||0))):CPOSTS,L=A.filter(p=>!/^qz_\d{8}$/.test(p.vid||"")&&(!f||(f==="rep"?!!p.rep:p.tipo===f)));
 const has=k=>A.some(p=>k==="rep"?p.rep:p.tipo===k);const B=[...document.querySelectorAll("#cchips [data-cf]")];B.forEach(b=>{b.hidden=!!b.dataset.cf&&!has(b.dataset.cf)});document.getElementById("cchips").hidden=B.filter(b=>!b.hidden).length<3;
 w.innerHTML=L.length?L.slice(0,cShow).map(p=>{if(p.soc)return`<article class="post soc"><header><span class="av" aria-hidden="true" style="background:${avCol(p.nome)}">${esc((p.nome[0]||"?").toUpperCase())}</span><div class="who"><b>${esc(p.nome)}</b><small>${esc(cWhen(p.d))}</small></div><span class="tp">JH Social</span></header><p>${esc(p.msg)}</p><a class="csoc" href="./social.html#p/${esc(p.soc)}">${p.nc?p.nc+(p.nc===1?" commento":" commenti"):"Rispondi"}</a></article>`;const ty=CTY[p.tipo]||["✉","com"];return`<article class="post ${ty[1]}${p.rep?" hasrep":""}${p.pin?" pin":""}">${p.pin?'<span class="pinl">⭐ In evidenza</span>':""}<header><span class="av" aria-hidden="true" style="background:${avCol(p.nome)}">${esc((p.nome[0]||"?").toUpperCase())}</span><div class="who"><b>${esc(p.nome)}</b><small>${esc(cWhen(p.d))}</small></div><span class="tp">${esc(p.tipo.replace(" per JH TV","").replace(" a un programma",""))}</span></header>${p.per?`<div class="dedto">💝 per <b>${esc(p.per)}</b>${p.prog?` · durante «${esc(p.prog.replace(/\s\d{1,2}:\d{2}.*$/,""))}»`:""}</div>`:p.vid&&p.prog?`<a class="dedto" href="#guarda/${esc(p.vid)}">su «${esc(p.prog)}» ›</a>`:p.q?`<div class="dedto">${esc(p.q)}</div>`:""}<p>${esc(p.msg)}</p>${p.rep?`<div class="rep"><img src="logo-bug.png" alt=""><div><strong>Risposta di JH TV</strong>${esc(p.rep)}</div></div>`:""}</article>`}).join("")+(L.length<3?'<button type="button" class="cinv" data-cinv="1"><b>Il prossimo può essere il tuo</b><span>Scrivi un messaggio</span></button>':"")
  :`<div class="empty glass">${A.length?"Nessun messaggio di questo tipo, per ora.":"Ancora nessun messaggio pubblicato. Scrivi tu il primo!"}</div>`;
 document.getElementById("cmore").hidden=L.length<=cShow}
async function loadComm(){try{const r=await fetch(COMM_CSV+"&t="+Date.now());if(!r.ok)throw 0;const t=await r.text();if(/^\s*</.test(t))throw 0;
 CPOSTS=jhByName(parseCSV(t),JH_COLS.community,"Community").slice(1).map(x=>{const p={d:cDate(x[0]),nome:String(x[1]||"").trim(),tipo:String(x[2]||"").trim()||"Messaggio",msg:String(x[3]||"").trim(),rep:String(x[4]||"").trim(),pin:/^s[iì]/i.test(String(x[5]||"").trim())};
   const m=p.msg.match(/^\[Dedica per (.+?) · (.+?)\]\s*/);if(m){p.tipo="Dedica";p.per=m[1];p.prog=m[2];p.msg=p.msg.slice(m[0].length)}
   const qq=p.msg.match(/^\[Risposta a «(.+?)»\]\s*/);if(qq){p.tipo="Risposta alla domanda";p.q=qq[1];p.msg=p.msg.slice(qq[0].length)}
   const vv=p.msg.match(/^\[Video ([\w-]{11})(?: · risposta a (.+?))?\]\s*/);if(vv){p.vid=vv[1];p.par=vv[2]||"";p.msg=p.msg.slice(vv[0].length);p.tipo="Commento a un programma";const vi=(LIB||[]).find(x=>x.vid===p.vid);if(vi)p.prog=String(vi.title).replace(/^🎄\s*/,"");else if(/^qz_\d{8}$/.test(p.vid))p.prog="LA SFIDA"}return p})
  .filter(p=>p.nome&&p.msg&&!/^#/.test(p.nome)).sort((a,b)=>(b.pin-a.pin)||((b.d||0)-(a.d||0)));renderWall();cAns();commExtras();try{if(WP.vid)wpComments()}catch(e){}}
 catch(e){if(!CPOSTS.length)document.getElementById("cwall").innerHTML='<div class="empty glass">I messaggi non si caricano in questo momento. Riprova tra poco.</div>'}}
document.getElementById("cchips").addEventListener("click",e=>{const b=e.target.closest("[data-cf]");if(!b)return;cFilt=b.dataset.cf;cShow=6;document.querySelectorAll("#cchips [data-cf]").forEach(x=>x.setAttribute("aria-pressed",x===b));renderWall()});
function commExtras(){try{commMine();commFans()}catch(e){}try{cAir()}catch(e){}const wk=Date.now()-7*864e5;const sal=CPOSTS.filter(p=>p.tipo==="Saluto in diretta"&&p.d&&p.d>=wk);
 const tk=document.getElementById("cticker"),tt=document.getElementById("ctt");const S=(sal.length?sal:CPOSTS.filter(p=>p.tipo==="Saluto in diretta")).slice(0,12);
 let ded=[];try{const s=slot();const cur=s&&!s.gap?String(s.p[1]).toLowerCase():"";ded=cur?CPOSTS.filter(p=>p.tipo==="Dedica"&&p.prog&&cur.includes(p.prog.replace(/\s\d{1,2}:\d{2}.*$/,"").toLowerCase().slice(0,40))).slice(0,6):[]}catch(e){}
 if(!S.length&&!ded.length){tk.hidden=true;return}tk.hidden=false;document.querySelector("#cticker .ctl").textContent=ded.length?"💝 Dediche in onda":"👋 Saluti in diretta";
 const h=ded.map(p=>`<span>💝 <b>${esc(p.nome)}</b> per <b>${esc(p.per)}</b>: ${esc(p.msg.length>100?p.msg.slice(0,97)+"…":p.msg)}</span>`).concat(S.map(p=>`<span><b>${esc(p.nome)}</b> ${esc(p.msg.length>110?p.msg.slice(0,107)+"…":p.msg)}</span>`)).join('<i>•</i>');
 tt.innerHTML=h+'<i>•</i>'+h;tt.style.animationDuration=Math.max(20,S.reduce((a,p)=>a+p.msg.length+p.nome.length,0)/7)+"s"}
function setCtipo(v){const r=document.querySelector('input[name=ctipo][value="'+v+'"]');if(r){r.checked=true;r.dispatchEvent(new Event("change",{bubbles:true}))}}
document.getElementById("ctbtn").addEventListener("click",()=>setCtipo("Saluto in diretta"));
const cTipo=()=>document.querySelector('input[name=ctipo]:checked').value;
const CHELP={"Dedica":"Passa sotto la diretta mentre va in onda il programma che scegli.","Proposta per JH TV":"Un programma, una rubrica o un miglioramento del canale.","Risposta alla domanda":"Le risposte migliori vanno in evidenza."};
const CSTART={"Saluto in diretta":["Un saluto da ","Vi guardo da ","Buone feste da "],"Dedica":["Buon compleanno! ","Ti penso, ","Grazie di tutto, "],"Commento a un programma":["Mi è piaciuto perché ","Mi ha fatto pensare a "],"Proposta per JH TV":["Mi piacerebbe vedere ","Un'idea per un programma: "],"Risposta alla domanda":[]};
function cSync(){const v=cTipo();document.getElementById("chelp").textContent=v==="Risposta alla domanda"?"«"+cQ+"» "+CHELP[v]:CHELP[v]||"";
 document.getElementById("cded").hidden=v!=="Dedica";if(v==="Dedica")dedOptions();
 document.getElementById("ccom").hidden=v!=="Commento a un programma";if(v==="Commento a un programma")comOptions();
 document.getElementById("cfirma").hidden=!cmsg.value.trim();document.getElementById("cstart").innerHTML=(CSTART[v]||[]).filter(t=>!/feste/.test(t)||isXmasDay(new Date())).map(t=>`<button type="button" data-cst="${esc(t)}">${esc(t.trim())}…</button>`).join("");cStrip()}
/* anteprima: un piccolo televisore con il programma in onda e, sotto, la riga come la vedranno tutti */
function cStrip(){const v=cTipo(),m=cmsg.value.trim(),n=document.getElementById("cnome").value.trim()||"Il tuo nome",per=document.getElementById("cdper").value.trim()||"…",tv=v==="Saluto in diretta"||v==="Dedica";
 let o=null;try{o=LIB&&gOn("jhtv")}catch(e){}const im=document.getElementById("ctvi"),vid=!tv&&document.getElementById("ccprog").value||(o&&o.q[3])||"";if(vid&&im.dataset.v!==vid){im.dataset.v=vid;im.src="https://i.ytimg.com/vi/"+vid+"/hqdefault.jpg"}
 document.getElementById("ctv").classList.toggle("nota",!tv);
 document.getElementById("cprevt").innerHTML=(v==="Dedica"?`<b>${esc(n)}</b> per <b>${esc(per)}</b>: `:`<b>${esc(n)}</b> `)+esc(m?(m.length>110?m.slice(0,107)+"…":m):"Il tuo messaggio appare qui mentre scrivi");
 document.getElementById("ctvc").textContent=tv?"Anteprima: così scorre sotto la diretta dopo l'approvazione.":v==="Commento a un programma"?"Anteprima: così appare nella pagina del programma dopo l'approvazione.":v==="Risposta alla domanda"?"Anteprima: così appare tra le risposte dopo l'approvazione.":"Le proposte le legge la redazione di JH TV."}
/* programmi in onda adesso sui canali: un tocco e il commento parte già collegato al titolo */
const cOnAir=()=>CHORD.map(gOn).filter(o=>o&&!o.soon&&o.q[3]&&!/^qz_\d{8}$/.test(o.q[3])&&odFind(o.q[3]));
function comOptions(vid){const sel=document.getElementById("ccprog"),keep=vid||sel.value;const A=cOnAir().map(o=>[o.q[3],CHS[o.ch].name+" · "+oaClean(o.q[1])]);
 const seen=Object.entries(odProg()).sort((a,b)=>b[1].at-a[1].at).map(x=>odFind(x[0])).filter(it=>it&&!it.quiz).slice(0,10).map(it=>[it.vid,oaClean(it.title)]);
 const G=(l,L)=>L.length?`<optgroup label="${l}">${L.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join("")}</optgroup>`:"";
 sel.innerHTML='<option value="">Un altro programma (scrivi il titolo nel messaggio)</option>'+G("In onda ora",A)+G("Visti da te",seen);sel.value=keep;if(sel.selectedIndex<0)sel.value=""}
let cairSig="";
function cAir(){if(!LIB){setTimeout(cAir,900);return}const L=cOnAir().slice(0,4),sig=L.map(o=>o.q[3]).join();if(sig===cairSig)return;cairSig=sig;const b=document.getElementById("cair");b.hidden=!L.length;cStrip();
 b.querySelector(".cairt").innerHTML=L.map(o=>`<button type="button" data-cair="${esc(o.q[3])}"><img alt="" loading="lazy" src="https://i.ytimg.com/vi/${esc(o.q[3])}/mqdefault.jpg"><small>${esc(CHS[o.ch].name)}</small><b>${esc(oaClean(o.q[1]))}</b><span>Commenta</span></button>`).join("")}
function cWrite(tipo,vid){document.getElementById("cdone").hidden=true;document.getElementById("cform").hidden=false;setCtipo(tipo);if(vid)comOptions(vid);document.getElementById("cform").scrollIntoView({behavior:"smooth",block:"start"});setTimeout(()=>cmsg.focus({preventScroll:true}),450)}
document.getElementById("community").addEventListener("click",e=>{const t=e.target;
 const a=t.closest("[data-cair]");if(a)return cWrite("Commento a un programma",a.dataset.cair);
 if(t.closest("[data-cinv]"))return cWrite("Saluto in diretta");if(t.closest("#cqbtn"))return cWrite("Risposta alla domanda");if(t.closest("#cagain"))return cWrite("Saluto in diretta");
 const st=t.closest("[data-cst]");if(st){const v=cmsg.value;cmsg.value=!v.trim()||Object.values(CSTART).flat().some(x=>x.trim()===v.trim())?st.dataset.cst:st.dataset.cst+v;cmsg.dispatchEvent(new Event("input"));cmsg.focus();cmsg.setSelectionRange(st.dataset.cst.length,st.dataset.cst.length)}});
document.querySelector(".ctypes").addEventListener("change",cSync);
["cnome","cdper"].forEach(k=>document.getElementById(k).addEventListener("input",cStrip));
/* se nella Regia la domanda è vuota, ne gira una diversa ogni settimana */
const CQS=["Qual è il film che hai visto più volte?","Quale programma vorresti vedere su JH TV?","Qual è il posto di Palermo che consiglieresti a chi non ci è mai stato?","Quale film ti ha fatto ridere di più?","Quale serie rivedresti dall'inizio?","Qual è la colonna sonora che non dimentichi?","Quale personaggio di un film inviteresti a cena?","Cosa guardi quando vuoi rilassarti?"];
let cQ="";
function setQuestion(q){const box=document.getElementById("cq");q=cQ=String(q||"").trim()||(isXmasDay(new Date())?"Qual è il film di Natale che rivedi ogni anno?":CQS[Math.floor(Date.now()/6048e5)%CQS.length]);box.hidden=!q;document.getElementById("cqopt").hidden=!q;if(q)document.getElementById("cqt").textContent=q;cAns()}
/* le risposte alla domanda: messaggi approvati e post di JH Social con #domandajhtv degli ultimi 10 giorni */
function cAns(){const R=CPOSTS.filter(p=>p.q===cQ).concat(SPOSTS.filter(p=>p.tags.includes("domandajhtv")&&Date.now()-p.d<864e6)).sort((a,b)=>(b.d||0)-(a.d||0)).slice(0,3);
 document.getElementById("cqa").innerHTML=R.map(p=>`<li><p>${esc(p.msg.replace(/\s*#domandajhtv\b/gi,"").slice(0,160))}</p><small>${esc(p.nome)}</small></li>`).join("");document.getElementById("cqsoc").href="./social.html?testo="+encodeURIComponent(cQ+"\n\n #domandajhtv")}
function parsePrefill(url,keys){try{const u=new URL(url);const m=u.pathname.match(/\/forms\/d\/e\/([^/]+)/);if(!m)return null;const out={form:m[1]};u.searchParams.forEach((v,k)=>{if(!/^entry\.\d+$/.test(k))return;const V=v.trim().toUpperCase();for(const [field,words] of Object.entries(keys))if(words.some(w=>V===w||V.startsWith(w)))out[field]=k});return out}catch(e){return null}}
function enableComm(){if(!COMM.form)return;const b=document.getElementById("csend");b.disabled=false;b.textContent="Invia alla redazione";try{wpFormState()}catch(e){}}
function enableCand(){if(!CAND.form)return;[["jsend","Invia la candidatura"],["psend","Proponi il programma"],["asend","Richiedi informazioni"]].forEach(([id,t])=>{const b=document.getElementById(id);if(b&&b.disabled){b.disabled=false;b.textContent=t}})}
document.getElementById("cmore").addEventListener("click",()=>{cShow+=6;renderWall()});
const cmsg=document.getElementById("cmsg");cmsg.addEventListener("input",()=>{document.getElementById("ccnt").textContent=cmsg.value.length+"/500";if(cmsg.value.trim())document.getElementById("cfirma").hidden=false;cStrip();try{localStorage.setItem("jh_comm_draft",cmsg.value)}catch(e){}});
/* bozza: il messaggio non scritto si ritrova al ritorno sulla pagina */
try{const dr=localStorage.getItem("jh_comm_draft");if(dr){cmsg.value=dr;document.getElementById("ccnt").textContent=dr.length+"/500"}}catch(e){}
function cNote(txt,ok,id){document.querySelectorAll("#cform [aria-invalid]").forEach(x=>x.removeAttribute("aria-invalid"));const f=id&&document.getElementById(id);if(f){f.setAttribute("aria-invalid","true");f.focus()}
 const n=document.getElementById("cnote");n.textContent=txt;n.className="cnote on "+(ok?"ok":"err")}
if(!COMM.form){const b=document.getElementById("csend");b.disabled=true;b.textContent="Invio messaggi in arrivo a breve";}
document.getElementById("cform").addEventListener("submit",async e=>{e.preventDefault();
 const nome=document.getElementById("cnome").value.trim(),tipo=document.querySelector('input[name=ctipo]:checked').value,ok=document.getElementById("cok").checked;let msg=cmsg.value.trim();const rawMsg=msg;
 if(tipo==="Dedica"){const per=document.getElementById("cdper").value.trim(),pr=document.getElementById("cdprog").value;if(per.length<2)return cNote("Scrivi per chi è la dedica.",false,"cdper");if(!pr)return cNote("Scegli il programma della dedica.",false,"cdprog");if(BAD.test(per)||LINKY.test(per))return cNote("Controlla il nome della dedica.",false,"cdper");msg="[Dedica per "+per+" · "+pr+"] "+msg}
 const cv=document.getElementById("ccprog").value;if(/^qz_\d{8}$/.test(cv)||/^\[Video qz_\d{8}(?:\s|\])/i.test(rawMsg))return cNote("Partecipa alla sfida solo dal riquadro dedicato in Diretta o dalla puntata in On Demand.",false,"cmsg");if(tipo==="Commento a un programma"&&cv)msg="[Video "+cv+"] "+msg;if(tipo==="Risposta alla domanda")msg="[Risposta a «"+cQ+"»] "+msg;
 if(document.getElementById("chp").value)return;if(rawMsg)document.getElementById("cfirma").hidden=false;
 if(!COMM.form){cNote("L'invio dei messaggi apre a breve. Torna a trovarci!");return}
 if(rawMsg.length<5)return cNote(rawMsg?"Il messaggio è troppo corto.":"Scrivi il messaggio, poi lo firmi.",false,"cmsg");
 if(nome.length<2)return cNote("Scrivi un nome o un nickname (almeno 2 lettere).",false,"cnome");
 if(!ok)return cNote("Per inviare, accetta il regolamento.",false,"cok");
 if(BAD.test(nome+" "+msg))return cNote("Il messaggio contiene parole non ammesse dal regolamento. Riscrivilo, per favore.",false,"cmsg");
 if(LINKY.test(rawMsg)||LINKY.test(nome))return cNote("Niente link o indirizzi email, per favore: la redazione non può pubblicarli.",false,"cmsg");
 if(PHONE.test(rawMsg))return cNote("Sembra che ci sia un numero di telefono: toglilo per proteggere la tua privacy.",false,"cmsg");
 let last=0;try{last=+localStorage.getItem("jh_comm_last")||0}catch(err){}
 if(Date.now()-last<120000)return cNote("Hai appena inviato un messaggio: aspetta un paio di minuti prima del prossimo.");
 const btn=document.getElementById("csend");btn.disabled=true;btn.textContent="Invio in corso…";
 const fd=new URLSearchParams();fd.append(COMM.nome,nome);fd.append(COMM.tipo,COMM_TIPO[tipo]||"commento");fd.append(COMM.msg,msg);if(COMM.ok)fd.append(COMM.ok,COMM_OK);
 try{await fetch("https://docs.google.com/forms/d/e/"+COMM.form+"/formResponse",{method:"POST",mode:"no-cors",body:fd});
  try{localStorage.removeItem("jh_comm_draft");localStorage.setItem("jh_comm_last",Date.now());localStorage.setItem("jh_comm_nick",nome);const my=JSON.parse(localStorage.getItem("jh_comm_my")||"[]");my.unshift({nome,tipo,msg:rawMsg,at:Date.now()});localStorage.setItem("jh_comm_my",JSON.stringify(my.slice(0,10)))}catch(err){}
  e.target.reset();document.getElementById("cnome").value=nome;commMine();document.getElementById("ccnt").textContent="0/500";
  document.getElementById("cnote").className="cnote";cSync();e.target.hidden=true;const D=document.getElementById("cdone");document.getElementById("cdsoc").href="./social.html?testo="+encodeURIComponent(rawMsg+(tipo==="Risposta alla domanda"?" #domandajhtv":""));D.hidden=false;D.focus({preventScroll:true});D.scrollIntoView({behavior:"smooth",block:"center"})}
 catch(err){cNote("Invio non riuscito: controlla la connessione e riprova.")}
 btn.disabled=false;btn.textContent="Invia alla redazione"});

/* Community: dediche, i miei messaggi, i più attivi */
function dedOptions(){const sel=document.getElementById("cdprog");if(!sel)return;const keep=sel.value;const now=new Date(),nm=now.getHours()*60+now.getMinutes();const out=[];
 try{(PAL||[]).forEach(p=>{if(p[3]&&p[5]+((p[6]||0)/60)>nm&&!/^Replica/.test(p[1]))out.push(["Oggi",p])});const t=new Date();t.setDate(t.getDate()+1);t.setHours(12,0,0,0);buildToday(t).forEach(p=>{if(p[3]&&p[5]>=0&&!/^Replica/.test(p[1]))out.push(["Domani",p])})}catch(e){}
 sel.innerHTML='<option value="">Scegli un programma…</option>'+out.slice(0,40).map(([d,p])=>{const v=String(p[1]).replace(/^🎄\s*/,"")+" "+p[0]+" "+d.toLowerCase();return`<option value="${esc(v)}">${esc(d+" "+p[0]+" · "+String(p[1]).replace(/^🎄\s*/,""))}</option>`}).join("");if(keep)sel.value=keep}
const cnorm=t=>String(t||"").toLowerCase().replace(/\s+/g," ").trim().slice(0,60);
/* la prima volta che un messaggio risulta pubblicato lo diciamo a chi l'ha scritto, in qualunque pagina sia */
function commPub(m){return CPOSTS.some(p=>cnorm(p.nome)===cnorm(m.nome)&&cnorm(p.msg).slice(0,40)===cnorm(m.msg).slice(0,40))}
function commMine(){let my=[];try{my=JSON.parse(localStorage.getItem("jh_comm_my")||"[]")}catch(e){}const box=document.getElementById("cmine");if(!my.length){box.hidden=true;return}box.hidden=false;
 const nuovi=my.filter(m=>!m.visto&&commPub(m));if(nuovi.length){nuovi.forEach(m=>{m.visto=1});try{localStorage.setItem("jh_comm_my",JSON.stringify(my))}catch(e){}toast("Il tuo messaggio è stato pubblicato su JH TV")}
 document.getElementById("cminel").innerHTML=my.slice(0,5).map(m=>{const pub=commPub(m);const old=Date.now()-m.at>14*864e5;
  return`<li><span class="pill ${pub?"ok":old?"mute":"warn"}">${pub?"✓ Pubblicato":old?"Non pubblicato":"In attesa di approvazione"}</span><b>${esc(m.msg.slice(0,70))}${m.msg.length>70?"…":""}</b></li>`}).join("")}
function commFans(){const since=Date.now()-30*864e5;const c={};CPOSTS.forEach(p=>{if(p.d&&p.d>=since){const k=p.nome.trim();c[k]=(c[k]||0)+1}});const L=Object.entries(c).filter(x=>x[1]>=1).sort((a,b)=>b[1]-a[1]).slice(0,5);
 const box=document.getElementById("cfans");box.hidden=L.length<3;document.getElementById("cfansl").innerHTML=L.map(([n,k],i)=>`<li><span class="av" style="background:${avCol(n)}">${esc((n[0]||"?").toUpperCase())}</span><b>${esc(n)}</b><small>${k} ${k===1?"messaggio":"messaggi"}</small>${i===0?" 🥇":i===1?" 🥈":i===2?" 🥉":""}</li>`).join("")}
try{const nk=localStorage.getItem("jh_comm_nick");if(nk)document.getElementById("cnome").value=nk}catch(e){}
setInterval(()=>{try{commExtras()}catch(e){}},60000);
setTimeout(()=>{setQuestion(cQ);cSync()},0);loadComm();setInterval(loadComm,120000);


// --- Annunci del prossimo programma (sopra il video, come in TV) ---
let annKey="",annT=null;
function annShow(s,head,ms,item,at){
 if(tv.classList.contains("yt")){const sm=tv.querySelector(".ptxt small");if(!sm)return;const nx=item||s.next;if(!sm.dataset.orig)sm.dataset.orig=sm.textContent;
  sm.innerHTML='<span style="color:#ff6600;font-weight:800">'+esc(head)+' · '+esc(at||s.nextAt)+'</span> '+esc(nx[1]);clearTimeout(annT);
  if(ms)annT=setTimeout(()=>{if(sm.dataset.orig){sm.textContent=sm.dataset.orig;delete sm.dataset.orig}},ms);return}const tvx=document.getElementById("tv");tvx.querySelectorAll(".ann").forEach(e=>e.remove());clearTimeout(annT);
 const nx=item||s.next;tvx.insertAdjacentHTML("beforeend",`<div class="ann" role="status" aria-live="polite"><span class="at">${esc(at||s.nextAt)}</span><div><small>${esc(head)}</small><b>${esc(nx[1])}</b>${nx[2]?`<i>${esc(nx[2])}</i>`:""}</div></div>`);
 if(ms)annT=setTimeout(()=>{const a=tvx.querySelector(".ann");if(a){a.classList.add("out");setTimeout(()=>a.remove(),460)}},ms)}
setInterval(()=>{if(mode!=="prog"||!playing)return;const s=slot();if(s.gap||s.rem==null||s.key!==curKey)return;const m=s.rem;
 const tag=m<=1?"1":m<=2?"2":m<=5?"5":m<=10?"10":"";
 if(!tag){const tp=primeTonight();if(tp&&s.p!==tp&&!isPrime(s.p)&&s.pct>=45&&s.pct<60&&annKey!==s.key+"|mid"&&m>12){annKey=s.key+"|mid";annShow(s,"Stasera su JH TV",12000,[0,tp[1],String(tp[2]||"")],tp[0]);return}
  if(annKey.startsWith(s.key+"|"))return;if(s.off>=20&&s.off<60&&m>12){annKey=s.key+"|start";annShow(s,"Più tardi su JH TV",9000)}return}
 const k=s.key+"|"+tag;if(annKey===k){if(tag==="1"){const a=document.querySelector("#tv .ann small");if(a)a.textContent="Tra "+Math.max(0,Math.round(m*60))+" secondi"}return}
 annKey=k;
 if(tag==="1")annShow(s,"Tra "+Math.round(m*60)+" secondi",0);
 else annShow(s,tag==="2"?"Tra poco":"A seguire",14000)},1000);

// ================= APP (PWA) =================
if("serviceWorker" in navigator){addEventListener("load",()=>{navigator.serviceWorker.register("sw.js").catch(()=>{})})}
const instB=document.getElementById("inst"),instP=document.getElementById("instpanel");let deferredInst=null;
const isStandalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInst=e;if(!isStandalone())instB.hidden=false});
addEventListener("appinstalled",()=>{instB.hidden=true;deferredInst=null;try{toast("JH TV è stata installata!")}catch(err){}});
const isAnd=/android/i.test(navigator.userAgent);if((isIOS||isAnd)&&!isStandalone())instB.hidden=false;
/* browser interni delle app social: da lì non si installa e Google non fa accedere (stesso elenco in js/jhtv-fb.js, inApp) */
const inAppN=(navigator.userAgent.match(/Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview|Snapchat|LinkedInApp/)||[""])[0].replace(/^FB.*/,"Facebook").replace(/musical_ly|BytedanceWebview/,"TikTok").replace("LinkedInApp","LinkedIn");
const INS={ios:["Tocca <b>Condividi</b>, il quadrato con la freccia in su. Se non lo vedi, tocca prima i tre puntini.","Scorri e scegli <b>Aggiungi alla schermata Home</b>.","Tocca <b>Aggiungi</b>. L’icona di JH TV è tra le tue app."],
 android:["Tocca il menu del browser, i tre puntini in alto a destra.","Scegli <b>Installa app</b> oppure <b>Aggiungi a schermata Home</b>.","Conferma con <b>Installa</b>. L’icona di JH TV è tra le tue app."],
 pc:["Apri <b>jhtv.eu</b> con Chrome o Edge.","Clicca l’icona di installazione a destra nella barra degli indirizzi.","Su Mac con Safari scegli <b>File</b>, poi <b>Aggiungi al Dock</b>."],
 tv:["Apri il browser della TV e vai su <b>jhtv.eu</b>.","Usa le frecce e il tasto OK del telecomando.","Salva la pagina nei preferiti o nella schermata iniziale della TV."]};
function instTab(k){document.querySelectorAll("[data-ins]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.ins===k));document.getElementById("inststeps").innerHTML=INS[k].map(x=>"<li><span>"+x+"</span></li>").join("");document.getElementById("instgo").hidden=!deferredInst||k!==(isAnd?"android":"pc")}
function instShow(){const a=document.getElementById("instapp"),c=document.getElementById("instchrome");a.hidden=!inAppN;if(inAppN)a.innerHTML="Hai aperto JH TV dentro <b>"+inAppN+"</b>, e da qui non si può installare. "+(isAnd?"Aprila in Chrome.":"Tocca i tre puntini e scegli <b>Apri nel browser</b>, oppure copia il link e incollalo in Safari.");
 c.hidden=!(inAppN&&isAnd);c.href="intent://"+location.host+"/#installa"+"#Intent;scheme=https;package=com.android.chrome;end";
 instTab(isIOS?"ios":isAnd?"android":document.documentElement.classList.contains("tvmode")?"tv":"pc");if(!instP.open)try{instP.showModal()}catch(e){instP.setAttribute("open","")}}
async function instPrompt(){const d=deferredInst;deferredInst=null;d.prompt();const c=await d.userChoice.catch(()=>null);if(c&&c.outcome==="accepted"){instB.hidden=true;if(instP.open)instP.close()}else if(instP.open)document.getElementById("instgo").hidden=true}
instB.addEventListener("click",()=>{if(deferredInst)instPrompt();else instShow()});
document.getElementById("instgo").addEventListener("click",instPrompt);
document.getElementById("instcopy").addEventListener("click",async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText("https://jhtv.eu/#installa");b.textContent="Link copiato"}catch(x){b.textContent="Il link è jhtv.eu"}});
instP.addEventListener("click",e=>{const b=e.target.closest("[data-ins]");if(b)instTab(b.dataset.ins);else if(e.target===instP||e.target.closest("#instclose"))instP.close()});
/* jhtv.eu/#installa: link da condividere, apre subito le istruzioni */
function instHash(){if(location.hash==="#installa"){history.replaceState(null,"","#home");instShow()}}setTimeout(instHash,0);addEventListener("hashchange",instHash);
/* benvenuto della prima visita */
document.getElementById("phwelx").addEventListener("click",()=>document.documentElement.classList.remove("nuovo"));
document.querySelector(".phweld").addEventListener("click",()=>setTimeout(()=>document.documentElement.classList.remove("nuovo"),400));
/* Proposta di installazione sul telefono: solo a chi torna (secondo giorno) o ha già guardato qualcosa; «Non ora» vale 30 giorni */
function instAsk(){try{if(isStandalone()||instP.open||document.querySelector(".instask")||!matchMedia("(max-width:760px)").matches||!(deferredInst||isIOS||inAppN))return;
 if(!["home","ondemand","profilo"].includes(curPage)||document.getElementById("odm").classList.contains("on"))return;
 if(Date.now()-(+localStorage.getItem("jh_inst_no")||0)<30*864e5)return;const g=new Date().toDateString(),D=JSON.parse(localStorage.getItem("jh_days")||"[]");if(!D.includes(g)){D.push(g);localStorage.setItem("jh_days",JSON.stringify(D.slice(-5)))}
 if(D.length<2&&!Object.keys(odProg()).length)return;
 const b=document.createElement("div");b.className="instask";b.setAttribute("role","region");b.setAttribute("aria-label","Installa JH TV");b.innerHTML='<img src="icon.png" alt="" width="48" height="48"><p><b>Tieni JH TV a portata di mano</b><span>Un\'icona sulla schermata Home: apri e guardi, a tutto schermo.</span></p><div><button type="button" data-in="1">Installa</button><button type="button" data-in="0">Non ora</button></div>';
 document.body.appendChild(b);b.addEventListener("click",e=>{const x=e.target.closest("[data-in]");if(!x)return;localStorage.setItem("jh_inst_no",Date.now());b.remove();if(x.dataset.in==="1")instB.click()})}catch(e){}}
setTimeout(instAsk,12000);addEventListener("hashchange",()=>{const b=document.querySelector(".instask");if(b)b.remove();setTimeout(instAsk,6000)});
const offbar=document.createElement("div");offbar.className="offbar";offbar.setAttribute("role","status");offbar.textContent="Sei offline: la diretta riparte quando torna la connessione";document.body.appendChild(offbar);
const netUpd=()=>offbar.classList.toggle("on",!navigator.onLine);addEventListener("online",()=>{netUpd();if(playing&&(mode!=="intro"||tv.querySelector(".svc.int")))svcShow("ripresa",()=>{mode="prog";prog()})});addEventListener("offline",()=>{netUpd();if(playing&&!tv.classList.contains("mini"))svcShow("torniamo",null,{off:1})});netUpd();
// --- Collegamento playlist dalla Regia (scheda "Impostazioni", cella B2) ---
async function loadSettings(){try{const r=await fetch("https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet=Impostazioni&headers=1&t="+Date.now());if(!r.ok)return;const t=await r.text();if(/^\s*</.test(t))return;
 const rows=parseCSV(t);let auto=false,explicitAuto=null,newList="";for(const row of rows){const k=String(row[0]||""),v=String(row[1]||"").trim();
  if(/playlist/i.test(k)&&!newList)newList=listId(v);if(/automatico/i.test(k))auto=/^s[iì]/i.test(v);if(/^palinsesto automatico\s*(?:\(|$)/i.test(k.trim()))explicitAuto=/^s[iì]/i.test(v);if(/modulo community/i.test(k)&&v){const p=parsePrefill(v,{nome:["NOME"],tipo:["TIPO"],msg:["MESSAGGIO"],ok:["ACCETTO"]});if(p&&p.nome&&p.msg){Object.assign(COMM,p);enableComm()}}
  if(/modulo candidature/i.test(k)&&v){const p=parsePrefill(v,{tipo:["TIPO"],nome:["NOME"],mail:["EMAIL","MAIL"],tel:["TELEFONO"],citta:["CITTA","CITTÀ"],area:["AREA"],link:["LINK"],msg:["MESSAGGIO"]});if(p&&p.nome){Object.assign(CAND,p);enableCand()}}
  if(/domanda della settimana/i.test(k))setQuestion(v);
  if(/^temi (magia|eroi) fino al/i.test(k))jhTemi.data(/magia/i.test(k)?"magia":"eroi",v);
  if(/^meteo/i.test(k)&&v){if(v!==WXC){WXC=v;try{localStorage.setItem("jh_wxc",v)}catch(e){}loadWeather()}}
  if(/logo animato/i.test(k)){const n=parseInt(v,10);BUGANI=/^(no|off|spent)/i.test(v)?0:(n>=0?n:10);try{localStorage.setItem("jh_buga",String(BUGANI))}catch(e){}}
  if(/logo di rete/i.test(k)){const w=!/standard|colori/i.test(v);document.documentElement.classList.toggle("bug-white",w);try{localStorage.setItem("jh_bugw",w?"1":"0")}catch(e){}}
  if(/autorizzati/i.test(k)){const oa=/^s[iì]/i.test(v);if(oa!==ONLYAUTH){ONLYAUTH=oa;LIBSIG="";AUTO_CACHE={};setTimeout(loadLib,0)}}}
 let changed=false;if(newList&&newList!==JH_LIST){JH_LIST=newList;AUTO_CACHE={};JH3=null;changed=true;try{localStorage.setItem("jh_list",newList)}catch(e){}}
 // Refresh the complete plan before switching playback, so cached selections can never point at the old playlist.
 if(auto!==AUTO){AUTO=auto;changed=true;if(AUTO&&!LIB)await loadLib()}
 // Le righe di istruzioni del foglio contengono la parola automatico e una cella vuota: non sono impostazioni.
 if(explicitAuto!==null&&explicitAuto!==AUTO_NEXT){AUTO_NEXT=explicitAuto;changed=true;if(AUTO_NEXT&&!LIB)await loadLib()}
 if(changed&&typeof refreshPal==="function")refreshPal()}catch(e){}}
try{const sv=localStorage.getItem("jh_list");if(sv)JH_LIST=sv}catch(e){}
loadSettings();setInterval(loadSettings,300000);loadLib();setInterval(loadLib,300000);
// ---- js/main/03-ondemand.js ----
// ================= ON DEMAND =================
const OD_CATS=[["","Tutti"],["originals","JH Originals"],["autori","Autori indipendenti"],["documentari e report","Documentari e report"],["film","Film"],["film fantasy","Film fantasy"],["ragazzi e giovani","Ragazzi e giovani"],["nerd","Nerd"],["fede","Fede"],["dirette","Dirette"],["tv","Dal palinsesto TV"],["natale","🎄 Natale"]];
let odCat="",odGenV="",odProV="",odSegnato="",odPl=null,odCur=null,odT=null,odWasLive=false;
const odCatOf=it=>it.src==="live"?"dirette":it.src==="tv"?"tv":it.tipo==="originals"?"originals":it.tipo==="autori"?"autori":it.tipo==="natale"?"natale":it.tipo==="pasqua"?"pasqua":({mattina:"documentari e report",pomeriggio:"film","prima serata":"film","seconda serata":"film"}[it.f]||it.f||"film");
const odLabel=c=>(OD_CATS.find(x=>x[0]===c)||[0,"JH TV"])[1].replace("🎄 ","");
const odProg=()=>{try{return JSON.parse(localStorage.getItem("jh_od")||"{}")}catch(e){return{}}};
const odSave=(id,t,d)=>{try{const p=odProg();if(id===odSegnato)return;if(d&&t/d>0.95)p[id]={t:Math.floor(d),d:Math.floor(d),at:Date.now()};/* finito: resta segnato come visto */else p[id]={t:Math.floor(t),d:Math.floor(d||0),at:Date.now()};localStorage.setItem("jh_od",JSON.stringify(p))}catch(e){}};
const odFmt=s=>{s=Math.round(s||0);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+" h "+String(m).padStart(2,"0"):m+" min"};
/* ===== Sincronizzazione TV ↔ On Demand: un solo catalogo con tutto quello che va in onda (Libreria + scheda Palinsesto + Dirette concluse), senza doppioni e nel rispetto dei diritti ===== */
let ODX=null,ODXSIG="",BLOCKVID=new Set();
const odNoOD=d=>/solo\s*(in\s*)?(tv|diretta|onda)|no\s*on\s*demand|niente\s*on\s*demand/i.test(String(d||""));
const odNorm=s=>String(s||"").toLowerCase().replace(/^🎄\s*(natale su jh tv · )?/,"").replace(/\b(replica|in replica|r)\b[:·-]?/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
function liveDone(x){const now=Date.now();const m=String(x.g||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
 if(m){const d=new Date(+m[3],+m[2]-1,+m[1]);return d.getTime()+x.t*60000+(x.dur||3600)*1000<now}
 for(let k=0;k<8;k++){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-k);if(dirDay(x.g,d)){const d0=new Date(d);d0.setHours(0,0,0,0);if(d0.getTime()+x.t*60000+(x.dur||3600)*1000<now)return true}}return false}
function odxBuild(force){if(!LIB)return ODX;const hr=new Date();const sig=[LIBSIG.length,LIBSIG.slice(-60),DIRSIG.length,RAW?RAW.length:0,RAW?JSON.stringify(RAW).length:0,hr.getDate(),hr.getHours(),ONLYAUTH,JHQuiz.available().map(e=>e.id).join(",")].join("|");if(!force&&sig===ODXSIG&&ODX)return ODX;ODXSIG=sig;
 const out=[],byVid=new Map(),byTitle=new Map();
 const add=(it)=>{if(!it.vid||byVid.has(it.vid)||BLOCKVID.has(it.vid))return;const k=odNorm(it.title);if(it.src&&byTitle.has(k))return;byVid.set(it.vid,it);if(!byTitle.has(k))byTitle.set(k,it);out.push(it)};
 for(const it of LIB)if(!odNoOD(it.dir))add(it);
 for(const e of JHQuiz.available())add({id:e.id,vid:e.id,title:"LA SFIDA · "+e.title,sub:"Quiz originale JHTV · Rispondi nei commenti entro "+new Date(e.cutoffAt).toLocaleString("it-IT",{timeZone:"Europe/Rome"})+". Soluzioni nella prossima puntata.",dur:e.duration,f:"intrattenimento",tipo:"originals",gen:"Quiz",dir:"propri",on:true,note:"",cr:"JH STUDIOS",pub:e.date.split("-").reverse().join("/"),cats:["Quiz"],src:"quiz",quiz:e});
 /* programmi della scheda Palinsesto che non sono in Libreria (serate speciali, puntate fisse) */
 if(RAW)RAW.slice(1).forEach(r=>{const vid=vidId(r[4]);const title=String(r[2]||"").trim();if(!vid||!title)return;const g=String(r[0]||"").trim(),t=toMin(r[1]);
   const m=g.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m&&t!=null&&new Date(+m[3],+m[2]-1,+m[1]).getTime()+t*60000>Date.now())return;
   const sub=String(r[3]||"").trim(),dur=toSec(r[6])||3600;const it={id:"p"+vid,vid,title,sub,dur,f:dur<3000?"documentari e report":"film",tipo:"normale",gen:"",dir:"",on:true,note:"",cr:"",pub:m?g:"",src:"tv"};
   try{it.cats=catParse("",it)}catch(e){it.cats=[]}it.gen=(it.cats||[]).join(" · ");add(it)});
 /* dirette concluse: restano da rivedere (colonna «On Demand» della scheda Dirette su NO per escluderle) */
 (DIRS||[]).forEach(x=>{if(x.od===false||!x.vid||!liveDone(x))return;const m=String(x.g||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
   add({id:"l"+x.vid,vid:x.vid,title:x.title,sub:x.sub||"Diretta di JH TV",dur:x.dur||3600,f:"dirette",tipo:"diretta",cats:["Live e dirette"],gen:"Live e dirette",dir:"",on:true,note:"",cr:"",pub:m?x.g:"",src:"live"})});
 ODX=out;return ODX}
const odItems=()=>odxBuild()||LIB||[];
const odFind=vid=>vid?odItems().find(x=>x.vid===vid)||null:null;
function odxRefresh(){const before=ODX?ODX.length+"|"+ODX.map(x=>x.vid).join().length:"";odxBuild(true);const after=ODX?ODX.length+"|"+ODX.map(x=>x.vid).join().length:"";
 if(before!==after){try{renderOD()}catch(e){}}}
setInterval(()=>{if(LIB)odxRefresh()},300000);
function odCard(it,p,lab){const pr=p[it.vid];const seen=odSeenIt(pr),pct=pr&&pr.d&&!seen?Math.min(100,pr.t/pr.d*100):0;
 return`<button class="odc" data-od="${esc(it.vid)}"><div class="th"><img loading="lazy" src="${it.quiz?esc(it.quiz.poster):"https://i.ytimg.com/vi/"+esc(it.vid)+"/hqdefault.jpg"}" alt="">${lab?`<span class="cat">${esc(lab)}</span>`:it.tipo==="adulti"?'<span class="cat vm">VM 14</span>':""}${seen?'<span class="vis">Visto</span>':""}<span class="du">${esc(phDur(it.dur))}</span>${pct?`<span class="pg"><i style="width:${pct}%"></i></span>`:""}</div><b>${esc(it.title.replace(/^🎄\s*/,""))}</b><small>${esc([(it.cats||[])[0]||odLabel(odCatOf(it)),phYear(it)].filter(Boolean).join(" · "))}</small></button>`}
const odCardP=(it,p)=>{const on=myList().includes(it.vid);return`<div class="phkw odcw">${odCard(it,p)}<button type="button" class="phx2 phpl" data-pa="my" data-v="${esc(it.vid)}" aria-pressed="${on}" aria-label="La mia lista: ${esc(phT(it.title))}">${on?"✓":"＋"}</button></div>`};
function odSeenIt(pr){return !!(pr&&pr.d&&pr.t>pr.d-120)}
let odShow=12,odKeyPrev="",odLast=[];
function odAiredRecent(){const out=[],seen=new Set();for(let k=0;k<3&&out.length<14;k++){let L=[];try{L=rpItems(k)}catch(e){}const d=new Date();d.setDate(d.getDate()-k);
  for(const p of L){if(p[5]<0||seen.has(p[3])||isSpot(p))continue;const it=odFind(p[3]);if(!it)continue;seen.add(p[3]);out.push({it,lab:(k===0?"Oggi":k===1?"Ieri":GGL[d.getDay()])+" · "+p[0]})}}return out.slice(0,14)}
function renderOD(){const box=document.getElementById("odlist");if(!LIB){return}try{odYearsFill()}catch(e){}
 const q=document.getElementById("odq").value.trim(),p=odProg(),mob=matchMedia("(max-width:760px)").matches;const kk=[odCat,odGenV,odProV,q].join("|");if(odKeyPrev!==kk){odKeyPrev=kk;odShow=mob?(q?6:12):24}const lim=odShow;
 const xm=isXmasDay(new Date()),all=odItems().filter(it=>q||xm||odCat==="natale"||odCatOf(it)!=="natale");
 const crOf=it=>wpCreator(it);
 const inSel=(it,no)=>(no==="c"||!odCat||odCatOf(it)===odCat)&&(no==="g"||!odGenV||(it.cats||[]).includes(odGenV))&&(no==="p"||!odProV||crOf(it)===odProV);
 /* la ricerca guarda in tutto il catalogo, senza il filtro di categoria */
 const S=q?odSearch(q,all):null;let L=S?S.L:all.filter(it=>inSel(it));
 const tot=L.length;try{L=odTools(L)}catch(e){}odLast=L;
 let html="";
 if(!q&&odProV){const n=L.length;const jh=/^jh /i.test(odProV);html+=`<div class="odcrh glass"><span class="wav${jh?" jh":""}" style="${jh?"":"background:"+avCol(odProV)}" aria-hidden="true">${jh?"":esc(((odProV.match(/[\p{L}\p{N}]/u)||["?"])[0]).toUpperCase())}</span><div><small>${/studios/i.test(odProV)?"Produzione JH STUDIOS":jh?"Selezione JH TV":"Creator / casa di produzione"}</small><b>${esc(odProV)}</b><span>${n} ${n===1?"contenuto":"contenuti"} su JH TV</span></div></div>`}
 if(L.length)html+=`<div class="odgrid">${L.slice(0,lim).map(it=>odCardP(it,p)).join("")}</div>${L.length>lim?`<button class="odmore" type="button" data-odmore="1">Mostra altri ${Math.min(mob?12:24,L.length-lim)} di ${L.length-lim} ›</button>`:""}`;
 else{const n={};all.forEach(it=>(it.cats||[]).forEach(c=>{n[c]=(n[c]||0)+1}));const G=Object.keys(n).sort((a,b)=>n[b]-n[a]).slice(0,6);
  html+=`<div class="odempty odbud"><img class="buddy" src="img/buddy/curioso.webp" width="204" height="300" alt=""><b>${tot?"Nessun titolo con questi filtri":q?"Non abbiamo «"+esc(q)+"»":"Qui non c'è ancora niente"}</b>${tot?`<span>Senza filtri ce ne sono ${tot}.</span><button type="button" class="phgo" data-pa="odreset">Togli i filtri</button>`:`<span>Prova con un genere, o chiedi il titolo alla redazione.</span><div class="sqchips">${G.map(g=>`<button type="button" data-pa="odgen" data-k="${esc(g)}">${esc(g)}</button>`).join("")}</div><a class="phinf" href="#community">Chiedi un titolo</a>`}</div>`}
 document.getElementById("ondemand").classList.toggle("odnone",!!q&&!tot);
 box.innerHTML=html;const mb=box.querySelector("[data-odmore]");if(mb)mb.onclick=()=>{const n=odShow;odShow+=mob?12:24;renderOD();const c=box.querySelectorAll(".odc")[n];if(c)c.focus({preventScroll:true})};
 /* ogni filtro mostra solo le scelte che, con gli altri filtri attivi, portano a qualcosa */
 const conta=(k,f)=>{const n={};all.filter(it=>inSel(it,k)).forEach(it=>f(it).forEach(c=>{n[c]=(n[c]||0)+1}));return n},nc=conta("c",it=>[odCatOf(it)]);
 document.getElementById("odchips").innerHTML=OD_CATS.filter(c=>!c[0]||nc[c[0]]||c[0]===odCat).map(c=>`<button role="tab" aria-selected="${c[0]===odCat}" class="${c[0]===odCat?"on":""}" data-odc="${c[0]}">${c[1].replace("🎄 ","")}</button>`).join("");{const c=document.getElementById("odchips"),b=c.querySelector(".on");if(b&&c.dataset.v!==odCat){c.dataset.v=odCat;c.scrollLeft=b.offsetLeft-c.offsetLeft-60}}
 const scelte=(id,val,n,L,tutti)=>{const el=document.getElementById(id),h=`<option value="">${tutti}</option>`+L.filter(c=>n[c]||c===val).map(c=>`<option value="${esc(c)}">${esc(c)} (${n[c]||0})</option>`).join("");if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}el.value=val};
 const ng=conta("g",it=>it.cats||[]),np=conta("p",it=>[crOf(it)]);scelte("odGen",odGenV,ng,CATS,"Tutti");scelte("odPro",odProV,np,Object.keys(np).concat(odProV&&!np[odProV]?[odProV]:[]).sort((a,b)=>a.localeCompare(b,"it")),"Tutte");
 const st=document.getElementById("odstat"),n=L.length;st.textContent=q?(S.fuzzy&&n?"Nessun titolo esatto per «"+q+"». Forse cercavi:":n?(n===1?"1 titolo":n+" titoli")+" per «"+q+"»":""):n===1?"1 titolo":n+" titoli";odActUpd()}
document.getElementById("odq").addEventListener("input",renderOD);
document.getElementById("odchips").addEventListener("click",e=>{const b=e.target.closest("[data-odc]");if(b){odCat=b.dataset.odc;renderOD()}});
document.getElementById("odGen").addEventListener("change",e=>odFSet("g",e.target.value));document.getElementById("odPro").addEventListener("change",e=>odFSet("p",e.target.value));
document.getElementById("odlist").addEventListener("click",e=>{const b=e.target.closest("[data-od]");if(b)odOpen(b.dataset.od)});

/* ===== Player JH TV per l'On Demand: comandi nostri sotto il video (il video resta nel player ufficiale di YouTube) ===== */
function ytAdapter(p){return{yt:true,play:()=>p.playVideo(),pause:()=>p.pauseVideo(),playing:()=>{const s=p.getPlayerState();return s===1||s===3},cur:()=>p.getCurrentTime()||0,dur:()=>p.getDuration()||0,seek:t=>p.seekTo(t,true),
 buf:()=>{try{return p.getVideoLoadedFraction()||0}catch(e){return 0}},muted:()=>p.isMuted(),mute:()=>p.mute(),unmute:()=>p.unMute(),vol:v=>v==null?p.getVolume():p.setVolume(v),rate:r=>r==null?p.getPlaybackRate():p.setPlaybackRate(r),
 cc:on=>{try{if(on){p.loadModule("captions");p.setOption("captions","track",{languageCode:"it"})}else p.unloadModule("captions")}catch(e){}}}}
function videoAdapter(v){return{yt:false,play:()=>v.play().catch(()=>{}),pause:()=>v.pause(),playing:()=>!v.paused&&!v.ended,cur:()=>v.currentTime||0,dur:()=>v.duration||0,seek:t=>{v.currentTime=t},
 buf:()=>{try{return v.buffered.length?v.buffered.end(v.buffered.length-1)/(v.duration||1):0}catch(e){return 0}},muted:()=>v.muted,mute:()=>{v.muted=true},unmute:()=>{v.muted=false},vol:x=>x==null?Math.round(v.volume*100):(v.volume=x/100),rate:r=>r==null?v.playbackRate:(v.playbackRate=r),cc:()=>{},_el:v}}
const odUI=(()=>{const $=id=>document.getElementById(id);let A=null,T=null,drag=false,nextT=null,ccOn=false,nextGo=null,autoN=0;/* dopo 3 video partiti da soli chiediamo «Ci sei ancora?» */["pointerdown","keydown"].forEach(e=>document.addEventListener(e,()=>{autoN=0},true));const RATES=[1,1.25,1.5,2,0.75];
 const tf=s=>{s=Math.max(0,Math.floor(s||0));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+":"+String(m).padStart(2,"0"):m)+":"+String(x).padStart(2,"0")};
 function paint(){if(!A)return;let c=0,d=0;try{c=A.cur();d=A.dur()}catch(e){}const p=d?Math.min(100,c/d*100):0;if(!drag){$("odpl").style.width=p+"%";$("odkn").style.left=p+"%";$("odtr").setAttribute("aria-valuenow",Math.round(p));$("odcur").textContent=tf(c)}
  $("oddur").textContent=tf(d);try{$("odbf").style.width=Math.min(100,A.buf()*100)+"%"}catch(e){}
  const pl=(()=>{try{return A.playing()}catch(e){return false}})();ico("odpp",pl?"pause":"play");$("odpp").setAttribute("aria-label",pl?"Pausa":"Riproduci");fine(c,d);
  let mu=false;try{mu=A.muted()}catch(e){}ico("odmu",mu?"mute":"vol");$("odmu").setAttribute("aria-label",mu?"Attiva audio":"Disattiva audio")}
 const ico=(id,n)=>{const u=$(id).querySelector("use");if(u.getAttribute("href")!=="#i-"+n)u.setAttribute("href","#i-"+n)};
 /* a che ora finisce, se continui da qui: tiene conto di pausa e velocità */
 function fine(c,d){const e=$("wfine");let r=1;try{r=A.rate()||1}catch(x){}const m=d>600&&d-c>60?"Finisce alle "+hhmm(Math.floor(((Date.now()+(d-c)*1000/r)-new Date().setHours(0,0,0,0))/60000)%1440):"";if(e.textContent!==m)e.textContent=m}
 function nextBtn(){const b=document.querySelector("#oeps:not([hidden]) button.on");const n=b&&b.nextElementSibling;$("odnext").hidden=!n;return n}
 function attach(a){A=a;clearInterval(T);T=setInterval(paint,250);$("odcc").hidden=!a.yt;ccOn=!!(A11Y&&A11Y.cc);$("odcc").setAttribute("aria-pressed",ccOn);try{$("odvl").value=a.vol()}catch(e){}$("odrt").textContent="1×";
  if(!a.yt&&a._el){a._el.addEventListener("ended",()=>state(0));a._el.addEventListener("waiting",()=>state(3));a._el.addEventListener("playing",()=>state(1))}setTimeout(nextBtn,100);paint()}
 function reset(){clearTimeout(nextT);$("odst").textContent="";$("odst").className="odst";$("odpl").style.width="0";$("odkn").style.left="0";$("odbf").style.width="0";$("odcur").textContent="0:00";$("oddur").textContent="0:00"}
 function detach(){clearInterval(T);clearTimeout(nextT);A=null}
 function state(s){const st=$("odst");if(s===3){st.textContent="Caricamento…";st.className="odst wait"}else if(s===1){st.textContent="";st.className="odst"}
  else if(s===0){clearTimeout(nextT);const n=nextBtn(),x=n?null:wpNext();if(!n&&!x){st.textContent="Fine";st.className="odst"}else{
   const go=()=>{n?n.click():wpGo(x.vid)},lab=n?"Prossimo episodio":"Prossimo: «"+esc(oaClean(x.title))+"»";st.className="odst nx";let k=10;
   const ask=autoN>=3||wpLS("jh_next",1)===0;st.innerHTML=(autoN>=3?"Ci sei ancora? ":"")+lab+(ask?"":' <span aria-hidden="true">tra <b id="odnk"></b> s</span>')+' <button type="button" id="odnx1">Guarda ora</button>'+(ask?"":'<button type="button" id="odnx2">Annulla</button>');
   /* il conto cambia solo il numero: i pulsanti restano fermi sotto il dito e per chi usa la tastiera */
   const tick=()=>{if(ask)return;const b=$("odnk");if(!b)return;b.textContent=k;if(k--<=0){autoN++;go();return}nextT=setTimeout(tick,1000)};
   nextGo=go;tick();try{st.scrollIntoView({block:"nearest"})}catch(e){}}}paint()}
 function error(code,vid){const st=$("odst");st.className="odst err";st.innerHTML=(code===101||code===150?"Questo video si può vedere solo su YouTube":"Video non disponibile")+' · <a href="https://www.youtube.com/watch?v='+encodeURIComponent(vid)+'" target="_blank" rel="noopener">Apri su YouTube ↗</a>'}
 const act={pp:()=>{if(!A)return;A.playing()?A.pause():A.play();setTimeout(paint,80)},sk:n=>{if(!A)return;const d=A.dur();A.seek(Math.max(0,Math.min(d?d-1:1e9,A.cur()+n)));setTimeout(paint,80)},
  mu:()=>{if(!A)return;A.muted()?A.unmute():A.mute();setTimeout(paint,80)},fs:()=>{const b=document.querySelector("#odm .odbox");if(!b.requestFullscreen&&!b.webkitRequestFullscreen){toast("Ruota il telefono: il video riempie lo schermo");return}try{document.fullscreenElement?document.exitFullscreen():(b.requestFullscreen||b.webkitRequestFullscreen).call(b)}catch(e){}},
  cc:()=>{if(!A||!A.yt)return;ccOn=!ccOn;A.cc(ccOn);$("odcc").setAttribute("aria-pressed",ccOn)},rt:()=>{if(!A)return;const i=(RATES.indexOf(A.rate())+1)%RATES.length;A.rate(RATES[i]);$("odrt").textContent=String(RATES[i]).replace(".",",")+"×"}};
 $("odpp").onclick=act.pp;$("odmu").onclick=act.mu;$("odfs").onclick=act.fs;$("odcc").onclick=act.cc;$("odrt").onclick=act.rt;$("odnext").onclick=()=>{const n=nextBtn();n&&n.click()};
 document.querySelectorAll("[data-odsk]").forEach(b=>b.onclick=()=>act.sk(+b.dataset.odsk));
 $("odvl").oninput=e=>{if(!A)return;const v=+e.target.value;A.vol(v);if(v>0&&A.muted())A.unmute();if(v===0)A.mute();paint()};
 $("odst").addEventListener("click",e=>{if(e.target.id==="odnx1"){clearTimeout(nextT);nextGo&&nextGo();return}if(e.target.id==="odnx2"){clearTimeout(nextT);$("odst").textContent="";}});
 const tr=$("odtr");const pos=e=>{const R=tr.getBoundingClientRect();const x=(e.touches?e.touches[0].clientX:e.clientX);return Math.max(0,Math.min(1,(x-R.left)/R.width))};
 const show=f=>{if(!A)return;const d=A.dur();$("odtip").textContent=tf(f*d);$("odtip").style.left=f*100+"%"};
 tr.addEventListener("pointermove",e=>{show(pos(e));tr.classList.add("hov")});tr.addEventListener("pointerleave",()=>tr.classList.remove("hov"));
 tr.addEventListener("pointerdown",e=>{if(!A)return;drag=true;tr.setPointerCapture&&tr.setPointerCapture(e.pointerId);const f=pos(e);$("odpl").style.width=f*100+"%";$("odkn").style.left=f*100+"%";show(f)});
 tr.addEventListener("pointermove",e=>{if(!drag)return;const f=pos(e);$("odpl").style.width=f*100+"%";$("odkn").style.left=f*100+"%";$("odcur").textContent=tf(f*A.dur())});
 tr.addEventListener("pointerup",e=>{if(!drag||!A)return;drag=false;A.seek(pos(e)*A.dur());setTimeout(paint,120)});
 tr.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"){e.preventDefault();act.sk(-10)}if(e.key==="ArrowRight"){e.preventDefault();act.sk(10)}});
 document.addEventListener("keydown",e=>{if(!document.getElementById("odm").classList.contains("on")||!A)return;if(/input|textarea|select/i.test((e.target.tagName||""))&&e.target.id!=="odvl")return;
  const k=e.key.toLowerCase();if(k===" "||k==="k"){if(e.target.tagName==="BUTTON")return;e.preventDefault();act.pp()}else if(k==="j"){act.sk(-10)}else if(k==="l"){act.sk(10)}else if(k==="m"){act.mu()}else if(k==="f"){act.fs()}else if(k==="c"){act.cc()}});
 return{attach,detach,reset,state,error}})();
function odOpen(vid,fb){document.getElementById("oeps").hidden=true;const it=odFind(vid)||(fb?Object.assign({vid},fb):null);if(!it)return;odCur=it;try{const o=document.getElementById("odadd");const x=myList().includes(vid);o.hidden=!LIB||!LIB.some(z=>z.vid===vid);o.setAttribute("aria-pressed",x);o.textContent=x?"✓ Nella lista":"＋ La mia lista"}catch(e){}
 odWasLive=playing&&(mode==="prog"||mode==="intro");try{if(player&&player.pauseVideo)player.pauseVideo()}catch(e){}tv.querySelectorAll("video").forEach(v=>{try{v.pause()}catch(e){}});
 document.getElementById("odt").textContent=String(it.title).replace(/^🎄\s*(Natale su JH TV · )?/,"");document.getElementById("ods").textContent=it.sub||"";
 document.getElementById("odyt").hidden=!!it.quiz;document.getElementById("odyt").href=it.quiz?"#ondemand":"https://www.youtube.com/watch?v="+vid;
 const m=document.getElementById("odm");m.classList.add("on");document.body.style.overflow="hidden";
 // Il focus iniziale non deve sottrarre quello già scelto dall'utente, né riaprire un dialogo chiuso/sostituito.
 const focusClose=()=>{if(m.classList.contains("on")&&odCur===it&&!m.contains(document.activeElement))document.getElementById("odx").focus()};
 const pr0=odProg()[vid],start=odSeenIt(pr0)?0:(pr0||{}).t||0;odSegnato="";(document.getElementById("odp")?document.getElementById("odp").outerHTML='<div id="odp"></div>':document.querySelector("#odm .odv").innerHTML='<div id="odp"></div>');
 if(it.quiz){const ep=it.quiz;const v=document.createElement("video");v.id="odp";v.src=ep.url;v.playsInline=true;v.preload="metadata";v.style.cssText="width:100%;height:100%;object-fit:contain;";document.getElementById("odp").replaceWith(v);odUI.reset();odUI.attach(videoAdapter(v));v.addEventListener("loadedmetadata",()=>{if(Math.abs(v.duration-ep.duration)>3){v.pause();odUI.state(3);return}try{v.currentTime=Math.max(0,Math.min(v.duration-1,start-3))}catch(e){}v.play().catch(()=>{})},{once:true});clearInterval(odT);odT=setInterval(()=>{if(v.currentTime>5)odSave(vid,v.currentTime,v.duration)},5000);setTimeout(focusClose,300);return}
 const mk=()=>{odUI.reset();odPl=new YT.Player("odp",{host:"https://www.youtube-nocookie.com",videoId:vid,playerVars:{autoplay:1,controls:0,disablekb:1,fs:0,iv_load_policy:3,rel:0,playsinline:1,modestbranding:1,cc_load_policy:A11Y.cc?1:0,cc_lang_pref:"it",hl:"it",start:Math.max(0,start-3)},
  events:{onReady:e=>{odUI.attach(ytAdapter(e.target));try{e.target.playVideo()}catch(err){}},onStateChange:e=>odUI.state(e.data),onError:e=>odUI.error(e.data,vid)}});
  clearInterval(odT);odT=setInterval(()=>{try{if(odPl&&odPl.getCurrentTime){const t=odPl.getCurrentTime(),d=odPl.getDuration();if(t>5)odSave(vid,t,d)}}catch(err){}},5000)};
 if(window.YT&&YT.Player)mk();else{try{ytApi()}catch(e){}const iv=setInterval(()=>{if(window.YT&&YT.Player){clearInterval(iv);mk()}},300)}
 setTimeout(focusClose,300)}
function odClose(){clearInterval(odT);odUI.detach();try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}try{const v=document.getElementById("odp");if(v&&v.tagName==="VIDEO"){v.pause();v.outerHTML='<div id="odp"></div>'}}catch(e){}try{if(odPl&&odCur){const t=odPl.getCurrentTime(),d=odPl.getDuration();if(t>5)odSave(odCur.vid,t,d)}odPl&&odPl.destroy()}catch(e){}odPl=null;
 document.getElementById("odm").classList.remove("on");document.body.style.overflow="";renderOD();if(odWasLive){if(mode==="intro"){const v=tv.querySelector("video.intro");if(v)v.play().catch(()=>{})}else goLive()}}
document.getElementById("odx").addEventListener("click",()=>odClose());
document.getElementById("odm").addEventListener("click",e=>{if(e.target.id==="odm"&&!e.target.classList.contains("watch"))odClose()});
document.addEventListener("keydown",e=>{if((e.key==="Escape"||e.keyCode===10009||e.keyCode===461)&&document.getElementById("odm").classList.contains("on")){e.preventDefault();odClose()}});
setInterval(()=>{if(LIB&&!document.getElementById("odlist").querySelector(".odgrid")&&!document.getElementById("odq").value)renderOD()},1500);

/* ===== Pagina dedicata di ogni video On Demand (#guarda/ID): visualizzazioni, Mi piace, commenti, condivisione, preferiti, correlati ===== */
const WP={vid:"",it:null,pushed:false,viewed:false,want:"",relBy:"",cats:null};
const WNS="https://abacus.jasoncameron.dev",WNSP="jhtv-eu";
const wpNum=n=>{try{return new Intl.NumberFormat("it-IT",{notation:n>=10000?"compact":"standard",maximumFractionDigits:1}).format(n)}catch(e){return String(n)}};
async function wpCount(op,k){try{const ac=new AbortController();const t=setTimeout(()=>ac.abort(),5000);const r=await fetch(WNS+"/"+op+"/"+WNSP+"/"+k,{signal:ac.signal,cache:"no-store"});clearTimeout(t);if(r.status===404)return 0;if(!r.ok)return null;const j=await r.json();return typeof j.value==="number"?j.value:null}catch(e){return null}}
const wpLS=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||"")??d}catch(e){return d}};
const wpSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function wpCreator(it){if(it.cr)return it.cr;const s=String(it.sub||"");const m=s.match(/(?:^|·)\s*(?:dal canale|da)\s+([^·]+?)\s*$/i);if(m)return m[1].replace(/\s*\(@[\w.-]+\)$/,"").trim();
 if(it.tipo==="originals")return"JH STUDIOS";const c=s.match(/·\s*di e con\s+([^·]+)$/i);if(c)return c[1].trim();return"JH TV"}
function wpDate(it){const m=String(it.pub||"").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m)return new Date(+m[3],+m[2]-1,+m[1],12);const g=String(it.pub||"").match(/Date\((\d+),(\d+),(\d+)/);if(g)return new Date(+g[1],+g[2],+g[3],12);return null}
function wpAgo(d){const days=Math.floor((Date.now()-d)/864e5);if(days<1)return"oggi";if(days<2)return"ieri";if(days<7)return days+" giorni fa";if(days<30){const w=Math.floor(days/7);return w===1?"1 settimana fa":w+" settimane fa"}if(days<365){const m=Math.floor(days/30);return m===1?"1 mese fa":m+" mesi fa"}const y=Math.floor(days/365);return y===1?"1 anno fa":y+" anni fa"}
const wpCats=it=>(it.cats&&it.cats.length?it.cats:[]).filter(Boolean);
/* il prossimo passaggio su uno qualsiasi dei canali; la ripresa dopo un TG non è un passaggio nuovo */
function wpNextAir(vid){const now=Date.now();let b=null;for(const r of esIndex())if(r.p[3]===vid&&!tgOffset(r.p)&&r.atE>now&&(!b||r.at<b.at))b=r;return b&&{at:b.at,live:b.at<=now,dd:b.dd,ch:b.ch}}
function wpRelated(it){const cr=wpCreator(it).toLowerCase(),c0=wpCats(it),p=odProg();const xmas=isXmasDay(new Date());
 const pool=odItems().filter(x=>x.on&&x.vid&&x.vid!==it.vid&&!(odCatOf(x)==="natale"&&!xmas));
 if(WP.relBy==="creator")return pool.filter(x=>wpCreator(x).toLowerCase()===cr);
 if(WP.relBy&&WP.relBy!=="@brevi")return pool.filter(x=>wpCats(x).includes(WP.relBy));
 const h=s=>{let n=0;for(const ch of s+it.vid)n=(n*31+ch.charCodeAt(0))%997;return n/997};
 return pool.filter(x=>WP.relBy!=="@brevi"||x.dur>0&&x.dur<=3600).map(x=>{const cx=wpCats(x);let sc=cx.filter(c=>c0.includes(c)).length*3+(cx[0]&&cx[0]===c0[0]?2:0)+(wpCreator(x).toLowerCase()===cr&&cr!=="jh tv"?4:0)+(x.f===it.f?1:0)+(x.tipo==="originals"?.8:0)+h(x.vid)*1.5;if(p[x.vid])sc-=1.5;return[sc,x]})
  .sort((a,b)=>b[0]-a[0]).slice(0,14).map(a=>a[1])}
/* il video che parte dopo: il primo consigliato non ancora visto */
function wpNext(){if(!WP.it)return null;const p=odProg(),L=wpRelated(WP.it);return L.find(x=>!p[x.vid]&&x.tipo!=="adulti")||null}
function wpRenderRel(){const it=WP.it;if(!it)return;const L=wpRelated(it),p=odProg();
 document.getElementById("wrelt").textContent=WP.relBy==="creator"?"Altri video di "+wpCreator(it):WP.relBy==="@brevi"?"Meno di un'ora":WP.relBy?"Categoria: "+WP.relBy:"Guarda anche";
 document.getElementById("wrelc").innerHTML=[["","Simili"],document.getElementById("wcr").disabled?0:["creator","Stesso canale"],["@brevi","Meno di un'ora"]].filter(Boolean).map(([k,t])=>`<button type="button" data-wby="${k}" aria-pressed="${k===WP.relBy}">${t}</button>`).join("");
 document.querySelectorAll("#wcats [data-wcat]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.wcat===WP.relBy));
 const nx=WP.relBy||document.querySelector("#oeps:not([hidden]) button.on + button")?null:wpNext();if(nx)L.sort((a,b)=>(b.vid===nx.vid)-(a.vid===nx.vid));document.getElementById("wmore").hidden=L.length<=6;document.getElementById("wrel").classList.remove("all");
 document.getElementById("wrel").innerHTML=L.length?L.map(x=>{const pr=p[x.vid];const vis=odSeenIt(pr),pct=pr&&pr.d&&!vis?Math.min(100,pr.t/pr.d*100):0;const c=wpCats(x)[0]||odLabel(odCatOf(x));
  return`<button type="button" class="wri" data-wgo="${esc(x.vid)}"><span class="th"><img loading="lazy" src="${x.quiz?esc(x.quiz.poster):"https://i.ytimg.com/vi/"+esc(x.vid)+"/mqdefault.jpg"}" alt=""><em>${esc(odFmt(x.dur))}</em>${vis?'<span class="vis">Visto</span>':""}${pct?`<span class="pg"><i style="width:${pct}%"></i></span>`:""}</span><span class="tx"><b>${esc(String(x.title).replace(/^🎄\s*/,""))}</b><small>${esc(wpCreator(x))}</small><i${nx&&x.vid===nx.vid?' class="nx"':""}>${esc(nx&&x.vid===nx.vid?"Il prossimo":x.tipo==="originals"?"JH Originals":c)}</i></span></button>`}).join(""):'<p class="wcempty">Nessun altro contenuto, per ora.</p>'}
async function wpStats(){const v=WP.vid;const [vw,lk,ul]=await Promise.all([wpCount("get","v-"+v),wpCount("get","l-"+v),wpCount("get","u-"+v)]);if(v!==WP.vid)return;
 WP.views=vw;WP.likes=lk==null?null:Math.max(0,lk-(ul||0));wpPaintStats()}
function wpPaintStats(){const liked=wpLS("jh_likes",[]).includes(WP.vid);const b=document.getElementById("wlike");b.setAttribute("aria-pressed",liked);b.setAttribute("aria-label",(liked?"Ti piace":"Mi piace")+(WP.likes!=null?" · "+WP.likes:""));
 document.getElementById("wlk").textContent=WP.likes?wpNum(WP.likes):"Mi piace";
 const vv=document.getElementById("wviews");vv.hidden=!WP.views;vv.textContent=WP.views==null?"":wpNum(WP.views)+(WP.views===1?" visualizzazione":" visualizzazioni")}
function wpSeenPaint(){const on=odSeenIt(odProg()[WP.vid]),b=document.getElementById("wseen");b.setAttribute("aria-pressed",on);b.setAttribute("aria-label",on?"Già visto: togli il segno":"Segna come già visto");document.getElementById("wseent").textContent=on?"Già visto":"Visto"}
function wpFavPaint(){const on=myList().includes(WP.vid);const b=document.getElementById("wfav");b.setAttribute("aria-pressed",on);document.getElementById("wfavi").setAttribute("href",on?"#i-check":"#i-plus");document.getElementById("wfavt").textContent=on?"Nella lista":"La mia lista"}
function wpLastAir(vid){for(let k=0;k<7;k++){let L=[];try{L=rpItems(k)}catch(e){}const p=L.find(q=>q[3]===vid&&q[5]>=0);if(p){const d=new Date();d.setDate(d.getDate()-k);return(k===0?"oggi":k===1?"ieri":GGL[d.getDay()].toLowerCase()+" "+d.getDate())+" alle "+p[0]}}return""}
function wpAir(){const box=document.getElementById("wair");let a=null,last="";try{a=wpNextAir(WP.vid)}catch(e){}try{last=wpLastAir(WP.vid)}catch(e){}
 const src=WP.it&&WP.it.src==="live"?"🔴 Replica della diretta · ":"";if(!a){if(last||src){box.hidden=false;box.textContent=src+(last?"Andato in onda su JH TV "+last:"Sempre disponibile on demand")}else box.hidden=true;return}box.hidden=false;const d=new Date(a.at);
 box.innerHTML=(last&&!a.live?"Andato in onda "+esc(last)+" · ":"")+(a.live?`In onda adesso su ${esc(CHS[a.ch].name)} <button type="button" data-wlive="${a.ch}">Guarda la diretta</button>`:(last?"prossimo passaggio: ":"Prossimo passaggio in TV: ")+(a.dd===0?"oggi":a.dd===1?"domani":GGL[d.getDay()].toLowerCase()+" "+d.getDate())+" alle "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")+" su "+esc(CHS[a.ch].name));
 if(!a.live){const on=remHas(WP.vid,a.at);box.insertAdjacentHTML("beforeend",`<button type="button" data-wrem="${a.at}" data-ch="${a.ch}" aria-pressed="${on}">${oaSvg(on?"bellon":"bell")}${on?"Avviso attivo":"Ricordamelo"}</button>`)}}
function wpRender(){const it=WP.it;if(!it)return;const cr=wpCreator(it),n=odItems().filter(x=>x.on&&wpCreator(x)===cr).length;
 document.getElementById("wsoc").href="./social.html?film="+encodeURIComponent(it.vid)+"&t="+encodeURIComponent(phT(it.title));document.getElementById("wsoc").hidden=!!it.quiz;document.getElementById("ods").textContent="";document.getElementById("wfine").textContent="";
 document.getElementById("odt").textContent=document.getElementById("wt").textContent=String(it.title).replace(/^🎄\s*(Natale su JH TV · )?/,"");
 document.getElementById("odm").style.setProperty("--wbg",risp()?"none":it.quiz?`url(${it.quiz.poster})`:`url(https://i.ytimg.com/vi/${it.vid}/mqdefault.jpg)`);wpSeenPaint();
 const av=document.getElementById("wav");if(/^jh /i.test(cr)){av.className="wav jh";av.textContent=""}else{av.className="wav";av.style.background=avCol(cr);av.textContent=((cr.match(/[\p{L}\p{N}]/u)||["?"])[0]).toUpperCase()}
 document.getElementById("wcr").textContent=cr;document.getElementById("wcr").disabled=n<2;document.getElementById("wcr").title=n<2?"":"Altri video di "+cr;
 document.getElementById("wcrs").textContent=(/^jh /i.test(cr)?(it.tipo==="originals"?"Produzione JH STUDIOS":"Selezione JH TV"):it.tipo==="originals"?"JH Originals · creator indipendente":"Creator / casa di produzione")+" · "+n+(n===1?" video":" video")+" su JH TV";
 const d=wpDate(it);document.getElementById("wdate").textContent=d?"Pubblicato "+wpAgo(d):"";document.getElementById("wdate").title=d?d.getDate()+" "+MM[d.getMonth()]+" "+d.getFullYear():"";
 document.getElementById("wdur").textContent=[wpCats(it)[0],phYear(it),odFmt(it.dur),it.tipo==="adulti"?"VM 14":""].filter(Boolean).join(" · ");
 const cs=wpCats(it);document.getElementById("wcats").innerHTML=(it.tipo==="originals"?'<button type="button" data-wcat="" aria-pressed="false" data-orig="1">JH Originals</button>':"")+cs.map(c=>`<button type="button" data-wcat="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join("");
 /* trama se c'è, altrimenti il sottotitolo senza «da …»: il creator è già scritto sopra */const tx=it.plot||String(it.sub||"").replace(/(^|\s*·)\s*(dal canale|da)\s+[^·]+$/i,"");document.getElementById("wsub").textContent=tx;document.getElementById("wsub").hidden=!tx;const ca=document.getElementById("wcast");ca.hidden=!it.cast;ca.textContent=it.cast?"Con "+it.cast:"";
 WP.views=WP.likes=undefined;document.getElementById("wviews").hidden=true;document.getElementById("wlk").textContent="Mi piace";
 const rs=document.getElementById("wres"),pr=odProg()[it.vid];if(pr&&pr.t>10&&pr.d&&pr.t<pr.d-10){rs.hidden=false;rs.innerHTML=oaSvg("restart")+"Dall'inizio"}else rs.hidden=true;
 document.getElementById("wshr").hidden=true;wpFavPaint();giPaint();document.getElementById("wair").hidden=true;setTimeout(()=>{if(WP.it===it)wpAir()},0);wpRenderRel();wpComments();wpStats();
 document.title=document.getElementById("wt").textContent+" · JH TV On Demand"}
const wpUrl=v=>/^qz_\d{8}$/.test(v)?"https://jhtv.eu/#guarda/"+v:"https://jhtv.eu/guarda/"+v+".html"; /* pagina con copertina e titolo (tools/pagine-titoli.mjs); se non c'è ancora, 404.html porta al video */
function wpEnter(vid,pushed){const m=document.getElementById("odm");if(!m.classList.contains("on")||!odCur||odCur.vid!==vid)return false;
 if(WP.vid!==vid){document.getElementById("wctx").value="";document.getElementById("wctx").style.height="";document.getElementById("wcnote").textContent="Ogni commento viene letto dalla redazione prima di essere pubblicato.";document.getElementById("wcnote").className=""}
 WP.vid=vid;WP.it=odCur;WP.viewed=false;WP.relBy="";m.classList.add("watch");m.scrollTop=0;
 document.getElementById("wpg").hidden=false;document.getElementById("wrelbox").hidden=false;
 const h="#guarda/"+vid;if(location.hash!==h){if(/^#guarda\//.test(location.hash))history.replaceState(null,"",h);else{history.pushState(null,"",h);WP.pushed=true}}
 wpRender();return true}
const _odOpenBase=odOpen,_odCloseBase=odClose;
odOpen=function(vid,fb){_odOpenBase(vid,fb);const it=odFind(vid);if(it)wpEnter(vid);else{document.getElementById("odm").classList.remove("watch");document.getElementById("wpg").hidden=true;document.getElementById("wrelbox").hidden=true}};
odClose=function(keep){const was=document.getElementById("odm").classList.contains("watch");_odCloseBase();const m=document.getElementById("odm");m.classList.remove("watch");document.getElementById("wpg").hidden=true;document.getElementById("wrelbox").hidden=true;
 WP.vid="";WP.it=null;if(keep||!was)return;
 if(/^#guarda\//.test(location.hash)){if(WP.pushed){WP.pushed=false;history.back()}else{history.replaceState(null,"","#ondemand");try{route()}catch(e){}}}};
document.getElementById("wres").addEventListener("click",e=>{try{const v=document.getElementById("odp");if(v?.tagName==="VIDEO"){v.currentTime=0;v.play().catch(()=>{})}else{odPl.seekTo(0,true);odPl.playVideo()}}catch(x){}e.currentTarget.hidden=true;toast("Riparte dall'inizio")});
document.getElementById("wmore").addEventListener("click",e=>{document.getElementById("wrel").classList.add("all");e.currentTarget.hidden=true;const n=document.querySelectorAll("#wrel .wri")[6];if(n)n.focus({preventScroll:true})});
{const a=document.getElementById("wauto");a.checked=wpLS("jh_next",1)!==0;a.addEventListener("change",()=>{wpSet("jh_next",a.checked?1:0);toast(a.checked?"A fine video parte il prossimo":"A fine video scegli tu cosa guardare")})}
/* un episodio si apre sempre con gli altri episodi, anche da un link */
function wpApri(vid){try{phSeries()}catch(e){}const S=typeof SERIES!=="undefined"&&Object.keys(SERIES).find(k=>SERIES[k].eps.some(e=>e.vid===vid));if(S)odOpenSeries(S,vid);else odOpen(vid)}
function wpGo(vid){odClose(1);setTimeout(()=>wpApri(vid),60)}
function wpWant(vid){WP.want=vid;const go=()=>{if(WP.want!==vid)return;if(!LIB||/^qz_\d{8}$/.test(vid)&&!JHQuiz.byId(vid)){if(/^qz_\d{8}$/.test(vid)&&!JHQuiz.byId(vid)){const t=Date.now();if(!WP.qwait)WP.qwait=t;if(t-WP.qwait>12000){WP.qwait=0;WP.want="";toast("Puntata non disponibile");return}}setTimeout(go,400);return}WP.qwait=0;WP.want="";if(WP.vid===vid)return;if(!odFind(vid)){toast("Questo video non è più nel catalogo");history.replaceState(null,"","#ondemand");return}
  const pushedBefore=WP.pushed;if(document.getElementById("odm").classList.contains("on"))odClose(1);setTimeout(()=>{wpApri(vid);WP.pushed=pushedBefore},60)};go()}
window.addEventListener("hashchange",()=>{if(/^#guarda\//.test(location.hash))return;
 if(document.getElementById("odm").classList.contains("watch")){WP.pushed=false;odClose(1)}});
/* visualizzazione: conta una volta ogni 12 ore per dispositivo, dopo 10 secondi di visione */
setInterval(()=>{if(!WP.vid||WP.viewed||!odPl||!odPl.getCurrentTime)return;let t=0;try{t=odPl.getCurrentTime();if(odPl.getPlayerState()!==1)return}catch(e){return}if(t<10&&!(odProg()[WP.vid]))return;
 WP.viewed=true;const seen=wpLS("jh_views",{}),v=WP.vid;if(seen[v]&&Date.now()-seen[v]<12*36e5)return;seen[v]=Date.now();
 for(const k in seen)if(Date.now()-seen[k]>7*864e5)delete seen[k];wpSet("jh_views",seen);
 wpCount("hit","v-"+v).then(n=>{if(n!=null&&WP.vid===v){WP.views=n;wpPaintStats()}})},2000);
/* azioni */
document.getElementById("wlike").addEventListener("click",async()=>{const v=WP.vid;if(!v)return;const L=wpLS("jh_likes",[]);const on=L.includes(v);
 if(on)L.splice(L.indexOf(v),1);else L.unshift(v);wpSet("jh_likes",L.slice(0,300));if(WP.likes!=null)WP.likes=Math.max(0,WP.likes+(on?-1:1));wpPaintStats();
 if(!on)try{toast("Ti piace questo video")}catch(e){}
 const r=await wpCount("hit",(on?"u-":"l-")+v);if(r==null&&WP.vid===v){try{toast("Il Mi piace verrà salvato appena torna la connessione")}catch(e){}}});
document.getElementById("wfav").addEventListener("click",()=>{if(WP.vid)myToggle(WP.vid)});
/* «Visto»: segna o toglie a mano; mentre il film gira il segno non viene riscritto */
document.getElementById("wseen").addEventListener("click",()=>{const v=WP.vid;if(!v)return;const p=odProg(),on=!odSeenIt(p[v]),d=Math.max(1,Math.round((WP.it.dur||0)||(p[v]||{}).d||3600));p[v]={t:on?d:0,d,at:Date.now()};odSegnato=v;/* tolto = da capo: cancellandolo, l’account lo rimetterebbe */
 try{localStorage.setItem("jh_od",JSON.stringify(p))}catch(e){}wpSeenPaint();toast(on?"Segnato come già visto":"Tolto dai già visti")});
/* scorrendo oltre il titolo, il nome del film resta in alto */
if("IntersectionObserver"in window)new IntersectionObserver(es=>document.getElementById("odm").classList.toggle("oltre",!es[0].isIntersecting&&es[0].boundingClientRect.top<120),{rootMargin:"-70px 0px 0px"}).observe(document.getElementById("wt"));
document.getElementById("wshare").addEventListener("click",async()=>{if(!WP.it)return;const u=wpUrl(WP.vid),t=document.getElementById("wt").textContent,txt="Guarda «"+t+"» su JH TV On Demand";
 if(navigator.share&&matchMedia("(pointer:coarse)").matches){try{await navigator.share({title:t,text:txt,url:u});return}catch(e){if(e&&e.name==="AbortError")return}}
 const s=document.getElementById("wshr");s.hidden=!s.hidden;const E=encodeURIComponent;
 document.getElementById("wsw").href="https://wa.me/?text="+E(txt+"\n"+u);document.getElementById("wst").href="https://t.me/share/url?url="+E(u)+"&text="+E(txt);
 document.getElementById("wsf").href="https://www.facebook.com/sharer/sharer.php?u="+E(u);document.getElementById("wsx").href="https://x.com/intent/post?text="+E(txt)+"&url="+E(u)});
document.getElementById("wscp").addEventListener("click",()=>{const u=wpUrl(WP.vid);(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast("Link copiato")).catch(()=>{prompt("Copia il link:",u)})});
document.getElementById("wcr").addEventListener("click",()=>{WP.relBy=WP.relBy==="creator"?"":"creator";wpRenderRel();if(matchMedia("(max-width:1000px)").matches)document.getElementById("wrelbox").scrollIntoView({behavior:"smooth",block:"start"})});
document.getElementById("wcats").addEventListener("click",e=>{const b=e.target.closest("[data-wcat]");if(!b)return;if(b.dataset.orig){odClose();setTimeout(()=>{location.hash="#originals"},80);return}WP.relBy=WP.relBy===b.dataset.wcat?"":b.dataset.wcat;wpRenderRel();if(matchMedia("(max-width:1000px)").matches)document.getElementById("wrelbox").scrollIntoView({behavior:"smooth",block:"start"})});
document.getElementById("wrelc").addEventListener("click",e=>{const b=e.target.closest("[data-wby]");if(!b)return;WP.relBy=b.dataset.wby;wpRenderRel();document.querySelector("#wrelc [aria-pressed=true]").focus({preventScroll:true})});
document.getElementById("wrel").addEventListener("click",e=>{const b=e.target.closest("[data-wgo]");if(b)wpGo(b.dataset.wgo)});
document.getElementById("wair").addEventListener("click",e=>{const r=e.target.closest("[data-wrem]");if(r){remToggle({vid:WP.vid,at:+r.dataset.wrem,t:document.getElementById("wt").textContent,ch:r.dataset.ch});wpAir();return}const l=e.target.closest("[data-wlive]");if(l){const c=l.dataset.wlive;odClose();setTimeout(()=>phGoLive(c),120)}});
/* commenti: passano dal modulo della Community e la redazione li approva (scheda Community, con il codice [Video …] all'inizio) */
function wpMine(){return wpLS("jh_wc_my",[]).filter(m=>m.vid===WP.vid)}
function wpComments(){const v=WP.vid;if(!v)return;const q=WP.it?.quiz;const P=(typeof CPOSTS!=="undefined"?CPOSTS:[]).filter(p=>p.vid===v);
 const visible=q&&(!wpQuizAvailable(q)||Date.now()<q.cutoffAt)?[]:P;const top=visible.filter(p=>!p.par).sort((a,b)=>(b.pin-a.pin)||((b.d||0)-(a.d||0))),reps=visible.filter(p=>p.par);
 const kids=new Map();top.forEach(t=>kids.set(t,[]));const orphan=[];
 reps.forEach(r=>{const cands=top.filter(t=>cnorm(t.nome)===cnorm(r.par)&&(!t.d||!r.d||t.d<=r.d));const t=cands.sort((a,b)=>(b.d||0)-(a.d||0))[0];if(t)kids.get(t).push(r);else orphan.push(r)});
 const mine=(q&&!wpQuizAvailable(q)?[]:wpMine()).filter(m=>!P.some(p=>cnorm(p.nome)===cnorm(m.nome)&&cnorm(p.msg).slice(0,40)===cnorm(m.msg).slice(0,40)));
 const one=(p,isRep,pend)=>`<div class="wc${p.pin&&!isRep?" pin":""}"><span class="wav${isRep?"":" sm"}" style="background:${avCol(p.nome)}" aria-hidden="true">${esc((p.nome[0]||"?").toUpperCase())}</span><div class="wcb"><div class="wch3"><b>@${esc(p.nome)}</b><small>${esc(pend?"adesso":cWhen(p.d))}</small>${pend?'<span class="pend">In attesa di approvazione · lo vedi solo tu</span>':""}</div><p>${p.par?`<span class="at">@${esc(p.par)}</span> `:""}${esc(p.msg)}</p>${pend||q?"":`<div class="wca"><button type="button" data-wrep="${esc(p.nome)}">Rispondi</button></div>`}<div class="wrep">${isRep?"":(kids.get(p)||[]).sort((a,b)=>(a.d||0)-(b.d||0)).map(r=>one(r,1)).join("")+(p.rep?`<div class="wc"><span class="wav jh" aria-hidden="true"></span><div class="wcb"><div class="wch3"><b>JH TV</b><span class="jhv">✓ Redazione</span></div><p><span class="at">@${esc(p.nome)}</span> ${esc(p.rep)}</p></div></div>`:"")+mine.filter(m=>m.par&&cnorm(m.par)===cnorm(p.nome)).map(m=>one({nome:m.nome,msg:m.msg,par:m.par},1,1)).join("")}</div></div></div>`;
 const pendTop=mine.filter(m=>!m.par||!top.some(t=>cnorm(t.nome)===cnorm(m.par)));
 const html=pendTop.map(m=>one({nome:m.nome,msg:m.msg,par:m.par},0,1)).join("")+top.map(t=>one(t,0)).join("")+orphan.map(r=>one(r,0)).join("");
 const n=visible.length+visible.filter(p=>p.rep).length;document.getElementById("wcn").textContent=n||"";document.getElementById("wch2").lastChild.textContent=n===1?" commento":n?" commenti":"Commenti";
 document.getElementById("wcl").innerHTML=html||'<p class="wcempty">Com’era? Scrivi il primo commento.</p>';wpFormState()}
function wpQuizAvailable(q,now=Date.now()){return !!q&&JHQuiz.available(now).some(e=>e.id===q.id&&e.cutoffAt===q.cutoffAt)}
function wpFormState(){const b=document.getElementById("wcsend");if(!b)return;const q=WP.it?.quiz,available=!q||wpQuizAvailable(q),closed=q&&Date.now()>=q.cutoffAt;if(q&&window.jhQuizInteractiveRequired?.(q.id)){b.disabled=true;document.getElementById("wcom").hidden=true;document.getElementById("wquiz-cta").hidden=true;return;}const ok=!!(typeof COMM!=="undefined"&&COMM.form)&&available&&!closed;b.disabled=!ok;b.textContent=!available?"Puntata non disponibile":closed?"Sfida conclusa":ok?(q?"Invia le 18 risposte":"Commenta"):"Commenti in arrivo a breve";
 document.getElementById("wquiz-cta").hidden=!q||!available;document.getElementById("wcom").hidden=!available;
 document.getElementById("wquiz-note").textContent=q?(closed?"La partecipazione è conclusa. Puoi rivedere la puntata e leggere i commenti approvati.":"Partecipa nei commenti entro "+new Date(q.cutoffAt).toLocaleString("it-IT",{timeZone:"Europe/Rome"})+". Invia tutte le 18 risposte in un unico commento. Le risposte non sono pubbliche prima della chiusura."):"";
 document.getElementById("wquiz-comment").textContent=closed?"Leggi i commenti della puntata":"Vai ai commenti e partecipa";
 document.getElementById("wctx").placeholder=q?"Scrivi le 18 risposte (es. 1A, 2B…)":"Aggiungi un commento…";
 document.getElementById("wctx").disabled=!!q&&(!available||closed);document.getElementById("wcnome").disabled=!!q&&(!available||closed);
 document.querySelectorAll(".wrf .wcgo").forEach(x=>{x.disabled=!ok})
}
document.getElementById("wquiz-comment").addEventListener("click",()=>{const q=WP.it?.quiz;if(!wpQuizAvailable(q))return;document.getElementById("wcom").scrollIntoView({block:"start"});if(Date.now()<q.cutoffAt)document.getElementById("wctx").focus({preventScroll:true})});
let wpQuizStateKey="";
function wpQuizStateTick(){const q=WP.it?.quiz;if(!q){wpQuizStateKey="";return}const key=[q.id,wpQuizAvailable(q),Date.now()>=q.cutoffAt].join("|");if(key!==wpQuizStateKey){wpQuizStateKey=key;wpComments()}}
document.addEventListener("jh-quiz-update",wpQuizStateTick);setInterval(wpQuizStateTick,1000);
function wpCheck(nome,msg){if(nome.length<2)return"Scrivi un nome o un nickname (almeno 2 lettere).";if(msg.length<2)return"Il commento è vuoto.";if(BAD.test(nome+" "+msg))return"Il commento contiene parole non ammesse dal regolamento.";
 if(LINKY.test(msg)||LINKY.test(nome))return"Niente link o indirizzi email nei commenti, per favore.";if(PHONE.test(msg))return"Sembra che ci sia un numero di telefono: toglilo per la tua privacy.";
 const last=+(wpLS("jh_wc_last",0))||0;if(Date.now()-last<45000)return"Hai appena commentato: aspetta qualche secondo prima del prossimo.";return""}
async function wpPost(msg,par,note){const nome=document.getElementById("wcnome").value.trim();const err=wpCheck(nome,msg);const say=(t,c)=>{note.textContent=t;note.className=c||""};
 const q=WP.it?.quiz;if(q&&window.jhQuizInteractiveRequired?.(q.id)){say("Scegli le risposte sotto il video, durante ciascuna domanda.","err");return false}if(q){if(!wpQuizAvailable(q)){say("La puntata non è ancora disponibile in On Demand.","err");return false}if(Date.now()>=q.cutoffAt){say("Scadenza della sfida superata.","err");return false}if(par){say("Invia un solo commento principale con tutte le risposte.","err");return false}if(!JHQuiz.parseAnswers(msg)){say("Formato: 18 risposte numerate una sola volta, da 1A a 18C, separate da virgole.","err");return false}if(wpMine().some(m=>cnorm(m.nome)===cnorm(nome))||(typeof CPOSTS!=="undefined"&&CPOSTS.some(p=>p.vid===WP.vid&&cnorm(p.nome)===cnorm(nome)))){say("Questo nickname ha già inviato una risposta.","err");return false}}
 if(err){say(err,"err");if(/nome/.test(err)){document.getElementById("wcf").classList.add("open");document.getElementById("wcnome").focus()}return false}
 if(q&&q.id!=="qz_20261229"){
  if(!window.JHQuizLive?.submitAnswer){say("Partecipazione in verifica: riprova fra poco.","err");return false}
  try{await window.JHQuizLive.submitAnswer(q,nome,msg);say("Risposte ricevute in privato dalla redazione.","ok");return true}
  catch(e){say(e.message||"Risposte non confermate.","err");return false}
 }

 if(!COMM.form){say("I commenti si attivano a breve: torna a trovarci!","err");return false}
 const v=WP.vid,body="[Video "+v+(par?" · risposta a "+par:"")+"] "+msg;const fd=new URLSearchParams();fd.append(COMM.nome,nome);fd.append(COMM.tipo,"commento");fd.append(COMM.msg,body);if(COMM.ok)fd.append(COMM.ok,COMM_OK);
 try{await fetch("https://docs.google.com/forms/d/e/"+COMM.form+"/formResponse",{method:"POST",mode:"no-cors",body:fd})}catch(e){say("Invio non riuscito: controlla la connessione e riprova.","err");return false}
 wpSet("jh_wc_last",Date.now());try{localStorage.setItem("jh_comm_nick",nome)}catch(e){}const my=wpLS("jh_wc_my",[]);my.unshift({vid:v,nome,msg,par:par||"",at:Date.now()});wpSet("jh_wc_my",my.slice(0,40));
 say("Grazie! Il commento è arrivato alla redazione: comparirà dopo l'approvazione.","ok");wpComments();return true}
(()=>{const f=document.getElementById("wcf"),tx=document.getElementById("wctx"),nm=document.getElementById("wcnome");
 const grow=el=>{el.style.height="auto";el.style.height=Math.min(220,el.scrollHeight)+"px"};
 tx.addEventListener("focus",()=>{f.classList.add("open");try{const k=localStorage.getItem("jh_comm_nick");if(k&&!nm.value)nm.value=k}catch(e){}});tx.addEventListener("input",()=>grow(tx));
 nm.addEventListener("input",()=>{const a=document.getElementById("wcav");const n=nm.value.trim();a.textContent=(n[0]||"?").toUpperCase();a.style.background=n?avCol(n):""});
 document.getElementById("wccan").addEventListener("click",()=>{tx.value="";grow(tx);f.classList.remove("open");document.getElementById("wcnote").className=""});
 f.addEventListener("submit",async e=>{e.preventDefault();if(document.getElementById("wchp").value)return;const b=document.getElementById("wcsend");b.disabled=true;const ok=await wpPost(tx.value.trim(),"",document.getElementById("wcnote"));b.disabled=false;wpFormState();if(ok){tx.value="";grow(tx)}});
 document.getElementById("wcl").addEventListener("click",e=>{const r=e.target.closest("[data-wrep]");if(r){const host=r.closest(".wcb");let box=host.querySelector(":scope>.wrf");if(box){box.remove();return}
   document.querySelectorAll("#wcl .wrf").forEach(x=>x.remove());host.querySelector(".wca").insertAdjacentHTML("afterend",`<div class="wrf"><textarea rows="1" maxlength="500" aria-label="Rispondi a ${esc(r.dataset.wrep)}" placeholder="Rispondi a @${esc(r.dataset.wrep)}…"></textarea><div class="wcbar"><small role="status"></small><button type="button" class="wcno" data-wrx="1">Annulla</button><button type="button" class="wcgo" data-wrs="${esc(r.dataset.wrep)}">Rispondi</button></div></div>`);
   const t=host.querySelector(".wrf textarea");t.addEventListener("input",()=>grow(t));t.focus();if(!nm.value.trim()){f.classList.add("open");try{const k=localStorage.getItem("jh_comm_nick");if(k)nm.value=k}catch(err){}}wpFormState();return}
  if(e.target.closest("[data-wrx]")){e.target.closest(".wrf").remove();return}
  const s=e.target.closest("[data-wrs]");if(s){const box=s.closest(".wrf");s.disabled=true;wpPost(box.querySelector("textarea").value.trim(),s.dataset.wrs,box.querySelector("small")).then(ok=>{s.disabled=false;if(ok)setTimeout(()=>box.remove(),1800)})}})})();


// --- Film e serie: catalogo per genere ---
const serKey=it=>{const m=String(it.title).match(/^(.+?)\s*[·\-–:]\s*(?:ep\.?|episodio|puntata)\s*(\d+)/i);return m?{name:m[1].trim(),ep:+m[2]}:null};
let SERIES={};
function odOpenSeries(k,vid){const S=SERIES[k];if(!S)return;const p=odProg();
 const ep=vid?S.eps.find(e=>e.vid===vid):(S.eps.find(e=>pfOpen(p[e.vid]))||S.eps.find(e=>!odSeenIt(p[e.vid]))||S.eps[0]);odOpen(ep.vid);
 const box=document.getElementById("oeps");box.hidden=false;box.innerHTML=S.eps.map(e=>`<button class="${e.vid===ep.vid?"on":""}" data-sep="${esc(e.vid)}" data-sk="${esc(k)}">${S.lab||"Ep."} ${e.ep}${odSeenIt(p[e.vid])?" · visto":pfOpen(p[e.vid])?" · in corso":""}</button>`).join("");if(WP.vid)wpRenderRel()}
document.getElementById("oeps").addEventListener("click",e=>{const b=e.target.closest("[data-sep]");if(b){odClose(1);setTimeout(()=>odOpenSeries(b.dataset.sk,b.dataset.sep),50)}});
/* ===== Studi JH ORIGINALS con pagina dedicata (APEX FRAME, RAWFFAME): stessa pagina, identità e testi propri ===== */
const STUDI=[
 {id:"apexframe",p:"apx",name:"APEX FRAME",re:/^apex frame\b/i,slot:"Il corto della sera",one:"cortometraggio",many:"cortometraggi",none:"I corti di APEX FRAME arrivano presto.",share:"APEX FRAME su JH TV: cinema breve, ogni sera in onda e quando vuoi, gratis."},
 {id:"rawffame",p:"rwf",name:"RAWFFAME",re:/^rawffame\b/i,slot:"JH TV",one:"film",many:"film",none:"I film di RAWFFAME arrivano presto su JH TV.",share:"RAWFFAME su JH TV: cinema indipendente, in onda e quando vuoi, gratis."}];
const stItems=S=>(LIB||[]).filter(it=>it.on&&it.vid&&S.re.test(it.title));
const apxItems=()=>stItems(STUDI[0]);
const stT=(S,t)=>String(t).replace(new RegExp(S.re.source+"\\s*[–\\-:·]\\s*","i"),"");
const apxT=t=>stT(STUDI[0],t);
function stAirs(S){const R=[];const now=Date.now();for(let dd=0;dd<7&&R.length<4;dd++){let L=[];try{L=buildToday(dd?epgDay(dd):null,"jhtv")}catch(e){}const d0=epgDay(dd);d0.setHours(0,0,0,0);
  L.forEach(p=>{const it=odFind(p[3]);if(S.re.test(p[1])&&p[5]>=0&&!(it&&stExtra(it))){const at=d0.getTime()+p[5]*60000;if(at+(p[6]||400)*1000>now)R.push({p,at,dd})}})}return R.slice(0,4)}
const $s=(S,k)=>document.getElementById(S.p+k);
/* Campagna Kickstarter dello studio: visibile solo se configurata e con link ufficiale */
function stKsPaint(S){const c=(window.JHTV_CAMPAIGNS||{})[S.id]||{};const ok=/^https:\/\/www\.kickstarter\.com\//.test(c.url||"")&&!!c.title&&!!c.desc;
 const b=$s(S,"ks"),card=$s(S,"ksc");if(!b||!card)return;
 b.hidden=!ok;card.hidden=!ok;if(ok){b.href=c.url;$s(S,"ksl").href=c.url;$s(S,"ksh").textContent=c.title;$s(S,"ksd").textContent=c.desc}}
/* un documentario o un servizio sullo studio è un extra: non va contato né presentato come corto o film */
function stExtra(it){return /document|report/i.test((it.cats||[]).join(",")+" "+(it.f||""))}
const stSub=it=>it.plot||String(it.sub||"").replace(/(^|\s*·)\s*(dal canale|da)\s+[^·]+$/i,"");
const stFol=S=>{try{return!!(JSON.parse(localStorage.getItem("jh_follow")||"{}")||{})["studio:"+S.id]}catch(e){return false}};
function stFolPaint(S){const b=$s(S,"fol"),on=stFol(S);b.setAttribute("aria-pressed",on);b.textContent=on?"✓ Segui già":"Segui"}
function stCard(S,it){const pr=odProg()[it.vid],seen=odSeenIt(pr);return`<button type="button" class="apxc" data-apxod="${esc(it.vid)}"><span class="th"><img loading="lazy" src="${it.quiz?esc(it.quiz.poster):"https://i.ytimg.com/vi/"+esc(it.vid)+"/hqdefault.jpg"}" alt=""><i aria-hidden="true"></i>${seen?'<span class="apxv">Visto</span>':""}<em>${esc(phDur(it.dur))}</em></span><b>${esc(stT(S,it.title))}</b><small>${esc(stSub(it))}</small></button>`}
function renderStudio(S){const sec=document.getElementById(S.id);if(!sec)return;stKsPaint(S);stFolPaint(S);if(!LIB)return;
 const A=stItems(S).sort((a,b)=>pubDn(b)-pubDn(a)),W=A.filter(it=>!stExtra(it)),X=A.filter(stExtra),hero=W[0]||A[0],rest=W.filter(it=>it!==hero),ex=X.filter(it=>it!==hero),p=odProg();
 const sh=(t,L)=>L.length?`<h3 class="apxh3">${t}</h3><div class="apxgrid">${L.map(it=>stCard(S,it)).join("")}</div>`:"";
 /* finché lo studio ha pochi titoli, altro cinema breve e indipendente dal catalogo */
 const other=stItems(STUDI.find(x=>x!==S)).filter(it=>!stExtra(it)),near=other.concat(phOD().filter(it=>!S.re.test(it.title)&&!other.includes(it)&&((it.cats||[]).includes("Cortometraggi")||odCatOf(it)==="autori"||(it.dur>=3600&&/dramm|thriller|fantasc/i.test((it.cats||[]).join(",")))))).slice(0,12);
 $s(S,"grid").innerHTML=(A.length?"":`<div class="apxnone"><b>${esc(S.none)}</b><p>Tocca «Segui»: quando esce il primo, lo trovi nella Home di JH TV.</p></div>`)+sh("Altri "+S.many,rest)+sh("Dietro le quinte e documentari",ex)+(A.length<6?phRow(S.p+"near",A.length?"Altro cinema su JH TV":"Intanto guarda",near.map(it=>phCard({vid:it.vid,title:it.title,it}))):"");
 $s(S,"feat").hidden=!hero;sec.classList.toggle("vuoto",!hero);const pb=$s(S,"play"),mb=$s(S,"my");pb.hidden=mb.hidden=!hero;if(!hero){$s(S,"air").innerHTML="";return}
 const pr=p[hero.vid],go=pr&&pr.d&&pr.t>30&&!odSeenIt(pr);
 const shot=$s(S,"shot");if(shot.dataset.apxod!==hero.vid){shot.dataset.apxod=hero.vid;shot.setAttribute("aria-label","Guarda "+stT(S,hero.title));shot.innerHTML=phImg(hero.vid,1)+'<i aria-hidden="true"></i><span aria-hidden="true"><svg><use href="#i-play"/></svg></span>'}
 $s(S,"kick").textContent=stExtra(hero)?"Da vedere":"L'ultimo "+S.one;$s(S,"ti").textContent=stT(S,hero.title);$s(S,"de").textContent=stSub(hero);
 $s(S,"stat").textContent=[phDur(hero.dur),phYear(hero),W.length>1?W.length+" "+S.many+" in tutto":""].filter(Boolean).join(" · ");
 pb.dataset.apxod=mb.dataset.vid=hero.vid;pb.textContent=go?"Riprendi":odSeenIt(pr)?"Riguarda":"Guarda ora";const inL=myList().includes(hero.vid);mb.setAttribute("aria-pressed",inL);mb.textContent=inL?"✓ Nella tua lista":"＋ La mia lista";
 let air=[];try{air=stAirs(S)}catch(e){}
 $s(S,"air").innerHTML=air.length?`<h4>In onda su JH TV</h4><ul class="apxairl">${air.slice(0,3).map(r=>{const d=new Date(r.at),live=Date.now()>=r.at,on=!live&&remHas(r.p[3],r.at);
   return`<li class="${live?"live":""}"><span><b>${live?"In onda ora":(r.dd===0?"Oggi":r.dd===1?"Domani":GGL[d.getDay()]+" "+d.getDate())+" alle "+hhmm(((r.p[5]%1440)+1440)%1440)}</b><small>${esc(stT(S,r.p[1]))}</small></span>${live?`<button type="button" class="apxsm on" data-apxlive="1">Guarda</button>`:`<button type="button" class="apxsm" data-apxrem="${r.at}" data-v="${esc(r.p[3])}" data-t="${esc(r.p[1])}" aria-pressed="${on}">${on?"✓ Ti avviso":"Ricordamelo"}</button>`}</li>`}).join("")}</ul>`:""}
function renderApex(){STUDI.forEach(renderStudio)}
STUDI.forEach(S=>{const sec=document.getElementById(S.id);if(!sec)return;sec.addEventListener("click",e=>{const o=e.target.closest("[data-apxod]");if(o){odOpen(o.dataset.apxod);return}
 if(e.target.closest("[data-apxlive]")){toLive();if(!playing)start();return}
 const r=e.target.closest("[data-apxrem]");if(r){const on=remToggle({vid:r.dataset.v,at:+r.dataset.apxrem,t:r.dataset.t,ch:"jhtv"});r.setAttribute("aria-pressed",on);r.textContent=on?"✓ Ti avviso":"Ricordamelo";return}
 const my=e.target.closest("#"+S.p+"my");if(my){const on=myToggle(my.dataset.vid);my.setAttribute("aria-pressed",on);my.textContent=on?"✓ Nella tua lista":"＋ La mia lista";return}
 if(e.target.closest("#"+S.p+"fol")){let F={};try{F=JSON.parse(localStorage.getItem("jh_follow")||"{}")||{}}catch(x){}const k="studio:"+S.id,on=!F[k];if(on)F[k]=S.name;else delete F[k];try{localStorage.setItem("jh_follow",JSON.stringify(F))}catch(x){}stFolPaint(S);toast(on?"I nuovi titoli di "+S.name+" arrivano nella tua Home":"Non segui più "+S.name);return}
 const pc=e.target.closest("[data-pa=play]");if(pc){odOpen(pc.dataset.v);return}
 if(e.target.closest("#"+S.p+"share")){const txt=S.share+"\nhttps://jhtv.eu/"+S.id+".html";if(navigator.share)navigator.share({title:S.name+" · JH TV",text:txt}).catch(()=>{});else navigator.clipboard.writeText(txt).then(()=>toast("Link copiato")).catch(()=>{})}})});
setInterval(()=>{const S=STUDI.find(x=>x.id===curPage);if(S)renderStudio(S)},60000);
// ---- js/main/04-format-pages.js ----
/* Pagine dedicate dei format JH Originals. Non modifica Libreria o palinsesto:
   usa gli stessi manifest pubblici di Talk e Quiz, e le produzioni proprie attive
   già disponibili nell'On Demand. Gli altri format hanno un archivio separato,
   vuoto finché una puntata approvata, verificata e pubblicata non è disponibile. */
const FP_PROJECTS=[
 {slug:"jh-talk-show",name:"JH TALK SHOW",category:"Attualità e approfondimento",desc:"Le idee prendono voce. Marco ed Elena approfondiscono l’attualità, con le fonti della redazione.",kind:"talk",image:"media/talk/studio-2027.webp"},
 {slug:"la-sfida",name:"LA SFIDA",category:"Quiz e intrattenimento",desc:"Accendi la mente. Vinci la sfida. Mettiti alla prova con il quiz interattivo di JHTV e partecipa da casa.",kind:"quiz",image:"media/quiz/studio-2027.webp"},
 {slug:"jh-wrestling-show",name:"JH WRESTLING SHOW",category:"Sport e dibattito",desc:"Approfondimenti sul wrestling internazionale e italiano, risultati e confronto tra opinioni.",kind:"native"},
 {slug:"batticuore-rosanero",name:"Batticuore Rosanero",category:"Sport",desc:"Il format dedicato al Palermo Calcio, alle partite e alla passione rosanero.",kind:"native"},
 {slug:"terra-di-promesse",name:"Terra di promesse",category:"Serie originale",desc:"Una nuova serie originale ambientata in Sicilia.",kind:"native"},
 {slug:"atlante-delle-maree",name:"L’Atlante delle Maree",category:"Serie originale",desc:"Una serie fantasy originale di JH STUDIOS.",kind:"native"},
 {slug:"cinefumetto-news",name:"CINEFUMETTO NEWS",category:"Cinema e cultura pop",desc:"Video-saggi originali, analisi di cinema, serie TV, fumetti e universi narrativi.",kind:"native"},
 {slug:"jh-review-harry-potter",name:"JH REVIEW – Harry Potter",category:"Cinema e serie TV",desc:"Recensioni, analisi e approfondimenti dedicati al mondo di Harry Potter.",kind:"native"},
 {slug:"sotto-la-stessa-stella",name:"Sotto la stessa stella",category:"Documentario originale",desc:"Un viaggio nelle tradizioni del presepe siciliano.",kind:"native"},
 {slug:"sicilia-storia",name:"Sicilia, una storia da riscoprire",category:"Storia e cultura",desc:"Un format originale dedicato alla storia e alla cultura della Sicilia.",kind:"native"}
];
const FP_LEGACY_SLUGS={"dentro la creatività":"dentro-la-creativita","captain sicilia":"captain-sicilia","officina mente":"officina-mente","cos'è l'amore":"cos-e-l-amore","il vespro":"il-vespro"};
const fpDefs=()=>FP_PROJECTS.concat(ORIGINALS.map(o=>({slug:FP_LEGACY_SLUGS[o.key],name:o.name,category:"Format originale",desc:o.desc,kind:"library",original:o,image:o.promo+".jpg"})));
const fpHref=f=>"#format/"+f.slug;
const fpGet=h=>{const m=String(h).match(/^format\/([a-z0-9-]+)(?:\/([a-z0-9-]{1,100}))?$/);return m?fpDefs().find(f=>f.slug===m[1])||null:null};
const fpDeepId=h=>String(h).match(/^format\/[a-z0-9-]+\/([a-z0-9-]{1,100})$/)?.[1]||"";
const fpEpisodeHref=(e,f)=>e.kind==="native"?fpHref(f)+"/"+e.id:"#guarda/"+e.vid;
const fpByKey=k=>fpDefs().find(f=>f.original?.key===k)||null;
const fpText=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
const fpCalendarDate=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+"T00:00:00Z"))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d;
/* Le nuove puntate native: solo asset pubblici, senza URL esterni né percorsi
   privati. Manifest vuoto fino al rilascio effettivo, nessuna anteprima o bozza. */
function fpAsset(value,slug,id,ext){
 const s=typeof value==="string"?value:"";
 const path="media/formats/"+slug+"/"+id+"."+ext;
 return s===path||s==="./"+path||s==="https://jhtv.eu/"+path?"./"+path:"";
}
/* Prima TV e recupero: il documentario di Capodanno è l'unico nuovo formato
   lineare abilitato. Una conferma effettiva non è dedotta dal semplice orario. */
const FP_PRESEPE="sotto-la-stessa-stella-2026-12-31",FP_PREMIERE=Date.parse("2026-12-31T20:00:00Z"),
 FP_ROTATION=Date.parse("2027-01-03T20:00:00Z");
function fpUtc(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(s))return NaN;const t=Date.parse(s);return Number.isFinite(t)&&new Date(t).toISOString()===(s.includes(".")?s:s.replace(/Z$/,".000Z"))?t:NaN}
function fpValidate(m,now=Date.now()){
 const stamp=Date.parse(m?.updatedAt);if(m?.version!==1||!Number.isFinite(stamp)||stamp>now+300000||!Array.isArray(m.episodes))return null;
 const eps=[],seen=new Set();
 for(const x of m.episodes){
  const f=FP_PROJECTS.find(f=>f.kind==="native"&&f.slug===x?.format);
  if(!f||x.status!=="published"||!fpCalendarDate(x.date)||typeof x.id!=="string"||!x.id.startsWith(f.slug+"-")||!/^[a-z0-9-]{1,100}$/.test(x.id)||seen.has(x.id)||!Number.isInteger(x.duration)||x.duration<1||x.duration>14400)continue;
  const title=fpText(x.title,140),description=fpText(x.description,1500),url=fpAsset(x.url,f.slug,x.id,"mp4"),poster=fpAsset(x.poster,f.slug,x.id,"jpg");
  const a=Date.parse(x.approvedAt),v=Date.parse(x.verifiedAt),p=Date.parse(x.publishedAt),av=Date.parse(x.availableAt);
  if(!title||!url||![a,v,p].every(Number.isFinite)||a>p||v>p||p>stamp+300000||p>now+300000)continue;
  const e={id:x.id,format:f.slug,title,description,date:x.date,duration:x.duration,url,poster,availableAt:av,publishedAt:p};
  if(f.slug==="sotto-la-stessa-stella"){
   const premiere=fpUtc(x.premiereAt),done=fpUtc(x.firstTvCompletedAt),rotation=fpUtc(x.rotationAt);
   if(x.id!==FP_PRESEPE||x.date!=="2026-12-31"||x.duration!==1674||premiere!==FP_PREMIERE||
    rotation!==FP_ROTATION||x.rightsLinear!==true||p>premiere||p>now||p>stamp)continue;
   if(x.firstTvCompletedAt===null){if(x.availableAt!==null)continue}
   else if(!Number.isFinite(done)||done<premiere+x.duration*1000||done>now||done>stamp||
    (x.availableAt!==null&&(!Number.isFinite(av)||av<done||x.rightsOnDemand!==true)))continue;
   Object.assign(e,{premiereAt:premiere,firstTvCompletedAt:x.firstTvCompletedAt===null?null:done,rotationAt:rotation,rightsOnDemand:x.rightsOnDemand===true});
  }else if(f.slug==="cinefumetto-news"){
   const premiere=fpUtc(x.premiereAt),done=fpUtc(x.firstTvCompletedAt),rotation=fpUtc(x.rotationAt);
   const credit=fpAsset(x.credits,f.slug,x.id,"txt");
   const hasRecovery=x.recoveryAt!==undefined,recovery=hasRecovery?fpUtc(x.recoveryAt):null;
   // A recovery is a distinct, later window. Keep the original premiere in
   // the manifest; archive and thematic replay remain gated by the recovery.
   const recoveryPad=hasRecovery?8:0,completionStart=hasRecovery?recovery:premiere;
   if(!credit||!poster||x.rightsLinear!==true||x.rotationChannel!=="news"||
    !Number.isFinite(premiere)||!Number.isFinite(rotation)||p>premiere||p>now||p>stamp||
    (hasRecovery&&(!Number.isFinite(recovery)||recovery<=premiere+x.duration*1000))||
    rotation<=completionStart+(x.duration+recoveryPad)*1000||!/^[a-f0-9]{64}$/.test(x.sha256||""))continue;
   if(x.firstTvCompletedAt===null){if(x.availableAt!==null||x.rightsOnDemand!==false)continue}
   else if(!Number.isFinite(done)||done<completionStart+x.duration*1000||done>now||done>stamp||
    (x.availableAt!==null&&(!Number.isFinite(av)||av<done||x.rightsOnDemand!==true)))continue;
   Object.assign(e,{premiereAt:premiere,recoveryAt:recovery,recoveryPad,firstTvCompletedAt:x.firstTvCompletedAt===null?null:done,rotationAt:rotation,rotationChannel:x.rotationChannel,rightsOnDemand:x.rightsOnDemand===true,sources:[{title:"Fonti e crediti fotografici",url:credit}]});
  }else if(!Number.isFinite(av)||p>av||"premiereAt" in x||"firstTvCompletedAt" in x||"rotationAt" in x)continue;
  seen.add(x.id);eps.push(e);
 }
 return{stamp,episodes:eps.sort((a,b)=>b.date.localeCompare(a.date)||b.publishedAt-a.publishedAt)};
}
let FP_DATA=[],fpStamp=-1,fpPending=false,fpLoaded=false;
// The separately verified Speciale bootstrap seeds only the existing documentary
// row; the full manifest still updates normally, even with the same timestamp.
if(typeof sp2026BootData!=="undefined"&&sp2026BootData&&SP2026_BOOT?.presepe){
 const seed=fpValidate(SP2026_BOOT.presepe);if(seed)FP_DATA=seed.episodes.filter(e=>e.id===FP_PRESEPE);
}
async function fpLoad(){
 if(fpPending)return;fpPending=true;
 try{
  const path="media/formats/episodes.json",opts={cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(10000)};
  const answers=await Promise.allSettled(["./"+path,"https://raw.githubusercontent.com/jhcreator27/jh-tv/main/"+path].map(url=>fetch(url,opts).then(r=>r.ok?r.json():null)));
  let changed=false;
  for(const answer of answers){
   const x=fpValidate(answer.value);if(x&&x.stamp>fpStamp){FP_DATA=x.episodes;fpStamp=x.stamp;changed=true}
  }
  if(changed||!fpLoaded){fpLoaded=true;document.dispatchEvent(new CustomEvent("jh-format-update"));fpRefresh()}
 }finally{fpPending=false}
}
function fpById(id){return FP_DATA.find(e=>e.id===id)||null}
function fpCanArchive(e,now){
 return e.publishedAt<=now&&e.availableAt<=now&&
  (!Number.isFinite(e.premiereAt)||(e.rightsOnDemand&&e.firstTvCompletedAt!==null&&e.firstTvCompletedAt<=now));
}
function fpLinearWindow(d){
 const day=tgDateKey(d),e=fpById(FP_PRESEPE);
 if(!e)return null;
 const first=day==="2026-12-31"&&e.premiereAt===FP_PREMIERE;
 const replay=day==="2027-01-03"&&e.rotationAt===FP_ROTATION&&e.firstTvCompletedAt!==null&&e.firstTvCompletedAt<=e.rotationAt;
 if(!first&&!replay)return null;
 return{kind:"format",id:e.id,start:1260,min:e.duration/60,title:(replay?"Replica · ":"Prima TV · ")+e.title,episode:e,offset:0};
}
/* Cinefumetto News: prima TV generalista; replica editoriale sul canale News
   soltanto dopo un completamento verificato. Il manifesto non apre l'archivio
   per il solo decorso dell'orario. */
function fpCineWindows(d,ch){
 const day=tgDateKey(d);
 return FP_DATA.filter(e=>e.format==="cinefumetto-news").flatMap(e=>{
  const main=ch==="jhtv";
  const windows=main?[{at:e.premiereAt,pad:0,label:"Prima TV · "},...(Number.isFinite(e.recoveryAt)?[{at:e.recoveryAt,pad:e.recoveryPad,label:"Recupero · "}]:[])]:[{at:e.rotationAt,pad:e.recoveryPad||0,label:"Replica · "}];
  if(!main&&(ch!==e.rotationChannel||e.firstTvCompletedAt===null||e.firstTvCompletedAt>e.rotationAt))return[];
  return windows.flatMap(({at,pad,label})=>{
   const stamp=tgRomeDate(new Date(at)),start=stamp.getHours()*60+stamp.getMinutes()+stamp.getSeconds()/60,min=(e.duration+pad)/60;
   if(tgDateKey(stamp)!==day||start+min>1440)return[];
   return[{kind:"format",id:e.id,start,min,title:label+e.title,episode:e,offset:0}];
  });
 }).sort((a,b)=>a.start-b.start);
}
function fpEpisodes(f,now=Date.now()){
 if(!f)return[];
 if(f.kind==="talk")return(typeof JHTalk!=="undefined"&&typeof JHTalk.available==="function"?JHTalk.available(now):[]).map(e=>({...e,poster:e.visualIdentity==="talk-2027"?f.image:"media/talk/studio.jpg",kind:"native"}));
 if(f.kind==="quiz")return JHQuiz.available(now).filter(e=>odFind(e.id)).map(e=>({...e,kind:"catalog",vid:e.id,description:now<e.cutoffAt?"Rispondi nei commenti entro "+new Date(e.cutoffAt).toLocaleString("it-IT",{timeZone:"Europe/Rome"})+".":"Termine di partecipazione concluso. Puoi rivedere la puntata."}));
 if(f.kind==="native")return FP_DATA.filter(e=>e.format===f.slug&&fpCanArchive(e,now)).map(e=>({...e,kind:"native"}));
 /* Si conserva il medesimo ID video della Libreria: nessuna seconda copia.
    Non mostrare titoli sospesi, trailer privati/senza diritti o con pubblicazione futura. */
 return (LIB||[]).filter(it=>{
  const date=ogPub(it);
  return officialOwn(it)&&ogO(it)===f.original&&!/\b(?:promo|trailer|teaser|anteprima)\b/i.test(it.title||"")&&it.on&&!odNoOD(it.dir)&&odFind(it.vid)&&!BLOCKVID.has(it.vid)&&/\b(?:propri[oaie]?|autorizzazione|licenza|creative commons)\b/i.test(it.dir||"")&&(!date||date<=now);
 }).map(it=>({id:it.vid,vid:it.vid,title:ogShort(it,f.original),date:it.pub,description:it.plot||stSub(it),duration:it.dur,poster:ogImg(it.vid,"hqdefault"),kind:"catalog"})).sort((a,b)=>{const aT=ogPub({pub:a.date}),bT=ogPub({pub:b.date});return bT-aT});
}
function fpStatus(f,eps){
 if(eps.length)return eps.length===1?"1 puntata disponibile":eps.length+" puntate disponibili";
 const doc=f.slug==="sotto-la-stessa-stella"?fpById(FP_PRESEPE):null;
 if(doc){
  if(Date.now()<doc.premiereAt){
   const planned=typeof editorialWindowsFor==="function"&&editorialWindowsFor(new Date(2026,11,31,12)).some(w=>w.kind==="format"&&w.id===doc.id);
   return planned?"Prima TV · 31 dicembre, 21:00":"Prima TV da confermare";
  }
  return doc.firstTvCompletedAt===null?"Prima TV da verificare":"Archivio non disponibile";
 }
 if(f.slug==="cinefumetto-news"){
  const next=FP_DATA.find(e=>e.format===f.slug);
  if(next){if(Date.now()<next.premiereAt)return "Prima TV · "+new Intl.DateTimeFormat("it-IT",{timeZone:"Europe/Rome",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"}).format(new Date(next.premiereAt));return next.firstTvCompletedAt===null?"Prima TV da verificare":"Archivio in aggiornamento"}
 }
 return f.kind==="library"?"Promo ufficiale":f.kind==="talk"||f.kind==="quiz"?"Archivio in aggiornamento":"In preparazione"
}
function fpCard(f){
 const eps=fpEpisodes(f);
 return '<a class="fpcard" data-format-card="'+esc(f.slug)+'" href="'+fpHref(f)+'">'+
  '<div class="fpvisual fp-'+esc(f.slug)+'">'+(f.image?'<img loading="lazy" decoding="async" src="'+esc(f.image)+'" alt="">':"")+
  '<span class="fpvisual-text"><small>JH ORIGINALS</small><strong>'+esc(f.name)+'</strong></span></div>'+
  '<div class="fpcard-info"><span class="fpstatus'+(eps.length?' ready':'')+'">'+esc(fpStatus(f,eps))+'</span><span class="fpcard-cat">'+esc(f.category)+'</span><b>Apri pagina <span aria-hidden="true">›</span></b></div></a>';
}
function fpDirectoryCards(){return fpDefs().map(fpCard).join("")}
function fpPut(id,html){const b=document.getElementById(id);if(b&&b.dataset.html!==html){b.dataset.html=html;b.innerHTML=html}}
/* Le due vetrine leggono soltanto il medesimo archivio verificato delle pagine
   format. Un ID (video o puntata nativa) compare una volta per vetrina. */
function fpAllEpisodes(now=Date.now()){
 const seen=new Set(),out=[];
 for(const f of fpDefs())for(const e of fpEpisodes(f,now)){
  const key=(e.kind==="catalog"?"video:":"native:")+(e.vid||e.id);if(seen.has(key))continue;seen.add(key);
  const at=fpCalendarDate(e.date)?Date.parse(e.date+"T00:00:00Z"):ogPub({pub:e.date})||0;
  out.push({f,e,at});
 }
 return out.sort((a,b)=>b.at-a.at||a.f.name.localeCompare(b.f.name)||a.e.id.localeCompare(b.e.id))
}
function fpShelfCard({f,e}){
 const quiz=f.kind==="quiz",label=quiz?"Guarda e partecipa":"Guarda la puntata";
 return '<a class="fpcard fp-shelf-episode" data-episode-card="'+esc(e.id)+'" href="'+esc(fpEpisodeHref(e,f))+'"><div class="fpvisual fp-'+esc(f.slug)+'">'+(e.poster?'<img loading="lazy" decoding="async" src="'+esc(e.poster)+'" alt="">':"")+'<span class="fpvisual-text"><small>JH ORIGINALS</small><strong>'+esc(f.name)+'</strong></span></div><div class="fpcard-info"><span class="fpcard-cat">'+esc([fpDate(e.date),odFmt(e.duration)].filter(Boolean).join(" · "))+'</span><strong class="fp-shelf-title">'+esc(e.title)+'</strong><b>'+esc(quiz&&Date.now()>=e.cutoffAt?"Rivedi la puntata":label)+' <span aria-hidden="true">›</span></b></div></a>'
}
function fpShelves(){const entries=fpAllEpisodes(),html=entries.map(fpShelfCard).join("");for(const id of ["home-format-episodes","od-format-episodes"]){fpPut(id,html);const sec=document.getElementById(id+"-section");if(sec)sec.hidden=!entries.length}}
function fpDirectories(){const h=fpDirectoryCards();fpPut("og-formats",h);fpPut("od-format-shelf",h);fpPut("jhoffformats",h);fpShelves()}
function fpSources(list){
 return list?.length?'<details class="fp-sources"><summary>Fonti della puntata</summary><ul>'+list.map(s=>'<li><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title)+'</a></li>').join("")+'</ul></details>':"";
}
function fpDate(d){return fpCalendarDate(d)?new Intl.DateTimeFormat("it-IT",{dateStyle:"long",timeZone:"UTC"}).format(new Date(d+"T00:00:00Z")):d||""}
function fpEpisodeMarkup(e,f){
 const isNative=e.kind==="native";
 return '<article class="fp-episode">'+
  '<div class="fp-episode-visual">'+(e.poster?'<img loading="lazy" src="'+esc(e.poster)+'" alt="">':'<span>'+esc(f.name)+'</span>')+'</div>'+
  '<div class="fp-episode-info"><p class="fp-meta">'+esc([fpDate(e.date),odFmt(e.duration)].filter(Boolean).join(" · "))+'</p><h3>'+esc(e.title)+'</h3>' +(e.description?'<p>'+esc(e.description)+'</p>':"")+
  '<button type="button" class="fp-play" '+(isNative?'data-fpnative="'+esc(e.id)+'"':'data-fpwatch="'+esc(e.vid)+'"')+'>▶ '+(isNative&&fpResume(e.id)?"Riprendi puntata":"Guarda la puntata")+'</button>'+fpSources(e.sources)+'</div></article>';
}
function fpResume(id){const p=odProg()[id];return !!(p&&p.d&&p.t>10&&p.t/p.d<.95)}
let fpPlaying=null,fpDeepOpened="";
function fpSaveNative(){
 const v=document.getElementById("fpvideo");if(fpPlaying&&v&&Number.isFinite(v.duration)&&v.currentTime>5)odSave(fpPlaying.id,v.currentTime,v.duration)
}
function fpStop(){
 const root=document.getElementById("jhformat");const v=document.getElementById("fpvideo");if(v&&(fpPlaying||v.hasAttribute("src"))){fpSaveNative();v.pause();v.removeAttribute("src");v.removeAttribute("poster");v.load()}fpPlaying=null;
 if(root){delete root.dataset.active;const box=document.getElementById("fp-player");if(box)box.hidden=true}
}
function fpOpenNative(id){
 const f=fpGet(location.hash.slice(1));const e=fpEpisodes(f).find(e=>e.id===id&&e.kind==="native");if(!e)return;fpStop();fpPlaying=e;
 try{player?.pauseVideo()}catch(err){}tv.querySelectorAll("video").forEach(v=>{try{v.pause()}catch(err){}});
 const v=document.getElementById("fpvideo"),box=document.getElementById("fp-player");
 document.getElementById("fp-play-title").textContent=e.title;document.getElementById("fp-error").hidden=true;
 if(e.poster)v.poster=e.poster;v.src=e.url;box.hidden=false;
 v.addEventListener("loadedmetadata",()=>{
  if(fpPlaying?.id!==e.id)return;
  if(!Number.isFinite(v.duration)||Math.abs(v.duration-e.duration)>3){v.pause();document.getElementById("fp-error").hidden=false;return}
  const p=odProg()[e.id];if(fpResume(e.id))try{v.currentTime=Math.max(0,Math.min(v.duration-1,p.t-3))}catch(err){}
  v.play().catch(()=>{});
 },{once:true});v.load();box.scrollIntoView({block:"start"});v.focus({preventScroll:true})
}
function fpFollowPaint(f){const b=document.getElementById("fp-follow");if(!b)return;
 if(f.kind!=="library"){b.hidden=true;return}b.hidden=false;const on=ogW().includes(f.original.key);b.setAttribute("aria-pressed",on);b.textContent=on?"✓ Ti avvisiamo":"Avvisami";
}
function fpRenderPage(f){
 if(!f)return;const sec=document.getElementById("jhformat");if(!sec)return;const eps=fpEpisodes(f),changed=sec.dataset.format!==f.slug;
 if(changed){fpStop();sec.dataset.format=f.slug;sec.querySelector("#fp-name").textContent=f.name;sec.querySelector("#fp-category").textContent=f.category;sec.querySelector("#fp-desc").textContent=f.desc;const im=document.getElementById("fp-art");im.className="fp-hero-visual fp-"+f.slug;im.innerHTML=(f.image?'<img src="'+esc(f.image)+'" alt="">':"")+'<div><small>JH STUDIOS · JH ORIGINALS</small><strong>'+esc(f.name)+'</strong></div>'}
 document.getElementById("fp-status").textContent=fpStatus(f,eps);
 const legacy=f.kind==="library",btn=document.getElementById("fp-promo");btn.hidden=!(legacy&&f.original.promo);
 document.getElementById("fp-talk-link").hidden=f.kind!=="talk";fpFollowPaint(f);
 const box=document.getElementById("fp-episodes"),title=document.getElementById("fp-episodes-heading");
 title.textContent=eps.length?"Puntate pubblicate":"Archivio delle puntate";
 const empty=f.slug==="cinefumetto-news"?"Il video-saggio comparirà qui dopo la prima TV verificata e con i diritti On Demand confermati.":f.slug==="sotto-la-stessa-stella"?"Il documentario sarà disponibile qui soltanto dopo la prima TV verificata e con i diritti On Demand confermati.":f.kind==="native"?"Questo format è in preparazione. Le puntate compariranno qui soltanto quando saranno pubblicate.":f.kind==="quiz"?"Le puntate compariranno qui dopo l’orario di disponibilità. Non vengono mostrate le domande o le risposte prima della pubblicazione.":f.kind==="talk"?"Nessuna puntata disponibile al momento. L’archivio si aggiorna automaticamente.":"Non sono disponibili puntate complete. Puoi già guardare il promo ufficiale.";
 const html=eps.length?eps.map(e=>fpEpisodeMarkup(e,f)).join(""):'<div class="fp-empty"><strong>Nessuna puntata disponibile</strong><p>'+esc(empty)+'</p></div>';
 if(box.dataset.html!==html){box.dataset.html=html;box.innerHTML=html}
 /* Se il manifest ritira una puntata, si chiude anche quella eventualmente in riproduzione. */
 if(fpPlaying&&!eps.some(e=>e.kind==="native"&&e.id===fpPlaying.id&&e.url===fpPlaying.url)){fpStop();fpDeepOpened=""}
 const h=location.hash.slice(1),wanted=fpDeepId(h);
 if(!wanted){fpDeepOpened="";return}
 if(eps.some(e=>e.kind==="native"&&e.id===wanted)&&fpDeepOpened!==h){
  fpDeepOpened=h;setTimeout(()=>{if(location.hash.slice(1)===h)fpOpenNative(wanted)},0)
 }
}
function fpRefresh(){fpDirectories();const f=fpGet(location.hash.slice(1));if(f)fpRenderPage(f)}
(()=>{const sec=document.getElementById("jhformat");if(!sec)return;
 const v=document.getElementById("fpvideo");v.addEventListener("timeupdate",()=>{if(v.currentTime>5&&Math.floor(v.currentTime)%5===0)fpSaveNative()});v.addEventListener("pause",fpSaveNative);v.addEventListener("ended",fpSaveNative);v.addEventListener("error",()=>{if(fpPlaying)document.getElementById("fp-error").hidden=false});
 sec.addEventListener("click",ev=>{
  const f=fpGet(location.hash.slice(1));if(!f)return;
  const native=ev.target.closest("[data-fpnative]");if(native){const h=fpHref(f)+"/"+native.dataset.fpnative;if(location.hash===h)fpOpenNative(native.dataset.fpnative);else location.hash=h;return}
  const watch=ev.target.closest("[data-fpwatch]");if(watch){const ep=fpEpisodes(f).find(e=>e.kind==="catalog"&&e.vid===watch.dataset.fpwatch);if(ep){fpStop();odOpen(ep.vid)}return}
  if(ev.target.closest("#fp-promo")&&f.kind==="library"){fpStop();odOpenPromo(f.original);return}
  if(ev.target.closest("#fp-share")){
   const url=new URL(fpHref(f),location.href).href;
   if(navigator.share)navigator.share({title:f.name+" · JH Originals",url}).catch(()=>{});
   else if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>toast("Link copiato")).catch(()=>{});
   return
  }
  if(ev.target.closest("#fp-follow")&&f.kind==="library"){const k=f.original.key,L=ogW(),on=!L.includes(k);ogWSave(on?L.concat(k):L.filter(x=>x!==k));fpFollowPaint(f);toast(on?"Ti avvisiamo quando esce la prima puntata":"Avviso tolto")}
 });
 addEventListener("hashchange",()=>{if(!fpGet(location.hash.slice(1))){fpDeepOpened="";fpStop()}else if(!fpDeepId(location.hash.slice(1))){fpDeepOpened="";fpStop()}});
 document.addEventListener("jh-talk-update",fpRefresh);document.addEventListener("jh-quiz-update",fpRefresh);
 setTimeout(()=>{fpRefresh();fpLoad().catch(()=>{})},0);
 setInterval(()=>{fpRefresh();fpLoad().catch(()=>{})},60000);
})();
// ---- js/main/04-originals-ricerca.js ----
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
 if(!C.length){const o=ORIGINALS[0];hh.innerHTML=`<img class="hbg" alt="" src="${o.promo}.jpg" onerror="this.remove()"><div class="hsh"></div><div class="hin"><span class="hk">PROSSIMAMENTE</span><h3>Nuove produzioni originali in arrivo</h3><p>${ORIGINALS.length} format ideati e realizzati a Palermo da JH STUDIOS. Guarda i promo.</p><div class="hb"><button type="button" class="ogb big" data-orig="${esc(o.key)}"><svg width="20" height="20" aria-hidden="true"><use href="#i-play"/></svg>Apri pagina del format</button></div></div>`;return}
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
 if(soon.length)H+=`<section class="ogshelf" data-k="soon"><div class="ogsh"><div><h3>I prossimi format</h3><p>Ogni format parte da una domanda. Rispondi adesso su JH Social, prima che esca la prima puntata.</p></div></div><div class="ogsoong">${soon.map(o=>{const on=W.includes(o.key);return`<article class="ogsc"><button type="button" class="th" data-orig="${esc(o.key)}" aria-label="Apri la pagina di ${esc(o.name)}"><img loading="lazy" alt="" src="${o.promo}.jpg" onerror="this.remove()"><span class="pl" aria-hidden="true"><svg width="14" height="14"><use href="#i-play"/></svg>Apri il format ›</span></button><div><h4>${esc(o.name)}</h4><p>${esc(o.desc)}</p><strong>${esc(o.q)}</strong><div class="ogri" data-ogri="${o.tag}"></div><span class="ogsb"><a class="ogb" href="./social.html?testo=${encodeURIComponent(o.q+"\n\n\n#"+o.tag)}">Rispondi</a><button type="button" class="ogb ghost" data-ogw="${esc(o.key)}" aria-pressed="${on}">${ogWTx(on)}</button></span></div></article>`}).join("")}</div></section>`;
 const nJ=items.length;
 H=`<section class="ogshelf" data-k="case"><div class="ogsh"><h3>Le case di produzione</h3></div><div class="ogcase"><a class="ogcasa jhoffcasa" href="#jhtv-ufficiale"><img src="logo-bug.png" alt="" width="480" height="480"><strong>JH TV</strong><small>Pagina ufficiale · JH STUDIOS</small></a><a class="ogcasa" href="#apexframe"><img src="apexframe-logo-white.png" width="1056" height="288" alt="APEX FRAME" loading="lazy"><small>${A.length?n(A.length,"titolo","titoli"):"In arrivo"}</small></a><a class="ogcasa" href="#rawffame"><img src="rawffame-logo-white.webp" width="1100" height="205" alt="RAWFFAME" loading="lazy"><small>${R.length?n(R.length,"film","film"):"Primi film in arrivo"}</small></a></div></section>`+H;
 document.getElementById("ogrid").innerHTML=H;ogRisp();
 // filtri: solo quelli che hanno qualcosa dentro
 const T=!tanti?[["all","Tutto"]]:[["all","Tutto"],nJ&&["serie","JH STUDIOS"],A.length&&["apex","APEX FRAME"],R.length&&["raw","RAWFFAME"],soon.length&&["soon","Prossimamente"]].filter(Boolean),tb=document.getElementById("ogtabs");
 tb.hidden=!tanti||T.length<3;tb.innerHTML=T.map(([k,t])=>`<button type="button" data-ogf="${k}">${t}</button>`).join("");
 ogHero();ogAir();ogOut();renderOfficial();fpRefresh();const f=document.getElementById("originals").dataset.f;ogTab(T.some(t=>t[0]===f)?f:"all")}
function ogTab(f){const sec=document.getElementById("originals");sec.dataset.f=f;document.querySelectorAll("#ogtabs [data-ogf]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.ogf===f)));
 sec.querySelectorAll("[data-k]").forEach(e=>e.classList.toggle("ogoff",f!=="all"&&e.dataset.k!==f))}
(()=>{const sec=document.getElementById("originals");sec.addEventListener("click",e=>{
 const t=e.target.closest("[data-ogf]");if(t){ogTab(t.dataset.ogf);if(t.closest(".ogcase"))document.getElementById("ogtabs").scrollIntoView({block:"start"});return}
 const wb=e.target.closest("[data-ogw]");if(wb){const k=wb.dataset.ogw,L=ogW(),on=!L.includes(k);ogWSave(on?L.concat(k):L.filter(x=>x!==k));wb.setAttribute("aria-pressed",on);wb.innerHTML=ogWTx(on);toast(on?"Te lo diciamo qui su JH TV quando esce":"Avviso tolto");return}
 const wx=e.target.closest("[data-ogwx]");if(wx){ogWSave(ogW().filter(x=>x!==wx.dataset.ogwx));ogOut();return}
 const d=e.target.closest("[data-od]");if(d){odOpen(d.dataset.od);return}
 const so=e.target.closest("[data-orig]");if(so){const f=fpByKey(so.dataset.orig);if(!f)return;if(so.closest("#ogout")){ogWSave(ogW().filter(x=>x!==f.original.key));ogOut()}location.hash=fpHref(f);return}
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
 fpPut("jhoffformats",fpDirectoryCards());
}
(()=>{const sec=document.getElementById("jhtv-ufficiale");if(!sec)return;
 sec.addEventListener("click",e=>{
  if(e.target.closest("#jhoffplay")){const v=document.getElementById("jhoffspot");v.play().catch(()=>toast("Premi play sul video"));return}
  if(e.target.closest("#jhofffol")){let F={};try{F=JSON.parse(localStorage.getItem("jh_follow")||"{}")||{}}catch(x){}const k="studio:jhtv-ufficiale";if(F[k])delete F[k];else F[k]="JH TV";try{localStorage.setItem("jh_follow",JSON.stringify(F))}catch(x){}officialFollowPaint();return}
  if(e.target.closest("#jhoffshare")){const u="https://jhtv.eu/#jhtv-ufficiale";if(navigator.share)navigator.share({title:"JH TV · Pagina ufficiale",url:u}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>toast("Link copiato")).catch(()=>{});return}
  const od=e.target.closest("[data-jhoffod]");if(od){document.getElementById("jhoffspot").pause();odOpen(od.dataset.jhoffod);return}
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
 const PG=[["Diretta","#top","📺"],["Guida TV","#jhtv","🗓️"],["On Demand","#ondemand","▶"],["Originals","#originals","★"],["JH TV ufficiale","#jhtv-ufficiale","📺"],["APEX FRAME","#apexframe","🎬"],["RAWFFAME","#rawffame","🎞️"],["JH NEWS, il quotidiano","./news.html","📰"],["JH Associazioni","#associazioni","🤝"],["Community","#community","💬"],["Chi siamo","#chisiamo","ℹ️"],["Contatti","#contatti","✉️"],["Lavora con noi","#lavora","💼"],["Pubblicità","#pubblicita","📣"],...fpDefs().map(f=>[f.name,fpHref(f),"★"])];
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
// ---- js/main/05-moduli.js ----
// ================= LAVORA CON NOI =================
// I moduli (Contatti, Lavora con noi, Proponi, Pubblicità) arrivano nel pannello Admin, scheda «Contatti» (js/jhtv-contatti.js).
async function sendLead(kind,data){if(typeof window.jhSendLead!=="function")throw new Error("invio non pronto");await window.jhSendLead(kind,data)}
const LEAD_ERR="Invio non riuscito: controlla la connessione e riprova tra qualche minuto.";
/* errore di un modulo: messaggio, campo evidenziato e cursore già lì */
function modErr(f,n,t,id){f.querySelectorAll("[aria-invalid]").forEach(x=>x.removeAttribute("aria-invalid"));n.textContent=t;n.className="jnote on err";const x=id&&document.getElementById(id);if(x){x.setAttribute("aria-invalid","true");x.focus()}}
function modDone(f,d){f.querySelectorAll("[aria-invalid]").forEach(x=>x.removeAttribute("aria-invalid"));f.querySelector(".jnote").className="jnote";f.hidden=true;d.hidden=false;d.focus({preventScroll:true});d.scrollIntoView({behavior:"smooth",block:"center"})}
// ================= CONTATTI =================
const CTM={rimozione:["Togliere o correggere un video","Di che cosa si tratta? Scrivi se sei il titolare o se lo rappresenti, e se il video va tolto o corretto.","Se sei il titolare, lo togliamo entro 48 ore e ti rispondiamo via email."],problema:["Segnalare un problema","Che cosa succede, e con quale telefono, computer o televisore?","Grazie: lo controlliamo e, se serve, ti scriviamo via email."],altro:["Stampa e altre richieste","Scrivici pure.","Ti rispondiamo via email."]};
function ctSet(k){if(!CTM[k])k="altro";const $=i=>document.getElementById(i);$("ctm").value=k;$("ctll").hidden=k==="altro";$("ctmsg").placeholder=CTM[k][1];$("ctform").hidden=false;$("ctdone").hidden=true;document.querySelectorAll("[data-ctm]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.ctm===k))}
(function(){const $=i=>document.getElementById(i),f=$("ctform"),btn=$("ctsend");const note=(t,id)=>modErr(f,$("ctnote"),t,id);ctSet("rimozione");
 $("ctm").addEventListener("change",()=>ctSet($("ctm").value));$("ctagain").addEventListener("click",()=>ctSet("altro"));
 document.querySelector(".cts").addEventListener("click",e=>{const b=e.target.closest("[data-ctm]");if(!b)return;ctSet(b.dataset.ctm);f.scrollIntoView({behavior:"smooth",block:"start"})});
 f.addEventListener("submit",async e=>{e.preventDefault();if($("cthp").value)return;const k=$("ctm").value,v={tipo:"Contatti · "+CTM[k][0],nome:$("ctnome").value.trim(),mail:$("ctmail").value.trim(),link:k==="altro"?"":$("ctlink").value.trim(),msg:$("ctmsg").value.trim()};
  if(k==="rimozione"&&v.link.length<3)return note("Scrivi il titolo o incolla il link del video: ci serve per trovarlo.","ctlink");
  if(v.nome.length<2)return note("Scrivi il tuo nome o quello dell'azienda.","ctnome");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.mail))return note("Controlla l'indirizzo email: ci serve per risponderti.","ctmail");
  if(v.msg.length<10)return note("Aggiungi qualche parola in più nel messaggio.","ctmsg");
  if(!$("ctok").checked)return note("Per inviare devi accettare l'informativa sulla privacy.","ctok");
  btn.disabled=true;btn.textContent="Invio in corso…";
  try{await sendLead("contatto",v);f.reset();ctSet(k);$("ctdonet").textContent=CTM[k][2];modDone(f,$("ctdone"))}catch(err){note(LEAD_ERR)}
  btn.disabled=false;btn.textContent="Invia"});
})();
(function(){const f=document.getElementById("jform"),btn=document.getElementById("jsend"),$=id=>document.getElementById(id);
 const note=(t,id)=>modErr(f,$("jnote"),t,id);
 document.querySelector(".jrs").addEventListener("click",e=>{const b=e.target.closest("[data-jr]");if(!b)return;$("jarea").value=b.dataset.jr;jrPaint();f.scrollIntoView({behavior:"smooth",block:"start"})});
 const jrPaint=()=>document.querySelectorAll("[data-jr]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.jr===$("jarea").value));$("jarea").addEventListener("change",jrPaint);
 $("jtipo").addEventListener("change",()=>{const v=$("jtipo").value;btn.textContent=v==="Candidatura"?"Invia la candidatura":"Invia la proposta";if(v==="Partnership e sponsor")$("jarea").value="Partner e sponsor"});
 f.addEventListener("submit",async e=>{e.preventDefault();if($("jhp").value)return;
  const v={tipo:$("jtipo").value,nome:$("jnome").value.trim(),mail:$("jmail").value.trim(),tel:$("jtel").value.trim(),citta:$("jcitta").value.trim(),area:$("jarea").value,link:$("jlink").value.trim(),msg:$("jmsg").value.trim()};
  if(v.nome.length<3)return note("Scrivi nome e cognome.","jnome");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.mail))return note("Controlla l'indirizzo email.","jmail");
  if(v.link&&!/^https?:\/\/\S+\.\S+/.test(v.link))return note("Il link al portfolio deve iniziare con https://","jlink");
  if(v.msg.length<20)return note("Raccontaci qualcosa in più di te (almeno un paio di righe).","jmsg");
  if(!$("jage").checked)return note("Per candidarti devi avere almeno 18 anni.","jage");
  if(!$("jok").checked)return note("Per inviare devi accettare l'informativa sulla privacy.","jok");
  let last=0;try{last=+localStorage.getItem("jh_job_last")||0}catch(err){}
  if(Date.now()-last<300000)return note("Hai appena inviato una richiesta: aspetta qualche minuto prima della prossima.");
  btn.disabled=true;const old=btn.textContent;btn.textContent="Invio in corso…";
  try{await sendLead(v.tipo==="Partnership e sponsor"?"sponsor":"candidatura",v);
   try{localStorage.setItem("jh_job_last",Date.now())}catch(err){}f.reset();modDone(f,$("jdone"))}
  catch(err){note(LEAD_ERR)}
  btn.disabled=false;btn.textContent=old});
})();
// ================= PROPONI IL TUO PROGRAMMA: si parte dal link, il controllo del video compila il modulo =================
(function(){const $=id=>document.getElementById(id),f=$("pform"),btn=$("psend"),note=(t,id)=>modErr(f,$("pnote"),t,id);
 const vidOf=u=>{const m=String(u).match(/^\s*(?:https?:\/\/)?(?:www\.|m\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|live\/|shorts\/|embed\/))([\w-]{11})(?![\w-])/i);return m?m[1]:""};
 const fmtD=s=>{const m=Math.max(1,Math.round(s/60)),h=Math.floor(m/60);return h?h+" h"+(m%60?" "+m%60+" min":""):m+" min"};
 const fmt=()=>(f.querySelector("input[name=pfmt]:checked")||{}).value||"Format";
 let chkV="",chkRes=null,auto={};
 const look=()=>{const v=vidOf($("plink").value);$("plook").parentElement.hidden=!v;$("plook").innerHTML=`<div class="odc"><div class="th">${v?`<img alt="" src="https://i.ytimg.com/vi/${v}/mqdefault.jpg">`:""}<span class="cat">Autori indipendenti</span>${chkRes&&chkRes.d?`<span class="du">${esc(fmtD(chkRes.d))}</span>`:""}</div><b>${esc($("ptit").value.trim()||"Il titolo del programma")}</b><small>${esc(fmt())} · di ${esc($("paut").value.trim()||"te")}</small></div>`;
  const n=$("pdesc").value.length;$("pcnt").textContent=n>900?n+" caratteri su 1200":""};
 const esito=(k,t)=>{$("pchk").className=k;$("pchk").textContent=t;$("pprev").hidden=false;$("proponi").querySelector("[data-pgo]").hidden=k!=="ok"&&k!=="warn"};
 async function checkVid(){const v=vidOf($("plink").value);if(v===chkV)return;chkV=v;chkRes=null;$("pvid").replaceChildren();look();
  if(!v){$("pprev").hidden=true;return}
  esito("wait","Controllo il video…");let r={err:-1};
  try{await ytApi();if(chkV!==v)return;r=await window.jhReadVideo($("pvid"),v)}catch(e){}
  if(chkV!==v)return;chkRes=r;
  if(r.err===101||r.err===150)esito("bad","Così no: il video non si può vedere fuori da YouTube. In YouTube Studio apri Dettagli, Mostra altro e attiva «Consenti incorporamento». Poi premi di nuovo Controlla.");
  else if(r.err===100)esito("bad","Così no: il video è privato o non esiste più. Rendilo pubblico o non in elenco, poi premi di nuovo Controlla.");
  else if(r.err)esito("warn","Non riesco a controllarlo adesso. Puoi proporlo lo stesso: lo guarda la redazione.");
  else{const inTv=(LIB||[]).some(it=>it.vid===v);
   if(inTv)esito("warn","Questo video è già su JH TV. Se è tuo, puoi proporci un altro programma.");
   else if(r.d<600||r.d>7200)esito("warn","Si può trasmettere, ma dura "+fmtD(r.d)+": di solito cerchiamo puntate da 10 minuti a 2 ore. Se è un trailer, va benissimo.");
   else esito("ok","Sì, può andare in onda. Dura "+fmtD(r.d)+".");
   /* riempie solo i campi vuoti o già compilati da qui */
   [["ptit",(r.pulito||"").slice(0,80)],["paut",(r.author||"").slice(0,60)],["pcan",(r.author||"").slice(0,100)]].forEach(x=>{const el=$(x[0]);if(x[1]&&(!el.value||el.value===auto[x[0]])){el.value=x[1];auto[x[0]]=x[1]}});save()}
  look()}
 let to=null;$("plink").addEventListener("input",()=>{clearTimeout(to);$("plink").removeAttribute("aria-invalid");save();to=setTimeout(checkVid,500)});
 $("plink").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();$("pchkb").click()}});
 $("pchkb").addEventListener("click",()=>{clearTimeout(to);if(!vidOf($("plink").value)){$("pvid").replaceChildren();chkV="";esito("bad","Incolla il link di un video YouTube, per esempio https://youtu.be/…");$("plink").focus();return}chkV="";checkVid()});
 $("proponi").querySelector("[data-pgo]").addEventListener("click",()=>{f.scrollIntoView({behavior:"smooth",block:"start"});setTimeout(()=>f.querySelector("input[name=pfmt]:checked").focus({preventScroll:true}),450)});
 const DK="jh_prop_draft",FIELDS=["ptit","pgen","plink","pdur","pdesc","pmorel","paut","pmail","pcan"];
 const save=()=>{try{const o={fmt:fmt()};FIELDS.forEach(k=>o[k]=$(k).value);localStorage.setItem(DK,JSON.stringify(o));$("pdraft").textContent="Bozza salvata su questo dispositivo"}catch(e){}};
 let ripresa=false;try{const o=JSON.parse(localStorage.getItem(DK)||"null");if(o){FIELDS.forEach(k=>{if(o[k])$(k).value=o[k]});const r=f.querySelector('input[name=pfmt][value="'+o.fmt+'"]');if(r)r.checked=true;ripresa=!!o.plink;if(o.ptit)$("pdraft").textContent="Abbiamo ripreso la tua bozza"}}catch(e){}
 /* il video della bozza si ricontrolla quando si apre la pagina, non a ogni visita del sito */
 const riprendi=()=>{if(ripresa&&location.hash==="#proponi"){ripresa=false;setTimeout(checkVid,1200)}};window.addEventListener("hashchange",riprendi);riprendi();
 f.addEventListener("input",()=>{save();look()});look();
 function propMine(){let my=[];try{my=JSON.parse(localStorage.getItem("jh_prop_my")||"[]")}catch(e){}const box=$("pmine");box.hidden=!my.length;
  const live=new Set((LIB||[]).map(it=>it.vid));$("pminel").innerHTML=my.map(m=>{const on=m.vid&&live.has(m.vid),d=new Date(m.at);return`<li><b>${esc(m.t)}</b><span class="${on?"on":""}">${on?`È su JH TV. <a href="#guarda/${esc(m.vid)}">Guardalo</a>`:"Inviata il "+d.getDate()+"/"+(d.getMonth()+1)+", in valutazione"}</span></li>`}).join("")}
 setTimeout(propMine,1500);setInterval(propMine,60000);
 function showcase(){try{if(!LIB)return;const A=LIB.filter(it=>odCatOf(it)==="autori");const box=$("pshow");if(!A.length){box.hidden=true;return}box.hidden=false;const p=odProg();$("pshowr").innerHTML=A.slice().reverse().map(it=>odCard(it,p)).join("")}catch(e){}}
 $("pshowr").addEventListener("click",e=>{const b=e.target.closest("[data-od]");if(b)odOpen(b.dataset.od)});setInterval(showcase,5000);setTimeout(showcase,1500);
 $("pagain").addEventListener("click",()=>{$("pdone").hidden=true;f.hidden=false;$("plink").scrollIntoView({behavior:"smooth",block:"center"});setTimeout(()=>$("plink").focus({preventScroll:true}),450)});
 f.addEventListener("submit",async e=>{e.preventDefault();if($("php").value)return;
  const g=k=>$(k).value.trim(),v={tit:g("ptit"),gen:$("pgen").value,aut:g("paut"),mail:g("pmail"),vid:vidOf($("plink").value),can:g("pcan"),dur:g("pdur"),desc:g("pdesc")},err=chkRes&&chkRes.err;$("plink").removeAttribute("aria-invalid");
  const alLink=t=>{note(t,"plink");$("plink").scrollIntoView({behavior:"smooth",block:"center"});esito("bad",t)};
  if(!v.vid)return alLink("Manca il video: incolla qui il link YouTube di una puntata o del trailer.");
  if([100,101,150].includes(err))return alLink($("pchk").textContent);
  if(v.tit.length<2)return note("Scrivi il titolo del programma.","ptit");
  if(v.desc.length<30)return note("Raccontaci qualcosa in più del programma: bastano un paio di righe.","pdesc");
  if(v.aut.length<2)return note("Scrivi il tuo nome o nome d'arte.","paut");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.mail))return note("Controlla l'indirizzo email: ci serve per risponderti.","pmail");
  if(!$("prights").checked)return note("Per proporre un programma devi dichiarare di averne i diritti.","prights");
  if(!$("page").checked)return note("Per proporre un programma devi avere almeno 18 anni.","page");
  let last=0;try{last=+localStorage.getItem("jh_prop_last")||0}catch(x){}
  if(Date.now()-last<300000)return note("Hai appena inviato una proposta: aspetta qualche minuto prima della prossima.");
  btn.disabled=true;btn.textContent="Invio in corso…";
  const extra=$("pmorel").value.split(/\s+/).map(vidOf).filter(Boolean).slice(0,5).map(x=>"https://youtu.be/"+x);
  const chk=chkRes&&chkRes.d?"ok, "+fmtD(chkRes.d):"non controllato";
  const msg="PROGRAMMA: "+v.tit+"\nFormato: "+fmt()+"\nGenere: "+v.gen+"\nCanale: "+(v.can||"-")+"\nPuntate: "+(v.dur||"-")+"\nControllo video: "+chk+(extra.length?"\nAltre puntate: "+extra.join(" "):"")+"\nDiritti dichiarati: sì\n\n"+v.desc;
  try{await sendLead("programma",{tipo:"Proposta di programma (autore indipendente)",nome:v.aut,mail:v.mail,area:v.gen,link:"https://youtu.be/"+v.vid,msg});
   try{localStorage.setItem("jh_prop_last",Date.now());localStorage.removeItem(DK);const my=JSON.parse(localStorage.getItem("jh_prop_my")||"[]");my.unshift({t:v.tit,f:fmt(),at:Date.now(),vid:v.vid});localStorage.setItem("jh_prop_my",JSON.stringify(my.slice(0,8)))}catch(x){}
   f.reset();$("plink").value="";chkV="";chkRes=null;auto={};$("pvid").replaceChildren();$("pprev").hidden=true;$("pdraft").textContent="";look();propMine();modDone(f,$("pdone"))}
  catch(x){note(LEAD_ERR)}
  btn.disabled=false;btn.textContent="Invia la proposta"});
})();
document.querySelectorAll('.menu .more a').forEach(a=>a.addEventListener('click',()=>a.closest('details').removeAttribute('open')));
// ================= PUBBLICITÀ: modulo breve, formati che scelgono il modulo =================
(function(){const f=document.getElementById("aform"),btn=document.getElementById("asend"),$=id=>document.getElementById(id),pg=document.getElementById("pubblicita");
 const note=(t,ok)=>{const n=$("anote");n.textContent=t;n.className="jnote on "+(ok?"ok":"err")};
 const toForm=()=>{if(!f.hidden){f.scrollIntoView({behavior:"smooth",block:"start"});setTimeout(()=>$("aaz").focus({preventScroll:true}),450)}else $("advdone").scrollIntoView({behavior:"smooth",block:"center"})};
 pg.addEventListener("click",e=>{if(e.target.closest("[data-advgo]")){toForm();return}
  const c=e.target.closest("[data-afmt]");if(c){$("afor").value=c.dataset.afmt;fmtPaint();toForm();return}
  if(e.target.closest("[data-advnew]")){$("advdone").hidden=true;f.hidden=false;toForm()}});
 const fmtPaint=()=>pg.querySelectorAll("[data-afmt]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.afmt===$("afor").value));$("afor").addEventListener("change",fmtPaint);
 /* «Prova il tuo spot»: anteprima nelle pause, come sponsor e su JH NEWS; l'idea si allega alla richiesta */
 const pv=$("advpv"),W={spot:"Spot nelle pause",offerto:"Programma offerto da",news:"Sito e canali social"},WT={spot:"Pausa in TV",offerto:"Offerto da",news:"JH NEWS"};let col="#ff6600",colN="Arancione",idea="";
 const pvPaint=()=>{$("advpn").textContent=$("advn").value.trim()||"Il tuo nome";$("advpf").textContent=$("advf").value.trim()||"La tua frase, breve e chiara";pv.style.setProperty("--c",col);
  const n=parseInt(col.slice(1),16);pv.style.setProperty("--t",((n>>16)*.299+(n>>8&255)*.587+(n&255)*.114)>125?"#0b0b0b":"#fff")};pvPaint();["advn","advf"].forEach(i=>$(i).addEventListener("input",pvPaint));
 pg.querySelector(".advlab").addEventListener("click",e=>{const w=e.target.closest("[data-advw]"),c=e.target.closest("[data-advc]");
  if(w){pv.dataset.w=w.dataset.advw;pg.querySelectorAll("[data-advw]").forEach(x=>x.setAttribute("aria-pressed",x===w))}
  if(c){col=c.dataset.advc;colN=c.getAttribute("aria-label");pg.querySelectorAll("[data-advc]").forEach(x=>x.setAttribute("aria-pressed",x===c));pvPaint()}
  if(e.target.closest("#advuse")){const n=$("advn").value.trim(),t=$("advf").value.trim();if(!n){$("advn").focus();toast("Scrivi prima il nome della tua attività");return}
   $("aaz").value=n;$("afor").value=W[pv.dataset.w];fmtPaint();idea="Idea: "+WT[pv.dataset.w]+(t?", «"+t+"»":"")+", colore "+colN.toLowerCase();$("advidea").textContent=idea;$("advidea").hidden=false;
   f.hidden=false;$("advdone").hidden=true;f.scrollIntoView({behavior:"smooth",block:"start"});setTimeout(()=>$("aref").focus({preventScroll:true}),450)}});
 // numeri veri del catalogo
 const cat=()=>{if(!LIB||!LIB.length)return setTimeout(cat,2000);const li=$("advCat");li.querySelector("b").textContent=LIB.filter(x=>x.on!==false).length;li.hidden=false};cat();
 f.addEventListener("submit",async e=>{e.preventDefault();if($("ahp").value)return;
  const v={az:$("aaz").value.trim(),ref:$("aref").value.trim(),mail:$("amail").value.trim(),tel:$("atel").value.trim(),fo:$("afor").value,bud:$("abud").value,site:$("asite").value.trim(),msg:$("amsg").value.trim()};
  const bad=(id,t)=>{const el=$(id);if(el.closest("details"))el.closest("details").open=true;modErr(f,$("anote"),t,id)};
  if(v.az.length<2)return bad("aaz","Scrivi il nome della tua azienda o attività.");
  if(v.ref.length<2)return bad("aref","Scrivi il tuo nome.");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.mail))return bad("amail","Controlla l'indirizzo email: ti rispondiamo lì.");
  if(v.site&&!/^https?:\/\/\S+\.\S+/.test(v.site))return bad("asite","Il sito deve iniziare con https://");
  let last=0;try{last=+localStorage.getItem("jh_adv_last")||0}catch(err){}
  if(Date.now()-last<300000)return note("Hai appena inviato una richiesta: aspetta qualche minuto prima della prossima.");
  btn.disabled=true;const old=btn.textContent;btn.textContent="Invio in corso…";
  const msg="AZIENDA: "+v.az+"\nFormato: "+v.fo+"\nBudget: "+v.bud+(idea?"\n"+idea:"")+(v.msg?"\n\n"+v.msg:"");
  try{await sendLead("sponsor",{tipo:"Pubblicità e sponsor",nome:v.ref,mail:v.mail,tel:v.tel,area:v.fo,link:v.site,msg});
   try{localStorage.setItem("jh_adv_last",Date.now())}catch(err){}
   $("advdonet").textContent="Grazie "+v.ref.split(" ")[0]+"! Ti scriviamo a "+v.mail+" con una proposta per «"+v.az+"».";
   f.reset();idea="";$("advidea").hidden=true;fmtPaint();modDone(f,$("advdone"))}
  catch(err){note(LEAD_ERR)}
  btn.disabled=false;btn.textContent=old});
})();
// ---- js/main/06-grafiche-news.js ----
// --- Breaking News dalla Regia (scheda "Breaking") ---
let BRK=null,brkPending=false;
const BRKT={"ULTIM'ORA":{c:"red",lab:"ULTIM'ORA",big:"ULTIM'ORA",video:1},"EDIZIONE STRAORDINARIA":{c:"red",lab:"EDIZIONE STRAORDINARIA",big:"EDIZIONE STRAORDINARIA",video:1,long:1},"COMUNICAZIONE":{c:"brand",lab:"COMUNICAZIONE",big:"COMUNICAZIONE IMPORTANTE",video:0}};
function brkType(t){t=String(t||"").toUpperCase().replace(/[’`]/g,"'");if(/STRAORD/.test(t))return BRKT["EDIZIONE STRAORDINARIA"];if(/COMUNIC|AVVISO|INFO/.test(t))return BRKT.COMUNICAZIONE;return BRKT["ULTIM'ORA"]}
async function loadBreaking(){try{const r=await fetch("https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet=Breaking&headers=1&t="+Date.now());if(!r.ok)return;const t=await r.text();if(/^\s*</.test(t))return;
 const row=(parseCSV(t)[1]||[]).map(x=>String(x||"").trim());const expAt=(()=>{const m=String(row[5]||"").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\D+(\d{1,2})[:.](\d{2}))?/);return m?new Date(+m[3],+m[2]-1,+m[1],m[4]?+m[4]:23,m[5]?+m[5]:59).getTime():0})();
 const on=/^(s[iì]|si|yes|on|1|x)$/i.test(row[0]||"")&&!!row[1]&&!(expAt&&Date.now()>expAt);
 let nb=null;if(on){nb={title:row[1],text:row[2]||"",ty:brkType(row[3]),link:/^https?:\/\//i.test(row[4]||"")?row[4]:""};
  let at=0;try{const k="jh_brk_at",o=JSON.parse(localStorage.getItem(k)||"{}");if(o.t===nb.title)at=o.at;else{at=Date.now();localStorage.setItem(k,JSON.stringify({t:nb.title,at}))}}catch(e){at=Date.now()}nb.at=at}
 if(CRV.breaking){const b=CRV.breaking;nb={title:b.title,text:b.text||"",ty:brkType(b.tipo),link:/^https?:\/\//i.test(b.link||"")?b.link:"",at:b.ts}}
 const was=BRK?BRK.title+"|"+BRK.text+"|"+BRK.ty.lab:"",now_=nb?nb.title+"|"+nb.text+"|"+nb.ty.lab:"";
 if(was===now_)return;const fresh=nb&&(!BRK||BRK.title!==nb.title);BRK=nb;drawBrk();
 if(fresh&&document.hidden){if(avvOn())notif("JH TV · "+nb.ty.lab,{body:nb.title,icon:"icon.png",tag:"jh-brk",data:{url:"./?ch=news#top"}});}
 if(fresh&&playing&&(mode==="prog"||mode==="filler")){brkPending=true;transition()}}catch(e){}}
const brkTime=()=>{if(!BRK||!BRK.at)return"";const d=new Date(BRK.at);return"ore "+hhmm(d.getHours()*60+d.getMinutes())};
function brkHTML(){if(!BRK)return"";const tk=(BRK.text||BRK.title)+"  ·  "+CHS[CH].name+"  ·  ";return`<div class="brk on ${BRK.ty.c}" aria-live="polite"><div class="bt"><span class="tag"><i></i>${esc(BRK.ty.lab)}</span><span class="ttl">${esc(BRK.title)}</span><span class="btm">${esc(brkTime())}</span></div><div class="tk"><span style="--d:${Math.max(14,Math.round(tk.length*0.28))}s">${esc(tk+tk)}</span></div></div>`}
function brkCard(after){if(!BRK){after();return}killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");const T=BRK.ty,ms=T.long?9000:6500;
 tv.innerHTML=`<div class="bkc ${T.c}" role="alert" aria-label="${esc(T.lab)}: ${esc(BRK.title)}"><div class="bkbars"><i></i><i></i></div><div class="bkg"></div>
  <div class="bktop"><img src="${BUG}" alt="${esc(CHS[CH].name)}"><span class="bklab"><i></i>${esc(T.big)}</span><span class="bktime">${esc(brkTime())}</span></div>
  <div class="bkmain"><h2>${esc(BRK.title)}</h2>${BRK.text?`<p>${esc(BRK.text)}</p>`:""}</div>
  <div class="bkfoot"><span>${esc(CHS[CH].name)} · Redazione</span><span>Tra poco riprendono i programmi</span></div><div class="idbar"><i></i></div></div><button class="skip" data-skip="1">Riprendi ›</button>${sndBtn()}`;
 tv.querySelector(".idbar i").style.animationDuration=ms+"ms";updNow();let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);after()};const tm=setTimeout(go,ms);skipFn=go}
function drawBrk(){tv.querySelectorAll(".brk,.pbrk").forEach(e=>e.remove());tv.classList.remove("hasbrk");const yt=tv.classList.contains("yt");tv.classList.toggle("brkon",!!(BRK&&yt&&mode==="prog"));
 if(BRK&&yt&&mode==="prog"){const pc=tv.querySelector(".pctl");const tk=(BRK.title+(BRK.text?" — "+BRK.text:""))+"   ·   ";if(pc){const tx=pc.querySelector(".ptxt");const h=`<div class="pbrk ${BRK.ty.c}" role="status" aria-live="polite"><span class="ptag"><i></i>${esc(BRK.ty.lab)}</span><span class="pmq"><span style="--d:${Math.max(16,Math.round(tk.length*0.3))}s">${esc(tk+tk)}</span></span></div>`;if(tx)tx.insertAdjacentHTML("afterend",h);else pc.insertAdjacentHTML("beforeend",h)}}
 else if(BRK&&mode==="filler")tv.insertAdjacentHTML("beforeend",brkHTML());
 const bar=document.getElementById("brkbar");if(bar){bar.classList.toggle("on",!!BRK);bar.className="brkbar"+(BRK?" on "+BRK.ty.c:"");if(BRK){bar.querySelector("b").innerHTML="<i></i>"+esc(BRK.ty.lab);bar.querySelector("span").textContent=BRK.title;const tm=bar.querySelector("time");if(tm)tm.textContent=brkTime();const a=bar.querySelector("a");if(a){a.hidden=!BRK.link;if(BRK.link)a.href=BRK.link}}}}
setInterval(loadBreaking,30000);loadBreaking();
async function loadRegia(){try{const r=await fetch(CSV+"&t="+Date.now());if(!r.ok)return;const t=await r.text();if(/^\s*</.test(t))return;
 const rows=jhByName(parseCSV(t),JH_COLS.palinsesto,"Palinsesto");if(rows.length<2)return;RAW=rows;fromSheet=true;try{if(LIB)odxRefresh()}catch(e){}refreshPal()}catch(e){}}
function refreshPal(){const p=buildToday();if(!p.length)return;const changed=JSON.stringify(p)!==JSON.stringify(PAL);PAL=p;
 if(changed){renderPal();if(!playing)poster();else if((mode==="prog"||mode==="filler")&&slot().key!==curKey)transition()}}

const tv=document.getElementById("tv"),box=document.getElementById("tvbox"),now=document.getElementById("now"),fsb=document.getElementById("fs"),hint=document.getElementById("hint");
// --- Guida TV dentro il player: Ora / A seguire / Stasera ---
let gT=null;
const tvFocus=()=>!!(document.fullscreenElement||document.webkitFullscreenElement||document.documentElement.classList.contains("pfs")||document.body.classList.contains("watching"));
function guideItems(){const s=slot(),out=[];
 if(!s.gap)out.push({lab:"Ora",at:"fino alle "+s.nextAt,p:s.p,cur:true,pct:s.pct});
 const nx=s.next;if(nx)out.push({lab:s.gap?"Tra poco":"A seguire",at:s.nextAt,p:nx});
 const tp=primeTonight();
 if(tp&&tp!==s.p&&tp!==nx)out.push({lab:"Stasera",at:tp[0],p:tp});
 else{const L=PAL.filter(x=>x[5]>=0);const i=L.indexOf(nx);const af=i>=0?L[i+1]:null;if(af)out.push({lab:"Più tardi",at:af[0],p:af})}
 return out}
function guideHTML(){return`<div class="tvg" role="dialog" aria-label="Guida TV">${guideItems().map(g=>`<div class="gc${g.cur?" cur":""}">${g.p[3]?`<img class="gth" alt="" src="https://i.ytimg.com/vi/${esc(g.p[3])}/mqdefault.jpg">`:""}<small>${esc(g.lab)}<span>${esc(g.at)}</span></small><b>${esc(g.p[1])}</b><i>${esc(g.p[2]||"JH TV")}</i>${g.cur?`<div class="gp"><em style="width:${Math.round(g.pct)}%"></em></div>`:""}</div>`).join("")}<button class="gall" data-gall="1">Palinsesto completo ›</button></div>`}
function guideTimer(){clearTimeout(gT);gT=setTimeout(closeGuide,10000)}
function openGuide(){try{if(typeof pdToggle==="function"){if(pdOpen!=="guide")pdToggle("guide",true);pdp.scrollIntoView({block:"nearest",behavior:"smooth"});return}}catch(e){}if(mode!=="prog"&&mode!=="filler")return;tv.querySelectorAll(".tvg,.tvhint").forEach(e=>e.remove());tv.insertAdjacentHTML("beforeend",guideHTML());tv.classList.add("guide");guideTimer();try{localStorage.setItem("jh_guide_seen","1")}catch(e){}}
function closeGuide(){clearTimeout(gT);const g=tv.querySelector(".tvg");tv.classList.remove("guide");if(g){g.classList.add("out");setTimeout(()=>g.remove(),260)}}
function toggleGuide(){tv.querySelector(".tvg:not(.out)")?closeGuide():openGuide()}
setInterval(()=>{const g=tv.querySelector(".tvg:not(.out)");if(g){const n=document.createElement("div");n.innerHTML=guideHTML();g.innerHTML=n.firstElementChild.innerHTML}},15000);
let tY=null,tX=null;
tv.addEventListener("touchstart",e=>{if(e.touches.length!==1){tY=null;return}tY=e.touches[0].clientY;tX=e.touches[0].clientX},{passive:true});
tv.addEventListener("touchend",e=>{if(tY==null)return;const t=e.changedTouches[0],dy=t.clientY-tY,dx=t.clientX-tX;tY=null;
 if(Math.abs(dy)<45||Math.abs(dx)>Math.abs(dy))return;if(mode!=="prog"&&mode!=="filler")return;
 if(dy<0)openGuide();else closeGuide()},{passive:true});
function guideHint(){if(document.documentElement.classList.contains("tvmode"))return;let seen=false;try{seen=!!localStorage.getItem("jh_guide_seen")}catch(e){}if(seen||!tvFocus()||(mode!=="prog"&&mode!=="filler"))return;
 tv.querySelectorAll(".tvhint").forEach(e=>e.remove());tv.insertAdjacentHTML("beforeend",`<div class="tvhint">${matchMedia("(hover:none)").matches?"Scorri in su per la Guida TV":"Premi G o ↑ per la Guida TV"}</div>`);setTimeout(()=>{const h=tv.querySelector(".tvhint");if(h)h.remove()},4200)}
document.addEventListener("fullscreenchange",()=>setTimeout(guideHint,600));document.addEventListener("webkitfullscreenchange",()=>setTimeout(guideHint,600));
new MutationObserver(()=>{if(document.body.classList.contains("watching"))setTimeout(guideHint,600)}).observe(document.body,{attributes:true,attributeFilter:["class"]});
let playing=false,mode="off",intro=false,curKey="",player=null,lock=null,muted=true;
// "Il tuo spot qui": sotto il player (mai sopra il video) solo durante le pause pubblicitarie
{const ad=document.getElementById("adslot");if(ad){const upd=()=>{ad.hidden=!(playing&&(String(curKey).includes(SPOT.vid)||tv.querySelector(".bmp.open,video.promo")))};
 new MutationObserver(upd).observe(tv,{childList:true});setInterval(upd,1000)}}
const muteB=document.getElementById("mute"),nowsub=document.getElementById("nowsub"),pbar=document.getElementById("pbar");
const sndBtn=()=>muted?`<button class="snd" data-snd="1">🔊 Attiva audio</button>`:"";
const mini=`<button class="mbtn mup" data-up="1" aria-label="Torna al player">↑</button><button class="mbtn msl" data-slim="1" aria-label="Riduci a barra">‒</button><button class="mbtn mx" data-x="1" aria-label="Chiudi">✕</button>`;
async function wake(on){try{if(on&&!lock&&navigator.wakeLock){lock=await navigator.wakeLock.request("screen");lock.addEventListener("release",()=>{lock=null})}else if(!on&&lock){await lock.release();lock=null}}catch(e){}}
let apiP=null;const ytApi=()=>apiP||(apiP=new Promise(res=>{if(window.YT&&YT.Player)return res();window.onYouTubeIframeAPIReady=res;const s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";document.head.appendChild(s)}));
let playerEpoch=0;
function killPlayer(){playerEpoch++;const old=player;player=null;try{old&&old.destroy()}catch(e){}}
function credit(s){const el=document.getElementById("credit");if(formatIs(s.p)){el.textContent="JH ORIGINALS · Produzione JH STUDIOS";return}if(quizIs(s.p)){el.textContent="LA SFIDA · Originale JH STUDIOS · Soluzioni nella prossima puntata";return}if(talkIs(s.p)){el.textContent="Puntata originale JH TALK SHOW · Fonti nell’archivio";return}if(tgIs(s.p)){el.textContent="Servizi originali JH NEWS · Fonti verificate dalla redazione";return}const m=String(s.p[2]||"").match(/da (.+)$/);el.textContent=m?"Video di "+m[1]+" · tutti i diritti appartengono al canale":"I diritti di video e film appartengono ai rispettivi canali."}
function label(s){credit(s);now.textContent="● IN DIRETTA · "+s.p[1]+(s.p[2]?" — "+s.p[2]:"");updNow()}
function updNow(){const st=oaState(),s=st.s,w=st.w,fine=w?hhmm(oaMin(Math.round(w.a))):s.nextAt;nowsub.textContent=mode==="prog"||mode==="filler"||mode==="intro"?"Fino alle "+fine+" · A seguire: "+(st.ups[0]||s.up)[1]:"In onda ora: "+s.p[1]+" · fino alle "+fine;pbar.style.width=(w?w.pct:s.pct).toFixed(1)+"%"}
function setMute(m){muted=m;muteB.textContent=m?"🔇":"🔊";muteB.setAttribute("aria-label",m?"Attiva audio (M)":"Togli audio (M)");muteB.classList.toggle("on",!m);
 const v=tv.querySelector("video");if(v){v.muted=m;if(!m)v.play().catch(()=>{})}
 try{if(player&&player.unMute){if(m)player.mute();else{player.unMute();player.setVolume(VOL||100)}}}catch(e){}
 const b=tv.querySelector(".snd");if(b&&!m)b.remove();const vm=tv.querySelector("[data-vm]");if(vm){vm.innerHTML=m?'🔇<span class="vmt">Attiva audio</span>':"🔊";vm.classList.toggle("vmon",m);vm.setAttribute("aria-label",m?"Attiva audio (M)":"Togli audio (M)")}tv.classList.toggle("muted",m)}
function poster(){killPlayer();mode="off";tv.classList.remove("yt","hasbrk");playing=false;const s=slot();setMini(false);hint.hidden=true;
 tv.innerHTML=`<video class="pbg" src="logo_animato_3d.mp4" autoplay loop muted playsinline aria-hidden="true"></video><img class="pl" src="logo.png" alt="JH TV"><div class="live">● LIVE</div><small>In onda ora · ${esc(s.p[0])}</small><h2>${esc(s.p[1])}</h2>${(()=>{const tp=primeTonight();return tp&&tp!==s.p?`<span class="tonight">Stasera alle <b>${esc(tp[0])}</b> · ${esc(tp[1])}</span>`:""})()}<button class="play" data-go="1">▶ Guarda JH TV</button>`;
 now.textContent="JH TV";updNow();wake(false)}
function clip(src,after,label2,extra){killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");tv.innerHTML=`<video class="intro" src="${src}" autoplay playsinline${muted?" muted":""}></video>${extra||""}<button class="skip" data-skip="1">${label2}</button>${sndBtn()}`;updNow();
 const v=tv.querySelector("video");v.muted=muted;v.addEventListener("playing",()=>{autoTry=false},{once:true});let done=false;const go=()=>{if(done||!tv.contains(v))return;done=true;after()};v.addEventListener("ended",go);v.addEventListener("error",go);v.play().catch(()=>{if(!v.muted){setMute(true);v.play().catch(go)}else if(autoTry){autoTry=false;poster()}else go()});skipFn=go}
let autoTry=false;
let skipFn=null;
const isXmas=()=>{const d=new Date();return d.getMonth()===11||(d.getMonth()===0&&d.getDate()<=6)};
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return new Date(y,mo-1,da)}
const isEaster=()=>{const d=new Date(),e=easter(d.getFullYear());const diff=(d-e)/864e5;return diff>=-7&&diff<=2};
const sigla=()=>isXmas()?"sigla_natale_jh_tv.mp4":isEaster()?"sigla_pasqua.mp4":"sigla_jh_tv.mp4";
const isEvent=p=>/^\s*(evento|speciale|diretta)\b/i.test(String(p&&p[1]||""))&&!/natale/i.test(p[1]);
const isPrime=p=>p&&p[5]>=1200&&p[5]<=1260;

/* ===== Identità grafica: "Ora in onda", presentazione del programma che sta iniziando ===== */
function identHTML(s,short){const p=s.p,it=(LIB||[]).find(x=>x.vid===p[3])||{};const st=hhmm(((p[5]%1440)+1440)%1440);const t=String(p[1]||"").replace(/^(🎄|✝)\s*/,"").replace(/^Replica · /,"");
 const rep=/^Replica · /.test(p[1]);const lab=p[7]?"IN DIRETTA":rep?"REPLICA":"ORA IN ONDA";const meta=[it.gen||(p[7]?"Diretta":""),st+" – "+s.nextAt,p[6]?Math.round(p[6]/60)+" min":"",vmOf(p[3])?"VM 14":""].filter(Boolean);
 const th=(()=>{try{const dn=new Date().getDay();if(CH!=="jhtv")return CHS[CH].name;if(specialName(new Date(),CH))return specialName(new Date(),CH);if(isPrime(p))return dn===0?"Il film della domenica":(THEMES[dn]||["Prima serata"])[0];return fasciaName()}catch(e){return""}})();
 const nx=s.up&&!isSpot(s.up)?s.up:null;
 return`<div class="idn${short?" short":""}${chCls()}" role="status" aria-live="polite" aria-label="${lab}: ${esc(t)}">
 ${p[3]?`<div class="idbg" style="background-image:url(https://i.ytimg.com/vi/${esc(p[3])}/hqdefault.jpg)"></div>`:""}<div class="idsweep"></div>
 <div class="idtop"><img src="${BUG}" alt="JH TV"><span class="idlab"><i></i>${lab}</span>${th?`<span class="idth">${esc(th)}</span>`:""}</div>
 <div class="idmain">${p[3]?`<div class="idthumb"><img alt="" src="https://i.ytimg.com/vi/${esc(p[3])}/mqdefault.jpg" onerror="this.parentNode.remove()"></div>`:""}<div class="idtxt"><h2>${esc(t)}</h2>${p[2]?`<p>${esc(p[2])}</p>`:""}<div class="idmeta">${meta.map(m=>`<span${m==="VM 14"?' class="vm"':""}>${esc(m)}</span>`).join("")}</div></div></div>
 ${nx?`<div class="idnext"><small>A SEGUIRE</small><b>${esc(s.upAt||s.nextAt)} · ${esc(String(nx[1]).replace(/^(🎄|✝)\s*/,""))}</b></div>`:""}
 <div class="idbar"><i></i></div></div>`}
function ident(after,short){const s=slot();if(!s||s.gap||!s.p||isSpot(s.p)){after();return}killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");
 const ms=short?3500:5500;tv.innerHTML=identHTML(s,short)+`<button class="skip" data-skip="1">Guarda ›</button>${sndBtn()}`;tv.querySelector(".idbar i").style.animationDuration=ms+"ms";updNow();
 let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);after()};const tm=setTimeout(go,ms);skipFn=go}

/* ===== Identità grafica: bumper di apertura e chiusura della pubblicità ===== */
function adBumper(kind,after){killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");let nx=null,at="";try{const N=tpNext();nx=N.p;at=N.at}catch(e){}
 const n=new Date(),m=n.getHours()*60+n.getMinutes();const started=nx&&kind==="close"&&nx[5]<=m+0.5;
 const t=nx?String(nx[1]).replace(/^(🎄|✝)\s*/,""):"";
 const sub=kind==="open"?(t?`<small>DOPO LA PUBBLICITÀ</small><b>${esc(t)}</b>`:""):(t?`<small>${started?"ORA IN ONDA":"TRA POCO · ALLE "+esc(at)}</small><b>${esc(t)}</b>`:"");
 tv.innerHTML=`<div class="bmp ${kind}${chCls()}" role="status" aria-live="polite" aria-label="${kind==="open"?"Pubblicità":"Si ritorna su "+esc(CHS[CH].name)}">
  <div class="bmst"><i></i><i></i><i></i></div>
  <div class="bmc"><img src="${BUG}" alt="${esc(CHS[CH].name)}"><h2>${kind==="open"?"PUBBLICITÀ":"SI RITORNA"}</h2><p>${kind==="open"?"Restate con noi":"su "+esc(CHS[CH].name)}</p></div>
  ${sub?`<div class="bmn">${sub}</div>`:""}</div>${sndBtn()}`;updNow();
 let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);after()};const tm=setTimeout(go,kind==="open"?3200:3000);skipFn=go}

/* ===== Identità grafica: Countdown per gli eventi ===== */
let evCdKey="";
const isEv=p=>!!p&&!isSpot(p)&&!/^Intervallo/.test(p[2]||"")&&(isEvent(p)||!!p[7]);/* i riempitivi dello speciale non sono un evento */
function evLabel(p){return p[7]?"IN DIRETTA":/^\s*speciale/i.test(p[1])?"SPECIALE":"EVENTO"}
function evClean(t){return String(t||"").replace(/^(🎄|✝)\s*/,"").replace(/^\s*(evento|speciale|diretta)\s*[:·\-–]\s*/i,"")}
function nextEvent(ch){ch=ch||CH;const now=Date.now();try{for(let dd=0;dd<8;dd++){const d=new Date();d.setDate(d.getDate()+dd);d.setHours(0,0,0,0);const L=buildToday(d,ch);
 for(const p of L){if(!isEv(p))continue;const at=d.getTime()+p[5]*60000;const end=at+(p[6]||1200)*1000;if(end>now)return{p,at,end,live:at<=now,dd}}}}catch(e){}return null}
function evCount10(p,after){killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");const t=evClean(p[1]);
 tv.innerHTML=`<div class="evc${chCls()}" role="timer" aria-live="assertive" aria-label="${esc(evLabel(p))}: ${esc(t)} sta per iniziare"><div class="evrays"></div>
  <div class="evtop"><img src="${BUG}" alt=""><span class="evlab"><i></i>${esc(evLabel(p))}</span></div>
  <div class="evnum"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" class="bgc"/><circle cx="50" cy="50" r="46" class="fgc" pathLength="100"/></svg><b>10</b></div>
  <div class="evtitle"><small>STA PER INIZIARE</small><h2>${esc(t)}</h2></div></div><button class="skip" data-skip="1">Salta ›</button>${sndBtn()}`;updNow();
 let n=10,done=false;const b=tv.querySelector(".evnum b"),c=tv.querySelector(".evnum .fgc");
 const tick=()=>{if(done)return;b.textContent=n;b.classList.remove("pop");void b.offsetWidth;b.classList.add("pop");c.style.strokeDashoffset=String(n*10);if(n<=0){go();return}n--};
 const go=()=>{if(done)return;done=true;clearInterval(iv);try{evCdKey=slot().key}catch(e){}after()};tick();const iv=setInterval(tick,1000);skipFn=go}
/* Home: banner con il conto alla rovescia del prossimo evento */
function fmtCd(ms){const t=Math.max(0,Math.floor(ms/1000)),d=Math.floor(t/86400),h=Math.floor(t%86400/3600),m=Math.floor(t%3600/60),s=t%60;return{d,h,m,s}}
let evHome=null;
function renderEvHome(){const box=document.getElementById("evcd");if(!box||!LIB)return;const E=nextEvent();if(!E||E.at-Date.now()>(isEvent(E.p)?7*864e5:864e5)){box.hidden=true;evHome=null;return}
 const key=E.p.join("|");if(!evHome||evHome.key!==key){evHome={key,E};const d=new Date(E.at);const day=E.dd===0?"Oggi":E.dd===1?"Domani":DAYS[d.getDay()]+" "+d.getDate()+" "+MESI[d.getMonth()];
  const on=remHas(E.p[3]||E.p[1],E.at);
  box.innerHTML=`<div class="evh-in"><div class="evh-t"><span class="evlab"><i></i>${esc(evLabel(E.p))}</span><h3>${esc(evClean(E.p[1]))}</h3><p>${esc(E.p[2]||"")}</p><small>${esc(day)} alle ${hhmm(((E.p[5]%1440)+1440)%1440)} su ${esc(CHS[CH].name)}</small></div>
  <div class="evh-cd" role="timer" aria-label="Conto alla rovescia"><span><b data-u="d">0</b><i>giorni</i></span><span><b data-u="h">00</b><i>ore</i></span><span><b data-u="m">00</b><i>min</i></span><span><b data-u="s">00</b><i>sec</i></span></div>
  <div class="evh-b"><button type="button" class="cta" data-evgo="1">▶ Guarda</button><button type="button" class="ghost" data-evrem="1" aria-pressed="${on}">${on?"🔔 Avviso attivo":"🔔 Ricordamelo"}</button><button type="button" class="ghost" data-evics="1" aria-label="Aggiungi al calendario">📅</button></div></div>`;box.hidden=false}
 const L=evHome.E.at-Date.now();const live=L<=0;box.classList.toggle("live",live);const f=fmtCd(L);const set=(u,v)=>{const el=box.querySelector(`[data-u="${u}"]`);if(el)el.textContent=v};
 set("d",f.d);set("h",String(f.h).padStart(2,"0"));set("m",String(f.m).padStart(2,"0"));set("s",String(f.s).padStart(2,"0"));box.querySelector(".evh-cd span").hidden=f.d===0;
 const g=box.querySelector("[data-evgo]");if(g)g.textContent=live?"● Guarda in diretta":"▶ Guarda JH TV"}
setInterval(renderEvHome,1000);setTimeout(renderEvHome,1500);
document.addEventListener("click",e=>{const box=e.target.closest("#evcd");if(!box||!evHome)return;const E=evHome.E;
 if(e.target.closest("[data-evgo]")){toLive();if(!playing)start();return}
 const r=e.target.closest("[data-evrem]");if(r){const on=remToggle({vid:E.p[3]||E.p[1],at:E.at,t:E.p[1],ch:CH});r.setAttribute("aria-pressed",on);r.textContent=on?"🔔 Avviso attivo":"🔔 Ricordamelo";return}
 if(e.target.closest("[data-evics]")){const blob=new Blob([icsFor(E.p,E.at,CH)],{type:"text/calendar"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=evClean(E.p[1]).replace(/[^\p{L}\p{N} _-]/gu,"").trim().slice(0,50)+".ics";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast("📅 Apri il file per aggiungerlo al calendario")}});
/* Pausa prima di un evento: a 10 secondi dall'inizio parte il conto alla rovescia grande */
setInterval(()=>{if(mode!=="filler"||!playing)return;try{const N=tpNext();if(!isEv(N.p))return;const box=tv.querySelector(".idn.tp");if(box&&!box.classList.contains("ev")){box.classList.add("ev");const l=box.querySelector(".tpl");if(l)l.lastChild.textContent=evLabel(N.p)}
 if(N.left<=10.5&&N.left>0){const k="ev|"+N.p.join("|");if(evCdKey===k)return;evCdKey=k;evCount10(N.p,()=>{mode="prog";evCdKey=slot().key;transition()})}}catch(e){}},500);

/* ===== Identità grafica: Intervallo, la grafica di attesa ===== */
const INT_TIPS=["Con 🔔 Ricordamelo nella Guida TV ti avvisiamo 5 minuti prima del tuo programma.","Premi 1, 2, 3 o 4 sulla tastiera per cambiare canale: JH TV, JH Azione, JH NEWS e JH Avventura.","Hai un video da proporre? Apri «Proponi il tuo programma» dal menu.","Saluta tutti nella Community di JH: i messaggi scorrono in onda.","Il timer 🌙 sotto il player spegne la TV da sola, come quella di casa.","Su JH Azione trovi film d'azione a rotazione, giorno e notte."];
function intHTML(o){o=o||{};let N=null;try{N=tpNext()}catch(e){}const p=N&&N.p;const t=p?String(p[1]).replace(/^(🎄|✝)\s*/,""):"";
 const later=N?N.after.map(q=>`<li><time>${hhmm(((q[5]%1440)+1440)%1440)}</time><span>${esc(String(q[1]).replace(/^(🎄|✝)\s*/,""))}</span></li>`).join(""):"";
 const ticks=Array.from({length:12},(_,k)=>`<line x1="50" y1="${k%3?8:5}" x2="50" y2="${k%3?12:14}" transform="rotate(${k*30} 50 50)"/>`).join("");
 return`<div class="int${o.err?" err":""}${chCls()}" role="status" aria-label="${o.err?"Interruzione momentanea":"Intervallo"}${p?" — riprende alle "+N.at+" con "+esc(t):""}">
 <div class="intsky"><i></i><i></i><i></i><i></i><i></i></div>
 <div class="inttop"><img src="${BUG}" alt="${esc(CHS[CH].name)}"><span class="intlab">${o.err?"TORNIAMO TRA POCO":p?"BREVE INTERVALLO":"TRASMISSIONE IN PREPARAZIONE"}</span></div>
 <div class="intmid"><svg class="intclk" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" class="f"/><g class="tk">${ticks}</g><line class="hh" x1="50" y1="50" x2="50" y2="27"/><line class="mm" x1="50" y1="50" x2="50" y2="15"/><line class="ss" x1="50" y1="56" x2="50" y2="12"/><circle cx="50" cy="50" r="2.6" class="c"/></svg>
  <div class="inttxt">${o.err?`<small>IL PROGRAMMA NON È PARTITO</small><h2>${esc(o.title||"")}</h2><p>${o.auto?"Riproviamo da soli tra un minuto.":"Il prossimo programma partirà regolarmente."}</p><div class="intbtn"><button data-retry="1">↻ Riprova ora</button>${o.url?`<a href="${esc(o.url)}" target="_blank" rel="noopener">Video originale ↗</a>`:""}</div>`
  :p?`<small>LE TRASMISSIONI RIPRENDERANNO ALLE ${esc(N.at)}</small><h2>${esc(t)}</h2><p class="intin">tra <b class="intleft">--</b></p>`:`<small>STIAMO PREPARANDO IL PROSSIMO PROGRAMMA</small><h2>Tra pochi istanti</h2>`}
  ${later?`<ol class="intlater"><small>PIÙ TARDI</small>${later}</ol>`:""}</div></div>
 <div class="inttip"><span>💡</span><em>${esc(INT_TIPS[Math.floor(Date.now()/60000)%INT_TIPS.length])}</em></div></div>`}
let intT=null;function intTick(){clearInterval(intT);let k=0;const run=()=>{const box=tv.querySelector(".int");if(!box||mode!=="filler"){clearInterval(intT);return}const d=new Date(),h=d.getHours()%12,m=d.getMinutes(),sec=d.getSeconds();
 const rot=(sel,deg)=>{const e=box.querySelector(sel);if(e)e.setAttribute("transform",`rotate(${deg} 50 50)`)};rot(".hh",h*30+m/2);rot(".mm",m*6+sec/10);rot(".ss",sec*6);
 try{const N=tpNext();const el=box.querySelector(".intleft");if(el){const L=Math.max(0,Math.round(N.left/60));el.textContent=L>=60?Math.floor(L/60)+" h "+(L%60?L%60+" min":""):L+" min"}if(N.left<=600&&!box.classList.contains("err")){filler2()}}catch(e){}
 if(++k%12===0){const tip=box.querySelector(".inttip em");if(tip){tip.style.opacity=0;setTimeout(()=>{tip.textContent=INT_TIPS[(INT_TIPS.indexOf(tip.textContent)+1)%INT_TIPS.length];tip.style.opacity=1},400)}}};run();intT=setInterval(run,1000)}
function filler2(){clearInterval(intT);mode="prog";filler()}

/* ===== Identità grafica: Promo TV, trailer dei programmi ===== */
let trAt=Date.now()-20*60000,trLast="";
function upcomingPromos(ch,limit){ch=ch||CH;const now=Date.now(),out=[],seen=new Set();try{for(let dd=0;dd<3;dd++){const d=new Date();d.setDate(d.getDate()+dd);d.setHours(0,0,0,0);const L=buildToday(d,ch);
 for(const p of L){if(!p[3]||p[7]||isSpot(p)||(p[6]||0)<2400||/^Replica/.test(p[1]))continue;const at=d.getTime()+p[5]*60000;if(at<now+30*60000||seen.has(p[3]))continue;seen.add(p[3]);
  const it=(LIB||[]).find(x=>x.vid===p[3])||{};let sc=0;if(it.ev)sc+=4;if(p[5]>=1200&&p[5]<=1260)sc+=3;if(/^Seconda serata/.test(p[2]||""))sc+=1;if(dd===0)sc+=1;out.push({p,it,at,dd,sc})}}}catch(e){console.warn("promo",e)}
 out.sort((a,b)=>b.sc-a.sc||a.at-b.at);return out.slice(0,limit||8)}
function whenTxt(P){const d=new Date(P.at);const day=P.dd===0?"Oggi":P.dd===1?"Domani":DAYS[d.getDay()];return day+" alle "+hhmm(d.getHours()*60+d.getMinutes())}
function trailerDue(cur){const n=new Date(),m=n.getHours()*60+n.getMinutes();if(m<480||m>1380)return null;if(Date.now()-trAt<40*60000)return null;
 const L=upcomingPromos(CH,6).filter(P=>!cur||P.p[3]!==cur[3]);if(!L.length)return null;const P=L.find(x=>x.p[3]!==trLast)||L[0];trLast=P.p[3];return P}
function trailerHTML(P,inline){const it=P.it,p=P.p,v=esc(p[3]);const t=String(it.title||p[1]).replace(/^(🎄|✝)\s*/,"");const meta=[it.gen,p[6]?Math.round(p[6]/60)+" min":"",it.tipo==="adulti"?"VM 14":""].filter(Boolean);
 return`<div class="trl${chCls()}${inline?" inl":""}" role="region" aria-label="Promo: ${esc(t)}, ${esc(whenTxt(P))}">
  ${[1,2,3].map(k=>`<div class="trf f${k}" style="background-image:url(https://i.ytimg.com/vi/${v}/hq${k}.jpg),url(https://i.ytimg.com/vi/${v}/hqdefault.jpg)"></div>`).join("")}
  <div class="trshade"></div>
  <div class="trcap c1">${esc(it.gen?(CH==="animazione"?"Un film d'animazione":CH==="commedia"?"Una commedia":CH==="avventura"?"Un film d'avventura":it.gen):"Un programma")} da non perdere</div>
  <div class="trcap c2">${esc(it.sub||p[2]||"Solo su "+CHS[CH].name)}</div>
  <div class="trend"><img src="${BUG}" alt=""><small>PROSSIMAMENTE SU ${esc(CHS[CH].name.toUpperCase())}</small><h2>${esc(t)}</h2><b class="trwhen">${esc(whenTxt(P))}</b><div class="idmeta">${meta.map(x=>`<span${x==="VM 14"?' class="vm"':""}>${esc(x)}</span>`).join("")}</div>
   <button type="button" class="psrem trrem" data-trrem="1" aria-pressed="${remHas(p[3],P.at)}">${remHas(p[3],P.at)?"🔔 Ti avviso io":"🔔 Ricordamelo"}</button></div>
  <div class="trletter t"></div><div class="trletter b"></div><div class="idbar"><i></i></div></div>`}
let trCur=null;
function trPromo(P,after){killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");trCur=P;const ms=11000;
 tv.innerHTML=trailerHTML(P)+`<button class="skip" data-skip="1">Salta ›</button>${sndBtn()}`;tv.querySelector(".idbar i").style.animationDuration=ms+"ms";updNow();
 let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);trCur=null;after()};const tm=setTimeout(go,ms);skipFn=go}
function trRemClick(b,P){const on=remToggle({vid:P.p[3],at:P.at,t:P.it.title||P.p[1],ch:CH});b.setAttribute("aria-pressed",on);b.textContent=on?"🔔 Ti avviso io":"🔔 Ricordamelo";try{hxSync()}catch(e){}}
tv.addEventListener("click",e=>{const b=e.target.closest("[data-trrem]");if(b&&trCur){e.stopPropagation();trRemClick(b,trCur)}},true);
/* Home: Prossimamente su JH TV, con il trailer che parte nel riquadro */
let prList=[],prSig="";
function renderProssimi(){const sec=document.getElementById("prox");if(!sec||!LIB||!LIB.length)return;const L=upcomingPromos(CH,8);const sig=L.map(P=>P.p[3]+P.at).join();if(sig===prSig)return;prSig=sig;prList=L;
 if(!L.length){sec.hidden=true;return}sec.hidden=false;sec.querySelector(".chname").textContent=CHS[CH].name;
 sec.querySelector(".prtrack").innerHTML=L.map((P,i)=>`<button type="button" class="prc" data-pr="${i}" aria-label="Guarda il promo di ${esc(P.it.title||P.p[1])}, ${esc(whenTxt(P))}"><span class="prth" style="background-image:url(https://i.ytimg.com/vi/${esc(P.p[3])}/mqdefault.jpg)"><i>▶ Promo</i></span><small>${esc(whenTxt(P))}</small><b>${esc(String(P.it.title||P.p[1]).replace(/^(🎄|✝)\s*/,""))}</b><em>${esc(P.it.gen||"")}</em></button>`).join("");
 prPlay(0,true)}
let prT=null,prIdx=0;
function prPlay(i,auto){const st=document.getElementById("prstage");const P=prList[i];if(!st||!P)return;prIdx=i;st.innerHTML=trailerHTML(P,true);st.querySelector(".idbar i").style.animationDuration="11000ms";
 document.querySelectorAll("#prox .prc").forEach((c,k)=>c.classList.toggle("on",k===i));clearTimeout(prT);prT=setTimeout(()=>{if(document.hidden)return prPlay(prIdx,true);prPlay((prIdx+1)%prList.length,true)},11500)}
document.addEventListener("click",e=>{const c=e.target.closest("#prox [data-pr]");if(c){prPlay(+c.dataset.pr);return}const r=e.target.closest("#prstage [data-trrem]");if(r&&prList[prIdx])trRemClick(r,prList[prIdx])});
setInterval(renderProssimi,60000);setTimeout(renderProssimi,2500);

/* ===== Grafiche del palinsesto: QUESTA SETTIMANA, gli appuntamenti principali ===== */
function weekPlan(ch){ch=ch||CH;const W=[];for(let dd=0;dd<7;dd++){const d=new Date();d.setDate(d.getDate()+dd);d.setHours(0,0,0,0);let L=[];try{L=buildToday(d,ch)}catch(e){}
 const dn=d.getDay();const prime=tgPrima(L,q=>q[3]&&!q[7]&&!isSpot(q)&&q[5]>=1200&&q[5]<1380&&tgFilm(L,q).sec>=3000);const sec=L.find(q=>/^Seconda serata/.test(q[2]||"")&&(!prime||q!==prime));
 const ev=L.filter(q=>isEv(q));const ser=L.find(q=>/^Serie · ogni giorno feriale/.test(q[2]||""));
 const th=ch==="jhtv"?(specialName(d,ch)||(dn===0?"Domenica in famiglia":dn===6?"Sabato nerd e fantasy":(THEMES[dn]||[""])[0])):"Azione tutto il giorno";
 W.push({dd,d,dn,th,prime,sec,ev,ser,it:prime?(LIB||[]).find(x=>x.vid===prime[3])||{}:{}})}return W}
const wkT=q=>String(q&&q[1]||"").replace(/^(🎄|✝)\s*/,"").replace(/^Replica · /,"");
let wkSig="";
function renderWeek(){const sec=document.getElementById("week");if(!sec||!LIB||!LIB.length)return;const W=weekPlan();const sig=W.map(w=>(w.prime||[])[3]+(w.sec||[])[3]+w.ev.length).join("|");if(sig===wkSig)return;wkSig=sig;sec.hidden=false;
 sec.querySelector(".wkch").textContent=CHS[CH].name;
 sec.querySelector(".wktrack").innerHTML=W.map(w=>{const at=w.prime?w.d.getTime()+w.prime[5]*60000:0;const on=w.prime&&remHas(w.prime[3],at);
  return`<article class="wkd${w.dd===0?" today":""}"><header><b>${w.dd===0?"Oggi":w.dd===1?"Domani":DAYS[w.dn]}</b><span>${w.d.getDate()} ${MM[w.d.getMonth()]}</span></header><small class="wkth">${esc(w.th)}</small>
  ${w.prime?`<div class="wkp"><span class="wkimg" style="background-image:url(https://i.ytimg.com/vi/${esc(w.prime[3])}/mqdefault.jpg)"><i>${hhmm(w.prime[5])}</i></span><b>${esc(wkT(w.prime))}</b><em>${esc(w.it.gen||"Prima serata")}${w.it.tipo==="adulti"?" · VM 14":""}</em></div>`:`<div class="wkp none"><b>Programmazione a rotazione</b></div>`}
  <ul>${w.ev.map(q=>`<li class="ev"><time>${hhmm(((q[5]%1440)+1440)%1440)}</time>${esc(wkT(q))}</li>`).join("")}${w.ser?`<li><time>${hhmm(w.ser[5])}</time>${esc(wkT(w.ser).replace(/\s*[–-]\s*episodio.*/i,""))} <small>serie</small></li>`:""}${w.sec?`<li><time>${hhmm(((w.sec[5]%1440)+1440)%1440)}</time>${esc(wkT(w.sec))}</li>`:""}</ul>
  <footer>${w.prime?`<button type="button" class="wkrem" data-wkrem="${w.dd}" aria-pressed="${on}" aria-label="Ricordamelo: ${esc(wkT(w.prime))}">${on?"🔔":"🔕"}</button>`:""}<button type="button" class="wkgo" data-wkday="${w.dd}">Guida del giorno ›</button></footer></article>`}).join("")}
setInterval(renderWeek,60000);setTimeout(renderWeek,2600);
document.addEventListener("click",e=>{const g=e.target.closest("[data-wkday]");if(g){selDay=+g.dataset.wkday;location.hash="#jhtv";setTimeout(()=>{renderDays();renderPal()},80);return}
 const r=e.target.closest("[data-wkrem]");if(r){const w=weekPlan()[+r.dataset.wkrem];if(!w||!w.prime)return;const at=w.d.getTime()+w.prime[5]*60000;const on=remToggle({vid:w.prime[3],at,t:w.prime[1],ch:CH});r.setAttribute("aria-pressed",on);r.textContent=on?"🔔":"🔕";return}
 if(e.target.closest("#wkshare")){const W=weekPlan();const txt="Questa settimana su "+CHS[CH].name+":\n"+W.filter(w=>w.prime).map(w=>(w.dd===0?"Oggi":w.dd===1?"Domani":DAYS[w.dn])+" ore "+hhmm(w.prime[5])+" – "+wkT(w.prime)).join("\n")+"\n"+new URL(CHS[CH].url,location.href).href;
  if(navigator.share)navigator.share({title:"Questa settimana su "+CHS[CH].name,text:txt}).catch(()=>{});else navigator.clipboard.writeText(txt).then(()=>toast("Copiato: incollalo dove vuoi")).catch(()=>{})}});
/* ===== Grafiche della programmazione giornaliera: OGGI SU JH TV ===== */
const FASCE=[["Mattina","☀",360,720],["Pomeriggio","◐",720,1080],["Preserale","◑",1080,1200],["Prima serata","★",1200,1350],["Seconda serata","☾",1350,1440]];
const tdGen=q=>{const it=(LIB||[]).find(x=>x.vid===q[3]);return(it&&it.gen)||String(q[2]||"").split("·")[0].trim()};
function todayPlan(){const T=epgList(CH,0),L=T.filter(q=>q[1]&&!isSpot(q)&&q[5]>=0&&q[5]<1440);const E=epgEnds(T);const n=new Date(),m=n.getHours()*60+n.getMinutes();
 return FASCE.map(([name,ic,a,b])=>{const items=L.filter(q=>q[5]>=a&&q[5]<b);if(!items.length)return null;
  const main=items.find(q=>isEv(q))||(a===1200?items.find(q=>isPrime(q)):null)||items.slice().sort((x,y)=>(y[6]||0)-(x[6]||0))[0];
  const cur=items.find(q=>{const j=T.indexOf(q);return q[5]<=m&&E[j]>m});
  return{name,ic,a,b,items,main,cur,state:m>=b?"past":m>=a?"now":"next"}}).filter(Boolean)}
let tdSig="";
function renderToday(){const sec=document.getElementById("today");if(!sec)return;const F=todayPlan();if(!F.length){sec.hidden=true;return}
 const sig=CH+F.map(f=>f.state+f.items.map(q=>q[3]+q[5]).join(",")+(f.cur?f.cur[5]:"")).join("|")+remList().length;if(sig===tdSig)return;tdSig=sig;sec.hidden=false;
 const d=new Date();sec.querySelector(".tdch").textContent=CHS[CH].name;sec.querySelector(".tddate").textContent=DAYS[d.getDay()]+" "+d.getDate()+" "+MM[d.getMonth()]+" · le fasce della giornata";
 sec.querySelector(".tdtrack").innerHTML=F.map(f=>{const q=f.cur||f.main;const at=new Date().setHours(0,0,0,0)+q[5]*60000;const live=f.cur&&f.state==="now";const on=!live&&remHas(q[3],at);
  const rest=f.items.filter(x=>x!==q).slice(0,3);
  return`<article class="tdf ${f.state}${f.a===1200?" prime":""}"><header><span class="tdi" aria-hidden="true">${f.ic}</span><b>${esc(f.name)}</b><span>${hhmm(f.a)}–${hhmm(f.b%1440)}</span>${f.state==="now"?'<em class="tdnow"><i></i>ORA</em>':""}</header>
  <div class="tdmain">${q[3]?`<span class="tdimg" style="background-image:url(https://i.ytimg.com/vi/${esc(q[3])}/mqdefault.jpg)"><i>${hhmm(q[5])}</i></span>`:""}<b>${esc(wkT(q))}</b><small>${esc(tdGen(q)||"")}${vmOf(q[3])?" · VM 14":""}</small></div>
  ${rest.length?`<ul>${rest.map(x=>`<li><time>${hhmm(x[5])}</time>${esc(wkT(x))}</li>`).join("")}${f.items.length-1>rest.length?`<li class="tdmore">+ altri ${f.items.length-1-rest.length}</li>`:""}</ul>`:""}
  <footer>${live?`<button type="button" class="tdgo" data-tdlive="1">▶ Guarda ora</button>`:f.state==="past"?`<button type="button" class="tdgo ghost" data-tdguide="${f.a}">Rivedi in guida ›</button>`:`<button type="button" class="wkrem" data-tdrem="${q[5]}" aria-pressed="${on}" aria-label="Ricordamelo: ${esc(wkT(q))}">${on?"🔔":"🔕"}</button><button type="button" class="tdgo ghost" data-tdguide="${f.a}">Guida ›</button>`}</footer></article>`}).join("");
 const nowEl=sec.querySelector(".tdf.now");if(nowEl&&!sec.dataset.scrolled){sec.dataset.scrolled="1";const tr=sec.querySelector(".tdtrack");requestAnimationFrame(()=>{tr.scrollLeft=Math.max(0,nowEl.offsetLeft-tr.offsetLeft-8)})}}
setInterval(renderToday,60000);setTimeout(renderToday,2400);
document.addEventListener("click",e=>{const t=e.target.closest("[data-tdlive],[data-tdguide],[data-tdrem],#tdshare");if(!t)return;
 if(t.dataset.tdlive){toLive();if(!playing&&typeof start==="function")start();return}
 if(t.dataset.tdguide){selDay=0;location.hash="#jhtv";setTimeout(()=>{renderDays();renderPal();try{const sc=document.getElementById("escroll");if(sc)sc.scrollLeft=Math.max(0,(+t.dataset.tdguide-30)*EPX)}catch(err){}},120);return}
 if(t.dataset.tdrem){const q=(PAL||[]).find(x=>String(x[5])===t.dataset.tdrem&&!isSpot(x));if(!q)return;const at=new Date().setHours(0,0,0,0)+q[5]*60000;const on=remToggle({vid:q[3],at,t:q[1],ch:CH});t.setAttribute("aria-pressed",on);t.textContent=on?"🔔":"🔕";return}
 if(t.id==="tdshare"){const F=todayPlan().filter(f=>f.state!=="past");const txt="Oggi su "+CHS[CH].name+":\n"+F.map(f=>hhmm(f.main[5])+" "+f.name+" – "+wkT(f.main)).join("\n")+"\n"+new URL(CHS[CH].url,location.href).href;
  if(navigator.share)navigator.share({title:"Oggi su "+CHS[CH].name,text:txt}).catch(()=>{});else navigator.clipboard.writeText(txt).then(()=>toast("Copiato: incollalo dove vuoi")).catch(()=>{})}});
/* Nel player: scheda OGGI SU JH TV tra un programma e l'altro, ogni 4 ore (la prima entro 40 minuti) */
let tdAt=Date.now()-200*60000;
function todayDue(){const n=new Date(),m=n.getHours()*60+n.getMinutes();if(m<390||m>1290)return false;return Date.now()-tdAt>240*60000&&todayPlan().filter(f=>f.state!=="past").length>=2}
function todayPromo(after){const F=todayPlan().filter(f=>f.state!=="past");if(!F.length){after();return}killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");const ms=11000;const d=new Date();
 tv.innerHTML=`<div class="tdp-tv wkp-tv${chCls()}" role="region" aria-label="Oggi su ${esc(CHS[CH].name)}"><div class="idsweep"></div><div class="wkhd"><img src="${BUG}" alt=""><div><small>${DAYS[d.getDay()].toUpperCase()} ${d.getDate()} ${MESI[d.getMonth()].toUpperCase()}</small><h2>OGGI SU ${esc(CHS[CH].name.toUpperCase())}</h2></div></div>
  <ol>${F.map((f,i)=>{const q=(f.state==="now"&&f.cur)||f.main;return`<li class="${f.state}${f.a===1200?" prime":""}" style="--i:${i}"><span class="d">${f.state==="now"?"<i></i>ORA":esc(f.name.toUpperCase())}</span><span class="t">${hhmm(q[5])}</span><span class="n">${esc(wkT(q))}</span><span class="g">${esc(tdGen(q)||"")}</span></li>`}).join("")}</ol><div class="idbar"><i></i></div></div><button class="skip" data-skip="1">Salta ›</button>${sndBtn()}`;
 tv.querySelector(".idbar i").style.animationDuration=ms+"ms";updNow();let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);after()};const tm=setTimeout(go,ms);skipFn=go}

/* Nel player: scheda QUESTA SETTIMANA tra un programma e l'altro, ogni 3 ore */
let wkAt=Date.now()-150*60000;
function weekDue(){const n=new Date(),m=n.getHours()*60+n.getMinutes();if(m<540||m>1320)return false;return Date.now()-wkAt>180*60000}
function weekPromo(after){killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");const W=weekPlan().filter(w=>w.prime).slice(0,7);const ms=10000;
 tv.innerHTML=`<div class="wkp-tv${chCls()}" role="region" aria-label="Questa settimana su ${esc(CHS[CH].name)}"><div class="idsweep"></div><div class="wkhd"><img src="${BUG}" alt=""><div><small>GLI APPUNTAMENTI PRINCIPALI</small><h2>QUESTA SETTIMANA</h2></div></div>
  <ol>${W.map((w,i)=>`<li style="--i:${i}"><span class="d">${w.dd===0?"OGGI":w.dd===1?"DOMANI":DAYS[w.dn].toUpperCase()}</span><span class="t">${hhmm(w.prime[5])}</span><span class="n">${esc(wkT(w.prime))}</span><span class="g">${esc(w.th)}</span></li>`).join("")}</ol><div class="idbar"><i></i></div></div><button class="skip" data-skip="1">Salta ›</button>${sndBtn()}`;
 tv.querySelector(".idbar i").style.animationDuration=ms+"ms";updNow();let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);after()};const tm=setTimeout(go,ms);skipFn=go}

/* ===== Logo di rete (channel bug): varianti per tipo di programmazione ===== */
function bugMode(p){try{if(!p)return"standard";if(p[7])return LIVEST[p[3]]===false?"differita":"onair";if(isEvent(p))return"evento";if(/^Replica/.test(p[1]))return"replica";if(vmOf(p[3]))return"vm14";if(isXmasDay(new Date())&&/^🎄/.test(p[1]))return"natale"}catch(e){}return"standard"}
const BUGTAG={onair:"LIVE",differita:"DIFFERITA",diretta:"DIRETTA",evento:"SPECIALE",replica:"REPLICA",vm14:"VM 14",natale:"NATALE"};
function bugHTML(p){const m=bugMode(p);const tag=BUGTAG[m];const name=CHS[CH].name;
 return`<span class="pbug jhb b-${m}${m==="onair"&&LIVEST[p[3]]?" ok":""}${chCls()}" data-bug="${m}" role="img" aria-label="${esc(name)}${m==="onair"?" LIVE, in diretta":tag?" · "+tag.toLowerCase():""}"><img src="${CH==="news"?NEWS_TV_BUG:BUG}" alt="">${CH==="crime"?`<span class="jhbch crm">CRIME</span>`:CH==="commedia"?`<span class="jhbch cm">COMMEDIA</span>`:CH==="animazione"?`<span class="jhbch an">ANIMAZIONE</span>`:CH==="azione"?`<span class="jhbch">AZIONE</span>`:CH==="avventura"?`<span class="jhbch av">AVVENTURA</span>`:""}${tag?`<span class="jhbt"><em>${tag}</em></span>`:""}</span>`}

/* JH TV LIVE: il bollino LIVE si accende solo se YouTube conferma che lo streaming è davvero in diretta */
function liveVerify(){try{const s=slot();if(!s.p||!s.p[7]||!player||!player.getVideoData)return;const v=player.getVideoData();if(!v||v.video_id!==s.p[3])return;
 const st=player.getPlayerState();if(st!==1&&st!==2&&st!==3)return;const ok=v.isLive!==false;if(LIVEST[s.p[3]]===ok)return;LIVEST[s.p[3]]=ok;
 const b=document.querySelector(".pctl .jhb");if(b)b.outerHTML=bugHTML(s.p)}catch(e){}}
setInterval(liveVerify,3000);

/* ===== JH NEWS: meteo editoriale da DWD / METAR / NOAA ===== */
const WX_DEF="Palermo, Trapani, Agrigento, Ragusa, Siracusa, Catania, Messina, Roma, Milano";
let WXC=WX_DEF,WX=null;try{const v=localStorage.getItem("jh_wxc");if(v)WXC=v}catch(e){}
const WMO=c=>c===0?["☀️","sereno"]:c<=2?["🌤️","poco nuvoloso"]:c===3?["☁️","nuvoloso"]:c<=48?["🌫️","nebbia"]:c<=57?["🌦️","pioviggine"]:c<=67?["🌧️","pioggia"]:c<=77?["🌨️","neve"]:c<=82?["🌦️","rovesci"]:c<=86?["🌨️","rovesci di neve"]:["⛈️","temporali"];
function loadWeather(){if(CH!=="news"||!window.JHWeather)return;JHWeather.start();applyWeather()}
function applyWeather(){if(CH!=="news"||!window.JHWeather)return;const data=JHWeather.snapshot();if(!data)return;
 const list=data.stations||[],ordered=WXC.split(/[,;]+/).map(x=>x.trim().toLowerCase()).filter(Boolean).map(n=>list.find(p=>p.region.toLowerCase()===n||p.place.toLowerCase()===n)).filter(Boolean);
 WX=[...new Set(ordered.concat(list.filter(p=>p.group==="sicilia"),list.filter(p=>["roma","milano","napoli"].includes(p.id))))].slice(0,12).map(p=>{const v=JHWeather.state(p);return v&&Number.isFinite(v.temp)?{n:p.region,t:Math.round(v.temp),c:null,label:v.label,at:v.at,obs:v.observed,w:v.wind}:null}).filter(Boolean);TKSIG="";tickMount()}
document.addEventListener("jh-weather-update",applyWeather);setInterval(loadWeather,300000);setTimeout(loadWeather,1200);
function wxItems(){if(!WX||!WX.length)return[];return[{k:"Meteo",c:"wx",t:WX.map(x=>`${x.n} ${x.t}°, ${x.label}, ${x.obs?"osservazione":"stima"} ${JHWeather.time(x.at)}`).join("; ")},{k:"",c:"wxsrc",t:"DWD · METAR/AWC · Previsioni complete su jhtv.eu/meteo.html"}]}

/* ===== JH NEWS: News Ticker, notizie in scorrimento sotto il video (mai sopra l'immagine) ===== */
let TKSIG="",tkPaused=false;try{tkPaused=localStorage.getItem("jh_tkp")==="1"||(matchMedia("(prefers-reduced-motion: reduce)").matches&&localStorage.getItem("jh_tkp")!=="0")}catch(e){}
function tickItems(){const I=[];if(BRK)I.push({k:BRK.ty.lab,t:BRK.title+(BRK.text?" — "+BRK.text:""),c:"br"});
 (ARTS||[]).filter(a=>a.tk!==false).forEach(a=>I.push({k:a.rub||"Notizie",t:a.title,a:a.id}));
 try{(LIB||[]).filter(it=>it.on&&it.vid&&/news/.test(it.f)).slice(-6).reverse().forEach(it=>I.push({k:"Servizio",t:it.title}))}catch(e){}
 I.push(...wxItems());
 try{const s=slot();for(let j=(s.i|0)+1;j<PAL.length;j++){const q=PAL[j];if(q&&q[1]&&!isSpot(q)){I.push({k:"A seguire",t:q[0]+" · "+String(q[1]).replace(/^🎄\s*/,""),c:"nx"});break}}}catch(e){}
 if(I.length<2)I.push({k:"JH NEWS",t:"L'informazione di JH STUDIOS, 24 ore su 24"});return I}
function tickClock(){const el=tv.querySelector(".ntk time");if(!el)return;const d=new Date();el.textContent=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
 const w=tv.querySelector(".ntkw");if(w)w.textContent=WX&&WX[0]?`${WX[0].t}° ${WX[0].n}`:""}
setInterval(()=>{const h=tv.querySelector(".ntkh");if(h&&WX&&WX.length)h.classList.toggle("sw")},7000);
function tickMount(){try{if(CH!=="news"||!tv.classList.contains("yt")||tv.classList.contains("mini")){tv.classList.remove("tk");return}
 let el=tv.querySelector(".ntk");const I=tickItems();const sig=JSON.stringify(I);
 if(!el){el=document.createElement("div");el.className="ntk";el.setAttribute("role","region");el.setAttribute("aria-label","Notizie in scorrimento di JH NEWS");
  el.innerHTML=`<div class="ntkh"><b>JH NEWS</b><span class="ntkt"><time></time><span class="ntkw"></span></span></div><div class="ntkv"><div class="ntkr"></div></div><button type="button" class="ntkp" data-tkp="1"></button>`;tv.appendChild(el);TKSIG=""}
 tv.classList.add("tk");tickClock();
 if(sig!==TKSIG){TKSIG=sig;const h=I.map(x=>`<span class="ntki${x.c?" "+x.c:""}">${x.k?`<em>${esc(x.k)}</em>`:""}${x.h||esc(x.t)}</span>`).join("");const r=el.querySelector(".ntkr");
  r.innerHTML=`<div class="ntks">${h}</div><div class="ntks" aria-hidden="true">${h}</div>`;el.querySelector(".ntkv").setAttribute("aria-label",I.map(x=>x.k+": "+x.t).join(". "));
  requestAnimationFrame(()=>{const w=r.firstChild.scrollWidth||1200;r.style.setProperty("--tkd",Math.max(18,Math.round(w/75))+"s")})}
 el.classList.toggle("paused",tkPaused);const b=el.querySelector(".ntkp");b.textContent=tkPaused?"▶":"❚❚";b.setAttribute("aria-label",tkPaused?"Fai scorrere le notizie":"Ferma lo scorrimento delle notizie");b.setAttribute("aria-pressed",String(tkPaused))}catch(e){}}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest(".ntk");if(!t)return;e.stopPropagation();tkPaused=!tkPaused;try{localStorage.setItem("jh_tkp",tkPaused?"1":"0")}catch(err){}tickMount()},true);
setInterval(()=>{tickClock();tickMount()},15000);

/* ===== Logo di rete: JH TV Animated, animazione periodica del logo nella barra ===== */
let BUGANI=10,bugLast=Date.now(),bugPend=false,bugKey="";try{const v=localStorage.getItem("jh_buga");if(v!=null&&v!=="")BUGANI=+v}catch(e){}
function bugAnim(){const b=document.querySelector(".tv.yt:not(.mini) .pctl .jhb");if(!b||document.hidden)return false;
 const r=b.getBoundingClientRect();if(!r.width||!r.height||r.bottom<0||r.top>innerHeight)return false;if(b.classList.contains("ani"))return true;
 let l=b.querySelector(".jhba");if(!l){l=document.createElement("span");l.className="jhba";l.setAttribute("aria-hidden","true");b.appendChild(l)}
 const d=new Date(),hm=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
 l.innerHTML=`<em>${esc(CHS[CH].name)}</em><em class="jhbclk">${hm}</em>`;void b.offsetWidth;b.classList.add("ani");bugLast=Date.now();bugPend=false;
 setTimeout(()=>b.classList.remove("ani"),5000);return true}
function bugNew(p){const k=p?(p[3]||"")+"|"+p[0]+"|"+p[1]:"";if(k===bugKey)return;bugKey=k;if(BUGANI>0)setTimeout(()=>{bugPend=true;bugAnim()},2500)}
setInterval(()=>{if(!(BUGANI>0))return;const now=Date.now(),d=new Date();if((d.getMinutes()===0&&now-bugLast>90e3)||now-bugLast>=BUGANI*60e3)bugPend=true;if(bugPend)bugAnim()},4000);
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest(".pctl .jhb"))bugAnim()});

/* ===== JH NEWS: articoli della redazione (foglio «Notizie») trasmessi come servizi grafici ===== */
let ARTS=[],ARTSIG="";
const artQuando=s=>{const m=String(s||"").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})\D+(\d{1,2})[:.](\d{2})/);return m?new Date(+m[3],+m[2]-1,+m[1],+m[4],+m[5]).getTime():0};
function artParse(body){const L=String(body||"").replace(/\r/g,"").split("\n");const B=[];let para=[],list=null,table=null;
 const flush=()=>{if(para.length){B.push({k:"p",t:para.join(" ")});para=[]}if(list){B.push({k:"ul",items:list});list=null}if(table){B.push({k:"tb",rows:table});table=null}};
 for(let i=0;i<L.length;i++){const l=L[i].trim();if(!l){flush();continue}
  if(/^[-•]\s+/.test(l)){if(para.length||table){const pl=list;list=null;flush();list=pl}(list=list||[]).push(l.replace(/^[-•]\s+/,""));continue}
  if(l.includes("|")&&(l.match(/\|/g)||[]).length>=1&&!/^JH NEWS\s*\|/i.test(l)){if(para.length||list){const tb=table;table=null;flush();table=tb}(table=table||[]).push(l.split("|").map(x=>x.trim()));continue}
  if(/^JH NEWS\s*\|/i.test(l))continue;
  const next=(L[i+1]||"").trim();if(l.length<70&&!/[.!?:;,]$/.test(l)&&!next.startsWith("-")&&!para.length&&!list&&!table){flush();B.push({k:"h",t:l});continue}
  if(list||table)flush();para.push(l)}flush();return B}
function artPages(a){const P=[{k:"title",d:9}];let cur=null;const push=()=>{if(cur){cur.d=Math.min(16,Math.max(8,Math.round(cur.len/22)));P.push(cur);cur=null}};
 a.blocks.forEach(b=>{if(b.k==="h"){push();cur={k:"text",h:b.t,ps:[],len:40};return}
  if(b.k==="p"){if(!cur||cur.len+b.t.length>330){push();cur={k:"text",h:cur&&cur.h&&!cur.ps.length?cur.h:"",ps:[],len:0}}cur.ps.push(b.t);cur.len+=b.t.length;return}
  if(b.k==="ul"){push();for(let i=0;i<b.items.length;i+=10)P.push({k:"list",h:(a.blocks[a.blocks.indexOf(b)-1]||{}).k==="h"?a.blocks[a.blocks.indexOf(b)-1].t:"",items:b.items.slice(i,i+10),d:14});return}
  if(b.k==="tb"){push();const head=b.rows[0],rows=b.rows.slice(1);const hh=(a.blocks[a.blocks.indexOf(b)-1]||{}).k==="h"?a.blocks[a.blocks.indexOf(b)-1].t:"";for(let i=0;i<rows.length;i+=10)P.push({k:"table",h:hh,head,rows:rows.slice(i,i+10),d:13});return}});
 push();P.forEach(pg=>{if(pg.k==="text"&&!pg.ps.length&&pg.h){pg.k="text"}});
 const cleaned=P.filter(pg=>!(pg.k==="text"&&!pg.ps.length));cleaned.push({k:"end",d:7});return cleaned}
async function loadArticles(){try{const r=await fetch("https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet=Notizie&headers=1&t="+Date.now());if(!r.ok)return;const t=await r.text();if(/^\s*</.test(t))return;
 const rows=parseCSV(t).slice(1);const now=Date.now();const A=[];rows.forEach((r,i)=>{const on=/^s[iì]/i.test(String(r[0]||"").trim());const title=String(r[3]||"").trim();if(!on||!title||/smentit|da verificare/i.test(String(r[10]||"")))return;
  const m=String(r[7]||"").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\D+(\d{1,2})[:.](\d{2}))?/);if(m&&now>new Date(+m[3],+m[2]-1,+m[1],m[4]?+m[4]:23,m[5]?+m[5]:59).getTime())return;
  const a={id:String(i+2),date:String(r[1]||"").trim(),rub:String(r[2]||"").trim()||"Notizie",title,sum:String(r[4]||"").trim(),body:String(r[5]||""),firma:String(r[6]||"").trim()||"Redazione JH NEWS",src:String(r[8]||"").trim(),link:String(r[9]||"").trim(),image:String(r[15]||"").trim(),at:artQuando(r[12]),exp:m?new Date(+m[3],+m[2]-1,+m[1],m[4]?+m[4]:23,m[5]?+m[5]:59).getTime():0,ver:/^verificat/i.test(String(r[10]||"")),tk:!/^no$/i.test(String(r[13]||"").trim())};a.blocks=artParse(a.body);a.pages=artPages(a);a.dur=a.pages.reduce((x,pg)=>x+pg.d,0);A.push(a)});
 try{const CRN=(CRV.news||[]).slice().sort((x,y)=>x.ts-y.ts);const hide=new Set(CRN.filter(x=>x.sid).map(x=>String(x.sid)));for(let k=A.length-1;k>=0;k--)if(hide.has(A[k].id))A.splice(k,1);
  CRN.filter(x=>!x.arch&&x.ver&&x.title&&!(x.exp&&now>x.exp)).forEach(x=>{const a={id:"cr-"+x.id,date:new Date(x.ts).toLocaleDateString("it-IT",{day:"numeric",month:"long",year:"numeric"}),rub:x.rub||"Notizie",title:x.title,sum:x.sum||"",body:x.body||x.sum||"",firma:x.firma||"Redazione JH NEWS",src:x.src||"",ver:true,tk:x.tk!==false};a.blocks=artParse(a.body);a.pages=artPages(a);a.dur=a.pages.reduce((q,pg)=>q+pg.d,0);A.push(a)})}catch(e){}
 const sig=JSON.stringify(A.map(a=>[a.id,a.title,a.sum,a.body,a.date,a.image,a.dur,a.ver]));if(sig===ARTSIG)return;ARTSIG=sig;ARTS=A;Object.keys(AUTO_CACHE).forEach(k=>{if(k.startsWith("news|"))delete AUTO_CACHE[k]});
 try{refreshPal();renderPal();if(mode==="tg"&&!tv.querySelector("video"))tgPlay(slot())}catch(e){}renderNewsHome()}catch(e){}}
setInterval(loadArticles,60000);loadArticles();window.__jhnews={arts:()=>ARTS};
function artPageHTML(a,pg){const h=pg.h?`<h3>${esc(pg.h)}</h3>`:"";
 if(pg.k==="title")return`<div class="anp at"><span class="arub">${esc(a.rub.toUpperCase())}</span><h2>${esc(a.title)}</h2>${a.sum?`<p class="asum">${esc(a.sum)}</p>`:""}<small>${esc(a.date)}</small></div>`;
 if(pg.k==="text")return`<div class="anp">${h}${pg.ps.map(x=>`<p>${esc(x)}</p>`).join("")}</div>`;
 if(pg.k==="list")return`<div class="anp">${h}<ul class="alist">${pg.items.map(x=>{const m=x.match(/^(.*?)\s+(\d+\s*[-–]\s*\d+)$/);return m?`<li><span>${esc(m[1])}</span><b>${esc(m[2])}</b></li>`:`<li><span>${esc(x)}</span></li>`}).join("")}</ul></div>`;
 if(pg.k==="table")return`<div class="anp">${h}<table class="atab"><thead><tr>${pg.head.map(x=>`<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${pg.rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
 return`<div class="anp aend"><img src="${BUG}" alt=""><b>${esc(a.firma)}</b><p>Dite la vostra nella Community di JH</p></div>`}
let artT=null;
function artPlay(s){killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");const id=String(s.p[4]).slice(4);const a=ARTS.find(x=>x.id===id);if(!a){mode="prog";filler();return}
 mode="article";curKey=s.key;label(s);let off=Math.max(0,s.off||0);let k=0;while(k<a.pages.length-1&&off>=a.pages[k].d){off-=a.pages[k].d;k++}
 tv.innerHTML=`<div class="art nw" role="region" aria-label="JH NEWS: ${esc(a.title)}"><div class="artbg"></div><div class="arthd"><img src="${BUG}" alt="">${CH==="news"?"":`<span class="artlab">JH NEWS</span>`}<span class="artrub">${esc(a.rub)}</span><span class="artclk"></span></div><div class="artbody"></div><div class="artft"><span class="artttl">${esc(a.title)}${a.src?` <small class="artsrc">· Fonte: ${esc(a.src)}</small>`:""}</span><span class="artpg"></span></div><div class="idbar"><i></i></div></div>${sndBtn()}`;updNow();
 const show=()=>{if(mode!=="article")return;const pg=a.pages[k];const box=tv.querySelector(".artbody");if(!box)return;box.innerHTML=artPageHTML(a,pg);tv.querySelector(".artpg").textContent=(k+1)+" / "+a.pages.length;
  const bar=tv.querySelector(".idbar i");bar.style.animation="none";void bar.offsetWidth;bar.style.animation=`idbar ${pg.d}s linear both`;const d=new Date();tv.querySelector(".artclk").textContent=hhmm(d.getHours()*60+d.getMinutes());
  clearTimeout(artT);artT=setTimeout(()=>{k++;if(k>=a.pages.length){mode="prog";const n=slot();if(n.key!==s.key)transition();else filler();return}show()},(k===0&&off?Math.max(2,pg.d-off):pg.d)*1000)};show()}
/* ===== JH NEWS: grafiche mandate in onda dalla Control Room (scheda «Grafiche») ===== */
let GFXSEEN=0,gfxT=null,GFXCUR=0;try{GFXSEEN=+localStorage.getItem("jh_gfx")||0}catch(e){}
function crGfx(v){if(CH!=="news")return;const g=v.onair;if(!g){if(mode==="gfx")gfxEnd();return}const left=g.ts+(+g.dur||12)*1000-Date.now();if(g.ts===GFXCUR||left<1500||g.ts<=GFXSEEN)return;
 GFXSEEN=g.ts;try{localStorage.setItem("jh_gfx",String(g.ts))}catch(e){}if(!playing||!window.JHGFX||tv.classList.contains("mini"))return;gfxPlay(g,left,g.ts)}
function crInit(){if(!window.JHCR){setTimeout(crInit,500);return}JHCR.start(v=>{const sN=JSON.stringify(CRV.news.map(x=>[x.id,x.ts])),sL=JSON.stringify(CRV.live.map(x=>[x.id,x.ts])),sB=CRV.breaking?CRV.breaking.ts:0;CRV=v;
 if(JSON.stringify(v.news.map(x=>[x.id,x.ts]))!==sN)loadArticles();
 if(JSON.stringify(v.live.map(x=>[x.id,x.ts]))!==sL){try{refreshPal();renderPal()}catch(e){}}
 if((v.breaking?v.breaking.ts:0)!==sB)loadBreaking();
 crGfx(v)})}
setTimeout(crInit,800);
function gfxPlay(g,ms,ts){killPlayer();clearTimeout(gfxT);mode="gfx";GFXCUR=ts;tv.classList.remove("yt","hasbrk");tv.innerHTML=`<div class="gxw"></div>${sndBtn()}`;JHGFX.mount(tv.querySelector(".gxw"),g,ms);updNow();gfxT=setTimeout(gfxEnd,ms)}
function gfxEnd(){clearTimeout(gfxT);GFXCUR=0;if(mode!=="gfx")return;mode="prog";prog()}

/* Home di JH NEWS: le ultime notizie da leggere */
function renderNewsHome(){const sec=document.getElementById("newsh");if(!sec)return;if(CH!=="news"||!ARTS.length){sec.hidden=true;return}sec.hidden=false;
 sec.querySelector(".nwlist").innerHTML=ARTS.slice().reverse().map(a=>`<article class="nwa"><button type="button" class="nwh" data-art="${esc(a.id)}" aria-expanded="false"><span class="arub">${esc(a.rub)}</span><b>${esc(a.title)}</b>${a.sum?`<span class="nws">${esc(a.sum)}</span>`:""}<small>${esc(a.date)} · ${esc(a.firma)}</small></button><div class="nwbody" hidden>${a.blocks.map(b=>b.k==="h"?`<h4>${esc(b.t)}</h4>`:b.k==="p"?`<p>${esc(b.t)}</p>`:b.k==="ul"?`<ul>${b.items.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:`<div class="nwtw"><table class="atab"><thead><tr>${b.rows[0].map(x=>`<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${b.rows.slice(1).map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`).join("")}<p class="nwf">${esc(a.firma)}</p></div></article>`).join("")}
document.addEventListener("click",e=>{const b=e.target.closest("#newsh [data-art]");if(!b)return;const body=b.nextElementSibling;const open=body.hidden;body.hidden=!open;b.setAttribute("aria-expanded",open)});
function chain(list,end){const step=k=>k<list.length?clip(list[k][0],()=>step(k+1),list[k][1],list[k][2]):end();step(0)}
// --- Promo della prima serata ---
function primeTonight(){try{const n=new Date(),m=n.getHours()*60+n.getMinutes();const p=primeTime(PAL.filter(x=>x[5]>=0));return p&&p[5]>m&&p[5]<1440?p:null}catch(e){return null}}
let promoAt=0;
/* ===== Identità grafica: Prima serata, promozione degli appuntamenti serali ===== */
function promoDue(){try{const T=tonight(CH);if(!T||T.day||T.live)return null;const s=slot();if(isPrime(s.p)||isSpot(s.p))return null;const n=new Date(),m=n.getHours()*60+n.getMinutes();if(m<600)return null;return Date.now()-promoAt>45*60000?T:null}catch(e){return null}}
function psHTML(T){const it=T.it,q=T.q;const st=hhmm(((q[5]%1440)+1440)%1440);const n=new Date(),m=n.getHours()*60+n.getMinutes();const L=Math.max(0,q[5]-m);
 const rel=L<60?"tra "+L+" min":"tra "+Math.floor(L/60)+" h"+(L%60?" "+L%60+" min":"");
 const t=String(it.title||q[1]).replace(/^(🎄|✝)\s*/,"");const meta=[it.gen,q[6]?Math.round(q[6]/60)+" min":"",it.tipo==="adulti"?"VM 14":""].filter(Boolean);
 let ss=null;try{ss=PAL.find(x=>/^Seconda serata/.test(x[2]||"")&&x[5]>q[5])}catch(e){}
 let O=null;try{O=tonight(CH2);if(O&&(O.day||O.live))O=null}catch(e){}
 const on=remHas(it.vid,T.at);
 return`<div class="idn ps${chCls()}" role="status" aria-live="polite" aria-label="Stasera in prima serata alle ${st}: ${esc(t)}">
 <div class="idbg" style="background-image:url(https://i.ytimg.com/vi/${esc(it.vid)}/hqdefault.jpg)"></div><div class="idsweep"></div>
 <div class="idtop"><img src="${BUG}" alt="JH TV"><span class="idlab"><i></i>STASERA</span><span class="idth">${esc(T.th||"In prima serata")}</span></div>
 <div class="psmain"><div class="pstime"><small>IN PRIMA SERATA</small><b>${st}</b><span>${rel}</span></div>
  <div class="idthumb"><img alt="" src="https://i.ytimg.com/vi/${esc(it.vid)}/mqdefault.jpg" onerror="this.parentNode.remove()"></div>
  <div class="idtxt"><h2>${esc(t)}</h2>${it.sub?`<p>${esc(it.sub)}</p>`:""}<div class="idmeta">${meta.map(x=>`<span${x==="VM 14"?' class="vm"':""}>${esc(x)}</span>`).join("")}</div>
  <button type="button" class="psrem${on?" on":""}" data-psrem="1" aria-pressed="${on}">${on?"🔔 Ti avviso io":"🔔 Ricordamelo"}</button></div></div>
 ${ss||O?`<div class="psmore">${ss?`<span><small>SECONDA SERATA</small><b><time>${hhmm(((ss[5]%1440)+1440)%1440)}</time>${esc(String(ss[1]).replace(/^(🎄|✝)\s*/,""))}</b></span>`:""}${O?`<span class="o"><small>STASERA SU ${esc(CHS[CH2].name.toUpperCase())}</small><b><time>${hhmm(((O.q[5]%1440)+1440)%1440)}</time>${esc(String(O.it.title||O.q[1]).replace(/^(🎄|✝)\s*/,""))}</b></span>`:""}</div>`:""}
 <div class="idbar"><i></i></div></div>`}
let psCur=null;
function psPromo(T,after){killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");psCur=T;const ms=8000;
 tv.innerHTML=psHTML(T)+`<button class="skip" data-skip="1">Salta ›</button>${sndBtn()}`;tv.querySelector(".idbar i").style.animationDuration=ms+"ms";updNow();
 let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);psCur=null;after()};const tm=setTimeout(go,ms);skipFn=go}
function start(){playing=true;wake(true);if(CH==="crime"){intro=true;prog();return}if(editorialPause(slot().p)||String(slot().p[4]||"").startsWith("clip:hourly-")){intro=true;prog();return}if(isEditorialSpecial(new Date(),CH)){intro=true;prog();return}if(!intro){intro=true;const s0=slot();(isEvent(s0.p)&&s0.off<300?f=>evCount10(s0.p,()=>chain([["sigla_evento_speciale.mp4","Salta sigla ›"]],f)):f=>chain([[sigla(),"Salta sigla ›"]],f))(()=>ident(prog,true))}else prog()}
// Only the native YouTube iframe. No shield, custom control layer or JH bug.
async function crimeEmbedPlay(s){
 killPlayer();mode="prog";curKey=s.key;HOLD=null;tv.classList.add("yt","crime-embed");tv.classList.remove("hasbrk");label(s);
 tv.innerHTML='<div id="ytp"></div><div class="tvbug crm crime-player-mark" aria-hidden="true"><img src="logo-bug.png" alt=""><em>CRIME</em></div>';const epoch=++playerEpoch;
 const active=()=>playing&&CH==="crime"&&mode==="prog"&&curKey===s.key&&playerEpoch===epoch;
 const unavailable=()=>{if(!active())return;killPlayer();mode="filler";tv.classList.remove("yt","crime-embed");tv.innerHTML='<div class="idn crm" role="status"><div class="idmain"><div class="idtxt"><h2>Programma non disponibile nel player incorporato</h2><p><a href="https://www.youtube.com/watch?v='+encodeURIComponent(s.p[3])+'" target="_blank" rel="noopener noreferrer">Apri il video sul canale YouTube originale</a></p><p>Il palinsesto prosegue al prossimo programma.</p></div></div></div>';updNow()};
 try{await ytApi();if(!active())return;player=new YT.Player("ytp",{host:"https://www.youtube.com",videoId:s.p[3],width:"100%",height:"100%",playerVars:{autoplay:1,playsinline:1,controls:1,fs:1,start:Math.max(0,Math.floor(s.mediaOff||0)),mute:muted?1:0,hl:"it"},events:{onReady:e=>{if(!active())return;try{if(muted)e.target.mute();e.target.playVideo()}catch(err){}},onStateChange:e=>{if(e.data===0&&active()){if(slot().key!==s.key)transition();else crimeSlate(s)}},onError:unavailable}})}catch(e){unavailable()}
}
let SP2026_WAIT_TIMER=0;
async function prog(){
 if(typeof sp2026Waiting==="function"&&sp2026Waiting(CH)){
  clearTimeout(SP2026_WAIT_TIMER);if(mode!=="sp-wait"){killPlayer();mode="sp-wait";tv.classList.remove("yt","hasbrk");tv.innerHTML='<div class="talk-tv-error" role="status"><strong>JH TV</strong><h2>Aggiornamento palinsesto</h2><p>Attendi la conferma della programmazione.</p></div>'}
  SP2026_WAIT_TIMER=setTimeout(()=>{if(playing&&mode==="sp-wait")prog()},250);return;
 }
 clearTimeout(SP2026_WAIT_TIMER);const s0=slot();
 tv.classList.remove("crime-embed");if(CH==="crime"&&crimeEmbedOk(s0.p[3])&&!s0.gap){crimeEmbedPlay(s0);return}
 if(nativeOriginalIs(s0.p)&&!s0.gap){talkPlay(s0);return}if(tgIs(s0.p)&&!s0.gap){tgPlay(s0);return}if(isPromo(s0.p)&&!s0.gap){promoPlay(s0);return}const s=s0;if(s.p[4]===CRIME_SLATE){crimeSlate(s);return}if(s.p[4]===XMAS_SLATE||s.p[4]===FAITH_SLATE||s.p[4]===HOLIDAY_SLATE){xmasSlate(s);return}curKey=s.key;try{const d0=new Date();d0.setHours(0,0,0,0);HOLD=s.p&&s.p[6]&&!s.p[7]?{key:s.key,end:d0.getTime()+s.p[5]*60000+s.p[6]*1000}:null}catch(e){HOLD=null}if(s.gap){mode="prog";filler();return}if(String(s.p[4]||"").startsWith("art:")){artPlay(s);return}mode="prog";tv.classList.add("yt");label(s);
 tv.innerHTML=`<div id="ytp"><div class="svload" role="status"><div><div class="svdots" aria-hidden="true"><i></i><i></i><i></i></div><small>PROGRAMMA IN CARICAMENTO</small><b>${esc(String(s.p[1]||"").replace(/^(🎄|✝)\s*/,""))}</b></div></div></div><div class="shield" data-shield="1"></div><div class="tstrip" aria-hidden="true"><span class="tnum">${CHNUM[CH]}</span><span class="tsl"><i></i>IN DIRETTA</span><span class="tclk">${hhmm(new Date().getHours()*60+new Date().getMinutes())}</span><span class="tfas">${esc(fasciaName())}</span><span class="tfsnow"><small>ORA</small><b></b></span><span class="tfsnext"><small>A SEGUIRE</small><b></b></span><span class="tfsslp" hidden>🌙</span>${vmOf(s.p[3])?'<span class="vm" title="Programma per un pubblico adulto">VM 14</span>':""}</div><div class="tvbug${chCls()}" aria-hidden="true"><img src="${CH==="news"?NEWS_TV_BUG:BUG}" alt="">${CH!=="news"&&CHBADGE[CH]?`<em>${CHBADGE[CH]}</em>`:""}</div><img class="bug" src="${CH==="news"?NEWS_TV_BUG:BUG}" alt="">${CH==="azione"?'<span class="chbug">AZIONE</span>':CH==="avventura"?'<span class="chbug av">AVVENTURA</span>':""}
 <div class="pctl"><div class="ptl${s.p[3]&&!s.p[7]?"":" nos"}" data-tl="1" role="slider" aria-label="Avanzamento del programma" tabindex="-1"><span class="t0">${hhmm(Math.floor(((s.p[5]%1440)+1440)%1440))}</span><div class="tr"><i class="lv" style="width:${s.pct||0}%"></i><i class="ph" style="width:${s.pct||0}%"></i><b class="kn" style="left:${s.pct||0}%"></b></div><span class="t1">${esc(s.nextAt)}</span></div><button class="pbtn main" data-pp="1" aria-label="Pausa">❚❚</button><button class="lbadge" data-live="1" aria-label="Torna in diretta">● LIVE</button>${s.p[3]&&!s.p[7]?'<button class="pill" data-rs="1" aria-label="Guarda dall\'inizio"><span>↺</span><em>Dall\'inizio</em></button><button class="pbtn sk" data-sk="-30" aria-label="Indietro 30 secondi">−30</button><button class="pbtn sk" data-sk="30" aria-label="Avanti 30 secondi">+30</button>':""}
 <div class="ptxt"><b>${esc(s.p[1])}</b><small>${esc(s.p[2]||"JH TV")}</small></div><div class="pnext"><small>A SEGUIRE · ${esc(s.upAt)}</small><b>${esc(s.up[1])}</b></div>
 <button class="pbtn vmb${muted?" vmon":""}" data-vm="1" aria-label="${muted?"Attiva audio (M)":"Togli audio (M)"}">${muted?'🔇<span class="vmt">Attiva audio</span>':"🔊"}</button><input class="vol" type="range" min="0" max="100" value="${VOL}" aria-label="Volume" data-vol="1" style="--v:${VOL}%">
 <button class="pbtn cc${A11Y.cc?" on":""}" data-cc="1" aria-label="Sottotitoli" aria-pressed="${A11Y.cc}" title="Sottotitoli (C)">CC</button><button class="pbtn" data-guide="1" aria-label="Guida TV" title="Guida TV (G)">☰</button>${bugHTML(s.p)}<button class="pbtn fsz" data-zapb="1" aria-label="Cambia canale" title="Cambia canale (Pagina su/giù)">⇅</button><button class="pbtn fsi" data-fsinfo="1" aria-label="Info programma" title="Info (I)">ⓘ</button><button class="pbtn" data-pfs="1" aria-label="Schermo intero">⛶</button></div>${mini}${sndBtn()}`;bugNew(s.p);tickMount();drawBrk();showUI();try{fsInfo();if(isFS())fsState()}catch(e){}try{fsWake();cleanHint()}catch(e){}
 const pendingEpoch=++playerEpoch;await ytApi();if(mode!=="prog"||curKey!==s.key||playerEpoch!==pendingEpoch)return;killPlayer();
 const vid=s.p[3];const pv={autoplay:1,playsinline:1,rel:0,modestbranding:1,controls:0,disablekb:1,fs:0,iv_load_policy:3,cc_load_policy:A11Y.cc?1:0,cc_lang_pref:"it",hl:"it",mute:muted?1:0};
 const live=!!s.p[7];const plist=vid?"":(s.p[4]&&s.p[4]!==JH_DEFAULT?s.p[4]:JH_LIST);if(vid){if(!live)pv.start=(isSpot(s.p)&&s.off<25)?0:s.mediaOff}else{pv.listType="playlist";pv.list=plist;pv.index=plSlot()%JH_COUNT;pv.loop=1}
 const myKey=s.key,myEpoch=playerEpoch;const active=()=>playing&&mode==="prog"&&curKey===myKey&&playerEpoch===myEpoch;let errs=0,started=false,ready=false;
 watchdogPlaylistReady(myKey,plist,myEpoch,()=>ready);
 player=new YT.Player("ytp",{host:vid?"https://www.youtube-nocookie.com":"https://www.youtube.com",width:"100%",height:"100%",videoId:vid||undefined,playerVars:pv,events:{
  onReady:e=>{if(!active())return;ready=true;try{if(!muted)e.target.setVolume(VOL)}catch(err){}if(vid){const d=e.target.getDuration();if(vid===SPOT.vid&&d>5){try{if(Math.abs(d-spotDur())>1){localStorage.setItem("jh_spot_dur",String(Math.round(d)))}}catch(err){}}if(!live&&d&&s.mediaOff>=d-3){gapOrList(myKey);return}try{e.target.playVideo()}catch(err){}}
   else{try{const pl0=e.target.getPlaylist();if(!pl0||!pl0.length)e.target.loadPlaylist({list:plist,listType:"playlist",index:plSlot()%JH_COUNT,startSeconds:0});else e.target.playVideo()}catch(err){}
    let tries=0;const fix=()=>{if(!active())return;try{const pl=e.target.getPlaylist();if(pl&&pl.length){if(plist===JH_LIST)JH_COUNT=pl.length;const want=plSlot()%pl.length;if(e.target.getPlaylistIndex()!==want)e.target.playVideoAt(want);e.target.setLoop(true)}else if(++tries<12)setTimeout(fix,800)}catch(err){}};setTimeout(fix,1200)}
   watchdog(myKey,plist,myEpoch)},
  onStateChange:e=>{if(!active())return;if(e.data===1)started=true;if(e.data===0&&vid)gapOrList(myKey);syncPP();if(e.data!==1)fsWake();else if(!tv.classList.contains("idle"))fsWake()},
  onError:e=>{if(!active())return;if(plist&&++errs<6){try{player.nextVideo()}catch(err){}return}if(plist&&plist!==JH_LIST){fallbackList(myKey);return}if(vid&&!live){stuck("",[100,101,150].includes(Number(e?.data)));return}filler()}}})}
/* Se un video non parte o finisce prima del previsto, riparte la playlist JH TV fino al programma successivo */
function gapOrList(key){const s=slot();if(mode==="prog"&&!String(key||"").includes(SPOT.vid)&&s.key!==key&&!s.gap){transition();return}if(mode==="prog"&&String(key||"").includes(SPOT.vid)){adBumper("close",()=>{mode="prog";const n=slot();if(n.gap||isSpot(n.p))filler();else transition()});return}filler()}
async function listFallback(key,why){if(mode!=="prog"||curKey!==key)return;killPlayer();if(!document.getElementById("ytp"))tv.insertAdjacentHTML("afterbegin",'<div id="ytp"></div>');
 const sm=tv.querySelector(".ptxt small");if(sm&&why)sm.textContent=why;tv.querySelectorAll(".pill,.pbtn.sk").forEach(b=>b.hidden=true);const tl=tv.querySelector(".ptl");if(tl)tl.classList.add("nos");
 await ytApi();if(mode!=="prog"||curKey!==key)return;let errs=0;
 player=new YT.Player("ytp",{host:"https://www.youtube.com",width:"100%",height:"100%",playerVars:{autoplay:1,playsinline:1,rel:0,modestbranding:1,controls:0,disablekb:1,fs:0,iv_load_policy:3,cc_load_policy:A11Y.cc?1:0,cc_lang_pref:"it",hl:"it",mute:muted?1:0,listType:"playlist",list:JH_LIST,index:plSlot()%JH_COUNT,loop:1},events:{
  onReady:e=>{try{const pl=e.target.getPlaylist();if(!pl||!pl.length)e.target.loadPlaylist({list:JH_LIST,listType:"playlist",index:plSlot()%JH_COUNT});else e.target.playVideo()}catch(err){}watchdog(key,JH_LIST)},
  onStateChange:()=>syncPP(),onError:()=>{if(++errs<6){try{player.nextVideo()}catch(err){}}else stuck(JH_LIST)}}})}
try{new MutationObserver(()=>{box.classList.toggle("ytbox",tv.classList.contains("yt"))}).observe(tv,{attributes:true,attributeFilter:["class"]})}catch(e){}
function vmOf(vid){try{if(!vid||!LIB)return false;const it=LIB.find(x=>x.vid===vid);return !!(it&&it.tipo==="adulti")}catch(e){return false}}
function tlTick(){const tl=tv.querySelector(".ptl");if(!tl)return;const s=slot();if(s.gap)return;let lv=s.pct||0,ph=lv;
if(s.p[3]&&!s.p[7]&&player&&player.getCurrentTime&&s.key===curKey){try{const D=s.p[6]||player.getDuration()||1;lv=Math.min(100,s.off/D*100);ph=Math.min(lv,Math.max(0,player.getCurrentTime()-tgOffset(s.p))/D*100)}catch(e){}}
 tl.querySelector(".lv").style.width=lv+"%";tl.querySelector(".ph").style.width=ph+"%";tl.querySelector(".kn").style.left=ph+"%";tl.classList.toggle("shift",lv-ph>.4)}
setInterval(()=>{if(mode==="prog")tlTick()},1000);
function fasciaName(){const d=new Date(),g=d.getDay(),n=d.getHours()*60+d.getMinutes();if(isEditorialSpecial(d,CH))return specialName(d,CH);if(CH==="crime")return "JH Crime · Programmazione in avvio";if(CH==="commedia")return n>=1350||n<420?"JH Commedia · Seconda serata":n>=1260?"JH Commedia · Prima serata":"JH Commedia";if(CH==="animazione")return n>=1350||n<420?"JH Animazione · Seconda serata":n>=1260?"JH Animazione · Prima serata":"JH Animazione";if(CH==="avventura")return n>=1350||n<420?"JH Avventura · Seconda serata":n>=1260?"JH Avventura · Prima serata":"JH Avventura";if(CH==="azione")return n>=1350||n<420?"JH Azione · Seconda serata":n>=1260?"JH Azione · Prima serata":"JH Azione";if(CH==="news")return n<420?"JH NEWS · Notte":n<720?"JH NEWS · Mattina":n<1140?"JH NEWS · Pomeriggio":"JH NEWS · Sera";if(n<420||n>=1410)return"Notte · Repliche";
 if(g===0)return"Domenica · Fede";if(jhCinemaDay(d)){const p=PAL.length?slot().p:null,it=p&&(LIB||[]).find(x=>x.vid===p[3]);return it?.cats?.[0]?"JH TV · "+it.cats[0]:"JH TV · Cinema e Originals"}if(g===6)return"Sabato nerd e fantasy";
 return n<720?"Ragazzi e giovani":n<900?"Film fantasy":n<1200?"Documentari e report":"Prima serata · Film"}
setInterval(()=>{if(mode!=="prog"||!tv.classList.contains("yt"))return;const d=new Date();const c=tv.querySelector(".tclk");if(c)c.textContent=hhmm(d.getHours()*60+d.getMinutes());
 const f=tv.querySelector(".tfas");if(f)f.textContent=fasciaName();const s=slot();const pr=tv.querySelector(".pprog i");if(pr&&!s.gap)pr.style.width=s.pct+"%";
 const nx=tv.querySelector(".pnext");if(nx&&s.next){const t=s.up[1],k=s.upAt+t;if(nx.dataset.k!==k){nx.dataset.k=k;nx.innerHTML="<small>A SEGUIRE · "+esc(s.upAt)+"</small><b>"+esc(t)+"</b>"}}},1000);
// ---- js/main/06-tg-diffusione.js ----
/* Manifesto delle sole edizioni originali già esportate e verificate.
   Nessun URL remoto arbitrario e nessuna edizione di ieri. */
let TG_MEDIA=[],TG_FETCH=0,TG_TIMER=null;
function tgValidateManifest(m,day=tgDateKey(tgRomeDate())){
 if(!m||m.version!==1||!Array.isArray(m.editions))return [];
 const allowed=new Set(["mattina","giorno","sera","riepilogo","news","straordinaria"]),seen=new Set(),out=[];
 for(const a of m.editions){if(!a||a.date!==day||!allowed.has(a.slot)||!Number.isFinite(a.duration)||a.duration<5||a.duration>300)continue;
  if(!/^[a-zA-Z0-9_-]+\.mp4$/.test(a.file)||!a.file.startsWith(day+"-")||!a.verifiedAt||!Number.isFinite(Date.parse(a.verifiedAt)))continue;
  const k=a.slot+"|"+a.file;if(seen.has(k))continue;seen.add(k);out.push({date:a.date,slot:a.slot,file:a.file,duration:a.duration,verifiedAt:a.verifiedAt,includesWeather:a.includesWeather===true,title:String(a.title||"JH NEWS").slice(0,120)})}
 return out.sort((a,b)=>Date.parse(b.verifiedAt)-Date.parse(a.verifiedAt));
}
async function tgLoadManifest(){try{const r=await fetch("./media/tg/editions.json?ts="+Date.now(),{cache:"no-store"});if(!r.ok)return;const m=await r.json();TG_MEDIA=tgValidateManifest(m);TG_FETCH=Date.now()}catch(e){}}
function tgSelectMedia(id,when=Date.now()){
 const day=tgDateKey(tgRomeDate(new Date(when)));
 const valid=TG_MEDIA.filter(a=>a.date===day&&Date.parse(a.verifiedAt)<=when);
 if(id==="news")return valid[0]||null;
 const editions=["mattina","giorno","sera","riepilogo"],idx=editions.indexOf(id);
 // Niente anticipazioni: prima dell'orario ufficiale, anche un TG già
 // prodotto resta fuori. Se manca l'edizione della fascia, si ripete
 // l'ultima edizione del giorno disponibile; mai quella di ieri.
 const eligible=valid.filter(a=>a.slot==="news"||a.slot==="straordinaria"||(idx>=0&&editions.indexOf(a.slot)>=0&&editions.indexOf(a.slot)<=idx));
 const exact=eligible.find(a=>a.slot===id),special=eligible.find(a=>a.slot==="straordinaria");
 return special&&(!exact||Date.parse(special.verifiedAt)>Date.parse(exact.verifiedAt))?special:exact||eligible[0]||null;
}
function tgArticleDate(a){
 const m=String(a.date||"").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m)return new Date(+m[3],+m[2]-1,+m[1]).getTime();
 const x=String(a.date||"").toLowerCase().match(/(\d{1,2})\s+([a-zà]+)\s+(\d{4})/);const months=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];if(x&&months.includes(x[2]))return new Date(+x[3],months.indexOf(x[2]),+x[1]).getTime();return Date.parse(a.date)||0;
}
function tgNewsArticles(){
 const day=tgRomeDate();day.setHours(0,0,0,0);const cutoff=day.getTime()-86400000;
 const seen=new Set(),L=[];
 for(const a of [...(ARTS||[])].reverse()){
  if(!a.ver||!a.title||!(a.exp&&a.exp>Date.now())&&tgArticleDate(a)<cutoff)continue;
  const k=a.title.trim().toLowerCase().replace(/\W+/g," ");if(seen.has(k))continue;seen.add(k);L.push(a);
 }
 return L;
}
function tgImage(a){try{const u=new URL(String(a?.image||""),location.href);return u.origin===location.origin&&u.pathname.includes("/img/news/")?u.href:""}catch(e){return ""}}
function tgCard(s,index){
 const L=tgNewsArticles(),a=L.length?L[index%L.length]:null,img=tgImage(a);
 tv.innerHTML=`<section class="tg-news-card${img?" tg-has-image":""}" aria-label="JH NEWS"><header>${CH==="news"?`<img class="news-card-logo" src="${NEWS_BUG}" alt="JH NEWS">`:`<b>JH <em>NEWS</em></b>`}<span>${esc(s.p[1])}</span><time>${tgClock(tgRomeDate().getHours()*60+tgRomeDate().getMinutes())}</time></header><main>${img?`<img alt="Grafica editoriale JH NEWS" src="${esc(img)}">`:""}<div><small>${esc(a?.rub||"REDAZIONE")}</small><h2>${esc(a?.title||"Notizie in aggiornamento")}</h2><p>${esc(String(a?.sum||a?.body||"La redazione sta verificando le prossime notizie.").slice(0,380))}</p></div></main><footer>${esc(a?.src?"Fonte: "+a.src:"JH NEWS · Aggiornamento in corso")}<span>${a?"Notizie verificate · servizio grafico":"Nessun servizio video disponibile"}</span></footer></section>${sndBtn()}`;
 label(s);
}
let NEWS_HOURLY_SEEN="";
function newsHourlyDue(s,clock=tgRomeDate()){
 if(CH!=="news"||!s||s.rem*60<HOURLY_SPOT_SEC+1)return null;
 const h=clock.getHours(),k=tgDateKey(clock)+"|"+h;
 if(NEWS_HOURLY_SEEN===k)return null;
 try{if(localStorage.getItem("jh_news_hourly_spot")===k)return null}catch(e){}
 return {key:k,asset:hourlyAsset(h*60)};
}
function newsHourlyPromo(live,valid,update){
 const due=newsHourlyDue(live);if(!due)return false;
 NEWS_HOURLY_SEEN=due.key;try{localStorage.setItem("jh_news_hourly_spot",due.key)}catch(e){}
 const p=due.asset;
 tv.innerHTML=`<video class="intro promo" src="${p.src}" playsinline autoplay preload="auto"${muted?" muted":""}></video><span class="promol">JH NEWS · SPOT</span>${sndBtn()}`;
 label(live);const v=tv.querySelector("video");v.muted=muted;v.volume=(VOL||100)/100;
 let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(TG_TIMER);if(valid()&&tv.contains(v))update()};
 v.addEventListener("ended",finish,{once:true});v.addEventListener("error",finish,{once:true});
 clearTimeout(TG_TIMER);TG_TIMER=setTimeout(finish,p.sec*1000+500);
 v.play().catch(()=>{if(!v.muted){v.muted=true;v.play().catch(finish)}else finish()});return true;
}

function tgPlay(s){
 killPlayer();clearTimeout(TG_TIMER);HOLD=null;mode="tg";curKey=s.key;tv.classList.remove("yt","hasbrk","idle");
 if(window.JHWeather)JHWeather.start();
 const id=String(s.p[4]).slice(3),loopMorning=CH==="jhtv"&&id==="mattina"&&s.p[5]===420,rolling=id==="news"||loopMorning||(id==="mattina"&&s.p[6]>1800),cycle=rolling?900:s.p[6];let failed="";
 const valid=()=>playing&&mode==="tg"&&curKey===s.key&&slot().key===s.key;
 const update=()=>{
  if(!valid())return;
  const live=slot(),off=Math.max(0,live.off),pos=rolling?off%cycle:off,block=Math.floor(off/cycle);
  // Slot e scadenza fissi, solo il contenuto giornalistico viene aggiornato.
  const media=tgSelectMedia(id),d=media?Math.min(media.duration,cycle):0;
  const mediaPos=loopMorning&&d>0?off%d:pos;
  if(media&&media.file!==failed&&(loopMorning||mediaPos<d-.25)){
   tv.innerHTML=`<video class="tg-news-video" src="./media/tg/${esc(media.file)}" playsinline autoplay preload="auto"${loopMorning?" loop":""}${muted?" muted":""}></video><span class="tg-news-bug">${CH==="news"?`<img src="${NEWS_TV_BUG}" alt="JH NEWS">`:`JH NEWS`}</span>${sndBtn()}`;
   label(live);if(media.slot==="straordinaria")now.textContent="● EDIZIONE STRAORDINARIA · "+media.title;else if(media.slot!==id&&id!=="news")now.textContent="● IN ONDA · "+media.title+" · replica";const v=tv.querySelector("video");v.muted=muted;v.volume=(VOL||100)/100;
   let done=false;const active=()=>!done&&valid()&&tv.contains(v);
   const next=()=>{if(!active())return;done=true;clearTimeout(TG_TIMER);failed=rolling&&Math.floor(slot().off/cycle)!==block?"":media.file;update()};
   v.addEventListener("loadedmetadata",()=>{if(active()&&(!rolling||loopMorning||Math.floor(slot().off/cycle)===block))try{v.currentTime=Math.max(0,Math.min(v.duration-.2,mediaPos))}catch(e){}},{once:true});
   v.addEventListener("error",next,{once:true});v.addEventListener("ended",next,{once:true});
   // La durata in manifesto indica quando controllare il video, non quando
   // tagliarlo: caricamento e buffering possono ritardare la fine reale.
   // Restiamo tassativamente nello slot/ciclo prenotato. Se il media non
   // avanza per 5s oltre il controllo nominale, tornano schede/meteo/spot.
   const left=()=>{const n=slot();return Math.max(0,Math.min(loopMorning?Infinity:(block+1)*cycle-n.off,n.p[6]-n.off,n.rem*60))};
   let last=null,advancedAt=0;
   const check=()=>{if(!active())return;const remaining=left();if(v.ended||v.error||remaining<=0)return next();
    const t=v.currentTime,at=Date.now();if(last===null||t>last+.05||(loopMorning&&t<last-.05)){last=t;advancedAt=at}
    if(at-advancedAt>=5000)return next();
    TG_TIMER=setTimeout(check,Math.min(500,remaining*1000));
   };
   clearTimeout(TG_TIMER);TG_TIMER=setTimeout(check,Math.min(Math.max(300,(d-mediaPos)*1000),left()*1000));
   v.play().catch(()=>{if(!active())return;if(!v.muted){setMute(true);v.muted=true;v.play().catch(next)}else next()});return;
  }
  const elapsed=Math.max(0,pos-d),n=Math.floor(elapsed/20)+block*7;
  const weatherAllowed=!!window.JHWeather&&!media?.includesWeather&&cycle-d>=20;
  const startWeather=weatherAllowed?(id==="news"&&media?d:Math.max(d,cycle-(id==="news"?60:30))):cycle;
  const endWeather=Math.min(cycle,startWeather+(id==="news"?60:30));
  if(weatherAllowed&&pos>=startWeather&&pos<endWeather){
   const slice=Math.floor((pos-startWeather)/15);
   const area=id==="news"?JHWeather.groups[(slice+Math.floor(live.p[5]/15))%4]:JHWeather.groups[slice%4];
   JHWeather.renderBroadcast(tv,area,slice*3);tv.insertAdjacentHTML("beforeend",sndBtn());label(live);
   clearTimeout(TG_TIMER);TG_TIMER=setTimeout(()=>{if(valid()){if(rolling&&Math.floor(slot().off/cycle)!==block)failed="";update()}},Math.max(300,Math.min(15-(pos-startWeather)%15,endWeather-pos,cycle-pos,live.p[6]-off)*1000));return;
  }
  if(id==="news"&&newsHourlyPromo(live,valid,update))return;
  tgCard(live,n);const left=Math.min(20-elapsed%20,cycle-pos,live.p[6]-off,pos<startWeather?startWeather-pos:cycle-pos);
  clearTimeout(TG_TIMER);TG_TIMER=setTimeout(()=>{if(valid()){if(rolling&&Math.floor(slot().off/cycle)!==block)failed="";update()}},Math.max(300,left*1000));
 };
 update();if(Date.now()-TG_FETCH>60000)tgLoadManifest();
}
setTimeout(tgLoadManifest,0);setInterval(tgLoadManifest,60000);
/* Non aspetta la conclusione del film né i bumper. Al termine riparte dal
   mediaOff deterministico; funziona anche se la guida è stata aggiornata. */
let editorialDayKey=tgDateKey(tgRomeDate());
setInterval(()=>{
 if(!playing||mode==="capo"||(CH!=="jhtv"&&CH!=="news"))return;/* capo: la festa di Capodanno tiene fermo il video */
 const day=tgDateKey(tgRomeDate());if(day!==editorialDayKey){editorialDayKey=day;refreshPal()}
 const s=slot();if(tgIs(s.p)){
  if(mode!=="tg"||curKey!==s.key)prog();
 }else if(mode==="tg"){clearTimeout(TG_TIMER);prog()}
},500);

/* Puntata originale JH TALK SHOW: il player rispetta la durata effettiva
   verificata, senza playlist di rimpiazzo o replay automatico del giorno prima. */
let TALK_CH="",TALK_TOKEN=0,SP2026_NEXT=null;
// Warm only the next chapter (never the full programme or another channel).
function sp2026ClearNext(){if(!SP2026_NEXT)return;try{SP2026_NEXT.video.removeAttribute("src");SP2026_NEXT.video.load()}catch(e){}SP2026_NEXT=null}
function sp2026WarmNext(p,rem){
 if(typeof special2026Is!=="function"||CH!=="jhtv"||!special2026Is(p)){sp2026ClearNext();return}
 const id=String(p[4]).slice(7),e=sp2026ById(id);if(!e){sp2026ClearNext();return}
 if(SP2026_NEXT?.id!==id){sp2026ClearNext();try{const v=document.createElement("video");v.preload="metadata";v.src=e.url;SP2026_NEXT={id,video:v};v.load()}catch(e){SP2026_NEXT=null;return}}
 if(rem*60<=20&&!document.documentElement.classList.contains("risp")&&SP2026_NEXT.video.preload!=="auto")SP2026_NEXT.video.preload="auto";
}
function sp2026TakeNext(id){if(SP2026_NEXT?.id!==id){sp2026ClearNext();return null}const v=SP2026_NEXT.video;SP2026_NEXT=null;return v.error?null:v}
function talkPlay(s){
 const marker=String(s.p[4]),id=marker.slice(marker.indexOf(":")+1),quiz=quizIs(s.p),format=formatIs(s.p),special=typeof special2026Is==="function"&&special2026Is(s.p),ep=special?sp2026ById(id):format?fpById(id):quiz?JHQuiz.byId(id):typeof JHTalk!=="undefined"?JHTalk.byId(id):null;
 const brand=special?"JH TV · SPECIALE 2026":format?"JH ORIGINALS":quiz?"LA SFIDA":"JH TALK SHOW",archive=special?"./#jhtv":format?"./#format/"+esc(ep?.format||"sotto-la-stessa-stella"):quiz?"./#ondemand":"./talk.html";
 const existing=tv.querySelector("video[data-talk-id]");
 const padding=special?ep?.padding||0:format&&ep?Math.max(0,s.p[6]-ep.duration):quiz&&ep?JHQuiz.playoutPadding(ep,ep.date,s.p[5],CH):!quiz&&ep&&typeof JHTalk!=="undefined"&&typeof JHTalk.playoutPadding==="function"?JHTalk.playoutPadding(ep,ep.date,s.p[5],CH):0;
 const warmAfter=format&&padding>0&&typeof special2026Is==="function"&&special2026Is(s.next);
 if(!special&&!warmAfter)sp2026ClearNext();
 // Non ricreare il video già attivo durante il margine tecnico.
 if(padding&&mode==="talk"&&TALK_CH===CH&&curKey===s.key&&existing?.dataset.talkId===id&&!existing.error){label(s);if(special||warmAfter)sp2026WarmNext(s.next,s.rem);return}
 // Chi è già sintonizzato al cambio programma parte dal fotogramma zero anche
 // se i metadati arrivano dopo; chi entra tardi segue l'offset di palinsesto.
 const fromStart=padding>0&&s.off<=2&&s.mediaOff<=2;
 // La sola coda della puntata delle 23:05 attraversa mezzanotte. Si conserva
 // l'elemento già in riproduzione se è lo stesso episodio sullo stesso canale.
 if(mode==="talk"&&TALK_CH===CH&&s.p[8]>0&&existing?.dataset.talkId===id){
  curKey=s.key;label(s);if(existing.readyState>=1&&Math.abs(existing.currentTime-s.mediaOff)>3)try{existing.currentTime=s.mediaOff}catch(e){}return;
 }
 if(special||warmAfter||existing?.dataset?.talkId?.startsWith("sp2026-"))try{existing?.pause?.()}catch(e){}
 killPlayer();clearTimeout(TG_TIMER);HOLD=null;mode="talk";curKey=s.key;TALK_CH=CH;const token=++TALK_TOKEN;tv.classList.remove("yt","hasbrk","idle");
 const valid=()=>playing&&mode==="talk"&&TALK_TOKEN===token&&TALK_CH===CH&&nativeOriginalIs(slot().p)&&String(slot().p[4])===marker;
 const fail=()=>{if(!valid())return;tv.innerHTML=`<div class="talk-tv-error" role="status"><strong>${brand}</strong><h2>Puntata temporaneamente non disponibile</h2><p>Il palinsesto resta invariato. La trasmissione riprenderà al termine della finestra riservata.</p><button type="button" class="talk-play" data-talk-retry="1">Riprova</button><a href="${archive}">${special?"Torna alla Diretta":"Archivio delle puntate"} ›</a></div>`;label(slot())};
 if(special&&id==="countdown"){
  // Existing Capodanno celebration takes over at 23:59:50; if its UI
  // is unavailable this truthful clock avoids inserting a new film.
  const seconds=Math.max(0,Math.ceil((Date.parse("2026-12-31T23:00:00Z")-Date.now())/1000));
  tv.innerHTML=`<div class="talk-tv-error talk-tv-padding" role="status"><strong>JH TV · SPECIALE 2026</strong><h2>Conto alla rovescia</h2><p id="sp2026-countdown">${seconds} secondi al 2027</p></div>`;label(s);return
 }
 if(!ep||!ep.url){fail();return}
 const rest=()=>{if(!valid())return;const n=slot();tv.innerHTML=`<div class="talk-tv-error talk-tv-padding" role="status"><strong>JH TV</strong><h2>A seguire</h2><p>${esc(n.next?.[1]||"Riprende la programmazione")}</p></div>${sndBtn()}`;label(n)};
 const warmed=special?sp2026TakeNext(id):null;
 tv.innerHTML=`<video class="tg-news-video talk-tv-video" data-talk-id="${esc(id)}" ${warmed?"":`src="${esc(ep.url)}"`} playsinline autoplay preload="metadata"${muted?" muted":""}></video>${!special&&!format&&((!quiz&&ep.visualIdentity==="talk-2027")||(quiz&&ep.visualIdentity==="sfida-2027"))?"":`<span class="talk-tv-bug">${special?"JH <b>SPECIALE 2026</b>":format?"JH <b>ORIGINALS</b>":quiz?"<b>LA SFIDA</b>":"JH <b>TALK SHOW</b>"}</span>`}${sndBtn()}`;
 label(s);let v=tv.querySelector("video");if(warmed){warmed.className=v.className;warmed.dataset.talkId=id;warmed.playsInline=true;warmed.autoplay=true;v.replaceWith(warmed);v=warmed}
 v.muted=muted;v.volume=(VOL||100)/100;const active=()=>valid()&&tv.contains(v);
 const metadata=()=>{if(!active())return;const off=slot().mediaOff,expected=special?ep.durationMs/1000:quiz&&ep.mediaDurationMs?ep.mediaDurationMs/1000:ep.duration;if(!Number.isFinite(v.duration)||Math.abs(v.duration-expected)>(special?0.4:quiz&&ep.mediaDurationMs?1.5:3)){fail();return}
  if(padding&&off>=v.duration-.3){rest();return}
  if(off>=v.duration-.3){fail();return}
  try{v.currentTime=fromStart?0:Math.max(0,off)}catch(e){fail()}};
 v.addEventListener("loadedmetadata",metadata,{once:true});if(warmed&&v.readyState>=1)metadata();
 v.addEventListener("error",()=>{if(active())fail()},{once:true});
 v.addEventListener("ended",()=>{
  // Il fotogramma finale resta visibile fino al prossimo slot; il vero
  // evento ended è osservabile e non modifica il manifesto/On Demand.
  if(active()&&slot().rem*60>(padding||0)+2)fail()
 },{once:true});
 v.play().catch(()=>{if(!active())return;if(!v.muted){setMute(true);v.muted=true;v.play().catch(()=>{if(active())fail()})}else fail()});
 if(special||warmAfter)sp2026WarmNext(s.next,s.rem);
}
setInterval(()=>{
 if(!playing||mode==="capo"||(CH!=="jhtv"&&CH!=="news")){sp2026ClearNext();return}/* capo: la festa di Capodanno tiene fermo il video */
 const s=slot();if(nativeOriginalIs(s.p)&&!s.gap){if(mode!=="talk"||curKey!==s.key)talkPlay(s);else if(typeof special2026Is==="function"){
  if(String(s.p[4])==="sp2026:countdown"){const e=tv.querySelector("#sp2026-countdown");if(e)e.textContent=Math.max(0,Math.ceil((Date.parse("2026-12-31T23:00:00Z")-Date.now())/1000))+" secondi al 2027"}
  else if(special2026Is(s.p)||formatIs(s.p)&&special2026Is(s.next))sp2026WarmNext(s.next,s.rem)
 }}
 else if(mode==="talk"){sp2026ClearNext();++TALK_TOKEN;prog()}
},500);
tv.addEventListener("click",e=>{if(e.target.closest("[data-talk-retry]")&&playing&&nativeOriginalIs(slot().p))talkPlay(slot())});
document.addEventListener("jh-talk-update",()=>{try{refreshPal()}catch(e){}});
document.addEventListener("jh-format-update",()=>{try{refreshPal()}catch(e){}});
document.addEventListener("jh-speciale2026-update",()=>{try{refreshPal()}catch(e){}});
setTimeout(()=>sp2026Load().catch(()=>{}),0);setInterval(()=>sp2026Load().catch(()=>{}),60000);
if(typeof JHTalk!=="undefined")JHTalk.start();

setTimeout(()=>{document.addEventListener("jh-quiz-update",()=>{try{refreshPal();odxRefresh();renderOD()}catch(e){}});JHQuiz.start()},0);
// ---- js/main/07-pagine-dirette.js ----
/* ===== Riprogetto 2026: pannello In onda + home a righe ===== */


/* ===== Pagine e menu: ogni sezione ha la sua pagina ===== */
const PAGES={home:{t:"Home",els:["#phome"]},profilo:{t:"Profilo",els:["#profilo"]},top:{t:"Diretta",els:[".herov2","#home"]},jhtv:{t:"Guida TV",els:["#jhtv"]},ondemand:{t:"On Demand",els:["#ondemand"]},originals:{t:"JH Originals",els:["#originals"]},format:{t:"JH Originals · Format",els:["#jhformat"]},apexframe:{t:"APEX FRAME · JH Originals",els:["#apexframe"]},rawffame:{t:"RAWFFAME · JH Originals",els:["#rawffame"]},"jhtv-ufficiale":{t:"JH TV · Pagina ufficiale",els:["#jhtv-ufficiale"]},associazioni:{t:"JH Associazioni",els:["#associazioni"]},community:{t:"Community",els:["#community"]},proponi:{t:"Proponi il tuo programma",els:["#proponi"]},chisiamo:{t:"Chi siamo",els:["#chisiamo"]},contatti:{t:"Contatti",els:["#contatti"]},lavora:{t:"Lavora con noi",els:["#lavora"]},pubblicita:{t:"Pubblicità",els:["#pubblicita"]},legale:{t:"Note legali e diritti",els:["#legale"]}};
const PALIAS={rimozione:"contatti",film:"ondemand",replay:"ondemand",tv:"top",live:"top",diretta:"top","":"home",inizio:"home"};let curPage="";
function toLive(){tvUser=true;if(curPage!=="top")location.hash="#top";setTimeout(()=>{try{box.scrollIntoView({behavior:"smooth",block:"center"})}catch(e){}},80)}
function route(){const h=decodeURIComponent((location.hash||"#home").slice(1));if(h==="messaggio")return;const gm=h.match(/^guarda\/([\w-]{11})/);if(gm)setTimeout(()=>wpWant(gm[1]),0);const format=fpGet(h),pg=gm?"ondemand":format?"format":h==="format"||h.startsWith("format/")?"originals":/^associazioni\/[a-z0-9-]+$/.test(h)?"associazioni":PAGES[h]?h:(PALIAS[h]!=null?PALIAS[h]:"home");
 const changed=pg!==curPage;curPage=pg;document.body.dataset.page=pg;
 for(const k in PAGES)PAGES[k].els.forEach(sel=>{const el=document.querySelector(sel);if(el)el.classList.toggle("pgoff",k!==pg)});
 if(pg==="associazioni")renderAssociations(h);
 if(pg==="format"){fpRenderPage(format);window.scrollTo(0,0)}else fpStop();
 const navPage=pg==="format"?"originals":pg;
 /* il titolo della pagina è il primo livello per chi usa un lettore di schermo */
 document.querySelectorAll("[data-h1]").forEach(e=>{e.removeAttribute("aria-level");delete e.dataset.h1});const pe=document.querySelector(PAGES[pg].els[0]),h1=pe&&!pe.querySelector("h1")&&pe.querySelector("h2");if(h1){h1.setAttribute("aria-level","1");h1.dataset.h1=1}
 document.querySelectorAll("header#top .menu > a").forEach(a=>a.classList.toggle("cur",a.getAttribute("href")==="#"+navPage));
 document.querySelectorAll(".dnav a").forEach(a=>{const on=a.dataset.pg===navPage;a.classList.toggle("on",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
 document.querySelectorAll(".tabbar [data-tab]").forEach(b=>b.classList.toggle("on",b.dataset.tab===navPage));
 document.body.classList.remove("hsearching");if(pg==="home"){setTimeout(()=>{phHH();phRender();if(changed)phRestore()},20)}if(pg==="profilo")setTimeout(renderProfile,20);if(pg==="ondemand")setTimeout(()=>{try{odRefresh3()}catch(e){}},20);
 document.title=(pg==="top"||pg==="home"?"":format?format.name+" · JH Originals · ":PAGES[pg].t+" · ")+(CH==="jhtv"?(pg==="home"?"JHTV – La web TV di JH Studios | Diretta, film e programmi":"JH TV"):CHS[CH].name+" · JH TV");
 closeDrawer(true);if(pg==="associazioni")window.scrollTo(0,0);if(changed&&pg!=="jhtv-ufficiale")document.getElementById("jhoffspot")?.pause();if(changed&&pg!=="top"){window.scrollTo(0,0)}else if(changed){window.scrollTo(0,0)}
 if(changed)setTimeout(()=>{try{curPage==="top"?tvAuto():tvLeave()}catch(e){}},pg==="top"?400:0);
 if(h==="rimozione")ctSet("rimozione");
 if(pg==="jhtv"){epgTouched=false;setTimeout(()=>{try{renderPal()}catch(e){}},30)}}
/* ===== Dirette TV stile Pluto (14/12/2026): lista dei canali sotto il player, cambio canale istantaneo senza ricaricare la pagina ===== */
const CHCAT={jhtv:"Intrattenimento",azione:"Film",news:"Informazione",avventura:"Film",animazione:"Film",commedia:"Film",crime:"Crime"};
let chWhen="ora",chOpen="",chSig="";
const favCh=()=>{try{return JSON.parse(localStorage.getItem("jh_favch")||"[]")}catch(e){return[]}};
function favChToggle(c){const L=favCh();const i=L.indexOf(c);if(i>=0)L.splice(i,1);else L.push(c);try{localStorage.setItem("jh_favch",JSON.stringify(L))}catch(e){}return i<0}
/* cambia canale nella stessa pagina: il player passa subito al programma in onda sul nuovo canale, dal punto giusto del palinsesto */
function lastchGet(){try{const v=localStorage.getItem("jh_lastch");return v&&CHS[v]&&v!==CH?v:""}catch(e){return""}}
function lastchPaint(){const b=document.getElementById("lastch");if(!b)return;const l=lastchGet();b.hidden=!l;if(l){b.textContent="↩ "+CHS[l].name;b.setAttribute("aria-label","Torna a "+CHS[l].name);b.dataset.ch=l}}
document.getElementById("lastch").addEventListener("click",e=>{const c=e.currentTarget.dataset.ch;if(c)chSwitch(c,true)});
function chSwitch(c,play){if(!CHS[c])return;tvUser=true;if(c===CH){if(play&&!playing)start();return}
 try{localStorage.setItem("jh_lastch",CH)}catch(e){}
 // Crime embeds have their own ad-free document; do not carry auto-ads across its boundary.
 if(c==="crime"||CH==="crime"){const u=new URL(location.href);if(c==="jhtv")u.searchParams.delete("ch");else u.searchParams.set("ch",c);if(play||playing)u.searchParams.set("play","1");else u.searchParams.delete("play");u.hash=(play||playing)?"top":location.hash||"jhtv";location.assign(u.href);return}

 CH=c;BUG=CH==="news"?NEWS_BUG:BASE_BUG;lastchPaint();CH2=CH==="jhtv"?"azione":"jhtv";CHNEXT=CHORD[(CHORD.indexOf(CH)+1)%CHORD.length];
 const H=document.documentElement;CHORD.forEach(x=>H.classList.remove("ch-"+x));H.classList.add("ch-"+CH);
 document.querySelectorAll(".chsw a,.dch a").forEach(a=>{const on=a.dataset.ch===CH;a.classList.toggle("on",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
 const BL={jhtv:'JH TV <span>· la televisione di JH STUDIOS</span>',news:'JH NEWS <span>· l\'informazione di JH STUDIOS</span>',azione:'JH Azione <span>· il canale d\'azione di JH TV</span>',avventura:'JH Avventura <span>· il canale dell\'avventura di JH TV</span>',animazione:'JH Animazione <span>· il canale dell\'animazione di JH TV</span>',commedia:'JH Commedia <span>· il canale della commedia di JH TV</span>',crime:'JH Crime <span>· inchieste, documentari e film crime</span>'};
 const bl=document.querySelector(".brandline");if(bl)bl.innerHTML=BL[CH];const eh=document.querySelector("#jhtv .epgh h2");if(eh)eh.textContent="Il palinsesto di "+CHS[CH].name;
 try{const u=new URL(location.href);if(CH==="jhtv")u.searchParams.delete("ch");else u.searchParams.set("ch",CH);u.searchParams.delete("play");history.replaceState(null,"",u.pathname+u.search+u.hash)}catch(e){}
 document.title=(curPage&&curPage!=="top"&&curPage!=="home"&&PAGES[curPage]?PAGES[curPage].t+" · ":"")+(CH==="jhtv"?"JH TV":CHS[CH].name+" · JH TV");
 try{toast(CHNUM[CH]+" · "+CHS[CH].name)}catch(e){}
 HOLD=null;tdSig="";wkSig="";const p=buildToday();if(p.length)PAL=p;
 [renderPal,renderOnAir,renderToday,renderWeek,renderProssimi,renderNewsHome,loadWeather].forEach(f=>{try{f()}catch(e){}});
 if(playing){killPlayer();clearTimeout(promoT);curKey="";mode="prog";transition()}else{try{poster()}catch(e){}if(play)start()}
 try{updNow()}catch(e){}chSig="";chlRender()}
function chlRows(){const fav=favCh(),n=new Date(),m=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;
 return CHORD.map(c=>{const r=oaChNow(c);const q=r&&r.q;return{c,q,soon:r&&r.soon,pct:r?r.pct:0,end:r?r.end:0,rem:r?Math.max(0,Math.round(r.end-m)):0,fav:fav.includes(c),live:!!(q&&q[7])}})}
lastchPaint();
/* Dopo = il prossimo programma; Stasera = la prima serata, altrimenti quello che c'è alle 21 */
function chWhenQ(c){const d0=new Date();d0.setHours(0,0,0,0);
 if(chWhen==="dopo"){const o=gOn(c),q=o&&(o.soon?o.q:o.nx);if(!q)return o&&tgIs(o.q)?{q:o.q,day:0,at:d0.getTime()+o.q[5]*60000}:null;let at=d0.getTime()+q[5]*60000;const day=at<Date.now()?1:0;return{q,day,at:at+day*864e5}}
 const T=tonight(c);if(T)return{q:T.q,day:T.day,at:T.at};
 const day=new Date().getHours()>=22?1:0,L=epgList(c,day),E=epgEnds(L),from=day?1260:Math.max(1260,(Date.now()-d0.getTime())/60000);
 // Alle 21 può esserci un breve intervallo o una replica non mostrata nella
 // Guida. Mantieni il canale, indicando il primo programma reale successivo.
 const valid=(p,k)=>p[1]&&!isSpot(p)&&p[5]<1440&&E[k]>from;
 const q=L.find((p,k)=>valid(p,k)&&p[5]<=from)||L.find((p,k)=>valid(p,k)&&p[5]>from);return q?{q,day,at:d0.getTime()+day*864e5+q[5]*60000}:null}
const chTh=(c,v,x)=>`<span class="chth${v?"":" noimg"}">${v?`<img alt="" loading="lazy" decoding="async" src="https://i.ytimg.com/vi/${esc(v)}/mqdefault.jpg" onload="this.classList.add('phok')">`:""}<em>${CHNUM[c]}</em>${x||""}</span>`;
function chLater(c,x){const q=x&&x.q;if(!q)return`<li class="chr c-${c}${c===CH?" cur":""}" data-ch="${c}"><button type="button" class="chmain" data-chgo="${c}">${chTh(c,"")}<span class="chtx"><small class="chnm">${esc(CHS[c].name)}</small><b>Programmazione in aggiornamento</b><small class="chrm">Orario non disponibile</small></span></button><span></span></li>`;const t=oaClean(q[1]),k=q[3]||q[1],live=x.at<=Date.now(),on=remHas(k,x.at);
 return`<li class="chr c-${c}${c===CH?" cur":""}" data-ch="${c}"><button type="button" class="chmain" ${live?`data-chgo="${c}"`:`data-chdet="${c}"`}>${chTh(c,q[3])}
  <span class="chtx"><small class="chnm">${esc(CHS[c].name)}</small><b>${esc(t)}</b><small class="chrm">${live?"In onda ora":(x.day?"Domani":"Oggi")+" alle "+hhmm(oaMin(q[5]))} · ${esc(oaDur(q[6])||q[2]||"")}</small></span></button>
  ${live?"<span></span>":`<button type="button" class="chinf" data-chrem="${c}" aria-pressed="${on}" aria-label="${on?"Togli il promemoria di ":"Ricordami "}${esc(t)}">${oaSvg(on?"bellon":"bell")}</button>`}
  ${on&&!live?`<button type="button" class="chauto" role="switch" data-chauto="${c}" aria-checked="${remAuto(k,x.at)}"><span>Cambia canale da solo alle ${hhmm(oaMin(q[5]))}</span><i aria-hidden="true"></i></button>`:""}</li>`}
/* promemoria con «auto»: all'ora giusta il televisore passa da solo su quel canale, con 10 secondi per restare */
const remAuto=(k,at)=>remList().some(r=>r.vid===k&&r.at===at&&r.auto);
function autoZap(){const L=remList(),n=Date.now(),r=L.find(r=>r.auto&&!r.went&&n>=r.at&&n-r.at<6e5);if(!r)return;r.went=r.done=1;remSave(L);
 if(r.ch===CH||!CHS[r.ch]||!playing||!(curPage==="top"||tv.classList.contains("mini")))return;
 const b=document.createElement("div");b.className="hxalert";b.setAttribute("role","alert");b.innerHTML=`<span>Inizia ${esc(r.t)}. Passo a ${esc(CHS[r.ch].name)} tra 10 secondi</span><button type="button">Vai ora</button><button type="button">Resta qui</button>`;document.body.appendChild(b);
 const [va,no]=b.querySelectorAll("button"),t=setTimeout(()=>va.click(),10000);va.onclick=()=>{clearTimeout(t);b.remove();chSwitch(r.ch,true)};no.onclick=()=>{clearTimeout(t);b.remove()}}
setInterval(autoZap,5000);
function chlRender(){const box=document.getElementById("chRows");if(!box||!LIB)return;const R=chlRows();
 document.querySelectorAll("[data-chw]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.chw===chWhen));
 const L=R.slice().sort((a,b)=>(b.fav-a.fav)||(CHORD.indexOf(a.c)-CHORD.indexOf(b.c)));
 const W=chWhen==="ora"?null:L.map(x=>[x.c,chWhenQ(x.c)]);
 const sig=chWhen+"|"+CH+"|"+playing+"|"+chOpen+"|"+(W?JSON.stringify(W.map(([c,x])=>x&&[c,x.q[1],x.at,x.at<=Date.now(),remHas(x.q[3]||x.q[1],x.at),remAuto(x.q[3]||x.q[1],x.at)])):L.map(x=>x.c+(x.q?x.q[1]+x.q[3]+x.q[5]:"")+x.fav+x.soon).join(","));
 chlInizio();if(sig===chSig){chlTick(R);return}chSig=sig;document.getElementById("chTip").hidden=!W;
 const cq=document.getElementById("chQ"),fq=cq.contains(document.activeElement);if(cq.dataset.c!==CH){cq.dataset.c=CH;cq.innerHTML=CHORD.map(c=>`<button type="button" class="c-${c}" data-chgo="${c}" aria-pressed="${c===CH}"><b>${CHNUM[c]}</b>${esc(c==="jhtv"?"JH TV":CHS[c].name.replace(/^JH /,""))}</button>`).join("");
  const on=cq.querySelector("[aria-pressed=true]");cq.scrollLeft=on.offsetLeft-cq.offsetLeft-60;if(fq)on.focus({preventScroll:true})}
 const ae=document.activeElement,fe=ae&&box.contains(ae)?[(ae.closest("[data-ch]")||{dataset:{}}).dataset.ch,ae.className?"."+ae.className.split(" ")[0]:"[data-chfav]"]:null;
 box.innerHTML=W?W.map(([c,x])=>chLater(c,x)).join("")||'<li class="chempty">Palinsesto in caricamento…</li>':L.map(x=>{const c=x.c,q=x.q,cur=c===CH,v=q&&q[3],t=q?oaClean(q[1]):CHS[c].sub;
  const nx=(()=>{try{const B=epgList(c,0);const i=B.findIndex(p=>q&&p[5]===q[5]&&p[1]===q[1]);return B.slice(i+1).filter(p=>!isSpot(p)&&p[1]).slice(0,3)}catch(e){return[]}})();
  const od=v&&odFind(v);
  return`<li class="chr c-${c}${cur?" cur":""}" data-ch="${c}">
  <button type="button" class="chmain" data-chgo="${c}"${cur?' aria-current="true"':""}>${cur?`<span class="sr">${playing?"In riproduzione: ":"Canale selezionato: "}</span>`:""}
   ${chTh(c,v,cur&&playing?'<i class="cheq" aria-hidden="true"><b></b><b></b><b></b></i>':"")}
   <span class="chtx"><small class="chnm">${esc(CHS[c].name)}${x.fav?' <span aria-label="preferito">★</span>':""}${x.live?' · <em class="chlv">LIVE</em>':""}</small><b>${esc(t)}</b><small class="chrm" data-rem="${c}">${chRem(x)}</small>${nx[0]?`<small class="chnx">Poi ${nx[0][0]} · ${esc(oaClean(nx[0][1]))}</small>`:""}<span class="chpb"><i data-pb="${c}" style="width:${Math.round(x.pct)}%"></i></span></span>
  </button>
  <button type="button" class="chinf" data-chinf="${c}" aria-expanded="${chOpen===c}" aria-controls="chx-${c}" aria-label="Altro su ${esc(CHS[c].name)}">${oaSvg("chev")}</button>
  <div class="chx" id="chx-${c}"${chOpen===c?"":" hidden"}>${q?`<p class="chxsub">${esc(q[2]||"")}</p><p class="chxt">${hhmm(oaMin(q[5]))} – ${hhmm(oaMin(Math.round(x.end)))}</p>`:""}
   ${nx.length?`<ol>${nx.map(p=>`<li><time>${p[0]}</time><span>${esc(oaClean(p[1]))}</span></li>`).join("")}</ol>`:""}
   <div class="chxb">${od?`<a class="chxgo" href="#guarda/${esc(v)}">${oaSvg("restart")}Dall'inizio</a>`:""}<button type="button" data-chfav="${c}" aria-pressed="${x.fav}">${x.fav?"★ Tra i preferiti":"☆ Preferito"}</button><button type="button" data-chguide="${c}">Guida TV</button></div></div></li>`}).join("");
 if(fe&&fe[0]){const el=box.querySelector(`[data-ch="${fe[0]}"] ${fe[1]}`);if(el)el.focus({preventScroll:true})}}
/* Un film che comincia adesso, o tra poco, su un altro canale: si vede dall'inizio senza cercarlo */
function chlInizio(){const box=document.getElementById("chIniz");if(!box||!LIB)return;const n=tgRomeDate(),m=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;let b=null;
 for(const c of CHORD)if(c!==CH&&c!=="news")for(const q of epgList(c,0)){const tra=q[5]-m;if(!q[3]||q[7]||q[6]<2400||tra<-5||tra>20)continue;if(!b||tra<b.tra)b={c,q,tra}}
 if(!b){box.hidden=true;box.dataset.k="";return}
 const at=Math.round(new Date().setHours(0,0,0,0)+b.q[5]*60000),on=remAuto(b.q[3],at),ora=b.tra<=1,k=[b.c,b.q[3],ora,on,ora||Math.round(b.tra)].join("|");if(box.dataset.k===k)return;box.dataset.k=k;box.hidden=false;
 box.innerHTML=`<div><small>${ora?"Comincia ora su ":"Tra "+Math.round(b.tra)+" min su "}${esc(CHS[b.c].name)}</small><b>${esc(oaClean(b.q[1]))}</b></div><button type="button" ${ora?`data-chgo="${b.c}"`:`data-chiniz="${b.c}" data-v="${esc(b.q[3])}" data-at="${at}" aria-pressed="${on}"`}>${ora?"Guarda dall'inizio":on?"Cambio io":"Portami lì"}</button>`}
const chRem=x=>!x.q?"":x.soon?"Inizia alle "+hhmm(oaMin(x.q[5])):x.live?"In diretta":tgSempre(x.q)?"Sempre in onda":x.rem>10&&(x.end-x.q[5])*x.pct<=1000?"Appena iniziato · "+oaDur(x.rem*60):x.rem?"Ancora "+oaDur(x.rem*60):"Sta finendo";
/* aggiornamento leggero ogni pochi secondi: barra di avanzamento e minuti rimasti */
function chlTick(R){R=R||chlRows();R.forEach(x=>{const b=document.querySelector(`#chRows [data-pb="${x.c}"]`);if(b)b.style.width=Math.round(x.pct)+"%";const t=document.querySelector(`#chRows [data-rem="${x.c}"]`);if(t&&x.q)t.textContent=chRem(x)})}
document.getElementById("chl").addEventListener("click",e=>{const t=e.target;
 const w=t.closest("[data-chw]");if(w){chWhen=w.dataset.chw;chlRender();return}
 const f=t.closest("[data-chfav]");if(f){const on=favChToggle(f.dataset.chfav);toast(on?CHS[f.dataset.chfav].name+" ora è in cima ai tuoi canali":"Tolto dai preferiti");chSig="";chlRender();return}
 const au=t.closest("[data-chauto]");if(au){const x=chWhenQ(au.dataset.chauto),L=remList(),r=x&&L.find(r=>r.vid===(x.q[3]||x.q[1])&&r.at===x.at);if(r){r.auto=!r.auto;remSave(L);toast(r.auto?"Alle "+hhmm(oaMin(x.q[5]))+" passo a "+CHS[r.ch].name+", se stai guardando la diretta":"Resti sul tuo canale")}chSig="";chlRender();return}
 const z=t.closest("[data-chiniz]");if(z){const c=z.dataset.chiniz,at=+z.dataset.at,v=z.dataset.v,ti=oaClean(z.previousElementSibling.lastChild.textContent);if(remAuto(v,at)){remToggle({vid:v,at,t:ti,ch:c})}else{if(!remHas(v,at))remToggle({vid:v,at,t:ti,ch:c});const L=remList(),x=L.find(r=>r.vid===v&&r.at===at);if(x){x.auto=true;remSave(L)}toast("Alle "+hhmm(oaMin(new Date(at).getHours()*60+new Date(at).getMinutes()))+" passo a "+CHS[c].name+", se stai guardando la diretta")}chlInizio();return}
 const r=t.closest("[data-chrem]");if(r){const c=r.dataset.chrem,x=chWhenQ(c);if(x)remToggle({vid:x.q[3]||x.q[1],at:x.at,t:oaClean(x.q[1]),ch:c});chSig="";chlRender();return}
 const de=t.closest("[data-chdet]");if(de){const c=de.dataset.chdet,x=chWhenQ(c);if(x)epgDetail(c,x.day,epgList(c,x.day).findIndex(p=>p[5]===x.q[5]&&p[1]===x.q[1]));return}
 const i=t.closest("[data-chinf]");if(i){chOpen=chOpen===i.dataset.chinf?"":i.dataset.chinf;chSig="";chlRender();return}
 const gd=t.closest("[data-chguide]");if(gd){palCh=gd.dataset.chguide===CH?"":gd.dataset.chguide;location.hash="#jhtv";return}
 const g=t.closest("[data-chgo]");if(g){const c=g.dataset.chgo;if(c===CH){if(!playing)start();else if(innerWidth<=760)window.scrollTo({top:0,behavior:"smooth"})}else chSwitch(c,true);return}});
document.getElementById("chQ").addEventListener("click",e=>{const b=e.target.closest("[data-chgo]");if(b)chSwitch(b.dataset.chgo,true)});
setInterval(()=>{if(curPage==="top"&&!document.hidden)chlRender()},5000);setTimeout(chlRender,800);setTimeout(chlRender,3000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)chlRender()});
// ---- js/main/08-associazioni.js ----
/* JH Associazioni: directory e profili, senza modifiche alla Regia o registrazioni esterne. */
const JHA_CATS=["Cultura","Volontariato","Sociale","Territorio","Sport","Ambiente","Educazione"];
const jhaData=()=>{const L=window.JHTV_ASSOCIAZIONI;return Array.isArray(L)?L.filter(x=>x&&/^[a-z0-9-]+$/.test(x.id||"")&&x.name&&JHA_CATS.includes(x.category)):[]};
const jhaSaved=()=>{try{const x=JSON.parse(localStorage.getItem("jh_assoc_follow")||"[]");return Array.isArray(x)?x:[]}catch(e){return[]}};
const jhaSet=L=>{try{localStorage.setItem("jh_assoc_follow",JSON.stringify(L))}catch(e){}};
const jhaUrl=u=>{try{const x=new URL(u);return x.protocol==="https:"?x.href:""}catch(e){return""}};
const jhaLogo=u=>/^img\/[\w./-]+\.(?:png|webp|jpe?g|svg)$/i.test(u||"")&&!u.includes("..")?u:"";
const jhaIcons={Cultura:'<path d="M7 6h22v24H7zM11 12h14M11 17h14M11 22h10" />',Volontariato:'<path d="M18 29 7 19a6 6 0 0 1 11-7 6 6 0 0 1 11 7z"/>',Sociale:'<circle cx="18" cy="12" r="5"/><path d="M8 28v-4a10 10 0 0 1 20 0v4z"/>',Territorio:'<path d="m3 28 11-16 7 10 5-7 7 13z"/><circle cx="25" cy="8" r="3"/>',Sport:'<circle cx="18" cy="18" r="12"/><path d="m18 6 4 9 10 3-10 3-4 9-4-9-10-3 10-3z"/>',Ambiente:'<path d="M29 7C7 7 5 26 18 29 28 26 29 15 29 7zM8 30 25 12"/>',Educazione:'<path d="m3 12 15-6 15 6-15 6zM9 15v11l9 4 9-4V15"/>'};
const jhaIcon=cat=>`<svg viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${jhaIcons[cat]||jhaIcons.Sociale}</svg>`;
const jhaMark=a=>jhaLogo(a.logo)?`<img src="${esc(a.logo)}" alt="">`:jhaIcon(a.category);
let jhaFilter="Tutte",jhaQuery="";
function jhaCards(){
 const box=document.getElementById("jha-grid");if(!box)return;
 const q=jhaQuery.toLocaleLowerCase("it"),saved=jhaSaved(),A=jhaData().filter(a=>(jhaFilter==="Tutte"||(jhaFilter==="Seguite"?saved.includes(a.id):a.category===jhaFilter))&&(!q||[a.name,a.summary,a.city,a.category].join(" ").toLocaleLowerCase("it").includes(q)));
 box.innerHTML=A.length?A.map(a=>`<article class="jha-card"><a href="#associazioni/${esc(a.id)}"><span class="jha-art"><span class="jha-mark">${jhaMark(a)}</span><span class="jha-chip">${esc(a.category)}</span></span><div class="jha-cardtext"><small>${esc(a.city||"")}${window.JHTV_ASSOCIAZIONI_DEMO?" · ESEMPIO":""}</small><h3>${esc(a.name)}</h3><p>${esc(a.summary||"")}</p><span class="jha-open">Scopri l'associazione <b>↗</b></span></div></a></article>`).join(""):`<div class="jha-empty"><h3>${jhaData().length?"Nessun risultato":"Le prime associazioni arriveranno qui"}</h3><p>${jhaData().length?"Cambia il filtro o prova un'altra ricerca.":"Uno spazio dedicato a chi opera per le persone, la cultura e il territorio."}</p></div>`;
 const result=document.getElementById("jha-count");if(result)result.textContent=A.length===1?"1 associazione":A.length+" associazioni";
}
function renderAssociations(h){
 const box=document.getElementById("jha-view");if(!box)return;
 const id=h.startsWith("associazioni/")?h.slice("associazioni/".length):"",a=jhaData().find(x=>x.id===id);
 const demo=window.JHTV_ASSOCIAZIONI_DEMO===true?'<div class="jha-demo">ANTEPRIMA · Associazioni immaginarie a scopo dimostrativo</div>':"";
 if(a){
  const on=jhaSaved().includes(a.id),site=jhaUrl(a.website),p=Array.isArray(a.projects)?a.projects:[],catalog=Array.isArray(a.videos)?a.videos.filter(v=>/^[\w-]{11}$/.test(v.id||"")&&(LIB||[]).some(it=>it.vid===v.id&&it.on&&/^(produzione propria|autorizzazione scritta|creative commons)$/i.test(it.dir))):[];
  box.innerHTML=demo+`<nav class="apxnav" aria-label="Associazioni"><a href="#associazioni">‹ JH Associazioni</a><a href="#home">JH TV ›</a></nav>
  <div class="jha-profile"><div class="jha-profileart"><span class="jha-mark">${jhaMark(a)}</span><span class="jha-chip">${esc(a.category)}</span></div><div><span class="jha-k">JH ASSOCIAZIONI · ${esc(a.city||"")}</span><h2 id="jhah">${esc(a.name)}</h2><p class="apxlead">${esc(a.summary||"")}</p><div class="apxcta"><button class="apxplay" type="button" data-jha-follow="${esc(a.id)}" aria-pressed="${on}">${on?"✓ Segui già":"Segui"}</button><button class="apxghost" type="button" data-jha-share="${esc(a.id)}">Condividi</button>${site?`<a class="apxghost" href="${esc(site)}" target="_blank" rel="noopener noreferrer">Sito ufficiale ↗</a>`:""}</div></div></div>
  <section class="jha-about"><h3 class="apxh3">Chi siamo</h3><p>${esc(a.about||a.summary||"")}</p></section>
  ${p.length?`<section><h3 class="apxh3">Progetti e iniziative</h3><div class="jha-projects">${p.map(x=>`<article><span>${jhaIcon(a.category)}</span><h4>${esc(x.title||"")}</h4><p>${esc(x.desc||"")}</p></article>`).join("")}</div></section>`:""}
  ${catalog.length?`<section><h3 class="apxh3">Video dell'associazione</h3><div class="apxgrid">${catalog.map(v=>`<button class="apxc" type="button" data-jha-video="${esc(v.id)}"><span class="th"><img loading="lazy" src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt=""></span><b>${esc(v.title||"Video")}</b></button>`).join("")}</div></section>`:""}
  <div class="apxpro"><div><h3>Scopri anche le altre realtà</h3><p>Torna alla vetrina delle associazioni.</p></div><a href="#associazioni">Tutte le associazioni</a></div>`;
 }else{
  box.innerHTML=demo+`<nav class="apxnav" aria-label="Sezione"><a href="#home">‹ JH TV</a><a href="#originals">JH Originals ›</a></nav>
  <header class="jha-hero"><div><span class="jha-k">JH TV · PERSONE E TERRITORIO</span><h2 id="jhah">JH <span>Associazioni</span></h2><p class="apxlead">Uno spazio per le realtà che fanno la differenza. Scopri chi sono, le loro iniziative e come partecipare.</p><div class="apxcta"><a class="apxplay" href="#contatti">Proponi la tua associazione</a></div></div><div class="jha-heromark" aria-hidden="true"><div class="jha-orbit"><span>${jhaIcon("Cultura")}</span><span>${jhaIcon("Sociale")}</span><span>${jhaIcon("Volontariato")}</span></div><img src="logo-bug.png" alt=""></div></header>
  <div class="jha-head"><div><h3 class="apxh3">Scopri le associazioni</h3><small id="jha-count"></small></div><label class="jha-search"><svg aria-hidden="true"><use href="#i-search"/></svg><input id="jha-search" type="search" placeholder="Cerca per nome o città" aria-label="Cerca associazioni" value="${esc(jhaQuery)}"></label></div>
  <div class="jha-filters" role="group" aria-label="Filtra associazioni">${["Tutte","Seguite",...JHA_CATS].map(c=>`<button type="button" data-jha-cat="${c}" aria-pressed="${c===jhaFilter}">${c}</button>`).join("")}</div>
  ${id?'<p role="status">Associazione non disponibile.</p>':""}<div id="jha-grid" class="jha-grid" aria-live="polite"></div>
  <div class="apxpro"><div><h3>Sei un'associazione?</h3><p>Presenta i tuoi progetti e racconta il tuo impegno alla community di JH TV.</p></div><a href="#contatti">Contattaci</a></div>`;
  jhaCards();
 }
}
(()=>{const sec=document.getElementById("associazioni");if(!sec)return;
 sec.addEventListener("input",e=>{if(e.target.id==="jha-search"){jhaQuery=e.target.value;jhaCards()}});
 sec.addEventListener("click",e=>{
  const cat=e.target.closest("[data-jha-cat]");if(cat){jhaFilter=cat.dataset.jhaCat;sec.querySelectorAll("[data-jha-cat]").forEach(b=>b.setAttribute("aria-pressed",b===cat));jhaCards();return}
  const fol=e.target.closest("[data-jha-follow]");if(fol){const id=fol.dataset.jhaFollow,L=jhaSaved(),on=!L.includes(id);jhaSet(on?L.concat(id):L.filter(x=>x!==id));fol.setAttribute("aria-pressed",on);fol.textContent=on?"✓ Segui già":"Segui";return}
  const sh=e.target.closest("[data-jha-share]");if(sh){const u="https://jhtv.eu/#associazioni/"+sh.dataset.jhaShare;if(window.JHTV_ASSOCIAZIONI_DEMO){toast("Anteprima: link non pubblico");return}if(navigator.share)navigator.share({url:u}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>toast("Link copiato")).catch(()=>{});return}
  const v=e.target.closest("[data-jha-video]");if(v)odOpen(v.dataset.jhaVideo)
 });
})();
// ---- js/main/08-ondemand-esplora.js ----
/* ===== On Demand v3 (14/12/2026): Esplora a righe, in evidenza, filtri per durata e ordinamento, La mia lista, Sorprendimi ===== */
let odSortV="",odYearV="",odDurV="",odSeenV=false,odSV=null,odV=(()=>{try{return localStorage.getItem("jh_odv")||"exp"}catch(e){return"exp"}})(),odSpotI=0,odSpotT=null,odRacc="";
function odTools(L){if(odYearV)L=L.filter(it=>String(it.yr)===odYearV);if(odDurV)L=L.filter(it=>{const m=(it.dur||0)/60;return odDurV==="s"?m<30:odDurV==="m"?m>=30&&m<=90:m>90});
 if(odSeenV){const p=odProg();L=L.filter(it=>!odSeenIt(p[it.vid]))}
 if(odSortV==="new")L=L.slice().sort((a,b)=>pubDn(b)-pubDn(a));else if(odSortV==="az")L=L.slice().sort((a,b)=>phT(a.title).localeCompare(phT(b.title),"it"));else if(odSortV==="short")L=L.slice().sort((a,b)=>(a.dur||0)-(b.dur||0));else if(odSortV==="long")L=L.slice().sort((a,b)=>(b.dur||0)-(a.dur||0));
 return L}
function odSetView(v,noSave){if(!["exp","cat","rep","my"].includes(v))v="exp";odV=v;document.getElementById("ondemand").dataset.v=v;if(!noSave)try{localStorage.setItem("jh_odv",v)}catch(e){}
 document.querySelectorAll(".odseg [data-odv]").forEach(x=>{const on=x.dataset.odv===v;x.classList.toggle("on",on);x.setAttribute("aria-selected",on)});
 const S={exp:"odexpv",cat:"odcatv",rep:"odrepv",my:"odmyv"};for(const k in S){const el=document.getElementById(S[k]);if(el)el.hidden=k!==v}
 try{if(v==="rep")renderRP();if(v==="cat")renderOD();if(v==="exp")odExp();if(v==="my")odMy()}catch(e){}}
/* Ricerca nei titoli: inizio di parola, senza accenti; prima il titolo, poi autore e genere, poi la descrizione.
   Se non c'è niente, tollera un errore di battitura («palremo» trova «Palermo»). */
function odW(x){return" "+srNorm(x).replace(/[^a-z0-9]+/g," ").trim()+" "}
function odDist(a,b){let p=[...Array(b.length+1).keys()],pp=null;for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(pp&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])c[j]=Math.min(c[j],pp[j-2]+1)}pp=p;p=c}return p[b.length]}
function odSearch(q,all){const Q=odW(q).trim(),T=Q.split(" ").filter(Boolean);if(!T.length)return{L:[],fuzzy:false};
 const X=all.map(it=>({it,t:odW(it.title),c:odW([wpCreator(it),(it.cats||[]).join(" "),it.gen||"",phYear(it)].join(" ")),s:odW([it.sub,it.plot,odLabel(odCatOf(it))].join(" "))}));const out=[];
 for(const x of X){let sc=x.t.startsWith(" "+Q)?-1:0,ok=true;for(const t of T){if(x.t.includes(" "+t))continue;if(x.c.includes(" "+t))sc+=1;else if(x.s.includes(" "+t)||(t.length>3&&x.t.includes(t)))sc+=2;else{ok=false;break}}if(ok)out.push({x,sc})}
 if(out.length)return{L:out.sort((a,b)=>a.sc-b.sc).map(o=>o.x.it),fuzzy:false};
 const near=(t,w)=>{if(t.length<4)return w.startsWith(t);const k=t.length>7?2:1;return odDist(t,w)<=k||odDist(t,w.slice(0,t.length))<=k};
 return{L:X.filter(x=>{const W=(x.t+x.c).split(" ").filter(w=>w.length>2).concat(x.s.split(" ").filter(w=>w.length>5));return T.every(t=>W.some(w=>near(t,w)))}).slice(0,12).map(x=>x.it),fuzzy:true}}
/* filtri attivi: numero sul pulsante ed etichette da togliere con un tocco */
function odActUpd(){const D={s:"Meno di 30 min",m:"30–90 min",l:"Oltre 90 min"},A=[];/* la categoria è già accesa tra le etichette in alto */if(odGenV)A.push(["g",odGenV]);if(odProV)A.push(["p",odProV]);if(odYearV)A.push(["y","Anno "+odYearV]);if(odDurV)A.push(["d",D[odDurV]]);if(odSeenV)A.push(["v","Solo da vedere"]);if(odSortV)A.push(["o",document.querySelector('#odSort option[value="'+odSortV+'"]').textContent]);
 const b=document.getElementById("odAct"),n=document.getElementById("odFn"),nf=A.length;n.hidden=!nf;n.textContent=nf;b.hidden=!A.length;b.innerHTML=A.map(a=>`<button type="button" data-odx="${a[0]}" aria-label="Togli il filtro ${esc(a[1])}">${esc(a[1])}<svg aria-hidden="true"><use href="#i-close"/></svg></button>`).join("")+(A.length>1?'<button type="button" class="odxa" data-odx="*">Togli tutti</button>':"")}
function odFSet(k,v){if(k==="y"||k==="*")odYearV="";if(k==="o"||k==="*")odSortV="";if(k==="v"||k==="*")odSeenV=false;if(k==="d"||k==="*")odDurV="";if(k==="c"||k==="*")odCat="";if(k==="g"||k==="*")odGenV="";if(k==="p"||k==="*")odProV="";if(v!=null){if(k==="c")odCat=v;if(k==="g")odGenV=v;if(k==="p")odProV=v;if(k==="d")odDurV=v;if(k==="o")odSortV=v}
 document.getElementById("odYear").value=odYearV;document.getElementById("odSort").value=odSortV;document.getElementById("odSeen").setAttribute("aria-pressed",odSeenV);document.querySelectorAll("#odDurF button").forEach(x=>{const on=x.dataset.odd===odDurV;x.classList.toggle("on",on);x.setAttribute("aria-pressed",on)});renderOD()}
/* da una riga o da un genere: catalogo con quel solo filtro */
function odVai(k,v){odFSet("*");odSetView("cat");odFSet(k,v)}
function odClearQ(){const q=document.getElementById("odq");odSV=null;if(!q.value)return;q.value="";document.getElementById("odqx").hidden=true;document.getElementById("ondemand").classList.remove("odsearching");srQuick()}
/* Esplora: righe orizzontali per categoria, genere e casa di produzione */
function odExp(){const box=document.getElementById("odexpv");if(!box||!LIB)return;const all=phOD(),p=odProg();const card=phCardP;const R=[`<div class="odnon"><div><b>Non sai cosa guardare?</b><p>Ti mostro un titolo alla volta: tu dici sì o no.</p></div><button type="button" class="phgo" data-pa="uttv">Inizia</button><div class="odtime" role="group" aria-label="Quanto tempo hai?"><span>Oppure scegli dal tempo che hai</span><button type="button" data-pa="oddur" data-k="s">Meno di 30 min</button><button type="button" data-pa="oddur" data-k="m">30–90 min</button><button type="button" data-pa="oddur" data-k="l">Oltre 90 min</button></div></div>`];
 const cont=Object.keys(p).filter(v=>pfOpen(p[v])).map(v=>({it:odFind(v),p:p[v]})).filter(x=>x.it).sort((a,b)=>b.p.at-a.p.at).slice(0,15);
 R.push(phRow("odc","Continua a guardare",cont.map(x=>card(x.it,{pct:x.p.d?x.p.t/x.p.d*100:0,lab:"Riprendi · "+(x.p.d?Math.max(1,Math.round((x.p.d-x.p.t)/60))+" min rimasti":"")}))));
 const my=myList().map(v=>odFind(v)).filter(Boolean);R.push(phRow("odl","La mia lista",my.slice(0,15).map(it=>card(it)),my.length>15?["odv","my"]:null));
 R.push(phRow("odn","Novità",all.filter(it=>it.pub&&!serKey(it)).sort((a,b)=>pubDn(b)-pubDn(a)).slice(0,20).map(it=>card(it,{poster:1,chip:pubDn(it)>=dnum(new Date())-2?"NUOVO":""})),["odnew",""]));
 const n={};all.forEach(it=>(it.cats||[]).forEach(c=>{n[c]=(n[c]||0)+1}));
 R.push(phRow("odg","Esplora per genere",CATS.filter(c=>n[c]>2).sort((a,b)=>n[b]-n[a]).map(c=>phGenere(c,all,n[c],"odgen")),null,"gen tutti"));
 /* le raccolte: una riga sola, si cambia con le etichette */
 const RC=OD_CATS.filter(c=>c[0]).map(([k,l])=>[k,l.replace("🎄 ",""),all.filter(it=>odCatOf(it)===k)]).filter(([k,,L])=>L.length>1||k==="originals"&&L.length),rc=RC.find(x=>x[0]===odRacc)||RC.find(x=>x[0]==="film")||RC[0];
 if(rc){const sk=new Set(),out=[];for(const it of rc[2]){const s=serKey(it);if(s){const key=s.name.toLowerCase();if(sk.has(key))continue;sk.add(key)}out.push(it);if(out.length>=18)break}
  R.push(phRow("odk","Le raccolte",out.map(it=>card(it,{poster:["film","film fantasy","fede","natale"].includes(rc[0])?1:0})),["odcat",rc[0]]).replace('<div class="phs">',`<div class="odchips odrc" role="group" aria-label="Scegli la raccolta">${RC.map(([k,l,L])=>`<button type="button" data-pa="odracc" data-k="${esc(k)}" aria-pressed="${k===rc[0]}" class="${k===rc[0]?"on":""}">${esc(l)} <small>${L.length}</small></button>`).join("")}</div><div class="phs">`))}
 const ar=odAiredRecent();R.push(phRow("oda","Appena andati in onda",ar.map(o=>card(o.it,{lab:o.lab})),["odv","rep"]));
 const se=phSeries();R.push(phRow("ods","Serie da seguire",Object.keys(se).filter(k=>se[k].eps.length>1).sort((a,b)=>se[b].eps.length-se[a].eps.length).map(k=>phCard({vid:se[k].eps[0].vid,title:se[k].name,ser:k,it:{}},{lab:se[k].eps.length+" episodi"}))));
 const cr={};all.forEach(it=>{const c=wpCreator(it);if(c)cr[c]=(cr[c]||0)+1});const C=Object.keys(cr).filter(c=>cr[c]>=2).sort((a,b)=>cr[b]-cr[a]).slice(0,16);
 R.push(phRow("odp","Case di produzione e creator",C.map(c=>`<button type="button" class="odcr2" data-pa="odprod" data-k="${esc(c)}"><span class="wav" style="background:${avCol(c)}" aria-hidden="true">${esc(((c.match(/[\p{L}\p{N}]/u)||["?"])[0]).toUpperCase())}</span><b>${esc(c)}</b><small>${cr[c]} titoli</small></button>`),null,"crs"));
 const h=R.join("");if(box.dataset.h!==h){const sc=(box.querySelector(".odrc")||{}).scrollLeft||0;box.dataset.h=h;box.innerHTML=h;const rc2=box.querySelector(".odrc");if(rc2)rc2.scrollLeft=sc}}
function odMy(){const box=document.getElementById("odmyv");if(!box)return;const L=myList().map(v=>odFind(v)).filter(Boolean),p=odProg();
 box.innerHTML=L.length?`<p class="odstat">${L.length} ${L.length===1?"titolo salvato":"titoli salvati"}</p><div class="odgrid">${L.map(it=>odCardP(it,p)).join("")}</div>`:'<div class="odempty odbud"><img class="buddy" src="img/buddy/curioso.webp" width="204" height="300" alt=""><b>La tua lista è vuota</b><span>Apri un titolo e tocca «La mia lista»: lo ritrovi qui.</span><button type="button" class="phgo" data-pa="odnew">Guarda le novità</button></div>'}
/* In evidenza: fino a 5 titoli scelti tra Originals, contenuti in evidenza e novità */
function odSpotItems(){const all=phOD().filter(it=>!serKey(it)&&it.tipo!=="adulti"&&it.dur>=300);const out=[],seen=new Set();const add=f=>{for(const it of all){if(out.length>=5)return;if(seen.has(it.vid)||!f(it))continue;seen.add(it.vid);out.push(it)}};
 add(it=>it.ev);add(it=>it.tipo==="originals");const byNew=all.slice().sort((a,b)=>pubDn(b)-pubDn(a));for(const it of byNew){if(out.length>=5)break;if(!seen.has(it.vid)){seen.add(it.vid);out.push(it)}}return out}
function odSpot(){const box=document.getElementById("odSpot");if(!box||!LIB)return;const L=odSpotItems();if(!L.length){box.hidden=true;return}box.hidden=false;if(odSpotI>=L.length)odSpotI=0;const it=L[odSpotI];const inL=myList().includes(it.vid);
 const meta=[phGen(it),phYear(it),phDur(it.dur),wpCreator(it)].filter(Boolean);
 box.innerHTML=`<div class="osbg" style="background-image:url(https://i.ytimg.com/vi/${esc(it.vid)}/hqdefault.jpg)" aria-hidden="true"></div>
 <div class="osimg">${phImg(it.vid,1)}</div>
 <div class="ostx"><span class="oskick">${it.tipo==="originals"?"JH TV ORIGINALS":it.ev?"IN EVIDENZA":"NOVITÀ"}</span><h3>${esc(phT(it.title))}</h3><p class="osmeta">${meta.map(m=>`<span>${esc(m)}</span>`).join("")}</p>${it.plot?`<p class="osplot">${esc(it.plot)}</p>`:it.sub?`<p class="osplot">${esc(it.sub)}</p>`:""}
 <div class="osbtn"><button type="button" class="phgo" data-pa="play" data-v="${esc(it.vid)}"><svg aria-hidden="true"><use href="#i-play"/></svg>Guarda ora</button><button type="button" class="phinf" data-pa="odmy" data-v="${esc(it.vid)}" aria-pressed="${inL}"><svg aria-hidden="true"><use href="#i-${inL?"check":"plus"}"/></svg>La mia lista</button><button type="button" class="phinf" data-pa="info" data-v="${esc(it.vid)}">Scheda</button></div>
 ${L.length>1?`<div class="osdots">${L.map((x,i)=>`<button type="button" data-pa="odspot" data-k="${i}" aria-label="Titolo ${i+1} di ${L.length}" aria-current="${i===odSpotI}"></button>`).join("")}</div>`:""}</div>`;
 clearTimeout(odSpotT);if(L.length>1&&!matchMedia("(prefers-reduced-motion: reduce)").matches)odSpotT=setTimeout(()=>{if(curPage==="ondemand"&&!box.matches(":hover")&&!box.contains(document.activeElement)){odSpotI=(odSpotI+1)%L.length}odSpot()},9000)}
function odCountUpd(){const el=document.getElementById("odCount");if(!el||!LIB)return;const n=phOD().length;el.textContent=n+" titoli, gratis e senza registrazione"}
function odRefresh3(){if(curPage!=="ondemand")return;odCountUpd();odSpot();odSetView(odV,1)}
/* azioni delle schede (stessi pulsanti della Home) */
document.getElementById("ondemand").addEventListener("click",e=>{const b=e.target.closest("[data-pa]");if(b){const a=b.dataset.pa,v=b.dataset.v,k=b.dataset.k;e.stopPropagation();
  if(["odcat","cat","odgen","gen","odprod","odnew","oddur"].includes(a))odClearQ();
  if(a==="my"){myToggle(v);phMyPaint(v);return}
  if(a==="uttv"){utOpen({});return}
  if(a==="odracc"){odRacc=k;odExp();const f=document.querySelector(`#ph-odk [data-k="${k}"]`);if(f)f.focus({preventScroll:true});return}
  if(a==="odreset"){odFSet("*");return}
  if(a==="play"){odOpen(v)}else if(a==="info")location.hash="#guarda/"+v;else if(a==="ser"){phSeries();odOpenSeries(k)}else if(a==="live")phGoLive(b.dataset.ch);
  else if(a==="odcat"||a==="cat")odVai("c",k);else if(a==="odgen"||a==="gen")odVai("g",k);else if(a==="odprod")odVai("p",k);
  else if(a==="odnew")odVai("o","new");else if(a==="oddur")odVai("d",k);
  else if(a==="odv")odSetView(k);else if(a==="odspot"){odSpotI=+k;odSpot()}
  else if(a==="sqguide"){palCh=k===CH?"":k;location.hash="#jhtv";return}
  else if(a==="sqepg"){const dd=+b.dataset.dd,j=+b.dataset.j;location.hash="#jhtv";setTimeout(()=>epgDetail(k,dd,j),150);return}
  else if(a==="sqall"){location.hash="#jhtv";setTimeout(()=>{const i=document.getElementById("esq");i.value=k;esRun();i.scrollIntoView({block:"center"})},150);return}
  else if(a==="odmy"){myToggle(v);odSpot();if(odV==="exp")odExp()}
  if(["odcat","cat","odgen","gen","odprod","odnew","oddur"].includes(a))document.querySelector(".odseg").scrollIntoView({block:"start",behavior:"smooth"});return}
 const d=e.target.closest("#odmyv [data-od]");if(d)odOpen(d.dataset.od)});
const odqEl=document.getElementById("odq");odqEl.addEventListener("input",()=>{document.getElementById("odqx").hidden=!odqEl.value;if(odqEl.value.trim()){if(odSV==null)odSV=odV;if(odV!=="cat")odSetView("cat",1)}else if(odSV!=null){const v=odSV;odSV=null;odSetView(v,1)}});
document.getElementById("odqx").addEventListener("click",()=>{odqEl.value="";odqEl.dispatchEvent(new Event("input"));odqEl.focus()});
document.getElementById("odSort").addEventListener("change",e=>{odSortV=e.target.value;renderOD()});
document.getElementById("odYear").addEventListener("change",e=>{odYearV=e.target.value;renderOD()});
function odYearsFill(){const sel=document.getElementById("odYear");if(!sel||!LIB)return;const ys=[...new Set(LIB.map(x=>String(x.yr||"").trim()).filter(y=>/^\d{4}$/.test(y)))].sort((a,b)=>b-a);
 const sig=ys.join(",");if(sel.dataset.sig===sig)return;sel.dataset.sig=sig;const keep=odYearV;sel.innerHTML='<option value="">Tutti</option>'+ys.map(y=>`<option value="${y}">${y}</option>`).join("");sel.value=ys.includes(keep)?keep:""}
document.getElementById("odDurF").addEventListener("click",e=>{const b=e.target.closest("[data-odd]");if(b)odFSet("d",b.dataset.odd)});
document.getElementById("odSeen").addEventListener("click",()=>{odSeenV=!odSeenV;odFSet()});
document.getElementById("odAct").addEventListener("click",e=>{const b=e.target.closest("[data-odx]");if(b)odFSet(b.dataset.odx)});
document.getElementById("odFb").addEventListener("click",e=>{const on=document.getElementById("odFP").classList.toggle("on");e.currentTarget.setAttribute("aria-expanded",on)});
setInterval(()=>{if(curPage==="ondemand"&&LIB){if(!document.getElementById("odCount").dataset.ok){document.getElementById("odCount").dataset.ok=1;odRefresh3()}}},1000);
setInterval(()=>{if(curPage==="ondemand"&&LIB&&odV==="exp"&&!document.hidden)odExp()},60000);
/* ===== Ricerca unica (14/12/2026): un solo pulsante «Cerca e guarda»; la ricerca dell'On Demand trova anche dirette, palinsesto, canali, creator e sezioni ===== */
const SR_PAGES=[["Guida TV","#jhtv","guide","Il palinsesto ora per ora"],["JH Originals","#originals","star","Le produzioni di JH STUDIOS"],["JH TV ufficiale","#jhtv-ufficiale","film","Le produzioni ufficiali di JH STUDIOS"],["JH Associazioni","#associazioni","film","Persone, progetti e territorio"],["APEX FRAME","#apexframe","film","Cinema breve"],["RAWFFAME","#rawffame","film","Cinema indipendente"],["JH NEWS · il quotidiano","./news.html","film","Notizie da Palermo, Sicilia, Italia e mondo"],["JH Social","./social.html","chat","Post, storie e Shorts dei creator"],["Community","#community","chat","Saluti, proposte, commenti"],["Proponi il tuo programma","#proponi","film","Spazio agli autori indipendenti"],["Chi siamo","#chisiamo","info","Identità, redazione e missione"],["Contatti","#contatti","chat","Rimozioni, problemi e altre richieste"],["Lavora con noi","#lavora","brief","Candidature e collaborazioni"],["Pubblicità","#pubblicita","mega","Sponsor e attività commerciali"],["Note legali e diritti","#legale","shield","Contenuti, privacy, rimozioni"],["Profilo","#profilo","user","Lista, cronologia e impostazioni"],["Dirette TV","#top","tv","I 7 canali in onda ora"],["Home","#home","home","In evidenza e novità"],...fpDefs().map(f=>[f.name,fpHref(f),"star",f.desc])];
const srNorm=x=>String(x||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
const srRecent=()=>{try{return JSON.parse(localStorage.getItem("jh_srch")||"[]")}catch(e){return[]}};
function srSave(q){q=String(q||"").trim();if(q.length<2)return;const L=srRecent().filter(x=>srNorm(x)!==srNorm(q));L.unshift(q);try{localStorage.setItem("jh_srch",JSON.stringify(L.slice(0,8)))}catch(e){}}
function srQuick(){const box=document.getElementById("odQuick");if(!box)return;const q=srNorm(document.getElementById("odq").value.trim());if(q.length<2){box.hidden=true;box.innerHTML="";return}
 const has=t=>srNorm(t).includes(q);const sec=[];const n=new Date(),m=n.getHours()*60+n.getMinutes();
 /* quando va in onda: stessa ricerca della Guida TV, su tutti i canali e i prossimi 7 giorni */
 const now=Date.now(),T=odW(q).trim().split(" ");let tv=[];try{const once=new Set();tv=esIndex().filter(r=>{if(r.atE<=now)return false;const k=odW(r.k);return T.every(t=>k.includes(" "+t))}).sort((a,b)=>a.at-b.at).filter(r=>{const k=r.ch+r.p[1];return!once.has(k)&&once.add(k)})}catch(e){}
 if(tv.length)sec.push(`<div class="sqs"><h4>Quando va in onda <small>prossimi 7 giorni</small></h4>${tv.slice(0,4).map(r=>{const on=now>=r.at,d=new Date(r.at),day=r.dd===0?"Oggi":r.dd===1?"Domani":GGL[d.getDay()]+" "+d.getDate(),rem=!on&&remHas(r.p[3],r.at);
   return`<button type="button" class="sqi" ${on?`data-pa="live" data-ch="${r.ch}"`:`data-pa="sqepg" data-k="${r.ch}" data-dd="${r.dd}" data-j="${r.j}"`}><span class="sqb c-${r.ch}">${CHNUM[r.ch]}</span><span><b>${esc(oaClean(r.p[1]))}</b><small>${on?"In onda ora":day+" alle "+hhmm(((r.p[5]%1440)+1440)%1440)} · ${esc(CHS[r.ch].name)}${rem?" · 🔔":""}</small></span><em>${on?"Guarda":"Orari"}</em></button>`}).join("")}${tv.length>4?`<button type="button" class="sqmore" data-pa="sqall" data-k="${esc(document.getElementById("odq").value.trim())}">Tutti gli orari nella Guida TV ›</button>`:""}</div>`);
 const ch=CHORD.filter(c=>has(CHS[c].name+" "+(CHCAT[c]||"")));if(ch.length)sec.push(`<div class="sqs"><h4>Canali</h4>${ch.map(c=>`<button type="button" class="sqi" data-pa="live" data-ch="${c}"><span class="sqb c-${c}">${CHNUM[c]}</span><span><b>${esc(CHS[c].name)}</b><small>${esc(CHS[c].sub)}</small></span><em>Guarda</em></button>`).join("")}</div>`);
 const cr={};phOD().forEach(it=>{const c=wpCreator(it);if(c&&has(c))cr[c]=(cr[c]||0)+1});const C=Object.keys(cr).sort((a,b)=>cr[b]-cr[a]).slice(0,4);
 if(C.length)sec.push(`<div class="sqs"><h4>Creator e case di produzione</h4>${C.map(c=>`<button type="button" class="sqi" data-pa="odprod" data-k="${esc(c)}"><span class="sqb av" style="background:${avCol(c)}">${esc(((c.match(/[\p{L}\p{N}]/u)||["?"])[0]).toUpperCase())}</span><span><b>${esc(c)}</b><small>${cr[c]} titoli</small></span><em>Apri</em></button>`).join("")}</div>`);
 const gn=CATS.filter(c=>has(c)).slice(0,4);if(gn.length)sec.push(`<div class="sqs"><h4>Generi</h4><div class="sqchips">${gn.map(c=>`<button type="button" data-pa="odgen" data-k="${esc(c)}">${esc(c)}</button>`).join("")}</div></div>`);
 const pg=SR_PAGES.filter(x=>has(x[0])).slice(0,4);if(pg.length)sec.push(`<div class="sqs"><h4>Sezioni</h4>${pg.map(x=>`<a class="sqi" href="${x[1]}"><span class="sqb pg"><svg aria-hidden="true"><use href="#i-${x[2]}"/></svg></span><span><b>${esc(x[0])}</b><small>${esc(x[3])}</small></span><em>Apri</em></a>`).join("")}</div>`);
 box.hidden=!sec.length;box.innerHTML=sec.join("")}
/* suggerimenti quando il campo è vuoto: ricerche recenti e generi più presenti */
function srSug(show){const box=document.getElementById("odSug");if(!box)return;const q=document.getElementById("odq").value.trim();if(!show||q){box.hidden=true;return}
 const R=srRecent();const n={};phOD().forEach(it=>(it.cats||[]).forEach(c=>{n[c]=(n[c]||0)+1}));const G=Object.keys(n).sort((a,b)=>n[b]-n[a]).slice(0,8);
 box.innerHTML=(R.length?`<div class="sgh"><b>Ricerche recenti</b><button type="button" data-sg="clear">Cancella</button></div><div class="sqchips">${R.map(r=>`<button type="button" data-sgq="${esc(r)}">${esc(r)}</button>`).join("")}</div>`:"")+(G.length?`<div class="sgh"><b>Prova a cercare</b></div><div class="sqchips">${G.map(g=>`<button type="button" data-sgq="${esc(g)}">${esc(g)}</button>`).join("")}</div>`:"")+`<p class="sgtip">Scrivi il titolo di un film, un programma o il nome del tuo creator preferito: vedi subito dove guardarlo e quando va in onda nei prossimi 7 giorni.</p>`;box.hidden=false}
(function(){const q=document.getElementById("odq"),sug=document.getElementById("odSug");let st=null;
 q.addEventListener("input",()=>{document.getElementById("ondemand").classList.toggle("odsearching",!!q.value.trim());srQuick();srSug(document.activeElement===q);clearTimeout(st);st=setTimeout(()=>srSave(q.value),1500)});
 q.addEventListener("focus",()=>srSug(true));q.addEventListener("blur",()=>setTimeout(()=>{if(!sug.contains(document.activeElement))sug.hidden=true},180));
 q.addEventListener("keydown",e=>{if(e.key==="Enter"){srSave(q.value);q.blur()}if(e.key==="Escape"){q.value="";q.dispatchEvent(new Event("input"));q.blur()}});
 sug.addEventListener("mousedown",e=>e.preventDefault());
 sug.addEventListener("click",e=>{const c=e.target.closest("[data-sg]");if(c){try{localStorage.removeItem("jh_srch")}catch(x){}srSug(true);return}const b=e.target.closest("[data-sgq]");if(!b)return;q.value=b.dataset.sgq;srSave(q.value);q.dispatchEvent(new Event("input"));sug.hidden=true});
 /* ricerca vocale, dove il browser la supporta */
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;const mic=document.getElementById("odMic");
 /* Smart TV senza ricerca vocale nel browser: il microfono del telecomando detta nel campo; lo diciamo una volta */
 if(!SR)q.addEventListener("focus",()=>{if(!document.documentElement.classList.contains("tvmode"))return;q.placeholder="Premi il microfono del telecomando e di' cosa cerchi";try{if(sessionStorage.getItem("jh_mich"))return;sessionStorage.setItem("jh_mich","1")}catch(e){}toast("Usa il tasto microfono del telecomando per cercare a voce")})
 if(SR&&mic){mic.hidden=false;let rec=null;mic.addEventListener("click",()=>{if(rec){rec.stop();return}try{rec=new SR();rec.lang="it-IT";rec.interimResults=true;rec.maxAlternatives=1;mic.classList.add("on");mic.setAttribute("aria-pressed","true");toast("Parla pure: ti ascolto");
  rec.onresult=ev=>{let t="";for(const r of ev.results)t+=r[0].transcript;q.value=t.trim();q.dispatchEvent(new Event("input"))};
  rec.onend=()=>{mic.classList.remove("on");mic.setAttribute("aria-pressed","false");if(q.value)srSave(q.value);rec=null};rec.onerror=()=>{toast("Ricerca vocale non disponibile");};rec.start()}catch(e){rec=null;mic.classList.remove("on")}})}
 /* la barra di ricerca in alto (computer) porta qui: una sola ricerca per tutta la piattaforma */
 const hq=document.getElementById("hsq");if(hq){const go=()=>{const v=hq.value;hq.value="";hq.blur();if(curPage!=="ondemand")location.hash="#ondemand";setTimeout(()=>{if(v){q.value=v;q.dispatchEvent(new Event("input"))}q.focus()},curPage==="ondemand"?0:120)};
  hq.addEventListener("focus",go);const f=document.getElementById("hsearch");if(f)f.addEventListener("submit",e=>{e.preventDefault();go()})}})();
// ---- js/main/09-home-profilo.js ----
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
// ---- js/main/10-in-onda-telecomando.js ----
/* ===== Ora in onda v2 (13/12/2026): scheda cinematografica, A seguire con conto alla rovescia, Ora sugli altri canali. Tutto letto da palinsesto e Libreria ===== */
const OA={k:"",ok:"",det:false,col:{}};
const oaClean=t=>String(t||"").replace(/^(🎄|✝)\s*/,"").replace(/^Replica · /,"");
function oaSvg(id){return`<svg aria-hidden="true"><use href="#i-${id}"/></svg>`}
const oaMin=m=>((m%1440)+1440)%1440;
function oaItem(v){if(!v)return{};return(LIB||[]).find(x=>x.vid===v)||(typeof odFind==="function"&&odFind(v))||{}}
function oaYear(p,it){if(it.yr&&/\d{4}/.test(it.yr))return it.yr.match(/\d{4}/)[0];const m=String(p[1]||"").match(/\((1[89]\d\d|20\d\d)\)/);return m?m[1]:""}
function oaCreator(p,it){if(it.cr)return it.cr;const m=String(p[2]||it.sub||"").match(/\bda\s+(.+)$/i);return m?m[1].trim():""}
function oaRas(p){try{if(tgIs(p))return"JH NEWS · Informazione";if(p[7])return"Diretta";if(/^Replica · /.test(p[1]))return"Replica · "+fasciaName();if(CH!=="jhtv"||isEditorialSpecial(new Date(),CH))return fasciaName();const dn=new Date().getDay();if(dn===5&&oaMin(p[5])>=900&&oaMin(p[5])<1080&&/fede/i.test(oaItem(p[3]).gen||""))return"Il film di fede del venerdì";{const m=/^(Natale in prima serata|Serata [^·]+|In evidenza)/.exec(p[2]||"");if(m)return m[1].trim()}if(isPrime(p))return dn===0?"Il film della domenica":(THEMES[dn]||["Prima serata"])[0];return fasciaName()}catch(e){return CHS[CH].name}}
function oaDur(sec){const m=Math.round((sec||0)/60);if(!m)return"";return m>=60?Math.floor(m/60)+" h"+(m%60?" "+m%60+" min":""):m+" min"}
function oaAt(p,afterIdx){const d0=new Date();d0.setHours(0,0,0,0);let at=d0.getTime()+p[5]*60000;if(afterIdx&&at<Date.now()-3600000)at+=86400000;return at}
function oaCd(ms){const s=Math.max(0,Math.round(ms/1000));if(s<60)return"tra pochi secondi";if(s<600){return"tra "+Math.floor(s/60)+":"+String(s%60).padStart(2,"0")}const m=Math.round(s/60);return m<60?"tra "+m+" min":"tra "+Math.floor(m/60)+" h"+(m%60?" "+m%60+" min":"")}
/* il programma da mostrare (salta la pubblicità) e quelli che seguono */
function oaState(){const s=slot();let cur=s.gap?s.next:s.p,soon=s.gap;let i=s.gap?s.i+1:s.i;
 if(cur&&isSpot(cur)){soon=true;let j=i+1;while(j<PAL.length&&isSpot(PAL[j]))j++;if(j<PAL.length){cur=PAL[j];i=j}else{cur=s.up;i=PAL.indexOf(s.up)}}
 /* il programma intero, non il pezzo tra due TG: orari, minuti rimasti e «a seguire» valgono per tutto il film */
 const L=epgList(CH,0),E=epgEnds(L),n=tgRomeDate(),m=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;let k=cur?L.findIndex((q,x)=>q[1]===cur[1]&&q[3]===cur[3]&&q[5]<=cur[5]+.02&&E[x]>cur[5]):-1;
 const tg=k<0&&!soon&&tgIs(cur),dietro=tg?L.findIndex((q,x)=>q[9]&&q[5]<m&&E[x]>m):-1,rip=dietro>=0?L[dietro]:null;
 if(k>=0)cur=L[k];const dopo=k>=0?k:dietro>=0?dietro:L.findIndex(q=>q[5]>m)-1;
 const ups=L.slice(dopo+1).filter(q=>q[1]&&!isSpot(q)).slice(0,3);
 const w=k>=0&&!soon?{da:cur[5],a:E[k],rem:Math.max(0,E[k]-m),pct:Math.min(100,Math.max(0,(m-cur[5])/(E[k]-cur[5])*100)),tg:(cur[9]||[]).find(t=>t>m)}:null;
 return{s,cur,soon,i,ups,w,rip,ripAt:rip&&PAL.slice(s.i+1).find(q=>q[3]===rip[3]&&tgOffset(q)>0)}}
function oaTint(v){const el=document.getElementById("onair");const set=c=>{if(c)el.style.setProperty("--tint",`rgb(${c.join(" ")})`);else el.style.removeProperty("--tint")};
 if(!v)return set(null);if(OA.col[v]!==undefined)return set(OA.col[v]);
 const im=new Image();im.crossOrigin="anonymous";im.onload=()=>{try{const c=document.createElement("canvas");c.width=16;c.height=9;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(im,0,45,480,270,0,0,16,9);const d=x.getImageData(0,0,16,9).data;
  let r=0,g=0,b=0,w=0;for(let k=0;k<d.length;k+=4){const R=d[k],G=d[k+1],B=d[k+2],mx=Math.max(R,G,B),sat=mx-Math.min(R,G,B);const wt=(mx>35?1:.1)*(1+sat/12);r+=R*wt;g+=G*wt;b+=B*wt;w+=wt}
  let col=[r/w,g/w,b/w];const mx=Math.max(...col)||1,mn=Math.min(...col);/* più saturo e luminoso, per un bagliore leggibile */col=col.map(q=>Math.round(Math.min(255,((q-mn)*1.6+mn)*(190/mx))));
  OA.col[v]=(Math.max(...col)-Math.min(...col))<28?null:col;set(OA.col[v])}catch(e){OA.col[v]=null;set(null)}};im.onerror=()=>{OA.col[v]=null;set(null)};im.src=`https://i.ytimg.com/vi/${v}/hqdefault.jpg`}
function oaDetails(p,it,od){const rows=[["Trama",it.plot],["Cast",it.cast],["Genere",it.gen],["Anno",oaYear(p,it)],["Durata",oaDur(p[6]||it.dur)],["Rassegna",oaRas(p)],["Canale originale",oaCreator(p,it)],["Pubblicato",it.pub]].filter(r=>r[1]);
 return`<dl>${rows.map(r=>`<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join("")}</dl>${it.tipo==="adulti"?'<p class="oavm">Contenuto consigliato a un pubblico dai 14 anni in su.</p>':""}${od?`<a class="oalink" href="#guarda/${esc(p[3])}">Apri la pagina del programma ${oaSvg("chev")}</a>`:""}`}
function oaRender(force){try{if(!PAL||!PAL.length)return;const box=document.getElementById("oaBody");if(!box)return;const st=oaState(),p=st.cur;if(!p)return;
 const it=oaItem(p[3]),od=!!(p[3]&&typeof odFind==="function"&&odFind(p[3]));const key=[CH,p.join("|"),st.soon,st.w&&st.w.tg||"",oaPausa(st),LIBSIG.length,(ODX||[]).length].join("#");
 if(key!==OA.k||force){if(key.split("#")[1]!==String(OA.k).split("#")[1])OA.det=false;OA.k=key;
  const t=oaClean(p[1]),v=p[3],live=!!p[7],rep=/^Replica · /.test(p[1]);const lab=st.soon?"TRA POCO":live?"IN DIRETTA":rep?"REPLICA":"ORA IN ONDA";
  const yr=oaYear(p,it),dur=oaDur(p[6]||it.dur),cr=oaCreator(p,it);const fav=v&&myList().includes(v);
  const chips=[it.gen&&it.gen.split(" · ")[0],yr,dur,it.tipo==="adulti"?"VM 14":""].filter(Boolean);
  const plot=it.plot||"";
  box.innerHTML=`<div class="oaimg${v?"":" noimg"}" id="oaI"${v?` style="background-image:url(https://i.ytimg.com/vi/${esc(v)}/hqdefault.jpg)"`:""}>
   <span class="oalab${st.soon?" soon":""}"><i></i><em>${lab}</em></span>
   <span class="oachl" aria-label="Canale ${esc(CHS[CH].name)}"><img src="${BUG}" alt=""><b>${CHBADGE[CH]||"TV"}</b></span></div>
  <div class="oainfo"><p class="oaras">${esc(oaRas(p))}</p><h2 id="oaT">${esc(t)}</h2>
   ${chips.length?`<p class="oameta">${chips.map(c=>`<span${c==="VM 14"?' class="vm" title="Vietato ai minori di 14 anni"':""}>${esc(c)}</span>`).join("")}</p>`:""}
   ${plot?`<p class="oaplot">${esc(plot)}</p>`:""}
   ${it.cast?`<p class="oacast"><span>Con</span> ${esc(it.cast)}</p>`:""}
   ${cr?`<p class="oacr">© ${esc(cr)} · diritti del proprietario originale</p>`:""}
   <div class="oaprog"><div class="oabar" role="progressbar" aria-label="Avanzamento del programma" aria-valuemin="0" aria-valuemax="100"><i id="oaP"></i></div>
    <p class="oatime"><span id="oaA"></span><span id="oaR"></span></p></div>${oaPausa(st)}
   <div class="oaact"><button type="button" class="oacta" data-oa="live">${oaSvg("play")}<span>Guarda in diretta</span></button>
    <div class="oaic">${od&&!live?`<button type="button" data-oa="start">${oaSvg("restart")}<span>Dall'inizio</span></button>`:""}
     ${v?`<button type="button" data-oa="fav" aria-pressed="${fav}">${oaSvg(fav?"check":"plus")}<span>La mia lista</span></button>`:""}
     <button type="button" data-oa="det" aria-expanded="${OA.det}" aria-controls="oaD">${oaSvg("info")}<span>Dettagli</span></button>
     ${v&&!live?`<a href="./social.html?film=${encodeURIComponent(v)}&t=${encodeURIComponent(t)}">${oaSvg("chat")}<span>Commenta</span></a>`:""}
     <button type="button" data-oa="share">${oaSvg("share")}<span>Condividi</span></button></div></div>
   <div class="oadet" id="oaD"${OA.det?"":" hidden"}>${oaDetails(p,it,od)}</div></div>`;
  document.getElementById("oaBg").style.backgroundImage=v?`url(https://i.ytimg.com/vi/${v}/hqdefault.jpg)`:"";oaTint(v);
  const up=document.getElementById("oaUp"),n=st.ups[0];
  if(!n)up.hidden=true;else{const nv=n[3],at=oaAt(n,true),key2=nv||n[1],on=remHas(key2,at),nit=oaItem(nv);
   up.hidden=false;up.innerHTML=`<h3 id="oaUpH">A seguire</h3><div class="oanx"><div class="oanxth${nv?"":" noimg"}"${nv?` style="background-image:url(https://i.ytimg.com/vi/${esc(nv)}/mqdefault.jpg)"`:""}><time>${hhmm(oaMin(n[5]))}</time></div>
    <div class="oanxt"><b>${esc(oaClean(n[1]))}</b><small>${esc([nit.gen&&nit.gen.split(" · ")[0],oaDur(n[6]||nit.dur)].filter(Boolean).join(" · ")||n[2]||"")}</small><span class="oacd" id="oaCd" data-at="${at}" aria-live="off"></span></div>
    <button type="button" class="oarem" data-oa="rem" data-at="${at}" data-v="${esc(key2)}" data-t="${esc(oaClean(n[1]))}" aria-pressed="${on}" aria-label="${on?"Promemoria attivo, tocca per toglierlo":"Imposta un promemoria per "+esc(oaClean(n[1]))}">${oaSvg(on?"bellon":"bell")}</button></div>
    ${st.ups.length>1?`<ol class="oapoi">${st.ups.slice(1).map(q=>`<li><time>${hhmm(oaMin(q[5]))}</time><span>${esc(oaClean(q[1]))}</span></li>`).join("")}</ol>`:""}`}}
  oaTick()}catch(e){console.warn("oa",e)}}
function oaTick(){try{const st=oaState(),s=st.s,p=st.cur,w=st.w;const P=document.getElementById("oaP");if(!P)return;
 const pct=st.soon?0:Math.round(w?w.pct:s.pct);P.style.width=pct+"%";P.parentNode.setAttribute("aria-valuenow",pct);
 const a=oaMin(p[5]);const endTxt=st.soon?hhmm(oaMin(a+Math.round((p[6]||0)/60)))||"":s.nextAt;
 document.getElementById("oaA").textContent=hhmm(a)+" – "+(st.soon&&p[6]?hhmm(oaMin(a+Math.round(p[6]/60))):w?hhmm(oaMin(Math.round(w.a))):s.nextAt);
 document.getElementById("oaR").textContent=st.soon?"inizia "+oaCd(oaAt(p,true)-Date.now()):((w?w.rem:s.rem)>=1?"ancora "+oaDur((w?w.rem:s.rem)*60):"sta finendo");
 const cd=document.getElementById("oaCd");if(cd){const ms=+cd.dataset.at-Date.now();cd.textContent=ms>0?"Inizia "+oaCd(ms):"Sta iniziando";cd.classList.toggle("hot",ms<600000)}}catch(e){}}
/* Il TG interrompe un film? Si dice quando, quando riprende, e chi vuole lo continua subito senza pausa dall'On Demand */
function oaPausa(st){
 if(CH!=="jhtv"||st.soon)return "";
 const m=tgPauseNow(),R=PAL;
 // Usa la stessa lista effettiva del player; durante il TG cerca il film sospeso,
 // anche quando il notiziario principale ha una propria riga nella Guida TV.
 let q=null;
 if(tgPauseFilm(st.cur))q=tgPausePick(tgPauseInfo(CH,R,st.cur),m);
 if(!q){for(const p of R){if(p[5]>m)break;if(!tgPauseFilm(p))continue;const x=tgPausePick(tgPauseInfo(CH,R,p),m);if(x&&x.stopAt<=m&&m<x.resumeAt){q=x;break}}}
 if(!q)return "";
 const paused=q.stopAt<=m&&m<q.resumeAt;
 const od=paused&&odFind(q.film[3]);
 return '<div class="oatg"><p>'+(paused?'<b>'+esc(oaClean(q.film[1]))+'</b> riprende alle '+tgPauseClock(q.resumeAt)+', da dove si era fermato.':"Alle "+tgPauseClock(q.tgAt)+" c'è il TG. Il film riprende alle "+tgPauseClock(q.resumeAt)+", dallo stesso punto.")+'</p>'+tgPauseTimeline(q,m,R)+(od?'<button type="button" data-oa="salta" data-v="'+esc(q.film[3])+'" data-off="'+q.off+'">Continua il film adesso</button>':'')+'</div>';
}
/* Ora sugli altri canali: tutti e quattro, quello che stai guardando per primo */
function oaChNow(c){try{const L=epgList(c,0);if(!L.length)return null;const E=epgEnds(L);const n=new Date(),m=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;
 let j=L.findIndex((q,k)=>q[5]<=m&&E[k]>m);let soon=false;if(j<0||isSpot(L[j])){const k=L.findIndex((q,x)=>x>(j<0?-1:j)&&q[5]>=(j<0?m:L[j][5])&&!isSpot(q));if(k<0)return null;j=k;soon=true}
 const q=L[j];const pct=soon?0:Math.min(100,Math.max(0,(m-q[5])/(E[j]-q[5])*100));return{q,soon,pct,end:E[j]}}catch(e){return null}}
function oaOthers(){try{if(!LIB||!LIB.length)return;const box=document.getElementById("oaO");if(!box)return;const ord=[CH].concat(CHORD.filter(c=>c!==CH));
 const H=ord.map(c=>{const r=oaChNow(c);if(!r)return"";const q=r.q,v=q[3],me=c===CH,od=v&&typeof odFind==="function"&&odFind(v);
  return`<article class="oc c-${c}${me?" me":""}" role="listitem"><button type="button" class="ocb" ${me?'data-oa="live"':`data-zapto="${c}"`} aria-label="${me?"Stai guardando":"Passa a"} ${esc(CHS[c].name)}: ${esc(oaClean(q[1]))}">
   <span class="octh${v?"":" noimg"}"${v?` style="background-image:url(https://i.ytimg.com/vi/${esc(v)}/mqdefault.jpg)"`:""}><span class="occh"><em>${CHNUM[c]}</em>${esc(CHS[c].name)}</span><span class="ocst">${me?"Stai guardando":r.soon?"Tra poco":"In onda"}</span></span>
   <span class="octx"><b>${esc(oaClean(q[1]))}</b><small>${hhmm(oaMin(q[5]))} – ${hhmm(oaMin(Math.round(r.end)))}${q[2]?" · "+esc(q[2]):""}</small><span class="ocbar"><i style="width:${Math.round(r.pct)}%"></i></span></span></button>
   ${od?`<a class="ocod" href="#guarda/${esc(v)}" aria-label="Rivedi On Demand: ${esc(oaClean(q[1]))}" title="Rivedi On Demand">${oaSvg("restart")}</a>`:""}</article>`}).join("");
 if(H!==OA.ok){OA.ok=H;const f=document.activeElement&&box.contains(document.activeElement)?[...box.querySelectorAll("button,a")].indexOf(document.activeElement):-1;box.innerHTML=H;if(f>=0){const el=box.querySelectorAll("button,a")[f];if(el)el.focus({preventScroll:true})}}
 document.getElementById("oaOth").hidden=!H}catch(e){}}
document.getElementById("onair").addEventListener("click",e=>{const b=e.target.closest("[data-oa]");if(!b)return;const k=b.dataset.oa;const st=oaState(),p=st.cur;
 if(k==="live"){if(!playing&&typeof start==="function")start();document.getElementById("tvbox").scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});return}
 if(k==="start"){try{const o=odProg();delete o[p[3]];localStorage.setItem("jh_od",JSON.stringify(o))}catch(e){}location.hash="#guarda/"+p[3];return}
 if(k==="salta"){const t=+b.dataset.off;if(!odFind(b.dataset.v)||CH!=="jhtv"||!oaPausa(st).includes('data-off="'+t+'"'))return;try{const o=odProg(),d=(odFind(b.dataset.v)||{}).dur||0;o[b.dataset.v]={t,d,at:Date.now()};localStorage.setItem("jh_od",JSON.stringify(o))}catch(e){}location.hash="#guarda/"+b.dataset.v;return}
 if(k==="fav"){const on=myToggle(p[3]);b.setAttribute("aria-pressed",on);b.querySelector("use").setAttribute("href",on?"#i-check":"#i-plus");return}
 if(k==="det"){OA.det=!OA.det;b.setAttribute("aria-expanded",OA.det);document.getElementById("oaD").hidden=!OA.det;return}
 if(k==="share"){oaShare(p);return}
 if(k==="rem"){const on=remToggle({vid:b.dataset.v,at:+b.dataset.at,t:b.dataset.t,ch:CH});b.setAttribute("aria-pressed",on);b.querySelector("use").setAttribute("href",on?"#i-bellon":"#i-bell");b.setAttribute("aria-label",on?"Promemoria attivo, tocca per toglierlo":"Imposta un promemoria per "+b.dataset.t)}});
document.getElementById("oaO").addEventListener("click",e=>{const z=e.target.closest("[data-zapto]");if(z){zap(z.dataset.zapto);return}const l=e.target.closest('[data-oa="live"]');if(l){if(!playing&&typeof start==="function")start();document.getElementById("tvbox").scrollIntoView({block:"center",behavior:"smooth"})}});
async function oaShare(p){const v=p[3],od=v&&odFind(v);const u=od?wpUrl(v):"https://jhtv.eu/"+(CH!=="jhtv"?"?ch="+CH:"");const t=oaClean(p[1]);const txt=`Ora in onda su ${CHS[CH].name}: ${t}`;
 try{if(navigator.share){await navigator.share({title:t,text:txt,url:u});return}}catch(e){if(e&&e.name==="AbortError")return}
 try{await navigator.clipboard.writeText(txt+"\n"+u);toast("Link copiato: incollalo dove vuoi")}catch(e){toast(u)}}
setInterval(()=>oaRender(),15000);setInterval(oaTick,1000);setInterval(oaOthers,20000);setTimeout(oaRender,600);setTimeout(oaRender,3000);setTimeout(oaOthers,1500);setTimeout(oaOthers,4000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden){oaRender();oaOthers()}});
function renderOnAir(){oaRender();oaOthers()}
/* ===== Barra di controllo stile Smart TV (13/12/2026): info, canali, guida, telecomando, audio, timer, preferiti, impostazioni, schermo intero ===== */
const pdeck=document.getElementById("pdeck"),pdp=document.getElementById("pdpanel");let pdOpen="",sleepAt=0,sleepEnd=false,sleepWarn=false,pdT=null;
const ico=(id,c)=>`<svg class="${c||""}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
function zap(to){to=to||CHNEXT;if(to===CH)return;try{chSwitch(to,playing);return}catch(e){console.warn(e)}try{toast(CHNUM[to]+" · "+CHS[to].name)}catch(e){}const u=new URL(CHS[to].url,location.href);if(playing)u.searchParams.set("play","1");u.hash="top";setTimeout(()=>location.href=u.href,250)}
function zapStep(d){const i=CHORD.indexOf(CH);zap(CHORD[(i+d+CHORD.length)%CHORD.length])}
function chNow(c){try{const A=epgList(c,0);const n=new Date(),m=n.getHours()*60+n.getMinutes();let i=0;A.forEach((p,j)=>{if(p[5]<=m&&!isSpot(p))i=j});return A[i]?String(A[i][1]).replace(/^🎄\s*/,""):""}catch(e){return""}}
function pdInfo(){const s=slot();if(!s||s.gap||!s.p)return`<p class="pdmute">In questo momento c'è un intervallo. Il prossimo programma inizia alle ${esc(s.upAt||s.nextAt||"")}.</p>`;
 const it=(LIB||[]).find(x=>x.vid===s.p[3])||{};const X=oaState(),w=X.w||{da:s.p[5],a:s.p[5]+(s.p[6]||0)/60,rem:s.rem||0,pct:s.pct||0},durM=Math.round(w.a-w.da),left=Math.round(w.rem);
 const nx=X.ups.map(q=>`<li><time>${hhmm(((q[5]%1440)+1440)%1440)}</time><span>${esc(String(q[1]).replace(/^🎄\s*/,""))}<small>${esc(q[2]||"")}</small></span></li>`).join("");
 const od=s.p[3]&&typeof odFind==="function"&&odFind(s.p[3]);
 return`<div class="pdinfo"><div class="pdnow"><small>${s.p[7]?"● IN DIRETTA":"ORA IN ONDA"} · ${esc(tgIs(s.p)?"JH NEWS":fasciaName())}</small><h3>${esc(String(s.p[1]).replace(/^🎄\s*/,""))}</h3><p>${esc(s.p[2]||"")}</p>
 <div class="pdtags">${[it.gen,hhmm(oaMin(w.da))+" – "+hhmm(oaMin(Math.round(w.a))),durM?durM+" min":"",it.tipo==="adulti"?"VM 14":""].filter(Boolean).map(x=>`<span${x==="VM 14"?' class="vm"':""}>${x}</span>`).join("")}</div>
 <div class="pdbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(w.pct)}" aria-label="Avanzamento del programma"><i style="width:${w.pct}%"></i></div><p class="pdleft">${left?"Finisce tra "+oaDur(left*60):"Sta per finire"}</p>
 ${od?`<a class="pdlink" href="#guarda/${esc(s.p[3])}">Pagina del programma e On Demand ›</a>`:""}</div>
 <div class="pdnext"><small>A SEGUIRE</small><ol>${nx||"<li><span>Il palinsesto continua domani</span></li>"}</ol></div></div>`}
/* Menu «Canali»: per ogni canale cosa va in onda ora (con miniatura e avanzamento), fino a quando e cosa c'è dopo */
function pdCh(){const t=o=>esc(String(o[1]).replace(/^🎄\s*/,"")),hm=x=>hhmm(Math.floor(((x%1440)+1440)%1440));
 const live=[...document.querySelectorAll("#crLives a.crl")].map(a=>`<a class="pdchi pdlive" href="${esc(a.getAttribute("href"))}"><em>●</em><span><b>${esc(a.querySelector(".crltx b")?.textContent||"Diretta")}</b><small>${esc(a.querySelector(".crltx small")?.textContent||"")}</small></span><i class="pdgo">LIVE</i></a>`).join("");
 return`<div class="pdhint">Tocca un canale per cambiare, oppure premi <kbd>1</kbd>–<kbd>7</kbd> sul telecomando o sulla tastiera.</div>
 <div class="pdch">${CHORD.map(c=>{let o=null;try{o=gOn(c)}catch(e){}const v=o&&o.q[3];
  return`<button type="button" class="pdchi${c===CH?" cur":""}" data-zapto="${c}" ${c===CH?'aria-current="true"':""} aria-label="${esc(CHNUM[c]+", "+CHS[c].name+(o?", in onda "+String(o.q[1]).replace(/^🎄\s*/,""):""))}"><em>${CHNUM[c]}</em>${v?`<span class="pdth" style="background-image:url(https://i.ytimg.com/vi/${esc(v)}/mqdefault.jpg)" aria-hidden="true"></span>`:""}<span class="pdtx"><b>${esc(CHS[c].name)}${c===CH?' <i class="pdqui">Stai guardando</i>':""}</b><strong>${o?t(o.q):esc(chNow(c)||CHS[c].sub)}</strong>${o?`<i class="pdpb" aria-hidden="true"><i style="width:${Math.round(o.pct)}%"></i></i><small>${o.soon?"Inizia alle "+hm(o.q[5]):tgSempre(o.q)?"Sempre in onda":"Fino alle "+hm(o.end)}${o.nx?" · Poi "+hm(o.nx[5])+" "+t(o.nx):""}</small>`:""}</span></button>`}).join("")}</div>
 ${live?`<p class="pdsub">In diretta dai creator</p><div class="pdch">${live}</div>`:""}
 <div class="pdrow"><button type="button" class="pdpill" data-rc="chdown">${ico("down")} Canale precedente</button><button type="button" class="pdpill" data-rc="chup">${ico("up")} Canale successivo</button></div>`}
function pdGuide(){const L=epgList(CH,0).filter(q=>!isSpot(q)&&(q[3]||tgIs(q)));const n=new Date(),m=n.getHours()*60+n.getMinutes();const E=epgEnds(L);let i=L.findIndex((q,j)=>q[5]<=m&&E[j]>m);if(i<0)i=L.findIndex(q=>q[5]>m);
 const R=(i>=0?L.slice(i,i+7):[]);return`<ol class="pdguide">${R.map((q,k)=>`<li class="${k===0?"on":""}"><time>${hhmm(((q[5]%1440)+1440)%1440)}</time><span><b>${esc(String(q[1]).replace(/^🎄\s*/,""))}</b><small>${k===0?"In onda ora · ":""}${esc(q[2]||"")}</small></span></li>`).join("")||"<li><span>Palinsesto in caricamento…</span></li>"}</ol>
 <div class="pdrow"><a class="pdpill" href="#jhtv">${ico("guide")} Guida TV completa</a><a class="pdpill" href="#ondemand">${ico("info")} Rivedi On Demand</a></div>`}
function pdRemote(){const N=CHORD.map(c=>`<button type="button" class="rk num" data-zapto="${c}" title="${esc(CHS[c].name)}"><b>${CHNUM[c]}</b><small>${esc(CHS[c].name.replace(/^JH /,""))}</small></button>`).join("");
 return`<div class="rc" role="group" aria-label="Telecomando virtuale">
 <div class="rcnum">${N}</div>
 <div class="rcmid"><div class="rcrock"><small>CH</small><button type="button" class="rk" data-rc="chup" aria-label="Canale successivo">${ico("up")}</button><button type="button" class="rk" data-rc="chdown" aria-label="Canale precedente">${ico("down")}</button></div>
  <div class="rcpad"><button type="button" class="rk ok" data-rc="info" aria-label="Informazioni sul programma">INFO</button><button type="button" class="rk" data-rc="mute" aria-label="Audio sì o no">${ico(muted?"mute":"vol")}</button><button type="button" class="rk" data-rc="live" aria-label="Torna in diretta">${ico("live")}</button><button type="button" class="rk" data-rc="cc" aria-label="Sottotitoli" aria-pressed="${!!(A11Y&&A11Y.cc)}">${ico("cc")}</button><button type="button" class="rk" data-rc="guide" aria-label="Guida TV">${ico("guide")}</button><button type="button" class="rk" data-rc="fs" aria-label="Schermo intero">${ico("fs")}</button></div>
  <div class="rcrock"><small>VOL</small><button type="button" class="rk" data-rc="volup" aria-label="Alza il volume">${ico("plus")}</button><button type="button" class="rk" data-rc="voldown" aria-label="Abbassa il volume">${ico("minus")}</button></div></div>
 <p class="rcst" id="rcst">${muted?"Audio disattivato":"Volume "+(VOL||100)}</p></div>`}
function pdSet(){const t=(()=>{try{return localStorage.getItem("jh_theme")||"light"}catch(e){return"light"}})();
 return`<div class="pdset">
 <div class="psr"><span><b>Sottotitoli</b><small>Quando il video li ha</small></span><button type="button" class="tg${A11Y&&A11Y.cc?" on":""}" data-set="cc" role="switch" aria-checked="${!!(A11Y&&A11Y.cc)}"><i></i></button></div>
 <div class="psr"><span><b>Audio all'avvio</b><small>Il browser parte senza audio: attivalo con un tocco</small></span><button type="button" class="pdpill" data-rc="mute">${ico(muted?"mute":"vol")} ${muted?"Attiva":"Disattiva"}</button></div>
 <div class="psr"><span><b>Altre impostazioni</b><small>Tema, accessibilità, lista e cronologia</small></span><a class="pdpill" href="#profilo">Apri il Profilo</a></div>
 <details class="pskeys"><summary>Tasti rapidi e telecomando</summary>${pdKeys()}</details></div>`}
function pdMore(){return`<div class="pdmore">${[["remote","remote","Telecomando"],["sleep","timer","Timer"],["fav","star","Preferiti"],["set","gear","Impostazioni"]].map(([k,i,l])=>`<button type="button" data-dk2="${k}">${ico(i)}<span>${l}</span></button>`).join("")}</div>`}
function sleepLeft(){return sleepAt?Math.max(0,Math.ceil((sleepAt-Date.now())/60000)):0}
function pdSleep(){const on=sleepAt>0;return`<div class="pdsleep"><p><b>Spegnimento programmato.</b> La TV si spegne da sola, come quella di casa.${on?` <span class="pdon">Si spegne ${sleepEnd?"alla fine del programma":"tra "+sleepLeft()+" min"}.</span>`:""}</p>
 <div class="pdopts">${[[15,"15 min"],[30,"30 min"],[60,"1 ora"],[90,"1 ora e mezza"],["end","Fine del programma"]].map(([v,l])=>`<button type="button" data-sleep="${v}">${l}</button>`).join("")}${on?'<button type="button" data-sleep="0" class="off">Annulla timer</button>':""}</div></div>`}
function pdKeys(){const K=[["Frecce","Muoviti tra i comandi"],["OK / Invio","Conferma"],["Indietro / Esc","Chiudi il pannello"],["1 – 6","Vai al canale"],["Pagina ↑ ↓ / CH","Canale successivo o precedente"],["M","Audio sì / no"],["+ / −","Volume"],["F","Schermo intero"],["G","Guida TV"],["I","Info sul programma"],["C","Sottotitoli"],["L","Torna in diretta"]];
 return`<dl class="pdkeys">${K.map(([k,d])=>`<div><dt>${k.split(" / ").map(x=>`<kbd>${x}</kbd>`).join(" / ")}</dt><dd>${d}</dd></div>`).join("")}</dl>`}
const PDT={info:["Ora in onda",pdInfo],ch:["Canali",pdCh],guide:["Guida TV · oggi",pdGuide],remote:["Telecomando",pdRemote],sleep:["Timer di spegnimento",pdSleep],set:["Impostazioni",pdSet],more:["Altri comandi",pdMore]};
function pdRender(){if(!pdOpen){pdp.hidden=true;return}const P=PDT[pdOpen];pdp.hidden=false;pdp.innerHTML=`<div class="pdhd"><b>${P[0]}</b><button type="button" class="pdx" data-pdx="1" aria-label="Chiudi">${ico("close")}</button></div>`+P[1]()}
function pdToggle(k,focusPanel){pdOpen=pdOpen===k?"":k;pdeck.querySelectorAll("[aria-expanded]").forEach(b=>{const on=b.dataset.dk===pdOpen||(pdOpen&&["remote","sleep","set"].includes(pdOpen)&&b.dataset.dk==="more"&&getComputedStyle(b).display!=="none"&&pdeck.querySelector(`[data-dk="${pdOpen}"]`)&&getComputedStyle(pdeck.querySelector(`[data-dk="${pdOpen}"]`)).display==="none");b.setAttribute("aria-expanded",on);b.classList.toggle("on",on)});pdRender();clearInterval(pdT);if(pdOpen==="info"||pdOpen==="ch"||pdOpen==="guide")pdT=setInterval(pdRender,30000);
 if(pdOpen&&focusPanel)setTimeout(()=>{const f=pdp.querySelector("button:not(.pdx),a");if(f)f.focus()},30)}
function deckSync(){const a=document.getElementById("dkaudio");if(a){a.querySelector("use").setAttribute("href",muted?"#i-mute":"#i-vol");a.classList.toggle("act",muted);a.setAttribute("aria-label",muted?"Attiva audio (M)":"Togli audio (M)");a.querySelector("span").textContent=muted&&innerWidth>760?"Attiva audio":"Audio"}
 const f=document.getElementById("dkfav");if(f){const s=slot(),v=s&&s.p&&s.p[3];const on=!!(v&&myList().includes(v));f.setAttribute("aria-pressed",on);f.classList.toggle("act",on)}
 const fs=document.getElementById("dkfs");if(fs){const on=!!(document.fullscreenElement||document.webkitFullscreenElement||tv.classList.contains("isfs"));fs.querySelector("use").setAttribute("href",on?"#i-fsx":"#i-fs");fs.setAttribute("aria-label",on?"Esci dallo schermo intero (F)":"Schermo intero (F)")}}
function volStep(d){VOL=Math.max(0,Math.min(100,(VOL||100)+d));try{localStorage.setItem("jh_vol",VOL)}catch(e){}if(muted&&d>0)setMute(false);try{if(player&&player.setVolume)player.setVolume(VOL)}catch(e){}const v=tv.querySelector("video");if(v)v.volume=VOL/100;const st=document.getElementById("rcst");if(st)st.textContent="Volume "+VOL;try{toast("Volume "+VOL)}catch(e){}}
function favToggle(){const s=slot();const v=s&&!s.gap&&s.p&&s.p[3];if(!v||isSpot(s.p)){toast("Questo programma non si può salvare");return}myToggle(v)}
function rcDo(a){if(a==="chup")zapStep(1);else if(a==="chdown")zapStep(-1);else if(a==="mute"){setMute(!muted);if(pdOpen)pdRender()}else if(a==="volup")volStep(10);else if(a==="voldown")volStep(-10);
 else if(a==="info")pdToggle("info",true);else if(a==="guide")pdToggle("guide",true);else if(a==="fs")fsb.click();else if(a==="cc"){setA11y("cc",!A11Y.cc);if(pdOpen)pdRender()}
 else if(a==="live"){const l=tv.querySelector(".lbadge,[data-live]");if(l&&!l.hidden)l.click();else{toLive();try{if(!playing)start()}catch(e){}}}}
const _setMuteDeck=setMute;setMute=function(m){_setMuteDeck(m);try{deckSync()}catch(e){}};
pdeck.addEventListener("click",e=>{const b=e.target.closest("[data-dk]");if(!b)return;const k=b.dataset.dk;const kb=e.detail===0;
 if(k==="audio")setMute(!muted);else if(k==="fs"){fsb.click();setTimeout(deckSync,300)}else if(k==="fav")favToggle();else pdToggle(k,kb)});
pdp.addEventListener("click",e=>{if(e.target.closest("[data-pdx]")){const k=pdOpen;pdToggle(pdOpen);const b=pdeck.querySelector(`[data-dk="${k}"]`);if(b&&b.offsetParent)b.focus();return}
 const z=e.target.closest("[data-zapto]");if(z){zap(z.dataset.zapto);return}
 const r=e.target.closest("[data-rc]");if(r){rcDo(r.dataset.rc);return}
 const m=e.target.closest("[data-dk2]");if(m){const k=m.dataset.dk2;if(k==="fav"){favToggle();return}pdOpen="";pdToggle(k,e.detail===0);return}
 const st=e.target.closest("[data-set]");if(st){const v=st.dataset.set;if(v==="cc"){setA11y("cc",!A11Y.cc);pdRender()}else if(v.startsWith("theme:")){themeSet(v.slice(6));pdRender()}else if(v==="a11y"){try{a11yP.classList.add("on")}catch(err){}}return}
 if(e.target.closest("a[href^='#']"))pdToggle(pdOpen);
 const sl=e.target.closest("[data-sleep]");if(!sl)return;const v=sl.dataset.sleep;
 if(v==="0"){sleepAt=0;sleepEnd=false;toast("Timer annullato")}
 else if(v==="end"){const w=oaState().w;const n=new Date();let em=w?Math.round(w.a):0;const m2=n.getHours()*60+n.getMinutes();if(em<m2)em+=1440;sleepAt=Date.now()+Math.max(1,em-m2)*60000;sleepEnd=true;toast("La TV si spegne alla fine del programma")}
 else{sleepAt=Date.now()+(+v)*60000;sleepEnd=false;toast("La TV si spegne tra "+(+v>=60?(+v/60).toString().replace(".5"," e mezza")+(v==="60"?" ora":" ore"):v+" minuti"))}
 sleepWarn=false;sleepBtn();pdRender()});
function sleepBtn(){const b=document.getElementById("dksleep");const l=sleepLeft();b.querySelector("span").textContent=sleepAt?l+" min":"Timer";b.classList.toggle("act",!!sleepAt);b.setAttribute("aria-label",sleepAt?"Timer di spegnimento: "+l+" minuti":"Timer di spegnimento")}
setInterval(()=>{if(!sleepAt)return;const d=sleepAt-Date.now();sleepBtn();
 if(d<=60000&&!sleepWarn){sleepWarn=true;toast("La TV si spegne tra 1 minuto")}
 if(d<=0){sleepAt=0;sleepEnd=false;sleepBtn();try{if(player&&player.pauseVideo)player.pauseVideo()}catch(e){}poster();toast("Buonanotte! La TV si è spenta");if(pdOpen==="sleep")pdRender()}},5000);
setInterval(deckSync,4000);document.addEventListener("fullscreenchange",()=>setTimeout(deckSync,50));
/* Navigazione con telecomando e frecce (Smart TV): ci si muove tra i comandi della barra e del pannello */
const navEls=()=>[...pdeck.querySelectorAll("button"),...(pdp.hidden?[]:pdp.querySelectorAll("button,a,summary")),...document.querySelectorAll("#onair button,#onair a,#oaOth a,#oaOth button,#phome button,#phome a,#profilo button,.tabbar.tb5 button,#chl button,#chl a,#ondemand.odx2 button,#ondemand.odx2 a")].filter(x=>x.offsetParent!==null&&!x.disabled);
const BACK=new Set([8,461,10009,27]);
/* Telecomando: 1–7 cambiano canale (anche dalle altre pagine), 0 torna all'ultimo canale */
function numKey(d){if(d==="0"){const l=lastchGet();if(l)numKey(String(CHNUM[l]));else toast("Nessun canale precedente");return}
 const to=CHORD.find(c=>String(CHNUM[c])===d);if(!to)return;if(to===CH)toast(d+" · "+CHS[to].name+": ci sei già");else zap(to);if(curPage!=="top")location.hash="#top"}
/* Ricerca dal telecomando (tasto Cerca, tasto blu o «/»): apre la ricerca col campo pronto per il microfono del telecomando */
function openSearch(){const go=()=>{const q=document.getElementById("odq");if(!q)return;q.scrollIntoView({block:"center"});q.focus()};if(curPage!=="ondemand"){location.hash="#ondemand";setTimeout(go,250)}else go()}
document.addEventListener("keydown",e=>{if(e.target.closest("input,textarea,select")||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key,kc=e.keyCode;
 const dg=/^[0-9]$/.test(k)?k:kc>=48&&kc<=57?String(kc-48):kc>=96&&kc<=105?String(kc-96):"";const inBar=pdeck.contains(document.activeElement)||pdp.contains(document.activeElement)||!!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest("#onair,#oaOth,#phome,#profilo,.tabbar.tb5,#chl,#ondemand"));
 if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(k)){
  if(inBar){const L=navEls();const i=L.indexOf(document.activeElement);if(i<0)return;e.preventDefault();
   const a=document.activeElement.getBoundingClientRect();const cx=a.left+a.width/2,cy=a.top+a.height/2;
   const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];let best=null,bd=1e9;
   L.forEach(el=>{if(el===document.activeElement)return;const r=el.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;const dx=x-cx,dy=y-cy;
    if(dir[0]&&Math.sign(dx)!==dir[0])return;if(dir[1]&&Math.sign(dy)!==dir[1])return;if(dir[0]&&Math.abs(dx)<4)return;if(dir[1]&&Math.abs(dy)<4)return;
    const d=dir[0]?Math.abs(dx)+Math.abs(dy)*3:Math.abs(dy)+Math.abs(dx)*.5;if(d<bd){bd=d;best=el}});
   if(best)best.focus();else if(k==="ArrowRight"||k==="ArrowDown"){const n=L[Math.min(L.length-1,i+1)];if(n)n.focus()}else{const p=L[Math.max(0,i-1)];if(p)p.focus()}return}
  if((document.activeElement===document.body||!document.activeElement)&&curPage==="home"&&k.startsWith("Arrow")){e.preventDefault();const f=document.querySelector("#phHero .phc.on .phgo")||document.querySelector("#phome .phgo");if(f)f.focus();return}
  if((document.activeElement===document.body||!document.activeElement)&&curPage==="top"&&(k==="ArrowDown"||k==="ArrowUp")&&scrollY<innerHeight*.6){e.preventDefault();const f=pdeck.querySelector("button");if(f){f.focus();box.scrollIntoView({block:"center",behavior:"smooth"})}return}}
 if(BACK.has(kc)&&kc!==8&&pdOpen){e.preventDefault();const kk=pdOpen;pdToggle(pdOpen);const b=pdeck.querySelector(`[data-dk="${kk}"]`);if(b&&b.offsetParent)b.focus();return}
 if((kc===461||kc===10009)&&!pdOpen)return;
 if(k==="i"||k==="I"){e.preventDefault();if(pdOpen!=="info")pdToggle("info");pdp.scrollIntoView({block:"nearest",behavior:"smooth"})}
 else if(dg){e.preventDefault();numKey(dg)}
 else if(k==="BrowserSearch"||k==="Search"||kc===170||kc===406||k==="/"){e.preventDefault();openSearch()}
 else if(k==="PageUp"||k==="ChannelUp"||kc===427){if(tvFocus()||curPage==="top"&&scrollY<innerHeight){e.preventDefault();zapStep(1)}}
 else if(k==="PageDown"||k==="ChannelDown"||kc===428){if(tvFocus()||curPage==="top"&&scrollY<innerHeight){e.preventDefault();zapStep(-1)}}
 else if((k==="+"||k==="AudioVolumeUp"||kc===447)&&(tvFocus()||curPage==="top")){e.preventDefault();volStep(10)}
 else if((k==="-"||k==="AudioVolumeDown"||kc===448)&&(tvFocus()||curPage==="top")){e.preventDefault();volStep(-10)}});
try{if(new URLSearchParams(location.search).get("play")==="1"){history.replaceState(null,"",location.pathname+location.search.replace(/[?&]play=1/,"").replace(/^&/,"?")+location.hash);const go=()=>{try{if(!playing)start()}catch(e){}};setTimeout(go,900)}}catch(e){}
// ---- js/main/11-home-lista.js ----
/* ===== Home v3: saluto, "Quanto tempo hai?", Stasera, La mia lista, Scelti per te ===== */
const myList=()=>{try{return JSON.parse(localStorage.getItem("jh_mylist")||"[]")}catch(e){return[]}};
/* Unica funzione per «La mia lista» / preferiti di titoli: salva, dà un solo avviso e aggiorna tutti i pulsanti aperti. */
function myToggle(vid){if(!vid)return false;const L=myList();const i=L.indexOf(vid);if(i>=0)L.splice(i,1);else L.unshift(vid);mySave(L);
 try{toast(i>=0?"Tolto da «La mia lista»":"Aggiunto a «La mia lista»")}catch(e){}return i<0}
/* Salva la lista e aggiorna tutti i punti che la mostrano (Home, slider, pagina video, On Demand). */
function mySave(L){try{localStorage.setItem("jh_mylist",JSON.stringify(L.slice(0,60)))}catch(e){}hxSync();try{wpFavPaint()}catch(e){}try{deckSync()}catch(e){}}
const DAYS=["Domenica","Lunedì","Martedì","Mercoledì","Giovedì","Venerdì","Sabato"],MESI=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
function tonight(ch){ch=ch||CH;try{const n=new Date(),m=n.getHours()*60+n.getMinutes();
 const pick=(L,from)=>tgPrima(L,q=>{if(!q[3]||q[7]||q[5]<1200||q[5]>=1380)return false;const f=tgFilm(L,q);return f.sec>=3000&&f.end>from});
 let q=pick(buildToday(null,ch),m),day=0;if(!q){const t=new Date();t.setDate(t.getDate()+1);q=pick(buildToday(t,ch),-1);day=1}
 if(!q)return null;const d=new Date();d.setDate(d.getDate()+day);d.setHours(0,0,0,0);const at=d.getTime()+q[5]*60000;
 const it=(LIB||[]).find(x=>x.vid===q[3])||{vid:q[3],title:q[1],sub:q[2],dur:q[6]};
 const th=ch==="jhtv"?(specialName(d,ch)||(d.getDay()===0?"Il film della domenica":(THEMES[d.getDay()]||[""])[0])):ch==="crime"?"Prima serata crime":ch==="animazione"?"Prima serata d'animazione":ch==="commedia"?"Prima serata da ridere":ch==="avventura"?"Prima serata d'avventura":"Prima serata d'azione";
 return{q,it,day,at,live:!day&&q[5]<=m,th}}catch(e){return null}}
function remList(){let L=[];try{L=JSON.parse(localStorage.getItem("jh_rems")||"[]")}catch(e){}try{const o=JSON.parse(localStorage.getItem("jh_rem")||"null");if(o){L.push(o);localStorage.removeItem("jh_rem")}}catch(e){}return L}
const remSave=L=>{L=L.slice(-40);try{const keep=new Set(L.map(r=>r.pid));remList().forEach(r=>{if(r.pid&&!keep.has(r.pid)&&window.jhPushDel)window.jhPushDel(r.pid)})}catch(e){}try{localStorage.setItem("jh_rems",JSON.stringify(L))}catch(e){}};
// notifica anche a sito chiuso (js/jhtv-push.js): il documento salvato si ricorda nel promemoria (pid) per poterlo togliere
const remPush=o=>{if(!window.jhPushAdd||Notification.permission==="denied")return false;window.jhPushAdd(o).then(id=>{if(!id)return;const L=remList(),r=L.find(x=>x.vid===o.vid&&x.at===o.at);if(r){r.pid=id;remSave(L)}else window.jhPushDel(id)});return true};
const remHas=(vid,at)=>remList().some(r=>r.vid===vid&&r.at===at);
function remToggle(o){const L=remList();const i=L.findIndex(r=>r.vid===o.vid&&r.at===o.at);if(i>=0){L.splice(i,1);remSave(L);toast("Promemoria tolto");return false}
 L.push(o);remSave(L);if(remPush(o)){toast("Promemoria attivo: ti mandiamo una notifica 5 minuti prima, anche a sito chiuso.");return true}
 try{if("Notification"in window&&Notification.permission==="default")Notification.requestPermission()}catch(e){}toast("Promemoria attivo: ti avviso 5 minuti prima solo se JH TV è aperta nel browser. Con il sito chiuso non ricevi avvisi.");return true}
const remGet=()=>null;
/* aggiorna il pulsante «La mia lista» della scheda On Demand */
function hxSync(){const o=document.getElementById("odadd");if(o&&odCur){const x=myList().includes(odCur.vid);o.setAttribute("aria-pressed",x);o.textContent=x?"✓ Nella lista":"＋ La mia lista"}}
function remCheck(){const L=remList();if(!L.length)return;let ch=false;const now=Date.now();
 const K=L.filter(r=>r.at-now>-48*36e5);if(K.length!==L.length)ch=true;
 K.forEach(rm=>{const d=rm.at-now;if(d>5*60000||d<-30*60000||rm.done)return;rm.done=1;ch=true;
  const other=rm.ch&&rm.ch!==CH;const msg=(d>0?"Tra "+Math.max(1,Math.round(d/60000))+" min":"Sta iniziando")+(other?" su "+CHS[rm.ch].name:"")+": "+String(rm.t).replace(/^🎄\s*/,"");
  if(!rm.pid&&avvOn()&&document.hidden)notif("JH TV",{body:msg,icon:"icon.png",tag:"jh-rem",data:{url:"./?ch="+(rm.ch||"jhtv")+"#top"}});
  const b=document.createElement("div");b.className="hxalert";b.setAttribute("role","alert");b.innerHTML=`<span>🔔 ${esc(msg)}</span><button type="button">${other?"Vai al canale":"Guarda in diretta"}</button><button type="button" aria-label="Chiudi">✕</button>`;
  document.body.appendChild(b);const bs=b.querySelectorAll("button");bs[0].onclick=()=>{b.remove();if(other){zap(rm.ch);return}toLive();if(!playing&&typeof start==="function")start()};bs[1].onclick=()=>b.remove();setTimeout(()=>b.remove(),120000)});
 if(ch)remSave(K)}
setInterval(remCheck,20000);setTimeout(remCheck,3000);
function hdrH(){const h=document.querySelector('header#top');if(h)document.documentElement.style.setProperty('--hdrh',h.offsetHeight+'px')}addEventListener('resize',hdrH);setTimeout(hdrH,500);
document.getElementById("odadd").addEventListener("click",()=>{if(odCur)myToggle(odCur.vid)});
try{const links=[...document.querySelectorAll("header#top .menu > a")];const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){const id=e.target.id==="home"?"top":e.target.id;links.forEach(a=>a.classList.toggle("cur",a.getAttribute("href")==="#"+id))}})},{rootMargin:"-45% 0px -50% 0px"});
 }catch(e){}

function watchdog(key,plist,epoch=playerEpoch){
 const active=()=>playing&&mode==="prog"&&curKey===key&&playerEpoch===epoch;
 setTimeout(()=>{if(!active()||isPlaying())return;
  if(!muted){setMute(true);const b=tv.querySelector(".snd");if(!b)tv.insertAdjacentHTML("beforeend",sndBtn())}
  try{player.mute();player.playVideo()}catch(e){}
  setTimeout(()=>{if(!active()||isPlaying())return;
   if(plist){try{player.nextVideo()}catch(e){}setTimeout(()=>{if(active()&&!isPlaying())stuck(plist)},5000)}else stuck("")},5000)},5000)}
/* Una playlist può lasciare l'iframe vuoto senza invocare onReady:
   non aspettare indefinitamente. Il fallback esistente mostra il problema
   e mantiene il limite dei tentativi, senza alterare la scaletta. */
function watchdogPlaylistReady(key,plist,epoch,ready){
 if(!plist)return;
 setTimeout(()=>{if(!playing||mode!=="prog"||curKey!==key||slot().key!==key||playerEpoch!==epoch||ready()||isPlaying())return;stuck(plist)},12000);
}
function fallbackList(key){if(mode!=="prog"||curKey!==key)return;try{player.loadPlaylist({list:JH_LIST,listType:"playlist",index:plSlot()%JH_COUNT})}catch(e){}}
let stuckN=0,stuckKey="",stuckT=null;
const actualSpecialSlate=s=>isEditorialSpecial(new Date(),CH)&&(s.gap||[XMAS_SLATE,FAITH_SLATE,HOLIDAY_SLATE].includes(s.p[4]));
function stuck(plist,permanent=false){if(!playing||mode!=="prog")return;const s=slot();if(s.key!==curKey){transition();return}if(actualSpecialSlate(s)){xmasSlate(s);return}const url=plist?"https://www.youtube.com/playlist?list="+encodeURIComponent(plist):(s.p[3]?"https://www.youtube.com/watch?v="+encodeURIComponent(s.p[3]):"https://www.youtube.com/playlist?list="+JH_LIST);
 if(stuckKey!==s.key){stuckKey=s.key;stuckN=0}stuckN++;killPlayer();mode="filler";curKey=s.key;tv.classList.remove("yt","hasbrk");
 const key=s.key,epoch=playerEpoch,auto=!permanent&&stuckN<=3;
 tv.innerHTML=intHTML({err:1,url,title:s.p[1],auto})+`${mini}${sndBtn()}`;drawBrk();updNow();intTick();
 clearTimeout(stuckT);if(auto)stuckT=setTimeout(()=>{if(!playing||mode!=="filler"||curKey!==key||slot().key!==key||playerEpoch!==epoch)return;
  const retryEpoch=playerEpoch+1;svcShow("ripresa",()=>{if(!playing||mode!=="intro"||slot().key!==key||playerEpoch!==retryEpoch)return;mode="prog";prog()})},60000)}
let uiT=null;function showUI(){tv.classList.add("ui");clearTimeout(uiT);if(A11Y.simple)return;uiT=setTimeout(()=>{if(mode==="prog"&&isPlaying())tv.classList.remove("ui")},3200)}
const isPlaying=()=>{try{const st=player&&player.getPlayerState&&player.getPlayerState();return st===1||st===3}catch(e){return false}};
function syncPP(){const b=tv.querySelector("[data-pp]");if(!b)return;const p=isPlaying();tv.classList.toggle("pp-paused",!p);b.textContent=p?"❚❚":"▶";b.setAttribute("aria-label",p?"Pausa":"Riprendi");if(!p)tv.classList.add("ui");else showUI();liveCheck()}
function liveCheck(){const lb=tv.querySelector("[data-live]");if(!lb||!player||!player.getCurrentTime)return;const s=slot();let behind=false;
 try{if(s.p[3]&&!s.p[7]&&s.key===curKey)behind=Math.abs(player.getCurrentTime()-s.mediaOff)>12;if(player.getPlayerState()===2)behind=true}catch(e){}
 lb.classList.toggle("behind",behind);lb.innerHTML=behind?'↻ <span class="lbx">TORNA </span>LIVE':"● LIVE"}
setInterval(()=>{if(mode==="prog")liveCheck()},5000);
function goLive(){if(!player)return;const s=slot();try{if(s.p[3]&&s.p[7]){const d=player.getDuration();if(d)player.seekTo(d,true)}else if(s.p[3]&&s.key===curKey)player.seekTo(s.mediaOff,true);player.playVideo()}catch(e){}setTimeout(liveCheck,800)}
tv.addEventListener("pointermove",()=>{if(mode==="prog")showUI()});
tv.addEventListener("input",e=>{if(e.target.matches("[data-vol]")){const v=+e.target.value;e.target.style.setProperty("--v",v+"%");if(v>0){VOL=v;try{localStorage.setItem("jh_vol",String(v))}catch(err){}}}if(e.target.matches("[data-vol]")&&player){const v=+e.target.value;try{player.setVolume(v);if(v>0&&muted)setMute(false);if(v===0)setMute(true)}catch(err){}}});
function crimeSlate(s){killPlayer();mode="filler";curKey=s.key;HOLD=null;tv.classList.remove("yt","hasbrk","crime-embed"); const opening=String(s.p[1]).includes("in avvio");
 tv.innerHTML=`<div class="idn crm" role="status"><div class="idtop"><img src="${BUG}" alt="JH TV"><span class="jhbch crm">CRIME</span><span class="idlab">${opening?"PROGRAMMAZIONE IN AVVIO":"INTERVALLO"}</span></div><div class="idsweep" aria-hidden="true"></div><div class="idmain"><div class="idtxt"><h2>JH Crime</h2><p>Inchieste, documentari e storie di giustizia.</p><p>${opening?"Nuovi titoli in preparazione. ":""}A seguire alle ${esc(s.nextAt)}.</p></div></div></div>${mini}${sndBtn()}`;
 now.textContent=opening?"JH Crime · Programmazione in avvio":"JH Crime · Intervallo";updNow()}
function xmasSlate(s){const d=new Date(),faith=isFaithSpecial(d,CH),holiday=holidaySpecial(d,CH),title=holiday?specialName(d,CH):faith?"Speciale Film cristiani":"Buon Natale da JH TV",dates=holiday==="famiglia"?"31 DICEMBRE E 1 GENNAIO":holiday==="magia"?"6 GENNAIO":faith?"24 E 27 DICEMBRE":"25 E 26 DICEMBRE";killPlayer();mode="filler";curKey=s.key;tv.classList.remove("yt","hasbrk");
 tv.innerHTML=`<div class="idn" role="status"><div class="idtop"><img src="${BUG}" alt="JH TV"><span class="idlab">${dates}</span></div><div class="idsweep" aria-hidden="true"></div><div class="idmain"><div class="idtxt"><h2>${title}</h2><p>${faith||holiday?"Intervallo":"Intervallo natalizio"}</p></div></div></div>${mini}`;
 now.textContent=holiday?title:faith?"Speciale Film cristiani":"🎄 Natale su JH TV";updNow()}
function filler(){if(mode!=="prog")return;const s=slot();if(actualSpecialSlate(s)){xmasSlate(s);return}killPlayer();mode="filler";tv.classList.remove("yt");curKey=s.key;
 const longGap=(()=>{try{return tpNext().left>600}catch(e){return false}})();tv.innerHTML=(longGap?intHTML():traPocoHTML())+`${mini}${sndBtn()}`;drawBrk();updNow();if(longGap)intTick();else tpTick();
 now.textContent="A seguire alle "+tpNext().at+" · "+tpNext().p[1]}
// ---- js/main/12-player-epg.js ----
/* ===== Identità grafica: "Tra poco", anticipazione del prossimo programma ===== */
function tpNext(){const s=slot();let i=PAL.indexOf(s.next);let p=s.next,st=s.gap?s.gapMin:0;let startM=null;
 const n=new Date(),m=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;
 if(isSpot(p)&&i>=0&&PAL[i+1]){p=PAL[i+1]}
 let t=p[5];if(t<m-1)t+=1440;startM=t;const after=[];if(i>=0){for(let k=PAL.indexOf(p)+1;k<PAL.length&&after.length<2;k++)if(!isSpot(PAL[k]))after.push(PAL[k])}
 return{p,startM,at:hhmm(((p[5]%1440)+1440)%1440),after,left:(startM-m)*60}}
function traPocoHTML(){const N=tpNext(),p=N.p,it=(LIB||[]).find(x=>x.vid===p[3])||{};const soon=N.left<=600;
 const t=String(p[1]||"").replace(/^(🎄|✝)\s*/,"").replace(/^Replica · /,"");const meta=[it.gen,p[6]?Math.round(p[6]/60)+" min":"",vmOf(p[3])?"VM 14":"",/^Replica · /.test(p[1])?"Replica":""].filter(Boolean);
 return`<div class="idn tp${chCls()}" role="status" aria-live="off" aria-label="${soon?"Tra poco":"A seguire"} alle ${N.at}: ${esc(t)}">
 ${p[3]?`<div class="idbg" style="background-image:url(https://i.ytimg.com/vi/${esc(p[3])}/hqdefault.jpg)"></div>`:""}<div class="idsweep"></div>
 <div class="idtop"><img src="${BUG}" alt="JH TV"><span class="idlab tpl"><i></i>${soon?"TRA POCO":"A SEGUIRE"}</span><span class="idth">alle ${esc(N.at)}</span></div>
 <div class="idmain">${p[3]?`<div class="idthumb"><img alt="" src="https://i.ytimg.com/vi/${esc(p[3])}/mqdefault.jpg" onerror="this.parentNode.remove()"></div>`:""}<div class="idtxt"><h2>${esc(t)}</h2>${p[2]?`<p>${esc(p[2])}</p>`:""}<div class="idmeta">${meta.map(m=>`<span${m==="VM 14"?' class="vm"':""}>${esc(m)}</span>`).join("")}</div></div></div>
 <div class="tpcd" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="bgc"/><circle cx="50" cy="50" r="44" class="fgc" pathLength="100"/></svg><b class="tpn">--:--</b><small>${soon?"all'inizio":"inizia tra"}</small></div>
 ${N.after.length?`<div class="tplater"><small>PIÙ TARDI</small>${N.after.map(q=>`<span><time>${hhmm(((q[5]%1440)+1440)%1440)}</time>${esc(String(q[1]).replace(/^(🎄|✝)\s*/,""))}</span>`).join("")}</div>`:""}</div>`}
let tpT=null;function tpTick(){clearInterval(tpT);const run=()=>{if(mode!=="filler"){clearInterval(tpT);return}const N=tpNext();const el=tv.querySelector(".tpn");if(!el)return;const L=Math.max(0,Math.round(N.left));
 el.textContent=L>=3600?Math.floor(L/3600)+"h "+String(Math.floor(L%3600/60)).padStart(2,"0"):String(Math.floor(L/60)).padStart(2,"0")+":"+String(L%60).padStart(2,"0");
 const c=tv.querySelector(".fgc");if(c){const tot=Math.max(60,Math.min(1800,(tv._tpTot=tv._tpTot&&tv._tpKey===N.at?tv._tpTot:(tv._tpKey=N.at,Math.max(L,60)))));c.style.strokeDashoffset=String(100-Math.min(100,(1-L/tot)*100))}
 const lab=tv.querySelector(".tpl");if(lab&&L<=600&&lab.lastChild.textContent!=="TRA POCO"){lab.lastChild.textContent="TRA POCO"}};run();tpT=setInterval(run,1000)}
let promoDone="",promoT=null;
function promoPlay(s,after){const asset=promoFor(s.p);killPlayer();clearTimeout(promoT);mode="promo";curKey=s.key;promoDone=s.key;tv.classList.remove("yt","hasbrk");
 tv.innerHTML=`<video class="intro promo" src="${asset.src}" playsinline autoplay preload="auto"${muted?" muted":""}></video><span class="promol" aria-hidden="true">${esc(CHS[CH].name)} · SPOT</span>${sndBtn()}`;updNow();
 const v=tv.querySelector("video");v.muted=muted;try{v.volume=(VOL||100)/100}catch(e){}const off=Math.max(0,s.off||0);
 let done=false;const go=()=>{if(done||!tv.contains(v))return;done=true;clearTimeout(promoT);if(!playing)return;if(after){mode="prog";after();return}
  /* se lo spot finisce qualche istante prima dell'orario, si aspetta l'inizio esatto del programma successivo */
  mode="promowait";const n=slot();const wait=isPromo(n.p)&&n.key===s.key&&!n.gap?Math.max(150,(asset.sec-n.off)*1000+150):0;promoT=setTimeout(()=>{if(mode!=="promowait")return;mode="prog";transition()},wait)};
 if(off>=asset.sec-.5){go();return}
 v.addEventListener("loadedmetadata",()=>{if(off>.5){try{v.currentTime=off}catch(e){}}},{once:true});
 v.addEventListener("ended",go);v.addEventListener("error",go);promoT=setTimeout(go,(asset.sec-off+4)*1000);
 v.play().catch(()=>{if(!v.muted){setMute(true);v.muted=true;v.play().catch(go)}else go()})}
/* lo spot dura pochi secondi: un controllo ogni secondo lo fa partire puntuale (senza interrompere il programma in corso) */
const xmasDayKey=d=>isEditorialSpecial(d,"jhtv")?dkey(d):"";
let xmasBoundary=xmasDayKey(new Date());
setInterval(()=>{const special=xmasDayKey(new Date());if(special!==xmasBoundary){xmasBoundary=special;if(CH==="jhtv")refreshPal()}
 if(!playing||(mode!=="prog"&&mode!=="filler"))return;const s=slot();if(!isPromo(s.p)||s.gap||s.key===curKey||promoDone===s.key)return;if(typeof holdOn==="function"&&holdOn()&&!String(s.p[4]||"").startsWith("clip:hourly-"))return;transition()},1000);
function transition(){const s=slot();if(CH==="crime"){brkPending=false;prog();return}if(String(s.p[4]||"").startsWith("clip:hourly-")){prog();return}if(editorialPause(s.p)||tgOffset(s.p)>0){prog();return}if(isEditorialSpecial(new Date(),CH)){brkPending=false;prog();return}
 if(!brkPending&&!s.gap&&!isSpot(s.p)){const sq=svcSeq();if(sq){svcChain(sq,transition);return}}
 if(brkPending){brkPending=false;if(BRK&&BRK.ty.video)chain([["breaking_news_apertura.mp4","Salta ›"]],()=>brkCard(prog));else brkCard(prog);return}
 if(isPromo(s.p)){promoPlay(s);return}
 if(s.gap){prog();return}
 /* lo spot previsto prima di questo programma è saltato (il video precedente è durato di più): va in onda adesso, prima della presentazione */
 {const pv=PAL[s.i-1];if(pv&&isPromo(pv)&&promoFor(pv)===PROMO&&promoDone!==pv.join("|")&&s.off<120&&!s.p[7]){promoPlay({key:pv.join("|"),p:pv,off:0},transition);return}}
 if(isSpot(s.p)){adBumper("open",prog);return}
 const idp=()=>ident(prog);
 if(isEvent(s.p)){const go2=()=>chain([["sigla_evento_speciale.mp4","Salta sigla ›"]],idp);if(evCdKey===s.key)go2();else evCount10(s.p,go2)}
 else if(isPrime(s.p))chain([["sigla_prima_serata.mp4","Salta sigla ›"]],idp);
 else{const pp=promoDue();const st=()=>clip("stacco_a_seguire.mp4",idp,"Salta ›");if(pp){promoAt=Date.now();psPromo(pp,st)}else if(todayDue()){tdAt=Date.now();todayPromo(st)}else if(weekDue()){wkAt=Date.now();weekPromo(st)}else{const tr=trailerDue(s.p);if(tr){trAt=Date.now();trPromo(tr,st)}else st()}}}
/* ===== Schermate di servizio televisivo: inizio e fine trasmissioni, buongiorno e buonanotte, interruzioni ===== */
const SVC={
 inizio:{c:"am",lab:"INIZIO TRASMISSIONI",ms:7000},
 buongiorno:{c:"am",lab:"BUONGIORNO",ms:11000},
 grazie:{c:"pm",lab:"GRAZIE PER AVERCI SEGUITO",ms:7000},
 buonanotte:{c:"pm",lab:"BUONANOTTE",ms:9000},
 fine:{c:"pm",lab:"FINE TRASMISSIONI",ms:7000},
 notturna:{c:"pm",lab:"PROGRAMMAZIONE NOTTURNA",ms:12000},
 torniamo:{c:"int",lab:"TORNIAMO TRA POCO",ms:0},
 restate:{c:"int",lab:"RESTATE CON NOI",ms:2600},
 ripresa:{c:"go",lab:"RIPRESA DELLE TRASMISSIONI",ms:3600}};
const svT=q=>String(q[1]||"").replace(/^(🎄|✝)\s*/,"").replace(/^Replica · /,"");
const svNext=(from,to,max)=>(PAL||[]).filter(q=>q&&q[1]&&!isSpot(q)&&q[5]>=from&&q[5]<to).slice(0,max);
let SVWX=null;function svWeather(){if(!window.JHWeather)return Promise.resolve(null);JHWeather.start();const p=JHWeather.group("sicilia").find(p=>p.id==="palermo"),v=JHWeather.state(p),d=v?.days?.find(x=>x.hours>=20&&x.date===new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()));return Promise.resolve(d?{label:v.label,mx:Math.round(d.max),mn:Math.round(d.min)}:null)}
function svcHTML(k,o){o=o||{};const S=SVC[k],n=CHS[CH].name,d=new Date(),nm=d.getHours()*60+d.getMinutes();const date=DAYS[d.getDay()]+" "+d.getDate()+" "+MESI[d.getMonth()];let h="",sub="",x="";
 const li=L=>`<ol class="svl">${L.map(q=>`<li><time>${hhmm(((q[5]%1440)+1440)%1440)}</time><span>${esc(svT(q))}</span></li>`).join("")}</ol>`;
 if(k==="inizio"){h="Inizio trasmissioni";sub=`${date} · la programmazione di oggi comincia ora`}
 else if(k==="buongiorno"){h=`Buongiorno da ${esc(n)}`;sub=date;let F=[];try{F=todayPlan().filter(f=>f.state!=="past"&&/Mattina|Pomeriggio|Prima serata/.test(f.name))}catch(e){}
  x=(o.wx?`<div class="svwx"><i aria-hidden="true">☀</i><b>Palermo</b><span>${esc(o.wx.label||"Previsione DWD")} · ${o.wx.mn}° / ${o.wx.mx}°</span></div>`:"")+(F.length?`<div class="svtoday"><small>OGGI IN ONDA</small>${F.map(f=>`<div><em>${esc(f.name)}</em><time>${hhmm(f.main[5])}</time><b>${esc(svT(f.main))}</b></div>`).join("")}</div>`:"")}
 else if(k==="grazie"){h="Grazie per averci seguito";sub=`La serata di ${esc(n)} finisce qui`}
 else if(k==="buonanotte"){h=`Buonanotte da ${esc(n)}`;const m=svNext(420,600,1)[0];sub=m?`Alle ${hhmm(m[5])} la nuova giornata comincia con «${esc(svT(m))}»`:"Ci rivediamo domattina alle 07:00"}
 else if(k==="fine"){h="Fine trasmissioni";sub="Termina la programmazione della giornata. La notte continua con le repliche"}
 else if(k==="notturna"){h="Programmazione notturna";sub=`Fino alle 07:00 su ${esc(n)}`;const L=svNext(nm,420,6);x=L.length?li(L):""}
 else if(k==="torniamo"){h="Torniamo tra poco";sub=o.off?"Manca la connessione: la trasmissione riprende da sola appena torna la rete":"Stiamo ripristinando il segnale";x='<div class="svdots" aria-hidden="true"><i></i><i></i><i></i></div>'}
 else if(k==="restate"){h="Restate con noi";sub="Stiamo per riprendere la trasmissione";x='<div class="svdots" aria-hidden="true"><i></i><i></i><i></i></div>'}
 else if(k==="ripresa"){h="Ripresa delle trasmissioni";let q=null;try{q=slot().p}catch(e){}sub=q&&q[1]?`Si riprende con «${esc(svT(q))}»`:`Bentornati su ${esc(n)}`}
 const star=S.c==="pm"?`<div class="svstars" aria-hidden="true">${Array.from({length:28},(_,i)=>`<i style="--x:${(i*37)%100}%;--y:${(i*53)%62}%;--d:${(i%7)*.4}s"></i>`).join("")}</div>`:"";
 return`<div class="svc ${S.c}${chCls()}" role="status" aria-label="${esc(S.lab)}: ${esc(sub.replace(/<[^>]+>/g,""))}"><div class="svbg" aria-hidden="true"></div>${star}
 <div class="svin"><img class="svlogo" src="${BUG}" alt="${esc(n)}"><span class="svlab">${CHNUM[CH]} · ${esc(n.toUpperCase())}</span><h2>${h}</h2><p>${sub}</p>${x}</div>
 <div class="svft"><span class="svclk">${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}</span><span>${esc(date)}</span></div>${S.ms?'<div class="svbar"><i></i></div>':""}</div>`}
function svcShow(k,after,o){const S=SVC[k];killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");tv.innerHTML=svcHTML(k,o)+(S.ms?`<button class="skip" data-skip="1">Salta ›</button>`:"")+sndBtn();updNow();
 if(!S.ms){skipFn=null;return}const b=tv.querySelector(".svbar i");if(b)b.style.animationDuration=S.ms+"ms";let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);after&&after()};const tm=setTimeout(go,S.ms);skipFn=go}
function svcChain(L,end){const step=i=>{if(i>=L.length){end&&end();return}const k=L[i];if(k==="buongiorno")svWeather().then(wx=>svcShow(k,()=>step(i+1),{wx}));else svcShow(k,()=>step(i+1))};step(0)}
function svcSeq(){const d=new Date(),m=d.getHours()*60+d.getMinutes(),k=d.toDateString();let D={};try{D=JSON.parse(localStorage.getItem("jh_svc")||"{}")}catch(e){}
 const mark=t=>{D[t]=k;try{localStorage.setItem("jh_svc",JSON.stringify(D))}catch(e){}};
 if(m>=415&&m<600&&D.am!==k){mark("am");return["inizio","buongiorno"]}
 if(m>=30&&m<240&&D.pm!==k){mark("pm");return["grazie","buonanotte","fine","notturna"]}return null}

function finishing(){try{if(mode!=="prog"||!player||!player.getDuration||String(curKey).includes(SPOT.vid))return false;const p=String(curKey).split("|");if(!p[3]||p[7]==="1")return false;const d=player.getDuration(),c=player.getCurrentTime();const st=player.getPlayerState();return d>0&&(st===1||st===3)&&d-c<=150&&d-c>0}catch(e){return false}}
setInterval(()=>{refreshPal();renderPal();if(!playing){if(mode==="off")poster();return}if((mode==="prog"||mode==="filler")&&slot().key!==curKey&&!(finishing()&&!slot().p[7])&&!holdOn())transition()},15000);
/* aggiornamenti della Libreria: il programma in onda finisce sempre, il nuovo palinsesto parte dal programma dopo (dirette ed eventi escluse) */
let HOLD=null;function holdOn(){try{if(!HOLD||mode!=="prog"||HOLD.key!==curKey)return false;const sl=slot();if(sl.p&&(editorialPause(sl.p)||sl.p[7]||isEvent(sl.p)))return false;return Date.now()<HOLD.end-3000}catch(e){return false}}

tv.addEventListener("click",e=>{
 if(e.target.closest("[data-retry]")){svcShow("restate",()=>{mode="prog";prog()});return}
 if(e.target.closest("[data-psrem]")&&psCur){const b=e.target.closest("[data-psrem]");const on=remToggle({vid:psCur.it.vid,at:psCur.at,t:psCur.it.title,ch:CH});b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);b.textContent=on?"🔔 Ti avviso io":"🔔 Ricordamelo";try{hxSync()}catch(err){}return}
 if(e.target.closest("[data-shield]")){if(tv.classList.contains("ui")&&!matchMedia("(hover:none)").matches){try{isPlaying()?player.pauseVideo():player.playVideo()}catch(err){}}showUI();return}
 if(e.target.closest("[data-pp]")){try{isPlaying()?player.pauseVideo():player.playVideo()}catch(err){}showUI();return}
 if(e.target.closest("[data-live]")){goLive();showUI();return}
 const rs=e.target.closest("[data-rs]");if(rs){try{player.seekTo(0,true);player.playVideo()}catch(err){}setTimeout(liveCheck,800);showUI();return}
 const sk=e.target.closest("[data-sk]");if(sk){try{const s=slot();let t=player.getCurrentTime()+(+sk.dataset.sk);t=Math.max(0,Math.min(t,s.key===curKey?s.mediaOff:t));player.seekTo(t,true);player.playVideo()}catch(err){}setTimeout(()=>{liveCheck();tlTick()},500);showUI();return}
 const tl=e.target.closest("[data-tl]:not(.nos) .tr");if(tl){try{const s=slot(),D=s.p[6]||player.getDuration();const R=tl.getBoundingClientRect();const f=Math.max(0,Math.min(1,(e.clientX-R.left)/R.width));let t=tgOffset(s.p)+f*D;if(s.key===curKey)t=Math.min(t,s.mediaOff);player.seekTo(t,true);player.playVideo()}catch(err){}setTimeout(()=>{liveCheck();tlTick()},500);showUI();return}
 if(e.target.closest("[data-vm]")){setMute(!muted);showUI();return}
 if(e.target.closest("[data-pfs]")){fsb.click();showUI();return}
 if(e.target.closest("[data-zapb]")){zap();return}
 if(e.target.closest("[data-fsinfo]")){fsOsd(true);return}
 if(e.target.closest("[data-guide]")){toggleGuide();showUI();return}
 if(e.target.closest("[data-cc]")){setA11y("cc",!A11Y.cc);return}
 if(e.target.closest("[data-gall]")){closeGuide();const go=()=>document.getElementById("jhtv").scrollIntoView({behavior:"smooth",block:"start"});if(document.fullscreenElement||document.webkitFullscreenElement){(document.exitFullscreen||document.webkitExitFullscreen).call(document);setTimeout(go,350)}else{document.body.classList.remove("watching");go()}return}
 if(e.target.closest(".tvg")){guideTimer();return}
 if(e.target.closest("[data-snd]"))setMute(false);else if(e.target.closest("[data-skip]")){skipFn&&skipFn()}else if(e.target.closest("[data-go]")){setMute(false);start()}else if(e.target.closest("[data-slim]"))goSlim();else if(e.target.closest("[data-unslim]"))unSlim();else if(e.target.closest("[data-x]")){tvUser=false;poster()}else if(e.target.closest("[data-up]"))box.scrollIntoView({behavior:"smooth",block:"center"})});
/* ===== Schermo intero v2: nativo o "a tutto schermo" su iPhone, barra che si ritira, info in banda ===== */
const nativeFS=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
const isFS=()=>nativeFS()||document.documentElement.classList.contains("pfs");
async function enterFS(){if(!playing)start();setMini(false);hint.hidden=true;
 const req=!isIOS&&(tv.requestFullscreen||tv.webkitRequestFullscreen);
 if(req){try{await req.call(tv,{navigationUI:"hide"});try{await screen.orientation.lock("landscape")}catch(e){}return}catch(e){}}
 document.documentElement.classList.add("pfs");try{history.pushState({jhfs:1},"")}catch(e){}fsState()}
function exitFS(fromPop){if(nativeFS()){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
 if(document.documentElement.classList.contains("pfs")){document.documentElement.classList.remove("pfs");if(!fromPop&&history.state&&history.state.jhfs)try{history.back()}catch(e){}fsState()}}
addEventListener("popstate",()=>{if(document.documentElement.classList.contains("pfs"))exitFS(true)});
fsb.addEventListener("click",()=>{isFS()?exitFS():enterFS()});
let fsIdleT=null,fsFirst=true;
function fsState(){const on=isFS();tv.classList.toggle("isfs",on);fsb.classList.toggle("on",on);
 document.querySelectorAll("[data-pfs]").forEach(b=>{b.textContent=on?"✕":"⛶";b.setAttribute("aria-label",on?"Esci dallo schermo intero (F)":"Schermo intero (F)")});
 if(on){fsWake();fsInfo();if(fsFirst&&!matchMedia("(hover:none)").matches){fsFirst=false;try{toast("Premi F o Esc per uscire · Pagina su/giù cambia canale")}catch(e){}}fsOsd()}else fsWake();
 try{guideHint()}catch(e){}}
function fsWake(){tv.classList.remove("idle");clearTimeout(fsIdleT);if(mode!=="prog")return;fsIdleT=setTimeout(()=>{const pc=tv.querySelector(".pctl");if(mode==="prog"&&!muted&&isPlaying()&&!tv.classList.contains("guide")&&!tv.classList.contains("mini")&&!(pc&&(pc.matches(":hover")||pc.contains(document.activeElement))))tv.classList.add("idle");else if(mode==="prog")fsWake()},3500)}
tv.addEventListener("click",e=>{if(e.target.closest(".tstrip,.ptl")&&tv.classList.contains("idle")){e.stopPropagation();fsWake();cleanHint(true)}},true);
function cleanHint(done){try{if(done){localStorage.setItem("jh_clean_seen","1");return}if(localStorage.getItem("jh_clean_seen")||!matchMedia("(hover:none)").matches)return;localStorage.setItem("jh_clean_seen","1");setTimeout(()=>toast("Tocca la banda in alto o in basso per vedere i comandi"),5000)}catch(e){}}
["mousemove","pointerdown","touchstart","wheel"].forEach(ev=>tv.addEventListener(ev,fsWake,{passive:true}));
document.addEventListener("keydown",()=>{if(mode==="prog")fsWake()},true);
function fsInfo(){const s=slot();const n=tv.querySelector(".tfsnow b"),x=tv.querySelector(".tfsnext b");if(!n||!s)return;
 n.textContent=s.gap?"Intervallo":String(s.p[1]||"").replace(/^🎄\s*/,"");x.textContent=s.up?(s.upAt+" "+String(s.up[1]||"").replace(/^🎄\s*/,"")):"";
 const sl=tv.querySelector(".tfsslp");if(sl){const l=typeof sleepLeft==="function"?sleepLeft():0;sl.hidden=!l;sl.textContent="🌙 "+l+"′"}}
setInterval(fsInfo,15000);
/* OSD stile TV: compare nella banda quando entri o cambi programma */
let osdT=null,osdKey="";function fsOsd(force){if(mode!=="prog")return;const s=slot();if(!s)return;const k=s.key;if(!force&&k===osdKey&&!tv.classList.contains("isfs-new"))return;osdKey=k;
 tv.classList.add("osd");fsWake();clearTimeout(osdT);osdT=setTimeout(()=>tv.classList.remove("osd"),force?6000:4500)}
setInterval(()=>{if(mode==="prog"){const s=slot();if(s&&s.key!==osdKey){fsInfo();fsOsd()}}},5000);
const fsch=()=>{fsState();if(!nativeFS())try{screen.orientation.unlock()}catch(e){}};
document.addEventListener("fullscreenchange",fsch);document.addEventListener("webkitfullscreenchange",fsch);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.documentElement.classList.contains("pfs")){e.preventDefault();exitFS()}});
tv.addEventListener("dblclick",e=>{if(e.target.closest(".tstrip"))fsb.click()});
const scr=document.querySelector(".screen");let slimPaused=false;/* tvUser: la persona ha toccato il televisore o scelto un canale. Senza, il mini televisore non la segue sulle altre pagine */
let tvUser=false;document.addEventListener("click",e=>{if(e.target.closest(".screen,#chl,#onair")&&!e.target.closest("[data-x]"))tvUser=true},true);
function tvAuto(){if(curPage==="top"&&!playing&&!risp()&&!matchMedia("(prefers-reduced-motion:reduce)").matches){autoTry=true;start()}}
function tvLeave(){if(playing&&!tvUser)poster()}
function setMini(on){on=!!on&&tvUser&&!!tv.querySelector("iframe,video");tv.classList.toggle("mini",on);scr.classList.toggle("hasmini",on);if(!on&&tv.classList.contains("slim"))unSlim()}
function goSlim(){if(!tv.classList.contains("mini"))return;try{if(player&&player.pauseVideo){player.pauseVideo();slimPaused=true}const v=tv.querySelector("video");if(v){v.pause();slimPaused=true}}catch(e){}
 tv.classList.add("slim");let b=tv.querySelector(".slimbar");if(!b){tv.insertAdjacentHTML("beforeend",'<div class="slimbar"><button class="slp" data-unslim="1" aria-label="Riprendi la visione">▶</button><div><small>In pausa · JH TV</small><b></b></div><button class="slup" data-up="1" aria-label="Torna al player">↑</button></div>');b=tv.querySelector(".slimbar")}
 const t=tv.querySelector(".ptxt b");b.querySelector("b").textContent=t?t.textContent:"JH TV"}
function unSlim(){tv.classList.remove("slim");if(slimPaused){slimPaused=false;try{if(player&&player.playVideo)player.playVideo();const v=tv.querySelector("video");if(v)v.play().catch(()=>{})}catch(e){}}}
const land=()=>matchMedia("(max-width:960px) and (orientation:landscape) and (max-height:520px)").matches;
const io=new IntersectionObserver(([en])=>setMini(playing&&!en.isIntersecting&&!document.fullscreenElement&&!land()),{threshold:.25});io.observe(box);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&playing){wake(true);if(slot().key!==curKey&&mode!=="intro"&&mode!=="capo")transition()}});
muteB.addEventListener("click",()=>{tvUser=true;if(!playing){setMute(false);start();return}setMute(!muted)});
const icsFor=(p,at,lch)=>icsFile([icsEvent(p,at,lch)]),icsFile=E=>["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//JH TV//Palinsesto//IT",...E,"END:VCALENDAR"].join("\r\n");
function icsEvent(p,at,lch){const d=new Date(at),e=new Date(at+Math.max(1800,p[6]||3600)*1000);const f=x=>x.toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");const clean=t=>String(t||"").replace(/^🎄\s*/,"").replace(/[,;\\]/g," ").replace(/\n/g," ");
 const url=new URL(CHS[lch].url,location.href).href;
 return["BEGIN:VEVENT","UID:"+at+"-"+(p[3]||"jh")+"@jhtv","DTSTAMP:"+f(new Date()),"DTSTART:"+f(d),"DTEND:"+f(e),"SUMMARY:"+clean(p[1])+" su "+CHS[lch].name,"DESCRIPTION:"+clean(p[2])+" - Guarda su "+url,"URL:"+url,"BEGIN:VALARM","TRIGGER:-PT5M","ACTION:DISPLAY","DESCRIPTION:Sta per iniziare su "+CHS[lch].name,"END:VALARM","END:VEVENT"].join("\r\n")}
/* ===== EPG: scheda programma (Program Details), anteprima (Program Preview), ricerca (Search Program) ===== */
function epgDay(dd){const d=new Date();d.setDate(d.getDate()+dd);d.setHours(12,0,0,0);return d}
function epgRawList(ch,dd){if(dd===0&&ch===CH)return PAL;return buildToday(dd>0?epgDay(dd):null,ch)}
function epgList(ch,dd){return tgMerge(epgRawList(ch,dd))}
const efasName=t=>{t=((t%1440)+1440)%1440;return t<360?"Notte":t<720?"Mattina":t<1080?"Pomeriggio":t<1200?"Preserale":t<1350?"Prima serata":"Seconda serata"};
function icsDownload(p,at,ch){icsSave(icsFor(p,at,ch),String(p[1]))}
function icsSave(txt,nome){const blob=new Blob([txt],{type:"text/calendar"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=nome.replace(/^🎄\s*/,"").replace(/[^\p{L}\p{N} _-]/gu,"").trim().slice(0,50)+".ics";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast("📅 Apri il file per aggiungerlo al calendario")}
let epgD=null;
function epgDetail(ch,dd,j){let L=[];try{L=epgList(ch,dd)}catch(e){}const p=L&&L[j];if(!p||isSpot(p))return;const E=epgEnds(L);const F=epgFilm(L,E,j),end=F.e,tgRaw=ch==="jhtv"?epgRawList(ch,dd):[],tgNow=dd===0?tgPauseNow():-Infinity,pause=tgPausePick(tgPauseInfo(ch,tgRaw,p),tgNow),paused=pause&&tgNow>=pause.stopAt&&tgNow<pause.resumeAt;const d0=epgDay(dd);d0.setHours(0,0,0,0);
 const at=d0.getTime()+p[5]*60000,atE=d0.getTime()+end*60000,now=Date.now();const st=now>=atE?"past":now>=at?"on":"next";const it=odFind(p[3])||(LIB||[]).find(x=>x.vid===p[3])||{};const vid=p[7]?(st==="past"&&odFind(p[3])?p[3]:""):p[3];
 const altri=p[3]&&!p[7]&&!tgIs(p)?esIndex().filter(r=>r.p[3]===p[3]&&r.at>now&&Math.abs(r.at-at)>6e4&&!r.rip).sort((a,b)=>a.at-b.at).slice(0,4):[],back=epgD&&epgD.back;
 epgD={ch,dd,j,p,at,st,vid,dur:p[6]||0,back,min:end-p[5]};const ad=new Date(at);
 let dlg=document.getElementById("epgd");if(!dlg){dlg=document.createElement("dialog");dlg.id="epgd";dlg.className="epgd";document.body.appendChild(dlg);dlg.addEventListener("click",epgDClick);dlg.addEventListener("close",()=>{const f=dlg.querySelector("iframe");if(f)f.remove();try{if(epgD&&epgD.back)epgD.back.focus()}catch(e){}})}
 const pct=st==="on"?Math.min(100,(now-at)/(atE-at)*100):0;const dayLab=dd===0?"Oggi":dd===1?"Domani":DAYS[ad.getDay()]+" "+ad.getDate()+" "+MM[ad.getMonth()];
 const left=st==="next"?Math.round((at-now)/60000):0;const leftTxt=st==="next"?(left<60?"tra "+left+" min":left<1440?"tra "+Math.floor(left/60)+" h "+String(left%60).padStart(2,"0")+" min":""):st==="on"?"mancano "+Math.max(1,Math.round((atE-now)/60000))+" min":"";
 const ron=st==="next"&&remHas(p[3]||p[1],at);const canOD=!!(vid&&odFind(vid));
 const tags=[it.gen,efasName(p[5]),p[7]?"Diretta":"",/replica/i.test(p[1]+" "+(p[2]||""))?"Replica":"",(it.tipo==="adulti"||vmOf(p[3]))?"VM 14":""].filter(Boolean);
 const act=[st==="on"?(ch===CH?`<button type="button" class="ea main" data-ewatch="1">▶ ${paused?"Guarda la diretta · film in pausa":"Guarda ora"}</button>`:`<button type="button" class="ea main" data-ezap="${ch}">▶ Vai al ${CHNUM[ch]} · ${esc(CHS[ch].name)}</button>`):"",
  canOD?`<button type="button" class="ea${st==="past"?" main":""}" data-eod="${esc(vid)}">↺ ${st==="past"?"Rivedi la replica":"Guarda dall'inizio"}</button>`:"",
  st==="next"?`<button type="button" class="ea bell${ron?" on":""}" data-erem="1" aria-pressed="${ron}">🔔 <span>${ron?"Avviso attivo":"Ricordamelo"}</span></button><button type="button" class="ea" data-eics="1">Aggiungi al calendario</button>`:"",
  `<button type="button" class="ea" data-eshare="1">Condividi</button>`].join("");
 dlg.innerHTML=`<div class="epgdw${chCls(ch)}"><button type="button" class="epgx" data-ex="1" aria-label="Chiudi la scheda">✕</button>
  <div class="epgdv${vid?"":" nov"}"${vid?` style="background-image:url(https://i.ytimg.com/vi/${esc(vid)}/hqdefault.jpg)"`:""}>${vid?`<button type="button" class="epgpv" data-epv="1" aria-label="Guarda un'anteprima di 40 secondi senza audio"><i aria-hidden="true">▶</i> Anteprima</button>`:`<img src="${BUG}" alt="">`}<span class="epgch">${CHNUM[ch]} · ${esc(CHS[ch].name)}</span>${st==="on"?'<span class="epglive"><i></i>'+(paused?"IN PAUSA":"IN ONDA")+'</span>':""}</div>
  <div class="epgdb"><small class="epgwhen">${dayLab} · ${hhmm(((p[5]%1440)+1440)%1440)}–${hhmm(Math.round(((end%1440)+1440)%1440))}${F.sec?" · "+fmtDur(F.sec):""}${leftTxt&&!paused?` · <b>${leftTxt}</b>`:""}</small>
  <h3 id="epgdt">${esc(wkT(p))}</h3>${tgPauseTimeline(pause,tgNow,tgRaw)}${st==="on"&&!paused?`<div class="lp" role="progressbar" aria-label="Avanzamento" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct.toFixed(1)}%"></i></div>`:""}
  <div class="epgtags">${tags.map(t=>`<em>${esc(t)}</em>`).join("")}</div>
  ${p[2]?`<p>${esc(p[2])}</p>`:""}${it.sub&&it.sub!==p[2]?`<p class="epgsrc">${esc(it.sub)}</p>`:""}
  <div class="epgact">${act}</div>
  ${altri.length?`<div class="epgalt"><b>Va in onda anche</b><div>${altri.map(r=>`<button type="button" data-ealt="${r.ch}|${r.dd}|${r.j}">${epgQuando(r)}</button>`).join("")}</div></div>`:""}</div></div>`;
 dlg.setAttribute("aria-labelledby","epgdt");if(!dlg.open){epgD.back=document.activeElement;dlg.showModal()}const f=dlg.querySelector(".ea,.epgpv");try{(f||dlg.querySelector(".epgx")).focus({preventScroll:true})}catch(e){}}
const epgQuando=r=>{const d=new Date(r.at);return (r.dd===0?"Oggi":r.dd===1?"Domani":GGL[d.getDay()]+" "+d.getDate())+" · "+hhmm(d.getHours()*60+d.getMinutes())+" · "+esc(CHS[r.ch].name)};
function epgDClick(e){const dlg=e.currentTarget;if(e.target===dlg||e.target.closest("[data-ex]")){dlg.close();return}const D=epgD;if(!D)return;
 if(e.target.closest("[data-epv]")){const v=dlg.querySelector(".epgdv");const st0=D.dur>240?Math.floor(D.dur*.3):0;v.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(D.vid)}?autoplay=1&mute=1&playsinline=1&rel=0&controls=1&start=${st0}&end=${st0+40}" title="Anteprima: ${esc(wkT(D.p))}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe><span class="epgch">Anteprima · 40 secondi</span>`;v.classList.add("pv");return}
 if(e.target.closest("[data-ewatch]")){dlg.close();if(!playing)start();toLive();return}
 const z=e.target.closest("[data-ezap]");if(z){zap(z.dataset.ezap);return}
 const o=e.target.closest("[data-eod]");if(o){dlg.close();odOpen(o.dataset.eod);return}
 const r=e.target.closest("[data-erem]");if(r){const on=remToggle({vid:D.p[3]||D.p[1],at:D.at,t:D.p[1],ch:D.ch});r.classList.toggle("on",on);r.setAttribute("aria-pressed",on);r.innerHTML="🔔 <span>"+(on?"Avviso attivo":"Ricordamelo")+"</span>";try{hxSync()}catch(err){}try{renderPal()}catch(err){}return}
 if(e.target.closest("[data-eics]")){const p=D.p.slice();p[6]=D.min*60;icsDownload(p,D.at,D.ch);return}
 const al=e.target.closest("[data-ealt]");if(al){const[c,d,j]=al.dataset.ealt.split("|");epgDetail(c,+d,+j);return}
 if(e.target.closest("[data-eshare]")){const d=new Date(D.at);const txt=wkT(D.p)+" – "+(D.dd===0?"oggi":D.dd===1?"domani":DAYS[d.getDay()].toLowerCase()+" "+d.getDate()+" "+MM[d.getMonth()])+" alle "+hhmm(((D.p[5]%1440)+1440)%1440)+" su "+CHS[D.ch].name+"\n"+new URL(CHS[D.ch].url,location.href).href;
  if(navigator.share)navigator.share({title:wkT(D.p),text:txt}).catch(()=>{});else navigator.clipboard.writeText(txt).then(()=>toast("Copiato: incollalo dove vuoi")).catch(()=>{})}}
/* Ricerca nel palinsesto dei prossimi 7 giorni, su tutti i canali */
let ESIDX=null,ESAT=0;const esNorm=t=>String(t||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
function esIndex(){if(ESIDX&&Date.now()-ESAT<300000)return ESIDX;const R=[];for(let dd=0;dd<7;dd++)for(const ch of CHORD){let L=[];try{L=epgList(ch,dd)}catch(e){}const E=epgEnds(L);const d0=epgDay(dd);d0.setHours(0,0,0,0);
 L.forEach((p,j)=>{if(isSpot(p)||!p[1]||p[5]<0)return;const it=(LIB||[]).find(x=>x.vid===p[3])||{};R.push({ch,dd,j,p,rip:epgRipresa(L,p),at:d0.getTime()+p[5]*60000,atE:d0.getTime()+epgFilm(L,E,j).e*60000,gen:it.gen||"",k:esNorm(p[1]+" "+(p[2]||"")+" "+(it.gen||"")+" "+(it.sub||"")+" "+CHS[ch].name)})})}ESIDX=R;ESAT=Date.now();return R}
function esRun(){const inp=document.getElementById("esq"),box=document.getElementById("esres");const q=esNorm(inp.value.trim());if(q.length<2){box.hidden=true;inp.setAttribute("aria-expanded","false");return}
 const T=q.split(/\s+/),now=Date.now();let R=esIndex().filter(r=>T.every(t=>r.k.includes(t))&&r.atE>now-6*3600000);
 const G=new Map();R.filter(r=>!r.rip).sort((a,b)=>a.at-b.at).forEach(r=>{const k=r.p[3]||r.p[1];G.has(k)?G.get(k).push(r):G.set(k,[r])});const n=G.size;
 const quando=(r,txt)=>{const on=now>=r.at&&now<r.atE;return`<button type="button" class="esr${on?" on":now>=r.atE?" past":""}" data-sch="${r.ch}" data-sdd="${r.dd}" data-sj="${r.j}">${txt||(on?"In onda ora · "+esc(CHS[r.ch].name):epgQuando(r))}</button>`};
 box.innerHTML=`<div class="esh">${n?n+(n===1?" titolo":" titoli")+" nei prossimi 7 giorni":"Nessun programma trovato nei prossimi 7 giorni"}</div>`+[...G.values()].slice(0,20).map(T=>{const r=T[0],F=T.filter(x=>x.atE>now),L=F.length?F:T;
  return`<div class="esg" role="group" aria-label="${esc(wkT(r.p))}">${r.p[3]?`<img alt="" loading="lazy" src="https://i.ytimg.com/vi/${esc(r.p[3])}/mqdefault.jpg">`:'<img alt="" class="elg" src="logo-bug.png">'}<div><b>${esc(wkT(r.p))}</b><div class="esw">${L.slice(0,4).map(x=>quando(x)).join("")}${L.length>4?`<span>e altri ${L.length-4}</span>`:""}</div></div></div>`}).join("");
 box.hidden=false;inp.setAttribute("aria-expanded","true")}
(()=>{const inp=document.getElementById("esq"),box=document.getElementById("esres");let t=null;
 inp.addEventListener("input",()=>{clearTimeout(t);t=setTimeout(esRun,140)});inp.addEventListener("focus",()=>{if(inp.value.trim().length>=2)esRun()});
 inp.addEventListener("keydown",e=>{if(e.key==="Escape"){inp.value="";box.hidden=true;inp.blur()}else if(e.key==="Enter"){const f=box.querySelector(".esr");if(f)f.click()}else if(e.key==="ArrowDown"){const f=box.querySelector(".esr");if(f){e.preventDefault();f.focus()}}});
 box.addEventListener("keydown",e=>{const b=e.target.closest(".esr");if(!b)return;const A=[...box.querySelectorAll(".esr")],k=A.indexOf(b);if(e.key==="ArrowDown"){e.preventDefault();(A[k+1]||b).focus()}else if(e.key==="ArrowUp"){e.preventDefault();(A[k-1]||inp).focus()}else if(e.key==="Escape"){box.hidden=true;inp.focus()}});
 box.addEventListener("click",e=>{const b=e.target.closest(".esr");if(!b)return;epgDetail(b.dataset.sch,+b.dataset.sdd,+b.dataset.sj)});
 document.addEventListener("click",e=>{if(!e.target.closest(".esrch")&&!e.target.closest("#epgd"))box.hidden=true});
 document.addEventListener("keydown",e=>{if(e.key==="/"&&!/input|textarea|select/i.test((document.activeElement||{}).tagName||"")&&curPage!=="top"){const r=inp.getBoundingClientRect();if(r.width&&r.bottom>0&&r.top<innerHeight){e.preventDefault();inp.focus()}}})})();

function epgClick(e){const br=e.target.closest("[data-brevi]");if(br){palCh=br.dataset.dch;gvSet("list");document.getElementById("sl").classList.toggle("showpast",br.classList.contains("past"));renderPal();const li=document.querySelector(`#sl li[data-ch="${palCh}"][data-j="${br.dataset.brevi}"]`);if(li){li.scrollIntoView({block:"center"});li.classList.add("flash");setTimeout(()=>li.classList.remove("flash"),1700);li.querySelector(".glb").focus({preventScroll:true})}return}
 const gb=e.target.closest(".eb[data-dch]");if(gb){epgDetail(gb.dataset.dch,selDay,+gb.dataset.j);return}
 if(e.target.closest("[data-nof]")){document.querySelector('#pdflt [data-flt=""]').click();return}
 const o=e.target.closest("[data-od]");if(o){odOpen(o.dataset.od);return}
 const li=e.target.closest("#sl li[data-j]");if(!li)return;const ch=li.dataset.ch,j=+li.dataset.j;
 const pr=e.target.closest("[data-prem]");if(pr){const p=epgList(ch,selDay)[j];if(!p)return;remToggle({vid:p[3]||p[1],at:+pr.dataset.prem,t:p[1],ch});renderPal();const b=document.querySelector(`#sl li[data-ch="${ch}"][data-j="${j}"] .glx`);if(b)b.focus({preventScroll:true});return}
 if(e.target.closest("[data-row]"))epgDetail(ch,selDay,j)}
["pointerdown","wheel","touchstart","keydown"].forEach(ev=>document.getElementById("escroll").addEventListener(ev,()=>{epgTouched=true},{passive:true}));["sl","erow","erow2","erow3","erow4","erow5","erow6"].forEach(k=>document.getElementById(k).addEventListener("click",epgClick));
document.getElementById("gfb").addEventListener("click",e=>{const b=document.getElementById("pdflt");b.hidden=!b.hidden;e.currentTarget.setAttribute("aria-expanded",!b.hidden)});if(GSEL.size){document.getElementById("pdflt").hidden=false;document.getElementById("gfb").setAttribute("aria-expanded",true)}
document.getElementById("egoto").addEventListener("click",()=>{const n=new Date(),m=n.getHours()*60+n.getMinutes();document.getElementById("escroll").scrollTo({left:Math.max(0,(m-45)*EPX),behavior:"smooth"})});
document.getElementById("efas").addEventListener("click",e=>{const b=e.target.closest("[data-fas]");if(!b)return;const k=b.dataset.fas;const st={m:360,p:720,s:1080,n1:1410}[k];epgTouched=true;document.getElementById("escroll").scrollTo({left:st*EPX-20,behavior:"smooth"});
 const h=document.getElementById("eg-"+k);if(h&&GV==="list"){if(h.classList.contains("past")&&!document.getElementById("sl").classList.contains("showpast")){document.getElementById("pastbtn").click();document.getElementById("eg-"+k).scrollIntoView({behavior:"smooth",block:"start"});return}h.scrollIntoView({behavior:"smooth",block:"start"})}});
const toast=m=>{let t=document.querySelector(".toast");if(!t){t=document.createElement("div");t.className="toast";document.body.appendChild(t)}t.textContent=m;t.classList.add("on");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("on"),2200)};
document.getElementById("share").addEventListener("click",async()=>{const base=location.href.split("#")[0].split("?")[0];const url=CH!=="jhtv"?base+"?ch="+CH:base;const s=slot();const on=s&&!s.gap&&s.p[1]!==CHS[CH].name?s.p[1]:"";
 const text=on?"Ora in onda su "+CHS[CH].name+": «"+on+"»":"Guarda "+CHS[CH].name+" su JH TV";
 try{if(navigator.share){await navigator.share({title:CHS[CH].name,text,url});return}}catch(e){if(e&&e.name==="AbortError")return}
 try{await navigator.clipboard.writeText(url);toast("Link copiato")}catch(e){toast(url)}});
document.addEventListener("keydown",e=>{if(e.target.closest("input,textarea")||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.toLowerCase();
 if(k==="f"){e.preventDefault();fsb.click()}else if(k==="m"){e.preventDefault();muteB.click()}else if(k===" "||k==="k"){e.preventDefault();if(!playing)start();else if(mode==="prog"){try{isPlaying()?player.pauseVideo():player.playVideo()}catch(err){}showUI()}}else if(k==="l"&&mode==="prog"){goLive()}
 else if((k==="g"||(k==="arrowup"&&tvFocus()))&&(mode==="prog"||mode==="filler")){e.preventDefault();k==="g"?toggleGuide():openGuide()}
 else if((k==="escape"||(k==="arrowdown"&&tvFocus()))&&tv.querySelector(".tvg")){e.preventDefault();closeGuide()}});
document.querySelector(".tabbar").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(!b)return;const t=b.dataset.tab;
 if(t==="share"){document.getElementById("share").click();return}
 if(t==="ondemand"&&curPage==="ondemand"){window.scrollTo({top:0,behavior:"smooth"});setTimeout(()=>{const q=document.getElementById("odq");q.focus()},250);return}
 if(location.hash==="#"+t)window.scrollTo({top:0,behavior:"smooth"});else location.hash="#"+t});
const tabs=[...document.querySelectorAll(".tabbar [data-tab]")];const tio=new IntersectionObserver(es=>{es.forEach(en=>{if(en.isIntersecting){return}})},{rootMargin:"-45% 0px -45% 0px"});

document.querySelector(".pdch").addEventListener("click",e=>{const b=e.target.closest("[data-pch]");if(!b)return;palCh=b.dataset.pch===CH?"":b.dataset.pch;renderPal()});
document.getElementById("pdflt").addEventListener("click",e=>{const b=e.target.closest("[data-flt]");if(!b)return;const c=b.dataset.flt;if(!c)GSEL.clear();else if(GSEL.has(c))GSEL.delete(c);else GSEL.add(c);try{localStorage.setItem("jh_gsel",JSON.stringify([...GSEL]))}catch(err){}renderPal();});
document.getElementById("days").addEventListener("click",e=>{const b=e.target.closest("[data-day]");if(!b)return;selDay=+b.dataset.day;renderDays();renderPal();b.scrollIntoView({inline:"nearest",block:"nearest"})});
renderDays();setInterval(renderDays,600000);
document.getElementById("pastbtn").addEventListener("click",()=>{document.getElementById("sl").classList.toggle("showpast");renderPal()});
setInterval(()=>document.body.classList.toggle("watching",playing&&mode!=="off"),700);
let lastTap=0;tv.addEventListener("touchend",e=>{if(!e.target.closest("[data-shield]"))return;const t=Date.now();if(t-lastTap<300){fsb.click()}lastTap=t});
let msgDay=0;
function primeTime(L){return L.find(p=>p[5]>=1200&&p[5]<=1260&&!/^Replica/.test(p[1]))||L.find(p=>p[5]>=1200)||null}
function buildMsg(k){const d=new Date();d.setDate(d.getDate()+k);d.setHours(12,0,0,0);const L=buildToday(d).filter(p=>p[5]>=0);
 const giorno=["domenica","lunedì","martedì","mercoledì","giovedì","venerdì","sabato"][d.getDay()]+" "+d.getDate()+" "+["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"][d.getMonth()];
 const pt=primeTime(L);const url=(location.protocol.startsWith("http")?location.origin+location.pathname:"https://jh-tv-dirette.netlify.app/");
 return ["📺 JH TV · Il palinsesto di "+(k?"domani, ":"oggi, ")+giorno,""].concat(L.map(p=>p[0]+"  "+p[1])).concat(["",pt?"⭐ Prima serata alle "+pt[0]+": "+pt[1]:"","","▶ Guarda in diretta, gratis: "+url,"","Tutti i diritti di video e film appartengono ai rispettivi canali."]).filter((x,i,a)=>!(x===""&&a[i-1]==="")).join("\n")}
function openMsg(){const t=buildMsg(msgDay);document.getElementById("msgtext").value=t;document.getElementById("msgtg").href="https://t.me/share/url?url="+encodeURIComponent((location.protocol.startsWith("http")?location.origin+location.pathname:"https://jh-tv-dirette.netlify.app/"))+"&text="+encodeURIComponent(t);
 document.querySelectorAll("[data-md]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.md===msgDay)));document.getElementById("msgpanel").classList.add("on")}
function checkHash(){if(location.hash==="#messaggio")openMsg()}
window.addEventListener("hashchange",checkHash);setTimeout(checkHash,1500);
document.getElementById("msgpanel").addEventListener("click",async e=>{const md=e.target.closest("[data-md]");if(md){msgDay=+md.dataset.md;openMsg();return}
 if(e.target.id==="msgcopy"){try{await navigator.clipboard.writeText(document.getElementById("msgtext").value);toast("Testo copiato")}catch(err){document.getElementById("msgtext").select();toast("Seleziona e copia il testo")}return}
 if(e.target.id==="msgclose"||e.target.id==="msgpanel"){document.getElementById("msgpanel").classList.remove("on");history.replaceState(null,"",location.pathname)}});
if(isXmas())document.getElementById("xmas").hidden=false;
const clk=document.getElementById("clk");
const tick=()=>{clk.textContent="In diretta · "+new Date().toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"})};
tick();setInterval(tick,15000);
PAL=buildToday();renderPal();if(!REGIAM)poster();loadRegia();setInterval(loadRegia,120000);
tvAuto();
setInterval(updNow,15000);
// ---- js/main/13-modalita-tv.js ----
// ================= MODALITÀ TV (Smart TV e telecomando) · riprogetto 24/12/2026 =================
/* Su un televisore (o con ?tv=1): barra a sinistra, tutto più grande, e il telecomando raggiunge ogni pulsante di ogni pagina. */
(function(){const R=document.documentElement,$=i=>document.getElementById(i);
 /* Il riconoscimento viene eseguito una sola volta da boot-smart-tv, prima del disegno. */
 if(!R.classList.contains("tvmode"))return;
 /* da lontano si legge come su uno schermo da 1280: più pixel ha il televisore, più ingrandiamo */
 const fit=()=>R.style.setProperty("--tvz",Math.min(3,Math.max(1,innerWidth/1280)).toFixed(3));fit();addEventListener("resize",fit);
 try{if(!localStorage.getItem("jh_theme"))themeApply("dark")}catch(e){}
 const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
 const RAIL=[["cerca","search","Cerca"],["home","home","Home"],["top","tv","Diretta"],["jhtv","guide","Guida TV"],["ondemand","film","On Demand"],["originals","star","Originals"],["profilo","heart","La mia lista"],["aiuto","remote","Telecomando"]];
 const rail=document.createElement("nav");rail.id="tvrail";rail.setAttribute("aria-label","Menu");
 rail.innerHTML=`<img src="logo-bug.png" alt="JH TV">${RAIL.map(([k,ic,t])=>`<button type="button" data-tvr="${k}"><svg aria-hidden="true"><use href="#i-${ic}"/></svg><span>${t}</span></button>`).join("")}<time id="tvclk"></time>`;document.body.prepend(rail);
 const clk=()=>{const n=new Date();$("tvclk").textContent=hhmm(n.getHours()*60+n.getMinutes())};clk();setInterval(clk,10000);
 const railPaint=()=>rail.querySelectorAll("[data-tvr]").forEach(b=>{if(b.dataset.tvr===curPage)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
 rail.addEventListener("click",e=>{const b=e.target.closest("[data-tvr]");if(!b)return;const k=b.dataset.tvr;if(k==="cerca")openSearch();else if(k==="aiuto")help();else go(k)});
 function go(k){if(k==="profilo")put("jh_pftab","lista");if(curPage===k){scrollTo(0,0);first()}else location.hash="#"+k}

 /* cosa si può raggiungere: se è aperta una finestra, solo quello che c'è dentro */
 const Q='button,a[href],input:not([type=hidden]),select,textarea,summary,[data-go],[tabindex="0"]';
 const shown=el=>{const r=el.getBoundingClientRect();return r.width>1&&r.height>1};
 const vis=el=>{const c=getComputedStyle(el);return c.visibility!=="hidden"&&c.pointerEvents!=="none"&&+c.opacity>.05};
 function modal(){const L=[...document.querySelectorAll('dialog[open],[role="dialog"][aria-modal="true"],#wshr')].filter(d=>!d.hidden&&shown(d)&&vis(d));return L[L.length-1]||null}
 const film=()=>$("odm").classList.contains("on"),isFull=()=>{try{return isFS()&&!film()}catch(e){return false}}; /* il film a schermo intero ha i suoi comandi */
 function els(){const box=isFull()?tv:modal()||document;return[...box.querySelectorAll(Q)].filter(el=>!el.disabled&&el.tabIndex>=0&&!el.closest("[hidden],[aria-hidden=true],.skip,.pgoff")&&shown(el))}
 let last=null,lastSig="",lastBox=null;
 const sig=el=>el.id?"#"+el.id:el.tagName+"|"+[...el.attributes].filter(a=>/^data-|^href$/.test(a.name)).map(a=>a.name+"="+a.value).join("|");
 function to(el){if(!el)return false;el.focus({preventScroll:true});if(document.activeElement!==el)return false;last=el;lastSig=sig(el);lastBox=el.getBoundingClientRect();
  if(el.closest(".odctl"))$("odm").scrollTo({top:0});else if(!rail.contains(el)&&!isFull())el.scrollIntoView({block:"center",inline:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});return true}
 /* primo pulsante utile di ogni pagina */
 const START={home:"#phHero .phc.on .phgo,#phHero .phgo",top:"#dkfs,#pdeck button",jhtv:"#gnow .gnw,#gnow .gnb",ondemand:"#odSpot .phgo,#odlist .odc,#odexpv button",originals:"#originals .ogb.big,#ogrid button",profilo:"#profBody .pfgl .phk,#profBody .pfit .phk,#profBody [data-pt]"};
 function first(){const m=modal();if(m){const L=els();return to(L.find(e=>e.id==="odfs")||L.find(e=>!/chiudi/i.test((e.getAttribute("aria-label")||"")+e.textContent))||L[0])}
  if(curPage==="top"&&muted){const e=pdeck.querySelector("[data-dk=audio]");if(e&&shown(e)&&to(e))return true} /* la TV parte senza audio: il primo OK lo accende */
  for(const q of(START[curPage]||"").split(",").filter(Boolean)){const e=[...document.querySelectorAll(q)].find(x=>shown(x)&&vis(x)&&!x.closest(".pgoff"));if(e&&to(e))return true}
  const L=els().filter(e=>!rail.contains(e)&&vis(e));return to(L[0]||rail.querySelector("[aria-current]"))}
 function move(dir){const L=els(),cur=document.activeElement;if(!cur||cur===document.body||!L.includes(cur))return first();
  if(cur.id==="odtr"&&(dir==="left"||dir==="right")){const b=document.querySelector(`#odm [data-odsk="${dir==="left"?-10:10}"]`);if(b)b.click();return true} /* sulla barra del film: 10 secondi indietro o avanti */
  const a=cur.getBoundingClientRect(),hz=dir==="left"||dir==="right",inRail=rail.contains(cur);if(inRail&&dir==="right")return back2();
  const C=[];for(const el of L){if(el===cur||el.contains(cur)||cur.contains(el))continue;if(rail.contains(el)!==inRail)continue;const b=el.getBoundingClientRect();
   const gap=dir==="right"?b.left-a.right:dir==="left"?a.left-b.right:dir==="down"?b.top-a.bottom:a.top-b.bottom,adv=dir==="right"?b.left-a.left:dir==="left"?a.right-b.right:dir==="down"?b.top-a.top:a.bottom-b.bottom;if(gap<-Math.min(hz?a.width:a.height,hz?b.width:b.height)*.4||adv<4)continue;
   const side=hz?Math.max(0,b.top-a.bottom,a.top-b.bottom):Math.max(0,b.left-a.right,a.left-b.right);
   if(hz&&side>0)continue; /* destra e sinistra restano sulla stessa riga */
   if(!hz&&(b.right<0||b.left>innerWidth))continue; /* su e giù non finiscono su schede fuori dallo schermo */
   const ctr=hz?Math.abs((b.top+b.bottom)-(a.top+a.bottom))/2:Math.abs(b.left-a.left)/2;C.push([Math.max(0,gap)+side*2+ctr*.3,el])}
  C.sort((x,y)=>x[0]-y[0]);for(const[,el]of C.slice(0,12))if(vis(el)&&to(el))return true;
  if(dir==="left"&&!inRail&&!modal()&&!isFull()){home=cur;return to(rail.querySelector("[aria-current]")||rail.querySelector("button"))}return false}
 let home=null;function back2(){if(home&&home.isConnected&&shown(home)&&to(home))return true;return first()}
 /* gli elenchi si aggiornano da soli: se il pulsante scelto sparisce, il cursore torna dov'era */
 const over=()=>R.classList.toggle("tvover",film()||nativeFS());["fullscreenchange","webkitfullscreenchange"].forEach(x=>document.addEventListener(x,over));new MutationObserver(over).observe($("odm"),{attributes:true,attributeFilter:["class"]});
 setInterval(()=>{const a=document.activeElement;if(document.hidden||(a&&a!==document.body&&a.isConnected&&shown(a))){if(a&&a!==document.body&&a!==last){last=a;lastSig=sig(a);lastBox=a.getBoundingClientRect()}return}if(!lastSig||isFull())return;
  const m=modal();if(!m&&lastBox){const e=els().find(x=>sig(x)===lastSig);if(e){e.focus({preventScroll:true});last=e;return}}first()},500);
 addEventListener("hashchange",()=>{lastSig="";let n=0;const t=setInterval(()=>{railPaint();n++;const a=document.activeElement;if(a&&a.matches&&a.matches("input")||n>16){clearInterval(t);return}if(n>1&&first()&&!rail.contains(document.activeElement))clearInterval(t)},250)});

 function goBack(){const h=$("tvhelp");if(h){h.remove();first();return true}
  const m=modal();if(nativeFS()||isFull()){exitFS();setTimeout(first,400);return true}
  if(m){if(m.id==="odm"){$("odx").click()}else if(m.tagName==="DIALOG")m.close();else{const x=[...m.querySelectorAll("button")].find(b=>/chiudi|annulla/i.test((b.getAttribute("aria-label")||"")+" "+b.textContent)||b.textContent.trim()==="✕");if(x)x.click();else m.classList.remove("on")}setTimeout(first,350);return true}
  if(pdOpen){const k=pdOpen;pdToggle(k);const b=pdeck.querySelector(`[data-dk="${k}"]`);if(b)to(b);return true}
  if(curPage==="ondemand"&&$("odq").value){$("odqx").click();$("odq").blur();setTimeout(first,200);return true}
  if(curPage!=="home"){location.hash="#home";return true}return false}
 function help(){if($("tvhelp"))return;const au=get("jh_tvauto")!=="0",d=document.createElement("div");d.id="tvhelp";d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-label","Come si usa il telecomando");
  d.innerHTML=`<div><h2>JH TV con il telecomando</h2><dl><div><dt>Frecce</dt><dd>Ti muovi. A sinistra trovi il menu.</dd></div><div><dt>OK</dt><dd>Apri o guardi.</dd></div><div><dt>Indietro</dt><dd>Chiudi o torni alla Home.</dd></div><div><dt>1 – 5</dt><dd>Cambi canale da qualsiasi pagina. 0 torna al precedente.</dd></div><div><dt>A schermo intero</dt><dd>Su e giù cambiano canale, OK mostra i comandi.</dd></div><div><dt>Tasti colorati</dt><dd><i class="r"></i>Diretta <i class="g"></i>Guida <i class="y"></i>La mia lista <i class="b"></i>Cerca</dd></div></dl><div class="tvhb"><button type="button" data-tvh="ok">Ho capito</button><button type="button" data-tvh="auto" aria-pressed="${au}">${au?"✓ ":""}Apri JH TV già in onda</button></div></div>`;
  document.body.append(d);put("jh_tvh","1");to(d.querySelector("button"));
  d.addEventListener("click",e=>{const b=e.target.closest("[data-tvh]");if(!b)return;if(b.dataset.tvh==="ok"){d.remove();first();return}const on=b.getAttribute("aria-pressed")!=="true";put("jh_tvauto",on?"1":"0");b.setAttribute("aria-pressed",on);b.textContent=(on?"✓ ":"")+"Apri JH TV già in onda"})}

 const DIR={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down",Left:"left",Right:"right",Up:"up",Down:"down",37:"left",38:"up",39:"right",40:"down"};
 const COL={403:"top",404:"jhtv",405:"profilo",ColorF0Red:"top",ColorF1Green:"jhtv",ColorF2Yellow:"profilo"};let rep=0;
 const live=()=>{try{return{on:isPlaying(),p:()=>player.playVideo(),s:()=>player.pauseVideo()}}catch(e){return null}};
 document.addEventListener("keydown",e=>{const k=e.key||"",c=e.keyCode,dir=DIR[k]||(k.length>1||!k?DIR[c]:""),a=document.activeElement,inp=a&&/^(INPUT|TEXTAREA)$/.test(a.tagName)&&!/checkbox|radio|button|range/.test(a.type);const eat=()=>{e.preventDefault();e.stopImmediatePropagation()};
  if(dir){if(inp&&a.value&&(dir==="left"&&a.selectionStart>0||dir==="right"&&a.selectionStart<a.value.length))return;eat();const n=Date.now();if(e.repeat&&n-rep<110)return;rep=n;
   if(isFull()){if(dir==="up"||dir==="down"){zapStep(dir==="up"?1:-1);return}showUI();fsWake();move(dir);return}
   move(dir);return}
  if(k==="Enter"||c===13||c===29443){if(isFull()&&(!a||!tv.contains(a)||a===tv)){eat();fsWake();fsOsd(true);showUI();first();return}
   if(inp){setTimeout(()=>{a.blur();const r=document.querySelector("#odlist .odc,#odQuick button");if(curPage==="ondemand"&&r)to(r)},150);return}
   if(a&&a!==document.body&&a.tagName!=="SELECT"){eat();if(a.tagName==="SUMMARY"){a.parentNode.open=!a.parentNode.open;return}const was=modal();if(curPage==="top"&&playing&&a.matches(".chmain[aria-current=true]")){fsb.click();return} /* OK sul canale già in onda: schermo intero */
    a.click();setTimeout(()=>{const m=modal();if(m&&m!==was&&!m.contains(document.activeElement)||m&&m!==was&&m.id==="odm")first()},m0)}else if(!a||a===document.body){eat();first()}return}
  if(["Back","GoBack","BrowserBack","XF86Back","Escape"].includes(k)||c===10009||c===461||c===27||(c===8&&!inp)){if(inp){eat();a.blur();first();return}if(goBack())eat();return}
  const col=COL[k]||COL[c];if(col){eat();go(col);return}
  if(k==="Info"||c===457){eat();if(curPage==="top"&&!isFull())pdToggle("info",true);else if(isFull())fsOsd(true);else help();return}
  const om=$("odm").classList.contains("on");const od=q=>{const b=document.querySelector("#odm "+q);if(b)b.click()};
  if(["MediaPlayPause","MediaPlay","MediaPause","MediaStop"].includes(k)||[10252,415,19,413].includes(c)){eat();if(om)od("#odpp");else{const l=live();if(!l){if(!playing)start();return}try{const want=k==="MediaPlay"||c===415?true:k==="MediaPause"||k==="MediaStop"||c===19||c===413?false:!l.on;want?l.p():l.s()}catch(x){}}return}
  if(om&&(k==="MediaFastForward"||c===417||k==="MediaRewind"||c===412)){eat();od(k==="MediaRewind"||c===412?'[data-odsk="-10"]':'[data-odsk="10"]')}},true);
 const m0=450;
 railPaint();
 /* Entrata automatica: nessun tutorial a bloccare la diretta; Telecomando resta nel menu. */
 setTimeout(()=>{if(R.getAttribute("data-jh-tv")==="manual"&&!R.hasAttribute("data-jh-tv-start")&&get("jh_tvh")!=="1")help();else first()},1600)
})();

/* ===== Guida TV v2: In onda adesso, Stasera in TV, I miei promemoria, vista Elenco/Griglia ===== */
let GV="";try{GV=localStorage.getItem("jh_gview")||""}catch(e){}
if(innerWidth<=760)GV="list";/* sul telefono solo l'elenco: la griglia non ci sta */else if(GV!=="list"&&GV!=="grid")GV=innerWidth>=1051?"grid":"list";
function gvSet(v){GV=v;try{localStorage.setItem("jh_gview",v)}catch(e){}const sec=document.getElementById("jhtv");sec.dataset.gv=v;document.querySelectorAll("#gview [data-gv]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.gv===v)))}
function gOn(ch){try{const L=epgList(ch,0);if(!L.length)return null;const E=epgEnds(L);const n=new Date(),m=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;
 let j=L.findIndex((q,k)=>q[5]<=m&&E[k]>m&&!isSpot(q));let soon=false;if(j<0){j=L.findIndex(q=>q[5]>m&&!isSpot(q));if(j<0)return null;soon=true}
 const q=L[j];const pct=soon?0:Math.min(100,Math.max(0,(m-q[5])/(E[j]-q[5])*100));let nx=L.slice(j+1).find(p=>!isSpot(p)&&p[1]);if(!nx)try{nx=epgList(ch,1).find(p=>!isSpot(p)&&p[1]&&p[5]>=0)}catch(e){}if(nx&&tgIs(q)&&nx[1]===q[1])nx=null;/* dopo mezzanotte: il primo di domani */return{ch,j,q,soon,pct,nx,end:E[j],left:soon?Math.round(q[5]-m):Math.max(1,Math.round(E[j]-m))}}catch(e){return null}}
function gTitle(p){return String(p[1]).replace(/^🎄\s*/,"")}
function gNow(){const box=document.getElementById("gnow");if(!box)return;const ord=[CH].concat(CHORD.filter(c=>c!==CH));
 box.innerHTML=ord.map(ch=>{const o=gOn(ch);if(!o)return"";const q=o.q;const cls=chCls(ch).trim();
  return`<div class="gn ${cls}${o.soon?" soon":""}" role="listitem"><button type="button" class="gnb" data-gnd="${ch}" data-gnj="${o.j}">${q[3]?`<img alt="" loading="lazy" src="https://i.ytimg.com/vi/${esc(q[3])}/mqdefault.jpg" onerror="this.remove()">`:""}<span class="gnc"><em>${CHNUM[ch]}</em>${esc(CHS[ch].name)}</span>${o.soon?"":`<span class="gnl"><i></i>IN ONDA</span>`}<span class="gnt"><small>${o.soon?"Tra "+(o.left<60?o.left+" min":Math.floor(o.left/60)+" h "+String(o.left%60).padStart(2,"0")+" min")+" · "+hhmm(Math.floor(((q[5]%1440)+1440)%1440)):tgSempre(q)?"Sempre in onda":"Fino alle "+hhmm(Math.floor(((o.end%1440)+1440)%1440))+" · "+(o.left>90?fmtDur(o.left*60):o.left+" min")}</small><b>${esc(gTitle(q))}</b>${o.nx?`<small class="gnx">Poi ${hhmm(Math.floor(((o.nx[5]%1440)+1440)%1440))} · ${esc(gTitle(o.nx))}</small>`:""}</span>${o.soon?"":`<i class="gnp"><u style="width:${o.pct.toFixed(1)}%"></u></i>`}</button>${o.soon?"":`<button type="button" class="gnw" data-gnw="${ch}" aria-label="Guarda ${esc(CHS[ch].name)}">${oaSvg("play")}</button>`}</div>`}).join("")}
function gPrime(){const box=document.getElementById("gprime");if(!box)return;const d0=new Date();d0.setDate(d0.getDate()+selDay);d0.setHours(12,0,0,0);const base=new Date(d0);base.setHours(0,0,0,0);const now=Date.now();const R=[];
 CHORD.forEach(ch=>{let L=[];try{L=epgList(ch,selDay)}catch(e){}const E=epgEnds(L);
  let best=-1;L.forEach((p,j)=>{if(isSpot(p)||p[5]<1170||p[5]>1380||!p[3]||tgOffset(p)>0)return;const f=tgFilm(L,p);if(f.sec<3000||base.getTime()+Math.max(E[j],f.end)*60000<now)return;if(best<0||Math.abs(p[5]-1230)<Math.abs(L[best][5]-1230))best=j});
  if(best>=0)R.push({ch,j:best,p:L[best],at:base.getTime()+L[best][5]*60000})});
 if(!R.length){box.hidden=true;return}R.sort((a,b)=>a.at-b.at);
 const lab=selDay===0?"Stasera in TV":selDay===1?"Domani sera in TV":"In prima serata · "+GGL[d0.getDay()];
 box.hidden=false;box.innerHTML=`<div class="gsh"><h3>${lab}</h3></div><div class="gpr">${R.map(r=>{const p=r.p,ron=remHas(p[3]||p[1],r.at),fut=r.at>now;
  return`<div class="gpc ${chCls(r.ch).trim()}"><button type="button" class="gpb" data-gpd="${r.ch}" data-gpj="${r.j}">${p[3]?`<img alt="" loading="lazy" src="https://i.ytimg.com/vi/${esc(p[3])}/mqdefault.jpg" onerror="this.remove()">`:""}<span class="gpt"><small>${hhmm(((p[5]%1440)+1440)%1440)} · ${CHNUM[r.ch]} ${esc(CHS[r.ch].name)}</small><b>${esc(gTitle(p))}</b></span></button>${fut?`<button type="button" class="gpbell${ron?" on":""}" data-gprem="${r.ch}|${r.j}|${r.at}" aria-pressed="${ron}" aria-label="${ron?"Togli promemoria":"Ricordamelo"}: ${esc(gTitle(p))}">${oaSvg(ron?"bellon":"bell")}</button>`:""}</div>`}).join("")}</div>`}
function gMine(){const box=document.getElementById("gmine");if(!box)return;const now=Date.now();const L=remList().filter(r=>r.at>now-600000).sort((a,b)=>a.at-b.at);if(!L.length){box.hidden=true;box.innerHTML="";return}
 const lab=at=>{const d=new Date(at),t=new Date();const k=Math.round((new Date(d).setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/864e5);return(k===0?"Oggi":k===1?"Domani":GGL[d.getDay()]+" "+d.getDate())+" · "+hhmm(d.getHours()*60+d.getMinutes())};
 box.hidden=false;box.innerHTML=`<div class="gsh"><h3>I miei promemoria</h3><span>${L.length} ${L.length===1?"programma":"programmi"} · ti avviso 5 minuti prima</span><button type="button" class="gfb gics" data-gics="1">Aggiungi al calendario</button></div><div class="gmr">${L.map(r=>`<div class="gm"><span class="gmt"><small>${lab(r.at)}${r.ch&&CHS[r.ch]?" · "+esc(CHS[r.ch].name):""}</small><b>${esc(gTitle([0,r.t||"Programma"]))}</b></span><button type="button" data-gmx="${esc(r.vid)}|${r.at}" aria-label="Togli promemoria: ${esc(r.t||"")}">✕</button></div>`).join("")}</div>`}
/* ===== La tua serata: due o tre programmi in fila, senza sovrapposizioni, con promemoria e cambio canale automatico ===== */
let SE=null;
const seAlle=t=>{const d=new Date(t);return hhmm(d.getHours()*60+d.getMinutes())};
/* candidati della sera: film e programmi da 40 minuti in su, niente notizie né titoli per adulti; un film interrotto dal TG finisce quando finisce l'ultima ripresa */
function sePool(){const g=epgDay(SE.dd).setHours(0,0,0,0),now=Date.now();const T=esIndex().filter(r=>r.at>now+6e4&&r.at>=g+17.5*36e5&&r.at<g+30*36e5&&r.p[3]&&!tgIs(r.p)&&!vmOf(r.p[3]));
 return T.filter(r=>r.at<g+26*36e5&&!(tgOffset(r.p)>0)).map(r=>({...r,atE:T.filter(x=>x.ch===r.ch&&x.p[3]===r.p[3]&&tgOffset(x.p)>0&&x.at>r.at&&x.at<r.at+5*36e5).reduce((e,x)=>Math.max(e,x.atE),r.atE)})).filter(r=>r.atE-r.at>=24e5)}
function seScelte(i){const g=epgDay(SE.dd).setHours(0,0,0,0),P=sePool().filter(r=>!SE.gen||catsOf(r.p).includes(SE.gen)),prima=SE.L[i-1],da=prima?prima.atE:g+SE.h*36e5,L=SE.L.slice(0,i).map(r=>r.p[3]);
 return P.filter(r=>!L.includes(r.p[3])&&(prima?r.at>=da-6e4&&r.at<=da+45*6e4:r.at>=da-15*6e4&&r.at<=da+75*6e4)).map(r=>({...r,seg:r.atE>g+25*36e5||P.some(n=>n.p[3]!==r.p[3]&&n.at>=r.atE-6e4&&n.at<=r.atE+45*6e4)})).sort((a,b)=>b.seg-a.seg||Math.abs(a.at-da)-Math.abs(b.at-da)||CHORD.indexOf(a.ch)-CHORD.indexOf(b.ch))}
function seFai(i=0){SE.L.length=i;const g=epgDay(SE.dd).setHours(0,0,0,0);for(let k=i;k<3;k++){const p=SE.L[k-1];if(p&&p.atE>g+25*36e5)break;const S=seScelte(k);if(!S.length)break;SE.L.push(S[(SE.k[k]||0)%S.length])}}
const seOre=()=>{const n=new Date(),m=n.getHours()+n.getMinutes()/60;return[18,19,20,21,22].filter(x=>SE.dd>0||x>m-.25)};
function seOpen(dd=selDay){SE={dd,h:20.5,gen:"",k:[],L:[],auto:true};if(!dd&&!seOre().length)SE.dd=1;const O=seOre();SE.h=O.includes(20)?20:O[O.length-1];
 let d=document.getElementById("seD");if(!d){d=document.createElement("dialog");d.id="seD";d.className="seD";d.setAttribute("aria-labelledby","seH");document.body.append(d);d.addEventListener("click",seClick);d.addEventListener("close",()=>{if(curPage==="profilo")renderProfile()})}
 seFai();seDraw();d.showModal();seDraw()}
function seDraw(){const d=document.getElementById("seD"),L=SE.L,G={};sePool().forEach(r=>catsOf(r.p).forEach(c=>{G[c]=(G[c]||0)+1}));const gen=Object.keys(G).filter(c=>G[c]>=2||c===SE.gen).sort((a,b)=>G[b]-G[a]).slice(0,7),gg=SE.dd===0?"Stasera":SE.dd===1?"Domani sera":DAYS[epgDay(SE.dd).getDay()]+" sera",salvata=L.length&&L.every(r=>remHas(r.p[3],r.at)),a=document.activeElement,fo=a&&d.contains(a)&&a.dataset.se?`[data-se="${a.dataset.se}"][data-v="${a.dataset.v||""}"]`:"";
 d.innerHTML=`<div class="seW"><header><h3 id="seH" tabindex="-1" autofocus>La tua serata</h3><button type="button" class="seX" data-se="x" data-v="" aria-label="Chiudi">✕</button></header>
 <div class="seC" role="group" aria-label="Quando">${[0,1].map(x=>`<button type="button" data-se="dd" data-v="${x}" aria-pressed="${SE.dd===x}">${x?"Domani":"Oggi"}</button>`).join("")}<i></i>${seOre().map(x=>`<button type="button" data-se="h" data-v="${x}" aria-pressed="${SE.h===x}">dalle ${x}</button>`).join("")}</div>
 <div class="seC" role="group" aria-label="Genere"><button type="button" data-se="g" data-v="" aria-pressed="${!SE.gen}">Di tutto</button>${gen.map(c=>`<button type="button" data-se="g" data-v="${esc(c)}" aria-pressed="${SE.gen===c}">${esc(c)}</button>`).join("")}</div>
 ${L.length?`<p class="seS" role="status">${esc(gg)} dalle ${seAlle(L[0].at)} alle ${seAlle(L[L.length-1].atE)}</p><ol class="seL">${L.map((r,i)=>`<li class="${chCls(r.ch).trim()}"><time>${seAlle(r.at)}</time><img alt="" src="https://i.ytimg.com/vi/${esc(r.p[3])}/mqdefault.jpg" onerror="this.style.visibility='hidden'"><div><b>${esc(gTitle(r.p))}</b><small>${CHNUM[r.ch]} ${esc(CHS[r.ch].name)} · ${esc(fmtDur((r.atE-r.at)/1000))}</small></div>${seScelte(i).length>1?`<button type="button" data-se="k" data-v="${i}" aria-label="Cambia ${esc(gTitle(r.p))}">Cambia</button>`:""}</li>`).join("")}</ol>
 <button type="button" class="seA" role="switch" data-se="auto" data-v="" aria-checked="${SE.auto}"><span>Cambia canale da solo<small>Se stai guardando la diretta, con 10 secondi per restare</small></span><i aria-hidden="true"></i></button>
 <div class="seB"><button type="button" class="main" data-se="ok" data-v=""${salvata?" disabled":""}>${salvata?"Serata salvata":"Salva la serata"}</button><button type="button" data-se="share" data-v="">Condividi</button><a href="./social.html?testo=${encodeURIComponent(seTesto()+"\n\n#staserasujhtv")}">Dillo su JH Social</a></div>${salvata&&SE.msg?`<p class="seN" role="status">${SE.msg}</p>`:""}`
 :`<p class="seS" role="status">Non trovo una serata con queste scelte. Prova un altro orario o «Di tutto».</p>`}</div>`;
 if(fo){const e=d.querySelector(fo);if(e)e.focus({preventScroll:true})}
 d.querySelectorAll('.seC [aria-pressed="true"]').forEach(b=>{const c=b.parentElement;if(b.offsetLeft+b.offsetWidth>c.clientWidth)c.scrollLeft=b.offsetLeft-c.clientWidth/2})}
const seTesto=()=>(SE.dd===0?"La mia serata su JH TV":SE.dd===1?"La mia serata di domani su JH TV":"La mia serata su JH TV")+"\n"+SE.L.map(r=>seAlle(r.at)+" "+gTitle(r.p)+" ("+CHS[r.ch].name+")").join("\n");
function seClick(e){const d=e.currentTarget,b=e.target.closest("[data-se]");if(e.target===d){d.close();return}if(!b)return;const k=b.dataset.se,v=b.dataset.v;
 if(k==="x"){d.close();return}
 if(k==="share"){const t=seTesto()+"\nhttps://jhtv.eu/#jhtv";if(navigator.share)navigator.share({title:"La mia serata su JH TV",text:t}).catch(()=>{});else navigator.clipboard.writeText(t).then(()=>toast("Copiato: incollalo dove vuoi")).catch(()=>{});return}
 if(k==="ok"){const R=remList();SE.L.forEach(r=>{const x=R.find(y=>y.vid===r.p[3]&&y.at===r.at);if(x)x.auto=SE.auto;else R.push({vid:r.p[3],at:r.at,t:r.p[1],ch:r.ch,auto:SE.auto})});remSave(R);
  const push=SE.L.map(r=>remPush(R.find(y=>y.vid===r.p[3]&&y.at===r.at))).some(Boolean);if(!push)try{if("Notification"in window&&Notification.permission==="default")Notification.requestPermission()}catch(x){}
  SE.msg=push?"Ti avvisiamo 5 minuti prima di ogni programma.":"Ti avviso 5 minuti prima, se JH TV è aperta nel browser.";try{hxSync()}catch(x){}renderPal();seDraw();return}
 if(k==="auto")SE.auto=!SE.auto;
 else if(k==="k"){const i=+v;SE.k[i]=(SE.k[i]||0)+1;SE.k.length=i+1;seFai(i)}
 else{if(k==="dd"){SE.dd=+v;const O=seOre();if(!O.length)SE.dd=1;if(!seOre().includes(SE.h))SE.h=seOre()[0]}else if(k==="h")SE.h=+v;else SE.gen=v;SE.k=[];seFai()}
 seDraw()}
function gExtras(){try{gNow()}catch(e){}try{gPrime()}catch(e){}try{gMine()}catch(e){}
 try{const n=new Date();document.getElementById("gclk").textContent=hhmm(n.getHours()*60+n.getMinutes());document.getElementById("gjump").hidden=selDay!==0;
  const sub=document.getElementById("gsub");["gnow","gnowh"].forEach(k=>{document.getElementById(k).hidden=selDay!==0});if(sub)sub.textContent=selDay===0?"Cosa c'è oggi sui "+CHORD.length+" canali di JH TV.":"Palinsesto di "+(selDay===1?"domani":GGL[new Date(Date.now()+selDay*864e5).getDay()].toLowerCase())+": gli orari possono variare."}catch(e){}}
const _rpG=renderPal;renderPal=function(){_rpG.apply(this,arguments);gExtras()};
(()=>{const sec=document.getElementById("jhtv");
 sec.addEventListener("click",e=>{
  if(e.target.closest("[data-serata]")){seOpen(Math.min(selDay,1));return}
  const gv=e.target.closest("#gview [data-gv]");if(gv){gvSet(gv.dataset.gv);return}
  const d=e.target.closest("[data-gnd]");if(d){epgDetail(d.dataset.gnd,0,+d.dataset.gnj);return}
  const w=e.target.closest("[data-gnw]");if(w){phGoLive(w.dataset.gnw);return}
  const pd=e.target.closest("[data-gpd]");if(pd){epgDetail(pd.dataset.gpd,selDay,+pd.dataset.gpj);return}
  const pr=e.target.closest("[data-gprem]");if(pr){const[ch,j,at]=pr.dataset.gprem.split("|");let L=[];try{L=epgList(ch,selDay)}catch(err){}const p=L[+j];if(!p)return;const on=remToggle({vid:p[3]||p[1],at:+at,t:p[1],ch});pr.classList.toggle("on",on);pr.setAttribute("aria-pressed",on);try{hxSync()}catch(err){}renderPal();return}
  if(e.target.closest("[data-gics]")){const L=remList().filter(r=>r.at>Date.now());icsSave(icsFile(L.map(r=>{const it=odFind(r.vid)||(LIB||[]).find(x=>x.vid===r.vid)||{};return icsEvent([0,r.t||"Programma",it.sub||"",r.vid,"",0,it.dur||0],r.at,CHS[r.ch]?r.ch:"jhtv")})),"I miei programmi su JH TV");return}
  const mx=e.target.closest("[data-gmx]");if(mx){const[v,at]=mx.dataset.gmx.split("|");remSave(remList().filter(r=>!(String(r.vid)===v&&String(r.at)===at)));toast("Promemoria tolto");try{hxSync()}catch(err){}renderPal();return}
  if(e.target.closest("#gjump")){if(GV==="grid"){document.getElementById("egoto").click();return}const on=document.querySelector("#sl li.on")||[...document.querySelectorAll("#sl li[data-j]:not(.past)")][0];if(on){on.scrollIntoView({behavior:"smooth",block:"center"});on.classList.add("flash");setTimeout(()=>on.classList.remove("flash"),1700)}}
 });
 gvSet(GV);gExtras();setInterval(()=>{if(curPage==="jhtv"||!curPage)gExtras()},30000)})();
// ---- js/main/14-avvisi.js ----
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
// ---- js/main/15-il-tuo-anno.js ----
/* ===== Il tuo anno su JH TV (27/12/2026): dal 15 dicembre al 15 gennaio, in Profilo. I numeri vengono dalla cronologia On Demand di questa persona e non escono dal dispositivo. ===== */
function annoFin(){const d=new Date(),g=d.getDate(),y=d.getFullYear();return d.getMonth()===11&&g>=15?y:d.getMonth()===0&&g<=15?y-1:0}
function annoDati(y){const p=odProg(),g={},q=[0,0,0,0];let sec=0,n=0,done=0,lungo=null;
 for(const v in p){const x=p[v];if(!x||!(x.t>30)||new Date(x.at||0).getFullYear()!==y)continue;const it=odFind(v),s=Math.min(x.t,x.d||x.t),h=new Date(x.at).getHours();n++;sec+=s;q[h<5?3:h<12?0:h<18?1:2]++;
  if(pfDone(x)){done++;if(it&&(!lungo||it.dur>lungo.dur))lungo=it}const c=it&&(it.cats||[])[0];if(c)g[c]=(g[c]||0)+s}
 const gen=Object.entries(g).sort((a,b)=>b[1]-a[1]).slice(0,3),k=q.indexOf(Math.max(...q));
 return{y,n,sec,done,lungo,gen,quando:["di mattina","di pomeriggio","di sera","di notte"][k],tipo:["Chi comincia presto","Sul divano dal pomeriggio","Presenza fissa in prima serata","Ultima luce accesa del palazzo"][k]}}
const annoOre=s=>s<3600?Math.max(1,Math.round(s/60))+" min":Math.floor(s/3600)+" h"+(Math.round(s%3600/60)?" "+Math.round(s%3600/60)+" min":"");
const annoTesto=A=>"Il mio "+A.y+" su JH TV: "+annoOre(A.sec)+" guardate"+(A.gen[0]?", soprattutto "+A.gen[0][0]:"")+". "+A.tipo+".";
function annoHtml(){const A=annoDati(annoFin()),m=3-A.n;
 if(m>0)return`<div class="pfempty2"><img class="buddy pfbud" src="img/buddy/curioso.webp" width="200" height="240" alt=""><b>Il tuo ${A.y} è quasi pronto</b><p>Guarda ${A.n?"ancora ":""}${m===1?"un video":m+" video"} On Demand: qui trovi quante ore hai visto, il tuo genere e un'immagine da condividere.</p><div><a class="pfb pri" href="#ondemand">Scegli cosa guardare</a></div></div>`;
 return`<section class="anno"><div class="annot"><h3>${esc(A.tipo)}</h3><p>Nel ${A.y} hai guardato <b>${annoOre(A.sec)}</b> di JH TV On Demand${A.done?" e sei arrivato alla fine di <b>"+(A.done===1?"un video":A.done+" video")+"</b>":""}.</p>
 <p>Di solito ${A.quando}${A.gen[0]?`, e il tuo genere è <b>${esc(A.gen[0][0])}</b>`:""}.</p>${A.lungo?`<p>Il più lungo finito: <button type="button" class="pflink" data-pa="play" data-v="${esc(A.lungo.vid)}">${esc(phT(A.lungo.title))}</button></p>`:""}
 <div class="pfbt"><button type="button" class="pfb pri" data-pf="annosh"><svg aria-hidden="true"><use href="#i-share"/></svg>Condividi l'immagine</button><a class="pfb" href="./social.html?testo=${encodeURIComponent(annoTesto(A)+"\n\n#ilmio"+A.y)}">Dillo su JH Social</a></div>
 <small>Conta i video della tua cronologia, compresi quelli segnati come già visti. La diretta non è inclusa.</small></div>
 <canvas id="annoC" width="1080" height="1350" role="img" aria-label="${esc(annoTesto(A))}"></canvas></section>`}
async function annoDisegna(){const c=document.getElementById("annoC");if(!c)return;const A=annoDati(annoFin()),x=c.getContext("2d"),lg=new Image();lg.src="logo-bug.png";
 await Promise.all([lg.decode().catch(()=>{}),document.fonts.load("800 90px Sora").catch(()=>{}),document.fonts.load("600 40px Inter").catch(()=>{})]);
 const f=(p,s,t,X,Y,col,max)=>{x.fillStyle=col;do{x.font=p+" "+s+"px "+(p>700?"Sora, Inter":"Inter")+", sans-serif";s-=2}while(x.measureText(t).width>(max||920)&&s>24);x.fillText(t,X,Y)};
 x.fillStyle="#ff6600";x.fillRect(0,0,1080,1350);x.fillStyle="#0b0b0b";x.fillRect(0,0,1080,250);if(lg.naturalWidth)x.drawImage(lg,70,60,130,130);
 f(800,54,"Il mio "+A.y+" su JH TV",236,146,"#fff",780);f(800,210,annoOre(A.sec),66,500,"#0b0b0b",948);f(600,46,(A.done?A.done+(A.done===1?" video finito":" video finiti")+", ":"")+"quasi sempre "+A.quando,72,580,"#0b0b0b");
 const tot=A.gen.reduce((n,g)=>n+g[1],0);A.gen.forEach(([g,s],i)=>{const Y=690+i*118;x.fillStyle="rgba(11,11,11,.16)";x.fillRect(72,Y,936,92);x.fillStyle="#0b0b0b";const w=Math.max(14,936*s/tot);x.fillRect(72,Y,w,92);x.font="600 42px Inter, sans-serif";const t=x.measureText(g).width+60<w;f(600,42,g,t?100:72+w+24,Y+61,t?"#fff":"#0b0b0b",860)});
 f(800,68,A.tipo,72,1180,"#0b0b0b",936);f(600,40,"Guarda gratis su jhtv.eu",72,1262,"#0b0b0b")}
function annoShare(){const c=document.getElementById("annoC"),A=annoDati(annoFin());c.toBlob(async b=>{const F=new File([b],"il-mio-"+A.y+"-su-jhtv.png",{type:"image/png"}),o={files:[F],text:annoTesto(A)+" https://jhtv.eu"};
 if(navigator.canShare&&navigator.canShare(o)){try{await navigator.share(o)}catch(e){}return}
 const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=F.name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);toast("Immagine salvata: ora puoi pubblicarla dove vuoi")},"image/png")}
// ---- js/main/16-un-titolo.js ----
/* ===== Un titolo alla volta (27/12/2026): si sceglie dicendo sì o no. I sì finiscono in «La mia lista», i no restano su questo dispositivo e non tornano per due mesi.
   Con jhtv.eu/?scegli=ID,ID#ondemand un'altra persona sceglie tra i miei sì. ===== */
const UTDUR=[["","Qualsiasi durata"],["s","Meno di 30 min"],["m","30–90 min"],["l","Oltre 90 min"]];
let UT=null;
const utNo=()=>{try{const N=JSON.parse(localStorage.getItem("jh_no")||"{}")||{},t=Date.now()-60*864e5;for(const v in N)if(N[v]<t)delete N[v];return N}catch(e){return{}}};
const utNoSave=N=>{try{localStorage.setItem("jh_no",JSON.stringify(N))}catch(e){}};
let utDa=(()=>{try{return[...new Set((new URLSearchParams(location.search).get("scegli")||"").split(",").filter(x=>/^[\w-]{11}$/.test(x)))].slice(0,20)}catch(e){return[]}})();
/* prima i titoli vicini ai suoi gusti, poi gli altri in un ordine che cambia ogni giorno */
function utMazzo(){if(UT.da)return UT.da.map(odFind).filter(Boolean);const N=utNo(),p=odProg(),my=myList(),g=dnum(new Date()),all=phOD().filter(it=>it.tipo!=="adulti"&&it.dur>=300&&!serKey(it)&&!N[it.vid]&&!p[it.vid]&&!my.includes(it.vid)),
 P=new Map();phForYou(all).slice(0,8).forEach((it,i)=>P.set(it.vid,i));const m=it=>it.dur/60;
 return all.filter(it=>(!UT.dur||(UT.dur==="s"?m(it)<30:UT.dur==="m"?m(it)>=30&&m(it)<=90:m(it)>90))&&(!UT.gen||(it.cats||[]).includes(UT.gen))).sort((a,b)=>(P.has(b.vid)-P.has(a.vid))||(P.has(a.vid)?P.get(a.vid)-P.get(b.vid):h32(a.vid+g)-h32(b.vid+g)))}
function utOpen(o){UT=Object.assign({i:0,si:[],passi:[],dur:"",gen:"",da:null,fine:false},o);UT.L=utMazzo();
 let d=document.getElementById("utD");if(!d){d=document.createElement("dialog");d.id="utD";d.className="utD";d.setAttribute("aria-labelledby","utH");document.body.append(d);d.addEventListener("click",utClick);utGesti(d);
  d.addEventListener("close",()=>{utDa=[];try{const u=new URL(location.href);if(u.searchParams.has("scegli")){u.searchParams.delete("scegli");history.replaceState(null,"",u.href)}}catch(e){}if(curPage==="ondemand")odRefresh3();else if(curPage==="home")phRows()});
  d.addEventListener("change",e=>{if(e.target.id==="utG"){UT.gen=e.target.value;UT.i=0;UT.passi=[];UT.L=utMazzo();utDraw("#utG")}});
  d.addEventListener("keydown",e=>{if(e.target.tagName==="SELECT"||!UT.carta)return;const k=e.key==="ArrowRight"?"si":e.key==="ArrowLeft"?"no":"";if(k){e.preventDefault();utVai(k)}})}
 utDraw();if(!d.open)d.showModal();const f=d.querySelector('[data-ut="si"]')||d.querySelector("h3");if(f)f.focus({preventScroll:true})}
function utDraw(foc){const d=document.getElementById("utD"),it=UT.L[UT.i],nx=UT.L[UT.i+1];UT.carta=!!it&&!UT.fine;let h="";
 if(UT.carta){const n=UT.si.length;
  h=`${UT.da?`<p class="utp">Ti hanno mandato ${UT.L.length===1?"un titolo":UT.L.length+" titoli"}: al primo sì avete deciso.</p>`:`<div class="utf"><label><span class="sr">Genere</span><select id="utG"><option value="">Tutti i generi</option>${CATS.filter(c=>c===UT.gen||phOD().some(x=>(x.cats||[]).includes(c))).map(c=>`<option${c===UT.gen?" selected":""}>${esc(c)}</option>`).join("")}</select></label><label><span class="sr">Durata</span><select data-utd>${UTDUR.map(([k,l])=>`<option value="${k}"${k===UT.dur?" selected":""}>${l}</option>`).join("")}</select></label></div>`}
  <div class="uts">${nx?`<div class="utc sotto" aria-hidden="true">${phImg(nx.vid,1)}</div>`:""}<article class="utc" id="utC">${phImg(it.vid,1)}<div aria-live="polite"><h4>${esc(phT(it.title))}</h4><p>${esc([phGen(it),phYear(it),phDur(it.dur),it.tipo==="adulti"?"VM 14":""].filter(Boolean).join(" · "))}</p>${it.plot||it.sub?`<small>${esc(it.plot||it.sub)}</small>`:""}</div></article></div>
  <div class="utb"><button type="button" class="no" data-ut="no"><svg aria-hidden="true"><use href="#i-close"/></svg>No</button><button type="button" data-ut="play"><svg aria-hidden="true"><use href="#i-play"/></svg>Guarda ora</button><button type="button" class="si" data-ut="si"><svg aria-hidden="true"><use href="#i-check"/></svg>Sì</button></div>
  <p class="utn">${UT.passi.length?'<button type="button" data-ut="ind">Torna indietro</button>':"<span>Trascina la copertina, oppure usa i pulsanti</span>"}${n?`<button type="button" data-ut="fine">${n===1?"Il tuo sì":"I tuoi "+n+" sì"}</button>`:""}</p>`}
 else{const S=UT.si.map(odFind).filter(Boolean);
  h=UT.da&&S.length?`<div class="utx"><p class="utp">Avete deciso.</p><article class="utc">${phImg(S[0].vid,1)}<div><h4>${esc(phT(S[0].title))}</h4><p>${esc([phGen(S[0]),phDur(S[0].dur)].join(" · "))}</p></div></article><div class="utb due"><button type="button" class="si" data-ut="play" data-v="${esc(S[0].vid)}"><svg aria-hidden="true"><use href="#i-play"/></svg>Guarda ora</button><button type="button" data-ut="dillo">Dillo all'altro</button></div></div>`
  :S.length?`<div class="utx"><p class="utp">${S.length===1?"Hai scelto un titolo":"Hai scelto "+S.length+" titoli"}. ${S.length===1?"È già":"Sono già"} nella tua lista.${S.length>1?" Se guardi con qualcuno, mandagli i tuoi sì: decide l'altra persona.":""}</p><ul>${S.map(x=>`<li><button type="button" data-ut="play" data-v="${esc(x.vid)}">${phImg(x.vid)}<span><b>${esc(phT(x.title))}</b><small>${esc([phGen(x),phDur(x.dur)].join(" · "))}</small></span><svg aria-hidden="true"><use href="#i-play"/></svg></button></li>`).join("")}</ul><div class="utb due">${S.length>1?'<button type="button" class="si" data-ut="manda"><svg aria-hidden="true"><use href="#i-share"/></svg>Scegliete insieme</button>':""}${it?'<button type="button" data-ut="ancora">Continua</button>':""}</div></div>`
  :`<div class="utx utv"><img class="buddy" src="img/buddy/curioso.webp" width="204" height="300" alt=""><p class="utp">${UT.da?"Nessuno di questi titoli va bene?":"Per ora non ho altri titoli con queste scelte."}</p><div class="utb due"><button type="button" class="si" data-ut="${UT.da?"liberi":"tutti"}">${UT.da?"Cercane altri":"Riparti da tutto il catalogo"}</button></div></div>`}
 d.innerHTML=`<div class="utw"><header><h3 id="utH" tabindex="-1">${UT.da?"Scegliete insieme":"Un titolo alla volta"}</h3><button type="button" class="utq" data-ut="x" aria-label="Chiudi"><svg aria-hidden="true"><use href="#i-close"/></svg></button></header>${h}</div>`;
 const s=d.querySelector("[data-utd]");if(s)s.addEventListener("change",()=>{UT.dur=s.value;UT.i=0;UT.passi=[];UT.L=utMazzo();utDraw("[data-utd]")});
 if(foc){const e=d.querySelector(foc)||d.querySelector(".utb .si")||d.querySelector("h3");if(e)e.focus({preventScroll:true})}}
/* sì o no: la copertina esce, poi arriva la prossima */
function utVai(k){const it=UT.L[UT.i],c=document.getElementById("utC");if(!it||UT.fermo||!c)return;UT.fermo=true;
 if(k==="si"){UT.si.push(it.vid);if(!UT.da){const L=myList();if(!L.includes(it.vid))mySave([it.vid].concat(L))}}else if(!UT.da){const N=utNo();N[it.vid]=Date.now();utNoSave(N)}
 UT.passi.push(k);UT.i++;if(UT.da&&k==="si")UT.fine=true;else if(k==="si"&&UT.si.length===3)UT.fine=true;
 const calma=matchMedia("(prefers-reduced-motion: reduce)").matches;c.classList.add(k==="si"?"viasi":"viano");c.style.transform="";setTimeout(()=>{UT.fermo=false;utDraw('[data-ut="'+k+'"]')},calma?0:220)}
function utIndietro(){const k=UT.passi.pop();if(!k)return;UT.i--;const v=UT.L[UT.i].vid;if(k==="si"){UT.si=UT.si.filter(x=>x!==v);if(!UT.da)mySave(myList().filter(x=>x!==v))}else{const N=utNo();delete N[v];utNoSave(N)}utDraw('[data-ut="ind"]')}
async function utManda(testo,url){if(navigator.share){try{await navigator.share({title:"JH TV",text:testo,url})}catch(e){}return}try{await navigator.clipboard.writeText(testo+"\n"+url);toast("Copiato: incollalo in un messaggio")}catch(e){}}
function utClick(e){const d=e.currentTarget;if(e.target===d){d.close();return}const b=e.target.closest("[data-ut]");if(!b)return;const k=b.dataset.ut;
 if(k==="x")d.close();else if(k==="si"||k==="no")utVai(k);else if(k==="ind")utIndietro();
 else if(k==="fine"){UT.fine=true;utDraw()}else if(k==="ancora"){UT.fine=false;utDraw('[data-ut="si"]')}
 else if(k==="tutti"){utNoSave({});utOpen({})}else if(k==="liberi")utOpen({});
 else if(k==="play"){const v=b.dataset.v||UT.L[UT.i].vid;d.close();odOpen(v)}
 else if(k==="manda")utManda("Scegliamo cosa guardare su JH TV? Ti mando "+UT.si.length+" titoli: di' sì a uno.","https://jhtv.eu/?scegli="+UT.si.join(",")+"#ondemand");
 else if(k==="dillo"){const it=odFind(UT.si[0]);utManda("Ho scelto «"+phT(it.title)+"». Lo guardiamo?","https://jhtv.eu/#guarda/"+it.vid)}}
/* dito o mouse: oltre un quarto della larghezza vale come risposta */
function utGesti(d){let x0=null,y0=0,c=null,dx=0;d.addEventListener("pointerdown",e=>{c=e.target.closest("#utC");if(!c||e.button||UT.fermo)return;x0=e.clientX;y0=e.clientY;dx=0});
 d.addEventListener("pointermove",e=>{if(x0==null)return;dx=e.clientX-x0;if(Math.abs(dx)<8)return;try{c.setPointerCapture(e.pointerId)}catch(x){}c.classList.add("tira");c.dataset.v=dx>40?"si":dx<-40?"no":"";c.style.transform=`translateX(${dx}px) rotate(${dx/28}deg)`});
 const su=()=>{if(x0==null)return;x0=null;c.classList.remove("tira");if(Math.abs(dx)>c.offsetWidth/4)utVai(dx>0?"si":"no");else{c.style.transform="";c.dataset.v=""}};d.addEventListener("pointerup",su);d.addEventListener("pointercancel",()=>{dx=0;su()});d.addEventListener("dragstart",e=>e.preventDefault())}
document.getElementById("odRand").addEventListener("click",()=>utOpen(odV==="cat"?{dur:odDurV,gen:odGenV}:{}));
if(utDa.length){const t=setInterval(()=>{if(!LIB||!LIB.length)return;clearInterval(t);if(curPage!=="ondemand")location.hash="#ondemand";setTimeout(()=>utOpen({da:utDa}),300)},300)}
// ---- js/main/17-insieme.js ----
/* ===== Guardatelo insieme: chi apre l'invito vede il film partire alla stessa ora. Niente server: il punto giusto è l'orologio (adesso − inizio) ===== */
let GI=null,giScelta=false;
const giOk=g=>!!g&&/^[\w-]{11}$/.test(g.vid)&&g.at>Date.now()-6*36e5&&g.at<Date.now()+30*864e5;
const giSalva=g=>{GI=g;try{g?localStorage.setItem("jh_ins",JSON.stringify({vid:g.vid,at:g.at})):localStorage.removeItem("jh_ins")}catch(e){}};
{const u=new URL(location.href),s=u.searchParams.get("insieme"),v=(location.hash.match(/^#guarda\/([\w-]{11})/)||[])[1];
 if(s){const g={vid:v,at:+s*1000};u.searchParams.delete("insieme");history.replaceState(null,"",u.pathname+u.search+u.hash);if(giOk(g))giSalva(g);else toast("Questo invito è scaduto: il film lo puoi vedere lo stesso")}
 else{const g=wpLS("jh_ins",null);if(giOk(g))GI=g}}
const giDi=()=>GI&&WP.vid===GI.vid;
const giQuando=at=>{const d=new Date(at),k=Math.round((new Date(at).setHours(0,0,0,0)-new Date().setHours(0,0,0,0))/864e5);return(k===0?"oggi":k===1?"domani":GGL[d.getDay()].toLowerCase()+" "+d.getDate()+" "+MM[d.getMonth()])+" alle "+hhmm(d.getHours()*60+d.getMinutes())};
const giTra=s=>s>=3600?Math.floor(s/3600)+" h "+Math.floor(s%3600/60)+" min":Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");
function giManda(){const t=document.getElementById("wt").textContent;utManda("Guardiamo «"+t+"» insieme su JH TV? Si comincia "+giQuando(GI.at)+". Apri il link: il film parte per tutti nello stesso momento.",wpUrl(GI.vid)+"?insieme="+Math.round(GI.at/1000))}
function giAvvia(at){giSalva({vid:WP.vid,at});giScelta=false;giTick();giPaint();giManda()}
function giStato(){if(!giDi())return"";const t=(Date.now()-GI.at)/1000;if(t<0)return"attesa";try{if(![1,3].includes(odPl.getPlayerState()))return"fermo";return Math.abs(t-odPl.getCurrentTime())>8?"fuori":"insieme"}catch(e){return"fermo"}}
function giPaint(){const b=document.getElementById("wins");if(!b)return;const st=giStato(),k=[WP.vid,st,giScelta].join("|");
 if(b.dataset.k!==k){b.dataset.k=k;const sera=new Date().setHours(21,0,0,0);
  b.innerHTML=st?`<p><b id="giT"></b><small>${st==="attesa"?"Il film parte da solo, per tutti nello stesso momento.":st==="insieme"?"Siete allo stesso punto. Scrivetevi nella vostra chat.":st==="fermo"?"Gli altri stanno guardando.":"Gli altri sono a un altro punto del film."}</small></p><div class="winb">${st==="fermo"||st==="fuori"?`<button type="button" class="main" data-gi="pari">${st==="fermo"?"Entra":"Torna in pari"}</button>`:""}<button type="button" data-gi="manda">Manda l'invito</button><button type="button" data-gi="via">Lascia</button></div>`
  :giScelta?`<p><b>Quando si comincia?</b><small>Scelto l'orario, mandi il link a chi vuoi.</small></p><div class="winb"><button type="button" data-gi="5">Tra 5 minuti</button>${sera-Date.now()>9e5?'<button type="button" data-gi="sera">Stasera alle 21:00</button>':""}<label>Oppure<input type="datetime-local" id="giQ" aria-label="Giorno e ora"></label><button type="button" data-gi="ora">Scegli e manda</button><button type="button" data-gi="no">Annulla</button></div>`
  :`<p><b>Guardatelo insieme, ognuno a casa sua</b><small>Mandi un link: il film parte per tutti nello stesso momento.</small></p><div class="winb"><button type="button" data-gi="apri">Invita qualcuno</button></div>`}
 const e=document.getElementById("giT");if(e){const s=(GI.at-Date.now())/1000,x=st==="attesa"?"Si comincia tra "+giTra(s)+(s>3600?", "+giQuando(GI.at):""):st==="insieme"?"State guardando insieme":st==="fermo"?"È già cominciato":(()=>{const d=Math.round(-s-odPl.getCurrentTime()),a=Math.abs(d);return"Sei "+(d>0?"indietro":"avanti")+" di "+(a<60?a+" secondi":Math.round(a/60)+" min")})();if(e.textContent!==x)e.textContent=x}}
/* prima dell'ora il film resta fermo all'inizio; all'ora giusta (o entrando dopo) va al punto degli altri; poi decide chi guarda */
function giPari(){try{odPl.seekTo(Math.max(0,(Date.now()-GI.at)/1000),true);odPl.playVideo()}catch(e){}}
function giTick(){if(!giDi()||!odPl||!odPl.getPlayerState)return;let d=0,s=-1;try{d=odPl.getDuration();s=odPl.getPlayerState()}catch(e){return}const t=(Date.now()-GI.at)/1000;
 if(d>60&&t>d){giSalva(null);giPaint();return}
 if(t<0){GI.via=0;if(s===1||s===3){try{odPl.pauseVideo();odPl.seekTo(0,true)}catch(e){}}}else if(!GI.via&&d>0){GI.via=1;giPari()}
 giPaint()}
setInterval(giTick,500);
document.getElementById("wins").addEventListener("click",e=>{const b=e.target.closest("[data-gi]");if(!b)return;const k=b.dataset.gi,torna=()=>{giPaint();const f=document.querySelector("#wins button");if(f)f.focus({preventScroll:true})};
 if(k==="apri"||k==="no"){giScelta=k==="apri";torna()}else if(k==="5")giAvvia(Date.now()+3e5);else if(k==="sera")giAvvia(new Date().setHours(21,0,0,0));
 else if(k==="ora"){const i=document.getElementById("giQ"),at=new Date(i.value).getTime();if(!(at>Date.now()&&at<Date.now()+30*864e5)){toast(at?"Scegli un orario nei prossimi 30 giorni":"Scegli giorno e ora");i.focus();return}giAvvia(at)}
 else if(k==="manda")giManda();else if(k==="pari"){GI.via=1;giPari()}else if(k==="via"){giSalva(null);torna()}});
// ---- js/main/99-interfaccia.js ----
/* Unica porta verso i moduli esterni (js/jhtv-account.js e gli altri moduli account).
   Le parti di js/main/ condividono i nomi dentro un solo blocco; da fuori si passa SOLO da qui.
   Aggiungere una funzione qui è una scelta esplicita: il resto dello script resta chiuso. */
window.jhLib=()=>LIB||[];
window.jhRefresh=()=>{try{hxSync()}catch(e){}try{renderProfile()}catch(e){}};
function setCreatorVideos(list){EXTRA_LIB=(list||[]).filter(v=>/^[\w-]{11}$/.test(v.yt||"")).map((v,i)=>{const it={id:"cr"+i,title:String(v.title||"").slice(0,120),sub:"Creator JH TV · da "+v.channel,vid:v.yt,dur:v.dur>0?v.dur:3600,f:"film",tipo:"normale",gen:(v.cats||[]).join(", "),dir:"Autorizzazione del creator",ev:false,on:true,note:"",cr:v.channel,pub:v.pub||"",plot:String(v.desc||"").slice(0,600),cast:"",yr:v.yr||"",src:"creator",owner:v.owner};it.prio=false;it.cats=catParse(it.gen,it);it.gen=it.cats.join(" · ");return it});if(LIB)loadLib()}
/* Capodanno (js/jhtv-capodanno.js): alla mezzanotte la Diretta lascia il video alla festa e poi riprende da sola, come un'interruzione di rete */
window.jhCapoTv={ferma(){if(!playing||mode==="off")return false;killPlayer();clearTimeout(gfxT);clearTimeout(promoT);GFXCUR=0;mode="capo";tv.classList.remove("yt","hasbrk");tv.innerHTML='<div class="idn"></div>';updNow();return true},
 riprendi(){if(playing&&mode==="capo"){mode="prog";prog()}},
 /* la scaletta della notte su JH TV, dal palinsesto vero: le parti dello Speciale sono un appuntamento solo; at/end in millisecondi */
 notte(t){if(!LIB)return[];const M=Date.parse("2027-01-01T00:00:00+01:00"),d0=tgRomeDate();d0.setHours(0,0,0,0);const R=[];
  for(const dd of [0,1]){const L=epgList("jhtv",dd),E=epgEnds(L),z=Date.parse(tgDateKey(new Date(d0.getFullYear(),d0.getMonth(),d0.getDate()+dd))+"T00:00:00+01:00");
   L.forEach((p,j)=>{if(isSpot(p)||!p[1]||tgIs(p)||String(p[4])==="sp2026:countdown"||z+E[j]*6e4<M-108e5)return;const f=epgFilm(L,E,j),at=z+p[5]*6e4,end=z+f.e*6e4,u=R[R.length-1],ora=at<=t&&t<end;if((!ora&&(end-at<15e5||epgRipresa(L,p)))||R.some(r=>r.at===at))return;
    if(special2026Is(p)){if(u&&u.sp){u.end=end;return}R.push({sp:true,at,end,t:"Speciale 2026",s:"In quattro parti, fino al conto alla rovescia"});return}
    R.push({at,end,t:String(p[1]).replace(/^🎄\s*/,""),s:formatIs(p)?"JH ORIGINALS":p[6]>=3600||tgOffset(p)?"Film":String(p[2]||"")})})}
  return t<M?R.filter(r=>r.end>Math.max(t,M-108e5)&&r.end<=M).slice(-2).concat({at:M,end:M+6e5,t:"Buon 2027!",s:"Fuochi e auguri a tutto schermo"},R.filter(r=>r.at>=M).slice(0,1).map(r=>({...r,s:"Il primo film del 2027"}))):R.filter(r=>r.end>t).slice(0,4)},
 calendario(){const M=Date.parse("2027-01-01T00:00:00+01:00"),S=window.jhCapoTv.notte(Date.now()).find(r=>r.sp),E=(at,t,s,min)=>icsEvent([0,t,s,"","",0,min*60],at,"jhtv");icsSave(icsFile([...(S?[E(S.at,S.t,S.s,(S.end-S.at)/6e4)]:[]),E(M,"Buon 2027","Conto alla rovescia e auguri",10)]),"Capodanno su JH TV")}};

/* Solo la finestra effettiva di La Sfida sul canale generalista. */
window.jhQuizLiveContext=()=>{try{const s=slot();if(!playing||CH!=="jhtv"||s.gap||!quizIs(s.p))return null;const e=JHQuiz.byId(String(s.p[4]).slice(5));return e&&e.id<"qz_20261230"?{id:e.id,title:e.title,date:e.date,cutoffAt:e.cutoffAt,availableAt:e.availableAt}:null}catch(e){return null}};
window.jhQuizParseAnswers=s=>JHQuiz.parseAnswers(s);
window.jhQuizArchiveContext=()=>{try{const q=WP.it?.quiz;return WP.vid===q?.id&&q.id<"qz_20261230"&&wpQuizAvailable(q)&&!document.getElementById("wpg").hidden?q:null}catch(e){return null}};

/* Interazione solo per produzioni studio esplicitamente autorizzate e realmente in onda.
   Nessun fallback al catalogo, tag Originals o titolo YouTube. Regia può leggere la
   stessa finestra senza accendere il video. */
window.jhQuizInteractiveRequired=id=>typeof id==="string"&&/^qz_\d{8}$/.test(id)&&id>="qz_20261230";
// Stable channel context, independent of every News bulletin, Talk or day.
window.jhNewsLiveContext=()=>({id:"jhnews",format:"jh-news",kind:"studio",title:"JH NEWS · Diretta 24h",channel:"news",startAt:0,endAt:4102444800000,continuous:true});
window.jhStudioLiveContext=(idle=false)=>{try{
 if(!playing&&!idle)return null;
 if(CH==="news")return window.jhNewsLiveContext();
 const s=slot();if(s.gap||CH!=="jhtv")return null;
 const mark=String(s.p[4]||""),id=mark.slice(mark.indexOf(":")+1),v=tv.querySelector("video[data-talk-id]");let e,format,kind;
 if(talkIs(s.p)){e=JHTalk.byId(id);format="jh-talk-show";kind="studio"}
 else if(CH==="jhtv"&&quizIs(s.p)&&window.jhQuizInteractiveRequired(id)){e=JHQuiz.byId(id);format="la-sfida";kind="quiz"}
 else if(formatIs(s.p)){e=fpById(id);format=e?.format;kind="studio";if(!["jh-wrestling-show","batticuore-rosanero","jh-nerdverse"].includes(format))return null}
 else return null;
 if(!e||!e.url||(!idle&&(!v||v.dataset.talkId!==id)))return null;
 const now=Date.now(),rome=tgRomeDate(new Date(now)),mid=now-now%1000-(rome.getHours()*3600+rome.getMinutes()*60+rome.getSeconds())*1000;
 const startAt=mid+Math.round(s.p[5]*60000),endAt=startAt+s.p[6]*1000;
 if(now<startAt||now>=endAt)return null;
 return{id,format,kind,title:e.title,date:e.date,channel:CH,duration:e.duration,startAt,endAt,cutoffAt:e.cutoffAt,availableAt:e.availableAt,videoTime:v?.currentTime??null};
 }catch(e){return null}};
window.jhChoiceArchiveContext=()=>{try{const e=WP.it?.quiz,v=document.getElementById("odp");if(!e||!window.jhQuizInteractiveRequired(e.id)||WP.vid!==e.id||!wpQuizAvailable(e)||!v||document.getElementById("wpg").hidden)return null;
 return{id:e.id,kind:"quiz",format:"la-sfida",title:e.title,duration:e.duration,cutoffAt:e.cutoffAt,availableAt:e.availableAt,videoTime:v.currentTime,archive:true};
 }catch(e){return null}};
}
