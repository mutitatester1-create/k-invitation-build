// EDITORIAL MAGAZINE (views/invite/mag-cover.ejs, mag-hero.ejs, public/css/tpl-mag.css; 2026-12-22).
// The cover: the names become the masthead (each letter, or whole Khmer cluster, drops in; fitted to the width, on two lines when
// one would be too small), the cover lines type in, the clip plays muted. Open (invite.js "coveropen"): the cover turns over like
// a magazine page onto the letter. The letter: each section gets a folio line with its page number and turns in like a page;
// "In this issue" lists the sections that are there. Reduced motion and the editor preview: everything still and in place.
(function () {
  var body = document.body; if (!body.classList.contains("layout-mag")) return;
  var Q = new URLSearchParams(location.search), rec = Q.has("rec"), embed = body.classList.contains("embed");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, save = navigator.connection && navigator.connection.saveData;
  var lite = Q.has("lite") || !!save || (/Android/i.test(navigator.userAgent) && ((navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4));
  var en = document.documentElement.lang === "en", KH = /[\u1780-\u17FF]/;
  // letters as the eye sees them: a Khmer consonant with its marks stays one piece
  function graphemes(s) {
    if (window.Intl && Intl.Segmenter) { var out = []; for (var g of new Intl.Segmenter(en ? "en" : "km", { granularity: "grapheme" }).segment(s)) out.push(g.segment); return out; }
    return s.match(/[\u1780-\u17FF][\u17B4-\u17D3\u17DD]*(?:\u17D2[\u1780-\u17FF][\u17B4-\u17D3\u17DD]*)*|[\s\S]/g) || [];
  }
  function split(el, from) { var t = el.textContent, k = from || 0; el.textContent = ""; graphemes(t).forEach(function (g) { var s = document.createElement("span"); s.className = "mg-ch"; s.textContent = g; s.style.setProperty("--i", k++); el.appendChild(s); }); return k; }

  /* ============ the cover ============ */
  var cover = document.getElementById("cover");
  if (cover && cover.classList.contains("cover-mag")) setupCover();
  function setupCover() {
    var C = cover.classList, still = cover.querySelector(".mg-still"), vid = cover.querySelector(".mg-vid"), mast = cover.querySelector(".mg-mast"), pg = cover.querySelector(".mg-page");
    if (lite) C.add("mg-lite");
    var k = 0; [].forEach.call(mast.querySelectorAll(".mg-n,.mg-amp"), function (n) { k = split(n, k); });
    if (KH.test(mast.textContent)) mast.classList.add("kh");

    // ---- the masthead fills the width; two names that would be too small on one line go on two ----
    function fit() {
      var room = pg.clientWidth - 24, top = Math.min(pg.clientHeight * .15, 170); mast.classList.remove("rows"); mast.style.setProperty("--ms", "100px");
      // the row's real width (a centred row that is too wide spills out on both sides, which scrollWidth does not count)
      var kids = [].slice.call(mast.children), gap = parseFloat(getComputedStyle(mast).columnGap) || 0;
      var w = kids.reduce(function (t, e) { return t + e.getBoundingClientRect().width; }, 0) + gap * (kids.length - 1), s = Math.min(top, 100 * room / w * .97);
      if (s < Math.min(58, top) && mast.querySelectorAll(".mg-n").length > 1) {
        mast.classList.add("rows"); var wide = Math.max.apply(null, [].map.call(mast.querySelectorAll(".mg-n"), function (e) { return e.getBoundingClientRect().width; }));
        s = Math.min(top * .8, 100 * room / wide * .97, (pg.clientHeight * .27 - 30) / (mast.classList.contains("kh") ? 3.1 : 2.4));
      }
      mast.style.setProperty("--ms", Math.max(20, s).toFixed(1) + "px");
      // the cover lines start under the masthead (never over it), the sticker beside them
      var mb = mast.getBoundingClientRect().bottom - pg.getBoundingClientRect().top, H = pg.clientHeight, lines = cover.querySelector(".mg-lines"), foot = cover.querySelector(".mg-foot");
      var lt = Math.max(H * .44, mb + 18), room2 = H - foot.offsetHeight - 12 - lt;
      if (room2 < lines.offsetHeight) lt = Math.max(mb + 10, H - foot.offsetHeight - 12 - lines.offsetHeight);
      cover.style.setProperty("--lt", lt.toFixed(0) + "px"); var sk = cover.querySelector(".mg-sticker"); if (sk) cover.style.setProperty("--st", Math.max(mb + 14, lt + lines.offsetHeight - sk.offsetHeight * .6).toFixed(0) + "px"); // low on the right, clear of faces
      // the guest's name on its strip: one line, smaller when long
      var g = cover.querySelector(".mg-strip"), sg = g.querySelector("strong"); g.style.removeProperty("--gk"); var max = pg.clientWidth - 32 - 44;
      if (sg.scrollWidth > max) g.style.setProperty("--gk", Math.max(.55, max / sg.scrollWidth).toFixed(3));
    }
    fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { if (!C.contains("mg-go")) fit(); });
    addEventListener("load", function () { if (!C.contains("mg-go")) fit(); }, { once: true });
    var iw = innerWidth, ih = innerHeight; addEventListener("resize", function () { if ((innerWidth !== iw || Math.abs(innerHeight - ih) > 120) && !C.contains("mg-go")) { iw = innerWidth; ih = innerHeight; fit(); } });

    // ---- the clip: muted, shown once it really plays ----
    function novid() { C.add("mg-novid"); C.remove("mg-live"); }
    function tryPlay() { if (!vid || document.hidden) return; var p = vid.play(); if (p && p.catch) p.catch(function () { if (vid && !vid.currentTime) novid(); }); }
    if (vid) {
      if (save) { vid.removeAttribute("src"); vid.load(); vid.remove(); vid = null; novid(); }
      else {
        vid.muted = vid.defaultMuted = true; vid.addEventListener("playing", function () { C.add("mg-live"); C.remove("mg-novid"); }); vid.addEventListener("error", novid);
        tryPlay(); cover.addEventListener("pointerdown", tryPlay, { passive: true });
        document.addEventListener("visibilitychange", function () { if (!vid) return; if (document.hidden) vid.pause(); else tryPlay(); });
      }
    }

    // ---- the cover lines type themselves, one after another, with a blinking caret ----
    var typers = [];
    if (!reduce && !embed && !rec) [].forEach.call(cover.querySelectorAll(".mg-type"), function (el) {
      var nodes = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); for (var n; (n = w.nextNode());) nodes.push({ n: n, g: graphemes(n.nodeValue) });
      nodes.forEach(function (x) { x.n.nodeValue = ""; }); el.style.minHeight = "1em"; typers.push({ el: el, nodes: nodes });
    });
    function type(t, at) {
      setTimeout(function () {
        var caret = document.createElement("i"); caret.className = "mg-caret"; t.el.appendChild(caret); var i = 0, j = 0;
        (function step() {
          var x = t.nodes[i]; if (!x) { setTimeout(function () { caret.remove(); }, 500); return; }
          x.n.nodeValue += x.g[j++] || ""; if (j >= x.g.length) { i++; j = 0; } setTimeout(step, 34 + Math.random() * 40);
        })();
      }, at);
    }
    function start() {
      if (C.contains("mg-in")) return; C.add("mg-in"); var at = 900;
      typers.forEach(function (t) { type(t, at); at += Math.min(900, 120 + t.nodes.reduce(function (a, x) { return a + x.g.length; }, 0) * 50); });
    }
    if (still.complete && still.naturalWidth) setTimeout(start, 120); else { still.addEventListener("load", function () { setTimeout(start, 120); }); still.addEventListener("error", start); setTimeout(start, 1600); }

    cover.addEventListener("coveropen", function (e) {
      e.preventDefault(); var done = e.detail, over = false, root = document.documentElement;
      typers.forEach(function (t) { t.nodes.forEach(function (x) { x.n.nodeValue = x.g.join(""); }); }); C.add("mg-in");
      function end(ms) {
        if (over) return; over = true; root.style.overflow = "";
        if (!body.classList.contains("opened")) done(); C.add("mg-out");
        setTimeout(function () { if (vid) { vid.pause(); vid.removeAttribute("src"); vid.load(); vid = null; } cover.remove(); }, ms || 400);
      }
      cover.querySelector(".mg-skip").addEventListener("click", function (x) { x.stopPropagation(); end(); });
      if (reduce) { done(); return setTimeout(end, 300); }
      // the letter's first page lies whole under the cover from the first moment
      done(); root.style.overflow = "hidden"; var hv = document.querySelector(".mgh-big video"); if (hv) hv.play().catch(function () {});
      if (!pg.animate) { C.add("mg-go"); return end(700); }
      var turn = leaf();
      requestAnimationFrame(function () { requestAnimationFrame(function () { if (over) return; C.add("mg-go"); var ms = turn(); setTimeout(function () { end(150); }, ms); }); });
    });

    // ---- the cover as a sheet of paper: cut into upright strips, each hinged on the one before, so the page bends as it turns.
    // The outer edge is lifted first and leads, the side at the spine follows last. Returns the function that starts the turn. ----
    function leaf() {
      var front = pg.querySelector(".mg-front"), W = pg.clientWidth, H = pg.clientHeight, N = lite ? 6 : 10, MS = 2700, F = 40, P = 2200;
      // the photo and the clip as they are now, so nothing jumps
      var pic = document.createElement("canvas"), dpr = Math.min(lite ? 1 : 2, devicePixelRatio || 1), film = vid && C.contains("mg-live") && vid.readyState > 1, zoom = getComputedStyle(still).transform;
      if (film) {
        vid.pause(); pic.width = Math.round(W * dpr); pic.height = Math.round(H * dpr);
        var vw = vid.videoWidth, vh = vid.videoHeight, k = Math.max(W / vw, H / vh), o = getComputedStyle(vid).objectPosition.split(" ").map(parseFloat);
        try { pic.getContext("2d").drawImage(vid, (W - vw * k) * (o[0] / 100) * dpr, (H - vh * k) * (o[1] / 100) * dpr, vw * k * dpr, vh * k * dpr); } catch (x) { film = false; }
      }
      var base = front.cloneNode(true); [].forEach.call(base.querySelectorAll("video,.mg-flash,.mg-caret"), function (e) { e.remove(); }); [].forEach.call(base.querySelectorAll("[id]"), function (e) { e.removeAttribute("id"); });
      base.querySelector(".mg-still").style.transform = zoom; var a = front.querySelector(".mg-sticker"), b = base.querySelector(".mg-sticker"); if (a && b) b.style.transform = getComputedStyle(a).transform;
      base.classList.add("mg-copy"); base.style.width = W + "px"; base.style.height = H + "px";
      function el(c, p) { var e = document.createElement("i"); e.className = c; p.appendChild(e); return e; }
      var root = document.createElement("div"); root.className = "mg-leaf"; root.setAttribute("aria-hidden", "true"); root.inert = true;
      var cast = el("mg-cast", root), S = [], at = root, X = [0]; for (var i = 1; i <= N; i++) X.push(Math.round(W * i / N));
      for (i = 0; i < N; i++) {
        var s = el("mg-s", at), w = X[i + 1] - X[i], f = el("mg-sf", s), bk = el("mg-sb", s), c = base.cloneNode(true); s.style.left = (i ? X[i] - X[i - 1] : 0) + "px"; s.style.width = w + "px";
        f.style.width = bk.style.width = w + (i < N - 1 ? 1 : 0) + "px"; // one pixel over the next strip: no seams
        c.style.left = -X[i] + "px"; f.appendChild(c);
        if (film) { var cv = document.createElement("canvas"), cw = Math.round((w + 1) * dpr); cv.width = cw; cv.height = pic.height; cv.getContext("2d").drawImage(pic, X[i] * dpr, 0, cw, pic.height, 0, 0, cw, pic.height); cv.className = "mg-cut"; cv.style.left = X[i] + "px"; cv.style.width = w + 1 + "px"; c.querySelector(".mg-media").appendChild(cv); }
        bk.style.setProperty("--bx", -(W - X[i + 1]) + "px"); bk.style.setProperty("--bw", W + "px");
        S.push({ s: s, w: w, dl: el("mg-k l", f), dr: el("mg-k r", f), bl: el("mg-k l", bk), br: el("mg-k r", bk) }); at = s;
      }
      cover.insertBefore(root, pg.nextSibling);
      return function () {
        // every strip's own angle at each moment, 0 = lying on the letter, 180 = turned over
        function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }
        // The page is off the screen when its last bit has passed the spine: that is when the opening ends (returned, in ms).
        var ang = [], sh = [], shift = [], out = 1, left = pg.getBoundingClientRect().left; for (var n = 0; n <= F; n++) {
          var p = n ? .06 + .94 * n / F : 0, row = S.map(function (q, i) { return 180 * ease(p * 1.42 - .42 * (1 - Math.pow((i + .5) / N, .8))); }), x = 0, z = 0, far = 0; ang.push(row);
          row.forEach(function (d, i) { d *= Math.PI / 180; x += S[i].w * Math.cos(d); z += S[i].w * Math.sin(d); far = Math.max(far, x * P / (P - z)); }); x = x * P / (P - z);
          sh.push({ transform: "translate3d(" + x.toFixed(1) + "px,0,0)", opacity: (n ? Math.max(0, Math.min(1, z / W * 2.2)) * (x < 0 ? Math.max(0, 1 + x / W * 2) : 1) : 0).toFixed(3) });
          // a wide screen: the magazine stands in the middle; it moves out to the left while it turns, so the turned page never lies on the letter
          shift.push({ transform: "translate3d(" + (-left * ease(p * 1.9 - .1)).toFixed(1) + "px,0,0)" }); if (out === 1 && n && far < 2) out = n / F;
        }
        var opt = { duration: MS, fill: "both", easing: "linear", id: "mgo" };
        // the shade at both edges of a strip, so it runs evenly over the bend
        function edge(r, i) { return i <= 0 ? r[0] : i >= N ? r[N - 1] : (r[i - 1] + r[i]) / 2; }
        function shade(e, i, f) { e.animate(ang.map(function (r) { return { opacity: f(edge(r, i) * Math.PI / 180).toFixed(3) }; }), opt); }
        function dark(a) { return a > Math.PI / 2 ? .6 : .6 * Math.pow(Math.sin(a), 2.2); }
        function back(a) { return a < Math.PI / 2 ? .2 : .2 * Math.pow(Math.sin(a), 1.4); }
        S.forEach(function (q, i) {
          q.s.animate(ang.map(function (r) { return { transform: "rotateY(" + (-(r[i] - (i ? r[i - 1] : 0))).toFixed(2) + "deg)" }; }), opt);
          shade(q.dl, i, dark); shade(q.dr, i + 1, dark); shade(q.bl, i + 1, back); shade(q.br, i, back); // the back is seen mirrored
        });
        cast.animate(sh, opt); if (left > 1) root.animate(shift, opt); pg.style.visibility = "hidden";
        return Math.round(MS * out);
      };
    }
  }

  /* ============ the letter ============ */
  var main = document.querySelector("main.inv-card"); if (!main) return;
  if (!embed && !reduce) body.classList.add("mg-anim");
  var LAB = { couple: ["ប្រវត្តិរូប", "Profile"], date: ["កាលបរិច្ឆេទ", "The Date"], countdown: ["រាប់ថយក្រោយ", "Countdown"], schedule: ["កម្មវិធី", "Programme"], venue: ["ទីតាំង", "The Place"],
    gallery: ["រូបថត", "Portfolio"], video: ["វីដេអូ", "Film"], rsvp: ["ឆ្លើយតប", "RSVP"], gifts: ["ចំណងដៃ", "Gifts"], wishes: ["សារជូនពរ", "Letters"], contacts: ["ទំនាក់ទំនង", "Contacts"],
    parents: ["មាតាបិតា", "Families"], hosts: ["ម្ចាស់កម្មវិធី", "Hosts"], procession: ["ហែជំនូន", "Procession"], thanks: ["អរគុណ", "Thank you"] };
  var kmNum = function (n) { return String(n).replace(/\d/g, function (d) { return "០១២៣៤៥៦៧៨៩"[d]; }); };
  var pg = function (n) { var s = String(n).padStart(2, "0"); return en ? s : kmNum(s); };
  var toc = [], page = 2, side = 0;
  [].forEach.call(main.children, function (s) {
    if (s.tagName !== "SECTION" || s.classList.contains("hero")) return;
    var key = s.dataset.sec || (s.classList.contains("parents") ? "parents" : s.classList.contains("message") ? "message" : s.classList.contains("thanks") ? "thanks" : ""), lab = LAB[key];
    page += 2; if (side++ % 2) s.classList.add("mg-r");
    if (!lab) return;
    var sk = document.createElement("p"); sk.className = "mg-sk"; sk.innerHTML = "<b>" + pg(page) + "</b><span></span>"; sk.lastChild.textContent = en ? lab[1] : lab[0];
    s.insertBefore(sk, s.firstChild);
    var t = s.querySelector(".sec-title"); if (s.id && key !== "thanks") toc.push({ id: s.id, page: page, text: (t && (t.querySelector(".km,.en") || t).textContent.trim()) || (en ? lab[1] : lab[0]) });
  });
  [].forEach.call(main.querySelectorAll(".timeline .tl-item, .g-grid .g-item"), function (e, i, all) { var p = e.parentNode, k = [].indexOf.call(p.children, e); e.style.setProperty("--j", Math.min(8, k)); });
  var nav = main.querySelector("[data-mg-toc]");
  if (nav) {
    if (!toc.length) nav.remove();
    else {
      var ol = nav.querySelector("ol"); toc.slice(0, 8).forEach(function (x, i) {
        var li = document.createElement("li"); li.style.setProperty("--j", i);
        li.innerHTML = '<a href="#' + x.id + '"><b>' + pg(x.page) + "</b><span></span><i>p. " + pg(x.page) + "</i></a>"; li.querySelector("span").textContent = x.text; ol.appendChild(li);
      });
      ol.addEventListener("click", function (e) { var a = e.target.closest("a"); if (!a) return; var t = document.getElementById(a.getAttribute("href").slice(1)); if (!t) return; e.preventDefault(); t.classList.add("in"); t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); });
    }
  }
  var th = main.querySelector(".thanks"); if (th && !th.querySelector(".mg-end")) { var e = document.createElement("div"); e.className = "mg-end"; e.setAttribute("aria-hidden", "true"); e.innerHTML = '<i class="mg-bar"><b>K-INVITATION</b></i>'; th.appendChild(e); }

  // the names on the first spread: each on one line, smaller when long
  function fitNames() {
    var h = main.querySelector(".hero h1.names"); if (!h) return; h.style.fontSize = ""; var room = h.clientWidth, f = parseFloat(getComputedStyle(h).fontSize), wide = 0;
    [].forEach.call(h.querySelectorAll(".n"), function (n) { wide = Math.max(wide, n.scrollWidth); });
    if (wide > room) h.style.fontSize = Math.max(18, f * room / wide * .97).toFixed(1) + "px";
  }
  fitNames(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitNames);
  var lw = innerWidth; addEventListener("resize", function () { if (innerWidth !== lw) { lw = innerWidth; fitNames(); } });
})();
