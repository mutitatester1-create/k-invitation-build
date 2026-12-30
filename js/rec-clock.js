// Story video recording (views/invite/story.ejs + public/js/record.js): the invitation runs on a virtual clock.
// Loaded first in <head> when the page is opened with ?rec=1 inside the recorder. Timers, animation frames,
// performance.now/Date.now and every CSS animation and transition only move when the recorder calls __rec.step(ms),
// so the phone can take as long as it needs to copy each frame and the video still plays at normal speed.
// While the recorder copies a frame (__rec.capturing) the real timers are used, so the copying library works.
(function () {
  "use strict";
  var W = window, P = W.performance;
  var rn = P.now.bind(P), rd = Date.now, rRAF = W.requestAnimationFrame.bind(W), rCAF = W.cancelAnimationFrame.bind(W);
  var rST = W.setTimeout.bind(W), rCT = W.clearTimeout.bind(W), rSI = W.setInterval.bind(W), rCI = W.clearInterval.bind(W);
  var BASE = 1e7; // virtual timer ids start here, real ones stay below
  var R = { vt: 0, capturing: false, started: false, timers: [], rafs: [], id: BASE, real: { setTimeout: rST, rAF: rRAF, now: rn } };
  var p0 = rn(), d0 = rd();
  P.now = function () { return R.capturing ? rn() : p0 + R.vt; };
  Date.now = function () { return R.capturing ? rd() : d0 + R.vt; };
  function add(fn, ms, args, every) {
    var id = ++R.id;
    if (typeof fn === "function") R.timers.push({ id: id, at: R.vt + Math.max(0, +ms || 0), fn: fn, a: args, every: every ? Math.max(4, +ms || 0) : 0 });
    return id;
  }
  W.setTimeout = function (fn, ms) { return R.capturing ? rST.apply(W, arguments) : add(fn, ms, [].slice.call(arguments, 2), false); };
  W.setInterval = function (fn, ms) { return R.capturing ? rSI.apply(W, arguments) : add(fn, ms, [].slice.call(arguments, 2), true); };
  W.clearTimeout = W.clearInterval = function (id) {
    if (id > BASE) { R.timers = R.timers.filter(function (t) { return t.id !== id; }); return; }
    rCT(id); rCI(id);
  };
  W.requestAnimationFrame = function (fn) { if (R.capturing) return rRAF(fn); var id = ++R.id; R.rafs.push({ id: id, fn: fn }); return id; };
  W.cancelAnimationFrame = function (id) { if (id > BASE) R.rafs = R.rafs.filter(function (r) { return r.id !== id; }); else rCAF(id); };
  // the recorder adds the song itself; the page's own audio and videos stay silent
  try { HTMLMediaElement.prototype.play = function () { return Promise.resolve(); }; } catch (e) {}

  // The first picture of the video is the one Facebook, TikTok and Telegram show, so it is never an empty page (owner 2026-12-30):
  // - an invitation starts with its cover finished (R.ready): the time its names and ornaments take to come in runs before the first frame;
  // - a wish letter shows itself finished for HOLD ms, runs back in BACK ms, then plays its entrance as before. What moves all the time
  //   (falling petals, a shine without a delay) just goes on.
  var HOLD = 1500, BACK = 600, FULL = 9000, letter = null, from = -1;
  function isLetter() { return letter || (letter = !!document.querySelector(".wl")); }
  function ease(x) { return x * x * (3 - 2 * x); }
  function entrance(v) { return v < HOLD ? FULL + v : v < HOLD + BACK ? (FULL + HOLD) * (1 - ease((v - HOLD) / BACK)) : v - HOLD - BACK; }
  function ambient(a) { try { var t = a.effect.getTiming(); return t.iterations === Infinity && t.delay <= 0; } catch (e) { return false; } }
  // the cover is finished when nothing in it that ends by itself is still running; never so long that the cover opens
  function settled(c) {
    return !document.getAnimations().some(function (a) {
      var e = a.effect, t; if (!e || !e.target || !c.contains(e.target)) return false; t = e.getComputedTiming();
      return t.iterations !== Infinity && isFinite(t.endTime) && (a.currentTime || 0) < t.endTime - 60;
    });
  }
  R.ready = function () {
    var c = document.querySelector(".cover"); if (!c || isLetter() || c.matches(".intro:not(.hold)")) return; // doors that open by themselves are the start of the film
    for (var i = 0; i < 150 && c.isConnected && !c.hidden; i++) { if (i >= 30 && settled(c)) break; tick(1000 / 30); }
  };

  // CSS animations and transitions follow the virtual clock: each is paused and set to the time it has been running
  var seen = new WeakMap();
  R.sync = function () {
    if (!document.getAnimations) return;
    document.getAnimations().forEach(function (a) {
      var s = seen.get(a);
      if (!s) { s = { st: R.vt, ct: a.currentTime || 0, in: isLetter() && !R.vt && !ambient(a) }; seen.set(a, s); }
      try { if (a.playState !== "paused") a.pause(); a.currentTime = s.in ? s.ct + (from >= 0 ? entrance(R.vt - from) : FULL) : s.ct + (R.vt - s.st); } catch (e) {}
    });
  };
  // move the clock on by ms: due timers run in order, then one round of animation frames
  var warm = false;
  R.step = function (ms) { if (!warm) { warm = true; R.sync(); R.ready(); } if (R.started && from < 0) from = R.vt; tick(ms); };
  function tick(ms) {
    var end = R.vt + ms, guard = 0;
    while (guard++ < 5000) {
      var nx = null;
      for (var i = 0; i < R.timers.length; i++) { var t = R.timers[i]; if (t.at <= end && (!nx || t.at < nx.at)) nx = t; }
      if (!nx) break;
      R.vt = Math.max(R.vt, nx.at);
      if (nx.every) nx.at += nx.every; else R.timers.splice(R.timers.indexOf(nx), 1);
      try { nx.fn.apply(W, nx.a); } catch (e) { console.error(e); }
    }
    R.vt = end;
    var rs = R.rafs; R.rafs = [];
    rs.forEach(function (r) { try { r.fn(p0 + R.vt); } catch (e) { console.error(e); } });
    R.sync();
  }
  // until the recording starts, everything stays at time 0 (the cover as it first appears)
  (function hold() { if (R.started) return; R.sync(); rRAF(hold); })();

  document.documentElement.classList.add("rec");
  var st = document.createElement("style");
  st.textContent = "html{scroll-behavior:auto!important}html.rec .music-btn,html.rec .demo-bar,html.rec .live-bar,html.rec .help-fab,html.rec .ci-skip,html.rec .gd-skip{visibility:hidden!important}" +
    "html.rec,html.rec body{scrollbar-width:none}html.rec::-webkit-scrollbar,html.rec body::-webkit-scrollbar{display:none}";
  (document.head || document.documentElement).appendChild(st);
  W.__rec = R;
})();
