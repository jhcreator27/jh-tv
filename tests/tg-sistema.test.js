process.env.TZ="Europe/Rome";
const fs=require("fs"),vm=require("vm"),assert=require("assert");
const src=fs.readFileSync("js/main/01-informazione.js","utf8");
const ctx=vm.createContext({Date,Intl,Math,Number,Array,Object,Set,console});
vm.runInContext(src+"\nthis.insert=tgInsertWindows;this.legacy=TG_LEGACY_WINDOWS;this.windowsFor=tgWindowsFor;this.build=buildToday;this.merge=tgMerge;this.news=tgNewsSchedule;this.rome=tgRomeDate;this.tg=tgIs;this.off=tgOffset;",ctx);
const p=(title,t,dur,live=0)=>["",title,"","abc","",t,dur,live];
const result=ctx.insert([p("A",0,6*3600),p("B",360,5*3600),p("C",660,7*3600),p("D",1080,6*3600)],ctx.legacy);
const tg=result.filter(ctx.tg);
assert.deepEqual(Array.from(tg,x=>[x[5],x[6]]),[[420,7200],[750,180],[1200,180],[1380,300]]);
for(const x of tg){const i=result.indexOf(x);const before=result[i-1],after=result[i+1];if(before&&after&&before[1]===after[1]){assert.equal(before[5]+before[6]/60,x[5]);assert.equal(after[5],x[5]+x[6]/60);assert.equal(ctx.off(after),ctx.off(before)+before[6]);}}
const b=result.filter(x=>x[1]==="B");assert.equal(b[0][5],360);assert.equal(b[0][6],3600);assert.equal(b[1][5],540);assert.equal(b[1][8],3600);assert.equal(b[2][5],753);assert.equal(b[2][8],16200);
for(let i=1;i<result.length;i++)assert.ok(result[i-1][5]+result[i-1][6]/60<=result[i][5]+1e-7,"overlap");
const news=ctx.news();assert.equal(news.length,96);assert.equal(news[0][5],0);assert.equal(news.at(-1)[5]+news.at(-1)[6]/60,1440);
const lr=ctx.insert([p("A",0,43200),p("Live",720,1200,1),p("B",740,42000)],ctx.legacy);
assert.equal(lr.find(x=>x[1]==="Live")[5],720);
assert.equal(ctx.rome(new Date("2026-12-27T06:00:00Z")).getHours(),7);
console.log("OK TG: 4 finestre, 7:00–9:00, offset riprese, nessuna sovrapposizione, dirette orarie, rotazione 24h, ora Roma");

const windows=ctx.windowsFor(new Date(2026,11,28,12));assert.equal(windows.length,48);assert.deepEqual(Array.from(windows,x=>x.start),Array.from({length:48},(_,i)=>i*30));assert.equal(windows[14].title,"TG Mattina");assert.equal(windows[15].title,"TG Mattina · replica");assert.equal(windows[17].min,30);assert.equal(windows[18].min,3);assert.equal(windows[46].min,5);assert.equal(windows[47].min,5);
const today=ctx.windowsFor(new Date(2026,11,27,12));assert.deepEqual(Array.from(today,x=>x.start),[420,750,1200,1260,1290,1320,1350,1380,1410]);
const half=ctx.insert([p("A",0,3*3600),p("B",180,9*3600),p("C",720,12*3600)],windows);
assert.equal(half.filter(ctx.tg).length,48);
assert.equal(ctx.merge(half.filter(ctx.tg)).length,48);
for(let i=1;i<half.length;i++)assert.ok(half[i-1][5]+half[i-1][6]/60<=half[i][5]+1e-7,"overlap ogni 30 minuti");
for(const x of half.filter(ctx.tg)){const i=half.indexOf(x),before=half[i-1],after=half[i+1];if(before&&after&&!ctx.tg(before)&&!ctx.tg(after)&&before[1]===after[1])assert.equal(ctx.off(after),ctx.off(before)+before[6]);}
ctx.base=[p("A",0,3*3600),p("B",180,9*3600),p("C",720,12*3600)];
vm.runInContext('this.buildTodayBase=()=>base;this.specialName=()=>"normale";',ctx);
const carried=ctx.build(new Date(2026,11,29,12),"jhtv");
assert.equal(carried.filter(ctx.tg).length,48);
for(let i=1;i<carried.length;i++)assert.ok(carried[i-1][5]+carried[i-1][6]/60<=carried[i][5]+1e-7,"recupero dopo mezzanotte non invade i TG");
console.log("OK TG ogni 30 minuti e riprese, inclusa la coda della notte");
const mediaSource=fs.readFileSync("js/main/06-tg-diffusione.js","utf8").split("function tgArticleDate")[0];
vm.runInContext(mediaSource+"\nthis.choose=tgSelectMedia;this.setMedia=m=>{TG_MEDIA=m.sort((a,b)=>Date.parse(b.verifiedAt)-Date.parse(a.verifiedAt))};",ctx);
ctx.setMedia([{date:"2026-12-27",slot:"news",verifiedAt:"2026-12-27T00:00:00+01:00"},{date:"2026-12-28",slot:"mattina",verifiedAt:"2026-12-28T06:00:00+01:00"},{date:"2026-12-28",slot:"giorno",verifiedAt:"2026-12-28T11:00:00+01:00"}]);
assert.equal(ctx.choose("overnight",Date.parse("2026-12-28T06:30:00+01:00")),null);
assert.equal(ctx.choose("mattina",Date.parse("2026-12-28T11:30:00+01:00")).slot,"mattina");
assert.equal(ctx.choose("sera",Date.parse("2026-12-28T20:30:00+01:00")).slot,"giorno");
assert.equal(ctx.choose("overnight",Date.parse("2026-12-29T00:00:00+01:00")),null);
console.log("OK scelta edizioni e nessun video di ieri");