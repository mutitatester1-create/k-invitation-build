// SWAN LAKE (views/invite/swan-cover.ejs, swan-hero.ejs, public/css/tpl-swan.css).
// Cover: the swans glide in (sw-glide) and meet (sw-met): a heart of light rises and opens with the couple's picture.
// Open (invite.js "coveropen", the cover has data-own): the swans lift away and two wings sweep shut (sw-go), feathers burst,
// the letter is put under the cover and the wings open again over it (sw-out). Skip ends it at once.
// Letter: moving water light, drifting feathers, the pair swimming across between some sections; names fit on their line.
(function () {
  "use strict";
  var body = document.body; if (!body.classList.contains("layout-swan")) return;
  var Q = new URLSearchParams(location.search), rec = Q.has("rec"), embed = body.classList.contains("embed");
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches || rec;
  var $ = function (s, r) { return (r || document).querySelector(s); }, all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var W = window.SWAN || { f: [], g: "" };
  function wide(el) { var g = document.createRange(); g.selectNodeContents(el); return g.getBoundingClientRect().width; }

  // ================= the cover =================
  var cover = $("#cover");
  if (cover && cover.classList.contains("cover-swan")) (function () {
    var C = cover.classList, names = $(".c-names", cover), vid = $(".sw-ph video", cover), timers = [];
    function at(ms, f) { timers.push(setTimeout(f, ms)); }
    // names on one line when they fit, else one under the other, then smaller; both blocks of words stay in their place
    function fit() {
      if (C.contains("sw-go")) return;
      var top = $(".sw-top", cover), low = $(".sw-low", cover), a = $(".sw-fit", top), b = $(".sw-fit", low), room = a.clientWidth - parseFloat(getComputedStyle(a).paddingLeft) * 2;
      a.style.zoom = b.style.zoom = names.style.fontSize = ""; names.classList.remove("two");
      var w = wide(names), f = parseFloat(getComputedStyle(names).fontSize), i;
      if (w > room) { names.classList.add("two"); for (i = 0; i < 24 && Math.max.apply(null, all("span", names).map(wide)) > room; i++) { f *= .95; names.style.fontSize = f + "px"; } }
      [[a, top], [b, low]].forEach(function (p) { for (var z = 1, n = 0; n < 16 && p[0].getBoundingClientRect().height > p[1].clientHeight + 1; n++) { z *= .95; p[0].style.zoom = z.toFixed(3); } });
    }
    fit(); addEventListener("resize", fit); addEventListener("load", fit); if (document.fonts) document.fonts.ready.then(fit);
    function play() { if (vid) { vid.muted = true; var p = vid.play(); if (p && p.catch) p.catch(function () {}); } }
    // the swans glide in and meet
    if (still) { C.add("sw-calm", "sw-glide", "sw-met"); play(); }
    else requestAnimationFrame(function () { requestAnimationFrame(function () { C.add("sw-glide"); at(4700, function () { C.add("sw-met"); play(); }); }); });

    var over = false;
    function finish() { if (over) return; over = true; timers.forEach(clearTimeout); try { if (vid) vid.pause(); } catch (e) {} cover.remove(); }
    cover.addEventListener("coveropen", function (ev) {
      ev.preventDefault(); var show = ev.detail, shown = false;
      function letter() { if (shown) return; shown = true; show(); fitHero(); }
      $(".sw-skip", cover).addEventListener("click", function (x) { x.stopPropagation(); letter(); finish(); });
      timers.forEach(clearTimeout); timers = [];
      if (still) { letter(); C.add("sw-out"); return at(600, finish); }
      C.add("sw-met", "sw-go");
      at(620, function () { $(".sw-burst", cover).classList.add("on"); });
      at(1250, function () { letter(); C.add("sw-out"); }); // the wings are shut: the letter goes under them
      at(2500, finish);
    });
  })();

  // ================= the letter =================
  // each name on its own line, never broken: both get smaller together until the longer fits
  function fitHero() {
    var box = $(".hero .names"); if (!box) return; var ns = all(".n", box), room = box.clientWidth - 6; ns.forEach(function (n) { n.style.fontSize = ""; });
    var f = Math.min.apply(null, ns.map(function (n) { var w = wide(n), s = parseFloat(getComputedStyle(n).fontSize); return w > room ? Math.max(13, s * room / w * .98) : s; }));
    ns.forEach(function (n) { n.style.fontSize = f.toFixed(1) + "px"; });
  }
  fitHero(); addEventListener("resize", fitHero); addEventListener("load", fitHero); if (document.fonts) document.fonts.ready.then(fitHero);
  if (embed) return;
  // soft light moving on the water-paper
  ["a", "b"].forEach(function (k) { var l = document.createElement("i"); l.className = "sw-light " + k; l.setAttribute("aria-hidden", "true"); body.insertBefore(l, body.firstChild); });
  if (still) return;
  // a few feathers drifting down
  if (W.f.length) {
    var dr = document.createElement("div"); dr.className = "sw-drift"; dr.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 6; i++) dr.innerHTML += '<i style="--x:' + (8 + (i * 37) % 84) + "%;--d:" + (16 + (i * 5) % 9) + "s;--w:" + (-(i * 4.3) % 22).toFixed(1) + "s;--z:" + (.7 + (i % 3) * .2).toFixed(2) + ";--dx:" + ((i % 2 ? -1 : 1) * (40 + (i * 17) % 60)) + "px;--r:" + (i * 71) % 360 + 'deg"><img src="' + W.f[i % W.f.length] + '" alt=""></i>';
    body.appendChild(dr);
  }
  // the pair swims across between some of the sections, when that place comes into view
  if (W.g) {
    var secs = all("main.inv-card > section").filter(function (s) { return s.offsetHeight; }), passes = [];
    secs.forEach(function (s, k) { if (k % 3 !== 1 || !s.nextElementSibling) return; var p = document.createElement("div"); p.className = "sw-pass"; p.setAttribute("aria-hidden", "true"); p.innerHTML = "<i></i>"; s.parentNode.insertBefore(p, s.nextElementSibling); passes.push(p); });
    if ("IntersectionObserver" in window) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: .6 }); passes.forEach(function (p) { io.observe(p); }); }
    else passes.forEach(function (p) { p.classList.add("in"); });
  }
})();
