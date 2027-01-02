// "Arrange cover" (owner 2026-12-22: move the cover's text freely, resize it, change its style, hide or show each item; redesigned
// 2026-12-24: tapping an item opens a small box next to it with a line for each thing it can do, and Default, Save and Close).
// In the owner's preview it saves the invitation's own cover (POST <event>/cover-els, src/coverels.js); in Admin > Templates > edit
// it saves the template's default (POST /admin/templates/<id>/cover-els). The full preview's top bar (views/invite/topbar.ejs) and
// the template editor have their own Arrange button; opened on its own, the button sits at the cover's top.
// window.CA = { url, items: [{ k, sel, km, en, keep, style }], els: { k: { x, y, s, c, f, off } }, base: the template's default, colors, fonts, ic, t }
(function () {
  "use strict";
  var C = window.CA; if (!C) return;
  var cover = document.getElementById("cover"); if (!cover) return;
  var copy = function (o) { return JSON.parse(JSON.stringify(o || {})); }, base = copy(C.base);
  var barAt = null, guides = null, tick = 0, gkey = null, els = copy(C.els), saved = JSON.stringify(els), on = false, found = [], layer, bar, btn, drag = null, cur = null, box = null;
  var KM = (document.documentElement.lang || "km").indexOf("en") !== 0, T = function (it) { return KM ? it.km : it.en; };
  var inBar = false; try { inBar = window.parent !== window && !!window.parent.PVBAR; } catch (e) {}
  var live = document.createElement("style"); live.id = "caLive"; document.head.appendChild(live);
  function unit() { cover.style.setProperty("--cvw", cover.clientWidth / 100 + "px"); cover.style.setProperty("--cvh", cover.clientHeight / 100 + "px"); }
  function sel(it) { return it.sel.map(function (s) { return "#cover " + s; }).join(","); }
  // the same rules as src/coverels.js css(), for what is on screen while arranging
  function draw() {
    var r = [];
    C.items.forEach(function (it) {
      var v = els[it.k], S = ":is(" + sel(it) + ")";
      if (on) r.push(S + "{transition:none!important}"); // follows the finger at once
      if (!v) return;
      r.push(S + "{translate:calc(var(--ca-tx,0px) + " + (v.x || 0) + " * var(--cvw,1vw)) calc(" + (v.y || 0) + " * var(--cvh,1svh))!important;scale:" + (v.s || 1) + "!important;opacity:" + (v.off ? ".3" : it.k === "by" ? ".75" : "1") + "!important;visibility:visible!important}");
      if (v.c && C.colors[v.c]) r.push(S + "," + S + " *{color:" + C.colors[v.c] + "!important;-webkit-text-fill-color:" + C.colors[v.c] + "!important;background:none!important}");
      if (v.f) r.push(S + "," + S + " *{font-family:\"" + v.f + "\",var(--fb),serif!important}");
    });
    live.textContent = r.join("");
    var g = C.items.filter(function (it) { var v = els[it.k]; return v && v.g && !v.off; }).map(sel), key = JSON.stringify(g.concat(C.items.map(function (it) { return (els[it.k] || {}).c || ""; })));
    if (window.COVER_GRAD) { if (key !== gkey) { gkey = key; window.CG = g; window.COVER_GRAD(); } else window.COVER_GRAD.put(); }
  }
  function find() {
    found = [];
    C.items.forEach(function (it) {
      for (var i = 0; i < it.sel.length; i++) {
        var el = null; try { el = cover.querySelector(it.sel[i]); } catch (e) {}
        if (!el || !(el.offsetParent || el.getClientRects().length) || el.getBoundingClientRect().height < 8) continue; // (some covers open with a tap on the card: no button to see)
        // a line inside another item (the "invited" line in the guest's box) moves with it
        if (found.some(function (f) { return f.el.contains(el); })) return;
        if (it.k === "photo" && found.some(function (f) { return el.contains(f.el); })) return; // words inside the frame are moved on their own
        found = found.filter(function (f) { return !el.contains(f.el); });
        found.push({ it: it, el: el }); return;
      }
    });
  }
  function V(f) { return els[f.it.k] = els[f.it.k] || { x: 0, y: 0 }; }
  function place() { // the frames and the box follow their items
    var r0 = cover.getBoundingClientRect();
    found.forEach(function (f) {
      var r = f.el.getBoundingClientRect(), b = f.box, v = els[f.it.k] || {};
      b.style.cssText = "left:" + (r.left - r0.left - 4) + "px;top:" + (r.top - r0.top - 4) + "px;width:" + (r.width + 8) + "px;height:" + (r.height + 8) + "px";
      b.classList.toggle("off", !!v.off); b.classList.toggle("cur", f === cur);
    });
    if (box && !box.at) { // under the item, else over it, else at the end of the cover with more room; never under a finger
      var r = cur.el.getBoundingClientRect(), t = r.top - r0.top, b = r.bottom - r0.top, h = box.offsetHeight, w = box.offsetWidth, H = Math.min(r0.height, innerHeight - r0.top);
      var y = b + 18 + h < H ? b + 18 : t - 12 - h > 4 ? t - 12 - h : t > H - b ? 6 : H - h - 6;
      box.style.top = y + "px"; box.style.left = Math.max(6, Math.min(r0.width - w - 6, r.left - r0.left + r.width / 2 - w / 2)) + "px";
    }
  }
  function pick(f) { if (f !== cur) closeBox(); cur = f; if (f && !box) openBox(f); if (bar) bar.hidden = !!f; place(); }
  // a tap beside the open box closes it: nothing is chosen, the changes stay on the cover, the small panel is back in its usual place (owner 2027-01-02)
  function away() { pick(null); barAt = null; if (bar) bar.style.left = bar.style.top = ""; }
  function button(cls, label, html) { var b = document.createElement("button"); b.type = "button"; b.className = cls; if (html) { b.innerHTML = html; b.setAttribute("aria-label", label); b.title = label; } else b.textContent = label; return b; }
  function on1(b, fn) { b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); fn(); }); return b; }
  function movable(el, grip, done) { // a panel moves where it is dragged by its top strip
    grip.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button")) return;
      e.preventDefault(); e.stopPropagation();
      var r0 = cover.getBoundingClientRect(), rb = el.getBoundingClientRect(), ox = e.clientX - rb.left, oy = e.clientY - rb.top;
      try { grip.setPointerCapture(e.pointerId); } catch (er) {}
      var mv = function (ev) {
        ev.preventDefault();
        var x = Math.max(4, Math.min(r0.width - rb.width - 4, ev.clientX - r0.left - ox)), y = Math.max(4, Math.min(r0.height - rb.height - 4, ev.clientY - r0.top - oy));
        el.style.left = x + "px"; el.style.top = y + "px"; done(x, y);
      };
      var up = function () { grip.removeEventListener("pointermove", mv); grip.removeEventListener("pointerup", up); grip.removeEventListener("pointercancel", up); };
      grip.addEventListener("pointermove", mv); grip.addEventListener("pointerup", up); grip.addEventListener("pointercancel", up);
    });
  }
  // the box of the tapped item: a line for each thing it can do, then Default / Save; the cross closes it
  function openBox(f) {
    var k = f.it.k, min = k === "open" ? 0.85 : 0.4;
    box = document.createElement("div"); box.className = "ca-help"; box.dataset.k = k;
    var top = document.createElement("div"); top.className = "ca-top"; var nm = document.createElement("b"); nm.textContent = T(f.it);
    top.append(nm, on1(button("ca-x", C.t.close, C.ic.x), function () { pick(null); })); box.appendChild(top);
    var line = function (ic, txt) { var l = document.createElement("div"); l.className = "ca-line"; l.innerHTML = '<i>' + ic + "</i><span></span>"; l.children[1].textContent = txt; for (var n = 2; n < arguments.length; n++) l.appendChild(arguments[n]); box.appendChild(l); return l; };
    line(C.ic.move, C.t.tips[1]);
    var out = document.createElement("output"), step = function (d) { var v = V(f); v.s = Math.max(min, Math.min(3, Math.round(((v.s || 1) + d) * 100) / 100)); refresh(); };
    line('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4 4 20M10 20H4v-6"/></svg>', C.t.size, on1(button("ca-sq ca-minus", C.t.smaller, "−"), function () { step(-0.1); }), out, on1(button("ca-sq ca-plus", C.t.bigger, "+"), function () { step(0.1); }));
    if (f.it.style) line(C.ic.palette, C.t.style, on1(button("ca-sq ca-sty", C.t.style, "Aa"), function () { box.classList.toggle("sty"); place(); }));
    var gr = f.it.style && f.it.k !== "by" && window.COVER_GRAD ? on1(button("ca-sq ca-grd", C.t.grad, C.ic.check), function () { var v = V(f); if (v.g) delete v.g; else v.g = true; refresh(); }) : null; if (gr) line(C.ic.grad, C.t.grad, gr);
    var hd = f.it.keep ? null : on1(button("ca-sq ca-eye", C.t.hide, C.ic.eye), function () { var v = V(f); v.off = !v.off; refresh(); }), hl = hd && line(C.ic["eye-off"], C.t.hide, hd);
    if (f.it.style) stylePanel(f);
    var foot = document.createElement("div"); foot.className = "ca-foot";
    foot.append(on1(button("ca-def", C.t.auto), function () { if (base[k]) els[k] = copy(base[k]); else delete els[k]; refresh(); }), on1(button("ca-hs", C.t.save), function () { save(foot.lastChild, function () { pick(null); }); })); box.appendChild(foot);
    box.refresh = refresh; layer.appendChild(box); movable(box, top, function (x, y) { box.at = [x, y]; });
    function refresh() {
      var v = els[k] || {}; out.textContent = Math.round((v.s || 1) * 100) + "%";
      if (hd) { hd.innerHTML = v.off ? C.ic["eye-off"] : C.ic.eye; hd.classList.toggle("on", !!v.off); hl.children[1].textContent = v.off ? C.t.show : C.t.hide; }
      box.querySelectorAll(".ca-c").forEach(function (b) { b.classList.toggle("on", (v.c || "") === b.dataset.c); });
      box.querySelectorAll(".ca-f").forEach(function (b) { b.classList.toggle("on", (v.f || "") === b.dataset.f); });
      if (gr) { gr.classList.toggle("on", !!v.g); gr.setAttribute("aria-pressed", !!v.g); }
      draw(); place(); requestAnimationFrame(place);
    }
    refresh();
  }
  function stylePanel(f) {
    var pan = document.createElement("div"); pan.className = "ca-pan";
    var h = '<div class="ca-row"><button type="button" class="ca-c ca-c0" data-c="" aria-label="' + C.t.auto + '"></button>';
    Object.keys(C.colors).forEach(function (k) { h += '<button type="button" class="ca-c" data-c="' + k + '" style="background:' + C.colors[k] + '" aria-label="' + k + '"></button>'; });
    h += '</div><div class="ca-row ca-fonts"><button type="button" class="ca-f" data-f="">' + C.t.auto + "</button>";
    C.fonts.forEach(function (n) { h += '<button type="button" class="ca-f" data-f="' + n + '" style="font-family:\'' + n + '\'">' + (KM ? "កខគ" : "Abc") + "<small>" + n + "</small></button>"; });
    pan.innerHTML = h + "</div>";
    pan.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      var v = V(f), c = e.target.closest(".ca-c"), fo = e.target.closest(".ca-f");
      if (c) { if (c.dataset.c) v.c = c.dataset.c; else delete v.c; } else if (fo) { if (fo.dataset.f) v.f = fo.dataset.f; else delete v.f; } else return;
      box.refresh();
    });
    box.appendChild(pan);
  }
  function closeBox() { if (box) { box.remove(); box = null; } }
  // frames for the items that are there now; again a little later, when an opening has finished bringing its words in
  function frames() {
    var had = found; find();
    if (had.length === found.length && had.every(function (f, i) { return f.el === found[i].el; })) { found = had; return; }
    had.forEach(function (f) { f.box.remove(); });
    found.forEach(function (f) {
      f.box = document.createElement("i"); f.box.className = "ca-box"; f.box.dataset.k = f.it.k;
      var rs = document.createElement("b"); rs.className = "ca-rs"; rs.setAttribute("aria-label", C.t.size); f.box.appendChild(rs);
      layer.insertBefore(f.box, layer.firstChild);
    });
    if (cur) { var same = found.filter(function (f) { return f.it.k === cur.it.k; })[0]; if (same) cur = same; else pick(null); }
  }
  function start() {
    if (on) return;
    // an opening that plays before the cover is ended first
    var sk = cover.classList.contains("intro") && !cover.classList.contains("hold") && cover.querySelector(".bp-intro .gd-skip"); if (sk) sk.click();
    on = true; found = []; unit(); cover.classList.add("ca-on"); if (btn) btn.hidden = true; say(false);
    ["coverEls", "kByEls"].forEach(function (id) { var own = document.getElementById(id); if (own) own.media = "not all"; }); // from here on draw() shows the arrangement
    layer = document.createElement("div"); layer.className = "ca-layer"; cover.appendChild(layer);
    guides = [document.createElement("i"), document.createElement("i")]; guides[0].className = "ca-gv"; guides[1].className = "ca-gh"; layer.append(guides[0], guides[1]);
    bar = document.createElement("div"); bar.className = "ca-bar";
    bar.innerHTML = '<span class="ca-grip"><i></i><b></b></span><ul class="ca-tip"></ul>';
    bar.querySelector(".ca-grip b").textContent = C.t.arrange;
    C.t.tips.forEach(function (x) { var li = document.createElement("li"); li.textContent = x; bar.querySelector(".ca-tip").appendChild(li); });
    bar.append(on1(button("ca-save", C.t.save), function () { save(bar.querySelector(".ca-save"), stop); }), on1(button("ca-reset", C.t.reset), function () { els = copy(base); draw(); place(); }), on1(button("ca-cancel", C.t.cancel), function () { els = JSON.parse(saved); draw(); stop(); }));
    if (barAt) { bar.style.left = barAt[0] + "px"; bar.style.top = barAt[1] + "px"; }
    movable(bar, bar.querySelector(".ca-grip"), function (x, y) { barAt = [x, y]; });
    cover.appendChild(bar); draw(); frames(); place();
    var n = 0; tick = setInterval(function () { if (!drag) { if (n++ < 12) frames(); place(); } if (n === 6 && !found.some(function (f) { return f.it.style; })) { bar.querySelector(".ca-tip").innerHTML = "<li></li>"; bar.querySelector("li").textContent = C.t.none; } }, 300);
  }
  function stop() { on = false; clearInterval(tick); closeBox(); cur = null; cover.classList.remove("ca-on"); if (layer) layer.remove(); if (bar) bar.remove(); bar = null; if (btn) btn.hidden = false; say(true); }
  function save(b, then) {
    b.disabled = true; b.textContent = C.t.saving;
    fetch(C.url, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ els: els }) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { els = j.els || {}; saved = JSON.stringify(els); b.disabled = false; b.textContent = C.t.save; draw(); then(); toast(C.t.saved); })
      .catch(function () { b.disabled = false; b.textContent = C.t.save; if (window.appAlert) window.appAlert(C.t.err); else toast(C.t.err); });
  }
  function toast(msg) { var t = document.getElementById("toast"); if (!t) return; t.textContent = msg; t.hidden = false; setTimeout(function () { t.hidden = true; }, 2500); }
  // the top bar's Arrange button shows while the cover is up and not being arranged
  // the cover is on its way out or gone: body.opened on most layouts, #cover.opening on some (Romdoul Journal)
  function gone() { return document.body.classList.contains("opened") || cover.classList.contains("opening") || cover.classList.contains("gone") || cover.offsetParent === null && getComputedStyle(cover).position !== "fixed"; }
  window.CA_ask = function () { say(!on); }; // the top bar asks again once the frame has loaded
  function say(avail) { if (!inBar) return; try { window.parent.postMessage({ ca: !!avail && !gone() }, location.origin); } catch (e) {} }
  window.CA_start = start;
  // while arranging, a tap never opens the invitation; a drag moves the item under the finger, the corner handle resizes it
  ["click", "touchend"].forEach(function (ev) { cover.addEventListener(ev, function (e) { if (on && !e.target.closest(".ca-bar,.ca-help")) { e.preventDefault(); e.stopPropagation(); } }, true); });
  cover.addEventListener("pointerdown", function (e) {
    if (!on || e.target.closest(".ca-bar,.ca-help")) return;
    var f = null, rs = e.target.closest(".ca-rs");
    if (rs) f = found.filter(function (x) { return x.box === rs.parentNode; })[0];
    else { // the smallest one under the finger; the chosen one first
      var best = 1e9; found.forEach(function (x) { var r = x.el.getBoundingClientRect(), a = x === cur ? 0 : r.width * r.height; if (a < best && e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6) { best = a; f = x; } });
    }
    if (!f) { if (cur) away(); return; }
    e.preventDefault(); e.stopPropagation();
    var v = V(f), rr = f.el.getBoundingClientRect(), cx = rr.left + rr.width / 2, cy = rr.top + rr.height / 2;
    var c0 = cover.getBoundingClientRect();
    drag = { mx: c0.left + c0.width / 2, my: c0.top + c0.height / 2, f: f, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: v.x || 0, y: v.y || 0, s: v.s || 1, cx: cx, cy: cy, d: Math.max(20, Math.hypot(e.clientX - cx, e.clientY - cy)), size: !!rs, kw: cover.clientWidth / 100, kh: cover.clientHeight / 100 };
    if (!rs) { // a card drawn bigger or smaller (zoom, scale): how far one step really moves the item
      v.x = drag.x + 10; v.y = drag.y + 10; draw(); var r2 = f.el.getBoundingClientRect(), gx = (r2.left - rr.left) / 10, gy = (r2.top - rr.top) / 10; v.x = drag.x; v.y = drag.y; draw();
      if (gx > drag.kw * .3 && gx < drag.kw * 3) drag.kw = gx; if (gy > drag.kh * .3 && gy < drag.kh * 3) drag.kh = gy;
    }
    drag.wait = !!cur && f !== cur; // another item while a box is open: a tap closes the box, a drag takes that item
    if (!drag.wait) { pick(f); f.box.classList.add("act"); }
    try { cover.setPointerCapture(e.pointerId); } catch (er) {}
  }, true);
  cover.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    e.preventDefault(); if (drag.wait) { if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) <= 6) return; drag.wait = false; pick(drag.f); drag.f.box.classList.add("act"); }
    if (box && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 3) { box.at = null; box.classList.add("away"); } // out of the way while dragging
    var v = els[drag.f.it.k], r = function (n) { return Math.max(-100, Math.min(100, Math.round(n * 10) / 10)); };
    if (drag.size) v.s = Math.max(drag.f.it.k === "open" ? 0.85 : 0.4, Math.min(3, Math.round(drag.s * Math.hypot(e.clientX - drag.cx, e.clientY - drag.cy) / drag.d * 100) / 100));
    else {
      // the item's middle snaps to the cover's middle (across and down), with a guide line (owner 2026-12-22)
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy, SN = 8, sx = Math.abs(drag.cx + dx - drag.mx) < SN, sy = Math.abs(drag.cy + dy - drag.my) < SN;
      if (sx) dx = drag.mx - drag.cx; if (sy) dy = drag.my - drag.cy;
      guides[0].classList.toggle("on", sx); guides[1].classList.toggle("on", sy);
      v.x = r(drag.x + dx / drag.kw); v.y = r(drag.y + dy / drag.kh);
    }
    draw(); place();
  }, true);
  var end = function (e) { if (drag && e.pointerId === drag.id) { if (drag.wait) { drag = null; return away(); } drag.f.box.classList.remove("act"); drag = null; if (box) { box.classList.remove("away"); box.refresh(); } if (guides) guides.forEach(function (g) { g.classList.remove("on"); }); } };
  cover.addEventListener("pointerup", end, true); cover.addEventListener("pointercancel", end, true);
  addEventListener("resize", function () { if (on) { unit(); place(); } });

  var css = document.createElement("style");
  css.textContent = ".ca-btn{position:absolute;left:12px;top:calc(12px + env(safe-area-inset-top));z-index:60;display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.6);background:rgba(20,14,8,.72);color:#fff;font:600 13px/1.2 var(--fb,sans-serif);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);cursor:pointer}.ca-btn svg{width:15px;height:15px}" +
    "body.opened .ca-btn,.ca-btn[hidden]{display:none}" +
    "#cover.ca-on{touch-action:none;user-select:none;-webkit-user-select:none}" +
    ".ca-layer{position:absolute;inset:0;z-index:58;pointer-events:none}" +
    ".ca-box{position:absolute;border:1.5px dashed rgba(255,214,120,.8);border-radius:8px;box-shadow:0 0 0 1px rgba(0,0,0,.25)}.ca-box.cur{border:2px solid #ffd678}.ca-box.act{background:rgba(255,214,120,.1)}.ca-box.off{border-color:rgba(230,90,90,.9)}" +
    ".ca-rs{display:none;position:absolute;right:-12px;bottom:-12px;width:24px;height:24px;border-radius:50%;background:#ffd678;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);pointer-events:auto;cursor:nwse-resize;touch-action:none}" +
    ".ca-rs::after{content:'';position:absolute;inset:6px;border-right:2px solid #5a3906;border-bottom:2px solid #5a3906}.ca-box.cur .ca-rs{display:block}" +
    ".ca-help,.ca-bar{position:absolute;box-sizing:border-box;border-radius:14px;background:rgba(24,17,10,.94);color:#fff;font:500 13px/1.4 var(--fb,sans-serif);text-align:left;box-shadow:0 8px 28px rgba(0,0,0,.4);pointer-events:auto}" +
    ".ca-help{z-index:62;width:252px;padding:0 10px 10px}.ca-help.away{opacity:0;pointer-events:none}.ca-help svg{width:17px;height:17px;display:block}.ca-help button,.ca-bar button{font-family:var(--fb,sans-serif);cursor:pointer;touch-action:manipulation}" +
    ".ca-top{display:flex;align-items:center;justify-content:space-between;padding:4px 0 2px 4px;cursor:grab;touch-action:none;border-bottom:1px solid rgba(255,255,255,.14)}.ca-top b{font-size:14px;color:#ffd678}" +
    ".ca-x{display:grid;place-items:center;width:38px;height:38px;margin-right:-6px;border:0;background:none;color:#fff;padding:0}" +
    ".ca-line{display:flex;align-items:center;gap:8px;min-height:40px;padding:0 0 0 4px}.ca-line+.ca-line{border-top:1px solid rgba(255,255,255,.08)}.ca-line>i{flex:none;opacity:.7}.ca-line>span{flex:1;min-width:0}.ca-line output{min-width:42px;text-align:center;font-variant-numeric:tabular-nums}" +
    ".ca-sq{flex:none;display:grid;place-items:center;min-width:38px;height:34px;border:1px solid rgba(255,255,255,.28);border-radius:9px;background:rgba(255,255,255,.08);color:#fff;padding:0;font-size:17px;line-height:1}.ca-sty{font-size:14px;font-weight:700}.ca-sq.on,.ca-help.sty .ca-sty{background:#ffd678;color:#2a1b05;border-color:#ffd678}" +
    ".ca-grd svg{opacity:.25}.ca-grd.on svg{opacity:1}" +
    ".ca-foot{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.ca-foot button,.ca-bar button{min-height:40px;border-radius:10px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;font-size:13.5px;font-weight:600;padding:4px 8px}.ca-foot .ca-hs,.ca-bar .ca-save{background:#ffd678;border-color:#ffd678;color:#2a1b05}" +
    ".ca-pan{display:none;padding:6px 0 0}.ca-help.sty .ca-pan{display:block}.ca-help.sty .ca-line:not(:has(.ca-sty)){display:none}" +
    ".ca-row{display:flex;gap:8px;overflow-x:auto;padding:3px 3px 6px;scrollbar-width:none}.ca-row+.ca-row{margin-top:4px}" +
    ".ca-c{flex:none;width:32px;height:32px;border-radius:50%;border:2px solid rgba(255,255,255,.35);padding:0}.ca-c.on{border-color:#24180c;box-shadow:0 0 0 2px #ffd678}" +
    ".ca-c0{background:linear-gradient(135deg,transparent 45%,#e55 46%,#e55 54%,transparent 55%),#fff}" +
    ".ca-help .ca-f{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:64px;height:52px;padding:4px 8px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;font-size:16px}" +
    ".ca-f small{font:500 10px/1 var(--fb,sans-serif);opacity:.75}.ca-help .ca-f.on{border-color:#ffd678;background:rgba(255,214,120,.18)}" +
    ".ca-bar{left:8px;top:22%;z-index:61;display:flex;flex-direction:column;gap:6px;width:176px;padding:0 9px 9px}.ca-bar[hidden]{display:none}" +
    ".ca-grip{display:flex;align-items:center;gap:7px;margin:0 -9px;padding:9px 11px 7px;cursor:grab;touch-action:none;border-bottom:1px solid rgba(255,255,255,.14);font-size:14px;color:#ffd678}" +
    ".ca-grip i{width:10px;height:14px;flex:none;background:radial-gradient(circle,#ffd678 1.3px,transparent 1.6px) 0 0/5px 5px}" +
    ".ca-tip{list-style:none;margin:0;padding:0;font-size:12.5px;line-height:1.5}.ca-tip li{position:relative;margin:0;padding:3px 0 3px 13px}.ca-tip li+li{border-top:1px solid rgba(255,255,255,.08)}.ca-tip li::before{content:'';position:absolute;left:2px;top:11px;width:5px;height:5px;border-radius:50%;background:#ffd678}" +
    ".ca-gv,.ca-gh{position:absolute;display:none;background:#ff5fa2;box-shadow:0 0 0 1px rgba(255,255,255,.6)}.ca-gv{left:50%;top:0;bottom:0;width:1px}.ca-gh{top:50%;left:0;right:0;height:1px}.ca-gv.on,.ca-gh.on{display:block}";
  document.head.appendChild(css);
  if (!inBar) {
    btn = document.createElement("button"); btn.type = "button"; btn.className = "ca-btn"; btn.innerHTML = C.ic.move + " " + C.t.arrange;
    btn.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); start(); }, true);
    cover.appendChild(btn);
  }
  say(true);
  var mo = new MutationObserver(function () { say(!on); if (btn) btn.style.display = gone() ? "none" : ""; });
  mo.observe(document.body, { attributes: true, attributeFilter: ["class"] }); mo.observe(cover, { attributes: true, attributeFilter: ["class"] });
})();
