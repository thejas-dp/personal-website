/* ═══════════════════════════════════════════════════════════════════
   ABOUT — 04 Approach: where I operate
   Four disciplines as a Venn diagram, drawn like the flower in the
   process section: low-resolution, 8×8 Bayer dither, hard pixels, the
   site's near-black dots. More circles over a point, more dots there.
   A tall section with a full-screen panel pinned inside it; the scroll
   through it walks seven steps:
     0  intro — four circles, apart
     1–4 people, design, engineering, business — each one fills in turn
     5  none is enough alone — the circles slide together
     6  product — they close in and the centre turns solid white
   Positions and densities follow the scroll continuously (eased, as the
   flower does); the text on the left changes per step and rises in.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var sec = document.getElementById('auVenn');
  if (!sec) return;
  var scroller = sec.closest('.asp-right');
  var page = document.getElementById('page-about');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pin = sec.querySelector('.au-vn-pin');
  var box = sec.querySelector('.au-vn-text');
  var fig = sec.querySelector('.au-vn-fig');
  var cv = sec.querySelector('.au-vn-cv');
  var tags = [].slice.call(sec.querySelectorAll('.au-vn-t'));
  var core = sec.querySelector('.au-vn-core');
  var roll = sec.querySelector('.au-vn-roll');

  function esc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  var STEPS = [
    { k: 'Where I operate', t: 'Four things', d: ['Good products need four things to be true at once.', 'I work across all four.'] },
    { k: 'Understanding desirability', t: 'People', d: ['Users, their needs, behaviour and frustrations —', 'and which problems are worth solving.'],
      q: 'Are we solving something people actually need?' },
    { k: 'Creating the experience', t: 'Design', d: ['Turning problems into clear workflows', 'and interactions people understand and use.'],
      q: 'Can people use this effectively?' },
    { k: 'Establishing feasibility', t: 'Engineering', d: ['Technology, architecture and constraints —', 'how an idea becomes a working product.'],
      q: 'Can we actually build this, and build it well?' },
    { k: 'Establishing viability', t: 'Business', d: ['Commercial value, business models, growth,', 'resources and what the company needs first.'],
      q: 'Does this create sustainable value?' },
    { k: 'None is enough alone', t: 'Alone', l: [
        ['People without engineering', 'ideas people want that cannot be built.'],
        ['Engineering without people', 'impressive technology nobody needs.'],
        ['Design without business', 'beautiful experiences with no model behind them.'],
        ['Business without design', 'viable ideas that are hard to use.'] ] },
    { k: 'Where they meet', t: 'Product', d: ['My work has spanned product, design, enterprise AI, operations and growth.', 'I don\'t treat them as separate jobs — they are parts of the same problem.', 'Systems thinking is the thread: seeing how a decision in one moves the other three.'],
      s: 'I don\'t look at product as a single discipline. I look at it as the intersection of people, design, engineering and business.' }
  ];
  var N = STEPS.length;
  var PER = 1.15;                               // screens of scroll per step

  roll.innerHTML = STEPS.map(function (s, k) { return '<span>' + (k < 9 ? '0' : '') + (k + 1) + '</span>'; }).join('');
  var digits = [].slice.call(roll.children);

  function ml(x, n, cls) { return '<span class="au-ml' + (cls ? ' ' + cls : '') + '" style="--n:' + n + '"><span>' + x + '</span></span>'; }
  var cur = -1;
  function show(k) {
    if (k === cur) return;
    var up = k > cur; cur = k;
    var st = STEPS[k], n = 0, h = '';
    h += '<p class="au-vn-k">' + ml(esc(st.k), n++) + '</p>';
    h += '<h3 class="au-vn-h">' + ml(esc(st.t), n++) + '</h3>';
    if (st.d) h += '<p class="au-vn-d">' + st.d.map(function (x) { return ml(esc(x), n++); }).join('') + '</p>';
    if (st.q) h += '<div class="au-vn-q"><p class="au-vn-qk">' + ml('The question', n++) + '</p><p class="au-vn-qv">' + ml(esc(st.q), n++) + '</p></div>';
    if (st.l) h += '<ul class="au-vn-l">' + st.l.map(function (x) { return '<li>' + ml('<b>' + esc(x[0]) + '</b> ' + esc(x[1]), n++) + '</li>'; }).join('') + '</ul>';
    if (st.s) h += '<p class="au-vn-s">' + ml(esc(st.s), n++) + '</p>';
    box.innerHTML = h;
    sec.classList.toggle('au-vn-down', !up);
    sec.classList.remove('au-vn-swap'); void sec.offsetWidth; sec.classList.add('au-vn-swap');
    digits.forEach(function (el, v) { el.style.transform = 'translateY(' + (v - k) * 100 + '%)'; });
    tags.forEach(function (el, i) { el.classList.toggle('on', k === i + 1); });
  }

  // ── the diagram ──
  var R = 200;                                   // render resolution (square)
  cv.width = R; cv.height = R;
  var ctx = cv.getContext('2d');
  var img = ctx.createImageData(R, R), px = img.data;
  var B = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,
           3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
  var DIR = [[-1, -1], [1, -1], [-1, 1], [1, 1]];   // people, design, engineering, business
  var RAD = 0.215;
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t); return t * t * (3 - 2 * t); }
  // how far each circle sits from the middle, by step position f (0…N)
  function spread(f) {
    if (f < 4.4) return lerp(0.262, 0.245, f / 4.4);
    if (f < 5.3) return lerp(0.245, 0.125, smooth((f - 4.4) / 0.9));
    if (f < 5.6) return 0.125;
    return lerp(0.125, 0.07, smooth((f - 5.6) / 0.8));
  }
  function activity(f, i) { return smooth(1 - Math.abs(f - (i + 1.5)) * 1.5); }
  function render(f) {
    var d = spread(f), act = [0, 1, 2, 3].map(function (i) { return activity(f, i); });
    var glow = smooth((f - 5.75) / 0.6), quiet = smooth((f - 4.6) / 0.6);
    var C = DIR.map(function (v) { return [0.5 + v[0] * d, 0.5 + v[1] * d]; });
    var r2 = RAD * RAD;
    for (var y = 0, o = 0; y < R; y++) {
      var fy = (y + 0.5) / R;
      for (var x = 0; x < R; x++, o += 4) {
        var fx = (x + 0.5) / R, dens = 0, inAll = 0;
        for (var i = 0; i < 4; i++) {
          var dx = fx - C[i][0], dy = fy - C[i][1], q = dx * dx + dy * dy;
          if (q < r2) {
            inAll++;
            var rim = clamp((1 - Math.sqrt(q) / RAD) * 9);   // a thin soft edge, so circles read as circles
            dens += (0.16 + 0.5 * act[i] * (1 - quiet)) * (0.55 + 0.45 * rim);
          }
        }
        var th = B[(y & 7) * 8 + (x & 7)];
        if (inAll === 4 && glow > 0 && glow * 64 > th) { px[o] = 255; px[o + 1] = 255; px[o + 2] = 255; px[o + 3] = 255; continue; }
        var on = dens > 0 && Math.min(1, dens) * 64 > th;
        px[o] = 20; px[o + 1] = 12; px[o + 2] = 11; px[o + 3] = on ? 255 : 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    // labels sit in each circle's outer lobe
    tags.forEach(function (el, i) {
      var lx = C[i][0] + DIR[i][0] * RAD * 0.42, ly = C[i][1] + DIR[i][1] * RAD * 0.42;
      el.style.left = (lx * 100) + '%'; el.style.top = (ly * 100) + '%';
      el.style.setProperty('--a', (0.55 + 0.45 * Math.max(act[i], quiet)).toFixed(3));
    });
    core.style.setProperty('--g', glow.toFixed(3));
  }

  // ── scroll ──
  function H() { return scroller.clientHeight; }
  function layout() {
    sec.style.height = (H() * (N * PER + 0.6)) + 'px';
    pin.style.height = H() + 'px';
  }
  function top0() { return sec.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop; }
  var target = 0, shown = -1, last = 0, running = false, drawn = -1, ticking = false;
  function frame(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    if (shown < 0) shown = target; else shown += (target - shown) * (1 - Math.exp(-dt * 6));
    if (Math.abs(target - shown) < 1e-3) shown = target;
    if (Math.abs(shown - drawn) > 1e-4) { drawn = shown; render(shown); }
    if (running && shown !== target) requestAnimationFrame(frame); else running = false;
  }
  function update() {
    ticking = false;
    var h = H(), run = sec.offsetHeight - h, y = scroller.scrollTop - top0();
    var p = Math.max(0, Math.min(1, y / run));
    var f = p * N;
    show(Math.min(Math.floor(f), N - 1));
    var vis = y > -h && y < run + h;
    sec.classList.toggle('au-vn-in', vis);
    target = Math.min(f, N);
    if (!vis || !page.classList.contains('sp-active')) { shown = target; return; }
    if (reduce) { shown = target; render(shown); return; }
    if (!running) { running = true; last = 0; requestAnimationFrame(frame); }
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  scroller.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', function () { layout(); req(); });
  new MutationObserver(function () { if (page.classList.contains('sp-active')) { layout(); req(); } })
    .observe(page, { attributes: true, attributeFilter: ['class'] });
  layout(); show(0); render(0); req();
})();
