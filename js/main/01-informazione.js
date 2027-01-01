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
