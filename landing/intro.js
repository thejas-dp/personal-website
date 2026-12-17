/* ═══════════════════════════════════════════════════════════════════
   LANDING — arrival animation for the home hero

   Adapted from the "ribbon" scroll effect on herasymenkox.com/connect,
   but played once when someone lands instead of being driven by scroll.
   The four nav words become a wall of repeating rows. The wall turns in
   perspective, zooms and tilts while each row streams sideways, then
   turns back and lands exactly on the real layout, which takes over
   invisibly. A 000 → 100 counter runs in the top bar and the small
   captions slide up at the end. CSS transforms only; no WebGL.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hash = location.hash.slice(1);
  if (reduce || (hash && hash !== 'page-home')) return;     // only for people landing on the home page
  var nav = document.getElementById('landingNav');
  if (!nav) return;

  var DURATION = 3400;
  var TURN = Math.PI / 4, PEAK = 1.32, TILT = 0.3, BANK = -0.16;
  var ROWS_OUT = 9;                                          // extra rows above and below the real four

  function bezier(x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    var cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      var lo = 0, hi = 1, t = x;
      for (var i = 0; i < 26; i++) { t = (lo + hi) / 2; if (((ax * t + bx) * t + cx) * t < x) lo = t; else hi = t; }
      return ((ay * t + by) * t + cy) * t;
    };
  }
  var SOFT = bezier(0.65, 0, 0.35, 1), RUN = bezier(0.35, 0.1, 0.65, 0.9);
  function span(p, a, b) { return p <= a ? 0 : p >= b ? 1 : (p - a) / (b - a); }
  function pad3(n) { return ('00' + n).slice(-3); }

  var rows = [].slice.call(nav.querySelectorAll('.ln-row'));
  var texts = rows.map(function (r) { return r.querySelector('.ln-main-text'); });
  if (texts.length < 2 || texts.some(function (t) { return !t; })) return;
  var caps = [].slice.call(nav.querySelectorAll('.ln-brand, .ln-label-col, .ln-num, .ln-disc-item'));

  nav.classList.add('ln-intro-on');                          // hides the real words and captions at once
  caps.forEach(function (el) { el.classList.add('ln-intro-cap'); });

  var overlay, wall, lines = [], counter, raf = 0, t0 = 0, done = false;

  function build() {
    var box = nav.getBoundingClientRect();
    var info = texts.map(function (t) {
      var r = t.getBoundingClientRect();
      return { x: r.left - box.left, y: r.top - box.top, h: r.height, word: t.textContent.replace(/\s+/g, ' ').trim() };
    });
    var cs = getComputedStyle(texts[0]);
    var fontSize = parseFloat(cs.fontSize), gap = fontSize * 0.3;
    var font = { fontFamily: cs.fontFamily, fontWeight: cs.fontWeight, fontSize: cs.fontSize, lineHeight: cs.lineHeight,
      letterSpacing: cs.letterSpacing, textTransform: cs.textTransform, color: cs.color };

    // width of each word, set inline, so the trains repeat with a clean period
    var meas = document.createElement('span');
    Object.assign(meas.style, font, { position: 'absolute', visibility: 'hidden', whiteSpace: 'nowrap' });
    nav.appendChild(meas);
    var widths = {};
    info.forEach(function (i) { meas.textContent = i.word; widths[i.word] = meas.getBoundingClientRect().width; });
    nav.removeChild(meas);

    overlay = document.createElement('div');
    overlay.className = 'ln-intro';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.style.perspective = Math.round(1.25 * Math.max(box.width, box.height)) + 'px';
    wall = document.createElement('div');
    wall.className = 'ln-intro-wall';
    overlay.appendChild(wall);

    var pitchY = (info[info.length - 1].y - info[0].y) / (info.length - 1);
    var widest = Math.max.apply(null, info.map(function (i) { return widths[i.word]; }));
    wall.style.transformOrigin = (info[0].x + widest / 2) + 'px ' + (info[0].y + (info[info.length - 1].y - info[0].y) / 2 + info[0].h / 2) + 'px';

    var COPIES = 15, HOME_COPY = 7;
    for (var k = -ROWS_OUT; k < info.length + ROWS_OUT; k++) {
      var src = info[((k % info.length) + info.length) % info.length];
      var home = k >= 0 && k < info.length;
      var period = widths[src.word] + gap;
      var line = document.createElement('div');
      line.className = 'ln-intro-line';
      Object.assign(line.style, font, { top: (info[0].y + k * pitchY) + 'px', height: src.h + 'px' });
      var spans = [];
      for (var c = 0; c < COPIES; c++) {
        var w = document.createElement('span');
        w.textContent = src.word;
        w.style.marginRight = gap + 'px';
        line.appendChild(w);
        spans.push(w);
      }
      wall.appendChild(line);
      var dist = home ? 0 : (k < 0 ? -k : k - info.length + 1);
      lines.push({ el: line, spans: spans, home: home, dist: dist, period: period, base: (home ? src.x : info[0].x) - HOME_COPY * period,
        // whole periods only, so every row lands looking exactly like its start
        travel: home ? 1 : 2 + (dist % 3), start: 0.03 + 0.02 * dist });
    }
    nav.appendChild(overlay);
    frame.W = box.width; frame.H = HOME_COPY;

    var bar = nav.querySelector('.ln-topbar');
    if (bar) {
      counter = document.createElement('span');
      counter.className = 'ln-intro-count';
      counter.setAttribute('aria-hidden', 'true');
      counter.textContent = 'P 000';
      bar.appendChild(counter);
    }
  }

  function frame(now) {
    if (!t0) t0 = now;
    var home = document.getElementById('page-home');
    if (home && home.classList.contains('sp-away')) { finish(); return; }   // they clicked through: skip ahead
    var p = Math.min(1, (now - t0) / DURATION);
    var a = SOFT(span(p, 0.06, 0.42)), b = SOFT(span(p, 0.58, 0.94)), mid = a - b;

    wall.style.transform = 'rotateZ(' + (BANK * mid) + 'rad) rotateX(' + (-TILT * mid) + 'rad) rotateY(' + (TURN * mid) + 'rad) scale(' + (1 + (PEAK - 1) * mid) + ')';
    lines.forEach(function (l) {
      var q = l.home ? SOFT(span(p, 0.3, 0.7)) : RUN(span(p, l.start, 1 - l.start));
      l.el.style.transform = 'translate3d(' + (l.base + l.travel * l.period * q) + 'px,0,0)';
      if (!l.home) {   // extra rows exist only while the wall moves: they fade in as it turns and out before it lands
        l.el.style.opacity = SOFT(span(p, 0.04, 0.16)) * (1 - SOFT(span(p, 0.84, 0.95)));
      }
      if (!l.home) return;
      // at rest a real row shows one word: its neighbours wait a screen away and slide in only while it moves
      var z = 1 - SOFT(span(p, 0.04, 0.34)), w = SOFT(span(p, 0.66, 0.96)), H = frame.H, W = frame.W;
      l.spans.forEach(function (sp, c) {
        var off = (c < H ? -W * z : c > H ? W * z : 0) + (c < H - 1 ? -W * w : c >= H ? W * w : 0);
        sp.style.transform = off ? 'translate3d(' + off + 'px,0,0)' : '';
      });
    });
    if (counter) counter.textContent = 'P ' + pad3(Math.round(p * 100));
    if (p >= 0.84 && !frame.capsShown) { frame.capsShown = true; showCaps(); }
    if (p >= 1) { finish(); return; }
    raf = requestAnimationFrame(frame);
  }

  function showCaps() {
    caps.forEach(function (el, i) {
      setTimeout(function () { el.classList.add('ln-intro-cap--in'); }, i * 55);
    });
  }

  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    // the real words take over with their letters already in place
    texts.forEach(function (t) {
      t.querySelectorAll('.ln-char').forEach(function (ch) { ch.style.transition = 'none'; ch.classList.add('ln-char--in'); });
    });
    void nav.offsetHeight;
    texts.forEach(function (t) { t.querySelectorAll('.ln-char').forEach(function (ch) { ch.style.transition = ''; }); });
    nav.classList.remove('ln-intro-on');
    if (!frame.capsShown) showCaps();
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    setTimeout(function () {
      caps.forEach(function (el) { el.classList.remove('ln-intro-cap', 'ln-intro-cap--in'); });
    }, 1400);
    if (counter) {
      counter.classList.add('ln-intro-count--out');
      setTimeout(function () { if (counter.parentNode) counter.parentNode.removeChild(counter); }, 900);
    }
  }

  function begin() {
    try { build(); } catch (e) { finish(); return; }
    raf = requestAnimationFrame(frame);
  }
  var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  fontsReady.then(function () { requestAnimationFrame(begin); });
})();
