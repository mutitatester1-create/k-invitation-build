// SILK CANOPY (views/invite/canopy-*.ejs, public/css/tpl-canopy.css): the opening and what the scroll moves.
//   opening (invite.js "coveropen"): the words leave, the bands of silk run out from the ring, the view tilts down from the ceiling to the
//   stage, the drapes gather, golden leaves and flowers grow, the names rise. The room IS the letter's first page: nothing is swapped.
//   Skip, reduced motion and weak Android phones: a short fade to the finished stage.
(function () {
  var B = document.body; if (!B.classList.contains("layout-canopy")) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, rec = new URLSearchParams(location.search).has("rec"), embed = B.classList.contains("embed");
  var lite = /Android/i.test(navigator.userAgent) && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
  var cover = document.getElementById("cover"), main = document.querySelector("main.inv-card"); if (!main) return;
  var S = main.querySelector(".cn-scene"), W = main.querySelector(".cn-words"), all = function (r, s) { return r ? [].slice.call(r.querySelectorAll(s)) : []; };
  if (lite) S.classList.add("cn-lite");
  function fonts(f) { f(); addEventListener("load", f); addEventListener("resize", f); if (document.fonts) { document.fonts.ready.then(function () { setTimeout(f, 30); }); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { setTimeout(f, 30); }); } }
  // text made smaller, step by step, until ok() says it fits
  function shrink(el, name, ok, min) { var k = 1; el.style.setProperty(name, 1); while (k > (min || .3) && !ok()) { k -= .03; el.style.setProperty(name, k.toFixed(2)); } }
  // sizes other scripts put on the names are taken away first
  function clear(ns) { ns.forEach(function (n) { n.style.fontSize = ""; all(n, "[style]").forEach(function (x) { x.style.fontSize = ""; }); }); }

  // a name breaks between its words only: every word is one piece, and .two lets the pieces go on two lines
  function words(root) { all(root, "*").concat(root).forEach(function (e) { [].slice.call(e.childNodes).forEach(function (t) { if (t.nodeType !== 3 || !/\S\s+\S/.test(t.data)) return; var f = document.createDocumentFragment(); t.data.split(/(\s+)/).forEach(function (w) { if (!w.trim()) return f.append(w); var b = document.createElement("span"); b.className = "w"; b.textContent = w; f.append(b); }); t.replaceWith(f); }); }); }
  function widest(n) { var g = document.createRange(); g.selectNodeContents(n); return g.getBoundingClientRect().width / (n.getBoundingClientRect().width / n.offsetWidth || 1); }
  // names on one line, or on two when that keeps them clearly larger
  function names(box, ns, width) {
    function run(two) { box.classList.toggle("two", two); clear(ns); shrink(box, "--k", function () { return box.scrollHeight <= box.clientHeight + 1 && ns.every(function (n) { return widest(n) <= width() + 1; }); }, .2); return Number(box.style.getPropertyValue("--k")); }
    function best() { var one = run(false), two = one < .8 ? run(true) : 0; return two < one * 1.12 ? run(false) : two; }
    // still small: the other lines give way (.tight: a little smaller, and the second language of the title and date, which the letter repeats)
    box.classList.remove("tight"); if (best() < .5) { box.classList.add("tight"); best(); }
  }

  // ---- the cover ----
  if (cover && cover.classList.contains("cover-canopy")) {
    try { history.scrollRestoration = "manual"; } catch (e) {} scrollTo(0, 0);
    var puff = cover.querySelector(".cv-puff"), cn = all(puff, ".c-names>span"), G = cover.querySelector(".cv-guest"), gs = G.querySelector("strong");
    // a guest's name breaks between words only
    words(gs); cn.forEach(words);
    fonts(function () {
      names(puff, cn, function () { return puff.clientWidth; });
      gs.style.fontSize = ""; var fs = parseFloat(getComputedStyle(gs).fontSize), n = 0;
      while (n++ < 30 && fs > 10 && (G.scrollHeight > G.clientHeight + 1 || all(gs, ".w").some(function (w) { return w.offsetWidth > G.clientWidth; }))) { fs *= .95; gs.style.fontSize = fs + "px"; }
    });
    cover.addEventListener("coveropen", function (e) {
      e.preventDefault();
      var show = e.detail, C = cover.classList, s = S.classList, over = false, T = [];
      function at(ms, f) { T.push(setTimeout(f, ms)); }
      function off() { [].forEach.call(arguments, function (c) { s.remove(c); }); }
      function done() { if (over) return; over = true; T.forEach(clearTimeout); C.add("v2"); show(); setTimeout(function () { cover.remove(); }, 500); }
      // straight to the finished stage, behind a short veil
      function calm() { if (over) return; T.forEach(clearTimeout); s.add("cn-veiled"); C.add("v1", "v2");
        setTimeout(function () { s.add("cn-jump"); off("cn-up", "cn-fold", "cn-shut", "cn-hide"); W.classList.remove("cn-mute"); s.remove("cn-mute"); void S.offsetWidth; setTimeout(function () { s.remove("cn-jump"); s.remove("cn-veiled"); done(); }, 60); }, 460); }
      cover.querySelector(".cv-skip").addEventListener("click", function (x) { x.stopPropagation(); calm(); });
      scrollTo(0, 0); C.add("v1");
      if (reduce) return calm();
      if (lite) { off("cn-fold"); return at(1300, calm); }
      at(200, function () { off("cn-fold"); s.add("cn-fall"); });
      at(1300, function () { off("cn-up"); });
      at(2350, function () { off("cn-hide"); });
      at(3000, function () { off("cn-shut"); });
      at(4300, function () { off("cn-mute"); W.classList.remove("cn-mute"); });
      at(5700, done);
    });
  }

  // ---- the first page ----
  var ns = all(W, ".n");
  ns.forEach(words); if (W) fonts(function () { names(W, ns, function () { return W.clientWidth * .8; }); }); // .8: clear of the drapes

  // ---- the letter: ruffles, rings and drapes are put into the page's own sections ----
  function el(tag, c) { var d = document.createElement(tag); d.className = c; d.setAttribute("aria-hidden", "true"); return d; }
  function img(name, c) { var i = el("img", c), m = getComputedStyle(B).getPropertyValue("--k-" + name).replace(/\\/g, "").match(/url\(["']?(.*?)["']?\)/); i.alt = ""; i.loading = "lazy"; if (m) i.src = m[1]; return i; }
  var sec = function (c) { return main.querySelector("section." + c); }, turning = [];
  ["message", "procession", "countdown", "gallery", "rsvp", "wishes"].forEach(function (c) { var s = sec(c); if (s) { s.classList.add("cn-hung"); s.prepend(el("i", "cn-fr")); } });
  var pr = main.querySelector(".cn-pr"); if (pr) turning.push([pr, 26]);
  var day = main.querySelector(".datecal .dc-day");
  if (day) { var box = el("div", "cn-day"), dr = img("ring", ""); box.removeAttribute("aria-hidden"); day.before(box); box.append(dr, day, el("i", "cn-tr a"), el("i", "cn-tr b")); turning.push([dr, -30]); }
  all(main, ".cd-grid>div").forEach(function (d, i) { var r = img("ring", "cn-cr"); d.prepend(r); turning.push([r, i % 2 ? 40 : -40]); });
  var line = main.querySelector(".schedule .timeline"), items = all(line, ".tl-item"), rail;
  if (line) { rail = el("i", "cn-rail"); rail.innerHTML = "<i></i>"; line.prepend(rail); items.forEach(function (li) { li.append(el("i", "cn-pin")); }); }
  var ven = sec("venue");
  if (ven) { var rug = document.createElement("div"); rug.className = "cn-rug"; var parts = [].filter.call(ven.children, function (x) { return !x.matches(".sec-title,.deco-div,.divider,svg"); }); if (parts.length) { parts[0].before(rug); parts.forEach(function (x) { rug.append(x); }); } }
  var g1 = main.querySelector(".gallery:not([class*=gal-]) .g-grid"); if (g1) { g1.style.position = "relative"; var g0 = g1.firstElementChild; if (g0) g0.append(el("i", "cn-dr l"), el("i", "cn-dr r")); }
  var th = sec("thanks"), tn = th && th.querySelector(".t-names");
  if (tn) {
    var end = document.createElement("div"); end.className = "cn-end"; tn.before(end); var er = img("ring", "e-ring"); end.append(img("sky", "e-sky"));
    for (var i = 0; i < 8; i++) { var b = el("i", "cn-bd"); b.style.cssText = "--a:" + (i * 45 + 22.5) + "deg;--i:" + i; b.append(img("band", "")); end.append(b); }
    end.append(er, img("puff", "e-puff"), tn); turning.push([er, 40]);
    // the two names each on their own line
    var i0 = tn.querySelector("i"); if (i0) { var a = document.createElement("span"), z = document.createElement("span"); while (tn.firstChild !== i0) a.append(tn.firstChild); while (i0.nextSibling) z.append(i0.nextSibling); tn.prepend(a); tn.append(z); } else { var o = document.createElement("span"); while (tn.firstChild) o.append(tn.firstChild); tn.append(o); }
    fonts(function () { shrink(tn, "--k", function () { return all(tn, ":scope>span").every(function (n) { return n.scrollWidth <= tn.clientWidth + 1; }); }); });
  }
  if (!("IntersectionObserver" in window)) return;
  new IntersectionObserver(function (e) { S.classList.toggle("cn-off", !e[e.length - 1].isIntersecting); }).observe(S);
  if (reduce || rec || embed) return;
  // ---- scroll: the rings turn, the silk of the programme is let down ----
  items.forEach(function (li) { li.classList.add("wait"); });
  var live = new Set(), tick = 0;
  function draw() {
    tick = 0; var H = innerHeight;
    if (!lite) turning.forEach(function (t) { if (!live.has(t[0])) return; var r = t[0].parentNode.getBoundingClientRect(); t[0].style.setProperty("--turn", ((r.top + r.height / 2 - H / 2) / H * t[1]).toFixed(1)); });
    if (line && live.has(line)) { var r = line.getBoundingClientRect(), p = Math.max(0, Math.min(1, (H * .84 - r.top) / r.height)); rail.style.setProperty("--p", p.toFixed(3)); items.forEach(function (li) { if (r.top + li.offsetTop + 20 < H * .86) li.classList.remove("wait"); }); }
  }
  function ask() { if (!tick) tick = requestAnimationFrame(draw); }
  var io = new IntersectionObserver(function (es) { es.forEach(function (x) { x.isIntersecting ? live.add(x.target) : live.delete(x.target); }); ask(); }, { rootMargin: "140px 0px" });
  turning.forEach(function (t) { io.observe(t[0]); }); if (line) io.observe(line);
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
})();
