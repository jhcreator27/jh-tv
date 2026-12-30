/* Primera TV generalista: gate fail-closed, ora Italia, conferma reale distinta dall'ora teorica. */
process.env.TZ="Europe/Rome";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
let currentManifest=null;
class FakeDate extends Date {static now(){return Date.parse("2026-12-30T12:00:00Z")}}
const ctx=vm.createContext({Date:FakeDate,Intl,Math,Number,Array,Object,Set,console,URL,dnum:d=>Math.floor(d/864e5),window:{},AbortSignal,fetch:async()=>({ok:true,json:async()=>currentManifest}),document:{dispatchEvent(){},addEventListener(){},getElementById:()=>null},CustomEvent:class{}});
vm.runInContext(read("js/jhtv-talk.js"),ctx);
const gate=ctx.window.JHTalk;const date="2026-12-30",day=new Date(2026,11,30),pub=date+"T00:00:00Z",prem=date+"T06:30:00Z",end=date+"T07:03:06Z",confirmed=date+"T07:04:00Z",later=date+"T11:34:00Z";
const ep={id:date+"-quotidiano",date,title:"Palermo",duration:1986,status:"published",url:"./media/talk/"+date+"-quotidiano.mp4",publishedAt:pub,verifiedAt:pub,premiereAt:prem,firstTvCompletedAt:null,sources:[{title:"Comune",url:"https://www.comune.palermo.it/"}],chapters:[{t:0,title:"Apertura"}]};
const manifest=(x,updatedAt=pub)=>({version:1,updatedAt,episodes:[x]});
const valid=(x,at=pub,now=at)=>gate.validate(manifest(x,at),typeof now==="number"?now:Date.parse(now)).episodes;
const old=JSON.parse(read("media/talk/episodes.json"));
const legacy=gate.validate({...old,updatedAt:"2026-12-30T00:30:00Z",episodes:old.episodes.filter(e=>e.date<date)},Date.parse("2026-12-30T00:30:00Z")).episodes;
assert.equal(legacy.length,2);
for(const e of legacy){assert(gate.canOnDemand(e,Date.parse("2026-12-30T00:30:00Z")));assert.equal(Object.hasOwn(e,"premiereAt"),false);assert.equal(gate.canAir(e,e.date,1260,"news"),true)}
const before=valid(ep)[0];assert(before);assert.equal(before.firstTvCompletedAt,null);assert.equal(before.premiereAt,date+"T06:30:00.000Z");
assert(gate.canAir(before,date,450,"jhtv"));
for(const [start,ch] of [[753,"jhtv"],[1203,"jhtv"],[1260,"news"],[1385,"jhtv"]])assert.equal(gate.canAir(before,date,start,ch),false);
assert.equal(gate.canOnDemand(before,Date.parse(end)+1000),false,"orario teorico non sblocca archivio");
assert.equal(gate.canOnDemand(before,Date.parse(later)),false);
const done=valid({...ep,firstTvCompletedAt:confirmed},confirmed)[0];assert(done);
assert.equal(gate.canOnDemand(done,Date.parse(confirmed)-1),false);
assert.equal(gate.canOnDemand(done,Date.parse(confirmed)),true);
for(const [start,ch] of [[450,"jhtv"],[753,"jhtv"],[1203,"jhtv"],[1260,"news"],[1385,"jhtv"]])assert.equal(gate.canAir(done,date,start,ch),true);
const tardy=valid({...ep,firstTvCompletedAt:later},later)[0];assert(tardy);
assert.equal(gate.canAir(tardy,date,753,"jhtv"),false,"non riscrive replica passata");
assert.equal(gate.canAir(tardy,date,1203,"jhtv"),true);
const eve=valid({...ep,premiereAt:date+"T19:03:00Z"})[0];assert(eve);
assert.equal(gate.canAir(eve,date,450,"jhtv"),false);assert.equal(gate.canAir(eve,date,1203,"jhtv"),true);assert.equal(gate.canAir(eve,date,1260,"news"),false);
for(const malformed of [{premiereAt:undefined},{firstTvCompletedAt:undefined},{premiereAt:date+"T05:30:00Z"},{premiereAt:date+"T06:30:01Z"},{premiereAt:date+"T06:30:00+00:00"},{premiereAt:"2026-12-31T06:30:00Z"},{premiereAt:"2026-12-32T06:30:00Z"},{firstTvCompletedAt:"false"},{firstTvCompletedAt:date+"T07:03:05Z"},{firstTvCompletedAt:confirmed},{publishedAt:date+"T06:31:00Z"}])assert.equal(valid({...ep,...malformed}).length,0,JSON.stringify(malformed));
assert.equal(valid({...ep,firstTvCompletedAt:confirmed},pub,confirmed).length,0,"timestamp conferma successivo al manifesto");
assert.equal(valid({...ep,firstTvCompletedAt:confirmed},confirmed,Date.parse(confirmed)-1).length,0,"timestamp conferma futuro");
assert.equal(valid({...ep,premiereAt:date+"T06:30:00.000Z"})[0].premiereAt,date+"T06:30:00.000Z");
vm.runInContext(`
const episodes={};const JHTalk={forDate:d=>episodes[d]||null,canAir:window.JHTalk.canAir};const CH="jhtv";
const specialName=()=>"";const isSpot=()=>false;
const buildTodayBase=(d,ch)=>Array.from({length:12},(_,i)=>["",ch+" film "+i,"",ch+"-video"+i,"",i*120,7200,0]);`+read("js/main/01-informazione.js")+`\nthis.ep=episodes;this.build=buildToday;this.isTalk=talkIs;this.isTG=tgIs;this.base=buildTodayBase;`,ctx);
const starts=(L,pred)=>JSON.parse(JSON.stringify(L.filter(pred).map(x=>[x[5],x[6],x[8]])));
const noOverlap=L=>{for(let i=1;i<L.length;i++)assert(L[i-1][5]+L[i-1][6]/60<=L[i][5]+1e-6,L[i][1])};
for(const [e,j,n] of [[before,[450],[]],[done,[450,753,1203,1385],[1260]],[tardy,[450,1203,1385],[1260]],[eve,[1203],[]]]){
 ctx.ep[date]=e;
 const main=ctx.build(day,"jhtv"),news=ctx.build(day,"news");
 assert.deepEqual(starts(main,ctx.isTalk),j.map(x=>[x,1986,0]));assert.deepEqual(starts(news,ctx.isTalk),n.map(x=>[x,1986,0]));noOverlap(main);noOverlap(news);
 assert.deepEqual(starts(main,x=>ctx.isTG(x)&&[420,750,1200,1380].includes(x[5])),[[420,1800,0],[750,180,0],[1200,180,0],[1380,300,0]]);
 for(const ch of ["azione","avventura","commedia","animazione"])assert.deepEqual(JSON.parse(JSON.stringify(ctx.build(day,ch))),JSON.parse(JSON.stringify(ctx.base(day,ch))));
 for(let i=0;i<main.length;i++){if(!ctx.isTalk(main[i]))continue;const a=main.slice(0,i).reverse().find(x=>x[3]),b=main.slice(i+1).find(x=>x[3]);if(a&&b&&a[3]===b[3])assert.equal(b[8],a[8]+a[6])}
}
// Recupero #3 autorizzato: unico slot 12:33, prima TV originale invariata.
const recoveryAt=date+"T11:33:00Z",recoveryEnd=date+"T12:06:06Z",recoveryDone=date+"T12:06:07Z";
const recovery=valid({...ep,recoveryAt})[0];
assert(recovery);assert.equal(recovery.premiereAt,date+"T06:30:00.000Z");assert.equal(recovery.recoveryAt,date+"T11:33:00.000Z");assert.equal(recovery.firstTvCompletedAt,null);
assert(gate.canAir(recovery,date,450,"jhtv"));assert(gate.canAir(recovery,date,753,"jhtv"));
for(const [start,ch] of [[752,"jhtv"],[754,"jhtv"],[1203,"jhtv"],[1260,"news"],[1385,"jhtv"],[753,"news"],[753,"azione"]])assert(!gate.canAir(recovery,date,start,ch));
assert(!gate.canOnDemand(recovery,Date.parse(recoveryDone)));
for(const t of [confirmed,date+"T11:34:00Z",date+"T12:06:05Z"])assert.equal(valid({...ep,recoveryAt,firstTvCompletedAt:t},t).length,0,"conferma prima del recupero terminato");
for(const bad of [null,undefined,date+"T11:33:01Z",date+"T11:30:00Z",date+"T12:33:00Z","2026-12-31T11:33:00Z"])assert.equal(valid({...ep,recoveryAt:bad}).length,0);
assert.equal(valid({...ep,recoveryAt,id:date+"-seconda"}).length,0);
assert.equal(valid({...ep,recoveryAt,premiereAt:date+"T19:03:00Z"}).length,0);
const completedRecovery=valid({...ep,recoveryAt,firstTvCompletedAt:recoveryDone},recoveryDone)[0];
assert(completedRecovery);
assert(!gate.canOnDemand(completedRecovery,Date.parse(recoveryDone)-1));
assert(gate.canOnDemand(completedRecovery,Date.parse(recoveryDone)));
for(const [e,j,n] of [[recovery,[450,753],[]],[completedRecovery,[450,753,1203,1385],[1260]]]){
 ctx.ep[date]=e;
 const main=ctx.build(day,"jhtv"),news=ctx.build(day,"news");
 assert.deepEqual(starts(main,ctx.isTalk),j.map(x=>[x,1986,0]));assert.deepEqual(starts(news,ctx.isTalk),n.map(x=>[x,1986,0]));noOverlap(main);noOverlap(news);
 assert.deepEqual(starts(main,x=>ctx.isTG(x)&&[420,750,1200,1380].includes(x[5])),[[420,1800,0],[750,180,0],[1200,180,0],[1380,300,0]]);
 const slot=main.find(x=>ctx.isTalk(x)&&x[5]===753);
 assert(slot);assert.equal(slot[5]*60+slot[6],(13*60+6)*60+6);
 for(const ch of ["azione","avventura","commedia","animazione"])assert.deepEqual(JSON.parse(JSON.stringify(ctx.build(day,ch))),JSON.parse(JSON.stringify(ctx.base(day,ch))));
 for(let i=0;i<main.length;i++){if(!ctx.isTalk(main[i]))continue;const a=main.slice(0,i).reverse().find(x=>x[3]),b=main.slice(i+1).find(x=>x[3]);if(a&&b&&a[3]===b[3])assert.equal(b[8],a[8]+a[6])}
}
const night=valid({...ep,duration:3600,premiereAt:date+"T22:05:00Z"})[0];
assert(night);ctx.ep[date]=night;
assert.deepEqual(starts(ctx.build(day,"jhtv"),ctx.isTalk),[[1385,3600,0]]);
assert.deepEqual(starts(ctx.build(new Date(2026,11,31),"jhtv"),ctx.isTalk),[[0,300,3300]]);
assert.equal(gate.canOnDemand(night,Date.parse("2026-12-31T00:07:00Z")),false);
const nightDone=valid({...ep,duration:3600,premiereAt:date+"T22:05:00Z",firstTvCompletedAt:date+"T23:06:00Z"},date+"T23:06:00Z")[0];
assert(nightDone&&gate.canOnDemand(nightDone,Date.parse(date+"T23:06:00Z")));
assert(read("js/jhtv-talk-pagina.js").includes("JHTalk.available()"));
assert(read("js/main/04-format-pages.js").includes("JHTalk.available(now)"));
(async()=>{
 currentManifest=manifest(ep);await gate.load();assert.equal(gate.available(Date.parse(later)).length,0);
 currentManifest=manifest({...ep,firstTvCompletedAt:confirmed},confirmed);await gate.load();assert.equal(gate.available(Date.parse(confirmed)).length,1);
 const context={document:{getElementById:()=>null},ORIGINALS:[],LIB:[],BLOCKVID:new Set(),JHTalk:gate,JHQuiz:{available:()=>[]},Date,console,URL};
 const view=vm.runInNewContext(read("js/main/04-format-pages.js")+"\n({fpEpisodes,fpGet,fpAllEpisodes})",context);
 const fmt=view.fpGet("format/jh-talk-show");
 assert.equal(view.fpEpisodes(fmt,Date.parse(confirmed)-1).length,0);
 assert.equal(view.fpEpisodes(fmt,Date.parse(confirmed)).length,1);
 console.log("OK embargo Talk: legacy, prima TV, conferma reale distinta da durata, archivio e Home, repliche/News, orari Roma, continuità");
})().catch(err=>{console.error(err);process.exitCode=1});
