/* ═══════════════════════════════════════════════════════════════════
   ABOUT — process (after kodeimmersive.com, "Our services")
   Their Services component: a tall section with a full-screen panel
   pinned inside it; the scroll through it picks the stage
   (floor(progress × stages)). On each stage the digit after "00" rolls
   (translateY, .5s), the stage word's letters fade back in in random
   order (.5s, spread over .35s), the "I …" lines fade in, and Prev / Next
   jump the scroll to the stage. A thin line under the header draws in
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
    { t: 'Ship', d: ['I', 'release small', 'watch what people do', 'and improve it'],
      i: ['Launch plans', 'Experiments', 'Enterprise rollout', 'Product analytics'] },
    { t: 'Grow', d: ['I', 'judge the work by revenue and activation', 'not by output', 'and care what it changed, not whose idea it was'],
      i: ['Revenue and activation goals', 'Growth experiments', 'Customer feedback loops', 'Founding-team decisions with the CEO and CTO'] }
  ];
  var N = STAGES.length;
  var PER = 1.15;                              // screens of scroll per stage

  var pin = sec.querySelector('.au-proc-pin');
  var roll = sec.querySelector('.au-proc-roll');
  var title = sec.querySelector('.au-proc-title');
  var desc = sec.querySelector('.au-proc-desc');
  var items = sec.querySelector('.au-proc-items');
  var btns = [].slice.call(sec.querySelectorAll('.au-proc-btns button'));
  var slash = sec.querySelector('.au-proc-btns span');
  roll.innerHTML = STAGES.map(function (s, k) { return '<span>' + (k + 1) + '</span>'; }).join('');
  var digits = [].slice.call(roll.children);
  var cur = -1;

  function esc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function show(k) {
    if (k === cur) return;
    cur = k;
    var st = STAGES[k];
    digits.forEach(function (el, v) { el.style.transform = 'translateY(' + (v * 100 - 100 * k) + '%)'; });
    title.setAttribute('aria-label', st.t);
    title.innerHTML = st.t.split('').map(function (c) {
      return '<span aria-hidden="true" style="--d:' + (reduce ? 0 : Math.random() * 0.35).toFixed(3) + 's">' + esc(c) + '</span>';
    }).join('');
    desc.innerHTML = st.d.map(esc).join('<br>');
    items.innerHTML = st.i.map(function (x, n) { return '<li style="--n:' + n + '">' + esc(x) + '</li>'; }).join('');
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
    // the bud opens over the stages and is a full flower by the last one
    if (window.auBloom) window.auBloom((p - 0.04) / 0.74, vis && page.classList.contains('sp-active'));
  }
  var page = document.getElementById('page-about');
  var ticking = false;
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

  sec.querySelector('.au-proc-btns').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var k = Math.max(0, Math.min(N - 1, cur + (+b.dataset.d)));
    var run = sec.offsetHeight - H();
    scroller.scrollTop = top0() + run * (k + 0.5) / N;
    update();
  });

  scroller.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', function () { layout(); req(); });
  new MutationObserver(function () { if (page.classList.contains('sp-active')) { layout(); req(); } })
    .observe(page, { attributes: true, attributeFilter: ['class'] });
  layout();
  show(0);
  update();
})();
