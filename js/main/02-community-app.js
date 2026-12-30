// ================= COMMUNITY =================
// Modulo Google collegato al foglio privato di moderazione. Compila dopo aver creato il modulo.
const COMM={form:"1FAIpQLSdL2DHFy2LG6uYP3OyB0sikvjDTKkCD3r0BhAYvW7VbPhlVlw",nome:"entry.1131369318",tipo:"entry.1347346503",msg:"entry.467104709",ok:"entry.324299587"};
const COMM_TIPO={"Saluto in diretta":"saluto","Proposta per JH TV":"proposta","Commento a un programma":"commento","Risposta alla domanda":"commento","Dedica":"dedica"};
const COMM_OK="Accetto il regolamento della community e confermo di non inserire dati personali";
const COMM_CSV="https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet=Community&headers=1";
let CPOSTS=[],SPOSTS=[],cShow=6;/* SPOSTS: gli ultimi post di JH Social (js/jhtv-live-list.js). Restano separati: sotto la diretta passa solo ciò che la redazione ha approvato */
addEventListener("jh-soc",e=>{SPOSTS=e.detail;renderWall();cAns()});
const BAD=/\b(cazz\w*|stronz\w*|vaffanc\w*|merd\w*|puttan\w*|troi\w*|coglion\w*|minchi\w*|bastard\w*|froci\w*|negr\w*|fottut\w*|porc[oa] ?d\w*)\b/i;
const LINKY=/(https?:\/\/|www\.|\.(com|it|net|org|ly|me)\b|@\w+\.\w+)/i,PHONE=/(\+?\d[\s.-]?){8,}/;
function cDate(t){const m=String(t).match(/Date\((\d+),(\d+),(\d+)(?:,(\d+),(\d+))?/);if(m){const d=new Date(+m[1],+m[2],+m[3],+(m[4]||0),+(m[5]||0));return d}
 const n=String(t).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);if(n)return new Date(+n[3],+n[2]-1,+n[1],+(n[4]||0),+(n[5]||0));return null}
function cWhen(d){if(!d)return"";const diff=(Date.now()-d)/6e4;if(diff<60)return Math.max(1,Math.round(diff))+" min fa";if(diff<1440)return Math.round(diff/60)+" h fa";return d.getDate()+" "+MM[d.getMonth()]}
let cFilt="";const CTY={"Dedica":["💝","ded"],"Saluto in diretta":["👋","sal"],"Proposta per JH TV":["💡","pro"],"Commento a un programma":["💬","com"],"Risposta alla domanda":["❓","ris"]};
function avCol(n){let h=0;for(const c of String(n))h=(h*31+c.charCodeAt(0))%360;return`hsl(${h} 65% 42%)`}
function renderWall(){const w=document.getElementById("cwall"),f=cFilt;const A=SPOSTS.length?CPOSTS.concat(SPOSTS).sort((a,b)=>(!!b.pin-!!a.pin)||((b.d||0)-(a.d||0))):CPOSTS,L=A.filter(p=>!/^qz_\d{8}$/.test(p.vid||"")&&(!f||(f==="rep"?!!p.rep:p.tipo===f)));
 const has=k=>A.some(p=>k==="rep"?p.rep:p.tipo===k);const B=[...document.querySelectorAll("#cchips [data-cf]")];B.forEach(b=>{b.hidden=!!b.dataset.cf&&!has(b.dataset.cf)});document.getElementById("cchips").hidden=B.filter(b=>!b.hidden).length<3;
 w.innerHTML=L.length?L.slice(0,cShow).map(p=>{if(p.soc)return`<article class="post soc"><header><span class="av" aria-hidden="true" style="background:${avCol(p.nome)}">${esc((p.nome[0]||"?").toUpperCase())}</span><div class="who"><b>${esc(p.nome)}</b><small>${esc(cWhen(p.d))}</small></div><span class="tp">JH Social</span></header><p>${esc(p.msg)}</p><a class="csoc" href="./social.html#p/${esc(p.soc)}">${p.nc?p.nc+(p.nc===1?" commento":" commenti"):"Rispondi"}</a></article>`;const ty=CTY[p.tipo]||["✉","com"];return`<article class="post ${ty[1]}${p.rep?" hasrep":""}${p.pin?" pin":""}">${p.pin?'<span class="pinl">⭐ In evidenza</span>':""}<header><span class="av" aria-hidden="true" style="background:${avCol(p.nome)}">${esc((p.nome[0]||"?").toUpperCase())}</span><div class="who"><b>${esc(p.nome)}</b><small>${esc(cWhen(p.d))}</small></div><span class="tp">${esc(p.tipo.replace(" per JH TV","").replace(" a un programma",""))}</span></header>${p.per?`<div class="dedto">💝 per <b>${esc(p.per)}</b>${p.prog?` · durante «${esc(p.prog.replace(/\s\d{1,2}:\d{2}.*$/,""))}»`:""}</div>`:p.vid&&p.prog?`<a class="dedto" href="#guarda/${esc(p.vid)}">su «${esc(p.prog)}» ›</a>`:p.q?`<div class="dedto">${esc(p.q)}</div>`:""}<p>${esc(p.msg)}</p>${p.rep?`<div class="rep"><img src="logo-bug.png" alt=""><div><strong>Risposta di JH TV</strong>${esc(p.rep)}</div></div>`:""}</article>`}).join("")+(L.length<3?'<button type="button" class="cinv" data-cinv="1"><b>Il prossimo può essere il tuo</b><span>Scrivi un messaggio</span></button>':"")
  :`<div class="empty glass">${A.length?"Nessun messaggio di questo tipo, per ora.":"Ancora nessun messaggio pubblicato. Scrivi tu il primo!"}</div>`;
 document.getElementById("cmore").hidden=L.length<=cShow}
async function loadComm(){try{const r=await fetch(COMM_CSV+"&t="+Date.now());if(!r.ok)throw 0;const t=await r.text();if(/^\s*</.test(t))throw 0;
 CPOSTS=jhByName(parseCSV(t),JH_COLS.community,"Community").slice(1).map(x=>{const p={d:cDate(x[0]),nome:String(x[1]||"").trim(),tipo:String(x[2]||"").trim()||"Messaggio",msg:String(x[3]||"").trim(),rep:String(x[4]||"").trim(),pin:/^s[iì]/i.test(String(x[5]||"").trim())};
   const m=p.msg.match(/^\[Dedica per (.+?) · (.+?)\]\s*/);if(m){p.tipo="Dedica";p.per=m[1];p.prog=m[2];p.msg=p.msg.slice(m[0].length)}
   const qq=p.msg.match(/^\[Risposta a «(.+?)»\]\s*/);if(qq){p.tipo="Risposta alla domanda";p.q=qq[1];p.msg=p.msg.slice(qq[0].length)}
   const vv=p.msg.match(/^\[Video ([\w-]{11})(?: · risposta a (.+?))?\]\s*/);if(vv){p.vid=vv[1];p.par=vv[2]||"";p.msg=p.msg.slice(vv[0].length);p.tipo="Commento a un programma";const vi=(LIB||[]).find(x=>x.vid===p.vid);if(vi)p.prog=String(vi.title).replace(/^🎄\s*/,"");else if(/^qz_\d{8}$/.test(p.vid))p.prog="LA SFIDA"}return p})
  .filter(p=>p.nome&&p.msg&&!/^#/.test(p.nome)).sort((a,b)=>(b.pin-a.pin)||((b.d||0)-(a.d||0)));renderWall();cAns();commExtras();try{if(WP.vid)wpComments()}catch(e){}}
 catch(e){if(!CPOSTS.length)document.getElementById("cwall").innerHTML='<div class="empty glass">I messaggi non si caricano in questo momento. Riprova tra poco.</div>'}}
document.getElementById("cchips").addEventListener("click",e=>{const b=e.target.closest("[data-cf]");if(!b)return;cFilt=b.dataset.cf;cShow=6;document.querySelectorAll("#cchips [data-cf]").forEach(x=>x.setAttribute("aria-pressed",x===b));renderWall()});
function commExtras(){try{commMine();commFans()}catch(e){}try{cAir()}catch(e){}const wk=Date.now()-7*864e5;const sal=CPOSTS.filter(p=>p.tipo==="Saluto in diretta"&&p.d&&p.d>=wk);
 const tk=document.getElementById("cticker"),tt=document.getElementById("ctt");const S=(sal.length?sal:CPOSTS.filter(p=>p.tipo==="Saluto in diretta")).slice(0,12);
 let ded=[];try{const s=slot();const cur=s&&!s.gap?String(s.p[1]).toLowerCase():"";ded=cur?CPOSTS.filter(p=>p.tipo==="Dedica"&&p.prog&&cur.includes(p.prog.replace(/\s\d{1,2}:\d{2}.*$/,"").toLowerCase().slice(0,40))).slice(0,6):[]}catch(e){}
 if(!S.length&&!ded.length){tk.hidden=true;return}tk.hidden=false;document.querySelector("#cticker .ctl").textContent=ded.length?"💝 Dediche in onda":"👋 Saluti in diretta";
 const h=ded.map(p=>`<span>💝 <b>${esc(p.nome)}</b> per <b>${esc(p.per)}</b>: ${esc(p.msg.length>100?p.msg.slice(0,97)+"…":p.msg)}</span>`).concat(S.map(p=>`<span><b>${esc(p.nome)}</b> ${esc(p.msg.length>110?p.msg.slice(0,107)+"…":p.msg)}</span>`)).join('<i>•</i>');
 tt.innerHTML=h+'<i>•</i>'+h;tt.style.animationDuration=Math.max(20,S.reduce((a,p)=>a+p.msg.length+p.nome.length,0)/7)+"s"}
function setCtipo(v){const r=document.querySelector('input[name=ctipo][value="'+v+'"]');if(r){r.checked=true;r.dispatchEvent(new Event("change",{bubbles:true}))}}
document.getElementById("ctbtn").addEventListener("click",()=>setCtipo("Saluto in diretta"));
const cTipo=()=>document.querySelector('input[name=ctipo]:checked').value;
const CHELP={"Dedica":"Passa sotto la diretta mentre va in onda il programma che scegli.","Proposta per JH TV":"Un programma, una rubrica o un miglioramento del canale.","Risposta alla domanda":"Le risposte migliori vanno in evidenza."};
const CSTART={"Saluto in diretta":["Un saluto da ","Vi guardo da ","Buone feste da "],"Dedica":["Buon compleanno! ","Ti penso, ","Grazie di tutto, "],"Commento a un programma":["Mi è piaciuto perché ","Mi ha fatto pensare a "],"Proposta per JH TV":["Mi piacerebbe vedere ","Un'idea per un programma: "],"Risposta alla domanda":[]};
function cSync(){const v=cTipo();document.getElementById("chelp").textContent=v==="Risposta alla domanda"?"«"+cQ+"» "+CHELP[v]:CHELP[v]||"";
 document.getElementById("cded").hidden=v!=="Dedica";if(v==="Dedica")dedOptions();
 document.getElementById("ccom").hidden=v!=="Commento a un programma";if(v==="Commento a un programma")comOptions();
 document.getElementById("cfirma").hidden=!cmsg.value.trim();document.getElementById("cstart").innerHTML=(CSTART[v]||[]).filter(t=>!/feste/.test(t)||isXmasDay(new Date())).map(t=>`<button type="button" data-cst="${esc(t)}">${esc(t.trim())}…</button>`).join("");cStrip()}
/* anteprima: un piccolo televisore con il programma in onda e, sotto, la riga come la vedranno tutti */
function cStrip(){const v=cTipo(),m=cmsg.value.trim(),n=document.getElementById("cnome").value.trim()||"Il tuo nome",per=document.getElementById("cdper").value.trim()||"…",tv=v==="Saluto in diretta"||v==="Dedica";
 let o=null;try{o=LIB&&gOn("jhtv")}catch(e){}const im=document.getElementById("ctvi"),vid=!tv&&document.getElementById("ccprog").value||(o&&o.q[3])||"";if(vid&&im.dataset.v!==vid){im.dataset.v=vid;im.src="https://i.ytimg.com/vi/"+vid+"/hqdefault.jpg"}
 document.getElementById("ctv").classList.toggle("nota",!tv);
 document.getElementById("cprevt").innerHTML=(v==="Dedica"?`<b>${esc(n)}</b> per <b>${esc(per)}</b>: `:`<b>${esc(n)}</b> `)+esc(m?(m.length>110?m.slice(0,107)+"…":m):"Il tuo messaggio appare qui mentre scrivi");
 document.getElementById("ctvc").textContent=tv?"Anteprima: così scorre sotto la diretta dopo l'approvazione.":v==="Commento a un programma"?"Anteprima: così appare nella pagina del programma dopo l'approvazione.":v==="Risposta alla domanda"?"Anteprima: così appare tra le risposte dopo l'approvazione.":"Le proposte le legge la redazione di JH TV."}
/* programmi in onda adesso sui canali: un tocco e il commento parte già collegato al titolo */
const cOnAir=()=>CHORD.map(gOn).filter(o=>o&&!o.soon&&o.q[3]&&!/^qz_\d{8}$/.test(o.q[3])&&odFind(o.q[3]));
function comOptions(vid){const sel=document.getElementById("ccprog"),keep=vid||sel.value;const A=cOnAir().map(o=>[o.q[3],CHS[o.ch].name+" · "+oaClean(o.q[1])]);
 const seen=Object.entries(odProg()).sort((a,b)=>b[1].at-a[1].at).map(x=>odFind(x[0])).filter(it=>it&&!it.quiz).slice(0,10).map(it=>[it.vid,oaClean(it.title)]);
 const G=(l,L)=>L.length?`<optgroup label="${l}">${L.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join("")}</optgroup>`:"";
 sel.innerHTML='<option value="">Un altro programma (scrivi il titolo nel messaggio)</option>'+G("In onda ora",A)+G("Visti da te",seen);sel.value=keep;if(sel.selectedIndex<0)sel.value=""}
let cairSig="";
function cAir(){if(!LIB){setTimeout(cAir,900);return}const L=cOnAir().slice(0,4),sig=L.map(o=>o.q[3]).join();if(sig===cairSig)return;cairSig=sig;const b=document.getElementById("cair");b.hidden=!L.length;cStrip();
 b.querySelector(".cairt").innerHTML=L.map(o=>`<button type="button" data-cair="${esc(o.q[3])}"><img alt="" loading="lazy" src="https://i.ytimg.com/vi/${esc(o.q[3])}/mqdefault.jpg"><small>${esc(CHS[o.ch].name)}</small><b>${esc(oaClean(o.q[1]))}</b><span>Commenta</span></button>`).join("")}
function cWrite(tipo,vid){document.getElementById("cdone").hidden=true;document.getElementById("cform").hidden=false;setCtipo(tipo);if(vid)comOptions(vid);document.getElementById("cform").scrollIntoView({behavior:"smooth",block:"start"});setTimeout(()=>cmsg.focus({preventScroll:true}),450)}
document.getElementById("community").addEventListener("click",e=>{const t=e.target;
 const a=t.closest("[data-cair]");if(a)return cWrite("Commento a un programma",a.dataset.cair);
 if(t.closest("[data-cinv]"))return cWrite("Saluto in diretta");if(t.closest("#cqbtn"))return cWrite("Risposta alla domanda");if(t.closest("#cagain"))return cWrite("Saluto in diretta");
 const st=t.closest("[data-cst]");if(st){const v=cmsg.value;cmsg.value=!v.trim()||Object.values(CSTART).flat().some(x=>x.trim()===v.trim())?st.dataset.cst:st.dataset.cst+v;cmsg.dispatchEvent(new Event("input"));cmsg.focus();cmsg.setSelectionRange(st.dataset.cst.length,st.dataset.cst.length)}});
document.querySelector(".ctypes").addEventListener("change",cSync);
["cnome","cdper"].forEach(k=>document.getElementById(k).addEventListener("input",cStrip));
/* se nella Regia la domanda è vuota, ne gira una diversa ogni settimana */
const CQS=["Qual è il film che hai visto più volte?","Quale programma vorresti vedere su JH TV?","Qual è il posto di Palermo che consiglieresti a chi non ci è mai stato?","Quale film ti ha fatto ridere di più?","Quale serie rivedresti dall'inizio?","Qual è la colonna sonora che non dimentichi?","Quale personaggio di un film inviteresti a cena?","Cosa guardi quando vuoi rilassarti?"];
let cQ="";
function setQuestion(q){const box=document.getElementById("cq");q=cQ=String(q||"").trim()||(isXmasDay(new Date())?"Qual è il film di Natale che rivedi ogni anno?":CQS[Math.floor(Date.now()/6048e5)%CQS.length]);box.hidden=!q;document.getElementById("cqopt").hidden=!q;if(q)document.getElementById("cqt").textContent=q;cAns()}
/* le risposte alla domanda: messaggi approvati e post di JH Social con #domandajhtv degli ultimi 10 giorni */
function cAns(){const R=CPOSTS.filter(p=>p.q===cQ).concat(SPOSTS.filter(p=>p.tags.includes("domandajhtv")&&Date.now()-p.d<864e6)).sort((a,b)=>(b.d||0)-(a.d||0)).slice(0,3);
 document.getElementById("cqa").innerHTML=R.map(p=>`<li><p>${esc(p.msg.replace(/\s*#domandajhtv\b/gi,"").slice(0,160))}</p><small>${esc(p.nome)}</small></li>`).join("");document.getElementById("cqsoc").href="./social.html?testo="+encodeURIComponent(cQ+"\n\n #domandajhtv")}
function parsePrefill(url,keys){try{const u=new URL(url);const m=u.pathname.match(/\/forms\/d\/e\/([^/]+)/);if(!m)return null;const out={form:m[1]};u.searchParams.forEach((v,k)=>{if(!/^entry\.\d+$/.test(k))return;const V=v.trim().toUpperCase();for(const [field,words] of Object.entries(keys))if(words.some(w=>V===w||V.startsWith(w)))out[field]=k});return out}catch(e){return null}}
function enableComm(){if(!COMM.form)return;const b=document.getElementById("csend");b.disabled=false;b.textContent="Invia alla redazione";try{wpFormState()}catch(e){}}
function enableCand(){if(!CAND.form)return;[["jsend","Invia la candidatura"],["psend","Proponi il programma"],["asend","Richiedi informazioni"]].forEach(([id,t])=>{const b=document.getElementById(id);if(b&&b.disabled){b.disabled=false;b.textContent=t}})}
document.getElementById("cmore").addEventListener("click",()=>{cShow+=6;renderWall()});
const cmsg=document.getElementById("cmsg");cmsg.addEventListener("input",()=>{document.getElementById("ccnt").textContent=cmsg.value.length+"/500";if(cmsg.value.trim())document.getElementById("cfirma").hidden=false;cStrip();try{localStorage.setItem("jh_comm_draft",cmsg.value)}catch(e){}});
/* bozza: il messaggio non scritto si ritrova al ritorno sulla pagina */
try{const dr=localStorage.getItem("jh_comm_draft");if(dr){cmsg.value=dr;document.getElementById("ccnt").textContent=dr.length+"/500"}}catch(e){}
function cNote(txt,ok,id){document.querySelectorAll("#cform [aria-invalid]").forEach(x=>x.removeAttribute("aria-invalid"));const f=id&&document.getElementById(id);if(f){f.setAttribute("aria-invalid","true");f.focus()}
 const n=document.getElementById("cnote");n.textContent=txt;n.className="cnote on "+(ok?"ok":"err")}
if(!COMM.form){const b=document.getElementById("csend");b.disabled=true;b.textContent="Invio messaggi in arrivo a breve";}
document.getElementById("cform").addEventListener("submit",async e=>{e.preventDefault();
 const nome=document.getElementById("cnome").value.trim(),tipo=document.querySelector('input[name=ctipo]:checked').value,ok=document.getElementById("cok").checked;let msg=cmsg.value.trim();const rawMsg=msg;
 if(tipo==="Dedica"){const per=document.getElementById("cdper").value.trim(),pr=document.getElementById("cdprog").value;if(per.length<2)return cNote("Scrivi per chi è la dedica.",false,"cdper");if(!pr)return cNote("Scegli il programma della dedica.",false,"cdprog");if(BAD.test(per)||LINKY.test(per))return cNote("Controlla il nome della dedica.",false,"cdper");msg="[Dedica per "+per+" · "+pr+"] "+msg}
 const cv=document.getElementById("ccprog").value;if(/^qz_\d{8}$/.test(cv)||/^\[Video qz_\d{8}(?:\s|\])/i.test(rawMsg))return cNote("Partecipa alla sfida solo dal riquadro dedicato in Diretta o dalla puntata in On Demand.",false,"cmsg");if(tipo==="Commento a un programma"&&cv)msg="[Video "+cv+"] "+msg;if(tipo==="Risposta alla domanda")msg="[Risposta a «"+cQ+"»] "+msg;
 if(document.getElementById("chp").value)return;if(rawMsg)document.getElementById("cfirma").hidden=false;
 if(!COMM.form){cNote("L'invio dei messaggi apre a breve. Torna a trovarci!");return}
 if(rawMsg.length<5)return cNote(rawMsg?"Il messaggio è troppo corto.":"Scrivi il messaggio, poi lo firmi.",false,"cmsg");
 if(nome.length<2)return cNote("Scrivi un nome o un nickname (almeno 2 lettere).",false,"cnome");
 if(!ok)return cNote("Per inviare, accetta il regolamento.",false,"cok");
 if(BAD.test(nome+" "+msg))return cNote("Il messaggio contiene parole non ammesse dal regolamento. Riscrivilo, per favore.",false,"cmsg");
 if(LINKY.test(rawMsg)||LINKY.test(nome))return cNote("Niente link o indirizzi email, per favore: la redazione non può pubblicarli.",false,"cmsg");
 if(PHONE.test(rawMsg))return cNote("Sembra che ci sia un numero di telefono: toglilo per proteggere la tua privacy.",false,"cmsg");
 let last=0;try{last=+localStorage.getItem("jh_comm_last")||0}catch(err){}
 if(Date.now()-last<120000)return cNote("Hai appena inviato un messaggio: aspetta un paio di minuti prima del prossimo.");
 const btn=document.getElementById("csend");btn.disabled=true;btn.textContent="Invio in corso…";
 const fd=new URLSearchParams();fd.append(COMM.nome,nome);fd.append(COMM.tipo,COMM_TIPO[tipo]||"commento");fd.append(COMM.msg,msg);if(COMM.ok)fd.append(COMM.ok,COMM_OK);
 try{await fetch("https://docs.google.com/forms/d/e/"+COMM.form+"/formResponse",{method:"POST",mode:"no-cors",body:fd});
  try{localStorage.removeItem("jh_comm_draft");localStorage.setItem("jh_comm_last",Date.now());localStorage.setItem("jh_comm_nick",nome);const my=JSON.parse(localStorage.getItem("jh_comm_my")||"[]");my.unshift({nome,tipo,msg:rawMsg,at:Date.now()});localStorage.setItem("jh_comm_my",JSON.stringify(my.slice(0,10)))}catch(err){}
  e.target.reset();document.getElementById("cnome").value=nome;commMine();document.getElementById("ccnt").textContent="0/500";
  document.getElementById("cnote").className="cnote";cSync();e.target.hidden=true;const D=document.getElementById("cdone");document.getElementById("cdsoc").href="./social.html?testo="+encodeURIComponent(rawMsg+(tipo==="Risposta alla domanda"?" #domandajhtv":""));D.hidden=false;D.focus({preventScroll:true});D.scrollIntoView({behavior:"smooth",block:"center"})}
 catch(err){cNote("Invio non riuscito: controlla la connessione e riprova.")}
 btn.disabled=false;btn.textContent="Invia alla redazione"});

/* Community: dediche, i miei messaggi, i più attivi */
function dedOptions(){const sel=document.getElementById("cdprog");if(!sel)return;const keep=sel.value;const now=new Date(),nm=now.getHours()*60+now.getMinutes();const out=[];
 try{(PAL||[]).forEach(p=>{if(p[3]&&p[5]+((p[6]||0)/60)>nm&&!/^Replica/.test(p[1]))out.push(["Oggi",p])});const t=new Date();t.setDate(t.getDate()+1);t.setHours(12,0,0,0);buildToday(t).forEach(p=>{if(p[3]&&p[5]>=0&&!/^Replica/.test(p[1]))out.push(["Domani",p])})}catch(e){}
 sel.innerHTML='<option value="">Scegli un programma…</option>'+out.slice(0,40).map(([d,p])=>{const v=String(p[1]).replace(/^🎄\s*/,"")+" "+p[0]+" "+d.toLowerCase();return`<option value="${esc(v)}">${esc(d+" "+p[0]+" · "+String(p[1]).replace(/^🎄\s*/,""))}</option>`}).join("");if(keep)sel.value=keep}
const cnorm=t=>String(t||"").toLowerCase().replace(/\s+/g," ").trim().slice(0,60);
/* la prima volta che un messaggio risulta pubblicato lo diciamo a chi l'ha scritto, in qualunque pagina sia */
function commPub(m){return CPOSTS.some(p=>cnorm(p.nome)===cnorm(m.nome)&&cnorm(p.msg).slice(0,40)===cnorm(m.msg).slice(0,40))}
function commMine(){let my=[];try{my=JSON.parse(localStorage.getItem("jh_comm_my")||"[]")}catch(e){}const box=document.getElementById("cmine");if(!my.length){box.hidden=true;return}box.hidden=false;
 const nuovi=my.filter(m=>!m.visto&&commPub(m));if(nuovi.length){nuovi.forEach(m=>{m.visto=1});try{localStorage.setItem("jh_comm_my",JSON.stringify(my))}catch(e){}toast("Il tuo messaggio è stato pubblicato su JH TV")}
 document.getElementById("cminel").innerHTML=my.slice(0,5).map(m=>{const pub=commPub(m);const old=Date.now()-m.at>14*864e5;
  return`<li><span class="pill ${pub?"ok":old?"mute":"warn"}">${pub?"✓ Pubblicato":old?"Non pubblicato":"In attesa di approvazione"}</span><b>${esc(m.msg.slice(0,70))}${m.msg.length>70?"…":""}</b></li>`}).join("")}
function commFans(){const since=Date.now()-30*864e5;const c={};CPOSTS.forEach(p=>{if(p.d&&p.d>=since){const k=p.nome.trim();c[k]=(c[k]||0)+1}});const L=Object.entries(c).filter(x=>x[1]>=1).sort((a,b)=>b[1]-a[1]).slice(0,5);
 const box=document.getElementById("cfans");box.hidden=L.length<3;document.getElementById("cfansl").innerHTML=L.map(([n,k],i)=>`<li><span class="av" style="background:${avCol(n)}">${esc((n[0]||"?").toUpperCase())}</span><b>${esc(n)}</b><small>${k} ${k===1?"messaggio":"messaggi"}</small>${i===0?" 🥇":i===1?" 🥈":i===2?" 🥉":""}</li>`).join("")}
try{const nk=localStorage.getItem("jh_comm_nick");if(nk)document.getElementById("cnome").value=nk}catch(e){}
setInterval(()=>{try{commExtras()}catch(e){}},60000);
setTimeout(()=>{setQuestion(cQ);cSync()},0);loadComm();setInterval(loadComm,120000);


// --- Annunci del prossimo programma (sopra il video, come in TV) ---
let annKey="",annT=null;
function annShow(s,head,ms,item,at){
 if(tv.classList.contains("yt")){const sm=tv.querySelector(".ptxt small");if(!sm)return;const nx=item||s.next;if(!sm.dataset.orig)sm.dataset.orig=sm.textContent;
  sm.innerHTML='<span style="color:#ff6600;font-weight:800">'+esc(head)+' · '+esc(at||s.nextAt)+'</span> '+esc(nx[1]);clearTimeout(annT);
  if(ms)annT=setTimeout(()=>{if(sm.dataset.orig){sm.textContent=sm.dataset.orig;delete sm.dataset.orig}},ms);return}const tvx=document.getElementById("tv");tvx.querySelectorAll(".ann").forEach(e=>e.remove());clearTimeout(annT);
 const nx=item||s.next;tvx.insertAdjacentHTML("beforeend",`<div class="ann" role="status" aria-live="polite"><span class="at">${esc(at||s.nextAt)}</span><div><small>${esc(head)}</small><b>${esc(nx[1])}</b>${nx[2]?`<i>${esc(nx[2])}</i>`:""}</div></div>`);
 if(ms)annT=setTimeout(()=>{const a=tvx.querySelector(".ann");if(a){a.classList.add("out");setTimeout(()=>a.remove(),460)}},ms)}
setInterval(()=>{if(mode!=="prog"||!playing)return;const s=slot();if(s.gap||s.rem==null||s.key!==curKey)return;const m=s.rem;
 const tag=m<=1?"1":m<=2?"2":m<=5?"5":m<=10?"10":"";
 if(!tag){const tp=primeTonight();if(tp&&s.p!==tp&&!isPrime(s.p)&&s.pct>=45&&s.pct<60&&annKey!==s.key+"|mid"&&m>12){annKey=s.key+"|mid";annShow(s,"Stasera su JH TV",12000,[0,tp[1],String(tp[2]||"")],tp[0]);return}
  if(annKey.startsWith(s.key+"|"))return;if(s.off>=20&&s.off<60&&m>12){annKey=s.key+"|start";annShow(s,"Più tardi su JH TV",9000)}return}
 const k=s.key+"|"+tag;if(annKey===k){if(tag==="1"){const a=document.querySelector("#tv .ann small");if(a)a.textContent="Tra "+Math.max(0,Math.round(m*60))+" secondi"}return}
 annKey=k;
 if(tag==="1")annShow(s,"Tra "+Math.round(m*60)+" secondi",0);
 else annShow(s,tag==="2"?"Tra poco":"A seguire",14000)},1000);

// ================= APP (PWA) =================
if("serviceWorker" in navigator){addEventListener("load",()=>{navigator.serviceWorker.register("sw.js").catch(()=>{})})}
const instB=document.getElementById("inst"),instP=document.getElementById("instpanel");let deferredInst=null;
const isStandalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInst=e;if(!isStandalone())instB.hidden=false});
addEventListener("appinstalled",()=>{instB.hidden=true;deferredInst=null;try{toast("JH TV è stata installata!")}catch(err){}});
const isAnd=/android/i.test(navigator.userAgent);if((isIOS||isAnd)&&!isStandalone())instB.hidden=false;
/* browser interni delle app social: da lì non si installa e Google non fa accedere (stesso elenco in js/jhtv-fb.js, inApp) */
const inAppN=(navigator.userAgent.match(/Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview|Snapchat|LinkedInApp/)||[""])[0].replace(/^FB.*/,"Facebook").replace(/musical_ly|BytedanceWebview/,"TikTok").replace("LinkedInApp","LinkedIn");
const INS={ios:["Tocca <b>Condividi</b>, il quadrato con la freccia in su. Se non lo vedi, tocca prima i tre puntini.","Scorri e scegli <b>Aggiungi alla schermata Home</b>.","Tocca <b>Aggiungi</b>. L’icona di JH TV è tra le tue app."],
 android:["Tocca il menu del browser, i tre puntini in alto a destra.","Scegli <b>Installa app</b> oppure <b>Aggiungi a schermata Home</b>.","Conferma con <b>Installa</b>. L’icona di JH TV è tra le tue app."],
 pc:["Apri <b>jhtv.eu</b> con Chrome o Edge.","Clicca l’icona di installazione a destra nella barra degli indirizzi.","Su Mac con Safari scegli <b>File</b>, poi <b>Aggiungi al Dock</b>."],
 tv:["Apri il browser della TV e vai su <b>jhtv.eu</b>.","Usa le frecce e il tasto OK del telecomando.","Salva la pagina nei preferiti o nella schermata iniziale della TV."]};
function instTab(k){document.querySelectorAll("[data-ins]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.ins===k));document.getElementById("inststeps").innerHTML=INS[k].map(x=>"<li><span>"+x+"</span></li>").join("");document.getElementById("instgo").hidden=!deferredInst||k!==(isAnd?"android":"pc")}
function instShow(){const a=document.getElementById("instapp"),c=document.getElementById("instchrome");a.hidden=!inAppN;if(inAppN)a.innerHTML="Hai aperto JH TV dentro <b>"+inAppN+"</b>, e da qui non si può installare. "+(isAnd?"Aprila in Chrome.":"Tocca i tre puntini e scegli <b>Apri nel browser</b>, oppure copia il link e incollalo in Safari.");
 c.hidden=!(inAppN&&isAnd);c.href="intent://"+location.host+"/#installa"+"#Intent;scheme=https;package=com.android.chrome;end";
 instTab(isIOS?"ios":isAnd?"android":document.documentElement.classList.contains("tvmode")?"tv":"pc");if(!instP.open)try{instP.showModal()}catch(e){instP.setAttribute("open","")}}
async function instPrompt(){const d=deferredInst;deferredInst=null;d.prompt();const c=await d.userChoice.catch(()=>null);if(c&&c.outcome==="accepted"){instB.hidden=true;if(instP.open)instP.close()}else if(instP.open)document.getElementById("instgo").hidden=true}
instB.addEventListener("click",()=>{if(deferredInst)instPrompt();else instShow()});
document.getElementById("instgo").addEventListener("click",instPrompt);
document.getElementById("instcopy").addEventListener("click",async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText("https://jhtv.eu/#installa");b.textContent="Link copiato"}catch(x){b.textContent="Il link è jhtv.eu"}});
instP.addEventListener("click",e=>{const b=e.target.closest("[data-ins]");if(b)instTab(b.dataset.ins);else if(e.target===instP||e.target.closest("#instclose"))instP.close()});
/* jhtv.eu/#installa: link da condividere, apre subito le istruzioni */
function instHash(){if(location.hash==="#installa"){history.replaceState(null,"","#home");instShow()}}setTimeout(instHash,0);addEventListener("hashchange",instHash);
/* benvenuto della prima visita */
document.getElementById("phwelx").addEventListener("click",()=>document.documentElement.classList.remove("nuovo"));
document.querySelector(".phweld").addEventListener("click",()=>setTimeout(()=>document.documentElement.classList.remove("nuovo"),400));
/* Proposta di installazione sul telefono: solo a chi torna (secondo giorno) o ha già guardato qualcosa; «Non ora» vale 30 giorni */
function instAsk(){try{if(isStandalone()||instP.open||document.querySelector(".instask")||!matchMedia("(max-width:760px)").matches||!(deferredInst||isIOS||inAppN))return;
 if(!["home","ondemand","profilo"].includes(curPage)||document.getElementById("odm").classList.contains("on"))return;
 if(Date.now()-(+localStorage.getItem("jh_inst_no")||0)<30*864e5)return;const g=new Date().toDateString(),D=JSON.parse(localStorage.getItem("jh_days")||"[]");if(!D.includes(g)){D.push(g);localStorage.setItem("jh_days",JSON.stringify(D.slice(-5)))}
 if(D.length<2&&!Object.keys(odProg()).length)return;
 const b=document.createElement("div");b.className="instask";b.setAttribute("role","region");b.setAttribute("aria-label","Installa JH TV");b.innerHTML='<img src="icon.png" alt="" width="48" height="48"><p><b>Tieni JH TV a portata di mano</b><span>Un\'icona sulla schermata Home: apri e guardi, a tutto schermo.</span></p><div><button type="button" data-in="1">Installa</button><button type="button" data-in="0">Non ora</button></div>';
 document.body.appendChild(b);b.addEventListener("click",e=>{const x=e.target.closest("[data-in]");if(!x)return;localStorage.setItem("jh_inst_no",Date.now());b.remove();if(x.dataset.in==="1")instB.click()})}catch(e){}}
setTimeout(instAsk,12000);addEventListener("hashchange",()=>{const b=document.querySelector(".instask");if(b)b.remove();setTimeout(instAsk,6000)});
const offbar=document.createElement("div");offbar.className="offbar";offbar.setAttribute("role","status");offbar.textContent="Sei offline: la diretta riparte quando torna la connessione";document.body.appendChild(offbar);
const netUpd=()=>offbar.classList.toggle("on",!navigator.onLine);addEventListener("online",()=>{netUpd();if(playing&&(mode!=="intro"||tv.querySelector(".svc.int")))svcShow("ripresa",()=>{mode="prog";prog()})});addEventListener("offline",()=>{netUpd();if(playing&&!tv.classList.contains("mini"))svcShow("torniamo",null,{off:1})});netUpd();
// --- Collegamento playlist dalla Regia (scheda "Impostazioni", cella B2) ---
async function loadSettings(){try{const r=await fetch("https://docs.google.com/spreadsheets/d/"+REGIA+"/gviz/tq?tqx=out:csv&sheet=Impostazioni&headers=1&t="+Date.now());if(!r.ok)return;const t=await r.text();if(/^\s*</.test(t))return;
 const rows=parseCSV(t);let auto=false,explicitAuto=null,newList="";for(const row of rows){const k=String(row[0]||""),v=String(row[1]||"").trim();
  if(/playlist/i.test(k)&&!newList)newList=listId(v);if(/automatico/i.test(k))auto=/^s[iì]/i.test(v);if(/^palinsesto automatico\s*(?:\(|$)/i.test(k.trim()))explicitAuto=/^s[iì]/i.test(v);if(/modulo community/i.test(k)&&v){const p=parsePrefill(v,{nome:["NOME"],tipo:["TIPO"],msg:["MESSAGGIO"],ok:["ACCETTO"]});if(p&&p.nome&&p.msg){Object.assign(COMM,p);enableComm()}}
  if(/modulo candidature/i.test(k)&&v){const p=parsePrefill(v,{tipo:["TIPO"],nome:["NOME"],mail:["EMAIL","MAIL"],tel:["TELEFONO"],citta:["CITTA","CITTÀ"],area:["AREA"],link:["LINK"],msg:["MESSAGGIO"]});if(p&&p.nome){Object.assign(CAND,p);enableCand()}}
  if(/domanda della settimana/i.test(k))setQuestion(v);
  if(/^temi (magia|eroi) fino al/i.test(k))jhTemi.data(/magia/i.test(k)?"magia":"eroi",v);
  if(/^meteo/i.test(k)&&v){if(v!==WXC){WXC=v;try{localStorage.setItem("jh_wxc",v)}catch(e){}loadWeather()}}
  if(/logo animato/i.test(k)){const n=parseInt(v,10);BUGANI=/^(no|off|spent)/i.test(v)?0:(n>=0?n:10);try{localStorage.setItem("jh_buga",String(BUGANI))}catch(e){}}
  if(/logo di rete/i.test(k)){const w=!/standard|colori/i.test(v);document.documentElement.classList.toggle("bug-white",w);try{localStorage.setItem("jh_bugw",w?"1":"0")}catch(e){}}
  if(/autorizzati/i.test(k)){const oa=/^s[iì]/i.test(v);if(oa!==ONLYAUTH){ONLYAUTH=oa;LIBSIG="";AUTO_CACHE={};setTimeout(loadLib,0)}}}
 let changed=false;if(newList&&newList!==JH_LIST){JH_LIST=newList;AUTO_CACHE={};JH3=null;changed=true;try{localStorage.setItem("jh_list",newList)}catch(e){}}
 // Refresh the complete plan before switching playback, so cached selections can never point at the old playlist.
 if(auto!==AUTO){AUTO=auto;changed=true;if(AUTO&&!LIB)await loadLib()}
 // Le righe di istruzioni del foglio contengono la parola automatico e una cella vuota: non sono impostazioni.
 if(explicitAuto!==null&&explicitAuto!==AUTO_NEXT){AUTO_NEXT=explicitAuto;changed=true;if(AUTO_NEXT&&!LIB)await loadLib()}
 if(changed&&typeof refreshPal==="function")refreshPal()}catch(e){}}
try{const sv=localStorage.getItem("jh_list");if(sv)JH_LIST=sv}catch(e){}
loadSettings();setInterval(loadSettings,300000);loadLib();setInterval(loadLib,300000);
