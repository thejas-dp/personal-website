/* ═══════════════════════════════════════════════════════════════════
   PAGE TRANSITION — big blocks that flicker the next page in
   After unanim.studio. The screen is cut into large blocks (4 columns,
   rows 22.125rem tall; 2 × 2 on phones). Each block starts at a time set
   by its distance from where you clicked (55%) plus chance (45%), over
   1.7s, then runs the same flicker: dark, off, dark, off, dark; at 0.75s
   it switches to the next page, flickers dark twice more and settles.
   One block flashes white instead of dark. The next page shows through
   the switched blocks with a View Transition (a clip path built from
   them); without View Transitions the blocks cover the screen, the page
   changes, and they uncover it. Wraps navigateTo / showNav.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (typeof window.navigateTo !== 'function' || typeof window.showNav !== 'function') return;
  var html = document.documentElement;
  var hasVT = typeof document.startViewTransition === 'function';
  var DARK = '#140c0b', FLASH = '#ffffff', SPREAD = 1.7, TOTAL = 2.95;

  var cv = document.createElement('canvas');
  cv.className = 'pt-canvas';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d');
  var dpr = 1, W = 0, H = 0, cells = [], busy = false;
  var at = { x: innerWidth / 2, y: innerHeight / 2 };
  addEventListener('pointerdown', function (e) { at = { x: e.clientX, y: e.clientY }; }, { passive: true });
  addEventListener('keydown', function () { at = { x: innerWidth / 2, y: innerHeight / 2 }; }, { passive: true });

  function phone() { return matchMedia('(max-width: 767px)').matches; }
  function speed() { return phone() ? 0.6 : 1; }
  // [time, dark, next page]
  function steps(e) {
    return [[0, 1, 0], [0.07 * e, 0, 0], [0.15 * e, 1, 0], [0.22 * e, 0, 0], [0.3 * e, 1, 0],
            [0.75, 0, 1], [0.82, 1, 1], [0.9, 0, 1], [0.97, 1, 1], [1.05, 0, 1]];
  }
  function state(c, t) {
    var n = t - c.start;
    if (n < 0) return { dark: 0, next: 0, local: n };
    var r = c.steps[0];
    for (var i = 0; i < c.steps.length; i++) if (n >= c.steps[i][0]) r = c.steps[i];
    return { dark: r[1], next: r[2], local: n };
  }
  function grid() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var rem = parseFloat(getComputedStyle(html).fontSize) || 16;
    var cols = phone() ? 2 : 4, cw = W / cols, ch = phone() ? Math.ceil(H / 2) : 22.125 * rem, rows = Math.ceil(H / ch);
    var far = Math.max.apply(null, [[0, 0], [W, 0], [0, H], [W, H]].map(function (p) { return Math.hypot(p[0] - at.x, p[1] - at.y); }));
    cells = [];
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var x = c * cw, y = r * ch, d = Math.hypot(x + cw / 2 - at.x, y + ch / 2 - at.y) / far;
      cells.push({ x: x, y: y, w: cw, h: ch, start: (d * 0.55 + Math.random() * 0.45) * SPREAD, steps: steps(0.8 + Math.random() * 0.5) });
    }
    cells[Math.floor(Math.random() * cells.length)].flash = true;
  }
  var lastClip = '';
  function clip(p) {
    if (p === lastClip) return;
    lastClip = p;
    html.style.setProperty('--pt-clip', "path('" + (p || 'M0 0') + "')");
  }
  function draw(t, mode) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var p = '';
    cells.forEach(function (c) {
      var s = state(c, t), dark = s.dark, next = s.next;
      if (mode === 'cover') dark = s.local >= 0 && (next || dark);
      if (mode === 'reveal') next = 1;
      if (next && mode === 'vt') p += 'M' + c.x + ' ' + c.y + 'h' + (c.w + 1) + 'v' + (c.h + 1) + 'h' + (-c.w - 1) + 'Z';
      if (dark) { ctx.fillStyle = c.flash && s.local < 0.3 ? FLASH : DARK; ctx.fillRect(c.x, c.y, c.w + 1, c.h + 1); }
    });
    if (mode === 'vt') clip(p);
  }
  function run(from, to, mode) {
    return new Promise(function (done) {
      var dur = (to - from) * speed() * 1000, t0 = performance.now();
      (function frame(now) {
        var k = Math.min(1, (now - t0) / dur);
        draw(from + (to - from) * k, mode);
        if (k < 1) requestAnimationFrame(frame); else done();
      })(t0);
    });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  // the page change itself happens at once: the blocks are the animation
  function swap(fn) { html.classList.add('pt-now'); fn(); }
  function finish() {
    cv.classList.remove('on', 'named');
    ctx.clearRect(0, 0, cv.width, cv.height);
    html.style.removeProperty('--pt-clip'); lastClip = '';
    html.classList.remove('pt-now', 'pt-vt');
    busy = false;
  }

  function go(fn) {
    if (busy) { fn(); return; }
    busy = true;
    grid();
    cv.classList.add('on');
    if (hasVT) {
      cv.classList.add('named'); html.classList.add('pt-vt'); clip('');
      var vt;
      try {
        vt = document.startViewTransition(function () { swap(fn); return wait(90); });
      } catch (e) { swap(fn); finish(); return; }
      vt.ready.then(function () {
        html.classList.remove('pt-now');
        return run(0, TOTAL, 'vt');
      }).then(function () { if (vt.skipTransition) vt.skipTransition(); })
        .catch(function () {})
        .then(function () { return vt.finished.catch(function () {}); })
        .then(finish);
    } else {
      run(0, 2.45, 'cover').then(function () {
        swap(fn);
        return wait(120);
      }).then(function () {
        html.classList.remove('pt-now');
        cells.forEach(function (c) { c.start -= 0.75; });
        return run(0, 2.2, 'reveal');
      }).then(finish, finish);
    }
  }

  function activeId() { var a = document.querySelector('.spage.sp-active'); return a ? a.id : 'page-home'; }
  var nav = window.navigateTo, home = window.showNav;
  window.navigateTo = function (id) {
    if (id === activeId()) return nav(id);
    go(function () { nav(id); });
  };
  window.showNav = function () {
    if (activeId() === 'page-home') return home();
    go(function () { home(); });
  };
  window.navigateBack = window.showNav;
})();
