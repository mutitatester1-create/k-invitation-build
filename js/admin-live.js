// Admin home > Live now: the 24-hour charts with their hours, and the details behind a tap (who is on, or one chart large, hour by hour).
// The page's own script fetches /admin/live.json every 10 seconds and hands it to kiLive(). Times are Cambodia's.
(function () {
  const box = document.getElementById("liveCard"), dlg = document.getElementById("liveDlg"); if (!box || !dlg) return;
  const km = box.dataset.km === "1", L = (a, b) => (km ? a : b), H = 3600e3, TZ = 7 * H, NS = "http://www.w3.org/2000/svg";
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const hm = (t) => new Date(t + TZ).toISOString().slice(11, 16), avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null), max = (a) => (a.length ? Math.max(...a) : null), r1 = (v) => (v == null ? "–" : String(Math.round(v * 10) / 10));
  const M = {
    online: { t: L("នាក់អនឡាញ", "People online"), c: "#8b1d33", fold: max, top: (m) => Math.max(5, m), unit: "", say: (p) => `${p.online} ${L("នាក់", "people")} · ${L("ម្ចាស់", "owners")} ${p.owners} · ${L("ភ្ញៀវ", "guests")} ${p.guests} · ${L("អ្នកទស្សនា", "visitors")} ${p.visitors}`,
      cols: [[L("ច្រើនបំផុត", "Peak"), (h) => max(h("online"))], [L("មធ្យម", "Average"), (h) => avg(h("online"))], [L("ម្ចាស់", "Owners"), (h) => max(h("owners"))], [L("ភ្ញៀវ", "Guests"), (h) => max(h("guests"))], [L("ទស្សនា", "Visitors"), (h) => max(h("visitors"))]] },
    cpu: { t: L("CPU ម៉ាស៊ីនមេ", "Server CPU"), c: "#a87412", fold: avg, top: () => 100, unit: "%", say: (p) => `CPU ${r1(p.cpu)}% · K-Invitation ${r1(p.appCpu)}% · ${L("ផ្ទុក", "load")} ${r1(p.load)}`,
      cols: [[L("ច្រើនបំផុត", "Peak"), (h) => max(h("cpu"))], [L("មធ្យម", "Average"), (h) => avg(h("cpu"))], ["K-Inv.", (h) => avg(h("appCpu"))], [L("ផ្ទុក", "Load"), (h) => max(h("load"))]] },
    mem: { t: L("អង្គចងចាំ", "Memory"), c: "#2c6e8f", fold: avg, top: () => 100, unit: "%", say: (p) => `${L("អង្គចងចាំ", "Memory")} ${r1(p.mem)}% · K-Invitation ${r1(p.appMem)} MB`,
      cols: [[L("ច្រើនបំផុត", "Peak"), (h) => max(h("mem"))], [L("មធ្យម", "Average"), (h) => avg(h("mem"))], ["K-Inv. MB", (h) => avg(h("appMem"))]] },
    rpm: { t: L("សំណើ / នាទី", "Requests / min"), c: "#1b6b43", fold: max, top: (m) => Math.max(10, m), unit: "", say: (p) => `${p.rpm} ${L("សំណើ", "requests")} · ${L("ឆ្លើយក្នុង", "answered in")} ${p.ms == null ? "–" : p.ms} ms`,
      cols: [[L("ច្រើនបំផុត", "Peak"), (h) => max(h("rpm"))], [L("មធ្យម", "Average"), (h) => avg(h("rpm"))], ["ms", (h) => avg(h("ms"))]] },
  };
  let D = null, open = "", metric = "online", kind = "all", who = null;

  // five-minute points; a hole (the server was off) breaks the line
  function points(h, k) { const m = M[k], g = new Map(); for (const p of h) if (p[k] != null) { const s = Math.floor(p.t / 3e5) * 3e5; (g.get(s) || g.set(s, []).get(s)).push(p[k]); } return [...g].map(([t, v]) => [t + 15e4, m.fold(v)]); }
  function span(h) { const b = Date.now(); return [Math.min(h.length ? Math.max(h[0].t, b - 24 * H) : b, b - H), b]; }
  function hours(a, b, w) { const step = [1, 2, 3, 4, 6].find((s) => ((b - a) / H / s) * 46 <= w) || 6, out = []; for (let t = Math.ceil((a + TZ) / (step * H)) * step * H - TZ; t <= b; t += step * H) out.push(t); return out; }
  const S = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
  function draw(svg, h, k, big) {
    const w = Math.round(svg.getBoundingClientRect().width); if (!w) return null;
    const ht = big ? 240 : 84, l = big ? 34 : 0, b = 20, t = 8, r = big ? 6 : 0, pw = w - l - r, ph = ht - b - t, m = M[k], pts = points(h, k), [a, z] = span(h);
    let top = m.top(max(pts.map((p) => p[1])) || 0); if (big && m.unit !== "%") { const u = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((s) => s * 4 >= top) || Math.ceil(top / 4); top = u * 4; }
    const X = (v) => l + ((v - a) / (z - a)) * pw, Y = (v) => t + ph - Math.min(1, v / top) * ph;
    svg.setAttribute("viewBox", `0 0 ${w} ${ht}`); svg.replaceChildren();
    if (big) for (let i = 0; i <= 4; i++) { const y = Y((top * i) / 4); svg.append(S("line", { x1: l, x2: w - r, y1: y, y2: y, class: "lv-grid" })); const e = S("text", { x: l - 6, y: y + 4, "text-anchor": "end" }); e.textContent = (top * i) / 4 + m.unit; svg.append(e); }
    for (const v of hours(a, z, pw)) { const x = X(v); svg.append(S("line", { x1: x, x2: x, y1: t, y2: t + ph, class: "lv-grid" })); if (x > l + 14 && x < w - 16) { const e = S("text", { x, y: ht - 5, "text-anchor": "middle" }); e.textContent = hm(v); svg.append(e); } }
    const runs = []; let last = 0; for (const p of pts) { if (!last || p[0] - last > 11 * 6e4) runs.push([]); runs[runs.length - 1].push(p); last = p[0]; }
    for (const g of runs) { const d = g.map((p, i) => (i ? "L" : "M") + X(Math.max(a, p[0])).toFixed(1) + " " + Y(p[1]).toFixed(1)).join(""), f = (i) => X(Math.max(a, g[i][0])).toFixed(1);
      svg.append(S("path", { d: `${d}L${f(g.length - 1)} ${t + ph}L${f(0)} ${t + ph}Z`, fill: m.c, opacity: 0.15 }), S("path", { d, fill: "none", stroke: m.c, "stroke-width": 1.8, "stroke-linejoin": "round", "stroke-linecap": "round" })); }
    return { X, Y, a, z, l, pw, t, ph, pts };
  }

  // ---- one chart, large: point at it for the exact minute; hour by hour under it
  function chart() {
    const B = dlg.querySelector(".lv-body"), h = D.history, m = M[metric]; dlg.querySelector("h2").textContent = m.t + " · " + L("២៤ ម៉ោង", "24 hours");
    const tabs = mk("div", "lv-tabs"); for (const k in M) { const b = mk("button", "chip" + (k === metric ? " dark" : ""), M[k].t); b.type = "button"; b.setAttribute("aria-pressed", k === metric); b.onclick = () => { metric = k; chart(); }; tabs.append(b); }
    const say = mk("p", "lv-say"), svg = S("svg", { class: "lv-big", role: "img", "aria-label": m.t }); B.replaceChildren(tabs, say, svg);
    if (!h.length) { say.textContent = L("មិនទាន់មានទិន្នន័យ។ សូមរង់ចាំមួយនាទី។", "No data yet. Wait a minute."); return; }
    const g = draw(svg, h, metric, true), line = S("line", { class: "lv-at", y1: g.t, y2: g.t + g.ph }), dot = S("circle", { r: 4.5, fill: m.c, stroke: "#fff", "stroke-width": 2 }); svg.append(line, dot);
    const show = (p) => { say.replaceChildren(mk("b", "", hm(p.t)), " " + m.say(p)); const q = g.pts.reduce((x, y) => (Math.abs(y[0] - p.t) < Math.abs(x[0] - p.t) ? y : x)), x = g.X(Math.max(g.a, q[0])); line.setAttribute("x1", x); line.setAttribute("x2", x); dot.setAttribute("cx", x); dot.setAttribute("cy", g.Y(q[1])); };
    const near = (e) => { const t = g.a + ((e.clientX - svg.getBoundingClientRect().left - g.l) / g.pw) * (g.z - g.a); show(h.reduce((x, y) => (Math.abs(y.t - t) < Math.abs(x.t - t) ? y : x))); };
    svg.addEventListener("pointermove", near); svg.addEventListener("pointerdown", near); show(h[h.length - 1]);
    const by = new Map(); for (const p of h) { const s = Math.floor(p.t / H) * H; (by.get(s) || by.set(s, []).get(s)).push(p); }
    const tb = mk("table", "lv-t"), hd = mk("tr"); hd.append(mk("th", "", L("ម៉ោង", "Hour")), ...m.cols.map((c) => mk("th", "", c[0]))); const th = mk("thead"), bd = mk("tbody"); th.append(hd); tb.append(th, bd);
    const best = max([...by.values()].map((v) => m.cols[0][1]((k) => v.map((p) => p[k]).filter((x) => x != null))));
    for (const [s, v] of [...by].reverse()) { const get = (k) => v.map((p) => p[k]).filter((x) => x != null), tr = mk("tr"); tr.append(mk("th", "", hm(s))); m.cols.forEach((c, i) => { const x = c[1](get), td = mk("td", "", x == null ? "–" : String(Math.round(x * 10) / 10)); if (!i && x === best) td.className = "lv-top"; tr.append(td); }); bd.append(tr); }
    const wrap = mk("div", "lv-wrap"); wrap.append(tb); B.append(wrap, mk("p", "small muted", L("ម៉ោងកម្ពុជា។ មិនរាប់ Admin និង Bot ទេ។", "Cambodia time. Admins and bots are not counted.")));
  }

  // ---- who is on
  const ago = (t) => { const s = Math.max(0, Math.round((who.now - t) / 1000)); return s < 45 ? L("ឥឡូវនេះ", "now") : Math.max(1, Math.round(s / 60)) + L(" នាទីមុន", " min ago"); };
  const badge = (id) => mk("span", "chip" + (id === "free" ? "" : " gold"), who.names[id] || id);
  function row(href, name, sub, right) { const e = mk(href ? "a" : "div", "lv-row"); if (href) e.href = href; const m = mk("span", "lv-main"); m.append(mk("b", "", name), mk("small", "", sub)); const s = mk("span", "lv-side"); s.append(...right.filter(Boolean)); e.append(m, s); return e; }
  function people() {
    const B = dlg.querySelector(".lv-body"), n = { owners: who.owners.length, guests: who.guests.reduce((a, g) => a + g.n, 0), visitors: who.visitors.reduce((a, g) => a + g.n, 0) }, all = n.owners + n.guests + n.visitors;
    dlg.querySelector("h2").textContent = all + " " + L("នាក់ ក្នុង ៥ នាទីចុងក្រោយ", "people, last 5 minutes");
    const tabs = mk("div", "lv-tabs"), names = { all: [L("ទាំងអស់", "All"), all], owners: [L("ម្ចាស់លិខិត", "Owners"), n.owners], guests: [L("ភ្ញៀវ", "Guests"), n.guests], visitors: [L("អ្នកទស្សនា", "Visitors"), n.visitors] };
    for (const k in names) { const b = mk("button", "chip" + (k === kind ? " dark" : ""), names[k][0] + " " + names[k][1]); b.type = "button"; b.setAttribute("aria-pressed", k === kind); b.onclick = () => { kind = k; people(); }; tabs.append(b); }
    const out = [tabs], sec = (k, title, rows) => { if (kind !== "all" && kind !== k) return; out.push(mk("h3", "", title + " · " + n[k])); out.push(...(rows.length ? rows : [mk("p", "small muted", L("គ្មាននរណាទេ", "Nobody"))])); };
    if (who.packs.length && kind !== "visitors") { const p = mk("div", "lv-packs"); p.append(mk("h3", "", L("កញ្ចប់ដែលកំពុងប្រើ", "Packages in use"))); for (const x of who.packs) { const r = mk("div", "lv-row"); r.append(badge(x.id), mk("small", "", [x.owners ? x.owners + L(" ម្ចាស់", x.owners > 1 ? " owners" : " owner") : "", x.guests ? x.guests + L(" ភ្ញៀវ", x.guests > 1 ? " guests" : " guest") : ""].filter(Boolean).join(" · "))); p.append(r); } out.push(p); }
    const dev = (p) => (p ? L("ទូរស័ព្ទ", "phone") : L("កុំព្យូទ័រ", "computer"));
    sec("owners", L("ម្ចាស់លិខិត", "Owners"), who.owners.map((o) => row("/admin/users/" + o.id, o.name + " #" + o.id, o.page + " · " + dev(o.phone) + " · " + ago(o.at), [o.partner && mk("span", "chip brand", L("ដៃគូ", "Partner")), badge(o.pack)])));
    sec("guests", L("ភ្ញៀវ", "Guests"), who.guests.map((g) => row(g.slug ? "/admin/events?q=" + encodeURIComponent(g.slug) : "", g.name, (g.ownerName ? L("ម្ចាស់៖ ", "Owner: ") + g.ownerName + " · " : "") + ago(g.at), [g.pack && badge(g.pack), mk("b", "", g.n)])));
    sec("visitors", L("អ្នកទស្សនា", "Visitors"), who.visitors.map((g) => row("", g.name, dev(g.phones * 2 >= g.n) + " · " + ago(g.at), [mk("b", "", g.n)])));
    B.replaceChildren(...out);
  }
  const loadPeople = () => fetch("/admin/live/people.json", { credentials: "same-origin" }).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((d) => { who = d; if (open === "people") people(); }).catch(() => { if (open === "people" && !who) dlg.querySelector(".lv-body").replaceChildren(mk("p", "notice err", L("មិនអាចបើកបានទេ។ សូមសាកម្តងទៀត។", "Could not load. Please try again."))); });

  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-live]"); if (!b) return; open = b.dataset.live;
    if (open === "people") { kind = "all"; who = null; dlg.querySelector("h2").textContent = L("កំពុងប្រើឥឡូវនេះ", "Live now"); dlg.querySelector(".lv-body").replaceChildren(mk("p", "muted", L("កំពុងបើក…", "Loading…"))); dlg.showModal(); loadPeople(); }
    else { if (!D) return; metric = open; dlg.showModal(); chart(); }
    dlg.querySelector(".lv-body").scrollTop = 0;
  });
  dlg.querySelector("[data-close]").addEventListener("click", () => dlg.close()); dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); dlg.addEventListener("close", () => { open = ""; });
  const small = () => { if (D) for (const k of ["online", "cpu"]) draw(box.querySelector(`[data-ch="${k}"]`), D.history, k); };
  let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { small(); if (open && open !== "people") chart(); }, 150); });
  window.kiLive = (d) => { D = d; small(); if (open === "people") loadPeople(); }; // an open chart stays still while it is read
})();
