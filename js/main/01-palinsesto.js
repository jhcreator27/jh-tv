const esc=s=>String(s).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const JH_YT="UCAQ7OgAP_7bKdudH7Xzt-mQ"; // canale YouTube JH PLAY: va in onda quando una riga non ha un video
const JH_DEFAULT="PLJVc5Cae7nzY";let JH_LIST=JH_DEFAULT; // playlist JH TV: va in onda nelle fasce senza link e se il foglio non è raggiungibile
let JH_COUNT=72;const plSlot=()=>Math.floor(Date.now()/(30*60000));const plIndex=()=>plSlot()%JH_COUNT; // il numero esatto lo legge da YouTube
const REGIA="1k0RfKEsp_eAr22Et5erWKmaRquF-YmmuaOEw4fY2IEc"; // foglio Google "JH TV Regia"
const CSV="https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet=Palinsesto&headers=1";
const GG=["dom","lun","mar","mer","gio","ven","sab"];
const PAL0=[["07:00","Il Vespro · Buongiorno Palermo","Notizie dal territorio",""],["09:00","Il Meglio del Web","Curiosità e trend del giorno",""],["11:00","Officina Mente","Creiamo lavoro",""],["13:00","Il Vespro · Mezzogiorno","Attualità e storie di persone",""],["14:00","Cos'è l'amore?","Risposte e motivazione",""],["16:00","Captain Sicilia","JH Superheroverse",""],["18:00","Dentro la creatività","Storie dietro le idee",""],["20:00","Il Vespro · Sera","L'edizione della sera",""],["20:30","JH Studios Music","Videoclip con la voce di Adriano",""],["21:30","JH Play Doc","Reportage e documentari",""],["23:30","Il Meglio del Web · Notte","Il meglio della giornata",""]];
let PAL=[];
let fromSheet=false;
const toMin=t=>{const m=String(t).match(/(\d{1,2})[:.](\d{2})/);return m?(+m[1])*60+(+m[2]):null};
const hhmm=m=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(Math.floor(m%60)).padStart(2,"0");
function parseCSV(t){const out=[];let row=[],f="",q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===","){row.push(f);f=""}else if(c==="\n"){row.push(f);out.push(row);row=[];f=""}else if(c!=="\r")f+=c}if(f||row.length){row.push(f);out.push(row)}return out}
function listId(u){const m=String(u||"").match(/[?&]list=([\w-]{10,})/);return m?m[1]:""}
function vidId(u){u=String(u||"").trim();if(/^[\w-]{11}$/.test(u))return u;if(/\/playlist\?/.test(u))return "";const m=u.match(/(?:v=|youtu\.be\/|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/);return m?m[1]:""}
function dayMatch(g,d){const w=d.getDay();if(!g||g==="tutti")return true;if(g==="lun-ven")return w>=1&&w<=5;if(g==="sab-dom")return w===0||w===6;return g.split(/[\s,;]+/).includes(GG[w])}
const toSec=t=>{const m=String(t||"").match(/(\d+):(\d{2})(?::(\d{2}))?/);return m?(+m[1])*3600+(+m[2])*60+(+(m[3]||0)):0};
const fmtDur=sec=>{const hh=Math.floor(sec/3600),mm=Math.round(sec%3600/60);return sec?(hh?hh+" h ":"")+(mm?mm+" min":""):""};
let RAW=null;
// ================= PALINSESTO AUTOMATICO A ROTAZIONE (scheda "Libreria") =================
let AUTO=false,AUTO_NEXT=false,LIB=null,AUTO_CACHE={},LIBSIG="",ONLYAUTH=false;
/* ===== Canali: JH TV (generalista) e JH Azione (tematico) ===== */
const CHS={jhtv:{name:"JH TV",sub:"la televisione di JH STUDIOS",url:"./"},azione:{name:"JH Azione",sub:"il canale d'azione di JH TV",url:"./?ch=azione"},news:{name:"JH NEWS",sub:"l'informazione di JH STUDIOS",url:"./?ch=news"},avventura:{name:"JH Avventura",sub:"il canale dell'avventura di JH TV",url:"./?ch=avventura"},animazione:{name:"JH Animazione",sub:"il canale dell'animazione di JH TV",url:"./?ch=animazione"},commedia:{name:"JH Commedia",sub:"il canale della commedia di JH TV",url:"./?ch=commedia"},crime:{name:"JH Crime",sub:"inchieste, documentari e film crime",url:"./?ch=crime"}};
const CHNUM={jhtv:1,azione:2,news:3,avventura:4,animazione:5,commedia:6,crime:7},CHORD=["jhtv","azione","news","avventura","animazione","commedia","crime"];
const CHBADGE={jhtv:"",azione:"AZIONE",news:"NEWS",avventura:"AVVENTURA",animazione:"ANIMAZIONE",commedia:"COMMEDIA",crime:"CRIME"};
const chCls=c=>{c=c||CH;return c==="azione"?" az":c==="news"?" nw":c==="avventura"?" av":c==="animazione"?" an":c==="commedia"?" cm":c==="crime"?" crm":""};
let CH=(()=>{try{const c=new URLSearchParams(location.search).get("ch");return CHORD.includes(c)?c:"jhtv"}catch(e){return"jhtv"}})(),CH2=CH==="jhtv"?"azione":"jhtv",CHNEXT=CHORD[(CHORD.indexOf(CH)+1)%CHORD.length];
const BASE_BUG=CH==="azione"?"img/canali/jh-azione.webp":"logo-bug.png"; const NEWS_BUG="img/canali/jh-news-2027-hd.svg"; const NEWS_TV_BUG="img/canali/jh-news-2027-tvbug.png"; let BUG=CH==="news"?NEWS_BUG:BASE_BUG; // logo di rete in onda: JH Azione ha il suo, il sito resta JH TV
/* ===== Categorie dei contenuti (colonna I della Libreria, una o più separate da virgola) ===== */
const CATS=["Film cristiani","Cortometraggi","Sport","Live e dirette","Azione","Azione e avventura","Avventura","Animazione","Commedia","Crime","Documentari","Drammatico","Famiglia","Fantasy","Storia","Horror","Kids","Korean Drama","Musica","Mistero","Reality","Romantico","Sci-Fi & Fantasy","Fantascienza","Soap Opera","Thriller","Film TV","Guerra","Guerra e politica","Western"];
const CATIC={"Film cristiani":"✝","Cortometraggi":"🎬","Sport":"⚽","Live e dirette":"🔴","Azione":"💥","Azione e avventura":"🧭","Avventura":"🗺️","Animazione":"🎨","Commedia":"😄","Crime":"🕵️","Documentari":"🎥","Drammatico":"🎭","Famiglia":"👨‍👩‍👧","Fantasy":"🧙","Storia":"🏛️","Horror":"👻","Kids":"🧸","Korean Drama":"🇰🇷","Musica":"🎵","Mistero":"🔍","Reality":"📺","Romantico":"❤️","Sci-Fi & Fantasy":"🪐","Fantascienza":"🚀","Soap Opera":"💬","Thriller":"🔪","Film TV":"📼","Guerra":"🎖️","Guerra e politica":"🌍","Western":"🤠"};
const CATN={};CATS.forEach(c=>CATN[c.toLowerCase()]=c);
const CATALIAS={"biblico e fede":"Film cristiani","fede":"Film cristiani","cristiano":"Film cristiani","cristiani":"Film cristiani","arti marziali":"Azione","poliziesco":"Crime","biografico":"Storia","docuserie":"Documentari","documentario":"Documentari","serie":"Soap Opera","serie tv":"Soap Opera","cortometraggio":"Cortometraggi","corto":"Cortometraggi","corti":"Cortometraggi","natale":"Famiglia","sci-fi":"Fantascienza","scifi":"Fantascienza","kdrama":"Korean Drama","k-drama":"Korean Drama","live":"Live e dirette","diretta":"Live e dirette","dirette":"Live e dirette","ragazzi":"Kids","bambini":"Kids","giallo":"Mistero","musicale":"Musica","romantica":"Romantico","drammatica":"Drammatico","dramma":"Drammatico"};
function catParse(s,it){const out=[];String(s||"").split(/\s*[,;|]\s*/).forEach(x=>{x=x.trim().toLowerCase();if(!x)return;const c=CATN[x]||CATALIAS[x];if(c&&!out.includes(c))out.push(c)});
 if(!out.length){const f=it.f||"";if(/news|notizi/.test(f))out.push("Documentari");else{const d={"documentari e report":"Documentari","mattina":"Documentari","ragazzi e giovani":"Kids","fede":"Film cristiani","nerd":"Documentari","film fantasy":"Fantasy"}[f];if(d)out.push(d)}if(it.tipo==="natale"&&!out.includes("Famiglia"))out.push("Famiglia")}
 return out}
let GSEL=new Set();try{GSEL=new Set(JSON.parse(localStorage.getItem("jh_gsel")||"[]").filter(c=>CATS.includes(c)))}catch(e){}
const ACT=/azione|thriller|fantascienza|sci-fi|guerra(?! e politica)|crime|western|avventura/i;
/* JH Avventura: film con la categoria «Avventura» o «Azione e avventura» (o «avventura» nel sottotitolo) */
const ADV=/avventur/i;
/* JH Animazione: film e serie con la categoria «Animazione» o «Cartoon» */
const ANI=/animazion|cartoon|\banime\b/i;
/* JH Commedia: film con la categoria «Commedia» (o «commedia» nel sottotitolo) */
const COM=/commedi/i;
const REGIAM=(()=>{try{return new URLSearchParams(location.search).has("regia")}catch(e){return false}})();
if(REGIAM)window.__regia={lib:()=>LIB,auto:()=>autoFor(tgRomeDate()),build:(d,ch)=>buildToday(d,ch),act:ACT};
function dirOk(d){d=String(d||"").toLowerCase();if(/non autorizzat|bloccat/.test(d))return false;if(!ONLYAUTH)return true;return /propri|autorizzazione|creative|licenz/.test(d)}
const dkey=d=>d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();
const isXmasDay=d=>d.getMonth()===11||(d.getMonth()===0&&d.getDate()<=6);
// Speciale editoriale una tantum, solo sul canale generalista JH TV.
const isXmasSpecial=(d,ch)=>ch==="jhtv"&&d.getFullYear()===2026&&d.getMonth()===11&&(d.getDate()===25||d.getDate()===26);
const XMAS_SLATE="slate:natale";
const isFaithSpecial=(d,ch)=>ch==="jhtv"&&d.getFullYear()===2026&&d.getMonth()===11&&(d.getDate()===24||d.getDate()===27);
// Festività 2026/27: solo il canale generalista, senza toccare la rotazione ordinaria.
const holidaySpecial=(d,ch)=>ch!=="jhtv"?"":(d.getFullYear()===2026&&d.getMonth()===11&&d.getDate()===31)||(d.getFullYear()===2027&&d.getMonth()===0&&d.getDate()===1)?"famiglia":d.getFullYear()===2027&&d.getMonth()===0&&d.getDate()===6?"magia":"";
const HOLIDAY_SLATE="slate:festivita";
const specialName=(d,ch)=>isXmasSpecial(d,ch)?"Speciale Natale":isFaithSpecial(d,ch)?"Speciale Film cristiani":holidaySpecial(d,ch)==="famiglia"?"Speciale Capodanno · Famiglia":holidaySpecial(d,ch)==="magia"?"Speciale Befana · Magia":"";
const isEditorialSpecial=(d,ch)=>!!specialName(d,ch);
const FAITH_SLATE="slate:fede";
const isEasterDay=d=>{const e=easter(d.getFullYear());const x=(new Date(d.getFullYear(),d.getMonth(),d.getDate())-e)/864e5;return x>=-7&&x<=2};
/* Colonne della Libreria lette per NOME intestazione (riga 1), con la regola comune di js/jhtv-colonne.js. */
const LIB_KEYS=["title","sub","link","dur","fascia","tipo","attivo","note","gen","dir","ev","cr","pub","plot","cast","yr"];
let LIBI=null;
function libIdx(rows){const I=jhColIdx(rows[0]||[],JH_COLS.libreria,"Libreria"),m={};LIB_KEYS.forEach((k,n)=>m[k]=I[n]);return m}
function parseLib(rows){const I=LIBI||libIdx(rows);const c=(r,k)=>r[I[k]];
 return rows.slice(1).map((r,i)=>({id:i,title:String(c(r,"title")||"").trim(),sub:String(c(r,"sub")||"").trim(),vid:vidId(c(r,"link")),dur:toSec(c(r,"dur")),f:String(c(r,"fascia")||"").trim().toLowerCase(),tipo:String(c(r,"tipo")||"Normale").trim().toLowerCase(),gen:String(c(r,"gen")||"").trim(),dir:String(c(r,"dir")||"").trim(),ev:/^s[iì]$/i.test(String(c(r,"ev")||"").trim()),on:!/^no$/i.test(String(c(r,"attivo")||"").trim())&&dirOk(c(r,"dir")),note:String(c(r,"note")||"").trim(),cr:String(c(r,"cr")||"").trim(),pub:String(c(r,"pub")||"").trim(),plot:String(c(r,"plot")||"").trim(),cast:String(c(r,"cast")||"").trim(),yr:String(c(r,"yr")||"").trim()})).map(it=>{it.prio=!!(it.ev||it.tipo==="originals"||/anteprima|prima visione|novit[aà]|nuova produzione/i.test(it.note+" "+it.sub));it.cats=catParse(it.gen,it);it.gen=it.cats.join(" · ");return it})
 .filter(x=>x.title&&x.vid&&x.on).map(x=>Object.assign(x,{dur:x.dur||3600}))}
/* Video dei creator (JH STUDIO, da Firebase): entrano in On Demand, categorie, ricerca e suggerimenti come gli altri titoli.
   Non entrano mai nel palinsesto da qui (it.src==="creator"): in TV ci vanno solo se la redazione li aggiunge alla Libreria. */
let EXTRA_LIB=[];
async function loadLib(){try{const r=await fetch("https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet=Libreria&headers=1&t="+Date.now());if(!r.ok)return;const t=await r.text();if(/^\s*</.test(t))return;
 const RR=parseCSV(t);LIBI=libIdx(RR);BLOCKVID=new Set(RR.slice(1).filter(r=>/^no$/i.test(String(r[LIBI.attivo]||"").trim())||!dirOk(r[LIBI.dir])).map(r=>vidId(r[LIBI.link])).filter(Boolean));const L0=parseLib(RR),have=new Set(L0.map(x=>x.vid)),L=L0.concat(EXTRA_LIB.filter(x=>!have.has(x.vid)&&!BLOCKVID.has(x.vid)));const sig=JSON.stringify(L);if(sig===LIBSIG)return;LIBSIG=sig;LIB=L;AUTO_CACHE={};odxBuild(true);if(AUTO||AUTO_NEXT||CH!=="jhtv"||isEditorialSpecial(new Date(),CH))refreshPal();try{renderPal()}catch(e){}try{renderOrig();renderApex();renderOD();if(curPage==="profilo")renderProfile();if(curPage==="associazioni"&&location.hash.startsWith("#associazioni/"))renderAssociations(location.hash.slice(1))}catch(e){}}catch(e){}}
const c5=m=>Math.ceil(m/5)*5,c15=m=>Math.ceil((m-1)/15)*15;
const THEMES={1:["Lunedì Dramma",/drammatic|storia/i],2:["Martedì Thriller",/thriller|azione/i],3:["Mercoledì Commedia",/commedia/i],4:["Giovedì Romantico",/romantic|commedia/i],5:["Venerdì Azione",/azione|fantascienza|thriller/i]};
// Fasce: 07-12 ragazzi e giovani · 12-15 film fantasy · 15-20 documentari e report · 20-23:30 film · 23:30-07 repliche
const W_RAG=[420,720],W_FAN=[720,900],W_DOC=[900,1200],W_FILM=[1200,1410],NIGHT_END=1860,ADULT_FROM=1350; /* tutela minori: «Adulti» (VM 14) solo dopo le 22:30 */
const QMAP={"ragazzi":"ragazzi","ragazzi e giovani":"ragazzi","giovani":"ragazzi","fantasy":"fantasy","film fantasy":"fantasy","documentari":"documentari","documentari e report":"documentari","report":"documentari","film":"film",
 "mattina":"documentari","pomeriggio":"film","prima serata":"film","seconda serata":"film"};
const KIDQ=["ragazzi e giovani","nerd"];
/* pausa fissa tra un film e l'altro sui canali a rotazione (uguale su tutti i dispositivi: il palinsesto non deve dipendere dalla durata dello spot salvata nel browser) */
const BRK_MIN=1;

/* Spot Originals: unico break di 15 secondi all'ora, orario di Roma.
   Sui canali film il palinsesto include i secondi di pubblicità, non li sottrae
   al programma: il tempo di visione è congelato durante questa finestra. */
const HOURLY_SPOT_SEC=15;
const HOURLY_SPOTS=[
 {src:"media/spot/talk.mp4",sec:15,title:"Spot · JH TALK SHOW",list:"clip:hourly-talk"},
 {src:"media/spot/wrestling.mp4",sec:15,title:"Spot · JH WRESTLING SHOW",list:"clip:hourly-wrestling"},
 {src:"media/spot/batticuore.mp4",sec:15,title:"Spot · BATTICUORE ROSANERO",list:"clip:hourly-batticuore"}
];
const isFilmTheme=c=>["azione","avventura","animazione","commedia","crime"].includes(c);
const hourlyAsset=(minute)=>HOURLY_SPOTS[((Math.floor(minute/60)%3)+3)%3];
const hourlyEntry=t=>{const a=hourlyAsset(t);return{t,title:a.title,sub:"JH ORIGINALS · Spot promozionale",vid:"",list:a.list,dur:a.sec,promo:1}};
function themedSegments(start,seconds,skip=new Set()){
 let t=Math.round(start*60),left=Math.max(0,Math.round(seconds)),off=0,parts=[];
 while(left>0){
  const nextHour=(Math.floor(t/3600)+1)*3600,hour=nextHour-3600;
  if(!skip.has(hour/60)&&t<hour+HOURLY_SPOT_SEC)t=hour+HOURLY_SPOT_SEC;
  const take=Math.min(left,nextHour-t);
  if(take<=0){t=nextHour;continue}
  parts.push({t:t/60,dur:take,off});left-=take;off+=take;t+=take;
 }
 return parts
}
const themedEnd=(t,dur)=>{const a=themedSegments(t,dur),z=a[a.length-1];return z?z.t+z.dur/60:t};
function withHourlySpots(all){
 const out=[],blocked=all.filter(x=>x.live).map(x=>[x.t,x.t+x.dur/60]),skip=new Set();
 for(let at=-1440;at<1860;at+=60)if(blocked.some(([a,b])=>a<at+HOURLY_SPOT_SEC/60&&b>at))skip.add(at);
 // Le vere dirette hanno precedenza: non si interrompono né vengono falsamente ritardate.
 for(const x of all){if(x.live||!x.dur)continue;const end=themedEnd(x.t,x.dur);if(blocked.some(([a,b])=>x.t<a&&end>a&&x.t+x.dur/60<=a)){for(let at=Math.floor(x.t/60)*60;at<a;at+=60)skip.add(at)}}
 for(const x of all)if(x.live){out.push(x)}else{
   const a=themedSegments(x.t,x.dur||0,skip);
   for(const part of a)out.push({...x,...part,title:x.title,sub:part.off?"Ripresa · "+(x.sub||"JH TV"):x.sub})
 }
 // La giornata di oggi include solo i programmi iniziati prima delle 24.
 // Oltre mezzanotte mantieni gli spot che appartengono alla coda reale; il
 // resto sarà generato dal palinsesto del nuovo giorno, non da spot isolati.
 const horizon=Math.max(1440,...out.map(x=>x.t+(x.dur||0)/60));
 for(let at=-1440;at<horizon;at+=60){
  if(at<0&&!out.some(x=>x.t<=at&&x.t+x.dur/60>=at))continue;
  if(skip.has(at))continue;
  out.push(hourlyEntry(at));
 }
 return out.sort((a,b)=>a.t-b.t);
}

function planDay(d,Q,ch){const out=[],used=new Set(),aired=[],reps=new Map(),wd=d.getDay(),seasonX=isXmasDay(d),seasonE=isEasterDay(d);
 const cur=e=>e.eps?e.eps[e.i%e.eps.length]:e;
 let lastCat="";
 const take=(qn,t,end)=>{const q=Q[qn];if(!q||!q.length)return null;for(let pass=0;pass<2;pass++)for(let k=0;k<q.length;k++){const e=q[k],it=cur(e);if(used.has(e.id))continue;if(!pass&&lastCat&&it.cats&&(it.cats[0]+"|"+(it.cats[1]||""))===lastCat)continue;if(it.tipo==="adulti"&&t<ADULT_FROM)continue;if(end==null||t+it.dur/60<=end){q.splice(k,1);q.push(e);used.add(e.id);if(e.eps)e.i++;return it}}return null};
 const put=(it,t,lab,brand)=>{if(it.cats&&it.cats[0])lastCat=it.cats[0]+"|"+(it.cats[1]||"");const x={t,title:(lab||"")+it.title,sub:(brand?brand+" · ":"")+it.sub,vid:it.vid,list:"",dur:it.dur};out.push(x);if(!lab)aired.push(it);return c5(t+it.dur/60+1)};
 // priorità: nuove produzioni, anteprime, Originals e contenuti in evidenza tornano in onda ogni 2-3 giorni
 const takePrio=(qns,t,end,gapDays)=>{const dnP=Math.floor(d.getTime()/864e5),LP=Q.__last||(Q.__last={});let best=null;for(const qn of qns){const q=Q[qn];if(!q)continue;for(const e of q){if(e.eps||used.has(e.id))continue;const it=cur(e);if(!it.prio)continue;if(it.tipo==="adulti"&&t<ADULT_FROM)continue;if(t+it.dur/60>end)continue;const la=LP[e.id]==null?-1e9:LP[e.id];if(dnP-la<(gapDays||2))continue;if(!best||la<best.la)best={e,qn,la,it}}}
  if(!best)return null;const q=Q[best.qn];q.splice(q.indexOf(best.e),1);q.push(best.e);used.add(best.e.id);return best.it};
 const takeIf=(qns,ok,t,end)=>{for(const qn of qns){const q=Q[qn];if(!q)continue;for(let k=0;k<q.length;k++){const e=q[k],it=cur(e);if(used.has(e.id)||!ok(it))continue;if(it.tipo==="adulti"&&t<ADULT_FROM)continue;if(t+it.dur/60<=end){q.splice(k,1);q.push(e);used.add(e.id);if(e.eps)e.i++;return it}}}return null};
 const filler=(t,end)=>{out.push({t,title:CHS[ch].name+" · Selezione",sub:"I video della playlist JH TV",vid:"",list:JH_LIST,dur:(end-t)*60});return end};
 // riempie una fascia con le code indicate (in ordine di preferenza); se avanza tempo rimanda in replica cose della stessa fascia
 const fill=(qns,t,end,special,soft)=>{const start=t,mine=[];if(special){const s=take(special,t,end);if(s){t=put(s,t);mine.push(s)}}
  {const pr=ch==="jhtv"?takePrio(qns,t,end):null;if(pr){t=put(pr,t);mine.push(pr)}}
  // soft: l'ultimo programma può sforare di qualche minuto, così vanno in onda a turno anche i titoli più lunghi (non sempre gli stessi corti)
  let guard=0;while(end-t>=10&&guard++<60){let it=null;for(const qn of qns){it=take(qn,t,end+(soft&&end-t>=60?soft:0));if(it)break}if(!it)break;t=put(it,t);mine.push(it)}
  {const COMP={"ragazzi e giovani":["nerd","documentari e report"],"film fantasy":["film","nerd"],"documentari e report":["nerd","fede"],"film":["film fantasy"],"nerd":["film fantasy","ragazzi e giovani"],"fede":["documentari e report"]};
   const dn0=Math.floor(d.getTime()/864e5),LA=Q.__last||(Q.__last={});const alt=(COMP[qns[0]]||[]).filter(q=>!qns.includes(q));let g3=0;
   while(end-t>=10&&g3++<20){let best=null;for(const qn of qns.concat(alt)){const q=Q[qn];if(!q)continue;for(const e of q){if(e.eps||used.has(e.id))continue;const it=cur(e);if(it.tipo==="adulti"&&t<ADULT_FROM)continue;if(t+it.dur/60>end)continue;const la=LA[e.id]==null?-1e9:LA[e.id];if(dn0-la<2)continue;if(!best||la<best.la)best={e,qn,la,it}}}
    if(!best)break;const q=Q[best.qn];q.splice(q.indexOf(best.e),1);q.push(best.e);used.add(best.e.id);t=put(best.it,t);mine.push(best.it)}}
  const pool=mine.concat(aired.filter(a=>(qns.includes(a.q)||ch==="azione")&&!mine.includes(a)));let g2=0;
  while(end-t>=20&&pool.length&&g2++<20){const k=pool.findIndex(m=>(reps.get(m)||0)<1&&t+m.dur/60<=end&&!out.some(x=>x.vid===m.vid&&t-x.t<240));if(k<0)break;const rp=pool[k];reps.set(rp,(reps.get(rp)||0)+1);t=put(rp,t,"Replica · ")}
  if(end-t>=10)t=filler(t,end);return t};
 const DOC=["documentari e report"],RAG=["ragazzi e giovani","nerd"],FAN=["film fantasy"],FILM=["film"],NERD=["nerd"],FEDE=["fede"];
 // rotazione continua: chi va in onda passa in fondo alla coda, così il giorno dopo partono i programmi non ancora trasmessi
 if(ch==="news"){ // JH NEWS: documentari e report a rotazione, con le notizie in testa ogni ora (le più recenti per prime)
  const D=Q.nwdocs||[],N=Q.nwnews||[];let t=Q.__carry!=null?Math.max(420,Q.__carry):420;const END=1860;let g=0,rot=Q.__nrot||0;let brk=t;
  const pushIt=(it,lab)=>{out.push({t,title:it.title,sub:it.sub,vid:it.vid,list:it.art?"art:"+it.art:"",dur:it.dur});aired.push(it);t=Math.ceil(t+it.dur/60)+BRK_MIN+1};
  while(t<END&&g++<300){
   if(N.length&&t>=brk){pushIt(N[0]);if(N.length>1){pushIt(N[1+(rot%(N.length-1))]);rot++}brk=(Math.floor(t/60)+1)*60;continue}
   const okD=(e,strict)=>{const it=cur(e);if(it.tipo==="adulti"&&(t<ADULT_FROM||t>=END))return false;if(strict&&out.some(x=>x.vid===it.vid&&t-x.t<480))return false;return true};
   let k=D.findIndex(e=>okD(e,true));if(k<0)k=D.findIndex(e=>okD(e,false)&&!(out.length&&out[out.length-1].vid===cur(e).vid));
   if(k<0){if(N.length){brk=t;continue}break}
   const e=D.splice(k,1)[0];D.push(e);pushIt(cur(e))}
  if(t<END){out.push({t,title:"JH NEWS · Selezione",sub:"I video della playlist JH TV",vid:"",list:JH_LIST,dur:(END-t)*60});t=END}
  Q.__nrot=rot;Q.__carry=t-1440;return out}
 if(ch==="azione"||ch==="avventura"||ch==="animazione"||ch==="commedia"){ // canali tematici: rotazione continua, uno dopo l'altro 24 ore su 24 (gli «Adulti» solo tra le 22:30 e le 07:00)
  const R=Q.azr||[];let t=Q.__carry!=null?Math.max(420,Q.__carry):420;const END=1860;let g=0;
  // prime visioni: i film con la data di pubblicazione (colonna M) di oggi passano in testa alla rotazione
  {const dn=Math.floor(new Date(d.getFullYear(),d.getMonth(),d.getDate(),12).getTime()/864e5);const nw=R.filter(e=>{const it=cur(e);const m=String(it.pub||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m&&Math.floor(new Date(+m[3],+m[2]-1,+m[1],12).getTime()/864e5)===dn});nw.forEach(e=>{R.splice(R.indexOf(e),1)});R.unshift(...nw)}
  // JH Avventura non manda mai in onda lo stesso film che in quel momento è su JH Azione; JH Commedia guarda tutti gli altri canali di film
  const OTH=({avventura:["azione"],commedia:["jhtv","azione","avventura","animazione"]}[ch]||[]).flatMap(c=>{try{
   if(c==="jhtv"&&tgDateKey(d)>="2026-12-27"){const next=new Date(d);next.setDate(d.getDate()+1);return buildToday(d,c).concat(buildToday(next,c).filter(p=>p[5]>=0&&p[5]<420).map(p=>{const x=p.slice();x[5]+=1440;return x})).map(p=>({vid:p[3],t:p[5],dur:p[6]}))}
   return specialItems(d,c)||autoItems(d,c)
  }catch(e){return[]}});
  const clash=it=>OTH.length&&R.length>3&&OTH.some(x=>x.vid===it.vid&&t<x.t+(x.dur||0)/60+60&&t+it.dur/60>x.t-60);
  const dnow=Math.floor(new Date(d.getFullYear(),d.getMonth(),d.getDate(),12).getTime()/864e5);const pubOk=it=>{const m=String(it.pub||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return!m||Math.floor(new Date(+m[3],+m[2]-1,+m[1],12).getTime()/864e5)<=dnow};
  const ok=(e,strict)=>{const it=cur(e);if(it.tipo==="adulti"&&(t<ADULT_FROM||t>=END))return false;if(!pubOk(it))return false;if(clash(it))return false;const ky=it.vid||("art:"+it.art);if(strict&&out.some(x=>(x.vid||x.list)===ky&&t-x.t<(ch==="news"?45:360)))return false;return true};
  while(t<END&&g++<200){let k=R.findIndex(e=>ok(e,true));if(k<0)k=R.findIndex(e=>ok(e,false)&&(ch==="news"&&R.length<3||!(out.length&&(out[out.length-1].vid||out[out.length-1].list)===(cur(e).vid||("art:"+cur(e).art)))));if(k<0)break;
   const e=R.splice(k,1)[0];R.push(e);const it=cur(e);if(e.eps)e.i++;out.push({t,title:it.title,sub:it.sub,vid:it.vid,list:it.art?"art:"+it.art:"",dur:it.dur});aired.push(it);t=Math.ceil(themedEnd(t,it.dur))+BRK_MIN+1}
  if(t<END){const left=(END-t)*60-Math.max(0,Math.ceil(END/60)-Math.ceil(t/60))*HOURLY_SPOT_SEC;out.push({t,title:CHS[ch].name+" · Selezione",sub:"I video della playlist JH TV",vid:"",list:JH_LIST,dur:Math.max(1,left)});t=END}
  Q.__carry=t-1440;return out}
 const xmas=seasonX?"natale":seasonE?"pasqua":null;
 let t=420;
 // serie per ragazzi: appuntamento fisso ogni mattina alle 7:00, una puntata nuova al giorno
 (Q.__ser||[]).filter(e=>KIDQ.includes(e.q)).forEach(e=>{const it=cur(e);out.push({t,title:it.title,sub:"Serie · ogni mattina alle 07:00 · "+it.sub,vid:it.vid,list:"",dur:it.dur});aired.push(it);t=Math.ceil(t+it.dur/60);e.i++});
 if(wd===6){ // sabato: solo nerd e fantasy
  t=fill(RAG,t,720,null,30);t=fill(FAN.concat(NERD),Math.max(t,720),900,xmas,40);t=fill(NERD.concat(FAN),Math.max(t,900),1200);t=fill(FAN.concat(NERD),Math.max(t,1200),1410);
 }else if(wd===0){ // domenica: solo fede cristiana
  const fm=takeIf(FEDE,it=>it.dur>=4500||!!it.gen,1200,1410)||takeIf(FILM.concat(FAN),it=>/biblic|fede|cristian|avventura|commedia|animazione|famiglia/i.test(it.gen||""),1200,1410);
  t=fill(RAG,t,720,null,20);t=fill(FEDE,Math.max(t,720),900);t=fill(FEDE,Math.max(t,900),1200);t=Math.max(t,1200);
  if(fm)t=put(fm,t,"","Il film della domenica");t=fill(FEDE,t,1410);
 }else{ // da lunedì a venerdì
  // serie TV: appuntamento fisso ogni giorno alla stessa ora, una puntata nuova al giorno, subito prima della prima serata
  const SR=(Q.__ser||[]).filter(e=>!KIDQ.includes(e.q));const S=SR.reduce((a,e)=>a+Math.ceil(cur(e).dur/60),0);const ss=SR.length?Math.max(1080,Math.floor((1200-S)/15)*15):1200;
  t=fill(RAG,t,720,null,30);t=fill(FAN,Math.max(t,720),900,xmas,40);
  // venerdì pomeriggio: appuntamento fisso con un film di fede alle 15 (gira la stessa rotazione della domenica)
  if(wd===5){const ff=takeIf(FEDE,it=>it.dur>=3000,Math.max(t,900),ss);if(ff)t=put(ff,Math.max(t,900),"","Il film di fede del venerdì")}
  t=fill(DOC,Math.max(t,900),ss);
  if(SR.length){t=Math.max(t,ss);SR.forEach(e=>{const it=cur(e);out.push({t,title:it.title,sub:"Serie · ogni giorno feriale alle "+hhmm(ss)+" · "+it.sub,vid:it.vid,list:"",dur:it.dur});t=Math.ceil(t+it.dur/60);e.i++})}
  t=Math.max(t,1200);
  const th=THEMES[wd];const pp=takePrio(FILM,t,1410,3);const pf=pp||th&&(takeIf(FILM,it=>th[1].test(it.gen||""),t,1410)||takeIf(FILM,()=>true,t,1410));if(pf)t=put(pf,t,"",pp?"In evidenza":th[0]);
  t=fill(FILM,t,1410);
 }
  // APEX FRAME: il corto della sera, ogni giorno prima della seconda serata
  if(Q.__apx&&Q.__apx.length){const A=Q.__apx;A.__i=(A.__i||0)+1;t=put(A[A.__i%A.length],Math.max(t,1320),"","APEX FRAME · Il corto della sera")}
 // 23:30 seconda serata: film per adulti (VM 14), poi repliche della giornata fino alle 07:00
 t=Math.max(t,1410);if(wd!==0){const ss=takeIf(FILM,it=>it.tipo==="adulti",t,1620);if(ss)t=put(ss,t,"","Seconda serata");const sd=takeIf(DOC,it=>it.tipo==="adulti",t,1680);if(sd)t=put(sd,t,"","Seconda serata · Inchiesta")}const dn=Math.floor(d.getTime()/864e5);const LAST=Q.__last||(Q.__last={});
 // recuperi: ogni programma della lista va in onda almeno una volta a settimana; chi non è passato da 6 giorni va in onda di notte
 {const C=[];for(const qn in Q){if(qn.startsWith("__"))continue;if(qn==="natale"&&!seasonX||qn==="pasqua"&&!seasonE)continue;Q[qn].forEach(e=>{if(e.eps||used.has(e.id))return;const last=LAST[e.id];if(last!=null&&dn-last<6)return;C.push({e,qn,last:last==null?-1e9:last})})}
  C.sort((a,b)=>a.last-b.last);for(const c of C){const it=cur(c.e);if(t+it.dur/60>1860)continue;const q=Q[c.qn],i=q.indexOf(c.e);if(i>=0){q.splice(i,1);q.push(c.e)}used.add(c.e.id);t=put(it,t,"","Recupero");if(1860-t<20)break}}
 const day=aired.slice();let g=0;
 while(1860-t>=20&&day.length&&g++<40){const k=day.findIndex(m=>t+m.dur/60<=1865);if(k<0)break;const r=day.splice(k,1)[0];t=put(r,t,"Replica · ")}
 if(1860-t>=10)out.push({t,title:"Notte su JH TV",sub:"I video della playlist JH TV",vid:"",list:JH_LIST,dur:0});
 // se una coda è stata usata tutta, il giorno dopo parte da un altro programma (così l'ordine cambia sempre)
 for(const k in Q){if(k.startsWith("__"))continue;const q=Q[k];if(q.length>1&&q.every(e=>used.has(e.id)))q.push(q.shift())}
 used.forEach(id=>{LAST[id]=dn});
 return out}
/* ===== JH TV · motore del palinsesto v3 (attivo dal 14/12/2026) =====
   Regole: 24/7 senza buchi · nessun titolo ripetuto nell'arco di 7 giorni (le repliche solo se il catalogo non basta, segnate «Replica») ·
   tutto il catalogo a rotazione: chi non va in onda da più tempo passa per primo · priorità a prime visioni, novità e Originals ·
   equilibrio di generi, durate e fasce · orari diversi ogni settimana · un contenuto aggiunto oggi (colonna M = oggi) entra dal giorno dopo,
   così il programma in onda non cambia mai · storico dei passaggi calcolato giorno per giorno (stesso risultato su tutti i dispositivi). */
const JH3_START=new Date(2026,11,14);
/* Dal 16/12/2026 (v3.1): generi e fasce orarie non sono più legati ai giorni. Ogni giorno una "regia" deterministica (stesso risultato per tutti)
   assegna i generi alle quattro fasce (mattina, mezzogiorno, pomeriggio, prima serata) in un ordine che cambia di giorno in giorno e diverso dal giorno prima;
   anche gli orari di cambio fascia e della serie del giorno cambiano ogni settimana. Il passato e la giornata in corso restano invariati. */
const DYN_START=new Date(2026,11,16);
const GEN5=["film","film fantasy","documentari e report","nerd","ragazzi e giovani"];
/* Preferenze editoriali pubbliche: righe datate, senza credenziali o scritture dal player. */
const JH_BLOCK_NAMES=["mattina","mezzogiorno","pomeriggio","prima serata"];
const JH_BLOCK_HEADER=["Data","Mattina","Mezzogiorno","Pomeriggio","Prima serata","Registrato il"];
let JH_BLOCKS=new Map(), JH_BLOCK_LOG=[], JH_BLOCK_STATUS="in attesa";
const blockDateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
function parseBlockDate(raw){
 const s=String(raw||"").trim();let y,m,d;
 const it=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
 const iso=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(it){[,d,m,y]=it;}else if(iso){[,y,m,d]=iso;}else return "";
 const dt=new Date(+y,+m-1,+d,12);
 return dt.getFullYear()===+y&&dt.getMonth()===+m-1&&dt.getDate()===+d?blockDateKey(dt):"";
}
function collectBlockHistory(rows){
 const head=rows[0]||[];
 if(!JH_BLOCK_HEADER.every((x,i)=>String(head[i]||"").replace(/^\uFEFF/,"").trim()===x))return null;
 const history=[];
 for(const r of rows.slice(1)){
  const day=parseBlockDate(r[0]),recorded=parseBlockDate(r[5]);
  if(!day||!recorded||recorded>=day||["2026-12-25","2026-12-26"].includes(day)||new Date(day+"T12:00:00").getDay()===0)continue;
  const values=Array.from({length:4},(_,i)=>{
   const t=String(r[i+1]||"").trim();
   return t&&!/^automatico$/i.test(t)?CATS.find(c=>c.toLowerCase()===t.toLowerCase())||null:"";
  });
  if(!values.includes(null))history.push({day,recorded,values});
 }
 return history;
}
function latestBlockRows(history){
 const ready=new Map();
 for(const x of history)if(!ready.has(x.day)||ready.get(x.day).recorded<=x.recorded)ready.set(x.day,x);
 return new Map([...ready].filter(([,row])=>row.values.some(Boolean)).sort(([a],[b])=>a.localeCompare(b)));
}
function parseBlockRows(rows){
 const history=collectBlockHistory(rows);
 return history===null?null:latestBlockRows(history);
}
function displayBlockHistory(history){
 const sorted=history.map((row,index)=>({row,index})).sort((a,b)=>b.row.recorded.localeCompare(a.row.recorded)||b.index-a.index);
 const seen=new Set();
 return sorted.slice(0,30).map(({row})=>{
  const latest=!seen.has(row.day);seen.add(row.day);
  return {...row,latest,values:row.values.slice()};
 });
}
function categoryMatchesBlock(it,category){
 const target=String(category).toLowerCase();
 return String(it.gen||"").split(/[,;|]/).some(s=>s.trim().toLowerCase()===target);
}
function getCategoryForBlock(d,name){
 const index=JH_BLOCK_NAMES.indexOf(name);
 return index<0?"":JH_BLOCKS.get(blockDateKey(d))?.values[index]||"";
}
function observeJHBlocks(){
 if(REGIAM)document.dispatchEvent(new CustomEvent("jhtv-blocchi",{}));
}
async function loadJHBlocks(){
 try{
  const path="https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet="+encodeURIComponent("Blocchi JHTV")+"&headers=1&t="+Date.now();
  const response=await fetch(path);
  if(!response.ok)throw Error("feed");
  const history=collectBlockHistory(parseCSV(await response.text()));if(!history)throw Error("formato");
  const parsed=latestBlockRows(history),before=JSON.stringify([...JH_BLOCKS]),after=JSON.stringify([...parsed]);
  JH_BLOCK_STATUS="ok";JH_BLOCK_LOG=displayBlockHistory(history);
  if(before!==after){JH_BLOCKS=parsed;AUTO_CACHE={};JH3=null;if(LIB?.length){refreshPal();renderPal();}}
  observeJHBlocks();
 }catch(e){JH_BLOCK_STATUS="non disponibile";observeJHBlocks();}
}

function genOrder(dnx,deep){const raw=n=>{const o=GEN5.slice().sort((a,b)=>h32("g"+n+"|"+a+"|"+n*31)-h32("g"+n+"|"+b+"|"+n*31));if(o[3]==="ragazzi e giovani"){o[3]=o[4];o[4]="ragazzi e giovani"}return o};
 let o=raw(dnx);const y=deep?raw(dnx-1):genOrder(dnx-1,1);for(let r=0;r<12&&o.slice(0,4).some((g,i)=>g===y[i]);r++){o=o.slice(1).concat(o[0]);if(o[3]==="ragazzi e giovani"){o[3]=o[4];o[4]="ragazzi e giovani"}}
 return o}
const dnum=d=>Math.floor(new Date(d.getFullYear(),d.getMonth(),d.getDate(),12).getTime()/864e5);
const pubDn=it=>{const m=String(it.pub||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?dnum(new Date(+m[3],+m[2]-1,+m[1])):-1e9};
function h32(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
/* 30/12/2026: il generalista ordinario torna al cinema. La Libreria, On Demand,
   i canali tematici e le giornate speciali non vengono modificati. */
const JH_CINEMA_START=new Date(2026,11,30);
const jhCinemaDay=d=>!!d&&dnum(d)>=dnum(JH_CINEMA_START);
// Conserva il piano già pubblicato fino al 29/12; dal 30 legge solo la cella reale della Regia.
const autoFor=d=>jhCinemaDay(d)?AUTO_NEXT:AUTO;
function jhCinemaAllowed(it,d){
 if(!jhCinemaDay(d))return true;
 const isDoc=/documentari|report/i.test(it.f||"")||(it.cats||[]).includes("Documentari")||/\bdocumentar/i.test(it.gen||"");
 return !isDoc||it.tipo==="originals"||/^(?:proprio|produzione propria)$/i.test(String(it.dir||"").trim());
}
const JH_CINEMA_GENRES=["Azione","Avventura","Commedia","Drammatico","Fantascienza","Fantasy","Famiglia","Romantico","Thriller","Animazione","Film cristiani"];
function jhCinemaGenreOrder(dn){
 const g=JH_CINEMA_GENRES.filter(x=>x!=="Film cristiani").sort((a,b)=>h32(a+"|"+dn)-h32(b+"|"+dn)).slice(0,3);
 g.splice(dn%4,0,"Film cristiani");return g;
}
let JH3=null;
function jh3State(){if(JH3&&JH3.sig===LIBSIG)return JH3;
 const FN=["ragazzi e giovani","film fantasy","documentari e report","film","nerd","fede"],items=[],SER={},apx=[],seen=new Set();
 for(const it of LIB){if(!it.on||!it.vid||!(it.dur>0)||it.src==="creator")continue;
  if(/^apex frame\b/i.test(it.title)&&!stExtra(it)){apx.push(it);continue}
  let f=it.f;if(/news|notizi|telegiornal/i.test(f||""))continue;if(f==="mattina")f="documentari e report";else if(f==="pomeriggio"||f==="prima serata"||f==="seconda serata")f="film";
  const q=it.tipo==="natale"?"natale":it.tipo==="pasqua"?"pasqua":(FN.includes(f)?f:"film");
  const m=it.title.match(/^(.+?)\s*[·\-–:]\s*(?:ep\.?|episodio|puntata)\s*(\d+)/i);
  if(m){const key=q+"|"+m[1].trim().toLowerCase();if(!SER[key])SER[key]={q,eps:[],i:0};SER[key].eps.push(Object.assign({},it,{ep:+m[2]}));continue}
  if(seen.has(it.vid))continue;seen.add(it.vid);items.push({it,q,key:it.vid,pub:pubDn(it),c:(it.cats||[])[0]||""})}
 const ser=Object.values(SER);ser.forEach(s=>s.eps.sort((a,b)=>a.ep-b.ep||(/seconda/i.test(a.title)?1:-1)));
 JH3={sig:LIBSIG,items,ser,apx,hist:{},plans:{},day:dnum(JH3_START)-1,carry:null};
 /* lo storico parte dalla settimana precedente (vecchio motore), così il 14/12 non ripete ciò che è appena andato in onda */
 try{const byV={};items.forEach(x=>byV[x.key]=x);for(let i=7;i>=1;i--){const d=new Date(JH3_START);d.setDate(d.getDate()-i);const dn=dnum(d);
  (autoItems(d,"jhtv")||[]).forEach(p=>{if(!p.vid||!byV[p.vid]||/^Replica/.test(p.title))return;const h=JH3.hist[p.vid]||(JH3.hist[p.vid]={n:0,days:[]});h.last=dn;h.at=dn*1440+p.t;h.n++;h.days.push(dn)})}}catch(e){}
 return JH3}
function jh3Day(d,S){const dn=dnum(d),wd=d.getDay(),W=Math.floor((dn-dnum(JH3_START))/7),H=S.hist;
 const cinema=jhCinemaDay(d);
 const xq=!cinema&&isXmasDay(d)?"natale":isEasterDay(d)?"pasqua":null;
 const out=[],today=new Set(),dayCats={};let t=S.carry!=null?Math.max(420,S.carry):420,prevCat="",slot="";
 const DYN=dn>=dnum(DYN_START),dynDay=DYN&&wd!==0,hs=k=>h32(k+"|"+W+"|"+wd),E1=690+15*(hs("e1")%5),E2=870+15*(hs("e2")%5),PT=DYN?1170+15*(hs("e3")%5):1200;
 const GO=dynDay?genOrder(dn):null,CG=cinema?jhCinemaGenreOrder(dn):[],G=i=>{if(cinema){const preferred=["film","film fantasy","fede","ragazzi e giovani"];return{p:preferred,a:["documentari e report","nerd"]}}const g=GO[i];return{p:[g],a:GO.filter(x=>x!==g&&(i<3||x!=="ragazzi e giovani"))}};
 const indie=x=>!!(x.it.cr&&!/^jh\b/i.test(x.it.cr)||/dal canale/i.test(x.it.sub||""));
 const avail=x=>jhCinemaAllowed(x.it,d)&&x.pub<dn&&(x.q!=="natale"||xq==="natale")&&(x.q!=="pasqua"||xq==="pasqua");
 const put=(x,lab,brand,rep)=>{const it=x.it;out.push({t,title:(lab||"")+it.title,sub:(brand?brand+" · ":"")+it.sub,vid:it.vid,list:"",dur:it.dur});today.add(x.key);
  if(!rep){const h=H[x.key]||(H[x.key]={n:0,days:[]});h.last=dn;h.at=dn*1440+t;h.n++;h.days.push(dn);if(h.days.length>16)h.days.shift();h.slot=slot;h.t=t}
  prevCat=x.c;if(x.c)dayCats[x.c]=(dayCats[x.c]||0)+1;t=c5(t+it.dur/60+1)};
 /* sceglie il programma migliore per questo momento della giornata */
 const pick=(prim,alt,end,soft,o)=>{o=o||{};let best=null,bs=-1e9;const rem=end-t;
  for(const x of S.items){if(!avail(x)||today.has(x.key))continue;const isP=prim.includes(x.q);if(!isP&&!alt.includes(x.q))continue;
   const it=x.it,h=H[x.key];if(h&&dn*1440+t-h.at<10080)continue;         // niente ripetizioni nei 7 giorni (7×24 ore esatte)
   if(it.tipo==="adulti"&&!(o.adult&&t>=ADULT_FROM))continue;            // tutela minori: VM 14 solo dopo le 22:30
   if(o.only&&!o.only(it))continue;const m=it.dur/60;if(m>rem+(rem>=20?soft:0))continue;
   let s=h?Math.min(60,dn-h.last):80;                                     // chi non va in onda da più tempo passa per primo
   if(isP)s+=25;if(it.prio)s+=40;if(!h&&dn-x.pub<=7)s+=90;else if(dn-x.pub<=14&&h&&h.n<2)s+=10;
   if(x.c&&x.c===prevCat)s-=cinema?65:30;if(x.c)s-=(cinema?14:8)*(dayCats[x.c]||0);
   if(cinema){if(it.dur>=2700&&!(it.cats||[]).some(c=>/^(Documentari|Reality|Sport|Live e dirette|Soap Opera)$/.test(c)))s+=55;else if((it.cats||[]).includes("Reality"))s-=45;const idx=["mattina","mezzogiorno","pomeriggio","prima serata"].indexOf(slot);if(idx>=0&&categoryMatchesBlock(it,CG[idx]))s+=CG[idx]==="Film cristiani"?90:45;}           // varietà di generi
   if(h32(x.key+"|"+W)%7===wd)s+=12;if(h&&h.slot===slot)s-=20;if(h&&Math.abs(((h.at%1440)-t))<90)s-=10;           // giorni e orari diversi ogni settimana
   const left=rem-Math.ceil(m+1);if(left>=10&&left<20)s-=10;             // evita avanzi di tempo difficili da riempire
   if(DYN&&it.tipo==="originals")s+=25;else if(DYN&&indie(x))s+=10;
   if(o.match&&o.match(it))s+=35;s+=h32(x.key+"|"+dn)%7;
   if(s>bs){bs=s;best=x}}return best};
 const label=(x,brand)=>{const h=H[x.key];return !h&&dn-x.pub<=3?"Prima visione":x.it.prio&&brand!=null?"In evidenza":brand||""};
 const fill=(name,prim,alt,end,soft,o)=>{slot=name;o=o||{};let first=true,g=0;
  const selected=dynDay?getCategoryForBlock(d,name):"";
  if(selected){
   const qs=[...new Set(S.items.map(x=>x.q))];
   const preferred=Object.assign({},o,{brand:selected,match:null,only:it=>categoryMatchesBlock(it,selected)&&(!o.only||o.only(it))});
   while(end-t>=20&&g++<40){
    const x=pick(qs,[],end,0,preferred);
    if(!x)break;
    put(x,"",label(x,first?selected:""));first=false;
   }
   // Se la Libreria non ha un altro titolo adatto, il resto segue le regole ordinarie.
  }
  while(end-t>=20&&g++<40){const x=pick(prim,alt,end,soft,first?o:Object.assign({},o,{match:null}));if(!x)break;put(x,"",label(x,first?o.brand:""));first=false}
  /* casi straordinari: se il catalogo non basta, replica (segnata) di un titolo non trasmesso nelle ultime 48 ore */
  let g2=0;while(end-t>=30&&g2++<8){let best=null,bl=1e9;for(const x of S.items){if(!avail(x)||today.has(x.key))continue;if(!prim.includes(x.q)&&!alt.includes(x.q))continue;const h=H[x.key];if(!h||dn-h.last<2)continue;if(x.it.tipo==="adulti"&&!(o.adult&&t>=ADULT_FROM))continue;if(x.it.dur/60>end-t||(cinema&&o.only&&!o.only(x.it)))continue;if(h.last<bl){bl=h.last;best=x}}if(!best)break;put(best,"Replica · ","",true)}};
 const one=(name,q,end,o,brand)=>{slot=name;const x=pick(q,[],end,0,o);if(x)put(x,"",label(x,brand)||brand);return x};
 /* appuntamenti a orario fisso: se avanza tempo prima, lo copre un programma breve o la playlist JH TV */
 const anchor=T=>{if(T-t>=10){fill("raccordo",["documentari e report","ragazzi e giovani","nerd"],["film fantasy","film"],T,0)}if(T-t>=10)out.push({t,title:"JH TV · Selezione",sub:"I video della playlist JH TV",vid:"",list:JH_LIST,dur:(T-t)*60});t=Math.max(t,T)};
 const seriesEligible=e=>!cinema||e.eps.every(it=>jhCinemaAllowed(it,d));
 const serie=(list,txt)=>list.filter(seriesEligible).forEach(e=>{const it=e.eps[e.i%e.eps.length];out.push({t,title:it.title,sub:"Serie · "+txt+" · "+it.sub,vid:it.vid,list:"",dur:it.dur});t=Math.ceil(t+it.dur/60);e.i++});
 const RAG=["ragazzi e giovani","nerd"],X=xq?[xq]:[];
 serie(S.ser.filter(e=>KIDQ.includes(e.q)),"ogni mattina alle 07:00");
 if(dynDay)fill("mattina",G(0).p,G(0).a,E1,30);else fill("mattina",RAG,["documentari e report","film fantasy"],720,wd===0?0:30);
 if(wd===0){ // domenica: la giornata della fede (alle 12:00 l'Angelus in diretta, 20 minuti riservati)
  anchor(720);t=Math.max(t,740);
  if(xq){fill("fede",["fede"],["documentari e report"],960,20);one("speciale 2",[xq],1200,{},xq==="natale"?"Il pomeriggio di Natale":"Il pomeriggio di Pasqua")}
  fill("fede",["fede"],["documentari e report"],1200,20);anchor(1200);
  one("film della domenica",["fede"],1410,{only:it=>it.dur>=4500},"Il film della domenica")||one("film della domenica",["fede"],1410,{},"Il film della domenica");
  fill("fede sera",["fede"],["film"].concat(X),1410,30);
 }else if(dynDay){ // lunedì-sabato: generi e orari a rotazione
  const SR=S.ser.filter(e=>!KIDQ.includes(e.q)&&seriesEligible(e)),SD=SR.reduce((a,e)=>a+Math.ceil(e.eps[e.i%e.eps.length].dur/60),0),ss=SR.length?Math.max(1080,Math.floor((PT-SD)/15)*15):PT;
  if(xq)one("speciale",[xq],E2,{},xq==="natale"?"Speciale Natale":"Speciale Pasqua");
  fill("mezzogiorno",G(1).p,G(1).a.concat(X),E2,40);
  if(wd===5){anchor(E2);one("fede del venerdì",["fede"],ss,{only:it=>it.dur>=3000},"Il film di fede del venerdì")}
  if(xq){fill("pomeriggio",G(2).p,G(2).a,Math.max(t+60,ss-60),15);one("speciale 2",[xq],ss,{},xq==="natale"?"Il pomeriggio di Natale":"Il pomeriggio di Pasqua")}
  fill("pomeriggio",G(2).p,G(2).a.concat(["fede"]),ss,15);
  if(SR.length){anchor(ss);serie(SR,"una puntata al giorno")}
  anchor(PT);const th=THEMES[1+((wd+W*2)%5)],film=G(3).p[0]==="film";
  if(xq)one("speciale 3",[xq],1410,{},xq==="natale"?"Natale in prima serata":"Pasqua in prima serata");
  fill("prima serata",G(3).p,G(3).a.concat(X),1410,30,{brand:cinema?"":film?"Serata "+th[0].replace(/^\S+\s/,""):"",match:!cinema&&film?(it=>th[1].test(it.gen||"")):null});
 }else if(wd===6){ // sabato (solo prima del 16/12): nerd e fantasy
  if(xq)one("speciale",[xq],900,{},xq==="natale"?"Speciale Natale":"Speciale Pasqua");
  fill("mezzogiorno",["film fantasy","nerd"],["film"].concat(X),900,40);
  fill("pomeriggio",["nerd","film fantasy"],["documentari e report","film"],1200,15);anchor(1200);
  if(xq)one("speciale 2",[xq],1410,{},xq==="natale"?"Natale in prima serata":"Pasqua in prima serata");
  fill("prima serata",["film fantasy","nerd"],["film"].concat(X),1410,30,{brand:xq?"":"Sabato fantasy"});
 }else{ // da lunedì a venerdì
  const SR=S.ser.filter(e=>!KIDQ.includes(e.q)&&seriesEligible(e)),SD=SR.reduce((a,e)=>a+Math.ceil(e.eps[e.i%e.eps.length].dur/60),0),ss=SR.length?Math.max(1080,Math.floor((1200-SD)/15)*15):1200;
  if(xq)one("speciale",[xq],900,{},xq==="natale"?"Speciale Natale":"Speciale Pasqua");
  fill("mezzogiorno",["film fantasy"],["film","nerd"].concat(X),900,40);
  if(wd===5){anchor(900);one("fede del venerdì",["fede"],ss,{only:it=>it.dur>=3000},"Il film di fede del venerdì")}
  if(xq){fill("pomeriggio",["documentari e report"],["nerd","fede"],1020,15);one("speciale 2",[xq],ss,{},xq==="natale"?"Il pomeriggio di Natale":"Il pomeriggio di Pasqua")}
  fill("pomeriggio",["documentari e report"],["nerd","fede"],ss,15);
  if(SR.length){anchor(ss);serie(SR,"ogni giorno feriale alle "+hhmm(ss))}
  anchor(1200);const th=THEMES[wd];
  fill("prima serata",["film"],["film fantasy"].concat(X),1410,30,{brand:th?th[0]:"",match:th?(it=>th[1].test(it.gen||"")):null});
 }
 if(S.apx.length){const A=S.apx[dn%S.apx.length];t=Math.max(t,1320);out.push({t,title:A.title,sub:"APEX FRAME · Il corto della sera · "+A.sub,vid:A.vid,list:"",dur:A.dur});t=c5(t+A.dur/60+1)}
 // 23:30 → 07:00: seconda serata (VM 14), poi il resto del catalogo che in settimana non ha ancora trovato spazio
 one("seconda serata",["film"],1860,{adult:true,only:it=>it.tipo==="adulti"},"Seconda serata");
 one("seconda serata",["documentari e report"],1860,{adult:true,only:it=>it.tipo==="adulti"},"Seconda serata · Inchiesta");
 fill("notte",["film","documentari e report"],["film fantasy","fede","ragazzi e giovani","nerd"].concat(X),1860,20,{adult:true});
 if(1860-t>=10){out.push({t,title:"Notte su JH TV",sub:"I video della playlist JH TV",vid:"",list:JH_LIST,dur:(1860-t)*60});t=1860}
 S.carry=t-1440;return out}
function jh3Items(d){const S=jh3State(),target=dnum(d);
 if(S.plans[target])return S.plans[target];
 let n=0;while(S.day<target&&n++<1000){const nd=new Date(JH3_START);nd.setDate(nd.getDate()+(S.day+1-dnum(JH3_START)));S.day=dnum(nd);S.plans[S.day]=jh3Day(nd,S)}
 return S.plans[target]||[]}
/* storico per la Regia: ultimi passaggi e prossimi, per ogni titolo */
function jh3Hist(days){const t=new Date();t.setDate(t.getDate()+(days||7));jh3Items(t);const S=JH3;return S.items.map(x=>({title:x.it.title,vid:x.key,q:x.q,pub:x.it.pub,days:(S.hist[x.key]||{days:[]}).days.slice()}))}
if(REGIAM)window.__regia.hist=n=>jh3Hist(n);
function autoItems(d,ch){ch=ch||"jhtv";const k=ch+"|"+dkey(d);if(AUTO_CACHE[k])return AUTO_CACHE[k];
 if(ch==="jhtv"&&dnum(d)>=dnum(JH3_START))return(AUTO_CACHE[k]=jh3Items(d));
 const EPOCH=ch!=="jhtv"?new Date(2026,11,1):new Date(2026,11,7);let start=new Date(d.getFullYear(),d.getMonth(),d.getDate());if(start>EPOCH)start=new Date(EPOCH);
 const Q={},SER={},FN=["ragazzi e giovani","film fantasy","documentari e report","film","nerd","fede"];for(const it of LIB){if(!it.on||!it.vid||!(it.dur>0)||it.src==="creator")continue;if(/^apex frame\b/i.test(it.title)&&!stExtra(it)){if(ch==="jhtv")(Q.__apx=Q.__apx||[]).push(it);continue}let f=it.f;if(ch!=="news"&&/news|notizi|telegiornal/i.test(f||""))continue;if(f==="mattina")f="documentari e report";else if(f==="pomeriggio"||f==="prima serata"||f==="seconda serata")f="film";
  const qn=it.tipo==="natale"?"natale":it.tipo==="pasqua"?"pasqua":(FN.includes(f)?f:"film");it.q=qn;
  const m=it.title.match(/^(.+?)\s*[·\-–:]\s*(?:ep\.?|episodio|puntata)\s*(\d+)/i);
  if(m){const key=qn+"|"+m[1].trim().toLowerCase();if(!SER[key]){SER[key]={id:"s:"+key,eps:[],i:0};(Q[qn]=Q[qn]||[]).push(SER[key])}SER[key].eps.push(Object.assign({},it,{ep:+m[2]}))}
  else (Q[qn]=Q[qn]||[]).push(it)}
 if(ch==="news"){const NW=[],DOCF=[],DOCA=[];for(const qn in Q)Q[qn].forEach(e=>{const it=e.eps?e.eps[0]:e;const txt=(it.f||"")+" "+(it.gen||"")+" "+(it.q||"");if(/news|notizi|tg\b|telegiornal|informazion/i.test(txt))NW.push(e);else if(qn==="documentari e report")(it.tipo==="adulti"?DOCA:DOCF).push(e)});for(const k in Q)delete Q[k];const AR=ARTS.map(a=>({id:"art:"+a.id,title:a.title,sub:"JH NEWS · "+(a.rub||"Notizie"),vid:"",art:a.id,dur:a.dur,tipo:""}));Q.nwnews=AR.slice().reverse().concat(NW.slice().reverse());Q.nwdocs=DOCF.concat(DOCA);Q.__newsOwn=Q.nwnews.length>0}
 if(ch==="azione"){const az=[],aza=[];for(const qn in Q)if(!["natale","pasqua","ragazzi e giovani","fede"].includes(qn)&&qn!=="documentari e report"&&qn!=="nerd")Q[qn].forEach(e=>{const it=e.eps?e.eps[0]:e;if(!ACT.test(it.gen||""))return;if(/^avventura$/i.test((it.cats||[])[0]||""))return;if(it.dur<3000)return;(it.tipo==="adulti"?aza:az).push(e)});for(const k in Q)delete Q[k];const azr=[];const n=Math.max(az.length,aza.length);for(let i=0;i<n;i++){if(az[i])azr.push(az[i]);if(aza[i])azr.push(aza[i])}Q.azr=azr}
 if(ch==="avventura"){const av=[],ava=[];for(const qn in Q)if(!["natale","pasqua","fede"].includes(qn))Q[qn].forEach(e=>{const it=e.eps?e.eps[0]:e;if(!ADV.test((it.gen||"")+" "+(it.sub||"")))return;if(it.dur<3000)return;(it.tipo==="adulti"?ava:av).push(e)});for(const k in Q)delete Q[k];const azr=[];const n=Math.max(av.length,ava.length);for(let i=0;i<n;i++){if(av[i])azr.push(av[i]);if(ava[i])azr.push(ava[i])}Q.azr=azr}
 if(ch==="animazione"){const an=[],ana=[];for(const qn in Q)if(!["natale","pasqua"].includes(qn))Q[qn].forEach(e=>{const it=e.eps?e.eps[0]:e;if(!ANI.test((it.gen||"")+" "+(it.sub||"")))return;if(it.dur<3000)return;(it.tipo==="adulti"?ana:an).push(e)});for(const k in Q)delete Q[k];const azr=[];const n=Math.max(an.length,ana.length);for(let i=0;i<n;i++){if(an[i])azr.push(an[i]);if(ana[i])azr.push(ana[i])}Q.azr=azr}
 if(ch==="commedia"){const an=[],ana=[];for(const qn in Q)if(!["natale","pasqua","fede"].includes(qn))Q[qn].forEach(e=>{const it=e.eps?e.eps[0]:e;if(!COM.test((it.gen||"")+" "+(it.sub||"")))return;if(it.dur<3000)return;(it.tipo==="adulti"?ana:an).push(e)});for(const k in Q)delete Q[k];const azr=[];const n=Math.max(an.length,ana.length);for(let i=0;i<n;i++){if(an[i])azr.push(an[i]);if(ana[i])azr.push(ana[i])}Q.azr=azr}
 Object.values(SER).forEach(s=>s.eps.sort((a,b)=>a.ep-b.ep||(/seconda/i.test(a.title)?1:-1)));
 if(ch==="jhtv"){const SL=Object.values(SER);SL.forEach(x=>x.q=x.eps[0].q);for(const k in Q)Q[k]=Q[k].filter(e=>!e.eps);Q.__ser=SL}
 const target=new Date(d.getFullYear(),d.getMonth(),d.getDate());let cur=new Date(start),res=null,n=0;
 while(cur<=target&&n++<4000){const kk=ch+"|"+dkey(cur);const plan=planDay(cur,Q,ch);if(!AUTO_CACHE[kk])AUTO_CACHE[kk]=plan;res=AUTO_CACHE[kk];cur.setDate(cur.getDate()+1)}
 return res||[]}
function itemsFor(d,ch){ch=ch||CH;if(ch!=="jhtv")return LIB&&LIB.length?autoItems(d,ch):[{t:420,title:CHS[ch].name,sub:CHS[ch].sub,vid:"",list:JH_LIST,dur:0}];
 if(!RAW&&autoFor(d)&&LIB&&LIB.length)return autoItems(d,"jhtv");if(!RAW)return PAL0.map(p=>({t:toMin(p[0]),title:p[1],sub:p[2],vid:"",list:"",dur:0}));
 const items=RAW.slice(1).map(r=>({g:String(r[0]||"").trim().toLowerCase(),t:toMin(r[1]),title:String(r[2]||"").trim(),sub:String(r[3]||"").trim(),vid:vidId(r[4]),list:listId(r[4]),dur:toSec(r[6])})).filter(x=>x.t!==null&&x.title);
 const isDay=g=>{const m=g.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);return m&&+m[1]===d.getDate()&&+m[2]===d.getMonth()+1&&+m[3]===d.getFullYear()};
 const dated=items.filter(x=>isDay(x.g));
 if(autoFor(d)&&LIB&&LIB.length){const base=autoItems(d,"jhtv");if(!dated.length)return base;
  let pv=-1;const ev=dated.map(x=>{let t=x.t;while(t<pv)t+=1440;pv=t;return Object.assign({},x,{t})});
  const end=x=>x.t+(x.dur?x.dur/60:30);const keep=base.filter(b=>!ev.some(e=>b.t<end(e)&&end(b)>e.t));
  return keep.concat(ev).sort((p,q)=>p.t-q.t)}const list=dated.length?dated:items.filter(x=>!/\d/.test(x.g)&&dayMatch(x.g,d));
 let prev=-1;return list.map(x=>{let t=x.t;while(t<prev)t+=1440;prev=t;return Object.assign({},x,{t})})}
/* Due giornate autonome, senza trascinamento, notiziari, spot o playlist generiche.
   Rispetta il filtro Diritti impostato in Regia, senza cambiarlo. */
/* Ultime ore della giornata speciale: sceglie da 1 a 5 film ancora non visti oggi che arrivano più vicino a mezzanotte,
   preferendo quelli trasmessi meno. Un passaggio in più vale quanto 10 minuti scoperti. */
function specialTail(L,left,uses){let best=null,bs=left;const base=Math.min(...L.map(uses));const go=(from,sum,pen,pick)=>{const sc=left-sum+pen;if(pick.length&&sc<bs){bs=sc;best=pick}
  if(pick.length<5)for(let i=from;i<L.length&&bs>300;i++)if(sum+L[i].dur<=left)go(i+1,sum+L[i].dur,pen+600*(uses(L[i])-base),pick.concat(L[i]))};go(0,0,0,[]);return best||[]}
function xmasSpecialItems(d){
 const counts=new Map(),plans=[];let last="";
 for(let day=25;day<=d.getDate();day++){
  const dn=dnum(new Date(2026,11,day)),pool=new Map(),family=new Map();
  for(const it of LIB||[]){
   if(!it.on||!it.vid||it.src==="creator"||!dirOk(it.dir)||!Number.isInteger(it.dur)||it.dur<30||it.dur>86400||pubDn(it)>=dn)continue;
   if(it.tipo==="natale"){if(!pool.has(it.vid))pool.set(it.vid,it);continue}
   if((it.tipo==="normale"||it.tipo==="originals")&&it.dur>=2700&&
      (/^(film(?: fantasy)?|ragazzi e giovani)$/i.test(it.f||"")||(/^fede$/i.test(it.f||"")&&(it.cats||[]).includes("Kids")))&&
      (it.cats||[]).some(c=>c==="Famiglia"||c==="Kids")&&
      !/\b(?:ep\.|episodio|puntata)\s*\d*/i.test(it.title)&&
      !(it.cats||[]).some(c=>/^(documentari|serie|reality|horror)/i.test(c))&&!family.has(it.vid)){
    family.set(it.vid,it);
   }
  }
  const out=[],today=new Set();let sec=0,familyCount=0,tail=null;
  while(sec<86400){
   const remaining=86400-sec,uses=it=>counts.get(it.vid)||0;
   /* i video brevi una volta sola al giorno: prima riempivano l'ultima ora ripetendosi di continuo */
   const fitting=[...pool.values()].filter(it=>it.dur<=remaining&&!(it.dur<900&&today.has(it.vid)));
   if(!tail&&remaining<=25200)tail=specialTail([...pool.values()].filter(it=>!today.has(it.vid)&&it.dur>=900),remaining,uses);
   fitting.sort((a,b)=>uses(a)-uses(b)||Number(a.vid===last)-Number(b.vid===last));
   const backup=!fitting.length&&familyCount<2?[...family.values()]
    .filter(it=>it.dur<=remaining&&!pool.has(it.vid)&&!uses(it)).sort((a,b)=>b.dur-a.dur)[0]:null;
   const it=(tail&&tail.shift())||fitting[0]||backup;
   if(!it){
    out.push({t:sec/60,title:"🎄 Natale su JH TV",sub:"Intervallo natalizio",vid:"",list:XMAS_SLATE,dur:remaining});break;
   }
   const n=uses(it),title=it.title.replace(/^🎄\s*/,"");
   if(backup)familyCount++;
   out.push({t:sec/60,title:backup?title:(n?"Replica · ":"")+"🎄 "+title,
    sub:(backup?"Film per ragazzi · Speciale Natale":"Speciale Natale")+(it.sub?" · "+it.sub:""),vid:it.vid,list:"",dur:it.dur});
   counts.set(it.vid,n+1);today.add(it.vid);last=it.vid;sec+=it.dur;
  }
  plans.push(out);
 }
 return plans[plans.length-1];
}
/* 24 e 27 dicembre: soltanto film cristiani della Libreria, senza playlist generiche.
   Le due giornate sono indipendenti; privilegiati i titoli non ancora trasmessi nello speciale. */
function faithSpecialItems(d){
 const counts=new Map();let last="",out=[];
 for(const day of [24,27].filter(day=>day<=d.getDate())){
  const dn=dnum(new Date(2026,11,day)),pool=new Map();
  for(const it of LIB||[]){
   if(!it.on||!it.vid||it.src==="creator"||!dirOk(it.dir)||
      !(it.cats||[]).includes("Film cristiani")||it.tipo==="adulti"||
      !Number.isInteger(it.dur)||it.dur<2700||it.dur>86400||pubDn(it)>=dn||
      (it.cats||[]).some(c=>/^(documentari|serie|reality)/i.test(c)))continue;
   if(!pool.has(it.vid))pool.set(it.vid,it);
  }
  out=[];let sec=0,tail=null;const today=new Set();
  while(sec<86400){
   const remaining=86400-sec,uses=it=>counts.get(it.vid)||0;
   const fitting=[...pool.values()].filter(it=>it.dur<=remaining);
   fitting.sort((a,b)=>uses(a)-uses(b)||Number(a.vid===last)-Number(b.vid===last)||b.dur-a.dur);
   if(day===27&&!tail&&remaining<=25200)tail=specialTail([...pool.values()].filter(it=>!today.has(it.vid)),remaining,uses);
   const it=(tail&&tail.shift())||fitting[0];
   if(!it){out.push({t:sec/60,title:"Speciale Film cristiani",sub:"Intervallo",vid:"",list:FAITH_SLATE,dur:remaining});break;}
   out.push({t:sec/60,title:(uses(it)?"Replica · ":"")+it.title,
    sub:"Speciale Film cristiani"+(it.sub?" · "+it.sub:""),vid:it.vid,list:"",dur:it.dur});
   counts.set(it.vid,uses(it)+1);today.add(it.vid);last=it.vid;sec+=it.dur;
  }
 }
 return out;
}
/* Capodanno: Famiglia; Epifania: Fantasy (magia, fiabe e avventure fantastiche).
   Solo titoli interi della Libreria, con filtro diritti invariato. Si preferiscono
   film non ancora trasmessi e non natalizi a Capodanno; intervallo tematico se
   nessun titolo entra intero. Le date del Capodanno condividono il conteggio. */
function holidaySpecialItems(d,kind){
 const dates=kind==="famiglia"?(d.getFullYear()===2026?[new Date(2026,11,31)]:[new Date(2026,11,31),new Date(2027,0,1)]):[new Date(2027,0,6)];
 const counts=new Map();let out=[],last="";
 for(const date of dates){
  const dn=dnum(date),pool=new Map(),category=kind==="famiglia"?"Famiglia":"Fantasy",label=specialName(date,"jhtv");
  for(const it of LIB||[]){
   if(!it.on||!it.vid||it.src==="creator"||!dirOk(it.dir)||!(it.cats||[]).includes(category)||it.tipo==="adulti"||
      !Number.isInteger(it.dur)||it.dur<2700||it.dur>86400||pubDn(it)>=dn||
      !/^(film(?: fantasy)?|ragazzi e giovani|fede)$/i.test(it.f||"")||
      /\b(?:ep\.|episodio|puntata)\s*\d*/i.test(it.title)||
      (it.cats||[]).some(c=>/^(documentari|serie|reality|horror|live e dirette|crime|soap opera)/i.test(c)))continue;
   if(!pool.has(it.vid))pool.set(it.vid,it);
  }
  out=[];let sec=0,tail=null;const today=new Set();
  while(sec<86400){
   const left=86400-sec,uses=it=>counts.get(it.vid)||0;
   const fitting=[...pool.values()].filter(it=>it.dur<=left);
   const fresh=fitting.filter(it=>!today.has(it.vid)&&!uses(it));
   const unused=fitting.filter(it=>!today.has(it.vid));
   const eligible=fresh.length?fresh:unused.length?unused:fitting;
   const nonChristmas=eligible.filter(it=>it.tipo!=="natale");
   const preferred=kind==="famiglia"&&nonChristmas.length?nonChristmas:eligible;
   preferred.sort((a,b)=>uses(a)-uses(b)||Number(a.vid===last)-Number(b.vid===last)||b.dur-a.dur);
   if(!tail&&left<=25200){
    tail=specialTail(preferred,left,uses);
    const gap=pick=>left-pick.reduce((n,it)=>n+it.dur,0);
    // Prima i titoli nuovi; per i buchi lunghi, un altro film dello stesso genere
    // è preferibile a un cartello di quasi un'ora. Le repliche restano etichettate.
    if(gap(tail)>900){const more=specialTail(eligible,left,uses);if(gap(more)<gap(tail))tail=more;}
    if(gap(tail)>900){const more=specialTail(fitting,left,uses);if(gap(more)<gap(tail))tail=more;}
   }
   const it=(tail&&tail.shift())||preferred[0];
   if(!it){out.push({t:sec/60,title:label,sub:"Intervallo",vid:"",list:HOLIDAY_SLATE,dur:left});break;}
   out.push({t:sec/60,title:(uses(it)?"Replica · ":"")+it.title.replace(/^🎄\s*/,""),sub:label+(it.sub?" · "+it.sub:""),vid:it.vid,list:"",dur:it.dur});
   counts.set(it.vid,uses(it)+1);today.add(it.vid);last=it.vid;sec+=it.dur;
  }
 }
 return out;
}
/* giornata speciale di JH TV, se c'è: la guarda anche JH Commedia per non dare lo stesso film insieme */
function specialItems(d,ch){return isXmasSpecial(d,ch)?xmasSpecialItems(d):isFaithSpecial(d,ch)?faithSpecialItems(d):holidaySpecial(d,ch)?holidaySpecialItems(d,holidaySpecial(d,ch)):null}
/* JH Crime: la Libreria resta l'unica fonte; nessun fallback a playlist
   generiche e nessuna autorizzazione presunta. Palinsesto iniziale esplicito. */
const CRIME_SLATE="slate:crime";
const crimeRightsOk=d=>/^(produzione propria|proprio|autorizzazione (scritta|verificata)|licenza (verificata|autorizzata per jhtv))$/i.test(String(d||"").trim());
// Allowlist editorial of official YouTube embeds, not retransmission licences.
const CRIME_EMBEDS=Object.freeze({
 "lfFjJf_4jW8":[3106,"Best Documentary","doc"],
 "KFZrOQ0jH5g":[1904,"Nova Lectio","doc"],
 "ncCFgzu4U40":[4042,"il Punto Economico","doc"],
 "GmTKDWLpC1g":[2120,"il Punto Economico","doc"],
 "gOVWCyx_L2M":[3397,"Best Documentary","doc"],
 "Rtd7TeT2U0Q":[2255,"Nova Lectio","doc"],
 "hNd5lbsF6C8":[6639,"Cinema FilmIsNow","film"],
 "uIl5rnNYh6A":[5781,"Cinema FilmIsNow","film"],
 "IqPg6o1B2AE":[5634,"Film&Clips","film"],
 "3Yp5lEeW8f0":[5773,"Cinema FilmIsNow","film"],
 "XfWjBWCTcvY":[5206,"Film&Clips","film"],
 "xVFEHSFl6po":[7202,"Cinema FilmIsNow","film"],
 "eCoUuMwxZUc":[6224,"Moviedome IT","film"]
});
const crimeEmbedOk=v=>Object.prototype.hasOwnProperty.call(CRIME_EMBEDS,v);
function crimePlan(d,lib){
 const pool=(lib||[]).filter(it=>it.on&&it.vid&&it.src!=="creator"&&
   (crimeRightsOk(it.dir)||String(it.dir||"").trim().toLowerCase()==="da verificare"&&crimeEmbedOk(it.vid))&&
   (it.cats||[]).includes("Crime")&&Number.isInteger(it.dur)&&it.dur>0&&it.dur<=86400&&!/natale|pasqua/i.test(it.tipo||""))
 .filter(it=>{const pub=String(it.pub||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return !pub||new Date(+pub[3],+pub[2]-1,+pub[1],0)<=d})
 .map(it=>{const e=CRIME_EMBEDS[it.vid];return {...it,dur:crimeEmbedOk(it.vid)?e[0]:it.dur,kind:crimeEmbedOk(it.vid)?e[2]:"doc",embed:crimeEmbedOk(it.vid),night:it.tipo==="adulti"||crimeEmbedOk(it.vid)&&e[2]==="film"}});
 const day=Math.floor(new Date(d.getFullYear(),d.getMonth(),d.getDate(),12).getTime()/864e5);
 let t=0,k=((day*3%Math.max(1,pool.length))+pool.length)%Math.max(1,pool.length),last="";const out=[],END=86400,counts=new Map();
 const row=(sec,title,sub,vid,list,dur)=>out.push([hhmm(Math.floor(sec/60)),title,sub,vid,list,sec/60,dur,0,0]);
 const slate=(end)=>{if(end>t){row(t,pool.length<3?"JH Crime · Programmazione in avvio":"JH Crime · Intervallo","Inchieste, documentari e film · prossimo programma","","slate:crime",end-t);t=end}};
 while(t<END){
  const options=[];
  for(let n=0;n<pool.length;n++){const it=pool[(k+n)%pool.length];
   if(it.night&&!(t<420*60&&t+it.dur<=420*60||t>=(it.vid==="IqPg6o1B2AE"?1410:ADULT_FROM)*60&&t+it.dur<=END))continue;
   if(it.dur>END-t)continue;
   if(pool.some(x=>x.kind==="film")&&t<ADULT_FROM*60&&t>=420*60&&t+it.dur>ADULT_FROM*60)continue;
   options.push({it,n,count:counts.get(it.vid)||0});
  }
  const dark=t<420*60||t>=ADULT_FROM*60;
  options.sort((a,b)=>(dark?((b.it.kind==="film")-(a.it.kind==="film")):0)||a.count-b.count||((a.it.kind===last)-(b.it.kind===last))||a.n-b.n);
  if(!options.length){slate(Math.min(END,(Math.floor(t/900)+1)*900));continue}
  const {it:pick,n,count}=options[0];k=(k+n+1)%pool.length;counts.set(pick.vid,count+1);last=pick.kind;
  row(t,pick.title,((pool.length<3)?"Replica · palinsesto in avvio · ":count?"Replica · ":"")+(pick.embed?"YouTube · "+CRIME_EMBEDS[pick.vid][1]:pick.sub||"JH TV"),pick.vid,"",pick.dur);t+=pick.dur;
  const wait=pool.length<3?Math.ceil(t/900)*900:Math.ceil(t/60)*60;
  slate(Math.min(END,wait===t&&pool.length<3?t+60:wait));
 }
 return out;
}
function buildTodayBase(dd,ch){ch=ch||CH;const d=dd?new Date(dd):new Date(),y=new Date(d);y.setDate(d.getDate()-1);if(ch==="crime")return crimePlan(d,LIB);
 const sp=specialItems(d,ch);if(sp)return sp.map(x=>[hhmm(Math.floor(x.t)),x.title,x.sub,x.vid,x.list,x.t,x.dur,0]);
 const yi=itemsFor(y,ch);const carry=yi.filter((x,k)=>x.t>=1440||x.t*60+x.dur>(ch==='jhtv'?86400:86400-900)||k===yi.length-1).map(x=>Object.assign({},x,{t:x.t-1440}));
 const today=itemsFor(d,ch).filter(x=>x.t<1440);let all=carry.filter(x=>ch!=="jhtv"||!jhCinemaDay(d)||x.t<0||!x.vid||!LIB?.some(it=>it.vid===x.vid&&!jhCinemaAllowed(it,d))).concat(today).sort((p,q)=>p.t-q.t);
 const cinema=ch==="jhtv"&&jhCinemaDay(d);
 if(!cinema){all=mergeLive(all,d,ch);
 if(d.getDay()===0&&ch==="jhtv")all=withAngelus(all);}
 if(ch!=="jhtv"){let pe=-1e9;all=all.filter(x=>{if(x.t<pe-1)return false;pe=isFilmTheme(ch)&&!x.live?themedEnd(x.t,x.dur||0):x.t+(x.dur?x.dur/60:0);return true})}
 if(ch==="jhtv")all=gapFill(all,d);
 if(isFilmTheme(ch))all=withHourlySpots(all);else {all=withSpots(all);all=withPromos(all)}
 if(cinema){all=mergeLive(all,d,ch,true);if(d.getDay()===0)all=all.concat([{...ANGELUS}]).sort((a,b)=>a.t-b.t)}
 return all.map(x=>{const p=[hhmm(Math.floor(((x.t%1440)+1440)%1440)),x.title,x.sub,x.vid,x.list,x.t,x.dur,x.live?1:0];if(isFilmTheme(ch))p.push(x.off||0);return p})}
/* Palinsesto continuo: i minuti liberi tra un programma e l'altro si riempiono con contenuti brevi («pillole») */
function gapFill(all,d){const pool=(LIB||[]).filter(it=>jhCinemaAllowed(it,d)&&it.on&&it.vid&&it.dur>0&&it.dur<=900&&!/episodio|\bep\.|puntata/i.test(it.title)&&it.tipo!=="adulti"&&it.tipo!=="natale"&&!/news|notizi/.test(it.f||""));if(!pool.length)return all;
 const dn=Math.floor(d.getTime()/864e5);let k=0;const out=[];
 for(let i=0;i<all.length;i++){const x=all[i];out.push(x);const nx=all[i+1];if(!nx||!x.dur)continue;let t=Math.ceil(x.t+x.dur/60)+1;let left=nx.t-t;if(left<4)continue;let tries=0;
  while(left>=3&&tries++<pool.length){const it=pool[(dn*13+k++)%pool.length];const m=Math.ceil(it.dur/60);if(m+1<=left){out.push({t,title:it.title,sub:"Pillola · "+(it.sub||""),vid:it.vid,list:"",dur:it.dur});t+=m+1;left-=m+1}}}
 return out}
/* ===== JH TV LIVE: dirette vere dal foglio «Dirette» della Regia ===== */
let VOL=100;try{const v=+localStorage.getItem("jh_vol");if(v>0&&v<=100)VOL=v}catch(e){}
let DIRS=[],DIRSIG="";const LIVEST={};
/* Control Room JH NEWS: stato in tempo reale (vedi cr.js) */
let CRV={onair:null,breaking:null,news:[],live:[]};
function crLives(){return(CRV.live||[]).map(x=>{const d=new Date(x.start);return{on:true,g:String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0")+"/"+d.getFullYear(),t:d.getHours()*60+d.getMinutes(),dur:(+x.min||30)*60,title:x.title||"In collegamento",sub:"In collegamento da "+(x.place||""),vid:vidId(x.link),ch:"jh news"}}).filter(x=>x.vid)}
async function loadDirette(){try{const r=await fetch("https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet=Dirette&headers=1&t="+Date.now());if(!r.ok)return;const t=await r.text();if(/^\s*</.test(t))return;
 const L=jhByName(parseCSV(t),JH_COLS.dirette,"Dirette").slice(1).map(r=>({on:/^s[iì]/i.test(String(r[0]||"").trim()),g:String(r[1]||"").trim().toLowerCase(),t:toMin(r[2]),dur:toSec(r[3])||3600,title:String(r[4]||"").trim(),sub:String(r[5]||"").trim(),vid:vidId(r[6]),ch:String(r[7]||"").trim().toLowerCase(),od:!/^no$/i.test(String(r[8]||"").trim())})).filter(x=>x.on&&x.vid&&x.t!=null&&x.title);
 const sig=JSON.stringify(L);if(sig===DIRSIG)return;DIRSIG=sig;DIRS=L;try{if(LIB)odxRefresh()}catch(e){}try{refreshPal();renderPal()}catch(e){}}catch(e){}}
function dirOn(x,ch){const c=x.ch;if(!c||/tutt/.test(c))return true;if(ch==="azione")return/azion/.test(c);if(ch==="news")return/news/.test(c);if(ch==="avventura")return/avventur/.test(c);if(ch==="animazione")return/animaz/.test(c);if(ch==="commedia")return/commedi/.test(c);if(ch==="crime")return/crime/.test(c);return!/azion|news|avventur|animaz|commedi|crime/.test(c)}
function dirDay(g,d){if(!g||g==="oggi"){const n=new Date();return d.getDate()===n.getDate()&&d.getMonth()===n.getMonth()&&d.getFullYear()===n.getFullYear()}
 const m=g.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m)return+m[1]===d.getDate()&&+m[2]===d.getMonth()+1&&+m[3]===d.getFullYear();return dayMatch(g,d)}
function mergeLive(all,d,ch,preserve=false){const DIRS2=DIRS.concat(crLives());if(!DIRS2.length)return all;const y=new Date(d);y.setDate(d.getDate()-1);const L=[];
 for(const[dd,off]of[[y,-1440],[d,0]])for(const x of DIRS2)if(dirOn(x,ch)&&dirDay(x.g,dd))L.push({t:x.t+off,title:x.title,sub:x.sub||"In diretta su "+CHS[ch].name,vid:x.vid,list:"",dur:x.dur,live:true});
 if(!L.length)return all;if(preserve)return all.concat(L).sort((a,b)=>a.t-b.t);const out=[];
 for(const b of all){const bs=b.t,be=b.t+(b.dur?b.dur/60:30);let keep=true,cut=null;
  for(const e of L){const es=e.t,ee=e.t+e.dur/60;if(bs<ee&&be>es){if(bs<es-5)cut=Math.min(cut==null?1e9:cut,es);else keep=false}}
  if(!keep)continue;out.push(cut!=null?Object.assign({},b,{dur:Math.max(60,Math.round((cut-bs)*60))}):b)}
 return out.concat(L).sort((p,q)=>p.t-q.t)}
setInterval(loadDirette,60000);setTimeout(loadDirette,0);
if(REGIAM)window.__regia.blocchi=(day)=>({state:JH_BLOCK_STATUS,values:(JH_BLOCKS.get(day)?.values||["","","",""]).slice(),automatico:autoFor(new Date(day+"T12:00:00")),history:JH_BLOCK_LOG.map(r=>({...r,values:r.values.slice()}))});
setInterval(loadJHBlocks,60000);setTimeout(loadJHBlocks,0);

/* Pubblicità JH TV: uno spot circa ogni 60 minuti, nelle pause tra un programma e l'altro (non interrompe mai un programma) */
const SPOT={vid:"Q5Cn1NxBUBU",title:"Pubblicità",sub:"JH TV – La televisione di JH STUDIOS"};
const spotDur=()=>{let d=0;try{d=+localStorage.getItem("jh_spot_dur")||0}catch(e){}return d>5&&d<600?d:60};
/* Spot promozionali ufficiali JH TV: rotazione deterministica nelle pause; riserva la durata effettiva di ogni clip. */
const PROMO={src:"spot_jhtv.mp4",sec:8,title:"Spot JH TV",sub:"JH TV – La televisione di JH STUDIOS",list:"clip:spot",gapMin:30};
const PROMO_CINEMA={...PROMO,src:"spot_jhtv_accendi_cinema.mp4",sec:22,title:"Spot JH TV · Accendi il tuo cinema",sub:"JH TV – Diretta TV, On Demand, Originals e News"};
const PROMOS=[PROMO_CINEMA,PROMO];
const promoList=p=>p&&(Array.isArray(p)?p[4]:p.list);
const isPromo=p=>!!p&&(promoList(p)===PROMO.list||HOURLY_SPOTS.some(a=>a.list===promoList(p)));
const promoFor=p=>HOURLY_SPOTS.find(a=>a.list===promoList(p))||(isPromo(p)&&(Array.isArray(p)?p[6]:p.dur)===PROMO_CINEMA.sec?PROMO_CINEMA:PROMO);
const isSpot=p=>!!p&&((Array.isArray(p)?p[3]:p.vid)===SPOT.vid||isPromo(p));
function withSpots(all){const sd=spotDur(),sm=Math.ceil(sd/60);const out=[];let last=-1e9;
 all.forEach((x,k)=>{out.push(x);if(x.live&&!x.dur)return;const nx=all[k+1];if(!nx||!x.dur)return;const end=x.t+x.dur/60;const at=Math.ceil(end);
  if(x.live)last=end;
  if(nx.t-at>=sm&&end-last>=50){out.push({t:at,title:SPOT.title,sub:SPOT.sub,vid:SPOT.vid,list:"",dur:sd,spot:1});last=at}});
 return out}
/* Spot JH TV nel palinsesto: alla fine di ogni pausa, subito prima del programma successivo (mai dentro un programma, mai due di fila).
   Frequenza equilibrata: al massimo uno ogni 30 minuti, ma sempre prima delle prime visioni e delle produzioni Originals. */
function promoMust(x){if(!x||!x.vid)return false;if(/^Prima visione/.test(x.sub||""))return true;try{const it=(LIB||[]).find(i=>i.vid===x.vid);if(!it)return false;if(it.tipo==="originals")return true;const m=String(it.pub||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m){const d=new Date();return +m[1]===d.getDate()&&+m[2]===d.getMonth()+1&&+m[3]===d.getFullYear()}}catch(e){}return false}
function withPromos(all){const out=[];let last=-1e9,nextPromo=0;
 for(let k=0;k<all.length;k++){const x=all[k],nx=all[k+1];out.push(x);if(!nx||isSpot(nx)||isPromo(x))continue;if(x.live&&!x.dur)continue;
  const must=promoMust(nx)||(nx.vid&&nx.t>=1200&&nx.t<=1230);if(!must&&nx.t-last<PROMO.gapMin)continue;
  if(!x.dur)continue;
  // Preferisce a turno il nuovo spot lungo e quello breve; se la pausa è corta usa solo quello che entra intero.
  for(const j of [nextPromo,1-nextPromo]){const p=PROMOS[j],S=p.sec/60;let end=x.t+x.dur/60,shortened=null;
   // Si può accorciare solo una playlist di riempimento, mai un film o una diretta.
   if(nx.t-end<S+.02&&!x.vid&&x.list&&!x.live&&x.dur>p.sec+60){shortened=Object.assign({},x,{dur:Math.max(60,Math.floor((nx.t-S-x.t)*60)-2)});end=x.t+shortened.dur/60}
   if(nx.t-end<S+.02)continue;
   if(shortened)out[out.length-1]=shortened;
   out.push({t:nx.t-S,title:p.title,sub:p.sub,vid:"",list:p.list,dur:p.sec,promo:1});last=nx.t;nextPromo=1-j;break;
  }}
 return out}
/* Domenica: Angelus in diretta da Vatican News (interrompe la programmazione) */
const ANGELUS={t:720,dur:20*60,title:"✝ Angelus · in diretta",sub:"Da Piazza San Pietro · da Vatican News",vid:"r6_6NNEwFgg",list:"",live:true};
function withAngelus(all){const A=ANGELUS,end=A.t+A.dur/60;const out=[];
 all.forEach(x=>{if(x.t>=A.t&&x.t<end){const y=Object.assign({},x,{t:end});const prev=out[out.length-1];if(prev&&prev.t===end)out.pop();out.push(y)}else out.push(x)});
 out.push(Object.assign({},A));return out.sort((p,q)=>p.t-q.t)}
function slot(){const d=(CH==="jhtv"||CH==="news"||isFilmTheme(CH))?tgRomeDate():new Date(),n=d.getHours()*60+d.getMinutes()+d.getSeconds()/60;let i=-1;PAL.forEach((p,j)=>{if(p[5]<=n)i=j});
 if(i<0)i=0;const p=PAL[i],st=p[5];const nx=i+1<PAL.length?PAL[i+1]:PAL[0];const nextStart=i+1<PAL.length?nx[5]:PAL[0][5]+1440;
 const end=p[6]?Math.min(st+p[6]/60,nextStart):nextStart;const gap=n>=end&&n<nextStart;
 let uj=i+1;while(uj<PAL.length&&isSpot(PAL[uj]))uj++;const up=uj<PAL.length?PAL[uj]:nx,upAt=uj<PAL.length?hhmm(((PAL[uj][5]%1440)+1440)%1440):hhmm(((nextStart%1440)+1440)%1440);
 const base={i,p,off:Math.max(0,Math.floor((n-st)*60)),mediaOff:tgOffset(p)+Math.max(0,Math.floor((n-st)*60)),next:nx,nextAt:hhmm(((nextStart%1440)+1440)%1440),gapMin:nextStart-n,up,upAt};
 if(gap)return Object.assign(base,{gap:true,key:"gap|"+nx.join("|"),pct:100});
 return Object.assign(base,{gap:false,rem:end-n,key:p.join("|"),pct:Math.min(100,Math.max(0,(n-st)/(end-st)*100))})}
let selDay=0;const GGL=["Dom","Lun","Mar","Mer","Gio","Ven","Sab"],MM=["gen","feb","mar","apr","mag","giu","lug","ago","set","ott","nov","dic"];
function renderDays(){const el=document.getElementById("days");const t=new Date();el.innerHTML=[0,1,2,3,4,5,6].map(k=>{const d=new Date(t);d.setDate(t.getDate()+k);
 return `<button role="tab" aria-selected="${k===selDay}" data-day="${k}"><b>${k===0?"Oggi":k===1?"Domani":GGL[d.getDay()]}</b><span>${d.getDate()} ${MM[d.getMonth()]}</span></button>`}).join("")}
const EPX=4;let epgDayShown=-1,epgTouched=false;let palCh="";/* "" = canale scelto nel televisore, "all" = tutti insieme */
function epgFas(t){t=((t%1440)+1440)%1440;return t<360?"n0":t<720?"m":t<1080?"p":t<1410?"s":"n1"}
const EFN={n0:["Dalla notte","00–06"],m:["Mattina","06–12"],p:["Pomeriggio","12–18"],s:["Sera","18–23:30"],n1:["Notte","dalle 23:30"]};
function epgEnds(L){return L.map((p,j)=>{const nx=j+1<L.length?L[j+1][5]:null;let e=p[6]?p[5]+p[6]/60:(nx!=null?nx:p[5]+90);if(nx!=null)e=Math.min(e,nx);if(nx==null&&!p[6])e=Math.max(e,1440);return e})}
/* Un film ripreso dopo il TG resta un programma solo: le riprese non si elencano e la fine è quella vera. pz = [inizio, fine] della pausa */
function epgRipresa(L,p){return tgOffset(p)>0&&L.some(q=>q!==p&&q[3]===p[3]&&!tgOffset(q))}
function epgFilm(L,E,j){const p=L[j];if(!p[3]||p[7]||tgOffset(p))return{e:E[j],sec:p[6]||0,pz:null};const f=tgFilm(L,p),r=f.end>E[j]+.1?L.find((q,k)=>k>j&&q[3]===p[3]&&tgOffset(q)>0):null;return r?{e:f.end,sec:f.sec,pz:[E[j],r[5]]}:{e:E[j],sec:p[6]||0,pz:null}}
/* Metadati di presentazione: derivano esclusivamente dai pezzi realmente
   programmati, senza stimare la durata del TG né modificare la ripresa. */
const tgPauseFilm=p=>p&&p[3]&&!p[7]&&!editorialPause(p)&&!isSpot(p)&&!nativeOriginalIs(p);
const tgPauseClock=m=>{const s=((Math.round(m*60)%86400)+86400)%86400,h=Math.floor(s/3600),mi=Math.floor(s/60)%60;return hhmm(h*60+mi)+(s%60?":"+String(s%60).padStart(2,"0"):"")};
const tgPausePoint=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
const tgPauseNow=()=>{const n=tgRomeDate();return n.getHours()*60+n.getMinutes()+n.getSeconds()/60};
function tgPauseInfo(ch,R,p){
 if(ch!=="jhtv"||!tgPauseFilm(p)||!R)return[];
 let j=R.findIndex(q=>q[3]===p[3]&&q[1]===p[1]&&Math.abs(q[5]-p[5])<.001&&tgOffset(q)===tgOffset(p));
 if(j<0)return[];
 const P=[];let prev=R[j],stop=null;
 for(let k=j+1;k<R.length;k++){const q=R[k];
  if(tgIs(q)){if(!stop)stop=q;continue}
  if(editorialPause(q)||String(q[4]||"").startsWith("clip:hourly-"))continue;
  if(!tgPauseFilm(q)||q[3]!==prev[3]||q[1]!==prev[1]||tgOffset(q)!==tgOffset(prev)+prev[6])break;
  if(stop)P.push({film:p,stopAt:prev[5]+prev[6]/60,tgAt:stop[5],resumeAt:q[5],off:tgOffset(q),tgTitle:stop[1]});
  prev=q;stop=null;
 }
 return P;
}
function tgPausePick(P,m){return P.find(q=>q.stopAt<=m&&m<q.resumeAt)||P.find(q=>m<q.stopAt)||null}
function tgPauseTimeline(q,m,R,compact=false){
 if(!q)return "";
 const paused=q.stopAt<=m&&m<q.resumeAt,tg=paused&&R.some(p=>tgIs(p)&&p[5]<=m&&m<p[5]+p[6]/60);
 const title=paused?(tg?"TG in onda · film in pausa":"Film in pausa"):"Pausa TG programmata";
 const line=(paused?"Riprende alle ":"Ripresa alle ")+tgPauseClock(q.resumeAt)+" dallo stesso punto";
 if(compact)return '<span class="jh-tg-mini" data-tg-pause="'+(paused?"paused":"upcoming")+'"><span>'+title+'</span><span>TG '+tgPauseClock(q.tgAt)+' · '+line+'</span></span>';
 return '<div class="jh-tg-pausa" data-tg-pause="'+(paused?"paused":"upcoming")+'" role="group" aria-label="Pausa del film per il telegiornale"><p class="jh-tg-head"><span class="jh-tg-dot"></span><b>'+title+'</b></p><div class="jh-tg-steps"><span><small>Film</small><strong>'+tgPauseClock(q.stopAt)+'</strong><em>Pausa</em></span><span'+(tg?' aria-current="step"':'')+'><small>Telegiornale</small><strong>'+tgPauseClock(q.tgAt)+'</strong><em>'+esc(oaClean(q.tgTitle))+'</em></span><span><small>Ripresa</small><strong>'+tgPauseClock(q.resumeAt)+'</strong><em>Stesso punto</em></span></div><p>'+line+' ('+tgPausePoint(q.off)+').</p></div>';
}
function catsOf(p){if(!p)return[];if(tgIs(p))return["Notizie"];if(p[7])return["Live e dirette"];const it=p[3]&&(LIB||[]).find(x=>x.vid===p[3]);return it&&it.cats?it.cats:[]}
function gMatch(p){return !GSEL.size||catsOf(p).some(c=>GSEL.has(c))}
function renderPal(){const sl=document.getElementById("sl");const d0=new Date();d0.setDate(d0.getDate()+selDay);d0.setHours(12,0,0,0);
 const L=epgList(CH,selDay);if(!L||!L.length){sl.innerHTML=`<li><div><b>Palinsesto non ancora disponibile</b></div></li>`;return}
 const E=epgEnds(L),nowM=(()=>{const n=new Date();return n.getHours()*60+n.getMinutes()+n.getSeconds()/60})(),s=selDay===0?slot():null;
 // griglia
 let ru="";for(let m=0;m<=1440;m+=30)ru+=`<i class="${m%60?"h":"f"}" style="left:${m*EPX}px">${m%60?"":hhmm(m%1440)}</i>`;
 document.getElementById("eruler").innerHTML=ru;document.getElementById("ein").style.width=(1440*EPX+40)+"px";
 const riga=(ch,LL,EE)=>{const V=[];LL.forEach((p,j)=>{if(isSpot(p))return;const a=Math.max(0,p[5]),b=Math.min(1440,EE[j]);if(b<=a)return;const c=selDay>0?"":p[5]<=nowM&&EE[j]>nowM?"on":EE[j]<=nowM?"past":"",u=V[V.length-1],k=(b-a)*EPX<56;
   if(k&&c!=="on"&&u&&u.k&&u.c===c&&a-u.b<6){u.b=b;u.n++;return}V.push({p,j,a,b,c,k:k&&c!=="on",n:1})});
  return V.map(({p,j,a,b,c,n})=>{const w=(b-a)*EPX-4;
   if(n>1)return `<button class="eb brevi${ch===CH?"":" oth"} ${c}${w<120?" sm":""}${w<46?" xs":""}" style="left:${a*EPX}px;width:${w}px" data-brevi="${j}" data-dch="${ch}" aria-label="${n} programmi brevi su ${esc(CHS[ch].name)} dalle ${esc(p[0])}: aprili nell'elenco"><small>${esc(p[0])}</small><b>${n} brevi</b></button>`;
   return `<button class="eb${ch===CH?"":" oth"} ${c}${GSEL.size&&!gMatch(p)?" gdim":""}${vmOf(p[3])?" vm14":""}${w<120?" sm":""}${w<46?" xs":""}${w>1800?" lungo":""}" style="left:${a*EPX}px;width:${w}px" data-j="${j}" data-dch="${ch}" title="${esc(CHS[ch].name+" · "+p[0]+" · "+p[1])}"><small>${esc(p[0])}${c==="on"?' <em>IN ONDA</em>':""}</small><b>${esc(p[1])}</b>${w>220?`<span>${esc(p[2]||"")}</span>`:""}${c==="on"?`<i class="ebp" style="width:${Math.min(100,(nowM-p[5])/(EE[j]-p[5])*100).toFixed(1)}%"></i>`:""}</button>`}).join("")};
 document.getElementById("erow").innerHTML=riga(CH,L,E);
 try{const chN=c=>`<i class="${chCls(c).trim()}">${CHNUM[c]}</i>${esc(CHS[c].name)}`;const cella=(id,c)=>{const b=document.getElementById(id);b.innerHTML=chN(c);b.parentElement.dataset.gnw=c;b.parentElement.setAttribute("aria-label","Guarda "+CHS[c].name+" in diretta")};const oth=(ch,rid,nid)=>{const L2=epgList(ch,selDay);document.getElementById(rid).innerHTML=riga(ch,L2,epgEnds(L2));
   cella(nid,ch)};
  CHORD.filter(c=>c!==CH).forEach((c,i)=>oth(c,"erow"+(i+2),"ech"+(i+2)+"n"));
  cella("ech1n",CH)}catch(e){}
 const en=document.getElementById("enow");if(selDay===0){en.hidden=false;en.style.left=(nowM*EPX)+"px";en.firstChild.textContent=hhmm(Math.floor(nowM));}else{en.hidden=true}
 document.getElementById("egoto").hidden=selDay!==0;
 if(epgDayShown!==selDay||!epgTouched){if(epgDayShown!==selDay)epgTouched=false;epgDayShown=selDay;const sc=document.getElementById("escroll");const x=selDay===0?Math.max(0,(nowM-45)*EPX):360*EPX-20;sc.scrollLeft=x;requestAnimationFrame(()=>{if(!epgTouched)sc.scrollLeft=x})}
 // elenco: un canale oppure tutti insieme, in ordine d'orario
 const lch=palCh||CH,all=lch==="all";const R=[],tgRaw=(all||lch==="jhtv")?epgRawList("jhtv",selDay):[],tgNow=selDay===0?tgPauseNow():-Infinity;(all?CHORD:[lch]).forEach(ch=>{const LL=ch===CH?L:epgList(ch,selDay),EE=ch===CH?E:epgEnds(LL);
  LL.forEach((p,j)=>{if(isSpot(p)||!p[1]||epgRipresa(LL,p))return;const f=epgFilm(LL,EE,j),pause=tgPausePick(tgPauseInfo(ch,tgRaw,p),tgNow);R.push({ch,p,j,...f,pause,st:selDay>0?"":f.e<=nowM?"past":p[5]<=nowM?"on":""})})});
 if(all)R.sort((a,b)=>a.p[5]-b.p[5]||CHORD.indexOf(a.ch)-CHORD.indexOf(b.ch));
 const cats={};R.forEach(r=>catsOf(r.p).forEach(c=>{cats[c]=(cats[c]||0)+1}));
 const fb=document.getElementById("pdflt"),fx=fb.scrollLeft;fb.innerHTML=`<button type="button" data-flt="" aria-pressed="${!GSEL.size}">Tutti</button>`+CATS.filter(c=>cats[c]||GSEL.has(c)).map(c=>`<button type="button" data-flt="${esc(c)}" aria-pressed="${GSEL.has(c)}">${esc(c)} <small>${cats[c]||0}</small></button>`).join("");fb.scrollLeft=fx;
 {const g=document.getElementById("gfb");g.textContent="Generi"+(GSEL.size?" · "+GSEL.size:"");g.classList.toggle("on",!!GSEL.size)}
 document.querySelectorAll("[data-pch]").forEach(b=>{const on=b.dataset.pch===lch;b.setAttribute("aria-selected",on);b.classList.toggle("on",on);const c=b.parentElement;if(on&&b.offsetParent&&c.dataset.v!==lch){c.dataset.v=lch;c.scrollLeft+=b.getBoundingClientRect().left-c.getBoundingClientRect().left-60}});
 const S=R.filter(r=>!GSEL.size||gMatch(r.p));
 {const dn=d0.getDay(),th=all?"Tutti i canali":lch==="jhtv"?(specialName(d0,lch)||(jhCinemaDay(d0)?(dn===0?"Domenica · Fede e cinema":"Cinema · Generi a rotazione"):dn===0?"Domenica: fede, ragazzi al mattino e il film della sera":(THEMES[dn]||["Sabato nerd e fantasy"])[0])):{azione:"Film d'azione a rotazione",news:"Informazione 24 ore su 24",avventura:"Film d'avventura a rotazione",animazione:"Film d'animazione a rotazione",commedia:"Commedie a rotazione",crime:"Documentari e inchieste · palinsesto in avvio"}[lch];
  const nF=S.filter(r=>!tgIs(r.p)&&r.p[6]>=3600).length;document.getElementById("pdsum").innerHTML=`<b>${esc(th)}</b> <span>${S.length} ${S.length===1?"programma":"programmi"}${nF?" · "+nF+" film":""}</span>`}
 const dayStart=new Date(d0);dayStart.setHours(0,0,0,0);
 let h="",lastF="";S.forEach(r=>{const p=r.p,c=r.st,fk=p[5]<0?"n0":epgFas(p[5]);
  if(fk!==lastF){lastF=fk;h+=`<li class="egh${S.every(q=>(q.p[5]<0?"n0":epgFas(q.p[5]))!==fk||q.st==="past")?" past":""}" id="eg-${fk}"><b>${EFN[fk][0]}</b></li>`}
  const t=gTitle(p),vid=p[7]?(c==="past"&&odFind(p[3])?p[3]:""):p[3],at=dayStart.getTime()+p[5]*60000,fut=c===""&&at>Date.now(),ron=fut&&remHas(p[3]||p[1],at),hm=m=>hhmm(Math.floor(((m%1440)+1440)%1440));
  const badges=[p[7]?'<em class="b-live">DIRETTA</em>':"",vmOf(vid)?'<em class="vm">VM 14</em>':"",/replica/i.test(p[1]+" "+p[2])?'<em class="b-rep">Replica</em>':""].join("");
  const act=c==="on"?`<button type="button" class="glx main" data-gnw="${r.ch}" aria-label="${r.pause&&tgNow>=r.pause.stopAt&&tgNow<r.pause.resumeAt?"Guarda la diretta · film in pausa":"Guarda "+esc(t)+" su "+esc(CHS[r.ch].name)}">${oaSvg("play")}</button>`:c==="past"&&vid&&odFind(vid)?`<button type="button" class="glx" data-od="${esc(vid)}" aria-label="Rivedi ${esc(t)}">${oaSvg("restart")}</button>`:fut?`<button type="button" class="glx${ron?" on":""}" data-prem="${at}" aria-pressed="${ron}" aria-label="${ron?"Togli il promemoria di":"Ricordami"} ${esc(t)}">${oaSvg(ron?"bellon":"bell")}</button>`:"";
  h+=`<li class="${c}${chCls(r.ch)}${r.sec>=3600&&!tgIs(p)?" film":r.sec&&r.sec<=600&&c!=="on"?" breve":""}" data-ch="${r.ch}" data-j="${r.j}"><button type="button" class="glb" data-row="1"><time>${hm(p[5])}</time><span class="glt">${vid?`<img loading="lazy" decoding="async" alt="" src="https://i.ytimg.com/vi/${esc(vid)}/mqdefault.jpg">`:'<img class="elg" alt="" src="logo-bug.png">'}</span><span class="gli">${all?`<small class="glc"><i>${CHNUM[r.ch]}</i>${esc(CHS[r.ch].name)}</small>`:""}<b>${esc(t)}</b><small>${c==="on"?`<strong>${tgSempre(p)?"Sempre in onda":r.pause&&tgNow>=r.pause.stopAt&&tgNow<r.pause.resumeAt?"In pausa per il TG":"In onda fino alle "+hm(r.e)}</strong>`:esc([r.sec?fmtDur(r.sec):"",p[2]||""].filter(Boolean).join(" · "))}</small>${tgPauseTimeline(r.pause,tgNow,tgRaw,true)}${badges}${c==="on"?`<span class="glp"><i style="width:${Math.min(100,(nowM-p[5])/(r.e-p[5])*100).toFixed(1)}%"></i></span>`:""}</span></button>${act}</li>`});
 if(!S.length)h=`<li class="egh"><b>Nessun programma dei generi scelti in questo giorno</b></li><li class="glno"><button type="button" class="gfb" data-nof="1">Mostra tutti i generi</button></li>`;
 sl.innerHTML=h;const nP=S.filter(r=>r.st==="past").length,pb=document.getElementById("pastbtn"),op=sl.classList.contains("showpast");pb.hidden=!nP;pb.setAttribute("aria-expanded",op);pb.textContent=op?"Nascondi i programmi già andati in onda":nP+(nP===1?" programma già andato in onda":" programmi già andati in onda");
 document.getElementById("samp").textContent=selDay>0?"Gli orari dei prossimi giorni possono cambiare.":"";updNow()}
