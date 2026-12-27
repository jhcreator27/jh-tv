const assert=require("node:assert/strict"),V=require("../js/rosanero-voice.js");
const m={home_slug:"modena",away_slug:"palermo",home_score:"0",away_score:"1"};
assert.deepEqual(V.scoreClips(m),["scoreintro","n1","opponents","n0","lead"]);
assert.deepEqual(V.scoreClips({...m,away_score:"0"}),["scoreintro","n0","opponents","n0","draw"]);
assert.deepEqual(V.scoreClips({...m,home_score:2}),["scoreintro","n1","opponents","n2","trail"]);
assert.deepEqual(V.scoreClips({...m,away_score:null}),[]);
assert.equal(V.eventClip({cls:"goal",e:{side:"away",type:"goal"}},m),"goal-pal");
assert.equal(V.eventClip({cls:"goal",e:{side:"home",type:"goal"}},m),"goal-opp");
assert.equal(V.eventClip({cls:"goal",e:{side:"away",type:"own goal"}},m),"goal-neutral");
assert.equal(V.eventClip({label:"Ammonizione",e:{side:"home"}},m),"yellow-opp");
assert.equal(V.eventClip({label:"Controllo VAR",e:{}},m),"var");
assert.equal(V.eventClip({label:"Cambio",e:{side:"away"}},m),"sub-pal");
assert.equal(V.eventClip({label:"Cambio",e:{}},m),null);
assert.equal(V.phaseClip("IN DIRETTA","INTERVALLO"),"second");
assert.equal(V.phaseClip("IN DIRETTA","PRE-PARTITA"),"start");
assert.equal(V.phaseClip("IN DIRETTA","IN DIRETTA"),null);
assert.equal(V.phaseClip("FINALE","IN DIRETTA"),"final");
assert.equal(V.contextClip({...m,stats:[{label:"Ball Possession",home:47,away:53}]},1),"poss-pal");
assert.equal(V.contextClip({...m,stats:[{label:"Ball Possession",home:51,away:49}]},1),null);
assert.equal(V.contextClip({...m,stats:[{label:"Shots on Target",home:3,away:0}]},2),"shots-opp");
assert.equal(V.contextClip(m,2),null);
console.log("Diretta Rosanero: frasi Moren, punteggio, statistiche e stati verificati");
(async()=>{
 const starts=[],stops=[],sources=[];
 global.AudioContext=class {
  constructor(){this.destination={};this.state='suspended'}
  async resume(){this.state='running'}
  async decodeAudioData(){return{duration:20}}
  createBufferSource(){const s={connect(){},start(...a){starts.push(a)},stop(){stops.push(1)}};sources.push(s);return s}
 };
 global.fetch=async url=>url.endsWith('json')?{ok:true,json:async()=>({version:1,clips:{welcome:[0,1.5],draw:[2,1.2]}})}:{ok:true,arrayBuffer:async()=>new ArrayBuffer(16)};
 const n=new V.Narrator('test.mp3','test.json');assert.equal(await n.enable(),true);
 n.play(['welcome','not-a-clip','draw']);assert.deepEqual(starts,[[0,0,1.5]]);
 sources[0].onended();assert.deepEqual(starts,[[0,0,1.5],[0,2,1.2]]);
 n.stop();assert.equal(n.enabled,false);assert.equal(stops.length,1);n.play(['welcome']);assert.equal(starts.length,2);
 console.log('Narrator: sequenza, clip non valida, stop verificati');
})().catch(e=>{console.error(e);process.exitCode=1});
