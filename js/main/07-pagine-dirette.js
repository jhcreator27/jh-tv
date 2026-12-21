/* ===== Riprogetto 2026: pannello In onda + home a righe ===== */


/* ===== Pagine e menu: ogni sezione ha la sua pagina ===== */
const PAGES={home:{t:"Home",els:["#phome"]},profilo:{t:"Profilo",els:["#profilo"]},top:{t:"Diretta",els:[".herov2","#home"]},jhtv:{t:"Guida TV",els:["#jhtv"]},ondemand:{t:"On Demand",els:["#ondemand"]},originals:{t:"JH Originals",els:["#originals"]},apexframe:{t:"APEX FRAME · JH Originals",els:["#apexframe"]},rawffame:{t:"RAWFFAME · JH Originals",els:["#rawffame"]},community:{t:"Community",els:["#community"]},proponi:{t:"Proponi il tuo programma",els:["#proponi"]},chisiamo:{t:"Chi siamo",els:["#chisiamo"]},lavora:{t:"Lavora con noi",els:["#lavora"]},pubblicita:{t:"Pubblicità",els:["#pubblicita"]},legale:{t:"Note legali e diritti",els:["#legale"]}};
const PALIAS={film:"ondemand",replay:"ondemand",tv:"top",live:"top",diretta:"top","":"home",inizio:"home"};let curPage="";
function toLive(){if(curPage!=="top")location.hash="#top";setTimeout(()=>{try{box.scrollIntoView({behavior:"smooth",block:"center"})}catch(e){}},80)}
function route(){const h=decodeURIComponent((location.hash||"#home").slice(1));if(h==="messaggio")return;const gm=h.match(/^guarda\/([\w-]{11})/);if(gm)setTimeout(()=>wpWant(gm[1]),0);const pg=gm?"ondemand":PAGES[h]?h:(PALIAS[h]!=null?PALIAS[h]:"home");
 const changed=pg!==curPage;curPage=pg;document.body.dataset.page=pg;
 for(const k in PAGES)PAGES[k].els.forEach(sel=>{const el=document.querySelector(sel);if(el)el.classList.toggle("pgoff",k!==pg)});
 document.querySelectorAll("header#top .menu > a").forEach(a=>a.classList.toggle("cur",a.getAttribute("href")==="#"+pg));
 document.querySelectorAll(".dnav a").forEach(a=>{const on=a.dataset.pg===pg;a.classList.toggle("on",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
 document.querySelectorAll(".tabbar [data-tab]").forEach(b=>b.classList.toggle("on",b.dataset.tab===pg));
 document.body.classList.remove("hsearching");if(pg==="home"){setTimeout(()=>{phHH();phRender();if(changed)phRestore()},20)}if(pg==="profilo")setTimeout(renderProfile,20);if(pg==="ondemand")setTimeout(()=>{try{odRefresh3()}catch(e){}},20);
 document.title=(pg==="top"||pg==="home"?"":PAGES[pg].t+" · ")+(CH==="jhtv"?"JH TV":CHS[CH].name+" · JH TV");
 closeDrawer(true);if(changed&&pg!=="top"){window.scrollTo(0,0)}else if(changed){window.scrollTo(0,0)}
 if(pg==="jhtv"){epgTouched=false;setTimeout(()=>{try{renderPal()}catch(e){}},30)}}
/* ===== Dirette TV stile Pluto (14/12/2026): lista dei canali sotto il player, cambio canale istantaneo senza ricaricare la pagina ===== */
const CHCAT={jhtv:"Intrattenimento",azione:"Film",news:"Informazione",avventura:"Film",animazione:"Film"};
let chCat="tutti",chOpen="",chSig="";
const favCh=()=>{try{return JSON.parse(localStorage.getItem("jh_favch")||"[]")}catch(e){return[]}};
function favChToggle(c){const L=favCh();const i=L.indexOf(c);if(i>=0)L.splice(i,1);else L.push(c);try{localStorage.setItem("jh_favch",JSON.stringify(L))}catch(e){}return i<0}
/* cambia canale nella stessa pagina: il player passa subito al programma in onda sul nuovo canale, dal punto giusto del palinsesto */
function lastchGet(){try{const v=localStorage.getItem("jh_lastch");return v&&CHS[v]&&v!==CH?v:""}catch(e){return""}}
function lastchPaint(){const b=document.getElementById("lastch");if(!b)return;const l=lastchGet();b.hidden=!l;if(l){b.textContent="↩ Torna a "+CHS[l].name;b.dataset.ch=l}}
document.getElementById("lastch").addEventListener("click",e=>{const c=e.currentTarget.dataset.ch;if(c)chSwitch(c,true)});
function chSwitch(c,play){if(!CHS[c])return;if(c===CH){if(play&&!playing)start();return}
 try{localStorage.setItem("jh_lastch",CH)}catch(e){}
 CH=c;lastchPaint();CH2=CH==="jhtv"?"azione":"jhtv";CHNEXT=CHORD[(CHORD.indexOf(CH)+1)%CHORD.length];CH3=CHORD.find(x=>x!==CH&&x!==CH2)||"";CH4=CHORD.find(x=>x!==CH&&x!==CH2&&x!==CH3)||"";CH5=CHORD.find(x=>x!==CH&&x!==CH2&&x!==CH3&&x!==CH4)||"";
 const H=document.documentElement;CHORD.forEach(x=>H.classList.remove("ch-"+x));H.classList.add("ch-"+CH);
 document.querySelectorAll(".chsw a,.dch a").forEach(a=>{const on=a.dataset.ch===CH;a.classList.toggle("on",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
 const BL={jhtv:'JH TV <span>· la televisione di JH STUDIOS</span>',news:'JH NEWS <span>· l\'informazione di JH STUDIOS</span>',azione:'JH Azione <span>· il canale d\'azione di JH TV</span>',avventura:'JH Avventura <span>· il canale dell\'avventura di JH TV</span>',animazione:'JH Animazione <span>· il canale dell\'animazione di JH TV</span>'};
 const bl=document.querySelector(".brandline");if(bl)bl.innerHTML=BL[CH];const eh=document.querySelector("#jhtv .epgh h2");if(eh)eh.textContent="Il palinsesto di "+CHS[CH].name;
 try{const u=new URL(location.href);if(CH==="jhtv")u.searchParams.delete("ch");else u.searchParams.set("ch",CH);u.searchParams.delete("play");history.replaceState(null,"",u.pathname+u.search+u.hash)}catch(e){}
 document.title=(curPage&&curPage!=="top"&&curPage!=="home"&&PAGES[curPage]?PAGES[curPage].t+" · ":"")+(CH==="jhtv"?"JH TV":CHS[CH].name+" · JH TV");
 try{toast(CHNUM[CH]+" · "+CHS[CH].name)}catch(e){}
 HOLD=null;tdSig="";wkSig="";rowsSig="";const p=buildToday();if(p.length)PAL=p;
 [renderPal,renderOnAir,renderToday,renderWeek,renderProssimi,renderNewsHome,renderRows,loadWeather].forEach(f=>{try{f()}catch(e){}});
 if(playing){killPlayer();clearTimeout(promoT);curKey="";mode="prog";transition()}else{try{poster()}catch(e){}if(play)start()}
 try{updNow()}catch(e){}chSig="";chlRender()}
function chlRows(){const fav=favCh(),n=new Date(),m=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;
 return CHORD.map(c=>{const r=oaChNow(c);const q=r&&r.q;return{c,q,soon:r&&r.soon,pct:r?r.pct:0,end:r?r.end:0,rem:r?Math.max(0,Math.round(r.end-m)):0,fav:fav.includes(c),live:!!(q&&q[7])}})}
lastchPaint();
function chlRender(){const box=document.getElementById("chRows");if(!box||!LIB)return;const R=chlRows(),fav=favCh();
 /* categorie generate dai canali disponibili */
 const cats=[["tutti","Tutti i canali"]];if(fav.length)cats.push(["preferiti","Preferiti"]);if(R.some(x=>x.live))cats.push(["diretta","In diretta ora"]);[...new Set(CHORD.map(c=>CHCAT[c]))].forEach(k=>cats.push([k,k]));
 if(!cats.some(x=>x[0]===chCat))chCat="tutti";
 const ch=cats.map(([k,l])=>`<button type="button" role="tab" data-chcat="${esc(k)}" aria-selected="${k===chCat}" class="${k===chCat?"on":""}">${esc(l)}</button>`).join("");
 const cb=document.getElementById("chCats");if(cb.dataset.h!==ch){cb.dataset.h=ch;cb.innerHTML=ch}
 const L=R.filter(x=>chCat==="tutti"||(chCat==="preferiti"?x.fav:chCat==="diretta"?x.live:CHCAT[x.c]===chCat)).sort((a,b)=>chCat==="tutti"?(b.fav-a.fav)||(CHORD.indexOf(a.c)-CHORD.indexOf(b.c)):0);
 const sig=chCat+"|"+CH+"|"+playing+"|"+chOpen+"|"+L.map(x=>x.c+(x.q?x.q[1]+x.q[3]+x.q[5]:"")+x.fav+x.soon).join(",");
 if(sig===chSig){chlTick(R);return}chSig=sig;
 const ae=document.activeElement,fe=ae&&box.contains(ae)?[(ae.closest("[data-ch]")||{dataset:{}}).dataset.ch,ae.className]:null;
 box.innerHTML=L.length?L.map(x=>{const c=x.c,q=x.q,cur=c===CH,v=q&&q[3],t=q?oaClean(q[1]):CHS[c].sub;
  const nx=(()=>{try{const B=buildToday(null,c);const i=B.findIndex(p=>q&&p[5]===q[5]&&p[1]===q[1]);return B.slice(i+1).filter(p=>!isSpot(p)&&p[1]).slice(0,3)}catch(e){return[]}})();
  const od=v&&odFind(v);
  return`<li class="chr c-${c}${cur?" cur":""}" data-ch="${c}">
  <button type="button" class="chfav" data-chfav="${c}" aria-pressed="${x.fav}" aria-label="${x.fav?"Togli":"Aggiungi"} ${esc(CHS[c].name)} ${x.fav?"dai":"ai"} preferiti"><svg aria-hidden="true"><use href="#i-star"/></svg></button>
  <button type="button" class="chmain" data-chgo="${c}"${cur?' aria-current="true"':""}>${cur?`<span class="sr">${playing?"In riproduzione: ":"Canale selezionato: "}</span>`:""}
   <span class="chlg"><img src="logo-bug.png" alt="" width="40" height="40"><b>${CHNUM[c]}</b><small>${esc(CHBADGE[c]||"JH TV")}</small></span>
   <span class="chth${v?"":" noimg"}">${v?`<img alt="" loading="lazy" decoding="async" src="https://i.ytimg.com/vi/${esc(v)}/mqdefault.jpg" onload="this.classList.add('phok')">`:""}${cur&&playing?'<i class="cheq" aria-hidden="true"><b></b><b></b><b></b></i>':""}</span>
   <span class="chtx"><small class="chnm">${esc(CHS[c].name)}${x.live?' · <em class="chlv">LIVE</em>':""}</small><b>${esc(t)}</b><small class="chrm" data-rem="${c}">${x.soon?"Inizia alle "+hhmm(((q[5]%1440)+1440)%1440):x.live?"In diretta":x.rem+" min rimasti"}</small>${nx[0]?`<small class="chnx">Poi ${nx[0][0]} · ${esc(oaClean(nx[0][1]))}</small>`:""}<span class="chpb"><i data-pb="${c}" style="width:${Math.round(x.pct)}%"></i></span></span>
  </button>
  <button type="button" class="chinf" data-chinf="${c}" aria-expanded="${chOpen===c}" aria-controls="chx-${c}" aria-label="Informazioni su ${esc(t)}"><svg aria-hidden="true"><use href="#i-info"/></svg></button>
  <div class="chx" id="chx-${c}"${chOpen===c?"":" hidden"}>${q?`<p class="chxsub">${esc(q[2]||"")}</p><p class="chxt">${hhmm(((q[5]%1440)+1440)%1440)} – ${hhmm(((Math.round(x.end)%1440)+1440)%1440)}</p>`:""}
   ${nx.length?`<ol>${nx.map(p=>`<li><time>${p[0]}</time><span>${esc(oaClean(p[1]))}</span></li>`).join("")}</ol>`:""}
   <div class="chxb"><button type="button" class="chxgo" data-chgo="${c}"><svg aria-hidden="true"><use href="#i-play"/></svg>${cur&&playing?"Stai guardando":"Guarda ora"}</button>${od?`<a href="#guarda/${esc(v)}">Scheda del programma</a>`:""}<button type="button" data-chguide="${c}">Guida TV</button></div></div></li>`}).join(""):'<li class="chempty">Nessun canale in questa categoria. Tocca la stella accanto a un canale per aggiungerlo ai preferiti.</li>';
 if(fe&&fe[0]){const el=box.querySelector(`[data-ch="${fe[0]}"] .${String(fe[1]).split(" ")[0]}`);if(el)el.focus({preventScroll:true})}}
/* aggiornamento leggero ogni pochi secondi: barra di avanzamento e minuti rimasti */
function chlTick(R){R=R||chlRows();R.forEach(x=>{const b=document.querySelector(`#chRows [data-pb="${x.c}"]`);if(b)b.style.width=Math.round(x.pct)+"%";const t=document.querySelector(`#chRows [data-rem="${x.c}"]`);if(t&&x.q)t.textContent=x.soon?"Inizia alle "+hhmm(((x.q[5]%1440)+1440)%1440):x.live?"In diretta":x.rem+" min rimasti"})}
document.getElementById("chl").addEventListener("click",e=>{const t=e.target;
 const k=t.closest("[data-chcat]");if(k){chCat=k.dataset.chcat;chSig="";chlRender();return}
 const f=t.closest("[data-chfav]");if(f){const on=favChToggle(f.dataset.chfav);toast(on?CHS[f.dataset.chfav].name+" aggiunto ai preferiti":"Tolto dai preferiti");chSig="";chlRender();return}
 const i=t.closest("[data-chinf]");if(i){chOpen=chOpen===i.dataset.chinf?"":i.dataset.chinf;chSig="";chlRender();return}
 const gd=t.closest("[data-chguide]");if(gd){palCh=gd.dataset.chguide===CH?"":gd.dataset.chguide;location.hash="#jhtv";return}
 const g=t.closest("[data-chgo]");if(g){const c=g.dataset.chgo;if(c===CH){if(!playing)start();else if(innerWidth<=760)window.scrollTo({top:0,behavior:"smooth"})}else chSwitch(c,true);return}});
setInterval(()=>{if(curPage==="top"&&!document.hidden)chlRender()},5000);setTimeout(chlRender,800);setTimeout(chlRender,3000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)chlRender()});
