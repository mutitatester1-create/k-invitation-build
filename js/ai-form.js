// Upload form of the AI pages (views/dash/ai-new.ejs, views/admin/ai-fill-one.ejs): #aiForm, its button #aiGo, data-many = "Too many files"
(function () {
  // letter photos are made smaller before upload (long side 2200 px, JPEG): still sharp enough to read, and all pages
  // together stay under what the AI takes in one request. A file that can't be read, or is already small, is kept.
  const LONG = 2200;
  async function shrink(f) {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return f;
    try {
      const bm = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, LONG / Math.max(bm.width, bm.height));
      if (k === 1 && f.size < 1.5e6) { bm.close && bm.close(); return f; }
      const c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bm, 0, 0, c.width, c.height); bm.close && bm.close();
      const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86));
      return b && b.size < f.size ? new File([b], f.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : f;
    } catch { return f; }
  }
  let busy = null;
  document.querySelectorAll('#aiForm input[type=file]').forEach((inp) => {
    inp.addEventListener('change', async () => {
      const box = document.querySelector('.ai-thumbs[data-for="' + inp.name + '"]'), max = Number(inp.dataset.max);
      box.innerHTML = '';
      if (inp.files.length > max) { appAlert(document.getElementById('aiForm').dataset.many + ' (max ' + max + ')'); inp.value = ''; return; }
      if (inp.name === 'letter' && !inp.dataset.shrunk) {
        busy = (async () => {
          const out = await Promise.all([...inp.files].map(shrink)), dt = new DataTransfer();
          out.forEach((f) => dt.items.add(f));
          inp.dataset.shrunk = '1'; inp.files = dt.files; delete inp.dataset.shrunk; // setting files fires no change event
        })();
        await busy; busy = null;
      }
      [...inp.files].forEach((f) => {
        if (f.type === 'application/pdf') { const d = document.createElement('div'); d.className = 'pdf'; d.textContent = 'PDF'; box.append(d); return; }
        const im = document.createElement('img'); im.src = URL.createObjectURL(f); im.alt = ''; box.append(im);
      });
    });
  });
  const form = document.getElementById('aiForm');
  form.addEventListener('submit', async (e) => {
    const b = document.getElementById('aiGo');
    if (busy) { e.preventDefault(); b.disabled = true; await busy; form.submit(); return; } // still shrinking: send when done
    b.disabled = true; b.classList.add('busy');
  });
})();
