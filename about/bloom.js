/* ═══════════════════════════════════════════════════════════════════
   ABOUT — process: a dithered bud that opens into a flower
   A tiny software 3D renderer (no libraries): petals are parametric
   surfaces, drawn as flat-shaded triangles into a z-buffer at low
   resolution, then turned into white dots with an 8×8 Bayer dither and
   scaled up with hard pixels, in the site's near-black. `window.auBloom(t)` sets how open it is
   (0 = closed bud, 1 = open flower); about/process.js feeds it the
   scroll progress through the process stages.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var cv = document.getElementById('auBloom');
  if (!cv) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var R = 250;                                   // render resolution (square)
  cv.width = R; cv.height = R;
  var ctx = cv.getContext('2d');
  var img = ctx.createImageData(R, R), px = img.data;
  var zb = new Float32Array(R * R), sh = new Float32Array(R * R);
  var B = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,
           3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t); return t * t * (3 - 2 * t); }
  // nearly even speed, only softened at the very ends
  function soft(t) { t = clamp(t); return 0.7 * t + 0.3 * (0.5 - 0.5 * Math.cos(Math.PI * t)); }

  // layers, outside in: count, turn, length, width, tilt closed→open, curl closed→open, start delay, tone
  var LAYERS = [
    { k: 5, off: 0,          L: 1.05, W: 0.46, a0: 0.16, a1: 1.42, b0: -0.55, b1: 0.30, d: 0.00, tone: 1.00 },
    { k: 5, off: Math.PI/5,  L: 0.95, W: 0.40, a0: 0.10, a1: 1.05, b0: -0.65, b1: 0.22, d: 0.06, tone: 0.92 },
    { k: 5, off: Math.PI/9,  L: 0.74, W: 0.32, a0: 0.04, a1: 0.62, b0: -0.75, b1: 0.10, d: 0.12, tone: 0.82 }
  ];
  var SEPAL = { k: 5, off: Math.PI/10, L: 0.52, W: 0.16, a0: 0.55, a1: 2.15, b0: -0.25, b1: 0.35, d: 0.00, tone: 0.70 };

  var tris = [];                                 // [x,y,z]×3 + tone
  function petal(phi, L, W, a, bend, cup, tone, r0, y0) {
    var NU = 18, NV = 8, grid = [];
    var cp = Math.cos(phi), sp = Math.sin(phi);
    var r = r0, y = y0, du = 1 / NU;
    for (var i = 0; i <= NU; i++) {
      var u = i / NU, ang = a + bend * u;
      var w = W * Math.pow(Math.sin(Math.PI * Math.min(u * 0.92 + 0.04, 1)), 0.8);
      var nr = -Math.cos(ang), ny = Math.sin(ang);      // inward normal in the (radial, up) plane
      var row = [];
      for (var j = 0; j <= NV; j++) {
        var v = j / NV * 2 - 1, c = cup * v * v * w;
        var rr = r + nr * c, yy = y + ny * c, tt = v * w;
        row.push([cp * rr - sp * tt, yy, sp * rr + cp * tt]);
      }
      grid.push(row);
      r += Math.sin(ang) * L * du; y += Math.cos(ang) * L * du;
    }
    // a normal at every vertex, from its neighbours, so the shade runs smoothly across the petal
    var nrm = grid.map(function (row, i) { return row.map(function (q, j) {
      var a = grid[Math.min(i + 1, NU)][j], b = grid[Math.max(i - 1, 0)][j], c = row[Math.min(j + 1, NV)], d = row[Math.max(j - 1, 0)];
      var ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2];
      return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    }); });
    for (i = 0; i < NU; i++) for (j = 0; j < NV; j++) {
      var p00 = grid[i][j], p10 = grid[i + 1][j], p01 = grid[i][j + 1], p11 = grid[i + 1][j + 1];
      tris.push([p00, p10, p11, tone, nrm[i][j], nrm[i + 1][j], nrm[i + 1][j + 1]], [p00, p11, p01, tone, nrm[i][j], nrm[i + 1][j + 1], nrm[i][j + 1]]);
    }
  }
  function cylinder(r, y0, y1, tone) {
    var N = 10, S = 6;
    for (var s = 0; s < S; s++) for (var n = 0; n < N; n++) {
      var a = n / N * 2 * Math.PI, b = (n + 1) / N * 2 * Math.PI;
      var ya = lerp(y0, y1, s / S), yb = lerp(y0, y1, (s + 1) / S);
      var q = function (an, yy) { return [Math.cos(an) * r, yy, Math.sin(an) * r]; };
      var na = [Math.cos(a), 0, Math.sin(a)], nb = [Math.cos(b), 0, Math.sin(b)];
      tris.push([q(a, ya), q(b, ya), q(b, yb), tone, na, nb, nb], [q(a, ya), q(b, yb), q(a, yb), tone, na, nb, na]);
    }
  }
  function dome(r, y0, tone) {
    var N = 14, S = 5;
    for (var s = 0; s < S; s++) for (var n = 0; n < N; n++) {
      var a = n / N * 2 * Math.PI, b = (n + 1) / N * 2 * Math.PI, e0 = s / S * Math.PI / 2, e1 = (s + 1) / S * Math.PI / 2;
      var q = function (an, el) { return [Math.cos(an) * Math.cos(el) * r, y0 + Math.sin(el) * r, Math.sin(an) * Math.cos(el) * r]; };
      var m = function (an, el) { var v = q(an, el); return [v[0], v[1] - y0, v[2]]; };
      tris.push([q(a, e0), q(b, e0), q(b, e1), tone, m(a, e0), m(b, e0), m(b, e1)], [q(a, e0), q(b, e1), q(a, e1), tone, m(a, e0), m(b, e1), m(a, e1)]);
    }
  }

  function build(t) {
    tris.length = 0;
    cylinder(0.045, -1.75, 0.02, 0.62);
    var se = soft(t);
    for (var k = 0; k < SEPAL.k; k++)
      petal(SEPAL.off + k * 2 * Math.PI / SEPAL.k, SEPAL.L, SEPAL.W, lerp(SEPAL.a0, SEPAL.a1, se), lerp(SEPAL.b0, SEPAL.b1, se), 0.25, SEPAL.tone, 0.05, -0.02);
    var dg = soft((t - 0.15) / 0.45);            // the centre grows in, it does not pop
    if (dg > 0.01) dome((0.13 + 0.03 * t) * dg, 0.02, 0.55);
    LAYERS.forEach(function (Ly) {
      var o = soft((t - Ly.d) / (1 - Ly.d));
      for (var k = 0; k < Ly.k; k++)
        petal(Ly.off + k * 2 * Math.PI / Ly.k, Ly.L, Ly.W, lerp(Ly.a0, Ly.a1, o), lerp(Ly.b0, Ly.b1, o), lerp(0.55, 0.32, o), Ly.tone, 0.06, 0.02);
    });
  }

  var LX = -0.45, LY = 0.75, LZ = 0.5, ll = Math.hypot(LX, LY, LZ); LX /= ll; LY /= ll; LZ /= ll;
  function render(t, spin) {
    build(t);
    zb.fill(1e9); sh.fill(-1);
    var pitch = lerp(0.18, 0.62, soft(t)) , cs = Math.cos(spin), ss = Math.sin(spin), cpi = Math.cos(pitch), spi = Math.sin(pitch);
    var D = 4.6, F = R * 1.55, cx = R / 2, cy = R / 2 + lerp(-R * 0.02, -R * 0.06, soft(t)), yo = 0.25;
    function view(p) {
      var x = p[0] * cs + p[2] * ss, z = -p[0] * ss + p[2] * cs, y = p[1] - yo;
      var y2 = y * cpi - z * spi, z2 = y * spi + z * cpi;
      return [x, y2, z2];
    }
    function viewN(n) {
      var x = n[0] * cs + n[2] * ss, z = -n[0] * ss + n[2] * cs, y = n[1];
      return [x, y * cpi - z * spi, y * spi + z * cpi];
    }
    function lightOf(n, tone) {
      var l = Math.hypot(n[0], n[1], n[2]) || 1;
      return (0.16 + 0.84 * Math.abs((n[0] * LX + n[1] * LY + n[2] * LZ) / l)) * tone;
    }
    for (var n = 0; n < tris.length; n++) {
      var T = tris[n], a = view(T[0]), b = view(T[1]), c = view(T[2]);
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      var fn = [nx, ny, nz];
      var s0 = lightOf(T[4] ? viewN(T[4]) : fn, T[3]), s1 = lightOf(T[5] ? viewN(T[5]) : fn, T[3]), s2 = lightOf(T[6] ? viewN(T[6]) : fn, T[3]);
      var P = [a, b, c].map(function (q) { var w = F / (D - q[2]); return [cx + q[0] * w, cy - q[1] * w, D - q[2]]; });
      raster(P[0], P[1], P[2], s0, s1, s2);
    }
    for (var i = 0, o = 0; i < R * R; i++, o += 4) {
      var s = sh[i];
      var on = s >= 0 && s * 64 > B[((i / R | 0) & 7) * 8 + (i % R & 7)];
      px[o] = 20; px[o + 1] = 12; px[o + 2] = 11; px[o + 3] = on ? 255 : 0;
    }
    ctx.putImageData(img, 0, 0);
  }
  function raster(p0, p1, p2, s0, s1, s2) {
    var minX = Math.max(0, Math.floor(Math.min(p0[0], p1[0], p2[0]))), maxX = Math.min(R - 1, Math.ceil(Math.max(p0[0], p1[0], p2[0])));
    var minY = Math.max(0, Math.floor(Math.min(p0[1], p1[1], p2[1]))), maxY = Math.min(R - 1, Math.ceil(Math.max(p0[1], p1[1], p2[1])));
    var area = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]);
    if (Math.abs(area) < 1e-6) return;
    for (var y = minY; y <= maxY; y++) for (var x = minX; x <= maxX; x++) {
      var px_ = x + 0.5, py = y + 0.5;
      var w0 = ((p1[0] - px_) * (p2[1] - py) - (p2[0] - px_) * (p1[1] - py)) / area;
      var w1 = ((p2[0] - px_) * (p0[1] - py) - (p0[0] - px_) * (p2[1] - py)) / area;
      var w2 = 1 - w0 - w1;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      var z = w0 * p0[2] + w1 * p1[2] + w2 * p2[2], k = y * R + x;
      if (z < zb[k]) { zb[k] = z; sh[k] = w0 * s0 + w1 * s1 + w2 * s2; }
    }
  }

  // it moves only with the scroll: how open it is and how far it has turned
  // both follow the scroll position, eased, and nothing moves while it is still
  var target = 0, shown = -1, turnT = 0, turn = 0, last = 0, running = false, drawn = '';
  function spinOf(u) { return 0.4 + u * Math.PI * 1.35; }
  function frame(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    var k = 1 - Math.exp(-dt * 6);
    if (shown < 0) { shown = target; turn = turnT; }
    else { shown += (target - shown) * k; turn += (turnT - turn) * k; }
    if (Math.abs(target - shown) < 1e-4) shown = target;
    if (Math.abs(turnT - turn) < 1e-4) turn = turnT;
    var key = shown.toFixed(4) + '|' + turn.toFixed(4);
    if (key !== drawn) { drawn = key; render(shown, spinOf(turn)); }
    if (running && (shown !== target || turn !== turnT)) requestAnimationFrame(frame);
    else running = false;
  }
  window.auBloom = function (t, visible, u) {
    target = clamp(t);
    turnT = clamp(u === undefined ? t : u);
    if (!visible) { shown = target; turn = turnT; running = false; drawn = ''; return; }
    if (reduce) { shown = target; turn = turnT; render(shown, spinOf(turn)); return; }
    if (!running) { running = true; last = 0; requestAnimationFrame(frame); }
  };
  render(0, spinOf(0));
})();
