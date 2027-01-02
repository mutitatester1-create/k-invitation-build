// The guest's name in its box: the owner's own size (--gz, 60 to 150 %) and, for a long name or line, a little smaller than normal so
// that it keeps clear of the box's sides and ornaments (owner 2027-01-02). Never under 60 %. After the design's own fitting.
// In its own file so that published copies get it too (src/snapshot.js live()).
(function () {
  "use strict";
  var BOX = ".rl-plq,.c-guest,.plaque2,.gb-frame,.gb-band,.gb-img,.cl-guest,.cv-guest,.rj-label,.sb-guest,.sw-guest,.md-guest,.lm-label,.wa-band,.og-tag,.lf-guest,.pt-guest,.rc-guest,.ch-plaque,.wv-plaque,.fg-plaque,.kf-guest,.vo-plate,.tb-tag";
  function wide(t) { var r = document.createRange(), a = 1e9, b = -1e9; r.selectNodeContents(t); [].forEach.call(r.getClientRects(), function (q) { if (q.width > 1) { a = Math.min(a, q.left); b = Math.max(b, q.right); } }); return Math.max(0, b - a); }
  function boxOf(t) { // the nearest box round the name that can be seen
    for (var e = t.parentElement; e; e = e.parentElement) {
      var c = getComputedStyle(e), b = getComputedStyle(e, "::before"), seen = function (x) { return (x.borderImageSource && x.borderImageSource !== "none") || x.backgroundImage !== "none" || (parseFloat(x.borderLeftWidth) > 0 && x.borderLeftStyle !== "none") || !/rgba\(.*, 0\)|transparent/.test(x.backgroundColor); };
      if (c.webkitBackgroundClip !== "text" && seen(c) || b.content !== "none" && b.position === "absolute" && seen(b)) return e;
      if (e.matches(BOX) && !e.parentElement.closest(BOX)) return e;
    }
  }
  function cut(t, b) { // some of it is hidden ("...") or it runs out of the middle piece of a plaque
    var m = t.closest(".pq-mid"); if (m && wide(t) > m.getBoundingClientRect().width + 1) return true;
    for (var e = t; e && e !== b.parentElement; e = e.parentElement) if (getComputedStyle(e).overflowX !== "visible" && e.clientWidth && e.scrollWidth > e.clientWidth + 1) return true;
  }
  function fit() {
    var own = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--gz")) || 1;
    [].forEach.call(document.querySelectorAll("#cover strong,#s-home strong"), function (t) {
      if (!t.closest(BOX)) return; t.style.zoom = own === 1 ? "" : own; var b = boxOf(t); if (!b) return;
      var long = t.textContent.replace(/[\u17b4-\u17d3\u200b\s]/g, "").length > 16, max = long && own <= 1 ? .84 : .95; if (!long && own <= 1) return;
      var ratio = function () { return wide(t) / (b.getBoundingClientRect().width || 1e9); }, r = ratio(), z = own;
      for (var n = 0; n < 9 && (r > max || cut(t, b)) && z > Math.min(own, 1) * .6; n++) {
        var was = z, r0 = r; z = Math.max(Math.min(own, 1) * .6, z * Math.max(.88, Math.min(.96, max / r))); t.style.zoom = z.toFixed(3); r = ratio();
        if (r > r0 - .004 && !cut(t, b)) { if (r0 <= 1) t.style.zoom = was === 1 ? "" : was.toFixed(3); break; } // a box that follows the text: it always fits
      }
    });
  }
  window.guestFit = fit; var soon = function () { setTimeout(fit, 30); };
  fit(); addEventListener("load", soon); addEventListener("resize", soon); if (document.fonts && document.fonts.ready) document.fonts.ready.then(soon);
})();
