// Letters inside a frame picture that has a drawn mask (Admin > Frame masks, src/framelib.js): the page lists those
// frames' openings in window.FRAME_BOX ({ "<picture path without ?v>": {l,t,w,h} in % of the picture }). For each such
// frame on the page, the initials are moved to the middle of the opening and shrunk if they would spill out of it,
// whatever the template's own layout does. Runs after fonts load, on resize, and when the page asks (pe editors).
(function () {
  if (!window.FRAME_BOX) return;
  var keyOf = function (src) { try { return new URL(src, location.href).pathname.replace(/^.*?\/img\//, ''); } catch (e) { return ''; } };
  // where an <img> with object-fit: contain really draws its picture
  function drawn(img) {
    var r = img.getBoundingClientRect(), nw = img.naturalWidth, nh = img.naturalHeight;
    if (!nw || !nh || !r.width || !r.height) return null;
    var fit = getComputedStyle(img).objectFit, k = fit === 'contain' || fit === 'scale-down' ? Math.min(r.width / nw, r.height / nh) : 0;
    if (!k) return { x: r.left, y: r.top, w: r.width, h: r.height };
    var w = nw * k, h = nh * k; return { x: r.left + (r.width - w) / 2, y: r.top + (r.height - h) / 2, w: w, h: h };
  }
  // the letters that belong to a frame picture: in the same box (cover crest, c-mono) or the monogram beside it
  function lettersFor(img) {
    var p = img.parentElement; if (!p) return null;
    if (p.matches('.cv-frame')) return p.querySelector('.cv-ini');
    if (p.matches('.nk-crest')) { var nb = p.querySelector('.nk-ini b'); return nb && nb.textContent.trim() ? nb : null; }
    var host = p.querySelector('.monogram') || (p.matches('.c-mono, .lt-mono, .hg-mono') ? p : p.querySelector('.c-mono, .lt-mono, .hg-mono'));
    if (!host) return null;
    var s = host.querySelector(':scope > span'); if (!s || s.querySelector('img') || !s.textContent.trim()) return null;
    return s;
  }
  // Where the letters' ink really is on the screen. A line of Khmer has much more room above and below than the letters fill, and each
  // font sits differently in it, so centring the line leaves the letters too high or to one side (owner 2026-12-29).
  var cx = document.createElement('canvas').getContext('2d');
  function ink(s) {
    var w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT), n, g = document.createRange(), o = null; if (!cx) return null;
    while ((n = w.nextNode())) {
      var t = n.nodeValue, a = t.length - t.trimStart().length; t = t.trim(); if (!t || (n.parentElement.closest('.pe-mono-pen'))) continue;
      g.setStart(n, a); g.setEnd(n, a + t.length); var r = g.getBoundingClientRect(), c = getComputedStyle(n.parentElement); if (!r.width || !r.height) continue;
      cx.font = c.fontStyle + ' ' + c.fontWeight + ' ' + c.fontSize + ' ' + c.fontFamily; var m = cx.measureText(t), H = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent; if (!H || !m.width) return null;
      var k = r.height / H, kx = r.width / m.width, b = r.top + m.fontBoundingBoxAscent * k, q = { l: r.left - m.actualBoundingBoxLeft * kx, r: r.left + m.actualBoundingBoxRight * kx, t: b - m.actualBoundingBoxAscent * k, b: b + m.actualBoundingBoxDescent * k };
      o = o ? { l: Math.min(o.l, q.l), r: Math.max(o.r, q.r), t: Math.min(o.t, q.t), b: Math.max(o.b, q.b) } : q;
    }
    return o && o.r > o.l && o.b > o.t ? { left: o.l, top: o.t, width: o.r - o.l, height: o.b - o.t } : null;
  }
  // the owner's picture in a frame with a drawn mask: cut to the frame's own opening and laid under the frame
  // (covers such as the gate crest show the picture in a plain circle otherwise); moved, zoomed and turned as
  // the owner placed it in the initials editor (pt = [x %, y %, zoom, degrees])
  function maskPic(img, b) {
    var p = img.parentElement; if (!p || !b.mask || p.querySelector(':scope > .mono-mf')) return;
    var pic = p.querySelector('img.mono-pic'); if (!pic) return;
    var cs = getComputedStyle(img), ov = document.createElement('div'), t = b.pt;
    if (getComputedStyle(p).position === 'static') p.style.position = 'relative';
    if (cs.position === 'static') img.style.position = 'relative';
    ov.className = 'mono-mf'; ov.setAttribute('aria-hidden', 'true');
    ov.style.cssText = 'position:absolute;pointer-events:none;overflow:hidden;z-index:' + (cs.zIndex === 'auto' ? 'auto' : cs.zIndex) +
      ';-webkit-mask:url("' + b.mask + '") 0 0/100% 100% no-repeat;mask:url("' + b.mask + '") 0 0/100% 100% no-repeat';
    var q = document.createElement('img'); q.src = pic.currentSrc || pic.src; q.alt = '';
    q.style.cssText = 'width:100%;height:100%;object-fit:cover;max-width:none;' + (t ? 'transform:translate(' + t[0] + '%,' + t[1] + '%) scale(' + t[2] + ') rotate(' + t[3] + 'deg)' : 'object-position:50% 30%');
    ov.appendChild(q); p.insertBefore(ov, img);
    // the frame picture's drawn area (object-fit: contain) in the parent's own pixels
    var place = function () { var w = img.offsetWidth, h = img.offsetHeight, R = b.ratio || (img.naturalWidth / img.naturalHeight) || 1,
        cw = w / h > R ? h * R : w, ch = w / h > R ? h : w / R;
      if (getComputedStyle(img).objectFit !== 'contain') { cw = w; ch = h; }
      ov.style.left = img.offsetLeft + (w - cw) / 2 + 'px'; ov.style.top = img.offsetTop + (h - ch) / 2 + 'px'; ov.style.width = cw + 'px'; ov.style.height = ch + 'px'; };
    place(); ov._place = place;
    var host = pic.closest('.c-mono, .monogram, .lt-mono, .hg-mono') || pic; host.style.opacity = '0';
  }
  function fit() {
    var BOX = window.FRAME_BOX || {}; if (!Object.keys(BOX).length) return;
    document.querySelectorAll('img').forEach(function (img) {
      var b = BOX[keyOf(img.currentSrc || img.src)]; if (!b) return;
      maskPic(img, b); var ov = img.parentElement && img.parentElement.querySelector(':scope > .mono-mf'); if (ov && ov._place) ov._place();
      var s = lettersFor(img); if (!s) return;
      s.style.transform = ''; s.style.transformOrigin = '';
      var d = drawn(img); if (!d) return;
      var o = { x: d.x + d.w * b.l / 100, y: d.y + d.h * b.t / 100, w: d.w * b.w / 100, h: d.h * b.h / 100 };
      var W = s.getBoundingClientRect(), r = ink(s) || W; if (!W.width || !r.width || !r.height) return;
      var k = Math.min(1, o.w * 0.84 / r.width, o.h * 0.8 / r.height);
      // translate is in the span's own (zoomed) pixels
      var z = W.width / (s.offsetWidth || W.width) || 1; // how much the page (and any scaling around) enlarges the letters
      var dx = (o.x + o.w / 2 - (r.left + r.width / 2)) / z, dy = (o.y + o.h / 2 - (r.top + r.height / 2)) / z;
      s.style.transformOrigin = ((r.left + r.width / 2 - W.left) / W.width * 100).toFixed(1) + '% ' + ((r.top + r.height / 2 - W.top) / W.height * 100).toFixed(1) + '%'; s.style.animation = 'none';
      s.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + k.toFixed(3) + ')';
      s.dataset.frameFit = '1';
    });
  }
  var t; function later() { clearTimeout(t); t = setTimeout(fit, 120); }
  window.frameFit = fit;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  window.addEventListener('load', later); window.addEventListener('resize', later);
  document.addEventListener('DOMContentLoaded', later);
  // the cover opens / sections reveal with animations: fit again once they settle
  document.addEventListener('click', function () { setTimeout(fit, 700); setTimeout(fit, 2600); }, true);
})();
