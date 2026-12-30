// Static LA SFIDA archive — separate from the live quiz, moderation and private answer keys.
export const QUIZ_BASE='/originals/la-sfida/';
const SITE='https://jhtv.eu';
const LEGACY=Object.freeze({
 id:'qz_20261229',date:'2026-12-29',title:'Puntata 01 · 18 domande',duration:904,status:'published',
 url:'media/quiz/2026-12-29-dinamica.mp4',poster:'media/quiz/2026-12-29.jpg',
 publishedAt:'2026-12-29T14:00:16Z',verifiedAt:'2026-12-29T14:00:16Z',
 availableAt:'2026-12-29T20:00:00Z',cutoffAt:'2026-12-30T16:00:00Z'
});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const utc=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(s)?Date.parse(s):NaN;
const dateOK=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const asset=(s,ext)=>typeof s==='string'&&new RegExp('^(?:\\./)?media/quiz/[a-zA-Z0-9_-]+\\.'+ext+'$').test(s)?s.replace(/^\.\//,''):'';
const fmtDate=s=>new Intl.DateTimeFormat('it-IT',{dateStyle:'long',timeZone:'UTC'}).format(new Date(s+'T00:00:00Z'));
const fmtCut=s=>new Intl.DateTimeFormat('it-IT',{dateStyle:'long',timeStyle:'short',timeZone:'Europe/Rome'}).format(new Date(s));
const duration=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const iso=s=>'PT'+Math.floor(s/60)+'M'+s%60+'S';
const title=e=>e.id===LEGACY.id?LEGACY.title:'Puntata del '+fmtDate(e.date);
const summary=e=>e.id===LEGACY.id?'La prima puntata di LA SFIDA, quiz originale JHTV con 18 domande di cultura generale. Partecipa dalla pagina On Demand.':'Puntata del quiz originale JHTV. Partecipa dalla pagina On Demand.';
const path=e=>QUIZ_BASE+e.id+'.html';
const season={'@type':'TVSeries','@id':SITE+QUIZ_BASE+'#serie',name:'LA SFIDA',url:SITE+QUIZ_BASE,
 description:'Il quiz originale di JHTV. Domande di cultura generale e partecipazione attraverso i commenti della puntata in On Demand.',inLanguage:'it',
 productionCompany:{'@type':'Organization',name:'JH STUDIOS',url:SITE+'/'}};
const crumbs=items=>({'@type':'BreadcrumbList',itemListElement:items.map(([name,p],i)=>({'@type':'ListItem',position:i+1,name,item:SITE+p}))});
export function eligibleQuiz(e,now,assetExists) {
 if(!e||!dateOK(e.date)||e.id!=='qz_'+e.date.replaceAll('-','')||e.status!=='published'||
 !Number.isInteger(e.duration)||e.duration<900||e.duration>1200||typeof e.title!=='string'||!e.title.trim()||
 !asset(e.url,'mp4')||!asset(e.poster,'jpg')||!assetExists(asset(e.url,'mp4'))||!assetExists(asset(e.poster,'jpg')))return false;
 const pu=utc(e.publishedAt),v=utc(e.verifiedAt),av=utc(e.availableAt),cut=utc(e.cutoffAt);
 if(![pu,v,av,cut].every(Number.isFinite)||pu<v||pu>now||av<pu||av>now||cut<=av)return false;
 if(e.withdrawnAt!=null||e.rightsOnDemand===false||e.indexApproved===false)return false;
 // Exact legacy #1 already aired fully 29/12, 20:38–20:53 CET; OD verified at 21:04.
 // No future episode is admitted simply because its availableAt is in the past.
 if(Object.entries(LEGACY).every(([k,x])=>e[k]===x)&&!('premiereAt' in e)&&!('firstTvCompletedAt' in e))return true;
 const apr=utc(e.approvedAt),prem=utc(e.premiereAt),done=utc(e.firstTvCompletedAt);
 return e.indexApproved===true&&e.rightsOnDemand===true&&[apr,prem,done].every(Number.isFinite)&&
 apr<=prem&&done>=prem+e.duration*1000&&done<=now&&av>=done;
}
export function renderQuiz({manifest,now,assetExists,page}) {
 if(!Number.isFinite(now)||manifest?.version!==1||!Array.isArray(manifest.episodes)||!Number.isFinite(utc(manifest.updatedAt))||
 utc(manifest.updatedAt)>now+300000||typeof assetExists!=='function'||typeof page!=='function')throw Error('Manifest Quiz non valido');
 const counts=new Map();
 for(const x of manifest.episodes){if(x?.id)counts.set(x.id,(counts.get(x.id)||0)+1)}
 const episodes=manifest.episodes.filter(e=>counts.get(e?.id)===1&&eligibleQuiz(e,now,assetExists)).sort((a,b)=>b.date.localeCompare(a.date));
 const pages=new Map();
 if(!episodes.length)return pages;
 const latest=episodes[0],poster='/'+asset(latest.poster,'jpg');
 const list='<ul class="oa-rows">'+episodes.map(e=>'<li><a href="'+path(e)+'">'+esc(title(e))+'</a><p class="m"><time datetime="'+e.date+'">'+fmtDate(e.date)+'</time> · '+duration(e.duration)+'</p><p>'+esc(summary(e))+'</p></li>').join('')+'</ul>';
 pages.set(QUIZ_BASE,page({path:QUIZ_BASE,title:'LA SFIDA | Archivio puntate originali JHTV',desc:season.description,image:poster,
 graph:[{...season,episode:episodes.map(e=>({'@id':SITE+path(e)+'#episodio'}))},crumbs([['JH Originals','/originals/'],['LA SFIDA',QUIZ_BASE]])],
 body:'<p class="pg-cr"><a href="/originals/">JH Originals</a> › LA SFIDA</p><div class="pg-testa"><h1>LA SFIDA</h1><p>'+esc(season.description)+'</p><p class="m">Le puntate disponibili dopo la prima TV.</p></div><h2>Archivio puntate</h2>'+list}));
 for(const e of episodes) {
 const p=path(e),name=title(e),desc=summary(e),image='/'+asset(e.poster,'jpg'),video='/'+asset(e.url,'mp4'),player='/#guarda/'+e.id;
 // Never incorporate arbitrary description, chapters, questions, answers, or comments from any manifest.
 // No duplicate forms and no stateful cutoff claim generated here; authoritative player owns participation.
 const vd={'@type':'VideoObject','@id':SITE+p+'#video',name:'LA SFIDA – '+name,description:desc,thumbnailUrl:[SITE+image],
 uploadDate:e.availableAt,contentUrl:SITE+video,duration:iso(e.duration),inLanguage:'it',isAccessibleForFree:true};
 const ep={'@type':'TVEpisode','@id':SITE+p+'#episodio',name,description:desc,url:SITE+p,datePublished:e.availableAt,
 duration:iso(e.duration),inLanguage:'it',partOfSeries:{'@id':season['@id']},video:{'@id':vd['@id']}};
 pages.set(p,page({path:p,title:'LA SFIDA – '+name+' | JHTV',desc,image,type:'video.episode',
 graph:[ep,season,vd,crumbs([['JH Originals','/originals/'],['LA SFIDA',QUIZ_BASE],[name,p]])],
 body:'<p class="pg-cr"><a href="/originals/">JH Originals</a> › <a href="'+QUIZ_BASE+'">LA SFIDA</a></p><h1>LA SFIDA – '+esc(name)+'</h1>'+
 '<p class="m"><time datetime="'+e.date+'">'+fmtDate(e.date)+'</time> · '+duration(e.duration)+'</p>'+
 '<video controls preload="none" playsinline poster="'+image+'" aria-label="LA SFIDA"><source src="'+video+'" type="video/mp4">Il tuo browser non supporta questo video.</video>'+
 '<p>'+esc(desc)+'</p><p><a class="b" href="'+player+'">Apri la puntata in On Demand</a></p>'+
 '<p>Termine per inviare le risposte: <time datetime="'+e.cutoffAt+'">'+esc(fmtCut(e.cutoffAt))+'</time> (ora italiana). La possibilità di partecipare e le informazioni successive sono gestite nella pagina On Demand.</p>'+
 '<p><a href="'+QUIZ_BASE+'">Torna all’archivio LA SFIDA</a></p>'}));
 }
 return pages;
}
