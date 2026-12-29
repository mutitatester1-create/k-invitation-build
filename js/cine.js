// CINE 3D templates only (views/invite/cine.ejs, public/css/tpl-cine.css):
//  - backdrop layers drift with the phone's tilt (or the mouse) through --tx / --ty; gold dust floats on a canvas
//  - after "Open": the couple's photo flies in big in the ornate frame (about 5 s), a film strip of the photos runs
//    up the screen, the photos one by one full screen (about 1.7 s each), the couple with "Save the Date", then a
//    golden iris opens from the middle onto the letter
//  - a tap moves to the next part (the next photo during the slides), "Skip" ends it; reduced motion skips the film
//  - the progress bar has one segment per part and one per photo / video clip; a clip plays to its end (12 s at most)
(function () {
  var body = document.body;
  if (!body.classList.contains("layout-cine")) return;
  var intro = document.getElementById("cineIntro"), btn = document.getElementById("openBtn"), cover = document.getElementById("cover");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Android: the same show with lighter effects (tpl-cine.css, .cine-lite): no live blur, masks or repainted sheens, which
  // made cheaper phones drop to a few frames a second
  var lite = /Android/i.test(navigator.userAgent); if (lite) body.classList.add("cine-lite");
  // only these read --tx / --ty; set on <html> they made the browser restyle the whole page every frame
  var tilted = [].slice.call(document.querySelectorAll(".cs-far,.cs-side,.cs-glow,.ci-rig")), sx0 = 9, sy0 = 9;

  // ---- tilt: device orientation where allowed, else the mouse; eased toward the target every frame ----
  var tx = 0, ty = 0, gx = 0, gy = 0;
  if (!reduce) {
    addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") { gx = e.clientX / innerWidth * 2 - 1; gy = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
    var onTilt = function (e) { if (e.gamma == null) return; gx = Math.max(-1, Math.min(1, e.gamma / 25)); gy = Math.max(-1, Math.min(1, (e.beta - 45) / 25)); };
    addEventListener("deviceorientation", onTilt, { passive: true });
    // iPhone asks once; the Open tap is the gesture it needs
    if (btn && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function")
      btn.addEventListener("click", function () { DeviceOrientationEvent.requestPermission().catch(function () {}); }, { once: true });
  }

  // ---- gold dust ----
  var cv = document.getElementById("cineDust"), cx = cv && cv.getContext("2d"), dots = [], W = 0, H = 0, dpr = lite ? 1 : Math.min(2, devicePixelRatio || 1);
  var tint = getComputedStyle(body).getPropertyValue("--accent").trim() || "#f0cd7c";
  function size() { if (!cv) return; W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; }
  function seed() {
    dots = [];
    var n = Math.round(Math.min(lite ? 24 : 70, innerWidth * innerHeight / 14000));
    for (var i = 0; i < n; i++) dots.push({ x: Math.random() * W, y: Math.random() * H, z: Math.random(), r: (Math.random() * 1.8 + .6) * dpr, s: Math.random() * .4 + .15, p: Math.random() * 6.28 });
  }
  size(); seed();
  // the address bar sliding away while scrolling also counts as a resize: only a new width starts the dust again
  addEventListener("resize", function () { if (lite && innerWidth * dpr === W) return; size(); seed(); });
  var t0 = performance.now(), visible = true, tick = 0;
  document.addEventListener("visibilitychange", function () { visible = !document.hidden; if (visible) requestAnimationFrame(frame); });
  function frame(now) {
    tick++;
    var letter = body.classList.contains("cine-letter");
    if (!(lite && letter)) { // the blurred backdrop of the letter stands still on Android
      tx += (gx - tx) * .06; ty += (gy - ty) * .06;
      if (Math.abs(tx - sx0) > .002 || Math.abs(ty - sy0) > .002) {
        sx0 = tx; sy0 = ty;
        for (var j = 0; j < tilted.length; j++) { tilted[j].style.setProperty("--tx", tx.toFixed(3)); tilted[j].style.setProperty("--ty", ty.toFixed(3)); }
      }
    }
    // nothing of the dust shows behind the full-screen painted cover; on Android it is drawn every other frame
    var hidden = cover && body.classList.contains("cine-card") && cover.isConnected && !cover.classList.contains("opening") && !letter && (!intro || intro.hidden);
    if (cx && !reduce && !hidden && !(lite && tick % 2)) {
      var t = (now - t0) / 1000;
      cx.clearRect(0, 0, W, H); cx.fillStyle = tint;
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        d.y -= d.s * dpr * (0.5 + d.z); if (d.y < -10) { d.y = H + 10; d.x = Math.random() * W; }
        var x = d.x + Math.sin(t * .6 + d.p) * 12 * dpr - tx * 30 * d.z * dpr, y = d.y - ty * 20 * d.z * dpr;
        cx.globalAlpha = (.35 + .45 * Math.sin(t * 1.5 + d.p) ** 2) * (.4 + d.z * .6);
        cx.beginPath(); cx.arc(x, y, d.r * (.6 + d.z), 0, 6.283); cx.fill();
      }
    }
    if (visible) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---- Android: the soft backdrop behind the letter's glass cards, blurred once here instead of live behind each card ----
  function softStage() {
    var far = document.querySelector(".cs-far"), u = far && /url\(["']?([^"')]+)/.exec(far.style.backgroundImage); if (!u) return;
    var im = new Image(); im.onload = function () {
      var w = Math.min(720, im.naturalWidth), h = Math.round(im.naturalHeight * w / im.naturalWidth), c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = w; c.height = h; c.className = "cs-soft"; c.setAttribute("aria-hidden", "true");
      if (!("filter" in g)) return; // a very old browser: the sharp backdrop stays
      g.filter = "blur(" + (4 * w / innerWidth).toFixed(1) + "px) saturate(108%)"; g.drawImage(im, 0, 0, w, h);
      far.parentNode.insertBefore(c, far.nextSibling); body.classList.add("cine-soft");
    }; im.src = u[1];
  }
  if (lite) softStage();

  // the next photo is unpacked before its turn, so the cut doesn't stop for it
  function ready(x) { var im = x && x.querySelector("img"); if (im && im.decode) im.decode().catch(function () {}); }

  // ---- the film ----
  if (!intro) return;
  var scenes = [].slice.call(intro.querySelectorAll(".ci-scene")), bars = [].slice.call(intro.querySelectorAll(".ci-dots i"));
  var step = -1, timer = 0, slideTimer = 0, done = false, slideNext = null;
  var MS = { hero: 5200, film: 3400, save: 3800 }, SLIDE_MS = 2000, LEAD_MS = 1600, VID_MAX = 12000;
  // segments of the progress bar that belong to scene i (data-s = its kind)
  function barsOf(i) { var k = scenes[i] && scenes[i].dataset.scene; return bars.filter(function (b) { return b.dataset.s === k; }); }
  function finish(list) { list.forEach(function (b) { b.classList.remove("on"); b.classList.add("done"); }); }

  // end of the film strip: the camera zooms into the frame nearest the middle until that photo fills the whole screen, and
  // only then the full-screen photos take over. The photo is drawn on its own layer over the strip: its frame opens from
  // the 4:3 crop to the shape of the screen while it grows, so it ends exactly as the first full-screen photo is drawn and
  // nothing jumps at the cut. The strip grows behind it at the same pace, which carries its neighbours off the screen.
  var zoomRun = 0, ZOOM_MS = 1500;
  function zoomIn(film, next) {
    var strip = film.querySelector(".ci-strip"), best = null, bd = 1e9, run = ++zoomRun;
    [].forEach.call(film.querySelectorAll(".ci-fr"), function (f) { var r = f.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - innerHeight / 2); if (d < bd) { bd = d; best = f; } });
    var img = best && best.querySelector("img");
    if (!strip || !img || !img.naturalWidth) return next();
    var slides = intro.querySelector(".ci-slides");
    if (slides) { // the zoomed photo leads the slides: its own slide moves to the front, else a short lead-in copy
      var src = img.getAttribute("src"), own = [].filter.call(slides.querySelectorAll(".ci-sl"), function (x) { var im = x.querySelector("img"); return !x.classList.contains("ci-vid") && (x.dataset.src === src || (!!im && im.getAttribute("src") === src)); })[0]; // the page may show a small copy (src/small.js)
      if (own) { own.classList.add("ci-lead"); slides.insertBefore(own, slides.firstChild); }
      else { var first = document.createElement("i"); first.className = "ci-sl ci-sl-z"; first.appendChild(img.cloneNode()); slides.insertBefore(first, slides.firstChild); }
    }
    film.classList.add("zooming");
    // tapped while the strip was still turning upright: let it finish first
    var early = Math.abs(strip.getBoundingClientRect().width - strip.offsetWidth) > 1;
    if (early) { strip.style.transition = "transform .3s ease-out"; strip.style.transform = "none"; }
    var box = document.createElement("i"), pic = img.cloneNode(); box.className = "ci-zoom"; pic.decoding = "sync"; pic.removeAttribute("style"); box.appendChild(pic);
    var began = false, begin = function () { if (began || done || run !== zoomRun) return; began = true; grow(); };
    timer = setTimeout(begin, early ? 320 : 250); // a photo slow to unpack doesn't hold the film up
    if (!early && pic.decode) pic.decode().then(begin, begin);

    function grow() {
      var fr = film.getBoundingClientRect(), r = best.getBoundingClientRect(), sr = strip.getBoundingClientRect();
      var W = fr.width, H = fr.height, iw = img.naturalWidth, ih = img.naturalHeight;
      var op = getComputedStyle(img).objectPosition.split(" "), px = /%/.test(op[0]) ? parseFloat(op[0]) / 100 : .5, py = /%/.test(op[1] || "") ? parseFloat(op[1]) / 100 : .5;
      var Z = Math.max(1.01, H / r.height), s0 = Math.max(r.width / iw, r.height / ih), s1 = Math.max(W / iw, H / ih); // photo scale in the strip / full screen
      var cx0 = r.left + r.width / 2 - fr.left, cy0 = r.top + r.height / 2 - fr.top; // the frame's middle, then the strip's, inside the film scene
      var mx = sr.left + sr.width / 2 - fr.left, my = sr.top + sr.height / 2 - fr.top;
      box.style.width = W + "px"; box.style.height = H + "px"; pic.style.width = iw * s1 + "px"; pic.style.height = ih * s1 + "px";
      strip.style.transition = "none";
      function draw(e) {
        var z = Math.pow(Z, e), q = (z - 1) / (Z - 1), sc = s0 + (s1 - s0) * q, h = r.height * z; // the same zoom speed all the way
        var w = e >= 1 ? W : Math.min(r.width * z, W, sc * iw), cx = cx0 + (W / 2 - cx0) * q, cy = cy0 + (H / 2 - cy0) * q;
        var bx = W / w, by = H / h, k = sc / s1; // the box is scaled to the frame's size, the photo back to its own shape
        box.style.transform = "translate(" + (cx - w / 2) + "px," + (cy - h / 2) + "px) scale(" + 1 / bx + "," + 1 / by + ")";
        pic.style.transform = "translate(" + (w - sc * iw) * px * bx + "px," + (h - sc * ih) * py * by + "px) scale(" + k * bx + "," + k * by + ")";
        strip.style.transform = "translate(" + (cx - mx - (cx0 - mx) * z) + "px," + (cy - my - (cy0 - my) * z) + "px) scale(" + z + ")";
      }
      draw(0); film.appendChild(box); img.style.visibility = "hidden";
      var t0 = 0;
      requestAnimationFrame(function step(now) {
        if (done || run !== zoomRun) return;
        if (!t0) t0 = now;
        var t = Math.min(1, (now - t0) / ZOOM_MS); draw((1 - Math.cos(Math.PI * t)) / 2);
        if (t < 1) requestAnimationFrame(step); else next();
      });
    }
  }

  // ---- the film strip: moved every frame by script, so it glides smoothly and the guest can drag / scroll it ----
  // It eases in, runs, eases out at the end; a drag or the wheel moves it by hand (with momentum) and it carries on by
  // itself a moment later. At the end of the strip the camera zooms into the middle frame (zoomIn).
  var reelRun = null;
  function runReel(film) {
    var reel = film.querySelector(".ci-reel"), strip = film.querySelector(".ci-strip"), bar = barsOf(step)[0];
    // D: run until the last photo reaches the bottom of the screen
    var D = Math.max(200, reel.offsetHeight - (strip.clientHeight + innerHeight) / 2), y = 0, v = 0, auto = 0, held = false, idle = 0, last = performance.now(), t0 = last;
    var AUTO_V = D / 3.6; // px per second at full speed: the whole strip in about 4 s
    strip.style.setProperty("--rh", Math.ceil(strip.clientHeight + D + 60) + "px"); // sprocket bands long enough for the whole run
    reelRun = {
      drag: function (dy) { held = true; v = -dy * 60; y = Math.max(0, y - dy); idle = 0; },
      release: function () { held = false; },
      wheel: function (d) { y = Math.max(0, y + d); v = 0; idle = 0; auto = .25; },
    };
    (function tick(now) {
      if (!reelRun || step < 0 || scenes[step] !== film) return;
      var dt = Math.min(.05, (now - last) / 1000); last = now; idle += dt;
      if (!held) {
        if (Math.abs(v) > 5) { y += v * dt; v *= Math.pow(.04, dt); } // momentum after a flick
        else { v = 0; if (idle > .6 || now - t0 < 50) auto = Math.min(1, auto + dt * .9); } // ease back to full speed
        var k = Math.min(1, (D - y) / (D * .18)); // slow down over the last part of the strip
        if (!v) y += AUTO_V * auto * Math.max(.18, k) * dt;
        if (y < 0) { y = 0; v = 0; }
      } else auto = 0;
      reel.style.transform = "translate3d(0," + (-Math.min(y, D)).toFixed(1) + "px,0)";
      strip.style.setProperty("--fy", (-Math.min(y, D)).toFixed(1) + "px"); // the sprocket holes run with the photos
      if (bar) bar.style.setProperty("--p", Math.min(1, y / D).toFixed(3));
      if (y >= D - 2 && !held) { reelRun = null; return show(step + 1); }
      requestAnimationFrame(tick);
    })(last);
  }

  // the photos / clips one by one, crossfading; each lights its own segment of the progress bar
  function runSlides(s) {
    var sl = [].slice.call(s.querySelectorAll(".ci-sl")), segs = barsOf(step), lead = sl[0] && sl[0].classList.contains("ci-sl-z") ? 1 : 0, ownLead = sl[0] && sl[0].classList.contains("ci-lead"), k = -1;
    sl.forEach(function (x) { x.classList.remove("on"); });
    function stopVid(x) { var v = x && x.querySelector("video"); if (v) { v.pause(); v.onended = null; } }
    function go(j) {
      clearTimeout(slideTimer);
      if (k >= 0) { stopVid(sl[k]); sl[k].classList.remove("on"); if (segs[k - lead]) finish([segs[k - lead]]); }
      k = j;
      if (k >= sl.length) { slideNext = null; return show(step + 1); }
      var x = sl[k], seg = segs[k - lead], v = x.querySelector("video"), ms = k < lead || (k === 0 && ownLead) ? LEAD_MS : SLIDE_MS;
      var im = x.querySelector("img"); if (im) { im.style.animation = "none"; void im.offsetWidth; im.style.animation = ""; } // its zoom starts again from the beginning
      x.classList.add("on"); ready(sl[k + 1]);
      if (v) {
        try { v.currentTime = 0; } catch (e) {}
        var p = v.play(); if (p && p.catch) p.catch(function () {});
        var known = isFinite(v.duration) && v.duration > 0 ? v.duration : Number(x.dataset.dur) || 0; // a WebM cut in the browser has no length in its header
        ms = known ? Math.min(VID_MAX, known * 1000) : 6000;
        v.onended = function () { go(k + 1); };
      }
      if (seg) { seg.style.setProperty("--dur", ms + "ms"); seg.classList.add("on"); }
      slideTimer = setTimeout(function () { go(k + 1); }, ms + (v ? 400 : 0));
    }
    slideNext = function () { go(k + 1); };
    go(0);
  }

  function show(i) {
    reelRun = null; slideNext = null;
    clearTimeout(timer); clearTimeout(slideTimer);
    if (step >= 0 && scenes[step] && scenes[step].dataset.scene === "film" && i === step + 1 && !scenes[step].classList.contains("zooming"))
      return zoomIn(scenes[step], function () { show(i); });
    zoomRun++; // a tap during the zoom goes on at once
    if (step >= 0 && scenes[step]) {
      scenes[step].classList.add("gone"); scenes[step].classList.remove("on");
      [].forEach.call(scenes[step].querySelectorAll("video"), function (v) { v.pause(); v.onended = null; });
      finish(barsOf(step));
    }
    step = i;
    if (i >= scenes.length) return end();
    var s = scenes[i], kind = s.dataset.scene, ms = MS[kind] || 4000, seg = barsOf(i)[0];
    s.classList.remove("gone"); s.classList.add("on");
    if (kind === "film") { // start loading the clips while the strip runs
      [].forEach.call(intro.querySelectorAll(".ci-vid video"), function (v) { v.preload = "auto"; });
      [].slice.call(intro.querySelectorAll(".ci-slides .ci-sl"), 0, 2).forEach(ready);
      if (seg) seg.classList.add("on", "manual"); return runReel(s);
    }
    if (kind === "slides") return runSlides(s);
    if (seg) { seg.style.setProperty("--dur", ms + "ms"); seg.classList.add("on"); }
    timer = setTimeout(function () { show(step + 1); }, ms);
  }
  function end() {
    if (done) return; done = true;
    clearTimeout(timer); clearTimeout(slideTimer);
    [].forEach.call(intro.querySelectorAll("video"), function (v) { v.pause(); });
    // the golden iris opens from the middle and the letter shows inside it (tpl-cine.css: .iris / .ci-iris)
    var ring = document.createElement("i"); ring.className = "ci-iris"; body.appendChild(ring);
    intro.classList.add("iris"); body.classList.remove("cine-film"); body.classList.add("cine-letter", "cine-iris");
    window.scrollTo(0, 0);
    setTimeout(function () { intro.remove(); ring.remove(); body.classList.remove("cine-iris"); }, 1150);
  }
  function start() {
    if (reduce) { body.classList.add("cine-letter"); intro.remove(); return; }
    if (!scenes.length) return end(); // no film (ceremony): straight through the golden iris into the letter
    intro.hidden = false; body.classList.add("cine-film");
    requestAnimationFrame(function () { show(0); });
  }
  // tap or swipe up = next part; on the film strip a drag moves the strip by hand
  var sx = 0, sy = 0, py = 0, moved = false, down = false;
  intro.addEventListener("pointerdown", function (e) { if (e.target.closest("#cineSkip")) return; down = true; moved = false; sx = e.clientX; sy = py = e.clientY; });
  intro.addEventListener("pointermove", function (e) {
    if (!down) return;
    if (Math.abs(e.clientY - sy) > 8 || Math.abs(e.clientX - sx) > 8) moved = true;
    if (reelRun && moved) reelRun.drag(e.clientY - py);
    py = e.clientY;
  });
  var up = function (e) {
    if (!down) return; down = false;
    if (reelRun) return reelRun.release();
    if (moved && (sy - e.clientY > 50 || Math.abs(sx - e.clientX) > 60)) (slideNext || function () { show(step + 1); })();
  };
  intro.addEventListener("pointerup", up); intro.addEventListener("pointercancel", up);
  intro.addEventListener("click", function (e) {
    if (e.target.closest("#cineSkip")) return end();
    if (moved || reelRun) return; // a drag, or the strip (it ends by itself or by dragging it to the end)
    if (slideNext) return slideNext(); // during the slides: the next photo
    show(step + 1);
  });
  var wheelAt = 0;
  intro.addEventListener("wheel", function (e) {
    e.preventDefault();
    if (reelRun) return reelRun.wheel(e.deltaY);
    var now = Date.now(); if (e.deltaY > 25 && now - wheelAt > 700) { wheelAt = now; (slideNext || function () { show(step + 1); })(); }
  }, { passive: false });

  if (btn && cover) btn.addEventListener("click", function () { setTimeout(start, reduce ? 0 : 450); }, { once: true }); // invite.js opens the cover too
  else body.classList.add("cine-letter"); // no cover (editor preview): straight to the letter
  if (cover) cover.addEventListener("click", function (e) { if (!e.target.closest("a,button,input,select,textarea,label,#musicBtn") && btn) btn.click(); });

  // Debug bar (add ?glass to the address): drag to see the letter cards as see-through glass instead of solid paper.
  // Opacity of the paper, blur of the backdrop behind it, and "Original" goes back to the current look (clear glass).
  if (/[?&]glass\b/.test(location.search)) {
    var gs = document.createElement("style"); document.head.appendChild(gs);
    var bar = document.createElement("div");
    bar.style.cssText = "position:fixed;left:50%;bottom:12px;translate:-50% 0;z-index:99;display:grid;grid-template-columns:auto 1fr auto;gap:6px 10px;align-items:center;width:min(340px,92vw);padding:10px 14px;border-radius:14px;background:rgba(20,14,10,.82);color:#fff;font:600 12px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)";
    bar.innerHTML = '<span>Paper</span><input type="range" min="0" max="100" value="0" data-k="o"><b data-v="o">0%</b>' +
      '<span>Blur</span><input type="range" min="0" max="30" value="4" data-k="b"><b data-v="b">4px</b>' +
      '<span>Edge</span><input type="range" min="0" max="100" value="14" data-k="e"><b data-v="e">14%</b>' +
      '<button type="button" style="grid-column:1/-1;font:inherit;color:#fff;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:5px">Original</button>';
    document.body.appendChild(bar);
    var val = function (k) { return +bar.querySelector('[data-k="' + k + '"]').value; };
    var apply = function () {
      var o = val("o"), b = val("b"), e = val("e"), dark = body.classList.contains("tpl-dark");
      bar.querySelector('[data-v="o"]').textContent = o + "%"; bar.querySelector('[data-v="b"]').textContent = b + "px"; bar.querySelector('[data-v="e"]').textContent = e + "%";
      var m = function (c) { return "color-mix(in srgb," + c + " " + o + "%,transparent)"; };
      var bg = dark
        ? "linear-gradient(170deg," + m("color-mix(in srgb,var(--paper) 88%,#fff)") + " 0%," + m("var(--paper)") + " 40%," + m("color-mix(in srgb,var(--paper) 85%,#000)") + " 100%)"
        : "linear-gradient(170deg," + m("color-mix(in srgb,var(--paper) 82%,#fff)") + " 0%," + m("var(--paper)") + " 38%," + m("color-mix(in srgb,var(--paper) 95%,#7a5a3a)") + " 100%)";
      gs.textContent = ".layout-cine .inv-card>section,.layout-cine .inv-card>.hero,.layout-cine .inv-card>footer{background:" + bg + "!important;" +
        "-webkit-backdrop-filter:blur(" + b + "px) saturate(" + (100 + b * 2) + "%)!important;backdrop-filter:blur(" + b + "px) saturate(" + (100 + b * 2) + "%)!important;" +
        "border-color:color-mix(in srgb,var(--accent) " + e + "%,transparent)!important}";
    };
    bar.addEventListener("input", apply);
    bar.querySelector("button").addEventListener("click", function () {
      bar.querySelector('[data-k="o"]').value = 0; bar.querySelector('[data-k="b"]').value = 4; bar.querySelector('[data-k="e"]').value = 14; apply(); gs.textContent = "";
    });
  }

  // Debug bar for the guest name plaque (add ?plaque to the address): drag to scale the plaque's picture (its ends and
  // lines) and its width, to find the size that looks right. Nothing is saved.
  if (/[?&]plaque\b/.test(location.search)) {
    var pls = [].slice.call(document.querySelectorAll(".gb-img.p2pl"));
    var orig = pls.map(function (el) { var cs = getComputedStyle(el); return { bw: cs.borderImageWidth, mh: parseFloat(cs.minHeight) || 84, fs: parseFloat(getComputedStyle(el.querySelector("strong") || el).fontSize) }; });
    var pb = document.createElement("div");
    pb.style.cssText = "position:fixed;left:50%;bottom:12px;translate:-50% 0;z-index:99;display:grid;grid-template-columns:auto 1fr auto;gap:6px 10px;align-items:center;width:min(340px,92vw);padding:10px 14px;border-radius:14px;background:rgba(20,14,10,.82);color:#fff;font:600 12px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4)";
    pb.innerHTML = '<span>Size</span><input type="range" min="50" max="200" value="100" data-k="s"><b data-v="s">100%</b>' +
      '<span>Width</span><input type="range" min="40" max="100" value="94" data-k="w"><b data-v="w">94%</b>' +
      '<span>Text</span><input type="range" min="60" max="180" value="100" data-k="t"><b data-v="t">100%</b>' +
      '<button type="button" style="grid-column:1/-1;font:inherit;color:#fff;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:5px">Reset</button>';
    document.body.appendChild(pb);
    var pv = function (k) { return +pb.querySelector('[data-k="' + k + '"]').value; };
    var papply = function () {
      var sz = pv("s") / 100, w = pv("w"), t = pv("t") / 100;
      pb.querySelector('[data-v="s"]').textContent = pv("s") + "%"; pb.querySelector('[data-v="w"]').textContent = w + "%"; pb.querySelector('[data-v="t"]').textContent = pv("t") + "%";
      pls.forEach(function (el, n) {
        var o = orig[n];
        el.style.borderImageWidth = o.bw.split(" ").map(function (v) { return (parseFloat(v) * sz).toFixed(1) + "px"; }).join(" ");
        el.style.minHeight = (o.mh * sz).toFixed(1) + "px";
        el.style.setProperty("min-width", "min(" + Math.round(420 * sz) + "px," + w + "%)", "important");
        var st = el.querySelector("strong"); if (st) st.style.fontSize = (o.fs * t).toFixed(1) + "px";
      });
    };
    pb.addEventListener("input", papply);
    pb.querySelector("button").addEventListener("click", function () {
      pb.querySelector('[data-k="s"]').value = 100; pb.querySelector('[data-k="w"]').value = 94; pb.querySelector('[data-k="t"]').value = 100;
      pls.forEach(function (el) { el.style.borderImageWidth = ""; el.style.minHeight = ""; el.style.removeProperty("min-width"); var st = el.querySelector("strong"); if (st) st.style.fontSize = ""; });
      papply(); pls.forEach(function (el) { el.style.borderImageWidth = ""; el.style.minHeight = ""; el.style.removeProperty("min-width"); var st = el.querySelector("strong"); if (st) st.style.fontSize = ""; });
    });
  }

  // Debug bar for the main photo frame on the letter (add ?frame to the address): drag to scale the frame and set the
  // thickness of its rim. Nothing is saved.
  if (/[?&]frame\b/.test(location.search)) {
    var fb = document.createElement("div");
    fb.style.cssText = "position:fixed;left:50%;bottom:12px;translate:-50% 0;z-index:99;display:grid;grid-template-columns:auto 1fr auto;gap:6px 10px;align-items:center;width:min(360px,92vw);padding:10px 14px;border-radius:14px;background:rgba(20,14,10,.82);color:#fff;font:600 12px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4)";
    fb.innerHTML = '<span>Frame</span><input type="range" min="50" max="160" value="100" data-k="l"><b data-v="l">100%</b>' +
      '<span>Rim</span><input type="range" min="0" max="24" value="0" data-k="r"><b data-v="r">default</b>' +
      '<button type="button" style="grid-column:1/-1;font:inherit;color:#fff;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:5px">Reset</button>';
    document.body.appendChild(fb);
    var fs = document.createElement("style"); document.head.appendChild(fs);
    var fv = function (k) { return +fb.querySelector('[data-k="' + k + '"]').value; };
    var fapply = function () {
      var l = fv("l"), r = fv("r");
      fb.querySelector('[data-v="l"]').textContent = l + "%"; fb.querySelector('[data-v="r"]').textContent = r ? r + "px" : "default";
      fs.textContent = ".layout-cine .hero .photo-wrap{width:calc(min(300px,80%) * " + l / 100 + ")!important;max-width:100%}" +
        (r ? ".layout-cine .hero .hf-rim{inset:-" + r + "px!important}.layout-cine .hero .hf-mat{inset:-" + Math.max(1, Math.round(r * .45)) + "px!important}" +
          ".layout-cine .hero .photo-wrap>.hero-photo{border-width:" + Math.round(r * .5) + "px!important;outline-width:" + Math.max(1, r / 4).toFixed(1) + "px!important;outline-offset:" + Math.round(r * .5) + "px!important}" : "");
    };
    fb.addEventListener("input", fapply);
    fb.querySelector("button").addEventListener("click", function () {
      fb.querySelector('[data-k="l"]').value = 100; fb.querySelector('[data-k="r"]').value = 0;
      fapply(); fs.textContent = "";
    });
  }
})();

// The cover's fireflies and sparkles (canvas .cv-fx in the cover card): soft glows that wander, small stars that
// twinkle and rise, in the set's accent colour; a tap on the card throws a few sparks. Stops when the cover is gone.
(function () {
  var cv = document.querySelector(".cv-fx"), cover = document.getElementById("cover");
  if (!cv || !cover || matchMedia("(prefers-reduced-motion: reduce)").matches || document.body.classList.contains("embed")) return;
  var cx = cv.getContext("2d"), W = 0, H = 0, dpr = 1, R = Math.random;
  function size() { var r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size(); addEventListener("resize", size);
  var ac = getComputedStyle(document.body).getPropertyValue("--accent").trim() || "#f3dca0";
  var g = document.createElement("canvas"); g.width = g.height = 64;
  (function () { var c = g.getContext("2d"), r = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,250,1)"); r.addColorStop(.3, ac); r.addColorStop(1, "rgba(0,0,0,0)");
    c.globalAlpha = 1; c.fillStyle = r; c.fillRect(0, 0, 64, 64); })();
  var flies = [], motes = [], sparks = [], n = W < 500 ? 14 : 22;
  for (var i = 0; i < n; i++) flies.push({ x: R() * W, y: R() * H, a: R() * 6.3, v: .15 + R() * .3, p: R() * 6.3, s: 10 + R() * 12 });
  for (i = 0; i < n * 2; i++) motes.push({ x: R() * W, y: R() * H, r: .6 + R() * 1.4, vy: .15 + R() * .35, p: R() * 6.3, sp: .8 + R() * 1.8 });
  cover.addEventListener("pointerdown", function (e) {
    var r = cv.getBoundingClientRect();
    for (var k = 0; k < 14; k++) { var a = R() * 6.283, v = 1 + R() * 2.4; sparks.push({ x: e.clientX - r.left, y: e.clientY - r.top, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .5, l: 1 }); }
  }, { passive: true });
  var last = performance.now();
  (function frame(now) {
    if (!document.body.contains(cv) || cover.classList.contains("opening")) return;
    var dt = Math.min(3, (now - last) / 16.7), t = now / 1000; last = now;
    if (!document.hidden) {
      cx.clearRect(0, 0, W, H); cx.globalCompositeOperation = "lighter";
      motes.forEach(function (m) {
        m.y -= m.vy * dt; if (m.y < -6) { m.y = H + 6; m.x = R() * W; }
        var tw = .3 + .7 * Math.abs(Math.sin(t * m.sp + m.p)), s = m.r * 5;
        cx.globalAlpha = tw * .75; cx.drawImage(g, m.x + Math.sin(t * .5 + m.p) * 6 - s / 2, m.y - s / 2, s, s);
      });
      flies.forEach(function (f) {
        f.a += (R() - .5) * .14 * dt; f.x += Math.cos(f.a) * f.v * dt; f.y += Math.sin(f.a) * f.v * dt;
        if (f.x < -20) f.x = W + 20; if (f.x > W + 20) f.x = -20; if (f.y < -20) f.y = H + 20; if (f.y > H + 20) f.y = -20;
        var pl = .2 + .8 * Math.max(0, Math.sin(t * 1.2 + f.p)), s = f.s + pl * 12;
        cx.globalAlpha = pl * .6; cx.drawImage(g, f.x - s / 2, f.y - s / 2, s, s);
      });
      for (var k = sparks.length - 1; k >= 0; k--) {
        var s = sparks[k]; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += .04 * dt; s.l -= .025 * dt;
        if (s.l <= 0) { sparks.splice(k, 1); continue; }
        cx.globalAlpha = s.l; cx.drawImage(g, s.x - 7, s.y - 7, 14, 14);
      }
      cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over";
    }
    requestAnimationFrame(frame);
  })(last);
})();
