/* ===== Home v3: saluto, "Quanto tempo hai?", Stasera, La mia lista, Scelti per te ===== */
const myList=()=>{try{return JSON.parse(localStorage.getItem("jh_mylist")||"[]")}catch(e){return[]}};
/* Unica funzione per «La mia lista» / preferiti di titoli: salva, dà un solo avviso e aggiorna tutti i pulsanti aperti. */
function myToggle(vid){if(!vid)return false;const L=myList();const i=L.indexOf(vid);if(i>=0)L.splice(i,1);else L.unshift(vid);mySave(L);
 try{toast(i>=0?"Tolto da «La mia lista»":"Aggiunto a «La mia lista»")}catch(e){}return i<0}
/* Salva la lista e aggiorna tutti i punti che la mostrano (Home, slider, pagina video, On Demand). */
function mySave(L){try{localStorage.setItem("jh_mylist",JSON.stringify(L.slice(0,60)))}catch(e){}rowsSig="";renderRows();hxSync();try{wpFavPaint()}catch(e){}try{deckSync()}catch(e){}}
function forYou(p){const seen=Object.keys(p);if(!seen.length||!LIB)return null;const cnt={},gen={};
 seen.forEach(v=>{const it=LIB.find(x=>x.vid===v);if(!it)return;const c=odCatOf(it);cnt[c]=(cnt[c]||0)+1;if(it.gen)gen[it.gen]=(gen[it.gen]||0)+1});
 const top=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];if(!top)return null;const tg=Object.keys(gen).sort((a,b)=>gen[b]-gen[a])[0];
 const mine=new Set(seen.concat(myList()));const L=LIB.filter(it=>!mine.has(it.vid)&&it.vid&&odCatOf(it)!=="natale"&&(odCatOf(it)===top||(tg&&it.gen===tg)))
  .sort((a,b)=>((tg&&b.gen===tg)?1:0)-((tg&&a.gen===tg)?1:0)).slice(0,16);
 if(L.length<3)return null;return{L,why:"Perché guardi spesso "+(tg||odLabel(top))}}
const DAYS=["Domenica","Lunedì","Martedì","Mercoledì","Giovedì","Venerdì","Sabato"],MESI=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
let hxCur=null;
function tonight(ch){ch=ch||CH;try{const n=new Date(),m=n.getHours()*60+n.getMinutes();
 const pick=(L,from)=>L.find(q=>q[3]&&!q[7]&&q[5]>=1200&&q[5]<1380&&q[6]>=3000&&q[5]+q[6]/60>from);
 let q=pick(buildToday(null,ch),m),day=0;if(!q){const t=new Date();t.setDate(t.getDate()+1);q=pick(buildToday(t,ch),-1);day=1}
 if(!q)return null;const d=new Date();d.setDate(d.getDate()+day);d.setHours(0,0,0,0);const at=d.getTime()+q[5]*60000;
 const it=(LIB||[]).find(x=>x.vid===q[3])||{vid:q[3],title:q[1],sub:q[2],dur:q[6]};
 const th=ch==="jhtv"?(d.getDay()===0?"Il film della domenica":(THEMES[d.getDay()]||[""])[0]):ch==="animazione"?"Prima serata d'animazione":ch==="avventura"?"Prima serata d'avventura":"Prima serata d'azione";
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
/* Slider "In evidenza" */
let HXS=[],hxSig="",hxIdx=0,hxTimer=null,hxPause=0;const hxRM=matchMedia("(prefers-reduced-motion: reduce)");
function hxSlides(){const S=[];const xmas=isXmasDay(new Date());
 const T=tonight();if(T){const st=hhmm(((T.q[5]%1440)+1440)%1440);hxCur=T;
  S.push({k:T.live?"● In onda ora · "+T.th:(T.day?"Domani sera":"Stasera")+" alle "+st+" · "+T.th,live:T.live,vid:T.it.vid,t:T.it.title||T.q[1],sub:T.it.sub||T.q[2],meta:[T.it.gen,odFmt(T.q[6]),T.it.tipo==="adulti"?"VM14":""],go:T.live?"live":"od",rem:!T.live,at:T.at})}
 const O=tonight(CH2);if(O)S.push({k:(O.live?"● Ora su ":(O.day?"Domani sera su ":"Stasera su "))+CHS[CH2].name+(O.live?"":" · alle "+hhmm(((O.q[5]%1440)+1440)%1440)),ch:1,vid:O.it.vid,t:O.it.title||O.q[1],sub:O.it.sub||O.q[2],meta:[O.it.gen,odFmt(O.q[6])],go:"ch"});
 const used=new Set(S.map(x=>x.vid));const ok=it=>it.vid&&it.on!==false&&!used.has(it.vid)&&(xmas||odCatOf(it)!=="natale");
 let F=LIB.filter(it=>ok(it)&&it.ev).slice().reverse();
 if(F.length<3){const auto=LIB.slice().reverse().filter(it=>ok(it)&&!it.ev&&it.tipo!=="adulti"&&it.dur>=1500);
  const pickCat=c=>auto.find(it=>odCatOf(it)===c&&!F.includes(it));
  ["originals",xmas?"natale":"","film","documentari e report","ragazzi e giovani","nerd"].forEach(c=>{if(c&&F.length<5){const x=pickCat(c);if(x)F.push(x)}})}
 F.slice(0,5).forEach(it=>{const c=odCatOf(it);S.push({k:it.ev?"In evidenza · "+odLabel(c):(c==="natale"?"🎄 Speciale Natale":c==="originals"?"JH Originals":"Novità · "+odLabel(c)),vid:it.vid,t:it.title,sub:it.sub,meta:[it.gen,odFmt(it.dur)],go:"od"})});
 return S}
function hxSlideHTML(x,i){return`<article class="hxsl${x.live?" live":""}" role="group" aria-roledescription="slide" aria-label="${i+1} di ${HXS.length}" data-i="${i}"><img class="hxbg" alt="" ${i?'loading="lazy"':'fetchpriority="high"'} src="https://i.ytimg.com/vi/${esc(x.vid)}/maxresdefault.jpg" onload="if(this.naturalWidth<200)this.src=this.src.replace('maxresdefault','hqdefault')" onerror="this.onerror=null;this.src=this.src.replace('maxresdefault','hqdefault')">
 <div class="hxin"><span class="hxk">${esc(x.k)}</span><h3>${esc(String(x.t||"").replace(/^🎄\s*/,""))}</h3><p>${esc(x.sub||"")}</p><div class="hxmeta">${x.meta.filter(Boolean).map(m=>`<span>${esc(m)}</span>`).join("")}</div>
 <div class="hxbtns"><button type="button" class="cta" data-hgo="${i}">${x.go==="live"?"▶&nbsp; Guarda in diretta":x.go==="ch"?"📺&nbsp; Vai a "+esc(CHS[CH2].name):"▶&nbsp; Guarda subito"}</button>${x.rem?`<button type="button" class="ghost" data-hrem="${i}" aria-pressed="false">🔔 Ricordamelo</button>`:""}${x.go!=="ch"?`<button type="button" class="ghost" data-hadd="${i}" aria-pressed="false">＋ La mia lista</button>`:""}</div></div></article>`}
function hxSync(){document.querySelectorAll("[data-hadd]").forEach(b=>{const x=HXS[b.dataset.hadd];if(!x)return;const on=myList().includes(x.vid);b.setAttribute("aria-pressed",on);b.textContent=on?"✓ Nella tua lista":"＋ La mia lista"});
 document.querySelectorAll("[data-hrem]").forEach(b=>{const x=HXS[b.dataset.hrem];if(!x)return;const on=remHas(x.vid,x.at);b.setAttribute("aria-pressed",on);b.textContent=on?"🔔 Ti avviso io":"🔔 Ricordamelo"});
 const o=document.getElementById("odadd");if(o&&odCur){const x=myList().includes(odCur.vid);o.setAttribute("aria-pressed",x);o.textContent=x?"✓ Nella lista":"＋ La mia lista"}}
function renderHx(){const n=new Date(),h=n.getHours();
 document.getElementById("hxhi").textContent=(h<6?"Buonanotte":h<13?"Buongiorno":h<18?"Buon pomeriggio":"Buonasera")+" 👋";
 document.getElementById("hxday").textContent=DAYS[n.getDay()]+" "+n.getDate()+" "+MESI[n.getMonth()]+" · "+(CHS[CH]||{name:"JH TV"}).name;
 if(!LIB||!LIB.length)return;const S=hxSlides();const box=document.getElementById("hxs");if(!S.length){box.hidden=true;return}
 const sig=JSON.stringify(S.map(x=>[x.vid,x.k]));if(sig===hxSig){hxSync();return}hxSig=sig;HXS=S;box.hidden=false;
 const tr=document.getElementById("hxtrack");const keep=Math.min(hxIdx,S.length-1);tr.innerHTML=S.map(hxSlideHTML).join("");
 document.getElementById("hxdots").innerHTML=S.map((x,i)=>`<button type="button" role="tab" data-hdot="${i}" aria-label="Vai alla scheda ${i+1}: ${esc(String(x.t||"").replace(/^🎄\s*/,""))}"><i></i></button>`).join("");
 hxGo(keep,true);hxSync();hxAuto()}
function hxGo(i,instant){const tr=document.getElementById("hxtrack");if(!HXS.length)return;hxIdx=(i+HXS.length)%HXS.length;
 tr.scrollTo({left:hxIdx*tr.clientWidth,behavior:instant||hxRM.matches?"auto":"smooth"});hxMark()}
function hxMark(){document.querySelectorAll("[data-hdot]").forEach((d,k)=>{const on=k===hxIdx;d.classList.toggle("on",on);d.setAttribute("aria-selected",on)});
 document.querySelectorAll("#hxtrack .hxsl").forEach((s,k)=>{s.inert=k!==hxIdx;s.setAttribute("aria-hidden",k!==hxIdx)});
 const bx=document.getElementById("hxs");bx.classList.remove("tick");void bx.offsetWidth;bx.classList.add("tick")}
const HXDUR=7000;
function hxAuto(){clearInterval(hxTimer);if(hxRM.matches||HXS.length<2){document.getElementById("hxs").classList.add("still");return}
 hxTimer=setInterval(()=>{const bx=document.getElementById("hxs");if(document.hidden||bx.matches(":hover")||bx.contains(document.activeElement)||Date.now()-hxPause<12000||curPage!=="top")return;hxGo(hxIdx+1)},HXDUR)}
(function(){const tr=document.getElementById("hxtrack"),bx=document.getElementById("hxs");let st=null;
 tr.addEventListener("scroll",()=>{clearTimeout(st);st=setTimeout(()=>{const k=Math.round(tr.scrollLeft/Math.max(1,tr.clientWidth));if(k!==hxIdx){hxIdx=k;hxMark()}},90)},{passive:true});
 ["pointerdown","touchstart","wheel"].forEach(ev=>tr.addEventListener(ev,()=>{hxPause=Date.now()},{passive:true}));
 addEventListener("resize",()=>hxGo(hxIdx,true));
 bx.addEventListener("keydown",e=>{if(e.key==="ArrowRight"){hxPause=Date.now();hxGo(hxIdx+1);e.preventDefault()}else if(e.key==="ArrowLeft"){hxPause=Date.now();hxGo(hxIdx-1);e.preventDefault()}});
 bx.addEventListener("click",e=>{const d=e.target.closest("[data-hdot]");if(d){hxPause=Date.now();hxGo(+d.dataset.hdot);return}
  const a=e.target.closest("[data-hnav]");if(a){hxPause=Date.now();hxGo(hxIdx+ +a.dataset.hnav);return}
  const g=e.target.closest("[data-hgo]");if(g){const x=HXS[g.dataset.hgo];if(!x)return;if(x.go==="live"){toLive();if(!playing&&typeof start==="function")start()}else if(x.go==="ch")location.href=CHS[CH2].url;else odOpen(x.vid);return}
  const ad=e.target.closest("[data-hadd]");if(ad){const x=HXS[ad.dataset.hadd];if(x)myToggle(x.vid);return}
  const r=e.target.closest("[data-hrem]");if(r){const x=HXS[r.dataset.hrem];if(!x)return;remToggle({vid:x.vid,at:x.at,t:x.t,ch:CH});hxSync()}})})();
function remCheck(){const L=remList();if(!L.length)return;let ch=false;const now=Date.now();
 const K=L.filter(r=>r.at-now>-30*60000);if(K.length!==L.length)ch=true;
 K.forEach(rm=>{const d=rm.at-now;if(d>5*60000||rm.done)return;rm.done=1;ch=true;
  const other=rm.ch&&rm.ch!==CH;const msg=(d>0?"Tra "+Math.max(1,Math.round(d/60000))+" min":"Sta iniziando")+(other?" su "+CHS[rm.ch].name:"")+": "+String(rm.t).replace(/^🎄\s*/,"");
  try{if("Notification"in window&&Notification.permission==="granted"&&document.hidden)new Notification("JH TV",{body:msg,icon:"logo-bug.png"})}catch(e){}
  const b=document.createElement("div");b.className="hxalert";b.setAttribute("role","alert");b.innerHTML=`<span>🔔 ${esc(msg)}</span><button type="button">${other?"Vai al canale":"Guarda in diretta"}</button><button type="button" aria-label="Chiudi">✕</button>`;
  document.body.appendChild(b);const bs=b.querySelectorAll("button");bs[0].onclick=()=>{b.remove();if(other){zap(rm.ch);return}toLive();if(!playing&&typeof start==="function")start()};bs[1].onclick=()=>b.remove();setTimeout(()=>b.remove(),120000)});
 if(ch)remSave(K)}
setInterval(remCheck,20000);setTimeout(remCheck,3000);
setInterval(renderHx,30000);setTimeout(renderHx,1300);setTimeout(renderHx,3500);
/* Quanto tempo hai? */
const TM={s:["15 minuti",0,1200],m:["30 minuti",1200,2700],l:["un'ora",2700,4500],f:["un film",4500,1e6]};let tmSel="";
function renderPick(){const box=document.getElementById("hxpick");document.querySelectorAll("[data-tm]").forEach(b=>{const on=b.dataset.tm===tmSel;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});
 if(!tmSel||!LIB){box.innerHTML="";return}const [lab,a,b]=TM[tmSel];const p=odProg();const xmas=isXmasDay(new Date());const day=new Date().toDateString();
 const hash=v=>{let h=0;for(const c of v+day)h=(h*31+c.charCodeAt(0))|0;return h};
 const L=LIB.filter(it=>it.vid&&it.dur>a&&it.dur<=b&&(xmas||odCatOf(it)!=="natale")&&!(it.tipo==="adulti"&&new Date().getHours()>=6&&new Date().getHours()<22)).sort((x,y)=>(p[x.vid]?1:0)-(p[y.vid]?1:0)||hash(x.vid)-hash(y.vid)).slice(0,16);
 box.innerHTML=L.length?railHTML("pick","Perfetti per "+lab,L.length+" programmi della durata giusta · scelti per oggi",L.map(it=>odCard(it,p)),null):`<p class="hxnone">Nessun programma di questa durata per ora.</p>`;
 box.querySelectorAll(".rtrack").forEach(railArrows)}
document.querySelector(".hxtime").addEventListener("click",e=>{const b=e.target.closest("[data-tm]");if(!b)return;tmSel=tmSel===b.dataset.tm?"":b.dataset.tm;renderPick();if(tmSel)document.getElementById("hxpick").scrollIntoView({behavior:"smooth",block:"nearest"})});
document.getElementById("hxpick").addEventListener("click",e=>{const a=e.target.closest("[data-sc]");if(a){const t=a.parentElement.querySelector(".rtrack");t.scrollBy({left:a.dataset.sc*t.clientWidth*.85,behavior:"smooth"});return}const b=e.target.closest("[data-od]");if(b)odOpen(b.dataset.od)});
/* Barra "Vai a" */
function hdrH(){const h=document.querySelector('header#top');if(h)document.documentElement.style.setProperty('--hdrh',h.offsetHeight+'px')}addEventListener('resize',hdrH);setTimeout(hdrH,500);
function hxJump(){hdrH();const n=document.getElementById("hxjump");const R=[...document.querySelectorAll("#rows .rail")];
 n.innerHTML=R.map(r=>`<button type="button" data-jump="${r.dataset.rail}">${esc(r.querySelector("h3").textContent)}</button>`).join("")}
document.getElementById("hxjump").addEventListener("click",e=>{const b=e.target.closest("[data-jump]");if(!b)return;const r=document.querySelector(`#rows .rail[data-rail="${b.dataset.jump}"]`);if(!r)return;
 const hh=(document.querySelector('header#top')||{}).offsetHeight||64;const y=r.getBoundingClientRect().top+scrollY-hh-62;scrollTo({top:y,behavior:"smooth"});b.parentElement.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));try{b.scrollIntoView({inline:"center",block:"nearest",behavior:"smooth"})}catch(e){}});
document.getElementById("odadd").addEventListener("click",()=>{if(odCur)myToggle(odCur.vid)});
function railArrows(t){const w=t.parentElement;const f=()=>{w.classList.toggle("atstart",t.scrollLeft<8);w.classList.toggle("atend",t.scrollLeft+t.clientWidth>=t.scrollWidth-8)};t.addEventListener("scroll",f,{passive:true});f()}
document.getElementById("rows").addEventListener("click",e=>{
 const a=e.target.closest("[data-sc]");if(a){const t=a.parentElement.querySelector(".rtrack");t.scrollBy({left:a.dataset.sc*t.clientWidth*.85,behavior:"smooth"});return}
 const m=e.target.closest("[data-cat]");if(m){odCat=m.dataset.cat;renderOD();location.hash="#ondemand";return}
 const g=e.target.closest("[data-golive]");if(g){toLive();if(!playing&&typeof start==="function")start();return}
 const b=e.target.closest("[data-od]");if(b)odOpen(b.dataset.od)});
setInterval(renderRows,4000);setTimeout(renderRows,1200);
try{const links=[...document.querySelectorAll("header#top .menu > a")];const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){const id=e.target.id==="home"?"top":e.target.id;links.forEach(a=>a.classList.toggle("cur",a.getAttribute("href")==="#"+id))}})},{rootMargin:"-45% 0px -50% 0px"});
 }catch(e){}

function watchdog(key,plist){
 setTimeout(()=>{if(mode!=="prog"||curKey!==key||isPlaying())return;
  if(!muted){setMute(true);const b=tv.querySelector(".snd");if(!b)tv.insertAdjacentHTML("beforeend",sndBtn())}
  try{player.mute();player.playVideo()}catch(e){}
  setTimeout(()=>{if(mode!=="prog"||curKey!==key||isPlaying())return;
   if(plist){try{player.nextVideo()}catch(e){}setTimeout(()=>{if(mode==="prog"&&curKey===key&&!isPlaying())stuck(plist)},5000)}else stuck("")},5000)},5000)}
function fallbackList(key){if(mode!=="prog"||curKey!==key)return;try{player.loadPlaylist({list:JH_LIST,listType:"playlist",index:plSlot()%JH_COUNT})}catch(e){}}
let stuckN=0,stuckKey="",stuckT=null;
function stuck(plist){if(mode!=="prog")return;const s=slot();if(isXmasSpecial(new Date(),CH)){xmasSlate(s);return}const url=plist?"https://www.youtube.com/playlist?list="+encodeURIComponent(plist):(s.p[3]?"https://www.youtube.com/watch?v="+encodeURIComponent(s.p[3]):"https://www.youtube.com/playlist?list="+JH_LIST);
 if(stuckKey!==s.key){stuckKey=s.key;stuckN=0}stuckN++;killPlayer();mode="filler";curKey=s.key;tv.classList.remove("yt","hasbrk");
 tv.innerHTML=intHTML({err:1,url,title:s.p[1],auto:stuckN<=3})+`${mini}${sndBtn()}`;drawBrk();updNow();intTick();
 clearTimeout(stuckT);if(stuckN<=3)stuckT=setTimeout(()=>{if(mode==="filler"&&slot().key===stuckKey)svcShow("ripresa",()=>{mode="prog";prog()})},60000)}
let uiT=null;function showUI(){tv.classList.add("ui");clearTimeout(uiT);if(A11Y.simple)return;uiT=setTimeout(()=>{if(mode==="prog"&&isPlaying())tv.classList.remove("ui")},3200)}
const isPlaying=()=>{try{const st=player&&player.getPlayerState&&player.getPlayerState();return st===1||st===3}catch(e){return false}};
function syncPP(){const b=tv.querySelector("[data-pp]");if(!b)return;const p=isPlaying();tv.classList.toggle("pp-paused",!p);b.textContent=p?"❚❚":"▶";b.setAttribute("aria-label",p?"Pausa":"Riprendi");if(!p)tv.classList.add("ui");else showUI();liveCheck()}
function liveCheck(){const lb=tv.querySelector("[data-live]");if(!lb||!player||!player.getCurrentTime)return;const s=slot();let behind=false;
 try{if(s.p[3]&&!s.p[7]&&s.key===curKey)behind=Math.abs(player.getCurrentTime()-s.off)>12;if(player.getPlayerState()===2)behind=true}catch(e){}
 lb.classList.toggle("behind",behind);lb.innerHTML=behind?'↻ <span class="lbx">TORNA </span>LIVE':"● LIVE"}
setInterval(()=>{if(mode==="prog")liveCheck()},5000);
function goLive(){if(!player)return;const s=slot();try{if(s.p[3]&&s.p[7]){const d=player.getDuration();if(d)player.seekTo(d,true)}else if(s.p[3]&&s.key===curKey)player.seekTo(s.off,true);player.playVideo()}catch(e){}setTimeout(liveCheck,800)}
tv.addEventListener("pointermove",()=>{if(mode==="prog")showUI()});
tv.addEventListener("input",e=>{if(e.target.matches("[data-vol]")){const v=+e.target.value;e.target.style.setProperty("--v",v+"%");if(v>0){VOL=v;try{localStorage.setItem("jh_vol",String(v))}catch(err){}}}if(e.target.matches("[data-vol]")&&player){const v=+e.target.value;try{player.setVolume(v);if(v>0&&muted)setMute(false);if(v===0)setMute(true)}catch(err){}}});
function xmasSlate(s){killPlayer();mode="filler";curKey=s.key;tv.classList.remove("yt","hasbrk");
 tv.innerHTML=`<div class="idn" role="status"><div class="idtop"><img src="${BUG}" alt="JH TV"><span class="idlab">25 E 26 DICEMBRE</span></div><div class="idsweep" aria-hidden="true"></div><div class="idmain"><div class="idtxt"><h2>Buon Natale da JH TV</h2><p>Intervallo natalizio</p></div></div></div>${mini}`;
 now.textContent="🎄 Natale su JH TV";updNow()}
function filler(){if(mode!=="prog")return;if(isXmasSpecial(new Date(),CH)){xmasSlate(slot());return}killPlayer();mode="filler";tv.classList.remove("yt");const s=slot();curKey=s.key;
 const longGap=(()=>{try{return tpNext().left>600}catch(e){return false}})();tv.innerHTML=(longGap?intHTML():traPocoHTML())+`${mini}${sndBtn()}`;drawBrk();updNow();if(longGap)intTick();else tpTick();
 now.textContent="A seguire alle "+tpNext().at+" · "+tpNext().p[1]}
