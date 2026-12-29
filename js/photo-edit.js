// Photo editor in a dialog: cut, straighten (drag the four corners of a slanted page), turn, lighten. First used for the map
// picture (views/dash/edit-venue.ejs).   window.photoEdit(src) -> Promise of a JPEG blob, or null when closed without saving.
// Everything happens in the browser; each applied step can be undone.
(function () {
  var T = function (km, en) { return document.documentElement.lang === "km" ? km : en; };
  var MAX = 2000, dlg, $, S = null;
  var ICON = {
    cut: '<path d="M6 2v16h16M2 6h16v16"/>', warp: '<path d="M5 5l14-2v18L5 18z"/><path d="M5 5v13M19 3v18"/>', turn: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>', undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  };
  var ic = function (n, flip) { return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (flip ? ' style="transform:scaleX(-1)"' : "") + ">" + ICON[n] + "</svg>"; };
  var canvas = function (w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  var ctx = function (c) { return c.getContext("2d", { willReadFrequently: true }); };

  function build() {
    dlg = document.createElement("dialog"); dlg.className = "pe"; dlg.tabIndex = -1; dlg.setAttribute("aria-label", T("កែរូប", "Edit photo"));
    var tool = function (k, t) { return '<button type="button" role="tab" data-tool="' + k + '">' + ic(k) + "<span>" + t + "</span></button>"; };
    var slide = function (k, t, lo, hi, step) { return '<label class="pe-r"><span>' + t + '</span><input type="range" data-s="' + k + '" min="' + lo + '" max="' + hi + '" step="' + (step || 1) + '" value="0"><output>0</output></label>'; };
    dlg.innerHTML = '<header><b>' + T("កែរូប", "Edit photo") + '</b><button type="button" class="btn ghost small" data-a="undo" disabled>' + ic("undo") + " " + T("ថយក្រោយ", "Undo") + "</button></header>" +
      '<div class="pe-stage"><div class="pe-fit"><canvas></canvas><svg class="pe-line" aria-hidden="true"><path class="sh"/><path class="ln"/></svg><i data-h="0"></i><i data-h="1"></i><i data-h="2"></i><i data-h="3"></i><canvas class="pe-zoom" width="220" height="220" hidden></canvas></div></div>' +
      '<div class="pe-tools" role="tablist">' + tool("cut", T("កាត់", "Cut")) + tool("warp", T("តម្រង់", "Straighten")) + tool("turn", T("បង្វិល", "Turn")) + tool("light", T("ពន្លឺ", "Light")) + "</div>" +
      '<div class="pe-opt"><div data-o="cut"><p>' + T("អូសជ្រុង ដើម្បីជ្រើសផ្នែកដែលចង់ទុក", "Drag the corners around the part to keep") + '</p><button type="button" class="btn ghost small" data-a="apply">' + T("កាត់", "Cut") + "</button></div>" +
      '<div data-o="warp"><p>' + T("អូសចំណុចទាំង ៤ ទៅជ្រុងក្រដាស រូបនឹងត្រង់", "Put the 4 dots on the paper's corners to make it straight") + '</p><button type="button" class="btn ghost small" data-a="apply">' + T("តម្រង់", "Straighten") + "</button></div>" +
      '<div data-o="turn"><span class="pe-two"><button type="button" class="btn ghost small" data-a="left">' + ic("turn", 1) + " " + T("ឆ្វេង", "Left") + '</button><button type="button" class="btn ghost small" data-a="right">' + ic("turn") + " " + T("ស្តាំ", "Right") + "</button></span>" + slide("tilt", T("ផ្អៀង", "Tilt"), -15, 15, 0.5) + "</div>" +
      '<div data-o="light">' + slide("bright", T("ភ្លឺ", "Brightness"), -60, 100) + slide("contrast", T("ដិត", "Contrast"), -50, 100) + '<label class="pe-k"><input type="checkbox" data-s="paper"> ' + T("ធ្វើឲ្យក្រដាសស", "Make the paper white") + "</label></div></div>" +
      '<footer><button type="button" class="btn ghost" data-a="close">' + T("បោះបង់", "Cancel") + '</button><button type="button" class="btn" data-a="save">' + T("រក្សាទុក", "Save") + "</button></footer>";
    document.body.appendChild(dlg); $ = function (q) { return dlg.querySelector(q); };
    dlg.addEventListener("click", function (e) {
      var t = e.target.closest("[data-tool]"), a = e.target.closest("[data-a]"); if (!S || S.busy) return;
      if (t) { commit(); pick(t.dataset.tool); } else if (a) act(a.dataset.a);
    });
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); act("close"); });
    dlg.addEventListener("input", function (e) { var k = e.target.dataset.s; if (!k || !S) return; S.v[k] = k === "paper" ? e.target.checked : +e.target.value; if (k !== "paper") e.target.nextElementSibling.textContent = e.target.value; view(); });
    var fit = $(".pe-fit"), drag = null;
    fit.addEventListener("pointerdown", function (e) {
      if (!S || S.busy || !S.q || (drag && drag.id !== e.pointerId)) return;
      var p = at(e), h = e.target.dataset.h, i = h === undefined ? -1 : +h;
      if (i < 0) { var best = 36 / S.k; S.q.forEach(function (c, n) { var d = Math.hypot(c[0] - p[0], c[1] - p[1]); if (d < best) { best = d; i = n; } }); }
      if (i < 0 && S.tool !== "cut") return; // the middle of the frame moves the cut
      e.preventDefault(); drag = { id: e.pointerId, i: i, p: p, q: S.q.map(function (c) { return c.slice(); }) }; try { fit.setPointerCapture(e.pointerId); } catch (x) {}
    });
    fit.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var p = at(e), dx = p[0] - drag.p[0], dy = p[1] - drag.p[1], W = S.base.width, H = S.base.height, m = 24 / S.k, cl = function (v, a, b) { return Math.min(b, Math.max(a, v)); }, q = drag.q, i = drag.i;
      if (S.tool === "cut") {
        var l = q[0][0], t = q[0][1], r = q[2][0], b = q[2][1];
        if (i < 0) { dx = cl(dx, -l, W - r); dy = cl(dy, -t, H - b); l += dx; r += dx; t += dy; b += dy; }
        else { if (i === 0 || i === 3) l = cl(l + dx, 0, r - m); else r = cl(r + dx, l + m, W); if (i < 2) t = cl(t + dy, 0, b - m); else b = cl(b + dy, t + m, H); }
        S.q = [[l, t], [r, t], [r, b], [l, b]];
      } else S.q[i] = [cl(q[i][0] + dx, 0, W), cl(q[i][1] + dy, 0, H)];
      S.moved = true; frame(); if (i >= 0) loupe(S.q[i]);
    });
    var up = function (e) { if (drag && e.pointerId === drag.id) { drag = null; $(".pe-zoom").hidden = true; } };
    fit.addEventListener("pointerup", up); fit.addEventListener("pointercancel", up);
    addEventListener("resize", function () { if (S) view(); });
  }
  function at(e) { var r = $(".pe-fit").getBoundingClientRect(); return [(e.clientX - r.left) / S.k, (e.clientY - r.top) / S.k]; }

  function act(a) {
    if (a === "apply") { S.moved = S.moved || S.tool === "cut"; commit(); pick(S.tool); }
    else if (a === "left" || a === "right") { commit(); step(turned(S.base, a === "left" ? -90 : 90)); pick("turn"); }
    else if (a === "undo") { if (dirty()) pick(S.tool); else if (S.old.length) { S.base = S.old.pop(); pick(S.tool); } }
    else if (a === "save") { S.busy = true; $("[data-a=save]").disabled = true; setTimeout(function () { try { commit(); S.base.toBlob(function (b) { finish(b); }, S.alpha && clear(S.base) ? "image/png" : "image/jpeg", 0.9); } catch (x) { finish(null); } }, 30); }
    else if (a === "close") {
      if (!S.old.length && !dirty()) return finish(null);
      window.appAsk(T("មិនរក្សាទុកការកែទេ?", "Close without saving?")).then(function (y) { if (y && S) finish(null); });
    }
  }
  function finish(blob) { var s = S; S = null; $("[data-a=save]").disabled = false; dlg.close(); document.documentElement.style.overflow = ""; s.done(blob); }
  function dirty() { var v = S.v; return !!(S.moved || v.tilt || v.bright || v.contrast || v.paper); }
  function step(c) { S.old.push(S.base); if (S.old.length > 8) S.old.shift(); S.base = c; }

  // turn what the open tool shows into the picture
  function commit() {
    var v = S.v, q = S.q;
    if (S.moved && q) {
      if (S.tool === "cut") { var x = Math.round(q[0][0]), y = Math.round(q[0][1]), w = Math.round(q[2][0]) - x, h = Math.round(q[2][1]) - y; if (w < S.base.width - 2 || h < S.base.height - 2) { var c = canvas(w, h); ctx(c).drawImage(S.base, -x, -y); step(c); } }
      else { var u = unwarp(S.base, q); if (u) step(u); }
    }
    if (v.tilt) step(turned(S.base, v.tilt));
    if (v.bright || v.contrast || v.paper) step(lit(S.base, v));
    S.moved = false; S.v = {};
  }
  function pick(t) {
    S.tool = t; S.v = {}; S.moved = false;
    var W = S.base.width, H = S.base.height, m = t === "warp" ? 0.08 : 0; S.q = t === "cut" || t === "warp" ? [[W * m, H * m], [W * (1 - m), H * m], [W * (1 - m), H * (1 - m)], [W * m, H * (1 - m)]] : null;
    dlg.querySelectorAll("[data-tool]").forEach(function (b) { b.setAttribute("aria-selected", String(b.dataset.tool === t)); });
    dlg.querySelectorAll("[data-o]").forEach(function (o) { o.hidden = o.dataset.o !== t; });
    dlg.querySelectorAll("[data-s]").forEach(function (i) { if (i.type === "checkbox") i.checked = false; else { i.value = 0; i.nextElementSibling.textContent = "0"; } });
    view();
  }
  // the picture on the screen, with the open tool's changes
  function view() {
    var st = $(".pe-stage"), pad = 28, W = S.base.width, H = S.base.height, k = Math.min((st.clientWidth - pad) / W, (st.clientHeight - pad) / H), d = Math.min(1, k * Math.min(2, window.devicePixelRatio || 1));
    S.k = k = Math.max(0.01, k); var f = $(".pe-fit"), c = $(".pe-fit canvas"); f.style.width = W * k + "px"; f.style.height = H * k + "px";
    c.width = Math.max(1, Math.round(W * d)); c.height = Math.max(1, Math.round(H * d)); var x = ctx(c);
    paper(x, c);
    if (S.v.tilt) { var t = turned(S.base, S.v.tilt, Math.min(1, 1200 / Math.max(W, H))), z = Math.min(c.width / t.width, c.height / t.height); x.drawImage(t, (c.width - t.width * z) / 2, (c.height - t.height * z) / 2, t.width * z, t.height * z); }
    else x.drawImage(S.base, 0, 0, c.width, c.height);
    if (S.v.bright || S.v.contrast || S.v.paper) x.drawImage(lit(c, S.v), 0, 0);
    frame();
  }
  function frame() {
    var hs = dlg.querySelectorAll(".pe-fit i"), sv = $(".pe-line"), q = S.q, k = S.k; sv.style.display = q ? "" : "none";
    hs.forEach(function (h, i) { h.hidden = !q; if (q) { h.style.left = q[i][0] * k + "px"; h.style.top = q[i][1] * k + "px"; } });
    if (q) { var p = "M" + q.map(function (c) { return (c[0] * k).toFixed(1) + " " + (c[1] * k).toFixed(1); }).join("L") + "Z"; $(".pe-line .ln").setAttribute("d", p); $(".pe-line .sh").setAttribute("d", "M0 0H" + S.base.width * k + "V" + S.base.height * k + "H0Z" + p); }
    $("[data-a=undo]").disabled = !S.old.length && !dirty();
  }
  function loupe(p) { // the spot under the finger, enlarged, in the corner away from it
    var c = $(".pe-zoom"), x = c.getContext("2d"), r = 55 / Math.max(S.k, 0.2) / 2; c.hidden = false; c.classList.toggle("r", p[0] < S.base.width / 2);
    x.fillStyle = "#222"; x.fillRect(0, 0, 220, 220); x.drawImage(S.base, p[0] - r, p[1] - r, 2 * r, 2 * r, 0, 0, 220, 220);
    x.strokeStyle = "#e11d48"; x.lineWidth = 3; x.beginPath(); x.moveTo(110, 70); x.lineTo(110, 150); x.moveTo(70, 110); x.lineTo(150, 110); x.stroke();
  }

  // ---- the changes themselves: each gives a new canvas
  function turned(src, deg, scale) {
    var a = deg * Math.PI / 180, s = scale || 1, co = Math.abs(Math.cos(a)), si = Math.abs(Math.sin(a)), w = src.width * s, h = src.height * s, c = canvas(w * co + h * si, w * si + h * co), x = ctx(c);
    paper(x, c); x.imageSmoothingQuality = "high"; x.translate(c.width / 2, c.height / 2); x.rotate(a); x.drawImage(src, -w / 2, -h / 2, w, h); return c;
  }
  // the slanted four-sided part q (clockwise from its top left) made into a straight rectangle
  function unwarp(src, q) {
    var turn = q.map(function (p, i) { var a = q[(i + 1) % 4], b = q[(i + 2) % 4]; return (a[0] - p[0]) * (b[1] - a[1]) - (a[1] - p[1]) * (b[0] - a[0]); });
    if (turn.some(function (v) { return v < 400; })) return null; // crossed or folded corners
    var len = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }, W = Math.max(len(q[0], q[1]), len(q[3], q[2])), H = Math.max(len(q[0], q[3]), len(q[1], q[2])), z = Math.min(1, MAX / Math.max(W, H)); W = Math.max(1, Math.round(W * z)); H = Math.max(1, Math.round(H * z));
    // unit square -> q (Heckbert)
    var x0 = q[0][0], y0 = q[0][1], x1 = q[1][0], y1 = q[1][1], x2 = q[2][0], y2 = q[2][1], x3 = q[3][0], y3 = q[3][1], sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, den = dx1 * dy2 - dx2 * dy1;
    var g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den, a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
    var sw = src.width, sh = src.height, I = ctx(src).getImageData(0, 0, sw, sh).data, out = canvas(W, H), x = ctx(out), O = x.createImageData(W, H), o = O.data, n = 0;
    for (var j = 0; j < H; j++) for (var i = 0, v = (j + 0.5) / H; i < W; i++) {
      var u = (i + 0.5) / W, w = g * u + h * v + 1, fx = Math.min(sw - 1.001, Math.max(0, (a * u + b * v + x0) / w - 0.5)), fy = Math.min(sh - 1.001, Math.max(0, (d * u + e * v + y0) / w - 0.5)), ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy, p = (iy * sw + ix) * 4, r = ix + 1 < sw ? 4 : 0, dn = iy + 1 < sh ? sw * 4 : 0;
      for (var c = 0; c < (S.alpha ? 4 : 3); c++) o[n + c] = (I[p + c] * (1 - tx) + I[p + r + c] * tx) * (1 - ty) + (I[p + dn + c] * (1 - tx) + I[p + dn + r + c] * tx) * ty;
      if (!S.alpha) o[n + 3] = 255; n += 4;
    }
    x.putImageData(O, 0, 0); return out;
  }
  function lit(src, v) {
    var W = src.width, H = src.height, c = canvas(W, H), x = ctx(c); x.drawImage(src, 0, 0); var D = x.getImageData(0, 0, W, H), p = D.data, i, k, B = null;
    if (v.paper) { // the paper's own brightness around each spot (the light part of small squares, smoothed); dividing by it removes shadows and the grey or yellow tint
      var n = Math.max(W, H) / 24, bw = Math.max(2, Math.ceil(W / n)), bh = Math.max(2, Math.ceil(H / n)), s = canvas(bw, bh), sx = ctx(s), m = sx.createImageData(bw, bh);
      for (var by = 0; by < bh; by++) for (var bx = 0; bx < bw; bx++) {
        var L = [], xa = Math.floor(bx * W / bw), xb = Math.floor((bx + 1) * W / bw), ya = Math.floor(by * H / bh), yb = Math.floor((by + 1) * H / bh), st = Math.max(1, Math.floor((xb - xa) / 12));
        for (var yy = ya; yy < yb; yy += st) for (var xx = xa; xx < xb; xx += st) { k = (yy * W + xx) * 4; L.push([p[k] + p[k + 1] + p[k + 2], k]); }
        L.sort(function (a, b) { return b[0] - a[0]; }); var top = L.slice(Math.floor(L.length * 0.1), Math.max(1, Math.ceil(L.length * 0.4))), z = (by * bw + bx) * 4;
        for (var ch = 0; ch < 3; ch++) m.data[z + ch] = top.reduce(function (t, r) { return t + p[r[1] + ch]; }, 0) / top.length; m.data[z + 3] = 255;
      }
      for (var go = 0; go < 2; go++) { // a square filled by a drawing takes the paper's colour from its brightest neighbour
        var o = new Uint8ClampedArray(m.data), sum = function (q) { return o[q] + o[q + 1] + o[q + 2]; };
        for (by = 0; by < bh; by++) for (bx = 0; bx < bw; bx++) { var me = (by * bw + bx) * 4, best = me; for (yy = Math.max(0, by - 1); yy <= Math.min(bh - 1, by + 1); yy++) for (xx = Math.max(0, bx - 1); xx <= Math.min(bw - 1, bx + 1); xx++) { k = (yy * bw + xx) * 4; if (sum(k) > sum(best)) best = k; } for (ch = 0; ch < 3; ch++) m.data[me + ch] = o[best + ch]; }
      }
      sx.putImageData(m, 0, 0); var big = canvas(W, H), gx = ctx(big); gx.imageSmoothingQuality = "high"; gx.drawImage(s, 0, 0, W, H); B = gx.getImageData(0, 0, W, H).data;
    }
    var f = 1 + (v.contrast || 0) / 100, add = (v.bright || 0) * 1.1, lut = new Uint8ClampedArray(256); for (i = 0; i < 256; i++) lut[i] = (i - 128) * f + 128 + add;
    for (i = 0; i < p.length; i += 4) for (k = 0; k < 3; k++) { var q = p[i + k]; if (B) q = 255 * Math.pow(Math.min(1, q / (0.92 * Math.max(60, B[i + k]))), 1.35) | 0; /* the paper goes white, the print a little darker */ p[i + k] = lut[q]; }
    x.putImageData(D, 0, 0); return c;
  }

  function paper(x, c) { if (S && S.alpha) return; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); }
  function clear(c) { var p = ctx(c).getImageData(0, 0, c.width, c.height).data; for (var i = 3; i < p.length; i += 4) if (p[i] < 250) return true; return false; }

  window.photoEdit = function (src, opt) {
    var alpha = !!(opt && opt.alpha);
    return new Promise(function (done, fail) {
      var im = new Image(); im.onerror = function () { fail(new Error("photo")); };
      im.onload = function () {
        if (!dlg) build();
        var z = Math.min(1, (alpha ? 1400 : MAX) / Math.max(im.naturalWidth, im.naturalHeight)), c = canvas(im.naturalWidth * z, im.naturalHeight * z), x = ctx(c);
        if (!alpha) { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); } x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height);
        dlg.classList.toggle("alpha", alpha); S = { alpha: alpha, base: c, old: [], v: {}, tool: "cut", q: null, moved: false, done: done };
        document.documentElement.style.overflow = "hidden"; dlg.showModal(); dlg.focus(); pick("cut");
      };
      im.src = src;
    });
  };
})();
