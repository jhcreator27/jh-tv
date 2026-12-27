/* Diretta Rosanero: la pagina segue la partita. Prima: conto alla rovescia, pronostico, classifica. Durante: cronaca, avvisi, voce. Dopo: risultato. */
(function(){
"use strict";
const R=window.Rosanero,$=id=>document.getElementById(id);
let match=null,lastChecked=0,seen=new Set(),spokenEvents=new Set(),lastScore="",lastTag="",enabled=false,loading=false,bell=false,contorno="",righe=null,tutta=false,voiceBucket=-1,voiceContext="";
const h=(t,a={},...k)=>{const e=document.createElement(t);for(const[n,v]of Object.entries(a)){if(v==null||v===false)continue;if(n==="text")e.textContent=v;else if(n.startsWith("on"))e[n]=v;else e.setAttribute(n,v===true?"":v)}e.append(...k.flat().filter(x=>x!=null&&x!==false));return e};
const leggi=()=>{try{return JSON.parse(localStorage.getItem("jh_rn_prono"))}catch(e){return null}},ora=t=>new Date(t).toLocaleTimeString("it-IT",{timeZone:"Europe/Rome",hour:"2-digit",minute:"2-digit"}),giorno=t=>new Intl.DateTimeFormat("it-IT",{timeZone:"Europe/Rome",day:"numeric",month:"short",year:"numeric"}).format(new Date(t));
const partita=m=>R.name(m.home)+"–"+R.name(m.away),tag=m=>"#"+(R.name(m.home)+R.name(m.away)).normalize("NFD").replace(/[^a-z0-9]/gi,"").toLowerCase();

/* Moren, voce registrata una volta in Google Vids. Annunci selezionati dai dati reali.
   Il browser richiede un gesto per avviare l'audio, poi la cronaca è automatica. */
const V=window.RosaneroVoice,narrator=V?new V.Narrator("./media/rosanero/moren-v1.mp3","./media/rosanero/moren-v1.json"):null;
function speak(ids){if(enabled&&narrator)narrator.play(ids)}
$("speak").onclick=async()=>{
 if(enabled){enabled=false;narrator.stop();$("speak").textContent="Ascolta la cronaca";$("speak").setAttribute("aria-pressed","false");$("voiceInfo").textContent="";return}
 if(!narrator){$("voiceInfo").textContent="Audio non disponibile; la cronaca scritta resta attiva.";return}
 $("speak").disabled=true;$("voiceInfo").textContent="Caricamento voce Moren…";
 try{if(!await narrator.enable())return;enabled=true;$("speak").textContent="Ferma la voce";$("speak").setAttribute("aria-pressed","true");$("voiceInfo").textContent="Voce Moren di Google Vids · annunci sugli eventi e sui numeri verificati. Nomi e minuti nella cronaca scritta.";
  const fase=match?R.phase(match):"prima";speak(["welcome",...(fase==="prima"?["pre"]:fase==="fine"?["final",...V.scoreClips(match)]:[...(R.tag(match)==="INTERVALLO"?["half"]:[]),...V.scoreClips(match)])]);
 }catch(e){enabled=false;narrator.stop();$("voiceInfo").textContent="La voce Moren al momento non è disponibile. La cronaca scritta resta attiva; puoi riprovare."}
 finally{$("speak").disabled=false}
};
/* avviso ai gol: funziona con la pagina aperta, anche in un'altra scheda */
$("bell").hidden=!("Notification"in window);
$("bell").onclick=async()=>{if(!bell){const p=await Notification.requestPermission().catch(()=>"denied");if(p!=="granted"){$("voiceInfo").textContent="Le notifiche sono bloccate: riattivale dalle impostazioni del sito.";return}}bell=!bell;$("bell").setAttribute("aria-pressed",bell);$("bell").textContent=bell?"Avvisi gol attivi":"Avvisami ai gol";$("voiceInfo").textContent=bell?"Ti avviso ai gol finché questa pagina resta aperta, anche in un'altra scheda.":""};
async function avvisa(t,b){if(!bell||!document.hidden)return;const o={body:b,icon:"icon.png",tag:"rosanero",data:{url:"./rosanero.html"}};try{const g=await navigator.serviceWorker.getRegistration();if(g)await g.showNotification(t,o);else new Notification(t,o)}catch(e){}}

const f=$("full");f.hidden=!$("hero").requestFullscreen;f.onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else $("hero").requestFullscreen().catch(()=>{})};
document.addEventListener("fullscreenchange",()=>{f.textContent=document.fullscreenElement?"Esci":"Schermo intero"});
$("share").onclick=async()=>{const x={title:"Diretta Rosanero",text:match?partita(match)+(R.phase(match)==="prima"?", "+R.when(match):" "+R.score(match)):"",url:"https://jhtv.eu/rosanero.html"};try{if(navigator.share)await navigator.share(x);else{await navigator.clipboard.writeText(x.text+"\n"+x.url);$("voiceInfo").textContent="Link copiato."}}catch(e){}};
$("ics").onclick=()=>{const z=t=>new Date(t).toISOString().replace(/[-:]|\.\d+/g,""),k=Date.parse(match.time);const b=new Blob([["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//JH TV//Diretta Rosanero//IT","BEGIN:VEVENT","UID:"+R.id(match)+"@jhtv.eu","DTSTAMP:"+z(Date.now()),"DTSTART:"+z(k),"DTEND:"+z(k+7200000),"SUMMARY:"+partita(match),"DESCRIPTION:Segui la cronaca su https://jhtv.eu/rosanero.html","URL:https://jhtv.eu/rosanero.html","BEGIN:VALARM","TRIGGER:-PT15M","ACTION:DISPLAY","DESCRIPTION:Tra poco "+partita(match),"END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n")],{type:"text/calendar"}),a=h("a",{href:URL.createObjectURL(b),download:partita(match).replace("–","-")+".ics"});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)};

/* pronostico: resta su questo dispositivo, si chiude al calcio d'inizio */
function prono(m){const box=$("prono"),fase=R.phase(m),s=leggi(),p=s&&s.id===R.id(m)?s:null,aperto=fase==="prima"&&Date.now()<Date.parse(m.time);box.hidden=!aperto&&!p;if(box.hidden||box.dataset.k===fase+aperto+R.score(m)+JSON.stringify(p))return;box.dataset.k=fase+aperto+R.score(m)+JSON.stringify(p);
 if(!aperto){const v=fase==="fine"?R.verdict(p,m):"";box.replaceChildren(h("h2",{id:"pronoH",text:"Il tuo pronostico"}),h("p",{class:"rn-pr"},h("strong",{text:p.h+" – "+p.a}),h("span",{text:v==="esatto"?"Risultato esatto!":v==="esito"?"Hai indovinato l'esito.":v==="no"?"Stavolta non è andata.":"Vediamo come finisce."})));return}
 const v={h:p?p.h:0,a:p?p.a:0},msg=h("span",{class:"rn-small",role:"status"}),so=h("a",{class:"rn-btn",text:"Dillo su JH Social"}),segna=()=>{so.href="./social.html?testo="+encodeURIComponent("Il mio pronostico: "+R.name(m.home)+" "+v.h+", "+R.name(m.away)+" "+v.a+"\n\n"+tag(m))};
 const riga=(k,n)=>{const o=h("output",{text:v[k]}),b=(d,l)=>h("button",{type:"button","aria-label":l+" "+n,text:d>0?"+":"−",onclick:()=>{v[k]=Math.max(0,Math.min(9,v[k]+d));o.textContent=v[k];try{localStorage.setItem("jh_rn_prono",JSON.stringify({id:R.id(m),h:v.h,a:v.a}))}catch(e){}box.dataset.k="";msg.textContent="Salvato su questo dispositivo.";segna()}});return h("div",{class:"rn-st"},h("span",{text:n}),b(-1,"Un gol in meno per"),o,b(1,"Un gol in più per"))};segna();
 box.replaceChildren(h("h2",{id:"pronoH",text:"Come finisce?"}),riga("h",R.name(m.home)),riga("a",R.name(m.away)),h("p",{class:"rn-pa"},so,msg))}

const statsNames={"Ball Possession":"Possesso palla","Shots on Target":"Tiri in porta","Shots off Target":"Tiri fuori","Dangerous Attacks":"Attacchi pericolosi","Corners":"Calci d’angolo","Yellow Cards":"Ammonizioni","Red Cards":"Espulsioni"};
const riga=(m)=>{const p=m.home_slug==="palermo"?m.home_score-m.away_score:m.away_score-m.home_score;return h("li",{},h("time",{text:giorno(m.time)}),h("span",{text:partita(m)}),h("b",{class:p>0?"v":p<0?"p":"n",text:m.home_score+"–"+m.away_score}))};
function tempo(){if(!match)return;const fase=R.phase(match),m=match;$("minute").textContent=fase==="live"?(R.tag(m)==="INTERVALLO"?"Intervallo":m.live_minute!=null?String(m.live_minute)+"′":"In corso"):fase==="fine"?(m.status==="finished"?"Finale":"Non si gioca"):"Mancano";
 if(fase==="prima"){$("score").textContent=R.countdown(m.time);$("minute").textContent=Date.parse(m.time)-Date.now()<60000?"":"Si gioca tra"}else $("score").textContent=R.score(m)}
function render(m,first){
 match=m;const t=R.tag(m),fase=R.phase(m);document.body.dataset.fase=fase;
 $("badge").textContent={live:t==="INTERVALLO"?"Intervallo":"In diretta",fine:m.status==="finished"?"Finita":"Rinviata o annullata",prima:"Prossima partita"}[fase];
 $("homeName").textContent=R.name(m.home);$("awayName").textContent=R.name(m.away);const g=String(m.round||"").match(/\d+/);
 $("title").textContent=(m.competition==="Italian Serie B"?"Serie B":m.competition||"Calcio")+(g?", "+g[0]+"ª giornata":"");
 $("where").textContent=[fase==="fine"?"":R.when(m).replace(/^./,c=>c.toUpperCase()),m.venue?"Stadio "+m.venue:"",m.referee?"Arbitro "+m.referee:""].filter(Boolean).join(" · ");
 tempo();for(const s of["home","away"])$(s+"Goals").replaceChildren(...R.scorers(m,s).map(x=>h("span",{text:x})));
 document.title=(fase==="live"?R.score(m).replace(/ /g,"")+" "+$("minute").textContent+" · ":"")+partita(m)+" | JH TV";
 $("act").hidden=false;$("ics").hidden=fase!=="prima";$("bell").hidden=fase==="fine"||!("Notification"in window);$("speak").hidden=fase==="fine"&&!enabled;$("social").href="./social.html?testo="+encodeURIComponent("\n\n"+tag(m));prono(m);
 /* cronaca, linea del tempo, annuncio dei gol */
 const L=[],nuovi=[],current=new Set(),punti=[];for(const e of Array.isArray(m.incidents)?m.incidents:[]){const x=R.eventText(e,m);if(!x)continue;const key=JSON.stringify([e.time,e.type,e.side,e.player,e.player_in,e.player_out]);if(current.has(key))continue;current.add(key);if(!seen.has(key))nuovi.push({...x,e,key});if(first)spokenEvents.add(key);
  const dopo=x.text.replace(/^\d+° minuto: /,"");L.unshift(h("li",{class:x.cls+(e.side==="home"&&m.home_slug==="palermo"||e.side==="away"&&m.away_slug==="palermo"?" rosa":"")},h("b",{text:Number.isFinite(e.time)?e.time+"′":""}),h("span",{"aria-hidden":"true",text:x.icon}),h("p",{text:dopo})));
  if(Number.isFinite(e.time)&&x.label!=="Controllo VAR")punti.push(h("i",{class:e.side+" "+(x.cls||(x.label==="Cambio"?"sub":x.label.includes("rosso")?"red":"yel")),style:"left:"+Math.min(100,e.time/95*100)+"%"}))}
 $("cronaca").hidden=fase==="prima";if(!L.length)L.push(h("li",{},h("p",{text:"Ancora nessun evento."})));if(first||[...seen].join()!==[...current].join())$("events").replaceChildren(...L);
 $("line").hidden=fase==="prima";$("line").replaceChildren(h("u",{style:"width:"+(fase==="fine"?100:Math.min(100,(parseInt(m.live_minute)||0)/95*100))+"%"}),...punti);
 if(!first){const gol=nuovi.filter(x=>x.cls==="goal").pop();if(gol){const sq=R.name(gol.e.side==="home"?m.home:m.away),txt="Gol: "+sq+(gol.e.player?", "+gol.e.player:"");$("flash").textContent=txt;$("hero").classList.add("gol");setTimeout(()=>{$("hero").classList.remove("gol");$("flash").textContent=""},9000);avvisa(txt,partita(m)+" "+R.score(m))}
  if(V){
   const annunci=[],phase=V.phaseClip(t,lastTag),scoreChanged=R.score(m)!==lastScore;
   // Non ripetere gli eventi del passato al primo accesso; non dedurre azioni dal minuto.
   if(!R.ended(m)){for(const x of nuovi){if(spokenEvents.has(x.key))continue;spokenEvents.add(x.key);const k=V.eventClip(x,m);if(k)annunci.push(k)}}
   if(phase)annunci.push(phase);
   if(scoreChanged||phase==="half"||phase==="final")annunci.push(...V.scoreClips(m));
   const minute=Number(m.live_minute),bucket=Number.isFinite(minute)?Math.floor(minute/5):-1;
   if(t==="IN DIRETTA"&&bucket>=1&&bucket!==voiceBucket){
    voiceBucket=bucket;const k=V.contextClip(m,bucket);
    if(!annunci.length&&k&&k!==voiceContext){voiceContext=k;annunci.push(k)}
   }
   speak(annunci);
  }}
 seen=current;lastScore=R.score(m);lastTag=t;
 const S=(Array.isArray(m.stats)?m.stats:[]).filter(s=>statsNames[s.label]&&Number.isFinite(Number(s.home))&&Number.isFinite(Number(s.away)));$("numeri").hidden=!S.length||fase==="prima";
 $("stats").replaceChildren(...S.map(s=>{const a=Number(s.home),b=Number(s.away),w=a+b?a/(a+b)*100:50;return h("div",{class:"rn-stat"},h("div",{},h("b",{text:s.home+(s.suffix||"")}),h("span",{text:statsNames[s.label]}),h("b",{text:s.away+(s.suffix||"")})),h("div",{class:"rn-bar"+(m.home_slug==="palermo"?"":" inv"),"aria-hidden":"true"},h("i",{style:"width:"+w+"%"})))}));
 const x=m.lineups;$("form").hidden=!x||!Array.isArray(x.home_xi)||!x.home_xi.length;if(!$("form").hidden)$("xi").replaceChildren(...["home","away"].map(k=>h("div",{},h("h3",{text:R.name(m[k])+(x[k+"_formation"]?" ("+x[k+"_formation"]+")":"")}),h("ol",{},(x[k+"_xi"]||[]).map(p=>h("li",{},h("b",{text:p.number??""}),h("span",{text:p.name+(p.captain?" (C)":"")})))),(x[k+"_subs"]||[]).length?h("details",{},h("summary",{text:"In panchina"}),h("p",{text:x[k+"_subs"].map(p=>p.name).join(", ")})):null,x[k+"_coach"]?h("p",{class:"rn-small",text:"Allenatore: "+(x[k+"_coach"].name||x[k+"_coach"])}):null)));
}
function classifica(){if(!righe||!match)return;const due=[match.home_slug,match.away_slug],F={W:["V","v"],D:["N","n"],L:["P","p"]};$("classifica").hidden=false;$("tutta").textContent=tutta?"Mostra meno":"Classifica completa";
 $("tab").replaceChildren(...righe.filter((r,i)=>tutta||i<8||due.includes(r.team_slug)).map(r=>h("tr",{class:(due.includes(r.team_slug)?"sq ":"")+(r.team_slug==="palermo"?"pa ":"")+(/upgrade team/i.test(r.promo_name)?"up":/play-?off/i.test(r.promo_name)?"po":/degrad|relegat|play-?out/i.test(r.promo_name)?"giu":"")},h("td",{text:r.pos}),h("th",{scope:"row",text:R.name(r.team)}),h("td",{class:"fo"},[...String(r.form||"")].slice(0,5).map(c=>F[c]?h("i",{class:F[c][1],text:F[c][0]}):null)),h("td",{text:r.p}),h("td",{text:(r.gd>0?"+":"")+r.gd}),h("td",{},h("b",{text:r.pts})))))}
$("tutta").onclick=()=>{tutta=!tutta;classifica()};
/* classifica, precedenti e ultime partite: una volta per partita, e di nuovo quando finisce */
function intorno(m){const k=R.id(m)+R.ended(m);if(contorno===k)return;contorno=k;
 R.table().then(x=>{righe=m.competition==="Italian Serie B"?x:null;classifica()}).catch(()=>{});
 R.recent().then(L=>{$("forma").hidden=!L.length;$("res").replaceChildren(...L.map(riga))}).catch(()=>{});
 R.h2h(m).then(x=>{const s=x.summary||{},L=(x.matches||[]).filter(y=>y.status==="finished"&&y.home_score!=null&&R.id(y)!==R.id(m)).slice(0,5),pa=m.home_slug==="palermo"?s.team1_wins:s.team2_wins,al=m.home_slug==="palermo"?s.team2_wins:s.team1_wins;if(!L.length)return;$("precedenti").hidden=false;$("h2h").replaceChildren(h("span",{},h("b",{text:pa}),pa===1?" vittoria Palermo":" vittorie Palermo"),h("span",{},h("b",{text:s.draws}),s.draws===1?" pareggio":" pareggi"),h("span",{},h("b",{text:al}),(al===1?" vittoria ":" vittorie ")+R.name(m.home_slug==="palermo"?m.away:m.home)));$("h2hL").replaceChildren(...L.map(riga))}).catch(()=>{})}
async function refresh(){if(loading)return;loading=true;try{
 const L=await R.matches(),current=R.today(L)||await R.next();
 if(!current){$("badge").textContent="Fuori onda";$("status").textContent="Nessuna partita in programma, per ora.";return}
 const first=!match||R.id(current)!==R.id(match);if(first){seen.clear();spokenEvents.clear();lastScore="";lastTag="";voiceBucket=-1;voiceContext=""}
 const data=await R.detail(current);lastChecked=Date.now();render(data,first);intorno(data);
 $("status").classList.remove("rn-warning");$("status").textContent=R.live(data)?"Aggiornato alle "+ora(lastChecked)+". Si aggiorna da solo ogni minuto.":R.phase(data)==="prima"&&Date.parse(data.time)<Date.now()?"In attesa del fischio d'inizio.":"";
 }catch(e){$("status").classList.add("rn-warning");if(!lastChecked)$("badge").textContent="Dati non disponibili";$("status").textContent=lastChecked?"Non riesco ad aggiornare: questi dati sono delle "+ora(lastChecked)+". Riprovo da solo.":"Il servizio dati non risponde. Riprovo da solo tra poco: qui non mostriamo risultati inventati."}finally{loading=false;setTimeout(refresh,match&&R.active(match)?60000:120000)}}
setInterval(()=>{if(match&&R.phase(match)==="prima"){tempo();prono(match)}},15000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Date.now()-lastChecked>60000)refresh()});
refresh();
})();
