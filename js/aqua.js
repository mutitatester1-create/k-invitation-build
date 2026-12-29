// WATERCOLOUR GARDEN (views/invite/aqua-*.ejs, public/css/tpl-aqua.css; pictures public/img/aqua/, tool/aqua/).
// Opening (invite.js "coveropen"): the cover's words run and wash away, the cover turns into the page under it, and the garden is painted
//   on a canvas: first a few wet washes bloom out in pale colour, then wide brush strokes drag across, top to bottom, each leaving the
//   painting behind it, then the last gaps fill in and the canvas makes way for the picture itself. body.wa-paint = painting,
//   body.wa-done = finished. A weak Android phone, reduced motion and the recorder (?rec) get a plain fade. Skip ends it at any time.
// Alive afterwards: the soft copy under the painting breathes (CSS), flowers keep blooming in wet paint along the garden's edges and
//   fade back into it, petals drift and now and then a butterfly crosses. The letter's sections are wiped in with a brush (CSS mask) and
//   painted flowers bloom at their corners.
(function () {
  "use strict";
  var B = document.body; if (!B.classList.contains("layout-aqua")) return;
  var Q = new URLSearchParams(location.search), nav = navigator, android = /Android/i.test(nav.userAgent), rec = Q.has("rec"), embed = B.classList.contains("embed");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var low = !!(nav.connection && nav.connection.saveData) || (android && ((nav.deviceMemory && nav.deviceMemory <= 3) || nav.hardwareConcurrency <= 4));
  if (low) B.classList.add("wa-low");
  var VK = (B.dataset.wa || "1:0").split(":"), V = VK[0], K = VK[1] || "0";
  function src(n) { return "/img/aqua/" + n + ".webp?v=" + V; }
  function load(n) { return new Promise(function (ok) { var i = new Image(); i.decoding = "async"; i.onload = i.onerror = function () { ok(i); }; i.src = src(n); }); }
  var stage = document.querySelector(".wa-stage"), cover = document.getElementById("cover"), blooms = stage && stage.querySelector(".wa-blooms");
  var FLOWERS = ["rose", "peony", "ranunc", "bud"], POOLS = ["blot-a", "blot-b", "blot-a", "blot-b"];
  var rnd = function (a, b) { return a + Math.random() * (b - a); };

  // ---------- the opening ----------
  if (cover && cover.classList.contains("cover-aqua")) cover.addEventListener("coveropen", function (e) {
    e.preventDefault();
    var done = e.detail, over = false, timers = [], C = cover.classList, cv = null;
    function at(f, ms) { timers.push(setTimeout(f, ms)); }
    function finish() {
      if (over) return; over = true; timers.forEach(clearTimeout); B.classList.add("wa-paint", "wa-done"); C.add("wa-gone"); done();
      setTimeout(function () { cover.remove(); if (cv) cv.remove(); }, 500); live();
    }
    cover.querySelector(".wa-skip").addEventListener("click", function (x) { x.stopPropagation(); finish(); });
    C.add("wa-go");
    if (reduce || rec || low || !stage) { at(function () { C.add("wa-clear"); B.classList.add("wa-paint"); }, 500); return at(finish, 1500); }
    // the paint is ready before the brush starts (the scene is preloaded), at the latest after 2.5 s
    var need = ["scene-" + K, "wash-" + K, "brush-a", "brush-b", "brush-c", "blot-a-" + K, "blot-c-" + K, "blot-d-" + K].map(load), began = false;
    function go(imgs) {
      if (began || over) return; began = true;
      at(function () { C.add("wa-clear"); B.classList.add("wa-paint"); cv = paint(imgs || [], function () { at(finish, 900); }); }, 650);
      at(finish, 9000);
    }
    Promise.all(need).then(go); at(go, 2500);
  });

  // the painting: two masks are built up stamp by stamp (washes for the pale under-layer, brush strokes for the painting), and every
  // frame the canvas shows the wash and the painting through them
  function paint(imgs, end) {
    var scene = imgs[0], wash = imgs[1], brushes = imgs.slice(2, 5), blots = imgs.slice(5, 8);
    if (!scene || !scene.naturalWidth) { end(); return null; }
    var W = stage.clientWidth, H = stage.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2), cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    var cv = document.createElement("canvas"); cv.className = "wa-cv"; cv.width = cw; cv.height = ch; stage.insertBefore(cv, blooms);
    function layer() { var c = document.createElement("canvas"); c.width = cw; c.height = ch; return c; }
    var mA = layer(), mB = layer(), lA = layer(), lB = layer(), x = cv.getContext("2d"), a = mA.getContext("2d"), b = mB.getContext("2d"), la = lA.getContext("2d"), lb = lB.getContext("2d");
    // the wet washes: big pigment blooms that spread out over the first second and a half
    var washes = [[.3, .42, 1], [.72, .4, .9], [.5, .62, 1.15], [.22, .78, .9], [.78, .8, .95], [.5, .3, .8], [.5, .9, 1]].map(function (w, i) {
      return { x: w[0] * cw, y: w[1] * ch, s: w[2] * cw * .75, t0: i * 170, d: 1500, img: blots[i % blots.length] };
    });
    // the brush: wide strokes from the top down, left to right and back, each a little crooked
    var strokes = [], N = 9, t = 700;
    for (var i = 0; i < N; i++) {
      var y = (.16 + i * (.84 / (N - 1))) * ch, rtl = i % 2 === 1, br = brushes[i % brushes.length];
      strokes.push({ y: y + rnd(-.02, .02) * ch, h: ch * rnd(.17, .21), x0: -.08 * cw, w: cw * 1.16, rtl: rtl, rot: rnd(-.07, .07), t0: t, d: rnd(420, 560), img: br, tip: blots[i % blots.length], p: 0 });
      t += rnd(250, 330);
    }
    var t0 = performance.now(), fill = t + 500, T = fill + 900;
    function stamp(ctx, img, cx, cy, w, h, rot, alpha) { if (!img || !img.naturalWidth) return; ctx.save(); ctx.globalAlpha = alpha; ctx.translate(cx, cy); ctx.rotate(rot); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore(); }
    function frame(now) {
      var e = now - t0;
      a.clearRect(0, 0, cw, ch);
      washes.forEach(function (w) { var p = Math.max(0, Math.min(1, (e - w.t0) / w.d)); if (p > 0) { var k = 1 - Math.pow(1 - p, 3), s = w.s * (.25 + .9 * k); stamp(a, w.img, w.x, w.y, s, s, w.t0, .55 + .45 * p); } });
      strokes.forEach(function (s) {
        var p = Math.max(0, Math.min(1, (e - s.t0) / s.d)); p = 1 - Math.pow(1 - p, 2); if (p <= s.p) return;
        // only the new part of the stroke: the brush image cut at where the brush has got to
        var img = s.img, iw = img.naturalWidth, ih = img.naturalHeight; if (!iw) return;
        b.save(); b.translate(s.x0 + s.w / 2, s.y); b.rotate(s.rot); if (s.rtl) b.scale(-1, 1);
        var sx = iw * s.p, sw = iw * (p - s.p) + 1, dx = -s.w / 2 + s.w * s.p;
        b.drawImage(img, sx, 0, Math.min(sw, iw - sx), ih, dx, -s.h / 2, s.w * (p - s.p) + 1, s.h);
        // the wet head of the brush: a soft drop at the tip, so the front of the stroke is round and runs a little
        if (p < 1 && s.tip && s.tip.naturalWidth) { var tx = -s.w / 2 + s.w * p, th = s.h * 1.05; b.globalAlpha = .55; b.drawImage(s.tip, tx - th * .55, -th / 2, th, th); }
        b.restore(); s.p = p;
      });
      if (e > fill) { b.save(); b.globalAlpha = Math.min(1, (e - fill) / 900) * .2; b.fillRect(0, 0, cw, ch); b.restore(); }
      la.globalCompositeOperation = "copy"; la.drawImage(mA, 0, 0); la.globalCompositeOperation = "source-in"; if (wash && wash.naturalWidth) la.drawImage(wash, 0, 0, cw, ch);
      lb.globalCompositeOperation = "copy"; lb.drawImage(mB, 0, 0); lb.globalCompositeOperation = "source-in"; lb.drawImage(scene, 0, 0, cw, ch);
      x.clearRect(0, 0, cw, ch); x.globalAlpha = Math.max(0, 1 - Math.max(0, e - fill) / 900); x.drawImage(lA, 0, 0); x.globalAlpha = 1; x.drawImage(lB, 0, 0);
      if (e < T) requestAnimationFrame(frame); else { x.clearRect(0, 0, cw, ch); x.drawImage(scene, 0, 0, cw, ch); B.classList.add("wa-done"); end(); }
    }
    requestAnimationFrame(frame);
    // flowers bloom in the wet paint as the brush reaches the bottom of the garden
    setTimeout(function () { [[.16, .87, .24], [.84, .85, .22], [.5, .95, .18], [.08, .66, .16], [.92, .62, .16]].forEach(function (s, i) { setTimeout(function () { bloom(s[0], s[1], s[2]); }, i * 260); }); }, t - 600);
    return cv;
  }

  // ---------- alive ----------
  // places along the garden's bushes and the arch where flowers may come up: [x, y] as parts of the painting
  var SPOTS = [[.1, .86], [.22, .9], [.34, .94], [.62, .93], [.76, .88], [.9, .85], [.06, .7], [.94, .66], [.2, .5], [.8, .5], [.3, .36], [.7, .36], [.5, .3], [.14, .78], [.86, .76]];
  var live_on = false, shown = [];
  function bloom(fx, fy, fs) {
    if (!blooms) return;
    var d = document.createElement("div"), n = FLOWERS[Math.floor(Math.random() * FLOWERS.length)], pool = document.createElement("img"), fl = document.createElement("img");
    d.className = "wa-b"; d.style.cssText = "--x:" + (fx * 100).toFixed(1) + "%;--y:" + (fy * 100).toFixed(1) + "%;--s:" + (fs * 100).toFixed(1) + "%;--r:" + rnd(-25, 25).toFixed(0) + "deg";
    pool.className = "bl"; pool.alt = ""; pool.src = src(POOLS[Math.floor(Math.random() * POOLS.length)] + "-" + K);
    fl.className = "fl sway"; fl.alt = ""; fl.src = src(n + "-" + K); fl.style.animationDelay = ".25s," + rnd(3, 5).toFixed(1) + "s";
    d.appendChild(pool); d.appendChild(fl); blooms.appendChild(d); shown.push(d);
    if (shown.length > 9) { var old = shown.shift(); old.classList.add("out"); setTimeout(function () { old.remove(); }, 2600); }
  }
  function live() {
    if (live_on || !stage) return; live_on = true;
    if (reduce || rec || embed) return;
    var on = true, last = -1;
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { on = es[0].isIntersecting; stage.classList.toggle("rest", !on); }).observe(stage);
    setInterval(function () {
      if (!on || document.hidden) return;
      var k; do { k = Math.floor(Math.random() * SPOTS.length); } while (k === last); last = k;
      bloom(SPOTS[k][0] + rnd(-.03, .03), SPOTS[k][1] + rnd(-.02, .02), rnd(.12, .2));
    }, low ? 4200 : 2300);
    if (low) return;
    // drifting petals and a butterfly
    var fx = document.createElement("div"); fx.className = "wa-fx"; fx.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 6; i++) { var p = new Image(); p.alt = ""; p.src = src("pt" + (i % 6) + "-" + K); p.style.cssText = "--x:" + rnd(4, 92).toFixed(0) + "%;--s:" + rnd(16, 26).toFixed(0) + "px;--d:" + rnd(13, 19).toFixed(1) + "s;--w:" + (i * 2.6 + rnd(0, 2)).toFixed(1) + "s"; fx.appendChild(p); }
    var f = new Image(); f.alt = ""; f.className = "fly"; f.src = src("fly-" + K); f.style.cssText = "--s:" + rnd(40, 52).toFixed(0) + "px;--w:4s"; fx.appendChild(f);
    B.appendChild(fx);
  }
  if (!cover || !cover.classList.contains("cover-aqua")) { B.classList.add("wa-paint", "wa-done"); live(); }

  // ---------- the letter ----------
  var main = document.querySelector("main.inv-card"); if (!main) return;
  var secs = [].slice.call(main.querySelectorAll(":scope>section.reveal:not(.hero)"));
  secs.forEach(function (s, i) {
    if (i % 2) s.classList.add("wa-r");
    s.addEventListener("animationend", function (x) { if (x.target === s && /waWipe/.test(x.animationName)) s.classList.add("wa-wiped"); });
    var right = i % 2 === 1, c = document.createElement("div"), f = document.createElement("div");
    c.className = "wa-cf " + (right ? "tr" : "tl"); c.setAttribute("aria-hidden", "true"); var ci = new Image(); ci.alt = ""; ci.className = "c"; ci.loading = "lazy"; ci.src = src("corner-" + K); c.appendChild(ci);
    f.className = "wa-cf " + (right ? "bl" : "br"); f.setAttribute("aria-hidden", "true");
    var fb = new Image(); fb.alt = ""; fb.className = "b"; fb.loading = "lazy"; fb.src = src(POOLS[i % 2] + "-" + K); fb.style.cssText = "inset:-30%;width:160%;height:160%";
    var ff = new Image(); ff.alt = ""; ff.className = "f"; ff.loading = "lazy"; ff.src = src(FLOWERS[i % FLOWERS.length] + "-" + K);
    f.appendChild(fb); f.appendChild(ff); if (i) s.prepend(c); s.appendChild(f); // the first section sits under the wreaths: no bouquet there
  });
})();
