// GARDEN layout only (page.ejs loads it when tpl.layout === 'doors'): the title on a soft arch, the opening (video of the
// doors, a Save The Date card, Skip) and white petals drifting over the page. invite.js hands the opening over with a
// "coveropen" event (the cover has data-own); if this script is missing the cover simply fades out.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches || document.body.classList.contains("embed");
  const cover = document.getElementById("cover"), blue = document.body.classList.contains("gd-blue"), gold = document.body.classList.contains("gd-gold");
  // Android has little memory for drawing: parts that moved by themselves were handed from one drawing layer to another, and the card
  // broke into pieces for half a second. There the letter waits ready under the cover and each section comes in as one piece (gd-lite)
  const lite = !still && /Android/i.test(navigator.userAgent);
  if (lite) { document.body.classList.add("gd-lite"); document.querySelectorAll("main>section").forEach((x) => x.classList.add("in")); }

  // ---- the title on an arch: one box per Khmer letter group (a consonant with its subscripts and vowels) ----
  const arc = document.querySelector(".gd-arc");
  if (arc) {
    const host = arc.querySelector(".km") || arc;
    const text = host.textContent.trim();
    const parts = text.match(/[ក-ឳ](?:្[ក-ឳ]|[឴-៑៝​-‍])*|[\s\S]/gu) || [];
    if (parts.length > 3 && (host === arc ? !arc.children.length : true)) {
      host.textContent = "";
      const gs = parts.map((t, i) => { const s = document.createElement("span"); s.className = "g"; s.style.setProperty("--i", i); s.textContent = t; s.setAttribute("aria-hidden", "true"); host.appendChild(s); return s; });
      arc.setAttribute("aria-label", arc.textContent.trim()); arc.setAttribute("role", "heading");
      const bend = () => {
        host.style.whiteSpace = "nowrap"; host.style.fontSize = "";
        gs.forEach((s) => { s.style.setProperty("--y", "0px"); s.style.setProperty("--a", "0deg"); });
        const room = arc.offsetWidth * .94;
        const span = () => gs[gs.length - 1].getBoundingClientRect().right - gs[0].getBoundingClientRect().left;
        let w = span();
        if (!w) return;
        const mb = document.querySelector(".music-btn"), mr = mb && mb.getBoundingClientRect(), ar = arc.getBoundingClientRect(), x0 = ar.left + ar.width / 2; // clear of the round music button
        const side = mr && mr.width && mr.left > x0 && ar.top < mr.bottom + 4 && ar.bottom > mr.top - 4 ? 2 * (mr.left - 18 - x0) / w : 9;
        const grow = Math.min(1.45, room / w, side, Math.max(1, (arc.closest(".cover") || document.body).clientWidth * .76 / w)); // a larger title wherever there is room (owner 2027-01-02)
        if (w <= room && (grow > 1.02 || side < .97)) { host.style.fontSize = parseFloat(getComputedStyle(host).fontSize) * Math.max(.82, grow) + "px"; w = span(); } // a little smaller when it would touch the button
        if (w > room && w) { host.style.fontSize = parseFloat(getComputedStyle(host).fontSize) * Math.min(room / w, Math.max(.82 * room / w, side)) + "px"; w = span(); }
        if (!w) return;
        const mid = gs[0].getBoundingClientRect().left + w / 2, R = w * 1.55;
        const at = gs.map((s) => { const r = s.getBoundingClientRect(); return (r.left + r.width / 2 - mid) / R; });
        gs.forEach((s, i) => { s.style.setProperty("--a", (at[i] * 57.3).toFixed(2) + "deg"); s.style.setProperty("--y", (R * (1 - Math.cos(at[i]))).toFixed(1) + "px"); });
        arc.style.marginBottom = (R * (1 - Math.cos(at[0]))).toFixed(0) + "px";
      };
      arc.classList.add("on"); bend();
      if (document.fonts) { document.fonts.ready.then(bend); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", bend); } // a font that comes late changes the width
      let bw = innerWidth; addEventListener("resize", () => { if (innerWidth !== bw) { bw = innerWidth; bend(); } });
    }
  }

  // ---- living picture: the aisle behind the page, drawn through a small shader that moves only the
  // leaves and flowers (found by their colour), the curtains and the water. No WebGL or a blocked picture = the still picture ----
  const VS = "attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
  const FS = `precision highp float;varying vec2 u;uniform sampler2D t,m;uniform float T,A,B;
float band(float a,float b,float f,float x){return smoothstep(a-f,a+f,x)*(1.-smoothstep(b-f,b+f,x));}
void main(){
 float w=texture2D(m,u).r*A,g=.7+.3*sin(T*.43+u.x*2.)+.25*sin(T*.91+1.7);
 vec2 o=vec2(.0135*sin(T*1.3+u.y*6.+u.x*4.)+.0055*sin(T*2.9+u.y*31.+u.x*23.),.0034*sin(T*1.9+u.x*27.+u.y*15.))*w*g*(.5+.5*B);
 float l=0.;
  float c=band(.375,.64,.025,u.x)*band(.43,.585,.03,u.y)*A*B;o.x+=c*(.011*sin(T*1.25+u.y*13.+u.x*8.)+.0025*sin(T*2.3+u.x*40.));
  float r=band(.507,.567,.006,u.y)*(1.-texture2D(m,u).r)*(1.-.8*c)*A*B;o.x+=r*.0022*sin(u.y*560.+T*2.4);
  l=r*.16*pow(max(0.,sin(u.y*900.+T*1.7)*sin(u.x*70.-T*.9+u.y*300.)),3.);
 gl_FragColor=vec4(texture2D(t,u+o).rgb*(1.+l),1.);}`;
  const url = (name) => (getComputedStyle(document.body).getPropertyValue(name).replace(/\\/g, "").match(/url\(["']?([^"')]+)/) || [])[1];
  // what moves: the greener a spot, the more (a small blurred map made from the picture itself)
  const mask = (pic) => {
    const w = 72, h = 128, c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
    c.width = w; c.height = h; x.drawImage(pic, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      const g = a[i + 1], v = Math.max(0, Math.min(1, (g - a[i] + 6) / 14)) * Math.max(0, Math.min(1, (g - a[i + 2] - 4) / 14)), y = (i / 4 / w | 0) / h;
      a[i] = a[i + 1] = a[i + 2] = 255 * v * (y > .8 ? Math.max(0, 1 - (y - .8) * 8) : 1);
    }
    x.putImageData(d, 0, 0);
    const b = document.createElement("canvas"), y = b.getContext("2d"); b.width = w; b.height = h;
    y.globalCompositeOperation = "lighter"; y.globalAlpha = .3;
    [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1]].forEach(([i, j]) => y.drawImage(c, i, j));
    return b;
  };
  function living(src, host, go) {
    if (still || !src) return;
    const cv = document.createElement("canvas"); cv.className = "gd-live"; cv.setAttribute("aria-hidden", "true");
    const gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) return;
    const pic = new Image(); pic.crossOrigin = "anonymous";
    const st = { stop: false };
    cv.addEventListener("webglcontextlost", () => { st.stop = true; cv.remove(); host.classList.remove("live"); });
    pic.onload = () => {
      if (st.stop) return;
      try {
        const sh = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return s; };
        const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
        gl.useProgram(pr);
        const w = Math.round(Math.min(620, pic.width, Math.max(innerWidth, innerHeight * .5625) * Math.min(2, devicePixelRatio || 1)));
        cv.width = w; cv.height = Math.round(w * 16 / 9); gl.viewport(0, 0, cv.width, cv.height);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const at = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
        [pic, mask(pic)].forEach((im, i) => {
          gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
          [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
        });
        const loc = (n) => gl.getUniformLocation(pr, n), uT = loc("T"), uA = loc("A");
        // the curtain ripple and the water shimmer sit where they are in the first garden picture (and the lake): on the
        // other doors pictures they warped the carpet and the flowers, which looked like a glitch (2026-12-20); those keep a softer leaf sway
        const own = ![...document.body.classList].some((c) => /^gd-/.test(c) && c !== "gd-lake");
        gl.uniform1f(loc("B"), own ? 1 : 0);
        gl.uniform1i(loc("t"), 0); gl.uniform1i(loc("m"), 1);
        host.appendChild(cv);
        let last = 0, amp = 0, shown = false; const t0 = performance.now();
        const draw = (now) => {
          if (st.stop) return;
          requestAnimationFrame(draw);
          if (document.hidden || now - last < 30 || !go()) return; // about 30 pictures a second is plenty for a breeze
          last = now; amp += (1 - amp) * .12;
          gl.uniform1f(uT, (now - t0) / 1000); gl.uniform1f(uA, amp); gl.drawArrays(gl.TRIANGLES, 0, 3);
          if (!shown) { shown = true; requestAnimationFrame(() => { cv.classList.add("on"); host.classList.add("live"); }); }
        };
        requestAnimationFrame(draw);
      } catch { cv.remove(); } // e.g. a picture from another address that may not be read
    };
    pic.src = src;
  }
  const opened = () => !cover || document.body.classList.contains("opened");
  const bg = document.querySelector(".inv-bg");
  // not in Royal Gold Palace: a rippling throne hall looks wrong, and starting it as the letter opens made the page jump
  // nor in Blue Palace: the whole screen redrawn behind the letter made Android phones stutter
  // nor on any Android phone: it starts just as the letter appears, and the whole screen then flickers (Ivory Veil, 2027-01-02)
  if (bg && !gold && !blue && !lite) living(url("--gd-aisle"), bg, opened);

  // ---- opening ---- ("Blue Palace" has its own: blue.js)
  document.addEventListener("gd-burst", () => burst());
  if (cover && !cover.hasAttribute("data-intro")) {
    const vid = cover.querySelector(".gd-vid"), save = navigator.connection && navigator.connection.saveData;
    let useVid = !!vid && !still && !save && !cover.hasAttribute("data-novid");
    const load = () => { if (useVid && !vid.src) { vid.src = vid.dataset.src; vid.preload = "auto"; vid.load(); } };
    // the video waits until the page itself is in, so the cover and its pictures come first
    if (document.readyState === "complete") load(); else addEventListener("load", load, { once: true });
    if (vid) vid.addEventListener("error", () => { useVid = false; });
    cover.addEventListener("coveropen", (e) => {
      e.preventDefault();
      const done = e.detail; let over = false;
      burst();
      const timers = [], later = (f, ms) => timers.push(setTimeout(f, ms));
      const finish = () => {
        if (over) return; over = true; timers.forEach(clearTimeout);
        done(); cover.classList.add("done");
        setTimeout(() => { if (vid) { vid.pause(); vid.removeAttribute("src"); } cover.remove(); }, 1050);
      };
      cover.querySelector(".gd-skip").addEventListener("click", (x) => { x.stopPropagation(); finish(); });
      if (still) { cover.classList.add("std"); return later(finish, 1800); }
      const swing = () => { // no video: the picture's two halves swing open
        if (over || cover.classList.contains("novid")) return;
        if (vid) vid.pause();
        cover.classList.remove("gd-play", "run"); cover.classList.add("novid");
        later(() => cover.classList.add("std"), 1500); later(finish, 6000);
      };
      if (!useVid) return swing();
      load();
      let on = false;
      const started = () => {
        if (on || over || vid.currentTime < .03 || cover.classList.contains("novid")) return; on = true;
        cover.classList.add("run"); clearTimeout(wait);
        const len = (vid.duration || 8) * 1000;
        later(() => cover.classList.add("std"), len * .42);
        later(finish, len + 3200); // in case "ended" never comes
      };
      const wait = setTimeout(() => { if (!on) swing(); }, 2200); // slow line or blocked: do not keep the guest waiting
      timers.push(wait);
      vid.addEventListener("timeupdate", started);
      vid.addEventListener("ended", () => setTimeout(finish, 1700));
      cover.classList.add("gd-play");
      vid.play().catch(swing);
    });
  }

  // ---- inside: roses on the card corners, parts that start when they are seen, the seconds ticking, the place going to its map ----
  const map = document.querySelector("#s-venue .map") || document.getElementById("s-venue"), place = document.querySelector("a.lt-venue");
  if (map && place) place.addEventListener("click", (e) => { e.preventDefault(); map.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" }); });
  const seen = document.querySelectorAll(".hero :is(.an-pair,.gd-names,.gd-pill)");
  if (!still && !lite) document.body.classList.add("gd-js"); // parts wait unseen only while this script is here to show them
  if (still || lite || !("IntersectionObserver" in window)) seen.forEach((x) => x.classList.add("seen"));
  else { const io = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting && opened()) { x.target.classList.add("seen"); io.unobserve(x.target); } }), { threshold: .12 });
    const go = () => (opened() ? seen.forEach((x) => io.observe(x)) : setTimeout(go, 250)); go(); }
  const cv = document.querySelector(".gd-fx");
  if (cv && cv.dataset.sprig) document.querySelectorAll("main>section:not(.gallery)").forEach((sec) => {
    ["tl", "br"].forEach((c) => {
      const im = new Image(); im.src = cv.dataset.sprig; im.alt = ""; im.className = "gd-sprig " + c; im.setAttribute("aria-hidden", "true"); sec.appendChild(im);
    });
  });
  if (still || !cv) return;
  // what moves for ever stands still while its part is off the screen
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((l) => l.forEach((x) => x.target.classList.toggle("gd-off", !x.isIntersecting)), { rootMargin: "120px 0px" });
    document.querySelectorAll("main>section").forEach((s) => io.observe(s));
    document.addEventListener("gd-burst", () => setTimeout(size, 600));
  }
  if (!lite) document.querySelectorAll("[data-cd]").forEach((b) => {
    let was = b.textContent;
    new MutationObserver(() => { if (b.textContent === was) return; was = b.textContent; if (b.animate) b.animate([{ transform: "translateY(-45%) scale(1.15)", opacity: .2 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,1.4,.4,1)" }); }).observe(b, { childList: true, characterData: true, subtree: true });
  });

  // ---- petals, gold dust and butterflies ----
  const ctx = cv.getContext("2d"), R = Math.random, pic = new Image();
  let W = 0, H = 0, wind = 0, sy = scrollY;
  let cap = lite ? 1 : innerWidth < 600 ? 1.5 : 2, pageW = 0; // phones: a lighter drawing layer, the pieces are small and moving
  const size = () => { const dpr = Math.min(cap, devicePixelRatio || 1); W = innerWidth; const pg = document.querySelector("main>section"); pageW = pg ? pg.offsetWidth : W; H = cv.clientHeight || innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size();
  // the address bar of a phone sliding away also says "resize": only another width or a real change of height draws the petals anew
  let rw = innerWidth, rh = innerHeight; addEventListener("resize", () => { if (innerWidth === rw && Math.abs(innerHeight - rh) < 140) return; rw = innerWidth; rh = innerHeight; size(); });
  addEventListener("scroll", () => { wind = Math.max(-9, Math.min(9, wind + (scrollY - sy) * .05)); sy = scrollY; }, { passive: true });
  const n = W < 600 ? 14 : 24, mk = (top) => ({ x: R() * W * 1.2 - W * .1, y: top ? -30 : R() * H, s: (W < 600 ? 11 : 17) + R() * 13, vy: .5 + R() * .9, ph: R() * 6.3, rot: R() * 6.3, vr: (R() - .5) * .04, flip: R() * 6.3 });
  const P = Array.from({ length: n }, () => mk(false)), B = [];
  const D = Array.from({ length: W < 600 ? 16 : 30 }, () => ({ x: R(), y: R(), r: 1 + R() * 1.9, ph: R() * 6.3, sp: .5 + R() }));
  function burst() { // the guest presses Open: petals fly out of the button
    if (still || !cv || !pic.complete) return;
    const b = document.getElementById("openBtn"), r = b && b.getBoundingClientRect(); if (!r) return;
    for (let i = 0; i < 34; i++) { const a = -Math.PI * (.08 + R() * .84), v = 4 + R() * 9; B.push({ ...mk(false), x: r.left + r.width * R(), y: r.top, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vr: (R() - .5) * .25 }); }
  }
  const quiet = /gd-(red|romdoul)/.test(document.body.className); // strong coloured petals turn faint over the names, so every letter stays clear
  // the petal with its soft shadow is drawn once; asking for the shadow on every petal and every frame made Android phones stutter
  let leaf = null; const PAD = 8;
  const stamp = () => {
    const w = 64, h = Math.round(w * pic.height / pic.width); leaf = document.createElement("canvas"); leaf.width = w + PAD * 2; leaf.height = h + PAD * 2;
    const g = leaf.getContext("2d"); g.shadowColor = gold ? "rgba(120,85,30,.28)" : blue ? "rgba(60,95,150,.28)" : "rgba(140,115,75,.28)"; g.shadowBlur = 8; g.shadowOffsetY = 3; g.drawImage(pic, PAD, PAD, w, h);
  };
  const petal = (p) => {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.abs(Math.cos(p.flip)) * .75 + .25);
    ctx.globalAlpha = quiet && !opened() && cover.querySelector(".names") && Math.abs(p.x - W / 2) < Math.min(W * .43, 230) ? (p.a = Math.max(.12, (p.a ?? .92) - .02)) : (p.a = Math.min(.92, (p.a ?? .92) + .02));
    const k = p.s / 64; ctx.drawImage(leaf, -leaf.width * k / 2, -leaf.height * k / 2, leaf.width * k, leaf.height * k); ctx.restore();
  };

  // butterflies wander over the screen and now and then sit down on the flowers they find
  const page = document.querySelector("main>section"), flies = [], box = cv.dataset.fly ? document.createElement("div") : null;
  if (box) {
    box.className = "gd-flies"; box.setAttribute("aria-hidden", "true"); document.body.appendChild(box);
    for (let i = 0; i < (W < 600 ? 2 : 4); i++) {
      const el = document.createElement("i"); el.className = "gd-fly"; el.style.setProperty("--fly", `url("${new URL(cv.dataset.fly, location.href).href}")`); el.style.setProperty("--s", (W < 600 ? 30 : 42) - i * 4 + "px"); el.innerHTML = "<b></b><b></b>"; box.appendChild(el);
      flies.push({ el, x: i % 2 ? W + 40 : -40, y: H * (.2 + R() * .4), vx: 0, vy: 0, a: 0, until: 0, seat: null, right: !!(i % 2) });
    }
  }
  const gift = document.getElementById("s-gifts"); // never over the QR code
  if (box && gift && "IntersectionObserver" in window) new IntersectionObserver((l) => box.classList.toggle("away", l[l.length - 1].isIntersecting), { rootMargin: "-12% 0px -12% 0px" }).observe(gift);
  const seats = () => blue && !opened() ? [] : [...document.querySelectorAll(opened() ? "main .gd-sprig,.gd-ring" : cover.classList.contains("opening") ? ".std .gd-sprig" : ".gd-crest")].filter((e) => { const r = e.getBoundingClientRect(); return r.top > 60 && r.bottom < H - 70; });
  const fly = (f, now, dt) => {
    if (now > f.until) {
      const s = f.seat ? [] : seats(); let free = s.filter((e) => !flies.some((o) => o.seat && o.seat.e === e));
      if (opened()) free = free.filter((e) => { const r = e.getBoundingClientRect(); return !e.classList.contains("gd-ring") && (r.left + r.width / 2 > W / 2) === f.right; }); // each keeps to its own side, so it does not cross the words
      f.seat = free.length && R() < .6 ? { e: free[R() * free.length | 0], u: .18 + R() * .14, v: .16 + R() * .12 } : null;
      if (f.seat && f.seat.e.classList.contains("br")) { f.seat.u = 1 - f.seat.u; f.seat.v = 1 - f.seat.v; }
      const edge = Math.max(14, (W - (page ? pageW : W)) / 2 * R());
      f.tx = opened() ? (f.right ? W - edge : edge) : blue ? (f.right ? W - R() * W * .13 : R() * W * .13) /* over the flower columns, not the words */ : R() < .5 ? R() * W * .3 : W * (.7 + R() * .3); f.ty = H * (.08 + R() * .8); f.until = now + (f.seat ? 8500 : 2200 + R() * 2200);
    }
    let tx = f.tx, ty = f.ty, rest = false;
    if (f.seat) { const r = f.seat.e.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > H) { f.seat = null; f.until = 0; return; } tx = r.left + r.width * f.seat.u; ty = r.top + r.height * f.seat.v; }
    const dx = tx - f.x, dy = ty - f.y, far = Math.hypot(dx, dy);
    if (f.seat && far < 7) { rest = true; f.x += dx * .25; f.y += dy * .25; f.vx = f.vy = 0; }
    else {
      const v = Math.min(2.6, .5 + far * .018);
      f.vx += (dx / (far || 1) * v - f.vx) * .05 * dt; f.vy += (dy / (far || 1) * v - f.vy) * .05 * dt;
      const k = Math.min(1, far / 60); f.x += (f.vx + Math.sin(now / 310 + f.y * .01) * .9 * k) * dt; f.y += (f.vy + Math.sin(now / 190) * 1.1 * k) * dt;
    }
    if (opened() && page) { const z = (W - pageW) / 2 + 12; if (f.right ? f.x < W - z && f.x > W / 2 : f.x > z && f.x < W / 2) f.x += ((f.right ? W - z : z) - f.x) * .2 * dt; }
    const want = rest ? -18 : Math.max(-60, Math.min(60, f.vx * 24)); f.a += (want - f.a) * .06 * dt;
    if (rest !== f.rest) { f.rest = rest; f.el.classList.toggle("rest", rest); }
    f.el.style.transform = `translate3d(${f.x.toFixed(1)}px,${f.y.toFixed(1)}px,0) translate(-50%,-50%) rotate(${f.a.toFixed(1)}deg)`;
  };

  // a phone that can not keep up gets fewer petals and a coarser drawing layer (checked over about a second at a time)
  let slow = 0, count = 0;
  const ease = (ms) => { if (ms > 250) return; count++; if (ms > 26) slow++; if (count < 60) return; if (slow > 24) { if (cap > 1) { cap = 1; size(); } else if (P.length > 6) P.length = 6; } slow = count = 0; };
  let t0 = 0, run = true;
  const frame = (now) => {
    if (!run) return;
    if (t0) ease(now - t0); const dt = Math.min(3, (now - (t0 || now)) / 16.7); t0 = now; wind *= Math.pow(.95, dt);
    const gust = .5 + .9 * Math.max(0, Math.sin(now / 5200)); // a breeze that comes and goes
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = blue && !gold ? "#ffffff" : "#e9c46d"; D.forEach((d) => {
      d.y -= .00035 * d.sp * dt; if (d.y < -.02) { d.y = 1.02; d.x = R(); }
      ctx.globalAlpha = Math.max(0, Math.sin(now / 900 * d.sp + d.ph)) * .85; const x = d.x * W + Math.sin(now / 2100 + d.ph) * 12, y = d.y * H, r = d.r;
      ctx.beginPath(); ctx.moveTo(x, y - r * 2.6); ctx.quadraticCurveTo(x, y, x + r * 2.6, y); ctx.quadraticCurveTo(x, y, x, y + r * 2.6); ctx.quadraticCurveTo(x, y, x - r * 2.6, y); ctx.quadraticCurveTo(x, y, x, y - r * 2.6); ctx.fill();
    });
    P.forEach((p, i) => {
      p.y += (p.vy - wind * .35) * dt; p.x += (Math.sin(now / 1100 + p.ph) * .5 + gust * .55) * dt; p.rot += p.vr * dt * (1 + gust); p.flip += .026 * dt * (1 + gust);
      if (p.y > H + 30 || p.x > W + 40) P[i] = mk(true); else if (p.y < -60) p.y = H + 20;
      petal(P[i]);
    });
    for (let i = B.length; i--;) { const p = B[i]; p.vx *= Math.pow(.97, dt); p.vy = Math.min(1.6, p.vy + .14 * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.flip += .06 * dt; if (p.y > H + 30) B.splice(i, 1); else petal(p); }
    flies.forEach((f) => fly(f, now, dt));
    requestAnimationFrame(frame);
  };
  pic.onload = () => { stamp(); requestAnimationFrame(frame); };
  pic.src = cv.dataset.petal;
  document.addEventListener("visibilitychange", () => { const was = run; run = !document.hidden; if (run && !was && pic.complete) { t0 = 0; requestAnimationFrame(frame); } });
})();
