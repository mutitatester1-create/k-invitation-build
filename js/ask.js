// The site's own dialogs instead of the browser's confirm / alert / prompt (owner 2026-12-23: every message in K-Invitation style).
// Loaded before app.js on every page (views/partials/foot.ejs) and in the owner's preview of an invitation or a wish letter.
//   appAsk("Delete this?", { ok, cancel, danger })     -> true / false
//   appAlert("Saved")                                  -> when it is closed
//   appPrompt("Name", { value, placeholder, type })    -> the text, or null when cancelled
//     must: ["agree"] keeps the OK button off until one of these words is typed; multi: true = several lines
// The first line is the heading, the next lines are smaller. Esc and a tap outside the card cancel. In a question that
// deletes something, Cancel is selected first.
(function () {
  // pages without app.css (invitations have their own styles): the same card, safe from the template's own h2, p and buttons
  const CSS = `dialog.ask.ki{all:revert;border:0!important;border-radius:6px;padding:0;margin:auto;width:min(420px,calc(100vw - 32px));max-width:none;box-sizing:border-box;color:#1f1a1c;background:#fff;box-shadow:0 30px 80px rgba(0,0,0,.35);font:400 15px/1.6 'Kantumruy Pro',system-ui,sans-serif;text-align:left;letter-spacing:normal}
dialog.ask.ki:not([open]){display:none}dialog.ask.ki::backdrop{background:rgba(20,10,12,.5)}
.ask.ki.ki.ki *{all:unset;box-sizing:border-box;font-family:inherit}
.ask.ki.ki.ki .ask-in{display:block;padding:22px 20px 18px}.ask.ki.ki.ki .ask-k{display:block;width:40px;height:40px;margin:0 0 12px;border-radius:9px}
.ask.ki.ki.ki h2{display:block;margin:0 0 8px;font-size:1.1rem;font-weight:700;line-height:1.6;overflow-wrap:anywhere}
.ask.ki.ki.ki p{display:block;margin:0 0 8px;color:#6f6569;line-height:1.7;overflow-wrap:anywhere}
.ask.ki.ki.ki .input{display:block;width:100%;min-height:44px;margin:6px 0 0;padding:10px 12px;border:1.5px solid #ece4e1;border-radius:6px;background:#fff;cursor:text}.ask.ki.ki.ki textarea.input{min-height:120px;white-space:pre-wrap}
.ask.ki.ki.ki .ask-row{display:flex;justify-content:flex-end;gap:8px;margin-top:18px}
.ask.ki.ki.ki .btn{display:inline-flex;align-items:center;justify-content:center;min-width:96px;min-height:44px;padding:10px 18px;border:1.5px solid #8f1d33;border-radius:6px;background:#8f1d33;color:#fff;font-weight:600;line-height:1.2;cursor:pointer}
.ask.ki.ki.ki .btn.ghost{background:#fff;color:#1f1a1c;border-color:#ece4e1}.ask.ki.ki.ki .btn.del{background:#c0392b;border-color:#c0392b}
.ask.ki.ki.ki .btn:focus-visible{outline:3px solid #c9a24a;outline-offset:2px}.ask.ki.ki.ki .btn[disabled]{opacity:.5}
@media (max-width:480px){.ask.ki.ki.ki .ask-row .btn{flex:1}}`;
  const own = !document.querySelector('link[href*="/css/app.css"]');
  let count = 0;
  function dialog(text, o = {}) {
    const en = document.documentElement.lang === "en", kind = o.kind || "ask", d = document.createElement("dialog"), old = !d.showModal;
    if (own && !document.getElementById("askCss")) { const s = document.createElement("style"); s.id = "askCss"; s.textContent = CSS; document.head.append(s); }
    const mk = (tag, cls, txt) => { const n = document.createElement(tag); n.className = cls; if (txt !== undefined) n.textContent = txt; return n; };
    const [first, ...rest] = String(text).split(/\n+/), form = mk("form", "ask-in"), h = mk("h2", "", o.title || first), more = o.title ? [first, ...rest] : rest, k = mk("img", "ask-k");
    d.className = "ask" + (own ? " ki" : ""); form.method = "dialog"; h.id = "askT" + (++count); d.setAttribute("aria-labelledby", h.id);
    k.src = "/img/icon.svg"; k.alt = ""; k.width = k.height = 40; form.append(k, h); more.filter(Boolean).forEach((t) => form.append(mk("p", "", t)));
    let inp = null;
    if (kind === "prompt") { inp = mk(o.multi ? "textarea" : "input", "input"); if (o.multi) inp.rows = 5; else inp.type = o.type || "text"; if (o.max) inp.maxLength = o.max; inp.value = o.value || ""; inp.placeholder = o.placeholder || ""; inp.setAttribute("aria-labelledby", h.id); form.append(inp); }
    const row = mk("div", "ask-row"), no = mk("button", "btn ghost", o.cancel || (en ? "Cancel" : "បោះបង់")), yes = mk("button", "btn" + (o.danger ? " del" : ""), o.ok || (en ? "OK" : "យល់ព្រម"));
    no.type = "button"; if (kind !== "alert") row.append(no); row.append(yes); form.append(row); d.append(form); document.body.append(d);
    if (inp && o.must) {
      const same = (t) => t.replace(/[\u200b-\u200d\s]/g, "").toLowerCase(), hit = () => o.must.some((w) => same(w) === same(inp.value));
      inp.autocomplete = "off"; inp.autocapitalize = "off"; yes.disabled = true;
      inp.addEventListener("input", () => { yes.disabled = !hit(); });
      form.addEventListener("submit", (e) => { if (!hit()) { e.preventDefault(); e.stopImmediatePropagation(); } });
    }
    const back = document.activeElement;
    return new Promise((done) => {
      let answer = kind === "prompt" ? null : false;
      const end = () => { d.remove(); if (back && back.focus) back.focus({ preventScroll: true }); done(answer); }, close = () => (old ? end() : d.close());
      form.addEventListener("submit", (e) => { e.preventDefault(); e.stopPropagation(); answer = inp ? inp.value : true; close(); });
      no.addEventListener("click", close);
      d.addEventListener("mousedown", (e) => { if (e.target === d) close(); });
      d.addEventListener("close", end);
      if (old) d.style.cssText = "display:block;position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2147483647"; else d.showModal(); // very old browsers have no dialog element
      (inp || (o.danger ? no : yes)).focus({ preventScroll: true }); if (inp) inp.select();
    });
  }
  window.appAsk = (text, o) => dialog(text, { ...o, kind: "ask" });
  window.appAlert = (text, o) => dialog(text, { ...o, kind: "alert" });
  window.appPrompt = (text, o) => dialog(text, { ...o, kind: "prompt" });
})();
