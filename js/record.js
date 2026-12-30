// Story video of the real invitation, made on the guest's or owner's phone (views/invite/story.ejs).
// The invitation is opened in a 9:16 frame on a virtual clock (public/js/rec-clock.js). Frame by frame the clock
// is moved on 1/FPS s and the visible screen is copied into a picture (snapdom, public/js/vendor): the cover,
// a tap on the open button with the template's own opening, then a slow scroll down the whole letter.
// The phone may need a minute or two for that (progress bar); then the pictures are played back at normal speed
// into a video together with the invitation's song (MediaRecorder), and the phone's Share sheet or Save is offered.
(function () {
  "use strict";
  var root = document.getElementById("rec"), SRC = root.dataset.src;
  var km = document.documentElement.lang !== "en", L = function (k, e) { return km ? k : e; };
  var kmN = function (n) { return km ? String(n).replace(/\d/g, function (d) { return "០១២៣៤៥៦៧៨៩"[d]; }) : String(n); };
  // a 9:16 page as tall as a phone screen in CSS pixels (covers made for phones fit, not cut), copied at 720x1280
  var VW = 414, VH = 736, SCALE = 720 / 414, FPS = 30, STEP = 1000 / FPS;
  // two kinds of video: Short (smooth 30 fps, quick opening and scroll, about 15-20 s) and Full (24 fps, the
  // whole opening and a slow scroll). Copying a picture is the slow part, so the wait grows with fps x length.
  var MODES = {
    short: { fps: 60, intro: 7000, cover: 1, skipAt: 3000, doorsSkip: 4600, openMax: 6000, open: 4.5, settle: .4, hold: .6, scroll: function (px) { return Math.max(6, Math.min(14, px / 380)); } },
    full: { fps: 30, intro: 16000, cover: 1.5, skipAt: 7000, doorsSkip: 30000, openMax: 30000, open: 8, settle: .6, hold: .8, scroll: function (px) { return Math.max(8, Math.min(30, px / 230)); } }
  };
  var M = MODES.short, END = root.dataset.bare ? 0 : 2.8; // a paid invitation: no K-Invitation screen at the end
  var $ = function (s) { return document.querySelector(s); };
  var phone = $(".rc-phone"), view = $(".rc-screen"), load = $(".rc-load"), title = $(".rc-title"), msg = $(".rc-msg"), row = $(".rc-row");
  var prog = $(".rc-prog"), fill = $(".rc-bar i"), phase = $(".rc-phase"), pct = $(".rc-pct"), tip = $(".rc-tip");
  var IC = {}; try { IC = JSON.parse($("#rcIcons").textContent); } catch (e) {}
  // the screen as recorded: shown in the phone on the page, and played back into the video
  var show = document.createElement("canvas"); show.width = 720; show.height = 1280; view.insertBefore(show, load);
  var sctx = show.getContext("2d");
  $("#rcBack").onclick = function () { close(); };
  var step = function (name, state) { var li = load.querySelector('[data-step="' + name + '"]'); if (li) li.className = state; };
  var setProg = function (p, label) { prog.hidden = false; p = Math.max(0, Math.min(1, p)); fill.style.width = (p * 100) + "%"; pct.textContent = Math.round(p * 100) + "%"; if (label != null) phase.textContent = label; };

  // the invitation: a real 360x640 page, under the cover sheet (it must be laid out and painted to be copied)
  var READY = root.dataset.ready, JOB = root.dataset.job; // made by itself after publishing (src/storyauto.js): finished, or being made now
  var again = function () { var u = new URL(location.href); u.searchParams.set("new", "1"); location.replace(u); }; // new=1: the choice of short or full, not the kept video
  var fr = document.createElement("iframe");
  fr.src = READY ? "about:blank" : SRC; fr.setAttribute("aria-hidden", "true"); fr.tabIndex = -1;
  fr.style.cssText = "position:fixed;left:0;top:0;width:" + VW + "px;height:" + VH + "px;border:0;z-index:0;pointer-events:none";
  document.body.appendChild(fr);

  // app buttons (app.css .btn): brand colour for the main action, white (ghost) for the others
  var btn = function (text, cls, fn, icon) { var b = document.createElement("button"); b.type = "button"; b.className = "btn " + (cls || ""); b.innerHTML = (IC[icon] || "") + " "; b.appendChild(document.createTextNode(text)); b.onclick = fn; row.appendChild(b); return b; };
  var realFrame = function () { return new Promise(function (ok) { requestAnimationFrame(function () { requestAnimationFrame(ok); }); }); };
  var wait = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
  // the scroll: a soft start and stop and one steady speed between (the same as render.mjs in k_invitation_render)
  var glide = function (t) {
    var r = .18, soft = function (u) { return (u * u * u - u * u * u * u / 2) * r; };
    if (t <= 0) return 0; if (t >= 1) return 1;
    return (t < r ? soft(t / r) : t > 1 - r ? 1 - r - soft((1 - t) / r) : r / 2 + t - r) / (1 - r);
  };
  var intro = function () { return !!cd.querySelector(".cover.intro:not(.hold)"); }; // ("hold": Royal Gold Palace waits on its names scene with the Open button) // an opening that plays by itself before the cover (Blue Palace)
  var doors = function () { var s = cd.querySelector(".cover .gd-skip"); if (s) s.click(); return true; };
  var finished = false, cw, cd, R, frames = [], busyJpeg = [], song = null;

  function fail(text) { prog.hidden = true; tip.hidden = true; load.classList.add("out"); title.textContent = L("មានបញ្ហា", "Something went wrong"); msg.textContent = text; row.innerHTML = ""; btn(L("ព្យាយាមម្តងទៀត", "Try again"), "", function () { location.reload(); }, "video"); btn(L("បិទ", "Close"), "ghost", close, "x"); }
  function close() { try { history.length > 1 ? history.back() : window.close(); } catch (e) {} }

  // ---- 1. wait for the invitation, its fonts and pictures, and the copier ----
  if (READY) return showReady();
  if (JOB) runServer("short", null);
  else msg.textContent = L("កំពុងផ្ទុកលិខិតអញ្ជើញ ពុម្ពអក្សរ រូបភាព និងតន្ត្រី។", "Loading the invitation, its fonts, photos and music.");
  step("page", "busy");
  fr.onload = function () {
    cw = fr.contentWindow; cd = fr.contentDocument; R = cw.__rec;
    if (!R) return fail(L("មិនអាចបើកលិខិតបានទេ។", "The invitation could not be opened."));
    var s = cd.createElement("script"); s.src = root.dataset.lib;
    s.onload = function () {
      step("page", "done"); step("fonts", "busy"); step("music", "busy");
      var fonts = Promise.all([cd.fonts ? cd.fonts.ready : null, wait(1200)]).then(function () { step("fonts", "done"); });
      var music = loadSong().then(function () { step("music", "done"); });
      Promise.all([fonts, music]).then(async function () {
        if (!intro()) R.step(1600); await realFrame(); // a still of the cover once its first animations are in, for the preview
        // time two copies to tell how long the whole video will take on this phone
        if (JOB) { if (!finished) { await snap(); load.classList.add("out"); } return; }
        await snap(); var tA = performance.now(); await snap(); var per = performance.now() - tA; // the second copy, with pictures and fonts cached
        var total = Math.max(0, cd.documentElement.scrollHeight - VH);
        await wait(250); load.classList.add("out");
        choose(total, per);
      });
    };
    s.onerror = function () { fail(L("មិនអាចផ្ទុកកម្មវិធីថតបានទេ។ សូមព្យាយាមម្តងទៀត។", "The recorder could not load. Please try again.")); };
    cd.head.appendChild(s);
  };

  // how long the video will be and how long the phone needs to make it, for each kind
  function estimate(m, total, per) {
    var secs = (intro() ? Math.min(m.intro, 9600) / 1000 + 1.3 : 0) + m.cover + m.open + m.settle + m.scroll(total) + m.hold, frames = secs * m.fps;
    var k = m.fps >= 50 ? 1.05 : m.fps >= 30 ? 1.2 : 1.6; // measured: more pictures per second change less between pictures, so each copy is quicker
    return { video: Math.round(secs + END), wait: frames * per * k / 1000 + secs + END + 5 }; // copying slows as the page fills in; then the video plays back once
  }
  var secsText = function (n) { return kmN(Math.round(n)) + L(" វិនាទី", " s"); };
  var waitText = function (n) { return n < 100 ? kmN(Math.ceil(n / 10) * 10) + L(" វិនាទី", " seconds") : kmN(Math.round(n / 30) / 2) + L(" នាទី", " minutes"); };
  function choose(total, per) {
    var es = { short: estimate(MODES.short, total, per), full: estimate(MODES.full, total, per) }, pick = "short", start, server = null;
    title.textContent = L("រួចរាល់សម្រាប់ថត", "Ready to record");
    msg.textContent = L("ជ្រើសរើសវីដេអូខ្លី ឬពេញ។", "Pick a short or a full video.");
    row.innerHTML = "";
    var card = function (key, name, sub) {
      var b = document.createElement("button"); b.type = "button"; b.className = "rc-mode"; b.dataset.k = key;
      b.innerHTML = '<b></b><span class="rc-mode-v"></span><span class="rc-mode-w"></span><i class="rc-mode-s"></i>';
      b.querySelector("b").textContent = name;
      b.querySelector(".rc-mode-v").textContent = L("វីដេអូ ", "Video ") + "~" + secsText(es[key].video) + " · " + MODES[key].fps + " fps";
      b.querySelector(".rc-mode-w").textContent = L("រង់ចាំ ", "Wait ") + "~" + waitText(es[key].wait);
      b.querySelector(".rc-mode-s").textContent = sub;
      b.onclick = function () { pick = key; sel(); };
      row.appendChild(b); return b;
    };
    var cards = { short: card("short", L("ខ្លី", "Short"), L("រលូនបំផុត", "Smoothest")), full: card("full", L("ពេញ", "Full"), L("បើក និងរំកិលទាំងមូល", "Whole opening and scroll")) };
    start = btn("", "big full", function () {
      M = MODES[pick];
      if (server) runServer(pick, es[pick]); else run(es[pick]);
    }, "video");
    var waitFor = function (k) { return server ? server[k] : es[k].wait; };
    function sel() {
      row.querySelectorAll(".rc-mode").forEach(function (b) { b.classList.toggle("on", b.dataset.k === pick); b.setAttribute("aria-pressed", b.dataset.k === pick); });
      start.lastChild.textContent = L("ចាប់ផ្តើមថត (~", "Start recording (~") + waitText(waitFor(pick)) + ")";
    }
    sel();
    // a render engine is up: the video is made on our machines, much faster than on the phone
    fetch("/story/render/status?frames=" + Math.round(es.short.video * MODES.short.fps) + "&full=" + Math.round(es.full.video * MODES.full.fps), { cache: "no-store" })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j.available || !j.short) return;
        server = { short: j.short, full: j.full || j.short * 2 };
        // the engine's own speed (render.mjs MODES): a calm scroll that stops at the photos and the gift QR
        [["short", 170, 50, 18], ["full", 150, 70, 26]].forEach(function (m) { cards[m[0]].querySelector(".rc-mode-v").textContent = L("វីដេអូ ", "Video ") + "~" + secsText(Math.min(m[2], total / m[1]) + m[3]) + " · " + MODES[m[0]].fps + " fps"; });
        ["short", "full"].forEach(function (k) { cards[k].querySelector(".rc-mode-w").textContent = L("រង់ចាំ ", "Wait ") + "~" + waitText(server[k]); cards[k].classList.add("fast"); });
        msg.textContent = L("ជ្រើសរើសវីដេអូខ្លី ឬពេញ។ វីដេអូបង្កើតលើម៉ាស៊ីនរបស់យើង រហ័សជាងទូរស័ព្ទ។", "Pick a short or a full video. It's made on our machines, much faster than on a phone.");
        sel();
      }).catch(function () {});
  }

  // ---- the video made after publishing is finished: show it at once ----
  async function showReady() {
    title.textContent = L("កំពុងបើកវីដេអូ...", "Opening your video..."); msg.textContent = "";
    try { done(READY); }
    catch (e) { again(); }
  }

  // ---- made by a render engine (src/render.js on the server); falls back to the phone if that fails ----
  async function runServer(mode, est) {
    row.innerHTML = ""; tip.hidden = true;
    title.textContent = L("កំពុងបង្កើតវីដេអូ...", "Making the video...");
    if (!est) msg.textContent = L("យើងបានចាប់ផ្តើមបង្កើតវីដេអូខ្លី ពេលអ្នកផ្សាយលិខិត។", "We started your short video when you published.");
    else msg.textContent = L("វីដេអូប្រហែល ", "A video of about ") + secsText(est.video) + L(" កំពុងបង្កើតលើម៉ាស៊ីនរបស់យើង។ អ្នកអាចបោះបង់បានគ្រប់ពេល។", " is being made on our machines. You can cancel at any time.");
    setProg(0, L("កំពុងផ្ញើ", "Sending"));
    var id = null, stop = false, t0 = performance.now();
    btn(L("បោះបង់", "Cancel"), "ghost full", function () { stop = true; if (id) fetch("/story/render/" + id, { method: "DELETE" }).catch(function () {}).then(again); else again(); }, "x");
    var phoneInstead = function (why) {
      if (stop) return;
      if (!est) return again(); // nothing is loaded to record from: start from the choice
      console.warn("render engine:", why);
      msg.textContent = L("ម៉ាស៊ីនរបស់យើងរវល់ ទូរស័ព្ទនឹងថតដោយខ្លួនឯង។", "Our machines are busy, so your phone will record it.");
      setTimeout(function () { if (!stop) run(est); }, 1200);
    };
    try {
      if (!est) id = JOB;
      else {
      var r = await fetch("/story/render", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ src: SRC, mode: mode }) });
      var j = await r.json().catch(function () { return {}; });
      if (r.status !== 202 || !j.id) return phoneInstead(j.error || r.status);
      id = j.id;
      }
      for (var fails = 0; !stop;) {
        await wait(1000);
        var s;
        try { s = await (await fetch("/story/render/" + id, { cache: "no-store" })).json(); fails = 0; } catch (e) { if (++fails > 5) return phoneInstead("no answer"); continue; }
        if (s.status === "failed" || s.status === "cancelled" || s.error && !s.status) return phoneInstead(s.error || s.status);
        if (s.status === "queued") { setProg(.02, s.position > 1 ? L("រង់ចាំវេន · ទី ", "Waiting in line · ") + kmN(s.position) : L("កំពុងចាប់ផ្តើម", "Starting")); continue; }
        if (s.status === "rendering" || s.status === "fetching") {
          var p = s.status === "fetching" ? .98 : .03 + .93 * s.progress, el = (performance.now() - t0) / 1000;
          var left = s.progress > .05 ? Math.max(1, el / s.progress * (1 - s.progress)) : est ? est.wait : 90;
          setProg(p, (s.status === "fetching" ? L("កំពុងផ្ញើវីដេអូមកទូរស័ព្ទ", "Sending the video to your phone") : L("កំពុងបង្កើត", "Making")) + L(" · នៅសល់ប្រហែល ", " · about ") + kmN(Math.ceil(left)) + L(" វិនាទី", " s left"));
          continue;
        }
        if (s.status === "done") {
          setProg(.99, L("កំពុងទាញយកវីដេអូ", "Downloading the video"));
          return done(s.video);
        }
      }
    } catch (e) { phoneInstead(e && e.message); }
  }

  function loadSong() {
    var a = cd.getElementById("music"); if (!a || !a.getAttribute("src")) return Promise.resolve();
    return fetch(a.getAttribute("src")).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).then(function (buf) {
      if (!buf) return; var ac = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 44100, 44100);
      return new Promise(function (ok) { ac.decodeAudioData(buf, function (b) { song = b; ok(); }, function () { ok(); }); });
    }).catch(function () {});
  }

  // copy the visible screen of the invitation into a picture
  async function snap(keep) {
    R.capturing = true;
    var c;
    try { c = await cw.snapdom.toCanvas(cd.body, { clip: "viewport", scale: SCALE, embedFonts: true }); }
    finally { R.capturing = false; }
    sctx.drawImage(c, 0, 0, show.width, show.height);
    if (!keep) return;
    // the JPEG is made in the background while the next frame is copied (at most 4 waiting)
    var p = new Promise(function (ok) { c.toBlob(ok, "image/jpeg", .86); });
    frames.push(p); busyJpeg.push(p); p.then(function () { busyJpeg.splice(busyJpeg.indexOf(p), 1); });
    if (busyJpeg.length >= 4) await Promise.race(busyJpeg);
  }

  // ---- 2. play the invitation frame by frame ----
  async function run(es) {
    FPS = M.fps; STEP = 1000 / FPS;
    row.innerHTML = ""; tip.hidden = false; frames = [];
    title.textContent = L("កំពុងថត...", "Recording...");
    msg.textContent = L("វីដេអូប្រហែល ", "A video of about ") + secsText(es.video) + L("។ ប្រើពេលប្រហែល ", ". This takes about ") + waitText(es.wait) + L("។ អ្នកអាចបោះបង់បានគ្រប់ពេល។", ". You can cancel at any time.");
    setProg(0, L("កំពុងចាប់ផ្តើម", "Starting"));
    btn(L("បោះបង់", "Cancel"), "ghost full", function () { location.reload(); }, "x");
    R.started = true; cw.scrollTo(0, 0);
    var est = 0, made = 0, t0 = performance.now(), scrolling = false;
    var frame = async function () {
      // sections fade in a little before they reach the screen, so the scroll never passes an empty one
      if (scrolling) cd.querySelectorAll(".reveal:not(.in)").forEach(function (el) { if (el.getBoundingClientRect().top < VH * 1.5) el.classList.add("in"); });
      R.step(STEP); await realFrame(); await snap(true); made++;
      var p = Math.min(.97, made / Math.max(est, made + 1)), label = L("រូបទី ", "Picture ") + kmN(made);
      if (made > 8) { var left = (performance.now() - t0) / made * Math.max(0, est - made) / 1000;
        label += L(" · នៅសល់ប្រហែល ", " · about ") + kmN(Math.ceil(left / 5) * 5) + L(" វិនាទី", " s left"); }
      setProg(p * .85, label);
    };
    try {
      // the cover for 1.5 s, then a tap on the open button and the template's own opening
      est = Math.round((es.video - END) * FPS);
      for (var i = 0, cut = false; i < 25 * FPS && intro(); i++) { if (!cut && i * STEP >= M.intro) cut = doors(); await frame(); }
      for (i = 0, cut = false; i < M.cover * FPS; i++) await frame();
      var ob = cd.getElementById("openBtn"), on = function (el) { return el && el.isConnected && !el.hidden && cw.getComputedStyle(el).display !== "none" && cw.getComputedStyle(el).visibility !== "hidden"; };
      var busy = function () { return on(cd.querySelector(".cover")) || on(cd.getElementById("cineIntro")); };
      if (ob && busy()) {
        ob.click();
        // the template's own opening; a long one (CINE's film and photo slides) is ended with its own Skip after 7 s
        var start = R.vt, skipped = false;
        while (R.vt - start < M.openMax) {
          await frame();
          if (!busy() && R.vt - start > 1500) break;
          if (!cut && R.vt - start > M.doorsSkip) cut = doors();
          if (!skipped && R.vt - start > M.skipAt) { var sk = cd.getElementById("cineSkip"); if (sk && on(cd.getElementById("cineIntro"))) { sk.click(); skipped = true; } }
        }
        for (i = 0; i < FPS * M.settle; i++) await frame();
      }
      // a slow scroll to the end of the letter, then a short hold
      var total = Math.max(0, cd.documentElement.scrollHeight - VH), secs = M.scroll(total), n = Math.round(secs * FPS);
      est = made + n + Math.round(FPS * M.hold); scrolling = true;
      for (i = 1; i <= n; i++) { cw.scrollTo(0, glide(i / n) * Math.max(0, cd.documentElement.scrollHeight - VH)); await frame(); }
      for (i = 0; i < FPS * M.hold; i++) await frame();
    } catch (e) { console.error(e); return fail(L("ការថតបានបរាជ័យ៖ ", "Recording failed: ") + (e && e.message || e)); }
    title.textContent = L("កំពុងបង្កើតវីដេអូ...", "Making the video...");
    frames = await Promise.all(frames);
    encode();
  }

  // ---- 3. play the pictures back at normal speed into a video, with the song ----
  function pickType() {
    var c = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    for (var k = 0; k < c.length; k++) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(c[k])) return c[k];
    return "";
  }
  async function encode() {
    title.textContent = L("កំពុងបង្កើតវីដេអូ...", "Making the video...");
    msg.textContent = L("កំពុងដាក់រូបភាព និងតន្ត្រីចូលគ្នា។", "Putting the pictures and music together.");
    // each picture is handed to the recorder the moment it is drawn (requestFrame), so none is dropped or doubled;
    // phones without requestFrame let the stream sample the canvas at the video's rate
    var dur = frames.length / FPS + END, stream = show.captureStream(0), actx = null, vt = stream.getVideoTracks()[0];
    if (!vt || typeof vt.requestFrame !== "function") { stream = show.captureStream(FPS); vt = null; }
    var push = function () { if (vt) vt.requestFrame(); };
    var logo = await loadLogo(), last = document.createElement("canvas"); last.width = 720; last.height = 1280;
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      if (song) { var dest = actx.createMediaStreamDestination(), src = actx.createBufferSource(), gn = actx.createGain(), t = actx.currentTime;
        src.buffer = song; src.loop = true; src.connect(gn); gn.connect(dest);
        gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(1, t + .8); gn.gain.setValueAtTime(1, t + Math.max(1, dur - 1.5)); gn.gain.linearRampToValueAtTime(0, t + dur);
        src.start(); dest.stream.getAudioTracks().forEach(function (tr) { stream.addTrack(tr); }); }
    } catch (e) {}
    var type = pickType(), chunks = [], rec;
    try { var bps = FPS >= 50 ? 10e6 : 7e6; rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: bps } : { videoBitsPerSecond: bps }); }
    catch (e) { return fail(L("ទូរស័ព្ទនេះមិនអាចបង្កើតវីដេអូបានទេ។ សូមសាកល្បង Chrome ឬ Safari ថ្មី។", "This phone can't make videos here. Please try a recent Chrome or Safari.")); }
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = function () { if (actx) actx.close(); done(new Blob(chunks, { type: (rec.mimeType || type || "video/webm").split(";")[0] })); };
    // pictures are unpacked a few ahead (at 60 fps there are only 16 ms per picture), and drawn on the display's own
    // frames, the one nearest each picture's time
    var AHEAD = 8, q = [];
    for (var a = 0; a < Math.min(AHEAD, frames.length); a++) q.push(createImageBitmap(frames[a]));
    var atFrame = function (due) { return new Promise(function (ok) { (function tick() { if (performance.now() >= due - 4) ok(); else requestAnimationFrame(tick); })(); }); };
    sctx.drawImage(await q[0], 0, 0, show.width, show.height); push();
    rec.start(500);
    var t0 = performance.now() + 60;
    for (var i = 0; i < frames.length; i++) {
      var bmp = await q[i]; q[i] = null;
      if (i + AHEAD < frames.length) q[i + AHEAD] = createImageBitmap(frames[i + AHEAD]);
      await atFrame(t0 + i * 1000 / FPS);
      sctx.drawImage(bmp, 0, 0, show.width, show.height); push();
      if (i === frames.length - 1) last.getContext("2d").drawImage(bmp, 0, 0, 720, 1280);
      bmp.close && bmp.close();
      setProg(.85 + .14 * i / frames.length, L("កំពុងបង្កើតវីដេអូ", "Making the video") + L(" · នៅសល់ ", " · ") + kmN(Math.ceil((frames.length - i) / FPS + END)) + L(" វិនាទី", " s left"));
    }
    // closing card: where the invitation was made, so everyone who sees the story can find the site
    for (var j = 0, n = Math.round(END * FPS); j < n; j++) {
      await atFrame(t0 + (frames.length + j) * 1000 / FPS);
      endCard(last, logo, j / FPS); push();
    }
    await wait(1000 / FPS + 80);
    rec.stop();
  }

  function loadLogo() {
    return new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = "/img/icon-512.png"; })
      .then(function (im) { return (document.fonts ? document.fonts.load("700 40px 'Kantumruy Pro'") : Promise.resolve()).then(function () { return im; }, function () { return im; }); });
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
  function endCard(last, logo, t) {
    var e = function (a, d) { var k = Math.max(0, Math.min(1, (t - a) / d)); return 1 - Math.pow(1 - k, 3); };
    var c = sctx, f = "'Kantumruy Pro', system-ui, sans-serif";
    c.drawImage(last, 0, 0, 720, 1280);
    c.fillStyle = "rgba(250,246,244," + (.94 * e(0, .5)) + ")"; c.fillRect(0, 0, 720, 1280);
    var k = e(.15, .6); if (k <= 0) return;
    c.save(); c.globalAlpha = k; c.translate(360, 600 + (1 - k) * 40);
    c.shadowColor = "rgba(143,29,51,.25)"; c.shadowBlur = 40; c.shadowOffsetY = 14;
    rr(c, -110, -260, 220, 220, 48); c.fillStyle = "#fff"; c.fill(); c.shadowColor = "transparent";
    if (logo) { c.save(); rr(c, -94, -244, 188, 188, 38); c.clip(); c.drawImage(logo, -94, -244, 188, 188); c.restore(); }
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = "#8f1d33"; c.font = "700 64px " + f; c.fillText("K-Invitation", 0, 40);
    c.fillStyle = "#6f6569"; c.font = "500 34px " + f; c.fillText(L("បង្កើតលិខិតអញ្ជើញអនឡាញ", "Make your own online invitation"), 0, 112);
    var k2 = e(.6, .5);
    c.globalAlpha = k * k2; c.font = "700 36px " + f; var w = c.measureText("k-invitation.com").width + 80;
    rr(c, -w / 2, 170, w, 76, 38); var g = c.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, "#8f1d33"); g.addColorStop(1, "#b8324d"); c.fillStyle = g; c.fill();
    c.fillStyle = "#fff"; c.fillText("k-invitation.com", 0, 209);
    c.restore();
  }

  // blob: made on this phone; or the address of one made by an engine: it plays and is saved straight from GitHub, whose
  // files a page can't read, so there is Save and no Share button then
  function done(blob) {
    var far = typeof blob === "string" ? blob : ""; if (far) blob = { type: "video/mp4" };
    finished = true; load.classList.add("out");
    prog.hidden = true; tip.hidden = true; frames = [];
    var ext = /mp4/.test(blob.type) ? "mp4" : "webm", name = "k-invitation-story." + ext, url = far || URL.createObjectURL(blob);
    var vid = document.createElement("video"); vid.src = url; vid.controls = true; vid.playsInline = true; vid.loop = true; vid.autoplay = true; vid.muted = false;
    view.replaceChild(vid, show);
    title.textContent = L("វីដេអូរួចរាល់ហើយ!", "Your video is ready!");
    msg.textContent = L("ចែករំលែកទៅ Story របស់អ្នក ឬរក្សាទុកក្នុងទូរស័ព្ទ។", "Share it to your story or save it to your phone.") ;
    vid.onloadedmetadata = function () { msg.textContent = L("ចែករំលែកទៅ Story របស់អ្នក ឬរក្សាទុកក្នុងទូរស័ព្ទ។ ", "Share it to your story or save it to your phone. ") + kmN(Math.round(vid.duration)) + L(" វិនាទី", " s"); };
    row.innerHTML = "";
    var file = null; if (!far) try { file = new File([blob], name, { type: blob.type }); } catch (e) {}
    var canShare = file && navigator.canShare && navigator.canShare({ files: [file] });
    if (canShare) btn(L("ចែករំលែក", "Share"), "", function () { navigator.share({ files: [file] }).catch(function () {}); }, "share");
    var a = document.createElement("a"); a.href = far ? far + (far.indexOf("?") < 0 ? "?" : "&") + "dl=1" : url; a.download = name; a.className = "btn " + (canShare ? "ghost" : ""); a.innerHTML = (IC.download || "") + " "; a.appendChild(document.createTextNode(L("រក្សាទុក", "Save"))); row.appendChild(a);
    btn(READY ? L("ធ្វើវីដេអូខ្លី ឬពេញថ្មី", "Make a new short or full one") : L("ថតម្តងទៀត", "Record again"), "ghost", function () { again(); }, "video");
    btn(L("បិទ", "Close"), "ghost", close, "x");
  }


})();
