/* ═══════════════════════════════════════════════════════════════════
   ABOUT — 04 Approach: where I operate
   A Venn of the four disciplines, drawn like the flower in the process
   section: low resolution, 8×8 Bayer dither, hard pixels, near-black dots;
   more circles over a point, more dots there.
   A tall section with a full-screen panel pinned inside it. It starts
   empty; scrolling lands one circle at a time (people, design,
   engineering, business), each overlapping the ones before, and its one
   line of text appears beside it. When the fourth has landed, the centre
   where all four meet turns white: Product. Everything follows the
   scroll continuously, eased, as the flower does.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var sec = document.getElementById('auVenn');
  if (!sec) return;
  var scroller = sec.closest('.asp-right');
  var page = document.getElementById('page-about');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pin = sec.querySelector('.au-vn-pin');
  var cv = sec.querySelector('.au-vn-cv');
  var lines = [].slice.call(sec.querySelectorAll('.au-vn-line'));
  var core = sec.querySelector('.au-vn-core');
  var end = sec.querySelector('.au-vn-end');

  var STEPS = 5;                                 // four circles, then the centre
  var PER = 1;                                   // screens of scroll per step

  // ── the diagram ──
  var R = 200;                                   // render resolution (square)
  cv.width = R; cv.height = R;
  var ctx = cv.getContext('2d');
  var img = ctx.createImageData(R, R), px = img.data;
  var B = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,
           3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
  var DIR = [[-1, -1], [1, -1], [-1, 1], [1, 1]];   // people, design, engineering, business
  var RAD = 0.235, D = 0.115;                       // circle radius and offset from the middle
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function smooth(t) { t = clamp(t); return t * t * (3 - 2 * t); }
  // how far circle i has landed (0 = not there, 1 = in place), from the step position f
  function landed(f, i) { return smooth((f - i - 0.15) / 0.7); }

  function render(f) {
    var a = [0, 1, 2, 3].map(function (i) { return landed(f, i); });
    var glow = smooth((f - 4.15) / 0.6);
    // each circle slides in from further out and grows as it lands
    var C = DIR.map(function (v, i) {
      var off = D + (1 - a[i]) * 0.16;
      return [0.5 + v[0] * off, 0.5 + v[1] * off, RAD * (0.55 + 0.45 * a[i])];
    });
    for (var y = 0, o = 0; y < R; y++) {
      var fy = (y + 0.5) / R;
      for (var x = 0; x < R; x++, o += 4) {
        var fx = (x + 0.5) / R, dens = 0, inAll = 0;
        for (var i = 0; i < 4; i++) {
          if (a[i] <= 0.001) continue;
          var dx = fx - C[i][0], dy = fy - C[i][1], q = Math.sqrt(dx * dx + dy * dy), r = C[i][2];
          if (q < r) {
            inAll++;
            var rim = clamp((1 - q / r) * 10);       // a soft edge, so each circle reads as a circle
            dens += 0.24 * a[i] * (0.6 + 0.4 * rim);
          }
        }
        var th = B[(y & 7) * 8 + (x & 7)];
        if (inAll === 4 && glow > 0 && glow * 64 > th) { px[o] = 255; px[o + 1] = 255; px[o + 2] = 255; px[o + 3] = 255; continue; }
        var on = dens > 0 && Math.min(1, dens) * 64 > th;
        px[o] = 20; px[o + 1] = 12; px[o + 2] = 11; px[o + 3] = on ? 255 : 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    lines.forEach(function (el, i) { el.style.setProperty('--a', a[i].toFixed(3)); });
    core.style.setProperty('--g', glow.toFixed(3));
    end.style.setProperty('--g', glow.toFixed(3));
  }

  // ── scroll ──
  function H() { return scroller.clientHeight; }
  function layout() {
    sec.style.height = (H() * (STEPS * PER + 1)) + 'px';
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
    target = p * (STEPS + 0.2);                  // a little hold at the end, fully lit
    var vis = y > -h && y < run + h;
    if (!vis || !page.classList.contains('sp-active')) { shown = target; return; }
    if (reduce) { shown = target; render(shown); return; }
    if (!running) { running = true; last = 0; requestAnimationFrame(frame); }
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  scroller.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', function () { layout(); req(); });
  new MutationObserver(function () { if (page.classList.contains('sp-active')) { layout(); req(); } })
    .observe(page, { attributes: true, attributeFilter: ['class'] });
  layout(); render(0); req();
})();
