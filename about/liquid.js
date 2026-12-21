/* ═══════════════════════════════════════════════════════════════════
   SECTION PAGES — liquid glowing text on headings and main text

   A port of how niceunderground.xyz/about renders its statements:
   1. the HTML text stays in the page (selectable, read by screen
      readers) but is made transparent;
   2. every frame that something moved, each visible line is painted
      onto a 2D canvas at the exact spot and font the browser laid it
      out in, clipped to its reveal mask, and nudged by a small
      per-line depth parallax that follows the pointer;
   3. that canvas goes through a WebGL "lens" pass: a rippling radial
      displacement that is zero in the middle and grows toward the
      edges, a soft bulge around the pointer, and three samples along
      the same displacement (x1.00 / x1.12 / x1.24) for red, green and
      blue, so colour fringes appear only where the text is warped;
      moving the pointer quickly "stirs" it harder and faster;
   4. then bloom (UnrealBloom: bright pass, five blurred mips),
      a tilt-shift blur toward the top and bottom, and fine grain.
   On arrival a shock wave ripples out from the centre.
   Plain WebGL, no libraries. Without WebGL the text simply shows.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var mm = function (q) { return window.matchMedia && window.matchMedia(q).matches; };
  var reduce = mm('(prefers-reduced-motion: reduce)');
  var coarse = mm('(pointer: coarse)');
  var DPR = Math.min(window.devicePixelRatio || 1, coarse ? 1 : 1.5);

  // one instance per page: { page, lines (selector inside the panel), letters (About's opening) }
  function mount(cfg) {
  var page = document.getElementById(cfg.page);
  if (!page) return;
  var scroller = page.querySelector('.asp-right');
  var root = scroller;
  if (!scroller) return;
  var LINES = cfg.lines;
  var DEPTH = [2.1, 2.7, 1.75, 2.4];          // per-line depth, as in the original

  var cv = document.createElement('canvas');
  cv.className = 'ab-gl';
  cv.setAttribute('aria-hidden', 'true');
  var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
  if (!gl) return;
  var txt = document.createElement('canvas');
  var ctx = txt.getContext('2d');

  /* ───────── shaders ───────── */
  var VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  var HEAD = 'precision highp float;varying vec2 v;';

  // the lens: niceunderground's displacement, line for line
  var LENS = HEAD +
    'uniform sampler2D t;uniform vec2 res,mouse;uniform float pull,wave,waveAmp,edge,stir,phase;' +
    'void main(){' +
    ' float l=res.x/res.y;vec2 c=(v-.5)*vec2(l,1.);float d=max(length(c),1e-4);vec2 f=c/d;' +
    ' float pp=pull*d*exp(-6.*d*d);' +                                   // pinch toward the centre
    ' float g=(d-wave)/.11;float y=g*exp(-g*g)*waveAmp;' +                // expanding ring
    ' float b=length(v-.5)*2.;float A=smoothstep(stir*-.2+.6,1.6,b);' + // only toward the edges
    ' float th=atan(c.y,c.x);' +
    ' float T=(sin(th*7.+phase*.35)*sin(b*12.-phase*.6)*.5+sin(th*3.-phase*.21+b*5.)*.35)*(stir*.8+1.)+1.;' + // flowing ripple
    ' vec2 cm=c-mouse;float w=exp(-5.*dot(cm,cm));' +
    ' float C=A*A*(edge+stir*.05)*T*(w*stir*1.6+1.)*min(l,1.);' +
    ' vec2 M=cm*exp(-9.*dot(cm,cm))*(stir*.12+.03);' +                     // bulge under the pointer
    ' vec2 E=(f*(y-pp-C)-M)/vec2(l,1.);' +
    ' vec4 D=texture2D(t,clamp(v+E,0.,1.));vec4 I=texture2D(t,clamp(v+E*1.12,0.,1.));vec4 H=texture2D(t,clamp(v+E*1.24,0.,1.));' +
    ' gl_FragColor=vec4(D.r,I.g,H.b,I.a);}';

  // bloom bright pass (luminance threshold .2)
  var BRIGHT = HEAD + 'uniform sampler2D t;uniform vec2 px;' +
    'void main(){vec4 c=(texture2D(t,v+px*vec2(-.5,-.5))+texture2D(t,v+px*vec2(.5,-.5))+texture2D(t,v+px*vec2(-.5,.5))+texture2D(t,v+px*vec2(.5,.5)))*.25;' +
    ' float l=dot(c.rgb,vec3(.2126,.7152,.0722));gl_FragColor=c*smoothstep(.2,.21,l);}';

  // separable gaussian, sigma = radius (as UnrealBloom's kernels)
  var BLUR = HEAD + 'uniform sampler2D t;uniform vec2 dir;uniform float r;' +
    'float gs(float x){return exp(-.5*x*x/(r*r));}' +
    'void main(){vec4 s=texture2D(t,v);float ws=1.;' +
    ' for(int i=1;i<12;i++){float fi=float(i);if(fi>=r)break;float w=gs(fi);' +
    '  s+=(texture2D(t,v+dir*fi)+texture2D(t,v-dir*fi))*w;ws+=2.*w;}' +
    ' gl_FragColor=s/ws;}';

  // composite: tilt-shift, bloom, grain
  var COMP = HEAD +
    'uniform sampler2D L,S,b0,b1,b2,b3,b4;uniform float seed,tilt,strength;' +
    'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}' +
    'void main(){' +
    ' vec4 base=texture2D(L,v);' +
    ' float m=smoothstep(.42,.5,abs(v.y-.5))*tilt;base=mix(base,texture2D(S,v),smoothstep(0.,.6,m));' +
    ' vec3 bl=strength*(.44*texture2D(b0,v).rgb+.52*texture2D(b1,v).rgb+.6*texture2D(b2,v).rgb+.68*texture2D(b3,v).rgb+.76*texture2D(b4,v).rgb);' +
    ' vec3 lw=vec3(.2126,.7152,.0722);' +
    ' vec3 rgb=base.rgb+bl;float a=max(base.a,clamp(dot(bl,lw),0.,1.));' +
    ' float n=h(floor(gl_FragCoord.xy)*.0731+seed*91.7)-.5;' +
    ' rgb+=(n*.035*((1.-clamp(dot(rgb,lw),0.,1.))*.6+.4)+n/255.)*a;' +
    ' rgb=max(rgb,0.);a=clamp(max(a,max(rgb.r,max(rgb.g,rgb.b))),0.,1.);' +
    ' gl_FragColor=vec4(min(rgb,vec3(a)),a);}';

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  var vs;
  function program(fs) {
    var p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    p.u = {};
    return p;
  }
  var P = {};
  try {
    vs = shader(gl.VERTEX_SHADER, VS);
    P.lens = program(LENS); P.bright = program(BRIGHT); P.blur = program(BLUR); P.comp = program(COMP);
  } catch (e) { return; }                                    // no effect: the HTML text stays visible

  var quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.disable(gl.BLEND);

  function texture() {
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function target(w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    var t = texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    var f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t: t, f: f, w: w, h: h };
  }
  function drop(rt) { if (rt) { gl.deleteTexture(rt.t); gl.deleteFramebuffer(rt.f); } }

  var textTex = texture();
  var RT = null;                                             // render targets, rebuilt on resize
  var W = 0, H = 0;

  function u(p, name) { return name in p.u ? p.u[name] : (p.u[name] = gl.getUniformLocation(p, name)); }
  function pass(p, out, vals, texs) {
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null);
    gl.viewport(0, 0, out ? out.w : W, out ? out.h : H);
    var unit = 0;
    for (var k in texs) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texs[k]);
      gl.uniform1i(u(p, k), unit++);
    }
    for (var n in vals) {
      var x = vals[n], loc = u(p, n);
      if (typeof x === 'number') gl.uniform1f(loc, x); else gl.uniform2f(loc, x[0], x[1]);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function resize() {
    var w = scroller.offsetWidth, h = scroller.offsetHeight;
    cv.style.left = scroller.offsetLeft + 'px';
    cv.style.top = scroller.offsetTop + 'px';
    cv.style.width = w + 'px';
    cv.style.height = h + 'px';
    var nw = Math.max(2, Math.round(w * DPR)), nh = Math.max(2, Math.round(h * DPR));
    if (nw === W && nh === H && RT) return;
    W = cv.width = txt.width = nw;
    H = cv.height = txt.height = nh;
    if (RT) Object.keys(RT).forEach(function (k) { [].concat(RT[k]).forEach(drop); });
    var hw = W / 2, hh = H / 2;
    RT = { lens: target(W, H), sA: target(hw, hh), sB: target(hw, hh), bright: target(hw, hh), mh: [], mv: [] };
    for (var i = 0; i < 5; i++) {
      var s = Math.pow(2, i + 2);                            // 1/4 … 1/64
      RT.mh.push(target(W / s, H / s)); RT.mv.push(target(W / s, H / s));
    }
    dirty(400);
  }

  /* ───────── state ───────── */
  var lens = { pull: 0, wave: 0, waveAmp: 0, edge: 0.1, stir: 0, phase: 0, mx: 0, my: 0 };
  var EDGE = 0.025;                                         // softer than the original: our text runs close to the edges
  var ptr = { impulse: 0, x: 0, y: 0, lx: 0, ly: 0, lt: 0, tx: 0, ty: 0, px: 0, py: 0 };
  var dirtyUntil = 0, shocking = false;
  function dirty(ms) { dirtyUntil = Math.max(dirtyUntil, performance.now() + (ms || 0)); }

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var now = performance.now();
    var sp = Math.hypot(e.clientX - ptr.lx, e.clientY - ptr.ly) / Math.max(1, now - ptr.lt);
    ptr.lx = e.clientX; ptr.ly = e.clientY; ptr.lt = now;
    ptr.impulse = Math.min(1, Math.max(ptr.impulse, sp / 2.5));
    var r = cv.getBoundingClientRect();
    if (!r.width) return;
    ptr.x = ((e.clientX - r.left) / r.width - 0.5) * (r.width / r.height);
    ptr.y = 0.5 - (e.clientY - r.top) / r.height;           // gl space, y up
    ptr.tx = e.clientX / window.innerWidth * 2 - 1;          // parallax target
    ptr.ty = e.clientY / window.innerHeight * 2 - 1;
    dirty(1200);
  }, { passive: true });
  page.addEventListener('scroll', function () { dirty(1400); }, { passive: true, capture: true });   // any panel; masks keep sliding after the scroll stops
  window.addEventListener('resize', function () { resize(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { dirty(400); });
  new MutationObserver(function () { dirty(1600); }).observe(root, { subtree: true, attributes: true, attributeFilter: ['class'], characterData: true, childList: true });
  root.addEventListener('pointerover', function () { dirty(700); });   // hover colours ease in
  root.addEventListener('pointerout', function () { dirty(700); });
  root.addEventListener('click', function () { dirty(1800); });         // panels open and slide

  /* tiny tween runner for the arrival shock wave */
  var tweens = [];
  var EASE = {
    in2: function (t) { return t * t; },
    out2: function (t) { return 1 - (1 - t) * (1 - t); },
    inOut2: function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
    expo: function (t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }
  };
  function tween(key, from, to, at, dur, ease) { tweens.push({ k: key, a: from, b: to, at: at, d: dur, e: EASE[ease] }); }
  function shock() {
    if (reduce) return;
    var t0 = performance.now() / 1000 + 0.35;                // once the panel has slid in
    tweens = [];
    shocking = true;
    lens.pull = lens.wave = lens.waveAmp = 0; lens.edge = 0;
    tween('pull', 0, 0.09, t0, 0.55, 'in2');                 // inhale
    tween('pull', 0.09, 0, t0 + 0.55, 0.25, 'expo');         // release
    tween('wave', 0, 1.5, t0 + 0.55, 2.6, 'out2');           // ring travels out
    tween('waveAmp', 0.06, 0, t0 + 0.55, 2.6, 'in2');
    tween('edge', 0, 0.08, t0 + 0.7, 0.8, 'out2');           // edges swell, then settle
    tween('edge', 0.08, EDGE, t0 + 1.5, 2.2, 'inOut2');
  }
  function runTweens(now) {
    if (!tweens.length) { shocking = false; return; }
    var done = true;
    // later tweens on the same key win once they have started
    tweens.forEach(function (tw) {
      if (now < tw.at) { done = false; return; }
      var p = Math.min(1, (now - tw.at) / tw.d);
      lens[tw.k] = tw.a + (tw.b - tw.a) * tw.e(p);
      if (p < 1) done = false;
    });
    if (done) { tweens = []; shocking = false; }
  }

  /* ───────── paint the text where the browser put it ───────── */
  var range = document.createRange();
  var view = { t: 0, b: 0 };
  // canvas only takes the keyword widths: pick the nearest one
  var STR = [[50, 'ultra-condensed'], [62.5, 'extra-condensed'], [75, 'condensed'], [87.5, 'semi-condensed'], [100, 'normal'], [112.5, 'semi-expanded'], [125, 'expanded'], [150, 'extra-expanded'], [200, 'ultra-expanded']];
  function stretchOf(cs) {
    var v = parseFloat(cs.fontStretch) || 100, best = STR[4];
    STR.forEach(function (s) { if (Math.abs(s[0] - v) < Math.abs(best[0] - v)) best = s; });
    return best[1];
  }
  function fontOf(cs, sc) { return cs.fontStyle + ' ' + cs.fontWeight + ' ' + (parseFloat(cs.fontSize) * (sc || 1)) + 'px ' + cs.fontFamily; }
  function caseOf(cs, s) { return cs.textTransform === 'uppercase' ? s.toUpperCase() : cs.textTransform === 'lowercase' ? s.toLowerCase() : s; }

  // how visible the element really is: its own and its ancestors' opacity and
  // visibility, plus the boxes that clip it (anything with overflow other than visible)
  function context(el) {
    var cs = getComputedStyle(el);
    if (cs.visibility === 'hidden') return null;
    var o = 1, box = null, blur = 0;
    for (var n = el; n && n !== scroller; n = n.parentElement) {
      var c = n === el ? cs : getComputedStyle(n);
      o *= parseFloat(c.opacity);
      var fb = /blur\(([\d.]+)px\)/.exec(c.filter || '');
      if (fb) blur += parseFloat(fb[1]);
      if (!(o > 0.004)) return null;
      if (n !== el && (c.overflowX !== 'visible' || c.overflowY !== 'visible')) {
        var r = n.getBoundingClientRect();
        box = box ? { l: Math.max(box.l, r.left), t: Math.max(box.t, r.top), r: Math.min(box.r, r.right), b: Math.min(box.b, r.bottom) }
                  : { l: r.left, t: r.top, r: r.right, b: r.bottom };
      }
    }
    // a sticky header that the text passes under hides it there too
    var cov = cfg.cover && page.querySelector(cfg.cover);
    if (cov && cov.offsetHeight && !(cfg.free && el.matches(cfg.free)) && !(cfg.open && el.closest('#' + cfg.open[0]))) {
      var cb = cov.getBoundingClientRect().bottom;
      box = box ? { l: box.l, t: Math.max(box.t, cb), r: box.r, b: box.b } : { l: -1e4, t: cb, r: 1e4, b: 1e4 };
    }
    if (box && (box.r - box.l < 0.5 || box.b - box.t < 0.5)) return null;
    return { o: o, box: box, blur: blur };
  }

  function paintLine(el, i, alpha) {
    var er = el.getBoundingClientRect();
    if (!er.width || er.bottom < view.t - 60 || er.top > view.b + 60) return;
    if (!el.classList.contains('lq-t')) el.classList.add('lq-t');
    var k = context(el);
    if (!k) return;
    // depth parallax, only for display type: small text stays locked to its labels
    var fs = parseFloat(getComputedStyle(el).fontSize) || 16;
    var ct = (2.2 - DEPTH[i % DEPTH.length]) * Math.max(0, Math.min(1, (fs - 28) / 52));
    ctx.save();
    ctx.translate(-ptr.px * ct * 16, -ptr.py * ct * 9);
    if (k.box) { ctx.beginPath(); ctx.rect(k.box.l, k.box.t, k.box.r - k.box.l, k.box.b - k.box.t); ctx.clip(); }
    ctx.globalAlpha = alpha * k.o;
    ctx.filter = k.blur > 0.05 ? 'blur(' + (k.blur * DPR).toFixed(2) + 'px)' : 'none';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    var sc = el.offsetWidth ? er.width / el.offsetWidth : 1;
    if (Math.abs(sc - 1) < 0.002) sc = 1;
    var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    var lastP = null, cs, asc, mask = null;
    for (var n = walk.nextNode(); n; n = walk.nextNode()) {
      if (n.parentElement !== lastP) {                        // style of this run of text
        lastP = n.parentElement;
        cs = getComputedStyle(lastP);
        ctx.font = fontOf(cs, sc);
        if ('fontStretch' in ctx) ctx.fontStretch = stretchOf(cs);
        if ('letterSpacing' in ctx) ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : (parseFloat(cs.letterSpacing) * sc) + 'px';
        ctx.fillStyle = cs.color;
        var m = ctx.measureText('H');
        asc = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * sc * 0.8;
        // a letter that rises inside a mask: keep it inside the mask here too
        var mk = lastP.parentElement, mcs = mk && mk !== el && getComputedStyle(mk);
        mask = mcs && mcs.overflow !== 'visible' ? mk.getBoundingClientRect() : null;
      }
      if (cs.visibility === 'hidden') continue;
      var re = /\S+/g, w;
      while ((w = re.exec(n.data))) {
        range.setStart(n, w.index); range.setEnd(n, w.index + w[0].length);
        var r = range.getBoundingClientRect();
        if (!r.width) continue;
        if (mask) { ctx.save(); ctx.beginPath(); ctx.rect(mask.left, mask.top, mask.width, mask.height); ctx.clip(); }
        ctx.fillText(caseOf(cs, w[0]), r.left, r.top + asc);
        if (mask) ctx.restore();
      }
    }
    ctx.restore();
  }

  function paint() {
    var cr = cv.getBoundingClientRect();
    view.t = cr.top; view.b = cr.bottom;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.setTransform(DPR, 0, 0, DPR, -cr.left * DPR, -cr.top * DPR);   // draw in page (client) coordinates
    var alpha = parseFloat(getComputedStyle(scroller).opacity);
    // a detail that covers the page: draw only its lines
    var sel = LINES, host = cfg.open && document.getElementById(cfg.open[0]);
    if (host && host.classList.contains(cfg.open[1])) sel = cfg.open[2];
    if (alpha > 0.001) [].forEach.call(page.querySelectorAll(sel), function (el, i) { paintLine(el, i, alpha); });
    gl.bindTexture(gl.TEXTURE_2D, textTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, txt);
  }

  /* ───────── one frame ───────── */
  var last = 0, seed = 0, lastSeed = 0;
  function frame(nowMs) {
    var now = nowMs / 1000;
    var dt = last ? Math.min(now - last, 0.1) : 0.016;
    last = now;

    // pointer: impulse decays, stir chases it (fast up, slow down), phase speeds up with stir
    if (!reduce) {
      ptr.impulse *= Math.exp(-dt * 2.5);
      var s = lens.stir;
      lens.stir += (ptr.impulse - s) * (1 - Math.exp(-dt * (ptr.impulse > s ? 10 : 2)));
      lens.phase += dt * (1 + lens.stir * 5);
      lens.mx += (ptr.x - lens.mx) * (1 - Math.exp(-dt * 6));
      lens.my += (ptr.y - lens.my) * (1 - Math.exp(-dt * 6));
      var g = 1 - Math.exp(-dt * 3);
      ptr.px += (ptr.tx - ptr.px) * g; ptr.py += (ptr.ty - ptr.py) * g;
    }
    runTweens(now);
    if (!shocking) lens.edge = EDGE;

    if (nowMs < dirtyUntil || needsPaint) { paint(); needsPaint = false; }

    if (now - lastSeed >= 1 / 60 - 0.006) { seed = Math.random(); lastSeed = now; }
    var hw = RT.bright.w, hh = RT.bright.h;
    pass(P.lens, RT.lens, { res: [W, H], mouse: [lens.mx, lens.my], pull: lens.pull, wave: lens.wave, waveAmp: lens.waveAmp, edge: lens.edge, stir: lens.stir, phase: lens.phase }, { t: textTex });
    // tilt-shift source: a soft copy of the lens image
    pass(P.blur, RT.sA, { dir: [1 / hw, 0], r: 4 }, { t: RT.lens.t });
    pass(P.blur, RT.sB, { dir: [0, 1 / hh], r: 4 }, { t: RT.sA.t });
    // bloom
    pass(P.bright, RT.bright, { px: [1 / W, 1 / H] }, { t: RT.lens.t });
    var src = RT.bright;
    for (var i = 0; i < 5; i++) {
      var a = RT.mh[i], b = RT.mv[i], rad = 3 + i * 2;
      pass(P.blur, a, { dir: [1 / a.w, 0], r: rad }, { t: src.t });
      pass(P.blur, b, { dir: [0, 1 / b.h], r: rad }, { t: a.t });
      src = b;
    }
    pass(P.comp, null, { seed: seed, tilt: coarse ? 0 : 0.7, strength: 0.68 }, {
      L: RT.lens.t, S: RT.sB.t, b0: RT.mv[0].t, b1: RT.mv[1].t, b2: RT.mv[2].t, b3: RT.mv[3].t, b4: RT.mv[4].t
    });
  }

  /* ───────── run only while the About page is on screen ───────── */
  var running = false, needsPaint = true, mounted = false;
  function shown() { return (page.classList.contains('sp-active') || page.classList.contains('sp-exit')) && !document.hidden; }
  function loop(t) {
    if (!shown()) {
      running = false; last = 0;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      return;
    }
    requestAnimationFrame(loop);
    frame(t);
  }
  function wake() {
    if (!mounted) {
      mounted = true;
      page.appendChild(cv);
      page.classList.add('lq-on');
      resize();
    }
    if (!running && shown()) { running = true; needsPaint = true; dirty(1500); resize(); shock(); requestAnimationFrame(loop); }
  }
  new MutationObserver(wake).observe(page, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', wake);

  cv.addEventListener('webglcontextlost', function (e) {
    e.preventDefault();
    page.classList.remove('lq-on');                           // fall back to the plain text
    running = false;
  });
  wake();
  }

  // headings and main text of every section
  mount({ page: 'page-about', lines: '.au-hi:not(.au-plain), .au-name:not(.au-small), .au-stmt .au-l > span, .au-num-v', cover: '.sn:not(.sn-dock)', free: '.au-name' });
  mount({ page: 'page-ascent', lines: '.xp-slot', open: ['ascentOuter', 'ascent-open', '.ad-heading, .ad-history-title'] });
  mount({ page: 'page-signal', lines: '.kw-t:not(.kw-plain)', cover: '.kw-top', open: ['matOuter', 'mat-open', '.md-heading, .md-subtitle'] });
  mount({ page: 'page-contact', lines: '.cn-headline, .cn-val' });
})();
