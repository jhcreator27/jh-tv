// ================= ON DEMAND =================
const OD_CATS=[["","Tutti"],["originals","JH Originals"],["autori","Autori indipendenti"],["documentari e report","Documentari e report"],["film","Film"],["film fantasy","Film fantasy"],["ragazzi e giovani","Ragazzi e giovani"],["nerd","Nerd"],["fede","Fede"],["dirette","Dirette"],["tv","Dal palinsesto TV"],["natale","🎄 Natale"]];
let odCat="",odGenV="",odProV="",odSegnato="",odPl=null,odCur=null,odT=null,odWasLive=false;
const odCatOf=it=>it.src==="live"?"dirette":it.src==="tv"?"tv":it.tipo==="originals"?"originals":it.tipo==="autori"?"autori":it.tipo==="natale"?"natale":it.tipo==="pasqua"?"pasqua":({mattina:"documentari e report",pomeriggio:"film","prima serata":"film","seconda serata":"film"}[it.f]||it.f||"film");
const odLabel=c=>(OD_CATS.find(x=>x[0]===c)||[0,"JH TV"])[1].replace("🎄 ","");
const odProg=()=>{try{return JSON.parse(localStorage.getItem("jh_od")||"{}")}catch(e){return{}}};
const odSave=(id,t,d)=>{try{const p=odProg();if(id===odSegnato)return;if(d&&t/d>0.95)p[id]={t:Math.floor(d),d:Math.floor(d),at:Date.now()};/* finito: resta segnato come visto */else p[id]={t:Math.floor(t),d:Math.floor(d||0),at:Date.now()};localStorage.setItem("jh_od",JSON.stringify(p))}catch(e){}};
const odFmt=s=>{s=Math.round(s||0);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+" h "+String(m).padStart(2,"0"):m+" min"};
/* ===== Sincronizzazione TV ↔ On Demand: un solo catalogo con tutto quello che va in onda (Libreria + scheda Palinsesto + Dirette concluse), senza doppioni e nel rispetto dei diritti ===== */
let ODX=null,ODXSIG="",BLOCKVID=new Set();
const odNoOD=d=>/solo\s*(in\s*)?(tv|diretta|onda)|no\s*on\s*demand|niente\s*on\s*demand/i.test(String(d||""));
const odNorm=s=>String(s||"").toLowerCase().replace(/^🎄\s*(natale su jh tv · )?/,"").replace(/\b(replica|in replica|r)\b[:·-]?/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
function liveDone(x){const now=Date.now();const m=String(x.g||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
 if(m){const d=new Date(+m[3],+m[2]-1,+m[1]);return d.getTime()+x.t*60000+(x.dur||3600)*1000<now}
 for(let k=0;k<8;k++){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-k);if(dirDay(x.g,d)){const d0=new Date(d);d0.setHours(0,0,0,0);if(d0.getTime()+x.t*60000+(x.dur||3600)*1000<now)return true}}return false}
function odxBuild(force){if(!LIB)return ODX;const hr=new Date();const sig=[LIBSIG.length,LIBSIG.slice(-60),DIRSIG.length,RAW?RAW.length:0,RAW?JSON.stringify(RAW).length:0,hr.getDate(),hr.getHours(),ONLYAUTH,JHQuiz.available().map(e=>e.id).join(",")].join("|");if(!force&&sig===ODXSIG&&ODX)return ODX;ODXSIG=sig;
 const out=[],byVid=new Map(),byTitle=new Map();
 const add=(it)=>{if(!it.vid||byVid.has(it.vid)||BLOCKVID.has(it.vid))return;const k=odNorm(it.title);if(it.src&&byTitle.has(k))return;byVid.set(it.vid,it);if(!byTitle.has(k))byTitle.set(k,it);out.push(it)};
 for(const it of LIB)if(!odNoOD(it.dir))add(it);
 for(const e of JHQuiz.available())add({id:e.id,vid:e.id,title:"LA SFIDA · "+e.title,sub:"Quiz originale JHTV · Rispondi nei commenti entro "+new Date(e.cutoffAt).toLocaleString("it-IT",{timeZone:"Europe/Rome"})+". Soluzioni nella prossima puntata.",dur:e.duration,f:"intrattenimento",tipo:"originals",gen:"Quiz",dir:"propri",on:true,note:"",cr:"JH STUDIOS",pub:e.date.split("-").reverse().join("/"),cats:["Quiz"],src:"quiz",quiz:e});
 /* programmi della scheda Palinsesto che non sono in Libreria (serate speciali, puntate fisse) */
 if(RAW)RAW.slice(1).forEach(r=>{const vid=vidId(r[4]);const title=String(r[2]||"").trim();if(!vid||!title)return;const g=String(r[0]||"").trim(),t=toMin(r[1]);
   const m=g.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m&&t!=null&&new Date(+m[3],+m[2]-1,+m[1]).getTime()+t*60000>Date.now())return;
   const sub=String(r[3]||"").trim(),dur=toSec(r[6])||3600;const it={id:"p"+vid,vid,title,sub,dur,f:dur<3000?"documentari e report":"film",tipo:"normale",gen:"",dir:"",on:true,note:"",cr:"",pub:m?g:"",src:"tv"};
   try{it.cats=catParse("",it)}catch(e){it.cats=[]}it.gen=(it.cats||[]).join(" · ");add(it)});
 /* dirette concluse: restano da rivedere (colonna «On Demand» della scheda Dirette su NO per escluderle) */
 (DIRS||[]).forEach(x=>{if(x.od===false||!x.vid||!liveDone(x))return;const m=String(x.g||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
   add({id:"l"+x.vid,vid:x.vid,title:x.title,sub:x.sub||"Diretta di JH TV",dur:x.dur||3600,f:"dirette",tipo:"diretta",cats:["Live e dirette"],gen:"Live e dirette",dir:"",on:true,note:"",cr:"",pub:m?x.g:"",src:"live"})});
 ODX=out;return ODX}
const odItems=()=>odxBuild()||LIB||[];
const odFind=vid=>vid?odItems().find(x=>x.vid===vid)||null:null;
function odxRefresh(){const before=ODX?ODX.length+"|"+ODX.map(x=>x.vid).join().length:"";odxBuild(true);const after=ODX?ODX.length+"|"+ODX.map(x=>x.vid).join().length:"";
 if(before!==after){try{renderOD()}catch(e){}}}
setInterval(()=>{if(LIB)odxRefresh()},300000);
function odCard(it,p,lab){const pr=p[it.vid];const seen=odSeenIt(pr),pct=pr&&pr.d&&!seen?Math.min(100,pr.t/pr.d*100):0;
 return`<button class="odc" data-od="${esc(it.vid)}"><div class="th"><img loading="lazy" src="${it.quiz?esc(it.quiz.poster):"https://i.ytimg.com/vi/"+esc(it.vid)+"/hqdefault.jpg"}" alt="">${lab?`<span class="cat">${esc(lab)}</span>`:it.tipo==="adulti"?'<span class="cat vm">VM 14</span>':""}${seen?'<span class="vis">Visto</span>':""}<span class="du">${esc(phDur(it.dur))}</span>${pct?`<span class="pg"><i style="width:${pct}%"></i></span>`:""}</div><b>${esc(it.title.replace(/^🎄\s*/,""))}</b><small>${esc([(it.cats||[])[0]||odLabel(odCatOf(it)),phYear(it)].filter(Boolean).join(" · "))}</small></button>`}
const odCardP=(it,p)=>{const on=myList().includes(it.vid);return`<div class="phkw odcw">${odCard(it,p)}<button type="button" class="phx2 phpl" data-pa="my" data-v="${esc(it.vid)}" aria-pressed="${on}" aria-label="La mia lista: ${esc(phT(it.title))}">${on?"✓":"＋"}</button></div>`};
function odSeenIt(pr){return !!(pr&&pr.d&&pr.t>pr.d-120)}
let odShow=12,odKeyPrev="",odLast=[];
function odAiredRecent(){const out=[],seen=new Set();for(let k=0;k<3&&out.length<14;k++){let L=[];try{L=rpItems(k)}catch(e){}const d=new Date();d.setDate(d.getDate()-k);
  for(const p of L){if(p[5]<0||seen.has(p[3])||isSpot(p))continue;const it=odFind(p[3]);if(!it)continue;seen.add(p[3]);out.push({it,lab:(k===0?"Oggi":k===1?"Ieri":GGL[d.getDay()])+" · "+p[0]})}}return out.slice(0,14)}
function renderOD(){const box=document.getElementById("odlist");if(!LIB){return}try{odYearsFill()}catch(e){}
 const q=document.getElementById("odq").value.trim(),p=odProg(),mob=matchMedia("(max-width:760px)").matches;const kk=[odCat,odGenV,odProV,q].join("|");if(odKeyPrev!==kk){odKeyPrev=kk;odShow=mob?(q?6:12):24}const lim=odShow;
 const xm=isXmasDay(new Date()),all=odItems().filter(it=>q||xm||odCat==="natale"||odCatOf(it)!=="natale");
 const crOf=it=>wpCreator(it);
 const inSel=(it,no)=>(no==="c"||!odCat||odCatOf(it)===odCat)&&(no==="g"||!odGenV||(it.cats||[]).includes(odGenV))&&(no==="p"||!odProV||crOf(it)===odProV);
 /* la ricerca guarda in tutto il catalogo, senza il filtro di categoria */
 const S=q?odSearch(q,all):null;let L=S?S.L:all.filter(it=>inSel(it));
 const tot=L.length;try{L=odTools(L)}catch(e){}odLast=L;
 let html="";
 if(!q&&odProV){const n=L.length;const jh=/^jh /i.test(odProV);html+=`<div class="odcrh glass"><span class="wav${jh?" jh":""}" style="${jh?"":"background:"+avCol(odProV)}" aria-hidden="true">${jh?"":esc(((odProV.match(/[\p{L}\p{N}]/u)||["?"])[0]).toUpperCase())}</span><div><small>${/studios/i.test(odProV)?"Produzione JH STUDIOS":jh?"Selezione JH TV":"Creator / casa di produzione"}</small><b>${esc(odProV)}</b><span>${n} ${n===1?"contenuto":"contenuti"} su JH TV</span></div></div>`}
 if(L.length)html+=`<div class="odgrid">${L.slice(0,lim).map(it=>odCardP(it,p)).join("")}</div>${L.length>lim?`<button class="odmore" type="button" data-odmore="1">Mostra altri ${Math.min(mob?12:24,L.length-lim)} di ${L.length-lim} ›</button>`:""}`;
 else{const n={};all.forEach(it=>(it.cats||[]).forEach(c=>{n[c]=(n[c]||0)+1}));const G=Object.keys(n).sort((a,b)=>n[b]-n[a]).slice(0,6);
  html+=`<div class="odempty odbud"><img class="buddy" src="img/buddy/curioso.webp" width="204" height="300" alt=""><b>${tot?"Nessun titolo con questi filtri":q?"Non abbiamo «"+esc(q)+"»":"Qui non c'è ancora niente"}</b>${tot?`<span>Senza filtri ce ne sono ${tot}.</span><button type="button" class="phgo" data-pa="odreset">Togli i filtri</button>`:`<span>Prova con un genere, o chiedi il titolo alla redazione.</span><div class="sqchips">${G.map(g=>`<button type="button" data-pa="odgen" data-k="${esc(g)}">${esc(g)}</button>`).join("")}</div><a class="phinf" href="#community">Chiedi un titolo</a>`}</div>`}
 document.getElementById("ondemand").classList.toggle("odnone",!!q&&!tot);
 box.innerHTML=html;const mb=box.querySelector("[data-odmore]");if(mb)mb.onclick=()=>{const n=odShow;odShow+=mob?12:24;renderOD();const c=box.querySelectorAll(".odc")[n];if(c)c.focus({preventScroll:true})};
 /* ogni filtro mostra solo le scelte che, con gli altri filtri attivi, portano a qualcosa */
 const conta=(k,f)=>{const n={};all.filter(it=>inSel(it,k)).forEach(it=>f(it).forEach(c=>{n[c]=(n[c]||0)+1}));return n},nc=conta("c",it=>[odCatOf(it)]);
 document.getElementById("odchips").innerHTML=OD_CATS.filter(c=>!c[0]||nc[c[0]]||c[0]===odCat).map(c=>`<button role="tab" aria-selected="${c[0]===odCat}" class="${c[0]===odCat?"on":""}" data-odc="${c[0]}">${c[1].replace("🎄 ","")}</button>`).join("");{const c=document.getElementById("odchips"),b=c.querySelector(".on");if(b&&c.dataset.v!==odCat){c.dataset.v=odCat;c.scrollLeft=b.offsetLeft-c.offsetLeft-60}}
 const scelte=(id,val,n,L,tutti)=>{const el=document.getElementById(id),h=`<option value="">${tutti}</option>`+L.filter(c=>n[c]||c===val).map(c=>`<option value="${esc(c)}">${esc(c)} (${n[c]||0})</option>`).join("");if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}el.value=val};
 const ng=conta("g",it=>it.cats||[]),np=conta("p",it=>[crOf(it)]);scelte("odGen",odGenV,ng,CATS,"Tutti");scelte("odPro",odProV,np,Object.keys(np).concat(odProV&&!np[odProV]?[odProV]:[]).sort((a,b)=>a.localeCompare(b,"it")),"Tutte");
 const st=document.getElementById("odstat"),n=L.length;st.textContent=q?(S.fuzzy&&n?"Nessun titolo esatto per «"+q+"». Forse cercavi:":n?(n===1?"1 titolo":n+" titoli")+" per «"+q+"»":""):n===1?"1 titolo":n+" titoli";odActUpd()}
document.getElementById("odq").addEventListener("input",renderOD);
document.getElementById("odchips").addEventListener("click",e=>{const b=e.target.closest("[data-odc]");if(b){odCat=b.dataset.odc;renderOD()}});
document.getElementById("odGen").addEventListener("change",e=>odFSet("g",e.target.value));document.getElementById("odPro").addEventListener("change",e=>odFSet("p",e.target.value));
document.getElementById("odlist").addEventListener("click",e=>{const b=e.target.closest("[data-od]");if(b)odOpen(b.dataset.od)});

/* ===== Player JH TV per l'On Demand: comandi nostri sotto il video (il video resta nel player ufficiale di YouTube) ===== */
function ytAdapter(p){return{yt:true,play:()=>p.playVideo(),pause:()=>p.pauseVideo(),playing:()=>{const s=p.getPlayerState();return s===1||s===3},cur:()=>p.getCurrentTime()||0,dur:()=>p.getDuration()||0,seek:t=>p.seekTo(t,true),
 buf:()=>{try{return p.getVideoLoadedFraction()||0}catch(e){return 0}},muted:()=>p.isMuted(),mute:()=>p.mute(),unmute:()=>p.unMute(),vol:v=>v==null?p.getVolume():p.setVolume(v),rate:r=>r==null?p.getPlaybackRate():p.setPlaybackRate(r),
 cc:on=>{try{if(on){p.loadModule("captions");p.setOption("captions","track",{languageCode:"it"})}else p.unloadModule("captions")}catch(e){}}}}
function videoAdapter(v){return{yt:false,play:()=>v.play().catch(()=>{}),pause:()=>v.pause(),playing:()=>!v.paused&&!v.ended,cur:()=>v.currentTime||0,dur:()=>v.duration||0,seek:t=>{v.currentTime=t},
 buf:()=>{try{return v.buffered.length?v.buffered.end(v.buffered.length-1)/(v.duration||1):0}catch(e){return 0}},muted:()=>v.muted,mute:()=>{v.muted=true},unmute:()=>{v.muted=false},vol:x=>x==null?Math.round(v.volume*100):(v.volume=x/100),rate:r=>r==null?v.playbackRate:(v.playbackRate=r),cc:()=>{},_el:v}}
const odUI=(()=>{const $=id=>document.getElementById(id);let A=null,T=null,drag=false,nextT=null,ccOn=false,nextGo=null,autoN=0;/* dopo 3 video partiti da soli chiediamo «Ci sei ancora?» */["pointerdown","keydown"].forEach(e=>document.addEventListener(e,()=>{autoN=0},true));const RATES=[1,1.25,1.5,2,0.75];
 const tf=s=>{s=Math.max(0,Math.floor(s||0));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+":"+String(m).padStart(2,"0"):m)+":"+String(x).padStart(2,"0")};
 function paint(){if(!A)return;let c=0,d=0;try{c=A.cur();d=A.dur()}catch(e){}const p=d?Math.min(100,c/d*100):0;if(!drag){$("odpl").style.width=p+"%";$("odkn").style.left=p+"%";$("odtr").setAttribute("aria-valuenow",Math.round(p));$("odcur").textContent=tf(c)}
  $("oddur").textContent=tf(d);try{$("odbf").style.width=Math.min(100,A.buf()*100)+"%"}catch(e){}
  const pl=(()=>{try{return A.playing()}catch(e){return false}})();ico("odpp",pl?"pause":"play");$("odpp").setAttribute("aria-label",pl?"Pausa":"Riproduci");fine(c,d);
  let mu=false;try{mu=A.muted()}catch(e){}ico("odmu",mu?"mute":"vol");$("odmu").setAttribute("aria-label",mu?"Attiva audio":"Disattiva audio")}
 const ico=(id,n)=>{const u=$(id).querySelector("use");if(u.getAttribute("href")!=="#i-"+n)u.setAttribute("href","#i-"+n)};
 /* a che ora finisce, se continui da qui: tiene conto di pausa e velocità */
 function fine(c,d){const e=$("wfine");let r=1;try{r=A.rate()||1}catch(x){}const m=d>600&&d-c>60?"Finisce alle "+hhmm(Math.floor(((Date.now()+(d-c)*1000/r)-new Date().setHours(0,0,0,0))/60000)%1440):"";if(e.textContent!==m)e.textContent=m}
 function nextBtn(){const b=document.querySelector("#oeps:not([hidden]) button.on");const n=b&&b.nextElementSibling;$("odnext").hidden=!n;return n}
 function attach(a){A=a;clearInterval(T);T=setInterval(paint,250);$("odcc").hidden=!a.yt;ccOn=!!(A11Y&&A11Y.cc);$("odcc").setAttribute("aria-pressed",ccOn);try{$("odvl").value=a.vol()}catch(e){}$("odrt").textContent="1×";
  if(!a.yt&&a._el){a._el.addEventListener("ended",()=>state(0));a._el.addEventListener("waiting",()=>state(3));a._el.addEventListener("playing",()=>state(1))}setTimeout(nextBtn,100);paint()}
 function reset(){clearTimeout(nextT);$("odst").textContent="";$("odst").className="odst";$("odpl").style.width="0";$("odkn").style.left="0";$("odbf").style.width="0";$("odcur").textContent="0:00";$("oddur").textContent="0:00"}
 function detach(){clearInterval(T);clearTimeout(nextT);A=null}
 function state(s){const st=$("odst");if(s===3){st.textContent="Caricamento…";st.className="odst wait"}else if(s===1){st.textContent="";st.className="odst"}
  else if(s===0){clearTimeout(nextT);const n=nextBtn(),x=n?null:wpNext();if(!n&&!x){st.textContent="Fine";st.className="odst"}else{
   const go=()=>{n?n.click():wpGo(x.vid)},lab=n?"Prossimo episodio":"Prossimo: «"+esc(oaClean(x.title))+"»";st.className="odst nx";let k=10;
   const ask=autoN>=3||wpLS("jh_next",1)===0;st.innerHTML=(autoN>=3?"Ci sei ancora? ":"")+lab+(ask?"":' <span aria-hidden="true">tra <b id="odnk"></b> s</span>')+' <button type="button" id="odnx1">Guarda ora</button>'+(ask?"":'<button type="button" id="odnx2">Annulla</button>');
   /* il conto cambia solo il numero: i pulsanti restano fermi sotto il dito e per chi usa la tastiera */
   const tick=()=>{if(ask)return;const b=$("odnk");if(!b)return;b.textContent=k;if(k--<=0){autoN++;go();return}nextT=setTimeout(tick,1000)};
   nextGo=go;tick();try{st.scrollIntoView({block:"nearest"})}catch(e){}}}paint()}
 function error(code,vid){const st=$("odst");st.className="odst err";st.innerHTML=(code===101||code===150?"Questo video si può vedere solo su YouTube":"Video non disponibile")+' · <a href="https://www.youtube.com/watch?v='+encodeURIComponent(vid)+'" target="_blank" rel="noopener">Apri su YouTube ↗</a>'}
 const act={pp:()=>{if(!A)return;A.playing()?A.pause():A.play();setTimeout(paint,80)},sk:n=>{if(!A)return;const d=A.dur();A.seek(Math.max(0,Math.min(d?d-1:1e9,A.cur()+n)));setTimeout(paint,80)},
  mu:()=>{if(!A)return;A.muted()?A.unmute():A.mute();setTimeout(paint,80)},fs:()=>{const b=document.querySelector("#odm .odbox");if(!b.requestFullscreen&&!b.webkitRequestFullscreen){toast("Ruota il telefono: il video riempie lo schermo");return}try{document.fullscreenElement?document.exitFullscreen():(b.requestFullscreen||b.webkitRequestFullscreen).call(b)}catch(e){}},
  cc:()=>{if(!A||!A.yt)return;ccOn=!ccOn;A.cc(ccOn);$("odcc").setAttribute("aria-pressed",ccOn)},rt:()=>{if(!A)return;const i=(RATES.indexOf(A.rate())+1)%RATES.length;A.rate(RATES[i]);$("odrt").textContent=String(RATES[i]).replace(".",",")+"×"}};
 $("odpp").onclick=act.pp;$("odmu").onclick=act.mu;$("odfs").onclick=act.fs;$("odcc").onclick=act.cc;$("odrt").onclick=act.rt;$("odnext").onclick=()=>{const n=nextBtn();n&&n.click()};
 document.querySelectorAll("[data-odsk]").forEach(b=>b.onclick=()=>act.sk(+b.dataset.odsk));
 $("odvl").oninput=e=>{if(!A)return;const v=+e.target.value;A.vol(v);if(v>0&&A.muted())A.unmute();if(v===0)A.mute();paint()};
 $("odst").addEventListener("click",e=>{if(e.target.id==="odnx1"){clearTimeout(nextT);nextGo&&nextGo();return}if(e.target.id==="odnx2"){clearTimeout(nextT);$("odst").textContent="";}});
 const tr=$("odtr");const pos=e=>{const R=tr.getBoundingClientRect();const x=(e.touches?e.touches[0].clientX:e.clientX);return Math.max(0,Math.min(1,(x-R.left)/R.width))};
 const show=f=>{if(!A)return;const d=A.dur();$("odtip").textContent=tf(f*d);$("odtip").style.left=f*100+"%"};
 tr.addEventListener("pointermove",e=>{show(pos(e));tr.classList.add("hov")});tr.addEventListener("pointerleave",()=>tr.classList.remove("hov"));
 tr.addEventListener("pointerdown",e=>{if(!A)return;drag=true;tr.setPointerCapture&&tr.setPointerCapture(e.pointerId);const f=pos(e);$("odpl").style.width=f*100+"%";$("odkn").style.left=f*100+"%";show(f)});
 tr.addEventListener("pointermove",e=>{if(!drag)return;const f=pos(e);$("odpl").style.width=f*100+"%";$("odkn").style.left=f*100+"%";$("odcur").textContent=tf(f*A.dur())});
 tr.addEventListener("pointerup",e=>{if(!drag||!A)return;drag=false;A.seek(pos(e)*A.dur());setTimeout(paint,120)});
 tr.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"){e.preventDefault();act.sk(-10)}if(e.key==="ArrowRight"){e.preventDefault();act.sk(10)}});
 document.addEventListener("keydown",e=>{if(!document.getElementById("odm").classList.contains("on")||!A)return;if(/input|textarea|select/i.test((e.target.tagName||""))&&e.target.id!=="odvl")return;
  const k=e.key.toLowerCase();if(k===" "||k==="k"){if(e.target.tagName==="BUTTON")return;e.preventDefault();act.pp()}else if(k==="j"){act.sk(-10)}else if(k==="l"){act.sk(10)}else if(k==="m"){act.mu()}else if(k==="f"){act.fs()}else if(k==="c"){act.cc()}});
 return{attach,detach,reset,state,error}})();
function odOpen(vid,fb){document.getElementById("oeps").hidden=true;const it=odFind(vid)||(fb?Object.assign({vid},fb):null);if(!it)return;odCur=it;try{const o=document.getElementById("odadd");const x=myList().includes(vid);o.hidden=!LIB||!LIB.some(z=>z.vid===vid);o.setAttribute("aria-pressed",x);o.textContent=x?"✓ Nella lista":"＋ La mia lista"}catch(e){}
 odWasLive=playing&&(mode==="prog"||mode==="intro");try{if(player&&player.pauseVideo)player.pauseVideo()}catch(e){}tv.querySelectorAll("video").forEach(v=>{try{v.pause()}catch(e){}});
 document.getElementById("odt").textContent=String(it.title).replace(/^🎄\s*(Natale su JH TV · )?/,"");document.getElementById("ods").textContent=it.sub||"";
 document.getElementById("odyt").hidden=!!it.quiz;document.getElementById("odyt").href=it.quiz?"#ondemand":"https://www.youtube.com/watch?v="+vid;
 const m=document.getElementById("odm");m.classList.add("on");document.body.style.overflow="hidden";
 // Il focus iniziale non deve sottrarre quello già scelto dall'utente, né riaprire un dialogo chiuso/sostituito.
 const focusClose=()=>{if(m.classList.contains("on")&&odCur===it&&!m.contains(document.activeElement))document.getElementById("odx").focus()};
 const pr0=odProg()[vid],start=odSeenIt(pr0)?0:(pr0||{}).t||0;odSegnato="";(document.getElementById("odp")?document.getElementById("odp").outerHTML='<div id="odp"></div>':document.querySelector("#odm .odv").innerHTML='<div id="odp"></div>');
 if(it.quiz){const ep=it.quiz;const v=document.createElement("video");v.id="odp";v.src=ep.url;v.playsInline=true;v.preload="metadata";v.style.cssText="width:100%;height:100%;object-fit:contain;";document.getElementById("odp").replaceWith(v);odUI.reset();odUI.attach(videoAdapter(v));v.addEventListener("loadedmetadata",()=>{if(Math.abs(v.duration-ep.duration)>3){v.pause();odUI.state(3);return}try{v.currentTime=Math.max(0,Math.min(v.duration-1,start-3))}catch(e){}v.play().catch(()=>{})},{once:true});clearInterval(odT);odT=setInterval(()=>{if(v.currentTime>5)odSave(vid,v.currentTime,v.duration)},5000);setTimeout(focusClose,300);return}
 const mk=()=>{odUI.reset();odPl=new YT.Player("odp",{host:"https://www.youtube-nocookie.com",videoId:vid,playerVars:{autoplay:1,controls:0,disablekb:1,fs:0,iv_load_policy:3,rel:0,playsinline:1,modestbranding:1,cc_load_policy:A11Y.cc?1:0,cc_lang_pref:"it",hl:"it",start:Math.max(0,start-3)},
  events:{onReady:e=>{odUI.attach(ytAdapter(e.target));try{e.target.playVideo()}catch(err){}},onStateChange:e=>odUI.state(e.data),onError:e=>odUI.error(e.data,vid)}});
  clearInterval(odT);odT=setInterval(()=>{try{if(odPl&&odPl.getCurrentTime){const t=odPl.getCurrentTime(),d=odPl.getDuration();if(t>5)odSave(vid,t,d)}}catch(err){}},5000)};
 if(window.YT&&YT.Player)mk();else{try{ytApi()}catch(e){}const iv=setInterval(()=>{if(window.YT&&YT.Player){clearInterval(iv);mk()}},300)}
 setTimeout(focusClose,300)}
function odClose(){clearInterval(odT);odUI.detach();try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}try{const v=document.getElementById("odp");if(v&&v.tagName==="VIDEO"){v.pause();v.outerHTML='<div id="odp"></div>'}}catch(e){}try{if(odPl&&odCur){const t=odPl.getCurrentTime(),d=odPl.getDuration();if(t>5)odSave(odCur.vid,t,d)}odPl&&odPl.destroy()}catch(e){}odPl=null;
 document.getElementById("odm").classList.remove("on");document.body.style.overflow="";renderOD();if(odWasLive){if(mode==="intro"){const v=tv.querySelector("video.intro");if(v)v.play().catch(()=>{})}else goLive()}}
document.getElementById("odx").addEventListener("click",()=>odClose());
document.getElementById("odm").addEventListener("click",e=>{if(e.target.id==="odm"&&!e.target.classList.contains("watch"))odClose()});
document.addEventListener("keydown",e=>{if((e.key==="Escape"||e.keyCode===10009||e.keyCode===461)&&document.getElementById("odm").classList.contains("on")){e.preventDefault();odClose()}});
setInterval(()=>{if(LIB&&!document.getElementById("odlist").querySelector(".odgrid")&&!document.getElementById("odq").value)renderOD()},1500);

/* ===== Pagina dedicata di ogni video On Demand (#guarda/ID): visualizzazioni, Mi piace, commenti, condivisione, preferiti, correlati ===== */
const WP={vid:"",it:null,pushed:false,viewed:false,want:"",relBy:"",cats:null};
const WNS="https://abacus.jasoncameron.dev",WNSP="jhtv-eu";
const wpNum=n=>{try{return new Intl.NumberFormat("it-IT",{notation:n>=10000?"compact":"standard",maximumFractionDigits:1}).format(n)}catch(e){return String(n)}};
async function wpCount(op,k){try{const ac=new AbortController();const t=setTimeout(()=>ac.abort(),5000);const r=await fetch(WNS+"/"+op+"/"+WNSP+"/"+k,{signal:ac.signal,cache:"no-store"});clearTimeout(t);if(r.status===404)return 0;if(!r.ok)return null;const j=await r.json();return typeof j.value==="number"?j.value:null}catch(e){return null}}
const wpLS=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||"")??d}catch(e){return d}};
const wpSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function wpCreator(it){if(it.cr)return it.cr;const s=String(it.sub||"");const m=s.match(/(?:^|·)\s*(?:dal canale|da)\s+([^·]+?)\s*$/i);if(m)return m[1].replace(/\s*\(@[\w.-]+\)$/,"").trim();
 if(it.tipo==="originals")return"JH STUDIOS";const c=s.match(/·\s*di e con\s+([^·]+)$/i);if(c)return c[1].trim();return"JH TV"}
function wpDate(it){const m=String(it.pub||"").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m)return new Date(+m[3],+m[2]-1,+m[1],12);const g=String(it.pub||"").match(/Date\((\d+),(\d+),(\d+)/);if(g)return new Date(+g[1],+g[2],+g[3],12);return null}
function wpAgo(d){const days=Math.floor((Date.now()-d)/864e5);if(days<1)return"oggi";if(days<2)return"ieri";if(days<7)return days+" giorni fa";if(days<30){const w=Math.floor(days/7);return w===1?"1 settimana fa":w+" settimane fa"}if(days<365){const m=Math.floor(days/30);return m===1?"1 mese fa":m+" mesi fa"}const y=Math.floor(days/365);return y===1?"1 anno fa":y+" anni fa"}
const wpCats=it=>(it.cats&&it.cats.length?it.cats:[]).filter(Boolean);
/* il prossimo passaggio su uno qualsiasi dei canali; la ripresa dopo un TG non è un passaggio nuovo */
function wpNextAir(vid){const now=Date.now();let b=null;for(const r of esIndex())if(r.p[3]===vid&&!tgOffset(r.p)&&r.atE>now&&(!b||r.at<b.at))b=r;return b&&{at:b.at,live:b.at<=now,dd:b.dd,ch:b.ch}}
function wpRelated(it){const cr=wpCreator(it).toLowerCase(),c0=wpCats(it),p=odProg();const xmas=isXmasDay(new Date());
 const pool=odItems().filter(x=>x.on&&x.vid&&x.vid!==it.vid&&!(odCatOf(x)==="natale"&&!xmas));
 if(WP.relBy==="creator")return pool.filter(x=>wpCreator(x).toLowerCase()===cr);
 if(WP.relBy&&WP.relBy!=="@brevi")return pool.filter(x=>wpCats(x).includes(WP.relBy));
 const h=s=>{let n=0;for(const ch of s+it.vid)n=(n*31+ch.charCodeAt(0))%997;return n/997};
 return pool.filter(x=>WP.relBy!=="@brevi"||x.dur>0&&x.dur<=3600).map(x=>{const cx=wpCats(x);let sc=cx.filter(c=>c0.includes(c)).length*3+(cx[0]&&cx[0]===c0[0]?2:0)+(wpCreator(x).toLowerCase()===cr&&cr!=="jh tv"?4:0)+(x.f===it.f?1:0)+(x.tipo==="originals"?.8:0)+h(x.vid)*1.5;if(p[x.vid])sc-=1.5;return[sc,x]})
  .sort((a,b)=>b[0]-a[0]).slice(0,14).map(a=>a[1])}
/* il video che parte dopo: il primo consigliato non ancora visto */
function wpNext(){if(!WP.it)return null;const p=odProg(),L=wpRelated(WP.it);return L.find(x=>!p[x.vid]&&x.tipo!=="adulti")||null}
function wpRenderRel(){const it=WP.it;if(!it)return;const L=wpRelated(it),p=odProg();
 document.getElementById("wrelt").textContent=WP.relBy==="creator"?"Altri video di "+wpCreator(it):WP.relBy==="@brevi"?"Meno di un'ora":WP.relBy?"Categoria: "+WP.relBy:"Guarda anche";
 document.getElementById("wrelc").innerHTML=[["","Simili"],document.getElementById("wcr").disabled?0:["creator","Stesso canale"],["@brevi","Meno di un'ora"]].filter(Boolean).map(([k,t])=>`<button type="button" data-wby="${k}" aria-pressed="${k===WP.relBy}">${t}</button>`).join("");
 document.querySelectorAll("#wcats [data-wcat]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.wcat===WP.relBy));
 const nx=WP.relBy||document.querySelector("#oeps:not([hidden]) button.on + button")?null:wpNext();if(nx)L.sort((a,b)=>(b.vid===nx.vid)-(a.vid===nx.vid));document.getElementById("wmore").hidden=L.length<=6;document.getElementById("wrel").classList.remove("all");
 document.getElementById("wrel").innerHTML=L.length?L.map(x=>{const pr=p[x.vid];const vis=odSeenIt(pr),pct=pr&&pr.d&&!vis?Math.min(100,pr.t/pr.d*100):0;const c=wpCats(x)[0]||odLabel(odCatOf(x));
  return`<button type="button" class="wri" data-wgo="${esc(x.vid)}"><span class="th"><img loading="lazy" src="${x.quiz?esc(x.quiz.poster):"https://i.ytimg.com/vi/"+esc(x.vid)+"/mqdefault.jpg"}" alt=""><em>${esc(odFmt(x.dur))}</em>${vis?'<span class="vis">Visto</span>':""}${pct?`<span class="pg"><i style="width:${pct}%"></i></span>`:""}</span><span class="tx"><b>${esc(String(x.title).replace(/^🎄\s*/,""))}</b><small>${esc(wpCreator(x))}</small><i${nx&&x.vid===nx.vid?' class="nx"':""}>${esc(nx&&x.vid===nx.vid?"Il prossimo":x.tipo==="originals"?"JH Originals":c)}</i></span></button>`}).join(""):'<p class="wcempty">Nessun altro contenuto, per ora.</p>'}
async function wpStats(){const v=WP.vid;const [vw,lk,ul]=await Promise.all([wpCount("get","v-"+v),wpCount("get","l-"+v),wpCount("get","u-"+v)]);if(v!==WP.vid)return;
 WP.views=vw;WP.likes=lk==null?null:Math.max(0,lk-(ul||0));wpPaintStats()}
function wpPaintStats(){const liked=wpLS("jh_likes",[]).includes(WP.vid);const b=document.getElementById("wlike");b.setAttribute("aria-pressed",liked);b.setAttribute("aria-label",(liked?"Ti piace":"Mi piace")+(WP.likes!=null?" · "+WP.likes:""));
 document.getElementById("wlk").textContent=WP.likes?wpNum(WP.likes):"Mi piace";
 const vv=document.getElementById("wviews");vv.hidden=!WP.views;vv.textContent=WP.views==null?"":wpNum(WP.views)+(WP.views===1?" visualizzazione":" visualizzazioni")}
function wpSeenPaint(){const on=odSeenIt(odProg()[WP.vid]),b=document.getElementById("wseen");b.setAttribute("aria-pressed",on);b.setAttribute("aria-label",on?"Già visto: togli il segno":"Segna come già visto");document.getElementById("wseent").textContent=on?"Già visto":"Visto"}
function wpFavPaint(){const on=myList().includes(WP.vid);const b=document.getElementById("wfav");b.setAttribute("aria-pressed",on);document.getElementById("wfavi").setAttribute("href",on?"#i-check":"#i-plus");document.getElementById("wfavt").textContent=on?"Nella lista":"La mia lista"}
function wpLastAir(vid){for(let k=0;k<7;k++){let L=[];try{L=rpItems(k)}catch(e){}const p=L.find(q=>q[3]===vid&&q[5]>=0);if(p){const d=new Date();d.setDate(d.getDate()-k);return(k===0?"oggi":k===1?"ieri":GGL[d.getDay()].toLowerCase()+" "+d.getDate())+" alle "+p[0]}}return""}
function wpAir(){const box=document.getElementById("wair");let a=null,last="";try{a=wpNextAir(WP.vid)}catch(e){}try{last=wpLastAir(WP.vid)}catch(e){}
 const src=WP.it&&WP.it.src==="live"?"🔴 Replica della diretta · ":"";if(!a){if(last||src){box.hidden=false;box.textContent=src+(last?"Andato in onda su JH TV "+last:"Sempre disponibile on demand")}else box.hidden=true;return}box.hidden=false;const d=new Date(a.at);
 box.innerHTML=(last&&!a.live?"Andato in onda "+esc(last)+" · ":"")+(a.live?`In onda adesso su ${esc(CHS[a.ch].name)} <button type="button" data-wlive="${a.ch}">Guarda la diretta</button>`:(last?"prossimo passaggio: ":"Prossimo passaggio in TV: ")+(a.dd===0?"oggi":a.dd===1?"domani":GGL[d.getDay()].toLowerCase()+" "+d.getDate())+" alle "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")+" su "+esc(CHS[a.ch].name));
 if(!a.live){const on=remHas(WP.vid,a.at);box.insertAdjacentHTML("beforeend",`<button type="button" data-wrem="${a.at}" data-ch="${a.ch}" aria-pressed="${on}">${oaSvg(on?"bellon":"bell")}${on?"Avviso attivo":"Ricordamelo"}</button>`)}}
function wpRender(){const it=WP.it;if(!it)return;const cr=wpCreator(it),n=odItems().filter(x=>x.on&&wpCreator(x)===cr).length;
 document.getElementById("wsoc").href="./social.html?film="+encodeURIComponent(it.vid)+"&t="+encodeURIComponent(phT(it.title));document.getElementById("wsoc").hidden=!!it.quiz;document.getElementById("ods").textContent="";document.getElementById("wfine").textContent="";
 document.getElementById("odt").textContent=document.getElementById("wt").textContent=String(it.title).replace(/^🎄\s*(Natale su JH TV · )?/,"");
 document.getElementById("odm").style.setProperty("--wbg",risp()?"none":it.quiz?`url(${it.quiz.poster})`:`url(https://i.ytimg.com/vi/${it.vid}/mqdefault.jpg)`);wpSeenPaint();
 const av=document.getElementById("wav");if(/^jh /i.test(cr)){av.className="wav jh";av.textContent=""}else{av.className="wav";av.style.background=avCol(cr);av.textContent=((cr.match(/[\p{L}\p{N}]/u)||["?"])[0]).toUpperCase()}
 document.getElementById("wcr").textContent=cr;document.getElementById("wcr").disabled=n<2;document.getElementById("wcr").title=n<2?"":"Altri video di "+cr;
 document.getElementById("wcrs").textContent=(/^jh /i.test(cr)?(it.tipo==="originals"?"Produzione JH STUDIOS":"Selezione JH TV"):it.tipo==="originals"?"JH Originals · creator indipendente":"Creator / casa di produzione")+" · "+n+(n===1?" video":" video")+" su JH TV";
 const d=wpDate(it);document.getElementById("wdate").textContent=d?"Pubblicato "+wpAgo(d):"";document.getElementById("wdate").title=d?d.getDate()+" "+MM[d.getMonth()]+" "+d.getFullYear():"";
 document.getElementById("wdur").textContent=[wpCats(it)[0],phYear(it),odFmt(it.dur),it.tipo==="adulti"?"VM 14":""].filter(Boolean).join(" · ");
 const cs=wpCats(it);document.getElementById("wcats").innerHTML=(it.tipo==="originals"?'<button type="button" data-wcat="" aria-pressed="false" data-orig="1">JH Originals</button>':"")+cs.map(c=>`<button type="button" data-wcat="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join("");
 /* trama se c'è, altrimenti il sottotitolo senza «da …»: il creator è già scritto sopra */const tx=it.plot||String(it.sub||"").replace(/(^|\s*·)\s*(dal canale|da)\s+[^·]+$/i,"");document.getElementById("wsub").textContent=tx;document.getElementById("wsub").hidden=!tx;const ca=document.getElementById("wcast");ca.hidden=!it.cast;ca.textContent=it.cast?"Con "+it.cast:"";
 WP.views=WP.likes=undefined;document.getElementById("wviews").hidden=true;document.getElementById("wlk").textContent="Mi piace";
 const rs=document.getElementById("wres"),pr=odProg()[it.vid];if(pr&&pr.t>10&&pr.d&&pr.t<pr.d-10){rs.hidden=false;rs.innerHTML=oaSvg("restart")+"Dall'inizio"}else rs.hidden=true;
 document.getElementById("wshr").hidden=true;wpFavPaint();giPaint();document.getElementById("wair").hidden=true;setTimeout(()=>{if(WP.it===it)wpAir()},0);wpRenderRel();wpComments();wpStats();
 document.title=document.getElementById("wt").textContent+" · JH TV On Demand"}
const wpUrl=v=>/^qz_\d{8}$/.test(v)?"https://jhtv.eu/#guarda/"+v:"https://jhtv.eu/guarda/"+v+".html"; /* pagina con copertina e titolo (tools/pagine-titoli.mjs); se non c'è ancora, 404.html porta al video */
function wpEnter(vid,pushed){const m=document.getElementById("odm");if(!m.classList.contains("on")||!odCur||odCur.vid!==vid)return false;
 if(WP.vid!==vid){document.getElementById("wctx").value="";document.getElementById("wctx").style.height="";document.getElementById("wcnote").textContent="Ogni commento viene letto dalla redazione prima di essere pubblicato.";document.getElementById("wcnote").className=""}
 WP.vid=vid;WP.it=odCur;WP.viewed=false;WP.relBy="";m.classList.add("watch");m.scrollTop=0;
 document.getElementById("wpg").hidden=false;document.getElementById("wrelbox").hidden=false;
 const h="#guarda/"+vid;if(location.hash!==h){if(/^#guarda\//.test(location.hash))history.replaceState(null,"",h);else{history.pushState(null,"",h);WP.pushed=true}}
 wpRender();return true}
const _odOpenBase=odOpen,_odCloseBase=odClose;
odOpen=function(vid,fb){_odOpenBase(vid,fb);const it=odFind(vid);if(it)wpEnter(vid);else{document.getElementById("odm").classList.remove("watch");document.getElementById("wpg").hidden=true;document.getElementById("wrelbox").hidden=true}};
odClose=function(keep){const was=document.getElementById("odm").classList.contains("watch");_odCloseBase();const m=document.getElementById("odm");m.classList.remove("watch");document.getElementById("wpg").hidden=true;document.getElementById("wrelbox").hidden=true;
 WP.vid="";WP.it=null;if(keep||!was)return;
 if(/^#guarda\//.test(location.hash)){if(WP.pushed){WP.pushed=false;history.back()}else{history.replaceState(null,"","#ondemand");try{route()}catch(e){}}}};
document.getElementById("wres").addEventListener("click",e=>{try{const v=document.getElementById("odp");if(v?.tagName==="VIDEO"){v.currentTime=0;v.play().catch(()=>{})}else{odPl.seekTo(0,true);odPl.playVideo()}}catch(x){}e.currentTarget.hidden=true;toast("Riparte dall'inizio")});
document.getElementById("wmore").addEventListener("click",e=>{document.getElementById("wrel").classList.add("all");e.currentTarget.hidden=true;const n=document.querySelectorAll("#wrel .wri")[6];if(n)n.focus({preventScroll:true})});
{const a=document.getElementById("wauto");a.checked=wpLS("jh_next",1)!==0;a.addEventListener("change",()=>{wpSet("jh_next",a.checked?1:0);toast(a.checked?"A fine video parte il prossimo":"A fine video scegli tu cosa guardare")})}
/* un episodio si apre sempre con gli altri episodi, anche da un link */
function wpApri(vid){try{phSeries()}catch(e){}const S=typeof SERIES!=="undefined"&&Object.keys(SERIES).find(k=>SERIES[k].eps.some(e=>e.vid===vid));if(S)odOpenSeries(S,vid);else odOpen(vid)}
function wpGo(vid){odClose(1);setTimeout(()=>wpApri(vid),60)}
function wpWant(vid){WP.want=vid;const go=()=>{if(WP.want!==vid)return;if(!LIB||/^qz_\d{8}$/.test(vid)&&!JHQuiz.byId(vid)){if(/^qz_\d{8}$/.test(vid)&&!JHQuiz.byId(vid)){const t=Date.now();if(!WP.qwait)WP.qwait=t;if(t-WP.qwait>12000){WP.qwait=0;WP.want="";toast("Puntata non disponibile");return}}setTimeout(go,400);return}WP.qwait=0;WP.want="";if(WP.vid===vid)return;if(!odFind(vid)){toast("Questo video non è più nel catalogo");history.replaceState(null,"","#ondemand");return}
  const pushedBefore=WP.pushed;if(document.getElementById("odm").classList.contains("on"))odClose(1);setTimeout(()=>{wpApri(vid);WP.pushed=pushedBefore},60)};go()}
window.addEventListener("hashchange",()=>{if(/^#guarda\//.test(location.hash))return;
 if(document.getElementById("odm").classList.contains("watch")){WP.pushed=false;odClose(1)}});
/* visualizzazione: conta una volta ogni 12 ore per dispositivo, dopo 10 secondi di visione */
setInterval(()=>{if(!WP.vid||WP.viewed||!odPl||!odPl.getCurrentTime)return;let t=0;try{t=odPl.getCurrentTime();if(odPl.getPlayerState()!==1)return}catch(e){return}if(t<10&&!(odProg()[WP.vid]))return;
 WP.viewed=true;const seen=wpLS("jh_views",{}),v=WP.vid;if(seen[v]&&Date.now()-seen[v]<12*36e5)return;seen[v]=Date.now();
 for(const k in seen)if(Date.now()-seen[k]>7*864e5)delete seen[k];wpSet("jh_views",seen);
 wpCount("hit","v-"+v).then(n=>{if(n!=null&&WP.vid===v){WP.views=n;wpPaintStats()}})},2000);
/* azioni */
document.getElementById("wlike").addEventListener("click",async()=>{const v=WP.vid;if(!v)return;const L=wpLS("jh_likes",[]);const on=L.includes(v);
 if(on)L.splice(L.indexOf(v),1);else L.unshift(v);wpSet("jh_likes",L.slice(0,300));if(WP.likes!=null)WP.likes=Math.max(0,WP.likes+(on?-1:1));wpPaintStats();
 if(!on)try{toast("Ti piace questo video")}catch(e){}
 const r=await wpCount("hit",(on?"u-":"l-")+v);if(r==null&&WP.vid===v){try{toast("Il Mi piace verrà salvato appena torna la connessione")}catch(e){}}});
document.getElementById("wfav").addEventListener("click",()=>{if(WP.vid)myToggle(WP.vid)});
/* «Visto»: segna o toglie a mano; mentre il film gira il segno non viene riscritto */
document.getElementById("wseen").addEventListener("click",()=>{const v=WP.vid;if(!v)return;const p=odProg(),on=!odSeenIt(p[v]),d=Math.max(1,Math.round((WP.it.dur||0)||(p[v]||{}).d||3600));p[v]={t:on?d:0,d,at:Date.now()};odSegnato=v;/* tolto = da capo: cancellandolo, l’account lo rimetterebbe */
 try{localStorage.setItem("jh_od",JSON.stringify(p))}catch(e){}wpSeenPaint();toast(on?"Segnato come già visto":"Tolto dai già visti")});
/* scorrendo oltre il titolo, il nome del film resta in alto */
if("IntersectionObserver"in window)new IntersectionObserver(es=>document.getElementById("odm").classList.toggle("oltre",!es[0].isIntersecting&&es[0].boundingClientRect.top<120),{rootMargin:"-70px 0px 0px"}).observe(document.getElementById("wt"));
document.getElementById("wshare").addEventListener("click",async()=>{if(!WP.it)return;const u=wpUrl(WP.vid),t=document.getElementById("wt").textContent,txt="Guarda «"+t+"» su JH TV On Demand";
 if(navigator.share&&matchMedia("(pointer:coarse)").matches){try{await navigator.share({title:t,text:txt,url:u});return}catch(e){if(e&&e.name==="AbortError")return}}
 const s=document.getElementById("wshr");s.hidden=!s.hidden;const E=encodeURIComponent;
 document.getElementById("wsw").href="https://wa.me/?text="+E(txt+"\n"+u);document.getElementById("wst").href="https://t.me/share/url?url="+E(u)+"&text="+E(txt);
 document.getElementById("wsf").href="https://www.facebook.com/sharer/sharer.php?u="+E(u);document.getElementById("wsx").href="https://x.com/intent/post?text="+E(txt)+"&url="+E(u)});
document.getElementById("wscp").addEventListener("click",()=>{const u=wpUrl(WP.vid);(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast("Link copiato")).catch(()=>{prompt("Copia il link:",u)})});
document.getElementById("wcr").addEventListener("click",()=>{WP.relBy=WP.relBy==="creator"?"":"creator";wpRenderRel();if(matchMedia("(max-width:1000px)").matches)document.getElementById("wrelbox").scrollIntoView({behavior:"smooth",block:"start"})});
document.getElementById("wcats").addEventListener("click",e=>{const b=e.target.closest("[data-wcat]");if(!b)return;if(b.dataset.orig){odClose();setTimeout(()=>{location.hash="#originals"},80);return}WP.relBy=WP.relBy===b.dataset.wcat?"":b.dataset.wcat;wpRenderRel();if(matchMedia("(max-width:1000px)").matches)document.getElementById("wrelbox").scrollIntoView({behavior:"smooth",block:"start"})});
document.getElementById("wrelc").addEventListener("click",e=>{const b=e.target.closest("[data-wby]");if(!b)return;WP.relBy=b.dataset.wby;wpRenderRel();document.querySelector("#wrelc [aria-pressed=true]").focus({preventScroll:true})});
document.getElementById("wrel").addEventListener("click",e=>{const b=e.target.closest("[data-wgo]");if(b)wpGo(b.dataset.wgo)});
document.getElementById("wair").addEventListener("click",e=>{const r=e.target.closest("[data-wrem]");if(r){remToggle({vid:WP.vid,at:+r.dataset.wrem,t:document.getElementById("wt").textContent,ch:r.dataset.ch});wpAir();return}const l=e.target.closest("[data-wlive]");if(l){const c=l.dataset.wlive;odClose();setTimeout(()=>phGoLive(c),120)}});
/* commenti: passano dal modulo della Community e la redazione li approva (scheda Community, con il codice [Video …] all'inizio) */
function wpMine(){return wpLS("jh_wc_my",[]).filter(m=>m.vid===WP.vid)}
function wpComments(){const v=WP.vid;if(!v)return;const q=WP.it?.quiz;const P=(typeof CPOSTS!=="undefined"?CPOSTS:[]).filter(p=>p.vid===v);
 const visible=q&&(!wpQuizAvailable(q)||Date.now()<q.cutoffAt)?[]:P;const top=visible.filter(p=>!p.par).sort((a,b)=>(b.pin-a.pin)||((b.d||0)-(a.d||0))),reps=visible.filter(p=>p.par);
 const kids=new Map();top.forEach(t=>kids.set(t,[]));const orphan=[];
 reps.forEach(r=>{const cands=top.filter(t=>cnorm(t.nome)===cnorm(r.par)&&(!t.d||!r.d||t.d<=r.d));const t=cands.sort((a,b)=>(b.d||0)-(a.d||0))[0];if(t)kids.get(t).push(r);else orphan.push(r)});
 const mine=(q&&!wpQuizAvailable(q)?[]:wpMine()).filter(m=>!P.some(p=>cnorm(p.nome)===cnorm(m.nome)&&cnorm(p.msg).slice(0,40)===cnorm(m.msg).slice(0,40)));
 const one=(p,isRep,pend)=>`<div class="wc${p.pin&&!isRep?" pin":""}"><span class="wav${isRep?"":" sm"}" style="background:${avCol(p.nome)}" aria-hidden="true">${esc((p.nome[0]||"?").toUpperCase())}</span><div class="wcb"><div class="wch3"><b>@${esc(p.nome)}</b><small>${esc(pend?"adesso":cWhen(p.d))}</small>${pend?'<span class="pend">In attesa di approvazione · lo vedi solo tu</span>':""}</div><p>${p.par?`<span class="at">@${esc(p.par)}</span> `:""}${esc(p.msg)}</p>${pend||q?"":`<div class="wca"><button type="button" data-wrep="${esc(p.nome)}">Rispondi</button></div>`}<div class="wrep">${isRep?"":(kids.get(p)||[]).sort((a,b)=>(a.d||0)-(b.d||0)).map(r=>one(r,1)).join("")+(p.rep?`<div class="wc"><span class="wav jh" aria-hidden="true"></span><div class="wcb"><div class="wch3"><b>JH TV</b><span class="jhv">✓ Redazione</span></div><p><span class="at">@${esc(p.nome)}</span> ${esc(p.rep)}</p></div></div>`:"")+mine.filter(m=>m.par&&cnorm(m.par)===cnorm(p.nome)).map(m=>one({nome:m.nome,msg:m.msg,par:m.par},1,1)).join("")}</div></div></div>`;
 const pendTop=mine.filter(m=>!m.par||!top.some(t=>cnorm(t.nome)===cnorm(m.par)));
 const html=pendTop.map(m=>one({nome:m.nome,msg:m.msg,par:m.par},0,1)).join("")+top.map(t=>one(t,0)).join("")+orphan.map(r=>one(r,0)).join("");
 const n=visible.length+visible.filter(p=>p.rep).length;document.getElementById("wcn").textContent=n||"";document.getElementById("wch2").lastChild.textContent=n===1?" commento":n?" commenti":"Commenti";
 document.getElementById("wcl").innerHTML=html||'<p class="wcempty">Com’era? Scrivi il primo commento.</p>';wpFormState()}
function wpQuizAvailable(q,now=Date.now()){return !!q&&JHQuiz.available(now).some(e=>e.id===q.id&&e.cutoffAt===q.cutoffAt)}
function wpFormState(){const b=document.getElementById("wcsend");if(!b)return;const q=WP.it?.quiz,available=!q||wpQuizAvailable(q),closed=q&&Date.now()>=q.cutoffAt;if(q&&window.jhQuizInteractiveRequired?.(q.id)){b.disabled=true;document.getElementById("wcom").hidden=true;document.getElementById("wquiz-cta").hidden=true;return;}const ok=!!(typeof COMM!=="undefined"&&COMM.form)&&available&&!closed;b.disabled=!ok;b.textContent=!available?"Puntata non disponibile":closed?"Sfida conclusa":ok?(q?"Invia le 18 risposte":"Commenta"):"Commenti in arrivo a breve";
 document.getElementById("wquiz-cta").hidden=!q||!available;document.getElementById("wcom").hidden=!available;
 document.getElementById("wquiz-note").textContent=q?(closed?"La partecipazione è conclusa. Puoi rivedere la puntata e leggere i commenti approvati.":"Partecipa nei commenti entro "+new Date(q.cutoffAt).toLocaleString("it-IT",{timeZone:"Europe/Rome"})+". Invia tutte le 18 risposte in un unico commento. Le risposte non sono pubbliche prima della chiusura."):"";
 document.getElementById("wquiz-comment").textContent=closed?"Leggi i commenti della puntata":"Vai ai commenti e partecipa";
 document.getElementById("wctx").placeholder=q?"Scrivi le 18 risposte (es. 1A, 2B…)":"Aggiungi un commento…";
 document.getElementById("wctx").disabled=!!q&&(!available||closed);document.getElementById("wcnome").disabled=!!q&&(!available||closed);
 document.querySelectorAll(".wrf .wcgo").forEach(x=>{x.disabled=!ok})
}
document.getElementById("wquiz-comment").addEventListener("click",()=>{const q=WP.it?.quiz;if(!wpQuizAvailable(q))return;document.getElementById("wcom").scrollIntoView({block:"start"});if(Date.now()<q.cutoffAt)document.getElementById("wctx").focus({preventScroll:true})});
let wpQuizStateKey="";
function wpQuizStateTick(){const q=WP.it?.quiz;if(!q){wpQuizStateKey="";return}const key=[q.id,wpQuizAvailable(q),Date.now()>=q.cutoffAt].join("|");if(key!==wpQuizStateKey){wpQuizStateKey=key;wpComments()}}
document.addEventListener("jh-quiz-update",wpQuizStateTick);setInterval(wpQuizStateTick,1000);
function wpCheck(nome,msg){if(nome.length<2)return"Scrivi un nome o un nickname (almeno 2 lettere).";if(msg.length<2)return"Il commento è vuoto.";if(BAD.test(nome+" "+msg))return"Il commento contiene parole non ammesse dal regolamento.";
 if(LINKY.test(msg)||LINKY.test(nome))return"Niente link o indirizzi email nei commenti, per favore.";if(PHONE.test(msg))return"Sembra che ci sia un numero di telefono: toglilo per la tua privacy.";
 const last=+(wpLS("jh_wc_last",0))||0;if(Date.now()-last<45000)return"Hai appena commentato: aspetta qualche secondo prima del prossimo.";return""}
async function wpPost(msg,par,note){const nome=document.getElementById("wcnome").value.trim();const err=wpCheck(nome,msg);const say=(t,c)=>{note.textContent=t;note.className=c||""};
 const q=WP.it?.quiz;if(q&&window.jhQuizInteractiveRequired?.(q.id)){say("Scegli le risposte sotto il video, durante ciascuna domanda.","err");return false}if(q){if(!wpQuizAvailable(q)){say("La puntata non è ancora disponibile in On Demand.","err");return false}if(Date.now()>=q.cutoffAt){say("Scadenza della sfida superata.","err");return false}if(par){say("Invia un solo commento principale con tutte le risposte.","err");return false}if(!JHQuiz.parseAnswers(msg)){say("Formato: 18 risposte numerate una sola volta, da 1A a 18C, separate da virgole.","err");return false}if(wpMine().some(m=>cnorm(m.nome)===cnorm(nome))||(typeof CPOSTS!=="undefined"&&CPOSTS.some(p=>p.vid===WP.vid&&cnorm(p.nome)===cnorm(nome)))){say("Questo nickname ha già inviato una risposta.","err");return false}}
 if(err){say(err,"err");if(/nome/.test(err)){document.getElementById("wcf").classList.add("open");document.getElementById("wcnome").focus()}return false}
 if(q&&q.id!=="qz_20261229"){
  if(!window.JHQuizLive?.submitAnswer){say("Partecipazione in verifica: riprova fra poco.","err");return false}
  try{await window.JHQuizLive.submitAnswer(q,nome,msg);say("Risposte ricevute in privato dalla redazione.","ok");return true}
  catch(e){say(e.message||"Risposte non confermate.","err");return false}
 }

 if(!COMM.form){say("I commenti si attivano a breve: torna a trovarci!","err");return false}
 const v=WP.vid,body="[Video "+v+(par?" · risposta a "+par:"")+"] "+msg;const fd=new URLSearchParams();fd.append(COMM.nome,nome);fd.append(COMM.tipo,"commento");fd.append(COMM.msg,body);if(COMM.ok)fd.append(COMM.ok,COMM_OK);
 try{await fetch("https://docs.google.com/forms/d/e/"+COMM.form+"/formResponse",{method:"POST",mode:"no-cors",body:fd})}catch(e){say("Invio non riuscito: controlla la connessione e riprova.","err");return false}
 wpSet("jh_wc_last",Date.now());try{localStorage.setItem("jh_comm_nick",nome)}catch(e){}const my=wpLS("jh_wc_my",[]);my.unshift({vid:v,nome,msg,par:par||"",at:Date.now()});wpSet("jh_wc_my",my.slice(0,40));
 say("Grazie! Il commento è arrivato alla redazione: comparirà dopo l'approvazione.","ok");wpComments();return true}
(()=>{const f=document.getElementById("wcf"),tx=document.getElementById("wctx"),nm=document.getElementById("wcnome");
 const grow=el=>{el.style.height="auto";el.style.height=Math.min(220,el.scrollHeight)+"px"};
 tx.addEventListener("focus",()=>{f.classList.add("open");try{const k=localStorage.getItem("jh_comm_nick");if(k&&!nm.value)nm.value=k}catch(e){}});tx.addEventListener("input",()=>grow(tx));
 nm.addEventListener("input",()=>{const a=document.getElementById("wcav");const n=nm.value.trim();a.textContent=(n[0]||"?").toUpperCase();a.style.background=n?avCol(n):""});
 document.getElementById("wccan").addEventListener("click",()=>{tx.value="";grow(tx);f.classList.remove("open");document.getElementById("wcnote").className=""});
 f.addEventListener("submit",async e=>{e.preventDefault();if(document.getElementById("wchp").value)return;const b=document.getElementById("wcsend");b.disabled=true;const ok=await wpPost(tx.value.trim(),"",document.getElementById("wcnote"));b.disabled=false;wpFormState();if(ok){tx.value="";grow(tx)}});
 document.getElementById("wcl").addEventListener("click",e=>{const r=e.target.closest("[data-wrep]");if(r){const host=r.closest(".wcb");let box=host.querySelector(":scope>.wrf");if(box){box.remove();return}
   document.querySelectorAll("#wcl .wrf").forEach(x=>x.remove());host.querySelector(".wca").insertAdjacentHTML("afterend",`<div class="wrf"><textarea rows="1" maxlength="500" aria-label="Rispondi a ${esc(r.dataset.wrep)}" placeholder="Rispondi a @${esc(r.dataset.wrep)}…"></textarea><div class="wcbar"><small role="status"></small><button type="button" class="wcno" data-wrx="1">Annulla</button><button type="button" class="wcgo" data-wrs="${esc(r.dataset.wrep)}">Rispondi</button></div></div>`);
   const t=host.querySelector(".wrf textarea");t.addEventListener("input",()=>grow(t));t.focus();if(!nm.value.trim()){f.classList.add("open");try{const k=localStorage.getItem("jh_comm_nick");if(k)nm.value=k}catch(err){}}wpFormState();return}
  if(e.target.closest("[data-wrx]")){e.target.closest(".wrf").remove();return}
  const s=e.target.closest("[data-wrs]");if(s){const box=s.closest(".wrf");s.disabled=true;wpPost(box.querySelector("textarea").value.trim(),s.dataset.wrs,box.querySelector("small")).then(ok=>{s.disabled=false;if(ok)setTimeout(()=>box.remove(),1800)})}})})();


// --- Film e serie: catalogo per genere ---
const serKey=it=>{const m=String(it.title).match(/^(.+?)\s*[·\-–:]\s*(?:ep\.?|episodio|puntata)\s*(\d+)/i);return m?{name:m[1].trim(),ep:+m[2]}:null};
let SERIES={};
function odOpenSeries(k,vid){const S=SERIES[k];if(!S)return;const p=odProg();
 const ep=vid?S.eps.find(e=>e.vid===vid):(S.eps.find(e=>pfOpen(p[e.vid]))||S.eps.find(e=>!odSeenIt(p[e.vid]))||S.eps[0]);odOpen(ep.vid);
 const box=document.getElementById("oeps");box.hidden=false;box.innerHTML=S.eps.map(e=>`<button class="${e.vid===ep.vid?"on":""}" data-sep="${esc(e.vid)}" data-sk="${esc(k)}">${S.lab||"Ep."} ${e.ep}${odSeenIt(p[e.vid])?" · visto":pfOpen(p[e.vid])?" · in corso":""}</button>`).join("");if(WP.vid)wpRenderRel()}
document.getElementById("oeps").addEventListener("click",e=>{const b=e.target.closest("[data-sep]");if(b){odClose(1);setTimeout(()=>odOpenSeries(b.dataset.sk,b.dataset.sep),50)}});
/* ===== Studi JH ORIGINALS con pagina dedicata (APEX FRAME, RAWFFAME): stessa pagina, identità e testi propri ===== */
const STUDI=[
 {id:"apexframe",p:"apx",name:"APEX FRAME",re:/^apex frame\b/i,slot:"Il corto della sera",one:"cortometraggio",many:"cortometraggi",none:"I corti di APEX FRAME arrivano presto.",share:"APEX FRAME su JH TV: cinema breve, ogni sera in onda e quando vuoi, gratis."},
 {id:"rawffame",p:"rwf",name:"RAWFFAME",re:/^rawffame\b/i,slot:"JH TV",one:"film",many:"film",none:"I film di RAWFFAME arrivano presto su JH TV.",share:"RAWFFAME su JH TV: cinema indipendente, in onda e quando vuoi, gratis."}];
const stItems=S=>(LIB||[]).filter(it=>it.on&&it.vid&&S.re.test(it.title));
const apxItems=()=>stItems(STUDI[0]);
const stT=(S,t)=>String(t).replace(new RegExp(S.re.source+"\\s*[–\\-:·]\\s*","i"),"");
const apxT=t=>stT(STUDI[0],t);
function stAirs(S){const R=[];const now=Date.now();for(let dd=0;dd<7&&R.length<4;dd++){let L=[];try{L=buildToday(dd?epgDay(dd):null,"jhtv")}catch(e){}const d0=epgDay(dd);d0.setHours(0,0,0,0);
  L.forEach(p=>{const it=odFind(p[3]);if(S.re.test(p[1])&&p[5]>=0&&!(it&&stExtra(it))){const at=d0.getTime()+p[5]*60000;if(at+(p[6]||400)*1000>now)R.push({p,at,dd})}})}return R.slice(0,4)}
const $s=(S,k)=>document.getElementById(S.p+k);
/* Campagna Kickstarter dello studio: visibile solo se configurata e con link ufficiale */
function stKsPaint(S){const c=(window.JHTV_CAMPAIGNS||{})[S.id]||{};const ok=/^https:\/\/www\.kickstarter\.com\//.test(c.url||"")&&!!c.title&&!!c.desc;
 const b=$s(S,"ks"),card=$s(S,"ksc");if(!b||!card)return;
 b.hidden=!ok;card.hidden=!ok;if(ok){b.href=c.url;$s(S,"ksl").href=c.url;$s(S,"ksh").textContent=c.title;$s(S,"ksd").textContent=c.desc}}
/* un documentario o un servizio sullo studio è un extra: non va contato né presentato come corto o film */
function stExtra(it){return /document|report/i.test((it.cats||[]).join(",")+" "+(it.f||""))}
const stSub=it=>it.plot||String(it.sub||"").replace(/(^|\s*·)\s*(dal canale|da)\s+[^·]+$/i,"");
const stFol=S=>{try{return!!(JSON.parse(localStorage.getItem("jh_follow")||"{}")||{})["studio:"+S.id]}catch(e){return false}};
function stFolPaint(S){const b=$s(S,"fol"),on=stFol(S);b.setAttribute("aria-pressed",on);b.textContent=on?"✓ Segui già":"Segui"}
function stCard(S,it){const pr=odProg()[it.vid],seen=odSeenIt(pr);return`<button type="button" class="apxc" data-apxod="${esc(it.vid)}"><span class="th"><img loading="lazy" src="${it.quiz?esc(it.quiz.poster):"https://i.ytimg.com/vi/"+esc(it.vid)+"/hqdefault.jpg"}" alt=""><i aria-hidden="true"></i>${seen?'<span class="apxv">Visto</span>':""}<em>${esc(phDur(it.dur))}</em></span><b>${esc(stT(S,it.title))}</b><small>${esc(stSub(it))}</small></button>`}
function renderStudio(S){const sec=document.getElementById(S.id);if(!sec)return;stKsPaint(S);stFolPaint(S);if(!LIB)return;
 const A=stItems(S).sort((a,b)=>pubDn(b)-pubDn(a)),W=A.filter(it=>!stExtra(it)),X=A.filter(stExtra),hero=W[0]||A[0],rest=W.filter(it=>it!==hero),ex=X.filter(it=>it!==hero),p=odProg();
 const sh=(t,L)=>L.length?`<h3 class="apxh3">${t}</h3><div class="apxgrid">${L.map(it=>stCard(S,it)).join("")}</div>`:"";
 /* finché lo studio ha pochi titoli, altro cinema breve e indipendente dal catalogo */
 const other=stItems(STUDI.find(x=>x!==S)).filter(it=>!stExtra(it)),near=other.concat(phOD().filter(it=>!S.re.test(it.title)&&!other.includes(it)&&((it.cats||[]).includes("Cortometraggi")||odCatOf(it)==="autori"||(it.dur>=3600&&/dramm|thriller|fantasc/i.test((it.cats||[]).join(",")))))).slice(0,12);
 $s(S,"grid").innerHTML=(A.length?"":`<div class="apxnone"><b>${esc(S.none)}</b><p>Tocca «Segui»: quando esce il primo, lo trovi nella Home di JH TV.</p></div>`)+sh("Altri "+S.many,rest)+sh("Dietro le quinte e documentari",ex)+(A.length<6?phRow(S.p+"near",A.length?"Altro cinema su JH TV":"Intanto guarda",near.map(it=>phCard({vid:it.vid,title:it.title,it}))):"");
 $s(S,"feat").hidden=!hero;sec.classList.toggle("vuoto",!hero);const pb=$s(S,"play"),mb=$s(S,"my");pb.hidden=mb.hidden=!hero;if(!hero){$s(S,"air").innerHTML="";return}
 const pr=p[hero.vid],go=pr&&pr.d&&pr.t>30&&!odSeenIt(pr);
 const shot=$s(S,"shot");if(shot.dataset.apxod!==hero.vid){shot.dataset.apxod=hero.vid;shot.setAttribute("aria-label","Guarda "+stT(S,hero.title));shot.innerHTML=phImg(hero.vid,1)+'<i aria-hidden="true"></i><span aria-hidden="true"><svg><use href="#i-play"/></svg></span>'}
 $s(S,"kick").textContent=stExtra(hero)?"Da vedere":"L'ultimo "+S.one;$s(S,"ti").textContent=stT(S,hero.title);$s(S,"de").textContent=stSub(hero);
 $s(S,"stat").textContent=[phDur(hero.dur),phYear(hero),W.length>1?W.length+" "+S.many+" in tutto":""].filter(Boolean).join(" · ");
 pb.dataset.apxod=mb.dataset.vid=hero.vid;pb.textContent=go?"Riprendi":odSeenIt(pr)?"Riguarda":"Guarda ora";const inL=myList().includes(hero.vid);mb.setAttribute("aria-pressed",inL);mb.textContent=inL?"✓ Nella tua lista":"＋ La mia lista";
 let air=[];try{air=stAirs(S)}catch(e){}
 $s(S,"air").innerHTML=air.length?`<h4>In onda su JH TV</h4><ul class="apxairl">${air.slice(0,3).map(r=>{const d=new Date(r.at),live=Date.now()>=r.at,on=!live&&remHas(r.p[3],r.at);
   return`<li class="${live?"live":""}"><span><b>${live?"In onda ora":(r.dd===0?"Oggi":r.dd===1?"Domani":GGL[d.getDay()]+" "+d.getDate())+" alle "+hhmm(((r.p[5]%1440)+1440)%1440)}</b><small>${esc(stT(S,r.p[1]))}</small></span>${live?`<button type="button" class="apxsm on" data-apxlive="1">Guarda</button>`:`<button type="button" class="apxsm" data-apxrem="${r.at}" data-v="${esc(r.p[3])}" data-t="${esc(r.p[1])}" aria-pressed="${on}">${on?"✓ Ti avviso":"Ricordamelo"}</button>`}</li>`}).join("")}</ul>`:""}
function renderApex(){STUDI.forEach(renderStudio)}
STUDI.forEach(S=>{const sec=document.getElementById(S.id);if(!sec)return;sec.addEventListener("click",e=>{const o=e.target.closest("[data-apxod]");if(o){odOpen(o.dataset.apxod);return}
 if(e.target.closest("[data-apxlive]")){toLive();if(!playing)start();return}
 const r=e.target.closest("[data-apxrem]");if(r){const on=remToggle({vid:r.dataset.v,at:+r.dataset.apxrem,t:r.dataset.t,ch:"jhtv"});r.setAttribute("aria-pressed",on);r.textContent=on?"✓ Ti avviso":"Ricordamelo";return}
 const my=e.target.closest("#"+S.p+"my");if(my){const on=myToggle(my.dataset.vid);my.setAttribute("aria-pressed",on);my.textContent=on?"✓ Nella tua lista":"＋ La mia lista";return}
 if(e.target.closest("#"+S.p+"fol")){let F={};try{F=JSON.parse(localStorage.getItem("jh_follow")||"{}")||{}}catch(x){}const k="studio:"+S.id,on=!F[k];if(on)F[k]=S.name;else delete F[k];try{localStorage.setItem("jh_follow",JSON.stringify(F))}catch(x){}stFolPaint(S);toast(on?"I nuovi titoli di "+S.name+" arrivano nella tua Home":"Non segui più "+S.name);return}
 const pc=e.target.closest("[data-pa=play]");if(pc){odOpen(pc.dataset.v);return}
 if(e.target.closest("#"+S.p+"share")){const txt=S.share+"\nhttps://jhtv.eu/"+S.id+".html";if(navigator.share)navigator.share({title:S.name+" · JH TV",text:txt}).catch(()=>{});else navigator.clipboard.writeText(txt).then(()=>toast("Link copiato")).catch(()=>{})}})});
setInterval(()=>{const S=STUDI.find(x=>x.id===curPage);if(S)renderStudio(S)},60000);
