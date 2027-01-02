const assert = require("node:assert/strict");
const fs=require("node:fs"), vm=require("node:vm");
process.env.TZ="Europe/Rome";
const s=fs.readFileSync("js/main/01-palinsesto.js","utf8");
const ctx=vm.createContext({Date,Math,Number,ADULT_FROM:1350,HOURLY_SPOT_SEC:15,hourlyAsset:()=>({title:"Promo",list:"clip:hourly-test",sec:15}),hhmm:m=>[Math.floor(m/60),m%60].map(n=>String(n).padStart(2,"0")).join(":")});
vm.runInContext(s.slice(s.indexOf("const CRIME_SLATE"),s.indexOf("function buildTodayBase"))+";this.plan=crimePlan;",ctx);
const good={title:"Inchiesta",vid:"OWN_VIDEO",cats:["Crime"],on:true,dir:"Produzione propria",dur:274,tipo:"normale"};
const invalid=[{...good,vid:"UNKNOWN",dir:"Da verificare"},{...good,vid:"EMPTY",dir:""},{...good,vid:"NO",dir:"Negato"},{...good,vid:"NONCRIME",cats:["Commedia"]},{...good,vid:"CREATOR",src:"creator"},{...good,vid:"INACTIVE",on:false},{...good,vid:"FUTURE",pub:"7/1/2027"}];
const date=new Date(2027,0,2,12);
function check(rows){let t=0;for(const p of rows){assert.ok(Math.abs(p[5]*60-t)<1e-7,"non contiguo "+p[1]);assert.ok(p[6]>0);t+=p[6];}assert.equal(t,86400);}
let rows=ctx.plan(date,[good,...invalid]);check(rows);
assert.ok(rows.some(p=>p[3]===good.vid));
assert.ok(rows.filter(p=>p[3]).every(p=>p[3]===good.vid&&p[6]===274));
assert.ok(rows.some(p=>p[4]==="slate:crime"));
assert.ok(rows.filter(p=>p[3]).every(p=>p[2].includes("Replica")));
assert.equal(JSON.stringify(rows),JSON.stringify(ctx.plan(date,[good,...invalid])));
check(ctx.plan(date,invalid));assert.ok(ctx.plan(date,invalid).every(p=>!p[3]));
rows=ctx.plan(date,[{...good,tipo:"adulti"}]);check(rows);assert.ok(rows.some(p=>p[3]));assert.ok(rows.filter(p=>p[3]).every(p=>p[5]+p[6]/60<=420||p[5]>=1350));
console.log("OK JH Crime: diritti, giorni, fasce, continuità, replica dichiarata");
