const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const boot = html.match(/<script id="boot-smart-tv">([\s\S]*?)<\/script>/)[1];
const pageBoot = html.match(/<script>\/\* Pagina corrente decisa subito([\s\S]*?)<\/script>/)[0].slice(8,-9);
const samsung = 'Mozilla/5.0 (SMART-TV; Linux; Tizen 7.0) AppleWebKit/537.36 SamsungBrowser/5.0 TV Safari/537.36';
const android = 'Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 SamsungBrowser/23.0 Chrome/115 Mobile Safari/537.36';
const desktop = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36';
function simulate(ua, input='https://jhtv.eu/', preference=null, blockedStorage=false) {
  const url = new URL(input);
  const classes = new Set(), attrs = new Map(), props = new Map();
  const element = {classList:{add:k=>classes.add(k)},setAttribute:(k,v)=>attrs.set(k,v),style:{setProperty:(k,v)=>props.set(k,v)}};
  let replaced=0;
  const context = {location:{pathname:url.pathname,search:url.search,hash:url.hash},navigator:{userAgent:ua},innerWidth:1920,
    document:{documentElement:element,body:{dataset:{}}},HTMLElement:function(){},Element:function(){},
    history:{replaceState(a,b,href){const u=new URL(href,url);context.location.hash=u.hash;context.location.search=u.search;replaced++;}},
    localStorage:{getItem(){if(blockedStorage)throw Error('disabled');return preference;}}};
  vm.createContext(context);
  vm.runInContext(boot,context);vm.runInContext(pageBoot,context);
  return {tv:classes.has('tvmode'),mode:attrs.get('data-jh-tv'),start:attrs.get('data-jh-tv-start'),page:context.document.body.dataset.page,hash:context.location.hash,query:context.location.search,replaced};
}
test('Samsung/LG/Android TV/Fire TV: root opens TV Diretta before render',()=>{
  for(const ua of [samsung,'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36','Mozilla/5.0 (Linux; Android TV 12) AppleWebKit/537.36','Mozilla/5.0 (Linux; Android 9; AFTMM) AppleWebKit/537.36','Mozilla/5.0 (Linux; VIDAA) SmartTV']){
    const r=simulate(ua);assert.equal(r.tv,true);assert.equal(r.mode,'auto');assert.equal(r.page,'top');assert.equal(r.hash,'#top');assert.equal(r.replaced,1);
  }
});
test('desktop, phone, tablet and Android app remain web Home',()=>{
  for(const ua of [desktop,android,'Mozilla/5.0 (iPad; CPU OS 17_0) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1','Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Chrome/130 JHTVApp/1.5','Mozilla/5.0 (Linux; Tizen 2.4; Mobile) Safari']){
    const r=simulate(ua);assert.equal(r.tv,false);assert.equal(r.page,'home');assert.equal(r.replaced,0);
  }
});
test('manual override, explicit pages and opt out',()=>{
  assert.equal(simulate(desktop,'https://jhtv.eu/?tv=1').page,'top');
  const manual=simulate(desktop,'https://jhtv.eu/?tv=1#home');assert.equal(manual.mode,'manual');assert.equal(manual.page,'home');assert.equal(manual.replaced,0);
  const off=simulate(samsung,'https://jhtv.eu/?tv=0');assert.equal(off.tv,false);assert.equal(off.page,'home');
  for(const [hash,page] of [['#home','home'],['#ondemand','ondemand'],['#jhtv','jhtv'],['#originals','originals'],['#guarda/abcdefghijkl','ondemand']]){
    const r=simulate(samsung,'https://jhtv.eu/'+hash);assert.equal(r.tv,true);assert.equal(r.page,page);assert.equal(r.hash,hash);assert.equal(r.replaced,0);
  }
});
test('channel and campaign query preserved; shared and embedded/admin URLs unchanged',()=>{
  const r=simulate(samsung,'https://jhtv.eu/?ch=news&utm_source=tv');assert.equal(r.page,'top');assert.equal(r.query,'?ch=news&utm_source=tv');
  for(const q of ['?embed=1','?regia=1']){const r=simulate(samsung,'https://jhtv.eu/'+q);assert.equal(r.tv,false);assert.equal(r.replaced,0);}
  for(const q of ['?lista=a','?scegli=a','?insieme=a','?apri=browser'])assert.equal(simulate(samsung,'https://jhtv.eu/'+q).replaced,0);
});
test('stored preference and unavailable storage are respected',()=>{
  const r=simulate(samsung,'https://jhtv.eu/','0');assert.equal(r.tv,true);assert.equal(r.page,'home');assert.equal(r.replaced,0);
  assert.equal(simulate(samsung,'https://jhtv.eu/',null,true).page,'top');
});
