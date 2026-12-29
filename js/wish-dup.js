// Duplicate a wish letter (owner 2026-12-28): any [data-wish-dup="<id>"] button opens the new letter's words in a dialog; the copy is
// made only when its button is pressed (views/dash/_wishdup.ejs, POST /dashboard/events/:id/duplicate).
(function () {
  const en = document.documentElement.lang === "en", same = (a, b) => String(a || "").trim() === String(b || "").trim();
  async function open(btn) {
    if (btn.disabled) return; btn.disabled = true;
    try {
      const r = await fetch(`/dashboard/events/${btn.dataset.wishDup}/duplicate`, { headers: { "X-Requested-With": "fetch" } });
      if (!r.ok || r.redirected) throw 0;
      const d = document.createElement("dialog"); d.className = "proc-dlg wd-dlg"; d.setAttribute("aria-labelledby", "wdT"); d.innerHTML = await r.text();
      const f = d.querySelector("form"), W = JSON.parse(d.querySelector("[data-words]").textContent); if (!f) throw 0;
      let was = W[f.to.value] || {};
      // another recipient brings its own words, unless the owner wrote theirs
      f.to.addEventListener("change", () => {
        const now = W[f.to.value] || {};
        ["text_km", "text_en"].forEach((k) => { const i = f.elements[k]; if (i && (!i.value.trim() || same(i.value, was[k]))) i.value = now[k] || ""; });
        was = now;
      });
      f.addEventListener("submit", () => { const b = f.querySelector("[data-go]"); setTimeout(() => { b.disabled = true; }); });
      d.querySelector("[data-x]").addEventListener("click", () => d.close());
      d.addEventListener("mousedown", (e) => { if (e.target === d) d.close(); });
      d.addEventListener("close", () => { d.remove(); btn.focus({ preventScroll: true }); });
      document.body.append(d); d.showModal();
      const n = f.querySelector("[data-first]"); n.focus({ preventScroll: true }); n.select();
    } catch (e) { window.appAlert(en ? "Could not open it. Please try again." : "មិនអាចបើកបានទេ សូមព្យាយាមម្តងទៀត។"); }
    btn.disabled = false;
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-wish-dup]"); if (b) { e.preventDefault(); open(b); } });
  addEventListener("pageshow", (e) => { if (e.persisted) document.querySelectorAll(".wd-dlg").forEach((d) => d.close()); }); // back from the new letter
})();
