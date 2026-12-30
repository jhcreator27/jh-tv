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
