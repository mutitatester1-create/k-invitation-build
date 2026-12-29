// FRANGIPANI TIDE (views/invite/tide-*.ejs, public/css/tpl-tide.css): the beach cover, the wave of the opening and the lively letter.
//   cover: the names are fitted to the sand, then one wave washes over them and leaves them written (td-play; td-still without motion).
//   opening (invite.js "coveropen"): the words leave, a big wave rolls up over the screen (td-in), the letter is shown under it and the
//   wave runs on out of sight (td-out). Skip, reduced motion and weak Android phones: a short fade (td-quick).
//   letter: foam laps at the top of each part, shells lie in its corners, frangipani drift down the page; all of it stops when hidden.
(function () {
  var B = document.body; if (!B.classList.contains("layout-tide")) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, rec = new URLSearchParams(location.search).has("rec"), embed = B.classList.contains("embed");
  var lite = /Android/i.test(navigator.userAgent) && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
  var cover = document.getElementById("cover"), main = document.querySelector("main.inv-card"); if (!main) return;
  var all = function (r, s) { return r ? [].slice.call(r.querySelectorAll(s)) : []; };
  var V = (getComputedStyle(B).getPropertyValue("--k-fl").match(/\?v=(\d+)/) || [])[1] || "", K = (getComputedStyle(B).getPropertyValue("--k-fl").match(/fl-(\d)-/) || [])[1] || "0";
  var src = function (f) { return "/img/tide/" + f + ".webp" + (V ? "?v=" + V : ""); };
  function fonts(f) { f(); addEventListener("load", f); addEventListener("resize", f); if (document.fonts) { document.fonts.ready.then(function () { setTimeout(f, 30); }); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { setTimeout(f, 30); }); } }
  // text made smaller, step by step, until ok() says it fits
  function shrink(el, name, ok, min) { var k = 1; el.style.setProperty(name, 1); while (k > (min || .3) && !ok()) { k -= .03; el.style.setProperty(name, k.toFixed(2)); } return k; }
  function clear(ns) { ns.forEach(function (n) { n.style.fontSize = ""; all(n, "[style]").forEach(function (x) { x.style.fontSize = ""; }); }); }
  // a name breaks between its words only: every word is one piece
  function words(root) { all(root, "*").concat(root).forEach(function (e) { [].slice.call(e.childNodes).forEach(function (t) { if (t.nodeType !== 3 || !/\S\s+\S/.test(t.data)) return; var f = document.createDocumentFragment(); t.data.split(/(\s+)/).forEach(function (w) { if (!w.trim()) return f.append(w); var b = document.createElement("span"); b.className = "w"; b.textContent = w; f.append(b); }); t.replaceWith(f); }); }); }
  function widest(n) { var g = document.createRange(); g.selectNodeContents(n); return g.getBoundingClientRect().width / (n.getBoundingClientRect().width / n.offsetWidth || 1); }
  // names on one line each, or on two when that keeps them clearly larger
  function names(box, ns, width, fits) {
    function run(two) { box.classList.toggle("two", two); clear(ns); return shrink(box, "--k", function () { return (!fits || fits()) && ns.every(function (n) { return widest(n) <= width() + .5; }); }, .2); }
    var one = run(false), two = one < .8 ? run(true) : 0; if (two < one * 1.12) run(false);
  }

  // ---- the cover ----
  if (cover && cover.classList.contains("cover-tide")) {
    try { history.scrollRestoration = "manual"; } catch (e) {} scrollTo(0, 0);
    var C = cover.classList, wr = cover.querySelector(".td-write"), cn = all(wr, ".c-names>span"), G = cover.querySelector(".td-board"), gs = G.querySelector("strong");
    if (lite) C.add("td-lite");
    words(gs); cn.forEach(words);
    fonts(function () {
      names(wr, cn, function () { return wr.clientWidth; }, function () { var b = wr.getBoundingClientRect(); return wr.scrollHeight <= wr.clientHeight + 1 && cn.every(function (n) { var g = document.createRange(); g.selectNodeContents(n); var r = g.getBoundingClientRect(); return r.top >= b.top - 1 && r.bottom <= b.bottom + 1; }); });
      gs.style.fontSize = ""; var fs = parseFloat(getComputedStyle(gs).fontSize), n = 0;
      while (n++ < 30 && fs > 10 && (G.scrollHeight > G.clientHeight + 1 || all(gs, ".w").some(function (w) { return w.offsetWidth > gs.clientWidth + .5; }))) { fs *= .95; gs.style.fontSize = fs + "px"; }
    });
    // the wave writes the names once the page has its fonts (at most after 1.2 s)
    if (reduce || rec || embed) C.add("td-still"); else { var go = function () { C.add("td-play"); }; if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 1200); })]).then(go); else go(); }
    cover.addEventListener("coveropen", function (e) {
      e.preventDefault();
      var show = e.detail, over = false, T = [];
      function at(ms, f) { T.push(setTimeout(f, ms)); }
      function done() { if (over) return; over = true; T.forEach(clearTimeout); C.add("v2"); setTimeout(function () { cover.remove(); }, 600); }
      function calm() { if (over) return; T.forEach(clearTimeout); C.add("v1", "td-quick"); show(); done(); }
      cover.querySelector(".cv-skip").addEventListener("click", function (x) { x.stopPropagation(); calm(); });
      scrollTo(0, 0); C.add("v1");
      if (reduce || lite) return at(250, calm);
      at(220, function () { C.add("td-in"); });
      at(1500, function () { C.add("td-out"); show(); });
      at(3100, done);
    });
  }

  // ---- the first page: the names as large as they fit ----
  var W = main.querySelector(".td-words"), ns = all(W, ".n");
  ns.forEach(words); if (W) fonts(function () { var h = W.querySelector("h1.names"); names(h, ns, function () { return W.clientWidth; }); });

  // ---- the letter: foam at the top of each part, shells in its corners ----
  function el(tag, c) { var d = document.createElement(tag); d.className = c; d.setAttribute("aria-hidden", "true"); return d; }
  function img(f, c) { var i = el("img", c); i.alt = ""; i.loading = "lazy"; i.src = src(f); return i; }
  var n = 0;
  all(main, ":scope>section:not(.hero)").forEach(function (s) {
    if (s.offsetParent === null && getComputedStyle(s).display === "none") return;
    s.classList.add("td-shore"); var f = el("i", "td-fm"); f.append(el("i", ""), el("i", "")); s.prepend(f);
    if (n % 2 === 0) s.append(img("shell-" + [3, 0, 6, 1, 5, 2, 8, 4][n / 2 % 8], "td-sh " + (n % 4 ? "b" : "a")));
    n++;
  });
  var fm = all(main, ".td-fm");

  // ---- frangipani drifting down the page ----
  var drift = null;
  if (!reduce && !rec && !embed && !lite) {
    drift = el("div", "td-drift");
    [[8, 1, 3, 0], [26, .8, -4, 1], [47, 1.15, 5, 2], [68, .9, -3, 4], [86, 1, 4, 0], [36, .75, -5, 3]].forEach(function (p, i) { var m = img("fl-" + K + "-" + p[3], ""); m.loading = "eager"; m.style.cssText = "--x:" + p[0] + ";--s:" + p[1] + ";--d:" + p[2] + ";--i:" + i; drift.append(m); });
    B.append(drift);
  }
  if (!("IntersectionObserver" in window)) return;
  // what is off the screen stands still
  var io = new IntersectionObserver(function (es) { es.forEach(function (x) { x.target.classList.toggle("td-off", !x.isIntersecting); }); }, { rootMargin: "80px 0px" });
  fm.forEach(function (f) { io.observe(f); }); var top = main.querySelector(".td-top"); if (top) io.observe(top);
  if (drift) { var hero = main.querySelector("section.hero"); document.addEventListener("visibilitychange", function () { drift.classList.toggle("td-off", document.hidden); }); if (hero) new IntersectionObserver(function (e) { drift.style.opacity = e[e.length - 1].intersectionRatio > .6 ? "0" : ""; }, { threshold: [0, .6, 1] }).observe(hero); }
})();
