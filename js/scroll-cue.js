// "Scroll down" on the first page (owner, 2026-12-26: every template): when the opening is over and the guest has not
// scrolled, a bouncing button in the template's own button colours says there is more below. A tap moves on by most of a
// screen; any scroll puts it away, and it comes back only at the very top. Not in thumbnails, not in recorded videos,
// and not where the template has a button of its own.
(function () {
  var me = document.currentScript, B = document.body, D = document.documentElement;
  if (B.classList.contains("embed") || /[?&](rec|embed)\b/.test(location.search) || document.querySelector(".mw-down,.hg3-down,.th-more,.rf-down")) return;
  var st = document.createElement("style");
  st.textContent = ".scroll-cue{position:fixed;z-index:44;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translate(-50%,20px);display:flex;align-items:center;gap:10px;min-height:44px;padding:0 18px;border:1px solid rgba(255,255,255,.5);border-radius:99px;background:var(--btn,#7a1f2b);color:var(--btn-ink,#fff);font:600 15px/1.6 'Kantumruy Pro',sans-serif;white-space:nowrap;box-shadow:0 6px 20px rgba(0,0,0,.32);cursor:pointer;opacity:0;visibility:hidden;transition:opacity .45s,transform .45s,visibility 0s .45s;-webkit-tap-highlight-color:transparent}" +
    ".scroll-cue.on{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .45s,transform .45s}" +
    ".scroll-cue i{width:9px;height:9px;margin-top:-5px;border:solid;border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}" +
    "@keyframes scrollCue{0%,100%{translate:0 -2px}50%{translate:0 5px}}.scroll-cue.on i{animation:scrollCue 1.4s ease-in-out infinite}" +
    "@media (min-width:700px) and (min-height:700px){.scroll-cue{min-height:58px;padding:0 26px;gap:13px;font-size:20px;bottom:calc(22px + env(safe-area-inset-bottom))}.scroll-cue i{width:12px;height:12px}}" +
    "@media (prefers-reduced-motion:reduce){.scroll-cue.on i{animation:none}}@media print{.scroll-cue{display:none}}";
  document.head.appendChild(st);
  var b = document.createElement("button"); b.type = "button"; b.className = "scroll-cue"; b.textContent = (me && me.dataset.t) || "រំកិលចុះក្រោម";
  b.appendChild(document.createElement("i")).setAttribute("aria-hidden", "true");
  // beside the body, not in it: some templates' body has a perspective or a filter, and "fixed" would then mean the foot of the whole letter
  var cs = getComputedStyle(B); ["--btn", "--btn-ink"].forEach(function (v) { var c = cs.getPropertyValue(v).trim(); if (c) b.style.setProperty(v, c); }); D.appendChild(b);
  var ready = false, show = function () { b.classList.toggle("on", ready && scrollY < 60 && D.scrollHeight > innerHeight + 200); };
  b.addEventListener("click", function () { scrollTo({ top: scrollY + innerHeight * .85, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "instant" : "smooth" }); });
  addEventListener("scroll", show, { passive: true }); addEventListener("resize", show);
  if ("ResizeObserver" in window) new ResizeObserver(show).observe(B); // (some openings keep the page one screen high until they end)
  // a film or a picture show that plays over the whole screen after the opening: wait for its end
  var busy = function () { for (var e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); e && e !== B && e !== D; e = e.parentElement) if (getComputedStyle(e).position === "fixed" && e.offsetHeight >= innerHeight * .9 && e.offsetWidth >= innerWidth * .9) return true; return false; };
  // the opening is over when the cover is no longer on the screen (each template takes its own time)
  var over = function () { var c = document.getElementById("cover"); if (!c) return true; if (!B.classList.contains("opened")) return false; var s = getComputedStyle(c); return s.display === "none" || s.visibility === "hidden" || +s.opacity < .05 || !c.getClientRects().length; };
  var since = 0, t = setInterval(function () {
    if (B.classList.contains("opened") && !since) since = Date.now();
    if (!over() && !(since && Date.now() - since > 15000)) return;
    if (busy() && !(since && Date.now() - since > 90000)) return;
    clearInterval(t); setTimeout(function () { ready = true; show(); }, 1200);
  }, 300);
})();
