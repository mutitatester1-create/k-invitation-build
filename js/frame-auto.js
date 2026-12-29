// Admin > Frame masks: finds a frame picture's opening by itself (views/admin/frame-mask-edit.ejs). From the middle of the opening it looks out
// in every direction to where the frame begins and goes a little way under it, so no gap shows between the photo and the frame.
// frameAuto(img) -> [shape] in % of the picture (src/framelib.js), or null when the middle is not see-through.
window.frameAuto = function (img) {
  var W = 480, H = Math.max(40, Math.round(W * img.naturalHeight / img.naturalWidth)), c = document.createElement("canvas"), g, d;
  if (H > 900) { W = Math.round(W * 900 / H); H = 900; }
  c.width = W; c.height = H; g = c.getContext("2d", { willReadFrequently: true });
  try { g.drawImage(img, 0, 0, W, H); d = g.getImageData(0, 0, W, H).data; } catch (e) { return null; }
  var solid = new Uint8Array(W * H), i, x, y; for (i = 0; i < W * H; i++) solid[i] = d[i * 4 + 3] > 150 ? 1 : 0;
  // the biggest see-through part that is closed all round; its middle is where to look from
  var seen = new Uint8Array(W * H), best = null, st = [];
  for (var s0 = 0; s0 < W * H; s0 += 7) {
    if (solid[s0] || seen[s0]) continue;
    var n = 0, sx = 0, sy = 0, edge = false; st.push(s0); seen[s0] = 1;
    while (st.length) {
      i = st.pop(); x = i % W; y = (i - x) / W; n++; sx += x; sy += y; if (!x || !y || x === W - 1 || y === H - 1) edge = true;
      if (x && !solid[i - 1] && !seen[i - 1]) { seen[i - 1] = 1; st.push(i - 1); } if (x < W - 1 && !solid[i + 1] && !seen[i + 1]) { seen[i + 1] = 1; st.push(i + 1); }
      if (y && !solid[i - W] && !seen[i - W]) { seen[i - W] = 1; st.push(i - W); } if (y < H - 1 && !solid[i + W] && !seen[i + W]) { seen[i + W] = 1; st.push(i + W); }
    }
    if (!edge && n > W * H * .06 && (!best || n > best.n)) best = { n: n, x: sx / n, y: sy / n };
  }
  var cx = best ? best.x : W / 2, cy = best ? best.y : H / 2, at = function (px, py) { px = Math.round(px); py = Math.round(py); return px < 0 || py < 0 || px >= W || py >= H ? -1 : solid[py * W + px]; };
  if (at(cx, cy) !== 0) return null;
  var N = 180, R = [], miss = 0, a, r, v;
  for (i = 0; i < N; i++) {
    a = i / N * 2 * Math.PI; var co = Math.cos(a), si = Math.sin(a), hit = 0;
    for (r = 4; (v = at(cx + co * r, cy + si * r)) !== -1; r += .5) if (v && at(cx + co * (r + 1), cy + si * (r + 1)) === 1) { hit = r; break; }
    if (!hit) { R.push(null); miss++; continue; }
    var th = 0; while (th < W * .06 && at(cx + co * (hit + th), cy + si * (hit + th)) === 1) th += .5;
    R.push(hit + Math.min(th * .55, W * .022));
  }
  if (miss > N * .6) return null;
  // an open side (a wreath): straight on from what is seen on both sides of it
  for (i = 0; i < N; i++) if (R[i] === null) { var p = 1, q = 1; while (R[(i - p + N) % N] == null) p++; while (R[(i + q) % N] == null) q++; R[i] = -((R[(i - p + N) % N] < 0 ? -R[(i - p + N) % N] : R[(i - p + N) % N]) * q + Math.abs(R[(i + q) % N]) * p) / (p + q); }
  R = R.map(Math.abs);
  var P = R.map(function (r, i) { var a = i / N * 2 * Math.PI; return [(cx + Math.cos(a) * r) / W * 100, (cy + Math.sin(a) * r) / H * 100]; });
  // nearly an oval? then one oval, easy to pull into shape
  var xs = P.map(function (q) { return q[0]; }), ys = P.map(function (q) { return q[1]; }), l = Math.min.apply(0, xs), rr = Math.max.apply(0, xs), t = Math.min.apply(0, ys), b = Math.max.apply(0, ys), r2 = function (n) { return Math.round(n * 100) / 100; };
  var o = { t: "oval", cx: r2((l + rr) / 2), cy: r2((t + b) / 2), rx: r2((rr - l) / 2), ry: r2((b - t) / 2) };
  if (P.every(function (q) { return Math.abs(Math.hypot((q[0] - o.cx) / o.rx, (q[1] - o.cy) / o.ry) - 1) < .035; })) return [o];
  // fewer corners, the same outline
  var keep = function (A) { if (A.length < 3) return A; var f = A[0], e = A[A.length - 1], L = Math.hypot(e[0] - f[0], e[1] - f[1]) || 1e-6, m = 0, k = 0; for (var i = 1; i < A.length - 1; i++) { var D = Math.abs((e[0] - f[0]) * (f[1] - A[i][1]) - (f[0] - A[i][0]) * (e[1] - f[1])) / L; if (D > m) { m = D; k = i; } } return m < .35 ? [f, e] : keep(A.slice(0, k + 1)).slice(0, -1).concat(keep(A.slice(k))); };
  var half = N / 2, out = keep(P.slice(0, half + 1)).slice(0, -1).concat(keep(P.slice(half).concat([P[0]])).slice(0, -1));
  return [{ t: "poly", p: out.map(function (q) { return [r2(q[0]), r2(q[1])]; }) }];
};
