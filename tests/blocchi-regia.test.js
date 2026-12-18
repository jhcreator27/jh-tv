process.env.TZ="Europe/Rome";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),test=require("node:test");
const source=fs.readFileSync(require("node:path").join(__dirname,"../js/jhtv-main.js"),"utf8");
const part=(first,last)=>{const a=source.indexOf(first);return source.slice(a,source.indexOf(last,a))};
const ctx=vm.createContext({Date,Math,console,JH3_START:new Date(2026,11,14,12),T:[],isXmasDay:()=>false,isEasterDay:()=>false,hhmm:x=>String(x),JH_LIST:"fallback",KIDQ:["ragazzi e giovani","nerd"],ADULT_FROM:1350,THEMES:{1:["Lunedì Dramma",/dramm/i],2:["Martedì Thriller",/thriller/i],3:["Mercoledì Azione",/azione/i],4:["Giovedì Commedia",/commedia/i],5:["Venerdì Famiglia",/famiglia/i]},c5:m=>Math.ceil(m/5)*5});
vm.runInContext(part("const CATS=","const CATN")+part("const DYN_START=","let JH3=null")+part("function jh3Day(","function jh3Items(")+
'this.parse=parseBlockRows;this.history=(rows)=>displayBlockHistory(collectBlockHistory(rows));this.pick=getCategoryForBlock;this.plan=jh3Day;this.install=rows=>{JH_BLOCKS=parseBlockRows(rows)};',ctx);
const head=["Data","Mattina","Mezzogiorno","Pomeriggio","Prima serata","Registrato il"];
const row=(day,cel="",logged="2026-12-18")=>[day,"","","",cel,logged];
const d=(str)=>new Date(str+"T12:00:00");
const state=(items)=>({items,ser:[],apx:[],hist:{}});
const film=(key,q,gen,extra={})=>({key,q,c:gen,pub:-1e9,it:{title:key,vid:key,sub:"",dur:4800,gen,tipo:"normale",...extra}});
test("regole da Google: solo date future rispetto alla registrazione, giorni protetti invariati",()=>{
 const m=ctx.parse([head,row("2026-12-19","Azione"),row("2026-12-20","Fantasy"),row("2026-12-25","Azione"),row("2026-12-26","Azione"),row("2026-12-21","Azione","2026-12-21"),row("2026-12-22","NoSuchGenre")]);
 assert.equal(m.size,1);assert.equal(m.get("2026-12-19").values[3],"Azione");
 assert.equal(ctx.parse([["X"]]),null);
});
test("una riga successiva può aggiornare il genere o ripristinare Automatico",()=>{
 const m=ctx.parse([head,row("2026-12-21","Azione"),row("2026-12-21","Fantasy","2026-12-19"),row("2026-12-22","Azione"),row("2026-12-22","Automatico","2026-12-19")]);
 assert.equal(m.get("2026-12-21").values[3],"Fantasy");assert.equal(m.has("2026-12-22"),false);
});
test("il genere pubblicato cambia un passaggio di prima serata senza alterare gli altri blocchi prima della fascia",()=>{
 const films=[film("Action", "editorial", "Azione"),film("Adults", "editorial","Azione",{tipo:"adulti"}),film("Doc", "documentari e report","Documentari")];
 ctx.install([head]);const b=ctx.plan(d("2026-12-19"),state(films));
 ctx.install([head,row("2026-12-19","Azione")]);const a=ctx.plan(d("2026-12-19"),state(films));
 assert(!b.some(x=>x.vid==="Action"));assert(a.some(x=>x.vid==="Action"&&x.t>=1170&&x.t<1410));assert(!a.some(x=>x.vid==="Adults"));
 assert.equal(JSON.stringify(a.filter(x=>x.t<1170)),JSON.stringify(b.filter(x=>x.t<1170)));
});
test("se non ci sono titoli adatti resta la normale rotazione",()=>{
 const films=[film("Fantasy","film fantasy","Fantasy"),film("Doc","documentari e report","Documentari")];
 ctx.install([head]);const before=ctx.plan(d("2026-12-19"),state(films));
 ctx.install([head,row("2026-12-19","Azione")]);const after=ctx.plan(d("2026-12-19"),state(films));
 assert.equal(JSON.stringify(before),JSON.stringify(after));
});
test("lo storico distingue la versione corrente dalle precedenti",()=>{
 const h=ctx.history([head,row("2026-12-19","Azione","2026-12-17"),row("2026-12-19","Fantasy"),row("2026-12-21","Commedia")]);
 assert.equal(h[0].day,"2026-12-21");assert.equal(h[1].values[3],"Fantasy");assert.equal(h[1].latest,true);assert.equal(h[2].latest,false);
});
