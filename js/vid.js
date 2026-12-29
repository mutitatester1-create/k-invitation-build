// The couple's own clips (section #s-video, owner 2026-12-22): they start loading once the top of the letter has loaded
// (only the first frame on data-saver / 2G), and play on their own, without sound, while at least half of one is on screen;
// they pause when scrolled away. A clip the guest paused stays paused.
// A clip with its own sound (data-snd, owner 2026-12-27): it starts muted; once it has been on screen for a moment the music
// fades out and the clip's sound fades in, and the music comes back when the guest scrolls on. Not when the guest turned the
// music off, muted the clip, or when the browser refuses sound: then the clip goes on without sound and the music stays.
// The iPhone does not let a page change the volume, so there the sound changes over at once.
(function () {
  var vids = [].slice.call(document.querySelectorAll('#s-video .vid-up video'));
  if (!vids.length) return;
  var c = navigator.connection || {}, slow = c.saveData || /(^|-)2g$/.test(c.effectiveType || ''), rec = /[?&]rec\b/.test(location.search);
  var go = function () { vids.forEach(function (v) { if (v.preload === 'none') { v.preload = slow ? 'metadata' : 'auto'; try { v.load(); } catch (e) {} } }); };
  var later = function () { (window.requestIdleCallback || setTimeout)(go, { timeout: 2500 }); };
  if (document.readyState === 'complete') setTimeout(later, 1500); else addEventListener('load', function () { setTimeout(later, 1500); });

  // ---- the music ----
  var btn = document.getElementById('musicBtn'), songs = [].slice.call(document.querySelectorAll('audio#music, audio#musicFull'));
  var held = false, ours = false, mv = 1, mTimer = 0; // held: the music waits for a clip. mv: how loud the music is now
  var canFade = (function () { try { var a = document.createElement('audio'); a.volume = 0.5; return a.volume === 0.5; } catch (e) { return false; } })();
  var playing = function () { return songs.some(function (a) { return !a.paused; }); };
  function ramp(from, to, ms, set, done) { // returns its timer
    var t0 = Date.now(); if (!canFade || from === to) { set(to); if (done) done(); return 0; }
    var t = setInterval(function () { var k = Math.min(1, (Date.now() - t0) / ms); set(from + (to - from) * k); if (k === 1) { clearInterval(t); if (done) done(); } }, 40);
    return t;
  }
  function loud(x) { mv = x; songs.forEach(function (a) { a.volume = x; }); }
  function hold(ms) {
    if (!playing()) return;
    held = true; clearInterval(mTimer); if (btn) btn.classList.remove('playing');
    mTimer = ramp(mv, 0, ms, loud, function () { songs.forEach(function (a) { a.pause(); }); });
  }
  function release() {
    if (!held) return;
    held = false; clearInterval(mTimer);
    // the page's own button knows which player is on (the first 20 seconds or the full song)
    if (!playing()) { ours = true; if (btn) btn.click(); else if (songs[0]) { var p = songs[0].play(); if (p && p.catch) p.catch(function () {}); } setTimeout(function () { ours = false; }, 0); }
    if (btn) btn.classList.add('playing');
    mTimer = ramp(mv, 1, 1200, loud);
  }
  if (btn) btn.addEventListener('click', function () { // the guest asks for the music while a clip talks
    if (ours || !held) return;
    held = false; clearInterval(mTimer); loud(1); var v = now; now = null; if (v) hush(v, 0);
  }, true);

  // ---- a clip's sound ----
  var now = null; // the clip that is heard
  function mute(v, m) { v._mute = m; v.muted = m; } // v._mute: what this script set, so a change by the guest is noticed
  function hush(v, ms, done) { clearInterval(v._t); v._t = ramp(v.volume, 0, ms, function (x) { v.volume = x; }, function () { mute(v, true); v.volume = 1; if (done) done(); }); }
  function speak(v) {
    if (now === v || v._guestMuted || v._guestPaused || v.paused || !v.muted || rec || document.hidden) return;
    if (songs.length && btn && !playing() && !held) return; // the guest wants it quiet
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // no sound before a first tap
    var old = now; now = v; if (old) hush(old, 300);
    clearInterval(v._t); v._try = true; if (canFade) v.volume = 0; mute(v, false);
    var p = v.play(); if (p && p.catch) p.catch(function () {});
    setTimeout(function () { // refused: the browser stopped the clip
      v._try = false; if (now !== v) return;
      if (v.paused) { now = null; mute(v, true); v.volume = 1; var q = v.play(); if (q && q.catch) q.catch(function () {}); release(); return; }
      hold(900); v._t = ramp(v.volume, 1, 1100, function (x) { v.volume = x; });
    }, 180);
  }
  function quiet(v) { if (now !== v) return; now = null; hush(v, 450, function () { if (!v._seen && !v.paused) { v._ours = true; v.pause(); } }); release(); }

  vids.forEach(function (v) {
    mute(v, true); v.playsInline = true; v.setAttribute('playsinline', ''); v.loop = true;
    v.addEventListener('pause', function () { if (v._try) return; if (!v._ours) { v._guestPaused = true; if (now === v) { now = null; clearInterval(v._t); mute(v, true); v.volume = 1; release(); } } v._ours = false; });
    v.addEventListener('play', function () { v._guestPaused = false; });
    v.addEventListener('volumechange', function () {
      if (v.muted === v._mute) return;
      v._mute = v.muted; v._guestMuted = v.muted; clearInterval(v._t); // the guest pressed the clip's own sound button
      if (v.muted) { if (now === v) { now = null; release(); } }
      else if (!v.paused) { var old = now; now = v; if (old && old !== v) hush(old, 200); v.volume = 1; hold(400); }
    });
  });
  // iPhone: only a player that a tap has used may be heard later. load() downloads nothing yet while preload="none".
  var loudOnes = vids.filter(function (v) { return v.hasAttribute('data-snd'); }), types = ['touchend', 'click'];
  function tapped(e) {
    if (!e.isTrusted) return;
    loudOnes.forEach(function (v) { if (!v.paused) return; if (v.preload === 'none') v.load(); else { v._ours = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); v.pause(); } });
    if (e.type === 'click') types.forEach(function (t) { document.removeEventListener(t, tapped, true); });
  }
  if (loudOnes.length && !rec) types.forEach(function (t) { document.addEventListener(t, tapped, { capture: true, passive: true }); });

  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (e.intersectionRatio >= 0.5) {
        if (!v._seen && v.hasAttribute('data-snd')) { clearTimeout(v._wait); v._wait = setTimeout(function () { if (v._seen) { if (v.readyState > 2) speak(v); else v.addEventListener('playing', function () { if (v._seen) speak(v); }, { once: true }); } }, 500); }
        v._seen = true;
        if (!slow && !v._guestPaused && v.paused) { if (v.preload === 'none') go(); var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      } else if (e.intersectionRatio < 0.2) {
        v._seen = false; clearTimeout(v._wait);
        if (now === v) quiet(v); else if (!slow && !v.paused) { v._ours = true; v.pause(); }
      }
    });
  }, { threshold: [0, 0.2, 0.5, 0.8] });
  vids.forEach(function (v) { io.observe(v); });
  // another tab or app in front: a clip that is heard waits, and goes on when the guest is back
  document.addEventListener('visibilitychange', function () {
    var v = now; if (!v) return;
    if (document.hidden) { if (!v.paused) { v._ours = true; v._away = true; v.pause(); } }
    else if (v._away) { v._away = false; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  });
})();
