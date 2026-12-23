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
  // ── Baseline-style grid: a narrow rail on the left (where you are, the contents,
  // then the title and the facts at its foot, pinned while you read) and a wide
  // main column that opens on the lead as a big statement, then the chapters.
  // Inside a chapter the text sits on three columns, the paragraphs staggered
  // left and right; quotes, numbers and lists run the full width.
  function grid(railTop, railFoot, mainTop) {
    var g = document.createElement('div');
    g.className = 'dx-grid';
    g.innerHTML = '<aside class="dx-rail"><div class="dx-rail-top">' + railTop + '</div><div class="dx-rail-foot">' + railFoot + '</div></aside>' +
      '<div class="dx-main">' + mainTop + '</div>';
    return g;
  }
  function chapter(t, i, nodes) {
    var sec = document.createElement('section');
    sec.className = 'dx-ch';
    sec.innerHTML = '<header class="dx-ch-h"><h3 class="dx-ch-t">' + esc(t) + '</h3><span class="dx-ch-n">' + pad(i + 1) + '</span></header>';
    var b = document.createElement('div');
    b.className = 'dx-ch-b';
    var k = 0;
    nodes.forEach(function (n) {
      n.style.marginTop = ''; n.style.marginBottom = '';
      if (n.matches('.md-body, .ad-did-text, p:not([class])')) n.classList.add(k++ % 2 ? 'dx-r' : 'dx-l');
      else n.classList.add('dx-w');
      b.appendChild(n);
    });
    sec.appendChild(b);
    return sec;
  }
  // ── the write-up as an editorial page: a hero with the facts, then numbered
  // chapters (one per label in the text), with a contents list pinned beside them
  function words(el) { return (el.textContent || '').trim().split(/\s+/).length; }
  function reflowMat(c) {
    var K = KIND[M.kind], item = K.data()[M.idx];
    var flat = [];
    [].slice.call(c.children).forEach(function (n) {
      if (n.classList.contains('md-section')) [].slice.call(n.children).forEach(function (x) { flat.push(x); });
      else flat.push(n);
    });
    var kick = flat.filter(function (n) { return n.matches('.md-role, .md-platform-badge'); })[0];
    var head = flat.filter(function (n) { return n.classList.contains('md-heading'); })[0];
    var sub = flat.filter(function (n) { return n.classList.contains('md-subtitle'); })[0];
    var rest = flat.filter(function (n) { return n !== kick && n !== head && n !== sub && !n.classList.contains('md-divider'); });
    var chs = [], ch = null;
    rest.forEach(function (n) {
      if (n.matches('.md-section-label, .md-sec-label')) { ch = { t: n.textContent.trim(), nodes: [] }; chs.push(ch); return; }
      if (!ch) { ch = { t: M.kind === 'project' ? 'Overview' : 'The observation', nodes: [] }; chs.push(ch); }
      ch.nodes.push(n);
    });
    var min = Math.max(1, Math.round(words(c) / 230));
    var lead = M.kind === 'project' ? (sub ? sub.textContent : item.subtitle) : (item.sub || '');
    var facts = '<dl class="dx-facts">' +
        (kick ? '<div><dt>' + (M.kind === 'project' ? 'Role' : 'Product') + '</dt><dd class="dx-kick"></dd></div>' : '') +
        '<div><dt>Reading time</dt><dd>' + min + ' min</dd></div>' +
        (chs.length > 1 ? '<div><dt>Chapters</dt><dd>' + pad(chs.length) + '</dd></div>' : '') + '</dl>';
    var toc = chs.length > 1 ? '<nav class="dx-toc" aria-label="Chapters"><p class="dx-toc-k">Contents</p><ol>' + chs.map(function (x, i) {
      return '<li><button type="button" data-ch="' + i + '"><span>' + pad(i + 1) + '</span>' + esc(x.t) + '</button></li>';
    }).join('') + '</ol></nav>' : '';
    // results first: a case study opens with its headline numbers, before the story
    var keys = [];
    if (M.kind === 'project') {
      if (item.stats && item.stats.length) keys = item.stats.map(function (x) { return [x.value, String(x.label).replace(/\n/g, ' ')]; });
      else { var mb = c.querySelector('.md-metrics'); if (mb) keys = [].slice.call(mb.querySelectorAll('.md-metric')).map(function (m) {
        var n = m.querySelector('.md-metric-num'), l = m.querySelector('.md-metric-label'); return [n ? n.textContent : '', l ? l.textContent : '']; }); }
    }
    var keyHtml = keys.length ? '<dl class="dx-key">' + keys.slice(0, 4).map(function (x) {
      return '<div><dt>' + esc(x[1]) + '</dt><dd>' + esc(x[0]) + '</dd></div>'; }).join('') + '</dl>' : '';
    var g = grid('<p class="dx-hero-k">' + K.one + ' ' + pad(M.idx + 1) + ' / ' + pad(K.data().length) + '</p>' + toc,
      '<div class="dx-hero-t"></div>' + facts,
      (lead ? '<p class="dx-lead">' + esc(lead) + '</p>' : '') + keyHtml);
    if (head) g.querySelector('.dx-hero-t').appendChild(head);
    if (kick) { kick.classList.add('dx-kick-in'); g.querySelector('.dx-kick').appendChild(kick); }
    var body = document.createElement('div');
    body.className = 'dx-chs' + (chs.length < 2 ? ' dx-chs--one' : '');
    chs.forEach(function (x, i) { body.appendChild(chapter(x.t, i, x.nodes)); });
    g.querySelector('.dx-main').appendChild(body);
    c.innerHTML = '';
    c.appendChild(g);
  }
  function tocSync(c) {
    var secs = c.querySelectorAll('.dx-ch'), btns = c.querySelectorAll('.dx-toc button');
    if (!secs.length) return;
    var line = c.getBoundingClientRect().top + c.clientHeight * 0.35, cur = 0;
    for (var i = 0; i < secs.length; i++) if (secs[i].getBoundingClientRect().top <= line) cur = i;
    for (var k = 0; k < btns.length; k++) btns[k].setAttribute('aria-current', k === cur ? 'true' : 'false');
  }
  function decorateMat() {
    mBar.innerHTML = mBarHTML();
    var c = document.getElementById('mdContent');
    var old = c.querySelector('.dx-next');
    if (old) old.remove();
    if (!c.querySelector('.dx-grid')) reflowMat(c);
    (c.querySelector('.dx-main') || c).insertAdjacentHTML('beforeend', nextHTML(M.kind, M.idx));
    c.scrollTop = 0;
    tocSync(c);
  }
  (function () {
    var c = document.getElementById('mdContent'), t = false;
    c.addEventListener('scroll', function () { if (!t) { t = true; requestAnimationFrame(function () { t = false; tocSync(c); }); } }, { passive: true });
    c.addEventListener('click', function (e) {
      var b = e.target.closest('.dx-toc button');
      if (!b) return;
      var sec = c.querySelectorAll('.dx-ch')[+b.dataset.ch];
      if (sec) c.scrollTo({ top: sec.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop - 24, behavior: reduce ? 'auto' : 'smooth' });
    });
  })();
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
  // the profile on the same grid: the rail holds where you are, the role and the
  // three facts; the main column opens on what the job was, then two chapters
  (function () {
    var g = grid('', '<div class="dx-hero-t"></div>', '');
    g.querySelector('.dx-rail-top').appendChild(aKicker);
    var logo = document.createElement('div');
    logo.className = 'dx-hero-logo';
    g.querySelector('.dx-rail-top').appendChild(logo);
    g.querySelector('.dx-hero-t').appendChild(document.getElementById('adHeading'));
    g.querySelector('.dx-rail-foot').appendChild(aContent.querySelector('.ad-meta-cols'));
    var main = g.querySelector('.dx-main');
    var desc = document.getElementById('adDesc');
    desc.classList.add('dx-lead');
    main.appendChild(desc);
    var labels = [].slice.call(aContent.querySelectorAll(':scope > .ad-section-label'));
    var body = document.createElement('div');
    body.className = 'dx-chs';
    labels.forEach(function (lab, i) {
      var block = lab.nextElementSibling;
      body.appendChild(chapter(title(lab.textContent.trim()), i, [block]));
      lab.remove();
    });
    main.appendChild(body);
    aContent.insertBefore(g, aContent.firstChild);
  })();
  function decorateAsc() {
    var n = JOBS.length, j = JOBS[A.idx];
    aBar.innerHTML = '<p class="dx-where"><small>Experience</small><span class="dx-roll"><span>' + pad(A.idx + 1) + '</span></span><small>/ ' + pad(n) + '</small></p>' +
      '<div class="dx-ctl">' + JOBS.map(function (job, i) {
        return (i ? '<i aria-hidden="true">,</i>' : '') + '<button type="button" data-i="' + i + '" aria-current="' + (i === A.idx) + '"><b>' + esc(title(job.name)) + '</b></button>';
      }).join('') + '<button type="button" class="dx-close" data-a="close" aria-label="Close"><b>Close \u00d7</b></button></div>';
    aKicker.textContent = 'Experience ' + pad(A.idx + 1) + ' \u00b7 ' + title(j.name);
    var lg = asc.querySelector('.ad-logo-ghost'), hl = aContent.querySelector('.dx-hero-logo');
    if (lg && hl) hl.innerHTML = lg.innerHTML;
    var old = aContent.querySelector('.dx-next');
    if (old) old.remove();
    var k = (A.idx + 1) % n;
    aContent.querySelector('.dx-main').insertAdjacentHTML('beforeend', '<button type="button" class="dx-next" data-next="' + k + '"><span class="dx-next-k">Next company \u2014 ' + pad(k + 1) + ' / ' + pad(n) + '</span>' +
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
  // frames that must never scroll (see the end of site/detail.css)
  function pinFrame(el) {
    if (!el) return;
    el.addEventListener('scroll', function () { if (el.scrollTop || el.scrollLeft) { el.scrollTop = 0; el.scrollLeft = 0; } });
  }
  [].forEach.call(document.querySelectorAll('.spage, .spage .asp-layout, #page-ascent .xp-pin, #ascentOuter, #matOuter, #ascentOuter .ad-wrap, #matOuter .md-wrap'), pinFrame);
  // fail-safe: if a browser marks a panel open but its reveal never runs (the
  // clip-path / visibility transition), show it anyway shortly after
  function failSafe(outer, cls, wrapSel) {
    var wrap = outer.querySelector(wrapSel), timers = [];
    var FORCE = ['visibility', 'clip-path', 'pointer-events', 'position', 'top', 'left', 'right', 'bottom', 'width', 'height', 'z-index', 'opacity', 'transform', 'transition'];
    function clear() { FORCE.forEach(function (k) { wrap.style.removeProperty(k); }); }
    function check() {
      if (!outer.classList.contains(cls)) return;
      var cs = getComputedStyle(wrap), r = wrap.getBoundingClientRect();
      var hit = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
      var shown = cs.visibility === 'visible' && +cs.opacity > 0.5 && r.height > innerHeight * 0.5 &&
        (!cs.clipPath || cs.clipPath === 'none' || /^inset\(0(px)?\)$/.test(cs.clipPath.replace(/ 0(px)?/g, ''))) &&
        !!(hit && wrap.contains(hit));
      if (shown) return;
      // not on screen: lift it over everything and show it without the reveal
      // an explicit size, so it fills the screen even if the box around it has collapsed
      var set = { visibility: 'visible', 'clip-path': 'none', 'pointer-events': 'auto', position: 'fixed', top: '0', left: '0', right: 'auto', bottom: 'auto',
        width: '100vw', height: '100dvh', 'z-index': '2147483000', opacity: '1', transform: 'none', transition: 'none' };
      Object.keys(set).forEach(function (k) { wrap.style.setProperty(k, set[k], 'important'); });
    }
    new MutationObserver(function () {
      timers.forEach(clearTimeout); timers = [];
      if (!outer.classList.contains(cls)) { clear(); return; }
      timers = [setTimeout(check, 1000), setTimeout(check, 2500)];
    }).observe(outer, { attributes: true, attributeFilter: ['class'] });
  }
  failSafe(asc, 'ascent-open', '.ad-wrap');
  failSafe(mat, 'mat-open', '.md-wrap');
  // closing the panel also closes the index
  new MutationObserver(function () { if (!mat.classList.contains('mat-open')) showIndex(false); })
    .observe(mat, { attributes: true, attributeFilter: ['class'] });
})();
