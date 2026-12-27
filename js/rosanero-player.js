(function(){
"use strict";
const R=window.Rosanero,$=id=>document.getElementById(id);
let match=null,lastChecked=0,seen=new Set(),lastScore="",lastTag="",voice=null,enabled=false,loading=false;
const synth=window.speechSynthesis;
function chooseVoice(){return synth&&synth.getVoices().find(v=>/^it[-_]/i.test(v.lang)&&/\b(male|uomo|maschile|diego|luca|marco|giuseppe|cosimo|giorgio|alessandro|andrea|antonio|paolo|enrico|fabio|matteo)\b/i.test(v.name))}
function speak(t){if(!enabled||!voice||!t)return;const u=new SpeechSynthesisUtterance(t);u.voice=voice;u.lang="it-IT";u.rate=1.02;u.pitch=1;synth.speak(u)}
$("speak").onclick=()=>{if(enabled){enabled=false;synth.cancel();$("speak").textContent="🔊 Attiva voce maschile";return}
 voice=chooseVoice();if(!voice){$("voiceInfo").textContent="Non è disponibile una voce italiana maschile riconosciuta. Installa una voce maschile italiana nelle impostazioni vocali del dispositivo e riprova. La cronaca scritta resta disponibile.";return}
 enabled=true;$("speak").textContent="🔇 Disattiva voce";$("voiceInfo").textContent="Voce: "+voice.name+". Legge gli eventi confermati dal feed.";
 speak(match?match.home+" contro "+match.away+". "+R.tag(match)+". "+(match.home_score!=null?"Risultato "+match.home_score+" a "+match.away_score+".":"In attesa del calcio d'inizio."):"Diretta Rosanero. In attesa della prossima partita.");};
$("full").onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if($("rnMain").requestFullscreen)$("rnMain").requestFullscreen().catch(()=>{});};
const statsNames={"Ball Possession":"Possesso palla","Shots on Target":"Tiri in porta","Shots off Target":"Tiri fuori","Corners":"Calci d’angolo","Yellow Cards":"Ammonizioni","Red Cards":"Espulsioni"};
function render(m,first=false,allowSpeech=true){
 match=m;const t=R.tag(m);$("badge").textContent=t;$("badge").dataset.live=String(R.live(m));$("homeName").textContent=m.home;$("awayName").textContent=m.away;$("home").dataset.palermo=String(m.home_slug==="palermo");$("away").dataset.palermo=String(m.away_slug==="palermo");$("score").textContent=R.score(m);$("title").textContent=(m.competition==="Italian Serie B"?"Serie B":m.competition||"Calcio")+" · "+R.when(m);$("minute").textContent=R.live(m)&&m.live_minute!==null&&m.live_minute!==undefined?String(m.live_minute)+"′":m.status==="finished"?"FINALE":m.status==="upcoming"?"Attesa":t;
 $("where").textContent=(m.venue?"Stadio "+m.venue+" · ":"")+"Orario italiano";const fragment=document.createDocumentFragment(),newEvents=[],current=new Set();
 const inc=Array.isArray(m.incidents)?m.incidents:[];for(const e of inc){const item=R.eventText(e,m);if(!item)continue;const key=JSON.stringify([e.time,e.type,e.side,e.player,e.player_in,e.player_out]);if(current.has(key))continue;current.add(key);if(!seen.has(key))newEvents.push(item);const li=document.createElement("li"),ico=document.createElement("span");ico.textContent=item.icon;li.className=item.cls;li.append(ico,document.createTextNode(item.text));fragment.prepend(li)}
 if(!fragment.childNodes.length){const li=document.createElement("li");li.textContent="Nessun evento disponibile dal feed.";fragment.append(li)}
 if(first||JSON.stringify([...seen])!==JSON.stringify([...current]))$("events").replaceChildren(fragment);
 if(allowSpeech&&!first){if(t!==lastTag)speak(t==="FINALE"?"Fischio finale.":t==="INTERVALLO"?"Intervallo.":t==="IN DIRETTA"?"La partita è in corso.":"");if(!R.ended(m))newEvents.forEach(e=>speak(e.text));if(R.score(m)!==lastScore&&m.home_score!=null)speak("Risultato: "+m.home+" "+m.home_score+", "+m.away+" "+m.away_score+".")}
 seen=current;lastScore=R.score(m);lastTag=t;
 $("stats").replaceChildren();for(const s of Array.isArray(m.stats)?m.stats:[]){if(!statsNames[s.label]||!Number.isFinite(Number(s.home))||!Number.isFinite(Number(s.away)))continue;const row=document.createElement("div");row.className="rn-stat";const label=document.createElement("div");for(const txt of [s.home+(s.suffix||""),statsNames[s.label],s.away+(s.suffix||"")]){const span=document.createElement("span");span.textContent=txt;label.append(span)}const bar=document.createElement("progress");bar.max=100;bar.value=Math.max(0,Math.min(100,Number(s.home_pct)||0));bar.setAttribute("aria-label",statsNames[s.label]);row.append(label,bar);$("stats").append(row)}
}
async function refresh(){if(loading)return;loading=true;try{
 const today=await R.matches();let current=R.select(today)||today.find(m=>R.ended(m)&&R.id(m)===R.id(match));
 if(!current){current=await R.next()}
 if(!current){$("badge").textContent="FUORI ONDA";$("status").textContent="Nessuna partita in programma disponibile.";return}
 const first=!match||R.id(current)!==R.id(match);
 if(first){seen.clear();lastScore="";lastTag=""}
 const data=await R.detail(current);lastChecked=Date.now();render(data,first);
 $("status").classList.remove("rn-warning");$("status").textContent=R.active(data)?"Aggiornamenti automatici · ultimo controllo "+new Date(lastChecked).toLocaleTimeString("it-IT",{timeZone:"Europe/Rome"}):data.status==="finished"?"Partita terminata. Il canale è fuori onda.":"Fuori onda · il canale si apre 15 minuti prima della partita.";
 }catch(e){$("badge").textContent="DATI NON DISPONIBILI";$("badge").dataset.live="false";$("status").classList.add("rn-warning");$("status").textContent=lastChecked?"Dati non aggiornati: ultimo controllo riuscito alle "+new Date(lastChecked).toLocaleTimeString("it-IT",{timeZone:"Europe/Rome"})+". In attesa del ripristino.":"Impossibile raggiungere il feed. Nessun risultato o cronometro simulato.";}finally{loading=false;setTimeout(refresh,match&&R.active(match)?60000:120000)}}
 refresh();
})();
