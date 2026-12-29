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

  // CSS animations and transitions follow the virtual clock: each is paused and set to the time it has been running
  var seen = new WeakMap();
  R.sync = function () {
    if (!document.getAnimations) return;
    document.getAnimations().forEach(function (a) {
      var s = seen.get(a);
      if (!s) { s = { st: R.vt, ct: a.currentTime || 0 }; seen.set(a, s); }
      try { if (a.playState !== "paused") a.pause(); a.currentTime = s.ct + (R.vt - s.st); } catch (e) {}
    });
  };
  // move the clock on by ms: due timers run in order, then one round of animation frames
  R.step = function (ms) {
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
  };
  // until the recording starts, everything stays at time 0 (the cover as it first appears)
  (function hold() { if (R.started) return; R.sync(); rRAF(hold); })();

  document.documentElement.classList.add("rec");
  var st = document.createElement("style");
  st.textContent = "html{scroll-behavior:auto!important}html.rec .music-btn,html.rec .demo-bar,html.rec .live-bar,html.rec .help-fab,html.rec .ci-skip,html.rec .gd-skip{visibility:hidden!important}" +
    "html.rec,html.rec body{scrollbar-width:none}html.rec::-webkit-scrollbar,html.rec body::-webkit-scrollbar{display:none}";
  (document.head || document.documentElement).appendChild(st);
  W.__rec = R;
})();
