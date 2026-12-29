// The owner's look for the title and the names (preview > pencil on a text; owner 2026-12-29): a colour or a ready-made gold / metal
// effect, and a shadow. One file for the server (src/invite.js) and the editor (public/js/home-parts.js), so page and live preview agree.
(function (root) {
  "use strict";
  var W = typeof module === "object" && module.exports ? require("./wish-look.js") : root.WishLook;
  var COLORS = ["ink", "white", "cream", "gold", "maroon", "rose", "green", "navy"], EFFECTS = [["foil", "soft"], ["leaf", "soft"], ["bright", "soft"], ["champagne", "strong"], ["antique", "none"], ["royal", "soft"], ["rosegold", "soft"], ["silver", "soft"], ["pearl", "strong"], ["white", "glow"], ["white", "outline"], ["gold", "strong"]];
  // where the texts stand: the title and the names, on the cover and in the letter
  var SEL = {
    title: ["#s-home .headline", ".nk-title", ".cover .c-headline", ".cover .cl-title", ".cover .bp-h", ".cover .tb-head", ".cover .mg-type"],
    names: ["#s-home .names .n", ".nk-names .nk-n", ".nk-script .nk-n", ".nb-couple .nb-n", ".cover .c-names>span", ".cover .cs-n"],
  };
  var ARC = SEL.title.map(function (x) { return [".tg-arc", ".gd-arc.on"].map(function (c) { return ".inv.inv.inv " + x + c + ",.inv.inv.inv " + x + c + " .km:not(.g)"; }).join(","); }).join(",");
  function clean(v) {
    var o = {}; if (!v || typeof v !== "object") return o;
    if (Object.prototype.hasOwnProperty.call(W.COLORS, v.c)) o.c = v.c; if (o.c && Object.prototype.hasOwnProperty.call(W.SHADOWS, v.sh)) o.sh = v.sh; return o;
  }
  // the colours of an effect, top to bottom, for titles drawn as a curved picture (SVG)
  function stops(c) { var m = W.METAL[c]; return m ? m[0].match(/#[0-9a-f]{3,6}/gi) : W.COLORS[c] ? [W.COLORS[c], W.COLORS[c]] : null; }
  function css(k, look) {
    var v = clean(look); if (!v.c) return "";
    var s = SEL[k].map(function (x) { return ".inv.inv.inv " + x; }), all = s.map(function (x) { return x + "," + x + " *:not(small):not(small *)"; }).join(","), m = W.METAL[v.c], r;
    var fx = "animation:none!important;-webkit-text-stroke:0!important;";
    // letters bent one by one (.arc-c) and marks set by hand carry the colour themselves: every letter gets the effect
    if (m) r = all + "{" + fx + "background:" + m[0] + "!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;filter:none!important}";
    else r = all + "{" + fx + "background:none!important;color:" + W.COLORS[v.c] + "!important;-webkit-text-fill-color:" + W.COLORS[v.c] + "!important;filter:none!important;text-shadow:" + (v.sh && v.sh !== "outline" ? W.SHADOWS[v.sh] : "none") + "!important}";
    // a title bent on an arch has a box for each letter: the gold goes on the letters only. On the title too, Chrome painted all of it once more in a heap at the left end
    if (m && k === "title") r += ARC + "{background:none!important}";
    r += s.map(function (x) { return x + " small"; }).join(",") + "{-webkit-text-fill-color:currentcolor!important}"; // the little label over a name keeps its own colour
    if (v.sh === "outline") r += all + "{-webkit-text-stroke:1.4px #4a2f0c!important;paint-order:stroke fill}";
    if (m && v.sh && v.sh !== "none") r += s.join(",") + "{filter:drop-shadow(" + (v.sh === "glow" ? "0 0 4px rgba(255,255,255,.9)" : v.sh === "strong" ? "0 2px 3px rgba(0,0,0,.6)" : "0 1px 2px rgba(0,0,0,.4)") + ")!important}";
    return r;
  }
  // the title's own font and size (the names' are written in views/invite/page.ejs)
  function titleCss(d) {
    var r = "", f = function (v) { return /^[A-Za-z0-9 ]{2,40}$/.test(v || "") ? v : ""; }, k = f(d.head_font_km), e = f(d.head_font_en), z = Math.max(60, Math.min(160, Number(d.head_size) || 100)), s = SEL.title.concat(".nb-title text").map(function (x) { return ".inv.inv.inv " + x; }), all = s.map(function (x) { return x + "," + x + " *"; }).join(",");
    if (k || e) r += all + "{font-family:" + (e ? "'" + e + "'," : "") + (k ? "'" + k + "'," : "") + "var(--fk)!important}";
    if (z !== 100) r += s.join(",") + "{zoom:" + (z / 100).toFixed(2) + "}.inv.inv.inv .nb-title{scale:" + (z / 100).toFixed(2) + "}";
    return r;
  }
  var api = { clean: clean, css: css, titleCss: titleCss, stops: stops, COLORS: COLORS, EFFECTS: EFFECTS, ARC: ARC, METAL: W.METAL, HEX: W.COLORS, SEL: SEL };
  if (typeof module === "object" && module.exports) module.exports = api; else root.TextLook = api;
})(this);
