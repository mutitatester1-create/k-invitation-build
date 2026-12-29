// The first page's parts (title, photo or initials, names, date, guest box) in the owner's order, and in the owner's preview the small bar
// on each of them: up, down, edit, (add a photo,) hide. window.HOME_PARTS = { sel, order, edit? } from views/invite/page.ejs; src/homeparts.js.
(function () {
  "use strict";
  var H = window.HOME_PARTS, home = document.getElementById("s-home"); if (!H || !home) return;
  function find() {
    var out = []; Object.keys(H.sel).forEach(function (k) {
      var l = [].slice.call(home.querySelectorAll(H.sel[k])).filter(function (e) { return !(k === "names" && e.tagName === "H1" && e.closest(".gd-names")) && !(k !== "photo" && e.closest(".photo-wrap")); }); if (l[0]) out.push({ k: k, el: l[0] });
    });
    return out.sort(function (a, b) { return a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1; });
  }
  // a line that belongs to the title goes with it
  function tail(el) { var r = [el], n = el.nextElementSibling; while (n && n.matches(".script-sub")) { r.push(n); n = n.nextElementSibling; } return r; }
  function arrange(order) {
    var P = find(), seen = []; P.forEach(function (p) {
      var par = p.el.parentElement; if (seen.indexOf(par) >= 0) return; seen.push(par); var g = P.filter(function (x) { return x.el.parentElement === par; }); if (g.length < 2) return;
      var want = g.slice().sort(function (a, b) { var i = order.indexOf(a.k), j = order.indexOf(b.k); return i < 0 || j < 0 ? 0 : i - j; }); if (want.every(function (x, i) { return x === g[i]; })) return;
      var marks = g.map(function (x) { var m = document.createComment(""); par.insertBefore(m, x.el); return m; }), sets = want.map(function (x) { return tail(x.el); });
      marks.forEach(function (m, i) { sets[i].forEach(function (n) { par.insertBefore(n, m); }); m.remove(); });
    });
  }
  if (H.order && H.order.length) arrange(H.order);
  var E = H.edit; if (!E) return;
  document.addEventListener("DOMContentLoaded", function () {
    var layer = document.createElement("div"), bars = {}, hid = (H.hide || []).slice(), P = find(); layer.className = "hp-layer"; document.body.appendChild(layer);
    // the cover: a pencil beside the title and the names (kept off the words themselves: many covers bend or gild them)
    var cov = document.getElementById("cover"), pens = []; if (cov) [["title", ".c-headline,.cl-title,.bp-h,.tb-head,.mg-type"], ["names", ".c-names,.cs-names"], ["guest", ""]].forEach(function (a) {
      // the guest line stands in a differently named box in every design: it is found by its words
      var el = a[1] ? [].slice.call(cov.querySelectorAll(a[1])).filter(function (x) { return x.getClientRects().length; })[0] : E.guest && [].slice.call(cov.querySelectorAll("strong,b,span,p,div")).filter(function (x) { return x.getClientRects().length && x.textContent.trim() === E.guest; }).pop(); if (!el) return; var b = document.createElement("button"); b.type = "button"; b.className = "hp-cpen"; b.title = E.t[a[0]]; b.setAttribute("aria-label", b.title); b.innerHTML = E.ic.pen; b._edit = function () { window.PE_EDIT[a[0]](el); }; cov.appendChild(b); pens.push([b, el]);
    });
    function coverPens() { pens.forEach(function (p) {
      var r = p[1].getBoundingClientRect(), C = cov.getBoundingClientRect(), g = document.createRange(), q, k = C.width / (cov.offsetWidth || 1) || 1, o = +getComputedStyle(p[1]).opacity; g.selectNodeContents(p[1]); q = g.getBoundingClientRect(); if (q.width && q.width < r.width) r = { right: q.right, top: r.top, height: r.height, width: q.width };
      p[0].hidden = !r.width || o < .05; var x = Math.min(C.width / k - 34, (r.right - C.left) / k + 2), y = (r.top - C.top + r.height / 2) / k - 15; if (y < 74 && x > C.width / k - 74) y = 74; /* not under the music button */ p[0].style.left = x + "px"; p[0].style.top = y + cov.scrollTop + "px"; }); }
    // a cover with a photo window and no photo yet: a button in the window adds one
    if (cov && E.noPhoto) { var win = cov.querySelector(".cv-frame"); if (win) { var ab = document.createElement("button"); ab.type = "button"; ab.className = "hp-cpen hp-cadd"; ab.innerHTML = E.ic.camera + "<span>" + E.t.add + "</span>"; ab._edit = function () { window.PE_EDIT.hero(null); }; win.appendChild(ab); } }
    if (!P.length) return; document.documentElement.classList.add("hp-on");
    var post = function (b) { return fetch(E.url, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(function (r) { if (!r.ok) throw 0; }).catch(function () { appAlert(E.t.err); }); };
    // two parts can change places when they stand in the same column
    var flows = function (e) { var c = getComputedStyle(e); return c.position !== "absolute" && c.position !== "fixed" && c.order === "0"; };
    var mate = function (p, by) { var g = find().filter(function (x) { return x.el.parentElement === p.el.parentElement && flows(x.el) && x.el.getClientRects().length; }), i = g.map(function (x) { return x.k; }).indexOf(p.k); return i < 0 ? null : g[i + by]; };
    P.forEach(function (p) {
      var b = document.createElement("div"), add = function (cls, name, svg, fn) { var x = document.createElement("button"); x.type = "button"; x.className = cls; x.title = name; x.setAttribute("aria-label", name); x.innerHTML = svg; x.onclick = function (e) { e.preventDefault(); e.stopPropagation(); fn(x); }; b.appendChild(x); return x; };
      b.className = "hp-bar"; b.dataset.k = p.k; b.addEventListener("click", function (e) { if (!b.classList.contains("mini")) return; e.preventDefault(); e.stopPropagation(); Object.keys(bars).forEach(function (k) { bars[k].classList.remove("open"); }); b.classList.add("open"); place(); }, true); bars[p.k] = b;
      var go = function (by) { var o = mate(p, by); if (!o) return; var y = b.getBoundingClientRect().top, l = find().map(function (x) { return x.k; }), i = l.indexOf(p.k), j = l.indexOf(o.k); l[i] = o.k; l[j] = p.k; arrange(l); place(); window.scrollBy({ top: b.getBoundingClientRect().top - y, behavior: "instant" }); post({ order: l }); };
      add("hp-up", E.t.up, '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>', function () { go(-1); });
      add("hp-down", E.t.down, '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>', function () { go(1); });
      var photo = p.k === "photo" && !p.el.querySelector(".hero-photo,video"), mono = p.k === "photo" && (p.el.matches(".pe-mono") ? p.el : p.el.querySelector(".pe-mono"));
      if (p.k !== "guest" || E.guest) add("hp-edit", E.t.edit, E.ic.pen, function () { if (p.k === "guest") window.PE_EDIT.guest(p.el); else if (p.k === "title") window.PE_EDIT.title(p.el); else if (p.k === "names") window.PE_EDIT.names(p.el.querySelector(".pe-names") || p.el); else if (p.k === "date") top.location.href = E.dateUrl; else if (photo && mono) window.PE_EDIT.mono(mono); else window.PE_EDIT.hero(photo ? null : p.el); });
      if (photo && mono && !p.el.matches(".nk-crest,.nk-rect")) add("hp-add", E.t.add, E.ic.camera + "<span>" + E.t.add + "</span>", function () { window.PE_EDIT.hero(null); });
      if (E.noPhoto && p.k === "names" && !P.some(function (x) { return x.k === "photo"; }) && !document.querySelector(".pe-hero-add")) add("hp-add", E.t.add, E.ic.camera + "<span>" + E.t.add + "</span>", function () { window.PE_EDIT.hero(null); });
      if (p.k !== "names") { var hb = add("hp-hide", "", "", function () { var off = hid.indexOf(p.k) < 0; if (off) hid.push(p.k); else hid.splice(hid.indexOf(p.k), 1); draw(); post({ hide: p.k, off: off }); });
        var draw = function () { var off = hid.indexOf(p.k) >= 0; hb.innerHTML = off ? E.ic.eye : E.ic.eyeOff; hb.title = off ? E.t.show : E.t.hide; hb.setAttribute("aria-label", hb.title); hb.setAttribute("aria-pressed", String(off)); p.el.classList.toggle("hp-off", off); p.el.classList.toggle("hp-shown", !off); }; draw(); }
      layer.appendChild(b);
    });
    // each bar stands in the free space above its part; a part with no space above gets some (margins fold into each other: asked again until it is enough)
    for (var turn = 0; turn < 3; turn++) P.forEach(function (p) { if (!flows(p.el)) return; var pr = p.el.previousElementSibling; while (pr && (!pr.offsetHeight || !flows(pr))) pr = pr.previousElementSibling; var t = p.el.offsetTop, up = pr && pr.offsetParent === p.el.offsetParent ? pr.offsetTop + pr.offsetHeight : t - 40; if (t - up < 40 && !home.querySelector(".rf-words,.cf-words,.gl-words,.cn-words,.sb-head,.cl-scroll")) p.el.style.setProperty("margin-top", parseFloat(getComputedStyle(p.el).marginTop) + 40 - Math.max(0, t - up) + "px", "important"); });
    function place() {
      var cov = document.getElementById("cover"), up = cov && !document.body.classList.contains("opened") && getComputedStyle(cov).display !== "none"; layer.hidden = !!up; if (up) return coverPens(); var last = -99, under = -99, miniY = -99;
      find().forEach(function (p) {
        var b = bars[p.k]; if (!b) return; var r = p.el.getBoundingClientRect(), seen = r.width > 0 && r.height > 0 && +getComputedStyle(p.el).opacity > .05; b.hidden = !seen; if (!seen) return;
        // no free space above (texts laid close together on a picture): only a small pencil at the side, a tap on it opens the bar
        var mini = r.top + scrollY - 33 < Math.max(under - 6, last + 31, 4), open = b.classList.contains("open"); b.classList.toggle("mini", mini && !open); under = r.top + scrollY + (p.k === "photo" ? 0 : r.height);
        var half = b.offsetWidth / 2, y = mini && !open ? Math.max(6, r.top + scrollY + r.height / 2 - 15) : Math.max(r.top + scrollY - 33, 6), x = mini && !open ? (y < 74 ? half + 8 : innerWidth - half - 8) : r.left + r.width / 2; if (!mini) last = y; else if (!open && y < miniY + 34) y = miniY + 34; if (mini) miniY = y;
        b.style.left = Math.max(half + 6, Math.min(innerWidth - half - 6, x)) + "px"; b.style.top = y + "px";
        b.querySelector(".hp-up").disabled = !mate(p, -1); b.querySelector(".hp-down").disabled = !mate(p, 1);
      });
    }
    window.homePartsPlace = place; place(); addEventListener("resize", place); addEventListener("load", place); document.addEventListener("click", function () { setTimeout(place, 900); setTimeout(place, 2600); }, true);
    var n = 0; (function tick() { place(); if (n++ < 40) setTimeout(tick, n < 15 ? 400 : 1500); })(); if (window.ResizeObserver) new ResizeObserver(place).observe(home);
  });
})();
