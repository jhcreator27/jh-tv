/* ===== Riprogetto 2026: pannello In onda + home a righe ===== */


/* ===== Pagine e menu: ogni sezione ha la sua pagina ===== */
const PAGES={home:{t:"Home",els:["#phome"]},profilo:{t:"Profilo",els:["#profilo"]},top:{t:"Diretta",els:[".herov2","#home"]},jhtv:{t:"Guida TV",els:["#jhtv"]},ondemand:{t:"On Demand",els:["#ondemand"]},originals:{t:"JH Originals",els:["#originals"]},format:{t:"JH Originals · Format",els:["#jhformat"]},apexframe:{t:"APEX FRAME · JH Originals",els:["#apexframe"]},rawffame:{t:"RAWFFAME · JH Originals",els:["#rawffame"]},"jhtv-ufficiale":{t:"JH TV · Pagina ufficiale",els:["#jhtv-ufficiale"]},associazioni:{t:"JH Associazioni",els:["#associazioni"]},community:{t:"Community",els:["#community"]},proponi:{t:"Proponi il tuo programma",els:["#proponi"]},chisiamo:{t:"Chi siamo",els:["#chisiamo"]},contatti:{t:"Contatti",els:["#contatti"]},lavora:{t:"Lavora con noi",els:["#lavora"]},pubblicita:{t:"Pubblicità",els:["#pubblicita"]},legale:{t:"Note legali e diritti",els:["#legale"]}};
const PALIAS={rimozione:"contatti",film:"ondemand",replay:"ondemand",tv:"top",live:"top",diretta:"top","":"home",inizio:"home"};let curPage="";
function toLive(){tvUser=true;if(curPage!=="top")location.hash="#top";setTimeout(()=>{try{box.scrollIntoView({behavior:"smooth",block:"center"})}catch(e){}},80)}
function route(){const h=decodeURIComponent((location.hash||"#home").slice(1));if(h==="messaggio")return;const gm=h.match(/^guarda\/([\w-]{11})/);if(gm)setTimeout(()=>wpWant(gm[1]),0);const format=fpGet(h),pg=gm?"ondemand":format?"format":h==="format"||h.startsWith("format/")?"originals":/^associazioni\/[a-z0-9-]+$/.test(h)?"associazioni":PAGES[h]?h:(PALIAS[h]!=null?PALIAS[h]:"home");
 const changed=pg!==curPage;curPage=pg;document.body.dataset.page=pg;
 for(const k in PAGES)PAGES[k].els.forEach(sel=>{const el=document.querySelector(sel);if(el)el.classList.toggle("pgoff",k!==pg)});
 if(pg==="associazioni")renderAssociations(h);
 if(pg==="format"){fpRenderPage(format);window.scrollTo(0,0)}else fpStop();
 const navPage=pg==="format"?"originals":pg;
 /* il titolo della pagina è il primo livello per chi usa un lettore di schermo */
 document.querySelectorAll("[data-h1]").forEach(e=>{e.removeAttribute("aria-level");delete e.dataset.h1});const pe=document.querySelector(PAGES[pg].els[0]),h1=pe&&!pe.querySelector("h1")&&pe.querySelector("h2");if(h1){h1.setAttribute("aria-level","1");h1.dataset.h1=1}
 document.querySelectorAll("header#top .menu > a").forEach(a=>a.classList.toggle("cur",a.getAttribute("href")==="#"+navPage));
 document.querySelectorAll(".dnav a").forEach(a=>{const on=a.dataset.pg===navPage;a.classList.toggle("on",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
 document.querySelectorAll(".tabbar [data-tab]").forEach(b=>b.classList.toggle("on",b.dataset.tab===navPage));
 document.body.classList.remove("hsearching");if(pg==="home"){setTimeout(()=>{phHH();phRender();if(changed)phRestore()},20)}if(pg==="profilo")setTimeout(renderProfile,20);if(pg==="ondemand")setTimeout(()=>{try{odRefresh3()}catch(e){}},20);
 document.title=(pg==="top"||pg==="home"?"":format?format.name+" · JH Originals · ":PAGES[pg].t+" · ")+(CH==="jhtv"?(pg==="home"?"JHTV – La web TV di JH Studios | Diretta, film e programmi":"JH TV"):CHS[CH].name+" · JH TV");
 closeDrawer(true);if(pg==="associazioni")window.scrollTo(0,0);if(changed&&pg!=="jhtv-ufficiale")document.getElementById("jhoffspot")?.pause();if(changed&&pg!=="top"){window.scrollTo(0,0)}else if(changed){window.scrollTo(0,0)}
 if(changed)setTimeout(()=>{try{curPage==="top"?tvAuto():tvLeave()}catch(e){}},pg==="top"?400:0);
 if(h==="rimozione")ctSet("rimozione");
 if(pg==="jhtv"){epgTouched=false;setTimeout(()=>{try{renderPal()}catch(e){}},30)}}
/* ===== Dirette TV stile Pluto (14/12/2026): lista dei canali sotto il player, cambio canale istantaneo senza ricaricare la pagina ===== */
const CHCAT={jhtv:"Intrattenimento",azione:"Film",news:"Informazione",avventura:"Film",animazione:"Film",commedia:"Film",crime:"Crime"};
let chWhen="ora",chOpen="",chSig="";
const favCh=()=>{try{return JSON.parse(localStorage.getItem("jh_favch")||"[]")}catch(e){return[]}};
function favChToggle(c){const L=favCh();const i=L.indexOf(c);if(i>=0)L.splice(i,1);else L.push(c);try{localStorage.setItem("jh_favch",JSON.stringify(L))}catch(e){}return i<0}
/* cambia canale nella stessa pagina: il player passa subito al programma in onda sul nuovo canale, dal punto giusto del palinsesto */
function lastchGet(){try{const v=localStorage.getItem("jh_lastch");return v&&CHS[v]&&v!==CH?v:""}catch(e){return""}}
function lastchPaint(){const b=document.getElementById("lastch");if(!b)return;const l=lastchGet();b.hidden=!l;if(l){b.textContent="↩ "+CHS[l].name;b.setAttribute("aria-label","Torna a "+CHS[l].name);b.dataset.ch=l}}
document.getElementById("lastch").addEventListener("click",e=>{const c=e.currentTarget.dataset.ch;if(c)chSwitch(c,true)});
function chSwitch(c,play){if(!CHS[c])return;tvUser=true;if(c===CH){if(play&&!playing)start();return}
 try{localStorage.setItem("jh_lastch",CH)}catch(e){}
 // Crime embeds have their own ad-free document; do not carry auto-ads across its boundary.
 if(c==="crime"||CH==="crime"){const u=new URL(location.href);if(c==="jhtv")u.searchParams.delete("ch");else u.searchParams.set("ch",c);if(play||playing)u.searchParams.set("play","1");else u.searchParams.delete("play");u.hash=(play||playing)?"top":location.hash||"jhtv";location.assign(u.href);return}

 CH=c;BUG=CH==="news"?NEWS_BUG:BASE_BUG;lastchPaint();CH2=CH==="jhtv"?"azione":"jhtv";CHNEXT=CHORD[(CHORD.indexOf(CH)+1)%CHORD.length];
 const H=document.documentElement;CHORD.forEach(x=>H.classList.remove("ch-"+x));H.classList.add("ch-"+CH);
 document.querySelectorAll(".chsw a,.dch a").forEach(a=>{const on=a.dataset.ch===CH;a.classList.toggle("on",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
 const BL={jhtv:'JH TV <span>· la televisione di JH STUDIOS</span>',news:'JH NEWS <span>· l\'informazione di JH STUDIOS</span>',azione:'JH Azione <span>· il canale d\'azione di JH TV</span>',avventura:'JH Avventura <span>· il canale dell\'avventura di JH TV</span>',animazione:'JH Animazione <span>· il canale dell\'animazione di JH TV</span>',commedia:'JH Commedia <span>· il canale della commedia di JH TV</span>',crime:'JH Crime <span>· inchieste, documentari e film crime</span>'};
 const bl=document.querySelector(".brandline");if(bl)bl.innerHTML=BL[CH];const eh=document.querySelector("#jhtv .epgh h2");if(eh)eh.textContent="Il palinsesto di "+CHS[CH].name;
 try{const u=new URL(location.href);if(CH==="jhtv")u.searchParams.delete("ch");else u.searchParams.set("ch",CH);u.searchParams.delete("play");history.replaceState(null,"",u.pathname+u.search+u.hash)}catch(e){}
 document.title=(curPage&&curPage!=="top"&&curPage!=="home"&&PAGES[curPage]?PAGES[curPage].t+" · ":"")+(CH==="jhtv"?"JH TV":CHS[CH].name+" · JH TV");
 try{toast(CHNUM[CH]+" · "+CHS[CH].name)}catch(e){}
 HOLD=null;tdSig="";wkSig="";const p=buildToday();if(p.length)PAL=p;
 [renderPal,renderOnAir,renderToday,renderWeek,renderProssimi,renderNewsHome,loadWeather].forEach(f=>{try{f()}catch(e){}});
 if(playing){killPlayer();clearTimeout(promoT);curKey="";mode="prog";transition()}else{try{poster()}catch(e){}if(play)start()}
 try{updNow()}catch(e){}chSig="";chlRender()}
function chlRows(){const fav=favCh(),n=new Date(),m=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;
 return CHORD.map(c=>{const r=oaChNow(c);const q=r&&r.q;return{c,q,soon:r&&r.soon,pct:r?r.pct:0,end:r?r.end:0,rem:r?Math.max(0,Math.round(r.end-m)):0,fav:fav.includes(c),live:!!(q&&q[7])}})}
lastchPaint();
/* Dopo = il prossimo programma; Stasera = la prima serata, altrimenti quello che c'è alle 21 */
function chWhenQ(c){const d0=new Date();d0.setHours(0,0,0,0);
 if(chWhen==="dopo"){const o=gOn(c),q=o&&(o.soon?o.q:o.nx);if(!q)return o&&tgIs(o.q)?{q:o.q,day:0,at:d0.getTime()+o.q[5]*60000}:null;let at=d0.getTime()+q[5]*60000;const day=at<Date.now()?1:0;return{q,day,at:at+day*864e5}}
 const T=tonight(c);if(T)return{q:T.q,day:T.day,at:T.at};
 const day=new Date().getHours()>=22?1:0,L=epgList(c,day),E=epgEnds(L),from=day?1260:Math.max(1260,(Date.now()-d0.getTime())/60000);
 // Alle 21 può esserci un breve intervallo o una replica non mostrata nella
 // Guida. Mantieni il canale, indicando il primo programma reale successivo.
 const valid=(p,k)=>p[1]&&!isSpot(p)&&p[5]<1440&&E[k]>from;
 const q=L.find((p,k)=>valid(p,k)&&p[5]<=from)||L.find((p,k)=>valid(p,k)&&p[5]>from);return q?{q,day,at:d0.getTime()+day*864e5+q[5]*60000}:null}
const chTh=(c,v,x)=>`<span class="chth${v?"":" noimg"}">${v?`<img alt="" loading="lazy" decoding="async" src="https://i.ytimg.com/vi/${esc(v)}/mqdefault.jpg" onload="this.classList.add('phok')">`:""}<em>${CHNUM[c]}</em>${x||""}</span>`;
function chLater(c,x){const q=x&&x.q;if(!q)return`<li class="chr c-${c}${c===CH?" cur":""}" data-ch="${c}"><button type="button" class="chmain" data-chgo="${c}">${chTh(c,"")}<span class="chtx"><small class="chnm">${esc(CHS[c].name)}</small><b>Programmazione in aggiornamento</b><small class="chrm">Orario non disponibile</small></span></button><span></span></li>`;const t=oaClean(q[1]),k=q[3]||q[1],live=x.at<=Date.now(),on=remHas(k,x.at);
 return`<li class="chr c-${c}${c===CH?" cur":""}" data-ch="${c}"><button type="button" class="chmain" ${live?`data-chgo="${c}"`:`data-chdet="${c}"`}>${chTh(c,q[3])}
  <span class="chtx"><small class="chnm">${esc(CHS[c].name)}</small><b>${esc(t)}</b><small class="chrm">${live?"In onda ora":(x.day?"Domani":"Oggi")+" alle "+hhmm(oaMin(q[5]))} · ${esc(oaDur(q[6])||q[2]||"")}</small></span></button>
  ${live?"<span></span>":`<button type="button" class="chinf" data-chrem="${c}" aria-pressed="${on}" aria-label="${on?"Togli il promemoria di ":"Ricordami "}${esc(t)}">${oaSvg(on?"bellon":"bell")}</button>`}
  ${on&&!live?`<button type="button" class="chauto" role="switch" data-chauto="${c}" aria-checked="${remAuto(k,x.at)}"><span>Cambia canale da solo alle ${hhmm(oaMin(q[5]))}</span><i aria-hidden="true"></i></button>`:""}</li>`}
/* promemoria con «auto»: all'ora giusta il televisore passa da solo su quel canale, con 10 secondi per restare */
const remAuto=(k,at)=>remList().some(r=>r.vid===k&&r.at===at&&r.auto);
function autoZap(){const L=remList(),n=Date.now(),r=L.find(r=>r.auto&&!r.went&&n>=r.at&&n-r.at<6e5);if(!r)return;r.went=r.done=1;remSave(L);
 if(r.ch===CH||!CHS[r.ch]||!playing||!(curPage==="top"||tv.classList.contains("mini")))return;
 const b=document.createElement("div");b.className="hxalert";b.setAttribute("role","alert");b.innerHTML=`<span>Inizia ${esc(r.t)}. Passo a ${esc(CHS[r.ch].name)} tra 10 secondi</span><button type="button">Vai ora</button><button type="button">Resta qui</button>`;document.body.appendChild(b);
 const [va,no]=b.querySelectorAll("button"),t=setTimeout(()=>va.click(),10000);va.onclick=()=>{clearTimeout(t);b.remove();chSwitch(r.ch,true)};no.onclick=()=>{clearTimeout(t);b.remove()}}
setInterval(autoZap,5000);
function chlRender(){const box=document.getElementById("chRows");if(!box||!LIB)return;const R=chlRows();
 document.querySelectorAll("[data-chw]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.chw===chWhen));
 const L=R.slice().sort((a,b)=>(b.fav-a.fav)||(CHORD.indexOf(a.c)-CHORD.indexOf(b.c)));
 const W=chWhen==="ora"?null:L.map(x=>[x.c,chWhenQ(x.c)]);
 const sig=chWhen+"|"+CH+"|"+playing+"|"+chOpen+"|"+(W?JSON.stringify(W.map(([c,x])=>x&&[c,x.q[1],x.at,x.at<=Date.now(),remHas(x.q[3]||x.q[1],x.at),remAuto(x.q[3]||x.q[1],x.at)])):L.map(x=>x.c+(x.q?x.q[1]+x.q[3]+x.q[5]:"")+x.fav+x.soon).join(","));
 chlInizio();if(sig===chSig){chlTick(R);return}chSig=sig;document.getElementById("chTip").hidden=!W;
 const cq=document.getElementById("chQ"),fq=cq.contains(document.activeElement);if(cq.dataset.c!==CH){cq.dataset.c=CH;cq.innerHTML=CHORD.map(c=>`<button type="button" class="c-${c}" data-chgo="${c}" aria-pressed="${c===CH}"><b>${CHNUM[c]}</b>${esc(c==="jhtv"?"JH TV":CHS[c].name.replace(/^JH /,""))}</button>`).join("");
  const on=cq.querySelector("[aria-pressed=true]");cq.scrollLeft=on.offsetLeft-cq.offsetLeft-60;if(fq)on.focus({preventScroll:true})}
 const ae=document.activeElement,fe=ae&&box.contains(ae)?[(ae.closest("[data-ch]")||{dataset:{}}).dataset.ch,ae.className?"."+ae.className.split(" ")[0]:"[data-chfav]"]:null;
 box.innerHTML=W?W.map(([c,x])=>chLater(c,x)).join("")||'<li class="chempty">Palinsesto in caricamento…</li>':L.map(x=>{const c=x.c,q=x.q,cur=c===CH,v=q&&q[3],t=q?oaClean(q[1]):CHS[c].sub;
  const nx=(()=>{try{const B=epgList(c,0);const i=B.findIndex(p=>q&&p[5]===q[5]&&p[1]===q[1]);return B.slice(i+1).filter(p=>!isSpot(p)&&p[1]).slice(0,3)}catch(e){return[]}})();
  const od=v&&odFind(v);
  return`<li class="chr c-${c}${cur?" cur":""}" data-ch="${c}">
  <button type="button" class="chmain" data-chgo="${c}"${cur?' aria-current="true"':""}>${cur?`<span class="sr">${playing?"In riproduzione: ":"Canale selezionato: "}</span>`:""}
   ${chTh(c,v,cur&&playing?'<i class="cheq" aria-hidden="true"><b></b><b></b><b></b></i>':"")}
   <span class="chtx"><small class="chnm">${esc(CHS[c].name)}${x.fav?' <span aria-label="preferito">★</span>':""}${x.live?' · <em class="chlv">LIVE</em>':""}</small><b>${esc(t)}</b><small class="chrm" data-rem="${c}">${chRem(x)}</small>${nx[0]?`<small class="chnx">Poi ${nx[0][0]} · ${esc(oaClean(nx[0][1]))}</small>`:""}<span class="chpb"><i data-pb="${c}" style="width:${Math.round(x.pct)}%"></i></span></span>
  </button>
  <button type="button" class="chinf" data-chinf="${c}" aria-expanded="${chOpen===c}" aria-controls="chx-${c}" aria-label="Altro su ${esc(CHS[c].name)}">${oaSvg("chev")}</button>
  <div class="chx" id="chx-${c}"${chOpen===c?"":" hidden"}>${q?`<p class="chxsub">${esc(q[2]||"")}</p><p class="chxt">${hhmm(oaMin(q[5]))} – ${hhmm(oaMin(Math.round(x.end)))}</p>`:""}
   ${nx.length?`<ol>${nx.map(p=>`<li><time>${p[0]}</time><span>${esc(oaClean(p[1]))}</span></li>`).join("")}</ol>`:""}
   <div class="chxb">${od?`<a class="chxgo" href="#guarda/${esc(v)}">${oaSvg("restart")}Dall'inizio</a>`:""}<button type="button" data-chfav="${c}" aria-pressed="${x.fav}">${x.fav?"★ Tra i preferiti":"☆ Preferito"}</button><button type="button" data-chguide="${c}">Guida TV</button></div></div></li>`}).join("");
 if(fe&&fe[0]){const el=box.querySelector(`[data-ch="${fe[0]}"] ${fe[1]}`);if(el)el.focus({preventScroll:true})}}
/* Un film che comincia adesso, o tra poco, su un altro canale: si vede dall'inizio senza cercarlo */
function chlInizio(){const box=document.getElementById("chIniz");if(!box||!LIB)return;const n=tgRomeDate(),m=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;let b=null;
 for(const c of CHORD)if(c!==CH&&c!=="news")for(const q of epgList(c,0)){const tra=q[5]-m;if(!q[3]||q[7]||q[6]<2400||tra<-5||tra>20)continue;if(!b||tra<b.tra)b={c,q,tra}}
 if(!b){box.hidden=true;box.dataset.k="";return}
 const at=Math.round(new Date().setHours(0,0,0,0)+b.q[5]*60000),on=remAuto(b.q[3],at),ora=b.tra<=1,k=[b.c,b.q[3],ora,on,ora||Math.round(b.tra)].join("|");if(box.dataset.k===k)return;box.dataset.k=k;box.hidden=false;
 box.innerHTML=`<div><small>${ora?"Comincia ora su ":"Tra "+Math.round(b.tra)+" min su "}${esc(CHS[b.c].name)}</small><b>${esc(oaClean(b.q[1]))}</b></div><button type="button" ${ora?`data-chgo="${b.c}"`:`data-chiniz="${b.c}" data-v="${esc(b.q[3])}" data-at="${at}" aria-pressed="${on}"`}>${ora?"Guarda dall'inizio":on?"Cambio io":"Portami lì"}</button>`}
const chRem=x=>!x.q?"":x.soon?"Inizia alle "+hhmm(oaMin(x.q[5])):x.live?"In diretta":tgSempre(x.q)?"Sempre in onda":x.rem>10&&(x.end-x.q[5])*x.pct<=1000?"Appena iniziato · "+oaDur(x.rem*60):x.rem?"Ancora "+oaDur(x.rem*60):"Sta finendo";
/* aggiornamento leggero ogni pochi secondi: barra di avanzamento e minuti rimasti */
function chlTick(R){R=R||chlRows();R.forEach(x=>{const b=document.querySelector(`#chRows [data-pb="${x.c}"]`);if(b)b.style.width=Math.round(x.pct)+"%";const t=document.querySelector(`#chRows [data-rem="${x.c}"]`);if(t&&x.q)t.textContent=chRem(x)})}
document.getElementById("chl").addEventListener("click",e=>{const t=e.target;
 const w=t.closest("[data-chw]");if(w){chWhen=w.dataset.chw;chlRender();return}
 const f=t.closest("[data-chfav]");if(f){const on=favChToggle(f.dataset.chfav);toast(on?CHS[f.dataset.chfav].name+" ora è in cima ai tuoi canali":"Tolto dai preferiti");chSig="";chlRender();return}
 const au=t.closest("[data-chauto]");if(au){const x=chWhenQ(au.dataset.chauto),L=remList(),r=x&&L.find(r=>r.vid===(x.q[3]||x.q[1])&&r.at===x.at);if(r){r.auto=!r.auto;remSave(L);toast(r.auto?"Alle "+hhmm(oaMin(x.q[5]))+" passo a "+CHS[r.ch].name+", se stai guardando la diretta":"Resti sul tuo canale")}chSig="";chlRender();return}
 const z=t.closest("[data-chiniz]");if(z){const c=z.dataset.chiniz,at=+z.dataset.at,v=z.dataset.v,ti=oaClean(z.previousElementSibling.lastChild.textContent);if(remAuto(v,at)){remToggle({vid:v,at,t:ti,ch:c})}else{if(!remHas(v,at))remToggle({vid:v,at,t:ti,ch:c});const L=remList(),x=L.find(r=>r.vid===v&&r.at===at);if(x){x.auto=true;remSave(L)}toast("Alle "+hhmm(oaMin(new Date(at).getHours()*60+new Date(at).getMinutes()))+" passo a "+CHS[c].name+", se stai guardando la diretta")}chlInizio();return}
 const r=t.closest("[data-chrem]");if(r){const c=r.dataset.chrem,x=chWhenQ(c);if(x)remToggle({vid:x.q[3]||x.q[1],at:x.at,t:oaClean(x.q[1]),ch:c});chSig="";chlRender();return}
 const de=t.closest("[data-chdet]");if(de){const c=de.dataset.chdet,x=chWhenQ(c);if(x)epgDetail(c,x.day,epgList(c,x.day).findIndex(p=>p[5]===x.q[5]&&p[1]===x.q[1]));return}
 const i=t.closest("[data-chinf]");if(i){chOpen=chOpen===i.dataset.chinf?"":i.dataset.chinf;chSig="";chlRender();return}
 const gd=t.closest("[data-chguide]");if(gd){palCh=gd.dataset.chguide===CH?"":gd.dataset.chguide;location.hash="#jhtv";return}
 const g=t.closest("[data-chgo]");if(g){const c=g.dataset.chgo;if(c===CH){if(!playing)start();else if(innerWidth<=760)window.scrollTo({top:0,behavior:"smooth"})}else chSwitch(c,true);return}});
document.getElementById("chQ").addEventListener("click",e=>{const b=e.target.closest("[data-chgo]");if(b)chSwitch(b.dataset.chgo,true)});
setInterval(()=>{if(curPage==="top"&&!document.hidden)chlRender()},5000);setTimeout(chlRender,800);setTimeout(chlRender,3000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)chlRender()});
