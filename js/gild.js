// GILD templates only (parts.gild, body.gild-on; public/css/tpl-gild.css): a framed border fixed to the screen edges,
// drawn as SVG at the screen's size (corners cut at 45°, so they never stretch), with gold light running along the gold
// line in both directions and soft flares pulsing in the corners. Redrawn on resize.
(function () {
  var body = document.body;
  if (!body.classList.contains("gild-on")) return;
  var host = document.getElementById("gildFrame");
  if (!host) return;
  var NS = "http://www.w3.org/2000/svg";
  function el(name, attrs, parent) { var e = document.createElementNS(NS, name); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  // an octagon (a rectangle with 45° cut corners) inset by i, corner cut c
  function oct(w, h, i, c) {
    return "M" + (i + c) + " " + i + "H" + (w - i - c) + "L" + (w - i) + " " + (i + c) + "V" + (h - i - c) + "L" + (w - i - c) + " " + (h - i) +
      "H" + (i + c) + "L" + i + " " + (h - i - c) + "V" + (i + c) + "Z";
  }
  function draw() {
    var w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight, s = Math.min(w, 700);
    var band = Math.round(Math.max(14, Math.min(26, s * 0.045))), cut = Math.round(band * 2.3), line = band + 5;
    host.innerHTML = "";
    var svg = el("svg", { width: w, height: h, viewBox: "0 0 " + w + " " + h, "aria-hidden": "true" }, host);
    var defs = el("defs", {}, svg);
    // band: wine red with a fine diamond pattern
    var pat = el("pattern", { id: "gfPat", width: 10, height: 10, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    el("rect", { width: 10, height: 10, class: "gf-bandfill" }, pat);
    el("rect", { width: 1.2, height: 10, fill: "rgba(255,215,140,.16)" }, pat);
    var gold = el("linearGradient", { id: "gfGold", x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
    [["0", "#8a5a1a"], [".25", "#f3d27c"], [".5", "#fff3c8"], [".75", "#e2ad45"], ["1", "#8a5a1a"]].forEach(function (st) { el("stop", { offset: st[0], "stop-color": st[1] }, gold); });
    var glow = el("filter", { id: "gfGlow", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
    el("feGaussianBlur", { stdDeviation: 2.4 }, glow);
    // the band itself (outer octagon minus inner octagon) and its gold edges
    el("path", { d: oct(w, h, 0, cut + 4) + oct(w, h, band, cut), "fill-rule": "evenodd", fill: "url(#gfPat)" }, svg);
    el("path", { d: oct(w, h, band, cut), fill: "none", stroke: "url(#gfGold)", "stroke-width": 2.2 }, svg);
    el("path", { d: oct(w, h, 3, cut + 3), fill: "none", stroke: "url(#gfGold)", "stroke-width": 1.4, opacity: .9 }, svg);
    // dotted gold line inside the band (the light runs along it)
    var d = oct(w, h, line, cut - 1);
    el("path", { d: d, fill: "none", stroke: "#e9c46f", "stroke-width": 1.6, "stroke-dasharray": "0.1 5.5", "stroke-linecap": "round", opacity: .85 }, svg);
    // running light: two bright dashes, one each way, blurred for a glow
    var len = 2 * (w + h) - 8 * line;
    [["gf-run", 1], ["gf-run gf-run-b", -1]].forEach(function (r) {
      el("path", { class: r[0], d: d, fill: "none", stroke: "#fff6d8", "stroke-width": 3.2, "stroke-linecap": "round", filter: "url(#gfGlow)",
        "stroke-dasharray": Math.round(len * 0.07) + " " + Math.round(len * 0.93), style: "--gf-len:" + Math.round(len * r[1]) + "px" }, svg);
    });
    // corner flares
    [[line + cut * .35, line + cut * .35], [w - line - cut * .35, line + cut * .35], [line + cut * .35, h - line - cut * .35], [w - line - cut * .35, h - line - cut * .35]].forEach(function (p, i) {
      el("circle", { class: "gf-flare", cx: p[0], cy: p[1], r: cut * .9, fill: "url(#gfFlare)", style: "animation-delay:" + (-i * 3.1) + "s" }, svg);
    });
    var fl = el("radialGradient", { id: "gfFlare" }, defs);
    el("stop", { offset: "0", "stop-color": "#fffae8", "stop-opacity": ".95" }, fl);
    el("stop", { offset: ".35", "stop-color": "#f3cf7a", "stop-opacity": ".45" }, fl);
    el("stop", { offset: "1", "stop-color": "#f3cf7a", "stop-opacity": "0" }, fl);
    var cs = Math.round(cut * 2.6), img = host.dataset.corner;
    if (img) [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]].forEach(function (c) {
      el("image", { href: img, width: cs, height: cs, x: 0, y: 0, class: "gf-corner", transform: "translate(" + c[0] + " " + c[1] + ") scale(" + c[2] + " " + c[3] + ") translate(" + (band - 4) + " " + (band - 4) + ")" }, svg);
    });
    document.documentElement.style.setProperty("--gild-inset", (band + 6) + "px");
  }
  draw();
  var t = 0; addEventListener("resize", function () { clearTimeout(t); t = setTimeout(draw, 120); });
})();
