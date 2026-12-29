/* Regia: lettura dei soli aggregati. L'autorizzazione è verificata dal backend. */
import { fb, signIn, loginErr } from "./jhtv-fb.js";
const root=document.getElementById("p_audience");
const by=id=>document.getElementById(id);
const api=window.JHTVAudience, endpoint=api?.endpoint(window.JHTV_AUDIENCE_ENDPOINT);
const C={jhtv:"JH TV",azione:"JH Azione",news:"JH NEWS",avventura:"JH Avventura",animazione:"JH Animazione",commedia:"JH Commedia"};
let account=null, started=false, loading=false, data=null, range=30, serial=0;
const fmt=n=>Number.isSafeInteger(n)&&n>=0?new Intl.NumberFormat("it-IT").format(n):"—";
const status=(msg,cls="")=>{by("aud-status").textContent=msg;by("aud-status").className="hbn "+cls;};
const el=(tag,txt,cls="")=>{const x=document.createElement(tag);x.textContent=txt;if(cls)x.className=cls;return x;};
function clear(){
  data=null;
  ["aud-total","aud-live","aud-od","aud-peak","aud-change"].forEach(id=>by(id).textContent="—");
  by("aud-channels").replaceChildren(...Object.values(C).map(n=>el("div",n+" · —","aud-channel")));
  by("aud-history").replaceChildren(el("p","Nessun dato verificato disponibile.","muted"));
  by("aud-coverage").textContent="Copertura non verificata.";
}
function goodCount(n){return Number.isSafeInteger(n)&&n>=0&&n<=300;}
function valid(r){
  if(!r||r.ok!==true||r.coverage!=="consent_only"||!Number.isFinite(r.at)||!Array.isArray(r.daily))return false;
  if(r.current!==null){
    const c=r.current;
    if(!c||!goodCount(c.live)||!goodCount(c.ondemand)||!goodCount(c.total)||c.total!==c.live+c.ondemand
      ||!c.channels||Object.keys(C).some(k=>!goodCount(c.channels[k]))||Object.keys(C).reduce((n,k)=>n+c.channels[k],0)!==c.live)return false;
  }
  return r.daily.every(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.day)&&goodCount(x.live)&&goodCount(x.ondemand)&&goodCount(x.total)&&x.total>=Math.max(x.live,x.ondemand));
}
function dateKey(at){
  const f=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit"});
  return f.format(new Date(at));
}
function chart(){
  const target=by("aud-history");
  if(!data){target.replaceChildren(el("p","Nessun dato verificato disponibile.","muted"));return;}
  const today=dateKey(data.at), map=new Map(data.daily.map(x=>[x.day,x]));
  // Costruisce i giorni civili italiani senza falsi zeri per i giorni non misurati.
  const dayMs=Date.parse(today+"T12:00:00Z");
  const days=Array.from({length:range},(_,i)=>new Date(dayMs-(range-1-i)*86400000).toISOString().slice(0,10));
  const measured=days.filter(k=>map.has(k)), values=measured.map(k=>map.get(k));
  by("aud-peak").textContent=values.length?fmt(Math.max(...values.map(x=>x.total))):"—";
  if(values.length>=2){
    const first=values[0].total,last=values[values.length-1].total,diff=last-first;
    by("aud-change").textContent=diff>0?"+"+fmt(diff):diff<0?"−"+fmt(-diff):"0";
  }else by("aud-change").textContent="—";
  target.replaceChildren();
  target.append(el("p",measured.length+" giorni con misure su "+range+". Dati dal "+(data.start||"primo consenso ricevuto")+". I giorni senza rilevazione non sono zero.","muted"));
  if(!values.length){target.append(el("p","La cronologia inizierà con i primi segnali di riproduzione consentiti.","muted"));return;}
  const max=Math.max(1,...values.map(x=>x.total)), graph=el("div","","aud-graph");
  graph.setAttribute("role","img");graph.setAttribute("aria-label","Grafico dei picchi giornalieri di sessioni; tabella accessibile qui sotto.");
  days.forEach(d=>{
    const v=map.get(d), col=el("span","",v?"aud-col measured":"aud-col missing");
    if(v)col.style.setProperty("--bar",Math.max(3,Math.round(v.total/max*100))+"%");
    col.title=d+" · "+(v?fmt(v.total)+" sessioni al picco":"Non misurato");graph.append(col);
  });
  const ends=el("div","","aud-ends");ends.append(el("span",days[0]),el("span",days.at(-1)));
  const summary=el("details","","aud-table"), title=el("summary","Dettaglio per giorno");
  const table=document.createElement("table"), head=document.createElement("thead"), row=document.createElement("tr");
  ["Giorno","Picco totale","Picco Diretta","Picco On Demand"].forEach(x=>row.append(el("th",x)));
  head.append(row);table.append(head);
  const body=document.createElement("tbody");
  days.slice().reverse().forEach(d=>{
    const v=map.get(d), tr=document.createElement("tr");
    [d,v?fmt(v.total):"N/D",v?fmt(v.live):"N/D",v?fmt(v.ondemand):"N/D"].forEach(x=>tr.append(el("td",x)));
    body.append(tr);
  });table.append(body);summary.append(title,table);target.append(graph,ends,summary);
}
function paint(r){
  data=r; const c=r.current;
  by("aud-total").textContent=c?fmt(c.total):"—";by("aud-live").textContent=c?fmt(c.live):"—";by("aud-od").textContent=c?fmt(c.ondemand):"—";
  by("aud-channels").replaceChildren(...Object.entries(C).map(([id,name])=>{
    const v=el("div","","aud-channel");v.append(el("span",name),el("b",c?fmt(c.channels[id]):"—"));return v;
  }));
  const time=new Intl.DateTimeFormat("it-IT",{hour:"2-digit",minute:"2-digit",second:"2-digit",timeZone:"Europe/Rome"}).format(new Date(r.at));
  const message=r.saturated?"Capacità raggiunta: conteggio parziale.":c?"Ultima lettura: "+time+" · aggiornamento ogni 30 secondi.":"Ultima lettura: "+time+" · nessun segnale disponibile nella cache temporanea.";
  status(message,r.saturated||!c?"warn":"ok");
  by("aud-coverage").textContent="Copre i sei canali, i player On Demand del sito e l’archivio Talk; non le pagine creator con player esterni o le visioni su YouTube. Solo schede consenzienti con riproduzione rilevata; non utenti unici. Segnali ogni 60 secondi, scadenza massima di 150 secondi. Cache temporanea: possibili mancate rilevazioni. Nessun dato su città, genere, età o provenienza.";
  chart();
}
async function refresh(){
  if(!endpoint||!account||loading||document.hidden||!root.classList.contains("on"))return;
  loading=true;const id=++serial,user=account;
  const ac=new AbortController(),timeout=setTimeout(()=>ac.abort(),10000);
  try{
    const token=await user.getIdToken();
    const res=await fetch(endpoint,api.options({op:"stats",token},ac.signal));
    if(!res.ok)throw Error("network");
    const r=await res.json();
    if(id!==serial||user!==account)return;
    if(!valid(r)){clear();status(r?.code==="forbidden"?"Accesso riservato al proprietario verificato di JH TV.":r?.code==="disabled"?"Misurazione non attivata sul backend.":"Dati non disponibili; nessuna stima sostitutiva.","warn");return;}
    paint(r);
  }catch(_){if(id===serial){clear();status("Collegamento non riuscito: dati non disponibili.","warn");}}
  finally{clearTimeout(timeout);loading=false;}
}
async function begin(){
  if(!root.classList.contains("on")||!endpoint||started)return;
  started=true;status("Verifica accesso amministrativo…");
  try{
    const m=await fb(); if(!m){status("Accesso Firebase non configurato.","warn");return;}
    m.au.onAuthStateChanged(m.auth,user=>{
      serial++;account=user;clear();
      by("aud-login").hidden=!!user;
      by("aud-refresh").disabled=!user;
      if(user){status("Collegamento al sistema di misurazione…");void refresh();}
      else status("Accedi con l'account proprietario per consultare i dati.","warn");
    });
  }catch(_){status("Accesso amministrativo non disponibile.","warn");started=false;}
}
by("aud-login").addEventListener("click",async()=>{try{await signIn();}catch(e){status(loginErr(e),"warn");}});
by("aud-refresh").addEventListener("click",refresh);
by("aud-range").addEventListener("change",e=>{range=Number(e.target.value);chart();});
document.querySelector('[data-p="audience"]').addEventListener("click",()=>{void begin();void refresh();});
document.addEventListener("visibilitychange",()=>{if(!document.hidden){void begin();void refresh();}});
setInterval(()=>{void begin();void refresh();},30000);
clear();
if(!endpoint){status("Sistema in preparazione: misurazione non attiva. Non sono ancora disponibili dati in tempo reale.","warn");by("aud-login").hidden=true;}
else void begin();
