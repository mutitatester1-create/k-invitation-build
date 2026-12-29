// Phones that can't read color-mix() (iPhone before iOS 16.2, Android browsers before 111) drop the whole rule, so buttons, labels and
// panels lose their background (owner 2026-12-29: white words on a white card). This puts the finished colour in the style sheets instead.
// Loaded only on such phones (src/oldphone.js), so it is written in plain old JavaScript.
(function () {
  "use strict";
  var D = document, H = D.documentElement; if (window.OLD_COLOUR) return; window.OLD_COLOUR = 1; H.classList.add("old-ph");
  var probe = D.createElement("i"), known = {}, text = "", at = 0; probe.style.display = "none"; D.body.appendChild(probe);
  // the end of the bracket that opens at i
  function close(s, i) { for (var d = 0; i < s.length; i++) { if (s[i] === "(") d++; else if (s[i] === ")" && !--d) return i; } return -1; }
  function parts(s) { var o = [], d = 0, a = 0; for (var i = 0; i < s.length; i++) { if (s[i] === "(") d++; else if (s[i] === ")") d--; else if (s[i] === "," && !d) { o.push(s.slice(a, i)); a = i + 1; } } o.push(s.slice(a)); return o.map(function (x) { return x.trim(); }); }
  function look(n) { return (getComputedStyle(D.body).getPropertyValue(n) || getComputedStyle(H).getPropertyValue(n) || near(n)).trim(); }
  // a colour named on a smaller part only (--nb-bg on the menu bar): its last value before this place in the same style sheet
  function near(n) { var i = text.lastIndexOf(n + ":", at); if (i < 0) i = text.indexOf(n + ":"); if (i < 0) return ""; var m = /^([^;{}]*)/.exec(text.slice(i + n.length + 1)); return m[1].indexOf(n) < 0 ? m[1].replace("!important", "") : ""; }
  function vars(s, deep) { // var(--x, fallback) -> its value on this page
    for (var i; (i = s.indexOf("var(")) >= 0;) { var e = close(s, i + 3); if (e < 0 || deep > 9) return ""; var p = parts(s.slice(i + 4, e)), v = look(p[0]) || p.slice(1).join(","); if (!v) return ""; s = s.slice(0, i) + vars(v, (deep || 0) + 1) + s.slice(e + 1); }
    return s;
  }
  function rgba(c) { // [r, g, b, a], or null when it is not a colour
    if (known[c] !== undefined) return known[c];
    probe.style.color = ""; probe.style.color = c; if (!probe.style.color || /current|inherit/i.test(c)) return (known[c] = null);
    var m = getComputedStyle(probe).color.match(/[\d.]+/g); return (known[c] = m ? [+m[0], +m[1], +m[2], m[3] === undefined ? 1 : +m[3]] : null);
  }
  function mix(inner) {
    var p = parts(inner), c = [], w = []; if (p.length !== 3) return "";
    for (var k = 1; k < 3; k++) { var m = /^(?:([\d.]+)%\s+)?([\s\S]*?)(?:\s+([\d.]+)%)?$/.exec(p[k]); w.push(m[1] || m[3]); c.push(m[2]); }
    var a = w[0] === undefined ? (w[1] === undefined ? 50 : 100 - w[1]) : +w[0], b = w[1] === undefined ? 100 - a : +w[1], sum = a + b; if (!sum) return "";
    var x = rgba(swap(vars(c[0]))), y = rgba(swap(vars(c[1]))); if (!x || !y) return c[0]; // a colour of a smaller part: the first one, not mixed
    a /= sum; b /= sum; var al = x[3] * a + y[3] * b, ch = function (i) { return al ? Math.round((x[i] * x[3] * a + y[i] * y[3] * b) / al) : 0; };
    return "rgba(" + ch(0) + "," + ch(1) + "," + ch(2) + "," + +(al * Math.min(1, sum / 100)).toFixed(3) + ")";
  }
  function sheetText(s) { text = s; var o = "", i, e; at = 0; while ((i = s.indexOf("color-mix(", at)) >= 0) { e = close(s, i + 9); if (e < 0) break; o += s.slice(at, i); at = i; o += swap(s.slice(i, e + 1)); at = e + 1; } o += s.slice(at); text = ""; at = 0; return o; }
  function swap(s) { for (var i, n = 0; (i = s.indexOf("color-mix(")) >= 0 && n++ < 4000;) { var e = close(s, i + 9); if (e < 0) break; s = s.slice(0, i) + (mix(s.slice(i + 10, e)) || "transparent") + s.slice(e + 1); } return s; }
  function sheet(l) {
    if (l.oldDone || !window.fetch) return; l.oldDone = 1; var url = l.href;
    fetch(url).then(function (r) { return r.ok ? r.text() : ""; }).then(function (t) {
      if (t.indexOf("color-mix(") < 0) return; var s = D.createElement("style"); s.oldDone = 1; if (l.media) s.media = l.media;
      s.textContent = sheetText(t.replace(/\/\*[\s\S]*?\*\//g, "")).replace(/url\((["']?)(?!data:|https?:|blob:|#|["'])([^)"']+)\1\)/g, function (m, q, u) { return "url(" + new URL(u, url).href + ")"; });
      l.parentNode.insertBefore(s, l.nextSibling); l.disabled = true;
    }).catch(function () {});
  }
  function all() {
    [].forEach.call(D.querySelectorAll("style"), function (s) { if (!s.oldDone && s.textContent.indexOf("color-mix(") >= 0) { s.textContent = sheetText(s.textContent); } });
    [].forEach.call(D.querySelectorAll('[style*="color-mix("]'), function (e) { e.setAttribute("style", swap(e.getAttribute("style"))); });
    [].forEach.call(D.querySelectorAll('link[rel="stylesheet"]'), sheet);
  }
  // the word on the ring between the names (Apple Red Kbach): these phones place it too high; here in plain pixels
  var fix = D.createElement("style"); fix.oldDone = 1;
  fix.textContent = "html.old-ph[lang=km] .gd-applered .gd-ring .monogram{inset:0;top:0;right:0;bottom:0;left:0;width:auto;height:auto;aspect-ratio:auto;container-type:normal;display:block}"
    + "html.old-ph[lang=km] .gd-applered .gd-ring .monogram span.gd-st{position:absolute;left:50%;top:50%;margin:0;padding:0;font-size:17px!important;transform:translate(-50%,-50%) translateY(-1px)}"
    + "html.old-ph[lang=km] .gd-applered .gd-ring .gd-st i::after{font-size:17px}"
    + "@media (max-width:379px){html.old-ph[lang=km] .gd-applered .gd-ring .gd-st i::after{font-size:14px}}@media (min-width:768px){html.old-ph[lang=km] .gd-applered .gd-ring .gd-st i::after{font-size:28px}}";
  D.head.appendChild(fix); all(); window.addEventListener("load", all);
  if (window.MutationObserver) new MutationObserver(function (l) { if (l.some(function (m) { return [].some.call(m.addedNodes, function (n) { return /^(STYLE|LINK)$/.test(n.nodeName) && !n.oldDone; }); })) all(); }).observe(H, { childList: true, subtree: true });
})();
