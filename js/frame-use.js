// /frame/<name>: the visitor's photo under the frame, on a 1080x1080 canvas. Drag to move, pinch / wheel / slider to
// zoom, turn by any angle (slider or two-finger twist, the button adds 90°). Saved as a 1080x1080 JPEG (quality .92:
// sharp, usually 200-500 KB). The photo is never uploaded; only a "used" count is sent when the picture is saved or shared.
(function () {
  const F = window.FRAME, S = 1080, RAD = Math.PI / 180;
  const cv = document.getElementById("frCanvas"), cx = cv.getContext("2d");
  const $ = (id) => document.getElementById(id);
  const frame = new Image();
  let photo = null, zoom = 1, ang = 0, ox = 0, oy = 0, counted = false;

  // the frame comes from the CDN or the Space: asked for with CORS, else the finished picture could not be saved; if that fails, this site's address
  frame.crossOrigin = "anonymous"; frame.onload = draw;
  frame.onerror = () => { const own = "/uploads/frames/" + F.img.split("?")[0].split("/").pop(); if (!frame.dataset.own) { frame.dataset.own = 1; frame.src = own; } };
  frame.src = F.img;
  // the scale that makes the turned photo cover the whole square at zoom 1
  function base() {
    if (!photo) return 1;
    const c = Math.abs(Math.cos(ang * RAD)), s = Math.abs(Math.sin(ang * RAD));
    return Math.max(S * (c + s) / Math.min(photo.width, photo.height), S / photo.width, S / photo.height);
  }
  function clamp() { // keep the square covered: the photo's spare size, measured along the square's sides
    if (!photo) return;
    const k = base() * zoom, c = Math.abs(Math.cos(ang * RAD)), s = Math.abs(Math.sin(ang * RAD));
    const spare = Math.max(0, (Math.min(photo.width, photo.height) * k - S * (c + s)) / 2);
    ox = Math.max(-spare, Math.min(spare, ox)); oy = Math.max(-spare, Math.min(spare, oy));
  }
  function draw() {
    cx.fillStyle = "#fff"; cx.fillRect(0, 0, S, S);
    if (photo) {
      const k = base() * zoom;
      cx.save(); cx.translate(S / 2 + ox, S / 2 + oy); cx.rotate(ang * RAD);
      cx.drawImage(photo, (-photo.width * k) / 2, (-photo.height * k) / 2, photo.width * k, photo.height * k);
      cx.restore();
    } else { cx.fillStyle = "#eee"; cx.fillRect(0, 0, S, S); }
    if (frame.complete && frame.naturalWidth) cx.drawImage(frame, 0, 0, S, S);
  }
  const angLabel = $("frAngleVal");
  function setAngle(a) {
    a = ((a + 180) % 360 + 360) % 360 - 180; // keep it in -180..180
    ang = Math.abs(a) < 1.5 ? 0 : a; // snaps to straight near 0°
    $("frAngle").value = ang; if (angLabel) angLabel.textContent = Math.round(ang) + "°";
    clamp(); draw();
  }

  // choose a photo (big photos are scaled down to 2160 px on the long side first: plenty for zooming, light on phones)
  const pick = () => $("frFile").click();
  $("frPick").onclick = pick; $("frPickBig").onclick = pick;
  $("frFile").onchange = () => {
    const file = $("frFile").files[0];
    if (!file) return;
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const m = Math.min(1, 2160 / Math.max(im.width, im.height));
      if (m < 1) { const c = document.createElement("canvas"); c.width = Math.round(im.width * m); c.height = Math.round(im.height * m); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); photo = c; }
      else photo = im;
      zoom = 1; ox = 0; oy = 0; $("frZoom").value = 1; setAngle(0);
      $("frPickBig").hidden = true; $("frTools").hidden = false; $("frTools2").hidden = false; $("frHint").hidden = false;
      $("frSave").disabled = false; $("frShare").disabled = false;
      draw();
    };
    im.src = url;
  };
  $("frZoom").oninput = () => { zoom = +$("frZoom").value; clamp(); draw(); };
  $("frAngle").oninput = () => setAngle(+$("frAngle").value);
  $("frRotate").onclick = () => setAngle(Math.round((ang + 90) / 90) * 90);
  $("frReset").onclick = () => { zoom = 1; ox = 0; oy = 0; $("frZoom").value = 1; setAngle(0); };

  // drag, pinch and twist (pointer events), wheel zoom
  const pts = new Map(); let start = null;
  const scale = () => S / cv.getBoundingClientRect().width;
  cv.addEventListener("pointerdown", (e) => { if (!photo) return; cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); start = null; });
  cv.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) { ox += (e.clientX - prev[0]) * scale(); oy += (e.clientY - prev[1]) * scale(); clamp(); draw(); }
    else if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD;
      if (!start) start = { d, zoom, t, ang };
      zoom = Math.max(1, Math.min(4, start.zoom * (d / start.d))); $("frZoom").value = zoom;
      setAngle(start.ang + (t - start.t));
    }
  });
  const up = (e) => { pts.delete(e.pointerId); start = null; };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", (e) => { if (!photo) return; e.preventDefault(); zoom = Math.max(1, Math.min(4, zoom * (e.deltaY < 0 ? 1.06 : 0.94))); $("frZoom").value = zoom; clamp(); draw(); }, { passive: false });

  // save / share
  const blob = () => new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.92));
  const count = () => {
    if (counted) return; counted = true;
    fetch("/frame/" + encodeURIComponent(F.slug) + "/used", { method: "POST", credentials: "same-origin" }).catch(() => {});
    const u = $("frUses"); if (u) u.textContent = Number((parseInt(u.textContent.replace(/\D/g, ""), 10) || 0) + 1).toLocaleString();
  };
  const fileName = () => "frame-" + F.name + ".jpg";
  $("frSave").onclick = async () => {
    const b = await blob(); if (!b) return;
    const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = fileName();
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    count(); if (window.toast) window.toast(F.T.saved);
  };
  // Share with the picture where the phone can (iPhone / Android); the button stays hidden elsewhere
  const probe = new File([new Blob(["x"], { type: "image/jpeg" })], "x.jpg", { type: "image/jpeg" });
  if (navigator.canShare && navigator.canShare({ files: [probe] })) {
    $("frShare").hidden = false;
    $("frShare").onclick = async () => {
      const b = await blob(); if (!b) return;
      try { await navigator.share({ files: [new File([b], fileName(), { type: "image/jpeg" })], title: F.T.shareTitle, text: F.shareText }); count(); } catch (e) {}
    };
  }
})();
