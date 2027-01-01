/* Regressione: un errore temporaneo del player non blocca un film dello Speciale dopo il TG.
 * Solo funzioni reali estratte dai moduli, API YT/timer/DOM simulati: nessun video o rete. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const read=n=>fs.readFileSync(path.join(__dirname,"../js/main",n),"utf8");
const source=read("11-home-lista.js"),graph=read("06-grafiche-news.js");
const body=source.slice(source.indexOf("function watchdog("),source.indexOf("let uiT="));
assert.ok(body.includes("function stuck("));
const mock = `
let mode="prog", CH="jhtv", curKey="film", timers=[], display="", playing=true,playerEpoch=0, callbacks=[],calls=0,transitions=0,player={mute(){},playVideo(){}};let s={p:["23:05","Film di prova","Film","mock-video","",1385,600,false],gap:false,key:"film",mediaOff:2868};let muted=true;
const slot=()=>s,isEditorialSpecial=()=>true,xmasSlate=()=>{killPlayer();mode="filler";display="special";curKey=s.key},killPlayer=()=>{playerEpoch++},tv={classList:{remove(){}},querySelector(){return null},set innerHTML(x){display=x}},intHTML=({auto})=>"retry "+auto,mini="",sndBtn=()=>"",drawBrk=()=>{},updNow=()=>{},intTick=()=>{},clearTimeout=t=>{if(t)t.cancelled=true},setTimeout=(fn,ms)=>{let t={fn,ms};timers.push(t);return t},XMAS_SLATE="slate:natale",FAITH_SLATE="slate:fede",HOLIDAY_SLATE="slate:holiday",transition=()=>transitions++,isPlaying=()=>false,setMute=()=>{},svcShow=(k,cb)=>{killPlayer();mode="intro";callbacks.push(cb)},prog=()=>{playerEpoch++;calls++;mode="prog"};
`;
const cases=`
const reset=()=>{mode="prog";curKey="film";s.gap=false;s.key="film";s.p[4]="";stuckKey="";stuckN=0;timers=[];callbacks=[];calls=0;playerEpoch=0};
const retry=()=>{let t=timers.at(-1);assert.equal(t.ms,60000);t.fn();assert.equal(mode,"intro");callbacks.at(-1)();assert.equal(mode,"prog")};
reset();for(let i=1;i<=3;i++){stuck("");assert.equal(display,"retry true");retry()}stuck("");assert.equal(display,"retry false");assert.equal(calls,3);assert.equal(timers.length,3);
reset();stuck("",true);assert.equal(display,"retry false");assert.equal(timers.length,0);
reset();s.gap=true;stuck("");assert.equal(display,"special");assert.equal(timers.length,0);
reset();s.p[4]=FAITH_SLATE;stuck("");assert.equal(display,"special");assert.equal(timers.length,0);
reset();stuck("");playerEpoch++;timers[0].fn();assert.equal(callbacks.length,0);assert.equal(calls,0);
reset();stuck("");timers[0].fn();playerEpoch++;mode="tg";callbacks[0]();assert.equal(mode,"tg");assert.equal(calls,0);
reset();watchdog("film","",playerEpoch);playerEpoch++;timers[0].fn();assert.equal(timers.length,1);assert.equal(mode,"prog");
reset();s.key="other";stuck("");assert.equal(transitions,1);
reset();watchdogPlaylistReady("film","playlist",playerEpoch,()=>false);assert.equal(timers[0].ms,12000);timers[0].fn();assert.equal(display,"retry true");assert.equal(mode,"filler");
reset();watchdogPlaylistReady("film","playlist",playerEpoch,()=>true);timers[0].fn();assert.equal(mode,"prog");assert.equal(timers.length,1);
reset();watchdogPlaylistReady("film","playlist",playerEpoch,()=>false);playerEpoch++;timers[0].fn();assert.equal(mode,"prog");assert.equal(timers.length,1);
reset();watchdogPlaylistReady("film","playlist",playerEpoch,()=>false);s.key="next";timers[0].fn();assert.equal(mode,"prog");assert.equal(timers.length,1);
reset();watchdogPlaylistReady("film","",playerEpoch,()=>false);assert.equal(timers.length,0);

`;
new Function("assert",mock+body+cases)(assert);
assert.ok(graph.includes('const myKey=s.key,myEpoch=playerEpoch;'));
assert.ok(graph.includes('onReady:e=>{if(!active())return;'));
assert.ok(graph.includes('onStateChange:e=>{if(!active())return;'));
assert.ok(graph.includes('onError:e=>{if(!active())return;'));
assert.ok(graph.includes('[100,101,150].includes(Number(e?.data))'));
console.log("OK recupero speciali: tre tentativi, stop errori definitivi, gap/slate, callback e timer obsoleti, cambio slot");

/* TG reale: riproduzione non tagliata dal timer di durata del manifesto.
 * Orologio e HTMLMediaElement simulati, nessun accesso di rete o pubblicazione. */
const tgsrc=read("06-tg-diffusione.js");
const tgbody=tgsrc.slice(tgsrc.indexOf("function tgPlay(s)"),tgsrc.indexOf("setTimeout(tgLoadManifest,0)"));
const editorial=tgsrc.slice(tgsrc.indexOf("let editorialDayKey="),tgsrc.indexOf("/* Puntata originale JH TALK SHOW"));
const tgmock=`
let clock=config.join*1000,serial=0,mode="prog",playing=true,CH=config.channel||"jhtv",curKey="",HOLD=null,TG_TIMER=null,TG_FETCH=0,muted=true,VOL=100;
const timers=[],nodes=[],cards=[],weathers=[],promos=[],programs=[];let node=null,screen="";
const Date={now:()=>clock};
const NEWS_BUG="img/canali/jh-news-2027-hd.svg";
const NEWS_TV_BUG="img/canali/jh-news-2027-tvbug.png";
function setTimeout(fn,ms){const t={fn,ms,at:clock+Math.max(0,ms),serial:++serial};timers.push(t);return t}
function clearTimeout(t){if(t)t.cancelled=true}
function setInterval(fn,ms){const tick=()=>{fn();setTimeout(tick,ms)};return setTimeout(tick,ms)}
const now={textContent:""},slot=()=>{const off=Math.floor(clock/1000);return off>=config.seconds?{key:"following",p:["","Film","","abc","",1203,3600],off:off-config.seconds,rem:60}:
 {key:"notizie",p:["","TG","","","tg:"+config.id,config.start??1200,config.seconds],off,rem:(config.seconds-clock/1000)/60}};
const killPlayer=()=>{},refreshPal=()=>{},tgDateKey=()=>"2026-12-30",tgRomeDate=()=>({}),tgIs=p=>String(p[4]).startsWith("tg:"),label=()=>{},setMute=m=>{muted=m},esc=s=>s,sndBtn=()=>"";
const tgSelectMedia=()=>({slot:config.id,file:"2026-12-30-edizione.mp4",duration:config.duration,title:"TG",includesWeather:config.includesWeather!==false});
const tgLoadManifest=()=>{TG_FETCH=clock},tgCard=()=>{cards.push(clock);screen="card";node=null};
const newsHourlyPromo=()=>{promos.push(clock);return false};
const window={JHWeather:{start(){},groups:["Sicilia","Italia","Palermo","Sud"],renderBroadcast(){weathers.push(clock);screen="weather";node=null}}};const JHWeather=window.JHWeather;
function makeVideo(){const listeners={};let v={duration:config.duration,currentTime:0,readyState:4,ended:false,error:null,muted:true,paused:false,play(){return{catch(){}}},addEventListener(k,f){listeners[k]=f},emit(k){if(k==="ended")this.ended=true;if(k==="error")this.error={code:2};listeners[k]?.()}};nodes.push(v);return v}
const tv={classList:{remove(){}},querySelector(){return node},contains(n){return n===node},insertAdjacentHTML(){},set innerHTML(x){screen=x;node=x.includes('tg-news-video')?makeVideo():null;if(node)node.loop=x.includes(' loop')}};
const prog=()=>{programs.push(clock);const s=slot();if(tgIs(s.p))tgPlay(s);else{node=null;screen="film";mode="prog";curKey=s.key}};
function runTo(end,clockVideo){let failsafe=0;const at=t=>{clock=t;if(node&&clockVideo)clockVideo(node,t,nodes.length)};
 while(true){const q=timers.filter(t=>!t.cancelled&&t.at<=end).sort((a,b)=>a.at-b.at||a.serial-b.serial)[0];if(!q)break;
  if(++failsafe>30000)throw Error("timer loop");q.cancelled=true;at(q.at);q.fn()}at(end)};
`;
const tgCase=new Function("config",tgmock+tgbody+editorial+`tgPlay(slot());return{runTo,get video(){return node},get screen(){return screen},get clock(){return clock},nodes,cards,weathers,promos,programs,slot,restart:()=>tgPlay(slot())}`);
const make=(config={})=>tgCase({join:0,seconds:180,id:"sera",duration:162.688,...config});
// Riproduce il ritardo osservato in diretta: a 162.688s il media ha 3.5s da leggere.
let r=make(),v=r.video;v.emit("loadedmetadata");const delayed=(x,t)=>{x.currentTime=Math.max(0,Math.min(x.duration,t/1000-3.5))};
r.runTo(162688,delayed);assert.equal(r.video,v,"il timer nominale NON deve tagliare il TG");assert.ok(Math.abs(v.currentTime-159.188)<.001);assert.equal(r.cards.length,0);
r.runTo(166188,delayed);assert.equal(r.video,v);assert.equal(v.currentTime,v.duration);v.emit("ended");assert.equal(r.screen,"card");assert.equal(r.nodes.length,1);
r.runTo(180000);assert.equal(r.screen,"film");assert.equal(r.programs.at(-1),180000,"ripresa all'ora prevista");
// Entrata in ritardo: non ripartire da 0; il margine residuo consente il saluto finale.
r=make({join:120});v=r.video;v.emit("loadedmetadata");assert.equal(v.currentTime,120);
const late=(x,t)=>{x.currentTime=Math.min(x.duration,120+Math.max(0,t/1000-121.8))};r.runTo(162688,late);assert.equal(r.video,v);r.runTo(164488,late);v.emit("ended");assert.equal(r.screen,"card");
// Errore: fallback immediato e niente tentativo di riavviare lo stesso file nel ciclo.
r=make();v=r.video;v.emit("error");assert.equal(r.screen,"card");r.runTo(170000);assert.equal(r.nodes.length,1);
// Stall totale, anche all'avvio senza metadata: watchdog limitato, non resta bloccato.
r=make();v=r.video;v.readyState=0;r.runTo(162688);assert.equal(r.video,v);r.runTo(167687);assert.equal(r.video,v);r.runTo(167688);assert.equal(r.screen,"card");assert.equal(r.nodes.length,1);
// Gli eventi del video rimosso non possono rompere scheda o nuovo video del medesimo slot.
r=make();v=r.video;r.restart();const replacement=r.video;v.emit("ended");assert.equal(r.video,replacement);r.runTo(162688,delayed);assert.equal(r.video,replacement);
// Neppure un video ancora in progresso può superare il limite di 3/5 minuti.
for(const seconds of [180,300]){r=make({seconds,duration:seconds-2,id:seconds===300?"riepilogo":"sera"});v=r.video;v.emit("loadedmetadata");r.runTo((seconds*1000)-100,delayed);assert.equal(r.video,v);r.runTo(seconds*1000,delayed);assert.equal(r.screen,"film");assert.equal(r.programs.at(-1),seconds*1000);v.emit("ended");r.runTo(seconds*1000+1000);assert.equal(r.screen,"film")}
// Rotazioni JH NEWS h24 e Mattina rolling 7-9: ripresa dal minuto giusto ogni 900s, meteo invariato.
for(const config of [{id:"news",channel:"news",seconds:7200},{id:"mattina",channel:"jhtv",seconds:7200}]){
 r=make({...config,join:910});assert.equal(r.screen.includes("jh-news-2027-tvbug.png"),config.channel==="news","marchio video esclusivo News");v=r.video;v.emit("loadedmetadata");assert.equal(v.currentTime,10,"offset interno al ciclo di quindici minuti");v.emit("error");assert.equal(r.screen,"card");r.runTo(1799999);assert.equal(r.nodes.length,1);r.runTo(1801000);assert.equal(r.nodes.length,2,"nuovo ciclo: reset del fallback");r.video.emit("loadedmetadata");assert.equal(r.video.currentTime,0);v.emit("ended");assert.equal(r.video,r.nodes[1],"evento vecchio non interrompe la nuova edizione");
}
for(const config of [{id:"news",channel:"news",seconds:7200},{id:"sera",seconds:180}]){r=make({...config,duration:120,includesWeather:false});v=r.video;v.emit("loadedmetadata");r.runTo(120000,delayed);assert.equal(r.video,v);r.runTo(123500,delayed);v.emit("ended");if(config.id==="news"){assert.equal(r.screen,"weather");assert.equal(r.promos.length,0,"nessuno spot sopra un TG o meteo") }else{r.runTo(151000);assert.equal(r.screen,"weather")}assert.ok(r.weathers.length>0)}
console.log("OK TG: fine reale con ritardo/late join, errori e watchdog, eventi obsoleti, margini slot/ciclo, rotazione e meteo");

// Regressione 31 dicembre: il TG delle ore 07:00 deve restare video,
// anche quando la fascia è esattamente mezz'ora perché segue il Talk.
for(const seconds of [1800,7200]){
 const d=171.9; let r=make({start:420,id:"mattina",seconds,duration:d,join:200}),v=r.video;v.emit("loadedmetadata");
 assert.equal(v.loop,true);assert.ok(Math.abs(v.currentTime-(200%d))<.001);
 const looping=(x,t)=>{x.currentTime=(t/1000)%d};
 r.runTo(899000,looping);assert.equal(r.video,v);assert.equal(r.cards.length,0);
 r.runTo(901000,looping);assert.equal(r.video,v);assert.equal(r.cards.length,0);
 r.runTo(seconds*1000-100,looping);assert.equal(r.video,v);assert.equal(r.cards.length,0);
 r.runTo(seconds*1000,looping);assert.equal(r.screen,"film");assert.equal(r.programs.at(-1),seconds*1000);
}
r=make({start:420,id:"mattina",seconds:1800,duration:171.9});v=r.video;assert.equal(v.loop,true);v.emit("error");assert.equal(r.screen,"card");r.runTo(900000);assert.equal(r.nodes.length,2);
r=make({start:484,id:"mattina",seconds:1800,duration:171.9});assert.equal(r.video.loop,false);
console.log("OK TG Mattina 07:00: replica continua, ingresso a metà ciclo, nessun taglio allo slot seguente, errore recuperabile, altre fasce invariate");
