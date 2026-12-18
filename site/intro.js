/* ═══════════════════════════════════════════════════════════════════
   FIRST-LOAD INTRO (see site/intro.css)
   The overlay markup is in index.html straight after <body>, so it covers
   the page before anything else paints; an inline script there removes it
   on later loads in the same tab session and for reduced motion.
   Timeline (≈3.4s): the three cells cut between random symbols every
   45–110ms, with slice-shift and colour-split glitch frames and the odd
   white flash; they lock one by one (Frame, Design, Grow); the name
   decodes under them; the screen then tears away in sideways bands.
   Click or any key skips it.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var root = document.getElementById('ti');
  if (!root) return;
  var RED = '#E01616', WHITE = '#fff';
  var cvs = [].slice.call(root.querySelectorAll('canvas'));
  var nameEl = root.querySelector('.ti-name');
  var NAME = 'THEJAS DP';
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var S = 0;
  function size() {
    S = Math.round(cvs[0].getBoundingClientRect().width * dpr) || 200;
    cvs.forEach(function (c) { c.width = c.height = S; });
  }

  // ── the symbols: each draws in a unit square (0..1) ──
  function P(c) { c.beginPath(); }
  var G = {
    disc: function (c) { P(c); c.arc(.5, .5, .4, 0, 7); c.fill(); },
    ring: function (c) { P(c); c.arc(.5, .5, .4, 0, 7); c.arc(.5, .5, .24, 0, 7, true); c.fill('evenodd'); },
    square: function (c) { c.fillRect(.12, .12, .76, .76); },
    hollow: function (c) { c.fillRect(.12, .12, .76, .76); c.clearRect(.28, .28, .44, .44); },
    diamond: function (c) { P(c); c.moveTo(.5, .06); c.lineTo(.94, .5); c.lineTo(.5, .94); c.lineTo(.06, .5); c.fill(); },
    tri: function (c) { P(c); c.moveTo(.5, .1); c.lineTo(.92, .86); c.lineTo(.08, .86); c.fill(); },
    triDown: function (c) { P(c); c.moveTo(.08, .14); c.lineTo(.92, .14); c.lineTo(.5, .9); c.fill(); },
    plus: function (c) { c.fillRect(.38, .08, .24, .84); c.fillRect(.08, .38, .84, .24); },
    bars: function (c) { for (var i = 0; i < 4; i++) c.fillRect(.1, .12 + i * .2, .8, .12); },
    cols: function (c) { for (var i = 0; i < 4; i++) c.fillRect(.12 + i * .2, .1, .12, .8); },
    dots: function (c) { for (var y = 0; y < 3; y++) for (var x = 0; x < 3; x++) { P(c); c.arc(.2 + x * .3, .2 + y * .3, .1, 0, 7); c.fill(); } },
    half: function (c) { P(c); c.arc(.5, .62, .42, Math.PI, 0); c.fill(); },
    moon: function (c) { P(c); c.arc(.5, .5, .4, 0, 7); c.arc(.64, .42, .32, 0, 7, true); c.fill('evenodd'); },
    star: function (c) { P(c); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? .14 : .46; c.lineTo(.5 + Math.cos(a) * r, .5 + Math.sin(a) * r); } c.fill(); },
    eye: function (c) { P(c); c.ellipse(.5, .5, .44, .24, 0, 0, 7); c.arc(.5, .5, .14, 0, 7, true); c.fill('evenodd'); P(c); c.arc(.5, .5, .07, 0, 7); c.fill(); },
    zig: function (c) { P(c); c.moveTo(.06, .7); c.lineTo(.3, .3); c.lineTo(.5, .62); c.lineTo(.7, .3); c.lineTo(.94, .7); c.lineTo(.94, .86); c.lineTo(.7, .5); c.lineTo(.5, .82); c.lineTo(.3, .5); c.lineTo(.06, .86); c.fill(); },
    target: function (c) { P(c); c.arc(.5, .5, .42, 0, 7); c.arc(.5, .5, .3, 0, 7, true); c.fill('evenodd'); P(c); c.arc(.5, .5, .16, 0, 7); c.fill(); },
    cross: function (c) { c.save(); c.translate(.5, .5); c.rotate(Math.PI / 4); c.fillRect(-.12, -.44, .24, .88); c.fillRect(-.44, -.12, .88, .24); c.restore(); },
    // the three it locks to: a frame, a pixel flower, an arrow that grows
    frame: function (c) {
      var t = .13, a = .3;
      [[.1, .1, 1, 1], [.9, .1, -1, 1], [.1, .9, 1, -1], [.9, .9, -1, -1]].forEach(function (q) {
        c.fillRect(Math.min(q[0], q[0] + q[2] * a), Math.min(q[1], q[1] + q[3] * t), a, t);
        c.fillRect(Math.min(q[0], q[0] + q[2] * t), Math.min(q[1], q[1] + q[3] * a), t, a);
      });
      c.fillRect(.4, .4, .2, .2);
    },
    flower: function (c) {
      var M = ['...XXX...', '.X.XXX.X.', 'XXX...XXX', 'XXX.X.XXX', 'XXX...XXX', '.X.XXX.X.', '...XXX...', '....X.XX.', '....XX...'];
      var u = .9 / 9;
      M.forEach(function (row, y) { for (var x = 0; x < 9; x++) if (row[x] === 'X') c.fillRect(.05 + x * u, .05 + y * u, u + .002, u + .002); });
    },
    arrow: function (c) { P(c); c.moveTo(.5, .06); c.lineTo(.92, .5); c.lineTo(.64, .5); c.lineTo(.64, .94); c.lineTo(.36, .94); c.lineTo(.36, .5); c.lineTo(.08, .5); c.fill(); }
  };
  var CHARS = 'TDP0137AXKR#%&?';
  var POOL = Object.keys(G).filter(function (k) { return k !== 'frame' && k !== 'flower' && k !== 'arrow'; });
  var FINAL = ['frame', 'flower', 'arrow'];

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.random() * a.length | 0]; }

  function draw(c, ctx, sym, col, glitch) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, S, S);
    function one(color, dx) {
      ctx.setTransform(S, 0, 0, S, dx, 0);
      ctx.fillStyle = color;
      if (sym.length === 1) {
        ctx.font = '900 .9px "Archivo Wide", Antonio, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(sym, .5, .55);
      } else G[sym](ctx);
    }
    if (glitch && Math.random() < .6) { one(col === RED ? WHITE : RED, rnd(-.05, .05) * S); ctx.globalCompositeOperation = 'source-over'; }
    one(col, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (glitch) {
      // shift a few horizontal slices sideways
      for (var n = 0, m = 2 + (Math.random() * 4 | 0); n < m; n++) {
        var y = rnd(0, S * .9) | 0, h = rnd(S * .02, S * .14) | 0, sx = rnd(-.18, .18) * S | 0;
        ctx.drawImage(c, 0, y, S, h, sx, y, S, h);
        if (Math.random() < .5) ctx.clearRect(sx > 0 ? 0 : S + sx, y, Math.abs(sx), h);
      }
    }
  }

  var ctxs = cvs.map(function (c) { return c.getContext('2d'); });
  var LOCK = [1.75, 2.05, 2.35], END = 3.15;
  var next = [0, 0, 0], locked = [false, false, false], t0 = 0, done = false, raf = 0;

  function scramble(p) {
    var out = '';
    for (var i = 0; i < NAME.length; i++) {
      var ch = NAME[i];
      if (ch === ' ') { out += ' '; continue; }
      var at = i / NAME.length;
      out += p > at + .25 ? ch : p > at ? pick(CHARS) : ' ';
    }
    return out;
  }

  function tick(now) {
    if (done) return;
    if (!t0) t0 = now;
    var t = (now - t0) / 1000;
    for (var i = 0; i < 3; i++) {
      if (t < .12 + i * .05) continue;                       // the cells come on one after another
      if (!locked[i] && t >= LOCK[i]) {
        locked[i] = true;
        draw(cvs[i], ctxs[i], FINAL[i], WHITE, false);       // a white flash as it locks
        next[i] = t + .07;
        continue;
      }
      if (locked[i]) {
        if (next[i] && t >= next[i]) { draw(cvs[i], ctxs[i], FINAL[i], RED, false); next[i] = 0; }
        continue;
      }
      if (t >= next[i]) {
        var near = LOCK[i] - t;
        // it settles: the last few cuts flicker between the real symbol and noise
        var sym = near < .35 && Math.random() < .45 ? FINAL[i] : Math.random() < .3 ? pick(CHARS) : pick(POOL);
        var col = Math.random() < .12 ? WHITE : RED;
        draw(cvs[i], ctxs[i], sym, col, Math.random() < .32);
        next[i] = t + rnd(.045, .11);
      }
    }
    // the whole row jolts now and then
    if (t < LOCK[2] && Math.random() < .08) {
      root.classList.add('shake');
      root.style.setProperty('--sx', rnd(-6, 6).toFixed(1) + 'px');
      root.style.setProperty('--sy', rnd(-3, 3).toFixed(1) + 'px');
    } else root.classList.remove('shake');
    if (t > 2.1) nameEl.textContent = scramble(Math.min(1.3, (t - 2.1) / .7));
    if (t >= END) return finish();
    raf = requestAnimationFrame(tick);
  }

  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    root.classList.remove('shake');
    root.classList.add('out');
    try { sessionStorage.setItem('ti-seen', '1'); } catch (e) {}
    setTimeout(function () { root.remove(); document.documentElement.classList.remove('ti-on'); }, 1000);
  }

  root.addEventListener('click', finish);
  window.addEventListener('keydown', finish, { once: true });
  size();
  var start = function () { raf = requestAnimationFrame(tick); };
  // wait briefly for the display font so letters draw in it, but never long
  if (document.fonts && document.fonts.load) {
    Promise.race([document.fonts.load('900 40px "Archivo Wide"'), new Promise(function (r) { setTimeout(r, 400); })]).then(start, start);
  } else start();
})();
