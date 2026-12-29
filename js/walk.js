// WALK-IN HALL: places the pieces of the room (metres) and moves one camera along the stops while the guest scrolls. walk-gl.js draws
// it on the graphics chip; in the owner's preview (texts are tapped there) and without WebGL2 the same pieces are moved with CSS.
(() => {
  const wk = document.querySelector(".wk"); if (!wk) return;
  const view = wk.querySelector(".wk-view"), world = wk.querySelector(".wk-w"), b = document.body, cover = document.getElementById("cover");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, A = world.dataset.a, EYE = 1.5, GAP = 2.9, OUT = 1.95, HALF = 2.9, TALL = 4.5;
  // behind the cover the page stands still at its top: a browser that goes back to an old scroll place after a reload would show no hall
  if (cover) { try { history.scrollRestoration = "manual"; } catch {} const top = () => { if (!b.classList.contains("opened") && scrollY) scrollTo({ top: 0, behavior: "instant" }); }; top(); addEventListener("load", top); addEventListener("pageshow", top); addEventListener("scroll", top, { passive: true }); }
  let GL = null; const PX = JSON.parse(world.dataset.px), seenMode = /[?&]preview=1/.test(location.search);
  const sharp = (root) => root.querySelectorAll("img[data-src]").forEach((i) => { i.src = i.dataset.src; i.removeAttribute("data-src"); }) || root.querySelectorAll("video[data-p]").forEach((v) => { v.poster = v.dataset.p; });
  const stops = [...world.querySelectorAll(".wk-o[data-s]")], N = stops.length, END = -(3.2 + GAP * N + 5.2); // the stage
  const items = []; let U = 200, P = 600, cams = [];
  const put = (el, x, z, ry = 0, y = 0) => { items.push({ el, x, z, ry, y, k: el.dataset.k, n: items.length }); };
  // outdoors: the flower arch at z = 0, two velvet curtains that close it, flower beds along the carpet; more wall on wide screens
  const one = (k) => world.querySelector(`[data-k="${k}"]`), facade = one("facade"), drapes = [one("drape"), one("drape").cloneNode(true)], front = world.querySelector('[data-at="front"]'), end = world.querySelector('[data-at="end"]');
  put(facade, 0, 0); facade.after(drapes[1]); drapes.forEach((el, i) => items.push({ el, x: 0, y: 0, z: -.12, k: "drape", n: items.length, drape: i ? 1 : -1 }));
  const bed = one("bed"); [[-2.75, 1.5], [2.8, 1.6], [-3.3, 3.4], [3.35, 3.5]].forEach(([x, z], i) => { const e = i ? bed.cloneNode(true) : bed; if (i) facade.after(e); put(e, x, z); });
  if (innerWidth > innerHeight * .68) for (const x of [-5.2, 5.2, -8.35, 8.35]) { const e = wk.querySelector("template").content.firstElementChild.cloneNode(true); facade.before(e); put(e, x, -.02); }
  const ground = document.createElement("div"); ground.className = "wk-ground"; world.prepend(ground);
  stops.forEach((el, i) => { const s = Number(el.dataset.s); put(el, s * 1.62, -(3.2 + GAP * i), -s * 38); items.at(-1).face = .6; });
  put(one("stage"), 0, END, 0, .32); put(one("arch"), 0, END + 1.95); // the back wall stands on two steps; pillars and drawn cloths in front of them
  items.push({ el: front, at: "front", n: 98, x: 0, y: 0, z: .14, hang: [3.05, 4.85, 1.15] }, { el: end, at: "end", n: 99, x: 0, y: 0, z: END + .5, hang: [2.0, 4.36, 1.75] }); // width, height of the beam, how low it may reach (metres)
  // flower urns and lamps between the stops
  const copy = (k, x, z, y) => { const e = world.querySelector(`[data-k="${k}"]`).cloneNode(true); world.append(e); put(e, x, z, 0, y); items.at(-1).face = 1; };
  for (let i = 0; i < N; i++) { const s = Number(stops[i].dataset.s); copy("urn", -s * 2.2, -(3.2 + GAP * i), 0); }
  for (let z = -4.5; z > END + 3; z -= 6) copy("lamp", 0, z, TALL - 1.45); // in the middle of every second ceiling tray
  world.querySelectorAll('.wk-o[data-k="urn"],.wk-o[data-k="lamp"]').forEach((e) => { if (!items.some((i) => i.el === e)) e.remove(); });
  // walls, floor, ceiling: flat pictures side by side
  const flats = []; const flat = (src, w, h, tf, z, side = 0, more) => { flats.push({ k: src, z, s: side, ...more }); const i = new Image(); i.dataset.src = PX[src][1]; i.alt = ""; i.style.cssText = `width:${w}em;height:${h}em;left:${-w / 2}em;top:${-h / 2}em;position:absolute`; world.prepend(i); items.push({ el: i, flat: tf, z }); };
  for (let z = 12; z > END - 1; z -= 3) { if (z <= 0) for (const s of [-1, 1]) flat("wall", 3.02, TALL, (u) => `translate3d(${s * HALF * u}px,${-TALL / 2 * u}px,${(z - 1.5) * u}px) rotateY(${-s * 90}deg)`, z, s); flat("floor", 6, 3.02, (u) => `translate3d(0,0,${(z - 1.5) * u}px) rotateX(90deg)`, z); if (z <= 0) flat("ceiling", 6, 3.02, (u) => `translate3d(0,${-TALL * u}px,${(z - 1.5) * u}px) rotateX(-90deg)`, z); }
  // the two steps of the stage, with the carpet running up over them
  for (const [z, y, d] of [[END + 1.6, .32, 1.6], [END + 1.9, .16, .3]]) { flat("floor", 6, d, (u) => `translate3d(0,${-y * u}px,${(z - d / 2) * u}px) rotateX(90deg)`, z, 0, { y, d }); flat("riser", 6, .16, (u) => `translate3d(0,${(.08 - y) * u}px,${z * u}px)`, z, 0, { y: y - .16 }); }

  // the names, the date and the time as solid gold letters (gold3d.js), each word floating by itself and swinging a little (no threads: the owner's wish); the text
  // under them stays for reading and editing
  const solid = () => window.Gold3D && [front, end].forEach((h, hi) => {
    const box = h.firstElementChild, item = items.find((i) => i.el === h), list = []; box.querySelectorAll(".wk-sw").forEach((e) => e.remove()); box.style.transform = "";
    const off = (e) => { let x = 0, y = 0; while (e && e !== box) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return [x, y]; }, done = [];
    const ns = [...box.querySelectorAll(".g3t.n")], sizeOf = (el) => parseFloat(getComputedStyle(Gold3D.deep(el)).fontSize); box.classList.remove("stack");
    if (ns.length > 1 && ns.some((el) => Gold3D.read(el, 375, sizeOf(el)).size < 40)) box.classList.add("stack"); // long names: one under the other
    box.querySelectorAll(".g3t").forEach((el) => {
      el.style.cssText = ""; const room = el.classList.contains("n") && ns.length > 1 && !box.classList.contains("stack") ? 375 : el.closest("small") ? 262 : 790;
      const R = Gold3D.read(el, room, sizeOf(el)); if (!R.lines.length) return;
      const g = Gold3D.make(R.lines, { font: R.font, latin: R.latin, size: R.size, metal: "gold", gap: 1.45, dpr: hi ? 1 : 1.2 }); el.classList.add("solid"); el.style.cssText = `min-height:${g.h - 2 * g.pad}px;width:${g.w - 2 * g.pad}px;white-space:nowrap`; done.push([el, g, R.size]);
    });
    done.forEach(([el, g, size], i) => { // measured after every word has its size
      const [x, y] = off(el), w = document.createElement("div"), top = y + (el.offsetHeight - g.h) / 2, k = g.face1.width / g.w, n = Math.max(3, Math.round(size * .09 * k)), tt = 5 + (i * 1.37) % 3, dd = (i * 1.9) % 5, left = x + (el.offsetWidth - g.w) / 2; w.className = "wk-sw"; w.setAttribute("aria-hidden", "true");
      w.style.cssText = `left:${x + (el.offsetWidth - g.w) / 2}px;width:${g.w}px;height:${top + g.h + n / k}px;--t:${5 + (i * 1.37) % 3}s;--d:${-(i * 1.9) % 5}s`;
      const layer = (cls, draw) => { const c = document.createElement("canvas"); c.width = g.face1.width; c.height = g.face1.height + n; c.className = cls; draw(c.getContext("2d")); w.append(c); return c; };
      const a = layer("a", (q) => { q.shadowColor = "rgba(20,4,2,.55)"; q.shadowBlur = 7 * k; q.shadowOffsetY = 5 * k; q.drawImage(g.back, 0, n); q.shadowColor = "transparent"; for (let j = n - 1; j > 0; j--) q.drawImage(j > n * .6 ? g.back : g.side, 0, j); q.drawImage(g.face1, 0, 0); });
      const b2 = layer("b", (q) => q.drawImage(g.face2, 0, 0)); if (!GL) return box.append(w);
      list.push({ a: GL.tex(a), b: GL.tex(b2), l: left, w: g.w, y: top, h: g.h + n / k, t: tt, d: dd });
    });
    const ph = box.querySelector(".photo-wrap");
    fitHang(); if (GL) { item.words = list; if (ph) emblem(ph, ...off(ph)).then((w) => { if (w && GL) { item.words = [...list, w]; GL.wake(); } }); GL.wake(); }
  });
  // the ជាគូ emblem, the owner's picture in the gold ring, or the letters in it: one picture for the graphics chip
  async function emblem(ph, x, y) {
    const m = ph.querySelector(".monogram"); if (!m) return null; const N = 460, c = document.createElement("canvas"), q = c.getContext("2d"), im = m.querySelector("img"), whole = m.matches(".emb,.in-frame"); c.width = c.height = N;
    const draw = async (u, w, cover) => { const p = u && await GL.bitmap(u); if (!p) return; const k = Math[cover ? "max" : "min"](w / p.width, w / p.height), o = (N - w) / 2, pos = cover ? getComputedStyle(im).objectPosition.split(" ").map((v) => parseFloat(v) / 100) : [.5, .5]; q.save(); if (cover) { q.beginPath(); q.arc(N / 2, N / 2, w / 2, 0, 7); q.clip(); } q.drawImage(p, o + (w - p.width * k) * pos[0], o + (w - p.height * k) * pos[1], p.width * k, p.height * k); q.restore(); };
    if (!whole) await draw(PX.ring[1], N); if (im) await draw(im.dataset.src || im.src, whole ? N : N * .62, !whole); else { const t = m.textContent.trim(); if (t) { const e = m.querySelector("span") || m, f = getComputedStyle(e).fontFamily, g = Gold3D.make([t], { font: f, size: 150, dpr: 1 }), k = Math.min(1, N * .6 / (g.w - 2 * g.pad), N * .5 / (g.h - 2 * g.pad)); q.drawImage(g.face1, (N - g.w * k) / 2, (N - g.h * k) / 2, g.w * k, g.h * k); } }
    return { a: GL.tex(c), l: x, w: 230, y, h: 230, ay: y - 400, t: 5.8, d: 0 };
  }
  function fitHang() { for (const i of items) if (i.hang) { const [w, top, low] = i.hang, box = i.el.firstElementChild, room = (top - low) / w * 800, k = i.fit = Math.min(1, room / Math.max(1, box.offsetHeight)); box.style.transform = k < 1 ? `scale(${k.toFixed(3)})` : ""; } } // much text: smaller, never down to the chairs
  if (window.Gold3D) Promise.all([...world.querySelectorAll(".g3t")].map((e) => Promise.all([getComputedStyle(Gold3D.deep(e)).fontFamily, getComputedStyle(e).getPropertyValue("--fl")].map((f) => document.fonts.load("40px " + f, e.textContent))).catch(() => {}))).then(() => document.fonts.ready).then(solid);

  // the camera at each stop: [x, height, z, turn]
  function layout() {
    const w = view.clientWidth, h = view.clientHeight; P = Math.max(h * .82, 420);
    const fit = (wide, tall) => Math.max(wide * P / (w * .94), tall * P / (h * .74)); // how many "px per metre" of distance a piece needs
    U = Math.min(h * .3, w * .56); view.style.fontSize = U + "px"; view.style.setProperty("--p", P + "px");
    ground.style.transform = `translate3d(0,${.02 * U}px,${7 * U}px) rotateX(90deg)`;
    if (GL) GL.layout(P); else for (const i of items) i.a = null; if (!GL) for (const i of items) if (i.hang) { const k = i.hang[0] * U / 800; i.tf = (up) => `translate3d(${-400 * k}px,${-(i.hang[1] + up) * U}px,${i.z * U}px) scale(${k})`; i.el.style.transform = i.tf(0); } else if (!i.drape) i.el.style.transform = i.flat ? i.flat(U) : `translate3d(${i.x * U}px,${-i.y * U}px,${i.z * U}px)` + (i.ry ? ` rotateY(${i.ry}deg)` : "");
    const d0 = fit(4.5, 6.6); cams = [[0, Math.max(1.6, .215 * h * d0 / P), d0 + .14, 0], [0, EYE + .3, -.35, 0]]; // in front of the entrance, then just inside
    stops.map((e) => items.find((i) => i.el === e)).forEach((i) => { const t = i.ry * Math.PI / 180, k = i.el.dataset.k, low = k === "qr" || k === "desk", d = low ? fit(1.85, 1.9) : k === "tvl" ? fit(1.95, 2.4) : fit(1.66, 2.4);
      cams.push([i.x + Math.sin(t) * d, low ? 1.0 : 1.26, i.z + Math.cos(t) * d, i.ry]); });
    world.querySelectorAll(".wk-bd").forEach((e) => { let k = 1; e.style.fontSize = ""; while (e.scrollHeight > e.clientHeight + 1 && k > .6) e.style.fontSize = `${(k -= .05) * .01}em`; }); // a long programme: smaller
    cams.push([0, 2.12, END + Math.max(fit(3.7, 4.3), 6.1), 0]); gate = -1; curve(); now = -1; see(); draw();
  }
  // One smooth path through all the stops: every value (place, height, turn) runs on a curve without corners, so the walk never
  // stops dead and never starts with a jerk; it only goes a little slower in front of each piece.
  let slopes = [], gate = -1;
  const curve = () => { const d = cams.slice(1).map((c, i) => c.map((q, k) => q - cams[i][k])); slopes = cams.map((c, i) => c.map((_, k) => { const p = i && d[i - 1][k], n = i < d.length && d[i][k]; return !p || !n || p * n < 0 ? 0 : 2 * p * n / (p + n); })); };
  const CALM = .35, slow = (f) => f - CALM * Math.sin(2 * Math.PI * f) / (2 * Math.PI);
  let at = 0, now = -1, want = 0, mid = 0, on = false, last = 0, hold = false;
  let here = null, glide = 0;
  function camera(v, way) { // way: a place that is not on the path (the straight walk of "Skip")
    const i = Math.max(0, Math.min(cams.length - 2, Math.floor(v))), f = slow(Math.max(0, Math.min(1, v - i))), a = cams[i], c = cams[i + 1], f2 = f * f, f3 = f2 * f;
    const [x, y, z, r] = here = way || a.map((q, k) => (2 * f3 - 3 * f2 + 1) * q + (f3 - 2 * f2 + f) * slopes[i][k] + (3 * f2 - 2 * f3) * c[k] + (f3 - f2) * slopes[i + 1][k]);
    const s01 = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, g = Math.min(v, 1), open = s01(g / .55), rise = s01((g - .04) / .5), fade = 1 - s01((g - .16) / .3);
    if (GL) return GL.camera(x, y, z, r, v, { open, rise, fade });
    world.style.transform = `translateZ(${P}px) rotateY(${(-r).toFixed(3)}deg) translate3d(${(-x * U).toFixed(2)}px,${(y * U).toFixed(2)}px,${(-z * U).toFixed(2)}px)`;
    const R = r * Math.PI / 180;
    for (const o of items) { // what lies behind the camera is not drawn
      const depth = o.flat ? z - (o.z - 3) : (z - o.z) * Math.cos(R) + (x - (o.x || 0)) * Math.sin(R), v2 = depth > .12 ? "" : "hidden";
      if (o.v !== v2) o.el.style.visibility = o.v = v2;
      // flower urns and lamps always turn their front to the guest (a flat picture never looks squeezed or tilted); boards, tables and
      // televisions turn most of the way and stand exactly straight at their own stop. The foot stays where it is.
      if (o.face && !v2) { const a = (o.ry + (r - o.ry) * o.face).toFixed(2); if (o.a !== a) { o.a = a; o.el.style.transform = `translate3d(${o.x * U}px,${-o.y * U}px,${o.z * U}px) rotateY(${a}deg)`; } }
    }
    // the curtains part and the words rise as the guest walks in
    if (g !== gate) { gate = g; const f = items.find((o) => o.el === front);
      for (const o of items) if (o.drape) o.el.style.transform = `translate3d(${o.drape * (1.98 - .98 * (1 - .8 * open)) * U}px,0,${o.z * U}px) scaleX(${(o.drape * (1.06 - .86 * open)).toFixed(4)})`;
      front.style.transform = f.tf(rise * 2.4); front.style.opacity = fade.toFixed(3); front.style.pointerEvents = g > .2 ? "none" : ""; }
    front.classList.toggle("off", v > .6); end.classList.toggle("off", v < cams.length - 2.6);
  }
  // a customer's file from their storage address: the same file from this site (a page may draw pixels only from here, or from a
  // place that allows it, as the demo's films do)
  function own(u) { const m = /^https?:\/\/[^?]*(\/uploads\/\d+\/[\w.-]+)$/.exec(u); return m ? m[1] : u; }
  function films(root) { root.querySelectorAll(".wk-tv video").forEach((v) => { v.crossOrigin = "anonymous"; const u = v.getAttribute("src"), o = own(u); if (o !== u) v.src = o; }); }
  let warm = false;
  const pages = () => { warm = true; [...document.querySelectorAll(".inv-card>section:not(.hero) img[loading=lazy]")].slice(0, 12).forEach((i) => (i.loading = "eager")); }; // the pages after the hall: their first photos, before the guest comes out
  function draw() { if (at !== now) { now = at; camera(at); tv(); if (!warm && at > cams.length - 3) pages(); } }
  // the camera follows the finger softly: two gentle steps one after the other (no sudden start, no sudden stop), never faster than a walk
  const TAU = .11, FAST = 2.4;
  function tick(t) {
    const dt = Math.min(.05, Math.max(.001, (t - last) / 1000)), k = 1 - Math.exp(-dt / TAU); last = t;
    mid += (want - mid) * k; const m = FAST * dt; at += Math.max(-m, Math.min(m, (mid - at) * k));
    if (Math.abs(want - at) < .0006 && Math.abs(want - mid) < .0006) { at = mid = want; on = false; }
    if (glide) return void (on = false); draw(); if (on) requestAnimationFrame(tick);
  }
  // the room stays in its place while the page scrolls (position: sticky). In a browser that lets it scroll away it is fixed to the
  // screen while the guest walks, and set down at the end of the walk
  let byHand = "";
  function stay() {
    const r = wk.getBoundingClientRect(), span = r.height - view.offsetHeight, past = Math.max(0, Math.min(span, -r.top)), off = () => Math.abs(view.getBoundingClientRect().top - wk.getBoundingClientRect().top - past) > 4, set = (p, top) => { view.style.position = p; view.style.top = top + "px"; view.style.left = p === "fixed" ? r.left + "px" : ""; view.style.width = p === "fixed" ? r.width + "px" : ""; };
    if (!byHand && off()) { byHand = "fixed"; wk.parentNode.style.willChange = "auto"; }
    if (byHand) { const walking = past > 0 && past < span && byHand === "fixed"; set(walking ? "fixed" : "relative", walking ? 0 : past); if (walking && off()) { byHand = "moved"; set("relative", past); } }
  }
  let wait = false;
  function see() {
    wait = false; if (!b.classList.contains("opened")) return draw(); stay();
    const r = wk.getBoundingClientRect(), span = r.height - view.clientHeight; b.classList.toggle("wk-in-hall", r.bottom > innerHeight * .6); away = r.bottom < innerHeight * .4;
    if (hold) { if (r.bottom > 0) return tv(); hold = false; }
    if (glide || b.classList.contains("wk-entering")) return;
    want = Math.max(0, Math.min(1, -r.top / span)) * (cams.length - 1);
    if (calm || r.bottom <= 0 || now < 0) { at = mid = want; draw(); tv(); } else if (!on && want !== at) { on = true; last = performance.now() - 16; requestAnimationFrame(tick); } else tv();
  }
  addEventListener("scroll", () => { if (!wait) { wait = true; requestAnimationFrame(see); } }, { passive: true });

  // televisions: the couple's uploaded videos play without sound only while the guest stands in front of them
  films(world); let away = false; const tvs = stops.map((o, i) => ({ o, i: i + 2 })).filter((s) => s.o.querySelector(".wk-tv"));
  function tv() { if (!b.classList.contains("opened") || calm) return; for (const s of tvs) { if (!s.pre && !away && at > s.i - 1.7) { s.pre = true; const v = s.o.querySelector("video"); v.preload = "auto"; v.load(); } /* ready before the guest stands there */ const go = !away && !hold && !document.hidden && Math.abs(at - s.i) < .62; if (s.go !== go) { s.go = go; const v = s.o.querySelector("video"); if (go) v.play().catch(() => {}); else v.pause(); } } }
  for (const e of ["playing", "pause"]) world.addEventListener(e, (x) => x.target.parentNode.classList.toggle("on", e === "playing"), true);
  // a film whose shape the server could not tell: look at its first picture and take the other television when it does not fit
  tvs.filter((s) => s.o.dataset.poster).forEach((s) => { const i = new Image(); i.onload = () => { const k = i.naturalHeight > i.naturalWidth ? "tvp" : "tvl"; if (k === s.o.dataset.k) return; s.o.dataset.k = k; s.o.replaceChildren(s.o.querySelector("template").content.cloneNode(true)); films(s.o); s.pre = false; s.go = null; if (GL) content(); else sharp(world); layout(); }; i.src = s.o.dataset.poster; });
  document.addEventListener("visibilitychange", tv);
  // the pictures with the place where each is first needed (stops count as in cams), then what is written on them
  const A1 = {}; for (const k in PX) if (k !== "ring") A1[k] = [...PX[k], { facade: 0, drape: 0, bed: 0, floor: 0, fside: .1, wall: 1, ceiling: 1, lamp: 1.2, urn: 1.5, stage: N + 1.5, arch: N + 1.4, riser: N + 2 }[k] ?? Math.min(...stops.map((e, i) => (e.dataset.k === k ? i + 2 : 99)))];
  for (const k in A1) if (A1[k][2] > 90 && !stops.some((e) => e.dataset.poster) || k === "fside" && !items.some((i) => i.k === k)) delete A1[k];
  const plain = () => { GL = null; view.classList.add("css"); sharp(world); layout(); solid(); now = -1; draw(); };
  if (!seenMode && window.WalkGL) GL = WalkGL(view, world, { pictures: A1, items, flats, at: JSON.parse(world.dataset.at), TALL, HALF, calm, own, away: () => away, plain });
  if (GL) wk.gl = GL; else { view.classList.add("css"); sharp(world); }
  function content() { if (GL) stops.forEach((el, i) => { const it = items.find((o) => o.el === el), box = el.querySelector(".wk-in"), n = (p) => parseFloat(box.style[p]); it.k = el.dataset.k; if (!box) return;
    const h = n("height"), bx = it.box = [n("left") * 1.5, -(n("top") * 1.5) - h, n("width"), h], tvb = box.querySelector(".wk-tv"), pc = box.querySelector(".wk-pc"), put = (c) => { it.page = GL.tex(c); GL.wake(); };
    if (tvb) { const v = tvb.querySelector("video"); it.film = { v, t: null, live: null, get on() { return tvb.classList.contains("on"); } }; if (v.dataset.p) GL.later(i + 2, () => GL.bitmap(v.dataset.p), (c) => { if (!it.film.t) it.film.t = GL.tex(c); }); return; }
    GL.later(i + 2, () => GL.snap(box, Math.round(Math.min(1024, Math.max(700, bx[2] * 760))), ".wk-pc p"), put);
    if (pc) pc.querySelectorAll("p").forEach((p, j) => GL.later(i + 2, () => GL.snap(p, 640), (c) => { const a = box.getBoundingClientRect(), r = p.getBoundingClientRect(), k = bx[2] / a.width; (it.cards = it.cards || [])[j] = { t: GL.tex(c), b: [bx[0] + (r.left - a.left) * k, bx[1] + (a.bottom - r.bottom) * k, r.width * k, r.height * k] }; it.cards = it.cards.filter(Boolean); }));
  }); }
  let W = 0; const size = () => { if (innerWidth !== W || innerWidth > 700) { const c = W && innerWidth !== W; W = innerWidth; layout(); if (c) fitHang(); } }; addEventListener("resize", size); size();
  if (GL) { GL.start(); (document.readyState === "complete" ? document.fonts.ready : new Promise((r) => addEventListener("load", r)).then(() => document.fonts.ready)).then(content).then(() => setTimeout(GL.rest, 900)); }
  const step = (n) => { const r = wk.getBoundingClientRect(), span = r.height - view.clientHeight, k = cams.length - 1; return scrollY + r.top + span * n / k; };
  const go = (y) => scrollTo({ top: y, behavior: calm ? "instant" : "smooth" });
  let run = 0, to = 0; const stop = () => { if (run) cancelAnimationFrame(run); run = 0; if (hold) { hold = false; see(); } };
  for (const e of ["wheel", "touchstart", "keydown"]) addEventListener(e, stop, { passive: true });
  // the arrow: a calm walk to the next piece; a second tap while walking goes one further
  wk.querySelector(".wk-go").addEventListener("click", () => {
    const n = run ? to + 1 : Math.floor(want + .02) + 1; if (n > cams.length - 1) return leave(); if (run) cancelAnimationFrame(run); to = n;
    const y0 = scrollY, y1 = step(n), t0 = performance.now(), D = 1500; if (calm) return go(y1);
    const f = (t) => { const q = Math.max(0, Math.min(1, (t - t0) / D)); scrollTo({ top: y0 + (y1 - y0) * (.5 - Math.cos(Math.PI * q) / 2), behavior: "instant" }); run = q < 1 ? requestAnimationFrame(f) : 0; }; run = requestAnimationFrame(f);
  });
  // out of the hall: the room stays still and slides away, instead of rushing past everything in it
  function leave(el) {
    if (run) cancelAnimationFrame(run); run = 0; hold = true; tv();
    const y = scrollY + wk.getBoundingClientRect().bottom; if (scrollY < y - innerHeight) scrollTo({ top: y - innerHeight, behavior: "instant" });
    go(el ? scrollY + el.getBoundingClientRect().top - 20 : y);
  }
  // "Skip": straight down the red carpet to the stage, past everything; there (or tapped again on the way) it leaves the hall
  wk.querySelector(".wk-skip").addEventListener("click", () => {
    const k = cams.length - 1; if (glide || calm || want > k - .5 || b.classList.contains("wk-entering")) { if (glide) { cancelAnimationFrame(glide); glide = 0; arrive(); } return leave(); }
    if (run) cancelAnimationFrame(run); run = 0; const c0 = here.slice(), c1 = cams[k], v0 = at, t0 = performance.now(), D = 1400 + 130 * Math.abs(c1[2] - c0[2]), s01 = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    glide = 1; scrollTo({ top: step(k), behavior: "instant" });
    const f = (t) => { const q = Math.max(0, Math.min(1, (t - t0) / D)), e = s01(q), m = s01(q / .45); // first back to the middle of the carpet and facing the stage
      camera(v0 + (k - v0) * e, [c0[0] + (c1[0] - c0[0]) * m, c0[1] + (c1[1] - c0[1]) * e, c0[2] + (c1[2] - c0[2]) * e, c0[3] + (c1[3] - c0[3]) * m]);
      if (q < 1) glide = requestAnimationFrame(f); else { glide = 0; arrive(); } };
    glide = requestAnimationFrame(f);
  });
  function arrive() { at = mid = want = cams.length - 1; now = -1; draw(); see(); }
  const under = (e) => { if (!GL || e.target !== GL.canvas) return null; const r = view.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return stops.map((el) => items.find((i) => i.el === el)).filter((i) => i.box && i.w > .3).sort((a, c) => a.w - c.w).filter((i) => { const q = GL.box(i, i.box); return q && x > q.left && x < q.right && y > q.top && y < q.bottom; }).map((i) => i.el.querySelector("[data-go]"))[0]; };
  if (GL && matchMedia("(hover:hover)").matches) view.addEventListener("mousemove", (e) => { view.style.cursor = under(e) ? "pointer" : ""; }, { passive: true });
  wk.addEventListener("click", (e) => { const t = e.target.closest("[data-go]") || under(e), s = t && document.getElementById(t.dataset.go); if (!s) return; const v = t.dataset.v && s.querySelectorAll(".vid-up video")[t.dataset.v]; leave(t.dataset.v > 0 && v ? v : s); if (v) v.play().catch(() => {}); });
  // "Walk in": the curtains part and the guest walks through the arch, on to the first piece (the couple's photo), and stops in front
  // of it; then the scroll, already at that place, takes over (a finger on the way takes over at once, inside the hall). Scrolling
  // back up leads out to the entrance again: it is one room, not a cover and a page.
  if (cover) new MutationObserver((_, o) => {
    if (!cover.classList.contains("opening")) return; o.disconnect(); b.classList.add("wk-entering");
    const F = stops.length ? 2 : 1, t0 = performance.now(), D = calm ? 800 : F > 1 ? 6400 : 4200, done = () => { if (!b.classList.contains("opened")) return setTimeout(done, 60); for (const e of TOUCH) removeEventListener(e, take); if (scrollY < step(at)) scrollTo({ top: step(at), behavior: "instant" }); mid = want = at; b.classList.remove("wk-entering"); see(); };
    let taken = false; const TOUCH = ["wheel", "touchstart", "keydown"], take = () => { if (at >= 1) taken = true; }; for (const e of TOUCH) addEventListener(e, take, { passive: true });
    const run = (t) => { const q = Math.max(0, Math.min(1, (t - t0) / D)); if (taken) return done(); at = F * (calm ? Math.round(q) : q * q * (3 - 2 * q)); draw(); if (q < 1) requestAnimationFrame(run); else done(); };
    requestAnimationFrame(run);
  }).observe(cover, { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(() => { if (!b.classList.contains("wk-entering")) see(); }).observe(b, { attributes: true, attributeFilter: ["class"] });
})();
