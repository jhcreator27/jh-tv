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
const external=[
 ["KFZrOQ0jH5g",1904,"Nova Lectio","doc"],["ncCFgzu4U40",4042,"il Punto Economico","doc"],["GmTKDWLpC1g",2120,"il Punto Economico","doc"],["gOVWCyx_L2M",3397,"Best Documentary","doc"],["lfFjJf_4jW8",3106,"Best Documentary","doc"],["Rtd7TeT2U0Q",2255,"Nova Lectio","doc"],
 ["hNd5lbsF6C8",6639,"Cinema FilmIsNow","film"],["uIl5rnNYh6A",5781,"Cinema FilmIsNow","film"],["IqPg6o1B2AE",5634,"Film&Clips","film"],["3Yp5lEeW8f0",5773,"Cinema FilmIsNow","film"],["XfWjBWCTcvY",5206,"Film&Clips","film"],["xVFEHSFl6po",7202,"Cinema FilmIsNow","film"],["eCoUuMwxZUc",6224,"Moviedome IT","film"]
];
const pool=[good,...invalid,...external.map(([vid])=>({...good,vid,dir:"Da verificare",dur:60}))];const week=new Set();
for(let i=0;i<7;i++){const day=new Date(2027,0,2+i,12),rows=ctx.plan(day,pool);check(rows);assert.ok(rows.every(p=>!String(p[4]).startsWith("clip:")));for(const p of rows){const ext=external.find(e=>e[0]===p[3]);if(!ext)continue;week.add(p[3]);assert.equal(p[6],ext[1]);assert.ok(p[2].includes("YouTube · "+ext[2]));if(ext[3]==="film")assert.ok(p[5]+p[6]/60<=420||p[5]>=(p[3]==="IqPg6o1B2AE"?1410:1350));}}
assert.equal(week.size,external.length);
console.log("OK JH Crime: sette giorni, 13 embed editoriali, fasce, durata ufficiale, senza spot");
