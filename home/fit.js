/* HOME — make the four words fill the screen.
   The longest word (EXPERIENCES) is fitted to the width left beside its
   number; all four rows share that size, capped so they fit the height.
   The letter width (font-stretch) is chosen so the words also fill the
   height: as wide as possible while four rows still reach top to bottom. */
(function () {
  'use strict';
  var rows = document.querySelector('.ln-rows');
  if (!rows) return;
  var nav = document.getElementById('landingNav');
  var words = [].slice.call(rows.querySelectorAll('.ln-main-text'));
  if (!words.length) return;

  function measure(stretch) {
    nav.style.setProperty('--ln-stretch', stretch + '%');
    nav.style.setProperty('--ln-size', '100px');
    var widest = 0, widestRow = null;
    words.forEach(function (w) { var r = w.getBoundingClientRect().width; if (r > widest) { widest = r; widestRow = w.closest('.ln-row-inner'); } });
    if (!widest) return 0;
    // room = row width minus padding, gap and the number column of that row
    var cs = getComputedStyle(widestRow);
    var num = widestRow.querySelector('.ln-num-col');
    var room = widestRow.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
             - (num ? num.getBoundingClientRect().width + parseFloat(cs.columnGap || cs.gap || 0) : 0);
    return 100 * room / widest * 0.985;
  }

  // widest letters that still let the four rows fill the height
  var STRETCH = [125, 118, 112, 106, 100, 94, 88, 82, 76, 70, 62];
  function fit() {
    var W = rows.clientWidth, H = rows.clientHeight;
    if (!W || !H) return;
    var byH = H / words.length / 0.86;                      // line-height .8 plus a little air
    var size = 0, pick = 100;
    for (var i = 0; i < STRETCH.length; i++) {
      pick = STRETCH[i];
      size = measure(pick);
      if (size >= byH) break;
    }
    nav.style.setProperty('--ln-stretch', pick + '%');
    nav.style.setProperty('--ln-size', Math.floor(Math.min(size, byH)) + 'px');
  }
  var t;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(fit, 80); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  fit();
})();
