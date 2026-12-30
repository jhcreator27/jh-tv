const assert = require('node:assert/strict');
const fs=require('node:fs');
const {test}=require('node:test');
const html=fs.readFileSync('index.html','utf8'), router=fs.readFileSync('js/main/07-pagine-dirette.js','utf8');
test('brand in static and rendered home title, website schema and canonical',()=>{
 const title=html.match(/<title>([^<]+)<\/title>/)[1];assert.match(title,/^JHTV\b/);assert(router.includes(title));
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'];
 const site=graph.find(x=>x['@type']==='WebSite');assert.equal(site.name,'JHTV');assert(site.alternateName.includes('JH TV'));assert.equal(site.url,'https://jhtv.eu/');
 assert(html.includes('rel="canonical" href="https://jhtv.eu/"'));assert.match(html,/<h1[^>]*>JHTV:/);assert(html.includes('index,follow'));
});
test('public landing pages crawlable from static home; Regia still nonpublic',()=> {
 const section=html.match(/<section class="phcolab phbrandinfo"[\s\S]*?<\/section>/)[0];
 for(const p of ['guarda/','talk.html','news.html','meteo.html','social.html'])assert(section.includes('href="./'+p+'"'));
 assert(!section.includes('regia.html'));const robots=fs.readFileSync('robots.txt','utf8');assert(robots.includes('Disallow: /regia.html'));
});
