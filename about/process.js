/* ═══════════════════════════════════════════════════════════════════
   ABOUT — process (after kodeimmersive.com, "Our services"), five stages
   Their Services component: a tall section with a full-screen panel
   pinned inside it; the scroll through it picks the stage
   (floor(progress × stages)). On each stage the digit after "00" rolls
   (translateY), the stage word rolls with it in a mask, the "I …" lines
   rise in line by line, and Prev / Next glide the scroll to the stage. A thin line under the header draws in
   once the panel is in place. No 3D object here.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var sec = document.getElementById('auProc');
  if (!sec) return;
  var scroller = sec.closest('.asp-right');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var STAGES = [
    { t: 'Frame', d: ['I', 'sit with the customer and the sales team', 'write the problem in one line', 'and agree what solving it is worth'],
      i: ['Enterprise discovery with banks and NBFCs', 'Problem statements', 'Opportunity sizing', 'Roadmaps and priorities'] },
    { t: 'Design', d: ['I', 'find where product, data and workflow touch', 'design the system, not the feature', 'and prototype it before it is built'],
      i: ['User flows and prototypes', 'Interfaces through to what ships', 'Agent behaviour and workflows', 'System logic'] },
    { t: 'Build', d: ['I', 'build it with engineering', 'release small', 'and get it live with real customers'],
      i: ['Specs, built with the CTO', 'Small, frequent releases', 'Launch plans', 'Enterprise rollout'] },
    { t: 'Measure', d: ['I', 'watch what people do', 'judge it by revenue and activation, not by output', 'and learn what to change'],
      i: ['Revenue and activation goals', 'Product analytics', 'Customer feedback loops', 'Experiments'] },
    { t: 'Grow', d: ['I', 'take what works to more customers', 'grow it with the sales team', 'and care what it changed, not whose idea it was'],
      i: ['Growth experiments', 'Activation and adoption', 'Enterprise deals with the CEO', 'What to build next, with the CEO and CTO'] }
  ];
  var N = STAGES.length;
  var PER = 1.6;                               // screens of scroll per stage

  var pin = sec.querySelector('.au-proc-pin');
  var roll = sec.querySelector('.au-proc-roll');
  var title = sec.querySelector('.au-proc-title');
  var desc = sec.querySelector('.au-proc-desc');
  var items = sec.querySelector('.au-proc-items');
  var btns = [].slice.call(sec.querySelectorAll('.au-proc-btns button'));
  var slash = sec.querySelector('.au-proc-btns span');
  roll.innerHTML = STAGES.map(function (s, k) { return '<span>' + (k + 1) + '</span>'; }).join('');
  var digits = [].slice.call(roll.children);
  // the stage words sit stacked in one masked cell and roll like the digit
  title.innerHTML = '<span class="au-proc-words">' + STAGES.map(function (s) { return '<span>' + esc(s.t) + '</span>'; }).join('') + '</span>';
  var words = [].slice.call(title.firstChild.children);
  var cur = -1;

  function esc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function lines(arr) { return arr.map(function (x, n) { return '<span class="au-ml" style="--n:' + n + '"><span>' + esc(x) + '</span></span>'; }); }
  function show(k) {
    if (k === cur) return;
    var up = k > cur;
    cur = k;
    var st = STAGES[k];
    digits.forEach(function (el, v) { el.style.transform = 'translateY(' + (v - k) * 100 + '%)'; });
    words.forEach(function (el, v) { el.style.transform = 'translateY(' + (v - k) * 105 + '%)'; el.setAttribute('aria-hidden', v === k ? 'false' : 'true'); });
    title.setAttribute('aria-label', st.t);
    sec.classList.toggle('au-proc-down', !up);
    desc.innerHTML = lines(st.d).join('');
    items.innerHTML = lines(st.i).map(function (x) { return '<li>' + x + '</li>'; }).join('');
    sec.classList.remove('au-proc-swap'); void sec.offsetWidth; sec.classList.add('au-proc-swap');
    btns[0].classList.toggle('off', k === 0);
    btns[1].classList.toggle('off', k === N - 1);
    slash.classList.toggle('off', k === 0 || k === N - 1);
  }

  function H() { return scroller.clientHeight; }
  function layout() {
    sec.style.height = (H() * (N * PER + 1)) + 'px';
    pin.style.height = H() + 'px';
  }
  function top0() { return sec.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop; }
  function update() {
    ticking = false;
    var h = H(), run = sec.offsetHeight - h, y = scroller.scrollTop - top0();
    var p = Math.max(0, Math.min(1, y / run));
    show(Math.min(Math.floor(p * N), N - 1));
    var vis = y > -h * 0.35 && y < run + h * 0.5;
    sec.classList.toggle('au-proc-in', vis);
    // a closed bud through the first stage; it opens over the rest and is a
    // full flower on the last one
    if (window.auBloom) window.auBloom((p - 1 / N) / (1 - 1.6 / N), vis && page.classList.contains('sp-active'), p);
  }
  var page = document.getElementById('page-about');
  var ticking = false;
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

  sec.querySelector('.au-proc-btns').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var k = Math.max(0, Math.min(N - 1, cur + (+b.dataset.d)));
    var run = sec.offsetHeight - H();
    glideTo(top0() + run * (k + 0.5) / N);
  });

  // smooth wheel scrolling for the whole About page (as on Work): the wheel
  // sets a goal and the page eases to it; touch and keys stay native
  var goal = null, pos = 0;
  function maxY() { return scroller.scrollHeight - scroller.clientHeight; }
  function glide() {
    if (goal === null) return;
    pos += (goal - pos) * 0.075;
    if (Math.abs(goal - pos) < 0.4) { pos = goal; goal = null; }
    scroller.scrollTop = pos;
    update();
    if (goal !== null) requestAnimationFrame(glide);
  }
  function glideTo(y) {
    var idle = goal === null;
    if (idle) pos = scroller.scrollTop;
    goal = Math.max(0, Math.min(maxY(), y));
    if (reduce) { scroller.scrollTop = goal; goal = null; update(); return; }
    if (idle) requestAnimationFrame(glide);
  }
  scroller.addEventListener('wheel', function (e) {
    if (reduce || e.ctrlKey || window.innerWidth <= 900) return;
    e.preventDefault();
    var d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? scroller.clientHeight : 1);
    glideTo((goal === null ? scroller.scrollTop : goal) + d);
  }, { passive: false });
  scroller.addEventListener('scroll', function () { if (goal === null) req(); }, { passive: true });
  new MutationObserver(function () { if (!page.classList.contains('sp-active')) goal = null; })
    .observe(page, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', function () { layout(); req(); });
  new MutationObserver(function () { if (page.classList.contains('sp-active')) { layout(); req(); } })
    .observe(page, { attributes: true, attributeFilter: ['class'] });
  layout();
  show(0);
  update();
})();
