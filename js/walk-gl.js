// WALK-IN HALL, drawn by the graphics chip (WebGL2). walk.js decides where everything stands and where the guest is; this file only
// draws it: one canvas, every picture is uploaded once, a frame is about 80 flat pictures. A browser that moves the same pictures
// with CSS draws them again and again while they come nearer, which is slow and leaves holes on phones.
// Pictures come as the guest goes: first a very small copy of everything, then the sharp ones in the order of the walk. The entrance
// and the first stop come at once; the rest follows while the guest still reads the cover, so nothing has to load on the way.
// No WebGL2, or the chip gives up: returns null / calls api.plain(), and walk.js moves the pictures with CSS as before.
window.WalkGL = (view, world, api) => {
  const cv = document.createElement("canvas"); cv.className = "wk-gl"; cv.setAttribute("aria-hidden", "true");
  let gl; try { gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, depth: false, powerPreference: "high-performance" }); } catch {} if (!gl) return null;
  const VS = `#version 300 es
in vec2 q;uniform vec3 O,A,B,C;uniform vec4 R;uniform float S;out vec2 uv;
void main(){vec3 p=O+A*q.x+B*q.y-C;float x=p.x*R.y-p.z*R.x,w=-(p.x*R.x+p.z*R.y);uv=vec2(q.x,1.-q.y);gl_Position=vec4(x*R.z,p.y*R.w+S*w,w-.2,w);}`;
  const FS = `#version 300 es
precision mediump float;in vec2 uv;uniform sampler2D t;uniform float a;out vec4 o;void main(){o=texture(t,uv)*a;}`;
  const prog = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(prog, h); }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog); const u = {}; for (const n of "OABCRSa") u[n] = gl.getUniformLocation(prog, n);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); const q = gl.getAttribLocation(prog, "q"); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");

  // ---- pictures
  const tex = (src, old, live) => {
    const t = old || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (!old) { for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, live ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); if (aniso && !live) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    if (!live) gl.generateMipmap(gl.TEXTURE_2D); return t;
  };
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  // a picture, ready to use; one that the CDN does not give comes from this site
  const local = (s) => s.replace(/^https:\/\/cdn\.jsdelivr\.net\/gh\/[^/]+\/[^/]+/, ""), own = api.own; // (a customer's photo always comes from this site: their storage lets no page read the pixels)
  const known = new Map(), bitmap = (url) => { if (!/\/couple\//.test(url)) return load(url); if (!known.has(url)) known.set(url, load(url)); return known.get(url); }; // the emblem hangs twice
  const load = async (url) => { url = own(url); for (const s of new Set([url, local(url)])) try { const r = await fetch(s); if (!r.ok) continue; const b = await r.blob(); if (window.createImageBitmap && !/svg/.test(b.type)) return await createImageBitmap(b); const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i; } catch {} return null; };
  const T = {}, jobs = []; let ahead = false, moved = 0, busy = 0, up = [], v = 0, last = 1;
  for (const [k, [small, full, need]] of Object.entries(api.pictures)) { T[k] = { t: null, need }; jobs.push({ k, url: small, need: need * .1 - 5, when: () => true }, { k, url: full, need, big: true, when: () => ahead || need <= v + 2.1 }); }
  function next() {
    while (busy < 3) { let b = null; for (const j of jobs) if (!j.on && j.when() && (!b || j.need < b.need)) b = j; if (!b) return;
      b.on = true; busy++; (b.run ? b.run() : bitmap(b.url)).then((im) => { busy--; if (im) up.push([b, im]); wake(); next(); }, () => { busy--; next(); }); }
  }
  // at most one upload a frame, so the walk never waits for it
  // (what is further away waits until the guest stands still)
  const ready = () => up.findIndex(([j]) => j.need <= v + 1.1 || performance.now() - moved > 140);
  function upload() { const n = ready(); if (n < 0) return false; const [[j, im]] = up.splice(n, 1); if (j.done) j.done(im); else { const o = T[j.k]; if (!(o.big && !j.big)) { const old = o.t; o.t = tex(im); o.big = j.big; if (old) gl.deleteTexture(old); } } if (im.close && !j.done) im.close(); return true; }

  // ---- what is written on the pieces, drawn from the page's own text: backgrounds, lines, pictures and words at their places
  async function snap(el, px, skip) {
    const r0 = el.getBoundingClientRect(), k = px / (r0.width || 1), c = canvas(px, r0.height * k), x = c.getContext("2d"), off = new Set(skip ? el.querySelectorAll(skip) : []);
    const at = (r) => [(r.left - r0.left) * k, (r.top - r0.top) * k, r.width * k, r.height * k], S = k * r0.width / (el.offsetWidth || r0.width), shows = (s) => s && !/^(transparent|rgba\(.*, 0\))$/.test(s);
    const paint = async (e) => {
      if (off.has(e) || e.matches("button,video,template,script")) return; const s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden") return; const [l, t, w, h] = at(e.getBoundingClientRect());
      if (e.localName === "svg" || e.localName === "img") {
        let im; if (e.localName === "svg") { const d = e.cloneNode(true); d.setAttribute("xmlns", "http://www.w3.org/2000/svg"); d.setAttribute("width", Math.round(w)); d.setAttribute("height", Math.round(h)); im = new Image(); im.src = "data:image/svg+xml," + encodeURIComponent(d.outerHTML); try { await im.decode(); } catch { return; } } else im = await bitmap(e.currentSrc || e.src || e.dataset.src);
        if (!im) return; const iw = im.width, ih = im.height; if (e.localName === "svg" || !/cover|contain/.test(s.objectFit)) return x.drawImage(im, l, t, w, h);
        const z = Math[s.objectFit === "cover" ? "max" : "min"](w / iw, h / ih), [ox, oy] = s.objectPosition.split(" ").map((n) => parseFloat(n) / 100); x.save(); x.beginPath(); x.rect(l, t, w, h); x.clip(); x.drawImage(im, l + (w - iw * z) * ox, t + (h - ih * z) * oy, iw * z, ih * z); x.restore(); return;
      }
      const g = s.backgroundImage.match(/^linear-gradient\((-?[\d.]+)deg, (.*)\)$/);
      if (g || shows(s.backgroundColor)) {
        x.fillStyle = s.backgroundColor; if (g) { const a = g[1] * Math.PI / 180, L = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)), m = x.createLinearGradient(l + w / 2 - Math.sin(a) * L / 2, t + h / 2 + Math.cos(a) * L / 2, l + w / 2 + Math.sin(a) * L / 2, t + h / 2 - Math.cos(a) * L / 2), st = g[2].match(/(?:rgba?|color)\([^)]*\)(?: [\d.]+%)?/g) || []; st.forEach((o, i) => { const [, f, p] = o.match(/^(.*\))(?: ([\d.]+)%)?$/); try { m.addColorStop(p ? p / 100 : st.length > 1 ? i / (st.length - 1) : 0, f); } catch {} }); x.fillStyle = m; }
        x.beginPath(); x.roundRect ? x.roundRect(l, t, w, h, (parseFloat(s.borderTopLeftRadius) || 0) * S) : x.rect(l, t, w, h); x.fill(); }
      const bb = parseFloat(s.borderBottomWidth) * S; if (bb > .2 && s.borderBottomStyle === "solid") { x.fillStyle = s.borderBottomColor; x.fillRect(l, t + h - Math.max(1, bb), w, Math.max(1, bb)); }
      for (const n of [...e.childNodes]) if (n.nodeType === 1) await paint(n); else if (n.nodeType === 3 && n.data.trim()) words(n, s, t + h);
    };
    const words = (n, s, floor) => { // a text, line by line as the browser broke it
      const R = document.createRange(), runs = []; let parts = [n.data]; R.selectNodeContents(n); if (R.getClientRects().length > 1) parts = window.Intl && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: "word" }).segment(n.data)].map((p) => p.segment) : n.data.split(/(?<=[\s​])/);
      let i = 0; for (const p of parts) { R.setStart(n, i); R.setEnd(n, i += p.length); const r = R.getClientRects()[0]; if (!r || (!r.width && !p.trim())) continue; const o = runs[runs.length - 1]; if (o && Math.abs(o.r.top - r.top) < r.height * .4) o.s += p; else runs.push({ s: p, r }); }
      x.font = `${s.fontWeight} ${parseFloat(s.fontSize) * S}px ${s.fontFamily}`; x.fillStyle = s.color; x.textBaseline = "alphabetic"; x.textAlign = "left"; const m = x.measureText("ក"), A = m.fontBoundingBoxAscent || 1, D = m.fontBoundingBoxDescent || .3;
      for (const o of runs) { const [l, t, , h] = at(o.r); if (t + h * .75 > floor) break; x.fillText(o.s.trimEnd(), l, t + h * A / (A + D)); }
    };
    await paint(el); return c;
  }
  const soil = canvas(64, 64), so = soil.getContext("2d"), sg = so.createRadialGradient(32, 38, 2, 32, 38, 34); sg.addColorStop(0, "#efe2d0"); sg.addColorStop(1, "#dccab2"); so.fillStyle = sg; so.fillRect(0, 0, 64, 64); const GROUND = tex(soil);

  // ---- drawing
  let cam = [0, 1.6, 8, 0], P = 600, W = 1, H = 1, HH = 1, scale = Math.min(2, window.devicePixelRatio || 1), gate = { open: 0, rise: 0, fade: 1 }, sn = 0, cs = 1, bound = null, shown = false, lost = false;
  const quad = (t, a, ox, oy, oz, ax, ay, az, bx, by, bz) => { if (!t || a < .004) return; if (t !== bound) gl.bindTexture(gl.TEXTURE_2D, bound = t); if (a !== last) gl.uniform1f(u.a, last = a); gl.uniform3f(u.O, ox, oy, oz); gl.uniform3f(u.A, ax, ay, az); gl.uniform3f(u.B, bx, by, bz); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const far = (x, z) => -((x - cam[0]) * sn + (z - cam[2]) * cs); // metres in front of the guest
  const turn = (i) => (i.face ? i.ry + (cam[3] - i.ry) * i.face : i.ry || 0) * Math.PI / 180;
  // a box [left, bottom, width, height] of a standing piece
  let drawn = 0; const stand = (t, a, i, b, out = 0) => { drawn++; const r = turn(i), c = Math.cos(r), s = Math.sin(r); quad(t, a, i.x + b[0] * c + out * s, i.y + b[1], i.z - b[0] * s + out * c, b[2] * c, 0, -b[2] * s, 0, b[3], 0); };
  function hang(i, now) { // the gold words, each swinging a little around its upper end
    if (!i.words) return; const front = i.at === "front", a0 = front ? gate.fade : 1; if (a0 < .004) return; const k = i.hang[0] / 800 * i.fit, top = i.hang[1] + (front ? gate.rise * 2.4 : 0), still = api.calm;
    const part = (t, a, ax, ay, th, l, y0, w, h) => { const c = Math.cos(th), s = Math.sin(th), X = (x, y) => [ax + (x - ax) * c - (y - ay) * s, ay + (x - ax) * s + (y - ay) * c], [x0, yb] = X(l, y0 + h); quad(t, a, (x0 - 400) * k, top - yb * k, i.z, w * c * k, -w * s * k, 0, h * s * k, h * c * k, 0); };
    for (const w of i.words) {
      const th = still ? 0 : .0096 * Math.cos(Math.PI * (now + w.d) / (w.t * 1.1)), ax = w.l + w.w / 2, ay = w.ay || 0;
      part(w.a, a0, ax, ay, th, w.l, w.y, w.w, w.h); if (w.b && !still) part(w.b, a0 * (.5 - .5 * Math.cos(Math.PI * (now + w.d) / w.t)), ax, ay, th, w.l, w.y, w.w, w.h);
    }
  }
  function paint(now) {
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const r = cam[3] * Math.PI / 180; sn = Math.sin(r); cs = Math.cos(r); bound = null;
    gl.uniform3f(u.C, cam[0], cam[1], cam[2]); gl.uniform4f(u.R, sn, cs, 2 * P / W, 2 * P / HH); gl.uniform1f(u.S, 1 - H / HH); // the drawing is a little taller than the first screen: a phone's browser bar folds away
    if (cam[2] > 0) quad(GROUND, 1, -30, -.02, 14, 60, 0, 0, 0, 0, -14);
    for (const f of api.flats) { const z0 = f.z - 3; if (z0 > cam[2] + 1) continue; const t = T[f.k].t;
      if (f.k === "riser") quad(t, 1, -3, f.y, f.z, 6, 0, 0, 0, .16, 0); else if (f.k === "floor") quad(t, 1, -3, f.y || 0, f.z + (f.d ? 0 : .01), 6, 0, 0, 0, 0, -(f.d || 3.02)); else if (f.k === "ceiling") quad(t, 1, -3, api.TALL, z0 - .01, 6, 0, 0, 0, 0, 3.02); else quad(t, 1, f.s * api.HALF, 0, f.s > 0 ? z0 - .01 : f.z + .01, 0, 0, f.s > 0 ? 3.02 : -3.02, 0, api.TALL, 0); }
    drawn = 0; const list = []; for (const i of api.items) { i.w = far(i.x, i.z); if (i.w > .16) list.push(i); } list.sort((a, b) => b.w - a.w || a.n - b.n);
    for (const i of list) {
      const a = Math.min(1, (i.w - .16) / .3); if (i.hang) { hang(i, now); continue; } const t = T[i.k].t, b = api.at[i.k];
      if (i.drape) { const s = i.drape * (1.06 - .86 * gate.open); quad(t, a, i.drape * (1.98 - .98 * (1 - .8 * gate.open)) + s * b[0], b[1], i.z, s * b[2], 0, 0, 0, b[3], 0); continue; }
      const tv = i.k === "photo" || i.k[0] === "t" && i.k[1] === "v"; /* seen through a hole in its frame */ if (!tv) stand(t, a, i, b); if (i.film && i.film.t) stand(i.film.t, a, i, i.box); if (i.page) stand(i.page, a, i, i.box, .004); if (i.cards) cards(i, a, now); if (tv) stand(t, a, i, b, .006);
      if (i.film && !i.film.on) { const s = .3, m = i.box; stand(PLAY, a, i, [m[0] + m[2] / 2 - s / 2, m[1] + m[3] / 2 - s / 2, s, s], .01); }
    }
  }
  const pl = canvas(128, 128), pc = pl.getContext("2d"); pc.fillStyle = "rgba(20,8,8,.5)"; pc.strokeStyle = pc.lineJoin = "round"; pc.strokeStyle = "#fff"; pc.lineWidth = 4; pc.beginPath(); pc.arc(64, 64, 52, 0, 7); pc.fill(); pc.stroke(); pc.fillStyle = "#fff"; pc.beginPath(); pc.moveTo(50, 40); pc.lineTo(90, 64); pc.lineTo(50, 88); pc.fill(); const PLAY = tex(pl);
  function cards(i, a, now) { // the wishes on the computer, one after the other
    const n = i.cards.length, t = now / 4 % n, k = t | 0, f = (t - k) * 4, s = n < 2 || api.calm ? 1 : Math.min(1, f / .5, (4 - f) / .5), c = i.cards[n < 2 || api.calm ? 0 : k], dy = n < 2 ? 0 : (f < 1 ? -1 : 1) * (1 - s) * .04; stand(c.t, a * Math.max(0, s), i, [c.b[0], c.b[1] + dy, c.b[2], c.b[3]], .008);
  }

  // ---- the loop: runs while something moves and the hall is on the screen
  let on = 0, dirty = true, prev = 0, slow = 0, seen = 0, odd = 0;
  const wake = () => { dirty = true; if (!on && !lost) on = requestAnimationFrame(loop); };
  function loop(ms) {
    on = 0; if (lost || document.hidden || api.away()) return; const dt = ms - prev; prev = ms;
    if (up.length && upload()) dirty = true;
    let alive = false; for (const i of api.items) { if (i.w === undefined || i.w > .16 && i.w < 9) { if (i.words && !api.calm && (i.at !== "front" || gate.fade > 0) || i.cards && i.cards.length > 1 && i.w < 5) alive = true; } if (i.film && !i.film.bad && i.film.on && i.film.v.readyState > 1) { bound = null; try { i.film.t = tex(i.film.v, i.film.live, true); i.film.live = i.film.t; alive = dirty = true; } catch { i.film.bad = true; } /* a film this page may not read: its still picture stays, the walk goes on */ } }
    // a phone that cannot keep up gets a slightly smaller drawing
    if (dirty && dt < 120) { if (dt > 24) slow++; if (++seen === 45) { if (slow > 18 && scale > 1) { scale = Math.max(1, scale * .75); size(); } slow = seen = 0; } }
    if (dirty || alive && (odd ^= 1)) { paint(ms / 1000); if (!shown && T.facade.t && T.floor.t && T.drape.t) { shown = true; cv.classList.add("on"); } dirty = false; }
    if (alive || up.length) on = requestAnimationFrame(loop);
  }
  function size() { W = view.clientWidth; H = view.clientHeight; HH = Math.max(H, cv.clientHeight); const w = Math.round(W * scale), h = Math.round(HH * scale); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; if (on) cancelAnimationFrame(on); on = 0; cv.remove(); view.classList.remove("gl"); api.plain(); });
  document.addEventListener("visibilitychange", wake); view.prepend(cv); view.classList.add("gl");
  const project = (i, b) => { const r = turn(i), c = Math.cos(r), s = Math.sin(r), R = cam[3] * Math.PI / 180, xs = [], ys = []; for (const [x, y] of [[b[0], b[1]], [b[0] + b[2], b[1]], [b[0], b[1] + b[3]], [b[0] + b[2], b[1] + b[3]]]) { const X = i.x + x * c - cam[0], Z = i.z - x * s - cam[2], w = -(X * Math.sin(R) + Z * Math.cos(R)); if (w < .1) return null; xs.push(W / 2 + (X * Math.cos(R) - Z * Math.sin(R)) * P / w); ys.push(H / 2 - (i.y + y - cam[1]) * P / w); } return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }; };
  return {
    canvas: cv, items: api.items, snap, bitmap, wake,
    tex: (c) => { bound = null; return tex(c); },
    layout(p) { P = p; size(); wake(); }, start: next, rest() { ahead = true; next(); },
    camera(x, y, z, r, at, g) { cam = [x, y, z, r]; if (at !== v) moved = performance.now(); v = at; if (at > .02) ahead = true; gate = g; next(); wake(); },
    // something drawn by the page itself (a programme, the photo...): made when the guest goes in, the nearest first
    later: (need, run, done) => { jobs.push({ need: need - .5, when: () => ahead || v > .02 || need < 2.5, run, done }); next(); },
    // where a piece (or its words) is on the screen
    box: (i, b) => project(i, b || api.at[i.k]),
    words: (i) => { const k = i.hang[0] / 800 * i.fit, e = { x: 0, y: 0, z: i.z, ry: 0 }, l = Math.min(...i.words.map((w) => w.l)), r = Math.max(...i.words.map((w) => w.l + w.w)), b = Math.max(...i.words.map((w) => w.y + w.h)); return project(e, [(l - 400) * k, i.hang[1] - b * k, (r - l) * k, b * k]); },
    state: () => ({ drawn, cam, gate, scale, sharp: Object.keys(T).filter((k) => T[k].big), blurred: Object.keys(T).filter((k) => T[k].t && !T[k].big), turned: Math.max(0, ...api.items.filter((i) => i.face === 1).map((i) => Math.abs(turn(i) * 180 / Math.PI - cam[3]))) }),
  };
};
