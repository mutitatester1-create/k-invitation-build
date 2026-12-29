// LIVE3D templates only (views/invite/live3d.ejs):
//  cover: the cover picture slowly zooms in (CSS); a tap anywhere or a swipe up opens
//  opening: the red curtains close over the cover (0.75 s), the hall is put behind them, then they part (1.9 s)
//  the letter fades in over the hall
(function () {
  var root = document.getElementById("l3d"), body = document.body;
  if (!root || !body.classList.contains("layout-live3d")) return;
  var cover = document.getElementById("cover"), btn = document.getElementById("openBtn");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, started = false;
  function open() {
    if (started) return; started = true;
    if (reduce) { body.classList.add("l3d-hall-on"); return; }
    body.classList.add("l3d-close");
    setTimeout(function () { body.classList.add("l3d-hall-on"); body.classList.add("l3d-part"); }, 850);
  }
  if (btn) btn.addEventListener("click", open, true); // invite.js's own opening (letter, music) runs too
  if (cover && btn) {
    var y0 = null;
    cover.addEventListener("click", function (e) { if (!e.target.closest("a,button,input,#musicBtn")) btn.click(); });
    cover.addEventListener("touchstart", function (e) { y0 = e.touches[0] ? e.touches[0].clientY : null; }, { passive: true });
    cover.addEventListener("touchend", function (e) { var t = e.changedTouches[0]; if (y0 !== null && t && y0 - t.clientY > 40) btn.click(); y0 = null; }, { passive: true });
  }
  if (!cover) body.classList.add("l3d-hall-on"); // no cover (preview jump): straight to the hall
})();
