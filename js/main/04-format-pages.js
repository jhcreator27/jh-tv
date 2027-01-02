/* Pagine dedicate dei format JH Originals. Non modifica Libreria o palinsesto:
   usa gli stessi manifest pubblici di Talk e Quiz, e le produzioni proprie attive
   già disponibili nell'On Demand. Gli altri format hanno un archivio separato,
   vuoto finché una puntata approvata, verificata e pubblicata non è disponibile. */
const FP_PROJECTS=[
 {slug:"jh-talk-show",name:"JH TALK SHOW",category:"Attualità e approfondimento",desc:"Le idee prendono voce. Marco ed Elena approfondiscono l’attualità, con le fonti della redazione.",kind:"talk",image:"media/talk/studio-2027.webp"},
 {slug:"la-sfida",name:"LA SFIDA",category:"Quiz e intrattenimento",desc:"Accendi la mente. Vinci la sfida. Mettiti alla prova con il quiz interattivo di JHTV e partecipa da casa.",kind:"quiz",image:"media/quiz/studio-2027.webp"},
 {slug:"jh-wrestling-show",name:"JH WRESTLING SHOW",category:"Sport e dibattito",desc:"Approfondimenti sul wrestling internazionale e italiano, risultati e confronto tra opinioni.",kind:"native"},
 {slug:"batticuore-rosanero",name:"Batticuore Rosanero",category:"Sport",desc:"Il format dedicato al Palermo Calcio, alle partite e alla passione rosanero.",kind:"native"},
 {slug:"terra-di-promesse",name:"Terra di promesse",category:"Serie originale",desc:"Una nuova serie originale ambientata in Sicilia.",kind:"native"},
 {slug:"atlante-delle-maree",name:"L’Atlante delle Maree",category:"Serie originale",desc:"Una serie fantasy originale di JH STUDIOS.",kind:"native"},
 {slug:"cinefumetto-news",name:"CINEFUMETTO NEWS",category:"Cinema e cultura pop",desc:"Video-saggi originali, analisi di cinema, serie TV, fumetti e universi narrativi.",kind:"native"},
 {slug:"jh-review-harry-potter",name:"JH REVIEW – Harry Potter",category:"Cinema e serie TV",desc:"Recensioni, analisi e approfondimenti dedicati al mondo di Harry Potter.",kind:"native"},
 {slug:"sotto-la-stessa-stella",name:"Sotto la stessa stella",category:"Documentario originale",desc:"Un viaggio nelle tradizioni del presepe siciliano.",kind:"native"},
 {slug:"sicilia-storia",name:"Sicilia, una storia da riscoprire",category:"Storia e cultura",desc:"Un format originale dedicato alla storia e alla cultura della Sicilia.",kind:"native"}
];
const FP_LEGACY_SLUGS={"dentro la creatività":"dentro-la-creativita","captain sicilia":"captain-sicilia","officina mente":"officina-mente","cos'è l'amore":"cos-e-l-amore","il vespro":"il-vespro"};
const fpDefs=()=>FP_PROJECTS.concat(ORIGINALS.map(o=>({slug:FP_LEGACY_SLUGS[o.key],name:o.name,category:"Format originale",desc:o.desc,kind:"library",original:o,image:o.promo+".jpg"})));
const fpHref=f=>"#format/"+f.slug;
const fpGet=h=>{const m=String(h).match(/^format\/([a-z0-9-]+)(?:\/([a-z0-9-]{1,100}))?$/);return m?fpDefs().find(f=>f.slug===m[1])||null:null};
const fpDeepId=h=>String(h).match(/^format\/[a-z0-9-]+\/([a-z0-9-]{1,100})$/)?.[1]||"";
const fpEpisodeHref=(e,f)=>e.kind==="native"?fpHref(f)+"/"+e.id:"#guarda/"+e.vid;
const fpByKey=k=>fpDefs().find(f=>f.original?.key===k)||null;
const fpText=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
const fpCalendarDate=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+"T00:00:00Z"))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d;
/* Le nuove puntate native: solo asset pubblici, senza URL esterni né percorsi
   privati. Manifest vuoto fino al rilascio effettivo, nessuna anteprima o bozza. */
function fpAsset(value,slug,id,ext){
 const s=typeof value==="string"?value:"";
 const path="media/formats/"+slug+"/"+id+"."+ext;
 return s===path||s==="./"+path||s==="https://jhtv.eu/"+path?"./"+path:"";
}
/* Prima TV e recupero: il documentario di Capodanno è l'unico nuovo formato
   lineare abilitato. Una conferma effettiva non è dedotta dal semplice orario. */
const FP_PRESEPE="sotto-la-stessa-stella-2026-12-31",FP_PREMIERE=Date.parse("2026-12-31T20:00:00Z"),
 FP_ROTATION=Date.parse("2027-01-03T20:00:00Z");
function fpUtc(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(s))return NaN;const t=Date.parse(s);return Number.isFinite(t)&&new Date(t).toISOString()===(s.includes(".")?s:s.replace(/Z$/,".000Z"))?t:NaN}
function fpValidate(m,now=Date.now()){
 const stamp=Date.parse(m?.updatedAt);if(m?.version!==1||!Number.isFinite(stamp)||stamp>now+300000||!Array.isArray(m.episodes))return null;
 const eps=[],seen=new Set();
 for(const x of m.episodes){
  const f=FP_PROJECTS.find(f=>f.kind==="native"&&f.slug===x?.format);
  if(!f||x.status!=="published"||!fpCalendarDate(x.date)||typeof x.id!=="string"||!x.id.startsWith(f.slug+"-")||!/^[a-z0-9-]{1,100}$/.test(x.id)||seen.has(x.id)||!Number.isInteger(x.duration)||x.duration<1||x.duration>14400)continue;
  const title=fpText(x.title,140),description=fpText(x.description,1500),url=fpAsset(x.url,f.slug,x.id,"mp4"),poster=fpAsset(x.poster,f.slug,x.id,"jpg");
  const a=Date.parse(x.approvedAt),v=Date.parse(x.verifiedAt),p=Date.parse(x.publishedAt),av=Date.parse(x.availableAt);
  if(!title||!url||![a,v,p].every(Number.isFinite)||a>p||v>p||p>stamp+300000||p>now+300000)continue;
  const e={id:x.id,format:f.slug,title,description,date:x.date,duration:x.duration,url,poster,availableAt:av,publishedAt:p};
  if(f.slug==="sotto-la-stessa-stella"){
   const premiere=fpUtc(x.premiereAt),done=fpUtc(x.firstTvCompletedAt),rotation=fpUtc(x.rotationAt);
   if(x.id!==FP_PRESEPE||x.date!=="2026-12-31"||x.duration!==1674||premiere!==FP_PREMIERE||
    rotation!==FP_ROTATION||x.rightsLinear!==true||p>premiere||p>now||p>stamp)continue;
   if(x.firstTvCompletedAt===null){if(x.availableAt!==null)continue}
   else if(!Number.isFinite(done)||done<premiere+x.duration*1000||done>now||done>stamp||
    (x.availableAt!==null&&(!Number.isFinite(av)||av<done||x.rightsOnDemand!==true)))continue;
   Object.assign(e,{premiereAt:premiere,firstTvCompletedAt:x.firstTvCompletedAt===null?null:done,rotationAt:rotation,rightsOnDemand:x.rightsOnDemand===true});
  }else if(f.slug==="cinefumetto-news"){
   const premiere=fpUtc(x.premiereAt),done=fpUtc(x.firstTvCompletedAt),rotation=fpUtc(x.rotationAt);
   const credit=fpAsset(x.credits,f.slug,x.id,"txt");
   const hasRecovery=x.recoveryAt!==undefined,recovery=hasRecovery?fpUtc(x.recoveryAt):null;
   // A recovery is a distinct, later window. Keep the original premiere in
   // the manifest; archive and thematic replay remain gated by the recovery.
   const recoveryPad=hasRecovery?8:0,completionStart=hasRecovery?recovery:premiere;
   if(!credit||!poster||x.rightsLinear!==true||x.rotationChannel!=="news"||
    !Number.isFinite(premiere)||!Number.isFinite(rotation)||p>premiere||p>now||p>stamp||
    (hasRecovery&&(!Number.isFinite(recovery)||recovery<=premiere+x.duration*1000))||
    rotation<=completionStart+(x.duration+recoveryPad)*1000||!/^[a-f0-9]{64}$/.test(x.sha256||""))continue;
   if(x.firstTvCompletedAt===null){if(x.availableAt!==null||x.rightsOnDemand!==false)continue}
   else if(!Number.isFinite(done)||done<completionStart+x.duration*1000||done>now||done>stamp||
    (x.availableAt!==null&&(!Number.isFinite(av)||av<done||x.rightsOnDemand!==true)))continue;
   Object.assign(e,{premiereAt:premiere,recoveryAt:recovery,recoveryPad,firstTvCompletedAt:x.firstTvCompletedAt===null?null:done,rotationAt:rotation,rotationChannel:x.rotationChannel,rightsOnDemand:x.rightsOnDemand===true,sources:[{title:"Fonti e crediti fotografici",url:credit}]});
  }else if(!Number.isFinite(av)||p>av||"premiereAt" in x||"firstTvCompletedAt" in x||"rotationAt" in x)continue;
  seen.add(x.id);eps.push(e);
 }
 return{stamp,episodes:eps.sort((a,b)=>b.date.localeCompare(a.date)||b.publishedAt-a.publishedAt)};
}
let FP_DATA=[],fpStamp=-1,fpPending=false,fpLoaded=false;
// The separately verified Speciale bootstrap seeds only the existing documentary
// row; the full manifest still updates normally, even with the same timestamp.
if(typeof sp2026BootData!=="undefined"&&sp2026BootData&&SP2026_BOOT?.presepe){
 const seed=fpValidate(SP2026_BOOT.presepe);if(seed)FP_DATA=seed.episodes.filter(e=>e.id===FP_PRESEPE);
}
async function fpLoad(){
 if(fpPending)return;fpPending=true;
 try{
  const path="media/formats/episodes.json",opts={cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(10000)};
  const answers=await Promise.allSettled(["./"+path,"https://raw.githubusercontent.com/jhcreator27/jh-tv/main/"+path].map(url=>fetch(url,opts).then(r=>r.ok?r.json():null)));
  let changed=false;
  for(const answer of answers){
   const x=fpValidate(answer.value);if(x&&x.stamp>fpStamp){FP_DATA=x.episodes;fpStamp=x.stamp;changed=true}
  }
  if(changed||!fpLoaded){fpLoaded=true;document.dispatchEvent(new CustomEvent("jh-format-update"));fpRefresh()}
 }finally{fpPending=false}
}
function fpById(id){return FP_DATA.find(e=>e.id===id)||null}
function fpCanArchive(e,now){
 return e.publishedAt<=now&&e.availableAt<=now&&
  (!Number.isFinite(e.premiereAt)||(e.rightsOnDemand&&e.firstTvCompletedAt!==null&&e.firstTvCompletedAt<=now));
}
function fpLinearWindow(d){
 const day=tgDateKey(d),e=fpById(FP_PRESEPE);
 if(!e)return null;
 const first=day==="2026-12-31"&&e.premiereAt===FP_PREMIERE;
 const replay=day==="2027-01-03"&&e.rotationAt===FP_ROTATION&&e.firstTvCompletedAt!==null&&e.firstTvCompletedAt<=e.rotationAt;
 if(!first&&!replay)return null;
 return{kind:"format",id:e.id,start:1260,min:e.duration/60,title:(replay?"Replica · ":"Prima TV · ")+e.title,episode:e,offset:0};
}
/* Cinefumetto News: prima TV generalista; replica editoriale sul canale News
   soltanto dopo un completamento verificato. Il manifesto non apre l'archivio
   per il solo decorso dell'orario. */
function fpCineWindows(d,ch){
 const day=tgDateKey(d);
 return FP_DATA.filter(e=>e.format==="cinefumetto-news").flatMap(e=>{
  const main=ch==="jhtv";
  const windows=main?[{at:e.premiereAt,pad:0,label:"Prima TV · "},...(Number.isFinite(e.recoveryAt)?[{at:e.recoveryAt,pad:e.recoveryPad,label:"Recupero · "}]:[])]:[{at:e.rotationAt,pad:e.recoveryPad||0,label:"Replica · "}];
  if(!main&&(ch!==e.rotationChannel||e.firstTvCompletedAt===null||e.firstTvCompletedAt>e.rotationAt))return[];
  return windows.flatMap(({at,pad,label})=>{
   const stamp=tgRomeDate(new Date(at)),start=stamp.getHours()*60+stamp.getMinutes()+stamp.getSeconds()/60,min=(e.duration+pad)/60;
   if(tgDateKey(stamp)!==day||start+min>1440)return[];
   return[{kind:"format",id:e.id,start,min,title:label+e.title,episode:e,offset:0}];
  });
 }).sort((a,b)=>a.start-b.start);
}
function fpEpisodes(f,now=Date.now()){
 if(!f)return[];
 if(f.kind==="talk")return(typeof JHTalk!=="undefined"&&typeof JHTalk.available==="function"?JHTalk.available(now):[]).map(e=>({...e,poster:e.visualIdentity==="talk-2027"?f.image:"media/talk/studio.jpg",kind:"native"}));
 if(f.kind==="quiz")return JHQuiz.available(now).filter(e=>odFind(e.id)).map(e=>({...e,kind:"catalog",vid:e.id,description:now<e.cutoffAt?"Rispondi nei commenti entro "+new Date(e.cutoffAt).toLocaleString("it-IT",{timeZone:"Europe/Rome"})+".":"Termine di partecipazione concluso. Puoi rivedere la puntata."}));
 if(f.kind==="native")return FP_DATA.filter(e=>e.format===f.slug&&fpCanArchive(e,now)).map(e=>({...e,kind:"native"}));
 /* Si conserva il medesimo ID video della Libreria: nessuna seconda copia.
    Non mostrare titoli sospesi, trailer privati/senza diritti o con pubblicazione futura. */
 return (LIB||[]).filter(it=>{
  const date=ogPub(it);
  return officialOwn(it)&&ogO(it)===f.original&&!/\b(?:promo|trailer|teaser|anteprima)\b/i.test(it.title||"")&&it.on&&!odNoOD(it.dir)&&odFind(it.vid)&&!BLOCKVID.has(it.vid)&&/\b(?:propri[oaie]?|autorizzazione|licenza|creative commons)\b/i.test(it.dir||"")&&(!date||date<=now);
 }).map(it=>({id:it.vid,vid:it.vid,title:ogShort(it,f.original),date:it.pub,description:it.plot||stSub(it),duration:it.dur,poster:ogImg(it.vid,"hqdefault"),kind:"catalog"})).sort((a,b)=>{const aT=ogPub({pub:a.date}),bT=ogPub({pub:b.date});return bT-aT});
}
function fpStatus(f,eps){
 if(eps.length)return eps.length===1?"1 puntata disponibile":eps.length+" puntate disponibili";
 const doc=f.slug==="sotto-la-stessa-stella"?fpById(FP_PRESEPE):null;
 if(doc){
  if(Date.now()<doc.premiereAt){
   const planned=typeof editorialWindowsFor==="function"&&editorialWindowsFor(new Date(2026,11,31,12)).some(w=>w.kind==="format"&&w.id===doc.id);
   return planned?"Prima TV · 31 dicembre, 21:00":"Prima TV da confermare";
  }
  return doc.firstTvCompletedAt===null?"Prima TV da verificare":"Archivio non disponibile";
 }
 if(f.slug==="cinefumetto-news"){
  const next=FP_DATA.find(e=>e.format===f.slug);
  if(next){if(Date.now()<next.premiereAt)return "Prima TV · "+new Intl.DateTimeFormat("it-IT",{timeZone:"Europe/Rome",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"}).format(new Date(next.premiereAt));return next.firstTvCompletedAt===null?"Prima TV da verificare":"Archivio in aggiornamento"}
 }
 return f.kind==="library"?"Promo ufficiale":f.kind==="talk"||f.kind==="quiz"?"Archivio in aggiornamento":"In preparazione"
}
function fpCard(f){
 const eps=fpEpisodes(f);
 return '<a class="fpcard" data-format-card="'+esc(f.slug)+'" href="'+fpHref(f)+'">'+
  '<div class="fpvisual fp-'+esc(f.slug)+'">'+(f.image?'<img loading="lazy" decoding="async" src="'+esc(f.image)+'" alt="">':"")+
  '<span class="fpvisual-text"><small>JH ORIGINALS</small><strong>'+esc(f.name)+'</strong></span></div>'+
  '<div class="fpcard-info"><span class="fpstatus'+(eps.length?' ready':'')+'">'+esc(fpStatus(f,eps))+'</span><span class="fpcard-cat">'+esc(f.category)+'</span><b>Apri pagina <span aria-hidden="true">›</span></b></div></a>';
}
function fpDirectoryCards(){return fpDefs().map(fpCard).join("")}
function fpPut(id,html){const b=document.getElementById(id);if(b&&b.dataset.html!==html){b.dataset.html=html;b.innerHTML=html}}
/* Le due vetrine leggono soltanto il medesimo archivio verificato delle pagine
   format. Un ID (video o puntata nativa) compare una volta per vetrina. */
function fpAllEpisodes(now=Date.now()){
 const seen=new Set(),out=[];
 for(const f of fpDefs())for(const e of fpEpisodes(f,now)){
  const key=(e.kind==="catalog"?"video:":"native:")+(e.vid||e.id);if(seen.has(key))continue;seen.add(key);
  const at=fpCalendarDate(e.date)?Date.parse(e.date+"T00:00:00Z"):ogPub({pub:e.date})||0;
  out.push({f,e,at});
 }
 return out.sort((a,b)=>b.at-a.at||a.f.name.localeCompare(b.f.name)||a.e.id.localeCompare(b.e.id))
}
function fpShelfCard({f,e}){
 const quiz=f.kind==="quiz",label=quiz?"Guarda e partecipa":"Guarda la puntata";
 return '<a class="fpcard fp-shelf-episode" data-episode-card="'+esc(e.id)+'" href="'+esc(fpEpisodeHref(e,f))+'"><div class="fpvisual fp-'+esc(f.slug)+'">'+(e.poster?'<img loading="lazy" decoding="async" src="'+esc(e.poster)+'" alt="">':"")+'<span class="fpvisual-text"><small>JH ORIGINALS</small><strong>'+esc(f.name)+'</strong></span></div><div class="fpcard-info"><span class="fpcard-cat">'+esc([fpDate(e.date),odFmt(e.duration)].filter(Boolean).join(" · "))+'</span><strong class="fp-shelf-title">'+esc(e.title)+'</strong><b>'+esc(quiz&&Date.now()>=e.cutoffAt?"Rivedi la puntata":label)+' <span aria-hidden="true">›</span></b></div></a>'
}
function fpShelves(){const entries=fpAllEpisodes(),html=entries.map(fpShelfCard).join("");for(const id of ["home-format-episodes","od-format-episodes"]){fpPut(id,html);const sec=document.getElementById(id+"-section");if(sec)sec.hidden=!entries.length}}
function fpDirectories(){const h=fpDirectoryCards();fpPut("og-formats",h);fpPut("od-format-shelf",h);fpPut("jhoffformats",h);fpShelves()}
function fpSources(list){
 return list?.length?'<details class="fp-sources"><summary>Fonti della puntata</summary><ul>'+list.map(s=>'<li><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title)+'</a></li>').join("")+'</ul></details>':"";
}
function fpDate(d){return fpCalendarDate(d)?new Intl.DateTimeFormat("it-IT",{dateStyle:"long",timeZone:"UTC"}).format(new Date(d+"T00:00:00Z")):d||""}
function fpEpisodeMarkup(e,f){
 const isNative=e.kind==="native";
 return '<article class="fp-episode">'+
  '<div class="fp-episode-visual">'+(e.poster?'<img loading="lazy" src="'+esc(e.poster)+'" alt="">':'<span>'+esc(f.name)+'</span>')+'</div>'+
  '<div class="fp-episode-info"><p class="fp-meta">'+esc([fpDate(e.date),odFmt(e.duration)].filter(Boolean).join(" · "))+'</p><h3>'+esc(e.title)+'</h3>' +(e.description?'<p>'+esc(e.description)+'</p>':"")+
  '<button type="button" class="fp-play" '+(isNative?'data-fpnative="'+esc(e.id)+'"':'data-fpwatch="'+esc(e.vid)+'"')+'>▶ '+(isNative&&fpResume(e.id)?"Riprendi puntata":"Guarda la puntata")+'</button>'+fpSources(e.sources)+'</div></article>';
}
function fpResume(id){const p=odProg()[id];return !!(p&&p.d&&p.t>10&&p.t/p.d<.95)}
let fpPlaying=null,fpDeepOpened="";
function fpSaveNative(){
 const v=document.getElementById("fpvideo");if(fpPlaying&&v&&Number.isFinite(v.duration)&&v.currentTime>5)odSave(fpPlaying.id,v.currentTime,v.duration)
}
function fpStop(){
 const root=document.getElementById("jhformat");const v=document.getElementById("fpvideo");if(v&&(fpPlaying||v.hasAttribute("src"))){fpSaveNative();v.pause();v.removeAttribute("src");v.removeAttribute("poster");v.load()}fpPlaying=null;
 if(root){delete root.dataset.active;const box=document.getElementById("fp-player");if(box)box.hidden=true}
}
function fpOpenNative(id){
 const f=fpGet(location.hash.slice(1));const e=fpEpisodes(f).find(e=>e.id===id&&e.kind==="native");if(!e)return;fpStop();fpPlaying=e;
 try{player?.pauseVideo()}catch(err){}tv.querySelectorAll("video").forEach(v=>{try{v.pause()}catch(err){}});
 const v=document.getElementById("fpvideo"),box=document.getElementById("fp-player");
 document.getElementById("fp-play-title").textContent=e.title;document.getElementById("fp-error").hidden=true;
 if(e.poster)v.poster=e.poster;v.src=e.url;box.hidden=false;
 v.addEventListener("loadedmetadata",()=>{
  if(fpPlaying?.id!==e.id)return;
  if(!Number.isFinite(v.duration)||Math.abs(v.duration-e.duration)>3){v.pause();document.getElementById("fp-error").hidden=false;return}
  const p=odProg()[e.id];if(fpResume(e.id))try{v.currentTime=Math.max(0,Math.min(v.duration-1,p.t-3))}catch(err){}
  v.play().catch(()=>{});
 },{once:true});v.load();box.scrollIntoView({block:"start"});v.focus({preventScroll:true})
}
function fpFollowPaint(f){const b=document.getElementById("fp-follow");if(!b)return;
 if(f.kind!=="library"){b.hidden=true;return}b.hidden=false;const on=ogW().includes(f.original.key);b.setAttribute("aria-pressed",on);b.textContent=on?"✓ Ti avvisiamo":"Avvisami";
}
function fpRenderPage(f){
 if(!f)return;const sec=document.getElementById("jhformat");if(!sec)return;const eps=fpEpisodes(f),changed=sec.dataset.format!==f.slug;
 if(changed){fpStop();sec.dataset.format=f.slug;sec.querySelector("#fp-name").textContent=f.name;sec.querySelector("#fp-category").textContent=f.category;sec.querySelector("#fp-desc").textContent=f.desc;const im=document.getElementById("fp-art");im.className="fp-hero-visual fp-"+f.slug;im.innerHTML=(f.image?'<img src="'+esc(f.image)+'" alt="">':"")+'<div><small>JH STUDIOS · JH ORIGINALS</small><strong>'+esc(f.name)+'</strong></div>'}
 document.getElementById("fp-status").textContent=fpStatus(f,eps);
 const legacy=f.kind==="library",btn=document.getElementById("fp-promo");btn.hidden=!(legacy&&f.original.promo);
 document.getElementById("fp-talk-link").hidden=f.kind!=="talk";fpFollowPaint(f);
 const box=document.getElementById("fp-episodes"),title=document.getElementById("fp-episodes-heading");
 title.textContent=eps.length?"Puntate pubblicate":"Archivio delle puntate";
 const empty=f.slug==="cinefumetto-news"?"Il video-saggio comparirà qui dopo la prima TV verificata e con i diritti On Demand confermati.":f.slug==="sotto-la-stessa-stella"?"Il documentario sarà disponibile qui soltanto dopo la prima TV verificata e con i diritti On Demand confermati.":f.kind==="native"?"Questo format è in preparazione. Le puntate compariranno qui soltanto quando saranno pubblicate.":f.kind==="quiz"?"Le puntate compariranno qui dopo l’orario di disponibilità. Non vengono mostrate le domande o le risposte prima della pubblicazione.":f.kind==="talk"?"Nessuna puntata disponibile al momento. L’archivio si aggiorna automaticamente.":"Non sono disponibili puntate complete. Puoi già guardare il promo ufficiale.";
 const html=eps.length?eps.map(e=>fpEpisodeMarkup(e,f)).join(""):'<div class="fp-empty"><strong>Nessuna puntata disponibile</strong><p>'+esc(empty)+'</p></div>';
 if(box.dataset.html!==html){box.dataset.html=html;box.innerHTML=html}
 /* Se il manifest ritira una puntata, si chiude anche quella eventualmente in riproduzione. */
 if(fpPlaying&&!eps.some(e=>e.kind==="native"&&e.id===fpPlaying.id&&e.url===fpPlaying.url)){fpStop();fpDeepOpened=""}
 const h=location.hash.slice(1),wanted=fpDeepId(h);
 if(!wanted){fpDeepOpened="";return}
 if(eps.some(e=>e.kind==="native"&&e.id===wanted)&&fpDeepOpened!==h){
  fpDeepOpened=h;setTimeout(()=>{if(location.hash.slice(1)===h)fpOpenNative(wanted)},0)
 }
}
function fpRefresh(){fpDirectories();const f=fpGet(location.hash.slice(1));if(f)fpRenderPage(f)}
(()=>{const sec=document.getElementById("jhformat");if(!sec)return;
 const v=document.getElementById("fpvideo");v.addEventListener("timeupdate",()=>{if(v.currentTime>5&&Math.floor(v.currentTime)%5===0)fpSaveNative()});v.addEventListener("pause",fpSaveNative);v.addEventListener("ended",fpSaveNative);v.addEventListener("error",()=>{if(fpPlaying)document.getElementById("fp-error").hidden=false});
 sec.addEventListener("click",ev=>{
  const f=fpGet(location.hash.slice(1));if(!f)return;
  const native=ev.target.closest("[data-fpnative]");if(native){const h=fpHref(f)+"/"+native.dataset.fpnative;if(location.hash===h)fpOpenNative(native.dataset.fpnative);else location.hash=h;return}
  const watch=ev.target.closest("[data-fpwatch]");if(watch){const ep=fpEpisodes(f).find(e=>e.kind==="catalog"&&e.vid===watch.dataset.fpwatch);if(ep){fpStop();odOpen(ep.vid)}return}
  if(ev.target.closest("#fp-promo")&&f.kind==="library"){fpStop();odOpenPromo(f.original);return}
  if(ev.target.closest("#fp-share")){
   const url=new URL(fpHref(f),location.href).href;
   if(navigator.share)navigator.share({title:f.name+" · JH Originals",url}).catch(()=>{});
   else if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>toast("Link copiato")).catch(()=>{});
   return
  }
  if(ev.target.closest("#fp-follow")&&f.kind==="library"){const k=f.original.key,L=ogW(),on=!L.includes(k);ogWSave(on?L.concat(k):L.filter(x=>x!==k));fpFollowPaint(f);toast(on?"Ti avvisiamo quando esce la prima puntata":"Avviso tolto")}
 });
 addEventListener("hashchange",()=>{if(!fpGet(location.hash.slice(1))){fpDeepOpened="";fpStop()}else if(!fpDeepId(location.hash.slice(1))){fpDeepOpened="";fpStop()}});
 document.addEventListener("jh-talk-update",fpRefresh);document.addEventListener("jh-quiz-update",fpRefresh);
 setTimeout(()=>{fpRefresh();fpLoad().catch(()=>{})},0);
 setInterval(()=>{fpRefresh();fpLoad().catch(()=>{})},60000);
})();
