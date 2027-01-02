// Owner preview: one small sheet at the bottom for any text (the names, the title): the words, ready-made effects and colours, size and
// font. Everything shows on the invitation itself at once, above the sheet; × or Cancel puts it back (owner 2026-12-29).
//   TextSheet({ title, t, rows: [{ lang, big, fields: [{ k, label, max }] }], v: { field: text }, st: { fkm, fen, size, c, sh }, kmFonts, enFonts, newFonts,
//     words: true (only the words: no effects, size or font; sizes: [min, max] shows the size), picks: [{ show, v }] (ready words to tap), note, go: { label, icon, url } (a button to another page; changed words are saved first), el, live(values, st), undo(), save(values, st) -> Promise })
(function () {
  "use strict";
  var KH = /[\u1780-\u17FF]/, LAT = /[A-Za-z]/;
  // keep the thing being changed in sight above the sheet
  function spot(dlg, el) {
    if (!dlg || !dlg.open || !el || !el.isConnected) return; var h = window.visualViewport ? visualViewport.height : innerHeight, top = dlg.getBoundingClientRect().top, cov = el.closest(".cover"), b;
    if (window.innerWidth >= 1000 && dlg.getBoundingClientRect().left > el.getBoundingClientRect().right) return;
    if (cov) { cov.style.translate = ""; b = el.getBoundingClientRect(); if (b.bottom > top - 14) cov.style.translate = "0 " + -Math.round(Math.min(b.bottom - top + 14, Math.max(0, b.top - 14))) + "px"; return; }
    b = el.getBoundingClientRect(); var room = Math.min(top, h) - 16, y = b.height > room ? b.top - 12 : b.top + b.height / 2 - room / 2 - 8; if (b.top >= 8 && b.bottom <= room + 8) return;
    document.documentElement.style.paddingBottom = innerHeight - top + "px"; window.scrollBy({ top: y, behavior: "smooth" });
  }
  function unspot(el) { document.documentElement.style.paddingBottom = ""; var c = el && el.closest(".cover"); if (c) c.style.translate = ""; }
  function open(o) {
    if (document.querySelector("dialog.pe-nm2")) return;
    var st = Object.assign({}, o.st), dlg = document.createElement("dialog"), TL = window.TextLook, h = function (s) { var d = document.createElement("i"); d.textContent = s; return d.innerHTML; }; dlg.className = "pe-nm2";
    dlg.innerHTML = '<div class="nm2-top"><h3></h3><button type="button" class="nm2-c"></button><button type="button" class="nm2-s"></button></div><div class="nm2-body">' +
      o.rows.map(function (r) { return '<div class="nm2-row" data-lg="' + r.lang + '">' + r.fields.map(function (f) { return '<label class="nm2-f"><span>' + h(f.label) + '</span><input name="' + f.k + '" maxlength="' + (f.max || 120) + '" autocomplete="off" autocapitalize="words"></label>'; }).join("") + "</div>"; }).join("") +
      (o.picks ? '<div class="nm2-picks">' + o.picks.map(function (p, i) { return '<button type="button" data-i="' + i + '">' + h(p.show) + "</button>"; }).join("") + "</div>" : "") + (o.note ? '<p class="nm2-note">' + h(o.note) + "</p>" : "") + (o.go ? '<button type="button" class="nm2-go">' + o.go.icon + "<span>" + h(o.go.label) + "</span></button>" : "") +
      '<div class="nm2-looks" role="listbox"></div><div class="nm2-cols" role="listbox"></div>' +
      '<label class="nm2-size"><span></span><input type="range" min="60" max="160" step="5"><b></b></label>' +
      '<div class="nm2-sec nm2-sk"><div class="nm2-fonts nm2-fk"></div></div><div class="nm2-sec nm2-se"><div class="nm2-fonts nm2-fe"></div></div></div>';
    document.body.appendChild(dlg);
    var $ = function (s) { return dlg.querySelector(s); }, zr = $(".nm2-size input"), filled = {};
    $("h3").textContent = o.title; $(".nm2-size span").textContent = o.t.size; $(".nm2-c").textContent = o.t.cancel; $(".nm2-s").textContent = o.t.save; zr.value = st.size;
    dlg.querySelectorAll(".nm2-f input").forEach(function (i) { i.value = o.v[i.name] || ""; });
    if (o.sizes) { zr.min = o.sizes[0]; zr.max = o.sizes[1]; zr.value = st.size; var gp = $(".nm2-picks") || $(".nm2-row"); gp.parentNode.insertBefore($(".nm2-size"), gp.nextSibling); }
    if (o.words) dlg.querySelectorAll(".nm2-looks,.nm2-cols,.nm2-sec" + (o.sizes ? "" : ",.nm2-size")).forEach(function (x) { x.hidden = true; });
    // effects, then plain colours; the first of each row is the design's own
    var word = function (v) { return KH.test(v) ? "អក្ស" : "Aa"; }, all0 = Object.keys(o.v).map(function (k) { return o.v[k]; }).join(" ");
    $(".nm2-looks").innerHTML = '<button type="button" data-c="" title="' + h(o.t.dflt) + '" aria-label="' + h(o.t.dflt) + '"><i class="own">⊘</i></button>' + TL.EFFECTS.map(function (e) { var m = TL.METAL[e[0]];
      return '<button type="button" class="fx-' + e[1] + '" data-c="' + e[0] + '" data-sh="' + e[1] + '" aria-label="' + e[0] + " " + e[1] + '"><i style="' + (m ? "background:" + m[0] + ";-webkit-background-clip:text;background-clip:text;color:transparent" : "color:" + TL.HEX[e[0]]) + '">' + word(all0) + "</i></button>"; }).join("");
    $(".nm2-cols").innerHTML = TL.COLORS.map(function (c) { return '<button type="button" data-c="' + c + '" data-sh="none" aria-label="' + c + '" style="--c:' + TL.HEX[c] + '"></button>'; }).join("");
    var vals = function () { var r = {}; dlg.querySelectorAll(".nm2-f input").forEach(function (i) { r[i.name] = i.value.trim(); }); return r; };
    // the font tiles are small ready pictures (font-pick.js): the font itself loads only when it is chosen
    var tiles = function (box, list, fall) {
      if (filled[box]) return; filled[box] = 1; var b = $(box);
      [""].concat(list).forEach(function (f) { var t = document.createElement("button"); t.type = "button"; t.className = "nm2-t" + ((o.newFonts || []).indexOf(f) >= 0 ? " nw" : ""); t.dataset.f = f; t.title = f || o.t.dflt; t.setAttribute("aria-label", f || o.t.dflt);
        if (!f) t.innerHTML = "<span>" + h(o.t.dflt) + "</span>"; else if (!window.FontPick || !FontPick.paint(t, f)) { t.innerHTML = "<span>" + fall + "</span>"; t.style.fontFamily = "'" + f + "'"; } b.appendChild(t); });
    };
    function show() {
      if (o.words) { var w = vals(); if (o.sizes) { st.size = Number(zr.value); $(".nm2-size b").textContent = zr.value + "%"; } dlg.querySelectorAll(".nm2-picks button").forEach(function (b) { var p = o.picks[b.dataset.i].v; b.classList.toggle("on", Object.keys(w).every(function (k) { return w[k] === p[k]; })); }); return o.live(w, st); }
      var v = vals(), all = Object.keys(v).map(function (k) { return v[k]; }).join(" "), kh = KH.test(all) || !LAT.test(all), en = LAT.test(all); st.size = Number(zr.value);
      $(".nm2-size b").textContent = zr.value + "%"; $(".nm2-sk").hidden = !kh; $(".nm2-se").hidden = !en; if (kh) tiles(".nm2-fk", o.kmFonts, "សុខា"); if (en) tiles(".nm2-fe", o.enFonts, "Sokha");
      dlg.querySelectorAll(".nm2-looks button,.nm2-cols button").forEach(function (b) { b.classList.toggle("on", (b.dataset.c || "") === (st.c || "") && (!st.c || (b.dataset.sh || "none") === (st.sh || "none"))); });
      $(".nm2-fk").querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.dataset.f === (st.fkm || "")); }); $(".nm2-fe").querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", b.dataset.f === (st.fen || "")); });
      o.live(v, st);
    }
    var done = function () { window.removeEventListener("resize", again); if (window.visualViewport) visualViewport.removeEventListener("resize", again); unspot(o.el); if (dlg.open) dlg.close(); dlg.remove(); }, cancel = function () { o.undo(); done(); }, again = function () { spot(dlg, o.el); };
    dlg.addEventListener("input", show);
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg) return cancel(); var c = e.target.closest(".nm2-looks button,.nm2-cols button"), f = e.target.closest(".nm2-t"), k = e.target.closest(".nm2-picks button");
      if (k) { dlg.querySelectorAll(".nm2-f input").forEach(function (i) { i.value = o.picks[k.dataset.i].v[i.name] || i.value; }); return show(); }
      if (c) { st.c = c.dataset.c || ""; st.sh = c.dataset.sh || ""; show(); } else if (f) { st[f.closest(".nm2-fk") ? "fkm" : "fen"] = f.dataset.f; show(); }
    });
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); cancel(); }); $(".nm2-c").onclick = cancel;
    $(".nm2-s").onclick = function () { var b = this; b.disabled = true; o.save(vals(), st).then(function (r) { return r.json(); }).then(function (j) { if (j.ok) location.reload(); else { appAlert(j.error || "Error"); b.disabled = false; } }).catch(function () { appAlert(o.t.err); b.disabled = false; }); };
    if (o.go) $(".nm2-go").onclick = function () {
      var b = this, w = vals(), same = Object.keys(w).every(function (k) { return w[k] === String(o.v[k] || "").trim(); }) && (!o.sizes || Number(zr.value) === o.st.size), off = function (t) { appAlert(t); b.disabled = false; }, top = window; b.disabled = true;
      try { if (window.top.location.origin === location.origin) top = window.top; } catch (e) {} // the page may stand in the preview's frame
      if (same) { b.disabled = false; top.location.href = o.go.url; return; }
      o.save(w, st).then(function (r) { return r.json(); }).then(function (j) { if (j.ok) top.location.href = o.go.url; else off(j.error || "Error"); }).catch(function () { off(o.t.err); });
    };
    window.addEventListener("resize", again); if (window.visualViewport) visualViewport.addEventListener("resize", again);
    show(); dlg.showModal(); $("h3").tabIndex = -1; $("h3").focus({ preventScroll: true }); setTimeout(again, 60); return dlg;
  }
  window.TextSheet = open; window.TextSheet.spot = spot; window.TextSheet.unspot = unspot;
})();
