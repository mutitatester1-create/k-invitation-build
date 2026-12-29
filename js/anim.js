// ANIM layout only (page.ejs loads it when tpl.layout === 'anim'). Gold butterflies that wander over the screen,
// now and then settle and rest, flapping slowly; and the curtains that part after "Open" (tpl-anim.css draws them).
(() => {
  const body = document.body, box = document.getElementById("anFlies");
  if (!box) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- curtains: part with the tap on "Open" (invite.js fades the cover's text out at the same time) ----
  const btn = document.getElementById("openBtn");
  if (btn && document.getElementById("anCurtains")) btn.addEventListener("click", () => {
    body.classList.add("an-open");
    setTimeout(() => { const d = document.getElementById("anCurtains"); if (d) d.remove(); }, 3400);
  }, { once: true });

  if (still) return;
  // ---- butterflies ----
  box.style.setProperty("--fly", `url(${new URL(box.dataset.fly, location.href).href})`);
  const W = () => innerWidth, H = () => innerHeight, rnd = (a, b) => a + Math.random() * (b - a);
  const N = innerWidth < 500 ? 6 : 9, flies = [];
  for (let i = 0; i < N; i++) {
    const el = document.createElement("i");
    el.className = "an-fly";
    el.innerHTML = '<b class="l"></b><b class="r"></b>';
    const s = rnd(22, 40) * (innerWidth >= 700 ? 1.35 : 1);
    el.style.setProperty("--s", s.toFixed(0) + "px");
    el.style.setProperty("--f", rnd(.2, .32).toFixed(2) + "s");
    box.appendChild(el);
    // start just outside a random edge so they fly in
    const side = i % 4, x = side === 0 ? -40 : side === 1 ? W() + 40 : rnd(0, W()), y = side < 2 ? rnd(0, H()) : side === 2 ? -40 : H() + 40;
    flies.push({ el, s, x, y, vx: 0, vy: 0, a: 0, tx: rnd(.1, .9) * W(), ty: rnd(.1, .9) * H(), rest: 0, sp: rnd(38, 70), wob: rnd(0, 6) });
  }
  // hearts rise slowly from the bottom and petals drift down from the top, swaying and turning, then start again
  const pts = [];
  const addPts = (src, n, up) => { if (!src) return; for (let i = 0; i < n; i++) {
    const el = document.createElement("i"), s = up ? rnd(10, 18) : rnd(12, 22);
    el.className = "an-pt"; el.style.setProperty("--img", `url(${new URL(src, location.href).href})`); el.style.setProperty("--s", s.toFixed(0) + "px");
    box.appendChild(el);
    pts.push({ el, up, s, x: rnd(0, W()), y: rnd(0, H()), sp: up ? rnd(14, 26) : rnd(22, 40), ph: rnd(0, 6), sw: rnd(10, 26), r: rnd(0, 360), vr: rnd(-40, 40) });
  } };
  addPts(box.dataset.heart, innerWidth < 500 ? 5 : 8, true);
  addPts(box.dataset.petal, innerWidth < 500 ? 7 : 11, false);
  let last = performance.now();
  function step(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    for (const f of flies) {
      if (f.rest > 0) { // resting: still, wings slow
        f.rest -= dt;
        if (f.rest <= 0) { f.el.classList.remove("rest"); f.tx = rnd(.05, .95) * W(); f.ty = rnd(.05, .95) * H(); }
      } else {
        const dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy);
        if (d < 30) { // reached: rest a moment sometimes, else pick a new place
          if (Math.random() < .25) { f.rest = rnd(1.5, 4); f.el.classList.add("rest"); f.vx = f.vy = 0; }
          else { f.tx = rnd(.05, .95) * W(); f.ty = rnd(.05, .95) * H(); }
        }
        f.wob += dt * 5;
        // steer towards the target with a fluttery side-to-side wobble
        const ux = dx / (d || 1), uy = dy / (d || 1), w = Math.sin(f.wob) * .9;
        f.vx += ((ux - uy * w) * f.sp - f.vx) * Math.min(1, dt * 1.8);
        f.vy += ((uy + ux * w) * f.sp - f.vy) * Math.min(1, dt * 1.8) + Math.sin(f.wob * 1.7) * 6 * dt;
        f.x += f.vx * dt; f.y += f.vy * dt;
        const ang = Math.atan2(f.vy, f.vx) * 180 / Math.PI + 90;
        f.a += ((((ang - f.a) % 360) + 540) % 360 - 180) * Math.min(1, dt * 4);
      }
      f.el.style.transform = `translate3d(${(f.x - f.s / 2).toFixed(1)}px,${(f.y - f.s / 2).toFixed(1)}px,0) rotate(${f.a.toFixed(1)}deg)`;
    }
    for (const p of pts) {
      p.ph += dt; p.y += (p.up ? -1 : 1) * p.sp * dt; p.r += p.vr * dt;
      if (p.up ? p.y < -30 : p.y > H() + 30) { p.y = p.up ? H() + 20 : -20; p.x = rnd(0, W()); }
      const x = p.x + Math.sin(p.ph * 0.9) * p.sw, fade = p.up ? Math.min(1, Math.max(0, p.y / (H() * .35))) : 1; // hearts fade out near the top
      p.el.style.opacity = (fade * (p.up ? .85 : .9)).toFixed(2);
      p.el.style.transform = `translate3d(${x.toFixed(1)}px,${p.y.toFixed(1)}px,0) rotate(${(p.up ? Math.sin(p.ph) * 15 : p.r).toFixed(1)}deg)`;
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
})();
