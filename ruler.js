/*!
 * Page ruler: a scrollbar shaped like a ruler, from laspidis.com. MIT licence.
 *
 * Add it to any page with one line, just before </body>:
 *   <script src="ruler.js" defer></script>
 *
 * What it does
 * - Replaces the browser's scrollbar on screens with a mouse (900 px and wider; phones keep their own).
 * - Shows a 0–100% ruler with a line and reading for where you are.
 * - Hover it: the whole page shrinks onto the ruler, with your menu's section names on it.
 * - Click a spot to jump there, or drag to scroll.
 * - Reach it with the Tab key: it shows the whole page, and the usual keys scroll.
 * - Takes its colours from the page (text, background and link colour) and follows light/dark switches.
 *
 * Optional settings, as attributes on the <script> tag:
 *   data-top="60"        space kept free at the top, in px (for a fixed header)
 *   data-bottom="12"     space kept free at the bottom, in px
 *   data-min-width="900" narrowest screen that gets the ruler
 *   data-labels="off"    no section names
 *   data-pad="off"       don't move the page left to make room for the ruler
 *   data-accent="#1a2fb8" a fixed colour for the position line (otherwise the page's link colour)
 *   data-always="on"     show it on every screen, phones and tablets too
 */
(function () {
  'use strict';
  if (window.__pageRuler) return;
  window.__pageRuler = true;

  var me = document.currentScript || document.querySelector('script[src*="ruler"]');
  function opt(name, fallback) {
    var v = me && me.getAttribute('data-' + name);
    return v === null || v === undefined || v === '' ? fallback : v;
  }
  var TOP = +opt('top', 60), BOT = +opt('bottom', 12), GAP = 16, RAIL = 60;
  var MINW = +opt('min-width', 900), LABELS = opt('labels', 'on') !== 'off', PAD = opt('pad', 'on') !== 'off';
  var FIXED_ACCENT = opt('accent', '');
  var ALWAYS = opt('always', 'off') === 'on';

  function start() {
    var root = document.documentElement, body = document.body;
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function clamp(x) { return Math.min(1, Math.max(0, x)); }

    /* ---------- styles (all names start with pr- so they never clash with the page) ---------- */
    var css = ''
      + 'html.pr-on{scrollbar-width:none}html.pr-on::-webkit-scrollbar{display:none}'
      + (PAD ? 'html.pr-on body{padding-right:' + RAIL + 'px!important}' : '')
      + '.pr-ruler,.pr-labels{display:none}html.pr-on .pr-ruler,html.pr-on .pr-labels{display:block}'
      + '.pr-ruler{position:fixed;top:0;bottom:0;right:0;width:' + RAIL + 'px;z-index:2147483000;overflow:hidden;cursor:crosshair;touch-action:none;-webkit-user-select:none;user-select:none}'
      + '.pr-fade{position:absolute;inset:0;background:color-mix(in srgb,var(--pr-bg) 55%,transparent);-webkit-backdrop-filter:blur(9px);backdrop-filter:blur(9px);'
      + '-webkit-mask-image:linear-gradient(to left,#000 40%,rgba(0,0,0,.53) 55%,rgba(0,0,0,.22) 70%,rgba(0,0,0,.05) 85%,transparent);mask-image:linear-gradient(to left,#000 40%,rgba(0,0,0,.53) 55%,rgba(0,0,0,.22) 70%,rgba(0,0,0,.05) 85%,transparent)}'
      + '.pr-tick{position:absolute;left:0;right:0;top:0;height:0;will-change:transform}'
      + '.pr-tick i{position:absolute;right:0;top:0;width:10px;height:1px;background:var(--pr-fg);opacity:.4}'
      + '.pr-tick.pr-major i{width:20px;opacity:.8}'
      + '.pr-tick b{position:absolute;right:24px;top:0;transform:translateY(-50%);font:400 9px/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.08em;color:var(--pr-fg);opacity:.5}'
      + '.pr-thumb{position:absolute;left:0;right:0;top:0;opacity:0;background:color-mix(in srgb,var(--pr-fg) 10%,transparent);box-shadow:inset 0 1px 0 color-mix(in srgb,var(--pr-fg) 50%,transparent),inset 0 -1px 0 color-mix(in srgb,var(--pr-fg) 50%,transparent);will-change:transform}'
      + '.pr-now{position:absolute;left:0;right:0;top:0;height:0;opacity:0;transition:opacity .25s;will-change:transform}'
      + '.pr-now i{position:absolute;left:0;right:0;top:0;height:1px;background:var(--pr-accent);box-shadow:0 0 6px var(--pr-accent)}'
      + '.pr-read{position:absolute;right:2px;top:4px;display:flex;white-space:nowrap;font:400 9px/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.08em;color:var(--pr-accent)}'
      + '.pr-digits{display:inline-flex;height:1em;line-height:1;overflow:hidden}'
      + '.pr-digits span{display:flex;flex-direction:column;transition:transform .28s cubic-bezier(.2,.9,.2,1)}'
      + '.pr-digits b{display:block;height:1em;font-weight:400}'
      + '.pr-read em{font-style:normal;margin-left:2px}'
      + '.pr-cursor{position:absolute;left:0;right:0;top:0;height:1px;background:var(--pr-fg);opacity:0;transition:opacity .2s;will-change:transform}'
      + '.pr-ruler.pr-hot .pr-cursor{opacity:.9}'
      + '.pr-ruler:focus-visible{outline:2px solid var(--pr-accent);outline-offset:-2px}'
      + '.pr-labels{position:fixed;top:0;right:' + (RAIL + 6) + 'px;z-index:2147483000;pointer-events:none;opacity:0}'
      + '.pr-labels span{position:absolute;right:0;top:0;white-space:nowrap;font:600 11px/1 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--pr-fg);text-shadow:0 0 10px var(--pr-bg),0 0 2px var(--pr-bg);will-change:transform}'
      + '@media (prefers-reduced-motion:reduce){.pr-ruler *,.pr-labels *{transition:none!important}}';
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    /* ---------- the ruler ---------- */
    var el = document.createElement('div');
    el.className = 'pr-ruler';
    el.setAttribute('role', 'scrollbar');
    el.setAttribute('aria-orientation', 'vertical');
    el.setAttribute('aria-valuemin', '0');
    el.setAttribute('aria-valuemax', '100');
    el.setAttribute('aria-valuenow', '0');
    el.setAttribute('aria-label', 'Page position');
    // screen readers need to know what the scrollbar moves, so the page's main part gets an id if it has none
    var content = document.querySelector('main') || body;
    if (!content.id) content.id = 'pr-page';
    el.setAttribute('aria-controls', content.id);
    el.tabIndex = 0;
    el.innerHTML = '<div class="pr-fade"></div><div class="pr-ticks" aria-hidden="true"></div><div class="pr-thumb" aria-hidden="true"></div>'
      + '<div class="pr-now" aria-hidden="true"><i></i><span class="pr-read"><span class="pr-digits"><span></span><span></span><span></span></span><em>%</em></span></div>'
      + '<div class="pr-cursor" aria-hidden="true"></div>';
    var labelsEl = document.createElement('div');
    labelsEl.className = 'pr-labels';
    labelsEl.setAttribute('aria-hidden', 'true');
    body.appendChild(el);
    body.appendChild(labelsEl);

    var ticksEl = el.querySelector('.pr-ticks'), thumb = el.querySelector('.pr-thumb'), nowEl = el.querySelector('.pr-now'), cur = el.querySelector('.pr-cursor');
    var cols = [].slice.call(el.querySelectorAll('.pr-digits span'));
    var ticks = [], labels = [], i;
    for (i = 0; i <= 100; i++) {
      var t = document.createElement('div');
      t.className = 'pr-tick' + (i % 5 ? '' : ' pr-major');
      t.innerHTML = '<i></i>' + (i % 5 ? '' : '<b>' + i + '</b>');
      ticksEl.appendChild(t);
      ticks.push(t);
    }
    cols.forEach(function (c) { c.innerHTML = '<b>0</b><b>1</b><b>2</b><b>3</b><b>4</b><b>5</b><b>6</b><b>7</b><b>8</b><b>9</b>'; });

    /* ---------- section names: the menu's links to #sections ---------- */
    function findLabels() {
      labelsEl.textContent = '';
      labels = [];
      if (!LABELS) return;
      var seen = {};
      // the menu's own links first, so its names win over a logo that also points to the top
      var links = [].concat(
        [].slice.call(document.querySelectorAll('nav a[href*="#"], [role="navigation"] a[href*="#"]')),
        [].slice.call(document.querySelectorAll('header a[href*="#"]')));
      links.forEach(function (a) {
        var href = a.getAttribute('href') || '';
        var hash = href.slice(href.indexOf('#') + 1);
        if (!hash || seen[hash]) return;
        // only links to this page
        var path = href.slice(0, href.indexOf('#'));
        if (path && path !== location.pathname && path !== './' && path !== location.href.split('#')[0]) return;
        var sec = document.getElementById(decodeURIComponent(hash));
        if (!sec || el.contains(sec)) return;
        var text = (a.getAttribute('aria-label') || a.textContent || '').trim();
        if (!text) return;
        seen[hash] = true;
        var s = document.createElement('span');
        s.textContent = text;
        labelsEl.appendChild(s);
        labels.push({ el: s, sec: sec, q: 0 });
      });
    }

    /* ---------- colours: taken from the page, again whenever its theme changes ---------- */
    function solid(c) { return c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c); }
    function paint() {
      var b = getComputedStyle(body), h = getComputedStyle(root);
      var fg = b.color || '#111';
      var bg = solid(b.backgroundColor) ? b.backgroundColor : (solid(h.backgroundColor) ? h.backgroundColor : '#ffffff');
      var accent = FIXED_ACCENT;
      if (!accent) {
        var v = (h.getPropertyValue('--accent') || '').trim();
        if (v) accent = v;
      }
      if (!accent) {
        var a = document.querySelector('main a[href], article a[href], a[href]');
        var ac = a && getComputedStyle(a).color;
        accent = ac && ac !== fg ? ac : fg;
      }
      el.style.setProperty('--pr-fg', fg);
      el.style.setProperty('--pr-bg', bg);
      el.style.setProperty('--pr-accent', accent);
      labelsEl.style.setProperty('--pr-fg', fg);
      labelsEl.style.setProperty('--pr-bg', bg);
    }
    var paintSoon = 0;
    function repaint() { clearTimeout(paintSoon); paintSoon = setTimeout(paint, 60); }
    if (window.MutationObserver) {
      var mo = new MutationObserver(repaint);
      mo.observe(root, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-mode', 'data-color-scheme'] });
      mo.observe(body, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-mode', 'data-color-scheme'] });
    }
    var scheme = matchMedia('(prefers-color-scheme: dark)');
    if (scheme.addEventListener) scheme.addEventListener('change', repaint);
    // the page's own colour transitions finish after the switch
    document.addEventListener('transitionend', function (e) { if (e.target === body || e.target === root) paint(); });

    /* ---------- drawing ---------- */
    var mq = matchMedia('(hover: hover) and (pointer: fine) and (min-width: ' + MINW + 'px)'), wide = matchMedia('(min-width: 1400px)');
    var on = false, vh = 0, docH = 1, max = 0, track = 1, m = 0, goal = 0, raf = 0, drag = false, moved = false, downY = 0;
    function measure() {
      vh = innerHeight; docH = Math.max(root.scrollHeight, 1); max = Math.max(0, docH - vh); track = Math.max(1, vh - TOP - BOT);
      labels.forEach(function (L) { L.q = (L.sec.getBoundingClientRect().top + scrollY) / docH; });
    }
    function req() { if (on && !raf) raf = requestAnimationFrame(draw); }
    function draw() {
      raf = 0;
      if (!on) return;
      // m runs from 0 (the ruler is as long as the page) to 1 (the whole page fits the screen, while the pointer is on it)
      if (reduce || Math.abs(goal - m) < 0.003) m = goal; else { m += (goal - m) * 0.2; req(); }
      var p = max > 0 ? clamp(scrollY / max) : 0, yi = TOP + p * track, k, y;
      for (k = 0; k <= 100; k++) {
        var q = k / 100, a = yi + (q - p) * docH, b = TOP + q * track;
        y = a + (b - a) * m;
        ticks[k].style.transform = 'translate3d(0,' + (y < -30 || y > vh + 30 ? -60 : y.toFixed(2)) + 'px,0)';
      }
      var th = Math.max(10, vh / docH * track);
      thumb.style.height = th.toFixed(1) + 'px';
      thumb.style.transform = 'translate3d(0,' + (TOP + p * (track - th)).toFixed(2) + 'px,0)';
      thumb.style.opacity = m.toFixed(3);
      nowEl.style.transform = 'translate3d(0,' + yi.toFixed(2) + 'px,0)';
      nowEl.style.opacity = p > 0.001 ? 1 : 0;
      var pct = Math.round(p * 100), str = ('00' + pct).slice(-3);
      cols.forEach(function (c, j) { c.style.transform = 'translateY(-' + str.charAt(j) + 'em)'; });
      el.setAttribute('aria-valuenow', pct);
      // section names ride the ruler; those above or below the screen wait in a stack at its ends
      var n = labels.length, lo = TOP + 8, hi = vh - BOT - 8;
      var ys = labels.map(function (L) { var a = yi + (L.q - p) * docH, b = TOP + L.q * track; return a + (b - a) * m; });
      for (k = 0; k < n; k++) { ys[k] = Math.max(ys[k], lo + k * GAP); if (k) ys[k] = Math.max(ys[k], ys[k - 1] + GAP); }
      for (k = n - 1; k >= 0; k--) { ys[k] = Math.min(ys[k], hi - (n - 1 - k) * GAP); if (k < n - 1) ys[k] = Math.min(ys[k], ys[k + 1] - GAP); }
      labels.forEach(function (L, j) { L.el.style.transform = 'translate3d(0,' + ys[j].toFixed(1) + 'px,0) translateY(-50%)'; });
      labelsEl.style.opacity = Math.max(wide.matches ? 0.5 : 0, m).toFixed(3);
    }

    /* ---------- pointer and keyboard: hover or Tab to see the whole page, click to jump, drag to scroll ---------- */
    function toY(y) { return clamp((y - TOP) / track) * max; }
    function go(top, smooth) {
      var old = root.style.scrollBehavior;
      if (!smooth) root.style.scrollBehavior = 'auto';
      scrollTo({ top: top, behavior: smooth && !reduce ? 'smooth' : 'auto' });
      if (!smooth) root.style.scrollBehavior = old;
    }
    function rest() {
      if (drag || el.matches(':hover')) return;
      el.classList.remove('pr-hot');
      if (!el.matches(':focus-visible')) goal = 0;   // keep the whole page in view while the keyboard is on the ruler
      req();
    }
    el.addEventListener('focus', function () { if (el.matches(':focus-visible')) { goal = 1; req(); } });
    el.addEventListener('blur', rest);
    // the browser doesn't pass these keys on from the ruler to the page, so they are handled here
    el.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var page = vh * 0.875, to;
      if (e.key === 'ArrowDown') to = scrollY + 40;
      else if (e.key === 'ArrowUp') to = scrollY - 40;
      else if (e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) to = scrollY + page;
      else if (e.key === 'PageUp' || e.key === ' ') to = scrollY - page;
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = max;
      else return;
      e.preventDefault();
      go(Math.min(max, Math.max(0, to)), !e.repeat);   // a key that is held down moves without the glide
    });
    el.addEventListener('pointerenter', function () { goal = 1; el.classList.add('pr-hot'); req(); });
    el.addEventListener('pointerleave', rest);
    el.addEventListener('pointermove', function (e) {
      cur.style.transform = 'translate3d(0,' + e.clientY + 'px,0)';
      if (!drag) return;
      if (Math.abs(e.clientY - downY) > 3) moved = true;
      if (moved) go(toY(e.clientY), false);
    });
    el.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      drag = true; moved = false; downY = e.clientY;
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
      e.preventDefault();
    });
    function up(e) {
      if (!drag) return;
      drag = false;
      if (!moved && e.type === 'pointerup') go(toY(e.clientY), true);
      rest();
    }
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);

    function sync() {
      on = ALWAYS || mq.matches;
      root.classList.toggle('pr-on', on);
      if (on) { measure(); req(); }
    }
    function relayout() { if (on) { measure(); req(); } }
    if (mq.addEventListener) { mq.addEventListener('change', sync); wide.addEventListener('change', req); }
    var ticking = false;
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; req(); }); } }, { passive: true });
    addEventListener('resize', relayout);
    addEventListener('load', function () { findLabels(); paint(); relayout(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(body);

    findLabels();
    paint();
    sync();
    window.pageRuler = {
      refresh: function () { findLabels(); paint(); relayout(); },
      always: function (yes) { ALWAYS = !!yes; sync(); },
      isOn: function () { return on; }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
