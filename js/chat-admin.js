// Admin > Chat: hold a message (or right-click it) to edit, copy or delete it; hold a chat in the list to open the account or, for the
// owner, delete the whole chat. The customer's page and the copy on their Telegram follow (src/chat.js).
(function () {
  const root = document.querySelector(".achat"); if (!root) return;
  const E = document.documentElement.lang === "en", L = (km, en) => (E ? en : km), log = document.getElementById("chatLog"), superAdmin = root.hasAttribute("data-super");
  const IC = { edit: '<path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/><path d="m14.5 7.5 3 3"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', del: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.6-4 3.8-6 8-6s7.4 2 8 6"/>' };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  function sheet(title, quote) {
    const d = el("dialog", "ask"), box = el("div", "ask-in"), h = el("h2", "", title); h.id = "holdT"; d.setAttribute("aria-labelledby", "holdT"); box.append(h);
    if (quote) box.append(el("p", "hold-q", quote)); d.append(box); document.body.append(d);
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); d.addEventListener("close", () => d.remove());
    return { d, box };
  }
  function menu(title, quote, list) {
    const { d, box } = sheet(title, quote), ul = el("div", "hold-list");
    for (const [icon, text, run, del] of list) { const b = el("button", del ? "del" : ""); b.type = "button"; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[icon]}</svg>`; b.append(el("span", "", text)); b.onclick = () => { d.close(); run(); }; ul.append(b); }
    box.append(ul); d.showModal();
  }
  async function post(url, body) {
    try { const r = await fetch(url, { method: "POST", credentials: "same-origin", headers: { accept: "application/json", "X-Requested-With": "fetch", "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body || {}) }); return await r.json(); } catch { return { ok: false }; }
  }
  const failed = (j) => appAlert((j && j.error) || L("មិនបានជោគជ័យ។ សូមពិនិត្យអ៊ីនធឺណិត ហើយសាកម្តងទៀត។", "It did not work. Please check the connection and try again."));

  function onMessage(m) {
    const bub = m.querySelector(":scope > .bub"), text = bub && !bub.hidden ? bub.textContent : "", mine = m.classList.contains("me"), url = log.dataset.poll.replace(/\/poll$/, "/msg/" + m.dataset.id + "/");
    const list = [];
    if (mine && text) list.push(["edit", L("កែសារ", "Edit"), () => change(m, text, url)]);
    if (text) list.push(["copy", L("ចម្លងអត្ថបទ", "Copy text"), () => navigator.clipboard.writeText(text).then(() => appToast(L("បានចម្លង", "Copied"))).catch(() => failed())]);
    list.push(["del", L("លុបសារ", "Delete"), async () => {
      if (!await appAsk(L("លុបសារនេះ?", "Delete this message?") + "\n" + (mine ? L("វានឹងបាត់ពីឆាតរបស់អតិថិជន និង Telegram ផង។ មិនអាចយកមកវិញបានទេ។", "It also disappears from the customer's chat and Telegram. It can't be brought back.") : L("វានឹងបាត់ពីឆាតទាំងសងខាង។ មិនអាចយកមកវិញបានទេ។", "It disappears from the chat on both sides. It can't be brought back.")), { ok: L("លុប", "Delete"), danger: true })) return;
      const j = await post(url + "delete"); if (j.ok) log.chat.drop(m.dataset.id); else failed(j);
    }, true]);
    menu(mine ? L("សាររបស់យើង", "Our message") : L("សាររបស់អតិថិជន", "Customer's message"), text, list);
  }
  function change(m, text, url) {
    const { d, box } = sheet(L("កែសារ", "Edit message")), t = el("textarea", "input hold-t"), r = el("div", "ask-row"), no = el("button", "btn ghost", L("បោះបង់", "Cancel")), yes = el("button", "btn", L("រក្សាទុក", "Save"));
    t.maxLength = 2000; t.value = text; t.setAttribute("aria-labelledby", "holdT"); no.type = yes.type = "button"; no.onclick = () => d.close();
    const ok = () => { yes.disabled = !t.value.trim() || t.value.trim() === text; }; t.oninput = ok; ok();
    yes.onclick = async () => { yes.disabled = true; const j = await post(url + "edit", { body: t.value }); if (!j.ok) { ok(); return failed(j); } log.chat.edited(j.msg); d.close(); };
    r.append(no, yes); box.append(t, r); d.showModal(); t.focus(); t.setSelectionRange(t.value.length, t.value.length);
  }
  function onChat(a) {
    const name = (a.querySelector(".ai-top b") || {}).textContent || "", id = a.dataset.uid, list = [["user", L("បើកគណនី", "Open the account"), () => { location.href = "/admin/users/" + id; }]];
    if (superAdmin) list.push(["del", L("លុបការសន្ទនាទាំងមូល", "Delete the whole chat"), async () => {
      if (!await appAsk(L("លុបការសន្ទនាទាំងមូលជាមួយ ", "Delete the whole chat with ") + name + "?\n" + L("សារ រូបភាព និងសំឡេងទាំងអស់នឹងបាត់ពីទាំងសងខាង។ មិនអាចយកមកវិញបានទេ។", "Every message, picture and voice message disappears on both sides. It can't be brought back."), { ok: L("លុប", "Delete"), danger: true })) return;
      const j = await post("/admin/chat/" + id + "/delete"); if (!j.ok) return failed(j);
      if (a.classList.contains("on")) location.href = "/admin/chat"; else a.remove();
    }, true]);
    menu(name, "", list);
  }

  // hold for half a second without moving; a right-click does the same (Android sends it by itself on a hold)
  let timer = 0, x = 0, y = 0, held = 0, up = false;
  const target = (e) => { const t = e.target; if (!t.closest || t.closest("button,input,video")) return null; return t.closest("#chatLog .chat-msg[data-id]") || t.closest("#chatItems .achat-item"); };
  const stop = () => { clearTimeout(timer); timer = 0; };
  function open(e) { stop(); if (document.querySelector("dialog.ask[open]")) return; held = Date.now(); if (navigator.vibrate) try { navigator.vibrate(12); } catch {} e.matches(".chat-msg") ? onMessage(e) : onChat(e); }
  root.addEventListener("touchstart", (e) => { stop(); const m = target(e); if (!m || e.touches.length > 1) return; x = e.touches[0].clientX; y = e.touches[0].clientY; timer = setTimeout(() => { up = true; open(m); }, 500); }, { passive: true });
  root.addEventListener("touchmove", (e) => { if (timer && Math.hypot(e.touches[0].clientX - x, e.touches[0].clientY - y) > 10) stop(); }, { passive: true });
  ["touchend", "touchcancel"].forEach((n) => root.addEventListener(n, (e) => { if (up && e.cancelable) e.preventDefault(); up = false; stop(); })); // the finger coming up must not also open the link
  root.addEventListener("contextmenu", (e) => { const m = target(e); if (!m || String(getSelection())) return; e.preventDefault(); if (Date.now() - held > 900) open(m); });
})();
