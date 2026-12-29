// "Download video with sound" on the last page of a wish letter made without an account (views/site/wish-done.ejs, src/quickvideo.js):
// connect Telegram, then the video is made and sent there; this page follows it.
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); }, T = JSON.parse($("wvJ").textContent), b = $("wvB"), st = $("wvS"), dlg = $("wvD"), url = T.base + "/video", timer = 0, waiting = 0, went = false, old = 0;
  var km = document.documentElement.lang !== "en", num = function (n) { return km ? String(n).replace(/\d/g, function (c) { return "០១២៣៤៥៦៧៨៩"[c]; }) : String(n); };
  function say(t, p) { st.hidden = !t; st.firstChild.textContent = t + (p ? " " + num(p) + "%" : ""); st.lastChild.style.display = p == null ? "none" : ""; st.lastChild.firstChild.style.width = (p || 0) + "%"; }
  function close() { if (dlg.open) dlg.close(); }
  function show(j) {
    // asked again after one was sent: "sent" of the time before does not count
    if (j.state === "sent" && !(waiting && j.at === old)) { waiting = 0; close(); say(T.sent); b.hidden = false; b.lastChild.textContent = " " + T.again; b.classList.add("ghost"); old = j.at; return; }
    if (j.state === "making") { waiting = 0; close(); say(T.making, j.progress || 0); b.hidden = true; return next(); }
    if (j.state === "failed" && !waiting) { say(T.failed); b.hidden = false; return; }
    if (waiting && Date.now() - waiting < 30 * 60e3) next(); else { waiting = 0; say(""); } // the link is good for half an hour
  }
  function next() { clearTimeout(timer); timer = setTimeout(function () { fetch(url, { cache: "no-store", credentials: "same-origin" }).then(function (r) { return r.json(); }).then(show, next); }, 2500); }
  b.addEventListener("click", function () {
    b.disabled = true;
    fetch(url, { method: "POST", credentials: "same-origin" }).then(function (r) { return r.json(); }).then(function (j) {
      b.disabled = false; if (!j.ok) return say(j.error || T.net); if (j.state === "making") return show(j);
      $("wvG").href = j.link; $("wvQ").innerHTML = j.qr; old = j.at || 0; if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); waiting = Date.now(); went = false; next(); // also for a QR scanned with another phone
    }).catch(function () { b.disabled = false; say(T.net); });
  });
  $("wvG").addEventListener("click", function () { went = true; say(T.wait); $("wvP").textContent = T.wait; next(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.closest("[data-x]")) dlg.close(); });
  dlg.addEventListener("close", function () { if (waiting && !went) { waiting = 0; clearTimeout(timer); } });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && (waiting || b.hidden)) { clearTimeout(timer); fetch(url, { cache: "no-store", credentials: "same-origin" }).then(function (r) { return r.json(); }).then(show, next); } });
  if (T.vs.state !== "none") show(T.vs);
})();
