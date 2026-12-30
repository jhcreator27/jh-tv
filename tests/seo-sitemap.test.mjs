import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const site='https://jhtv.eu';
const entries=s=>[...s.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
const urls=entries(readFileSync('sitemap.xml','utf8'));
assert(urls.length>0&&urls.length===new Set(urls).size,'sitemap duplicated');
for(const u of urls){
 assert(u.startsWith(site+'/')&&!u.includes('#'));
 const rel=u.slice(site.length+1),path=rel.endsWith('/')||!rel?rel+'index.html':rel;
 assert(existsSync(path),`Missing public sitemap page ${path}`);
 const html=readFileSync(path,'utf8'),head=html.match(/<head[\s\S]*?<\/head>/i)?.[0]||'';
 assert(!/<meta\s+name="robots"\s+content="[^"]*\bnoindex\b/i.test(head),`Noindex page in sitemap: ${path}`);
 assert(head.includes(`<link rel="canonical" href="${u}">`),`Canonical differs: ${path}`);
 for(const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))JSON.parse(m[1]);
}
const news=entries(readFileSync('notizie/sitemap.xml','utf8'));assert(news.every(x=>urls.includes(x)));
const manifest=JSON.parse(readFileSync('media/talk/episodes.json','utf8'));
for(const e of manifest.episodes){
 if(Object.hasOwn(e,'firstTvCompletedAt')&&e.firstTvCompletedAt===null)assert(!urls.includes(site+'/originals/jh-talk-show/'+e.id+'.html'));
}
assert(!urls.some(x=>/\/(?:regia|admin|studio)\.html$/.test(x)));
console.log('PASS sitemap general e News: URL reali, canonical, metadati JSON-LD, noindex/embargo esclusi');
