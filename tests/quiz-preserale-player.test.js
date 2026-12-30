/* Actual native player function, deterministic clock/HTMLVideo mock; no site writes. */
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync("js/main/06-tg-diffusione.js","utf8");
const code=src.slice(src.indexOf("let TALK_CH="),src.indexOf('tv.addEventListener("click",e=>{if(e.target.closest("[data-talk-retry]")'));
function player(startOffset=0,actual=913.208,legacy=false){
 let off=startOffset,key="quiz-slot",html="",v,transition=0,interval;const videos=[];
 const id=legacy?"qz_20261229":"qz_20261230",duration=legacy?904:914,reserved=legacy?0:15;
 const ep={id,date:legacy?"2026-12-29":"2026-12-30",duration,mediaDurationMs:legacy?undefined:913208,url:"./media/quiz/fixture.mp4"};
 const p=["","LA SFIDA","","","quiz:"+id,1180,duration+reserved,0,0],next=["","TG Sera","","","tg:sera",1200,180,0,0];
 const slot=()=>({p:key==="quiz-slot"?p:next,key,off,mediaOff:off,rem:(duration+reserved-off)/60,next,gap:false});
 const tv={classList:{remove(){}},querySelector(){return v},contains(x){return x===v}};
 Object.defineProperty(tv,"innerHTML",{get(){return html},set(h){html=h;if(!h.includes("<video")){v=null;return}const ev={};v={duration:actual,currentTime:0,readyState:1,dataset:{talkId:id},addEventListener(n,f){ev[n]=f},trigger(n){ev[n]?.()},play(){return Promise.resolve()}};videos.push(v)}});
 const env={playing:true,mode:"prog",CH:"jhtv",curKey:"film",HOLD:null,window:{},tv,slot,esc:s=>s,sndBtn:()=>"",muted:true,VOL:100,killPlayer(){},clearTimeout(){},TG_TIMER:null,label(){},setMute(){},talkIs:()=>false,quizIs:x=>String(x[4]).startsWith("quiz:"),formatIs:()=>false,nativeOriginalIs:x=>String(x[4]).startsWith("quiz:"),JHQuiz:{byId:()=>ep,playoutPadding:()=>reserved},setInterval(f){interval=f},prog(){transition++;env.mode="prog";tv.innerHTML="TG Sera"}};
 const c=vm.createContext(env);vm.runInContext(code+"\nthis.playQuiz=talkPlay",c);c.playQuiz(slot());
 return {videos,ep,get html(){return html},get transition(){return transition},set off(x){off=x},endSlot(){key="tg-slot"},tick(){interval()},retry(){c.playQuiz(slot())}};
}
let m=player(0);m.off=6;m.videos[0].trigger("loadedmetadata");assert.equal(m.videos[0].currentTime,0);
m.retry();assert.equal(m.videos.length,1);
m.off=914;m.videos[0].currentTime=908;m.tick();assert.equal(m.transition,0);assert.match(m.html,/<video/);
m.off=920;m.videos[0].currentTime=913.208;m.videos[0].ended=true;m.videos[0].trigger("ended");assert.match(m.html,/<video/);assert.doesNotMatch(m.html,/temporaneamente/);
assert.equal(m.ep.firstTvCompletedAt,undefined,"player never self-certifies");
m.off=929;m.endSlot();m.tick();assert.equal(m.transition,1);assert.equal(m.html,"TG Sera");m.videos[0].trigger("error");assert.equal(m.html,"TG Sera");
m=player(300);m.off=302;m.videos[0].trigger("loadedmetadata");assert.equal(m.videos[0].currentTime,302);
m=player(920);m.videos[0].trigger("loadedmetadata");assert.match(m.html,/talk-tv-padding/);
m=player(0,911);m.videos[0].trigger("loadedmetadata");assert.match(m.html,/temporaneamente non disponibile/);
m=player(0);m.videos[0].trigger("error");assert.match(m.html,/temporaneamente non disponibile/);
m=player(300);m.videos[0].trigger("ended");assert.match(m.html,/temporaneamente non disponibile/);
m=player(0,904,true);m.off=6;m.videos[0].trigger("loadedmetadata");assert.equal(m.videos[0].currentTime,6);
console.log("PASS Quiz native player: from zero, late join seek, 15s reserve, final frame, wrong duration/error/early end fail closed, no self-certification, legacy unchanged");
