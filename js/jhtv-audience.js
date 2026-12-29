/* Misurazione facoltativa JHTV: ID di sessione in memoria, non associato all'account.
   Nessuna rete prima del consenso, nessun titolo, IP, cookie o fingerprint inviato. */
(function(root){
  "use strict";
  const KEY = "jh_audience_choice", INTERVAL = 60000, SAMPLE = 4000;
  function endpoint(raw) {
    try {
      const u = new URL(raw);
      return u.origin==="https://script.google.com" && /^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(u.pathname) && !u.username && !u.password && !u.search && !u.hash ? u.href : "";
    } catch (_) { return ""; }
  }
  function options(payload, signal, keepalive=false) {
    return {method:"POST", headers:{"Content-Type":"text/plain;charset=UTF-8"}, body:JSON.stringify(payload),
      credentials:"omit", cache:"no-store", referrerPolicy:"no-referrer", redirect:"follow", signal, keepalive};
  }
  function native(v) {
    if (!v || v.tagName !== "VIDEO" || v.paused || v.ended || v.seeking || v.readyState < 3 || v.playbackRate <= 0) return null;
    return {source:v, time:Number(v.currentTime)};
  }
  function youtube(p) {
    try { if (p && p.getPlayerState()===1) return {source:p,time:Number(p.getCurrentTime())}; }
    catch (_) {}
    return null;
  }
  function advancing(prev, next, dt) {
    return !!(prev && next && prev.source===next.source && prev.mode===next.mode && prev.channel===next.channel
      && Number.isFinite(prev.time) && Number.isFinite(next.time) && next.time-prev.time > 0.1
      && next.time-prev.time <= Math.max(12,dt/1000*3+2));
  }
  function start(getSample) {
    const url = endpoint(root.JHTV_AUDIENCE_ENDPOINT), doc = root.document;
    if (!url || !doc || root.top !== root.self || new URLSearchParams(root.location.search).has("regia") || root.navigator.globalPrivacyControl === true) return null;
    if (!root.crypto || typeof root.crypto.getRandomValues!=="function") return null;
    let choice="", id="", seq=0, last=null, lastAt=0, sent="", sentAt=0, busy=false, suspended=false, pauseSamples=0;
    try { const s = root.sessionStorage.getItem(KEY); if (["yes","no"].includes(s)) choice=s; } catch (_) {}
    const controls = [...doc.querySelectorAll("[data-audience-preferences]")];
    const render=()=>{
      controls.forEach(box=>{
        box.hidden=false;
        const text=box.querySelector("[data-audience-status]");
        const yes=box.querySelector("[data-audience-yes]"), no=box.querySelector("[data-audience-no]");
        text.textContent=choice==="yes"?"Misurazione facoltativa attiva per questa scheda.":choice==="no"?"Misurazione disattivata. Puoi cambiare idea.":"Vuoi aiutarci a misurare il pubblico? Solo sessioni di riproduzione, non identità o contenuti. La visione è sempre gratuita.";
        yes.hidden=choice==="yes"; no.hidden=choice==="no";
        no.textContent=choice==="yes"?"Revoca consenso":"No, grazie";
      });
    };
    const newID=()=>Array.from(root.crypto.getRandomValues(new Uint8Array(16)), x=>x.toString(16).padStart(2,"0")).join("");
    async function send(p, keepalive=false) {
      const ac=new AbortController(), timer=root.setTimeout(()=>ac.abort(),8000);
      try { await root.fetch(url,options(p,ac.signal,keepalive)); }
      catch (_) { /* la visione non dipende dalle statistiche */ }
      finally {root.clearTimeout(timer);}
    }
    function stop(keepalive=false) {
      if (!id || !sent) return;
      sent=""; sentAt=0;
      void send({op:"stop",id,seq:++seq},keepalive);
    }
    function setChoice(value) {
      if(value!=="yes") {stop(true);id="";seq=0;}
      choice=value; last=null; lastAt=0; pauseSamples=0;
      try{root.sessionStorage.setItem(KEY,value);}catch(_){}
      render();
    }
    controls.forEach(box=>{
      box.querySelector("[data-audience-yes]").addEventListener("click",()=>setChoice("yes"));
      box.querySelector("[data-audience-no]").addEventListener("click",()=>setChoice("no"));
    });
    render();
    function tick() {
      if(choice!=="yes"||suspended)return;
      if(doc.hidden && !doc.pictureInPictureElement){stop();last=null;return;}
      let cur=null;try{cur=getSample();}catch(_){}
      const now=Date.now(), active=advancing(last,cur,now-lastAt);
      last=cur;lastAt=now;
      if(!active){if(++pauseSamples>=2)stop();return;}
      pauseSamples=0;
      const key=cur.mode+"|"+cur.channel;
      if(busy||key===sent&&now-sentAt<INTERVAL)return;
      if(!id)id=newID();
      sent=key;sentAt=now;busy=true;
      void send({op:"beat",id,seq:++seq,mode:cur.mode,channel:cur.channel}).finally(()=>{busy=false;});
    }
    doc.addEventListener("visibilitychange",()=>{if(doc.hidden&&!doc.pictureInPictureElement){stop(true);last=null;}else tick();});
    root.addEventListener("pagehide",()=>{suspended=true;stop(true);id="";seq=0;last=null;});
    root.addEventListener("pageshow",()=>{suspended=false;tick();});
    root.setInterval(tick,SAMPLE);
    return {setChoice,tick};
  }
  const api={endpoint,options,native,youtube,advancing,start};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else root.JHTVAudience=api;
})(typeof window!=="undefined"?window:globalThis);
