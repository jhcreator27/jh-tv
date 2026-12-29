/* Anche le puntate nell'archivio Talk sono On Demand. */
if(window.JHTVAudience)window.JHTVAudience.start(()=>{
 const box=document.getElementById("talk-player");
 if(!box||box.hidden)return null;
 const s=window.JHTVAudience.native(box.querySelector("video"));
 return s?{...s,mode:"ondemand",channel:""}:null;
});
