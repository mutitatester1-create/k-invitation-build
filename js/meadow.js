// SPRING MEADOW (views/invite/meadow-cover.ejs, meadow-hero.ejs, public/css/tpl-meadow.css): the opening, and the grass, stems and petals
// of the letter.
//   opening (invite.js "coveropen"): m-go a gust of wind runs over the field (stems and grass bow, a burst of petals, the words and the button
//   go), m-glide the camera glides forward over the rows toward the windmill, then the letter rises out of the flowers over the field.
(function () {
  var B = document.body; if (!B.classList.contains("layout-meadow")) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, Q = new URLSearchParams(location.search), rec = Q.has("rec"), embed = B.classList.contains("embed");
  if (/Android/i.test(navigator.userAgent) && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4)) B.classList.add("md-lite");
  var cover = document.getElementById("cover"), main = document.querySelector("main.inv-card");
  var pets = document.querySelector(".mh-sky[data-p]"), PET = pets ? pets.getAttribute("data-p").split(" ").filter(Boolean) : [], FLY = pets ? pets.getAttribute("data-f") : "";

  // ---- the words take the sky above the horizon: large, but a name is never broken and nothing goes far into the field ----
  function fit() {
    var w = cover && cover.querySelector(".md-words"), g = cover && cover.querySelector(".md-guest"); if (!w) return;
    var names = [].slice.call(w.querySelectorAll(".c-names>span")), k = 1; w.style.setProperty("--k", 1); w.style.setProperty("--ks", 1);
    var bad = function () { var h = 0; [].forEach.call(w.children, function (c) { var m = getComputedStyle(c); h += c.offsetHeight + parseFloat(m.marginTop) + parseFloat(m.marginBottom); }); var s = getComputedStyle(w);
      return h > w.clientHeight - parseFloat(s.paddingTop) || names.some(function (n) { return n.scrollWidth > w.clientWidth - 24; }); };
    while (bad() && k > .25) { k -= .04; w.style.setProperty("--k", k.toFixed(2)); w.style.setProperty("--ks", Math.max(.84, k).toFixed(2)); }
    // the windmill steps aside (further right, then smaller) when a long name would run over it
    var mill = cover.querySelector(".md-mill"), words = [].slice.call(w.children);
    if (mill) { mill.style.removeProperty("--mo"); mill.style.removeProperty("--ms");
      var hit = function () { var m = mill.getBoundingClientRect(); return words.some(function (c) { var q = document.createRange(); q.selectNodeContents(c); return [].some.call(q.getClientRects(), function (r) { return r.width > 2 && r.right > m.left + 4 && r.left < m.right - 4 && r.bottom > m.top + 4 && r.top < m.bottom - 4; }); }); };
      for (var o = 0; hit() && o < 9; o++) { if (o < 5) mill.style.setProperty("--mo", (o + 1) * 3 + "%"); else mill.style.setProperty("--ms", (1 - (o - 4) * .14).toFixed(2)); } }
    var s = g.querySelector("strong"), box = g.firstElementChild; s.style.fontSize = ""; var fs = parseFloat(getComputedStyle(s).fontSize), n = 0;
    while ((s.offsetHeight + s.previousElementSibling.offsetHeight > box.clientHeight * .96 || s.scrollWidth > s.clientWidth + 1) && fs > 9 && n++ < 30) { fs *= .95; s.style.fontSize = fs + "px"; }
  }
  // a burst of petals carried off by the gust
  function burst(n) {
    var air = cover.querySelector(".md-air"); if (!air || !PET.length) return;
    for (var i = 0; i < n; i++) { var p = document.createElement("img"); p.className = "md-burst"; p.alt = ""; p.src = PET[i % PET.length];
      var y = 55 + Math.random() * 40; p.style.cssText = "--s:" + (.7 + Math.random() * .7).toFixed(2) + ";--x0:" + (-8 + Math.random() * 40).toFixed(1) + "cqw;--y0:" + y.toFixed(1) + "cqh;--x1:" + (70 + Math.random() * 50).toFixed(1) + "cqw;--y1:" + (y - 30 - Math.random() * 40).toFixed(1) + "cqh;--rot:" + Math.round(200 + Math.random() * 500) + "deg;--t:" + (1.6 + Math.random() * 1.3).toFixed(2) + "s;--w:" + (Math.random() * .5).toFixed(2) + "s";
      air.appendChild(p); }
  }
  if (cover && cover.classList.contains("cover-meadow")) {
    fit(); addEventListener("load", fit); addEventListener("resize", fit); if (document.fonts) { document.fonts.ready.then(function () { setTimeout(fit, 30); }); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { setTimeout(fit, 30); }); }
    cover.addEventListener("coveropen", function (e) {
      e.preventDefault();
      var show = e.detail, C = cover.classList, over = false, timers = [];
      function at(f, ms) { timers.push(setTimeout(f, ms)); }
      function end(ms) { setTimeout(function () { cover.remove(); if (main) main.classList.remove("md-rise"); }, ms); }
      function calm() { if (over) return; over = true; timers.forEach(clearTimeout); C.add("m-out", "m-calm"); show(); end(750); }
      function rise() { if (over) return; over = true; if (main) main.classList.add("md-rise"); show(); end(1700); }
      cover.querySelector(".md-skip").addEventListener("click", function (x) { x.stopPropagation(); calm(); });
      if (reduce || rec) { C.add("m-go"); return at(calm, rec ? 2400 : 900); }
      C.add("m-go"); burst(B.classList.contains("md-lite") ? 10 : 22);
      at(function () { C.add("m-glide"); }, 450);
      at(rise, 2500);
    });
  }

  // ---- the letter ----
  if (!main) return;
  var still = reduce || rec || embed || !("IntersectionObserver" in window);
  if (still) B.classList.add("md-still");
  var fl = [].slice.call(document.querySelectorAll(".mh-grass .md-st img")).map(function (i) { return i.getAttribute("src"); }),
    ars = [].slice.call(document.querySelectorAll(".mh-grass .md-st")).map(function (b) { return b.style.getPropertyValue("--ar"); });
  function stem(j, x, h, r, i) { return '<b class="md-st" style="--x:' + x + ";--hh:" + h + ";--r:" + r + "deg;--i:" + i + ";--ar:" + (ars[j % ars.length] || .22) + '"><img src="' + fl[j % fl.length] + '" alt=""></b>'; }
  // grass edges with stems at the foot of these sections: [stems: flower, place %, height px, lean]
  var edges = { message: [[0, 6, 118, -3], [1, 13, 86, 2], [2, 91, 104, 3]], date: [[3, 8, 92, 2], [0, 88, 124, -2], [1, 95, 90, 4]],
    venue: [[2, 5, 110, -2], [3, 93, 96, 3]], rsvp: [[1, 7, 96, -3], [0, 90, 120, 2]], thanks: [[0, 4, 124, -4], [1, 11, 94, 2], [2, 18, 76, -1], [3, 82, 80, 2], [0, 89, 110, -2], [1, 96, 128, 4]] };
  if (fl.length) Object.keys(edges).forEach(function (c) {
    var s = main.querySelector("section." + (c === "date" ? "datecal" : c)); if (!s) return;
    var e = document.createElement("div"); e.className = "md-edge"; e.setAttribute("aria-hidden", "true");
    e.innerHTML = edges[c].map(function (f, i) { return stem(f[0], f[1], f[2], f[3], i); }).join("") + '<i class="md-grass g1"></i><i class="md-grass g2"></i>';
    s.classList.add("md-has-edge"); s.appendChild(e);
  });
  // petals and now and then a butterfly over the letter, after the opening
  if (still || !PET.length) return;
  function drift() {
    if (document.querySelector(".md-drift")) return;
    var src = PET, d = document.createElement("div"); d.className = "md-drift"; d.setAttribute("aria-hidden", "true");
    var h = "", lite = B.classList.contains("md-lite"), n = lite ? 3 : 6;
    for (var i = 0; i < n; i++) h += '<img class="md-pt" src="' + src[i % src.length] + '" alt="" style="--i:' + i + ";--y:" + [8, 30, 52, 18, 44, 66][i] + ";--d:" + [19, 23, 21, 26, 22, 24][i] + "s;--s:" + [1, .8, .9, .7, 1, .75][i] + '">';
    if (FLY && !lite) h += '<b class="md-fly f1" style="animation-duration:38s"><i><img class="w" src="' + FLY + '" alt=""></i></b>';
    d.innerHTML = h; B.appendChild(d);
  }
  if (cover) cover.addEventListener("coveropen", function () { setTimeout(drift, 3200); }); else drift();
})();
