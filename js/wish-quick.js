// The Share button of a wish letter made without an account (/wish/<token>, src/quickwish.js): the letter goes online, then the share
// window opens (wish-share.js). The first copy or share closes the editing; closing that window then shows the finished page.
// Download (owner 2026-12-30): the pictures are made on this phone (wish-png.js) and the video with sound on a page of its own; neither closes the editing.
(function () {
  "use strict";
  var b = document.getElementById("wlDone"), base = b.dataset.base, km = document.documentElement.lang !== "en", locked = false;
  addEventListener("pageshow", function (e) { if (e.persisted) location.reload(); }); // back from another page: it may be closed by now
  function done() { location.replace(base); }
  function say(t) { var n = document.getElementById("wlSay"); n.textContent = t; n.hidden = !t; }
  var dl = document.getElementById("wlDl");
  if (dl) dl.addEventListener("click", function (e) {
    e.stopPropagation(); say("");
    window.wishPreview({ url: null, name: "k-invitation-" + dl.dataset.name, shapes: (document.body.classList.contains("has-doc") ? ["wide"] : []).concat(["story", "portrait", "post"]), back: dl, sound: dl.dataset.video && function () {
      dl.disabled = true; // the engine opens the letter's own page, so it goes online first
      fetch(base + "/post", { method: "POST", credentials: "same-origin" }).then(function (r) { return r.json(); }).then(function (j) { dl.disabled = false; if (j.locked) return done(); if (!j.ok) return say(j.error || ""); location.href = base + "?video=1"; })
        .catch(function () { dl.disabled = false; say(km ? "បណ្តាញមានបញ្ហា សូមព្យាយាមម្តងទៀត" : "Connection problem, please try again"); });
    } });
  });
  b.addEventListener("click", function () {
    b.disabled = true; say("");
    // the link's picture first, so Facebook never keeps one from before the last change; never longer than 6 s
    var pic = window.__ogCheck ? Promise.race([window.__ogCheck(), new Promise(function (ok) { setTimeout(ok, 6000); })]) : Promise.resolve();
    pic.then(function () { return fetch(base + "/post", { method: "POST", credentials: "same-origin" }); }).then(function (r) { return r.json(); }).then(function (j) {
      b.disabled = false; if (j.locked) return done(); if (!j.ok) return say(j.error || "");
      window.wishShare(j.text, b.dataset.url, { note: km ? "ក្រោយចម្លង ឬចែករំលែក សារនេះកែលែងបានទៀត។ ចង់កែ សូមបិទផ្ទាំងនេះសិន។" : "After you copy or share it, this letter can't be changed any more. To change it, close this first.",
        used: function () { if (locked) return; locked = true; fetch(base + "/done", { method: "POST", credentials: "same-origin", keepalive: true }); document.querySelectorAll(".wl-pens").forEach(function (e) { e.remove(); }); },
        closed: function () { if (locked) done(); } });
    }).catch(function () { b.disabled = false; say(km ? "បណ្តាញមានបញ្ហា សូមព្យាយាមម្តងទៀត" : "Connection problem, please try again"); });
  });
})();
