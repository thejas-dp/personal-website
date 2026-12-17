/* ═══════════════════════════════════════════════════════════════════
   ABOUT — scroll story

   Opening adapted from eugenetkv.com/approach: a dark field of drifting,
   out-of-focus letters; as you scroll, letters fly in and lock into one
   sentence at a time, then scatter for the next.
   Statements adapted from niceunderground.xyz/about: big lines spread
   across a grid that slide up out of masks, staggered, as they scroll
   into view, with the body copy rising underneath.
   Content is the page's existing copy.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var root = document.getElementById('abRoot');
  if (!root) return;
  var scroller = root.closest('.asp-right');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.innerWidth < 760;

  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function span(p, a, b) { return p <= a ? 0 : p >= b ? 1 : (p - a) / (b - a); }
  function soft(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ═════════ opening: letters assemble into sentences ═════════ */
  var section = document.getElementById('abAssemble');
  var stage = section && section.querySelector('.ab-stage');
  var field = stage && stage.querySelector('.ab-field');
  var sentences = stage ? [].slice.call(stage.querySelectorAll('.ab-sentence')) : [];
  var hint = stage && stage.querySelector('.ab-hint');
  var letters = [], ambient = [], built = false, r = rng(17);

  function build() {
    if (!stage || built) return;
    built = true;
    // split each sentence into letters
    sentences.forEach(function (el, si) {
      var text = el.textContent;
      el.textContent = '';
      el.setAttribute('aria-hidden', 'true');
      text.split('').forEach(function (ch) {
        var s = document.createElement('span');
        s.className = 'ab-ch';
        s.textContent = ch === ' ' ? '\u00a0' : ch;
        el.appendChild(s);
        if (ch !== ' ') letters.push({ el: s, si: si, ch: ch.toUpperCase() });
      });
    });
    // the drifting field of loose letters behind
    var POOL = 'THEJASDPRODUCTMANAGERBENGALURUSYSTEMSSCALE';
    var n = small ? 55 : 110;
    for (var i = 0; i < n; i++) {
      var a = document.createElement('span');
      var z = 0.35 + r() * 1.4;                            // depth: <1 far, >1 near
      a.className = 'ab-amb';
      a.textContent = POOL[Math.floor(r() * POOL.length)];
      a.style.left = (r() * 100).toFixed(2) + '%';
      a.style.top = (r() * 100).toFixed(2) + '%';
      a.style.fontSize = (0.7 + z * 1.4).toFixed(2) + 'rem';
      a.style.opacity = (0.08 + (1.6 - Math.abs(z - 1)) * 0.14).toFixed(2);
      a.style.filter = 'blur(' + (Math.abs(z - 1) * 3.2).toFixed(1) + 'px)';
      a.style.animationDuration = (14 + r() * 18).toFixed(1) + 's';
      a.style.animationDelay = (-r() * 20).toFixed(1) + 's';
      field.appendChild(a);
      ambient.push({ el: a, z: z });
    }
    window.abScene = { stage: stage, letters: letters };     // read by about/liquid.js
    measure();
  }

  // each letter gets two random scatter points (where it comes from, where it goes)
  function measure() {
    letters.forEach(function (l) { l.el.style.transform = ''; l.el.style.filter = ''; });   // measure the resting layout
    var box = stage.getBoundingClientRect();
    letters.forEach(function (l) {
      var rc = l.el.getBoundingClientRect();
      var hx = rc.left - box.left + rc.width / 2, hy = rc.top - box.top + rc.height / 2;
      var pick = function () {
        var z = 0.3 + r() * 1.9;
        return { x: r() * box.width - hx, y: r() * box.height - hy, z: z, rot: (r() - 0.5) * 70 };
      };
      l.hx = hx; l.hy = hy;
      l.from = pick(); l.to = pick();
    });
    stage._h = box.height;
  }

  function progress() {
    var max = section.offsetHeight - stage.offsetHeight;
    var y = scroller.scrollTop - section.offsetTop;
    return max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
  }

  function renderAssembly() {
    if (!built) return;
    var p = reduce ? 1 : progress();
    var N = sentences.length;
    letters.forEach(function (l) {
      var u = p * N - l.si;                                // this sentence's own 0..1 window
      var inn = soft(span(u, 0.02, 0.42));
      var out = l.si === N - 1 ? 0 : soft(span(u, 0.62, 0.98));
      if (reduce) { inn = 1; out = 0; }
      var a = l.from, b = l.to, x, y, z, rot;
      if (out > 0) { x = b.x * out; y = b.y * out; z = lerp(1, b.z, out); rot = b.rot * out; }
      else { x = a.x * (1 - inn); y = a.y * (1 - inn); z = lerp(a.z, 1, inn); rot = a.rot * (1 - inn); }
      var settle = out > 0 ? 1 - out : inn;                // 1 = locked into the sentence
      l.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + z.toFixed(3) + ') rotate(' + rot.toFixed(1) + 'deg)';
      l.el.style.opacity = (0.12 + 0.88 * settle).toFixed(3);
      var blur = Math.round(Math.abs(z - 1) * 4 * (1 - settle) * 2) / 2;
      l.el.style.filter = blur ? 'blur(' + blur + 'px)' : '';
      l.x = x; l.y = y; l.z = z; l.rot = rot; l.o = 0.12 + 0.88 * settle; l.blur = blur;   // for about/liquid.js
    });
    // the field drifts up past the camera, near letters faster
    var H = stage._h || 800;
    ambient.forEach(function (a) { a.el.style.translate = '0 ' + (-p * H * 0.5 * a.z).toFixed(1) + 'px'; });
    if (hint) hint.style.opacity = (1 - span(p, 0.02, 0.1)).toFixed(2);
  }

  /* ═════════ statements: lines slide up out of masks ═════════ */
  var blocks = [].slice.call(root.querySelectorAll('[data-reveal]'));
  var io = null;
  function arm() {
    if (io) io.disconnect();
    blocks.forEach(function (b) { b.classList.remove('ab-in'); });
    if (reduce || !('IntersectionObserver' in window)) { blocks.forEach(function (b) { b.classList.add('ab-in'); }); return; }
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('ab-in'); io.unobserve(e.target); } });
    }, { root: scroller, threshold: 0.25 });
    blocks.forEach(function (b) { io.observe(b); });
  }

  /* ═════════ wiring ═════════ */
  var ticking = false;
  scroller.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; renderAssembly(); });
  }, { passive: true });
  window.addEventListener('resize', function () { if (built) { measure(); renderAssembly(); } });

  window.aboutEnter = function () {
    build();
    scroller.scrollTop = 0;
    requestAnimationFrame(function () { measure(); renderAssembly(); arm(); });
  };
  var page = document.getElementById('page-about');
  if (page && page.classList.contains('sp-active')) window.aboutEnter();
})();
