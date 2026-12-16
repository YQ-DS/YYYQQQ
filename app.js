(function () {
  'use strict';
  window.__appReady = true;

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(id) { return doc.getElementById(id); }

  var themeBtn = $('themeBtn');
  if (themeBtn) {
  themeBtn.addEventListener('click', function () {
  var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  try { localStorage.setItem('dh-theme', next); } catch (e) {}
  });
  }

  function doPrint() {
  Array.prototype.forEach.call(doc.querySelectorAll('.cert-frame img'), function (im) {
  im.loading = 'eager';
  im.decoding = 'sync';
  });
  setTimeout(function () { window.print(); }, 260);
  }
  ['printBtn', 'printBtn2'].forEach(function (id) {
  var btn = $(id);
  if (btn) btn.addEventListener('click', doPrint);
  });

  var progress = $('progress');
  var toTop = $('toTop');
  var navLinks = Array.prototype.slice.call(doc.querySelectorAll('#navLinks a'));
  var sections = navLinks.map(function (a) { return doc.querySelector(a.getAttribute('href')); });
  var ticking = false;

  function updateScrollUI() {
  var y = window.pageYOffset;
  var h = doc.documentElement.scrollHeight - window.innerHeight;
  if (progress) progress.style.transform = 'scaleX(' + (h > 0 ? Math.min(y / h, 1) : 0) + ')';
  if (toTop) toTop.classList.toggle('show', y > 360);

  var pos = y + 96;
  var current = -1;
  for (var i = 0; i < sections.length; i++) {
  if (sections[i] && sections[i].offsetTop <= pos) current = i;
  }
  navLinks.forEach(function (a, i) {
  if (i === current) {
  a.setAttribute('aria-current', 'true');
  if (window.innerWidth < 900) {
  a.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
  }
  } else {
  a.removeAttribute('aria-current');
  }
  });
  }

  function countUp(el) {
  var target = parseInt(el.getAttribute('data-count'), 10) || 0;
  var unit = el.querySelector('i');
  var unitHTML = unit ? unit.outerHTML : '';
  if (reduceMotion || doc.hidden) { el.innerHTML = target + unitHTML; return; }
  var start = performance.now();
  var dur = 900;
  function step(now) {
  var p = Math.min((now - start) / dur, 1);
  var eased = 1 - Math.pow(1 - p, 3);
  el.innerHTML = Math.round(target * eased) + unitHTML;
  if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
  }

  var reveals = Array.prototype.slice.call(doc.querySelectorAll('.reveal'));
  var counters = Array.prototype.slice.call(doc.querySelectorAll('[data-count]'));
  var counted = false;

  function runCounters() {
  if (counted) return;
  counted = true;
  counters.forEach(countUp);
  }

  function checkReveals() {
  var vh = window.innerHeight || doc.documentElement.clientHeight;
  for (var i = 0; i < reveals.length; i++) {
  var el = reveals[i];
  if (el.classList.contains('in')) continue;
  var r = el.getBoundingClientRect();
  if (r.top < vh - 60 && r.bottom > 0) el.classList.add('in');
  }
  var heroStat = counters[0];
  if (heroStat) {
  var sr = heroStat.getBoundingClientRect();
  if (sr.top < vh && sr.bottom > 0) runCounters();
  }
  }

  var certCards = Array.prototype.slice.call(doc.querySelectorAll('.cert-card'));
  var certGroups = Array.prototype.slice.call(doc.querySelectorAll('.cert-group'));
  var certList = $('certList');
  var certMore = $('certMore');
  var certFoldMeta = $('certFoldMeta');
  var certExpanded = false;

  function visibleCerts() {
    return certCards.filter(function (c) { return !c.hasAttribute('hidden'); });
  }

  /* 折叠状态只显示带 data-featured 的精选证书（RAG 工程师 / 达摩院高级） */
  function applyCertFold() {
    if (!certCards.length) return;
    certCards.forEach(function (c) {
      var show = certExpanded || c.hasAttribute('data-featured');
      if (show) c.removeAttribute('hidden');
      else c.setAttribute('hidden', '');
    });
    certGroups.forEach(function (g) {
      g.hidden = !g.querySelector('.cert-card:not([hidden])');
    });
    if (certList) certList.classList.toggle('is-collapsed', !certExpanded);
    if (certMore) {
      certMore.setAttribute('aria-expanded', certExpanded ? 'true' : 'false');
      var label = certMore.querySelector('[data-more-label]');
      if (label) label.textContent = certExpanded ? '收起证书' : '展开全部 6 张证书';
    }
    if (certFoldMeta) {
      certFoldMeta.textContent = certExpanded
        ? '已显示全部 6 张'
        : '精选 2 张 / 共 6 张 · 点击展开';
    }
  }

  if (certMore) {
    certMore.addEventListener('click', function () {
      certExpanded = !certExpanded;
      applyCertFold();
      if (!certExpanded && certList) {
        var top = certList.getBoundingClientRect().top + window.pageYOffset - 84;
        window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
      checkReveals();
    });
  }

  var lightbox = $('lightbox');
  var lbImg = $('lbImg');
  var lbTitle = $('lbTitle');
  var lbMeta = $('lbMeta');
  var lbCounter = $('lbCounter');
  var lbClose = $('lbClose');
  var lbPrev = $('lbPrev');
  var lbNext = $('lbNext');

  var gallery = [];
  var gIndex = 0;
  var lastFocus = null;

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function preload(i) {
  if (!gallery.length) return;
  var c = gallery[(i + gallery.length) % gallery.length];
  var src = c && c.getAttribute('data-src');
  if (src) { var im = new Image(); im.src = src; }
  }

  function showCert(i) {
  if (!gallery.length) return;
  gIndex = (i % gallery.length + gallery.length) % gallery.length;
  var c = gallery[gIndex];
  var src = c.getAttribute('data-src');
  var title = c.getAttribute('data-title') || '';
  lbImg.src = src;
  lbImg.alt = c.getAttribute('data-alt') || title;
  lbTitle.textContent = title;
  lbMeta.textContent = c.getAttribute('data-meta') || '';
  lbCounter.textContent = pad(gIndex + 1) + ' / ' + pad(gallery.length);
  preload(gIndex + 1);
  preload(gIndex - 1);
  }

  function openLightbox(card) {
  gallery = visibleCerts();
  var idx = gallery.indexOf(card);
  if (idx < 0) { gallery = certCards; idx = certCards.indexOf(card); }
  lastFocus = doc.activeElement;
  showCert(idx < 0 ? 0 : idx);
  lightbox.hidden = false;
  lightbox.setAttribute('aria-hidden', 'false');
  doc.body.classList.add('lb-open');
  if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
  if (!lightbox || lightbox.hidden) return;
  lightbox.hidden = true;
  lightbox.setAttribute('aria-hidden', 'true');
  doc.body.classList.remove('lb-open');
  lbImg.removeAttribute('src');
  lbImg.alt = '';
  if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  certCards.forEach(function (card) {
  card.addEventListener('click', function () { openLightbox(card); });
  });

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', function () { showCert(gIndex - 1); });
  if (lbNext) lbNext.addEventListener('click', function () { showCert(gIndex + 1); });

  if (lightbox) {
  lightbox.addEventListener('click', function (e) {
  if (e.target === lightbox || e.target.classList.contains('lb-stage')) closeLightbox();
  });
  }

  doc.addEventListener('keydown', function (e) {
  if (!lightbox || lightbox.hidden) return;
  if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); showCert(gIndex - 1); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); showCert(gIndex + 1); }
  });

  function preloadAllCerts() {
  certCards.forEach(function (c) {
  var src = c.getAttribute('data-src');
  if (src) { var im = new Image(); im.src = src; }
  });
  }
  if ('requestIdleCallback' in window) {
  requestIdleCallback(preloadAllCerts, { timeout: 2500 });
  } else {
  setTimeout(preloadAllCerts, 1500);
  }

  var yearEl = $('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(function () {
  updateScrollUI();
  checkReveals();
  ticking = false;
  });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  if (toTop) {
  toTop.addEventListener('click', function () {
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  }

  applyCertFold();
  updateScrollUI();
  checkReveals();
  window.addEventListener('load', checkReveals);
  setTimeout(checkReveals, 400);
})();
