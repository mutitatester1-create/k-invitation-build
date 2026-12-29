// Gold / gradient letters (background-clip: text) are painted only inside the text's own box. Khmer vowels and
// subscripts above and below the letters (ី ៉ ុ ូ ្…) and tall fonts can reach outside that box, and then they look
// cut off at the top or bottom. This measures each such text after the fonts load (and on resize) and adds just enough
// padding above/below, with the same negative margin, so the whole letter is painted and nothing on the page moves.
// The same at the sides: slanted and curly letters (Fasthand, Taprom, Moul…) lean out past the end of the word. A name
// kept on one line in a box that hides what does not fit is made smaller first, so a long name is never chopped.
// It runs outside the published snapshot, so it fixes every invitation and template, whatever font the owner picked.
(function () {
  var cv = document.createElement("canvas").getContext("2d"), SPARE = 3, MAX = 300, done = [];
  var PROPS = ["padding-top", "padding-bottom", "margin-top", "margin-bottom", "top", "height",
    "padding-left", "padding-right", "margin-left", "margin-right", "left", "width", "max-width"];

  function clipsText(c) { return /text/.test(c.webkitBackgroundClip || "") || /text/.test(c.backgroundClip || ""); }
  // how far the ink reaches above the top and below the bottom of the element's box (px, positive = cut).
  // Each line of a text node has a box from the font's ascent to its descent (Range rects), so the baseline is
  // that box's top + the font's ascent; nothing is added to the page while measuring.
  function overflow(el) {
    var r = el.getBoundingClientRect(), top = -1e9, bot = -1e9, n, rg = document.createRange();
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
    while ((n = w.nextNode())) {
      var t = n.nodeValue.trim(); if (!t || !n.parentNode) continue;
      rg.selectNodeContents(n); var lines = rg.getClientRects(); if (!lines.length) continue;
      var pc = getComputedStyle(n.parentNode);
      cv.font = pc.fontStyle + " " + pc.fontWeight + " " + pc.fontSize + " " + pc.fontFamily;
      // the font size is in the text's own CSS pixels; under CSS zoom (e.g. the initials' size slider) the screen
      // measures are zoomed, so the ink is scaled by the same zoom
      var m = cv.measureText(t), z = zoomOf(n.parentNode), asc = m.fontBoundingBoxAscent * z;
      for (var k = 0; k < lines.length; k++) {
        if (!lines[k].width) continue;
        var base = lines[k].top + asc;
        top = Math.max(top, r.top - (base - m.actualBoundingBoxAscent * z));
        bot = Math.max(bot, base + m.actualBoundingBoxDescent * z - r.bottom);
      }
    }
    return [top, bot];
  }
  // how far the ink reaches past the left and right of the box (px, positive = cut), line by line
  function sides(el) {
    var R = el.getBoundingClientRect(), L = -1e9, Rt = -1e9, n, rg = document.createRange(), w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
    while ((n = w.nextNode())) {
      var s = n.nodeValue; if (!s.trim() || !n.parentNode) continue;
      rg.selectNodeContents(n); var rects = rg.getClientRects(), lines = [];
      if (!rects.length) continue;
      if (rects.length === 1 || s.length > 300) lines = [{ t: s.trim(), l: rg.getBoundingClientRect().left, r: rg.getBoundingClientRect().right }];
      else for (var i = 0; i < s.length; i++) { // which letters are on which line
        rg.setStart(n, i); rg.setEnd(n, i + 1); var b = rg.getBoundingClientRect(), e = lines[lines.length - 1]; if (!b.width) { if (e) e.t += s[i]; continue; }
        if (e && Math.abs(e.y - b.top) < 4) { e.t += s[i]; e.l = Math.min(e.l, b.left); e.r = Math.max(e.r, b.right); } else lines.push({ t: s[i], y: b.top, l: b.left, r: b.right });
      }
      var pc = getComputedStyle(n.parentNode), z = zoomOf(n.parentNode), fs = px(pc.fontSize);
      cv.font = pc.fontStyle + " " + pc.fontWeight + " " + pc.fontSize + " " + pc.fontFamily;
      lines.forEach(function (o) {
        var t = o.t.trim(), m = cv.measureText(t), wrong = m.width * z < (o.r - o.l) * .5; // some phones say Khmer text is 0 wide: leave room for any letter
        if (!t) return;
        L = Math.max(L, R.left - (o.l - (wrong ? fs * .35 : m.actualBoundingBoxLeft) * z));
        Rt = Math.max(Rt, o.r + (wrong ? fs * .35 : m.actualBoundingBoxRight - m.width) * z - R.right);
      });
    }
    return Math.max(L, Rt);
  }
  // the same room on both sides, so centred words stay in the middle
  function widen(el) {
    var c = getComputedStyle(el), inline = c.display === "inline"; if (inline && el.getClientRects().length > 1) return;
    var o = sides(el); if (o <= -1) return;
    var a = Math.ceil((o + 2) / zoomOf(el)), w = el.offsetWidth, set = function (p, v) { el.style.setProperty(p, v, "important"); };
    if (done.indexOf(el) < 0) done.push(el);
    if (c.position === "absolute" || c.position === "fixed") { var l = px(c.left), wd = px(c.width); set("left", l - a + "px"); set("width", wd + 2 * a + "px"); return; }
    var pl = px(c.paddingLeft), pr = px(c.paddingRight), ml = px(c.marginLeft), mr = px(c.marginRight), mx = c.maxWidth, own = px(c.width);
    if (mx !== "none") set("max-width", "calc(" + mx + " + " + 2 * a + "px)");
    set("padding-left", pl + a + "px"); set("padding-right", pr + a + "px");
    set("margin-left", ml - a + "px"); set("margin-right", mr - a + "px");
    if (!inline && Math.abs(el.offsetWidth - w - 2 * a) > 1.5) set("width", own + 2 * a + "px"); // a box with its own set width
  }
  var small = [];
  function shrink(el) {
    var c = getComputedStyle(el), base = px(c.fontSize), fs = base;
    if (c.whiteSpace !== "nowrap" || c.overflowX === "visible" || !el.matches(".nk-n")) return;
    for (var k = 0; k < 6 && el.scrollWidth > el.clientWidth + 1 && fs > base * .4; k++) {
      fs = Math.max(base * .4, fs * el.clientWidth / el.scrollWidth * .98); el.style.setProperty("font-size", fs + "px", "important");
    }
    if (fs !== base) small.push(el);
  }
  function px(v) { return parseFloat(v) || 0; }
  // the zoom an element is drawn at (CSS zoom of it and its parents)
  function zoomOf(el) {
    if (typeof el.currentCSSZoom === "number") return el.currentCSSZoom || 1;
    var z = 1; for (var e = el; e && e.nodeType === 1; e = e.parentElement) z *= parseFloat(getComputedStyle(e).zoom) || 1;
    return z;
  }

  function fit() {
    // undo our last change first, so each pass measures the template's own box
    for (var i = 0; i < done.length; i++) PROPS.forEach(function (p) { done[i].style.removeProperty(p); });
    done = [];
    small.forEach(function (e) { e.style.removeProperty("font-size"); }); small = [];
    var list = document.querySelectorAll("body *"), seen = 0;
    var fixes = [], gold = [];
    for (var j = 0; j < list.length && seen < MAX; j++) {
      var el = list[j], c = getComputedStyle(el);
      if (!clipsText(c) || c.display === "none" || !el.textContent.trim() || !el.getClientRects().length) continue;
      seen++; gold.push(el); shrink(el);
      var o = overflow(el), up = o[0] > -SPARE ? Math.ceil(o[0] + SPARE) : 0, down = o[1] > -SPARE ? Math.ceil(o[1] + SPARE) : 0;
      if (up || down) fixes.push([el, c, up, down]);
    }
    // apply after measuring everything, so one change doesn't throw off the next measurement
    fixes.forEach(apply);
    // a box that its row squeezes (flex) may still fall short: measure those again and top up, at most twice
    for (var round = 0; round < 2 && fixes.length; round++) {
      fixes = fixes.map(function (f) {
        var o = overflow(f[0]);
        return [f[0], f[1], o[0] > -SPARE ? Math.ceil(o[0] + SPARE) : 0, o[1] > -SPARE ? Math.ceil(o[1] + SPARE) : 0];
      }).filter(function (f) { return f[2] || f[3]; });
      fixes.forEach(apply);
    }
    gold.forEach(widen);
  }
  // c is the element's live computed style, so a second call adds to what the first one set
  function apply(f) {
      var el = f[0], c = f[1], inline = c.display === "inline", z = zoomOf(el);
      f[2] = Math.ceil(f[2] / z); f[3] = Math.ceil(f[3] / z);
      // a grid or flex box centres its text: room on one side only would push the letters the other way, so give both sides the same
      if (/grid|flex/.test(c.display)) f[2] = f[3] = Math.max(f[2], f[3]);
      // a box placed at a fixed spot with a set size (e.g. the initials in a frame): make the box itself taller,
      // its top moving up by the same amount, so the text stays where it was
      if (c.position === "absolute" || c.position === "fixed") {
        var top = px(c.top), h = px(c.height);
        el.style.setProperty("top", top - f[2] + "px", "important");
        el.style.setProperty("height", h + f[2] + f[3] + "px", "important");
        if (done.indexOf(el) < 0) done.push(el); return;
      }
      if (f[2]) {
        el.style.setProperty("padding-top", px(c.paddingTop) + f[2] + "px", "important");
        if (!inline) el.style.setProperty("margin-top", px(c.marginTop) - f[2] + "px", "important");
      }
      if (f[3]) {
        el.style.setProperty("padding-bottom", px(c.paddingBottom) + f[3] + "px", "important");
        if (!inline) el.style.setProperty("margin-bottom", px(c.marginBottom) - f[3] + "px", "important");
      }
      if (done.indexOf(el) < 0) done.push(el);
  }

  var t = 0;
  function later(ms) { clearTimeout(t); t = setTimeout(function () { try { fit(); } catch (e) {} }, ms || 0); }
  function start() {
    later(0);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { later(50); });
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { later(100); });
    setTimeout(function () { later(0); }, 1500);   // after the cover opens and late fonts arrive
    setTimeout(function () { later(0); }, 4000);
    addEventListener("resize", function () { later(200); });
    // a tap can open the cover or show hidden parts: measure again once they are on screen
    document.addEventListener("click", function () { setTimeout(function () { later(0); }, 500); setTimeout(function () { later(0); }, 1800); }, true);
    window.inkFit = function () { later(0); }; window.inkFit.now = fit;      // the editor preview can call it after a change
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
