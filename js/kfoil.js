// GOLD FOIL GATES (layout "kfoil"; views/invite/kfoil.ejs, public/css/tpl-kfoil.css).
// Cover, through invite.js's "coveropen" event (the cover has data-own):
//   1 the silk front opens in the design's own way (data-open; OPEN below). It is one still picture until the tap; then it is swapped for
//     a few pieces that only move, turn or fade (the phone's graphics chip does that), and removed as soon as they are gone.
//   2 the couple's photo is under it, full screen in the gold frame, moving slowly. Meanwhile the video loads.
//   3 the video melts in over the photo as soon as it really plays, at the earliest after PHOTO ms. Not there after WAIT ms: the letter comes anyway.
//   4 the letter: the gold frame stays, the video melts away.
// Skip ends it at any time; reduced motion, Save-Data and the story recorder (?rec) go from the photo to the letter.
(function () {
  "use strict";
  var body = document.body; if (!body.classList.contains("layout-kfoil")) return;
  var PHOTO = 2600, WAIT = 6500, FILM = 7600;
  var nav = navigator, android = /Android/i.test(nav.userAgent), Q = new URLSearchParams(location.search);
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, rec = Q.has("rec"), embed = body.classList.contains("embed");
  var save = !!(nav.connection && nav.connection.saveData), low = save || (android && ((nav.deviceMemory && nav.deviceMemory <= 3) || nav.hardwareConcurrency <= 4));
  function $(s, r) { return (r || document).querySelector(s); }
  function el(c, p) { var e = document.createElement("i"); e.className = c; if (p) p.appendChild(e); return e; }

  // ---------- what falls: gold leaf, romduol, lotus petals, lights. Drawn once each, then only placed ----------
  function sprite(kind, col) {
    var c = document.createElement("canvas"), g = c.getContext("2d"), G; c.width = c.height = 64; g.translate(32, 32);
    function grad(a, b, d) { G = g.createLinearGradient(-24, -24, 24, 24); G.addColorStop(0, a); G.addColorStop(.5, b); G.addColorStop(1, d); return G; }
    function petal(l, w) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, -l * .3, w * .9, -l * .85, 0, -l); g.bezierCurveTo(-w * .9, -l * .85, -w, -l * .3, 0, 0); g.fill(); }
    if (kind === "gold") { g.fillStyle = grad("#fff6cf", "#e4b954", "#a87420"); petal(26, 13); g.scale(1, -1); g.globalAlpha = .85; petal(22, 11); }
    else if (kind === "romduol") { for (var i = 0; i < 3; i++) { g.save(); g.rotate(i * 2.094); g.fillStyle = grad("#fffbe6", "#f6e4a2", "#d9b456"); petal(27, 15); g.restore(); } g.fillStyle = "#e0a93a"; g.beginPath(); g.arc(0, 0, 5.5, 0, 7); g.fill(); }
    else if (kind === "lotus") { g.translate(0, 24); g.fillStyle = grad("#fff4f4", "#f7b9c8", "#d9718f"); petal(50, 19); }
    else { G = g.createRadialGradient(0, 0, 0, 0, 0, 30); G.addColorStop(0, "rgba(255,250,225,1)"); G.addColorStop(.18, "rgba(255,226,150,.85)"); G.addColorStop(1, "rgba(255,206,110,0)"); g.fillStyle = G; g.fillRect(-32, -32, 64, 64); }
    return c;
  }
  function Fall(cv, kind) {
    var g = cv.getContext("2d"), im = sprite(kind), list = [], q = Math.min(devicePixelRatio || 1, android ? 1.5 : 2), W, H, up = kind === "spark";
    function fit() { W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * q); cv.height = Math.round(H * q); }
    fit();
    return {
      fit: fit, list: list,
      add: function (x, y, vx, vy, s) { list.push({ x: x == null ? Math.random() * W : x, y: y == null ? (up ? H + 20 : -24) : y, vx: vx || 0, vy: vy || 0, s: s || 9 + Math.random() * 12, r: Math.random() * 6.3, k: Math.random() * 6.3, vr: (Math.random() - .5) * 2.4, a: 0, t: 0 }); },
      step: function (dt, wind, speed) {
        g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H);
        for (var i = list.length - 1; i >= 0; i--) {
          var p = list[i], want = (up ? -1 : 1) * speed * (.6 + p.s / 26); p.t += dt; p.k += dt * 1.7; p.a = Math.min(1, p.t * 2);
          p.vy += (want - p.vy) * Math.min(1, dt * 1.6); p.vx += (wind - p.vx) * Math.min(1, dt * 1.2);
          p.x += (p.vx + Math.sin(p.k) * 16) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
          if (p.y > H + 30 || p.y < -60 || p.x < -60 || p.x > W + 60) { list.splice(i, 1); continue; }
          var c = Math.cos(p.r) * q, s = Math.sin(p.r) * q, f = up ? 1 : .45 + .55 * Math.abs(Math.cos(p.k * .7)); // it turns over as it falls
          g.globalAlpha = p.a * (up ? .55 + .45 * Math.sin(p.k * 2) : .95);
          g.setTransform(c, s, -s * f, c * f, p.x * q, p.y * q); g.drawImage(im, -p.s, -p.s, p.s * 2, p.s * 2);
        }
        g.globalAlpha = 1; return list.length;
      }
    };
  }

  // ---------- the ways the front opens. Each piece: [left, top, width, height] in shares of the screen, what it does, wait, time ----------
  var SLOW = "cubic-bezier(.62,.02,.2,1)", FLY = "cubic-bezier(.55,.05,.3,1)";
  function P(l, t, w, h, to, o) { return Object.assign({ l: l, t: t, w: w, h: h, to: to, at: 0, ms: 1700, ease: SLOW, org: "50% 50%" }, o || {}); }
  // cut: where its gold hem runs, as lines in shares of the screen ("l", "r", "t", "b": that side of the piece)
  var OPEN = {
    // Angkor: the silk parts BEHIND the gold gate, the couple stands in the gateway, then the guest walks through it
    portal: function () { return [P(0, 0, .5, 1, "translate3d(-102%,0,0)", { only: ".kf-silk", cut: "r", ms: 1900 }), P(.5, 0, .5, 1, "translate3d(102%,0,0)", { only: ".kf-silk", cut: "l", ms: 1900 }), P(0, 0, 1, 1, "scale(2.9)", { only: ".kf-g", at: 1750, ms: 1900, org: "50% 74%", ease: "cubic-bezier(.5,.02,.6,1)", fade: .5 })]; },
    // the leather case: a gold seal turns like a lock, then two heavy doors swing open
    vault: function () { return [P(0, 0, .5, 1, "rotateY(-108deg)", { org: "0 50%", edge: 1, cut: "r", at: 500, ms: 2000 }), P(.5, 0, .5, 1, "rotateY(108deg)", { org: "100% 50%", edge: 1, cut: "l", at: 500, ms: 2000 })]; },
    doors: function () { return [P(0, 0, .5, 1, "rotateY(-104deg)", { org: "0 50%", edge: 1, cut: "r", ms: 1900 }), P(.5, 0, .5, 1, "rotateY(104deg)", { org: "100% 50%", edge: 1, cut: "l", ms: 1900 })]; },
    slide: function () { return [P(0, 0, .5, 1, "translate3d(-102%,0,0)", { cut: "r" }), P(.5, 0, .5, 1, "translate3d(102%,0,0)", { cut: "l" })]; },
    curtain: function () { // two silk curtains gather to the sides
      var a = []; for (var i = 0; i < 4; i++) { a.push(P(i / 8, 0, .1255, 1, "translate3d(" + (-104 * (i + 1)) + "%,0,0) scaleX(.55)", { at: (3 - i) * 90, org: "0 50%", ms: 1500, cut: i === 3 ? "r" : "" })); a.push(P(.875 - i / 8, 0, .1255, 1, "translate3d(" + 104 * (i + 1) + "%,0,0) scaleX(.55)", { at: (3 - i) * 90, org: "100% 50%", ms: 1500, cut: i === 3 ? "l" : "" })); } return a;
    },
    fold: function () { // a folding screen: the two middle leaves fold behind the outer ones, then both turn away
      return [P(0, 0, .25, 1, "rotateY(-98deg)", { org: "0 50%", ms: 1900, cut: "r" }), P(.25, 0, .25, 1, "translate3d(-200%,0,0) rotateY(98deg)", { org: "100% 50%", ms: 1900, cut: "lr" }), P(.5, 0, .25, 1, "translate3d(200%,0,0) rotateY(-98deg)", { org: "0 50%", ms: 1900, cut: "lr" }), P(.75, 0, .25, 1, "rotateY(98deg)", { org: "100% 50%", ms: 1900, cut: "l" })];
    },
    ribbons: function () { var a = []; for (var i = 0; i < 6; i++) a.push(P(i / 6, 0, 1 / 6 + .002, 1, "translate3d(0," + (i % 2 ? 102 : -102) + "%,0)", { at: Math.abs(i - 2.5) * 130, ms: 1450, cut: (i ? "l" : "") + (i < 5 ? "r" : "") })); return a; },
    walk: function () { return [P(0, 0, 1, 1, "scale(2.6)", { ms: 1900, org: "50% 62%", ease: "cubic-bezier(.45,.05,.55,.95)", fade: .12 })]; },
    cross: function () { return [P(0, 0, 1, 1, "translate3d(-70%,-105%,0) rotate(-9deg)", { clip: "polygon(0 0,100.4% 0,0 100.4%)", ms: 1900, cut: [[1, 0, 0, 1]] }), P(0, 0, 1, 1, "translate3d(70%,105%,0) rotate(-9deg)", { clip: "polygon(100% 0,100% 100%,0 100%)", ms: 1900, cut: [[1, 0, 0, 1]] })]; },
    book: function () { return [P(0, 0, 1, 1, "rotateY(-118deg)", { org: "0 50%", ms: 2100, edge: 1, cut: "r" })]; },
    // five of their own
    bloom: function () { // eight silk petals open from the middle like a flower
      var a = [], n = low ? 4 : 8, R = 160; for (var i = 0; i < n; i++) {
        var d = 360 / n, m = i * d + d / 2, A = (i * d - .4) * Math.PI / 180, B = ((i + 1) * d + .4) * Math.PI / 180, M = m * Math.PI / 180, f = function (x) { return (50 + R * Math.cos(x)).toFixed(1) + "% " + (50 + R * Math.sin(x)).toFixed(1) + "%"; };
        a.push(P(0, 0, 1, 1, "translate3d(" + (Math.cos(M) * 105).toFixed(1) + "%," + (Math.sin(M) * 105).toFixed(1) + "%,0) rotate(38deg)", { clip: "polygon(50% 50%," + f(A) + "," + f(M) + "," + f(B) + ")", at: i * 70, ms: 1800, cut: [A, B].map(function (x) { return [.5, .5, .5 + Math.cos(x) * .8, .5 + Math.sin(x) * .8]; }) }));
      } return a;
    },
    flaps: function () { // the four sides of a folded letter open outwards, the upper one last
      return [P(0, .5, 1, .5, "rotateX(-112deg)", { clip: "polygon(0 100%,50% 0,100% 100%)", org: "50% 100%", at: 420, ms: 1300, cut: [[0, 1, .5, .5], [1, 1, .5, .5]] }), P(0, 0, .5, 1, "rotateY(-112deg)", { clip: "polygon(0 0,100.6% 50%,0 100%)", org: "0 50%", at: 200, ms: 1300, cut: [[0, 0, .5, .5], [0, 1, .5, .5]] }), P(.5, 0, .5, 1, "rotateY(112deg)", { clip: "polygon(100% 0,-.6% 50%,100% 100%)", org: "100% 50%", at: 200, ms: 1300, cut: [[1, 0, .5, .5], [1, 1, .5, .5]] }), P(0, 0, 1, .5, "rotateX(112deg)", { clip: "polygon(0 0,50% 100.6%,100% 0)", org: "50% 0", ms: 1300, cut: [[0, 0, .5, .5], [1, 0, .5, .5]] })];
    },
    mandala: function () { // both halves turn like two wheels while they part
      return [P(0, 0, .5, 1, "translate3d(-150%,0,0) rotate(-27deg)", { org: "0 50%", ms: 2000 }), P(.5, 0, .5, 1, "translate3d(150%,0,0) rotate(27deg)", { org: "100% 50%", ms: 2000 })];
    },
    scroll: function () { return [P(0, 0, 1, 1, "scroll", { ms: 2200 })]; },
    tiles: function () { // the woven squares turn over one after the other, from the middle outwards
      var a = [], C = 4, R = low ? 5 : 7; for (var y = 0; y < R; y++) for (var x = 0; x < C; x++) { var d = Math.hypot((x - 1.5) / 2, (y - (R - 1) / 2) / 3.4); a.push(P(x / C, y / R, 1 / C + .002, 1 / R + .0015, "rotateY(" + (x < 2 ? -1 : 1) * 95 + "deg) scale(.7)", { at: d * 620, ms: 950, fade: .35, cut: "box" })); } return a;
    }
  };

  // ================= the cover =================
  var cover = $("#cover"), vidHero = $(".kf-pic video");
  function heroPlay() { if (!vidHero || save) return; vidHero.muted = true; var p = vidHero.play(); if (p && p.catch) p.catch(function () {}); }
  if (cover && cover.classList.contains("cover-kfoil")) (function () {
    var art = $(".kf-front-art", cover), whole = $(".kf-whole", cover), words = $(".kf-words", cover), box = $(".kf-fit", cover), show = $(".kf-show", cover), vid = $(".kf-vid", cover), still = $(".kf-still", cover);
    var tall = cover.classList.contains("kf-tall"), open = false, over = false, timers = [], raf = 0, ready = false;
    // long names, two languages, small phones: the words get smaller until they stand between the pillars
    function room() {
      if (open) return; var W = words.clientWidth, H = words.clientHeight, k = 1; if (!H) return;
      for (; k > .42; k -= .035) { // drawn smaller, laid out as much wider, so a line that fits stays one line
        box.style.width = (100 / k).toFixed(2) + "%"; box.style.transform = k < 1 ? "scale(" + k.toFixed(3) + ")" : ""; if (tall) { box.style.minHeight = (100 / k).toFixed(2) + "%"; box.style.setProperty("--k", k.toFixed(3)); }
        if (box.offsetHeight * k <= H && wide() <= W + 2) break;
      }
    }
    function wide() { var m = 0; [].forEach.call(box.querySelectorAll(".c-names>span,.c-date"), function (e) { var g = document.createRange(); g.selectNodeContents(e); m = Math.max(m, g.getBoundingClientRect().width); }); return m; }
    room(); addEventListener("resize", room); if (document.fonts) { if (document.fonts.ready) document.fonts.ready.then(room); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", room); } addEventListener("load", room);
    // the photo is decoded before the tap, the video starts loading once the page itself is there
    if (still && still.decode) still.decode().catch(function () {});
    if (vid) {
      if (save) { vid.remove(); vid = null; }
      else {
        vid.muted = true; vid.defaultMuted = true;
        var load = function () { if (vid && vid.preload !== "auto") { vid.preload = "auto"; vid.load(); } };
        if (document.readyState === "complete") setTimeout(load, 300); else addEventListener("load", function () { setTimeout(load, 300); });
        vid.addEventListener("error", function () { vid = null; });
      }
    }
    function piece(o) { // a window on the front: the same silk and gate, moved so that its part shows
      var e = document.createElement("div"), n = document.createElement("div"); e.className = "kf-pn" + (o.edge ? " edge" : ""); n.className = "kf-in"; n.innerHTML = whole.innerHTML;
      if (o.only) [].slice.call(n.children).forEach(function (c) { if (!c.matches(o.only)) c.remove(); });
      var W = art.clientWidth, H = art.clientHeight, l = Math.round(o.l * W), t = Math.round(o.t * H), r = Math.min(W, Math.ceil((o.l + o.w) * W)), b = Math.min(H, Math.ceil((o.t + o.h) * H));
      Object.assign(e.style, { left: l + "px", top: t + "px", right: "auto", bottom: "auto", width: r - l + "px", height: b - t + "px", transformOrigin: o.org }); if (o.clip) { e.style.clipPath = o.clip; e.style.webkitClipPath = o.clip; }
      Object.assign(n.style, { left: -l + "px", top: -t + "px", width: W + "px", height: H + "px" }); e.appendChild(n); e._in = n; hem(o, e, n, W, H); return e;
    }
    function hem(o, e, n, W, H) { // a gold line is drawn along the cut before the piece moves; it stays as the piece's gold edge
      if (!o.cut) return; o.hems = [];
      if (o.cut === "box") { var x = el("kf-box", e); o.hems.push([x, "opacity"]); return; }
      var L = o.cut.map ? o.cut : o.cut.split("").map(function (s) { var r = o.l + o.w, b = o.t + o.h; return s === "l" ? [o.l, o.t, o.l, b] : s === "r" ? [r, o.t, r, b] : s === "t" ? [o.l, o.t, r, o.t] : [o.l, b, r, b]; });
      L.forEach(function (c) { var h = el("kf-hem", n), dx = (c[2] - c[0]) * W, dy = (c[3] - c[1]) * H, len = Math.hypot(dx, dy), t = "translate(" + c[0] * W + "px," + c[1] * H + "px) rotate(" + Math.atan2(dy, dx) + "rad)"; h.style.width = len + "px"; h.style.transform = t; o.hems.push([h, t]); });
    }
    var PRE = 620; // the gold lines come first
    function part() {
      var kind = art && OPEN[cover.getAttribute("data-open")] ? cover.getAttribute("data-open") : "doors", list = OPEN[kind](), H = art.clientHeight, pre = kind === "walk" || kind === "scroll" ? 0 : PRE, last = 0, f = document.createDocumentFragment();
      list.forEach(function (o) { o.at += pre; o.e = piece(o); f.appendChild(o.e); }); art.appendChild(f);
      var glow = el("kf-dawn", show), seal = kind === "vault" && $(".kf-mono img", cover), lock; if (seal) { lock = seal.cloneNode(); lock.className = "kf-lock"; art.appendChild(lock); }
      requestAnimationFrame(function () { requestAnimationFrame(function () { // the pieces are drawn: the still front goes, they move
        whole.style.display = "none";
        glow.animate([{ opacity: 1 }, { opacity: 1, offset: lock ? .5 : .35 }, { opacity: 0 }], { duration: pre + (lock ? 2800 : 2300), easing: "ease-in-out", fill: "both" });
        if (lock) lock.animate([{ transform: "translate(-50%,-50%) scale(.72) rotate(0)", opacity: 0 }, { opacity: 1, offset: .2 }, { transform: "translate(-50%,-50%) scale(1) rotate(180deg)", opacity: 1, offset: .74, easing: "ease-in" }, { transform: "translate(-50%,-50%) scale(1.9) rotate(200deg)", opacity: 0 }], { duration: pre + 700, easing: "cubic-bezier(.6,0,.3,1)", fill: "both" });
        list.forEach(function (o) {
          (o.hems || []).forEach(function (h) { h[0].animate(h[1] === "opacity" ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: h[1] + " scaleX(0)" }, { transform: h[1] + " scaleX(1)" }], { duration: pre, easing: "cubic-bezier(.5,0,.2,1)", fill: "both" }); });
          var opt = { duration: o.ms, delay: o.at, easing: o.ease, fill: "both" }; last = Math.max(last, o.ms + o.at);
          if (o.to === "scroll") { // the silk rolls up: its window goes up, the silk in it stays where it is, the roll turns at its lower edge
            var rod = el("kf-rod", art); rod.style.top = H + "px";
            o.e.animate([{ transform: "translate3d(0,0,0)" }, { transform: "translate3d(0," + -(H + 60) + "px,0)" }], opt); o.e._in.animate([{ transform: "translate3d(0,0,0)" }, { transform: "translate3d(0," + (H + 60) + "px,0)" }], opt);
            rod.animate([{ transform: "translate3d(0,0,0) scaleY(.8)" }, { transform: "translate3d(0," + -(H + 60) + "px,0) scaleY(1.7)" }], opt); return;
          }
          var K = [{ transform: "none", opacity: 1 }]; if (o.fade) K.push({ opacity: 1, offset: o.fade }); K.push({ transform: o.to, opacity: o.fade ? 0 : 1 });
          o.e.animate(K, opt);
        });
        timers.push(setTimeout(function () { art.remove(); }, last + 60));
      }); });
      return list.reduce(function (m, o) { return Math.max(m, o.ms + o.at); }, 0);
    }
    function burst(kind) { // gold leaf from the middle as the front opens
      var F = Fall($(".kf-fx", cover), kind), l0 = 0, t0 = 0, i; for (i = 0; i < (android ? 22 : 34); i++) { var a = Math.random() * 6.283, v = 60 + Math.random() * 190; F.add(innerWidth * (.5 + (Math.random() - .5) * .2), innerHeight * (.5 + (Math.random() - .5) * .5), Math.cos(a) * v, Math.sin(a) * v - 60, 6 + Math.random() * 11); }
      (function frame(now) { if (over) return; raf = requestAnimationFrame(frame); t0 = t0 || now; var dt = Math.min(.05, (now - (l0 || now)) / 1000); l0 = now; if ((now - t0) / 1000 < 6 && F.list.length < 16 && Math.random() < .06) F.add(); F.step(dt, 0, 62); })(performance.now());
    }
    cover.addEventListener("coveropen", function (e) {
      e.preventDefault(); if (open) return; open = true;
      var done = e.detail, C = cover.classList, t0 = performance.now(), leaving = false;
      function at(f, ms) { var t = setTimeout(f, ms); timers.push(t); return t; }
      function leave(fast) { // the letter, already there under the cover, shows through
        if (leaving) return; leaving = true; over = true; timers.forEach(clearTimeout); cancelAnimationFrame(raf);
        var x = $(".kf-front-art", cover); if (x) x.remove(); body.classList.add("kf-land"); body.classList.remove("kf-live"); done(); C.add("kf-leave"); heroPlay();
        setTimeout(function () { if (vid) vid.pause(); cover.remove(); body.classList.remove("kf-land"); start(); }, fast ? 700 : 1200);
      }
      $(".kf-skip", cover).addEventListener("click", function (ev) { ev.stopPropagation(); leave(true); });
      show.style.opacity = 1; var hasPic = !!(still || vid); C.add("opening");
      if (low) { var fr = $(".kf-frame"); if (fr) fr.classList.remove("kf-shine"); }
      if (reduce || rec) { art.style.transition = "opacity .5s"; art.style.opacity = 0; body.classList.add("kf-live"); C.add("kf-named"); at(function () { leave(); }, rec ? 2600 : 1200); return; }
      if (vid) { vid.muted = true; var pr = vid.play(); if (pr && pr.then) pr.then(function () { if (!C.contains("kf-play")) { vid.pause(); try { vid.currentTime = 0; } catch (x) {} } ready = true; }).catch(function () {}); } // the tap allows it to play later (iPhone Low Power Mode)
      var long = 0; at(function () { long = part(); var late = cover.getAttribute("data-open") === "portal" ? .82 : .55; at(function () { body.classList.add("kf-live"); C.add("kf-shown"); }, long * late); at(function () { C.add("kf-named"); }, long * (late + .12)); if (!low) at(function () { burst(cover.getAttribute("data-fall")); }, PRE * .8); if (!hasPic) at(function () { leave(); }, long + 500); }, 260);
      if (!hasPic) return;
      if (still && still.animate) still.animate([{ transform: "scale(1.02)" }, { transform: "scale(1.13)" }], { duration: 12000, easing: "linear", fill: "both" });
      // the video over the photo: only when it has enough to play, never before PHOTO ms after the front is open
      var due = 260 + PRE + 1300 + PHOTO + (cover.getAttribute("data-open") === "portal" ? 1500 : 0);
      if (!vid) { at(function () { leave(); }, due + 1200); return; }
      at(function look() {
        if (leaving) return; if (!vid) return leave();
        if (vid.readyState >= 3) return film(); if (performance.now() - t0 > due + WAIT) return leave(); at(look, 150);
      }, due);
      function film() {
        try { if (vid.currentTime > .2) vid.currentTime = 0; } catch (x) {} var seen = false;
        function on() { if (seen) return; seen = true; C.add("kf-play"); var ms = Math.min(FILM, (vid.duration > 2 ? vid.duration * 1000 : FILM) - 700); at(function () { leave(); }, ms); }
        var p = vid.play(); if (p && p.catch) p.catch(function () { leave(); });
        if (vid.requestVideoFrameCallback) vid.requestVideoFrameCallback(on); else vid.addEventListener("playing", on, { once: true }); at(function () { if (!seen) leave(); }, 3000);
      }
    });
  })(); else heroPlay();

  // ================= the letter =================
  var running = false;
  function start() {
    if (running || low || reduce || rec || embed) return; running = true;
    var cv = document.createElement("canvas"); cv.className = "kf-fall"; cv.setAttribute("aria-hidden", "true"); body.appendChild(cv);
    var kind = (body.getAttribute("data-fall") || (cover && cover.getAttribute("data-fall")) || "gold"), F = Fall(cv, kind), y0 = scrollY, vel = 0, last = 0, acc = .8, tick = 0, w0 = innerWidth;
    addEventListener("resize", function () { if (innerWidth !== w0) { w0 = innerWidth; F.fit(); } });
    function ask() { if (!tick) tick = requestAnimationFrame(frame); }
    function frame(now) { // about 30 pictures a second; a few pieces, more while the guest scrolls
      tick = 0; if (document.hidden) { last = 0; return; } if (last && now - last < 30) return ask();
      var dt = Math.min(.06, (now - (last || now)) / 1000), dy = scrollY - y0; last = now; y0 = scrollY; vel = vel * .9 + Math.abs(dy) * .1;
      acc += dt * (.55 + Math.min(2.4, vel / 16)); if (acc > 1) { acc = 0; if (F.list.length < 16) F.add(); }
      F.step(dt, dy > 0 ? -14 : 8, 30 + Math.min(70, vel * 2.4)); ask();
    }
    document.addEventListener("visibilitychange", function () { if (!document.hidden) ask(); }); ask();
  }
  if (!cover) start();
})();
