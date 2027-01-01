/* JH TALK SHOW — motore reale di palinsesto e validazione del manifesto, senza rete. */
process.env.TZ="Europe/Rome";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const ctx=vm.createContext({Date,Intl,Math,Number,Array,Object,Set,console,isSpot:()=>false,dnum:d=>Math.floor(d/864e5),URL,window:{},document:{readyState:"loading",addEventListener(){}}});
vm.runInContext(read("js/jhtv-talk.js")+"\nthis.validate=window.JHTalk.validate;",ctx);
const raw=(date,duration,at)=>({id:date+"-quotidiano",date,title:"La giornata",description:"Approfondimento",duration,status:"published",url:"https://jhtv.eu/media/talk/"+date+"-quotidiano.mp4",publishedAt:at,verifiedAt:at,sources:[{title:"Fonte",url:"https://www.comune.palermo.it/"}]});
const validTime="2026-12-28T03:30:00Z",now=Date.parse("2026-12-28T12:00:00Z");
const baseEp=raw("2026-12-28",2137,validTime);
const manifest=episodes=>({version:1,updatedAt:validTime,episodes});
assert.equal(ctx.validate(manifest([baseEp]),now).episodes.length,1);
assert.equal(ctx.validate(manifest([{...baseEp,url:"media/talk/2026-12-28-test.mp4"}]),now).episodes[0].url,"./media/talk/2026-12-28-test.mp4");
assert.equal(ctx.validate(manifest([{...baseEp,url:"https://jhtv.eu/talk-archive/2026-12-28-test.mp4"}]),now).episodes.length,1);
for(const bad of [{duration:1799},{duration:3601},{duration:2300.5},{url:"https://other.example/video.mp4"},{url:"https://jhtv.eu/media/tg/test.mp4"},{url:"https://jhtv.eu/media/talk/not-video.html"},{sources:[]},{status:"draft"},{verifiedAt:"invalid"}])assert.equal(ctx.validate(manifest([{...baseEp,...bad}]),now).episodes.length,0);
assert.equal(ctx.validate(manifest([baseEp,{...baseEp,id:baseEp.date+"-seconda"}]),now).episodes.length,1);
{const ch=c=>JSON.parse(JSON.stringify(ctx.validate(manifest([{...baseEp,chapters:c}]),now).episodes[0].chapters));
assert.deepEqual(ch(undefined),[]);assert.deepEqual(ch("x"),[]);
assert.deepEqual(ch([{t:5,title:"Uno"},{t:3,title:"Indietro"},{t:9.5,title:"Mezzo"},{t:60,title:""},{t:90,title:"Due"},{t:9999,title:"Fuori"},null]),[{t:5,title:"Uno"},{t:90,title:"Due"}]);
const vero=JSON.parse(read("media/talk/episodes.json")),letto=ctx.validate(vero,Date.parse(vero.updatedAt)+1e3);
for(const e of vero.episodes)if(e.chapters)assert.equal(letto.episodes.find(x=>x.id===e.id).chapters.length,e.chapters.length,"capitoli scartati: "+e.id);
// gli orari scritti nella pagina sono quelli del palinsesto
const pag=JSON.parse(/ORARI=(\[\[.*?\]\])/.exec(read("js/jhtv-talk-pagina.js"))[1]),inf=read("js/main/01-informazione.js");
assert.deepEqual(pag.filter(x=>x[1]==="jhtv").map(x=>x[0]),[.../TALK_PRINCIPAL=\[(.*?)\]/.exec(inf)[1].matchAll(/start:(\d+)/g)].map(x=>+x[1]));
assert.deepEqual(pag.filter(x=>x[1]==="news").map(x=>x[0]),[1260]);}
vm.runInContext(`
const episodes={};const JHTalk={forDate:d=>episodes[d]||null,canAir:window.JHTalk.canAir};const CH="jhtv";
let holiday=false;const specialName=(d,ch)=>holiday&&d.getDate()===29?"Speciale":""; 
const buildTodayBase=(d,ch)=>Array.from({length:12},(_,i)=>["",ch+" film "+i,"",ch+"-video"+i,"",i*120,7200,0]);
`+read("js/main/01-informazione.js")+"\nthis.ep=episodes;this.build=buildToday;this.windows=editorialWindowsFor;this.base=buildTodayBase;this.news=tgNewsSchedule;this.isTalk=talkIs;this.isTG=tgIs;this.film=tgFilm;this.setHoliday=v=>holiday=v;",ctx);
const date=new Date(2026,11,28),tomorrow=new Date(2026,11,29);
const list=x=>JSON.parse(JSON.stringify(x));
const starts=(L,pred)=>list(L.filter(pred).map(x=>[x[5],x[6],x[8]]));
const noOverlap=L=>{for(let i=1;i<L.length;i++)assert.ok(L[i-1][5]+L[i-1][6]/60<=L[i][5]+1e-6,"Sovrapposizione: "+L[i][1])};
assert.deepEqual(starts(ctx.build(date,"jhtv"),ctx.isTalk),[]);
assert.equal(ctx.build(date,"news").length,96);
for(const d of [1800,2137,3600]){
 ctx.ep["2026-12-28"]=raw("2026-12-28",d,validTime);
 const main=ctx.build(date,"jhtv"),news=ctx.build(date,"news"),next=ctx.build(tomorrow,"jhtv");
 assert.deepEqual(starts(main,ctx.isTalk),[[450,d,0],[753,d,0],[1203,d,0],[1385,d,0]]);
 assert.deepEqual(starts(news,ctx.isTalk),[[1260,d,0]]);
 assert.deepEqual(starts(main,x=>ctx.isTG(x)&&[420,750,1200,1380].includes(x[5])),[[420,1800,0],[750,180,0],[1200,180,0],[1380,300,0]]);
 [main,news,next].forEach(noOverlap);
 for(const ch of ["azione","avventura","commedia","animazione"])assert.deepEqual(list(ctx.build(date,ch)),list(ctx.base(date,ch)));
 const morning=main.filter(x=>x[5]>=420&&x[5]<540);assert.ok(morning.every(x=>ctx.isTalk(x)||ctx.isTG(x)));
 let end=420;for(const p of morning){assert.ok(Math.abs(p[5]-end)<1e-6);end=p[5]+p[6]/60}assert.ok(Math.abs(end-540)<1e-6);
 for(let i=0;i<main.length;i++){const p=main[i];if(!ctx.isTalk(p))continue;const before=main.slice(0,i).reverse().find(x=>x[3]),after=main.slice(i+1).find(x=>x[3]);if(before&&after&&before[3]===after[3])assert.equal(after[8],before[8]+before[6])}
 if(d===3600){assert.deepEqual(starts(next,ctx.isTalk),[[0,300,3300]]);const before=main.slice().reverse().find(x=>x[3]),after=next.find(x=>x[3]);assert.equal(after[3],before[3]);assert.equal(after[8],before[8]+before[6]);assert.equal(after[5],5);
 ctx.setHoliday(true);const special=ctx.build(tomorrow,"jhtv");assert.deepEqual(starts(special,ctx.isTalk),[[0,300,3300]]);noOverlap(special);ctx.setHoliday(false)}
 else assert.deepEqual(starts(next,ctx.isTalk),[]);
 assert.deepEqual(starts(ctx.build(tomorrow,"news"),ctx.isTalk),[]);
}
// Solo recupero inaugurale: ingresso naturale alle 09:00, dopo l'intero TG Mattina.
ctx.ep["2026-12-28"]=raw("2026-12-28",2336,"2026-12-28T07:22:16Z");
const recupero=ctx.build(date,"jhtv");
assert.deepEqual(starts(recupero,ctx.isTalk),[[540,2336,0],[753,2336,0],[1203,2336,0],[1385,2336,0]]);
assert.deepEqual(starts(recupero,x=>ctx.isTG(x)&&x[5]>=420&&x[5]<540),[[420,1800,0],[450,1800,0],[480,1800,0],[510,1800,0]]);
const first=recupero.find(x=>x[5]===540),idx=recupero.indexOf(first);
assert.ok(ctx.isTG(recupero[idx-1]));
const before=recupero.slice(0,idx).reverse().find(x=>x[3]),after=recupero[idx+1];
assert.ok(after[3]);
assert.ok(Math.abs(after[5]-(540+2336/60))<1e-6);
assert.equal(after[3],before[3]);
assert.equal(after[8],before[8]+before[6]);
assert.deepEqual(starts(recupero,x=>ctx.isTG(x)&&[420,750,1200,1380].includes(x[5])),[[420,1800,0],[750,180,0],[1200,180,0],[1380,300,0]]);
assert.deepEqual(starts(ctx.build(date,"news"),ctx.isTalk),[[1260,2336,0]]);
noOverlap(recupero);
ctx.ep["2026-12-29"]=raw("2026-12-29",2336,"2026-12-29T07:22:16Z");
assert.deepEqual(starts(ctx.build(tomorrow,"jhtv"),ctx.isTalk),[[753,2336,0],[1203,2336,0],[1385,2336,0]]);
delete ctx.ep["2026-12-29"];
ctx.ep["2026-12-28"]=raw("2026-12-28",2336,"2026-12-28T08:00:01Z");
assert.deepEqual(starts(ctx.build(date,"jhtv"),ctx.isTalk),[[753,2336,0],[1203,2336,0],[1385,2336,0]]);
ctx.ep["2026-12-28"]=raw("2026-12-28",1800,"2026-12-28T11:00:00Z");
assert.deepEqual(starts(ctx.build(date,"jhtv"),ctx.isTalk),[[753,1800,0],[1203,1800,0],[1385,1800,0]]);
ctx.ep["2026-12-28"]=raw("2026-12-28",1800,"2026-12-28T20:05:00Z");
assert.deepEqual(starts(ctx.build(date,"jhtv"),ctx.isTalk),[[1385,1800,0]]);
assert.deepEqual(starts(ctx.build(date,"news"),ctx.isTalk),[]);
console.log("OK JH TALK: quattro finestre, 21:00 News, durata esatta, mattino continuo, coda 00:05, ripresa film, nessuna replica errata, manifesto/diritti URL, altri canali invariati");

// La nuova identità è opzionale e confinata alle nuove edizioni realmente montate.
const brandDay="2027-01-02",brandAt=brandDay+"T00:00:00Z",brandNow=Date.parse(brandDay+"T01:00:00Z");
const bEp={...raw(brandDay,2784,brandAt),premiereAt:brandDay+"T06:30:00Z",firstTvCompletedAt:null};
const brand=fields=>ctx.validate({version:1,updatedAt:brandAt,episodes:[{...bEp,...fields}]},brandNow).episodes[0];
assert.equal(brand({visualIdentity:"talk-2027"}).visualIdentity,"talk-2027");
assert.equal(brand({visualIdentity:"https://example.test/"}).visualIdentity,undefined);
assert.equal(brand({}).visualIdentity,undefined);
assert.equal(ctx.validate(manifest([{...baseEp,visualIdentity:"talk-2027"}]),now).episodes[0].visualIdentity,undefined);
assert.equal(ctx.window.JHTalk.canAir(brand({visualIdentity:"talk-2027"}),brandDay,450,"jhtv"),true);
assert.equal(ctx.window.JHTalk.canOnDemand(brand({visualIdentity:"talk-2027"}),Date.parse(brandDay+"T20:00:00Z")),false);
console.log("OK identità Talk 2027: versionata, storico preservato, gate invariato");
