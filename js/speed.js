// Admin > Templates > Speed test (views/admin/speed.ejs). One template at a time loads in the phone frame through
// /slow/<key>/ (src/slow.js); times are read inside the frame (window.__slow and the browser's own resource list).
(() => {
  const $ = (id) => document.getElementById(id), { tpls, km } = window.SP, L = (a, b) => (km ? a : b);
  const frame = $("spFrame"), KEY = "ki_speed_v1", sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let res = {}, running = false, stop = false, liveNo = 0;
  try { res = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch {}
  // pages the admin pasted as links (newest first, kept in this browser): rows like the templates', with their own address
  const MINE = "ki_speed_links"; let mine = []; try { mine = JSON.parse(localStorage.getItem(MINE) || "[]").filter((m) => m && /^\/[^/]?/.test(m.path || "")).slice(0, 8); } catch {}
  const saveMine = () => { try { localStorage.setItem(MINE, JSON.stringify(mine)); } catch {} };
  const inv = (t) => !!t.path && t.path.startsWith("/i/"), site = (t) => !!t.path && !/^\/(i|demo)\//.test(t.path);
  const full = (t) => (site(t) ? L("អេក្រង់ដំបូងពេញលេញ", "First screen complete") : L("ក្របពេញលេញ", "Cover complete"));
  const LIMIT = { "2g": 180, "3gs": 120, "3g": 75, "4g": 45, full: 45 }; // seconds before "did not finish"
  const GOOD = 6, SLOW = 12; // seconds until the cover is complete
  const speed = () => $("spSpeed").value, get = (id) => res[id + "|" + speed()];
  const shown = () => { const set = $("spSet").value, q = $("spQ").value.trim().toLowerCase(); return tpls.filter((t) => (set === "all" || (set === "on") === t.on) && (!q || (t.id + " " + t.km + " " + t.en).toLowerCase().includes(q))); };
  const sec = (ms) => (ms ? (ms / 1000).toFixed(1) + L(" វិ", " s") : "–"), mb = (b) => (b / 1048576).toFixed(b < 1048576 ? 2 : 1) + " MB";
  const short = (u) => { try { return new URL(u, location.href).pathname.replace(/^\/slow\/[^/]+/, ""); } catch { return u; } };

  const verdict = (r) => (r.issues.length ? "bad" : r.ready > SLOW * 1000 ? "bad" : r.ready > GOOD * 1000 ? "slow" : "good");
  const word = (r) => (r.issues.length ? L("មានបញ្ហា", "Problem") : { good: L("ល្អ", "Good"), slow: L("យឺតបន្តិច", "A bit slow"), bad: L("យឺតពេក", "Too slow") }[verdict(r)]);
  function draw() {
    const rank = { bad: 0, slow: 1, good: 2 };
    const list = shown().map((t) => ({ t, r: get(t.id) })).sort((a, b) => (a.r ? rank[verdict(a.r)] : 3) - (b.r ? rank[verdict(b.r)] : 3) || (b.r && a.r ? b.r.ready - a.r.ready : 0));
    if ($("spSet").value !== "off" && !$("spQ").value.trim()) list.unshift(...mine.map((t) => ({ t, r: get(t.id) })));
    $("spList").innerHTML = list.map(({ t, r }) => `<div class="sp-r ${r ? verdict(r) : ""}" data-id="${esc(t.id)}"><div class="sp-h"><b>${esc(km ? t.km : t.en)}<small>${t.path === t.en ? "" : esc(t.path || t.id)}${t.on || t.path ? "" : " · " + L("លាក់", "hidden")}</small></b>${r ? `<span class="sp-tag">${word(r)}</span>` : ""}
      <button class="btn small" type="button" data-live>${L("សាកល្បង", "Test")}</button><button class="btn small" type="button" data-cmp>${L("ប្រៀបធៀប ៤ ល្បឿន", "Compare 4 speeds")}</button><button class="btn ghost small" type="button" data-test>${L("ពិនិត្យស្វ័យប្រវត្តិ", "Auto check")}</button><button class="btn ghost small" type="button" data-open>${L("បើកពេញ", "Open full")}</button>${inv(t) ? "" : `<button class="btn ghost small" type="button" data-copy>${L("ចម្លងតំណ", "Copy link")}</button>`}${t.path ? `<button class="btn ghost small" type="button" data-drop>${L("ដកចេញ", "Remove")}</button>` : ""}</div>
      ${r ? `<div class="sp-n"><span>${L("ឃើញដំបូង", "First seen")} <b>${sec(r.fcp)}</b></span><span>${full(t)} <b>${sec(r.ready)}</b></span><span>${L("ផ្ទុកចប់", "All loaded")} <b>${sec(r.load)}</b></span><span>${L("ទំហំ", "Size")} <b>${mb(r.bytes)}</b> · ${r.files} ${L("ឯកសារ", "files")}</span>${r.cls > .1 ? `<span>${L("លោតប្លង់", "Layout jump")} <b>${r.cls.toFixed(2)}</b></span>` : ""}</div>
      ${r.issues.length ? `<ul>${r.issues.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : ""}
      ${r.big && r.big.length ? `<details><summary>${L("ឯកសារធំជាងគេ", "Largest files")}</summary><ul>${r.big.map((f) => `<li>${esc(f.p)} · ${Math.round(f.b / 1024)} KB</li>`).join("")}</ul></details>` : ""}` : ""}</div>`).join("") || `<p class="muted">${L("រកមិនឃើញ", "Nothing found")}</p>`;
  }

  const newKey = async (sp) => { const r = await fetch("/admin/speed/key?speed=" + sp); if (!r.ok) throw new Error("key " + r.status); return (await r.json()).key; };
  // bar=0: the letter itself, not the page with the black colour bar around it
  const url = (k, t) => { const p = t.path || `/demo/${encodeURIComponent(t.id)}`; return `/slow/${k}` + p + (site(t) ? "" : (p.includes("?") ? "&" : "?") + (inv(t) ? "preview=1&bar=0" : "bar=0")); };
  const inTest = (w, k) => w.location.pathname.startsWith(`/slow/${k}/`) && w.document.body; // (a page that moved has another path)

  // is everything the cover shows there: pictures, backgrounds and fonts
  function coverDone(w) {
    const d = w.document, c = d.getElementById("cover") || d.body; if (!c || d.readyState === "loading" || !w.__slow || (!w.__slow.fcp && w.PerformancePaintTiming)) return false;
    const vis = (e) => e.getClientRects().length > 0, H = w.innerHeight, on = (e) => { const b = e.getBoundingClientRect(); return b.width > 1 && b.bottom > 0 && b.top < H; };
    if (d.fonts && d.fonts.status !== "loaded") return false;
    for (const i of c.querySelectorAll("img")) if (i.currentSrc && vis(i) && on(i) && !i.complete) return false;
    const got = new Set(w.performance.getEntriesByType("resource").map((e) => e.name));
    for (const e of [c, ...c.querySelectorAll("*")]) {
      if (!vis(e) || !on(e)) continue;
      for (const m of w.getComputedStyle(e).backgroundImage.matchAll(/url\("?([^")]+)"?\)/g)) if (/^http/.test(m[1]) && !got.has(m[1])) return false;
    }
    return true;
  }

  // for the live views: 0 until the cover is complete and no script has asked for more for 0.7 s, then when that was
  function coverMeter() {
    let since = 0, parts = -1;
    return (w, el) => { let now = -1; try { if (coverDone(w)) now = w.performance.getEntriesByType("resource").filter((e) => /fetch|xmlhttprequest|script/.test(e.initiatorType)).length; } catch {}
      const same = now === parts; parts = now; if (now < 0) since = 0; else if (!since || !same) since = el; else if (el - since > 700) return Math.max(since, w.__slow.fcp); return 0; };
  }

  async function test(t, sp) {
    const out = { fcp: 0, lcp: 0, ready: 0, load: 0, bytes: 0, files: 0, cls: 0, issues: [], big: [], at: Date.now() }, max = LIMIT[sp] * 1000;
    const k = await newKey(sp), path = url(k, t), t0 = performance.now(), el = () => performance.now() - t0;
    const clock = setInterval(() => { $("spClock").textContent = (el() / 1000).toFixed(1) + " s"; }, 100);
    const inFrame = (f, d) => { try { const w = frame.contentWindow; return inTest(w, k) ? f(w) : d; } catch { return d; } };
    const until = async (f, ms) => { const e = el() + ms; while (el() < e) { if (stop) throw new Error("stop"); if (inFrame(f, false)) return true; await sleep(150); } return false; };
    try {
      frame.src = path;
      if (!(await until(() => true, max))) { out.issues.push(L("ទំព័រមិនបើក", "The page did not open")); return out; }
      // complete = true for 0.7 s with no more parts fetched by a script meanwhile (3D rooms draw themselves from those)
      let since = 0, parts = -1, done = false;
      while (el() < max && !done) {
        if (stop) throw new Error("stop");
        const now = inFrame((w) => (coverDone(w) ? w.performance.getEntriesByType("resource").filter((e) => /fetch|xmlhttprequest|script/.test(e.initiatorType)).length : -1), -1);
        if (now < 0) since = 0; else if (!since || now !== parts) since = el(); else if (el() - since > 700) done = true;
        parts = now; if (!done) await sleep(100);
      }
      out.ready = Math.max(done ? since : el(), inFrame((w) => w.__slow.fcp, 0));
      if (!done) out.issues.push(L(`ក្របមិនទាន់ពេញលេញ ក្រោយ ${LIMIT[sp]} វិនាទី`, `The cover was not complete after ${LIMIT[sp]} seconds`));
      if (await until((w) => w.document.readyState === "complete", Math.max(1000, max - el()))) out.load = inFrame((w) => { const n = w.performance.getEntriesByType("navigation")[0]; return (n && n.loadEventEnd) || el(); }, el());
      else out.issues.push(L("ទំព័រផ្ទុកមិនចប់", "The page did not finish loading"));
      out.cls = inFrame((w) => w.__slow.cls, 0); // jumps while loading only: opening the cover moves things on purpose
      // open it as a guest does, skipping a long opening film
      const has = inFrame((w) => !!w.document.getElementById("cover") && !!w.document.getElementById("openBtn"), false);
      if (has) {
        await sleep(600); inFrame((w) => w.document.getElementById("openBtn").click());
        const opened = (w) => w.document.body.classList.contains("opened");
        if (!(await until(opened, 4000))) {
          inFrame((w) => { const b = [...w.document.querySelectorAll("button,a")].find((e) => /skip/i.test(e.id + " " + e.className) && e.getClientRects().length); if (b) b.click(); });
          if (!(await until(opened, 25000))) out.issues.push(L("ចុចបើក ប៉ុន្តែលិខិតមិនបើក", "Open was pressed but the letter did not open"));
        }
        await sleep(1200);
      }
      // walk down the letter so pictures lower down load too, then wait for them
      const H = inFrame((w) => w.document.documentElement.scrollHeight, 0), step = 700;
      for (let y = 0; y < Math.min(H, 16000); y += step) { if (stop) throw new Error("stop"); inFrame((w) => w.scrollTo({ top: y, behavior: "instant" })); await sleep(260); }
      const pics = (w) => [...w.document.images].filter((i) => (i.currentSrc || i.getAttribute("src")) && i.getClientRects().length);
      await until((w) => pics(w).every((i) => i.complete), Math.min(max, 60000));
      const late = inFrame((w) => pics(w).filter((i) => !i.complete).map((i) => short(i.currentSrc || i.src)), []);
      const gone = inFrame((w) => pics(w).filter((i) => i.complete && !i.naturalWidth && !/\.svg/.test(i.src)).map((i) => short(i.currentSrc || i.src)), []);
      const S = inFrame((w) => JSON.parse(JSON.stringify(w.__slow || {})), {});
      const all = inFrame((w) => w.performance.getEntriesByType("resource").map((e) => ({ n: e.name, b: e.encodedBodySize || 0 })), []);
      const log = await (await fetch("/admin/speed/log?key=" + encodeURIComponent(k))).json();
      Object.assign(out, { fcp: S.fcp || 0, lcp: S.lcp || 0, bytes: log.bytes, files: log.files });
      const bad = new Set([...log.bad.map((b) => `${b.path} (${b.status})`)]), names = log.bad.map((b) => b.path);
      for (const u of [...(S.bad || []).map(short), ...gone]) if (!names.includes(u)) bad.add(u);
      if (bad.size) out.issues.push(L("ឯកសារមិនផ្ទុក៖ ", "Files that failed: ") + [...bad].slice(0, 6).join(", ") + (bad.size > 6 ? ` +${bad.size - 6}` : ""));
      if (late.length) out.issues.push(L("រូបនៅតែមិនទាន់មក៖ ", "Pictures still missing: ") + late.slice(0, 4).join(", "));
      for (const e of [...new Set(S.errs || [])].slice(0, 4)) out.issues.push(L("កំហុសស្គ្រីប៖ ", "Script error: ") + e);
      const size = new Map(); for (const e of all) size.set(short(e.n), Math.max(size.get(short(e.n)) || 0, e.b));
      out.big = [...size].sort((a, b) => b[1] - a[1]).slice(0, 6).filter((f) => f[1] > 40960).map(([p, b]) => ({ p, b }));
      return out;
    } finally { clearInterval(clock); $("spClock").textContent = ""; frame.src = "about:blank"; }
  }

  // ---- the live test: the admin opens and scrolls the template; files, times and advice fill in as they arrive ----
  const box = $("spLive"), wrap = document.querySelector(".sp"); let liveT = null;
  function closeLive() { liveNo++; liveT = null; box.hidden = true; box.innerHTML = ""; wrap.classList.remove("run"); $("spClock").textContent = ""; frame.src = "about:blank"; }
  const kb = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB");
  const kind = (p) => (/\.(mp4|webm|mov)$/.test(p) ? "VIDEO" : /\.(m4a|mp3)$/.test(p) ? "MUSIC" : /\.(woff2?|ttf|otf)$/.test(p) ? "FONT" : /\.js$/.test(p) ? "JS" : /\.css$/.test(p) ? "CSS" : /\.(webp|jpe?g|png|svg|avif)$/.test(p) ? "IMG" : "PAGE");
  // what would make it faster, most to gain first. save = bytes that could go, a rough guide
  function advice(w, files) {
    const out = [], by = new Map(files.map((f) => [f.p, f])), seen = new Set();
    for (const i of w ? w.document.images : []) {
      const p = short(i.currentSrc || i.src), f = by.get(p), r = i.getBoundingClientRect(); if (!f || seen.has(p) || !i.naturalWidth || r.width < 8 || /\.svg$/.test(p) || f.busy) continue;
      // a picture fills its box by width or by height (object-fit), so compare the larger need; phones show 2-3 dots per pixel
      const cover = getComputedStyle(i).objectFit === "cover", need = 2.5 * (cover ? Math.max(i.offsetWidth, i.offsetHeight * i.naturalWidth / i.naturalHeight) : i.offsetWidth || r.width), k = i.naturalWidth / Math.max(need, 1);
      if (k > 1.35 && f.b > 30720) { seen.add(p); out.push({ f, save: f.b * (1 - 1 / (k * k)), t: L(`រូបធំជាងកន្លែងបង្ហាញ៖ ${i.naturalWidth} px តែត្រូវការប្រហែល ${Math.round(need)} px`, `Picture bigger than its place: ${i.naturalWidth} px, about ${Math.round(need)} px is enough`) }); }
    }
    for (const f of files) {
      const k = kind(f.p); if (seen.has(f.p) || (f.busy && k !== "VIDEO")) continue; // a paused video keeps its download open
      if (k === "VIDEO" && f.b > 1048576) out.push({ f, save: f.b - 1048576 * .8, t: L("វីដេអូធ្ងន់៖ បង្រួម ឬកាត់ឱ្យខ្លី", "Heavy video: compress it or make it shorter") });
      else if (k === "IMG" && f.b > 204800) out.push({ f, save: f.b * .4, t: L("រូបធ្ងន់៖ បង្រួមជា WebP គុណភាពទាបជាងបន្តិច", "Heavy picture: save it as WebP at a slightly lower quality") });
      else if (k === "FONT" && f.b > 122880) out.push({ f, save: f.b * .4, t: L("ពុម្ពអក្សរធ្ងន់", "Heavy font") });
      else if ((k === "JS" || k === "CSS") && f.b > 81920) out.push({ f, save: f.b * .3, t: L("កូដធ្ងន់", "Heavy code file") });
      else if (k === "MUSIC" && f.b > 819200) out.push({ f, save: f.b * .3, t: L("តន្ត្រីធ្ងន់៖ បន្ថយ bitrate", "Heavy music: lower its bitrate") });
    }
    const demo = (a) => /^\/img\/demo\//.test(a.f.p); // the template's own files first: customers bring their own photos
    return out.sort((a, b) => demo(a) - demo(b) || b.save - a.save).slice(0, 8);
  }
  async function live(t) {
    if (running) return; closeLive(); closeCmp(); liveT = t; const me = ++liveNo, sp = speed(); wrap.classList.add("run"); box.hidden = false;
    box.innerHTML = `<div class="sp-lh"><b>${esc(km ? t.km : t.en)} · ${esc($("spSpeed").selectedOptions[0].textContent)}</b><button class="btn small" type="button" data-again>${L("ផ្ទុកម្ដងទៀត", "Load again")}</button><button class="btn ghost small" type="button" data-close>${L("បិទ", "Close")}</button></div>
      <div class="sp-kpi"><div>${L("ឃើញដំបូង", "First seen")}<b data-k="fcp">–</b></div><div>${full(t)}<b data-k="ready">–</b></div><div>${L("ផ្ទុកហើយ", "Loaded so far")}<b data-k="mb">–</b></div><div>${L("ឯកសារ", "Files")}<b data-k="n">–</b></div></div>
      <div id="spErr" class="small" style="color:#96281b"></div><div><b>${L("អ្វីគួរកែ", "What to improve")}</b><ul class="sp-fix" id="spFix"></ul></div>
      <div><b>${L("ឯកសារតាមលំដាប់ផ្ទុក", "Files in loading order")}</b> <span class="muted small">${L("លឿង និងក្រហម = យឺត", "yellow and red = slow")}</span><div class="sp-files" id="spFiles"></div></div>`;
    box.querySelector("[data-again]").onclick = () => live(t); box.querySelector("[data-close]").onclick = closeLive;
    (innerWidth < 821 ? document.querySelector(".sp-phone") : box).scrollIntoView({ behavior: "smooth", block: "start" });
    let k; try { k = await newKey(sp); } catch (e) { $("spErr").textContent = L("សូមសាកម្ដងទៀត៖ ", "Please try again: ") + e.message; return; }
    if (me !== liveNo) return;
    const path = url(k, t), t0 = performance.now(), el = () => performance.now() - t0, set = (n, v) => { box.querySelector(`[data-k="${n}"]`).textContent = v; };
    let ready = 0, last = 0, quiet = 0, ended = false; const meter = coverMeter(); frame.src = path;
    while (me === liveNo) {
      let w = null; try { if (inTest(frame.contentWindow, k)) w = frame.contentWindow; } catch {}
      if (w && !ready) ready = meter(w, el());
      if (!ready) $("spClock").textContent = (el() / 1000).toFixed(1) + " s"; else $("spClock").textContent = "✓ " + sec(ready);
      if (el() - last > (quiet > 6 ? 2000 : 600)) { // fewer questions to the server once nothing moves
        last = el(); let g; try { g = await (await fetch("/admin/speed/log?key=" + encodeURIComponent(k))).json(); } catch { g = null; }
        if (me !== liveNo) return;
        if (g && !g.files && el() > 20000 && !ended) { ended = true; $("spErr").textContent = L("ការសាកល្បងនេះបានចប់។ ចុច «ផ្ទុកម្ដងទៀត»។", "This test has ended. Press Load again."); }
        if (g && g.list.length) {
          const S = (w && w.__slow) || {}, end = Math.max(...g.list.map((f) => (f.busy ? g.now : f.t1)), 1000);
          quiet = g.list.some((f) => f.busy) ? 0 : quiet + 1;
          set("fcp", S.fcp ? sec(S.fcp) : "…"); set("ready", ready ? sec(ready) : "…"); set("mb", kb(g.bytes)); set("n", g.list.length);
          const errs = [...g.bad.map((b) => `${b.path} (${b.status})`), ...(S.errs || [])]; $("spErr").textContent = errs.length ? L("បញ្ហា៖ ", "Problems: ") + [...new Set(errs)].slice(0, 5).join(" · ") : "";
          const top = $("spFiles").scrollTop;
          $("spFiles").innerHTML = g.list.map((f) => { const ms = (f.busy ? g.now : f.t1) - f.t0; return `<div class="sp-f${f.busy ? " busy" : ""}${f.status >= 400 ? " err" : ""}" title="${esc(f.p)}"><span><bdi>${esc(f.p.replace(/^\/(img|css|js|fonts|audio|video)\//, ""))}</bdi></span><span>${f.busy && f.size > f.b ? Math.round(f.b / f.size * 100) + "% / " : ""}${kb(f.busy ? Math.max(f.size, f.b) : f.b)}</span><span class="sp-bar"><i class="${ms > 3000 ? "h" : ms > 1500 ? "w" : ""}" style="left:${(f.t0 / end * 100).toFixed(1)}%;width:${Math.max(.6, ms / end * 100).toFixed(1)}%"></i></span><span>${(ms / 1000).toFixed(1)}s</span></div>`; }).join("");
          $("spFiles").scrollTop = top;
          let A = []; try { A = advice(w, g.list); } catch {}
          $("spFix").innerHTML = A.map((a) => `<li>${kind(a.f.p) === "IMG" ? `<img src="${esc(a.f.p)}" alt="" loading="lazy">` : `<i>${kind(a.f.p)}</i>`}<span>${esc(a.f.p)}<small>${esc(a.t)}${/^\/img\/demo\//.test(a.f.p) ? " · " + L("រូបគំរូ មិនមែនរបស់ភ្ញៀវ", "sample photo, not the customer's") : ""}</small></span><b>${kb(a.f.b)}</b></li>`).join("") || `<li><span></span><span class="muted">${quiet > 1 ? L("មិនឃើញអ្វីធ្ងន់ទេ", "Nothing heavy found") : L("កំពុងផ្ទុក…", "Loading…")}</span></li>`;
        }
      }
      await sleep(120);
    }
  }

  // ---- side by side: the same template on four networks at the same moment, each phone with its own clock and numbers ----
  const cmp = $("spCmp"); let cmpNo = 0;
  function closeCmp() { cmpNo++; cmp.querySelectorAll("iframe").forEach((f) => { f.src = "about:blank"; }); cmp.hidden = true; cmp.innerHTML = ""; }
  const fit = () => cmp.querySelectorAll(".sp-scr").forEach((e) => { const k = e.clientWidth / 390; e.style.height = Math.round(844 * k) + "px"; e.firstElementChild.style.transform = `scale(${k})`; });
  addEventListener("resize", fit);
  async function compare(t) {
    if (running) return; closeLive(); closeCmp(); const me = ++cmpNo, SP = Object.entries(window.SP.speeds).filter(([, s]) => s.kbps); cmp.hidden = false;
    const rows = [["fcp", L("ឃើញដំបូង", "First seen")], ["ready", full(t)], ["load", L("ផ្ទុកចប់", "All loaded")], ["mb", L("ទាញយកហើយ", "Downloaded")], ["n", L("ឯកសារ", "Files")]];
    cmp.innerHTML = `<div class="sp-lh"><b>${esc(km ? t.km : t.en)}<small class="muted"> · ${L("អ៊ីនធឺណិត ៤ ល្បឿន ក្នុងពេលតែមួយ", "four internet speeds at the same time")}</small></b><button class="btn small" type="button" data-again>${L("ផ្ទុកទាំងអស់ម្ដងទៀត", "Load all again")}</button><button class="btn ghost small" type="button" data-openall disabled>${L("បើកលិខិតទាំងអស់", "Open all letters")}</button><label class="sp-sync"><input type="checkbox" data-sync checked> ${L("រមូរជាមួយគ្នា", "Scroll together")}</label><button class="btn ghost small" type="button" data-close>${L("បិទ", "Close")}</button></div>
      <div class="sp-cols">${SP.map(([k, s]) => `<div class="sp-col" data-sp="${k}"><div class="sp-net"><b>${esc(km ? s.km : s.en)}</b><small>${s.kbps / 1000} Mbps</small></div><div class="sp-scr"><iframe title="${esc(s.en)}" allow="autoplay"></iframe><span class="sp-clock">0.0 s</span></div><div class="sp-prog"><i></i></div><dl>${rows.map(([n, w]) => `<div><dt>${w}</dt><dd data-c="${n}">–</dd></div>`).join("")}</dl><p class="sp-say"></p></div>`).join("")}</div>
      <p class="small" data-note hidden style="color:#96281b">${L("ការតភ្ជាប់នេះជា HTTP/1.1៖ ទូរសព្ទទាំង ៤ ចែកគ្នាប្រើ ៦ ខ្សែ ដូច្នេះលេខយឺតជាងការពិត។", "This connection is HTTP/1.1: the four phones share 6 connections, so the times are longer than in real life.")}</p>
      <p class="muted small">${L("ពេលវេលាចាប់ផ្ដើមពីពេលចុច។ អ៊ីនធឺណិតរបស់អ្នកត្រូវលឿនជាង 8 Mbps ដើម្បីឱ្យលេខត្រឹមត្រូវ។ សំឡេងបិទ។", "Times count from the moment the page is asked for. Your own internet must be faster than about 8 Mbps for the numbers to be right. Sound is off.")}</p>`;
    fit(); cmp.scrollIntoView({ behavior: "smooth", block: "start" });
    const cols = [...cmp.querySelectorAll(".sp-col")].map((e) => ({ e, sp: e.dataset.sp, f: e.querySelector("iframe"), meter: coverMeter(), ready: 0, load: 0, last: 0, quiet: 0 }));
    const win = (c) => { try { const w = c.f.contentWindow; return c.path && inTest(w, c.k) ? w : null; } catch { return null; } };
    cmp.querySelector("[data-again]").onclick = () => compare(t); cmp.querySelector("[data-close]").onclick = closeCmp;
    cmp.querySelector("[data-openall]").onclick = () => cols.forEach((c) => { const b = win(c)?.document.getElementById("openBtn"); if (b) b.click(); });
    let keys; try { keys = await Promise.all(cols.map((c) => newKey(c.sp))); } catch (e) { cols[0].e.querySelector(".sp-say").textContent = L("សូមសាកម្ដងទៀត៖ ", "Please try again: ") + e.message; return; }
    if (me !== cmpNo) return;
    let lead = null, leadAt = 0; const t0 = performance.now(), el = () => performance.now() - t0;
    cols.forEach((c, i) => { c.k = keys[i]; c.path = url(c.k, t); c.f.src = c.path; });
    while (me === cmpNo) {
      for (const c of cols) {
        const w = win(c), put = (n, v) => { c.e.querySelector(`[data-c="${n}"]`).textContent = v; }; if (me !== cmpNo) return;
        if (w && c.w !== w.document) { // a new page: no sound (four songs at once), and scrolling one phone scrolls the others to the same part
          c.w = w.document; try { const M = w.HTMLMediaElement.prototype, play = M.play; M.play = function () { this.muted = true; return play.call(this); }; } catch {}
          w.addEventListener("scroll", () => { if (!cmp.querySelector("[data-sync]")?.checked || (lead !== c && performance.now() - leadAt < 400)) return; lead = c; leadAt = performance.now();
            const at = w.scrollY / Math.max(1, w.document.documentElement.scrollHeight - w.innerHeight); for (const o of cols) { const v = o !== c && win(o); if (v && v.document.body.classList.contains("opened")) v.scrollTo({ top: at * (v.document.documentElement.scrollHeight - v.innerHeight), behavior: "instant" }); } }, { passive: true });
        }
        if (w && !c.ready && (c.ready = c.meter(w, el()))) { const v = c.ready > SLOW * 1000 ? "bad" : c.ready > GOOD * 1000 ? "slow" : "good"; c.e.classList.add(v); c.e.querySelector(".sp-say").textContent = { good: L("ល្អ", "Good"), slow: L("យឺតបន្តិច", "A bit slow"), bad: L("យឺតពេក", "Too slow") }[v]; }
        if (w && !c.http) { c.http = w.performance.getEntriesByType("navigation")[0]?.nextHopProtocol; if (c.http === "http/1.1") cmp.querySelector("[data-note]").hidden = false; }
        if (w && !c.load && w.document.readyState === "complete") c.load = w.performance.getEntriesByType("navigation")[0]?.loadEventEnd || el();
        c.e.querySelector(".sp-clock").textContent = c.ready ? "✓ " + sec(c.ready) : (el() / 1000).toFixed(1) + " s";
        if (w) { const S = w.__slow || {}; put("fcp", S.fcp ? sec(S.fcp) : "…"); put("ready", c.ready ? sec(c.ready) : "…"); put("load", c.load ? sec(c.load) : "…"); }
        if (!c.ask && el() - c.last > (c.quiet > 6 ? 2500 : 700)) { c.ask = true; c.last = el();
          fetch("/admin/speed/log?key=" + encodeURIComponent(c.k)).then((r) => r.json()).then((g) => { if (me !== cmpNo) return; c.quiet = g.list.some((f) => f.busy) ? 0 : c.quiet + 1; put("mb", kb(g.bytes)); put("n", g.list.length);
            const all = g.list.reduce((n, f) => n + Math.max(f.size, f.b), 0); c.e.querySelector(".sp-prog i").style.width = (all ? Math.round(g.bytes / Math.max(all, g.bytes) * 100) : 0) + "%"; if (g.bad.length) c.e.querySelector(".sp-say").textContent = L("ឯកសារមិនផ្ទុក៖ ", "Files that failed: ") + g.bad.slice(0, 3).map((b) => b.path).join(", "); }).catch(() => {}).finally(() => { c.ask = false; }); }
      }
      cmp.querySelector("[data-openall]").disabled = !cols.some((c) => win(c)?.document.getElementById("openBtn"));
      await sleep(120);
    }
  }

  async function runAll(list) {
    if (running) return; closeLive(); closeCmp(); running = true; stop = false; document.querySelector(".sp").classList.add("run"); $("spStop").hidden = false; $("spAll").disabled = true; $("spSpeed").disabled = true;
    const sp = speed(); let n = 0, msg = "";
    for (const t of list) {
      n++; $("spNow").textContent = `${n}/${list.length} · ${km ? t.km : t.en}`;
      try { res[t.id + "|" + sp] = await test(t, sp); try { localStorage.setItem(KEY, JSON.stringify(res)); } catch {} draw(); }
      catch (e) { if (stop) break; msg = L("សូមសាកម្ដងទៀត៖ ", "Please try again: ") + e.message; break; }
    }
    running = false; document.querySelector(".sp").classList.remove("run"); $("spStop").hidden = true; $("spAll").disabled = $("spSpeed").disabled = false;
    $("spNow").textContent = msg || (stop ? L("បានឈប់", "Stopped") : L("ចប់", "Finished"));
    draw();
  }

  $("spAll").onclick = () => runAll(shown());
  $("spStop").onclick = () => { stop = true; };
  $("spSpeed").onchange = () => { draw(); if (liveT) live(liveT); }; // another speed: the open template loads again at it
  $("spSet").onchange = $("spQ").oninput = draw;
  $("spList").onclick = async (e) => {
    const b = e.target.closest("button"), row = e.target.closest("[data-id]"); if (!b || !row) return; const t = mine.concat(tpls).find((x) => x.id === row.dataset.id);
    if (b.hasAttribute("data-drop")) { if (liveT === t) closeLive(); mine = mine.filter((x) => x !== t); saveMine(); return draw(); }
    if (b.hasAttribute("data-live")) return live(t);
    if (b.hasAttribute("data-cmp")) return compare(t);
    if (b.hasAttribute("data-test")) return runAll([t]);
    if (b.hasAttribute("data-open")) { const w = window.open("about:blank", "_blank"); try { const u = url(await newKey(speed()), t); if (w) w.location.href = u; else location.href = u; } catch { if (w) w.close(); } return; }
    if (b.hasAttribute("data-copy")) { const u = location.origin + url(await newKey(speed()), t); try { await navigator.clipboard.writeText(u); b.textContent = L("បានចម្លង", "Copied"); } catch { $("spNow").textContent = u; } }
  };
  $("spCsv").onclick = () => {
    const rows = [["template", "speed", "result", "first_seen_s", "cover_complete_s", "all_loaded_s", "mb", "files", "layout_jump", "problems"]];
    for (const [k, r] of Object.entries(res)) { const [id, sp] = k.split("|"); rows.push([id, sp, r.issues.length ? "problem" : verdict(r), (r.fcp / 1000).toFixed(1), (r.ready / 1000).toFixed(1), (r.load / 1000).toFixed(1), (r.bytes / 1048576).toFixed(2), r.files, r.cls.toFixed(2), r.issues.join(" | ")]); }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" })); a.download = "template-speed.csv"; a.click();
  };
  // ---- a pasted link ----
  async function pasted(go) {
    const v = $("spUrl").value.trim(), m = $("spUrlM"), say = (x) => { m.textContent = x || ""; m.hidden = !x; }; if (!v) return $("spUrl").focus(); if (running) return; say("");
    let f; try { f = await (await fetch("/admin/speed/find?u=" + encodeURIComponent(v))).json(); } catch { f = { error: L("សូមសាកម្ដងទៀត", "Please try again") }; }
    if (f.error) return say(f.error);
    const t = { id: "@" + f.path, path: f.path, km: f.km, en: f.en }; mine = [t, ...mine.filter((x) => x.id !== t.id)].slice(0, 8); saveMine(); draw(); go(t);
  }
  $("spUrlF").onsubmit = (e) => { e.preventDefault(); pasted(live); };
  $("spUrlC").onclick = () => pasted(compare);
  draw();
  const q0 = new URLSearchParams(location.search).get("u"); if (q0) { $("spUrl").value = q0; pasted(live); } // /admin/speed?u=/i/abcd
})();
