process.env.TZ='Europe/Rome';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const file=p=>fs.readFileSync(p,'utf8');
const context=vm.createContext({Date,Intl,Math,URLSearchParams,console,window:{},location:{search:''},localStorage:{getItem:()=>null},setInterval:()=>{},setTimeout:()=>{},csv:file('tests/fixtures/libreria-reale.csv'),ARTS:[],easter:y=>new Date(y,3,1),stExtra:it=>/document|report/i.test((it.cats||[]).join(',')+' '+(it.f||''))});
vm.runInContext([file('js/jhtv-colonne.js'),file('js/main/01-informazione.js'),file('js/main/01-palinsesto.js'),`LIB=parseLib(parseCSV(csv));LIBSIG=JSON.stringify(LIB);AUTO=true;AUTO_NEXT=true;this.lib=LIB;this.build=(d,ch)=>buildToday(new Date(d+'T12:00:00'),ch);this.allowed=jhCinemaAllowed;this.order=jhCinemaGenreOrder;this.insert=tgInsertWindows;`].join('\n'),context);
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
// Regressione sul foglio reale: le intestazioni illustrative contengono la
// parola «automatico» ma non sono un valore di configurazione.
const settingsSource=file('js/main/02-community-app.js');
context.settingsCSV='"Impostazione","Valore"\n"Palinsesto automatico (SÌ / NO)","SÌ"\n"PALINSESTO AUTOMATICO A ROTAZIONE",""\n"Con «Palinsesto automatico» su SÌ, crea il palinsesto",""';
context.fetch=async()=>({ok:true,text:async()=>context.settingsCSV});context.refreshPal=()=>{};
vm.runInContext(settingsSource.slice(settingsSource.indexOf('async function loadSettings(){'),settingsSource.indexOf('try{const sv=localStorage.getItem("jh_list")'))+'\nthis.settings=loadSettings;this.modeFor=autoFor;',context);
(async()=>{await context.settings();assert.equal(context.modeFor(prior),false);assert.equal(context.modeFor(d),true);context.settingsCSV=context.settingsCSV.replace('"SÌ"','"NO"');await context.settings();assert.equal(context.modeFor(d),false);console.log('OK Regia: solo la cella esplicita decide la rotazione futura; istruzioni ignorate e modalità manuale rispettata.');})().catch(err=>{console.error(err);process.exitCode=1;});
