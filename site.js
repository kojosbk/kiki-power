/* Kiki Power: the menu button, the header's hairline, the phone bar, the home page photos and the power cut.
   No tracking and no cookies. The only note kept is in the tab's sessionStorage (that the power cut has
   happened), and it is gone when the tab is closed. */
document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', function () {
  'use strict';

  /* Menu (phones): open and close the list of sections. */
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('site-nav');
  var label = btn && btn.querySelector('.menu-label');
  function setMenu(open) {
    if (!btn || !nav) return;
    nav.classList.toggle('open', open);
    document.documentElement.classList.toggle('menu-open', open);   // dims the page and holds it still
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (label) label.textContent = open ? 'Close' : 'Menu';
  }
  if (btn && nav) {
    btn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); btn.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && !e.target.closest('.site-head')) setMenu(false);
    });
  }

  /* Header: a hairline once the page has scrolled. */
  var head = document.querySelector('.site-head');
  if (head) {
    var onScroll = function () { head.classList.toggle('stuck', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* Each block fades up the first time it is scrolled to. */
  var blocks = document.querySelectorAll('.now, .section-head, .point, .help li, .product, .shop, .contact, .pp-section, .flow, .steps');
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    blocks.forEach(function (el) { el.classList.add('reveal'); seen.observe(el); });
  }

  /* Product photos: a thumbnail shows its photo in the main frame. The film's thumbnail plays the film there. */
  var main = document.querySelector('.pp-main');
  var film = document.querySelector('.pp-film');
  var frame = document.querySelector('.pp-photo');
  var cap = document.querySelector('.pp-cap');
  document.querySelectorAll('.pp-thumb').forEach(function (t) {
    t.addEventListener('click', function () {
      if (!main) return;
      var isFilm = !!t.dataset.film && !!film;
      if (film) {
        film.hidden = !isFilm;
        if (isFilm) { var p = film.play(); if (p && p.catch) p.catch(function () {}); } else film.pause();
      }
      main.hidden = isFilm;
      if (frame) frame.classList.toggle('playing', isFilm);
      if (!isFilm) {
        main.src = t.dataset.src;
        main.width = t.dataset.w;
        main.height = t.dataset.h;
        main.alt = t.dataset.alt;
      }
      /* A picture made from a photo (not a photo itself) shows its note. The film says it itself. */
      if (cap) cap.hidden = isFilm || !t.dataset.made;
      document.querySelectorAll('.pp-thumb').forEach(function (o) { o.removeAttribute('aria-current'); });
      t.setAttribute('aria-current', 'true');
    });
  });

  /* Home page top: every few seconds the word in the headline and the photo change together.
     Off for people who ask for less motion, and paused while the tab is hidden. */
  var swap = document.querySelector('.swap');
  var figure = document.querySelector('.hero-photo');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var heroHold = null;   /* the power cut below pauses the photos, then starts them again from the lit house */
  if (swap && figure && !calm) {
    var word = swap.querySelector('.swap-word');
    var words = swap.dataset.words.split(',');
    var slides = figure.querySelectorAll('.slide');
    var capEl = figure.querySelector('figcaption');
    var at = 0;

    var showWord = function (text) {
      swap.style.width = swap.offsetWidth + 'px';
      word.classList.add('out');
      setTimeout(function () {
        word.textContent = text;
        word.classList.remove('out');
        word.classList.add('pre');
        swap.style.width = word.offsetWidth + 'px';
        void word.offsetWidth;
        word.classList.remove('pre');
        setTimeout(function () { swap.style.width = ''; }, 360);
      }, 230);
    };
    var showSlide = function (n) {
      slides.forEach(function (s, i) { s.classList.toggle('on', i === n); });
      var s = slides[n];
      /* Tapping the photo opens the product it shows (the range photo goes to the product list). */
      var frame = figure.querySelector('.slides');
      frame.setAttribute('href', s.dataset.href || '#products');
      frame.setAttribute('aria-label', s.dataset.href ? 'See the ' + s.dataset.cap.toLowerCase() : 'See what we sell');
      capEl.textContent = '';
      if (s.dataset.href) {
        var a = document.createElement('a');
        a.href = s.dataset.href;
        a.textContent = s.dataset.cap;
        capEl.appendChild(a);
      } else {
        capEl.textContent = s.dataset.cap;
      }
    };
    /* The first photo, the lit house, stays longest (Silas, 2 Dec: "The first image changes too fast").
       The power cut below holds the photos, then starts them again from the lit house. */
    var FIRST = 8000, NEXT = 4500, held = false, timer = null;
    /* Slow connections (Silas, 2 Dec: Ghana): the other photos are fetched one at a time, a few seconds
       before each is due, and not at all on 2G or when the phone asks to save data (then only the word
       changes). A photo not in yet is skipped, never waited for. */
    var net = navigator.connection || {};
    var light = !!net.saveData || /(^|-)2g$/.test(net.effectiveType || '');
    var fetchSlide = function (n) {
      var s = slides[n % slides.length];
      if (!light && s && s.dataset.src && !s.getAttribute('src')) s.src = s.dataset.src;
    };
    var tick = function () {
      if (!document.hidden && !held) {
        at += 1;
        showWord(words[at % words.length]);
        var n = at % slides.length;
        if (slides[n].complete && slides[n].naturalWidth) showSlide(n);
        fetchSlide(at + 1);
      }
      timer = setTimeout(tick, at % slides.length === 0 ? FIRST : NEXT);
    };
    window.addEventListener('load', function () {
      /* Only the next photo is fetched now, after the page itself, so the first view stays fast. */
      fetchSlide(1);
      timer = setTimeout(tick, FIRST);
    });
    heroHold = function (hold) {
      held = hold;
      if (hold) return;
      clearTimeout(timer);
      at = 0;
      if (word.textContent !== words[0]) showWord(words[0]);
      showSlide(0);
      timer = setTimeout(tick, FIRST);
    };
  }

  /* Power cut (home page): a light switch on the photo. Tap it and the page goes dark like dumsor,
     with a torch that follows your finger or mouse. "Switch on Kiki Power" (or Esc) brings the light
     back in a warm wave from the button, then a note says what a power station does. */
  var cutFig = document.querySelector('.hero-photo');
  var maskOk = !!(window.CSS && CSS.supports && (CSS.supports('mask-image', 'none') || CSS.supports('-webkit-mask-image', 'none')));
  if (cutFig && maskOk && 'inert' in HTMLElement.prototype) {
    var ZAP = '<svg class="icon icon-fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/></svg>';
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finger = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    var waLink = document.querySelector('.hero .btn-wa');
    var cutSw = document.createElement('button');
    cutSw.type = 'button';
    cutSw.className = 'cut-switch';
    cutSw.setAttribute('aria-pressed', 'false');
    cutSw.innerHTML = '<span>Try a power cut</span><span class="cut-plate" aria-hidden="true"><i></i></span>';
    cutFig.appendChild(cutSw);

    var bo, boLayer, boOn, toast, toastTimer, idle = null, state = 'on', frozen = [];
    var SEEN = 'kiki-power-cut';
    var cutSeen = function () { try { return sessionStorage.getItem(SEEN) === '1'; } catch (e) { return false; } };
    var markCutSeen = function () { try { sessionStorage.setItem(SEEN, '1'); } catch (e) { /* no storage: it may happen again */ } };
    /* When the power went by itself and the person does nothing for 15 seconds, it comes back by itself. */
    var waitIdle = function () {
      clearTimeout(idle);
      idle = setTimeout(function () { if (state === 'off') lightsOn(); }, 15000);
    };
    var ease = function (x) { return 1 - Math.pow(1 - x, 3); };
    var tween = function (ms, step, done) {
      var t0 = performance.now();
      var tick = function (now) {
        var x = Math.min(1, (now - t0) / ms);
        step(x);
        if (x < 1) requestAnimationFrame(tick); else if (done) done();
      };
      requestAnimationFrame(tick);
    };
    var build = function () {
      bo = document.createElement('div');
      bo.className = 'blackout';
      bo.hidden = true;
      bo.setAttribute('role', 'dialog');
      bo.setAttribute('aria-modal', 'true');
      bo.setAttribute('aria-labelledby', 'bo-title');
      bo.innerHTML = '<div class="bo-layer"></div><div class="bo-ring"></div>' +
        '<div class="bo-msg"><p class="bo-eye">Dumsor</p><h2 id="bo-title">The lights just went off</h2>' +
        '<p class="bo-sub">' + (finger ? 'Move your finger to look around with a torch.' : 'Move your mouse to look around with a torch.') + '</p>' +
        '<button type="button" class="btn bo-on">' + ZAP + 'Switch on Kiki Power</button></div>';
      document.body.appendChild(bo);
      boLayer = bo.querySelector('.bo-layer');
      boOn = bo.querySelector('.bo-on');
      var pending = null;
      var aim = function (e) {
        if (state !== 'off') return;
        if (idle) waitIdle();
        if (!pending) requestAnimationFrame(function () {
          bo.style.setProperty('--tx', pending[0] + 'px');
          bo.style.setProperty('--ty', pending[1] + 'px');
          pending = null;
        });
        pending = [e.clientX, e.clientY];
      };
      bo.addEventListener('pointermove', aim);
      bo.addEventListener('pointerdown', aim);
      boOn.addEventListener('click', lightsOn);

      toast = document.createElement('div');
      toast.className = 'cut-toast';
      toast.hidden = true;
      toast.setAttribute('role', 'status');
      toast.innerHTML = '<p><strong>Lights back on.</strong> A Kiki Power station takes over when the power goes, so your lights, fans and phones keep going.</p>' +
        (waLink ? '<a class="btn btn-wa btn-block" href="' + waLink.href + '" target="_blank" rel="noopener noreferrer"><svg class="icon icon-fill" aria-hidden="true"><use href="#i-wa"/></svg>Ask us on WhatsApp</a>' : '') +
        '<button type="button" class="cut-x" aria-label="Close"><svg class="icon icon-line" aria-hidden="true"><use href="#i-x"/></svg></button>';
      document.body.appendChild(toast);
      toast.querySelector('.cut-x').addEventListener('click', hideToast);
      toast.addEventListener('pointerenter', function () { clearTimeout(toastTimer); });
      toast.addEventListener('focusin', function () { clearTimeout(toastTimer); });
    };
    var hideToast = function () {
      clearTimeout(toastTimer);
      if (!toast || toast.hidden) return;
      toast.classList.remove('on');
      setTimeout(function () { toast.hidden = true; }, still ? 0 : 300);
    };
    /* Everything else on the page sleeps while the lights are off. */
    var freeze = function (on) {
      if (on) {
        frozen = [];
        Array.prototype.forEach.call(document.body.children, function (el) {
          if (el === bo || el.tagName === 'SCRIPT') return;
          frozen.push([el, el.inert]);
          el.inert = true;
        });
      } else {
        frozen.forEach(function (f) { f[0].inert = f[1]; });
        frozen = [];
      }
      document.documentElement.classList.toggle('bo-lock', on);
    };

    var lightsOff = function (auto) {
      if (state !== 'on') return;
      if (!bo) build();
      hideToast();
      markCutSeen();
      state = 'going';
      cutSw.setAttribute('aria-pressed', 'true');
      /* The torch starts where the switch was tapped, or high on the screen (clear of the message) when the power went by itself. */
      var r = cutSw.getBoundingClientRect();
      bo.style.setProperty('--tx', (auto ? innerWidth / 2 : r.left + r.width / 2) + 'px');
      bo.style.setProperty('--ty', (auto ? innerHeight * 0.17 : r.top + r.height / 2) + 'px');
      bo.style.setProperty('--tr', '0px');
      bo.classList.remove('back', 'show');
      freeze(true);
      if (heroHold) heroHold(true);
      bo.hidden = false;
      var torch = finger ? 130 : 170;
      var settle = function () {
        state = 'off';
        bo.classList.add('show');
        boOn.focus({ preventScroll: true });
        if (auto) waitIdle();
        if (still) { bo.style.setProperty('--tr', torch + 'px'); return; }
        tween(450, function (x) { bo.style.setProperty('--tr', (torch * ease(x)) + 'px'); });
      };
      if (still || !boLayer.animate) { boLayer.style.opacity = 1; settle(); return; }
      /* A failing bulb: off, back, off, a last flicker, then dark. */
      boLayer.animate([
        { opacity: 0 }, { opacity: 0.94, offset: 0.08 }, { opacity: 0.18, offset: 0.2 }, { opacity: 0.97, offset: 0.32 },
        { opacity: 0.5, offset: 0.42 }, { opacity: 0.99, offset: 0.52 }, { opacity: 1 }
      ], { duration: 900, easing: 'linear', fill: 'forwards' }).onfinish = settle;
    };

    function lightsOn() {
      if (state !== 'off') return;
      state = 'coming';
      clearTimeout(idle);
      idle = null;
      var r = boOn.getBoundingClientRect();
      var bx = r.left + r.width / 2, by = r.top + r.height / 2;
      var far = Math.max(Math.hypot(bx, by), Math.hypot(innerWidth - bx, by), Math.hypot(bx, innerHeight - by), Math.hypot(innerWidth - bx, innerHeight - by));
      bo.style.setProperty('--bx', bx + 'px');
      bo.style.setProperty('--by', by + 'px');
      bo.style.setProperty('--r', '0px');
      bo.classList.remove('show');
      /* The light comes back on the lit house and "Keep the lights on". */
      if (heroHold) heroHold(false);
      var done = function () {
        bo.hidden = true;
        bo.classList.remove('back');
        boLayer.getAnimations && boLayer.getAnimations().forEach(function (a) { a.cancel(); });
        boLayer.style.opacity = '';
        freeze(false);
        state = 'on';
        cutSw.setAttribute('aria-pressed', 'false');
        cutSw.focus({ preventScroll: true });
        toast.hidden = false;
        void toast.offsetWidth;
        toast.classList.add('on');
        toastTimer = setTimeout(hideToast, 12000);
      };
      if (still) { done(); return; }
      bo.classList.add('back');
      tween(1100, function (x) { bo.style.setProperty('--r', (far * 1.25 * ease(x)) + 'px'); }, done);
    }

    cutSw.addEventListener('click', function () { lightsOff(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (state === 'off') lightsOn();
      else if (toast && !toast.hidden) hideToast();
    });

    /* If the visitor has not tried it, the power goes by itself, once a visit (Silas, 2 Dec: "it should also
       happen randomly if the person don't click on the button ... only once"): at a random moment after 12
       to 24 seconds spent looking at the page. Never with "less motion", and not while the menu is open or
       something is being typed. The note in sessionStorage keeps it to once, also when the home page is
       opened again in the same tab. */
    if (!still && !cutSeen()) {
      var left = 12000 + Math.random() * 12000, last = Date.now();
      var menu = document.getElementById('site-nav');
      var autoCut = setInterval(function () {
        var now = Date.now();
        if (!document.hidden) left -= now - last;   // only time spent looking at the page counts
        last = now;
        if (state !== 'on' || cutSeen()) { if (cutSeen()) clearInterval(autoCut); return; }
        if (left > 0) return;
        var a = document.activeElement;
        if ((menu && menu.classList.contains('open')) || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
        clearInterval(autoCut);
        lightsOff(true);
      }, 500);
    }
  }

  /* Repeat visits on a slow or patchy connection: the service worker (sw.js) keeps the pictures, the font,
     the stylesheet and the script on the phone, and the last copy of each page for when the network is too
     slow or gone. Started after the page has loaded, so it never competes with it. */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* the site works the same without it */ });
    });
  }

  /* Phone bar: slides up once the page's first pair of buttons has scrolled off the top. */
  var dock = document.querySelector('.dock');
  var cta = document.querySelector('[data-dock-after]');
  if (dock) {
    if (!cta || !('IntersectionObserver' in window)) {
      dock.classList.add('on');
    } else {
      dock.inert = true;
      new IntersectionObserver(function (entries) {
        var e = entries[0];
        var show = !e.isIntersecting && e.boundingClientRect.top < 0;
        dock.classList.toggle('on', show);
        dock.inert = !show;
      }).observe(cta);
    }
  }
});
