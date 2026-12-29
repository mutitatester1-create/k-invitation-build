// FIRST PHOTO (views/invite/snap-cover.ejs, snap-hero.ejs, public/css/tpl-snap.css).
//   cover: the couple's video plays in the lens (muted, inline; its poster shows until it really plays, and stays, moving slowly, when the
//     phone refuses to play it); long names and the guest's name are fitted whole, the camera takes the room that is left.
//   opening (invite.js "coveropen"), about 7 s: sn-shoot the blades close and open and the flash lights, the print is pushed out of the slot,
//     falls to the middle and develops, the album page comes under it and it flies to its own place on the letter's first page.
//   letter: two prints between sections, frame numbers and the postcard are put in here; pictures develop as they scroll into view.
(function () {
  var D = document, body = D.body, reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, rec = new URLSearchParams(location.search).has("rec");
  var embed = body.classList.contains("embed"), km = D.documentElement.lang !== "en";
  var weak = /Android/i.test(navigator.userAgent) && ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3);
  var $ = function (s, r) { return (r || D).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || D).querySelectorAll(s)); };
  var cover = $("#cover.cover-snap"), main = $("main.inv-card");

  // ---- prints: a wide photo gets a wide print ----
  $$(".sn-print").forEach(function (p) {
    var im = $(".hero-photo", p); if (!im) return;
    function set() { if (im.naturalWidth) p.classList.toggle("sn-wide", im.naturalWidth > im.naturalHeight * 1.15); }
    if (im.complete) set(); else im.addEventListener("load", set);
  });

  // ---- words that must stay whole: one line each, smaller until they fit ----
  function shrink(el, parts, room, least) {
    parts.forEach(function (e) { e.style.fontSize = ""; }); if (room <= 0) return;
    var f = 1; for (var i = 0; i < 5; i++) { var w = Math.max.apply(null, parts.map(function (e) { return e.scrollWidth; })); if (w <= room || f <= least) break; f = Math.max(least, f * room / w * .985); parts.forEach(function (e) { e.style.fontSize = f + "em"; }); }
  }
  function kids(h) { return [].slice.call(h.children).filter(function (e) { return e.tagName === "SPAN" && !e.classList.contains("amp"); }); }
  var gn = cover && $(".c-guest strong", cover); // the words of the guest's name, each kept whole (a published page gets the name after it is saved: not on the server)
  if (gn) { var gw = gn.textContent.trim().split(/\s+/); gn.textContent = ""; gw.forEach(function (w, i) { var e = D.createElement("span"); e.textContent = w; if (i) gn.append(" "); gn.appendChild(e); }); }
  function fit() {
    $$(".sn-cap").forEach(function (c) { c.classList.remove("two"); c.style.fontSize = ""; if (!c.clientWidth) return; if (c.scrollWidth > c.clientWidth + 1 && kids(c).length > 1) c.classList.add("two"); if (c.scrollWidth > c.clientWidth + 1) shrink(c, kids(c), c.clientWidth, .4); });
    var h = $("h1.names", main); if (h) shrink(h, kids(h), h.clientWidth * .98, .42);
    if (!cover || cover.classList.contains("sn-go")) return;
    var n = $(".c-names", cover), s = kids(n), room = n.clientWidth * .98; n.classList.remove("stack"); s.forEach(function (e) { e.style.fontSize = ""; });
    if (s.reduce(function (a, e) { return a + e.scrollWidth; }, 0) + (s.length > 1 ? parseFloat(getComputedStyle(n).fontSize) * 2.3 : 0) > room) n.classList.add("stack");
    cover.classList.toggle("sn-long", n.classList.contains("stack")); shrink(n, s, room, .45);
    var g = $(".c-guest strong", cover); g.style.fontSize = ""; for (var f = 1; f > .72 && (g.offsetHeight > parseFloat(getComputedStyle(g).lineHeight) * 2.7 || $$("span", g).some(function (e) { return e.offsetWidth > g.clientWidth + 1; })); f -= .06) g.style.fontSize = f + "em";
    // the camera: as large as the room between the words allows
    var col = $(".sn-col", cover), cs = getComputedStyle(col), cam = $(".sn-cam", cover), ar = parseFloat(cover.style.getPropertyValue("--ar")) || 1.16;
    var free = col.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - $(".sn-top", cover).offsetHeight - $(".sn-front", cover).offsetHeight, gap = Math.max(26, col.clientHeight * .05);
    cam.style.setProperty("--cw", Math.round(Math.max(180, Math.min(innerWidth * .98, (free - gap) * ar, 800))) + "px");
  }
  fit(); if (D.fonts && D.fonts.ready) { D.fonts.ready.then(fit); if (D.fonts.addEventListener) D.fonts.addEventListener("loadingdone", fit); }
  addEventListener("load", function () { fit(); setTimeout(fit, 700); });
  var lastW = 0, lastH = 0; addEventListener("resize", function () { if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 40) return; lastW = innerWidth; lastH = innerHeight; fit(); });

  // ================= the letter =================
  function letter() {
    if (!main) return;
    var secs = $$("main>section.reveal"), items = $$(".gallery .g-item"), CAP = km ? ["ជាមួយគ្នា", "ថ្ងៃដ៏រីករាយ", "ក្ដីស្រឡាញ់", "អនុស្សាវរីយ៍"] : ["together", "happy days", "with love", "memories"];
    // the postcard
    var ven = $(".venue"); if (ven) { var card = D.createElement("div"); card.className = "sn-card sn-lay"; var st = D.createElement("i"); st.className = "sn-stamp"; st.setAttribute("aria-hidden", "true"); card.appendChild(st);
      $$(":scope>*", ven).forEach(function (e) { if (!e.matches(".sec-title,.deco-div,.pe-bar,.pe-btn,.pe-hide,.pe-off-note")) card.appendChild(e); }); ven.appendChild(card); }
    $$(".rsvp-form,.gift,.wish,.contact,.vid,.cd-grid,.timeline").forEach(function (e) { e.classList.add("sn-lay"); });
    // the contact sheet: frame numbers, and one frame ringed in wax pencil
    var grid = $(".gallery .g-grid"); if (grid) items.forEach(function (b, i) { var t = D.createElement("b"); t.textContent = i ? i + (i % 2 ? "" : "A") : CAP[3]; t.setAttribute("aria-hidden", "true"); b.appendChild(t); if (i === 5) { var r = D.createElement("i"); r.className = "sn-pick"; b.appendChild(r); } b.classList.add("sn-devel"); b.style.setProperty("--d", (i % 4) * .18 + "s"); });
    if (grid && items.length > 1) { var cols = function () { $$(".sn-blank", grid).forEach(function (e) { e.remove(); }); var c = getComputedStyle(grid).gridTemplateColumns.split(" ").length, m = (items.length - 1) % c; for (var i = m; m && i < c; i++) { var x = D.createElement("i"); x.className = "sn-blank"; grid.appendChild(x); } }; cols(); matchMedia("(min-width:700px)").addEventListener("change", cols); }
    // two prints between sections, from the gallery (a tap opens the photo there)
    if (!embed && items.length > 3) [["s-date", 1, 2], ["s-schedule", 3, 4]].forEach(function (x, k) {
      var s = $("#" + x[0]) || (k ? null : $(".message")), a = items[x[1]], b = items[x[2]]; if (!s || !a || !b) return;
      var box = D.createElement("div"); box.className = "sn-pair";
      [a, b].forEach(function (it, j) { var o = $("img", it), f = D.createElement("figure"), w = D.createElement("span"), im = new Image(), c = D.createElement("figcaption"); w.className = "pw sn-devel"; w.style.setProperty("--d", .5 + j * .35 + "s"); im.loading = "lazy"; im.alt = ""; im.src = o.getAttribute("src"); im.style.objectPosition = o.style.objectPosition; c.textContent = CAP[(k * 2 + j) % 3]; w.appendChild(im); f.append(w, c); f.addEventListener("click", function () { it.click(); }); box.appendChild(f); });
      var sp = new Image(); sp.src = "/img/snap/p-" + (k ? "butter" : "fern") + ".webp"; sp.loading = "lazy"; sp.alt = ""; sp.className = "sn-sprig"; box.appendChild(sp); s.after(box);
    });
    var on = $$(".sn-pair,.sn-devel"), film = $(".cd-grid");
    if (embed || reduce || rec || !("IntersectionObserver" in window)) { secs.forEach(function (s) { s.classList.add("in"); }); on.forEach(function (e) { e.classList.add("on"); }); return; }
    body.classList.add("sn-js");
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("on"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -9% 0px" });
    function watch() { on.forEach(function (e) { io.observe(e); }); }
    if (!cover || body.classList.contains("opened")) watch(); else new MutationObserver(function (m, o) { if (body.classList.contains("opened")) { o.disconnect(); watch(); } }).observe(body, { attributes: true, attributeFilter: ["class"] });
    // the film runs along with the scrolling
    if (film && !weak) { var tick = 0, seen = false; new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(film);
      addEventListener("scroll", function () { if (!seen || tick) return; tick = requestAnimationFrame(function () { tick = 0; film.style.setProperty("--p", ((scrollY / 90) % 1).toFixed(3)); }); }, { passive: true }); }
  }
  letter();

  // ================= the cover =================
  if (!cover) return;
  var lens = $(".sn-lens", cover), vid = $(".sn-vid", cover), btn = $("#openBtn"), slot = $(".sn-slot", cover), print = $(".sn-print", slot);
  function novid() { lens.classList.add("sn-novid"); lens.classList.remove("sn-live"); }
  function play() { if (!vid || D.hidden) return; var p = vid.play(); if (p && p.catch) p.catch(function () { if (vid && vid.paused) novid(); }); }
  if (vid) {
    if (navigator.connection && navigator.connection.saveData) { vid.removeAttribute("src"); vid.load(); vid.remove(); vid = null; novid(); }
    else {
      vid.muted = true; vid.defaultMuted = true;
      vid.addEventListener("playing", function () { lens.classList.remove("sn-novid"); lens.classList.add("sn-live"); });
      vid.addEventListener("error", novid); play();
      cover.addEventListener("pointerdown", play, { once: true, passive: true }); // iPhone Low Power Mode: the first touch starts it
      D.addEventListener("visibilitychange", function () { if (!vid) return; if (D.hidden) vid.pause(); else play(); });
    }
  }
  [lens, $(".sn-shut", cover)].forEach(function (e) { e.addEventListener("click", function () { btn.click(); }); });

  cover.addEventListener("coveropen", function (e) {
    e.preventDefault();
    var done = e.detail, over = false, timers = [], anims = [], C = cover.classList, B = body.classList;
    function at(f, ms) { timers.push(setTimeout(f, ms)); }
    function move(el, frames, opt) { opt.fill = "both"; var a = el.animate(frames, opt); anims.push(a); return a; }
    function end(fade) { C.add("sn-out"); B.remove("sn-hold", "sn-fly"); requestAnimationFrame(function () { B.remove("sn-wait"); }); setTimeout(function () { if (vid) { vid.pause(); vid.removeAttribute("src"); vid.load(); vid = null; } cover.remove(); }, fade || 600); }
    function finish() { if (over) return; over = true; timers.forEach(clearTimeout); if (!B.contains("opened")) done(); end(); }
    $(".sn-skip", cover).addEventListener("click", function (x) { x.stopPropagation(); finish(); });
    fit(); C.add("sn-go");
    if (reduce || rec || !print.animate) { C.add("sn-calm"); return at(finish, rec ? 2600 : 1500); }
    B.add("sn-wait", "sn-hold");

    // 1. the shutter
    var cam = $(".sn-cam", cover), cr = cam.getBoundingClientRect(), H = innerHeight;
    move(cam, [{ transform: "none" }, { transform: "translateY(4px) scale(.992)", offset: .4 }, { transform: "none" }], { duration: 260, easing: "ease-out" });
    C.add("sn-shoot"); requestAnimationFrame(function () { requestAnimationFrame(function () { C.add("sn-closed"); }); });
    at(function () { var o = { duration: 760, easing: "ease-out" }; move($(".sn-lamp", cover), [{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 0 }], o); move($(".sn-flash", cover), [{ opacity: 0 }, { opacity: .62, offset: .16 }, { opacity: 0 }], o); }, 270);
    at(function () { C.remove("sn-closed"); }, 440);
    at(function () { C.remove("sn-shoot"); }, 720);

    // 2. the print is pushed out of the slot
    var pw = print.offsetWidth, ph = print.offsetHeight, py = print.offsetTop + ph / 2, s0 = cr.width * .6 / pw, h0 = ph * s0, SLOT = .908;
    var dy = Math.min(0, H - 14 - h0 - (cr.top + cr.height * SLOT)), line = cr.top + cr.height * SLOT + dy, x0 = cr.left + cr.width * .4995 - innerWidth / 2;
    function T(x, y, s, r, rx, ry) { return "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotateX(" + (rx || 0) + "deg) rotateY(" + (ry || 0) + "deg) rotate(" + (r || 0) + "deg) scale(" + s.toFixed(4) + ")"; }
    var up = line - h0 / 2 - py - 2, out = line + h0 / 2 - py + 1, go = 760, push = 1350, fall = 1500;
    at(function () {
      move(cam, [{ transform: "none" }, { transform: "translateY(" + dy + "px)" }], { duration: 620, easing: "cubic-bezier(.5,0,.2,1)" });
    }, go - 420);
    at(function () {
      slot.style.clipPath = "inset(" + line.toFixed(1) + "px -100px -100px -100px)"; slot.style.opacity = 1;
      var d = out - up, f = [0, .24, .29, .52, .57, .8, .84, 1], y = [0, .27, .27, .53, .53, .82, .82, 1]; // the motor's four pushes
      move(print, f.map(function (o, i) { return { offset: o, transform: T(x0, up + d * y[i], s0), easing: "cubic-bezier(.35,0,.3,1)" }; }), { duration: push });
      if (!weak) move($(".sn-body", cover), [0, 1, -1, 1, -1, .6, -.6, .4, 0].map(function (v) { return { transform: "translateY(" + v * 1.2 + "px)" }; }), { duration: push });
    }, go + 220);

    // 3. it falls and turns to the middle of the screen, the camera leaves, the picture develops
    var t3 = go + 220 + push + 130;
    at(function () {
      slot.style.clipPath = ""; var w = weak ? 0 : 1;
      move(print, [
        { offset: 0, transform: T(x0, out, s0), easing: "cubic-bezier(.45,0,.6,1)" },
        { offset: .3, transform: T(x0 + pw * .05, out + (0 - out) * .1 + H * .012, s0 * 1.12, 6, -14 * w, 10 * w), easing: "cubic-bezier(.4,0,.6,1)" },
        { offset: .66, transform: T(-pw * .045, out * .28, s0 + (1 - s0) * .7, -7, 12 * w, -12 * w), easing: "cubic-bezier(.4,0,.5,1)" },
        { offset: .88, transform: T(pw * .008, -3, 1.03, 1.2, -3 * w, 3 * w), easing: "ease-in-out" },
        { offset: 1, transform: T(0, 0, 1, -2) }], { duration: fall });
      move(cam, [{ transform: "translateY(" + dy + "px)" }, { transform: "translateY(" + (-(cr.bottom + 60)) + "px) rotate(-5deg)" }], { duration: 1050, delay: 160, easing: "cubic-bezier(.6,0,.75,.4)" });
      var m = 1900; move($(".sn-milk", print), [{ opacity: 1 }, { opacity: 0 }], { duration: m, delay: fall * .62, easing: "ease-in-out" });
      if (weak) $(".sn-pale", print) && ($(".sn-pale", print).style.display = "none"); else if ($(".sn-pale", print)) move($(".sn-pale", print), [{ opacity: 1 }, { opacity: 0 }], { duration: m, delay: fall * .62 + 850, easing: "ease-in-out" });
      at(function () { C.add("sn-dev"); }, fall + 900);
      at(function () { C.add("sn-paged"); move($(".sn-page", cover), [{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: "ease-in-out" }); }, fall + 700);
    }, t3);

    // 4. the page is the letter: the print flies to its own place on it
    at(function () {
      C.add("sn-laid"); B.add("sn-fly"); done(); $(".hero").classList.add("in"); $("#s-home").scrollTop = 0;
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        if (over) return;
        var h = $(".sn-hero>.sn-print,.sn-hero>.hf,.sn-hero>.hfa", main); if (!h) return finish();
        var r = h.getBoundingClientRect(), s = h.offsetWidth / pw, same = h.classList.contains("sn-print");
        move(print, [{ transform: T(0, 0, 1, -2) }, { transform: T(r.left + r.width / 2 - innerWidth / 2, r.top + r.height / 2 - py, s, same ? -2 : 0) }], { duration: 850, easing: "cubic-bezier(.55,0,.2,1)" });
        move($(".sn-page", cover), [{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 120, easing: "ease" });
        at(function () { B.remove("sn-hold"); }, 380);
        at(finish, 870);
      }); });
    }, t3 + fall + 2450);
  });
})();
