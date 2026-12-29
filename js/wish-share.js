// Sharing a wish letter: the words of the wish go with its link, not the link alone (owner 2026-12-29). Used on the letter's own page (.wl-shr) and on its
// page in the dashboard ([data-wish-share]); data-text = the words (src/wishletters.js shareText), data-url = the link.
//   Telegram, WhatsApp and other apps get words + link by themselves. Facebook and Messenger take only a link from a website, so the
//   words are copied first and the person pastes them there; the dialog says so.
(function () {
  "use strict";
  var km = document.documentElement.lang !== "en", L = function (k, e) { return km ? k : e; }, ua = navigator.userAgent, android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));
  var svg = function (box, col, d) { return '<svg viewBox="' + box + '" aria-hidden="true"><path fill="' + col + '" d="' + d + '"/></svg>'; };
  var IC = {
    fb: svg("0 0 24 24", "#1877f2", "M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"),
    ms: svg("0 0 512 512", "#0866ff", "M256.55 8C116.52 8 8 110.34 8 248.57c0 72.3 29.71 134.78 78.07 177.94 8.35 7.51 6.63 11.86 8.05 58.23A19.92 19.92 0 0 0 122 502.31c52.91-23.3 53.59-25.14 62.56-22.7C337.85 521.8 504 423.7 504 248.57 504 110.34 396.59 8 256.55 8zm149.24 185.13l-73 115.57a37.37 37.37 0 0 1-53.91 9.93l-58.08-43.47a15 15 0 0 0-18 0l-78.37 59.44c-10.46 7.93-24.16-4.6-17.11-15.67l73-115.57a37.36 37.36 0 0 1 53.91-9.93l58.06 43.46a15 15 0 0 0 18 0l78.41-59.38c10.44-7.98 24.14 4.54 17.09 15.62z"),
    tg: svg("0 0 496 512", "#229ED9", "M248 8C111 8 0 119 0 256s111 248 248 248 248-111 248-248S385 8 248 8z").replace("</svg>", '<path fill="#fff" d="M363 176.7c-3.7 39.2-19.9 134.4-28.1 178.3-3.5 18.6-10.3 24.8-16.9 25.4-14.4 1.3-25.3-9.5-39.3-18.7-21.8-14.3-34.2-23.2-55.3-37.2-24.5-16.1-8.6-25 5.3-39.5 3.7-3.8 67.1-61.5 68.3-66.7.2-.7.3-3.1-1.2-4.4s-3.6-.8-5.1-.5q-3.3.7-104.6 69.1-14.8 10.2-26.9 9.9c-8.9-.2-25.9-5-38.6-9.1-15.5-5-27.9-7.7-26.8-16.3q.8-6.7 18.5-13.7 108.4-47.2 144.6-62.3c68.9-28.6 83.2-33.6 92.5-33.8 2.1 0 6.6.5 9.6 2.9a10.5 10.5 0 0 1 3.5 6.7 43.8 43.8 0 0 1 .5 9.4z"/></svg>'),
    wa: svg("0 0 448 512", "#25d366", "M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"),
    more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>'
  };
  // read from the letter itself: one saved earlier has the name and the heading in the button's own words
  function onPage() {
    var t = function (p) { var e = document.querySelector('.wl [data-p="' + p + '"]'); if (!e || e.hidden) return ""; return ((e.querySelector(":scope>span:not(.en)") || e).textContent || "").replace(/[\u2060\u200b]/g, "").trim(); }, from = t("from");
    return [["text", "thank", "adda", "addb", "addc"].map(t).filter(Boolean).join("\n"), t("deal"), from && "\u2014 " + from].filter(Boolean).join("\n\n");
  }
  // at once, inside the tap: opening the app afterwards never comes before the copy
  function copy(s) {
    var a = document.activeElement, t = document.createElement("textarea"), ok = false; t.value = s; t.readOnly = true; t.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px"; (box || document.body).append(t); t.select(); t.setSelectionRange(0, s.length);
    try { ok = document.execCommand("copy"); } catch (e) {} t.remove(); if (a && a.focus) a.focus();
    if (!ok && navigator.clipboard) { navigator.clipboard.writeText(s).catch(function () {}); ok = true; } return ok;
  }
  // Telegram writes its "url" first and the text under it, so the whole message goes as the url: the link stays last. It refuses
  // addresses over about 4,000 characters: the wish is cut at a word, the link always stays
  function telegram(text, url) {
    var to = function (s) { return "https://t.me/share/url?url=" + encodeURIComponent(s ? s + "\n" + url : url); }, ok = function (s) { return to(s).length <= 3900; }, t = Array.from(text), end = "";
    if (ok(text)) return to(text);
    var k = text.lastIndexOf("\n\n\u2014 "); if (k > 0) { end = text.slice(k); t = Array.from(text.slice(0, k)); } // who sends it stays too
    while (t.length && !ok(t.join("") + "\u2026" + end)) t.length -= Math.min(10, t.length); return to(t.join("").replace(/\s+\S*$/, "") + "\u2026" + end);
  }
  var box = null, CSS = ".wsh{border:0;padding:0;margin:auto auto 0;width:min(460px,100%);max-width:none;max-height:92dvh;overflow:auto;border-radius:20px 20px 0 0;background:#fff;color:#1d1d22;font:400 15px/1.6 system-ui,'Kantumruy Pro',Battambang,sans-serif;text-align:left}@media(min-width:600px){.wsh{margin:auto;border-radius:20px}}.wsh::backdrop{background:rgba(0,0,0,.55)}.wsh *{box-sizing:border-box}.wsh form{padding:16px 16px calc(16px + env(safe-area-inset-bottom))}.wsh h2{margin:0 40px 10px 0;font:700 17px/1.5 inherit;font-family:inherit;color:inherit}.wsh .x{position:absolute;right:8px;top:8px;width:44px;height:44px;border:0;background:none;font-size:26px;line-height:1;color:#666;cursor:pointer}.wsh pre{margin:0 0 12px;padding:10px 12px;max-height:20dvh;overflow:auto;border-radius:12px;background:#f4f4f6;font:inherit;font-size:14px;white-space:pre-wrap;overflow-wrap:anywhere}.wsh .lk{display:block;margin:-4px 0 12px;padding:10px 12px;border:1px solid #c9dcfb;border-radius:12px;background:#eaf2fe;color:#0b57c2;font-weight:600;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all}.wsh .g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.wsh .g>*{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:76px;padding:8px 4px;border:1px solid #e3e3e8;border-radius:14px;background:#fff;color:inherit;font:600 13px/1.4 inherit;font-family:inherit;text-align:center;text-decoration:none;cursor:pointer}.wsh svg{width:28px;height:28px;flex:none}.wsh p{margin:12px 0 0;font-size:13.5px;color:#55555e}.wsh p.nt{margin:0 0 12px;padding:8px 12px;border-radius:10px;background:#fff4d6;color:#5c4300;font-weight:600}.wsh p.ok{color:#137a3d;font-weight:600}.wsh :focus-visible{outline:3px solid #1877f2;outline-offset:1px}";
  // o (wish-quick.js): note = a line above the buttons, used() at the first copy or share, closed() when the window closes
  function open(text, url, o) {
    o = o || {};
    var full = text ? text + "\n" + url : url, note = L("Facebook និង Messenger៖ យើងចម្លងសារឱ្យ។ ពេលបើកហើយ ចុចឱ្យជាប់ រួចចុច Paste (បិទភ្ជាប់)។", "Facebook and Messenger: we copy the message for you. When it opens, press and hold, then Paste.");
    if (!window.HTMLDialogElement) { copy(full); return navigator.share ? navigator.share({ text: full }).catch(function () {}) : alert(L("បានចម្លងសារ និងតំណ", "Message and link copied")); }
    if (!document.getElementById("wshCss")) { var st = document.createElement("style"); st.id = "wshCss"; st.textContent = CSS; document.head.append(st); }
    box = document.createElement("dialog"); box.className = "wsh"; box.setAttribute("aria-labelledby", "wshT");
    var a = function (k, name, href) { return '<a data-k="' + k + '" target="_blank" rel="noopener" href="' + href + '">' + IC[k] + name + "</a>"; }, b = function (k, name) { return '<button type="button" data-k="' + k + '">' + IC[k] + name + "</button>"; };
    box.innerHTML = '<form method="dialog"><h2 id="wshT">' + L("ចែករំលែកសារ និងតំណ", "Share the message and link") + '</h2><button class="x" value="x" aria-label="' + L("បិទ", "Close") + '">\u00d7</button><pre></pre><b class="lk"></b>' + (o.note ? '<p class="nt">' + o.note + "</p>" : "") + '<div class="g">'
      + a("fb", "Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url))
      + a("ms", "Messenger", ios ? "fb-messenger://share/?link=" + encodeURIComponent(url) : "https://www.facebook.com/messages/")
      + a("tg", "Telegram", telegram(text, url).replace(/&/g, "&amp;")) + a("wa", "WhatsApp", "https://wa.me/?text=" + encodeURIComponent(full)) + (navigator.share ? b("more", L("កម្មវិធីផ្សេង", "Other apps")) : "") + b("copy", L("ចម្លង", "Copy"))
      + '</div><p role="status">' + note + "</p></form>";
    var pre = box.querySelector("pre"); pre.textContent = text; pre.hidden = !text; box.querySelector(".lk").textContent = url; // the whole link, always in sight under the words
    var p = box.querySelector("[role=status]"), said = function (t) { p.className = "ok"; p.textContent = t; }, me = box;
    me.addEventListener("close", function () { me.remove(); if (box === me) box = null; if (o.closed) o.closed(); });
    me.addEventListener("click", function (e) {
      e.stopPropagation(); if (e.target === me) return me.close(); var k = e.target.closest("[data-k]"); if (!k) return; k = k.dataset.k; if (o.used) o.used();
      if (k === "copy") return void (copy(full) && said(L("បានចម្លងសារ និងតំណ", "Message and link copied")));
      // one text with the link in it: apps given the two apart often keep only one of them
      if (k === "more") { e.preventDefault(); return void navigator.share({ text: full }).then(function () { me.close(); }, function () {}); }
      if (k === "fb" || k === "ms") { if (copy(full)) said(L("បានចម្លងហើយ។ ចុចឱ្យជាប់ រួច Paste នៅទីនោះ។", "Copied. Press and hold there, then Paste.")); }
      if (k === "ms" && android) { e.preventDefault(); location.href = "intent://threads#Intent;scheme=fb-messenger;package=com.facebook.orca;S.browser_fallback_url=" + encodeURIComponent("https://play.google.com/store/apps/details?id=com.facebook.orca") + ";end"; }
      if (k === "ms" && ios) { e.preventDefault(); location.href = e.target.closest("a").href; }
    });
    document.body.append(me); me.showModal();
  }
  window.wishShare = open;
  // before the button's own older click (letters already out keep the scripts they were saved with)
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".wl-shr,[data-wish-share]"); if (!b || !b.dataset.url) return;
    e.preventDefault(); e.stopImmediatePropagation(); open((b.classList.contains("wl-shr") && onPage()) || b.dataset.text || "", b.dataset.url);
  }, true);
})();
