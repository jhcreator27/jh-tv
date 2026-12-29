const assert=require("node:assert/strict"), fs=require("node:fs"), vm=require("node:vm");
const A=require("../js/jhtv-audience.js");
const initial=Date.parse("2026-12-29T17:00:00Z");
let at=initial,value=null,expiry=0,lock=true,owner=true,lookups=0;
const map={AUDIENCE_ENABLED:"true",AUDIENCE_OWNER_EMAIL:"owner@example.invalid",AUDIENCE_FIREBASE_API_KEY:"test_api"};
const props={getProperty:k=>map[k]??null,setProperty:(k,v)=>map[k]=v,getProperties:()=>({...map}),deleteProperty:k=>delete map[k]};
const cache={get:()=>at<expiry?value:null,put:(k,v,sec)=>{assert(Buffer.byteLength(v)<100*1024);value=v;expiry=at+sec*1000;}};
const context=vm.createContext({
  console,Date:class extends Date {static now(){return at}},
  ContentService:{MimeType:{JSON:"JSON"},createTextOutput:s=>({setMimeType:()=>s})},
  PropertiesService:{getScriptProperties:()=>props},CacheService:{getScriptCache:()=>cache},
  LockService:{getScriptLock:()=>({tryLock:()=>lock,releaseLock(){}})},
  UrlFetchApp:{fetch:(u,opts)=>{lookups++;assert(u.includes("identitytoolkit.googleapis.com"));const t=JSON.parse(opts.payload).idToken;return {getResponseCode:()=>t===token?200:401,getContentText:()=>JSON.stringify({users:[{email:owner?"owner@example.invalid":"other@example.invalid",emailVerified:true}]})}}},
  Utilities:{formatDate:d=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit"}).format(d)}
});
vm.runInContext(fs.readFileSync(require.resolve("../tools/audience-app/Audience.gs"),"utf8"),context);
const token="t".repeat(150),post=p=>JSON.parse(context.doPost({postData:{contents:JSON.stringify(p)}}));
const stats=()=>post({op:"stats",token});
const a="a".repeat(32),b="b".repeat(32),c="c".repeat(32);
const beat=(id,seq,mode,channel)=>post({op:"beat",id,seq,mode,channel}), stop=(id,seq)=>post({op:"stop",id,seq});
assert.equal(JSON.parse(context.doGet()).ok,false);
assert.equal(post({op:"stats"}).code,"invalid");
assert.equal(post({op:"stats",token:"x".repeat(150)}).code,"forbidden");
owner=false;assert.equal(stats().code,"forbidden");owner=true;
assert.equal(stats().current,null);
map.AUDIENCE_ENABLED="false";assert.equal(beat(a,1,"live","jhtv").code,"disabled");assert.equal(stats().code,"disabled");
map.AUDIENCE_ENABLED="true";
assert.equal(post({op:"beat",id:a,seq:1,mode:"live",channel:"jhtv",name:"PII"}).code,"invalid");
assert.equal(beat(a,1,"live","invalid").code,"invalid");
assert.deepEqual(beat(a,1,"live","jhtv"),{ok:true});
assert.equal(stats().current.live,1);
at+=1000;assert.deepEqual(beat(a,1,"live","jhtv"),{ok:true});
assert.equal(stats().current.total,1);
assert.deepEqual(beat(b,1,"ondemand",""),{ok:true});
let s=stats();assert.equal(s.current.total,2);assert.equal(s.current.live,1);assert.equal(s.current.ondemand,1);assert.equal(s.current.channels.jhtv,1);
assert.equal(s.daily[0].total,2);assert.equal(s.daily[0].live,1);assert.equal(s.daily[0].ondemand,1);
assert.equal(s.start,"2026-12-29");
assert(!JSON.stringify(s).includes(a)&&!JSON.stringify(s).includes(b));
assert(!JSON.stringify(map).includes(a)&&!JSON.stringify(map).includes(b));
assert(!JSON.stringify(map).includes(token));
assert.equal(beat(a,2,"live","azione").ok,true);assert.equal(stats().current.channels.azione,1);assert.equal(stats().current.channels.jhtv,0);
stop(a,4);beat(a,3,"live","jhtv");assert.equal(stats().current.live,0);
at+=1000;beat(a,5,"live","news");assert.equal(stats().current.channels.news,1);
stop(b,2);assert.equal(stats().current.ondemand,0);
at+=151000;assert.equal(stats().current,null);assert.equal(stats().daily[0].total,2);
at=initial+86400000;beat(c,1,"ondemand","");assert.equal(stats().daily.length,2);
map["aud_day_2020-01-01"]=JSON.stringify({day:"2020-01-01",total:3,live:3,ondemand:0});
at+=86400000;context.audienceCleanup();assert(!map["aud_day_2020-01-01"]);
lock=false;assert.equal(stats().code,"busy");lock=true;
assert.equal(lookups>0,true);
assert(A.endpoint("https://script.google.com/macros/s/TEST/exec"));
assert.equal(A.endpoint("https://evil.test/macros/s/TEST/exec"),"");
assert.equal(A.endpoint("https://script.google.com/macros/s/TEST/exec?x=y"),"");
const v={tagName:"VIDEO",paused:false,ended:false,seeking:false,readyState:4,playbackRate:1,currentTime:1};
const first={...A.native(v),mode:"live",channel:"jhtv"};
v.currentTime=5;const second={...A.native(v),mode:"live",channel:"jhtv"};
assert(A.advancing(first,second,4000));assert(!A.advancing(second,second,4000));
v.paused=true;assert.equal(A.native(v),null);v.paused=false;v.readyState=2;assert.equal(A.native(v),null);
assert.equal(A.youtube({getPlayerState:()=>3,getCurrentTime:()=>2}),null);
assert.equal(A.youtube({getPlayerState:()=>1,getCurrentTime:()=>2}).time,2);
assert.equal(A.options({op:"beat"}).credentials,"omit");
assert.equal(A.options({op:"beat"}).referrerPolicy,"no-referrer");
console.log("Pubblico JHTV: backend (auth, validazione, scadenze, stop, aggregati, storico, assenza di ID) e rilevamento player superati.");

// Capacity, expiry and saturation: never extrapolate from partial counts.
at+=200000;for(let i=0;i<300;i++)assert.equal(beat(i.toString(16).padStart(32,'0'),1,'live','jhtv').ok,true);assert.equal(beat('f'.repeat(32),1,'live','jhtv').code,'capacity');assert.equal(stats().current.total,300);assert.equal(stats().saturated,true);at+=151000;assert.equal(stats().current,null);
console.log('Cap 300, saturazione, fine cache superati.');
