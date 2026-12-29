// Test del motore del palinsesto con date fisse. Esegui: node tests/palinsesto.test.js
process.env.TZ = "Europe/Rome"; // le date del palinsesto sono in ora italiana
// Le funzioni vengono lette direttamente da js/jhtv-main.js: se cambi il motore, i test lo verificano.
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const vm = require("vm");

const src = fs.readFileSync(path.join(__dirname, "..", "js", "jhtv-main.js"), "utf8");
function grab(startMarker, endMarker) {
  const a = src.indexOf(startMarker);
  if (a < 0) throw new Error("Marcatore non trovato: " + startMarker);
  const b = src.indexOf(endMarker, a);
  if (b < 0) throw new Error("Fine non trovata: " + endMarker);
  return src.slice(a, b);
}
// Blocchi puri del motore: calendario, ordine dei generi, hash deterministico.
const code = [
  grab("const DYN_START=", "const pubDn"),
  grab("function h32(", "let JH3=null"),
].join("\n");
const ctx = { Date, Math, console };
vm.createContext(ctx);
vm.runInContext(code + "\n;this.genOrder=genOrder;this.h32=h32;this.dnum=dnum;this.GEN5=GEN5;this.DYN_START=DYN_START;", ctx);
const { genOrder, h32, dnum, GEN5, DYN_START } = ctx;

let fail = 0;
function t(name, fn) {
  try { fn(); console.log("OK   " + name); }
  catch (e) { fail++; console.log("FAIL " + name + "\n     " + e.message); }
}
const day = (y, m, d) => new Date(y, m - 1, d, 12);

t("h32 è deterministico e a 32 bit", () => {
  assert.strictEqual(h32("abc"), h32("abc"));
  assert.ok(h32("abc") >= 0 && h32("abc") < 2 ** 32);
  assert.notStrictEqual(h32("abc"), h32("abd"));
});

t("dnum: stesso giorno = stesso numero, giorni consecutivi = +1", () => {
  assert.strictEqual(dnum(day(2026, 12, 16)), dnum(new Date(2026, 11, 16, 23, 59)));
  assert.strictEqual(dnum(day(2026, 12, 17)) - dnum(day(2026, 12, 16)), 1);
});

t("genOrder: ogni giorno è una permutazione dei 5 generi", () => {
  for (let d = 0; d < 60; d++) {
    const o = genOrder(dnum(day(2026, 12, 16)) + d);
    assert.strictEqual(o.length, 5);
    assert.deepStrictEqual([...o].sort(), [...GEN5].sort());
  }
});

t("genOrder: «ragazzi e giovani» non va mai nella 4ª fascia (prima serata)", () => {
  for (let d = 0; d < 60; d++) {
    const o = genOrder(dnum(day(2026, 12, 16)) + d);
    assert.notStrictEqual(o[3], "ragazzi e giovani", "giorno +" + d);
  }
});

t("genOrder: l'ordine cambia rispetto al giorno prima (nelle prime 4 fasce)", () => {
  let same = 0;
  for (let d = 1; d < 60; d++) {
    const a = genOrder(dnum(day(2026, 12, 16)) + d).slice(0, 4).join("|");
    const b = genOrder(dnum(day(2026, 12, 16)) + d - 1).slice(0, 4).join("|");
    if (a === b) same++;
  }
  assert.ok(same <= 2, "troppi giorni uguali al precedente: " + same);
});

t("genOrder: stesso giorno, stesso risultato (deterministico)", () => {
  const n = dnum(day(2026, 12, 20));
  assert.deepStrictEqual(genOrder(n), genOrder(n));
});

t("genOrder: valori fissi per 14 giorni (regressione)", () => {
  // Se cambi il motore e questi valori cambiano, è una modifica del palinsesto: va decisa di proposito.
  // Primo avvio: lo snapshot viene creato in tests/fixtures/palinsesto-genOrder.json (da committare).
  const file = path.join(__dirname, "fixtures", "palinsesto-genOrder.json");
  const cur = {};
  for (let d = 0; d < 14; d++) {
    const dt = new Date(2026, 11, 16 + d, 12);
    const k = dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
    cur[k] = genOrder(dnum(dt)).join("|");
  }
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, JSON.stringify(cur, null, 2));
    console.log("     (snapshot creato: tests/fixtures/palinsesto-genOrder.json)");
    return;
  }
  const snap = JSON.parse(fs.readFileSync(file, "utf8"));
  for (const k of Object.keys(cur)) assert.strictEqual(cur[k], snap[k], "data " + k);
});

t("DYN_start: il motore dinamico parte il 16/12/2026", () => {
  assert.strictEqual(DYN_START.getFullYear(), 2026);
  assert.strictEqual(DYN_START.getMonth(), 11);
  assert.strictEqual(DYN_START.getDate(), 16);
});

const christmasCtx = vm.createContext({ Date, LIB: [], PAL0: [], CH: "jhtv",
  dnum, pubDn: it => it.pub ? dnum(new Date(it.pub + "T12:00:00")) : -Infinity,
  hhmm: m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"),
  itemsFor: () => [{t: 0, title: "Programma ordinario", vid: "normal", dur: 86400}],
  mergeLive: all => all, withAngelus: all => all, gapFill: all => all,
  withSpots: all => all, withPromos: all => all,
});
vm.runInContext("let ONLYAUTH=false,AUTO=false,AUTO_NEXT=false;"+grab("const JH_CINEMA_START=", "let JH3=null")+grab("function dirOk(", "const dkey=")+grab("const isXmasSpecial=", "const isEasterDay=")
  + grab("const HOURLY_SPOT_SEC", "function planDay") + grab("function specialTail(", "/* Palinsesto continuo:")
  + ";this.build = buildTodayBase;", christmasCtx);
const xmasBuild = (dd, ch = "jhtv", year = 2026) => christmasCtx.build(day(year, 12, dd), ch);
const film = (vid, opts = {}) => ({vid, title: vid, dur: 4 * 3600, tipo: "natale", on: true, dir: "Proprio", ...opts});
t("Natale: due giornate contigue, include i titoli da verificare, repliche etichettate", () => {
  christmasCtx.LIB = [
    film("nataleA"), film("nataleB"), film("nataleA", {title:"Duplicato"}),
    film("daVerificare", {dir:"Da verificare"}), film("bloccato", {dir:"Non autorizzato"}),
    film("normale", {tipo:"normale"}), film("disattivato", {on:false}),
    film("dal26", {pub:"2026-12-25"}),
  ];
  const seen = new Set();
  for(const dd of [25, 26]){
    let end = 0;
    for(const row of xmasBuild(dd)){
      assert.equal(row[5]*60, end);
      end += row[6];
      assert.ok(["nataleA","nataleB","daVerificare",...(dd===26?["dal26"]:[])].includes(row[3]));
      assert.equal(row[1].startsWith("Replica · "), seen.has(row[3]));
      seen.add(row[3]);
    }
    assert.equal(end, 86400);
  }
  assert.equal(xmasBuild(26)[0][3], "dal26");
  assert.ok(seen.has("daVerificare"));
  vm.runInContext("ONLYAUTH=true", christmasCtx);
  assert.ok(xmasBuild(25).every(row => row[3] !== "daVerificare"));
  vm.runInContext("ONLYAUTH=false", christmasCtx);
});
t("Natale: nessuna playlist di ripiego, cartello per le fasce senza titoli", () => {
  christmasCtx.LIB = [film("nataleA", {dur: 13*3600})];
  assert.equal(xmasBuild(25)[1][4], "slate:natale");
  assert.equal(xmasBuild(25)[1][6], 11*3600);
  christmasCtx.LIB = [];
  const [slate] = xmasBuild(25);
  assert.equal(slate[0], "00:00");
  assert.equal(slate[4], "slate:natale");
  assert.equal(slate[6], 86400);
});
t("Natale: solo nei buchi, film per ragazzi interi e senza repliche", () => {
  const family = (vid, opts={}) => film(vid, {tipo:"normale", f:"film", cats:["Famiglia"], dur:2*3600, ...opts});
  christmasCtx.LIB = [film("nataleA", {dur:13*3600}), family("family1", {f:"fede",cats:["Kids","Famiglia"]}), family("family2"),
    family("troppoLungo", {dur:12*3600}), family("sbagliato", {tipo:"adulti"}), family("doppio"),
    family("episodio", {title:"Serie · Episodio 3"}), family("corto", {dur:1200})];
  const d25 = xmasBuild(25), d26 = xmasBuild(26);
  assert.deepEqual(Array.from(d25,r=>r[3]), ["nataleA","family1","family2",""]);
  assert.deepEqual(Array.from(d26,r=>r[3]), ["nataleA","doppio",""]);
  assert.match(d25[1][2], /Film per ragazzi/);
  assert.equal(d25.at(-1)[5]+d25.at(-1)[6]/60, 1440);
  assert.equal(d26.at(-1)[5]+d26.at(-1)[6]/60, 1440);
});
t("Natale: un video breve non riempie la serata ripetendosi, i film arrivano vicino a mezzanotte", () => {
  christmasCtx.LIB = Array.from({length: 30}, (_, i) => film("film" + i, {dur: 3900 + (i * 997) % 3300})).concat(film("canzone", {dur: 188}));
  for (const g of [25, 26]) { const R = Array.from(xmasBuild(g));
    assert.ok(R.filter(r => r[3] === "canzone").length <= 1, "canzone ripetuta il " + g);
    const last = R[R.length - 1]; assert.ok(last[3] || last[6] < 900, "cartello troppo lungo il " + g + ": " + last[6]); }
});
t("Natale: date, anno e canale limitano lo speciale", () => {
  for(const plan of [xmasBuild(23), xmasBuild(28), xmasBuild(24, "azione"), xmasBuild(27, "news"), xmasBuild(25, "azione"), xmasBuild(25, "jhtv", 2027), xmasBuild(24, "jhtv", 2027)]){
    assert.ok(plan.filter(row=>!String(row[4]).startsWith("clip:hourly-")).every(row => row[3] === "normal"));
  }
});

t("Film cristiani: 24 e 27, esclusivi e completi; filtri diritti e canale rispettati", () => {
  const faith = (vid, opts={}) => film(vid,{tipo:"normale",f:"fede",cats:["Film cristiani"],...opts});
  christmasCtx.LIB = [faith("fedeA"),faith("fedeB"),faith("fedeC",{dir:"Da verificare"}),
    faith("fedeA"),faith("off",{on:false}),faith("bloccato",{dir:"Non autorizzato"}),
    faith("documentario",{cats:["Film cristiani","Documentari"]}),
    faith("adulto",{tipo:"adulti"}),film("natale"),film("altro",{tipo:"normale"})];
  for(const date of [24,27]){
    let end=0;
    for(const row of xmasBuild(date)){
      assert.equal(row[5]*60,end);end+=row[6];
      assert.ok(["fedeA","fedeB","fedeC"].includes(row[3]));
      assert.match(row[2],/Speciale Film cristiani/);
    }
    assert.equal(end,86400);
  }
  assert.ok(xmasBuild(25).every(row=>row[3]==="natale"));
  vm.runInContext("ONLYAUTH=true",christmasCtx);
  assert.ok(xmasBuild(24).every(row=>row[3]!=="fedeC"));
  vm.runInContext("ONLYAUTH=false",christmasCtx);
  christmasCtx.LIB=[];
  assert.equal(xmasBuild(24)[0][4],"slate:fede");
  assert.equal(xmasBuild(27)[0][6],86400);
});
t("Capodanno: Famiglia il 31 dicembre e il 1 gennaio, senza repliche se la Libreria basta", () => {
  const family=(vid,opts={})=>film(vid,{tipo:"normale",f:"ragazzi e giovani",cats:["Famiglia"],dur:7200,...opts});
  christmasCtx.LIB=Array.from({length:24},(_,i)=>family("family"+i)).concat(
    family("natale",{tipo:"natale"}),family("bloccato",{dir:"Non autorizzato"}),family("off",{on:false}),
    family("adulto",{tipo:"adulti"}),family("documentario",{cats:["Famiglia","Documentari"]}),
    family("puntata",{title:"Episodio 1"}),family("creator",{src:"creator"}),
    family("futuro",{pub:"2027-01-02"}),family("altro",{cats:["Azione"]}));
  const seen=new Set();
  for(const date of [day(2026,12,31),day(2027,1,1)]){
    let end=0;
    for(const row of christmasCtx.build(date,"jhtv")){
      assert.equal(row[5]*60,end);end+=row[6];
      assert.match(row[3],/^family/);assert.match(row[2],/Speciale Capodanno · Famiglia/);
      assert.ok(!seen.has(row[3]));seen.add(row[3]);
    }
    assert.equal(end,86400);
  }
  assert.equal(seen.size,24);
});
t("Befana: Fantasy e non fantascienza generica; solo JH TV il 6/1/2027",()=>{
  const fantasy=(vid,opts={})=>film(vid,{tipo:"normale",f:"film fantasy",cats:["Fantasy"],dur:4*3600,...opts});
  christmasCtx.LIB=[fantasy("magiaA"),fantasy("magiaB",{dir:"Da verificare"}),fantasy("magiaC"),
    fantasy("space",{cats:["Sci-Fi & Fantasy","Fantascienza"]}),fantasy("horror",{cats:["Fantasy","Horror"]}),
    fantasy("nerd",{f:"nerd"}),fantasy("off",{on:false}),fantasy("bloccato",{dir:"Non autorizzato"})];
  const d=day(2027,1,6),plan=christmasCtx.build(d,"jhtv");
  assert.ok(plan.every(r=>/^magia[ABC]$/.test(r[3])&&r[2].includes("Speciale Befana · Magia")));
  assert.equal(plan.reduce((n,r)=>n+r[6],0),86400);
  vm.runInContext("ONLYAUTH=true",christmasCtx);
  assert.ok(christmasCtx.build(d,"jhtv").every(r=>r[3]!=="magiaB"));
  vm.runInContext("ONLYAUTH=false",christmasCtx);
  for(const date of [day(2026,12,31),day(2027,1,1),d])for(const ch of ["azione","news","avventura","animazione","commedia"])
    assert.ok(christmasCtx.build(date,ch).filter(r=>!String(r[4]).startsWith("clip:hourly-")).every(r=>r[3]==="normal"));
  for(const date of [day(2026,12,30),day(2027,1,2),day(2027,1,5),day(2027,1,7),day(2028,1,6)])
    assert.ok(christmasCtx.build(date,"jhtv").every(r=>r[3]==="normal"));
  christmasCtx.LIB=[];
  assert.equal(christmasCtx.build(d,"jhtv")[0][4],"slate:festivita");
  assert.equal(christmasCtx.build(d,"jhtv")[0][6],86400);
});
// Rotazione spot promozionali: i programmi non si spostano e le pause corte usano il clip breve.
const promoCtx=vm.createContext({Date,Math,LIB:[],localStorage:{getItem:()=>null}});
vm.runInContext(grab("const HOURLY_SPOT_SEC", "function planDay")+grab("const SPOT=", "/* Domenica: Angelus")+ ";this.withPromos=withPromos;this.promoFor=promoFor;this.isPromo=isPromo;",promoCtx);
const program=(t,dur,vid)=>({t,dur,vid,title:vid,list:""});
t("Spot JH TV: quello nuovo di 22 secondi alterna con lo spot da 8",()=>{
 const original=[program(0,3540,"a"),program(60,3540,"b"),program(120,3540,"c"),program(180,3540,"d")];
 const plan=promoCtx.withPromos(original),spots=plan.filter(promoCtx.isPromo);
 assert.deepStrictEqual(Array.from(spots,p=>p.dur),[22,8,22]);
 assert.deepStrictEqual(Array.from(plan.filter(p=>!promoCtx.isPromo(p)),p=>[p.t,p.dur]),original.map(p=>[p.t,p.dur]));
 for(const p of spots){const next=plan[plan.indexOf(p)+1];assert.ok(Math.abs((p.t+p.dur/60)-next.t)<1e-8)}
 assert.equal(promoCtx.promoFor(["",spots[0].title,"","",spots[0].list,spots[0].t,spots[0].dur]).src,"spot_jhtv_accendi_cinema.mp4");
 assert.equal(promoCtx.promoFor(spots[1]).src,"spot_jhtv.mp4");
});
t("Spot JH TV: pausa breve ripiega sul clip di 8 secondi, senza tagliare il film",()=>{
 const original=[program(0,3590,"a"),program(60,3600,"b"),program(120,3600,"c")];
 const plan=promoCtx.withPromos(original),spots=plan.filter(promoCtx.isPromo);
 assert.equal(spots.length,1);assert.equal(spots[0].dur,8);assert.equal(plan[0].dur,3590);assert.equal(plan[2].t,60);
});
t("Spot JH TV: nessuna sovrapposizione con diretta o pausa insufficiente",()=>{
 const a={...program(0,3600,"live"),live:true};
 assert.equal(promoCtx.withPromos([a,program(60,3600,"b")]).length,2);
});
console.log(fail ? "\n" + fail + " test falliti" : "\nTutti i test del palinsesto superati");
process.exit(fail ? 1 : 0);
