/* ═══════════════════════════════════════════════════════════════════
   ONE LONG SCROLL — see flow/flow.css
   1. the five pages become stacked sections; nav links scroll to them
   2. a timeline header: one link per section, each with a line that
      fills while you scroll through that section (santalarch.com)
   3. Experiences: a pinned strip that moves sideways as you scroll
      down; the company in front is white, the rest dim (santalarch
      services)
   4. Work: a numbered index; hovering a line swaps the big heading,
      number and kind through masked slides and changes the framed
      picture beside the list (crl-2026 library)
   5. picking a role or a work opens the existing detail full screen
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var html = document.documentElement;
  if (!html.classList.contains('flow')) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  var SECTIONS = [['page-about', '01', 'About'], ['page-ascent', '02', 'Experiences'], ['page-signal', '03', 'Work'], ['page-contact', '04', 'Contact']];
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  /* ───── 1. stacked sections ───── */
  var home = $('page-home');
  if (home) home.classList.remove('sp-away');
  [].forEach.call(document.querySelectorAll('.spage'), function (p) { p.classList.remove('sp-exit'); p.classList.add('sp-active'); });
  var ld = $('loader'); if (ld) ld.style.display = 'none';
  var ln = document.querySelector('.landing-nav'); if (ln) ln.classList.add('ln-revealed');
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  /* ───── 2. timeline header ───── */
  var tl = document.createElement('header');
  tl.className = 'tl';
  tl.innerHTML = '<a class="tl-brand" href="#page-home" aria-label="Thejas dp, back to the top"><b aria-hidden="true">+</b><span>Thejas dp</span></a>' +
    '<nav class="tl-nav" aria-label="Sections">' + SECTIONS.map(function (s) {
      return '<a class="tl-link" href="#' + s[0] + '" data-s="' + s[0] + '"><span class="tl-n">' + s[1] + '</span>' +
        '<span class="tl-l"><span>' + s[2] + '</span><span aria-hidden="true">' + s[2] + '</span></span><i class="tl-p" aria-hidden="true"><b></b></i></a>';
    }).join('') + '</nav>';
  document.body.insertBefore(tl, document.body.firstChild);
  var links = [].slice.call(tl.querySelectorAll('.tl-link'));

  /* ───── overlays: the old detail panels ───── */
  var asc = $('ascentOuter'), mat = $('matOuter');
  function overlayOpen() { return (asc && asc.classList.contains('ascent-open')) || (mat && mat.classList.contains('mat-open')); }
  function closeOverlays() {
    if (mat && mat.classList.contains('mat-open') && typeof matClose === 'function') matClose();
    if (asc && asc.classList.contains('ascent-open') && typeof ascentClose === 'function') ascentClose();
  }
  var lockObs = new MutationObserver(function () { html.classList.toggle('ovl', !!overlayOpen()); });
  if (asc) lockObs.observe(asc, { attributes: true, attributeFilter: ['class'] });
  if (mat) lockObs.observe(mat, { attributes: true, attributeFilter: ['class'] });
  // the back buttons read as plain "close"
  [].forEach.call(document.querySelectorAll('.ad-back, .md-back'), function (b) { b.textContent = '× Close'; });

  /* navigation = scrolling */
  var routing = false;
  function goTo(id, instant) {
    var y = 0;
    if (id && id !== 'page-home') { var el = $(id); if (!el) return; y = el.getBoundingClientRect().top + window.pageYOffset; }
    window.scrollTo({ top: y, behavior: instant || reduce ? 'auto' : 'smooth' });
  }
  window.navigateTo = function (id) {
    closeOverlays();
    goTo(id);
    if (!routing && location.hash !== '#' + id) history.pushState({ page: id }, '', '#' + id);
  };
  window.showNav = window.navigateBack = function () { window.navigateTo('page-home'); };
  // anchor clicks to sections are handled here (no jump, smooth scroll, one history entry)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#page-"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var id = a.getAttribute('href').slice(1);
    if (!$(id)) return;
    e.preventDefault();
    e.stopPropagation();
    window.navigateTo(id);
  }, true);
  // Esc closes an open detail; it never jumps the page
  window.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    e.stopImmediatePropagation();
    closeOverlays();
  }, true);

  /* ───── 3. Experiences: pinned sideways strip ───── */
  var xp = null;
  (function () {
    var holder = asc && asc.parentNode;
    if (!holder || typeof ASCENT_JOBS === 'undefined') return;
    var jobs = ASCENT_JOBS, N = jobs.length;
    var rows = [].slice.call(asc.querySelectorAll('.ao-row'));
    var sec = document.createElement('section');
    sec.className = 'xp';
    sec.style.setProperty('--xp-n', N);
    sec.setAttribute('aria-label', 'Experiences');
    sec.innerHTML =
      '<div class="xp-pin">' +
        '<div class="xp-top"><span>02 — Experiences</span><span>Scroll ↓</span></div>' +
        '<div class="xp-stage">' +
          '<div class="xp-track">' +
            '<h2 class="xp-slot xp-intro on">Where I have worked</h2>' +
            jobs.map(function (j, i) { return '<button type="button" class="xp-slot xp-t" data-i="' + i + '"><span class="xp-t-name">' + esc(j.name) + '</span><sup>' + pad(i + 1) + '</sup></button>'; }).join('') +
          '</div>' +
          '<div class="xp-info">' +
            '<div class="xp-card on" data-c="0"><p class="xp-role">' + N + ' companies, almost 4 years</p><p class="xp-meta">AI · Fintech · Growth · Design</p>' +
              '<p class="xp-desc">From design intern to founding member. Keep scrolling to move through each role, or open one for the full record.</p></div>' +
            jobs.map(function (j, i) {
              return '<div class="xp-card" data-c="' + (i + 1) + '"><p class="xp-role">' + esc(j.role) + '</p>' +
                '<p class="xp-meta">' + esc(j.period) + ' · ' + esc(j.location) + '</p>' +
                '<p class="xp-desc">' + esc(j.desc) + '</p>' +
                '<button type="button" class="xp-open" data-i="' + i + '">Open the full record <span aria-hidden="true">↗</span></button></div>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="xp-foot"><i class="xp-rail" aria-hidden="true"><b></b></i><p class="xp-count" aria-live="polite"><span class="xp-cur">00</span><small>/ ' + pad(N) + '</small></p></div>' +
      '</div>';
    holder.insertBefore(sec, asc);
    var track = sec.querySelector('.xp-track');
    var slots = [].slice.call(track.children);
    var cards = [].slice.call(sec.querySelectorAll('.xp-card'));
    var cur = sec.querySelector('.xp-cur');
    var rail = sec.querySelector('.xp-rail');
    var offs = [];
    function measure() { offs = slots.map(function (s) { return s.offsetLeft - slots[0].offsetLeft; }); }
    function open(i) { if (typeof ascentSelect === 'function' && rows[i]) ascentSelect(rows[i], i); }
    sec.addEventListener('click', function (e) {
      var b = e.target.closest('[data-i]');
      if (b) open(+b.dataset.i);
    });
    var active = -1;
    xp = {
      measure: measure,
      update: function (vh) {
        var top = sec.getBoundingClientRect().top;
        var pos = clamp(-top / vh - 0.2, 0, N);              // 0 = intro, 1..N = companies
        var i = Math.floor(pos), f = pos - i;
        var e = f < 0.22 ? 0 : f > 0.78 ? 1 : (function (t) { return t * t * (3 - 2 * t); })((f - 0.22) / 0.56);   // rests on each one
        var x = i >= N ? offs[N] : offs[i] + (offs[i + 1] - offs[i]) * e;
        track.style.transform = 'translate3d(' + (-x).toFixed(1) + 'px,0,0)';
        rail.style.setProperty('--p', (pos / N).toFixed(4));
        var a = Math.round(i + e);
        if (a !== active) {
          active = a;
          slots.forEach(function (s, k) { s.classList.toggle('on', k === a); });
          cards.forEach(function (c, k) { c.classList.toggle('on', k === a); });
          cur.textContent = pad(a);
        }
      }
    };
  })();

  /* ───── 4. Work: index + big heading ───── */
  var wk = null;
  (function () {
    var holder = mat && mat.parentNode;
    if (!holder || typeof projectData === 'undefined' || typeof fragmentData === 'undefined') return;
    var items = projectData.map(function (p, i) {
      return { kind: 'project', i: i, name: p.name, title: p.subtitle, sub: p.subtitle, img: p.img, logo: (typeof BRAND_LOGOS !== 'undefined') && BRAND_LOGOS[String(p.name).toLowerCase()], tag: 'Case study' };
    }).concat(fragmentData.map(function (f, i) {
      return { kind: 'fragment', i: i, name: f.platform, title: f.label, sub: f.heading, img: f.img, logo: (typeof BRAND_LOGOS !== 'undefined') && BRAND_LOGOS[String(f.platform).toLowerCase()], tag: 'Observation' };
    }));
    var NP = projectData.length;
    function row(it, k) {
      return '<li><button type="button" class="wk-r" data-k="' + k + '">' +
        '<span class="wk-c wk-c-n">' + pad(k + 1) + '</span><span class="wk-c wk-c-a">' + esc(it.name) + '</span>' +
        '<span class="wk-c wk-c-t">' + esc(it.title) + '</span><span class="wk-c wk-c-k">' + it.tag + '</span></button></li>';
    }
    var sec = document.createElement('section');
    sec.className = 'wk';
    sec.setAttribute('aria-label', 'Work');
    sec.innerHTML =
      '<div class="wk-head">' +
        '<div class="wk-left"><p class="wk-kicker">03 — Work <span>· ' + items.length + '</span></p><div class="wk-num rl"></div></div>' +
        '<div class="wk-mid"><h2 class="wk-name rl"></h2><p class="wk-sub rl"></p></div>' +
        '<div class="wk-right"><div class="wk-kind rl"></div></div>' +
      '</div>' +
      '<div class="wk-body">' +
        '<ol class="wk-list">' +
          '<li class="wk-group" aria-hidden="true"><span>Case studies</span><span>' + pad(NP) + '</span></li>' +
          items.slice(0, NP).map(function (it, k) { return row(it, k); }).join('') +
          '<li class="wk-group" aria-hidden="true"><span>Observations</span><span>' + pad(items.length - NP) + '</span></li>' +
          items.slice(NP).map(function (it, k) { return row(it, k + NP); }).join('') +
        '</ol>' +
        '<aside class="wk-aside" aria-hidden="true"><div class="wk-card"><div class="wk-frame"></div><p class="wk-cap"><span class="wk-cap-a"></span><span class="wk-cap-b"></span></p></div></aside>' +
      '</div>';
    holder.insertBefore(sec, mat);

    function Reel(el) { this.el = el; this.cur = null; }
    Reel.prototype.set = function (h, down) {
      if (this.cur && this.cur.innerHTML === h) return;
      var n = document.createElement('span');
      n.className = 'rl-i';
      n.innerHTML = h;
      var o = this.cur;
      this.cur = n;
      if (!o || reduce) { this.el.innerHTML = ''; this.el.appendChild(n); return; }
      n.classList.add('rl-pre'); if (down) n.classList.add('rl-down');
      this.el.appendChild(n);
      void n.offsetWidth;
      n.classList.remove('rl-pre', 'rl-down');
      o.classList.add('rl-out'); if (down) o.classList.add('rl-down');
      setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 800);
    };
    var rNum = new Reel(sec.querySelector('.wk-num')), rName = new Reel(sec.querySelector('.wk-name')),
        rSub = new Reel(sec.querySelector('.wk-sub')), rKind = new Reel(sec.querySelector('.wk-kind'));
    var nameEl = sec.querySelector('.wk-name');
    var frame = sec.querySelector('.wk-frame'), card = sec.querySelector('.wk-card');
    var capA = sec.querySelector('.wk-cap-a'), capB = sec.querySelector('.wk-cap-b');
    var btns = [].slice.call(sec.querySelectorAll('.wk-r'));
    var pics = items.map(function (it) {
      var d = document.createElement('div');
      if (it.img) { d.className = 'wk-pic'; d.innerHTML = '<img alt="" loading="lazy" decoding="async" src="' + encodeURI(it.img) + '">'; }
      else if (it.logo) { d.className = 'wk-pic logo'; d.innerHTML = '<img alt="" loading="lazy" decoding="async" src="' + it.logo.src + '">'; }
      else { d.className = 'wk-pic word'; d.textContent = it.name; }
      frame.appendChild(d);
      return d;
    });
    var active = -1;
    function show(k) {
      if (k === active || !items[k]) return;
      var down = k < active;
      var it = items[k];
      if (active >= 0) { btns[active].classList.remove('on'); pics[active].classList.remove('on'); }
      active = k;
      btns[k].classList.add('on');
      pics[k].classList.add('on');
      var len = String(it.name).length;
      nameEl.style.setProperty('--fit', len <= 11 ? 1 : len <= 16 ? 0.78 : len <= 24 ? 0.6 : 0.48);
      rNum.set(pad(k + 1), down);
      rName.set(esc(it.name), down);
      rSub.set(esc(it.sub), down);
      rKind.set(it.kind === 'project' ? 'Case<br>study' : 'Obser&shy;vation', down);
      capA.textContent = it.tag + ' ' + pad(it.i + 1);
      capB.textContent = it.name;
      card.style.setProperty('--rot', ((k % 3) - 1) * 1.2 + 'deg');
    }
    sec.addEventListener('mouseover', function (e) { var b = e.target.closest('.wk-r'); if (b) show(+b.dataset.k); });
    sec.addEventListener('focusin', function (e) { var b = e.target.closest('.wk-r'); if (b) show(+b.dataset.k); });
    sec.addEventListener('click', function (e) {
      var b = e.target.closest('.wk-r');
      if (!b || typeof matSelect !== 'function') return;
      var it = items[+b.dataset.k];
      show(+b.dataset.k);
      matSelect(b, it.kind, it.i);
    });
    show(0);
    var head = sec.querySelector('.wk-head');
    wk = {
      // touch screens have no hover: the line just under the heading is the active one
      update: function () {
        if (!coarse) return;
        var line = head.getBoundingClientRect().bottom + 24, best = -1, bd = 1e9;
        btns.forEach(function (b, k) { var r = b.getBoundingClientRect(); var d = Math.abs(r.top + r.height / 2 - line); if (d < bd) { bd = d; best = k; } });
        if (best >= 0 && bd < 120) show(best);
      }
    };
  })();

  /* ───── scroll: timeline, strip, hash ───── */
  var secs = SECTIONS.map(function (s) { return $(s[0]); });
  var current = null, ticking = false;
  function update() {
    ticking = false;
    var vh = window.innerHeight, mid = vh * 0.5, now = null;
    secs.forEach(function (el, k) {
      if (!el) return;
      var r = el.getBoundingClientRect();
      var p = clamp((mid - r.top) / Math.max(1, r.height), 0, 1);
      links[k].style.setProperty('--p', p.toFixed(4));
      if (r.top <= mid) now = SECTIONS[k][0];
    });
    if (now !== current) {
      current = now;
      links.forEach(function (a) { if (a.dataset.s === now) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
      if (!overlayOpen()) history.replaceState(history.state, '', now ? '#' + now : location.pathname + location.search);
    }
    if (xp) xp.update(vh);
    if (wk) wk.update();
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', function () { if (xp) xp.measure(); req(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (xp) xp.measure(); update(); });
  if (xp) xp.measure();

  /* back / forward and typed hashes */
  function route() {
    var id = location.hash.slice(1) || 'page-home';
    if (id !== 'page-home' && !$(id)) return;
    routing = true; closeOverlays(); goTo(id); routing = false;
  }
  window.addEventListener('popstate', function (e) { e.stopImmediatePropagation(); route(); }, true);
  window.addEventListener('hashchange', function (e) { e.stopImmediatePropagation(); route(); }, true);
  var start = location.hash.slice(1);
  goTo(start && $(start) ? start : 'page-home', true);
  update();
})();
