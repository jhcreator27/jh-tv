/* The temporary channel is intentionally separate from the linear TV schedule. */
(function(){
"use strict";
const link=document.getElementById("rnChannel"),source=document.getElementById("rnChannelSource"),R=window.Rosanero;
if(!link||!R)return;
/* in Home, per tutto il giorno della partita: prima l'orario, poi il risultato */
function oggi(m){const b=document.getElementById("rnHome");b.hidden=!m||(!R.live(m)&&R.day(new Date(m.time))!==R.day())||(R.ended(m)&&m.status!=="finished");if(b.hidden)return;const f=R.phase(m),T=x=>R.name(m.home)+x+R.name(m.away);
 document.getElementById("rnHomeS").textContent=f==="live"?"In diretta"+(m.live_minute!=null?", "+m.live_minute+"′":""):f==="fine"?"Finita":"Oggi alle "+new Date(m.time).toLocaleTimeString("it-IT",{timeZone:"Europe/Rome",hour:"2-digit",minute:"2-digit"});
 document.getElementById("rnHomeT").textContent=f==="prima"?T("–"):T(" "+R.score(m).replace(/ /g,"")+" ");document.getElementById("rnHomeB").textContent=f==="fine"?"Com'è andata":f==="live"?"Segui la cronaca":"Fai il pronostico"}
async function update(){let delay=300000;try{const matches=await R.matches(),m=matches.find(x=>R.active(x));oggi(R.today(matches));link.hidden=!m;source.hidden=!m;if(m){document.getElementById("rnChannelTitle").textContent=m.home+" – "+m.away;document.getElementById("rnChannelLabel").textContent=R.live(m)?"IN DIRETTA":"PRE-PARTITA";delay=60000}else{const soon=matches.find(x=>x.status==="upcoming"&&Date.parse(x.time)-Date.now()<30*60000);if(soon)delay=60000}}catch(e){link.hidden=true;source.hidden=true;delay=60000}finally{setTimeout(update,delay)}}
update();
})();
