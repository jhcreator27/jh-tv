const fs=require('fs'),vm=require('vm'),assert=require('assert');
const s=fs.readFileSync('js/main/01-palinsesto.js','utf8');
const src=s.slice(s.indexOf('const HOURLY_SPOT_SEC'),s.indexOf('function planDay'));
const news=fs.readFileSync('js/main/06-tg-diffusione.js','utf8');
const n= news.slice(news.indexOf('let NEWS_HOURLY_SEEN'),news.indexOf('function newsHourlyPromo'));
const storage=new Map();const ctx=vm.createContext({Math,Set,Date,localStorage:{getItem:k=>storage.get(k)},CH:'news',tgDateKey:d=>d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate(),tgRomeDate:()=>new Date(2026,11,29,12,0)});
vm.runInContext(src+n+';this.parts=themedSegments;this.end=themedEnd;this.schedule=withHourlySpots;this.due=newsHourlyDue;this.mark=k=>NEWS_HOURLY_SEEN=k;',ctx);
const x={t:58,title:'Film',dur:7400,vid:'original',live:false}, y={t:183,title:'Film2',dur:6120,vid:'original2',live:false};
const a=ctx.schedule([x,y]);let f=a.filter(p=>p.vid===x.vid);
assert.equal(f.reduce((n,p)=>n+p.dur,0),x.dur);
assert.equal(f[0].off,0);
for(let i=1;i<f.length;i++){assert.equal(f[i].off,f[i-1].off+f[i-1].dur);assert.equal(Math.round((f[i].t-f[i-1].t)*60),f[i-1].dur+15);}
assert.equal(a.filter(p=>p.promo&&p.t>=0&&p.t<1440).length,24);
const b=a.filter(p=>p.promo&&p.t>=0&&p.t<180);assert.deepEqual(Array.from(b,p=>p.list),['clip:hourly-talk','clip:hourly-wrestling','clip:hourly-batticuore']);
const c=ctx.parts(1438,720);assert.equal(c.reduce((n,p)=>n+p.dur,0),720);assert.equal(c[1].t,1440.25);assert.equal(c[1].off,120);
const live=ctx.schedule([{t:118,dur:1200,live:true,title:'Live'}]);assert.ok(!live.find(p=>p.promo&&p.t===120));
assert.ok(ctx.due({rem:1}));ctx.mark(ctx.due({rem:1}).key);assert.equal(ctx.due({rem:1}),null);
assert.equal(ctx.due({rem:.1},new Date(2026,11,29,13,0)),null);
assert.ok(ctx.due({rem:1},new Date(2026,11,29,13,0)));
storage.set('jh_news_hourly_spot',ctx.due({rem:1},new Date(2026,11,29,13,0)).key);assert.equal(ctx.due({rem:1},new Date(2026,11,29,13,0)),null);
ctx.CH='jhtv';assert.equal(ctx.due({rem:1}),null);
const slotSrc=s.slice(s.indexOf('function slot()'),s.indexOf('let selDay='));
const slotCtx=vm.createContext({CH:'azione',PAL:f.map(p=>['',p.title,'',p.vid,'',p.t,p.dur,0,p.off]),Math,Date,tgRomeDate:()=>new Date(2026,11,29,1,0,15),isFilmTheme:()=>true,isSpot:()=>false,hhmm:x=>String(x),tgOffset:p=>p[8]||0});
vm.runInContext(slotSrc+';this.current=slot;',slotCtx);
const resumed=slotCtx.current();assert.equal(resumed.mediaOff,120);assert.equal(resumed.p[1],x.title); // Italy 01:00:15 exactly at end of promo, film started at 00:58
slotCtx.tgRomeDate=()=>new Date(2026,11,29,1,0,20);assert.equal(slotCtx.current().mediaOff,125);
assert.ok(s.includes('isFilmTheme(CH))?tgRomeDate():new Date()'));
const gfx=fs.readFileSync('js/main/06-grafiche-news.js','utf8');assert.ok(gfx.includes('0:s.mediaOff'));assert.ok(s.includes('mediaOff:tgOffset(p)+'));
// La coda del giorno seguente appartiene solo all'ultimo film reale.
const late=ctx.schedule([{t:1438,title:'Ultimo film',dur:6110,vid:'late',live:false}]);
const lastFilmEnd=Math.max(...late.filter(p=>p.vid==='late').map(p=>p.t+p.dur/60));
assert.ok(late.some(p=>p.promo&&p.t===1440));
assert.ok(late.every(p=>!p.promo||p.t<Math.max(1440,lastFilmEnd)));
assert.equal(late.filter(p=>p.promo&&p.t>=0&&p.t<1440).length,24);
assert.equal(late.filter(p=>p.vid==='late').reduce((n,p)=>n+p.dur,0),6110);
console.log('OK: 24 spots/day rotating, uninterrupted duration and offsets, midnight exact resume, live skip, news hourly and no generalist.');
