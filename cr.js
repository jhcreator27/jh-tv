/* JH NEWS · collegamento in tempo reale Control Room → sito.
   I comandi viaggiano su un canale pubblico (ntfy.sh) ma sono firmati con la chiave della regia:
   il sito accetta solo messaggi con firma valida, quindi nessuno può mandare in onda grafiche false. */
(function(){
const TOPIC="jhnews-cr-8bb6decda43da7668f",BASE="https://ntfy.sh/"+TOPIC;
const PUB={kty:"EC",crv:"P-256",x:"1itw6Evdim-a6QW354aPvtymBb1Lvwp3ZSFlcPmUh54",y:"Jsx41U-O9tzx82ICJH-xm_sLz25qRNlM34o2eaaHvOM",ext:true};
const H12=12*3600e3;
const enc=b=>{let s="";new Uint8Array(b).forEach(c=>s+=String.fromCharCode(c));return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")};
const dec=s=>{s=String(s).replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";const b=atob(s);return Uint8Array.from(b,c=>c.charCodeAt(0))};
const ALG={name:"ECDSA",hash:"SHA-256"};let pk=null;
const pubKey=()=>pk||(pk=crypto.subtle.importKey("jwk",PUB,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]));
async function verify(env){try{return await crypto.subtle.verify(ALG,await pubKey(),dec(env.s),new TextEncoder().encode(env.p))}catch(e){return false}}
const parts={},seen=new Set();
async function ingest(raw){let o;try{o=JSON.parse(raw)}catch(e){return null}
 if(o&&o.c){const P=parts[o.c]||(parts[o.c]={n:o.n,a:[]});P.a[o.i]=o.x;if(P.a.filter(x=>x!=null).length<P.n)return null;delete parts[o.c];try{o=JSON.parse(P.a.join(""))}catch(e){return null}}
 if(!o||!o.p||!o.s)return null;if(seen.has(o.s))return null;if(!(await verify(o)))return null;seen.add(o.s);
 let m;try{m=JSON.parse(o.p)}catch(e){return null}const n=Date.now();if(!m||!m.t||!m.ts||m.ts<n-13*3600e3||m.ts>n+15*60e3)return null;return m}
/* stato ricostruito dai messaggi */
const S={take:null,clear:null,brk:null,brkClear:null,news:{},live:{}};
function apply(m){const d=m.data||{};const later=(a)=>!a||m.ts>a.ts;
 if(m.t==="take"){if(later(S.take))S.take=Object.assign({},d,{ts:m.ts})}
 else if(m.t==="clear"){if(later(S.clear))S.clear={ts:m.ts};if(d.breaking&&later(S.brkClear))S.brkClear={ts:m.ts}}
 else if(m.t==="breaking"){if(later(S.brk))S.brk=Object.assign({},d,{ts:m.ts})}
 else if(m.t==="news"&&d.id){if(later(S.news[d.id]))S.news[d.id]=Object.assign({},d,{ts:m.ts})}
 else if(m.t==="live"&&d.id){if(later(S.live[d.id]))S.live[d.id]=Object.assign({},d,{ts:m.ts})}}
function view(){const n=Date.now();
 const onair=S.take&&!(S.clear&&S.clear.ts>=S.take.ts)&&n<S.take.ts+(+S.take.dur||12)*1000?S.take:null;
 const breaking=S.brk&&!(S.brkClear&&S.brkClear.ts>=S.brk.ts)&&!S.brk.off&&(!S.brk.exp||n<S.brk.exp)?S.brk:null;
 const news=Object.values(S.news).filter(x=>n-x.ts<H12);
 const live=Object.values(S.live).filter(x=>!x.off&&x.start&&n<x.start+(+x.min||30)*60000);
 return{onair,breaking,news,live,take:S.take,clear:S.clear}}
const subs=[];let tmr=null;const fire=()=>{clearTimeout(tmr);tmr=setTimeout(()=>{const v=view();subs.forEach(f=>{try{f(v)}catch(e){}})},60)};
async function handle(raw){const m=await ingest(raw);if(m){apply(m);fire()}}
let started=false,lastPoll=0;
async function poll(since){try{const r=await fetch(BASE+"/json?poll=1&since="+(since||"12h"));if(!r.ok)return;const t=await r.text();lastPoll=Date.now();
 for(const l of t.split("\n")){if(!l.trim())continue;let e;try{e=JSON.parse(l)}catch(x){continue}if(e.event==="message"&&e.message)await handle(e.message)}}catch(e){}}
function sse(){try{const es=new EventSource(BASE+"/sse?since="+Math.floor(Date.now()/1000));es.onmessage=e=>{try{const d=JSON.parse(e.data);if(d.event==="message"&&d.message)handle(d.message)}catch(x){}};es.onerror=()=>{}}catch(e){}}
function start(cb){if(cb)subs.push(cb);if(started){cb&&cb(view());return}started=true;poll("12h").then(()=>{fire();if("EventSource"in window)sse()});setInterval(()=>poll("2m"),60000);setInterval(fire,5000)}
/* lato regia: firma e pubblica */
let priv=null;
async function setKey(d){const k=await crypto.subtle.importKey("jwk",Object.assign({},PUB,{d:String(d||"").trim()}),{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
 const p=new TextEncoder().encode("prova");const s=await crypto.subtle.sign(ALG,k,p);if(!(await crypto.subtle.verify(ALG,await pubKey(),s,p)))throw new Error("Chiave non valida");priv=k;return true}
const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
async function post(body){const r=await fetch(BASE,{method:"POST",body});if(!r.ok)throw new Error("Invio non riuscito ("+r.status+")")}
async function publish(t,data){if(!priv)throw new Error("Inserisci la chiave della regia");const m={v:1,t,ts:Date.now(),data:data||{}};const p=JSON.stringify(m);
 const s=enc(await crypto.subtle.sign(ALG,priv,new TextEncoder().encode(p)));const env=JSON.stringify({p,s});
 if(new TextEncoder().encode(env).length<=3500)await post(env);else{const c=rid(),N=Math.ceil(env.length/1000);for(let i=0;i<N;i++)await post(JSON.stringify({c,i,n:N,x:env.slice(i*1000,(i+1)*1000)}))}
 apply(m);fire();return m}
window.JHCR={start,view,publish,setKey,rid,hasKey:()=>!!priv,TOPIC};
})();
