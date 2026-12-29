// The song can't be loaded from anywhere (its file is missing, the Space or CDN and this server both failed): the occasion's
// default song plays instead of silence. The pages' own fallbacks (src/space.js, src/cdn.js) go first and get 0.7 s for it.
// In its own file so that published copies get it too (src/snapshot.js live()). data-song: address without its first slash,
// so that the CDN's rewriting leaves it on this server.
(function () {
  var me = document.currentScript, a = document.getElementById("music"), f = document.getElementById("musicFull"), usedFull = false;
  if (!me || !a) return;
  var list = [me.getAttribute("data-song") || "", "audio/canon-in-d-piano.m4a"].filter(function (u, i, l) { return u && l.indexOf(u) === i; });
  function dead(el) { return !!el.error || el.networkState === 3; }
  function next(el) { while (list.length) { var u = "/" + list.shift(); if ((el.src || "").indexOf(u) < 0) return u; } return ""; }
  function give(el, src) {
    if (!src) return;
    var on = !el.paused, b = document.getElementById("musicBtn"); // on: the guest was meant to hear it now
    if (b) el.addEventListener("playing", function () { b.classList.add("playing"); });
    el.loop = true; el.src = src;
    if (on) { var p = el.play(); if (p && p.catch) p.catch(function () {}); }
  }
  function check(el) {
    if (!dead(el)) return;
    if (el === a) {
      if (f && !usedFull && !dead(f)) { usedFull = true; return give(a, f.src); } // only the 20-second start is missing: the whole song
      give(a, next(a));
    } else if (!f.paused && (a.paused || a.ended)) give(f, next(f)); // it broke while playing (before that, js/invite.js repeats the start)
  }
  document.addEventListener("error", function (e) { var t = e.target; if (t && (t === a || t === f)) setTimeout(function () { check(t); }, 700); }, true);
  if (dead(a)) setTimeout(function () { check(a); }, 700);
})();
