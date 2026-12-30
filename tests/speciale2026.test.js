/* Source-only Speciale 2026: real scheduler/player logic; no production requests. */
process.env.TZ="Europe/Rome";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(p,"utf8"),plain=x=>JSON.parse(JSON.stringify(x));
const stamp="2026-12-30T09:00:00Z",day="2026-12-31",id="sotto-la-stessa-stella-2026-12-31",slug="sotto-la-stessa-stella";
const doc={id,format:slug,date:day,title:"Sotto la stessa stella",description:"Documentario",duration:1674,status:"published",url:"media/formats/"+slug+"/"+id+".mp4",approvedAt:stamp,verifiedAt:stamp,publishedAt:stamp,premiereAt:"2026-12-31T20:00:00Z",rotationAt:"2027-01-03T20:00:00Z",firstTvCompletedAt:null,availableAt:null,rightsLinear:true,rightsOnDemand:true};
const durations=[1815000,1815000,1815000,1816000,1817000];
const m={version:1,id:"speciale-2026",date:day,status:"published",updatedAt:stamp,publishedAt:stamp,approvedAt:stamp,verifiedAt:stamp,rightsLinear:true,assetPreflight:{method:"HEAD+Range",checkedAt:stamp,count:5},startAt:"2026-12-31T20:28:09Z",endAt:"2026-12-31T22:59:50Z",chapters:durations.map((durationMs,i)=>{const id="sp2026-"+String(i+1).padStart(2,"0");return{id,title:"Blocco "+(i+1),durationMs,url:"media/speciale2026/"+id+".mp4",bytes:40000000+i,sha256:String(i+1).repeat(64),verifiedAt:stamp,rightsLinear:true}})};
let fakeNow=Date.parse(stamp);class FakeDate extends Date{constructor(...a){super(...(a.length?a:[fakeNow]))}static now(){return fakeNow}};
const ctx=vm.createContext({Date:FakeDate,Intl,Math,URLSearchParams,URL,AbortSignal,console,window:{},document:{getElementById:()=>null},location:{search:""},localStorage:{getItem:()=>null},setInterval:()=>{},setTimeout:()=>{},csv:read("tests/fixtures/libreria-reale.csv"),ARTS:[],easter:y=>new Date(y,3,1),stExtra:it=>/document|report/i.test((it.cats||[]).join(",")+" "+(it.f||""))});
vm.runInContext(read("js/jhtv-talk.js"),ctx);
vm.runInContext([
 "const episodes={},quizzes={};const JHTalk={forDate:d=>episodes[d]||null,canAir:window.JHTalk.canAir,available:()=>[]};const ORIGINALS=[];const BLOCKVID=new Set();",
 read("js/jhtv-colonne.js"),read("js/main/01-informazione.js"),read("js/main/01-palinsesto.js"),read("js/main/04-format-pages.js"),
 "LIB=parseLib(parseCSV(csv));LIBSIG=JSON.stringify(LIB);AUTO=true;AUTO_NEXT=true;JHQuiz.forDate=d=>quizzes[d]||null;this.lib=LIB;this.build=(d,ch)=>buildToday(new Date(d+'T12:00:00'),ch);this.ep=episodes;this.q=quizzes;this.validate=sp2026Validate;this.verifyAssets=sp2026VerifyAssets;this.setDoc=x=>FP_DATA=fpValidate({version:1,updatedAt:'2026-12-30T09:00:00Z',episodes:x},Date.parse('2026-12-30T09:00:00Z')).episodes;this.setSpecial=x=>{SP2026_DATA=x;SP2026_EDITORIAL=null};this.windows=d=>editorialWindowsFor(new Date(d+'T12:00:00'));this.setLives=x=>DIRS=x;"
].join("\n"),ctx);
const now=Date.parse(stamp),valid=ctx.validate(m,now);assert(valid);assert.equal(valid.chapters.length,5);assert.equal(valid.chapters[0].start,21*3600+28*60+9);assert.equal(valid.chapters.at(-1).end,23*3600+59*60+50);assert.deepEqual(plain(valid.chapters.map(e=>e.padding)),[2,2,2,2,15]);
// Fail closed for wrong date/time, permissions or broken manifest, duplicates, unsafe external URLs, oversized MP4, incomplete real duration.
for(const bad of [{status:"draft"},{assetPreflight:null},{assetPreflight:{...m.assetPreflight,count:4}},{rightsLinear:false},{startAt:"2026-12-31T20:28:08Z"},{endAt:"2026-12-31T23:00:00Z"},{publishedAt:"2026-12-31T21:00:00Z"},{chapters:[]},{chapters:m.chapters.slice(0,4)}, {chapters:[...m.chapters,{...m.chapters[0],id:"sp2026-06"}]}])assert.equal(ctx.validate({...m,...bad},now),null,JSON.stringify(bad));
for(const bad of [{id:"sp2026-02"},{url:"https://example.test/sp2026-01.mp4"},{sha256:""},{bytes:80000001},{rightsLinear:false},{durationMs:1817000},{durationMs:1790000},{verifiedAt:null}])assert.equal(ctx.validate({...m,chapters:[{...m.chapters[0],...bad},...m.chapters.slice(1)]},now),null,JSON.stringify(bad));
assert.equal(ctx.validate({...m,chapters:[{...m.chapters[0],sha256:m.chapters[1].sha256},...m.chapters.slice(1)]},now),null);
// Bounded safety slate, not a long fake gap.
assert(ctx.validate({...m,chapters:[{...m.chapters[0],durationMs:1801000},...m.chapters.slice(1)]},now));assert.equal(ctx.validate({...m,chapters:[{...m.chapters[0],durationMs:1800000},...m.chapters.slice(1)]},now),null);
(async()=>{let calls=[];const fixture=async(url,o)=>{calls.push([url,o]);const x=valid.chapters.find(c=>c.url===url);return{ok:!!x,headers:{get:k=>k==="content-type"?"video/mp4":String(x.bytes)}}};
 assert(await ctx.verifyAssets(valid,fixture));assert.equal(calls.length,5);assert(calls.every(([u,o])=>u.startsWith("./media/speciale2026/")&&o.method==="HEAD"&&o.cache==="no-store"&&o.credentials==="omit"));
 assert.equal(await ctx.verifyAssets(valid,async()=>({ok:false,headers:{get:()=>null}})),false);assert.equal(await ctx.verifyAssets(valid,async()=>({ok:true,headers:{get:k=>k==="content-type"?"text/html":"1"}})),false);assert.equal(await ctx.verifyAssets(valid,async()=>({ok:true,headers:{get:k=>k==="content-type"?"video/mp4":"1"}})),false);
 console.log("PASS manifest: actual sequence, permissions, strict assets, 80MB, HEAD-only complete master, no repeats/long filler");
})().catch(e=>{console.error(e);process.exitCode=1});
const talk={id:day+"-quotidiano",date:day,title:"Talk",duration:1986,publishedAt:"2026-12-31T05:30:00Z",premiereAt:"2026-12-31T06:30:00Z",firstTvCompletedAt:"2026-12-31T07:04:00Z"};
ctx.ep[day]=talk;ctx.q[day]={id:"qz_20261231",title:"Quiz",date:day,duration:965,mediaDurationMs:965000,rightsLinear:true,premiereAt:Date.parse("2026-12-31T18:40:00Z"),publishedAt:"2026-12-31T16:00:00Z",availableAt:Date.parse("2026-12-31T18:56:20Z")};
ctx.setDoc([doc]);ctx.setSpecial(null);const base=ctx.build(day,"jhtv"),baseOthers=["news","azione","avventura","animazione","commedia"].map(ch=>plain(ctx.build(day,ch)));
ctx.setDoc([]);ctx.setSpecial(valid);assert(!ctx.build(day,"jhtv").some(p=>String(p[4]).startsWith("sp2026:")),"no special without verified Presepe");
ctx.setDoc([doc]);const main=ctx.build(day,"jhtv"),special=main.filter(p=>String(p[4]).startsWith("sp2026:"));const f=main.find(p=>p[4]==="fmt:"+id);assert.deepEqual(plain(f.slice(4,9)),["fmt:"+id,1260,1689,0,0]);
assert.equal(special.length,6);for(let i=0;i<5;i++){const e=valid.chapters[i],p=special[i];assert.equal(p[4],"sp2026:"+e.id);assert.equal(Math.round(p[5]*60),e.start);assert.equal(p[6],e.duration+e.padding)}assert.deepEqual(plain(special.at(-1).slice(4,9)),["sp2026:countdown",1439+50/60,10,0,0]);
const noOverlap=rows=>{for(let i=1;i<rows.length;i++)assert(rows[i-1][5]+rows[i-1][6]/60<=rows[i][5]+.02,rows[i][1]+" overlap")};noOverlap(main);
assert.deepEqual(plain(main.filter(p=>String(p[4]).startsWith("tg:")&&[420,750,1200,1380].includes(p[5])).map(p=>p[5])),[420,750,1200]);
assert.equal(main.filter(p=>String(p[4]).startsWith("talk:")).length,3);assert.equal(main.filter(p=>String(p[4]).startsWith("quiz:")).length,1);assert.deepEqual(plain(main.find(p=>String(p[4]).startsWith("quiz:")).slice(5,7)),[1180,980]);assert.deepEqual(plain(main.filter(p=>p[5]<1260)),plain(base.filter(p=>p[5]<1260)));
for(let i=0;i<5;i++)assert.deepEqual(plain(ctx.build(day,["news","azione","avventura","animazione","commedia"][i])),baseOthers[i]);
const next=ctx.build("2027-01-01","jhtv");noOverlap(next);assert(!next.some(p=>String(p[4]).startsWith("sp2026:")));assert(!ctx.build("2026-12-30","jhtv").some(p=>String(p[4]).startsWith("sp2026:")));
const prior=new Map();for(const p of main.filter(p=>p[3]&&!p[7]&&!String(p[4]).startsWith("quiz:")))prior.set(p[3],(p[8]||0)+p[6]);for(const p of next.filter(p=>p[3]&&p[8]>0&&prior.has(p[3]))){assert.equal(p[8],prior.get(p[3]),p[1]+" exact resumed offset");prior.set(p[3],p[8]+p[6])}
// Four long blocks (33, 42, 38, 38m20) exactly fill content budget 9080 s.
const d4=[1980000,2520000,2280000,2300000],m4={...m,assetPreflight:{...m.assetPreflight,count:4},chapters:m.chapters.slice(0,4).map((c,i)=>({...c,durationMs:d4[i]}))},v4=ctx.validate(m4,now);assert(v4);assert.deepEqual(plain(v4.chapters.map(e=>e.padding)),[2,2,2,15]);assert.equal(v4.chapters.at(-1).end,23*3600+59*60+50);
ctx.setSpecial(v4);const main4=ctx.build(day,"jhtv"),r4=main4.filter(p=>String(p[4]).startsWith("sp2026:")),next4=ctx.build("2027-01-01","jhtv");assert.equal(r4.length,5);noOverlap(main4);noOverlap(next4);assert.equal(r4.at(-2)[6],2315);assert.equal(r4.at(-1)[6],10);
const tail4=main4.filter(p=>p[3]&&!p[7]&&!String(p[4]).startsWith("quiz:")).at(-1);const resumed4=next4.find(p=>p[3]===tail4[3]&&p[8]>0);console.log("ACTUAL carry fixture",tail4[1],tail4[8],tail4[6],resumed4?.[8],resumed4?.[5]);
assert(resumed4,"fixture actually resumes a film after countdown");assert.equal(resumed4[8],(tail4[8]||0)+tail4[6]);assert.equal(resumed4[5],3);
// Four measured real master lengths supplied by editorial QC (no actual assets here).
const measured=[1831816,2449277,2499957,2298855],mMeasured={...m4,chapters:m4.chapters.map((c,i)=>({...c,durationMs:measured[i]}))},vmMeasured=ctx.validate(mMeasured,now);assert(vmMeasured);assert.deepEqual(plain(vmMeasured.chapters.map(e=>e.duration)),[1832,2450,2500,2299]);assert.deepEqual(plain(vmMeasured.chapters.map(e=>e.padding)),[2,2,2,14]);assert.deepEqual(plain(vmMeasured.chapters.map(e=>e.start)),[77289,79123,81575,84077]);assert.equal(vmMeasured.chapters.at(-1).end,86390);ctx.setSpecial(vmMeasured);const masterRows=ctx.build(day,"jhtv"),masterSpecial=masterRows.filter(p=>String(p[4]).startsWith("sp2026:"));noOverlap(masterRows);assert.equal(masterSpecial.length,5);assert.equal(masterRows.find(p=>p[4]==="fmt:"+id)[6],1689);assert.equal(masterSpecial.at(-2)[6],2313);assert.equal(masterSpecial.at(-1)[6],10);assert.equal(measured.reduce((a,b)=>a+b)/1000,9079.905);
// Release candidate: compare the actual immutable manifest and snapshot if present.
if(fs.existsSync("media/speciale2026/episodes.json")){
 const release=JSON.parse(read("media/speciale2026/episodes.json")),vr=ctx.validate(release,Date.parse(release.updatedAt));assert(vr,"actual release validates");
 const snap=vm.createContext({window:{},Object});vm.runInContext(read("js/jhtv-speciale2026-bootstrap.js"),snap);
 assert.deepEqual(plain(snap.window.JHSpeciale2026Bootstrap.special),release);
 assert.deepEqual(plain(vr.chapters.map(x=>x.durationMs)),measured);
 assert.deepEqual(plain(vr.chapters.map(x=>x.padding)),[2,2,2,14]);
 ctx.setSpecial(vr);const guide=ctx.build(day,"jhtv");noOverlap(guide);
 assert.deepEqual(plain(guide.filter(x=>String(x[4]).startsWith("sp2026:")).map(x=>[x[4],Math.round(x[5]*60),x[6]])),plain(masterSpecial.map(x=>[x[4],Math.round(x[5]*60),x[6]])));
 console.log("PASS actual 4-master snapshot and exact guide:",guide.filter(x=>String(x[4]).startsWith("sp2026:")).map(x=>x[0]+" "+x[4]).join(" | "));
}
ctx.setSpecial(valid);
// Once actually underway, new manifest/Regia changes cannot displace the scheduled show.
fakeNow=Date.parse("2026-12-31T20:30:00Z");ctx.setSpecial(valid);const locked=ctx.windows(day);assert(locked.some(w=>w.kind==="speciale2026"));ctx.setDoc([]);ctx.setLives([{g:"31/12/2026",t:1320,dur:1800,title:"Diretta nuova",sub:"Fixture",vid:"abcdefghijk",ch:"jhtv"}]);assert.deepEqual(plain(ctx.windows(day)),plain(locked));ctx.setLives([]);ctx.setDoc([doc]);fakeNow=Date.parse(stamp);ctx.setSpecial(valid);
// A long Talk overlapping the documentary must fail closed; preserale quiz remains intact.
ctx.ep[day]={...talk,duration:3600,firstTvCompletedAt:"2026-12-31T07:31:00Z"};const conflict=ctx.build(day,"jhtv");assert(!conflict.some(p=>String(p[4]).startsWith("sp2026:")));assert(conflict.some(p=>p[4]==="quiz:qz_20261231"));assert(conflict.some(p=>p[4]==="tg:riepilogo"&&p[5]===1380));
ctx.ep[day]=talk;ctx.setLives([{g:"31/12/2026",t:1320,dur:1800,title:"Diretta autorizzata fixture",sub:"Fixture",vid:"abcdefghijk",ch:"jhtv"}]);assert(!ctx.windows(day).some(w=>w.kind==="speciale2026"));ctx.setLives([]);
console.log("PASS palinsesto: five real files + countdown at 23:59:50, doc protection, 15s final guard, TG23 main only, exact carry, quiz and five other channels preserved, fail closed on conflict");
// Real native chapter player, mock media events and verify preloading/guard/transition.
const source=read("js/main/06-tg-diffusione.js"),body=source.slice(source.indexOf("let TALK_CH="),source.indexOf("tv.addEventListener(\"click\",e=>{if(e.target.closest(\"[data-talk-retry]\")"));
function player(startOffset=0){
 let off=startOffset,activeRow=special[0],next=special[1],v=null,html="",tick,labels=0;const loads=[],created=[];
 const epById=x=>valid.chapters.find(c=>c.id===x)||null;
 const makeVideo=()=>{const ev={};return{preload:"metadata",src:"",duration:1815,currentTime:0,volume:0,muted:false,readyState:0,dataset:{},className:"",addEventListener(n,f){ev[n]=f},signal(n){ev[n]?.()},play(){return Promise.resolve()},pause(){},load(){if(this.src)loads.push(this.src)},removeAttribute(n){if(n==="src")this.src=""},replaceWith(other){v=other}}};
 const tv={classList:{remove(){}},querySelector(q){return q==="video"||q==="video[data-talk-id]"?v:null},contains(x){return x===v}};
 Object.defineProperty(tv,"innerHTML",{get(){return html},set(h){html=h;if(!h.includes("<video")){v=null;return}const id=h.match(/data-talk-id="([^"]+)"/)?.[1];v=makeVideo();v.dataset.talkId=id;v.duration=epById(id)?.durationMs/1000;v.src=h.match(/src="([^"]+)"/)?.[1]||"";v.className="tg-news-video talk-tv-video";created.push(v)}});
 const slot=()=>({p:activeRow,key:String(activeRow[4]),off,mediaOff:off,rem:(activeRow[6]-off)/60,gap:false,next});
 const env={playing:true,mode:"prog",CH:"jhtv",curKey:"film",HOLD:null,window:{},tv,slot,esc:s=>s,sndBtn:()=>"",muted:true,VOL:100,killPlayer(){},clearTimeout(){},TG_TIMER:null,label(){labels++},setMute(){},talkIs:()=>false,quizIs:()=>false,formatIs:()=>false,special2026Is:p=>String(p?.[4]||"").startsWith("sp2026:"),nativeOriginalIs:p=>String(p?.[4]||"").startsWith("sp2026:"),sp2026ById:epById,document:{createElement(){const warm=makeVideo();warm.readyState=1;return warm},documentElement:{classList:{contains:()=>false}}},setInterval(f){tick=f},prog(){env.mode="prog";tv.innerHTML="film"}};
 const c=vm.createContext(env);vm.runInContext(body+"\nthis.playTalk=talkPlay;this.nextWarm=()=>SP2026_NEXT;",c);c.playTalk(slot());return{get video(){return v},get html(){return html},get warming(){return c.nextWarm()},loads,created,set off(x){off=x},advance(row,after){activeRow=row;next=after;off=0;tick()},tick(){tick()},retry(){c.playTalk(slot())},env};
}
let p=player(0);assert(p.html.includes("SPECIALE 2026"));assert.equal(p.warming.id,"sp2026-02");assert.equal(p.warming.video.preload,"metadata");p.off=1;p.video.signal("loadedmetadata");assert.equal(p.video.currentTime,0);const first=p.video;p.retry();assert.equal(p.video,first,"same chapter not replayed");p.off=1800;p.tick();assert.equal(p.warming.video.preload,"auto");p.off=1815;p.video.signal("ended");assert(p.html.includes("<video"));const warm=p.warming.video;p.advance(special[1],special[2]);assert.equal(p.video,warm);assert.equal(p.video.currentTime,0);assert.equal(p.warming.id,"sp2026-03");
p=player(500);p.video.signal("loadedmetadata");assert.equal(p.video.currentTime,500,"late viewer joins actual time");p.video.duration=10;p.video.signal("loadedmetadata");assert.match(p.html,/temporaneamente non disponibile/);assert.doesNotMatch(p.html,/<video/);
p=player(0);p.video.signal("error");assert.match(p.html,/temporaneamente non disponibile/);p.advance(special[1],special[2]);assert.equal(p.video.dataset.talkId,"sp2026-02");
p=player(0);p.advance(special.at(-1),["","Dopo mezzanotte", "", "x", "", 1440,60]);assert.match(p.html,/Conto alla rovescia/);assert.doesNotMatch(p.html,/<video/);p.advance(["","Film", "", "x", "", 1440,60],null);assert.equal(p.html,"film");
console.log("PASS native player: actual MP4, preload only next, preserve final frame/no restart, seek late viewer, fail closed invalid media and countdown handoff");
