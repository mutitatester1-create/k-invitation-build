// Dates as dd/mm/yyyy in every form (owner's request 2026-12-22): a browser's own date box follows the phone's language, so an
// English (US) phone shows mm/dd/yyyy. Each <input type="date"> gets a text box in front that shows and takes dd/mm/yyyy, and a
// calendar button; the real date box stays underneath it (see-through, under the button, so a tap there opens the phone's own
// calendar) and keeps the name, the value (yyyy-mm-dd) and its events, so saving and the pages' own scripts work as before.
// Rows copied by a page (programme items) are picked up too. Loaded by views/partials/foot.ejs.
(function () {
  "use strict";
  if (window.KI_DMY) return; window.KI_DMY = 1;
  var KM = (document.documentElement.lang || "km").indexOf("en") !== 0;
  var proto = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var show = function (iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ""); return m ? m[3] + "/" + m[2] + "/" + m[1] : ""; };
  function parse(t) {
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t.trim()); if (!m) return null;
    var d = +m[1], mo = +m[2], y = +m[3], x = new Date(Date.UTC(y, mo - 1, d));
    return x.getUTCFullYear() === y && x.getUTCMonth() === mo - 1 && x.getUTCDate() === d ? y + "-" + pad(mo) + "-" + pad(d) : null;
  }
  // typing: digits only, the slashes come by themselves (12 -> 12/, 1203 -> 12/03/)
  function shape(t) {
    var d = t.replace(/[^\d]/g, "").slice(0, 8), out = d.slice(0, 2);
    if (d.length > 2 || (d.length === 2 && /\/$/.test(t))) out += "/" + d.slice(2, 4);
    if (d.length > 4 || (d.length === 4 && /\/$/.test(t))) out += "/" + d.slice(4);
    return out;
  }

  function bind(n) {
    if (n.dmy) return; n.dmy = 1;
    var w = n.parentNode && n.parentNode.classList && n.parentNode.classList.contains("dmy") ? n.parentNode : null, t, b;
    if (w) { t = w.querySelector(".dmy-t"); b = w.querySelector(".dmy-b"); } // a row the page copied: its box is there already
    else {
      w = document.createElement("span"); w.className = "dmy";
      t = document.createElement("input"); t.type = "text"; t.className = (n.className || "input") + " dmy-t";
      t.inputMode = "numeric"; t.autocomplete = "off"; t.placeholder = "dd/mm/yyyy"; t.maxLength = 10;
      if (n.id) { t.id = n.id; n.removeAttribute("id"); } // a <label for> points at the box people type in
      b = document.createElement("span"); b.className = "dmy-b"; b.setAttribute("aria-hidden", "true");
      b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
      n.parentNode.insertBefore(w, n); w.appendChild(t); w.appendChild(b); w.appendChild(n);
      n.tabIndex = -1; n.setAttribute("aria-hidden", "true");
      if (n.required) { t.required = true; n.required = false; }
      if (n.disabled) t.disabled = true;
    }
    t.setAttribute("aria-label", t.getAttribute("aria-label") || (KM ? "ថ្ងៃ/ខែ/ឆ្នាំ" : "day/month/year"));
    // a page script that sets the date box (an item takes the date above it, the second day...) shows in the text box too
    Object.defineProperty(n, "value", { configurable: true, get: function () { return proto.get.call(n); }, set: function (v) { proto.set.call(n, v); t.value = show(proto.get.call(n)); check(); } });
    t.value = show(proto.get.call(n));
    function check() {
      var v = proto.get.call(n), msg = "";
      if (t.value.trim() && !parse(t.value)) msg = KM ? "សូមបញ្ចូលថ្ងៃជា ថ្ងៃ/ខែ/ឆ្នាំ ឧ. 25/03/2027" : "Enter the date as dd/mm/yyyy, e.g. 25/03/2027";
      else if (v && n.min && v < n.min) msg = (KM ? "ថ្ងៃមិនអាចមុន " : "The date can't be before ") + show(n.min);
      else if (v && n.max && v > n.max) msg = (KM ? "ថ្ងៃមិនអាចក្រោយ " : "The date can't be after ") + show(n.max);
      t.setCustomValidity(msg);
    }
    function put(iso) { if (proto.get.call(n) === iso) return check(); proto.set.call(n, iso); check(); n.dispatchEvent(new Event("input", { bubbles: true })); n.dispatchEvent(new Event("change", { bubbles: true })); }
    t.addEventListener("input", function (e) {
      if (!e.inputType || e.inputType.indexOf("delete") !== 0) { var s = shape(t.value); if (s !== t.value) t.value = s; }
      var iso = parse(t.value); if (iso) put(iso); else if (!t.value.trim()) put(""); else check();
    });
    t.addEventListener("blur", function () { var iso = parse(t.value); if (iso) t.value = show(iso); check(); });
    n.addEventListener("change", function () { t.value = show(proto.get.call(n)); check(); });
    n.addEventListener("click", function () { try { if (n.showPicker) n.showPicker(); } catch (e) {} });
    // the copied row's empty date must not keep the copied text
    var form = n.form; if (form && !form.dmy) { form.dmy = 1; form.addEventListener("reset", function () { setTimeout(function () { form.querySelectorAll(".dmy > input[type=date]").forEach(function (x) { x.value = proto.get.call(x); }); }); }); }
    check();
  }
  var scan = function (root) { (root.querySelectorAll ? root : document).querySelectorAll("input[type=date]").forEach(bind); };
  var css = document.createElement("style");
  css.textContent = ".dmy{position:relative;display:block}.dmy .dmy-t{width:100%;padding-right:44px;font-variant-numeric:tabular-nums}" +
    ".dmy-b{position:absolute;right:0;top:0;bottom:0;width:44px;display:grid;place-items:center;color:currentColor;opacity:.75;pointer-events:none}" +
    ".dmy>input[type=date]{position:absolute;right:0;top:0;bottom:0;width:44px;height:100%;min-width:0;padding:0;margin:0;border:0;opacity:0;cursor:pointer;z-index:1}" +
    ".dmy>input[type=date]::-webkit-calendar-picker-indicator{position:absolute;inset:0;width:auto;height:auto;opacity:0;cursor:pointer}";
  document.head.appendChild(css);
  scan(document);
  new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (x) { if (x.nodeType === 1) { if (x.matches("input[type=date]")) bind(x); else scan(x); } }); }); })
    .observe(document.documentElement, { childList: true, subtree: true });
})();
