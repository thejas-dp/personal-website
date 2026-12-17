/* ═══════════════════════════════════════════════════════════════════
   EXPERIENCES — pinned sideways strip (santalarch.com services)
   See ascent/strip.css. Scrolling down inside the Experiences page moves
   the companies sideways; each one rests in front for a moment.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  var asc = document.getElementById('ascentOuter');
  var xp = null;
  /* ───── 3. Experiences: pinned sideways strip ───── */
  var xp = null;
  (function () {
    var holder = asc && asc.querySelector('.ao-inner');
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
    holder.insertBefore(sec, holder.firstChild);
    var pin = sec.querySelector('.xp-pin');
    var track = sec.querySelector('.xp-track');
    var slots = [].slice.call(track.children);
    var cards = [].slice.call(sec.querySelectorAll('.xp-card'));
    var cur = sec.querySelector('.xp-cur');
    var rail = sec.querySelector('.xp-rail');
    var offs = [];
    function measure() {
      var H = holder.clientHeight;
      if (H) { pin.style.height = H + 'px'; sec.style.height = Math.round(H * (N + 1.4)) + 'px'; }
      offs = slots.map(function (s) { return s.offsetLeft - slots[0].offsetLeft; }); }
    function open(i) { if (typeof ascentSelect === 'function' && rows[i]) ascentSelect(rows[i], i); }
    sec.addEventListener('click', function (e) {
      var b = e.target.closest('[data-i]');
      if (b) open(+b.dataset.i);
    });
    var active = -1;
    xp = {
      measure: measure,
      update: function () {
        var vh = holder.clientHeight || 1;
        var top = -holder.scrollTop;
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

  if (!xp) return;
  var holder = asc.querySelector('.ao-inner'), ticking = false;
  function frame() { ticking = false; xp.update(); }
  holder.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  function refit() { xp.measure(); xp.update(); }
  window.addEventListener('resize', refit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
  // the page slides in from hidden: measure once it has a size, start at the intro
  new MutationObserver(function () {
    var page = document.getElementById('page-ascent');
    if (page.classList.contains('sp-active')) { holder.scrollTop = 0; requestAnimationFrame(refit); }
  }).observe(document.getElementById('page-ascent'), { attributes: true, attributeFilter: ['class'] });
  [].forEach.call(document.querySelectorAll('#page-ascent .ad-back'), function (b) { b.textContent = '\u00d7 Close'; });
  refit();
})();
