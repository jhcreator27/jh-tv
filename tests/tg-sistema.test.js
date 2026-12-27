process.env.TZ="Europe/Rome";
const fs=require("fs"),vm=require("vm"),assert=require("assert");
const src=fs.readFileSync("js/main/01-informazione.js","utf8");
const ctx=vm.createContext({Date,Intl,Math,Number,Array,Object,Set,console});
vm.runInContext(src+"\nthis.insert=tgInsertWindows;this.news=tgNewsSchedule;this.rome=tgRomeDate;this.tg=tgIs;this.off=tgOffset;",ctx);
const p=(title,t,dur,live=0)=>["",title,"","abc","",t,dur,live];
const result=ctx.insert([p("A",0,6*3600),p("B",360,5*3600),p("C",660,7*3600),p("D",1080,6*3600)]);
const tg=result.filter(ctx.tg);
assert.deepEqual(Array.from(tg,x=>[x[5],x[6]]),[[420,7200],[750,180],[1200,180],[1380,300]]);
for(const x of tg){const i=result.indexOf(x);const before=result[i-1],after=result[i+1];if(before&&after&&before[1]===after[1]){assert.equal(before[5]+before[6]/60,x[5]);assert.equal(after[5],x[5]+x[6]/60);assert.equal(ctx.off(after),ctx.off(before)+before[6]);}}
const b=result.filter(x=>x[1]==="B");assert.equal(b[0][5],360);assert.equal(b[0][6],3600);assert.equal(b[1][5],540);assert.equal(b[1][8],3600);assert.equal(b[2][5],753);assert.equal(b[2][8],16200);
for(let i=1;i<result.length;i++)assert.ok(result[i-1][5]+result[i-1][6]/60<=result[i][5]+1e-7,"overlap");
const news=ctx.news();assert.equal(news.length,96);assert.equal(news[0][5],0);assert.equal(news.at(-1)[5]+news.at(-1)[6]/60,1440);
const lr=ctx.insert([p("A",0,43200),p("Live",720,1200,1),p("B",740,42000)]);
assert.equal(lr.find(x=>x[1]==="Live")[5],720);
assert.equal(ctx.rome(new Date("2026-12-27T06:00:00Z")).getHours(),7);
console.log("OK TG: 4 finestre, 7:00–9:00, offset riprese, nessuna sovrapposizione, dirette orarie, rotazione 24h, ora Roma");
