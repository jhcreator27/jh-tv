import assert from 'node:assert/strict';
import { renderOriginals, eligibleTalk } from '../tools/pagine-originals.mjs';
const now=Date.parse('2026-12-30T12:00:00Z');
const first={id:'2026-12-28-quotidiano',date:'2026-12-28',title:'La città che cambia',description:'Puntata & fonti </script>',duration:2336,status:'published',url:'./media/talk/2026-12-28-quotidiano.mp4',verifiedAt:'2026-12-28T07:17:29Z',publishedAt:'2026-12-28T07:22:16Z',chapters:[{t:0,title:'Inizio'},{t:7000,title:'NON MOSTRARE'}],sources:[{title:'Fonte',url:'https://example.org/'},{title:'BAD',url:'javascript:alert(1)'}]};
const second={...first,id:'2026-12-29-quotidiano',date:'2026-12-29',url:'./media/talk/2026-12-29-quotidiano.mp4',duration:2113,verifiedAt:'2026-12-29T03:50:48Z',publishedAt:'2026-12-29T03:52:54Z'};
const third={...first,id:'2026-12-30-quotidiano',date:'2026-12-30',url:'./media/talk/2026-12-30-quotidiano.mp4',title:'SEGRETO EPISODIO #3',description:'NON PUBBLICARE IL CONTENUTO',duration:1986,verifiedAt:'2026-12-30T00:27:51Z',publishedAt:'2026-12-30T00:33:52Z',premiereAt:'2026-12-30T06:30:00Z',firstTvCompletedAt:null};
const check=e=>eligibleTalk(e,now,()=>true);
assert(check(first));assert(check(second));assert(!check(third));
assert(!check({...first,status:'draft'}));assert(!check({...first,rightsOnDemand:false}));assert(!check({...first,url:'https://example.org/x.mp4'}));assert(!check({...first,duration:1}));assert(!check({...first,availableAt:'2026-12-31T12:00:00Z'}));
assert(!check({...third,firstTvCompletedAt:'2026-12-30T07:05:00Z'}));
assert(!check({...third,firstTvCompletedAt:'2026-12-30T06:45:00Z',indexApproved:true,rightsOnDemand:true,approvedAt:'2026-12-30T00:25:00Z'}));
assert(check({...third,firstTvCompletedAt:'2026-12-30T07:05:00Z',indexApproved:true,rightsOnDemand:true,approvedAt:'2026-12-30T00:25:00Z'}));
assert(!eligibleTalk(first,now,()=>false));
const render=(es,links=[])=>renderOriginals({manifest:{version:1,updatedAt:'2026-12-30T07:05:00Z',episodes:es},now,assetExists:p=>p.endsWith('.mp4')||es.some(e=>e.poster===p&&p.endsWith('.jpg')),originalLinks:links});
const pages=render([first,second,third],[{title:'L’ultima brace',id:'CWWNIP4W-Wc',indexApproved:true},{title:'NON AUTORIZZATO',id:'abcdefghijk'}]);
assert.deepEqual([...pages.keys()],['/originals/','/originals/jh-talk-show/','/originals/jh-talk-show/2026-12-29-quotidiano.html','/originals/jh-talk-show/2026-12-28-quotidiano.html']);
const all=[...pages.values()].join('');
assert(!all.includes('SEGRETO EPISODIO'));assert(!all.includes('2026-12-30-quotidiano'));assert(!all.includes('NON AUTORIZZATO'));assert(!all.includes('NON PUBBLICARE'));assert(!all.includes('javascript:alert'));assert(!all.includes('NON MOSTRARE'));
assert(all.includes('/guarda/CWWNIP4W-Wc.html'));assert(all.includes('Puntata &amp; fonti &lt;/script&gt;'));
for(const [p,h] of pages){assert(h.includes('rel="canonical" href="https://jhtv.eu'+p+'"'));assert(h.includes('<h1>'));const matches=[...h.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)];assert.equal(matches.length,1);const parsed=JSON.parse(matches[0][1]);assert(parsed['@graph'].length>0);assert(!h.includes('"@type":"VideoObject"'));if(p.endsWith('.html')){assert(h.includes('<video controls preload="none"'));assert(h.includes('/talk.html#'));}}
assert.equal(render([first,first,third]).size,0);
const validPoster={...first,poster:'media/talk/'+first.id+'.jpg'};
assert([...render([validPoster]).values()].some(x=>x.includes('"@type":"VideoObject"')));
assert.equal(render([{...first,status:'withdrawn'}]).size,0);
console.log('PASS gate legacy known broadcasts, premiere #3 fail closed, future explicit gate, invalid rights, missing assets, stale/duplicate records, source escaping, canonicals, JSON-LD and playback entry links');

const actualThumb=renderOriginals({manifest:{version:1,episodes:[first]},now,assetExists:p=>p.endsWith(".mp4")||p==="originals/jh-talk-show/thumbs/"+first.id+".jpg"});assert(actualThumb.get("/originals/jh-talk-show/"+first.id+".html").includes('"@type":"VideoObject"'));
