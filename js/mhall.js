// GOLDEN MIRROR HALL (views/invite/mhall-*.ejs, public/css/tpl-mhall.css): the satin curtain, the walk through the gate, the lively letter.
//   curtain: one small canvas; the closed cloth is drawn in rows, each row gathered to the side as far as the tied curtain's edge is there
//   (data-edge, measured by tool/mirrorgate/cut.py), with a little sway. No WebGL.
//   opening (invite.js "coveropen"): the chandeliers light up, the curtains draw aside, the view walks through the gate, past oval mirrors, to the last
//   one with the couple in it (mh-near), then through its glass into the letter. Skip, reduced motion, weak phones, recording: a short fade.
//   letter: a pearl garland between two parts; what is off the screen, or a hidden tab, stands still.
(function () {
  var B = document.body; if (!B.classList.contains("layout-mhall")) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, QS = new URLSearchParams(location.search), rec = QS.has("rec"), embed = B.classList.contains("embed");
  var lite = /Android/i.test(navigator.userAgent) && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
  var cover = document.getElementById("cover"), main = document.querySelector("main.inv-card"); if (!main) return;
  var all = function (r, s) { return r ? [].slice.call(r.querySelectorAll(s)) : []; };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); }, span = function (t, a, b) { return clamp((t - a) / (b - a), 0, 1); }, ease = function (t) { return t * t * (3 - 2 * t); };
  if (lite) B.classList.add("mh-lite");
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

  // ---- the satin curtain ----
  function Cloth(cv) {
    var S = {}, x = cv.getContext("2d"), E = [], W, H, N = 0, satin = new Image(), tied = new Image(); try { E = JSON.parse(cv.dataset.edge); } catch (e) {} if (E.length < 8) E = Array(64).fill(.5);
    var edge = function (v) { var p = clamp(v, 0, 1) * (E.length - 1), i = Math.floor(p); return E[i] + ((E[i + 1] === undefined ? E[i] : E[i + 1]) - E[i]) * (p - i); };
    S.size = function () { var d = Math.min(devicePixelRatio || 1, 2); W = cv.width = Math.max(40, Math.round(cv.offsetWidth * d)); H = cv.height = Math.max(40, Math.round(cv.offsetHeight * d)); N = Math.min(260, Math.round(H / 3)); };
    // q: 0 closed .. 1 tied back; t: seconds, for the sway
    S.draw = function (q, t) {
      x.clearRect(0, 0, W, H); if (!satin.naturalWidth) return; var half = W / 2, sw = satin.naturalWidth, sh = satin.naturalHeight;
      [0, 1].forEach(function (m) {
        x.save(); if (m) { x.translate(W, 0); x.scale(-1, 1); }
        for (var i = 0; i < N; i++) {
          var v = i / N, y = v * H, k = ease(clamp(q * 1.5 - .5 * (1 - v), 0, 1)), w = half * (1.012 + (edge(v) * .62 - 1.012) * k) + Math.sin(t * .9 + v * 3.2 + m) * half * .012 * v * (1 - q * .6) * (q ? 1 : .25);
          if (!q) w = Math.max(w, half + 1); // (closed: no gap in the middle)
          x.drawImage(satin, 0, v * sh, sw, sh / N + .6, 0, y, w, H / N + 1); // the folds come closer together as it is gathered
          if (k > .02) { x.fillStyle = "rgba(70,40,20," + (.16 * k).toFixed(3) + ")"; x.fillRect(0, y, w, H / N + .4); }
        }
        if (q > .7 && tied.naturalWidth) { x.globalAlpha = ease(span(q, .7, 1)); x.drawImage(tied, 0, 0, half * .62, H); x.globalAlpha = 1; }
        x.restore();
      });
      var g = x.createLinearGradient(0, 0, 0, H * .16); g.addColorStop(0, "rgba(40,18,8,.62)"); g.addColorStop(1, "rgba(40,18,8,0)"); x.globalCompositeOperation = "source-atop"; x.fillStyle = g; x.fillRect(0, 0, W, H * .16); x.globalCompositeOperation = "source-over"; // the shadow of the gate
    };
    satin.onload = function () { if (S.once) S.once(); }; satin.src = cv.dataset.satin; S.tie = function () { if (!tied.src) tied.src = cv.dataset.tied; }; S.size(); return S;
  }

  // ---- the cover ----
  if (cover && cover.classList.contains("cover-mhall")) {
    try { history.scrollRestoration = "manual"; } catch (e) {} scrollTo(0, 0);
    var C = cover.classList, one = function (s) { return cover.querySelector(s); }, wr = one(".mh-write"), cn = all(wr, ".c-names>span"), bd = one(".mh-board"), gs = bd.querySelector("strong"), ln = one(".mh-ln"), front = one(".mh-front"), hall = one(".mh-hall"), last = one(".mh-last"), walk = one(".mh-walk"), film = last.querySelector("video"), calmly = reduce || rec || lite;
    words(gs); cn.forEach(words); all(ln, "b").forEach(words);
    fonts(function () {
      names(wr, cn, function () { return wr.clientWidth; }, function () { return wr.scrollHeight <= wr.clientHeight + 1; });
      var H = innerHeight; names(ln, all(ln, "b"), function () { return ln.clientWidth; }, function () { return ln.offsetTop + ln.offsetHeight < H - 8; });
      gs.style.fontSize = ""; var fs = parseFloat(getComputedStyle(gs).fontSize), n = 0, room = bd.clientHeight * .8, lh = function () { return gs.offsetHeight / parseFloat(getComputedStyle(gs).lineHeight); };
      while (n++ < 34 && fs > 10 && (gs.offsetHeight > room + 1 || (fs > 11.4 && lh() > 2.5) || all(gs, ".w").some(function (w) { return w.offsetWidth > gs.clientWidth + .5; }))) { fs *= .95; gs.style.fontSize = fs + "px"; }
    });
    var K = Cloth(one(".mh-cloth")), t0 = performance.now(), t1 = 0, run = 0, frame = 0, done = null, gone = false, veil = el("i", "mh-veil", one(".mh-scene")), W, H;
    // the mirrors on the way: how far they are, and where they hang (parts of the screen's height)
    var M = [[2.1, -.36, -.03], [2.75, .4, -.08], [3.4, -.42, .02], [4.05, .34, .03], [4.7, -.3, -.07], [5.35, .33, -.04]].map(function (a) { return { d: a[0], x: a[1], y: a[2] }; });
    function hang() { if (walk.firstChild) return; var P = []; try { P = JSON.parse(walk.dataset.pics) || []; } catch (e) {} // one mirror for each of the couple's other photos, each shown once; no empty mirrors: with a single photo only the last mirror stands there (owner, 2026-12-26)
      P = P.slice(0, M.length); M = P.map(function (p, n) { var m = M[P.length > 3 ? n : n * 2 + n % 2]; m.pic = p; return m; });
      M.slice().reverse().forEach(function (m) { m.el = el("span", "", walk); var g = el("i", m.pic ? "ph" : "", m.el); if (m.pic) { var f = el("img", "", g); f.alt = ""; f.style.objectPosition = m.pic[1]; f.onerror = function () { m.el.remove(); m.el = null; }; f.src = m.pic[0]; } var i = el("img", "", m.el); i.alt = ""; i.src = walk.dataset.mirror; }); }
    function size() { W = innerWidth; H = cover.offsetHeight || innerHeight; K.size(); frame = 0; }
    function tick(now) {
      run = 0; if (gone) return; var t = (now - t0) / 1000;
      if (!done) { if (calmly || !(frame++ % 3)) K.draw(0, calmly ? 0 : t); if (!calmly) go(); return; }
      var q = (now - t1) / 1000, cam = 5.1 * Math.pow(span(q, 1.7, 5.6), 1.25) * (1 - .12 * Math.sin(span(q, 1.7, 5.6) * Math.PI)); // where the view stands: the gate is at 1, the last mirror at 6.1
      if (q < 4) K.draw(ease(span(q, .55, 2.7)), t);
      // the gate comes near and passes
      var fd = 1 - cam, fs = 1 / Math.max(fd, .09); front.style.transform = "scale(" + fs.toFixed(4) + ")"; front.style.opacity = 1 - span(cam, .72, .9); if (cam > .92) front.style.visibility = "hidden";
      hall.style.transform = "translateX(-50%) scale(" + (1.01 + .6 * ease(span(q, 1.2, 7.6))).toFixed(4) + ")";
      M.forEach(function (m) { if (!m.el) return; var d = m.d - cam, s = .62 / Math.max(d, .1), o = cam > .25 && d > .16 ? span(d, .16, .42) * span(m.d - cam, 4.6, 3.4) : 0; m.el.style.opacity = o.toFixed(3); m.el.style.transform = "translate3d(" + (m.x * H * s).toFixed(1) + "px," + ((m.y * s + Math.sin(t * 1.1 + m.d * 2) * .006) * H).toFixed(1) + "px,0) scale(" + s.toFixed(4) + ") rotate(" + (Math.sin(t * .8 + m.d) * 1.6).toFixed(2) + "deg)"; });
      var through = span(q, 7.1, 8.3), ls = 1 / (6.1 - cam) + ease(span(q, 5.6, 7.1)) * .03; ls *= Math.exp(through * through * 2.3);
      last.style.opacity = span(cam, .5, 1.6) ; last.style.transform = "translate3d(0," + (-.075 * H * Math.min(1, ls) * (1 - ease(through))).toFixed(1) + "px,0) scale(" + ls.toFixed(4) + ")"; veil.style.opacity = ease(span(through, .45, 1));
      C.toggle("mh-near", q > 5.1); C.toggle("mh-past", q > 7.05); if (q > 8.35) return done(); go();
    }
    function go() { if (!run && !document.hidden && !gone) run = requestAnimationFrame(tick); }
    K.once = function () { frame = 0; if (calmly) tick(performance.now()); }; size(); addEventListener("resize", function () { if (gone) return; size(); go(); }); document.addEventListener("visibilitychange", go); go();
    // the rest of the pictures come when the cover stands
    var loaded = false, load = function () { if (loaded) return; loaded = true; all(last, "[data-src]").forEach(function (i) { i.src = i.dataset.src; if (i.tagName === "VIDEO") i.preload = "auto"; }); K.tie(); hang(); C.add("mh-live"); };
    if (!calmly) { if (document.readyState === "complete") setTimeout(load, 300); else addEventListener("load", function () { setTimeout(load, 300); }); }
    cover.addEventListener("coveropen", function (e) {
      e.preventDefault(); var show = e.detail, over = false, T = [];
      function at(ms, f) { T.push(setTimeout(f, ms)); }
      function end() { if (over) return; over = true; T.forEach(clearTimeout); if (!B.classList.contains("opened")) show(); C.add("v2", "mh-gone"); if (film) film.pause(); setTimeout(function () { gone = true; cover.remove(); }, 650); }
      one(".cv-skip").addEventListener("click", function (x) { x.stopPropagation(); end(); });
      scrollTo(0, 0); C.add("v1", "mh-lit"); if (calmly) return at(300, end);
      load(); if (film) film.play().catch(function () {}); var i = last.querySelector(".mh-glass img"), ready = Promise.all([i, last.querySelector(".mh-mf")].map(function (m) { return m && m.decode ? m.decode().catch(function () {}) : 0; }));
      Promise.race([ready, new Promise(function (r) { setTimeout(r, 2000); })]).then(function () { if (over) return; size(); t1 = performance.now(); done = end; go(); at(11000, end); }); // (a phone that cannot keep up, or a hidden tab, still gets its letter)
    });
  }

  // ---- the first page and the letter ----
  var Wd = main.querySelector(".mh-words"), ns = all(Wd, ".n"); ns.forEach(words);
  if (Wd) fonts(function () { names(Wd.querySelector("h1.names"), ns, function () { return Wd.clientWidth; }); });
  var move = all(main, ".mh-top"), n = 0;
  all(main, ":scope>section:not(.hero)").forEach(function (s) { if (getComputedStyle(s).display === "none") return; s.classList.add("mh-part"); var g = el("div", "mh-swag"); g.style.animationDelay = -(n++ * 1.7) + "s"; s.prepend(g); move.push(g); });
  if (window.IntersectionObserver) { var io = new IntersectionObserver(function (es) { es.forEach(function (x) { x.target.classList.toggle("mh-off", !x.isIntersecting); }); }, { rootMargin: "60px 0px" }); move.forEach(function (f) { io.observe(f); }); }
  document.addEventListener("visibilitychange", function () { B.classList.toggle("mh-asleep", document.hidden); });
})();
