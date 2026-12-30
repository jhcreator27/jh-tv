/* Actual module functions, fake DOM/network, no remote writes. */
const assert=require("node:assert/strict"),fs=require("fs"),vm=require("vm");
const code=fs.readFileSync("js/jhtv-quiz-live.js","utf8").replace(/^const F=await import.*;$/m,"const F=window.fixture;");
const now=Date.parse("2026-12-30T19:40:00Z");
let at=now,ctxActive=null,reject=false,records=new Map(),written=[],listeners=new Map(),serial=0;
class D extends Date{static now(){return at}}
const ts=t=>({toMillis:()=>t});
const gate={startAt:ts(now-60000),endAt:ts(now+600000),availableAt:ts(now+600000),cutoffAt:ts(now+86400000),enabled:true};
const q={id:"qz_20261230",availableAt:now+600000,cutoffAt:now+86400000};
class Node{constructor(){this.children=[];this.hidden=true;this.disabled=false;this.open=false;this.value="";this.textContent="";this.handlers={};this.button={disabled:false};}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}get firstChild(){return this.children[0]}addEventListener(k,f){this.handlers[k]=f}querySelector(){return this.button}}
const nodes=new Map();const node=id=>{if(!nodes.has(id))nodes.set(id,new Node());return nodes.get(id)};
const snap=(path)=>({exists:()=>path==="quizLive/"+q.id||records.has(path),data:()=>path==="quizLive/"+q.id?gate:records.get(path),metadata:{fromCache:false}});
const doc=(b,...parts)=>parts.length?{path:parts.join("/")}:{path:b.path+"/"+String(++serial).padStart(20,"a"),id:String(serial).padStart(20,"a")};
const fixture={fs:{doc,collection:(b,...p)=>({path:p.join("/")}),query:r=>r,orderBy:()=>0,limitToLast:()=>0,getDocFromServer:async r=>snap(r.path),serverTimestamp:()=>ts(at),onSnapshot:(r,o,f)=>{listeners.set(r.path,f);if(r.path.endsWith("/messages"))f({docs:[],metadata:{fromCache:false}});else f(snap(r.path));return()=>listeners.delete(r.path)},writeBatch:()=>{const ops=[];return{set:(r,d)=>ops.push([r,d]),commit:async()=>{if(reject)throw Error("offline");for(const [r,d] of ops){records.set(r.path,d);written.push(r.path)};}}}},db:{},auth:{currentUser:{uid:"A"}},au:{onAuthStateChanged:(a,f)=>{f(a.currentUser);return()=>{}}}};
const window={fixture:{fb:async()=>fixture,signInButton:()=>new Node()},jhQuizLiveContext:()=>ctxActive,jhQuizArchiveContext:()=>null,jhQuizParseAnswers:s=>s==="all"?Object.fromEntries(Array.from({length:18},(_,i)=>[i+1,"A"])):null};
const timers=[];const c=vm.createContext({window,document:{getElementById:node,createElement:()=>new Node(),createTextNode:s=>s,addEventListener(){}},Date:D,Promise,Set,Map,console,setTimeout,clearTimeout,setInterval:f=>timers.push(f)});
vm.runInContext(code+"\nthis.api={gateOk,submitComment,submitAnswer,nickOk,textOk};",c);
(async()=>{
 assert(!c.api.textOk("1A, 2B"));assert(!c.api.textOk("email@example.com"));assert(!c.api.nickOk("Alice@example.com"));
 assert(node("quiz-live-panel").hidden);
 ctxActive=q;for(const f of timers)f();await new Promise(r=>setTimeout(r,0));
 assert(!node("quiz-live-panel").hidden&&node("quiz-live-panel").open);
 assert(!node("quiz-live-form").hidden);
 await assert.rejects(c.api.submitComment(q,"Alice","1A",true));assert.equal(written.length,0);
 await c.api.submitComment(q,"Alice","Bel gioco",true);
 const pub=records.get(written[1]);assert.deepEqual(Object.keys(pub).sort(),["at","nickname","text"]);
 const listener=listeners.get("quizLive/"+q.id+"/messages");
 listener({metadata:{fromCache:false},docs:[{id:"pending",metadata:{hasPendingWrites:true},data:()=>({nickname:"Bob",text:"Non confermato",at:ts(at)})},{id:"confirmed",metadata:{hasPendingWrites:false},data:()=>({nickname:"Bob",text:"Confermato",at:ts(at)})}]});
 assert.equal(node("quiz-live-list").children.length,1);assert.equal(node("quiz-live-list").children[0].children[1]," · Confermato");
 at+=21000;reject=true;await assert.rejects(c.api.submitComment(q,"Alice","Altro messaggio",true));assert.equal(written.length,2);
 reject=false;await assert.rejects(c.api.submitAnswer(q,"Alice","incompleto",true));await c.api.submitAnswer(q,"Alice","all",true);
 assert(written.includes("quizUsers/A/quizAnswers/"+q.id));assert(!written.some(p=>p.includes("answers")&&p.startsWith("quizLive/")));
 ctxActive=null;for(const f of timers)f();assert(node("quiz-live-panel").hidden);assert.equal(listeners.size,0);
 assert(!c.api.gateOk(gate,q,now+600001,true));assert(c.api.gateOk(gate,q,now+600001,false));assert(!c.api.gateOk(gate,q,q.cutoffAt,false));
 console.log("OK quiz UI: pannello entri/esci dal gioco, ACK, commenti pubblici confermati soltanto, filtri, risposte private e cutoff.");
})().catch(e=>{console.error(e);process.exitCode=1});
