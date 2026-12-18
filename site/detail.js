/* ═══════════════════════════════════════════════════════════════════
   FULL-SCREEN DETAIL — moving between case studies, observations and
   companies without going back to the list (see site/detail.css).
   It wraps matSelect / ascentSelect: once one is open, a new one swaps
   in place (the text slides out, the next slides in, scrolled to the top)
   instead of the panel closing and opening again.
   Work: Prev, Next, All (an index of all 7 case studies and 20
   observations, either list), Close; ← / → on the keyboard.
   Experiences: the three companies by name, Close; ← / → too.
   Each write-up ends on a big "Next".
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (typeof window.matSelect !== 'function' || typeof window.ascentSelect !== 'function') return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function title(s) { return String(s).toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }).replace(/\bAi\b/, 'AI'); }
  var dummy = document.createElement('div');

  // ───────────── Work: case studies and observations ─────────────
  var mat = document.getElementById('matOuter');
  var origMat = window.matSelect;
  var M = { kind: 'project', idx: 0 };
  var KIND = {
    project: { one: 'Case study', many: 'Case studies', data: function () { return projectData; },
      name: function (p) { return p.name; }, sub: function (p) { return p.subtitle; } },
    fragment: { one: 'Observation', many: 'Observations', data: function () { return fragmentData; },
      name: function (f) { return f.platform; }, sub: function (f) { return f.label; } }
  };

  var mBar = document.createElement('div');
  mBar.className = 'dx-bar';
  mat.querySelector('.md-topbar').appendChild(mBar);
  var mIndex = document.createElement('div');
  mIndex.className = 'dx-index';
  mIndex.setAttribute('aria-hidden', 'true');
  mat.querySelector('.md-wrap').appendChild(mIndex);
  var ixKind = 'project';

  function mBarHTML() {
    var K = KIND[M.kind], n = K.data().length;
    return '<p class="dx-where"><small>' + K.one + '</small><span class="dx-roll"><span>' + pad(M.idx + 1) + '</span></span><small>/ ' + pad(n) + '</small></p>' +
      '<div class="dx-ctl">' +
        '<button type="button" data-a="prev"><b>\u2190 Prev</b></button><i aria-hidden="true">,</i>' +
        '<button type="button" data-a="next"><b>Next \u2192</b></button><i aria-hidden="true">,</i>' +
        '<button type="button" data-a="all" aria-haspopup="true"><b>All</b></button>' +
        '<button type="button" class="dx-close" data-a="close" aria-label="Close"><b>Close \u00d7</b></button>' +
      '</div>';
  }
  function nextHTML(kind, i, label) {
    var K = KIND[kind], d = K.data(), j = (i + 1) % d.length;
    return '<button type="button" class="dx-next" data-next="' + j + '">' +
      '<span class="dx-next-k">' + (label || ('Next ' + K.one.toLowerCase())) + ' \u2014 ' + pad(j + 1) + ' / ' + pad(d.length) + '</span>' +
      '<span class="dx-next-t">' + esc(K.name(d[j])) + '<i aria-hidden="true">\u2192</i></span></button>';
  }
  function decorateMat() {
    mBar.innerHTML = mBarHTML();
    var c = document.getElementById('mdContent');
    var old = c.querySelector('.dx-next');
    if (old) old.remove();
    c.insertAdjacentHTML('beforeend', nextHTML(M.kind, M.idx));
    c.scrollTop = 0;
  }
  function swap(inner, run) {
    if (reduce) { run(); return; }
    inner.classList.add('dx-out');
    setTimeout(function () { run(); requestAnimationFrame(function () { inner.classList.remove('dx-out'); }); }, 260);
  }
  function openMat(kind, idx) {
    var d = KIND[kind].data();
    idx = (idx + d.length) % d.length;
    var was = mat.classList.contains('mat-open') && !mat.classList.contains('mat-closing');
    M.kind = kind; M.idx = idx;
    if (!was) { origMat(dummy, kind, idx); decorateMat(); return; }
    swap(mat.querySelector('.md-wrap'), function () {
      mat.classList.remove('mat-open');        // so it fills in place, without the close-and-open wipe
      origMat(dummy, kind, idx);
      decorateMat();
    });
  }
  window.matSelect = function (rowEl, kind, idx) {
    if (mat.classList.contains('mat-open')) { openMat(kind, idx); return; }
    M.kind = kind; M.idx = idx;
    origMat(rowEl || dummy, kind, idx);
    decorateMat();
  };

  function indexHTML() {
    var K = KIND[ixKind], d = K.data();
    return '<div class="dx-bar"><p class="dx-where"><small>Everything</small></p><div class="dx-ctl">' +
      ['project', 'fragment'].map(function (k, n) {
        return (n ? '<i aria-hidden="true">,</i>' : '') + '<button type="button" data-k="' + k + '" aria-current="' + (k === ixKind) + '"><b>' + KIND[k].many + '</b><sup>' + pad(KIND[k].data().length) + '</sup></button>';
      }).join('') +
      '<button type="button" class="dx-close" data-a="shut" aria-label="Close the index"><b>Back \u00d7</b></button></div></div>' +
      '<div class="dx-index-body"><ol class="dx-list">' + d.map(function (it, i) {
        return '<li><button type="button" data-i="' + i + '" aria-current="' + (ixKind === M.kind && i === M.idx) + '"><span class="n">' + pad(i + 1) + '</span>' +
          '<span class="t">' + esc(K.name(it)) + '</span><span class="s">' + esc(K.sub(it)) + '</span></button></li>';
      }).join('') + '</ol></div>';
  }
  function showIndex(on) {
    if (on) { ixKind = M.kind; mIndex.innerHTML = indexHTML(); }
    mIndex.classList.toggle('on', on);
    mat.classList.toggle('dx-ix-on', on);
    mIndex.setAttribute('aria-hidden', on ? 'false' : 'true');
    if (on) { var cur = mIndex.querySelector('[aria-current="true"]') || mIndex.querySelector('button'); if (cur) cur.focus({ preventScroll: true }); }
  }
  mIndex.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.a === 'shut') { showIndex(false); return; }
    if (b.dataset.k) { if (b.dataset.k !== ixKind) { ixKind = b.dataset.k; mIndex.innerHTML = indexHTML(); } return; }
    if (b.dataset.i != null) {
      var k = ixKind, i = +b.dataset.i;
      showIndex(false);
      if (k !== M.kind || i !== M.idx) openMat(k, i);
    }
  });
  mBar.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var a = b.dataset.a;
    if (a === 'prev') openMat(M.kind, M.idx - 1);
    else if (a === 'next') openMat(M.kind, M.idx + 1);
    else if (a === 'all') showIndex(true);
    else if (a === 'close') { showIndex(false); matClose(); }
  });
  document.getElementById('mdContent').addEventListener('click', function (e) {
    var b = e.target.closest('.dx-next');
    if (b) openMat(M.kind, +b.dataset.next);
  });

  // ───────────── Experiences: the companies ─────────────
  var asc = document.getElementById('ascentOuter');
  var origAsc = window.ascentSelect;
  var A = { idx: 0 };
  var JOBS = typeof ASCENT_JOBS !== 'undefined' ? ASCENT_JOBS : [];
  var aBar = document.createElement('div');
  aBar.className = 'dx-bar';
  asc.querySelector('.ad-topbar').appendChild(aBar);
  var aContent = asc.querySelector('.ad-content');
  var aKicker = document.createElement('p');
  aKicker.className = 'ad-kicker';
  aContent.insertBefore(aKicker, aContent.firstChild);
  function decorateAsc() {
    var n = JOBS.length, j = JOBS[A.idx];
    aBar.innerHTML = '<p class="dx-where"><small>Experience</small><span class="dx-roll"><span>' + pad(A.idx + 1) + '</span></span><small>/ ' + pad(n) + '</small></p>' +
      '<div class="dx-ctl">' + JOBS.map(function (job, i) {
        return (i ? '<i aria-hidden="true">,</i>' : '') + '<button type="button" data-i="' + i + '" aria-current="' + (i === A.idx) + '"><b>' + esc(title(job.name)) + '</b></button>';
      }).join('') + '<button type="button" class="dx-close" data-a="close" aria-label="Close"><b>Close \u00d7</b></button></div>';
    aKicker.textContent = title(j.name) + ' \u00b7 ' + j.period;
    var old = aContent.querySelector('.dx-next');
    if (old) old.remove();
    var k = (A.idx + 1) % n;
    aContent.insertAdjacentHTML('beforeend', '<button type="button" class="dx-next" data-next="' + k + '"><span class="dx-next-k">Next company \u2014 ' + pad(k + 1) + ' / ' + pad(n) + '</span>' +
      '<span class="dx-next-t">' + esc(title(JOBS[k].name)) + '<i aria-hidden="true">\u2192</i></span></button>');
    aContent.scrollTop = 0;
  }
  function openAsc(idx) {
    var n = JOBS.length;
    idx = (idx + n) % n;
    var was = asc.classList.contains('ascent-open') && !asc.classList.contains('ascent-closing');
    A.idx = idx;
    if (!was) { origAsc(dummy, idx); decorateAsc(); return; }
    swap(asc.querySelector('.ad-wrap'), function () {
      asc.classList.remove('ascent-open');
      origAsc(dummy, idx);
      decorateAsc();
    });
  }
  window.ascentSelect = function (rowEl, idx) {
    if (asc.classList.contains('ascent-open')) { openAsc(idx); return; }
    A.idx = idx;
    origAsc(rowEl || dummy, idx);
    decorateAsc();
  };
  aBar.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.a === 'close') { ascentClose(); return; }
    if (b.dataset.i != null && +b.dataset.i !== A.idx) openAsc(+b.dataset.i);
  });
  aContent.addEventListener('click', function (e) {
    var b = e.target.closest('.dx-next');
    if (b) openAsc(+b.dataset.next);
  });

  // ← / → move between them while one is open; Esc closes the index first
  window.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === 'Escape' && mIndex.classList.contains('on')) { showIndex(false); e.stopImmediatePropagation(); e.preventDefault(); return; }
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var d = e.key === 'ArrowLeft' ? -1 : 1;
    var page = typeof _currentPage !== 'undefined' ? _currentPage : '';
    if (page === 'page-signal' && mat.classList.contains('mat-open') && !mIndex.classList.contains('on')) { openMat(M.kind, M.idx + d); e.preventDefault(); }
    else if (page === 'page-ascent' && asc.classList.contains('ascent-open')) { openAsc(A.idx + d); e.preventDefault(); }
  }, true);
  // closing the panel also closes the index
  new MutationObserver(function () { if (!mat.classList.contains('mat-open')) showIndex(false); })
    .observe(mat, { attributes: true, attributeFilter: ['class'] });
})();
