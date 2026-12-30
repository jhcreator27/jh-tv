import assert from 'node:assert/strict';
import { renderOriginals } from '../tools/pagine-originals.mjs';
import { eligibleQuiz } from '../tools/pagine-quiz-originals.mjs';
const first={id:'qz_20261229',date:'2026-12-29',title:'Puntata 01 · 18 domande',duration:904,status:'published',
 url:'media/quiz/2026-12-29-dinamica.mp4',poster:'media/quiz/2026-12-29.jpg',
 publishedAt:'2026-12-29T14:00:16Z',verifiedAt:'2026-12-29T14:00:16Z',availableAt:'2026-12-29T20:00:00Z',cutoffAt:'2026-12-30T16:00:00Z'};
const now=Date.parse('2026-12-30T00:45:00Z'),assets=()=>true;
const future={...first,date:'2026-12-30',id:'qz_20261230',title:'LEAK_FUTURE_QUIZ',url:'media/quiz/2026-12-30.mp4',poster:'media/quiz/2026-12-30.jpg'};
const render=(es,at=now)=>renderOriginals({manifest:{version:1,episodes:[]},quizManifest:{version:1,updatedAt:first.publishedAt,episodes:es},now:at,assetExists:assets});
const privateStuff={...first,description:'LEAK_DESCRIPTION',answers:['LEAK_ANSWER'],comments:[{name:'LEAK_NAME',message:'LEAK_COMMENT'}],questions:['LEAK_QUESTION']};
const pages=render([privateStuff,future]);
assert.deepEqual([...pages.keys()],['/originals/','/originals/la-sfida/','/originals/la-sfida/qz_20261229.html']);
const all=[...pages.values()].join('');
assert(!all.includes('LEAK_'));assert(!all.includes('qz_20261230'));assert(all.includes('/#guarda/qz_20261229'));assert(all.includes('2026-12-30T16:00:00Z'));
assert(!all.includes('<form'));assert(!all.includes('Aggiornamento risposte'));assert(!all.includes('Commenti attivi'));
const page=pages.get('/originals/la-sfida/qz_20261229.html');
assert(page.includes('<video controls preload="none"'));assert(page.includes('/media/quiz/2026-12-29-dinamica.mp4'));
const g=JSON.parse(page.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1])['@graph'];
assert(g.find(x=>x['@type']==='VideoObject').thumbnailUrl[0]==='https://jhtv.eu/media/quiz/2026-12-29.jpg');
assert.equal(render([first],Date.parse('2026-12-29T19:59:59Z')).size,0);
assert.equal(render([first],Date.parse('2026-12-30T16:01:00Z')).size,3);
assert.equal(render([first,first]).size,0);assert.equal(render([{...first,status:'draft'}]).size,0);
assert.equal(render([{...first,rightsOnDemand:false}]).size,0);assert.equal(render([{...first,poster:'https://example.org/a.jpg'}]).size,0);
assert(!eligibleQuiz(first,now,p=>!p.endsWith('.jpg')));
assert(!eligibleQuiz({...future,availableAt:first.availableAt},now,assets));
const next={...future,publishedAt:'2026-12-30T10:00:00Z',verifiedAt:'2026-12-30T09:00:00Z',
 approvedAt:'2026-12-30T09:30:00Z',premiereAt:'2026-12-30T19:00:00Z',availableAt:'2026-12-30T20:00:00Z',cutoffAt:'2026-12-31T16:00:00Z',
 firstTvCompletedAt:null,indexApproved:true,rightsOnDemand:true};
const after=Date.parse('2026-12-30T21:00:00Z');
assert(!eligibleQuiz(next,after,assets));assert(!eligibleQuiz({...next,firstTvCompletedAt:'2026-12-30T19:08:00Z'},after,assets));
assert(eligibleQuiz({...next,firstTvCompletedAt:'2026-12-30T19:16:00Z'},after,assets));
assert(!eligibleQuiz({...next,firstTvCompletedAt:'2026-12-30T19:16:00Z',indexApproved:false},after,assets));
console.log('PASS Quiz legacy #1, embargo, cut-off, private keys/comments never rendered, no future without firstTV+rights+approval, no duplicate, valid native player and VideoObject.');
