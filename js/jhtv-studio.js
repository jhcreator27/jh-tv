/* JH STUDIO · pannello dei Creator: canale, video, programmazione, statistiche, commenti. */
const F = await import("./jhtv-fb.js" + new URL(import.meta.url).search);
const { enabled, onAccount, h, storage, CATS, STATUS, videoState, fmtDate, whoBar, gate, signInButton, tabs, say } = F;
const main = document.getElementById("main");
const MAXV = 2 * 1024 * 1024 * 1024, MAXI = 5 * 1024 * 1024;
const BADGE = { draft: "mut", review: "warn", approved: "ok", scheduled: "cr", rejected: "bad", removed: "bad", suspended: "bad" };
let S, fs, db, uid, videos = [], unsubV = null;

if (!enabled) gate(main, "JH STUDIO non è ancora attivo", "Gli account JH TV non sono stati ancora collegati. Torna presto!", h("a", { class: "bt", href: "./", text: "Torna a JH TV" }));
else onAccount(start);

function start(s) {
  S = s; whoBar(document.getElementById("who"), s);
  if (unsubV) { unsubV(); unsubV = null; }
  if (!s.user) return gate(main, "JH STUDIO", "Il pannello dei creator di JH TV. Accedi con il tuo account Google.", signInButton());
  if (s.suspended) return gate(main, "Account sospeso", "Il tuo account è sospeso dall'amministrazione di JH TV: JH STUDIO non è disponibile.", h("a", { class: "bt", href: "./", text: "Torna a JH TV" }));
  if (s.role !== "creator" && s.role !== "admin") return gate(main, "Riservato ai Creator", "JH STUDIO è per i creator approvati. Puoi chiedere l'accesso dal tuo profilo JH TV.", h("a", { class: "bt main", href: "./#profilo", text: "Richiedi l'accesso Creator" }));
  ({ fs, db } = s.m); uid = s.user.uid;
  main.replaceChildren(h("div", { class: "apptitle" }, h("h1", {}, "JH ", h("span", { text: "STUDIO" })), h("a", { class: "bt", href: "./canale.html?c=" + encodeURIComponent(uid), text: "Vedi il tuo canale ↗" })));
  let pickTab;
  unsubV = fs.onSnapshot(fs.query(fs.collection(db, "videos"), fs.where("owner", "==", uid)), (snap) => {
    videos = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.updated?.toMillis?.() || 0) - (a.updated?.toMillis?.() || 0));
    const cur = document.querySelector('.tabs [aria-selected="true"]')?.dataset.tab;
    if (cur === "video" && !document.getElementById("vedit")) pickTab("video");
  }, (e) => console.warn(e));
  pickTab = tabs(main, [["video", "Video"], ["canale", "Canale"], ["statistiche", "Statistiche"], ["commenti", "Commenti"]], (id, area) => ({ video: tabVideo, canale: tabCanale, statistiche: tabStats, commenti: tabComments })[id](area));
}

/* ---------- File ---------- */
async function upload(file, path, bar) {
  const { st, storage: sto } = await storage();
  const task = st.uploadBytesResumable(st.ref(sto, path), file, { contentType: file.type, cacheControl: "public,max-age=31536000" });
  await new Promise((ok, ko) => task.on("state_changed", (x) => { if (bar) bar.style.width = (x.bytesTransferred / x.totalBytes * 100).toFixed(1) + "%"; }, ko, ok));
  return st.getDownloadURL(task.snapshot.ref);
}
async function removeFile(path) { if (!path) return; try { const { st, storage: sto } = await storage(); await st.deleteObject(st.ref(sto, path)); } catch (e) { /* già rimosso */ } }
const ext = (f) => ({ "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov", "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" })[f.type];
function videoInfo(file) {
  return new Promise((ok) => {
    const v = document.createElement("video"), url = URL.createObjectURL(file);
    v.preload = "metadata"; v.muted = true; v.src = url;
    v.onloadedmetadata = () => { const dur = Math.round(v.duration || 0); v.currentTime = Math.min(5, (v.duration || 0) / 10); v.onseeked = () => {
      let blob = null; const c = document.createElement("canvas"); c.width = 1280; c.height = Math.round(1280 * (v.videoHeight || 720) / (v.videoWidth || 1280));
      try { c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); c.toBlob((b) => { URL.revokeObjectURL(url); ok({ dur, thumb: b }); }, "image/jpeg", 0.85); } catch (e) { URL.revokeObjectURL(url); ok({ dur, thumb: blob }); }
    }; };
    v.onerror = () => { URL.revokeObjectURL(url); ok({ dur: 0, thumb: null }); };
  });
}
const toLocal = (ts) => { const d = ts?.toDate?.() || new Date(); const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const mmss = (s) => s ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") : "";

/* ---------- Video ---------- */
function tabVideo(area) {
  const head = h("div", { class: "btns", style: "margin:0 0 16px" }, h("button", { class: "bt main", type: "button", text: "＋ Carica un video", onclick: () => editor(area, null) }));
  if (!videos.length) return area.replaceChildren(head, h("p", { class: "empty", text: "Non hai ancora caricato video. Ogni video viene controllato dall'amministrazione prima di andare online." }));
  const ul = h("ul", { class: "list" });
  for (const v of videos) {
    const s = videoState(v);
    const info = [h("span", { class: "badge " + BADGE[s], text: STATUS[s] }), " ", (s === "scheduled" ? "Esce il " : "Uscita ") + fmtDate(v.publishAt), " · ", (v.views || 0) + " visualizzazioni", v.duration ? " · " + mmss(v.duration) : ""];
    const note = (s === "rejected" || s === "removed" || s === "suspended") && v.modNote ? h("small", { text: "Nota dell'amministrazione: " + v.modNote }) : null;
    ul.append(h("li", { class: "row" },
      h("img", { class: "th", src: v.thumbUrl || "", alt: "" }),
      h("div", { class: "tx" }, h("b", { text: v.title }), h("small", {}, ...info), note),
      h("div", { class: "ac" },
        s === "approved" ? h("a", { class: "bt sm", href: "./canale.html?v=" + encodeURIComponent(v.id), target: "_blank", rel: "noopener", text: "Apri" }) : null,
        ["removed", "suspended"].includes(v.status) ? null : h("button", { class: "bt sm", type: "button", text: "Modifica", "aria-label": "Modifica " + v.title, onclick: () => editor(area, v) }),
        h("button", { class: "bt sm danger", type: "button", text: "Elimina", "aria-label": "Elimina " + v.title, onclick: () => del(v) }))));
  }
  area.replaceChildren(head, h("p", { class: "msg", text: "Stati: Bozza (solo tu) → In revisione (controllo dell'amministrazione) → Pubblicato o Programmato. Modificare un video pubblicato lo rimanda in revisione." }), ul);
}

async function del(v) {
  if (!confirm("Eliminare «" + v.title + "»? Il video e i suoi file verranno cancellati definitivamente.")) return;
  try { await fs.deleteDoc(fs.doc(db, "videos", v.id)); await removeFile(v.videoPath); await removeFile(v.thumbPath); }
  catch (e) { alert("Eliminazione non riuscita: " + (e.code || e.message)); }
}

function editor(area, v) {
  const isNew = !v;
  const file = h("input", { type: "file", accept: "video/mp4,video/webm,video/quicktime" });
  const thumb = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp" });
  const title = h("input", { maxlength: "120", required: true, value: v?.title || "" });
  const desc = h("textarea", { maxlength: "5000" }); desc.value = v?.description || "";
  const when = h("input", { type: "datetime-local", value: toLocal(v?.publishAt) });
  const cats = h("div", { class: "cats", role: "group", "aria-label": "Categorie (da 1 a 5)" }, ...CATS.map(c => h("label", {}, h("input", { type: "checkbox", value: c, checked: v?.categories?.includes(c) || false }), c)));
  const prev = h("img", { class: "th", alt: "Anteprima miniatura", src: v?.thumbUrl || "", style: "width:220px;border-radius:12px;aspect-ratio:16/9;object-fit:cover;background:#222" });
  const bar = h("i"), prog = h("div", { class: "prog", hidden: true }, bar), msg = h("p", { class: "msg", role: "status" });
  let auto = null, dur = v?.duration || 0;
  file.addEventListener("change", async () => {
    const f = file.files[0]; if (!f) return;
    if (!ext(f)) { say(msg, "Formato non supportato: usa MP4, WebM o MOV.", "err"); file.value = ""; return; }
    if (f.size >= MAXV) { say(msg, "Il file supera 2 GB.", "err"); file.value = ""; return; }
    say(msg, "Lettura del video…"); const i = await videoInfo(f); dur = i.dur; auto = i.thumb;
    if (auto && !thumb.files[0]) prev.src = URL.createObjectURL(auto);
    if (!title.value) title.value = f.name.replace(/\.[^.]+$/, "").slice(0, 120);
    say(msg, "Video pronto" + (dur ? " · durata " + mmss(dur) : "") + ". La miniatura viene presa dal video se non ne carichi una.");
  });
  thumb.addEventListener("change", () => { const f = thumb.files[0]; if (!f) return; if (!ext(f) || f.size >= MAXI) { say(msg, "Miniatura: PNG, JPG o WebP fino a 5 MB.", "err"); thumb.value = ""; return; } prev.src = URL.createObjectURL(f); });
  const save = async (status, btn) => {
    const chosen = [...cats.querySelectorAll("input:checked")].map(x => x.value);
    const t = title.value.trim(), d = new Date(when.value);
    if (isNew && !file.files[0]) return say(msg, "Scegli il file video.", "err");
    if (!t) { title.focus(); return say(msg, "Scrivi il titolo.", "err"); }
    if (chosen.length < 1 || chosen.length > 5) return say(msg, "Scegli da 1 a 5 categorie.", "err");
    if (isNaN(d)) return say(msg, "Indica data e ora di pubblicazione.", "err");
    area.querySelectorAll("button").forEach(b => b.disabled = true); prog.hidden = false;
    try {
      const ref = isNew ? fs.doc(fs.collection(db, "videos")) : fs.doc(db, "videos", v.id);
      let videoUrl = v?.videoUrl || "", videoPath = v?.videoPath || "", thumbUrl = v?.thumbUrl || "", thumbPath = v?.thumbPath || "";
      const old = { videoPath, thumbPath };
      const vf = file.files[0];
      if (vf) { say(msg, "Caricamento del video…"); videoPath = `creators/${uid}/videos/${ref.id}-${Date.now()}.${ext(vf)}`; videoUrl = await upload(vf, videoPath, bar); }
      const tf = thumb.files[0] || (vf ? auto : null);
      if (tf) { say(msg, "Caricamento della miniatura…"); const e2 = thumb.files[0] ? ext(thumb.files[0]) : "jpg"; thumbPath = `creators/${uid}/images/${ref.id}-${Date.now()}.${e2}`; thumbUrl = await upload(tf instanceof File ? tf : new File([tf], "thumb.jpg", { type: "image/jpeg" }), thumbPath, null); }
      const data = { owner: uid, title: t, description: desc.value.trim(), categories: chosen, videoUrl, videoPath, thumbUrl, thumbPath, status, publishAt: fs.Timestamp.fromDate(d), updated: fs.serverTimestamp(), duration: dur || 0 };
      if (isNew) await fs.setDoc(ref, { ...data, views: 0, created: fs.serverTimestamp() });
      else await fs.updateDoc(ref, data);
      if (!isNew && vf && old.videoPath !== videoPath) await removeFile(old.videoPath);
      if (!isNew && tf && old.thumbPath !== thumbPath) await removeFile(old.thumbPath);
      tabVideo(area);
    } catch (e) {
      say(msg, "Salvataggio non riuscito (" + (e.code || e.message) + "). Riprova.", "err");
      area.querySelectorAll("button").forEach(b => b.disabled = false);
    }
  };
  area.replaceChildren(h("section", { class: "panel", id: "vedit" },
    h("h2", { text: isNew ? "Carica un video" : "Modifica «" + v.title + "»" }),
    h("div", { class: "grid2" },
      h("div", {},
        h("label", { class: "fld" }, isNew ? "File video" : "Sostituisci il file video (facoltativo)", h("small", { text: "MP4, WebM o MOV fino a 2 GB." }), file),
        h("label", { class: "fld" }, "Titolo", title),
        h("label", { class: "fld" }, "Descrizione", desc),
        h("label", { class: "fld" }, "Data e ora di pubblicazione", h("small", { text: "Nel futuro = programmato: esce da solo all'ora scelta, dopo l'approvazione." }), when)),
      h("div", {},
        h("div", { class: "fld" }, "Miniatura", prev),
        h("label", { class: "fld" }, "Carica una miniatura (facoltativo)", thumb),
        h("div", { class: "fld" }, "Categorie", h("small", { text: "Da 1 a 5." }), cats))),
    prog, msg,
    h("div", { class: "btns" },
      h("button", { class: "bt main", type: "button", text: "Invia per la pubblicazione", onclick: (e) => save("review", e.currentTarget) }),
      h("button", { class: "bt", type: "button", text: "Salva come bozza", onclick: (e) => save("draft", e.currentTarget) }),
      h("button", { class: "bt", type: "button", text: "Annulla", onclick: () => tabVideo(area) }))));
  title.focus();
}

/* ---------- Canale ---------- */
async function tabCanale(area) {
  area.replaceChildren(h("p", { class: "msg", text: "Caricamento…" }));
  const ref = fs.doc(db, "channels", uid);
  let c = {}; try { const s = await fs.getDoc(ref); c = s.exists() ? s.data() : {}; } catch (e) {}
  const name = h("input", { maxlength: "60", required: true, value: c.name || S.user.displayName || "" });
  const desc = h("textarea", { maxlength: "2000" }); desc.value = c.description || "";
  const info = h("textarea", { maxlength: "1000", placeholder: "Contatti, sito, social, città…" }); info.value = c.info || "";
  const logoF = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp" }), coverF = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp" });
  const logo = h("img", { class: "logo", src: c.logoUrl || "", alt: "Logo del canale", style: "width:96px;height:96px;border-radius:50%;object-fit:cover;background:#222" });
  const cover = h("img", { src: c.coverUrl || "", alt: "Copertina del canale", style: "width:100%;aspect-ratio:4/1;object-fit:cover;border-radius:14px;background:#1c1c1c" });
  const msg = h("p", { class: "msg", role: "status" });
  const pick = (inp, img) => inp.addEventListener("change", () => { const f = inp.files[0]; if (!f) return; if (!ext(f) || f.size >= MAXI) { say(msg, "Immagini: PNG, JPG o WebP fino a 5 MB.", "err"); inp.value = ""; return; } img.src = URL.createObjectURL(f); });
  pick(logoF, logo); pick(coverF, cover);
  const saveBtn = h("button", { class: "bt main", type: "button", text: "Salva il canale" });
  saveBtn.addEventListener("click", async () => {
    if (!name.value.trim()) { name.focus(); return say(msg, "Scrivi il nome del canale.", "err"); }
    saveBtn.disabled = true;
    try {
      let logoUrl = c.logoUrl || "", coverUrl = c.coverUrl || "";
      if (logoF.files[0]) { say(msg, "Caricamento del logo…"); logoUrl = await upload(logoF.files[0], `creators/${uid}/images/logo-${Date.now()}.${ext(logoF.files[0])}`); }
      if (coverF.files[0]) { say(msg, "Caricamento della copertina…"); coverUrl = await upload(coverF.files[0], `creators/${uid}/images/cover-${Date.now()}.${ext(coverF.files[0])}`); }
      const data = { name: name.value.trim(), description: desc.value.trim(), info: info.value.trim(), logoUrl, coverUrl, updated: fs.serverTimestamp() };
      if (c.hidden !== undefined) data.hidden = c.hidden;
      await fs.setDoc(ref, data);
      c = { ...c, ...data }; say(msg, "Canale salvato.", "ok");
    } catch (e) { say(msg, "Salvataggio non riuscito (" + (e.code || e.message) + ").", "err"); }
    saveBtn.disabled = false;
  });
  area.replaceChildren(h("section", { class: "panel" },
    h("h2", { text: "La pagina del tuo canale" }),
    c.hidden ? h("p", { class: "msg err", text: "Il canale è stato nascosto dall'amministrazione: non è visibile al pubblico." }) : null,
    h("div", { class: "fld" }, "Copertina", cover), h("label", { class: "fld" }, "Cambia copertina", h("small", { text: "Consigliato 1600 × 400." }), coverF),
    h("div", { class: "acch", style: "margin:0 0 14px" }, logo, h("label", { class: "fld", style: "flex:1" }, "Cambia logo", h("small", { text: "Quadrato, almeno 400 × 400." }), logoF)),
    h("label", { class: "fld" }, "Nome del canale", name),
    h("label", { class: "fld" }, "Descrizione", desc),
    h("label", { class: "fld" }, "Informazioni", info),
    msg, h("div", { class: "btns" }, saveBtn, h("a", { class: "bt", href: "./canale.html?c=" + encodeURIComponent(uid), target: "_blank", rel: "noopener", text: "Anteprima ↗" }))));
}

/* ---------- Statistiche ---------- */
async function tabStats(area) {
  area.replaceChildren(h("p", { class: "msg", text: "Calcolo delle statistiche…" }));
  const rows = await Promise.all(videos.map(async (v) => {
    let likes = 0, comments = 0;
    try { likes = (await fs.getCountFromServer(fs.collection(db, "videos", v.id, "likes"))).data().count; } catch (e) {}
    try { comments = (await fs.getCountFromServer(fs.collection(db, "videos", v.id, "comments"))).data().count; } catch (e) {}
    return { v, likes, comments, views: v.views || 0 };
  }));
  const tot = rows.reduce((a, r) => ({ views: a.views + r.views, likes: a.likes + r.likes, comments: a.comments + r.comments }), { views: 0, likes: 0, comments: 0 });
  const pub = videos.filter(v => videoState(v) === "approved").length, max = Math.max(1, ...rows.map(r => r.views));
  const kpi = (n, l) => h("div", { class: "kpi" }, h("b", { text: n.toLocaleString("it-IT") }), h("small", { text: l }));
  const ul = h("ul", { class: "list" });
  rows.sort((a, b) => b.views - a.views).forEach(r => ul.append(h("li", { class: "row" },
    h("img", { class: "th", src: r.v.thumbUrl || "", alt: "" }),
    h("div", { class: "tx" }, h("b", { text: r.v.title }), h("small", { text: `${r.views} visualizzazioni · ${r.likes} mi piace · ${r.comments} commenti · ${STATUS[videoState(r.v)]}` }), h("div", { class: "bar" }, h("i", { style: `width:${(r.views / max * 100).toFixed(1)}%` }))))));
  area.replaceChildren(h("div", { class: "kpis" }, kpi(tot.views, "visualizzazioni"), kpi(tot.likes, "mi piace"), kpi(tot.comments, "commenti"), kpi(pub, "video pubblicati")),
    rows.length ? ul : h("p", { class: "empty", text: "Le statistiche compaiono quando pubblichi il primo video." }),
    h("p", { class: "msg", text: "Le visualizzazioni si contano una volta per sessione del browser." }));
}

/* ---------- Commenti ---------- */
function tabComments(area) {
  const pub = videos.filter(v => ["approved"].includes(v.status));
  if (!pub.length) return area.replaceChildren(h("p", { class: "empty", text: "I commenti arrivano sui video pubblicati." }));
  const sel = h("select", {}, ...pub.map(v => h("option", { value: v.id, text: v.title })));
  const list = h("ul", { class: "cmts" });
  const load = async () => {
    list.replaceChildren(h("li", { class: "msg", text: "Caricamento…" }));
    try {
      const snap = await fs.getDocs(fs.query(fs.collection(db, "videos", sel.value, "comments"), fs.orderBy("created", "desc"), fs.limit(200)));
      if (snap.empty) return list.replaceChildren(h("li", { class: "empty", text: "Ancora nessun commento." }));
      list.replaceChildren(...snap.docs.map(d => { const c = d.data(); return h("li", { class: "cmt" + (c.hidden ? " hid" : "") },
        h("img", { src: c.photo || "", alt: "" }),
        h("div", { style: "flex:1" }, h("b", { text: c.name }), " ", h("small", { text: fmtDate(c.created) + (c.hidden ? " · nascosto" : "") }), h("p", { text: c.text }),
          h("div", { class: "btns", style: "margin-top:6px" },
            h("button", { class: "bt sm", type: "button", text: c.hidden ? "Mostra" : "Nascondi", onclick: async () => { await fs.updateDoc(d.ref, { hidden: !c.hidden }); load(); } }),
            h("button", { class: "bt sm danger", type: "button", text: "Elimina", onclick: async () => { if (confirm("Eliminare il commento?")) { await fs.deleteDoc(d.ref); load(); } } })))); }));
    } catch (e) { list.replaceChildren(h("li", { class: "msg err", text: "Non riesco a caricare i commenti (" + (e.code || e.message) + ")." })); }
  };
  sel.addEventListener("change", load);
  area.replaceChildren(h("section", { class: "panel" }, h("h2", { text: "Commenti della tua community" }), h("label", { class: "fld" }, "Video", sel), list));
  load();
}
