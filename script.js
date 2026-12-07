/* Mohamed Mayhoub, site behaviour. No dependencies. */
(function () {
  'use strict';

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

  /* testimonial carousel */
  var root = document.getElementById('quotes');
  if (!root) return;

  var track = root.querySelector('.track');
  var slides = root.querySelectorAll('.slide');
  var prev = root.querySelector('.car-prev');
  var next = root.querySelector('.car-next');
  if (!track || slides.length < 2) return;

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
    if (timer || paused) return;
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

  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    start();
  }
  render();
})();
