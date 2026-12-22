/* ===== Ora in onda v2 (13/12/2026): scheda cinematografica, A seguire con conto alla rovescia, Ora sugli altri canali. Tutto letto da palinsesto e Libreria ===== */
const OA={k:"",ok:"",det:false,col:{}};
const oaClean=t=>String(t||"").replace(/^(🎄|✝)\s*/,"").replace(/^Replica · /,"");
const oaSvg=(id)=>`<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
const oaMin=m=>((m%1440)+1440)%1440;
function oaItem(v){if(!v)return{};return(LIB||[]).find(x=>x.vid===v)||(typeof odFind==="function"&&odFind(v))||{}}
function oaYear(p,it){if(it.yr&&/\d{4}/.test(it.yr))return it.yr.match(/\d{4}/)[0];const m=String(p[1]||"").match(/\((1[89]\d\d|20\d\d)\)/);return m?m[1]:""}
function oaCreator(p,it){if(it.cr)return it.cr;const m=String(p[2]||it.sub||"").match(/\bda\s+(.+)$/i);return m?m[1].trim():""}
function oaRas(p){try{if(p[7])return"Diretta";if(/^Replica · /.test(p[1]))return"Replica · "+fasciaName();if(CH!=="jhtv")return fasciaName();const dn=new Date().getDay();if(dn===5&&oaMin(p[5])>=900&&oaMin(p[5])<1080&&/fede/i.test(oaItem(p[3]).gen||""))return"Il film di fede del venerdì";if(isPrime(p))return dn===0?"Il film della domenica":(THEMES[dn]||["Prima serata"])[0];return fasciaName()}catch(e){return CHS[CH].name}}
function oaDur(sec){const m=Math.round((sec||0)/60);if(!m)return"";return m>=60?Math.floor(m/60)+" h"+(m%60?" "+m%60+" min":""):m+" min"}
function oaAt(p,afterIdx){const d0=new Date();d0.setHours(0,0,0,0);let at=d0.getTime()+p[5]*60000;if(afterIdx&&at<Date.now()-3600000)at+=86400000;return at}
function oaCd(ms){const s=Math.max(0,Math.round(ms/1000));if(s<60)return"tra pochi secondi";if(s<600){return"tra "+Math.floor(s/60)+":"+String(s%60).padStart(2,"0")}const m=Math.round(s/60);return m<60?"tra "+m+" min":"tra "+Math.floor(m/60)+" h"+(m%60?" "+m%60+" min":"")}
/* il programma da mostrare (salta la pubblicità) e quelli che seguono */
function oaState(){const s=slot();let cur=s.gap?s.next:s.p,soon=s.gap;let i=s.gap?s.i+1:s.i;
 if(cur&&isSpot(cur)){soon=true;let j=i+1;while(j<PAL.length&&isSpot(PAL[j]))j++;if(j<PAL.length){cur=PAL[j];i=j}else{cur=s.up;i=PAL.indexOf(s.up)}}
 const ups=[];for(let j=i+1;j<PAL.length&&ups.length<3;j++){const q=PAL[j];if(q&&q[1]&&!isSpot(q))ups.push(q)}
 return{s,cur,soon,i,ups}}
function oaTint(v){const el=document.getElementById("onair");const set=c=>{if(c)el.style.setProperty("--tint",`rgb(${c.join(" ")})`);else el.style.removeProperty("--tint")};
 if(!v)return set(null);if(OA.col[v]!==undefined)return set(OA.col[v]);
 const im=new Image();im.crossOrigin="anonymous";im.onload=()=>{try{const c=document.createElement("canvas");c.width=16;c.height=9;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(im,0,45,480,270,0,0,16,9);const d=x.getImageData(0,0,16,9).data;
  let r=0,g=0,b=0,w=0;for(let k=0;k<d.length;k+=4){const R=d[k],G=d[k+1],B=d[k+2],mx=Math.max(R,G,B),sat=mx-Math.min(R,G,B);const wt=(mx>35?1:.1)*(1+sat/12);r+=R*wt;g+=G*wt;b+=B*wt;w+=wt}
  let col=[r/w,g/w,b/w];const mx=Math.max(...col)||1,mn=Math.min(...col);/* più saturo e luminoso, per un bagliore leggibile */col=col.map(q=>Math.round(Math.min(255,((q-mn)*1.6+mn)*(190/mx))));
  OA.col[v]=(Math.max(...col)-Math.min(...col))<28?null:col;set(OA.col[v])}catch(e){OA.col[v]=null;set(null)}};im.onerror=()=>{OA.col[v]=null;set(null)};im.src=`https://i.ytimg.com/vi/${v}/hqdefault.jpg`}
function oaDetails(p,it,od){const rows=[["Trama",it.plot],["Cast",it.cast],["Genere",it.gen],["Anno",oaYear(p,it)],["Durata",oaDur(p[6]||it.dur)],["Rassegna",oaRas(p)],["Canale originale",oaCreator(p,it)],["Pubblicato",it.pub]].filter(r=>r[1]);
 return`<dl>${rows.map(r=>`<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join("")}</dl>${it.tipo==="adulti"?'<p class="oavm">Contenuto consigliato a un pubblico dai 14 anni in su.</p>':""}${od?`<a class="oalink" href="#guarda/${esc(p[3])}">Apri la pagina del programma ${oaSvg("chev")}</a>`:""}`}
function oaRender(force){try{if(!PAL||!PAL.length)return;const box=document.getElementById("oaBody");if(!box)return;const st=oaState(),p=st.cur;if(!p)return;
 const it=oaItem(p[3]),od=!!(p[3]&&typeof odFind==="function"&&odFind(p[3]));const key=[CH,p.join("|"),st.soon,LIBSIG.length,(ODX||[]).length].join("#");
 if(key!==OA.k||force){if(key.split("#")[1]!==String(OA.k).split("#")[1])OA.det=false;OA.k=key;
  const t=oaClean(p[1]),v=p[3],live=!!p[7],rep=/^Replica · /.test(p[1]);const lab=st.soon?"TRA POCO":live?"IN DIRETTA":rep?"REPLICA":"ORA IN ONDA";
  const yr=oaYear(p,it),dur=oaDur(p[6]||it.dur),cr=oaCreator(p,it);const fav=v&&myList().includes(v);
  const chips=[it.gen&&it.gen.split(" · ")[0],yr,dur,it.tipo==="adulti"?"VM 14":""].filter(Boolean);
  const plot=it.plot||"";
  box.innerHTML=`<div class="oaimg${v?"":" noimg"}" id="oaI"${v?` style="background-image:url(https://i.ytimg.com/vi/${esc(v)}/hqdefault.jpg)"`:""}>
   <span class="oalab${st.soon?" soon":""}"><i></i><em>${lab}</em></span>
   <span class="oachl" aria-label="Canale ${esc(CHS[CH].name)}"><img src="${BUG}" alt=""><b>${CHBADGE[CH]||"TV"}</b></span></div>
  <div class="oainfo"><p class="oaras">${esc(oaRas(p))}</p><h2 id="oaT">${esc(t)}</h2>
   ${chips.length?`<p class="oameta">${chips.map(c=>`<span${c==="VM 14"?' class="vm" title="Vietato ai minori di 14 anni"':""}>${esc(c)}</span>`).join("")}</p>`:""}
   ${plot?`<p class="oaplot">${esc(plot)}</p>`:""}
   ${it.cast?`<p class="oacast"><span>Con</span> ${esc(it.cast)}</p>`:""}
   ${cr?`<p class="oacr">© ${esc(cr)} · diritti del proprietario originale</p>`:""}
   <div class="oaprog"><div class="oabar" role="progressbar" aria-label="Avanzamento del programma" aria-valuemin="0" aria-valuemax="100"><i id="oaP"></i></div>
    <p class="oatime"><span id="oaA"></span><span id="oaR"></span></p></div>
   <div class="oaact"><button type="button" class="oacta" data-oa="live">${oaSvg("play")}<span>Guarda in diretta</span></button>
    <div class="oaic">${od&&!live?`<button type="button" data-oa="start">${oaSvg("restart")}<span>Dall'inizio</span></button>`:""}
     ${v?`<button type="button" data-oa="fav" aria-pressed="${fav}">${oaSvg(fav?"check":"plus")}<span>La mia lista</span></button>`:""}
     <button type="button" data-oa="det" aria-expanded="${OA.det}" aria-controls="oaD">${oaSvg("info")}<span>Dettagli</span></button>
     <button type="button" data-oa="share">${oaSvg("share")}<span>Condividi</span></button>
     <button type="button" data-oa="guide">${oaSvg("guide")}<span>Guida TV</span></button></div></div>
   <div class="oadet" id="oaD"${OA.det?"":" hidden"}>${oaDetails(p,it,od)}</div></div>`;
  document.getElementById("oaBg").style.backgroundImage=v?`url(https://i.ytimg.com/vi/${v}/hqdefault.jpg)`:"";oaTint(v);
  const up=document.getElementById("oaUp"),n=st.ups[0];
  if(!n)up.hidden=true;else{const nv=n[3],at=oaAt(n,true),key2=nv||n[1],on=remHas(key2,at),nit=oaItem(nv);
   up.hidden=false;up.innerHTML=`<h3 id="oaUpH">A seguire</h3><div class="oanx"><div class="oanxth${nv?"":" noimg"}"${nv?` style="background-image:url(https://i.ytimg.com/vi/${esc(nv)}/mqdefault.jpg)"`:""}><time>${hhmm(oaMin(n[5]))}</time></div>
    <div class="oanxt"><b>${esc(oaClean(n[1]))}</b><small>${esc([nit.gen&&nit.gen.split(" · ")[0],oaDur(n[6]||nit.dur)].filter(Boolean).join(" · ")||n[2]||"")}</small><span class="oacd" id="oaCd" data-at="${at}" aria-live="off"></span></div>
    <button type="button" class="oarem" data-oa="rem" data-at="${at}" data-v="${esc(key2)}" data-t="${esc(oaClean(n[1]))}" aria-pressed="${on}" aria-label="${on?"Promemoria attivo, tocca per toglierlo":"Imposta un promemoria per "+esc(oaClean(n[1]))}">${oaSvg(on?"bellon":"bell")}</button></div>
    ${st.ups.length>1?`<ol class="oapoi">${st.ups.slice(1).map(q=>`<li><time>${hhmm(oaMin(q[5]))}</time><span>${esc(oaClean(q[1]))}</span></li>`).join("")}</ol>`:""}`}}
  oaTick()}catch(e){console.warn("oa",e)}}
function oaTick(){try{const st=oaState(),s=st.s,p=st.cur;const P=document.getElementById("oaP");if(!P)return;
 const pct=st.soon?0:Math.round(s.pct);P.style.width=pct+"%";P.parentNode.setAttribute("aria-valuenow",pct);
 const a=oaMin(p[5]);const endTxt=st.soon?hhmm(oaMin(a+Math.round((p[6]||0)/60)))||"":s.nextAt;
 document.getElementById("oaA").textContent=hhmm(a)+" – "+(st.soon&&p[6]?hhmm(oaMin(a+Math.round(p[6]/60))):s.nextAt);
 document.getElementById("oaR").textContent=st.soon?"inizia "+oaCd(oaAt(p,true)-Date.now()):(s.rem>=1?"ancora "+Math.round(s.rem)+" min":"sta finendo");
 const cd=document.getElementById("oaCd");if(cd){const ms=+cd.dataset.at-Date.now();cd.textContent=ms>0?"Inizia "+oaCd(ms):"Sta iniziando";cd.classList.toggle("hot",ms<600000)}}catch(e){}}
/* Ora sugli altri canali: tutti e quattro, quello che stai guardando per primo */
function oaChNow(c){try{const L=buildToday(null,c);if(!L.length)return null;const E=epgEnds(L);const n=new Date(),m=n.getHours()*60+n.getMinutes()+n.getSeconds()/60;
 let j=L.findIndex((q,k)=>q[5]<=m&&E[k]>m);let soon=false;if(j<0||isSpot(L[j])){const k=L.findIndex((q,x)=>x>(j<0?-1:j)&&q[5]>=(j<0?m:L[j][5])&&!isSpot(q));if(k<0)return null;j=k;soon=true}
 const q=L[j];const pct=soon?0:Math.min(100,Math.max(0,(m-q[5])/(E[j]-q[5])*100));return{q,soon,pct,end:E[j]}}catch(e){return null}}
function oaOthers(){try{if(!LIB||!LIB.length)return;const box=document.getElementById("oaO");if(!box)return;const ord=[CH].concat(CHORD.filter(c=>c!==CH));
 const H=ord.map(c=>{const r=oaChNow(c);if(!r)return"";const q=r.q,v=q[3],me=c===CH,od=v&&typeof odFind==="function"&&odFind(v);
  return`<article class="oc c-${c}${me?" me":""}" role="listitem"><button type="button" class="ocb" ${me?'data-oa="live"':`data-zapto="${c}"`} aria-label="${me?"Stai guardando":"Passa a"} ${esc(CHS[c].name)}: ${esc(oaClean(q[1]))}">
   <span class="octh${v?"":" noimg"}"${v?` style="background-image:url(https://i.ytimg.com/vi/${esc(v)}/mqdefault.jpg)"`:""}><span class="occh"><em>${CHNUM[c]}</em>${esc(CHS[c].name)}</span><span class="ocst">${me?"Stai guardando":r.soon?"Tra poco":"In onda"}</span></span>
   <span class="octx"><b>${esc(oaClean(q[1]))}</b><small>${hhmm(oaMin(q[5]))} – ${hhmm(oaMin(Math.round(r.end)))}${q[2]?" · "+esc(q[2]):""}</small><span class="ocbar"><i style="width:${Math.round(r.pct)}%"></i></span></span></button>
   ${od?`<a class="ocod" href="#guarda/${esc(v)}" aria-label="Rivedi On Demand: ${esc(oaClean(q[1]))}" title="Rivedi On Demand">${oaSvg("restart")}</a>`:""}</article>`}).join("");
 if(H!==OA.ok){OA.ok=H;const f=document.activeElement&&box.contains(document.activeElement)?[...box.querySelectorAll("button,a")].indexOf(document.activeElement):-1;box.innerHTML=H;if(f>=0){const el=box.querySelectorAll("button,a")[f];if(el)el.focus({preventScroll:true})}}
 document.getElementById("oaOth").hidden=!H}catch(e){}}
document.getElementById("onair").addEventListener("click",e=>{const b=e.target.closest("[data-oa]");if(!b)return;const k=b.dataset.oa;const st=oaState(),p=st.cur;
 if(k==="live"){if(!playing&&typeof start==="function")start();document.getElementById("tvbox").scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});return}
 if(k==="start"){try{const o=odProg();delete o[p[3]];localStorage.setItem("jh_od",JSON.stringify(o))}catch(e){}location.hash="#guarda/"+p[3];return}
 if(k==="fav"){const on=myToggle(p[3]);b.setAttribute("aria-pressed",on);b.querySelector("use").setAttribute("href",on?"#i-check":"#i-plus");return}
 if(k==="det"){OA.det=!OA.det;b.setAttribute("aria-expanded",OA.det);document.getElementById("oaD").hidden=!OA.det;return}
 if(k==="share"){oaShare(p);return}
 if(k==="guide"){location.hash="#jhtv";return}
 if(k==="rem"){const on=remToggle({vid:b.dataset.v,at:+b.dataset.at,t:b.dataset.t,ch:CH});b.setAttribute("aria-pressed",on);b.querySelector("use").setAttribute("href",on?"#i-bellon":"#i-bell");b.setAttribute("aria-label",on?"Promemoria attivo, tocca per toglierlo":"Imposta un promemoria per "+b.dataset.t)}});
document.getElementById("oaO").addEventListener("click",e=>{const z=e.target.closest("[data-zapto]");if(z){zap(z.dataset.zapto);return}const l=e.target.closest('[data-oa="live"]');if(l){if(!playing&&typeof start==="function")start();document.getElementById("tvbox").scrollIntoView({block:"center",behavior:"smooth"})}});
async function oaShare(p){const v=p[3],od=v&&odFind(v);const u=od?wpUrl(v):"https://jhtv.eu/"+(CH!=="jhtv"?"?ch="+CH:"");const t=oaClean(p[1]);const txt=`Ora in onda su ${CHS[CH].name}: ${t}`;
 try{if(navigator.share){await navigator.share({title:t,text:txt,url:u});return}}catch(e){if(e&&e.name==="AbortError")return}
 try{await navigator.clipboard.writeText(txt+"\n"+u);toast("Link copiato: incollalo dove vuoi")}catch(e){toast(u)}}
setInterval(()=>oaRender(),15000);setInterval(oaTick,1000);setInterval(oaOthers,20000);setTimeout(oaRender,600);setTimeout(oaRender,3000);setTimeout(oaOthers,1500);setTimeout(oaOthers,4000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden){oaRender();oaOthers()}});
function renderOnAir(){oaRender();oaOthers()}
const ROWS=[["originals","JH Originals","Le produzioni di JH STUDIOS"],["film","Film","In prima serata dalle 20"],["documentari e report","Documentari e report","Inchieste, storia e attualità"],["ragazzi e giovani","Ragazzi e giovani","Scuola, scienza e animazione"],["film fantasy","Film fantasy",""],["nerd","Nerd","Fumetti, giochi e cultura pop"],["fede","Fede","La domenica di JH TV"],["autori","Autori indipendenti",""]];
let rowsSig="";
function railHTML(id,title,sub,cards,cat){if(!cards.length)return"";return`<div class="rail" data-rail="${id}"><div class="rh"><div><h3>${title}</h3>${sub?`<small>${esc(sub)}</small>`:""}</div>${cat!=null?`<button class="rmore" data-cat="${esc(cat)}">Vedi tutti ›</button>`:""}</div><div class="rwrap"><button class="rar l" data-sc="-1" aria-label="Indietro" tabindex="-1">‹</button><div class="rtrack">${cards.join("")}</div><button class="rar r" data-sc="1" aria-label="Avanti" tabindex="-1">›</button></div></div>`}
function renderRows(){const box=document.getElementById("rows");if(!box||!LIB||!LIB.length)return;const p=odProg();const xmas=isXmasDay(new Date());
 const s=slot();const today=PAL&&PAL.length?PAL:[];
 const sig=JSON.stringify([LIB.length,(ODX||[]).length,LIBSIG.length,Object.keys(p).length,today.length,s.i,xmas,myList().join()]);if(sig===rowsSig)return;rowsSig=sig;
 let h="";
 const cont=odItems().filter(it=>p[it.vid]).sort((a,b)=>p[b.vid].at-p[a.vid].at).slice(0,12);
 h+=railHTML("cont","Continua a guardare","Riprendi da dove eri rimasto",cont.map(it=>odCard(it,p)),null);
 const oggi=today.map((q,j)=>({q,j})).filter(o=>o.q[3]&&o.j>=s.i&&(!o.q[7]||o.j===s.i)).slice(0,14).map(o=>{const q=o.q;const live=o.j===s.i&&!s.gap;
  const it={vid:q[3],title:q[1],sub:q[2],dur:q[6]||0};const c=odCard(it,p,live?"● IN ONDA":"Alle "+hhmm(Math.floor(((q[5]%1440)+1440)%1440)));return live?c.replace('class="odc"','class="odc live" data-golive="1"'):c});
 const ml=myList().map(v=>odFind(v)).filter(Boolean);
 h+=railHTML("mia","La mia lista","I programmi che hai salvato",ml.map(it=>odCard(it,p)),null);
 h+=railHTML("oggi","Oggi su "+CHS[CH].name,"Il palinsesto di oggi, da guardare subito",oggi,null);
 const ft=forYou(p);if(ft)h+=railHTML("perte","Scelti per te",ft.why,ft.L.map(it=>odCard(it,p)),null);
 const nov=LIB.slice().reverse().filter(it=>xmas||odCatOf(it)!=="natale").slice(0,14);
 h+=railHTML("nov","Novità","Gli ultimi arrivati su JH TV",nov.map(it=>odCard(it,p)),"");
 if(xmas){const n=LIB.filter(it=>odCatOf(it)==="natale");h+=railHTML("natale","🎄 Speciale Natale","Fino al 6 gennaio",n.map(it=>odCard(it,p,"Natale")),"natale")}
 /* Home più corta: solo rail con almeno 3 titoli, massimo 4 categorie; il resto resta in On Demand */
 let catShown=0;ROWS.forEach(([c,t,sub])=>{if(catShown>=4)return;const L=LIB.filter(it=>odCatOf(it)===c).slice().reverse().slice(0,20);if(L.length<3)return;catShown++;h+=railHTML(c,t,sub,L.map(it=>odCard(it,p)),c)});
 const br=LIB.filter(it=>it.on!==false&&it.dur>0&&it.dur<=2700&&odCatOf(it)!=="natale"&&it.tipo!=="adulti").slice().reverse().slice(0,16);
 if(br.length>=3)h+=railHTML("brevi","Brevi","Meno di 45 minuti, per una pausa",br.map(it=>odCard(it,p)),null);
 box.innerHTML=h;box.querySelectorAll(".rtrack").forEach(railArrows);hxJump()}


/* ===== Barra di controllo stile Smart TV (13/12/2026): info, canali, guida, telecomando, audio, timer, preferiti, impostazioni, schermo intero ===== */
const pdeck=document.getElementById("pdeck"),pdp=document.getElementById("pdpanel");let pdOpen="",sleepAt=0,sleepEnd=false,sleepWarn=false,pdT=null;
const ico=(id,c)=>`<svg class="${c||""}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
function zap(to){to=to||CHNEXT;if(to===CH)return;try{chSwitch(to,playing);return}catch(e){console.warn(e)}try{toast(CHNUM[to]+" · "+CHS[to].name)}catch(e){}const u=new URL(CHS[to].url,location.href);if(playing)u.searchParams.set("play","1");u.hash="top";setTimeout(()=>location.href=u.href,250)}
function zapStep(d){const i=CHORD.indexOf(CH);zap(CHORD[(i+d+CHORD.length)%CHORD.length])}
function chNow(c){try{const A=buildToday(null,c);const n=new Date(),m=n.getHours()*60+n.getMinutes();let i=0;A.forEach((p,j)=>{if(p[5]<=m&&!isSpot(p))i=j});return A[i]?String(A[i][1]).replace(/^🎄\s*/,""):""}catch(e){return""}}
function pdInfo(){const s=slot();if(!s||s.gap||!s.p)return`<p class="pdmute">In questo momento c'è un intervallo. Il prossimo programma inizia alle ${esc(s.upAt||s.nextAt||"")}.</p>`;
 const it=(LIB||[]).find(x=>x.vid===s.p[3])||{};const st=((s.p[5]%1440)+1440)%1440,durM=Math.round((s.p[6]||0)/60),now=new Date(),m=now.getHours()*60+now.getMinutes();
 let left=Math.max(0,Math.round(s.p[5]+durM-m));if(left>durM)left=Math.max(0,left-1440);
 const L=buildToday(null,CH);const i=L.findIndex(q=>q[5]===s.p[5]&&q[1]===s.p[1]);const nx=(i>=0?L.slice(i+1).filter(q=>!isSpot(q)).slice(0,3):[]).map(q=>`<li><time>${hhmm(((q[5]%1440)+1440)%1440)}</time><span>${esc(String(q[1]).replace(/^🎄\s*/,""))}<small>${esc(q[2]||"")}</small></span></li>`).join("");
 const od=s.p[3]&&typeof odFind==="function"&&odFind(s.p[3]);
 return`<div class="pdinfo"><div class="pdnow"><small>${s.p[7]?"● IN DIRETTA":"ORA IN ONDA"} · ${esc(fasciaName())}</small><h3>${esc(String(s.p[1]).replace(/^🎄\s*/,""))}</h3><p>${esc(s.p[2]||"")}</p>
 <div class="pdtags">${[it.gen,hhmm(st)+" – "+esc(s.nextAt||""),durM?durM+" min":"",it.tipo==="adulti"?"VM 14":""].filter(Boolean).map(x=>`<span${x==="VM 14"?' class="vm"':""}>${x}</span>`).join("")}</div>
 <div class="pdbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(s.pct||0)}" aria-label="Avanzamento del programma"><i style="width:${s.pct||0}%"></i></div><p class="pdleft">${left?"Finisce tra "+left+" min":"Sta per finire"}</p>
 ${od?`<a class="pdlink" href="#guarda/${esc(s.p[3])}">Pagina del programma e On Demand ›</a>`:""}</div>
 <div class="pdnext"><small>A SEGUIRE</small><ol>${nx||"<li><span>Il palinsesto continua domani</span></li>"}</ol></div></div>`}
/* Menu «Canali»: per ogni canale cosa va in onda ora (con miniatura e avanzamento), fino a quando e cosa c'è dopo */
function pdCh(){const t=o=>esc(String(o[1]).replace(/^🎄\s*/,"")),hm=x=>hhmm(Math.floor(((x%1440)+1440)%1440));
 const live=[...document.querySelectorAll("#crLives a.crl")].map(a=>`<a class="pdchi pdlive" href="${esc(a.getAttribute("href"))}"><em>●</em><span><b>${esc(a.querySelector(".crltx b")?.textContent||"Diretta")}</b><small>${esc(a.querySelector(".crltx small")?.textContent||"")}</small></span><i class="pdgo">LIVE</i></a>`).join("");
 return`<div class="pdhint">Tocca un canale per cambiare, oppure premi <kbd>1</kbd>–<kbd>5</kbd> sul telecomando o sulla tastiera.</div>
 <div class="pdch">${CHORD.map(c=>{let o=null;try{o=gOn(c)}catch(e){}const v=o&&o.q[3];
  return`<button type="button" class="pdchi${c===CH?" cur":""}" data-zapto="${c}" ${c===CH?'aria-current="true"':""} aria-label="${esc(CHNUM[c]+", "+CHS[c].name+(o?", in onda "+String(o.q[1]).replace(/^🎄\s*/,""):""))}"><em>${CHNUM[c]}</em>${v?`<span class="pdth" style="background-image:url(https://i.ytimg.com/vi/${esc(v)}/mqdefault.jpg)" aria-hidden="true"></span>`:""}<span class="pdtx"><b>${esc(CHS[c].name)}${c===CH?' <i class="pdnow">Stai guardando</i>':""}</b><strong>${o?t(o.q):esc(chNow(c)||CHS[c].sub)}</strong>${o?`<i class="pdpb" aria-hidden="true"><i style="width:${Math.round(o.pct)}%"></i></i><small>${o.soon?"Inizia alle "+hm(o.q[5]):"Fino alle "+hm(o.end)}${o.nx?" · Poi "+hm(o.nx[5])+" "+t(o.nx):""}</small>`:""}</span></button>`}).join("")}</div>
 ${live?`<p class="pdsub">In diretta dai creator</p><div class="pdch">${live}</div>`:""}
 <div class="pdrow"><button type="button" class="pdpill" data-rc="chdown">${ico("down")} Canale precedente</button><button type="button" class="pdpill" data-rc="chup">${ico("up")} Canale successivo</button></div>`}
function pdGuide(){const L=buildToday(null,CH).filter(q=>!isSpot(q)&&q[3]);const n=new Date(),m=n.getHours()*60+n.getMinutes();const E=epgEnds(L);let i=L.findIndex((q,j)=>q[5]<=m&&E[j]>m);if(i<0)i=L.findIndex(q=>q[5]>m);
 const R=(i>=0?L.slice(i,i+7):[]);return`<ol class="pdguide">${R.map((q,k)=>`<li class="${k===0?"on":""}"><time>${hhmm(((q[5]%1440)+1440)%1440)}</time><span><b>${esc(String(q[1]).replace(/^🎄\s*/,""))}</b><small>${k===0?"In onda ora · ":""}${esc(q[2]||"")}</small></span></li>`).join("")||"<li><span>Palinsesto in caricamento…</span></li>"}</ol>
 <div class="pdrow"><a class="pdpill" href="#jhtv">${ico("guide")} Guida TV completa</a><a class="pdpill" href="#ondemand">${ico("info")} Rivedi On Demand</a></div>`}
function pdRemote(){const N=CHORD.map(c=>`<button type="button" class="rk num" data-zapto="${c}" title="${esc(CHS[c].name)}"><b>${CHNUM[c]}</b><small>${esc(CHS[c].name.replace(/^JH /,""))}</small></button>`).join("");
 return`<div class="rc" role="group" aria-label="Telecomando virtuale">
 <div class="rcnum">${N}</div>
 <div class="rcmid"><div class="rcrock"><small>CH</small><button type="button" class="rk" data-rc="chup" aria-label="Canale successivo">${ico("up")}</button><button type="button" class="rk" data-rc="chdown" aria-label="Canale precedente">${ico("down")}</button></div>
  <div class="rcpad"><button type="button" class="rk ok" data-rc="info" aria-label="Informazioni sul programma">INFO</button><button type="button" class="rk" data-rc="mute" aria-label="Audio sì o no">${ico(muted?"mute":"vol")}</button><button type="button" class="rk" data-rc="live" aria-label="Torna in diretta">${ico("live")}</button><button type="button" class="rk" data-rc="cc" aria-label="Sottotitoli" aria-pressed="${!!(A11Y&&A11Y.cc)}">${ico("cc")}</button><button type="button" class="rk" data-rc="guide" aria-label="Guida TV">${ico("guide")}</button><button type="button" class="rk" data-rc="fs" aria-label="Schermo intero">${ico("fs")}</button></div>
  <div class="rcrock"><small>VOL</small><button type="button" class="rk" data-rc="volup" aria-label="Alza il volume">${ico("plus")}</button><button type="button" class="rk" data-rc="voldown" aria-label="Abbassa il volume">${ico("minus")}</button></div></div>
 <p class="rcst" id="rcst">${muted?"Audio disattivato":"Volume "+(VOL||100)}</p></div>`}
function pdSet(){const t=(()=>{try{return localStorage.getItem("jh_theme")||"light"}catch(e){return"light"}})();
 return`<div class="pdset">
 <div class="psr"><span><b>Sottotitoli</b><small>Quando il video li ha</small></span><button type="button" class="tg${A11Y&&A11Y.cc?" on":""}" data-set="cc" role="switch" aria-checked="${!!(A11Y&&A11Y.cc)}"><i></i></button></div>
 <div class="psr"><span><b>Audio all'avvio</b><small>Il browser parte senza audio: attivalo con un tocco</small></span><button type="button" class="pdpill" data-rc="mute">${ico(muted?"mute":"vol")} ${muted?"Attiva":"Disattiva"}</button></div>
 <div class="psr"><span><b>Altre impostazioni</b><small>Tema, accessibilità, lista e cronologia</small></span><a class="pdpill" href="#profilo">Apri il Profilo</a></div>
 <details class="pskeys"><summary>Tasti rapidi e telecomando</summary>${pdKeys()}</details></div>`}
function pdMore(){return`<div class="pdmore">${[["remote","remote","Telecomando"],["sleep","timer","Timer"],["fav","star","Preferiti"],["set","gear","Impostazioni"]].map(([k,i,l])=>`<button type="button" data-dk2="${k}">${ico(i)}<span>${l}</span></button>`).join("")}</div>`}
function sleepLeft(){return sleepAt?Math.max(0,Math.ceil((sleepAt-Date.now())/60000)):0}
function pdSleep(){const on=sleepAt>0;return`<div class="pdsleep"><p><b>Spegnimento programmato.</b> La TV si spegne da sola, come quella di casa.${on?` <span class="pdon">Si spegne ${sleepEnd?"alla fine del programma":"tra "+sleepLeft()+" min"}.</span>`:""}</p>
 <div class="pdopts">${[[15,"15 min"],[30,"30 min"],[60,"1 ora"],[90,"1 ora e mezza"],["end","Fine del programma"]].map(([v,l])=>`<button type="button" data-sleep="${v}">${l}</button>`).join("")}${on?'<button type="button" data-sleep="0" class="off">Annulla timer</button>':""}</div></div>`}
function pdKeys(){const K=[["Frecce","Muoviti tra i comandi"],["OK / Invio","Conferma"],["Indietro / Esc","Chiudi il pannello"],["1 – 4","Vai al canale"],["Pagina ↑ ↓ / CH","Canale successivo o precedente"],["M","Audio sì / no"],["+ / −","Volume"],["F","Schermo intero"],["G","Guida TV"],["I","Info sul programma"],["C","Sottotitoli"],["L","Torna in diretta"]];
 return`<dl class="pdkeys">${K.map(([k,d])=>`<div><dt>${k.split(" / ").map(x=>`<kbd>${x}</kbd>`).join(" / ")}</dt><dd>${d}</dd></div>`).join("")}</dl>`}
const PDT={info:["Ora in onda",pdInfo],ch:["Canali",pdCh],guide:["Guida TV · oggi",pdGuide],remote:["Telecomando",pdRemote],sleep:["Timer di spegnimento",pdSleep],set:["Impostazioni",pdSet],more:["Altri comandi",pdMore]};
function pdRender(){if(!pdOpen){pdp.hidden=true;return}const P=PDT[pdOpen];pdp.hidden=false;pdp.innerHTML=`<div class="pdhd"><b>${P[0]}</b><button type="button" class="pdx" data-pdx="1" aria-label="Chiudi">${ico("close")}</button></div>`+P[1]()}
function pdToggle(k,focusPanel){pdOpen=pdOpen===k?"":k;pdeck.querySelectorAll("[aria-expanded]").forEach(b=>{const on=b.dataset.dk===pdOpen||(pdOpen&&["remote","sleep","set"].includes(pdOpen)&&b.dataset.dk==="more"&&getComputedStyle(b).display!=="none"&&pdeck.querySelector(`[data-dk="${pdOpen}"]`)&&getComputedStyle(pdeck.querySelector(`[data-dk="${pdOpen}"]`)).display==="none");b.setAttribute("aria-expanded",on);b.classList.toggle("on",on)});pdRender();clearInterval(pdT);if(pdOpen==="info"||pdOpen==="ch"||pdOpen==="guide")pdT=setInterval(pdRender,30000);
 if(pdOpen&&focusPanel)setTimeout(()=>{const f=pdp.querySelector("button:not(.pdx),a");if(f)f.focus()},30)}
function deckSync(){const a=document.getElementById("dkaudio");if(a){a.querySelector("use").setAttribute("href",muted?"#i-mute":"#i-vol");a.classList.toggle("act",muted);a.setAttribute("aria-label",muted?"Attiva audio (M)":"Togli audio (M)");a.querySelector("span").textContent=muted?"Attiva audio":"Audio"}
 const f=document.getElementById("dkfav");if(f){const s=slot(),v=s&&s.p&&s.p[3];const on=!!(v&&myList().includes(v));f.setAttribute("aria-pressed",on);f.classList.toggle("act",on)}
 const fs=document.getElementById("dkfs");if(fs){const on=!!(document.fullscreenElement||document.webkitFullscreenElement||tv.classList.contains("isfs"));fs.querySelector("use").setAttribute("href",on?"#i-fsx":"#i-fs");fs.setAttribute("aria-label",on?"Esci dallo schermo intero (F)":"Schermo intero (F)")}}
function volStep(d){VOL=Math.max(0,Math.min(100,(VOL||100)+d));try{localStorage.setItem("jh_vol",VOL)}catch(e){}if(muted&&d>0)setMute(false);try{if(player&&player.setVolume)player.setVolume(VOL)}catch(e){}const v=tv.querySelector("video");if(v)v.volume=VOL/100;const st=document.getElementById("rcst");if(st)st.textContent="Volume "+VOL;try{toast("Volume "+VOL)}catch(e){}}
function favToggle(){const s=slot();const v=s&&!s.gap&&s.p&&s.p[3];if(!v||isSpot(s.p)){toast("Questo programma non si può salvare");return}myToggle(v)}
function rcDo(a){if(a==="chup")zapStep(1);else if(a==="chdown")zapStep(-1);else if(a==="mute"){setMute(!muted);if(pdOpen)pdRender()}else if(a==="volup")volStep(10);else if(a==="voldown")volStep(-10);
 else if(a==="info")pdToggle("info",true);else if(a==="guide")pdToggle("guide",true);else if(a==="fs")fsb.click();else if(a==="cc"){setA11y("cc",!A11Y.cc);if(pdOpen)pdRender()}
 else if(a==="live"){const l=tv.querySelector(".lbadge,[data-live]");if(l&&!l.hidden)l.click();else{toLive();try{if(!playing)start()}catch(e){}}}}
const _setMuteDeck=setMute;setMute=function(m){_setMuteDeck(m);try{deckSync()}catch(e){}};
pdeck.addEventListener("click",e=>{const b=e.target.closest("[data-dk]");if(!b)return;const k=b.dataset.dk;const kb=e.detail===0;
 if(k==="audio")setMute(!muted);else if(k==="fs"){fsb.click();setTimeout(deckSync,300)}else if(k==="fav")favToggle();else pdToggle(k,kb)});
pdp.addEventListener("click",e=>{if(e.target.closest("[data-pdx]")){const k=pdOpen;pdToggle(pdOpen);const b=pdeck.querySelector(`[data-dk="${k}"]`);if(b&&b.offsetParent)b.focus();return}
 const z=e.target.closest("[data-zapto]");if(z){zap(z.dataset.zapto);return}
 const r=e.target.closest("[data-rc]");if(r){rcDo(r.dataset.rc);return}
 const m=e.target.closest("[data-dk2]");if(m){const k=m.dataset.dk2;if(k==="fav"){favToggle();return}pdOpen="";pdToggle(k,e.detail===0);return}
 const st=e.target.closest("[data-set]");if(st){const v=st.dataset.set;if(v==="cc"){setA11y("cc",!A11Y.cc);pdRender()}else if(v.startsWith("theme:")){themeSet(v.slice(6));pdRender()}else if(v==="a11y"){try{a11yP.classList.add("on")}catch(err){}}return}
 if(e.target.closest("a[href^='#']"))pdToggle(pdOpen);
 const sl=e.target.closest("[data-sleep]");if(!sl)return;const v=sl.dataset.sleep;
 if(v==="0"){sleepAt=0;sleepEnd=false;toast("Timer annullato")}
 else if(v==="end"){const s=slot();const n=new Date();let em=(s&&!s.gap&&s.p)?s.p[5]+Math.round(s.p[6]/60):0;const m2=n.getHours()*60+n.getMinutes();if(em<m2)em+=1440;sleepAt=Date.now()+Math.max(1,em-m2)*60000;sleepEnd=true;toast("La TV si spegne alla fine del programma")}
 else{sleepAt=Date.now()+(+v)*60000;sleepEnd=false;toast("La TV si spegne tra "+(+v>=60?(+v/60).toString().replace(".5"," e mezza")+(v==="60"?" ora":" ore"):v+" minuti"))}
 sleepWarn=false;sleepBtn();pdRender()});
function sleepBtn(){const b=document.getElementById("dksleep");const l=sleepLeft();b.querySelector("span").textContent=sleepAt?l+" min":"Timer";b.classList.toggle("act",!!sleepAt);b.setAttribute("aria-label",sleepAt?"Timer di spegnimento: "+l+" minuti":"Timer di spegnimento")}
setInterval(()=>{if(!sleepAt)return;const d=sleepAt-Date.now();sleepBtn();
 if(d<=60000&&!sleepWarn){sleepWarn=true;toast("La TV si spegne tra 1 minuto")}
 if(d<=0){sleepAt=0;sleepEnd=false;sleepBtn();try{if(player&&player.pauseVideo)player.pauseVideo()}catch(e){}poster();toast("Buonanotte! La TV si è spenta");if(pdOpen==="sleep")pdRender()}},5000);
setInterval(deckSync,4000);document.addEventListener("fullscreenchange",()=>setTimeout(deckSync,50));
/* Navigazione con telecomando e frecce (Smart TV): ci si muove tra i comandi della barra e del pannello */
const navEls=()=>[...pdeck.querySelectorAll("button"),...(pdp.hidden?[]:pdp.querySelectorAll("button,a,summary")),...document.querySelectorAll("#onair button,#onair a,#oaOth a,#oaOth button,#phome button,#phome a,#profilo button,.tabbar.tb5 button,#chl button,#chl a,#ondemand.odx2 button,#ondemand.odx2 a")].filter(x=>x.offsetParent!==null&&!x.disabled);
const BACK=new Set([8,461,10009,27]);
/* Telecomando: 1–5 cambiano canale (anche dalle altre pagine), 0 torna all'ultimo canale */
function numKey(d){if(d==="0"){const l=lastchGet();if(l)numKey(String(CHNUM[l]));else toast("Nessun canale precedente");return}
 const to=CHORD.find(c=>String(CHNUM[c])===d);if(!to)return;if(to===CH)toast(d+" · "+CHS[to].name+": ci sei già");else zap(to);if(curPage!=="top")location.hash="#top"}
/* Ricerca dal telecomando (tasto Cerca, tasto blu o «/»): apre la ricerca col campo pronto per il microfono del telecomando */
function openSearch(){const go=()=>{const q=document.getElementById("odq");if(!q)return;q.scrollIntoView({block:"center"});q.focus()};if(curPage!=="ondemand"){location.hash="#ondemand";setTimeout(go,250)}else go()}
document.addEventListener("keydown",e=>{if(e.target.closest("input,textarea,select")||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key,kc=e.keyCode;
 const dg=/^[0-9]$/.test(k)?k:kc>=48&&kc<=57?String(kc-48):kc>=96&&kc<=105?String(kc-96):"";const inBar=pdeck.contains(document.activeElement)||pdp.contains(document.activeElement)||!!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest("#onair,#oaOth,#phome,#profilo,.tabbar.tb5,#chl,#ondemand"));
 if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(k)){
  if(inBar){const L=navEls();const i=L.indexOf(document.activeElement);if(i<0)return;e.preventDefault();
   const a=document.activeElement.getBoundingClientRect();const cx=a.left+a.width/2,cy=a.top+a.height/2;
   const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k];let best=null,bd=1e9;
   L.forEach(el=>{if(el===document.activeElement)return;const r=el.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;const dx=x-cx,dy=y-cy;
    if(dir[0]&&Math.sign(dx)!==dir[0])return;if(dir[1]&&Math.sign(dy)!==dir[1])return;if(dir[0]&&Math.abs(dx)<4)return;if(dir[1]&&Math.abs(dy)<4)return;
    const d=dir[0]?Math.abs(dx)+Math.abs(dy)*3:Math.abs(dy)+Math.abs(dx)*.5;if(d<bd){bd=d;best=el}});
   if(best)best.focus();else if(k==="ArrowRight"||k==="ArrowDown"){const n=L[Math.min(L.length-1,i+1)];if(n)n.focus()}else{const p=L[Math.max(0,i-1)];if(p)p.focus()}return}
  if((document.activeElement===document.body||!document.activeElement)&&curPage==="home"&&k.startsWith("Arrow")){e.preventDefault();const f=document.querySelector("#phHero .phc.on .phgo")||document.querySelector("#phome .phgo");if(f)f.focus();return}
  if((document.activeElement===document.body||!document.activeElement)&&curPage==="top"&&(k==="ArrowDown"||k==="ArrowUp")&&scrollY<innerHeight*.6){e.preventDefault();const f=pdeck.querySelector("button");if(f){f.focus();box.scrollIntoView({block:"center",behavior:"smooth"})}return}}
 if(BACK.has(kc)&&kc!==8&&pdOpen){e.preventDefault();const kk=pdOpen;pdToggle(pdOpen);const b=pdeck.querySelector(`[data-dk="${kk}"]`);if(b&&b.offsetParent)b.focus();return}
 if((kc===461||kc===10009)&&!pdOpen)return;
 if(k==="i"||k==="I"){e.preventDefault();if(pdOpen!=="info")pdToggle("info");pdp.scrollIntoView({block:"nearest",behavior:"smooth"})}
 else if(dg){e.preventDefault();numKey(dg)}
 else if(k==="BrowserSearch"||k==="Search"||kc===170||kc===406||k==="/"){e.preventDefault();openSearch()}
 else if(k==="PageUp"||k==="ChannelUp"||kc===427){if(tvFocus()||curPage==="top"&&scrollY<innerHeight){e.preventDefault();zapStep(1)}}
 else if(k==="PageDown"||k==="ChannelDown"||kc===428){if(tvFocus()||curPage==="top"&&scrollY<innerHeight){e.preventDefault();zapStep(-1)}}
 else if((k==="+"||k==="AudioVolumeUp"||kc===447)&&(tvFocus()||curPage==="top")){e.preventDefault();volStep(10)}
 else if((k==="-"||k==="AudioVolumeDown"||kc===448)&&(tvFocus()||curPage==="top")){e.preventDefault();volStep(-10)}});
try{if(new URLSearchParams(location.search).get("play")==="1"){history.replaceState(null,"",location.pathname+location.search.replace(/[?&]play=1/,"").replace(/^&/,"?")+location.hash);const go=()=>{try{if(!playing)start()}catch(e){}};setTimeout(go,900)}}catch(e){}
