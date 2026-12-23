// ================= MODALITÀ TV (Smart TV e telecomando) =================
(function(){const ua=navigator.userAgent;const isTV=/SMART-TV|SmartTV|Tizen|Web0S|webOS|NetCast|HbbTV|BRAVIA|AFT[A-Z]|CrKey|GoogleTV|Android TV|AndroidTV|Viera|Hisense|VIDAA|Philips|TV Safari/i.test(ua)||/[?&]tv=1/.test(location.search);
 if(!isTV)return;document.documentElement.classList.add("tvmode");
 const focusables=()=>[...document.querySelectorAll('button:not([hidden]),a[href],[data-go],[tabindex="0"]')].filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(el).visibility!=="hidden"});
 function move(dir){const els=focusables();const cur=document.activeElement&&els.includes(document.activeElement)?document.activeElement:null;
  if(!cur){const g=tv.querySelector("[data-go],.pbtn,button");(g||els[0]).focus();return}
  const a=cur.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2;let best=null,bd=1e9;
  for(const el of els){if(el===cur)continue;const b=el.getBoundingClientRect(),bx=b.left+b.width/2,by=b.top+b.height/2,dx=bx-ax,dy=by-ay;
   const ok=dir==="right"?dx>8:dir==="left"?dx<-8:dir==="down"?dy>8:dy<-8;if(!ok)continue;
   const main=dir==="left"||dir==="right"?Math.abs(dx):Math.abs(dy),side=dir==="left"||dir==="right"?Math.abs(dy):Math.abs(dx);const d=main+side*2.5;if(d<bd){bd=d;best=el}}
  if(best){best.focus();best.scrollIntoView({block:"nearest",inline:"nearest"});const r=best.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)best.scrollIntoView({block:"center"})}}
 document.addEventListener("keydown",e=>{const k=e.key||"",c=e.keyCode;
  const map={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down",Left:"left",Right:"right",Up:"up",Down:"down"};const byCode={37:"left",38:"up",39:"right",40:"down"};
  const dir=map[k]||byCode[c];
  if(dir){if((mode==="prog"||mode==="filler")&&tvFocus()){if(dir==="up"){e.preventDefault();openGuide();return}if(dir==="down"&&tv.querySelector(".tvg")){e.preventDefault();closeGuide();return}}
   e.preventDefault();e.stopImmediatePropagation();move(dir);showUI&&showUI();return}
  if(k==="Enter"||c===13){const el=document.activeElement;if(el&&el!==document.body){e.preventDefault();el.click()}return}
  if(k==="MediaPlayPause"||c===10252||c===415||c===19){e.preventDefault();try{isPlaying()?player.pauseVideo():player.playVideo()}catch(err){}}
  if(k==="Back"||k==="GoBack"||c===10009||c===461){if(tv.querySelector(".tvg")){e.preventDefault();closeGuide()}}},true);
 setTimeout(()=>{const g=tv.querySelector("[data-go]");if(g)g.focus()},1500);
})();

/* ===== Guida TV v2: In onda adesso, Stasera in TV, I miei promemoria, vista Elenco/Griglia ===== */
let GV="";try{GV=localStorage.getItem("jh_gview")||""}catch(e){}
if(innerWidth<=760)GV="list";/* sul telefono solo l'elenco: la griglia non ci sta */else if(GV!=="list"&&GV!=="grid")GV=innerWidth>=1051?"grid":"list";
function gvSet(v){GV=v;try{localStorage.setItem("jh_gview",v)}catch(e){}const sec=document.getElementById("jhtv");sec.dataset.gv=v;document.querySelectorAll("#gview [data-gv]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.gv===v)))}
function gOn(ch){try{const L=buildToday(null,ch);if(!L.length)return null;const E=epgEnds(L);const n=new Date(),m=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;
 let j=L.findIndex((q,k)=>q[5]<=m&&E[k]>m&&!isSpot(q));let soon=false;if(j<0){j=L.findIndex(q=>q[5]>m&&!isSpot(q));if(j<0)return null;soon=true}
 const q=L[j];const pct=soon?0:Math.min(100,Math.max(0,(m-q[5])/(E[j]-q[5])*100));let nx=L.slice(j+1).find(p=>!isSpot(p)&&p[1]);if(!nx)try{nx=buildToday(epgDay(1),ch).find(p=>!isSpot(p)&&p[1]&&p[5]>=0)}catch(e){}/* dopo mezzanotte: il primo di domani */return{ch,j,q,soon,pct,nx,end:E[j],left:soon?Math.round(q[5]-m):Math.max(1,Math.round(E[j]-m))}}catch(e){return null}}
function gTitle(p){return String(p[1]).replace(/^🎄\s*/,"")}
function gNow(){const box=document.getElementById("gnow");if(!box)return;const ord=[CH].concat(CHORD.filter(c=>c!==CH));
 box.innerHTML=ord.map(ch=>{const o=gOn(ch);if(!o)return"";const q=o.q;const cls=chCls(ch).trim();
  return`<div class="gn ${cls}${o.soon?" soon":""}" role="listitem"><button type="button" class="gnb" data-gnd="${ch}" data-gnj="${o.j}">${q[3]?`<img alt="" loading="lazy" src="https://i.ytimg.com/vi/${esc(q[3])}/mqdefault.jpg" onerror="this.remove()">`:""}<span class="gnc"><em>${CHNUM[ch]}</em>${esc(CHS[ch].name)}</span>${o.soon?"":`<span class="gnl"><i></i>IN ONDA</span>`}<span class="gnt"><small>${o.soon?"Tra "+(o.left<60?o.left+" min":Math.floor(o.left/60)+" h "+String(o.left%60).padStart(2,"0")+" min")+" · "+hhmm(Math.floor(((q[5]%1440)+1440)%1440)):"Fino alle "+hhmm(Math.floor(((o.end%1440)+1440)%1440))+" · "+o.left+" min"}</small><b>${esc(gTitle(q))}</b>${o.nx?`<small class="gnx">Poi ${hhmm(Math.floor(((o.nx[5]%1440)+1440)%1440))} · ${esc(gTitle(o.nx))}</small>`:""}</span>${o.soon?"":`<i class="gnp"><u style="width:${o.pct.toFixed(1)}%"></u></i>`}</button>${o.soon?"":`<button type="button" class="gnw" data-gnw="${ch}" aria-label="Guarda ${esc(CHS[ch].name)}">${oaSvg("play")}</button>`}</div>`}).join("")}
function gPrime(){const box=document.getElementById("gprime");if(!box)return;const d0=new Date();d0.setDate(d0.getDate()+selDay);d0.setHours(12,0,0,0);const base=new Date(d0);base.setHours(0,0,0,0);const now=Date.now();const R=[];
 CHORD.forEach(ch=>{let L=[];try{L=ch===CH&&selDay===0?PAL:buildToday(selDay>0?d0:null,ch)}catch(e){}const E=epgEnds(L);
  let best=-1;L.forEach((p,j)=>{if(isSpot(p)||p[5]<1170||p[5]>1380||!(p[6]>=3000))return;if(base.getTime()+E[j]*60000<now)return;if(best<0||Math.abs(p[5]-1230)<Math.abs(L[best][5]-1230))best=j});
  if(best>=0)R.push({ch,j:best,p:L[best],at:base.getTime()+L[best][5]*60000})});
 if(!R.length){box.hidden=true;return}R.sort((a,b)=>a.at-b.at);
 const lab=selDay===0?"Stasera in TV":selDay===1?"Domani sera in TV":"In prima serata · "+GGL[d0.getDay()];
 box.hidden=false;box.innerHTML=`<div class="gsh"><h3>${lab}</h3></div><div class="gpr">${R.map(r=>{const p=r.p,ron=remHas(p[3]||p[1],r.at),fut=r.at>now;
  return`<div class="gpc ${chCls(r.ch).trim()}"><button type="button" class="gpb" data-gpd="${r.ch}" data-gpj="${r.j}">${p[3]?`<img alt="" loading="lazy" src="https://i.ytimg.com/vi/${esc(p[3])}/mqdefault.jpg" onerror="this.remove()">`:""}<span class="gpt"><small>${hhmm(((p[5]%1440)+1440)%1440)} · ${CHNUM[r.ch]} ${esc(CHS[r.ch].name)}</small><b>${esc(gTitle(p))}</b></span></button>${fut?`<button type="button" class="gpbell${ron?" on":""}" data-gprem="${r.ch}|${r.j}|${r.at}" aria-pressed="${ron}" aria-label="${ron?"Togli promemoria":"Ricordamelo"}: ${esc(gTitle(p))}">${oaSvg(ron?"bellon":"bell")}</button>`:""}</div>`}).join("")}</div>`}
function gMine(){const box=document.getElementById("gmine");if(!box)return;const now=Date.now();const L=remList().filter(r=>r.at>now-600000).sort((a,b)=>a.at-b.at);if(!L.length){box.hidden=true;box.innerHTML="";return}
 const lab=at=>{const d=new Date(at),t=new Date();const k=Math.round((new Date(d).setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/864e5);return(k===0?"Oggi":k===1?"Domani":GGL[d.getDay()]+" "+d.getDate())+" · "+hhmm(d.getHours()*60+d.getMinutes())};
 box.hidden=false;box.innerHTML=`<div class="gsh"><h3>I miei promemoria</h3><span>${L.length} ${L.length===1?"programma":"programmi"} · ti avviso 5 minuti prima</span></div><div class="gmr">${L.map(r=>`<div class="gm"><span class="gmt"><small>${lab(r.at)}${r.ch&&CHS[r.ch]?" · "+esc(CHS[r.ch].name):""}</small><b>${esc(gTitle([0,r.t||"Programma"]))}</b></span><button type="button" data-gmx="${esc(r.vid)}|${r.at}" aria-label="Togli promemoria: ${esc(r.t||"")}">✕</button></div>`).join("")}</div>`}
function gExtras(){try{gNow()}catch(e){}try{gPrime()}catch(e){}try{gMine()}catch(e){}
 try{const n=new Date();document.getElementById("gclk").textContent=hhmm(n.getHours()*60+n.getMinutes());document.getElementById("gjump").hidden=selDay!==0;
  const sub=document.getElementById("gsub");["gnow","gnowh"].forEach(k=>{document.getElementById(k).hidden=selDay!==0});if(sub)sub.textContent=selDay===0?"Cosa c'è oggi sui 5 canali di JH TV.":"Palinsesto di "+(selDay===1?"domani":GGL[new Date(Date.now()+selDay*864e5).getDay()].toLowerCase())+": gli orari possono variare."}catch(e){}}
const _rpG=renderPal;renderPal=function(){_rpG.apply(this,arguments);gExtras()};
(()=>{const sec=document.getElementById("jhtv");
 sec.addEventListener("click",e=>{
  const gv=e.target.closest("#gview [data-gv]");if(gv){gvSet(gv.dataset.gv);return}
  const d=e.target.closest("[data-gnd]");if(d){epgDetail(d.dataset.gnd,0,+d.dataset.gnj);return}
  const w=e.target.closest("[data-gnw]");if(w){phGoLive(w.dataset.gnw);return}
  const pd=e.target.closest("[data-gpd]");if(pd){epgDetail(pd.dataset.gpd,selDay,+pd.dataset.gpj);return}
  const pr=e.target.closest("[data-gprem]");if(pr){const[ch,j,at]=pr.dataset.gprem.split("|");let L=[];try{const d0=new Date();d0.setDate(d0.getDate()+selDay);d0.setHours(12,0,0,0);L=ch===CH&&selDay===0?PAL:buildToday(selDay>0?d0:null,ch)}catch(err){}const p=L[+j];if(!p)return;const on=remToggle({vid:p[3]||p[1],at:+at,t:p[1],ch});pr.classList.toggle("on",on);pr.setAttribute("aria-pressed",on);try{hxSync()}catch(err){}renderPal();return}
  const mx=e.target.closest("[data-gmx]");if(mx){const[v,at]=mx.dataset.gmx.split("|");remSave(remList().filter(r=>!(String(r.vid)===v&&String(r.at)===at)));toast("Promemoria tolto");try{hxSync()}catch(err){}renderPal();return}
  if(e.target.closest("#gjump")){if(GV==="grid"){document.getElementById("egoto").click();return}const on=document.querySelector("#sl li.on")||[...document.querySelectorAll("#sl li[data-j]:not(.past)")][0];if(on){on.scrollIntoView({behavior:"smooth",block:"center"});on.classList.add("flash");setTimeout(()=>on.classList.remove("flash"),1700)}}
 });
 gvSet(GV);gExtras();setInterval(()=>{if(curPage==="jhtv"||!curPage)gExtras()},30000)})();
