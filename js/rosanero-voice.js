/* Diretta Rosanero · annunci sportivi originali registrati in Google Vids (Moren).
   Nessuna sintesi a partire da dati non confermati. I nomi e i minuti esatti
   restano nella cronaca scritta. La riproduzione è attivata dallo spettatore. */
(function(root){
  "use strict";
  const ownSide=m=>m.home_slug==="palermo"?"home":m.away_slug==="palermo"?"away":null;
  const validScore=x=>x!==null&&x!==undefined&&String(x).trim()!==""&&Number.isInteger(Number(x))&&Number(x)>=0;
  function scoreClips(m){
    const side=ownSide(m);if(!side||![m.home_score,m.away_score].every(validScore))return [];
    const pa=Number(side==="home"?m.home_score:m.away_score),av=Number(side==="home"?m.away_score:m.home_score);
    const state=pa>av?"lead":pa<av?"trail":"draw";
    return (pa<10&&av<10?["scoreintro","n"+pa,"opponents","n"+av]:[]).concat(state);
  }
  function eventClip(x,m){
    const e=x.e||{},side=ownSide(m),known=e.side==="home"||e.side==="away",suffix=known&&side?(e.side===side?"pal":"opp"):null;
    const type=String(e.type||"").toLowerCase();
    if(x.cls==="goal")return !suffix||type.includes("own")?"goal-neutral":"goal-"+suffix;
    if(x.label==="Cambio"&&suffix)return "sub-"+suffix;
    if(x.label==="Ammonizione"&&suffix)return "yellow-"+suffix;
    if(x.label==="Cartellino rosso"&&suffix)return "red-"+suffix;
    if(x.label==="Controllo VAR")return "var";
    if(x.label==="Rigore sbagliato")return "miss";
    return null;
  }
  function phaseClip(tag,previous){
    if(tag===previous)return null;
    if(tag==="FINALE")return "final";
    if(tag==="INTERVALLO")return "half";
    if(tag==="IN DIRETTA"&&previous==="INTERVALLO")return "second";
    if(tag==="IN DIRETTA"&&previous==="PRE-PARTITA")return "start";
    return null;
  }
  function contextClip(m,bucket){
    const own=ownSide(m);if(!own)return null;
    const stats=Array.isArray(m.stats)?m.stats:[];
    const label=bucket%2?"Ball Possession":"Shots on Target",s=stats.find(x=>x.label===label);
    if(!s||![s.home,s.away].every(x=>x!==null&&x!==undefined&&String(x).trim()!==""&&Number.isFinite(Number(x))))return null;
    const a=Number(s[own]),b=Number(s[own==="home"?"away":"home"]);
    if(Math.abs(a-b)<(label==="Ball Possession"?5:1))return null;
    return (label==="Ball Possession"?"poss-":"shots-")+(a>b?"pal":"opp");
  }
  class Narrator {
    constructor(url,manifest){this.url=url;this.manifest=manifest;this.ctx=null;this.buffer=null;this.clips=null;this.source=null;this.q=[];this.enabled=false;this.generation=0}
    async enable(){
      const AudioContext=root.AudioContext||root.webkitAudioContext;if(!AudioContext)throw Error("Audio non supportato");
      if(!this.ctx)this.ctx=new AudioContext();
      const gen=++this.generation;await this.ctx.resume();
      if(!this.buffer){
        const [audio,meta]=await Promise.all([fetch(this.url),fetch(this.manifest)]);
        if(!audio.ok||!meta.ok)throw Error("Annunci non disponibili");
        const [bytes,data]=await Promise.all([audio.arrayBuffer(),meta.json()]);
        this.buffer=await this.ctx.decodeAudioData(bytes);
        if(data.version!==1||!data.clips||!Object.values(data.clips).every(c=>Array.isArray(c)&&c.length===2&&Number.isFinite(c[0])&&Number.isFinite(c[1])&&c[0]>=0&&c[1]>0&&c[0]+c[1]<=this.buffer.duration+.03)){this.buffer=null;throw Error("Indice audio non valido")}
        this.clips=data.clips;
      }
      if(gen!==this.generation)return false;
      this.enabled=true;return true;
    }
    play(ids){
      if(!this.enabled||!this.clips)return;
      this.q.push(...ids.filter(k=>typeof k==="string"&&Object.prototype.hasOwnProperty.call(this.clips,k)));
      this.next();
    }
    next(){
      if(this.source||!this.enabled||!this.q.length)return;
      const key=this.q.shift(),[start,duration]=this.clips[key];
      const src=this.ctx.createBufferSource();this.source=src;src.buffer=this.buffer;src.connect(this.ctx.destination);
      src.onended=()=>{if(this.source===src){this.source=null;this.next()}};
      try{src.start(0,start,duration)}catch(e){this.source=null;this.q.length=0;this.enabled=false}
    }
    stop(){this.enabled=false;this.generation++;this.q=[];if(this.source){const s=this.source;this.source=null;try{s.stop()}catch(e){}}}
  }
  const api={scoreClips,eventClip,phaseClip,contextClip,Narrator};
  if(typeof module==="object")module.exports=api;else root.RosaneroVoice=api;
})(typeof window==="undefined"?globalThis:window);
