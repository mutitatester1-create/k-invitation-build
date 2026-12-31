// Chat page (user and admin): send without reloading, check for new messages every few seconds.
(function () {
  const log = document.getElementById("chatLog");
  const form = document.getElementById("chatForm");
  if (!log || !form) return;
  const mine = log.dataset.mine; // "0": my messages have from_admin 0 (user page); "1": admin page
  const ta = form.querySelector("textarea");
  const btn = form.querySelector("button[type=submit]");
  const lang = document.documentElement.lang === "en" ? "en-GB" : "km-KH";
  let last = Math.max(0, ...[...log.querySelectorAll("[data-id]")].map((e) => Number(e.dataset.id)));
  const fmt = (t) => new Date(t).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Phnom_Penh" }); // Cambodia time, like the page
  const dayOf = (t) => new Date(Number(t) + 7 * 3600000).toISOString().slice(0, 10); // Cambodia date
  const lastTs = [...log.querySelectorAll("[data-ts]")].pop();
  let lastDay = lastTs ? dayOf(lastTs.dataset.ts) : "";
  const down = () => (log.scrollTop = log.scrollHeight);
  // links can be tapped (owner 2026-12-22: also links written while the chat is open, without https://, and to other sites);
  // a customer's link to another site opens in a new tab with no referrer and shows its full address on hover
  function links(b, fromAdmin) { if (window.KILinks) window.KILinks(b, fromAdmin); }
  const first = () => log.querySelectorAll(".chat-msg > .bub").forEach((b) => links(b, b.parentNode.classList.contains("me") === (mine === "1")));
  if (window.KILinks) first(); else document.addEventListener("DOMContentLoaded", first); // app.js (KILinks) may come after this file
  function add(m) {
    if (log.querySelector(`[data-id="${m.id}"]`)) return;
    const d = dayOf(m.created_at);
    if (d !== lastDay) {
      lastDay = d;
      const sep = document.createElement("div"); sep.className = "chat-day";
      const sp = document.createElement("span"); sp.textContent = new Date(m.created_at).toLocaleDateString(lang, { day: "numeric", month: "short", year: "numeric" });
      sep.appendChild(sp); log.appendChild(sep);
    }
    const el = document.createElement("div");
    el.className = "chat-msg " + (String(m.from_admin) === mine ? "me" : "them");
    el.dataset.id = m.id; el.dataset.ts = m.created_at;
    if (m.image === "yes") {
      const a = document.createElement("a"), i = new Image(); a.className = "chat-img"; a.href = i.src = log.dataset.img + m.id; a.target = "_blank"; a.rel = "noopener"; i.alt = "";
      const atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 80; i.onload = () => { if (atEnd || String(m.from_admin) === mine) down(); };
      a.appendChild(i); el.appendChild(a);
    }
    if (m.voice === "yes") { const v = document.createElement("div"); v.className = "chat-voice"; v.dataset.src = log.dataset.img.replace("/image/", "/voice/") + m.id; v.dataset.secs = m.voice_secs || 0; player(v); el.appendChild(v); }
    const b = document.createElement("div"); b.className = "bub"; b.textContent = m.body; b.hidden = !m.body || !!(m.card && m.card.k === "pkg"); // a package card says it all (its words are for notifications) links(b, !!Number(m.from_admin));
    const s = document.createElement("small"); s.textContent = fmt(m.created_at);
    if (m.via === "tg" && mine === "1") { const v = document.createElement("span"); v.className = "via-tg"; v.textContent = " · Telegram"; s.appendChild(v); } // admin page: written on Telegram
    links(b, String(m.from_admin) === "1");
    el.append(b);
    if (m.card && (mine === "0" || m.card.k === "pkg" || m.card.k === "go")) el.append(botCard(m.card)); // the admin sees only the cards an admin sends
    // a linked how-to video plays right here (same as views/partials/helpvideo.ejs; a CDN copy that fails falls back)
    if (m.video) {
      const v = m.video, f = document.createElement("figure"), vid = document.createElement("video"), c = document.createElement("figcaption"), t = document.createElement("b"), sm = document.createElement("small");
      f.className = "hv"; vid.className = "hv-v"; vid.controls = true; vid.playsInline = true; vid.preload = "none"; vid.poster = v.posterSrc; vid.src = v.src;
      vid.onerror = () => { if (vid.getAttribute("src") !== v.file) { vid.poster = v.poster; vid.src = v.file; } };
      const E = lang === "en-GB"; t.textContent = E ? v.en : v.km; sm.textContent = (E ? v.enSub : v.kmSub) + " · " + v.len;
      c.append(t, sm); f.append(vid, c); el.appendChild(f);
    }
    el.append(s); log.appendChild(el);
    last = Math.max(last, m.id); if (mark && String(m.from_admin) === mine) showSeen();
  }
  // ---- voice messages: one plays at a time; the sound is fetched when Play is pressed ----
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.5h4.2v15H6zM13.8 4.5H18v15h-4.2z"/></svg>';
  const clock = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  let playing = null;
  function player(box) {
    const E = lang === "en-GB", secs = Number(box.dataset.secs) || 0, p = document.createElement("button"), bar = document.createElement("input"), t = document.createElement("small");
    let au = null;
    p.type = "button"; p.className = "cv-play"; bar.type = "range"; bar.min = 0; bar.max = 1000; bar.value = 0; bar.setAttribute("aria-label", E ? "Position" : "ទីតាំង");
    const len = () => (au && isFinite(au.duration) && au.duration > 0 ? au.duration : secs);
    const draw = () => { const on = au && !au.paused; p.innerHTML = on ? PAUSE : PLAY; p.setAttribute("aria-label", on ? (E ? "Pause" : "ផ្អាក") : E ? "Play voice message" : "ស្តាប់សារជាសំឡេង"); t.textContent = clock(au && au.currentTime > 0 ? au.currentTime : len()); if (au && len()) bar.value = Math.round(au.currentTime / len() * 1000); };
    function get() {
      if (au) return au; au = new Audio(box.dataset.src);
      ["play", "pause", "timeupdate", "loadedmetadata"].forEach((e) => au.addEventListener(e, draw));
      au.addEventListener("ended", () => { au.currentTime = 0; bar.value = 0; draw(); });
      return au;
    }
    p.onclick = () => { const a = get(); if (!a.paused) return a.pause(); if (playing && playing !== a) playing.pause(); playing = a; a.play().catch(() => { if (a.error) { au = null; t.textContent = E ? "Can't play" : "ស្តាប់មិនបាន"; } }); };
    bar.oninput = () => { const a = get(), at = bar.value / 1000 * len(); if (a.readyState) a.currentTime = at; else a.addEventListener("loadedmetadata", () => { a.currentTime = at; }, { once: true }); };
    box.append(p, bar, t); draw();
  }
  log.querySelectorAll(".chat-voice").forEach(player);

  // ---- admin page only: the newest message the customer has seen, and whether they are on the site now ----
  const liveEl = document.getElementById("chatLive"), mark = mine === "1" ? document.createElement("span") : null;
  let seen = { id: Number(log.dataset.seen) || 0, at: Number(log.dataset.seenAt) || 0 };
  function showSeen() {
    if (!mark) return; const E = lang === "en-GB", own = [...log.querySelectorAll(".chat-msg.me[data-id]")], on = own.filter((e) => Number(e.dataset.id) <= seen.id).pop(), newest = own.pop();
    // under the newest one they have seen; when they have seen nothing, the newest one says it is only sent
    const at = on || newest; if (!at) return mark.remove();
    const day = on && dayOf(seen.at) !== dayOf(Date.now()) ? new Date(seen.at).toLocaleDateString(lang, { day: "numeric", month: "short", timeZone: "Asia/Phnom_Penh" }) + " " : "";
    mark.className = "chat-seen" + (on ? " yes" : ""); mark.textContent = on ? " · ✓✓ " + (E ? "Seen " : "បានឃើញ ") + day + fmt(seen.at) : " · ✓ " + (E ? "Sent" : "បានផ្ញើ");
    const s = at.querySelector(":scope > small"); if (mark.parentNode !== s) s.appendChild(mark);
  }
  function showLive(v) {
    if (!liveEl) return; const E = lang === "en-GB", m = Math.round((Date.now() - v.at) / 60000), n = (x) => new Intl.NumberFormat(E ? "en" : "km-KH").format(x);
    liveEl.classList.toggle("on", !!v.on);
    liveEl.textContent = v.on ? (E ? "Online now" : "កំពុងប្រើ") : !v.at ? "" : m < 60 ? (E ? `Online ${Math.max(2, m)} min ago` : `ប្រើ ${n(Math.max(2, m))} នាទីមុន`) : m < 1440 ? (E ? `Online ${Math.round(m / 60)} h ago` : `ប្រើ ${n(Math.round(m / 60))} ម៉ោងមុន`) : E ? `Online ${Math.round(m / 1440)} d ago` : `ប្រើ ${n(Math.round(m / 1440))} ថ្ងៃមុន`;
  }
  showSeen(); if (liveEl) showLive({ on: liveEl.dataset.on === "1", at: Number(liveEl.dataset.at) });

  // a message an admin changed or deleted (also used by public/js/chat-admin.js)
  function edited(m) {
    const e = log.querySelector(`[data-id="${Number(m.id)}"]`), b = e && e.querySelector(":scope > .bub"), s = e && e.querySelector(":scope > small"); if (!b) return;
    b.textContent = m.body; links(b, true);
    if (s && !s.querySelector(".chat-ed")) { const x = document.createElement("span"); x.className = "chat-ed"; x.textContent = " · " + (lang === "en-GB" ? "edited" : "បានកែ"); s.insertBefore(x, mark && mark.parentNode === s ? mark : null); }
  }
  function drop(id) {
    const e = log.querySelector(`[data-id="${Number(id)}"]`); if (!e) return;
    const d = e.previousElementSibling, n = e.nextElementSibling; e.remove();
    if (d && d.classList.contains("chat-day") && (!n || n.classList.contains("chat-day"))) { d.remove(); if (!n) { const t = [...log.querySelectorAll("[data-ts]")].pop(); lastDay = t ? dayOf(t.dataset.ts) : ""; } }
    if (mark) showSeen();
  }
  log.chat = { edited, drop, add };

  // ---- the chat assistant (src/chatbot.js): buttons, the template pictures (tap one to see it big), the finished links ----
  const EN = lang === "en-GB", tx = (km, en) => (EN ? en : km);
  function botCard(c) {
    const box = document.createElement("div"), used = c.a != null;
    box.className = "bot-card k-" + c.k + (used ? " used" : "");
    const btn = (label, act, cls) => { const b = document.createElement("button"); b.type = "button"; b.className = "bc-b" + (cls ? " " + cls : ""); b.textContent = label; b.dataset.act = act; b.disabled = used; return b; };
    if (c.k === "type") {
      (c.kinds || []).forEach((k) => { const b = btn(k.icon + " " + (EN ? k.en : k.km), "type:" + k.id, k.id === "wedding" ? "main" : ""); if (c.a === k.id) b.classList.add("on"); box.append(b); });
      if (c.photo) { const b = btn(tx("ទេ រូបនេះសម្រាប់ក្រុមការងារ", "No, this photo is for the team"), "no", "plain"); if (c.a === "no") b.classList.add("on"); box.append(b); }
    } else if (c.k === "tpl") {
      const items = c.items || [], pick = used && items.find((t) => t.id === c.a), list = pick ? [pick] : used ? [] : items, grid = document.createElement("div"), FIRST = 9;
      grid.className = "bc-grid";
      list.forEach((t, i) => {
        const b = document.createElement("button"), im = new Image(), n = document.createElement("span");
        b.type = "button"; b.className = "bc-t" + (i >= FIRST ? " more" : "") + (pick ? " on" : ""); b.disabled = !!pick; b.hidden = i >= FIRST;
        im.loading = "lazy"; im.alt = ""; im.src = t.thumb; n.textContent = EN ? t.en : t.km; b.append(im, n);
        if (t.pro) { const p = document.createElement("i"); p.className = "bc-pro"; p.textContent = "PRO"; b.append(p); }
        b.onclick = () => view(t, box);
        grid.append(b);
      });
      box.append(grid);
      if (list.length > FIRST) { const m = btn(tx(`មើលគំរូទាំងអស់ (${list.length})`, `See all ${list.length} templates`), "", "plain"); m.removeAttribute("data-act"); m.onclick = () => { grid.querySelectorAll(".more").forEach((x) => (x.hidden = false)); m.remove(); }; box.append(m); }
    } else if (c.k === "info") {
      if (used) return box;
      box.append(btn(tx("ប្តូរគំរូ", "Another template"), "back", "plain"), btn(tx("បោះបង់", "Cancel"), "cancel", "plain"));
    } else if (c.k === "q") { // one question of the details: Skip (time, place), another template (names), Cancel
      if (used) return box;
      if (c.skip) box.append(btn(tx("រំលង", "Skip"), "skip", ""));
      if (c.back) box.append(btn(tx("ប្តូរគំរូ", "Another template"), "back", "plain"));
      box.append(btn(tx("បោះបង់", "Cancel"), "cancel", "plain"));
    } else if (c.k === "pkg") return pkgCard(c);
    else if (c.k === "go") return goCard(c);
    else if (c.k === "done") {
      const a = (href, label, cls) => { const x = document.createElement("a"); x.className = "bc-b " + cls; x.href = href; x.textContent = label; return x; };
      box.append(a(c.view, tx("មើលលិខិត", "View invitation"), "main"), a(c.edit, tx("កែប្រែ", "Edit"), ""));
    }
    return box;
  }
  // a link to one edit screen of the customer's invitation (src/chatgo.js): one tap opens it in their dashboard
  function goCard(c) {
    const box = document.createElement("div"), el = (t, cls, x) => { const e = document.createElement(t); if (cls) e.className = cls; if (x != null) e.textContent = x; return e; };
    box.className = "bot-card k-pkg k-go s-" + c.state + (c.say ? " k-say" : ""); // say: the message's own words stay above the button
    if (c.pic_km) { const p = el("img", "pk-pic"); p.src = EN ? c.pic_en : c.pic_km; p.alt = ""; p.width = 1200; p.height = 900; box.append(p); }
    const top = el("div", "pk-top"), ico = el("span", "pk-ico"), name = el("div", "pk-n");
    ico.innerHTML = c.svg || ""; name.append(el("b", "", EN ? c.en : c.km), el("small", "", EN ? c.d_en : c.d_km));
    if (c.title) name.append(el("small", "go-t", tx("លិខិត «" + c.title + "»", "Invitation “" + c.title + "”")));
    top.append(ico, name); box.append(top);
    if (c.state === "open" && c.href) {
      const a = el("a", "bc-b main pk-go"); a.href = c.href; if (mine === "1") { a.target = "_blank"; a.rel = "noopener"; }
      a.append(el("span", "", c.b_km ? tx(c.b_km, c.b_en) : tx("បើក", "Open")), el("span", "go-ar", "→")); box.append(a);
    } else box.append(el("span", "pk-st", tx("លិខិតនេះមិនមានទៀតទេ", "This invitation is no longer available")));
    return box;
  }
  // a package an admin sent (src/chatpkg.js): name, price, what it includes, and Pay (opens the KHQR payment page).
  // The price and the state come from the server each time; the admin's page shows the same card without the button.
  const money = (v) => "$" + Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const TAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>';
  function pkgCard(c) {
    const box = document.createElement("div"), el = (t, cls, x) => { const e = document.createElement(t); if (cls) e.className = cls; if (x != null) e.textContent = x; return e; };
    box.className = "bot-card k-pkg s-" + c.state;
    const top = el("div", "pk-top"), ico = el("span", "pk-ico"), name = el("div", "pk-n");
    ico.innerHTML = TAG; name.append(el("b", "", EN ? c.name_en : c.name_km)); if (c.title) name.append(el("small", "", tx("សម្រាប់ «" + c.title + "»", "For “" + c.title + "”")));
    top.append(ico, name);
    if (c.state === "pay" || c.state === "paid") top.append(el("b", "pk-p", money(c.state === "pay" ? c.pay : c.price)));
    box.append(top);
    if (c.state === "pay" && c.pay < c.price) box.append(el("small", "pk-off", tx(`តម្លៃ ${money(c.price)} ដកប្រាក់ដែលអ្នកបានបង់រួច`, `Price ${money(c.price)}, less what you already paid`)));
    if (c.lines && c.lines.length) { const ul = el("ul", "pk-l"); c.lines.forEach((x) => ul.append(el("li", "", EN ? x.en : x.km))); box.append(ul); }
    if (c.state === "pay" && mine === "0") {
      const f = el("form", "pk-f"), b = el("button", "bc-b main pk-go");
      f.method = "post"; f.action = "/dashboard/chat/pkg/" + Number(c.id) + "/pay"; b.type = "submit";
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>';
      b.append(el("span", "", tx("បង់ប្រាក់ ", "Pay ") + money(c.pay) + " · KHQR"));
      f.onsubmit = () => { b.disabled = true; }; f.append(b); box.append(f);
    } else {
      const st = { pay: tx("រង់ចាំការបង់ប្រាក់", "Waiting for payment"), paid: tx("បានបង់រួច", "Paid"), has: tx("លិខិតនេះមានកញ្ចប់នេះរួចហើយ", "This invitation already has this package"), off: tx("កញ្ចប់នេះមិនអាចបង់បានទៀតទេ", "This package can't be paid for any more") }[c.state] || "";
      box.append(el("span", "pk-st", (c.state === "paid" || c.state === "has" ? "✓ " : "") + st));
    }
    return box;
  }
  // the big picture of one template, with its live demo and "Use this template"
  let dlg = null;
  function view(t, box) {
    if (!dlg) {
      dlg = document.createElement("dialog"); dlg.className = "bc-view";
      dlg.innerHTML = '<button type="button" class="bc-x" aria-label="close">×</button><img alt=""><b></b><div class="bc-row"><a class="bc-b" target="_blank" rel="noopener"></a><button type="button" class="bc-b main"></button></div>';
      dlg.querySelector(".bc-x").onclick = () => dlg.close();
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
      document.body.append(dlg);
    }
    const im = dlg.querySelector("img"), use = dlg.querySelector(".bc-row .main"), demo = dlg.querySelector(".bc-row a");
    im.src = t.thumb; dlg.querySelector("b").textContent = (EN ? t.en : t.km) + (t.pro ? " · PRO" : "");
    demo.href = t.demo; demo.textContent = tx("មើលផ្ទាល់", "Live demo");
    use.textContent = tx("ប្រើគំរូនេះ", "Use this template"); use.disabled = box.classList.contains("used");
    use.onclick = () => { dlg.close(); act("tpl:" + t.id, box); };
    dlg.showModal();
  }
  async function act(a, box) {
    if (box) box.querySelectorAll("button").forEach((b) => (b.disabled = true));
    let j = null;
    try { const r = await fetch("/dashboard/chat/bot", { method: "POST", credentials: "same-origin", headers: { accept: "application/json", "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ act: a }) }); j = await r.json(); } catch {}
    if (box) box.classList.add("used");
    if (!j) { if (box) { box.classList.remove("used"); box.querySelectorAll("button").forEach((b) => (b.disabled = false)); } return say(EN ? "Not sent. Please check the connection and try again." : "មិនទាន់បានផ្ញើទេ។ សូមពិនិត្យអ៊ីនធឺណិត ហើយព្យាយាមម្តងទៀត។"); }
    (j.msgs || []).forEach(add); down();
  }
  if (mine === "1") log.querySelectorAll(".bot-card[data-card]").forEach((h) => { try { h.replaceWith(botCard(JSON.parse(h.dataset.card))); } catch { h.remove(); } });
  if (mine === "0") {
    log.querySelectorAll(".bot-card[data-card]").forEach((h) => { try { h.replaceWith(botCard(JSON.parse(h.dataset.card))); } catch { h.remove(); } });
    document.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (!b || b.disabled || !(log.contains(b) || b.classList.contains("bot-start"))) return; act(b.dataset.act, b.closest(".bot-card")); });
  }
  let since = Number(log.dataset.now) || 0;

  async function poll() {
    if (document.hidden) return;
    try {
      const r = await fetch(log.dataset.poll + "?after=" + last + "&since=" + since, { credentials: "same-origin" });
      const j = await r.json();
      if (j.msgs && j.msgs.length) { const atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 80; j.msgs.forEach(add); if (atEnd) down(); }
      (j.edits || []).forEach(edited); (j.gone || []).forEach(drop); if (j.now) since = j.now;
      if (mark) { seen = j.seen || { id: 0, at: 0 }; showSeen(); } if (j.live) showLive(j.live);
    } catch {}
  }
  // ---- pictures: made small on this device, shown above the box, sent with the Send button ----
  const en = lang === "en-GB", file = document.getElementById("chatFile"), strip = document.getElementById("chatPics"), note = document.getElementById("chatNote"), MAX = 5;
  let pics = [];
  const say = (t) => { note.textContent = t || ""; note.hidden = !t; };
  // at most 1600 px and about 150-400 KB; text in a screenshot stays readable. HD (the admin's tick, #chatHd): up to 3840 px, at most
  // about 3 MB, for finished pictures sent to a customer. Always drawn again, so a photo's place and phone details never go along
  const hdBox = document.getElementById("chatHd"), hdTick = hdBox && hdBox.querySelector("input"), hdSize = hdBox && hdBox.querySelector("small");
  async function shrink(f, hd) {
    const url = URL.createObjectURL(f), img = new Image();
    try {
      await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
      const k = Math.min(1, (hd ? 3840 : 1600) / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, c.width, c.height);
      const most = hd ? 3e6 : 500000, steps = hd ? [0.92, 0.85, 0.75] : [0.8, 0.65, 0.5];
      for (const ql of steps) { const b = await new Promise((r) => c.toBlob(r, "image/jpeg", ql)); if (b && (b.size < most || ql === steps[2])) return b; }
    } catch {} finally { URL.revokeObjectURL(url); }
    return null;
  }
  function draw() {
    ta.required = !pics.length; strip.hidden = !pics.length; strip.textContent = "";
    if (hdBox) { hdBox.hidden = !pics.length; if (!pics.length) hdTick.checked = false; const n = pics.reduce((s, p) => s + p.blob.size, 0); hdSize.textContent = n < 1e6 ? Math.max(1, Math.round(n / 1000)) + " KB" : (n / 1e6).toFixed(1) + " MB"; }
    pics.forEach((p) => {
      const d = document.createElement("span"), i = new Image(), x = document.createElement("button"); i.src = p.url; i.alt = "";
      x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", en ? "Remove" : "ដកចេញ"); x.onclick = () => { if (btn.disabled) return; URL.revokeObjectURL(p.url); pics = pics.filter((o) => o !== p); draw(); };
      d.append(i, x); strip.appendChild(d);
    });
  }
  async function pick(list) {
    say(""); let bad = 0, over = 0;
    for (const f of list) {
      if (pics.length >= MAX) { over++; continue; }
      const hd = !!hdTick && hdTick.checked, b = await shrink(f, hd); if (b) { pics.push({ f, hd, blob: b, url: URL.createObjectURL(b) }); draw(); } else bad++;
    }
    if (hdTick && !making && !btn.disabled && pics.some((p) => p.hd !== hdTick.checked)) making = remake(); // ticked while a picture was being made
    if (bad) say(en ? "This file is not a picture we can open." : "ឯកសារនេះមិនមែនជារូបភាពដែលអាចបើកបានទេ។"); else if (over) say(en ? `Up to ${MAX} pictures at a time.` : `ម្តងបានច្រើនបំផុត ${MAX} រូប។`);
  }
  // ticked or unticked: the pictures already chosen are made again from the originals
  let making = null;
  const remake = async () => { btn.disabled = true; try { for (let p; (p = pics.find((o) => o.hd !== hdTick.checked));) { const hd = hdTick.checked, b = await shrink(p.f, hd); p.hd = hd; if (b) { URL.revokeObjectURL(p.url); p.blob = b; p.url = URL.createObjectURL(b); } } } finally { btn.disabled = false; making = null; draw(); } };
  if (hdTick) hdTick.addEventListener("change", () => { if (making || btn.disabled) return; making = remake(); });
  // a picture made on this page (Admin > Chat > Send > Letter picture): in HD, waiting above the box like a chosen one
  log.chat.put = async (f) => { if (hdTick && !pics.length) hdTick.checked = true; await pick([f]); ta.focus(); };
  if (file) {
    file.addEventListener("change", async () => { const l = [...file.files]; file.value = ""; await pick(l); });
    ta.addEventListener("paste", (e) => { const l = [...((e.clipboardData && e.clipboardData.files) || [])].filter((f) => f.type.startsWith("image/")); if (l.length) { e.preventDefault(); pick(l); } });
  }
  // one message for each picture; the text goes with the first
  async function sendPics() {
    if (hdTick) hdTick.disabled = true;
    btn.disabled = true; say(en ? "Sending…" : "កំពុងផ្ញើ…");
    let err = "";
    while (pics.length) {
      const fd = new FormData(); fd.append("body", ta.value.trim()); fd.append("image", pics[0].blob, "photo.jpg");
      let j = null; try { const r = await fetch(form.action, { method: "POST", credentials: "same-origin", headers: { accept: "application/json" }, body: fd }); j = await r.json(); } catch {}
      if (!j || !j.ok || !j.msg) { err = (j && j.error && j.error !== "blocked" && j.error) || (en ? "Not sent. Please check the connection and tap Send again." : "មិនទាន់បានផ្ញើទេ។ សូមពិនិត្យអ៊ីនធឺណិត ហើយចុចផ្ញើម្តងទៀត។"); break; }
      add(j.msg); (j.more || []).forEach(add); ta.value = ""; ta.style.height = ""; URL.revokeObjectURL(pics[0].url); pics.shift(); draw(); down();
    }
    btn.disabled = false; if (hdTick) hdTick.disabled = false; say(err);
  }
  // ---- recording: the microphone takes the place of the box until it is sent or thrown away ----
  const mic = document.getElementById("chatMic"), recBox = document.getElementById("chatRec"), REC_MAX = 120;
  if (mic && recBox) {
    const tEl = document.getElementById("recT"), lv = document.getElementById("recLv"); let rec = null, stream = null, ctx = null, tick = 0, wanted = false, asking = false;
    const NOMIC = en ? "The microphone could not be opened. Allow it for this site in the browser settings, or open this page in Chrome or Safari." : "មិនអាចបើកមីក្រូហ្វូនបានទេ។ សូមអនុញ្ញាតមីក្រូហ្វូនក្នុងការកំណត់កម្មវិធី ឬបើកទំព័រនេះក្នុង Chrome ឬ Safari។";
    const close = () => { clearInterval(tick); if (stream) stream.getTracks().forEach((x) => x.stop()); if (ctx) ctx.close().catch(() => {}); stream = ctx = rec = null; lv.style.transform = ""; recBox.hidden = true; form.hidden = false; };
    async function start() {
      if (asking || rec || btn.disabled) return; say(""); asking = true;
      try {
        if (!navigator.mediaDevices || !window.MediaRecorder) throw 0;
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        const type = ["audio/webm;codecs=opus", "audio/mp4"].find((x) => MediaRecorder.isTypeSupported(x));
        rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48000 });
      } catch { asking = false; close(); return say(NOMIC); }
      asking = false; wanted = false; const parts = [], t0 = Date.now(), r = rec;
      r.ondataavailable = (e) => { if (e.data && e.data.size) parts.push(e.data); };
      r.onstop = () => { const ok = wanted, secs = (Date.now() - t0) / 1000; close(); if (!ok) return; if (secs < 0.7) return say(en ? "Too short. Tap the microphone, speak, then tap Send." : "ខ្លីពេក។ ចុចមីក្រូហ្វូន និយាយ រួចចុចផ្ញើ។"); sendVoice(new Blob(parts, { type: r.mimeType || "audio/webm" })); };
      if (playing) playing.pause();
      let level = null, data = null;
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); level = ctx.createAnalyser(); level.fftSize = 512; data = new Uint8Array(512); ctx.createMediaStreamSource(stream).connect(level); } catch {}
      r.start(1000); form.hidden = true; recBox.hidden = false; tEl.textContent = "0:00"; down();
      tick = setInterval(() => {
        const s = (Date.now() - t0) / 1000; tEl.textContent = clock(Math.floor(s));
        if (level) { level.getByteTimeDomainData(data); let top = 0; for (const x of data) top = Math.max(top, Math.abs(x - 128)); lv.style.transform = "scaleX(" + Math.min(1, top / 70).toFixed(2) + ")"; }
        if (s >= REC_MAX) { wanted = true; r.stop(); }
      }, 100);
    }
    let kept = null; // a recording that did not get through: Send tries it again
    async function sendVoice(blob) {
      kept = blob; btn.disabled = mic.disabled = true; say(en ? "Sending…" : "កំពុងផ្ញើ…");
      const fd = new FormData(); fd.append("voice", blob, "voice"); let j = null;
      try { const r = await fetch(form.action, { method: "POST", credentials: "same-origin", headers: { accept: "application/json" }, body: fd }); j = await r.json(); } catch {}
      btn.disabled = mic.disabled = false; ta.required = true;
      if (j && j.ok && j.msg) { kept = null; add(j.msg); down(); return say(""); }
      if (j) { kept = null; return say(j.error && j.error !== "blocked" ? j.error : en ? "Not sent." : "មិនបានផ្ញើទេ។"); }
      ta.required = false; say(en ? "Not sent. Please check the connection and tap Send again." : "មិនទាន់បានផ្ញើទេ។ សូមពិនិត្យអ៊ីនធឺណិត ហើយចុចផ្ញើម្តងទៀត។");
    }
    mic.addEventListener("click", start);
    recBox.addEventListener("click", (e) => { const b = e.target.closest("[data-rec]"); if (!b || !rec || rec.state === "inactive") return; wanted = b.dataset.rec === "ok"; rec.stop(); });
    form.addEventListener("submit", (e) => { if (!kept || ta.value.trim() || pics.length || btn.disabled) return; e.preventDefault(); e.stopImmediatePropagation(); sendVoice(kept); });
  }
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    if (pics.length) return sendPics();
    log.querySelectorAll(".bot-card.k-q:not(.used)").forEach((c) => c.remove()); // the question is answered by this message
    const body = ta.value.trim(); if (!body) return;
    btn.disabled = true;
    try {
      const r = await fetch(form.action, { method: "POST", credentials: "same-origin", headers: { accept: "application/json", "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ body }) });
      const j = await r.json();
      if (j.ok && j.msg) { add(j.msg); (j.more || []).forEach(add); ta.value = ""; ta.style.height = ""; down(); }
    } catch { form.submit(); }
    btn.disabled = false; ta.focus();
  });
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !("ontouchstart" in window)) { e.preventDefault(); form.requestSubmit(); } });
  ta.addEventListener("input", () => { ta.style.height = ""; ta.style.height = Math.min(ta.scrollHeight, 140) + "px"; });
  down();
  setInterval(poll, 4000);
  document.addEventListener("visibilitychange", poll);
})();
