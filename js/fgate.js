// FLOWER GATES (layout "fgate"; views/invite/fgate-cover.ejs, fgate-hero.ejs, public/css/tpl-fgate.css).
// Cover, through invite.js's "coveropen" event (the cover has data-own). Every design has its own opening (data-show):
//   portraits  the groom's and the bride's frames come off the walls, meet in the middle in the light, then pass by at both sides
//   bloom      fresh flowers open one after another into a wreath round the gate, then the wreath opens wide
//   flower     a gold four-petal Khmer flower opens in the doorway until it is as wide as the screen
//   gates      the curtains are drawn aside, then the view goes through the golden gate into the hall
//   curtain    silk curtains close over the gate, a line of light, and they part
//   crest      the gold crest with the couple's initials comes forward on a fall of silk, shines, and the silk is drawn up to both sides
//   swags      rows of scalloped silk come down, a crystal chandelier lights up in front of them, and row after row rises again
// and all end in the flower aisle, then the letter. Skip ends it at any time.
// Only transform and opacity move. Petals: one small canvas; none with reduced motion, Save-Data or on a weak Android phone.
(function () {
  "use strict";
  var body = document.body; if (!body.classList.contains("layout-fgate")) return;
  var Q = new URLSearchParams(location.search), nav = navigator, android = /Android/i.test(nav.userAgent);
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, rec = Q.has("rec"), embed = body.classList.contains("embed");
  var low = !!(nav.connection && nav.connection.saveData) || (android && ((nav.deviceMemory && nav.deviceMemory <= 3) || nav.hardwareConcurrency <= 4));
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var css = function (n) { return getComputedStyle(body).getPropertyValue(n).trim(); };
  var petalUrl = (css("--fg-petals").replace(/\\/g, "").match(/url\(["']?([^"')]+)/) || [])[1];
  function el(cls, into, tag) { var e = document.createElement(tag || "div"); e.className = cls; into.appendChild(e); return e; }
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); }, ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  // the guest's name on a plaque: on one line, 1.4rem down to 1rem; a longer one on two lines, 1.15rem down to 0.8rem (a very long one makes the plaque taller)
  function fitGuest(e) {
    var s = e && $("strong", e); if (!s) return;
    function lines(n, a, b) { for (var f = a; f > b; f -= .05) { s.style.setProperty("--gf", f.toFixed(2) + "rem"); if (s.offsetHeight <= parseFloat(getComputedStyle(s).lineHeight) * (n + .3)) return true; } }
    lines(1, 1.4, .92) || lines(2, 1.15, .78);
  }
  function fitAll() { [].forEach.call(document.querySelectorAll(".fg-plaque"), fitGuest); }
  fitAll(); addEventListener("resize", fitAll); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);

  // petals on a canvas: position (px), speed, turn, size and which of the petals in the strip
  function Petals(cv) {
    var g = cv.getContext("2d"), img = new Image(), ready = false, list = [], n = 3, dpr = Math.min(devicePixelRatio || 1, android ? 1.5 : 2), W = 0, H = 0;
    if (petalUrl) { img.onload = function () { ready = true; n = Math.max(1, Math.round(img.naturalWidth / 96)); }; img.src = petalUrl; }
    function fit() { W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); }
    fit();
    return {
      fit: fit, list: list,
      add: function (x, y, vx, vy, size) { list.push({ x: x, y: y, vx: vx, vy: vy, r: Math.random() * 6.3, vr: (Math.random() - .5) * 4, s: size || 14 + Math.random() * 12, f: Math.floor(Math.random() * 12), w: Math.random() * 6.3 }); },
      step: function (dt, wind, fall) {
        g.clearRect(0, 0, W, H); if (!ready) return list.length;
        for (var i = list.length - 1; i >= 0; i--) {
          var p = list[i]; p.w += dt * 2.2;
          p.vy += fall * dt; p.vy = Math.min(p.vy, fall * 1.4); p.vx += wind * dt - p.vx * .9 * dt;
          p.x += (p.vx + Math.sin(p.w) * 22) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
          if (p.y > H + 40 || p.x < -60 || p.x > W + 60) { list.splice(i, 1); continue; }
          var sq = .55 + .45 * Math.abs(Math.cos(p.w * .8)); // the petal turns over as it falls
          g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, sq); g.drawImage(img, p.f % n * 96, 0, 96, 96, -p.s / 2, -p.s / 2, p.s, p.s); g.restore();
        }
        return list.length;
      }
    };
  }

  // ================= the cover =================
  var cover = $("#cover");
  if (cover && cover.classList.contains("cover-fgate")) (function () {
    var scene = $(".fg-scene", cover), front = $(".fg-front", cover), words = $(".fg-words", cover), foot = $(".fg-foot", cover), play = $(".fg-play", cover), vid = $("video", cover), door = $(".fg-door", cover);
    var open = false, over = false, timers = [], raf = 0, show = cover.getAttribute("data-show");
    // the title above the gate, the gate lifted right under it; the names and the date above the guest's plaque, as big as fits without covering
    // the couple: on one line each, side by side or one above the other; very long ones may take two lines, and a small screen may cover their legs
    function room() {
      if (open || over) return;
      var c = cover.getBoundingClientRect(), top = parseFloat(css("--gate-top")) || 24, rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      var hd = $(".c-headline", front), nm = $(".c-names", words); if (hd) hd.dispatchEvent(new Event("rebend"));
      scene.style.setProperty("--lift", "0px"); var s = scene.getBoundingClientRect(), t = front.getBoundingClientRect();
      var lift = Math.max(0, Math.min(c.height * .27, s.top + s.height * top / 100 - t.bottom - .3 * rem)); scene.style.setProperty("--lift", lift.toFixed(1) + "px");
      var d = door.getBoundingClientRect(), ns = nm ? [].filter.call(nm.children, function (e) { return !e.classList.contains("amp"); }) : [], limit = 0;
      function ink(e) { // the letters only: the boxes round them are as wide as the page
        var w = document.createTreeWalker(e, 4), n, l = 1e6, r = -1e6; while ((n = w.nextNode())) if (n.data.trim()) { var g = document.createRange(); g.selectNodeContents(n); var b = g.getBoundingClientRect(); if (b.width) { l = Math.min(l, b.left); r = Math.max(r, b.right); } }
        return { left: l, right: r };
      }
      function set(m) { words.classList.toggle("fg-row", m === "row"); words.classList.toggle("fg-wrap", m === "wrap"); }
      function fits(z) {
        words.style.setProperty("--fz", z + "px"); var l = c.left + 1.3 * rem, r = c.right - 1.3 * rem;
        return foot.getBoundingClientRect().top >= limit && ns.every(function (e) { var b = ink(e); return b.left >= l && b.right <= r; });
      }
      function biggest(m) {
        set(m); var a = 7, b = Math.min(1.5 * rem, 27); if (fits(b)) return b; if (!fits(a)) return 0;
        while (b - a > .4) { var h = (a + b) / 2; if (fits(h)) a = h; else b = h; } return a;
      }
      // how much of the doorway may be covered: the least that still gives nearly the biggest names
      var tries = [.1, .2, .3, .4, .5, .65].map(function (part) {
        limit = d.bottom - d.height * part; var st = biggest("stack"), ro2 = biggest("row"), o = ro2 >= st || ro2 >= 17 ? [ro2, "row"] : [st, "stack"];
        if (o[0] < 11.5) { var w = biggest("wrap"); if (w > o[0] * 1.15) o = [w, "wrap"]; } return o;
      }), top5 = Math.max.apply(0, tries.slice(0, 5).map(function (o) { return o[0]; })), pick = tries.filter(function (o) { return o[0] >= Math.max(7.9, Math.min(14, top5 * .85)); })[0] || [7.9, "stack"], best = pick[0], mode = pick[1];
      set(mode); words.style.setProperty("--fz", best.toFixed(2) + "px");
      cover.style.setProperty("--sh", Math.min(c.height * .8, c.bottom - foot.getBoundingClientRect().top + 4.2 * rem).toFixed(0) + "px");
    }
    room(); addEventListener("resize", room); if (window.ResizeObserver) { var ro = new ResizeObserver(room); ro.observe(cover); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(room);
    if (vid) vid.load();

    cover.addEventListener("coveropen", function (e) {
      e.preventDefault(); if (open) return; open = true;
      var done = e.detail, C = cover.classList;
      function at(f, ms) { timers.push(setTimeout(function () { if (!over) f(); }, ms)); }
      function finish(fast) {
        if (over) return; over = true; timers.forEach(clearTimeout); cancelAnimationFrame(raf); done();
        C.add("fg-gone"); setTimeout(function () { if (vid) vid.pause(); cover.remove(); }, fast ? 450 : 750);
      }
      $(".fg-skip", cover).addEventListener("click", function () { finish(true); }); C.add("opening");
      if (reduce || rec) { C.add("fg-o", "fg-door-on"); at(function () { finish(); }, reduce ? 700 : 2400); return; }
      // on the cover the picture is lifted to make room for the names; when these go it comes down again until its lower edge is the screen's, so the
      // carpet is the painted one all the way (it used to go on as a mirror image, a carpet bent in the middle; owner, 2026-12-26)
      var lift = parseFloat(scene.style.getPropertyValue("--lift")) || 0; scene.style.setProperty("--lift", "0px");
      var sr = scene.getBoundingClientRect(), d = door.getBoundingClientRect();
      var W = cover.clientWidth, H = cover.clientHeight, cx = d.left + d.width / 2, cy = d.top + d.height / 2;
      // how much the stage must grow for the doorway to fill the screen
      var zk = Math.max(W / Math.max(1, d.width), H / Math.max(1, d.height)) * 1.35; cover.style.setProperty("--zk", zk.toFixed(2));
      function push(ms) { cover.style.setProperty("--pt", ms + "ms"); C.add("fg-push"); }
      function lightDoor() { C.add("fg-door-on"); if (!low) petals(); }
      C.add("fg-o", "fg-gild");
      ({
        portraits: function () {
          var cards = [".l", ".r"].map(function (s, i) {
            var ov = $(".fg-ov" + s, cover), ph = $("img", ov), r = ov.getBoundingClientRect(), w = Math.min(W * .43, 300, H * .3); if (!ph) return null;
            var c = el("fg-card", play), in_ = el("fg-cph", c); in_.appendChild(ph.cloneNode()); el("fg-cfr", c);
            c.style.width = w + "px"; var x1 = W / 2 + (i ? 1 : -1) * w * .52, y1 = H * .43, k0 = r.width / (w * .7);
            c.style.left = x1 - w / 2 + "px"; c.style.top = y1 - w * 1.2756 / 2 + "px";
            var dx = r.left + r.width / 2 - x1, dy = r.top + r.height / 2 - y1;
            c.animate([{ transform: "translate(" + dx + "px," + dy + "px) scale(" + k0 + ")", opacity: 0 }, { transform: "translate(" + dx + "px," + dy + "px) scale(" + k0 * 1.04 + ")", opacity: 1, offset: .14, easing: "cubic-bezier(.45,0,.2,1)" }, { transform: "none", opacity: 1 }], { duration: 1900, delay: i * 260, fill: "both" });
            return [c, i ? 1 : -1];
          }).filter(Boolean);
          at(function () { C.add("fg-warm"); }, 1700);
          at(lightDoor, 2300);
          at(function () {
            cards.forEach(function (c) { c[0].animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: .55 }, { transform: "translate(" + c[1] * W * .95 + "px," + H * .1 + "px) scale(2.3)", opacity: 0 }], { duration: 1900, easing: "cubic-bezier(.6,0,.8,.6)", fill: "forwards" }); });
            push(2700);
          }, 3500);
          at(function () { finish(); }, 6100);
        },
        bloom: function () {
          var N = 22, wr = el("fg-wreath", play), S = Math.min(W, H * .62); wr.style.left = cx + "px"; wr.style.top = H * .47 + "px";
          for (var i = 0; i < N; i++) {
            var a = -Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) / N * 2 * Math.PI, j = i % 3, f = el("fg-bud", wr), size = S * (.27 + j * .035);
            f.style.width = size + "px"; f.style.left = Math.cos(a) * S * .39 - size / 2 + "px"; f.style.top = Math.sin(a) * S * .56 - size / 2 + "px";
            var turn = a * 57.3 + 90 + (j - 1) * 14;
            f.animate([{ transform: "rotate(" + (turn - 50) + "deg) scale(0)", opacity: 0 }, { opacity: 1, offset: .25 }, { transform: "rotate(" + (turn + 4) + "deg) scale(1.07)", offset: .75 }, { transform: "rotate(" + turn + "deg) scale(1)", opacity: 1 }], { duration: 1100, delay: 100 + i * 85, easing: "cubic-bezier(.2,.8,.3,1)", fill: "both" });
          }
          at(lightDoor, 2200);
          at(function () { wr.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: .7 }, { transform: "scale(3.6) rotate(9deg)", opacity: 0 }], { duration: 2300, easing: "cubic-bezier(.6,.02,.8,.6)", fill: "forwards" }); push(2700); }, 3250);
          at(function () { finish(); }, 5900);
        },
        flower: function () {
          // one closed shape: four pointed petals (a Khmer four-petal flower), three gold edges round the picture of the aisle
          var R = Math.hypot(W, H), pts = [], box = R * 1.5, i, layers = [];
          for (i = 0; i < 144; i++) { var a = i / 144 * 2 * Math.PI, q = Math.abs(Math.cos(2 * a)), r = 22 + 21 * Math.pow(q, .8) + 7 * Math.pow(q, 9); pts.push((50 + Math.cos(a) * r).toFixed(2) + "% " + (50 + Math.sin(a) * r).toFixed(2) + "%"); }
          var poly = "polygon(" + pts.join(",") + ")", wrap = el("fg-iris", play), inner;
          [1.16, 1.1, 1.05, 1].forEach(function (k, n) { var l = el("fg-ir r" + n, wrap); l.style.cssText = "width:" + box + "px;height:" + box + "px;left:" + (cx - box / 2) + "px;top:" + (cy - box / 2) + "px"; l.style.webkitClipPath = l.style.clipPath = poly; layers.push([l, k]); });
          inner = el("fg-iin", layers[3][0]); // the lit end of the hall (41% down the picture) sits in the middle of the flower
          var ih = Math.max((H - cy) / .59, cy / .41), it = cy - .41 * ih; inner.style.cssText = "width:" + W + "px;height:" + ih + "px;left:" + (box / 2 - cx) + "px;top:" + (box / 2 - cy + it) + "px;transform-origin:" + cx + "px " + (cy - it) + "px";
          var t0 = 0, D = 3300, s0 = d.width * .2 / box, s1 = 1.75;
          (function frame(now) {
            if (over) return; t0 = t0 || now; var t = clamp((now - t0) / D), u = t < .42 ? ease(t / .42) * .16 : .16 + Math.pow((t - .42) / .58, 2.1) * .84;
            var s = s0 * Math.pow(s1 / s0, .02 + .98 * Math.pow(u, .55)), turn = 45 * ease(clamp(t / .62));
            if (!u) s = .0001;
            layers.forEach(function (l) { l[0].style.transform = "rotate(" + turn + "deg) scale(" + s * l[1] + ")"; });
            inner.style.transform = "rotate(" + -turn + "deg) scale(" + 1 / Math.max(.001, s) * (1 + t * .16) + ")";
            if (t < 1) raf = requestAnimationFrame(frame);
          })(performance.now());
          at(function () { C.add("fg-door-on"); if (!low) petals(); }, 1500);
          at(function () { finish(); }, 4300);
        },
        gates: function () {
          // first the curtains are drawn aside and the couple stand in the open doorway, then the view goes through the gate into the hall (owner,
          // 2026-12-26: "open curtain first before zoom"; one gate, not three in a row). The curtains are painted on the gate's picture: the same
          // picture is laid four times, each cut to its own part - the gate without them, the two curtains, the carpet where they stood.
          // Q: the whole doorway, left, top, right, bottom (% of the picture), then the curtains' feet: how low, and how wide at each side
          var Q = [34.1, 44.2, 65.95, 77.1, 78.95, 40.1, 60.2], st = $(".fg-stage", cover), s = sr, bg = el("fg-far", play), g = el("fg-gt", play), PULL = 1500, HOLD = 2050, D = 3300;
          function part(poly, to) { var x = st.cloneNode(true); x.style.webkitClipPath = x.style.clipPath = "polygon(" + poly.map(function (q) { return typeof q === "string" ? q : q[0] + "% " + q[1] + "%"; }).join(",") + ")"; (to || g).appendChild(x); return x; }
          [".fg-ov.l", ".fg-ov.r", ".fg-wing.l", ".fg-wing.r"].forEach(function (q) { g.appendChild($(q, cover).cloneNode(true)); });
          var who = $(".fg-door :is(img,video)", cover), dr = el("fg-hole fg-door", g); dr.style.cssText = "left:" + Q[0] + "%;top:" + Q[1] + "%;right:" + (100 - Q[2]) + "%;bottom:" + (100 - Q[3]) + "%";
          if (who && who.tagName === "VIDEO") { dr.appendChild(who); who.play().catch(function () {}); } else if (who) dr.appendChild(who.cloneNode()); else dr.style.background = "none";
          part(["evenodd", [0, 0], [100, 0], [100, 100], [0, 100], [0, 0], [Q[0], Q[1]], [Q[2], Q[1]], [Q[2], Q[4]], [Q[6], Q[4]], [Q[6], Q[3]], [Q[5], Q[3]], [Q[5], Q[4]], [Q[0], Q[4]], [Q[0], Q[1]], [0, 0]]);
          var fw = Q[5] - Q[0], fr = Q[2] - Q[6];
          part([[Q[5], Q[3]], [Q[5] + fw, Q[3]], [Q[5] + fw, Q[4]], [Q[5], Q[4]]]).style.transform = "translateX(" + -fw + "%)";
          part([[Q[6] - fr, Q[3]], [Q[6], Q[3]], [Q[6], Q[4]], [Q[6] - fr, Q[4]]]).style.transform = "translateX(" + fr + "%)";
          [[part([[Q[0], Q[1]], [50, Q[1]], [50, Q[3]], [Q[5], Q[3]], [Q[5], Q[4]], [Q[0], Q[4]]]), Q[0]], [part([[Q[2], Q[1]], [50, Q[1]], [50, Q[3]], [Q[6], Q[3]], [Q[6], Q[4]], [Q[2], Q[4]]]), Q[2]]].forEach(function (c, n) {
            c[0].style.transformOrigin = c[1] + "% 0"; c[0].animate([{ transform: "none" }, { transform: "scaleX(.24) skewY(" + (n ? -1 : 1) + "deg)", offset: .82 }, { transform: "scaleX(.2)" }], { duration: PULL, delay: 150, easing: "cubic-bezier(.45,0,.2,1)", fill: "both" });
          });
          g.style.cssText = "width:" + s.width + "px;height:" + s.height + "px;left:" + s.left + "px;top:" + s.top + "px;transform-origin:" + (cx - s.left) + "px " + (cy - s.top) + "px";
          var dw = s.width * (Q[2] - Q[0]) / 100, dh = s.height * (Q[3] - Q[1]) / 100, Z = zk * 1.08, t0 = 0; bg.style.transformOrigin = cx + "px " + cy + "px";
          function frame(now) {
            if (over) return; t0 = t0 || now; var t = clamp((now - t0) / D), z = Math.pow(Z, (t < .16 ? t * t / .32 : t - .08) / .92);
            g.style.transform = "scale(" + z.toFixed(4) + ")"; g.style.opacity = z > zk * .62 ? clamp((zk - z) / (zk * .38)) : 1; g.style.visibility = z > zk ? "hidden" : "";
            bg.style.transform = "scale(" + Math.max(.62, Math.min(1.12, Math.max(dw / W, dh / H) * z * 1.25)).toFixed(4) + ")";
            if (t < 1) raf = requestAnimationFrame(frame);
          }
          C.add("fg-many");
          at(function () { dr.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1000, easing: "ease-in-out", fill: "forwards" }); if (!low) petals(); }, HOLD);
          at(function () { raf = requestAnimationFrame(frame); }, HOLD + 250);
          at(function () { finish(); }, HOLD + 250 + D - 100);
        },
        curtain: function () {
          var L = el("fg-cur l", play), R = el("fg-cur r", play), line = el("fg-line", play);
          L.animate([{ transform: "translateX(-104%)" }, { transform: "none" }], { duration: 1500, easing: "cubic-bezier(.4,0,.2,1)", fill: "both" });
          R.animate([{ transform: "scaleX(-1) translateX(-104%)" }, { transform: "scaleX(-1)" }], { duration: 1500, easing: "cubic-bezier(.4,0,.2,1)", fill: "both" });
          line.animate([{ opacity: 0, transform: "scaleY(0)" }, { opacity: 1, transform: "scaleY(1)", offset: .6 }, { opacity: 0, transform: "scaleX(26)" }], { duration: 1500, delay: 1350, easing: "ease-in", fill: "both" });
          at(function () { C.add("fg-door-on", "fg-in"); }, 1550);
          at(function () {
            L.animate([{ transform: "none" }, { transform: "translateX(-6%) scaleX(.16)" }], { duration: 2100, easing: "cubic-bezier(.5,0,.25,1)", fill: "forwards" });
            R.animate([{ transform: "scaleX(-1)" }, { transform: "scaleX(-1) translateX(-6%) scaleX(.16)" }], { duration: 2100, easing: "cubic-bezier(.5,0,.25,1)", fill: "forwards" });
            if (!low) petals();
          }, 2250);
          at(function () { finish(); }, 4900);
        },
        crest: function () {
          var L = el("fg-silk l", play), R = el("fg-silk r", play), rays = el("fg-rays", play), big = el("fg-seal", play), src = $(".fg-mono", cover), size = Math.min(W * .74, H * .42, 460);
          el("fg-sealimg", big); if (src) { var t = src.cloneNode(true); t.className = "fg-mono fg-sealt c-mono"; t.removeAttribute("style"); t.querySelectorAll("span").forEach(function (x) { x.removeAttribute("style"); }); big.appendChild(t); }
          var r = (src || door).getBoundingClientRect(), x0 = r.left + r.width / 2 - W / 2, y0 = r.top + r.height / 2 - H * .44, k0 = r.width / (size * .5);
          big.style.cssText = "width:" + size + "px;height:" + size + "px;left:" + (W - size) / 2 + "px;top:" + (H * .44 - size / 2) + "px"; big.style.setProperty("--cs", size + "px");
          [[L, ""], [R, "scaleX(-1) "]].forEach(function (s) { s[0].animate([{ transform: s[1] + "translateY(-102%)" }, { transform: s[1] + "translateY(0)" }], { duration: 1350, delay: 250, easing: "cubic-bezier(.35,0,.2,1)", fill: "both" }); });
          big.animate([{ transform: "translate(" + x0 + "px," + y0 + "px) scale(" + k0 + ")", opacity: 0 }, { transform: "translate(" + x0 + "px," + y0 + "px) scale(" + k0 * 1.03 + ")", opacity: 1, offset: .16, easing: "cubic-bezier(.45,0,.2,1)" }, { transform: "none", opacity: 1 }], { duration: 1650, fill: "both" });
          rays.style.top = H * .44 + "px"; rays.animate([{ opacity: 0, transform: "rotate(0) scale(.5)" }, { opacity: .9, offset: .45 }, { opacity: 0, transform: "rotate(38deg) scale(1.25)" }], { duration: 2700, delay: 1450, easing: "ease-out", fill: "both" });
          at(function () { big.classList.add("fg-lit"); }, 1450);
          at(function () { C.add("fg-door-on", "fg-in"); }, 1750);
          at(function () { // drawn up and tied to the sides, like the pavilion's own drapes
            L.animate([{ transform: "none" }, { transform: "translateX(-9%) rotate(9deg) scaleX(.3)", offset: .75 }, { transform: "translateX(-60%) rotate(12deg) scaleX(.22)" }], { duration: 2500, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" });
            R.animate([{ transform: "scaleX(-1)" }, { transform: "scaleX(-1) translateX(-9%) rotate(9deg) scaleX(.3)", offset: .75 }, { transform: "scaleX(-1) translateX(-60%) rotate(12deg) scaleX(.22)" }], { duration: 2500, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" });
            big.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: .6 }, { transform: "translateY(" + -H * .3 + "px) scale(1.5)", opacity: 0 }], { duration: 2100, easing: "cubic-bezier(.5,0,.6,1)", fill: "forwards" });
            if (!low) petals();
          }, 3300);
          at(function () { finish(); }, 5900);
        },
        swags: function () {
          var fit = (css("--fg-swagr") || "2.6 .4").split(" ").map(Number), w = Math.max(W * 1.12, Math.min(W * 1.75, 900)), h = w / fit[0], gap = h * fit[1], n = Math.ceil((H + gap * .4) / gap), rows = [], i;
          for (i = 0; i < n; i++) { var s = el("fg-swag", play); s.style.cssText = "width:" + w + "px;height:" + h + "px;left:" + (W - w) / 2 + "px;top:" + (i * gap - gap * .35) + "px;z-index:" + (n - i); if (i % 2) s.style.backgroundPosition = "0 0"; rows.push(s); }
          rows.forEach(function (s, k) { s.animate([{ transform: "translateY(" + -((k + 1) * gap + h) + "px)" }, { transform: "none" }], { duration: 1250, delay: (n - 1 - k) * 70, easing: "cubic-bezier(.3,0,.2,1)", fill: "both" }); });
          var cw = Math.min(W * .8, H * .44, 480), ch = el("fg-lamp", play), glow = el("fg-glow", ch); el("fg-lampimg", ch); el("fg-lampon", ch);
          ch.style.cssText = "width:" + cw + "px;left:" + (W - cw) / 2 + "px;top:" + H * .12 + "px"; glow.style.opacity = 0;
          for (i = 0; i < (low ? 5 : 12); i++) { var st = el("fg-star", ch); st.style.cssText = "left:" + (12 + Math.random() * 76) + "%;top:" + (32 + Math.random() * 56) + "%;animation-delay:" + (1.9 + Math.random() * 1.6).toFixed(2) + "s;--k:" + (.6 + Math.random() * .8).toFixed(2); }
          ch.animate([{ transform: "translateY(" + -(H * .12 + cw * 1.2) + "px)" }, { transform: "translateY(10px)", offset: .8 }, { transform: "none" }], { duration: 1500, delay: 500, easing: "cubic-bezier(.3,0,.25,1)", fill: "both" });
          at(function () { ch.classList.add("fg-lit"); }, 1850);
          at(function () { C.add("fg-door-on", "fg-in"); }, 2000);
          at(function () {
            rows.slice().reverse().forEach(function (s, k) { s.animate([{ transform: "none" }, { transform: "translateY(" + -((n - k) * gap + h) + "px)" }], { duration: 1900, delay: k * 110, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" }); });
            ch.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: .7 }, { transform: "translateY(" + -H * .5 + "px) scale(1.12)", opacity: 0 }], { duration: 2300, delay: 500, easing: "cubic-bezier(.5,0,.5,1)", fill: "forwards" });
            if (!low) petals();
          }, 3300);
          at(function () { finish(); }, 6200);
        }
      }[show] || function () { lightDoor(); at(function () { push(2700); }, 900); at(function () { finish(); }, 3600); })();
      // (after the opening has measured where things are)
      if (lift > 1) [scene].concat(show === "curtain" || show === "swags" ? [] : [play]).forEach(function (e) { e.animate([{ translate: "0 " + -lift + "px" }, { translate: "0 0" }], { duration: 900, easing: "cubic-bezier(.4,0,.2,1)" }); });

      function petals() {
        var P = Petals($(".fg-pet", cover)), t0 = 0, last = 0, spawned = 0;
        (function frame(now) {
          if (over) return; requestAnimationFrame(frame); t0 = t0 || now; var t = (now - t0) / 1000, dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
          if (t < 2.7) for (var want = Math.floor(t * 20 + t * t * 5); spawned < want; spawned++) {
            var a = Math.random() * 6.283, v = 90 + t * 120 + Math.random() * 130;
            if (spawned % 3) P.add(cx + (Math.random() - .5) * W * .5, cy + (Math.random() - .5) * 80, Math.cos(a) * v * 1.3, Math.sin(a) * v - 90, 11 + t * 5 + Math.random() * 13);
            else P.add(Math.random() * W, -30, 0, 60 + Math.random() * 80, 14 + Math.random() * 12);
          }
          P.step(dt, 0, 150);
        })(performance.now());
      }
    });
  })();

  // ================= the letter =================
  var card = $("main.inv-card"); if (!card) return;
  if (embed) return;
  var joins = [];
  [].slice.call(card.querySelectorAll(":scope > section")).forEach(function (s, i) {
    if (!i) return; var j = document.createElement("div"); j.className = "fg-join"; j.setAttribute("aria-hidden", "true");
    j.innerHTML = "<i></i><i></i><i></i><i></i><i></i>"; s.before(j); joins.push(j);
  });
  if (reduce || rec || !("IntersectionObserver" in window)) { joins.forEach(function (j) { j.classList.add("in"); }); return; }
  var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }); }, { rootMargin: "0px 0px -12% 0px" });
  joins.forEach(function (j) { io.observe(j); });
  if (low) return;
  // drifting petals: one now and then, more and faster while the guest scrolls
  var cv = document.createElement("canvas"); cv.className = "fg-fall"; cv.setAttribute("aria-hidden", "true"); body.appendChild(cv);
  var P = Petals(cv), y0 = scrollY, vel = 0, tick = 0, last = 0, acc = 0, quiet = 0, on = false;
  addEventListener("resize", function () { P.fit(); });
  function frame(now) {
    tick = 0; if (document.hidden) return; if (last && now - last < 30) return ask();
    var dt = Math.min(.06, (now - (last || now)) / 1000); last = now;
    var y = scrollY, dy = y - y0; y0 = y; vel = vel * .9 + Math.abs(dy) * .1;
    acc += dt * (.35 + Math.min(3, vel / 14));
    while (acc > 1 && P.list.length < 18) { acc -= 1; P.add(Math.random() * innerWidth, -30, 10 - Math.random() * 30, 20 + Math.random() * 20, 13 + Math.random() * 9); }
    if (acc > 1) acc = 1;
    var n = P.step(dt, dy > 0 ? -12 : 12, 34 + Math.min(90, vel * 3));
    quiet = n ? 0 : quiet + dt;
    if (quiet < 4) ask(); else setTimeout(function () { last = 0; quiet = 0; ask(); }, 2500); // nothing out: look again in a while
  }
  function ask() { if (!tick) tick = requestAnimationFrame(frame); }
  function start() { if (on) return; on = true; ask(); }
  if (document.getElementById("cover")) addEventListener("coveropen", function () { setTimeout(start, 4000); }, true); else start();
  document.addEventListener("visibilitychange", function () { if (!document.hidden && on) ask(); });
  setTimeout(start, 9000);
})();
