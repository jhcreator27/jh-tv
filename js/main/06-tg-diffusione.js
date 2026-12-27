/* Manifesto delle sole edizioni originali già esportate e verificate.
   Nessun URL remoto arbitrario e nessuna edizione di ieri. */
let TG_MEDIA=[],TG_FETCH=0,TG_TIMER=null;
function tgValidateManifest(m,day=tgDateKey(tgRomeDate())){
 if(!m||m.version!==1||!Array.isArray(m.editions))return [];
 const allowed=new Set(["mattina","giorno","sera","riepilogo","news","straordinaria"]),seen=new Set(),out=[];
 for(const a of m.editions){if(!a||a.date!==day||!allowed.has(a.slot)||!Number.isFinite(a.duration)||a.duration<5||a.duration>300)continue;
  if(!/^[a-zA-Z0-9_-]+\.mp4$/.test(a.file)||!a.file.startsWith(day+"-")||!a.verifiedAt||!Number.isFinite(Date.parse(a.verifiedAt)))continue;
  const k=a.slot+"|"+a.file;if(seen.has(k))continue;seen.add(k);out.push({date:a.date,slot:a.slot,file:a.file,duration:a.duration,verifiedAt:a.verifiedAt,title:String(a.title||"JH NEWS").slice(0,120)})}
 return out.sort((a,b)=>Date.parse(b.verifiedAt)-Date.parse(a.verifiedAt));
}
async function tgLoadManifest(){try{const r=await fetch("./media/tg/editions.json?ts="+Date.now(),{cache:"no-store"});if(!r.ok)return;const m=await r.json();TG_MEDIA=tgValidateManifest(m);TG_FETCH=Date.now()}catch(e){}}
function tgSelectMedia(id,when=Date.now()){
 const day=tgDateKey(tgRomeDate(new Date(when)));
 const valid=TG_MEDIA.filter(a=>a.date===day&&Date.parse(a.verifiedAt)<=when);
 return id==="news"||id==="mattina"?valid[0]||null:valid.find(a=>a.slot===id)||null;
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
 tv.innerHTML=`<section class="tg-news-card${img?" tg-has-image":""}" aria-label="JH NEWS"><header><b>JH <em>NEWS</em></b><span>${esc(s.p[1])}</span><time>${tgClock(tgRomeDate().getHours()*60+tgRomeDate().getMinutes())}</time></header><main>${img?`<img alt="Grafica editoriale JH NEWS" src="${esc(img)}">`:""}<div><small>${esc(a?.rub||"REDAZIONE")}</small><h2>${esc(a?.title||"Notizie in aggiornamento")}</h2><p>${esc(String(a?.sum||a?.body||"La redazione sta verificando le prossime notizie.").slice(0,380))}</p></div></main><footer>${esc(a?.src?"Fonte: "+a.src:"JH NEWS · Aggiornamento in corso")}<span>${a?"Notizie verificate · servizio grafico":"Nessun servizio video disponibile"}</span></footer></section>${sndBtn()}`;
 label(s);
}
function tgPlay(s){
 killPlayer();clearTimeout(TG_TIMER);HOLD=null;mode="tg";curKey=s.key;tv.classList.remove("yt","hasbrk","idle");
 const id=String(s.p[4]).slice(3),rolling=id==="news"||id==="mattina",cycle=rolling?900:s.p[6];let failed="";
 const valid=()=>playing&&mode==="tg"&&curKey===s.key&&slot().key===s.key;
 const update=()=>{
  if(!valid())return;
  const live=slot(),off=Math.max(0,live.off),pos=rolling?off%cycle:off,block=Math.floor(off/cycle);
  // Slot e scadenza fissi, solo il contenuto giornalistico viene aggiornato.
  const media=tgSelectMedia(id),d=media?Math.min(media.duration,cycle):0;
  if(media&&media.file!==failed&&pos<d-.25){
   tv.innerHTML=`<video class="tg-news-video" src="./media/tg/${esc(media.file)}" playsinline autoplay preload="auto"${muted?" muted":""}></video><span class="tg-news-bug">JH NEWS</span>${sndBtn()}`;
   label(live);if(media.slot==="straordinaria")now.textContent="● IN DIRETTA · EDIZIONE STRAORDINARIA — "+media.title;const v=tv.querySelector("video");v.muted=muted;v.volume=(VOL||100)/100;
   v.addEventListener("loadedmetadata",()=>{if(valid())try{v.currentTime=Math.max(0,Math.min(v.duration-.2,pos))}catch(e){}},{once:true});
   const next=()=>{if(valid()){failed=media.file;update()}};
   v.addEventListener("error",next,{once:true});v.addEventListener("ended",next,{once:true});
   v.play().catch(()=>{if(!v.muted){setMute(true);v.muted=true;v.play().catch(next)}else next()});
   clearTimeout(TG_TIMER);TG_TIMER=setTimeout(()=>{if(valid()){failed=media.file;update()}},Math.max(300,(d-pos)*1000));return;
  }
  const elapsed=Math.max(0,pos-d),n=Math.floor(elapsed/20)+block*7;
  tgCard(live,n);const left=Math.min(20-elapsed%20,cycle-pos,live.p[6]-off);
  clearTimeout(TG_TIMER);TG_TIMER=setTimeout(()=>{if(valid()){if(rolling&&Math.floor(slot().off/cycle)!==block)failed="";update()}},Math.max(300,left*1000));
 };
 update();if(Date.now()-TG_FETCH>60000)tgLoadManifest();
}
setTimeout(tgLoadManifest,0);setInterval(tgLoadManifest,60000);
/* Non aspetta la conclusione del film né i bumper. Al termine riparte dal
   mediaOff deterministico; funziona anche se la guida è stata aggiornata. */
setInterval(()=>{
 if(!playing||(CH!=="jhtv"&&CH!=="news"))return;
 const s=slot();if(tgIs(s.p)){
  if(mode!=="tg"||curKey!==s.key)prog();
 }else if(mode==="tg"){clearTimeout(TG_TIMER);prog()}
},500);
