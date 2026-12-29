// Admin > Templates > Compress (views/admin/compress.ejs, src/assetopt.js): finds the pictures and music a template's demo
// loads (a test load through src/slow.js with no slowdown: open, scroll to the end), then lets the admin try smaller drafts,
// compare them, preview the template with them and race it before/after at a phone speed.
(function () {
  const $ = (id) => document.getElementById(id), KM = window.CP.km, L = (km, en) => (KM ? km : en);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const kb = (b) => (b >= 1048576 ? (b / 1048576).toFixed(2) + " MB" : Math.round(b / 1024) + " KB");
  const post = (u, b) => fetch(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || r.status); return j; });
  const key = async (speed, opt) => (await (await fetch(`/admin/speed/key?speed=${speed}${opt ? "&opt=1" : ""}`)).json()).key;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let rows = [], tpl = "";
  // what is scanned: a template's demo, the home page, or one customer's invitation as its owner sees it (no view counted)
  let target = null; // { kind: "tpl", id } | { kind: "home" } | { kind: "inv", slug, ... }
  const pagePath = () => (!target ? "" : target.kind === "home" ? "/" : target.kind === "inv" ? `/i/${target.slug}?preview=1&bar=0` : `/demo/${target.id}`);

  // pictures the page cuts or tiles by their own pixels (a stretchable frame, a pattern without a size): another width would
  // change how they look, so only their quality may change
  function fixedOf(w) {
    const out = new Set(), add = (img, bad) => { const u = /url\("?([^")]+)/.exec(img || ""), m = u && /\/img\/[\w./-]+\.(?:webp|png|jpe?g)/.exec(u[1]); if (m && bad) out.add(m[0]); };
    const layers = (v) => { const o = [""]; let d = 0; for (const c of String(v || "")) { if (c === "(") d++; else if (c === ")") d--; if (c === "," && !d) o.push(""); else o[o.length - 1] += c; } return o.map((x) => x.trim()); }; // commas inside gradients don't count
    for (const el of w.document.querySelectorAll("body, body *")) for (const ps of [null, "::before", "::after"]) {
      const c = w.getComputedStyle(el, ps); if (ps && (c.content === "none" || c.content === "normal")) continue;
      add(c.borderImageSource, c.borderImageSlice.split(/\s+/).some((x) => /^[\d.]+$/.test(x) && Number(x) > 0));
      for (const [img, size] of [[c.backgroundImage, c.backgroundSize], [c.maskImage || c.webkitMaskImage, c.maskSize || c.webkitMaskSize]]) { if (!img || img === "none") continue; const z = layers(size); layers(img).forEach((u, i) => add(u, /^auto( auto)?$/.test(z[i % z.length]))); }
    }
    return [...out];
  }

  // load the demo through a test link, open it and scroll to the end; resolves with the speed log once nothing loads any more
  async function drive(frame, k, page, max = 90000) {
    const src = `/slow/${k}${page}`, path = src.split("?")[0], t0 = Date.now();
    frame.src = src;
    const win = () => { try { const w = frame.contentWindow; return w.location.pathname === path && w.document.readyState !== "loading" && w.document.body ? w : null; } catch { return null; } };
    while (!win() && Date.now() - t0 < max) await sleep(200);
    await sleep(1500);
    let w = win(); const b = w && w.document.getElementById("openBtn");
    if (b) { for (let i = 0; i < 40 && !(b.offsetParent || b.getClientRects().length); i++) await sleep(250); b.click(); await sleep(2500); }
    w = win();
    if (w) { const H = w.document.documentElement.scrollHeight; for (let y = 0; y < Math.min(H, 20000); y += Math.round(w.innerHeight * 0.8)) { w.scrollTo({ top: y, behavior: "instant" }); await sleep(250); } }
    let quiet = 0, g = null;
    while (Date.now() - t0 < max) {
      g = await (await fetch("/admin/speed/log?key=" + encodeURIComponent(k))).json();
      if (g.list.some((f) => f.busy)) quiet = 0; else if ((quiet += 500) >= 2500) break;
      await sleep(500);
    }
    return g;
  }

  function total() {
    const now = rows.reduce((s, r) => s + (r.draft && r.draft.applied ? r.draft.size : sz(r)), 0);
    const nu = rows.reduce((s, r) => s + (r.draft && r.draft.use && !r.draft.stale ? r.draft.size : sz(r)), 0);
    $("cpNow").textContent = kb(now); $("cpNew").textContent = kb(nu);
    $("cpSave").textContent = now > nu ? "−" + kb(now - nu) + " (" + Math.round((1 - nu / now) * 100) + "%)" : "";
  }
  const isImg = (r) => r.kind === "img", isVid = (r) => r.kind === "video", sz = (r) => (r.info ? r.sent : r.size);
  const KIND = { img: L("រូបភាព", "picture"), video: L("វីដេអូ", "video"), audio: L("តន្ត្រី", "music"), font: L("ពុម្ពអក្សរ", "font"), css: L("រចនាប័ទ្ម", "style"), js: L("ស្គ្រីប", "script") };
  function rowHtml(r, i) {
    const max = rows[0] ? sz(rows[0]) : 1, d = r.draft;
    if (d && r.anim) d.w = d.w || r.w;
    if (r.info) return `<div class="cp-row info" data-i="${i}" data-k="code"><div class="au">${r.kind === "font" ? "Aa" : "{ }"}</div>
      <div><div class="cp-p">${esc(r.p)}</div><div class="cp-meta">${KIND[r.kind]} · ${L("ផ្ញើ", "sent")} ${kb(r.sent)}${r.sent !== r.size ? " (" + kb(r.size) + " " + L("មុនបង្ហាប់", "before gzip") + ")" : ""}${r.use.global ? ` <span class="cp-tag glob">${L("រួម៖ គ្រប់គំរូ", "shared: every template")}</span>` : ""}</div><div class="cp-bar"><i style="width:${Math.max(2, (sz(r) / max) * 100)}%"></i></div></div>
      <div class="cp-do"><span class="small muted">${L("មិនបង្រួមនៅទីនេះ", "not compressed here")}</span></div></div>`;
    if (r.kind === "up") {
      const u = r.up, ok = u.copies.filter((c) => c.state === "ok");
      const note = u.small ? L(`ច្បាប់ចម្លងតូច (${u.kind || "?"})`, `small copy (${u.kind || "?"})`) + (u.orig ? L(` នៃរូបដើម ${kb(u.orig)}`, ` of a ${kb(u.orig)} original`) + ` <b class="ok">−${Math.round((1 - r.size / u.orig) * 100)}%</b>` : "")
        : ok.length ? `<span class="worse">${L("រូបដើមត្រូវបានផ្ញើ ទោះមានច្បាប់តូច", "original sent, though a small copy exists")}: ${ok.map((c) => c.kind + " " + kb(c.bytes)).join(", ")}</span>`
        : u.copies.some((c) => c.state === "none") ? L("រូបដើមស្រាលជាងច្បាប់តូចហើយ", "the original is already the lighter one")
        : `<span class="worse">${L("មិនទាន់មានច្បាប់តូច៖ នឹងធ្វើដោយស្វ័យប្រវត្តិ ស្កេនម្តងទៀតបន្តិចក្រោយ", "no small copy yet: it is made by itself, scan again in a minute")}</span>`;
      return `<div class="cp-row${u.small ? " done" : ""}" data-i="${i}" data-k="up"><img class="th" src="${esc(r.p)}" loading="lazy" alt="" data-cmp>
        <div><div class="cp-p">${esc(r.p)}</div><div class="cp-meta">${L("រូបអតិថិជន", "customer photo")} · ${kb(r.size)} · ${r.w}×${r.h} · ${note}</div><div class="cp-bar"><i style="width:${Math.max(2, Math.round((sz(r) / max) * 100))}%"></i></div></div>
        <div class="cp-do"><span class="small muted">${L("ធ្វើដោយស្វ័យប្រវត្តិ", "made automatically")}</span></div></div>`;
    }
    const meta = isVid(r) ? `${r.w}×${r.h} · ${Math.round(r.dur * 10) / 10} s · ${r.br} kbps${r.alpha ? " · " + L("ថ្លា", "transparent") : ""}${r.audio ? " · " + L("មានសំឡេង", "with sound") : ""}` : isImg(r) ? `${r.w}×${r.h}${r.alpha ? " · " + L("ថ្លា", "transparent") : ""}${r.anim ? " · " + L("មានចលនា", "animated") : ""}` : `${Math.round(r.dur)} s · ${r.br} kbps`;
    const ctl = r.anim
      ? `<label class="small">Q <input class="input small" data-q type="number" min="10" max="95" value="${d ? d.q : 26}" style="width:58px"></label>
         <select class="input small" data-s>${[[1, L("គ្រប់រូប", "every frame")], [2, L("រូបទី ២ ម្តង", "every 2nd frame")], [3, L("រូបទី ៣ ម្តង", "every 3rd frame")]].map(([v, t]) => `<option value="${v}"${(d ? d.step || 1 : 2) === v ? " selected" : ""}>${t}</option>`).join("")}</select>`
      : isVid(r)
      ? `<label class="small">Q <input class="input small" data-q type="number" min="30" max="95" value="${d ? d.q : 78}" style="width:58px"></label>
         <select class="input small" data-w>${[0, 1080, 720, 540, 480, 360].map((w) => `<option value="${w}"${(d ? d.mw : (r.w > 540 ? 540 : 0)) === w ? " selected" : ""}>${w ? "≤ " + w + " px" : L("ទំហំដដែល", "same size")}</option>`).join("")}</select>`
      : isImg(r)
      ? `<label class="small">Q <input class="input small" data-q type="number" min="30" max="95" value="${d ? d.q : 78}" style="width:58px"${/\.png$/i.test(r.p) ? " disabled title='PNG: " + L("ប្តូរទំហំប៉ុណ្ណោះ", "resize only") + "'" : ""}></label>
         <select class="input small" data-w${r.fixed ? " disabled" : ""}>${(r.fixed ? [0] : [0, 1600, 1200, 1080, 800, 600, 400, 300, 200, 100]).map((w) => `<option value="${w}"${(r.fixed ? 0 : d ? d.mw : (r.w > 1200 ? 1200 : 0)) === w ? " selected" : ""}>${w ? "≤ " + w + " px" : L("ទំហំដដែល", "same size")}</option>`).join("")}</select>`
      : `<select class="input small" data-b>${[48, 64, 80, 96, 112, 128].map((b) => `<option${(d ? d.br : 96) === b ? " selected" : ""}>${b}</option>`).join("")}</select> kbps <label class="small"><input type="checkbox" data-mono${d && d.mono ? " checked" : ""}> mono</label>`;
    const res = d ? (d.applied ? `<span class="small">✓ ${L("បានដាក់ប្រើហើយ", "already in use")}</span>`
      : `<span class="${d.size >= r.size ? "worse" : ""}">${kb(d.size)} <b>${d.size < r.size ? "−" + Math.round((1 - d.size / r.size) * 100) + "%" : L("ធំជាង", "bigger")}</b></span>${isImg(r) || isVid(r) ? ` · ${d.w}×${d.h}` : ""}${d.stale ? ` <span class="worse small">${L("ឯកសារដើមបានប្តូរ", "original changed")}</span>` : ""}
         <br><label class="small"><input type="checkbox" data-use${d.use ? " checked" : ""}> ${L("ប្រើ", "Use")}</label> <button type="button" class="btn ghost small" data-cmp>${L("ប្រៀបធៀប", "Compare")}</button> <button type="button" class="btn ghost small" data-drop title="${L("លុបសាកល្បងនេះ", "Remove this try")}">✕</button>`) : "";
    return `<div class="cp-row${d && d.use && !d.stale ? " done" : ""}" data-i="${i}" data-k="${r.kind}">
      ${isImg(r) ? `<img class="th" src="${esc(r.p)}" loading="lazy" alt="" data-cmp>` : isVid(r) ? `<video class="th" src="${esc(r.p)}#t=1" muted playsinline preload="metadata" data-cmp></video>` : `<div class="au">♪</div>`}
      <div><div class="cp-p">${esc(r.p)}</div><div class="cp-meta">${KIND[r.kind]} · ${kb(r.size)} · ${meta}${r.fixed ? ` <span class="cp-tag fix" title="${L("គំរូកាត់រូបនេះតាមភីកសែល។ បើប្តូរទំហំ ស៊ុមនឹងខុសរូបរាង។ ប្តូរបានតែគុណភាព។", "The template cuts this picture by its pixels. Another width would spoil the frame, so only the quality can change.")}">${L("ទំហំថេរ៖ ប្តូរបានតែគុណភាព", "size locked: quality only")}</span>` : ""}${r.use && r.use.global ? ` <span class="cp-tag glob" title="${esc((r.use.by || []).join(", "))}">${r.use.demo ? L("រូបគំរូ៖ គ្រប់ demo (មិនមែនលិខិតអតិថិជន)", "sample photo: every demo, not customers' invitations") : L("រួម៖ គំរូច្រើនប្រើ", "shared: many templates use it")}</span>` : ""}</div><div class="cp-bar"><i style="width:${Math.max(2, (sz(r) / max) * 100)}%"></i></div></div>
      <div class="cp-do">${ctl}<button type="button" class="btn small" data-try>${L("សាក", "Try")}</button><div class="cp-res">${res}</div></div></div>`;
  }
  // filter chips: kind of file, and shared only
  let filt = "all";
  const FILTS = [["all", L("ទាំងអស់", "All")], ["img", L("រូបភាព", "Pictures")], ["video", L("វីដេអូ", "Video")], ["audio", L("តន្ត្រី", "Music")], ["code", L("ពុម្ពអក្សរ រចនាប័ទ្ម ស្គ្រីប", "Fonts, styles, scripts")], ["up", L("រូបអតិថិជន", "Customer photos")], ["shared", L("ឯកសាររួម", "Shared")], ["own", L("តែគំរូនេះ", "This template only")]];
  const shown = (r) => filt === "all" || (filt === "shared" ? r.use && r.use.global : filt === "own" ? !(r.use && r.use.global) : filt === "code" ? r.info : r.kind === filt);
  const chips = () => { let b = $("cpFilt"); if (!b) { b = document.createElement("div"); b.id = "cpFilt"; b.className = "cp-filt"; $("cpList").before(b); b.onclick = (e) => { const c = e.target.closest("[data-f]"); if (c) { filt = c.dataset.f; draw(); } }; }
    b.innerHTML = FILTS.map(([k, t]) => { const n = rows.filter((r) => { const o = filt; filt = k; const y = shown(r); filt = o; return y; }); return n.length || k === "all" ? `<button type="button" class="btn ghost small${filt === k ? " on" : ""}" data-f="${k}">${t} <small>${n.length} · ${kb(n.reduce((s, r) => s + sz(r), 0))}</small></button>` : ""; }).join(""); };
  const draw = () => { $("cpList").innerHTML = rows.map((r, i) => (shown(r) ? rowHtml(r, i) : "")).join(""); chips(); total(); };
  const redraw = (i) => { const el = document.querySelector(`.cp-row[data-i="${i}"]`); if (el) el.outerHTML = rowHtml(rows[i], i); total(); };

  async function tryRow(i, o) {
    const r = rows[i], el = document.querySelector(`.cp-row[data-i="${i}"]`);
    if (!o) o = { step: el.querySelector("[data-s]")?.value, q: el.querySelector("[data-q]")?.value, mw: el.querySelector("[data-w]")?.value, br: el.querySelector("[data-b]")?.value, mono: el.querySelector("[data-mono]")?.checked };
    const btn = el && el.querySelector("[data-try]"); if (btn) { btn.disabled = true; btn.textContent = "…"; }
    try { rows[i] = { ...(await post("/admin/compress/try", { p: r.p, ...o, ...(r.fixed ? { mw: 0 } : {}) })).row, fixed: r.fixed }; } catch (e) { window.appAlert(r.p + ": " + e.message); }
    redraw(i);
  }

  // picking a template: search (name, code, id), a pasted link (/demo/..., /i/..., a test link), or the picture grid
  const TPLS = window.CP.tpls, byId = new Map(TPLS.map((t) => [t.id, t])), today = Date.now();
  const fresh = (t) => t.added && today - Date.parse(t.added) < 3 * 864e5;
  const tags = (t) => (t.on ? "" : `<span class="cp-tag hid">${L("លាក់", "hidden")}</span>`) + (fresh(t) ? `<span class="cp-tag new">${L("ថ្មី", "new")}</span>` : "");
  const pic = (t) => (t.thumb ? `<img src="${esc(t.thumb)}" alt="" loading="lazy">` : `<img alt="">`);
  const find = (q) => { q = q.trim().toLowerCase(); if (!q) return TPLS; return TPLS.filter((t) => [t.en, t.km, t.id, t.code].some((x) => String(x || "").toLowerCase().includes(q))); };
  let run = 0; // goes up with every pick: a speed test or scan still running for the one before is dropped
  const pick = (tg, html, q, scan) => {
    target = tg; $("cpTpl").value = tg.kind === "tpl" ? tg.id : ""; $("cpQ").value = ""; $("cpSug").hidden = true; $("cpScan").disabled = false;
    $("cpSel").hidden = false; $("cpSel").innerHTML = html; history.replaceState(null, "", "?" + q); rows = []; $("cpMain").hidden = true;
    run++; $("cpRaceBox").hidden = true; $("cpRaceBox").innerHTML = ""; $("cpRace").disabled = false; // the phones of the template before go away
    if (scan) $("cpScan").click();
  };
  function select(id, scan) {
    const t = byId.get(id); if (!t) return;
    pick({ kind: "tpl", id }, `${pic(t)}<div><b>${esc(t.en)}</b>${tags(t)}<small>${esc(t.code)} · ${esc(t.id)}${t.added ? " · " + L("បន្ថែម ", "added ") + t.added : ""}</small><a class="small" href="/demo/${esc(t.id)}" target="_blank" rel="noopener">${L("បើកគំរូ", "Open demo")} ↗</a></div>`, "t=" + id, scan);
  }
  function selectHome(scan) {
    pick({ kind: "home" }, `<div class="au">⌂</div><div><b>${L("ទំព័រដើម", "Home page")}</b><small>${L("រូបភាព និងរូបមានចលនារបស់គំរូនៅទំព័រដើម", "the pictures and moving template previews on the home page")}</small><a class="small" href="/" target="_blank" rel="noopener">${L("បើក", "Open")} ↗</a></div>`, "home=1", scan);
  }
  function selectInv(v, scan) {
    pick({ kind: "inv", ...v }, `${v.thumb ? `<img src="${esc(v.thumb)}" alt="">` : ""}<div><b>${esc(v.title || "/i/" + v.slug)}</b><small>${L("លិខិតមួយ", "one invitation")} · /i/${esc(v.slug)} · ${esc(v.tplName)}</small>
      <small>${L("ស្កេនដូចម្ចាស់មើល (មិនរាប់ការមើល) រួមទាំងរូបរបស់អតិថិជន", "scanned as its owner sees it (no view counted), with the customer's own photos")}</small>
      <a class="small" href="/i/${esc(v.slug)}?preview=1" target="_blank" rel="noopener">${L("បើក", "Open")} ↗</a> · <a class="small" href="#" data-its="${esc(v.tpl)}">${L("ស្កេនគំរូរបស់វាវិញ", "scan its template instead")}</a></div>`, "i=" + encodeURIComponent(v.slug), scan);
  }
  $("cpSel").addEventListener("click", (e) => { const a = e.target.closest("[data-its]"); if (a) { e.preventDefault(); select(a.dataset.its, true); } });
  $("cpHome").onclick = () => selectHome(true);
  let sugAt = -1;
  const sug = (list) => { sugAt = -1; const box = $("cpSug"); box.hidden = !list.length; box.innerHTML = list.slice(0, 12).map((t) => `<button type="button" data-id="${esc(t.id)}">${pic(t)}<span><b>${esc(t.en)}</b>${tags(t)}<small>${esc(t.code)} · ${esc(t.id)}</small></span></button>`).join(""); };
  $("cpQ").addEventListener("input", async () => {
    const q = $("cpQ").value.trim();
    if (/\/|^https?:/i.test(q)) { // a link: ask the server which template it is
      const r = await (await fetch("/admin/compress/find?u=" + encodeURIComponent(q))).json().catch(() => ({}));
      if (r.inv) selectInv(r.inv, true); else if (r.id) select(r.id, true); else { $("cpSug").hidden = false; $("cpSug").innerHTML = `<div class="small" style="padding:10px">${esc(r.error || "?")}</div>`; }
      return;
    }
    sug(q ? find(q) : []);
  });
  $("cpQ").addEventListener("keydown", (e) => {
    const b = [...$("cpSug").querySelectorAll("button")]; if (!b.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sugAt = (sugAt + (e.key === "ArrowDown" ? 1 : -1) + b.length) % b.length; b.forEach((x, i) => x.classList.toggle("on", i === sugAt)); b[sugAt].scrollIntoView({ block: "nearest" }); }
    else if (e.key === "Enter") { e.preventDefault(); select(b[Math.max(0, sugAt)].dataset.id, true); }
    else if (e.key === "Escape") $("cpSug").hidden = true;
  });
  $("cpSug").addEventListener("click", (e) => { const b = e.target.closest("[data-id]"); if (b) select(b.dataset.id, true); });
  document.addEventListener("click", (e) => { if (!e.target.closest(".cp-find")) $("cpSug").hidden = true; });
  const grid = () => {
    let list = find($("cpGQ").value);
    if ($("cpGNew").checked) list = [...list].sort((a, b) => (b.added || "").localeCompare(a.added || ""));
    $("cpGridBody").innerHTML = list.map((t) => `<button type="button" data-id="${esc(t.id)}" class="${t.id === $("cpTpl").value ? "on" : ""}">${pic(t)}<span>${esc(t.en)}${tags(t)}<small>${esc(t.code)}</small></span></button>`).join("") || `<p class="muted">${L("រកមិនឃើញ", "Nothing found")}</p>`;
  };
  $("cpChoose").onclick = () => { $("cpGQ").value = ""; grid(); $("cpGrid").showModal(); $("cpGQ").focus(); };
  $("cpGQ").addEventListener("input", grid); $("cpGNew").addEventListener("change", grid);
  $("cpGridBody").addEventListener("click", (e) => { const b = e.target.closest("[data-id]"); if (b) { $("cpGrid").close(); select(b.dataset.id, true); } });
  $("cpGX").onclick = () => $("cpGrid").close();
  $("cpGrid").addEventListener("click", (e) => { if (e.target === $("cpGrid")) $("cpGrid").close(); });

  $("cpScan").onclick = async () => {
    if (!target) return; tpl = target.kind === "tpl" ? target.id : "";
    const f = $("cpFrame"), me = run; f.hidden = false; $("cpScan").disabled = true; $("cpMsg").textContent = L("កំពុងបើកទំព័រ ហើយរមូរដល់ចុង…", "Opening the page and scrolling to the end…");
    try {
      const g = await drive(f, await key("full"), pagePath(), 60000);
      const paths = g.list.map((x) => x.p).filter((p) => /^\/(img|audio|video|fonts|css|js|uploads)\//.test(p));
      if (me !== run) return;
      const got = (await post("/admin/compress/rows", { paths, fixed: fixedOf(f.contentWindow) })).rows; if (me !== run) return;
      rows = got.sort((a, b) => sz(b) - sz(a));
      const ups = rows.filter((r) => r.kind === "up").length;
      $("cpMsg").textContent = L(`រកឃើញ ${rows.length} ឯកសារ`, `Found ${rows.length} files`) + (ups ? L(` (រូបអតិថិជន ${ups})`, ` (${ups} customer photos)`) : "");
      $("cpMain").hidden = false; draw();
    } catch (e) { if (me !== run) return; $("cpMsg").textContent = "Error: " + e.message; }
    f.hidden = true; f.src = "about:blank"; $("cpScan").disabled = false;
  };
  { const Q = new URLSearchParams(location.search);
    if (Q.get("i")) fetch("/admin/compress/find?u=" + encodeURIComponent("/i/" + Q.get("i"))).then((r) => r.json()).then((r) => (r.inv ? selectInv(r.inv, true) : null), () => {});
    else if (Q.has("home")) selectHome(true);
    else if ($("cpTpl").value) select($("cpTpl").value, true); }

  $("cpList").addEventListener("click", async (e) => {
    const el = e.target.closest(".cp-row"); if (!el) return; const i = Number(el.dataset.i), r = rows[i];
    if (e.target.closest("[data-try]")) return tryRow(i);
    if (e.target.closest("[data-drop]")) { await post("/admin/compress/drop", { p: r.p }); r.draft = null; return redraw(i); }
    if (e.target.closest("[data-cmp]")) return compare(r);
  });
  $("cpList").addEventListener("change", async (e) => {
    if (!e.target.matches("[data-use]")) return; const i = Number(e.target.closest(".cp-row").dataset.i);
    await post("/admin/compress/use", { p: rows[i].p, use: e.target.checked }); rows[i].draft.use = e.target.checked; redraw(i);
  });
  $("cpAuto").onclick = async () => {
    const mw = Number($("cpAutoW").value), q = Number($("cpAutoQ").value), br = Number($("cpAutoB").value);
    const todo = rows.map((r, i) => [r, i]).filter(([r]) => !(r.draft && r.draft.applied) && !r.info && r.kind !== "up" && r.size > 40 * 1024 && (isImg(r) || isVid(r) || r.br > br + 8));
    $("cpAuto").disabled = true;
    for (let k = 0; k < todo.length; k++) { $("cpAuto").textContent = `${k + 1} / ${todo.length}…`; const [r, i] = todo[k]; await tryRow(i, r.anim ? { q: 26, step: 2, mw: 0 } : { q, mw: isVid(r) ? (r.w > 540 ? 540 : 0) : isImg(r) && r.w > mw ? mw : 0, br }); }
    $("cpAuto").disabled = false; $("cpAuto").textContent = L("សាកឯកសារធំៗទាំងអស់", "Try all big files");
  };
  $("cpPrev").onclick = async () => { const w = open("about:blank"); w.location = `/slow/${await key("full", true)}${pagePath()}`; };

  // before / after: the same template at the picked phone speed, with the site's files and with the ticked drafts
  $("cpRace").onclick = async () => {
    const box = $("cpRaceBox"), me = run, sp = $("cpSpeed"), v = sp.value, name = sp.selectedOptions[0].textContent; box.hidden = false;
    box.innerHTML = [L("មុន", "Before"), L("ក្រោយ", "After")].map((t, k) => `<div><b>${t}</b><iframe data-k="${k}" title="${t}"></iframe><span class="small" data-out="${k}">…</span></div>`).join("")
      + `<p class="muted small cp-race-n">${v === "full" ? L("ល្បឿនអ៊ីនធឺណិតពិតរបស់អ្នក", "Your own internet speed") : L(`សាកក្នុងល្បឿនយឺតដោយចេតនា៖ ${name}។ ទូរស័ព្ទពិតជាធម្មតាលឿនជាងនេះ។`, `Slowed down on purpose: ${name}. A real phone is usually faster.`)}</p>`;
    $("cpRace").disabled = true;
    const go = async (k) => {
      const f = box.querySelector(`[data-k="${k}"]`), out = box.querySelector(`[data-out="${k}"]`), kk = await key(v, k === 1);
      const g = await drive(f, kk, pagePath(), 120000), end = Math.max(...g.list.map((x) => x.t1 || 0), 0);
      out.innerHTML = `${L("ទាញយក", "Downloaded")} <b>${kb(g.bytes)}</b> · ${L("ផ្ទុកចប់", "all loaded")} <b>${(end / 1000).toFixed(1)} s</b>`;
    };
    await Promise.all([go(0), go(1)]).catch((e) => { if (me === run) window.appAlert(e.message); });
    if (me === run) $("cpRace").disabled = false;
  };

  // side by side, same zoom, scrolled together
  function compare(r) {
    const d = r.draft, dlg = $("cpCmp"); if (!d) { if (isImg(r) || isVid(r)) window.open(r.p); return; }
    $("cpCmpT").textContent = r.p;
    const fig = (src, t) => isImg(r) ? `<div><figure><figcaption>${t}</figcaption><img src="${esc(src)}" alt=""></figure></div>` : isVid(r) ? `<div style="background:#000"><figure><figcaption>${t}</figcaption><video src="${esc(src)}" muted loop playsinline autoplay style="display:block;width:100%"></video></figure></div>` : `<div style="background:#fff;padding:12px"><figcaption>${t}</figcaption><audio controls preload="none" src="${esc(src)}" style="width:100%"></audio></div>`;
    $("cpCmpBody").innerHTML = fig(r.p, `${L("ដើម", "Original")} · ${kb(r.size)}${isImg(r) || isVid(r) ? " · " + r.w + "×" + r.h : ""}`) + fig(d.url, `${L("ថ្មី", "Draft")} · ${kb(d.size)}${isImg(r) || isVid(r) ? " · " + d.w + "×" + d.h : ""}`);
    const zoom = (z) => { dlg.querySelectorAll("[data-z]").forEach((b) => b.classList.toggle("on", Number(b.dataset.z) === z)); $("cpCmpBody").querySelectorAll("img").forEach((im) => { im.style.width = z === 1 ? "100%" : r.w * z / 2 + "px"; }); };
    dlg.querySelectorAll("[data-z]").forEach((b) => { b.onclick = () => zoom(Number(b.dataset.z)); }); zoom(1);
    const panes = [...$("cpCmpBody").children]; let lock = false;
    panes.forEach((p) => { p.onscroll = () => { if (lock) return; lock = true; const fx = p.scrollLeft / Math.max(1, p.scrollWidth - p.clientWidth), fy = p.scrollTop / Math.max(1, p.scrollHeight - p.clientHeight); panes.forEach((o) => { if (o !== p) { o.scrollLeft = fx * (o.scrollWidth - o.clientWidth); o.scrollTop = fy * (o.scrollHeight - o.clientHeight); } }); requestAnimationFrame(() => { lock = false; }); }; });
    dlg.showModal();
  }
  $("cpCmpX").onclick = () => $("cpCmp").close();
  $("cpCmp").addEventListener("click", (e) => { if (e.target === $("cpCmp")) $("cpCmp").close(); });
})();
