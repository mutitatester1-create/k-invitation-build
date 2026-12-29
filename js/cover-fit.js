// A cover card taller than the screen (a short phone, a small browser window): its contents shrink until the whole card fits, so the
// Open button is never cut off. Down to 72 %, or 58 % when the button itself would still be outside. Screens it already fits are untouched.
// In its own file so that published copies get it too (src/snapshot.js live()). The ceremony covers have their own (views/invite/page.ejs).
(function () {
  var c = document.querySelector("#cover .cover-card"), i = c && c.querySelector(".cover-inner"), b = i && i.querySelector(".btn-open");
  if (!b || document.body.classList.contains("layout-ceremony")) return;
  var kit = document.body.classList.contains("layout-artkit");
  function fit() {
    if (document.body.classList.contains("opened")) return;
    i.style.zoom = ""; var H = innerHeight, z = 1;
    // the button's end when the card stands in the middle; measured against the card, so a card that moves while it opens is right too
    function out() { var r = c.getBoundingClientRect(), k = r.height / c.offsetHeight || 1; return (H - c.offsetHeight) / 2 + (b.getBoundingClientRect().bottom - r.top) / k > H - 12; }
    if (kit) { // these covers fill the screen and open with a tap anywhere (no button): the guest's name box stays inside the frame
      var g = i.querySelector(".c-guest"), z0 = parseFloat(getComputedStyle(i).zoom) || 1, r = c.getBoundingClientRect();
      for (z = z0; g && z > z0 * 0.7 && g.getBoundingClientRect().bottom - r.top > r.height * 0.93; ) { z -= 0.03; i.style.zoom = z.toFixed(3); }
      return;
    }
    if (c.offsetHeight <= H) return;
    var ih = i.offsetHeight; z = Math.max(0.72, (ih - (c.offsetHeight - H)) / ih); i.style.zoom = z.toFixed(3);
    for (var k = 0; k < 7 && z > 0.58 && out(); k++) { z = Math.max(0.58, z - 0.03); i.style.zoom = z.toFixed(3); }
  }
  fit(); addEventListener("resize", fit); addEventListener("load", fit); if (document.fonts) document.fonts.ready.then(fit);
})();
