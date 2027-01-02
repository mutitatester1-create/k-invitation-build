// Invitation page behaviour: cover, music, effects, countdown, RSVP/wishes, gallery, share, KHQR save.
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const M = (window.INV && window.INV.msgs) || {};
  const body = document.body;

  // ---- the cover title in gold leaf on a gentle arch (owner 2026-12-21: style 1 "gold foil + light sweep" with the gold
  // leaf picture, public/img/gold/): one box per Khmer letter group, turned and lifted along a circle, as the hall covers
  // already do (garden.js, .gd-arc); the gold itself is drawn in invite.css (.tg-arc). Shrinks to one line on narrow phones ----
  document.querySelectorAll(".cover .c-headline:not(.gd-arc,.st-t),.cover .cl-title,.mwh-title").forEach((arc) => {
    const host = arc.querySelector(".km") || arc, text = host.textContent.trim(), cut = (t) => t.match(/[ក-ឳ](?:្[ក-ឳ]|[឴-៑៝​-‍])*|[\s\S]/gu) || [], parts = cut(text);
    if (parts.length < 4 || parts.length > 48) return;
    let gs; const fill = (list) => { host.textContent = ""; gs = list.map((t, i) => { const s = document.createElement("span"); s.className = "g"; s.style.setProperty("--i", i); s.textContent = t; s.setAttribute("aria-hidden", "true"); host.appendChild(s); return s; }); }; fill(parts);
    arc._text = (t) => { fill(cut(t)); arc.setAttribute("aria-label", t); bend(); }; // the owner types a new title (preview)
    arc.setAttribute("aria-label", text); arc.classList.add("tg-arc");
    const bend = () => {
      host.style.whiteSpace = "nowrap"; host.style.fontSize = ""; arc.style.paddingBottom = "";
      gs.forEach((s) => { s.style.setProperty("--y", "0px"); s.style.setProperty("--a", "0deg"); });
      const hug = arc.closest(".rl-top,.rl-bottom,.rl-foot,.cover-reel"), room = Math.max(arc.clientWidth, hug && arc.clientWidth < hug.clientWidth * .8 ? hug.clientWidth * .78 : 0) * .94, span = () => gs[gs.length - 1].getBoundingClientRect().right - gs[0].getBoundingClientRect().left;
      let w = span(); if (!w || !room) return;
      const mb = document.querySelector(".music-btn"), mr = mb && mb.getBoundingClientRect(), ar = arc.getBoundingClientRect(), x0 = gs[0].getBoundingClientRect().left + w / 2; // clear of the round music button
      const side = mr && mr.width && mr.left > x0 && ar.top < mr.bottom + 4 && ar.bottom > mr.top - 4 ? 2 * (mr.left - 18 - x0) / w : 9;
      const grow = Math.min(1.45, room / w, side, Math.max(1, (arc.closest(".cover") || document.body).clientWidth * .76 / w)); // a larger title wherever there is room (owner 2027-01-02)
      if (w > room || (grow > 1.02 && !arc.closest(".cv-own"))) { host.style.fontSize = parseFloat(getComputedStyle(host).fontSize) * (w > room ? room / w : grow) + "px"; w = span(); }
      const mid = gs[0].getBoundingClientRect().left + w / 2, R = w * 1.7;
      const at = gs.map((s) => { const r = s.getBoundingClientRect(); return (r.left + r.width / 2 - mid) / R; });
      gs.forEach((s, i) => { s.style.setProperty("--a", (at[i] * 57.3).toFixed(2) + "deg"); s.style.setProperty("--y", (R * (1 - Math.cos(at[i]))).toFixed(1) + "px"); });
      arc.style.paddingBottom = Math.round(R * (1 - Math.cos(Math.max(Math.abs(at[0]), Math.abs(at[at.length - 1]))))) + "px"; // the ends of the arch sit lower: room for them
    };
    bend(); setTimeout(bend, 900); arc.addEventListener("rebend", bend); // a cover that changes the title's size asks for the arch again
    if (document.fonts) { document.fonts.ready.then(bend); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", bend); }
    let bw = innerWidth; addEventListener("resize", () => { if (innerWidth !== bw) { bw = innerWidth; bend(); } });
    if (window.ResizeObserver) { let cw = arc.clientWidth; new ResizeObserver(() => { if (arc.clientWidth !== cw) { cw = arc.clientWidth; bend(); } }).observe(arc); } // a cover shown later
  });

  // Guest names that are kept on one line shrink to fit their name box (cover plaque and letter name box), down to 55%.
  function fitNames() {
    $$(".plaque2.p9 strong, .gb-img.gb9 strong, .c-guest strong, .gb-frame strong, .gb-band strong").forEach((t) => {
      t.style.fontSize = ""; t.style.zoom = ""; // (guest-fit.js sets it again after this)
      const box = t.parentElement, cs = getComputedStyle(box), base = parseFloat(getComputedStyle(t).fontSize);
      for (let k = 0; k < 6; k++) { // the box can narrow with the text, so measure again until it fits
        const avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        if (!avail || t.scrollWidth <= avail + 1) return;
        const fs = parseFloat(getComputedStyle(t).fontSize);
        if (fs <= base * 0.55) return;
        t.style.fontSize = Math.max(base * 0.55, fs * avail / t.scrollWidth * 0.96) + "px";
      }
    });
  }
  fitNames();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitNames);
  addEventListener("resize", fitNames);

  function toast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => (t.hidden = true), 2600);
  }

  // ---- music ----
  let audio = $("#music"); // the song that plays now: its 20-second intro first when there is one, then the full song
  const mbtn = $("#musicBtn");
  const QS = new URLSearchParams(location.search), quiet = QS.get("embed") === "1";
  let userPaused = quiet; // the guest turned the music off: never start it again by itself
  const full = $("#musicFull");
  if (audio && full) {
    // Intro, then the full song: the small intro file (the song's first 20 s) starts quickly; the full song is fetched
    // 10 s after the page loads (or once the intro has played 10 s) and takes over at the 20-second mark from the
    // same point, then loops. If the full song can't load, the intro loops instead.
    const intro = audio;
    let fetching = false, switched = false, failed = false, timer = 0;
    const fetchFull = () => { if (fetching) return; fetching = true; full.preload = "auto"; full.load(); };
    const in10 = () => setTimeout(fetchFull, 10000);
    if (document.readyState === "complete") in10(); else addEventListener("load", in10, { once: true });
    // jump the full song to the hand-over point early, so the part after 20 s is what it downloads first
    full.addEventListener("loadedmetadata", () => { if (!switched && full.currentTime < 1) full.currentTime = intro.duration || 20; });
    full.addEventListener("error", () => { failed = true; intro.loop = true; });
    full.addEventListener("canplay", () => { failed = false; intro.loop = false; });
    const swap = () => {
      clearTimeout(timer);
      if (switched || failed) return;
      switched = true;
      const playing = !intro.paused || intro.ended;
      try { full.currentTime = intro.ended ? intro.duration || 20 : intro.currentTime; } catch (e) {}
      audio = full;
      if (playing && !userPaused) full.play().then(() => intro.pause()).catch(() => { switched = false; audio = intro; intro.loop = true; });
      else intro.pause();
    };
    intro.addEventListener("timeupdate", () => {
      if (intro.currentTime >= 10) fetchFull();
      const left = (intro.duration || 0) - intro.currentTime;
      if (!switched && !timer && left > 0 && left < 0.6) timer = setTimeout(swap, Math.max(0, left * 1000 - 40));
    });
    intro.addEventListener("ended", swap);
    intro.addEventListener("seeking", () => { clearTimeout(timer); timer = 0; });
  }
  function play() {
    if (!audio || userPaused) return Promise.resolve(false);
    return audio.play().then(() => { if (mbtn) mbtn.classList.add("playing"); return true; }).catch(() => false);
  }
  if (mbtn) mbtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (audio.paused) { userPaused = false; play(); }
    else { userPaused = true; audio.pause(); mbtn.classList.remove("playing"); }
  });
  // Music from the first screen: try right away (allowed when the browser trusts the site), otherwise start
  // on the guest's first touch, click or key anywhere on the cover (browsers need one before sound).
  // Everywhere a person looks at it (guests' link, the owner's preview, the editor's phone preview), not for the video recorder (rec).
  // The small preview beside the editor's steps (embed) never starts it: it is only fetched, and the song plays on the "choose a
  // song" page (js/app.js, owner 2026-12-28). On a phone that preview is hidden, so its music could not even be stopped.
  if (audio && !QS.has("rec") && !quiet) {
    const KICK = ["pointerup", "touchend", "click", "keydown"];
    const kick = (e) => { if (e && e.target && e.target.closest && e.target.closest("#musicBtn")) return; play().then((ok) => { if (ok || userPaused) KICK.forEach((t) => document.removeEventListener(t, kick, true)); }); };
    KICK.forEach((t) => document.addEventListener(t, kick, { capture: true, passive: true }));
    // the first try waits for the page to load: trying to play downloads the whole song, which would slow the cover
    const first = () => play().then((ok) => { if (ok) KICK.forEach((t) => document.removeEventListener(t, kick, true)); });
    if (document.readyState === "complete") first(); else addEventListener("load", first, { once: true });
  }

  // ---- cover ----
  const cover = $("#cover");
  function openCover() {
    if (!cover || cover.classList.contains("opening")) return;
    cover.classList.add("opening");
    play();
    // a cover with its own opening (data-own, e.g. garden.js) runs it and calls back when the page should show
    if (cover.hasAttribute("data-own") && !cover.dispatchEvent(new CustomEvent("coveropen", { cancelable: true, detail: () => { window.scrollTo(0, 0); body.classList.add("opened"); revealCheck(); } }))) return;
    if (cover.classList.contains("cover-seal")) return sealOpen();
    setTimeout(() => { body.classList.add("opened"); revealCheck(); }, 700);
    setTimeout(() => cover.remove(), 2400);
  }
  // Wax seal: the seal breaks, the flap opens and the letter slides out (CSS), then the envelope drops away and
  // the letter grows into the first card of the page, which takes its place.
  function sealOpen() {
    const letter = cover.querySelector(".sl-letter"), hero = $(".hero");
    setTimeout(() => {
      // every piece of text flies to its own place on the first card: copies start where the text is now
      const pick = (root, sel) => (root ? root.querySelector(sel) : null);
      const pairs = [[".lt-kicker", ".lt-kicker"], [".c-headline", ".headline"], [".lt-mono", ".hero-photo, .monogram"], [".sl-names", ".names"],
        [".sl-guest small", ".lt-guest small"], [".sl-guest strong", ".lt-guest strong"], [".sl-date", ".hero .lt-date"], [".sl-venue", ".hero .lt-venue"]]
        .map(([a, b]) => [pick(letter, a), pick(hero, b)]).filter(([a, b]) => a && b)
        .map(([src, dst]) => {
          const sr = src.getBoundingClientRect(), g = src.cloneNode(true);
          g.classList.add("sl-ghost");
          Object.assign(g.style, { left: sr.left + "px", top: sr.top + "px", width: sr.width + "px", height: sr.height + "px", transition: "none" });
          src.parentNode.appendChild(g);
          src.style.visibility = "hidden";
          return { g, sr, dst };
        });
      const r = letter.getBoundingClientRect();
      Object.assign(letter.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", right: "auto", transform: "none", transition: "none", margin: "0" });
      letter.classList.add("flying");
      cover.appendChild(letter);
      window.scrollTo(0, 0);
      body.classList.add("opened");
      if (hero) { hero.classList.add("snap", "in"); hero.style.opacity = "0"; }
      cover.classList.add("env-down");
      revealCheck();
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const h = hero ? hero.getBoundingClientRect() : r;
        const top = Math.max(0, h.top), height = Math.min(h.height, innerHeight - top);
        const ease = " 1s cubic-bezier(.65,0,.25,1)";
        letter.style.transition = ["left", "top", "width", "height", "border-radius"].map((p) => p + ease).join(",");
        Object.assign(letter.style, { left: h.left + "px", top: top + "px", width: h.width + "px", height: height + "px", borderRadius: "6px" });
        pairs.forEach(({ g, sr, dst }) => {
          const d = dst.getBoundingClientRect(), s = Math.min(d.width / sr.width, d.height / sr.height) || 1;
          const tx = d.left + d.width / 2 - (sr.width * s) / 2 - sr.left, ty = d.top + d.height / 2 - (sr.height * s) / 2 - sr.top;
          g.style.transition = "transform" + ease + ",color" + ease + ",opacity .35s ease";
          g.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
          g.style.color = getComputedStyle(dst).color;
        });
        // landed: the real card shows under the copies, then the copies and the letter fade away
        setTimeout(() => {
          if (hero) hero.style.opacity = "1";
          letter.style.transition = "opacity .35s ease"; letter.style.opacity = "0";
          pairs.forEach(({ g }) => (g.style.opacity = "0"));
        }, 1000);
        setTimeout(() => { cover.remove(); if (hero) { hero.classList.remove("snap"); hero.style.transition = hero.style.opacity = ""; } }, 1450);
      }));
    }, 1900);
  }
  // Preview from the editor with #section: skip the cover and go straight to that part of the letter
  const jump = /^#(s-[a-z]+|rsvp)$/.test(location.hash) && new URLSearchParams(location.search).has("preview") ? document.querySelector(location.hash) : null;
  if (cover && !jump) {
    $("#openBtn").addEventListener("click", openCover);
    // art-kit letters and ceremony papers: a tap anywhere on the cover works like tapping the seal (same opening animation)
    if (body.matches(".layout-artkit,.layout-notice")) cover.addEventListener("click", (e) => { if (!e.target.closest("a,button,input,select,textarea,label,#musicBtn")) $("#openBtn").click(); });
    const env = cover.querySelector(".sl-env"); if (env) env.addEventListener("click", openCover); // whole envelope opens it
    // a swipe up anywhere on the cover works like the open button (same opening, through the button's own click)
    let sx = 0, sy = 0, st = 0;
    cover.addEventListener("touchstart", (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
    cover.addEventListener("touchend", (e) => {
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (!st || Date.now() - st > 900 || dy > -60 || Math.abs(dx) > -dy * .8) return;
      if (e.target.closest && e.target.closest("input,select,textarea,#musicBtn")) return;
      st = 0; const b = $("#openBtn"); if (b && !cover.classList.contains("opening")) b.click();
    }, { passive: true });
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

  // ---- names that are too long for their place: smaller, so no word is cut in two and nothing passes the sides. On the
  // cover, in the openings, in the letter and at the end; both partners keep the same size ----
  const NAMES = [".t-names", ".hero .names .n", ".c-names>span", ".nb-n", ".nb-couple .nb-cap", ".bp-n", ".cs-n", ".rh-n", ".gd-std-n"], LAB = ".gd-lab,small:not(.n-pre)";
  function keepNames() {
    // an English name all in capitals can't be read in a script font: the clear serif (.nm-serif), unless the owner chose a font
    document.querySelectorAll(".nm-caps:not(.nm-serif)").forEach((e) => { if (/^"?(Great Vibes|Alex Brush|Allura|Parisienne|Pinyon|Italianno|Imperial Script|Petit Formal|Dancing)|cursive/.test(getComputedStyle(e).fontFamily)) e.classList.add("nm-serif"); });
    for (const sel of NAMES) {
      const els = [...document.querySelectorAll(sel)].filter((e) => e.offsetWidth && !e.closest(".fg-words,.medal")), groups = {};
      for (const e of els) {
        const two = [...e.querySelectorAll(".km,.en")].filter((x) => !x.closest(LAB)); // the two languages each have their own size
        for (const x of two.length ? two : [e]) (groups[x.classList.contains("en") ? "en" : x === e ? "one" : "km"] ||= []).push([x, e]);
      }
      const line = sel === ".t-names"; // here a name stays on one line when it can
      for (const g of Object.values(groups)) {
        for (const [x] of g) { x.style.fontSize = ""; if (line && g !== groups.one) x.style.whiteSpace = "nowrap"; }
        const bad = () => g.some(([x, e]) => tooLong(x, e)); if (!bad()) continue;
        const base = g.map(([x]) => parseFloat(getComputedStyle(x).fontSize)); let k = 1;
        do { k -= 0.05; g.forEach(([x], i) => { x.style.fontSize = base[i] * k + "px"; }); } while (k > 0.56 && bad());
        if (line && bad()) for (const [x] of g) x.style.whiteSpace = ""; // really long: may break after all
      }
    }
    // door letters: names still small beside the ring get the ring above them, and half the card each
    const gd = $(".gd-names:not(.one):not(.long)");
    if (gd && gd.offsetWidth && [...gd.querySelectorAll(".n")].some((n) => { const t = [...n.children].filter((c) => c.matches(".km,.en")); return (t.length ? t : [n]).some((x) => parseFloat(getComputedStyle(x).fontSize) < 17 || tooLong(x, n)); })) { gd.classList.add("long"); keepNames(); }
  }
  // a word on two lines, or text outside the box it belongs to
  function tooLong(x, e) {
    const b = (e.closest(".bp-who,.rh-card,.bp-names") || e).getBoundingClientRect(), pad = e.matches(".rh-n") ? b.width * 0.07 : -1, L = b.left + pad, R = b.right - pad; // the card has a gold border inside
    // a box only as wide as its words (inline, centred): the room is that of the first wider box around it, shared with a partner's
    // name on the same line. So a name of one word is not taken for one that fills its place.
    let room = b.width; if (!pad || pad < 0) for (let q = e.parentElement, k = 0; q && k < 4; q = q.parentElement, k++) { const w = q.getBoundingClientRect().width; if (w > b.width + 4) { const row = [...e.parentElement.children].filter((c) => c.matches(".n") && Math.abs(c.getBoundingClientRect().top - b.top) < b.height * 0.6).length || 1; room = Math.max(room, w / row); break; } }
    const w = document.createTreeWalker(x, NodeFilter.SHOW_TEXT), r = document.createRange();
    for (let t; (t = w.nextNode());) {
      if (t.parentElement.closest(LAB)) continue;
      for (const m of t.data.matchAll(/\S+/g)) {
        r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length); let top = null;
        for (const c of r.getClientRects()) { if (c.width < 1) continue; if (c.left < L || c.right > R || c.width > room * 0.97 || (top !== null && Math.abs(c.top - top) > c.height * 0.5)) return true; top = c.top; }
      }
    }
    return false;
  }
  keepNames(); addEventListener("load", keepNames);
  if (document.fonts) { document.fonts.ready.then(keepNames); document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", keepNames); } // a font that arrives later is measured too
  // a place that gets another width (the letter is shown, the phone is turned): measured again; not when the address bar hides
  if (window.ResizeObserver) { const W = new Map(), ro = new ResizeObserver((l) => { let go = false; for (const { target: e } of l) { const w = e.offsetWidth; if (w !== W.get(e)) { W.set(e, w); go = go || !!w; } } if (go) keepNames(); }); document.querySelectorAll(".hero .names,.c-names,.bp-names,.gd-std,.thanks").forEach((e) => ro.observe(e)); }
  const opening = $(".bp-intro"); // the opening shows the names in a scene of its own: measured again when it starts
  if (opening) new MutationObserver(() => requestAnimationFrame(keepNames)).observe(opening, { attributes: true, attributeFilter: ["class"] });

  // ---- names in the round medallions: shrink until they fit inside the circle ----
  // a long one goes on two lines (between its words only) when that keeps it clearly larger; both names get the same size
  const fitMedals = () => {
    const all = [...document.querySelectorAll('.medal .n')].filter((n) => n.parentElement.clientWidth);
    const size = all.map((n) => {
      if (!n.querySelector('.w')) { const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) if (/\S\s+\S/.test(w.currentNode.data)) l.push(w.currentNode); for (const t of l) t.replaceWith(...t.data.split(/(\s+)/).map((x) => { if (!x.trim()) return x; const s = document.createElement('span'); s.className = 'w'; s.textContent = x; return s; })); }
      const box = n.parentElement, max = box.clientWidth * 0.76, tall = box.clientHeight * 0.6, words = [...n.querySelectorAll('.w')];
      n.style.fontSize = ''; const base = parseFloat(getComputedStyle(n).fontSize);
      const run = (two) => { n.classList.toggle('two', two); n.style.maxWidth = two ? max + 'px' : ''; let fs = base; do n.style.fontSize = fs + 'px'; while ((n.scrollWidth > max + 1 || n.offsetHeight > tall || (two && words.some((w) => w.offsetWidth > max))) && (fs -= 1) > 9); return fs; };
      const one = run(false); if (one >= 17 || !words.length) return one; const two = run(true); return two > one * 1.12 ? two : run(false);
    });
    const least = Math.min(...size); all.forEach((n) => { n.style.fontSize = least + 'px'; });
  };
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
  // Starts a little before a section comes on screen, so it scales in while the guest is still scrolling (not after
  // the scroll stops); the CSS transitions are short (about 0.7 s) for the same reason.
  let io = null;
  function revealCheck() {
    if (io) return;
    if (!("IntersectionObserver" in window)) { $$(".reveal").forEach((e) => e.classList.add("in")); return; }
    io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0, rootMargin: "0px 0px 12% 0px" });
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
  // the sender's wish in the list: updated in place when they send again (one wish per person), else added on top
  function showWish(w) {
    const wl = $("#wishList");
    if (!w || !wl) return;
    let div = w.id ? wl.querySelector('[data-wid="' + w.id + '"]') : null;
    if (!div) { div = document.createElement("div"); div.className = "wish"; if (w.id) div.dataset.wid = w.id; div.append(document.createElement("b"), document.createElement("p")); }
    div.querySelector("b").textContent = w.name; div.querySelector("p").textContent = w.message;
    wl.prepend(div);
    const em = $(".wish-empty"); if (em) em.hidden = true;
  }
  const rf = $(".rsvp-form");
  if (rf) rf.addEventListener("submit", async (e) => {
    e.preventDefault();
    const j = await post(rf);
    if (j) {
      $(".form-ok", rf).hidden = false; toast(M.sent);
      showWish(j.wish);
      if (rf.note) rf.note.value = ""; // the box is empty again; the wish shows in the list
    }
  });
  const wf = $(".wish-form");
  if (wf) wf.addEventListener("submit", async (e) => {
    e.preventDefault();
    const j = await post(wf);
    if (j && j.wish) {
      showWish(j.wish);
      wf.message.value = "";
      toast(M.sent);
    }
  });

  // ---- gallery lightbox: grows out of the tapped photo, slides between photos, thumbnails, soft stars ----
  const imgs = (window.INV && window.INV.gallery) || []; // the larger copies (src/small.js)
  const thumbs = (window.INV && window.INV.thumbs) || imgs; // the small tiles, already loaded on the page
  const lb = $("#lightbox");
  if (lb && imgs.length) {
    const stage = $(".lb-stage", lb), A = $(".lb-img.a", lb), B = $(".lb-img.b", lb), count = $(".lb-count", lb), strip = $(".lb-thumbs", lb);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cur = 0, front = A, back = B, busy = false;
    strip.innerHTML = imgs.map((src, i) => `<button type="button" data-i="${i}" aria-label="${i + 1}"><img src="${thumbs[i] || src}" alt="" loading="lazy"></button>`).join("");
    const thumbOf = (i) => $(`.g-item[data-i="${i}"] img`);
    const mark = () => {
      count.textContent = `${cur + 1} / ${imgs.length}`;
      $$("button", strip).forEach((b, i) => b.classList.toggle("on", i === cur));
      const on = $$("button", strip)[cur]; if (on) on.scrollIntoView({ block: "nearest", inline: "center", behavior: reduce ? "auto" : "smooth" });
      [cur + 1, cur - 1].forEach((k) => { const im = new Image(); im.src = imgs[(k + imgs.length) % imgs.length]; }); // ready before the next swipe
    };
    // the tile's small copy shows at once; the larger one takes its place as soon as it has loaded (same shape, no jump)
    const show = (el, i) => {
      el.dataset.i = i; const big = imgs[i], small = thumbs[i] || big;
      if (small === big) { el.src = big; return; }
      const pre = new Image(); pre.onload = () => { if (el.dataset.i === String(i)) el.src = big; };
      pre.src = big; if (!(pre.complete && pre.naturalWidth)) el.src = small; else el.src = big;
    };
    // hero zoom: a copy of the photo flies between its tile and its place in the viewer, its box reshaping from the
    // tile's crop to the whole picture, while the tile itself stays hidden so there is only ever one photo on screen
    const tileOf = (i) => { // the tile the guest can see right now (stack: the top card, carousel: the middle one)
      const vh = innerHeight, vw = innerWidth;
      return $$(`.g-item[data-i="${i}"]`).find((b) => {
        if (b.closest(".g-stack") && !b.classList.contains("top")) return false;
        if (b.closest(".g-flow,.g-ring,.g-book,.g-slide") && !b.classList.contains("cur")) return false;
        const r = b.getBoundingClientRect();
        return r.width > 8 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw && getComputedStyle(b).visibility !== "hidden";
      }) || null;
    };
    const fly = (tile, img, opening) => {
      const timg = tile && (tile.querySelector("img") || tile); // the photo itself, not a polaroid's white border
      const a = timg && timg.getBoundingClientRect(), b = img.getBoundingClientRect();
      if (reduce || !a || !a.width || !b.width) return null;
      const pos = getComputedStyle(timg).objectPosition || "50% 50%";
      const g = document.createElement("div"), im = document.createElement("img");
      g.className = "lb-hero"; im.src = img.currentSrc || img.src; im.alt = ""; g.appendChild(im); document.body.appendChild(g);
      const box = (r, rad) => ({ left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", borderRadius: rad });
      const tr = getComputedStyle(timg).borderRadius, A = box(a, tr && tr !== "0px" ? tr : getComputedStyle(tile).borderRadius || "8px"), B = box(b, getComputedStyle(img).borderRadius || "6px");
      const opt = { duration: opening ? 560 : 460, easing: opening ? "cubic-bezier(.2,.85,.25,1)" : "cubic-bezier(.5,0,.25,1)", fill: "forwards" };
      tile.style.visibility = "hidden"; img.style.visibility = "hidden";
      const run = g.animate(opening ? [A, B] : [B, A], opt);
      im.animate(opening ? [{ objectPosition: pos }, { objectPosition: "50% 50%" }] : [{ objectPosition: "50% 50%" }, { objectPosition: pos }], opt);
      const sh = [{ boxShadow: "0 4px 12px rgba(0,0,0,.15)" }, { boxShadow: "0 24px 70px rgba(0,0,0,.55)" }];
      g.animate(opening ? sh : sh.reverse(), opt);
      return run.finished.catch(() => {}).then(() => { tile.style.visibility = ""; img.style.visibility = ""; g.remove(); });
    };
    const loaded = (img) => (img.complete && img.naturalWidth ? Promise.resolve() : new Promise((ok) => { img.onload = img.onerror = () => ok(); }));
    async function open(i) {
      cur = (i + imgs.length) % imgs.length;
      const tile = tileOf(cur);
      show(front, cur); front.className = "lb-img a on"; back.className = "lb-img b"; front.style.transform = "";
      front.style.visibility = "hidden"; // shown when the flying copy lands
      lb.hidden = false; document.documentElement.style.overflow = "hidden";
      mark(); stars.start();
      await loaded(front);
      requestAnimationFrame(() => lb.classList.add("in"));
      const f = fly(tile, front, true);
      if (f) return f;
      front.style.visibility = "";
      if (!reduce) front.animate([{ transform: "scale(.9)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
    async function close() {
      if (lb.hidden || lb.classList.contains("closing")) return;
      lb.classList.add("closing"); lb.classList.remove("in");
      const f = fly(tileOf(cur), front, false);
      if (f) await f;
      else if (!reduce) await front.animate([{ transform: front.style.transform || "none", opacity: 1 }, { transform: "scale(.9)", opacity: 0 }], { duration: 300, easing: "ease-in" }).finished.catch(() => {});
      front.style.transform = "";
      lb.hidden = true; lb.classList.remove("closing"); document.documentElement.style.overflow = ""; stars.stop();
    }
    // slide to another photo: the new one comes in from the side it was swiped from
    async function go(step) {
      if (busy || imgs.length < 2) return;
      busy = true;
      const next = (cur + step + imgs.length) % imgs.length, dir = step > 0 ? 1 : -1;
      show(back, next); await loaded(back);
      back.className = "lb-img on"; front.className = "lb-img";
      if (!reduce) {
        const out = front.animate([{ transform: front.style.transform || "none", opacity: 1 }, { transform: `translateX(${-dir * 40}%) scale(.92)`, opacity: 0 }], { duration: 380, easing: "cubic-bezier(.4,0,.2,1)" });
        const inn = back.animate([{ transform: `translateX(${dir * 40}%) scale(.92)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
        await Promise.all([out.finished, inn.finished]).catch(() => {});
      }
      front.style.transform = ""; [front, back] = [back, front]; cur = next; mark(); busy = false;
    }
    // the HD copy (compressed, 2048 px: enough to zoom in a bit, never the original) starts loading as soon as a finger
    // touches the photo, so it is usually there before the viewer has opened
    const hd = new Set(), warm = (i) => { if (!hd.has(i) && imgs[i]) { hd.add(i); const im = new Image(); im.src = imgs[i]; } };
    $$(".g-item").forEach((b) => {
      b.addEventListener("pointerdown", () => warm(Number(b.dataset.i)), { passive: true });
      b.addEventListener("click", () => open(Number(b.dataset.i)));
    });
    $(".lb-close", lb).onclick = close;
    $(".lb-prev", lb).onclick = () => go(-1);
    $(".lb-next", lb).onclick = () => go(1);
    strip.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { const i = Number(b.dataset.i); if (i !== cur) go(i - cur); } });
    lb.addEventListener("click", (e) => { if (e.target === lb || e.target === stage) close(); });
    // swipe: the photo follows the finger; far enough changes photo, a pull down closes
    let sx = 0, sy = 0, drag = false;
    stage.addEventListener("pointerdown", (e) => { if (busy) return; drag = true; sx = e.clientX; sy = e.clientY; stage.setPointerCapture(e.pointerId); });
    stage.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      front.style.transform = Math.abs(dy) > Math.abs(dx) && dy > 0 ? `translateY(${dy}px) scale(${Math.max(0.8, 1 - dy / 900)})` : `translateX(${dx}px) rotate(${dx / 60}deg)`;
    });
    const end = (e) => {
      if (!drag) return; drag = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (dy > 110 && Math.abs(dy) > Math.abs(dx)) return close(); // the copy flies home from where the finger left it
      if (Math.abs(dx) > 60) return go(dx < 0 ? 1 : -1);
      if (front.style.transform) front.animate([{ transform: front.style.transform }, { transform: "none" }], { duration: 220, easing: "ease-out" });
      front.style.transform = "";
    };
    stage.addEventListener("pointerup", end);
    stage.addEventListener("pointercancel", end);
    document.addEventListener("keydown", (e) => {
      if (lb.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    });
    // soft twinkling stars behind the photo (about 40, drawn only while the viewer is open)
    const stars = (() => {
      const cv = $(".lb-stars", lb), cx = cv.getContext("2d");
      let raf = 0, S = [], W = 0, H = 0;
      const dpr = Math.min(1.5, devicePixelRatio || 1);
      const size = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); };
      const dot = document.createElement("canvas"); dot.width = dot.height = 24;
      { const g = dot.getContext("2d"), rg = g.createRadialGradient(12, 12, 0, 12, 12, 12); rg.addColorStop(0, "rgba(255,250,230,1)"); rg.addColorStop(.25, "rgba(255,226,150,.85)"); rg.addColorStop(1, "rgba(255,210,120,0)"); g.fillStyle = rg; g.fillRect(0, 0, 24, 24); }
      const make = () => ({ x: Math.random() * W, y: Math.random() * H, r: 2 + Math.random() * 5, a: Math.random() * 6.28, sp: 0.01 + Math.random() * 0.03, vy: -0.05 - Math.random() * 0.15, cross: Math.random() < 0.3 });
      const draw = () => {
        cx.clearRect(0, 0, W, H);
        for (const s of S) {
          s.a += s.sp; s.y += s.vy; if (s.y < -10) { s.y = H + 10; s.x = Math.random() * W; }
          const t = 0.25 + 0.75 * Math.abs(Math.sin(s.a));
          cx.globalAlpha = t; cx.drawImage(dot, s.x - s.r * 2, s.y - s.r * 2, s.r * 4, s.r * 4);
          if (s.cross) { cx.globalAlpha = t * 0.7; cx.fillStyle = "#fff4cf"; cx.fillRect(s.x - s.r * 2.2, s.y - 0.5, s.r * 4.4, 1); cx.fillRect(s.x - 0.5, s.y - s.r * 2.2, 1, s.r * 4.4); }
        }
        cx.globalAlpha = 1; raf = requestAnimationFrame(draw);
      };
      return {
        start() { if (reduce || raf) return; size(); S = Array.from({ length: Math.round(Math.min(46, W * H / 22000)) }, make); addEventListener("resize", size); raf = requestAnimationFrame(draw); },
        stop() { cancelAnimationFrame(raf); raf = 0; removeEventListener("resize", size); cx.clearRect(0, 0, W, H); },
      };
    })();
  }

  // ---- share ----
  const sb = $("#shareBtn");
  if (sb) sb.addEventListener("click", async () => {
    const url = sb.dataset.url, title = sb.dataset.title;
    if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { return; } }
    try { await navigator.clipboard.writeText(url); } catch { const t = document.createElement("textarea"); t.value = url; t.style.cssText = "position:fixed;top:0;opacity:0"; document.body.append(t); t.select(); try { document.execCommand("copy"); } catch {} t.remove(); } // older phones
    toast(M.copied);
  });

  // ---- save KHQR card as PNG ----
  $$("[data-save-khqr]").forEach((b) => b.addEventListener("click", async () => {
    const card = document.getElementById(b.dataset.saveKhqr);
    const svg = card.querySelector("svg");
    if (svg.classList.contains("kq")) { // the guideline's card: the drawing first, then its words with the page's fonts
      const c = document.createElement("canvas"), x = c.getContext("2d"), z = 3, s = svg.cloneNode(true), img = new Image();
      c.width = 400 * z; c.height = 580 * z; x.scale(z, z);
      s.querySelectorAll("text").forEach((t) => t.remove()); s.setAttribute("width", c.width); s.setAttribute("height", c.height);
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(s)); await img.decode();
      x.drawImage(img, 0, 0, 400, 580);
      svg.querySelectorAll("text").forEach((t) => {
        let l = +t.getAttribute("x"); x.textAlign = t.getAttribute("text-anchor") === "middle" ? "center" : "left";
        t.childNodes.forEach((n) => { const cs = getComputedStyle(n.nodeType === 1 ? n : t); if (n.nodeType === 1) l += +n.getAttribute("dx") || 0; x.fillStyle = cs.fill; x.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily; x.fillText(n.textContent, l, +t.getAttribute("y")); l += x.measureText(n.textContent).width; });
      });
      const a = document.createElement("a"); a.download = (b.dataset.name || "khqr") + ".png"; a.href = c.toDataURL("image/png"); a.click(); return;
    }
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
  // Back to top: only near the end of the page. Section menu: hidden by default (the invitation gets the whole screen);
  // it slides up when the guest scrolls back up (swipe down) and slides away again when they scroll down.
  // Cheap on phones: at most once per frame, the page height is measured only when it changes (not on every scroll),
  // and the classes go on the two buttons themselves, so the rest of the page is not restyled.
  let lastY = window.scrollY, pageH = 0, ticking = false, away = true, shown = false;
  if (nav) { nav.classList.add("away"); if (toTop) toTop.classList.add("low"); }
  const measure = () => { pageH = document.documentElement.scrollHeight; };
  measure();
  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(document.body); else addEventListener("resize", measure);
  const onScroll = () => {
    ticking = false;
    const y = window.scrollY, end = y + innerHeight >= pageH - 160;
    const show = end && y > 300;
    if (toTop && show !== shown) { shown = show; toTop.classList.toggle("show", show); }
    if (nav) {
      const a = y < 80 ? true : y < lastY - 6 ? false : y > lastY + 6 ? true : away;
      if (a !== away) { away = a; nav.classList.toggle("away", a); if (toTop) toTop.classList.toggle("low", a); }
    }
    if (Math.abs(y - lastY) > 6) lastY = y;
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
})();

// Smooth, gliding scroll for a mouse wheel (computers): each notch adds to a target and the page eases toward it, so it
// keeps moving a little after the wheel stops and slows down softly. Phones and trackpads already glide natively and are
// left alone (taking over touch scrolling makes it worse). Off for reduced motion, ctrl+wheel zoom and inner scroll areas.
// Each step jumps instantly: the page's CSS "scroll-behavior: smooth" would otherwise animate every step again and the
// page lags behind ("stuck"). Anything else that moves the page (scrollbar, keys, a menu link) stops the glide.
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(pointer: fine)").matches) return;
  var target = 0, cur = 0, running = false, lastWheel = 0, lastSet = -1, padUntil = 0;
  var maxY = function () { return Math.max(0, document.documentElement.scrollHeight - innerHeight); };
  function frame() {
    if (!running) return;
    // someone else moved the page since our last step: let it be, stop gliding
    if (lastSet >= 0 && Math.abs(scrollY - lastSet) > 3) { running = false; lastSet = -1; return; }
    target = Math.min(target, maxY());
    cur += (target - cur) * 0.12; // ease: 12% of the way each frame
    if (Math.abs(target - cur) < 0.5) { cur = target; running = false; }
    scrollTo({ top: cur, behavior: "instant" });
    lastSet = scrollY;
    if (running) requestAnimationFrame(frame); else lastSet = -1;
  }
  // a trackpad sends small or fractional steps (and sideways ones); a mouse wheel sends whole notches
  var isPad = function (e, d) { return e.deltaMode === 0 && (Math.abs(d) < 40 || d % 1 !== 0 || e.deltaX !== 0); };
  addEventListener("wheel", function (e) {
    if (e.ctrlKey || e.defaultPrevented || document.body.classList.contains("has-cover") && !document.body.classList.contains("opened")) return;
    var d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    var now = Date.now();
    // a trackpad: native scrolling for this whole gesture (its momentum events included), no taking turns with ours
    if (isPad(e, d)) padUntil = now + 600;
    if (now < padUntil) { running = false; lastSet = -1; return; }
    for (var el = e.target; el && el !== document.body; el = el.parentElement) { // let inner scroll areas scroll themselves
      if (el.scrollHeight > el.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) return;
    }
    e.preventDefault();
    if (!running || now - lastWheel > 400) { cur = target = scrollY; }
    lastWheel = now;
    target = Math.max(0, Math.min(maxY(), target + d * 1.15));
    if (!running) { running = true; lastSet = -1; requestAnimationFrame(frame); }
  }, { passive: false });
})();
