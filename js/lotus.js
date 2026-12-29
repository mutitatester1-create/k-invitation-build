// LOTUS FOLD (layout "lotus"; views/invite/lotus-cover.ejs, public/css/tpl-lotus.css).
// Cover, through invite.js's "coveropen" event (the cover has data-own):
//   1 fold    the film of the petals plays to its end; a tap on the flower itself plays it to the next petal (CUES) and stops there
//   2 photo   the sharp open flower takes the film's place and the couple's picture comes up in its middle, a ring runs over the water
//   3 letter  the cover's water goes, the flower travels to its place on the first page and loose petals drift out to the edges
//   A weak Android phone, data saver, or a film that does not start sees three photographs melt into each other instead; reduced motion and
//   the story recorder (?rec) the same without the travelling. Skip ends it at any time.
// Letter: wraps the date in its leaf, adds the stem, the water rings, and makes long names fit on their line.
(function () {
  "use strict";
  var body = document.body; if (!body.classList.contains("layout-lotus")) return;
  var Q = new URLSearchParams(location.search), nav = navigator, android = /Android/i.test(nav.userAgent);
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches || Q.has("rec"), embed = body.classList.contains("embed");
  var low = !!(nav.connection && nav.connection.saveData) || (android && ((nav.deviceMemory && nav.deviceMemory <= 3) || nav.hardwareConcurrency <= 4));
  var $ = function (s, r) { return (r || document).querySelector(s); }, all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var wait = function (ms, f) { return setTimeout(f, ms); };
  if (still) body.classList.add("lf-still");

  // a name is never broken: it gets smaller until it fits on its line
  function wide(el) { var g = document.createRange(); g.selectNodeContents(el); return g.getBoundingClientRect().width; }
  function fitLine(el, room, least) { el.style.fontSize = ""; var w = wide(el), f = parseFloat(getComputedStyle(el).fontSize); if (w > room && w) { f = Math.max(least || 11, f * room / w * .985); el.style.fontSize = f.toFixed(1) + "px"; } return f; }
  function fitHero() {
    var box = $(".hero .names"); if (!box) return; var room = box.clientWidth - 4, ns = all(".n", box); ns.forEach(function (n) { n.style.fontSize = ""; });
    var f = Math.min.apply(null, ns.map(function (n) { return fitLine(n, room); })); ns.forEach(function (n) { n.style.fontSize = f.toFixed(1) + "px"; }); // both names the same size
  }

  // ================= the cover =================
  var cover = $("#cover");
  if (cover && cover.classList.contains("cover-lotus")) (function () {
    var film = $(".lf-film", cover), v = $("video", film), mid = $(".lf-mid", film), end = $(".lf-end", film), flower = $(".lf-flower", cover), ring = $(".lf-ring", cover), names = $(".c-names", cover);
    var CUES = [1.15, 1.95, 2.35, 2.75, 3.15, 3.55, 4.15, 5.2, 6.15, 7.4], cue = 0, show = null, ended = false, done = false, dead = still || low, ph = 0;
    [mid, end].forEach(function (i) { i.src = i.dataset.src; });
    if (!dead) { v.preload = "auto"; v.src = cover.dataset.film; v.addEventListener("error", function () { dead = true; }); }

    // both blocks of words stay clear of the flower on every screen: names on one line when they fit, else one under the other, then smaller
    function fit() {
      var top = $(".lf-top", cover), low_ = $(".lf-low", cover), a = $(".lf-fit", top), b = $(".lf-fit", low_), room = names.parentElement.clientWidth - parseFloat(getComputedStyle(names.parentElement).paddingLeft) * 2, i, base, f;
      a.style.zoom = b.style.zoom = names.style.fontSize = ""; names.classList.remove("two");
      base = parseFloat(getComputedStyle(names).fontSize);
      var w = wide(names);
      if (w > room) { if (w > room * 1.18) names.classList.add("two"); f = base; for (i = 0; i < 24 && Math.max.apply(null, (names.classList.contains("two") ? all("span", names) : [names]).map(wide)) > room; i++) { f *= .95; names.style.fontSize = f + "px"; } }
      [[a, top], [b, low_]].forEach(function (p) { for (var z = 1, n = 0; n < 14 && p[0].getBoundingClientRect().height > p[1].clientHeight + 1; n++) { z *= .95; p[0].style.zoom = z.toFixed(3); } });
    }
    fit(); addEventListener("resize", fit); addEventListener("load", fit); if (document.fonts) document.fonts.ready.then(fit);

    function rings(scale0, scale1, ms, op) { if (ring.animate && !still) ring.animate([{ opacity: 0, transform: "scale(" + scale0 + ")" }, { opacity: op, offset: .15 }, { opacity: 0, transform: "scale(" + scale1 + ")" }], { duration: ms, easing: "cubic-bezier(.2,.6,.4,1)" }); }
    // the film up to a moment, then "then"; if it does not move for a while the photographs take over
    function play(to, rate, then) {
      var last = -1, since = performance.now(), t0 = since; ph++; var me = ph; v.playbackRate = rate;
      var p = v.play(); if (p && p.catch) p.catch(function () { if (me === ph && !v.currentTime) { dead = true; then(); } });
      (function tick() {
        if (me !== ph || done) return; var t = v.currentTime, now = performance.now();
        if (t > 0) v.classList.add("on");
        if (dead || t >= to || v.ended) { if (!v.ended && to < 99) v.pause(); return then(); }
        if (t !== last) { last = t; since = now; } else if (now - since > (v.currentTime ? 2500 : 3500)) { dead = true; return then(); }
        requestAnimationFrame(tick);
      })();
    }
    // petal by petal
    $(".lf-tap", cover).addEventListener("click", function () {
      if (cover.classList.contains("opening")) return;
      if (dead) return $("#openBtn").click();
      rings(.5, 1, 1500, .55);
      while (cue < CUES.length && CUES[cue] <= v.currentTime + .05) cue++;
      if (cue >= CUES.length) return $("#openBtn").click();
      play(CUES[cue++], 1, function () { if (cue >= CUES.length) $("#openBtn").click(); });
    });
    cover.addEventListener("coveropen", function (e) {
      e.preventDefault(); show = e.detail;
      if (dead) return photos();
      play(99, v.currentTime > 5 ? 1.15 : 1.3, function () { if (dead && !v.ended) return photos(); blossom(); });
    });
    // three photographs melting into each other
    function photos() { film.classList.add("still"); mid.classList.add("on"); wait(1050, function () { if (done) return; end.classList.add("on"); v.classList.remove("on"); wait(1000, blossom); }); }
    function blossom() {
      if (done || ended) return; ended = true; end.classList.add("on"); flower.classList.add("on"); rings(.5, 1.5, 2600, .8); wait(620, function () { film.classList.add("out"); });
      wait(still ? 1500 : 1250, letter);
    }
    function letter() {
      if (done) return; done = true; body.classList.add("lf-land"); show(); fitHero();
      var hero = $(".hero"), to = $(".hero .lf-flower"); if (hero) hero.classList.add("in");
      var a = flower.getBoundingClientRect(), b = to && to.getBoundingClientRect(); cover.classList.add("lf-leave");
      if (still || !b || !flower.animate) { body.classList.remove("lf-land"); cover.classList.add("lf-gone"); return wait(520, remove); }
      var m = "translate3d(" + (b.left + b.width / 2 - a.left - a.width / 2) + "px," + (b.top + b.height / 2 - a.top - a.height / 2) + "px,0) scale(" + b.width / a.width + ")";
      loose(b); words(hero);
      flower.animate([{ transform: "none" }, { transform: m }], { duration: 1300, easing: "cubic-bezier(.45,.05,.2,1)", fill: "forwards" }).onfinish = function () { body.classList.remove("lf-land"); requestAnimationFrame(function () { requestAnimationFrame(remove); }); };
      wait(2600, remove);
    }
    // the letter's own loose petals drift from under the flower to the edges
    function loose(b) {
      all(".hero .lf-loose img").forEach(function (p, i) {
        var r = p.getBoundingClientRect(), dx = b.left + b.width / 2 - r.left - r.width / 2, dy = b.top + b.height / 2 - r.top - r.height / 2, to = getComputedStyle(p).transform; if (to === "none") to = "";
        p.animate([{ transform: "translate3d(" + dx * .72 + "px," + dy * .72 + "px,0) " + to + " rotate(" + (i % 2 ? -70 : 80) + "deg) scale(.55)", opacity: 0 }, { opacity: 1, offset: .3 }, { transform: "translate3d(0,0,0) " + to, opacity: 1 }], { duration: 2300 + i * 220, easing: "cubic-bezier(.2,.6,.25,1)", fill: "backwards" });
      });
    }
    function words(hero) { all(":scope>*", hero).forEach(function (el, i) { if (el.matches(".lf-loose,.lf-hold")) return; el.animate([{ opacity: 0, transform: "translate3d(0,14px,0)" }, { opacity: 1, transform: "none" }], { duration: 900, delay: 500 + i * 110, easing: "cubic-bezier(.22,.8,.25,1)", fill: "backwards" }); }); }
    function remove() { if (cover && cover.parentNode) { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {} cover.remove(); } body.classList.remove("lf-land"); }
    $(".lf-skip", cover).addEventListener("click", function () { if (done) return remove(); done = true; ph++; show(); fitHero(); cover.classList.add("lf-leave", "lf-gone"); wait(520, remove); });
  })();

  // ================= the letter =================
  // the date in its leaf: everything above "save the date"
  var date = $("#s-date"); if (date) { var leaf = document.createElement("div"), stop = $(".addcal-t", date); leaf.className = "lf-leaf"; date.insertBefore(leaf, date.firstChild); while (leaf.nextSibling && leaf.nextSibling !== stop) leaf.appendChild(leaf.nextSibling); }
  // the stem beside the programme
  var ol = $("#s-schedule .timeline"), kind = (($(".hero .lf-petals") || {}).src || "").match(/ring-(\d)/); kind = kind ? kind[1] : 0; body.classList.add("lf-k" + kind);
  if (ol) { var st = document.createElement("li"); st.className = "lf-stem"; st.setAttribute("aria-hidden", "true"); st.setAttribute("role", "presentation"); st.innerHTML = '<span class="lf-rise"><i></i>' + [1, 2, 3].map(function (n) { return '<img class="h' + n + '" src="/img/lotusfold/head' + n + "-" + kind + '.webp" alt="">'; }).join("") + "</span>"; ol.insertBefore(st, ol.firstChild); }
  // a ring on the water behind the title of a section, once, as it arrives
  if (!still && !embed && !low) all("#s-venue,#rsvp,#s-wishes,#s-countdown,.thanks").forEach(function (s) { var i = document.createElement("img"); i.className = "lf-rp"; i.alt = ""; i.src = "/img/lotusfold/ripple.webp"; i.setAttribute("aria-hidden", "true"); s.appendChild(i); });
  fitHero(); addEventListener("resize", fitHero); addEventListener("load", fitHero); if (document.fonts) document.fonts.ready.then(fitHero);
})();
