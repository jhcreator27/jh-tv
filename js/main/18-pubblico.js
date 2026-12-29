/* Misurazione delle riproduzioni: nessuna modifica al player o al palinsesto. */
if(window.JHTVAudience)window.JHTVAudience.start(()=>{
 const A=window.JHTVAudience, od=document.getElementById("odm");
 if(od?.classList.contains("on")){
  const s=A.native(document.getElementById("odp"))||A.youtube(odPl);
  return s?{...s,mode:"ondemand",channel:""}:null;
 }
 const fp=document.getElementById("fp-player");
 if(fp&&!fp.hidden&&!document.getElementById("jhformat")?.classList.contains("pgoff")){
  const s=A.native(document.getElementById("fpvideo"));
  return s?{...s,mode:"ondemand",channel:""}:null;
 }
 if(!playing||!["prog","filler","talk","tg","intro"].includes(mode))return null;
 const s=A.native(tv.querySelector("video:not(.pbg)"))||A.youtube(player);
 return s?{...s,mode:"live",channel:CH}:null;
});
