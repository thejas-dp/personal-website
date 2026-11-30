/* ═══════════════════════════════════════════════════════════════════
   SIGNAL — project file box + open dossier

   Folders sit in a box. Hover lifts a folder on a spring; clicking pulls
   it up out of the box, re-files it at the front and turns the dossier's
   page to that case. Filters sink non-matching folders into the box.
   The long-form case still opens in the existing detail panel.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* Summaries drawn from the existing case studies (projectData bodies). */
  var CASES = [
    { idx: 0, tab: 'GROWX', title: 'GROWX', tags: ['Product', 'Growth', 'AI', 'Experiments'],
      problemLabel: 'THE PROBLEM',
      problem: 'Growth teams spend 2–4 weeks on experiments that should take 2 days. Not because execution is hard, but because of the translation chain between intent and production.',
      built: ['Frontend module: a no-code canvas for UI variants', 'Backend module: visual logic for APIs and data', 'Frontend connected to backend, end to end', 'Targeting, traffic split, metrics and deploy in one session'],
      impact: [['87%', 'Time-to-launch\nreduction'], ['5.2×', 'Experiment\nvelocity'], ['74%', 'Shipped without\nengineering']] },
    { idx: 1, tab: 'LOOPX', title: 'LOOPX', tags: ['Product', 'Growth', 'AI'],
      problemLabel: 'THE PROBLEM',
      problem: 'D2C brands above ₹5 crore a month spend heavily on retention but apply it uniformly: the same discount reaches the loyal high-margin customer and the chronic returner.',
      built: ['Insights and Strategy agents', 'Segmentation and Offers agents', 'Playbook and Performance agents', 'A daily loop that runs without a human starting it'],
      impact: [['33%', 'High-margin churn\nreduction'], ['4–5×', 'Strategic\nthroughput'], ['3.35×', 'Monthly ROI\n(pilot brand)']] },
    { idx: 2, tab: 'PERFORMANCE SYSTEM', title: 'PERFORMANCE SYSTEM', tags: ['Product', 'Growth', 'Experiments'],
      problemLabel: 'THE PROBLEM',
      problem: 'InPrime’s field sales staff were dropping off after 3–6 months. Incentives were complex, changed often, and lived across Excel sheets and managers’ WhatsApp messages.',
      built: ['Live earnings visibility', 'Potential earnings and actionable guidance', 'Leaderboards and recognition', 'Built from discovery with the sales team'],
      impact: [['50→25%', 'Attrition of\nsalespeople'], ['~15%', 'Higher loan\ndisbursement'], ['2-3x', 'Account revenue\ngrowth']] },
    { idx: 3, tab: 'CONSUMER FLOWS', title: 'CONSUMER FLOWS', tags: ['Design', 'Growth'],
      problemLabel: 'CONTEXT',
      problem: 'Four consumer-facing flows shipped inside Niti AI’s B2B work, each for a different brand and a different job.',
      built: ['Dhan: educational investing stories', 'ApnaMart: discount and offer activation', 'Chalo Network: customer onboarding', 'Third Wave Coffee: new launch experience'],
      impact: [['+18%', 'Dhan story\ncompletion'], ['+15%', 'ApnaMart offer\nactivation'], ['+20pp', 'Chalo onboarding\ncompletion']] },
    { idx: 4, tab: 'TRUST', title: 'TRUST', tags: ['Product', 'Design'],
      problemLabel: 'THE PROBLEM',
      problem: 'NBFCs process hundreds to thousands of loan applications a day across distributed teams, and the coordination between those actors is almost entirely manual.',
      built: ['Role-based architecture', 'State machine for a structured lifecycle', 'Deviation engine', 'Document lifecycle management'],
      impact: [['41%', 'TAT\nreduction'], ['43%', 'Rework loop\nreduction'], ['1.8×', 'Applications per\nops user']] },
    { idx: 5, tab: 'STATEMENT ANALYZER', title: 'STATEMENT ANALYZER', tags: ['Product', 'AI', 'Design'],
      problemLabel: 'THE PROBLEM',
      problem: 'Underwriting depends on a borrower’s real cash flow. Traditionally a credit officer downloads a PDF bank statement and reviews it by hand.',
      built: ['Credit score dashboard', 'Advanced filter', 'Search suggestions', 'Component system'],
      impact: [['82%', 'Review time\nreduction'], ['67%', 'Analyst variance\nreduction'], ['44%', 'Missed irregularity\nreduction']] },
    { idx: 6, tab: 'HITHA AGRITECH', title: 'HITHA AGRITECH', tags: ['Product', 'Design'],
      problemLabel: 'THE PROBLEM',
      problem: 'Agricultural operations at scale run almost entirely without a reliable system of record. What field officers observe on a visit stays in notebooks and memory.',
      built: ['Farm tagging and profile system', 'Day-to-day activity logging', 'Crop stage tracking', 'Observation and issue flagging'],
      impact: [['84%', 'Farm data\ncompleteness'], ['2m 40s', 'Avg log time\nper visit'], ['17%', 'Yield\nimprovement']] },
    { obs: true, tab: 'ALL OBSERVATIONS', title: 'OBSERVATIONS', tags: ['Product', 'Design'] }
  ];

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fineHover = window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches;

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  /* ── locally generated surface textures (CSP allows data: images only) ── */
  function texture(kind, size, seed) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d'), img = g.createImageData(size, size), r = rng(seed), d = img.data, x, y, i;
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) {
      i = (y * size + x) * 4;
      var n = r(), v;
      // near-white so a multiply blend only adds tooth; metal is mid-grey for overlay
      if (kind === 'metal') v = 128 + (Math.sin(y * 0.9 + r() * 0.6) * 10) + (n - 0.5) * 26;
      else if (kind === 'card') v = 222 + (n - 0.5) * 46;
      else v = 236 + (n - 0.5) * 30;
      d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    g.globalAlpha = kind === 'metal' ? 0.12 : 0.1;
    for (i = 0; i < (kind === 'card' ? 900 : 500); i++) {     // fibres / scratches
      x = r() * size; y = r() * size;
      var len = (kind === 'metal' ? 20 + r() * 60 : 3 + r() * 12), a = kind === 'metal' ? (r() - 0.5) * 0.05 : r() * Math.PI;
      g.strokeStyle = kind === 'metal' ? (r() < 0.5 ? '#000' : '#fff') : (r() < 0.5 ? '#8a7350' : '#fff'); g.lineWidth = 0.6;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
    }
    return 'url(' + c.toDataURL('image/png') + ')';
  }

  /* ── spring helper ── */
  function Spring(v, k, zeta) { this.v = v; this.t = v; this.vel = 0; this.k = k; this.c = 2 * zeta * Math.sqrt(k); }
  Spring.prototype.step = function (dt) {
    if (reduceMotion) { this.v = this.t; this.vel = 0; return false; }
    this.vel += (this.k * (this.t - this.v) - this.c * this.vel) * dt;
    this.v += this.vel * dt;
    if (Math.abs(this.t - this.v) < 0.05 && Math.abs(this.vel) < 0.05) { this.v = this.t; this.vel = 0; return false; }
    return true;
  };

  var S = null;

  function build() {
    var root = document.getElementById('sgRoot');
    if (!root) return;
    var tex = {
      paper: texture('paper', 160, 11), card: texture('card', 160, 23), metal: texture('metal', 160, 37)
    };
    root.style.setProperty('--sg-paper', tex.paper);
    root.style.setProperty('--sg-card', tex.card);
    root.style.setProperty('--sg-metal', tex.metal);

    var filesEl = document.getElementById('sgFiles');
    var files = CASES.map(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sg-file'; b.dataset.i = i;
      var sub = c.obs ? 'Notes on products, distribution, and systems.' : projectData[c.idx].subtitle;
      b.innerHTML =
        '<span class="sg-file-tab"><span class="sg-file-no">' + pad(i + 1) + '</span></span>' +
        '<span class="sg-file-body">' +
          '<span class="sg-file-label">' + esc(c.tab) + '</span>' +
          '<span class="sg-file-hero"><span class="sg-file-title">' + esc(c.title) + '</span>' +
          '<span class="sg-file-sub">' + esc(sub) + '</span></span>' +
          '<span class="sg-file-dots" aria-hidden="true"></span>' +
        '</span>' +
        '<svg class="sg-file-clip" viewBox="0 0 24 60" aria-hidden="true"><path d="M7 20V8a5 5 0 0 1 10 0v40a7 7 0 0 1-14 0V14" fill="none" stroke="#9a9a96" stroke-width="2.4" stroke-linecap="round"/><path d="M7 20V8a5 5 0 0 1 10 0v40" fill="none" stroke="#e8e8e2" stroke-width=".8" stroke-linecap="round"/></svg>';
      b.setAttribute('aria-label', 'Open file ' + pad(i + 1) + ': ' + c.tab);
      filesEl.appendChild(b);
      var f = { el: b, i: i, c: c, y: new Spring(0, 160, 0.72), lift: new Spring(0, 260, 0.5), rot: new Spring(0, 200, 0.6),
        slot: i, visible: true, hover: false, z: 0 };
      b.addEventListener('click', function () { select(i, true); });
      if (fineHover) {
        b.addEventListener('mouseenter', function () { f.hover = true; aim(f); kick(); });
        b.addEventListener('mouseleave', function () { f.hover = false; aim(f); kick(); });
      }
      b.addEventListener('focus', function () { if (b.matches(':focus-visible')) { f.hover = true; aim(f); kick(); } });
      b.addEventListener('blur', function () { f.hover = false; aim(f); kick(); });
      return f;
    });

    S = { root: root, files: files, front: 0, order: files.map(function (f) { return f.i; }), filter: 'All',
      running: false, last: 0, pulling: -1, Hb: 600, W: 400, timers: [] };

    // filters
    [].forEach.call(root.querySelectorAll('.sg-filter'), function (btn) {
      btn.addEventListener('click', function () { setFilter(btn.dataset.filter); });
    });

    document.getElementById('sgDossier').addEventListener('click', function (e) {
      var t = e.target.closest('[data-open]');
      if (!t) return;
      var kind = t.dataset.open, n = +t.dataset.n;
      openDetail(kind, n);
    });

    window.addEventListener('resize', function () { clearTimeout(S.rt); S.rt = setTimeout(function () { layout(); kick(); }, 120); });
    layout();
    renderDossier(0, false);
    files.forEach(function (f) { f.y.v = f.y.t; });
    paint();
  }

  /* ── geometry ── */
  function layout() {
    var box = document.getElementById('sgBox'), stage = S.root.querySelector('.sg-stage');
    var dossier = document.getElementById('sgDossier');
    var sw = stage.clientWidth, sh = stage.clientHeight;
    var stack = sw < 760;
    S.root.classList.toggle('sg--stack', stack);
    var bw, bh;
    if (stack) {
      bw = Math.min(sw, 460); bh = bw * 1.12;
      box.style.width = bw + 'px'; box.style.height = bh + 'px';
      var dw = sw;
      dossier.style.width = dw + 'px'; dossier.style.height = '';
      dossier.style.setProperty('--u', (dw / 520).toFixed(4) + 'px');
    } else {
      // box : dossier ≈ 0.8 : 1.36 of the width, both as tall as fits
      var gap = Math.max(24, sw * 0.035);
      var dWant = (sw - gap) * 0.6, bWant = (sw - gap) * 0.4;
      var dh = Math.min(sh * 0.92, dWant / 1.3), dwid = dh * 1.3;
      bh = Math.min(sh * 0.98, bWant * 1.25); bw = Math.min(bWant, bh / 1.12);
      box.style.width = bw + 'px'; box.style.height = bh + 'px';
      dossier.style.width = dwid + 'px'; dossier.style.height = dh + 'px';
      dossier.style.setProperty('--u', (dwid / 860).toFixed(4) + 'px');
    }
    S.Hb = bh; S.W = bw;
    box.style.setProperty('--hb', bh + 'px');
    restack();
  }

  function restack() {
    var Hb = S.Hb, vis = S.order.filter(function (i) { return S.files[i].visible; });
    var frontTop = Hb * 0.36, topMost = Hb * 0.0;
    var step = vis.length > 1 ? Math.min(Hb * 0.075, (frontTop - topMost) / (vis.length - 1)) : 0;
    vis.forEach(function (i, depth) {
      var f = S.files[i];
      f.depth = depth; f.y.t = frontTop - depth * step; f.z = 40 - depth;
      f.el.style.setProperty('--x', (depth * Math.min(9, S.W * 0.016)) + 'px');
      f.el.style.setProperty('--shade', (1 - depth * 0.035).toFixed(3));
      f.el.classList.toggle('sg-file--front', depth === 0);
      f.el.tabIndex = 0; f.el.removeAttribute('aria-hidden');
    });
    S.files.forEach(function (f) {
      if (f.visible) return;
      f.y.t = Hb * 0.76; f.z = 1; f.depth = 99;   // sinks behind the front wall
      f.el.style.setProperty('--x', '0px');
      f.el.classList.remove('sg-file--front'); f.el.tabIndex = -1; f.el.setAttribute('aria-hidden', 'true');
    });
    S.files.forEach(aim);
    var cnt = document.getElementById('sgCount');
    if (cnt) cnt.textContent = pad(vis.length) + (vis.length === 1 ? ' RECORD' : ' RECORDS');
  }

  function aim(f) {
    if (S.pulling === f.i) return;                 // mid-pull: the sequence drives it
    var front = f.depth === 0;
    f.lift.t = f.hover && f.visible ? (front ? -10 : -Math.max(18, S.Hb * 0.035)) : 0;
    f.rot.t = f.hover && f.visible ? -0.7 : 0;
  }

  /* ── selection: pull out, re-file at the front, turn the page ── */
  function select(i, animate) {
    if (!S) return;
    var f = S.files[i];
    if (i === S.order[0] && S.pulling < 0) { flash(); return; }
    S.timers.forEach(clearTimeout); S.timers = [];
    S.pulling = i;
    f.z = 80; f.lift.t = -S.Hb * 0.4; f.rot.t = -2.2;
    kick();
    S.timers.push(setTimeout(function () { renderDossier(i, animate !== false); }, reduceMotion ? 0 : 160));
    if (animate === true && S.root.classList.contains('sg--stack')) {   // phone: bring the opened file into view
      S.timers.push(setTimeout(function () {
        document.getElementById('sgDossier').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }, 650));
    }
    S.timers.push(setTimeout(function () {
      S.order = [i].concat(S.order.filter(function (k) { return k !== i; }).sort(function (a, b) { return a - b; }));
      restack(); f.z = 80; kick();
    }, reduceMotion ? 0 : 280));
    S.timers.push(setTimeout(function () {
      f.lift.t = 0; f.rot.t = 0; kick();
      S.timers.push(setTimeout(function () { S.pulling = -1; restack(); aim(f); kick(); }, 380));
    }, reduceMotion ? 0 : 520));
  }

  function flash() {                                   // already open: nudge the dossier
    var d = document.getElementById('sgDossier');
    d.classList.remove('sg-nudge'); void d.offsetWidth; d.classList.add('sg-nudge');
  }

  function setFilter(name) {
    S.filter = name;
    [].forEach.call(S.root.querySelectorAll('.sg-filter'), function (b) {
      var on = b.dataset.filter === name; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    S.files.forEach(function (f) { f.visible = name === 'All' || f.c.tags.indexOf(name) >= 0; });
    restack(); kick();
    var front = S.order.filter(function (i) { return S.files[i].visible; })[0];
    if (front != null && front !== S.order[0]) select(front, 'quiet');
  }

  /* ── animation loop ── */
  function kick() { if (S && !S.running) { S.running = true; S.last = 0; requestAnimationFrame(tick); } }
  function tick(now) {
    var dt = Math.min(0.04, (now - (S.last || now)) / 1000 || 0.016); S.last = now;
    var busy = false;
    S.files.forEach(function (f) { busy = f.y.step(dt) | busy; busy = f.lift.step(dt) | busy; busy = f.rot.step(dt) | busy; });
    paint();
    if (busy) requestAnimationFrame(tick); else S.running = false;
  }
  function paint() {
    S.files.forEach(function (f) {
      f.el.style.transform = 'translate3d(var(--x,0px),' + (f.y.v + f.lift.v).toFixed(2) + 'px,0) rotate(' + f.rot.v.toFixed(3) + 'deg)';
      f.el.style.zIndex = f.z;
      f.el.classList.toggle('sg-file--sunk', !f.visible);
    });
  }

  /* ── dossier ── */
  function leftPage(i) {
    var c = CASES[i], n = pad(i + 1), total = pad(CASES.length);
    if (c.obs) {
      var list = fragmentData.slice(0, 10).map(function (f, k) {
        return '<li><button type="button" data-open="fragment" data-n="' + k + '"><span>' + pad(k + 1) + '</span>' + esc(f.heading) + '</button></li>';
      }).join('');
      return '<div class="sg-kicker">INDEX ' + n + ' / ' + total + '</div>' +
        '<h3 class="sg-title" style="--fs:' + fit(c.title) + '">' + esc(c.title) + '</h3>' +
        '<p class="sg-sub">Notes on products, distribution, and systems.</p>' +
        '<div class="sg-label">FILED NOTES</div><ol class="sg-obs">' + list + '</ol>';
    }
    var p = projectData[c.idx];
    return '<div class="sg-kicker">CASE ' + n + ' / ' + total + '</div>' +
      '<h3 class="sg-title" style="--fs:' + fit(c.title) + '">' + esc(c.title) + '</h3>' +
      '<p class="sg-sub">' + esc(p.subtitle) + '</p>' +
      '<div class="sg-label">' + c.problemLabel + '</div><p class="sg-body">' + esc(c.problem) + '</p>' +
      '<div class="sg-label">WHAT I BUILT</div><ul class="sg-list">' + c.built.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' +
      '<div class="sg-label">IMPACT</div><div class="sg-metrics">' + c.impact.map(function (m) {
        return '<div class="sg-metric"><strong>' + esc(m[0]) + '</strong><span>' + esc(m[1]).replace('\n', '<br>') + '</span></div>';
      }).join('') + '</div>';
  }
  function rightPage(i) {
    var c = CASES[i];
    if (c.obs) {
      var list = fragmentData.slice(10).map(function (f, k) {
        return '<li><button type="button" data-open="fragment" data-n="' + (k + 10) + '"><span>' + pad(k + 11) + '</span>' + esc(f.heading) + '</button></li>';
      }).join('');
      return '<div class="sg-stamp">INTERFACE OBSERVATIONS</div>' +
        '<div class="sg-right-pad"></div><ol class="sg-obs">' + list + '</ol>' +
        '<p class="sg-note">Pick any note to read the full observation.</p>';
    }
    var p = projectData[c.idx];
    var lead = String(p.desc).split(/(?<=\.)\s/)[0];
    var photo = p.img
      ? '<figure class="sg-photo"><span class="sg-tape"></span><img src="' + encodeURI(p.img) + '" alt="" loading="lazy" decoding="async"></figure>'
      : '<div class="sg-card"><span class="sg-tape"></span><span class="sg-card-k">FILED UNDER</span><span class="sg-card-v">' + c.tags.map(esc).join(' / ') + '</span></div>';
    var flow = c.built.slice(0, 4).map(function (b, k) {
      return '<span class="sg-node' + (k === 1 ? ' sg-node--hot' : '') + '">' + esc(b.split(':')[0].split(' ').slice(0, 3).join(' ')) + '</span>';
    }).join('<i></i>');
    return '<div class="sg-stamp">PRODUCT CASE STUDY</div>' +
      '<div class="sg-preview"><span class="sg-preview-k">' + esc(c.title) + '</span><span class="sg-preview-t">' + esc(lead) + '</span><span class="sg-halftone" aria-hidden="true"></span></div>' +
      '<div class="sg-panels">' +
        '<div class="sg-panel"><span class="sg-panel-k">SYSTEM MAP</span><div class="sg-flow">' + flow + '</div></div>' +
        '<div class="sg-panel"><span class="sg-panel-k">IMPACT LEDGER</span><dl class="sg-ledger">' + c.impact.map(function (m) {
          return '<div><dt>' + esc(m[1]).replace('\n', ' ') + '</dt><dd>' + esc(m[0]) + '</dd></div>';
        }).join('') + '</dl></div>' +
      '</div>' + photo +
      '<button type="button" class="sg-read" data-open="project" data-n="' + c.idx + '">Read the full case</button>';
  }
  function fit(title) { var l = title.length; return l <= 6 ? 84 : l <= 9 ? 70 : l <= 14 ? 52 : 44; }

  function renderDossier(i, animate) {
    var L = document.getElementById('sgLeft'), R = document.getElementById('sgRight');
    var spread = document.getElementById('sgSpread');
    if (animate && !reduceMotion && !S.root.classList.contains('sg--stack')) {
      // a leaf turns over the spine: old right page on its face, new left page on its back
      var leaf = document.createElement('div');
      leaf.className = 'sg-leaf';
      leaf.innerHTML = '<div class="sg-leaf-face sg-page sg-page--r">' + R.innerHTML + '</div>' +
                       '<div class="sg-leaf-back sg-page sg-page--l">' + leftPage(i) + '</div>';
      spread.appendChild(leaf);
      R.innerHTML = rightPage(i);
      requestAnimationFrame(function () { requestAnimationFrame(function () { leaf.classList.add('is-turning'); }); });
      setTimeout(function () { L.innerHTML = leftPage(i); }, 360);
      setTimeout(function () { leaf.remove(); }, 820);
    } else {
      L.innerHTML = leftPage(i); R.innerHTML = rightPage(i);
    }
    document.getElementById('sgDossier').setAttribute('aria-label', 'Open file: ' + CASES[i].tab);
  }

  function openDetail(kind, n) {
    if (typeof matSelect !== 'function') return;
    var stub = document.createElement('div');
    matSelect(stub, kind, n);
  }

  /* entrance: folders drop into the box one after another */
  function enter() {
    if (!S) return;
    layout();
    S.files.forEach(function (f, k) {
      if (reduceMotion) return;
      f.y.v = f.y.t + S.Hb * 0.7; f.y.vel = 0;
    });
    paint();
    S.files.slice().sort(function (a, b) { return b.depth - a.depth; }).forEach(function (f, k) {
      if (reduceMotion) return;
      var t = f.y.t; f.y.t = f.y.v;
      setTimeout(function () { f.y.t = t; kick(); }, 260 + k * 70);
    });
    kick();
  }

  window.SignalArchive = { enter: enter, select: select, setFilter: setFilter };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
