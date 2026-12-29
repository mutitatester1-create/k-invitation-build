// TURNING PHOTO WALL (views/invite/fwall-*.ejs, public/css/tpl-fwall.css): the folded wall, the walk round it, the lively letter.
//   Wall(box): .fw-face (words) and .fw-pic (photo) are cut into N folds of two panels each; the panels of the words look to the left, those of the
//   photo to the right, so the wall reads the names from one side and is the photo from the other. Real CSS 3D: only transforms and
//   two shades (--sa, --sb) change. a: how far the wall is turned, +E the words, -E the photo. A finger turns it.
//   opening (invite.js "coveropen"): the view walks round from the words to the photo; the letter starts with the same wall in the same place.
//   letter: the parts unfold like panels; what is off the screen, or a hidden tab, stands still. Skip, reduced motion, weak phones, recording: a short fade.
(function () {
  var B = document.body; if (!B.classList.contains("layout-fwall")) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, QS = new URLSearchParams(location.search), rec = QS.has("rec"), embed = B.classList.contains("embed");
  var lite = /Android/i.test(navigator.userAgent) && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
  var cover = document.getElementById("cover"), main = document.querySelector("main.inv-card"); if (!main) return;
  var N = 9, T = 46, E = 43, // folded by T; seen from E each side the other panels are just edge on: nothing of a letter is hidden behind a fold (E <= 90 - T)
    R = Math.PI / 180, calmly = reduce || rec || lite || embed;
  var all = function (r, s) { return r ? [].slice.call(r.querySelectorAll(s)) : []; };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); }, span = function (t, a, b) { return clamp((t - a) / (b - a), 0, 1); }, ease = function (t) { return t * t * (3 - 2 * t); };
  if (lite) B.classList.add("fw-lite");
  function el(tag, c, up) { var d = document.createElement(tag); d.className = c; d.setAttribute("aria-hidden", "true"); if (up) up.append(d); return d; }

  // ---- fitting the words ----
  function fonts(f) { f(); addEventListener("load", f); addEventListener("resize", f); if (document.fonts) { document.fonts.ready.then(function () { setTimeout(f, 30); }); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { setTimeout(f, 30); }); } }
  function shrink(el, name, ok, min) { var k = 1; el.style.setProperty(name, 1); while (k > (min || .3) && !ok()) { k -= .03; el.style.setProperty(name, k.toFixed(2)); } return k; }
  // a name breaks between its words only: every word is one piece
  function words(root) { all(root, "*").concat(root).forEach(function (e) { [].slice.call(e.childNodes).forEach(function (t) { if (t.nodeType !== 3 || !/\S\s+\S/.test(t.data)) return; var f = document.createDocumentFragment(); t.data.split(/(\s+)/).forEach(function (w) { if (!w.trim()) return f.append(w); var b = document.createElement("span"); b.className = "w"; b.textContent = w; f.append(b); }); t.replaceWith(f); }); }); }
  function widest(n) { var g = document.createRange(); g.selectNodeContents(n); return g.getBoundingClientRect().width / (n.getBoundingClientRect().width / n.offsetWidth || 1); }
  // names on one line each, or on two when that keeps them clearly larger
  function names(box, ns, width, fits) {
    function run(two) { box.classList.toggle("two", two); return shrink(box, "--k", function () { return (!fits || fits()) && ns.every(function (n) { return widest(n) <= width() + .5; }); }, .2); }
    var one = run(false), two = one < .8 ? run(true) : 0; if (two < one * 1.12) run(false);
  }

  // ---- the folded wall ----
  function Wall(box, ns) {
    var S = { a: E, z: 1, drag: 0 }, face = box.querySelector(".fw-face"), pic = box.querySelector(".fw-pic"), stage = el("div", "fw-stage", box), wall = el("div", "fw-wall", stage), beds = [], W = 0, H = 0, t = T * R, c = Math.cos(t), s = Math.sin(t);
    ns.forEach(words);
    S.build = function () {
      W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; box.classList.remove("fw-on");
      names(face, ns, function () { return W * .885; }, function () { return face.scrollHeight <= H + 1; });
      var w = W / N, o = .4; wall.textContent = ""; stage.style.perspective = Math.round(W * 9) + "px"; el("i", "fw-shade", wall); beds = [];
      for (var i = 0; i < N; i++) [face, pic].forEach(function (src, m) {
        var p = el("div", "fw-p " + (m ? "b" : "a"), wall), q = src.cloneNode(true); p.style.width = w + 2 * o + "px"; q.removeAttribute("aria-hidden"); q.style.cssText = "position:absolute;visibility:visible;opacity:1;left:" + (o - i * w) + "px;top:0;width:" + W + "px;height:" + H + "px;" + (m ? "" : "--k:" + face.style.getPropertyValue("--k"));
        all(q, ".hero-photo").forEach(function (h) { h.classList.remove("hero-photo"); }); p.append(q); el("i", "", p);
        var x0 = (i - N / 2) * 2 * w * c - o; p.style.transform = m ? "translate3d(" + (x0 + w * c) + "px,0," + w * s + "px) rotateY(" + T + "deg)" : "translate3d(" + x0 + "px,0,0) rotateY(" + -T + "deg)";
      });
      // the flowers at its foot always face the guest
      for (var j = 0; j < 5; j++) { var b = el("div", "fw-bd", wall); b.style.backgroundPosition = [4, 58, 31, 84, 12][j] + "% 100%"; beds.push({ el: b, x: (j - 2) * .3 * W, z: w * s + W * .16 + (j % 2) * W * .03 }); }
      box.classList.add("fw-on"); S.draw();
    };
    S.draw = function () {
      var a = clamp(S.a + S.drag, -E - 1, E + 1); wall.style.transform = "translate3d(" + W / 2 + "px,0,0) scale(" + S.z.toFixed(4) + ") rotateY(" + a.toFixed(2) + "deg)";
      wall.style.setProperty("--sa", (.62 * (1 - Math.cos((a - T) * R * .92)) + .02).toFixed(3)); wall.style.setProperty("--sb", (.62 * (1 - Math.cos((a + T) * R * .92)) + .02).toFixed(3));
      beds.forEach(function (b) { b.el.style.transform = "translate3d(" + b.x.toFixed(1) + "px,0," + b.z.toFixed(1) + "px) rotateY(" + (-a).toFixed(2) + "deg)"; });
    };
    // a finger (or the mouse) turns it; let go and it goes back slowly
    box.addEventListener("dragstart", function (e) { e.preventDefault(); });
    var from = null, id; box.addEventListener("pointerdown", function (e) { from = e.clientX - S.drag * 3; id = e.pointerId; S.held = true; });
    addEventListener("pointermove", function (e) { if (from === null || e.pointerId !== id) return; S.drag = clamp((e.clientX - from) / 3, -2 * E, 2 * E); if (S.wake) S.wake(); });
    ["pointerup", "pointercancel"].forEach(function (n) { addEventListener(n, function (e) { if (e.pointerId === id) { from = null; S.held = false; S.let = performance.now(); if (S.wake) S.wake(); } }); });
    S.rest = function (now) { if (!S.held && S.drag && now - (S.let || 0) > 900) { S.drag *= .95; if (Math.abs(S.drag) < .1) S.drag = 0; } };
    fonts(S.build); return S;
  }

  // ---- the first page: the same wall, turned to the photo; by itself it turns to the names and back ----
  var Wd = main.querySelector(".fw-words"), hn = all(Wd, "h1.names .n"), start = function () {}; hn.forEach(words);
  if (Wd) fonts(function () { names(Wd.querySelector("h1.names"), hn, function () { return Wd.clientWidth; }); });
  var hb = main.querySelector(".fw-photo.fw-box");
  if (hb) (function () {
    var V = Wall(hb, all(hb, ".fw-face b")), run = 0, vis = true, t0 = 0; V.a = -E; V.draw();
    function tick(now) { run = 0; var q = ((now - t0) / 1000) % 17; V.rest(now); // 7 s the photo, 2.6 s round, 4.8 s the names, 2.6 s back
      if (V.held || V.drag) t0 = now - 1; else { var k = ease(span(q, 7, 9.6)) - ease(span(q, 14.4, 17)); V.a = -E + 2 * E * k + (1 - Math.cos(q / 17 * 6 * Math.PI)) * 2 * (1 - 2 * k); V.z = 1 - .24 * Math.sin(k * Math.PI); }
      V.draw(); go(); }
    function go() { if (!run && vis && !document.hidden && t0) run = requestAnimationFrame(tick); }
    V.wake = go; document.addEventListener("visibilitychange", go); if (window.IntersectionObserver) new IntersectionObserver(function (e) { vis = e[e.length - 1].isIntersecting; go(); }).observe(hb);
    start = function () { if (!calmly && !t0) { t0 = performance.now(); go(); } };
  })();

  // ---- the cover ----
  if (cover && cover.classList.contains("cover-fwall")) {
    try { history.scrollRestoration = "manual"; } catch (e) {} scrollTo(0, 0);
    var C = cover.classList, bd = cover.querySelector(".fw-board"), gs = bd.querySelector("strong"), room = cover.querySelector(".fw-room"), K, run = 0, t0 = performance.now(), t1 = 0, done = null, gone = false; words(gs);
    K = Wall(cover.querySelector(".fw-main"), all(cover, ".fw-face .c-names>span"));
    fonts(function () { gs.style.fontSize = ""; var fs = parseFloat(getComputedStyle(gs).fontSize), n = 0, h = bd.clientHeight * .84 - bd.querySelector("small").offsetHeight, lh = function () { return gs.offsetHeight / parseFloat(getComputedStyle(gs).lineHeight); };
      while (n++ < 34 && fs > 10 && (gs.offsetHeight > h + 1 || (fs > 11.4 && lh() > 2.5) || all(gs, ".w").some(function (w) { return w.offsetWidth > gs.clientWidth + .5; }))) { fs *= .95; gs.style.fontSize = fs + "px"; } });
    var tick = function (now) {
      run = 0; if (gone) return; var t = (now - t0) / 1000;
      if (done) { var q = (now - t1) / 1000, k = ease(span(q, .15, 3.5)); K.drag *= .9; K.a = K.a0 + (-E - K.a0) * k; K.z = 1 - .25 * Math.sin(k * Math.PI); if (q > 5.1) return done(); }
      else { K.rest(now); K.a = calmly ? E : E - 2.5 + Math.sin(t * .8 + 1.57) * 2.5 - 22 * Math.pow(Math.max(0, Math.sin(t * .42 - .6)), 6); } // (now and then a little of the photo shows)
      K.draw(); room.style.transform = "translate3d(" + ((K.a + K.drag) / T * -3.4).toFixed(3) + "%,0,0)"; if (!calmly || done) go();
    };
    var go = function () { if (!run && !document.hidden && !gone) run = requestAnimationFrame(tick); };
    K.wake = go; document.addEventListener("visibilitychange", go); go();
    cover.addEventListener("coveropen", function (e) {
      e.preventDefault(); var show = e.detail, over = false, L = [];
      function at(ms, f) { L.push(setTimeout(f, ms)); }
      function end() { if (over) return; over = true; L.forEach(clearTimeout); if (!B.classList.contains("opened")) show(); C.add("v2", "fw-gone"); setTimeout(function () { gone = true; cover.remove(); start(); }, 750); }
      cover.querySelector(".cv-skip").addEventListener("click", function (x) { x.stopPropagation(); end(); });
      scrollTo(0, 0); C.add("v1"); if (calmly) return at(300, end);
      var i = cover.querySelector(".fw-pic img"); Promise.race([i && i.decode ? i.decode().catch(function () {}) : Promise.resolve(), new Promise(function (r) { setTimeout(r, 2000); })]).then(function () { if (over) return; K.a0 = clamp(K.a + K.drag, -E, E); K.drag = 0; K.held = false; t1 = performance.now(); done = end; go(); at(8000, end); }); // (a phone that cannot keep up, or a hidden tab, still gets its letter)
    });
  } else start();

  // ---- the letter: its parts are the panels of a folding screen ----
  var n = 0; all(main, ":scope>section:not(.hero)").forEach(function (s) { if (getComputedStyle(s).display === "none") return; s.classList.add("fw-part", n++ % 2 ? "r" : "l"); });
  var ps = all(main, ":scope>section.fw-part"); [ps[1], ps[ps.length - 1]].forEach(function (s) { if (s) { s.classList.add("fw-flowers"); el("i", "fw-row", s); } });
})();
