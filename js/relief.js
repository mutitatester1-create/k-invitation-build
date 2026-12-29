// PEARL RELIEF (views/invite/relief-*.ejs, public/css/tpl-relief.css): ornaments raised in paper, lit live by one light that follows the
// finger, the tilt of the phone and the scrolling, and wanders slowly by itself.
//   engine    one small WebGL picture. A map (public/img/relief/<id>.webp, tool/relief/cut.py) holds the slope of the paper at every point,
//             so the same few files give every colour set and every light. In the letter it is drawn see-through over the paper.
//   cover     an envelope: lining, card, pocket, flap with a romduol spray in each corner, a wax seal and a string of real little pearls
//             along the flap. The names on it are the page's own text, pressed in with a shadow that follows the same light.
//   opening   (invite.js "coveropen") the pearls slip off and bounce away, the flap turns up, the card rises out and fills the screen,
//             and its names are pressed into the paper. Skip, reduced motion, weak phones and no WebGL: a short fade.
//   letter    frame, rings, dividers and corners stay lit by the same light; only what is on the screen is drawn, and nothing when hidden.
(function () {
  "use strict";
  var B = document.body; if (!B.classList.contains("layout-relief")) return;
  var Q = new URLSearchParams(location.search), nav = navigator, android = /Android/i.test(nav.userAgent);
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, rec = Q.has("rec"), embed = B.classList.contains("embed");
  var lite = !!(nav.connection && nav.connection.saveData) || (android && ((nav.deviceMemory || 8) <= 3 || (nav.hardwareConcurrency || 8) <= 4));
  var cover = document.getElementById("cover"), main = document.querySelector("main.inv-card"); if (!main) return;
  if (cover && !cover.classList.contains("cover-relief")) cover = null;
  var all = function (r, s) { return r ? [].slice.call(r.querySelectorAll(s)) : []; };
  var css = getComputedStyle(B), V = B.dataset.rl || "", src = function (f) { return "/img/relief/" + f + ".webp" + (V ? "?v=" + V : ""); };
  var rgb = function (n) { var m = /^#?(\w\w)(\w\w)(\w\w)$/.exec(css.getPropertyValue(n).trim()) || [0, "ee", "e6", "d8"]; return [1, 2, 3].map(function (i) { return parseInt(m[i], 16) / 255; }); };
  var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); }, ease = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  // ================= words that always fit =================
  function fonts(f) { f(); addEventListener("load", f); addEventListener("resize", f); if (document.fonts) { document.fonts.ready.then(function () { setTimeout(f, 30); }); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { setTimeout(f, 30); }); } }
  function shrink(el, ok, min) { var k = 1; el.style.setProperty("--k", 1); while (k > min && !ok()) { k -= .03; el.style.setProperty("--k", k.toFixed(2)); } return k; }
  function words(root) { all(root, "*").concat(root).forEach(function (e) { [].slice.call(e.childNodes).forEach(function (t) { if (t.nodeType !== 3 || !/\S\s+\S/.test(t.data)) return; var f = document.createDocumentFragment(); t.data.split(/(\s+)/).forEach(function (w) { if (!w.trim()) return f.append(w); var b = document.createElement("span"); b.className = "w"; b.textContent = w; f.append(b); }); t.replaceWith(f); }); }); }
  function widest(n) { var g = document.createRange(); g.selectNodeContents(n); return g.getBoundingClientRect().width / (n.getBoundingClientRect().width / n.offsetWidth || 1); }
  // tall Khmer letters (ស្រី, ត្រៃ) reach above their line: lines that would touch are moved apart, by the real ink
  var mc = document.createElement("canvas").getContext("2d");
  function ink(e, end) { e = e.querySelector(end ? ".en" : ".km") || e; var x = document.createRange(); x.selectNodeContents(e); var r = [].filter.call(x.getClientRects(), function (q) { return q.width > 1; }); if (!r.length) return null;
    var c = getComputedStyle(e); mc.font = c.fontStyle + " " + c.fontWeight + " " + c.fontSize + " " + c.fontFamily; var m = mc.measureText(e.textContent.trim()); return end ? r[r.length - 1].top + m.fontBoundingBoxAscent + m.actualBoundingBoxDescent : r[0].top + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent; }
  function apart(l) { l = l.filter(function (e) { return e && e.getClientRects().length; }); l.forEach(function (e, i) { if (i) e.style.marginTop = ""; }); l.forEach(function (e, i) { if (!i) return; var a = ink(l[i - 1], true), b = ink(e), c = getComputedStyle(e), f = parseFloat(c.fontSize), d = a + 2 - b; if (a !== null && b !== null && d > 0) e.style.marginTop = ((parseFloat(c.marginTop) || 0) + d) / f + "em"; }); }

  // names on one line each, or on two lines when that keeps them clearly larger
  function names(box, ns, width, fits) {
    function run(two) { box.classList.toggle("two", two); ns.forEach(function (n) { n.style.fontSize = ""; all(n, "[style]").forEach(function (x) { x.style.fontSize = ""; }); }); return shrink(box, function () { return (!fits || fits()) && ns.every(function (n) { return widest(n) <= width() + .5; }); }, .2); }
    var one = run(false), two = one < .8 ? run(true) : 0; if (two < one * 1.12) run(false);
  }

  // ================= the light =================
  var light = { x: -.45, y: -.6, tx: -.45, ty: -.6, t: 0, hand: 0 };
  function aim(x, y) { light.tx = clamp(x, -1, 1); light.ty = clamp(y, -1, 1); light.hand = 2.2; }
  if (!reduce) {
    addEventListener("pointermove", function (e) { aim(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true });
    addEventListener("touchmove", function (e) { var t = e.touches[0]; if (t) aim(t.clientX / innerWidth * 2 - 1, t.clientY / innerHeight * 2 - 1); }, { passive: true });
    var g0 = null; // the way the phone is held at first is "straight"; nobody is asked for permission (iPhone: finger, scroll and the slow wander)
    if (!(window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission)) addEventListener("deviceorientation", function (e) { if (e.gamma == null) return; if (!g0) g0 = [e.gamma, e.beta]; g0[0] += (e.gamma - g0[0]) * .01; g0[1] += (e.beta - g0[1]) * .01; var x = (e.gamma - g0[0]) / 22, y = (e.beta - g0[1]) / 22; if (Math.abs(x) + Math.abs(y) > .06) aim(x - .15, y - .3); });
  }
  function moveLight(dt) {
    light.t += dt; light.hand -= dt;
    if (light.hand <= 0) { var a = light.t * .38 + scrollY / 420; light.tx = Math.cos(a) * .72; light.ty = Math.sin(a * .8) * .5 - .32; }
    var k = 1 - Math.exp(-dt * 3.2); light.x += (light.tx - light.x) * k; light.y += (light.ty - light.y) * k;
  }
  // a light low over the paper: a long slope shows, a flat place stays its own colour
  function dir() { var x = light.x, y = light.y, l = Math.hypot(x, y); if (l < .42) { var f = .42 / (l || .01); x *= f; y *= f; } return [x * .95, y * .95, .62]; }

  // ================= the engine =================
  var VS = "attribute vec2 a;uniform vec4 r;uniform vec2 s;uniform vec2 h;varying vec2 u;" + // r: x y w h in px, h: hinge angle's cos and sin (the flap turns about its top edge)
    "void main(){u=a;vec2 p=r.xy+a*r.zw;float z=(p.y-r.y)*h.y;p.y=r.y+(p.y-r.y)*h.x;float k=1./(1.-z/(s.y*1.9));p=vec2((p.x-s.x*.5)*k+s.x*.5,p.y*k);gl_Position=vec4(vec2(p.x/s.x*2.-1.,1.-p.y/s.y*2.)/k,0.,1./k);}";
  var FS = "precision highp float;varying vec2 u;uniform sampler2D m,g;uniform vec3 L,c;uniform vec4 r,q,e;uniform vec2 h;uniform int k;" +
    // the slope at a point of map m (planes under each other), nothing outside it
    "vec3 rd(vec2 p){if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)return vec3(0.);p.y=clamp(p.y,.002,.998)/3.;return vec3(texture2D(m,p).r*2.-1.,texture2D(m,p+vec2(0.,1./3.)).r*2.-1.,texture2D(m,p+vec2(0.,2./3.)).r);}" +
    "vec3 lit(vec3 col,vec2 n,float gloss){n+=(texture2D(g,u*r.zw/150.).rg-.5)*.10;float z=sqrt(max(.05,1.-min(.95,dot(n,n))));vec3 N=normalize(vec3(n,z)),l=normalize(L);" +
      "float d=max(0.,dot(N,l))/l.z;float dk=1.-smoothstep(.25,.7,dot(col,vec3(.3,.6,.1)));float a=d>1.?1.+(d-1.)*(.34+dk*.75):1.-(1.-d)*.62;vec3 H=normalize(l+vec3(0.,0.,1.));float sp=pow(max(0.,dot(N,H)),46.)*gloss;" +
      "vec3 shade=mix(col*col*.72,col,clamp(a,0.,1.));return shade*max(1.,a)+sp+dk*max(0.,d-1.)*.05;}" +
    "void main(){vec2 P=u*r.zw;float E=r.z;vec3 o=c;float al=1.;" +
    "if(k==0){vec3 t=rd(u);vec2 n=t.xy;float z=sqrt(max(.05,1.-min(.95,dot(n,n))));vec3 l=normalize(L);float d=max(0.,n.x*l.x+n.y*l.y+z*l.z)/l.z-1.;" + // over the letter: only the light and the shade
      "vec3 H=normalize(l+vec3(0.,0.,1.));float sp=pow(max(0.,dot(normalize(vec3(n,z)),H)),40.)*smoothstep(.05,.2,length(n));float w=clamp(d*.8+sp*.5,0.,.95),b=clamp(-d*.27,0.,.34);" +
      "if(w>b)gl_FragColor=vec4(vec3(w),w)*e.w;else gl_FragColor=vec4(c*b*.32,b)*e.w;return;}" +
    "if(k==1){" + // the flap: q = side depth, tip depth, spray size, hinge light
      "float x=abs(P.x-E*.5),tip=q.y,s=q.x;float slope=(tip-s)/(E*.5);float ln=1./sqrt(1.+slope*slope);float dd=(s+(E*.5-x)*slope-P.y)*ln;" + // distance to the slanted edge
      "dd=min(dd,tip-E*.022-P.y);if(dd<0.)discard;al=smoothstep(0.,1.5,dd);" + // the tip is a little blunt
      "vec2 p=vec2(E*.5-x,P.y)-E*.028;vec3 t=rd(p/q.z);vec2 n=t.xy;if(P.x>E*.5)n.x=-n.x;" + // one spray, mirrored on the right
      "vec2 en=vec2((P.x>E*.5?1.:-1.)*slope*ln,ln);float gr=dd-E*.052;n+=en*exp(-dd/(E*.006))*.55+en*exp(-pow(gr/(E*.0032),2.))*sign(gr)*.42;" + // the cut edge and a pressed line inside it
      "n.y+=h.y*.3;o=lit(c,n,.10)*(1.-.12*h.y);}" +
    "if(k==2){" + // the pocket: q = side depth, tip depth, spray size, corner fold length
      "float x=abs(P.x-E*.5),slope=(q.y-q.x)/(E*.5),ln=1./sqrt(1.+slope*slope);float dd=(P.y-(q.x+(E*.5-x)*slope))*ln;if(dd<0.)discard;al=smoothstep(0.,1.5,dd);" +
      "vec2 en=vec2((P.x>E*.5?1.:-1.)*slope*ln,ln);vec2 n=-en*exp(-dd/(E*.006))*.5;" +
      "float s2=(r.w-q.w)/(E*.5);float l2=1./sqrt(1.+s2*s2);float fd=(P.y-(q.w+x*s2))*l2;vec2 fn=vec2((P.x>E*.5?-1.:1.)*s2*l2,l2);" + // the bottom flap's fold, from the middle to the corners
      "n+=-fn*exp(-abs(fd)/(E*.005))*step(0.,fd)*.6;float sh=1.-.16*exp(fd/(E*.03))*step(fd,0.);" +
      "vec2 p=vec2(E*.5-x,r.w-P.y)-E*.03;vec3 t=rd(p/q.z);n+=vec2(P.x>E*.5?-t.x:t.x,-t.y);" +
      "o=lit(c,n,.10)*sh;if(e.x>0.){float f1=(q.x+E*.02+(E*.5-x)*slope-P.y)*ln+E*.03;o*=1.-.3*e.x*smoothstep(-E*.01,E*.045,f1);}}" +
    "if(k==3){vec3 t=rd(fract(P/(E*.34)));o=lit(c,t.xy*.75,.12)*mix(.80,1.,smoothstep(0.,E*.5,P.y));}" + // the lining
    "if(k==4){vec3 t=rd(u);vec2 n=t.xy;float b=min(min(P.x,r.z-P.x),min(P.y,r.w-P.y));vec2 en=b==P.x?vec2(-1.,0.):b==r.z-P.x?vec2(1.,0.):b==P.y?vec2(0.,-1.):vec2(0.,1.);n+=en*exp(-b/(E*.004))*.5*q.x;o=lit(c,n,.08);al=q.y;}" + // the card
    "if(k==5){vec3 t=rd(u);al=smoothstep(.35,.65,t.z);if(al<.01)discard;o=lit(c,t.xy*1.05,.55);}" + // the wax
    "if(k==6){vec2 p=abs(u-.5)*r.zw-r.zw*.5+q.x;float d=length(max(p,0.))+min(max(p.x,p.y),0.);al=(1.-smoothstep(-q.x,q.x*.2,d))*q.y;o=c*0.;}" + // a soft shadow
    "if(k==7){vec2 p=u-.5;float d=length(p)*2.;al=(1.-smoothstep(.62,1.,d))*q.y;o=vec3(.0);}" + // a round shadow
    "if(k==8){o=lit(c,vec2(0.),.05);}" +
    "gl_FragColor=vec4(o*al*e.w,al*e.w);}";
  var PV = "attribute vec3 a;uniform vec2 s;uniform float d;varying float q;void main(){gl_Position=vec4(a.x/s.x*2.-1.,1.-a.y/s.y*2.,0.,1.);gl_PointSize=a.z;q=d;}";
  var PF = "precision highp float;uniform vec3 L,c;uniform float sh;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);" +
    "if(sh>0.){float a=(1.-smoothstep(.2,1.,sqrt(d)))*sh;gl_FragColor=vec4(0.,0.,0.,a);return;}" +
    "if(d>1.)discard;vec3 n=vec3(p,sqrt(1.-d)),l=normalize(L);float a=1.-smoothstep(.86,1.,d);float df=max(0.,dot(n,l));vec3 h=normalize(l+vec3(0.,0.,1.));float sp=pow(max(0.,dot(n,h)),70.);" +
    "float rim=pow(1.-n.z,2.2);vec3 nac=mix(vec3(1.,.93,.92),vec3(.92,.97,1.),n.x*.5+.5);vec3 o=mix(c*.56,mix(c,vec3(1.),.35),smoothstep(-.1,1.05,df+.22))*nac+rim*.16*smoothstep(.0,-.8,dot(n,l))+sp*.95;gl_FragColor=vec4(o*a,a);}";

  function Engine(canvas) {
    var gl; try { gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: "low-power" }); } catch (e) {}
    if (!gl) return null;
    function prog(v, f) {
      var p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader"); gl.attachShader(p, s); });
      gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("link"); var c = {};
      return { p: p, u: function (n) { return n in c ? c[n] : (c[n] = gl.getUniformLocation(p, n)); } };
    }
    var A, P; try { A = prog(VS, FS); P = prog(PV, PF); } catch (e) { if (!gl.isContextLost()) console.warn("relief", e.message); return null; }
    var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); var dots = gl.createBuffer();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enableVertexAttribArray(0);
    var tex = {}, S = { gl: gl, w: 0, h: 0, dead: false, tex: tex };
    function put(t, img, rep) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, rep || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, rep || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); img(t); }
    // the grain of the paper, made here
    (function () { var n = 128, h = new Float32Array(n * n), i, x, y, d = new Uint8Array(n * n * 4), sd = 7; function rnd() { sd = (sd * 16807) % 2147483647; return sd / 2147483647; } for (i = 0; i < n * n; i++) h[i] = rnd(); for (var k = 0; k < 2; k++) { var o = h.slice(); for (y = 0; y < n; y++) for (x = 0; x < n; x++) h[y * n + x] = (o[y * n + x] * 2 + o[y * n + (x + 1) % n] + o[y * n + (x + n - 1) % n] + o[((y + 1) % n) * n + x] + o[((y + n - 1) % n) * n + x]) / 6; }
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) { i = (y * n + x) * 4; d[i] = clamp(128 + (h[y * n + (x + n - 1) % n] - h[y * n + (x + 1) % n]) * 420, 0, 255); d[i + 1] = clamp(128 + (h[((y + n - 1) % n) * n + x] - h[((y + 1) % n) * n + x]) * 420, 0, 255); d[i + 3] = 255; }
      tex.grain = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); put(tex.grain, function () { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); }, gl.REPEAT); gl.activeTexture(gl.TEXTURE0); })();
    var limit = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    S.load = function (id) { if (S["_" + id]) return S["_" + id]; return S["_" + id] = new Promise(function (ok, no) { var i = new Image(); i.onload = function () { if (S.dead || Math.max(i.naturalWidth, i.naturalHeight) > limit) return no(new Error("size")); var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); put(t, function () { gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, i); }); tex[id] = t; ok(i.naturalWidth / (i.naturalHeight / 3)); }; i.onerror = no; i.src = src(id); }); };
    S.size = function (w, h) { if (canvas.width !== w) canvas.width = w; if (canvas.height !== h) canvas.height = h; S.w = w; S.h = h; gl.viewport(0, 0, w, h); };
    S.clear = function () { gl.viewport(0, 0, S.w, S.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
    // one piece: kind, map, [x y w h], colour, four numbers, hinge [cos sin], extra [.. .. .. opacity]
    S.draw = function (k, id, r, c, q, h, e) {
      if (id && !tex[id]) return; gl.useProgram(A.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[id] || tex.grain); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.grain); gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(A.u("m"), 0); gl.uniform1i(A.u("g"), 1); gl.uniform1i(A.u("k"), k); gl.uniform2f(A.u("s"), S.w, S.h); gl.uniform4fv(A.u("r"), r); gl.uniform3fv(A.u("c"), c); gl.uniform4fv(A.u("q"), q || [0, 0, 0, 0]); gl.uniform2fv(A.u("h"), h || [1, 0]); gl.uniform4fv(A.u("e"), e || [0, 0, 0, 1]);
      gl.uniform3fv(A.u("L"), S.L || dir()); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    S.pearls = function (list, c, shadow) { // list: x, y, size in px
      if (!list.length) return; gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, dots); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.uniform2f(P.u("s"), S.w, S.h); gl.uniform3fv(P.u("L"), dir()); gl.uniform3fv(P.u("c"), c); gl.uniform1f(P.u("sh"), shadow || 0); gl.drawArrays(gl.POINTS, 0, list.length / 3);
    };
    S.end = function () { if (S.dead) return; S.dead = true; var x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); };
    canvas.addEventListener("webglcontextlost", function () { S.dead = true; });
    return S;
  }

  // the text pressed into the paper: its two edges follow the light (only on the few words that show it)
  function press(els) { var d = dir(), x = -d[0] * 1.5, y = -d[1] * 1.5, v = (x).toFixed(2) + "px " + (y).toFixed(2) + "px", w = (-x).toFixed(2) + "px " + (-y).toFixed(2) + "px"; els.forEach(function (e) { e.style.setProperty("--p1", w); e.style.setProperty("--p2", v); }); }

  // ================= the letter's reliefs =================
  var letter = (function () {
    var cv = document.createElement("canvas"), E = null, items = [], raf = 0, last = 0, seen = [], started = false, dpr = Math.min(devicePixelRatio || 1, android ? 1.6 : 2), shade = rgb("--ink"), sheet = rgb("--rl-paper"), wx = rgb("--rl-wax"), hn = all(main, ".hero h1.names, .hero .rl-hl");
    function item(el) { return { el: el, id: el.dataset.map, turn: +el.dataset.turn || 0, g: null, on: false }; }
    function paint(it) {
      var w = Math.round(it.el.clientWidth * dpr), h = Math.round(it.el.clientHeight * dpr); if (!w || !h || !E.tex[it.id]) return;
      if (!it.cv) { it.cv = document.createElement("canvas"); it.g = it.cv.getContext("2d"); it.el.append(it.cv); }
      if (it.cv.width !== w || it.cv.height !== h) { it.cv.width = w; it.cv.height = h; }
      E.size(w, h); E.clear(); var d = dir(); E.L = it.turn === 180 ? [-d[0], -d[1], d[2]] : it.turn === 1 ? [-d[0], d[1], d[2]] : d; if (it.id === "oval") E.draw(4, it.id, [0, 0, w, h], sheet, [0, 1, 0, 0]); else if (it.id === "seal") E.draw(5, it.id, [0, 0, w, h], wx); else E.draw(0, it.id, [0, 0, w, h], shade); E.L = null;
      it.g.clearRect(0, 0, w, h); it.g.drawImage(cv, 0, 0); if (!it.ok) { it.ok = true; it.el.classList.add("rl-lit"); }
    }
    function frame(t) {
      raf = 0; if (!E || E.dead || document.hidden) return; raf = requestAnimationFrame(frame); if (t - last < 31) return; var dt = Math.min(.1, (t - last) / 1000 || .03); last = t;
      if (!(cover && !B.classList.contains("opened"))) moveLight(dt);
      var hero = false; seen.forEach(function (it) { paint(it); if (it.id === "oval") hero = true; }); if (hero && hn.length) press(hn);
    }
    function go() { if (!raf && E && !E.dead && !document.hidden && !reduce && !lite && !rec) raf = requestAnimationFrame(frame); }
    return {
      start: function () {
        if (started) return; started = true; E = lite ? null : Engine(cv); if (!E) return B.classList.add("rl-still");
        items = all(main, ".rl-r[data-map]").map(item); if (!items.length) return;
        var io = new IntersectionObserver(function (es) { es.forEach(function (x) { var it = items.filter(function (i) { return i.el === x.target; })[0]; if (!it) return; it.on = x.isIntersecting; if (it.on) E.load(it.id).then(function () { paint(it); if (seen.indexOf(it) < 0 && it.on) seen.push(it); go(); }, function () {}); else seen = seen.filter(function (s) { return s !== it; }); }); }, { rootMargin: "120px 0px" });
        items.forEach(function (i) { io.observe(i.el); }); document.addEventListener("visibilitychange", go);
        addEventListener("resize", function () { if (!raf) seen.forEach(paint); });
      }
    };
  })();

  // ================= the letter's paper =================
  function piece(c, map) { var i = document.createElement("i"); i.className = "rl-r " + c; i.dataset.map = map; i.setAttribute("aria-hidden", "true"); return i; }
  all(main, "img.deco-div").forEach(function (d) { if (!/\/img\/relief\/divider/.test(d.src) || d.closest(".hero")) return; var b = document.createElement("div"); b.className = "rl-dv deco-div"; b.append(piece("rl-dr", "divider")); d.replaceWith(b); }); // the template's own divider is lit too (a chosen one stays as it is)
  all(main, ":scope>section:not(.hero)").filter(function (s) { return s.offsetHeight; }).forEach(function (s, i) { if (i % 2) s.classList.add("rl-sheet"); });
  var th = main.querySelector("section.thanks .t-names"); if (th) { var sb = document.createElement("div"); sb.className = "rl-end"; sb.append(piece("rl-ws", "seal")); th.after(sb); } // the wax seal closes the letter

  // the first page: headline, names and date as large as the oval allows
  var W = main.querySelector(".rl-in"), ns = all(W, ".names .n");
  ns.forEach(words); if (W) fonts(function () { var h = W.querySelector("h1.names"), l = all(h || W, ".n,.amp"); if (h) { apart(l); names(h, ns, function () { return h.clientWidth; }, function () { return W.scrollHeight <= W.clientHeight + 1; }); apart(l); } all(main, ".rl-one figcaption").forEach(function (f) { apart([].slice.call(f.children)); }); });

  // ================= the cover =================
  if (!cover) { letter.start(); return; }
  try { history.scrollRestoration = "manual"; } catch (e) {} scrollTo(0, 0);
  var C = cover.classList, env = cover.querySelector(".rl-env"), glc = cover.querySelector("canvas"), wr = cover.querySelector(".rl-write"), cn = all(wr, ".c-names>span"), G = cover.querySelector(".rl-tag"), gs = G.querySelector("strong");
  words(gs); cn.forEach(words);
  function geo() { var H = env.clientHeight, E = env.clientWidth; return { H: H, E: E, x: env.offsetLeft, tip: Math.min(E * 1.22, H * .58), side: Math.min(E * .5, H * .275), R: E * .125 }; }
  fonts(function () {
    var on = function () { // the flap gets narrower toward its tip: every line must stay on it
      var g = geo(), top = env.getBoundingClientRect(), mid = top.left + g.E / 2; if (wr.scrollHeight > wr.clientHeight + 1) return false;
      return cn.every(function (n) { var a = document.createRange(); a.selectNodeContents(n); return [].every.call(a.getClientRects(), function (r) { var y = r.bottom - top.top - r.height * .22, half = y <= g.side ? g.E * .5 : g.E * .5 * (g.tip - y) / (g.tip - g.side); return Math.max(mid - r.left, r.right - mid) <= half - g.E * .06; }); }); };
    var W2 = function () { return wr.clientWidth; }, px = function () { return parseFloat(getComputedStyle(cn[0]).fontSize); };
    C.remove("rl-high", "rl-khmer"); var cl = all(wr, ".c-names>*"); apart(cl); names(wr, cn, W2, on); apart(cl);
    if (px() < geo().E * .075) { C.add("rl-high"); apart(cl); names(wr, cn, W2, on); apart(cl); } // long names start higher, where the flap is wide
    if (px() < 14 && wr.querySelector(".km+.en")) { C.add("rl-khmer"); apart(cl); names(wr, cn, W2, on); apart(cl); } // two languages that cannot be read there: the first one here, both in the letter
    gs.style.fontSize = ""; var fs = parseFloat(getComputedStyle(gs).fontSize), n = 0;
    while (n++ < 30 && fs > 10 && (G.scrollHeight > G.clientHeight + 1 || all(gs, ".w").some(function (w) { return w.offsetWidth > gs.clientWidth + .5; }))) { fs *= .95; gs.style.fontSize = fs + "px"; }
  });

  var eng = lite ? null : Engine(glc); if (!eng) B.classList.add("rl-still"); var plaque = cover.querySelector(".rl-tag .rl-r"); var ready = false, raf = 0, last = 0, T0 = 0, open = false, over = false, dpr = 1, pearls = [], paper = rgb("--rl-paper"), body = rgb("--rl-env"), lin = rgb("--rl-lining"), wax = rgb("--rl-wax"), pc = rgb("--rl-pearl"), pressed = all(cover, ".c-names, .c-headline, .c-date");
  // the string of pearls along the flap's edge
  function string() {
    var g = geo(), a = [], d = g.E * .0265, i, len = Math.hypot(g.E / 2, g.tip - g.side), n = Math.floor((len - g.R * .9) / (d * 1.06)), m = Math.floor(g.side / (d * 1.06));
    for (i = 0; i <= n; i++) { var f = i * d * 1.06 / len, x = f * g.E / 2, y = g.side + f * (g.tip - g.side); a.push([x, y], [g.E - x, y]); }
    pearls = a.map(function (p, i) { return { x: p[0], y: p[1], d: d * (.94 + .1 * ((i * 7) % 5) / 5), vx: 0, vy: 0, go: -1, k: i >> 1, side: i % 2 ? 1 : -1 }; });
  }
  function size() { var g = geo(); dpr = Math.min(devicePixelRatio || 1, android ? 1.75 : 2); var w = cover.clientWidth; glc.style.width = w + "px"; glc.style.height = g.H + "px"; eng.size(Math.round(w * dpr), Math.round(g.H * dpr)); if (!open) string(); }
  // the first page's card, where the rising card has to end
  function goal() { var c = main.querySelector(".rl-card"); if (!c) return null; var r = c.getBoundingClientRect(); return r.width ? [r.left, r.top, r.width, r.height] : null; }
  var OP = { pearls: .1, flap: .75, rise: 1.75, fill: 2.75, end: 4.15 };
  function scene(t) { // t: seconds since Open (negative: closed)
    var g = geo(), D = dpr, X = g.x, E = g.E, H = g.H, w = cover.clientWidth, px = function (a) { return a.map(function (v) { return v * D; }); }; eng.clear();
    var th = t < 0 ? 0 : ease((t - OP.flap) / 1.15) * 1.72, cs = Math.cos(th), sn = Math.sin(th), rise = t < 0 ? 0 : ease((t - OP.rise) / 1.15), fill = t < 0 ? 0 : ease((t - OP.fill) / 1.25), down = fill;
    var dy = down * H * 1.02;
    if (w > E + 2) eng.draw(3, "lining", px([0, 0, w, H]), body.map(function (v) { return v * .9; }), null, null, [0, 0, 0, 1]);
    if (w > E + 2) eng.draw(6, null, px([X - E * .06, dy - E * .04, E * 1.12, H + E * .1]), [0, 0, 0], [E * .07 * D, .34, 0, 0]);
    if (fill < 1) eng.draw(3, "lining", px([X, dy, E, H]), lin); // the inside of the envelope
    // the card
    var cw = E * .92, ch = cw / .5625, a = [X + (E - cw) / 2, g.side + E * .16 - rise * (g.side + E * .16 - H * .02), cw, ch], b = open && goal() || a;
    if (t >= 0) {
      if (fill > 0 && w > b[2] + 2) eng.draw(8, null, px([0, 0, w, H]), paper, null, null, [0, 0, 0, fill]);
      var c = a.map(function (v, i) { return v + (b[i] - v) * fill; });
      if (fill < 1) eng.draw(6, null, px([c[0] - E * .04, c[1] - E * .03, c[2] + E * .08, c[3] + E * .08]), [0, 0, 0], [E * .05 * D, .3 * (1 - fill), 0, 0]);
      if (c[1] + c[3] < H && fill > .3) eng.draw(8, null, px([0, c[1] + c[3] - 1, w, H]), paper, null, null, [0, 0, 0, ease((fill - .3) / .5)]);
      eng.draw(4, "oval", px(c), paper, [1 - fill, 1, 0, 0]);
    }
    // the pocket, and the shadow of the flap on it
    if (fill < 1) eng.draw(2, "spray", px([X, dy, E, H]), body, px([g.side - E * .02, g.tip - E * .05, E * .4, g.tip - E * .22]), null, [cs > 0 ? cs : 0, 0, 0, 1]);
    // the flap with its seal and pearls
    if (cs > .02) {
      eng.draw(1, "spray", px([X, 0, E, g.tip + 4]), body, px([g.side, g.tip, E * .44, 0]), [cs, sn]);
    }
    // the raised label with the guest's name
    if (t < .4) { var pr = plaque.getBoundingClientRect(); eng.draw(0, "plaque", px([pr.left, pr.top, pr.width, pr.height]), [.2, .12, .08], null, null, [0, 0, 0, t < 0 ? 1 : 1 - t / .4]); }
    var ps = [], sh = [];
    pearls.forEach(function (p) { if (p.gone) return; var x = p.x, y = p.y; if (p.go < 0 && sn > 0) { var kk = 1 / (1 - y * sn / (H * 1.9)); x = (x - E / 2) * kk + E / 2; y = y * cs * kk; } ps.push((X + x) * D, y * D, p.d * D); sh.push((X + x + p.d * .16) * D, (y + p.d * .3) * D, p.d * 1.5 * D); });
    eng.pearls(sh, pc, .34); eng.pearls(ps, pc, 0);
    if (cs > .02) {
      var sy = g.tip - E * .06, k = 1 / (1 - sy * sn / (H * 1.9)), yy = sy * cs * k, R = g.R * k; // the seal turns with the flap
      eng.draw(7, null, px([w / 2 - R * 1.12, yy - R * cs * 1.02, R * 2.3, R * 2.36 * cs]), [0, 0, 0], [0, .34, 0, 0]);
      eng.draw(5, "seal", px([w / 2 - R, yy - R * cs, R * 2, R * 2 * cs]), wax);
    }
  }
  function fall(t, dt) { // from the seal outward the pearls slip off, roll down the paper, bounce once or twice on the bottom edge
    var g = geo(), n = pearls.length / 2;
    pearls.forEach(function (p) {
      if (p.gone) return; if (p.go < 0) { if (t < OP.pearls + (n - p.k) / n * .85) return; p.go = t; p.vx = p.side * (20 + (p.k * 37 % 50)) * (g.E / 390); p.vy = -40 * (g.E / 390); }
      p.vy += 1500 * (g.H / 844) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > g.H - p.d * .5 && p.vy > 0 && !(p.b > 1)) { p.b = (p.b || 0) + 1; p.y = g.H - p.d * .5; p.vy *= -(.34 + (p.k % 4) * .05); p.vx *= 1.4; }
      if (p.y > g.H + p.d) p.gone = true;
    });
  }
  function frame(now) {
    raf = 0; if (over || !eng || eng.dead) return; raf = requestAnimationFrame(frame); if (document.hidden) { last = now; return; }
    if (!open && now - last < 31) return; var dt = Math.min(.05, (now - last) / 1000 || .016); last = now; moveLight(dt);
    var t = -1; if (open) { T0 = T0 || now; t = (now - T0) / 1000; fall(t, dt); }
    scene(t); if (!open) press(pressed);
  }
  if (eng) Promise.all(["spray", "seal", "lining", "oval", "plaque"].map(eng.load)).then(function () {
    if (over) return; size(); ready = true; addEventListener("resize", function () { if (ready && !over) { size(); if (!raf) scene(-1); } }); if (document.fonts) document.fonts.ready.then(function () { if (!over) size(); });
    scene(open ? 0 : -1); press(pressed); C.add("rl-live"); if (!reduce && !rec) raf = requestAnimationFrame(frame);
  }).catch(function () { C.add("rl-flat"); }); else C.add("rl-flat");

  cover.addEventListener("coveropen", function (e) {
    e.preventDefault(); if (open) return; var show = e.detail, T = [], shown = false; scrollTo(0, 0); letter.start();
    function at(ms, f) { T.push(setTimeout(f, ms)); }
    function page() { if (shown) return; shown = true; show(); }
    function done() { if (over) return; over = true; T.forEach(clearTimeout); cancelAnimationFrame(raf); C.add("v2", "rl-gone"); setTimeout(function () { if (eng) eng.end(); cover.remove(); }, 480); }
    function calm() { if (over) return; page(); done(); }
    cover.querySelector(".cv-skip").addEventListener("click", function (x) { x.stopPropagation(); calm(); });
    C.add("v1"); if (reduce || !ready || eng.dead) return at(260, calm);
    open = true; if (!raf) raf = requestAnimationFrame(frame);
    at(OP.end * 1000, function () { B.classList.add("rl-wait"); page(); done(); setTimeout(function () { B.classList.add("rl-pressed"); B.classList.remove("rl-wait"); }, 260); }); // the names are pressed in once the card lies still
    eng.gl.canvas.addEventListener("webglcontextlost", calm);
  });
})();
