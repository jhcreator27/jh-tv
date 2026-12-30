import {test,before,after,beforeEach} from "node:test";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
import {doc,collection,collectionGroup,query,where,limit,orderBy,limitToLast,getDoc,getDocs,setDoc,deleteDoc,writeBatch,serverTimestamp,Timestamp,onSnapshot} from "firebase/firestore";
let env;
const id="qz_20261230",other="qz_20261231",a="Alice",b="Bob",admin="Admin",suspended="Suspended";
const db=u=>u?env.authenticatedContext(u,{email:u+"@example.invalid"}).firestore():env.unauthenticatedContext().firestore();
const time=delta=>Timestamp.fromMillis(Date.now()+delta);
const gate=()=>({startAt:time(-60000),endAt:time(600000),availableAt:time(600000),cutoffAt:time(86400000),enabled:true});
const msg=(d,ep,mid)=>doc(d,"quizLive",ep,"messages",mid),quota=(d,u,ep)=>doc(d,"quizUsers",u,"quizQuota",ep),answer=(d,u,ep)=>doc(d,"quizUsers",u,"quizAnswers",ep),claim=(d,u,ep)=>doc(d,"quizUsers",u,"quizClaims",ep);
const mid=x=>x.repeat(20),ans=Array.from({length:18},(_,i)=>(i+1)+"A").join(",");
const post=(u,ep,m,ids=[],extra={})=>{const d=db(u),batch=writeBatch(d);batch.set(quota(d,u,ep),{episode:ep,ids:[...ids,m],last:m,at:serverTimestamp()});batch.set(msg(d,ep,m),{nickname:"Nick",text:"Bellissimo gioco!",at:serverTimestamp(),...extra});return batch.commit()};
const reply=(u,ep,extra={})=>{const d=db(u),batch=writeBatch(d);batch.set(answer(d,u,ep),{episode:ep,nickname:"Nick",answers:ans,at:serverTimestamp(),...extra});batch.set(claim(d,u,ep),{episode:ep,at:serverTimestamp()});return batch.commit()};
before(async()=>{env=await initializeTestEnvironment({projectId:"demo-jhtv-quiz",firestore:{rules:readFileSync(new URL("../firestore.rules",import.meta.url),"utf8")}})});
after(async()=>env.cleanup());
beforeEach(async()=>{await env.clearFirestore();await env.withSecurityRulesDisabled(async c=>{const d=c.firestore();await setDoc(doc(d,"roles",admin),{role:"admin"});await setDoc(doc(d,"roles",suspended),{role:"user",suspended:true});await setDoc(doc(d,"quizLive",id),gate())})});
test("gate amministrativo, commento pubblico confermato e isolamento due client",async()=>{
 await assertFails(setDoc(doc(db(a),"quizLive",other),gate()));
 await assertSucceeds(setDoc(doc(db(admin),"quizLive",other),gate()));
 await assertFails(post(suspended,id,mid("s")));await assertFails(setDoc(msg(db(),id,mid("g")),{nickname:"Nick",text:"Ciao",at:serverTimestamp()}));
 await assertFails(setDoc(msg(db(a),id,mid("x")),{nickname:"Nick",text:"Bello",at:serverTimestamp()}));
 const seen=new Promise((resolve,reject)=>{let stop;const timeout=setTimeout(()=>{stop?.();reject(Error("snapshot non ricevuto"))},30000);stop=onSnapshot(query(collection(db(b),"quizLive",id,"messages"),orderBy("at"),limitToLast(50)),{includeMetadataChanges:true},snap=>{if(!snap.metadata.fromCache&&snap.docs.some(d=>d.id===mid("a")&&!d.metadata.hasPendingWrites)){clearTimeout(timeout);stop();resolve(snap.docs.find(d=>d.id===mid("a")).data())}},reject)});
 await assertSucceeds(post(a,id,mid("a")));const publicData=await seen;
 assert.deepEqual(Object.keys(publicData).sort(),["at","nickname","text"]);assert.equal(publicData.nickname,"Nick");
 await assertFails(getDoc(quota(db(b),a,id)));
 await assertFails(getDocs(collection(db(),"quizLive",id,"messages"))); // mandatory bounded list
 const guest=await assertSucceeds(getDocs(query(collection(db(),"quizLive",id,"messages"),orderBy("at"),limitToLast(50))));
 assert.equal(guest.size,1);const isolated=await getDocs(query(collection(db(),"quizLive",other,"messages"),orderBy("at"),limitToLast(50)));assert.equal(isolated.size,0);
 await assertFails(post(a,id,mid("b"),[mid("a")])); // rate server-side
 await assertFails(post(b,id,mid("c"),[],{text:"Risposte 1A, 2B"}));await assertFails(post(b,id,mid("d"),[],{text:"email@example.it"}));
 await assertFails(post(b,id,mid("e"),[],{text:"Ciao\nmerda"}));await assertFails(post(b,id,mid("f"),[],{uid:b}));
 await assertSucceeds(post(b,id,mid("b")));await assertFails(deleteDoc(msg(db(b),id,mid("a"))));await assertSucceeds(deleteDoc(msg(db(admin),id,mid("a"))));
});
test("risposte private una per account, nessuna soluzione esposta e cutoff reale",async()=>{
 await assertFails(setDoc(answer(db(a),a,id),{nickname:"Nick",answers:ans,at:serverTimestamp()}));
 await assertFails(reply(a,id,{answers:"1A,2B"}));
 await assertFails(reply(suspended,id));await assertSucceeds(reply(a,id));
 await assertFails(reply(a,id));await assertFails(getDoc(answer(db(b),a,id)));await assertFails(getDoc(answer(db(),a,id)));
 await assertSucceeds(getDoc(answer(db(admin),a,id)));await assertSucceeds(getDoc(answer(db(a),a,id)));
 const answerQuery=u=>query(collectionGroup(db(u),"quizAnswers"),where("episode","==",id),limit(100));
 assert.equal((await assertSucceeds(getDocs(answerQuery(admin)))).size,1);
 await assertFails(getDocs(answerQuery(b)));await assertFails(getDocs(answerQuery(null)));
 await assertFails(getDocs(collectionGroup(db(admin),"quizAnswers")));
 await assertSucceeds(deleteDoc(answer(db(a),a,id)));await assertFails(reply(a,id)); // claim blocks duplicate even after withdrawal
 await env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),"quizLive",id),{startAt:time(-3600000),endAt:time(-1800000),availableAt:time(-1800000),cutoffAt:time(-1000),enabled:true}));
 await assertFails(post(b,id,mid("z")));await assertFails(reply(b,id));await assertFails(post(b,other,mid("z")));
 await assertSucceeds(deleteDoc(claim(db(a),a,id)));
});
