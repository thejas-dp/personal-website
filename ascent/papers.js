/* ═══════════════════════════════════════════════════════════════════
   ASCENT — crumpled paper employment records (Three.js)

   Each record is a real subdivided sheet. Its crumpled shape is built
   from a chain of soft folds (rotations about crease lines carried
   through the earlier folds), a radial compaction and fine crease
   ridges. Unfolding plays those folds back open one by one, last fold
   first. Every vertex then chases that kinematic target through a
   damped spring, so edges lag, overshoot and settle like paper.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var THREE = window.THREE;

  /* ── Records (from the existing ASCENT data; nothing invented) ── */
  var JOBS = [
    {
      key: 'niti', no: '01', name: 'NITI AI',
      role: 'Founding Member — Product & Growth',
      period: 'Mar 2024 – Jun 2026', place: 'Bengaluru', discipline: 'Product & Growth',
      summary: 'Partnered with the founders to translate ambiguous AI capabilities into revenue-generating systems for enterprise NBFCs and banks.',
      progression: [
        ['Founding Product Designer', 'Jun 2023 – Mar 2024'],
        ['UX Design Intern', 'Nov 2022 – May 2023']
      ],
      did: [
        'Partnered directly with the CEO on enterprise sales and deployments with NBFCs, converting ambiguous AI capabilities into revenue.',
        'Worked with the CTO to shape product direction, translating real customer workflows into shipped features.',
        'Led end-to-end rollout of AI systems for enterprise clients, from problem definition to live performance.',
        'Built a loan growth product for an NBFC.',
        'Built and deployed a task-resolution product for a banking client.',
        'Defined product workflows, agent behaviours and system logic for a multi-agent AI platform (6 agents).',
        'Drove weekly execution rhythms aligning product, engineering and business around measurable outcomes.'
      ],
      stamp: 'FOUNDING MEMBER', sign: 'Niti AI',
      tint: [243, 234, 218]
    },
    {
      key: 'procial', no: '02', name: 'PROCIAL',
      role: 'Product Design Intern',
      period: 'Aug 2022 – Oct 2022', place: 'Bengaluru', discipline: 'Product Design',
      summary: 'Built the complete product experience from scratch, shipping the core app and a conversion-focused web presence for a growing startup.',
      did: [
        'Designed and shipped the core product across 50+ screens, overseeing development for fidelity and usability.',
        'Built the end-to-end product experience, balancing business requirements with user clarity.',
        'Designed and launched 4 live websites, translating brand and product into conversion-focused interfaces.',
        'Drove a 12% increase in activation through the product experience.',
        'Delivered 3x conversion on the web presence.'
      ],
      stamp: 'PRODUCT DESIGN INTERN', sign: 'Procial',
      tint: [240, 231, 214]
    },
    {
      key: 'fabrik', no: '03', name: 'FABRIK',
      role: 'UX Designer',
      period: 'May 2022 – Jul 2022', place: 'Bengaluru', discipline: 'UX Design',
      summary: 'Improved core user journeys, reworking the website and onboarding flows to drive better activation and early engagement.',
      did: [
        'Redesigned the core website to better communicate value and improve user navigation.',
        'Reworked onboarding flows, leading to a measurable increase in activation and early user engagement.',
        'Contributed to 5 key product features, refining usability and aligning design with real user behaviour.'
      ],
      stamp: 'UX DESIGNER', sign: 'Fabrik',
      tint: [244, 236, 221]
    }
  ];

  var ASPECT = 0.86;              // sheet width / height
  var SHEET_H = 1 / ASPECT;       // unit sheet: 1 wide, SHEET_H tall
  var SEG_X = 38, SEG_Y = 52;
  var INK = '#19150f', STAMP_RED = '#bd2b20', SIG_INK = '#2a3d8f';
  var MONO = "'Courier New', Courier, 'Liberation Mono', monospace";

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── small helpers ── */
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s += 0x6D2B79F5;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
  function smooth(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ═══════════════ PAPER TEXTURES (canvas) ═══════════════ */
  var grainTile = null;
  function getGrainTile() {
    if (grainTile) return grainTile;
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var g = c.getContext('2d'), img = g.createImageData(256, 256), r = rng(7);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = 110 + r() * 145;
      img.data[i] = v; img.data[i + 1] = v * 0.97; img.data[i + 2] = v * 0.9; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    grainTile = c; return c;
  }

  function paintPaper(g, W, H, tint, seed, creases) {
    var r = rng(seed), u = W / 1448;
    var base = 'rgb(' + tint[0] + ',' + tint[1] + ',' + tint[2] + ')';
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    // tonal mottling
    for (var i = 0; i < 26; i++) {
      var x = r() * W, y = r() * H, rad = (120 + r() * 520) * u;
      var gr = g.createRadialGradient(x, y, 0, x, y, rad);
      var dark = r() < 0.6;
      gr.addColorStop(0, dark ? 'rgba(150,120,80,' + (0.03 + r() * 0.05) + ')' : 'rgba(255,250,238,' + (0.05 + r() * 0.08) + ')');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // grain
    g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.16;
    g.fillStyle = g.createPattern(getGrainTile(), 'repeat'); g.fillRect(0, 0, W, H);
    g.restore();
    // fibres
    g.save(); g.lineCap = 'round';
    for (i = 0; i < 900; i++) {
      var fx = r() * W, fy = r() * H, len = (6 + r() * 26) * u, a = r() * Math.PI;
      g.strokeStyle = r() < 0.5 ? 'rgba(120,95,60,0.07)' : 'rgba(255,255,248,0.12)';
      g.lineWidth = (0.6 + r()) * u;
      g.beginPath(); g.moveTo(fx, fy);
      g.quadraticCurveTo(fx + Math.cos(a + 0.5) * len * 0.5, fy + Math.sin(a + 0.5) * len * 0.5, fx + Math.cos(a) * len, fy + Math.sin(a) * len);
      g.stroke();
    }
    g.restore();
    // crease memory: the same lines the geometry folds along
    if (creases) {
      g.save(); g.lineCap = 'round';
      creases.forEach(function (c) {
        var p0 = uvToPx(c.x0, c.y0, W, H), p1 = uvToPx(c.x1, c.y1, W, H);
        var nx = -(p1[1] - p0[1]), ny = p1[0] - p0[0], nl = Math.hypot(nx, ny) || 1;
        nx /= nl; ny /= nl;
        g.strokeStyle = 'rgba(110,84,52,' + (0.10 * c.s) + ')'; g.lineWidth = 2.2 * u;
        g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
        g.strokeStyle = 'rgba(255,252,242,' + (0.22 * c.s) + ')'; g.lineWidth = 1.6 * u;
        g.beginPath(); g.moveTo(p0[0] + nx * 2.4 * u, p0[1] + ny * 2.4 * u); g.lineTo(p1[0] + nx * 2.4 * u, p1[1] + ny * 2.4 * u); g.stroke();
      });
      g.restore();
    }
    // aged edges
    var e = 70 * u;
    [[0, 0, e, 0], [W, 0, W - e, 0], [0, 0, 0, e], [0, H, 0, H - e]].forEach(function (d) {
      var lg = g.createLinearGradient(d[0], d[1], d[2], d[3]);
      lg.addColorStop(0, 'rgba(150,118,74,0.38)'); lg.addColorStop(1, 'rgba(150,118,74,0)');
      g.fillStyle = lg; g.fillRect(0, 0, W, H);
    });
  }
  function uvToPx(x, y, W, H) { return [(x + 0.5) * W, (1 - (y / SHEET_H + 0.5)) * H]; }

  function wrap(g, text, maxW) {
    var words = text.split(' '), lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (g.measureText(test).width > maxW && line) { lines.push(line); line = words[i]; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }
  function spaced(g, px) { if ('letterSpacing' in g) g.letterSpacing = px + 'px'; }

  /* Draws one record (moodboard layout); returns the content bottom so the caller can fit. */
  function layoutDoc(g, W, H, job, idx, k, draw) {
    var U = W / 1448, u = U * k, m = 128 * U, cw = W - m * 2, y = 150 * U;
    g.textBaseline = 'alphabetic';
    function txt(s, x, yy, font, color, ls, align) {
      g.font = font; g.fillStyle = color || INK; spaced(g, ls || 0); g.textAlign = align || 'left';
      if (draw) g.fillText(s, x, yy);
    }
    // company name: bold typewriter, letterspaced, centred
    y += 96 * u;
    txt(job.name, W / 2, y, '700 ' + (104 * u) + 'px ' + MONO, INK, 22 * u, 'center');
    y += 58 * u;
    txt(job.role, W / 2, y, '400 ' + (34 * u) + 'px ' + MONO, 'rgba(25,21,15,0.82)', 0, 'center');
    y += 44 * u;
    if (draw) { g.fillStyle = 'rgba(25,21,15,0.4)'; g.fillRect(m, y, cw, 2 * U); }
    y += 64 * u;
    txt(job.period, W - m, y, '700 ' + (32 * u) + 'px ' + MONO, INK, 0, 'right');
    y += 30 * u;

    var bodyFont = '400 ' + (33 * u) + 'px ' + MONO, lh = 47 * u, ink2 = 'rgba(25,21,15,0.86)';
    g.font = bodyFont; spaced(g, 0);
    y += 34 * u;
    wrap(g, job.summary, cw).forEach(function (l) { y += lh; txt(l, m, y, bodyFont, ink2); });

    if (job.progression) {
      y += 34 * u;
      job.progression.forEach(function (p) {
        y += lh * 0.92;
        var f = '400 ' + (28 * u) + 'px ' + MONO;
        txt('Earlier: ' + p[0], m, y, f, 'rgba(25,21,15,0.72)');
        txt(p[1], W - m, y, f, 'rgba(25,21,15,0.6)', 0, 'right');
      });
    }

    y += 30 * u;
    job.did.forEach(function (b) {
      g.font = bodyFont; spaced(g, 0);
      var lines = wrap(g, b, cw - 44 * u);
      y += 14 * u;
      lines.forEach(function (l, li) {
        y += lh;
        if (li === 0 && draw) { g.fillStyle = INK; g.fillRect(m + 2 * u, y - 21 * u, 14 * u, 14 * u); }
        txt(l, m + 44 * u, y, bodyFont, ink2);
      });
    });
    return y;
  }

  function drawStamp(g, job, x, y, U, seed) {
    var r = rng(seed);
    var c = document.createElement('canvas');
    var big = "700 " + (52 * U) + "px 'Barlow Condensed', 'Arial Narrow', sans-serif";
    var meas = c.getContext('2d'); meas.font = big; spaced(meas, 3 * U);
    var w = Math.max(400 * U, meas.measureText(job.stamp).width + 90 * U), h = 150 * U;
    c.width = w; c.height = h;
    var s = c.getContext('2d');
    s.strokeStyle = STAMP_RED; s.fillStyle = STAMP_RED;
    s.lineWidth = 6 * U; s.strokeRect(8 * U, 8 * U, w - 16 * U, h - 16 * U);
    s.lineWidth = 2.2 * U; s.strokeRect(21 * U, 21 * U, w - 42 * U, h - 42 * U);
    s.textAlign = 'center'; s.textBaseline = 'middle';
    s.font = big; spaced(s, 3 * U);
    s.fillText(job.stamp, w / 2, h * 0.42);
    s.font = "600 " + (24 * U) + "px 'Barlow Condensed', 'Arial Narrow', sans-serif"; spaced(s, 5 * U);
    s.fillText(job.period.toUpperCase(), w / 2, h * 0.72);
    // uneven ink: specks and a dry streak
    s.globalCompositeOperation = 'destination-out';
    for (var i = 0; i < 1500; i++) {
      s.globalAlpha = 0.2 + r() * 0.8;
      s.beginPath(); s.arc(r() * w, r() * h, (0.6 + r() * 2.4) * U, 0, 6.283); s.fill();
    }
    s.globalAlpha = 0.45;
    for (i = 0; i < 5; i++) s.fillRect(r() * w, r() * h, (40 + r() * 140) * U, (2 + r() * 4) * U);
    g.save(); g.translate(x, y); g.rotate(-0.16); g.globalAlpha = 0.9; g.globalCompositeOperation = 'multiply';
    g.drawImage(c, -w / 2, -h / 2); g.restore();
  }

  /* The company's name written by hand in blue ink, ringed with a loose oval. */
  function drawSignature(g, job, x, y, U) {
    g.save(); g.translate(x, y); g.rotate(-0.13);
    g.strokeStyle = SIG_INK; g.fillStyle = SIG_INK; g.globalAlpha = 0.9; g.lineCap = 'round';
    g.font = "600 " + (88 * U) + "px Caveat, 'Segoe Script', cursive"; spaced(g, 0);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    var tw = g.measureText(job.sign).width;
    g.fillText(job.sign, 0, 4 * U);
    var rx = tw / 2 + 50 * U, ry = 70 * U;
    g.lineWidth = 3.2 * U;
    g.beginPath();
    for (var a = 0; a <= 6.283 * 1.08; a += 0.05) {   // overshoots its start, like a pen loop
      var wob = 1 + 0.04 * Math.sin(a * 3 + 1);
      var px = Math.cos(a + 0.3) * rx * wob, py = Math.sin(a + 0.3) * ry * wob + a * 1.4 * U;
      if (a === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.stroke();
    g.restore();
  }

  function drawMarks(g, W, H, job, U) {
    if (job.key !== 'fabrik') return;      // Fabrik's blue and ochre shapes
    g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.92;
    g.fillStyle = '#4867a6';
    g.beginPath(); g.arc(W, 0, 330 * U, 0, 6.283); g.fill();
    g.beginPath(); g.arc(W, H * 0.68, 260 * U, 0, 6.283); g.fill();
    g.fillStyle = '#dcae3f';
    g.beginPath(); g.arc(0, H * 0.82, 300 * U, 0, 6.283); g.fill();
    g.restore();
  }

  function drawDoc(W, H, job, idx, creases) {
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d'), U = W / 1448;
    paintPaper(g, W, H, job.tint, 101 + idx * 17, null);
    drawMarks(g, W, H, job, U);
    var footer = 300 * U, k = 1;
    for (var n = 0; n < 16; n++) {               // shrink type until the record fits
      if (layoutDoc(g, W, H, job, idx, k, false) <= H - footer) break;
      k *= 0.95;
    }
    layoutDoc(g, W, H, job, idx, k, true);
    drawSignature(g, job, 330 * U, H - 170 * U, U);
    drawStamp(g, job, W - 400 * U, H - 165 * U, U, 300 + idx);
    overlayCreases(g, W, H, creases);
    return c;
  }

  function overlayCreases(g, W, H, creases) {
    if (!creases) return;
    var u = W / 1448;
    g.save(); g.lineCap = 'round';
    creases.forEach(function (c) {
      var p0 = uvToPx(c.x0, c.y0, W, H), p1 = uvToPx(c.x1, c.y1, W, H);
      var nx = -(p1[1] - p0[1]), ny = p1[0] - p0[0], nl = Math.hypot(nx, ny) || 1;
      nx /= nl; ny /= nl;
      g.strokeStyle = 'rgba(95,72,44,' + (0.11 * c.s) + ')'; g.lineWidth = 2.4 * u;
      g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
      g.strokeStyle = 'rgba(255,252,242,' + (0.2 * c.s) + ')'; g.lineWidth = 1.8 * u;
      g.beginPath(); g.moveTo(p0[0] + nx * 2.6 * u, p0[1] + ny * 2.6 * u); g.lineTo(p1[0] + nx * 2.6 * u, p1[1] + ny * 2.6 * u); g.stroke();
    });
    g.restore();
  }

  function drawBack(W, H, job, idx, creases) {
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d');
    paintPaper(g, W, H, [job.tint[0] - 6, job.tint[1] - 7, job.tint[2] - 9], 777 + idx, null);
    // faint show-through of the front, mirrored
    g.save(); g.globalAlpha = 0.07; g.translate(W, 0); g.scale(-1, 1);
    drawMarks(g, W, H, job, W / 1448);
    layoutDoc(g, W, H, job, idx, 0.9, true); g.restore();
    overlayCreases(g, W, H, creases);
    return c;
  }

  /* ═══════════════ CRUMPLE MODEL ═══════════════ */
  function buildCrumple(seed) {
    var r = rng(seed), folds = [], N = 9;
    for (var i = 0; i < N; i++) {
      var a = r() * Math.PI, dx = Math.cos(a), dy = Math.sin(a);
      var px = (r() - 0.5) * 0.5, py = (r() - 0.5) * 0.7;
      var mag = (115 + r() * 55) * Math.PI / 180;
      folds.push({
        px: px, py: py, dx: dx, dy: dy, nx: -dy, ny: dx,
        ang: (r() < 0.5 ? -1 : 1) * mag,
        bw: 0.03 + r() * 0.035,
        amt: 1,
        P: new THREE.Vector3(), D: new THREE.Vector3()
      });
    }
    // fine creases: finite tent ridges in random directions
    var ridges = [];
    for (i = 0; i < 72; i++) {
      var ra = r() * Math.PI;
      ridges.push({
        cx: (r() - 0.5) * 1.1, cy: (r() - 0.5) * SHEET_H * 1.1,
        dx: Math.cos(ra), dy: Math.sin(ra),
        len: 0.1 + r() * 0.36, w: 0.022 + r() * 0.04, h: (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.5)
      });
    }
    // smooth vector noise for the lumpy ball
    var waves = [];
    for (i = 0; i < 9; i++) {
      waves.push({ fx: (r() - 0.5) * 11, fy: (r() - 0.5) * 11, ph: r() * 6.283, ax: r() - 0.5, ay: r() - 0.5, az: r() - 0.5 });
    }
    var creases = [];
    folds.forEach(function (f) {
      creases.push({ x0: f.px - f.dx * 2, y0: f.py - f.dy * 2, x1: f.px + f.dx * 2, y1: f.py + f.dy * 2, s: 1 });
    });
    ridges.forEach(function (q) {
      creases.push({ x0: q.cx - q.dx * q.len, y0: q.cy - q.dy * q.len, x1: q.cx + q.dx * q.len, y1: q.cy + q.dy * q.len, s: 0.55 });
    });
    return { folds: folds, ridges: ridges, waves: waves, creases: creases, quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6.28, r() * 6.28, r() * 6.28)) };
  }

  var _v = new THREE.Vector3(), _q = new THREE.Quaternion();
  function rotateAbout(out, P, D, ang) {
    _v.subVectors(out, P);
    _q.setFromAxisAngle(D, ang);
    _v.applyQuaternion(_q);
    out.addVectors(_v, P);
  }

  /* ═══════════════ PAPER OBJECT ═══════════════ */
  function Paper(scene, job, idx, texSize) {
    this.job = job; this.idx = idx;
    this.model = buildCrumple(4242 + idx * 977);
    var geo = new THREE.PlaneGeometry(1, SHEET_H, SEG_X, SEG_Y);
    this.geo = geo;
    var n = geo.attributes.position.count;
    this.n = n;
    this.col = new Float32Array(n * 3).fill(1);
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.rest = new Float32Array(n * 2);
    this.ridge = new Float32Array(n);
    this.noise = new Float32Array(n * 3);
    this.edge = new Float32Array(n);
    this.pos = geo.attributes.position.array;
    this.vel = new Float32Array(n * 3);
    this.tgt = new Float32Array(n * 3);
    var m = this.model, p = this.pos;
    for (var i = 0; i < n; i++) {
      var x = p[i * 3], y = p[i * 3 + 1];
      this.rest[i * 2] = x; this.rest[i * 2 + 1] = y;
      var rv = 0;
      for (var j = 0; j < m.ridges.length; j++) {
        var q = m.ridges[j], ox = x - q.cx, oy = y - q.cy;
        var along = Math.abs(ox * q.dx + oy * q.dy), across = Math.abs(-ox * q.dy + oy * q.dx);
        if (across < q.w && along < q.len) rv += q.h * (1 - across / q.w) * (1 - smooth(q.len * 0.6, q.len, along));
      }
      this.ridge[i] = rv;
      var nx = 0, ny = 0, nz = 0;
      for (j = 0; j < m.waves.length; j++) {
        var w = m.waves[j], s = Math.sin(x * w.fx + y * w.fy + w.ph);
        nx += w.ax * s; ny += w.ay * s; nz += w.az * s;
      }
      this.noise[i * 3] = nx; this.noise[i * 3 + 1] = ny; this.noise[i * 3 + 2] = nz;
      this.edge[i] = clamp(Math.max(Math.abs(x) * 2, Math.abs(y) / SHEET_H * 2), 0, 1);
    }

    var TW = texSize, TH = Math.round(texSize / ASPECT);
    var front = new THREE.CanvasTexture(drawDoc(TW, TH, job, idx, m.creases));
    var back = new THREE.CanvasTexture(drawBack(Math.round(TW / 2), Math.round(TH / 2), job, idx, m.creases));
    [front, back].forEach(function (t) {
      t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    });
    this.docCanvas = front.image;

    var matF = new THREE.MeshStandardMaterial({ map: front, roughness: 0.92, metalness: 0, vertexColors: true, side: THREE.FrontSide, flatShading: true });
    var matB = new THREE.MeshStandardMaterial({ map: back, roughness: 0.95, metalness: 0, vertexColors: true, side: THREE.BackSide, flatShading: true });
    matF.shadowSide = THREE.DoubleSide;
    this.front = new THREE.Mesh(geo, matF);
    this.back = new THREE.Mesh(geo, matB);
    this.front.castShadow = true; this.front.receiveShadow = true; this.back.receiveShadow = true;
    this.group = new THREE.Group();
    this.group.add(this.front); this.group.add(this.back);
    scene.add(this.group);

    // animation state
    this.t = 0; this.goal = 0;
    this.sway = new THREE.Vector2(); this.swayV = new THREE.Vector2();
    this.drop = 0; this.dropV = 0; this.dropDelay = 0; this.spin = 0;
    this.awake = true;
    this.rb = 0.12;
    this.solveTarget(0);
    this.pos.set(this.tgt);
    geo.computeVertexNormals();
  }

  /* Kinematic target shape for unfold progress t (0 = ball, 1 = flat). */
  Paper.prototype.solveTarget = function (t, time) {
    var m = this.model, F = m.folds, N = F.length, n = this.n, rest = this.rest, out = this.tgt;
    var e = easeInOut(t);
    // last fold opens first; each fold has its own window
    for (var i = 0; i < N; i++) {
      var start = ((N - 1 - i) / (N - 1)) * 0.52;
      F[i].amt = 1 - easeInOut(clamp((t - start) / 0.48, 0, 1));
    }
    // carry each crease axis through the earlier folds
    var A = new THREE.Vector3(), B = new THREE.Vector3();
    for (i = 0; i < N; i++) {
      var f = F[i];
      A.set(f.px - f.dx * 0.3, f.py - f.dy * 0.3, 0);
      B.set(f.px + f.dx * 0.3, f.py + f.dy * 0.3, 0);
      this.applyFolds(A, f.px - f.dx * 0.3, f.py - f.dy * 0.3, i);
      this.applyFolds(B, f.px + f.dx * 0.3, f.py + f.dy * 0.3, i);
      f.P.copy(A); f.D.subVectors(B, A).normalize();
    }
    var P = new THREE.Vector3(), cx = 0, cy = 0, cz = 0;
    for (var v = 0; v < n; v++) {
      var x = rest[v * 2], y = rest[v * 2 + 1];
      P.set(x, y, 0);
      this.applyFolds(P, x, y, N);
      out[v * 3] = P.x; out[v * 3 + 1] = P.y; out[v * 3 + 2] = P.z;
      cx += P.x; cy += P.y; cz += P.z;
    }
    cx /= n; cy /= n; cz /= n;
    // compaction into a ball, loosening first as the sheet opens
    var kc = 1 - easeInOut(clamp(t / 0.72, 0, 1));
    var R = this.rb, lump = kc * R * 0.38;
    var wr = lerp(R * 0.11, 0.006, easeOut(t));
    var flutter = reduceMotion ? 0 : Math.sin(Math.PI * e) * 0.028;
    var tm = time || 0;
    for (v = 0; v < n; v++) {
      var o = v * 3, dx = out[o] - cx, dy = out[o + 1] - cy, dz = out[o + 2] - cz;
      var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
      var fl = R * (1 - Math.exp(-1.6 * len / R)) * 1.08;
      var s = lerp(1, fl / len, kc);
      // buried layers sit in the ball's crevices: darken them
      var ao = lerp(1, clamp(0.3 + 0.8 * fl / (R * 1.08), 0.3, 1), kc);
      this.col[o] = ao; this.col[o + 1] = ao * 0.985; this.col[o + 2] = ao * 0.96;
      dx *= s; dy *= s; dz *= s;
      // lumps + crease ridges, along the outward direction in the ball, along z when flat
      var ux = dx / len * kc, uy = dy / len * kc, uz = dz / len * kc + (1 - kc);
      var rd = this.ridge[v] * wr;
      dx += this.noise[o] * lump + ux * rd;
      dy += this.noise[o + 1] * lump + uy * rd;
      dz += this.noise[o + 2] * lump + uz * rd;
      // a travelling ripple while the sheet is in the air
      if (flutter) dz += flutter * this.edge[v] * Math.sin(this.edge[v] * 7 - tm * 7 + this.idx);
      out[o] = dx; out[o + 1] = dy; out[o + 2] = dz;
    }
  };

  Paper.prototype.applyFolds = function (p, fx, fy, upto) {
    var F = this.model.folds;
    for (var j = 0; j < upto; j++) {
      var f = F[j];
      if (f.amt <= 0.0001) continue;
      var s = (fx - f.px) * f.nx + (fy - f.py) * f.ny;
      if (s <= -f.bw) continue;
      var w = smooth(-f.bw, f.bw, s);
      rotateAbout(p, f.P, f.D, f.ang * f.amt * w);
    }
  };

  /* Damped spring per vertex toward the kinematic target. */
  Paper.prototype.simulate = function (dt) {
    var n = this.n, p = this.pos, v = this.vel, g = this.tgt;
    var K = reduceMotion ? 900 : 210, zeta = reduceMotion ? 1 : 0.5;
    var steps = Math.ceil(dt / (1 / 120)), h = dt / steps, maxErr = 0;
    for (var s = 0; s < steps; s++) {
      for (var i = 0; i < n; i++) {
        var k = K * (1 - 0.45 * this.edge[i]), c = 2 * zeta * Math.sqrt(k);
        for (var a = 0; a < 3; a++) {
          var o = i * 3 + a, err = g[o] - p[o];
          v[o] += (k * err - c * v[o]) * h;
          p[o] += v[o] * h;
          if (s === steps - 1) { var ae = Math.abs(err) + Math.abs(v[o]) * 0.05; if (ae > maxErr) maxErr = ae; }
        }
      }
    }
    return maxErr;
  };

  /* ═══════════════ STAGE ═══════════════ */
  var S = null;

  function init(stage) {
    var canvas = stage.querySelector('#cpCanvas');
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (err) { return fallback(stage); }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(30, 1, 10, 8000);
    scene.add(new THREE.HemisphereLight(0xfff6e8, 0x2a2420, 0.62));
    var key = new THREE.DirectionalLight(0xfff1dc, 0.95);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0006;
    key.shadow.radius = 4;
    scene.add(key); scene.add(key.target);
    var rim = new THREE.DirectionalLight(0xffe2c4, 0.25);
    scene.add(rim);

    var small = Math.min(window.innerWidth, window.innerHeight) < 700;
    var texSize = small ? 1024 : 1448;

    S = {
      stage: stage, renderer: renderer, scene: scene, camera: camera, key: key, rim: rim,
      papers: [], labels: [].slice.call(stage.querySelectorAll('.cp-label')),
      active: -1, hoverTimer: 0, pointer: { x: -1e4, y: -1e4, inside: false },
      W: 1, H: 1, L: null, running: false, last: 0, time: 0, focal: 1, touch: false
    };
    JOBS.forEach(function (job, i) { S.papers.push(new Paper(scene, job, i, texSize)); });

    layout();
    bindEvents();
    stage.classList.add('cp-ready');
    return S;
  }

  function layout() {
    var r = S.stage.getBoundingClientRect(), W = Math.max(1, r.width), H = Math.max(1, r.height);
    S.W = W; S.H = H;
    S.renderer.setSize(W, H, false);
    S.camera.aspect = W / H;
    S.focal = (H / 2) / Math.tan(15 * Math.PI / 180);
    S.camera.position.set(0, 0, S.focal);
    S.camera.near = 10; S.camera.far = S.focal * 4;
    S.camera.updateProjectionMatrix();

    var mobile = W < 700;
    var L = { balls: [] };
    if (mobile) {
      L.rb = clamp(W * 0.085, 28, 52);
      L.ballY = H * 0.6;
      L.docW = Math.min(W - 24, (H - 24) * ASPECT);
    } else {
      L.rb = clamp(Math.min(W * 0.068, H * 0.105), 46, 100);
      L.ballY = H * 0.64;
      L.docW = Math.min(H * 0.9 * ASPECT, W * 0.6);
    }
    L.docH = L.docW / ASPECT;
    [0.2, 0.5, 0.8].forEach(function (fx) { L.balls.push({ x: W * fx, y: L.ballY }); });
    L.lift = L.rb * 1.6;
    S.L = L;

    S.papers.forEach(function (p, i) {
      p.rb = L.rb / L.docW;
      var b = L.balls[i];
      p.docX = mobile ? W / 2 : clamp(b.x, L.docW / 2 + W * 0.03, W - L.docW / 2 - W * 0.03);
      p.docY = H / 2;
      p.awake = true;
    });
    S.labels.forEach(function (el, i) {
      var b = L.balls[i];
      el.style.left = b.x + 'px';
      el.style.top = (b.y + L.rb + 14) + 'px';
    });

    var span = Math.max(W, H) * 0.8;
    var sc = S.key.shadow.camera;
    sc.left = -span; sc.right = span; sc.top = span; sc.bottom = -span;
    sc.near = 10; sc.far = S.focal * 4; sc.updateProjectionMatrix();
    S.key.position.set(-W * 0.35, H * 0.55, S.focal * 0.9);
    S.key.target.position.set(0, 0, 0);
    S.rim.position.set(W * 0.6, -H * 0.2, -S.focal * 0.3);
  }

  /* screen px (top-left origin) → world at z = 0 */
  function toWorld(x, y) { return [x - S.W / 2, S.H / 2 - y]; }

  function hitTest(x, y) {
    var L = S.L;
    if (S.active >= 0) {
      var a = S.papers[S.active];
      if (a.t > 0.25) {
        var hw = L.docW / 2 + 14, hh = L.docH / 2 + 14;
        if (Math.abs(x - a.docX) < hw && Math.abs(y - a.docY) < hh) return S.active;
      }
    }
    for (var i = 0; i < L.balls.length; i++) {
      var b = L.balls[i];
      if (Math.hypot(x - b.x, y - b.y) < L.rb * 1.25) return i;
      if (S.labels[i]) {   // the caption under a ball is part of its target
        var lr = S.labels[i].getBoundingClientRect(), sr = S.stage.getBoundingClientRect();
        if (x > lr.left - sr.left - 8 && x < lr.right - sr.left + 8 && y > lr.top - sr.top - 6 && y < lr.bottom - sr.top + 6) return i;
      }
    }
    return -1;
  }

  function setActive(i) {
    if (S.active === i) return;
    S.active = i;
    S.papers.forEach(function (p, k) { p.goal = k === i ? 1 : 0; p.awake = true; });
    S.stage.classList.toggle('cp-open', i >= 0);
    S.labels.forEach(function (el, k) { el.classList.toggle('cp-label--on', k === i); el.setAttribute('aria-expanded', k === i ? 'true' : 'false'); });
    start();
  }

  function bindEvents() {
    var stage = S.stage;
    function local(e) { var r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

    stage.addEventListener('pointermove', function (e) {
      var q = local(e);
      if (e.pointerType !== 'mouse') return;   // touch: no hover tilt, taps decide
      S.pointer.x = q[0]; S.pointer.y = q[1]; S.pointer.inside = true;
      var h = hitTest(q[0], q[1]);
      if (h >= 0) { clearTimeout(S.hoverTimer); S.hoverTimer = 0; setActive(h); }
      else if (S.active >= 0 && !S.hoverTimer) {
        S.hoverTimer = setTimeout(function () { S.hoverTimer = 0; setActive(-1); }, 110);
      }
      start();
    });
    stage.addEventListener('pointerleave', function (e) {
      S.pointer.inside = false;
      if (e.pointerType === 'mouse') { clearTimeout(S.hoverTimer); S.hoverTimer = 0; setActive(-1); }
    });
    // touch / pen: tap to unfold, tap again (or elsewhere) to crumple
    var down = null;
    stage.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    stage.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'mouse' || !down) return;
      var moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dur = performance.now() - down.t;
      down = null;
      if (moved > 12 || dur > 600) return;
      var q = local(e), h = hitTest(q[0], q[1]);
      if (h >= 0 && h === S.active) setActive(-1);
      else setActive(h);
    });
    // keyboard
    S.labels.forEach(function (el, i) {
      el.addEventListener('click', function (e) { if (e.detail === 0) setActive(S.active === i ? -1 : i); });
      el.addEventListener('focus', function () { if (el.matches(':focus-visible')) setActive(i); });
      el.addEventListener('blur', function () { if (S.active === i) setActive(-1); });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S && S.active >= 0) setActive(-1); });

    var rt = 0;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (S) { layout(); start(); } }, 120); });
  }

  /* ── frame ── */
  var _qBall = new THREE.Quaternion(), _qFlat = new THREE.Quaternion(), _e = new THREE.Euler();
  function frame(now) {
    if (!S.running) return;
    var page = document.getElementById('page-ascent');
    if (!page || !page.classList.contains('sp-active')) { S.running = false; reset(); return; }
    var dt = Math.min(0.05, Math.max(0.001, (now - (S.last || now)) / 1000));
    S.last = now; S.time += dt;
    var L = S.L, anyAwake = false, px = S.pointer.x, py = S.pointer.y;

    S.papers.forEach(function (p, i) {
      // progress clock
      var openDur = reduceMotion ? 0.35 : 1.25, closeDur = reduceMotion ? 0.3 : 0.9;
      var prevT = p.t;
      if (p.goal > p.t) p.t = Math.min(1, p.t + dt / openDur);
      else if (p.goal < p.t) p.t = Math.max(0, p.t - dt / closeDur);
      var moving = p.t !== prevT || (p.t > 0 && p.t < 1) || p.dropDelay > 0;

      // entrance drop with a bounce
      if (p.dropDelay > 0) { p.dropDelay -= dt; }
      else if (p.drop > 0 || p.dropV !== 0) {
        p.dropV -= 4200 * dt; p.drop += p.dropV * dt;
        if (p.drop <= 0) { p.drop = 0; p.dropV = Math.abs(p.dropV) > 180 ? -p.dropV * 0.32 : 0; p.spin *= 0.5; }
        moving = true;
      }

      if (moving || p.awake) {
        p.solveTarget(p.t, S.time);
        var err = p.simulate(dt);
        p.geo.attributes.position.needsUpdate = true;
        p.geo.attributes.color.needsUpdate = true;
        p.geo.computeVertexNormals();
        p.geo.computeBoundingSphere();
        p.awake = moving || err > 0.0004;
      }
      if (p.awake || moving) anyAwake = true;

      // placement: ball spot → document spot, lifted toward the camera
      var e = easeInOut(p.t), b = L.balls[i];
      var ep = easeInOut(clamp(p.t * 1.5, 0, 1));   // travel to the reading spot early
      var sx = lerp(b.x, p.docX, ep), sy = lerp(b.y, p.docY, ep);
      var z = L.lift * Math.sin(Math.min(1, p.t * 1.15) * Math.PI / 2) + (p.t > 0 ? 1 : 0);
      var persp = (S.focal - z) / S.focal;              // keep on-screen size honest
      var w = toWorld(sx, sy);
      p.group.position.set(w[0] * persp, (w[1] + p.drop) * persp, z);
      p.group.scale.setScalar(L.docW * persp);

      // orientation: tumbled ball → facing the viewer, with pointer-driven tilt
      var near = S.pointer.inside ? clamp(1 - Math.hypot(px - b.x, py - b.y) / (L.rb * 4), 0, 1) : 0;
      _e.set(Math.sin(S.time * 0.5 + i * 2) * 0.05 + (py - b.y) / S.H * 0.6 * near + p.spin * p.drop * 0.002,
             Math.cos(S.time * 0.4 + i) * 0.06 + (px - b.x) / S.W * 0.9 * near, 0);
      _qBall.copy(p.model.quat).premultiply(new THREE.Quaternion().setFromEuler(_e));
      var tx = 0, ty = 0;
      if (S.active === i && S.pointer.inside && !reduceMotion) {
        tx = clamp(-(py - p.docY) / L.docH, -0.6, 0.6) * 0.09;
        ty = clamp((px - p.docX) / L.docW, -0.6, 0.6) * 0.12;
      }
      // sway is a spring too
      var ks = 60, cs = 2 * 0.7 * Math.sqrt(ks);
      p.swayV.x += (ks * (tx - p.sway.x) - cs * p.swayV.x) * dt;
      p.swayV.y += (ks * (ty - p.sway.y) - cs * p.swayV.y) * dt;
      p.sway.x += p.swayV.x * dt; p.sway.y += p.swayV.y * dt;
      _qFlat.setFromEuler(_e.set(p.sway.x, p.sway.y, 0));
      p.group.quaternion.slerpQuaternions(_qBall, _qFlat, easeInOut(clamp(p.t * 1.2, 0, 1)));
      p.group.renderOrder = p.t > 0 ? 1 : 0;
    });

    S.renderer.render(S.scene, S.camera);
    // keep running while anything moves or the pointer can tilt something
    if (anyAwake || S.pointer.inside || S.active >= 0) requestAnimationFrame(frame);
    else S.running = false;
  }

  function start() {
    if (!S || S.running) return;
    S.running = true; S.last = 0;
    requestAnimationFrame(frame);
  }

  function reset() {
    if (!S) return;
    clearTimeout(S.hoverTimer); S.hoverTimer = 0;
    S.active = -1; S.stage.classList.remove('cp-open');
    S.labels.forEach(function (el) { el.classList.remove('cp-label--on'); });
    S.papers.forEach(function (p) {
      p.goal = 0; p.t = 0; p.vel.fill(0); p.solveTarget(0); p.pos.set(p.tgt);
      p.geo.attributes.position.needsUpdate = true; p.geo.attributes.color.needsUpdate = true; p.geo.computeVertexNormals();
      p.sway.set(0, 0); p.swayV.set(0, 0); p.awake = true;
    });
  }

  /* ── no-WebGL fallback: the same records as flat sheets ── */
  function fallback(stage) {
    stage.classList.add('cp-fallback', 'cp-ready');
    var labels = [].slice.call(stage.querySelectorAll('.cp-label'));
    var holder = document.createElement('div'); holder.className = 'cp-fallback-doc';
    stage.appendChild(holder);
    var docs = JOBS.map(function (j, i) { var c = drawDoc(1024, Math.round(1024 / ASPECT), j, i, null); return c; });
    labels.forEach(function (el, i) {
      function show() { holder.innerHTML = ''; holder.appendChild(docs[i]); holder.classList.add('on'); }
      function hide() { holder.classList.remove('on'); }
      el.addEventListener('mouseenter', show); el.addEventListener('mouseleave', hide);
      el.addEventListener('click', function () { holder.classList.contains('on') ? hide() : show(); });
    });
    return null;
  }

  /* ── public ── */
  window.AscentPapers = {
    enter: function () {
      if (!S) return;
      reset();
      layout();
      S.papers.forEach(function (p, i) {
        if (reduceMotion) { p.drop = 0; p.dropV = 0; return; }
        p.drop = S.H * 0.75; p.dropV = 0; p.dropDelay = 0.35 + i * 0.12; p.spin = (i - 1) * 1.5;
      });
      start();
    },
    reset: reset,
    isOpen: function () { return !!(S && S.active >= 0); },
    // test hook: force a paper to a given unfold progress
    _debugSet: function (i, t) {
      if (!S) return;
      S.papers.forEach(function (p, k) {
        p.goal = p.t = (k === i ? t : 0);
        p.drop = 0; p.dropV = 0; p.dropDelay = 0;
        p.solveTarget(p.t, 0); p.pos.set(p.tgt); p.vel.fill(0); p.awake = true;
        p.geo.attributes.position.needsUpdate = true; p.geo.attributes.color.needsUpdate = true; p.geo.computeVertexNormals();
      });
      S.active = t > 0 ? i : -1;
      start();
    }
  };

  function boot() {
    var stage = document.getElementById('cpStage');
    if (!stage) return;
    var fonts = document.fonts ? Promise.all([
      document.fonts.load("600 100px Antonio"),
      document.fonts.load("700 40px 'Barlow Condensed'"),
      document.fonts.load("600 40px 'Barlow Condensed'"),
      document.fonts.load("600 80px Caveat")
    ]).catch(function () {}) : Promise.resolve();
    return fonts.then(function () {
      if (!THREE) { fallback(stage); return; }
      init(stage);
      var page = document.getElementById('page-ascent');
      if (page && page.classList.contains('sp-active')) window.AscentPapers.enter();
    });
  }
  window.AscentPapers.ready = boot();
})();
