/* Unica porta verso i moduli esterni (js/jhtv-account.js e gli altri moduli account).
   Le parti di js/main/ condividono i nomi dentro un solo blocco; da fuori si passa SOLO da qui.
   Aggiungere una funzione qui è una scelta esplicita: il resto dello script resta chiuso. */
window.jhLib=()=>LIB||[];
window.jhRefresh=()=>{try{hxSync()}catch(e){}try{renderProfile()}catch(e){}};
function setCreatorVideos(list){EXTRA_LIB=(list||[]).filter(v=>/^[\w-]{11}$/.test(v.yt||"")).map((v,i)=>{const it={id:"cr"+i,title:String(v.title||"").slice(0,120),sub:"Creator JH TV · da "+v.channel,vid:v.yt,dur:v.dur>0?v.dur:3600,f:"film",tipo:"normale",gen:(v.cats||[]).join(", "),dir:"Autorizzazione del creator",ev:false,on:true,note:"",cr:v.channel,pub:v.pub||"",plot:String(v.desc||"").slice(0,600),cast:"",yr:v.yr||"",src:"creator",owner:v.owner};it.prio=false;it.cats=catParse(it.gen,it);it.gen=it.cats.join(" · ");return it});if(LIB)loadLib()}
/* Capodanno (js/jhtv-capodanno.js): alla mezzanotte la Diretta lascia il video alla festa e poi riprende da sola, come un'interruzione di rete */
window.jhCapoTv={ferma(){if(!playing||mode==="off")return false;killPlayer();clearTimeout(gfxT);clearTimeout(promoT);GFXCUR=0;mode="capo";tv.classList.remove("yt","hasbrk");tv.innerHTML='<div class="idn"></div>';updNow();return true},
 riprendi(){if(playing&&mode==="capo"){mode="prog";prog()}},
 /* la scaletta della notte su JH TV, dal palinsesto vero: le parti dello Speciale sono un appuntamento solo; at/end in millisecondi */
 notte(t){if(!LIB)return[];const M=Date.parse("2027-01-01T00:00:00+01:00"),d0=tgRomeDate();d0.setHours(0,0,0,0);const R=[];
  for(const dd of [0,1]){const L=epgList("jhtv",dd),E=epgEnds(L),z=Date.parse(tgDateKey(new Date(d0.getFullYear(),d0.getMonth(),d0.getDate()+dd))+"T00:00:00+01:00");
   L.forEach((p,j)=>{if(isSpot(p)||!p[1]||tgIs(p)||String(p[4])==="sp2026:countdown"||z+E[j]*6e4<M-108e5)return;const f=epgFilm(L,E,j),at=z+p[5]*6e4,end=z+f.e*6e4,u=R[R.length-1],ora=at<=t&&t<end;if((!ora&&(end-at<15e5||epgRipresa(L,p)))||R.some(r=>r.at===at))return;
    if(special2026Is(p)){if(u&&u.sp){u.end=end;return}R.push({sp:true,at,end,t:"Speciale 2026",s:"In quattro parti, fino al conto alla rovescia"});return}
    R.push({at,end,t:String(p[1]).replace(/^🎄\s*/,""),s:formatIs(p)?"JH ORIGINALS":p[6]>=3600||tgOffset(p)?"Film":String(p[2]||"")})})}
  return t<M?R.filter(r=>r.end>Math.max(t,M-108e5)&&r.end<=M).slice(-2).concat({at:M,end:M+6e5,t:"Buon 2027!",s:"Fuochi e auguri a tutto schermo"},R.filter(r=>r.at>=M).slice(0,1).map(r=>({...r,s:"Il primo film del 2027"}))):R.filter(r=>r.end>t).slice(0,4)},
 calendario(){const M=Date.parse("2027-01-01T00:00:00+01:00"),S=window.jhCapoTv.notte(Date.now()).find(r=>r.sp),E=(at,t,s,min)=>icsEvent([0,t,s,"","",0,min*60],at,"jhtv");icsSave(icsFile([...(S?[E(S.at,S.t,S.s,(S.end-S.at)/6e4)]:[]),E(M,"Buon 2027","Conto alla rovescia e auguri",10)]),"Capodanno su JH TV")}};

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
