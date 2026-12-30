/* LA SFIDA — commenti pubblici immediati e risposte private, isolati per puntata.
   Firebase e autenticazione Google già in uso su JHTV; nessun invio Google Forms opaco. */
const F=await import("./jhtv-fb.js"+new URL(import.meta.url).search);
const $=id=>document.getElementById(id);
const validId=id=>/^qz_\d{8}$/.test(id||"");
const legacy=id=>id==="qz_20261229";
const bad=/(cazz|stronz|vaffanc|merd|puttan|coglion|minchi|troi|bastard|froci|negr|fottut)/i;
const nickOk=n=>/^[A-Za-zÀ-ÖØ-öø-ÿ _-]{2,30}$/.test(n)&&!bad.test(n);
const textOk=t=>t.length>=3&&t.length<=240&&!/[0-9@<>]/.test(t)&&!/(https?|www|[.@][a-z]+|cazz|stronz|vaffanc|merd|puttan|coglion|minchi|troi|bastard|froci|negr|fottut)/i.test(t)&&!/^ *[abc] *$/i.test(t);
const ms=t=>t?.toMillis?.()??NaN;
let core=null;
const pendingWrites=new Set();
function deadline(p,wait=12000){
 let timer;
 return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("Conferma non ricevuta: non reinviare alla cieca.")),wait)})]).finally(()=>clearTimeout(timer));
}
async function backend(){if(!core)core=F.fb().catch(e=>{core=null;throw e});const m=await core;if(!m)throw new Error("Commenti in diretta non ancora attivi.");return m}
function gateOk(g,q,now=Date.now(),live=false){
 const start=ms(g?.startAt),end=ms(g?.endAt),av=ms(g?.availableAt),cut=ms(g?.cutoffAt);
 return validId(q?.id)&&Number.isFinite(start)&&Number.isFinite(end)&&Number.isFinite(cut)&&av===q.availableAt&&cut===q.cutoffAt&&g.enabled===true&&start<=now&&now<cut&&(live?now<end:now>=av);
}
async function checked(q,live=false){
 const m=await backend();if(!m.auth.currentUser)throw new Error("Accedi con Google per partecipare.");
 const snap=await deadline(m.fs.getDocFromServer(m.fs.doc(m.db,"quizLive",q.id)));
 if(!snap.exists()||!gateOk(snap.data(),q,Date.now(),live))throw new Error("Partecipazione non attiva per questa puntata.");
 return m;
}
async function submitAnswer(q,nick,raw,live=false){
 if(!validId(q?.id)||legacy(q.id)||Date.now()>=q.cutoffAt)throw new Error("Partecipazione non attiva per questa puntata.");
 if(!nickOk(nick))throw new Error("Scegli un nickname di 2–30 lettere, senza dati personali.");
 const parsed=window.jhQuizParseAnswers?.(raw);
 if(!parsed)throw new Error("Inserisci tutte le 18 risposte, da 1A a 18C, una volta sola.");
 const answers=Array.from({length:18},(_,i)=>(i+1)+parsed[i+1]).join(",");
 const m=await checked(q,live),{fs,db,auth}=m,u=auth.currentUser?.uid,key=q.id+"|"+u+"|answer";
 if(!u||pendingWrites.has(key))throw new Error("Invio già in corso.");
 if(live&&window.jhQuizLiveContext?.()?.id!==q.id)throw new Error("La diretta del gioco è terminata.");
 pendingWrites.add(key);
 try{
  const b=fs.writeBatch(db),a=fs.doc(db,"quizUsers",u,"quizAnswers",q.id),claim=fs.doc(db,"quizUsers",u,"quizClaims",q.id);
  b.set(a,{episode:q.id,nickname:nick,answers,at:fs.serverTimestamp()});b.set(claim,{episode:q.id,at:fs.serverTimestamp()});
  await deadline(b.commit());return true; // ACK del server; mai stato locale come prova
 }catch(e){if(e.code==="permission-denied")throw new Error("Risposta già inviata o partecipazione chiusa. Nessuna seconda risposta registrata.");throw e}
 finally{pendingWrites.delete(key)}
}
async function submitComment(q,nick,text,live=false){
 if(!nickOk(nick))throw new Error("Scegli un nickname di 2–30 lettere, senza dati personali.");
 if(!textOk(text))throw new Error("Commento non ammesso: evita numeri, risposte, link, dati personali e insulti.");
 const m=await checked(q,live),{fs,db,auth}=m,u=auth.currentUser?.uid,key=q.id+"|"+u+"|comment";
 if(!u||pendingWrites.has(key))throw new Error("Invio già in corso.");
 if(live&&window.jhQuizLiveContext?.()?.id!==q.id)throw new Error("La diretta del gioco è terminata.");
 pendingWrites.add(key);
 try{
  const writer=fs.doc(db,"quizUsers",u,"quizQuota",q.id),msg=fs.doc(fs.collection(db,"quizLive",q.id,"messages"));
  const old=await deadline(fs.getDocFromServer(writer)),ids=old.exists()?old.data().ids:[];
  if(ids.length>=8)throw new Error("Hai raggiunto gli 8 commenti per questa puntata.");
  if(old.exists()&&Date.now()-ms(old.data().at)<20000)throw new Error("Aspetta 20 secondi prima di un altro commento.");
  const b=fs.writeBatch(db);
  b.set(writer,{episode:q.id,ids:ids.concat(msg.id),last:msg.id,at:fs.serverTimestamp()});
  b.set(msg,{nickname:nick,text,at:fs.serverTimestamp()});
  await deadline(b.commit());return true;
 }catch(e){if(e.code==="permission-denied")throw new Error("Commento rifiutato dal servizio. Controlla testo, orario e limite di invio.");throw e}
 finally{pendingWrites.delete(key)}
}
window.JHQuizLive={submitAnswer,legacy};

function mount(prefix,getContext,live){
 const root=$(prefix+"panel");if(!root)return;
 const list=$(prefix+"list"),status=$(prefix+"status"),authBox=$(prefix+"auth"),form=$(prefix+"form"),answers=$(prefix+"answers"),result=$(prefix+"result"),nick=$(prefix+"nick"),message=$(prefix+"message"),response=$(prefix+"response"),count=$(prefix+"count");
 let q=null,g=null,user=null,m=null,stopGate=null,stopList=null,stopAuth=null,token=0,connected=false,lastRendered="",busy=false;
 function stop(){
  ++token;for(const f of [stopGate,stopList,stopAuth])if(f)f();
  stopGate=stopList=stopAuth=null;q=g=user=m=null;connected=false;lastRendered="";count.textContent="";list.replaceChildren();authBox.replaceChildren();form.hidden=answers.hidden=true;
  nick.value=message.value=response.value="";result.textContent="";busy=false;form.querySelector("button").disabled=false;answers.querySelector("button").disabled=false;root.hidden=true;
 }
 function controls(){
  const open=connected&&gateOk(g,q,Date.now(),live);
  form.hidden=!open||!user;answers.hidden=!live||!open||!user;
  if(!open){authBox.replaceChildren();return}
  if(!user&&!authBox.firstChild)authBox.append(F.signInButton("Accedi con Google per scrivere"));
  if(user)authBox.replaceChildren();
 }
 function render(snap){
  if(!g||snap.metadata.fromCache){connected=false;status.textContent="Connessione al servizio in verifica…";controls();return}
  const entries=snap.docs.filter(d=>!d.metadata.hasPendingWrites).map(d=>({id:d.id,...d.data()})).filter(x=>nickOk(x.nickname)&&textOk(x.text)&&Number.isFinite(ms(x.at)));
  const key=entries.map(e=>e.id).join("|");if(key!==lastRendered){lastRendered=key;
   list.replaceChildren(...entries.map(x=>{const li=document.createElement("li"),b=document.createElement("b");b.textContent=x.nickname;li.append(b,document.createTextNode(" · "+x.text));return li}));count.textContent=entries.length?String(entries.length):"";list.scrollTop=list.scrollHeight;}
  connected=true;status.textContent=Date.now()>=q.cutoffAt?"Partecipazione conclusa. Commenti della puntata.":entries.length?"Commenti confermati dal servizio.":"Nessun commento ancora. Scrivi il primo!";controls();
 }
 async function start(next){
  stop();q=next;root.hidden=false;root.open=true;status.textContent="Collegamento ai commenti…";const t=token;
  try{
   m=await backend();if(token!==t)return;
   const {fs,db,auth,au}=m;
   stopAuth=au.onAuthStateChanged(auth,u=>{if(token!==t)return;user=u;controls()});
   stopGate=fs.onSnapshot(fs.doc(db,"quizLive",q.id),{includeMetadataChanges:true},snap=>{
    if(token!==t)return;
    if(snap.metadata.fromCache||!snap.exists()){g=null;connected=false;status.textContent="Commenti non ancora attivi o connessione non verificata.";controls();return}
    g=snap.data();if(ms(g.cutoffAt)!==q.cutoffAt||ms(g.availableAt)!==q.availableAt){g=null;status.textContent="Orario del gioco non verificato.";controls();return}
    if(!stopList)stopList=fs.onSnapshot(fs.query(fs.collection(db,"quizLive",q.id,"messages"),fs.orderBy("at","asc"),fs.limitToLast(50)),{includeMetadataChanges:true},s=>{if(token===t)render(s)},()=>{if(token===t){connected=false;status.textContent="Commenti non disponibili.";controls()}});
    controls();
   },()=>{if(token===t){connected=false;status.textContent="Commenti non disponibili.";controls()}});
  }catch(e){if(token===t){status.textContent="Commenti non disponibili.";controls()}}
 }
 function tick(){
  const next=getContext?.();
  if(!next||!validId(next.id)||legacy(next.id)){if(q)stop();return}
  if(q?.id!==next.id||q.cutoffAt!==next.cutoffAt){start(next);return}controls();
 }
 form.addEventListener("submit",async e=>{
  e.preventDefault();if(!q||busy)return;busy=true;const t=token,old=message.value;
  form.querySelector("button").disabled=true;
  try{await submitComment(q,nick.value.trim(),old.trim(),live);if(t===token){result.textContent="Commento ricevuto dal servizio.";if(message.value===old)message.value=""}}
  catch(err){if(t===token)result.textContent=err.message||"Commento non confermato."}
  finally{if(t===token){busy=false;form.querySelector("button").disabled=false}}
 });
 answers.addEventListener("submit",async e=>{
  e.preventDefault();if(!q||busy)return;busy=true;const t=token,old=response.value;
  answers.querySelector("button").disabled=true;
  try{await submitAnswer(q,nick.value.trim(),old.trim(),live);if(t===token){result.textContent="Risposte ricevute in privato. Le soluzioni nella prossima puntata.";if(response.value===old)response.value=""}}
  catch(err){if(t===token)result.textContent=err.message||"Risposte non confermate."}
  finally{if(t===token){busy=false;answers.querySelector("button").disabled=false}}
 });
 tick();setInterval(tick,1000);document.addEventListener("jh-quiz-update",tick);
}
mount("quiz-live-",()=>window.jhQuizLiveContext?.(),true);
mount("quiz-archive-",()=>window.jhQuizArchiveContext?.(),false);
