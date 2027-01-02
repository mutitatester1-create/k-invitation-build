// The light gradient behind one of the cover's texts ("easy to read" tick in Arrange cover, owner 2027-01-02: very light, not too black).
// One wide band across the cover that fades out above and below the text; black behind light or gold letters, white behind dark ones.
//   window.CG = ["<selector>", ...]    the texts that have it (src/coverels.js); COVER_GRAD() draws again (public/js/cover-arrange.js)
(function () {
  "use strict";
  var cover = document.getElementById("cover"); if (!cover) return; var bands = [], timer = 0, n = 0;
  function lum(el) { // how light the letters are: their colour, or the colours of the gold drawn through them
    var e = el.querySelector(".g,span") || el, c = getComputedStyle(e), rx = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g, m, a = [], t = c.webkitTextFillColor || c.color;
    var of = function (s) { var r = [], x; rx.lastIndex = 0; while ((x = rx.exec(s))) if (x[4] === undefined || +x[4] > .3) r.push((.299 * x[1] + .587 * x[2] + .114 * x[3]) / 255); return r; };
    a = of(t); for (var p = e; !a.length && p && p !== cover.parentNode; p = p.parentElement) a = of(getComputedStyle(p).backgroundImage); if (!a.length) a = of(c.color);
    return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 1;
  }
  function seen(el) { var o = 1; for (var p = el; p && p !== cover; p = p.parentElement) o *= parseFloat(getComputedStyle(p).opacity); return getComputedStyle(el).visibility === "hidden" ? 0 : o; }
  function put() {
    if (document.hidden) return; var C = cover.getBoundingClientRect(); if (!C.height) return;
    bands.forEach(function (b) {
      var t = b.el.getBoundingClientRect(), r = b.i.getBoundingClientRect(), k = r.width / b.i.offsetWidth || 1; if (!t.height) { b.i.style.opacity = 0; return; }
      var up = Math.max(34 * k, t.height * .75), top = t.top - up, h = t.height + 2 * up;
      b.i.style.left = (b.i.offsetLeft + (C.left - r.left) / k) + "px"; b.i.style.top = (b.i.offsetTop + (top - r.top) / k) + "px"; b.i.style.width = C.width / k + "px"; b.i.style.height = h / k + "px";
      b.i.style.opacity = seen(b.el).toFixed(2);
    });
  }
  function draw() {
    bands.forEach(function (b) { b.i.remove(); }); bands = [];
    (window.CG || []).forEach(function (s) {
      var el = null; try { el = cover.querySelector(s); } catch (e) {} if (!el) return;
      var i = document.createElement("i"), d = lum(el) > .5 ? "0,0,0" : "255,255,255", a = d === "0,0,0" ? .4 : .55; i.className = "ca-grad"; i.setAttribute("aria-hidden", "true");
      i.style.cssText = "position:absolute;left:0;top:0;width:100px;height:60px;max-width:none;margin:0;padding:0;border:0;pointer-events:none;opacity:0;transition:opacity .4s ease;background:linear-gradient(180deg,rgba(" + d + ",0),rgba(" + d + "," + a * .45 + ") 20%,rgba(" + d + "," + a + ") 42%,rgba(" + d + "," + a + ") 58%,rgba(" + d + "," + a * .45 + ") 80%,rgba(" + d + ",0))";
      if (getComputedStyle(el).position === "static") el.style.position = "relative"; // the letters stay above it
      el.parentNode.insertBefore(i, el); bands.push({ el: el, i: i });
    });
    put(); put();
  }
  window.COVER_GRAD = draw; window.COVER_GRAD.put = put;
  draw(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw); addEventListener("resize", put);
  // openings bring their words in after a while: follow them until the cover is gone
  timer = setInterval(function () { if (!cover.isConnected || n++ > 400) return clearInterval(timer); put(); }, 300);
})();
