// A wish letter's page in the dashboard (views/dash/event-wish.ejs): one Download button and the menu behind its arrow.
// Pictures and the silent video are made on this phone (wish-png.js); the video with sound by a render engine (/story/request).
(function () {
  "use strict";
  var box = document.getElementById("wsDl"); if (!box) return;
  var T = JSON.parse(document.getElementById("wsT").textContent), main = box.querySelector("[data-m]"), more = box.querySelector(".ws-more"), menu = document.getElementById("wsMenu"), st = document.getElementById("wsSt"), dlg = document.getElementById("wsTg");
  var label = main.querySelector("span"), was = label.textContent, en = document.documentElement.lang === "en", ready = null, ok = box.dataset.ok === "1", poll = 0, touch = matchMedia("(pointer:coarse)").matches;
  var num = function (n) { return en ? String(n) : String(n).replace(/\d/g, function (c) { return "០១២៣៤៥៦៧៨៩"[c]; }); };
  function list(on) { if (!menu) return; menu.hidden = !on; more.setAttribute("aria-expanded", on ? "true" : "false"); if (on) menu.querySelector("button").focus(); }
  // what is being made, 0..1 (null: no bar); no text = finished
  function say(text, p, secs) {
    st.hidden = !text; main.disabled = !!text; if (more) more.disabled = !!text;
    st.firstChild.textContent = text ? text + (p ? " · " + num(Math.round(p * 100)) + "%" : "") + (secs > 2 ? " · " + T.left.replace("{n}", num(Math.ceil(secs))) : "") : "";
    st.lastChild.hidden = p == null; st.lastChild.style.display = p == null ? "none" : ""; st.lastChild.firstChild.style.width = (p || 0) * 100 + "%";
  }
  function offer(f) { ready = f; label.textContent = f ? T.save : was; main.classList.toggle("ghost", !f); if (f) main.focus(); }
  function fail(t) { say(""); offer(null); (window.appAlert || alert)(t); }
  // the picture is shown before it is saved; the other sizes are one tap away there
  function picture(shape) { var all = ["portrait", "story", "post"]; if (box.querySelector('[data-m="wide"]')) all.unshift("wide"); window.wishPreview({ url: box.dataset.page, name: box.dataset.name, shapes: all, start: shape, back: main, share: document.querySelector("[data-wish-share]") }); }
  async function silent() {
    var t0 = 0; say(T.vid, .01);
    try {
      var b = await window.wishLoop(box.dataset.page, function (p) { t0 = t0 || performance.now() - 1; say(T.vid, p, p > .08 ? (performance.now() - t0) / p * (1 - p) / 1000 : 0); }), name = box.dataset.name + (/webm/.test(b.type) ? ".webm" : ".mp4");
      say(""); if (touch) offer(function () { window.wishGive(b, name); }); else window.wishDown(b, name); // a phone opens its share sheet only right after a tap
    } catch (e) { console.error(e); fail(T.eVid); }
  }
  // ---- with sound: asked from the server, then followed until it can be downloaded
  var file = function () { location.href = box.dataset.story + "/video?dl=1"; };
  function follow(j, here) { // here: asked for on this page just now, so a computer downloads it at once
    if (j.status === "ready") { say(""); return here && !touch ? file() : offer(file); }
    if (j.status !== "making" && j.status !== "soon") return fail(T.eSound);
    say(T.sound, (j.progress || 0) / 100);
    setTimeout(function () { fetch(box.dataset.story + "/state", { credentials: "same-origin" }).then(function (r) { return r.json(); }).then(function (k) { follow(k, here); }, function () { follow(j, here); }); }, 2500);
  }
  function sound() {
    say(T.sound, 0);
    fetch(box.dataset.story + "/request", { method: "POST", headers: { "X-Requested-With": "fetch", Accept: "application/json" } }).then(function (r) { return r.json(); }).then(function (j) { if (j.error) fail(j.error); else follow(j, true); }).catch(function () { fail(T.eSound); });
  }
  // ---- every download: Telegram is connected first
  function first(go) {
    if (ok || !dlg) return go();
    var step = function (n) { dlg.querySelectorAll("[data-step]").forEach(function (e) { e.hidden = e.dataset.step !== n; }); };
    step("1"); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    dlg.querySelector("[data-go]").onclick = function () {
      step("2"); clearInterval(poll);
      poll = setInterval(function () { fetch("/dashboard/telegram/status", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { if (!j.connected || ok) return; ok = true; clearInterval(poll); dlg.close(); go(); }).catch(function () {}); }, 2500);
    };
  }
  if (dlg) { dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.closest("[data-x]")) dlg.close(); }); dlg.addEventListener("close", function () { clearInterval(poll); }); }
  box.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b === more) return list(menu.hidden);
    if (b === main && ready) return ready();
    list(false); offer(null); var m = b.dataset.m;
    first(m === "loop" ? silent : m === "sound" ? sound : function () { picture(m); });
  });
  document.addEventListener("click", function (e) { if (menu && !menu.hidden && !box.contains(e.target)) list(false); });
  document.addEventListener("keydown", function (e) {
    if (!menu || menu.hidden) return; var l = [].slice.call(menu.children), i = l.indexOf(document.activeElement);
    if (e.key === "Escape") { list(false); more.focus(); } else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); l[(i + (e.key === "ArrowDown" ? 1 : l.length - 1)) % l.length].focus(); }
  });
  if (/making|soon/.test(box.dataset.state)) follow({ status: "making" }, false); // asked for before this page was opened
  if (new URLSearchParams(location.search).get("video") === "1" && menu) list(true);
})();
