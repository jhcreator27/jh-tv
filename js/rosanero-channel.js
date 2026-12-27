/* The temporary channel is intentionally separate from the linear TV schedule. */
(function(){
"use strict";
const link=document.getElementById("rnChannel"),source=document.getElementById("rnChannelSource"),R=window.Rosanero;
if(!link||!R)return;
async function update(){let delay=300000;try{const matches=await R.matches(),m=matches.find(x=>R.active(x));link.hidden=!m;source.hidden=!m;if(m){document.getElementById("rnChannelTitle").textContent=m.home+" – "+m.away;document.getElementById("rnChannelLabel").textContent=R.live(m)?"IN DIRETTA":"PRE-PARTITA";delay=60000}else{const soon=matches.find(x=>x.status==="upcoming"&&Date.parse(x.time)-Date.now()<30*60000);if(soon)delay=60000}}catch(e){link.hidden=true;source.hidden=true;delay=60000}finally{setTimeout(update,delay)}}
update();
})();
