/* Studio Originals interaction. The linear player remains owner of video/time. */
const F=await import("./jhtv-fb.js"+new URL(import.meta.url).search);
const $=id=>document.getElementById(id);
const overlay=$("studio-overlay");
const allowedStudio=new Set(["jh-talk-show","jh-wrestling-show","batticuore-rosanero","jh-nerdverse"]);
const ts=t=>t?.toMillis?.()??NaN;
const validId=id=>typeof id==="string"&&/^[a-z0-9_-]{1,100}$/.test(id);
const nickOk=n=>/^[A-Za-zÀ-ÖØ-öø-ÿ _-]{2,30}$/.test(n)&&!/(cazz|stronz|vaffanc|merd|puttan|coglion|minchi|troi|bastard|froci|negr|fottut)/i.test(n);
const textOk=t=>t.length>=3&&t.length<=240&&!/[0-9@<>]/.test(t)&&!/(https?|www|[.@][a-z]+|cazz|stronz|vaffanc|merd|puttan|coglion|minchi|troi|bastard|froci|negr|fottut)/i.test(t);
const quizId=id=>/^qz_\d{8}$/.test(id||"");
const keyOf=q=>String(q.n).padStart(2,"0");
export function validateWindows(m,e){
 if(!m||m.version!==1||m.episode!==e.id||!Number.isInteger(m.durationMs)||Math.abs(m.durationMs-e.duration*1000)>1500||!Array.isArray(m.questions)||m.questions.length!==18)return null;
 let last=0;const out=[];
 for(const q of m.questions){
  if(Object.keys(q).sort().join(",")!=="endMs,letters,n,startMs"||q.n!==out.length+1||!Number.isInteger(q.startMs)||!Number.isInteger(q.endMs)||q.startMs<last||q.endMs<=q.startMs||q.endMs-q.startMs>45000||q.endMs>m.durationMs||!["ABC","ABCD"].includes(Array.isArray(q.letters)?q.letters.join(""):""))return null;
  out.push({n:q.n,startMs:q.startMs,endMs:q.endMs,letters:q.letters.slice()});last=q.endMs;
 }
 return out;
}
export function questionAt(w,seconds){const ms=seconds*1000;return Number.isFinite(ms)?w?.find(q=>q.startMs<=ms&&ms<q.endMs)||null:null}
export function isNews(q){return q?.id==="jhnews"&&q.kind==="studio"&&q.format==="jh-news"&&q.channel==="news"&&q.continuous===true&&q.startAt===0&&q.endAt===4102444800000&&!q.archive}
export function approvedContext(q){return !!q&&validId(q.id)&&(isNews(q)||(q.kind==="quiz"?quizId(q.id)&&q.format==="la-sfida":q.kind==="studio"&&q.id!=="jhnews"&&allowedStudio.has(q.format)&&!q.archive))}
const metadataCache=new Map();
export async function windowsFor(q){
 if(!approvedContext(q)||q.kind!=="quiz")return null;
 if(!metadataCache.has(q.id))metadataCache.set(q.id,fetch("./data/quiz-live/"+q.id+".json",{cache:"no-store",credentials:"omit"}).then(r=>r.ok?r.json():null).then(m=>validateWindows(m,q)).catch(()=>null));
 return metadataCache.get(q.id);
}
const current=(archive)=>archive?window.jhChoiceArchiveContext?.():window.jhStudioLiveContext?.();
const same=(a,b)=>a&&b&&a.id===b.id&&a.archive===b.archive&&(a.archive||a.startAt===b.startAt);
let core=null;
async function backend(){if(!core)core=F.fb().catch(e=>{core=null;throw e});const m=await core;if(!m)throw Error("Interazione non attiva");return m}
function deadline(p,wait=12000){let t;return Promise.race([p,new Promise((_,no)=>t=setTimeout(()=>no(Error("Conferma non ricevuta. Non reinviare alla cieca.")),wait))]).finally(()=>clearTimeout(t))}
function gateOk(g,q,now=Date.now()){
 if(!approvedContext(q)||g?.enabled!==true)return false;
 if(q.kind==="quiz"){
  if(g.mode!=="choices"||ts(g.availableAt)!==q.availableAt||ts(g.cutoffAt)!==q.cutoffAt)return false;
  return q.archive?now>=q.availableAt&&now<q.cutoffAt:ts(g.startAt)===q.startAt&&ts(g.endAt)===q.endAt&&now>=q.startAt&&now<q.endAt;
 }
 return g.format===q.format&&ts(g.startAt)===q.startAt&&ts(g.endAt)===q.endAt&&now>=q.startAt&&now<q.endAt;
}
function sayOverlay(nickname,text,city=""){
 if(!overlay)return;F.fill(overlay,F.h("b",{text:nickname}),city?F.h("small",{text:" · "+city}):null,F.h("p",{text}));overlay.hidden=false;
}
function hideOverlay(){if(overlay){overlay.hidden=true;overlay.replaceChildren()}}
async function checked(q){
 if(!same(q,current(!!q.archive)))throw Error("La finestra del programma è terminata.");
 const m=await backend();if(!m.auth.currentUser)throw Error("Accedi con Google per partecipare.");
 const col=q.kind==="quiz"?"quizLive":"studioLive";
 const snap=await deadline(m.fs.getDocFromServer(m.fs.doc(m.db,col,q.id)));
 if(!snap.exists()||!gateOk(snap.data(),q))throw Error("Interazione non attiva per questa puntata.");
 if(!same(q,current(!!q.archive)))throw Error("La finestra del programma è terminata.");
 return m;
}
export async function vote(q,windowQuestion,letter,nickname){
 if(!nickOk(nickname)||!windowQuestion?.letters.includes(letter))throw Error("Controlla nickname e risposta.");
 const w=await windowsFor(q),nowQ=questionAt(w,current(!!q.archive)?.videoTime);
 if(nowQ?.n!==windowQuestion.n||!nowQ.letters.includes(letter))throw Error("Questa domanda non è più attiva.");
 const m=await checked(q),{fs,db,auth}=m,u=auth.currentUser?.uid,question=keyOf(nowQ);
 if(!u||questionAt(w,current(!!q.archive)?.videoTime)?.n!==nowQ.n)throw Error("Domanda terminata.");
 const b=fs.writeBatch(db),privateRef=fs.doc(db,"quizUsers",u,"quizVotes",q.id+"_"+question);
 const pub=q.archive?null:fs.doc(fs.collection(db,"quizLive",q.id,"votes"));
 b.set(privateRef,{episode:q.id,question,nickname,letter,publicId:pub?.id||"",at:fs.serverTimestamp()});
 if(pub)b.set(pub,{question,nickname,letter,at:fs.serverTimestamp()});
 await deadline(b.commit());return true;
}
export async function comment(q,nickname,text,city,consent){
 if(q.kind!=="studio"||!nickOk(nickname)||!textOk(text)||consent&&(!nickOk(city)||city.length>30))throw Error("Controlla nickname, commento e località: niente dati personali, link o insulti.");
 const m=await checked(q),{fs,db,auth}=m,u=auth.currentUser?.uid;if(!u)throw Error("Accedi per partecipare.");
 const quota=fs.doc(db,"studioUsers",u,"studioQuota",q.id),old=await deadline(fs.getDocFromServer(quota)),d=old.exists()?old.data():null,news=isNews(q),reset=news&&(!d||Date.now()-ts(d.windowStart)>=86400000),ids=d&&ts(d.session)===q.startAt&&!reset?d.ids:[];
 if(ids.length>=(news?20:8))throw Error(news?"Limite di 20 commenti nelle 24 ore.":"Hai raggiunto il limite per questa diretta.");
 if(d&&Date.now()-ts(d.at)<20000&&(news||ids.length))throw Error("Aspetta 20 secondi prima di un altro commento.");
 if(!same(q,current(false)))throw Error("Diretta terminata.");
 const r=fs.doc(fs.collection(db,"studioLive",q.id,"studioSubmissions")),b=fs.writeBatch(db),session=fs.Timestamp.fromMillis(q.startAt);
 b.set(quota,{session,ids:ids.concat(r.id),last:r.id,at:fs.serverTimestamp(),...(news?{windowStart:reset?fs.serverTimestamp():d.windowStart}:{})});
 b.set(r,{uid:u,nickname,text,city:consent?city:"",consent:!!consent,session,at:fs.serverTimestamp()});
 await deadline(b.commit());return true;
}
function mount(root,archive){
 if(!root)return;
 let q=null,g=null,w=null,user=null,token=0,stops=[],busy=false,activeKey="",lastVote="",overlayAt=0,overlayQuestion="",votes=[],selected=null,chosen=new Map(),newsComments=[],feedKey="",newsFeedReady=false;
 const box=F.h("div"),title=F.h("b"),note=F.h("p",{role:"status"}),auth=F.h("div"),nick=F.h("input",{maxlength:"30",placeholder:"Il tuo nickname","aria-label":"Nickname"}),choices=F.h("div",{class:"studio-choices",role:"group","aria-label":"Risposte"}),text=F.h("input",{maxlength:"240",placeholder:"Scrivi un commento","aria-label":"Commento"}),city=F.h("input",{maxlength:"30",placeholder:"Città o regione (facoltativa)","aria-label":"Località",hidden:true}),consent=F.h("input",{type:"checkbox","aria-label":"Mostra la mia località"}),consentLabel=F.h("label",{class:"studio-consent"},consent," Mostra la mia città/regione (facoltativo)"),send=F.h("button",{type:"button",text:"Invia alla redazione"});
 consent.addEventListener("change",()=>{city.hidden=!consent.checked;if(!consent.checked)city.value=""});
 const feed=F.h("ol",{class:"studio-news-feed","aria-label":"Commenti approvati JH News"});feed.hidden=true;root.replaceChildren(title,note,auth,nick,choices,box,feed);box.replaceChildren(text,consentLabel,city,send);
 // Only continuous JH News gets a compact, non-modal disclosure. Desktop keeps
 // the original inline form. Reset on exit; never retain an expanded sticky screen.
 const newsBody=F.h("div",{class:"studio-news-mobile-body",id:archive?"studio-news-mobile-body-archive":"studio-news-mobile-body"});
 const newsIntro=F.h("p",{class:"studio-news-intro",text:"Partecipa alla diretta JH News. I messaggi selezionati dalla redazione possono comparire in onda."});
 const newsNickLabel=F.h("label",{class:"studio-news-field"},F.h("span",{text:"Nickname"}));
 const newsTextLabel=F.h("label",{class:"studio-news-field"},F.h("span",{text:"Il tuo messaggio"}));
 const newsCounter=F.h("small",{class:"studio-news-counter","aria-label":"Caratteri del commento",text:"0 / 240"});
 const newsPrivacy=F.h("small",{class:"studio-news-privacy",text:"La città è facoltativa. Non inserire dati personali, link o numeri."});
 const newsFeedHeader=F.h("div",{class:"studio-news-feed-heading"},F.h("b",{text:"Commenti approvati"}));
 const newsFeedCount=F.h("small",{class:"studio-news-feed-count",text:""});
 newsFeedHeader.append(newsFeedCount);
 const newsEmpty=F.h("p",{class:"studio-news-empty",text:"Caricamento dei commenti…"});
 const newsCounterRefresh=()=>{newsCounter.textContent=text.value.length+" / 240"};
 text.addEventListener("input",newsCounterRefresh);
 const newsToggle=F.h("button",{type:"button",class:"studio-news-mobile-toggle","aria-controls":newsBody.id,"aria-expanded":"false",text:"Apri commenti JH News"});
 let newsExpanded=false;
 const newsMedia=!archive&&window.matchMedia?.("(max-width:760px), (min-width:761px) and (max-width:1050px) and (orientation:portrait), (max-width:1050px) and (max-height:520px) and (orientation:landscape)");
 const originalNext=root.nextElementSibling;
 function placeNewsPanel(){
  const screen=root.parentElement;
  if(!screen||!originalNext||originalNext.parentElement!==screen)return;
  // Real DOM order, not CSS order: touch, keyboard and screen-reader users
  // reach all channel controls before the disclosure.
  const controls=isNews(q)&&newsMedia?.matches?screen.querySelector("#pdpanel"):null;
  if(controls){if(controls.nextElementSibling!==root)controls.after(root)}
  else if(root.nextElementSibling!==originalNext)screen.insertBefore(root,originalNext);
 }
 newsMedia?.addEventListener?.("change",placeNewsPanel);
 function setNewsExpanded(open){
  newsExpanded=!!open;root.setAttribute("data-news-expanded",String(newsExpanded));
  newsToggle.setAttribute("aria-expanded",String(newsExpanded));
  newsToggle.textContent=newsExpanded?"Chiudi commenti JH News":"Apri commenti JH News";
  root.parentElement?.classList.toggle("studio-news-open",newsExpanded);
 }
 function newsPresentation(news){
  root.parentElement?.classList.toggle("studio-news-active",news);
  if(news){
   root.setAttribute("data-news-panel","");
   newsNickLabel.append(nick);newsTextLabel.append(text,newsCounter);
   box.setAttribute("class","studio-news-compose");
   box.replaceChildren(newsTextLabel,consentLabel,city,newsPrivacy,send);
   newsBody.replaceChildren(newsIntro,note,auth,newsNickLabel,choices,box,newsFeedHeader,newsEmpty,feed);
   root.replaceChildren(title,newsToggle,newsBody);
   setNewsExpanded(false);
  }else{
   setNewsExpanded(false);root.removeAttribute("data-news-panel");root.removeAttribute("data-news-expanded");
   box.removeAttribute("class");box.replaceChildren(text,consentLabel,city,send);
   root.replaceChildren(title,note,auth,nick,choices,box,feed);
  }
  placeNewsPanel();
 }
 newsToggle.addEventListener("click",()=>{if(isNews(q))setNewsExpanded(!newsExpanded)});

 function notice(t){note.textContent=t}
 function stop(){
  ++token;for(const f of stops)try{f()}catch{}stops=[];q=g=w=user=null;busy=false;activeKey=lastVote=overlayQuestion="";votes=[];selected=null;chosen=new Map();newsComments=[];feedKey="";newsFeedReady=false;feed.hidden=true;feed.replaceChildren();root.hidden=true;root.removeAttribute("data-quiz-brand");newsPresentation(false);if(!archive)hideOverlay();choices.replaceChildren();box.hidden=true;nick.value=text.value=city.value="";newsCounterRefresh();consent.checked=false;city.hidden=true;auth.replaceChildren();
 }
 function draw(){
  if(!q)return;const open=gateOk(g,q),a=current(archive),point=q.kind==="quiz"?questionAt(w,a?.videoTime):null;
  // A studio programme with no confirmed Regia gate must not insert a
  // non-interactive placeholder into the live screen (especially on mobile).
  // Continuous JH News keeps its independently requested 24h disclosure.
  if(q.kind==="studio"&&!isNews(q))root.hidden=!open;
  feed.hidden=!isNews(q)||!open;
  const fresh=feed.hidden?[]:newsComments.filter(x=>Date.now()-ts(x.at)<86400000);
  const fk=fresh.map(x=>x.id).join(",");
  if(fk!==feedKey){feedKey=fk;feed.replaceChildren(...fresh.map(x=>F.h("li",{},F.h("b",{text:x.nickname}),x.city?F.h("small",{text:" · "+x.city}):null,F.h("p",{text:x.text}))));}
  if(isNews(q)){
   newsFeedHeader.hidden=!open;newsEmpty.hidden=!open||(newsFeedReady&&fresh.length>0);
   newsFeedCount.textContent=newsFeedReady?fresh.length+" visibili":"";
   newsEmpty.textContent=newsFeedReady?"Nessun commento approvato nelle ultime 24 ore.":"In attesa dei commenti approvati…";
   newsNickLabel.hidden=!open||!user;
  }
  title.textContent=q.kind==="quiz"?(point?"LA SFIDA · Domanda "+point.n+" / 18":"LA SFIDA · Attendi la domanda"):"Commenti · "+q.title;
  const key=[point?.n,open,!!user,busy,point?chosen.has(point.n):false].join(":");
  if(key!==activeKey){
   activeKey=key;choices.replaceChildren();box.hidden=q.kind!=="studio"||!open||!user;nick.hidden=!open||!user;
   auth.replaceChildren(...(open&&!user?[F.signInButton("Accedi con Google per partecipare")]:[]));
   if(q.kind==="quiz"&&point&&open)for(const letter of point.letters)choices.append(F.h("button",{type:"button",text:letter,disabled:!user||busy||chosen.has(point.n),"aria-pressed":String(chosen.get(point.n)===letter),onclick:async()=>{
    if(busy)return;busy=true;draw();const t=token;try{await vote(q,point,letter,nick.value.trim());if(t===token){chosen.set(point.n,letter);notice("Risposta "+letter+" registrata.")}}catch(e){if(t===token)notice(e.message||"Risposta non confermata.")}finally{if(t===token){busy=false;draw()}}
   }}));
  }
  send.disabled=busy;if(isNews(q))send.textContent=busy?"Invio in corso…":"Invia alla redazione";
  if(!archive){
   if(!open||!g.overlayEnabled){hideOverlay();return}
   if(q.kind==="quiz"){
    const latest=point?votes.filter(v=>v.question===keyOf(point)&&Date.now()-ts(v.at)<6000).at(-1):null;
    if(latest&&latest.id!==lastVote){lastVote=latest.id;overlayAt=Date.now();overlayQuestion=point.n;sayOverlay(latest.nickname,latest.letter)}
    if(!point||overlayQuestion!==point.n||Date.now()-overlayAt>6000)hideOverlay();
   }else if(selected&&g.selected===selected.id&&ts(selected.session)===q.startAt&&Date.now()-ts(g.selectedAt)<9000){
    if(lastVote!==selected.id+"|"+ts(g.selectedAt)){lastVote=selected.id+"|"+ts(g.selectedAt);sayOverlay(selected.nickname,selected.text,selected.city)}
   }else hideOverlay();
  }
 }
 send.addEventListener("click",async()=>{if(!q||busy)return;busy=true;draw();const t=token;try{await comment(q,nick.value.trim(),text.value.trim(),consent.checked?city.value.trim():"",consent.checked);if(t===token){text.value="";newsCounterRefresh();notice("Commento ricevuto. La redazione decide se mostrarlo in onda.")}}catch(e){if(t===token)notice(e.message||"Commento non confermato.")}finally{if(t===token){busy=false;draw()}}});
 async function start(next){
  stop();q=next;if(q.kind==="quiz")root.setAttribute("data-quiz-brand","sfida-2027");if(isNews(q))newsPresentation(true);root.hidden=q.kind==="studio"&&!isNews(q);title.textContent=next.kind==="quiz"?"LA SFIDA · Interazione":"Commenti in diretta";notice("Interazione in verifica…");const t=token;
  try{
   if(q.kind==="quiz"){w=await windowsFor(q);if(t!==token)return;if(!w){notice("Interazione non disponibile: domande non verificate.");return}}
   const m=await backend();if(t!==token)return;const {fs,db,au,auth:account}=m;
   let ownStop=null;stops.push(()=>ownStop?.());
   stops.push(au.onAuthStateChanged(account,u=>{
    if(t!==token)return;user=u;ownStop?.();ownStop=null;chosen=new Map();
    if(u&&q.kind==="quiz")ownStop=fs.onSnapshot(fs.query(fs.collection(db,"quizUsers",u.uid,"quizVotes"),fs.where("episode","==",q.id),fs.limit(18)),{includeMetadataChanges:true},snap=>{
     if(t!==token||snap.metadata.fromCache)return;
     chosen=new Map(snap.docs.filter(d=>!d.metadata.hasPendingWrites).map(d=>d.data()).filter(v=>/^[ABCD]$/.test(v.letter)).map(v=>[Number(v.question),v.letter]));activeKey="";draw();
    },()=>{});
    draw()
   }));
   let childStop=null,feedStop=null;
   stops.push(()=>childStop?.(),()=>feedStop?.());
   const c=q.kind==="quiz"?"quizLive":"studioLive";
   stops.push(fs.onSnapshot(fs.doc(db,c,q.id),{includeMetadataChanges:true},snap=>{
    if(t!==token)return;
    if(snap.metadata.fromCache||snap.metadata.hasPendingWrites||!snap.exists()){feedStop?.();feedStop=null;newsComments=[];feedKey="";newsFeedReady=false;feed.replaceChildren();g=null;notice("Interazione non attiva.");draw();return}
    const data=snap.data();g=data;notice(gateOk(g,q)?(q.kind==="studio"?"I commenti vengono mostrati soltanto dopo moderazione.":"Scegli quando appare la domanda; nessuna soluzione in diretta."):"Interazione non attiva.");
    if(!archive&&q.kind==="quiz"&&!childStop)childStop=fs.onSnapshot(fs.query(fs.collection(db,c,q.id,"votes"),fs.orderBy("at","asc"),fs.limitToLast(30)),{includeMetadataChanges:true},s=>{
     if(t!==token)return;votes=s.metadata.fromCache?[]:s.docs.filter(x=>!x.metadata.hasPendingWrites).map(x=>({id:x.id,...x.data()})).filter(x=>nickOk(x.nickname)&&/^[ABCD]$/.test(x.letter));draw();
    },()=>{votes=[];hideOverlay()});
    if(isNews(q)){
     if(!gateOk(g,q)){feedStop?.();feedStop=null;newsComments=[];feedKey="";newsFeedReady=false;feed.replaceChildren()}
     else if(!feedStop)feedStop=fs.onSnapshot(fs.query(fs.collection(db,c,q.id,"approved"),fs.orderBy("at","desc"),fs.limit(20)),{includeMetadataChanges:true},s=>{
      if(t!==token||!gateOk(g,q))return;
      newsFeedReady=!s.metadata.fromCache;newsComments=s.metadata.fromCache?[]:s.docs.filter(x=>!x.metadata.hasPendingWrites).map(x=>({id:x.id,...x.data()})).filter(x=>ts(x.session)===q.startAt&&Date.now()-ts(x.at)<86400000&&nickOk(x.nickname)&&textOk(x.text));
      draw();
     },()=>{newsComments=[];feedKey="";newsFeedReady=false;feed.replaceChildren();draw()});
    }
    if(!archive&&q.kind==="studio"){childStop?.();childStop=null;selected=null;if(g.overlayEnabled&&g.selected&&(!isNews(q)||(gateOk(g,q)&&Date.now()-ts(g.selectedAt)<9000)))childStop=fs.onSnapshot(fs.doc(db,c,q.id,"approved",g.selected),{includeMetadataChanges:true},s=>{if(t!==token)return;selected=!s.metadata.fromCache&&s.exists()&&!s.metadata.hasPendingWrites?{id:s.id,...s.data()}:null;draw()},()=>{selected=null;hideOverlay()});}
    draw();
   },()=>{feedStop?.();feedStop=null;newsComments=[];feedKey="";newsFeedReady=false;feed.replaceChildren();g=null;notice("Interazione non disponibile.");draw()}));
  }catch(e){if(t===token)notice("Interazione non disponibile.")}
 }
 function tick(){const next=current(archive);if(!approvedContext(next)){if(q)stop();return}if(!same(q,next)){start(next);return}draw()}
 tick();setInterval(tick,250);document.addEventListener("jh-quiz-update",tick);document.addEventListener("jh-talk-update",tick);window.addEventListener("hashchange",tick);
 if(!archive&&$("tv"))new MutationObserver(tick).observe($("tv"),{childList:true});
}
mount($("studio-interactive"),false);mount($("studio-interactive-archive"),true);
