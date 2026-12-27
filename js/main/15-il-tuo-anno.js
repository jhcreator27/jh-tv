/* ===== Il tuo anno su JH TV (27/12/2026): dal 15 dicembre al 15 gennaio, in Profilo. I numeri vengono dalla cronologia On Demand di questa persona e non escono dal dispositivo. ===== */
function annoFin(){const d=new Date(),g=d.getDate(),y=d.getFullYear();return d.getMonth()===11&&g>=15?y:d.getMonth()===0&&g<=15?y-1:0}
function annoDati(y){const p=odProg(),g={},q=[0,0,0,0];let sec=0,n=0,done=0,lungo=null;
 for(const v in p){const x=p[v];if(!x||!(x.t>30)||new Date(x.at||0).getFullYear()!==y)continue;const it=odFind(v),s=Math.min(x.t,x.d||x.t),h=new Date(x.at).getHours();n++;sec+=s;q[h<5?3:h<12?0:h<18?1:2]++;
  if(pfDone(x)){done++;if(it&&(!lungo||it.dur>lungo.dur))lungo=it}const c=it&&(it.cats||[])[0];if(c)g[c]=(g[c]||0)+s}
 const gen=Object.entries(g).sort((a,b)=>b[1]-a[1]).slice(0,3),k=q.indexOf(Math.max(...q));
 return{y,n,sec,done,lungo,gen,quando:["di mattina","di pomeriggio","di sera","di notte"][k],tipo:["Chi comincia presto","Sul divano dal pomeriggio","Presenza fissa in prima serata","Ultima luce accesa del palazzo"][k]}}
const annoOre=s=>s<3600?Math.max(1,Math.round(s/60))+" min":Math.floor(s/3600)+" h"+(Math.round(s%3600/60)?" "+Math.round(s%3600/60)+" min":"");
const annoTesto=A=>"Il mio "+A.y+" su JH TV: "+annoOre(A.sec)+" guardate"+(A.gen[0]?", soprattutto "+A.gen[0][0]:"")+". "+A.tipo+".";
function annoHtml(){const A=annoDati(annoFin()),m=3-A.n;
 if(m>0)return`<div class="pfempty2"><img class="buddy pfbud" src="img/buddy/curioso.webp" width="200" height="240" alt=""><b>Il tuo ${A.y} è quasi pronto</b><p>Guarda ${A.n?"ancora ":""}${m===1?"un video":m+" video"} On Demand: qui trovi quante ore hai visto, il tuo genere e un'immagine da condividere.</p><div><a class="pfb pri" href="#ondemand">Scegli cosa guardare</a></div></div>`;
 return`<section class="anno"><div class="annot"><h3>${esc(A.tipo)}</h3><p>Nel ${A.y} hai guardato <b>${annoOre(A.sec)}</b> di JH TV On Demand${A.done?" e sei arrivato alla fine di <b>"+(A.done===1?"un video":A.done+" video")+"</b>":""}.</p>
 <p>Di solito ${A.quando}${A.gen[0]?`, e il tuo genere è <b>${esc(A.gen[0][0])}</b>`:""}.</p>${A.lungo?`<p>Il più lungo finito: <button type="button" class="pflink" data-pa="play" data-v="${esc(A.lungo.vid)}">${esc(phT(A.lungo.title))}</button></p>`:""}
 <div class="pfbt"><button type="button" class="pfb pri" data-pf="annosh"><svg aria-hidden="true"><use href="#i-share"/></svg>Condividi l'immagine</button><a class="pfb" href="./social.html?testo=${encodeURIComponent(annoTesto(A)+"\n\n#ilmio"+A.y)}">Dillo su JH Social</a></div>
 <small>Conta i video della tua cronologia, compresi quelli segnati come già visti. La diretta non è inclusa.</small></div>
 <canvas id="annoC" width="1080" height="1350" role="img" aria-label="${esc(annoTesto(A))}"></canvas></section>`}
async function annoDisegna(){const c=document.getElementById("annoC");if(!c)return;const A=annoDati(annoFin()),x=c.getContext("2d"),lg=new Image();lg.src="logo-bug.png";
 await Promise.all([lg.decode().catch(()=>{}),document.fonts.load("800 90px Sora").catch(()=>{}),document.fonts.load("600 40px Inter").catch(()=>{})]);
 const f=(p,s,t,X,Y,col,max)=>{x.fillStyle=col;do{x.font=p+" "+s+"px "+(p>700?"Sora, Inter":"Inter")+", sans-serif";s-=2}while(x.measureText(t).width>(max||920)&&s>24);x.fillText(t,X,Y)};
 x.fillStyle="#ff6600";x.fillRect(0,0,1080,1350);x.fillStyle="#0b0b0b";x.fillRect(0,0,1080,250);if(lg.naturalWidth)x.drawImage(lg,70,60,130,130);
 f(800,54,"Il mio "+A.y+" su JH TV",236,146,"#fff",780);f(800,210,annoOre(A.sec),66,500,"#0b0b0b",948);f(600,46,(A.done?A.done+(A.done===1?" video finito":" video finiti")+", ":"")+"quasi sempre "+A.quando,72,580,"#0b0b0b");
 const tot=A.gen.reduce((n,g)=>n+g[1],0);A.gen.forEach(([g,s],i)=>{const Y=690+i*118;x.fillStyle="rgba(11,11,11,.16)";x.fillRect(72,Y,936,92);x.fillStyle="#0b0b0b";const w=Math.max(14,936*s/tot);x.fillRect(72,Y,w,92);x.font="600 42px Inter, sans-serif";const t=x.measureText(g).width+60<w;f(600,42,g,t?100:72+w+24,Y+61,t?"#fff":"#0b0b0b",860)});
 f(800,68,A.tipo,72,1180,"#0b0b0b",936);f(600,40,"Guarda gratis su jhtv.eu",72,1262,"#0b0b0b")}
function annoShare(){const c=document.getElementById("annoC"),A=annoDati(annoFin());c.toBlob(async b=>{const F=new File([b],"il-mio-"+A.y+"-su-jhtv.png",{type:"image/png"}),o={files:[F],text:annoTesto(A)+" https://jhtv.eu"};
 if(navigator.canShare&&navigator.canShare(o)){try{await navigator.share(o)}catch(e){}return}
 const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=F.name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);toast("Immagine salvata: ora puoi pubblicarla dove vuoi")},"image/png")}
