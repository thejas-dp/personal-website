/* ═══════════════════════════════════════════════════════════════════
   SIGNAL — two file boxes (projects, observations) + an open dossier

   Closed: the two boxes stand side by side. Hover lifts a folder on a
   spring. Clicking pulls it up out of its box, re-files it at the
   front, slides the boxes aside and opens the dossier on that file.
   Filters sink folders that don't match. The long-form write-up still
   opens in the existing detail panel.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* Case summaries condensed from the existing case studies (projectData). */
  var CASES = [
    { idx: 0, tab: 'GROWX', title: 'GROWX', tags: ['Product', 'Growth', 'AI', 'Experiments'], problemLabel: 'THE PROBLEM',
      problem: 'Growth teams spend 2–4 weeks on experiments that should take 2 days. Not because execution is hard, but because of the translation chain between intent and production.',
      built: ['Frontend module: a no-code canvas for UI variants', 'Backend module: visual logic for APIs and data', 'Frontend connected to backend, end to end', 'Targeting, traffic split, metrics and deploy in one session'],
      impact: [['87%', 'Time-to-launch\nreduction'], ['5.2×', 'Experiment\nvelocity'], ['74%', 'Shipped without\nengineering']] },
    { idx: 1, tab: 'LOOPX', title: 'LOOPX', tags: ['Product', 'Growth', 'AI'], problemLabel: 'THE PROBLEM',
      problem: 'D2C brands above ₹5 crore a month spend heavily on retention but apply it uniformly: the same discount reaches the loyal high-margin customer and the chronic returner.',
      built: ['Insights and Strategy agents', 'Segmentation and Offers agents', 'Playbook and Performance agents', 'A daily loop that runs without a human starting it'],
      impact: [['33%', 'High-margin churn\nreduction'], ['4–5×', 'Strategic\nthroughput'], ['3.35×', 'Monthly ROI\n(pilot brand)']] },
    { idx: 2, tab: 'PERFORMANCE SYSTEM', title: 'PERFORMANCE SYSTEM', tags: ['Product', 'Growth', 'Experiments'], problemLabel: 'THE PROBLEM',
      problem: 'InPrime’s field sales staff were dropping off after 3–6 months. Incentives were complex, changed often, and lived across Excel sheets and managers’ WhatsApp messages.',
      built: ['Live earnings visibility', 'Potential earnings and actionable guidance', 'Leaderboards and recognition', 'Built from discovery with the sales team'],
      impact: [['50→25%', 'Attrition of\nsalespeople'], ['~15%', 'Higher loan\ndisbursement'], ['2-3x', 'Account revenue\ngrowth']] },
    { idx: 3, tab: 'CONSUMER FLOWS', title: 'CONSUMER FLOWS', tags: ['Design', 'Growth'], problemLabel: 'CONTEXT',
      problem: 'Four consumer-facing flows shipped inside Niti AI’s B2B work, each for a different brand and a different job.',
      built: ['Dhan: educational investing stories', 'ApnaMart: discount and offer activation', 'Chalo Network: customer onboarding', 'Third Wave Coffee: new launch experience'],
      impact: [['+18%', 'Dhan story\ncompletion'], ['+15%', 'ApnaMart offer\nactivation'], ['+20pp', 'Chalo onboarding\ncompletion']] },
    { idx: 4, tab: 'TRUST', title: 'TRUST', tags: ['Product', 'Design'], problemLabel: 'THE PROBLEM',
      problem: 'NBFCs process hundreds to thousands of loan applications a day across distributed teams, and the coordination between those actors is almost entirely manual.',
      built: ['Role-based architecture', 'State machine for a structured lifecycle', 'Deviation engine', 'Document lifecycle management'],
      impact: [['41%', 'TAT\nreduction'], ['43%', 'Rework loop\nreduction'], ['1.8×', 'Applications per\nops user']] },
    { idx: 5, tab: 'STATEMENT ANALYZER', title: 'STATEMENT ANALYZER', tags: ['Product', 'AI', 'Design'], problemLabel: 'THE PROBLEM',
      problem: 'Underwriting depends on a borrower’s real cash flow. Traditionally a credit officer downloads a PDF bank statement and reviews it by hand.',
      built: ['Credit score dashboard', 'Advanced filter', 'Search suggestions', 'Component system'],
      impact: [['82%', 'Review time\nreduction'], ['67%', 'Analyst variance\nreduction'], ['44%', 'Missed irregularity\nreduction']] },
    { idx: 6, tab: 'HITHA AGRITECH', title: 'HITHA AGRITECH', tags: ['Product', 'Design'], problemLabel: 'THE PROBLEM',
      problem: 'Agricultural operations at scale run almost entirely without a reliable system of record. What field officers observe on a visit stays in notebooks and memory.',
      built: ['Farm tagging and profile system', 'Day-to-day activity logging', 'Crop stage tracking', 'Observation and issue flagging'],
      impact: [['84%', 'Farm data\ncompleteness'], ['2m 40s', 'Avg log time\nper visit'], ['17%', 'Yield\nimprovement']] }
  ];

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fineHover = window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches;

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function strip(h) { var d = document.createElement('div'); d.innerHTML = h || ''; return (d.textContent || '').replace(/\s+/g, ' ').trim(); }
  function sentences(t, max) {
    var parts = t.split(/(?<=[.!?])\s+/), out = '';
    for (var i = 0; i < parts.length; i++) { if ((out + ' ' + parts[i]).length > max && out) break; out = out ? out + ' ' + parts[i] : parts[i]; }
    return out;
  }

  /* ══════════ materials: seamless tiles generated in the browser ══════════
     Value noise at three scales (blotches, mottling, tooth) plus fibres,
     drawn 3×3 so the tile repeats without seams. */
  function tile(size, base, o, seed) {
    var r = rng(seed);
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d');
    g.fillStyle = 'rgb(' + base.join(',') + ')'; g.fillRect(0, 0, size, size);
    function noiseLayer(cells, alpha, light, dark) {
      // random cells plus a one-cell wrapped border, so smoothing blends across tile edges
      var vals = [], x, y;
      for (y = 0; y < cells; y++) for (x = 0; x < cells; x++) vals.push(r());
      var n = document.createElement('canvas'); n.width = n.height = cells + 2;
      var ng = n.getContext('2d'), img = ng.createImageData(cells + 2, cells + 2);
      for (y = 0; y < cells + 2; y++) for (x = 0; x < cells + 2; x++) {
        var v = vals[((y + cells - 1) % cells) * cells + ((x + cells - 1) % cells)], col = v > 0.5 ? light : dark, k = (y * (cells + 2) + x) * 4;
        img.data[k] = col[0]; img.data[k + 1] = col[1]; img.data[k + 2] = col[2]; img.data[k + 3] = Math.abs(v - 0.5) * 2 * 255;
      }
      ng.putImageData(img, 0, 0);
      g.save(); g.globalAlpha = alpha; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      var cs = size / cells;                       // draw so the border cells fall just outside the tile
      g.drawImage(n, -cs, -cs, size + cs * 2, size + cs * 2);
      g.restore();
    }
    var dark = o.darkTone || [120, 92, 60];
    noiseLayer(8, (o.blotch || 0.25) * 0.3, [255, 252, 244], dark);
    noiseLayer(24, (o.mottle || 0.18) * 0.55, [255, 252, 244], dark);
    noiseLayer(90, (o.mid || 0.1) * 0.8, [255, 255, 250], dark);
    var img = g.getImageData(0, 0, size, size), d = img.data, gr = o.grain || 10;
    for (var k = 0; k < d.length; k += 4) { var q = (r() - 0.5) * gr; d[k] += q; d[k + 1] += q; d[k + 2] += q; }
    g.putImageData(img, 0, 0);
    g.lineCap = 'round';
    for (var f = 0; f < (o.fibres || 0); f++) {
      var x = r() * size, y = r() * size, len = (o.fibreLen || 10) * (0.4 + r()), a = o.brushed ? (r() - 0.5) * 0.04 : r() * Math.PI;
      g.strokeStyle = r() < 0.55 ? 'rgba(' + (o.fibreDark || '110,84,52') + ',' + (0.05 + r() * 0.08).toFixed(3) + ')' : 'rgba(255,253,246,' + (0.08 + r() * 0.12).toFixed(3) + ')';
      g.lineWidth = 0.5 + r() * 0.7;
      for (var wx = -1; wx <= 1; wx++) for (var wy = -1; wy <= 1; wy++) {
        var ox = x + wx * size, oy = y + wy * size;
        g.beginPath(); g.moveTo(ox, oy);
        g.quadraticCurveTo(ox + Math.cos(a + 0.4) * len / 2, oy + Math.sin(a + 0.4) * len / 2, ox + Math.cos(a) * len, oy + Math.sin(a) * len);
        g.stroke();
      }
    }
    return 'url(' + c.toDataURL('image/jpeg', 0.9) + ')';
  }

  function makeMaterials(root) {
    var M = {
      paper:   tile(384, [240, 233, 218], { blotch: 0.22, mottle: 0.16, mid: 0.1, grain: 9, fibres: 700, fibreLen: 9, darkTone: [150, 120, 80] }, 3),
      manila:  tile(320, [221, 203, 164], { blotch: 0.3, mottle: 0.2, mid: 0.14, grain: 12, fibres: 600, fibreLen: 7, darkTone: [125, 95, 55] }, 7),
      manilaB: tile(320, [203, 184, 143], { blotch: 0.3, mottle: 0.2, mid: 0.14, grain: 12, fibres: 600, fibreLen: 7, darkTone: [110, 82, 46] }, 8),
      red:     tile(320, [214, 72, 50],   { blotch: 0.28, mottle: 0.18, mid: 0.12, grain: 12, fibres: 500, fibreLen: 7, darkTone: [120, 30, 20], fibreDark: '110,25,15' }, 9),
      kraft:   tile(320, [176, 146, 104], { blotch: 0.32, mottle: 0.22, mid: 0.16, grain: 14, fibres: 900, fibreLen: 8, darkTone: [90, 66, 38], fibreDark: '80,58,32' }, 11),
      board:   tile(320, [116, 111, 102], { blotch: 0.3, mottle: 0.22, mid: 0.16, grain: 14, fibres: 700, fibreLen: 9, darkTone: [40, 38, 34], fibreDark: '30,28,26' }, 13),
      metal:   tile(256, [192, 187, 176], { blotch: 0.15, mottle: 0.1, mid: 0.08, grain: 8, fibres: 900, fibreLen: 60, brushed: true, darkTone: [90, 88, 82], fibreDark: '70,68,62' }, 17)
    };
    for (var k in M) root.style.setProperty('--t-' + k, M[k]);
  }

  /* ── spring ── */
  function Spring(v, k, zeta) { this.v = v; this.t = v; this.vel = 0; this.k = k; this.c = 2 * zeta * Math.sqrt(k); }
  Spring.prototype.step = function (dt) {
    if (reduceMotion) { this.v = this.t; this.vel = 0; return false; }
    this.vel += (this.k * (this.t - this.v) - this.c * this.vel) * dt;
    this.v += this.vel * dt;
    if (Math.abs(this.t - this.v) < 0.05 && Math.abs(this.vel) < 0.05) { this.v = this.t; this.vel = 0; return false; }
    return true;
  };

  var S = null;

  /* ══════════ boxes ══════════ */
  function Box(el, kind, items) {
    this.el = el; this.kind = kind; this.items = items;
    this.filesEl = el.querySelector('.sg-files');
    this.order = items.map(function (_, i) { return i; });
    this.Hb = 600; this.Wb = 520;
    this.files = items.map(this.makeFile, this);
  }
  Box.prototype.makeFile = function (it, i) {
    var self = this, obs = this.kind === 'obs', r = rng(97 + i * 31 + (obs ? 500 : 0));
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sg-file sg-file--' + this.kind;
    var third = i % 3, sheets = 1 + Math.floor(r() * 3), sheetHtml = '';
    for (var s = 0; s < sheets; s++) {
      sheetHtml += '<i style="left:' + (5 + r() * 9).toFixed(1) + '%;right:' + (7 + r() * 12).toFixed(1) + '%;top:' + (-(2 + r() * 9)).toFixed(1) + 'px;transform:rotate(' + ((r() - 0.5) * 1.4).toFixed(2) + 'deg)"></i>';
    }
    var wear = 'radial-gradient(ellipse ' + (30 + r() * 40).toFixed(0) + '% ' + (20 + r() * 30).toFixed(0) + '% at ' + (r() * 100).toFixed(0) + '% ' + (r() * 100).toFixed(0) + '%,rgba(90,62,30,' + (0.07 + r() * 0.09).toFixed(2) + '),transparent 70%)';
    b.innerHTML =
      '<span class="sg-leaf-back"><span class="sg-tab ' + (obs ? 'sg-tab--third sg-tab--p' + third : 'sg-tab--wide') + '">' +
        (obs ? '<span class="sg-tab-txt">' + esc(it.platform.toUpperCase()) + '</span>' : '') + '<span class="sg-tab-no">' + pad(i + 1) + '</span></span></span>' +
      '<span class="sg-sheets">' + sheetHtml + '</span>' +
      '<span class="sg-leaf-front" style="--wear:' + wear + '">' +
        (obs ? '' : '<span class="sg-file-label">' + esc(it.tab) + '</span>') +
        '<span class="sg-file-hero"><span class="sg-file-title">' + esc(it.heroTitle) + '</span><span class="sg-file-sub">' + esc(it.heroSub) + '</span></span>' +
        '<span class="sg-file-dots" aria-hidden="true"></span>' +
      '</span>' +
      '<svg class="sg-file-clip" viewBox="0 0 24 60" aria-hidden="true"><path d="M7 20V8a5 5 0 0 1 10 0v40a7 7 0 0 1-14 0V14" fill="none" stroke="#8d8d89" stroke-width="2.6" stroke-linecap="round"/><path d="M7 20V8a5 5 0 0 1 10 0v40" fill="none" stroke="#efefe9" stroke-width=".8" stroke-linecap="round"/></svg>';
    b.setAttribute('aria-label', 'Open ' + (obs ? 'observation ' : 'case ') + pad(i + 1) + ': ' + it.name);
    b.style.setProperty('--jit', ((r() - 0.5) * 6).toFixed(1) + 'px');
    b.style.setProperty('--tilt', ((r() - 0.5) * 0.8).toFixed(2) + 'deg');
    b.style.setProperty('--tone', (0.95 + r() * 0.09).toFixed(3));
    this.filesEl.appendChild(b);
    var f = { el: b, i: i, it: it, box: this, y: new Spring(0, 170, 0.72), lift: new Spring(0, 260, 0.5), rot: new Spring(0, 200, 0.6),
      visible: true, hover: false, z: 0, depth: i };
    b.addEventListener('click', function () { select(self.kind, i, true); });
    if (fineHover) {
      b.addEventListener('mouseenter', function () { f.hover = true; self.aim(f); kick(); });
      b.addEventListener('mouseleave', function () { f.hover = false; self.aim(f); kick(); });
    }
    b.addEventListener('focus', function () { if (b.matches(':focus-visible')) { f.hover = true; self.aim(f); kick(); } });
    b.addEventListener('blur', function () { f.hover = false; self.aim(f); kick(); });
    return f;
  };
  Box.prototype.size = function (w, h) {
    this.Wb = w; this.Hb = h;
    this.el.style.width = w + 'px'; this.el.style.height = h + 'px';
    this.el.style.setProperty('--hb', h + 'px');
    this.restack();
  };
  Box.prototype.restack = function () {
    var Hb = this.Hb, self = this, obs = this.kind === 'obs';
    var vis = this.order.filter(function (i) { return self.files[i].visible; });
    var frontTop = Hb * (obs ? 0.4 : 0.36), topMost = Hb * (obs ? 0.03 : 0.0);
    var step = vis.length > 1 ? Math.min(Hb * 0.075, (frontTop - topMost) / (vis.length - 1)) : 0;
    vis.forEach(function (i, depth) {
      var f = self.files[i];
      f.depth = depth; f.y.t = frontTop - depth * step; f.z = 50 - depth;
      f.el.style.setProperty('--x', (obs ? 0 : depth * Math.min(9, self.Wb * 0.016)) + 'px');
      f.el.style.setProperty('--shade', (1 - Math.min(depth, 12) * (obs ? 0.016 : 0.035)).toFixed(3));
      f.el.classList.toggle('sg-file--front', depth === 0);
      f.el.tabIndex = 0; f.el.removeAttribute('aria-hidden');
    });
    this.files.forEach(function (f) {
      if (f.visible) return;
      f.y.t = Hb * 0.78; f.z = 1; f.depth = 99;
      f.el.style.setProperty('--x', '0px');
      f.el.classList.remove('sg-file--front'); f.el.tabIndex = -1; f.el.setAttribute('aria-hidden', 'true');
    });
    this.files.forEach(this.aim, this);
    var cnt = this.el.querySelector('.sg-plaque-s');
    if (cnt) cnt.textContent = pad(vis.length) + (obs ? (vis.length === 1 ? ' NOTE' : ' NOTES') : (vis.length === 1 ? ' RECORD' : ' RECORDS'));
  };
  Box.prototype.aim = function (f) {
    if (S && S.pulling === f) return;
    var front = f.depth === 0, lift = this.kind === 'obs' ? Math.max(20, this.Hb * 0.06) : Math.max(18, this.Hb * 0.035);
    f.lift.t = f.hover && f.visible ? (front ? -10 : -lift) : 0;
    f.rot.t = f.hover && f.visible ? -0.7 : 0;
  };
  Box.prototype.paint = function () {
    this.files.forEach(function (f) {
      f.el.style.transform = 'translate3d(calc(var(--x,0px) + var(--jit,0px)),' + (f.y.v + f.lift.v).toFixed(2) + 'px,0) rotate(calc(var(--tilt,0deg) + ' + f.rot.v.toFixed(3) + 'deg))';
      f.el.style.zIndex = f.z;
      f.el.classList.toggle('sg-file--sunk', !f.visible);
    });
  };

  /* ══════════ build ══════════ */
  function build() {
    var root = document.getElementById('sgRoot');
    if (!root || typeof projectData === 'undefined' || typeof fragmentData === 'undefined') return;
    makeMaterials(root);

    var projItems = CASES.map(function (c) {
      var p = projectData[c.idx];
      return { name: p.name, tab: c.tab, heroTitle: c.title, heroSub: p.subtitle, tags: c.tags };
    });
    var obsItems = fragmentData.map(function (f) {
      return { name: f.heading, platform: f.platform, heroTitle: f.platform.toUpperCase(), heroSub: f.heading.replace(/^[^:]+:\s*/, ''), tags: ['Product', 'Design'] };
    });
    S = {
      root: root, open: null, pulling: null, filter: 'All', timers: [], running: false, last: 0, boxes: {}
    };
    S.boxes.proj = new Box(document.getElementById('sgBoxProj'), 'proj', projItems);
    S.boxes.obs = new Box(document.getElementById('sgBoxObs'), 'obs', obsItems);

    [].forEach.call(root.querySelectorAll('.sg-filter'), function (btn) { btn.addEventListener('click', function () { setFilter(btn.dataset.filter); }); });
    document.getElementById('sgDossier').addEventListener('click', function (e) {
      var t = e.target.closest('[data-open]');
      if (t) openDetail(t.dataset.open, +t.dataset.n);
    });
    document.getElementById('sgClose').addEventListener('click', closeFile);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !S.open) return;
      var outer = document.getElementById('matOuter');
      if (outer && outer.classList.contains('mat-open')) return;     // the detail sheet closes first
      closeFile();
    });
    window.addEventListener('resize', function () { clearTimeout(S.rt); S.rt = setTimeout(function () { layout(); kick(); }, 120); });
    layout();
    eachFile(function (f) { f.y.v = f.y.t; });
    paint();
    markRed();
  }
  function eachFile(fn) { S.boxes.proj.files.forEach(fn); S.boxes.obs.files.forEach(fn); }

  /* ══════════ layout: closed = boxes side by side; open = boxes stacked left, dossier right ══════════ */
  function layout() {
    var stage = S.root.querySelector('.sg-stage'), dossier = document.getElementById('sgDossier');
    var sw = stage.clientWidth, sh = stage.clientHeight;
    var stack = sw < 760;
    S.root.classList.toggle('sg--stack', stack);
    var P = S.boxes.proj, O = S.boxes.obs;
    if (stack) {
      var w = Math.min(sw, 460), h = w * 1.12;
      P.size(w, h); O.size(w, h);
      P.el.style.transform = ''; O.el.style.transform = '';
      dossier.style.width = sw + 'px'; dossier.style.height = ''; dossier.style.left = ''; dossier.style.top = '';
      dossier.style.setProperty('--u', (sw / 520).toFixed(4) + 'px');
      return;
    }
    var gap = Math.max(28, sw * 0.04);
    var bw = Math.min((sw - gap) / 2, sh * 0.96 / 1.12), bh = bw * 1.12;
    P.size(bw, bh); O.size(bw, bh);
    var x0 = (sw - (bw * 2 + gap)) / 2, y0 = (sh - bh) / 2;
    var gv = 26, s = Math.min((sh - gv) / (bh * 2), (sw * 0.27) / bw);
    var colW = bw * s;
    if (S.open) {
      var top = (sh - (bh * s * 2 + gv)) / 2;
      P.el.style.transform = 'translate(0px,' + top.toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
      O.el.style.transform = 'translate(0px,' + (top + bh * s + gv).toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
    } else {
      P.el.style.transform = 'translate(' + x0.toFixed(1) + 'px,' + y0.toFixed(1) + 'px) scale(1)';
      O.el.style.transform = 'translate(' + (x0 + bw + gap).toFixed(1) + 'px,' + y0.toFixed(1) + 'px) scale(1)';
    }
    var left = colW + Math.max(36, sw * 0.045), avail = sw - left - 8;
    var dh = Math.min(sh * 0.9, avail / 1.3), dw = dh * 1.3;
    dossier.style.width = dw + 'px'; dossier.style.height = dh + 'px';
    dossier.style.left = (left + (avail - dw) / 2) + 'px'; dossier.style.top = ((sh - dh) / 2) + 'px';
    dossier.style.setProperty('--u', (dw / 860).toFixed(4) + 'px');
  }

  /* ══════════ select / close ══════════ */
  function select(kind, i, user) {
    if (!S) return;
    var box = S.boxes[kind], f = box.files[i];
    if (S.open && S.open.kind === kind && S.open.i === i) { flash(); return; }
    var wasOpen = !!S.open;
    S.timers.forEach(clearTimeout); S.timers = [];
    if (S.pulling && S.pulling !== f) { var pf = S.pulling; S.pulling = null; pf.lift.t = 0; pf.rot.t = 0; pf.box.restack(); }
    S.pulling = f;
    f.z = 90; f.lift.t = -box.Hb * 0.42; f.rot.t = -2.2;
    S.open = { kind: kind, i: i };
    kick();
    var D = reduceMotion ? 0 : 1;
    S.timers.push(setTimeout(function () {
      renderDossier(kind, i, wasOpen);
      S.root.classList.add('sg--open');
      layout(); markRed();
    }, 160 * D));
    S.timers.push(setTimeout(function () {
      box.order = [i].concat(box.order.filter(function (k) { return k !== i; }).sort(function (a, b) { return a - b; }));
      box.restack(); f.z = 90; kick();
    }, 300 * D));
    S.timers.push(setTimeout(function () {
      f.lift.t = 0; f.rot.t = 0; kick();
      S.timers.push(setTimeout(function () { S.pulling = null; box.restack(); box.aim(f); kick(); }, 380 * D));
    }, 560 * D));
    if (user === true && S.root.classList.contains('sg--stack')) {
      S.timers.push(setTimeout(function () {
        document.getElementById('sgDossier').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }, 650 * D));
    }
  }

  function closeFile() {
    if (!S || !S.open) return;
    S.open = null;
    S.root.classList.remove('sg--open');
    layout(); markRed();
    var outer = document.getElementById('matOuter');
    if (outer && outer.classList.contains('mat-open') && typeof matClose === 'function') matClose();
  }

  function markRed() {
    // red marks the open file; with nothing open, the projects box leads with its front folder
    eachFile(function (f) { f.el.classList.remove('sg-file--red'); });
    var t;
    if (S.open) t = S.boxes[S.open.kind].files[S.open.i];
    else {
      var P = S.boxes.proj, first = P.order.filter(function (k) { return P.files[k].visible; })[0];
      t = first != null ? P.files[first] : null;
    }
    if (t) t.el.classList.add('sg-file--red');
  }

  function flash() {
    var d = document.getElementById('sgDossier');
    d.classList.remove('sg-nudge'); void d.offsetWidth; d.classList.add('sg-nudge');
  }

  function setFilter(name) {
    S.filter = name;
    [].forEach.call(S.root.querySelectorAll('.sg-filter'), function (b) {
      var on = b.dataset.filter === name; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    ['proj', 'obs'].forEach(function (k) {
      var box = S.boxes[k];
      box.files.forEach(function (f) { f.visible = name === 'All' || f.it.tags.indexOf(name) >= 0; });
      box.el.classList.toggle('sg-box--empty', !box.files.some(function (f) { return f.visible; }));
      box.restack();
    });
    if (S.open && !S.boxes[S.open.kind].files[S.open.i].visible) closeFile();
    markRed(); kick();
  }

  /* ══════════ loop ══════════ */
  function kick() { if (S && !S.running) { S.running = true; S.last = 0; requestAnimationFrame(tick); } }
  function tick(now) {
    var dt = Math.min(0.04, (now - (S.last || now)) / 1000 || 0.016); S.last = now;
    var busy = false;
    eachFile(function (f) { busy = f.y.step(dt) | busy; busy = f.lift.step(dt) | busy; busy = f.rot.step(dt) | busy; });
    paint();
    if (busy) requestAnimationFrame(tick); else S.running = false;
  }
  function paint() { S.boxes.proj.paint(); S.boxes.obs.paint(); }

  /* ══════════ dossier pages ══════════ */
  function fit(title) { var l = title.length; return l <= 6 ? 84 : l <= 9 ? 70 : l <= 12 ? 58 : l <= 15 ? 50 : 44; }

  function leftPage(kind, i) {
    if (kind === 'obs') {
      var f = fragmentData[i];
      var body = strip(f.body);
      if (f.sub && body.indexOf(f.sub) === 0) body = body.slice(f.sub.length).trim();
      var note = sentences(body || f.sub, 380);
      return '<div class="sg-kicker">OBSERVATION ' + pad(i + 1) + ' / ' + pad(fragmentData.length) + '</div>' +
        '<h3 class="sg-title" style="--fs:' + fit(f.platform) + '">' + esc(f.platform.toUpperCase()) + '</h3>' +
        '<p class="sg-sub">' + esc(f.heading.replace(/^[^:]+:\s*/, '')) + '</p>' +
        '<div class="sg-label">THE SIGNAL</div><p class="sg-body">' + esc(f.sub) + '</p>' +
        '<div class="sg-label">THE NOTE</div><p class="sg-body">' + esc(note) + '</p>';
    }
    var c = CASES[i], p = projectData[c.idx];
    return '<div class="sg-kicker">CASE ' + pad(i + 1) + ' / ' + pad(CASES.length) + '</div>' +
      '<h3 class="sg-title" style="--fs:' + fit(c.title) + '">' + esc(c.title) + '</h3>' +
      '<p class="sg-sub">' + esc(p.subtitle) + '</p>' +
      '<div class="sg-label">' + c.problemLabel + '</div><p class="sg-body">' + esc(c.problem) + '</p>' +
      '<div class="sg-label">WHAT I BUILT</div><ul class="sg-list">' + c.built.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' +
      '<div class="sg-label">IMPACT</div><div class="sg-metrics">' + c.impact.map(function (m) {
        return '<div class="sg-metric"><strong>' + esc(m[0]) + '</strong><span>' + esc(m[1]).replace('\n', '<br>') + '</span></div>';
      }).join('') + '</div>';
  }

  function rightPage(kind, i) {
    if (kind === 'obs') {
      var f = fragmentData[i];
      var m = (f.body || '').match(/<img[^>]*src="([^"]+)"/);
      var src = f.img || (m && m[1]);
      var photo = src
        ? '<figure class="sg-photo sg-photo--big"><span class="sg-tape"></span><span class="sg-tape sg-tape--b"></span><img src="' + esc(src) + '" alt="" loading="lazy" decoding="async"><figcaption>' + esc(f.label) + '</figcaption></figure>'
        : '<div class="sg-card sg-card--big"><span class="sg-tape"></span><span class="sg-card-k">PATTERN</span><span class="sg-card-v">' + esc(f.label) + '</span></div>';
      return '<div class="sg-stamp">INTERFACE OBSERVATION</div><div class="sg-right-pad"></div>' + photo +
        '<button type="button" class="sg-read" data-open="fragment" data-n="' + i + '">Read the full note</button>';
    }
    var c = CASES[i], p = projectData[c.idx];
    var lead = String(p.desc).split(/(?<=\.)\s/)[0];
    var photo2 = p.img
      ? '<figure class="sg-photo"><span class="sg-tape"></span><img src="' + esc(p.img) + '" alt="" loading="lazy" decoding="async"></figure>'
      : '<div class="sg-card"><span class="sg-tape"></span><span class="sg-card-k">FILED UNDER</span><span class="sg-card-v">' + c.tags.map(esc).join(' / ') + '</span></div>';
    var flow = c.built.map(function (b, k) {
      return '<span class="sg-node' + (k === 1 ? ' sg-node--hot' : '') + '">' + esc(b.split(':')[0].split(' ').slice(0, 3).join(' ')) + '</span>';
    }).join('<i></i>');
    return '<div class="sg-stamp">PRODUCT CASE STUDY</div>' +
      '<div class="sg-preview"><span class="sg-preview-k">' + esc(c.title) + '</span><span class="sg-preview-t">' + esc(lead) + '</span><span class="sg-halftone" aria-hidden="true"></span></div>' +
      '<div class="sg-panels">' +
        '<div class="sg-panel"><span class="sg-panel-k">SYSTEM MAP</span><div class="sg-flow">' + flow + '</div></div>' +
        '<div class="sg-panel"><span class="sg-panel-k">IMPACT LEDGER</span><dl class="sg-ledger">' + c.impact.map(function (m) {
          return '<div><dt>' + esc(m[1]).replace('\n', ' ') + '</dt><dd>' + esc(m[0]) + '</dd></div>';
        }).join('') + '</dl></div>' +
      '</div>' + photo2 +
      '<button type="button" class="sg-read" data-open="project" data-n="' + c.idx + '">Read the full case</button>';
  }

  function renderDossier(kind, i, turn) {
    var L = document.getElementById('sgLeft'), R = document.getElementById('sgRight'), spread = document.getElementById('sgSpread');
    if (turn && !reduceMotion && !S.root.classList.contains('sg--stack')) {
      var leaf = document.createElement('div');
      leaf.className = 'sg-turn';
      leaf.innerHTML = '<div class="sg-turn-face sg-page sg-page--r">' + R.innerHTML + '</div>' +
                       '<div class="sg-turn-back sg-page sg-page--l">' + leftPage(kind, i) + '</div>';
      spread.appendChild(leaf);
      R.innerHTML = rightPage(kind, i);
      requestAnimationFrame(function () { requestAnimationFrame(function () { leaf.classList.add('is-turning'); }); });
      setTimeout(function () { L.innerHTML = leftPage(kind, i); }, 380);
      setTimeout(function () { if (leaf.parentNode) leaf.parentNode.removeChild(leaf); }, 840);
    } else {
      L.innerHTML = leftPage(kind, i); R.innerHTML = rightPage(kind, i);
    }
    var name = kind === 'obs' ? fragmentData[i].heading : CASES[i].tab;
    document.getElementById('sgDossier').setAttribute('aria-label', 'Open file: ' + name);
  }

  function openDetail(kind, n) {
    if (typeof matSelect !== 'function') return;
    matSelect(document.createElement('div'), kind, n);
  }

  /* entrance: folders drop into their boxes */
  function enter() {
    if (!S) return;
    if (S.open) { S.open = null; S.root.classList.remove('sg--open'); }
    layout(); markRed();
    if (reduceMotion) return;
    var all = [];
    eachFile(function (f) { f.y.v = f.y.t + f.box.Hb * 0.7; f.y.vel = 0; all.push(f); });
    paint();
    all.sort(function (a, b) { return b.depth - a.depth; }).forEach(function (f, k) {
      var t = f.y.t; f.y.t = f.y.v;
      setTimeout(function () { f.y.t = t; kick(); }, 240 + (f.box.kind === 'obs' ? 120 : 0) + Math.min(k, 26) * 34);
    });
    kick();
  }

  window.SignalArchive = { enter: enter, select: select, close: closeFile, setFilter: setFilter, isOpen: function () { return !!(S && S.open); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
