/* ===== Un titolo alla volta (27/12/2026): si sceglie dicendo sì o no. I sì finiscono in «La mia lista», i no restano su questo dispositivo e non tornano per due mesi.
   Con jhtv.eu/?scegli=ID,ID#ondemand un'altra persona sceglie tra i miei sì. ===== */
const UTDUR=[["","Qualsiasi durata"],["s","Meno di 30 min"],["m","30–90 min"],["l","Oltre 90 min"]];
let UT=null;
const utNo=()=>{try{const N=JSON.parse(localStorage.getItem("jh_no")||"{}")||{},t=Date.now()-60*864e5;for(const v in N)if(N[v]<t)delete N[v];return N}catch(e){return{}}};
const utNoSave=N=>{try{localStorage.setItem("jh_no",JSON.stringify(N))}catch(e){}};
let utDa=(()=>{try{return[...new Set((new URLSearchParams(location.search).get("scegli")||"").split(",").filter(x=>/^[\w-]{11}$/.test(x)))].slice(0,20)}catch(e){return[]}})();
/* prima i titoli vicini ai suoi gusti, poi gli altri in un ordine che cambia ogni giorno */
function utMazzo(){if(UT.da)return UT.da.map(odFind).filter(Boolean);const N=utNo(),p=odProg(),my=myList(),g=dnum(new Date()),all=phOD().filter(it=>it.tipo!=="adulti"&&it.dur>=300&&!serKey(it)&&!N[it.vid]&&!p[it.vid]&&!my.includes(it.vid)),
 P=new Map();phForYou(all).slice(0,8).forEach((it,i)=>P.set(it.vid,i));const m=it=>it.dur/60;
 return all.filter(it=>(!UT.dur||(UT.dur==="s"?m(it)<30:UT.dur==="m"?m(it)>=30&&m(it)<=90:m(it)>90))&&(!UT.gen||(it.cats||[]).includes(UT.gen))).sort((a,b)=>(P.has(b.vid)-P.has(a.vid))||(P.has(a.vid)?P.get(a.vid)-P.get(b.vid):h32(a.vid+g)-h32(b.vid+g)))}
function utOpen(o){UT=Object.assign({i:0,si:[],passi:[],dur:"",gen:"",da:null,fine:false},o);UT.L=utMazzo();
 let d=document.getElementById("utD");if(!d){d=document.createElement("dialog");d.id="utD";d.className="utD";d.setAttribute("aria-labelledby","utH");document.body.append(d);d.addEventListener("click",utClick);utGesti(d);
  d.addEventListener("close",()=>{utDa=[];try{const u=new URL(location.href);if(u.searchParams.has("scegli")){u.searchParams.delete("scegli");history.replaceState(null,"",u.href)}}catch(e){}if(curPage==="ondemand")odRefresh3();else if(curPage==="home")phRows()});
  d.addEventListener("change",e=>{if(e.target.id==="utG"){UT.gen=e.target.value;UT.i=0;UT.passi=[];UT.L=utMazzo();utDraw("#utG")}});
  d.addEventListener("keydown",e=>{if(e.target.tagName==="SELECT"||!UT.carta)return;const k=e.key==="ArrowRight"?"si":e.key==="ArrowLeft"?"no":"";if(k){e.preventDefault();utVai(k)}})}
 utDraw();if(!d.open)d.showModal();const f=d.querySelector('[data-ut="si"]')||d.querySelector("h3");if(f)f.focus({preventScroll:true})}
function utDraw(foc){const d=document.getElementById("utD"),it=UT.L[UT.i],nx=UT.L[UT.i+1];UT.carta=!!it&&!UT.fine;let h="";
 if(UT.carta){const n=UT.si.length;
  h=`${UT.da?`<p class="utp">Ti hanno mandato ${UT.L.length===1?"un titolo":UT.L.length+" titoli"}: al primo sì avete deciso.</p>`:`<div class="utf"><label><span class="sr">Genere</span><select id="utG"><option value="">Tutti i generi</option>${CATS.filter(c=>c===UT.gen||phOD().some(x=>(x.cats||[]).includes(c))).map(c=>`<option${c===UT.gen?" selected":""}>${esc(c)}</option>`).join("")}</select></label><label><span class="sr">Durata</span><select data-utd>${UTDUR.map(([k,l])=>`<option value="${k}"${k===UT.dur?" selected":""}>${l}</option>`).join("")}</select></label></div>`}
  <div class="uts">${nx?`<div class="utc sotto" aria-hidden="true">${phImg(nx.vid,1)}</div>`:""}<article class="utc" id="utC">${phImg(it.vid,1)}<div aria-live="polite"><h4>${esc(phT(it.title))}</h4><p>${esc([phGen(it),phYear(it),phDur(it.dur),it.tipo==="adulti"?"VM 14":""].filter(Boolean).join(" · "))}</p>${it.plot||it.sub?`<small>${esc(it.plot||it.sub)}</small>`:""}</div></article></div>
  <div class="utb"><button type="button" class="no" data-ut="no"><svg aria-hidden="true"><use href="#i-close"/></svg>No</button><button type="button" data-ut="play"><svg aria-hidden="true"><use href="#i-play"/></svg>Guarda ora</button><button type="button" class="si" data-ut="si"><svg aria-hidden="true"><use href="#i-check"/></svg>Sì</button></div>
  <p class="utn">${UT.passi.length?'<button type="button" data-ut="ind">Torna indietro</button>':"<span>Trascina la copertina, oppure usa i pulsanti</span>"}${n?`<button type="button" data-ut="fine">${n===1?"Il tuo sì":"I tuoi "+n+" sì"}</button>`:""}</p>`}
 else{const S=UT.si.map(odFind).filter(Boolean);
  h=UT.da&&S.length?`<div class="utx"><p class="utp">Avete deciso.</p><article class="utc">${phImg(S[0].vid,1)}<div><h4>${esc(phT(S[0].title))}</h4><p>${esc([phGen(S[0]),phDur(S[0].dur)].join(" · "))}</p></div></article><div class="utb due"><button type="button" class="si" data-ut="play" data-v="${esc(S[0].vid)}"><svg aria-hidden="true"><use href="#i-play"/></svg>Guarda ora</button><button type="button" data-ut="dillo">Dillo all'altro</button></div></div>`
  :S.length?`<div class="utx"><p class="utp">${S.length===1?"Hai scelto un titolo":"Hai scelto "+S.length+" titoli"}. ${S.length===1?"È già":"Sono già"} nella tua lista.${S.length>1?" Se guardi con qualcuno, mandagli i tuoi sì: decide l'altra persona.":""}</p><ul>${S.map(x=>`<li><button type="button" data-ut="play" data-v="${esc(x.vid)}">${phImg(x.vid)}<span><b>${esc(phT(x.title))}</b><small>${esc([phGen(x),phDur(x.dur)].join(" · "))}</small></span><svg aria-hidden="true"><use href="#i-play"/></svg></button></li>`).join("")}</ul><div class="utb due">${S.length>1?'<button type="button" class="si" data-ut="manda"><svg aria-hidden="true"><use href="#i-share"/></svg>Scegliete insieme</button>':""}${it?'<button type="button" data-ut="ancora">Continua</button>':""}</div></div>`
  :`<div class="utx utv"><img class="buddy" src="img/buddy/curioso.webp" width="204" height="300" alt=""><p class="utp">${UT.da?"Nessuno di questi titoli va bene?":"Per ora non ho altri titoli con queste scelte."}</p><div class="utb due"><button type="button" class="si" data-ut="${UT.da?"liberi":"tutti"}">${UT.da?"Cercane altri":"Riparti da tutto il catalogo"}</button></div></div>`}
 d.innerHTML=`<div class="utw"><header><h3 id="utH" tabindex="-1">${UT.da?"Scegliete insieme":"Un titolo alla volta"}</h3><button type="button" class="utq" data-ut="x" aria-label="Chiudi"><svg aria-hidden="true"><use href="#i-close"/></svg></button></header>${h}</div>`;
 const s=d.querySelector("[data-utd]");if(s)s.addEventListener("change",()=>{UT.dur=s.value;UT.i=0;UT.passi=[];UT.L=utMazzo();utDraw("[data-utd]")});
 if(foc){const e=d.querySelector(foc)||d.querySelector(".utb .si")||d.querySelector("h3");if(e)e.focus({preventScroll:true})}}
/* sì o no: la copertina esce, poi arriva la prossima */
function utVai(k){const it=UT.L[UT.i],c=document.getElementById("utC");if(!it||UT.fermo||!c)return;UT.fermo=true;
 if(k==="si"){UT.si.push(it.vid);if(!UT.da){const L=myList();if(!L.includes(it.vid))mySave([it.vid].concat(L))}}else if(!UT.da){const N=utNo();N[it.vid]=Date.now();utNoSave(N)}
 UT.passi.push(k);UT.i++;if(UT.da&&k==="si")UT.fine=true;else if(k==="si"&&UT.si.length===3)UT.fine=true;
 const calma=matchMedia("(prefers-reduced-motion: reduce)").matches;c.classList.add(k==="si"?"viasi":"viano");c.style.transform="";setTimeout(()=>{UT.fermo=false;utDraw('[data-ut="'+k+'"]')},calma?0:220)}
function utIndietro(){const k=UT.passi.pop();if(!k)return;UT.i--;const v=UT.L[UT.i].vid;if(k==="si"){UT.si=UT.si.filter(x=>x!==v);if(!UT.da)mySave(myList().filter(x=>x!==v))}else{const N=utNo();delete N[v];utNoSave(N)}utDraw('[data-ut="ind"]')}
async function utManda(testo,url){if(navigator.share){try{await navigator.share({title:"JH TV",text:testo,url})}catch(e){}return}try{await navigator.clipboard.writeText(testo+"\n"+url);toast("Copiato: incollalo in un messaggio")}catch(e){}}
function utClick(e){const d=e.currentTarget;if(e.target===d){d.close();return}const b=e.target.closest("[data-ut]");if(!b)return;const k=b.dataset.ut;
 if(k==="x")d.close();else if(k==="si"||k==="no")utVai(k);else if(k==="ind")utIndietro();
 else if(k==="fine"){UT.fine=true;utDraw()}else if(k==="ancora"){UT.fine=false;utDraw('[data-ut="si"]')}
 else if(k==="tutti"){utNoSave({});utOpen({})}else if(k==="liberi")utOpen({});
 else if(k==="play"){const v=b.dataset.v||UT.L[UT.i].vid;d.close();odOpen(v)}
 else if(k==="manda")utManda("Scegliamo cosa guardare su JH TV? Ti mando "+UT.si.length+" titoli: di' sì a uno.","https://jhtv.eu/?scegli="+UT.si.join(",")+"#ondemand");
 else if(k==="dillo"){const it=odFind(UT.si[0]);utManda("Ho scelto «"+phT(it.title)+"». Lo guardiamo?","https://jhtv.eu/#guarda/"+it.vid)}}
/* dito o mouse: oltre un quarto della larghezza vale come risposta */
function utGesti(d){let x0=null,y0=0,c=null,dx=0;d.addEventListener("pointerdown",e=>{c=e.target.closest("#utC");if(!c||e.button||UT.fermo)return;x0=e.clientX;y0=e.clientY;dx=0});
 d.addEventListener("pointermove",e=>{if(x0==null)return;dx=e.clientX-x0;if(Math.abs(dx)<8)return;try{c.setPointerCapture(e.pointerId)}catch(x){}c.classList.add("tira");c.dataset.v=dx>40?"si":dx<-40?"no":"";c.style.transform=`translateX(${dx}px) rotate(${dx/28}deg)`});
 const su=()=>{if(x0==null)return;x0=null;c.classList.remove("tira");if(Math.abs(dx)>c.offsetWidth/4)utVai(dx>0?"si":"no");else{c.style.transform="";c.dataset.v=""}};d.addEventListener("pointerup",su);d.addEventListener("pointercancel",()=>{dx=0;su()});d.addEventListener("dragstart",e=>e.preventDefault())}
document.getElementById("odRand").addEventListener("click",()=>utOpen(odV==="cat"?{dur:odDurV,gen:odGenV}:{}));
if(utDa.length){const t=setInterval(()=>{if(!LIB||!LIB.length)return;clearInterval(t);if(curPage!=="ondemand")location.hash="#ondemand";setTimeout(()=>utOpen({da:utDa}),300)},300)}
