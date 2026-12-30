/* Unica porta verso i moduli esterni (js/jhtv-account.js e gli altri moduli account).
   Le parti di js/main/ condividono i nomi dentro un solo blocco; da fuori si passa SOLO da qui.
   Aggiungere una funzione qui è una scelta esplicita: il resto dello script resta chiuso. */
window.jhLib=()=>LIB||[];
window.jhRefresh=()=>{try{hxSync()}catch(e){}try{renderProfile()}catch(e){}};
function setCreatorVideos(list){EXTRA_LIB=(list||[]).filter(v=>/^[\w-]{11}$/.test(v.yt||"")).map((v,i)=>{const it={id:"cr"+i,title:String(v.title||"").slice(0,120),sub:"Creator JH TV · da "+v.channel,vid:v.yt,dur:v.dur>0?v.dur:3600,f:"film",tipo:"normale",gen:(v.cats||[]).join(", "),dir:"Autorizzazione del creator",ev:false,on:true,note:"",cr:v.channel,pub:v.pub||"",plot:String(v.desc||"").slice(0,600),cast:"",yr:v.yr||"",src:"creator",owner:v.owner};it.prio=false;it.cats=catParse(it.gen,it);it.gen=it.cats.join(" · ");return it});if(LIB)loadLib()}
/* Capodanno (js/jhtv-capodanno.js): alla mezzanotte la Diretta lascia il video alla festa e poi riprende da sola, come un'interruzione di rete */
window.jhCapoTv={ferma(){if(!playing||mode==="off")return false;killPlayer();clearTimeout(gfxT);clearTimeout(promoT);GFXCUR=0;mode="capo";tv.classList.remove("yt","hasbrk");tv.innerHTML='<div class="idn"></div>';updNow();return true},
 riprendi(){if(playing&&mode==="capo"){mode="prog";prog()}}};

/* Solo la finestra effettiva di La Sfida sul canale generalista. */
window.jhQuizLiveContext=()=>{try{const s=slot();if(!playing||CH!=="jhtv"||s.gap||!quizIs(s.p))return null;const e=JHQuiz.byId(String(s.p[4]).slice(5));return e&&e.id<"qz_20261230"?{id:e.id,title:e.title,date:e.date,cutoffAt:e.cutoffAt,availableAt:e.availableAt}:null}catch(e){return null}};
window.jhQuizParseAnswers=s=>JHQuiz.parseAnswers(s);
window.jhQuizArchiveContext=()=>{try{const q=WP.it?.quiz;return WP.vid===q?.id&&q.id<"qz_20261230"&&wpQuizAvailable(q)&&!document.getElementById("wpg").hidden?q:null}catch(e){return null}};

/* Interazione solo per produzioni studio esplicitamente autorizzate e realmente in onda.
   Nessun fallback al catalogo, tag Originals o titolo YouTube. Regia può leggere la
   stessa finestra senza accendere il video. */
window.jhQuizInteractiveRequired=id=>typeof id==="string"&&/^qz_\d{8}$/.test(id)&&id>="qz_20261230";
// Stable channel context, independent of every News bulletin, Talk or day.
window.jhNewsLiveContext=()=>({id:"jhnews",format:"jh-news",kind:"studio",title:"JH NEWS · Diretta 24h",channel:"news",startAt:0,endAt:4102444800000,continuous:true});
window.jhStudioLiveContext=(idle=false)=>{try{
 if(!playing&&!idle)return null;
 if(CH==="news")return window.jhNewsLiveContext();
 const s=slot();if(s.gap||CH!=="jhtv")return null;
 const mark=String(s.p[4]||""),id=mark.slice(mark.indexOf(":")+1),v=tv.querySelector("video[data-talk-id]");let e,format,kind;
 if(talkIs(s.p)){e=JHTalk.byId(id);format="jh-talk-show";kind="studio"}
 else if(CH==="jhtv"&&quizIs(s.p)&&window.jhQuizInteractiveRequired(id)){e=JHQuiz.byId(id);format="la-sfida";kind="quiz"}
 else if(formatIs(s.p)){e=fpById(id);format=e?.format;kind="studio";if(!["jh-wrestling-show","batticuore-rosanero","jh-nerdverse"].includes(format))return null}
 else return null;
 if(!e||!e.url||(!idle&&(!v||v.dataset.talkId!==id)))return null;
 const now=Date.now(),rome=tgRomeDate(new Date(now)),mid=now-now%1000-(rome.getHours()*3600+rome.getMinutes()*60+rome.getSeconds())*1000;
 const startAt=mid+Math.round(s.p[5]*60000),endAt=startAt+s.p[6]*1000;
 if(now<startAt||now>=endAt)return null;
 return{id,format,kind,title:e.title,date:e.date,channel:CH,duration:e.duration,startAt,endAt,cutoffAt:e.cutoffAt,availableAt:e.availableAt,videoTime:v?.currentTime??null};
 }catch(e){return null}};
window.jhChoiceArchiveContext=()=>{try{const e=WP.it?.quiz,v=document.getElementById("odp");if(!e||!window.jhQuizInteractiveRequired(e.id)||WP.vid!==e.id||!wpQuizAvailable(e)||!v||document.getElementById("wpg").hidden)return null;
 return{id:e.id,kind:"quiz",format:"la-sfida",title:e.title,duration:e.duration,cutoffAt:e.cutoffAt,availableAt:e.availableAt,videoTime:v.currentTime,archive:true};
 }catch(e){return null}};
