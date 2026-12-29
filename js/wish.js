// One-page wish letter (views/invite/wish.ejs): the wish's text grows or shrinks until the letter fills the screen without
// scrolling, and the song starts by itself or at the first tap.
(function () {
  var stage = document.querySelector(".wl-stage"), body = document.getElementById("wlBody");
  var set = function (k, v) { stage.style.setProperty(k, v); };
  function over() { return [].some.call(body.children, function (e) { return e.offsetTop + e.offsetHeight > body.clientHeight + 1 || e.offsetTop < -1; }); }
  // a name or heading that is only a little too long for one line is written smaller instead of broken in two
  function line(e) {
    e.style.removeProperty("--n"); e.style.whiteSpace = /\n/.test(e.textContent.trim()) ? "pre" : "nowrap"; e.style.display = "inline-block"; // the owner's own line breaks (Enter) stay
    var own = function () { var c = getComputedStyle(e); return parseFloat(c.paddingLeft) + parseFloat(c.paddingRight); }; // room for the marks, not words
    var z = parseFloat(getComputedStyle(e).zoom) || 1; // the owner's own size (wish-edit.js): scrollWidth is before it
    for (var n = 1; n > .68 && (e.scrollWidth - own()) * z > e.parentNode.clientWidth - parseFloat(getComputedStyle(e.parentNode).paddingLeft) * 2 + 1; n -= .04) e.style.setProperty("--n", (n - .04).toFixed(2));
    if (n <= .68) { e.style.removeProperty("--n"); e.style.whiteSpace = e.style.display = ""; }
  }
  function fit() {
    var lines = function () { [".wl-name", ".wl-hl h2", ".wl-from b"].forEach(function (q) {
      var e = body.querySelector(q); line(e);
      if (q === ".wl-name") set("--fs", (parseFloat(getComputedStyle(e).fontSize) * .74).toFixed(1) + "px"); // the sender's name stays smaller than the recipient's
    }); };
    stage.classList.remove("tight"); lines();
    // first a big photo and big words, then both smaller with closer lines, at last less scenery and very small words (a long wish)
    var k, pm, ok = false, bare = document.body.matches(".no-photo:not(.wl-own)"); // no photo: its room goes to the words
    [[1.85, 62, 41, bare ? 1.6 : 1.2, .95], [1.68, 48, 28, 1, .82]].forEach(function (st) {
      if (!ok) set("--lh", st[0]);
      for (pm = st[1]; pm >= st[2] && !ok; pm -= 7) { set("--pm", pm); for (k = st[3]; k >= st[4] - .001; k -= .05) { set("--k", k.toFixed(2)); if ((ok = !over())) break; } }
    });
    if (!ok) { stage.classList.add("tight"); set("--pm", 26); set("--lh", 1.65); lines(); }
    for (k = 1.2; k > .4 && !ok; k -= .03) { set("--k", k.toFixed(2)); ok = !over(); }
    document.documentElement.setAttribute("data-fit", ok ? "ok" : "over");
  }
  window.wlFit = fit; fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  addEventListener("load", fit); addEventListener("resize", fit);
  // the moving year starts when its pictures are here; until then (or without them) the still one stays
  var film = document.querySelector(".wl-num:not([hidden]) .wl-live img"); if (film && !document.body.classList.contains("still")) film.decode().then(function () { film.parentNode.parentNode.classList.add("on"); }, function () {});
  // the letter beside the wish: a tap shows it as big as the screen, another tap bigger still, to read it
  var dc = document.getElementById("wlDoc"), pic = dc && dc.querySelector("img"); if (pic && !document.getElementById("wlEdit") && !document.body.classList.contains("still")) {
    pic.style.cursor = "zoom-in"; pic.addEventListener("click", function () {
      var z = document.createElement("div"), i = new Image(), x = document.createElement("button"); z.className = "wl-zoom"; i.src = pic.currentSrc || pic.src; i.alt = pic.alt; x.type = "button"; x.className = "wl-zx"; x.textContent = "\u00d7"; x.setAttribute("aria-label", "Close"); z.append(i, x); document.body.append(z); x.focus();
      var shut = function () { z.remove(); removeEventListener("keydown", esc); }, esc = function (e) { if (e.key === "Escape") shut(); }; addEventListener("keydown", esc); x.onclick = shut;
      z.onclick = function (e) { if (e.target === z) shut(); }; i.onclick = function (e) { var r = i.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height, big = z.classList.toggle("big"); if (big) { z.scrollLeft = i.offsetWidth * px - innerWidth / 2; z.scrollTop = i.offsetHeight * py - innerHeight / 2; } };
    });
  }
  var a = document.getElementById("music"), b = document.getElementById("musicBtn"), off = false; if (!a || !b) return;
  if (new URLSearchParams(location.search).get("embed") === "1") { b.hidden = true; return; }
  var play = function () { if (off || !a.paused) return; a.play().catch(function () {}); };
  a.addEventListener("play", function () { b.classList.add("playing"); }); a.addEventListener("pause", function () { b.classList.remove("playing"); });
  b.addEventListener("click", function (e) { e.stopPropagation(); if (a.paused) { off = false; play(); } else { off = true; a.pause(); } });
  ["pointerup", "keydown"].forEach(function (t) { addEventListener(t, function (e) { if (!(e.target.closest && e.target.closest("#musicBtn"))) play(); }, { passive: true }); }); play();
})();
