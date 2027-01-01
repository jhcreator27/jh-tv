import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {eligibleTalk} from '../tools/pagine-originals.mjs';
const date='2026-12-31',raw=JSON.parse(fs.readFileSync(new URL('../media/talk/episodes.json',import.meta.url))).episodes.find(e=>e.id===date+'-quotidiano');
const ctx=vm.createContext({Date,Intl,Math,Number,Array,Object,Set,console,URL,window:{},AbortSignal,document:{addEventListener(){}}});
vm.runInContext(fs.readFileSync(new URL('../js/jhtv-talk.js',import.meta.url),'utf8'),ctx);
const gate=ctx.window.JHTalk,now=Date.parse(date+'T09:00:00Z'),v=(e,t=now,up=t)=>gate.validate({version:1,updatedAt:new Date(up).toISOString(),episodes:[e]},t).episodes;
// Test the pending state independently of the real episode's later successful broadcast.
let ep={...raw,firstTvCompletedAt:null,rightsOnDemand:false,indexApproved:false,recoveryAt:date+'T11:33:00Z',recoveryScheduledAt:date+'T08:30:00Z'};
assert.equal(ep.firstTvCompletedAt,null);const validated=v(ep)[0];assert(validated);assert.equal(validated.premiereAt,date+'T06:30:00.000Z');assert.equal(validated.recoveryAt,date+'T11:33:00.000Z');assert.equal(validated.recoveryScheduledAt,date+'T08:30:00.000Z');
for(const start of [450,753])assert(gate.canAir(validated,date,start,'jhtv'));
for(const [start,ch] of [[1203,'jhtv'],[1385,'jhtv'],[1260,'news'],[753,'news'],[753,'azione']])assert(!gate.canAir(validated,date,start,ch));
assert.equal(gate.playoutPadding(validated,date,753,'jhtv'),15);assert.equal(gate.playoutPadding(validated,date,450,'jhtv'),0);
const before=Date.parse(date+'T12:07:02Z'),end=Date.parse(date+'T12:07:03Z'),after=end+500;
assert(!gate.canOnDemand(validated,after));assert(!eligibleTalk(ep,after,()=>true));
const stamped=(e,t)=>({...e,firstTvCompletedAt:new Date(t).toISOString(),rightsOnDemand:true,indexApproved:true,approvedAt:raw.verifiedAt});
assert.equal(v(stamped(ep,before),before).length,0);assert(!eligibleTalk(stamped(ep,before),before,()=>true));
const done=v(stamped(ep,after),after)[0];assert(done);assert(gate.canOnDemand(done,after));assert(gate.canAir(done,date,1203,'jhtv'));assert(gate.canAir(done,date,1260,'news'));assert(eligibleTalk(stamped(ep,after),after,()=>true));
for(const bad of [{recoveryAt:date+'T11:33:01Z'},{recoveryAt:date+'T06:30:00Z'},{recoveryAt:'2027-01-01T11:33:00Z'},{recoveryScheduledAt:null},{recoveryScheduledAt:date+'T07:00:00Z'},{recoveryScheduledAt:date+'T11:33:00Z'},{recoveryScheduledAt:date+'T10:00:00Z'},{id:date+'-false'},{recoveryRetryAt:date+'T19:03:00Z'},{recoveryAt:undefined}]){
 assert.equal(v({...ep,...bad}).length,0,JSON.stringify(bad));
 if(!bad.recoveryScheduledAt||bad.recoveryScheduledAt!==date+'T10:00:00Z')assert(!eligibleTalk(stamped({...ep,...bad},after),after,()=>true),JSON.stringify(bad));
}
const eve=v({...ep,recoveryAt:date+'T19:03:00Z'})[0];assert(eve);assert(!gate.canAir(eve,date,753,'jhtv'));assert(gate.canAir(eve,date,1203,'jhtv'));assert.equal(gate.playoutPadding(eve,date,1203,'jhtv'),15);
assert.equal(v({...ep,recoveryAt:date+'T19:03:00Z',duration:3600}).length,0,'Speciale non può perdere il documentario');
const hist=JSON.parse(fs.readFileSync(new URL('../media/talk/episodes.json',import.meta.url))).episodes.find(e=>e.date==='2026-12-30');assert(hist);assert(eligibleTalk(hist,now,()=>true));assert(!eligibleTalk({...hist,firstTvCompletedAt:'2026-12-30T12:06:06Z'},now,()=>true));
console.log('PASS recupero quotidiano: slot, autorizzazione temporale, conservazione prima TV, margine, gate archivio e SEO, storico #3');
