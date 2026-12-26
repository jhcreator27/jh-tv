/* JH Associazioni: directory e profili, senza modifiche alla Regia o registrazioni esterne. */
const JHA_CATS=["Cultura","Volontariato","Sociale","Territorio","Sport","Ambiente","Educazione"];
const jhaData=()=>{const L=window.JHTV_ASSOCIAZIONI;return Array.isArray(L)?L.filter(x=>x&&/^[a-z0-9-]+$/.test(x.id||"")&&x.name&&JHA_CATS.includes(x.category)):[]};
const jhaSaved=()=>{try{const x=JSON.parse(localStorage.getItem("jh_assoc_follow")||"[]");return Array.isArray(x)?x:[]}catch(e){return[]}};
const jhaSet=L=>{try{localStorage.setItem("jh_assoc_follow",JSON.stringify(L))}catch(e){}};
const jhaUrl=u=>{try{const x=new URL(u);return x.protocol==="https:"?x.href:""}catch(e){return""}};
const jhaLogo=u=>/^img\/[\w./-]+\.(?:png|webp|jpe?g|svg)$/i.test(u||"")&&!u.includes("..")?u:"";
const jhaIcons={Cultura:'<path d="M7 6h22v24H7zM11 12h14M11 17h14M11 22h10" />',Volontariato:'<path d="M18 29 7 19a6 6 0 0 1 11-7 6 6 0 0 1 11 7z"/>',Sociale:'<circle cx="18" cy="12" r="5"/><path d="M8 28v-4a10 10 0 0 1 20 0v4z"/>',Territorio:'<path d="m3 28 11-16 7 10 5-7 7 13z"/><circle cx="25" cy="8" r="3"/>',Sport:'<circle cx="18" cy="18" r="12"/><path d="m18 6 4 9 10 3-10 3-4 9-4-9-10-3 10-3z"/>',Ambiente:'<path d="M29 7C7 7 5 26 18 29 28 26 29 15 29 7zM8 30 25 12"/>',Educazione:'<path d="m3 12 15-6 15 6-15 6zM9 15v11l9 4 9-4V15"/>'};
const jhaIcon=cat=>`<svg viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${jhaIcons[cat]||jhaIcons.Sociale}</svg>`;
const jhaMark=a=>jhaLogo(a.logo)?`<img src="${esc(a.logo)}" alt="">`:jhaIcon(a.category);
let jhaFilter="Tutte",jhaQuery="";
function jhaCards(){
 const box=document.getElementById("jha-grid");if(!box)return;
 const q=jhaQuery.toLocaleLowerCase("it"),saved=jhaSaved(),A=jhaData().filter(a=>(jhaFilter==="Tutte"||(jhaFilter==="Seguite"?saved.includes(a.id):a.category===jhaFilter))&&(!q||[a.name,a.summary,a.city,a.category].join(" ").toLocaleLowerCase("it").includes(q)));
 box.innerHTML=A.length?A.map(a=>`<article class="jha-card"><a href="#associazioni/${esc(a.id)}"><span class="jha-art"><span class="jha-mark">${jhaMark(a)}</span><span class="jha-chip">${esc(a.category)}</span></span><div class="jha-cardtext"><small>${esc(a.city||"")}${window.JHTV_ASSOCIAZIONI_DEMO?" · ESEMPIO":""}</small><h3>${esc(a.name)}</h3><p>${esc(a.summary||"")}</p><span class="jha-open">Scopri l'associazione <b>↗</b></span></div></a></article>`).join(""):`<div class="jha-empty"><h3>${jhaData().length?"Nessun risultato":"Le prime associazioni arriveranno qui"}</h3><p>${jhaData().length?"Cambia il filtro o prova un'altra ricerca.":"Uno spazio dedicato a chi opera per le persone, la cultura e il territorio."}</p></div>`;
 const result=document.getElementById("jha-count");if(result)result.textContent=A.length===1?"1 associazione":A.length+" associazioni";
}
function renderAssociations(h){
 const box=document.getElementById("jha-view");if(!box)return;
 const id=h.startsWith("associazioni/")?h.slice("associazioni/".length):"",a=jhaData().find(x=>x.id===id);
 const demo=window.JHTV_ASSOCIAZIONI_DEMO===true?'<div class="jha-demo">ANTEPRIMA · Associazioni immaginarie a scopo dimostrativo</div>':"";
 if(a){
  const on=jhaSaved().includes(a.id),site=jhaUrl(a.website),p=Array.isArray(a.projects)?a.projects:[],catalog=Array.isArray(a.videos)?a.videos.filter(v=>/^[\w-]{11}$/.test(v.id||"")&&(LIB||[]).some(it=>it.vid===v.id&&it.on&&/^(produzione propria|autorizzazione scritta|creative commons)$/i.test(it.dir))):[];
  box.innerHTML=demo+`<nav class="apxnav" aria-label="Associazioni"><a href="#associazioni">‹ JH Associazioni</a><a href="#home">JH TV ›</a></nav>
  <div class="jha-profile"><div class="jha-profileart"><span class="jha-mark">${jhaMark(a)}</span><span class="jha-chip">${esc(a.category)}</span></div><div><span class="jha-k">JH ASSOCIAZIONI · ${esc(a.city||"")}</span><h2 id="jhah">${esc(a.name)}</h2><p class="apxlead">${esc(a.summary||"")}</p><div class="apxcta"><button class="apxplay" type="button" data-jha-follow="${esc(a.id)}" aria-pressed="${on}">${on?"✓ Segui già":"Segui"}</button><button class="apxghost" type="button" data-jha-share="${esc(a.id)}">Condividi</button>${site?`<a class="apxghost" href="${esc(site)}" target="_blank" rel="noopener noreferrer">Sito ufficiale ↗</a>`:""}</div></div></div>
  <section class="jha-about"><h3 class="apxh3">Chi siamo</h3><p>${esc(a.about||a.summary||"")}</p></section>
  ${p.length?`<section><h3 class="apxh3">Progetti e iniziative</h3><div class="jha-projects">${p.map(x=>`<article><span>${jhaIcon(a.category)}</span><h4>${esc(x.title||"")}</h4><p>${esc(x.desc||"")}</p></article>`).join("")}</div></section>`:""}
  ${catalog.length?`<section><h3 class="apxh3">Video dell'associazione</h3><div class="apxgrid">${catalog.map(v=>`<button class="apxc" type="button" data-jha-video="${esc(v.id)}"><span class="th"><img loading="lazy" src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt=""></span><b>${esc(v.title||"Video")}</b></button>`).join("")}</div></section>`:""}
  <div class="apxpro"><div><h3>Scopri anche le altre realtà</h3><p>Torna alla vetrina delle associazioni.</p></div><a href="#associazioni">Tutte le associazioni</a></div>`;
 }else{
  box.innerHTML=demo+`<nav class="apxnav" aria-label="Sezione"><a href="#home">‹ JH TV</a><a href="#originals">JH Originals ›</a></nav>
  <header class="jha-hero"><div><span class="jha-k">JH TV · PERSONE E TERRITORIO</span><h2 id="jhah">JH <span>Associazioni</span></h2><p class="apxlead">Uno spazio per le realtà che fanno la differenza. Scopri chi sono, le loro iniziative e come partecipare.</p><div class="apxcta"><a class="apxplay" href="#contatti">Proponi la tua associazione</a></div></div><div class="jha-heromark" aria-hidden="true"><div class="jha-orbit"><span>${jhaIcon("Cultura")}</span><span>${jhaIcon("Sociale")}</span><span>${jhaIcon("Volontariato")}</span></div><img src="logo-bug.png" alt=""></div></header>
  <div class="jha-head"><div><h3 class="apxh3">Scopri le associazioni</h3><small id="jha-count"></small></div><label class="jha-search"><svg aria-hidden="true"><use href="#i-search"/></svg><input id="jha-search" type="search" placeholder="Cerca per nome o città" aria-label="Cerca associazioni" value="${esc(jhaQuery)}"></label></div>
  <div class="jha-filters" role="group" aria-label="Filtra associazioni">${["Tutte","Seguite",...JHA_CATS].map(c=>`<button type="button" data-jha-cat="${c}" aria-pressed="${c===jhaFilter}">${c}</button>`).join("")}</div>
  ${id?'<p role="status">Associazione non disponibile.</p>':""}<div id="jha-grid" class="jha-grid" aria-live="polite"></div>
  <div class="apxpro"><div><h3>Sei un'associazione?</h3><p>Presenta i tuoi progetti e racconta il tuo impegno alla community di JH TV.</p></div><a href="#contatti">Contattaci</a></div>`;
  jhaCards();
 }
}
(()=>{const sec=document.getElementById("associazioni");if(!sec)return;
 sec.addEventListener("input",e=>{if(e.target.id==="jha-search"){jhaQuery=e.target.value;jhaCards()}});
 sec.addEventListener("click",e=>{
  const cat=e.target.closest("[data-jha-cat]");if(cat){jhaFilter=cat.dataset.jhaCat;sec.querySelectorAll("[data-jha-cat]").forEach(b=>b.setAttribute("aria-pressed",b===cat));jhaCards();return}
  const fol=e.target.closest("[data-jha-follow]");if(fol){const id=fol.dataset.jhaFollow,L=jhaSaved(),on=!L.includes(id);jhaSet(on?L.concat(id):L.filter(x=>x!==id));fol.setAttribute("aria-pressed",on);fol.textContent=on?"✓ Segui già":"Segui";return}
  const sh=e.target.closest("[data-jha-share]");if(sh){const u="https://jhtv.eu/#associazioni/"+sh.dataset.jhaShare;if(window.JHTV_ASSOCIAZIONI_DEMO){toast("Anteprima: link non pubblico");return}if(navigator.share)navigator.share({url:u}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>toast("Link copiato")).catch(()=>{});return}
  const v=e.target.closest("[data-jha-video]");if(v)odOpen(v.dataset.jhaVideo)
 });
})();
