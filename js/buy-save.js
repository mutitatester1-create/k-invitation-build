// Last page of a sale link (views/buy/done.ejs): "Save" keeps the login as a picture in the phone's photos. The picture
// is drawn here, in the browser: the password is never sent anywhere for it.
// iPhone Safari: the share sheet ("Save Image"). Android Chrome and computers: a download. Browsers inside Facebook,
// Messenger, Telegram ... often can't do either, so the picture is always shown too: press and hold it, or take a screenshot.
(function () {
  var box = document.getElementById("saveData"), btn = document.getElementById("saveLogin"), dlg = document.getElementById("saveDlg");
  if (!box || !btn || !dlg) return;
  var D = JSON.parse(box.textContent), ua = navigator.userAgent, pic = document.getElementById("savePic"), url = "", file = null, kept = false;
  var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var inside = /FBAN|FBAV|FB_IAB|Messenger|Instagram|Telegram|Line\/|TikTok|musical_ly|BytedanceWebview|; wv\)/i.test(ua) || !!(window.TelegramWebviewProxy || window.TelegramWebview) || (ios && !/Safari\//.test(ua));

  function draw() {
    var W = 1080, M = 80, c = document.createElement("canvas"), x = c.getContext("2d"), fam = getComputedStyle(document.body).fontFamily, rows = D.rows, H = 330 + rows.length * 200 + 190;
    c.width = W; c.height = H;
    function text(t, px, weight, color, y, font) { // one line, made smaller when it is too long
      var s = px; do { x.font = weight + " " + s + "px " + (font || fam); s -= 2; } while (x.measureText(t).width > W - 2 * M - 80 && s > 20);
      x.fillStyle = color; x.fillText(t, M + 40, y);
    }
    x.fillStyle = "#faf6f4"; x.fillRect(0, 0, W, H);
    x.fillStyle = "#8f1d33"; x.fillRect(0, 0, W, 250);
    text("K-Invitation", 68, 800, "#fff", 118); text(D.title, 40, 600, "#f6dfe3", 194);
    x.fillStyle = "#fff"; x.fillRect(M - 30, 290, W - 2 * M + 60, rows.length * 200 + 20);
    rows.forEach(function (r, i) {
      var y = 310 + i * 200;
      if (i) { x.fillStyle = "#eadfdb"; x.fillRect(M + 40, y, W - 2 * M - 80, 2); }
      text(r[0], 34, 500, "#7b6c68", y + 66); text(r[1], r[2] ? 68 : 46, 700, r[2] ? "#8f1d33" : "#241a1a", y + 142, r[2] ? "ui-monospace,Menlo,Consolas,monospace" : "");
    });
    text(D.note, 32, 500, "#7b6c68", H - 90);
    url = c.toDataURL("image/png"); pic.src = url;
    var b = atob(url.split(",")[1]), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    try { file = new File([a], D.file, { type: "image/png" }); } catch (e) { file = null; }
  }
  var fonts = document.fonts && document.fonts.load ? Promise.all(["700 46px ", "500 34px "].map(function (f) { return document.fonts.load(f + getComputedStyle(document.body).fontFamily, "ឈ្មោះគណនីAa"); })).catch(function () {}) : Promise.resolve();
  fonts.then(draw); // drawn before the press: the share sheet only opens right after a tap

  var help = document.getElementById("saveHold"), again = document.getElementById("saveAgain");
  function canShare() { try { return !!(file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) { return false; } }
  function send() {
    if (!url) draw();
    if (ios || inside) {
      if (canShare()) navigator.share({ files: [file] }).catch(function (e) { if (e.name !== "AbortError") again.hidden = true; });
      else again.hidden = true;
      return;
    }
    var a = document.createElement("a"); a.href = url; a.download = D.file; document.body.appendChild(a); a.click(); a.remove();
  }
  btn.addEventListener("click", function () { kept = true; if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); send(); });
  again.addEventListener("click", send);
  dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close ? dlg.close() : dlg.removeAttribute("open"); });
  help.hidden = !(inside || ios || /Android/.test(ua));

  // the password is shown once: ask before leaving when it was neither saved nor copied
  document.addEventListener("click", function (e) {
    var c = e.target.closest("[data-copy-text]"); if (c && c.dataset.copyText.indexOf(D.pw) >= 0) kept = true;
    var a = e.target.closest("a[href]"); if (!a || kept || a.target === "_blank" || a.download || !a.closest("body.area-buy")) return;
    e.preventDefault(); e.stopPropagation();
    window.appAsk(D.leave, { ok: D.go }).then(function (y) { if (y) { kept = true; location.href = a.href; } });
  }, true);
})();
