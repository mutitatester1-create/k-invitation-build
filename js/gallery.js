// Gallery styles that move (views/invite/gallery.ejs, public/css/gallery.css):
//  stack  a pile of prints: the top one flies to the back every few seconds; swipe it away either side
//  flow   3D carousel: swipe or tap a side photo to bring it to the middle
//  book   an album: the pages turn over by themselves, with a swipe, or a tap beside the photos' edge
//  ring   a ring of photos turning all the time; drag to spin it
//  slide  one big photo at a time; swipe, or choose a small one
//  every other style, and the templates' own grids: the photos on the screen come forward one after another
// All of them move on once a second by themselves (owner 2026-12-24), and wait a moment after a touch.
// Tapping the front photo opens the lightbox (public/js/invite.js); a swipe never does.
(function () {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EVERY = 1000, REST = 3000; // ms between automatic turns

  // automatic turns only while the gallery is on screen, the page is visible and nobody touched it lately
  function autoplay(box, step) {
    let seen = false, touched = 0;
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => es.forEach((e) => (seen = e.isIntersecting)), { threshold: 0.35 }).observe(box);
    ["pointerdown", "mouseenter", "focusin"].forEach((t) => box.addEventListener(t, () => (touched = Date.now())));
    const lb = document.getElementById("lightbox");
    if (!reduce) setInterval(() => { if (seen && !document.hidden && (!lb || lb.hidden) && Date.now() - touched > REST) step(); }, EVERY); // still while the photo viewer is open
  }

  // horizontal swipe: drag(dx) while moving, done(dir) at the end (dir 0 = too short); the click after a swipe is swallowed
  function swipe(box, drag, done) {
    let x0 = null, y0 = 0, dx = 0, moved = false;
    box.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = e.clientY; dx = 0; moved = false; });
    box.addEventListener("pointermove", (e) => {
      if (x0 === null) return;
      dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(e.clientY - y0)) moved = true;
      if (moved) drag(dx);
    });
    const end = () => { if (x0 === null) return; x0 = null; if (moved) done(Math.abs(dx) > 55 ? (dx < 0 ? 1 : -1) : 0, dx); };
    box.addEventListener("pointerup", end);
    box.addEventListener("pointercancel", end);
    box.addEventListener("pointerleave", end);
    box.addEventListener("click", (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  }

  function stack(box) {
    const items = [...box.querySelectorAll(".g-item")], dots = [...box.querySelectorAll(".gs-dots i")], n = items.length;
    const ROT = [0, -4.5, 3.5, -2.5, 2];
    let order = items.map((_, i) => i), busy = false;
    const lay = () => {
      order.forEach((i, k) => {
        const el = items[i];
        el.style.zIndex = n - k;
        el.style.opacity = k < 4 ? 1 : 0;
        el.style.transform = `translate3d(0,${k * 13}px,${-k * 45}px) rotate(${ROT[k % 5]}deg) scale(${1 - k * 0.045})`;
        el.classList.toggle("top", k === 0);
        el.tabIndex = k ? -1 : 0;
      });
      dots.forEach((d, j) => d.classList.toggle("on", j === order[0]));
    };
    const fly = (dir) => {
      if (busy || n < 2) return;
      busy = true;
      const el = items[order[0]];
      el.style.transition = "transform .4s cubic-bezier(.45,0,.7,.4), opacity .4s";
      el.style.transform = `translate3d(${dir * 135}%,-40px,60px) rotate(${dir * 24}deg)`;
      el.style.opacity = "0";
      setTimeout(() => {
        order.push(order.shift());
        el.style.transition = "none";
        lay();
        el.style.opacity = "0";
        requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = ""; lay(); busy = false; }));
      }, 380);
    };
    swipe(box, (dx) => {
      if (busy) return;
      const el = items[order[0]];
      el.style.transition = "none";
      el.style.transform = `translate3d(${dx}px,${-Math.abs(dx) * 0.08}px,0) rotate(${dx / 18}deg)`;
    }, (dir) => { items[order[0]].style.transition = ""; if (dir) fly(dir); else lay(); });
    lay();
    autoplay(box, () => fly(1));
  }

  // One number (pos) says where the carousel is; a soft spring brings it to the chosen photo. So a new swipe in the middle of a turn
  // goes on from what the guest sees, and a photo goes round the back only after it has faded out. Every photo is turned by itself
  // (no shared 3D space: there the photos cut through each other half-way) and keeps its own drawing layer: only transform and
  // opacity change while it moves, so the phone never has to draw a photo again.
  function flow(box) {
    const items = [...box.querySelectorAll(".g-item")], dots = [...box.querySelectorAll(".gs-dots i")], n = items.length;
    if (/Android/i.test(navigator.userAgent)) box.classList.add("lite"); // no mirror, edge fade, shade and shine (gallery.css)
    const loop = n > 2, shade = !box.classList.contains("lite"), W = 9.5; // W: how quick the spring is (about 0.6 s a turn)
    const end = Math.min(1.9, loop ? n / 2 - 0.15 : 9), full = loop ? Math.min(1.3, n / 2 - 0.45) : 9; // whole up to "full", gone at "end"
    let pos = 0, to = 0, v = 0, raf = 0, last = 0, held = false, cur = -1, step = 0;
    if (shade) items.forEach((el) => { const s = document.createElement("i"); s.className = "gf-sh"; el.appendChild(s); el._sh = s; });
    const mod = (x) => ((x % n) + n) % n, off = (i) => { const d = mod(i - pos); return loop ? (d > n / 2 ? d - n : d) : i - pos; };
    const size = () => (step = (items[0].offsetWidth || 200) * 0.6);
    const set = (el, k, val) => { if (el["_" + k] !== val) { el["_" + k] = val; el.style[k] = val; } };
    const draw = () => {
      items.forEach((el, i) => {
        const d = off(i), a = Math.abs(d), m = Math.min(a, 1), f = 1000 / (1000 + a * 160), o = a <= full ? 1 : Math.max(0, (end - a) / (end - full));
        set(el, "opacity", o.toFixed(3));
        if (!o && el._hid) return; // gone round the back: nothing to move
        el._hid = !o;
        set(el, "transform", `translate3d(${(d * step * f).toFixed(2)}px,0,0) perspective(1000px) rotateY(${(-Math.sign(d) * m * 44).toFixed(2)}deg) scale(${(f * (1 - m * 0.06)).toFixed(4)})`);
        set(el, "zIndex", String(60 - Math.round(a * 10)));
        set(el, "pointerEvents", o < 0.5 ? "none" : "");
        if (el._sh) set(el._sh, "opacity", (Math.min(a, 2) * 0.16).toFixed(3));
      });
      const c = loop ? mod(Math.round(to)) : Math.round(to);
      if (c === cur) return; cur = c;
      items.forEach((el, i) => { el.classList.toggle("cur", i === c); el.tabIndex = i === c ? 0 : -1; });
      dots.forEach((t, j) => t.classList.toggle("on", j === c));
    };
    const tick = (now) => {
      raf = 0; let dt = Math.min(64, last ? now - last : 16) / 1000; last = now;
      if (!held) {
        for (; dt > 0; dt -= 0.004) { const h = Math.min(dt, 0.004); v += (-2 * W * v - W * W * (pos - to)) * h; pos += v * h; }
        if (reduce || (Math.abs(pos - to) < 0.002 && Math.abs(v) < 0.01)) { pos = to; v = 0; }
      }
      draw();
      if (!held && pos !== to) raf = requestAnimationFrame(tick); else last = 0;
    };
    const run = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const lim = (x) => (loop ? x : Math.max(0, Math.min(n - 1, x)));
    const go = (k) => { to = lim(to + k); run(); };
    // tapping a side photo brings it to the middle instead of opening it
    box.addEventListener("click", (e) => {
      const b = e.target.closest(".g-item"); if (!b || b.classList.contains("cur")) return;
      e.stopPropagation(); e.preventDefault(); const c = mod(Math.round(to)), i = items.indexOf(b); let d = i - c; if (loop) { if (d > n / 2) d -= n; if (d < -n / 2) d += n; } go(d);
    }, true);
    let from = 0, x0 = 0, px = 0, pt = 0, sp = 0;
    swipe(box, (dx) => {
      const now = performance.now();
      if (!held) { held = true; from = pos; x0 = px = dx; pt = now; sp = 0; return; } // it starts where the finger is, without the first jump
      if (now > pt) { sp = sp * 0.4 + (-(dx - px) / step / (now - pt)) * 600; px = dx; pt = now; } // photos a second
      pos = loop ? from - (dx - x0) / step : Math.max(-0.35, Math.min(n - 0.65, from - (dx - x0) / step)); run();
    }, (dir) => {
      if (!held) return; held = false; last = 0;
      if (performance.now() - pt > 90) sp = 0; // the finger stood still before it left
      const start = Math.round(to); let k = Math.round(pos);
      k = dir > 0 ? Math.max(k, start + 1) : dir < 0 ? Math.min(k, start - 1) : start; // every swipe goes one on, also a quick second one
      to = lim(Math.max(start - 2, Math.min(start + 2, k))); v = Math.max(-6, Math.min(6, sp)); run();
    });
    size(); draw(); addEventListener("resize", () => { const s = step; if (size() !== s) draw(); }); addEventListener("load", () => { size(); draw(); });
    // the photos are read and unpacked a little before the gallery comes, not in the middle of a turn
    if ("IntersectionObserver" in window) { const io = new IntersectionObserver((es) => { if (!es.some((e) => e.isIntersecting)) return; io.disconnect();
      items.forEach((el) => { const im = el.querySelector("img"); if (im) { im.loading = "eager"; if (im.decode) im.decode().catch(() => {}); } }); }, { rootMargin: "900px 0px" }); io.observe(box); }
    let way = 1; autoplay(box, () => { if (n < 2) return; if (!loop) { if (to + way > n - 1 || to + way < 0) way = -way; } go(way); });
  }

  function book(box) {
    const sheets = [...box.querySelectorAll(".gb-s")], dots = [...box.querySelectorAll(".gs-dots i")], n = sheets.length, L = box.querySelector(".gb-p.l"), R = box.querySelector(".gb-p.r");
    let at = 0, busy = false, next = 0; // how many sheets are turned over; a swipe during a turn waits for its end
    const free = () => { z(); busy = false; if (next) { const d = next; next = 0; turn(d); } };
    const z = (turning) => sheets.forEach((s, i) => (s.style.zIndex = turning === i ? 150 : i < at ? i + 1 : 100 - i));
    const marks = () => { // the two photos one can see, for the viewer
      const l = at ? sheets[at - 1].querySelector(".b") : L, r = at < n ? sheets[at].querySelector(".f") : R;
      box.querySelectorAll(".gb-p").forEach((p) => { const on = p === l || p === r; p.classList.toggle("cur", on); p.style.pointerEvents = on ? "" : "none"; if (p.matches("button")) p.tabIndex = on ? 0 : -1; });
      dots.forEach((d, i) => d.classList.toggle("on", i === at));
    };
    const turn = (dir) => {
      if (busy || !n) return; busy = true;
      if (dir > 0 && at === n || dir < 0 && !at) { // the last page: all sheets go back, one after the other (and the other way round)
        const to = at ? 0 : n; at = to; sheets.forEach((s, i) => { const k = to ? i : n - 1 - i; s.style.transitionDelay = k * 90 + "ms"; s.style.zIndex = to ? i + 1 : 100 - i; s.classList.toggle("on", !!to); });
        setTimeout(() => { sheets.forEach((s) => (s.style.transitionDelay = "")); free(); }, reduce ? 30 : 850 + n * 90); return marks();
      }
      const s = dir > 0 ? at : at - 1; z(s); at += dir; sheets[s].classList.toggle("on", dir > 0); marks();
      setTimeout(free, reduce ? 30 : 820);
    };
    swipe(box, () => {}, (dir) => { if (dir) { if (busy) next = dir; else turn(dir); } });
    z(); marks(); autoplay(box, () => turn(1));
  }

  function ring(box) {
    const TURN = window.__rec ? 4000 : 2500; // ms for one photo: slow enough to look at each; slower still in a story video
    const rings = [...box.querySelectorAll(".gr-o")].map((o, r) => { const t = o.firstElementChild, items = [...t.children], n = items.length; return { t, items, n, dir: r % 2 ? -1 : 1, R: 0 }; });
    const size = () => rings.forEach((g) => { g.R = Math.round((g.items[0].offsetWidth + 12) / 2 / Math.tan(Math.PI / g.n)); g.t.style.setProperty("--R", g.R + "px"); });
    let a = 0, v = 0, seen = false, held = false, last = 0, from = 0; const lb = document.getElementById("lightbox");
    const draw = () => rings.forEach((g) => {
      const y = a * g.dir; g.t.style.transform = `translateZ(${-g.R}px) rotateY(${y.toFixed(2)}deg)`;
      g.items.forEach((el, i) => { const d = Math.cos((360 / g.n * i + y) * Math.PI / 180), f = d > 0; if (el._f !== f) { el._f = f; el.style.pointerEvents = f ? "" : "none"; } const b = (0.6 + 0.4 * Math.max(0, d)).toFixed(2); if (el._b !== b) { el._b = b; el.firstElementChild.style.opacity = b; } el.classList.toggle("cur", d > Math.cos(Math.PI / g.n) - .001); });
    });
    const tick = (t) => { const dt = Math.min(50, t - last || 16); last = t; if (!held && !document.hidden && (!lb || lb.hidden)) { v += ((reduce ? 0 : -360 / rings[0].n / TURN) - v) * Math.min(1, dt / 600); a += v * dt; draw(); } if (seen) requestAnimationFrame(tick); };
    new IntersectionObserver((es) => es.forEach((e) => { const was = seen; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame((t) => { last = t; tick(t); }); })).observe(box);
    box.addEventListener("pointerdown", () => { from = a; v = 0; });
    let px = 0, pt = 0; swipe(box, (dx) => { held = true; const now = performance.now(); a = from + dx * .35; if (now > pt) v = Math.max(-.25, Math.min(.25, (dx - px) * .35 / (now - pt))); px = dx; pt = now; draw(); }, () => { held = false; px = 0; });
    size(); draw(); addEventListener("resize", () => { size(); draw(); });
  }

  function slide(box) {
    const big = box.querySelector(".gd-big"), items = [...big.children], row = box.querySelector(".gd-row"), small = row ? [...row.children] : [], n = items.length; let cur = 0;
    const show = (k) => { cur = (k + n) % n; items.forEach((el, i) => { el.classList.toggle("cur", i === cur); el.tabIndex = i === cur ? 0 : -1; });
      small.forEach((b, i) => b.classList.toggle("on", i === cur)); if (row) { const b = small[cur]; row.scrollLeft = b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth) / 2; } };
    small.forEach((b, i) => b.addEventListener("click", () => show(i)));
    swipe(big, () => {}, (dir) => dir && show(cur + dir));
    show(0); autoplay(box, () => show(cur + 1));
  }

  // film rows glide one photo a second
  document.querySelectorAll('[data-gal="marquee"] .gm-row').forEach((r) => r.style.setProperty("--t", Math.max(3, r.querySelectorAll(".g-item").length / 2) * EVERY + "ms"));

  // photos that lie side by side: the ones on the screen come forward in turn. scale and rotate are properties of their own, so the
  // template's transforms and the styles' own movements stay as they are
  function wave(box) {
    const items = [...box.querySelectorAll(".g-item")], seen = new Set(), lb = document.getElementById("lightbox"); let at = -1, touched = 0;
    if (reduce || items.length < 2 || !items[0].animate || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))), { threshold: 0.6 }); items.forEach((el) => io.observe(el));
    ["pointerdown", "mouseenter", "focusin"].forEach((t) => box.addEventListener(t, () => (touched = Date.now())));
    setInterval(() => {
      if (!seen.size || document.hidden || lb && !lb.hidden || Date.now() - touched < REST) return;
      let k = 1; while (k <= items.length && !seen.has(items[(at + k + items.length) % items.length])) k++;
      if (k > items.length) return; at = (at + k + items.length) % items.length;
      const el = items[at], z = el.style.zIndex, t = at % 2 ? -1.5 : 1.5; el.style.zIndex = 5;
      el.animate([{ scale: "1", rotate: "0deg" }, { scale: "1.1", rotate: t + "deg", offset: 0.35, easing: "linear" }, { scale: "1.1", rotate: t + "deg", offset: 0.6 }, { scale: "1", rotate: "0deg" }], { duration: EVERY * 1.15, easing: "ease-in-out" }).onfinish = () => { el.style.zIndex = z; };
    }, EVERY);
  }
  document.querySelectorAll(".gallery .g-grid,[data-gal=polaroid],[data-gal=mosaic],[data-gal=string],[data-gal=frame],[data-gal=arch]").forEach(wave);

  document.querySelectorAll('[data-gal="stack"]').forEach(stack);
  document.querySelectorAll('[data-gal="book"]').forEach(book);
  document.querySelectorAll('[data-gal="ring"]').forEach(ring);
  document.querySelectorAll('[data-gal="slide"]').forEach(slide);
  document.querySelectorAll('[data-gal="flow"]').forEach(flow);
})();
