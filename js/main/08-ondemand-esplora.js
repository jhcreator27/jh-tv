/* ===== On Demand v3 (14/12/2026): Esplora a righe, in evidenza, filtri per durata e ordinamento, La mia lista, Sorprendimi ===== */
let odSortV="",odYearV="",odDurV="",odSeenV=false,odSV=null,odV=(()=>{try{return localStorage.getItem("jh_odv")||"exp"}catch(e){return"exp"}})(),odSpotI=0,odSpotT=null,odRacc="";
function odTools(L){if(odYearV)L=L.filter(it=>String(it.yr)===odYearV);if(odDurV)L=L.filter(it=>{const m=(it.dur||0)/60;return odDurV==="s"?m<30:odDurV==="m"?m>=30&&m<=90:m>90});
 if(odSeenV){const p=odProg();L=L.filter(it=>!odSeenIt(p[it.vid]))}
 if(odSortV==="new")L=L.slice().sort((a,b)=>pubDn(b)-pubDn(a));else if(odSortV==="az")L=L.slice().sort((a,b)=>phT(a.title).localeCompare(phT(b.title),"it"));else if(odSortV==="short")L=L.slice().sort((a,b)=>(a.dur||0)-(b.dur||0));else if(odSortV==="long")L=L.slice().sort((a,b)=>(b.dur||0)-(a.dur||0));
 return L}
function odSetView(v,noSave){if(!["exp","cat","rep","my"].includes(v))v="exp";odV=v;document.getElementById("ondemand").dataset.v=v;if(!noSave)try{localStorage.setItem("jh_odv",v)}catch(e){}
 document.querySelectorAll(".odseg [data-odv]").forEach(x=>{const on=x.dataset.odv===v;x.classList.toggle("on",on);x.setAttribute("aria-selected",on)});
 const S={exp:"odexpv",cat:"odcatv",rep:"odrepv",my:"odmyv"};for(const k in S){const el=document.getElementById(S[k]);if(el)el.hidden=k!==v}
 try{if(v==="rep")renderRP();if(v==="cat")renderOD();if(v==="exp")odExp();if(v==="my")odMy()}catch(e){}}
/* Ricerca nei titoli: inizio di parola, senza accenti; prima il titolo, poi autore e genere, poi la descrizione.
   Se non c'è niente, tollera un errore di battitura («palremo» trova «Palermo»). */
function odW(x){return" "+srNorm(x).replace(/[^a-z0-9]+/g," ").trim()+" "}
function odDist(a,b){let p=[...Array(b.length+1).keys()],pp=null;for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(pp&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])c[j]=Math.min(c[j],pp[j-2]+1)}pp=p;p=c}return p[b.length]}
function odSearch(q,all){const Q=odW(q).trim(),T=Q.split(" ").filter(Boolean);if(!T.length)return{L:[],fuzzy:false};
 const X=all.map(it=>({it,t:odW(it.title),c:odW([wpCreator(it),(it.cats||[]).join(" "),it.gen||"",phYear(it)].join(" ")),s:odW([it.sub,it.plot,odLabel(odCatOf(it))].join(" "))}));const out=[];
 for(const x of X){let sc=x.t.startsWith(" "+Q)?-1:0,ok=true;for(const t of T){if(x.t.includes(" "+t))continue;if(x.c.includes(" "+t))sc+=1;else if(x.s.includes(" "+t)||(t.length>3&&x.t.includes(t)))sc+=2;else{ok=false;break}}if(ok)out.push({x,sc})}
 if(out.length)return{L:out.sort((a,b)=>a.sc-b.sc).map(o=>o.x.it),fuzzy:false};
 const near=(t,w)=>{if(t.length<4)return w.startsWith(t);const k=t.length>7?2:1;return odDist(t,w)<=k||odDist(t,w.slice(0,t.length))<=k};
 return{L:X.filter(x=>{const W=(x.t+x.c).split(" ").filter(w=>w.length>2).concat(x.s.split(" ").filter(w=>w.length>5));return T.every(t=>W.some(w=>near(t,w)))}).slice(0,12).map(x=>x.it),fuzzy:true}}
/* filtri attivi: numero sul pulsante ed etichette da togliere con un tocco */
function odActUpd(){const D={s:"Meno di 30 min",m:"30–90 min",l:"Oltre 90 min"},A=[];/* la categoria è già accesa tra le etichette in alto */if(odGenV)A.push(["g",odGenV]);if(odProV)A.push(["p",odProV]);if(odYearV)A.push(["y","Anno "+odYearV]);if(odDurV)A.push(["d",D[odDurV]]);if(odSeenV)A.push(["v","Solo da vedere"]);if(odSortV)A.push(["o",document.querySelector('#odSort option[value="'+odSortV+'"]').textContent]);
 const b=document.getElementById("odAct"),n=document.getElementById("odFn"),nf=A.length;n.hidden=!nf;n.textContent=nf;b.hidden=!A.length;b.innerHTML=A.map(a=>`<button type="button" data-odx="${a[0]}" aria-label="Togli il filtro ${esc(a[1])}">${esc(a[1])}<svg aria-hidden="true"><use href="#i-close"/></svg></button>`).join("")+(A.length>1?'<button type="button" class="odxa" data-odx="*">Togli tutti</button>':"")}
function odFSet(k,v){if(k==="y"||k==="*")odYearV="";if(k==="o"||k==="*")odSortV="";if(k==="v"||k==="*")odSeenV=false;if(k==="d"||k==="*")odDurV="";if(k==="c"||k==="*")odCat="";if(k==="g"||k==="*")odGenV="";if(k==="p"||k==="*")odProV="";if(v!=null){if(k==="c")odCat=v;if(k==="g")odGenV=v;if(k==="p")odProV=v;if(k==="d")odDurV=v;if(k==="o")odSortV=v}
 document.getElementById("odYear").value=odYearV;document.getElementById("odSort").value=odSortV;document.getElementById("odSeen").setAttribute("aria-pressed",odSeenV);document.querySelectorAll("#odDurF button").forEach(x=>{const on=x.dataset.odd===odDurV;x.classList.toggle("on",on);x.setAttribute("aria-pressed",on)});renderOD()}
/* da una riga o da un genere: catalogo con quel solo filtro */
function odVai(k,v){odFSet("*");odSetView("cat");odFSet(k,v)}
function odClearQ(){const q=document.getElementById("odq");odSV=null;if(!q.value)return;q.value="";document.getElementById("odqx").hidden=true;document.getElementById("ondemand").classList.remove("odsearching");srQuick()}
/* Esplora: righe orizzontali per categoria, genere e casa di produzione */
function odExp(){const box=document.getElementById("odexpv");if(!box||!LIB)return;const all=phOD(),p=odProg();const card=phCardP;const R=[`<div class="odnon"><div><b>Non sai cosa guardare?</b><p>Ti mostro un titolo alla volta: tu dici sì o no.</p></div><button type="button" class="phgo" data-pa="uttv">Inizia</button><div class="odtime" role="group" aria-label="Quanto tempo hai?"><span>Oppure scegli dal tempo che hai</span><button type="button" data-pa="oddur" data-k="s">Meno di 30 min</button><button type="button" data-pa="oddur" data-k="m">30–90 min</button><button type="button" data-pa="oddur" data-k="l">Oltre 90 min</button></div></div>`];
 const cont=Object.keys(p).filter(v=>pfOpen(p[v])).map(v=>({it:odFind(v),p:p[v]})).filter(x=>x.it).sort((a,b)=>b.p.at-a.p.at).slice(0,15);
 R.push(phRow("odc","Continua a guardare",cont.map(x=>card(x.it,{pct:x.p.d?x.p.t/x.p.d*100:0,lab:"Riprendi · "+(x.p.d?Math.max(1,Math.round((x.p.d-x.p.t)/60))+" min rimasti":"")}))));
 const my=myList().map(v=>odFind(v)).filter(Boolean);R.push(phRow("odl","La mia lista",my.slice(0,15).map(it=>card(it)),my.length>15?["odv","my"]:null));
 R.push(phRow("odn","Novità",all.filter(it=>it.pub&&!serKey(it)).sort((a,b)=>pubDn(b)-pubDn(a)).slice(0,20).map(it=>card(it,{poster:1,chip:pubDn(it)>=dnum(new Date())-2?"NUOVO":""})),["odnew",""]));
 const n={};all.forEach(it=>(it.cats||[]).forEach(c=>{n[c]=(n[c]||0)+1}));
 R.push(phRow("odg","Esplora per genere",CATS.filter(c=>n[c]>2).sort((a,b)=>n[b]-n[a]).map(c=>phGenere(c,all,n[c],"odgen")),null,"gen tutti"));
 /* le raccolte: una riga sola, si cambia con le etichette */
 const RC=OD_CATS.filter(c=>c[0]).map(([k,l])=>[k,l.replace("🎄 ",""),all.filter(it=>odCatOf(it)===k)]).filter(([k,,L])=>L.length>1||k==="originals"&&L.length),rc=RC.find(x=>x[0]===odRacc)||RC.find(x=>x[0]==="film")||RC[0];
 if(rc){const sk=new Set(),out=[];for(const it of rc[2]){const s=serKey(it);if(s){const key=s.name.toLowerCase();if(sk.has(key))continue;sk.add(key)}out.push(it);if(out.length>=18)break}
  R.push(phRow("odk","Le raccolte",out.map(it=>card(it,{poster:["film","film fantasy","fede","natale"].includes(rc[0])?1:0})),["odcat",rc[0]]).replace('<div class="phs">',`<div class="odchips odrc" role="group" aria-label="Scegli la raccolta">${RC.map(([k,l,L])=>`<button type="button" data-pa="odracc" data-k="${esc(k)}" aria-pressed="${k===rc[0]}" class="${k===rc[0]?"on":""}">${esc(l)} <small>${L.length}</small></button>`).join("")}</div><div class="phs">`))}
 const ar=odAiredRecent();R.push(phRow("oda","Appena andati in onda",ar.map(o=>card(o.it,{lab:o.lab})),["odv","rep"]));
 const se=phSeries();R.push(phRow("ods","Serie da seguire",Object.keys(se).filter(k=>se[k].eps.length>1).sort((a,b)=>se[b].eps.length-se[a].eps.length).map(k=>phCard({vid:se[k].eps[0].vid,title:se[k].name,ser:k,it:{}},{lab:se[k].eps.length+" episodi"}))));
 const cr={};all.forEach(it=>{const c=wpCreator(it);if(c)cr[c]=(cr[c]||0)+1});const C=Object.keys(cr).filter(c=>cr[c]>=2).sort((a,b)=>cr[b]-cr[a]).slice(0,16);
 R.push(phRow("odp","Case di produzione e creator",C.map(c=>`<button type="button" class="odcr2" data-pa="odprod" data-k="${esc(c)}"><span class="wav" style="background:${avCol(c)}" aria-hidden="true">${esc(((c.match(/[\p{L}\p{N}]/u)||["?"])[0]).toUpperCase())}</span><b>${esc(c)}</b><small>${cr[c]} titoli</small></button>`),null,"crs"));
 const h=R.join("");if(box.dataset.h!==h){const sc=(box.querySelector(".odrc")||{}).scrollLeft||0;box.dataset.h=h;box.innerHTML=h;const rc2=box.querySelector(".odrc");if(rc2)rc2.scrollLeft=sc}}
function odMy(){const box=document.getElementById("odmyv");if(!box)return;const L=myList().map(v=>odFind(v)).filter(Boolean),p=odProg();
 box.innerHTML=L.length?`<p class="odstat">${L.length} ${L.length===1?"titolo salvato":"titoli salvati"}</p><div class="odgrid">${L.map(it=>odCardP(it,p)).join("")}</div>`:'<div class="odempty odbud"><img class="buddy" src="img/buddy/curioso.webp" width="204" height="300" alt=""><b>La tua lista è vuota</b><span>Apri un titolo e tocca «La mia lista»: lo ritrovi qui.</span><button type="button" class="phgo" data-pa="odnew">Guarda le novità</button></div>'}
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
function odCountUpd(){const el=document.getElementById("odCount");if(!el||!LIB)return;const n=phOD().length;el.textContent=n+" titoli, gratis e senza registrazione"}
function odRefresh3(){if(curPage!=="ondemand")return;odCountUpd();odSpot();odSetView(odV,1)}
/* azioni delle schede (stessi pulsanti della Home) */
document.getElementById("ondemand").addEventListener("click",e=>{const b=e.target.closest("[data-pa]");if(b){const a=b.dataset.pa,v=b.dataset.v,k=b.dataset.k;e.stopPropagation();
  if(["odcat","cat","odgen","gen","odprod","odnew","oddur"].includes(a))odClearQ();
  if(a==="my"){myToggle(v);phMyPaint(v);return}
  if(a==="uttv"){utOpen({});return}
  if(a==="odracc"){odRacc=k;odExp();const f=document.querySelector(`#ph-odk [data-k="${k}"]`);if(f)f.focus({preventScroll:true});return}
  if(a==="odreset"){odFSet("*");return}
  if(a==="play"){odOpen(v)}else if(a==="info")location.hash="#guarda/"+v;else if(a==="ser"){phSeries();odOpenSeries(k)}else if(a==="live")phGoLive(b.dataset.ch);
  else if(a==="odcat"||a==="cat")odVai("c",k);else if(a==="odgen"||a==="gen")odVai("g",k);else if(a==="odprod")odVai("p",k);
  else if(a==="odnew")odVai("o","new");else if(a==="oddur")odVai("d",k);
  else if(a==="odv")odSetView(k);else if(a==="odspot"){odSpotI=+k;odSpot()}
  else if(a==="sqguide"){palCh=k===CH?"":k;location.hash="#jhtv";return}
  else if(a==="sqepg"){const dd=+b.dataset.dd,j=+b.dataset.j;location.hash="#jhtv";setTimeout(()=>epgDetail(k,dd,j),150);return}
  else if(a==="sqall"){location.hash="#jhtv";setTimeout(()=>{const i=document.getElementById("esq");i.value=k;esRun();i.scrollIntoView({block:"center"})},150);return}
  else if(a==="odmy"){myToggle(v);odSpot();if(odV==="exp")odExp()}
  if(["odcat","cat","odgen","gen","odprod","odnew","oddur"].includes(a))document.querySelector(".odseg").scrollIntoView({block:"start",behavior:"smooth"});return}
 const d=e.target.closest("#odmyv [data-od]");if(d)odOpen(d.dataset.od)});
const odqEl=document.getElementById("odq");odqEl.addEventListener("input",()=>{document.getElementById("odqx").hidden=!odqEl.value;if(odqEl.value.trim()){if(odSV==null)odSV=odV;if(odV!=="cat")odSetView("cat",1)}else if(odSV!=null){const v=odSV;odSV=null;odSetView(v,1)}});
document.getElementById("odqx").addEventListener("click",()=>{odqEl.value="";odqEl.dispatchEvent(new Event("input"));odqEl.focus()});
document.getElementById("odSort").addEventListener("change",e=>{odSortV=e.target.value;renderOD()});
document.getElementById("odYear").addEventListener("change",e=>{odYearV=e.target.value;renderOD()});
function odYearsFill(){const sel=document.getElementById("odYear");if(!sel||!LIB)return;const ys=[...new Set(LIB.map(x=>String(x.yr||"").trim()).filter(y=>/^\d{4}$/.test(y)))].sort((a,b)=>b-a);
 const sig=ys.join(",");if(sel.dataset.sig===sig)return;sel.dataset.sig=sig;const keep=odYearV;sel.innerHTML='<option value="">Tutti</option>'+ys.map(y=>`<option value="${y}">${y}</option>`).join("");sel.value=ys.includes(keep)?keep:""}
document.getElementById("odDurF").addEventListener("click",e=>{const b=e.target.closest("[data-odd]");if(b)odFSet("d",b.dataset.odd)});
document.getElementById("odSeen").addEventListener("click",()=>{odSeenV=!odSeenV;odFSet()});
document.getElementById("odAct").addEventListener("click",e=>{const b=e.target.closest("[data-odx]");if(b)odFSet(b.dataset.odx)});
document.getElementById("odFb").addEventListener("click",e=>{const on=document.getElementById("odFP").classList.toggle("on");e.currentTarget.setAttribute("aria-expanded",on)});
setInterval(()=>{if(curPage==="ondemand"&&LIB){if(!document.getElementById("odCount").dataset.ok){document.getElementById("odCount").dataset.ok=1;odRefresh3()}}},1000);
setInterval(()=>{if(curPage==="ondemand"&&LIB&&odV==="exp"&&!document.hidden)odExp()},60000);
/* ===== Ricerca unica (14/12/2026): un solo pulsante «Cerca e guarda»; la ricerca dell'On Demand trova anche dirette, palinsesto, canali, creator e sezioni ===== */
const SR_PAGES=[["Guida TV","#jhtv","guide","Il palinsesto ora per ora"],["JH Originals","#originals","star","Le produzioni di JH STUDIOS"],["JH TV ufficiale","#jhtv-ufficiale","film","Le produzioni ufficiali di JH STUDIOS"],["JH Associazioni","#associazioni","film","Persone, progetti e territorio"],["APEX FRAME","#apexframe","film","Cinema breve"],["RAWFFAME","#rawffame","film","Cinema indipendente"],["JH NEWS · il quotidiano","./news.html","film","Notizie da Palermo, Sicilia, Italia e mondo"],["JH Social","./social.html","chat","Post, storie e Shorts dei creator"],["Community","#community","chat","Saluti, proposte, commenti"],["Proponi il tuo programma","#proponi","film","Spazio agli autori indipendenti"],["Chi siamo","#chisiamo","info","Identità, redazione e missione"],["Contatti","#contatti","chat","Rimozioni, problemi e altre richieste"],["Lavora con noi","#lavora","brief","Candidature e collaborazioni"],["Pubblicità","#pubblicita","mega","Sponsor e attività commerciali"],["Note legali e diritti","#legale","shield","Contenuti, privacy, rimozioni"],["Profilo","#profilo","user","Lista, cronologia e impostazioni"],["Dirette TV","#top","tv","I 6 canali in onda ora"],["Home","#home","home","In evidenza e novità"],...fpDefs().map(f=>[f.name,fpHref(f),"star",f.desc])];
const srNorm=x=>String(x||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
const srRecent=()=>{try{return JSON.parse(localStorage.getItem("jh_srch")||"[]")}catch(e){return[]}};
function srSave(q){q=String(q||"").trim();if(q.length<2)return;const L=srRecent().filter(x=>srNorm(x)!==srNorm(q));L.unshift(q);try{localStorage.setItem("jh_srch",JSON.stringify(L.slice(0,8)))}catch(e){}}
function srQuick(){const box=document.getElementById("odQuick");if(!box)return;const q=srNorm(document.getElementById("odq").value.trim());if(q.length<2){box.hidden=true;box.innerHTML="";return}
 const has=t=>srNorm(t).includes(q);const sec=[];const n=new Date(),m=n.getHours()*60+n.getMinutes();
 /* quando va in onda: stessa ricerca della Guida TV, su tutti i canali e i prossimi 7 giorni */
 const now=Date.now(),T=odW(q).trim().split(" ");let tv=[];try{const once=new Set();tv=esIndex().filter(r=>{if(r.atE<=now)return false;const k=odW(r.k);return T.every(t=>k.includes(" "+t))}).sort((a,b)=>a.at-b.at).filter(r=>{const k=r.ch+r.p[1];return!once.has(k)&&once.add(k)})}catch(e){}
 if(tv.length)sec.push(`<div class="sqs"><h4>Quando va in onda <small>prossimi 7 giorni</small></h4>${tv.slice(0,4).map(r=>{const on=now>=r.at,d=new Date(r.at),day=r.dd===0?"Oggi":r.dd===1?"Domani":GGL[d.getDay()]+" "+d.getDate(),rem=!on&&remHas(r.p[3],r.at);
   return`<button type="button" class="sqi" ${on?`data-pa="live" data-ch="${r.ch}"`:`data-pa="sqepg" data-k="${r.ch}" data-dd="${r.dd}" data-j="${r.j}"`}><span class="sqb c-${r.ch}">${CHNUM[r.ch]}</span><span><b>${esc(oaClean(r.p[1]))}</b><small>${on?"In onda ora":day+" alle "+hhmm(((r.p[5]%1440)+1440)%1440)} · ${esc(CHS[r.ch].name)}${rem?" · 🔔":""}</small></span><em>${on?"Guarda":"Orari"}</em></button>`}).join("")}${tv.length>4?`<button type="button" class="sqmore" data-pa="sqall" data-k="${esc(document.getElementById("odq").value.trim())}">Tutti gli orari nella Guida TV ›</button>`:""}</div>`);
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
 const hq=document.getElementById("hsq");if(hq){const go=()=>{const v=hq.value;hq.value="";hq.blur();if(curPage!=="ondemand")location.hash="#ondemand";setTimeout(()=>{if(v){q.value=v;q.dispatchEvent(new Event("input"))}q.focus()},curPage==="ondemand"?0:120)};
  hq.addEventListener("focus",go);const f=document.getElementById("hsearch");if(f)f.addEventListener("submit",e=>{e.preventDefault();go()})}})();
