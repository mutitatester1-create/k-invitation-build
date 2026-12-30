// RICE FIELD COUNTRYSIDE (views/invite/rice-*.ejs, public/css/tpl-rice.css): the opening and the letter's moving parts.
//   opening (invite.js "coveropen"): the words leave, the tall rice parts to both sides like a curtain, the egrets lift off, and the camera
//   glides up out of the rice over the field (every layer moves at its own speed); then the names rise in the sky. The field IS the letter's
//   first page: nothing is swapped. Skip, reduced motion and weak Android phones: a short fade to the finished field.
//   letter: rice at both edges of the screen sways and grains drift once the field is passed; everything pauses when not seen.
(function () {
  var B = document.body; if (!B.classList.contains("layout-rice")) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, rec = new URLSearchParams(location.search).has("rec"), embed = B.classList.contains("embed");
  var lite = /Android/i.test(navigator.userAgent) && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
  var cover = document.getElementById("cover"), main = document.querySelector("main.inv-card"); if (!main) return;
  var S = main.querySelector(".rf-scene"), W = main.querySelector(".rf-words"), all = function (r, s) { return r ? [].slice.call(r.querySelectorAll(s)) : []; };
  if (!S) return;
  if (lite) S.classList.add("rf-lite");
  // the glow sits on the picture's own sun: art.json gives it in % of the picture, which is cropped to fill the screen (object-fit: cover)
  var land = S.querySelector(".rf-land img"), cs = getComputedStyle(B), sx = parseFloat(cs.getPropertyValue("--sx")) / 100, sy = parseFloat(cs.getPropertyValue("--sy")) / 100;
  function sun() {
    if (!land || !land.naturalWidth || !(sx >= 0)) return; var bw = land.offsetWidth, bh = land.offsetHeight, k = Math.max(bw / land.naturalWidth, bh / land.naturalHeight), rw = land.naturalWidth * k, rh = land.naturalHeight * k;
    S.style.setProperty("--sx", (land.offsetLeft + (bw - rw) * .5 + sx * rw).toFixed(1) + "px"); S.style.setProperty("--sy", (land.offsetTop + (bh - rh) * .62 + sy * rh).toFixed(1) + "px");
  }
  if (land) { if (land.complete) sun(); land.addEventListener("load", sun); addEventListener("resize", sun); }
  function fonts(f) { f(); addEventListener("load", f); addEventListener("resize", f); if (document.fonts) { document.fonts.ready.then(function () { setTimeout(f, 30); }); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { setTimeout(f, 30); }); } }
  // text made smaller, step by step, until ok() says it fits
  function shrink(el, name, ok, min) { var k = 1; el.style.setProperty(name, 1); while (k > (min || .3) && !ok()) { k -= .03; el.style.setProperty(name, k.toFixed(2)); } }
  // sizes other scripts put on the names are taken away first
  function clear(ns) { ns.forEach(function (n) { n.style.fontSize = ""; all(n, "[style]").forEach(function (x) { x.style.fontSize = ""; }); }); }
  // a name breaks between its words only: every word is one piece, and .two lets the pieces go on two lines
  function words(root) { all(root, "*").concat(root).forEach(function (e) { [].slice.call(e.childNodes).forEach(function (t) { if (t.nodeType !== 3 || !/\S\s+\S/.test(t.data)) return; var f = document.createDocumentFragment(); t.data.split(/(\s+)/).forEach(function (w) { if (!w.trim()) return f.append(w); var b = document.createElement("span"); b.className = "w"; b.textContent = w; f.append(b); }); t.replaceWith(f); }); }); }
  function widest(n) { var g = document.createRange(); g.selectNodeContents(n); return g.getBoundingClientRect().width / (n.getBoundingClientRect().width / n.offsetWidth || 1); }
  // names on one line, or on two when that keeps them clearly larger; still small: .tight drops the repeated second language
  function names(box, ns, width) {
    function run(two) { box.classList.toggle("two", two); clear(ns); shrink(box, "--k", function () { return box.scrollHeight <= box.clientHeight + 1 && ns.every(function (n) { return widest(n) <= width() + 1; }); }, .2); return Number(box.style.getPropertyValue("--k")); }
    function best() { var one = run(false), two = one < .8 ? run(true) : 0; return two < one * 1.12 ? run(false) : two; }
    box.classList.remove("tight"); if (best() < .5) { box.classList.add("tight"); best(); }
  }

  // ---- the cover ----
  if (cover && cover.classList.contains("cover-rice")) {
    try { history.scrollRestoration = "manual"; } catch (e) {} scrollTo(0, 0);
    var CW = cover.querySelector(".rc-words"), cn = all(CW, ".c-names>span"), G = cover.querySelector(".rc-guest"), gs = G.querySelector("strong");
    words(gs); cn.forEach(words);
    fonts(function () {
      names(CW, cn, function () { return CW.clientWidth; });
      gs.style.fontSize = ""; var fs = parseFloat(getComputedStyle(gs).fontSize), n = 0, room = function () { var c = getComputedStyle(G); return G.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); };
      while (n++ < 30 && fs > 10 && (G.scrollHeight > G.clientHeight + 1 || all(gs, ".w").some(function (w) { return w.offsetWidth > room(); }))) { fs *= .95; gs.style.fontSize = fs + "px"; }
    });
    cover.addEventListener("coveropen", function (e) {
      e.preventDefault();
      var show = e.detail, C = cover.classList, s = S.classList, over = false, T = [];
      function at(ms, f) { T.push(setTimeout(f, ms)); }
      function done() { if (over) return; over = true; T.forEach(clearTimeout); C.add("v2"); show(); setTimeout(function () { cover.remove(); }, 500); }
      // straight to the finished field, behind a short veil
      function calm() { if (over) return; T.forEach(clearTimeout); s.add("rf-veiled"); C.add("v1", "v2");
        setTimeout(function () { s.add("rf-jump"); s.remove("rf-low", "rf-up"); C.add("rc-part"); W.classList.remove("rf-mute"); void S.offsetWidth; setTimeout(function () { s.remove("rf-jump"); s.remove("rf-veiled"); done(); }, 60); }, 460); }
      cover.querySelector(".cv-skip").addEventListener("click", function (x) { x.stopPropagation(); calm(); });
      scrollTo(0, 0); C.add("v1");
      if (reduce) return calm();
      if (lite) { C.add("rc-part"); s.remove("rf-low"); return at(1500, calm); }
      at(250, function () { C.add("rc-part"); s.add("rf-up"); });
      at(700, function () { s.remove("rf-low"); });
      at(3000, function () { W.classList.remove("rf-mute"); });
      at(4600, function () { s.remove("rf-up"); done(); });
    });
  }

  // ---- the first page: the names fit the sky ----
  var ns = all(W, ".n");
  ns.forEach(words); fonts(function () { names(W, ns, function () { return W.clientWidth; }); });

  // "scroll down" over the rice: a tap brings the couple's picture (or the next part) up
  var dn = main.querySelector(".rf-down");
  if (dn) dn.addEventListener("click", function () { var n = main.querySelector(".hero .rf-photo") || dn.closest("section").nextElementSibling; scrollTo({ top: n ? Math.max(1, n.getBoundingClientRect().top + scrollY - 24) : innerHeight, behavior: reduce ? "auto" : "smooth" }); });

  // ---- the thanks: the two names each on their own line ----
  var tn = main.querySelector("section.thanks .t-names");
  if (tn) { var i0 = tn.querySelector("i"); if (i0) { var a = document.createElement("span"), z = document.createElement("span"); while (tn.firstChild !== i0) a.append(tn.firstChild); while (i0.nextSibling) z.append(i0.nextSibling); a.style.display = z.style.display = i0.style.display = "block"; tn.prepend(a); tn.append(z); } }

  // ---- the letter: rice at both edges, grains and dust on the wind ----
  function el(tag, c, st) { var d = document.createElement(tag); d.className = c; d.setAttribute("aria-hidden", "true"); if (st) d.style.cssText = st; return d; }
  // each grain by its own address: on the CDN they lie in different places (one wrong address made the page drop the CDN)
  var gcs = getComputedStyle(B), grain = function (n) { return (gcs.getPropertyValue("--k-grain-" + n).replace(/\\/g, "").match(/url\(["']?(.*?)["']?\)/) || [])[1]; };
  if (!embed) {
    ["l", "r"].forEach(function (c) { var e = el("div", "rf-edge " + c); e.append(el("i", ""), el("i", "")); B.append(e); });
    var D = el("div", "rf-drift");
    if (!lite && grain(0)) for (var i = 0; i < 9; i++) { var g = el("img", "", "--i:" + i + ";--x:" + [6, 90, 22, 70, 48, 14, 82, 36, 60][i] + ";--d:" + [3, -4, 5, -3, 4, 6, -6, 3, -5][i] + ";--s:" + [1, .8, 1.1, .7, .9, .75, 1, .85, .7][i]); g.alt = ""; g.loading = "lazy"; g.src = grain([0, 1, 2, 3, 4, 5, 0, 2, 4][i]); D.append(g); }
    for (var j = 0; j < 10; j++) D.append(el("i", "", "--i:" + j + ";--x:" + [8, 92, 30, 64, 50, 18, 78, 40, 86, 4][j] + ";--y:" + [70, 40, 85, 55, 30, 62, 78, 46, 20, 50][j]));
    B.append(D);
  }
  if (!("IntersectionObserver" in window)) return;
  // the field pauses when it is scrolled away; the edges and the drift show only after it
  new IntersectionObserver(function (e) { var on = e[e.length - 1].isIntersecting; S.classList.toggle("rf-off", !on); B.classList.toggle("rf-past", !on && !embed); document.documentElement.classList.toggle("rf-scroll", !on && !reduce && !rec); }, { threshold: .02 }).observe(S);
})();
