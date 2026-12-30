import {test,before,after,beforeEach} from "node:test";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
import {doc,collection,collectionGroup,query,where,orderBy,limit,limitToLast,getDoc,getDocs,setDoc,deleteDoc,updateDoc,writeBatch,serverTimestamp,Timestamp,onSnapshot} from "firebase/firestore";
let env;
const admin="admin",alice="alice",bob="bob",sus="sus",quiz="qz_20261230",talk="2026-12-30-quotidiano";
const db=u=>u?env.authenticatedContext(u,{email:u+"@example.invalid"}).firestore():env.unauthenticatedContext().firestore();
const t=x=>Timestamp.fromMillis(Date.now()+x),mid=x=>x.repeat(20);
const quizGate=()=>({startAt:t(-60000),endAt:t(600000),availableAt:t(600000),cutoffAt:t(86400000),mode:"choices",enabled:true,overlayEnabled:true});
const studioGate=()=>({format:"jh-talk-show",startAt:t(-60000),endAt:t(600000),enabled:true,overlayEnabled:false,selected:"",selectedAt:null});
let sg;
const vote=(u,n,letter,m,extra={})=>{const d=db(u),b=writeBatch(d);b.set(doc(d,"quizUsers",u,"quizVotes",quiz+"_"+n),{episode:quiz,question:n,nickname:"Nick",letter,publicId:m,at:serverTimestamp(),...extra});if(m)b.set(doc(d,"quizLive",quiz,"votes",m),{question:n,nickname:"Nick",letter,at:serverTimestamp()});return b.commit()};
const post=(u,m,extra={})=>{const d=db(u),b=writeBatch(d);b.set(doc(d,"studioUsers",u,"studioQuota",talk),{session:sg.startAt,ids:[m],last:m,at:serverTimestamp()});b.set(doc(d,"studioLive",talk,"studioSubmissions",m),{uid:u,nickname:"Nick",text:"Bel programma!",city:"",consent:false,session:sg.startAt,at:serverTimestamp(),...extra});return b.commit()};
before(async()=>{env=await initializeTestEnvironment({projectId:"demo-jhtv-interactive",firestore:{rules:readFileSync(new URL("../firestore.rules",import.meta.url),"utf8")}})});
after(async()=>env.cleanup());
beforeEach(async()=>{await env.clearFirestore();sg=studioGate();await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();await setDoc(doc(d,"roles",admin),{role:"admin"});await setDoc(doc(d,"roles",sus),{role:"user",suspended:true});await setDoc(doc(d,"quizLive",quiz),quizGate());await setDoc(doc(d,"quizLive",quiz,"questions","01"),{startAt:t(-10000),endAt:t(30000),letters:["A","B","C"]});await setDoc(doc(d,"quizLive",quiz,"questions","02"),{startAt:t(30000),endAt:t(60000),letters:["A","B","C","D"]});await setDoc(doc(d,"studioLive",talk),sg)})});
test("quiz: voto sincronizzato atomico, D non inventata, due client e archivio privato",async()=>{
 await assertFails(vote(alice,"01","D",mid("d")));await assertFails(vote(alice,"02","D",mid("d")));await assertFails(vote(sus,"01","A",mid("s")));await assertFails(vote(alice,"01","A",""));
 await assertFails(setDoc(doc(db(alice),"quizLive",quiz,"votes",mid("x")),{question:"01",nickname:"Nick",letter:"A",at:serverTimestamp()}));
 const seen=new Promise((yes,no)=>{let stop;const timeout=setTimeout(()=>{stop?.();no(Error("snapshot timeout"))},30000);stop=onSnapshot(query(collection(db(bob),"quizLive",quiz,"votes"),orderBy("at"),limitToLast(30)),{includeMetadataChanges:true},s=>{const v=s.docs.find(d=>d.id===mid("a")&&!d.metadata.hasPendingWrites);if(v&&!s.metadata.fromCache){clearTimeout(timeout);stop();yes(v.data())}},no)});
 await assertSucceeds(vote(alice,"01","A",mid("a")));assert.deepEqual(Object.keys(await seen).sort(),["at","letter","nickname","question"]);
 await assertFails(vote(alice,"01","B",mid("b")));await assertFails(vote(bob,"01","B",mid("a")));
 await assertFails(getDoc(doc(db(bob),"quizUsers",alice,"quizVotes",quiz+"_01")));
 const red=await assertSucceeds(getDocs(query(collectionGroup(db(admin),"quizVotes"),where("episode","==",quiz),limit(100))));assert.equal(red.size,1);
 await assertFails(getDocs(query(collectionGroup(db(bob),"quizVotes"),where("episode","==",quiz),limit(100))));
 // Archive: choices are approved from the same public question metadata, no public vote.
 await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),"quizLive",quiz),{...quizGate(),startAt:t(-3600000),endAt:t(-1800000),availableAt:t(-1700000)}));
 await assertSucceeds(vote(bob,"02","D",""));await assertFails(vote(bob,"01","A",mid("b")));
 await assertFails(getDocs(query(collection(db(),"quizLive",quiz,"votes"),orderBy("at"),limitToLast(30))));assert.equal((await getDocs(query(collection(db(admin),"quizLive",quiz,"votes"),orderBy("at"),limitToLast(30)))).size,1);
});
test("studio: whitelist, private moderation, consent, selected approved only",async()=>{
 await assertFails(setDoc(doc(db(admin),"studioLive","terra-di-promesse-01"),{...sg,format:"terra-di-promesse"}));
 await assertFails(setDoc(doc(db(admin),"studioLive","sotto-la-stessa-stella-2026-12-31"),{...sg,format:"sotto-la-stessa-stella"}));
 await assertFails(setDoc(doc(db(alice),"studioLive","2026-12-31-quotidiano"),sg));
 await assertFails(post(sus,mid("s")));await assertFails(post(alice,mid("x"),{city:"Palermo",consent:false}));
 await assertSucceeds(post(alice,mid("a"),{city:"Palermo",consent:true}));
 await assertFails(getDoc(doc(db(bob),"studioLive",talk,"studioSubmissions",mid("a"))));
 const publicDoc=doc(db(admin),"studioLive",talk,"approved",mid("a"));
 await assertFails(updateDoc(doc(db(admin),"studioLive",talk),{selected:mid("a"),selectedAt:serverTimestamp(),overlayEnabled:true}));
 await assertFails(setDoc(doc(db(alice),"studioLive",talk,"approved",mid("a")),{nickname:"Nick",text:"Bel programma!",city:"Palermo",session:sg.startAt,at:serverTimestamp()}));
 await assertFails(setDoc(publicDoc,{nickname:"Nick",text:"Testo falsificato",city:"Palermo",session:sg.startAt,at:serverTimestamp()}));
 const d=db(admin),b=writeBatch(d);b.set(doc(d,"studioLive",talk,"approved",mid("a")),{nickname:"Nick",text:"Bel programma!",city:"Palermo",session:sg.startAt,at:serverTimestamp()});b.update(doc(d,"studioLive",talk),{selected:mid("a"),selectedAt:serverTimestamp(),overlayEnabled:true});await assertSucceeds(b.commit());
 const pub=await getDoc(doc(db(),"studioLive",talk,"approved",mid("a")));assert.deepEqual(Object.keys(pub.data()).sort(),["at","city","nickname","session","text"]);assert.equal(pub.data().city,"Palermo");
 await assertFails(post(alice,mid("b")));await assertSucceeds(post(bob,mid("b")));
 await assertSucceeds(updateDoc(doc(db(admin),"studioLive",talk),{enabled:false,overlayEnabled:false}));await assertFails(post(bob,mid("z")));
 await assertSucceeds(deleteDoc(doc(db(admin),"studioLive",talk,"approved",mid("a"))));
});
test("Regia: attiva atomicamente 18 finestre verificate, non una quarta opzione fittizia",async()=>{
 const id="qz_20270101",g={...quizGate(),startAt:t(60000),endAt:t(1000000),availableAt:t(1000000),cutoffAt:t(86400000)};
 const d=db(admin),b=writeBatch(d);b.set(doc(d,"quizLive",id),g);
 for(let i=1;i<=18;i++){const start=Timestamp.fromMillis(g.startAt.toMillis()+i*35000);b.set(doc(d,"quizLive",id,"questions",String(i).padStart(2,"0")),{startAt:start,endAt:Timestamp.fromMillis(start.toMillis()+28000),letters:["A","B","C"]})}
 await assertSucceeds(b.commit());
 const qs=await getDocs(collection(db(),"quizLive",id,"questions"));assert.equal(qs.size,18);
 await assertFails(setDoc(doc(db(admin),"quizLive",id,"questions","01"),{startAt:g.startAt,endAt:Timestamp.fromMillis(g.startAt.toMillis()+28000),letters:["A","B","C","E"]}));
 await assertFails(setDoc(doc(db(alice),"quizLive",id,"questions","01"),{startAt:g.startAt,endAt:Timestamp.fromMillis(g.startAt.toMillis()+28000),letters:["A","B","C"]}));
});

test("JH News: continuous channel gate, 20 per rolling 24-hour window, moderation and revocation",async()=>{
 const id="jhnews",start=Timestamp.fromMillis(0),end=Timestamp.fromMillis(4102444800000);
 const d=db(admin),gate={format:"jh-news",startAt:start,endAt:end,enabled:true,overlayEnabled:false,selected:"",selectedAt:null};
 const g=doc(d,"studioLive",id),quota=u=>doc(db(u),"studioUsers",u,"studioQuota",id);
 const submit=(u,m,ids,windowStart=serverTimestamp(),extra={})=>{
   const s=db(u),b=writeBatch(s);
   b.set(doc(s,"studioUsers",u,"studioQuota",id),{session:start,ids,last:m,at:serverTimestamp(),windowStart});
   b.set(doc(s,"studioLive",id,"studioSubmissions",m),{uid:u,nickname:"Nick",text:"Bel programma!",city:"",consent:false,session:start,at:serverTimestamp(),...extra});
   return b.commit();
 };
 await assertFails(setDoc(doc(db(alice),"studioLive",id),gate));
 await assertFails(setDoc(g,{...gate,format:"jh-talk-show"}));
 await assertFails(setDoc(g,{...gate,endAt:t(60000)}));
 await assertFails(setDoc(doc(d,"studioLive","jhnews-fake"),gate));
 await assertSucceeds(setDoc(g,gate));
 await assertFails(submit(sus,mid("s"),[mid("s")]));
 await assertFails(submit(alice,mid("x"),[mid("x")],serverTimestamp(),{city:"Palermo",consent:false}));
 await assertSucceeds(submit(alice,mid("a"),[mid("a")]));
 const q0=(await getDoc(quota(alice))).data();
 await assertFails(submit(alice,mid("b"),[mid("a"),mid("b")],q0.windowStart)); // 20 seconds
 await assertFails(getDoc(doc(db(bob),"studioLive",id,"studioSubmissions",mid("a"))));
 const pub=doc(d,"studioLive",id,"approved",mid("a"));
 await assertFails(setDoc(doc(db(alice),"studioLive",id,"approved",mid("a")),{nickname:"Nick",text:"Bel programma!",city:"",session:start,at:serverTimestamp()}));
 await assertSucceeds(setDoc(pub,{nickname:"Nick",text:"Bel programma!",city:"",session:start,at:serverTimestamp()}));
 const read=await assertSucceeds(getDocs(query(collection(db(),"studioLive",id,"approved"),orderBy("at","desc"),limit(20))));
 assert.equal(read.size,1);assert.deepEqual(Object.keys(read.docs[0].data()).sort(),["at","city","nickname","session","text"]);
 await assertFails(getDocs(query(collection(db(),"studioLive",id,"approved"),limit(31))));
 const ids=Array.from({length:19},(_,i)=>String(i).padStart(20,"z")),window=t(-3600000);
 const seed=(list,windowStart)=>env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),"studioUsers",alice,"studioQuota",id),{session:start,ids:list,last:list.at(-1),at:t(-21000),windowStart}));
 await seed(ids,window);
 await assertFails(submit(alice,mid("b"),[mid("b")])); // reset before window expiry
 await assertSucceeds(submit(alice,mid("b"),ids.concat(mid("b")),window));
 await seed(ids.concat(mid("b")),window);
 await assertFails(submit(alice,mid("c"),ids.concat(mid("b"),mid("c")),window)); // 21
 await seed(ids.concat(mid("b")),t(-86400001));
 await assertSucceeds(submit(alice,mid("c"),[mid("c")])); // new window
 await assertSucceeds(updateDoc(g,{enabled:false,overlayEnabled:false}));
 await assertFails(submit(bob,mid("d"),[mid("d")]));
 await assertFails(getDocs(query(collection(db(),"studioLive",id,"approved"),limit(20))));
 await assertFails(deleteDoc(quota(alice))); // revoke/reopen can't reset anti-spam
 await assertSucceeds(deleteDoc(pub)); // moderator can remove while disabled
});
