// MEMORY WALL (views/invite/memwall-cover.ejs, memwall-hero.ejs, public/css/tpl-memwall.css).
// The cover: one <video> (or the photo), whole, in its frame. Open (invite.js "coveropen"): the camera goes back and shows that it hangs
// on a wall full of their photos, glides along the photos and over the initials, comes home to the same picture and brings it to its
// place at the top of the letter (owner 2026-12-22: nothing is cut in pieces). One transform on one element does it all.
// Reduced motion: a fade; the story recorder (?rec): back and home only.
// The letter: a line picture over the titles, the split-flap countdown, photos that slide in while they zoom out.
(function () {
  var body = document.body; if (!body.classList.contains("layout-memwall")) return;
  var Q = new URLSearchParams(location.search), rec = Q.has("rec"), embed = body.classList.contains("embed");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, save = navigator.connection && navigator.connection.saveData;
  var lite = Q.has("lite") || !!save || (/Android/i.test(navigator.userAgent) && ((navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4));

  /* ============ the cover ============ */
  var cover = document.getElementById("cover");
  if (cover && cover.classList.contains("cover-memwall")) setupCover();
  function setupCover() {
    var C = cover.classList, wall = cover.querySelector(".mw-wall"), still = cover.querySelector(".mw-still"), vid = cover.querySelector(".mw-vid"), ob = document.getElementById("openBtn");
    if (lite) C.add("mw-lite");

    // ---- long names: each whole, side by side when they fit, else one under the other, then smaller; the guest's name too ----
    function fit() {
      var h = cover.querySelector(".c-names"), sp = [].slice.call(h.children), room = h.parentNode.clientWidth - 36;
      h.classList.remove("rows"); h.style.fontSize = "";
      function wide() { return Math.max.apply(null, sp.map(function (e) { return e.offsetWidth; })); }
      if (h.scrollWidth > room + 1 || sp.reduce(function (a, e) { return a + e.offsetWidth; }, 0) > room - 20) h.classList.add("rows");
      var fs = parseFloat(getComputedStyle(h).fontSize), f = 1;
      for (var i = 0; i < 4 && h.classList.contains("rows") && wide() > room; i++) { f = Math.max(.42, f * room / wide() * .98); h.style.fontSize = fs * f + "px"; }
      if (h.classList.contains("rows") && f > .86 && innerHeight < 900) h.style.fontSize = fs * .86 + "px"; // two lines: a little smaller, so the wall keeps its room
      var g = cover.querySelector(".mw-plate"), s = g.querySelector("strong"); g.style.removeProperty("--gk");
      var max = Math.min(innerWidth * .88, 620) - 44, w = Math.max.apply(null, [].map.call(s.children, function (e) { return e.offsetWidth; })), k = Math.min(1, max / w);
      if (String(s.textContent).trim().length > 28) k = Math.min(k, .88); g.style.setProperty("--gk", k.toFixed(3));
    }
    fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { if (!C.contains("mw-go")) fit(); });
    var iw = innerWidth; addEventListener("resize", function () { if (innerWidth !== iw && !C.contains("mw-go")) { iw = innerWidth; fit(); } });

    // ---- the clip: muted, looping, shown once it really plays; the picture stays under it until then ----
    function novid() { C.add("mw-novid"); C.remove("mw-live"); }
    function tryPlay() { if (!vid || document.hidden) return; var p = vid.play(); if (p && p.catch) p.catch(function () { if (vid && !vid.currentTime) C.add("mw-novid"); }); }
    if (vid) {
      if (save) { vid.removeAttribute("src"); vid.load(); vid.remove(); vid = null; novid(); }
      else {
        vid.muted = vid.defaultMuted = true;
        vid.addEventListener("playing", function () { C.add("mw-live"); C.remove("mw-novid"); });
        vid.addEventListener("error", novid);
        tryPlay(); cover.addEventListener("pointerdown", tryPlay, { passive: true }); // Low Power Mode refuses to start by itself: the first touch does it
        document.addEventListener("visibilitychange", function () { if (!vid) return; if (document.hidden) vid.pause(); else tryPlay(); });
      }
    }

    // ---- the picture has the clip's shape as nearly as the screen lets it, so little of it is cut off ----
    function shape() {
      var w = still.naturalWidth || 3, h = still.naturalHeight || 4; if (vid && vid.videoWidth) { w = vid.videoWidth; h = vid.videoHeight; }
      var a = w / h, g = a > 1.5 && innerWidth > innerHeight ? [8, 5] : a > 1.12 ? [7, 5] : a > .92 ? [6, 6] : [6, 7], st = wall.parentNode;
      if (a <= .92 && (st.clientHeight - 56) / (st.clientWidth - 56) > 8 / 6) g = [6, 8]; // a tall phone: a taller picture
      var mh = document.querySelector(".mwh"); if (mh) mh.style.setProperty("--ar", (g[0] / g[1]).toFixed(3)); // the letter's picture has the same shape
      wall.style.setProperty("--c", g[0]); wall.style.setProperty("--r", g[1]); C.add("mw-ready");
    }
    if (still.complete && still.naturalWidth) shape(); else { still.addEventListener("load", shape); still.addEventListener("error", shape); setTimeout(function () { if (!C.contains("mw-ready")) shape(); }, 1500); }
    if (vid) vid.addEventListener("loadedmetadata", function () { if (C.contains("mw-go") || Math.abs(vid.videoWidth / vid.videoHeight - (still.naturalWidth || 1) / (still.naturalHeight || 1)) < .12) return; shape(); });

    // ---- the wall round the picture: their other photos in even rows, the initials under it. It is wide and high enough to
    // fill the screen when the camera is furthest away. Built after the page has loaded, so the clip comes first ----
    var more = null, wide = .62, nx = 3, ny = 3, GAP = 26, imgs = [];
    function hang() {
      if (more || !C.contains("mw-ready")) return; var w = wall.offsetWidth, h = wall.offsetHeight; GAP = Math.round(w * .075); var X = w + GAP, Y = h + GAP;
      while (nx * X * wide < innerWidth * 1.15 && nx < 5) nx += 2; while (ny * Y * wide < innerHeight * 1.04 && ny < 7) ny += 2;
      wide = Math.max(wide, innerHeight * 1.04 / (ny * Y), innerWidth * 1.04 / (nx * X));
      more = document.createElement("div"); more.className = "mw-more"; var ph = [], cells = [[1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]], ry = (ny - 1) / 2, rx = (nx - 1) / 2, c, r;
      for (r = -ry; r <= ry; r++) for (c = -rx; c <= rx; c++) if (Math.abs(r) > 1 || Math.abs(c) > 1) cells.push([c, r]);
      try { ph = JSON.parse(cover.dataset.photos || "[]"); } catch (e) {}
      function put(c, r, cls, html) { var e = document.createElement("div"); e.className = "mw-p " + cls; e.style.cssText = "left:" + c * X + "px;top:" + r * Y + "px"; e.innerHTML = html || ""; more.appendChild(e); return e; }
      var line = [8, 0, 3, 5, 1, 4, 7], k = 0;
      // few photos: they come again, nearer (no blank cards, owner 2026-12-22); only with one or none a line picture stands here and there
      cells.forEach(function (q, i) {
        var f = ph[i], again = !f; if (again && ph.length < 2 && i > 1 && i % 3 === 0) { var n = line[k++ % line.length]; put(q[0], q[1], "silk", '<i class="mw-s" style="--px:' + n % 3 * 50 + "%;--py:" + Math.floor(n / 3) * 50 + '%"></i>'); return; }
        if (again) f = ph.length > 1 ? ph[(i + (i / ph.length | 0)) % ph.length] : ph.length && i % 2 ? ph[0] : { s: still.src, p: still.style.getPropertyValue("--p") };
        var im = new Image(); im.alt = ""; im.decoding = "async"; im.src = f.s; im.style.cssText = "--p:" + (f.p || "50% 25%") + ";--z:" + (again ? [1.7, 1.25, 1.45][i % 3] : 1); put(q[0], q[1], "").appendChild(im); if (i < 7) imgs.push(im);
      });
      var mono = document.querySelector(".mwh-mono .monogram"), m = put(0, 1, "silk mono"); if (mono) m.appendChild(mono.cloneNode(true));
      wall.insertBefore(more, wall.firstChild);
    }
    if (!reduce) { if (document.readyState === "complete") setTimeout(hang, 200); else addEventListener("load", function () { setTimeout(hang, 200); }, { once: true }); }
    wall.addEventListener("click", function () { if (!C.contains("mw-go")) ob.click(); });

    cover.addEventListener("coveropen", function (e) {
      e.preventDefault(); var done = e.detail, over = false, timers = [], root = document.documentElement;
      function at(f, ms) { timers.push(setTimeout(function () { if (!over) f(); }, ms)); }
      function end(ms) { // the letter is under the cover
        if (over) return; over = true; timers.forEach(clearTimeout); body.classList.remove("mw-landing"); root.style.overflow = "";
        if (!body.classList.contains("opened")) done(); C.add("mw-out");
        setTimeout(function () { if (vid) { vid.pause(); vid.removeAttribute("src"); vid.load(); vid = null; } cover.remove(); }, ms || 450);
      }
      cover.querySelector(".mw-skip").addEventListener("click", function (x) { x.stopPropagation(); end(); });
      if (!C.contains("mw-ready")) shape(); C.add("mw-go"); tryPlay();
      if (reduce) return at(end, 500);
      hang(); body.classList.add("mw-landing"); done(); root.style.overflow = "hidden";
      // a photo that moves nearer while waiting goes back to its own place, so it lies exactly on the letter's picture at the end
      if (C.contains("mw-novid")) { var now = getComputedStyle(still).transform; still.style.animation = "none"; still.animate([{ transform: now }, { transform: getComputedStyle(still).transform }], { duration: 1600, easing: "ease-in-out" }); }
      var ready = Promise.all(imgs.map(function (i) { return i.decode ? i.decode().catch(function () {}) : 0; }));
      Promise.race([ready, new Promise(function (ok) { setTimeout(ok, 1500); })]).then(function () { if (!over) requestAnimationFrame(travel); });

      // ---- the camera: away from the picture until the whole wall is seen, along the photos, over the initials, and home ----
      function travel() {
        var b = wall.getBoundingClientRect(), hero = document.querySelector(".mwh-big"), q = hero && hero.getBoundingClientRect(); if (!q || !q.width) return end();
        var W = innerWidth, H = innerHeight, cx = b.left + b.width / 2, cy = b.top + b.height / 2, X = b.width + GAP, Y = b.height + GAP, near = Math.min(.98, Math.max(wide * 1.2, Math.min(W * .8 / b.width, H * .8 / b.height)));
        // a stop [time, x, y, scale] = which point of the wall is in the middle of the screen; the camera never looks past the wall's edge
        function stop(t, c, r, s) { var mx = Math.max(0, nx * X / 2 - W / 2 / s), my = Math.max(0, ny * Y / 2 - H / 2 / s); return [t, Math.max(-mx, Math.min(mx, c * X)), Math.max(-my, Math.min(my, r * Y)), Math.log(s)]; }
        var hs = q.width / b.width, first = [0, W / 2 - cx, H / 2 - cy, 0], last = [0, (W / 2 - (q.left + q.width / 2)) / hs, (H / 2 - (q.top + q.height / 2)) / hs, Math.log(hs)];
        var P = rec ? [first, stop(1100, 0, 0, wide)] : [first, stop(1900, 0, 0, wide), stop(3500, 1, 0, near), stop(5200, 0, 1, near), stop(6700, -1, 0, near)]; last[0] = rec ? 2500 : 8500; P.push(last);
        var n = P.length, D = P.map(function (p, i) { return i && i < n - 1 ? [1, 2, 3].map(function (k) { var a = P[i - 1], c = P[i + 1], d1 = (p[k] - a[k]) / (p[0] - a[0]), d2 = (c[k] - p[k]) / (c[0] - p[0]); return d1 * d2 <= 0 ? 0 : 2 * d1 * d2 / (d1 + d2); }) : [0, 0, 0]; }); // smooth, and never past a stop
        var K = [], N = rec ? 50 : 130, T = last[0];
        for (var j = 0; j <= N; j++) {
          var t = T * j / N, i = 0; while (i < n - 2 && t > P[i + 1][0]) i++; var A = P[i], B = P[i + 1], L = B[0] - A[0], u = (t - A[0]) / L, u2 = u * u, u3 = u2 * u;
          var v = [1, 2, 3].map(function (k) { return (2 * u3 - 3 * u2 + 1) * A[k] + (u3 - 2 * u2 + u) * L * D[i][k - 1] + (3 * u2 - 2 * u3) * B[k] + (u3 - u2) * L * D[i + 1][k - 1]; }), s = Math.exp(v[2]);
          K.push({ transform: "translate3d(" + (W / 2 - cx - v[0] * s).toFixed(2) + "px," + (H / 2 - cy - v[1] * s).toFixed(2) + "px,0) scale(" + s.toFixed(5) + ")" });
        }
        wall.animate(K, { duration: T, fill: "forwards" });
        at(function () { C.add("mw-home"); var hv = document.querySelector(".mwh-big video"); if (hv && vid) try { hv.currentTime = vid.currentTime; hv.play().catch(function () {}); } catch (x) {} }, T - 1000);
        at(function () { body.classList.remove("mw-landing"); }, T); at(function () { end(500); }, T + 250);
      }
    });
  }

  /* ============ the letter ============ */
  var main = document.querySelector("main.inv-card"); if (!main) return;
  var still2 = reduce || rec || embed; if (!still2) body.classList.add("mw-anim");
  function mk(n, c, h) { var e = document.createElement(n); e.className = c; if (h) e.innerHTML = h; return e; }
  function tile(n) { return "--px:" + n % 3 * 50 + "%;--py:" + Math.floor(n / 3) * 50 + "%"; }
  var seen = function (els, o, f) { if (!("IntersectionObserver" in window)) return els.forEach(f); var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { io.unobserve(x.target); f(x.target); } }); }, o); els.forEach(function (e) { io.observe(e); }); };

  // names too long for one line stand one under the other, whole; then smaller
  (function () {
    var h = main.querySelector("h1.names"); if (!h) return;
    function fit() { var n = [].slice.call(h.querySelectorAll(".n")); h.classList.remove("long"); h.style.fontSize = ""; if (n.length > 1 && n[1].offsetTop > n[0].offsetTop + n[0].offsetHeight * .5) h.classList.add("long"); var fs = parseFloat(getComputedStyle(h).fontSize), w = Math.max.apply(null, n.map(function (e) { return e.offsetWidth; })), room = h.clientWidth - 8; if (w > room) h.style.fontSize = Math.max(.45, room / w) * fs + "px"; }
    fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); addEventListener("resize", fit);
  })();
  // the clip in the mosaic plays only while it is on the screen
  (function () { var v = main.querySelector(".mwh video"); if (!v || rec) return; v.muted = true; var on = false; function go() { if (on && !document.hidden) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { on = es[0].isIntersecting; go(); }).observe(v); document.addEventListener("visibilitychange", go); addEventListener("pointerdown", go, { once: true, passive: true }); })();

  // one gold line picture over every title
  [].forEach.call(main.querySelectorAll("section .sec-title"), function (h, i) { var t = mk("div", "mw-tri", '<i class="mw-s" style="' + tile([0, 8, 1, 4, 3, 5, 7, 6, 2][i % 9]) + '"></i>'); t.setAttribute("aria-hidden", "true"); h.parentNode.insertBefore(t, h); });

  // no time given: the year takes the whole row
  (function () { var d = document.getElementById("s-date"), s = d && d.querySelector(".dc-side:last-child"); if (s && !s.textContent.replace(/ /g, "").trim()) d.classList.add("no-time"); })();

  // the sign to scroll: shown on the first screen once the letter is open, gone when the guest scrolls, back at the top
  (function () {
    var b = main.querySelector(".mw-down"); if (!b) return; if (embed || rec) return b.remove(); document.body.appendChild(b); // fixed to the screen, not to a part that moves
    function set() { b.classList.toggle("on", !document.getElementById("cover") && scrollY < 60 && document.documentElement.scrollHeight > innerHeight + 200); }
    b.addEventListener("click", function () { scrollTo({ top: innerHeight * .8, behavior: reduce ? "auto" : "smooth" }); });
    addEventListener("scroll", set, { passive: true }); var n = 0, t = setInterval(function () { set(); if (!document.getElementById("cover") && n++ > 1) clearInterval(t); }, 700);
  })();

  // split-flap countdown: invite.js writes the numbers, the board turns when one changes
  [].forEach.call(main.querySelectorAll("[data-cd]"), function (b) {
    var f = mk("span", "mw-flap", '<i class="tp"><span></span></i><i class="bt"><span></span></i><i class="tp mv"><span></span></i><i class="bt mv"><span></span></i>'), s = f.querySelectorAll("span"), cur = null; f.setAttribute("aria-hidden", "true"); b.after(f);
    function set() { var v = String(b.textContent).trim(); if (b.dataset.cd !== "d") v = ("0" + v).slice(-2); if (v === cur) return; var old = cur; cur = v; s[0].textContent = v; s[3].textContent = v; s[2].textContent = old == null ? v : old; s[1].textContent = old == null ? v : old;
      if (old == null || still2) { s[1].textContent = v; return; } f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); setTimeout(function () { s[1].textContent = v; f.classList.remove("go"); }, 580); }
    set(); new MutationObserver(set).observe(b, { childList: true, characterData: true, subtree: true });
  });

  // the programme: each row comes in as it is reached
  (function () { var ol = main.querySelector(".timeline"); if (ol && !still2) seen([].slice.call(ol.children), { rootMargin: "0px 0px -7% 0px" }, function (e) { e.classList.add("see"); }); })();

  // photos between the sections: two side by side, three (a large one and two small), two; as many as there are
  (function () {
    var D = []; try { D = JSON.parse(document.getElementById("mwData").textContent); } catch (e) {} if (Q.has("nophoto")) D = [];
    var spots = ["s-date", "s-schedule", "s-venue"].map(function (id) { return document.getElementById(id); }), want = [2, 3, 2], k = 0;
    if (document.getElementById("s-countdown") && innerWidth >= 768) spots[0] = document.getElementById("s-countdown"); // side by side there
    if (!spots[0]) spots[0] = main.querySelector(".message");
    spots.forEach(function (s, i) {
      var n = Math.min(want[i], D.length - k); if (!s || s.hasAttribute("data-off") || n < 1) return;
      var g = mk("div", "mw-mix n" + n); g.setAttribute("aria-hidden", "true");
      for (var j = 0; j < n; j++) { var p = D[k++], c = mk("div", "mw-c"), im = new Image(); c.style.setProperty("--j", j); im.loading = "lazy"; im.alt = ""; im.src = p.s; im.style.setProperty("--p", p.p || "50% 22%"); c.appendChild(im); g.appendChild(c); }
      s.after(g); if (still2) g.classList.add("on"); else seen([g], { rootMargin: "0px 0px -18% 0px" }, function (e) { e.classList.add("on"); });
    });
  })();

  // ---- the gallery wall: squares of 4, 3 and 2 cells on 6 columns, no holes ----
  (function () {
    var G = main.querySelector(".g-grid"); if (!G) return; var it = [].slice.call(G.children), n = it.length; if (!n) return;
    var slots = [], y = 0, left = n, flip = false;
    function row(a, h) { a.forEach(function (s) { slots.push([s[0], y + s[1], s[2]]); }); y += h; left -= a.length; }
    if (n === 1) row([[0, 0, 6]], 6);
    while (left > 0) {
      if (left === 2 || left === 4) row([[0, 0, 3], [3, 0, 3]], 3);
      else if (left === 1) row([[1, 0, 4]], 4);
      else { row(flip ? [[2, 0, 4], [0, 0, 2], [0, 2, 2]] : [[0, 0, 4], [4, 0, 2], [4, 2, 2]], 4); flip = !flip; if (left >= 3 && left !== 4) row([[0, 0, 2], [2, 0, 2], [4, 0, 2]], 2); }
    }
    var gap = 6;
    function rect(s) { var W = G.clientWidth, u = (W + gap) / 6; return [slots[s][0] * u, slots[s][1] * u, slots[s][2] * u - gap]; }
    function place() { gap = parseFloat(getComputedStyle(main).getPropertyValue("--g")) || Math.max(5, Math.min(9, innerWidth * .014)); G.style.height = (G.clientWidth + gap) / 6 * y - gap + "px"; it.forEach(function (e, i) { var r = rect(i); e.style.left = r[0] + "px"; e.style.top = r[1] + "px"; e.style.width = e.style.height = r[2] + "px"; }); }
    G.classList.add("mw-wallin"); place(); addEventListener("resize", place);
    if (still2) return;
    // each photo starts near and moves back to its place while it slides up, one after the other
    seen([G], { rootMargin: "0px 0px -12% 0px" }, function () { G.classList.add("on"); it.forEach(function (e, i) { var r = rect(i), im = e.querySelector("img"), o = { duration: 1500, delay: Math.min(900, r[1] / 3 + r[0] / 2.4), easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" }; e.animate([{ transform: "translateY(26px)", opacity: 0 }, { opacity: 1, offset: .35 }, { transform: "none", opacity: 1 }], o); if (im) im.animate([{ transform: "scale(1.35)" }, { transform: "none" }], o); }); });
  })();
})();
