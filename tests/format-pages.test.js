const assert = require("node:assert/strict"),fs=require("fs"),vm=require("vm"),path=require("path");
const file=path.resolve(__dirname,"../js/main/04-format-pages.js");
const day="2026-12-29",now=Date.parse(day+"T20:00:00Z");
const OR=[{key:"dentro la creatività",name:"Dentro la creatività",desc:"Descrizione",promo:"orig_dentro_la_creativita"},{key:"captain sicilia",name:"Captain Sicilia",desc:"Descrizione",promo:"orig_captain_sicilia"},{key:"officina mente",name:"Officina Mente",desc:"Descrizione",promo:"orig_officina_mente"},{key:"cos'è l'amore",name:"Cos'è l'amore?",desc:"Descrizione",promo:"orig_cose_lamore"},{key:"il vespro",name:"Il Vespro",desc:"Descrizione",promo:"orig_il_vespro"}];
const quiz={id:"qz_20261229",date:day,title:"Puntata quiz",duration:904,availableAt:now,cutoffAt:now+86400000};
const talk={id:day+"-quotidiano",date:day,title:"Talk",publishedAt:day+"T03:00:00Z"},talkFuture={...talk,id:"future",publishedAt:"2026-12-30T00:00:00Z"};
const l0={vid:"abcdefghijk",title:"Captain Sicilia: episodio",dir:"Proprio",on:true,pub:"28/12/2026",dur:900,cr:"JH STUDIOS",tipo:"originals"};
const lib=[l0,{...l0,vid:"PROMOTEST01",title:"Captain Sicilia: promo ufficiale"},{...l0,vid:"lmnopqrstuv",dir:"Da verificare"},{...l0,vid:"xyz01234567",pub:"31/12/2026"},{...l0,vid:"890ABCDEFGH",dir:"Proprio solo TV"},{...l0,vid:"aAbBcCdDeEe",on:false},{...l0,vid:"BbBcCdDeEef",cr:"Terzi"}];
const context={document:{getElementById:()=>null},ORIGINALS:OR,LIB:lib,BLOCKVID:new Set(),JHTalk:{available:t=>[talk,talkFuture].filter(e=>Date.parse(e.publishedAt)<=t)},JHQuiz:{available:t=>t>=quiz.availableAt?[quiz]:[]},odFind:id=>lib.find(i=>i.vid===id)||id===quiz.id&&quiz,ogPub:it=>{const [d,m,y]=(it.pub||"").split("/").map(Number);return d?Date.UTC(y,m-1,d):0},officialOwn:it=>it.cr==="JH STUDIOS"&&it.tipo==="originals",ogO:()=>OR[1],odNoOD:v=>/solo TV/i.test(v),ogShort:it=>it.title,stSub:()=>"",ogImg:v=>v,Date,console};
const out=vm.runInNewContext(fs.readFileSync(file,"utf8")+"\n({fpDefs,fpGet,fpHref,fpAsset,fpValidate,fpEpisodes,fpAllEpisodes,fpEpisodeHref,fpDeepId,setData:x=>{FP_DATA=x}})",context);
assert.equal(out.fpDefs().length,15);
assert.equal(out.fpGet("format/sicilia-storia").name,"Sicilia, una storia da riscoprire");
assert.equal(out.fpGet("format/../../private"),null);
assert.equal(out.fpGet("format/jh-review-harry-potter").name,"JH REVIEW – Harry Potter");
assert.equal(out.fpEpisodes(out.fpGet("format/jh-review-harry-potter"),now).length,0);
assert.equal(out.fpGet("format/jh-talk-show/2026-12-29-quotidiano").name,"JH TALK SHOW");
assert.equal(out.fpDeepId("format/jh-talk-show/2026-12-29-quotidiano"),talk.id);
assert.equal(out.fpDeepId("format/../../private"),"");
assert.equal(out.fpEpisodes(out.fpGet("format/jh-talk-show"),now).length,1);
assert.equal(out.fpEpisodes(out.fpGet("format/la-sfida"),now-1).length,0);
assert.equal(out.fpEpisodes(out.fpGet("format/la-sfida"),now).length,1);
assert.equal(out.fpEpisodes(out.fpGet("format/captain-sicilia"),now).length,1);
assert.equal(out.fpEpisodes(out.fpGet("format/jh-wrestling-show"),now).length,0);
const e={id:"jh-wrestling-show-test",format:"jh-wrestling-show",date:day,title:"approved",status:"published",approvedAt:day+"T16:00:00Z",verifiedAt:day+"T17:00:00Z",publishedAt:day+"T18:00:00Z",availableAt:"2026-12-30T08:00:00Z",duration:120,url:"media/formats/jh-wrestling-show/jh-wrestling-show-test.mp4"};
const m={version:1,updatedAt:day+"T18:00:00Z",episodes:[e,
 {...e,id:"jh-wrestling-show-draft",title:"draft",status:"draft",url:"media/formats/jh-wrestling-show/jh-wrestling-show-draft.mp4"},
 {...e,id:"jh-wrestling-show-noapproval",approvedAt:null,url:"media/formats/jh-wrestling-show/jh-wrestling-show-noapproval.mp4"},
 {...e,id:"jh-wrestling-show-external",url:"https://evil.example/preview.mp4"},
 {...e,id:"jh-wrestling-show-invalid",availableAt:day+"T15:00:00Z",url:"media/formats/jh-wrestling-show/jh-wrestling-show-invalid.mp4"}]};
assert.equal(out.fpValidate(m,now).episodes.length,1);
out.setData(out.fpValidate(m,now).episodes);
assert.equal(out.fpEpisodes(out.fpGet("format/jh-wrestling-show"),now).length,0);
assert.equal(out.fpEpisodes(out.fpGet("format/jh-wrestling-show"),Date.parse("2026-12-30T08:00:00Z")).length,1);
assert.equal(out.fpAsset("media/formats/jh-wrestling-show/../private.mp4",e.format,e.id,"mp4"),"");
assert.equal(out.fpAsset(e.url+"?private=1",e.format,e.id,"mp4"),"");
const before=out.fpAllEpisodes(now-1),after=out.fpAllEpisodes(now);
assert.equal(before.some(x=>x.e.id===quiz.id),false);
assert.equal(after.some(x=>x.e.id===quiz.id),true);
assert.equal(after.some(x=>x.e.id===e.id),false);
assert.equal(after.some(x=>x.e.id===talkFuture.id),false);
assert.equal(new Set(after.map(x=>x.e.id)).size,after.length);
const later=out.fpAllEpisodes(Date.parse("2026-12-30T08:00:00Z"));
assert.equal(later.some(x=>x.e.id===e.id),true);
assert.equal(out.fpEpisodeHref(after.find(x=>x.e.id===quiz.id).e,out.fpGet("format/la-sfida")),"#guarda/"+quiz.id);
assert.equal(out.fpEpisodeHref(after.find(x=>x.e.id===talk.id).e,out.fpGet("format/jh-talk-show")),"#format/jh-talk-show/"+talk.id);
console.log("OK format Originals: 15 pagine, Talk pubblicato, quiz embargo, Libreria diritti/attivi, manifest approvazione e disponibilità, URL stretti");

const fTalk=out.fpGet("format/jh-talk-show");
assert.equal(fTalk.image,"media/talk/studio-2027.webp");
assert.equal(out.fpEpisodes(fTalk,now)[0].poster,"media/talk/studio.jpg","le vecchie puntate conservano il poster storico");
context.JHTalk.available=()=>[{...talk,date:"2027-01-02",visualIdentity:"talk-2027"}];
assert.equal(out.fpEpisodes(fTalk,Date.parse("2027-01-03T00:00:00Z"))[0].poster,"media/talk/studio-2027.webp");
console.log("OK copertina format Talk separata da episodi storici");

const fQuiz=out.fpGet("format/la-sfida");assert.equal(fQuiz.image,"media/quiz/studio-2027.webp");assert.equal(out.fpEpisodes(fQuiz,now)[0].poster,quiz.poster);assert.equal(out.fpEpisodes(fQuiz,now)[0].id,quiz.id);console.log("PASS La Sfida: nuovo hero, manifesto e poster storici invariati");
