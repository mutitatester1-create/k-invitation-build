// CINE 3D templates: the page comes alive (owner's request 2026-12-20: "too static, add animation, more decoration,
// butterflies or romdoul flowers dropping"). public/css/cine-live.css draws the rest (moving backdrop light, swaying
// sprigs, shimmer on the gold, cards that rise in as you scroll). This script adds:
//  - flowers / petals / leaves of the set drifting down, turning as they fall: in front of the cover; behind the glass
//    cards of the letter (a few stay in front), so the text stays easy to read
//  - a few butterflies of the set wandering over the screen, now and then resting with slow wings; a tap calls the
//    nearest one over
// Pictures: public/img/cine/live/ (tool/cine/live-sprites.py) and the sprites other sets already have.
// Off with reduced motion and with the phone's data saver; fewer pieces on Android (body.cine-lite) and in the editor.
(function () {
  var body = document.body, me = document.currentScript;
  if (!body.classList.contains("layout-cine") || !me) return;
  var set = me.getAttribute("data-set") || "", I = "/img/", L = I + "cine/live/";
  body.classList.add("cl-live", "cl-" + set);
  var stage = document.getElementById("cineStage"), vig = stage && stage.querySelector(".cs-vig");
  // the backdrop's light: beams that sway and motes drifting up (cine-live.css), under the vignette
  if (stage) ["cl-beams", "cl-motes"].forEach(function (c) { var e = document.createElement("i"); e.className = c; stage.insertBefore(e, vig); });
  /* a set with its own plain letter paper (page.ejs sets --cl-stage): a drifting gold pattern and four swaying corner sprays pinned to the screen */
  if (stage && getComputedStyle(body).getPropertyValue("--cl-stage").trim()) {
    body.classList.add("cl-paper");
    var pat = document.createElement("i"); pat.className = "cl-pattern"; stage.insertBefore(pat, stage.querySelector(".cs-glow"));
    var sc = document.createElement("i"); sc.className = "cl-scorners";
    ["tl", "tr", "bl", "br"].forEach(function (c) { var e = document.createElement("i"); e.className = "cl-scorner " + c; sc.appendChild(e); });
    stage.insertBefore(sc, vig);
  }
  // the hanging sprigs (sets that have them): on the cover's card and on the letter's cards
  var SPRIGS = { rumduol: [L + "romdoul-sprig-2.webp", L + "romdoul-sprig-1.webp"] }, sp = SPRIGS[set];
  if (sp) {
    var sprig = function (parent, cls, src) { var e = document.createElement("i"); e.className = "cl-sprig " + cls; e.setAttribute("aria-hidden", "true"); e.style.backgroundImage = "url(" + src + ")"; parent.appendChild(e); };
    var cv = document.getElementById("cover");
    if (cv && body.classList.contains("cine-card") && !body.classList.contains("cine-pg") && !cv.querySelector(".cl-corners")) { /* the swaying corner sprays (page.ejs) take their place */ sprig(cv, "r", sp[0]); sprig(cv, "b", sp[1]); }
    [].forEach.call(document.querySelectorAll(".inv-card>section"), function (sec, n) {
      if (sec.classList.contains("hero")) { sprig(sec, "r", sp[0]); sprig(sec, "l b", sp[0]); }
      else if (n % 2) sprig(sec, n % 4 === 1 ? "r sm" : "l b sm", sp[n % 4 === 1 ? 0 : 0]);
    });
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator.connection && navigator.connection.saveData)) return;
  // fall: [picture, cells in it, weight, heavy] (a strip of same-size cells; heavy = whole flowers: they fall base down and rock, not spin); fly: one butterfly drawn from above, head up
  var SETS = {
    rumduol: { fall: [[L + "romdoul-fall.webp", 9, 6, 1], [L + "romdoul-leaf.webp", 3, 2], [I + "romdoulhotel/petal.webp", 1, 2]], fly: I + "romdoulhotel/fly.webp" },
    daisy: { fall: [[I + "garden/petal.webp", 1]], fly: I + "garden/fly.webp" },
    peony: { fall: [[I + "anim/lotus/petal.webp", 1]], fly: I + "anim/sakura/fly.webp" },
    lavender: { fall: [[I + "anim/sakura/petal.webp", 1]], fly: I + "anim/sakura/fly.webp" },
    greenery: { fall: [[I + "anim/emerald/petal.webp", 1]], fly: I + "garden/fly.webp" },
    peach: { fall: [[I + "anim/palace/petal.webp", 1]], fly: I + "lakeside/fly.webp" },
    blossom: { fall: [[I + "anim/sakura/petal.webp", 1]], fly: I + "anim/sakura/fly.webp" },
    seaside: { fall: [[I + "lakeside/petal.webp", 1]], fly: I + "lakeside/fly.webp" },
    angkor: { fall: [[I + "anim/navy/petal.webp", 1]], fly: I + "goldpalace/fly.webp" },
    palace: { fall: [[I + "redstage/petal.webp", 1]], fly: I + "anim/palace/fly.webp" },
    lotus: { fall: [[I + "anim/lotus/petal.webp", 1]], fly: I + "bluepalace/fly.webp" },
    starry: { fall: [[I + "anim/navy/petal.webp", 1]], fly: I + "anim/navy/fly.webp", few: 1 },
    lantern: { fall: [], fly: I + "anim/navy/fly.webp" },
    jungle: { fall: [[I + "anim/emerald/petal.webp", 1]], fly: I + "anim/emerald/fly.webp" },
    ballroom: { fall: [[I + "redstage/petal.webp", 1]], fly: I + "redstage/fly.webp" },
  };
  var S = SETS[set];
  if (!S) return;

  var lite = body.classList.contains("cine-lite") || /Android/i.test(navigator.userAgent), embed = body.classList.contains("embed");
  var cover = document.getElementById("cover"), intro = document.getElementById("cineIntro");
  var big = Math.min(innerWidth, innerHeight) >= 600, k = (lite ? .6 : 1) * (embed ? .7 : 1) * (S.few ? .5 : 1);
  var nFall = S.fall.length ? Math.round((big ? 20 : 14) * k) : 0, nFly = Math.max(1, Math.round((big ? 3 : 2) * (lite ? .5 : 1)));
  var front = layer("clFront"), back = layer("clBack");
  // behind the letter's cards: right after the painted backdrop (the cards sit above it, z-index 1)
  if (stage && stage.parentNode === body) body.insertBefore(back, stage.nextSibling); else body.insertBefore(back, body.firstChild);
  body.appendChild(front);
  function layer(id) { var d = document.createElement("div"); d.id = id; d.className = "cl-layer"; d.setAttribute("aria-hidden", "true"); return d; }

  var R = Math.random, rnd = function (a, b) { return a + R() * (b - a); }, W = innerWidth, H = innerHeight, zoom = big ? 1.4 : 1;
  addEventListener("resize", function () { W = innerWidth; H = innerHeight; }, { passive: true });

  // ---- falling flowers ----
  var pool = []; S.fall.forEach(function (f) { for (var j = 0; j < (f[2] || 1); j++) pool.push(f); });
  var falls = [];
  for (var i = 0; i < nFall; i++) {
    var f = pool[i % pool.length], el = document.createElement("i"), z = R(); // z: 0 far .. 1 near
    var s = (14 + z * 20) * zoom * (f[1] > 1 ? 1 : .85), cell = Math.floor(R() * f[1]);
    el.className = "cl-pt";
    el.style.cssText = "width:" + s.toFixed(0) + "px;height:" + s.toFixed(0) + "px;background-image:url(" + f[0] + ");background-size:" + (f[1] * 100) + "% 100%;background-position:" + (f[1] > 1 ? (cell / (f[1] - 1) * 100).toFixed(2) : 0) + "% 0;opacity:" + (.55 + z * .45).toFixed(2);
    falls.push({ el: el, z: z, s: s, x: rnd(0, W), y: rnd(-H * .3, H * .95), sp: (18 + z * 26) * zoom, sw: rnd(12, 34), fr: rnd(.25, .6), ph: rnd(0, 6.3), r: rnd(0, 360), vr: rnd(-50, 50), tf: rnd(.6, 1.6), front: i % 4 === 0, heavy: !!f[3], tilt: rnd(-12, 12), rock: rnd(14, 26), turn: rnd(30, 55) });
  }

  // ---- butterflies (two wing halves flap, as in the ANIM templates) ----
  var flies = [];
  for (i = 0; i < nFly; i++) {
    var b = document.createElement("i"), bs = rnd(30, 40) * zoom;
    b.className = "cl-fly"; b.innerHTML = "<b class=l></b><b class=r></b>";
    b.style.cssText = "--fly:url(" + new URL(S.fly, location.href).href + ");--s:" + bs.toFixed(0) + "px;--f:" + rnd(.18, .28).toFixed(2) + "s";
    var side = i % 2;
    flies.push({ el: b, s: bs, x: side ? W + 40 : -40, y: rnd(.15, .7) * H, vx: 0, vy: 0, a: 0, tx: rnd(.15, .85) * W, ty: rnd(.1, .8) * H, rest: 0, wait: i * 1.6 + .8, sp: rnd(45, 75) * zoom, wob: rnd(0, 6) });
  }
  function newTarget(f) { f.tx = rnd(.06, .94) * W; f.ty = rnd(.08, .88) * H; }
  // a tap calls the nearest butterfly to it (not on buttons and fields)
  addEventListener("pointerdown", function (e) {
    if (e.target.closest && e.target.closest("a,button,input,textarea,select,label,.pe-ic,[contenteditable]")) return;
    var best = null, bd = 1e9;
    flies.forEach(function (f) { var d = Math.hypot(f.x - e.clientX, f.y - e.clientY); if (d < bd) { bd = d; best = f; } });
    if (best) { best.tx = e.clientX; best.ty = e.clientY - best.s * .3; best.rest = 0; best.wait = 0; best.el.classList.remove("rest"); best.called = 1; }
  }, { passive: true });

  // ---- where everything goes: cover = all in front; letter = flowers behind the cards (a quarter stay in front);
  //      the opening film = nothing (it fills the screen) ----
  var mode = "";
  function place() {
    var film = intro && !intro.hidden && intro.isConnected, letter = body.classList.contains("cine-letter");
    var m = film ? "film" : letter ? "letter" : "cover";
    if (m === mode) return; mode = m;
    body.classList.toggle("cl-film", m === "film");
    falls.forEach(function (p) { (m === "letter" && !p.front ? back : front).appendChild(p.el); });
    flies.forEach(function (f) { front.appendChild(f.el); });
  }

  var last = performance.now(), run = true;
  document.addEventListener("visibilitychange", function () { if (!document.hidden && !run) { run = true; last = performance.now(); requestAnimationFrame(step); } });
  function step(now) {
    if (document.hidden) { run = false; return; }
    var dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
    place();
    if (mode !== "film") {
      for (var j = 0; j < falls.length; j++) {
        var p = falls[j];
        p.y += p.sp * dt; p.r += p.vr * dt;
        if (p.y > H + 40) { p.y = -40 - R() * 60; p.x = rnd(0, W); }
        var sw = Math.sin(t * p.fr + p.ph), x = p.x + sw * p.sw, flip = Math.cos(t * p.tf + p.ph);
        if (p.heavy) {
          // a whole romdoul flower is heavy: it falls base down and rocks like a pendulum with its sideways drift (leaning
          // the way it is swinging), turning a little round its own stem; it never spins upside down
          var lean = p.tilt + Math.cos(t * p.fr + p.ph) * p.rock;
          p.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + p.y.toFixed(1) + "px,0) rotate(" + lean.toFixed(1) + "deg) rotateY(" + (Math.sin(t * p.tf * .6 + p.ph) * p.turn).toFixed(1) + "deg)";
        } else {
          // petals and leaves turn over as they fall: squeezed on one axis by the cosine, so it reads as a 3D tumble without 3D layers
          p.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + p.y.toFixed(1) + "px,0) rotate(" + p.r.toFixed(1) + "deg) scale(" + (.35 + .65 * Math.abs(flip)).toFixed(3) + ",1)";
        }
      }
      for (j = 0; j < flies.length; j++) {
        var f = flies[j];
        if (f.wait > 0) { f.wait -= dt; f.el.style.transform = "translate3d(-200px,-200px,0)"; continue; }
        if (f.rest > 0) {
          f.rest -= dt; if (f.rest <= 0) { f.el.classList.remove("rest"); newTarget(f); }
        } else {
          var dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy);
          if (d < 24) {
            if (f.called || R() < .3) { f.rest = rnd(1.8, 4.5); f.called = 0; f.el.classList.add("rest"); f.vx = f.vy = 0; } else newTarget(f);
          }
          f.wob += dt * 5;
          var ux = dx / (d || 1), uy = dy / (d || 1), w = Math.sin(f.wob) * .8, sp = f.called ? f.sp * 1.8 : f.sp;
          f.vx += ((ux - uy * w) * sp - f.vx) * Math.min(1, dt * 1.8);
          f.vy += ((uy + ux * w) * sp - f.vy) * Math.min(1, dt * 1.8) + Math.sin(f.wob * 1.7) * 8 * dt;
          f.x += f.vx * dt; f.y += f.vy * dt;
          // head turns toward where it flies (the picture faces up), eased
          var want = Math.atan2(f.vy, f.vx) * 57.3 + 90, da = ((want - f.a + 540) % 360) - 180;
          f.a += da * Math.min(1, dt * 3);
        }
        f.el.style.transform = "translate3d(" + (f.x - f.s / 2).toFixed(1) + "px," + (f.y - f.s / 2).toFixed(1) + "px,0) rotate(" + f.a.toFixed(1) + "deg)";
      }
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
})();
