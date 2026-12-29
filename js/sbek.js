// SHADOW THEATRE (views/invite/sbek-*.ejs, public/css/tpl-sbek.css): the show on the cover, the opening and the puppets of the letter.
//   cover: the screen lights up, the apsara dances across, romdoul branches grow, the prince and the princess walk in,
//   the words come up as shadows, then the guest's name and Open. Open (invite.js "coveropen"): the couple bow, the words leave the cloth,
//   the screen is lifted away and the night thins out to the letter, where the small screen of the first page lights up.
//   Skip, reduced motion and weak Android phones: a short fade to the letter.
(function () {
  var B = document.body; if (!B.classList.contains("layout-sbek")) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, rec = new URLSearchParams(location.search).has("rec"), embed = B.classList.contains("embed");
  var lite = /Android/i.test(navigator.userAgent) && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
  var cover = document.getElementById("cover"), main = document.querySelector("main.inv-card"); if (!main) return;
  var all = function (r, s) { return r ? [].slice.call(r.querySelectorAll(s)) : []; };
  function el(tag, c) { var d = document.createElement(tag); d.className = c; d.setAttribute("aria-hidden", "true"); return d; }
  function fonts(f) { f(); addEventListener("load", f); addEventListener("resize", f); if (document.fonts) { document.fonts.ready.then(function () { setTimeout(f, 30); }); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { setTimeout(f, 30); }); } }
  function shrink(e, name, ok, min) { var k = 1; e.style.setProperty(name, 1); while (k > (min || .3) && !ok()) { k -= .03; e.style.setProperty(name, k.toFixed(2)); } return k; }
  function clear(ns) { ns.forEach(function (n) { n.style.fontSize = ""; all(n, "[style]").forEach(function (x) { x.style.fontSize = ""; }); }); }
  // a name breaks between its words only: every word is one piece, and .two lets the pieces go on two lines
  function words(root) { if (!root) return; all(root, "*").concat(root).forEach(function (e) { [].slice.call(e.childNodes).forEach(function (t) { if (t.nodeType !== 3 || !/\S\s+\S/.test(t.data)) return; var f = document.createDocumentFragment(); t.data.split(/(\s+)/).forEach(function (w) { if (!w.trim()) return f.append(w); var b = document.createElement("span"); b.className = "w"; b.textContent = w; f.append(b); }); t.replaceWith(f); }); }); }
  function widest(n) { var g = document.createRange(); g.selectNodeContents(n); return g.getBoundingClientRect().width / (n.getBoundingClientRect().width / n.offsetWidth || 1); }
  // names on one line each, or on two when that keeps them clearly larger; fit() also says the box itself still fits
  function names(box, ns, width, fit) {
    function run(two) { box.classList.toggle("two", two); clear(ns); return shrink(box, "--k", function () { return (!fit || fit()) && ns.every(function (n) { return widest(n) <= width() + 1; }); }, .2); }
    var one = run(false), two = one < .8 ? run(true) : 0; return two < one * 1.12 ? run(false) : two;
  }

  // ---- the cover ----
  if (cover && cover.classList.contains("cover-sbek")) {
    try { history.scrollRestoration = "manual"; } catch (e) {} scrollTo(0, 0);
    var S = cover.querySelector(".sb-stage"), Wd = cover.querySelector(".sb-words"), nb = cover.querySelector(".sb-nbox"), cn = all(nb, ".c-names>span"), G = cover.querySelector(".sb-gn"), gs = G.querySelector("strong");
    words(gs); cn.forEach(words);
    fonts(function () {
      Wd.classList.remove("tight");
      var fit = function () { return nb.scrollHeight <= nb.clientHeight + 1; };
      if (names(nb, cn, function () { return nb.clientWidth; }, fit) < .55) { Wd.classList.add("tight"); names(nb, cn, function () { return nb.clientWidth; }, fit); }
      var room = function () { var c = getComputedStyle(G); return G.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom); };
      gs.style.fontSize = ""; var fs = parseFloat(getComputedStyle(gs).fontSize), n = 0;
      while (n++ < 30 && fs > 10 && (gs.offsetHeight > room() || all(gs, ".w").some(function (w) { return w.offsetWidth > gs.clientWidth + 1; }))) { fs *= .95; gs.style.fontSize = fs + "px"; }
    });
    var s = S.classList, T0 = [], shown = false;
    function at(ms, f, list) { (list || T0).push(setTimeout(f, ms)); }
    // the show: every step a class taken away or added
    function ready() { if (shown) return; shown = true; T0.forEach(clearTimeout); s.remove("sb-dark", "sb-off", "sb-walk"); s.add("sb-idle", "sb-dance"); Wd.classList.remove("sb-hide"); cover.classList.remove("sb-pre"); }
    Wd.classList.add("sb-hide"); cover.classList.add("sb-pre");
    if (reduce || rec || lite) ready();
    else {
      at(250, function () { s.remove("sb-dark"); });
      at(700, function () { s.add("sb-dance"); });
      at(1500, function () { s.remove("sb-off"); s.add("sb-walk"); });
      at(3700, function () { s.remove("sb-walk"); s.add("sb-idle"); });
      at(3000, function () { Wd.classList.remove("sb-hide"); });
      at(4300, ready);
    }
    cover.addEventListener("coveropen", function (e) {
      e.preventDefault(); ready();
      var show = e.detail, C = cover.classList, over = false, T = [];
      function done() { if (over) return; over = true; T.forEach(clearTimeout); show(); light(); C.add("v2"); setTimeout(function () { cover.remove(); }, 500); }
      // straight to the letter, behind a short dark veil
      function calm() { if (over) return; T.forEach(clearTimeout); C.add("v1", "sb-veil"); setTimeout(done, 420); }
      cover.querySelector(".cv-skip").addEventListener("click", function (x) { x.stopPropagation(); calm(); });
      scrollTo(0, 0); C.add("v1");
      if (reduce || lite) return calm();
      s.add("sb-bow");
      at(700, function () { Wd.classList.add("sb-hide"); }, T);
      at(1500, function () { C.add("sb-lift"); }, T);
      at(2300, function () { show(); light(); }, T);
      at(3200, done, T);
    });
  }

  // ---- the first page: its small screen lights when the cover has gone ----
  var top = main.querySelector(".sb-top"), head = main.querySelector(".sb-head");
  function light() { [top, head].forEach(function (x) { if (x) x.classList.remove("sb-wait"); }); }
  if (!cover || !cover.classList.contains("cover-sbek")) light();
  var hn = head && head.querySelector("h1.names"), hs = all(hn, ".n");
  hs.forEach(words); if (hn) fonts(function () { names(hn, hs, function () { return hn.clientWidth; }); });

  // ---- the letter: lamps, puppets, little screens ----
  function scr() { var d = el("div", "sb-scr"); d.innerHTML = '<i class="sb-cloth"></i><i class="sb-hot"></i>'; return d; }
  var sec = function (c) { return main.querySelector("section." + c); };
  var kinds = [["sb-aps", "sb-ham"], ["sb-rom", "sb-rom"], ["sb-gr", "sb-br"], ["sb-ham", "sb-aps"]], n = 0;
  ["message", "parents", "procession", "datecal", "countdown", "schedule", "venue", "gallery", "gifts", "rsvp", "wishes"].forEach(function (c) {
    var x = sec(c); if (!x) return; x.prepend(el("i", "sb-lamp"));
    var t = x.querySelector(".sec-title"); if (!t) return; var k = kinds[n++ % kinds.length];
    // one puppet on each side of the title (on narrow screens only one, so the title keeps its room)
    var a = el("i", "sb-p sb-deco l " + k[0]); x.append(a); a.style.top = t.offsetTop + "px";
    if (innerWidth >= 420) { var b = el("i", "sb-p sb-deco r " + k[1]); x.append(b); b.style.top = t.offsetTop + "px"; }
  });
  var day = main.querySelector(".datecal .dc-day");
  if (day) { var box = document.createElement("div"); box.className = "sb-day"; day.before(box); box.append(scr(), day); }
  all(main, ".cd-grid>div").forEach(function (d) { d.prepend(scr()); });
  var line = main.querySelector(".schedule .timeline"), items = all(line, ".tl-item");
  items.forEach(function (li) { var f = el("i", "sb-flame"); f.append(document.createElement("i")); li.append(f); });
  var th = sec("thanks"), tn = th && th.querySelector(".t-names");
  if (tn) {
    var end = el("div", "sb-end"); end.removeAttribute("aria-hidden"); tn.before(end); end.append(scr(), el("i", "sb-p sb-gr"), el("i", "sb-p sb-br"), tn);
    var i0 = tn.querySelector("i"); if (i0) { var a1 = document.createElement("span"), z1 = document.createElement("span"); while (tn.firstChild !== i0) a1.append(tn.firstChild); while (i0.nextSibling) z1.append(i0.nextSibling); tn.prepend(a1); tn.append(z1); } else { var o = document.createElement("span"); while (tn.firstChild) o.append(tn.firstChild); tn.append(o); }
    fonts(function () { shrink(tn, "--k", function () { return all(tn, ":scope>span").every(function (n) { return n.scrollWidth <= tn.clientWidth + 1; }) && tn.scrollHeight <= tn.clientHeight + 1; }); });
  }
  // a little cloth lights at each step of the programme as it scrolls in; the line under them fills
  if (!("IntersectionObserver" in window) || reduce || rec || embed || !line) return;
  items.forEach(function (li) { li.classList.add("wait"); });
  var tick = 0, live = false;
  function draw() { tick = 0; var H = innerHeight, r = line.getBoundingClientRect(); line.style.setProperty("--p", (Math.max(0, Math.min(1, (H * .84 - r.top) / r.height)) * 100).toFixed(1) + "%"); items.forEach(function (li) { if (r.top + li.offsetTop + 20 < H * .86) li.classList.remove("wait"); }); }
  function ask() { if (live && !tick) tick = requestAnimationFrame(draw); }
  new IntersectionObserver(function (es) { live = es[es.length - 1].isIntersecting; ask(); }, { rootMargin: "140px 0px" }).observe(line);
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
})();
