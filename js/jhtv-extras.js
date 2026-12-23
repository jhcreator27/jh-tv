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
