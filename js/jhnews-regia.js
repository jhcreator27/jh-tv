/* Fonte pubblica già usata dal canale JH NEWS. Nessuna scrittura o credenziale. */
const CSV_URL = "https://docs.google.com/spreadsheets/d/1k0RfKEsp_eAr22Et5erWKmaRquF-YmmuaOEw4fY2IEc/gviz/tq?tqx=out:csv&sheet=Notizie&headers=1";
export function parseCSV(text) {
  const rows=[]; let row=[], cell="", quote=false;
  for(let i=0;i<text.length;i++) {
    const c=text[i];
    if(c==='"') { if(quote && text[i+1]==='"') {cell+='"'; i++;} else quote=!quote; }
    else if(!quote && c===',') {row.push(cell);cell="";}
    else if(!quote && (c==='\n' || c==='\r')) {if(c==='\r' && text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell="";}
    else cell+=c;
  }
  if(cell||row.length) {row.push(cell);rows.push(row);}
  return rows;
}
const mesi=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
const trim=s=>String(s||"").trim();
const norm=s=>trim(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
export const titleKey=norm;
/* L'indirizzo nasce dal titolo: spostare le righe del foglio non cambia più i link. */
const slug=t=>norm(t).replace(/ /g,"-").slice(0,90).replace(/-$/,"");
function rome(y,m,d,h=0,n=0) {
  const base=Date.UTC(y,m-1,d,h,n), parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(base));
  const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
  return base-(Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute)-base);
}
function when(s,h=0,n=0) {
  const a=trim(s).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2})[:.](\d{2}))?/);
  if(a)return rome(+a[3],+a[2],+a[1],a[4]===undefined?h:+a[4],a[5]===undefined?n:+a[5]);
  const b=trim(s).toLowerCase().match(/^(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
  if(b&&mesi.includes(b[2]))return rome(+b[3],mesi.indexOf(b[2])+1,+b[1],h,n);
  return 0;
}
function category(r,t) {
  const k=norm(r), title=norm(t);
  if(k==="sport" || k.includes("palermo calcio"))return "sport";
  if(k.includes("tusa"))return "sicilia";
  if(/marvel|harry potter|serie tv|televisione|musica|teatro/.test(k))return "spettacolo";
  if(k==="cinema")return "cinema";
  if(k.includes("fumett"))return "cultura";
  if(["palermo","sicilia","italia","europa","mondo","politica","economia","cronaca","cultura","tecnologia","spettacolo","attualita","cinema","scienza","salute","ambiente"].includes(k))return k;
  if(title.includes("palermo") || k==="mobilita")return "palermo";
  return /sicilia|catania|messina|trapani|agrigento|siracusa|ragusa|enna|caltanissetta/.test(k+" "+title)?"sicilia":"italia"; // rubrica sconosciuta
}
const sectionKeys=["palermo","sicilia","italia","europa","mondo","politica","economia","cronaca","sport","cultura","tecnologia","spettacolo","attualita","cinema","scienza","salute","ambiente"];
function tagsFor(r,t) {
 const parts=trim(r).split(/[·|/;,]/).map(norm).filter(Boolean);
 const tags=parts.filter(k=>sectionKeys.includes(k));if(tags.length)return [...new Set(tags)];
 return [category(r,t)];
}
const timestamp=n=>({toMillis:()=>n});
/* Solo contenuti attivi e verificati; nessun URL immagine esterno o immagine inventata.
   Il campo P è facoltativo e contiene il percorso della grafica pubblicata su JHTV. */
function cover(s) {
  const v=trim(s);
  return /^https:\/\/jhtv\.eu\/img\/news\/[a-z0-9_-]+\.(?:webp|jpg|png)$/i.test(v)?v:"";
}
/* Una notizia oltre la data «Scade» resta, segnata «scaduta»: esce dalla prima pagina e si ritrova in archivio.
   Per toglierla del tutto: «Attiva» = NO. */
export function fromCSV(csv, now=Date.now()) {
  const rows=parseCSV(csv);
  if(!rows.length || !/attiva/i.test(rows[0][0]||"") || trim(rows[0][3]).toLowerCase()!=="titolo")throw new Error("Intestazione Notizie non valida");
  return rows.slice(1).flatMap((r,i)=>{
    const titolo=trim(r[3]), scade=when(r[7],23,59), originalDay=when(r[1]), at=when(r[12])||originalDay;
    // La data editoriale B non è la verifica M: una rettifica non diventa una nuova pubblicazione.
    const pubDay=originalDay&&new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit"}).format(originalDay);
    const verificationDay=at&&new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit"}).format(at);
    const originalPubAt=originalDay && pubDay!==verificationDay ? originalDay : at;
    const publicationDateOnly=originalDay && (pubDay!==verificationDay || !when(r[12]));
    if(!/^s[iì]$/i.test(trim(r[0])) || !/^verificata$/i.test(trim(r[10])) || !titolo || !at)return [];
    const img=cover(r[15]), rub=trim(r[2]);
    return [{ id:slug(titolo)||"regia-"+(i+2), vecchioId:"regia-"+(i+2), titolo, sommario:trim(r[4]), testo:trim(r[5]), cat:tagsFor(rub,titolo).find(k=>!["palermo","sicilia","italia","europa","mondo"].includes(k))||tagsFor(rub,titolo)[0], tags:tagsFor(rub,titolo), occhiello:rub, autore:trim(r[6])||"Redazione JH NEWS", img, imgCap:img?"Grafica illustrativa JH NEWS":"", vid:"", fonti:trim(r[8])+(trim(r[9])?" | "+trim(r[9]):""), stato:"pubblicato", evidenza:false, ultimora:/edizione straordinaria|ultim.ora/i.test(rub), sponsor:"", pubAt:timestamp(at), updated:timestamp(at), originalPubAt:timestamp(originalPubAt), publicationDateOnly:publicationDateOnly?pubDay:"", regia:true, scaduta:!!scade && now>scade }];
  });
}
export async function fetchRegia() {
  const r=await fetch(CSV_URL+"&t="+Date.now(),{cache:"no-store",signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw new Error("Notizie non disponibili");
  return fromCSV(await r.text());
}
export function mergeNews(manuali, automatici) {
  const m=new Map(manuali.map(a=>[titleKey(a.titolo),a]));
  // Una copia della stessa notizia non appare due volte: conservare contenuti della redazione.
  // con lo stesso titolo vale quella in corso, poi la più recente
  const A=[...automatici].sort((x,y)=>!!x.scaduta-!!y.scaduta||y.pubAt.toMillis()-x.pubAt.toMillis());
  for(const a of A){const b=m.get(titleKey(a.titolo));if(!b)m.set(titleKey(a.titolo),a);else if(!b.img&&a.img)m.set(titleKey(a.titolo),{...b,img:a.img,imgCap:a.imgCap,regiaCover:true});}
  return [...m.values()];
}
