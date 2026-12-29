// Visitor count (src/analytics.js): the page tells the server it was really shown on a screen. Bots that only
// download the page never run this, so they are not counted.
(function () {
  if (navigator.webdriver) return;
  // a preview under the black colour bar (views/invite/topbar.ejs) is the page itself in a frame: the bar's page is the visit, the frame has the times
  var framed = window.top !== window, inBar = false;
  try { inBar = framed && window.parent === window.top && !!parent.PVBAR && parent.location.pathname === location.pathname; } catch (e) {}
  // the page in its own phone-shaped frame on a wide screen (src/portrait.js): this is the visit, the page around it runs nothing
  var from = document.referrer; try { if (framed && window.parent === window.top && parent.PFRAME && parent.location.pathname === location.pathname) { framed = false; from = parent.document.referrer; } } catch (e) {}
  if (framed && !inBar) return;
  function post(url, body) { if (!(navigator.sendBeacon && navigator.sendBeacon(url, body))) fetch(url, { method: 'POST', body: body, keepalive: true }).catch(function () {}); }
  var sent = false;
  function go() {
    if (sent || document.visibilityState !== 'visible') return;
    sent = true;
    post('/seen', new URLSearchParams({ p: location.pathname, r: from || '' }));
  }
  if (!framed) { setTimeout(go, 800); document.addEventListener('visibilitychange', go); }

  // How long this page took on the visitor's own phone and internet (src/loadlog.js, Admin > Templates > Real speed). Sent once, in the
  // background: 3 s after everything loaded, after 60 s, or when they leave first. Only times and sizes; no name, address or anything typed.
  var P = window.performance, done = false, lcp = 0;
  if (window.PVBAR && !framed) return;
  if (window.__lt) return; window.__lt = 1; // from here on it is counted below, not by the few lines at the top of the page
  if (!P || !P.getEntriesByType || !navigator.sendBeacon || document.visibilityState !== 'visible') return; // opened in the background: the times mean nothing
  try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { lcp = e.startTime; }); }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) {}
  function times() {
    if (done) return; done = true;
    try {
      var n = P.getEntriesByType('navigation')[0]; if (!n) return;
      var fcp = (P.getEntriesByType('paint').filter(function (e) { return e.name === 'first-contentful-paint'; })[0] || {}).startTime || 0;
      var rs = P.getEntriesByType('resource').concat([n]), o = { p: location.pathname, t: Math.round(n.responseStart), f: Math.round(fcp), l: Math.round(lcp || fcp), e: n.loadEventEnd > 0 ? Math.round(n.loadEventEnd) : 0, x: n.loadEventEnd > 0 ? 0 : Math.round(P.now()), k: 0, u: 0, m: 0, n: 0, c: 0 };
      var got = [], slow = null;
      rs.forEach(function (r) {
        var b = r.transferSize || 0, name = r === n ? '' : String(r.name).split(/[?#]/)[0]; o.n++;
        if (!b) { if (r.encodedBodySize > 0 || r.duration < 5) o.c++; } // from this phone's own memory
        else { o.k += b; if (/\/uploads\/|\/small\//.test(name)) o.u += b; else if (/\.(mp3|m4a|mp4|webm|ogg)$/.test(name)) o.m += b; if (r.responseStart > 0 && r.responseEnd > r.responseStart) got.push([r.responseStart, r.responseEnd, b]); }
        if (name && (b || !r.encodedBodySize && r.duration >= 5) && r.initiatorType !== 'beacon' && (!slow || r.duration > slow[1])) slow = [(/^https?:\/\/(cdn\.jsdelivr\.net|[\w.-]+\.digitaloceanspaces\.com)\//.test(name) || name.indexOf(location.origin + '/') === 0 ? name.replace(/^https?:\/\/[^/]+/, '') : name.split('/')[2]).slice(0, 160), Math.round(r.duration), Math.round(b / 1024)];
      });
      // real internet speed: everything downloaded, over the time something was downloading
      got.sort(function (a, b) { return a[0] - b[0]; }); var busy = 0, end = 0, sum = 0; got.forEach(function (g) { sum += g[2]; if (g[1] > end) { busy += g[1] - Math.max(end, g[0]); end = g[1]; } });
      if (sum > 6e4 && busy > 20) o.d = Math.round(sum * 8 / busy / 10) / 100;
      var c = navigator.connection || {}; if (c.effectiveType) o.g = c.effectiveType; if (c.type) o.w = c.type; if (c.saveData) o.s = 1; if (navigator.deviceMemory) o.r = navigator.deviceMemory;
      if (n.connectEnd > n.connectStart) o.i = Math.round((n.secureConnectionStart > 0 ? n.secureConnectionStart : n.connectEnd) - n.connectStart);
      ['k', 'u', 'm'].forEach(function (z) { o[z] = Math.round(o[z] / 1024); }); if (slow) o.z = slow;
      navigator.sendBeacon('/lt', new URLSearchParams({ d: JSON.stringify(o) }));
    } catch (e) {}
  }
  function later() { setTimeout(times, 3000); }
  if (document.readyState === 'complete') later(); else addEventListener('load', later);
  setTimeout(times, 6e4); addEventListener('pagehide', times); document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') times(); });
})();
