/* ===== Home v3: saluto, "Quanto tempo hai?", Stasera, La mia lista, Scelti per te ===== */
const myList=()=>{try{return JSON.parse(localStorage.getItem("jh_mylist")||"[]")}catch(e){return[]}};
/* Unica funzione per «La mia lista» / preferiti di titoli: salva, dà un solo avviso e aggiorna tutti i pulsanti aperti. */
function myToggle(vid){if(!vid)return false;const L=myList();const i=L.indexOf(vid);if(i>=0)L.splice(i,1);else L.unshift(vid);mySave(L);
 try{toast(i>=0?"Tolto da «La mia lista»":"Aggiunto a «La mia lista»")}catch(e){}return i<0}
/* Salva la lista e aggiorna tutti i punti che la mostrano (Home, slider, pagina video, On Demand). */
function mySave(L){try{localStorage.setItem("jh_mylist",JSON.stringify(L.slice(0,60)))}catch(e){}hxSync();try{wpFavPaint()}catch(e){}try{deckSync()}catch(e){}}
const DAYS=["Domenica","Lunedì","Martedì","Mercoledì","Giovedì","Venerdì","Sabato"],MESI=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
function tonight(ch){ch=ch||CH;try{const n=new Date(),m=n.getHours()*60+n.getMinutes();
 const pick=(L,from)=>tgPrima(L,q=>{if(!q[3]||q[7]||q[5]<1200||q[5]>=1380)return false;const f=tgFilm(L,q);return f.sec>=3000&&f.end>from});
 let q=pick(buildToday(null,ch),m),day=0;if(!q){const t=new Date();t.setDate(t.getDate()+1);q=pick(buildToday(t,ch),-1);day=1}
 if(!q)return null;const d=new Date();d.setDate(d.getDate()+day);d.setHours(0,0,0,0);const at=d.getTime()+q[5]*60000;
 const it=(LIB||[]).find(x=>x.vid===q[3])||{vid:q[3],title:q[1],sub:q[2],dur:q[6]};
 const th=ch==="jhtv"?(specialName(d,ch)||(d.getDay()===0?"Il film della domenica":(THEMES[d.getDay()]||[""])[0])):ch==="crime"?"Prima serata crime":ch==="animazione"?"Prima serata d'animazione":ch==="commedia"?"Prima serata da ridere":ch==="avventura"?"Prima serata d'avventura":"Prima serata d'azione";
 return{q,it,day,at,live:!day&&q[5]<=m,th}}catch(e){return null}}
function remList(){let L=[];try{L=JSON.parse(localStorage.getItem("jh_rems")||"[]")}catch(e){}try{const o=JSON.parse(localStorage.getItem("jh_rem")||"null");if(o){L.push(o);localStorage.removeItem("jh_rem")}}catch(e){}return L}
const remSave=L=>{L=L.slice(-40);try{const keep=new Set(L.map(r=>r.pid));remList().forEach(r=>{if(r.pid&&!keep.has(r.pid)&&window.jhPushDel)window.jhPushDel(r.pid)})}catch(e){}try{localStorage.setItem("jh_rems",JSON.stringify(L))}catch(e){}};
// notifica anche a sito chiuso (js/jhtv-push.js): il documento salvato si ricorda nel promemoria (pid) per poterlo togliere
const remPush=o=>{if(!window.jhPushAdd||Notification.permission==="denied")return false;window.jhPushAdd(o).then(id=>{if(!id)return;const L=remList(),r=L.find(x=>x.vid===o.vid&&x.at===o.at);if(r){r.pid=id;remSave(L)}else window.jhPushDel(id)});return true};
const remHas=(vid,at)=>remList().some(r=>r.vid===vid&&r.at===at);
function remToggle(o){const L=remList();const i=L.findIndex(r=>r.vid===o.vid&&r.at===o.at);if(i>=0){L.splice(i,1);remSave(L);toast("Promemoria tolto");return false}
 L.push(o);remSave(L);if(remPush(o)){toast("Promemoria attivo: ti mandiamo una notifica 5 minuti prima, anche a sito chiuso.");return true}
 try{if("Notification"in window&&Notification.permission==="default")Notification.requestPermission()}catch(e){}toast("Promemoria attivo: ti avviso 5 minuti prima solo se JH TV è aperta nel browser. Con il sito chiuso non ricevi avvisi.");return true}
const remGet=()=>null;
/* aggiorna il pulsante «La mia lista» della scheda On Demand */
function hxSync(){const o=document.getElementById("odadd");if(o&&odCur){const x=myList().includes(odCur.vid);o.setAttribute("aria-pressed",x);o.textContent=x?"✓ Nella lista":"＋ La mia lista"}}
function remCheck(){const L=remList();if(!L.length)return;let ch=false;const now=Date.now();
 const K=L.filter(r=>r.at-now>-48*36e5);if(K.length!==L.length)ch=true;
 K.forEach(rm=>{const d=rm.at-now;if(d>5*60000||d<-30*60000||rm.done)return;rm.done=1;ch=true;
  const other=rm.ch&&rm.ch!==CH;const msg=(d>0?"Tra "+Math.max(1,Math.round(d/60000))+" min":"Sta iniziando")+(other?" su "+CHS[rm.ch].name:"")+": "+String(rm.t).replace(/^🎄\s*/,"");
  if(!rm.pid&&avvOn()&&document.hidden)notif("JH TV",{body:msg,icon:"icon.png",tag:"jh-rem",data:{url:"./?ch="+(rm.ch||"jhtv")+"#top"}});
  const b=document.createElement("div");b.className="hxalert";b.setAttribute("role","alert");b.innerHTML=`<span>🔔 ${esc(msg)}</span><button type="button">${other?"Vai al canale":"Guarda in diretta"}</button><button type="button" aria-label="Chiudi">✕</button>`;
  document.body.appendChild(b);const bs=b.querySelectorAll("button");bs[0].onclick=()=>{b.remove();if(other){zap(rm.ch);return}toLive();if(!playing&&typeof start==="function")start()};bs[1].onclick=()=>b.remove();setTimeout(()=>b.remove(),120000)});
 if(ch)remSave(K)}
setInterval(remCheck,20000);setTimeout(remCheck,3000);
function hdrH(){const h=document.querySelector('header#top');if(h)document.documentElement.style.setProperty('--hdrh',h.offsetHeight+'px')}addEventListener('resize',hdrH);setTimeout(hdrH,500);
document.getElementById("odadd").addEventListener("click",()=>{if(odCur)myToggle(odCur.vid)});
try{const links=[...document.querySelectorAll("header#top .menu > a")];const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){const id=e.target.id==="home"?"top":e.target.id;links.forEach(a=>a.classList.toggle("cur",a.getAttribute("href")==="#"+id))}})},{rootMargin:"-45% 0px -50% 0px"});
 }catch(e){}

function watchdog(key,plist,epoch=playerEpoch){
 const active=()=>playing&&mode==="prog"&&curKey===key&&playerEpoch===epoch;
 setTimeout(()=>{if(!active()||isPlaying())return;
  if(!muted){setMute(true);const b=tv.querySelector(".snd");if(!b)tv.insertAdjacentHTML("beforeend",sndBtn())}
  try{player.mute();player.playVideo()}catch(e){}
  setTimeout(()=>{if(!active()||isPlaying())return;
   if(plist){try{player.nextVideo()}catch(e){}setTimeout(()=>{if(active()&&!isPlaying())stuck(plist)},5000)}else stuck("")},5000)},5000)}
/* Una playlist può lasciare l'iframe vuoto senza invocare onReady:
   non aspettare indefinitamente. Il fallback esistente mostra il problema
   e mantiene il limite dei tentativi, senza alterare la scaletta. */
function watchdogPlaylistReady(key,plist,epoch,ready){
 if(!plist)return;
 setTimeout(()=>{if(!playing||mode!=="prog"||curKey!==key||slot().key!==key||playerEpoch!==epoch||ready()||isPlaying())return;stuck(plist)},12000);
}
function fallbackList(key){if(mode!=="prog"||curKey!==key)return;try{player.loadPlaylist({list:JH_LIST,listType:"playlist",index:plSlot()%JH_COUNT})}catch(e){}}
let stuckN=0,stuckKey="",stuckT=null;
const actualSpecialSlate=s=>isEditorialSpecial(new Date(),CH)&&(s.gap||[XMAS_SLATE,FAITH_SLATE,HOLIDAY_SLATE].includes(s.p[4]));
function stuck(plist,permanent=false){if(!playing||mode!=="prog")return;const s=slot();if(s.key!==curKey){transition();return}if(actualSpecialSlate(s)){xmasSlate(s);return}const url=plist?"https://www.youtube.com/playlist?list="+encodeURIComponent(plist):(s.p[3]?"https://www.youtube.com/watch?v="+encodeURIComponent(s.p[3]):"https://www.youtube.com/playlist?list="+JH_LIST);
 if(stuckKey!==s.key){stuckKey=s.key;stuckN=0}stuckN++;killPlayer();mode="filler";curKey=s.key;tv.classList.remove("yt","hasbrk");
 const key=s.key,epoch=playerEpoch,auto=!permanent&&stuckN<=3;
 tv.innerHTML=intHTML({err:1,url,title:s.p[1],auto})+`${mini}${sndBtn()}`;drawBrk();updNow();intTick();
 clearTimeout(stuckT);if(auto)stuckT=setTimeout(()=>{if(!playing||mode!=="filler"||curKey!==key||slot().key!==key||playerEpoch!==epoch)return;
  const retryEpoch=playerEpoch+1;svcShow("ripresa",()=>{if(!playing||mode!=="intro"||slot().key!==key||playerEpoch!==retryEpoch)return;mode="prog";prog()})},60000)}
let uiT=null;function showUI(){tv.classList.add("ui");clearTimeout(uiT);if(A11Y.simple)return;uiT=setTimeout(()=>{if(mode==="prog"&&isPlaying())tv.classList.remove("ui")},3200)}
const isPlaying=()=>{try{const st=player&&player.getPlayerState&&player.getPlayerState();return st===1||st===3}catch(e){return false}};
function syncPP(){const b=tv.querySelector("[data-pp]");if(!b)return;const p=isPlaying();tv.classList.toggle("pp-paused",!p);b.textContent=p?"❚❚":"▶";b.setAttribute("aria-label",p?"Pausa":"Riprendi");if(!p)tv.classList.add("ui");else showUI();liveCheck()}
function liveCheck(){const lb=tv.querySelector("[data-live]");if(!lb||!player||!player.getCurrentTime)return;const s=slot();let behind=false;
 try{if(s.p[3]&&!s.p[7]&&s.key===curKey)behind=Math.abs(player.getCurrentTime()-s.mediaOff)>12;if(player.getPlayerState()===2)behind=true}catch(e){}
 lb.classList.toggle("behind",behind);lb.innerHTML=behind?'↻ <span class="lbx">TORNA </span>LIVE':"● LIVE"}
setInterval(()=>{if(mode==="prog")liveCheck()},5000);
function goLive(){if(!player)return;const s=slot();try{if(s.p[3]&&s.p[7]){const d=player.getDuration();if(d)player.seekTo(d,true)}else if(s.p[3]&&s.key===curKey)player.seekTo(s.mediaOff,true);player.playVideo()}catch(e){}setTimeout(liveCheck,800)}
tv.addEventListener("pointermove",()=>{if(mode==="prog")showUI()});
tv.addEventListener("input",e=>{if(e.target.matches("[data-vol]")){const v=+e.target.value;e.target.style.setProperty("--v",v+"%");if(v>0){VOL=v;try{localStorage.setItem("jh_vol",String(v))}catch(err){}}}if(e.target.matches("[data-vol]")&&player){const v=+e.target.value;try{player.setVolume(v);if(v>0&&muted)setMute(false);if(v===0)setMute(true)}catch(err){}}});
function crimeSlate(s){killPlayer();mode="filler";curKey=s.key;HOLD=null;tv.classList.remove("yt","hasbrk","crime-embed"); const opening=String(s.p[1]).includes("in avvio");
 tv.innerHTML=`<div class="idn crm" role="status"><div class="idtop"><img src="${BUG}" alt="JH TV"><span class="jhbch crm">CRIME</span><span class="idlab">${opening?"PROGRAMMAZIONE IN AVVIO":"INTERVALLO"}</span></div><div class="idsweep" aria-hidden="true"></div><div class="idmain"><div class="idtxt"><h2>JH Crime</h2><p>Inchieste, documentari e storie di giustizia.</p><p>${opening?"Nuovi titoli in preparazione. ":""}A seguire alle ${esc(s.nextAt)}.</p></div></div></div>${mini}${sndBtn()}`;
 now.textContent=opening?"JH Crime · Programmazione in avvio":"JH Crime · Intervallo";updNow()}
function xmasSlate(s){const d=new Date(),faith=isFaithSpecial(d,CH),holiday=holidaySpecial(d,CH),title=holiday?specialName(d,CH):faith?"Speciale Film cristiani":"Buon Natale da JH TV",dates=holiday==="famiglia"?"31 DICEMBRE E 1 GENNAIO":holiday==="magia"?"6 GENNAIO":faith?"24 E 27 DICEMBRE":"25 E 26 DICEMBRE";killPlayer();mode="filler";curKey=s.key;tv.classList.remove("yt","hasbrk");
 tv.innerHTML=`<div class="idn" role="status"><div class="idtop"><img src="${BUG}" alt="JH TV"><span class="idlab">${dates}</span></div><div class="idsweep" aria-hidden="true"></div><div class="idmain"><div class="idtxt"><h2>${title}</h2><p>${faith||holiday?"Intervallo":"Intervallo natalizio"}</p></div></div></div>${mini}`;
 now.textContent=holiday?title:faith?"Speciale Film cristiani":"🎄 Natale su JH TV";updNow()}
function filler(){if(mode!=="prog")return;const s=slot();if(actualSpecialSlate(s)){xmasSlate(s);return}killPlayer();mode="filler";tv.classList.remove("yt");curKey=s.key;
 const longGap=(()=>{try{return tpNext().left>600}catch(e){return false}})();tv.innerHTML=(longGap?intHTML():traPocoHTML())+`${mini}${sndBtn()}`;drawBrk();updNow();if(longGap)intTick();else tpTick();
 now.textContent="A seguire alle "+tpNext().at+" · "+tpNext().p[1]}
