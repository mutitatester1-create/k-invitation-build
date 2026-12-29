// REGAL (views/invite/regal-*.ejs, public/css/tpl-regal*.css): the two openings (data-look parasol / lace) and the letter's moving parts.
(function () {
  var body = document.body; if (!body.classList.contains("layout-regal")) return;
  var $ = function (s, e) { return (e || document).querySelector(s); }, all = function (s, e) { return [].slice.call((e || document).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion:reduce)").matches, rec = !!(window.__rec && window.__rec.still), cover = $("#cover"), look = body.classList.contains("rg-lace") ? "lace" : "parasol";
  var weak = /[?&]lite\b/.test(location.search) || (/Android/i.test(navigator.userAgent) && ((navigator.deviceMemory || 4) <= 3 || (navigator.hardwareConcurrency || 8) <= 4));
  var el = function (c, p, css) { var i = document.createElement("i"); i.className = c; i.setAttribute("aria-hidden", "true"); if (css) i.style.cssText = css; p.appendChild(i); return i; };

  if (cover && cover.classList.contains("cover-regal")) {
    var C = cover.classList, vid = $(".rg-ph video", cover); if (weak) C.add("rg-lite");
    // names too big for their place (long names, two languages) get smaller until every line fits; in the lace medallion that place is an oval
    var lines = function (e) { var out = [], w = document.createTreeWalker(e, 4), t; while ((t = w.nextNode())) { if (!t.data.trim()) continue; var g = document.createRange(); g.selectNodeContents(t); out = out.concat([].slice.call(g.getClientRects())); } return out; };
    var inOval = function (h) {
      var o = $(".rl-paper", cover); if (!o) return true; o = o.getBoundingClientRect(); var cx = o.left + o.width / 2, cy = o.top + o.height / 2, a = o.width * .44, b = o.height * .44;
      return lines(h).every(function (r) { var x = Math.max(Math.abs(r.left - cx), Math.abs(r.right - cx)) / a, y = Math.max(Math.abs(r.top + r.height * .24 - cy), Math.abs(r.bottom - r.height * .24 - cy)) / b; return x * x + y * y <= 1; });
    };
    var fit = function () { if (C.contains("rg-go")) return; C.add("rg-fit"); try { size(); } finally { C.remove("rg-fit"); } }; // measured without the entrance moves
    var size = function () {
      var z, q = $(".rg-cap strong", cover), pl = $(".rg-cap .rg-plate", cover);
      if (q) { q.style.zoom = ""; z = 1; while (z > .5 && lines(q).some(function (r) { return r.width > pl.offsetWidth * .8; })) { z -= .05; q.style.zoom = z.toFixed(2); } }
      var b = $(".rg-names", cover), t = b && $(".c-headline", b), h = b && $(".c-names", b); if (!h) return;
      h.style.zoom = ""; z = 1; var H = b.clientHeight - (t ? t.offsetHeight : 0);
      while (z > .45 && (h.offsetHeight * z > H * .98 || h.scrollWidth > h.clientWidth + 2 || !inOval(h))) { z -= .05; h.style.zoom = z.toFixed(2); }
    };
    fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fit(); setTimeout(fit, 250); });
    addEventListener("resize", fit);
    // the paper arches lean a little with the finger or the mouse, so their depth shows
    if (look === "lace" && !reduce && !weak) cover.addEventListener("pointermove", function (e) { cover.style.setProperty("--px", (e.clientX / innerWidth - .5).toFixed(3)); cover.style.setProperty("--py", (e.clientY / innerHeight - .5).toFixed(3)); }, { passive: true });

    cover.addEventListener("coveropen", function (ev) {
      ev.preventDefault();
      var done = ev.detail, over = false, letter = false, timers = [], wipe = $(".rg-wipe", cover);
      function at(f, ms) { timers.push(setTimeout(f, ms)); }
      function cls(c, ms) { at(function () { C.add(c); }, ms); }
      function show() { if (!letter) { letter = true; done(); } }
      function gone(ms) { setTimeout(function () { if (vid) vid.pause(); cover.remove(); }, ms); }
      function finish() { if (over) return; over = true; timers.forEach(clearTimeout); show(); C.add("rg-out"); gone(800); }
      $(".rg-skip", cover).addEventListener("click", function (x) { x.stopPropagation(); finish(); });
      C.add("rg-go");
      if (vid) { vid.muted = true; vid.addEventListener("playing", function () { C.add("rg-play"); }); var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
      if (reduce || rec) { C.add("rg-calm", "rg-lit", "rg-rise", "rg-show", "rg-named"); return at(finish, rec ? 2600 : 1700); }
      if (look === "parasol") {
        cls("rg-lit", 150); cls("rg-rise", 700); cls("rg-frame", 1500); cls("rg-show", 2000); cls("rg-petal", 1900); cls("rg-named", 2700);
        at(function () { // the big parasol seen from above
          var r = Math.hypot(innerWidth, innerHeight) * 1.06; wipe.style.setProperty("--r", r + "px"); wipe.innerHTML = '<i class="rp-big"><b></b></i>'; void wipe.offsetWidth; C.add("rg-wipe1");
        }, 5000);
        at(function () { show(); C.add("rg-bare"); }, 6000);
        at(function () { C.add("rg-wipe2"); }, 6120);
        at(function () { over = true; gone(100); }, 7500);
      } else {
        cls("rg-lit", 100); cls("rg-in", 250); cls("rg-turn", 1250); cls("rg-show", 1750); cls("rg-rise", 2300); cls("rg-petal", 2100); cls("rg-named", 3000);
        at(function () { // flowers of every colour fill the screen
          var cols = innerWidth > innerHeight ? 7 : 4, w = innerWidth / cols, rows = Math.ceil(innerHeight / w), h = innerHeight / rows, n = 0, s = "";
          for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) { n++;
            var cx = (x + .5 + ((n * 37) % 11 - 5) / 34) * w, cy = (y + .5 + ((n * 53) % 13 - 6) / 40) * h, dx = cx - innerWidth / 2, dy = cy - innerHeight / 2, d = Math.hypot(dx, dy) || 1, m = Math.hypot(innerWidth, innerHeight) / 2;
            s += '<i style="left:' + cx.toFixed(0) + "px;top:" + cy.toFixed(0) + "px;--w:" + (w * 1.62).toFixed(0) + "px;--r:" + (n * 47) % 360 + "deg;--in:" + (d / m * .42).toFixed(2) + "s;--out:" + ((1 - d / m) * .3).toFixed(2) + "s;--tx:" + (dx / d * m * 1.5).toFixed(0) + "px;--ty:" + (dy / d * m * 1.5).toFixed(0) + 'px;background-image:var(--r-bloom' + [1, 4, 2, 6, 8, 3, 5, 7][(n * 3 + y) % 8] + ')"></i>'; }
          wipe.innerHTML = '<u></u>' + s; void wipe.offsetWidth; C.add("rg-wipe1");
        }, 5600);
        at(function () { show(); C.add("rg-bare"); }, 6650);
        at(function () { C.add("rg-wipe2"); }, 6780);
        at(function () { over = true; gone(100); }, 8200);
      }
    });
  }

  // ---------------------------------------------------------------- the letter
  var main = $("main.inv-card"); if (!main || body.classList.contains("embed")) return;
  body.classList.add("r-foot", "v-in"); el("ra-foot l", main); el("ra-foot r", main);
  var P = look === "parasol", n = 0;
  // beside the titles: parasols spring up (parasol) or flowers open (lace) as they come on screen
  ["#s-date,#s-countdown", "#s-schedule,#s-program,[data-sec=schedule]", "#s-venue", "#s-gallery,[data-sec=gallery]", "#s-gifts,#rsvp", "#s-wishes"].forEach(function (s) { var e = $(s, main); if (e) ["l", "r"].forEach(function (d) { n++; el((P ? "ra-par " : "ra-bl ") + d + " k" + (n % 4), e); }); });
  var marks = all(".ra-par,.ra-bl,.rh-par,.rh-bloom", main);
  if (!("IntersectionObserver" in window) || reduce) return marks.forEach(function (m) { m.classList.add("up"); });
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("up", e.isIntersecting); }); }, { rootMargin: "-6% 0px -10% 0px" });
  marks.forEach(function (m) { io.observe(m); });
  if (rec) return;
  // florets or petals at the letter's edges, more of them while the guest scrolls; paper butterflies cross now and then
  var air = document.createElement("div"); air.className = "ra-air"; air.setAttribute("aria-hidden", "true");
  for (var i = 0; i < (weak ? 6 : 12); i++) { var p = document.createElement("i"); p.className = i > 4 ? "more" : ""; p.innerHTML = '<b class="p' + (i % 3 + 1) + '"></b>';
    p.style.cssText = "--x:" + (i % 2 ? 90 + (i * 7) % 6 : (i * 5) % 6) + "%;--d:" + (8 + (i * 5) % 6) + "s;--w:" + -((i * 2.3) % 12).toFixed(1) + "s;--z:" + (.6 + (i % 4) * .15).toFixed(2) + ";--dx:" + (i % 4 < 2 ? 1 : -1) * (3 + (i * 13) % 9) + "px"; air.appendChild(p); }
  if (!P && !weak) for (i = 0; i < 2; i++) { var f = document.createElement("i"); f.className = "rg-fly e" + i; f.innerHTML = '<b class="l"></b><b class="r"></b>'; air.appendChild(f); }
  body.appendChild(air);
  var qr = $("#s-gifts,[data-sec=gift],#s-gift", main); if (qr) new IntersectionObserver(function (es) { air.classList.toggle("off", es[0].isIntersecting); }).observe(qr); // nothing flies over the gift QR
  var off = 0; addEventListener("scroll", function () { air.classList.add("busy"); clearTimeout(off); off = setTimeout(function () { air.classList.remove("busy"); }, 900); }, { passive: true });
})();
