// Font pickers: each font's sample word comes from one small picture strip (tool/fonts/samples.mjs writes the strips and the list
// below), so no font is downloaded until it is chosen. A font that has no sample yet shows its own letters.
(function () {
  var D = {"v":"7bc71c46","km":["Khmer Kbach Style","Khmer OS Muol Light","Khmer OS Metal Chrieng","Khmer OS Classic","Khmer OS Niroth","Khmer OS Wat Phnom","Khmer OS Kien Svay","Moul","Moulpali","Koulen","Dangrek","Bokor","Taprom","Angkor","Fasthand","Preahvihear","Bayon","Chenla","Metal","Freehand","Koh Santepheap","Konkhmer Sleokchher","Kdam Thmor Pro","Odor Mean Chey","Battambang","Kantumruy Pro","Noto Serif Khmer","Hanuman","Siemreap","Suwannaphum","Nokora","Content","Noto Sans Khmer","Khmer"],"en":["Pinyon Script","Great Vibes","Playfair Display","Cormorant Garamond","Cinzel","Parisienne","Pacifico","Fredoka","Montserrat","Dancing Script","Alex Brush","Allura","Tangerine","Sacramento","Italianno","Rouge Script","Petit Formal Script","Mrs Saint Delafield","Monsieur La Doulaise","Imperial Script","WindSong","Corinthia","Marcellus","Bodoni Moda","Libre Baskerville","Cormorant Upright"]};
  // paint(button, font): true when the button now shows the font's sample picture
  function paint(b, f) {
    var k = (D.km || []).indexOf(f) >= 0 ? "km" : (D.en || []).indexOf(f) >= 0 ? "en" : ""; if (!k) return false;
    var i = D[k].indexOf(f), s = document.createElement("i"), n = D[k].length; s.className = "fpk"; s.setAttribute("aria-hidden", "true");
    s.style.cssText = "display:block;width:100%;max-width:92px;aspect-ratio:132/48;margin:0 auto;pointer-events:none;background:url('" + ((window.FONT_PICS || {})[k] || "/img/fontpick/" + k + ".webp") + "?v=" + D.v + "') 0 " + (100 * i / (n - 1)).toFixed(3) + "%/100% " + n * 100 + "% no-repeat";
    b.textContent = ""; b.appendChild(s); b.style.fontFamily = ""; return true;
  }
  window.FontPick = { paint: paint, data: D };
})();
