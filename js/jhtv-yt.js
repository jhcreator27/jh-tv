/* JH TV · lettura di un video dal link, per JH STUDIO, Regia e «Proponi il tuo programma». Risposta: { d: secondi, title, pulito, author } oppure { err }. */
/* Legge titolo, durata e permesso di incorporamento dal player ufficiale di YouTube, visibile nell'anteprima. */
let ytP = null;
function ytReady() { return ytP ||= new Promise((ok, no) => { if (window.YT?.Player) return ok(); window.onYouTubeIframeAPIReady = () => ok(); const x = document.createElement("script"); x.src = "https://www.youtube.com/iframe_api"; x.onerror = () => { ytP = null; no(new Error("player")); }; document.head.append(x); }); }
export async function readVideo(box, id) {
  try { await ytReady(); } catch (e) { return { err: -1 }; }
  return new Promise((res) => {
    const d = document.createElement("div"), w = document.createElement("div"); w.className = "pl"; w.append(d); box.append(w); let p, t = 0, err = 0, iv;
    const end = (r) => { clearInterval(iv); try { p.pauseVideo(); } catch (e) {} if (r.err === -1) w.remove(); res(r); };
    p = new window.YT.Player(d, { host: "https://www.youtube-nocookie.com", videoId: id, playerVars: { rel: 0, playsinline: 1, mute: 1 }, events: { onError: (e) => { err = e.data; } } });
    iv = setInterval(() => { t++; let s = 0, x = {}; try { s = p.getDuration() || 0; x = p.getVideoData() || {}; } catch (e) {}
      if (err) return end({ err }); if (s > 0 && x.title) return end({ d: s, title: x.title, pulito: pulito(x.title), author: x.author || "" });
      if (t === 8) try { p.mute(); p.playVideo(); } catch (e) {} if (t > 40) end({ err: -1 }); }, 250);
  });
}
/* titolo senza «film completo in italiano», HD, hashtag ed emoji */
const pulito=t=>String(t||"").replace(/#[\p{L}\d_]+/gu," ").replace(/\p{Extended_Pictographic}|\uFE0F/gu," ").replace(/[\[(|\-–—:·]*\s*\b(?:film|movie|documentario)\s+(?:completo|completi|intero|complete)\b(?:\s+(?:in|hd|full\s*hd|4k|italiano|ita|gratis)\b)*\s*[\])]*/gi," ").replace(/[\[(]\s*(?:full\s*)?(?:hd|4k|1080p|720p|ita|sub\s*ita)\s*[\])]/gi," ").replace(/\s+/g," ").replace(/^[\s|\-–—:·]+|[\s|\-–—:·]+$/g,"").slice(0,180);
