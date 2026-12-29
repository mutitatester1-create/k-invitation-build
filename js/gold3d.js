// Solid gold letters from any text, in any font the page has (so Khmer is shaped by the browser). Each word is drawn once:
// a face with rounded, lit edges in two lights (from the left, from the right) and a dark side; layers of it stand a little
// behind each other, so when the word turns on its threads the thickness shows. After that only transform and opacity move.
// Used by the hanging letters (hang.js) and tool/hall3d/emblem.mjs.
window.Gold3D = (() => {
  const METAL = { // dark -> light
    gold: [[58, 30, 4], [140, 84, 14], [214, 150, 38], [250, 205, 96], [255, 246, 200]],
    rosegold: [[70, 26, 20], [150, 78, 62], [214, 140, 118], [246, 190, 168], [255, 238, 228]],
    silver: [[40, 46, 56], [104, 114, 128], [168, 178, 190], [222, 228, 235], [255, 255, 255]],
    red: [[60, 4, 8], [130, 12, 24], [190, 28, 38], [240, 110, 80], [255, 226, 160]],
  };
  const ramp = (m, t) => { t = Math.max(0, Math.min(.9999, t)) * (m.length - 1); const i = t | 0, f = t - i; return [0, 1, 2].map((k) => m[i][k] + (m[i + 1][k] - m[i][k]) * f); };
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

  // distance to the edge inside the letters (two passes, 3-4 chamfer)
  function dist(a, w, h) {
    const d = new Float32Array(w * h), B = 1e6;
    for (let i = 0; i < d.length; i++) d[i] = a[i * 4 + 3] > 127 ? B : 0;
    for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + 1.414, d[i - w + 1] + 1.414); }
    for (let y = h - 2; y >= 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + 1.414, d[i + w - 1] + 1.414); }
    return d;
  }
  function blur(s, w, h, r) { // box blur, both ways
    const t = new Float32Array(w * h), n = 2 * r + 1;
    for (let y = 0; y < h; y++) { let v = 0; const o = y * w; for (let x = -r; x < w; x++) { if (x + r < w) v += s[o + x + r]; if (x - r - 1 >= 0) v -= s[o + x - r - 1]; if (x >= 0) t[o + x] = v / n; } }
    for (let x = 0; x < w; x++) { let v = 0; for (let y = -r; y < h; y++) { if (y + r < h) v += t[(y + r) * w + x]; if (y - r - 1 >= 0) v -= t[(y - r - 1) * w + x]; if (y >= 0) s[y * w + x] = v / n; } }
    return s;
  }
  function shade(mask, metal, bev, lx) {
    const w = mask.width, h = mask.height, src = mask.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h), a = src.data;
    const H = mask._h || (() => { const d = dist(a, w, h); for (let i = 0; i < d.length; i++) { const t = Math.min(1, d[i] / bev); d[i] = Math.sqrt(1 - (1 - t) * (1 - t)) * bev; } const r = Math.max(1, Math.round(bev * .22)); return mask._h = blur(blur(d, w, h, r), w, h, r); })();
    const out = cv(w, h), c = out.getContext("2d"), im = c.createImageData(w, h), o = im.data, M = METAL[metal] || METAL.gold, ly = -.62, lz = .62;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, al = a[i * 4 + 3]; if (!al) continue;
      let nx = (H[i - 1] - H[i + 1]) * .5, ny = (H[i - w] - H[i + w]) * .5, n = 1 / Math.sqrt(nx * nx + ny * ny + .5); nx *= n; ny *= n; const nz = .707 * n;
      const L = nx * lx + ny * ly + nz * lz, hi = Math.max(0, L), ry = 2 * nz * ny, band = .5 - .5 * Math.sin((y / h) * 5.2 + ry * 2.6 + nx * lx * 2);  // the room mirrored in the gold
      const t = .16 + .42 * hi + .22 * band + .5 * Math.pow(hi, 14), q = ramp(M, t);
      o[i * 4] = q[0]; o[i * 4 + 1] = q[1]; o[i * 4 + 2] = q[2]; o[i * 4 + 3] = al;
    }
    c.putImageData(im, 0, 0); return out;
  }
  function tint(mask, rgb) { const c = cv(mask.width, mask.height), x = c.getContext("2d"); x.drawImage(mask, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = `rgb(${rgb.map(Math.round)})`; x.fillRect(0, 0, c.width, c.height); return c; }

  // lines of text -> { w, h (css px), face1, face2, side, shadow }
  function make(lines, { font, size, metal = "gold", weight = 400, dpr = Math.min(3, window.devicePixelRatio || 1), gap = 1.5, pad = .34, thick = 0, track = 0, latin = "" }) {
    const px = size * dpr, f = `${weight} ${px}px ${font}`, KH = /[\u1780-\u17ff]/, ff = (l) => (latin && !KH.test(l) ? `${weight} ${px * 1.12}px ${latin}` : f), // English lines: their own letters, a little stronger
       probe = cv(8, 8).getContext("2d"); probe.font = f; if (track) probe.letterSpacing = px * track + "px";
    const ms = lines.map((l) => { probe.font = ff(l); return probe.measureText(l); }), up = Math.max(px * .8, ...ms.map((m) => m.actualBoundingBoxAscent)), dn = Math.max(px * .25, ...ms.map((m) => m.actualBoundingBoxDescent));
    const P = Math.ceil(px * pad), lh = Math.max(px * gap, (up + dn) * 1.04), W = Math.ceil(Math.max(...ms.map((m) => Math.max(m.width, m.actualBoundingBoxLeft + m.actualBoundingBoxRight)))) + 2 * P, Hh = Math.ceil(up + dn + lh * (lines.length - 1)) + 2 * P;
    const mask = cv(W, Hh), c = mask.getContext("2d", { willReadFrequently: true }); c.font = f; if (track) c.letterSpacing = px * track + "px"; c.textAlign = "center"; c.fillStyle = "#fff"; c.strokeStyle = "#fff"; c.lineJoin = "round"; c.lineWidth = px * thick;
    lines.forEach((l, i) => { const y = P + up + i * lh; c.font = ff(l); const th = latin && !KH.test(l) ? .03 : thick; c.lineWidth = px * th; if (th) c.strokeText(l, W / 2, y); c.fillText(l, W / 2, y); });
    const M = METAL[metal] || METAL.gold, bev = Math.max(2, px * .075);
    const px0 = c.getImageData(0, 0, W, Hh).data; // where the letters begin, for the threads (f = 0..1 across)
    const topAt = (f) => { const x0 = P + f * (W - 2 * P), r = px * .3; for (let y = 0; y < Hh; y++) for (let x = Math.max(0, (x0 - r) | 0); x < Math.min(W, x0 + r); x += 2) if (px0[(y * W + x) * 4 + 3] > 120 && Math.abs(x - x0) < r) return (y + 2) / dpr; return Hh / 2 / dpr; };
    return { topAt, w: W / dpr, h: Hh / dpr, pad: P / dpr, face1: shade(mask, metal, bev, -.55), face2: shade(mask, metal, bev, .62), side: tint(mask, ramp(M, .2)), back: tint(mask, ramp(M, .06)) };
  }
  // the text of an element: its lines, the fonts of its Khmer and its English, wrapped so that it needs no more than a little shrinking
  const deep = (el) => { let e = el; while (e.firstElementChild && e.firstElementChild.textContent.trim()) e = e.firstElementChild; return e; };
  function read(el, room, size) {
    const cs = getComputedStyle(deep(el)), en = el.querySelector(".nme"), latin = en ? getComputedStyle(en).fontFamily : getComputedStyle(el).getPropertyValue("--fl"), font = cs.fontFamily;
    const c = cv(8, 8).getContext("2d"), wide = (t) => { c.font = /[\u1780-\u17ff]/.test(t) ? `400 ${size}px ${font}` : `400 ${size * 1.12}px ${latin}`; return c.measureText(t).width + 4; }, out = [];
    for (const l of el.innerText.split("\n").map((s) => s.trim()).filter(Boolean)) { let row = ""; for (const w of l.split(/\s+/)) { if (row && wide(row + " " + w) > room / .74) { out.push(row); row = w; } else row = row ? row + " " + w : w; } if (row) out.push(row); }
    return { lines: out, font, latin, size: size * Math.min(1, room / Math.max(1, ...out.map(wide))) };
  }
  // the word as a small stack of layers: el gets them as children
  function build(el, lines, o) {
    const g = make(lines, o), D = o.depth || Math.max(4, o.size * .24), N = o.layers || 4;
    el.style.width = g.w + "px"; el.style.height = g.h + "px";
    const put = (c, z, cls) => { c.className = cls; c.style.cssText = `position:absolute;inset:0;width:100%;height:100%;transform:translateZ(${z.toFixed(1)}px)`; el.append(c); };
    const again = (c) => { const n = cv(c.width, c.height); n.getContext("2d").drawImage(c, 0, 0); return n; };
    for (let i = 0; i < N; i++) put(again(i ? g.side : g.back), -D + (D * i) / N, "g3-s");
    put(g.face1, 0, "g3-a"); put(g.face2, .4, "g3-b");
    return g;
  }
  return { make, build, read, deep, METAL };
})();
