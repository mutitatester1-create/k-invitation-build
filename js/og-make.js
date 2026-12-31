// Draws the invitation's link preview picture (1200x630) in the owner's browser and sends it to the server
// (see src/og.js). Runs quietly on the event's dashboard pages, only when something shown in it changed.
// The picture follows the invitation's own template: Sealed Letter shows the open envelope with the letter
// rising out of it and the gold flower seal; other templates use their colours, fonts, paper texture,
// corner / flower pictures, monogram frame and gold foil names.
(function () {
  var me = document.currentScript, id = me && me.getAttribute("data-ev");
  if (!window.fetch || !document.fonts) return;
  // Admin > Templates > Link pictures draws samples and redoes pictures with the same code: window.__ogDraw(data) gives a JPEG blob
  window.__ogDraw = draw;
  var base = (me && me.getAttribute("data-base")) || "/dashboard/events/" + id; // data-base: a letter made without an account (/wish)

  function later(fn) { (window.requestIdleCallback || function (f) { setTimeout(f, 1200); })(fn, { timeout: 4000 }); }
  // the mark after the invitation's links (src/og.js mark): Telegram then sees a new address and shows the current picture. Only on this
  // page's Telegram buttons, again when a new picture is made; the guests' own Telegram buttons take it from data-tg-mark (app.js).
  function links(mark) {
    var slug = me.getAttribute("data-slug"); if (!slug || typeof mark !== "string") return;
    document.documentElement.setAttribute("data-tg-mark", mark);
    var P = "i/" + slug + "|i/" + slug + "/[a-z0-9]+|g/[a-z0-9]{4,16}";
    var coded = new RegExp("(" + encodeURIComponent(location.host).replace(/[.]/g, "\\.") + "%2F(?:" + P.replace(/\//g, "%2F") + "))(?:%3Fv%3D[a-z0-9]+)?(?=&|%0A|%20|$)", "g");
    document.querySelectorAll('a[href^="https://t.me/share/"]').forEach(function (e) {
      var v = e.getAttribute("href"), w = v.replace(coded, function (m, a) { return a + encodeURIComponent(mark); }); if (w !== v) e.setAttribute("href", w);
    });
  }
  if (id) links(me.getAttribute("data-mark"));
  window.__ogCheck = check; // after an edit on the letter's own page (wish-edit.js)
  if (id) later(check);
  // one at a time: a change saved while a picture is being drawn is drawn after it, so an older one never arrives last
  var going = null, again = false;
  function check() {
    if (going) { again = true; return going; }
    return (going = once().then(function next() { if (again) { again = false; return once().then(next); } going = null; }));
  }
  function once() {
    return fetch(base + "/og-data", { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.need) return;
      var key = "og-made-" + id + "-" + j.data.stamp, tries = 0;
      try { tries = +sessionStorage.getItem(key) || 0; if (tries >= 3) return; sessionStorage.setItem(key, tries + 1); } catch (e) {}
      return draw(j.data).then(function (blob) {
        // a font or the photo did not arrive (slow line): try again on the next page rather than keep a wrong picture
        if (!blob || (j.data.missing && j.data.missing.length && tries < 2)) return;
        try { sessionStorage.setItem(key, 3); } catch (e) {}
        return fetch(base + "/og-image?stamp=" + encodeURIComponent(j.data.stamp), { method: "POST", credentials: "same-origin", headers: { "Content-Type": "image/jpeg" }, body: blob }).then(function (r) { return r.json(); }).then(function (r) { links(r.mark); });
      });
    }).catch(function () {});
  }

  function loadFonts(d) {
    var ready = Promise.resolve();
    if (!document.querySelector('link[href^="/fonts/fonts.css"]')) {
      ready = new Promise(function (ok) {
        var l = document.createElement("link"); l.rel = "stylesheet"; l.href = d.fontsHref; l.onload = l.onerror = ok; document.head.appendChild(l);
      });
    }
    var text = [d.headline, d.name1, d.name2, d.amp, d.date, d.time, d.venue, d.invite, d.mono, d.kicker, "&"].concat(d.wish ? [d.wish.sub, d.wish.pos, d.wish.deal, d.wish.lead, d.wish.from] : []).join(" ");
    return ready.then(function () {
      return Promise.all([d.fonts.heading, d.fonts.body, d.fonts.latin, "Cormorant Garamond"].concat(d.wish ? ["Moulpali"] : []).map(function (f) {
        return document.fonts.load('400 40px "' + f + '"', text).catch(function () { return null; });
      })).then(function (r) { return !!(r[0] && r[0].length && r[1]); }); // false: the invitation's own letters did not load
    });
  }
  function loadImg(src) {
    return new Promise(function (ok) {
      if (!src) return ok(null);
      var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = src;
    });
  }

  function draw(d0) {
    var A = d0.adj || {}, d = Object.assign({}, d0, { pal: Object.assign({}, d0.pal) }), deco = d.deco || {}; // A: changes made in Admin > Thumbnail
    ["bg", "paper", "primary", "accent", "ink", "muted"].forEach(function (k) { if (A[k]) d.pal[k] = A[k]; });
    if (A.nophoto) d.photo = "";
    d.A = { head: pc(A.head), name: pc(A.name), info: pc(A.info), y: A.y || 0, corner: pc(A.corner), florals: pc(A.florals), pw: pc(A.pw, 42), zoom: pc(A.zoom), right: A.side === "right", nomono: !!A.nomono };
    var pos = d.photoPos || [50, 22]; d.pos = [A.px === undefined ? pos[0] : A.px, A.py === undefined ? pos[1] : A.py];
    return Promise.all([loadFonts(d), loadImg(d.layout === "letter" ? "" : d.photo), loadImg(d.grain), loadImg(d.wish ? "/img/wish/wc/corner_017.webp" : deco.corner), loadImg(d.wish ? d.wish.bg : deco.florals), loadImg(d.wish ? d.wish.frame.src : deco.frame), loadImg(d.wish && !d.photo ? d.wish.art : "")].concat(d.wish ? [d.wish.light ? "/img/wish/kny/pat-brown.svg" : "/img/wish/kny/pat-gold.svg", d.wish.div == null ? "/img/wish/wc/decor_308.webp" : d.wish.div, d.wish.ny ? "/img/wish/kny/fw-gold.webp" : "", "/img/icon.svg"].map(loadImg) : [])).then(function (r) {
      d0.missing = [r[0] ? "" : "font", d.photo && d.layout !== "letter" && !r[1] ? "photo" : ""].filter(Boolean);
      var c = document.createElement("canvas"); c.width = d.w; c.height = d.h;
      var x = c.getContext("2d");
      var art = { photo: r[1], grain: r[2], corner: r[3], florals: r[4], frame: r[5], art: r[6], pat: r[7], div: r[8], fw: r[9], logo: r[10] };
      if (d.wish && !r[5]) d0.missing.push("photo"); // the gold frame did not arrive
      (d.wish ? drawWish : d.layout === "letter" ? drawLetter : drawCard)(x, d, art);
      // under 280 KB: Messenger on a phone and WhatsApp may leave out a heavier picture
      return [0.88, 0.8, 0.72, 0.62, 0.5].reduce(function (p, q) { return p.then(function (b) { return b && b.size <= 280000 ? b : new Promise(function (ok) { c.toBlob(ok, "image/jpeg", q); }); }); }, Promise.resolve(null));
    });
  }

  // ---------------------------------------------------------------- helpers
  function pc(v, same) { return (v === undefined ? same || 100 : v) / 100; }
  var fam = function (f, fb) { return '"' + f + '", ' + (fb || "serif"); };
  // Where the letters really are: some phones (browsers inside apps) say Khmer text is 0 wide, so centred text started at the
  // middle and long lines ran out of the card. The text is drawn on a spare canvas and its painted pixels are measured.
  var spare = null;
  // a name typed អុឹង keeps its sign below the letter: these fonts draw it there for ៊, the others for ៉ (src/kmfix.js)
  function own(t, font) { return /Khmer OS|Kdam Thmor Pro|Kantumruy Pro|Noto (Serif|Sans) Khmer/.test(font) ? String(t).replace(/\u17a2\u17c9(?=[\u17b7-\u17ba\u17be])/g, "\u17a2\u17ca") : t; }
  function ink(t, font, spacing) {
    var S = 40, W = 2600, H = 130;
    try {
      if (!spare) { spare = document.createElement("canvas"); spare.width = W; spare.height = H; }
      var c = spare.getContext("2d", { willReadFrequently: true });
      c.clearRect(0, 0, W, H); c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#000"; if ("letterSpacing" in c) c.letterSpacing = spacing ? spacing * S + "px" : "0px";
      c.font = font.replace("#", S); c.fillText(t, 20, H / 2);
      var p = c.getImageData(0, 0, W, H).data, a = W, b = -1;
      for (var yy = 0; yy < H; yy += 2) for (var xx = 0; xx < W; xx++) if (p[(yy * W + xx) * 4 + 3] > 100) { if (xx < a) a = xx; if (xx > b) b = xx; }
      if (b >= a) return { l: (a - 20) / S, w: (b - a + 1) / S };
    } catch (e) {}
    return null;
  }
  // one centred line, as large as fits; spacing: space between letters, as a part of the letter size
  function text(x, t, font, size, min, color, cx, y, maxW, spacing, paint) { // paint(x, t, left, y, size): draws the line itself (3D gold)
    t = own(t, font);
    if (!t) return;
    if (color && color.stops) { var foil = color; color = foil.stops[1][1]; paint = function (x, t, lx, y, size) { shaded(x, t, lx, y, size, foil.stops, foil.y0 - y, foil.y1 - y); }; }
    var m = ink(t, font, spacing);
    x.save(); x.fillStyle = color;
    if (m) {
      size = Math.min(size, maxW / m.w); x.font = font.replace("#", size.toFixed(1)); if (spacing && "letterSpacing" in x) x.letterSpacing = spacing * size + "px";
      x.textAlign = "left"; if (paint) paint(x, t, cx - (m.l + m.w / 2) * size, y, size, m.w * size); else x.fillText(t, cx - (m.l + m.w / 2) * size, y);
    } else {
      do { x.font = font.replace("#", size); size -= 2; } while (x.measureText(t).width > maxW && size > min);
      x.textAlign = "center"; if (paint) paint(x, t, cx, y, size, Math.min(maxW, x.measureText(t).width)); else x.fillText(t, cx, y);
    }
    x.restore();
  }
  // paper texture laid over an area (same picture as the invitation's paper)
  function grain(x, g, rx, ry, rw, rh, dark) {
    if (!g) return;
    x.save(); x.beginPath(); x.rect(rx, ry, rw, rh); x.clip();
    x.globalAlpha = dark ? 0.35 : 0.5; x.globalCompositeOperation = dark ? "soft-light" : "multiply";
    for (var ty = ry; ty < ry + rh; ty += 320) for (var tx = rx; tx < rx + rw; tx += 320) x.drawImage(g, tx, ty, 320, 320);
    x.restore();
  }
  function background(x, d, art) {
    var W = d.w, H = d.h, P = d.pal;
    x.fillStyle = P.bg; x.fillRect(0, 0, W, H);
    var g = x.createRadialGradient(W / 2, -160, 60, W / 2, -160, 950);
    g.addColorStop(0, "rgba(255,255,255,.2)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    var v = x.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.75);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.18)");
    x.fillStyle = v; x.fillRect(0, 0, W, H);
    grain(x, art.grain, 0, 0, W, H, d.dark);
  }
  // thin double line with rounded notched corners, like the Sealed Letter cards
  function notchedFrame(x, rx, ry, rw, rh, color) {
    function path(o, r) {
      var a = rx + o, b = ry + o, w = rw - 2 * o, h = rh - 2 * o;
      x.beginPath();
      x.moveTo(a + r, b); x.lineTo(a + w - r, b); x.arc(a + w, b, r, Math.PI, Math.PI / 2, true);
      x.lineTo(a + w, b + h - r); x.arc(a + w, b + h, r, -Math.PI / 2, Math.PI, true);
      x.lineTo(a + r, b + h); x.arc(a, b + h, r, 0, -Math.PI / 2, true);
      x.lineTo(a, b + r); x.arc(a, b, r, Math.PI / 2, 0, true);
      x.stroke();
    }
    x.strokeStyle = color; x.lineWidth = 1.6; path(12, 11); x.lineWidth = 1; x.globalAlpha = 0.8; path(17, 11); x.globalAlpha = 1;
  }
  function ovalMono(x, cx, cy, rx, ry, color, inkCol, mono, latin) {
    x.strokeStyle = color; x.lineWidth = 1.6; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.stroke();
    x.lineWidth = 1; x.globalAlpha = 0.75; x.beginPath(); x.ellipse(cx, cy, rx - 6, ry - 6, 0, 0, Math.PI * 2); x.stroke(); x.globalAlpha = 1;
    if (mono) text(x, mono, "400 #px " + fam(latin), Math.round(ry * 0.78), 12, inkCol, cx, cy + 2, rx * 1.5);
  }
  // flat gold flower seal with the couple's initials (same as the invitation's seal)
  function flowerSeal(x, cx, cy, size, mono, latin) {
    var s = size / 100;
    x.save(); x.translate(cx - 50 * s, cy - 50 * s); x.scale(s, s);
    x.shadowColor = "rgba(60,40,10,.3)"; x.shadowBlur = 6; x.shadowOffsetY = 3;
    function petal(n, rot, color, tip, w) {
      x.fillStyle = color;
      for (var i = 0; i < n; i++) {
        x.save(); x.translate(50, 50); x.rotate((rot + i * 360 / n) * Math.PI / 180); x.translate(-50, -50);
        x.beginPath(); x.moveTo(50, 50); x.bezierCurveTo(50 - w, 37, 50 - w + 2, tip + 2, 50, tip); x.bezierCurveTo(50 + w - 2, tip + 2, 50 + w, 37, 50, 50); x.fill();
        x.restore();
      }
    }
    petal(8, 0, "#c49a3c", 3, 17); x.shadowColor = "transparent";
    petal(8, 22.5, "#e3c27a", 14, 12);
    x.fillStyle = "#9c7426"; x.beginPath(); x.arc(50, 50, 21, 0, Math.PI * 2); x.fill();
    x.strokeStyle = "#fbefd2"; x.lineWidth = 1; x.globalAlpha = 0.85; x.beginPath(); x.arc(50, 50, 17.5, 0, Math.PI * 2); x.stroke(); x.globalAlpha = 1;
    if (mono) { x.textBaseline = "middle"; text(x, mono, "400 #px " + fam(latin), 17, 8, "#fff6df", 50, 51, 30); }
    x.restore();
  }
  function fallingPetals(x, color) { // a few petals, like the invitation's effect
    var pts = [[90, 120, .4], [210, 470, -.6], [150, 300, 1.1], [1060, 140, .8], [1120, 420, -.3], [980, 560, .5], [280, 70, -1], [930, 300, 1.4]];
    x.fillStyle = color;
    pts.forEach(function (p) { x.save(); x.translate(p[0], p[1]); x.rotate(p[2]); x.beginPath(); x.ellipse(0, 0, 6, 10, 0, 0, Math.PI * 2); x.fill(); x.restore(); });
  }

  // ---------------------------------------------------------------- Sealed Letter: open envelope, letter rising out
  function drawLetter(x, d, art) {
    var W = d.w, P = d.pal, ENV = "#f4ece0", ENV2 = "#e9dfcf", line = "rgba(138,106,74,.35)";
    background(x, d, art);
    fallingPetals(x, d.dark ? "rgba(255,255,255,.55)" : "rgba(150,90,90,.35)");
    x.textAlign = "center"; x.textBaseline = "middle";
    var ex = 330, ew = 540, ey = 372, eh = 300, cx = W / 2;
    // envelope back and the open flap behind the letter
    x.save(); x.shadowColor = "rgba(0,0,0,.35)"; x.shadowBlur = 34; x.shadowOffsetY = 16;
    x.fillStyle = ENV2; x.fillRect(ex, ey, ew, eh); x.restore();
    x.fillStyle = ENV; x.strokeStyle = line; x.lineWidth = 1;
    x.beginPath(); x.moveTo(ex, ey); x.lineTo(cx, ey - 170); x.lineTo(ex + ew, ey); x.closePath(); x.fill(); x.stroke();
    // the letter: the invitation's paper with the notched double frame
    var lx = 372, lw = 456, ly = 22, lh = 560;
    x.save(); x.shadowColor = "rgba(0,0,0,.28)"; x.shadowBlur = 18; x.shadowOffsetY = 6;
    x.fillStyle = P.paper; x.fillRect(lx, ly, lw, lh); x.restore();
    grain(x, art.grain, lx, ly, lw, lh, d.dark);
    notchedFrame(x, lx, ly, lw, lh, P.accent);
    var mw = lw - 90;
    if (d.kicker) text(x, d.kicker.toUpperCase(), "600 #px " + fam("Cormorant Garamond"), 13, 9, P.muted, cx, ly + 52, mw, 0.3);
    text(x, d.headline, "400 #px " + fam(d.fonts.heading), 34 * d.A.head, 20, P.primary, cx, ly + 100, mw);
    if (!d.A.nomono) ovalMono(x, cx, ly + 192, 46, 58, P.accent, P.primary, d.mono, d.fonts.latin);
    var names = d.name2 ? d.name1 + "  &  " + d.name2 : d.name1;
    text(x, names, "400 #px " + fam(d.lang === "km" ? d.fonts.heading : d.fonts.latin), 40 * d.A.name, 20, P.primary, cx, ly + 290, mw);
    text(x, [d.date, d.time].filter(Boolean).join(" · "), "400 #px " + fam(d.fonts.body, "sans-serif"), 21 * d.A.info, 13, P.ink, cx, ly + 338, mw);
    // the envelope's front pocket covers the lower part of the letter
    x.fillStyle = ENV; x.strokeStyle = line;
    x.beginPath(); x.moveTo(ex, ey); x.lineTo(cx - 4, ey + 128); x.lineTo(ex, ey + eh); x.closePath(); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(ex + ew, ey); x.lineTo(cx + 4, ey + 128); x.lineTo(ex + ew, ey + eh); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = "#ece2d2";
    x.beginPath(); x.moveTo(ex, ey + eh); x.lineTo(cx, ey + 112); x.lineTo(ex + ew, ey + eh); x.closePath(); x.fill(); x.stroke();
    flowerSeal(x, cx, ey + 118, 92, d.mono, d.fonts.latin);
    text(x, d.venue, "400 #px " + fam(d.fonts.body, "sans-serif"), 20 * d.A.info, 12, "rgba(90,60,40,.8)", cx, ey + 196, ew - 140);
    x.font = "400 14px " + fam(d.fonts.body, "sans-serif"); x.fillStyle = d.dark ? "rgba(255,255,255,.6)" : "rgba(0,0,0,.45)";
    x.textAlign = "right"; x.fillText(d.site, W - 26, d.h - 22);
  }

  // ---------------------------------------------------------------- a wish letter: its background, the photo in its frame, the greeting beside it
  // the opening of the frame, as the letter's CSS has it: polygon(x% y%, ...) or border-radius in percent
  function opening(x, r, bx, by, bw, bh) {
    x.beginPath();
    if (/^polygon/.test(r)) return r.slice(8, -1).split(",").forEach(function (pt, i) { var v = pt.trim().split(/\s+/).map(parseFloat); x[i ? "lineTo" : "moveTo"](bx + bw * v[0] / 100, by + bh * v[1] / 100); });
    var side = String(r).split("/").map(function (s) { var v = s.trim().split(/\s+/).map(function (n) { return (parseFloat(n) || 0) / 100; }); return [v[0], v[1] === undefined ? v[0] : v[1], v[2] === undefined ? v[0] : v[2], v[3] === undefined ? (v[1] === undefined ? v[0] : v[1]) : v[3]]; });
    var h = side[0].map(function (v) { return v * bw; }), k = (side[1] || side[0]).map(function (v) { return v * bh; }), P = Math.PI;
    x.moveTo(bx + h[0], by); x.lineTo(bx + bw - h[1], by); x.ellipse(bx + bw - h[1], by + k[1], h[1], k[1], 0, -P / 2, 0); x.lineTo(bx + bw, by + bh - k[2]); x.ellipse(bx + bw - h[2], by + bh - k[2], h[2], k[2], 0, 0, P / 2);
    x.lineTo(bx + h[3], by + bh); x.ellipse(bx + h[3], by + bh - k[3], h[3], k[3], 0, P / 2, P); x.lineTo(bx, by + k[0]); x.ellipse(bx + h[0], by + k[0], h[0], k[0], 0, P, P * 1.5);
  }
  // a long name goes on two lines, broken at the space nearest its middle, rather than very small
  function twoLines(t, font, size, maxW) {
    var m = ink(t, font), sp = []; if (!m || m.w * size <= maxW * 1.35) return [t];
    for (var i = 1; i < t.length - 1; i++) if (t[i] === " ") sp.push(i); if (!sp.length) return [t];
    var c = sp.sort(function (a, b) { return Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2); })[0]; return [t.slice(0, c), t.slice(c + 1)];
  }
  // words in a gradient: some iPhones paint a gradient on the first letter of a Khmer word only and leave the rest out (owner 2026-12-29), so the
  // words are drawn in one colour on a canvas of their own and the gradient is laid over them; stops: [place, colour]
  function shaded(x, t, lx, y, size, stops, y0, y1) {
    var k = 2, w = Math.ceil(x.measureText(t).width + size * 2), h = Math.ceil(size * 3), c = document.createElement("canvas"), g, f; c.width = w * k; c.height = h * k;
    if (!c.width || c.width > 8000 || !(g = c.getContext("2d"))) { x.fillStyle = stops[1][1]; x.fillText(t, lx, y); return; }
    var left = x.textAlign === "center" ? w / 2 : size; g.scale(k, k); g.font = x.font; g.textAlign = x.textAlign; g.textBaseline = x.textBaseline; if ("letterSpacing" in g) g.letterSpacing = x.letterSpacing; g.fillStyle = "#000"; g.fillText(t, left, h / 2);
    f = g.createLinearGradient(0, h / 2 + y0, 0, h / 2 + y1); stops.forEach(function (s) { f.addColorStop(s[0], s[1]); }); g.globalCompositeOperation = "source-in"; g.fillStyle = f; g.fillRect(0, 0, w, h);
    x.drawImage(c, lx - left, y - h / 2, w, h);
  }
  // clear gold letters (owner 2026-12-29: the glow, the lit rim and the bands of light were hard to read at the size a chat shows): one smooth
  // gold from light to deep and a thin dark edge under it; depth: the title only
  function gold3d(light, depth) {
    return function (x, t, lx, y, size) {
      var n = depth ? Math.max(2, Math.round(size * depth)) : 0, i;
      if (light) { shaded(x, t, lx, y, size, [[0, "#a5650f"], [1, "#6b3d06"]], -size * .5, size * .55); return; }
      x.save(); x.shadowColor = "rgba(0,0,0,.6)"; x.shadowBlur = size * .1; x.shadowOffsetY = Math.max(1, size * .03); x.fillStyle = "#7a4a0c"; x.fillText(t, lx, y + n); x.restore();
      for (i = n; i > 0; i--) { x.fillStyle = "#7a4a0c"; x.fillText(t, lx, y + i); }
      shaded(x, t, lx, y, size, [[0, "#fff7dc"], [.5, "#ffe08c"], [1, "#f6bf4c"]], -size * .5, size * .55);
    };
  }
  // a four-pointed star of light
  function glint(x, cx, cy, r) {
    x.save(); x.translate(cx, cy); var g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(.25, "rgba(255,240,190,.4)"); g.addColorStop(1, "rgba(255,230,150,0)"); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
    x.fillStyle = "rgba(255,255,255,.95)"; x.beginPath(); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, q = i % 2 ? r * .1 : r * (i % 4 ? .72 : 1.15); x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); x.fill(); x.restore();
  }
  function drawWish(x, d, art) {
    var W = d.w, H = d.h, P = d.pal, A = d.A, w = d.wish, b = w.back.length ? w.back : [P.bg, P.bg], g;
    // the background: the letter's own picture, or its colours
    if (art.florals) { var s = Math.max(W / art.florals.width, H / art.florals.height), sw = W / s, sh = H / s; x.drawImage(art.florals, (art.florals.width - sw) / 2, (art.florals.height - sh) / 2, sw, sh, 0, 0, W, H); if (!w.light) { x.fillStyle = "rgba(0,0,0,.28)"; x.fillRect(0, 0, W, H); } else { x.fillStyle = "rgba(255,255,255,.45)"; x.fillRect(0, 0, W, H); } }
    else { g = x.createRadialGradient(W * .3, H * .42, 20, W * .3, H * .42, W * .82); g.addColorStop(0, b[0]); g.addColorStop(.5, b[1] || b[0]); g.addColorStop(1, b[2] || b[1] || b[0]); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    var gold = w.light ? P.primary : "#ffd978";
    if (art.pat) { x.save(); x.globalAlpha = w.light ? .09 : .07; for (var ty = 0; ty < H; ty += 96) for (var tx = 0; tx < W; tx += 96) x.drawImage(art.pat, tx, ty, 96, 96); x.restore(); }
    // rays of light from behind the title, and gold dust
    var bare = !art.photo && !art.art, rx = bare ? W / 2 : A.right ? W * .29 : W * .71, ry = H * .26; // no photo: no empty frame, the words in the middle (as the letter itself)
    x.save(); g = x.createRadialGradient(rx, ry, 0, rx, ry, 560); g.addColorStop(0, w.light ? "rgba(255,255,255,.9)" : "rgba(255,210,110,.26)"); g.addColorStop(1, "rgba(255,220,130,0)"); x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = w.light ? .4 : .22;
    for (var ra = 0; ra < 24; ra++) { var a0 = ra * Math.PI / 12 + .06; x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx + Math.cos(a0) * 900, ry + Math.sin(a0) * 900); x.lineTo(rx + Math.cos(a0 + .11) * 900, ry + Math.sin(a0 + .11) * 900); x.closePath(); x.fill(); } x.restore();
    if (art.fw && !w.light) { x.save(); x.globalAlpha = .5; x.globalCompositeOperation = "lighter"; [[-250, -70, 250], [170, -60, 210]].forEach(function (q) { x.drawImage(art.fw, rx + q[0] - 40, ry + q[1] - 60, q[2], q[2] * art.fw.height / art.fw.width); }); x.restore(); }
    x.save(); x.fillStyle = w.light ? "#c99a4e" : "#ffe3a0"; for (var du = 0; du < 70; du++) { var u = Math.sin(du * 91.7) * 43758.5, v2 = Math.sin(du * 47.3) * 24634.6; u -= Math.floor(u); v2 -= Math.floor(v2); x.globalAlpha = .15 + .5 * ((du * 7) % 10) / 10; x.beginPath(); x.arc(u * W, v2 * H, .8 + (du % 4) * .55, 0, 7); x.fill(); } x.restore();
    x.strokeStyle = w.light ? "#c99a4e" : "#e0ae4a"; x.lineWidth = 2.5; x.strokeRect(20, 20, W - 40, H - 40); x.lineWidth = 1; x.globalAlpha = .7; x.strokeRect(28, 28, W - 56, H - 56); x.globalAlpha = 1;
    if (art.corner && A.corner) [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (k) { var z = 128 * A.corner; x.save(); x.translate(k[0] > 0 ? 12 : W - 12, k[1] > 0 ? 12 : H - 12); x.scale(k[0], k[1]); x.drawImage(art.corner, 0, 0, z, z * art.corner.height / art.corner.width); x.restore(); });
    // the photo in the letter's own frame
    var f = w.frame, box = 1190 * A.pw * .9, fh = Math.min(H - 84, box * 1.03 / f.ratio), fw = fh * f.ratio, left = A.right ? W - 60 - box : 60, fx = left + (box - fw) / 2, fy = (H - fh) / 2, ph = art.photo || art.art;
    if (!bare) {
    var gx = fx + fw / 2, gy = fy + fh / 2; g = x.createRadialGradient(gx, gy, 20, gx, gy, fh * .72); g.addColorStop(0, "rgba(255,236,170,.6)"); g.addColorStop(.55, "rgba(255,220,130,.2)"); g.addColorStop(1, "rgba(255,220,130,0)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    var hx = fx + fw * f.hole[0] / 100, hy = fy + fh * f.hole[1] / 100, hw = fw * f.hole[2] / 100, hh = fh * f.hole[3] / 100;
    x.save(); opening(x, f.r, hx, hy, hw, hh); x.clip(); x.fillStyle = "rgba(255,255,255,.35)"; x.fillRect(hx, hy, hw, hh);
    if (ph) {
      if (art.photo) { var q = Math.max(hw / ph.width, hh / ph.height) * A.zoom * (w.zoom || 1), pw = hw / q, pp = hh / q; x.drawImage(ph, (ph.width - pw) * d.pos[0] / 100, (ph.height - pp) * d.pos[1] / 100, pw, pp, hx, hy, hw, hh); }
      else { var z = Math.min(hw * .82 / ph.width, hh * .82 / ph.height); x.drawImage(ph, hx + (hw - ph.width * z) / 2, hy + (hh - ph.height * z) / 2, ph.width * z, ph.height * z); }
    }
    x.restore();
    if (art.frame) { x.save(); x.shadowColor = "rgba(0,0,0,.4)"; x.shadowBlur = 14; x.shadowOffsetY = 6; x.drawImage(art.frame, fx, fy, fw, fh); x.restore(); glint(x, fx + fw * .87, fy + fh * .13, 26); glint(x, fx + fw * .12, fy + fh * .8, 18); }
    }
    // the words, on a calm part of the background: the rays and fireworks fade out behind them
    if (!w.light) { var tx0 = bare ? W / 2 : A.right ? (left) / 2 : (left + box + W) / 2; x.save(); x.translate(tx0, H / 2); x.scale(1, .8); g = x.createRadialGradient(0, 0, 60, 0, 0, 430); g.addColorStop(0, "rgba(0,0,20,.42)"); g.addColorStop(.6, "rgba(0,0,20,.28)"); g.addColorStop(1, "rgba(0,0,20,0)"); x.fillStyle = g; x.fillRect(-500, -500, 1000, 1000); x.restore(); }
    var x0 = bare ? 130 : A.right ? 70 : left + box + 26, x1 = bare ? W - 130 : A.right ? left - 26 : W - 66, cx = (x0 + x1) / 2, maxW = x1 - x0, km = d.lang === "km", hf = "400 #px " + fam(km ? d.fonts.heading : d.fonts.latin), bf = "400 #px " + fam(km ? d.fonts.body : d.fonts.latin, "sans-serif"), rows = [];
    if (!km) { hf = hf.replace("400", "700"); bf = bf.replace("400", "600"); }
    x.textAlign = "center"; x.textBaseline = "middle";
    function shine(y, h) { if (w.light) return P.primary; var q = x.createLinearGradient(0, y - h * .5, 0, y + h * .5); q.addColorStop(0, "#fff3c9"); q.addColorStop(.5, "#ffd978"); q.addColorStop(1, "#e3a83a"); return q; }
    function row(h, f2) { rows.push({ h: h, f: f2 }); }
    // the title: Moulpali in thick gold; the names a little thinner
    function big(t, size, font, depth) { var f3 = font || hf, l = twoLines(t, f3, size, maxW); if (l.length > 1) size *= .82; l.forEach(function (one) { row(size * 1.62, function (y) { text(x, one, f3, size, 22, shine(y, size), cx, y, maxW, 0, gold3d(w.light, depth)); }); }); }
    if (d.headline) big(d.headline, 88 * A.head, km ? "400 #px " + fam("Moulpali") : hf, .045);
    if (d.headline && w.sub) row(8, function () {});
    if (w.sub) row(46 * A.head, function (y) { text(x, w.sub, hf, 32 * A.head, 16, gold, cx, y, maxW); });
    if (w.deal) row(56 * A.info, function (y) { text(x, w.deal, hf, 42 * A.info, 18, gold, cx, y, maxW); });
    row(46, function (y) { if (d.wish.div === "") return; if (art.div) { var dw = 300, dh = dw * art.div.height / art.div.width; if (dh > 46) { dw *= 46 / dh; dh = 46; } x.drawImage(art.div, cx - dw / 2, y - dh / 2, dw, dh); return; } x.strokeStyle = gold; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx - 130, y); x.lineTo(cx + 130, y); x.stroke(); });
    if (d.name1) big(d.name1, 60 * A.name);
    if (w.pos) row(42 * A.info, function (y) { text(x, w.pos, bf, 31 * A.info, 15, P.ink, cx, y, maxW); });
    if (w.from) { row(18, function () {}); if (w.lead) row(38 * A.info, function (y) { text(x, w.lead, bf, 26 * A.info, 14, P.ink, cx, y, maxW); }); row(44 * A.info, function (y) { text(x, w.from, hf, 29 * A.info, 14, gold, cx, y, maxW); }); }
    var total = rows.reduce(function (a, r) { return a + r.h; }, 0), room = H - 120, k = Math.min(1, room / total), y = (H - 14 - total * k) / 2 + A.y;
    x.save(); x.translate(cx, 0); x.scale(k, 1); x.scale(1, k); x.translate(-cx, 0); y /= k; rows.forEach(function (r) { r.f(y + r.h / 2); y += r.h; }); x.restore();
    if (d.headline) { glint(x, cx + maxW * .4, H * .13, 24); glint(x, cx - maxW * .42, H * .3, 16); }
    if (w.plain) return; // a letter paid for without our name
    x.font = "500 18px " + fam(d.fonts.body, "sans-serif"); x.fillStyle = P.ink; x.globalAlpha = .9; x.textAlign = "center"; x.fillText("k-invitation.com", cx + (art.logo ? 13 : 0), H - 48); if (art.logo) x.drawImage(art.logo, cx - 89, H - 60, 23, 23); x.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- other templates: their card with their own pictures
  function drawCard(x, d, art) {
    var W = d.w, H = d.h, P = d.pal;
    background(x, d, art);
    var photo = art.photo, A = d.A, PW = Math.round(1190 * A.pw); // photo width (500 of 1200)
    var card = photo ? { x: A.right ? 34 : PW + 60, y: 34, w: W - PW - 94, h: H - 68 } : { x: 110, y: 34, w: W - 220, h: H - 68 };
    if (photo) {
      var px = A.right ? W - 34 - PW : 34, py = 34, pw = PW, ph = H - 68, s = Math.max(pw / photo.width, ph / photo.height) * A.zoom, sw = pw / s, sh = ph / s;
      x.save(); x.shadowColor = "rgba(0,0,0,.35)"; x.shadowBlur = 28; x.shadowOffsetY = 12; x.fillStyle = "#000"; x.fillRect(px, py, pw, ph); x.restore();
      x.drawImage(photo, (photo.width - sw) * d.pos[0] / 100, (photo.height - sh) * d.pos[1] / 100, sw, sh, px, py, pw, ph);
    }
    x.save(); x.shadowColor = "rgba(0,0,0,.3)"; x.shadowBlur = 30; x.shadowOffsetY = 12;
    x.fillStyle = P.paper; x.fillRect(card.x, card.y, card.w, card.h); x.restore();
    grain(x, art.grain, card.x, card.y, card.w, card.h, d.dark);
    x.strokeStyle = P.accent; x.lineWidth = 2; x.strokeRect(card.x + 14, card.y + 14, card.w - 28, card.h - 28);
    x.lineWidth = 1; x.globalAlpha = .7; x.strokeRect(card.x + 21, card.y + 21, card.w - 42, card.h - 42); x.globalAlpha = 1;
    // the template's corner and flower pictures, placed and flipped as on the invitation
    function put(im, w, corner) {
      var h = w * im.height / im.width, sx = corner[1] === "r" ? -1 : 1, sy = corner[0] === "b" ? -1 : 1;
      var ax = corner[1] === "r" ? card.x + card.w - 8 : card.x + 8, ay = corner[0] === "b" ? card.y + card.h - 8 : card.y + 8;
      x.save(); x.translate(ax, ay); x.scale(sx, sy); x.drawImage(im, 0, 0, w, h); x.restore();
    }
    if (art.corner && A.corner) ["tl", "tr", "bl", "br"].forEach(function (k) { put(art.corner, 120 * A.corner, k); });
    if (art.florals && A.florals) { var fl = (photo ? 118 : 210) * A.florals; put(art.florals, fl, "tl"); put(art.florals, fl, "br"); } // beside a photo the card is narrow: small flowers, clear of the words

    var cx = card.x + card.w / 2, maxW = card.w - 150, km = d.lang === "km", two = !!d.name2;
    x.textAlign = "center"; x.textBaseline = "middle";
    var hFont = "400 #px " + fam(d.fonts.heading), bFont = "400 #px " + fam(d.fonts.body, "sans-serif"), nFont = km ? hFont : "400 #px " + fam(d.fonts.latin);
    var nameFill = P.primary;
    if (d.foil) { // gold foil names, as on the printed-card templates
      nameFill = { stops: [[0, mixHex(P.accent, "#ffffff", .35)], [.5, P.accent], [1, mixHex(P.accent, "#000000", .3)]], y0: card.y + 120, y1: card.y + 420 };
    }
    var rows = [], small = !!(art.frame && !photo && d.mono && !A.nomono); // one name has no initials: no empty ring
    rows.push({ h: 58, f: function (y) { text(x, d.headline, hFont, 32 * A.head, 20, nameFill, cx, y, maxW); } });
    if (small) rows.push({ h: 120, f: function (y) { // the template's monogram frame with the initials
      var fh = 100, fw = fh * art.frame.width / art.frame.height; x.drawImage(art.frame, cx - fw / 2, y - fh / 2, fw, fh);
      if (d.mono) text(x, d.mono, "400 #px " + fam(d.fonts.latin), 30, 12, P.primary, cx, y + 2, 56); } });
    else rows.push({ h: 26, f: function (y) {
      x.strokeStyle = P.accent; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx - 90, y); x.lineTo(cx - 12, y); x.moveTo(cx + 12, y); x.lineTo(cx + 90, y); x.stroke();
      x.fillStyle = P.accent; x.beginPath(); x.moveTo(cx, y - 6); x.lineTo(cx + 6, y); x.lineTo(cx, y + 6); x.lineTo(cx - 6, y); x.closePath(); x.fill(); } });
    var nSize = (small ? 50 : two ? 60 : 72) * A.name, nGrow = Math.max(0, A.name - 1) * 70;
    rows[0].h += Math.max(0, A.head - 1) * 40; rows.push({ h: (small ? 90 : two ? 112 : 126) + nGrow, f: function (y) { text(x, d.name1, nFont, nSize, 28, nameFill, cx, y, maxW); } });
    if (two) {
      rows.push({ h: small ? 40 : 50, f: function (y) { text(x, km ? d.amp : "&", km ? hFont : "400 #px " + fam(d.fonts.latin), km ? 28 : 42, 18, P.accent, cx, y, maxW); } });
      rows.push({ h: (small ? 84 : 112) + nGrow, f: function (y) { text(x, d.name2, nFont, nSize, 28, nameFill, cx, y, maxW); } });
    }
    var when = [d.date, d.time].filter(Boolean).join(" · ");
    if (when) rows.push({ h: 46 * Math.max(1, A.info), f: function (y) { text(x, when, bFont, 25 * A.info, 15, P.ink, cx, y, maxW); } });
    if (d.venue) rows.push({ h: 36 * Math.max(1, A.info), f: function (y) { text(x, d.venue, bFont, 21 * A.info, 13, P.muted, cx, y, maxW); } });
    var total = rows.reduce(function (a, r) { return a + r.h; }, 0), y = card.y + (card.h - total) / 2 + A.y;
    rows.forEach(function (r) { r.f(y + r.h / 2); y += r.h; });
    x.font = "400 14px " + fam(d.fonts.body, "sans-serif"); x.fillStyle = P.muted; x.globalAlpha = .75;
    x.fillText(d.site, cx, card.y + card.h - 33); x.globalAlpha = 1;
  }
  function mixHex(a, b, t) {
    var p = function (h) { h = h.replace("#", ""); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); };
    var A = p(a), B = p(b);
    return "#" + A.map(function (v, i) { return Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0"); }).join("");
  }
})();
