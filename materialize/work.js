/* ═══════════════════════════════════════════════════════════════════
   WORK — pick a list, then scroll it (kissbranding.co.uk/what-we-do)
   See materialize/work.css. Their ServicesList, without GSAP: every
   title is scrubbed by scroll from when its top reaches 70% of the panel
   to when its bottom leaves 30%. First half: content x 0 → 10rem, number
   x 0 → 5rem, opacity .2 → 1 and blur 5px → 0 (ease out). Second half:
   back to 0, .2 and 5px (ease in). Narrow screens: a small slide, no blur.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var mat = document.getElementById('matOuter');
  var holder = mat && mat.querySelector('.mo-inner');
  if (!holder || typeof projectData === 'undefined' || typeof fragmentData === 'undefined') return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  // a logo and a picture for each entry: the brand from the page's own logo map,
  // the entry's image, or else the first screenshot in its write-up
  function brandOf(key) { return (typeof BRAND_LOGOS !== 'undefined' && BRAND_LOGOS[String(key || '').toLowerCase()]) || null; }
  function picOf(o) {
    if (o.img) return o.img;
    var m = JSON.stringify(o).match(/images\/(?!brands\/)[^"'\\)]+?\.(?:webp|png|jpe?g)/);
    return m ? m[0] : '';
  }
  var LISTS = {
    project: projectData.map(function (p, i) { return { i: i, name: p.name, tag: 'Case study', desc: p.subtitle, logo: brandOf(p.name), pic: picOf(p) }; }),
    fragment: fragmentData.map(function (f, i) { return { i: i, name: f.platform, tag: f.label, desc: f.sub || f.heading, logo: brandOf(f.platform), pic: picOf(f) }; })
  };

  var sec = document.createElement('section');
  sec.className = 'kw';
  sec.setAttribute('aria-label', 'Work');
  var WHAT = {
    project: 'Case studies are whole projects I worked on: the problem, what I designed and built, and what it changed.',
    fragment: 'Observations are short notes on products I use: one thing that works or doesn\u2019t, and what I would change.'
  };
  sec.innerHTML =
    '<div class="kw-top">' +
      '<p class="kw-kicker">03 — Work</p>' +
      '<div class="kw-pick" role="group" aria-label="Choose a list">' +
        '<button type="button" data-l="project" aria-pressed="true"><span class="kw-u">Case studies</span><sup>(' + pad(LISTS.project.length) + ')</sup></button>' +
        '<span class="kw-sl" aria-hidden="true">/</span>' +
        '<button type="button" data-l="fragment" aria-pressed="false"><span class="kw-u">Observations</span><sup>(' + pad(LISTS.fragment.length) + ')</sup></button>' +
      '</div>' +
    '</div>' +
    '<div class="kw-side">' +
      '<p class="kw-what" aria-live="polite">' + WHAT.project + '</p>' +
      '<p class="kw-hint">Scroll through the list. Pick a title to open it.</p>' +
    '</div>' +
    '<ol class="kw-list"></ol>';
  holder.insertBefore(sec, holder.firstChild);
  var side = sec.querySelector('.kw-side'), top = sec.querySelector('.kw-top'), what = sec.querySelector('.kw-what'), list = sec.querySelector('.kw-list');
  var picks = [].slice.call(sec.querySelectorAll('.kw-pick button'));
  var kind = 'project', items = [];

  function fill() {
    list.innerHTML = LISTS[kind].map(function (it, k) {
      var len = String(it.name).length;
      var fit = len <= 9 ? 1 : len <= 14 ? 0.8 : len <= 22 ? 0.62 : 0.5;
      return '<li class="kw-i"><button type="button" class="kw-b" data-i="' + it.i + '">' +
        '<span class="kw-n">' + pad(k + 1) + '.</span>' +
        '<span class="kw-c"><span class="kw-t" style="--fit:' + fit + '">' + esc(it.name) + '</span>' +
        '<span class="kw-d">' + (it.logo ? '<img class="kw-logo' + (it.logo.tile ? ' kw-logo--tile' : '') + '" src="' + esc(it.logo.src) + '" alt="' + esc(it.logo.name) + '" loading="lazy" decoding="async">' : '') +
        '<small>' + esc(it.tag) + '</small>' + esc(it.desc) + '</span>' +
        (it.pic ? '<span class="kw-pic"><img src="' + esc(it.pic) + '" alt="" loading="lazy" decoding="async"></span>' : '') +
        '</span></button></li>';
    }).join('');
    plain();
    items = [].slice.call(list.querySelectorAll('.kw-i')).map(function (li) {
      return { li: li, c: li.querySelector('.kw-c'), n: li.querySelector('.kw-n') };
    });
  }
  // on narrow screens the titles pass under the sticky picker: no glow there
  function plain() {
    var on = window.innerWidth <= 900;
    [].forEach.call(list.querySelectorAll('.kw-t'), function (t) { t.classList.toggle('kw-plain', on); if (on) t.classList.remove('lq-t'); });
  }
  function pick(k) {
    if (k === kind && items.length) return;
    kind = k;
    picks.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.l === k ? 'true' : 'false'); });
    list.classList.add('out');
    what.classList.add('out');
    setTimeout(function () { what.textContent = WHAT[k]; what.classList.remove('out'); }, reduce ? 0 : 260);
    setTimeout(function () { fill(); goal = null; pos = 0; holder.scrollTop = 0; update(); list.classList.remove('out'); }, reduce ? 0 : 320);
  }
  sec.addEventListener('click', function (e) {
    var p = e.target.closest('.kw-pick button');
    if (p) { pick(p.dataset.l); return; }
    var b = e.target.closest('.kw-b');
    if (b && typeof matSelect === 'function') matSelect(b, kind, +b.dataset.i);
  });

  function outE(t) { return 1 - (1 - t) * (1 - t); }   // power2.out
  function inE(t) { return t * t; }                    // power2.in
  function update() {
    ticking = false;
    var H = holder.clientHeight;
    var th = top.offsetHeight;
    sec.style.setProperty('--kw-top', th + 'px');
    side.style.height = window.innerWidth > 900 ? (H - th) + 'px' : '';
    if (reduce) return;
    var top0 = holder.getBoundingClientRect().top, wide = window.innerWidth >= 1200;
    var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    var X = wide ? 10 * rem : 2 * rem, XN = wide ? 5 * rem : 1 * rem;
    items.forEach(function (o) {
      var r = o.li.getBoundingClientRect();
      var top = r.top - top0, start = H * 0.7, end = H * 0.3;
      var p = clamp((start - top) / (start - end + r.height));
      var x, a, bl;
      if (p <= 0.5) { var t = outE(p / 0.5); x = p / 0.5; a = 0.2 + 0.8 * t; bl = 5 * (1 - t); }
      else { var u = (p - 0.5) / 0.5; x = 1 - u; var e = inE(u); a = 1 - 0.8 * e; bl = 5 * e; }
      o.c.style.transform = 'translate3d(' + (x * X).toFixed(1) + 'px,0,0)';
      o.n.style.transform = 'translate3d(' + (x * XN).toFixed(1) + 'px,0,0)';
      o.li.style.opacity = a.toFixed(3);
      o.li.style.filter = wide && bl > 0.05 ? 'blur(' + bl.toFixed(2) + 'px)' : 'none';
    });
  }
  // smooth wheel scrolling, as the reference does with Lenis: the wheel sets a
  // goal and the list glides to it (touch and keyboard keep native scrolling)
  var goal = null, pos = 0;
  function max() { return holder.scrollHeight - holder.clientHeight; }
  function glide() {
    if (goal === null) return;
    pos += (goal - pos) * 0.09;
    if (Math.abs(goal - pos) < 0.4) { pos = goal; goal = null; }
    holder.scrollTop = pos;
    update();
    if (goal !== null) requestAnimationFrame(glide);
  }
  holder.addEventListener('wheel', function (e) {
    if (reduce || e.ctrlKey || window.innerWidth <= 900) return;
    e.preventDefault();
    var d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? holder.clientHeight : 1);
    var idle = goal === null;
    if (idle) pos = holder.scrollTop;
    goal = Math.max(0, Math.min(max(), (idle ? pos : goal) + d));
    if (idle) requestAnimationFrame(glide);
  }, { passive: false });
  var ticking = false;
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  holder.addEventListener('scroll', function () { if (goal === null) req(); }, { passive: true });
  window.addEventListener('resize', function () { plain(); req(); });
  new MutationObserver(function () {
    if (!document.getElementById('page-signal').classList.contains('sp-active')) return;
    requestAnimationFrame(update);
    // once, on arrival: the underline sweeps under the other list, to show it can be chosen
    sec.classList.remove('kw-cue'); void sec.offsetWidth; sec.classList.add('kw-cue');
  }).observe(document.getElementById('page-signal'), { attributes: true, attributeFilter: ['class'] });
  [].forEach.call(document.querySelectorAll('#page-signal .md-back'), function (b) { b.textContent = '\u00d7 Close'; });
  fill();
  update();
})();
