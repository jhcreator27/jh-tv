process.env.TZ='Europe/Rome';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const file=p=>fs.readFileSync(p,'utf8');
const csv=file('tests/fixtures/libreria-reale.csv');
let fixed=new Date('2026-12-29T18:30:30+01:00').getTime();
class D extends Date{constructor(...a){super(...(a.length?a:[fixed]))}static now(){return fixed}}
const c=vm.createContext({Date:D,Intl,Math,URLSearchParams,console,window:{},location:{search:''},localStorage:{getItem:()=>null},setInterval:()=>{},setTimeout:()=>{},csv,ARTS:[],easter:y=>new D(y,3,1),stExtra:it=>/document|report/i.test((it.cats||[]).join(',')+' '+(it.f||''))});
const player=file('js/main/06-grafiche-news.js'),filler=file('js/main/11-home-lista.js'),tp=file('js/main/12-player-epg.js');
// Stesso catalogo e modalità manuale del contesto smoke (Impostazioni e Palinsesto non disponibili).
vm.runInContext([file('js/jhtv-colonne.js'),file('js/main/01-informazione.js'),file('js/main/01-palinsesto.js'),tp.slice(0,tp.indexOf('let tpT=null')),player.slice(player.indexOf('const INT_TIPS='),player.indexOf('let intT=null')),filler.slice(filler.indexOf('const actualSpecialSlate='),filler.indexOf('function stuck(')),filler.slice(filler.indexOf('function filler(){'),filler.indexOf('function promoDue')), 'LIB=parseLib(parseCSV(csv));LIBSIG=JSON.stringify(LIB);AUTO=false;AUTO_NEXT=false;PAL=buildToday(new Date(), "jhtv");this.at=slot;let mode="prog",curKey="",mini="";const tv={classList:{remove(){}},innerHTML:""};const now={textContent:""};const killPlayer=()=>{},sndBtn=()=>"",drawBrk=()=>{},updNow=()=>{},intTick=()=>{},tpTick=()=>{},vmOf=()=>false;this.renderGap=()=>{mode="prog";filler();return {html:tv.innerHTML,label:now.textContent,mode}};'].join('\n'),c);
let s=c.at();assert.equal(s.gap,false);assert.equal(s.p[4],"tg:giorno");assert.equal(s.p[1],"TG Giorno · replica");assert.equal(s.off,30);
for(const [time,selector,description] of [['18:38:00','class="int','LE TRASMISSIONI RIPRENDERANNO ALLE 19:00'],['18:56:00','class="idn tp','alle 19:00']]){
 fixed=new Date('2026-12-29T'+time+'+01:00').getTime();s=c.at();assert.equal(s.gap,true);assert.equal(s.next[0],"19:00");
 const q=c.renderGap();assert.equal(q.mode,'filler');assert.ok(q.html.includes(selector));assert.ok(q.html.includes(description));assert.ok(!/id="ytp"|tg-news-(?:card|video)|mw-broadcast|video class="intro"/.test(q.html));assert.ok(q.label.includes('19:00')); 
}
console.log('OK: fixture risparmio dati: TG 18:30 in onda; alle 18:38 cartello Intervallo e alle 18:56 Tra poco fino al TG delle 19:00, nessun player multimediale in intervallo.');
