// STONE (views/invite/stone-cover.ejs, public/css/tpl-stone.css): the glide between the pillars, and the letter's light on
// the carvings, the apsara bands, the towers and naga at its foot, dust in the light and champa flowers in the air.
(function () {
  var cover = document.getElementById("cover"), body = document.body;
  var QS = new URLSearchParams(location.search), rec = QS.has("rec");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); }, all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  if (cover && cover.classList.contains("cover-stone")) {
    var vid = $(".sp-ph video", cover);
    // names still too tall for their place (long names, two languages) get smaller until they fit
    var fit = function () {
      var b = $(".sp-names", cover), t = b && $(".c-headline", b), h = b && $(".c-names", b); if (!h || cover.classList.contains("sp-go")) return;
      h.style.zoom = ""; var z = 1, H = b.clientHeight - (t ? t.getBoundingClientRect().height : 0); while (z > .5 && h.getBoundingClientRect().height > H * .96) { z -= .06; h.style.zoom = z.toFixed(2); }
    };
    fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fit(); setTimeout(fit, 250); });
    addEventListener("resize", fit);

    // ---- the scene, laid out for this screen: the hall picture's cover box (the doorway's box is a share of it), the point
    // the camera flies to (the middle of the doorway's opening), and the photo at the size it has when it fills the screen
    var geo = JSON.parse(cover.getAttribute("data-geo") || "{}"), cam = $(".sp-cam", cover), w0 = $(".sp-world.w0", cover), w1 = $(".sp-world.w1", cover);
    var ph = $(".sp-ph", cover), fore = $(".sp-fore", cover), dust = $(".sp-dust", cover), soft = $(".sp-soft", cover), haze = $(".sp-haze", cover), bloom = $(".sp-bloom", cover), G;
    var px = function (v) { return v.toFixed(2) + "px"; }, clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; }, sm = function (a, b, v) { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
    var lay = function () {
      if (cover.classList.contains("sp-go")) return;
      var W = cover.clientWidth, H = cover.clientHeight, k = Math.max(W / 900, H / 1600), ww = 900 * k, wh = 1600 * k, wx = (W - ww) / 2, wy = (H - wh) / 2;
      var P = { x: wx + (geo.hl + geo.hw / 2) * ww, y: wy + (geo.ht + geo.hh / 2) * wh }, hw = geo.hw * ww, hh = geo.hh * wh, C = { x: W / 2, y: H / 2 };
      var sEnd = Math.max(W / hw, H / hh) * 1.1, R = { w: hw * sEnd, h: hh * sEnd };
      G = { P: P, C: C, sEnd: sEnd };
      var st = cover.style; st.setProperty("--wx", px(wx)); st.setProperty("--wy", px(wy)); st.setProperty("--ww", px(ww)); st.setProperty("--wh", px(wh));
      st.setProperty("--ox", px(P.x - wx)); st.setProperty("--oy", px(P.y - wy)); st.setProperty("--fx", px(P.x)); st.setProperty("--fy", px(P.y));
      ph.style.cssText = "left:" + px(C.x - R.w / 2) + ";top:" + px(C.y - R.h / 2) + ";width:" + px(R.w) + ";height:" + px(R.h) + ";--phw:" + px(R.w) + ";transform-origin:50% 50%;transform:" + frame(1).ph;
      cover.classList.add("sp-laid");
    };
    // one frame of the camera at zoom s (the doorway's scale): everything in perspective around the doorway's opening,
    // which drifts to the middle of the screen as the camera nears it. The pillars and lintel stand at depth .42 of the
    // doorway's, the dust at .7, so they pass first and fastest.
    function frame(s) {
      var u = Math.log(s) / Math.log(G.sEnd), c = sm(0, 1, u), P = G.P, C = G.C, cx = (C.x - P.x) * c, cy = (C.y - P.y) * c, z = 1 - 1 / s;
      var at = function (d) { return z < d * .995 ? d / (d - z) : 200; }, sn = at(.42), sd = at(.7), T = "translate(" + px(cx) + "," + px(cy) + ") scale(";
      return { w: T + s.toFixed(4) + ")", ph: "translate(" + px(P.x + cx - C.x) + "," + px(P.y + cy - C.y) + ") scale(" + (s / G.sEnd).toFixed(5) + ")",
        f: T + Math.min(sn, 40).toFixed(4) + ")", fo: 1 - sm(2.6, 4.6, sn), d: T + Math.min(sd, 40).toFixed(4) + ")", dop: 1 - sm(1.8, 3.6, sd),
        soft: .9 * sm(1.7, 3.4, s), haze: .5 * (1 - sm(1, 2.2, s)), bloom: .55 * sm(1.12, 1.45, s) * (1 - sm(1.55, 2.05, s)), pho: sm(1.35, 1.85, s) };
    }
    lay(); addEventListener("resize", lay);

    cover.addEventListener("coveropen", function (ev) {
      ev.preventDefault();
      var done = ev.detail, over = false, timers = [], C = cover.classList, film = QS.has("film"), anims = [];
      function at(f, ms) { if (!film) timers.push(setTimeout(f, ms)); }
      function finish() {
        if (over) return; over = true; timers.forEach(clearTimeout);
        done(); C.add("sp-out");
        setTimeout(function () { if (vid) vid.pause(); cover.remove(); }, 850);
      }
      $(".sp-skip", cover).addEventListener("click", function (x) { x.stopPropagation(); finish(); });
      if (!G) lay();
      var drift = getComputedStyle(cam).transform; C.add("sp-go");
      if (vid) { vid.muted = true; vid.addEventListener("playing", function () { C.add("sp-play"); }); var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
      // the camera's path: slow off, a steady glide past the pillars, slower while the couple comes out of the light in the
      // doorway (never a stop), then faster through it. zoom = sEnd ^ u, u the share of the way.
      var N = 90, DLY = 250, DUR = 5600, v = [], U = [0], i, t;
      for (i = 0; i <= N; i++) { t = i / N; v.push(sm(0, .2, t) * (1 - .5 * Math.exp(-Math.pow((t - .6) / .13, 2))) * (1 + 1.3 * sm(.74, 1, t)) * (1 - .55 * sm(.93, 1, t)) + .002); }
      for (i = 1; i <= N; i++) U.push(U[i - 1] + (v[i - 1] + v[i]) / 2);
      var K = { w: [], ph: [], f: [], d: [], soft: [], haze: [], bloom: [] }, when = function (s) { for (var j = 0; j <= N; j++) if (Math.pow(G.sEnd, U[j] / U[N]) >= s) return DLY + DUR * j / N; return DLY + DUR; };
      for (i = 0; i <= N; i++) {
        var F = frame(Math.pow(G.sEnd, U[i] / U[N])), o = i / N;
        K.w.push({ offset: o, transform: F.w }); K.ph.push({ offset: o, transform: F.ph, opacity: F.pho }); K.f.push({ offset: o, transform: F.f, opacity: F.fo });
        K.d.push({ offset: o, transform: F.d, opacity: F.dop }); K.soft.push({ offset: o, opacity: F.soft }); K.haze.push({ offset: o, opacity: F.haze }); K.bloom.push({ offset: o, opacity: F.bloom });
      }
      var go = function (el, k, extra) { if (!el || !el.animate) return; var a = el.animate(k, Object.assign({ duration: DUR, delay: DLY, easing: "linear", fill: "both" }, extra || {})); anims.push(a); };
      if (drift && drift !== "none") go(cam, [{ transform: drift }, { transform: "none" }], { duration: 900, delay: 0, easing: "ease-in-out" });
      go(w0, K.w); go(w1, K.w); go(ph, K.ph); go(fore, K.f); go(dust, K.d); go(soft, K.soft); go(haze, K.haze); go(bloom, K.bloom);
      var marks = [["sp-light", 120], ["sp-glide", DLY], ["sp-near", when(1.5)], ["sp-show", when(2)], ["sp-named", when(2.5)], ["sp-through", when(G.sEnd * .45)]];
      cover.__marks = marks; cover.__end = DLY + DUR;
      if (reduce || rec) { // no glide: the couple in the doorway at once
        var tc = when(3.2); anims.forEach(function (a) { a.pause(); a.currentTime = tc; }); C.add("sp-calm", "sp-show", "sp-named"); return at(finish, rec ? 2600 : 1700);
      }
      if (film) { // tool/stone/film.mjs steps through the opening: cover.__seek(ms)
        cover.__seek = function (ms) { anims.forEach(function (a) { a.pause(); a.currentTime = ms; }); marks.forEach(function (m) { C.toggle(m[0], ms >= m[1]); }); C.add("sp-go"); };
        cover.__seek(0); return;
      }
      marks.forEach(function (m) { at(function () { C.add(m[0]); }, m[1]); });
      at(finish, DLY + DUR - 120); // the photo fills the screen: the letter comes up under it
    });
  }

  // ---------------------------------------------------------------- the letter
  var main = $("main.inv-card"); if (!main || body.classList.contains("embed")) return;
  var gl = function (el, c) { var i = document.createElement("i"); i.className = "gl " + (c || ""); i.setAttribute("aria-hidden", "true"); el.appendChild(i); return i; };
  // light over the lintel at the top
  var hero = $(".hero", main); if (hero) { var t = gl(hero, "st-gl top"); t.className = "gl st-gl top"; }
  // the carved dividers: wrapped, so a sweep of light can run over the carving itself
  all("img.deco-div:not(.div-pick)", main).forEach(function (im) { var w = document.createElement("span"); w.className = "st-cv"; im.parentNode.insertBefore(w, im); w.appendChild(im); gl(w); });
  // apsara bands: under the names, and before the thanks
  var band = function (before) { var b = document.createElement("div"); b.className = "st-band"; b.setAttribute("aria-hidden", "true"); gl(b, "ga"); before.parentNode.insertBefore(b, before); return b; };
  var bands = [], nm = $(".hero .names", main), th = $(".thanks", main);
  if (nm && nm.nextSibling) bands.push(band(nm.nextSibling)); else if (nm) { var x = document.createElement("i"); nm.parentNode.appendChild(x); bands.push(band(x)); x.remove(); }
  if (th) bands.push(band(th));
  // the foot: three towers behind a naga balustrade
  var foot = document.createElement("div"); foot.className = "st-foot"; foot.setAttribute("aria-hidden", "true");
  foot.innerHTML = '<i class="tw l"></i><i class="tw r"></i><i class="tw c"></i><i class="ng l"></i><i class="ng r"></i>'; main.appendChild(foot); body.classList.add("st-footed", "st-in");
  // dust in the light at the top of the letter
  var motes = document.createElement("div"); motes.className = "st-motes"; motes.setAttribute("aria-hidden", "true");
  for (var m = 0; m < 16; m++) { var d = document.createElement("i"); d.style.cssText = "--x:" + (6 + (m * 37) % 88) + "%;--y:" + (12 + (m * 53) % 80) + "%;--z:" + (.6 + (m % 4) * .3).toFixed(2) + ";--d:" + (7 + (m * 3) % 6) + "s;--w:" + -((m * 1.7) % 9).toFixed(1) + "s;--dx:" + (m % 2 ? -1 : 1) * (10 + (m * 7) % 20) + "px"; motes.appendChild(d); }
  main.appendChild(motes);
  if (!("IntersectionObserver" in window) || reduce) { bands.forEach(function (b) { b.classList.add("in"); }); return; }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -12% 0px" });
  bands.forEach(function (b) { io.observe(b); });
  if (rec) return;
  // champa flowers and lotus petals drift down; a few more while the guest scrolls
  var air = document.createElement("div"); air.className = "st-air"; air.setAttribute("aria-hidden", "true");
  for (var i = 0; i < 10; i++) { var p = document.createElement("i"); p.className = i > 4 ? "more" : ""; p.innerHTML = '<b class="f' + (i % 4 + 1) + '"></b>';
    p.style.cssText = "--x:" + (i % 2 ? 90 + (i * 7) % 6 : (i * 5) % 6) + "%;--d:" + (10 + (i * 5) % 6) + "s;--w:" + -((i * 2.3) % 12).toFixed(1) + "s;--z:" + (.65 + (i % 4) * .15).toFixed(2) + ";--dx:" + (i % 4 < 2 ? 1 : -1) * (4 + (i * 13) % 10) + "px"; air.appendChild(p); }
  body.appendChild(air);
  var off = 0; addEventListener("scroll", function () { air.classList.add("busy"); clearTimeout(off); off = setTimeout(function () { air.classList.remove("busy"); }, 900); }, { passive: true });
})();
