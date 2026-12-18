/* ═══════════════════════════════════════════════════════════════════
   ABOUT — cover (after carlossainz.es, its header logo)
   Theirs: the name is one SVG in a fixed header, as wide as the page less
   the gutters. One scroll-scrubbed timeline, from the hero's top at the
   top of the screen to 70% of the hero scrolled away, takes its width
   linearly down to max(180px, 12vw) and moves it into the middle of the
   header bar; once the hero has gone the bar's background fades in.
   Ours: the same timeline on the About scroller, but the name shrinks into
   the CENTRE of the bar, and it is the button home. Under it, a portrait
   drawn as an 8×8 Bayer dither in the flower's dark ink (about/bloom.js):
   it develops in when the page opens and dissolves as you scroll on.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var page = document.getElementById('page-about');
  var cover = page && page.querySelector('.au-cover');
  if (!cover) return;
  var scroller = cover.closest('.asp-right');
  var canvas = cover.querySelector('.au-face');
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── the name ──
  var name = document.createElement('button');
  name.type = 'button';
  name.className = 'au-name';
  name.setAttribute('aria-label', 'Thejas dp, back to home');
  name.innerHTML = 'Thejas dp'.split('').map(function (c, i) {
    return c === ' ' ? '<span class="au-ch" aria-hidden="true"><span style="--i:' + i + '">&nbsp;</span></span>'
                     : '<span class="au-ch" aria-hidden="true"><span style="--i:' + i + '">' + c + '</span></span>';
  }).join('');
  name.addEventListener('click', function () { if (window.showNav) window.showNav(); });
  page.appendChild(name);

  var BAYER = [0,48,12,60,3,51,15,63, 32,16,44,28,35,19,47,31, 8,56,4,52,11,59,7,55, 40,24,36,20,43,27,39,23,
               2,50,14,62,1,49,13,61, 34,18,46,30,33,17,45,29, 10,58,6,54,9,57,5,53, 42,26,38,22,41,25,37,21];
  var INK = [20, 12, 11];

  var img = new Image();
  var src = null;             // luminance of the portrait at grid size, 0 = ink, 1 = none
  var gw = 0, gh = 0, cell = 3, out = null;
  var W = 0, H = 0, full = 0, sMin = 1, nameH = 0, gut = 20, bar = 58;
  var dev = reduce ? 1 : 0, devStart = 0;   // develop-in progress
  var p = 0, drawn = { dev: -1, p: -1 };

  function layout() {
    W = page.clientWidth; H = scroller.clientHeight;
    if (!W || !H) return false;
    gut = Math.max(16, Math.min(W * 0.024, 45));
    page.style.setProperty('--au-cover', H + 'px');
    // fit the name to the page width less the gutters
    name.style.fontSize = '100px';
    var w = name.scrollWidth || 1;
    var fs = 100 * (W - 2 * gut) / w;
    name.style.fontSize = fs + 'px';
    full = name.scrollWidth; nameH = name.offsetHeight;
    sMin = Math.min(1, Math.max(150, Math.min(W * 0.12, 220)) / full);
    bar = Math.max(52, nameH * sMin + 30);
    page.style.setProperty('--au-bar', bar + 'px');
    // the dither grid
    cell = W < 700 ? 4 : 6;                    // big cells: the pattern reads as pattern
    gw = Math.ceil(W / cell); gh = Math.ceil(H / cell);
    canvas.width = gw; canvas.height = gh;
    out = ctx.createImageData(gw, gh);
    sample();
    drawn.p = -1;
    return true;
  }

  // draw the photo into the grid once per size; keep its luminance
  function sample() {
    if (!img.naturalWidth || !gw) { src = null; return; }
    var off = document.createElement('canvas');
    off.width = gw; off.height = gh;
    var o = off.getContext('2d');
    o.fillStyle = '#fff'; o.fillRect(0, 0, gw, gh);
    // portrait stands on the bottom edge, centred, a little under the name
    var size = W < 700 ? Math.min(gh * 0.8, gw * 1.55) : Math.min(gh * 0.9, gw * 0.62);
    var x = (gw - size) / 2, y = gh - size;
    o.drawImage(img, x, y, size, size);
    var d = o.getImageData(0, 0, gw, gh).data;
    src = new Float32Array(gw * gh);
    for (var i = 0, j = 0; i < src.length; i++, j += 4) {
      var l = 0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2];
      var v = l > 168 ? 1 : (l - 38) / (178 - 38);       // the grey wall drops out
      v = v < 0 ? 0 : v > 1 ? 1 : v;
      // lift the shadows so nothing goes solid: the darkest ink still has gaps
      src[i] = v >= 1 ? 1 : 0.2 + 0.8 * Math.pow(v, 0.8);
    }
  }

  function render() {
    if (!src || !out) return;
    if (Math.abs(drawn.dev - dev) < 0.004 && Math.abs(drawn.p - p) < 0.002) return;
    drawn.dev = dev; drawn.p = p;
    var px = out.data, k = dev, gone = p * 0.95;
    for (var y = 0, i = 0; y < gh; y++) {
      var row = (y & 7) * 8;
      // develop from the bottom up: lower rows come in first
      var rowK = k * 1.35 - (1 - y / gh) * 0.35;
      for (var x = 0; x < gw; x++, i++) {
        var t = (BAYER[row + (x & 7)] + 0.5) / 64, j = i * 4;
        if (src[i] < t && t < rowK && t > gone) {
          px[j] = INK[0]; px[j + 1] = INK[1]; px[j + 2] = INK[2]; px[j + 3] = 255;
        } else px[j + 3] = 0;
      }
    }
    ctx.putImageData(out, 0, 0);
  }

  function place() {
    var run = H * 0.7;
    p = run ? Math.min(1, Math.max(0, scroller.scrollTop / run)) : 0;
    var s = 1 + (sMin - 1) * p;
    var y0 = gut, y1 = (bar - nameH * sMin) / 2;
    var y = y0 + (y1 - y0) * p;
    name.style.transform = 'translate(-50%,' + y.toFixed(2) + 'px) scale(' + s.toFixed(4) + ')';
    page.classList.toggle('au-past', scroller.scrollTop >= H * 0.7);
    // the glow softens the screen's edges: once small and up in the bar, the name is plain
    var small = p > 0.75;
    if (small !== name.classList.contains('au-small')) { name.classList.toggle('au-small', small); if (small) name.classList.remove('lq-t'); }
    // the portrait drifts up slower than the page
    canvas.style.transform = 'translateY(' + (scroller.scrollTop * 0.2).toFixed(1) + 'px)';
  }

  var raf = 0;
  function frame(now) {
    raf = 0;
    if (!page.classList.contains('sp-active')) return;
    if (dev < 1) {
      if (!devStart) devStart = now;
      var u = Math.min(1, (now - devStart) / 1800);
      dev = 1 - Math.pow(1 - u, 3);
      raf = requestAnimationFrame(frame);
    }
    place(); render();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  scroller.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', function () { if (page.classList.contains('sp-active') && layout()) kick(); });

  // each time the page opens: fit, and let the portrait develop again
  var was = false;
  new MutationObserver(function () {
    var on = page.classList.contains('sp-active');
    if (on && !was) {
      requestAnimationFrame(function () {
        if (!layout()) return;
        dev = reduce ? 1 : 0; devStart = 0; drawn.dev = -1;
        place(); kick();
      });
    }
    was = on;
  }).observe(page, { attributes: true, attributeFilter: ['class'] });

  img.onload = function () { if (gw) { sample(); drawn.dev = -1; kick(); } };
  img.src = '/images/me.jpg';
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (page.classList.contains('sp-active') && layout()) kick(); });
  if (page.classList.contains('sp-active')) { was = true; requestAnimationFrame(function () { if (layout()) { place(); kick(); } }); }
})();
