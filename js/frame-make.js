// Dashboard > Frames > New / Edit: the frame picture is made here on the device: a ready design plus the creator's
// text bands, or their own PNG cropped to a square. It must keep a see-through area for the photo; it is shrunk to
// 1080x1080 WebP (PNG where the browser can't make WebP, e.g. older Safari) and uploaded with the form.
(function () {
  const E = window.FRAME_EDIT, S = 1080, $ = (id) => document.getElementById(id);
  const form = $("frForm"), cv = $("frPrev"), cx = cv.getContext("2d");
  let mode = "design", design = null, designId = E.design || "", png = null, existing = null, dirty = !E.id;

  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  if (E.img) load(E.img).then((i) => { existing = i; draw(); });
  if (designId) { const b = document.querySelector('.fr-design[data-id="' + designId + '"]'); if (b) load(b.dataset.src).then((i) => { design = i; }); }

  // tabs
  document.querySelectorAll("[data-frtab]").forEach((t) => t.addEventListener("click", () => {
    mode = t.dataset.frtab;
    document.querySelectorAll("[data-frtab]").forEach((x) => x.classList.toggle("on", x === t));
    document.querySelectorAll("[data-frpane]").forEach((p) => { p.hidden = p.dataset.frpane !== mode; });
    draw();
  }));
  // pick a design
  $("frDesigns").addEventListener("click", async (e) => {
    const b = e.target.closest(".fr-design"); if (!b) return;
    document.querySelectorAll(".fr-design").forEach((x) => x.classList.toggle("on", x === b));
    designId = b.dataset.id; design = await load(b.dataset.src); dirty = true; draw();
  });
  ["frTop", "frBottom", "frFont", "frColor"].forEach((id) => $(id).addEventListener("input", () => { dirty = true; draw(); }));
  // own PNG: cropped to the middle square
  $("frPng").addEventListener("change", async () => {
    const f = $("frPng").files[0]; if (!f) return;
    const url = URL.createObjectURL(f); png = await load(url).catch(() => null); dirty = true; draw();
  });

  // text band: a rounded strip in the chosen colour with white text, shrunk to fit
  function band(text, cy, font, color) {
    if (!text) return;
    let size = 58; cx.font = `${size}px "${font}", "Battambang", sans-serif`;
    while (cx.measureText(text).width > 860 && size > 26) { size -= 2; cx.font = `${size}px "${font}", "Battambang", sans-serif`; }
    const w = Math.min(960, cx.measureText(text).width + 90), h = size * 1.9, x = (S - w) / 2, y = cy - h / 2;
    cx.save(); cx.shadowColor = "rgba(0,0,0,.25)"; cx.shadowBlur = 14; cx.shadowOffsetY = 4;
    cx.fillStyle = color; cx.beginPath(); cx.roundRect(x, y, w, h, h / 2); cx.fill(); cx.restore();
    cx.strokeStyle = "rgba(255,255,255,.55)"; cx.lineWidth = 3; cx.beginPath(); cx.roundRect(x + 7, y + 7, w - 14, h - 14, (h - 14) / 2); cx.stroke();
    cx.fillStyle = "#fff"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(text, S / 2, cy + size * 0.06);
  }
  async function draw() {
    cx.clearRect(0, 0, S, S);
    if (mode === "design" && design) {
      cx.drawImage(design, 0, 0, S, S);
      const font = $("frFont").value, color = $("frColor").value;
      try { await document.fonts.load(`58px "${font}"`, $("frTop").value + $("frBottom").value || "ក"); } catch (e) {}
      band($("frTop").value.trim(), 92, font, color);
      band($("frBottom").value.trim(), S - 92, font, color);
    } else if (mode === "upload" && png) {
      const k = Math.max(S / png.width, S / png.height);
      cx.drawImage(png, (S - png.width * k) / 2, (S - png.height * k) / 2, png.width * k, png.height * k);
    } else if (existing && !dirty) cx.drawImage(existing, 0, 0, S, S);
  }
  // a frame needs a see-through area (at least 8% of the picture)
  function holeShare() {
    const d = cx.getImageData(0, 0, S, S).data; let n = 0;
    for (let i = 3; i < d.length; i += 16) if (d[i] < 30) n++;
    return n / (d.length / 16);
  }

  // link name: cleaned and checked while typing
  const slug = form.elements.slug, msg = $("frSlugMsg"); let t = 0, slugOk = !!E.id;
  slug.addEventListener("input", () => {
    slug.value = slug.value.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_-]/g, "");
    clearTimeout(t); t = setTimeout(async () => {
      const r = await fetch("/dashboard/frames/slug?s=" + encodeURIComponent(slug.value) + "&id=" + E.id).then((x) => x.json()).catch(() => null);
      if (!r) return; slugOk = r.ok;
      msg.textContent = r.ok ? E.T.free : r.taken ? E.T.taken : E.T.bad; msg.className = r.ok ? "ok small" : "err small";
    }, 300);
  });

  const err = (m) => { $("frErr").textContent = m; $("frErr").hidden = !m; if (m) $("frErr").scrollIntoView({ block: "center", behavior: "smooth" }); };
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); err("");
    const fd = new FormData();
    ["title", "slug", "caption"].forEach((k) => fd.append(k, form.elements[k].value));
    if (dirty) {
      await draw();
      const has = (mode === "design" && design) || (mode === "upload" && png);
      if (!has) return err(E.T.pick);
      if (holeShare() < 0.08) return err(E.T.noHole);
      const blob = await new Promise((ok) => cv.toBlob((b) => (b && b.type === "image/webp" ? ok(b) : cv.toBlob(ok, "image/png")), "image/webp", 0.9));
      fd.append("image", blob, blob.type === "image/webp" ? "frame.webp" : "frame.png");
      // link preview (Telegram, Facebook): 1200x630 JPEG, the frame on a cream square over a blurred copy of itself
      const og = document.createElement("canvas"); og.width = 1200; og.height = 630;
      const o = og.getContext("2d");
      o.fillStyle = "#fbf4e6"; o.fillRect(0, 0, 1200, 630);
      o.filter = "blur(28px) brightness(.88)"; o.drawImage(cv, -30, -315, 1260, 1260); o.filter = "none";
      o.fillStyle = "#fbf4e6"; o.fillRect(300, 15, 600, 600); o.drawImage(cv, 300, 15, 600, 600);
      const ogBlob = await new Promise((ok) => og.toBlob(ok, "image/jpeg", 0.86));
      if (ogBlob) fd.append("og", ogBlob, "og.jpg");
      fd.append("spec", JSON.stringify(mode === "design" ? { design: designId, top: $("frTop").value, bottom: $("frBottom").value, font: $("frFont").value, color: $("frColor").value } : { upload: true }));
    }
    const btn = $("frSubmit"), label = btn.textContent; btn.disabled = true; btn.textContent = E.T.saving;
    const r = await fetch(E.post, { method: "POST", body: fd, credentials: "same-origin", headers: { Accept: "application/json" } }).then((x) => x.json()).catch(() => null);
    btn.disabled = false; btn.textContent = label;
    if (!r || !r.ok) return err((r && r.error) || E.T.fail);
    location.href = r.url;
  });
})();
