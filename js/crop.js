// Image cropper for file inputs: <input type="file" data-crop data-crop-out="900">.
// Picking a file opens a square crop window (drag to move, slider / wheel / pinch to zoom).
// "Use" puts the cropped PNG back into the same input, so the form uploads only the crop.
// A button with data-recrop="<image url>" data-target="<input name>" crops an image already saved.
(function () {
  const T = (km, en) => (document.documentElement.lang === "km" ? km : en);
  let modal, stage, img, zoom, state, onDone;

  function build() {
    modal = document.createElement("div");
    modal.className = "crop-modal";
    modal.innerHTML = `
      <div class="crop-box" role="dialog" aria-modal="true">
        <p class="crop-title">${T("កាត់រូប QR", "Crop the QR image")}</p>
        <div class="crop-stage"><img alt=""><div class="crop-frame"><i></i><i></i><i></i><i></i></div></div>
        <p class="crop-hint">${T("អូសដើម្បីផ្លាស់ទី · ពង្រីកឲ្យ QR ពេញប្រអប់", "Drag to move · zoom so the QR fills the square")}</p>
        <div class="crop-zoom"><span>−</span><input type="range" min="1" max="6" step="0.01" value="1" aria-label="Zoom"><span>+</span></div>
        <div class="crop-acts">
          <button type="button" class="btn ghost" data-act="cancel">${T("បោះបង់", "Cancel")}</button>
          <button type="button" class="btn" data-act="ok">${T("ប្រើរូបនេះ", "Use this")}</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    stage = modal.querySelector(".crop-stage");
    img = stage.querySelector("img");
    zoom = modal.querySelector("input[type=range]");
    zoom.addEventListener("input", () => setZoom(Number(zoom.value)));
    modal.addEventListener("click", (e) => {
      const a = e.target.closest("[data-act]");
      if (a) close(a.dataset.act === "ok");
      else if (e.target === modal) close(false);
    });
    document.addEventListener("keydown", (e) => { if (modal.classList.contains("on") && e.key === "Escape") close(false); });
    stage.addEventListener("wheel", (e) => { e.preventDefault(); setZoom(state.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); }, { passive: false });

    // drag and pinch
    const pts = new Map();
    let last = null;
    stage.addEventListener("pointerdown", (e) => { try { stage.setPointerCapture(e.pointerId); } catch {} pts.set(e.pointerId, [e.clientX, e.clientY]); last = null; });
    stage.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) return;
      const prev = pts.get(e.pointerId);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) { state.x += e.clientX - prev[0]; state.y += e.clientY - prev[1]; draw(); }
      else if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (last) setZoom(state.z * (d / last));
        last = d;
      }
    });
    const up = (e) => { pts.delete(e.pointerId); last = null; };
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
  }

  function size() { return stage.clientWidth; }
  function base() { return Math.max(size() / state.w, size() / state.h); } // scale where the image just covers the square
  function setZoom(z) {
    const S = size();
    const nz = Math.min(6, Math.max(1, z));
    // keep the centre of the square fixed while zooming
    const k = nz / state.z;
    state.x = S / 2 - (S / 2 - state.x) * k;
    state.y = S / 2 - (S / 2 - state.y) * k;
    state.z = nz;
    zoom.value = nz;
    draw();
  }
  function draw() {
    const S = size(), s = base() * state.z;
    const w = state.w * s, h = state.h * s;
    state.x = Math.min(0, Math.max(S - w, state.x));
    state.y = Math.min(0, Math.max(S - h, state.y));
    img.style.width = w + "px";
    img.style.height = h + "px";
    img.style.transform = `translate(${state.x}px,${state.y}px)`;
  }

  function open(src, done) {
    if (!modal) build();
    onDone = done;
    img.onload = () => {
      modal.classList.add("on");
      document.documentElement.style.overflow = "hidden";
      state = { w: img.naturalWidth, h: img.naturalHeight, z: 1, x: 0, y: 0 };
      const S = size(), s = base();
      state.x = (S - state.w * s) / 2;
      state.y = (S - state.h * s) / 2;
      zoom.value = 1;
      draw();
    };
    img.src = src;
  }

  function close(ok) {
    const S = size(), s = state ? base() * state.z : 1; // measure before hiding (a hidden stage has no width)
    modal.classList.remove("on");
    document.documentElement.style.overflow = "";
    const cb = onDone;
    onDone = null;
    if (!cb) return;
    if (!ok || !S) return cb(null);
    const out = Math.min(800, Math.round(S / s)) || 800; // never upscale past the source pixels
    const c = document.createElement("canvas");
    c.width = c.height = Math.max(300, out);
    const g = c.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = "high";
    g.drawImage(img, -state.x / s, -state.y / s, S / s, S / s, 0, 0, c.width, c.height);
    c.toBlob((b) => cb(b), "image/png");
  }

  function putFile(input, blob) {
    const dt = new DataTransfer();
    dt.items.add(new File([blob], "qr.png", { type: "image/png" }));
    input.files = dt.files;
    let pv = input.parentElement.querySelector(".crop-preview");
    if (!pv) { pv = document.createElement("img"); pv.className = "crop-preview"; input.insertAdjacentElement("afterend", pv); }
    pv.src = URL.createObjectURL(blob);
  }

  document.addEventListener("change", (e) => {
    const input = e.target.closest("input[type=file][data-crop]");
    if (!input || !input.files[0] || input.dataset.cropping) return;
    const f = input.files[0];
    if (!/^image\//.test(f.type)) return;
    const url = URL.createObjectURL(f);
    open(url, (blob) => {
      URL.revokeObjectURL(url);
      if (blob) putFile(input, blob);
      else { input.value = ""; const pv = input.parentElement.querySelector(".crop-preview"); if (pv) pv.remove(); }
    });
  });

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-recrop]");
    if (!b) return;
    const row = b.closest("[data-row]") || document;
    const input = row.querySelector(`input[type=file][data-crop]`);
    if (!input) return;
    open(b.dataset.recrop, (blob) => { if (blob) putFile(input, blob); });
  });
})();
