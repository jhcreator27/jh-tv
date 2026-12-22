/* JH TV · guarda la diretta di un creator (live.html?c=uid): video YouTube del creator + chat in tempo reale.
   Se la diretta finisce mentre la guardi, la pagina lo dice e torna alla Diretta TV. */
const F = await import("./jhtv-fb.js" + new URL(import.meta.url).search);
const L = await import("./jhtv-livechat.js" + new URL(import.meta.url).search);
const { enabled, fb, onAccount, h, whoBar, gate, signInButton, ytEmbed } = F;
const main = document.getElementById("main");
const U = new URLSearchParams(location.search).get("c") || "";
let S = { user: null }, chat = null, shown = "";

const ended = () => gate(main, "La diretta è terminata", "Questa diretta non è più in onda. Trovi gli altri canali e i programmi di JH TV nella Diretta TV.", h("a", { class: "bt main", href: "./#top", text: "Vai alla Diretta TV" }), h("a", { class: "bt", href: "./canale.html?c=" + encodeURIComponent(U), text: "Vedi il canale del creator" }));
if (!enabled) gate(main, "Diretta non disponibile", "Le dirette dei creator di JH TV non sono ancora attive.", h("a", { class: "bt", href: "./", text: "Torna a JH TV" }));
else if (!/^[A-Za-z0-9_-]{1,128}$/.test(U)) gate(main, "Pagina non trovata", "Il collegamento non è valido.", h("a", { class: "bt", href: "./#top", text: "Vai alla Diretta TV" }));
else {
  const { fs, db } = await fb();
  onAccount((s) => { S = s; whoBar(document.getElementById("who"), s); if (!s.user) document.getElementById("who").replaceChildren(signInButton("Accedi")); chat && chat.refresh(); });
  let d = null, loaded = false;
  const paint = () => {
    if (!loaded) return;
    if (!L.liveOn(d)) { if (chat) { chat.stop(); chat = null; } shown = ""; document.title = "Diretta terminata · JH TV"; return ended(); }
    document.title = d.title + " · " + d.name + " · JH TV";
    const since = main.querySelector("#lvsince"); if (since) since.textContent = "In onda da " + L.liveSince(d);
    if (shown === d.vid + d.started?.toMillis?.()) { main.querySelector("#lvtitle").textContent = d.title; return; }
    shown = d.vid + d.started?.toMillis?.(); if (chat) chat.stop();
    const box = h("aside", { class: "lvchat panel" });
    main.replaceChildren(h("div", { class: "lvpage" },
      h("section", { class: "lvmain" },
        h("div", { class: "lvplayer" }, h("iframe", { src: ytEmbed(d.vid) + "&autoplay=1", title: d.title, allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin" })),
        h("div", { class: "lvinfo" },
          h("span", { class: "lvbadge", text: "● LIVE" }),
          h("h1", { id: "lvtitle", text: d.title }),
          h("a", { class: "lvwho", href: "./canale.html?c=" + encodeURIComponent(U) }, d.logoUrl ? h("img", { src: d.logoUrl, alt: "" }) : null, h("b", { text: d.name })),
          h("small", { id: "lvsince", text: "In onda da " + L.liveSince(d) }),
          h("div", { class: "btns" }, h("a", { class: "bt", href: "./#top", text: "‹ Diretta TV" }), h("button", { class: "bt", type: "button", text: "Condividi la diretta", onclick: () => { const url = location.href; if (navigator.share) navigator.share({ title: d.title + " · JH TV", url }).catch(() => {}); else navigator.clipboard.writeText(url).then(() => alert("Link copiato")).catch(() => {}); } })))),
      box));
    chat = L.mountChat(box, { fs, db, u: U, started: d.started || fs.Timestamp.now(), getUser: () => S.user, canMod: () => S.user?.uid === U || S.role === "admin", signIn: () => signInButton("Accedi con Google") });
  };
  fs.onSnapshot(fs.doc(db, "lives", U), (snap) => { loaded = true; d = snap.exists() ? snap.data() : null; paint(); }, () => { loaded = true; d = null; paint(); });
  setInterval(paint, 30000); // se lo studio smette di confermare, la diretta si chiude da sola anche qui
}
