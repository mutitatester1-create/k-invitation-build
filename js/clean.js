// CLEAN layout only (page.ejs loads it when tpl.layout === 'clean'): gold dust that drifts up and twinkles,
// a few soft fireflies, gold petals now and then, and a sparkle burst wherever the guest taps. One canvas over
// the page (pointer-events: none), paused while the tab is hidden, off for reduced motion. Also lets the
// envelope and the "Open" button open the cover, and makes the countdown digits tick.
(() => {
  const cv = document.querySelector(".cl-fx");
  document.querySelectorAll("[data-open]").forEach((el) => el.addEventListener("click", (e) => {
    if (e.target.closest("#openBtn")) return;
    const b = document.getElementById("openBtn"); if (b) b.click();
  }));
  // countdown digits: a small hop when they change
  const cd = document.querySelectorAll(".countdown [data-cd]");
  if (cd.length && "MutationObserver" in window) cd.forEach((b) => new MutationObserver(() => { b.classList.remove("tick"); void b.offsetWidth; b.classList.add("tick"); }).observe(b, { childList: true, characterData: true, subtree: true }));
  // the full-screen photo softens and dims as the guest scrolls down
  const pbg = document.querySelector(".cl-pbg");
  if (pbg) { let q = 0; const upd = () => { q = 0; pbg.style.setProperty("--cl-p", Math.min(1, scrollY / (innerHeight * .8)).toFixed(3)); };
    addEventListener("scroll", () => { if (!q) q = requestAnimationFrame(upd); }, { passive: true }); upd(); }
  { const on = () => document.body.classList.toggle("cl-scrolled", scrollY > innerHeight * .35); addEventListener("scroll", on, { passive: true }); on(); }
  if (!cv || matchMedia("(prefers-reduced-motion: reduce)").matches || document.body.classList.contains("embed")) return;
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener("resize", size);
  // soft round glow sprite, drawn once
  const glow = document.createElement("canvas"); glow.width = glow.height = 64;
  { const g = glow.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,246,214,1)"); r.addColorStop(.25, "rgba(246,214,130,.85)"); r.addColorStop(.6, "rgba(214,169,76,.25)"); r.addColorStop(1, "rgba(214,169,76,0)");
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const R = Math.random, small = W < 500;
  const dust = Array.from({ length: small ? 38 : 60 }, () => ({ x: R() * W, y: R() * H, r: .6 + R() * 1.8, vy: .12 + R() * .35, ph: R() * 6.3, sp: .6 + R() * 1.6, sw: 10 + R() * 30 }));
  const flies = Array.from({ length: small ? 7 : 11 }, () => ({ x: R() * W, y: R() * H, a: R() * 6.3, v: .2 + R() * .35, ph: R() * 6.3 }));
  const petals = [], sparks = [];
  const petal = () => ({ x: R() * W, y: -20, s: 5 + R() * 5, vy: .5 + R() * .6, vx: (R() - .5) * .4, rot: R() * 6.3, vr: (R() - .5) * .04, ph: R() * 6.3, flip: R() * 6.3 });
  addEventListener("pointerdown", (e) => {
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283 + R() * .3, v = 1.2 + R() * 2.6; sparks.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .6, life: 1, r: 1.5 + R() * 2.5, star: R() < .4 }); }
  }, { passive: true });
  const star = (x, y, r) => { ctx.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .35 : r, a = i * Math.PI / 4; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); };
  const env = document.querySelector(".cl-env"), cover = document.getElementById("cover");
  if (env && cover) new MutationObserver(() => {
    if (!cover.classList.contains("opening") || env.dataset.burst) return; env.dataset.burst = 1;
    setTimeout(() => { const r = env.getBoundingClientRect(); for (let k = 0; k < 3; k++) setTimeout(() => {
      for (let i = 0; i < 26; i++) { const a = -Math.PI * (.1 + .8 * R()), v = 1.5 + R() * 3.2; sparks.push({ x: r.left + r.width * (.3 + .4 * R()), y: r.top + r.height * .3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, r: 1.5 + R() * 2.5, star: R() < .5 }); }
    }, k * 220); }, 700);
  }).observe(cover, { attributes: true, attributeFilter: ["class"] });
  let t0 = performance.now(), run = true, nextPetal = 0;
  document.addEventListener("visibilitychange", () => { run = !document.hidden; if (run) { t0 = performance.now(); requestAnimationFrame(frame); } });
  function frame(now) {
    if (!run) return;
    const dt = Math.min(3, (now - t0) / 16.7); t0 = now; const t = now / 1000;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    for (const p of dust) {
      p.y -= p.vy * dt; if (p.y < -10) { p.y = H + 10; p.x = R() * W; }
      const x = p.x + Math.sin(t * .5 + p.ph) * p.sw * .3, tw = .35 + .65 * Math.abs(Math.sin(t * p.sp + p.ph)), s = p.r * 6;
      ctx.globalAlpha = tw * .8; ctx.drawImage(glow, x - s / 2, p.y - s / 2, s, s);
    }
    for (const f of flies) {
      f.a += (R() - .5) * .12 * dt; f.x += Math.cos(f.a) * f.v * dt; f.y += Math.sin(f.a) * f.v * dt;
      if (f.x < -20) f.x = W + 20; if (f.x > W + 20) f.x = -20; if (f.y < -20) f.y = H + 20; if (f.y > H + 20) f.y = -20;
      const pulse = .25 + .75 * Math.max(0, Math.sin(t * 1.3 + f.ph)), s = 18 + pulse * 14;
      ctx.globalAlpha = pulse * .45; ctx.drawImage(glow, f.x - s / 2, f.y - s / 2, s, s);
    }
    ctx.globalCompositeOperation = "source-over";
    if (now > nextPetal && petals.length < (small ? 5 : 8)) { petals.push(petal()); nextPetal = now + 1600 + R() * 2600; }
    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i]; p.y += p.vy * dt; p.x += (p.vx + Math.sin(t + p.ph) * .5) * dt; p.rot += p.vr * dt; p.flip += .03 * dt;
      if (p.y > H + 30) { petals.splice(i, 1); continue; }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.abs(Math.cos(p.flip)) * .8 + .2);
      const g = ctx.createLinearGradient(-p.s, 0, p.s, 0); g.addColorStop(0, "#9c7428"); g.addColorStop(.5, "#f6e2a4"); g.addColorStop(1, "#c9a24a");
      ctx.globalAlpha = .85; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-p.s * 1.25, 0); ctx.quadraticCurveTo(-p.s * .1, -p.s * .75, p.s * 1.25, 0); ctx.quadraticCurveTo(-p.s * .1, p.s * .75, -p.s * 1.25, 0); ctx.fill(); // a small gold olive leaf
      ctx.globalAlpha = .4; ctx.strokeStyle = "#7a5a1c"; ctx.lineWidth = .6; ctx.beginPath(); ctx.moveTo(-p.s * 1.1, 0); ctx.lineTo(p.s * 1.1, 0); ctx.stroke(); ctx.restore();
    }
    ctx.globalCompositeOperation = "lighter";
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += .05 * dt; s.vx *= .97; s.life -= .022 * dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = s.life;
      if (s.star) { ctx.fillStyle = "#fff1c4"; star(s.x, s.y, s.r * 2.2); } else { const z = s.r * 7; ctx.drawImage(glow, s.x - z / 2, s.y - z / 2, z, z); }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
