// REEL covers (views/invite/reel-cover.ejs, public/css/tpl-reel.css): the cover shows the first picture of the couple's video; "Open" plays it and runs
// the cover's own opening through invite.js's "coveropen" event (the cover has data-own):
//   rl-go     the title and the Open button leave, the video takes the screen (each look moves it its own way;
//             then the couple's names show as a caption)
//   .in       the photos drop onto the video one after another into a stack
//   rl-std-on the Save The Date card
//   rl-out    the look's exit (gold lift, white flash, ivory fade) over the letter, which is already shown under it
// The envelope look first opens its envelope (rl-open, rl-flapback, rl-rise, rl-full).
// "Skip" ends it; reduced motion and the story recorder (?rec) show only the Save The Date card. The video never blocks:
// if it can't play (Low Power Mode, data saver, an error) the still picture under it stays and moves slowly.
(function () {
  var cover = document.getElementById("cover");
  if (!cover || !cover.classList.contains("cover-reel")) return;
  var look = cover.getAttribute("data-look") || "angkor";
  var vid = cover.querySelector(".rl-vid");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var rec = new URLSearchParams(location.search).has("rec");
  var save = navigator.connection && navigator.connection.saveData;
  var cards = [].slice.call(cover.querySelectorAll(".rl-card"));

  // two languages: date and time together on one line for each language, not five short lines (same as cover-fit.js)
  var dt = cover.querySelector(".c-date"), kms = dt ? dt.querySelectorAll(":scope>.km") : [], ens = dt ? dt.querySelectorAll(":scope>.en") : [];
  if (kms.length === 2 && ens.length === 2) { kms[0].textContent += " · " + kms[1].textContent; ens[0].textContent += " · " + ens[1].textContent; dt.textContent = ""; dt.appendChild(kms[0]); dt.appendChild(ens[0]); }

  // ---- long names: each name whole on its own line, "and" between them; a very long one gets smaller (down to 42%) ----
  function fitNames() {
    [cover.querySelector(".c-names"), cover.querySelector(".rl-cap")].forEach(function (h, k) {
      if (!h) return;
      var s = [].slice.call(h.children).filter(function (e) { return e.tagName === "SPAN"; });
      s.forEach(function (e) { e.style.fontSize = ""; });
      if (!k) { cover.classList.remove("rl-n3"); if (s.some(function (e) { return e.offsetTop > s[0].offsetTop + s[0].offsetHeight * .6 || lines(e) > 1; }) || (s.length === 1 && lines(s[0]) > 1)) cover.classList.add("rl-n3"); }
      if (!cover.classList.contains("rl-n3")) return;
      var cs = getComputedStyle(h), room = h.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 4, f = 1;
      for (var i = 0; i < 5 && room > 0; i++) { // measured again: the room kept for Khmer marks (ink-fit.js) does not shrink with the letters
        var wide = Math.max.apply(null, s.map(function (e) { return e.offsetWidth; }));
        if (wide <= room || f <= .42) break;
        f = Math.max(.42, f * room / wide * .98); s.forEach(function (e) { e.style.fontSize = f + "em"; });
      }
      if (!k) cover.classList.toggle("rl-n3s", f < 1); // long small lines: more air around the "and"
    });
  }
  function lines(e) { var c = getComputedStyle(e); return e.querySelector(".en") ? 1 : Math.round((e.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)) / parseFloat(c.lineHeight)); }
  var fw = 0;
  // Emerald Envelope: title + names, envelope, guest and Open all fit the screen: when they need more room the envelope gets smaller
  // and moves, the words stay off it (owner 2027-01-02)
  function fitEnv() {
    if (look !== "envelope" || cover.classList.contains("rl-go")) return;
    var st = cover.style, t = cover.querySelector(".rl-top"), b = cover.querySelector(".rl-bottom"), e = cover.querySelector(".rl-envback"), f = cover.querySelector(".rl-front");
    st.removeProperty("--W"); st.removeProperty("--et");
    if (!t || !b || !e || !f) return;
    var c = getComputedStyle(f), H = cover.clientHeight, gap = e.offsetTop - t.offsetTop - t.offsetHeight;
    var lo = (parseFloat(c.paddingTop) || 0) + 10 + t.offsetHeight + gap, hi = H - (parseFloat(c.paddingBottom) || 0) - 10 - b.offsetHeight - 14;
    var et = e.offsetTop, eh = e.offsetHeight;
    if (et >= lo && et + eh <= hi) return;
    eh = Math.max(120, Math.min(eh, hi - lo)); et = Math.max(lo, Math.min(et, hi - eh));
    st.setProperty("--W", eh / 1.15 + "px"); st.setProperty("--et", et + "px");
  }
  function namesNow() { fw = innerWidth; fitNames(); fitEnv(); dispatchEvent(new Event("resize")); } // (Silk Arch places its picture by the names' height)
  namesNow();
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(namesNow); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", namesNow); }
  addEventListener("resize", function () { if (innerWidth !== fw) namesNow(); });

  // ---- the video plays only after "Open" (owner 2026-12-21). The cover shows its first picture (for an owner's clip: the start of
  // the part they chose) while the clip, the photos and the rest load behind it; the clip is made ready by playing its first
  // picture unseen and stopping there, so that "Open" starts it at once. Muted, looping. ----
  var started = false, ready = false, waiting = [];
  function novid() { cover.classList.add("rl-novid"); cover.classList.remove("rl-live"); }
  function tryPlay() { if (!vid) return; var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
  function toStart() { try { if (vid.currentTime > .05) vid.currentTime = 0; } catch (err) {} }
  function live() { cover.classList.add("rl-live"); cover.classList.remove("rl-novid"); waiting.splice(0).forEach(function (f) { f(); }); }
  function start() { started = true; if (vid) { toStart(); tryPlay(); } }
  // f runs when the clip is on screen; without a clip, or when it is not there after ms, it runs anyway over the picture
  function whenLive(f, ms) {
    if (!vid || cover.classList.contains("rl-novid")) return f();
    var ran = false; function once() { if (!ran) { ran = true; f(); } }
    if (cover.classList.contains("rl-live")) return once();
    waiting.push(once); setTimeout(function () { if (!ran) { novid(); once(); } }, ms);
  }
  if (vid) {
    if (save) { vid.removeAttribute("src"); vid.load(); vid.remove(); vid = null; novid(); }
    else {
      vid.autoplay = false; // (copies saved before 2026-12-21 have it in the page)
      vid.muted = true; vid.defaultMuted = true;
      vid.addEventListener("playing", function () {
        if (cover.classList.contains("rl-live")) return;
        var ran = false;
        function drawn() { // its picture is really there, not only announced
          if (ran) return; ran = true;
          if (started) { if (vid.currentTime > .3) toStart(); return live(); } // a slow phone drew it late: from its first picture all the same
          vid.pause(); toStart(); ready = true;
        }
        if (vid.requestVideoFrameCallback) { vid.requestVideoFrameCallback(drawn); setTimeout(drawn, 600); } else drawn();
      });
      // the loop: the last second melts into the still under it (the clip's first frame), then the video comes back from its start
      vid.addEventListener("timeupdate", function () {
        if (!(vid.duration > 3)) return;
        if (vid.duration - vid.currentTime < 1.15) cover.classList.add("rl-loop"); else if (vid.currentTime < 2) cover.classList.remove("rl-loop");
      });
      vid.addEventListener("error", function () { novid(); waiting.splice(0).forEach(function (f) { f(); }); });
      tryPlay();
      // iPhone Low Power Mode refuses to play before a touch: the guest's first touch makes it ready
      cover.addEventListener("pointerdown", function () { if (!ready && !started) tryPlay(); }, { once: true, passive: true });
    }
  }

  // ---- light on phones (owner 2026-12-23: the opening glitched on Android) ----
  // Android: no see-through blurred panels over moving pictures (they flicker there), see .rl-and in tpl-reel.css
  // The letter under the cover is not drawn before the cover's exit (body.rl-wait): the whole letter and the cover together need more
  // graphics memory than Android's browser gives a page ("tile memory limits exceeded, some content may not draw"), and it then left
  // pieces of the picture, the prints or the card out for a moment (seen in the Android emulator 2026-12-23, /i/cq4s)
  var droid = /Android/i.test(navigator.userAgent), wait = document.body.classList;
  if (droid) { cover.classList.add("rl-and"); wait.add("rl-wait"); }
  // the blurred copy behind the window: blurred once into a small canvas, not by a live filter in every frame
  var still = cover.querySelector(".rl-still"), soft = cover.querySelector(".rl-blur");
  function blurOnce() {
    if (!still || !soft || !still.naturalWidth || soft.firstChild) return;
    try {
      var a = document.createElement("canvas"), b = document.createElement("canvas"), r = still.naturalHeight / still.naturalWidth;
      a.width = 32; a.height = Math.max(8, Math.round(32 * r)); b.width = 128; b.height = a.height * 4;
      var x = a.getContext("2d"), y = b.getContext("2d"); x.imageSmoothingQuality = y.imageSmoothingQuality = "high"; x.drawImage(still, 0, 0, a.width, a.height);
      for (var i = 0, n = 0; i < 25; i++) { var dx = (i % 5 - 2) * 4, dy = (Math.floor(i / 5) - 2) * 4; y.globalAlpha = 1 / ++n; y.drawImage(a, dx - 10, dy - 10, b.width + 20, b.height + 20); }
      y.globalAlpha = 1; y.fillStyle = "rgba(0,0,0,.5)"; y.fillRect(0, 0, b.width, b.height);
      soft.appendChild(b); soft.classList.add("rl-soft"); soft.style.backgroundImage = "none";
    } catch (err) {}
  }
  if (still) { if (still.complete) blurOnce(); else still.addEventListener("load", blurOnce); }
  // Angkor: the picture settles into the gold arch. The window takes its last place at once and is only moved and scaled there from
  // the full screen (the picture in it the other way, so it keeps its shape): the phone's graphics chip does it, nothing is laid
  // out or drawn again in between. Without support the old size transition (tpl-reel.css) stays.
  function settle() {
    if (droid && look === "angkor" && scene()) return;
    var win = cover.querySelector(".rl-win"), nw = still && still.naturalWidth, nh = still && still.naturalHeight;
    if (look !== "angkor" || !win || !win.animate || !nw || !(window.CSS && CSS.supports && CSS.supports("scale", "1 1"))) return cover.classList.add("rl-go");
    var pics = [still, vid].filter(Boolean), A = win.getBoundingClientRect(), pos = pics.map(function (e) { return getComputedStyle(e).objectPosition.split(" ").map(parseFloat); });
    cover.classList.add("rl-flip", "rl-go"); var B = win.getBoundingClientRect(), end = getComputedStyle(win), rad = {}, zero = {};
    ["borderTopLeftRadius", "borderTopRightRadius", "borderBottomLeftRadius", "borderBottomRightRadius"].forEach(function (k) { rad[k] = end[k]; zero[k] = "0px"; });
    var N = 40, dur = 1500, opt = { duration: dur, easing: "linear", fill: "backwards" }, E = []; for (var i = 0; i <= N; i++) E.push(bez(i / N));
    function mix(a, b, e) { return a + (b - a) * e; }
    var R = E.map(function (e) { return { l: mix(A.left, B.left, e), t: mix(A.top, B.top, e), w: mix(A.width, B.width, e), h: mix(A.height, B.height, e) }; });
    win.animate(R.map(function (r) { return { transform: "translate(" + (r.l - B.left).toFixed(2) + "px," + (r.t - B.top).toFixed(2) + "px) scale(" + (r.w / B.width).toFixed(5) + "," + (r.h / B.height).toFixed(5) + ")" }; }), opt);
    win.animate([zero, rad], { duration: dur, easing: "cubic-bezier(.65,0,.25,1)", fill: "backwards" });
    pics.forEach(function (el, j) {
      var iw = el === vid && vid.videoWidth || nw, ih = el === vid && vid.videoHeight || nh, p = pos[j];
      function fill(b) { var k = Math.max(b.width / iw, b.height / ih); return { l: b.left + (b.width - iw * k) * p[0] / 100, t: b.top + (b.height - ih * k) * p[1] / 100, w: iw * k, h: ih * k }; }
      var F = fill(A), L = fill(B), ox = L.l - B.left, oy = L.t - B.top, z = L.w / F.w, cx = (A.left + A.width * .5 - F.l) * z, cy = (A.top + A.height * .4 - F.t) * z;
      Object.assign(el.style, { left: ox + "px", top: oy + "px", right: "auto", bottom: "auto", width: L.w + "px", height: L.h + "px", maxWidth: "none", objectFit: "fill", transformOrigin: cx + "px " + cy + "px" });
      el.animate(E.map(function (e, i) {
        var r = R[i], sx = r.w / B.width, sy = r.h / B.height, m = mix(F.w, L.w, e) / L.w, a = m / sx, b = m / sy;
        return { translate: ((mix(F.l, L.l, e) - r.l) / sx - ox - cx + a * cx).toFixed(2) + "px " + ((mix(F.t, L.t, e) - r.t) / sy - oy - cy + b * cy).toFixed(2) + "px", scale: a.toFixed(5) + " " + b.toFixed(5) };
      }), opt);
    });
    var w0 = innerWidth; addEventListener("resize", function () { if (innerWidth !== w0) pics.forEach(function (el) { ["left", "top", "right", "bottom", "width", "height", "maxWidth", "objectFit", "transformOrigin"].forEach(function (k) { el.style[k] = ""; }); }); }); // the phone was turned
  }
  function bez(x, a, b, c, d) { // cubic-bezier(a,b,c,d), without them (.65,0,.25,1)
    if (a === undefined) { a = .65; b = 0; c = .25; d = 1; }
    x = Math.max(0, Math.min(1, x)); if (x === 0 || x === 1) return x;
    var lo = 0, hi = 1, t = x; for (var i = 0; i < 20; i++) { t = (lo + hi) / 2; var v = 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * c + t * t * t; if (v < x) lo = t; else hi = t; }
    return 3 * (1 - t) * (1 - t) * t * b + 3 * (1 - t) * t * t * d + t * t * t;
  }
  // Android, Angkor: the whole scene behind the words and the prints (soft background, picture or clip in its gold arch, petals) is drawn
  // in ONE canvas from the tap on. As page layers it needed too much graphics memory: pieces went missing for a moment, and the
  // round corners were painted again in every frame. Same path, same end as settle(). False: no canvas here, settle() goes on.
  function scene() {
    var win = cover.querySelector(".rl-win"), back = soft && soft.querySelector("canvas"), nw = still && still.naturalWidth, nh = still && still.naturalHeight;
    if (!win || !back || !nw || !win.getAnimations) return false;
    var cv = document.createElement("canvas"), g = cv.getContext("2d", { alpha: false }); if (!g) return false;
    cv.className = "rl-scene";
    var A, B, W, H, q, rad, pos = [still, vid].map(function (e) { return e && getComputedStyle(e).objectPosition.split(" ").map(parseFloat); });
    var base = getComputedStyle(cover).backgroundColor, kb = still.getAnimations()[0], kt = kb ? +kb.currentTime || 0 : 0, b0 = +getComputedStyle(soft).opacity || 0; // (wide screens show the soft background from the start)
    if (!/^rgb\(/.test(base)) base = "#120a04";
    // the petals go on from where they are
    var pt = [].map.call(cover.querySelectorAll(".rl-petals i"), function (el) {
      var an = el.getAnimations()[0], s = el.style; if (!an) return null;
      return { x: parseFloat(s.getPropertyValue("--x")) / 100, s: +s.getPropertyValue("--s") || 1, d: (parseFloat(s.getPropertyValue("--d")) || 8) * 1000, t: (+an.currentTime || 0) - (an.effect.getTiming().delay || 0), w: el.offsetWidth, h: el.offsetHeight };
    }).filter(Boolean);
    A = win.getBoundingClientRect(); A = { l: A.left, t: A.top, w: A.width, h: A.height };
    cover.classList.add("rl-flip", "rl-go");
    function measure() {
      var b = win.getBoundingClientRect(); B = { l: b.left, t: b.top, w: b.width, h: b.height };
      W = cover.clientWidth; H = cover.clientHeight; q = Math.min(2, devicePixelRatio || 1);
      cv.width = Math.round(W * q); cv.height = Math.round(H * q);
      var c = getComputedStyle(win); rad = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map(function (k) {
        var v = c["border" + k + "Radius"].split(" "); function n(x, side) { return /%/.test(x) ? parseFloat(x) / 100 * side : parseFloat(x); }
        return [n(v[0], B.w), n(v[1] || v[0], B.h)];
      });
    }
    measure(); cover.classList.add("rl-cvon");
    setTimeout(function () { var f = cover.querySelector(".rl-front"); if (f) f.style.display = "none"; }, 1300); // faded out: gone
    var leaf = document.createElement("canvas"); leaf.width = 48; leaf.height = 34; (function (c) {
      var f = c.createLinearGradient(0, 0, 48, 34); f.addColorStop(0, "#fff3c4"); f.addColorStop(.55, "#e2b555"); f.addColorStop(1, "#a8781e"); c.fillStyle = f;
      c.beginPath(); c.moveTo(0, 27); c.ellipse(38.4, 27.2, 38.4, 27.2, 0, Math.PI, Math.PI * 1.5); c.lineTo(48, 0); c.lineTo(48, 7); c.ellipse(9.6, 6.8, 38.4, 27.2, 0, 0, Math.PI / 2); c.lineTo(0, 34); c.closePath(); c.fill();
    })(leaf.getContext("2d"));
    function shape(r, e, out) { // the window's outline, "out" pixels bigger
      var l = r.l - out, t = r.t - out, R = r.l + r.w + out, b = r.t + r.h + out, p = rad.map(function (x) { return [Math.max(0, x[0] * e + (e ? out : 0)), Math.max(0, x[1] * e + (e ? out : 0))]; });
      g.beginPath(); g.moveTo(l + p[0][0], t); g.lineTo(R - p[1][0], t); g.ellipse(R - p[1][0], t + p[1][1], p[1][0], p[1][1], 0, -Math.PI / 2, 0);
      g.lineTo(R, b - p[2][1]); g.ellipse(R - p[2][0], b - p[2][1], p[2][0], p[2][1], 0, 0, Math.PI / 2);
      g.lineTo(l + p[3][0], b); g.ellipse(l + p[3][0], b - p[3][1], p[3][0], p[3][1], 0, Math.PI / 2, Math.PI);
      g.lineTo(l, t + p[0][1]); g.ellipse(l + p[0][0], t + p[0][1], p[0][0], p[0][1], 0, Math.PI, Math.PI * 1.5); g.closePath();
    }
    function mix(a, b, e) { return a + (b - a) * e; }
    function pic(el, j, r, e, z, up) { // the picture filling the window; z, up: its slow move (rlStill)
      var iw = j && el.videoWidth || nw, ih = j && el.videoHeight || nh, p = pos[j];
      function fill(b) { var k = Math.max(b.w / iw, b.h / ih); return { l: b.l + (b.w - iw * k) * p[0] / 100, t: b.t + (b.h - ih * k) * p[1] / 100, w: iw * k, h: ih * k }; }
      var F = fill(A), L = fill(B), x = mix(F.l, L.l, e), y = mix(F.t, L.t, e), ox = r.l + r.w * .5, oy = r.t + r.h * .4;
      g.drawImage(el, ox + z * (x - ox), oy + z * (y - oy + up * r.h), mix(F.w, L.w, e) * z, mix(F.h, L.h, e) * z);
    }
    var PX = [0, 18, -10, 16, -6], PY = [0, .26, .52, .78, 1.06], PR = [0, 120, 220, 320, 420], t = 0, last = 0, clip = 0;
    function draw(now) { // (anything wrong: back to the page's own layers)
      if (!cv.isConnected) return;
      try { paint(now); } catch (err) { cv.remove(); return cover.classList.remove("rl-cvon"); }
      requestAnimationFrame(draw);
    }
    function paint(now) {
      var dt = last ? Math.min(50, now - last) : 0; t += dt; // (after a hold-up on a slow phone the move goes on, it does not jump)
      var e = bez(t / 1500), k = bez(t / 1200, .25, .1, .25, 1), r = { l: mix(A.l, B.l, e), t: mix(A.t, B.t, e), w: mix(A.w, B.w, e), h: mix(A.h, B.h, e) }; last = now;
      g.setTransform(q, 0, 0, q, 0, 0); g.globalAlpha = 1; g.fillStyle = base; g.fillRect(0, 0, W, H);
      if (e || b0) {
        g.globalAlpha = mix(b0, 1, bez(t / 1300, .25, .1, .25, 1)); var s = Math.max((W + 120) / back.width, (H + 120) / back.height); g.drawImage(back, (W - back.width * s) / 2, (H - back.height * s) / 2, back.width * s, back.height * s); g.globalAlpha = 1;
      }
      if (k) {
        g.fillStyle = "#c99a3e"; shape(r, e, 10.5 * k); g.fill(); g.fillStyle = "rgba(30,16,4,.55)"; shape(r, e, 9 * k); g.fill(); g.fillStyle = "#e9c877"; shape(r, e, 3 * k); g.fill();
      }
      g.save(); shape(r, e, 0); g.clip();
      var liveNow = vid && cover.classList.contains("rl-live") && vid.readyState > 1, z = 1, up = 0;
      if (!liveNow && kb && cover.classList.contains("rl-novid")) { var n = (kt + t) / 18000, f = n % 1, v = bez(Math.floor(n) % 2 ? 1 - f : f, .42, 0, .58, 1); z = 1 + .13 * v; up = -.015 * v; }
      if (clip < 1) pic(still, 0, r, e, z, up);
      if (vid) { var want = liveNow && !cover.classList.contains("rl-loop") ? 1 : 0; clip = want > clip ? Math.min(1, clip + dt / 250) : Math.max(0, clip - dt / 900); if (clip && vid.readyState > 1) { g.globalAlpha = clip; pic(vid, 1, r, e, 1, 0); g.globalAlpha = 1; } }
      if (k) { var y1 = r.t + r.h, lg = g.createLinearGradient(0, y1 - 80, 0, y1); lg.addColorStop(0, "rgba(0,0,0,0)"); lg.addColorStop(1, "rgba(0,0,0," + (.35 * k).toFixed(3) + ")"); g.fillStyle = lg; g.fillRect(r.l, y1 - 80, r.w, 80); }
      g.restore();
      if (k) { shape(r, e, -.75); g.lineWidth = 1.5; g.strokeStyle = "rgba(255,236,180," + (.7 * k).toFixed(3) + ")"; g.stroke(); }
      var sh = g.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, "rgba(0,0,0,.55)"); sh.addColorStop(.26, "rgba(0,0,0,.08)"); sh.addColorStop(.46, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,.72)");
      g.globalAlpha = 1 - .65 * k; g.fillStyle = sh; g.fillRect(0, 0, W, H); g.globalAlpha = .9;
      pt.forEach(function (p) { var u = (p.t + t) / p.d; u = (u % 1 + 1) % 1 * 4; var i = Math.min(3, Math.floor(u)), m = u - i;
        g.save(); g.translate(p.x * W + p.w / 2 + mix(PX[i], PX[i + 1], m), -24 + p.h / 2 + mix(PY[i], PY[i + 1], m) * H); g.rotate(mix(PR[i], PR[i + 1], m) * Math.PI / 180); g.drawImage(leaf, -p.w / 2, -p.h / 2, p.w, p.h); g.restore(); });
      g.globalAlpha = 1;
    }
    cover.querySelector(".rl-media").after(cv);
    draw(performance.now()); last = 0; // its first picture = the cover as it stood, in the same step as the page layers go
    addEventListener("resize", function () { if (cv.isConnected && cover.clientWidth !== W) { cover.classList.remove("rl-cvon"); measure(); cover.classList.add("rl-cvon"); A = B; t = Math.max(t, 1500); } }); // the phone was turned
    return true;
  }

  // ---- the prints load after the page, so the cover and its video come first ----
  function loadCards() { cards.forEach(function (c) { var im = c.querySelector("img"); if (im && !im.getAttribute("src") && im.dataset.src) { im.src = im.dataset.src; if (im.decode) im.decode().catch(function () {}); } }); }
  if (document.readyState === "complete") loadCards(); else addEventListener("load", loadCards, { once: true });

  // envelope: a tap anywhere on the envelope is the Open button
  var flap = cover.querySelector(".rl-flap"), ob = document.getElementById("openBtn");
  if (flap && ob) flap.addEventListener("click", function () { ob.click(); });

  cover.addEventListener("coveropen", function (e) {
    e.preventDefault();
    loadCards();
    var done = e.detail, over = false, timers = [];
    function at(f, ms) { timers.push(setTimeout(f, ms)); }
    function finish() {
      if (over) return; over = true;
      timers.forEach(clearTimeout);
      if (droid) wait.add("rl-near");
      cover.classList.add("rl-out");
      done(); // the letter shows under the cover while the cover's exit plays over it
      setTimeout(function () { cover.classList.add("done"); }, look === "film" ? 350 : 650);
      setTimeout(function () { if (vid) { vid.pause(); vid.removeAttribute("src"); vid.load(); } cover.remove(); wait.remove("rl-wait", "rl-near"); }, 1700);
    }
    var skip = cover.querySelector(".rl-skip");
    if (skip) skip.addEventListener("click", function (x) { x.stopPropagation(); finish(); });
    if (reduce || rec) { cover.classList.add("rl-calm", "rl-std-on"); return at(finish, rec ? 2600 : 1600); }

    // the photos drop once the clip has played on its own for t; on a slow network they wait for the clip, 3.5 s at most
    function prints(t) {
      if (over) return;
      if (cards.length) {
        at(function () { cover.classList.add("rl-stacking"); }, t - 200);
        cards.forEach(function (c, i) { at(function () { c.classList.add("in"); }, t + i * 620); });
        t += cards.length * 620 + 1300;
        if (look === "arch") { at(function () { cover.classList.add("rl-gather"); }, t); t += 800; }
      }
      at(function () { cover.classList.add("rl-std-on"); }, t);
      if (droid) at(function () { wait.add("rl-near"); }, t + 1100); // the letter's first page gets ready under the cover while nothing moves
      at(finish, t + 2300);
    }
    if (look === "envelope") {
      // the seal goes and the flap turns up, the photo rises out of the envelope, fills the screen, then plays as the video
      cover.classList.add("rl-go", "rl-open");
      at(function () { cover.classList.add("rl-flapback"); }, 650);
      at(function () { cover.classList.add("rl-rise"); }, 1100);
      at(function () { start(); cover.classList.add("rl-full"); whenLive(function () { prints(4100); }, 3500); }, 2100);
      at(function () { cover.classList.add("rl-capon"); }, 3300);
    } else {
      start();
      settle();
      at(function () { cover.classList.add("rl-capon"); }, 900);
      whenLive(function () { prints(look === "arch" ? 3200 : 3000); }, 3500);
    }
  });
})();
