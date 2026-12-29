// Invitation page behaviour: cover, music, effects, countdown, RSVP/wishes, gallery, share, KHQR save.
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const M = (window.INV && window.INV.msgs) || {};
  const body = document.body;

  function toast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => (t.hidden = true), 2600);
  }

  // ---- music ----
  const audio = $("#music");
  const mbtn = $("#musicBtn");
  function play() {
    if (!audio) return;
    audio.play().then(() => mbtn && mbtn.classList.add("playing")).catch(() => {});
  }
  if (mbtn) mbtn.addEventListener("click", () => {
    if (audio.paused) play();
    else { audio.pause(); mbtn.classList.remove("playing"); }
  });

  // ---- cover ----
  const cover = $("#cover");
  function openCover() {
    if (!cover || cover.classList.contains("opening")) return;
    cover.classList.add("opening");
    play();
    setTimeout(() => { body.classList.add("opened"); revealCheck(); }, 700);
    setTimeout(() => cover.remove(), 2400);
  }
  // Preview from the editor with #section: skip the cover and go straight to that part of the letter
  const jump = /^#(s-[a-z]+|rsvp)$/.test(location.hash) && new URLSearchParams(location.search).has("preview") ? document.querySelector(location.hash) : null;
  if (cover && !jump) {
    $("#openBtn").addEventListener("click", openCover);
  } else {
    if (cover) cover.remove();
    body.classList.add("opened");
  }
  if (jump) {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
    const go = () => window.scrollTo({ top: jump.getBoundingClientRect().top + window.scrollY - 110, behavior: "instant" });
    let userMoved = false;
    ["wheel", "touchstart", "keydown"].forEach((t) => window.addEventListener(t, () => (userMoved = true), { once: true, passive: true }));
    const again = () => { if (!userMoved) go(); };
    setTimeout(go, 50);
    window.addEventListener("load", again);
    if (document.fonts) document.fonts.ready.then(again);
    [400, 1000, 1800].forEach((ms) => setTimeout(again, ms));
  }

  // ---- names in the round medallions: shrink until they fit inside the circle ----
  const fitMedals = () => document.querySelectorAll('.medal .n').forEach((n) => {
    const box = n.parentElement, max = box.clientWidth * 0.78;
    let fs = parseFloat(getComputedStyle(n).fontSize), k = 0;
    while (n.scrollWidth > max && fs > 10 && k++ < 30) { fs -= 1; n.style.fontSize = fs + 'px'; }
  });
  // initials inside a decoration frame: shrink until they sit inside the opening
  // initials inside a decoration frame: as large as the frame's opening allows (--mono-fit = share of the
  // box width they may use), never spilling over the frame and never tiny
  const fitMono = () => document.querySelectorAll('.monogram.in-frame span, .c-mono span').forEach((sp) => {
    const box = sp.parentElement, cs = getComputedStyle(box);
    const fit = parseFloat(cs.getPropertyValue('--mono-fit')) || (box.classList.contains('c-mono') ? 0.52 : 0.8);
    const maxW = box.clientWidth * fit, maxH = (box.clientHeight || box.clientWidth) * 0.62;
    sp.style.whiteSpace = 'nowrap'; sp.style.letterSpacing = '0';
    let fs = Math.min(maxH, box.clientWidth * 0.5), k = 0;
    sp.style.fontSize = fs + 'px';
    while (sp.scrollWidth > maxW && fs > 12 && k++ < 80) { fs -= 1; sp.style.fontSize = fs + 'px'; }
  });
  const fitAll = () => { fitMedals(); fitMono(); };
  fitAll(); if (document.fonts) document.fonts.ready.then(fitAll);

  // ---- effects ----
  const fx = $(".fx");
  const effect = fx && fx.dataset.effect;
  if (fx && effect && effect !== "none" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const n = effect === "sparkle" ? 26 : effect === "lanterns" ? 12 : effect === "love" ? 24 : 22;
    const colors = [getVar("--primary"), getVar("--accent"), "#ffd166", "#06d6a0", "#ef476f", "#118ab2"];
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      p.style.left = Math.random() * 100 + "%";
      if (effect === "sparkle") p.style.top = Math.random() * 100 + "%";
      const dur = effect === "sparkle" ? 2 + Math.random() * 3 : effect === "lanterns" ? 14 + Math.random() * 12 : 8 + Math.random() * 9;
      p.style.animationDuration = dur + "s";
      p.style.animationDelay = -Math.random() * dur + "s";
      if (effect === "confetti") { p.style.background = colors[i % colors.length]; }
      if (effect === "love") { p.className = ["h", "s", "d"][i % 3]; p.style.setProperty("--sway", (Math.random() * 60 - 30).toFixed(0) + "px"); }
      const s = 0.6 + Math.random() * 0.8;
      p.style.scale = s;
      fx.appendChild(p);
    }
  }
  function getVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }

  // ---- reveal on scroll ----
  let io = null;
  function revealCheck() {
    if (io) return;
    if (!("IntersectionObserver" in window)) { $$(".reveal").forEach((e) => e.classList.add("in")); return; }
    io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.01, rootMargin: "0px 0px -6% 0px" });
    $$(".reveal").forEach((e) => io.observe(e));
  }
  if (!cover) revealCheck();

  // ---- countdown ----
  const cd = $(".countdown");
  if (cd) {
    const target = new Date(cd.dataset.date).getTime();
    const out = { d: $('[data-cd="d"]', cd), h: $('[data-cd="h"]', cd), m: $('[data-cd="m"]', cd), s: $('[data-cd="s"]', cd) };
    const tick = () => {
      let diff = Math.max(0, target - Date.now());
      if (diff === 0) { $(".cd-grid", cd).hidden = true; $(".cd-done", cd).hidden = false; return; }
      const d = Math.floor(diff / 864e5); diff -= d * 864e5;
      const h = Math.floor(diff / 36e5); diff -= h * 36e5;
      const m = Math.floor(diff / 6e4); diff -= m * 6e4;
      const s = Math.floor(diff / 1e3);
      out.d.textContent = d; out.h.textContent = h; out.m.textContent = m; out.s.textContent = s;
      setTimeout(tick, 1000);
    };
    if (!isNaN(target)) tick();
  }

  // ---- toggles ----
  $$("[data-toggle]").forEach((b) => b.addEventListener("click", () => {
    const el = $(b.dataset.toggle);
    if (el) el.hidden = !el.hidden;
  }));

  // ---- forms (RSVP, wishes) ----
  async function post(form) {
    const url = form.dataset.post;
    if (!url) { toast(M.demo); return null; }
    const data = Object.fromEntries(new FormData(form).entries());
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error();
      return j;
    } catch { toast(M.err); return null; }
    finally { btn.disabled = false; }
  }
  const rf = $(".rsvp-form");
  if (rf) rf.addEventListener("submit", async (e) => {
    e.preventDefault();
    const j = await post(rf);
    if (j) {
      $(".form-ok", rf).hidden = false; toast(M.sent);
      const wl = $("#wishList");
      if (j.wish && wl) {
        const div = document.createElement("div");
        div.className = "wish";
        const b = document.createElement("b"); b.textContent = j.wish.name;
        const p = document.createElement("p"); p.textContent = j.wish.message;
        div.append(b, p);
        wl.prepend(div);
        const em = $(".wish-empty"); if (em) em.hidden = true;
      }
    }
  });
  const wf = $(".wish-form");
  if (wf) wf.addEventListener("submit", async (e) => {
    e.preventDefault();
    const j = await post(wf);
    if (j && j.wish) {
      const div = document.createElement("div");
      div.className = "wish";
      const b = document.createElement("b"); b.textContent = j.wish.name;
      const p = document.createElement("p"); p.textContent = j.wish.message;
      div.append(b, p);
      $("#wishList").prepend(div);
      wf.message.value = "";
      toast(M.sent);
    }
  });

  // ---- gallery lightbox ----
  const imgs = (window.INV && window.INV.gallery) || [];
  const lb = $("#lightbox");
  let cur = 0;
  function show(i) { cur = (i + imgs.length) % imgs.length; $("img", lb).src = imgs[cur]; lb.hidden = false; }
  $$(".g-item").forEach((b) => b.addEventListener("click", () => show(Number(b.dataset.i))));
  if (lb) {
    $(".lb-close", lb).onclick = () => (lb.hidden = true);
    $(".lb-prev", lb).onclick = () => show(cur - 1);
    $(".lb-next", lb).onclick = () => show(cur + 1);
    lb.addEventListener("click", (e) => { if (e.target === lb) lb.hidden = true; });
    let sx = 0;
    lb.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
    lb.addEventListener("touchend", (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); });
    document.addEventListener("keydown", (e) => {
      if (lb.hidden) return;
      if (e.key === "Escape") lb.hidden = true;
      if (e.key === "ArrowRight") show(cur + 1);
      if (e.key === "ArrowLeft") show(cur - 1);
    });
  }

  // ---- share ----
  const sb = $("#shareBtn");
  if (sb) sb.addEventListener("click", async () => {
    const url = sb.dataset.url, title = sb.dataset.title;
    if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { return; } }
    try { await navigator.clipboard.writeText(url); toast(M.copied); } catch { prompt("", url); }
  });

  // ---- save KHQR card as PNG ----
  $$("[data-save-khqr]").forEach((b) => b.addEventListener("click", async () => {
    const card = document.getElementById(b.dataset.saveKhqr);
    const svg = card.querySelector("svg");
    const name = card.querySelector(".kh-name").textContent.trim();
    const cur = card.querySelector(".kh-cur").textContent.trim();
    const W = 600, H = 860, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d");
    x.fillStyle = "#fff"; roundRect(x, 0, 0, W, H, 40); x.fill();
    x.save(); roundRect(x, 0, 0, W, H, 40); x.clip();
    x.fillStyle = "#e1232e"; x.fillRect(0, 0, W, 110);
    x.beginPath(); x.moveTo(W - 40, 110); x.lineTo(W, 110); x.lineTo(W, 150); x.closePath(); x.fill();
    x.restore();
    x.fillStyle = "#fff"; x.font = "800 44px Montserrat, sans-serif"; x.textAlign = "center"; x.fillText("KHQR", W / 2, 72);
    x.textAlign = "left"; x.fillStyle = "#333"; x.font = "600 30px 'Kantumruy Pro', sans-serif"; x.fillText(name.toUpperCase(), 50, 180);
    x.setLineDash([10, 8]); x.strokeStyle = "#ccc"; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 230); x.lineTo(W, 230); x.stroke();
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
    await img.decode();
    x.imageSmoothingEnabled = false;
    x.drawImage(img, 60, 270, 480, 480);
    x.fillStyle = "#000"; x.beginPath(); x.arc(W / 2, 510, 36, 0, Math.PI * 2); x.fill();
    x.strokeStyle = "#fff"; x.setLineDash([]); x.lineWidth = 6; x.stroke();
    x.fillStyle = "#fff"; x.font = "700 34px sans-serif"; x.textAlign = "center"; x.fillText(cur, W / 2, 522);
    const a = document.createElement("a");
    a.download = (b.dataset.name || "khqr") + ".png";
    a.href = c.toDataURL("image/png");
    a.click();
  }));
  function roundRect(x, l, t, w, h, r) { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); }

  // ---- floating section menu + back to top ----
  const nav = $("#secNav");
  const toTop = $("#toTop");
  if (nav) {
    // Keep only links whose section is on this invitation.
    const links = [];
    $$("a", nav).forEach((a) => {
      const ids = a.dataset.for.split(" ").filter((id) => document.getElementById(id));
      if (!ids.length) { a.hidden = true; return; }
      a.dataset.ids = ids.join(" ");
      a.setAttribute("href", "#" + ids[0]);
      links.push(a);
    });
    if (links.length < 3) nav.hidden = true;
    else {
      body.classList.add("has-nav");
      const owner = new Map();
      links.forEach((a) => a.dataset.ids.split(" ").forEach((id) => owner.set(id, a)));
      // one glass pill slides under the active icon (no layout change, so the bar never jumps)
      const pill = document.createElement("span");
      pill.className = "sn-pill";
      nav.prepend(pill);
      let cur = null;
      const place = (a, instant) => {
        if (!a) return;
        if (instant) pill.style.transition = "none";
        pill.style.width = a.offsetWidth + "px";
        pill.style.transform = `translateX(${a.offsetLeft}px)`;
        if (instant) { pill.offsetWidth; pill.style.transition = ""; }
      };
      const setOn = (a, instant) => {
        if (a === cur) return;
        cur = a;
        links.forEach((l) => l.classList.toggle("on", l === a));
        place(a, instant);
      };
      // while a tap-scroll runs, the highlight stays on the tapped icon
      let lock = 0, lockTimer = 0;
      const unlockSoon = () => { clearTimeout(lockTimer); lockTimer = setTimeout(() => { lock = 0; }, 160); };
      window.addEventListener("scroll", () => { if (lock) unlockSoon(); }, { passive: true });
      setOn(links[0], true);
      window.addEventListener("resize", () => place(cur, true));
      body.addEventListener("transitionend", (e) => { if (e.target === nav) place(cur, true); });
      if ("IntersectionObserver" in window) {
        const vis = new Map();
        const spy = new IntersectionObserver((entries) => {
          entries.forEach((e) => vis.set(e.target.id, e.isIntersecting));
          let best = null, bestDist = Infinity;
          owner.forEach((a, id) => {
            if (!vis.get(id)) return;
            const dist = Math.abs(document.getElementById(id).getBoundingClientRect().top - window.innerHeight * 0.3);
            if (dist < bestDist) { bestDist = dist; best = a; }
          });
          if (best && !lock) setOn(best);
        }, { threshold: [0, 0.25, 0.5] });
        owner.forEach((a, id) => spy.observe(document.getElementById(id)));
      }
      nav.addEventListener("click", (e) => {
        const a = e.target.closest("a");
        if (!a) return;
        e.preventDefault();
        const el = document.getElementById(a.dataset.ids.split(" ")[0]);
        lock = 1; unlockSoon(); clearTimeout(lockTimer); lockTimer = setTimeout(() => { lock = 0; }, 1500);
        setOn(a);
        if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 12, behavior: "smooth" });
      });
    }
  }
  if (toTop) {
    const onScroll = () => toTop.classList.toggle("show", window.scrollY > 700);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }
})();
