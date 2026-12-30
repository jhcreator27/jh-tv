/* Regia: admin-controlled interaction, no direct broadcast/scheduling writes. */
const F=await import("./jhtv-fb.js"+new URL(import.meta.url).search);
const I=await import("./jhtv-originals-interactive.js"+new URL(import.meta.url).search);
const root=document.getElementById("studio-regia-content");
if(root){
 const h=F.h;
 let newsMode=false;
 const news=()=>({id:"jhnews",format:"jh-news",kind:"studio",title:"JH NEWS · Diretta 24h",channel:"news",startAt:0,endAt:4102444800000,continuous:true});
 const current=()=>{try{return newsMode?news():document.getElementById("eng")?.contentWindow?.jhStudioLiveContext?.(true)||null}catch{return null}};
 let account=null,m=null,admin=false,q=null,g=null,stopGate=null,stopQueue=null,queue=[],busy=false,tok=0;
 const ts=x=>x?.toMillis?.()??NaN;
 const status=h("p",{role:"status"}),heading=h("b"),buttons=h("div"),list=h("ol");
 const switchMode=h("button",{type:"button",text:"Gestisci JH NEWS 24h",onclick:()=>{newsMode=!newsMode;switchMode.textContent=newsMode?"Segui canale della Regia":"Gestisci JH NEWS 24h";clear();tick()}});
 root.replaceChildren(switchMode,heading,status,buttons,list);
 function say(t){status.textContent=t}
 function button(t,fn,disabled=false){return h("button",{type:"button",text:t,disabled,onclick:async()=>{if(busy)return;busy=true;paint();try{await fn()}catch(e){say(e.message||"Operazione non confermata.")}finally{busy=false;paint()}}})}
 function clear(){++tok;stopGate?.();stopQueue?.();stopGate=stopQueue=null;g=null;queue=[];q=null;paint()}
 async function gateChange(enable,overlay){
  const active=current();if(!I.approvedContext(active)||active.id!==q?.id||active.startAt!==q.startAt||!admin)throw Error("La finestra originale non è più attiva.");
  const {fs,db}=m,c=q.kind==="quiz"?"quizLive":"studioLive",ref=fs.doc(db,c,q.id),b=fs.writeBatch(db);
  const startAt=fs.Timestamp.fromMillis(q.startAt),endAt=fs.Timestamp.fromMillis(q.endAt);
  if(q.kind==="quiz"){
   if(g?.mode==="choices"&&ts(g.startAt)===q.startAt&&ts(g.endAt)===q.endAt){await fs.updateDoc(ref,{enabled:enable,overlayEnabled:overlay});say(enable?"Interazione confermata dal servizio.":"Interazione disattivata.");return}
   const windows=await I.windowsFor(q);if(!windows)throw Error("Domande o durata non verificate.");
   b.set(ref,{startAt,endAt,availableAt:fs.Timestamp.fromMillis(q.availableAt),cutoffAt:fs.Timestamp.fromMillis(q.cutoffAt),enabled:enable,mode:"choices",overlayEnabled:overlay});
   for(const w of windows)b.set(fs.doc(db,c,q.id,"questions",String(w.n).padStart(2,"0")),{startAt:fs.Timestamp.fromMillis(q.startAt+w.startMs),endAt:fs.Timestamp.fromMillis(q.startAt+w.endMs),letters:w.letters});
  }else{
   const previous=g&&ts(g.startAt)===q.startAt?g:null;
   b.set(ref,{format:q.format,startAt,endAt,enabled:enable,overlayEnabled:overlay,selected:previous?.selected||"",selectedAt:previous?.selectedAt||null});
  }
  await b.commit();say(enable?"Interazione confermata dal servizio.":"Interazione disattivata.");
 }
 async function approve(x,show){
  if(!admin||q?.kind!=="studio"||!g?.enabled||q.id!==current()?.id||q.startAt!==current()?.startAt)throw Error("Diretta non attiva.");
  const {fs,db}=m,b=fs.writeBatch(db),ref=fs.doc(db,"studioLive",q.id,"approved",x.id);
  if(!(await fs.getDocFromServer(ref)).exists())b.set(ref,{nickname:x.nickname,text:x.text,city:x.consent?x.city:"",session:x.session,at:fs.serverTimestamp()});
  if(show)b.update(fs.doc(db,"studioLive",q.id),{selected:x.id,selectedAt:fs.serverTimestamp(),overlayEnabled:true});
  await b.commit();say(show?"Commento approvato e selezionato.":"Commento approvato.");
 }
 async function remove(x){
  if(!admin||q?.kind!=="studio")return;
  const {fs,db}=m,b=fs.writeBatch(db),ref=fs.doc(db,"studioLive",q.id,"approved",x.id);
  if((await fs.getDocFromServer(ref)).exists())b.delete(ref);
  b.delete(fs.doc(db,"studioLive",q.id,"studioSubmissions",x.id));
  if(g?.selected===x.id)b.update(fs.doc(db,"studioLive",q.id),{selected:"",selectedAt:null});
  await b.commit();say("Commento rimosso.");
 }
 function paint(){
  heading.textContent=q?String(q.title)+" · "+q.format:"Nessun format studio interattivo in onda";
  if(!account){buttons.replaceChildren(F.signInButton("Accedi alla Regia"));list.replaceChildren();return}
  if(!admin){buttons.replaceChildren();list.replaceChildren();say("Controllo riservato all’amministrazione.");return}
  if(!q){buttons.replaceChildren();list.replaceChildren();return}
  const en=g?.enabled===true&&ts(g.startAt)===q.startAt,show=en&&g.overlayEnabled;
  buttons.replaceChildren(button(en?"Disattiva interazione":"Attiva interazione",()=>gateChange(!en,!en&&q.kind==="quiz"),busy),button(show?"Nascondi sovrimpressione":"Mostra sovrimpressione",()=>gateChange(en,!show),busy||!en));
  if(q.kind==="studio")list.replaceChildren(...queue.filter(x=>ts(x.session)===q.startAt).map(x=>h("li",{},h("b",{text:x.nickname}),x.consent&&x.city?h("small",{text:" · "+x.city}):null,h("p",{text:x.text}),button("Approva e mostra",()=>approve(x,true),busy||!en),button("Approva",()=>approve(x,false),busy||!en),button("Rimuovi",()=>remove(x),busy))));
  else list.replaceChildren(h("li",{text:"Le scelte confermate appaiono automaticamente solo mentre la sovrimpressione è abilitata. Nessuna soluzione in diretta."}));
 }
 function tick(){
  if(!admin)return;const next=current();if(!I.approvedContext(next)){if(q){clear();say("Nessuna interazione fuori dai format studio autorizzati.")}return}
  if(q?.id===next.id&&q.startAt===next.startAt)return;
  clear();q=next;const t=tok,{fs,db}=m,c=q.kind==="quiz"?"quizLive":"studioLive";say("Controllo stato…");paint();
  stopGate=fs.onSnapshot(fs.doc(db,c,q.id),{includeMetadataChanges:true},s=>{if(t!==tok)return;g=s.exists()&&!s.metadata.fromCache&&!s.metadata.hasPendingWrites?s.data():null;paint()},()=>{if(t===tok){g=null;say("Stato non confermato.");paint()}});
  if(q.kind==="studio")stopQueue=fs.onSnapshot(fs.query(fs.collection(db,c,q.id,"studioSubmissions"),fs.orderBy("at","desc"),fs.limit(50)),{includeMetadataChanges:true},s=>{if(t!==tok)return;queue=s.metadata.fromCache?[]:s.docs.filter(x=>!x.metadata.hasPendingWrites).map(x=>({id:x.id,...x.data()}));paint()},()=>{if(t===tok){queue=[];say("Coda non disponibile.");paint()}});
 }
 try{m=await F.fb();if(!m)throw Error("Firebase non disponibile");
  m.au.onAuthStateChanged(m.auth,async u=>{account=u;admin=false;clear();if(u){try{await m.fs.getDocs(m.fs.query(m.fs.collection(m.db,"roles"),m.fs.limit(1)));admin=true}catch{} }paint();tick()});
  setInterval(tick,1000);
 }catch(e){say(e.message||"Controllo non disponibile.")}
}
