/* JH NEWS · grafiche televisive condivise tra il sito (index.html) e la Control Room (studio.html).
   Le grafiche sono pagine HTML a tutto schermo: non vengono mai messe sopra il player YouTube. */
(function(){
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const TYPES={
 notizia:{lab:"NOTIZIA",ic:"◆"},
 mappa:{lab:"LA MAPPA",ic:"⌖"},
 dati:{lab:"I DATI",ic:"▮"},
 citazione:{lab:"LA DICHIARAZIONE",ic:"❝"},
 rettifica:{lab:"RETTIFICA",ic:"!"},
 collegamento:{lab:"IN COLLEGAMENTO",ic:"●"},
 breaking:{lab:"ULTIM'ORA",ic:"●"}
};
function parseStats(t){return String(t||"").split(/\n|;/).map(l=>l.trim()).filter(Boolean).map(l=>{const m=l.match(/^(.*?)[:=|]\s*([-+]?\d[\d.,]*)\s*(.*)$/);if(!m)return null;const v=parseFloat(m[2].replace(/\.(?=\d{3}\b)/g,"").replace(",","."));return isNaN(v)?null:{k:m[1].trim(),v,raw:m[2]+(m[3]?" "+m[3]:"")}}).filter(Boolean).slice(0,8)}
function coords(x){const m=String(x||"").match(/(-?\d{1,2}(?:\.\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:\.\d+)?)/);return m?[+m[1],+m[2]]:null}
function hm(){const d=new Date();return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")}
function body(g){const t=g.type;
 if(t==="mappa"){const place=String(g.extra||"").replace(/\s*[\[(]?-?\d{1,2}\.\d+\s*[,; ]\s*-?\d{1,3}\.\d+[\])]?\s*/,"").trim();return`<div class="gx-map"><div class="gx-mapc" data-map="${esc((coords(g.extra)||[]).join(","))}"></div><div class="gx-mapi"><small>${esc(place||"Luogo")}</small><h2>${esc(g.title)}</h2>${g.text?`<p>${esc(g.text)}</p>`:""}</div><span class="gx-osm">© OpenStreetMap</span></div>`}
 if(t==="dati"){const S=parseStats(g.text);const mx=Math.max(1,...S.map(s=>Math.abs(s.v)));return`<div class="gx-stats"><h2>${esc(g.title)}</h2><ol>${S.map((s,i)=>`<li style="--i:${i};--w:${(Math.abs(s.v)/mx*100).toFixed(1)}%"><span class="k">${esc(s.k)}</span><span class="b"><i></i></span><span class="v">${esc(s.raw)}</span></li>`).join("")}</ol>${g.extra?`<small class="gx-note">${esc(g.extra)}</small>`:""}</div>`}
 if(t==="citazione"){const[a,r]=String(g.extra||"").split(/\s+[—–-]\s+|\|/);return`<div class="gx-quote"><span class="q" aria-hidden="true">“</span><blockquote>${esc(g.text||g.title)}</blockquote><div class="who"><b>${esc(a||"")}</b>${r?`<span>${esc(r)}</span>`:""}</div>${g.text&&g.title?`<small class="ctx">${esc(g.title)}</small>`:""}</div>`}
 if(t==="rettifica"){return`<div class="gx-corr"><span class="tag">RETTIFICA</span><h2>${esc(g.title)}</h2>${g.text?`<p>${esc(g.text)}</p>`:""}${g.extra?`<small>${esc(g.extra)}</small>`:""}</div>`}
 if(t==="collegamento"){return`<div class="gx-live"><div class="wave" aria-hidden="true">${"<i></i>".repeat(18)}</div><small><i></i>IN COLLEGAMENTO DA</small><h2>${esc(g.extra||"")}</h2><div class="who"><b>${esc(g.title)}</b>${g.text?`<span>${esc(g.text)}</span>`:""}</div></div>`}
 if(t==="breaking"){return`<div class="gx-brk"><span class="tag"><i></i>ULTIM'ORA</span><h2>${esc(g.title)}</h2>${g.text?`<p>${esc(g.text)}</p>`:""}</div>`}
 return`<div class="gx-news">${g.extra?`<span class="rub">${esc(g.extra)}</span>`:""}<h2>${esc(g.title)}</h2>${g.text?`<p>${esc(g.text)}</p>`:""}</div>`}
function html(g){const T=TYPES[g.type]||TYPES.notizia;return`<div class="gx gx-${esc(g.type||"notizia")}" role="region" aria-label="JH NEWS, ${esc(T.lab.toLowerCase())}: ${esc(g.title)}"><div class="gx-bg"></div>
 <div class="gx-hd"><img src="logo-bug.png" alt=""><span class="gx-lab">JH NEWS</span><span class="gx-typ"><em>${T.ic}</em>${T.lab}</span><span class="gx-clk">${hm()}</span></div>
 <div class="gx-bd">${body(g)}</div>
 <div class="gx-ft">${g.src?`<span class="gx-src">Fonte: ${esc(g.src)}</span>`:"<span></span>"}${g.ver?`<span class="gx-ver">✓ Verificata dalla redazione</span>`:""}</div><div class="gx-bar"><i></i></div></div>`}
let LL=null;function leaflet(){if(window.L)return Promise.resolve(window.L);if(LL)return LL;LL=new Promise((ok,ko)=>{const c=document.createElement("link");c.rel="stylesheet";c.href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";document.head.appendChild(c);const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";s.onload=()=>ok(window.L);s.onerror=ko;document.head.appendChild(s)});return LL}
function mount(el,g,ms){css();el.innerHTML=html(g);const bar=el.querySelector(".gx-bar i");if(bar&&ms){bar.style.animation=`gxbar ${ms}ms linear both`}
 const m=el.querySelector(".gx-mapc");if(m){const c=(m.dataset.map||"").split(",").map(Number);if(c.length===2&&!isNaN(c[0]))leaflet().then(L=>{const map=L.map(m,{zoomControl:false,attributionControl:false,dragging:false,scrollWheelZoom:false,doubleClickZoom:false,boxZoom:false,keyboard:false,touchZoom:false}).setView(c,7);L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:18}).addTo(map);
   L.circleMarker(c,{radius:11,color:"#fff",weight:3,fillColor:"#d4af37",fillOpacity:1}).addTo(map);setTimeout(()=>{try{map.flyTo(c,12,{duration:3})}catch(e){}},700)}).catch(()=>{m.classList.add("nomap")});else m.classList.add("nomap")}
 const ck=el.querySelector(".gx-clk");if(ck){clearInterval(el._ck);el._ck=setInterval(()=>{if(!el.isConnected){clearInterval(el._ck);return}ck.textContent=hm()},10000)}}
let done=false;function css(){if(done)return;done=true;const s=document.createElement("style");s.textContent=`
.gx{position:absolute;inset:0;overflow:hidden;color:#fff;background:#08080c;font-family:Sora,system-ui,sans-serif;display:grid;grid-template-rows:auto 1fr auto;isolation:isolate;--ac:#d4af37;container-type:size}
.gx-bg{position:absolute;inset:0;z-index:-1;background:radial-gradient(120% 90% at 100% 0%,rgba(212,175,55,.22),transparent 55%),radial-gradient(90% 80% at 0% 100%,rgba(212,175,55,.12),transparent 60%),linear-gradient(160deg,#121018,#07070a)}
.gx-bg::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 1px,transparent 1px 64px);mask-image:linear-gradient(180deg,#000,transparent 80%)}
.gx-hd{display:flex;align-items:center;gap:clamp(8px,1.4cqw,16px);padding:clamp(12px,3cqh,30px) clamp(14px,3.2cqw,40px) 0}
.gx-hd img{height:clamp(22px,5.5cqh,52px)}
.gx-lab{font-weight:900;letter-spacing:.08em;font-size:clamp(11px,2.6cqh,22px)}
.gx-typ{display:inline-flex;align-items:center;gap:.5em;font-weight:800;letter-spacing:.14em;font-size:clamp(9px,2.1cqh,16px);background:var(--ac);color:#1b1300;padding:.45em .9em;border-radius:999px}
.gx-typ em{font-style:normal}
.gx-clk{margin-left:auto;font-weight:800;font-variant-numeric:tabular-nums;font-size:clamp(11px,2.6cqh,22px);opacity:.85}
.gx-bd{position:relative;min-height:0;padding:clamp(10px,3cqh,30px) clamp(14px,3.2cqw,40px);display:grid;align-items:center}
.gx-ft{display:flex;justify-content:space-between;gap:12px;padding:0 clamp(14px,3.2cqw,40px) clamp(10px,2.6cqh,24px);font-size:clamp(9px,2cqh,15px);opacity:.75}
.gx-ver{color:var(--ac);font-weight:700}
.gx-bar{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(255,255,255,.08)}.gx-bar i{display:block;height:100%;width:0;background:var(--ac)}
@keyframes gxbar{from{width:0}to{width:100%}}
.gx h2{margin:0;font-weight:900;line-height:1.08;letter-spacing:-.01em;font-size:clamp(20px,7.4cqh,64px);text-wrap:balance}
.gx p{margin:.6em 0 0;font-size:clamp(12px,3.4cqh,28px);line-height:1.35;opacity:.9;max-width:52ch}
.gx-news .rub,.gx-map small{display:inline-block;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--ac);font-size:clamp(10px,2.4cqh,19px);margin-bottom:.6em}
.gx-news,.gx-stats,.gx-quote,.gx-corr,.gx-live,.gx-brk{animation:gxin .7s cubic-bezier(.2,.8,.2,1) both}
@keyframes gxin{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
.gx-news{border-left:clamp(4px,.8cqw,10px) solid var(--ac);padding-left:clamp(12px,2.4cqw,30px)}
.gx-map{position:absolute;inset:0;display:grid;grid-template-columns:1.35fr 1fr}
.gx-mapc{position:relative;background:#1a1a22;overflow:hidden;border-radius:0 18px 18px 0}
.gx-mapc.nomap{background:radial-gradient(circle at 50% 50%,rgba(212,175,55,.35) 0 8px,transparent 9px),repeating-linear-gradient(0deg,rgba(255,255,255,.05) 0 1px,transparent 1px 40px),repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 1px,transparent 1px 40px),#14141a}
.gx-mapc .leaflet-container,.gx-mapc{height:100%;width:100%}
.gx-mapi{display:flex;flex-direction:column;justify-content:center;padding:0 clamp(14px,3.2cqw,40px);animation:gxin .7s .3s cubic-bezier(.2,.8,.2,1) both}
.gx-osm{position:absolute;left:8px;bottom:8px;font-size:10px;background:rgba(0,0,0,.6);padding:2px 6px;border-radius:4px;opacity:.8}
.gx-mappa .gx-bd{padding:0}
.gx-stats h2{font-size:clamp(18px,6cqh,50px);margin-bottom:.5em}
.gx-stats ol{list-style:none;margin:0;padding:0;display:grid;gap:clamp(5px,1.6cqh,14px)}
.gx-stats li{display:grid;grid-template-columns:minmax(80px,28%) 1fr auto;align-items:center;gap:clamp(8px,1.4cqw,16px);font-size:clamp(11px,3cqh,24px)}
.gx-stats .k{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gx-stats .b{height:clamp(10px,3.4cqh,30px);background:rgba(255,255,255,.07);border-radius:6px;overflow:hidden}
.gx-stats .b i{display:block;height:100%;width:var(--w);background:linear-gradient(90deg,#b8932a,var(--ac));border-radius:6px;transform-origin:left;animation:gxgrow 1s calc(.5s + var(--i)*.15s) cubic-bezier(.2,.8,.2,1) both}
@keyframes gxgrow{from{transform:scaleX(0)}to{transform:none}}
.gx-stats .v{font-weight:900;font-variant-numeric:tabular-nums;color:var(--ac)}
.gx-note{display:block;margin-top:1em;opacity:.6;font-size:clamp(9px,2cqh,15px)}
.gx-quote{position:relative;padding-left:clamp(20px,6cqw,80px)}
.gx-quote .q{position:absolute;left:0;top:-.2em;font:900 clamp(60px,24cqh,200px)/1 Georgia,serif;color:var(--ac);opacity:.9}
.gx-quote blockquote{margin:0;font-weight:700;font-style:italic;font-size:clamp(16px,6cqh,48px);line-height:1.2;text-wrap:balance}
.gx-quote .who{margin-top:1em;display:flex;flex-wrap:wrap;gap:.2em .8em;align-items:baseline;font-size:clamp(11px,3cqh,24px)}.gx-quote .who b{color:var(--ac)}.gx-quote .who span{opacity:.75}
.gx-quote .ctx{display:block;margin-top:.8em;opacity:.55;font-size:clamp(9px,2.1cqh,16px)}
.gx-rettifica{--ac:#7cc7ff}
.gx-corr{border:2px solid var(--ac);border-radius:18px;padding:clamp(14px,3cqw,34px);background:rgba(124,199,255,.06)}
.gx-corr .tag,.gx-brk .tag{display:inline-flex;align-items:center;gap:.5em;font-weight:900;letter-spacing:.14em;font-size:clamp(10px,2.4cqh,19px);background:var(--ac);color:#04121e;padding:.4em .8em;border-radius:6px;margin-bottom:.8em}
.gx-corr small{display:block;margin-top:1em;opacity:.6;font-size:clamp(9px,2cqh,15px)}
.gx-breaking{--ac:#e0261b}.gx-breaking .gx-typ{color:#fff}
.gx-brk .tag{color:#fff}.gx-brk .tag i,.gx-live small i{width:.6em;height:.6em;border-radius:50%;background:currentColor;animation:gxbl 1.2s ease-in-out infinite}
@keyframes gxbl{50%{opacity:.2}}
.gx-collegamento{--ac:#e0261b}.gx-collegamento .gx-typ{color:#fff}
.gx-live small{display:inline-flex;align-items:center;gap:.5em;font-weight:800;letter-spacing:.14em;color:var(--ac);font-size:clamp(10px,2.4cqh,19px)}
.gx-live .who{margin-top:.8em;font-size:clamp(12px,3.2cqh,26px);display:flex;flex-direction:column;gap:.2em}.gx-live .who span{opacity:.75}
.gx-live .wave{display:flex;align-items:center;gap:clamp(3px,.6cqw,8px);height:clamp(30px,12cqh,110px);margin-bottom:1em}
.gx-live .wave i{flex:none;width:clamp(3px,.6cqw,8px);border-radius:4px;background:var(--ac);height:30%;animation:gxwv 1.1s ease-in-out infinite;animation-delay:calc(var(--d,0)*1s)}
.gx-live .wave i:nth-child(3n){--d:.2}.gx-live .wave i:nth-child(3n+1){--d:.45}.gx-live .wave i:nth-child(4n){--d:.7}
@keyframes gxwv{50%{height:100%}}
@media(prefers-reduced-motion:reduce){.gx *{animation:none!important}}
`;document.head.appendChild(s)}
window.JHGFX={html,mount,css,TYPES,parseStats,coords};
})();
