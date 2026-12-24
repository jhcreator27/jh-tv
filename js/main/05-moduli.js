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
// ================= PROPONI IL TUO PROGRAMMA (usa lo stesso modulo di Lavora con noi) =================
(function(){const f=document.getElementById("pform"),btn=document.getElementById("psend"),$=id=>document.getElementById(id);
 const note=(t,ok)=>{const n=$("pnote");n.textContent=t;n.className="jnote on "+(ok?"ok":"err")};
 const FAS={"Documentario o reportage":"Pomeriggio, 15–20 · Documentari e report","Inchiesta o approfondimento":"Pomeriggio, 15–20 · Documentari e report","Ragazzi e giovani":"Mattina, 7–12 · Ragazzi e giovani (anche il weekend)","Nerd, gaming e tecnologia":"Sabato · Nerd e fantasy","Fantasy e animazione":"Mezzogiorno, 12–15 · Film fantasy, e il sabato","Fede e spiritualità":"Domenica · Fede","Intrattenimento e comicità":"Mattina o pomeriggio, a seconda del pubblico","Cortometraggio o film":"Sera, dalle 20 · Film","Musica":"Negli spazi tra un programma e l'altro","Altro":"La redazione sceglie la fascia più adatta"};
 const fasUpd=()=>{$("pfas").innerHTML="📺 Potrebbe andare in onda: <b>"+esc(FAS[$("pgen").value]||"")+"</b>"};$("pgen").addEventListener("change",fasUpd);fasUpd();
 const vidOf=u=>{const m=String(u).match(/(?:youtu\.be\/|v=|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/);return m?m[1]:""};
 let chkP=null,chkPl=null,chkV="",chkRes={};const fmtD=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+" h "+m+" min":m+" min"};
 async function checkVid(v){chkV=v;const ul=$("pchk");ul.innerHTML='<li class="wait">Controllo del video in corso…</li>';
  try{await ytApi()}catch(e){}if(!window.YT||!YT.Player){ul.innerHTML='<li class="wait">Non riesco a controllare il video adesso: lo farà la redazione.</li>';return}
  if(!chkP)chkP=new Promise(res=>{const d=document.createElement("div");d.id="pchkp";d.style.cssText="position:fixed;left:-9999px;top:0;width:200px;height:113px";document.body.appendChild(d);chkPl=new YT.Player("pchkp",{width:200,height:113,playerVars:{autoplay:0,controls:0,mute:1,playsinline:1},events:{onReady:()=>res(),onError:e=>{chkPl._err=e.data}}})});
  await chkP;if(chkV!==v)return;chkPl._err=null;try{chkPl.cueVideoById(v)}catch(e){}let t=0,loaded=false;
  const iv=setInterval(()=>{if(chkV!==v){clearInterval(iv);return}t++;let d=0;try{d=chkPl.getDuration()}catch(e){}
   const done=r=>{clearInterval(iv);try{chkPl.stopVideo()}catch(e){}chkRes=r;const L=[];
    if(r.err==null){L.push(['ok','Il video si può trasmettere su JH TV']);L.push([r.d>=600&&r.d<=7200?'ok':'warn','Durata: '+fmtD(r.d)+(r.d<600?' (sotto i 10 minuti richiesti)':r.d>7200?' (oltre le 2 ore)':'')])}
    else if(r.err===101||r.err===150)L.push(['bad','Incorporamento disattivato: su YouTube Studio attiva «Consenti incorporamento», altrimenti JH TV non può trasmetterlo']);
    else if(r.err===100)L.push(['bad','Video privato o rimosso: rendilo pubblico o non in elenco']);else L.push(['warn','Non riesco a controllare il video: lo farà la redazione']);
    ul.innerHTML=L.map(x=>`<li class="${x[0]}">${x[0]==="ok"?"✓":x[0]==="bad"?"✕":"!"} ${esc(x[1])}</li>`).join("")};
   if(chkPl._err!=null)return done({err:chkPl._err});if(d>0&&chkPl.getVideoData&&chkPl.getVideoData().video_id===v)return done({d});if(t>40)return done({err:-1});if(t===8&&!loaded){loaded=true;try{chkPl.mute();chkPl.loadVideoById(v)}catch(e){}}},250)}
 let chkTo=null;$("plink").addEventListener("input",()=>{const v=vidOf($("plink").value);$("pprev").hidden=!v;if(v){$("pprevimg").src="https://i.ytimg.com/vi/"+v+"/mqdefault.jpg";clearTimeout(chkTo);chkTo=setTimeout(()=>checkVid(v),600)}else chkRes={}});
 $("pdesc").addEventListener("input",()=>{$("pcnt").textContent=$("pdesc").value.length+"/1200"});
 const fmt=()=>(document.querySelector("input[name=pfmt]:checked")||{}).value||"Format";
 const DK="jh_prop_draft",FIELDS=["ptit","pgen","plink","pdur","pdesc","paut","pmail","pcan"];
 const save=()=>{try{const o={fmt:fmt()};FIELDS.forEach(k=>o[k]=$(k).value);localStorage.setItem(DK,JSON.stringify(o));$("pdraft").textContent="Bozza salvata su questo dispositivo"}catch(e){}};
 try{const o=JSON.parse(localStorage.getItem(DK)||"null");if(o){FIELDS.forEach(k=>{if(o[k])$(k).value=o[k]});const r=document.querySelector('input[name=pfmt][value="'+o.fmt+'"]');if(r)r.checked=true;fasUpd();$("plink").dispatchEvent(new Event("input"));$("pdesc").dispatchEvent(new Event("input"));if(o.ptit)$("pdraft").textContent="Abbiamo ripreso la tua bozza"}}catch(e){}
 f.addEventListener("input",save);document.querySelector(".pfmts").addEventListener("change",save);
 let step=0;const go=n=>{step=n;f.querySelectorAll(".pst").forEach(x=>x.classList.toggle("on",+x.dataset.st===n));$("pnav").querySelectorAll("li").forEach((li,i)=>{li.classList.toggle("on",i===n);li.classList.toggle("done",i<n)});$("ppbar").style.width=((n+1)/3*100)+"%";
  if(n===2){const v=vidOf($("plink").value);$("plook").innerHTML=`<div class="odc"><div class="th">${v?`<img alt="" src="https://i.ytimg.com/vi/${v}/mqdefault.jpg">`:""}<span class="cat">Autori indipendenti</span>${chkRes.d?`<span class="du">${esc(fmtD(chkRes.d))}</span>`:""}</div><b>${esc($("ptit").value)}</b><small>${esc(fmt())} · di ${esc($("paut").value)}${$("pcan").value?" · "+esc($("pcan").value):""}</small></div>`}
  if(n===2)$("psum").innerHTML=`<div><small>${esc(fmt())} · ${esc($("pgen").value)}</small><b>${esc($("ptit").value)}</b><span>di ${esc($("paut").value)}${$("pcan").value?" · "+esc($("pcan").value):""}</span></div>${vidOf($("plink").value)?`<img alt="" src="https://i.ytimg.com/vi/${vidOf($("plink").value)}/mqdefault.jpg">`:""}`;
  f.scrollIntoView({behavior:"smooth",block:"start"});const first=f.querySelector(".pst.on input,.pst.on select,.pst.on textarea");if(first)setTimeout(()=>first.focus({preventScroll:true}),350)};
 const check=n=>{if(n===0){if($("ptit").value.trim().length<2)return"Scrivi il titolo del programma.";if(!/^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test($("plink").value.trim()))return"Il link deve essere un video di YouTube (youtube.com o youtu.be).";
   if([100,101,150].includes(chkRes.err))return"Questo video non può andare in onda così: controlla l'anteprima qui sotto e sistema la visibilità o l'incorporamento su YouTube.";if($("pdesc").value.trim().length<30)return"Raccontaci qualcosa in più del programma (almeno 30 caratteri)."}
  if(n===1){if($("paut").value.trim().length<2)return"Scrivi il tuo nome o nome d'arte.";if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($("pmail").value.trim()))return"Controlla l'indirizzo email."}return""};
 f.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(!b)return;const n=+b.dataset.go;if(n>step){const err=check(step);if(err)return note(err);}$("pnote").className="jnote";go(n)});
 function propMine(){let my=[];try{my=JSON.parse(localStorage.getItem("jh_prop_my")||"[]")}catch(e){}const box=$("pmine");if(!my.length){box.hidden=true;return}box.hidden=false;
  const live=new Set((LIB||[]).map(it=>it.vid));$("pminel").innerHTML=my.map(m=>{const on=m.vid&&live.has(m.vid);const d=new Date(m.at);return`<li><span class="pill ${on?"ok":"warn"}">${on?"✓ In palinsesto":"Inviata il "+d.getDate()+"/"+(d.getMonth()+1)}</span><b>${esc(m.t)}</b><small>${esc(m.f)}</small></li>`}).join("")}
 setTimeout(propMine,1500);setInterval(propMine,60000);
 function showcase(){try{if(!LIB)return;const A=LIB.filter(it=>odCatOf(it)==="autori");const box=$("pshow");if(!A.length){box.hidden=true;return}box.hidden=false;const p=odProg();$("pshowr").innerHTML=A.slice().reverse().map(it=>odCard(it,p)).join("")}catch(e){}}
 $("pshowr").addEventListener("click",e=>{const b=e.target.closest("[data-od]");if(b)odOpen(b.dataset.od)});setInterval(showcase,5000);setTimeout(showcase,1500);
 f.addEventListener("submit",async e=>{e.preventDefault();if($("php").value)return;
  const v={tit:$("ptit").value.trim(),gen:$("pgen").value,aut:$("paut").value.trim(),mail:$("pmail").value.trim(),link:$("plink").value.trim(),can:$("pcan").value.trim(),dur:$("pdur").value.trim(),desc:$("pdesc").value.trim()};
  if(v.tit.length<2)return note("Scrivi il titolo del programma.");
  if(v.aut.length<2)return note("Scrivi il tuo nome o nome d'arte.");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.mail))return note("Controlla l'indirizzo email.");
  if(!/^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(v.link))return note("Il link deve essere un video di YouTube (youtube.com o youtu.be).");
  if(v.desc.length<30)return note("Raccontaci qualcosa in più del programma.");
  if(!$("prights").checked)return note("Per proporre un programma devi dichiarare di averne i diritti.");
  if(!$("page").checked)return note("Per proporre un programma devi avere almeno 18 anni.");
  let last=0;try{last=+localStorage.getItem("jh_prop_last")||0}catch(err){}
  if(Date.now()-last<300000)return note("Hai appena inviato una proposta: aspetta qualche minuto prima della prossima.");
  btn.disabled=true;const old=btn.textContent;btn.textContent="Invio in corso…";
  const extra=$("pmorel").value.split(/\s+/).filter(u=>/youtu/.test(u)).slice(0,5);
  const chk=chkRes.err==null&&chkRes.d?"ok, "+fmtD(chkRes.d):chkRes.err===101||chkRes.err===150?"INCORPORAMENTO DISATTIVATO":chkRes.err===100?"privato o rimosso":"non controllato";
  const msg="PROGRAMMA: "+v.tit+"\nFormato: "+fmt()+"\nGenere: "+v.gen+"\nCanale: "+(v.can||"-")+"\nDurata e puntate: "+(v.dur||"-")+"\nControllo video: "+chk+(extra.length?"\nAltre puntate: "+extra.join(" "):"")+"\nDiritti dichiarati: sì\n\n"+v.desc;
  const map={tipo:"Proposta di programma (autore indipendente)",nome:v.aut,mail:v.mail,area:v.gen,link:v.link,msg};
  try{await sendLead("programma",map);
   try{localStorage.setItem("jh_prop_last",Date.now());localStorage.removeItem(DK);const my=JSON.parse(localStorage.getItem("jh_prop_my")||"[]");my.unshift({t:v.tit,f:fmt(),at:Date.now(),vid:vidOf(v.link)});localStorage.setItem("jh_prop_my",JSON.stringify(my.slice(0,8)))}catch(err){}f.reset();$("pmorel").value="";chkRes={};propMine();$("pprev").hidden=true;$("pdraft").textContent="";go(0);note("Grazie! La proposta è arrivata alla redazione di JH TV. Ti risponderemo via email dopo averla guardata.",true)}
  catch(err){note(LEAD_ERR)}
  btn.disabled=false;btn.textContent=old});
})();
// Proponi: «Compila la proposta» porta alla scelta del formato e al modulo
document.getElementById("proponi").addEventListener("click",e=>{if(!e.target.closest("[data-pgo]"))return;const h=document.querySelector("#proponi .psub");if(h)h.scrollIntoView({behavior:"smooth",block:"start"});setTimeout(()=>{const r=document.querySelector("#proponi input[name=pfmt]:checked");if(r)r.focus({preventScroll:true})},450)});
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
