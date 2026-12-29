// ROMDOUL JOURNAL (views/invite/romdoul-*.ejs, public/css/tpl-romdoul.css).
// Opening (invite.js "coveropen"): the tissue is cut into strips hinged one under the other, each bends a little (the bottom ones first), so
//   the sheet curls up and leaves over the top. Under it body.rj-draw inks the pencil sketch from the cut end of the twig outward,
//   lets the watercolour soak in and opens the flowers one after another (delays in the CSS). body.rj-full = the finished page.
//   A weak Android phone lifts the sheet in one piece; reduced motion and the recorder (?rec) only fade it. Skip ends it at any time.
// Letter: sprigs, studies and the pressed specimen between the sections; the drawn ones colour in as the guest scrolls.
(function () {
  "use strict";
  var B = document.body; if (!B.classList.contains("layout-romdoul")) return;
  var Q = new URLSearchParams(location.search), nav = navigator, android = /Android/i.test(nav.userAgent), rec = Q.has("rec"), embed = B.classList.contains("embed");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var low = !!(nav.connection && nav.connection.saveData) || (android && ((nav.deviceMemory && nav.deviceMemory <= 3) || nav.hardwareConcurrency <= 4));
  if (low) B.classList.add("rj-low");
  var plate = document.querySelector(".rj-plate"), cover = document.getElementById("cover"), V = B.dataset.rj || 1;

  if (cover && cover.classList.contains("cover-romdoul")) cover.addEventListener("coveropen", function (e) {
    e.preventDefault();
    var done = e.detail, over = false, timers = [], C = cover.classList;
    function at(f, ms) { timers.push(setTimeout(f, ms)); }
    function finish() { if (over) return; over = true; timers.forEach(clearTimeout); B.classList.add("rj-full"); C.add("rj-gone"); done(); setTimeout(function () { cover.remove(); }, 500); }
    cover.querySelector(".rj-skip").addEventListener("click", function (x) { x.stopPropagation(); finish(); });
    C.add("rj-go");
    if (reduce || rec) { B.classList.add("rj-full"); C.add("rj-fade"); return at(finish, 1100); }
    // the drawing starts when its pictures are there (they load with the page), at the latest after 2.5 s
    var pics = [].map.call(plate ? plate.querySelectorAll("img") : [], function (i) { return i.decode ? i.decode().catch(function () {}) : null; }), began = false;
    if (low) at(function () { C.add("rj-lift"); }, 60); else curl(cover.querySelector(".rj-sheet"), function () { C.add("rj-curl"); });
    function draw() { if (began || over) return; began = true; at(function () { B.classList.add("rj-draw"); }, 650); at(finish, 6400); }
    Promise.all(pics).then(draw); at(draw, 2500);
  });
  function curl(sheet, go) {
    var N = 16, H = sheet.offsetHeight, W = sheet.offsetWidth, h = Math.ceil(H / N), box = document.createElement("div"), into = box; box.className = "rj-curlbox";
    for (var i = 0; i < N; i++) {
      var s = document.createElement("div"), f = document.createElement("div"), c = sheet.cloneNode(true), sh = document.createElement("i");
      s.className = "rj-st"; s.style.cssText = "height:" + h + "px;top:" + (i ? h : 0) + "px;--k:" + (N - 1 - i); f.className = "rj-fc"; sh.className = "rj-sh";
      [].forEach.call(c.querySelectorAll("[id]"), function (x) { x.removeAttribute("id"); });
      c.style.cssText = "position:absolute;inset:auto;left:0;top:" + (-i * h) + "px;width:" + W + "px;height:" + H + "px"; c.setAttribute("aria-hidden", "true");
      f.appendChild(c); f.appendChild(sh); s.appendChild(f); into.appendChild(s); into = s;
    }
    sheet.parentNode.insertBefore(box, sheet);
    requestAnimationFrame(function () { requestAnimationFrame(function () { sheet.style.visibility = "hidden"; go(); }); });
  }

  // ---- between the sections ----
  var main = document.querySelector("main.inv-card"); if (!main) return;
  function pic(n, c) { var i = new Image(); i.alt = ""; i.loading = "lazy"; i.decoding = "async"; i.className = c || ""; i.src = "/img/romdoul/" + n + ".webp?v=" + V; return i; }
  function box(c) { var b = document.createElement("div"); b.className = "rj-between " + c; b.setAttribute("aria-hidden", "true"); return b; }
  function after(sel, b) { var s = main.querySelector(":scope>" + sel); if (s && s.nextElementSibling) { s.after(b); return true; } }
  var ink = [];
  function drawn(n) { var b = box(n), f = document.createElement("div"); f.className = "rj-dr"; f.appendChild(pic(n + "-ink", "l")); f.appendChild(pic(n, "w")); b.appendChild(f); return b; }
  var sp = drawn("sprig"), st = drawn("studies"), pr = box("pressed"), pf = document.createElement("div");
  if (after(".message", sp) || after(".parents", sp)) ink.push(sp);
  if (after(".schedule", st)) ink.push(st);
  pf.className = "rj-spec"; pf.appendChild(pic("pressed", "sp")); ["a", "b", "c"].forEach(function (k) { var t = document.createElement("i"); t.className = "rj-tape " + k; pf.appendChild(t); }); pr.appendChild(pf); after(".gallery", pr);
  // the programme: a stem with one leaf at every entry, left and right in turn, that colours in when the guest gets to it
  var leaves = [].map.call(main.querySelectorAll(".timeline .tl-item"), function (li, k) {
    var l = document.createElement("span"), n = k % 3 === 2 ? "leaf-b" : "leaf-a"; l.className = "rj-leaf " + (k % 2 ? "r" : "l") + (k % 3 === 2 ? " b" : ""); l.setAttribute("aria-hidden", "true"); l.appendChild(pic(n + "-ink", "l")); l.appendChild(pic(n, "w")); li.appendChild(l); return l;
  });
  var items = ink.concat(leaves).map(function (b) { return { b: b, w: b.querySelector(".w"), leaf: leaves.indexOf(b) >= 0, p: 0 }; });
  if (reduce || rec || embed || !("IntersectionObserver" in window)) { items.forEach(function (o) { o.w.style.opacity = 1; }); pr.classList.add("on"); if (plate) plate.classList.add("rest"); return; }
  var live = new Set(), tick = 0, of = new Map(); items.forEach(function (o) { of.set(o.b, o); });
  function paint() { tick = 0; var H = innerHeight; live.forEach(function (o) { var r = o.b.getBoundingClientRect(), p = Math.min(1, (H * .9 - r.top) / (H * (o.leaf ? .22 : .4))); if (p > o.p) { o.p = p; o.w.style.opacity = p.toFixed(3); } }); }
  function ask() { if (live.size && !tick) tick = requestAnimationFrame(paint); }
  var io = new IntersectionObserver(function (es) { es.forEach(function (x) { var o = of.get(x.target); if (o) { if (x.isIntersecting) live.add(o); else live.delete(o); } else if (x.isIntersecting) x.target.classList.add("on"); }); ask(); }, { rootMargin: "0px 0px -6% 0px" });
  items.forEach(function (o) { io.observe(o.b); }); io.observe(pr);
  if (plate) new IntersectionObserver(function (es) { plate.classList.toggle("rest", !es[0].isIntersecting); }).observe(plate); // the breeze stops off the screen
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
})();
