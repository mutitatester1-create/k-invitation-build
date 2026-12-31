// A referrer's card and A4 QR poster (views/dash/partner-banner.ejs): drawn here, shown as pictures, saved as PNG or printed.
(function () {
  var D = JSON.parse(document.getElementById("pbData").textContent), img = document.getElementById("pbImg");
  var W = 1654, H = 2339, RED = "#8f1d33", INK = "#2b2222", MUTED = "#7b6c68", KH = "'Kantumruy Pro', 'Noto Sans Khmer', sans-serif", HEAD = "Moul, 'Kantumruy Pro', serif";
  // the logo comes from the CDN or the Space: asked for with CORS, else the finished picture could not be saved. If that fails: this site's address
  function logoOf() { var own = function (s) { return s && "/uploads/partners/" + s.split("?")[0].split("/").pop(); }; return load(D.logo, 1).then(function (i) { return i || load(own(D.logo)); }).then(function (i) { return i || load(own(D.logo96)); }); }
  function load(src, far) { return new Promise(function (ok) { if (!src) return ok(null); var i = new Image(); if (far) i.crossOrigin = "anonymous"; i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function fit(x, t, weight, px, font, max) { var s = px; do { x.font = weight + " " + s + "px " + font; s -= 2; } while (x.measureText(t).width > max && s > 18); }
  function center(x, t, y, weight, px, font, color, max) { fit(x, t, weight, px, font, max || W - 200); x.fillStyle = color; x.textAlign = "center"; x.fillText(t, W / 2, y); }
  function round(x, l, t, w, h, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }
  function cover(x, im, l, t, s) { var k = Math.max(s / im.width, s / im.height), w = im.width * k, h = im.height * k; x.drawImage(im, l + (s - w) / 2, t + (s - h) / 2, w, h); }

  // the QR itself: q pixels wide at l,t with its quiet zone; whole-pixel squares, so it stays sharp and easy to scan
  function drawQr(x, l, t, q) {
    var n = D.qr.n, cell = q / (n + 8); x.fillStyle = "#000";
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (D.qr.bits.charAt(r * n + k) === "1") x.fillRect(Math.floor(l + (k + 4) * cell), Math.floor(t + (r + 4) * cell), Math.ceil(cell), Math.ceil(cell));
  }
  // words broken into at most two lines that fit (Khmer has no spaces inside a name, so a long one just gets smaller)
  function lines(x, t, max, font, px, weight) {
    x.font = weight + " " + px + "px " + font; if (x.measureText(t).width <= max || t.indexOf(" ") < 0) return [t];
    var w = t.split(" "), best = null;
    for (var i = 1; i < w.length; i++) { var a = w.slice(0, i).join(" "), b = w.slice(i).join(" "), m = Math.max(x.measureText(a).width, x.measureText(b).width); if (!best || m < best.m) best = { m: m, l: [a, b] }; }
    return best.l;
  }

  // one card, 90 x 54 mm at 600 dots per inch
  var CW = 2126, CH = 1276;
  function drawCard(logo, icon) {
    var c = document.createElement("canvas"), x = c.getContext("2d"), P = 1130, mid = P / 2, max = P - 170; c.width = CW; c.height = CH;
    x.fillStyle = "#faf6f4"; x.fillRect(0, 0, CW, CH);
    var g = x.createLinearGradient(0, 0, P, CH); g.addColorStop(0, "#9a2039"); g.addColorStop(1, "#651223"); x.fillStyle = g; x.fillRect(0, 0, P, CH);
    x.fillStyle = "#d8b365"; x.fillRect(P, 0, 12, CH);
    // left: who gives the card, and what it is for
    var im = logo || icon, s = 270, lt = 120; if (im) { x.save(); x.fillStyle = "#fff"; round(x, mid - s / 2 - 12, lt - 12, s + 24, s + 24, 62); x.fill(); round(x, mid - s / 2, lt, s, s, 52); x.clip(); cover(x, im, mid - s / 2, lt, s); x.restore(); }
    x.textAlign = "center"; x.fillStyle = "#fff";
    var nm = lines(x, D.brand, max, KH, 104, "700"), y = nm.length > 1 ? 520 : 560;
    nm.forEach(function (l, i) { fit(x, l, "700", nm.length > 1 ? 88 : 104, KH, max); x.fillText(l, mid, y + i * 108); });
    if (D.phone) { fit(x, D.phone, "500", 70, KH, max); x.fillStyle = "#f3d9a4"; x.fillText(D.phone, mid, nm.length > 1 ? 735 : 675); }
    x.fillStyle = "rgba(216,179,101,.75)"; x.fillRect(mid - 150, 800, 300, 5);
    x.fillStyle = "#fff"; fit(x, "លិខិតអញ្ជើញអនឡាញ", "400", 84, HEAD, max); x.fillText("លិខិតអញ្ជើញអនឡាញ", mid, 945);
    x.fillStyle = "#f6dfe3"; fit(x, "មង្គលការ · ខួបកំណើត · ឡើងផ្ទះ · បុណ្យ", "500", 54, KH, max); x.fillText("មង្គលការ · ខួបកំណើត · ឡើងផ្ទះ · បុណ្យ", mid, 1065);
    x.fillText("Online invitations", mid, 1150);
    // right: the QR
    var R = P + 12, rw = CW - R, rm = R + rw / 2, Q = 780, qt = 215;
    x.fillStyle = RED; fit(x, "ស្កេនទីនេះ", "400", 78, HEAD, rw - 120); x.fillText("ស្កេនទីនេះ", rm, 145);
    x.fillStyle = "#fff"; round(x, rm - Q / 2, qt, Q, Q, 44); x.fill(); x.lineWidth = 8; x.strokeStyle = RED; x.stroke(); drawQr(x, rm - Q / 2, qt, Q);
    x.fillStyle = INK; fit(x, "ដើម្បីបង្កើតលិខិតរបស់អ្នក", "600", 58, KH, rw - 110); x.fillText("ដើម្បីបង្កើតលិខិតរបស់អ្នក", rm, 1095);
    x.fillStyle = RED; fit(x, D.host, "700", 62, KH, rw - 110); x.fillText(D.host, rm, 1185);
    return c;
  }
  // ten of them on an A4 sheet at 300 dots per inch, edge to edge, with cutting marks outside the cards
  function drawSheet(card) {
    var c = document.createElement("canvas"), x = c.getContext("2d"), w = 1063, h = 638; c.width = 2480; c.height = 3508;
    var l = Math.round((c.width - 2 * w) / 2), t = Math.round((c.height - 5 * h) / 2), i;
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high";
    for (i = 0; i < 10; i++) x.drawImage(card, l + (i % 2) * w, t + Math.floor(i / 2) * h, w, h);
    x.fillStyle = "#777";
    for (i = 0; i <= 2; i++) { x.fillRect(l + i * w - 1, t - 90, 2, 70); x.fillRect(l + i * w - 1, t + 5 * h + 20, 2, 70); }
    for (i = 0; i <= 5; i++) { x.fillRect(l - 90, t + i * h - 1, 70, 2); x.fillRect(l + 2 * w + 20, t + i * h - 1, 70, 2); }
    return c;
  }

  function draw(logo, icon) {
    var c = document.createElement("canvas"), x = c.getContext("2d"); c.width = W; c.height = H;
    x.fillStyle = "#faf6f4"; x.fillRect(0, 0, W, H);
    // top band: the partner
    var g = x.createLinearGradient(0, 0, W, 520); g.addColorStop(0, "#8f1d33"); g.addColorStop(1, "#6d1526"); x.fillStyle = g; x.fillRect(0, 0, W, 520);
    var top = 150;
    if (logo) { x.save(); x.fillStyle = "#fff"; round(x, W / 2 - 130, 70, 260, 260, 44); x.fill(); round(x, W / 2 - 116, 84, 232, 232, 34); x.clip(); cover(x, logo, W / 2 - 116, 84, 232); x.restore(); top = 420; }
    center(x, D.brand, logo ? top : 260, "700", logo ? 76 : 96, KH, "#fff", W - 240);
    if (D.phone) center(x, D.phone, logo ? top + 70 : 360, "500", 52, KH, "#f6dfe3");
    // headline
    center(x, "ស្កេន ដើម្បីបង្កើតលិខិតអញ្ជើញអនឡាញ", 680, "400", 66, HEAD, RED, W - 220);
    center(x, "Scan to make your online invitation", 770, "600", 50, KH, INK);
    // the QR
    var Q = 980, ql = (W - Q) / 2, qt = 840;
    x.fillStyle = "#fff"; round(x, ql - 30, qt - 30, Q + 60, Q + 60, 48); x.fill(); x.lineWidth = 10; x.strokeStyle = RED; x.stroke();
    drawQr(x, ql, qt, Q);
    // what it makes, three steps
    center(x, "អាពាហ៍ពិពាហ៍ · ខួបកំណើត · ឡើងផ្ទះថ្មី · បុណ្យ", 1960, "600", 50, KH, INK);
    center(x, "Wedding · Birthday · Housewarming · Ceremony", 2030, "500", 40, KH, MUTED);
    // bottom band: the site
    x.fillStyle = "#f1e6e1"; x.fillRect(0, H - 220, W, 220);
    var label = D.host, lw; x.font = "700 56px " + KH; lw = x.measureText(label).width;
    var lx = (W - lw - 110) / 2;
    if (icon) x.drawImage(icon, lx, H - 152, 84, 84);
    x.fillStyle = RED; x.textAlign = "left"; x.fillText(label, lx + 110, H - 92);
    return c;
  }

  var fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load("400 60px Moul", "ស្កេន"), document.fonts.load("700 60px 'Kantumruy Pro'", "ខ្មែរAa"), document.fonts.load("500 60px 'Kantumruy Pro'", "ខ្មែរAa")]).catch(function () {}) : Promise.resolve();
  Promise.all([fonts, logoOf(), load("/img/icon.svg")]).then(function (a) {
    var card = D.kind === "card" ? drawCard(a[1], a[2]) : null, sheet = card ? drawSheet(card) : draw(a[1], a[2]), url, own, small = document.getElementById("pbCard");
    try { url = sheet.toDataURL("image/png"); own = card ? card.toDataURL("image/png") : url; } catch (e) { return; }
    img.src = url; img.hidden = false; document.getElementById("pbWait").hidden = true; if (small) { small.src = own; small.hidden = false; }
    var png = document.getElementById("pbPng"); png.href = own; png.removeAttribute("aria-disabled");
    var pr = document.getElementById("pbPrint"); pr.disabled = false; pr.onclick = function () { window.print(); };
    document.body.setAttribute("data-ready", "1");
  });
})();
