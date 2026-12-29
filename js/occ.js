// OCCASION designs (layout "occ"): plays the scene behind the cover and the first page, sends the small things flying when the
// invitation opens, and moves the garland and the foot aside while the cards are read.
(() => {
  const b = document.body, scene = document.querySelector(".oc-scene"), vid = scene && scene.querySelector("video"), cover = document.getElementById("cover");
  if (!scene) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, save = navigator.connection && navigator.connection.saveData;
  let first = true; // the cover or the first page is on screen
  const run = () => {
    if (!vid || calm || save || b.classList.contains("embed")) return;
    if (first && !document.hidden) {
      if (!vid.src) vid.src = vid.dataset.src;
      const p = vid.play(); if (p) p.then(() => scene.classList.add("play"), () => {});
    } else vid.pause();
  };
  // the picture first, the video after the page has loaded
  if (document.readyState === "complete") run(); else addEventListener("load", run, { once: true });
  document.addEventListener("visibilitychange", run);
  addEventListener("touchstart", run, { once: true, passive: true }); // phones that hold back autoplay (low power mode)

  let wait = false;
  const look = () => {
    wait = false;
    const y = scrollY, h = innerHeight, end = document.documentElement.scrollHeight - h - y < h * 0.14, top = y < h * 0.28;
    b.classList.toggle("oc-read", !top && !end);
    const f = y < h * 0.8; if (f !== first) { first = f; run(); }
  };
  addEventListener("scroll", () => { if (!wait) { wait = true; requestAnimationFrame(look); } }, { passive: true });
  addEventListener("resize", look);

  if (cover && !calm) new MutationObserver((_, o) => {
    if (!cover.classList.contains("opening")) return;
    o.disconnect();
    const src = [...new Set([...document.querySelectorAll(".oc-bits img")].map((i) => i.src))], box = document.createElement("div"), R = Math.min(innerWidth, innerHeight);
    if (!src.length) return;
    box.className = "oc-burst";
    for (let i = 0; i < 18; i++) {
      const m = new Image(), a = (i / 18) * Math.PI * 2 + Math.random() * 0.3, r = R * (0.42 + Math.random() * 0.35), x = Math.cos(a) * r, y = Math.sin(a) * r;
      m.src = src[i % src.length]; m.alt = ""; box.append(m);
      m.animate([{ transform: "translate(0,0) scale(.2)", opacity: 0 }, { transform: `translate(${x * 0.8}px,${y * 0.8}px) scale(1.1) rotate(${x / 2}deg)`, opacity: 1, offset: 0.45 }, { transform: `translate(${x}px,${y + R * 0.35}px) scale(.8) rotate(${x}deg)`, opacity: 0 }],
        { duration: 1500 + Math.random() * 500, easing: "cubic-bezier(.15,.7,.4,1)", fill: "both" });
    }
    b.append(box); setTimeout(() => box.remove(), 2200);
  }).observe(cover, { attributes: true, attributeFilter: ["class"] });
})();
