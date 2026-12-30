/* Sotto la stessa stella — fixture without media or production changes. */
process.env.TZ="Europe/Rome";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(p,"utf8"),plain=x=>JSON.parse(JSON.stringify(x));
const stamp="2026-12-30T09:00:00Z",pre="2026-12-31T20:00:00Z",end="2026-12-31T20:27:54Z",done="2026-12-31T20:28:00Z",rotation="2027-01-03T20:00:00Z";
const id="sotto-la-stessa-stella-2026-12-31",slug="sotto-la-stessa-stella";
const doc={id,format:slug,date:"2026-12-31",title:"Sotto la stessa stella",description:"Documentario originale",duration:1674,status:"published",url:"media/formats/"+slug+"/"+id+".mp4",approvedAt:stamp,verifiedAt:stamp,publishedAt:stamp,premiereAt:pre,rotationAt:rotation,firstTvCompletedAt:null,availableAt:null,rightsLinear:true,rightsOnDemand:true};
const ctx=vm.createContext({Date,Intl,Math,URLSearchParams,URL,console,window:{},document:{getElementById:()=>null},location:{search:""},localStorage:{getItem:()=>null},setInterval:()=>{},setTimeout:()=>{},csv:read("tests/fixtures/libreria-reale.csv"),ARTS:[],easter:y=>new Date(y,3,1),stExtra:it=>/document|report/i.test((it.cats||[]).join(",")+" "+(it.f||""))});
vm.runInContext(read("js/jhtv-talk.js"),ctx);
vm.runInContext([
 "const episodes={},quizzes={};const JHTalk={forDate:d=>episodes[d]||null,canAir:window.JHTalk.canAir,available:()=>[]};const ORIGINALS=[];const BLOCKVID=new Set();",
 read("js/jhtv-colonne.js"),read("js/main/01-informazione.js"),read("js/main/01-palinsesto.js"),read("js/main/04-format-pages.js"),
 "LIB=parseLib(parseCSV(csv));LIBSIG=JSON.stringify(LIB);AUTO=true;AUTO_NEXT=true;JHQuiz.forDate=d=>quizzes[d]||null;this.lib=LIB;this.build=(d,ch)=>buildToday(new Date(d+'T12:00:00'),ch);this.ep=episodes;this.q=quizzes;this.validate=fpValidate;this.setData=x=>FP_DATA=x;this.archive=(now)=>fpEpisodes(fpGet('format/sotto-la-stessa-stella'),now);this.windows=d=>editorialWindowsFor(new Date(d+'T12:00:00'));this.rows=d=>fpLinearWindow(new Date(d+'T12:00:00'));"
].join("\n"),ctx);
const valid=(e,updated=stamp,now=updated)=>ctx.validate({version:1,updatedAt:updated,episodes:[e]},Date.parse(now)).episodes;
assert.equal(valid(doc).length,1);
for(const bad of [{status:"draft"},{duration:1673},{id:"sotto-la-stessa-stella-altro"},{url:"https://other.invalid/doc.mp4"},{rightsLinear:false},{approvedAt:null},{verifiedAt:"2026-12-31T20:01:00Z"},{premiereAt:"2026-12-31T21:00:00Z"},{rotationAt:"2027-01-02T20:00:00Z"},{availableAt:pre},{firstTvCompletedAt:undefined}])assert.equal(valid({...doc,...bad}).length,0,JSON.stringify(bad));
for(const bad of [{firstTvCompletedAt:"2026-12-31T20:27:53Z",availableAt:done},{firstTvCompletedAt:done,availableAt:pre},{firstTvCompletedAt:done,availableAt:done,rightsOnDemand:false}])assert.equal(valid({...doc,...bad},done).length,0);
assert.equal(valid({...doc,firstTvCompletedAt:done,availableAt:done},done,"2026-12-31T20:27:59Z").length,0);
ctx.setData(valid(doc));assert.equal(ctx.archive(Date.parse(end)).length,0);assert.equal(ctx.archive(Date.parse(rotation)).length,0);
assert.equal(ctx.rows("2026-12-30"),null);assert.equal(ctx.rows("2026-12-31").start,1260);assert.equal(ctx.rows("2027-01-01"),null);assert.equal(ctx.rows("2027-01-02"),null);assert.equal(ctx.rows("2027-01-03"),null);
const aired={...doc,firstTvCompletedAt:done,availableAt:done};
ctx.setData(valid(aired,done));assert.equal(ctx.archive(Date.parse(done)-1).length,0);assert.equal(ctx.archive(Date.parse(done)).length,1);assert.equal(ctx.rows("2027-01-03").start,1260);assert.equal(ctx.rows("2027-01-04"),null);
ctx.setData(valid({...aired,rightsOnDemand:false,availableAt:null},done));assert.equal(ctx.archive(Date.parse(rotation)).length,0);assert(ctx.rows("2027-01-03"));
const day="2026-12-31";const talk={id:day+"-quotidiano",date:day,title:"Talk",duration:1986,publishedAt:"2026-12-31T05:30:00Z",premiereAt:"2026-12-31T06:30:00Z",firstTvCompletedAt:"2026-12-31T07:04:00Z"};
ctx.ep[day]=talk;
ctx.q[day]={id:"qz_20261231",title:"Quiz",date:day,duration:965,mediaDurationMs:964500,rightsLinear:true,premiereAt:Date.parse("2026-12-31T18:40:00Z"),publishedAt:"2026-12-31T16:00:00Z",availableAt:Date.parse("2026-12-31T18:56:20Z")};
const fmt=p=>String(p[4]).startsWith("fmt:"),isTalk=p=>String(p[4]).startsWith("talk:"),isQuiz=p=>String(p[4]).startsWith("quiz:");
const noOverlap=rows=>{for(let i=1;i<rows.length;i++)assert(rows[i-1][5]+rows[i-1][6]/60<=rows[i][5]+.02,rows[i][1]+" overlap")};
const principal=rows=>plain(rows.filter(p=>String(p[4]).startsWith("tg:")&&[420,750,1200,1380].includes(p[5])).map(p=>p[5]));
ctx.setData([]);const base=ctx.build(day,"jhtv"),others=["news","azione","avventura","animazione","commedia"].map(ch=>plain(ctx.build(day,ch)));
ctx.setData(valid(doc));const main=ctx.build(day,"jhtv"),f=main.filter(fmt);assert.equal(f.length,1);assert.deepEqual(plain(f[0].slice(4,9)),["fmt:"+id,1260,1674,0,0]);assert.equal(f[0][0],"21:00");
assert.equal(main.filter(isTalk).length,4);assert(main.filter(isTalk).every(p=>p[6]===talk.duration));assert.equal(main.filter(isQuiz).length,1);assert.equal(main.filter(isQuiz)[0][5],1180);
assert.deepEqual(principal(main),[420,750,1200,1380]);noOverlap(main);
["news","azione","avventura","animazione","commedia"].forEach((ch,i)=>assert.deepEqual(plain(ctx.build(day,ch)),others[i]));
const index=main.indexOf(f[0]),filmBefore=main.slice(0,index).reverse().find(p=>p[3]&&!isQuiz(p)),filmAfter=main.slice(index+1).find(p=>p[3]&&!isQuiz(p));
if(filmBefore&&filmAfter&&filmBefore[3]===filmAfter[3])assert.equal(filmAfter[8],filmBefore[8]+filmBefore[6]);
const last=new Map();for(const p of main.filter(p=>p[3]&&p[1]!=="Pubblicità"&&!p[7]&&!isQuiz(p))){if(p[8]&&last.has(p[3]))assert.equal(p[8],last.get(p[3]),p[1]+" offset");last.set(p[3],(p[8]||0)+p[6])}
ctx.ep[day]={...talk,duration:3600,firstTvCompletedAt:"2026-12-31T07:31:00Z"};const conflict=ctx.build(day,"jhtv");assert.equal(conflict.filter(fmt).length,0,"non troncare Talk");assert(conflict.filter(isTalk).every(p=>p[6]===3600));noOverlap(conflict);
ctx.ep[day]={...talk,duration:2700,firstTvCompletedAt:"2026-12-31T07:16:00Z"};const early=ctx.build(day,"jhtv");assert.equal(early.filter(isQuiz)[0][5],1180,"preserale indipendente dal documentario");noOverlap(early);
ctx.setData(valid(aired,done));const replay=ctx.build("2027-01-03","jhtv");assert.equal(replay.filter(fmt).length,1);assert.equal(replay.filter(fmt)[0][5],1260);noOverlap(replay);assert.deepEqual(principal(replay),[420,750,1200,1380]);
assert.equal(ctx.build("2027-01-03","news").filter(fmt).length,0);
console.log("PASS documentario: prima TV 21:00, durata 27:54, archivio confermato, replica 3 gennaio, quiz e Talk interi, TG e canali invariati, nessuna sovrapposizione");
const source=read("js/main/06-tg-diffusione.js");
// Use the actual function body, without installing page-level timers.
const body=source.slice(source.indexOf("let TALK_CH="),source.indexOf("setInterval(()=>{",source.indexOf("let TALK_CH=")));
let markup="",events={},started=0,labels=0;
const video={duration:1673.65,currentTime:0,volume:0,muted:false,readyState:1,dataset:{talkId:id},addEventListener:(name,fn)=>{events[name]=fn},play:()=>{started++;return Promise.resolve()}};
const tv={classList:{remove(){}},querySelector:q=>q==="video"?video:null,contains:x=>x===video,get innerHTML(){return markup},set innerHTML(x){markup=x}};
const row=f[0],slot={p:row,key:"doc",mediaOff:42,gap:false,rem:27};
const playerCtx=vm.createContext({tv,CH:"jhtv",playing:true,mode:"off",curKey:"",TgTimer:null,TG_TIMER:null,HOLD:null,muted:true,VOL:100,clearTimeout(){},killPlayer(){},label(){labels++},slot:()=>slot,esc:s=>s,sndBtn:()=>"",setMute(){},fpById:x=>x===id?{...doc,url:"./"+doc.url}:null,formatIs:fmt,quizIs:isQuiz,nativeOriginalIs:p=>fmt(p)||isTalk(p)||isQuiz(p)});
vm.runInContext(body+"\nthis.play=talkPlay;",playerCtx);
playerCtx.play(slot);assert(markup.includes('JH <b>ORIGINALS</b>'));assert(markup.includes(doc.url));assert.equal(started,1);
events.loadedmetadata();assert.equal(video.currentTime,42);assert.equal(video.volume,1);assert(labels>0);assert(!markup.includes("temporaneamente non disponibile"));
video.duration=1600;playerCtx.play(slot);events.loadedmetadata();assert(markup.includes("temporaneamente non disponibile"));assert(markup.includes("#format/sotto-la-stessa-stella"));
console.log("PASS player reale: sorgente MP4, logo JH ORIGINALS, seek corretto e errore fail-closed su durata errata.");
