// ================= LAVORA CON NOI =================
// I moduli (Contatti, Lavora con noi, Proponi, Pubblicità) arrivano nel pannello Admin, scheda «Contatti» (js/jhtv-contatti.js).
async function sendLead(kind,data){if(typeof window.jhSendLead!=="function")throw new Error("invio non pronto");await window.jhSendLead(kind,data)}
const LEAD_ERR="Invio non riuscito: controlla la connessione e riprova tra qualche minuto.";
/* errore di un modulo: messaggio, campo evidenziato e cursore già lì */
function modErr(f,n,t,id){f.querySelectorAll("[aria-invalid]").forEach(x=>x.removeAttribute("aria-invalid"));n.textContent=t;n.className="jnote on err";const x=id&&document.getElementById(id);if(x){x.setAttribute("aria-invalid","true");x.focus()}}
function modDone(f,d){f.querySelectorAll("[aria-invalid]").forEach(x=>x.removeAttribute("aria-invalid"));f.querySelector(".jnote").className="jnote";f.hidden=true;d.hidden=false;d.focus({preventScroll:true});d.scrollIntoView({behavior:"smooth",block:"center"})}
// ================= CONTATTI =================
const CTM={rimozione:["Togliere o correggere un video","Di che cosa si tratta? Scrivi se sei il titolare o se lo rappresenti, e se il video va tolto o corretto.","Se sei il titolare, lo togliamo entro 48 ore e ti rispondiamo via email."],problema:["Segnalare un problema","Che cosa succede, e con quale telefono, computer o televisore?","Grazie: lo controlliamo e, se serve, ti scriviamo via email."],altro:["Stampa e altre richieste","Scrivici pure.","Ti rispondiamo via email."]};
function ctSet(k){if(!CTM[k])k="altro";const $=i=>document.getElementById(i);$("ctm").value=k;$("ctll").hidden=k==="altro";$("ctmsg").placeholder=CTM[k][1];$("ctform").hidden=false;$("ctdone").hidden=true;document.querySelectorAll("[data-ctm]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.ctm===k))}
(function(){const $=i=>document.getElementById(i),f=$("ctform"),btn=$("ctsend");const note=(t,id)=>modErr(f,$("ctnote"),t,id);ctSet("rimozione");
 $("ctm").addEventListener("change",()=>ctSet($("ctm").value));$("ctagain").addEventListener("click",()=>ctSet("altro"));
 document.querySelector(".cts").addEventListener("click",e=>{const b=e.target.closest("[data-ctm]");if(!b)return;ctSet(b.dataset.ctm);f.scrollIntoView({behavior:"smooth",block:"start"})});
 f.addEventListener("submit",async e=>{e.preventDefault();if($("cthp").value)return;const k=$("ctm").value,v={tipo:"Contatti · "+CTM[k][0],nome:$("ctnome").value.trim(),mail:$("ctmail").value.trim(),link:k==="altro"?"":$("ctlink").value.trim(),msg:$("ctmsg").value.trim()};
  if(k==="rimozione"&&v.link.length<3)return note("Scrivi il titolo o incolla il link del video: ci serve per trovarlo.","ctlink");
  if(v.nome.length<2)return note("Scrivi il tuo nome o quello dell'azienda.","ctnome");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.mail))return note("Controlla l'indirizzo email: ci serve per risponderti.","ctmail");
  if(v.msg.length<10)return note("Aggiungi qualche parola in più nel messaggio.","ctmsg");
  if(!$("ctok").checked)return note("Per inviare devi accettare l'informativa sulla privacy.","ctok");
  btn.disabled=true;btn.textContent="Invio in corso…";
  try{await sendLead("contatto",v);f.reset();ctSet(k);$("ctdonet").textContent=CTM[k][2];modDone(f,$("ctdone"))}catch(err){note(LEAD_ERR)}
  btn.disabled=false;btn.textContent="Invia"});
})();
(function(){const f=document.getElementById("jform"),btn=document.getElementById("jsend"),$=id=>document.getElementById(id);
 const note=(t,id)=>modErr(f,$("jnote"),t,id);
 document.querySelector(".jrs").addEventListener("click",e=>{const b=e.target.closest("[data-jr]");if(!b)return;$("jarea").value=b.dataset.jr;jrPaint();f.scrollIntoView({behavior:"smooth",block:"start"})});
 const jrPaint=()=>document.querySelectorAll("[data-jr]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.jr===$("jarea").value));$("jarea").addEventListener("change",jrPaint);
 $("jtipo").addEventListener("change",()=>{const v=$("jtipo").value;btn.textContent=v==="Candidatura"?"Invia la candidatura":"Invia la proposta";if(v==="Partnership e sponsor")$("jarea").value="Partner e sponsor"});
 f.addEventListener("submit",async e=>{e.preventDefault();if($("jhp").value)return;
  const v={tipo:$("jtipo").value,nome:$("jnome").value.trim(),mail:$("jmail").value.trim(),tel:$("jtel").value.trim(),citta:$("jcitta").value.trim(),area:$("jarea").value,link:$("jlink").value.trim(),msg:$("jmsg").value.trim()};
  if(v.nome.length<3)return note("Scrivi nome e cognome.","jnome");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.mail))return note("Controlla l'indirizzo email.","jmail");
  if(v.link&&!/^https?:\/\/\S+\.\S+/.test(v.link))return note("Il link al portfolio deve iniziare con https://","jlink");
  if(v.msg.length<20)return note("Raccontaci qualcosa in più di te (almeno un paio di righe).","jmsg");
  if(!$("jage").checked)return note("Per candidarti devi avere almeno 18 anni.","jage");
  if(!$("jok").checked)return note("Per inviare devi accettare l'informativa sulla privacy.","jok");
  let last=0;try{last=+localStorage.getItem("jh_job_last")||0}catch(err){}
  if(Date.now()-last<300000)return note("Hai appena inviato una richiesta: aspetta qualche minuto prima della prossima.");
  btn.disabled=true;const old=btn.textContent;btn.textContent="Invio in corso…";
  try{await sendLead(v.tipo==="Partnership e sponsor"?"sponsor":"candidatura",v);
   try{localStorage.setItem("jh_job_last",Date.now())}catch(err){}f.reset();modDone(f,$("jdone"))}
  catch(err){note(LEAD_ERR)}
  btn.disabled=false;btn.textContent=old});
})();
// ================= PROPONI IL TUO PROGRAMMA: si parte dal link, il controllo del video compila il modulo =================
(function(){const $=id=>document.getElementById(id),f=$("pform"),btn=$("psend"),note=(t,id)=>modErr(f,$("pnote"),t,id);
 const vidOf=u=>{const m=String(u).match(/^\s*(?:https?:\/\/)?(?:www\.|m\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|live\/|shorts\/|embed\/))([\w-]{11})(?![\w-])/i);return m?m[1]:""};
 const fmtD=s=>{const m=Math.max(1,Math.round(s/60)),h=Math.floor(m/60);return h?h+" h"+(m%60?" "+m%60+" min":""):m+" min"};
 const fmt=()=>(f.querySelector("input[name=pfmt]:checked")||{}).value||"Format";
 let chkV="",chkRes=null,auto={};
 const look=()=>{const v=vidOf($("plink").value);$("plook").parentElement.hidden=!v;$("plook").innerHTML=`<div class="odc"><div class="th">${v?`<img alt="" src="https://i.ytimg.com/vi/${v}/mqdefault.jpg">`:""}<span class="cat">Autori indipendenti</span>${chkRes&&chkRes.d?`<span class="du">${esc(fmtD(chkRes.d))}</span>`:""}</div><b>${esc($("ptit").value.trim()||"Il titolo del programma")}</b><small>${esc(fmt())} · di ${esc($("paut").value.trim()||"te")}</small></div>`;
  const n=$("pdesc").value.length;$("pcnt").textContent=n>900?n+" caratteri su 1200":""};
 const esito=(k,t)=>{$("pchk").className=k;$("pchk").textContent=t;$("pprev").hidden=false;$("proponi").querySelector("[data-pgo]").hidden=k!=="ok"&&k!=="warn"};
 async function checkVid(){const v=vidOf($("plink").value);if(v===chkV)return;chkV=v;chkRes=null;$("pvid").replaceChildren();look();
  if(!v){$("pprev").hidden=true;return}
  esito("wait","Controllo il video…");let r={err:-1};
  try{await ytApi();if(chkV!==v)return;r=await window.jhReadVideo($("pvid"),v)}catch(e){}
  if(chkV!==v)return;chkRes=r;
  if(r.err===101||r.err===150)esito("bad","Così no: il video non si può vedere fuori da YouTube. In YouTube Studio apri Dettagli, Mostra altro e attiva «Consenti incorporamento». Poi premi di nuovo Controlla.");
  else if(r.err===100)esito("bad","Così no: il video è privato o non esiste più. Rendilo pubblico o non in elenco, poi premi di nuovo Controlla.");
  else if(r.err)esito("warn","Non riesco a controllarlo adesso. Puoi proporlo lo stesso: lo guarda la redazione.");
  else{const inTv=(LIB||[]).some(it=>it.vid===v);
   if(inTv)esito("warn","Questo video è già su JH TV. Se è tuo, puoi proporci un altro programma.");
   else if(r.d<600||r.d>7200)esito("warn","Si può trasmettere, ma dura "+fmtD(r.d)+": di solito cerchiamo puntate da 10 minuti a 2 ore. Se è un trailer, va benissimo.");
   else esito("ok","Sì, può andare in onda. Dura "+fmtD(r.d)+".");
   /* riempie solo i campi vuoti o già compilati da qui */
   [["ptit",(r.pulito||"").slice(0,80)],["paut",(r.author||"").slice(0,60)],["pcan",(r.author||"").slice(0,100)]].forEach(x=>{const el=$(x[0]);if(x[1]&&(!el.value||el.value===auto[x[0]])){el.value=x[1];auto[x[0]]=x[1]}});save()}
  look()}
 let to=null;$("plink").addEventListener("input",()=>{clearTimeout(to);$("plink").removeAttribute("aria-invalid");save();to=setTimeout(checkVid,500)});
 $("plink").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();$("pchkb").click()}});
 $("pchkb").addEventListener("click",()=>{clearTimeout(to);if(!vidOf($("plink").value)){$("pvid").replaceChildren();chkV="";esito("bad","Incolla il link di un video YouTube, per esempio https://youtu.be/…");$("plink").focus();return}chkV="";checkVid()});
 $("proponi").querySelector("[data-pgo]").addEventListener("click",()=>{f.scrollIntoView({behavior:"smooth",block:"start"});setTimeout(()=>f.querySelector("input[name=pfmt]:checked").focus({preventScroll:true}),450)});
 const DK="jh_prop_draft",FIELDS=["ptit","pgen","plink","pdur","pdesc","pmorel","paut","pmail","pcan"];
 const save=()=>{try{const o={fmt:fmt()};FIELDS.forEach(k=>o[k]=$(k).value);localStorage.setItem(DK,JSON.stringify(o));$("pdraft").textContent="Bozza salvata su questo dispositivo"}catch(e){}};
 let ripresa=false;try{const o=JSON.parse(localStorage.getItem(DK)||"null");if(o){FIELDS.forEach(k=>{if(o[k])$(k).value=o[k]});const r=f.querySelector('input[name=pfmt][value="'+o.fmt+'"]');if(r)r.checked=true;ripresa=!!o.plink;if(o.ptit)$("pdraft").textContent="Abbiamo ripreso la tua bozza"}}catch(e){}
 /* il video della bozza si ricontrolla quando si apre la pagina, non a ogni visita del sito */
 const riprendi=()=>{if(ripresa&&location.hash==="#proponi"){ripresa=false;setTimeout(checkVid,1200)}};window.addEventListener("hashchange",riprendi);riprendi();
 f.addEventListener("input",()=>{save();look()});look();
 function propMine(){let my=[];try{my=JSON.parse(localStorage.getItem("jh_prop_my")||"[]")}catch(e){}const box=$("pmine");box.hidden=!my.length;
  const live=new Set((LIB||[]).map(it=>it.vid));$("pminel").innerHTML=my.map(m=>{const on=m.vid&&live.has(m.vid),d=new Date(m.at);return`<li><b>${esc(m.t)}</b><span class="${on?"on":""}">${on?`È su JH TV. <a href="#guarda/${esc(m.vid)}">Guardalo</a>`:"Inviata il "+d.getDate()+"/"+(d.getMonth()+1)+", in valutazione"}</span></li>`}).join("")}
 setTimeout(propMine,1500);setInterval(propMine,60000);
 function showcase(){try{if(!LIB)return;const A=LIB.filter(it=>odCatOf(it)==="autori");const box=$("pshow");if(!A.length){box.hidden=true;return}box.hidden=false;const p=odProg();$("pshowr").innerHTML=A.slice().reverse().map(it=>odCard(it,p)).join("")}catch(e){}}
 $("pshowr").addEventListener("click",e=>{const b=e.target.closest("[data-od]");if(b)odOpen(b.dataset.od)});setInterval(showcase,5000);setTimeout(showcase,1500);
 $("pagain").addEventListener("click",()=>{$("pdone").hidden=true;f.hidden=false;$("plink").scrollIntoView({behavior:"smooth",block:"center"});setTimeout(()=>$("plink").focus({preventScroll:true}),450)});
 f.addEventListener("submit",async e=>{e.preventDefault();if($("php").value)return;
  const g=k=>$(k).value.trim(),v={tit:g("ptit"),gen:$("pgen").value,aut:g("paut"),mail:g("pmail"),vid:vidOf($("plink").value),can:g("pcan"),dur:g("pdur"),desc:g("pdesc")},err=chkRes&&chkRes.err;$("plink").removeAttribute("aria-invalid");
  const alLink=t=>{note(t,"plink");$("plink").scrollIntoView({behavior:"smooth",block:"center"});esito("bad",t)};
  if(!v.vid)return alLink("Manca il video: incolla qui il link YouTube di una puntata o del trailer.");
  if([100,101,150].includes(err))return alLink($("pchk").textContent);
  if(v.tit.length<2)return note("Scrivi il titolo del programma.","ptit");
  if(v.desc.length<30)return note("Raccontaci qualcosa in più del programma: bastano un paio di righe.","pdesc");
  if(v.aut.length<2)return note("Scrivi il tuo nome o nome d'arte.","paut");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.mail))return note("Controlla l'indirizzo email: ci serve per risponderti.","pmail");
  if(!$("prights").checked)return note("Per proporre un programma devi dichiarare di averne i diritti.","prights");
  if(!$("page").checked)return note("Per proporre un programma devi avere almeno 18 anni.","page");
  let last=0;try{last=+localStorage.getItem("jh_prop_last")||0}catch(x){}
  if(Date.now()-last<300000)return note("Hai appena inviato una proposta: aspetta qualche minuto prima della prossima.");
  btn.disabled=true;btn.textContent="Invio in corso…";
  const extra=$("pmorel").value.split(/\s+/).map(vidOf).filter(Boolean).slice(0,5).map(x=>"https://youtu.be/"+x);
  const chk=chkRes&&chkRes.d?"ok, "+fmtD(chkRes.d):"non controllato";
  const msg="PROGRAMMA: "+v.tit+"\nFormato: "+fmt()+"\nGenere: "+v.gen+"\nCanale: "+(v.can||"-")+"\nPuntate: "+(v.dur||"-")+"\nControllo video: "+chk+(extra.length?"\nAltre puntate: "+extra.join(" "):"")+"\nDiritti dichiarati: sì\n\n"+v.desc;
  try{await sendLead("programma",{tipo:"Proposta di programma (autore indipendente)",nome:v.aut,mail:v.mail,area:v.gen,link:"https://youtu.be/"+v.vid,msg});
   try{localStorage.setItem("jh_prop_last",Date.now());localStorage.removeItem(DK);const my=JSON.parse(localStorage.getItem("jh_prop_my")||"[]");my.unshift({t:v.tit,f:fmt(),at:Date.now(),vid:v.vid});localStorage.setItem("jh_prop_my",JSON.stringify(my.slice(0,8)))}catch(x){}
   f.reset();$("plink").value="";chkV="";chkRes=null;auto={};$("pvid").replaceChildren();$("pprev").hidden=true;$("pdraft").textContent="";look();propMine();modDone(f,$("pdone"))}
  catch(x){note(LEAD_ERR)}
  btn.disabled=false;btn.textContent="Invia la proposta"});
})();
document.querySelectorAll('.menu .more a').forEach(a=>a.addEventListener('click',()=>a.closest('details').removeAttribute('open')));
// ================= PUBBLICITÀ: modulo breve, formati che scelgono il modulo =================
(function(){const f=document.getElementById("aform"),btn=document.getElementById("asend"),$=id=>document.getElementById(id),pg=document.getElementById("pubblicita");
 const note=(t,ok)=>{const n=$("anote");n.textContent=t;n.className="jnote on "+(ok?"ok":"err")};
 const toForm=()=>{if(!f.hidden){f.scrollIntoView({behavior:"smooth",block:"start"});setTimeout(()=>$("aaz").focus({preventScroll:true}),450)}else $("advdone").scrollIntoView({behavior:"smooth",block:"center"})};
 pg.addEventListener("click",e=>{if(e.target.closest("[data-advgo]")){toForm();return}
  const c=e.target.closest("[data-afmt]");if(c){$("afor").value=c.dataset.afmt;fmtPaint();toForm();return}
  if(e.target.closest("[data-advnew]")){$("advdone").hidden=true;f.hidden=false;toForm()}});
 const fmtPaint=()=>pg.querySelectorAll("[data-afmt]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.afmt===$("afor").value));$("afor").addEventListener("change",fmtPaint);
 /* «Prova il tuo spot»: anteprima nelle pause, come sponsor e su JH NEWS; l'idea si allega alla richiesta */
 const pv=$("advpv"),W={spot:"Spot nelle pause",offerto:"Programma offerto da",news:"Sito e canali social"},WT={spot:"Pausa in TV",offerto:"Offerto da",news:"JH NEWS"};let col="#ff6600",colN="Arancione",idea="";
 const pvPaint=()=>{$("advpn").textContent=$("advn").value.trim()||"Il tuo nome";$("advpf").textContent=$("advf").value.trim()||"La tua frase, breve e chiara";pv.style.setProperty("--c",col);
  const n=parseInt(col.slice(1),16);pv.style.setProperty("--t",((n>>16)*.299+(n>>8&255)*.587+(n&255)*.114)>125?"#0b0b0b":"#fff")};pvPaint();["advn","advf"].forEach(i=>$(i).addEventListener("input",pvPaint));
 pg.querySelector(".advlab").addEventListener("click",e=>{const w=e.target.closest("[data-advw]"),c=e.target.closest("[data-advc]");
  if(w){pv.dataset.w=w.dataset.advw;pg.querySelectorAll("[data-advw]").forEach(x=>x.setAttribute("aria-pressed",x===w))}
  if(c){col=c.dataset.advc;colN=c.getAttribute("aria-label");pg.querySelectorAll("[data-advc]").forEach(x=>x.setAttribute("aria-pressed",x===c));pvPaint()}
  if(e.target.closest("#advuse")){const n=$("advn").value.trim(),t=$("advf").value.trim();if(!n){$("advn").focus();toast("Scrivi prima il nome della tua attività");return}
   $("aaz").value=n;$("afor").value=W[pv.dataset.w];fmtPaint();idea="Idea: "+WT[pv.dataset.w]+(t?", «"+t+"»":"")+", colore "+colN.toLowerCase();$("advidea").textContent=idea;$("advidea").hidden=false;
   f.hidden=false;$("advdone").hidden=true;f.scrollIntoView({behavior:"smooth",block:"start"});setTimeout(()=>$("aref").focus({preventScroll:true}),450)}});
 // numeri veri del catalogo
 const cat=()=>{if(!LIB||!LIB.length)return setTimeout(cat,2000);const li=$("advCat");li.querySelector("b").textContent=LIB.filter(x=>x.on!==false).length;li.hidden=false};cat();
 f.addEventListener("submit",async e=>{e.preventDefault();if($("ahp").value)return;
  const v={az:$("aaz").value.trim(),ref:$("aref").value.trim(),mail:$("amail").value.trim(),tel:$("atel").value.trim(),fo:$("afor").value,bud:$("abud").value,site:$("asite").value.trim(),msg:$("amsg").value.trim()};
  const bad=(id,t)=>{const el=$(id);if(el.closest("details"))el.closest("details").open=true;modErr(f,$("anote"),t,id)};
  if(v.az.length<2)return bad("aaz","Scrivi il nome della tua azienda o attività.");
  if(v.ref.length<2)return bad("aref","Scrivi il tuo nome.");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.mail))return bad("amail","Controlla l'indirizzo email: ti rispondiamo lì.");
  if(v.site&&!/^https?:\/\/\S+\.\S+/.test(v.site))return bad("asite","Il sito deve iniziare con https://");
  let last=0;try{last=+localStorage.getItem("jh_adv_last")||0}catch(err){}
  if(Date.now()-last<300000)return note("Hai appena inviato una richiesta: aspetta qualche minuto prima della prossima.");
  btn.disabled=true;const old=btn.textContent;btn.textContent="Invio in corso…";
  const msg="AZIENDA: "+v.az+"\nFormato: "+v.fo+"\nBudget: "+v.bud+(idea?"\n"+idea:"")+(v.msg?"\n\n"+v.msg:"");
  try{await sendLead("sponsor",{tipo:"Pubblicità e sponsor",nome:v.ref,mail:v.mail,tel:v.tel,area:v.fo,link:v.site,msg});
   try{localStorage.setItem("jh_adv_last",Date.now())}catch(err){}
   $("advdonet").textContent="Grazie "+v.ref.split(" ")[0]+"! Ti scriviamo a "+v.mail+" con una proposta per «"+v.az+"».";
   f.reset();idea="";$("advidea").hidden=true;fmtPaint();modDone(f,$("advdone"))}
  catch(err){note(LEAD_ERR)}
  btn.disabled=false;btn.textContent=old});
})();
