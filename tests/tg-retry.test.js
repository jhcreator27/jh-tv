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
