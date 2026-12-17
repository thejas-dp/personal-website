/* ═══════════════════════════════════════════════════════════════════
   ABOUT — statements

   Adapted from niceunderground.xyz/about: big lines spread across a
   12-column grid slide up out of their masks, staggered, as each block
   scrolls into view, with the body copy rising underneath.
   The glow on the lines is drawn by about/liquid.js.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var root = document.getElementById('abRoot');
  if (!root) return;
  // the page itself scrolls now (flow/flow.js); before that the panel did
  var flow = document.documentElement.classList.contains('flow');
  var scroller = flow ? null : root.closest('.asp-right');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var blocks = [].slice.call(root.querySelectorAll('[data-reveal]'));
  var io = null;

  function arm() {
    if (io) io.disconnect();
    blocks.forEach(function (b) { b.classList.remove('ab-in'); });
    if (reduce || !('IntersectionObserver' in window)) { blocks.forEach(function (b) { b.classList.add('ab-in'); }); return; }
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('ab-in'); io.unobserve(e.target); } });
    }, { root: scroller, threshold: 0.2 });
    blocks.forEach(function (b) { io.observe(b); });
  }

  window.aboutEnter = function () {
    if (flow) return;
    scroller.scrollTop = 0;
    requestAnimationFrame(arm);
  };
  var page = document.getElementById('page-about');
  if (flow) arm();
  else if (page && page.classList.contains('sp-active')) window.aboutEnter();
})();
