// What a signed-in user taps, for Admin > Behavior (src/behavior.js): pages, buttons and links, fast repeated
// taps on one spot ("rage taps": something did not react), form sends and script errors.
// Never what is typed. Events are sent in batches, so this adds almost nothing to the page.
(function () {
  if (window.__kiTrack) return; window.__kiTrack = 1;
  var buf = [], sid, shown = Date.now(), visible = 0, path = location.pathname;
  try { sid = sessionStorage.getItem("kiSid"); if (!sid) { sid = Math.random().toString(36).slice(2, 12); sessionStorage.setItem("kiSid", sid); } } catch (e) { sid = Math.random().toString(36).slice(2, 12); }
  var phone = matchMedia("(pointer:coarse)").matches && Math.min(screen.width, screen.height) < 600 ? 1 : 0;
  function add(kind, target, ms) { buf.push([kind, path, target || "", ms == null ? null : ms, Date.now()]); if (buf.length >= 50) send(); }
  function send(leaving) {
    if (!buf.length) return;
    var body = JSON.stringify({ sid: sid, phone: phone, ev: buf.splice(0, 60) });
    if (leaving && navigator.sendBeacon) { navigator.sendBeacon("/b", new Blob([body], { type: "text/plain" })); return; }
    try { fetch("/b", { method: "POST", body: body, headers: { "content-type": "text/plain" }, credentials: "same-origin", keepalive: true }).catch(function () {}); } catch (e) {}
  }
  // a short name for what was tapped: its own label, never a typed value
  function label(el) {
    var t = el.getAttribute("data-a") || el.getAttribute("aria-label") || el.getAttribute("title") || "";
    var tag = el.tagName.toLowerCase();
    if (!t && /^(input|textarea|select)$/.test(tag)) {
      var lb = el.id && document.querySelector('label[for="' + el.id + '"]');
      t = (lb && lb.textContent) || el.getAttribute("placeholder") || el.name || el.type;
      t = "[" + (el.type || tag) + "] " + t;
    }
    if (!t) t = (el.innerText || el.textContent || "").trim();
    if (!t && tag === "a") t = el.getAttribute("href");
    if (!t) { var i = el.querySelector("img[alt],svg title"); t = i ? (i.alt || i.textContent) : ""; }
    t = String(t).replace(/\s+/g, " ").trim().slice(0, 60);
    if (!t) t = tag + (el.id ? "#" + el.id : el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/)[0] : "");
    return t;
  }
  var SEL = "a,button,summary,label,select,input,textarea,[role=button],[role=tab],[data-a],[onclick]";
  var last = { x: -99, y: -99, t: 0, n: 0, done: false };
  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest(SEL) : null;
    var now = Date.now(), near = Math.abs(e.clientX - last.x) < 30 && Math.abs(e.clientY - last.y) < 30 && now - last.t < 700;
    last = near ? { x: e.clientX, y: e.clientY, t: now, n: last.n + 1, done: last.done } : { x: e.clientX, y: e.clientY, t: now, n: 1, done: false };
    var name = el ? label(el) : label(e.target.closest("[id],[class]") || e.target);
    if (last.n >= 3 && !last.done) { last.done = true; add("rage", name); }
    if (el && last.n === 1) add("click", name);
  }, { capture: true, passive: true });
  document.addEventListener("submit", function (e) { var f = e.target; add("submit", f.getAttribute("data-a") || (f.getAttribute("action") || location.pathname).split("?")[0]); }, true);
  // the same error is sent 3 times at most per page (one phone sent "ResizeObserver loop" 3,386 times)
  var errN = {}; function err(m) { errN[m] = (errN[m] || 0) + 1; if (errN[m] <= 3) add("error", m); }
  window.addEventListener("error", function (e) { if (e.message) err((e.message + (e.filename ? " @" + e.filename.split("/").pop() + ":" + e.lineno : "")).slice(0, 120)); });
  window.addEventListener("unhandledrejection", function (e) { var r = e.reason; err("Promise: " + String((r && r.message) || r).slice(0, 110)); });
  // time on the page counts only while it is on screen
  function hide() { if (shown) { visible += Date.now() - shown; shown = 0; } }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { hide(); add("leave", "", visible); visible = 0; send(true); } else shown = Date.now();
  });
  window.addEventListener("pagehide", function () { if (shown || visible) { hide(); add("leave", "", visible); visible = 0; } send(true); });
  add("view", document.title.slice(0, 60));
  setInterval(function () { send(); }, 10000);
})();
