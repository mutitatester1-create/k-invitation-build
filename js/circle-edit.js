// Owner preview: what the initials editor and the groom / bride photo editor share (views/invite/page.ejs monoEdit, phEdit):
//   CircleEdit.seg(el, value, on)   Frame | No frame | Hidden
//   CircleEdit.box(el, value, on)   size, turn and place of the whole circle: [x, y, size, turn] (src/circlebox.js)
//   CircleEdit.crop(src)            the crop tool (/js/photo-edit.js); keeps a PNG see-through -> Promise of a blob or null
(function () {
  "use strict";
  var T = function (km, en) { return window.CE_LANG === "km" ? km : en; };
  function seg(el, value, on) {
    el.classList.add("ce-seg"); el.setAttribute("role", "radiogroup");
    el.innerHTML = [["frame", T("មានស៊ុម", "Frame")], ["none", T("គ្មានស៊ុម", "No frame")], ["hide", T("លាក់", "Hidden")]].map(function (x) { return '<button type="button" role="radio" data-seg="' + x[0] + '">' + x[1] + "</button>"; }).join("");
    var set = function (v) { el.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-checked", String(b.dataset.seg === v)); }); };
    el.onclick = function (e) { var b = e.target.closest("[data-seg]"); if (b) { set(b.dataset.seg); on(b.dataset.seg); } };
    set(value); return set;
  }
  var ROWS = [["s", 2, 40, 250, T("ទំហំ", "Size"), "%"], ["r", 3, -180, 180, T("បង្វិល", "Turn"), "°"], ["x", 0, -45, 45, T("ឆ្វេង ស្តាំ", "Left, right"), ""], ["y", 1, -60, 60, T("ឡើង ចុះ", "Up, down"), ""]];
  function box(el, value, on) {
    var v = value ? value.slice() : [0, 0, 1, 0]; el.classList.add("ce-box");
    el.innerHTML = ROWS.map(function (r) { return "<label><span></span><input type=\"range\" data-b=\"" + r[0] + '" min="' + r[2] + '" max="' + r[3] + '" step="1"><b></b></label>'; }).join("") + '<button type="button" class="ce-reset">↺ ' + T("ដើមវិញ", "Reset") + "</button>";
    ROWS.forEach(function (r, i) { el.querySelectorAll("label span")[i].textContent = r[4]; });
    var draw = function () {
      ROWS.forEach(function (r) { var i = el.querySelector("[data-b=" + r[0] + "]"), n = Math.round(r[0] === "s" ? v[2] * 100 : v[r[1]]); i.value = n; i.nextSibling.textContent = n + r[5]; });
      el.querySelector(".ce-reset").disabled = !(v[0] || v[1] || v[2] !== 1 || v[3]);
    };
    el.addEventListener("input", function (e) { e.stopPropagation(); var r = ROWS.filter(function (x) { return x[0] === e.target.dataset.b; })[0]; if (!r) return;
      var n = Number(e.target.value); if (r[0] === "r" && Math.abs(n) < 4) n = 0; v[r[1]] = r[0] === "s" ? n / 100 : n; draw(); on(v); });
    el.querySelector(".ce-reset").onclick = function () { v = [0, 0, 1, 0]; draw(); on(v); };
    draw(); return { get: function () { return v.slice(); }, text: function () { return v.join(","); }, set: function (n) { v = n ? n.slice() : [0, 0, 1, 0]; draw(); } };
  }
  // how the item looks in the editor's own preview (a place is shown at half its distance, there is less room)
  function css(node, v) { node.style.translate = v[0] * 1.5 + "px " + v[1] * 1.5 + "px"; node.style.rotate = v[3] + "deg"; node.style.scale = v[2]; }
  var ready;
  function crop(src) {
    ready = ready || new Promise(function (ok, bad) {
      var l = document.createElement("link"), s = document.createElement("script"); l.rel = "stylesheet"; l.href = "/css/photo-edit.css?v=2"; s.src = "/js/photo-edit.js?v=3"; s.onerror = function () { ready = null; bad(new Error("load")); };
      l.onload = l.onerror = function () { document.head.appendChild(s); }; s.onload = ok; document.head.appendChild(l);
    });
    return ready.then(function () { return window.photoEdit(src, { alpha: true }); });
  }
  window.CircleEdit = { seg: seg, box: box, css: css, crop: crop };
})();
