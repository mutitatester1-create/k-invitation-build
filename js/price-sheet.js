// Admin > Price sheets and Partner > Prices: draws the prices as pictures (2160 px wide, sharp on any phone) and saves, shares or copies them.
(function () {
  "use strict";
  var D = JSON.parse(document.getElementById("psData").textContent), W = 1080, K = 2, RED = "#8f1d33", INK = "#2b2222", MUTED = "#7b6c68", GOLD = "#c79a45", BG = "#fbf7f4", LINE = "#eadfd9", GREEN = "#23804d";
  var KH = "'Kantumruy Pro','Noto Sans Khmer',sans-serif", HEAD = "Moul,'Kantumruy Pro',serif", $ = function (s, r) { return (r || document).querySelector(s); }, all = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var T = {
    km: { title: "តារាងតម្លៃ", ptitle: "តម្លៃសម្រាប់ដៃគូ", sub: "លិខិតអញ្ជើញអនឡាញ · បង់តែម្តងក្នុងមួយលិខិត", off: function (n) { return "បញ្ចុះ " + n + "% លើកញ្ចប់ធម្មតា"; }, guests: "ភ្ញៀវ", photos: "រូបភាព", time: "អនឡាញ", videos: "វីដេអូ", unl: "មិនកំណត់", ever: "រហូត", noVid: "គ្មានវីដេអូ",
      popular: "ពេញនិយម", own: "សម្រាប់តែអ្នក", free: "ឥតគិតថ្លៃ", until: "ដល់ថ្ងៃ ", price: "តម្លៃ", normal: "តម្លៃធម្មតា", yours: "តម្លៃរបស់អ្នក", names: "ឈ្មោះភ្ញៀវ", f: { gift_qr: "QR ចំណងដៃ KHQR", music_upload: "ដាក់ចម្រៀងផ្ទាល់ខ្លួន", ledger: "សៀវភៅកត់ចំណងដៃ", import: "នាំចូលភ្ញៀវពី Excel", checkin: "ស្កេន QR ចូលកម្មវិធី", custom_slug: "តំណតាមឈ្មោះអ្នក", priority: "ជំនួយអាទិភាព" },
      allT: "គ្រប់កញ្ចប់មាន", all: ["តំណផ្ទាល់ខ្លួនសម្រាប់ភ្ញៀវម្នាក់ៗ", "ភ្ញៀវបញ្ជាក់ការចូលរួម និងផ្ញើពាក្យជូនពរ", "ផែនទី និងរាប់ថយក្រោយ", "បង់ប្រាក់តាម KHQR ដោយងាយស្រួល"],
      pT: "របៀបទិញជូនអតិថិជន", p: function (n, o) { return ["បង់ប្រាក់តាម KHQR ពីគណនីដៃគូរបស់អ្នក", "កញ្ចប់បើកលើលិខិតរបស់អតិថិជនភ្លាម"].concat(o ? ["កញ្ចប់ «សម្រាប់តែអ្នក» មានតម្លៃពិសេសរួចហើយ"] : []).concat(["ឬណែនាំអតិថិជនតាមតំណរបស់អ្នក ហើយទទួលបាន " + n + "% ពេលគេបង់ប្រាក់"]); }, start: "ចាប់ផ្តើមបង្កើតដោយឥតគិតថ្លៃ", date: "តម្លៃគិតត្រឹម " },
    en: { title: "Price list", ptitle: "Partner prices", sub: "Online invitations · pay once for each invitation", off: function (n) { return n + "% off the normal packages"; }, guests: "guests", photos: "photos", time: "Online", videos: "video", unl: "Unlimited", ever: "Forever", noVid: "no video",
      popular: "Popular", own: "Just for you", free: "Free", until: "until ", price: "Price", normal: "Normal price", yours: "Your price", names: "Guest names", f: { gift_qr: "Gift KHQR", music_upload: "Your own music", ledger: "Gift ledger", import: "Guests from Excel", checkin: "QR check-in", custom_slug: "Link with your name", priority: "Priority support" },
      allT: "Every package has", all: ["A personal link for each guest", "Attendance replies and wishes from guests", "Map and countdown", "Easy payment by KHQR"],
      pT: "Buying for your customer", p: function (n, o) { return ["Pay by KHQR from your own partner account", "The package turns on for the customer's invitation at once"].concat(o ? ["“Just for you” packages already have a special price"] : []).concat(["Or send customers your link and earn " + n + "% when they pay"]); }, start: "Start making yours for free", date: "Prices as of " } };
  var num = function (n, l) { var s = String(n).replace(/\B(?=(\d{3})+$)/g, ","); return l === "km" ? s.replace(/\d/g, function (c) { return "០១២៣៤៥៦៧៨៩"[c]; }) : s; }, usd = function (n) { return "$" + (n % 1 ? n.toFixed(2) : n); };
  // words of a line; Khmer has no spaces between words, so the browser's own word finder is used
  function words(t, l) { try { return Array.from(new Intl.Segmenter(l, { granularity: "word" }).segment(t)).map(function (x) { return x.segment; }); } catch (e) { return t.split(/(?= )/); } }
  function wrap(x, t, max, l) { var out = [], cur = ""; words(t, l).forEach(function (w) { if (cur && x.measureText(cur + w).width > max) { out.push(cur.trim()); cur = w.replace(/^ /, ""); } else cur += w; }); if (cur.trim()) out.push(cur.trim()); if (!out.length) throw new Error("no words: " + t); return out; }
  function box(x, l, t, w, h, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }
  function put(x, t, px, py, size, weight, color, align, max, font) { do { x.font = weight + " " + size + "px " + (font || KH); } while (max && x.measureText(t).width > max && --size > 14); x.fillStyle = color; x.textAlign = align || "left"; x.fillText(t, px, py); return x.measureText(t).width; }
  function tick(x, cx, cy, s) { x.strokeStyle = GREEN; x.lineWidth = s / 4; x.lineCap = x.lineJoin = "round"; x.beginPath(); x.moveTo(cx - s * .5, cy); x.lineTo(cx - s * .12, cy + s * .36); x.lineTo(cx + s * .55, cy - s * .4); x.stroke(); }
  function tag(x, t, l, mid, bg, fg) { x.font = "600 23px " + KH; var w = x.measureText(t).width + 30; x.fillStyle = bg; box(x, l, mid - 21, w, 42, 21); x.fill(); put(x, t, l + 15, mid + 8, 23, "600", fg); return w; }
  function head(x, t, P, icon) {
    var h = P && P.name ? 350 : 300, g = x.createLinearGradient(0, 0, W, h); g.addColorStop(0, "#9a2039"); g.addColorStop(1, "#651223"); x.fillStyle = g; x.fillRect(0, 0, W, h); x.fillStyle = GOLD; x.fillRect(0, h, W, 7);
    if (icon) x.drawImage(icon, 50, 42, 62, 62); put(x, "K-Invitation", icon ? 128 : 50, 86, 38, "700", "#fff"); put(x, D.host, W - 50, 84, 29, "500", "#f3d9a4", "right");
    put(x, P ? t.ptitle : t.title, W / 2, 200, 62, "400", "#fff", "center", W - 120, HEAD); put(x, P ? t.off(P.rate) : t.sub, W / 2, 262, 31, "500", "#f6dfe3", "center", W - 100);
    if (P && P.name) put(x, P.name, W / 2, 318, 36, "700", "#f3d9a4", "center", W - 140); return h + 7;
  }
  function foot(x, t, y, l, P) { x.fillStyle = "#f3e8e2"; x.fillRect(0, y, W, 150); put(x, P ? D.host : t.start + " · " + D.host, W / 2, y + 66, 36, "700", RED, "center", W - 90); put(x, t.date + (l === "km" ? D.today : D.todayEn), W / 2, y + 114, 25, "500", MUTED, "center"); return y + 150; }
  var counts = function (p, t, l) { return [p.guests ? num(p.guests, l) + " " + t.guests : t.guests + " " + t.unl, p.photos ? num(p.photos, l) + " " + t.photos : t.photos + " " + t.unl, p.forever ? t.time + t.ever : (l === "km" ? t.time + " " + p.time : p.timeEn + " online"), p.videos ? num(p.videos, l) + " " + t.videos + (l === "en" && p.videos > 1 ? "s" : "") : t.noVid].map(function (s, i) { return i === 2 && p.forever ? (l === "km" ? t.time + t.ever : "online forever") : l === "en" && i < 2 && /Unlimited/.test(s) ? "unlimited " + (i ? t.photos : t.guests) : s; }); };

  function shortOne(x, t, l, rows, P, y) {
    var gap = 20, h = Math.max(158, Math.min(205, (1350 - y - 150 - 60 - gap * (rows.length - 1)) / rows.length)); y += 32;
    rows.forEach(function (p) {
      var hot = P ? p.own : p.popular, mid = y + h / 2, was = P ? (p.pay < p.price ? p.price : null) : p.was; x.fillStyle = "#fff"; box(x, 40, y, W - 80, h, 20); x.fill(); x.lineWidth = hot ? 4 : 2; x.strokeStyle = hot ? GOLD : LINE; x.stroke();
      var pr = P ? p.pay : p.price, free = !(pr > 0), pw = put(x, free ? t.free : usd(pr), W - 74, was ? mid + 34 : mid + (free ? 14 : 24), free ? 42 : 68, "700", RED, "right");
      if (was) { var ww = put(x, usd(was), W - 74, mid - 34, 34, "500", MUTED, "right"); x.fillStyle = MUTED; x.fillRect(W - 74 - ww - 4, mid - 46, ww + 8, 3); pw = Math.max(pw, ww); }
      var nw = put(x, l === "km" ? p.km : p.en, 74, mid - 22, 44, "700", INK, "left", 430); if (hot) tag(x, P ? t.own : t.popular, 74 + nw + 20, mid - 37, "#fbf0da", "#7c5713");
      var c = counts(p, t, l), max = W - 80 - 68 - pw - 30; x.font = "500 28px " + KH; var line = c.join(" · ");
      if (!P && p.was && (l === "km" ? p.until : p.untilEn)) { put(x, line, 74, mid + 26, 28, "500", MUTED, "left", max); put(x, t.until + (l === "km" ? p.until : p.untilEn), 74, mid + 62, 25, "600", RED, "left", max); }
      else if (x.measureText(line).width <= max) put(x, line, 74, mid + 38, 28, "500", MUTED); else { put(x, c.slice(0, 2).join(" · "), 74, mid + 24, 27, "500", MUTED, "left", max); put(x, c.slice(2).join(" · "), 74, mid + 62, 27, "500", MUTED, "left", max); }
      y += h + gap;
    });
    return Math.max(y + 12, 1200);
  }
  function detailOne(x, t, l, rows, P, y) {
    var L0 = 36, R0 = W - 36, lab = rows.length > 5 ? 250 : 300, cw = (R0 - L0 - lab) / rows.length, top = y + 32, mark = [], cx = function (i) { return L0 + lab + cw * (i + .5); };
    var heads = rows.map(function (p) { x.font = "700 31px " + KH; return wrap(x, l === "km" ? p.km : p.en, cw - 14, l); }), hh = 78 + 36 * Math.max.apply(null, heads.map(function (a) { return a.length; }));
    var R = [[P ? t.yours : t.price, function (p) { return { b: (P ? p.pay : p.price) > 0 ? usd(P ? p.pay : p.price) : t.free }; }, 96]];
    if (P) R.unshift([t.normal, function (p) { return p.own ? null : { s: usd(p.price), x: p.pay < p.price }; }]); else if (rows.some(function (p) { return p.was; })) R.unshift([t.normal, function (p) { return p.was ? { s: usd(p.was), x: 1 } : null; }]);
    R.push([t.names, function (p) { return { s: p.guests ? num(p.guests, l) : t.unl }; }], [l === "km" ? t.photos : "Photos", function (p) { return { s: p.photos ? num(p.photos, l) : t.unl }; }], [t.time, function (p) { return { s: p.forever ? t.ever : l === "km" ? p.time : p.timeEn }; }], [l === "km" ? t.videos : "Videos", function (p) { return p.videos ? { s: num(p.videos, l) } : null; }]);
    Object.keys(rows[0].f).forEach(function (k) { if (rows.some(function (p) { return p.f[k]; })) R.push([t.f[k], function (p) { return p.f[k] ? 1 : null; }]); });
    x.font = "600 27px " + KH; var tall = R.map(function (r) { var ls = wrap(x, r[0], lab - 34, l); return { ls: ls, h: Math.max(r[2] || 70, 34 + 36 * ls.length) }; }), H = hh + tall.reduce(function (s, r) { return s + r.h; }, 0);
    x.fillStyle = "#fff"; box(x, L0, top, R0 - L0, H, 20); x.fill();
    rows.forEach(function (p, i) { if (P ? p.own : p.popular) { x.save(); box(x, L0, top, R0 - L0, H, 20); x.clip(); x.fillStyle = "#fdf6e8"; x.fillRect(L0 + lab + cw * i, top, cw, H); x.fillStyle = GOLD; x.fillRect(L0 + lab + cw * i, top, cw, 8); x.restore(); mark.push(i); } });
    rows.forEach(function (p, i) { var hot = mark.indexOf(i) >= 0, a = heads[i], yy = top + (hh - a.length * 36) / 2 + 26 + (hot ? 12 : 0); if (hot) put(x, P ? t.own : t.popular, cx(i), top + 40, 21, "600", "#7c5713", "center", cw - 10); a.forEach(function (s, k) { put(x, s, cx(i), yy + k * 36, 31, "700", INK, "center", cw - 10); }); });
    var yy = top + hh;
    R.forEach(function (r, k) { var h = tall[k].h, m = yy + h / 2; x.fillStyle = LINE; x.fillRect(L0 + 14, yy, R0 - L0 - 28, 2); tall[k].ls.forEach(function (s, j) { put(x, s, L0 + 22, m + 10 - (tall[k].ls.length - 1) * 18 + j * 36, 27, "600", INK); });
      rows.forEach(function (p, i) { var v = r[1](p), c = cx(i); if (v === 1) return tick(x, c, m, 26); if (!v) { x.fillStyle = "#cdbfb9"; x.fillRect(c - 11, m - 2, 22, 4); return; }
        if (v.b) return put(x, v.b, c, m + 15, 42, "700", RED, "center", cw - 12); var w = Math.min(put(x, v.s, c, m + 10, 28, "500", v.x ? MUTED : INK, "center", cw - 12), cw - 12); if (v.x) { x.fillStyle = MUTED; x.fillRect(c - w / 2 - 4, m - 1, w + 8, 3); } }); yy += h; });
    x.lineWidth = 2; x.strokeStyle = LINE; box(x, L0, top, R0 - L0, H, 20); x.stroke(); yy += 62;
    if (!P) rows.forEach(function (p) { var un = l === "km" ? p.until : p.untilEn; if (p.was && un) { put(x, (l === "km" ? p.km : p.en) + " " + usd(p.price) + " " + t.until + un, L0 + 22, yy, 27, "600", RED, "left", R0 - L0 - 40); yy += 48; } }); if (!P && rows.some(function (p) { return p.was && p.until; })) yy += 14;
    put(x, P ? t.pT : t.allT, L0 + 22, yy, 34, "700", RED); yy += 52;
    (P ? t.p(P.rate, mark.length) : t.all).forEach(function (s) { tick(x, L0 + 36, yy - 9, 22); x.font = "500 29px " + KH; wrap(x, s, R0 - L0 - 90, l).forEach(function (w) { put(x, w, L0 + 66, yy, 29, "500", INK); yy += 44; }); yy += 4; });
    return yy + 6;
  }
  function draw(kind, who, l, pid, icon) {
    var P = who === "partner" ? D.partners.filter(function (p) { return p.id === pid; })[0] : null, rows = P ? P.rows : D.customer, t = T[l], c = document.createElement("canvas"), x, y; c.width = W * K; c.height = 3400 * K; x = c.getContext("2d"); x.scale(K, K); x.fillStyle = BG; x.fillRect(0, 0, W, 3400);
    y = head(x, t, P, icon); y = (kind === "short" ? shortOne : detailOne)(x, t, l, rows, P, y); y = Math.ceil(foot(x, t, y, l, P));
    var o = document.createElement("canvas"); o.width = c.width; o.height = y * K; o.getContext("2d").drawImage(c, 0, 0); c.width = c.height = 0; return o;
  }
  var who = /[?&]p=/.test(location.search) ? "partner" : "customer", lang = "km", icon = null, turn = 0, sel = $("#psPartner select"), files = {};
  var canShare = function (f) { try { return !!(navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { return false; } };
  function mark(root, key, v) { all("[data-" + key + "]", root).forEach(function (b) { b.setAttribute("aria-selected", String(b.dataset[key] === v)); }); }
  function show() {
    var my = ++turn; mark($("#psWho"), "who", who); mark($("#psLang"), "lang", lang); $("#psPartner").hidden = who !== "partner" || sel.options.length < 2; document.body.removeAttribute("data-ready");
    return Promise.all(all(".ps-card").map(function (card) { var kind = card.dataset.kind, save = $("[data-do=save]", card); save.disabled = true;
      return new Promise(function (ok) { draw(kind, who, lang, Number(sel.value), icon).toBlob(ok, "image/png"); }).then(function (b) { if (my !== turn || !b) return;
        var f = files[kind] = new File([b], ["k-invitation-price", who, kind, lang].join("-") + ".png", { type: "image/png" }), im = $("img", card); if (im.src) URL.revokeObjectURL(im.src); im.src = URL.createObjectURL(b); im.hidden = false; save.disabled = false;
        $("[data-do=share]", card).hidden = !canShare(f); $("[data-do=copy]", card).hidden = !(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) || canShare(f) && matchMedia("(pointer:coarse)").matches; }); })).then(function () { if (my === turn) document.body.setAttribute("data-ready", "1"); });
  }
  $("#psWho").addEventListener("click", function (e) { var b = e.target.closest("[data-who]"); if (b) { who = b.dataset.who; show(); } }); $("#psLang").addEventListener("click", function (e) { var b = e.target.closest("[data-lang]"); if (b) { lang = b.dataset.lang; show(); } }); sel.addEventListener("change", show);
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-do]"), f = b && files[b.closest(".ps-card").dataset.kind]; if (!f) return; var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (b.dataset.do === "share" || (b.dataset.do === "save" && ios && canShare(f))) return void navigator.share({ files: [f] }).catch(function () {}); // iPhone: its own sheet has "Save Image"
    if (b.dataset.do === "save") { var a = document.createElement("a"); a.href = $("img", b.closest(".ps-card")).src; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); return; }
    var s = $("span", b), old = s.textContent; navigator.clipboard.write([new ClipboardItem({ "image/png": f })]).then(function () { s.textContent = "✓"; }, function () { s.textContent = "✕"; }).then(function () { setTimeout(function () { s.textContent = old; }, 1400); });
  });
  var fonts = document.fonts && document.fonts.load ? Promise.all([["400", "Moul"], ["500", "Kantumruy Pro"], ["600", "Kantumruy Pro"], ["700", "Kantumruy Pro"]].map(function (f) { return document.fonts.load(f[0] + " 40px '" + f[1] + "'", "តម្លៃ$1Aa"); })).catch(function () {}) : Promise.resolve();
  var logo = new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = "/img/icon.svg"; });
  Promise.all([fonts, logo]).then(function (a) { icon = a[1]; show(); });
})();
