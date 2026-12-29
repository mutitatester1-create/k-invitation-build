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
