// Saves a one-page wish letter (views/invite/wish.ejs) on the visitor's own phone or computer:
//  - as a PNG: the letter standing still in a hidden frame of the picture's shape, copied sharp (snapdom);
//  - as a short silent MP4 that loops without a jump: 5 seconds of the finished letter moving. Every endless movement is fitted
//    to run a whole number of times in those seconds (very slow ones stand still), so the last picture leads into the first.
// On the letter's own page: the Save button (.wl-sv) and its sheet, pictures only; the frame is made from the page itself, so nothing
// is asked from the server (guests get a frozen page, and an opening would be counted). On the letter's page in the dashboard:
// wishPng(page, "portrait" 2:3 | "story" 9:16 | "post" 4:5) and wishLoop(page), used by wish-save.js.
(function () {
  "use strict";
  var SH = { portrait: [432, 648, 1080, 1620], post: [432, 540, 1080, 1350], story: [414, 736, 1080, 1920], wide: [960, 540, 1920, 1080] }, SIZES = [2, 1.8, 1], SNAP = "/js/vendor/snapdom-3.10.0.js";
  var LOOP = 5000, FPS = 24, VW = 720, VH = 1280;
  var wait = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
  var script = function (d, src) { return new Promise(function (ok, no) { var j = d.createElement("script"); j.src = src; j.onload = ok; j.onerror = no; d.head.appendChild(j); }); };

  // this page as a fresh page of its own, without its buttons, music and counters; still = the finished letter, rec = on the virtual clock
  function copy(still) {
    var h = document.documentElement.cloneNode(true);
    h.querySelectorAll("script:not([src*='/wish.js']),noscript,iframe,audio,.wl-mu,.wl-ed,.wl-sv,.wl-sheet,.wl-pens,.wl-edt,.wl-zoom,.wl-add-b,.wp-add,.wl-make,.k-rm,.wpv,.wsh").forEach(function (e) { e.remove(); });
    h.querySelector("#wl").style.removeProperty("transform");
    h.querySelector("body").classList.remove("wl-own"); // as guests see it: without a photo there is no empty frame with a camera
    if (still) h.querySelector("body").classList.add("still");
    else { var j = document.createElement("script"); j.setAttribute("src", "/js/rec-clock.js?v=4"); h.querySelector("head").prepend(j); }
    return "<!doctype html>" + h.outerHTML;
  }
  // the page shows a small copy of the photo (src/small.js); a saved picture gets the photo as it was uploaded
  function full(d) {
    return Promise.all([].map.call(d.images, async function (i) {
      var m = /^(.*\/uploads\/\d+\/[\w-]+)--(jpg|png|webp)-[sl]\d+q\d+\.webp/.exec(i.getAttribute("src") || ""), old = i.src; if (!m) return;
      try {
        var stop = window.AbortController ? new AbortController() : null, t = stop && setTimeout(function () { stop.abort(); }, 15000), r = await fetch(m[1] + "." + m[2], stop ? { signal: stop.signal } : {}), b = r.ok && await r.blob(); clearTimeout(t); if (!b || !/^image\//.test(b.type)) return;
        i.src = await new Promise(function (ok, no) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.onerror = no; f.readAsDataURL(b); }); await i.decode();
      } catch (e) { if (i.src !== old) i.src = old; } // weak internet: the page's copy will do
    }));
  }
  // the letter in a hidden frame, ready to be copied. url: null = this page
  async function open(url, w, h, still) {
    var f = document.createElement("iframe");
    f.style.cssText = "position:fixed;left:0;top:0;width:" + w + "px;height:" + h + "px;border:0;opacity:.01;pointer-events:none;z-index:-1"; f.setAttribute("aria-hidden", "true"); f.tabIndex = -1;
    var on = new Promise(function (ok, no) { f.onload = ok; f.onerror = no; });
    if (url) f.src = url + (url.indexOf("?") < 0 ? "?" : "&") + (still ? "still=1" : "rec=1"); else f.srcdoc = copy(still);
    document.body.appendChild(f);
    try {
      await on; var d = f.contentDocument; await Promise.all([script(d, SNAP), still && full(d)]);
      await d.fonts.ready; await Promise.all([].map.call(d.images, function (i) { return i.decode ? i.decode().catch(function () {}) : 0; })); await wait(500);
    } catch (e) { f.remove(); throw e; }
    return f;
  }

  window.wishPng = async function (url, shape) {
    var s = SH[shape] || SH.portrait, f = await open(url, s[0], s[1], true);
    try {
      // twice the usual size, 2160 px wide, for posting (owner 2026-12-31); an iPhone draws a story that large as an empty picture:
      // 1.8 times (1944 px); a phone without the memory for that either makes the usual size
      for (var z of SIZES) {
        try {
          var c = await f.contentWindow.snapdom.toCanvas(f.contentDocument.body, { clip: "viewport", scale: s[2] * z / s[0], embedFonts: true });
          var o = document.createElement("canvas"), x = o.getContext("2d"); o.width = Math.round(s[2] * z); o.height = Math.round(s[3] * z); x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, o.width, o.height);
          if (z > 1 && [.03, .5, .97].some(function (k) { return !x.getImageData(Math.floor(o.width * k), Math.floor(o.height * k), 1, 1).data[3]; })) throw new Error("empty picture");
          var b = await new Promise(function (ok) { o.toBlob(ok, "image/png"); });
          if (b && b.size > 95e5) b = await new Promise(function (ok) { o.toBlob(ok, "image/jpeg", .95); }) || b; // Telegram takes photos up to 10 MB
          if (b) return b;
        } catch (e) { if (z === 1) throw e; }
        finally { if (c) c.width = c.height = 0; if (o) o.width = o.height = 0; c = o = null; } // an iPhone keeps a canvas's memory otherwise
      }
      return null;
    } finally { f.remove(); }
  };

  // ---- the looping video ----
  // Copying the whole letter 120 times takes a minute on an iPhone. So it is copied three times only: the background, the words with
  // the photo, and a sheet with every moving piece on its own (SHEET). Each picture of the video then puts the pieces where the
  // page's own CSS has them at that moment, and draws the light that passes over the gold.
  var N = Math.round(LOOP / 1000 * FPS), Z = VW / 414;
  // each endless movement: where it is now and how far it goes in one loop (a whole number of its rounds)
  function rounds(d) {
    return d.getAnimations().map(function (a) {
      var t = a.effect && a.effect.getComputedTiming(); a.pause(); if (!t || t.iterations !== Infinity || a.effect.pseudoElement) return null;
      var one = t.duration * (/alternate/.test(t.direction) ? 2 : 1), n = one > LOOP * 2.7 ? 0 : Math.max(1, Math.round(LOOP / one));
      return n ? { a: a, el: a.effect.target, at: a.currentTime, go: n * one, light: a.effect.getKeyframes().some(function (k) { return k.backgroundPosition || k.backgroundPositionX; }) } : null;
    }).filter(Boolean);
  }
  async function scene(f) {
    var w = f.contentWindow, d = f.contentDocument, L = rounds(d), moves = [], lights = [], cs = function (e) { return w.getComputedStyle(e); };
    L.forEach(function (m) { if (m.light) lights.push(m); else if (!m.el.classList.contains("wl-glow") && !m.el.closest(".wl-live") && moves.indexOf(m.el) < 0) moves.push(m.el); });
    // the place of an element without its own movement: its box in every parent, with the parents' turns (a mirrored half)
    var M = w.DOMMatrix || w.WebKitCSSMatrix, about = function (m, e, t) { var o = cs(e).transformOrigin.split(" ").map(parseFloat); return m.translate(o[0], o[1]).multiply(t).translate(-o[0], -o[1]); };
    var flat = function (t) { var m = new M(t === "none" ? "" : t); return new M([m.a, m.b, m.c, m.d, m.e, m.f]); };
    var place = function (e) { var q = e.offsetParent, m = q && q !== d.body ? place(q) : new M(); if (q && q !== d.body) { var t = cs(q).transform; if (t !== "none") m = about(m, q, flat(t)); m = m.translate(q.clientLeft, q.clientTop); } return m.translate(e.offsetLeft, e.offsetTop); };
    var hide = function (l, on) { l.forEach(function (e) { if (on) e.style.setProperty("visibility", "hidden", "important"); else e.style.removeProperty("visibility"); }); };
    var all = function (q) { return [].slice.call(d.querySelectorAll(q)); }, shine = all(".wl-sh,.wl-live"), opt = { clip: "viewport", scale: Z, embedFonts: true };
    var pieces = moves.map(function (e) { return { e: e, m: place(e), w: e.offsetWidth, h: e.offsetHeight, blend: cs(e).mixBlendMode, deco: !!e.closest(".wl-deco"), fall: !!e.closest(".wl-fall") }; }).filter(function (p) { return p.w && p.h; });
    // the light over a frame or the year takes the shape of that picture, the light over gold words the shape of the words
    lights = lights.map(function (m) { var e = m.el, sh = e.classList.contains("wl-sh"), of = sh ? e.parentNode.querySelector(":scope>img") : e; return of && e.offsetWidth && cs(e).visibility !== "hidden" ? { l: m, e: of, word: !sh, m: place(of), w: of.offsetWidth, h: of.offsetHeight } : null; }).filter(Boolean);

    // SHEET: a copy of every different piece, upright and still
    var sheet = d.createElement("div"), cells = {}, X = 0, Y = 0, row = 0, W = 860, P = 22;
    sheet.style.cssText = "position:absolute;left:0;top:0;width:" + W + "px;background:none;z-index:99";
    var cell = function (e, pw, ph, mask) {
      var c = cs(e), key = [mask ? "m" : "", e.currentSrc || "", pw, ph, c.clipPath, c.filter, c.backgroundImage.slice(0, 300), c.backgroundColor, c.borderRadius, c.boxShadow, mask && !e.currentSrc ? e.textContent : ""].join("|");
      if (cells[key]) return cells[key];
      if (X + pw + P * 2 > W) { X = 0; Y += row; row = 0; }
      var n = e.cloneNode(true); n.removeAttribute("id"); for (var i = 0; i < c.length; i++) { var k = c[i]; if (!/^(animation|transition|inset|top|left|right|bottom|margin|-webkit-locale)/.test(k)) n.style.setProperty(k, c.getPropertyValue(k)); }
      var set = { position: "absolute", left: X + P + "px", top: Y + P + "px", right: "auto", bottom: "auto", margin: "0", width: pw + "px", height: ph + "px", "box-sizing": "border-box", "max-width": "none", transform: "none", translate: "none", rotate: "none", scale: "none", animation: "none", transition: "none", opacity: "1", visibility: "visible", "mix-blend-mode": "normal" };
      if (mask) { set.filter = "none"; set["clip-path"] = "none"; }
      for (var q in set) n.style.setProperty(q, set[q], "important");
      sheet.appendChild(n); var r = cells[key] = { x: X, y: Y, w: pw + P * 2, h: ph + P * 2 }; X += pw + P * 2; row = Math.max(row, ph + P * 2); return r;
    };
    pieces.forEach(function (p) { p.c = cell(p.e, p.w, p.h); }); lights.forEach(function (p) { p.c = cell(p.e, p.w, p.h, true); });
    sheet.style.height = Y + row + "px";

    var movers = pieces.map(function (p) { return p.e; }), body = all(".wl-body"), back = all(".wl-back,.wl-bg,.wl-deco"), fall = all(".wl-fall");
    all(".wl-name,.wl-hl h2,.wl-from b").forEach(function (e) { e.style.setProperty("animation", "none", "important"); e.style.setProperty("background-position", "30% 0", "important"); });
    var inBody = movers.filter(function (e) { return e.closest(".wl-body"); }), inBack = movers.filter(function (e) { return e.closest(".wl-deco"); });
    hide(body.concat(fall, inBack), true); [].forEach.call(d.querySelectorAll(".wl-body *"), function (e) { if (cs(e).visibility === "visible") e.style.setProperty("visibility", "hidden", "important"), e._v = 1; });
    var A = await w.snapdom.toCanvas(d.body, opt);
    [].forEach.call(d.querySelectorAll(".wl-body *"), function (e) { if (e._v) e.style.removeProperty("visibility"); });
    hide(body, false); hide(back.concat(all(".wl-deco *")), true); hide(inBody.concat(shine), true);
    [d.documentElement, d.body].concat(all(".wl-page,.wl-stage")).forEach(function (e) { e.style.setProperty("background", "none", "important"); });
    var B = await w.snapdom.toCanvas(d.body, opt), C = null;
    if (sheet.firstChild) { d.body.appendChild(sheet); C = await w.snapdom.toCanvas(sheet, { scale: Z, embedFonts: true }); sheet.remove(); }
    // each piece as a small picture of its own: an iPhone is very slow at taking small pieces out of one big sheet again and again
    var cz = C ? C.width / W : Z; for (var ck in cells) { var q = cells[ck], cc = document.createElement("canvas"); cc.width = Math.ceil(q.w * cz); cc.height = Math.ceil(q.h * cz); cc.getContext("2d").drawImage(C, -Math.round(q.x * cz), -Math.round(q.y * cz)); q.pic = cc; }
    if (C) C.width = C.height = 0;
    var tmp = document.createElement("canvas"), tx = tmp.getContext("2d");
    inBody.forEach(function (e) { e.style.removeProperty("visibility"); });

    var put = function (x, p) {
      var c = cs(p.e), o = +c.opacity; if (o < .004) return;
      var m = c.transform === "none" ? p.m : about(p.m, p.e, flat(c.transform));
      x.setTransform(Z * m.a, Z * m.b, Z * m.c, Z * m.d, Z * m.e, Z * m.f); x.globalAlpha = o; x.globalCompositeOperation = p.blend && p.blend !== "normal" ? p.blend : "source-over";
      x.drawImage(p.c.pic, -P, -P, p.c.pic.width / cz, p.c.pic.height / cz);
    };
    var light = function (x, p) {
      var t = p.l.a.effect.getComputedTiming().progress / .55; if (!(t > 0 && t < 1)) return;
      var w2 = p.c.pic.width, h2 = p.c.pic.height, b = Math.max(h2 * .5, w2 * .16), at = -b * 2 + (w2 + b * 4) * t, g;
      if (tmp.width < w2 || tmp.height < h2) { tmp.width = Math.max(tmp.width, w2); tmp.height = Math.max(tmp.height, h2); }
      tx.globalCompositeOperation = "source-over"; tx.clearRect(0, 0, tmp.width, tmp.height);
      g = tx.createLinearGradient(at - b, 0, at + b, b * .5); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.5, "rgba(255,255,255," + (p.word ? .7 : .75) + ")"); g.addColorStop(1, "rgba(255,255,255,0)");
      tx.fillStyle = g; tx.fillRect(0, 0, w2, h2); tx.globalCompositeOperation = "destination-in"; tx.drawImage(p.c.pic, 0, 0);
      // destination-in with a picture clears outside it only where it is drawn
      x.setTransform(Z * p.m.a, Z * p.m.b, Z * p.m.c, Z * p.m.d, Z * p.m.e, Z * p.m.f); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.drawImage(tmp, 0, 0, w2, h2, -P, -P, w2 / cz, h2 / cz);
    };
    // the moving year: one picture of its strip, twice through in a loop. Read as a file, as a picture from the CDN can't go into a video
    var film = d.querySelector(".wl-num.on:not([hidden]) .wl-live"), fm = null; if (film) fm = { m: place(film), w: film.offsetWidth, h: film.offsetHeight, n: +film.dataset.n, pic: await createImageBitmap(await (await fetch(film.firstChild.currentSrc || film.firstChild.src)).blob()) };
    var roll = function (x, k) { if (!fm) return; var h = fm.pic.height / fm.n, f = Math.floor(k * 2 * fm.n / N) % fm.n; x.setTransform(Z * fm.m.a, Z * fm.m.b, Z * fm.m.c, Z * fm.m.d, Z * fm.m.e, Z * fm.m.f); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.drawImage(fm.pic, 0, f * h, fm.pic.width, h, 0, 0, fm.w, fm.h); };
    var plain = function (x, c) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.drawImage(c, 0, 0, VW, VH); };
    return function (x, k) { // picture k of the loop
      L.forEach(function (m) { m.a.currentTime = m.at + m.go * k / N; });
      plain(x, A); pieces.forEach(function (p) { if (p.deco) put(x, p); }); plain(x, B); roll(x, k);
      pieces.forEach(function (p) { if (!p.deco && !p.fall && !p.e.classList.contains("wl-gem")) put(x, p); }); lights.forEach(function (p) { light(x, p); });
      pieces.forEach(function (p) { if (p.e.classList.contains("wl-gem") || p.fall) put(x, p); });
    };
  }
  // onStep(0..1); cancelled() true = stop. Returns a video file (MP4; WebM where a browser can't make MP4)
  window.wishLoop = async function (url, onStep, cancelled) {
    var f = await open(url, 414, 736, false), R = f.contentWindow.__rec, enc = null, at = function (p) { if (onStep) onStep(p); };
    try {
      at(.03); R.started = true; for (var i = 0; i < 120; i++) R.step(200); // past every entrance, with all the endless movements running
      R.capturing = true; // the copier uses the real clock from here on; the letter moves only as set above
      var draw = await scene(f), o = document.createElement("canvas"), x = o.getContext("2d", { alpha: false }); o.width = VW; o.height = VH; at(.2);
      enc = await encoder() || recorder(o);
      for (var k = 0; k < N; k++) {
        if (cancelled && cancelled()) return null;
        draw(x, k); await enc.add(o, k); if (k % 4 === 3) { at(.2 + .8 * (k + 1) / N); await wait(0); }
      }
      return await enc.end();
    } finally { f.remove(); if (enc && enc.close) enc.close(); }
  };
  // H.264 made by the phone's own encoder, put into an MP4 by mp4() below; null where the browser has none
  async function encoder() {
    if (!window.VideoEncoder || !window.VideoFrame) return null;
    var cfg = null, list = ["avc1.42001f", "avc1.4d001f", "avc1.640028"]; // the simplest first: Safari takes the other two but never finishes them
   
    for (var i = 0; i < list.length && !cfg; i++) { var c = { codec: list[i], width: VW, height: VH, bitrate: 5e6, framerate: FPS, latencyMode: "realtime", avc: { format: "avc" } }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) cfg = c; } catch (e) {} }
    if (!cfg) return null;
    var got = [], avcc = null, bad = null, v = new VideoEncoder({ error: function (e) { bad = e; }, output: function (c, m) { var b = new Uint8Array(c.byteLength); c.copyTo(b); got.push({ b: b, key: c.type === "key" }); if (m && m.decoderConfig && m.decoderConfig.description) { var q = m.decoderConfig.description; avcc = new Uint8Array(q.buffer ? q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength) : q.slice(0)); } } });
    v.configure(cfg);
    return {
      add: async function (c, k) { if (bad) throw bad; var fr = new VideoFrame(c, { timestamp: Math.round(k * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); v.encode(fr, { keyFrame: k % FPS === 0 }); fr.close(); for (var t = 0; v.encodeQueueSize > 4 && !bad; t++) { if (t > 2500) throw new Error("encoder stopped"); await wait(4); } },
      end: async function () { await v.flush(); if (bad) throw bad; if (!avcc || !got.length) throw new Error("no video"); return new Blob([mp4(got, avcc)], { type: "video/mp4" }); },
      close: function () { try { v.close(); } catch (e) {} },
    };
  }
  // older browsers: the pictures are kept, then played once into a recorder
  function recorder(o) {
    var pics = []; if (!window.MediaRecorder || !o.captureStream) throw new Error("no video encoder");
    return {
      add: async function (c) { pics.push(await new Promise(function (ok) { c.toBlob(ok, "image/jpeg", .93); })); },
      end: async function () {
        var type = ["video/mp4", "video/webm;codecs=vp9", "video/webm"].find(function (t) { return MediaRecorder.isTypeSupported(t); }), im = await Promise.all(pics.map(function (b) { return createImageBitmap(b); })), x = o.getContext("2d"), parts = [];
        x.drawImage(im[0], 0, 0); var r = new MediaRecorder(o.captureStream(FPS), { mimeType: type, videoBitsPerSecond: 5e6 }), over = new Promise(function (ok) { r.onstop = ok; }); r.ondataavailable = function (e) { if (e.data.size) parts.push(e.data); }; r.start();
        var t0 = performance.now(); await new Promise(function (ok) { (function go() { var k = Math.floor((performance.now() - t0) / 1000 * FPS); if (k >= im.length) return ok(); x.drawImage(im[k], 0, 0); requestAnimationFrame(go); })(); });
        r.stop(); await over; return new Blob(parts, { type: type.split(";")[0] });
      },
    };
  }
  // the smallest MP4 file: one H.264 track, every picture equally long. s = [{ b: bytes, key }], avcc = the encoder's settings
  function mp4(s, avcc) {
    var join = function (l) { var n = 0, o; l.forEach(function (a) { n += a.length; }); o = new Uint8Array(n); n = 0; l.forEach(function (a) { o.set(a, n); n += a.length; }); return o; };
    var u32 = function () { var o = []; [].forEach.call(arguments, function (v) { o.push(v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255); }); return o; }, u16 = function () { var o = []; [].forEach.call(arguments, function (v) { o.push(v >> 8 & 255, v & 255); }); return o; };
    var str = function (t) { return t.split("").map(function (c) { return c.charCodeAt(0); }); };
    var box = function (t) { var p = join([].slice.call(arguments, 1)); return join([u32(p.length + 8), str(t), p]); };
    var TS = FPS * 1000, D = 1000, dur = s.length * D, unit = u32(65536, 0, 0, 0, 65536, 0, 0, 0, 1073741824), z = function (n) { return new Uint8Array(n); };
    var keys = []; s.forEach(function (c, i) { if (c.key) keys.push(i + 1); });
    var avc1 = box("avc1", z(6), u16(1), z(16), u16(VW, VH), u32(4718592, 4718592, 0), u16(1), z(32), u16(24, 65535), box("avcC", avcc));
    var moov = function (off) {
      var stbl = box("stbl", box("stsd", u32(0, 1), avc1), box("stts", u32(0, 1, s.length, D)), box("stss", u32(0, keys.length), u32.apply(null, keys)), box("stsc", u32(0, 1, 1, s.length, 1)), box("stsz", u32(0, 0, s.length), u32.apply(null, s.map(function (c) { return c.b.length; }))), box("stco", u32(0, 1, off)));
      var minf = box("minf", box("vmhd", u32(1), z(8)), box("dinf", box("dref", u32(0, 1), box("url ", u32(1)))), stbl);
      var mdia = box("mdia", box("mdhd", u32(0, 0, 0, TS, dur), u16(21956, 0)), box("hdlr", u32(0, 0), str("vide"), z(12), str("Video"), z(1)), minf);
      return box("moov", box("mvhd", u32(0, 0, 0, TS, dur, 65536), u16(256), z(10), unit, z(24), u32(2)), box("trak", box("tkhd", u32(3, 0, 0, 1, 0, dur), z(16), unit, u32(VW * 65536, VH * 65536)), mdia));
    };
    var ftyp = box("ftyp", str("isom"), u32(512), str("isomiso2avc1mp41")), head = moov(0).length;
    return join([ftyp, moov(ftyp.length + head + 8), box("mdat", join(s.map(function (c) { return c.b; })))]);
  }

  // ---- saving the finished file: the share sheet on an iPhone (it has Save Image), a download elsewhere. Android's share sheet has no
  // "save to the gallery" (owner 2026-12-30): there the file is downloaded, which the Gallery shows too. An app's own small browser
  // (Facebook, Messenger ...) can't download a file made on the page: it is shared when it can be, else the page is opened in Chrome ----
  var UA = navigator.userAgent, DROID = /Android/i.test(UA), INAPP = DROID && /; wv\)|FBAN|FBAV|FB_IAB|Instagram|Line\//i.test(UA), KM = document.documentElement.lang !== "en";
  function sharable(f) { return !!(f && matchMedia("(pointer:coarse)").matches && navigator.canShare && navigator.canShare({ files: [f] })); }
  function note(html) {
    var o = document.getElementById("wpNote"), n = document.createElement("div"); if (o) o.remove(); n.id = "wpNote"; n.setAttribute("role", "status"); n.innerHTML = html;
    n.style.cssText = "position:fixed;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top));margin:auto;max-width:440px;z-index:2147483000;padding:14px 16px;border-radius:14px;background:#14532d;color:#fff;font:600 16px/1.6 'Kantumruy Pro',Battambang,system-ui,sans-serif;text-align:center;box-shadow:0 8px 28px rgba(0,0,0,.4)";
    (document.querySelector("dialog[open]") || document.body).appendChild(n); setTimeout(function () { n.remove(); }, n.querySelector("a") ? 20000 : 7000);
  }
  function give(blob, name) {
    var file = null; try { file = new File([blob], name, { type: blob.type }); } catch (e) {}
    if ((!DROID || INAPP) && sharable(file)) return navigator.share({ files: [file] }).catch(function (e) { if (e.name !== "AbortError") down(blob, name); });
    if (INAPP) return note((KM ? "កម្មវិធីនេះមិនអាចរក្សាទុករូបបានទេ។ សូមបើកក្នុង Chrome រួចចុចម្តងទៀត។" : "This app can't save files. Please open the page in Chrome and press Save again.") + '<br><a style="display:inline-block;margin-top:8px;padding:9px 20px;border-radius:12px;background:#fff;color:#14532d;text-decoration:none" href="intent://' + location.host + location.pathname + location.search.replace(/"/g, "%22") + '#Intent;scheme=https;package=com.android.chrome;end">' + (KM ? "បើកក្នុង Chrome" : "Open in Chrome") + "</a>");
    down(blob, name);
    if (DROID) note(KM ? "✓ បានរក្សាទុក។ សូមមើលក្នុង Gallery → Download" : "✓ Saved. Look in Gallery → Download");
  }
  function down(blob, name) { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); }

  window.wishGive = give; window.wishDown = down; // the dashboard's Download button (wish-save.js)

  // ---- the preview: the finished picture is shown first, in the shape chosen on top, then saved. Also on the letter's page in the dashboard.
  // o: url (null = this page), name (of the file), shapes, start, back (the button to return to), video (address of the video choices), share (the letter's Share button)
  var PCSS = ".wpv{border:0;padding:0;margin:auto auto 0;width:min(460px,100%);max-width:none;max-height:96dvh;overflow:auto;border-radius:20px 20px 0 0;background:#fff;color:#1d1d22;font:400 15px/1.6 'Kantumruy Pro',Battambang,system-ui,sans-serif;text-align:center}@media(min-width:600px){.wpv{margin:auto;border-radius:20px}}.wpv::backdrop{background:rgba(0,0,0,.6)}.wpv *{box-sizing:border-box}.wpv .in{padding:14px 16px calc(16px + env(safe-area-inset-bottom))}.wpv h2{margin:0 44px 12px;font:600 17px/1.6 inherit;font-family:inherit;color:inherit}.wpv .x{position:absolute;right:6px;top:6px;width:44px;height:44px;border:0;background:none;font-size:26px;line-height:1;color:#666;cursor:pointer}"
    + ".wpv .tb{display:flex;gap:6px;margin:0 0 12px}.wpv .tb button{flex:1 1 0;min-width:0;min-height:48px;padding:4px;border:1px solid #dcdce2;border-radius:12px;background:#fff;color:#55555e;font:600 14px/1.35 inherit;font-family:inherit;cursor:pointer}.wpv .tb small{display:block;font-weight:400;font-size:12px}.wpv .tb [aria-pressed=true]{border-color:#1877f2;background:#eaf2fe;color:#0b57c2}"
    + ".wpv .pv{display:grid;place-items:center;height:min(54dvh,540px);border-radius:14px;background:#eeeef2;padding:10px;overflow:hidden}.wpv .pv img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;border-radius:6px;box-shadow:0 4px 18px rgba(0,0,0,.25);min-height:0}.wpv .pv p{margin:0;color:#55555e}.wpv .pv p.er{color:#b3261e}.wpv .sp{display:block;width:34px;height:34px;margin:0 auto 10px;border-radius:50%;border:3px solid #cfcfd8;border-top-color:#1877f2;animation:wpv .9s linear infinite}@keyframes wpv{to{transform:rotate(360deg)}}"
    + ".wpv .go,.wpv .sh{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:50px;margin-top:12px;border:0;border-radius:14px;background:#1877f2;color:#fff;font:600 16px/1.4 inherit;font-family:inherit;text-decoration:none;cursor:pointer}.wpv .go:disabled{opacity:.5}.wpv .sh[hidden]{display:none}.wpv .sh{margin-top:8px;background:#eeeef2;color:#1d1d22}.wpv :focus-visible{outline:3px solid #1877f2;outline-offset:2px}";
  window.wishPreview = function (o) {
    var km = document.documentElement.lang !== "en", L = function (k, e) { return km ? k : e; }, d = document.createElement("dialog"), made = {}, urls = [], cur = null, open = true, line = Promise.resolve();
    var NAMES = { wide: [L("ផ្តេក", "Wide"), "16:9"], portrait: [L("ធម្មតា", "Normal"), "2:3"], story: ["Story", "9:16"], post: [L("ផុស", "Post"), "4:5"] };
    if (!document.getElementById("wpvCss")) { var st = document.createElement("style"); st.id = "wpvCss"; st.textContent = PCSS; document.head.append(st); }
    d.className = "wpv"; d.setAttribute("aria-label", L("មើលរូបភាពមុនរក្សាទុក", "See the picture before saving"));
    d.innerHTML = '<div class="in"><h2>' + L("រូបភាពនឹងចេញដូចនេះ", "Your picture will look like this") + '</h2><button type="button" class="x" data-x aria-label="' + L("បិទ", "Close") + '">\u00d7</button><div class="tb">' + o.shapes.map(function (k) { return '<button type="button" data-m="' + k + '" aria-pressed="false">' + NAMES[k][0] + "<small>" + NAMES[k][1] + "</small></button>"; }).join("")
      + '</div><div class="pv" role="status"></div><button type="button" class="go" data-go disabled>' + L("រក្សាទុករូបភាព", "Save the picture") + "</button>" + (DROID && !INAPP && navigator.canShare ? '<button type="button" class="sh" data-ps hidden>' + L("ចែករំលែករូបភាព", "Share the picture") + "</button>" : "") + (o.share ? '<button type="button" class="sh" data-s>' + L("ចែករំលែកតំណពេញ", "Share the full link") + "</button>" : "") + (o.sound ? '<button type="button" class="sh" data-snd>' + L("ទាញយកវីដេអូ មានសំឡេង", "Download video with sound") + "</button>" : "") + (o.video ? '<a class="sh" target="_top" href="' + o.video + '">' + L("ទាញយកវីដេអូ", "Download a video") + "</a>" : "") + "</div>";
    var pv = d.querySelector(".pv"), go = d.querySelector("[data-go]");
    // one at a time; a picture already made is shown at once
    function pic(k) { if (!made[k]) { made[k] = line.then(function () { if (!open) throw 0; return window.wishPng(o.url, k); }).then(function (b) { if (!b) throw new Error("no picture"); var u = URL.createObjectURL(b); urls.push(u); return { b: b, u: u }; }); line = made[k].catch(function () { delete made[k]; }); } return made[k]; }
    function show(k) {
      cur = k; go.disabled = true; d.querySelectorAll("[data-m]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.m === k ? "true" : "false"); });
      pv.innerHTML = '<p><i class="sp"></i>' + L("កំពុងធ្វើរូបភាព...", "Making the picture...") + "</p>";
      pic(k).then(function (r) { if (!open || cur !== k) return; var im = new Image(); im.alt = L("រូបភាពដែលនឹងរក្សាទុក", "The picture that will be saved"); im.src = r.u; pv.replaceChildren(im); go.disabled = false; var nm = o.name + (k === "story" ? "" : "-" + k) + (r.b.type === "image/jpeg" ? ".jpg" : ".png"); go.onclick = function () { window.wishGive(r.b, nm); };
        var ps = d.querySelector("[data-ps]"); if (ps) { var f = new File([r.b], nm, { type: r.b.type }); ps.hidden = !sharable(f); ps.onclick = function () { navigator.share({ files: [f] }).catch(function () {}); }; } },
        function (e) { if (!open || cur !== k) return; console.error(e); pv.innerHTML = '<p class="er">' + L("មិនអាចធ្វើរូបភាពបានទេ។ ចុចទំហំខាងលើ ដើម្បីសាកម្តងទៀត។", "Could not make the picture. Press a size above to try again.") + "</p>"; });
    }
    d.addEventListener("click", function (e) {
      e.stopPropagation(); if (e.target === d || e.target.closest("[data-x]")) return d.close(); var b = e.target.closest("[data-m]"); if (b) return show(b.dataset.m);
      if (e.target.closest("[data-s]")) { d.close(); o.share.click(); }
      if (e.target.closest("[data-snd]")) { d.close(); o.sound(); }
    });
    d.addEventListener("close", function () { open = false; d.remove(); setTimeout(function () { urls.forEach(function (u) { URL.revokeObjectURL(u); }); }, 60000); if (o.back) o.back.focus(); });
    document.body.append(d); if (d.showModal) d.showModal(); else d.setAttribute("open", ""); show(o.start || o.shapes[0]);
  };

  // ---- the letter's own page: Save button, then picture or video ----
  var sv = document.querySelector(".wl-sv"); if (!sv) return;
  var shr = document.querySelector(".wl-shr"); if (new URLSearchParams(location.search).get("embed") === "1") { sv.hidden = true; if (shr) shr.hidden = true; return; }
  var km = document.documentElement.lang !== "en", L = function (k, e) { return km ? k : e; }, sheet = null, run = 0;
  function shut() { run++; if (sheet) { var m = sheet.querySelector("video,img"); if (m) URL.revokeObjectURL(m.src); sheet.remove(); } sheet = null; sv.focus(); }
  function show(html) {
    if (!sheet) { sheet = document.createElement("div"); sheet.className = "wl-sheet"; sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true"); sheet.setAttribute("aria-label", L("រក្សាទុក", "Save")); sheet.addEventListener("click", function (e) { if (e.target === sheet || e.target.closest("[data-x]")) return shut(); var b = e.target.closest("[data-m]"); if (b) make(b.dataset.m); }); document.body.appendChild(sheet); }
    sheet.innerHTML = '<div class="wl-box"><button type="button" class="wl-x" data-x aria-label="' + L("បិទ", "Close") + '">×</button>' + html + "</div>"; var f = sheet.querySelector("[data-m],[data-go],[data-x]"); if (f) f.focus();
  }
  var ic = function (k) { var t = document.getElementById("wlIc"); return t ? (t.content.querySelector('[data-k="' + k + '"]') || {}).innerHTML || "" : ""; };
  var PIC = ["story", "portrait", "post"]; /* 9:16 first (owner 2026-12-31) */ if (document.body.classList.contains("has-doc")) PIC.unshift("wide"); // a letter beside the wish
  // the owner connects Telegram once before downloading; then the choices open by themselves
  var poll = 0;
  function tg() {
    show("<h3>" + L("ភ្ជាប់ Telegram ដើម្បីទាញយក", "Connect Telegram to download") + '</h3><p role="status">' + L("ចុចប៊ូតុង រួចចុច «Start» ក្នុង Telegram។", 'Press the button, then "Start" in Telegram.') + '</p><a class="wl-go" data-go style="text-decoration:none" target="_blank" rel="noopener" href="/dashboard/telegram/connect">' + ic("send") + " " + L("ភ្ជាប់ Telegram", "Connect Telegram") + "</a>");
    clearInterval(poll); poll = setInterval(function () { if (!sheet) return clearInterval(poll); fetch("/dashboard/telegram/status", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { if (!j.connected || !sv.dataset.tg) return; clearInterval(poll); delete sv.dataset.tg; if (sheet) ask(); }).catch(function () {}); }, 2500);
  }
  // the pictures themselves, big, before anything is saved (owner 2026-12-29)
  function ask() {
    if (sv.dataset.tg) return tg();
    if (sheet) { sheet.remove(); sheet = null; }
    window.wishPreview({ url: null, name: "k-invitation-" + (sv.dataset.name || "wish"), shapes: PIC, back: sv, video: sv.dataset.video, share: shr });
  }
  sv.addEventListener("click", function (e) { e.stopPropagation(); ask(); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && sheet) shut(); });
  // Share: the phone's own share sheet with the letter's link; elsewhere the link is copied
  if (shr) shr.addEventListener("click", async function (e) {
    e.stopPropagation(); var u = shr.dataset.url, ok = false;
    if (navigator.share) { try { await navigator.share({ url: u }); return; } catch (x) { if (x.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(u); ok = true; } catch (x) {}
    show("<h3>" + (ok ? L("បានចម្លងតំណ", "Link copied") : L("តំណរបស់សារ", "The letter's link")) + '</h3><p style="overflow-wrap:anywhere;user-select:all">' + u.replace(/[&<>"]/g, "") + "</p>");
  });
})();
