// HANGING LETTERS: every .hgt text gets solid gold letters (gold3d.js) laid over it, hanging on threads from the ceiling. Drawn once;
// the swing is CSS (transform and opacity only), so it costs a phone nothing while reading. A tap sets the words swinging.
(() => {
  const root = document.querySelector(".hg3"); if (!root || !window.Gold3D) return;
  // behind the cover the page stands at its top, also after a reload from further down (see walk.js)
  if (document.getElementById("cover")) { try { history.scrollRestoration = "manual"; } catch {} const top = () => { if (!document.body.classList.contains("opened") && scrollY) scrollTo({ top: 0, behavior: "instant" }); }; top(); addEventListener("load", top); addEventListener("scroll", top, { passive: true }); }
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, metal = root.dataset.metal || "gold", SW = [];
  const deep = Gold3D.deep;
  function build() {
    root.querySelectorAll(".hg3-w").forEach((w) => w.remove()); SW.length = 0;
    root.classList.remove("ready");
    const dpr = Math.min(2.5, devicePixelRatio || 1);
    root.querySelectorAll(".hgt").forEach((el, i) => {
      const cs = getComputedStyle(deep(el)), room = el.parentElement.classList.contains("names") ? root.offsetWidth * .47 : el.parentElement.offsetWidth;
      const R = Gold3D.read(el, room, parseFloat(cs.fontSize) * (parseFloat(getComputedStyle(el).zoom) || 1)), L = R.lines; if (!L.length) return;
      const o = { font: R.font, latin: R.latin, size: R.size, metal, dpr, gap: 1.45 };
      const w = document.createElement("div"), g3 = document.createElement("div"); w.className = "hg3-w"; g3.className = "g3"; w.setAttribute("aria-hidden", "true"); w.append(g3); root.append(w);
      const g = Gold3D.build(g3, L, { ...o, layers: 3 }), r = el.getBoundingClientRect();
      el.style.minHeight = g.h - 2 * g.pad + "px";
      w._el = el; w._g = g; w.style.setProperty("--t", 5 + (i * 1.37) % 3 + "s"); w.style.setProperty("--d", -(i * 1.9) % 5 + "s"); w.style.zIndex = 9 - i;
      const n = Number(el.dataset.th) || 2;
      for (let k = 0; k < n; k++) { const f = .12 + (.76 * k) / (n - 1), t = document.createElement("i"); t.className = "hg3-th"; t.style.left = f * 100 + "%"; t.style.bottom = g.h - g.topAt(f) - 2 + "px"; w.prepend(t); }
      SW.push(w);
    });
    place(); root.classList.add("ready");
  }
  function place() { // over its own text
    let x0 = 0, y0 = 0; const off = (e) => { let x = 0, y = 0; while (e && e !== root) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return [x, y]; };
    for (const w of SW) { const [x, y] = off(w._el); w.style.left = x + (w._el.offsetWidth - w._g.w) / 2 - x0 + "px"; w.style.top = y + (w._el.offsetHeight - w._g.h) / 2 - y0 + "px"; w.style.width = w._g.w + "px"; w.style.height = w._g.h + "px"; }
  }
  const all = () => [...SW, ...root.querySelectorAll(".hg3-mid .photo-wrap")];
  function gust(k) { if (!calm) all().forEach((w, i) => w.animate([0, 1, -.72, .5, -.32, .18, -.08, 0].map((v) => ({ rotate: (v * k * (i % 2 ? -1 : 1)).toFixed(2) + "deg" })), { duration: 3600 + i * 140, easing: "ease-in-out", delay: i * 45 })); }
  const fonts = () => Promise.all([...root.querySelectorAll(".hgt")].map((e) => { const c = getComputedStyle(deep(e)); return Promise.all([c.fontFamily, c.getPropertyValue("--fl")].map((f) => document.fonts.load(`40px ${f}`, e.textContent))).catch(() => {}); }));
  fonts().then(() => document.fonts.ready).then(() => { build(); if (document.body.classList.contains("opened")) gust(1.6); });
  let W = innerWidth, T; addEventListener("resize", () => { if (innerWidth === W) return; W = innerWidth; clearTimeout(T); T = setTimeout(build, 180); });
  root.addEventListener("pointerdown", () => gust(1.5));
  const cover = document.getElementById("cover");
  if (cover) new MutationObserver((_, o) => { if (cover.classList.contains("opening")) { o.disconnect(); gust(2.4); } }).observe(cover, { attributes: true, attributeFilter: ["class"] });
  // "scroll down" under the words: a tap brings the next part of the page up
  const down = root.parentElement.querySelector(".hg3-down"), next = () => { const n = root.closest(".hero")?.nextElementSibling; return n ? n.getBoundingClientRect().top + scrollY - 8 : innerHeight; };
  let slide = 0, held = false; // held: the guest has touched, scrolled or typed, so the page never moves by itself
  if (down) down.addEventListener("click", () => { cancelAnimationFrame(slide); scrollTo({ top: next(), behavior: calm ? "instant" : "smooth" }); });
  // and if the guest only watches: about 4 s after the button shows (8 s after opening) the page slides down by itself, slowly.
  // Never in the editor's preview or a thumbnail, and any touch, wheel or key stops it.
  const stop = () => { held = true; cancelAnimationFrame(slide); };
  ["pointerdown", "touchstart", "wheel", "keydown"].forEach((t) => addEventListener(t, stop, { passive: true, capture: true }));
  const auto = () => setTimeout(() => {
    if (held || scrollY > 40 || document.hidden || !down || document.querySelector("button.pv-dot,.pe-btn") || document.body.classList.contains("embed")) return;
    const y0 = scrollY, y1 = next(), t0 = performance.now(), D = calm ? 1 : 1800;
    const step = (t) => { if (held) return; const k = Math.min(1, (t - t0) / D), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; scrollTo(0, y0 + (y1 - y0) * e); if (k < 1) slide = requestAnimationFrame(step); };
    slide = requestAnimationFrame(step);
  }, 8000);
  if (document.body.classList.contains("opened")) { if (!document.getElementById("cover")) auto(); }
  else new MutationObserver((_, o) => { if (document.body.classList.contains("opened")) { o.disconnect(); held = false; auto(); } }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  // nothing moves while the words are off the screen
  new IntersectionObserver(([e]) => root.classList.toggle("off", !e.isIntersecting)).observe(root);
})();
