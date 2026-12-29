const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const f=fs.readFileSync('js/main/03-ondemand.js','utf8');
const od=f.slice(f.indexOf('function odOpen(vid,fb)'),f.indexOf('function odClose()'));
const click=f.split('\n').find(l=>l.includes('document.getElementById("wquiz-comment").addEventListener("click"'));
const quizAvailable=f.split('\n').find(l=>l.startsWith('function wpQuizAvailable('));
function setup(){
 const q={id:'qz_20261229',duration:904,url:'./media/quiz/2026-12-29-dinamica.mp4',cutoffAt:Date.now()+100000},it={vid:q.id,title:'quiz',sub:'',quiz:q};
 const handlers={},timers=[],nodes=new Map();let doc;
 const mk=id=>{if(!nodes.has(id)){const classes=new Set(),e={id,style:{},hidden:false,classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)},setAttribute(){},addEventListener:(type,fn)=>handlers[id+':'+type]=fn,replaceWith(){},scrollIntoView(){},focus:()=>doc.activeElement=e,contains:el=>['wctx','wquiz-comment','odx','odp','odm'].includes(el?.id)};nodes.set(id,e)}return nodes.get(id)};
 doc={getElementById:mk,createElement:()=>mk('video'),activeElement:mk('shelf-card'),body:{style:{}}};
 const c=vm.createContext({document:doc,odFind:()=>it,myList:()=>[],LIB:[],playing:false,mode:'',player:null,tv:{querySelectorAll:()=>[]},odProg:()=>({}),odSeenIt:()=>false,odUI:{reset(){},attach(){}},videoAdapter:()=>({}),setTimeout:(fn,ms)=>timers.push([fn,ms]),setInterval:()=>1,clearInterval(){},odT:0,WP:{it},JHQuiz:{available:()=>[q]},Date});
 vm.runInContext(od+'\n'+quizAvailable+'\n'+click+'\nthis.open=odOpen;this.stale=()=>odCur={vid:"altro"};',c);
 c.open(q.id);assert.equal(timers.length,1);assert.equal(timers[0][1],300);
 return{c,doc,handlers,timer:timers[0][0],mk};
}
// Focus iniziale sul tasto di chiusura per accessibilità, se l'utente non ha interagito.
let x=setup();x.timer();assert.equal(x.doc.activeElement.id,'odx');
// Regessione reale: il click sulla CTA prima del timer non deve perdere il focus.
x=setup();x.handlers['wquiz-comment:click']();assert.equal(x.doc.activeElement.id,'wctx');x.timer();assert.equal(x.doc.activeElement.id,'wctx');
// Anche una diversa interazione interna al dialogo conserva il focus.
x=setup();x.mk('wquiz-comment').focus();x.timer();assert.equal(x.doc.activeElement.id,'wquiz-comment');
// Un callback di un dialogo chiuso o sostituito non deve cambiare il focus.
x=setup();x.mk('odm').classList.remove('on');x.timer();assert.equal(x.doc.activeElement.id,'shelf-card');
x=setup();x.c.stale();x.timer();assert.equal(x.doc.activeElement.id,'shelf-card');
console.log('OK focus On Demand: focus iniziale accessibile, CTA e interazione interna stabili, timer chiuso/stale ignorato.');
