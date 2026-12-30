/* Secondo recupero #3 e margine tecnico: gate, palinsesto e player reali in VM. */
process.env.TZ="Europe/Rome";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8"),date="2026-12-30",day=new Date(2026,11,30);
const source=read("js/jhtv-talk.js"),ctx=vm.createContext({Date,Intl,Math,Number,Array,Object,Set,console,URL,dnum:d=>Math.floor(d/864e5),window:{},AbortSignal,document:{addEventListener(){}}});
vm.runInContext(source,ctx);const gate=ctx.window.JHTalk;
const live=JSON.parse(read("media/talk/episodes.json")),actual=live.episodes.find(e=>e.id===date+"-quotidiano"),now=Date.parse(date+"T19:02:55Z");
assert(actual);assert.equal(actual.duration,1986);assert.equal(actual.premiereAt,date+"T06:30:00Z");assert.equal(actual.recoveryAt,date+"T11:33:00Z");assert.equal(actual.recoveryRetryAt,date+"T19:03:00Z");
// This regression travels to 20:02:55, before the second recovery. The
// production manifest may already record completion; never edit it in a test.
if(actual.firstTvCompletedAt!==null){
 const t=Date.parse(actual.firstTvCompletedAt),updated=Date.parse(live.updatedAt);
 assert(Number.isFinite(t)&&Number.isFinite(updated)&&t>=Date.parse(actual.recoveryRetryAt)+actual.duration*1000&&t<=updated);
 assert.equal(actual.rightsOnDemand,true);assert.equal(actual.indexApproved,true);
 assert(Number.isFinite(Date.parse(actual.approvedAt))&&Date.parse(actual.approvedAt)<=t);
 const confirmed=gate.validate(live,updated).episodes.find(e=>e.id===actual.id);assert(confirmed);
 assert(!gate.canOnDemand(confirmed,t-1));assert(gate.canOnDemand(confirmed,t));
 assert(gate.canAir(confirmed,date,1203,"jhtv"));assert(gate.canAir(confirmed,date,1385,"jhtv"));
}
const epRaw={...actual,firstTvCompletedAt:null};delete epRaw.rightsOnDemand;delete epRaw.indexApproved;delete epRaw.approvedAt;
const full={...live,updatedAt:new Date(now).toISOString(),episodes:live.episodes.filter(e=>e.date<date).concat(epRaw)};
assert.deepEqual(live.episodes.filter(e=>e.date<date),full.episodes.filter(e=>e.date<date));
assert.equal(epRaw.firstTvCompletedAt,null);
const ep=gate.validate(full,now).episodes.find(e=>e.id===epRaw.id);assert(ep);
for(const start of [450,753,1203])assert(gate.canAir(ep,date,start,"jhtv"));
for(const [start,ch] of [[1202,"jhtv"],[1204,"jhtv"],[1260,"news"],[1385,"jhtv"],[1203,"news"],[1203,"azione"]])assert(!gate.canAir(ep,date,start,ch));
assert.equal(gate.playoutPadding(ep,date,1203,"jhtv"),15);for(const [x,ch] of [[450,"jhtv"],[753,"jhtv"],[1385,"jhtv"],[1260,"news"],[1203,"news"]])assert.equal(gate.playoutPadding(ep,date,x,ch),0);
const own=(x,t)=>gate.validate({version:1,updatedAt:t,episodes:[x]},Date.parse(t)).episodes;
for(const bad of [{recoveryRetryAt:null},{recoveryRetryAt:date+"T19:03:01Z"},{recoveryRetryAt:date+"T20:03:00Z"},{recoveryAt:undefined},{premiereAt:date+"T19:03:00Z"},{id:date+"-fake"}])assert.equal(own({...epRaw,...bad},date+"T19:00:00Z").length,0);
for(const t of [date+"T12:06:07Z",date+"T19:36:05Z"])assert.equal(own({...epRaw,firstTvCompletedAt:t},t).length,0);
for(const t of [date+"T19:36:06Z",date+"T19:36:21Z",date+"T22:04:59Z"]) {
 assert(!gate.canOnDemand(ep,Date.parse(t)));
 const confirmed=own({...epRaw,firstTvCompletedAt:t},t)[0];assert(confirmed);
 assert(!gate.canOnDemand(confirmed,Date.parse(t)-1));assert(gate.canOnDemand(confirmed,Date.parse(t)));
 assert(gate.canAir(confirmed,date,1385,"jhtv"));assert.equal(gate.canAir(confirmed,date,1260,"news"),Date.parse(t)<=Date.parse(date+"T20:00:00Z"));
}
for(const legacy of gate.validate(full,now).episodes.filter(e=>e.date<date)){assert(gate.canOnDemand(legacy,now));assert.equal(gate.playoutPadding(legacy,legacy.date,1203,"jhtv"),0)}
vm.runInContext(`
const episodes={};const JHTalk={forDate:d=>episodes[d]||null,canAir:window.JHTalk.canAir,playoutPadding:window.JHTalk.playoutPadding};const CH="jhtv";
const specialName=()=>"";const isSpot=()=>false;
const buildTodayBase=(d,ch)=>Array.from({length:12},(_,i)=>["",ch+" film "+i,"",ch+"-video"+i,"",i*120,7200,0]);
const fpLinearWindow=d=>tgDateKey(d)==="2026-12-31"?{kind:"format",id:"presepe",start:1260,min:27.9,title:"Sotto la stessa stella",episode:{id:"presepe"}}:null;
`+read("js/main/01-informazione.js")+`\nthis.ep=episodes;this.build=buildToday;this.isTalk=talkIs;this.isTG=tgIs;this.base=buildTodayBase;this.quiz=e=>{JHQuiz.forDate=d=>e&&e.date===d?e:null};`,ctx);
const serialize=x=>JSON.parse(JSON.stringify(x));
const starts=(L,pred)=>serialize(L.filter(pred).map(x=>[x[5],x[6],x[8]]));
const noOverlap=L=>{for(let i=1;i<L.length;i++)assert(L[i-1][5]+L[i-1][6]/60<=L[i][5]+1e-6,L[i][1])};
ctx.ep[date]=ep;let main=ctx.build(day,"jhtv"),news=ctx.build(day,"news");
assert.deepEqual(starts(main,ctx.isTalk),[[450,1986,0],[753,1986,0],[1203,2001,0]]);
assert.deepEqual(starts(news,ctx.isTalk),[]);noOverlap(main);noOverlap(news);
let evening=main.find(x=>ctx.isTalk(x)&&x[5]===1203);assert.equal(evening[5]*60+evening[6],20*3600+36*60+21);
assert.deepEqual(starts(main,x=>ctx.isTG(x)&&[420,750,1200,1380].includes(x[5])),[[420,1800,0],[750,180,0],[1200,180,0],[1380,300,0]]);
for(const ch of ["azione","avventura","commedia","animazione"])assert.deepEqual(serialize(ctx.build(day,ch)),serialize(ctx.base(day,ch)));
for(let i=0;i<main.length;i++){if(!ctx.isTalk(main[i]))continue;const a=main.slice(0,i).reverse().find(x=>x[3]),b=main.slice(i+1).find(x=>x[3]);if(a&&b&&a[3]===b[3])assert.equal(b[8],a[8]+a[6])}
const tomorrow=ctx.build(new Date(2026,11,31),"jhtv");assert.equal(tomorrow.find(x=>x[4]==="fmt:presepe")[5],1260);noOverlap(tomorrow);
// Preserale is independent of the reserved Talk recovery.
ctx.quiz({id:"qz_20261230",date,title:"Quiz",duration:914,mediaDurationMs:913208,rightsLinear:true,premiereAt:Date.parse(date+"T18:40:00Z"),publishedAt:date+"T14:00:00Z",availableAt:Date.parse(date+"T18:55:29Z")});
main=ctx.build(day,"jhtv");const q=main.find(x=>x[4]==="quiz:qz_20261230");
assert(q);assert.equal(q[5],1180);assert.equal(q[6],929);noOverlap(main);
// Player timeline: mock HTML video, real talkPlay and editorial interval.
const src=read("js/main/06-tg-diffusione.js"),code=src.slice(src.indexOf('let TALK_CH='),src.indexOf('tv.addEventListener("click",e=>{if(e.target.closest("[data-talk-retry]")'));
function player(startOffset=0,channel="jhtv",reserved=15){
 let off=startOffset,key="talk-slot",html="",v,transition=0,labels=0,interval;const videos=[];
 const p=["","JH TALK SHOW","", "", "talk:"+ep.id,1203,1986+reserved,0,0],next=["","Film seguente"];
 const slot=()=>({p:key==="talk-slot"?p:next,key,off,mediaOff:off,rem:(1986+reserved-off)/60,next,gap:false});
 const tv={classList:{remove(){}},querySelector(){return v},contains(x){return x===v}};
 Object.defineProperty(tv,"innerHTML",{get(){return html},set(h){html=h;if(!h.includes("<video")){v=null;return}const ev={};v={duration:1985.693,currentTime:0,readyState:1,dataset:{talkId:ep.id},addEventListener(n,f){ev[n]=f},trigger(n){ev[n]?.()},play(){return Promise.resolve()}};videos.push(v)}});
 const env={playing:true,mode:"prog",CH:channel,curKey:"film",HOLD:null,window:{},tv,slot,esc:s=>s,sndBtn:()=>"",muted:true,VOL:100,killPlayer(){},clearTimeout(){},TG_TIMER:null,label(){labels++},setMute(){},talkIs:x=>String(x[4]).startsWith("talk:"),quizIs:()=>false,formatIs:()=>false,nativeOriginalIs:x=>String(x[4]).startsWith("talk:"),JHTalk:{byId:()=>ep,playoutPadding:()=>reserved},setInterval(f){interval=f},prog(){transition++;env.mode="prog";tv.innerHTML="film"}};
 const c=vm.createContext(env);vm.runInContext(code+"\nthis.playTalk=talkPlay",c);c.playTalk(slot());
 return {c,videos,get html(){return html},get transition(){return transition},set off(x){off=x},switchSlot(){key="film-slot"},tick(){interval()},retry(){c.playTalk(slot())}};
}
let m=player(0);m.off=7;m.videos[0].trigger("loadedmetadata");assert.equal(m.videos[0].currentTime,0);
m.retry();assert.equal(m.videos.length,1,"nessun riavvio del video attivo");
m.off=1986;m.videos[0].currentTime=1979.217855;m.tick();assert.equal(m.transition,0);assert.match(m.html,/<video/);
m.off=1993;m.videos[0].currentTime=1985.693;m.videos[0].ended=true;m.videos[0].trigger("ended");assert.match(m.html,/<video/,"frame finale resta visibile");assert.doesNotMatch(m.html,/temporaneamente/);
m.off=2001;m.switchSlot();m.tick();assert.equal(m.transition,1);assert.equal(m.html,"film");m.videos[0].trigger("error");assert.equal(m.html,"film");
m=player(520);m.off=522;m.videos[0].trigger("loadedmetadata");assert.equal(m.videos[0].currentTime,522);
m=player(1994);m.videos[0].trigger("loadedmetadata");assert.match(m.html,/talk-tv-padding/);m.videos[0].trigger("error");assert.match(m.html,/talk-tv-padding/);
m=player(0);m.videos[0].trigger("error");assert.match(m.html,/temporaneamente non disponibile/);
m=player(500);m.videos[0].trigger("ended");assert.match(m.html,/temporaneamente non disponibile/);
m=player(0,"news",0);m.off=7;m.videos[0].trigger("loadedmetadata");assert.equal(m.videos[0].currentTime,7);
console.log("PASS secondo recupero #3: 15s riservati, nessuna conferma fittizia, 6 canali, TG/quiz/presepe, drift e cambio slot");

