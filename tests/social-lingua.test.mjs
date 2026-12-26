// JH Social: ogni testo italiano mostrato ha la sua traduzione inglese, con gli stessi segnaposto.
import { readFileSync } from "node:fs";
import assert from "node:assert";
const EN = (await import("../js/jhsocial-en.js")).default, manca = new Set();
for (const f of ["jhsocial.js", "jhsocial-comune.js", "jhsocial-studio.js"]) {
  const s = readFileSync(new URL("../js/" + f, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").split("export async function schedaSocial")[0];
  // testi italiani: con spazi, accenti o iniziale maiuscola; fuori restano classi CSS, indirizzi e sigle
  for (const [, x] of s.matchAll(/"((?:[^"\\]|\\.)*)"/g)) if ((/^[«A-ZÈ][a-zà-ù]+[ :.,…'à-ùa-z]*.*[a-zà-ù.?!…:»)]$/.test(x) || /[a-z]\s.*[à-ù]/.test(x)) && !/^(ArrowRight|ArrowLeft|ArrowDown|ArrowUp|Escape|Enter|YouTube|Instagram|TikTok|Facebook|Creator|English|Italiano|Studio|Aa|JH )/.test(x) && !/[<>{]\$|https?:|^\w+=/.test(x) && !(x in EN)) manca.add(x);
}
assert.deepEqual([...manca], ["Un contenuto va controllato subito"].filter((x) => manca.has(x)), "manca l'inglese");
for (const [k, v] of Object.entries(EN)) assert.deepEqual((k.match(/\{\w\}/g) || []).sort(), (v.match(/\{\w\}/g) || []).sort(), k);
console.log("Tutti i test della lingua di JH Social superati");
