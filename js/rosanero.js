/* Diretta Rosanero: SportScore public documented API, attribution required. */
(function(root){
  "use strict";
  const API="https://sportscore.com/api/v1/", MIN=60000;
  const rome=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit"});
  function day(now=new Date()){const p=Object.fromEntries(rome.formatToParts(now).map(x=>[x.type,x.value]));return p.year+"-"+p.month+"-"+p.day}
  const own=m=>m&&(m.home_slug==="palermo"||m.away_slug==="palermo");
  const live=m=>!!m&&["live","in_progress","inprogress","halftime","half_time"].includes(String(m.status).toLowerCase());
  const ended=m=>!!m&&["finished","cancelled","canceled","postponed","abandoned","awarded","not_played"].includes(String(m.status).toLowerCase());
  const id=m=>String(m&&m.id||m&&m.url||"").split("/").filter(Boolean).pop()||"";
  function active(m,now=Date.now()){if(!own(m)||ended(m))return false;if(live(m))return true;const k=Date.parse(m.time);return m.status==="upcoming"&&Number.isFinite(k)&&now>=k-15*MIN&&now<=k+30*MIN}
  function select(matches,now=Date.now()){return matches.filter(own).find(m=>active(m,now))||matches.filter(own).find(m=>m.status==="upcoming"&&Date.parse(m.time)>now)||null}
  async function get(path,params){const url=new URL(path,API);Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,v));const ctrl=new AbortController();const timeout=setTimeout(()=>ctrl.abort(),12000);try{const r=await fetch(url,{signal:ctrl.signal,credentials:"omit",cache:"no-cache"});if(!r.ok)throw Error("Feed "+r.status);return await r.json()}finally{clearTimeout(timeout)}}
  const matches=async()=>{const x=await get("fixtures/",{sport:"football",date:day(),team:"palermo"});if(!Array.isArray(x.matches))throw Error("Feed non valido");return x.matches.filter(own)};
  const detail=async m=>{const x=await get("match/",{sport:"football",id:id(m)});if(!own(x.match)||id(x.match)!==id(m))throw Error("Partita non valida");return x.match};
  const next=async()=>{const x=await get("team/",{sport:"football",slug:"palermo",limit:5});return select(Array.isArray(x.matches)?x.matches:[])};
  function eventText(e,m){
    const type=String(e.type||"").toLowerCase(),team=e.side==="home"?m.home:e.side==="away"?m.away:"",p=e.player||"",min=Number.isFinite(Number(e.time))&&e.time!==null?e.time+"° minuto: ":"";
    let label="",icon="•",cls="";
    if(e.is_goal||["goal","penalty goal","own goal"].includes(type)){label=type.includes("penalty")?"Gol su rigore":type.includes("own")?"Autogol":"Gol";icon="⚽";cls="goal"}
    else if(e.is_sub||type==="substitution"){label="Cambio";icon="↔";return{label,icon,cls,text:min+label+(team?" per "+team:"")+(e.player_in?". Entra "+e.player_in:"")+(e.player_out?", esce "+e.player_out:"")+".",minute:e.time}}
    else if(type.includes("yellow")||type.includes("red")){label=type.includes("red")?"Cartellino rosso":"Ammonizione";icon=type.includes("red")?"🟥":"🟨"}
    else if(type==="var"){label="Controllo VAR";icon="▣"}
    else if(/penalty/.test(type)&&/miss|saved/.test(type)){label="Rigore sbagliato";icon="✕"}
    else return null;
    return {label,icon,cls,text:min+label+(p?" di "+p:"")+(team?" ("+team+")":"")+".",minute:e.time};
  }
  const score=m=>m&&m.home_score!=null&&m.away_score!=null?String(m.home_score)+" – "+String(m.away_score):"— : —";
  const tag=m=>!m?"FUORI ONDA":ended(m)?m.status==="finished"?"FINALE":"PARTITA NON IN CORSO":live(m)?/^(half[ -]?time|interval|intervallo|ht)$/i.test(String(m.status_text||""))||/^(halftime|half_time)$/i.test(String(m.status))?"INTERVALLO":"IN DIRETTA":active(m)?"PRE-PARTITA":"FUORI ONDA";
  const when=m=>new Intl.DateTimeFormat("it-IT",{timeZone:"Europe/Rome",weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"}).format(new Date(m.time));
  /* classifica e precedenti: contorno, se mancano la pagina vive lo stesso */
  const table=async()=>{const x=await get("standings/",{sport:"football",slug:"italian-serie-b"});const rows=x.tables&&x.tables[0]&&x.tables[0].rows;if(!Array.isArray(rows))throw Error("Classifica non valida");return rows};
  const h2h=async m=>get("h2h/",{sport:"football",team1:m.home_slug,team2:m.away_slug});
  const recent=async()=>{const x=await get("team/",{sport:"football",slug:"palermo",limit:10});return(Array.isArray(x.matches)?x.matches:[]).filter(m=>own(m)&&m.status==="finished"&&m.home_score!=null).sort((a,b)=>Date.parse(b.time)-Date.parse(a.time)).slice(0,5)};
  const NAMES={"ACD Virtus Entella":"Virtus Entella","SudTirol":"Südtirol"},name=t=>NAMES[t]||String(t||"");
  /* prima, live o fine: decide che cosa mostra la pagina */
  const phase=m=>ended(m)?"fine":live(m)?"live":"prima";
  /* la partita di oggi resta in pagina anche finita, fino a mezzanotte */
  const today=(L,now=Date.now())=>select(L,now)||L.filter(own).find(m=>m.status==="finished")||null;
  function countdown(t,now=Date.now()){const s=Math.max(0,Math.round((Date.parse(t)-now)/1000)),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return s<60?"Si comincia":d?d+(d===1?" giorno e ":" giorni e ")+h+" h":h?h+" h "+String(m).padStart(2,"0")+" min":m+" min"}
  function scorers(m,side){const G=new Map();for(const e of Array.isArray(m.incidents)?m.incidents:[]){const x=eventText(e,m);if(!x||x.cls!=="goal"||e.side!==side)continue;const n=(e.player||"Gol").split(" ").pop();if(!G.has(n))G.set(n,[]);G.get(n).push((Number.isFinite(e.time)?e.time+"′":"")+(x.label.includes("rigore")?" rig.":x.label==="Autogol"?" aut.":""))}return[...G].map(([n,t])=>n+" "+t.join(", "))}
  /* esito del pronostico salvato sul dispositivo */
  function verdict(p,m){if(!p||m.home_score==null)return"";const s=x=>Math.sign(x);return p.h===m.home_score&&p.a===m.away_score?"esatto":s(p.h-p.a)===s(m.home_score-m.away_score)?"esito":"no"}
  const lib={table,h2h,recent,name,phase,today,countdown,scorers,verdict,day,own,live,ended,active,select,eventText,score,tag,id,matches,detail,next,when};
  if(typeof module==="object")module.exports=lib;else root.Rosanero=lib;
})(typeof window==="undefined"?globalThis:window);
