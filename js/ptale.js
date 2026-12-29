// POP-UP TALE (layout "ptale"; views/invite/ptale-*.ejs, public/css/tpl-ptale.css).
// Cover, through invite.js's "coveropen" event (the cover has data-own), about 7 s:
//   pt-go    the label and button go, the book grows to fill the screen and its cover swings open to the left
//   pt-up    the paper layers stand up from the page one after another, back to front (.pt-flat -> .pt-up on the scene)
//   pt-lit   the paper moon lights up with the couple's photo or clip, the birds fly, the names come up over the pond
//   pt-turn  the page turns over to the left and the letter is under it; the scene of the first page stands up again
//   Skip ends it at any time. Reduced motion and the story recorder (?rec): no growing or turning, a fade.
// Both scenes follow the phone's tilt (or the mouse), and sway a little by themselves; the first page's scene also moves with the scroll.
// Letter: a cut-paper piece stands up in some sections (the gate at the place, the couple at the thanks, a butterfly at the wishes).
(function () {
  "use strict";
  var body = document.body; if (!body.classList.contains("layout-ptale")) return;
  var Q = new URLSearchParams(location.search), still = matchMedia("(prefers-reduced-motion: reduce)").matches || Q.has("rec"), embed = body.classList.contains("embed");
  var $ = function (s, r) { return (r || document).querySelector(s); }, all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var wait = function (ms, f) { return setTimeout(f, ms); };
  if (still) body.classList.add("pt-still");
  var k = getComputedStyle(body).getPropertyValue("--pt-k").trim() || "0", V = (($(".pt-scene img") || {}).src || "").split("?v=")[1] || "1";

  // a name is never broken: it gets smaller until it fits on its line
  function wide(el) { var g = document.createRange(); g.selectNodeContents(el); return g.getBoundingClientRect().width; }
  function fitNames(box, sel) {
    if (!box) return; var ns = all(sel, box); if (!ns.length) return; ns.forEach(function (n) { n.style.fontSize = ""; });
    var room = box.clientWidth - 6, f = Math.min.apply(null, ns.map(function (n) { var w = wide(n), s = parseFloat(getComputedStyle(n).fontSize); return w > room && w ? Math.max(11, s * room / w * .98) : s; }));
    ns.forEach(function (n) { n.style.fontSize = f.toFixed(1) + "px"; });
  }
  function fitAll() { fitNames($(".hero .names"), ".n"); var t = $(".pt-title"); if (t) { fitNames($(".c-names", t), "span"); var z = $(".pt-fit", t); z.style.zoom = ""; var tb = t.getBoundingClientRect(), over = function () { var r = z.getBoundingClientRect(); return r.height > tb.height + 1 || all(".pt-fit>*", t).some(function (c) { var g = document.createRange(); g.selectNodeContents(c); var q = g.getBoundingClientRect(); return q.left < tb.left - 1 || q.right > tb.right + 1 || q.top < tb.top - 1 || q.bottom > tb.bottom + 1; }); }; for (var i = 0, s = 1; i < 16 && over(); i++) { s *= .94; z.style.zoom = s.toFixed(3); } } fitNames($(".pt-cap"), "span"); }

  // ---------- the scenes follow the phone ----------
  var scenes = all(".pt-scene"), tx = 0, ty = 0, gx = 0, gy = 0, have = false, t0 = performance.now();
  function onTilt(e) { if (e.gamma == null) return; have = true; tx = Math.max(-1, Math.min(1, e.gamma / 25)); ty = Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / 25)); }
  function onMove(e) { have = true; tx = (e.clientX / innerWidth - .5) * 2; ty = (e.clientY / innerHeight - .5) * 2; }
  addEventListener("deviceorientation", onTilt); addEventListener("pointermove", onMove, { passive: true });
  if (!still && !embed) (function loop(now) {
    var s = (now - t0) / 1000, ax = have ? tx : Math.sin(s * .55) * .55, ay = have ? ty : Math.sin(s * .37) * .3;
    gx += (ax - gx) * .06; gy += (ay - gy) * .06;
    scenes.forEach(function (sc) {
      var r = sc.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      var sy = sc.closest(".hero") ? Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight * 2)) : 0;
      sc.style.setProperty("--px", gx.toFixed(3)); sc.style.setProperty("--py", (gy + sy).toFixed(3));
    });
    requestAnimationFrame(loop);
  })(t0);
  // iPhone asks before it gives the tilt: on the first tap
  if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function") addEventListener("click", function ask() { removeEventListener("click", ask); try { DeviceOrientationEvent.requestPermission().catch(function () {}); } catch (e) {} });

  // ---------- the first page's scene: it stands up when it is seen ----------
  var hs = $(".hero .pt-scene");
  function standHero() { if (!hs || hs.classList.contains("pt-up")) return; hs.classList.add("pt-up"); wait(900, function () { hs.classList.add("pt-lit", "pt-on"); }); }
  if (hs) { hs.classList.add("pt-flat"); if (still || embed) { hs.classList.add("pt-up", "pt-lit", "pt-on"); } }

  // ---------- the cover ----------
  var cover = $("#cover");
  if (cover && cover.classList.contains("cover-ptale")) (function () {
    var book = $(".pt-book", cover), sc = $(".pt-scene", cover), cap = $(".pt-cap", cover), show = null, done = false;
    sc.classList.add("pt-flat");
    function fit() { fitAll(); }
    fit(); addEventListener("resize", fit); addEventListener("load", fit); if (document.fonts) document.fonts.ready.then(fit);
    cover.addEventListener("coveropen", function (e) {
      e.preventDefault(); show = e.detail;
      if (still) { sc.classList.add("pt-up", "pt-lit"); cover.classList.add("pt-go"); wait(1600, letter); return; }
      cover.classList.add("pt-go");
      // the book grows to fill the screen: the page, not the cover, is what stays
      var r = book.getBoundingClientRect(), z = Math.min(innerWidth / r.width, (innerHeight - 8) / r.height) * .97, dy = (innerHeight - r.height * z) / 2 - r.top;
      book.style.transform = "translate3d(0," + dy.toFixed(1) + "px,0) scale(" + z.toFixed(3) + ")";
      cap.style.top = Math.max(r.top + dy + r.height * z * .74, 0).toFixed(0) + "px";
      wait(650, function () { sc.classList.add("pt-up"); });
      wait(2150, function () { sc.classList.add("pt-lit", "pt-on"); cover.classList.add("pt-cap-on"); var v = $("video", sc); if (v) try { v.play(); } catch (x) {} });
      wait(5600, turn);
    });
    function turn() {
      if (done) return; letterUnder(); cover.classList.add("pt-turn");
      wait(450, function () { standHero(); }); wait(1750, remove);
    }
    function letterUnder() { if (show) { show(); show = null; } fitAll(); var h = $(".hero"); if (h) h.classList.add("in"); }
    function letter() { if (done) return; letterUnder(); standHero(); cover.classList.add("pt-gone"); wait(520, remove); }
    function remove() { done = true; if (cover && cover.parentNode) { all("video", cover).forEach(function (v) { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (x) {} }); cover.remove(); } standHero(); }
    $(".pt-skip", cover).addEventListener("click", function (e) { e.stopPropagation(); letter(); });
  })();
  else { fitAll(); wait(250, standHero); }

  // ---------- the letter: cut-paper pieces stand up in some sections ----------
  function piece(sel, name, where) {
    var s = $(sel); if (!s || $(".pt-pop", s)) return; var i = document.createElement("img"); i.className = "pt-pop pt-p-" + name; i.alt = ""; i.setAttribute("aria-hidden", "true"); i.loading = "lazy";
    i.src = "/img/ptale/" + name + "-" + k + ".webp?v=" + V; if (where === "end") s.appendChild(i); else s.insertBefore(i, s.firstChild);
  }
  // paper butterflies and romdoul blooms drift over the letter now and then (behind the words, never in the way of a tap)
  if (!still && !embed) { var fx = document.createElement("div"); fx.className = "pt-fx"; fx.setAttribute("aria-hidden", "true");
    var h = ""; for (var b = 0; b < 2; b++) h += '<span class="pt-bf f' + b + '"><img src="/img/ptale/butterfly-' + k + '.webp?v=' + V + '" alt=""></span>';
    for (var f = 0; f < 6; f++) h += '<img class="pt-fl" style="--x:' + (8 + f * 16) + '%;--d:' + (f * 2.3).toFixed(1) + 's;--t:' + (11 + f % 3 * 3) + 's;--w:' + (f % 2 ? 30 : -30) + 'px" src="/img/ptale/bloom-' + k + '.webp?v=' + V + '" alt="">';
    fx.innerHTML = h; body.insertBefore(fx, body.firstChild); }
  piece("#s-venue", "gate"); piece("#rsvp", "bird"); piece("#s-wishes", "butterfly"); piece(".thanks", "couple", "end");
  fitAll(); addEventListener("resize", fitAll); if (document.fonts) document.fonts.ready.then(fitAll);
})();
