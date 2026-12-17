/* ═══════════════════════════════════════════════════════════════════
   WORK — index with a big heading that changes on hover (crl-2026 library)
   See materialize/crl.css. Replaces the two service columns of
   materialize/services.js on the Work page; lines open the existing
   case / observation detail (matSelect), which now covers the page.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var mat = document.getElementById('matOuter');
  var wk = null;
  /* ───── 4. Work: index + big heading ───── */
  var wk = null;
  (function () {
    var holder = mat && mat.querySelector('.mo-inner');
    if (!holder || typeof projectData === 'undefined' || typeof fragmentData === 'undefined') return;
    var items = projectData.map(function (p, i) {
      return { kind: 'project', i: i, name: p.name, title: p.subtitle, sub: p.subtitle, img: p.img, logo: (typeof BRAND_LOGOS !== 'undefined') && BRAND_LOGOS[String(p.name).toLowerCase()], tag: 'Case study' };
    }).concat(fragmentData.map(function (f, i) {
      return { kind: 'fragment', i: i, name: f.platform, title: f.label, sub: f.heading, img: f.img, logo: (typeof BRAND_LOGOS !== 'undefined') && BRAND_LOGOS[String(f.platform).toLowerCase()], tag: 'Observation' };
    }));
    var NP = projectData.length;
    function row(it, k) {
      return '<li><button type="button" class="wk-r" data-k="' + k + '">' +
        '<span class="wk-c wk-c-n">' + pad(k + 1) + '</span><span class="wk-c wk-c-a">' + esc(it.name) + '</span>' +
        '<span class="wk-c wk-c-t">' + esc(it.title) + '</span><span class="wk-c wk-c-k">' + it.tag + '</span></button></li>';
    }
    var sec = document.createElement('section');
    sec.className = 'wk';
    sec.setAttribute('aria-label', 'Work');
    sec.innerHTML =
      '<div class="wk-head">' +
        '<div class="wk-left"><p class="wk-kicker">03 — Work <span>· ' + items.length + '</span></p><div class="wk-num rl"></div></div>' +
        '<div class="wk-mid"><h2 class="wk-name rl"></h2><p class="wk-sub rl"></p></div>' +
        '<div class="wk-right"><div class="wk-kind rl"></div></div>' +
      '</div>' +
      '<div class="wk-body">' +
        '<ol class="wk-list">' +
          '<li class="wk-group" aria-hidden="true"><span>Case studies</span><span>' + pad(NP) + '</span></li>' +
          items.slice(0, NP).map(function (it, k) { return row(it, k); }).join('') +
          '<li class="wk-group" aria-hidden="true"><span>Observations</span><span>' + pad(items.length - NP) + '</span></li>' +
          items.slice(NP).map(function (it, k) { return row(it, k + NP); }).join('') +
        '</ol>' +
        '<aside class="wk-aside" aria-hidden="true"><div class="wk-card"><div class="wk-frame"></div><p class="wk-cap"><span class="wk-cap-a"></span><span class="wk-cap-b"></span></p></div></aside>' +
      '</div>';
    holder.insertBefore(sec, holder.firstChild);

    function Reel(el) { this.el = el; this.cur = null; }
    Reel.prototype.set = function (h, down) {
      if (this.cur && this.cur.innerHTML === h) return;
      var n = document.createElement('span');
      n.className = 'rl-i';
      n.innerHTML = h;
      var o = this.cur;
      this.cur = n;
      if (!o || reduce) { this.el.innerHTML = ''; this.el.appendChild(n); return; }
      n.classList.add('rl-pre'); if (down) n.classList.add('rl-down');
      this.el.appendChild(n);
      void n.offsetWidth;
      n.classList.remove('rl-pre', 'rl-down');
      o.classList.add('rl-out'); if (down) o.classList.add('rl-down');
      setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 800);
    };
    var rNum = new Reel(sec.querySelector('.wk-num')), rName = new Reel(sec.querySelector('.wk-name')),
        rSub = new Reel(sec.querySelector('.wk-sub')), rKind = new Reel(sec.querySelector('.wk-kind'));
    var nameEl = sec.querySelector('.wk-name');
    var frame = sec.querySelector('.wk-frame'), card = sec.querySelector('.wk-card');
    var capA = sec.querySelector('.wk-cap-a'), capB = sec.querySelector('.wk-cap-b');
    var btns = [].slice.call(sec.querySelectorAll('.wk-r'));
    var pics = items.map(function (it) {
      var d = document.createElement('div');
      if (it.img) { d.className = 'wk-pic'; d.innerHTML = '<img alt="" loading="lazy" decoding="async" src="' + encodeURI(it.img) + '">'; }
      else if (it.logo) { d.className = 'wk-pic logo'; d.innerHTML = '<img alt="" loading="lazy" decoding="async" src="' + it.logo.src + '">'; }
      else { d.className = 'wk-pic word'; d.textContent = it.name; }
      frame.appendChild(d);
      return d;
    });
    var active = -1;
    function show(k) {
      if (k === active || !items[k]) return;
      var down = k < active;
      var it = items[k];
      if (active >= 0) { btns[active].classList.remove('on'); pics[active].classList.remove('on'); }
      active = k;
      btns[k].classList.add('on');
      pics[k].classList.add('on');
      var len = String(it.name).length;
      nameEl.style.setProperty('--fit', len <= 11 ? 1 : len <= 16 ? 0.78 : len <= 24 ? 0.6 : 0.48);
      rNum.set(pad(k + 1), down);
      rName.set(esc(it.name), down);
      rSub.set(esc(it.sub), down);
      rKind.set(it.kind === 'project' ? 'Case<br>study' : 'Obser&shy;vation', down);
      capA.textContent = it.tag + ' ' + pad(it.i + 1);
      capB.textContent = it.name;
      card.style.setProperty('--rot', ((k % 3) - 1) * 1.2 + 'deg');
    }
    sec.addEventListener('mouseover', function (e) { var b = e.target.closest('.wk-r'); if (b) show(+b.dataset.k); });
    sec.addEventListener('focusin', function (e) { var b = e.target.closest('.wk-r'); if (b) show(+b.dataset.k); });
    sec.addEventListener('click', function (e) {
      var b = e.target.closest('.wk-r');
      if (!b || typeof matSelect !== 'function') return;
      var it = items[+b.dataset.k];
      show(+b.dataset.k);
      matSelect(b, it.kind, it.i);
    });
    show(0);
    var head = sec.querySelector('.wk-head');
    // touch screens have no hover: the line just under the heading is the active one
    var ticking = false;
    holder.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; wk.update(); }); } }, { passive: true });
    wk = {
      update: function () {
        if (!coarse) return;
        var line = head.getBoundingClientRect().bottom + 24, best = -1, bd = 1e9;
        btns.forEach(function (b, k) { var r = b.getBoundingClientRect(); var d = Math.abs(r.top + r.height / 2 - line); if (d < bd) { bd = d; best = k; } });
        if (best >= 0 && bd < 120) show(best);
      }
    };
  })();

  [].forEach.call(document.querySelectorAll('#page-signal .md-back'), function (b) { b.textContent = '\u00d7 Close'; });
})();
