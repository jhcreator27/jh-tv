process.env.TZ='Europe/Rome';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const file=p=>fs.readFileSync(p,'utf8');
const context=vm.createContext({Date,Intl,Math,URLSearchParams,console,window:{},location:{search:''},localStorage:{getItem:()=>null},setInterval:()=>{},setTimeout:()=>{},csv:file('tests/fixtures/libreria-reale.csv'),ARTS:[],easter:y=>new Date(y,3,1),stExtra:it=>/document|report/i.test((it.cats||[]).join(',')+' '+(it.f||''))});
vm.runInContext(file('js/jhtv-talk.js'),context);
vm.runInContext([`const recoveryEpisodes={};const JHTalk={forDate:d=>recoveryEpisodes[d]||null,canAir:window.JHTalk.canAir,playoutPadding:window.JHTalk.playoutPadding};this.recoveryEpisodes=recoveryEpisodes;`,file('js/jhtv-colonne.js'),file('js/main/01-informazione.js'),file('js/main/01-palinsesto.js'),`LIB=parseLib(parseCSV(csv));LIBSIG=JSON.stringify(LIB);AUTO=true;AUTO_NEXT=true;this.lib=LIB;this.build=(d,ch)=>buildToday(new Date(d+'T12:00:00'),ch);this.allowed=jhCinemaAllowed;this.order=jhCinemaGenreOrder;this.insert=tgInsertWindows;`].join('\n'),context);
const d=new Date(2026,11,30,12),prior=new Date(2026,11,29,12),doc={f:'documentari e report',tipo:'normale',dir:'Da verificare',cats:['Documentari']};
assert.ok(context.allowed(doc,prior));assert.ok(!context.allowed(doc,d));assert.ok(context.allowed({...doc,tipo:'originals'},d));assert.ok(context.allowed({...doc,dir:'Produzione propria'},d));assert.ok(!context.allowed({f:'ragazzi e giovani',cats:['Documentari']},d));
assert.equal(new Set(context.order(20820)).size,4);assert.ok(context.order(20820).includes('Film cristiani'));
const catalog=new Map(context.lib.map(x=>[x.vid,x]));
for(const day of ['2026-12-30','2027-01-02','2027-01-03','2027-01-04','2027-01-05','2027-01-07']){
 const rows=context.build(day,'jhtv');const starts=rows.filter(p=>p[5]>=0&&!p[8]&&catalog.has(p[3])&&!p[7]);assert.ok(starts.length>5);
 const docs=starts.filter(p=>!context.allowed(catalog.get(p[3]),new Date(day+'T12:00:00')));assert.equal(docs.length,0,day+' documentari esterni');
 for(let i=1;i<rows.length;i++)if(rows[i-1][5]>=0)assert.ok(rows[i-1][5]+rows[i-1][6]/60<=rows[i][5]+0.02,day+' sovrapposizione');
 assert.ok(rows.some(p=>p[4]==='tg:sera'&&p[5]===1200));
}
const film=['','Film','','testfilmvid','',0,10800,0],live=['','Live','','testlivevid','',40,1200,1];
const rows=context.insert([film,live],[{id:'mattina',start:30,min:3,title:'TG'}],true);const segments=rows.filter(p=>p[3]===film[3]);assert.equal(segments.reduce((n,p)=>n+p[6],0),10800);for(let i=1;i<segments.length;i++)assert.equal(segments[i][8],segments[i-1][8]+segments[i-1][6]);assert.equal(rows.find(p=>p[7])[5],40);
console.log('OK cinema: filtro documentari in tutte le fasce, rotazione generi, finestre TG, film intero e offset dopo diretta.');
// Recupero Talk #3: la Libreria reale deve conservare il pubblico già andato
// in onda, mantenere TG fissi e riprendere esattamente il film interrotto.
const data=JSON.parse(file('media/talk/episodes.json'));
for(const ep of data.episodes)context.recoveryEpisodes[ep.date]=ep;
const day='2026-12-30',ep3=context.recoveryEpisodes[day];
delete ep3.recoveryAt;delete ep3.recoveryRetryAt;ep3.firstTvCompletedAt=null;
const snapshot=rows=>JSON.parse(JSON.stringify(rows));
const prefix=(rows,cut)=>snapshot(rows.filter(p=>Math.round(p[5]*60)<cut).map(p=>[p[1],p[3],Math.round(p[5]*60),Math.min(p[6],cut-Math.round(p[5]*60)),p[8]]));
const beforeRecovery=context.build(day,'jhtv'),newsBefore=snapshot(context.build(day,'news')),themes=['azione','avventura','commedia','animazione'].map(ch=>snapshot(context.build(day,ch)));
ep3.recoveryAt='2026-12-30T11:33:00Z';
const recovery=context.build(day,'jhtv'),cut=753*60,end=cut+ep3.duration;
assert.deepEqual(prefix(recovery,cut),prefix(beforeRecovery,cut),'palinsesto prima delle 12:33 invariato');
assert.deepEqual(Array.from(recovery.filter(p=>String(p[4]).startsWith('talk:')),p=>[p[5],p[6],p[8]]),[[450,1986,0],[753,1986,0]]);
assert.deepEqual(snapshot(context.build(day,'news')),newsBefore);
['azione','avventura','commedia','animazione'].forEach((ch,i)=>assert.deepEqual(snapshot(context.build(day,ch)),themes[i]));
const slot=recovery.findIndex(p=>String(p[4]).startsWith('talk:')&&p[5]===753);
const oldAfter=beforeRecovery.find(p=>p[5]===753),resumed=recovery[slot+1];
assert.equal(resumed[3],oldAfter[3]);assert.equal(resumed[8],oldAfter[8]);assert.equal(Math.round(resumed[5]*60),end);
function assertContinuousFilms(rows){
 for(let i=1;i<rows.length;i++)assert(rows[i-1][5]+rows[i-1][6]/60<=rows[i][5]+.02,'overlap: '+rows[i][1]);
 const lastEnd=new Map();
 for(const p of rows.filter(p=>p[3]&&p[6]>=1&&!p[7]&&catalog.has(p[3])&&p[1]!=='Pubblicità')){
  const offset=p[8]||0;if(offset&&lastEnd.has(p[3]))assert.equal(offset,lastEnd.get(p[3]),p[1]+' film offset');
  lastEnd.set(p[3],offset+p[6]);
 }
}
assertContinuousFilms(recovery);
ep3.firstTvCompletedAt='2026-12-30T12:06:07Z';
const completed=context.build(day,'jhtv');
assertContinuousFilms(completed);
assert.deepEqual(Array.from(completed.filter(p=>String(p[4]).startsWith('talk:')),p=>[p[5],p[6],p[8]]),[[450,1986,0],[753,1986,0],[1203,1986,0],[1385,1986,0]]);
// Il ricalcolo riempitivi può aggiungere un contenuto breve in un buco passato,
// ma non deve rimuovere o cambiare nessuna riga già presente prima del recupero.
const completedPrefix=prefix(completed,end).map(p=>JSON.stringify(p));
for(const p of prefix(recovery,end))assert(completedPrefix.includes(JSON.stringify(p)),p[0]+' riga precedente alterata');
assert.deepEqual(Array.from(context.build(day,'news').filter(p=>String(p[4]).startsWith('talk:')),p=>p[5]),[1260]);
for(const rows of [recovery,completed])assert.deepEqual(Array.from(rows.filter(p=>String(p[4]).startsWith('tg:')&&[420,750,1200,1380].includes(p[5])),p=>p[5]),[420,750,1200,1380]);
console.log('OK recupero #3 su Libreria reale: pregresso invariato, 12:33, rientro film esatto, nessuna sovrapposizione, TG e canali tematici invariati, repliche dopo conferma.');
// Il secondo recupero non riscrive il primo e deve conservare il pregresso
// effettivamente programmato, oltre a riservare 15s senza perdere film.
ep3.firstTvCompletedAt=null;ep3.recoveryRetryAt='2026-12-30T19:03:00Z';
const retry=context.build(day,'jhtv'),retryCut=1203*60,retryEnd=retryCut+ep3.duration+15;
assertContinuousFilms(retry);
const retryPrefix=prefix(retry,retryCut).map(p=>JSON.stringify(p));
for(const p of prefix(recovery,retryCut))assert(retryPrefix.includes(JSON.stringify(p)),p[0]+' riga precedente alterata dal secondo recupero');
assert.deepEqual(Array.from(retry.filter(p=>String(p[4]).startsWith('talk:')),p=>[p[5],p[6],p[8]]),[[450,1986,0],[753,1986,0],[1203,2001,0]]);
const retrySlot=retry.findIndex(p=>String(p[4]).startsWith('talk:')&&p[5]===1203);
const oldEvening=recovery.find(p=>p[5]===1203),afterRetry=retry[retrySlot+1];
assert.equal(afterRetry[3],oldEvening[3]);assert.equal(afterRetry[8],oldEvening[8]);assert.equal(Math.round(afterRetry[5]*60),retryEnd);
assert.deepEqual(snapshot(context.build(day,'news')),newsBefore);
['azione','avventura','commedia','animazione'].forEach((ch,i)=>assert.deepEqual(snapshot(context.build(day,ch)),themes[i]));
console.log('OK secondo recupero #3 su Libreria reale: margine 15s, pregresso preservato e ripresa film esatta, News e tematici invariati.');
// Regressione sul foglio reale: le intestazioni illustrative contengono la
// parola «automatico» ma non sono un valore di configurazione.
const settingsSource=file('js/main/02-community-app.js');
context.settingsCSV='"Impostazione","Valore"\n"Palinsesto automatico (SÌ / NO)","SÌ"\n"PALINSESTO AUTOMATICO A ROTAZIONE",""\n"Con «Palinsesto automatico» su SÌ, crea il palinsesto",""';
context.fetch=async()=>({ok:true,text:async()=>context.settingsCSV});context.refreshPal=()=>{};
vm.runInContext(settingsSource.slice(settingsSource.indexOf('async function loadSettings(){'),settingsSource.indexOf('try{const sv=localStorage.getItem("jh_list")'))+'\nthis.settings=loadSettings;this.modeFor=autoFor;',context);
(async()=>{await context.settings();assert.equal(context.modeFor(prior),false);assert.equal(context.modeFor(d),true);context.settingsCSV=context.settingsCSV.replace('"SÌ"','"NO"');await context.settings();assert.equal(context.modeFor(d),false);console.log('OK Regia: solo la cella esplicita decide la rotazione futura; istruzioni ignorate e modalità manuale rispettata.');})().catch(err=>{console.error(err);process.exitCode=1;});
