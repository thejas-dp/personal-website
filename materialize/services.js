/* ═══════════════════════════════════════════════════════════════════
   SIGNAL (originally "Materialize") — numbered service columns

   Layout and motion adapted from the services grid on bynikistudio.com:
   a small index, a geometric mark, a wide two-line heading and a numbered
   list with dashed rules. When the page opens, each mark spins into place,
   the heading lines rise out of a mask and the rows arrive one by one with
   their rules drawing in. While the panel scrolls, the marks keep turning.
   Rows open the existing case / observation detail.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var root = document.getElementById('nkRoot');
  if (!root || typeof projectData === 'undefined' || typeof fragmentData === 'undefined') return;

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function fill(listId, kind, items, name, tag) {
    var list = document.getElementById(listId);
    if (!list) return;
    list.innerHTML = items.map(function (it, i) {
      return '<li class="nk-row" style="--d:' + (i * 70) + 'ms">' +
        '<button type="button" data-kind="' + kind + '" data-i="' + i + '">' +
          '<i class="nk-dot" aria-hidden="true"></i>' +
          '<span class="nk-num">' + pad(i + 1) + '.</span>' +
          '<span class="nk-name">' + esc(name(it)) + '</span>' +
          '<span class="nk-tag">' + esc(tag(it)) + '</span>' +
        '</button><span class="nk-rule" aria-hidden="true"></span></li>';
    }).join('');
  }
  fill('nkCases', 'project', projectData, function (p) { return p.name; }, function (p) { return p.subtitle; });
  fill('nkNotes', 'fragment', fragmentData, function (f) { return f.platform; }, function (f) { return f.heading.replace(/^[^:]+:\s*/, ''); });

  root.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-kind]');
    if (!b || typeof matSelect !== 'function') return;
    matSelect(b.closest('.nk-row'), b.dataset.kind, +b.dataset.i);
  });

  // the marks keep turning while the panel scrolls (one turns each way)
  var scroller = root.closest('.mo-inner');
  if (scroller) {
    var ticking = false;
    scroller.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        root.style.setProperty('--spin', (scroller.scrollTop * 0.35).toFixed(1) + 'deg');
        ticking = false;
      });
    }, { passive: true });
  }

  // entrance: replayed every time the page opens
  window.nkReveal = function () {
    root.classList.remove('nk-in');
    if (scroller) { scroller.scrollTop = 0; root.style.setProperty('--spin', '0deg'); }
    void root.offsetWidth;
    requestAnimationFrame(function () { root.classList.add('nk-in'); });
  };
  var page = document.getElementById('page-signal');
  if (page && page.classList.contains('sp-active')) window.nkReveal();
})();
