// The owner's preview of a one-page wish letter (views/invite/wish.ejs): a pencil on every text. Tap the pencil or the text,
// change the words and their font and see it on the letter at once; Save keeps both (POST .../letter, src/routes/dashboard.js).
(function () {
  "use strict";
  if (new URLSearchParams(location.search).get("embed") === "1") return;
  var W = JSON.parse(document.getElementById("wlEdit").textContent), en = W.ui === "en", pens = {}, sheet = null, done = null;
  var el = function (p) { return document.querySelector('[data-p="' + p + '"]'); }, L = function (a, b) { return en ? b : a; };
  var make = function (t, c, html) { var e = document.createElement(t); if (c) e.className = c; if (html != null) e.innerHTML = html; return e; };
  var esc = function (s) { return String(s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }).replace(/(ឯក)(ឧត្[តដ]ម)/g, "$1⁠$2"); };
  // the New Year title as a picture: the same markup as src/wishletters.js hnyHtml
  var ttl = W.title ? W.title.cur : "", isNy = function (k) { return !!W.title && /^\s*សួស្[តដ]ីឆ្នាំថ្មី/.test(k || ""); };
  function drawTitle(id) {
    if (id === ttl) return; ttl = id; var t = W.title.list.filter(function (x) { return x.id === id; })[0], n = document.querySelector(".wl-num.hny"); if (!t || !n) return;
    n.classList.remove("on"); n.style.setProperty("--nr", t.r); n.innerHTML = '<img style="--i:0;animation:none" src="' + t.src + '" alt="សួស្ដីឆ្នាំថ្មី">' + (t.n ? '<i class="wl-live" data-n="' + t.n + '" style="left:0;top:0;width:100%;height:100%;--f:' + t.n + '"><img src="' + t.strip + '" alt=""></i>' : '<i class="wl-sh" style="animation-delay:.4s;-webkit-mask-image:url(' + t.src + ");mask-image:url(" + t.src + ')"></i>');
    var f = n.querySelector(".wl-live img"); if (f) f.decode().then(function () { n.classList.add("on"); }, function () {});
  }
  // the words and fonts of one part, on the letter
  function show(p, v) {
    var e = el(p), k = v.km, n = v.en, f = [v.fen, v.fkm]; if (!e) return;
    e.innerHTML = W.mode === "both" ? (k && n && k !== n ? "<span>" + esc(k) + '</span><span class="en">' + esc(n) + "</span>" : esc(k || n)) : esc(W.mode === "en" ? n || k : k || n);
    if (p === "deal") e.innerHTML = e.innerHTML.replace(/([$៛]?\s?[0-9០-៩]+(?:[.,][0-9០-៩]+)?\s?[%$៛]?)/g, "<i>$1</i>"); // big numbers, as on the page
    e.hidden = !e.textContent; if (W.mode !== "en") f.push(v.def); f = f.filter(Boolean);
    if (v.fkm || v.fen) e.style.setProperty("font-family", f.map(function (x) { return "'" + x + "'"; }).join(",") + ",'" + W.latin + "','" + W.base[p] + "',serif", "important"); else e.style.removeProperty("font-family");
    // the moving words សួស្ដីឆ្នាំថ្មី (a New Year design) stay while the heading begins with them, the rest is written under them
    if (p === "headline" && W.title && v.title) drawTitle(v.title);
    var art = p === "headline" && W.hny && !(W.title && ttl === "text") && /^\s*សួស្[តដ]ីឆ្នាំថ្មី/.test(k), num = document.querySelector(".wl-num.hny"), rest = document.querySelector(".wl-rest");
    if (p === "headline" && num) { document.body.classList.toggle("art", art); num.hidden = rest.hidden = !art; k = String(k || "").replace(/^\s*សួស្[តដ]ីឆ្នាំថ្មី\s*/, ""); rest.innerHTML = W.mode === "both" ? (k ? "<span>" + esc(k) + "</span>" : "") + (n ? '<span class="en">' + esc(n) + "</span>" : "") : esc(k); k = v.km; }
    if (p === "headline") e.classList.toggle("sh", (W.mode === "en" ? n || k : k || n).length < 20);
    looks[p] = v.look || {}; paint(); // its size, place, alignment, spacing, colour and shadow
    window.wlFit();
  }
  // the owner's looks (public/js/wish-look.js): written into the page by views/invite/wish.ejs, redrawn here while editing
  var WL = window.WishLook, looks = { photo: W.photoLook || {}, div: (W.div && W.div.look) || {} }, ord = W.order || null, lookEl = document.getElementById("wlLook");
  W.parts.forEach(function (q) { q.v.look = q.v.look || {}; looks[q.id] = q.v.look; });
  if (!lookEl) { lookEl = document.createElement("style"); lookEl.id = "wlLook"; document.head.append(lookEl); }
  function paint() { lookEl.textContent = WL.css(looks, ord); }
  // 1% of the letter's width in px (the unit of every look), and what a text's own spacing is before the owner changes it
  function unit() { var b = make("i"); b.style.cssText = "position:absolute;visibility:hidden;width:calc(var(--u)*100)"; document.getElementById("wlBody").append(b); var w = b.offsetWidth / 100; b.remove(); return w || 4; }
  function own(e, k) { var c = getComputedStyle(e), z = parseFloat(c.zoom) || 1; return Math.round(parseFloat(c[k]) * z / unit() * 2) / 2 || 0; }
  var btn = function (t, a, f, cls) { var b = make("button", cls || "", t); b.type = "button"; b.setAttribute("aria-label", a); b.title = a; b.onclick = f; return b; };
  var grp = function (label) { var g = make("span", "wl-tg"); g.append(make("i", "", label)); for (var i = 1; i < arguments.length; i++) g.append(arguments[i]); return g; };
  var AL = { l: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 10h10M4 14h16M4 18h10"/></svg>', c: '<svg viewBox="0 0 24 24"><path d="M4 6h16M7 10h10M4 14h16M7 18h10"/></svg>', r: '<svg viewBox="0 0 24 24"><path d="M4 6h16M10 10h10M4 14h16M10 18h10"/></svg>', j: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 10h16M4 14h16M7 18h10"/></svg>' };
  // the layout controls of one text (or the photo): size, move, alignment, space above and below, side padding
  function layout(e, L, changed, photo, head) {
    var box = make("div", "wl-lay"), pct = make("b", "wl-pct"), put = function () { pct.textContent = Math.round((L.s || 1) * 100) + "%"; changed(); };
    var add = function (k, d, lo, hi) { if (L[k] == null) L[k] = own(e, { mt: "marginTop", mb: "marginBottom", px: "paddingLeft" }[k]); L[k] = Math.max(lo, Math.min(hi, Math.round((L[k] + d) * 2) / 2)); put(); };
    if (!photo) (head || box).append(grp(L_("ទំហំ", "Size"), btn("A−", L_("តូចជាងនេះ", "Smaller"), function () { L.s = Math.max(.3, Math.round(((L.s || 1) - .05) * 100) / 100); put(); }), pct, btn("A+", L_("ធំជាងនេះ", "Bigger"), function () { L.s = Math.min(2.5, Math.round(((L.s || 1) + .05) * 100) / 100); put(); })));
    (head || box).append(grp(L_("ផ្លាស់ទី", "Move"), btn("↑", L_("ឡើងលើ", "Up"), function () { L.y = Math.max(-80, (L.y || 0) - 1); put(); }), btn("↓", L_("ចុះក្រោម", "Down"), function () { L.y = Math.min(80, (L.y || 0) + 1); put(); })));
    if (!photo) { var al = grp(L_("តម្រឹម", "Align")); ["l", "c", "r", "j"].forEach(function (a) { var b = btn(AL[a], { l: L_("ឆ្វេង", "Left"), c: L_("កណ្ដាល", "Centre"), r: L_("ស្ដាំ", "Right"), j: L_("ស្មើគ្នា", "Justify") }[a], function () { L.a = a; al.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); }); put(); }, "ic" + ((L.a || "c") === a ? " on" : "")); al.append(b); }); box.append(al); }
    box.append(grp(L_("គម្លាតលើ", "Space above"), btn("−", L_("តិចជាងនេះ", "Less"), function () { add("mt", -1, -20, 40); }), btn("+", L_("ច្រើនជាងនេះ", "More"), function () { add("mt", 1, -20, 40); })));
    box.append(grp(L_("គម្លាតក្រោម", "Space below"), btn("−", L_("តិចជាងនេះ", "Less"), function () { add("mb", -1, -20, 40); }), btn("+", L_("ច្រើនជាងនេះ", "More"), function () { add("mb", 1, -20, 40); })));
    if (!photo) box.append(grp(L_("រឹមសងខាង", "Side padding"), btn("−", L_("តិចជាងនេះ", "Less"), function () { add("px", -1, 0, 30); }), btn("+", L_("ច្រើនជាងនេះ", "More"), function () { add("px", 1, 0, 30); })));
    box.append(btn("⟲ " + L_("ដូចដើម", "Reset"), L_("ដូចដើម", "Reset"), function () { ["s", "y", "a", "mt", "mb", "px"].forEach(function (k) { delete L[k]; }); box.querySelectorAll(".ic").forEach(function (x, i) { x.classList.toggle("on", i === 1); }); put(); }, "wl-rs"));
    pct.textContent = Math.round((L.s || 1) * 100) + "%"; return box;
  }
  // colour, shadow and ready-made styles of one text
  function style(L, changed, sample) {
    var box = make("div", "wl-sty"), pre = make("div", "wl-pre"), col = make("div", "wl-col"), shw = make("div", "wl-shw");
    var mark = function () {
      pre.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.dataset.c === (L.c || "") && b.dataset.sh === (L.sh || "")); });
      col.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.dataset.c === (L.c || "")); });
      shw.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.dataset.sh === (L.sh || "")); });
    }, set = function (c, sh) { if (c !== undefined) { if (c) L.c = c; else delete L.c; } if (sh !== undefined) { if (sh) L.sh = sh; else delete L.sh; } mark(); changed(); };
    [["", ""]].concat(WL.PRESETS).forEach(function (p) {
      var b = btn(p[0] ? "" : L_("ដើម", "Default"), L_("រចនាបថ", "Style"), function () { set(p[0], p[1]); }); b.dataset.c = p[0]; b.dataset.sh = p[1];
      if (p[0]) { var t = make("span", "", sample), dark = ["maroon", "ink", "navy"].indexOf(p[0]) < 0 || p[1] === "glow"; b.className = dark ? "dk" : "lt"; b.append(t); var tmp = make("style"); tmp.textContent = WL.css({ x: { c: p[0], sh: p[1] } }).replace(/\.wl \[data-p="x"\]/g, '.wl-pre [data-pr="' + p.join("-") + '"]'); t.setAttribute("data-pr", p.join("-")); b.append(tmp); }
      pre.append(b);
    });
    [""].concat(Object.keys(WL.COLORS)).forEach(function (c) { var b = btn("", c ? c : L_("ដើម", "Default"), function () { set(c); }); b.dataset.c = c; b.style.background = WL.METAL[c] ? WL.METAL[c][0] : c ? WL.COLORS[c] : "repeating-linear-gradient(135deg,#fff 0 5px,#e6dcd6 5px 7px)"; col.append(b); });
    [["", L_("ដើម", "Default")], ["none", L_("គ្មាន", "None")], ["soft", L_("ស្រាល", "Soft")], ["strong", L_("ខ្លាំង", "Strong")], ["glow", L_("ភ្លឺ", "Glow")], ["outline", L_("គែម", "Outline")]].forEach(function (s) { var b = btn(s[1], s[1], function () { set(undefined, s[0]); }); b.dataset.sh = s[0]; shw.append(b); });
    box.append(make("label", "", L_("រចនាបថស្រាប់", "Ready-made styles")), pre, make("label", "", L_("ពណ៌", "Colour")), col, make("label", "", L_("ស្រមោល", "Shadow")), shw); mark(); return box;
  }
  var L_ = function (a, b) { return en ? b : a; };
  // the pencils live in a layer as big as the screen: one near the edge must not make the page wider on a small phone
  var layer = make("div", "wl-pens"); document.body.append(layer);
  // one block of the letter a place earlier or later among the others
  function steps(id, O) {
    var vis = function (b) { var e = document.querySelector(".wl-body>.wl-" + b); return e && e.offsetHeight > 0; };
    var step = function (d) { var i = O.indexOf(id), j = i + d; while (j >= 0 && j < O.length && !vis(O[j])) j += d; if (j < 0 || j >= O.length) return; O.splice(i, 1); O.splice(j, 0, id); ord = O.slice(); paint(); window.wlFit(); spot(); };
    return grp(L_("លំដាប់", "Order"), btn("⇡ " + L_("ឡើង", "Earlier"), L_("ដាក់មុនអត្ថបទខាងលើ", "Before the block above"), function () { step(-1); }), btn("⇣ " + L_("ចុះ", "Later"), L_("ដាក់ក្រោយអត្ថបទខាងក្រោម", "After the block below"), function () { step(1); }));
  }
  // the separator under the wish (owner 2026-12-31): change its picture, size and place, or take it off; put back from the Add row of any text
  var sep = W.div ? document.querySelector(".wl-body>.wl-div") : null;
  function sepDraw(v) { sep.hidden = v === "none"; sep.classList.toggle("own", !!v && v !== "none"); sep.style.backgroundImage = v && v !== "none" ? "url(/img/deco/dividers/" + v + ")" : ""; }
  function sepOpen() {
    if (sheet) return; var n = L("បន្ទាត់លម្អ", "Separator"), was = W.div.cur, now = was === "none" ? "" : was, wasL = looks.div, wasO = ord, O = (ord || WL.BLOCKS).slice(), D = JSON.parse(JSON.stringify(looks.div || {}));
    var hd = make("div", "wl-ehead"), c = make("button", "wl-x", "×"), er = make("p", "wl-er"), ft = make("div", "wl-ft"), s = make("button", "wl-go", L("រក្សាទុក", "Save")), g = make("div", "wl-dvs"), redraw = function () { looks.div = D; paint(); window.wlFit(); spot(); };
    sheet = make("div", "wl-edt wl-elist"); sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", n); er.hidden = true; s.type = c.type = "button"; c.setAttribute("aria-label", L("បិទ", "Close")); c.onclick = function () { close(); };
    hd.append(make("h3", "", n)); var lay = layout(sep, D, redraw, false, hd); hd.append(c); lay.querySelectorAll(".ic").forEach(function (b) { b.parentNode.hidden = true; }); lay.prepend(steps("div", O));
    [""].concat(W.div.list).forEach(function (f, i) { var b = btn(f ? '<img src="/img/deco/dividers/' + f + '" alt="" loading="lazy">' : L("តាមគំរូ", "Default"), f ? n + " " + i : L("តាមគំរូ", "Default"), function () { now = f; g.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); }); sepDraw(now); redraw(); }, f === now ? "on" : ""); b.setAttribute("aria-pressed", String(f === now)); g.append(b); });
    var save = function (v) { s.disabled = true; er.hidden = true; fetch(W.url, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ part: "div", pic: v, look: D, order: ord }) }).then(function (r) { if (!r.ok) throw 0; W.div.cur = v; looks.div = D; sepDraw(v); paint(); window.wlFit(); close(true); if (window.__ogCheck) window.__ogCheck(); }).catch(function () { er.textContent = L("រក្សាទុកមិនបាន។ សូមព្យាយាមម្តងទៀត។", "Could not save. Please try again."); er.hidden = false; s.disabled = false; }); };
    s.onclick = function () { save(now); }; if (was !== "none") ft.append(btn(W.icons.trash + "<span>" + L("លុប", "Delete") + "</span>", L("លុបបន្ទាត់លម្អ", "Delete the separator"), function () { sure(L("លុបបន្ទាត់លម្អ?", "Delete the separator?"), "", function () { save("none"); }); }, "wl-del"));
    ft.append(s); sheet.append(hd, make("label", "", L("ជ្រើសរើសរូប", "Choose a picture")), g, lay, er, ft); document.body.append(sheet); document.querySelectorAll(".wl-sv,.wl-ed,.wl-mu,.wl-add-b").forEach(function (e) { e.style.visibility = "hidden"; });
    done = function () { looks.div = wasL; ord = wasO; sepDraw(was); paint(); window.wlFit(); }; sepDraw(now); sep.classList.add("wl-on"); redraw();
  }
  // the photo: its pencil stands on the frame's lower right; picture, place, zoom, frame and frame size (wish-photo.js)
  var fr = document.querySelector(".wl-fr"), ph = make("button", "wl-pen wl-pph", "<i>" + W.pen + "</i>");
  function photo() {
    if (sheet) return; var n = L("រូបថត និងស៊ុម", "Photo and frame"), box = make("div"), w = null;
    sheet = make("div", "wl-edt"); sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", n); sheet.append(make("h3", "", n));
    var c = make("button", "wl-x", "×"); c.type = "button"; c.setAttribute("aria-label", L("បិទ", "Close")); c.onclick = function () { close(); }; sheet.append(c, box);
    var s = make("button", "wl-go", L("រក្សាទុក", "Save")); s.type = "button"; sheet.append(s);
    document.body.append(sheet); document.querySelectorAll(".wl-sv,.wl-ed,.wl-mu").forEach(function (e) { e.style.visibility = "hidden"; }); fr.classList.add("wl-on");
    w = window.wishPhoto({ fr: fr, box: box, cfg: W.photo, icons: W.icons, size: true, onLook: function () { if (w) spot(); } });
    // where the photo stands among the letter's blocks (above or below the texts, like a Flutter Column) and its spacing
    var PL = JSON.parse(JSON.stringify(looks.photo || {})), wasL = looks.photo, wasO = ord, O = (ord || WL.BLOCKS).slice(), ph0 = document.querySelector(".wl-ph");
    var lay = layout(ph0, PL, function () { looks.photo = PL; paint(); window.wlFit(); spot(); }, true);
    lay.prepend(steps("ph", O));
    var lh = make("label", "", L_("ទីតាំងរូប", "Photo place")); box.after(lh, lay);
    done = function () { w.end(false); looks.photo = wasL; ord = wasO; paint(); window.wlFit(); }; spot();
    s.onclick = function () { s.disabled = true; w.save().then(function (ok) {
      if (!ok || !sheet) { s.disabled = false; return; }
      fetch(W.url, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ part: "photo", look: PL, order: ord }) }).then(function () { s.disabled = false; w.end(true); close(true); }, function () { s.disabled = false; w.end(true); close(true); });
    }); };
  }
  // a pencil at the end of each text; on the other side when it would cover the pencil above
  function place() {
    var last = [], h = document.querySelector(".wl-hole").getBoundingClientRect(), hx = h.left + h.width * .98, hy = h.top + h.height * .94;
    if (dp) { var q = dc.firstElementChild.getBoundingClientRect(); dp.style.left = q.right - 6 + "px"; dp.style.top = q.bottom - 6 + "px"; last.push([q.right - 6, q.bottom - 6]); }
    ph.style.left = hx + "px"; ph.style.top = hy + "px"; ph.hidden = !h.width; last.push([hx, hy]);
    W.parts.map(function (x) { var e = el(x.id), tn = x.id === "headline" && document.body.classList.contains("art") ? document.querySelector(".wl-num.hny") : null; if (tn) return { id: x.id, b: tn.getBoundingClientRect(), pic: 1 }; var r = document.createRange(), b = null; if (e && !e.hidden && +getComputedStyle(e).opacity > .9) { r.selectNodeContents(e); b = r.getBoundingClientRect(); } return { id: x.id, b: b }; }).concat(big ? [{ id: "num", b: big.hidden ? null : big.getBoundingClientRect(), pic: 1 }] : []).concat(sep ? [{ id: "div", b: sep.hidden ? null : sep.getBoundingClientRect(), pic: 1 }] : [])
      .sort(function (a, b) { return (a.b ? a.b.top : 0) - (b.b ? b.b.top : 0); }).forEach(function (o) {
        var n = pens[o.id]; n.hidden = !o.b || !o.b.width; if (n.hidden) return; n.style.display = "";
        var y = o.b.top + (o.id === "text" || o.id === "thank" ? 12 : o.b.height / 2), R = Math.min(innerWidth - 16, o.b.right + (o.pic ? 6 : 15)), l = Math.max(16, o.b.left - 15);
        var free = function (x) { return last.every(function (q) { return Math.hypot(q[0] - x, q[1] - y) > 28; }); }, x = free(R) || !free(l) ? R : l;
        while (!free(x) && y < innerHeight - 20) y += 4;
        last.push([x, y]); n.style.left = x + "px"; n.style.top = y + "px";
      });
  }
  function close(keep) { if (!sheet) return; if (!keep && done) done(); sheet.remove(); sheet = done = null; document.querySelectorAll(".wl-on").forEach(function (e) { e.classList.remove("wl-on"); }); document.querySelectorAll(".wl-sv,.wl-ed,.wl-mu,.wl-add-b").forEach(function (e) { e.style.visibility = ""; }); document.getElementById("wl").style.transition = "none"; lift(0); place(); }
  // the letter slides up so the text being changed stands above the sheet
  function lift(px) { document.getElementById("wl").style.transform = px ? "translateY(" + -px + "px)" : ""; Object.keys(pens).forEach(function (k) { pens[k].style.visibility = px != null && sheet ? "hidden" : ""; }); ph.style.visibility = sheet ? "hidden" : ""; if (dp) dp.style.visibility = ph.style.visibility; }
  function fonts(list, now, sample, pick) {
    var box = make("div", "wl-fts"), io = window.IntersectionObserver ? new IntersectionObserver(function (v) { v.forEach(function (x) { if (x.isIntersecting) { x.target.style.fontFamily = "'" + x.target.dataset.f + "'"; io.unobserve(x.target); } }); }, { root: box, rootMargin: "0px 200px" }) : null;
    [""].concat(list).forEach(function (f) {
      var b = make("button", f === now ? "on" : "", f ? esc(sample) : L("តាមគំរូ", "Default")); b.type = "button"; b.title = f; b.dataset.f = f; b.setAttribute("aria-pressed", String(f === now));
      if (f) { if (io) io.observe(b); else b.style.fontFamily = "'" + f + "'"; }
      b.onclick = function () { box.querySelectorAll(".on").forEach(function (o) { o.classList.remove("on"); o.setAttribute("aria-pressed", "false"); }); b.classList.add("on"); b.setAttribute("aria-pressed", "true"); pick(f); };
      box.append(b);
    });
    setTimeout(function () { var o = box.querySelector(".on"); if (o) box.scrollLeft = o.offsetLeft - 60; }, 0);
    return box;
  }
  // "are you sure", in the letter's own style; Cancel is the one ready to press
  var ask = null;
  function sure(title, text, yes) {
    var was = document.activeElement, b = make("div", "wl-sure"), box = make("div", "wl-sbx"), row = make("div", "wl-ft"), end = function () { b.remove(); ask = null; if (was && was.isConnected) was.focus({ preventScroll: true }); };
    var no = btn(L("បោះបង់", "Cancel"), L("បោះបង់", "Cancel"), end, "wl-no"), go = btn(W.icons.trash + "<span>" + L("លុប", "Delete") + "</span>", L("លុប", "Delete"), function () { end(); yes(); }, "wl-del on");
    box.setAttribute("role", "alertdialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", title); box.append(make("h3", "", title)); if (text) box.append(make("p", "", esc(text)));
    row.append(no, go); box.append(row); b.append(box); b.onclick = function (e) { if (e.target === b) end(); }; document.body.append(b); ask = end; no.focus();
    b.addEventListener("keydown", function (e) { if (e.key === "Tab") { e.preventDefault(); (document.activeElement === no ? go : no).focus(); } });
  }
  // the big year of the New Year designs: it can only be taken off, or put back from the Add row of any text
  var big = W.num ? document.querySelector(".wl-num:not(.hny)") : null;
  function year(on) {
    return fetch(W.url, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ part: "num", on: on ? 1 : 0 }) }).then(function (r) { if (!r.ok) throw 0; W.num.on = on; big.hidden = !on; window.wlFit(); if (sheet) close(); else place(); })
      .catch(function () { var e = sheet && sheet.querySelector(".wl-er"); if (e) { e.textContent = L("រក្សាទុកមិនបាន។ សូមព្យាយាមម្តងទៀត។", "Could not save. Please try again."); e.hidden = false; } });
  }
  function yearOpen() {
    if (sheet) return; var n = L("លេខឆ្នាំ", "Year number"), c = make("button", "wl-x", "×"), er = make("p", "wl-er"), ft = make("div", "wl-ft"); er.hidden = true;
    sheet = make("div", "wl-edt"); sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", n); c.type = "button"; c.setAttribute("aria-label", L("បិទ", "Close")); c.onclick = function () { close(); };
    ft.append(btn(W.icons.trash + "<span>" + L("លុប", "Delete") + "</span>", L("លុបលេខឆ្នាំ", "Delete the year number"), function () { sure(L("លុបលេខឆ្នាំ?", "Delete the year number?"), W.num.year, function () { year(false); }); }, "wl-del"));
    sheet.append(make("h3", "", n), c, er, ft); document.body.append(sheet); document.querySelectorAll(".wl-sv,.wl-ed,.wl-mu,.wl-add-b").forEach(function (e) { e.style.visibility = "hidden"; }); big.classList.add("wl-on"); spot();
  }
  function open(p) {
    close();
    var x = W.parts.filter(function (q) { return q.id === p; })[0], v = Object.assign({ def: "" }, x.v, p === "headline" && W.title ? { title: ttl } : {}), was = Object.assign({}, v), changed = function () { show(p, v); if (tp) tp(); spot(); }, tp = null;
    v.look = JSON.parse(JSON.stringify(x.v.look || {})); was.look = JSON.parse(JSON.stringify(x.v.look || {}));
    // a letter in one language shows the other one where its own is missing: that is the text to change here, and an emptied text is empty in both
    var one = W.mode === "both" ? "" : W.mode === "en" ? "en" : "km", two = one === "en" ? "km" : "en"; if (one && !v[one]) v[one] = v[two] || "";
    done = function () { show(p, was); };
    sheet = make("div", "wl-edt"); sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", x.name);
    // size and up / down stand beside Close and stay there; everything else is one list to scroll, no tabs (owner 2026-12-28)
    sheet.classList.add("wl-elist"); var hd = make("div", "wl-ehead"), pT = make("div", "wl-pn"), c = make("button", "wl-x", "×"); hd.append(make("h3", "", esc(x.name)));
    c.type = "button"; c.setAttribute("aria-label", L("បិទ", "Close")); c.onclick = function () { close(); };
    var lay = layout(el(p), v.look, changed, false, hd); hd.append(c); sheet.append(hd, pT, style(v.look, changed, W.mode === "en" ? "Aa" : "អក្សរ"), lay);
    // the texts that are empty now have no pencil on the letter: they are added from here
    var none = W.parts.filter(function (q) { return q.id !== p && !(q.v.km || q.v.en) && !/^add[a-c]$/.test(q.id); }), row = make("div", "wl-prt");
    if (none.length || (big && !W.num.on) || (sep && W.div.cur === "none")) { if (sep && W.div.cur === "none") row.append(btn("+ " + L("បន្ទាត់លម្អ", "Separator"), L("បន្ទាត់លម្អ", "Separator"), function () { close(); sepOpen(); })); if (big && !W.num.on) row.append(btn("+ " + L("លេខឆ្នាំ", "Year number"), L("លេខឆ្នាំ", "Year number"), function () { year(true); })); none.forEach(function (q) { row.append(btn("+ " + esc(q.name), q.name, function () { open(q.id); })); }); sheet.append(make("label", "", L("បន្ថែម", "Add")), row); }
    // the New Year title: written, or one of the pictures (owner 2026-12-29: a pencil to change its style)
    if (p === "headline" && W.title) {
      var tl = make("label", "", L("រចនាបថចំណងជើង", "Title style")), tb = make("div", "wl-ttl");
      [{ id: "text", name: L("អក្សរធម្មតា", "Plain text") }].concat(W.title.list).forEach(function (t) {
        var b = btn(t.s ? '<img src="' + t.s + '" alt="">' : L("អក្សរធម្មតា", "Plain text"), t.name, function () { v.title = t.id; changed(); }); b.dataset.t = t.id; tb.append(b);
      });
      tp = function () { var ny = isNy(v.km), pic = ny && v.title !== "text", e = pic ? document.querySelector(".wl-num.hny") : el(p); tl.hidden = tb.hidden = !ny; sheet.classList.toggle("wl-pict", pic);
        tb.querySelectorAll("button").forEach(function (b) { var on = b.dataset.t === v.title; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
        document.querySelectorAll(".wl-on").forEach(function (o) { if (o !== e) o.classList.remove("wl-on"); }); e.classList.add("wl-on"); };
      pT.append(tl, tb); setTimeout(function () { var o = tb.querySelector(".on"); if (o) tb.scrollLeft = o.offsetLeft - 60; }, 0);
    }
    [["km", "ខ្មែរ", W.fkm, "សុខសាន្ត"], ["en", "English", W.fen, "Sok San"]].forEach(function (l) {
      if (W.mode !== "both" && W.mode !== l[0]) return;
      var a = make("label", "", W.mode === "both" ? l[1] : L("អត្ថបទ", "Text")), t = make("textarea"); t.value = v[l[0]] || ""; t.maxLength = x.max; t.lang = l[0];
      var rows = function () { t.rows = Math.max(x.max > 400 ? 3 : 1, Math.min(6, t.value.split("\n").length)); }; rows(); // Enter starts a new line on the letter too
      t.oninput = function () { v[l[0]] = t.value; if (one) v[two] = t.value.trim() ? was[two] : ""; rows(); changed(); }; a.append(t); pT.append(a);
      var h = make("label", "wl-fl", L("ពុម្ពអក្សរ", "Font") + (W.mode === "both" ? " · " + l[1] : "")); pT.append(h, fonts(l[2], v["f" + l[0]] || "", l[3], function (f) { v["f" + l[0]] = f; changed(); if (document.fonts) document.fonts.load("20px '" + f + "'", l[3]).then(window.wlFit, function () {}); }));
    });
    var er = make("p", "wl-er"); er.hidden = true; var s = make("button", "wl-go", L("រក្សាទុក", "Save")); s.type = "button"; var ft = make("div", "wl-ft"); ft.append(s); sheet.append(er, ft);
    // take the text off the letter (asked first); the recipient and the sender have to stay
    if (!/^(name|from)$/.test(p) && (x.v.km || x.v.en)) ft.prepend(btn(W.icons.trash + "<span>" + L("លុប", "Delete") + "</span>", L("លុបអត្ថបទនេះ", "Delete this text"), function () { sure(L("លុបអត្ថបទនេះ?", "Delete this text?"), W.mode === "en" ? x.v.en || x.v.km : x.v.km || x.v.en, function () { v.km = v.en = ""; changed(); s.onclick(); }); }, "wl-del"));
    s.onclick = function () {
      s.disabled = true; er.hidden = true;
      fetch(W.url, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ part: p, km: v.km, en: v.en, fkm: v.fkm, fen: v.fen, look: v.look, title: v.title }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || ""); x.v = v; looks[p] = v.look; close(true); if (window.__ogCheck) window.__ogCheck(); }); })
        .catch(function (e) { er.textContent = (e && e.message && !/fetch|network|load failed/i.test(e.message) && e.message) || L("រក្សាទុកមិនបាន។ សូមព្យាយាមម្តងទៀត។", "Could not save. Please try again."); er.hidden = false; s.disabled = false; });
    };
    document.body.append(sheet); document.querySelectorAll(".wl-sv,.wl-ed,.wl-mu,.wl-add-b").forEach(function (e) { e.style.visibility = "hidden"; });
    var e = el(p); e.classList.add("wl-on"); if (tp) tp(); spot();
  }
  // what is being changed stands just above the sheet (owner 2026-12-28: not at the top with an empty gap under it), and the letter moves up only when
  // the sheet would cover it; one taller than that room starts at the top of the screen. With the
  // phone's keyboard open (it covers the page without making it smaller) both stay inside the part that is still seen.
  var vv = window.visualViewport;
  function spot() {
    if (!sheet) return; var m = document.querySelector(".wl-on"), wl = document.getElementById("wl"), was = wl.style.transform, h = vv ? vv.height : innerHeight, top = vv ? vv.offsetTop : 0, t = document.activeElement;
    sheet.style.bottom = Math.max(0, innerHeight - h - top) + "px"; sheet.style.maxHeight = Math.round(h * (h < innerHeight * .8 ? .58 : .54)) + "px";
    if (t && t.tagName === "TEXTAREA" && sheet.contains(t) && h < innerHeight * .8) sheet.scrollTop = t.offsetTop - (sheet.querySelector(".wl-ehead") ? 78 : 34);
    wl.style.transition = "none"; lift(0); if (!m || m.hidden) return; var b = m.getBoundingClientRect(), y = Math.max(0, Math.round(Math.min(b.top - top - 14, b.bottom + 22 - sheet.getBoundingClientRect().top)));
    wl.style.transform = was; wl.offsetWidth; wl.style.transition = "transform .25s ease-out"; lift(y);
  }
  if (vv) ["resize", "scroll"].forEach(function (t) { vv.addEventListener(t, function () { if (sheet) spot(); }); });
  W.parts.forEach(function (x) {
    var b = pens[x.id] = make("button", "wl-pen", "<i>" + W.pen + "</i>"), e = el(x.id); b.type = "button"; b.setAttribute("aria-label", L("កែ ", "Edit ") + x.name); b.onclick = function () { open(x.id); }; layer.append(b);
    if (e) { e.classList.add("wl-can"); e.addEventListener("click", function () { if (!sheet) open(x.id); }); }
  });
  if (big) { var yb = pens.num = make("button", "wl-pen", "<i>" + W.pen + "</i>"); yb.type = "button"; yb.setAttribute("aria-label", L("កែ លេខឆ្នាំ", "Edit the year number")); yb.onclick = yearOpen; layer.append(yb); big.classList.add("wl-can"); big.addEventListener("click", function (e) { e.stopPropagation(); yearOpen(); }); }
  if (sep) { var sb = pens.div = make("button", "wl-pen", "<i>" + W.pen + "</i>"); sb.type = "button"; sb.setAttribute("aria-label", L("កែបន្ទាត់លម្អ", "Edit the separator")); sb.onclick = sepOpen; layer.append(sb); sep.classList.add("wl-can"); sep.addEventListener("click", sepOpen); }
  var num = document.querySelector(".wl-num.hny"); if (num) { num.classList.add("wl-can"); num.addEventListener("click", function () { if (!sheet) open("headline"); }); }
  // the owner's own letter beside the wish: choose, change or remove its picture
  var dc = document.getElementById("wlDoc"), dp = null;
  function docOpen() {
    if (sheet) return; var n = L("រូបលិខិត", "Your letter"), file, er = make("p", "wl-er"), row = make("div", "wp-row"), busy = make("p", "wp-hint"); er.hidden = busy.hidden = true; busy.textContent = L("កំពុងរក្សាទុក...", "Saving...");
    sheet = make("div", "wl-edt"); sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-label", n); sheet.append(make("h3", "", n));
    var c = make("button", "wl-x", "×"); c.type = "button"; c.setAttribute("aria-label", L("បិទ", "Close")); c.onclick = function () { close(); }; sheet.append(c);
    var up = make("label", "wp-up", W.icons.camera + '<input type="file" accept="image/*"><span>' + (W.doc.photo ? L("ប្ដូររូបលិខិត", "Change the letter") : L("ជ្រើសរូបលិខិត", "Choose a photo of the letter")) + "</span>"); file = up.querySelector("input"); row.append(up);
    var send = function (d) { er.hidden = true; busy.hidden = false; return fetch(W.doc.url, { method: "POST", credentials: "same-origin", headers: { Accept: "application/json", "X-Requested-With": "fetch" }, body: d }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw Object.assign(new Error(), { text: j.error }); location.reload(); }); }).catch(function (e) { busy.hidden = true; er.textContent = e.text || L("រក្សាទុកមិនបាន។ សូមព្យាយាមម្តងទៀត។", "Could not save. Please try again."); er.hidden = false; }); };
    file.onchange = async function () { var f = file.files[0]; file.value = ""; if (!f) return; var b = await window.wishLight(f, 1800, 700), d = new FormData(); d.append("photo", b, "letter." + (b.type.split("/")[1] || "jpg").replace("jpeg", "jpg")); send(d); };
    if (W.doc.photo) { var del = make("button", "wp-del", W.icons.trash); del.type = "button"; del.setAttribute("aria-label", L("លុបរូបលិខិត", "Remove the letter")); del.onclick = function () { var d = new FormData(); d.append("remove", "1"); send(d); }; row.append(del); }
    sheet.append(row, make("p", "wp-hint", L("ថតរូប ឬ scan លិខិត រួចដាក់នៅទីនេះ។", "Take a photo or scan of the letter and add it here.")), busy, er); document.body.append(sheet);
    document.querySelectorAll(".wl-sv,.wl-ed,.wl-mu").forEach(function (e) { e.style.visibility = "hidden"; }); dc.classList.add("wl-on"); spot();
  }
  if (dc && W.doc) { dp = make("button", "wl-pen", "<i>" + W.pen + "</i>"); dp.type = "button"; dp.setAttribute("aria-label", L("កែរូបលិខិត", "Edit the letter picture")); dp.onclick = docOpen; layer.append(dp); dc.classList.add("wl-can"); dc.addEventListener("click", docOpen); }
  ph.type = "button"; ph.setAttribute("aria-label", L("កែរូបថត និងស៊ុម", "Edit the photo and frame")); ph.onclick = photo; layer.append(ph);
  // an empty frame has a button in its middle: it opens the photo sheet and the phone's pictures with one tap
  var hole = fr.querySelector(".wl-hole"); if (hole) hole.append(window.wishAdd(W.photo.en, W.icons.camera, function () { if (!sheet) photo(); var i = sheet && sheet.querySelector(".wp-up input"); if (i) i.click(); }));
  fr.classList.add("wl-can"); fr.addEventListener("click", photo);
  // + Text: the owner's own extra line under the wish (up to three)
  var extra = W.parts.filter(function (q) { return /^add[a-c]$/.test(q.id); }), add = extra.length ? make("button", "wl-add-b", "+ " + L("អក្សរ", "Text")) : null;
  if (add) { add.type = "button"; add.setAttribute("aria-label", L("បន្ថែមអក្សរ", "Add text")); add.onclick = function () { var f = extra.filter(function (q) { return !(q.v.km || q.v.en); })[0]; open((f || extra[extra.length - 1]).id); }; document.body.append(add); }
  var n = 0; (function tick() { if (!sheet) place(); if (n++ < 30) setTimeout(tick, 400); })(); addEventListener("resize", function () { if (sheet) spot(); else place(); }); addEventListener("keydown", function (e) { if (e.key === "Escape") { if (ask) ask(); else close(); } });
})();
