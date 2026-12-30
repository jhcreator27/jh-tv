/* LA SFIDA – actual main scheduling function and manifest validation, no live changes */
process.env.TZ="Europe/Rome";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const base=path.join(__dirname,".."),read=f=>fs.readFileSync(path.join(base,f),"utf8");
const ctx=vm.createContext({Date,Intl,Math,Number,Array,Object,Set,console,isSpot:()=>false,dnum:d=>Math.floor(d/864e5),URL,window:{}});
vm.runInContext(read("js/jhtv-talk.js"),ctx);
vm.runInContext(`
const episodes={},quizzes={},DIRS=[];const JHTalk={forDate:d=>episodes[d]||null,canAir:window.JHTalk.canAir};const CH="jhtv";
const specialName=()=>"";const dirOn=(x,ch)=>ch==="jhtv";const dirDay=(g,d)=>g===tgDateKey(d);
const buildTodayBase=(d,ch)=>Array.from({length:12},(_,i)=>["",ch+" film "+i,"",ch+"-video"+i,"",i*120,7200,0]);`+read("js/main/01-informazione.js")+`
this.validate=JHQuiz.validate;this.parse=JHQuiz.parseAnswers;this.ep=episodes;this.q=quizzes;this.live=DIRS;JHQuiz.forDate=d=>quizzes[d]||null;this.build=buildToday;this.windows=editorialWindowsFor;this.isQuiz=quizIs;this.isTG=tgIs;this.isTalk=talkIs;`,ctx);
const day="2026-12-29",t=new Date(2026,11,29);
const pub="2026-12-29T16:00:00Z",avail="2026-12-29T20:00:00Z",cut="2026-12-30T19:00:00Z";
const ep=(d,secs)=>({id:d+"-quotidiano",date:d,title:"La giornata",duration:secs,publishedAt:pub});
const quiz=(d,over={})=>({id:"qz_"+d.replaceAll("-",""),date:d,status:"published",title:"Puntata 1",duration:965,url:"https://jhtv.eu/media/quiz/"+d+".mp4",poster:"https://jhtv.eu/media/quiz/"+d+".jpg",publishedAt:pub,verifiedAt:pub,availableAt:Date.parse(avail),cutoffAt:Date.parse(cut),...over});
const raw={...quiz(day),availableAt:avail,cutoffAt:cut};
const manifest=(a)=>({version:1,updatedAt:pub,episodes:a});
const now=Date.parse("2026-12-29T18:00:00Z");
assert.equal(ctx.validate(manifest([raw]),now).episodes.length,1);
for(const x of [{status:"draft"},{duration:899},{duration:1201},{url:"https://other.invalid/media/quiz/a.mp4"},{poster:"https://jhtv.eu/media/quiz/a.svg"},{id:"bad"},{cutoffAt:"2026-12-29T10:00:00Z"}])assert.equal(ctx.validate(manifest([{...raw,...x}]),now).episodes.length,0);
const format=Array.from({length:18},(_,i)=>(i+1)+"A").join(",");assert.equal(Object.keys(ctx.parse(format)).length,18);assert.equal(ctx.parse(format.replace("18A","17A")),null);assert.equal(ctx.parse("1A, 2B"),null);
ctx.ep[day]=ep(day,2113);ctx.ep[day].publishedAt="2026-12-29T03:00:00Z";ctx.q[day]=quiz(day);
const list=ctx.build(t,"jhtv"),q=list.filter(ctx.isQuiz);assert.equal(q.length,1);assert.equal(q[0][5],1203+2113/60);assert.equal(q[0][6],965);
assert.equal(ctx.build(t,"news").filter(ctx.isQuiz).length,0);
assert.deepEqual(Array.from(list.filter(x=>ctx.isTG(x)&&[420,750,1200,1380].includes(x[5])),x=>x[5]),[420,750,1200,1380]);
function continuous(l){for(let i=1;i<l.length;i++)assert(l[i-1][5]+l[i-1][6]/60<=l[i][5]+1e-6,"overlap "+l[i][1]);}
continuous(list);
let n=list.indexOf(q[0]);const a=list.slice(0,n).reverse().find(x=>x[3]&&!ctx.isQuiz(x)),b=list.slice(n+1).find(x=>x[3]&&!ctx.isQuiz(x));if(a&&b&&a[3]===b[3])assert.equal(b[8],a[8]+a[6]);
ctx.q[day]={...quiz(day),publishedAt:"2026-12-29T22:00:00Z"};assert.equal(ctx.build(t,"jhtv").filter(ctx.isQuiz).length,0);
ctx.q[day]=quiz(day,{availableAt:Date.parse("2026-12-29T19:10:00Z")});assert.equal(ctx.build(t,"jhtv").filter(ctx.isQuiz).length,0);
// Il recupero unico delle 12:33 non anticipa né genera il quiz: dopo la
// conferma resta legato esclusivamente alla finestra Talk serale.
const d30="2026-12-30",t30=new Date(2026,11,30);
ctx.ep[d30]={...ep(d30,1986),publishedAt:"2026-12-30T00:33:52Z",premiereAt:"2026-12-30T06:30:00Z",recoveryAt:"2026-12-30T11:33:00Z",firstTvCompletedAt:null};
ctx.q[d30]=quiz(d30,{publishedAt:"2026-12-30T11:00:00Z",availableAt:Date.parse("2026-12-30T20:00:00Z"),cutoffAt:Date.parse("2026-12-31T19:00:00Z")});
const pendingRecovery=ctx.build(t30,"jhtv");continuous(pendingRecovery);
assert.deepEqual(Array.from(pendingRecovery.filter(ctx.isTalk),x=>x[5]),[450,753]);
assert.equal(pendingRecovery.filter(ctx.isQuiz).length,0);
ctx.ep[d30].firstTvCompletedAt="2026-12-30T12:06:07Z";
const finishedRecovery=ctx.build(t30,"jhtv");continuous(finishedRecovery);
assert.deepEqual(Array.from(finishedRecovery.filter(ctx.isTalk),x=>x[5]),[450,753,1203,1385]);
assert.equal(finishedRecovery.filter(ctx.isQuiz).length,1);assert.equal(finishedRecovery.filter(ctx.isQuiz)[0][5],1203+1986/60);
const d31="2026-12-31",t31=new Date(2026,11,31);ctx.ep[d31]={...ep(d31,3600),publishedAt:"2026-12-31T03:00:00Z",premiereAt:"2026-12-31T06:30:00Z",firstTvCompletedAt:"2026-12-31T07:31:00Z"};ctx.q[d31]=quiz(d31,{publishedAt:"2026-12-31T16:00:00Z",availableAt:Date.parse("2026-12-31T21:50:00Z"),cutoffAt:Date.parse("2027-01-01T19:00:00Z")});
const special=ctx.build(t31,"jhtv");assert.equal(special.filter(ctx.isQuiz)[0][5],1289);continuous(special);
console.log("OK LA SFIDA: manifest strict, no answers exposed, 18 unique responses, post-Talk only JHTV, TG unchanged, no overlap, 31 Dec premiere protected, late/unready excluded");
