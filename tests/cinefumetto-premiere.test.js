/* Cinefumetto News: first TV/confirmed archive, editorial replay only after real transmission. */
process.env.TZ="Europe/Rome";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const read=p=>fs.readFileSync(p,"utf8"),plain=x=>JSON.parse(JSON.stringify(x));
const stamp="2027-01-01T14:00:00Z",pre="2027-01-02T20:15:00Z",done="2027-01-02T20:40:00.500Z",rotation="2027-01-03T16:00:00Z";
const id="cinefumetto-news-avengers-doomsday-2027-01-01",slug="cinefumetto-news",base="media/formats/"+slug+"/"+id;
const doc={id,format:slug,date:"2027-01-01",title:"Avengers: Doomsday – E se Kang fosse rimasto?",description:"Video-saggio non ufficiale",duration:1500,status:"published",url:base+".mp4",poster:base+".jpg",credits:base+".txt",approvedAt:stamp,verifiedAt:stamp,publishedAt:stamp,premiereAt:pre,rotationAt:rotation,rotationChannel:"news",firstTvCompletedAt:null,availableAt:null,rightsLinear:true,rightsOnDemand:false,sha256:"93e68a9b95ad2b56b43f692ae2e81c703d96e53a903d5aa25cb23823298594bf"};
const ctx=vm.createContext({Date,Intl,Math,URLSearchParams,URL,console,window:{},document:{getElementById:()=>null},location:{search:""},localStorage:{getItem:()=>null},setInterval:()=>{},setTimeout:()=>{},csv:read("tests/fixtures/libreria-reale.csv"),ARTS:[],easter:y=>new Date(y,3,1),stExtra:it=>/document|report/i.test((it.cats||[]).join(",")+" "+(it.f||""))});
vm.runInContext(read("js/jhtv-talk.js"),ctx);
vm.runInContext([
 "const episodes={},quizzes={};const JHTalk={forDate:d=>episodes[d]||null,canAir:window.JHTalk.canAir,available:()=>[]};const ORIGINALS=[];const BLOCKVID=new Set();",
 read("js/jhtv-colonne.js"),read("js/main/01-informazione.js"),read("js/main/01-palinsesto.js"),read("js/main/04-format-pages.js"),
 "LIB=parseLib(parseCSV(csv));LIBSIG=JSON.stringify(LIB);AUTO=true;AUTO_NEXT=true;JHQuiz.forDate=d=>quizzes[d]||null;this.lib=LIB;this.build=(d,ch)=>buildToday(new Date(d+'T12:00:00'),ch);this.ep=episodes;this.q=quizzes;this.validate=fpValidate;this.setData=x=>FP_DATA=x;this.archive=(now)=>fpEpisodes(fpGet('format/cinefumetto-news'),now);this.windows=(d,ch)=>fpCineWindows(new Date(d+'T12:00:00'),ch);"
].join("\n"),ctx);
const valid=(e,updated=stamp,now=updated)=>ctx.validate({version:1,updatedAt:updated,episodes:[e]},Date.parse(now)).episodes;
assert.equal(valid(doc).length,1);
for(const bad of [{status:"draft"},{url:"https://other.invalid/doc.mp4"},{rightsLinear:false},{approvedAt:null},{verifiedAt:"2027-01-02T20:01:00Z"},{rotationAt:pre},{rotationChannel:"azione"},{availableAt:pre},{firstTvCompletedAt:undefined},{rightsOnDemand:true},{sha256:"x"},{credits:"../secret.txt"},{poster:null}])assert.equal(valid({...doc,...bad}).length,0,JSON.stringify(bad));
for(const bad of [{firstTvCompletedAt:"2027-01-02T20:39:59Z",availableAt:done,rightsOnDemand:true},{firstTvCompletedAt:done,availableAt:pre,rightsOnDemand:true},{firstTvCompletedAt:done,availableAt:done,rightsOnDemand:false}])assert.equal(valid({...doc,...bad},done).length,0);
ctx.setData([]);
const other=["news","azione","avventura","animazione","commedia"],before=Object.fromEntries(other.map(ch=>[ch,plain(ctx.build("2027-01-02",ch))]));
ctx.setData(valid(doc));
assert.equal(ctx.archive(Date.parse(pre)).length,0);assert.equal(ctx.archive(Date.parse(rotation)).length,0);
assert.equal(ctx.windows("2027-01-02","jhtv")[0].start,1275);
assert.equal(ctx.windows("2027-01-03","news").length,0);
const format=p=>p[4]==="fmt:"+id;
const noOverlap=rows=>{for(let i=1;i<rows.length;i++)assert(rows[i-1][5]+rows[i-1][6]/60<=rows[i][5]+.02,rows[i][1]+" overlap")};
const principal=rows=>plain(rows.filter(p=>String(p[4]).startsWith("tg:")&&[420,750,1200,1380].includes(p[5])).map(p=>p[5]));
let rows=ctx.build("2027-01-02","jhtv"),first=rows.find(format);
assert(first);assert.deepEqual(plain(first.slice(4,9)),["fmt:"+id,1275,1500,0,0]);assert.deepEqual(principal(rows),[420,750,1200,1380]);noOverlap(rows);
other.forEach(ch=>assert.deepEqual(plain(ctx.build("2027-01-02",ch)),before[ch]));
assert.equal(ctx.build("2027-01-03","news").filter(format).length,0);
const aired={...doc,firstTvCompletedAt:done,availableAt:done,rightsOnDemand:true};
ctx.setData(valid(aired,done));assert.equal(ctx.archive(Date.parse(done)-1).length,0);assert.equal(ctx.archive(Date.parse(done)).length,1);
rows=ctx.build("2027-01-03","news");assert.equal(rows.filter(format).length,1);
assert.deepEqual(plain(rows.find(format).slice(4,9)),["fmt:"+id,1020,1500,0,0]);noOverlap(rows);
assert.equal(rows.reduce((total,x)=>total+x[6],0),86400);
for(const ch of ["jhtv","azione","avventura","animazione","commedia"])assert.equal(ctx.build("2027-01-03",ch).filter(format).length,0);
ctx.ep["2027-01-02"]={id:"2027-01-02-quotidiano",date:"2027-01-02",title:"Talk",duration:3600,publishedAt:"2027-01-02T05:30:00Z",premiereAt:"2027-01-02T06:30:00Z",firstTvCompletedAt:"2027-01-02T07:30:00Z"};
ctx.setData(valid({...doc,premiereAt:"2027-01-02T19:45:00Z"}));assert.equal(ctx.build("2027-01-02","jhtv").filter(format).length,0);
console.log("PASS Cinefumetto News: prima TV 21:15, replica News 17:00 dopo verifica, OD embargo, 24 ore senza sovrapposizioni e TG intatti");
// Recovery keeps the historical premiere, reserves an 8s technical tail,
// and cannot unlock replay or archive before the recovery actually ends.
const recovery="2027-01-03T15:04:00Z", recoveryDone="2027-01-03T15:29:00.500Z";
const recovered={...doc,recoveryAt:recovery}, recoveryStamp="2027-01-02T20:45:00Z";
for(const bad of [{recoveryAt:null},{recoveryAt:pre},{recoveryAt:"2027-01-03T15:40:00Z"},{recoveryAt:"2027-01-03T15:04:00+00:00"}])assert.equal(valid({...recovered,...bad},recoveryStamp).length,0);
ctx.setData(valid(recovered,recoveryStamp));
assert.equal(ctx.windows("2027-01-02","jhtv")[0].start,1275);
assert.equal(ctx.windows("2027-01-03","jhtv")[0].start,964);
assert.equal(ctx.windows("2027-01-03","jhtv")[0].min*60,1508);
assert.equal(ctx.windows("2027-01-03","news").length,0);
assert.equal(ctx.archive(Date.parse(rotation)).length,0);
let recoveredRows=ctx.build("2027-01-03","jhtv"),rwin=recoveredRows.find(format);
assert(rwin);assert.deepEqual(plain(rwin.slice(4,9)),["fmt:"+id,964,1508,0,0]);noOverlap(recoveredRows);
assert.deepEqual(principal(recoveredRows),[420,750,1200,1380]);
assert(recoveredRows.some(p=>String(p[4]).startsWith("tg:")&&p[5]===990),"16:30 TG remains");
assert.equal(valid({...recovered,firstTvCompletedAt:done,availableAt:done,rightsOnDemand:true},recoveryDone).length,0);
assert.equal(valid({...recovered,firstTvCompletedAt:"2027-01-03T15:28:59.999Z",availableAt:recoveryDone,rightsOnDemand:true},recoveryDone).length,0);
const completedRecovery={...recovered,firstTvCompletedAt:recoveryDone,availableAt:recoveryDone,rightsOnDemand:true};
ctx.setData(valid(completedRecovery,recoveryDone));
assert.equal(ctx.archive(Date.parse(recoveryDone)-1).length,0);assert.equal(ctx.archive(Date.parse(recoveryDone)).length,1);
const replayRows=ctx.build("2027-01-03","news");assert.deepEqual(plain(replayRows.find(format).slice(4,9)),["fmt:"+id,1020,1508,0,0]);noOverlap(replayRows);
assert.equal(replayRows.reduce((total,x)=>total+x[6],0),86400);
console.log("PASS recupero 16:04 con margine 8s, TG intatti, replica 17:00 e archivio solo dopo ended");
