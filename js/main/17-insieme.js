/* ===== Guardatelo insieme: chi apre l'invito vede il film partire alla stessa ora. Niente server: il punto giusto è l'orologio (adesso − inizio) ===== */
let GI=null,giScelta=false;
const giOk=g=>!!g&&/^[\w-]{11}$/.test(g.vid)&&g.at>Date.now()-6*36e5&&g.at<Date.now()+30*864e5;
const giSalva=g=>{GI=g;try{g?localStorage.setItem("jh_ins",JSON.stringify({vid:g.vid,at:g.at})):localStorage.removeItem("jh_ins")}catch(e){}};
{const u=new URL(location.href),s=u.searchParams.get("insieme"),v=(location.hash.match(/^#guarda\/([\w-]{11})/)||[])[1];
 if(s){const g={vid:v,at:+s*1000};u.searchParams.delete("insieme");history.replaceState(null,"",u.pathname+u.search+u.hash);if(giOk(g))giSalva(g);else toast("Questo invito è scaduto: il film lo puoi vedere lo stesso")}
 else{const g=wpLS("jh_ins",null);if(giOk(g))GI=g}}
const giDi=()=>GI&&WP.vid===GI.vid;
const giQuando=at=>{const d=new Date(at),k=Math.round((new Date(at).setHours(0,0,0,0)-new Date().setHours(0,0,0,0))/864e5);return(k===0?"oggi":k===1?"domani":GGL[d.getDay()].toLowerCase()+" "+d.getDate()+" "+MM[d.getMonth()])+" alle "+hhmm(d.getHours()*60+d.getMinutes())};
const giTra=s=>s>=3600?Math.floor(s/3600)+" h "+Math.floor(s%3600/60)+" min":Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");
function giManda(){const t=document.getElementById("wt").textContent;utManda("Guardiamo «"+t+"» insieme su JH TV? Si comincia "+giQuando(GI.at)+". Apri il link: il film parte per tutti nello stesso momento.",wpUrl(GI.vid)+"?insieme="+Math.round(GI.at/1000))}
function giAvvia(at){giSalva({vid:WP.vid,at});giScelta=false;giTick();giPaint();giManda()}
function giStato(){if(!giDi())return"";const t=(Date.now()-GI.at)/1000;if(t<0)return"attesa";try{if(![1,3].includes(odPl.getPlayerState()))return"fermo";return Math.abs(t-odPl.getCurrentTime())>8?"fuori":"insieme"}catch(e){return"fermo"}}
function giPaint(){const b=document.getElementById("wins");if(!b)return;const st=giStato(),k=[WP.vid,st,giScelta].join("|");
 if(b.dataset.k!==k){b.dataset.k=k;const sera=new Date().setHours(21,0,0,0);
  b.innerHTML=st?`<p><b id="giT"></b><small>${st==="attesa"?"Il film parte da solo, per tutti nello stesso momento.":st==="insieme"?"Siete allo stesso punto. Scrivetevi nella vostra chat.":st==="fermo"?"Gli altri stanno guardando.":"Gli altri sono a un altro punto del film."}</small></p><div class="winb">${st==="fermo"||st==="fuori"?`<button type="button" class="main" data-gi="pari">${st==="fermo"?"Entra":"Torna in pari"}</button>`:""}<button type="button" data-gi="manda">Manda l'invito</button><button type="button" data-gi="via">Lascia</button></div>`
  :giScelta?`<p><b>Quando si comincia?</b><small>Scelto l'orario, mandi il link a chi vuoi.</small></p><div class="winb"><button type="button" data-gi="5">Tra 5 minuti</button>${sera-Date.now()>9e5?'<button type="button" data-gi="sera">Stasera alle 21:00</button>':""}<label>Oppure<input type="datetime-local" id="giQ" aria-label="Giorno e ora"></label><button type="button" data-gi="ora">Scegli e manda</button><button type="button" data-gi="no">Annulla</button></div>`
  :`<p><b>Guardatelo insieme, ognuno a casa sua</b><small>Mandi un link: il film parte per tutti nello stesso momento.</small></p><div class="winb"><button type="button" data-gi="apri">Invita qualcuno</button></div>`}
 const e=document.getElementById("giT");if(e){const s=(GI.at-Date.now())/1000,x=st==="attesa"?"Si comincia tra "+giTra(s)+(s>3600?", "+giQuando(GI.at):""):st==="insieme"?"State guardando insieme":st==="fermo"?"È già cominciato":(()=>{const d=Math.round(-s-odPl.getCurrentTime()),a=Math.abs(d);return"Sei "+(d>0?"indietro":"avanti")+" di "+(a<60?a+" secondi":Math.round(a/60)+" min")})();if(e.textContent!==x)e.textContent=x}}
/* prima dell'ora il film resta fermo all'inizio; all'ora giusta (o entrando dopo) va al punto degli altri; poi decide chi guarda */
function giPari(){try{odPl.seekTo(Math.max(0,(Date.now()-GI.at)/1000),true);odPl.playVideo()}catch(e){}}
function giTick(){if(!giDi()||!odPl||!odPl.getPlayerState)return;let d=0,s=-1;try{d=odPl.getDuration();s=odPl.getPlayerState()}catch(e){return}const t=(Date.now()-GI.at)/1000;
 if(d>60&&t>d){giSalva(null);giPaint();return}
 if(t<0){GI.via=0;if(s===1||s===3){try{odPl.pauseVideo();odPl.seekTo(0,true)}catch(e){}}}else if(!GI.via&&d>0){GI.via=1;giPari()}
 giPaint()}
setInterval(giTick,500);
document.getElementById("wins").addEventListener("click",e=>{const b=e.target.closest("[data-gi]");if(!b)return;const k=b.dataset.gi,torna=()=>{giPaint();const f=document.querySelector("#wins button");if(f)f.focus({preventScroll:true})};
 if(k==="apri"||k==="no"){giScelta=k==="apri";torna()}else if(k==="5")giAvvia(Date.now()+3e5);else if(k==="sera")giAvvia(new Date().setHours(21,0,0,0));
 else if(k==="ora"){const i=document.getElementById("giQ"),at=new Date(i.value).getTime();if(!(at>Date.now()&&at<Date.now()+30*864e5)){toast(at?"Scegli un orario nei prossimi 30 giorni":"Scegli giorno e ora");i.focus();return}giAvvia(at)}
 else if(k==="manda")giManda();else if(k==="pari"){GI.via=1;giPari()}else if(k==="via"){giSalva(null);torna()}});
