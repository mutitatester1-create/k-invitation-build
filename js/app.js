// Chat links (public/js/chat.js and the chat popup): web addresses in a message bubble become links, with or without
// https:// (k-invitation.com/i/abcd, t.me/x, www.x.com). Only the bubble's own text is changed, never its other parts.
window.KILinks = function (b, fromAdmin) {
  var RX = /(?:https?:\/\/|www\.|\b(?:k-invitation\.com|t\.me|m\.me|fb\.com|facebook\.com|tiktok\.com|youtu\.be|youtube\.com|maps\.app\.goo\.gl|goo\.gl)\/)[^\s<>"']+/gi;
  var walk = document.createTreeWalker(b, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.parentNode.closest('a,button') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } }), nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  nodes.forEach(function (tn) {
    var t = tn.nodeValue, parts = [], at = 0, m; RX.lastIndex = 0;
    while ((m = RX.exec(t))) {
      var raw = m[0].replace(/[.,!?;:)\]\u17d4\u17d6]+$/, ''), href = /^https?:/i.test(raw) ? raw : 'https://' + raw, u;
      try { u = new URL(href); } catch (e) { continue; }
      var a = document.createElement('a'); a.href = u.href; a.textContent = raw; a.target = '_blank';
      a.rel = u.origin === location.origin ? 'noopener' : 'noopener noreferrer nofollow';
      if (u.origin !== location.origin && !fromAdmin) a.title = u.href; // a customer's outside link: the full address on hover
      parts.push(document.createTextNode(t.slice(at, m.index)), a); at = m.index + raw.length; RX.lastIndex = at;
    }
    if (parts.length) { parts.push(document.createTextNode(t.slice(at))); tn.replaceWith.apply(tn, parts); }
  });
};
document.addEventListener('DOMContentLoaded', function () { document.querySelectorAll('.mp-body .chat-msg > .bub').forEach(function (b) { KILinks(b, true); }); });

// Loading bar under the top bar (owner 2026-12-22: "if an operation is in progress, add a progress bar below the top app bar").
// It runs while a page loads after a tap, a form is sent, or something is saved or uploaded (fetch / XHR that is not a
// plain GET, so background checks don't make it flicker). Uploads with a size move it for real; the rest creep towards 90%.
(function () {
  if (window.KIBUSY) return;
  var bar, n = 0, t = 0, pct = 0, creep = 0, real = false;
  function el() {
    if (bar) return bar;
    var host = document.querySelector('.topbar'); bar = document.createElement('i'); bar.className = 'busy-bar' + (host ? '' : ' fixed'); bar.setAttribute('aria-hidden', 'true');
    (host || document.body).appendChild(bar); return bar;
  }
  function set(p) { pct = p; el().style.transform = 'scaleX(' + (p / 100) + ')'; }
  function show() {
    el().classList.remove('done'); el().classList.add('on'); if (!real) set(Math.max(pct, 8));
    clearInterval(creep); creep = setInterval(function () { if (!real && pct < 90) set(pct + (90 - pct) * 0.08); }, 200);
  }
  function start() { n++; if (n === 1) { pct = 0; real = false; clearTimeout(t); t = setTimeout(show, 120); } }
  function end() {
    if (n <= 0) return; n--; if (n) return;
    clearTimeout(t); clearInterval(creep);
    if (!bar || !bar.classList.contains('on')) return;
    set(100); bar.classList.add('done');
    setTimeout(function () { if (!n) { bar.classList.remove('on', 'done'); set(0); } }, 350);
  }
  window.KIBUSY = { busy: function () { return n; }, start: start, end: end, progress: function (f) { real = true; if (!t || bar && bar.classList.contains('on')) set(Math.max(8, Math.min(98, f * 100))); } };
  var busyM = function (m) { return String(m || 'GET').toUpperCase() !== 'GET'; };
  // only our own site's requests (not analytics), and not keepalive pings
  var ours = function (u) { try { return new URL(u && u.url || u, location.href).origin === location.origin; } catch (e) { return false; } };
  if (window.fetch) {
    var f0 = window.fetch;
    window.fetch = function (u, o) {
      if (!busyM(o && o.method) && !(u && u.method && busyM(u.method)) || !ours(u) || o && o.keepalive) return f0.apply(this, arguments);
      start(); var p = f0.apply(this, arguments); p.then(end, end); return p;
    };
  }
  var X = XMLHttpRequest.prototype, open0 = X.open, send0 = X.send;
  X.open = function (m, u) { this._kiBusy = busyM(m) && ours(u); return open0.apply(this, arguments); };
  X.send = function () {
    if (this._kiBusy) {
      var x = this; start(); x.addEventListener('loadend', end);
      if (x.upload) x.upload.addEventListener('progress', function (e) { if (e.lengthComputable) KIBUSY.progress(e.loaded / e.total); });
    }
    return send0.apply(this, arguments);
  };
  // leaving the page: a form sent or a link tapped (same site, same tab)
  document.addEventListener('submit', function (e) {
    setTimeout(function () { if (!e.defaultPrevented && !(e.target.target && e.target.target !== '_self')) start(); }, 0);
  });
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    if (a.target && a.target !== '_self' || a.hasAttribute('download') || a.origin !== location.origin) return;
    if (a.pathname === location.pathname && a.search === location.search && a.hash) return; // a jump on the same page
    if (/^(javascript|mailto|tel):/i.test(a.getAttribute('href'))) return;
    setTimeout(function () { if (!e.defaultPrevented) start(); }, 0);
  });
  // back to a page from the browser's cache: nothing is loading
  addEventListener('pageshow', function () { n = 1; end(); n = 0; if (bar) { bar.classList.remove('on', 'done'); set(0); } });
})();

// Dashboard & admin helpers: designed dialogs (appAsk, appAlert, appPrompt), copy, add/remove rows, confirm, photo upload (resized on the phone), share.
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  window.toast = (m) => toast(m);
  // toast: white card like the bottom toolbar (border, soft shadow, brand check), slides up just above it
  function toast(msg, ms = 2200) {
    let t = $("#appToast");
    if (!t) {
      t = document.createElement("div");
      t.id = "appToast"; t.className = "app-toast"; t.setAttribute("role", "status"); t.setAttribute("aria-live", "polite");
      t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m7.5 12.2 3 3 6-6.4"/></svg><span></span>';
      document.body.appendChild(t);
    }
    t.querySelector("span").textContent = msg;
    t.hidden = false;
    requestAnimationFrame(() => t.classList.add("on"));
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { t.classList.remove("on"); toast._t = setTimeout(() => (t.hidden = true), 250); }, ms);
  }
  window.appToast = toast;

  // Share the invitation's preview picture together with the message and the link through the phone's share sheet
  // (Messenger, Telegram, ...), so the picture shows even where an app does not build a link preview itself.
  // Pictures are downloaded when the page opens (data-share-image), because phones only allow the share sheet
  // right after a tap. Returns "ok", "abort" (closed by the user) or false (not possible here).
  const imgFiles = {};
  function preloadImage(src) {
    if (!src || imgFiles[src] !== undefined) return;
    imgFiles[src] = null;
    fetch(src, { credentials: "same-origin" }).then((r) => (r.ok ? r.blob() : null)).then((b) => {
      if (b) imgFiles[src] = new File([b], "invitation.jpg", { type: b.type && b.type.startsWith("image/") ? b.type : "image/jpeg" });
    }).catch(() => {});
  }
  document.querySelectorAll("[data-share-image]").forEach((el) => preloadImage(el.dataset.shareImage));
  // Without a picture, a given url is shared as a link of its own and taken out of the text, so Messenger and others
  // show their link preview card (sending it only inside the text, or twice, gave a bare link in Messenger).
  async function shareRich({ text, url, image }) {
    if (!navigator.share) return false;
    const body = url && text && !text.includes(url) ? text + "\n" + url : text || url;
    // Android hands apps one text only: send it whole, with the link on its own line, as if it was pasted
    if (url && !image && /Android/i.test(navigator.userAgent)) { if (!document.body.classList.contains("in-app")) return androidSend(body); url = ""; }
    let data = { text: body };
    const f = image && imgFiles[image];
    if (f && navigator.canShare && navigator.canShare({ files: [f], text: body })) data.files = [f];
    else if (url) { const t = (text || "").split(url).join("").replace(/[ \t]+\n/g, "\n").trim(); data = t ? { text: t, url } : { url }; }
    try { await navigator.share(data); return "ok"; }
    catch (err) { return err && err.name === "AbortError" ? "abort" : false; }
  }
  window.shareRich = shareRich;
  // Messenger on Android shows the picture card while writing but drops it on sending when the text came through the share
  // sheet; the same text pasted keeps it (owner's phone, 2026-12-26). So Messenger gets it on the clipboard and is opened.
  async function toMessenger(full) {
    await copy(full);
    location.href = "intent://threads#Intent;scheme=fb-messenger;package=com.facebook.orca;S.browser_fallback_url=" + encodeURIComponent("https://play.google.com/store/apps/details?id=com.facebook.orca") + ";end";
  }
  // Send on Android: Messenger (copy, then paste there) or any other app (the share sheet, opened by the tap in this dialog)
  function androidSend(full) {
    const en = document.documentElement.lang === "en", d = document.createElement("dialog");
    if (!d.showModal) return navigator.share({ text: full }).then(() => "ok", (err) => (err && err.name === "AbortError" ? "abort" : false));
    d.className = "ask send-ask"; d.setAttribute("aria-labelledby", "sendAskT");
    d.innerHTML = '<div class="ask-in"><h2 id="sendAskT"></h2><button type="button" class="btn block" data-to="m"></button><p class="small"></p><button type="button" class="btn ghost block" data-to="o"></button></div>';
    d.querySelector("h2").textContent = en ? "Send with" : "ផ្ញើតាម";
    d.querySelector("[data-to=m]").textContent = "Messenger";
    d.querySelector("p").textContent = en ? "We copy the message. In the chat, press and hold, then Paste. Wait for the picture to show, then send." : "យើងចម្លងសារឱ្យ។ ក្នុងប្រអប់សារ ចុចឱ្យជាប់ រួចចុច Paste។ សូមរង់ចាំរូបភាពបង្ហាញសិន រួចចុចផ្ញើ។";
    d.querySelector("[data-to=o]").textContent = en ? "Telegram and other apps" : "Telegram និងកម្មវិធីផ្សេង";
    document.body.append(d);
    return new Promise((done) => {
      let out = "abort";
      d.addEventListener("close", () => { d.remove(); done(out); });
      d.addEventListener("click", async (e) => {
        if (e.target === d) return d.close();
        const b = e.target.closest("[data-to]");
        if (!b) return;
        if (b.dataset.to === "m") { out = "ok"; await toMessenger(full); }
        else { try { await navigator.share({ text: full }); out = "ok"; } catch (err) { out = err && err.name === "AbortError" ? "abort" : false; } }
        d.close();
      });
      d.showModal();
    });
  }
  // A guest's personal link (guest list, send page): Facebook reads it just before it is shared, so Messenger has the
  // thumbnail ready on the first share. Waits 3 s at most (phones only open the share sheet shortly after the tap).
  const readyLinks = {};
  function linkReady(url) {
    const m = /^\/dashboard\/events\/(\d+)\//.exec(location.pathname);
    if (!m || !url) return Promise.resolve();
    const p = readyLinks[url] = readyLinks[url] || fetch("/dashboard/events/" + m[1] + "/link-preview", { method: "POST", body: new URLSearchParams({ url }) })
      .then((r) => r.json()).then((j) => { if (!j.ok) delete readyLinks[url]; }).catch(() => { delete readyLinks[url]; });
    const t = setTimeout(() => toast(document.documentElement.lang === "en" ? "Preparing the picture…" : "កំពុងរៀបចំរូបភាព…"), 350);
    return Promise.race([p, new Promise((ok) => setTimeout(ok, 3000))]).then(() => clearTimeout(t));
  }
  window.linkReady = linkReady;
  // Not signed in: before sharing the site, ask once per visit whether they want to sign up and earn (#refAsk dialog);
  // "Just share" then shares as usual (still inside the tap, so the share sheet may open).
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-share-rich][data-ref-ask]");
    const d = document.getElementById("refAsk");
    if (!b || b.dataset.refGo || !d || !d.showModal) return;
    try { if (sessionStorage.getItem("ki_ref_asked")) return; sessionStorage.setItem("ki_ref_asked", "1"); } catch (err) {}
    e.preventDefault(); e.stopImmediatePropagation();
    d.showModal();
    d.querySelector("[data-ref-just]").onclick = () => { d.close(); b.dataset.refGo = "1"; b.click(); delete b.dataset.refGo; };
    d.querySelector("[data-ref-close]").onclick = () => d.close();
    d.onclick = (ev) => { if (ev.target === d) d.close(); };
  }, true);
  // "Share" buttons: data-share-rich with data-text, data-url and data-share-image
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-share-rich]");
    if (!b) return;
    e.preventDefault();
    const en = document.documentElement.lang === "en";
    if (b.hasAttribute("data-copy-desc") && b.dataset.text) { // message and link on the clipboard too, to paste where the app kept only the picture
      const t = b.dataset.text, u = b.dataset.url;
      copy(u && !t.includes(u) ? t + "\n" + u : t).then(() => toast(en ? "Message and link copied" : "បានចម្លងសារ និងតំណ"));
    }
    const r = await shareRich({ text: b.dataset.text, url: b.dataset.url, image: b.dataset.shareImage });
    if (r === false) { await copy([b.dataset.text, b.dataset.url].filter(Boolean).join("\n")); toast(document.documentElement.lang === "en" ? "Message and link copied" : "បានចម្លងសារ និងតំណ"); }
  });

  // "Messenger" buttons (data-messenger="<link>"): on a phone, open the Messenger app with the link ready to send
  // (Android: the message is copied and Messenger opens, to paste it there; iPhone: the app, and if it
  // does not open, the link is copied to paste); on a computer, open messenger.com and copy the link to paste there.
  // New tabs are opened right in the click (browsers block them later); the copy is not waited for.
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-messenger]");
    if (!b) return;
    e.preventDefault();
    const link = b.dataset.messenger, text = b.dataset.text || "", en = document.documentElement.lang === "en", ua = navigator.userAgent;
    const url = link, full = text && !text.includes(link) ? text + "\n" + link : text || link; // what gets copied: message + link
    const msg = en ? "Message and link copied. Paste them in Messenger." : "បានចម្លងសារ និងតំណ។ សូមបិទភ្ជាប់ក្នុង Messenger។";
    const phoneUA = /Android|iPhone|iPad|iPod/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));
    if (/Android/i.test(ua) && !document.body.classList.contains("in-app")) { // copied, then Messenger opens (see toMessenger)
      copy(full).then(() => toast(en ? "Copied. Paste it in the chat, wait for the picture, then send." : "បានចម្លង។ សូម Paste ក្នុងប្រអប់សារ រង់ចាំរូបភាពបង្ហាញសិន រួចចុចផ្ញើ។", 4000));
      setTimeout(() => toMessenger(full), 2000);
      return;
    }
    // Phones: message + link through the share sheet, no picture file: with a file Messenger sends a photo and drops the
    // link card; with the link it shows the thumbnail card itself. Also copied, to paste if an app keeps only the link.
    if (phoneUA && navigator.share) {
      try { navigator.clipboard.writeText(full).then(() => toast(en ? "Message also copied, to paste if it is missing" : "សារក៏ត្រូវបានចម្លង បិទភ្ជាប់បានប្រសិនបើបាត់"), () => {}); } catch (err) {}
      shareRich({ text, url: link });
      return;
    }
    if (/iPhone|iPad|iPod/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua))) {
      let left = false;
      const gone = () => { left = true; };
      document.addEventListener("visibilitychange", gone, { once: true });
      location.href = "fb-messenger://share/?link=" + encodeURIComponent(url);
      setTimeout(() => { document.removeEventListener("visibilitychange", gone); if (!left && !document.hidden) { copy(full); toast(msg); } }, 1500);
      return;
    }
    window.open("https://www.messenger.com/", "_blank", "noopener");
    copy(full);
    toast(msg);
  });
  const COPIED = document.documentElement.lang === "en" ? "Copied" : "បានចម្លង";
  // An invitation's link copied on a phone: Messenger loads the picture while the message is being written, and a message sent
  // before that stays without one (owner's phone, 2026-12-29). Not on a computer: Messenger there often never shows a picture.
  const WAIT_PIC = document.documentElement.lang === "en" ? "Copied. After you paste it, wait for the picture to show, then send." : "បានចម្លង។ ពេល Paste ហើយ សូមរង់ចាំរូបភាពបង្ហាញសិន រួចចុចផ្ញើ។";
  const phoneLink = (t) => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) && /https?:\/\/[^\s/]+\/[gi]\/[\w-]+(?:\/\w+)?(?:\?v=\w+)?\s*$/.test(t);

  // "Copy picture" buttons (data-copy-image="<jpg url>"): put the picture on the clipboard as PNG (the format every
  // browser accepts), so it can be pasted into a chat. The PNG is passed as a promise so Safari keeps the tap's permission.
  // Where pictures can't be copied: share the file (phones), else download it.
  async function pngOf(src) {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext("2d").drawImage(img, 0, 0);
    return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("png"))), "image/png"));
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-copy-image]");
    if (!b) return;
    e.preventDefault();
    const en = document.documentElement.lang === "en", src = b.dataset.copyImage;
    try {
      if (!window.ClipboardItem || !navigator.clipboard || !navigator.clipboard.write) throw new Error("no clipboard");
      // some browsers hold the request without answering (tab not focused): give up after 4 s and share / download instead
      await Promise.race([navigator.clipboard.write([new ClipboardItem({ "image/png": pngOf(src) })]), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 4000))]);
      toast(en ? "Picture copied - paste it in the chat" : "បានចម្លងរូបភាព - បិទភ្ជាប់ក្នុងការជជែកបាន");
    } catch (err) {
      try {
        const blob = await (await fetch(src)).blob(), f = new File([blob], "invitation.jpg", { type: blob.type || "image/jpeg" });
        if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
        const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
        toast(en ? "Picture saved" : "បានរក្សាទុករូបភាព");
      } catch (e2) { if (e2 && e2.name !== "AbortError") toast(en ? "Couldn't copy the picture" : "មិនអាចចម្លងរូបភាពបាន"); }
    }
  });
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch {}
      ta.remove();
    }
    if (phoneLink(text)) toast(WAIT_PIC, 5000); else toast(COPIED);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy],[data-copy-text]");
    if (!b) return;
    e.preventDefault();
    copy(b.dataset.copyText || ($(b.dataset.copy) || {}).value || "");
  });

  // Flash messages fade out
  const fl = $(".flash");
  // Admin pages that open at a section (/admin/settings#render) would hide the message above the screen: show it as a dialog
  if (fl && location.hash && location.pathname.startsWith("/admin")) { window.appAlert(fl.textContent); fl.remove(); }
  else if (fl) setTimeout(() => { fl.style.transition = "opacity .6s"; fl.style.opacity = "0"; setTimeout(() => fl.remove(), 700); }, 4000);

  // Confirm first: <button data-confirm="Question?"> or <form data-confirm="Question?">. After a yes the same button is
  // pressed (or the same form sent) again. The yes button carries the words of the button that asked.
  const askFor = (el, b) => {
    const label = b ? (b.getAttribute("aria-label") && !b.textContent.trim() ? "" : b.textContent.trim()) : "", danger = !!b && (b.classList.contains("danger") || !!b.closest("form[action$='/delete']"));
    return window.appAsk(el.dataset.confirm, { ok: label.length <= 24 ? label : "", danger });
  };
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("button[data-confirm]");
    if (!b) return;
    if (b._yes) { b._yes = false; return; }
    e.preventDefault(); e.stopPropagation();
    if (await askFor(b, b)) { b._yes = true; b.click(); b._yes = false; }
  }, true);
  document.addEventListener("submit", async (e) => {
    const f = e.target.closest("form[data-confirm]"), b = e.submitter;
    if (!f || e.defaultPrevented) return;
    if (f._yes) { f._yes = false; return; }
    e.preventDefault();
    if (await askFor(f, b)) { f._yes = true; f.requestSubmit(b || undefined); f._yes = false; }
  });

  // Toggle
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-toggle]");
    if (!b) return;
    const el = $(b.dataset.toggle);
    if (el) el.hidden = !el.hidden;
  });

  // Repeating rows: clone the last row, clear it, renumber field names.
  let counter = 1000;
  document.addEventListener("click", (e) => {
    const add = e.target.closest("[data-add]");
    if (add) {
      const box = $(add.dataset.add);
      const rows = $$("[data-row]", box);
      const last = rows[rows.length - 1];
      if (!last) return;
      const n = counter++;
      const clone = last.cloneNode(true);
      $$("input,textarea,select", clone).forEach((el) => {
        if (el.name) el.name = el.name.replace(/\[\d+\]/, `[${n}]`).replace(/_(\d+)$/, `_${n}`);
        if (el.type === "radio") { el.checked = el.defaultValue === "USD" || el.defaultValue === "cash"; }
        else if (el.type === "checkbox") el.checked = false;
        else if (el.hasAttribute("data-idx")) el.value = n;
        else if (el.type !== "hidden" || /\[(image|bakong_id)\]$/.test(el.name)) el.value = "";
      });
      $$("img", clone).forEach((img) => img.closest(".row") && img.closest(".row").remove());
      $$(".picked", clone).forEach((x) => x.classList.remove("picked")); // a fresh row has no picture yet
      $$(".gift-up ~ p.small", clone).forEach((x) => x.remove());
      box.appendChild(clone);
      const first = $("input:not([type=hidden]),textarea", clone);
      if (first) first.focus();
      return;
    }
    const rm = e.target.closest("[data-rm]");
    if (rm) {
      const row = rm.closest("[data-row]");
      const box = row.parentElement;
      if ($$("[data-row]", box).length > 1) row.remove();
      else $$("input:not([type=hidden]):not([type=radio]),textarea", row).forEach((el) => (el.value = ""));
    }
  });

  // Music preview. The "choose a song" page is the only editor page with sound: the chosen song starts when the page opens (where
  // the browser allows it) and when another one is chosen; "No music" stops it (owner 2026-12-28).
  const playSong = (b, keepOn) => {
    const p = $("#player");
    if (!p) return;
    const mark = (on) => document.querySelectorAll("[data-play]").forEach((x) => x.classList.toggle("on", on && x === b)); // the playing song's button
    if (p.dataset.src === b.dataset.play && !p.paused) { if (!keepOn) { p.pause(); mark(false); } return; }
    p.src = b.dataset.play; p.dataset.src = b.dataset.play; p.play().then(() => mark(true)).catch(() => {});
    p.onerror = () => { const l = b.dataset.local; if (l && l !== b.dataset.play && p.src !== new URL(l, location.href).href) { p.src = l; p.play().then(() => mark(true)).catch(() => {}); } }; // CDN not reachable: our own copy
    p.onended = () => mark(false);
  };
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-play]"); if (b) { e.preventDefault(); playSong(b); } });
  const chosen = (r) => { const b = r && r.closest(".song").querySelector("[data-play]"); if (b) return playSong(b, true); const p = $("#player"); if (p) { p.pause(); document.querySelectorAll("[data-play].on").forEach((x) => x.classList.remove("on")); } };
  document.querySelectorAll('.song input[name="choice"]').forEach((r) => { r.addEventListener("change", () => chosen(r)); if (r.checked) { const p = $("#player"); if (p) p.preload = "auto"; chosen(r); } });

  // ---- photos: resize on the device, then upload ----
  // Sent a few at a time, so any number can be chosen. No signal or the site restarting: each group is tried again
  // for about a minute. Its key lets the server see a group it already has.
  const en = document.documentElement.lang === "en";
  const post = (url, fd, onPart, head) => new Promise((done) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url); if (head) xhr.setRequestHeader(head, "1");
    // no fixed time limit (slow phones): stopped only when nothing has moved for 45 s
    let idle; const alive = () => { clearTimeout(idle); idle = setTimeout(() => xhr.abort(), 45000); }; alive();
    xhr.upload.onprogress = (ev) => { alive(); if (ev.lengthComputable) onPart(ev.loaded / ev.total); };
    const end = (r) => { clearTimeout(idle); done(r); };
    xhr.onload = () => { let j = null; try { j = JSON.parse(xhr.responseText); } catch {} end({ status: xhr.status, j }); };
    xhr.onerror = xhr.onabort = () => end({ status: 0, j: null });
    xhr.send(fd);
  });
  // tried again for about a minute while there is no signal or the site restarts
  const postAgain = async (url, makeBody, say, now, onPart, head) => {
    let r;
    for (const pause of [0, 2000, 4000, 8000, 15000, 30000]) {
      if (pause) { say(en ? "No connection. Trying again…" : "ដាច់ការតភ្ជាប់។ កំពុងព្យាយាមម្តងទៀត…"); await new Promise((ok) => setTimeout(ok, pause)); }
      say(now);
      r = await post(url, makeBody(), onPart, head);
      if (r.status && r.status < 500 && r.status !== 408 && r.status !== 429) break;
    }
    return r;
  };
  const stay = (e) => { e.preventDefault(); e.returnValue = ""; };
  const pin = $("#photoInput");
  if (pin && window.PHOTO) {
    pin.addEventListener("change", async () => {
      const files = Array.from(pin.files || []), N = files.length;
      if (!N) return;
      const box = $("#upBox"), bar = $(".progress", box), fill = $("i", bar), note = $("small", box);
      bar.hidden = false; pin.disabled = true; addEventListener("beforeunload", stay);
      let added = 0, bad = 0, sent = 0, limit = "", stop = false, lost = false;
      const say = (t) => { if (note) note.textContent = t; };
      while (sent < N && !stop) {
        const fd = new FormData(), run = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
        let n = 0, size = 0;
        fd.append("key", run);
        while (sent + n < N && n < 4 && size < 6e6) {
          const f = files[sent + n], blob = await resize(f, 1600, 0.82).catch(() => f);
          const ext = blob.type === "image/webp" ? ".webp" : blob.type === "image/png" ? ".png" : ".jpg";
          fd.append("photos", blob, (f.name || "photo").replace(/\.\w+$/, "") + ext); n++; size += blob.size;
        }
        const now = (en ? "Adding photos " : "កំពុងបញ្ចូលរូប ") + Math.min(N, sent + n) + " / " + N + "…";
        const r = await postAgain(window.PHOTO.url + "/upload", () => fd, say, now, (x) => { fill.style.width = Math.round(((sent + n * x) / N) * 100) + "%"; });
        if (r.j && r.j.ok) { added += r.j.added.length; bad += r.j.bad || 0; if (r.j.full) { limit = r.j.msg; stop = true; } }
        else if (r.j && r.j.bad) bad += r.j.bad;
        else if (r.status === 413) bad += n;
        else { lost = true; stop = true; }
        sent += n;
      }
      removeEventListener("beforeunload", stay);
      if (added < N) {
        const t = [en ? "Added " + added + " of " + N + " photos." : "បានបញ្ចូលរូប " + added + " ក្នុងចំណោម " + N + " សន្លឹក។"];
        if (limit) t.push(limit + (en ? "." : "។"));
        if (bad) t.push(en ? bad + " could not be used (please choose JPG, PNG or WebP, not too large)." : "រូប " + bad + " សន្លឹកប្រើមិនបាន (សូមជ្រើស JPG, PNG ឬ WebP ដែលមិនធំពេក)។");
        if (lost) t.push(en ? "The connection was lost. Please choose the missing photos again." : "ដាច់ការតភ្ជាប់។ សូមជ្រើសរូបដែលនៅខ្វះ ម្តងទៀត។");
        await window.appAlert(t.join("\n"));
      }
      location.reload();
    });
  }
  // ---- own song (Music page): sent as soon as it is chosen, with a progress bar; then the page opens again with it selected ----
  const song = $("[data-song-file]");
  if (song) song.addEventListener("change", async () => {
    const f = song.files && song.files[0]; if (!f) return;
    const box = song.closest(".song-up"), form = song.form, bar = $(".progress", box), fill = $("i", bar), note = $("small", box), first = note.textContent;
    const say = (t) => { note.textContent = t; };
    if (f.size > 10 * 1024 * 1024) { song.value = ""; say(en ? "This song is too big. Please choose one under 10 MB." : "ចម្រៀងនេះធំពេក។ សូមជ្រើសឯកសារមិនលើស 10MB។"); box.classList.remove("picked"); return; }
    $("[data-song-name]", box).textContent = f.name; box.classList.add("picked"); bar.hidden = false;
    const hold = [...form.querySelectorAll("button:not([type=button]),input[name=choice]")].filter((x) => !x.disabled); // no Next and no other song meanwhile
    form.dispatchEvent(new Event("autosave:hold")); hold.forEach((x) => { x.disabled = true; }); song.disabled = true; addEventListener("beforeunload", stay);
    const body = () => { const fd = new FormData(); fd.append("choice", "own"); fd.append("file", f, f.name); return fd; };
    const r = await postAgain(location.href, body, say, en ? "Adding your song… please wait" : "កំពុងបញ្ចូលចម្រៀង… សូមរង់ចាំ", (x) => { fill.style.width = Math.round(x * 100) + "%"; }, "x-autosave");
    removeEventListener("beforeunload", stay);
    if (r.j && r.j.ok) return location.reload();
    hold.forEach((x) => { x.disabled = false; }); song.disabled = false; song.value = ""; bar.hidden = true; fill.style.width = "0"; box.classList.remove("picked");
    $("[data-song-name]", box).textContent = en ? "Choose a song file" : "ជ្រើសឯកសារចម្រៀង";
    say((r.j && r.j.error) || (r.status === 413 ? first : en ? "The song was not added: the connection was lost. Please try again." : "មិនទាន់បានបញ្ចូលទេ៖ ដាច់ការតភ្ជាប់។ សូមព្យាយាមម្តងទៀត។"));
  });
  // ---- short videos: pick a file, trim it in a dialog (two handles, 30 s at most), cut it on the device, upload ----
  // Cutting plays the chosen part into a canvas (at most 1280 px) and records that with MediaRecorder: MP4 (H.264)
  // where the browser can, else WebM. The clip keeps its sound (owner 2026-12-27; js/vid.js plays it muted at first): the video's
  // sound goes through Web Audio, to the speakers while the part is previewed, only into the recording while it is cut.
  const vin = $("#videoInput"), dlg = $("#trimDlg");
  if (vin && dlg && window.PHOTO) {
    const P = window.PHOTO, MAXS = 30, MINS = 1;
    const vid = $("#trimVid"), bar = $("#trimBar"), selEl = $("#trimSel"), head = $("#trimHead"), hA = $("#trimA"), hB = $("#trimB");
    const timeEl = $("#trimTime"), msg = $("#trimMsg"), prog = $(".trim-prog", dlg), go = $("#trimGo"), play = $("#trimPlay");
    let file = null, url = "", dur = 0, a = 0, b = 0, busy = false, stopPrev = null;
    const fmt = (t) => { t = Math.max(0, t); const m = Math.floor(t / 60), x = (t % 60).toFixed(1); return m + ":" + (x < 10 ? "0" : "") + x; };
    const MIME_SND = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus"];
    const mimeSnd = () => MIME_SND.find((m) => MediaRecorder.isTypeSupported(m)) || "";
    // the video's sound: made at the first press (a browser gives no sound before one); null = it can't, the clip is then silent
    let snd = null;
    async function sound() {
      try {
        if (!snd) {
          const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
          const ctx = new AC(); await Promise.race([ctx.resume(), new Promise((ok) => setTimeout(ok, 900))]);
          if (ctx.state !== "running") { ctx.close().catch(() => {}); return null; }
          const src = ctx.createMediaElementSource(vid), out = ctx.createGain(), ear = ctx.createAnalyser(); ear.fftSize = 1024;
          src.connect(out); out.connect(ctx.destination); src.connect(ear); snd = { ctx, src, out, ear, buf: new Uint8Array(1024) };
        } else if (snd.ctx.state !== "running") await Promise.race([snd.ctx.resume(), new Promise((ok) => setTimeout(ok, 900))]);
        vid.muted = false; return snd.ctx.state === "running" ? snd : null;
      } catch { return null; }
    }
    const mime = () => ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]
      .find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m));
    // the whole video kept (owner 2026-12-22: "I didn't cut, why does it say cut?"): it is only made lighter, so say that
    const whole = () => dur > 0 && a < 0.05 && b > dur - 0.05;
    function words() {
      if (!P.tSlim) return;
      const w = whole(), t = $("#trimDlgT"); if (t) t.textContent = w ? P.tSlim : P.tCut;
      if (!busy) { const sv = go.querySelector("svg"); go.textContent = " " + (w ? P.goSlim : P.goCut); if (sv) go.prepend(sv); }
    }
    function draw() {
      words();
      const W = bar.clientWidth, pa = dur ? a / dur : 0, pb = dur ? b / dur : 1;
      hA.style.left = pa * 100 + "%"; hB.style.left = pb * 100 + "%";
      selEl.style.left = pa * 100 + "%"; selEl.style.width = (pb - pa) * 100 + "%";
      timeEl.textContent = fmt(a) + " – " + fmt(b) + "  (" + (b - a).toFixed(1) + " " + P.vSec + ")";
      if (W) head.style.left = (dur ? vid.currentTime / dur : 0) * 100 + "%";
    }
    function seek(t) { try { vid.currentTime = Math.max(0, Math.min(dur, t)); } catch {} }
    // drag a handle: the other end follows when the part would grow past 30 s or shrink under 1 s
    function dragger(h, which) {
      h.addEventListener("pointerdown", (e) => {
        if (busy) return;
        e.preventDefault(); h.setPointerCapture(e.pointerId); if (stopPrev) stopPrev();
        const move = (ev) => {
          const r = bar.getBoundingClientRect(), t = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * dur;
          if (which === "a") { a = Math.min(t, dur - MINS); if (b - a > MAXS) b = a + MAXS; if (b - a < MINS) b = Math.min(dur, a + MINS); seek(a); }
          else { b = Math.max(t, MINS); if (b - a > MAXS) a = b - MAXS; if (b - a < MINS) a = Math.max(0, b - MINS); seek(b); }
          draw();
        };
        const up = () => { h.removeEventListener("pointermove", move); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up); };
        h.addEventListener("pointermove", move); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up);
      });
      h.addEventListener("keydown", (e) => { // arrow keys move a handle by 0.5 s
        const d = e.key === "ArrowLeft" ? -0.5 : e.key === "ArrowRight" ? 0.5 : 0; if (!d || busy) return;
        e.preventDefault();
        if (which === "a") { a = Math.max(0, Math.min(b - MINS, a + d)); if (b - a > MAXS) b = a + MAXS; seek(a); }
        else { b = Math.min(dur, Math.max(a + MINS, b + d)); if (b - a > MAXS) a = b - MAXS; seek(b); }
        draw();
      });
    }
    dragger(hA, "a"); dragger(hB, "b");
    // a row of small frames along the timeline, from a second copy of the video so the preview isn't disturbed
    async function thumbs() {
      const box = $("#trimThumbs"); box.innerHTML = "";
      const n = Math.max(4, Math.min(10, Math.round(bar.clientWidth / 56))), v = document.createElement("video");
      v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
      await new Promise((ok) => { v.onloadeddata = ok; v.onerror = ok; setTimeout(ok, 6000); });
      for (let i = 0; i < n; i++) {
        if (!dlg.open || v.src !== url) return;
        await new Promise((ok) => { v.onseeked = ok; try { v.currentTime = (i + 0.5) / n * dur; } catch { ok(); } setTimeout(ok, 2500); });
        const c = document.createElement("canvas"), k = 64 / (v.videoHeight || 64); c.width = Math.round((v.videoWidth || 64) * k); c.height = 64;
        try { c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); } catch {}
        box.appendChild(c);
      }
      v.removeAttribute("src"); v.load();
    }
    function reset() {
      busy = false; go.disabled = false; play.disabled = false; prog.hidden = true; $("i", prog).style.width = "0"; msg.hidden = true;
      if (stopPrev) stopPrev();
    }
    function close() { reset(); try { vid.pause(); } catch {} vid.removeAttribute("src"); vid.load(); if (url) URL.revokeObjectURL(url); url = ""; file = null; vin.value = ""; if (dlg.open) dlg.close(); }
    $("[data-trimclose]", dlg).addEventListener("click", () => { if (!busy) close(); });
    dlg.addEventListener("cancel", (e) => { if (busy) e.preventDefault(); else close(); });

    vin.addEventListener("change", async () => {
      const f = (vin.files || [])[0];
      if (!f) return;
      if (!mime() || !HTMLCanvasElement.prototype.captureStream) { window.appAlert(P.vNo); vin.value = ""; return; }
      file = f; url = URL.createObjectURL(f);
      vid.src = url;
      const ok = await new Promise((res) => { vid.onloadedmetadata = () => res(true); vid.onerror = () => res(false); setTimeout(() => res(false), 15000); });
      if (!ok || !isFinite(vid.duration) || !vid.videoWidth) { window.appAlert(P.vBad); close(); return; }
      dur = vid.duration; a = 0; b = Math.min(dur, MAXS);
      reset(); dlg.showModal(); draw(); seek(0.05); thumbs();
    });
    vid.addEventListener("timeupdate", draw);

    // play only the chosen part, then stop at its end
    play.addEventListener("click", async () => {
      if (busy) return;
      if (stopPrev) return stopPrev();
      const s = await sound(); if (busy || stopPrev) return; if (s) s.out.gain.value = 1;
      seek(a); vid.play().catch(() => {});
      let raf = 0;
      const tick = () => { draw(); if (vid.currentTime >= b - 0.03 || vid.paused) return stopPrev(); raf = requestAnimationFrame(tick); };
      stopPrev = () => { cancelAnimationFrame(raf); vid.pause(); stopPrev = null; };
      raf = requestAnimationFrame(tick);
    });

    // cut: play the part into a canvas and record it; a frame from the start becomes the poster
    go.addEventListener("click", async () => {
      if (busy) return;
      if (stopPrev) stopPrev();
      busy = true; go.disabled = true; play.disabled = true; prog.hidden = false; msg.hidden = false; msg.textContent = whole() && P.vSlim ? P.vSlim : P.vCut;
      const s = mimeSnd() ? await sound() : null; if (s) s.out.gain.value = 0; // not from the speakers while it is cut
      const k = Math.min(1, 1280 / Math.max(vid.videoWidth, vid.videoHeight));
      const c = document.createElement("canvas"); c.width = Math.round(vid.videoWidth * k / 2) * 2; c.height = Math.round(vid.videoHeight * k / 2) * 2;
      const ctx = c.getContext("2d"), type = (s && mimeSnd()) || mime();
      await new Promise((ok) => { vid.onseeked = ok; seek(a); setTimeout(ok, 3000); });
      ctx.drawImage(vid, 0, 0, c.width, c.height);
      const poster = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.82));
      const stream = c.captureStream(30), dest = s && s.ctx.createMediaStreamDestination(); let heard = false; // heard: there really is sound in it
      if (dest) { s.src.connect(dest); dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t)); }
      const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 2500000, audioBitsPerSecond: 128000 }), parts = [];
      rec.ondataavailable = (e) => { if (e.data && e.data.size) parts.push(e.data); };
      const stopped = new Promise((ok) => { rec.onstop = ok; });
      let raf = 0, vfc = 0;
      const paint = () => {
        ctx.drawImage(vid, 0, 0, c.width, c.height);
        if (s && !heard) { s.ear.getByteTimeDomainData(s.buf); heard = s.buf.some((x) => Math.abs(x - 128) > 2); }
        $("i", prog).style.width = Math.round(Math.min(1, (vid.currentTime - a) / (b - a)) * 100) + "%";
        if (vid.currentTime >= b || vid.ended) { vid.pause(); if (rec.state === "recording") rec.stop(); return; }
        if (vid.requestVideoFrameCallback) vfc = vid.requestVideoFrameCallback(paint); else raf = requestAnimationFrame(paint);
      };
      rec.start(500);
      await vid.play().catch(() => {});
      paint();
      const guard = setTimeout(() => { vid.pause(); if (rec.state === "recording") rec.stop(); }, (b - a + 4) * 1000);
      await stopped; clearTimeout(guard); cancelAnimationFrame(raf); if (vfc && vid.cancelVideoFrameCallback) vid.cancelVideoFrameCallback(vfc);
      stream.getTracks().forEach((t) => t.stop()); if (dest) try { s.src.disconnect(dest); } catch {}
      const isMp4 = /mp4/.test(type), blob = new Blob(parts, { type: isMp4 ? "video/mp4" : "video/webm" });
      if (blob.size > 25 * 1024 * 1024) { window.appAlert(P.vBig); reset(); return; }
      // upload the cut clip, its poster and its length
      msg.textContent = P.vUp; $("i", prog).style.width = "0";
      const fd = new FormData();
      fd.append("video", blob, "clip" + (isMp4 ? ".mp4" : ".webm"));
      if (poster) fd.append("poster", poster, "poster.jpg");
      fd.append("dur", (b - a).toFixed(2)); if (heard) fd.append("snd", "1");
      const xhr = new XMLHttpRequest();
      xhr.open("POST", P.url + "/video");
      xhr.upload.onprogress = (ev) => { if (ev.lengthComputable) $("i", prog).style.width = Math.round((ev.loaded / ev.total) * 100) + "%"; };
      xhr.onload = () => { let j = {}; try { j = JSON.parse(xhr.responseText); } catch {} if (!j.ok) { window.appAlert(j.error || "Upload failed"); reset(); return; } busy = false; close(); location.reload(); };
      xhr.onerror = () => { window.appAlert("Upload failed"); reset(); };
      xhr.send(fd);
    });
  }
  // Photo buttons (move, cover, portrait, delete): taps are sent one after another and the page reloads after the last
  // one. (Each tap used to reload by itself, which cut off the next quick tap; with no signal a tap was lost silently.)
  let phLine = Promise.resolve(), phLeft = 0, phGone = false; const phBusy = new Set();
  function photoDo(sub, data, b) {
    const again = data.action === "left" || data.action === "right", key = sub + JSON.stringify(data), card = b.closest(".ph");
    if (phGone || (!again && phBusy.has(key))) return; // the same button twice counts once, except the arrows
    phBusy.add(key); phLeft++; if (card) card.style.opacity = ".55";
    phLine = phLine.then(async () => {
      let ok = false;
      try { ok = (await fetch(window.PHOTO.url + sub, { method: "POST", headers: { Accept: "application/json" }, keepalive: true, body: new URLSearchParams(data) })).ok; } catch {}
      phLeft--; phBusy.delete(key); if (card) card.style.opacity = "";
      if (!ok) phFail = true; else phDone = true;
      if (phLeft) return;
      const fail = phFail, done = phDone; phFail = phDone = false;
      if (fail) await window.appAlert(document.documentElement.lang === "en" ? "Couldn't save the change. Please check your internet and try again." : "មិនអាចរក្សាទុកការផ្លាស់ប្ដូរបានទេ។ សូមពិនិត្យអ៊ីនធឺណិត ហើយព្យាយាមម្ដងទៀត។");
      if (done && !phLeft) { phGone = true; location.reload(); }
    });
  }
  let phFail = false, phDone = false;
  window.addEventListener("pageshow", (e) => { if (e.persisted) phGone = false; });
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-vdel]");
    if (!b || !window.PHOTO || !await window.appAsk(window.PHOTO.confirmVDel, { danger: true, ok: document.documentElement.lang === "en" ? "Delete" : "លុប" })) return;
    photoDo("/video/delete", { src: b.dataset.vdel }, b);
  });
  function resize(file, max, quality) {
    return new Promise((resolve, reject) => {
      if (!/^image\//.test(file.type)) return reject();
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        let { width: w, height: h } = img;
        const s = Math.min(1, max / Math.max(w, h));
        w = Math.round(w * s); h = Math.round(h * s);
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        c.getContext("2d").drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        // WebP is about a third smaller; Safari can't encode it and hands back PNG, so fall back to JPEG
        c.toBlob((b) => (b && b.type === "image/webp" ? resolve(b) : c.toBlob((j) => (j ? resolve(j) : reject()), "image/jpeg", quality)), "image/webp", quality);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(); };
      img.src = url;
    });
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-ph]");
    if (!b || !window.PHOTO) return;
    if (b.dataset.ph === "delete" && !await window.appAsk(window.PHOTO.confirmDel, { danger: true, ok: document.documentElement.lang === "en" ? "Delete" : "លុប" })) return;
    photoDo("/action", { action: b.dataset.ph, url: b.dataset.url }, b);
  });

  // ---- photo focus point (Photos > move button): drag the ring onto the faces; previews show square, portrait, wide ----
  (function () {
    const dlg = $("#posDlg");
    if (!dlg || !window.PHOTO) return;
    const stage = $("#posStage"), img = $("#posImg"), ring = $("#posRing"), prevs = dlg.querySelectorAll(".pv img");
    let url = "", x = 50, y = 50, drag = false;
    const show = () => {
      ring.style.left = x + "%"; ring.style.top = y + "%";
      prevs.forEach((p) => { p.style.objectPosition = x + "% " + y + "%"; });
    };
    const at = (e) => {
      const r = img.getBoundingClientRect(), t = e.touches ? e.touches[0] : e;
      x = Math.round(Math.max(0, Math.min(100, ((t.clientX - r.left) / r.width) * 100)) * 10) / 10;
      y = Math.round(Math.max(0, Math.min(100, ((t.clientY - r.top) / r.height) * 100)) * 10) / 10;
      show();
    };
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-phpos]");
      if (!b) return;
      url = b.dataset.phpos; x = b.dataset.x === "" || isNaN(b.dataset.x) ? 50 : Number(b.dataset.x); y = b.dataset.y === "" || isNaN(b.dataset.y) ? 22 : Number(b.dataset.y); // 0 is a real position (the top)
      img.src = url; prevs.forEach((p) => { p.src = url; });
      show(); dlg.showModal();
    });
    stage.addEventListener("pointerdown", (e) => { drag = true; stage.setPointerCapture(e.pointerId); at(e); e.preventDefault(); });
    stage.addEventListener("pointermove", (e) => { if (drag) at(e); });
    stage.addEventListener("pointerup", () => { drag = false; });
    stage.addEventListener("pointercancel", () => { drag = false; });
    const save = async (reset) => {
      const body = new URLSearchParams(reset ? { url, reset: "1" } : { url, x, y });
      const r = await fetch(window.PHOTO.url + "/pos", { method: "POST", headers: { Accept: "application/json" }, body }).catch(() => null);
      if (r && r.ok) location.reload(); else toast(document.documentElement.lang === "en" ? "Couldn't save, try again" : "មិនអាចរក្សាទុកបាន សូមព្យាយាមម្ដងទៀត");
    };
    dlg.addEventListener("click", (e) => {
      if (e.target.closest("[data-posclose]") || e.target === dlg) dlg.close();
      else if (e.target.closest("[data-possave]")) save(false);
      else if (e.target.closest("[data-posreset]")) save(true);
    });
  })();

  // ---- share page ----
  const tmpl = $("#tmpl");
  function message(row) {
    const t = row.dataset.proc && $("#tmplP") ? $("#tmplP") : tmpl; // procession guests get their own message
    // a guest's own message (guest list > Edit message) wins
    return (row.dataset.msg || (t ? t.value : "{link}")).replace(/\{name\}/g, row.dataset.guest).replace(/\{link\}/g, row.dataset.link);
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-send]");
    if (!b) return;
    const row = b.closest("[data-guest]");
    const msg = message(row);
    const kind = b.dataset.send;
    if (kind === "copy") { linkReady(row.dataset.link); return copy(msg); }
    if (kind === "tg") { // Telegram refuses links that are too long: cut the message at a line / word so the link fits
      const base = "https://t.me/share/url?url=" + encodeURIComponent(row.dataset.link + (document.documentElement.dataset.tgMark || "")), fits = (s) => (base + "&text=" + encodeURIComponent(s)).length <= 3900;
      let t = msg.split(row.dataset.link).join("").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
      if (!fits(t)) { const ls = t.split("\n"); while (ls.length > 1 && !fits(ls.join("\n") + "…")) ls.pop(); t = ls.join("\n"); while (t && !fits(t + "…")) t = t.slice(0, t.lastIndexOf(" ") > 0 ? t.lastIndexOf(" ") : t.length - 20); t = t ? t.trim() + "…" : ""; }
      return window.open(t ? base + "&text=" + encodeURIComponent(t) : base, "_blank");
    }
    if (kind === "sms") return (location.href = "sms:" + b.dataset.phone.replace(/[^0-9+]/g, "") + "?&body=" + encodeURIComponent(msg));
    await linkReady(row.dataset.link);
    const r = await shareRich({ text: msg, url: row.dataset.link }); // message + guest link only, so the app shows the link preview (attaching the picture made apps drop the link)
    if (r === false) copy(msg);
  });
  const ca = $("#copyAll");
  if (ca) ca.addEventListener("click", () => copy($$("[data-guest]").map(message).join("\n\n")));

  // ---- PWA: service worker + install prompt ----
  // Not inside the Android/iOS app wrapper (WebView), which is already an app.
  const inApp = document.body.classList.contains("in-app");
  const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if ("serviceWorker" in navigator && !inApp && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
  }
  const banner = $("#pwaBanner");
  const iosSheet = $("#pwaIos");
  const DISMISS = "ki_pwa_dismissed";
  const dismissed = () => { try { return Date.now() - Number(localStorage.getItem(DISMISS) || 0) < 14 * 86400000; } catch { return false; } };
  const remember = () => { try { localStorage.setItem(DISMISS, String(Date.now())); } catch {} };
  const ua = navigator.userAgent;
  const isIos = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isIosSafari = isIos && /safari/i.test(ua) && !/crios|fxios|edgios|fban|fbav|instagram|line\//i.test(ua);
  let deferred = null;

  function showInstall() {
    $$("[data-install-row]").forEach((r) => (r.hidden = false));
    if (banner && !banner.hasAttribute("data-off") && !dismissed()) setTimeout(() => (banner.hidden = false), 2500);
  }
  if (!inApp && !standalone) {
    window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; showInstall(); });
    if (isIosSafari) showInstall();
  }
  window.addEventListener("appinstalled", () => {
    deferred = null;
    if (banner) banner.hidden = true;
    $$("[data-install-row]").forEach((r) => (r.hidden = true));
  });
  document.addEventListener("click", async (e) => {
    if (e.target.closest("[data-install]")) {
      e.preventDefault();
      if (deferred) {
        deferred.prompt();
        const choice = await deferred.userChoice.catch(() => ({}));
        deferred = null;
        if (banner) banner.hidden = true;
        if (choice.outcome === "dismissed") remember();
      } else if (isIos && iosSheet) {
        if (banner) banner.hidden = true;
        iosSheet.hidden = false;
      }
      return;
    }
    if (e.target.closest("[data-install-close]") || (iosSheet && e.target === iosSheet)) {
      if (banner) banner.hidden = true;
      if (iosSheet) iosSheet.hidden = true;
      remember();
    }
  });
})();

// Help tour: tooltips that point at the main buttons of a page, one after another.
// Shown by itself the first time, and toggled with the ? button next to the language switch.
(function () {
  const cfg = window.KI_TOUR;
  const btn = document.getElementById("helpBtn");
  if (!cfg || !cfg.steps || !cfg.steps.length) { if (btn) btn.hidden = true; return; }
  const KEY = "ki-tour-" + cfg.id;
  const store = { get() { try { return localStorage.getItem(KEY); } catch { return "1"; } }, set() { try { localStorage.setItem(KEY, "1"); } catch {} } };
  let i = -1, ring, tip;

  function build() {
    ring = document.createElement("div"); ring.className = "tour-ring";
    tip = document.createElement("div"); tip.className = "tour-tip"; tip.setAttribute("role", "dialog");
    document.body.append(ring, tip);
    tip.addEventListener("click", (e) => {
      const a = e.target.closest("[data-t]"); if (!a) return;
      a.dataset.t === "next" ? go(i + 1) : stop();
    });
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true });
  }
  function place() {
    if (i < 0) return;
    const el = document.querySelector(cfg.steps[i].sel); if (!el) return;
    const r = el.getBoundingClientRect(), pad = 8;
    Object.assign(ring.style, { left: r.left - pad + "px", top: r.top - pad + "px", width: r.width + pad * 2 + "px", height: r.height + pad * 2 + "px",
      borderRadius: Math.min(r.height / 2 + pad, 26) + "px" });
    const tw = Math.min(320, window.innerWidth - 24);
    tip.style.width = tw + "px";
    tip.style.left = Math.max(12, Math.min(r.left + r.width / 2 - tw / 2, window.innerWidth - tw - 12)) + "px";
    const below = r.bottom + pad + 14 + tip.offsetHeight < window.innerHeight || r.top < tip.offsetHeight + 40;
    tip.style.top = (below ? r.bottom + pad + 12 : r.top - pad - 12 - tip.offsetHeight) + "px";
    tip.classList.toggle("up", !below);
    const ax = Math.max(18, Math.min(r.left + r.width / 2 - parseFloat(tip.style.left), tw - 18));
    tip.style.setProperty("--ax", ax + "px");
  }
  function go(n) {
    if (n >= cfg.steps.length) return stop();
    const s = cfg.steps[n], el = document.querySelector(s.sel);
    if (!el) return go(n + 1);
    if (!ring) build();
    i = n;
    const last = n === cfg.steps.length - 1, Lb = cfg.labels || {};
    tip.innerHTML = `<b></b><p></p><div class="tour-foot"><small>${n + 1} / ${cfg.steps.length}</small>${last ? "" : `<button type="button" class="tour-skip" data-t="skip"></button>`}<button type="button" class="btn small" data-t="next"></button></div>`;
    tip.querySelector("b").textContent = s.title;
    tip.querySelector("p").textContent = s.text;
    if (!last) tip.querySelector(".tour-skip").textContent = Lb.skip || "Skip";
    tip.querySelector("[data-t=next]").textContent = last ? (Lb.done || "Got it") : (Lb.next || "Next");
    document.body.classList.add("touring");
    ring.hidden = tip.hidden = false;
    tip.classList.remove("show"); ring.classList.remove("show");
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => { place(); ring.classList.add("show"); tip.classList.add("show"); }, 380);
    if (btn) btn.setAttribute("aria-pressed", "true");
  }
  function stop() {
    i = -1; store.set();
    if (ring) { ring.hidden = tip.hidden = true; }
    document.body.classList.remove("touring");
    if (btn) btn.setAttribute("aria-pressed", "false");
  }
  if (btn) btn.addEventListener("click", () => (i >= 0 ? stop() : go(0)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && i >= 0) stop(); });
  if (!store.get() && !window.KI_TOUR_OFF) setTimeout(() => go(0), 600);
})();

// Editor autosave: forms with data-autosave save themselves a moment after each change,
// then reload the phone preview. "Next" still submits normally (saves and moves on).
(function () {
  const forms = document.querySelectorAll("form[data-autosave]");
  if (!forms.length) return;
  const en = document.documentElement.lang === "en";
  const T = { saving: en ? "Saving…" : "កំពុងរក្សាទុក…", fail: en ? "Not saved yet. Press Next to save." : "មិនទាន់បានរក្សាទុក។ ចុច បន្ទាប់ ដើម្បីរក្សាទុក។" };
  forms.forEach((form) => {
    const st = form.querySelector("[data-as-status]");
    let timer = null, busy = false, again = false, dirty = false;
    const show = (msg, cls) => { if (st) { st.textContent = msg; st.className = "as-status " + (cls || ""); } };
    async function save() {
      if (busy) { again = true; return; }
      busy = true; dirty = false; show(T.saving, "busy");
      form.dispatchEvent(new Event("autosave:before"));
      const fd = new FormData(form);
      for (const [k, v] of [...fd.entries()]) if (v instanceof File) fd.delete(k); // files go with Next
      const multipart = (form.enctype || "").includes("multipart");
      try {
        const r = await fetch(form.action || location.href, {
          method: "POST", credentials: "same-origin", keepalive: true, headers: { "x-autosave": "1", ...(multipart ? {} : { "content-type": "application/x-www-form-urlencoded" }) },
          body: multipart ? fd : new URLSearchParams(fd),
        });
        const j = (r.headers.get("content-type") || "").includes("json") ? await r.json() : null;
        if (j && j.ok) {
          show("✓ " + j.msg, "ok");
          const f = document.getElementById("pvFrame");
          if (f && !form.hasAttribute("data-noreload")) {
            try { f.contentWindow.location.reload(); } catch { f.src = f.src; } // the letter reopens at this page's section
          }
        } else show(T.fail, "err");
      } catch { show(T.fail, "err"); }
      busy = false;
      if (again) { again = false; save(); }
    }
    const later = (ms) => { dirty = true; clearTimeout(timer); timer = setTimeout(save, ms); };
    form.addEventListener("input", (e) => { if (e.target.type !== "file") later(900); });
    form.addEventListener("change", (e) => { if (e.target.type !== "file") later(300); });
    form.addEventListener("click", (e) => { if (e.target.closest("[data-move],[data-rm],[data-add]")) later(400); });
    form.addEventListener("submit", () => { clearTimeout(timer); dirty = false; });
    form.addEventListener("autosave:hold", () => { clearTimeout(timer); dirty = false; again = false; });
    window.addEventListener("pagehide", () => { if (dirty) { clearTimeout(timer); save(); } });
  });
})();

// --stick-top: height of whatever is pinned at the top (top bar, and the menu bar on desktop),
// so sticky items like the step bar sit right under it.
(function () {
  const set = () => {
    let h = 0;
    document.querySelectorAll(".topbar, .tabbar").forEach((el) => {
      const cs = getComputedStyle(el);
      if (cs.position === "sticky" && cs.top !== "auto" && parseFloat(cs.bottom) !== 0) h = Math.max(h, el.getBoundingClientRect().bottom > 0 ? parseFloat(cs.top) + el.offsetHeight : 0);
    });
    const tb = document.querySelector(".topbar");
    if (tb) h = Math.max(h, tb.offsetHeight);
    document.documentElement.style.setProperty("--stick-top", h + "px");
  };
  set(); addEventListener("resize", set);
})();

// Help button (header, next to chat): a short tour of the page, off until tapped. Each step circles a control
// (data-hint-at inside a card with data-hint, or the card itself) and a dark text box points to it; Next / Done.
(function () {
  var b = document.getElementById("hintToggle"); if (!b) return;
  var steps = function () { return [].slice.call(document.querySelectorAll("[data-hint]")).map(function (c) {
    var t = c.dataset.hintAt && c.querySelector(c.dataset.hintAt); return { el: t && t.offsetParent ? t : c, text: c.dataset.hint };
  }).filter(function (s) { return s.el.offsetParent; }); };
  // the ? opens the help guide at this page's entry; the page's own tips start from there (?tips=1)
  var hasTips = steps().length > 0;
  var ring, box, list = [], n = 0, T = window.HINT_T || { next: "Next", done: "Done" };
  function place() {
    var s = list[n]; if (!s) return;
    var r = s.el.getBoundingClientRect(), small = r.width < 90 && r.height < 90, pad = 8;
    if (small) { var d = Math.max(r.width, r.height) + pad * 2; ring.style.cssText = "left:" + (r.left + r.width / 2 - d / 2) + "px;top:" + (r.top + r.height / 2 - d / 2) + "px;width:" + d + "px;height:" + d + "px;border-radius:50%"; }
    else ring.style.cssText = "left:" + (r.left - pad) + "px;top:" + (r.top - pad) + "px;width:" + (r.width + pad * 2) + "px;height:" + (r.height + pad * 2) + "px;border-radius:10px";
    var rr = ring.getBoundingClientRect(), below = rr.bottom + 160 < innerHeight, bw = Math.min(320, innerWidth - 24);
    var cx = rr.left + rr.width / 2, left = Math.max(12, Math.min(innerWidth - bw - 12, cx - bw / 2));
    box.style.cssText = "width:" + bw + "px;left:" + left + "px;" + (below ? "top:" + (rr.bottom + 14) + "px" : "bottom:" + (innerHeight - rr.top + 14) + "px");
    box.className = "hint-box " + (below ? "below" : "above"); box.style.setProperty("--ax", (cx - left) + "px");
    box.querySelector(".hb-t").textContent = s.text;
    box.querySelector(".hb-n").textContent = list.length > 1 ? (n + 1) + " / " + list.length : "";
    box.querySelector(".hb-next").textContent = n < list.length - 1 ? T.next : T.done;
  }
  function go(i) {
    n = i; if (n >= list.length) return stop();
    list[n].el.scrollIntoView({ block: "center", behavior: "smooth" });
    setTimeout(place, 380);
  }
  function stop() { if (ring) { ring.remove(); box.remove(); ring = box = null; } b.classList.remove("on"); b.setAttribute("aria-pressed", "false"); removeEventListener("resize", place); removeEventListener("scroll", place, true); }
  function start() {
    list = steps(); if (!list.length) return;
    ring = document.createElement("div"); ring.className = "hint-ring";
    box = document.createElement("div"); box.className = "hint-box"; box.setAttribute("role", "dialog");
    box.innerHTML = '<p class="hb-t"></p><div class="hb-row"><small class="hb-n"></small><button type="button" class="hb-x">×</button><button type="button" class="btn small hb-next"></button></div>';
    document.body.append(ring, box);
    box.querySelector(".hb-next").onclick = function () { go(n + 1); }; box.querySelector(".hb-x").onclick = stop;
    ring.onclick = stop;
    b.classList.add("on"); b.setAttribute("aria-pressed", "true");
    addEventListener("resize", place); addEventListener("scroll", place, true);
    go(0);
  }
  b.addEventListener("click", function () {
    if (ring) return stop();
    var m = location.pathname.match(/\/dashboard\/events\/(\d+)/), here = location.pathname + location.search.replace(/[?&]tips=1/, "");
    location.href = "/dashboard/help?" + (m ? "e=" + m[1] + "&" : "") + "from=" + encodeURIComponent(here) + (hasTips ? "&t=1" : "") + "&k=" + (m ? ((location.pathname.match(/\/dashboard\/events\/\d+\/?(?:edit\/)?([a-z]*)/) || [])[1] || "publish") : /\/dashboard\/new/.test(location.pathname) ? "new" : "");
  });
  if (hasTips && /[?&]tips=1/.test(location.search)) setTimeout(start, 700);
  addEventListener("keydown", function (e) { if (e.key === "Escape" && ring) stop(); });
})();

// Jump to field: the invitation preview's pencils open an editor page at #f-<part>; scroll there and light up its card
// for a moment (no focus, so a phone keyboard doesn't pop up).
(function () {
  const FIELD = {
    "f-names": "[name=name1_km]", "f-parents": "[name=p1_father]", "f-text": "textarea[name=text_km]", "f-date": "[name=date]",
    "f-thanks": "[name=thank_km]:not([type=hidden])", "f-schedule": "#rows", "f-venue": "[name=venue_name]", "f-contacts": "#crow",
    "f-photos": "#upBox,.photo-grid", "f-videos": "[name=videos]", "f-rsvp": "[name=rsvp_enabled]", "f-wishes": "[name=wishes_enabled]",
    "f-countdown": "[name=countdown_enabled]", "f-gifts": "#grows",
  };
  const go = () => {
    const sel = FIELD[location.hash.slice(1)]; if (!sel) return;
    const el = document.querySelector(sel); if (!el) return;
    const box = el.closest(".f, .sw, label") || el; // the field's own row (a whole card can be taller than the screen)
    box.scrollIntoView({ behavior: "smooth", block: "center" });
    box.classList.remove("jump-hl"); void box.offsetWidth; box.classList.add("jump-hl");
    setTimeout(() => box.classList.remove("jump-hl"), 2200);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(go, 150)); else setTimeout(go, 150);
  addEventListener("hashchange", go);
})();

// The phone preview beside the editor follows the part being changed (owner 2026-12-29: "on desktop, scroll to the place I edit so I can
// see it live"): the field tapped or typed in, or the card in the middle while the form is scrolled; again after each save redraws it.
(function () {
  const f = document.getElementById("pvFrame"); if (!f) return;
  const MAP = [
    [/^(headline|name[12]_|name_|mono)/, "#s-home"], [/^p[12]_/, "[data-sec=parents]"], [/^host/, "[data-sec=hosts]"], [/^(text_|dress|outfit)/, "[data-sec=message]"], [/^(date|time|lunar)/, "#s-date"], [/^thank/, "[data-sec=thanks]"],
    [/^(schedule|s_|prog|row)/, "#s-schedule"], [/^(venue|map)/, "#s-venue"], [/^(contact|c_)/, "[data-sec=contacts]"], [/^(gift|g_|bank|qr)/, "#s-gifts"], [/^rsvp/, "#rsvp"], [/^wish/, "#s-wishes"], [/^countdown/, "#s-countdown"], [/^(videos?|yt)/, "[data-sec=video]"], [/^proc/, "[data-sec=procession]"], [/^(photo1|photo2|couple)/, "[data-sec=couple]"], [/^(hero|cover)/, "#s-home"], [/^gallery/, "#s-gallery"],
  ];
  const HASH = { "f-names": "#s-home", "f-parents": "[data-sec=parents]", "f-text": "[data-sec=message]", "f-date": "#s-date", "f-thanks": "[data-sec=thanks]", "f-schedule": "#s-schedule", "f-venue": "#s-venue", "f-contacts": "[data-sec=contacts]", "f-photos": "#s-gallery", "f-videos": "[data-sec=video]", "f-rsvp": "#rsvp", "f-wishes": "#s-wishes", "f-countdown": "#s-countdown", "f-gifts": "#s-gifts" };
  const of = (el) => { const n = el && el.getAttribute && (el.getAttribute("name") || ""); if (n) for (const [re, s] of MAP) if (re.test(n)) return s;
    const c = el && el.closest && el.closest("#rows,#crow,#grows,#upBox,.photo-grid"); return c ? { rows: "#s-schedule", crow: "[data-sec=contacts]", grows: "#s-gifts" }[c.id] || "#s-gallery" : ""; };
  let now = HASH[location.hash.slice(1)] || "", held = 0, sure = 0;
  const go = (smooth) => {
    if (!now || !f.getClientRects().length) return;
    try { const d = f.contentDocument, w = f.contentWindow, e = d.querySelector(now) || d.querySelector(now === "#s-gallery" ? "[data-sec=gallery]" : now === "#s-date" ? "[data-sec=date]" : now === "#s-home" ? ".hero" : "x-none"); if (!e || !e.getClientRects().length) return;
      const r = e.getBoundingClientRect(), H = w.innerHeight; w.scrollTo({ top: Math.max(0, now === "#s-home" ? 0 : r.height < H - 40 ? w.scrollY + r.top - (H - r.height) / 2 : w.scrollY + r.top - 16), behavior: smooth ? "smooth" : "instant" }); } catch {}
  };
  const pick = (el) => { const s = of(el); if (!s) return; held = Date.now(); if (s !== now) { now = s; go(true); clearTimeout(sure); sure = setTimeout(() => go(false), 650); } };
  ["focusin", "input", "click"].forEach((n) => document.addEventListener(n, (e) => { if (e.target.closest && e.target.closest("form")) pick(e.target.closest("label") && !e.target.name ? e.target.closest("label").querySelector("[name]") || e.target : e.target); }));
  f.addEventListener("load", () => { go(false); setTimeout(() => go(false), 700); });
  addEventListener("hashchange", () => { const s = HASH[location.hash.slice(1)]; if (s) { now = s; held = Date.now(); go(true); } });
  let t; addEventListener("scroll", () => { clearTimeout(t); t = setTimeout(() => { // scrolling the form: the field nearest the middle
    if (Date.now() - held < 1200) return; let best = "", far = 1e9; document.querySelectorAll("form [name]:not([type=hidden])").forEach((i) => { const r = i.getBoundingClientRect(), s = r.height && of(i), y = Math.abs(r.top + r.height / 2 - innerHeight / 2); if (s && y < far) { far = y; best = s; } });
    if (best && best !== now && far < innerHeight / 2) { now = best; go(true); } }, 160); }, { passive: true });
})();

// Back to preview: an editor page opened from the preview's edit button (?from=/i/<slug>…) turns its Next button into
// "Save and back to preview", also after photo uploads and other reloads of the same invitation's editor pages.
(function () {
  const m = location.pathname.match(/^\/dashboard\/events\/(\d+)\/edit\//);
  let pb = null;
  try {
    const from = new URLSearchParams(location.search).get("from");
    if (m && from && /^\/i\/[\w-]+/.test(from) && !from.startsWith("//")) sessionStorage.setItem("peBack", JSON.stringify({ ev: m[1], url: from }));
    pb = JSON.parse(sessionStorage.getItem("peBack") || "null");
    if (!m) { sessionStorage.removeItem("peBack"); return; } // left the editor another way: Next works as usual
  } catch { return; }
  if (!pb || pb.ev !== m[1]) return;
  const en = document.documentElement.lang === "en";
  const label = en ? "Save and back to preview" : "រក្សាទុក ហើយត្រឡប់ទៅមើល";
  document.querySelectorAll(".save-bar .btn.big").forEach((b) => {
    if (b.tagName === "A") b.href = pb.url; else b.value = pb.url;
    b.innerHTML = '<span aria-hidden="true">‹</span> ' + label;
  });
})();
