// Door check-in: scan guest QR codes with the camera (BarcodeDetector, or jsQR on iPhone), or tap a name.
(function () {
  const C = window.CHECKIN;
  if (!C) return;
  const $ = (s) => document.querySelector(s);
  const video = $("#video");
  const result = $("#scanResult");
  let stream = null, timer = null, busy = false, lastCode = "", lastAt = 0, detector = null, jsqrLoaded = false;

  async function send(body) {
    const r = await fetch(C.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return r.json().catch(() => ({ ok: false }));
  }

  function show(j) {
    result.hidden = false;
    if (!j.ok) {
      result.innerHTML = `<div class="notice" style="background:#fdecea;border-color:#f3c3bd;color:#8a2a1f;font-size:1.1rem">${j.error || C.notFound}</div>`;
      beep(220);
      return;
    }
    const g = j.guest;
    const name = document.createElement("b");
    name.textContent = g.name;
    const box = document.createElement("div");
    box.className = "notice";
    box.style.cssText = j.already ? "font-size:1.1rem" : "background:#e8f6ee;border-color:#bfe5cf;color:#185c3a;font-size:1.15rem";
    box.append(j.already ? C.already + ": " : C.ok + " ", name);
    const meta = [g.group_name, (g.rsvp_count || g.seats) > 1 ? "×" + (g.rsvp_count || g.seats) : ""].filter(Boolean).join(" · ");
    if (meta) { const s = document.createElement("div"); s.className = "small"; s.textContent = meta; box.append(s); }
    result.replaceChildren(box);
    if (!j.already) { const c = $("#ciCount"); c.textContent = Number(c.textContent) + 1; }
    beep(j.already ? 440 : 880);
    if (navigator.vibrate) navigator.vibrate(j.already ? [80, 60, 80] : 120);
  }

  function beep(freq) {
    try {
      const a = new (window.AudioContext || window.webkitAudioContext)();
      const o = a.createOscillator(); const g = a.createGain();
      o.frequency.value = freq; o.connect(g); g.connect(a.destination); g.gain.value = 0.08;
      o.start(); o.stop(a.currentTime + 0.15);
    } catch {}
  }

  async function onCode(code) {
    const now = Date.now();
    if (busy || (code === lastCode && now - lastAt < 4000)) return;
    busy = true; lastCode = code; lastAt = now;
    try { show(await send({ code })); } finally { busy = false; }
  }

  function loadJsQR() {
    return new Promise((res, rej) => {
      if (window.jsQR) return res();
      const s = document.createElement("script");
      s.src = "/js/vendor/jsQR.js";
      s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  async function start() {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    } catch { window.appAlert(C.noCam); return; }
    video.srcObject = stream;
    await video.play();
    $("#scanner").hidden = false;
    $("#startScan").hidden = true;
    $("#stopScan").hidden = false;
    if ("BarcodeDetector" in window) {
      try { detector = new BarcodeDetector({ formats: ["qr_code"] }); } catch { detector = null; }
    }
    if (!detector && !jsqrLoaded) { await loadJsQR(); jsqrLoaded = true; }
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    timer = setInterval(async () => {
      if (!video.videoWidth) return;
      if (detector) {
        try { const codes = await detector.detect(video); if (codes[0]) onCode(codes[0].rawValue); } catch {}
      } else if (window.jsQR) {
        const w = 480, h = Math.round((video.videoHeight / video.videoWidth) * 480);
        canvas.width = w; canvas.height = h;
        ctx.drawImage(video, 0, 0, w, h);
        const r = window.jsQR(ctx.getImageData(0, 0, w, h).data, w, h);
        if (r && r.data) onCode(r.data);
      }
    }, 300);
  }
  function stop() {
    clearInterval(timer);
    if (stream) stream.getTracks().forEach((t) => t.stop());
    stream = null;
    $("#scanner").hidden = true;
    $("#startScan").hidden = false;
    $("#stopScan").hidden = true;
  }
  $("#startScan") && $("#startScan").addEventListener("click", start);
  $("#stopScan") && $("#stopScan").addEventListener("click", stop);

  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-ci-gid]");
    if (!b) return;
    b.disabled = true;
    const j = await send({ gid: b.dataset.ciGid, undo: b.dataset.undo ? 1 : undefined });
    if (j.ok) location.reload(); else { show(j); b.disabled = false; }
  });
})();
