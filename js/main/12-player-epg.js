/* ===== Identità grafica: "Tra poco", anticipazione del prossimo programma ===== */
function tpNext(){const s=slot();let i=PAL.indexOf(s.next);let p=s.next,st=s.gap?s.gapMin:0;let startM=null;
 const n=new Date(),m=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;
 if(isSpot(p)&&i>=0&&PAL[i+1]){p=PAL[i+1]}
 let t=p[5];if(t<m-1)t+=1440;startM=t;const after=[];if(i>=0){for(let k=PAL.indexOf(p)+1;k<PAL.length&&after.length<2;k++)if(!isSpot(PAL[k]))after.push(PAL[k])}
 return{p,startM,at:hhmm(((p[5]%1440)+1440)%1440),after,left:(startM-m)*60}}
function traPocoHTML(){const N=tpNext(),p=N.p,it=(LIB||[]).find(x=>x.vid===p[3])||{};const soon=N.left<=600;
 const t=String(p[1]||"").replace(/^(🎄|✝)\s*/,"").replace(/^Replica · /,"");const meta=[it.gen,p[6]?Math.round(p[6]/60)+" min":"",vmOf(p[3])?"VM 14":"",/^Replica · /.test(p[1])?"Replica":""].filter(Boolean);
 return`<div class="idn tp${chCls()}" role="status" aria-live="off" aria-label="${soon?"Tra poco":"A seguire"} alle ${N.at}: ${esc(t)}">
 ${p[3]?`<div class="idbg" style="background-image:url(https://i.ytimg.com/vi/${esc(p[3])}/hqdefault.jpg)"></div>`:""}<div class="idsweep"></div>
 <div class="idtop"><img src="${BUG}" alt="JH TV"><span class="idlab tpl"><i></i>${soon?"TRA POCO":"A SEGUIRE"}</span><span class="idth">alle ${esc(N.at)}</span></div>
 <div class="idmain">${p[3]?`<div class="idthumb"><img alt="" src="https://i.ytimg.com/vi/${esc(p[3])}/mqdefault.jpg" onerror="this.parentNode.remove()"></div>`:""}<div class="idtxt"><h2>${esc(t)}</h2>${p[2]?`<p>${esc(p[2])}</p>`:""}<div class="idmeta">${meta.map(m=>`<span${m==="VM 14"?' class="vm"':""}>${esc(m)}</span>`).join("")}</div></div></div>
 <div class="tpcd" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="bgc"/><circle cx="50" cy="50" r="44" class="fgc" pathLength="100"/></svg><b class="tpn">--:--</b><small>${soon?"all'inizio":"inizia tra"}</small></div>
 ${N.after.length?`<div class="tplater"><small>PIÙ TARDI</small>${N.after.map(q=>`<span><time>${hhmm(((q[5]%1440)+1440)%1440)}</time>${esc(String(q[1]).replace(/^(🎄|✝)\s*/,""))}</span>`).join("")}</div>`:""}</div>`}
let tpT=null;function tpTick(){clearInterval(tpT);const run=()=>{if(mode!=="filler"){clearInterval(tpT);return}const N=tpNext();const el=tv.querySelector(".tpn");if(!el)return;const L=Math.max(0,Math.round(N.left));
 el.textContent=L>=3600?Math.floor(L/3600)+"h "+String(Math.floor(L%3600/60)).padStart(2,"0"):String(Math.floor(L/60)).padStart(2,"0")+":"+String(L%60).padStart(2,"0");
 const c=tv.querySelector(".fgc");if(c){const tot=Math.max(60,Math.min(1800,(tv._tpTot=tv._tpTot&&tv._tpKey===N.at?tv._tpTot:(tv._tpKey=N.at,Math.max(L,60)))));c.style.strokeDashoffset=String(100-Math.min(100,(1-L/tot)*100))}
 const lab=tv.querySelector(".tpl");if(lab&&L<=600&&lab.lastChild.textContent!=="TRA POCO"){lab.lastChild.textContent="TRA POCO"}};run();tpT=setInterval(run,1000)}
let promoDone="",promoT=null;
function promoPlay(s,after){const asset=promoFor(s.p);killPlayer();clearTimeout(promoT);mode="promo";curKey=s.key;promoDone=s.key;tv.classList.remove("yt","hasbrk");
 tv.innerHTML=`<video class="intro promo" src="${asset.src}" playsinline autoplay preload="auto"${muted?" muted":""}></video><span class="promol" aria-hidden="true">${esc(CHS[CH].name)} · SPOT</span>${sndBtn()}`;updNow();
 const v=tv.querySelector("video");v.muted=muted;try{v.volume=(VOL||100)/100}catch(e){}const off=Math.max(0,s.off||0);
 let done=false;const go=()=>{if(done||!tv.contains(v))return;done=true;clearTimeout(promoT);if(!playing)return;if(after){mode="prog";after();return}
  /* se lo spot finisce qualche istante prima dell'orario, si aspetta l'inizio esatto del programma successivo */
  mode="promowait";const n=slot();const wait=isPromo(n.p)&&n.key===s.key&&!n.gap?Math.max(150,(asset.sec-n.off)*1000+150):0;promoT=setTimeout(()=>{if(mode!=="promowait")return;mode="prog";transition()},wait)};
 if(off>=asset.sec-.5){go();return}
 v.addEventListener("loadedmetadata",()=>{if(off>.5){try{v.currentTime=off}catch(e){}}},{once:true});
 v.addEventListener("ended",go);v.addEventListener("error",go);promoT=setTimeout(go,(asset.sec-off+4)*1000);
 v.play().catch(()=>{if(!v.muted){setMute(true);v.muted=true;v.play().catch(go)}else go()})}
/* lo spot dura pochi secondi: un controllo ogni secondo lo fa partire puntuale (senza interrompere il programma in corso) */
const xmasDayKey=d=>isEditorialSpecial(d,"jhtv")?dkey(d):"";
let xmasBoundary=xmasDayKey(new Date());
setInterval(()=>{const special=xmasDayKey(new Date());if(special!==xmasBoundary){xmasBoundary=special;if(CH==="jhtv")refreshPal()}
 if(!playing||(mode!=="prog"&&mode!=="filler"))return;const s=slot();if(!isPromo(s.p)||s.gap||s.key===curKey||promoDone===s.key)return;if(typeof holdOn==="function"&&holdOn()&&!String(s.p[4]||"").startsWith("clip:hourly-"))return;transition()},1000);
function transition(){const s=slot();if(CH==="crime"){brkPending=false;prog();return}if(String(s.p[4]||"").startsWith("clip:hourly-")){prog();return}if(editorialPause(s.p)||tgOffset(s.p)>0){prog();return}if(isEditorialSpecial(new Date(),CH)){brkPending=false;prog();return}
 if(!brkPending&&!s.gap&&!isSpot(s.p)){const sq=svcSeq();if(sq){svcChain(sq,transition);return}}
 if(brkPending){brkPending=false;if(BRK&&BRK.ty.video)chain([["breaking_news_apertura.mp4","Salta ›"]],()=>brkCard(prog));else brkCard(prog);return}
 if(isPromo(s.p)){promoPlay(s);return}
 if(s.gap){prog();return}
 /* lo spot previsto prima di questo programma è saltato (il video precedente è durato di più): va in onda adesso, prima della presentazione */
 {const pv=PAL[s.i-1];if(pv&&isPromo(pv)&&promoFor(pv)===PROMO&&promoDone!==pv.join("|")&&s.off<120&&!s.p[7]){promoPlay({key:pv.join("|"),p:pv,off:0},transition);return}}
 if(isSpot(s.p)){adBumper("open",prog);return}
 const idp=()=>ident(prog);
 if(isEvent(s.p)){const go2=()=>chain([["sigla_evento_speciale.mp4","Salta sigla ›"]],idp);if(evCdKey===s.key)go2();else evCount10(s.p,go2)}
 else if(isPrime(s.p))chain([["sigla_prima_serata.mp4","Salta sigla ›"]],idp);
 else{const pp=promoDue();const st=()=>clip("stacco_a_seguire.mp4",idp,"Salta ›");if(pp){promoAt=Date.now();psPromo(pp,st)}else if(todayDue()){tdAt=Date.now();todayPromo(st)}else if(weekDue()){wkAt=Date.now();weekPromo(st)}else{const tr=trailerDue(s.p);if(tr){trAt=Date.now();trPromo(tr,st)}else st()}}}
/* ===== Schermate di servizio televisivo: inizio e fine trasmissioni, buongiorno e buonanotte, interruzioni ===== */
const SVC={
 inizio:{c:"am",lab:"INIZIO TRASMISSIONI",ms:7000},
 buongiorno:{c:"am",lab:"BUONGIORNO",ms:11000},
 grazie:{c:"pm",lab:"GRAZIE PER AVERCI SEGUITO",ms:7000},
 buonanotte:{c:"pm",lab:"BUONANOTTE",ms:9000},
 fine:{c:"pm",lab:"FINE TRASMISSIONI",ms:7000},
 notturna:{c:"pm",lab:"PROGRAMMAZIONE NOTTURNA",ms:12000},
 torniamo:{c:"int",lab:"TORNIAMO TRA POCO",ms:0},
 restate:{c:"int",lab:"RESTATE CON NOI",ms:2600},
 ripresa:{c:"go",lab:"RIPRESA DELLE TRASMISSIONI",ms:3600}};
const svT=q=>String(q[1]||"").replace(/^(🎄|✝)\s*/,"").replace(/^Replica · /,"");
const svNext=(from,to,max)=>(PAL||[]).filter(q=>q&&q[1]&&!isSpot(q)&&q[5]>=from&&q[5]<to).slice(0,max);
let SVWX=null;function svWeather(){if(!window.JHWeather)return Promise.resolve(null);JHWeather.start();const p=JHWeather.group("sicilia").find(p=>p.id==="palermo"),v=JHWeather.state(p),d=v?.days?.find(x=>x.hours>=20&&x.date===new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()));return Promise.resolve(d?{label:v.label,mx:Math.round(d.max),mn:Math.round(d.min)}:null)}
function svcHTML(k,o){o=o||{};const S=SVC[k],n=CHS[CH].name,d=new Date(),nm=d.getHours()*60+d.getMinutes();const date=DAYS[d.getDay()]+" "+d.getDate()+" "+MESI[d.getMonth()];let h="",sub="",x="";
 const li=L=>`<ol class="svl">${L.map(q=>`<li><time>${hhmm(((q[5]%1440)+1440)%1440)}</time><span>${esc(svT(q))}</span></li>`).join("")}</ol>`;
 if(k==="inizio"){h="Inizio trasmissioni";sub=`${date} · la programmazione di oggi comincia ora`}
 else if(k==="buongiorno"){h=`Buongiorno da ${esc(n)}`;sub=date;let F=[];try{F=todayPlan().filter(f=>f.state!=="past"&&/Mattina|Pomeriggio|Prima serata/.test(f.name))}catch(e){}
  x=(o.wx?`<div class="svwx"><i aria-hidden="true">☀</i><b>Palermo</b><span>${esc(o.wx.label||"Previsione DWD")} · ${o.wx.mn}° / ${o.wx.mx}°</span></div>`:"")+(F.length?`<div class="svtoday"><small>OGGI IN ONDA</small>${F.map(f=>`<div><em>${esc(f.name)}</em><time>${hhmm(f.main[5])}</time><b>${esc(svT(f.main))}</b></div>`).join("")}</div>`:"")}
 else if(k==="grazie"){h="Grazie per averci seguito";sub=`La serata di ${esc(n)} finisce qui`}
 else if(k==="buonanotte"){h=`Buonanotte da ${esc(n)}`;const m=svNext(420,600,1)[0];sub=m?`Alle ${hhmm(m[5])} la nuova giornata comincia con «${esc(svT(m))}»`:"Ci rivediamo domattina alle 07:00"}
 else if(k==="fine"){h="Fine trasmissioni";sub="Termina la programmazione della giornata. La notte continua con le repliche"}
 else if(k==="notturna"){h="Programmazione notturna";sub=`Fino alle 07:00 su ${esc(n)}`;const L=svNext(nm,420,6);x=L.length?li(L):""}
 else if(k==="torniamo"){h="Torniamo tra poco";sub=o.off?"Manca la connessione: la trasmissione riprende da sola appena torna la rete":"Stiamo ripristinando il segnale";x='<div class="svdots" aria-hidden="true"><i></i><i></i><i></i></div>'}
 else if(k==="restate"){h="Restate con noi";sub="Stiamo per riprendere la trasmissione";x='<div class="svdots" aria-hidden="true"><i></i><i></i><i></i></div>'}
 else if(k==="ripresa"){h="Ripresa delle trasmissioni";let q=null;try{q=slot().p}catch(e){}sub=q&&q[1]?`Si riprende con «${esc(svT(q))}»`:`Bentornati su ${esc(n)}`}
 const star=S.c==="pm"?`<div class="svstars" aria-hidden="true">${Array.from({length:28},(_,i)=>`<i style="--x:${(i*37)%100}%;--y:${(i*53)%62}%;--d:${(i%7)*.4}s"></i>`).join("")}</div>`:"";
 return`<div class="svc ${S.c}${chCls()}" role="status" aria-label="${esc(S.lab)}: ${esc(sub.replace(/<[^>]+>/g,""))}"><div class="svbg" aria-hidden="true"></div>${star}
 <div class="svin"><img class="svlogo" src="${BUG}" alt="${esc(n)}"><span class="svlab">${CHNUM[CH]} · ${esc(n.toUpperCase())}</span><h2>${h}</h2><p>${sub}</p>${x}</div>
 <div class="svft"><span class="svclk">${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}</span><span>${esc(date)}</span></div>${S.ms?'<div class="svbar"><i></i></div>':""}</div>`}
function svcShow(k,after,o){const S=SVC[k];killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");tv.innerHTML=svcHTML(k,o)+(S.ms?`<button class="skip" data-skip="1">Salta ›</button>`:"")+sndBtn();updNow();
 if(!S.ms){skipFn=null;return}const b=tv.querySelector(".svbar i");if(b)b.style.animationDuration=S.ms+"ms";let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);after&&after()};const tm=setTimeout(go,S.ms);skipFn=go}
function svcChain(L,end){const step=i=>{if(i>=L.length){end&&end();return}const k=L[i];if(k==="buongiorno")svWeather().then(wx=>svcShow(k,()=>step(i+1),{wx}));else svcShow(k,()=>step(i+1))};step(0)}
function svcSeq(){const d=new Date(),m=d.getHours()*60+d.getMinutes(),k=d.toDateString();let D={};try{D=JSON.parse(localStorage.getItem("jh_svc")||"{}")}catch(e){}
 const mark=t=>{D[t]=k;try{localStorage.setItem("jh_svc",JSON.stringify(D))}catch(e){}};
 if(m>=415&&m<600&&D.am!==k){mark("am");return["inizio","buongiorno"]}
 if(m>=30&&m<240&&D.pm!==k){mark("pm");return["grazie","buonanotte","fine","notturna"]}return null}

function finishing(){try{if(mode!=="prog"||!player||!player.getDuration||String(curKey).includes(SPOT.vid))return false;const p=String(curKey).split("|");if(!p[3]||p[7]==="1")return false;const d=player.getDuration(),c=player.getCurrentTime();const st=player.getPlayerState();return d>0&&(st===1||st===3)&&d-c<=150&&d-c>0}catch(e){return false}}
setInterval(()=>{refreshPal();renderPal();if(!playing){if(mode==="off")poster();return}if((mode==="prog"||mode==="filler")&&slot().key!==curKey&&!(finishing()&&!slot().p[7])&&!holdOn())transition()},15000);
/* aggiornamenti della Libreria: il programma in onda finisce sempre, il nuovo palinsesto parte dal programma dopo (dirette ed eventi escluse) */
let HOLD=null;function holdOn(){try{if(!HOLD||mode!=="prog"||HOLD.key!==curKey)return false;const sl=slot();if(sl.p&&(editorialPause(sl.p)||sl.p[7]||isEvent(sl.p)))return false;return Date.now()<HOLD.end-3000}catch(e){return false}}

tv.addEventListener("click",e=>{
 if(e.target.closest("[data-retry]")){svcShow("restate",()=>{mode="prog";prog()});return}
 if(e.target.closest("[data-psrem]")&&psCur){const b=e.target.closest("[data-psrem]");const on=remToggle({vid:psCur.it.vid,at:psCur.at,t:psCur.it.title,ch:CH});b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);b.textContent=on?"🔔 Ti avviso io":"🔔 Ricordamelo";try{hxSync()}catch(err){}return}
 if(e.target.closest("[data-shield]")){if(tv.classList.contains("ui")&&!matchMedia("(hover:none)").matches){try{isPlaying()?player.pauseVideo():player.playVideo()}catch(err){}}showUI();return}
 if(e.target.closest("[data-pp]")){try{isPlaying()?player.pauseVideo():player.playVideo()}catch(err){}showUI();return}
 if(e.target.closest("[data-live]")){goLive();showUI();return}
 const rs=e.target.closest("[data-rs]");if(rs){try{player.seekTo(0,true);player.playVideo()}catch(err){}setTimeout(liveCheck,800);showUI();return}
 const sk=e.target.closest("[data-sk]");if(sk){try{const s=slot();let t=player.getCurrentTime()+(+sk.dataset.sk);t=Math.max(0,Math.min(t,s.key===curKey?s.mediaOff:t));player.seekTo(t,true);player.playVideo()}catch(err){}setTimeout(()=>{liveCheck();tlTick()},500);showUI();return}
 const tl=e.target.closest("[data-tl]:not(.nos) .tr");if(tl){try{const s=slot(),D=s.p[6]||player.getDuration();const R=tl.getBoundingClientRect();const f=Math.max(0,Math.min(1,(e.clientX-R.left)/R.width));let t=tgOffset(s.p)+f*D;if(s.key===curKey)t=Math.min(t,s.mediaOff);player.seekTo(t,true);player.playVideo()}catch(err){}setTimeout(()=>{liveCheck();tlTick()},500);showUI();return}
 if(e.target.closest("[data-vm]")){setMute(!muted);showUI();return}
 if(e.target.closest("[data-pfs]")){fsb.click();showUI();return}
 if(e.target.closest("[data-zapb]")){zap();return}
 if(e.target.closest("[data-fsinfo]")){fsOsd(true);return}
 if(e.target.closest("[data-guide]")){toggleGuide();showUI();return}
 if(e.target.closest("[data-cc]")){setA11y("cc",!A11Y.cc);return}
 if(e.target.closest("[data-gall]")){closeGuide();const go=()=>document.getElementById("jhtv").scrollIntoView({behavior:"smooth",block:"start"});if(document.fullscreenElement||document.webkitFullscreenElement){(document.exitFullscreen||document.webkitExitFullscreen).call(document);setTimeout(go,350)}else{document.body.classList.remove("watching");go()}return}
 if(e.target.closest(".tvg")){guideTimer();return}
 if(e.target.closest("[data-snd]"))setMute(false);else if(e.target.closest("[data-skip]")){skipFn&&skipFn()}else if(e.target.closest("[data-go]")){setMute(false);start()}else if(e.target.closest("[data-slim]"))goSlim();else if(e.target.closest("[data-unslim]"))unSlim();else if(e.target.closest("[data-x]")){tvUser=false;poster()}else if(e.target.closest("[data-up]"))box.scrollIntoView({behavior:"smooth",block:"center"})});
/* ===== Schermo intero v2: nativo o "a tutto schermo" su iPhone, barra che si ritira, info in banda ===== */
const nativeFS=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
const isFS=()=>nativeFS()||document.documentElement.classList.contains("pfs");
async function enterFS(){if(!playing)start();setMini(false);hint.hidden=true;
 const req=!isIOS&&(tv.requestFullscreen||tv.webkitRequestFullscreen);
 if(req){try{await req.call(tv,{navigationUI:"hide"});try{await screen.orientation.lock("landscape")}catch(e){}return}catch(e){}}
 document.documentElement.classList.add("pfs");try{history.pushState({jhfs:1},"")}catch(e){}fsState()}
function exitFS(fromPop){if(nativeFS()){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
 if(document.documentElement.classList.contains("pfs")){document.documentElement.classList.remove("pfs");if(!fromPop&&history.state&&history.state.jhfs)try{history.back()}catch(e){}fsState()}}
addEventListener("popstate",()=>{if(document.documentElement.classList.contains("pfs"))exitFS(true)});
fsb.addEventListener("click",()=>{isFS()?exitFS():enterFS()});
let fsIdleT=null,fsFirst=true;
function fsState(){const on=isFS();tv.classList.toggle("isfs",on);fsb.classList.toggle("on",on);
 document.querySelectorAll("[data-pfs]").forEach(b=>{b.textContent=on?"✕":"⛶";b.setAttribute("aria-label",on?"Esci dallo schermo intero (F)":"Schermo intero (F)")});
 if(on){fsWake();fsInfo();if(fsFirst&&!matchMedia("(hover:none)").matches){fsFirst=false;try{toast("Premi F o Esc per uscire · Pagina su/giù cambia canale")}catch(e){}}fsOsd()}else fsWake();
 try{guideHint()}catch(e){}}
function fsWake(){tv.classList.remove("idle");clearTimeout(fsIdleT);if(mode!=="prog")return;fsIdleT=setTimeout(()=>{const pc=tv.querySelector(".pctl");if(mode==="prog"&&!muted&&isPlaying()&&!tv.classList.contains("guide")&&!tv.classList.contains("mini")&&!(pc&&(pc.matches(":hover")||pc.contains(document.activeElement))))tv.classList.add("idle");else if(mode==="prog")fsWake()},3500)}
tv.addEventListener("click",e=>{if(e.target.closest(".tstrip,.ptl")&&tv.classList.contains("idle")){e.stopPropagation();fsWake();cleanHint(true)}},true);
function cleanHint(done){try{if(done){localStorage.setItem("jh_clean_seen","1");return}if(localStorage.getItem("jh_clean_seen")||!matchMedia("(hover:none)").matches)return;localStorage.setItem("jh_clean_seen","1");setTimeout(()=>toast("Tocca la banda in alto o in basso per vedere i comandi"),5000)}catch(e){}}
["mousemove","pointerdown","touchstart","wheel"].forEach(ev=>tv.addEventListener(ev,fsWake,{passive:true}));
document.addEventListener("keydown",()=>{if(mode==="prog")fsWake()},true);
function fsInfo(){const s=slot();const n=tv.querySelector(".tfsnow b"),x=tv.querySelector(".tfsnext b");if(!n||!s)return;
 n.textContent=s.gap?"Intervallo":String(s.p[1]||"").replace(/^🎄\s*/,"");x.textContent=s.up?(s.upAt+" "+String(s.up[1]||"").replace(/^🎄\s*/,"")):"";
 const sl=tv.querySelector(".tfsslp");if(sl){const l=typeof sleepLeft==="function"?sleepLeft():0;sl.hidden=!l;sl.textContent="🌙 "+l+"′"}}
setInterval(fsInfo,15000);
/* OSD stile TV: compare nella banda quando entri o cambi programma */
let osdT=null,osdKey="";function fsOsd(force){if(mode!=="prog")return;const s=slot();if(!s)return;const k=s.key;if(!force&&k===osdKey&&!tv.classList.contains("isfs-new"))return;osdKey=k;
 tv.classList.add("osd");fsWake();clearTimeout(osdT);osdT=setTimeout(()=>tv.classList.remove("osd"),force?6000:4500)}
setInterval(()=>{if(mode==="prog"){const s=slot();if(s&&s.key!==osdKey){fsInfo();fsOsd()}}},5000);
const fsch=()=>{fsState();if(!nativeFS())try{screen.orientation.unlock()}catch(e){}};
document.addEventListener("fullscreenchange",fsch);document.addEventListener("webkitfullscreenchange",fsch);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.documentElement.classList.contains("pfs")){e.preventDefault();exitFS()}});
tv.addEventListener("dblclick",e=>{if(e.target.closest(".tstrip"))fsb.click()});
const scr=document.querySelector(".screen");let slimPaused=false;/* tvUser: la persona ha toccato il televisore o scelto un canale. Senza, il mini televisore non la segue sulle altre pagine */
let tvUser=false;document.addEventListener("click",e=>{if(e.target.closest(".screen,#chl,#onair")&&!e.target.closest("[data-x]"))tvUser=true},true);
function tvAuto(){if(curPage==="top"&&!playing&&!risp()&&!matchMedia("(prefers-reduced-motion:reduce)").matches){autoTry=true;start()}}
function tvLeave(){if(playing&&!tvUser)poster()}
function setMini(on){on=!!on&&tvUser&&!!tv.querySelector("iframe,video");tv.classList.toggle("mini",on);scr.classList.toggle("hasmini",on);if(!on&&tv.classList.contains("slim"))unSlim()}
function goSlim(){if(!tv.classList.contains("mini"))return;try{if(player&&player.pauseVideo){player.pauseVideo();slimPaused=true}const v=tv.querySelector("video");if(v){v.pause();slimPaused=true}}catch(e){}
 tv.classList.add("slim");let b=tv.querySelector(".slimbar");if(!b){tv.insertAdjacentHTML("beforeend",'<div class="slimbar"><button class="slp" data-unslim="1" aria-label="Riprendi la visione">▶</button><div><small>In pausa · JH TV</small><b></b></div><button class="slup" data-up="1" aria-label="Torna al player">↑</button></div>');b=tv.querySelector(".slimbar")}
 const t=tv.querySelector(".ptxt b");b.querySelector("b").textContent=t?t.textContent:"JH TV"}
function unSlim(){tv.classList.remove("slim");if(slimPaused){slimPaused=false;try{if(player&&player.playVideo)player.playVideo();const v=tv.querySelector("video");if(v)v.play().catch(()=>{})}catch(e){}}}
const land=()=>matchMedia("(max-width:960px) and (orientation:landscape) and (max-height:520px)").matches;
const io=new IntersectionObserver(([en])=>setMini(playing&&!en.isIntersecting&&!document.fullscreenElement&&!land()),{threshold:.25});io.observe(box);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&playing){wake(true);if(slot().key!==curKey&&mode!=="intro"&&mode!=="capo")transition()}});
muteB.addEventListener("click",()=>{tvUser=true;if(!playing){setMute(false);start();return}setMute(!muted)});
const icsFor=(p,at,lch)=>icsFile([icsEvent(p,at,lch)]),icsFile=E=>["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//JH TV//Palinsesto//IT",...E,"END:VCALENDAR"].join("\r\n");
function icsEvent(p,at,lch){const d=new Date(at),e=new Date(at+Math.max(1800,p[6]||3600)*1000);const f=x=>x.toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");const clean=t=>String(t||"").replace(/^🎄\s*/,"").replace(/[,;\\]/g," ").replace(/\n/g," ");
 const url=new URL(CHS[lch].url,location.href).href;
 return["BEGIN:VEVENT","UID:"+at+"-"+(p[3]||"jh")+"@jhtv","DTSTAMP:"+f(new Date()),"DTSTART:"+f(d),"DTEND:"+f(e),"SUMMARY:"+clean(p[1])+" su "+CHS[lch].name,"DESCRIPTION:"+clean(p[2])+" - Guarda su "+url,"URL:"+url,"BEGIN:VALARM","TRIGGER:-PT5M","ACTION:DISPLAY","DESCRIPTION:Sta per iniziare su "+CHS[lch].name,"END:VALARM","END:VEVENT"].join("\r\n")}
/* ===== EPG: scheda programma (Program Details), anteprima (Program Preview), ricerca (Search Program) ===== */
function epgDay(dd){const d=new Date();d.setDate(d.getDate()+dd);d.setHours(12,0,0,0);return d}
function epgRawList(ch,dd){if(dd===0&&ch===CH)return PAL;return buildToday(dd>0?epgDay(dd):null,ch)}
function epgList(ch,dd){return tgMerge(epgRawList(ch,dd))}
const efasName=t=>{t=((t%1440)+1440)%1440;return t<360?"Notte":t<720?"Mattina":t<1080?"Pomeriggio":t<1200?"Preserale":t<1350?"Prima serata":"Seconda serata"};
function icsDownload(p,at,ch){icsSave(icsFor(p,at,ch),String(p[1]))}
function icsSave(txt,nome){const blob=new Blob([txt],{type:"text/calendar"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=nome.replace(/^🎄\s*/,"").replace(/[^\p{L}\p{N} _-]/gu,"").trim().slice(0,50)+".ics";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast("📅 Apri il file per aggiungerlo al calendario")}
let epgD=null;
function epgDetail(ch,dd,j){let L=[];try{L=epgList(ch,dd)}catch(e){}const p=L&&L[j];if(!p||isSpot(p))return;const E=epgEnds(L);const F=epgFilm(L,E,j),end=F.e,tgRaw=ch==="jhtv"?epgRawList(ch,dd):[],tgNow=dd===0?tgPauseNow():-Infinity,pause=tgPausePick(tgPauseInfo(ch,tgRaw,p),tgNow),paused=pause&&tgNow>=pause.stopAt&&tgNow<pause.resumeAt;const d0=epgDay(dd);d0.setHours(0,0,0,0);
 const at=d0.getTime()+p[5]*60000,atE=d0.getTime()+end*60000,now=Date.now();const st=now>=atE?"past":now>=at?"on":"next";const it=odFind(p[3])||(LIB||[]).find(x=>x.vid===p[3])||{};const vid=p[7]?(st==="past"&&odFind(p[3])?p[3]:""):p[3];
 const altri=p[3]&&!p[7]&&!tgIs(p)?esIndex().filter(r=>r.p[3]===p[3]&&r.at>now&&Math.abs(r.at-at)>6e4&&!r.rip).sort((a,b)=>a.at-b.at).slice(0,4):[],back=epgD&&epgD.back;
 epgD={ch,dd,j,p,at,st,vid,dur:p[6]||0,back,min:end-p[5]};const ad=new Date(at);
 let dlg=document.getElementById("epgd");if(!dlg){dlg=document.createElement("dialog");dlg.id="epgd";dlg.className="epgd";document.body.appendChild(dlg);dlg.addEventListener("click",epgDClick);dlg.addEventListener("close",()=>{const f=dlg.querySelector("iframe");if(f)f.remove();try{if(epgD&&epgD.back)epgD.back.focus()}catch(e){}})}
 const pct=st==="on"?Math.min(100,(now-at)/(atE-at)*100):0;const dayLab=dd===0?"Oggi":dd===1?"Domani":DAYS[ad.getDay()]+" "+ad.getDate()+" "+MM[ad.getMonth()];
 const left=st==="next"?Math.round((at-now)/60000):0;const leftTxt=st==="next"?(left<60?"tra "+left+" min":left<1440?"tra "+Math.floor(left/60)+" h "+String(left%60).padStart(2,"0")+" min":""):st==="on"?"mancano "+Math.max(1,Math.round((atE-now)/60000))+" min":"";
 const ron=st==="next"&&remHas(p[3]||p[1],at);const canOD=!!(vid&&odFind(vid));
 const tags=[it.gen,efasName(p[5]),p[7]?"Diretta":"",/replica/i.test(p[1]+" "+(p[2]||""))?"Replica":"",(it.tipo==="adulti"||vmOf(p[3]))?"VM 14":""].filter(Boolean);
 const act=[st==="on"?(ch===CH?`<button type="button" class="ea main" data-ewatch="1">▶ ${paused?"Guarda la diretta · film in pausa":"Guarda ora"}</button>`:`<button type="button" class="ea main" data-ezap="${ch}">▶ Vai al ${CHNUM[ch]} · ${esc(CHS[ch].name)}</button>`):"",
  canOD?`<button type="button" class="ea${st==="past"?" main":""}" data-eod="${esc(vid)}">↺ ${st==="past"?"Rivedi la replica":"Guarda dall'inizio"}</button>`:"",
  st==="next"?`<button type="button" class="ea bell${ron?" on":""}" data-erem="1" aria-pressed="${ron}">🔔 <span>${ron?"Avviso attivo":"Ricordamelo"}</span></button><button type="button" class="ea" data-eics="1">Aggiungi al calendario</button>`:"",
  `<button type="button" class="ea" data-eshare="1">Condividi</button>`].join("");
 dlg.innerHTML=`<div class="epgdw${chCls(ch)}"><button type="button" class="epgx" data-ex="1" aria-label="Chiudi la scheda">✕</button>
  <div class="epgdv${vid?"":" nov"}"${vid?` style="background-image:url(https://i.ytimg.com/vi/${esc(vid)}/hqdefault.jpg)"`:""}>${vid?`<button type="button" class="epgpv" data-epv="1" aria-label="Guarda un'anteprima di 40 secondi senza audio"><i aria-hidden="true">▶</i> Anteprima</button>`:`<img src="${BUG}" alt="">`}<span class="epgch">${CHNUM[ch]} · ${esc(CHS[ch].name)}</span>${st==="on"?'<span class="epglive"><i></i>'+(paused?"IN PAUSA":"IN ONDA")+'</span>':""}</div>
  <div class="epgdb"><small class="epgwhen">${dayLab} · ${hhmm(((p[5]%1440)+1440)%1440)}–${hhmm(Math.round(((end%1440)+1440)%1440))}${F.sec?" · "+fmtDur(F.sec):""}${leftTxt&&!paused?` · <b>${leftTxt}</b>`:""}</small>
  <h3 id="epgdt">${esc(wkT(p))}</h3>${tgPauseTimeline(pause,tgNow,tgRaw)}${st==="on"&&!paused?`<div class="lp" role="progressbar" aria-label="Avanzamento" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct.toFixed(1)}%"></i></div>`:""}
  <div class="epgtags">${tags.map(t=>`<em>${esc(t)}</em>`).join("")}</div>
  ${p[2]?`<p>${esc(p[2])}</p>`:""}${it.sub&&it.sub!==p[2]?`<p class="epgsrc">${esc(it.sub)}</p>`:""}
  <div class="epgact">${act}</div>
  ${altri.length?`<div class="epgalt"><b>Va in onda anche</b><div>${altri.map(r=>`<button type="button" data-ealt="${r.ch}|${r.dd}|${r.j}">${epgQuando(r)}</button>`).join("")}</div></div>`:""}</div></div>`;
 dlg.setAttribute("aria-labelledby","epgdt");if(!dlg.open){epgD.back=document.activeElement;dlg.showModal()}const f=dlg.querySelector(".ea,.epgpv");try{(f||dlg.querySelector(".epgx")).focus({preventScroll:true})}catch(e){}}
const epgQuando=r=>{const d=new Date(r.at);return (r.dd===0?"Oggi":r.dd===1?"Domani":GGL[d.getDay()]+" "+d.getDate())+" · "+hhmm(d.getHours()*60+d.getMinutes())+" · "+esc(CHS[r.ch].name)};
function epgDClick(e){const dlg=e.currentTarget;if(e.target===dlg||e.target.closest("[data-ex]")){dlg.close();return}const D=epgD;if(!D)return;
 if(e.target.closest("[data-epv]")){const v=dlg.querySelector(".epgdv");const st0=D.dur>240?Math.floor(D.dur*.3):0;v.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(D.vid)}?autoplay=1&mute=1&playsinline=1&rel=0&controls=1&start=${st0}&end=${st0+40}" title="Anteprima: ${esc(wkT(D.p))}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe><span class="epgch">Anteprima · 40 secondi</span>`;v.classList.add("pv");return}
 if(e.target.closest("[data-ewatch]")){dlg.close();if(!playing)start();toLive();return}
 const z=e.target.closest("[data-ezap]");if(z){zap(z.dataset.ezap);return}
 const o=e.target.closest("[data-eod]");if(o){dlg.close();odOpen(o.dataset.eod);return}
 const r=e.target.closest("[data-erem]");if(r){const on=remToggle({vid:D.p[3]||D.p[1],at:D.at,t:D.p[1],ch:D.ch});r.classList.toggle("on",on);r.setAttribute("aria-pressed",on);r.innerHTML="🔔 <span>"+(on?"Avviso attivo":"Ricordamelo")+"</span>";try{hxSync()}catch(err){}try{renderPal()}catch(err){}return}
 if(e.target.closest("[data-eics]")){const p=D.p.slice();p[6]=D.min*60;icsDownload(p,D.at,D.ch);return}
 const al=e.target.closest("[data-ealt]");if(al){const[c,d,j]=al.dataset.ealt.split("|");epgDetail(c,+d,+j);return}
 if(e.target.closest("[data-eshare]")){const d=new Date(D.at);const txt=wkT(D.p)+" – "+(D.dd===0?"oggi":D.dd===1?"domani":DAYS[d.getDay()].toLowerCase()+" "+d.getDate()+" "+MM[d.getMonth()])+" alle "+hhmm(((D.p[5]%1440)+1440)%1440)+" su "+CHS[D.ch].name+"\n"+new URL(CHS[D.ch].url,location.href).href;
  if(navigator.share)navigator.share({title:wkT(D.p),text:txt}).catch(()=>{});else navigator.clipboard.writeText(txt).then(()=>toast("Copiato: incollalo dove vuoi")).catch(()=>{})}}
/* Ricerca nel palinsesto dei prossimi 7 giorni, su tutti i canali */
let ESIDX=null,ESAT=0;const esNorm=t=>String(t||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
function esIndex(){if(ESIDX&&Date.now()-ESAT<300000)return ESIDX;const R=[];for(let dd=0;dd<7;dd++)for(const ch of CHORD){let L=[];try{L=epgList(ch,dd)}catch(e){}const E=epgEnds(L);const d0=epgDay(dd);d0.setHours(0,0,0,0);
 L.forEach((p,j)=>{if(isSpot(p)||!p[1]||p[5]<0)return;const it=(LIB||[]).find(x=>x.vid===p[3])||{};R.push({ch,dd,j,p,rip:epgRipresa(L,p),at:d0.getTime()+p[5]*60000,atE:d0.getTime()+epgFilm(L,E,j).e*60000,gen:it.gen||"",k:esNorm(p[1]+" "+(p[2]||"")+" "+(it.gen||"")+" "+(it.sub||"")+" "+CHS[ch].name)})})}ESIDX=R;ESAT=Date.now();return R}
function esRun(){const inp=document.getElementById("esq"),box=document.getElementById("esres");const q=esNorm(inp.value.trim());if(q.length<2){box.hidden=true;inp.setAttribute("aria-expanded","false");return}
 const T=q.split(/\s+/),now=Date.now();let R=esIndex().filter(r=>T.every(t=>r.k.includes(t))&&r.atE>now-6*3600000);
 const G=new Map();R.filter(r=>!r.rip).sort((a,b)=>a.at-b.at).forEach(r=>{const k=r.p[3]||r.p[1];G.has(k)?G.get(k).push(r):G.set(k,[r])});const n=G.size;
 const quando=(r,txt)=>{const on=now>=r.at&&now<r.atE;return`<button type="button" class="esr${on?" on":now>=r.atE?" past":""}" data-sch="${r.ch}" data-sdd="${r.dd}" data-sj="${r.j}">${txt||(on?"In onda ora · "+esc(CHS[r.ch].name):epgQuando(r))}</button>`};
 box.innerHTML=`<div class="esh">${n?n+(n===1?" titolo":" titoli")+" nei prossimi 7 giorni":"Nessun programma trovato nei prossimi 7 giorni"}</div>`+[...G.values()].slice(0,20).map(T=>{const r=T[0],F=T.filter(x=>x.atE>now),L=F.length?F:T;
  return`<div class="esg" role="group" aria-label="${esc(wkT(r.p))}">${r.p[3]?`<img alt="" loading="lazy" src="https://i.ytimg.com/vi/${esc(r.p[3])}/mqdefault.jpg">`:'<img alt="" class="elg" src="logo-bug.png">'}<div><b>${esc(wkT(r.p))}</b><div class="esw">${L.slice(0,4).map(x=>quando(x)).join("")}${L.length>4?`<span>e altri ${L.length-4}</span>`:""}</div></div></div>`}).join("");
 box.hidden=false;inp.setAttribute("aria-expanded","true")}
(()=>{const inp=document.getElementById("esq"),box=document.getElementById("esres");let t=null;
 inp.addEventListener("input",()=>{clearTimeout(t);t=setTimeout(esRun,140)});inp.addEventListener("focus",()=>{if(inp.value.trim().length>=2)esRun()});
 inp.addEventListener("keydown",e=>{if(e.key==="Escape"){inp.value="";box.hidden=true;inp.blur()}else if(e.key==="Enter"){const f=box.querySelector(".esr");if(f)f.click()}else if(e.key==="ArrowDown"){const f=box.querySelector(".esr");if(f){e.preventDefault();f.focus()}}});
 box.addEventListener("keydown",e=>{const b=e.target.closest(".esr");if(!b)return;const A=[...box.querySelectorAll(".esr")],k=A.indexOf(b);if(e.key==="ArrowDown"){e.preventDefault();(A[k+1]||b).focus()}else if(e.key==="ArrowUp"){e.preventDefault();(A[k-1]||inp).focus()}else if(e.key==="Escape"){box.hidden=true;inp.focus()}});
 box.addEventListener("click",e=>{const b=e.target.closest(".esr");if(!b)return;epgDetail(b.dataset.sch,+b.dataset.sdd,+b.dataset.sj)});
 document.addEventListener("click",e=>{if(!e.target.closest(".esrch")&&!e.target.closest("#epgd"))box.hidden=true});
 document.addEventListener("keydown",e=>{if(e.key==="/"&&!/input|textarea|select/i.test((document.activeElement||{}).tagName||"")&&curPage!=="top"){const r=inp.getBoundingClientRect();if(r.width&&r.bottom>0&&r.top<innerHeight){e.preventDefault();inp.focus()}}})})();

function epgClick(e){const br=e.target.closest("[data-brevi]");if(br){palCh=br.dataset.dch;gvSet("list");document.getElementById("sl").classList.toggle("showpast",br.classList.contains("past"));renderPal();const li=document.querySelector(`#sl li[data-ch="${palCh}"][data-j="${br.dataset.brevi}"]`);if(li){li.scrollIntoView({block:"center"});li.classList.add("flash");setTimeout(()=>li.classList.remove("flash"),1700);li.querySelector(".glb").focus({preventScroll:true})}return}
 const gb=e.target.closest(".eb[data-dch]");if(gb){epgDetail(gb.dataset.dch,selDay,+gb.dataset.j);return}
 if(e.target.closest("[data-nof]")){document.querySelector('#pdflt [data-flt=""]').click();return}
 const o=e.target.closest("[data-od]");if(o){odOpen(o.dataset.od);return}
 const li=e.target.closest("#sl li[data-j]");if(!li)return;const ch=li.dataset.ch,j=+li.dataset.j;
 const pr=e.target.closest("[data-prem]");if(pr){const p=epgList(ch,selDay)[j];if(!p)return;remToggle({vid:p[3]||p[1],at:+pr.dataset.prem,t:p[1],ch});renderPal();const b=document.querySelector(`#sl li[data-ch="${ch}"][data-j="${j}"] .glx`);if(b)b.focus({preventScroll:true});return}
 if(e.target.closest("[data-row]"))epgDetail(ch,selDay,j)}
["pointerdown","wheel","touchstart","keydown"].forEach(ev=>document.getElementById("escroll").addEventListener(ev,()=>{epgTouched=true},{passive:true}));["sl","erow","erow2","erow3","erow4","erow5","erow6"].forEach(k=>document.getElementById(k).addEventListener("click",epgClick));
document.getElementById("gfb").addEventListener("click",e=>{const b=document.getElementById("pdflt");b.hidden=!b.hidden;e.currentTarget.setAttribute("aria-expanded",!b.hidden)});if(GSEL.size){document.getElementById("pdflt").hidden=false;document.getElementById("gfb").setAttribute("aria-expanded",true)}
document.getElementById("egoto").addEventListener("click",()=>{const n=new Date(),m=n.getHours()*60+n.getMinutes();document.getElementById("escroll").scrollTo({left:Math.max(0,(m-45)*EPX),behavior:"smooth"})});
document.getElementById("efas").addEventListener("click",e=>{const b=e.target.closest("[data-fas]");if(!b)return;const k=b.dataset.fas;const st={m:360,p:720,s:1080,n1:1410}[k];epgTouched=true;document.getElementById("escroll").scrollTo({left:st*EPX-20,behavior:"smooth"});
 const h=document.getElementById("eg-"+k);if(h&&GV==="list"){if(h.classList.contains("past")&&!document.getElementById("sl").classList.contains("showpast")){document.getElementById("pastbtn").click();document.getElementById("eg-"+k).scrollIntoView({behavior:"smooth",block:"start"});return}h.scrollIntoView({behavior:"smooth",block:"start"})}});
const toast=m=>{let t=document.querySelector(".toast");if(!t){t=document.createElement("div");t.className="toast";document.body.appendChild(t)}t.textContent=m;t.classList.add("on");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("on"),2200)};
document.getElementById("share").addEventListener("click",async()=>{const base=location.href.split("#")[0].split("?")[0];const url=CH!=="jhtv"?base+"?ch="+CH:base;const s=slot();const on=s&&!s.gap&&s.p[1]!==CHS[CH].name?s.p[1]:"";
 const text=on?"Ora in onda su "+CHS[CH].name+": «"+on+"»":"Guarda "+CHS[CH].name+" su JH TV";
 try{if(navigator.share){await navigator.share({title:CHS[CH].name,text,url});return}}catch(e){if(e&&e.name==="AbortError")return}
 try{await navigator.clipboard.writeText(url);toast("Link copiato")}catch(e){toast(url)}});
document.addEventListener("keydown",e=>{if(e.target.closest("input,textarea")||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.toLowerCase();
 if(k==="f"){e.preventDefault();fsb.click()}else if(k==="m"){e.preventDefault();muteB.click()}else if(k===" "||k==="k"){e.preventDefault();if(!playing)start();else if(mode==="prog"){try{isPlaying()?player.pauseVideo():player.playVideo()}catch(err){}showUI()}}else if(k==="l"&&mode==="prog"){goLive()}
 else if((k==="g"||(k==="arrowup"&&tvFocus()))&&(mode==="prog"||mode==="filler")){e.preventDefault();k==="g"?toggleGuide():openGuide()}
 else if((k==="escape"||(k==="arrowdown"&&tvFocus()))&&tv.querySelector(".tvg")){e.preventDefault();closeGuide()}});
document.querySelector(".tabbar").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(!b)return;const t=b.dataset.tab;
 if(t==="share"){document.getElementById("share").click();return}
 if(t==="ondemand"&&curPage==="ondemand"){window.scrollTo({top:0,behavior:"smooth"});setTimeout(()=>{const q=document.getElementById("odq");q.focus()},250);return}
 if(location.hash==="#"+t)window.scrollTo({top:0,behavior:"smooth"});else location.hash="#"+t});
const tabs=[...document.querySelectorAll(".tabbar [data-tab]")];const tio=new IntersectionObserver(es=>{es.forEach(en=>{if(en.isIntersecting){return}})},{rootMargin:"-45% 0px -45% 0px"});

document.querySelector(".pdch").addEventListener("click",e=>{const b=e.target.closest("[data-pch]");if(!b)return;palCh=b.dataset.pch===CH?"":b.dataset.pch;renderPal()});
document.getElementById("pdflt").addEventListener("click",e=>{const b=e.target.closest("[data-flt]");if(!b)return;const c=b.dataset.flt;if(!c)GSEL.clear();else if(GSEL.has(c))GSEL.delete(c);else GSEL.add(c);try{localStorage.setItem("jh_gsel",JSON.stringify([...GSEL]))}catch(err){}renderPal();});
document.getElementById("days").addEventListener("click",e=>{const b=e.target.closest("[data-day]");if(!b)return;selDay=+b.dataset.day;renderDays();renderPal();b.scrollIntoView({inline:"nearest",block:"nearest"})});
renderDays();setInterval(renderDays,600000);
document.getElementById("pastbtn").addEventListener("click",()=>{document.getElementById("sl").classList.toggle("showpast");renderPal()});
setInterval(()=>document.body.classList.toggle("watching",playing&&mode!=="off"),700);
let lastTap=0;tv.addEventListener("touchend",e=>{if(!e.target.closest("[data-shield]"))return;const t=Date.now();if(t-lastTap<300){fsb.click()}lastTap=t});
let msgDay=0;
function primeTime(L){return L.find(p=>p[5]>=1200&&p[5]<=1260&&!/^Replica/.test(p[1]))||L.find(p=>p[5]>=1200)||null}
function buildMsg(k){const d=new Date();d.setDate(d.getDate()+k);d.setHours(12,0,0,0);const L=buildToday(d).filter(p=>p[5]>=0);
 const giorno=["domenica","lunedì","martedì","mercoledì","giovedì","venerdì","sabato"][d.getDay()]+" "+d.getDate()+" "+["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"][d.getMonth()];
 const pt=primeTime(L);const url=(location.protocol.startsWith("http")?location.origin+location.pathname:"https://jh-tv-dirette.netlify.app/");
 return ["📺 JH TV · Il palinsesto di "+(k?"domani, ":"oggi, ")+giorno,""].concat(L.map(p=>p[0]+"  "+p[1])).concat(["",pt?"⭐ Prima serata alle "+pt[0]+": "+pt[1]:"","","▶ Guarda in diretta, gratis: "+url,"","Tutti i diritti di video e film appartengono ai rispettivi canali."]).filter((x,i,a)=>!(x===""&&a[i-1]==="")).join("\n")}
function openMsg(){const t=buildMsg(msgDay);document.getElementById("msgtext").value=t;document.getElementById("msgtg").href="https://t.me/share/url?url="+encodeURIComponent((location.protocol.startsWith("http")?location.origin+location.pathname:"https://jh-tv-dirette.netlify.app/"))+"&text="+encodeURIComponent(t);
 document.querySelectorAll("[data-md]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.md===msgDay)));document.getElementById("msgpanel").classList.add("on")}
function checkHash(){if(location.hash==="#messaggio")openMsg()}
window.addEventListener("hashchange",checkHash);setTimeout(checkHash,1500);
document.getElementById("msgpanel").addEventListener("click",async e=>{const md=e.target.closest("[data-md]");if(md){msgDay=+md.dataset.md;openMsg();return}
 if(e.target.id==="msgcopy"){try{await navigator.clipboard.writeText(document.getElementById("msgtext").value);toast("Testo copiato")}catch(err){document.getElementById("msgtext").select();toast("Seleziona e copia il testo")}return}
 if(e.target.id==="msgclose"||e.target.id==="msgpanel"){document.getElementById("msgpanel").classList.remove("on");history.replaceState(null,"",location.pathname)}});
if(isXmas())document.getElementById("xmas").hidden=false;
const clk=document.getElementById("clk");
const tick=()=>{clk.textContent="In diretta · "+new Date().toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"})};
tick();setInterval(tick,15000);
PAL=buildToday();renderPal();if(!REGIAM)poster();loadRegia();setInterval(loadRegia,120000);
tvAuto();
setInterval(updNow,15000);
