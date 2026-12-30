// ROSE KBACH STAGE (layout "wave"; views/invite/wave-cover.ejs, wave-hero.ejs, public/css/tpl-wave.css).
// Cover, through invite.js's "coveropen" event (the cover has data-own):
//   1 portraits   the groom's oval lights, then the bride's (a warm glow, the photo turns from dim to full colour)
//   2 gold        a shine runs over the gilded carving of the gate only (a mask cut from the picture's gold)
//   3 doorway     the couple's photo in the doorway gives way to the glowing aisle; its light spills on the carpet
//   4 inside      the view walks through the gate into the aisle, rose petals blow out of the doorway past the guest; then the letter.
// Letter: a small spray of roses opens on top of every panel as it comes into view; a few petals drift down, more and faster when the
//   guest scrolls. The petals are one small canvas, about 30 frames a second, resting when no petal is out; none with reduced motion,
//   Save-Data or on a weak Android phone.
(function () {
  "use strict";
  var body = document.body; if (!body.classList.contains("layout-wave")) return;
  var Q = new URLSearchParams(location.search), nav = navigator, android = /Android/i.test(nav.userAgent);
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, rec = Q.has("rec"), embed = body.classList.contains("embed");
  var low = !!(nav.connection && nav.connection.saveData) || (android && ((nav.deviceMemory && nav.deviceMemory <= 3) || nav.hardwareConcurrency <= 4));
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var petalUrl = (getComputedStyle(body).getPropertyValue("--wv-petals").replace(/\\/g, "").match(/url\(["']?([^"')]+)/) || [])[1];

  // the guest's name on a plaque: smaller (down to 0.8rem) until it takes at most two lines
  function fitGuest(el) {
    var s = el && $("strong", el); if (!s) return; s.style.removeProperty("--gf");
    var lh = function () { return parseFloat(getComputedStyle(s).lineHeight) || 24; };
    for (var f = 1.06; f > .8 && s.offsetHeight > lh() * 2.3; f -= .06) s.style.setProperty("--gf", f.toFixed(2) + "rem");
  }
  [].forEach.call(document.querySelectorAll(".wv-plaque"), fitGuest);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { [].forEach.call(document.querySelectorAll(".wv-plaque"), fitGuest); });

  // a few petals on a canvas: position (px), speed, turn, size and which of the four petals in the strip
  function Petals(cv) {
    var g = cv.getContext("2d"), img = new Image(), ready = false, list = [], dpr = Math.min(devicePixelRatio || 1, android ? 1.5 : 2), W = 0, H = 0;
    if (petalUrl) { img.onload = function () { ready = true; }; img.src = petalUrl; }
    function fit() { W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); }
    fit();
    return {
      fit: fit, list: list,
      add: function (x, y, vx, vy, size) { list.push({ x: x, y: y, vx: vx, vy: vy, r: Math.random() * 6.3, vr: (Math.random() - .5) * 4, s: size || 14 + Math.random() * 12, f: Math.floor(Math.random() * 4), w: Math.random() * 6.3 }); },
      step: function (dt, wind, fall) {
        g.clearRect(0, 0, W, H); if (!ready) return list.length;
        for (var i = list.length - 1; i >= 0; i--) {
          var p = list[i]; p.w += dt * 2.2;
          p.vy += fall * dt; p.vy = Math.min(p.vy, fall * 1.4); p.vx += wind * dt - p.vx * .9 * dt;
          p.x += (p.vx + Math.sin(p.w) * 22) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
          if (p.y > H + 40 || p.x < -60 || p.x > W + 60) { list.splice(i, 1); continue; }
          var sq = .55 + .45 * Math.abs(Math.cos(p.w * .8)); // the petal turns over as it falls
          g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, sq); g.drawImage(img, p.f * 96, 0, 96, 96, -p.s / 2, -p.s / 2, p.s, p.s); g.restore();
        }
        return list.length;
      }
    };
  }

  // ================= the cover =================
  var cover = $("#cover");
  if (cover && cover.classList.contains("cover-wave")) (function () {
    var scene = $(".wv-scene", cover), front = $(".wv-front", cover), fit = $(".wv-fit", cover), vid = $("video", cover);
    var open = false, over = false, timers = [], raf = 0;
    // the words sit in the sky above the gate: long names get smaller instead of running into the carving
    function room() {
      if (open || over) return;
      // how far the sides slide in: as far as the screen is narrower than the whole stage (up to 6.5% a side), so the trimmed stage
      // still fills the width without growing taller than the screen (tall phones: a bigger gate; short phones and tablets: as before)
      var W = cover.clientWidth, H = cover.clientHeight; scene.style.setProperty("--s", Math.max(0, Math.min(.065, (1 - W / (.5625 * H)) / 2)).toFixed(4));
      var s = scene.getBoundingClientRect(), c = cover.getBoundingClientRect();
      front.style.bottom = Math.max(0, c.bottom - (s.top + s.height * .262)) + "px";
      fit.style.transform = ""; var k = Math.min(1, front.clientHeight / Math.max(1, fit.offsetHeight)); fit.style.transform = k < .995 ? "scale(" + k.toFixed(3) + ")" : "";
    }
    room(); addEventListener("resize", room); if (window.ResizeObserver) { var ro = new ResizeObserver(room); ro.observe(fit); ro.observe(cover); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(room);
    if (vid) vid.load();

    cover.addEventListener("coveropen", function (e) {
      e.preventDefault(); if (open) return; open = true;
      var done = e.detail, C = cover.classList;
      function at(f, ms) { timers.push(setTimeout(f, ms)); }
      function finish(fast) {
        if (over) return; over = true; timers.forEach(clearTimeout); cancelAnimationFrame(raf); done();
        C.add("wv-gone"); setTimeout(function () { if (vid) vid.pause(); cover.remove(); }, fast ? 450 : 750);
      }
      $(".wv-skip", cover).addEventListener("click", function () { finish(true); }); C.add("opening");
      if (reduce || rec) { C.add("wv-o1", "wv-o2", "wv-door-on"); at(function () { finish(); }, reduce ? 700 : 2400); return; }
      // how much the stage must grow for the doorway to fill the screen
      var d = $(".wv-door", cover).getBoundingClientRect(), zk = Math.max(innerWidth / Math.max(1, d.width), innerHeight / Math.max(1, d.height)) * 1.12;
      cover.style.setProperty("--zk", zk.toFixed(2));
      C.add("wv-o1");                                          // the groom's oval
      at(function () { C.add("wv-o2"); }, 650);                // the bride's
      at(function () { C.add("wv-gild"); }, 1150);             // the shine over the gold
      at(function () { C.add("wv-door-on"); }, 1700);          // the doorway opens onto the aisle
      at(function () { if (!low) petals(); }, 1900);            // petals blow out of it
      at(function () { C.add("wv-push"); }, 2500);             // and through the gate
      at(function () { finish(); }, 5100);
      function petals() {
        var P = Petals($(".wv-pet", cover)), door = $(".wv-door", cover), t0 = 0, last = 0, spawned = 0;
        (function frame(now) {
          if (over) return; raf = requestAnimationFrame(frame); t0 = t0 || now; var t = (now - t0) / 1000, dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
          // from the doorway outwards to both sides, faster as the guest comes closer; some fall from the roses above the gate
          if (t < 2.7) {
            var r = door.getBoundingClientRect(), cx = Math.min(innerWidth, Math.max(0, r.left + r.width / 2)), cy = r.top + r.height * .45, want = Math.floor(t * 26 + t * t * 6);
            for (; spawned < want; spawned++) {
              var a = Math.random() * 6.283, v = 90 + t * 120 + Math.random() * 130;
              if (spawned % 3) P.add(cx + (Math.random() - .5) * Math.min(r.width, innerWidth) * .6, cy + (Math.random() - .5) * 80, Math.cos(a) * v * 1.3, Math.sin(a) * v - 90, 11 + t * 5 + Math.random() * 13);
              else P.add(Math.random() * innerWidth, -30, 0, 60 + Math.random() * 80, 14 + Math.random() * 12);
            }
          }
          P.step(dt, 0, 150);
        })(performance.now());
      }
    });
  })();

  // ================= the letter =================
  var card = $("main.inv-card"); if (!card) return;
  var gate = $(".wv-gate", card); if (gate && !reduce && !embed) setTimeout(function () { gate.classList.add("on"); }, 3600);
  if (embed) return;
  var secs = [].slice.call(card.querySelectorAll(":scope > section")), joins = [];
  secs.forEach(function (s, i) {
    if (!i) return; var j = document.createElement("div"); j.className = "wv-join"; j.setAttribute("aria-hidden", "true");
    j.innerHTML = "<i></i><i></i><i></i><i></i><i></i>"; s.before(j); joins.push(j);
  });
  if (reduce || rec || !("IntersectionObserver" in window)) { joins.forEach(function (j) { j.classList.add("in"); }); return; }
  var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }); }, { rootMargin: "0px 0px -12% 0px" });
  joins.forEach(function (j) { io.observe(j); });
  if (low) return;
  // drifting petals: one now and then, more and faster while the guest scrolls
  var cv = document.createElement("canvas"); cv.className = "wv-fall"; cv.setAttribute("aria-hidden", "true"); body.appendChild(cv);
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
