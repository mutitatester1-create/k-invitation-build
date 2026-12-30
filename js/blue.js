// "Blue Palace" only (page.ejs loads it when parts.garden.look === "blue"): the opening that plays by itself (palace doors, the
// couple's names), then the cover, then a wash of light into the page. Petals, butterflies and the page itself: garden.js.
(() => {
  const cover = document.getElementById("cover"); if (!cover) return;
  const intro = cover.querySelector(".bp-intro"), vid = cover.querySelector(".gd-vid");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const timers = [], later = (f, ms) => timers.push(setTimeout(f, ms));
  let over = !cover.classList.contains("intro");
  // Royal Gold Palace: no cover of its own - the names scene stays, with the guest's name and the Open button ("hold")
  const gold = document.body.classList.contains("gd-gold");
  // the names scene always fits between the top buttons and the bottom of the screen, on any phone (it only gets smaller)
  const names = cover.querySelector(".bp-names"), fit = () => {
    if (!gold || !names) return; names.style.setProperty("--fit", 1);
    const h = names.offsetHeight, room = innerHeight - (parseFloat(getComputedStyle(names).getPropertyValue("--room")) || 106); names.style.setProperty("--fit", Math.min(1, room / Math.max(1, h)).toFixed(3));
  };
  // the address bar of a phone sliding away also says "resize": only a real change (turned, another width) measures again, or the words jump
  let fw = innerWidth, fh = innerHeight;
  if (gold) { fit(); addEventListener("resize", () => { if (innerWidth === fw && Math.abs(innerHeight - fh) < 140) return; fw = innerWidth; fh = innerHeight; fit(); }); if (document.fonts) document.fonts.ready.then(fit); }
  const hold = (now) => {
    if (over) return; over = true; timers.forEach(clearTimeout);
    if (now) { if (vid) { vid.pause(); vid.classList.add("off"); } intro.classList.add("hall"); }
    intro.classList.add("names"); cover.classList.add("hold");
    // the couple's photo fills the screen: the film behind it stops, so the phone only draws what is seen
    if (cover.querySelector(".cs-photo")) setTimeout(() => { if (vid) vid.pause(); const st = intro.querySelector(".gd-stage"); if (st) st.style.display = "none"; }, now ? 1700 : 300);
  };

  // ---- Android: the doors on one drawing surface ----
  // As pictures, the hall, the two leaves and the wall were each drawn anew almost twice as large as the screen while the guest
  // walks in; a phone with a sharp screen ran out of drawing memory and showed beige blocks or lost the photo for a moment. Here the
  // graphics chip draws all four from their own small pictures. Same places, times and curves as the CSS opening (tpl-garden.css,
  // tpl-blue.css). No WebGL or a picture that can not be read: the CSS opening, as on an iPhone
  const lite = document.body.classList.contains("gd-lite") && !gold && !vid && !over;
  const ease = (x1, y1, x2, y2) => (x) => { // cubic-bezier
    if (x <= 0) return 0; if (x >= 1) return 1; let a = 0, b = 1, u = x;
    const at = (p, q, s) => 3 * (1 - s) * (1 - s) * s * p + 3 * (1 - s) * s * s * q + s * s * s;
    for (let i = 0; i < 18; i++) { if (at(x1, x2, u) < x) a = u; else b = u; u = (a + b) / 2; } return at(y1, y2, u);
  };
  let hall = null; // { go() } once the surface is ready
  const surface = (pics) => {
    const stage = intro.querySelector(".gd-stage"), pic = stage.querySelector(".gd-pic"), cv = document.createElement("canvas"); cv.className = "bp-gl3";
    if (pic.offsetWidth < innerWidth - 1) return null; // a wide screen has blurred sides beside the picture
    const gl = cv.getContext("webgl", { alpha: false, antialias: true, powerPreference: "high-performance" }); if (!gl) return null;
    const sh = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return s; }, pr = gl.createProgram();
    // p: a spot of the picture (0-1). A leaf turns round its hinge, then everything is scaled round the middle of the walk
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, `attribute vec2 p;varying vec2 u;uniform vec2 S,V;uniform vec4 T;uniform vec3 D;uniform float Z;
void main(){u=p;vec2 q=p*S;q=T.xy*S+(q-T.xy*S)*T.z;float z=0.;if(D.z!=0.){float h=D.x*S.x,d=q.x-h;q.x=h+d*cos(D.z);z=-d*sin(D.z);}
float w=(1400.-z)/1400.;vec2 o=vec2(.5,.52)*S;q=o+(q-o)/w;vec2 c=vec2(.5,.56)*S;q=c+(q-c)*Z;q+=(V-S)*.5;gl_Position=vec4((q.x/V.x*2.-1.)*w,(1.-q.y/V.y*2.)*w,0.,w);}`));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, "precision mediump float;varying vec2 u;uniform sampler2D t;uniform float A;void main(){gl_FragColor=texture2D(t,u)*A;}"));
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
    const tex = pics.map((im) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return x; });
    if (gl.getError()) return null;
    const half = [[50, 26.6], [46.6, 26.7], [43.2, 27], [40, 27.5], [36.9, 28.2], [34.1, 29.1], [31.5, 30.1], [29.2, 31.3], [27.3, 32.6], [25.8, 33.9], [24.7, 35.4], [24, 36.9], [23.8, 38.5], [23.8, 84.9], [50, 84.9]].map(([x, y]) => [x / 100, y / 100]);
    const buf = (a) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a.flat()), gl.STATIC_DRAW); return [b, a.length]; };
    const full = buf([[0, 0], [1, 0], [1, 1], [0, 1]]), L = buf([[.5, .6], ...half, half[0]]), R = buf([[.5, .6], ...half.map(([x, y]) => [1 - x, y]), [.5, half[0][1]]]);
    const at = gl.getAttribLocation(pr, "p"), un = {}; gl.enableVertexAttribArray(at); ["S", "V", "T", "D", "Z", "A"].forEach((n) => (un[n] = gl.getUniformLocation(pr, n)));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let W = 0, H = 0, t0 = 0, dead = false; const pw = () => pic.offsetWidth || Math.max(innerWidth, innerHeight * .5625);
    const size = () => { const k = Math.min(2.5, devicePixelRatio || 1); W = stage.offsetWidth; H = stage.offsetHeight; cv.width = Math.round(W * k); cv.height = Math.round(H * k); gl.viewport(0, 0, cv.width, cv.height); };
    const walk = ease(.45, 0, .25, 1), near = ease(.3, .1, .3, 1), turn = ease(.45, .05, .3, 1), PW = pw();
    const draw = (ms) => {
      const one = (x, b, T, D, A) => { gl.bindTexture(gl.TEXTURE_2D, tex[x]); gl.bindBuffer(gl.ARRAY_BUFFER, b[0]); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); gl.uniform4f(un.T, ...T, 0); gl.uniform3f(un.D, ...D); gl.uniform1f(un.A, A); gl.drawArrays(gl.TRIANGLE_FAN, 0, b[1]); };
      gl.uniform2f(un.S, PW, PW * 16 / 9); gl.uniform2f(un.V, W, H); gl.uniform1f(un.Z, 1 + .95 * walk((ms - 500) / 6600));
      gl.clearColor(.93, .95, .976, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      const same = [0, 0, 1], no = [0, 0, 0], a = turn((ms - 100) / 2800) * 80 * Math.PI / 180, shut = Math.max(0, 1 - ms / 250);
      if (ms > 0) { one(1, full, [.502, .52, .68 + .06 * near(ms / 6200)], no, 1); one(0, L, same, [.238, 0, a], 1); one(0, R, same, [.762, 0, -a], 1); one(2, full, same, no, 1); }
      if (shut) one(0, full, same, no, shut);
    };
    cv.addEventListener("webglcontextlost", () => { dead = true; });
    size(); draw(0); if (gl.getError()) return null; stage.appendChild(cv);
    const frame = (now) => { if (dead || !cv.isConnected) return; if (!t0) t0 = now; const ms = now - t0; draw(ms); if (ms < 7200) requestAnimationFrame(frame); };
    return { go: () => requestAnimationFrame(frame), end: () => { dead = true; const x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } };
  };
  if (lite) {
    intro.classList.add("gl"); document.body.classList.add("bp-run"); // the letter is not drawn behind the opening ...
    const show = () => document.body.classList.remove("bp-run"); addEventListener("pointerdown", (e) => { if (e.target.closest && e.target.closest(".btn-open")) show(); }, true);
    cover.addEventListener("bpready", () => setTimeout(show, 2600)); // ... but stands ready again once the cover is calm
  }

  const ready = () => { // the cover comes forward
    if (over) return; over = true; timers.forEach(clearTimeout);
    cover.classList.add("ready", "leave");
    cover.dispatchEvent(new Event("bpready"));
    setTimeout(() => { if (vid) { vid.pause(); vid.removeAttribute("src"); } if (hall) hall.end(); intro.remove(); cover.classList.remove("intro", "leave"); }, 1250);
  };
  if (over && gold && intro) { intro.classList.add("names", "hall"); cover.classList.add("hold"); }
  else if (over) { if (intro) intro.remove(); }
  else {
    cover.querySelector(".gd-skip").addEventListener("click", (e) => { e.stopPropagation(); gold ? hold(true) : ready(); });
    const swing = () => { // the picture's two door leaves swing open
      if (over || intro.classList.contains("novid")) return;
      if (vid) vid.pause();
      if (hall) hall.go(); else intro.classList.remove("gl");
      intro.classList.remove("gd-play", "run"); intro.classList.add("novid");
      later(() => intro.classList.add("names"), 2300); later(gold ? () => hold() : ready, gold ? 4800 : 9600);
    };
    const save = navigator.connection && navigator.connection.saveData;
    const start = () => {
      if (over) return;
      if (!vid || save) return swing();
      let on = false;
      const slow = setTimeout(() => { if (!on) swing(); }, 3500); timers.push(slow);
      vid.addEventListener("error", swing);
      vid.addEventListener("timeupdate", () => {
        if (on || over || vid.currentTime < .03 || intro.classList.contains("novid")) return; on = true;
        clearTimeout(slow); intro.classList.add("run");
        const len = (vid.duration || 8) * 1000;
        later(() => intro.classList.add("names"), len * .42); later(gold ? () => hold() : ready, gold ? len * .42 + 2600 : len + 4200);
      });
      vid.addEventListener("ended", () => later(gold ? () => hold() : ready, gold ? 0 : 3200));
      if (!vid.src) vid.src = vid.dataset.src; intro.classList.add("gd-play"); vid.play().catch(swing);
    };
    // every picture of the opening is there before anything moves (or after 5 seconds), so the doors never jump or flash
    const css = getComputedStyle(document.body), load = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => (im.decode ? im.decode().then(ok, ok) : ok()); im.onerror = ok; im.src = src; });
    const pics = ["--gd-doors", "--gd-aisle", "--bp-wall"].map((v) => (css.getPropertyValue(v).replace(/\\/g, "").match(/url\(["']?(.*?)["']?\)/) || [])[1]).filter(Boolean).concat([...cover.querySelectorAll(".cs-photo img")].map((i) => i.src));
    // Android: the film is loaded before it starts, so it does not stop half-way (an iPhone only loads it when it plays)
    const film = () => new Promise((ok) => { if (!vid || save || !/Android/i.test(navigator.userAgent)) return ok(); vid.addEventListener("canplaythrough", ok, { once: true }); vid.addEventListener("error", ok, { once: true }); vid.src = vid.dataset.src; vid.load(); });
    // the pieces of the one surface (--bp-wall and the rest may come from the CDN: readable there, as the petals' picture is)
    const pieces = () => { if (!lite) return; const u = ["--gd-doors", "--gd-aisle", "--bp-wall"].map((v) => (css.getPropertyValue(v).replace(/\\/g, "").match(/url\(["']?(.*?)["']?\)/) || [])[1]); if (!u.every(Boolean)) return;
      return Promise.all(u.map((src) => new Promise((ok, no) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => ok(im); im.onerror = no; im.src = src; }))).then((im) => { if (!over && !intro.classList.contains("novid")) hall = surface(im); }).catch(() => {}); };
    Promise.race([Promise.all((lite ? [pieces()] : pics.map(load)).concat(film(), lite ? [...cover.querySelectorAll(".bp-ov img")].map((i) => load(i.src)) : [])), new Promise((ok) => setTimeout(ok, 5000))]).then(() => setTimeout(start, 700));
  }

  cover.addEventListener("coveropen", (e) => {
    e.preventDefault(); const done = e.detail;
    document.dispatchEvent(new Event("gd-burst"));
    cover.classList.add("opening");
    // the letter is there at once and the opening dissolves over it
    setTimeout(() => { done(); cover.classList.add("done"); setTimeout(() => cover.remove(), 1300); }, still ? 200 : 120);
  });
})();
