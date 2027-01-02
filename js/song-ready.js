// iPhone (Safari): a player may only make sound after a tap that used that player. An invitation's full song (#musicFull)
// starts by itself at 20 s, so the guest's taps prepare it too; without this Safari refuses it and the first 20 seconds
// repeat. load() downloads nothing yet (preload="none"); once the song is being fetched, a silent play + pause does the same.
// In its own file so that published copies, which keep their own invite.js, get it too (src/snapshot.js live()).
(function () {
  var full = document.getElementById("musicFull");
  if (!full) return;
  var types = ["touchend", "click"];
  function tapped(e) {
    if (!e.isTrusted) return;
    if (full.paused) {
      if (full.preload === "none") full.load();
      else { full.muted = true; full.play().catch(function () {}); full.pause(); full.muted = false; }
    }
    if (e.type === "click") types.forEach(function (t) { document.removeEventListener(t, tapped, true); });
  }
  types.forEach(function (t) { document.addEventListener(t, tapped, { capture: true, passive: true }); });
})();
// The join between the 20-second start and the full song (owner 2027-01-02: "when switch audio it's not smooth"). invite.js
// starts the full song when the start is over; a phone needs a moment for that, so there was a hole, and then a jump. Here the
// full song starts about 3 s early without sound, is brought to the same moment as the start, and the two change over while
// both play. The iPhone does not let a page change the volume, so there the sound changes over at once. When the full song is
// not there in time, the start fades out and the song fades in. invite.js (also the one kept by a published copy) is then told.
(function () {
  var full = document.getElementById("musicFull"), intro = document.getElementById("music");
  if (!full || !intro || /[?&]rec\b/.test(location.search)) return;
  var EARLY = 3.2, FADE = 0.7, HUSH = 0.004, timer = 0, state = 0; // 0 waiting, 1 the full song runs without sound, 2 changing over, 3 done
  // the iPhone takes a new volume and puts it back a moment later: ask again after that
  var canFade = false, probe = document.createElement("audio"); probe.volume = 0.5; setTimeout(function () { canFade = probe.volume === 0.5; }, 400);
  // Chrome follows small changes of speed exactly; Safari's place in the song stops and leaps then, so there it is moved instead
  var bySpeed = /Chrome\/\d/.test(navigator.userAgent); if (!bySpeed) EARLY = 5;
  var left = function () { return (intro.duration || 0) - intro.currentTime; };
  // an MP3 begins with 0.025 s of silence from its encoder, which browsers play and the 20-second start does not have
  var skew = function () { return canFade && /\.mp3(\?|$)/.test(full.currentSrc || full.src) ? 0.025 : 0; };
  function rate(r) { try { if (full.playbackRate !== r) full.playbackRate = r; } catch (e) {} }
  function stretch(on) { try { full.preservesPitch = full.webkitPreservesPitch = on; } catch (e) {} }
  function stop() { // the guest (or a clip with sound, vid.js) paused the music, or the song broke: as before the join
    clearInterval(timer); if (state !== 1 && state !== 2) return;
    state = 0; rate(1); stretch(true); full.pause(); full.muted = intro.muted = false;
    if (intro.volume !== full.volume) intro.volume = full.volume = 1; // the same on both: vid.js is holding them, leave it
  }
  function tell() { // invite.js moves its button to the full song; it would also jump to a place, which is not needed now
    var d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "currentTime");
    try { Object.defineProperty(full, "currentTime", { configurable: true, get: function () { return d.get.call(full); }, set: function () {} }); } catch (e) {}
    intro.dispatchEvent(new Event("ended")); delete full.currentTime;
  }
  function done() {
    clearInterval(timer); state = 3; rate(1); stretch(true); full.muted = false; if (canFade) full.volume = 1;
    tell(); intro.pause(); intro.muted = false; if (canFade) intro.volume = 1;
  }
  function start() {
    state = 1; stretch(false);
    if (canFade) full.volume = HUSH; else full.muted = true; // not quite silent: Chrome runs a silent player on another clock, 0.05 s off
    var want = intro.currentTime + 0.1; if (Math.abs(full.currentTime - want) > 0.4) full.currentTime = want;
    var p = full.play(); if (p && p.catch) p.catch(stop);
    var t0 = 0, len = FADE, lead = 0.1, was = 9, since = 0;
    timer = setInterval(function () {
      if (intro.paused && !intro.ended) return stop();
      var l = left(), runs = !full.paused && full.readyState > 2 && !full.seeking, now = performance.now();
      if (state === 1) {
        var off = full.currentTime - intro.currentTime - skew();
        if (runs && bySpeed) rate(Math.abs(off) < 0.004 ? 1 : Math.max(0.6, Math.min(1.6, 1 - off * 2.5)));
        if (!bySpeed) {
          if (!runs || Math.abs(off - was) > 0.02) { was = off; since = now; } // wait until it runs evenly, then move it by what is missing
          else if (now - since > 300 && Math.abs(off) > 0.012 && l > FADE + 0.7) { lead = Math.max(0, Math.min(1.5, lead - off)); full.currentTime = intro.currentTime + lead; was = 9; since = now; }
        }
        if (l > FADE + 0.1 && !intro.ended) return;
        if (!runs) { if (intro.ended) { stop(); late(); } return; }
        rate(1); state = 2; t0 = performance.now(); len = Math.max(0.08, Math.min(FADE, l - 0.05));
        if (!canFade) { full.muted = false; intro.muted = true; }
      }
      var k = Math.min(1, (performance.now() - t0) / 1000 / len);
      if (canFade) { full.volume = Math.max(HUSH, Math.sin(k * Math.PI / 2)); intro.volume = Math.max(0, Math.cos(k * Math.PI / 2)); } // together always as loud
      if (k === 1 || intro.ended) done();
    }, 25);
  }
  function late() { // the full song was not there in time
    if (canFade) {
      full.volume = 0;
      full.addEventListener("playing", function () { var t = performance.now(), i = setInterval(function () { var k = Math.min(1, (performance.now() - t) / 700); full.volume = k; if (k === 1) clearInterval(i); }, 25); }, { once: true });
      intro.volume = 1;
    }
    state = 3; intro.dispatchEvent(new Event("ended"));
  }
  // before invite.js hears it (capture): it keeps the first part of the work, fetching the full song at 10 s
  document.addEventListener("timeupdate", function (e) {
    if (e.target !== intro || state === 3) return;
    var l = left(); if (!intro.duration || l > EARLY + 0.3) return;
    e.stopImmediatePropagation();
    if (state || intro.paused || intro.loop || intro.volume < 1) return;
    if (full.readyState > 2 && l < EARLY && l > 0.5) start();
  }, true);
  document.addEventListener("loadedmetadata", function (e) { // what it downloads first
    if (e.target === full && full.currentTime < 1 && intro.duration && state !== 3) full.currentTime = Math.max(0, intro.duration - EARLY + 0.1);
  }, true);
  document.addEventListener("ended", function (e) {
    if (e.target !== intro || !e.isTrusted || state === 3) return;
    e.stopImmediatePropagation(); if (state) return; // the join's own timer finishes it
    if (full.error) { state = 0; intro.loop = true; intro.play(); return; }
    late();
  }, true);
  full.addEventListener("error", function () { if (state !== 3) stop(); });
})();
