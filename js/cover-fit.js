// A cover card taller than the screen (a short phone, a small browser window): its contents shrink until the whole card fits, so the
// Open button is never cut off. Down to 72 %, or 58 % when the button itself would still be outside. Screens it already fits are untouched.
// In its own file so that published copies get it too (src/snapshot.js live()). The ceremony covers have their own (views/invite/page.ejs).
(function () {
  // two languages: "Khmer date · Khmer time" over "English date · English time", instead of five short lines (owner 2027-01-02)
  function dates(d) {
    var km = d && d.querySelectorAll(":scope>.km"), en = d && d.querySelectorAll(":scope>.en");
    if (km && km.length === 2 && en.length === 2) { km[0].textContent += " · " + km[1].textContent; en[0].textContent += " · " + en[1].textContent; d.textContent = ""; d.appendChild(km[0]); d.appendChild(en[0]); }
  }
  function keep(f) { f(); addEventListener("resize", f); addEventListener("load", f); if (document.fonts) document.fonts.ready.then(f); }
  dates(document.querySelector("#cover.cover-photo .c-date"));
  // the flower stage (no photo yet, public/img/default/wedding-stage.webp, 1080 x 1920, shown as "cover"): the words fill its
  // empty panel (22 % to 80 % of its height), smaller when they are many and larger on a tablet
  var s = document.querySelector(".stage-bg #cover.cover-photo"), st = s && s.querySelector(".cp-top"), sb = s && s.querySelector(".cp-bottom");
  if (st && sb) {
    return keep(function () {
      if (document.body.classList.contains("opened")) return;
      st.style.zoom = sb.style.zoom = ""; s.style.padding = "0"; st.style.padding = sb.style.padding = "0 8px"; st.style.margin = sb.style.margin = "0 auto";
      var W = s.clientWidth, H = s.clientHeight, k = Math.max(W / 1080, H / 1920), top = H / 2 - 0.28 * 1920 * k, bot = H / 2 + 0.3 * 1920 * k, wide = Math.min(W - 24, 630 * k), z = 1;
      function set(v) { z = v; st.style.zoom = sb.style.zoom = v.toFixed(3); st.style.width = sb.style.width = wide / v + "px"; }
      function tall() { return sb.getBoundingClientRect().bottom - st.getBoundingClientRect().top; }
      set(1); var room = (bot - top) * (W > 700 ? 0.78 : 0.86); 
      function fill() { for (var n = 0; n < 5; n++) set(Math.max(0.5, Math.min(W > 700 ? 1.9 : 1.12, z * room / tall()))); }
      fill(); var hl = st.querySelector(".c-headline"); if (hl) { hl.dispatchEvent(new Event("rebend")); fill(); } // the arched title measures itself again at this size
      var gap = top + bot - H + (W > 700 ? 70 : 0); // (the arched title rises a little above its own line)
       s.style.padding = gap > 0 ? gap + "px 0 0" : "0 0 " + -gap + "px"; // centred on the panel, not on the screen
    });
  }
  var c = document.querySelector("#cover .cover-card"), i = c && c.querySelector(".cover-inner"), b = i && i.querySelector(".btn-open");
  if (!b || document.body.classList.contains("layout-ceremony")) return;
  dates(i.querySelector(".c-date"));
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
    // a card that is always as tall as the screen (the CINE sets): what does not fit runs out of it above and below, so the contents
    // are measured against the room inside its border (owner 2027-01-02: the photo and the Open button were cut)
    var s = getComputedStyle(c), room = c.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom), zb = parseFloat(getComputedStyle(i).zoom) || 1;
    function tall() { return i.getBoundingClientRect().height * (c.offsetHeight / (c.getBoundingClientRect().height || 1)); }
    if (c.offsetHeight <= H + 1 && document.body.classList.contains("layout-cine")) {
      for (var n = 0; n < 6 && tall() > room + 1 && zb > 0.45; n++) { zb = Math.max(0.45, zb * Math.min(0.99, room / tall())); i.style.zoom = zb.toFixed(3); }
      return;
    }
    if (c.offsetHeight <= H) return;
    var ih = i.offsetHeight; z = Math.max(0.72, (ih - (c.offsetHeight - H)) / ih); i.style.zoom = z.toFixed(3);
    for (var k = 0; k < 7 && z > 0.58 && out(); k++) { z = Math.max(0.58, z - 0.03); i.style.zoom = z.toFixed(3); }
  }
  keep(fit);
})();
