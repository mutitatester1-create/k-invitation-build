// POP-UP STORYBOOK (views/invite/popup-cover.ejs, public/css/tpl-popup.css): the opening, and the little paper scenes that
// stand up between the letter's sections as the guest scrolls.
//   opening (invite.js "coveropen"): pu-go the label leaves, pu-lift the cover swings back, pu-fill the page grows to the whole
//   screen, pu-pop the paper world stands up (each piece has its own delay in the CSS), pu-fly the view flies through the arch.
(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, Q = new URLSearchParams(location.search), rec = Q.has("rec");
  var cover = document.getElementById("cover");
  if (cover && cover.classList.contains("cover-popup")) cover.addEventListener("coveropen", function (e) {
    e.preventDefault();
    var done = e.detail, over = false, timers = [], C = cover.classList;
    function at(f, ms) { timers.push(setTimeout(f, ms)); }
    function finish(fast) {
      if (over) return; over = true; timers.forEach(clearTimeout);
      C.add("pu-out"); done(); // the letter is under the glow
      setTimeout(function () { cover.remove(); }, fast ? 700 : 1100);
    }
    cover.querySelector(".pu-skip").addEventListener("click", function (x) { x.stopPropagation(); finish(true); });
    if (reduce || rec) { C.add("pu-calm", "pu-pop"); return at(finish, rec ? 2600 : 1500); }
    C.add("pu-go");
    at(function () { C.add("pu-lift"); }, 350);
    at(function () { C.add("pu-fill"); }, 1200);
    at(function () { C.add("pu-pop"); }, 1380);
    at(function () { C.add("pu-fly"); }, 5900);
    at(finish, 6950);
  });

  // ---- paper scenes between sections: folded flat on the page, they stand up as they rise on the screen and fold again when
  // the guest scrolls back; near pieces move a little more than far ones ----
  var main = document.querySelector(".layout-popup main.inv-card"); if (!main || document.body.classList.contains("embed")) return;
  var v = (document.body.dataset.pu || "1"), after = { "s-date": "pond", "s-schedule": "elephants", "s-gallery": "pond" }, scenes = [];
  function pic(n, c) { var i = new Image(); i.src = "/img/popup/" + n + ".webp?v=" + v; i.className = c; i.alt = ""; i.loading = "lazy"; return i; }
  Object.keys(after).forEach(function (id) {
    var s = document.getElementById(id); if (!s || !s.nextElementSibling) return;
    var box = document.createElement("div"); box.className = "pu-strip"; box.setAttribute("aria-hidden", "true");
    box.appendChild(pic("cloud", "st-cl a")); box.appendChild(pic("cloud", "st-cl b")); box.appendChild(pic(after[id], "st-main")); box.appendChild(pic("bird", "st-bird"));
    s.after(box); scenes.push(box);
  });
  if (reduce || rec) { scenes.forEach(function (b) { b.style.setProperty("--p", 1); }); return; }
  var live = new Set(), tick = 0;
  function draw() {
    tick = 0; var H = innerHeight;
    live.forEach(function (b) { var r = b.getBoundingClientRect(), p = (H * .98 - r.bottom + r.height * .55) / (H * .34); b.style.setProperty("--p", Math.max(0, Math.min(1, p)).toFixed(3)); });
  }
  function ask() { if (live.size && !tick) tick = requestAnimationFrame(draw); }
  if (!("IntersectionObserver" in window)) { scenes.forEach(function (b) { b.style.setProperty("--p", 1); }); return; }
  var io = new IntersectionObserver(function (es) { es.forEach(function (x) { x.isIntersecting ? live.add(x.target) : live.delete(x.target); x.target.classList.toggle("on", x.isIntersecting); }); ask(); }, { rootMargin: "80px 0px" });
  scenes.forEach(function (b) { io.observe(b); }); addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
})();
