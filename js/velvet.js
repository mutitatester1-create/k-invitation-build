// VELVET (views/invite/velvet-cover.ejs, public/css/tpl-velvet.css): the unveiling, and the letter's garlands, lamps and petals.
// The cloth is a mesh with the velvet picture on it (WebGL): closed it hangs over the oval frame, and while it moves every point
// travels to its place in the drape tied at the side, so the folds really gather. Only the ~2.5 s of the opening use WebGL: before
// it a still picture of the same mesh shows (veil.webp), and if WebGL is missing or the phone is slow the still pictures part
// (.vo-lite). tool/velvet/cloth.mjs photographs the mesh (window.VELVET) for those pictures.
(function () {
  var cover = document.getElementById("cover"), body = document.body;
  var QS = new URLSearchParams(location.search), rec = QS.has("rec");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); }, all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  // ---------------------------------------------------------------- the cloth
  var NU = 34, NV = 44;
  function mix(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  // closed: half a cloth laid over the oval, u 0 = the middle, 1 = the outer edge; box = [middle x, top, half width, height]
  function closed(u, v, B, o) {
    var arc = 1 - Math.sqrt(Math.max(0, 1 - u * u * .97)), top = arc * .27 * (1 - v * .2), hem = .97 - .012 * Math.cos(u * 15) - .05 * u * u * u + .012 * Math.sin(u * 7);
    o.x = B[0] + B[2] * u * (.93 + .05 * smooth(v * 1.6) + .012 * Math.sin(v * 5));
    o.y = B[1] + B[3] * mix(top, hem, v);
    o.s = 1.1 - .42 * Math.pow(u, 3.2) - .1 * smooth(1 - v * 5) + .05 * Math.cos(u * 21) * v;
    return o;
  }
  // open: hung from the board, swept down to the tie at the side, the tail falling under it; D = [outer edge x, top, width, height, tie at]
  function open(u, v, D, o) {
    var w = D[2], q = 1 - u, vt = .7, tx = w * (.075 + .125 * q), ty = D[3] * (D[4] + .012 * Math.sin(u * 9)), x, y;
    if (v < vt) {
      var t = v / vt, k = 1 - t, x0 = w * (.02 + .8 * q), belly = D[3] * D[4] * (.62 + .36 * q), bx = w * (.05 + .74 * q);
      x = k * k * x0 + 2 * k * t * bx + t * t * tx; y = 2 * k * t * belly + t * t * ty;
      o.s = 1.12 - .5 * Math.pow(t, 5) + .1 * Math.sin(u * 26 + t * 2) * t - .12 * smooth(1 - t * 9);
    } else {
      var r = (v - vt) / (1 - vt), f = smooth(r * 1.5);
      x = mix(tx, w * (.015 + .4 * q), f) + w * .012 * Math.sin(r * 5 + u * 5) * r; y = mix(ty, D[3] * (.985 - .05 * q - .007 * Math.cos(u * 20)), r);
      o.s = .62 + .46 * smooth(r * 2.2) + .12 * Math.sin(u * 26) * (1 - r * .4) - .1 * r;
    }
    o.x = D[0] + x; o.y = D[1] + y;
    return o;
  }
  function Cloth(cv, img, trim) {
    var gl = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
    if (!gl) throw new Error("no webgl");
    var vs = "attribute vec2 p;attribute vec4 a;uniform vec2 r;uniform vec2 o;varying vec4 q;void main(){q=a;vec2 c=(p+o)/r*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);}";
    var fs = "precision mediump float;uniform sampler2D t;uniform vec4 k;uniform vec3 g;varying vec4 q;void main(){if(k.a>0.){gl_FragColor=vec4(k.rgb*k.a,k.a);return;}" +
      "vec3 c=texture2D(t,vec2(q.x*1.15+.02,q.y)).rgb;float l=dot(c,vec3(.4,.5,.1));c*=q.z;" +
      "float h=smoothstep(.976,.98,q.y),b=max(h,smoothstep(.034,.028,q.x)*q.w);float w=q.y*150.*(1.-h)+q.x*90.*h;" + // the gold braid on the hem, and on the inner edge once the cloth opens
      "vec3 d=g*(.62+.55*l+.2*abs(sin(w)))*clamp(q.z,.6,1.1);gl_FragColor=vec4(mix(c,d,b),1.);}";
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    var P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(P); gl.useProgram(P);
    var n = (NU + 1) * (NV + 1), V = new Float32Array(n * 6), I = [], i, j;
    // outer folds first, so the inner edge lies on top
    for (i = NU - 1; i >= 0; i--) for (j = 0; j < NV; j++) { var a = i * (NV + 1) + j; I.push(a, a + 1, a + NV + 1, a + 1, a + NV + 2, a + NV + 1); }
    var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
    var lp = gl.getAttribLocation(P, "p"), la = gl.getAttribLocation(P, "a"); gl.enableVertexAttribArray(lp); gl.enableVertexAttribArray(la);
    gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(la, 4, gl.FLOAT, false, 24, 8);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (w) { gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    var ur = gl.getUniformLocation(P, "r"), uo = gl.getUniformLocation(P, "o"), uk = gl.getUniformLocation(P, "k");
    gl.uniform3fv(gl.getUniformLocation(P, "g"), trim === "silver" ? [.86, .9, .98] : [.98, .77, .38]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    var A = {}, O = {};
    // time: seconds since the cloth began to move; S = { W, B, D } in CSS px (stage right half mirrored)
    this.draw = function (S, time, shadow) {
      var W = cv.width, H = cv.height, k = W / S.W; gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(ur, S.W, H / k);
      for (var side = 1; side >= -1; side -= 2) {
        var c = 0;
        for (i = 0; i <= NU; i++) for (j = 0; j <= NV; j++) {
          var u = i / NU, v = j / NV;
          closed(u, v, S.B, A); open(u, v, S.D, O);
          var A0 = 2 * S.B[0] - A.x; // the left half (the mirror below makes the right one)
          // the top goes first, the hem and the outer folds follow a little later
          var t = (time - .3 * v - .12 * u) / 1.45, e = t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - smooth(t), 1.5), air = t > 0 && t < 1 ? Math.sin(Math.PI * t) : 0;
          var x = mix(A0, O.x, e), y = mix(A.y, O.y, e), after = Math.max(0, time - 1.75 - .2 * v);
          x += air * S.B[2] * (.07 * Math.sin(v * 7 - time * 6 + u * 4) * v); y -= air * S.B[3] * .1 * v * (1 - .5 * u);
          if (t >= 1) x += Math.exp(-2.6 * after) * Math.sin(after * 7) * S.D[2] * .035 * Math.min(1, v * 1.5) * (1 - u * .6); // it swings a little before it is still
          V[c++] = side > 0 ? x : 2 * S.B[0] - x; V[c++] = y; V[c++] = u; V[c++] = v;
          V[c++] = mix(A.s, O.s, e) + air * .12 * Math.sin(u * 13 + v * 5 - time * 5); V[c++] = smooth(e * 3 - .4);
        }
        gl.bufferData(gl.ARRAY_BUFFER, V, gl.DYNAMIC_DRAW);
        if (shadow !== false) for (var z = 1; z <= 4; z++) { gl.uniform4f(uk, .16, .01, .04, .085); gl.uniform2f(uo, 0, z * S.B[2] * .014); gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_SHORT, 0); }
        gl.uniform4f(uk, 0, 0, 0, 0); gl.uniform2f(uo, 0, 0); gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_SHORT, 0);
      }
    };
    this.free = function () { var x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); };
  }
  function place() { // where the cloth hangs, from the still pictures' own boxes
    var v = $(".vo-veil", cover), d = $(".vo-drape.l", cover), c = cover.getBoundingClientRect(), a = v.getBoundingClientRect(), b = d.getBoundingClientRect();
    return { W: c.width, H: c.height, B: [a.left + a.width / 2, a.top, a.width / 2, a.height], D: [b.left, b.top, b.width, b.height, .57] };
  }
  window.VELVET = { Cloth: Cloth };

  if (cover && cover.classList.contains("cover-velvet")) {
    var cv = $(".vo-cloth", cover), vid = $(".vo-ph video", cover), cloth = null, tex = null, zooming = false;
    var lite = reduce || rec || /[?&]lite\b/.test(location.search) || (/Android/i.test(navigator.userAgent) && ((navigator.deviceMemory || 4) <= 3 || (navigator.hardwareConcurrency || 8) <= 4));
    // names that are still too tall for the cloth (long names, two languages) get smaller until they fit
    var fit = function () {
      var b = $(".vo-names", cover), t = b && $(".c-headline", b), h = b && $(".c-names", b); if (!h || cover.classList.contains("vo-go")) return;
      h.style.zoom = ""; var z = 1, H = b.clientHeight - (t ? t.getBoundingClientRect().height : 0); while (z > .5 && h.getBoundingClientRect().height > H * .98) { z -= .06; h.style.zoom = z.toFixed(2); }
    };
    fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fit(); setTimeout(fit, 250); }); // the title is arched first (invite.js)
    addEventListener("resize", fit);
    var ready = function () { // the canvas is prepared after the page has loaded, so the first screen comes first
      if (lite || tex) return; tex = new Image(); tex.onload = function () { try { size(); cloth = new Cloth(cv, tex, cv.dataset.trim); cloth.draw(place(), 0); } catch (e) { cloth = null; } }; tex.src = cv.dataset.velvet; };
    var size = function () { var k = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 2 : 1.6); cv.width = Math.round(cover.clientWidth * k); cv.height = Math.round(cover.clientHeight * k); };
    if (document.readyState === "complete") ready(); else addEventListener("load", ready, { once: true });

    cover.addEventListener("coveropen", function (ev) {
      ev.preventDefault();
      var done = ev.detail, over = false, timers = [], C = cover.classList, raf = 0;
      function at(f, ms) { timers.push(setTimeout(f, ms)); }
      function cls(c, ms) { at(function () { C.add(c); }, ms); }
      function finish() {
        if (over) return; over = true; timers.forEach(clearTimeout); cancelAnimationFrame(raf);
        body.classList.add("v-land"); done(); C.add("vo-out"); setTimeout(function () { body.classList.remove("v-land"); }, 900); // the letter's top is there at once under the fading cover
        setTimeout(function () { if (vid) vid.pause(); if (cloth) cloth.free(); cover.remove(); }, 800);
      }
      $(".vo-skip", cover).addEventListener("click", function (x) { x.stopPropagation(); finish(); });
      var lights = all(".vo-lantern,.vo-lamp", cover);
      C.add("vo-go");
      if (vid) { vid.muted = true; vid.addEventListener("playing", function () { C.add("vo-play"); }); var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
      if (reduce || rec) { lights.forEach(function (l) { l.classList.add("lit"); }); C.add("vo-calm", "vo-swagin", "vo-show", "vo-named"); return at(finish, rec ? 2600 : 1700); }
      lights.forEach(function (l, i) { at(function () { l.classList.add("lit"); }, 200 + i * 230); });
      cls("vo-untie", 750);
      var T = 1150; // the cloth starts to move
      at(cloth ? move : part, T);
      function part() { C.add("vo-lite"); void cover.offsetWidth; C.add("vo-part"); }
      function move() {
        var S = place(), t0 = 0, last = 0, slow = 0, n = 0;
        raf = requestAnimationFrame(function step(now) {
          if (!t0) { t0 = now; cloth.draw(S, 0); C.add("vo-moving"); }
          else if (++n < 14 && now - last > 60) slow++;
          last = now;
          if (slow > 5) { C.remove("vo-moving"); cv.style.display = "none"; return part(); } // too slow for this phone: the still pictures
          var t = (now - t0) / 1000; cloth.draw(S, t);
          if (t < 4.2 && !over) raf = requestAnimationFrame(step);
        });
      }
      cls("vo-show", T + 450); cls("vo-swagin", T + 700); cls("vo-tied", T + 1750); cls("vo-petal", T + 1500);
      cls("vo-bowing", T + 1650); cls("vo-named", T + 2450);
      at(function () { // into the oval until the photo fills the whole screen, corners too (more on wide screens, past the drapes)
        var r = $(".vo-ph", cover).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, X = Math.max(x, innerWidth - x), Y = Math.max(y, innerHeight - y);
        cover.style.setProperty("--zs", (Math.hypot(X / r.width, Y / r.height) * (innerWidth > innerHeight * .65 ? 2.6 : 2.06)).toFixed(3)); C.add("vo-zoom");
      }, T + 4700);
      at(land, T + 6000);
      // ... and back out of the same photo in the letter: the letter starts as big as the cover's photo and exactly over it, then settles to its size
      function land() {
        if (over) return; var card = $("main.inv-card"), a = $(".vo-ph", cover).getBoundingClientRect(), to = card && $(".hero .vf-hero .vf-ph", card);
        if (!to) return finish();
        over = true; timers.forEach(clearTimeout); cancelAnimationFrame(raf);
        var mine = $("video", to); if (vid && mine) try { mine.currentTime = vid.currentTime; } catch (e) {}
        document.documentElement.classList.add("v-back"); body.classList.add("v-land", "v-back"); done();
        var b = to.getBoundingClientRect(), m = card.getBoundingClientRect(), k = a.width / b.width;
        var fx = function (p, q) { return (p - k * q) / (1 - k); }; // the point that stays where it is
        card.style.transformOrigin = (fx(a.left + a.width / 2, b.left + b.width / 2) - m.left) / m.width * 100 + "% " + (fx(a.top + a.height / 2, b.top + b.height / 2) - m.top) / m.height * 100 + "%";
        card.style.transition = "none"; card.style.transform = "scale(" + k + ")"; void card.offsetWidth;
        C.add("vo-gone"); card.style.transition = "transform 1.5s cubic-bezier(.5,0,.15,1) .14s"; card.style.transform = "scale(1)";
        setTimeout(function () { if (vid) vid.pause(); if (cloth) cloth.free(); cover.remove(); }, 420);
        setTimeout(function () { card.style.transform = card.style.transformOrigin = card.style.transition = ""; body.classList.remove("v-land", "v-back"); document.documentElement.classList.remove("v-back"); }, 1750);
      }
    });
  }

  // ---------------------------------------------------------------- the letter
  var main = $("main.inv-card"); if (!main || body.classList.contains("embed")) return;
  // lanterns hang beside some titles and light up as they come on screen; roses close the letter
  var add = function (el, c) { var i = document.createElement("i"); i.className = c; i.setAttribute("aria-hidden", "true"); el.appendChild(i); return i; };
  ["#s-date,#s-countdown", "#s-venue", "#s-gifts,#rsvp", "#s-wishes"].forEach(function (s) { var e = $(s); if (e) { add(e, "va-lan l"); add(e, "va-lan r"); } });
  add(main, "va-rose l"); add(main, "va-rose r"); body.classList.add("v-roses", "v-in");
  var marks = all(".va-lan,.vh-lamp", main);
  if (!("IntersectionObserver" in window) || reduce) return marks.forEach(function (m) { m.classList.add("lit"); });
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("lit", e.isIntersecting); }); }, { rootMargin: "-18% 0px -14% 0px" });
  marks.forEach(function (m) { io.observe(m); });
  if (rec) return;
  // petals drift down over the letter; more of them for a moment while the guest scrolls
  var air = document.createElement("div"); air.className = "va-air"; air.setAttribute("aria-hidden", "true");
  for (var i = 0; i < 12; i++) { var p = document.createElement("i"); p.className = i > 4 ? "more" : ""; p.innerHTML = '<b class="p' + (i % 3 + 1) + '"></b>';
    p.style.cssText = "--x:" + (i % 2 ? 90 + (i * 7) % 6 : (i * 5) % 6) + "%;--d:" + (8 + (i * 5) % 6) + "s;--w:" + -((i * 2.3) % 12).toFixed(1) + "s;--z:" + (.6 + (i % 4) * .15).toFixed(2) + ";--dx:" + (i % 4 < 2 ? 1 : -1) * (3 + (i * 13) % 9) + "px"; air.appendChild(p); }
  body.appendChild(air);
  var off = 0; addEventListener("scroll", function () { air.classList.add("busy"); clearTimeout(off); off = setTimeout(function () { air.classList.remove("busy"); }, 900); }, { passive: true });
})();
