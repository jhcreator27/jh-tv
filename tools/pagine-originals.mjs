// Static crawlable Originals archive. No network, no schedule writes, no player changes.
// The two legacy episodes were already published and have confirmed television broadcasts.
// New episodes require an explicit SEO/OD approval AND a verified first-TV completion.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, unlinkSync, statSync, renameSync } from 'node:fs';
import {spawnSync} from 'node:child_process';
import { join } from 'node:path';
import { QUIZ_BASE, renderQuiz } from './pagine-quiz-originals.mjs';
const SITE='https://jhtv.eu', BASE='/originals/', TALK=BASE+'jh-talk-show/';
const MARK='<!-- generated:jhtv-originals-archive:v1 -->';
const LEGACY=Object.freeze({
 '2026-12-28-quotidiano': {duration:2336,publishedAt:'2026-12-28T07:22:16Z',verifiedAt:'2026-12-28T07:17:29Z'},
 '2026-12-29-quotidiano': {duration:2113,publishedAt:'2026-12-29T03:52:54Z',verifiedAt:'2026-12-29T03:50:48Z'}
});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=o=>JSON.stringify(o).replace(/</g,'\\u003c');
const utc=s=>typeof s==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(s)?Date.parse(s):NaN;
const text=s=>typeof s==='string'&&s.trim().length>0;
const date=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'));
const epoch=s=>Number.isFinite(utc(s));
const duration=s=>[Math.floor(s/60),s%60].map((x,i)=>i?String(x).padStart(2,'0'):x).join(':');
const iso=s=>'PT'+Math.floor(s/3600)+'H'+Math.floor(s%3600/60)+'M'+s%60+'S';
const fmtDate=s=>new Intl.DateTimeFormat('it-IT',{dateStyle:'long',timeZone:'UTC'}).format(new Date(s+'T00:00:00Z'));
const pathMedia=e=>'media/talk/'+e.id+'.mp4';
const episodePath=e=>TALK+e.id+'.html';
const thumbPath=e=>'originals/jh-talk-show/thumbs/'+e.id+'.jpg';
function safeSource(s) {
 if(!text(s?.title)||!text(s?.url)) return false;
 try { const u=new URL(s.url); return u.protocol==='https:'&&!u.username&&!u.password; } catch{return false}
}
export function eligibleTalk(e,now,assetExists) {
 if(!e||!date(e.date)||e.id!==e.date+'-quotidiano'||!text(e.title)||!text(e.description)||
 !Number.isSafeInteger(e.duration)||e.duration<=0||e.status!=='published'||
 ![pathMedia(e),'./'+pathMedia(e)].includes(e.url)||
 !epoch(e.publishedAt)||!epoch(e.verifiedAt)||utc(e.verifiedAt)>utc(e.publishedAt)||
 utc(e.publishedAt)>now||!assetExists(pathMedia(e)))return false;
 if(e.availableAt!=null&&(!epoch(e.availableAt)||utc(e.availableAt)>now||utc(e.availableAt)<utc(e.publishedAt)))return false;
 if(e.withdrawnAt!=null||e.rightsOnDemand===false||e.indexApproved===false)return false;
 const old=LEGACY[e.id];
 if(old&&!('premiereAt' in e)&&!('firstTvCompletedAt' in e)&&!('recoveryAt' in e)&&Object.entries(old).every(([k,v])=>e[k]===v))return true;
 // Same recovery restrictions as the public runtime; archive requires
 // actual completion of the latest authorized recovery, not a theoretical end.
 const recovery='recoveryAt' in e,retry='recoveryRetryAt' in e,scheduled='recoveryScheduledAt' in e;
 if(!recovery&&scheduled||!recovery&&retry)return false;
 const rome=t=>{if(!Number.isFinite(t))return null;const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t)).map(x=>[x.type,x.value]));return{date:p.year+'-'+p.month+'-'+p.day,min:+p.hour*60 + +p.minute + +p.second/60+(t%1000)/60000}};
 const p=epoch(e.premiereAt)?utc(e.premiereAt):NaN,r=recovery&&epoch(e.recoveryAt)?utc(e.recoveryAt):NaN;
 if(recovery){
  if(e.date==='2026-12-30'){
   if(p!==Date.parse('2026-12-30T06:30:00Z')||r!==Date.parse('2026-12-30T11:33:00Z'))return false;
   if(retry&&(!epoch(e.recoveryRetryAt)||utc(e.recoveryRetryAt)!==Date.parse('2026-12-30T19:03:00Z')))return false;
  }else{
   const orig=rome(p),rr=rome(r),s=epoch(e.recoveryScheduledAt)?utc(e.recoveryScheduledAt):NaN;
   if(e.date<'2026-12-31'||retry||orig?.date!==e.date||![450,753,1203,1385].includes(orig.min)||rr?.date!==e.date||![753,1203].includes(rr.min)||(e.date==="2026-12-31"&&rr.min===1203&&e.duration+15>3420)||!Number.isFinite(s)||s<p+e.duration*1000||s>=r||s>now)return false;
  }
 }
 const floor=Math.max(p,recovery?r:p,retry?utc(e.recoveryRetryAt):p)+e.duration*1000;
 return e.indexApproved===true&&e.rightsOnDemand===true&&epoch(e.approvedAt)&&
 utc(e.approvedAt)<=now&&epoch(e.premiereAt)&&epoch(e.firstTvCompletedAt)&&
 utc(e.firstTvCompletedAt)>=floor&&utc(e.firstTvCompletedAt)<=now;
}
const series={'@type':'TVSeries','@id':SITE+TALK+'#serie',name:'JH TALK SHOW',url:SITE+TALK,inLanguage:'it',
 description:'Il videopodcast originale JHTV di attualità e approfondimento, condotto da Marco ed Elena, conduttori virtuali.',
 productionCompany:{'@type':'Organization',name:'JH STUDIOS',url:SITE+'/'}};
const crumbs=items=>({'@type':'BreadcrumbList',itemListElement:items.map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:SITE+url}))});
const page=({path,title,desc,body,graph,image='/logo-bug.png',type='website'})=>'<!doctype html>\n'+MARK+
'\n<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
'<title>'+esc(title)+'</title><meta name="description" content="'+esc(desc)+'"><link rel="canonical" href="'+SITE+path+'">'+
'<meta name="robots" content="max-image-preview:large"><meta name="theme-color" content="#07070a"><link rel="icon" href="/icon.png">'+
'<meta property="og:site_name" content="JHTV"><meta property="og:locale" content="it_IT"><meta property="og:type" content="'+type+'">'+
'<meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(desc)+'"><meta property="og:url" content="'+SITE+path+'">'+
'<meta property="og:image" content="'+SITE+image+'"><script type="application/ld+json">'+json({'@context':'https://schema.org','@graph':graph})+'</script>'+
'<link rel="stylesheet" href="/css/jhtv-pagine.css"><style>header{flex-wrap:wrap}video{display:block;width:100%;aspect-ratio:16/9;background:#000;max-height:70vh} .oa-rows{display:grid;gap:14px;list-style:none;padding:0}.oa-rows li{border:1px solid #35353e;border-radius:12px;padding:16px}.oa-rows a{font-weight:800}.oa-rows p{margin:8px 0}.oa-chapters li{margin:8px 0}.oa-chapters a{overflow-wrap:anywhere}</style></head>'+
'<body><a class="pg-skip" href="#contenuto">Vai al contenuto</a><header><a href="/" aria-label="JH TV Home"><img src="/logo-bug.png" alt="JH TV" width="40" height="40"></a>'+
'<a href="/">Diretta TV</a><a href="/guarda/">On Demand</a><a href="/originals/">JH Originals</a><a href="/news.html">JH NEWS</a></header><main id="contenuto">'+body+
'</main><footer><p>Un progetto JH STUDIOS · JH NETWORK</p><p><a href="/#legale">Note legali e diritti</a> · <a href="/#contatti">Contatti</a> · <a href="/privacy.html">Privacy</a></p></footer></body></html>\n';
const card=e=>'<li><a href="'+episodePath(e)+'">'+esc(e.title)+'</a><p class="m"><time datetime="'+e.date+'">'+fmtDate(e.date)+'</time> · '+duration(e.duration)+'</p><p>'+esc(e.description)+'</p></li>';
const list=es=>'<ul class="oa-rows">'+es.map(card).join('')+'</ul>';
// originalLinks are already generated canonical /guarda/ pages only; caller must use exact positive rights, real published Originals.
function catalogLinks(items) {
 const seen=new Set();return (items||[]).filter(x=>x&&x.indexApproved===true&&/^[\w-]{11}$/.test(x.id)&&text(x.title)&&!seen.has(x.id)&&seen.add(x.id));
}
export function renderOriginals({manifest,now,assetExists,originalLinks=[],quizManifest=null}) {
 if(!Number.isFinite(now)||manifest?.version!==1||!Array.isArray(manifest.episodes)||typeof assetExists!=='function')throw Error('Manifest/input Originals non valido');
 const counts=new Map();
 for(const x of manifest.episodes){if(x?.id)counts.set(x.id,(counts.get(x.id)||0)+1)}
 const episodes=manifest.episodes.filter(e=>counts.get(e?.id)===1&&eligibleTalk(e,now,assetExists)&&(!e.firstTvCompletedAt||(epoch(manifest.updatedAt)&&utc(e.firstTvCompletedAt)<=utc(manifest.updatedAt)))).sort((a,b)=>b.date.localeCompare(a.date));
 const links=catalogLinks(originalLinks);
 const quizPages=quizManifest?renderQuiz({manifest:quizManifest,now,assetExists,page}):new Map();
 const pages=new Map();
 if(!episodes.length&&!links.length&&!quizPages.size)return pages;
 const paths=episodes.map(episodePath);
 const seriesCard=episodes.length?'<h2>JH TALK SHOW</h2><p>'+esc(series.description)+'</p><a class="b" href="'+TALK+'">Tutte le puntate</a>':'';
 const quizCard=quizPages.size?'<h2>LA SFIDA</h2><p>Il quiz originale JHTV.</p><a class="b" href="'+QUIZ_BASE+'">Tutte le puntate</a>':'';
 const other=links.length?'<h2>Produzioni originali</h2><ul class="oa-rows">'+links.map(x=>'<li><a href="/guarda/'+x.id+'.html">'+esc(x.title)+'</a></li>').join('')+'</ul>':'';
 pages.set(BASE,page({path:BASE,title:'JH Originals | Format originali JHTV',desc:'Archivio ufficiale delle produzioni originali e delle puntate disponibili di JHTV.',graph:[{'@type':'CollectionPage',url:SITE+BASE,name:'JH Originals',inLanguage:'it',hasPart:[...(episodes.length?[{'@id':series['@id']}]:[]),...(quizPages.size?[{'@id':SITE+QUIZ_BASE+'#serie'}]:[]),...links.map(x=>({'@id':SITE+'/guarda/'+x.id+'.html'}))]},...(episodes.length?[series]:[])],body:'<div class="pg-testa"><h1>JH Originals</h1><p>Le produzioni originali disponibili di JHTV.</p></div>'+seriesCard+quizCard+other}));
 for(const [p,h] of quizPages)pages.set(p,h);
 if(!episodes.length)return pages;
 pages.set(TALK,page({path:TALK,title:'JH TALK SHOW | Archivio puntate originali JHTV',desc:series.description,image:'/media/talk/studio.jpg',graph:[{...series,episode:paths.map(p=>({'@id':SITE+p+'#episodio'}))},crumbs([['JH Originals',BASE],['JH TALK SHOW',TALK]])],body:'<p class="pg-cr"><a href="'+BASE+'">JH Originals</a> › JH TALK SHOW</p><div class="pg-testa"><h1>JH TALK SHOW</h1><p>'+esc(series.description)+'</p><p class="m">Puntate pubblicate, disponibili dopo la prima TV.</p></div><h2>Archivio puntate</h2>'+list(episodes)+'<p><a href="/talk.html">Apri il player del format</a></p>'}));
 for(const e of episodes) {
 const path=episodePath(e),p=typeof e.poster==='string'?e.poster.replace(/^\.\//,''):'';
 const poster=p==='media/talk/'+e.id+'.jpg'&&assetExists(p)?'/'+p:assetExists(thumbPath(e))?'/'+thumbPath(e):null;
 const episode={'@type':'TVEpisode','@id':SITE+path+'#episodio',name:e.title,description:e.description,url:SITE+path,
 inLanguage:'it',datePublished:e.firstTvCompletedAt||e.publishedAt,duration:iso(e.duration),partOfSeries:{'@id':series['@id']}};
 const graph=[episode,series,crumbs([['JH Originals',BASE],['JH TALK SHOW',TALK],[e.title,path]])];
 if(poster){const vid={'@type':'VideoObject','@id':SITE+path+'#video',name:e.title,description:e.description,thumbnailUrl:[SITE+poster],
 uploadDate:e.publishedAt,duration:iso(e.duration),contentUrl:SITE+'/'+pathMedia(e),inLanguage:'it',isAccessibleForFree:true};graph.push(vid);episode.video={'@id':vid['@id']}}
 const chapters=(Array.isArray(e.chapters)?e.chapters:[]).filter(c=>c&&Number.isSafeInteger(c.t)&&c.t>=0&&c.t<e.duration&&text(c.title));
 const sources=(Array.isArray(e.sources)?e.sources:[]).filter(safeSource);
 const chapterHtml=chapters.length?'<h2>Argomenti della puntata</h2><ol class="oa-chapters">'+chapters.map(c=>'<li><a href="/talk.html#'+e.id+'&amp;t='+c.t+'">'+duration(c.t)+' · '+esc(c.title)+'</a></li>').join('')+'</ol>':'';
 const sourceHtml=sources.length?'<h2>Fonti della redazione</h2><ul class="oa-chapters">'+sources.map(s=>'<li><a href="'+esc(s.url)+'" rel="noopener noreferrer">'+esc(s.title)+'</a></li>').join('')+'</ul>':'';
 pages.set(path,page({path,title:e.title+' | JH TALK SHOW · JHTV',desc:e.description,image:poster||'/media/talk/studio.jpg',type:'video.episode',graph,
 body:'<p class="pg-cr"><a href="'+BASE+'">JH Originals</a> › <a href="'+TALK+'">JH TALK SHOW</a></p><h1>'+esc(e.title)+'</h1>'+
 '<p class="m"><time datetime="'+e.date+'">'+fmtDate(e.date)+'</time> · '+duration(e.duration)+'</p>'+
 '<video controls preload="none" playsinline aria-label="'+esc(e.title)+'"'+(poster?' poster="'+poster+'"':'')+'><source src="/'+pathMedia(e)+'" type="video/mp4">Il tuo browser non supporta questo video.</video>'+
 '<p><a class="b b2" href="/talk.html#'+e.id+'">Apri il player con i capitoli</a></p><p>'+esc(e.description)+'</p>'+
 chapterHtml+sourceHtml+'<p><a href="'+TALK+'">Torna a tutte le puntate</a></p>'}));
 }
 return pages;
}
const outputFile=(out,p)=>join(out,p.replace(/^\//,'')+(p.endsWith('/')?'index.html':''));
// Integrate into existing generator BEFORE sitemap emission. Never infer indexable URLs from dir listing.
export function generateOriginals({root='.',out='.',now=Date.now(),originalLinks=[]}={}) {
 const manifest=JSON.parse(readFileSync(join(root,'media/talk/episodes.json'),'utf8'));
 const fileExists=p=>{try{return statSync(p).isFile()&&statSync(p).size>500}catch{return false}};
 const assetExists=p=>fileExists(join(p.startsWith('originals/')?out:root,p));
 // Generate real, episode-specific title frames only for already public, validated OD media.
 // ffmpeg is optional: if unavailable, keep the page/TVEpisode but omit VideoObject.
 const counts=new Map();for(const e of manifest.episodes||[])if(e?.id)counts.set(e.id,(counts.get(e.id)||0)+1);
 for(const e of manifest.episodes||[]){if(counts.get(e?.id)!==1||!eligibleTalk(e,now,assetExists)||e.firstTvCompletedAt&&(!epoch(manifest.updatedAt)||utc(e.firstTvCompletedAt)>utc(manifest.updatedAt)))continue;
  const thumb=join(out,thumbPath(e));if(fileExists(thumb))continue;
  mkdirSync(join(thumb,'..'),{recursive:true});const tmp=thumb+'.tmp.jpg';
  const ff=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-ss','3','-i',join(root,pathMedia(e)),'-frames:v','1','-vf','scale=640:-2','-q:v','3','-y',tmp],{timeout:20000,stdio:'ignore'});
  if(ff.status===0&&fileExists(tmp))renameSync(tmp,thumb);else if(existsSync(tmp))unlinkSync(tmp);
 }
 const quizManifest=JSON.parse(readFileSync(join(root,'media/quiz/episodes.json'),'utf8'));
 const pages=renderOriginals({manifest,now,assetExists,originalLinks,quizManifest});
 const known=['/originals/','/originals/jh-talk-show/',QUIZ_BASE];
 const qdir=join(out,'originals/la-sfida');
 if(existsSync(qdir))for(const f of readdirSync(qdir))if(/^qz_\d{8}\.html$/.test(f))known.push(QUIZ_BASE+f);
 const dir=join(out,'originals/jh-talk-show');
 if(existsSync(dir))for(const f of readdirSync(dir))if(/^\d{4}-\d\d-\d\d-quotidiano\.html$/.test(f))known.push(TALK+f);
 for(const p of new Set([...known,...pages.keys()])) {
 const f=outputFile(out,p);
 if(existsSync(f)&&!readFileSync(f,'utf8').includes(MARK))throw Error('Collisione pagina non generata: '+p);
 }
 for(const [p,html] of pages){const f=outputFile(out,p);mkdirSync(join(f,'..'),{recursive:true});writeFileSync(f,html)}
 for(const p of known)if(!pages.has(p)){const f=outputFile(out,p);if(existsSync(f))unlinkSync(f)}
 return [...pages.keys()];
}
