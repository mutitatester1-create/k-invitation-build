// The photo of a one-page wish letter: change the picture, drag it in the frame, zoom, choose another frame and the frame's
// size. Used by the photo step (views/dash/edit-photo-wish.ejs, saves by itself) and by the pencil on the letter's photo
// (wish-edit.js, Save button). Every change shows at once on o.fr, the frame on the page; POST .../letter-photo keeps it.
//   wishPhoto({ fr: frame element, box: where the controls go, cfg: src/wishletters.js photoEdit(), size: show the size, auto: save by itself, onLook, onState })
window.wishPhoto = function (o) {
  "use strict";
  var C = o.cfg, L = function (a, b) { return C.en ? b : a; }, fr = o.fr, hole = fr.querySelector(".wl-hole"), pic = hole.querySelector("img"), stage = document.querySelector(".wl-stage");
  var v = { x: C.x, y: C.y, zoom: C.zoom, frame: C.frame, size: C.size, photo: C.photo, blob: null, remove: false }, was = Object.assign({}, v), dirty = false, timer = 0, busy = null, ended = false;
  var make = function (t, c, html) { var e = document.createElement(t); if (c) e.className = c; if (html != null) e.innerHTML = html; if (t === "button") e.type = "button"; return e; };
  var lim = function (n, a, b) { return Math.max(a, Math.min(b, n)); };

  // what the page shows already stays as it is (its address may be the CDN's)
  var own = C.frames.filter(function (x) { return x.id === v.frame; })[0] || C.frames[0]; if (fr.querySelector(".wl-frimg").getAttribute("src")) { fr.querySelector(".wl-frimg").dataset.f = own.src; pic.dataset.s = v.photo; }

  // ---- on the page
  function look() {
    var f = C.frames.filter(function (x) { return x.id === v.frame; })[0] || C.frames[0], poly = /^polygon/.test(f.r), sh = fr.querySelector(":scope>.wl-sh"), im = fr.querySelector(".wl-frimg");
    fr.style.setProperty("--ar", f.ratio); ["left", "top", "width", "height"].forEach(function (k, i) { hole.style[k] = f.hole[i] + "%"; });
    hole.style.clipPath = poly ? f.r : ""; hole.style.borderRadius = poly ? "" : f.r;
    if (im.dataset.f !== f.src) { im.src = f.src; im.dataset.f = f.src; if (sh) sh.style.webkitMaskImage = sh.style.maskImage = "url(" + f.src + ")"; }
    if (pic.dataset.s !== v.photo) { if (v.photo) pic.src = v.photo; else pic.removeAttribute("src"); } pic.dataset.s = v.photo; pic.classList.toggle("wl-art", !v.photo);
    pic.style.objectPosition = pic.style.transformOrigin = v.photo ? v.x + "% " + v.y + "%" : ""; pic.style.transform = v.photo && v.zoom > 1 ? "scale(" + v.zoom + ")" : "";
    document.body.classList.toggle("no-photo", !v.photo);
    if (stage && o.size) { stage.style.setProperty("--fz", v.size / 100); if (window.wlFit) window.wlFit(); }
    fr.classList.toggle("wp-move", !!v.photo); zoomRow.hidden = !v.photo; if (del) del.hidden = !v.photo; hint.hidden = !v.photo; up.lastChild.textContent = v.photo ? L("ប្ដូររូប", "Change photo") : L("ជ្រើសរូបថត", "Choose a photo");
    if (o.onLook) o.onLook();
  }
  function change() { if (ended) return; dirty = true; look(); if (o.auto) { clearTimeout(timer); timer = setTimeout(save, 500); } }

  // ---- controls
  var ic = function (k) { return (o.icons || {})[k] || ""; };
  var row = make("div", "wp-row"), up = make("label", "wp-up", ic("camera") + "<input type=\"file\" accept=\"image/*\"><span></span>"), file = up.querySelector("input"), del = make("button", "wp-del", ic("trash")); del.setAttribute("aria-label", L("លុបរូប", "Remove photo"));
  row.append(up, del); var hint = make("p", "wp-hint", L("អូសរូបក្នុងស៊ុម ដើម្បីរំកិល", "Drag the photo in the frame to move it"));
  function slider(name, key, min, max, step) {
    var l = make("label", "wp-sl", "<span>" + name + "</span>"), i = make("input"); i.type = "range"; i.min = min; i.max = max; i.step = step; i.value = v[key]; i.dataset.k = key;
    i.oninput = function () { v[key] = +i.value; change(); }; l.append(i); return l;
  }
  var zoomRow = slider(L("ពង្រីករូប", "Zoom photo"), "zoom", 1, 3, .02), zi = zoomRow.querySelector("input");
  var list = make("div", "wp-frs"); list.setAttribute("role", "group"); list.setAttribute("aria-label", L("ស៊ុម", "Frame"));
  C.frames.forEach(function (f, i) {
    var b = make("button", f.id === v.frame ? "on" : "", '<img src="' + f.th + '" alt="" loading="lazy">'); b.dataset.f = f.id; b.setAttribute("aria-pressed", String(f.id === v.frame)); b.setAttribute("aria-label", f.id ? L("ស៊ុម ", "Frame ") + i : L("ស៊ុមដើម", "The design's own frame"));
    b.onclick = function () { [].forEach.call(list.children, function (q) { q.classList.toggle("on", q === b); q.setAttribute("aria-pressed", String(q === b)); }); v.frame = f.id; change(); }; list.append(b);
  });
  o.box.append(row, hint, zoomRow, make("p", "wp-t", L("ស៊ុម", "Frame")), list); if (o.size) o.box.append(slider(L("ទំហំស៊ុម", "Frame size"), "size", 60, 140, 5));
  var er = make("p", "wp-er"); er.hidden = true; er.setAttribute("role", "alert"); o.box.append(er);
  var say = function (t) { er.textContent = t || ""; er.hidden = !t; };

  if (!hole.querySelector(".wp-add")) hole.append(window.wishAdd(C.en, ic("camera"), function () { file.click(); }));
  file.onchange = async function () {
    var f = file.files[0]; file.value = ""; if (!f) return; say("");
    var b = await window.wishLight(f), u = URL.createObjectURL(b), t = new Image(); t.src = u;
    try { await t.decode(); } catch (e) { return say(L("មិនអាចបើករូបនេះបានទេ។ សូមជ្រើស JPG ឬ PNG។", "This picture can't be opened. Please choose a JPG or PNG.")); }
    v.blob = b; v.photo = u; v.remove = false; v.x = 50; v.y = 22; v.zoom = 1; zi.value = 1; change();
  };
  del.onclick = function () { v.blob = null; v.photo = ""; v.remove = true; change(); };

  // ---- one finger moves the photo, two fingers or the wheel zoom it, arrow keys move it too
  var P = {}, two = 0, z0 = 1, og = 0;
  function move(dx, dy) {
    var s = Math.max(hole.offsetWidth / pic.naturalWidth, hole.offsetHeight / pic.naturalHeight) * v.zoom, mx = pic.naturalWidth * s - hole.offsetWidth, my = pic.naturalHeight * s - hole.offsetHeight;
    if (mx > 1) v.x = +lim(v.x - dx / mx * 100, 0, 100).toFixed(2); if (my > 1) v.y = +lim(v.y - dy / my * 100, 0, 100).toFixed(2); change();
  }
  function zoom(z) { v.zoom = +lim(z, 1, 3).toFixed(2); zi.value = v.zoom; change(); }
  var gap = function () { var k = Object.keys(P); return Math.hypot(P[k[0]][0] - P[k[1]][0], P[k[0]][1] - P[k[1]][1]); };
  function down(e) { if (!v.photo) return; e.preventDefault(); P[e.pointerId] = [e.clientX, e.clientY]; try { fr.setPointerCapture(e.pointerId); } catch (x) {} if (Object.keys(P).length === 2) { two = gap(); z0 = v.zoom; } }
  function drag(e) { var q = P[e.pointerId]; if (!q) return; var n = Object.keys(P).length, dx = e.clientX - q[0], dy = e.clientY - q[1]; P[e.pointerId] = [e.clientX, e.clientY]; if (n === 2 && two) zoom(z0 * gap() / two); else if (n === 1) move(dx, dy); }
  function upp(e) { delete P[e.pointerId]; two = 0; }
  function wheel(e) { if (!v.photo) return; e.preventDefault(); zoom(v.zoom * (e.deltaY < 0 ? 1.05 : 1 / 1.05)); }
  function keys(e) { var k = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (k && v.photo) { e.preventDefault(); move(k[0], k[1]); } }
  var EV = [["pointerdown", down], ["pointermove", drag], ["pointerup", upp], ["pointercancel", upp], ["wheel", wheel], ["keydown", keys]]; EV.forEach(function (x) { fr.addEventListener(x[0], x[1], { passive: false }); });
  fr.tabIndex = 0; fr.setAttribute("aria-label", L("រូបថតក្នុងស៊ុម", "The photo in its frame"));

  // ---- keeping it; resolves true when everything is saved
  async function save() {
    clearTimeout(timer); if (busy) await busy; if (!dirty) return true;
    var b = v.blob, d = new FormData(); dirty = false; d.append("x", v.x); d.append("y", v.y); d.append("zoom", v.zoom); d.append("frame", v.frame); if (o.size) d.append("size", v.size);
    if (b) d.append("photo", b, "photo." + (b.type.split("/")[1] || "jpg").replace("jpeg", "jpg")); else if (v.remove) d.append("remove", "1");
    if (o.onState) o.onState("saving"); say("");
    busy = fetch(C.url, { method: "POST", credentials: "same-origin", headers: { Accept: "application/json", "X-Requested-With": "fetch" }, body: d }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw Object.assign(new Error(), { text: j.error }); return j; }); })
      .then(function (j) { if (v.blob === b) { v.blob = null; v.remove = false; if (b) C.photo = j.photo; } return true; }, function (e) { dirty = true; say(e.text || L("រក្សាទុកមិនបាន។ សូមព្យាយាមម្តងទៀត។", "Could not save. Please try again.")); return false; });
    var ok = await busy; busy = null; if (o.onState) o.onState(ok ? "saved" : "error");
    if (ok) { var p = b ? C.photo : v.photo; Object.assign(C, { x: v.x, y: v.y, zoom: v.zoom, frame: v.frame, size: v.size, photo: p }); was = Object.assign({}, v, { photo: p });
      clearTimeout(og); og = setTimeout(function () { if (window.__ogCheck) window.__ogCheck(); }, 900); } // the link's picture shows the new photo before the link is sent (og-make.js)
    return ok;
  }
  // the editor closes; keep = false puts back what was saved last
  function end(keep) { if (!keep) { v = Object.assign({}, was); look(); } ended = true; clearTimeout(timer); EV.forEach(function (x) { fr.removeEventListener(x[0], x[1]); }); fr.classList.remove("wp-move"); fr.removeAttribute("tabindex"); }
  look(); setTimeout(function () { var b = list.querySelector(".on"); if (b) { list.scrollLeft = b.offsetLeft - list.offsetLeft - 60; list.scrollTop = b.offsetTop - list.offsetTop - 60; } }, 0);
  return { save: save, end: end, v: v, dirty: function () { return dirty || !!busy; } };
};
// the button in the middle of an empty frame; tap = choose a photo (also on the letter, before its photo sheet is open: wish-edit.js)
window.wishAdd = function (en, icon, tap) {
  var b = document.createElement("button"); b.type = "button"; b.className = "wp-add"; b.innerHTML = "<i>" + icon + "</i><span>" + (en ? "Add a photo" : "បន្ថែមរូប") + "</span>";
  b.onclick = function (e) { e.stopPropagation(); tap(); }; return b;
};
// a phone's photo, made small before it is sent (and turned upright): at most `long` px and about `kb` KB. The portrait sits in a
// small frame, so 800 px is sharp enough; a scanned letter asks for more. WebP where the browser can write it; Safari can't and
// sends JPEG, which the server turns into WebP (src/webp.js). A cut-out keeps its see-through background. A file the browser can't open is sent as it is.
window.wishLight = async function (f, long, kb) {
  long = long || 800; kb = (kb || 120) * 1024;
  var b, u;
  try {
    try { b = await createImageBitmap(f, { imageOrientation: "from-image" }); }
    catch (e) { u = URL.createObjectURL(f); b = new Image(); b.src = u; await b.decode(); }
    var W = b.naturalWidth || b.width, H = b.naturalHeight || b.height, k = Math.min(1, long / Math.max(W, H)), best = null, clear = false;
    var draw = function (k, bg) { var c = document.createElement("canvas"), x = c.getContext("2d"); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k)); if (bg) { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); } x.imageSmoothingQuality = "high"; x.drawImage(b, 0, 0, c.width, c.height); return c; };
    var out = function (c, type, q) { return new Promise(function (ok) { c.toBlob(function (r) { ok(r && r.type === type ? r : null); }, type, q); }); };
    if (f.type !== "image/jpeg") { var t = draw(Math.min(1, 200 / Math.max(W, H))), a = t.getContext("2d").getImageData(0, 0, t.width, t.height).data; for (var i = 3; i < a.length && !clear; i += 4) clear = a[i] < 250; }
    for (var n = 0, Q = [.82, .74, .66, .6]; n < 4; n++) { // lighter until it is small enough
      var c = draw(k, !clear), r = await out(c, "image/webp", Q[n]) || await out(c, clear ? "image/png" : "image/jpeg", Q[n]);
      if (r && (!best || r.size < best.size)) best = r;
      if (best && best.size <= kb) break;
      if (best && best.type === "image/png") k *= .8;
    }
    return best && (best.size < f.size || !/png|webp/.test(f.type)) ? best : f; // never heavier than it was
  } catch (e) { return f; } finally { if (b && b.close) b.close(); if (u) URL.revokeObjectURL(u); }
};
