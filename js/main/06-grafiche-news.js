// --- Breaking News dalla Regia (scheda "Breaking") ---
let BRK=null,brkPending=false;
const BRKT={"ULTIM'ORA":{c:"red",lab:"ULTIM'ORA",big:"ULTIM'ORA",video:1},"EDIZIONE STRAORDINARIA":{c:"red",lab:"EDIZIONE STRAORDINARIA",big:"EDIZIONE STRAORDINARIA",video:1,long:1},"COMUNICAZIONE":{c:"brand",lab:"COMUNICAZIONE",big:"COMUNICAZIONE IMPORTANTE",video:0}};
function brkType(t){t=String(t||"").toUpperCase().replace(/[’`]/g,"'");if(/STRAORD/.test(t))return BRKT["EDIZIONE STRAORDINARIA"];if(/COMUNIC|AVVISO|INFO/.test(t))return BRKT.COMUNICAZIONE;return BRKT["ULTIM'ORA"]}
async function loadBreaking(){try{const r=await fetch("https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet=Breaking&headers=1&t="+Date.now());if(!r.ok)return;const t=await r.text();if(/^\s*</.test(t))return;
 const row=(parseCSV(t)[1]||[]).map(x=>String(x||"").trim());const expAt=(()=>{const m=String(row[5]||"").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\D+(\d{1,2})[:.](\d{2}))?/);return m?new Date(+m[3],+m[2]-1,+m[1],m[4]?+m[4]:23,m[5]?+m[5]:59).getTime():0})();
 const on=/^(s[iì]|si|yes|on|1|x)$/i.test(row[0]||"")&&!!row[1]&&!(expAt&&Date.now()>expAt);
 let nb=null;if(on){nb={title:row[1],text:row[2]||"",ty:brkType(row[3]),link:/^https?:\/\//i.test(row[4]||"")?row[4]:""};
  let at=0;try{const k="jh_brk_at",o=JSON.parse(localStorage.getItem(k)||"{}");if(o.t===nb.title)at=o.at;else{at=Date.now();localStorage.setItem(k,JSON.stringify({t:nb.title,at}))}}catch(e){at=Date.now()}nb.at=at}
 if(CRV.breaking){const b=CRV.breaking;nb={title:b.title,text:b.text||"",ty:brkType(b.tipo),link:/^https?:\/\//i.test(b.link||"")?b.link:"",at:b.ts}}
 const was=BRK?BRK.title+"|"+BRK.text+"|"+BRK.ty.lab:"",now_=nb?nb.title+"|"+nb.text+"|"+nb.ty.lab:"";
 if(was===now_)return;const fresh=nb&&(!BRK||BRK.title!==nb.title);BRK=nb;drawBrk();
 if(fresh&&document.hidden){if(avvOn())notif("JH TV · "+nb.ty.lab,{body:nb.title,icon:"icon.png",tag:"jh-brk",data:{url:"./?ch=news#top"}});}
 if(fresh&&playing&&(mode==="prog"||mode==="filler")){brkPending=true;transition()}}catch(e){}}
const brkTime=()=>{if(!BRK||!BRK.at)return"";const d=new Date(BRK.at);return"ore "+hhmm(d.getHours()*60+d.getMinutes())};
function brkHTML(){if(!BRK)return"";const tk=(BRK.text||BRK.title)+"  ·  "+CHS[CH].name+"  ·  ";return`<div class="brk on ${BRK.ty.c}" aria-live="polite"><div class="bt"><span class="tag"><i></i>${esc(BRK.ty.lab)}</span><span class="ttl">${esc(BRK.title)}</span><span class="btm">${esc(brkTime())}</span></div><div class="tk"><span style="--d:${Math.max(14,Math.round(tk.length*0.28))}s">${esc(tk+tk)}</span></div></div>`}
function brkCard(after){if(!BRK){after();return}killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");const T=BRK.ty,ms=T.long?9000:6500;
 tv.innerHTML=`<div class="bkc ${T.c}" role="alert" aria-label="${esc(T.lab)}: ${esc(BRK.title)}"><div class="bkbars"><i></i><i></i></div><div class="bkg"></div>
  <div class="bktop"><img src="${BUG}" alt="${esc(CHS[CH].name)}"><span class="bklab"><i></i>${esc(T.big)}</span><span class="bktime">${esc(brkTime())}</span></div>
  <div class="bkmain"><h2>${esc(BRK.title)}</h2>${BRK.text?`<p>${esc(BRK.text)}</p>`:""}</div>
  <div class="bkfoot"><span>${esc(CHS[CH].name)} · Redazione</span><span>Tra poco riprendono i programmi</span></div><div class="idbar"><i></i></div></div><button class="skip" data-skip="1">Riprendi ›</button>${sndBtn()}`;
 tv.querySelector(".idbar i").style.animationDuration=ms+"ms";updNow();let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);after()};const tm=setTimeout(go,ms);skipFn=go}
function drawBrk(){tv.querySelectorAll(".brk,.pbrk").forEach(e=>e.remove());tv.classList.remove("hasbrk");const yt=tv.classList.contains("yt");tv.classList.toggle("brkon",!!(BRK&&yt&&mode==="prog"));
 if(BRK&&yt&&mode==="prog"){const pc=tv.querySelector(".pctl");const tk=(BRK.title+(BRK.text?" — "+BRK.text:""))+"   ·   ";if(pc){const tx=pc.querySelector(".ptxt");const h=`<div class="pbrk ${BRK.ty.c}" role="status" aria-live="polite"><span class="ptag"><i></i>${esc(BRK.ty.lab)}</span><span class="pmq"><span style="--d:${Math.max(16,Math.round(tk.length*0.3))}s">${esc(tk+tk)}</span></span></div>`;if(tx)tx.insertAdjacentHTML("afterend",h);else pc.insertAdjacentHTML("beforeend",h)}}
 else if(BRK&&mode==="filler")tv.insertAdjacentHTML("beforeend",brkHTML());
 const bar=document.getElementById("brkbar");if(bar){bar.classList.toggle("on",!!BRK);bar.className="brkbar"+(BRK?" on "+BRK.ty.c:"");if(BRK){bar.querySelector("b").innerHTML="<i></i>"+esc(BRK.ty.lab);bar.querySelector("span").textContent=BRK.title;const tm=bar.querySelector("time");if(tm)tm.textContent=brkTime();const a=bar.querySelector("a");if(a){a.hidden=!BRK.link;if(BRK.link)a.href=BRK.link}}}}
setInterval(loadBreaking,30000);loadBreaking();
async function loadRegia(){try{const r=await fetch(CSV+"&t="+Date.now());if(!r.ok)return;const t=await r.text();if(/^\s*</.test(t))return;
 const rows=jhByName(parseCSV(t),JH_COLS.palinsesto,"Palinsesto");if(rows.length<2)return;RAW=rows;fromSheet=true;try{if(LIB)odxRefresh()}catch(e){}refreshPal()}catch(e){}}
function refreshPal(){const p=buildToday();if(!p.length)return;const changed=JSON.stringify(p)!==JSON.stringify(PAL);PAL=p;
 if(changed){renderPal();if(!playing)poster();else if((mode==="prog"||mode==="filler")&&slot().key!==curKey)transition()}}

const tv=document.getElementById("tv"),box=document.getElementById("tvbox"),now=document.getElementById("now"),fsb=document.getElementById("fs"),hint=document.getElementById("hint");
// --- Guida TV dentro il player: Ora / A seguire / Stasera ---
let gT=null;
const tvFocus=()=>!!(document.fullscreenElement||document.webkitFullscreenElement||document.documentElement.classList.contains("pfs")||document.body.classList.contains("watching"));
function guideItems(){const s=slot(),out=[];
 if(!s.gap)out.push({lab:"Ora",at:"fino alle "+s.nextAt,p:s.p,cur:true,pct:s.pct});
 const nx=s.next;if(nx)out.push({lab:s.gap?"Tra poco":"A seguire",at:s.nextAt,p:nx});
 const tp=primeTonight();
 if(tp&&tp!==s.p&&tp!==nx)out.push({lab:"Stasera",at:tp[0],p:tp});
 else{const L=PAL.filter(x=>x[5]>=0);const i=L.indexOf(nx);const af=i>=0?L[i+1]:null;if(af)out.push({lab:"Più tardi",at:af[0],p:af})}
 return out}
function guideHTML(){return`<div class="tvg" role="dialog" aria-label="Guida TV">${guideItems().map(g=>`<div class="gc${g.cur?" cur":""}">${g.p[3]?`<img class="gth" alt="" src="https://i.ytimg.com/vi/${esc(g.p[3])}/mqdefault.jpg">`:""}<small>${esc(g.lab)}<span>${esc(g.at)}</span></small><b>${esc(g.p[1])}</b><i>${esc(g.p[2]||"JH TV")}</i>${g.cur?`<div class="gp"><em style="width:${Math.round(g.pct)}%"></em></div>`:""}</div>`).join("")}<button class="gall" data-gall="1">Palinsesto completo ›</button></div>`}
function guideTimer(){clearTimeout(gT);gT=setTimeout(closeGuide,10000)}
function openGuide(){try{if(typeof pdToggle==="function"){if(pdOpen!=="guide")pdToggle("guide",true);pdp.scrollIntoView({block:"nearest",behavior:"smooth"});return}}catch(e){}if(mode!=="prog"&&mode!=="filler")return;tv.querySelectorAll(".tvg,.tvhint").forEach(e=>e.remove());tv.insertAdjacentHTML("beforeend",guideHTML());tv.classList.add("guide");guideTimer();try{localStorage.setItem("jh_guide_seen","1")}catch(e){}}
function closeGuide(){clearTimeout(gT);const g=tv.querySelector(".tvg");tv.classList.remove("guide");if(g){g.classList.add("out");setTimeout(()=>g.remove(),260)}}
function toggleGuide(){tv.querySelector(".tvg:not(.out)")?closeGuide():openGuide()}
setInterval(()=>{const g=tv.querySelector(".tvg:not(.out)");if(g){const n=document.createElement("div");n.innerHTML=guideHTML();g.innerHTML=n.firstElementChild.innerHTML}},15000);
let tY=null,tX=null;
tv.addEventListener("touchstart",e=>{if(e.touches.length!==1){tY=null;return}tY=e.touches[0].clientY;tX=e.touches[0].clientX},{passive:true});
tv.addEventListener("touchend",e=>{if(tY==null)return;const t=e.changedTouches[0],dy=t.clientY-tY,dx=t.clientX-tX;tY=null;
 if(Math.abs(dy)<45||Math.abs(dx)>Math.abs(dy))return;if(mode!=="prog"&&mode!=="filler")return;
 if(dy<0)openGuide();else closeGuide()},{passive:true});
function guideHint(){if(document.documentElement.classList.contains("tvmode"))return;let seen=false;try{seen=!!localStorage.getItem("jh_guide_seen")}catch(e){}if(seen||!tvFocus()||(mode!=="prog"&&mode!=="filler"))return;
 tv.querySelectorAll(".tvhint").forEach(e=>e.remove());tv.insertAdjacentHTML("beforeend",`<div class="tvhint">${matchMedia("(hover:none)").matches?"Scorri in su per la Guida TV":"Premi G o ↑ per la Guida TV"}</div>`);setTimeout(()=>{const h=tv.querySelector(".tvhint");if(h)h.remove()},4200)}
document.addEventListener("fullscreenchange",()=>setTimeout(guideHint,600));document.addEventListener("webkitfullscreenchange",()=>setTimeout(guideHint,600));
new MutationObserver(()=>{if(document.body.classList.contains("watching"))setTimeout(guideHint,600)}).observe(document.body,{attributes:true,attributeFilter:["class"]});
let playing=false,mode="off",intro=false,curKey="",player=null,lock=null,muted=true;
// "Il tuo spot qui": sotto il player (mai sopra il video) solo durante le pause pubblicitarie
{const ad=document.getElementById("adslot");if(ad){const upd=()=>{ad.hidden=!(playing&&(String(curKey).includes(SPOT.vid)||tv.querySelector(".bmp.open,video.promo")))};
 new MutationObserver(upd).observe(tv,{childList:true});setInterval(upd,1000)}}
const muteB=document.getElementById("mute"),nowsub=document.getElementById("nowsub"),pbar=document.getElementById("pbar");
const sndBtn=()=>muted?`<button class="snd" data-snd="1">🔊 Attiva audio</button>`:"";
const mini=`<button class="mbtn mup" data-up="1" aria-label="Torna al player">↑</button><button class="mbtn msl" data-slim="1" aria-label="Riduci a barra">‒</button><button class="mbtn mx" data-x="1" aria-label="Chiudi">✕</button>`;
async function wake(on){try{if(on&&!lock&&navigator.wakeLock){lock=await navigator.wakeLock.request("screen");lock.addEventListener("release",()=>{lock=null})}else if(!on&&lock){await lock.release();lock=null}}catch(e){}}
let apiP=null;const ytApi=()=>apiP||(apiP=new Promise(res=>{if(window.YT&&YT.Player)return res();window.onYouTubeIframeAPIReady=res;const s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";document.head.appendChild(s)}));
let playerEpoch=0;
function killPlayer(){playerEpoch++;const old=player;player=null;try{old&&old.destroy()}catch(e){}}
function credit(s){const el=document.getElementById("credit");if(formatIs(s.p)){el.textContent="JH ORIGINALS · Produzione JH STUDIOS";return}if(quizIs(s.p)){el.textContent="LA SFIDA · Originale JH STUDIOS · Soluzioni nella prossima puntata";return}if(talkIs(s.p)){el.textContent="Puntata originale JH TALK SHOW · Fonti nell’archivio";return}if(tgIs(s.p)){el.textContent="Servizi originali JH NEWS · Fonti verificate dalla redazione";return}const m=String(s.p[2]||"").match(/da (.+)$/);el.textContent=m?"Video di "+m[1]+" · tutti i diritti appartengono al canale":"I diritti di video e film appartengono ai rispettivi canali."}
function label(s){credit(s);now.textContent="● IN DIRETTA · "+s.p[1]+(s.p[2]?" — "+s.p[2]:"");updNow()}
function updNow(){const st=oaState(),s=st.s,w=st.w,fine=w?hhmm(oaMin(Math.round(w.a))):s.nextAt;nowsub.textContent=mode==="prog"||mode==="filler"||mode==="intro"?"Fino alle "+fine+" · A seguire: "+(st.ups[0]||s.up)[1]:"In onda ora: "+s.p[1]+" · fino alle "+fine;pbar.style.width=(w?w.pct:s.pct).toFixed(1)+"%"}
function setMute(m){muted=m;muteB.textContent=m?"🔇":"🔊";muteB.setAttribute("aria-label",m?"Attiva audio (M)":"Togli audio (M)");muteB.classList.toggle("on",!m);
 const v=tv.querySelector("video");if(v){v.muted=m;if(!m)v.play().catch(()=>{})}
 try{if(player&&player.unMute){if(m)player.mute();else{player.unMute();player.setVolume(VOL||100)}}}catch(e){}
 const b=tv.querySelector(".snd");if(b&&!m)b.remove();const vm=tv.querySelector("[data-vm]");if(vm){vm.innerHTML=m?'🔇<span class="vmt">Attiva audio</span>':"🔊";vm.classList.toggle("vmon",m);vm.setAttribute("aria-label",m?"Attiva audio (M)":"Togli audio (M)")}tv.classList.toggle("muted",m)}
function poster(){killPlayer();mode="off";tv.classList.remove("yt","hasbrk");playing=false;const s=slot();setMini(false);hint.hidden=true;
 tv.innerHTML=`<video class="pbg" src="logo_animato_3d.mp4" autoplay loop muted playsinline aria-hidden="true"></video><img class="pl" src="logo.png" alt="JH TV"><div class="live">● LIVE</div><small>In onda ora · ${esc(s.p[0])}</small><h2>${esc(s.p[1])}</h2>${(()=>{const tp=primeTonight();return tp&&tp!==s.p?`<span class="tonight">Stasera alle <b>${esc(tp[0])}</b> · ${esc(tp[1])}</span>`:""})()}<button class="play" data-go="1">▶ Guarda JH TV</button>`;
 now.textContent="JH TV";updNow();wake(false)}
function clip(src,after,label2,extra){killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");tv.innerHTML=`<video class="intro" src="${src}" autoplay playsinline${muted?" muted":""}></video>${extra||""}<button class="skip" data-skip="1">${label2}</button>${sndBtn()}`;updNow();
 const v=tv.querySelector("video");v.muted=muted;v.addEventListener("playing",()=>{autoTry=false},{once:true});let done=false;const go=()=>{if(done||!tv.contains(v))return;done=true;after()};v.addEventListener("ended",go);v.addEventListener("error",go);v.play().catch(()=>{if(!v.muted){setMute(true);v.play().catch(go)}else if(autoTry){autoTry=false;poster()}else go()});skipFn=go}
let autoTry=false;
let skipFn=null;
const isXmas=()=>{const d=new Date();return d.getMonth()===11||(d.getMonth()===0&&d.getDate()<=6)};
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return new Date(y,mo-1,da)}
const isEaster=()=>{const d=new Date(),e=easter(d.getFullYear());const diff=(d-e)/864e5;return diff>=-7&&diff<=2};
const sigla=()=>isXmas()?"sigla_natale_jh_tv.mp4":isEaster()?"sigla_pasqua.mp4":"sigla_jh_tv.mp4";
const isEvent=p=>/^\s*(evento|speciale|diretta)\b/i.test(String(p&&p[1]||""))&&!/natale/i.test(p[1]);
const isPrime=p=>p&&p[5]>=1200&&p[5]<=1260;

/* ===== Identità grafica: "Ora in onda", presentazione del programma che sta iniziando ===== */
function identHTML(s,short){const p=s.p,it=(LIB||[]).find(x=>x.vid===p[3])||{};const st=hhmm(((p[5]%1440)+1440)%1440);const t=String(p[1]||"").replace(/^(🎄|✝)\s*/,"").replace(/^Replica · /,"");
 const rep=/^Replica · /.test(p[1]);const lab=p[7]?"IN DIRETTA":rep?"REPLICA":"ORA IN ONDA";const meta=[it.gen||(p[7]?"Diretta":""),st+" – "+s.nextAt,p[6]?Math.round(p[6]/60)+" min":"",vmOf(p[3])?"VM 14":""].filter(Boolean);
 const th=(()=>{try{const dn=new Date().getDay();if(CH!=="jhtv")return CHS[CH].name;if(specialName(new Date(),CH))return specialName(new Date(),CH);if(isPrime(p))return dn===0?"Il film della domenica":(THEMES[dn]||["Prima serata"])[0];return fasciaName()}catch(e){return""}})();
 const nx=s.up&&!isSpot(s.up)?s.up:null;
 return`<div class="idn${short?" short":""}${chCls()}" role="status" aria-live="polite" aria-label="${lab}: ${esc(t)}">
 ${p[3]?`<div class="idbg" style="background-image:url(https://i.ytimg.com/vi/${esc(p[3])}/hqdefault.jpg)"></div>`:""}<div class="idsweep"></div>
 <div class="idtop"><img src="${BUG}" alt="JH TV"><span class="idlab"><i></i>${lab}</span>${th?`<span class="idth">${esc(th)}</span>`:""}</div>
 <div class="idmain">${p[3]?`<div class="idthumb"><img alt="" src="https://i.ytimg.com/vi/${esc(p[3])}/mqdefault.jpg" onerror="this.parentNode.remove()"></div>`:""}<div class="idtxt"><h2>${esc(t)}</h2>${p[2]?`<p>${esc(p[2])}</p>`:""}<div class="idmeta">${meta.map(m=>`<span${m==="VM 14"?' class="vm"':""}>${esc(m)}</span>`).join("")}</div></div></div>
 ${nx?`<div class="idnext"><small>A SEGUIRE</small><b>${esc(s.upAt||s.nextAt)} · ${esc(String(nx[1]).replace(/^(🎄|✝)\s*/,""))}</b></div>`:""}
 <div class="idbar"><i></i></div></div>`}
function ident(after,short){const s=slot();if(!s||s.gap||!s.p||isSpot(s.p)){after();return}killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");
 const ms=short?3500:5500;tv.innerHTML=identHTML(s,short)+`<button class="skip" data-skip="1">Guarda ›</button>${sndBtn()}`;tv.querySelector(".idbar i").style.animationDuration=ms+"ms";updNow();
 let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);after()};const tm=setTimeout(go,ms);skipFn=go}

/* ===== Identità grafica: bumper di apertura e chiusura della pubblicità ===== */
function adBumper(kind,after){killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");let nx=null,at="";try{const N=tpNext();nx=N.p;at=N.at}catch(e){}
 const n=new Date(),m=n.getHours()*60+n.getMinutes();const started=nx&&kind==="close"&&nx[5]<=m+0.5;
 const t=nx?String(nx[1]).replace(/^(🎄|✝)\s*/,""):"";
 const sub=kind==="open"?(t?`<small>DOPO LA PUBBLICITÀ</small><b>${esc(t)}</b>`:""):(t?`<small>${started?"ORA IN ONDA":"TRA POCO · ALLE "+esc(at)}</small><b>${esc(t)}</b>`:"");
 tv.innerHTML=`<div class="bmp ${kind}${chCls()}" role="status" aria-live="polite" aria-label="${kind==="open"?"Pubblicità":"Si ritorna su "+esc(CHS[CH].name)}">
  <div class="bmst"><i></i><i></i><i></i></div>
  <div class="bmc"><img src="${BUG}" alt="${esc(CHS[CH].name)}"><h2>${kind==="open"?"PUBBLICITÀ":"SI RITORNA"}</h2><p>${kind==="open"?"Restate con noi":"su "+esc(CHS[CH].name)}</p></div>
  ${sub?`<div class="bmn">${sub}</div>`:""}</div>${sndBtn()}`;updNow();
 let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);after()};const tm=setTimeout(go,kind==="open"?3200:3000);skipFn=go}

/* ===== Identità grafica: Countdown per gli eventi ===== */
let evCdKey="";
const isEv=p=>!!p&&!isSpot(p)&&!/^Intervallo/.test(p[2]||"")&&(isEvent(p)||!!p[7]);/* i riempitivi dello speciale non sono un evento */
function evLabel(p){return p[7]?"IN DIRETTA":/^\s*speciale/i.test(p[1])?"SPECIALE":"EVENTO"}
function evClean(t){return String(t||"").replace(/^(🎄|✝)\s*/,"").replace(/^\s*(evento|speciale|diretta)\s*[:·\-–]\s*/i,"")}
function nextEvent(ch){ch=ch||CH;const now=Date.now();try{for(let dd=0;dd<8;dd++){const d=new Date();d.setDate(d.getDate()+dd);d.setHours(0,0,0,0);const L=buildToday(d,ch);
 for(const p of L){if(!isEv(p))continue;const at=d.getTime()+p[5]*60000;const end=at+(p[6]||1200)*1000;if(end>now)return{p,at,end,live:at<=now,dd}}}}catch(e){}return null}
function evCount10(p,after){killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");const t=evClean(p[1]);
 tv.innerHTML=`<div class="evc${chCls()}" role="timer" aria-live="assertive" aria-label="${esc(evLabel(p))}: ${esc(t)} sta per iniziare"><div class="evrays"></div>
  <div class="evtop"><img src="${BUG}" alt=""><span class="evlab"><i></i>${esc(evLabel(p))}</span></div>
  <div class="evnum"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" class="bgc"/><circle cx="50" cy="50" r="46" class="fgc" pathLength="100"/></svg><b>10</b></div>
  <div class="evtitle"><small>STA PER INIZIARE</small><h2>${esc(t)}</h2></div></div><button class="skip" data-skip="1">Salta ›</button>${sndBtn()}`;updNow();
 let n=10,done=false;const b=tv.querySelector(".evnum b"),c=tv.querySelector(".evnum .fgc");
 const tick=()=>{if(done)return;b.textContent=n;b.classList.remove("pop");void b.offsetWidth;b.classList.add("pop");c.style.strokeDashoffset=String(n*10);if(n<=0){go();return}n--};
 const go=()=>{if(done)return;done=true;clearInterval(iv);try{evCdKey=slot().key}catch(e){}after()};tick();const iv=setInterval(tick,1000);skipFn=go}
/* Home: banner con il conto alla rovescia del prossimo evento */
function fmtCd(ms){const t=Math.max(0,Math.floor(ms/1000)),d=Math.floor(t/86400),h=Math.floor(t%86400/3600),m=Math.floor(t%3600/60),s=t%60;return{d,h,m,s}}
let evHome=null;
function renderEvHome(){const box=document.getElementById("evcd");if(!box||!LIB)return;const E=nextEvent();if(!E||E.at-Date.now()>(isEvent(E.p)?7*864e5:864e5)){box.hidden=true;evHome=null;return}
 const key=E.p.join("|");if(!evHome||evHome.key!==key){evHome={key,E};const d=new Date(E.at);const day=E.dd===0?"Oggi":E.dd===1?"Domani":DAYS[d.getDay()]+" "+d.getDate()+" "+MESI[d.getMonth()];
  const on=remHas(E.p[3]||E.p[1],E.at);
  box.innerHTML=`<div class="evh-in"><div class="evh-t"><span class="evlab"><i></i>${esc(evLabel(E.p))}</span><h3>${esc(evClean(E.p[1]))}</h3><p>${esc(E.p[2]||"")}</p><small>${esc(day)} alle ${hhmm(((E.p[5]%1440)+1440)%1440)} su ${esc(CHS[CH].name)}</small></div>
  <div class="evh-cd" role="timer" aria-label="Conto alla rovescia"><span><b data-u="d">0</b><i>giorni</i></span><span><b data-u="h">00</b><i>ore</i></span><span><b data-u="m">00</b><i>min</i></span><span><b data-u="s">00</b><i>sec</i></span></div>
  <div class="evh-b"><button type="button" class="cta" data-evgo="1">▶ Guarda</button><button type="button" class="ghost" data-evrem="1" aria-pressed="${on}">${on?"🔔 Avviso attivo":"🔔 Ricordamelo"}</button><button type="button" class="ghost" data-evics="1" aria-label="Aggiungi al calendario">📅</button></div></div>`;box.hidden=false}
 const L=evHome.E.at-Date.now();const live=L<=0;box.classList.toggle("live",live);const f=fmtCd(L);const set=(u,v)=>{const el=box.querySelector(`[data-u="${u}"]`);if(el)el.textContent=v};
 set("d",f.d);set("h",String(f.h).padStart(2,"0"));set("m",String(f.m).padStart(2,"0"));set("s",String(f.s).padStart(2,"0"));box.querySelector(".evh-cd span").hidden=f.d===0;
 const g=box.querySelector("[data-evgo]");if(g)g.textContent=live?"● Guarda in diretta":"▶ Guarda JH TV"}
setInterval(renderEvHome,1000);setTimeout(renderEvHome,1500);
document.addEventListener("click",e=>{const box=e.target.closest("#evcd");if(!box||!evHome)return;const E=evHome.E;
 if(e.target.closest("[data-evgo]")){toLive();if(!playing)start();return}
 const r=e.target.closest("[data-evrem]");if(r){const on=remToggle({vid:E.p[3]||E.p[1],at:E.at,t:E.p[1],ch:CH});r.setAttribute("aria-pressed",on);r.textContent=on?"🔔 Avviso attivo":"🔔 Ricordamelo";return}
 if(e.target.closest("[data-evics]")){const blob=new Blob([icsFor(E.p,E.at,CH)],{type:"text/calendar"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=evClean(E.p[1]).replace(/[^\p{L}\p{N} _-]/gu,"").trim().slice(0,50)+".ics";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast("📅 Apri il file per aggiungerlo al calendario")}});
/* Pausa prima di un evento: a 10 secondi dall'inizio parte il conto alla rovescia grande */
setInterval(()=>{if(mode!=="filler"||!playing)return;try{const N=tpNext();if(!isEv(N.p))return;const box=tv.querySelector(".idn.tp");if(box&&!box.classList.contains("ev")){box.classList.add("ev");const l=box.querySelector(".tpl");if(l)l.lastChild.textContent=evLabel(N.p)}
 if(N.left<=10.5&&N.left>0){const k="ev|"+N.p.join("|");if(evCdKey===k)return;evCdKey=k;evCount10(N.p,()=>{mode="prog";evCdKey=slot().key;transition()})}}catch(e){}},500);

/* ===== Identità grafica: Intervallo, la grafica di attesa ===== */
const INT_TIPS=["Con 🔔 Ricordamelo nella Guida TV ti avvisiamo 5 minuti prima del tuo programma.","Premi 1, 2, 3 o 4 sulla tastiera per cambiare canale: JH TV, JH Azione, JH NEWS e JH Avventura.","Hai un video da proporre? Apri «Proponi il tuo programma» dal menu.","Saluta tutti nella Community di JH: i messaggi scorrono in onda.","Il timer 🌙 sotto il player spegne la TV da sola, come quella di casa.","Su JH Azione trovi film d'azione a rotazione, giorno e notte."];
function intHTML(o){o=o||{};let N=null;try{N=tpNext()}catch(e){}const p=N&&N.p;const t=p?String(p[1]).replace(/^(🎄|✝)\s*/,""):"";
 const later=N?N.after.map(q=>`<li><time>${hhmm(((q[5]%1440)+1440)%1440)}</time><span>${esc(String(q[1]).replace(/^(🎄|✝)\s*/,""))}</span></li>`).join(""):"";
 const ticks=Array.from({length:12},(_,k)=>`<line x1="50" y1="${k%3?8:5}" x2="50" y2="${k%3?12:14}" transform="rotate(${k*30} 50 50)"/>`).join("");
 return`<div class="int${o.err?" err":""}${chCls()}" role="status" aria-label="${o.err?"Interruzione momentanea":"Intervallo"}${p?" — riprende alle "+N.at+" con "+esc(t):""}">
 <div class="intsky"><i></i><i></i><i></i><i></i><i></i></div>
 <div class="inttop"><img src="${BUG}" alt="${esc(CHS[CH].name)}"><span class="intlab">${o.err?"TORNIAMO TRA POCO":p?"BREVE INTERVALLO":"TRASMISSIONE IN PREPARAZIONE"}</span></div>
 <div class="intmid"><svg class="intclk" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" class="f"/><g class="tk">${ticks}</g><line class="hh" x1="50" y1="50" x2="50" y2="27"/><line class="mm" x1="50" y1="50" x2="50" y2="15"/><line class="ss" x1="50" y1="56" x2="50" y2="12"/><circle cx="50" cy="50" r="2.6" class="c"/></svg>
  <div class="inttxt">${o.err?`<small>IL PROGRAMMA NON È PARTITO</small><h2>${esc(o.title||"")}</h2><p>${o.auto?"Riproviamo da soli tra un minuto.":"Il prossimo programma partirà regolarmente."}</p><div class="intbtn"><button data-retry="1">↻ Riprova ora</button>${o.url?`<a href="${esc(o.url)}" target="_blank" rel="noopener">Video originale ↗</a>`:""}</div>`
  :p?`<small>LE TRASMISSIONI RIPRENDERANNO ALLE ${esc(N.at)}</small><h2>${esc(t)}</h2><p class="intin">tra <b class="intleft">--</b></p>`:`<small>STIAMO PREPARANDO IL PROSSIMO PROGRAMMA</small><h2>Tra pochi istanti</h2>`}
  ${later?`<ol class="intlater"><small>PIÙ TARDI</small>${later}</ol>`:""}</div></div>
 <div class="inttip"><span>💡</span><em>${esc(INT_TIPS[Math.floor(Date.now()/60000)%INT_TIPS.length])}</em></div></div>`}
let intT=null;function intTick(){clearInterval(intT);let k=0;const run=()=>{const box=tv.querySelector(".int");if(!box||mode!=="filler"){clearInterval(intT);return}const d=new Date(),h=d.getHours()%12,m=d.getMinutes(),sec=d.getSeconds();
 const rot=(sel,deg)=>{const e=box.querySelector(sel);if(e)e.setAttribute("transform",`rotate(${deg} 50 50)`)};rot(".hh",h*30+m/2);rot(".mm",m*6+sec/10);rot(".ss",sec*6);
 try{const N=tpNext();const el=box.querySelector(".intleft");if(el){const L=Math.max(0,Math.round(N.left/60));el.textContent=L>=60?Math.floor(L/60)+" h "+(L%60?L%60+" min":""):L+" min"}if(N.left<=600&&!box.classList.contains("err")){filler2()}}catch(e){}
 if(++k%12===0){const tip=box.querySelector(".inttip em");if(tip){tip.style.opacity=0;setTimeout(()=>{tip.textContent=INT_TIPS[(INT_TIPS.indexOf(tip.textContent)+1)%INT_TIPS.length];tip.style.opacity=1},400)}}};run();intT=setInterval(run,1000)}
function filler2(){clearInterval(intT);mode="prog";filler()}

/* ===== Identità grafica: Promo TV, trailer dei programmi ===== */
let trAt=Date.now()-20*60000,trLast="";
function upcomingPromos(ch,limit){ch=ch||CH;const now=Date.now(),out=[],seen=new Set();try{for(let dd=0;dd<3;dd++){const d=new Date();d.setDate(d.getDate()+dd);d.setHours(0,0,0,0);const L=buildToday(d,ch);
 for(const p of L){if(!p[3]||p[7]||isSpot(p)||(p[6]||0)<2400||/^Replica/.test(p[1]))continue;const at=d.getTime()+p[5]*60000;if(at<now+30*60000||seen.has(p[3]))continue;seen.add(p[3]);
  const it=(LIB||[]).find(x=>x.vid===p[3])||{};let sc=0;if(it.ev)sc+=4;if(p[5]>=1200&&p[5]<=1260)sc+=3;if(/^Seconda serata/.test(p[2]||""))sc+=1;if(dd===0)sc+=1;out.push({p,it,at,dd,sc})}}}catch(e){console.warn("promo",e)}
 out.sort((a,b)=>b.sc-a.sc||a.at-b.at);return out.slice(0,limit||8)}
function whenTxt(P){const d=new Date(P.at);const day=P.dd===0?"Oggi":P.dd===1?"Domani":DAYS[d.getDay()];return day+" alle "+hhmm(d.getHours()*60+d.getMinutes())}
function trailerDue(cur){const n=new Date(),m=n.getHours()*60+n.getMinutes();if(m<480||m>1380)return null;if(Date.now()-trAt<40*60000)return null;
 const L=upcomingPromos(CH,6).filter(P=>!cur||P.p[3]!==cur[3]);if(!L.length)return null;const P=L.find(x=>x.p[3]!==trLast)||L[0];trLast=P.p[3];return P}
function trailerHTML(P,inline){const it=P.it,p=P.p,v=esc(p[3]);const t=String(it.title||p[1]).replace(/^(🎄|✝)\s*/,"");const meta=[it.gen,p[6]?Math.round(p[6]/60)+" min":"",it.tipo==="adulti"?"VM 14":""].filter(Boolean);
 return`<div class="trl${chCls()}${inline?" inl":""}" role="region" aria-label="Promo: ${esc(t)}, ${esc(whenTxt(P))}">
  ${[1,2,3].map(k=>`<div class="trf f${k}" style="background-image:url(https://i.ytimg.com/vi/${v}/hq${k}.jpg),url(https://i.ytimg.com/vi/${v}/hqdefault.jpg)"></div>`).join("")}
  <div class="trshade"></div>
  <div class="trcap c1">${esc(it.gen?(CH==="animazione"?"Un film d'animazione":CH==="commedia"?"Una commedia":CH==="avventura"?"Un film d'avventura":it.gen):"Un programma")} da non perdere</div>
  <div class="trcap c2">${esc(it.sub||p[2]||"Solo su "+CHS[CH].name)}</div>
  <div class="trend"><img src="${BUG}" alt=""><small>PROSSIMAMENTE SU ${esc(CHS[CH].name.toUpperCase())}</small><h2>${esc(t)}</h2><b class="trwhen">${esc(whenTxt(P))}</b><div class="idmeta">${meta.map(x=>`<span${x==="VM 14"?' class="vm"':""}>${esc(x)}</span>`).join("")}</div>
   <button type="button" class="psrem trrem" data-trrem="1" aria-pressed="${remHas(p[3],P.at)}">${remHas(p[3],P.at)?"🔔 Ti avviso io":"🔔 Ricordamelo"}</button></div>
  <div class="trletter t"></div><div class="trletter b"></div><div class="idbar"><i></i></div></div>`}
let trCur=null;
function trPromo(P,after){killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");trCur=P;const ms=11000;
 tv.innerHTML=trailerHTML(P)+`<button class="skip" data-skip="1">Salta ›</button>${sndBtn()}`;tv.querySelector(".idbar i").style.animationDuration=ms+"ms";updNow();
 let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);trCur=null;after()};const tm=setTimeout(go,ms);skipFn=go}
function trRemClick(b,P){const on=remToggle({vid:P.p[3],at:P.at,t:P.it.title||P.p[1],ch:CH});b.setAttribute("aria-pressed",on);b.textContent=on?"🔔 Ti avviso io":"🔔 Ricordamelo";try{hxSync()}catch(e){}}
tv.addEventListener("click",e=>{const b=e.target.closest("[data-trrem]");if(b&&trCur){e.stopPropagation();trRemClick(b,trCur)}},true);
/* Home: Prossimamente su JH TV, con il trailer che parte nel riquadro */
let prList=[],prSig="";
function renderProssimi(){const sec=document.getElementById("prox");if(!sec||!LIB||!LIB.length)return;const L=upcomingPromos(CH,8);const sig=L.map(P=>P.p[3]+P.at).join();if(sig===prSig)return;prSig=sig;prList=L;
 if(!L.length){sec.hidden=true;return}sec.hidden=false;sec.querySelector(".chname").textContent=CHS[CH].name;
 sec.querySelector(".prtrack").innerHTML=L.map((P,i)=>`<button type="button" class="prc" data-pr="${i}" aria-label="Guarda il promo di ${esc(P.it.title||P.p[1])}, ${esc(whenTxt(P))}"><span class="prth" style="background-image:url(https://i.ytimg.com/vi/${esc(P.p[3])}/mqdefault.jpg)"><i>▶ Promo</i></span><small>${esc(whenTxt(P))}</small><b>${esc(String(P.it.title||P.p[1]).replace(/^(🎄|✝)\s*/,""))}</b><em>${esc(P.it.gen||"")}</em></button>`).join("");
 prPlay(0,true)}
let prT=null,prIdx=0;
function prPlay(i,auto){const st=document.getElementById("prstage");const P=prList[i];if(!st||!P)return;prIdx=i;st.innerHTML=trailerHTML(P,true);st.querySelector(".idbar i").style.animationDuration="11000ms";
 document.querySelectorAll("#prox .prc").forEach((c,k)=>c.classList.toggle("on",k===i));clearTimeout(prT);prT=setTimeout(()=>{if(document.hidden)return prPlay(prIdx,true);prPlay((prIdx+1)%prList.length,true)},11500)}
document.addEventListener("click",e=>{const c=e.target.closest("#prox [data-pr]");if(c){prPlay(+c.dataset.pr);return}const r=e.target.closest("#prstage [data-trrem]");if(r&&prList[prIdx])trRemClick(r,prList[prIdx])});
setInterval(renderProssimi,60000);setTimeout(renderProssimi,2500);

/* ===== Grafiche del palinsesto: QUESTA SETTIMANA, gli appuntamenti principali ===== */
function weekPlan(ch){ch=ch||CH;const W=[];for(let dd=0;dd<7;dd++){const d=new Date();d.setDate(d.getDate()+dd);d.setHours(0,0,0,0);let L=[];try{L=buildToday(d,ch)}catch(e){}
 const dn=d.getDay();const prime=tgPrima(L,q=>q[3]&&!q[7]&&!isSpot(q)&&q[5]>=1200&&q[5]<1380&&tgFilm(L,q).sec>=3000);const sec=L.find(q=>/^Seconda serata/.test(q[2]||"")&&(!prime||q!==prime));
 const ev=L.filter(q=>isEv(q));const ser=L.find(q=>/^Serie · ogni giorno feriale/.test(q[2]||""));
 const th=ch==="jhtv"?(specialName(d,ch)||(dn===0?"Domenica in famiglia":dn===6?"Sabato nerd e fantasy":(THEMES[dn]||[""])[0])):"Azione tutto il giorno";
 W.push({dd,d,dn,th,prime,sec,ev,ser,it:prime?(LIB||[]).find(x=>x.vid===prime[3])||{}:{}})}return W}
const wkT=q=>String(q&&q[1]||"").replace(/^(🎄|✝)\s*/,"").replace(/^Replica · /,"");
let wkSig="";
function renderWeek(){const sec=document.getElementById("week");if(!sec||!LIB||!LIB.length)return;const W=weekPlan();const sig=W.map(w=>(w.prime||[])[3]+(w.sec||[])[3]+w.ev.length).join("|");if(sig===wkSig)return;wkSig=sig;sec.hidden=false;
 sec.querySelector(".wkch").textContent=CHS[CH].name;
 sec.querySelector(".wktrack").innerHTML=W.map(w=>{const at=w.prime?w.d.getTime()+w.prime[5]*60000:0;const on=w.prime&&remHas(w.prime[3],at);
  return`<article class="wkd${w.dd===0?" today":""}"><header><b>${w.dd===0?"Oggi":w.dd===1?"Domani":DAYS[w.dn]}</b><span>${w.d.getDate()} ${MM[w.d.getMonth()]}</span></header><small class="wkth">${esc(w.th)}</small>
  ${w.prime?`<div class="wkp"><span class="wkimg" style="background-image:url(https://i.ytimg.com/vi/${esc(w.prime[3])}/mqdefault.jpg)"><i>${hhmm(w.prime[5])}</i></span><b>${esc(wkT(w.prime))}</b><em>${esc(w.it.gen||"Prima serata")}${w.it.tipo==="adulti"?" · VM 14":""}</em></div>`:`<div class="wkp none"><b>Programmazione a rotazione</b></div>`}
  <ul>${w.ev.map(q=>`<li class="ev"><time>${hhmm(((q[5]%1440)+1440)%1440)}</time>${esc(wkT(q))}</li>`).join("")}${w.ser?`<li><time>${hhmm(w.ser[5])}</time>${esc(wkT(w.ser).replace(/\s*[–-]\s*episodio.*/i,""))} <small>serie</small></li>`:""}${w.sec?`<li><time>${hhmm(((w.sec[5]%1440)+1440)%1440)}</time>${esc(wkT(w.sec))}</li>`:""}</ul>
  <footer>${w.prime?`<button type="button" class="wkrem" data-wkrem="${w.dd}" aria-pressed="${on}" aria-label="Ricordamelo: ${esc(wkT(w.prime))}">${on?"🔔":"🔕"}</button>`:""}<button type="button" class="wkgo" data-wkday="${w.dd}">Guida del giorno ›</button></footer></article>`}).join("")}
setInterval(renderWeek,60000);setTimeout(renderWeek,2600);
document.addEventListener("click",e=>{const g=e.target.closest("[data-wkday]");if(g){selDay=+g.dataset.wkday;location.hash="#jhtv";setTimeout(()=>{renderDays();renderPal()},80);return}
 const r=e.target.closest("[data-wkrem]");if(r){const w=weekPlan()[+r.dataset.wkrem];if(!w||!w.prime)return;const at=w.d.getTime()+w.prime[5]*60000;const on=remToggle({vid:w.prime[3],at,t:w.prime[1],ch:CH});r.setAttribute("aria-pressed",on);r.textContent=on?"🔔":"🔕";return}
 if(e.target.closest("#wkshare")){const W=weekPlan();const txt="Questa settimana su "+CHS[CH].name+":\n"+W.filter(w=>w.prime).map(w=>(w.dd===0?"Oggi":w.dd===1?"Domani":DAYS[w.dn])+" ore "+hhmm(w.prime[5])+" – "+wkT(w.prime)).join("\n")+"\n"+new URL(CHS[CH].url,location.href).href;
  if(navigator.share)navigator.share({title:"Questa settimana su "+CHS[CH].name,text:txt}).catch(()=>{});else navigator.clipboard.writeText(txt).then(()=>toast("Copiato: incollalo dove vuoi")).catch(()=>{})}});
/* ===== Grafiche della programmazione giornaliera: OGGI SU JH TV ===== */
const FASCE=[["Mattina","☀",360,720],["Pomeriggio","◐",720,1080],["Preserale","◑",1080,1200],["Prima serata","★",1200,1350],["Seconda serata","☾",1350,1440]];
const tdGen=q=>{const it=(LIB||[]).find(x=>x.vid===q[3]);return(it&&it.gen)||String(q[2]||"").split("·")[0].trim()};
function todayPlan(){const T=epgList(CH,0),L=T.filter(q=>q[1]&&!isSpot(q)&&q[5]>=0&&q[5]<1440);const E=epgEnds(T);const n=new Date(),m=n.getHours()*60+n.getMinutes();
 return FASCE.map(([name,ic,a,b])=>{const items=L.filter(q=>q[5]>=a&&q[5]<b);if(!items.length)return null;
  const main=items.find(q=>isEv(q))||(a===1200?items.find(q=>isPrime(q)):null)||items.slice().sort((x,y)=>(y[6]||0)-(x[6]||0))[0];
  const cur=items.find(q=>{const j=T.indexOf(q);return q[5]<=m&&E[j]>m});
  return{name,ic,a,b,items,main,cur,state:m>=b?"past":m>=a?"now":"next"}}).filter(Boolean)}
let tdSig="";
function renderToday(){const sec=document.getElementById("today");if(!sec)return;const F=todayPlan();if(!F.length){sec.hidden=true;return}
 const sig=CH+F.map(f=>f.state+f.items.map(q=>q[3]+q[5]).join(",")+(f.cur?f.cur[5]:"")).join("|")+remList().length;if(sig===tdSig)return;tdSig=sig;sec.hidden=false;
 const d=new Date();sec.querySelector(".tdch").textContent=CHS[CH].name;sec.querySelector(".tddate").textContent=DAYS[d.getDay()]+" "+d.getDate()+" "+MM[d.getMonth()]+" · le fasce della giornata";
 sec.querySelector(".tdtrack").innerHTML=F.map(f=>{const q=f.cur||f.main;const at=new Date().setHours(0,0,0,0)+q[5]*60000;const live=f.cur&&f.state==="now";const on=!live&&remHas(q[3],at);
  const rest=f.items.filter(x=>x!==q).slice(0,3);
  return`<article class="tdf ${f.state}${f.a===1200?" prime":""}"><header><span class="tdi" aria-hidden="true">${f.ic}</span><b>${esc(f.name)}</b><span>${hhmm(f.a)}–${hhmm(f.b%1440)}</span>${f.state==="now"?'<em class="tdnow"><i></i>ORA</em>':""}</header>
  <div class="tdmain">${q[3]?`<span class="tdimg" style="background-image:url(https://i.ytimg.com/vi/${esc(q[3])}/mqdefault.jpg)"><i>${hhmm(q[5])}</i></span>`:""}<b>${esc(wkT(q))}</b><small>${esc(tdGen(q)||"")}${vmOf(q[3])?" · VM 14":""}</small></div>
  ${rest.length?`<ul>${rest.map(x=>`<li><time>${hhmm(x[5])}</time>${esc(wkT(x))}</li>`).join("")}${f.items.length-1>rest.length?`<li class="tdmore">+ altri ${f.items.length-1-rest.length}</li>`:""}</ul>`:""}
  <footer>${live?`<button type="button" class="tdgo" data-tdlive="1">▶ Guarda ora</button>`:f.state==="past"?`<button type="button" class="tdgo ghost" data-tdguide="${f.a}">Rivedi in guida ›</button>`:`<button type="button" class="wkrem" data-tdrem="${q[5]}" aria-pressed="${on}" aria-label="Ricordamelo: ${esc(wkT(q))}">${on?"🔔":"🔕"}</button><button type="button" class="tdgo ghost" data-tdguide="${f.a}">Guida ›</button>`}</footer></article>`}).join("");
 const nowEl=sec.querySelector(".tdf.now");if(nowEl&&!sec.dataset.scrolled){sec.dataset.scrolled="1";const tr=sec.querySelector(".tdtrack");requestAnimationFrame(()=>{tr.scrollLeft=Math.max(0,nowEl.offsetLeft-tr.offsetLeft-8)})}}
setInterval(renderToday,60000);setTimeout(renderToday,2400);
document.addEventListener("click",e=>{const t=e.target.closest("[data-tdlive],[data-tdguide],[data-tdrem],#tdshare");if(!t)return;
 if(t.dataset.tdlive){toLive();if(!playing&&typeof start==="function")start();return}
 if(t.dataset.tdguide){selDay=0;location.hash="#jhtv";setTimeout(()=>{renderDays();renderPal();try{const sc=document.getElementById("escroll");if(sc)sc.scrollLeft=Math.max(0,(+t.dataset.tdguide-30)*EPX)}catch(err){}},120);return}
 if(t.dataset.tdrem){const q=(PAL||[]).find(x=>String(x[5])===t.dataset.tdrem&&!isSpot(x));if(!q)return;const at=new Date().setHours(0,0,0,0)+q[5]*60000;const on=remToggle({vid:q[3],at,t:q[1],ch:CH});t.setAttribute("aria-pressed",on);t.textContent=on?"🔔":"🔕";return}
 if(t.id==="tdshare"){const F=todayPlan().filter(f=>f.state!=="past");const txt="Oggi su "+CHS[CH].name+":\n"+F.map(f=>hhmm(f.main[5])+" "+f.name+" – "+wkT(f.main)).join("\n")+"\n"+new URL(CHS[CH].url,location.href).href;
  if(navigator.share)navigator.share({title:"Oggi su "+CHS[CH].name,text:txt}).catch(()=>{});else navigator.clipboard.writeText(txt).then(()=>toast("Copiato: incollalo dove vuoi")).catch(()=>{})}});
/* Nel player: scheda OGGI SU JH TV tra un programma e l'altro, ogni 4 ore (la prima entro 40 minuti) */
let tdAt=Date.now()-200*60000;
function todayDue(){const n=new Date(),m=n.getHours()*60+n.getMinutes();if(m<390||m>1290)return false;return Date.now()-tdAt>240*60000&&todayPlan().filter(f=>f.state!=="past").length>=2}
function todayPromo(after){const F=todayPlan().filter(f=>f.state!=="past");if(!F.length){after();return}killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");const ms=11000;const d=new Date();
 tv.innerHTML=`<div class="tdp-tv wkp-tv${chCls()}" role="region" aria-label="Oggi su ${esc(CHS[CH].name)}"><div class="idsweep"></div><div class="wkhd"><img src="${BUG}" alt=""><div><small>${DAYS[d.getDay()].toUpperCase()} ${d.getDate()} ${MESI[d.getMonth()].toUpperCase()}</small><h2>OGGI SU ${esc(CHS[CH].name.toUpperCase())}</h2></div></div>
  <ol>${F.map((f,i)=>{const q=(f.state==="now"&&f.cur)||f.main;return`<li class="${f.state}${f.a===1200?" prime":""}" style="--i:${i}"><span class="d">${f.state==="now"?"<i></i>ORA":esc(f.name.toUpperCase())}</span><span class="t">${hhmm(q[5])}</span><span class="n">${esc(wkT(q))}</span><span class="g">${esc(tdGen(q)||"")}</span></li>`}).join("")}</ol><div class="idbar"><i></i></div></div><button class="skip" data-skip="1">Salta ›</button>${sndBtn()}`;
 tv.querySelector(".idbar i").style.animationDuration=ms+"ms";updNow();let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);after()};const tm=setTimeout(go,ms);skipFn=go}

/* Nel player: scheda QUESTA SETTIMANA tra un programma e l'altro, ogni 3 ore */
let wkAt=Date.now()-150*60000;
function weekDue(){const n=new Date(),m=n.getHours()*60+n.getMinutes();if(m<540||m>1320)return false;return Date.now()-wkAt>180*60000}
function weekPromo(after){killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");const W=weekPlan().filter(w=>w.prime).slice(0,7);const ms=10000;
 tv.innerHTML=`<div class="wkp-tv${chCls()}" role="region" aria-label="Questa settimana su ${esc(CHS[CH].name)}"><div class="idsweep"></div><div class="wkhd"><img src="${BUG}" alt=""><div><small>GLI APPUNTAMENTI PRINCIPALI</small><h2>QUESTA SETTIMANA</h2></div></div>
  <ol>${W.map((w,i)=>`<li style="--i:${i}"><span class="d">${w.dd===0?"OGGI":w.dd===1?"DOMANI":DAYS[w.dn].toUpperCase()}</span><span class="t">${hhmm(w.prime[5])}</span><span class="n">${esc(wkT(w.prime))}</span><span class="g">${esc(w.th)}</span></li>`).join("")}</ol><div class="idbar"><i></i></div></div><button class="skip" data-skip="1">Salta ›</button>${sndBtn()}`;
 tv.querySelector(".idbar i").style.animationDuration=ms+"ms";updNow();let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);after()};const tm=setTimeout(go,ms);skipFn=go}

/* ===== Logo di rete (channel bug): varianti per tipo di programmazione ===== */
function bugMode(p){try{if(!p)return"standard";if(p[7])return LIVEST[p[3]]===false?"differita":"onair";if(isEvent(p))return"evento";if(/^Replica/.test(p[1]))return"replica";if(vmOf(p[3]))return"vm14";if(isXmasDay(new Date())&&/^🎄/.test(p[1]))return"natale"}catch(e){}return"standard"}
const BUGTAG={onair:"LIVE",differita:"DIFFERITA",diretta:"DIRETTA",evento:"SPECIALE",replica:"REPLICA",vm14:"VM 14",natale:"NATALE"};
function bugHTML(p){const m=bugMode(p);const tag=BUGTAG[m];const name=CHS[CH].name;
 return`<span class="pbug jhb b-${m}${m==="onair"&&LIVEST[p[3]]?" ok":""}${chCls()}" data-bug="${m}" role="img" aria-label="${esc(name)}${m==="onair"?" LIVE, in diretta":tag?" · "+tag.toLowerCase():""}"><img src="${CH==="news"?NEWS_TV_BUG:BUG}" alt="">${CH==="crime"?`<span class="jhbch crm">CRIME</span>`:CH==="commedia"?`<span class="jhbch cm">COMMEDIA</span>`:CH==="animazione"?`<span class="jhbch an">ANIMAZIONE</span>`:CH==="azione"?`<span class="jhbch">AZIONE</span>`:CH==="avventura"?`<span class="jhbch av">AVVENTURA</span>`:""}${tag?`<span class="jhbt"><em>${tag}</em></span>`:""}</span>`}

/* JH TV LIVE: il bollino LIVE si accende solo se YouTube conferma che lo streaming è davvero in diretta */
function liveVerify(){try{const s=slot();if(!s.p||!s.p[7]||!player||!player.getVideoData)return;const v=player.getVideoData();if(!v||v.video_id!==s.p[3])return;
 const st=player.getPlayerState();if(st!==1&&st!==2&&st!==3)return;const ok=v.isLive!==false;if(LIVEST[s.p[3]]===ok)return;LIVEST[s.p[3]]=ok;
 const b=document.querySelector(".pctl .jhb");if(b)b.outerHTML=bugHTML(s.p)}catch(e){}}
setInterval(liveVerify,3000);

/* ===== JH NEWS: meteo editoriale da DWD / METAR / NOAA ===== */
const WX_DEF="Palermo, Trapani, Agrigento, Ragusa, Siracusa, Catania, Messina, Roma, Milano";
let WXC=WX_DEF,WX=null;try{const v=localStorage.getItem("jh_wxc");if(v)WXC=v}catch(e){}
const WMO=c=>c===0?["☀️","sereno"]:c<=2?["🌤️","poco nuvoloso"]:c===3?["☁️","nuvoloso"]:c<=48?["🌫️","nebbia"]:c<=57?["🌦️","pioviggine"]:c<=67?["🌧️","pioggia"]:c<=77?["🌨️","neve"]:c<=82?["🌦️","rovesci"]:c<=86?["🌨️","rovesci di neve"]:["⛈️","temporali"];
function loadWeather(){if(CH!=="news"||!window.JHWeather)return;JHWeather.start();applyWeather()}
function applyWeather(){if(CH!=="news"||!window.JHWeather)return;const data=JHWeather.snapshot();if(!data)return;
 const list=data.stations||[],ordered=WXC.split(/[,;]+/).map(x=>x.trim().toLowerCase()).filter(Boolean).map(n=>list.find(p=>p.region.toLowerCase()===n||p.place.toLowerCase()===n)).filter(Boolean);
 WX=[...new Set(ordered.concat(list.filter(p=>p.group==="sicilia"),list.filter(p=>["roma","milano","napoli"].includes(p.id))))].slice(0,12).map(p=>{const v=JHWeather.state(p);return v&&Number.isFinite(v.temp)?{n:p.region,t:Math.round(v.temp),c:null,label:v.label,at:v.at,obs:v.observed,w:v.wind}:null}).filter(Boolean);TKSIG="";tickMount()}
document.addEventListener("jh-weather-update",applyWeather);setInterval(loadWeather,300000);setTimeout(loadWeather,1200);
function wxItems(){if(!WX||!WX.length)return[];return[{k:"Meteo",c:"wx",t:WX.map(x=>`${x.n} ${x.t}°, ${x.label}, ${x.obs?"osservazione":"stima"} ${JHWeather.time(x.at)}`).join("; ")},{k:"",c:"wxsrc",t:"DWD · METAR/AWC · Previsioni complete su jhtv.eu/meteo.html"}]}

/* ===== JH NEWS: News Ticker, notizie in scorrimento sotto il video (mai sopra l'immagine) ===== */
let TKSIG="",tkPaused=false;try{tkPaused=localStorage.getItem("jh_tkp")==="1"||(matchMedia("(prefers-reduced-motion: reduce)").matches&&localStorage.getItem("jh_tkp")!=="0")}catch(e){}
function tickItems(){const I=[];if(BRK)I.push({k:BRK.ty.lab,t:BRK.title+(BRK.text?" — "+BRK.text:""),c:"br"});
 (ARTS||[]).filter(a=>a.tk!==false).forEach(a=>I.push({k:a.rub||"Notizie",t:a.title,a:a.id}));
 try{(LIB||[]).filter(it=>it.on&&it.vid&&/news/.test(it.f)).slice(-6).reverse().forEach(it=>I.push({k:"Servizio",t:it.title}))}catch(e){}
 I.push(...wxItems());
 try{const s=slot();for(let j=(s.i|0)+1;j<PAL.length;j++){const q=PAL[j];if(q&&q[1]&&!isSpot(q)){I.push({k:"A seguire",t:q[0]+" · "+String(q[1]).replace(/^🎄\s*/,""),c:"nx"});break}}}catch(e){}
 if(I.length<2)I.push({k:"JH NEWS",t:"L'informazione di JH STUDIOS, 24 ore su 24"});return I}
function tickClock(){const el=tv.querySelector(".ntk time");if(!el)return;const d=new Date();el.textContent=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
 const w=tv.querySelector(".ntkw");if(w)w.textContent=WX&&WX[0]?`${WX[0].t}° ${WX[0].n}`:""}
setInterval(()=>{const h=tv.querySelector(".ntkh");if(h&&WX&&WX.length)h.classList.toggle("sw")},7000);
function tickMount(){try{if(CH!=="news"||!tv.classList.contains("yt")||tv.classList.contains("mini")){tv.classList.remove("tk");return}
 let el=tv.querySelector(".ntk");const I=tickItems();const sig=JSON.stringify(I);
 if(!el){el=document.createElement("div");el.className="ntk";el.setAttribute("role","region");el.setAttribute("aria-label","Notizie in scorrimento di JH NEWS");
  el.innerHTML=`<div class="ntkh"><b>JH NEWS</b><span class="ntkt"><time></time><span class="ntkw"></span></span></div><div class="ntkv"><div class="ntkr"></div></div><button type="button" class="ntkp" data-tkp="1"></button>`;tv.appendChild(el);TKSIG=""}
 tv.classList.add("tk");tickClock();
 if(sig!==TKSIG){TKSIG=sig;const h=I.map(x=>`<span class="ntki${x.c?" "+x.c:""}">${x.k?`<em>${esc(x.k)}</em>`:""}${x.h||esc(x.t)}</span>`).join("");const r=el.querySelector(".ntkr");
  r.innerHTML=`<div class="ntks">${h}</div><div class="ntks" aria-hidden="true">${h}</div>`;el.querySelector(".ntkv").setAttribute("aria-label",I.map(x=>x.k+": "+x.t).join(". "));
  requestAnimationFrame(()=>{const w=r.firstChild.scrollWidth||1200;r.style.setProperty("--tkd",Math.max(18,Math.round(w/75))+"s")})}
 el.classList.toggle("paused",tkPaused);const b=el.querySelector(".ntkp");b.textContent=tkPaused?"▶":"❚❚";b.setAttribute("aria-label",tkPaused?"Fai scorrere le notizie":"Ferma lo scorrimento delle notizie");b.setAttribute("aria-pressed",String(tkPaused))}catch(e){}}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest(".ntk");if(!t)return;e.stopPropagation();tkPaused=!tkPaused;try{localStorage.setItem("jh_tkp",tkPaused?"1":"0")}catch(err){}tickMount()},true);
setInterval(()=>{tickClock();tickMount()},15000);

/* ===== Logo di rete: JH TV Animated, animazione periodica del logo nella barra ===== */
let BUGANI=10,bugLast=Date.now(),bugPend=false,bugKey="";try{const v=localStorage.getItem("jh_buga");if(v!=null&&v!=="")BUGANI=+v}catch(e){}
function bugAnim(){const b=document.querySelector(".tv.yt:not(.mini) .pctl .jhb");if(!b||document.hidden)return false;
 const r=b.getBoundingClientRect();if(!r.width||!r.height||r.bottom<0||r.top>innerHeight)return false;if(b.classList.contains("ani"))return true;
 let l=b.querySelector(".jhba");if(!l){l=document.createElement("span");l.className="jhba";l.setAttribute("aria-hidden","true");b.appendChild(l)}
 const d=new Date(),hm=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
 l.innerHTML=`<em>${esc(CHS[CH].name)}</em><em class="jhbclk">${hm}</em>`;void b.offsetWidth;b.classList.add("ani");bugLast=Date.now();bugPend=false;
 setTimeout(()=>b.classList.remove("ani"),5000);return true}
function bugNew(p){const k=p?(p[3]||"")+"|"+p[0]+"|"+p[1]:"";if(k===bugKey)return;bugKey=k;if(BUGANI>0)setTimeout(()=>{bugPend=true;bugAnim()},2500)}
setInterval(()=>{if(!(BUGANI>0))return;const now=Date.now(),d=new Date();if((d.getMinutes()===0&&now-bugLast>90e3)||now-bugLast>=BUGANI*60e3)bugPend=true;if(bugPend)bugAnim()},4000);
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest(".pctl .jhb"))bugAnim()});

/* ===== JH NEWS: articoli della redazione (foglio «Notizie») trasmessi come servizi grafici ===== */
let ARTS=[],ARTSIG="";
const artQuando=s=>{const m=String(s||"").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})\D+(\d{1,2})[:.](\d{2})/);return m?new Date(+m[3],+m[2]-1,+m[1],+m[4],+m[5]).getTime():0};
function artParse(body){const L=String(body||"").replace(/\r/g,"").split("\n");const B=[];let para=[],list=null,table=null;
 const flush=()=>{if(para.length){B.push({k:"p",t:para.join(" ")});para=[]}if(list){B.push({k:"ul",items:list});list=null}if(table){B.push({k:"tb",rows:table});table=null}};
 for(let i=0;i<L.length;i++){const l=L[i].trim();if(!l){flush();continue}
  if(/^[-•]\s+/.test(l)){if(para.length||table){const pl=list;list=null;flush();list=pl}(list=list||[]).push(l.replace(/^[-•]\s+/,""));continue}
  if(l.includes("|")&&(l.match(/\|/g)||[]).length>=1&&!/^JH NEWS\s*\|/i.test(l)){if(para.length||list){const tb=table;table=null;flush();table=tb}(table=table||[]).push(l.split("|").map(x=>x.trim()));continue}
  if(/^JH NEWS\s*\|/i.test(l))continue;
  const next=(L[i+1]||"").trim();if(l.length<70&&!/[.!?:;,]$/.test(l)&&!next.startsWith("-")&&!para.length&&!list&&!table){flush();B.push({k:"h",t:l});continue}
  if(list||table)flush();para.push(l)}flush();return B}
function artPages(a){const P=[{k:"title",d:9}];let cur=null;const push=()=>{if(cur){cur.d=Math.min(16,Math.max(8,Math.round(cur.len/22)));P.push(cur);cur=null}};
 a.blocks.forEach(b=>{if(b.k==="h"){push();cur={k:"text",h:b.t,ps:[],len:40};return}
  if(b.k==="p"){if(!cur||cur.len+b.t.length>330){push();cur={k:"text",h:cur&&cur.h&&!cur.ps.length?cur.h:"",ps:[],len:0}}cur.ps.push(b.t);cur.len+=b.t.length;return}
  if(b.k==="ul"){push();for(let i=0;i<b.items.length;i+=10)P.push({k:"list",h:(a.blocks[a.blocks.indexOf(b)-1]||{}).k==="h"?a.blocks[a.blocks.indexOf(b)-1].t:"",items:b.items.slice(i,i+10),d:14});return}
  if(b.k==="tb"){push();const head=b.rows[0],rows=b.rows.slice(1);const hh=(a.blocks[a.blocks.indexOf(b)-1]||{}).k==="h"?a.blocks[a.blocks.indexOf(b)-1].t:"";for(let i=0;i<rows.length;i+=10)P.push({k:"table",h:hh,head,rows:rows.slice(i,i+10),d:13});return}});
 push();P.forEach(pg=>{if(pg.k==="text"&&!pg.ps.length&&pg.h){pg.k="text"}});
 const cleaned=P.filter(pg=>!(pg.k==="text"&&!pg.ps.length));cleaned.push({k:"end",d:7});return cleaned}
async function loadArticles(){try{const r=await fetch("https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet=Notizie&headers=1&t="+Date.now());if(!r.ok)return;const t=await r.text();if(/^\s*</.test(t))return;
 const rows=parseCSV(t).slice(1);const now=Date.now();const A=[];rows.forEach((r,i)=>{const on=/^s[iì]/i.test(String(r[0]||"").trim());const title=String(r[3]||"").trim();if(!on||!title||/smentit|da verificare/i.test(String(r[10]||"")))return;
  const m=String(r[7]||"").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\D+(\d{1,2})[:.](\d{2}))?/);if(m&&now>new Date(+m[3],+m[2]-1,+m[1],m[4]?+m[4]:23,m[5]?+m[5]:59).getTime())return;
  const a={id:String(i+2),date:String(r[1]||"").trim(),rub:String(r[2]||"").trim()||"Notizie",title,sum:String(r[4]||"").trim(),body:String(r[5]||""),firma:String(r[6]||"").trim()||"Redazione JH NEWS",src:String(r[8]||"").trim(),link:String(r[9]||"").trim(),image:String(r[15]||"").trim(),at:artQuando(r[12]),exp:m?new Date(+m[3],+m[2]-1,+m[1],m[4]?+m[4]:23,m[5]?+m[5]:59).getTime():0,ver:/^verificat/i.test(String(r[10]||"")),tk:!/^no$/i.test(String(r[13]||"").trim())};a.blocks=artParse(a.body);a.pages=artPages(a);a.dur=a.pages.reduce((x,pg)=>x+pg.d,0);A.push(a)});
 try{const CRN=(CRV.news||[]).slice().sort((x,y)=>x.ts-y.ts);const hide=new Set(CRN.filter(x=>x.sid).map(x=>String(x.sid)));for(let k=A.length-1;k>=0;k--)if(hide.has(A[k].id))A.splice(k,1);
  CRN.filter(x=>!x.arch&&x.ver&&x.title&&!(x.exp&&now>x.exp)).forEach(x=>{const a={id:"cr-"+x.id,date:new Date(x.ts).toLocaleDateString("it-IT",{day:"numeric",month:"long",year:"numeric"}),rub:x.rub||"Notizie",title:x.title,sum:x.sum||"",body:x.body||x.sum||"",firma:x.firma||"Redazione JH NEWS",src:x.src||"",ver:true,tk:x.tk!==false};a.blocks=artParse(a.body);a.pages=artPages(a);a.dur=a.pages.reduce((q,pg)=>q+pg.d,0);A.push(a)})}catch(e){}
 const sig=JSON.stringify(A.map(a=>[a.id,a.title,a.sum,a.body,a.date,a.image,a.dur,a.ver]));if(sig===ARTSIG)return;ARTSIG=sig;ARTS=A;Object.keys(AUTO_CACHE).forEach(k=>{if(k.startsWith("news|"))delete AUTO_CACHE[k]});
 try{refreshPal();renderPal();if(mode==="tg"&&!tv.querySelector("video"))tgPlay(slot())}catch(e){}renderNewsHome()}catch(e){}}
setInterval(loadArticles,60000);loadArticles();window.__jhnews={arts:()=>ARTS};
function artPageHTML(a,pg){const h=pg.h?`<h3>${esc(pg.h)}</h3>`:"";
 if(pg.k==="title")return`<div class="anp at"><span class="arub">${esc(a.rub.toUpperCase())}</span><h2>${esc(a.title)}</h2>${a.sum?`<p class="asum">${esc(a.sum)}</p>`:""}<small>${esc(a.date)}</small></div>`;
 if(pg.k==="text")return`<div class="anp">${h}${pg.ps.map(x=>`<p>${esc(x)}</p>`).join("")}</div>`;
 if(pg.k==="list")return`<div class="anp">${h}<ul class="alist">${pg.items.map(x=>{const m=x.match(/^(.*?)\s+(\d+\s*[-–]\s*\d+)$/);return m?`<li><span>${esc(m[1])}</span><b>${esc(m[2])}</b></li>`:`<li><span>${esc(x)}</span></li>`}).join("")}</ul></div>`;
 if(pg.k==="table")return`<div class="anp">${h}<table class="atab"><thead><tr>${pg.head.map(x=>`<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${pg.rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
 return`<div class="anp aend"><img src="${BUG}" alt=""><b>${esc(a.firma)}</b><p>Dite la vostra nella Community di JH</p></div>`}
let artT=null;
function artPlay(s){killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");const id=String(s.p[4]).slice(4);const a=ARTS.find(x=>x.id===id);if(!a){mode="prog";filler();return}
 mode="article";curKey=s.key;label(s);let off=Math.max(0,s.off||0);let k=0;while(k<a.pages.length-1&&off>=a.pages[k].d){off-=a.pages[k].d;k++}
 tv.innerHTML=`<div class="art nw" role="region" aria-label="JH NEWS: ${esc(a.title)}"><div class="artbg"></div><div class="arthd"><img src="${BUG}" alt="">${CH==="news"?"":`<span class="artlab">JH NEWS</span>`}<span class="artrub">${esc(a.rub)}</span><span class="artclk"></span></div><div class="artbody"></div><div class="artft"><span class="artttl">${esc(a.title)}${a.src?` <small class="artsrc">· Fonte: ${esc(a.src)}</small>`:""}</span><span class="artpg"></span></div><div class="idbar"><i></i></div></div>${sndBtn()}`;updNow();
 const show=()=>{if(mode!=="article")return;const pg=a.pages[k];const box=tv.querySelector(".artbody");if(!box)return;box.innerHTML=artPageHTML(a,pg);tv.querySelector(".artpg").textContent=(k+1)+" / "+a.pages.length;
  const bar=tv.querySelector(".idbar i");bar.style.animation="none";void bar.offsetWidth;bar.style.animation=`idbar ${pg.d}s linear both`;const d=new Date();tv.querySelector(".artclk").textContent=hhmm(d.getHours()*60+d.getMinutes());
  clearTimeout(artT);artT=setTimeout(()=>{k++;if(k>=a.pages.length){mode="prog";const n=slot();if(n.key!==s.key)transition();else filler();return}show()},(k===0&&off?Math.max(2,pg.d-off):pg.d)*1000)};show()}
/* ===== JH NEWS: grafiche mandate in onda dalla Control Room (scheda «Grafiche») ===== */
let GFXSEEN=0,gfxT=null,GFXCUR=0;try{GFXSEEN=+localStorage.getItem("jh_gfx")||0}catch(e){}
function crGfx(v){if(CH!=="news")return;const g=v.onair;if(!g){if(mode==="gfx")gfxEnd();return}const left=g.ts+(+g.dur||12)*1000-Date.now();if(g.ts===GFXCUR||left<1500||g.ts<=GFXSEEN)return;
 GFXSEEN=g.ts;try{localStorage.setItem("jh_gfx",String(g.ts))}catch(e){}if(!playing||!window.JHGFX||tv.classList.contains("mini"))return;gfxPlay(g,left,g.ts)}
function crInit(){if(!window.JHCR){setTimeout(crInit,500);return}JHCR.start(v=>{const sN=JSON.stringify(CRV.news.map(x=>[x.id,x.ts])),sL=JSON.stringify(CRV.live.map(x=>[x.id,x.ts])),sB=CRV.breaking?CRV.breaking.ts:0;CRV=v;
 if(JSON.stringify(v.news.map(x=>[x.id,x.ts]))!==sN)loadArticles();
 if(JSON.stringify(v.live.map(x=>[x.id,x.ts]))!==sL){try{refreshPal();renderPal()}catch(e){}}
 if((v.breaking?v.breaking.ts:0)!==sB)loadBreaking();
 crGfx(v)})}
setTimeout(crInit,800);
function gfxPlay(g,ms,ts){killPlayer();clearTimeout(gfxT);mode="gfx";GFXCUR=ts;tv.classList.remove("yt","hasbrk");tv.innerHTML=`<div class="gxw"></div>${sndBtn()}`;JHGFX.mount(tv.querySelector(".gxw"),g,ms);updNow();gfxT=setTimeout(gfxEnd,ms)}
function gfxEnd(){clearTimeout(gfxT);GFXCUR=0;if(mode!=="gfx")return;mode="prog";prog()}

/* Home di JH NEWS: le ultime notizie da leggere */
function renderNewsHome(){const sec=document.getElementById("newsh");if(!sec)return;if(CH!=="news"||!ARTS.length){sec.hidden=true;return}sec.hidden=false;
 sec.querySelector(".nwlist").innerHTML=ARTS.slice().reverse().map(a=>`<article class="nwa"><button type="button" class="nwh" data-art="${esc(a.id)}" aria-expanded="false"><span class="arub">${esc(a.rub)}</span><b>${esc(a.title)}</b>${a.sum?`<span class="nws">${esc(a.sum)}</span>`:""}<small>${esc(a.date)} · ${esc(a.firma)}</small></button><div class="nwbody" hidden>${a.blocks.map(b=>b.k==="h"?`<h4>${esc(b.t)}</h4>`:b.k==="p"?`<p>${esc(b.t)}</p>`:b.k==="ul"?`<ul>${b.items.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:`<div class="nwtw"><table class="atab"><thead><tr>${b.rows[0].map(x=>`<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${b.rows.slice(1).map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`).join("")}<p class="nwf">${esc(a.firma)}</p></div></article>`).join("")}
document.addEventListener("click",e=>{const b=e.target.closest("#newsh [data-art]");if(!b)return;const body=b.nextElementSibling;const open=body.hidden;body.hidden=!open;b.setAttribute("aria-expanded",open)});
function chain(list,end){const step=k=>k<list.length?clip(list[k][0],()=>step(k+1),list[k][1],list[k][2]):end();step(0)}
// --- Promo della prima serata ---
function primeTonight(){try{const n=new Date(),m=n.getHours()*60+n.getMinutes();const p=primeTime(PAL.filter(x=>x[5]>=0));return p&&p[5]>m&&p[5]<1440?p:null}catch(e){return null}}
let promoAt=0;
/* ===== Identità grafica: Prima serata, promozione degli appuntamenti serali ===== */
function promoDue(){try{const T=tonight(CH);if(!T||T.day||T.live)return null;const s=slot();if(isPrime(s.p)||isSpot(s.p))return null;const n=new Date(),m=n.getHours()*60+n.getMinutes();if(m<600)return null;return Date.now()-promoAt>45*60000?T:null}catch(e){return null}}
function psHTML(T){const it=T.it,q=T.q;const st=hhmm(((q[5]%1440)+1440)%1440);const n=new Date(),m=n.getHours()*60+n.getMinutes();const L=Math.max(0,q[5]-m);
 const rel=L<60?"tra "+L+" min":"tra "+Math.floor(L/60)+" h"+(L%60?" "+L%60+" min":"");
 const t=String(it.title||q[1]).replace(/^(🎄|✝)\s*/,"");const meta=[it.gen,q[6]?Math.round(q[6]/60)+" min":"",it.tipo==="adulti"?"VM 14":""].filter(Boolean);
 let ss=null;try{ss=PAL.find(x=>/^Seconda serata/.test(x[2]||"")&&x[5]>q[5])}catch(e){}
 let O=null;try{O=tonight(CH2);if(O&&(O.day||O.live))O=null}catch(e){}
 const on=remHas(it.vid,T.at);
 return`<div class="idn ps${chCls()}" role="status" aria-live="polite" aria-label="Stasera in prima serata alle ${st}: ${esc(t)}">
 <div class="idbg" style="background-image:url(https://i.ytimg.com/vi/${esc(it.vid)}/hqdefault.jpg)"></div><div class="idsweep"></div>
 <div class="idtop"><img src="${BUG}" alt="JH TV"><span class="idlab"><i></i>STASERA</span><span class="idth">${esc(T.th||"In prima serata")}</span></div>
 <div class="psmain"><div class="pstime"><small>IN PRIMA SERATA</small><b>${st}</b><span>${rel}</span></div>
  <div class="idthumb"><img alt="" src="https://i.ytimg.com/vi/${esc(it.vid)}/mqdefault.jpg" onerror="this.parentNode.remove()"></div>
  <div class="idtxt"><h2>${esc(t)}</h2>${it.sub?`<p>${esc(it.sub)}</p>`:""}<div class="idmeta">${meta.map(x=>`<span${x==="VM 14"?' class="vm"':""}>${esc(x)}</span>`).join("")}</div>
  <button type="button" class="psrem${on?" on":""}" data-psrem="1" aria-pressed="${on}">${on?"🔔 Ti avviso io":"🔔 Ricordamelo"}</button></div></div>
 ${ss||O?`<div class="psmore">${ss?`<span><small>SECONDA SERATA</small><b><time>${hhmm(((ss[5]%1440)+1440)%1440)}</time>${esc(String(ss[1]).replace(/^(🎄|✝)\s*/,""))}</b></span>`:""}${O?`<span class="o"><small>STASERA SU ${esc(CHS[CH2].name.toUpperCase())}</small><b><time>${hhmm(((O.q[5]%1440)+1440)%1440)}</time>${esc(String(O.it.title||O.q[1]).replace(/^(🎄|✝)\s*/,""))}</b></span>`:""}</div>`:""}
 <div class="idbar"><i></i></div></div>`}
let psCur=null;
function psPromo(T,after){killPlayer();mode="intro";tv.classList.remove("yt","hasbrk");psCur=T;const ms=8000;
 tv.innerHTML=psHTML(T)+`<button class="skip" data-skip="1">Salta ›</button>${sndBtn()}`;tv.querySelector(".idbar i").style.animationDuration=ms+"ms";updNow();
 let done=false;const go=()=>{if(done)return;done=true;clearTimeout(tm);psCur=null;after()};const tm=setTimeout(go,ms);skipFn=go}
function start(){playing=true;wake(true);if(CH==="crime"){intro=true;prog();return}if(editorialPause(slot().p)||String(slot().p[4]||"").startsWith("clip:hourly-")){intro=true;prog();return}if(isEditorialSpecial(new Date(),CH)){intro=true;prog();return}if(!intro){intro=true;const s0=slot();(isEvent(s0.p)&&s0.off<300?f=>evCount10(s0.p,()=>chain([["sigla_evento_speciale.mp4","Salta sigla ›"]],f)):f=>chain([[sigla(),"Salta sigla ›"]],f))(()=>ident(prog,true))}else prog()}
// Only the native YouTube iframe. No shield, custom control layer or JH bug.
async function crimeEmbedPlay(s){
 killPlayer();mode="prog";curKey=s.key;HOLD=null;tv.classList.add("yt","crime-embed");tv.classList.remove("hasbrk");label(s);
 tv.innerHTML='<div id="ytp"></div><div class="tvbug crm crime-player-mark" aria-hidden="true"><img src="logo-bug.png" alt=""><em>CRIME</em></div>';const epoch=++playerEpoch;
 const active=()=>playing&&CH==="crime"&&mode==="prog"&&curKey===s.key&&playerEpoch===epoch;
 const unavailable=()=>{if(!active())return;killPlayer();mode="filler";tv.classList.remove("yt","crime-embed");tv.innerHTML='<div class="idn crm" role="status"><div class="idmain"><div class="idtxt"><h2>Programma non disponibile nel player incorporato</h2><p><a href="https://www.youtube.com/watch?v='+encodeURIComponent(s.p[3])+'" target="_blank" rel="noopener noreferrer">Apri il video sul canale YouTube originale</a></p><p>Il palinsesto prosegue al prossimo programma.</p></div></div></div>';updNow()};
 try{await ytApi();if(!active())return;player=new YT.Player("ytp",{host:"https://www.youtube.com",videoId:s.p[3],width:"100%",height:"100%",playerVars:{autoplay:1,playsinline:1,controls:1,fs:1,start:Math.max(0,Math.floor(s.mediaOff||0)),mute:muted?1:0,hl:"it"},events:{onReady:e=>{if(!active())return;try{if(muted)e.target.mute();e.target.playVideo()}catch(err){}},onStateChange:e=>{if(e.data===0&&active()){if(slot().key!==s.key)transition();else crimeSlate(s)}},onError:unavailable}})}catch(e){unavailable()}
}
let SP2026_WAIT_TIMER=0;
async function prog(){
 if(typeof sp2026Waiting==="function"&&sp2026Waiting(CH)){
  clearTimeout(SP2026_WAIT_TIMER);if(mode!=="sp-wait"){killPlayer();mode="sp-wait";tv.classList.remove("yt","hasbrk");tv.innerHTML='<div class="talk-tv-error" role="status"><strong>JH TV</strong><h2>Aggiornamento palinsesto</h2><p>Attendi la conferma della programmazione.</p></div>'}
  SP2026_WAIT_TIMER=setTimeout(()=>{if(playing&&mode==="sp-wait")prog()},250);return;
 }
 clearTimeout(SP2026_WAIT_TIMER);const s0=slot();
 tv.classList.remove("crime-embed");if(CH==="crime"&&crimeEmbedOk(s0.p[3])&&!s0.gap){crimeEmbedPlay(s0);return}
 if(nativeOriginalIs(s0.p)&&!s0.gap){talkPlay(s0);return}if(tgIs(s0.p)&&!s0.gap){tgPlay(s0);return}if(isPromo(s0.p)&&!s0.gap){promoPlay(s0);return}const s=s0;if(s.p[4]===CRIME_SLATE){crimeSlate(s);return}if(s.p[4]===XMAS_SLATE||s.p[4]===FAITH_SLATE||s.p[4]===HOLIDAY_SLATE){xmasSlate(s);return}curKey=s.key;try{const d0=new Date();d0.setHours(0,0,0,0);HOLD=s.p&&s.p[6]&&!s.p[7]?{key:s.key,end:d0.getTime()+s.p[5]*60000+s.p[6]*1000}:null}catch(e){HOLD=null}if(s.gap){mode="prog";filler();return}if(String(s.p[4]||"").startsWith("art:")){artPlay(s);return}mode="prog";tv.classList.add("yt");label(s);
 tv.innerHTML=`<div id="ytp"><div class="svload" role="status"><div><div class="svdots" aria-hidden="true"><i></i><i></i><i></i></div><small>PROGRAMMA IN CARICAMENTO</small><b>${esc(String(s.p[1]||"").replace(/^(🎄|✝)\s*/,""))}</b></div></div></div><div class="shield" data-shield="1"></div><div class="tstrip" aria-hidden="true"><span class="tnum">${CHNUM[CH]}</span><span class="tsl"><i></i>IN DIRETTA</span><span class="tclk">${hhmm(new Date().getHours()*60+new Date().getMinutes())}</span><span class="tfas">${esc(fasciaName())}</span><span class="tfsnow"><small>ORA</small><b></b></span><span class="tfsnext"><small>A SEGUIRE</small><b></b></span><span class="tfsslp" hidden>🌙</span>${vmOf(s.p[3])?'<span class="vm" title="Programma per un pubblico adulto">VM 14</span>':""}</div><div class="tvbug${chCls()}" aria-hidden="true"><img src="${CH==="news"?NEWS_TV_BUG:BUG}" alt="">${CH!=="news"&&CHBADGE[CH]?`<em>${CHBADGE[CH]}</em>`:""}</div><img class="bug" src="${CH==="news"?NEWS_TV_BUG:BUG}" alt="">${CH==="azione"?'<span class="chbug">AZIONE</span>':CH==="avventura"?'<span class="chbug av">AVVENTURA</span>':""}
 <div class="pctl"><div class="ptl${s.p[3]&&!s.p[7]?"":" nos"}" data-tl="1" role="slider" aria-label="Avanzamento del programma" tabindex="-1"><span class="t0">${hhmm(Math.floor(((s.p[5]%1440)+1440)%1440))}</span><div class="tr"><i class="lv" style="width:${s.pct||0}%"></i><i class="ph" style="width:${s.pct||0}%"></i><b class="kn" style="left:${s.pct||0}%"></b></div><span class="t1">${esc(s.nextAt)}</span></div><button class="pbtn main" data-pp="1" aria-label="Pausa">❚❚</button><button class="lbadge" data-live="1" aria-label="Torna in diretta">● LIVE</button>${s.p[3]&&!s.p[7]?'<button class="pill" data-rs="1" aria-label="Guarda dall\'inizio"><span>↺</span><em>Dall\'inizio</em></button><button class="pbtn sk" data-sk="-30" aria-label="Indietro 30 secondi">−30</button><button class="pbtn sk" data-sk="30" aria-label="Avanti 30 secondi">+30</button>':""}
 <div class="ptxt"><b>${esc(s.p[1])}</b><small>${esc(s.p[2]||"JH TV")}</small></div><div class="pnext"><small>A SEGUIRE · ${esc(s.upAt)}</small><b>${esc(s.up[1])}</b></div>
 <button class="pbtn vmb${muted?" vmon":""}" data-vm="1" aria-label="${muted?"Attiva audio (M)":"Togli audio (M)"}">${muted?'🔇<span class="vmt">Attiva audio</span>':"🔊"}</button><input class="vol" type="range" min="0" max="100" value="${VOL}" aria-label="Volume" data-vol="1" style="--v:${VOL}%">
 <button class="pbtn cc${A11Y.cc?" on":""}" data-cc="1" aria-label="Sottotitoli" aria-pressed="${A11Y.cc}" title="Sottotitoli (C)">CC</button><button class="pbtn" data-guide="1" aria-label="Guida TV" title="Guida TV (G)">☰</button>${bugHTML(s.p)}<button class="pbtn fsz" data-zapb="1" aria-label="Cambia canale" title="Cambia canale (Pagina su/giù)">⇅</button><button class="pbtn fsi" data-fsinfo="1" aria-label="Info programma" title="Info (I)">ⓘ</button><button class="pbtn" data-pfs="1" aria-label="Schermo intero">⛶</button></div>${mini}${sndBtn()}`;bugNew(s.p);tickMount();drawBrk();showUI();try{fsInfo();if(isFS())fsState()}catch(e){}try{fsWake();cleanHint()}catch(e){}
 const pendingEpoch=++playerEpoch;await ytApi();if(mode!=="prog"||curKey!==s.key||playerEpoch!==pendingEpoch)return;killPlayer();
 const vid=s.p[3];const pv={autoplay:1,playsinline:1,rel:0,modestbranding:1,controls:0,disablekb:1,fs:0,iv_load_policy:3,cc_load_policy:A11Y.cc?1:0,cc_lang_pref:"it",hl:"it",mute:muted?1:0};
 const live=!!s.p[7];const plist=vid?"":(s.p[4]&&s.p[4]!==JH_DEFAULT?s.p[4]:JH_LIST);if(vid){if(!live)pv.start=(isSpot(s.p)&&s.off<25)?0:s.mediaOff}else{pv.listType="playlist";pv.list=plist;pv.index=plSlot()%JH_COUNT;pv.loop=1}
 const myKey=s.key,myEpoch=playerEpoch;const active=()=>playing&&mode==="prog"&&curKey===myKey&&playerEpoch===myEpoch;let errs=0,started=false,ready=false;
 watchdogPlaylistReady(myKey,plist,myEpoch,()=>ready);
 player=new YT.Player("ytp",{host:vid?"https://www.youtube-nocookie.com":"https://www.youtube.com",width:"100%",height:"100%",videoId:vid||undefined,playerVars:pv,events:{
  onReady:e=>{if(!active())return;ready=true;try{if(!muted)e.target.setVolume(VOL)}catch(err){}if(vid){const d=e.target.getDuration();if(vid===SPOT.vid&&d>5){try{if(Math.abs(d-spotDur())>1){localStorage.setItem("jh_spot_dur",String(Math.round(d)))}}catch(err){}}if(!live&&d&&s.mediaOff>=d-3){gapOrList(myKey);return}try{e.target.playVideo()}catch(err){}}
   else{try{const pl0=e.target.getPlaylist();if(!pl0||!pl0.length)e.target.loadPlaylist({list:plist,listType:"playlist",index:plSlot()%JH_COUNT,startSeconds:0});else e.target.playVideo()}catch(err){}
    let tries=0;const fix=()=>{if(!active())return;try{const pl=e.target.getPlaylist();if(pl&&pl.length){if(plist===JH_LIST)JH_COUNT=pl.length;const want=plSlot()%pl.length;if(e.target.getPlaylistIndex()!==want)e.target.playVideoAt(want);e.target.setLoop(true)}else if(++tries<12)setTimeout(fix,800)}catch(err){}};setTimeout(fix,1200)}
   watchdog(myKey,plist,myEpoch)},
  onStateChange:e=>{if(!active())return;if(e.data===1)started=true;if(e.data===0&&vid)gapOrList(myKey);syncPP();if(e.data!==1)fsWake();else if(!tv.classList.contains("idle"))fsWake()},
  onError:e=>{if(!active())return;if(plist&&++errs<6){try{player.nextVideo()}catch(err){}return}if(plist&&plist!==JH_LIST){fallbackList(myKey);return}if(vid&&!live){stuck("",[100,101,150].includes(Number(e?.data)));return}filler()}}})}
/* Se un video non parte o finisce prima del previsto, riparte la playlist JH TV fino al programma successivo */
function gapOrList(key){const s=slot();if(mode==="prog"&&!String(key||"").includes(SPOT.vid)&&s.key!==key&&!s.gap){transition();return}if(mode==="prog"&&String(key||"").includes(SPOT.vid)){adBumper("close",()=>{mode="prog";const n=slot();if(n.gap||isSpot(n.p))filler();else transition()});return}filler()}
async function listFallback(key,why){if(mode!=="prog"||curKey!==key)return;killPlayer();if(!document.getElementById("ytp"))tv.insertAdjacentHTML("afterbegin",'<div id="ytp"></div>');
 const sm=tv.querySelector(".ptxt small");if(sm&&why)sm.textContent=why;tv.querySelectorAll(".pill,.pbtn.sk").forEach(b=>b.hidden=true);const tl=tv.querySelector(".ptl");if(tl)tl.classList.add("nos");
 await ytApi();if(mode!=="prog"||curKey!==key)return;let errs=0;
 player=new YT.Player("ytp",{host:"https://www.youtube.com",width:"100%",height:"100%",playerVars:{autoplay:1,playsinline:1,rel:0,modestbranding:1,controls:0,disablekb:1,fs:0,iv_load_policy:3,cc_load_policy:A11Y.cc?1:0,cc_lang_pref:"it",hl:"it",mute:muted?1:0,listType:"playlist",list:JH_LIST,index:plSlot()%JH_COUNT,loop:1},events:{
  onReady:e=>{try{const pl=e.target.getPlaylist();if(!pl||!pl.length)e.target.loadPlaylist({list:JH_LIST,listType:"playlist",index:plSlot()%JH_COUNT});else e.target.playVideo()}catch(err){}watchdog(key,JH_LIST)},
  onStateChange:()=>syncPP(),onError:()=>{if(++errs<6){try{player.nextVideo()}catch(err){}}else stuck(JH_LIST)}}})}
try{new MutationObserver(()=>{box.classList.toggle("ytbox",tv.classList.contains("yt"))}).observe(tv,{attributes:true,attributeFilter:["class"]})}catch(e){}
function vmOf(vid){try{if(!vid||!LIB)return false;const it=LIB.find(x=>x.vid===vid);return !!(it&&it.tipo==="adulti")}catch(e){return false}}
function tlTick(){const tl=tv.querySelector(".ptl");if(!tl)return;const s=slot();if(s.gap)return;let lv=s.pct||0,ph=lv;
if(s.p[3]&&!s.p[7]&&player&&player.getCurrentTime&&s.key===curKey){try{const D=s.p[6]||player.getDuration()||1;lv=Math.min(100,s.off/D*100);ph=Math.min(lv,Math.max(0,player.getCurrentTime()-tgOffset(s.p))/D*100)}catch(e){}}
 tl.querySelector(".lv").style.width=lv+"%";tl.querySelector(".ph").style.width=ph+"%";tl.querySelector(".kn").style.left=ph+"%";tl.classList.toggle("shift",lv-ph>.4)}
setInterval(()=>{if(mode==="prog")tlTick()},1000);
function fasciaName(){const d=new Date(),g=d.getDay(),n=d.getHours()*60+d.getMinutes();if(isEditorialSpecial(d,CH))return specialName(d,CH);if(CH==="crime")return "JH Crime · Programmazione in avvio";if(CH==="commedia")return n>=1350||n<420?"JH Commedia · Seconda serata":n>=1260?"JH Commedia · Prima serata":"JH Commedia";if(CH==="animazione")return n>=1350||n<420?"JH Animazione · Seconda serata":n>=1260?"JH Animazione · Prima serata":"JH Animazione";if(CH==="avventura")return n>=1350||n<420?"JH Avventura · Seconda serata":n>=1260?"JH Avventura · Prima serata":"JH Avventura";if(CH==="azione")return n>=1350||n<420?"JH Azione · Seconda serata":n>=1260?"JH Azione · Prima serata":"JH Azione";if(CH==="news")return n<420?"JH NEWS · Notte":n<720?"JH NEWS · Mattina":n<1140?"JH NEWS · Pomeriggio":"JH NEWS · Sera";if(n<420||n>=1410)return"Notte · Repliche";
 if(g===0)return"Domenica · Fede";if(jhCinemaDay(d)){const p=PAL.length?slot().p:null,it=p&&(LIB||[]).find(x=>x.vid===p[3]);return it?.cats?.[0]?"JH TV · "+it.cats[0]:"JH TV · Cinema e Originals"}if(g===6)return"Sabato nerd e fantasy";
 return n<720?"Ragazzi e giovani":n<900?"Film fantasy":n<1200?"Documentari e report":"Prima serata · Film"}
setInterval(()=>{if(mode!=="prog"||!tv.classList.contains("yt"))return;const d=new Date();const c=tv.querySelector(".tclk");if(c)c.textContent=hhmm(d.getHours()*60+d.getMinutes());
 const f=tv.querySelector(".tfas");if(f)f.textContent=fasciaName();const s=slot();const pr=tv.querySelector(".pprog i");if(pr&&!s.gap)pr.style.width=s.pct+"%";
 const nx=tv.querySelector(".pnext");if(nx&&s.next){const t=s.up[1],k=s.upAt+t;if(nx.dataset.k!==k){nx.dataset.k=k;nx.innerHTML="<small>A SEGUIRE · "+esc(s.upAt)+"</small><b>"+esc(t)+"</b>"}}},1000);
