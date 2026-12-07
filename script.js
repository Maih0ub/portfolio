/* Mohamed Mayhoub, site behaviour. No dependencies. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* top bar hairline after scrolling */
  var bar = document.querySelector('.topbar');
  if (bar) {
    var onScroll = function () {
      bar.classList.toggle('scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* scroll in */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* about paragraph typed out word by word, with a moving cursor */
  function initTyping() {
    var blocks = document.querySelectorAll('[data-typing]');
    Array.prototype.forEach.call(blocks, function (el) {
      if (reduceMotion) { return; }

      var units = [];
      Array.prototype.slice.call(el.childNodes).forEach(function (node) {
        if (node.nodeType === 3) {
          node.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) { return; }
            units.push(part.trim() ? { word: part } : { space: part });
          });
        } else if (node.nodeType === 1) {
          units.push({ node: node });
        }
      });
      if (!units.length) { return; }

      el.textContent = '';
      var frag = document.createDocumentFragment();
      var words = [];
      units.forEach(function (unit) {
        if (unit.space) { frag.appendChild(document.createTextNode(unit.space)); return; }
        var span = document.createElement('span');
        span.className = 'tw';
        if (unit.word) { span.textContent = unit.word; } else { span.appendChild(unit.node); }
        frag.appendChild(span);
        words.push(span);
      });

      var cursor = document.createElement('span');
      cursor.className = 'cursor';
      cursor.setAttribute('aria-hidden', 'true');

      el.appendChild(frag);
      el.insertBefore(cursor, words[0]);

      var perWord = Math.min(64, Math.max(26, 3600 / words.length));
      var i = 0;
      var started = false;

      function step() {
        if (i >= words.length) { return; }
        var word = words[i++];
        word.classList.add('on');
        word.parentNode.insertBefore(cursor, word.nextSibling);
        window.setTimeout(step, perWord);
      }

      function start() {
        if (started) { return; }
        started = true;
        window.setTimeout(step, 220);
      }

      if ('IntersectionObserver' in window) {
        var once = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) { once.disconnect(); start(); }
          });
        }, { threshold: 0.12 });
        once.observe(el);
      } else {
        start();
      }
    });
  }

  /* testimonial carousel */
  function initQuotes() {
    var root = document.getElementById('quotes');
    if (!root) { return; }

    var track = root.querySelector('.track');
    var slides = root.querySelectorAll('.slide');
    var prev = root.querySelector('.car-prev');
    var next = root.querySelector('.car-next');
    if (!track || slides.length < 2) { return; }

    var rtl = (document.documentElement.getAttribute('dir') === 'rtl');
    var index = 0;
    var timer = null;
    var paused = false;
    var DELAY = 7000;

    function render() {
      track.style.transform = 'translateX(' + (rtl ? '' : '-') + (index * 100) + '%)';
    }
    function go(n) {
      index = (n + slides.length) % slides.length;
      render();
    }
    function start() {
      if (timer || paused || reduceMotion) { return; }
      timer = window.setInterval(function () { go(index + 1); }, DELAY);
    }
    function stop() {
      if (timer) { window.clearInterval(timer); timer = null; }
    }
    function restart() { stop(); start(); }

    prev.addEventListener('click', function () { go(index - 1); restart(); });
    next.addEventListener('click', function () { go(index + 1); restart(); });

    root.addEventListener('mouseenter', function () { paused = true; stop(); });
    root.addEventListener('mouseleave', function () { paused = false; start(); });
    root.addEventListener('focusin', function () { paused = true; stop(); });
    root.addEventListener('focusout', function () { paused = false; start(); });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { stop(); } else if (!paused) { start(); }
    });

    root.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowRight') { go(rtl ? index - 1 : index + 1); restart(); }
      if (event.key === 'ArrowLeft') { go(rtl ? index + 1 : index - 1); restart(); }
    });

    var startX = 0;
    var deltaX = 0;
    track.addEventListener('touchstart', function (event) {
      startX = event.touches[0].clientX;
      deltaX = 0;
    }, { passive: true });
    track.addEventListener('touchmove', function (event) {
      deltaX = event.touches[0].clientX - startX;
    }, { passive: true });
    track.addEventListener('touchend', function () {
      if (Math.abs(deltaX) > 40) {
        var forward = deltaX < 0 ? 1 : -1;
        go(index + (rtl ? -forward : forward));
        restart();
      }
    });

    start();
    render();
  }

  /* auto-advancing project strip */
  function initStrips() {
    var roots = document.querySelectorAll('[data-strip]');
    Array.prototype.forEach.call(roots, function (root) {
      var vp = root.querySelector('.strip-vp');
      var track = root.querySelector('.strip-track');
      var dots = root.querySelector('.dots');
      if (!vp || !track || !track.children.length) { return; }

      var cards = track.children;
      var index = 0;
      var timer = null;
      var paused = false;
      var DELAY = 4200;

      function metrics() {
        var width = vp.getBoundingClientRect().width;
        var cardWidth = cards[0].getBoundingClientRect().width;
        var gap = parseFloat(window.getComputedStyle(track).columnGap) || 0;
        var step = cardWidth + gap;
        var visible = Math.max(1, Math.floor((width + gap) / step));
        return { step: step, max: Math.max(0, cards.length - visible) };
      }

      var m = metrics();

      function buildDots() {
        if (!dots) { return; }
        if (dots.children.length === m.max + 1) { return; }
        dots.textContent = '';
        for (var n = 0; n <= m.max; n++) {
          var b = document.createElement('button');
          b.type = 'button';
          b.setAttribute('aria-label', 'Go to project ' + (n + 1));
          b.addEventListener('click', (function (target) {
            return function () { go(target); restart(); };
          })(n));
          dots.appendChild(b);
        }
      }

      function render() {
        track.style.transform = 'translateX(' + (-index * m.step) + 'px)';
        if (dots) {
          Array.prototype.forEach.call(dots.children, function (dot, n) {
            dot.setAttribute('aria-current', n === index ? 'true' : 'false');
          });
        }
      }

      function go(n) {
        index = n > m.max ? 0 : (n < 0 ? m.max : n);
        render();
      }

      function start() {
        if (timer || paused || reduceMotion || m.max === 0) { return; }
        timer = window.setInterval(function () { go(index + 1); }, DELAY);
      }
      function stop() {
        if (timer) { window.clearInterval(timer); timer = null; }
      }
      function restart() { stop(); start(); }

      root.addEventListener('mouseenter', function () { paused = true; stop(); });
      root.addEventListener('mouseleave', function () { paused = false; start(); });
      root.addEventListener('focusin', function () { paused = true; stop(); });
      root.addEventListener('focusout', function () { paused = false; start(); });
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) { stop(); } else if (!paused) { start(); }
      });

      var startX = 0;
      var deltaX = 0;
      vp.addEventListener('touchstart', function (event) {
        startX = event.touches[0].clientX;
        deltaX = 0;
      }, { passive: true });
      vp.addEventListener('touchmove', function (event) {
        deltaX = event.touches[0].clientX - startX;
      }, { passive: true });
      vp.addEventListener('touchend', function () {
        if (Math.abs(deltaX) > 40) { go(index + (deltaX < 0 ? 1 : -1)); restart(); }
      });

      window.addEventListener('resize', function () {
        m = metrics();
        buildDots();
        if (index > m.max) { index = m.max; }
        render();
      });

      buildDots();
      render();
      start();
    });
  }

  initTyping();
  initQuotes();
  initStrips();
})();
