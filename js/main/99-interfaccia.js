/* Unica porta verso i moduli esterni (js/jhtv-account.js e gli altri moduli account).
   Le parti di js/main/ condividono i nomi dentro un solo blocco; da fuori si passa SOLO da qui.
   Aggiungere una funzione qui è una scelta esplicita: il resto dello script resta chiuso. */
window.jhLib=()=>LIB||[];
window.jhRefresh=()=>{try{hxSync()}catch(e){}try{renderProfile()}catch(e){}};
function setCreatorVideos(list){EXTRA_LIB=(list||[]).filter(v=>/^[\w-]{11}$/.test(v.yt||"")).map((v,i)=>{const it={id:"cr"+i,title:String(v.title||"").slice(0,120),sub:"Creator JH TV · da "+v.channel,vid:v.yt,dur:v.dur>0?v.dur:3600,f:"film",tipo:"normale",gen:(v.cats||[]).join(", "),dir:"Autorizzazione del creator",ev:false,on:true,note:"",cr:v.channel,pub:v.pub||"",plot:String(v.desc||"").slice(0,600),cast:"",yr:v.yr||"",src:"creator",owner:v.owner};it.prio=false;it.cats=catParse(it.gen,it);it.gen=it.cats.join(" · ");return it});if(LIB)loadLib()}
/* Capodanno (js/jhtv-capodanno.js): alla mezzanotte la Diretta lascia il video alla festa e poi riprende da sola, come un'interruzione di rete */
window.jhCapoTv={ferma(){if(!playing||mode==="off")return false;killPlayer();clearTimeout(gfxT);clearTimeout(promoT);GFXCUR=0;mode="capo";tv.classList.remove("yt","hasbrk");tv.innerHTML='<div class="idn"></div>';updNow();return true},
 riprendi(){if(playing&&mode==="capo"){mode="prog";prog()}}};
