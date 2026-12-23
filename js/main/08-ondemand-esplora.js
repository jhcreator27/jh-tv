/* ===== On Demand v3 (14/12/2026): Esplora a righe, in evidenza, filtri per durata e ordinamento, La mia lista, Sorprendimi ===== */
let odSortV="",odYearV="",odDurV="",odV=(()=>{try{return localStorage.getItem("jh_odv")||"exp"}catch(e){return"exp"}})(),odSpotI=0,odSpotT=null;
function odTools(L){if(odYearV)L=L.filter(it=>String(it.yr)===odYearV);if(odDurV)L=L.filter(it=>{const m=(it.dur||0)/60;return odDurV==="s"?m<30:odDurV==="m"?m>=30&&m<=90:m>90});
 if(odSortV==="new")L=L.slice().sort((a,b)=>pubDn(b)-pubDn(a));else if(odSortV==="az")L=L.slice().sort((a,b)=>phT(a.title).localeCompare(phT(b.title),"it"));else if(odSortV==="short")L=L.slice().sort((a,b)=>(a.dur||0)-(b.dur||0));else if(odSortV==="long")L=L.slice().sort((a,b)=>(b.dur||0)-(a.dur||0));
 return L}
function odSetView(v,noSave){if(!["exp","cat","fs","rep","my"].includes(v))v="exp";odV=v;if(!noSave)try{localStorage.setItem("jh_odv",v)}catch(e){}
 document.querySelectorAll(".odseg [data-odv]").forEach(x=>{const on=x.dataset.odv===v;x.classList.toggle("on",on);x.setAttribute("aria-selected",on)});
 const S={exp:"odexpv",cat:"odcatv",rep:"odrepv",fs:"odfsv",my:"odmyv"};for(const k in S){const el=document.getElementById(S[k]);if(el)el.hidden=k!==v}
 try{if(v==="rep")renderRP();if(v==="fs")renderFS();if(v==="cat")renderOD();if(v==="exp")odExp();if(v==="my")odMy()}catch(e){}}
/* Esplora: righe orizzontali per categoria, genere e casa di produzione */
function odExp(){const box=document.getElementById("odexpv");if(!box||!LIB)return;const all=phOD(),p=odProg();const card=(it,o)=>phCard({vid:it.vid,title:it.title,it},o);const R=[];
 const cont=Object.keys(p).map(v=>({it:odFind(v),p:p[v]})).filter(x=>x.it).sort((a,b)=>b.p.at-a.p.at).slice(0,15);
 R.push(phRow("odc","Continua a guardare",cont.map(x=>card(x.it,{pct:x.p.d?x.p.t/x.p.d*100:0,lab:"Riprendi · "+(x.p.d?Math.max(1,Math.round((x.p.d-x.p.t)/60))+" min rimasti":"")}))));
 const my=myList().map(v=>odFind(v)).filter(Boolean);R.push(phRow("odl","La mia lista",my.slice(0,15).map(it=>card(it)),my.length>15?["odv","my"]:null));
 R.push(phRow("odn","Novità",all.filter(it=>it.pub&&!serKey(it)).sort((a,b)=>pubDn(b)-pubDn(a)).slice(0,20).map(it=>card(it,{poster:1,chip:pubDn(it)>=dnum(new Date())-2?"NUOVO":""})),["odcat",""]));
 OD_CATS.filter(c=>c[0]).forEach(([k,l])=>{const L=all.filter(it=>odCatOf(it)===k);if(L.length<2&&k!=="originals")return;const sk=new Set();const out=[];
  for(const it of L){const s=serKey(it);if(s){const key=s.name.toLowerCase();if(sk.has(key))continue;sk.add(key)}out.push(it);if(out.length>=18)break}
  R.push(phRow("odk-"+k,l.replace("🎄 ",""),out.map(it=>card(it,{poster:["film","film fantasy","fede","natale"].includes(k)?1:0,chip:k==="originals"?"ORIGINALS":""})),["odcat",k]))});
 const n={};all.forEach(it=>(it.cats||[]).forEach(c=>{n[c]=(n[c]||0)+1}));
 R.push(phRow("odg","Esplora per genere",CATS.filter(c=>n[c]).map(c=>`<button type="button" class="phgn" data-pa="odgen" data-k="${esc(c)}" style="--gh:${h32(c)%360}"><b>${esc(c)}</b><small>${n[c]} titoli</small></button>`),null,"gen"));
 const cr={};all.forEach(it=>{const c=wpCreator(it);if(c)cr[c]=(cr[c]||0)+1});const C=Object.keys(cr).filter(c=>cr[c]>=2).sort((a,b)=>cr[b]-cr[a]).slice(0,16);
 R.push(phRow("odp","Case di produzione e creator",C.map(c=>`<button type="button" class="odcr2" data-pa="odprod" data-k="${esc(c)}"><span class="wav" style="background:${avCol(c)}" aria-hidden="true">${esc(((c.match(/[\p{L}\p{N}]/u)||["?"])[0]).toUpperCase())}</span><b>${esc(c)}</b><small>${cr[c]} titoli</small></button>`),null,"crs"));
 const h=R.join("");if(box.dataset.h!==h){box.dataset.h=h;box.innerHTML=h}}
function odMy(){const box=document.getElementById("odmyv");if(!box)return;const L=myList().map(v=>odFind(v)).filter(Boolean),p=odProg();
 box.innerHTML=L.length?`<p class="odstat">${L.length} ${L.length===1?"titolo salvato":"titoli salvati"} su questo dispositivo</p><div class="odgrid">${L.map(it=>odCard(it,p)).join("")}</div>`:'<div class="odempty glass"><b>La tua lista è vuota</b><br>Apri un programma e tocca «La mia lista» per ritrovarlo qui.</div>'}
/* In evidenza: fino a 5 titoli scelti tra Originals, contenuti in evidenza e novità */
function odSpotItems(){const all=phOD().filter(it=>!serKey(it)&&it.tipo!=="adulti"&&it.dur>=300);const out=[],seen=new Set();const add=f=>{for(const it of all){if(out.length>=5)return;if(seen.has(it.vid)||!f(it))continue;seen.add(it.vid);out.push(it)}};
 add(it=>it.ev);add(it=>it.tipo==="originals");const byNew=all.slice().sort((a,b)=>pubDn(b)-pubDn(a));for(const it of byNew){if(out.length>=5)break;if(!seen.has(it.vid)){seen.add(it.vid);out.push(it)}}return out}
function odSpot(){const box=document.getElementById("odSpot");if(!box||!LIB)return;const L=odSpotItems();if(!L.length){box.hidden=true;return}box.hidden=false;if(odSpotI>=L.length)odSpotI=0;const it=L[odSpotI];const inL=myList().includes(it.vid);
 const meta=[phGen(it),phYear(it),phDur(it.dur),wpCreator(it)].filter(Boolean);
 box.innerHTML=`<div class="osbg" style="background-image:url(https://i.ytimg.com/vi/${esc(it.vid)}/hqdefault.jpg)" aria-hidden="true"></div>
 <div class="osimg">${phImg(it.vid,1)}</div>
 <div class="ostx"><span class="oskick">${it.tipo==="originals"?"JH TV ORIGINALS":it.ev?"IN EVIDENZA":"NOVITÀ"}</span><h3>${esc(phT(it.title))}</h3><p class="osmeta">${meta.map(m=>`<span>${esc(m)}</span>`).join("")}</p>${it.plot?`<p class="osplot">${esc(it.plot)}</p>`:it.sub?`<p class="osplot">${esc(it.sub)}</p>`:""}
 <div class="osbtn"><button type="button" class="phgo" data-pa="play" data-v="${esc(it.vid)}"><svg aria-hidden="true"><use href="#i-play"/></svg>Guarda ora</button><button type="button" class="phinf" data-pa="odmy" data-v="${esc(it.vid)}" aria-pressed="${inL}"><svg aria-hidden="true"><use href="#i-${inL?"check":"plus"}"/></svg>La mia lista</button><button type="button" class="phinf" data-pa="info" data-v="${esc(it.vid)}">Scheda</button></div>
 ${L.length>1?`<div class="osdots">${L.map((x,i)=>`<button type="button" data-pa="odspot" data-k="${i}" aria-label="Titolo ${i+1} di ${L.length}" aria-current="${i===odSpotI}"></button>`).join("")}</div>`:""}</div>`;
 clearTimeout(odSpotT);if(L.length>1&&!matchMedia("(prefers-reduced-motion: reduce)").matches)odSpotT=setTimeout(()=>{if(curPage==="ondemand"&&!box.matches(":hover")&&!box.contains(document.activeElement)){odSpotI=(odSpotI+1)%L.length}odSpot()},9000)}
function odCountUpd(){const el=document.getElementById("odCount");if(!el||!LIB)return;const n=phOD().length;el.textContent=n+" titoli da guardare quando vuoi · si aggiorna da solo con quello che va in onda"}
function odRefresh3(){if(curPage!=="ondemand")return;odCountUpd();odSpot();odSetView(odV,1)}
/* azioni delle schede (stessi pulsanti della Home) */
document.getElementById("ondemand").addEventListener("click",e=>{const b=e.target.closest("[data-pa]");if(b){const a=b.dataset.pa,v=b.dataset.v,k=b.dataset.k;e.stopPropagation();
  if(a==="play"){odOpen(v)}else if(a==="info")location.hash="#guarda/"+v;else if(a==="ser"){phSeries();odOpenSeries(k)}else if(a==="live")phGoLive(b.dataset.ch);
  else if(a==="odcat"||a==="cat"){odMode="cat";odCat=k;odSetView("cat")}else if(a==="odgen"||a==="gen"){odMode="gen";odCat=k;odSetView("cat")}else if(a==="odprod"){odMode="prod";odCat=k;odSetView("cat")}
  else if(a==="odv")odSetView(k);else if(a==="odspot"){odSpotI=+k;odSpot()}
  else if(a==="sqguide"){palCh=k===CH?"":k;location.hash="#jhtv";return}
  else if(a==="sqepg"){const dd=+b.dataset.dd,j=+b.dataset.j;location.hash="#jhtv";setTimeout(()=>epgDetail(k,dd,j),150);return}
  else if(a==="sqall"){location.hash="#jhtv";setTimeout(()=>{const i=document.getElementById("esq");i.value=k;esRun();i.scrollIntoView({block:"center"})},150);return}
  else if(a==="odmy"){myToggle(v);odSpot();if(odV==="exp")odExp()}
  if(["odcat","cat","odgen","gen","odprod"].includes(a))document.querySelector(".odseg").scrollIntoView({block:"start",behavior:"smooth"});return}
 const d=e.target.closest("#odmyv [data-od]");if(d)odOpen(d.dataset.od)});
document.getElementById("odRand").addEventListener("click",()=>{const p=odProg();const L=phOD().filter(it=>it.tipo!=="adulti"&&it.dur>=600&&!p[it.vid]);if(!L.length)return;const it=L[Math.floor(Math.random()*L.length)];toast("Ti proponiamo: "+phT(it.title));odOpen(it.vid)});
const odqEl=document.getElementById("odq");odqEl.addEventListener("input",()=>{document.getElementById("odqx").hidden=!odqEl.value;if(odqEl.value&&odV!=="cat")odSetView("cat",1)});
document.getElementById("odqx").addEventListener("click",()=>{odqEl.value="";document.getElementById("odqx").hidden=true;renderOD();odqEl.focus()});
document.getElementById("odSort").addEventListener("change",e=>{odSortV=e.target.value;renderOD()});
document.getElementById("odYear").addEventListener("change",e=>{odYearV=e.target.value;renderOD()});
function odYearsFill(){const sel=document.getElementById("odYear");if(!sel||!LIB)return;const ys=[...new Set(LIB.map(x=>String(x.yr||"").trim()).filter(y=>/^\d{4}$/.test(y)))].sort((a,b)=>b-a);
 const sig=ys.join(",");if(sel.dataset.sig===sig)return;sel.dataset.sig=sig;const keep=odYearV;sel.innerHTML='<option value="">Tutti</option>'+ys.map(y=>`<option value="${y}">${y}</option>`).join("");sel.value=ys.includes(keep)?keep:""}
document.getElementById("odDurF").addEventListener("click",e=>{const b=e.target.closest("[data-odd]");if(!b)return;odDurV=b.dataset.odd;document.querySelectorAll("#odDurF button").forEach(x=>{const on=x===b;x.classList.toggle("on",on);x.setAttribute("aria-pressed",on)});renderOD()});
setInterval(()=>{if(curPage==="ondemand"&&LIB){if(!document.getElementById("odCount").dataset.ok){document.getElementById("odCount").dataset.ok=1;odRefresh3()}}},1000);
setInterval(()=>{if(curPage==="ondemand"&&LIB&&odV==="exp"&&!document.hidden)odExp()},60000);
/* ===== Ricerca unica (14/12/2026): un solo pulsante «Cerca e guarda»; la ricerca dell'On Demand trova anche dirette, palinsesto, canali, creator e sezioni ===== */
const SR_PAGES=[["Guida TV","#jhtv","guide","Il palinsesto ora per ora"],["JH Originals","#originals","star","Le produzioni di JH STUDIOS"],["APEX FRAME","#apexframe","film","Il cortometraggio e il progetto"],["RAWFFAME","#rawffame","film","Cinema indipendente"],["JH NEWS · il quotidiano","./news.html","film","Notizie da Palermo, Sicilia, Italia e mondo"],["Community","#community","chat","Saluti, proposte, commenti"],["Proponi il tuo programma","#proponi","film","Spazio agli autori indipendenti"],["Chi siamo","#chisiamo","info","Identità, redazione e missione"],["Contatti","#contatti","chat","Rimozioni, problemi e altre richieste"],["Lavora con noi","#lavora","brief","Candidature e collaborazioni"],["Pubblicità","#pubblicita","mega","Sponsor e attività commerciali"],["Note legali e diritti","#legale","shield","Contenuti, privacy, rimozioni"],["Profilo","#profilo","user","Lista, cronologia e impostazioni"],["Dirette TV","#top","tv","I 4 canali in onda ora"],["Home","#home","home","In evidenza e novità"]];
const srNorm=x=>String(x||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
const srRecent=()=>{try{return JSON.parse(localStorage.getItem("jh_srch")||"[]")}catch(e){return[]}};
function srSave(q){q=String(q||"").trim();if(q.length<2)return;const L=srRecent().filter(x=>srNorm(x)!==srNorm(q));L.unshift(q);try{localStorage.setItem("jh_srch",JSON.stringify(L.slice(0,8)))}catch(e){}}
function srQuick(){const box=document.getElementById("odQuick");if(!box)return;const q=srNorm(document.getElementById("odq").value.trim());if(q.length<2){box.hidden=true;box.innerHTML="";return}
 const has=t=>srNorm(t).includes(q);const sec=[];const n=new Date(),m=n.getHours()*60+n.getMinutes();
 /* quando va in onda: stessa ricerca della Guida TV, su tutti i canali e i prossimi 7 giorni */
 const now=Date.now(),T=esNorm(q).split(/\s+/);let tv=[];try{tv=esIndex().filter(r=>r.atE>now&&T.every(t=>r.k.includes(t))).sort((a,b)=>a.at-b.at)}catch(e){}
 if(tv.length)sec.push(`<div class="sqs"><h4>Quando va in onda <small>prossimi 7 giorni</small></h4>${tv.slice(0,6).map(r=>{const on=now>=r.at,d=new Date(r.at),day=r.dd===0?"Oggi":r.dd===1?"Domani":GGL[d.getDay()]+" "+d.getDate(),rem=!on&&remHas(r.p[3],r.at);
   return`<button type="button" class="sqi" ${on?`data-pa="live" data-ch="${r.ch}"`:`data-pa="sqepg" data-k="${r.ch}" data-dd="${r.dd}" data-j="${r.j}"`}><span class="sqb c-${r.ch}">${CHNUM[r.ch]}</span><span><b>${esc(oaClean(r.p[1]))}</b><small>${on?"In onda ora":day+" alle "+hhmm(((r.p[5]%1440)+1440)%1440)} · ${esc(CHS[r.ch].name)}${rem?" · 🔔":""}</small></span><em>${on?"Guarda":"Orari"}</em></button>`}).join("")}${tv.length>6?`<button type="button" class="sqmore" data-pa="sqall" data-k="${esc(document.getElementById("odq").value.trim())}">Tutti i ${tv.length} passaggi nella Guida TV ›</button>`:""}</div>`);
 const ch=CHORD.filter(c=>has(CHS[c].name+" "+(CHCAT[c]||"")));if(ch.length)sec.push(`<div class="sqs"><h4>Canali</h4>${ch.map(c=>`<button type="button" class="sqi" data-pa="live" data-ch="${c}"><span class="sqb c-${c}">${CHNUM[c]}</span><span><b>${esc(CHS[c].name)}</b><small>${esc(CHS[c].sub)}</small></span><em>Guarda</em></button>`).join("")}</div>`);
 const cr={};phOD().forEach(it=>{const c=wpCreator(it);if(c&&has(c))cr[c]=(cr[c]||0)+1});const C=Object.keys(cr).sort((a,b)=>cr[b]-cr[a]).slice(0,4);
 if(C.length)sec.push(`<div class="sqs"><h4>Creator e case di produzione</h4>${C.map(c=>`<button type="button" class="sqi" data-pa="odprod" data-k="${esc(c)}"><span class="sqb av" style="background:${avCol(c)}">${esc(((c.match(/[\p{L}\p{N}]/u)||["?"])[0]).toUpperCase())}</span><span><b>${esc(c)}</b><small>${cr[c]} titoli</small></span><em>Apri</em></button>`).join("")}</div>`);
 const gn=CATS.filter(c=>has(c)).slice(0,4);if(gn.length)sec.push(`<div class="sqs"><h4>Generi</h4><div class="sqchips">${gn.map(c=>`<button type="button" data-pa="odgen" data-k="${esc(c)}">${esc(c)}</button>`).join("")}</div></div>`);
 const pg=SR_PAGES.filter(x=>has(x[0])).slice(0,4);if(pg.length)sec.push(`<div class="sqs"><h4>Sezioni</h4>${pg.map(x=>`<a class="sqi" href="${x[1]}"><span class="sqb pg"><svg aria-hidden="true"><use href="#i-${x[2]}"/></svg></span><span><b>${esc(x[0])}</b><small>${esc(x[3])}</small></span><em>Apri</em></a>`).join("")}</div>`);
 box.hidden=!sec.length;box.innerHTML=sec.join("")}
/* suggerimenti quando il campo è vuoto: ricerche recenti e generi più presenti */
function srSug(show){const box=document.getElementById("odSug");if(!box)return;const q=document.getElementById("odq").value.trim();if(!show||q){box.hidden=true;return}
 const R=srRecent();const n={};phOD().forEach(it=>(it.cats||[]).forEach(c=>{n[c]=(n[c]||0)+1}));const G=Object.keys(n).sort((a,b)=>n[b]-n[a]).slice(0,8);
 box.innerHTML=(R.length?`<div class="sgh"><b>Ricerche recenti</b><button type="button" data-sg="clear">Cancella</button></div><div class="sqchips">${R.map(r=>`<button type="button" data-sgq="${esc(r)}">${esc(r)}</button>`).join("")}</div>`:"")+(G.length?`<div class="sgh"><b>Prova a cercare</b></div><div class="sqchips">${G.map(g=>`<button type="button" data-sgq="${esc(g)}">${esc(g)}</button>`).join("")}</div>`:"")+`<p class="sgtip">Scrivi il titolo di un film, un programma o il nome del tuo creator preferito: vedi subito dove guardarlo e quando va in onda nei prossimi 7 giorni.</p>`;box.hidden=false}
(function(){const q=document.getElementById("odq"),sug=document.getElementById("odSug");let st=null;
 q.addEventListener("input",()=>{document.getElementById("ondemand").classList.toggle("odsearching",!!q.value.trim());srQuick();srSug(document.activeElement===q);clearTimeout(st);st=setTimeout(()=>srSave(q.value),1500)});
 q.addEventListener("focus",()=>srSug(true));q.addEventListener("blur",()=>setTimeout(()=>{if(!sug.contains(document.activeElement))sug.hidden=true},180));
 q.addEventListener("keydown",e=>{if(e.key==="Enter"){srSave(q.value);q.blur()}if(e.key==="Escape"){q.value="";q.dispatchEvent(new Event("input"));q.blur()}});
 sug.addEventListener("mousedown",e=>e.preventDefault());
 sug.addEventListener("click",e=>{const c=e.target.closest("[data-sg]");if(c){try{localStorage.removeItem("jh_srch")}catch(x){}srSug(true);return}const b=e.target.closest("[data-sgq]");if(!b)return;q.value=b.dataset.sgq;srSave(q.value);q.dispatchEvent(new Event("input"));sug.hidden=true});
 /* ricerca vocale, dove il browser la supporta */
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;const mic=document.getElementById("odMic");
 /* Smart TV senza ricerca vocale nel browser: il microfono del telecomando detta nel campo; lo diciamo una volta */
 if(!SR)q.addEventListener("focus",()=>{if(!document.documentElement.classList.contains("tvmode"))return;q.placeholder="Premi il microfono del telecomando e di' cosa cerchi";try{if(sessionStorage.getItem("jh_mich"))return;sessionStorage.setItem("jh_mich","1")}catch(e){}toast("Usa il tasto microfono del telecomando per cercare a voce")})
 if(SR&&mic){mic.hidden=false;let rec=null;mic.addEventListener("click",()=>{if(rec){rec.stop();return}try{rec=new SR();rec.lang="it-IT";rec.interimResults=true;rec.maxAlternatives=1;mic.classList.add("on");mic.setAttribute("aria-pressed","true");toast("Parla pure: ti ascolto");
  rec.onresult=ev=>{let t="";for(const r of ev.results)t+=r[0].transcript;q.value=t.trim();q.dispatchEvent(new Event("input"))};
  rec.onend=()=>{mic.classList.remove("on");mic.setAttribute("aria-pressed","false");if(q.value)srSave(q.value);rec=null};rec.onerror=()=>{toast("Ricerca vocale non disponibile");};rec.start()}catch(e){rec=null;mic.classList.remove("on")}})}
 /* la barra di ricerca in alto (computer) porta qui: una sola ricerca per tutta la piattaforma */
 const hq=document.getElementById("hsq");if(hq){const go=()=>{const v=hq.value;hq.value="";hq.blur();if(curPage!=="ondemand")location.hash="#ondemand";setTimeout(()=>{odSetView("cat",1);if(v){q.value=v;q.dispatchEvent(new Event("input"))}q.focus()},curPage==="ondemand"?0:120)};
  hq.addEventListener("focus",go);const f=document.getElementById("hsearch");if(f)f.addEventListener("submit",e=>{e.preventDefault();go()})}})();
