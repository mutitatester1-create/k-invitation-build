// TULIP BOUQUET (views/invite/tulip-cover.ejs, tulip-hero.ejs, public/css/tpl-tulip.css): the opening, and the tulips that grow in the
// letter while the guest scrolls.
//   opening (invite.js "coveropen"): t1 the string is untied and the tag drops off, t2 the paper folds back, t3 the tulips spring up and
//   open stage by stage, t4 the poster slides up and the letter follows it, as one long sheet.
(function () {
  var B = document.body; if (!B.classList.contains("layout-tulip")) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, Q = new URLSearchParams(location.search), rec = Q.has("rec"), embed = B.classList.contains("embed");
  if (/Android/i.test(navigator.userAgent) && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4)) B.classList.add("tu-lite");
  var cover = document.getElementById("cover"), main = document.querySelector("main.inv-card"), raf = window.requestAnimationFrame;

  // ---- the names take the room above the bouquet: large, but a name is never broken and nothing touches the tulips ----
  function fit() {
    var top = cover && cover.querySelector(".tb-top"), tag = cover && cover.querySelector(".tb-tag"); if (!top) return;
    var names = [].slice.call(top.querySelectorAll(".c-names>span")), k = 1; top.style.setProperty("--k", 1); top.style.setProperty("--ks", 1);
    names.forEach(function (n) { n.style.fontSize = ""; n.querySelectorAll("[style]").forEach(function (x) { x.style.fontSize = ""; }); });
    var bad = function () { var w = top.clientWidth - 2 * parseFloat(getComputedStyle(top).paddingLeft); var h = 0; [].forEach.call(top.children, function (c) { var m = getComputedStyle(c); h += c.offsetHeight + parseFloat(m.marginTop) + parseFloat(m.marginBottom); }); var t = getComputedStyle(top); return h > top.clientHeight - parseFloat(t.paddingTop) - parseFloat(t.paddingBottom) || names.some(function (n) { return n.scrollWidth > w + 1 || n.offsetWidth > w + 1; }); };
    while (bad() && k > .2) { k -= .04; top.style.setProperty("--k", k.toFixed(2)); top.style.setProperty("--ks", Math.max(.86, k).toFixed(2)); }
    var s = tag.querySelector("strong"); s.style.fontSize = ""; var fs = parseFloat(getComputedStyle(s).fontSize), n = 0, room = function () { var c = getComputedStyle(tag); return tag.clientHeight * .84 - s.previousElementSibling.offsetHeight; };
    while ((s.offsetHeight > room() || s.scrollWidth > s.clientWidth + 1) && fs > 9 && n++ < 24) { fs *= .95; s.style.fontSize = fs + "px"; }
  }
  if (cover && cover.classList.contains("cover-tulip")) {
    fit(); addEventListener("load", fit); addEventListener("resize", fit); if (document.fonts) { document.fonts.ready.then(function () { setTimeout(fit, 30); }); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { setTimeout(fit, 30); }); }
    cover.addEventListener("coveropen", function (e) {
      e.preventDefault();
      var show = e.detail, C = cover.classList, over = false, timers = [], tl = [].slice.call(cover.querySelectorAll(".tb-t"));
      function at(f, ms) { timers.push(setTimeout(f, ms)); }
      function end(ms) { setTimeout(function () { cover.remove(); if (main) main.classList.remove("tu-in"); }, ms); }
      function calm() { if (over) return; over = true; timers.forEach(clearTimeout); C.add("t-out", "t-calm"); show(); end(650); }
      function slide() { if (over) return; over = true; C.add("t-out", "t4"); if (main) main.classList.add("tu-in"); show(); end(1450); }
      cover.querySelector(".tb-skip").addEventListener("click", function (x) { x.stopPropagation(); calm(); });
      if (reduce || rec) { C.add("t1", "t2", "t3"); tl.forEach(function (t) { t.dataset.st = t.dataset.to; }); return at(calm, rec ? 2600 : 1300); }
      C.add("t1");
      at(function () { C.add("t2"); }, 950);
      at(function () { C.add("t3"); }, 1250);
      tl.forEach(function (t, i) { var to = Number(t.dataset.to), from = Number(t.dataset.st); for (var s = from + 1; s <= to; s++) (function (s) { at(function () { t.dataset.st = s; }, 1450 + (s - from - 1) * 640 + i * 95); })(s); });
      at(slide, 4500);
    });
  }

  // ---- the letter ----
  if (!main) return;
  var hn = main.querySelector("h1.names"); // the names on the first page: each on one line, smaller only when it has to be
  function fitHero() {
    if (!hn || !hn.offsetWidth) return; var ns = [].slice.call(hn.querySelectorAll(".n")), k = 1;
    ns.forEach(function (n) { n.style.fontSize = ""; n.querySelectorAll("[style]").forEach(function (x) { x.style.fontSize = ""; }); }); hn.style.setProperty("--kn", 1);
    while (k > .3 && ns.some(function (n) { return n.offsetWidth > hn.clientWidth - 4 || n.scrollWidth > n.clientWidth + 2; })) { k -= .04; hn.style.setProperty("--kn", k.toFixed(2)); }
  }
  // the first page fills the screen: a small button says there is more, until the guest scrolls
  var more = main.querySelector(".th-more");
  if (more) { document.body.appendChild(more); var seen = function () { var last = main.querySelector(".hero").lastElementChild.getBoundingClientRect().bottom; more.classList.toggle("on", scrollY < 60 && last < innerHeight - 62); }; seen(); addEventListener("scroll", seen, { passive: true }); addEventListener("resize", seen); addEventListener("load", seen); if (cover) cover.addEventListener("coveropen", function () { setTimeout(seen, 6500); }); more.addEventListener("click", function () { scrollTo({ top: innerHeight * .85, behavior: reduce ? "auto" : "smooth" }); }); }
  fitHero(); addEventListener("load", fitHero); addEventListener("resize", fitHero); if (document.fonts) document.fonts.ready.then(function () { setTimeout(fitHero, 40); });
  function el(c, html) { var d = document.createElement("i"); d.className = c; d.setAttribute("aria-hidden", "true"); if (html) d.innerHTML = html; return d; }
  function tulip(col, stem, st, style) { return '<i class="tf ' + col + (stem ? " s" + stem : "") + '" data-st="' + st + '" style="' + (style || "") + '"><b class="tf-s"></b><b class="tf-h"><u></u><u></u><u></u><u></u><u></u></b></i>'; }
  var still = reduce || rec || embed || !("IntersectionObserver" in window), grow = [];
  // blocks of paint
  ["message", "procession", "countdown", "venue", "rsvp", "wishes", "thanks"].forEach(function (c) { var s = main.querySelector("section." + c); if (!s) return; s.classList.add("tu-b"); s.prepend(el("tu-edge")); });
  // tulips growing out of a block's foot: [colour, stem, length, place %, lean, stage]
  var beds = { message: [["a", 1, .95, 74, 4, 3], ["b", 2, .66, 50, -7, 2]], venue: [["c", 3, .9, 70, 5, 3], ["a", 2, .62, 46, -5, 1]], rsvp: [["b", 4, .92, 76, 3, 4]],
    thanks: [["b", 2, .62, 3, -9, 3], ["a", 4, .92, 19, -3, 4], ["c", 1, .74, 38, 2, 3], ["b", 3, .98, 53, 1, 4], ["a", 2, .68, 69, 5, 2], ["c", 4, .86, 82, 8, 4]] };
  Object.keys(beds).forEach(function (c) {
    var s = main.querySelector("section." + c); if (!s) return;
    var g = el("tu-grow", beds[c].map(function (f, i) { return '<b class="tw" style="left:' + f[3] + "%;--i:" + i + ";--l:" + f[2] + ";--o:" + f[4] + 'deg">' + tulip(f[0], f[1], still ? f[5] : 1) + "</b>"; }).join(""));
    s.classList.add("has-grow"); s.append(g); grow.push({ el: g, to: beds[c].map(function (f) { return f[5]; }), kind: "bed" });
  });
  // the tulip lying across the day
  var day = main.querySelector(".datecal .dc-row");
  if (day) { day.style.position = "relative"; var lie = el("tu-lie", '<b class="tw">' + tulip("b", 2, still ? 4 : 2) + "</b>"), num = day.querySelector(".dc-day"); day.append(lie);
    // its foot lies on the foot of the figures (two days are smaller figures), never over the words below
    if (num) { var put = function () { lie.style.setProperty("--ly", Math.round(num.offsetTop + num.offsetHeight * .8) + "px"); }; put(); addEventListener("load", put); addEventListener("resize", put); }
    // two figures: a little smaller, the flower lies beside them
    if (num && !num.classList.contains("two") && num.textContent.trim().length > 1) day.style.setProperty("--dk", .74);
    grow.push({ el: lie, to: [4], kind: "lie" }); }
  // the programme's stem: a flower at each step, opening further down the day
  var line = main.querySelector(".schedule .timeline"), items = line ? [].slice.call(line.querySelectorAll(".tl-item")) : [];
  if (line) {
    var rail = el("tu-rail", "<i></i>"), cols = ["a", "b", "c"]; line.prepend(rail);
    items.forEach(function (li, i) {
      var st = items.length < 2 ? 4 : 1 + Math.round(4 * i / (items.length - 1)); li.append(el("tu-bud", tulip(cols[i % 3], 0, st)));
      if (i % 2) li.append(el("tu-leaf")); if (!still) li.classList.add("wait");
    });
    if (!still) grow.push({ el: line, kind: "rail" });
  }
  if (still) return;
  var live = new Set(), tick = 0;
  function draw() {
    tick = 0; var H = innerHeight;
    live.forEach(function (g) {
      var r = g.el.getBoundingClientRect(), p;
      if (g.kind === "rail") { p = (H * .8 - r.top) / r.height; items.forEach(function (li) { var t = li.offsetTop + 26; li.classList.toggle("wait", r.top + t > H * .82); }); }
      else if (g.kind === "lie") p = (H * 1.02 - r.top) / (H * .5);
      else p = (H * 1.04 - r.bottom + r.height * .6) / (H * .42);
      p = Math.max(0, Math.min(1, p)); if (g.p === p) return; g.p = p; g.el.style.setProperty("--p", p.toFixed(3));
      if (g.to) g.el.querySelectorAll(".tf").forEach(function (t, i) { var s = Math.max(g.kind === "lie" ? 2 : 1, Math.min(g.to[i], Math.floor(p * (g.to[i] + .6)))); if (Number(t.dataset.st) < s) t.dataset.st = s; });
    });
  }
  function ask() { if (live.size && !tick) tick = raf(draw); }
  var io = new IntersectionObserver(function (es) { es.forEach(function (x) { var g = grow.find(function (y) { return y.el === x.target; }); x.isIntersecting ? live.add(g) : live.delete(g); }); ask(); }, { rootMargin: "120px 0px" });
  grow.forEach(function (g) { io.observe(g.el); }); addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
})();
