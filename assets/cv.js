/* Motion layer. The page works without this file; it only adds to what index.html already does. */
import { animate, stagger, spring } from './vendor/anime.esm.min.js';

var root = document.documentElement;
var $ = function (s, el) { return (el || document).querySelector(s); };
var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
var narrow = matchMedia('(max-width: 760px)');
var inTime = root.classList.contains('fx-wait');   // false if the page already showed the name on its own

// Everything this file hides before animating it, so print can show it all.
var held = [];
function hold(els) { els.forEach(function (el) { el.style.opacity = '0'; held.push(el); }); }
window.addEventListener('beforeprint', function () { clear(held, ['opacity', 'transform']); });

function clear(els, props) { els.forEach(function (el) { props.forEach(function (p) { el.style.removeProperty(p); }); }); }

// Run fn once, the first time el is on screen.
function seen(el, fn, margin) {
  if (!el) return;
  if (!('IntersectionObserver' in window)) { fn(); return; }
  var io = new IntersectionObserver(function (es) {
    if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); }
  }, { rootMargin: margin || '0px 0px -12% 0px', threshold: 0.08 });
  io.observe(el);
}

/* ---------- letters ---------- */
// Wrap every letter so it can move and change width on its own. Screen readers get the plain text.
function letters(el) {
  var text = el.textContent.trim(), out = [];
  el.textContent = '';
  text.split('').forEach(function (c) {
    if (c === ' ') { el.appendChild(document.createTextNode(' ')); return; }
    var b = document.createElement('b'); b.className = 'ch'; b.textContent = c; b.setAttribute('aria-hidden', 'true');
    el.appendChild(b); out.push(b);
  });
  return out;
}

// Letters swell under the pointer: the font's weight and width axes follow the cursor.
function swell(chars, zone, base) {
  var px = 0, py = 0, on = false, raf = 0, cur = chars.map(function () { return 0; });
  function tick() {
    var busy = false;
    chars.forEach(function (c, i) {
      var r = c.getBoundingClientRect(), dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2);
      var f = on ? Math.exp(-(dx * dx + dy * dy) / (2 * 130 * 130)) : 0;
      cur[i] += (f - cur[i]) * 0.16;
      if (Math.abs(f - cur[i]) > 0.004) busy = true;
      if (cur[i] < 0.004 && !on) { c.style.removeProperty('--wg'); c.style.removeProperty('--wd'); return; }
      c.style.setProperty('--wg', (base.wg + (800 - base.wg) * cur[i]).toFixed(1));
      c.style.setProperty('--wd', (base.wd + (125 - base.wd) * cur[i]).toFixed(2));
    });
    raf = busy ? requestAnimationFrame(tick) : 0;
  }
  zone.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || narrow.matches) return;
    px = e.clientX; py = e.clientY; on = true;
    if (!raf) raf = requestAnimationFrame(tick);
  });
  zone.addEventListener('pointerleave', function () { on = false; if (!raf) raf = requestAnimationFrame(tick); });
}

/* ---------- hero: the name unfurls letter by letter ---------- */
var BASE = { wd: 112, wg: 700 };
var nameEl = $('.name'), nameChars = [];
if (nameEl && !calm) {
  nameEl.setAttribute('aria-label', nameEl.textContent.replace(/\s+/g, ' ').trim());
  $$('span > i', nameEl).forEach(function (line) { nameChars = nameChars.concat(letters(line)); });
}
root.classList.remove('fx-wait');
if (nameChars.length) {
  if (inTime) {
    animate(nameChars, {
      opacity: [0, 1], translateY: ['0.42em', 0], '--wd': [62, BASE.wd], '--wg': [400, BASE.wg],
      duration: 1250, delay: stagger(42), ease: 'outExpo',
      onComplete: function () { clear(nameChars, ['opacity', 'transform', '--wd', '--wg']); swell(nameChars, nameEl, BASE); }
    });
  } else {
    swell(nameChars, nameEl, BASE);
  }
}

if (!calm) {
  /* ---------- hero numbers count up ---------- */
  var nums = $$('.stats b[data-count]');
  seen($('.stats'), function () {
    nums.forEach(function (b, i) {
      var to = +b.dataset.count, o = { v: 0 }, sfx = b.dataset.suffix || '';
      b.textContent = '0';
      animate(o, { v: to, duration: 1300, delay: 500 + i * 140, ease: 'outExpo',
        onUpdate: function () { b.textContent = Math.round(o.v); },
        onComplete: function () { b.textContent = to + sfx; } });
    });
  }, '0px');

  /* ---------- career map: bars are drawn year by year, apps pop in ---------- */
  var map = $('#map');
  if (map) {
    var bars = $$('.bar-x', map), dots = $$('.dot', map), today = $('#today');
    // Order by where each bar starts on the axis, so the map fills from 2012 to today.
    var start = function (el) { return parseFloat(el.style.getPropertyValue('--a')) || 0; };
    bars.sort(function (a, b) { return start(a) - start(b); });
    dots.sort(function (a, b) { return start(a) - start(b); });
    var hide = bars.concat(dots);
    hold(hide);
    if (today) hold([today]);
    seen(map, function () {
      animate(bars, { opacity: [0, 1], scaleX: [0, 1], duration: 900, delay: stagger(90, { start: 150 }), ease: 'outExpo',
        onComplete: function () { clear(bars, ['opacity', 'transform']); } });
      animate(dots, { opacity: [0, 1], scale: [0, 1], duration: 700, delay: stagger(110, { start: 700 }), ease: spring({ bounce: 0.55, duration: 420 }),
        onComplete: function () { clear(dots, ['opacity', 'transform']); } });
      if (today) animate(today, { opacity: [0, 1], duration: 600, delay: 1500, ease: 'outQuad', onComplete: function () { clear([today], ['opacity']); } });
    });
    // Nothing may stay hidden if the animation never gets to run.
    setTimeout(function () {
      if (map.getBoundingClientRect().bottom < 0) { clear(hide, ['opacity', 'transform']); if (today) today.style.removeProperty('opacity'); }
    }, 2500);
  }

  /* ---------- roles: stack tags arrive one after another ---------- */
  $$('.role').forEach(function (role) {
    var tags = $$('.tags li', role);
    if (!tags.length) return;
    hold(tags);
    seen(role, function () {
      animate(tags, { opacity: [0, 1], translateY: [8, 0], duration: 520, delay: stagger(45, { start: 260 }), ease: 'outExpo',
        onComplete: function () { clear(tags, ['opacity', 'transform']); } });
    });
  });

  /* ---------- own apps: icons land with a little spring ---------- */
  var apps = $('#apps');
  if (apps) {
    var icons = $$('.app img', apps);
    seen(apps, function () {
      animate(icons, { scale: [0.6, 1], rotate: [-8, 0], duration: 800, delay: stagger(70, { start: 120 }), ease: spring({ bounce: 0.5, duration: 460 }),
        onComplete: function () { clear(icons, ['transform']); } });
    });
  }

  /* ---------- contact: the headline gets the same letter treatment as the name ---------- */
  var hello = $('.hello h2');
  if (hello) {
    hello.setAttribute('aria-label', hello.textContent.replace(/\s+/g, ' ').trim());
    var hc = [];
    // Split text nodes only, so the accent <span> keeps its colour.
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.style.display = 'inline-block'; w.style.whiteSpace = 'nowrap'; w.setAttribute('aria-hidden', 'true');
            part.split('').forEach(function (c) { var b = document.createElement('b'); b.className = 'ch'; b.textContent = c; w.appendChild(b); hc.push(b); });
            frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    })(hello);
    var hb = { wd: 112, wg: 700 };
    hold(hc);
    seen(hello, function () {
      animate(hc, { '--wd': [62, hb.wd], '--wg': [400, hb.wg], opacity: [0, 1], duration: 1100, delay: stagger(28, { start: 200 }), ease: 'outExpo',
        onComplete: function () { clear(hc, ['opacity', '--wd', '--wg']); swell(hc, hello, hb); } });
    });
  }

  /* ---------- buttons lean toward the pointer ---------- */
  $$('.btn, .pdf').forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = b.getBoundingClientRect();
      b.style.translate = ((e.clientX - r.left - r.width / 2) * 0.16).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * 0.22).toFixed(1) + 'px';
    });
    b.addEventListener('pointerleave', function () { b.style.translate = ''; });
  });
}

/* ---------- career drive: the 3D scene is fetched only when it is about to be seen ---------- */
var drive = $('#drive');
if (drive && root.classList.contains('has3d')) {
  var dio = new IntersectionObserver(function (es) {
    if (!es.some(function (e) { return e.isIntersecting; })) return;
    dio.disconnect();
    import('./drive.js').then(function (m) { m.start(drive); }).catch(function () { drive.classList.add('failed'); });
  }, { rootMargin: '1200px 0px' });
  dio.observe(drive);
}
