/* JH TV: piccole aggiunte (estratte da index.html, invariate). */
(()=>{const b=document.getElementById("jtop");const rm=matchMedia("(prefers-reduced-motion:reduce)").matches;let t=0;
const up=()=>{t=0;b.classList.toggle("on",scrollY>700)};addEventListener("scroll",()=>{if(!t)t=requestAnimationFrame(()=>{t=0;up()})},{passive:true});up();
b.addEventListener("click",()=>scrollTo({top:0,behavior:rm?"auto":"smooth"}))})();

/* ===== Backup dati locali: esporta e importa liste, preferiti, progressi e promemoria ===== */
const bkSay=m=>{const el=document.getElementById("bkmsg");if(el)el.textContent=m};
const BK_KEYS=["jh_mylist","jh_follow","jh_favch","jh_likes","jh_od","jh_rem","jh_rems","jh_theme","jh_odv","jh_lastch"];
document.getElementById("profilo").addEventListener("click",e=>{const b=e.target.closest("[data-bk]");if(!b)return;
 if(b.dataset.bk==="exp"){const d={};BK_KEYS.forEach(k=>{try{const v=localStorage.getItem(k);if(v!==null)d[k]=v}catch(err){}});
  const blob=new Blob([JSON.stringify({app:"jhtv-backup",v:1,date:new Date().toISOString(),data:d},null,2)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="jhtv-backup-"+new Date().toISOString().slice(0,10)+".json";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);bkSay("Backup esportato");return}
 if(b.dataset.bk==="imp"){document.getElementById("bkFile").click()}});
document.getElementById("profilo").addEventListener("change",e=>{if(e.target.id!=="bkFile")return;const f=e.target.files&&e.target.files[0];e.target.value="";if(!f)return;
 if(f.size>300000){bkSay("File troppo grande per un backup JH TV");return}
 const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(String(r.result));if(!j||j.app!=="jhtv-backup"||!j.data||typeof j.data!=="object"){bkSay("Questo file non è un backup di JH TV");return}
   let n=0;BK_KEYS.forEach(k=>{const v=j.data[k];if(typeof v!=="string")return;try{JSON.parse(v);localStorage.setItem(k,v);n++}catch(err){}});
   bkSay("Backup importato: "+n+" dati ripristinati. Ricarico la pagina…");setTimeout(()=>location.reload(),1200)}catch(err){bkSay("Impossibile leggere il backup")}};
 r.readAsText(f)});

/* Televisori e telefoni di qualche anno fa non conoscono light-dark() nei fogli di stile e perdono colori e bordi:
   qui i fogli vengono riletti e ogni light-dark(chiaro, scuro) diventa il colore del tema in uso. */
function ldPlain(css,light){let o="",i=0;for(;;){const j=css.indexOf("light-dark(",i);if(j<0)return o+css.slice(i);let k=j+11,d=0,c=-1;for(;k<css.length;k++){const x=css[k];if(x==="(")d++;else if(x===")"){if(!d)break;d--}else if(x===","&&!d&&c<0)c=k}
 o+=css.slice(i,j)+css.slice(light?j+11:c+1,light?c:k).trim();i=k+1}}
(async()=>{try{if(CSS.supports("color","light-dark(#000,#fff)"))return;const S=[];
 for(const el of document.querySelectorAll('link[rel=stylesheet][href^="css/"],style')){const t=el.tagName==="LINK"?await(await fetch(el.href)).text():el.textContent;if(!t.includes("light-dark("))continue;const s=document.createElement("style");el.replaceWith(s);S.push([s,t.replace(/url\((["']?)\.\.\//g,"url($1./")])}
 const paint=()=>{const l=document.documentElement.classList.contains("light");S.forEach(([s,t])=>{s.textContent=ldPlain(t,l)})};paint();
 let was=document.documentElement.classList.contains("light");new MutationObserver(()=>{const l=document.documentElement.classList.contains("light");if(l!==was){was=l;paint()}}).observe(document.documentElement,{attributes:true,attributeFilter:["class"]})}catch(e){}})();
