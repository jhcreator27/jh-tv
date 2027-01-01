/* Manifesto delle sole edizioni originali già esportate e verificate.
   Nessun URL remoto arbitrario e nessuna edizione di ieri. */
let TG_MEDIA=[],TG_FETCH=0,TG_TIMER=null;
function tgValidateManifest(m,day=tgDateKey(tgRomeDate())){
 if(!m||m.version!==1||!Array.isArray(m.editions))return [];
 const allowed=new Set(["mattina","giorno","sera","riepilogo","news","straordinaria"]),seen=new Set(),out=[];
 for(const a of m.editions){if(!a||a.date!==day||!allowed.has(a.slot)||!Number.isFinite(a.duration)||a.duration<5||a.duration>300)continue;
  if(!/^[a-zA-Z0-9_-]+\.mp4$/.test(a.file)||!a.file.startsWith(day+"-")||!a.verifiedAt||!Number.isFinite(Date.parse(a.verifiedAt)))continue;
  const k=a.slot+"|"+a.file;if(seen.has(k))continue;seen.add(k);out.push({date:a.date,slot:a.slot,file:a.file,duration:a.duration,verifiedAt:a.verifiedAt,includesWeather:a.includesWeather===true,title:String(a.title||"JH NEWS").slice(0,120)})}
 return out.sort((a,b)=>Date.parse(b.verifiedAt)-Date.parse(a.verifiedAt));
}
async function tgLoadManifest(){try{const r=await fetch("./media/tg/editions.json?ts="+Date.now(),{cache:"no-store"});if(!r.ok)return;const m=await r.json();TG_MEDIA=tgValidateManifest(m);TG_FETCH=Date.now()}catch(e){}}
function tgSelectMedia(id,when=Date.now()){
 const day=tgDateKey(tgRomeDate(new Date(when)));
 const valid=TG_MEDIA.filter(a=>a.date===day&&Date.parse(a.verifiedAt)<=when);
 if(id==="news")return valid[0]||null;
 const editions=["mattina","giorno","sera","riepilogo"],idx=editions.indexOf(id);
 // Niente anticipazioni: prima dell'orario ufficiale, anche un TG già
 // prodotto resta fuori. Se manca l'edizione della fascia, si ripete
 // l'ultima edizione del giorno disponibile; mai quella di ieri.
 const eligible=valid.filter(a=>a.slot==="news"||a.slot==="straordinaria"||(idx>=0&&editions.indexOf(a.slot)>=0&&editions.indexOf(a.slot)<=idx));
 const exact=eligible.find(a=>a.slot===id),special=eligible.find(a=>a.slot==="straordinaria");
 return special&&(!exact||Date.parse(special.verifiedAt)>Date.parse(exact.verifiedAt))?special:exact||eligible[0]||null;
}
function tgArticleDate(a){
 const m=String(a.date||"").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m)return new Date(+m[3],+m[2]-1,+m[1]).getTime();
 const x=String(a.date||"").toLowerCase().match(/(\d{1,2})\s+([a-zà]+)\s+(\d{4})/);const months=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];if(x&&months.includes(x[2]))return new Date(+x[3],months.indexOf(x[2]),+x[1]).getTime();return Date.parse(a.date)||0;
}
function tgNewsArticles(){
 const day=tgRomeDate();day.setHours(0,0,0,0);const cutoff=day.getTime()-86400000;
 const seen=new Set(),L=[];
 for(const a of [...(ARTS||[])].reverse()){
  if(!a.ver||!a.title||!(a.exp&&a.exp>Date.now())&&tgArticleDate(a)<cutoff)continue;
  const k=a.title.trim().toLowerCase().replace(/\W+/g," ");if(seen.has(k))continue;seen.add(k);L.push(a);
 }
 return L;
}
function tgImage(a){try{const u=new URL(String(a?.image||""),location.href);return u.origin===location.origin&&u.pathname.includes("/img/news/")?u.href:""}catch(e){return ""}}
function tgCard(s,index){
 const L=tgNewsArticles(),a=L.length?L[index%L.length]:null,img=tgImage(a);
 tv.innerHTML=`<section class="tg-news-card${img?" tg-has-image":""}" aria-label="JH NEWS"><header>${CH==="news"?`<img class="news-card-logo" src="${NEWS_BUG}" alt="JH NEWS">`:`<b>JH <em>NEWS</em></b>`}<span>${esc(s.p[1])}</span><time>${tgClock(tgRomeDate().getHours()*60+tgRomeDate().getMinutes())}</time></header><main>${img?`<img alt="Grafica editoriale JH NEWS" src="${esc(img)}">`:""}<div><small>${esc(a?.rub||"REDAZIONE")}</small><h2>${esc(a?.title||"Notizie in aggiornamento")}</h2><p>${esc(String(a?.sum||a?.body||"La redazione sta verificando le prossime notizie.").slice(0,380))}</p></div></main><footer>${esc(a?.src?"Fonte: "+a.src:"JH NEWS · Aggiornamento in corso")}<span>${a?"Notizie verificate · servizio grafico":"Nessun servizio video disponibile"}</span></footer></section>${sndBtn()}`;
 label(s);
}
let NEWS_HOURLY_SEEN="";
function newsHourlyDue(s,clock=tgRomeDate()){
 if(CH!=="news"||!s||s.rem*60<HOURLY_SPOT_SEC+1)return null;
 const h=clock.getHours(),k=tgDateKey(clock)+"|"+h;
 if(NEWS_HOURLY_SEEN===k)return null;
 try{if(localStorage.getItem("jh_news_hourly_spot")===k)return null}catch(e){}
 return {key:k,asset:hourlyAsset(h*60)};
}
function newsHourlyPromo(live,valid,update){
 const due=newsHourlyDue(live);if(!due)return false;
 NEWS_HOURLY_SEEN=due.key;try{localStorage.setItem("jh_news_hourly_spot",due.key)}catch(e){}
 const p=due.asset;
 tv.innerHTML=`<video class="intro promo" src="${p.src}" playsinline autoplay preload="auto"${muted?" muted":""}></video><span class="promol">JH NEWS · SPOT</span>${sndBtn()}`;
 label(live);const v=tv.querySelector("video");v.muted=muted;v.volume=(VOL||100)/100;
 let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(TG_TIMER);if(valid()&&tv.contains(v))update()};
 v.addEventListener("ended",finish,{once:true});v.addEventListener("error",finish,{once:true});
 clearTimeout(TG_TIMER);TG_TIMER=setTimeout(finish,p.sec*1000+500);
 v.play().catch(()=>{if(!v.muted){v.muted=true;v.play().catch(finish)}else finish()});return true;
}

function tgPlay(s){
 killPlayer();clearTimeout(TG_TIMER);HOLD=null;mode="tg";curKey=s.key;tv.classList.remove("yt","hasbrk","idle");
 if(window.JHWeather)JHWeather.start();
 const id=String(s.p[4]).slice(3),loopMorning=CH==="jhtv"&&id==="mattina"&&s.p[5]===420,rolling=id==="news"||loopMorning||(id==="mattina"&&s.p[6]>1800),cycle=rolling?900:s.p[6];let failed="";
 const valid=()=>playing&&mode==="tg"&&curKey===s.key&&slot().key===s.key;
 const update=()=>{
  if(!valid())return;
  const live=slot(),off=Math.max(0,live.off),pos=rolling?off%cycle:off,block=Math.floor(off/cycle);
  // Slot e scadenza fissi, solo il contenuto giornalistico viene aggiornato.
  const media=tgSelectMedia(id),d=media?Math.min(media.duration,cycle):0;
  const mediaPos=loopMorning&&d>0?off%d:pos;
  if(media&&media.file!==failed&&(loopMorning||mediaPos<d-.25)){
   tv.innerHTML=`<video class="tg-news-video" src="./media/tg/${esc(media.file)}" playsinline autoplay preload="auto"${loopMorning?" loop":""}${muted?" muted":""}></video><span class="tg-news-bug">${CH==="news"?`<img src="${NEWS_TV_BUG}" alt="JH NEWS">`:`JH NEWS`}</span>${sndBtn()}`;
   label(live);if(media.slot==="straordinaria")now.textContent="● EDIZIONE STRAORDINARIA · "+media.title;else if(media.slot!==id&&id!=="news")now.textContent="● IN ONDA · "+media.title+" · replica";const v=tv.querySelector("video");v.muted=muted;v.volume=(VOL||100)/100;
   let done=false;const active=()=>!done&&valid()&&tv.contains(v);
   const next=()=>{if(!active())return;done=true;clearTimeout(TG_TIMER);failed=rolling&&Math.floor(slot().off/cycle)!==block?"":media.file;update()};
   v.addEventListener("loadedmetadata",()=>{if(active()&&(!rolling||loopMorning||Math.floor(slot().off/cycle)===block))try{v.currentTime=Math.max(0,Math.min(v.duration-.2,mediaPos))}catch(e){}},{once:true});
   v.addEventListener("error",next,{once:true});v.addEventListener("ended",next,{once:true});
   // La durata in manifesto indica quando controllare il video, non quando
   // tagliarlo: caricamento e buffering possono ritardare la fine reale.
   // Restiamo tassativamente nello slot/ciclo prenotato. Se il media non
   // avanza per 5s oltre il controllo nominale, tornano schede/meteo/spot.
   const left=()=>{const n=slot();return Math.max(0,Math.min(loopMorning?Infinity:(block+1)*cycle-n.off,n.p[6]-n.off,n.rem*60))};
   let last=null,advancedAt=0;
   const check=()=>{if(!active())return;const remaining=left();if(v.ended||v.error||remaining<=0)return next();
    const t=v.currentTime,at=Date.now();if(last===null||t>last+.05||(loopMorning&&t<last-.05)){last=t;advancedAt=at}
    if(at-advancedAt>=5000)return next();
    TG_TIMER=setTimeout(check,Math.min(500,remaining*1000));
   };
   clearTimeout(TG_TIMER);TG_TIMER=setTimeout(check,Math.min(Math.max(300,(d-mediaPos)*1000),left()*1000));
   v.play().catch(()=>{if(!active())return;if(!v.muted){setMute(true);v.muted=true;v.play().catch(next)}else next()});return;
  }
  const elapsed=Math.max(0,pos-d),n=Math.floor(elapsed/20)+block*7;
  const weatherAllowed=!!window.JHWeather&&!media?.includesWeather&&cycle-d>=20;
  const startWeather=weatherAllowed?(id==="news"&&media?d:Math.max(d,cycle-(id==="news"?60:30))):cycle;
  const endWeather=Math.min(cycle,startWeather+(id==="news"?60:30));
  if(weatherAllowed&&pos>=startWeather&&pos<endWeather){
   const slice=Math.floor((pos-startWeather)/15);
   const area=id==="news"?JHWeather.groups[(slice+Math.floor(live.p[5]/15))%4]:JHWeather.groups[slice%4];
   JHWeather.renderBroadcast(tv,area,slice*3);tv.insertAdjacentHTML("beforeend",sndBtn());label(live);
   clearTimeout(TG_TIMER);TG_TIMER=setTimeout(()=>{if(valid()){if(rolling&&Math.floor(slot().off/cycle)!==block)failed="";update()}},Math.max(300,Math.min(15-(pos-startWeather)%15,endWeather-pos,cycle-pos,live.p[6]-off)*1000));return;
  }
  if(id==="news"&&newsHourlyPromo(live,valid,update))return;
  tgCard(live,n);const left=Math.min(20-elapsed%20,cycle-pos,live.p[6]-off,pos<startWeather?startWeather-pos:cycle-pos);
  clearTimeout(TG_TIMER);TG_TIMER=setTimeout(()=>{if(valid()){if(rolling&&Math.floor(slot().off/cycle)!==block)failed="";update()}},Math.max(300,left*1000));
 };
 update();if(Date.now()-TG_FETCH>60000)tgLoadManifest();
}
setTimeout(tgLoadManifest,0);setInterval(tgLoadManifest,60000);
/* Non aspetta la conclusione del film né i bumper. Al termine riparte dal
   mediaOff deterministico; funziona anche se la guida è stata aggiornata. */
let editorialDayKey=tgDateKey(tgRomeDate());
setInterval(()=>{
 if(!playing||mode==="capo"||(CH!=="jhtv"&&CH!=="news"))return;/* capo: la festa di Capodanno tiene fermo il video */
 const day=tgDateKey(tgRomeDate());if(day!==editorialDayKey){editorialDayKey=day;refreshPal()}
 const s=slot();if(tgIs(s.p)){
  if(mode!=="tg"||curKey!==s.key)prog();
 }else if(mode==="tg"){clearTimeout(TG_TIMER);prog()}
},500);

/* Puntata originale JH TALK SHOW: il player rispetta la durata effettiva
   verificata, senza playlist di rimpiazzo o replay automatico del giorno prima. */
let TALK_CH="",TALK_TOKEN=0,SP2026_NEXT=null;
// Warm only the next chapter (never the full programme or another channel).
function sp2026ClearNext(){if(!SP2026_NEXT)return;try{SP2026_NEXT.video.removeAttribute("src");SP2026_NEXT.video.load()}catch(e){}SP2026_NEXT=null}
function sp2026WarmNext(p,rem){
 if(typeof special2026Is!=="function"||CH!=="jhtv"||!special2026Is(p)){sp2026ClearNext();return}
 const id=String(p[4]).slice(7),e=sp2026ById(id);if(!e){sp2026ClearNext();return}
 if(SP2026_NEXT?.id!==id){sp2026ClearNext();try{const v=document.createElement("video");v.preload="metadata";v.src=e.url;SP2026_NEXT={id,video:v};v.load()}catch(e){SP2026_NEXT=null;return}}
 if(rem*60<=20&&!document.documentElement.classList.contains("risp")&&SP2026_NEXT.video.preload!=="auto")SP2026_NEXT.video.preload="auto";
}
function sp2026TakeNext(id){if(SP2026_NEXT?.id!==id){sp2026ClearNext();return null}const v=SP2026_NEXT.video;SP2026_NEXT=null;return v.error?null:v}
function talkPlay(s){
 const marker=String(s.p[4]),id=marker.slice(marker.indexOf(":")+1),quiz=quizIs(s.p),format=formatIs(s.p),special=typeof special2026Is==="function"&&special2026Is(s.p),ep=special?sp2026ById(id):format?fpById(id):quiz?JHQuiz.byId(id):typeof JHTalk!=="undefined"?JHTalk.byId(id):null;
 const brand=special?"JH TV · SPECIALE 2026":format?"JH ORIGINALS":quiz?"LA SFIDA":"JH TALK SHOW",archive=special?"./#jhtv":format?"./#format/"+esc(ep?.format||"sotto-la-stessa-stella"):quiz?"./#ondemand":"./talk.html";
 const existing=tv.querySelector("video[data-talk-id]");
 const padding=special?ep?.padding||0:format&&ep?Math.max(0,s.p[6]-ep.duration):quiz&&ep?JHQuiz.playoutPadding(ep,ep.date,s.p[5],CH):!quiz&&ep&&typeof JHTalk!=="undefined"&&typeof JHTalk.playoutPadding==="function"?JHTalk.playoutPadding(ep,ep.date,s.p[5],CH):0;
 const warmAfter=format&&padding>0&&typeof special2026Is==="function"&&special2026Is(s.next);
 if(!special&&!warmAfter)sp2026ClearNext();
 // Non ricreare il video già attivo durante il margine tecnico.
 if(padding&&mode==="talk"&&TALK_CH===CH&&curKey===s.key&&existing?.dataset.talkId===id&&!existing.error){label(s);if(special||warmAfter)sp2026WarmNext(s.next,s.rem);return}
 // Chi è già sintonizzato al cambio programma parte dal fotogramma zero anche
 // se i metadati arrivano dopo; chi entra tardi segue l'offset di palinsesto.
 const fromStart=padding>0&&s.off<=2&&s.mediaOff<=2;
 // La sola coda della puntata delle 23:05 attraversa mezzanotte. Si conserva
 // l'elemento già in riproduzione se è lo stesso episodio sullo stesso canale.
 if(mode==="talk"&&TALK_CH===CH&&s.p[8]>0&&existing?.dataset.talkId===id){
  curKey=s.key;label(s);if(existing.readyState>=1&&Math.abs(existing.currentTime-s.mediaOff)>3)try{existing.currentTime=s.mediaOff}catch(e){}return;
 }
 if(special||warmAfter||existing?.dataset?.talkId?.startsWith("sp2026-"))try{existing?.pause?.()}catch(e){}
 killPlayer();clearTimeout(TG_TIMER);HOLD=null;mode="talk";curKey=s.key;TALK_CH=CH;const token=++TALK_TOKEN;tv.classList.remove("yt","hasbrk","idle");
 const valid=()=>playing&&mode==="talk"&&TALK_TOKEN===token&&TALK_CH===CH&&nativeOriginalIs(slot().p)&&String(slot().p[4])===marker;
 const fail=()=>{if(!valid())return;tv.innerHTML=`<div class="talk-tv-error" role="status"><strong>${brand}</strong><h2>Puntata temporaneamente non disponibile</h2><p>Il palinsesto resta invariato. La trasmissione riprenderà al termine della finestra riservata.</p><button type="button" class="talk-play" data-talk-retry="1">Riprova</button><a href="${archive}">${special?"Torna alla Diretta":"Archivio delle puntate"} ›</a></div>`;label(slot())};
 if(special&&id==="countdown"){
  // Existing Capodanno celebration takes over at 23:59:50; if its UI
  // is unavailable this truthful clock avoids inserting a new film.
  const seconds=Math.max(0,Math.ceil((Date.parse("2026-12-31T23:00:00Z")-Date.now())/1000));
  tv.innerHTML=`<div class="talk-tv-error talk-tv-padding" role="status"><strong>JH TV · SPECIALE 2026</strong><h2>Conto alla rovescia</h2><p id="sp2026-countdown">${seconds} secondi al 2027</p></div>`;label(s);return
 }
 if(!ep||!ep.url){fail();return}
 const rest=()=>{if(!valid())return;const n=slot();tv.innerHTML=`<div class="talk-tv-error talk-tv-padding" role="status"><strong>JH TV</strong><h2>A seguire</h2><p>${esc(n.next?.[1]||"Riprende la programmazione")}</p></div>${sndBtn()}`;label(n)};
 const warmed=special?sp2026TakeNext(id):null;
 tv.innerHTML=`<video class="tg-news-video talk-tv-video" data-talk-id="${esc(id)}" ${warmed?"":`src="${esc(ep.url)}"`} playsinline autoplay preload="metadata"${muted?" muted":""}></video>${!special&&!format&&((!quiz&&ep.visualIdentity==="talk-2027")||(quiz&&ep.visualIdentity==="sfida-2027"))?"":`<span class="talk-tv-bug">${special?"JH <b>SPECIALE 2026</b>":format?"JH <b>ORIGINALS</b>":quiz?"<b>LA SFIDA</b>":"JH <b>TALK SHOW</b>"}</span>`}${sndBtn()}`;
 label(s);let v=tv.querySelector("video");if(warmed){warmed.className=v.className;warmed.dataset.talkId=id;warmed.playsInline=true;warmed.autoplay=true;v.replaceWith(warmed);v=warmed}
 v.muted=muted;v.volume=(VOL||100)/100;const active=()=>valid()&&tv.contains(v);
 const metadata=()=>{if(!active())return;const off=slot().mediaOff,expected=special?ep.durationMs/1000:quiz&&ep.mediaDurationMs?ep.mediaDurationMs/1000:ep.duration;if(!Number.isFinite(v.duration)||Math.abs(v.duration-expected)>(special?0.4:quiz&&ep.mediaDurationMs?1.5:3)){fail();return}
  if(padding&&off>=v.duration-.3){rest();return}
  if(off>=v.duration-.3){fail();return}
  try{v.currentTime=fromStart?0:Math.max(0,off)}catch(e){fail()}};
 v.addEventListener("loadedmetadata",metadata,{once:true});if(warmed&&v.readyState>=1)metadata();
 v.addEventListener("error",()=>{if(active())fail()},{once:true});
 v.addEventListener("ended",()=>{
  // Il fotogramma finale resta visibile fino al prossimo slot; il vero
  // evento ended è osservabile e non modifica il manifesto/On Demand.
  if(active()&&slot().rem*60>(padding||0)+2)fail()
 },{once:true});
 v.play().catch(()=>{if(!active())return;if(!v.muted){setMute(true);v.muted=true;v.play().catch(()=>{if(active())fail()})}else fail()});
 if(special||warmAfter)sp2026WarmNext(s.next,s.rem);
}
setInterval(()=>{
 if(!playing||mode==="capo"||(CH!=="jhtv"&&CH!=="news")){sp2026ClearNext();return}/* capo: la festa di Capodanno tiene fermo il video */
 const s=slot();if(nativeOriginalIs(s.p)&&!s.gap){if(mode!=="talk"||curKey!==s.key)talkPlay(s);else if(typeof special2026Is==="function"){
  if(String(s.p[4])==="sp2026:countdown"){const e=tv.querySelector("#sp2026-countdown");if(e)e.textContent=Math.max(0,Math.ceil((Date.parse("2026-12-31T23:00:00Z")-Date.now())/1000))+" secondi al 2027"}
  else if(special2026Is(s.p)||formatIs(s.p)&&special2026Is(s.next))sp2026WarmNext(s.next,s.rem)
 }}
 else if(mode==="talk"){sp2026ClearNext();++TALK_TOKEN;prog()}
},500);
tv.addEventListener("click",e=>{if(e.target.closest("[data-talk-retry]")&&playing&&nativeOriginalIs(slot().p))talkPlay(slot())});
document.addEventListener("jh-talk-update",()=>{try{refreshPal()}catch(e){}});
document.addEventListener("jh-format-update",()=>{try{refreshPal()}catch(e){}});
document.addEventListener("jh-speciale2026-update",()=>{try{refreshPal()}catch(e){}});
setTimeout(()=>sp2026Load().catch(()=>{}),0);setInterval(()=>sp2026Load().catch(()=>{}),60000);
if(typeof JHTalk!=="undefined")JHTalk.start();

setTimeout(()=>{document.addEventListener("jh-quiz-update",()=>{try{refreshPal();odxRefresh();renderOD()}catch(e){}});JHQuiz.start()},0);
