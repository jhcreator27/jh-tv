/* Redazione JH NEWS. Gli orari sono i minuti del giorno italiano; la durata
   riservata è stabile, indipendente dalla rete e dalla durata dei file. */
const TG_LEGACY_WINDOWS=[{id:"mattina",start:420,min:120,title:"TG Mattina"},{id:"giorno",start:750,min:3,title:"TG Giorno"},{id:"sera",start:1200,min:3,title:"TG Sera"},{id:"riepilogo",start:1380,min:5,title:"TG Riepilogo"}];
/* Nuove finestre ogni mezz'ora dal 27/12 alle 21:00. La parte della
   giornata già trasmessa non viene riscritta retroattivamente. */
function tgHalfHourWindows(){
 return Array.from({length:48},(_,i)=>{
  const start=i*30,ed=[...TG_LEGACY_WINDOWS].reverse().find(x=>x.start<=start);
  if(!ed)return{id:"overnight",start,min:3,title:"JH NEWS · Notizie in breve"};
  const morning=start>=420&&start<540;
  return{id:ed.id,start,min:morning?30:ed.id==="riepilogo"?5:3,title:ed.title+(start===ed.start?"":" · replica")};
 });
}
const TG_WINDOWS=tgHalfHourWindows();
function tgWindowsFor(d){
 const day=tgDateKey(d);
 if(day<"2026-12-27")return TG_LEGACY_WINDOWS;
 if(day==="2026-12-27")return TG_LEGACY_WINDOWS.filter(x=>x.start<1260).concat(TG_WINDOWS.filter(x=>x.start>=1260));
 return TG_WINDOWS;
}
function tgRomeDate(now=new Date()){
 const a=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(now);
 const p=Object.fromEntries(a.map(x=>[x.type,x.value]));return new Date(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);
}
const tgDateKey=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const tgClock=m=>String(Math.floor(((m%1440)+1440)%1440/60)).padStart(2,"0")+":"+String(Math.floor(((m%60)+60)%60)).padStart(2,"0");
const tgIs=p=>!!p&&String(p[4]||"").startsWith("tg:");
/* JH TALK SHOW. Le puntate pubblicate prima dell'orario richiesto interrompono
   soltanto le repliche; gli orari dei quattro TG principali non slittano. */
const talkIs=p=>!!p&&String(p[4]||"").startsWith("talk:");
const editorialPause=p=>tgIs(p)||talkIs(p);
const talkEpisode=(d)=>typeof JHTalk!=="undefined"?JHTalk.forDate(tgDateKey(d)):null;
const TALK_PRINCIPAL=[{start:450},{start:753},{start:1203},{start:1385}];
const talkCanStart=(ep,d,start)=>{
 if(!ep||!Number.isInteger(ep.duration)||ep.duration<1800||ep.duration>3600||!Number.isFinite(Date.parse(ep.publishedAt)))return false;
 const pub=tgRomeDate(new Date(ep.publishedAt)),day=tgDateKey(d),pday=tgDateKey(pub);
 const m=pub.getHours()*60+pub.getMinutes()+pub.getSeconds()/60;
 return pday<day||(pday===day&&m<=start);
};
const talkWindow=(ep,start,seconds=ep.duration,offset=0)=>({kind:"talk",id:ep.id,start,min:seconds/60,title:"JH TALK SHOW · "+ep.title,episode:ep,offset});
function talkEntry(w){const e=w.episode;return[tgClock(w.start),w.title,"JH TALK SHOW · Puntata "+e.date+(w.offset?" · Ripresa":""),"","talk:"+e.id,w.start,Math.round(w.min*60),0,w.offset||0]}
function talkPrevious(d){const prev=new Date(d);prev.setDate(prev.getDate()-1);const e=talkEpisode(prev);
 if(tgDateKey(prev)<"2026-12-28"||!talkCanStart(e,prev,1385)||e.duration<=3300)return null;
 return talkWindow(e,0,e.duration-3300,3300);
}
function editorialWindowsFor(d){
 const regular=tgWindowsFor(d),talks=[],previous=talkPrevious(d),ep=talkEpisode(d);
 if(previous)talks.push(previous);
 // Le giornate passate non vengono riscritte: il nuovo servizio parte dal 28 dicembre.
 if(tgDateKey(d)>="2026-12-28")for(const x of TALK_PRINCIPAL)if(talkCanStart(ep,d,x.start))talks.push(talkWindow(ep,x.start));
 // Recupero unico della prima puntata, commissionato per il 28 dicembre:
 // dopo tutto il TG Mattina, prima che ricominci il cinema; nessun avvio retroattivo.
 if(tgDateKey(d)==="2026-12-28"&&!talkCanStart(ep,d,450)&&talkCanStart(ep,d,540))talks.push(talkWindow(ep,540));
 if(!talks.length)return regular;
 const mainStarts=new Set([420,750,1200,1380]);
 const remaining=[];
 for(const w of regular){
  if(mainStarts.has(w.start)){remaining.push(w);continue}
  const end=w.start+w.min,overlaps=talks.filter(t=>t.start<end&&t.start+t.min>w.start);
  if(!overlaps.length){remaining.push(w);continue}
  // Al mattino non cambia l'ora di rientro della programmazione: l'informazione
  // continua anche dopo una puntata che termina a metà finestra.
  if(w.start>=420&&w.start<540){
   const after=Math.max(...overlaps.map(t=>t.start+t.min));
   if(after<end)remaining.push({...w,start:after,min:end-after,title:"TG Mattina · informazione continua"});
  }
 }
 return remaining.concat(talks).sort((a,b)=>a.start-b.start);
}
const tgOffset=p=>Math.max(0,Number(p&&p[8])||0);
const tgSegment=(p,t,dur,off)=>{const a=p.slice();a[0]=tgClock(t);a[5]=t;a[6]=dur;a[8]=off;if(off>0&&p[3]&&!String(a[2]).includes("Ripresa"))a[2]="Ripresa · "+(p[2]||"JH TV");return a};
const tgEntry=(id,start,min,title)=>[tgClock(start),title,"JH NEWS · Informazione", "", "tg:"+id,start,Math.round(min*60),0,0];
/* Il tempo dei programmi è virtuale: una finestra di informazione congela
   il tempo dei film. Gli stessi input danno gli stessi punti di ripresa.
   Il resto della scaletta slitta; i programmi ritardati oltre mezzanotte
   vengono recuperati nella notte successiva, prima del TG Mattina. */
function tgInsertWindows(base,windows=TG_WINDOWS){
 const ranges=[];let delay=0,lo=-1440;
 for(const w of windows){const hi=w.start-delay;ranges.push({lo,hi,delay});lo=hi;delay+=w.min}
 ranges.push({lo,hi:2880,delay});
 const out=windows.map(w=>w.kind==="talk"?talkEntry(w):tgEntry(w.id,w.start,w.min,w.title));
 for(let i=0;i<base.length;i++){
  const p=base[i],st=Number(p[5]);if(!Number.isFinite(st)||p[7])continue;
  const next=base[i+1]?.[5];const en=Math.min(p[6]>0?st+p[6]/60:(Number.isFinite(next)?next:1440),Number.isFinite(next)?next:2880);
  if(en<=st)continue;
  for(const r of ranges){const a=Math.max(st,r.lo),b=Math.min(en,r.hi);if(b<=a||b+r.delay<=0)continue;
   const start=a+r.delay,dur=Math.round((b-a)*60),off=tgOffset(p)+Math.round((a-st)*60);if(dur<1)continue;
   // Una diretta esterna non si può mettere in pausa: al rientro si torna live.
   out.push(tgSegment(p,start,dur,p[7]?0:off));
  }
 }
 // Le dirette reali restano all'orario originale; solo il TG ha priorità.
 const live=[];
 for(const p of base.filter(x=>x[7])){let parts=[[p[5],p[5]+p[6]/60]];for(const w of windows)parts=parts.flatMap(([a,b])=>b<=w.start||a>=w.start+w.min?[[a,b]]:[[a,Math.min(b,w.start)],[Math.max(a,w.start+w.min),b]].filter(([x,y])=>y>x));for(const[a,b]of parts)if(b>0&&a<1440)live.push(tgSegment(p,a,Math.round((b-a)*60),0))}
 const rest=out.flatMap(p=>{if(editorialPause(p))return[p];let parts=[[p[5],p[5]+p[6]/60]];for(const l of live){const a=l[5],b=a+l[6]/60;parts=parts.flatMap(([x,y])=>y<=a||x>=b?[[x,y]]:[[x,Math.min(y,a)],[Math.max(x,b),y]].filter(([m,n])=>n>m))}
 return parts.map(([a,b])=>tgSegment(p,a,Math.round((b-a)*60),tgOffset(p)+Math.round((a-p[5])*60)))});
 return rest.concat(live).sort((a,b)=>a[5]-b[5]);
}
function tgNewsSchedule(d=tgRomeDate()){
 const normal=()=>Array.from({length:96},(_,i)=>tgEntry("news",i*15,15,"JH NEWS · Notizie 24 ore su 24")),e=talkEpisode(d);
 if(tgDateKey(d)<"2026-12-28"||!talkCanStart(e,d,1260))return normal();
 const end=1260+e.duration/60,rows=normal().flatMap(p=>{const a=p[5],b=a+p[6]/60;if(a>=end||b<=1260)return[p];if(b>end)return[tgEntry("news",end,b-end,"JH NEWS · Notizie 24 ore su 24")];return[]});
 return rows.concat([talkEntry(talkWindow(e,1260))]).sort((a,b)=>a[5]-b[5]);
}
/* Solo per mostrarlo: i pezzi di uno stesso programma tornano un titolo solo, dall'inizio alla fine vera. Le repliche del TG non fanno riga:
   il campo 9 del programma dice a che ora lo interrompono. I quattro TG principali e il talk restano. Il player usa sempre i pezzi. */
const tgPausa=p=>tgIs(p)&&(p[4]==="tg:overnight"||/· replica$/.test(p[1]));
function tgMerge(L){const R=[];let pausa=[];
 for(const p of L||[]){const a=R[R.length-1],fine=a&&a[5]+a[6]/60;
  if(tgIs(p)&&a&&a[4]===p[4]&&Math.abs(fine-p[5])<.02){a[6]+=p[6];continue}
  if(tgPausa(p)||String(p[4]||"").startsWith("clip:hourly-")){pausa.push(p[5]);continue}
  if(a&&!editorialPause(a)&&!p[7]&&tgOffset(p)>0&&a[1]===p[1]&&a[3]===p[3]){a[6]=Math.round((p[5]-a[5])*60)+p[6];a[9]=(a[9]||[]).concat(pausa);pausa=[];continue}
  pausa=[];R.push(p.slice())}
 return R}
/* Le finestre TG spostano in avanti il tempo dei film, oltre tre ore a fine giornata: senza correzione la prima serata andrebbe in onda di notte.
   La sera (serie delle 18 e film) si aggancia alla fine del TG delle 20; i programmi del pomeriggio che non ci stanno più passano dopo la seconda serata. */
function tgSerata(base,windows,d){
 const ip=base.findIndex(p=>p[5]>=1200&&p[5]<1380&&p[6]>=2400&&p[3]&&!p[7]&&!/^Serie/.test(p[2])&&!isSpot(p));if(ip<0)return base;
 let is=base.findIndex(p=>p[5]>=1080&&!p[7]&&!isSpot(p));if(is<0||is>ip)is=ip;
 const min=windows.reduce((a,w)=>w.start<1200?a+w.min:a,0),s=1200-min-base[ip][5];if(s>=0)return base;
 const lim=base[is][5]+s,sposta=(p,t)=>{const a=p.slice();a[5]=t;a[0]=tgClock(t);return a},out=[],fuori=[];
 base.forEach((p,i)=>{if(p[7])out.push(p);else if(i>=is)out.push(sposta(p,p[5]+s));else if(p[5]+p[6]/60<=lim)out.push(p);else if(p[3]&&!isSpot(p))fuori.push(p)});
 const metti=(da,a)=>{for(let k=0;k<fuori.length;){const p=fuori[k],e=da+p[6]/60;if(e<=a){out.push(sposta(p,da));da=Math.ceil(e)+1;fuori.splice(k,1)}else k++}return da};
 const fine=L=>L.reduce((m,p)=>p[7]?m:Math.max(m,p[5]+p[6]/60),0),visti=new Set(base.map(p=>p[3])),agg=(x,t)=>{visti.add(x.vid);out.push([tgClock(t),x.title,x.sub,x.vid,"",t,x.dur,0]);return Math.ceil(t+x.dur/60)+1};let t=metti(Math.ceil(fine(out.filter(p=>p[5]<lim)))+1,lim);
 /* il vuoto prima della sera: un titolo più lungo non ancora in programma oggi, poi contenuti brevi senza ripeterli */
 const n=dnum(d),liberi=max=>(typeof LIB==="undefined"||!LIB?[]:LIB).filter(x=>x.on&&x.vid&&!visti.has(x.vid)&&x.dur>0&&x.dur/60<=max&&x.tipo!=="adulti"&&!/natale|pasqua/.test(x.tipo)&&!/fede|news|notizi/.test(x.f||"")&&!/episodio|\bep\.|puntata/i.test(x.title)).sort((a,b)=>b.dur-a.dur||(a.vid<b.vid?-1:1));
 for(let k=0;lim-t>=3&&k<8;k++){const L=liberi(lim-t);if(!L.length)break;t=agg(L[k?0:n%Math.min(4,L.length)],t)}
 metti(Math.ceil(fine(out))+1,1818-windows.reduce((a,w)=>a+w.min,0)); // tutto finito prima del TG Mattina di domani
 return out.sort((a,b)=>a[5]-b[5]);
}
const tgBase=(d,ch,windows)=>{const base=buildTodayBase(d,ch);return tgDateKey(d)<"2026-12-28"||specialName(d,ch)?base:tgSerata(base,windows,d)};
/* I TG dividono i film in parti: qui un film torna intero, dalla parte data fino all'ultima prima di un altro titolo. */
function tgFilm(L,p){let sec=0,end=p[5];for(let i=L.indexOf(p);i<L.length;i++){const q=L[i];if(editorialPause(q)||String(q[4]||"").startsWith("clip:hourly-"))continue;if(q!==p&&(!p[3]||q[3]!==p[3]||!tgOffset(q)))break;sec+=q[6];end=q[5]+q[6]/60}return{sec,end}}
/* Il film della sera: meglio uno che comincia, altrimenti uno già iniziato. */
const tgPrima=(L,ok)=>L.find(q=>!tgOffset(q)&&ok(q))||L.find(ok);
/* un canale che trasmette lo stesso programma quasi tutto il giorno non ha un «fino alle» utile */
const tgSempre=q=>tgIs(q)&&q[6]>=72000;
function buildToday(dd,ch){
 ch=ch||CH;const d=dd?new Date(dd):((ch==="jhtv"||ch==="news"||typeof isFilmTheme==="function"&&isFilmTheme(ch))?tgRomeDate():new Date());
 if(ch==="news")return tgNewsSchedule(d);
 if(ch!=="jhtv"||tgDateKey(d)<"2026-12-27")return buildTodayBase(d,ch);
 const windows=editorialWindowsFor(d),base=tgBase(d,ch,windows),main=tgInsertWindows(base,windows).filter(p=>p[5]<1440);const prev=new Date(d);prev.setDate(d.getDate()-1);
 if(tgDateKey(prev)<"2026-12-27"||specialName(d,ch)!==specialName(prev,ch))return main;
 const wp=editorialWindowsFor(prev),past=tgInsertWindows(tgBase(prev,ch,wp),wp);
 const priorTail=talkPrevious(d),tailDelay=priorTail?priorTail.min:0;
 // Recupera la coda precedente nella notte, nel tempo virtuale di oggi,
 // non sopra le nuove finestre TG. La parte sostituita del giorno non
 // viene duplicata: il programma che incrocia il confine riprende all'offset.
 const carried=past.filter(p=>!editorialPause(p)&&p[5]+p[6]/60>1440&&p[5]<1440+420).map(p=>{
   const a=Math.max(1440,p[5]),b=Math.min(1440+420,p[5]+p[6]/60);
   return b>a?tgSegment(p,a-1440-tailDelay,Math.round((b-a)*60),tgOffset(p)+Math.round((a-p[5])*60)):null
 }).filter(Boolean);
 if(!carried.length)return main;
 const cap=Math.max(...carried.map(p=>p[5]+p[6]/60));
 const remaining=base.flatMap(p=>{
   if(p[7])return [p];
   const start=Math.max(cap,p[5]),end=p[5]+p[6]/60;
   return end>start?[tgSegment(p,start,Math.round((end-start)*60),tgOffset(p)+Math.round((start-p[5])*60))]:[];
 });
 return tgInsertWindows(carried.concat(remaining).sort((a,b)=>a[5]-b[5]),windows).filter(p=>p[5]<1440);
}
