// The owner's own look for each text of a wish letter and for its photo (owner 2026-12-22/23): size, up/down, alignment,
// space above and below, side padding, colour, shadow, ready-made styles; and the order of the letter's blocks (the photo
// can go above or below the texts, like a Flutter Column). One file for the server (views/invite/wish.ejs via
// src/wishletters.js) and the editor (public/js/wish-edit.js), so the page and the live preview always agree.
(function (root) {
  "use strict";
  var COLORS = { gold: "#d9a441", cream: "#fff3d6", white: "#ffffff", ink: "#2b1d14", maroon: "#8b1d2c", rose: "#c0587a", green: "#1f5e46", navy: "#1d2f5e", foil: "", leaf: "", bright: "", champagne: "", antique: "", royal: "", rosegold: "", silver: "", pearl: "" };
  // gold and metal lettering taken from the wedding designs (owner 2026-12-23: "add some gold text style from the wedding");
  // the slanted ones get a light that slowly runs across them
  var METAL = {
    foil: ["linear-gradient(180deg,#fff4c8 0%,#f0c86a 38%,#b07a1e 62%,#f6dc93 100%)"],
    leaf: ["linear-gradient(105deg,#7a4a14 0%,#b88330 18%,#e9c66e 34%,#c9963c 52%,#9c6720 70%,#d9ae55 100%)", 1], // Angkor gold leaf
    bright: ["linear-gradient(100deg,#f4c55a 0%,#ffe9ad 22%,#e9ad3c 42%,#fff6d4 50%,#e9ad3c 58%,#ffe49a 78%,#f0bd50 100%)", 1],
    champagne: ["linear-gradient(180deg,#fffbe6 8%,#ffe49a 42%,#eebf5c 62%,#ffeeb8 92%)"],
    antique: ["linear-gradient(180deg,#d29a34 0%,#a06a12 46%,#c08a32 62%,#7c4d0c 100%)"],
    royal: ["linear-gradient(100deg,#7a4e0e 0%,#b07f26 20%,#f0c95e 34%,#c08d30 47%,#83560f 62%,#dcae48 78%,#8f5f17 100%)", 1],
    rosegold: ["linear-gradient(100deg,#7f3f31 0%,#c07a66 20%,#f0b9a3 34%,#cf8c76 47%,#8a4a3a 62%,#e3a690 78%,#94523f 100%)", 1],
    silver: ["linear-gradient(100deg,#4d545e 0%,#8f97a2 20%,#dfe4ea 34%,#a3abb5 47%,#5b626c 62%,#c8cfd7 78%,#666d77 100%)", 1],
    pearl: ["linear-gradient(180deg,#ffffff 30%,#fbe7b6 100%)"],
  };
  var SHADOWS = { none: "none", soft: "0 1px 3px rgba(0,0,0,.45)", strong: "0 2px 3px rgba(0,0,0,.6),0 3px 10px rgba(0,0,0,.5)", glow: "0 0 3px rgba(255,255,255,.95),0 0 12px rgba(255,255,255,.8)", outline: "" };
  // ready-made styles: a colour and a shadow
  var PRESETS = [["leaf", "soft"], ["bright", "strong"], ["champagne", "strong"], ["antique", "glow"], ["royal", "soft"], ["rosegold", "soft"], ["silver", "strong"], ["pearl", "strong"], ["foil", "soft"], ["gold", "strong"], ["white", "glow"], ["cream", "strong"], ["white", "outline"], ["maroon", "none"], ["ink", "none"], ["navy", "glow"]];
  var ALIGN = { l: "left", c: "center", r: "right", j: "justify" };
  // the letter's blocks top to bottom (views/invite/wish.ejs), by their class
  var BLOCKS = ["hd", "ph", "hl", "tx", "div", "from"];
  var num = function (v, lo, hi, step) { var n = Number(v); if (v === "" || v == null || !isFinite(n)) return null; n = Math.round(n / step) * step; return Math.max(lo, Math.min(hi, +n.toFixed(2))); };
  function clean(v) {
    var o = {}; if (!v || typeof v !== "object") return o;
    var s = num(v.s, 0.3, 2.5, 0.05), y = num(v.y, -80, 80, 0.5), mt = num(v.mt, -20, 40, 0.5), mb = num(v.mb, -20, 40, 0.5), px = num(v.px, 0, 30, 0.5);
    if (s != null && s !== 1) o.s = s; if (y) o.y = y; if (mt != null) o.mt = mt; if (mb != null) o.mb = mb; if (px != null) o.px = px;
    if (Object.prototype.hasOwnProperty.call(ALIGN, v.a) && v.a !== "c") o.a = v.a;
    if (Object.prototype.hasOwnProperty.call(COLORS, v.c)) o.c = v.c;
    if (Object.prototype.hasOwnProperty.call(SHADOWS, v.sh)) o.sh = v.sh;
    return o;
  }
  function order(v) { return Array.isArray(v) && v.length === BLOCKS.length && BLOCKS.every(function (b) { return v.indexOf(b) >= 0; }) && v.join() !== BLOCKS.join() ? v.slice() : null; }
  function rule(sel, v) {
    var s = v.s || 1, u = function (n) { return "calc(var(--u)*" + +(n / s).toFixed(3) + ")"; }, r = [], all = sel + "," + sel + " *";
    if (s !== 1) r.push(sel + "{zoom:" + s + "}");
    if (v.y) r.push(sel + "{translate:0 " + u(v.y) + "}");
    if (v.a) r.push(sel + "{text-align:" + ALIGN[v.a] + "!important;align-self:stretch" + (v.a === "j" ? ";text-align-last:center" : "") + "}");
    if (v.mt != null) r.push(sel + "{margin-top:" + u(v.mt) + "!important}");
    if (v.mb != null) r.push(sel + "{margin-bottom:" + u(v.mb) + "!important}");
    if (v.px != null) r.push(sel + "{padding-left:" + u(v.px) + "!important;padding-right:" + u(v.px) + "!important}");
    var m = METAL[v.c];
    if (m) r.push(sel + "{background:" + m[0] + (m[1] ? " 0 0/240% 100%" : "") + "!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important;-webkit-text-fill-color:transparent!important" + (m[1] ? ";animation:wlSheen 6s ease-in-out infinite alternate!important" : "") + "}" + sel + " *{background:none!important;color:inherit!important;-webkit-text-fill-color:inherit!important}");
    else if (v.c) r.push(all + "{color:" + COLORS[v.c] + "!important;-webkit-text-fill-color:" + COLORS[v.c] + "!important;background:none!important}");
    if (v.sh === "outline") r.push(all + "{text-shadow:none!important;-webkit-text-stroke:max(1px,calc(var(--u)*.3)) #4a2f0c;paint-order:stroke fill}");
    else if (v.sh === "none" && m) r.push(sel + "{filter:none!important}" + all + "{text-shadow:none!important}");
    else if (v.sh === "none") r.push(all + "{text-shadow:none!important;filter:none!important}");
    else if (v.sh && m) r.push(sel + "{filter:drop-shadow(" + (v.sh === "glow" ? "0 0 4px rgba(255,255,255,.9)" : v.sh === "strong" ? "0 2px 3px rgba(0,0,0,.65)" : "0 1px 2px rgba(0,0,0,.45)") + ")!important}");
    else if (v.sh) r.push(all + "{text-shadow:" + SHADOWS[v.sh] + "!important}");
    return r.join("");
  }
  // all of it as CSS: looks = { part: look, photo: look }, ord = the blocks' order
  function css(looks, ord) {
    var out = [];
    Object.keys(looks || {}).forEach(function (p) {
      if (!/^[a-z]+$/.test(p)) return; var v = clean(looks[p]); if (!Object.keys(v).length) return;
      if (p === "headline") out.push(rule(".wl .wl-hl .wl-num.hny", { s: v.s, y: v.y, mt: v.mt, mb: v.mb })); // the New Year title as a picture
      out.push(rule(p === "photo" ? ".wl .wl-body>.wl-ph" : p === "div" ? ".wl .wl-body>.wl-div" : '.wl [data-p="' + p + '"]', v));
    });
    if (out.join("").indexOf("wlSheen") >= 0) out.push("@keyframes wlSheen{to{background-position:100% 0}}@media(prefers-reduced-motion:reduce){.wl [data-p]{animation:none!important}}");
    var o = order(ord); if (o) out.push(o.map(function (b, i) { return ".wl .wl-body>.wl-" + b + "{order:" + i + "}"; }).join(""));
    return out.join("");
  }
  var api = { METAL: METAL, COLORS: COLORS, SHADOWS: SHADOWS, PRESETS: PRESETS, ALIGN: ALIGN, BLOCKS: BLOCKS, clean: clean, order: order, css: css };
  if (typeof module === "object" && module.exports) module.exports = api; else root.WishLook = api;
})(this);
