// STAINED GLASS LIGHT (views/invite/glass-*.ejs, public/css/tpl-glass.css): the opening and what the scroll moves.
//   opening (invite.js "coveropen"): the cover's words leave, a sheet of sunlight runs over the window and its panes light up group by group
//   (gl-lit), the wall warms, the coloured light falls on it; then the two glass doors swing open onto the couple (gl-shut off), petals of
//   glass drift down and the names rise. The window IS the letter's first page: nothing is swapped.
//   Skip, reduced motion and weak Android phones: a short fade to the open window.
//   letter: coloured light patches drift over the paper with the scroll; every section gets glass corners that catch the light when it comes in.
(function () {
  var B = document.body; if (!B.classList.contains("layout-glass")) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, rec = new URLSearchParams(location.search).has("rec"), embed = B.classList.contains("embed");
  var lite = /Android/i.test(navigator.userAgent) && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
  var cover = document.getElementById("cover"), main = document.querySelector("main.inv-card"); if (!main) return;
  var S = main.querySelector(".gl-scene"), W = main.querySelector(".gl-words"), all = function (r, s) { return r ? [].slice.call(r.querySelectorAll(s)) : []; };
  if (!S || !W) return;
  if (lite) S.classList.add("gl-lite");
  function fonts(f) { f(); addEventListener("load", f); addEventListener("resize", f); if (document.fonts) { document.fonts.ready.then(function () { setTimeout(f, 30); }); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { setTimeout(f, 30); }); } }
  // text made smaller, step by step, until ok() says it fits
  function shrink(el, name, ok, min) { var k = 1; el.style.setProperty(name, 1); while (k > (min || .3) && !ok()) { k -= .03; el.style.setProperty(name, k.toFixed(2)); } }
  function clear(ns) { ns.forEach(function (n) { n.style.fontSize = ""; all(n, "[style]").forEach(function (x) { x.style.fontSize = ""; }); }); }
  // a name breaks between its words only: every word is one piece, and .two lets the pieces go on two lines
  function words(root) { all(root, "*").concat(root).forEach(function (e) { [].slice.call(e.childNodes).forEach(function (t) { if (t.nodeType !== 3 || !/\S\s+\S/.test(t.data)) return; var f = document.createDocumentFragment(); t.data.split(/(\s+)/).forEach(function (w) { if (!w.trim()) return f.append(w); var b = document.createElement("span"); b.className = "w"; b.textContent = w; f.append(b); }); t.replaceWith(f); }); }); }
  function widest(n) { var g = document.createRange(); g.selectNodeContents(n); return g.getBoundingClientRect().width / (n.getBoundingClientRect().width / n.offsetWidth || 1); }
  // names on one line, or on two when that keeps them clearly larger; still small: the second language of the title and date gives way
  function names(box, ns, width) {
    function run(two) { box.classList.toggle("two", two); clear(ns); shrink(box, "--k", function () { return box.scrollHeight <= box.clientHeight + 1 && ns.every(function (n) { return widest(n) <= width() + 1; }); }, .2); return Number(box.style.getPropertyValue("--k")); }
    function best() { var one = run(false), two = one < .8 ? run(true) : 0; return two < one * 1.12 ? run(false) : two; }
    box.classList.remove("tight"); if (best() < .5) { box.classList.add("tight"); best(); }
  }

  // ---- the cover ----
  if (cover && cover.classList.contains("cover-glass")) {
    try { history.scrollRestoration = "manual"; } catch (e) {} scrollTo(0, 0);
    var box = cover.querySelector(".cv-names"), cn = all(box, ".c-names>span"), G = cover.querySelector(".cv-guest"), gs = G.querySelector("strong");
    words(gs); cn.forEach(words);
    var hd = cover.querySelector(".c-headline"), win = S.querySelector(".gl-win");
    function inside(a, b) { var g = document.createRange(); g.selectNodeContents(a); var x = g.getBoundingClientRect(), y = b.getBoundingClientRect(), t = y.top + b.clientTop, l = y.left + b.clientLeft; return x.top >= t - .5 && x.bottom <= t + b.clientHeight + .5 && x.left >= l - .5 && x.right <= l + b.clientWidth + .5; }
    fonts(function () {
      // the headline stays above the window: in two languages the English line gives way when it would touch it
      hd.classList.remove("one"); if (hd.getBoundingClientRect().bottom > win.getBoundingClientRect().top - 3) hd.classList.add("one");
      // long names: the window gives up some height (the open window keeps the same size) until the names are clearly readable
      // the guest plaque sits right under the names and never reaches the button; short of room, the window gives way too
      var k = [.5, .46, .42, .38], i = 0, H = Math.max(innerHeight, 560), ob = cover.querySelector("#openBtn");
      function place() { var g = document.createRange(); g.selectNodeContents(box); var c = cover.getBoundingClientRect().top, top = g.getBoundingClientRect().bottom - c + H * .014, h = Math.min(H * .13, ob.getBoundingClientRect().top - c - 8 - top); G.style.top = top + "px"; G.style.height = Math.max(h, 40) + "px"; return h; }
      B.style.removeProperty("--whk"); G.style.top = G.style.height = "";
      do { if (i) B.style.setProperty("--whk", k[i]); names(box, cn, function () { return box.clientWidth; }); } while ((Number(box.style.getPropertyValue("--k")) < .62 || place() < H * .118) && ++i < k.length);
      gs.style.fontSize = ""; var fs = parseFloat(getComputedStyle(gs).fontSize), n = 0, gp = G.querySelector("small");
      while (n++ < 30 && fs > 10 && (!inside(gs, G) || !inside(gp, G) || all(gs, ".w").some(function (w) { return w.offsetWidth > G.clientWidth; }))) { fs *= .95; gs.style.fontSize = fs + "px"; }
    });
    cover.addEventListener("coveropen", function (e) {
      e.preventDefault();
      var show = e.detail, C = cover.classList, s = S.classList, over = false, T = [];
      function at(ms, f) { T.push(setTimeout(f, ms)); }
      function done() { if (over) return; over = true; T.forEach(clearTimeout); C.add("v2"); show(); setTimeout(function () { cover.remove(); }, 500); }
      function words_() { W.classList.remove("gl-mute"); }
      // straight to the open window, behind a short veil
      function calm() { if (over) return; T.forEach(clearTimeout); s.add("gl-veiled"); C.add("v1", "v2");
        setTimeout(function () { s.add("gl-jump"); s.remove("gl-dark", "gl-shut", "gl-lit", "gl-opening"); words_(); void S.offsetWidth; setTimeout(function () { s.remove("gl-jump"); s.remove("gl-veiled"); done(); }, 60); }, 460); }
      cover.querySelector(".cv-skip").addEventListener("click", function (x) { x.stopPropagation(); calm(); });
      scrollTo(0, 0); C.add("v1");
      if (reduce) return calm();
      if (lite) { at(300, function () { s.add("gl-lit"); s.remove("gl-dark"); }); return at(1500, calm); }
      at(250, function () { s.add("gl-lit"); s.remove("gl-dark"); });            // the sun comes in: panes light up one after another (about 2.6 s)
      at(3200, function () { s.add("gl-opening", "gl-fall"); s.remove("gl-shut"); }); // the doors swing open onto the couple
      at(4300, words_);
      at(5600, done);
    });
  }

  // ---- the first page ----
  var ns = all(W, ".n");
  ns.forEach(words); fonts(function () { names(W, ns, function () { return W.clientWidth; }); });

  // ---- the letter: glass corners on every section, light on the paper ----
  function el(tag, c) { var d = document.createElement(tag); d.className = c; d.setAttribute("aria-hidden", "true"); return d; }
  var secs = all(main, ":scope>section").filter(function (x) { return !x.classList.contains("hero") && getComputedStyle(x).display !== "none"; });
  secs.forEach(function (x) { x.classList.add("gl-sec"); ["tl", "tr", "bl", "br"].forEach(function (c) { var i = el("i", "gl-cn " + c); i.append(el("b", "")); x.append(i); }); });
  var light = el("div", "gl-light"), spots = [];
  for (var i = 0; i < 4; i++) { var sp = el("i", ""); light.append(sp); spots.push(sp); }
  main.prepend(light);
  if (!("IntersectionObserver" in window)) { secs.forEach(function (x) { x.classList.add("gl-in"); }); return; }
  new IntersectionObserver(function (e) { S.classList.toggle("gl-off", !e[e.length - 1].isIntersecting); }).observe(S);
  var seen = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("gl-in"); seen.unobserve(x.target); } }); }, { rootMargin: "0px 0px -18% 0px" });
  secs.forEach(function (x) { if (reduce || rec) x.classList.add("gl-in"); else seen.observe(x); });
  // the light patches: each its own path, so they cross the page slowly while the guest scrolls
  var P = [[.08, .9, .55, 0], [.62, .7, .42, 1.7], [.2, .55, .66, 3.1], [.7, 1.1, .5, 4.4]], tick = 0;
  function draw() {
    tick = 0; var y = scrollY, H = innerHeight, Wd = main.clientWidth, top = S.offsetHeight;
    spots.forEach(function (sp, i) { var p = P[i], h = sp.offsetHeight || 400, ph = y * p[2] + p[3] * H, k = Math.max(0, main.scrollHeight - top - h),
      ty = top + ((y * (1 - p[2]) + p[3] * H * .9) % (k + h)) - h * .2, tx = (p[0] + Math.sin(ph / 900) * .18) * Wd - (sp.offsetWidth || 300) * .3;
      sp.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0) rotate(" + (Math.sin(ph / 1300) * 24).toFixed(1) + "deg) scale(" + p[1] + ")"; });
  }
  function ask() { if (!tick) tick = requestAnimationFrame(draw); }
  draw(); if (reduce || rec || embed) return;
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
})();
