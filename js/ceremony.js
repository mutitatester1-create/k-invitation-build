// CEREMONY layout (layout "ceremony", public/css/tpl-ceremony.css): starts the title and name entrances.
// The cover's pieces rise in once the fonts are ready (so the Khmer title doesn't jump from a fallback font); the letter's
// title and name come in when the invitation is opened (body.opened), or at once when there is no cover.
(function () {
  var b = document.body;
  if (!b || !b.classList.contains("layout-ceremony")) return;
  var go = function () { b.classList.add("cr-go"); };
  var t = setTimeout(go, 1200);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { clearTimeout(t); requestAnimationFrame(go); });
  else go();
  var letter = function () { b.classList.add("cr-in"); };
  if (!b.classList.contains("has-cover") || b.classList.contains("opened")) return letter();
  new MutationObserver(function (_, mo) { if (b.classList.contains("opened")) { mo.disconnect(); setTimeout(letter, 150); } }).observe(b, { attributes: true, attributeFilter: ["class"] });
})();
