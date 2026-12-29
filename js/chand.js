// CHANDELIER HALL (layout "chand"; views/invite/chand-cover.ejs, public/css/tpl-chand.css).
// The light is the animation. Cover, through invite.js's "coveropen" event (the cover has data-own):
//   1 lower   the unlit chandelier comes down on its chain and settles with a small swing
//   2 light   its rings light from the bottom up; the canvas relights the carved wall from the lamp, so petals rise out of the
//             shadow; the names turn from plain plaster to gold as the light reaches them
//   3 locket  the oval door opens, the couple's clip or photo is behind it, and the view goes through it into the letter
//   The relief comes from the picture itself (its brightness is used as height), one small shader, one draw a frame, only while
//   the light changes. Without WebGL, on weak phones and with reduced motion the picture is only dimmed and brightened.
// Letter: every carved panel is stored lit from the left and lit from the right (--l, 0..1, how far it has scrolled), so the
//   shadows in the carving move as the guest scrolls; the crystal strands swing a little with the speed of the scroll.
(function () {
  "use strict";
  var body = document.body; if (!body.classList.contains("layout-chand")) return;
  var Q = new URLSearchParams(location.search), nav = navigator, android = /Android/i.test(nav.userAgent);
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, rec = Q.has("rec"), embed = body.classList.contains("embed");
  var low = !!(nav.connection && nav.connection.saveData) || (android && ((nav.deviceMemory && nav.deviceMemory <= 3) || nav.hardwareConcurrency <= 4));
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function ease(x) { return x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x); }

  var VS = "attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;u.y=1.-u.y;gl_Position=vec4(p,0.,1.);}";
  // h(): brightness of the picture, a little blurred = the height of the carving. L: the lamp, W: a warm wash that grows from it
  var FS = "precision mediump float;varying vec2 u;uniform sampler2D t;uniform vec2 px,L;uniform float P,A,R;" +
    "float h(vec2 q){return dot(texture2D(t,q).rgb,vec3(.35,.45,.2));}" +
    "void main(){vec3 c=texture2D(t,u).rgb;" +
    "vec2 g=vec2(h(u-vec2(px.x,0.))-h(u+vec2(px.x,0.)),h(u-vec2(0.,px.y))-h(u+vec2(0.,px.y)));" +
    "vec2 d=L-u;d.y*=R;float r=length(d);vec2 n=d/max(r,.001);" +
    "float rake=clamp(1.+dot(g,vec2(-n.x,-n.y))*-4.2,.2,2.);" +
    "float reach=1.-smoothstep(P*1.9-.75,P*1.9+.05,r);" +
    "float lit=reach*P;vec3 warm=vec3(1.04,1.,.93);" +
    "vec3 dark=c*mix(c,vec3(1.),.62)*vec3(.80,.72,.68)*A*mix(1.,rake,.6);" +
    "vec3 on=c*warm*mix(rake,1.,smoothstep(.55,1.,P)*.62)*(1.+.10*(1.-r));" +
    "gl_FragColor=vec4(mix(dark,on,lit),1.);}";
  function relight(img, cv) {
    var gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" }); if (!gl) return null;
    function sh(k, s) { var o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; }
    var v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS), p = gl.createProgram(); if (!v || !f) return null;
    gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(p, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); } catch (e) { return null; }
    var U = {}; ["px", "L", "P", "A", "R"].forEach(function (n) { U[n] = gl.getUniformLocation(p, n); });
    gl.uniform2f(U.px, 2.2 / img.naturalWidth, 2.2 / img.naturalHeight);
    return {
      draw: function (x, y, power, amb) {
        var w = Math.min(img.naturalWidth, Math.round(cv.clientWidth * Math.min(devicePixelRatio || 1, android ? 1.5 : 2))), h = Math.round(w * cv.clientHeight / Math.max(1, cv.clientWidth));
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
        gl.uniform2f(U.L, x, y); gl.uniform1f(U.P, power); gl.uniform1f(U.A, amb); gl.uniform1f(U.R, h / w); gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      end: function () { var x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); }
    };
  }

  // ================= the cover =================
  var cover = $("#cover");
  if (cover && cover.classList.contains("cover-chand")) (function () {
    var img = $(".ch-img", cover), cv = $(".ch-gl", cover), lamp = $(".ch-lamp", cover), locket = $(".ch-locket", cover), vid = $("video", cover);
    var R = null, power = 0, lx = .5, ly = .02, idle = 0, open = false, over = false, timers = [], raf = 0;
    function paint() { if (R) R.draw(lx, ly, power, 1); else img.style.filter = "brightness(" + (.68 + .32 * power).toFixed(3) + ")"; }
    function boot() {
      if (!low && !reduce && !rec) { try { R = relight(img, cv); } catch (e) { R = null; } }
      if (R) cover.classList.add("ch-lit"); if (rec || reduce) power = 1;
      paint(); cover.classList.add("ch-ready"); if (R && !embed) idleRun();
    }
    // the words end above the guest's plaque on every screen: long names get smaller instead of running into it
    var front = $(".ch-front", cover), fit = $(".ch-fit", cover), foot = $(".ch-foot", cover);
    function room() {
      if (open || over) return; front.style.bottom = Math.max(0, cover.clientHeight - foot.offsetTop + 14) + "px";
      var k = Math.min(1, front.clientHeight / Math.max(1, fit.offsetHeight)); fit.style.transform = k < .995 ? "scale(" + k.toFixed(3) + ")" : "";
    }
    room(); addEventListener("resize", room); if (window.ResizeObserver) { var ro = new ResizeObserver(room); ro.observe(foot); ro.observe(fit); }
    if (img.complete && img.naturalWidth) boot(); else { img.addEventListener("load", boot, { once: true }); img.addEventListener("error", function () { cover.classList.add("ch-ready"); }, { once: true }); }
    addEventListener("resize", function () { if (!over) paint(); });
    // before opening: a very weak light wanders over the wall (follows a finger), so the carving is felt in the dark; ~20 frames a second
    var last = 0, tx = .5, ty = .4, cx = .5, cy = .4;
    function idleRun(t) {
      if (open || over) return; raf = requestAnimationFrame(idleRun); if (document.hidden || t - last < 50) return; last = t || 0; idle += .012;
      cx += ((tx + Math.sin(idle) * .28) - cx) * .06; cy += ((ty + Math.cos(idle * .7) * .12) - cy) * .06; lx = cx; ly = cy; power = .36; R.draw(lx, ly, power, 1);
    }
    cover.addEventListener("pointermove", function (e) { var r = cv.getBoundingClientRect(); if (!r.width) return; tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; }, { passive: true });
    if (vid) vid.load();

    cover.addEventListener("coveropen", function (e) {
      e.preventDefault(); if (open) return; open = true; cancelAnimationFrame(raf);
      var done = e.detail, C = cover.classList, t0 = 0;
      function at(f, ms) { timers.push(setTimeout(f, ms)); }
      function finish(fast) {
        if (over) return; over = true; timers.forEach(clearTimeout); cancelAnimationFrame(raf); done();
        C.add("ch-gone"); setTimeout(function () { if (R) R.end(); if (vid) vid.pause(); cover.remove(); }, fast ? 450 : 750);
      }
      $(".ch-skip", cover).addEventListener("click", function () { finish(true); }); C.add("opening");
      if (reduce || rec) { power = 1; paint(); C.add("ch-low", "ch-light", "ch-door-open"); at(function () { finish(); }, reduce ? 700 : 2600); return; }
      if (vid) { var pl = vid.play(); if (pl) pl.catch(function () {}); }
      C.add("ch-low");                                            // the chandelier comes down (CSS, 1.7 s)
      at(function () { C.add("ch-light"); }, 1350);               // rings and names (CSS)
      at(function () { C.add("ch-door-open"); }, 3900);
      at(function () { var r = locket.getBoundingClientRect(), k = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.75; cover.style.setProperty("--ox", (r.left + r.width / 2) + "px"); cover.style.setProperty("--oy", (r.top + r.height / 2) + "px"); cover.style.setProperty("--zk", k.toFixed(2)); C.add("ch-through"); }, 5350);
      at(function () { finish(); }, 6550);
      var p0 = power, x0 = lx, y0 = ly;
      (function step(now) {
        if (over) return; t0 = t0 || now || performance.now(); var t = ((now || performance.now()) - t0) / 1000;
        var down = ease(t / 1.4), on = ease((t - 1.3) / 2.3); lx = x0 + (.5 - x0) * down; ly = y0 + (.17 - y0) * down;
        power = p0 * (1 - down * .7) * (1 - on) + on; paint(); if (t < 3.8) raf = requestAnimationFrame(step);
      })();
    });
  })();

  // ================= the letter =================
  var card = $("main.inv-card"); if (!card || embed) return;
  var secs = [].slice.call(card.querySelectorAll(":scope > section")), joins = [];
  secs.forEach(function (s, i) {
    if (!i || s.classList.contains("ch-nojoin")) return;
    var j = document.createElement("div"); j.className = "ch-join" + (i % 2 ? "" : " b"); j.setAttribute("aria-hidden", "true");
    j.innerHTML = '<i class="ch-bank"></i><span class="ch-str">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<i style="--n:' + n + '"></i>'; }).join("") + "</span>";
    s.before(j); joins.push(j);
  });
  if (reduce || rec || !("IntersectionObserver" in window)) return;
  var live = new Set(), tick = 0, ly0 = scrollY, vel = 0, sw = 0, sv = 0;
  var io = new IntersectionObserver(function (es) { es.forEach(function (x) { x.isIntersecting ? live.add(x.target) : live.delete(x.target); }); ask(); }, { rootMargin: "60px 0px" });
  secs.concat(joins).forEach(function (s) { io.observe(s); });
  function frame() {
    tick = 0; var H = innerHeight, y = scrollY; vel = Math.max(-60, Math.min(60, y - ly0)); ly0 = y;
    sv += (vel * .10 - sw) * .09; sv *= .93; sw += sv; // the strands: a damped spring pushed by the scroll
    live.forEach(function (s) {
      if (s.classList.contains("ch-join")) return s.style.setProperty("--sw", sw.toFixed(2) + "deg");
      var r = s.getBoundingClientRect(); s.style.setProperty("--l", Math.max(0, Math.min(1, (H - r.top) / (H + r.height))).toFixed(3));
    });
    if (Math.abs(sw) > .04 || Math.abs(sv) > .02) ask();
  }
  function ask() { if (!tick) tick = requestAnimationFrame(frame); }
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); ask();
})();
