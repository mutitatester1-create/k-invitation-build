// GOLDEN LOOM (layout "loom"; views/invite/loom-cover.ejs, public/css/tpl-loom.css).
// Cover, through invite.js's "coveropen" event (the cover has data-own):
//   1 weave   the shuttle flies from side to side; row by row the finished cloth is drawn behind it (one small drawImage a row,
//             nothing is redrawn), gold threads run from the woven edge to the shuttle, the names come up with the edge
//   2 shine   the cloth is swapped for its rows (one small canvas each) that ripple while light runs over them
//   3 unweave the rows leave to the left and the right in turn, from the middle outward; the letter is already under them
//   A weak Android phone skips the canvas weaving: the rows themselves slide in and out (transforms only). Reduced motion and the
//   story recorder (?rec) see the finished cloth, still. Skip ends it at any time.
// Letter: one thread from the spool down to the tassel: stitches down a section's edge, across the woven band, down the other edge.
//   Every piece is a picture in two boxes moved against each other (transforms only), shown as far as the needle has come.
(function () {
  "use strict";
  var body = document.body; if (!body.classList.contains("layout-loom")) return;
  var Q = new URLSearchParams(location.search), nav = navigator, android = /Android/i.test(nav.userAgent);
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, rec = Q.has("rec"), embed = body.classList.contains("embed");
  var low = !!(nav.connection && nav.connection.saveData) || (android && ((nav.deviceMemory && nav.deviceMemory <= 3) || nav.hardwareConcurrency <= 4));
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function pic(src) { var im = new Image(); im.decoding = "async"; im.src = src; im.ok = new Promise(function (r) { im.onload = function () { r(true); }; im.onerror = function () { r(false); }; }); return im; }
  function ease(x) { return x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x); }

  // ================= the cover =================
  var cover = $("#cover");
  if (cover && cover.classList.contains("cover-loom")) (function () {
    var k = cover.dataset.silk || 0, border = pic("/img/loom/cloth-top-" + k + ".webp"), silk = pic("/img/loom/silk-" + k + ".webp"), motif = pic("/img/loom/motif.webp");
    var cv = $(".lm-weave", cover), lv = $(".lm-live", cover), box = $(".lm-rows", cover), sh = $(".lm-shuttle", cover), front = $(".lm-front", cover), fitEl = $(".lm-fit", cover), inn = $(".lm-in", cover), inn2 = $(".lm-in2", cover);
    var OV = 12, FR = 130 /* loose thread ends */, W, H, dpr, h0, bh, cloth = null, rows = [], ready = false, started = false;
    // the finished cloth, once, off the screen: plain silk, the woven border on top and (turned over) at the bottom
    function compose() {
      W = cover.clientWidth; H = cover.clientHeight; dpr = Math.min(window.devicePixelRatio || 1, android || W > 700 ? 1.5 : 2);
      var fw = W + OV * 2, n = 1, r = border.naturalHeight / border.naturalWidth; while (fw / n * r > H * .27 && n < 5) n++;
      var tw = fw / n; bh = tw * r; h0 = Math.round(bh * .6);
      cloth = cloth || document.createElement("canvas"); cloth.width = Math.round(fw * dpr); cloth.height = Math.round(H * dpr);
      var c = cloth.getContext("2d"), s = 210 * dpr * (W > 700 ? 1.3 : 1), x, y, i;
      for (y = 0; y < cloth.height; y += s) for (x = 0; x < cloth.width; x += s) c.drawImage(silk, x, y, s + 1, s + 1);
      [0, 1].forEach(function (b) { for (i = 0; i < n; i++) { c.save(); c.scale(dpr, dpr); c.translate((i + (i % 2 ? 1 : 0)) * tw, b ? H : 0); c.scale(i % 2 ? -1 : 1, b ? -1 : 1); c.drawImage(border, 0, 0, tw + .5, bh); c.restore(); } });
      // small gold flowers in the plain silk, in turned rows, kept clear of the names
      var m = W > 700 ? 46 : Math.max(24, W * .072), gx = m * 2.3, gy = m * 1.25, free = (fitNames(), inn.offsetHeight) / 2 + m * .7, row = 0; c.save(); c.scale(dpr, dpr); c.globalCompositeOperation = "multiply"; c.globalAlpha = .8;
      if (motif.naturalWidth) for (y = H / 2 - free; y > bh + m * .55; y -= gy, row++) for (x = (row % 2) * gx / 2 + (fw / 2) % gx - gx; x < fw + gx; x += gx) [y, H - y].forEach(function (yy) { c.drawImage(motif, x - m / 2, yy - m / 2, m, m * 1.04); });
      c.restore();
      cover.style.setProperty("--h0", h0 + "px");
      cv.width = Math.round(W * dpr); cv.height = cloth.height;
      slice(0, W, H - h0, h0);
      sh.style.transform = "translate3d(" + (W * .5 - sh.offsetWidth / 2) + "px," + (H - h0 - sh.offsetHeight * .62) + "px,0)";
    }
    // the names in the cloth as large as they fit: one line each when they can, always between the two borders
    function fitNames() {
      var ns = $(".lm-ns", cover); ns.style.fontSize = ""; var room = H - (bh || H * .2) * 2 - 8, base = parseFloat(getComputedStyle(ns).fontSize), z = 1, wide = 0;
      ns.style.whiteSpace = "nowrap"; [].forEach.call(ns.children, function (s) { var g = document.createRange(); g.selectNodeContents(s); wide = Math.max(wide, g.getBoundingClientRect().width); });
      var have = ns.clientWidth; if (wide > have) { z = have / wide * .98; if (z < .45) { z = .45; ns.style.whiteSpace = "normal"; } }
      for (var i = 0; i < 12; i++) { ns.style.fontSize = base * z + "px"; if (inn.offsetHeight <= room) break; z *= .92; }
      if (inn.offsetHeight > room) inn2.style.zoom = Math.max(.5, room / inn.offsetHeight).toFixed(3);
    }
    // copy a piece of the finished cloth to the loom (whole device pixels, so no seams show)
    function slice(x0, x1, y, h) {
      var a = Math.max(0, Math.floor(x0 * dpr)), b = Math.min(cv.width, Math.ceil(x1 * dpr)), t = Math.round(y * dpr), u = Math.round((y + h) * dpr), o = Math.round(OV * dpr);
      if (b > a && u > t) cv.getContext("2d").drawImage(cloth, a + o, t, b - a, u - t, a, t, b - a, u - t);
    }
    function makeRows(hh) {
      box.textContent = ""; rows = []; var n = Math.max(8, Math.round(H / hh)), h = Math.ceil(H / n);
      for (var i = 0; i * h < H; i++) {
        var c = document.createElement("canvas"), t = Math.round(i * h * dpr), u = Math.min(cloth.height, Math.round((i + 1) * h * dpr) + 1); if (u <= t) break;
        // the end that comes past last (right for the rows that leave to the left) has loose gold and ivory threads
        var o = i % 2 ? FR : 0, g = c.getContext("2d"), q, z, yy, v; c.width = cloth.width + Math.round(FR * dpr); c.height = u - t; g.drawImage(cloth, 0, t, cloth.width, u - t, Math.round(o * dpr), 0, cloth.width, u - t);
        g.scale(dpr, dpr); g.lineWidth = 1; for (q = 1; q < h; q += 2.2) { z = 26 + ((q * 37 + i * 53) % 100); yy = q + .3; v = i % 2 ? [FR + 2, FR - z] : [W + OV * 2 - 2, W + OV * 2 + z]; g.strokeStyle = (q * 10 + i) % 3 < 1 ? "rgba(150,118,70,.55)" : "rgba(190,140,56,.95)"; g.beginPath(); g.moveTo(v[0], yy); g.quadraticCurveTo((v[0] + v[1]) / 2, yy + 1.5, v[1], yy + ((q * 7) % 5) - 2); g.stroke(); }
        c.style.cssText = "left:" + (-OV - o) + "px;top:" + i * h + "px;width:" + (W + OV * 2 + FR) + "px;height:" + (u - t) / dpr + "px"; box.appendChild(c); rows.push(c);
      }
    }
    // title, names and button always fit between the beam and the cloth, whatever the phone's height and the names' length
    function fit() {
      if (started) return; var room = front.clientHeight - 4, w = front.clientWidth, z = innerWidth >= 768 ? 1.5 : 1; fitEl.style.zoom = ""; // larger on tablets
      for (; z > .55; z -= .03) { fitEl.style.width = w / z + "px"; if (fitEl.offsetHeight * z <= room) break; } // the text wraps less as it gets smaller, so each size is measured
      fitEl.style.width = ""; if (Math.abs(z - 1) > .01) fitEl.style.zoom = z.toFixed(3);
    }
    function setup() { if (started || !cover.isConnected) return; try { compose(); ready = true; } catch (e) { ready = false; } fit(); if (ready) cover.classList.add("lm-ready"); }
    Promise.all([border.ok, silk.ok, motif.ok]).then(function (r) { if (r[0] && r[1]) setup(); fit(); });
    fit(); addEventListener("resize", setup); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); setTimeout(fit, 1200);

    cover.addEventListener("coveropen", function (e) {
      e.preventDefault(); if (started) return;
      var done = e.detail, over = false, timers = [], raf = 0, anims = [];
      function at(f, ms) { timers.push(setTimeout(f, ms)); }
      function clean() { cover.remove(); [cloth, cv, lv].concat(rows).forEach(function (c) { if (c) c.width = c.height = 0; }); } // gives the phone its memory back
      function finish(quick) { // the letter shows; the rows leave over it
        if (over) return; over = true; timers.forEach(clearTimeout); cancelAnimationFrame(raf); done();
        if (quick || !rows.length || !rows[0].animate) { cover.classList.add("lm-out", "lm-gone"); return setTimeout(clean, 650); }
        cover.classList.add("lm-out"); anims.forEach(function (a) { a.cancel(); });
        var mid = (rows.length - 1) / 2, far = W + OV * 2 + FR + 4, last = 0;
        rows.forEach(function (c, i) { var d = Math.abs(i - mid) * (520 / rows.length) + (i % 2 ? 90 : 0), t = low ? 700 : 880; last = Math.max(last, d + t);
          c.animate([{ transform: "translate3d(0,0,0)" }, { transform: "translate3d(" + (i % 2 ? far : -far) + "px,0,0)" }], { duration: t, delay: d, easing: "cubic-bezier(.55,.02,.55,1)", fill: "both" }); });
        setTimeout(clean, last + 80);
      }
      $(".lm-skip", cover).addEventListener("click", function (x) { x.stopPropagation(); finish(true); });
      setup(); started = true;
      if (!ready) { cover.classList.add("lm-calm"); return at(function () { finish(true); }, 900); }
      if (reduce || rec) { slice(0, W, 0, H); cover.classList.add("lm-calm"); $(".lm-bg", cover).style.display = "none"; return at(function () { finish(true); }, rec ? 2600 : 1700); }
      makeRows(low ? 46 : W > 700 ? 34 : 25);
      function shine() {
        cover.classList.add("lm-cloth", "lm-shine"); inn.style.transform = "translateY(-50%)"; inn2.style.transform = "none"; sh.style.display = "none";
        if (!low) rows.forEach(function (c, i) { if (c.animate) anims.push(c.animate([0, 5, -4, 2.4, -1, 0].map(function (x) { return { transform: "translate3d(" + x + "px,0,0)" }; }), { duration: 1500, delay: i * 14, easing: "ease-in-out" })); });
        at(finish, 1650);
      }
      if (low) { // no canvas weaving: the rows come in from both sides, from the bottom up
        cover.classList.add("lm-cloth"); $(".lm-bg", cover).style.cssText = "display:block;z-index:0"; inn.style.visibility = "visible"; sh.style.display = "none";
        var n = rows.length; rows.forEach(function (c, i) { if (c.animate) c.animate([{ transform: "translate3d(" + (i % 2 ? 105 : -105) + "%,0,0)" }, { transform: "translate3d(0,0,0)" }], { duration: 620, delay: (n - 1 - i) * 70, easing: "cubic-bezier(.3,.6,.25,1)", fill: "backwards" }); });
        if (inn.animate) inn.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: n * 45, fill: "backwards" });
        return at(function () { $(".lm-bg", cover).style.display = "none"; shine(); }, n * 70 + 640);
      }
      weave(shine);

      function weave(then) {
        var rh = W > 700 ? 6 : 4, top = H - h0, R = Math.ceil(top / rh), P = Math.max(7, Math.min(9, Math.round(top / 92))), per = Math.ceil(R / P), D = 370, LAG = 130, T0 = 260;
        var sw = sh.offsetWidth, shh = sh.offsetHeight, span = W + sw * 1.3, prev = new Float32Array(R), lc = lv.getContext("2d"), t0 = 0;
        var x00 = W * .5 - sw / 2, y00 = top - shh * .62, box0 = inn.offsetHeight, inTop = (H - box0) / 2;
        lv.width = cv.width; lv.height = cv.height; lc.scale(dpr, dpr); lc.lineWidth = 1; inn.style.visibility = "hidden";
        // where the shuttle is on its way across (0..1), a little slower at the turns
        function way(u) { return u <= 0 ? 0 : u >= 1 ? 1 : u * .55 + ease(u) * .45; }
        function frame(now) {
          if (over) return; if (!t0) t0 = now; var t = now - t0 - T0, p = Math.max(0, Math.floor(t / D)), j, r, yb = top - p * per * rh;
          lc.clearRect(0, 0, W, H);
          // from its rest the shuttle first slides off to the left, then flies
          var ltr = p % 2 === 0, u = way((t - p * D) / D), sx = t < 0 ? x00 - ease((t + T0) / T0) * (x00 + sw * 1.15) : ltr ? -sw * 1.15 + u * span : W + sw * .15 - u * span, sy = Math.max(-shh, yb - Math.min(per, R - p * per) * rh * .5 - shh / 2);
          if (t < 0) sy = y00 + (sy - y00) * ease((t + T0) / T0);
          if (p < P) sh.style.transform = "translate3d(" + sx.toFixed(1) + "px," + sy.toFixed(1) + "px,0)"; else sh.style.opacity = 0;
          var tail = ltr ? sx + sw * .3 : sx + sw * .7, ty = sy + shh / 2;
          for (var g = 0; g < 2; g++) { // two golds, one path each
            lc.beginPath();
            for (r = Math.max(0, (p - 1) * per); r < Math.min(R, (p + 1) * per); r++) {
              j = Math.floor(r / per); var q = (r - j * per) / per, v = way((t - j * D - q * LAG) / D), dir = j % 2 === 0, y = top - (r + 1) * rh;
              if (v <= 0) continue; var x = Math.min(W, v * (span) - sw * .85); x = x < 0 ? 0 : x;
              if (!g && x > prev[r]) { dir ? slice(prev[r] - 1, x, y, rh) : slice(W - x, W - prev[r] + 1, y, rh); prev[r] = x; }
              if (prev[r] < W && r % 2 === g && j === p && x > 0) { var ex = dir ? prev[r] : W - prev[r]; lc.moveTo(ex, y + rh / 2); lc.lineTo(tail, ty + (q - .5) * -shh * .3); }
            }
            lc.strokeStyle = g ? "rgba(236,205,128,.95)" : "rgba(188,140,58,.9)"; lc.stroke();
          }
          // the names come up with the woven edge
          var f = t < 0 ? 0 : Math.min(R, (p + ease((t - p * D - 60) / (D - 40))) * per) * rh, show = Math.max(0, Math.min(box0, inTop + box0 - (top - f)));
          if (show > 0) { inn.style.visibility = "visible"; inn.style.transform = "translateY(-50%) translateY(" + (box0 - show).toFixed(1) + "px)"; inn2.style.transform = "translateY(" + (show - box0).toFixed(1) + "px)"; }
          if (t > P * D + LAG + 40) { for (r = 0; r < R; r++) if (prev[r] < W) slice(0, W, top - (r + 1) * rh, rh); lc.clearRect(0, 0, W, H); return then(); }
          raf = requestAnimationFrame(frame);
        }
        raf = requestAnimationFrame(frame);
      }
    });
  })();

  // ================= the thread down the letter =================
  var card = $(".inv-card"); if (!card) return;
  var secs = [].slice.call(card.children).filter(function (s) { return s.tagName === "SECTION" && s.offsetHeight; }); if (secs.length < 2) return;
  var still = reduce || rec || embed || low, cord = pic("/img/loom/cord.webp"), joins = [], segs = [], rails = document.createElement("div"), needle = null, end = 0, tip = 0, goal = 0, run = 0;
  secs.forEach(function (s, i) {
    var j = document.createElement("div"), last = i === secs.length - 1; j.className = "lm-join" + (i % 2 ? " r" : "") + (last ? " last" : "") + (still ? " on" : ""); j.setAttribute("aria-hidden", "true");
    j.innerHTML = last ? '<img class="lm-tassel" src="/img/loom/tassel.webp" alt="" loading="lazy" width="130" height="274">' : '<i class="lm-bo"><i class="lm-bi"></i></i>'; s.after(j); joins.push(j);
  });
  rails.className = "lm-rails"; rails.setAttribute("aria-hidden", "true"); card.appendChild(rails);
  function seg(cls, x, y, w, h, kid) { var a = document.createElement("div"); a.className = "lm-seg " + cls + " off"; a.style.cssText = "left:" + x + "px;top:" + y + "px;width:" + w + "px;height:" + h + "px"; a.appendChild(kid); rails.appendChild(a); return { a: a, k: kid, y0: y, y1: y + h, s: 0, w: w, h: h }; }
  function curve(x0, y0, x1, y1) { // gently down, across, gently down: always further along both ways
    var h = y1 - y0; return function (t) { var i = 1 - t, a = i * i * i, b = 3 * i * i * t, c = 3 * i * t * t, d = t * t * t; return [a * x0 + b * x0 + c * x1 + d * x1, a * y0 + b * (y0 + h * .62) + c * (y1 - h * .62) + d * y1]; };
  }
  function build() {
    var rem = parseFloat(getComputedStyle(document.documentElement).fontSize), W = card.clientWidth, ex = parseFloat(getComputedStyle(card).getPropertyValue("--ex")) * rem, th = .42 * rem, pad = th, D = Math.min(window.devicePixelRatio || 1, 2);
    rails.textContent = ""; segs = [];
    var sp = $(".lm-spool", card), x = W / 2 + rem * .5, y = joins[0].offsetTop - rem * 1.3; if (sp) y = sp.offsetTop + sp.offsetParent.offsetTop * (sp.offsetParent === card ? 0 : 1) + sp.offsetHeight * .55;
    joins.forEach(function (j, i) {
      var last = i === joins.length - 1, x1 = last ? W / 2 : i % 2 ? W - ex : ex, jt = j.offsetTop, y1 = last ? jt + 5.6 * rem : jt + j.offsetHeight;
      if (i) { var v = seg("v", x - th / 2 - 2, y, th + 4, jt - y, document.createElement("i")); v.v = 1; v.at = x; segs.push(v); y = jt; }
      // the cord across: a picture of the cord laid along the curve, drawn once
      var f = curve(x, y, x1, y1), L = Math.min(x, x1) - pad, R = Math.max(x, x1) + pad, c = document.createElement("canvas"), g = c.getContext("2d"), w = R - L, h = y1 - y;
      c.width = Math.round(w * D); c.height = Math.round(h * D);
      var s = seg("x", L, y, w, h, c); s.f = f; s.dir = x1 > x ? 1 : -1; segs.push(s);
      lay(g, f, L, y, D, th); x = x1; y = y1;
    });
    end = y;
    if (!still) { needle = needle || Object.assign(new Image(), { src: "/img/loom/needle.webp", alt: "", className: "lm-needle" }); rails.appendChild(needle); }
    aim(); if (still) { tip = end + 9; draw(); } else { tip = Math.min(tip || goal, end); draw(true); go(); }
  }
  function lay(g, f, L, y, D, th) {
    if (!cord.naturalWidth) { cord.ok.then(function (ok) { if (ok) lay(g, f, L, y, D, th); }); return; }
    var pts = [], i, N = 420, a, b, len = 0, k = cord.naturalHeight / th, cw = cord.naturalWidth; for (i = 0; i <= N; i++) pts.push(f(i / N));
    g.setTransform(D, 0, 0, D, -L * D, -y * D);
    g.beginPath(); pts.forEach(function (q, n) { g[n ? "lineTo" : "moveTo"](q[0], q[1] + th * .38); }); g.lineWidth = th * .8; g.lineCap = "round"; g.strokeStyle = "rgba(105,75,30,.13)"; g.stroke();
    for (i = 0; i < N; i++) { a = pts[i]; b = pts[i + 1]; var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), sx = len * k % (cw - Math.min(cw - 1, l * k + 2)); len += l; if (l < .01) continue;
      g.save(); g.translate(a[0], a[1]); g.rotate(Math.atan2(dy, dx)); g.drawImage(cord, sx, 0, Math.min(cw - sx, l * k + 1.5), cord.naturalHeight, -.4, -th / 2, l + .9, th); g.restore(); }
  }
  function aim() { var r = card.getBoundingClientRect().top + scrollY, max = Math.max(1, document.documentElement.scrollHeight - innerHeight), p = Math.min(1, scrollY / max); goal = Math.min(end, scrollY - r + innerHeight * (.62 + .38 * p * p * p)); if (p > .995) goal = end; }
  function draw(all) {
    var nx = 0, ny = 0, na = 0, hit = false;
    for (var i = 0; i < segs.length; i++) { var s = segs[i], st = tip >= s.y1 ? 2 : tip <= s.y0 ? 0 : 1;
      if (st === 1) { var ox = 0, oy = tip - s.y0 - s.h;
        if (s.v) { nx = s.at; ny = tip; }
        else { var lo = 0, hi = 1, m, q; for (var n = 0; n < 16; n++) { m = (lo + hi) / 2; if (s.f(m)[1] < tip) lo = m; else hi = m; } q = s.f(lo); var q2 = s.f(Math.min(1, lo + .012)), left = parseFloat(s.a.style.left); nx = q[0]; ny = q[1]; na = Math.atan2(q2[1] - q[1], q2[0] - q[0]) * 57.2958 - 90; ox = s.dir > 0 ? nx - left - s.w + 2 : nx - left - 2; }
        hit = true; s.a.style.transform = "translate3d(" + ox.toFixed(1) + "px," + oy.toFixed(1) + "px,0)"; s.k.style.transform = "translate3d(" + (-ox).toFixed(1) + "px," + (-oy).toFixed(1) + "px,0)"; }
      else if (st === 2 && (s.s !== 2 || all)) s.a.style.transform = s.k.style.transform = "";
      if (st !== s.s || all) { s.a.classList.toggle("off", !st); s.s = st; } }
    if (needle) { if (hit) { needle.style.visibility = "visible"; needle.style.transform = "translate3d(" + (nx - needle.offsetWidth / 2).toFixed(1) + "px," + (ny - 3).toFixed(1) + "px,0) rotate(" + na.toFixed(1) + "deg)"; } else needle.style.visibility = "hidden"; }
  }
  function step() { var d = goal - tip; if (Math.abs(d) < .6) { tip = goal; draw(); run = 0; return; } if (Math.abs(d) > innerHeight * 2) tip = goal - Math.sign(d) * innerHeight * 2; tip += (goal - tip) * .13; draw(); run = requestAnimationFrame(step); }
  function go() { if (!run) run = requestAnimationFrame(step); }
  var bt = 0; function later() { clearTimeout(bt); bt = setTimeout(build, 120); }
  build(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  if (window.ResizeObserver) { var ch = 0, cw = 0; new ResizeObserver(function () { if (card.offsetHeight !== ch || card.offsetWidth !== cw) { ch = card.offsetHeight; cw = card.offsetWidth; later(); } }).observe(card); } else addEventListener("resize", later);
  if (!still) {
    addEventListener("scroll", function () { aim(); go(); }, { passive: true });
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("on"); io.unobserve(x.target); } }); }, { rootMargin: "0px 0px -14% 0px" }); joins.forEach(function (j) { io.observe(j); });
  }
})();
