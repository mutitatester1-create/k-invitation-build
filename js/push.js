// Notifications: asks (only when the user presses the button on a [data-push-card]), gets a
// Firebase Cloud Messaging token for this browser and sends it to the server.
(function () {
  const W = window.KI_FB;
  const supported = !!(W && "Notification" in window && "serviceWorker" in navigator && "PushManager" in window);
  const en = document.documentElement.lang === "en";
  const LATER = "ki_push_later", SYNC = "ki_push_sync", PRESSED = "ki_push_pressed";
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const post = (url, data) => fetch(url, { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(data) }).then((r) => r.json()).catch(() => ({}));

  let fb = null;
  async function token() {
    if (!fb) {
      const V = "10.12.2";
      const [{ initializeApp }, m] = await Promise.all([
        import(`/js/vendor/firebase/firebase-app.js`),
        import(`/js/vendor/firebase/firebase-messaging.js`),
      ]);
      const app = initializeApp(W);
      fb = { m, messaging: m.getMessaging(app) };
    }
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    return fb.m.getToken(fb.messaging, { vapidKey: W.vapidKey, serviceWorkerRegistration: reg });
  }
  async function enable() {
    const p = await Notification.requestPermission();
    if (p !== "granted") return false;
    const t = await token();
    if (!t) return false;
    await post("/dashboard/push/token", { token: t });
    ls.set(SYNC, String(Date.now()));
    return true;
  }

  const cards = document.querySelectorAll("[data-push-card]");
  const state = () => (!supported ? "unsupported" : Notification.permission);
  function paint() {
    const s = state();
    cards.forEach((c) => {
      const later = Date.now() - Number(ls.get(LATER) || 0) < 14 * 86400000, pressed = !!ls.get(PRESSED);
      c.hidden = !(s === "default" && (c.hasAttribute("data-push-always") || (!later && !pressed)));
    });
    document.querySelectorAll("[data-push-status]").forEach((el) => {
      el.textContent = s === "granted" ? (en ? "On" : "បើក") : s === "denied" ? (en ? "Blocked in browser settings" : "បានបិទក្នុងការកំណត់កម្មវិធីរុករក") : s === "unsupported" ? (en ? "Not available on this browser (on iPhone, install the app first)" : "មិនអាចប្រើលើកម្មវិធីរុករកនេះ (iPhone៖ ដំឡើងកម្មវិធីជាមុនសិន)") : (en ? "Off" : "បិទ");
    });
    document.querySelectorAll("[data-push-on]").forEach((b) => { if (b.closest("[data-push-row]")) b.hidden = s !== "default"; });
  }
  document.addEventListener("click", async (e) => {
    const on = e.target.closest("[data-push-on]");
    if (on) {
      e.preventDefault(); on.disabled = true; ls.set(PRESSED, "1"); // the card does not come back after this
      const card = on.closest("[data-push-card]"); if (card && !card.hasAttribute("data-push-always")) card.hidden = true;
      let ok = false;
      try { ok = await enable(); } catch (err) { console.error(err); }
      on.disabled = false; paint();
      if (window.toast) window.toast(ok ? (en ? "Notifications are on" : "បានបើកការជូនដំណឹង") : (en ? "Notifications were not turned on" : "មិនបានបើកការជូនដំណឹង"));
      return;
    }
    if (e.target.closest("[data-push-later]")) { e.preventDefault(); ls.set(LATER, String(Date.now())); paint(); }
  });
  paint();
  // Already allowed: refresh this browser's token once a day so the server keeps a working one.
  if (supported && Notification.permission === "granted" && Date.now() - Number(ls.get(SYNC) || 0) > 86400000) {
    token().then((t) => t && post("/dashboard/push/token", { token: t })).then(() => ls.set(SYNC, String(Date.now()))).catch(() => {});
  }
})();
