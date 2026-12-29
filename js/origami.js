// ORIGAMI CRANES (views/invite/origami-*.ejs, public/css/tpl-origami.css, src/origami.js): the folding show on the cover, the big sheet
// that unfolds into the letter, and the paper that moves in the letter.
//   cover: o1 the folded square lands, o1b / o1c it unfolds (right half, top half), st2 ... st5 it folds into a crane, o3 the crane flies
//   off and the flock comes in with the ribbon, o4 the ring of fans opens on the photo, o5 the date, the guest and Open.
//   Open (invite.js "coveropen"): x1 the big folded sheet lands, x2 / x3 it unfolds, x4 it fills the screen, and the letter (the same
//   creased sheet) is under it. Skip, reduced motion and recordings: everything at once, a short fade.
//   letter: every section unfolds from its top crease as it comes into view, paper lilies at the edges open while the guest scrolls,
//   small cranes glide across behind the words.
(function () {
  var B = document.body; if (!B.classList.contains("layout-origami")) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, rec = new URLSearchParams(location.search).has("rec"), embed = B.classList.contains("embed");
  var lite = /Android/i.test(navigator.userAgent) && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
  var cover = document.getElementById("cover"), main = document.querySelector("main.inv-card");
  var all = function (r, s) { return r ? [].slice.call(r.querySelectorAll(s)) : []; };
  function fonts(f) { f(); addEventListener("load", f); addEventListener("resize", f); if (document.fonts) { document.fonts.ready.then(function () { setTimeout(f, 30); }); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { setTimeout(f, 30); }); } }
  // the names on a ribbon: one line, as large as fits the ribbon's flat middle; two lines (a taller ribbon) when one would be too small
  function ribbon(bn) {
    var rib = bn && bn.querySelector(".og-rib"), h = rib && rib.querySelector(".c-names"); if (!h) return;
    var ns = all(h, ":scope>span:not(.amp)"); bn.classList.toggle("both", !!h.querySelector(".en"));
    // every name's own lines must sit inside the ribbon's flat middle (measured as drawn: Khmer marks above and below count)
    function fits() { var c = getComputedStyle(rib), w = rib.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), r = rib.getBoundingClientRect(), side = r.width * .11;
      return h.scrollWidth <= w + 1 && ns.every(function (n) { var x = document.createRange(); x.selectNodeContents(n); var b = x.getBoundingClientRect(); return b.left >= r.left + side && b.right <= r.right - side && b.top >= r.top && b.bottom <= r.bottom; }); }
    function run(two) { bn.classList.toggle("two", two); var k = 1; h.style.setProperty("--k", 1); while (k > .3 && !fits()) { k -= .03; h.style.setProperty("--k", k.toFixed(2)); } return k; }
    var one = run(false); if (one < .62 && ns.length > 1) { var two = run(true); if (two < one * 1.15) run(false); }
  }

  // ---- the cover ----
  if (cover && cover.classList.contains("cover-origami")) {
    try { history.scrollRestoration = "manual"; } catch (e) {} scrollTo(0, 0);
    var C = cover.classList, bn = cover.querySelector(".og-bn"), fold = cover.querySelector(".og-fold"), vid = cover.querySelector(".og-ph video"), T0 = [], shown = false;
    var gs = cover.querySelector(".og-tag strong"), tag = cover.querySelector(".og-tag");
    var col = cover.querySelector(".og-col");
    // the whole column fits the screen: the ring of fans gets smaller first (long names in both languages, short screens)
    function fit() { var f = 1; cover.style.setProperty("--fit", 1); var over = function () { var last = col.lastElementChild.getBoundingClientRect(), first = col.firstElementChild.getBoundingClientRect(); return col.scrollHeight > col.clientHeight + 1 || first.top < 0 || last.bottom > innerHeight - 12; };
      col.style.removeProperty("--W");
      while (f > .7 && over()) { f -= .05; cover.style.setProperty("--fit", f.toFixed(2)); }
      // still too tall (long names in both languages on a small phone): everything in the column a little smaller
      for (var z = .97; z > .68 && over(); z -= .03) { col.style.setProperty("--W", "calc(min(100vw, var(--H) * .62, 640px) * " + z.toFixed(2) + ")"); ribbon(bn); } }
    fonts(function () {
      col.style.removeProperty("--W"); ribbon(bn); fit();
      if (gs) { gs.style.fontSize = ""; var fs = parseFloat(getComputedStyle(gs).fontSize), n = 0, c = getComputedStyle(tag), room = function () { return tag.clientHeight - 4; }, wid = function () { return tag.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); };
        while (n++ < 30 && fs > 9 && (gs.offsetHeight > room() || gs.scrollWidth > wid() + 1)) { fs *= .94; gs.style.fontSize = fs + "px"; } }
    });
    function at(ms, f) { T0.push(setTimeout(f, ms)); }
    function play() { if (vid && !rec) { vid.classList.add("on"); var p = vid.play(); if (p && p.catch) p.catch(function () { vid.classList.remove("on"); }); } }
    function ready() { if (shown) return; shown = true; T0.forEach(clearTimeout); C.add("og-sk", "og-now", "o1", "o1b", "o1c", "o3", "o4", "o5"); fold.className = "og-fold st5"; C.remove("og-run"); requestAnimationFrame(function () { requestAnimationFrame(function () { C.remove("og-now"); }); }); play(); }
    cover.querySelector(".og-skip").addEventListener("click", function (x) { x.stopPropagation(); ready(); });
    if (reduce || rec || lite) ready();
    else {
      C.add("og-run");
      // the show starts when its pictures are ready (at most 2.5 s), so the folding is never played on empty boxes
      var pics = all(cover, ".og-fold img, .og-fan, .og-flock img").map(function (i) { return i.decode ? i.decode().catch(function () {}) : 0; }), go0 = false;
      var start = function () { if (go0 || shown) return; go0 = true; window.__ogT0 = performance.now(); run(); };
      Promise.all(pics).then(start); setTimeout(start, 2500);
    }
    function run() {
      at(250, function () { C.add("o1"); });
      at(950, function () { C.add("o1b"); });
      at(1700, function () { C.add("o1c"); });
      [2, 3, 4, 5].forEach(function (n, i) { at(2550 + i * 420, function () { fold.className = "og-fold st" + n; }); });
      at(4300, function () { C.add("o3"); });
      at(5300, function () { C.add("o4"); play(); });
      at(6500, function () { C.add("o5"); C.remove("og-run"); shown = true; });
    }
    cover.addEventListener("coveropen", function (e) {
      e.preventDefault(); if (!shown) ready();
      var show = e.detail, over = false, T = [];
      function go(ms, f) { T.push(setTimeout(f, ms)); }
      function done() { if (over) return; over = true; T.forEach(clearTimeout); show(); unfoldNow(); C.add("x5"); setTimeout(function () { cover.remove(); }, 550); }
      scrollTo(0, 0);
      if (reduce || lite) { C.add("og-now", "x1", "x2", "x3", "x4"); return go(60, done); }
      C.add("x1");
      go(480, function () { C.add("x2"); });
      go(1330, function () { C.add("x3"); });
      go(2180, function () { C.add("x4"); });
      go(3000, done);
    });
  }

  // ---- the letter ----
  if (!main) return;
  fonts(function () { ribbon(main.querySelector(".og-hero .og-bn")); });
  function el(c, html) { var d = document.createElement("i"); d.className = c; d.setAttribute("aria-hidden", "true"); if (html) d.innerHTML = html; return d; }
  var still = reduce || rec || embed || !("IntersectionObserver" in window);
  // small cranes gliding across (the pictures of the cover's flock)
  var flock = all(document, ".og-flock img, .og-cr img").map(function (i) { return i.getAttribute("src"); });
  if (!flock.length) flock = all(main, ".og-cr img").map(function (i) { return i.getAttribute("src"); });
  if (!still && flock.length && !lite) {
    var air = el("og-air"), F = [[14, 44, 19, 0], [46, 34, 24, 7], [72, 52, 27, 15]];
    air.innerHTML = F.map(function (f, i) { return '<i style="--y:' + f[0] + "%;--w:" + f[1] + "px;--d:" + f[2] + "s;--l:" + (-f[3] + 2) + 's"><b><img src="' + flock[(i * 3 + 1) % flock.length] + '" alt=""></b></i>'; }).join("");
    document.body.insertBefore(air, document.body.firstChild);
  }
  // sections that unfold
  var secs = all(main, ":scope>section, :scope>.sec, main>div>section").filter(function (s) { return !s.classList.contains("hero") && s.offsetHeight > 40; });
  // paper lilies at the edges of some sections: [section class, side]
  var lilies = [];
  [["message", "r"], ["countdown", "l"], ["schedule", "r"], ["venue", "l"], ["rsvp", "r"], ["wishes", "l"], ["thanks", "r"], ["thanks", "l"]].forEach(function (w, i) {
    var s = main.querySelector("section." + w[0]); if (!s) return; if (getComputedStyle(s).position === "static") s.style.position = "relative";
    var li = el("og-lily " + w[1]); li.dataset.st = still ? 4 : 1; s.append(li); lilies.push({ el: li, s: s, i: i });
  });
  if (still) return;
  secs.forEach(function (s) { if (getComputedStyle(s).position === "static") s.style.position = "relative"; s.classList.add("og-u", "og-wait"); s.append(el("og-shd")); });
  function unfold(s) { if (!s.classList.contains("og-wait")) return; s.classList.remove("og-wait"); s.classList.add("og-open1"); setTimeout(function () { s.classList.remove("og-open1"); }, 700); }
  function unfoldNow() { var H = innerHeight; secs.forEach(function (s) { if (s.getBoundingClientRect().top < H * .92) unfold(s); }); }
  var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting && (!cover || !document.body.contains(cover))) { unfold(x.target); io.unobserve(x.target); } }); }, { rootMargin: "0px 0px -8% 0px", threshold: .02 });
  secs.forEach(function (s) { io.observe(s); });
  // safety: anything still folded after a while (a missed observer) opens anyway when it is on screen
  addEventListener("scroll", function () { if (!cover || !document.body.contains(cover)) unfoldNow(); }, { passive: true });
  if (!cover) setTimeout(unfoldNow, 200);
  window.__ogUnfold = unfoldNow;
  // the lilies open with the scroll: a bud low on the screen, wide open by the middle
  var tick = 0;
  function draw() {
    tick = 0; var H = innerHeight;
    lilies.forEach(function (L) { var r = L.s.getBoundingClientRect(), p = (H - r.bottom + r.height * .5) / (H * .45), st = Math.max(1, Math.min(4, 1 + Math.floor(p * 4)));
      if (Number(L.el.dataset.st) !== st) { L.el.dataset.st = st; L.el.classList.add("pop"); setTimeout(function () { L.el.classList.remove("pop"); }, 260); } });
  }
  addEventListener("scroll", function () { if (!tick) tick = requestAnimationFrame(draw); }, { passive: true }); draw();
})();
