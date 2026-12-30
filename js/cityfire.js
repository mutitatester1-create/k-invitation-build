// CITY LIGHTS (views/invite/cityfire-*.ejs, public/css/tpl-cityfire.css): the city at night, its fireworks and the marquee signs.
//   cover: the city's lights twinkle on, rockets rise and burst over the river (mirrored in the water), a sparkler writes the names into
//   the sky, the words come in. Open (invite.js "coveropen"): one big firework goes up, its flash fades into the letter, which is the same
//   city with the names in the sky. Skip, reduced motion and weak Android phones: a short fade to the finished city.
//   letter: city bokeh behind it, now and then a small firework, each section lights up like a sign of marquee bulbs as it comes in.
(function () {
  var B = document.body; if (!B.classList.contains("layout-cityfire")) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, rec = new URLSearchParams(location.search).has("rec"), embed = B.classList.contains("embed");
  var lite = /Android/i.test(navigator.userAgent) && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
  var cover = document.getElementById("cover"), main = document.querySelector("main.inv-card"); if (!main) return;
  var S = main.querySelector(".cf-scene"), W = main.querySelector(".cf-words"), all = function (r, s) { return r ? [].slice.call(r.querySelectorAll(s)) : []; };
  if (!S) return;
  var sky = S.querySelector(".cf-sky"), river = S.querySelector(".cf-river"), cv = S.querySelector(".cf-sparks"), pool = all(main, ".cf-pool img");
  var K = ((pool[0] && pool[0].getAttribute("src")) || "").match(/fw\d-(\d)/); K = K ? K[1] : "0";
  // the divider of the chosen colour set
  all(main, "img.deco-div").forEach(function (i) { var s = i.getAttribute("src") || ""; if (/divider-0\.webp/.test(s) && K !== "0") i.src = s.replace("divider-0.webp", "divider-" + K + ".webp"); });
  if (lite) S.classList.add("cf-lite");

  // ---- text that fits: smaller, step by step, until ok() says it fits ----
  function fonts(f) { f(); addEventListener("load", f); addEventListener("resize", f); if (document.fonts) { document.fonts.ready.then(function () { setTimeout(f, 30); }); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { setTimeout(f, 30); }); } }
  function shrink(el, name, ok, min) { var k = 1; el.style.setProperty(name, 1); while (k > (min || .3) && !ok()) { k -= .03; el.style.setProperty(name, k.toFixed(2)); } }
  function clear(ns) { ns.forEach(function (n) { n.style.fontSize = ""; all(n, "[style]").forEach(function (x) { x.style.fontSize = ""; }); }); }
  function words(root) { all(root, "*").concat(root).forEach(function (e) { [].slice.call(e.childNodes).forEach(function (t) { if (t.nodeType !== 3 || !/\S\s+\S/.test(t.data)) return; var f = document.createDocumentFragment(); t.data.split(/(\s+)/).forEach(function (w) { if (!w.trim()) return f.append(w); var b = document.createElement("span"); b.className = "w"; b.textContent = w; f.append(b); }); t.replaceWith(f); }); }); }
  function widest(n) { var g = document.createRange(); g.selectNodeContents(n); return g.getBoundingClientRect().width / (n.getBoundingClientRect().width / n.offsetWidth || 1); }
  function names(box, ns, width) {
    function run(two) { box.classList.toggle("two", two); clear(ns); shrink(box, "--k", function () { return box.scrollHeight <= box.clientHeight + 1 && ns.every(function (n) { return widest(n) <= width() + 1; }); }, .2); return Number(box.style.getPropertyValue("--k")); }
    function best() { var one = run(false), two = one < .8 ? run(true) : 0; return two < one * 1.12 ? run(false) : two; }
    box.classList.remove("tight"); if (best() < .5) { box.classList.add("tight"); best(); }
  }

  // ---- sparks: one canvas over the city (rockets, sparkler, the big burst) ----
  var ctx = cv && cv.getContext && cv.getContext("2d"), P = [], E = [], raf = 0, dpr = Math.min(2, devicePixelRatio || 1), cw = 0, ch = 0;
  var tone = getComputedStyle(B).getPropertyValue("--accent").trim() || "#ffd98a", tone2 = getComputedStyle(B).getPropertyValue("--primary").trim() || "#f3c977";
  function size() { if (!cv) return; var r = cv.getBoundingClientRect(); cw = r.width; ch = r.height; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
  function spark(x, y, vx, vy, life, r, c, g) { P.push({ x: x, y: y, vx: vx, vy: vy, t: 0, life: life, r: r, c: c || tone, g: g == null ? 60 : g }); }
  function tick(now) {
    raf = 0; if (!ctx) return; var dt = 1 / 60;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, cw, ch); ctx.globalCompositeOperation = "lighter";
    for (var j = E.length - 1; j >= 0; j--) if (E[j](dt) === false) E.splice(j, 1);
    for (var i = P.length - 1; i >= 0; i--) {
      var p = P[i]; p.t += dt; if (p.t >= p.life) { P.splice(i, 1); continue; }
      p.vy += p.g * dt; p.vx *= .985; p.vy *= .985; p.x += p.vx * dt; p.y += p.vy * dt;
      var a = 1 - p.t / p.life; ctx.globalAlpha = a * (.65 + Math.random() * .35); ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (.5 + a * .5), 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1; if (P.length || E.length) go();
  }
  function go() { if (!raf && ctx) raf = requestAnimationFrame(tick); }
  // a rocket from the river up to (x, y), then cb()
  function rocket(x, y, cb, dur) {
    if (!ctx) { if (cb) cb(); return; } var t = 0, x0 = x + (Math.random() - .5) * 30, y0 = ch * .7; dur = dur || .9;
    E.push(function (dt) { t += dt; var k = Math.min(1, t / dur), e = 1 - Math.pow(1 - k, 2), px = x0 + (x - x0) * e, py = y0 + (y - y0) * e; for (var n = 0; n < 3; n++) spark(px, py, (Math.random() - .5) * 18, 20 + Math.random() * 30, .5 + Math.random() * .3, 1.3, tone2, 40); if (k >= 1) { if (cb) cb(); return false; } }); go();
  }
  // a round burst of sparks drawn in code (with the picture of a firework laid over it)
  function pop(x, y, n, speed, life) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = speed * (.35 + Math.random() * .65); spark(x, y, Math.cos(a) * v, Math.sin(a) * v, life * (.6 + Math.random() * .5), 1.1 + Math.random() * 1.3, Math.random() < .3 ? "#fff" : i % 2 ? tone : tone2, 50); } go(); }

  // a firework picture: in the sky at (x %, y % of the sky), s px wide, and its reflection in the river
  var nfw = 0;
  function firework(x, y, s, which, box) {
    if (!pool.length) return; var src = pool[(which == null ? nfw++ : which) % pool.length], at = box || sky;
    function one(par, cls) { var im = document.createElement("img"); im.className = "cf-fw" + (cls || ""); im.alt = ""; im.src = src.currentSrc || src.src; im.style.cssText = "--x:" + x + ";--y:" + y + ";--s:" + Math.round(s) + ";--d:" + (2.2 + Math.random() * .9).toFixed(2) + "s"; par.append(im); setTimeout(function () { im.remove(); }, 3600); return im; }
    one(at); if (!box && river) { var H = S.offsetHeight, wl = H * .67, by = sky.offsetHeight * y / 100, ry = wl + Math.max(0, wl - by) * .2; one(river).style.setProperty("--y", Math.max(2, Math.min(80, (ry - river.offsetTop) / river.offsetHeight * 100)).toFixed(1)); }
  }
  // now and then a firework over the river, as long as the city is on screen
  var show = 0, onScreen = true;
  function shows(on) {
    clearTimeout(show); if (!on || reduce || rec || document.hidden) return;
    (function next() { show = setTimeout(function () { if (onScreen) { var x = 14 + Math.random() * 72, y = 18 + Math.random() * 30, s = Math.min(innerWidth, 640) * (.38 + Math.random() * .3); if (lite) firework(x, y, s); else rocket(cw * x / 100, sky.offsetHeight * y / 100, function () { firework(x, y, s); pop(cw * x / 100, sky.offsetHeight * y / 100, 26, 150, 1.1); }, .8); } next(); }, (lite ? 3600 : 2000) + Math.random() * 2400); })();
  }
  document.addEventListener("visibilitychange", function () { shows(!document.hidden && B.classList.contains("cf-live")); });

  // the sparkler writes the names: each line is shown from left to right behind a shower of sparks
  function sparkler(spans, done) {
    var i = 0, cr = cv ? cv.getBoundingClientRect() : { left: 0, top: 0 };
    spans.forEach(function (s) { s.style.setProperty("--p", 0); }); if (spans[0]) spans[0].parentNode.classList.add("cf-writing");
    (function line() {
      if (i >= spans.length) { if (spans[0]) spans[0].parentNode.classList.remove("cf-writing"); return done && done(); } var s = spans[i++], r = s.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(s); var tr = g.getBoundingClientRect(), t = 0, dur = Math.max(.7, Math.min(1.3, tr.width / 260));
      var x0 = (tr.left - r.left) / Math.max(1, r.width) * 100, x1 = (tr.right - r.left) / Math.max(1, r.width) * 100;
      E.push(function (dt) { t += dt; var k = Math.min(1, t / dur), p = x0 + (x1 - x0) * k; s.style.setProperty("--p", p.toFixed(1)); var px = r.left + r.width * p / 100 - cr.left, py = r.top + r.height * (.35 + Math.random() * .3) - cr.top; for (var n = 0; n < 5; n++) { var a = Math.random() * 6.283, v = 40 + Math.random() * 110; spark(px, py, Math.cos(a) * v, Math.sin(a) * v - 30, .35 + Math.random() * .4, .9 + Math.random(), Math.random() < .4 ? "#fff" : tone, 160); } if (k >= 1) { s.style.setProperty("--p", 100); setTimeout(line, 120); return false; } }); go();
    })();
  }

  // ---- the cover ----
  if (cover && cover.classList.contains("cover-cityfire")) {
    try { history.scrollRestoration = "manual"; } catch (e) {} scrollTo(0, 0);
    var box = cover.querySelector(".cv-names"), cn = all(box, ".c-names>span"), G = cover.querySelector(".cv-guest"), gs = G.querySelector("strong"), C = cover.classList, s = S.classList, T = [], over = false;
    function at(ms, f) { T.push(setTimeout(f, ms)); }
    words(gs); cn.forEach(words);
    var hd = cover.querySelector(".c-headline");
    fonts(function () {
      // the names fill the sky between the headline (one or two lines) and the top of the skyline
      var H = Math.max(innerHeight, 560), top = hd.offsetTop + hd.offsetHeight + 4; box.style.top = top + "px"; box.style.height = Math.max(110, H * .4 - top) + "px";
      names(box, cn, function () { return box.clientWidth; });
      gs.style.fontSize = ""; var fs = parseFloat(getComputedStyle(gs).fontSize), n = 0;
      while (n++ < 30 && fs > 10 && (G.scrollHeight > G.clientHeight + 1 || all(gs, ".w").some(function (w) { return w.offsetWidth > G.clientWidth * .8; }))) { fs *= .95; gs.style.fontSize = fs + "px"; }
    });
    function lights() { s.remove("cf-dark"); s.add("cf-wake"); at(2400, function () { s.remove("cf-wake"); s.add("cf-lit"); }); }
    function ready() { C.remove("cv-wait"); cn.forEach(function (x) { x.style.setProperty("--p", 100); }); if (cn[0]) cn[0].parentNode.classList.remove("cf-writing"); }
    if (reduce || rec || lite || embed) { s.remove("cf-dark"); s.add("cf-lit"); ready(); B.classList.add("cf-live"); if (lite) shows(true); }
    else {
      C.add("cv-wait"); cn.forEach(function (x) { x.style.setProperty("--p", 0); }); if (cn[0]) cn[0].parentNode.classList.add("cf-writing");
      var started = false, url = (getComputedStyle(B).getPropertyValue("--cf-dark").replace(/\\/g, "").match(/url\(["']?(.*?)["']?\)/) || [])[1];
      function start() { if (started || over) return; started = true; size();
        at(350, lights);
        at(1300, function () { var x = cw * .24, y = sky.offsetHeight * .3; rocket(x, y, function () { firework(24, 30, Math.min(innerWidth, 640) * .55, 0); pop(x, y, 40, 170, 1.2); }); });
        at(1900, function () { var x = cw * .78, y = sky.offsetHeight * .24; rocket(x, y, function () { firework(78, 24, Math.min(innerWidth, 640) * .5, 2); pop(x, y, 40, 170, 1.2); }); });
        at(2500, function () { var r = box.getBoundingClientRect(), c = cv.getBoundingClientRect(); firework(50, ((r.top + r.height / 2 - c.top) / sky.offsetHeight * 100), Math.min(innerWidth * 1.05, 700), 4); sparkler(cn, function () { if (!over) ready(); }); });
        at(2700, function () { C.remove("cv-wait"); });
        at(5200, function () { ready(); B.classList.add("cf-live"); shows(true); });
      }
      if (url) { var im = new Image(); im.onload = im.onerror = function () { setTimeout(start, 120); }; im.src = url; } setTimeout(start, 2500);
    }
    cover.addEventListener("coveropen", function (e) {
      e.preventDefault();
      var show_ = e.detail, w = W.classList;
      function done() { if (over) return; over = true; T.forEach(clearTimeout); C.add("v2"); show_(); B.classList.add("cf-live"); shows(true); setTimeout(function () { cover.remove(); }, 700); }
      function calm() { if (over) return; T.forEach(clearTimeout); s.remove("cf-dark", "cf-wake"); s.add("cf-lit"); C.add("v1", "v2"); w.remove("cf-mute"); s.remove("cf-mute"); setTimeout(done, 350); }
      cover.querySelector(".cv-skip").addEventListener("click", function (x) { x.stopPropagation(); calm(); });
      scrollTo(0, 0); T.forEach(clearTimeout); T = []; ready(); C.add("v1"); s.remove("cf-dark"); s.add("cf-lit");
      if (reduce) return calm();
      size(); var fl = cover.querySelector(".cv-flash"), cx = cw / 2, cy = sky.offsetHeight * .36;
      if (lite) { firework(50, 36, Math.min(innerWidth, 640) * 1.1, 0); at(500, function () { w.remove("cf-mute"); s.remove("cf-mute"); }); return at(1300, done); }
      rocket(cx, cy, function () {
        fl.style.setProperty("--fy", (cy / innerHeight * 100).toFixed(1) + "%"); fl.classList.add("on");
        firework(50, 36, Math.min(innerWidth * 1.4, 900), 0); firework(50, 36, Math.min(innerWidth, 640) * .8, 2);
        pop(cx, cy, 260, 420, 2); pop(cx, cy, 90, 200, 1.6);
        at(500, function () { w.remove("cf-mute"); s.remove("cf-mute"); });
        at(1300, function () { var x = cw * .2, y = sky.offsetHeight * .22; firework(20, 22, Math.min(innerWidth, 640) * .45, 5); pop(x, y, 30, 140, 1); });
        at(1650, function () { firework(82, 28, Math.min(innerWidth, 640) * .42, 3); });
        at(2000, done);
      }, 1);
      at(4200, done);
    });
  } else { S.classList.remove("cf-dark"); S.classList.add("cf-lit"); B.classList.add("cf-live"); }

  // ---- the first page ----
  var ns = all(W, ".n");
  ns.forEach(words); if (W) fonts(function () { names(W, ns, function () { return W.clientWidth; }); });
  addEventListener("resize", size); size();

  // ---- the letter: every section a sign edged with marquee bulbs ----
  var NS = "http://www.w3.org/2000/svg", signs = [];
  ["message", "couple", "parents", "procession", "countdown", "datecal", "schedule", "venue", "gallery", "video", "rsvp", "gift", "gifts", "wishes", "contacts", "thanks", "hosts"].forEach(function (c) {
    var sec = main.querySelector("section." + c + ",section#s-" + c); if (!sec || sec.classList.contains("hero") || sec.querySelector(".cf-sign")) return;
    var sign = document.createElement("div"); sign.className = "cf-sign"; while (sec.firstChild) sign.append(sec.firstChild); sec.append(sign);
    var svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "cf-bulbs"); svg.setAttribute("aria-hidden", "true");
    ["b0", "b1"].forEach(function (b) { var r = document.createElementNS(NS, "rect"); r.setAttribute("class", b); r.setAttribute("x", "6"); r.setAttribute("y", "6"); r.setAttribute("rx", "16"); r.setAttribute("width", "calc(100% - 12px)"); r.setAttribute("height", "calc(100% - 12px)"); svg.append(r); });
    sign.prepend(svg); signs.push(sec);
  });
  // an svg rect does not take calc(): its size is set in pixels when the sign changes size
  function fit(sec) { var g = sec.querySelector(".cf-sign"), w = g.offsetWidth, h = g.offsetHeight; all(g, ".cf-bulbs rect").forEach(function (r) { r.setAttribute("width", Math.max(0, w - 12)); r.setAttribute("height", Math.max(0, h - 12)); }); }
  signs.forEach(fit); if ("ResizeObserver" in window) { var ro = new ResizeObserver(function (es) { es.forEach(function (x) { var sec = x.target.closest("section"); if (sec) fit(sec); }); }); signs.forEach(function (sec) { ro.observe(sec.querySelector(".cf-sign")); }); }
  if (!("IntersectionObserver" in window) || embed) { signs.forEach(function (sec) { sec.classList.add("cf-on"); }); }
  if (!("IntersectionObserver" in window)) return;
  new IntersectionObserver(function (e) { onScreen = e[e.length - 1].isIntersecting; S.classList.toggle("cf-off", !onScreen); }).observe(S);
  if (!embed) { var lit = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("cf-on"); lit.unobserve(x.target); } }); }, { threshold: .12 }); signs.forEach(function (sec) { lit.observe(sec); }); }
  if (reduce || rec || embed) return;
  // ---- now and then a small firework in the night behind the letter, while the city is off screen ----
  var night = document.createElement("div"); night.className = "cf-night"; night.setAttribute("aria-hidden", "true"); B.append(night);
  (function small() { setTimeout(function () { if (!onScreen && !document.hidden && B.classList.contains("cf-live")) firework(8 + Math.random() * 84, 8 + Math.random() * 30, Math.min(innerWidth, 700) * (.22 + Math.random() * .16), null, night); small(); }, 3800 + Math.random() * 4200); })();
})();
