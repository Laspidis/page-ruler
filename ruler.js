/*!
 * Page ruler: a scrollbar shaped like a ruler, from laspidis.com. MIT licence.
 *
 * Add it to any page with one line, just before </body>:
 *   <script src="ruler.js" defer></script>
 *
 * What it does
 * - Replaces the browser's scrollbar on screens with a mouse (900 px and wider; phones keep their own).
 * - Shows a 0–100% ruler with a line and reading for where you are.
 * - Shows your menu's section names beside it. They wait at the bottom, ride along with their section,
 *   then fly letter by letter into a list at the top, where the current section's name is big.
 * - Hover it: the whole page shrinks onto the ruler, with the section names on it.
 * - Click a spot to jump there, or drag to scroll.
 * - Reach it with the Tab key: it shows the whole page, and the usual keys scroll.
 * - Takes its colours from the page (text, background and link colour) and follows light/dark switches.
 *
 * Optional settings, as attributes on the <script> tag:
 *   data-top="60"        space kept free at the top, in px (for a fixed header)
 *   data-bottom="12"     space kept free at the bottom, in px
 *   data-min-width="900" narrowest screen that gets the ruler
 *   data-labels="still"  section names that stay small beside the ruler; "off" for no names (otherwise "move")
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
  var MINW = +opt('min-width', 900), LABELS = nameStyle(opt('labels', 'move')), PAD = opt('pad', 'on') !== 'off';
  var FIXED_ACCENT = opt('accent', '');
  var ALWAYS = opt('always', 'off') === 'on';
  function nameStyle(v) { return v === 'still' || v === 'off' ? v : 'move'; }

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
      + '.pr-labels i{display:none}.pr-labels.pr-move{left:0;right:0}.pr-labels.pr-move span{display:none}'
      + '.pr-labels.pr-move i{display:block;position:absolute;left:0;top:0;margin:0;padding:0;white-space:pre;font-family:inherit;font-style:normal;font-weight:600;line-height:1;letter-spacing:0;text-transform:none;color:var(--pr-fg);text-shadow:0 0 10px var(--pr-bg),0 0 2px var(--pr-bg);-webkit-user-select:none;user-select:none}'
      + '.pr-labels.pr-click i{pointer-events:auto;cursor:pointer}'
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
    var ticks = [], labels = [], N = {}, i;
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
      N.size = '';   // new names are put in place at once
      if (LABELS === 'off') return;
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
        var L = { el: s, sec: sec, q: 0, top: 0 };
        labels.push(L);
        if (LABELS === 'move') addLetters(L, text);
      });
    }
    function addLetters(L, text) {
      text = text.replace(/\s+/g, ' ');
      try { text = text.toLocaleUpperCase(root.lang || undefined); } catch (err) { text = text.toUpperCase(); }
      var parts;
      // scripts whose letters join or run from right to left can't be taken apart: such a name moves in one piece
      if (/[\u0590-\u109F\u1780-\u18AF\uFB1D-\uFDFF\uFE70-\uFEFC]/.test(text)) parts = [text];
      else if (window.Intl && Intl.Segmenter) parts = Array.from(new Intl.Segmenter().segment(text), function (g) { return g.segment; });
      else parts = Array.from(text);
      L.letters = parts.map(function (ch) {
        var c = document.createElement('i');
        c.textContent = ch;
        c.prLabel = L;
        labelsEl.appendChild(c);
        return { el: c, text: ch, cx: 0, w: 0, last: '', u: 0, uv: 0, v: 0, vv: 0, fly: false };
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
    var on = false, vh = 0, docH = 1, max = 0, track = 1, m = 0, goal = 0, raf = 0, last = 0, seen = -1, flying = false, drag = false, moved = false, downY = 0;
    function measure() {
      vh = innerHeight; docH = Math.max(root.scrollHeight, 1); max = Math.max(0, docH - vh); track = Math.max(1, vh - TOP - BOT);
      labels.forEach(function (L) { L.top = L.sec.getBoundingClientRect().top + scrollY; L.q = L.top / docH; });
      labels.sort(function (a, b) { return a.top - b.top; });   // a menu can list its sections in another order than the page
      N.room = LABELS === 'move' && wide.matches && labels.length > 0 && measureNames();
    }

    /* ---------- the moving names ---------- */
    // IN, OUT: scrolling, in px, that one letter needs to leave the list at the bottom and to reach the one at the top (less on
    // low screens). SPREAD: how far the letters fly apart. FAINT: how visible the small names are
    var IN = 120, OUT = 180, SPREAD = 1.5, FAINT = 0.55, SPACE = 0.03;
    // how quickly a letter follows the scrolling, so it never jumps however fast the page moves: the first one to go is FAST,
    // the last one SLOW. RIDE is the same for a sideways name beside its section
    var SLOW = 9, FAST = 15, RIDE = 28;
    function mix(a, b, t) { return a + (b - a) * t; }
    function ease(t) { t = clamp(t); return t * t * (3 - 2 * t); }
    function soft(d, k) { return d > k * 20 ? d : k * Math.log(1 + Math.exp(d / k)); }   // max(0, d) without the corner
    // moves c[key] towards "to" like a spring that never swings past it; its speed is kept in c[key + 'v']. True while it moves
    function follow(c, key, to, w, dt, near) {
      var d = c[key] - to, sp = c[key + 'v'], b = (sp + w * d) * dt, e = Math.exp(-w * dt);
      d = (d + b) * e; sp = (sp - w * b) * e;
      if (Math.abs(d) < near && Math.abs(sp) < near * 16) { c[key] = to; c[key + 'v'] = 0; return false; }
      c[key] = to + d; c[key + 'v'] = sp;
      return true;
    }
    // how far to the right the page's text, pictures and cards go. Pictures and boxes that fill the whole width don't count
    function contentEdge(limit) {
      var edge = 0, range = document.createRange(), seen = new Set();
      function card(e) {   // a box around the text that can be seen: it has a side border, a background or a shadow
        for (; e && e !== content && e !== body && !seen.has(e); e = e.parentElement) {
          seen.add(e);
          var cs = getComputedStyle(e), right = e.getBoundingClientRect().right;
          if (right < limit - 1 && right > edge && (parseFloat(cs.borderRightWidth) || solid(cs.backgroundColor) || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none')) edge = right;
        }
      }
      [].forEach.call(content.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,dt,dd,pre,table,input,textarea,select,img,video,iframe,canvas'), function (e) {
        if (e.closest('nav,[role="navigation"]')) return;
        var r;
        if (/^(H\d|P|LI|DT|DD)$/.test(e.tagName)) { range.selectNodeContents(e); r = range.getBoundingClientRect(); }
        else r = e.getBoundingClientRect();
        if (!r.width || r.left >= limit) return;
        if (r.right >= limit - 1 && /^(IMG|VIDEO|IFRAME|CANVAS)$/.test(e.tagName)) return;
        edge = Math.max(edge, r.right);
        card(e);
      });
      return edge;
    }
    // the middle of the first line of a section's heading
    function headLine(L) {
      var h = /^H\d$/.test(L.sec.tagName) ? L.sec : L.sec.querySelector('h1,h2,h3'), range, r;
      if (!h) return L.top + 14;
      range = document.createRange();
      range.selectNodeContents(h);
      r = range.getClientRects()[0] || h.getBoundingClientRect();
      return r.top + r.height / 2 + scrollY;
    }
    // sizes and places of the moving names. False if they don't fit beside the page's content
    function measureNames() {
      var ctx = document.createElement('canvas').getContext('2d'), n = labels.length, widest = 0;
      ctx.font = '600 100px ' + getComputedStyle(labels[0].letters[0].el).fontFamily;
      labels.forEach(function (L) {   // where each letter sits in its name, for a font size of 1
        var before = '';
        L.letters.forEach(function (c, j) {
          before += c.text;
          var to = ctx.measureText(before).width / 100;
          c.w = ctx.measureText(c.text).width / 100;
          c.cx = to - c.w / 2 + j * SPACE;
          L.w = to + j * SPACE;
        });
        widest = Math.max(widest, L.w);
      });
      var vw = root.clientWidth;
      N.right = vw - RAIL - 6; N.side = vw - RAIL + 13;   // right end of the lists; middle of a sideways name
      var fit = (N.right - contentEdge(vw - RAIL) - 24) / Math.max(1, widest);   // the longest name must fit beside the content
      N.big = Math.min(34, fit); N.small = Math.max(11, N.big * 0.4); N.mid = Math.max(12, N.big * 0.5); N.row = N.small * 1.25;
      if (fit < 13 || max < vh / 2 || n * N.row + N.big * 2 > track * 0.6) return false;

      if (N.size !== vw + 'x' + vh) { N.size = vw + 'x' + vh; N.jump = true; }   // first drawing or a new window size: put in place at once
      N.in = Math.min(IN, vh * 0.13); N.out = Math.min(OUT, vh * 0.2);
      var sp = getComputedStyle(root).scrollPaddingTop, pad = (parseFloat(sp) || 0) * (/%$/.test(sp) ? vh / 100 : 1);
      var gap = Math.min(150, max / n);
      labels.forEach(function (L, k) {
        L.low = vh - BOT - 20 - (n - 1 - k) * N.row; L.high = TOP + 14 + k * N.row; L.now = L.high + N.big * 0.8;
        // a name has landed when a menu link would stop at its section. Sections too close to the end of the page
        // to get that far land one after the other over the last bit of scrolling
        var natural = L.top - pad - (parseFloat(getComputedStyle(L.sec).scrollMarginTop) || 0), hy = headLine(L), line = hy - natural;
        L.stop = Math.min(max, Math.max(0, natural));
        L.land = Math.max(0, Math.min(natural, max - (n - 1 - k) * gap));
        L.line = line;
        L.rate = L.land < natural ? Math.max(1, (vh - line) / Math.max(60, L.land - (hy - vh))) : 1;
        L.from = line + L.w * N.mid * SPREAD + N.out;
        // a name leaves the ruler only after the menu link of the section before it has had its stop, even if little scrolling is left
        var before = labels[k - 1];
        L.start = before ? (before.stop > max - 24 ? before.land : before.stop) : 0;
        L.short = (L.w * N.mid * SPREAD + N.out) / L.rate > L.land - L.start;
        L.letters.forEach(function (c) { c.el.style.fontSize = N.big.toFixed(2) + 'px'; c.last = ''; });
      });
      return true;
    }
    // places: where the names go while the pointer is on the ruler; h: how far they are on their way there; at: the scroll position;
    // dt: seconds since the last drawing. True while a letter is still on its way
    function drawNames(places, h, at, dt) {
      var jump = reduce || N.jump, busy = false, next = 0, k, j;   // next: how far the following name has landed, which makes this one small
      if (jump) { N.at = at; N.atv = 0; } else if (follow(N, 'at', at, RIDE, dt, 0.05)) busy = true;
      for (k = labels.length - 1; k >= 0; k--) {
        var L = labels[k], n = L.letters.length, sum = 0;
        var head = L.line + (L.land - at) * L.rate - N.mid * 0.35;
        var size = mix(N.big, N.small, next), ty = mix(L.now, L.high, next), lit = mix(1, FAINT, next);
        // the sideways name: it waits above the list at the bottom, and a late one never goes above its place in the list at the top
        var ride = L.line + (L.land - N.at) * L.rate - N.mid * 0.35;
        ride = ty + soft(ride - soft(ride + L.w * N.mid + N.small - L.low, 16) - ty, 16);
        for (j = 0; j < n; j++) {
          var c = L.letters[j], y0 = ride + (L.w - c.cx) * N.mid, turn = head + (L.w - c.cx) * N.mid * SPREAD, u, v;
          if (L.land <= 0) u = v = 1;
          else if (reduce) { u = at >= L.land - 1 ? 1 : 0; v = 0; }
          else {
            v = ease((vh + 8 - turn) / N.in);
            u = ease(L.short ? ((at - L.start) / Math.max(1, L.land - L.start) - 0.45 * (1 - j / Math.max(1, n - 1))) / 0.55 : (L.from - turn) / N.out);
          }
          if (jump) { c.u = u; c.v = v; c.uv = c.vv = 0; }
          else {   // flying in, the last letter goes first; flying back, the first one does
            var f = n > 1 ? j / (n - 1) : 1;
            if (follow(c, 'u', u, mix(SLOW, FAST, u > c.u ? f : 1 - f), dt, 0.0006)) busy = true;
            if (follow(c, 'v', v, mix(SLOW, FAST, v > c.v ? f : 1 - f), dt, 0.0006)) busy = true;
            u = clamp(c.u); v = clamp(c.v);
          }
          sum += u;
          // list at the bottom, then sideways beside the ruler, then list at the top
          var rowX = N.right - (L.w - c.cx) * N.small, x = mix(rowX, N.side, v * v * v), y = mix(L.low, y0, v), s = mix(N.small, N.mid, v), r = -90 * v, a = FAINT;
          x = mix(x, N.right - (L.w - c.cx) * size, 1 - Math.pow(1 - u, 1.6)); y = mix(y, ty, u); s = mix(s, size, u); r *= 1 - u; a = mix(a, lit, u);
          if (h) { x = mix(x, rowX, h); y = mix(y, places[k], h); s = mix(s, N.small, h); r *= 1 - h; a = mix(a, 1, h); }
          var t = 'translate(' + (x - c.w * N.big / 2).toFixed(2) + 'px,' + (y - N.big / 2).toFixed(2) + 'px) rotate(' + r.toFixed(2) + 'deg) scale(' + (s / N.big).toFixed(4) + ')';
          if (t + a !== c.last) { c.last = t + a; c.el.style.transform = t; c.el.style.opacity = a.toFixed(3); }
          // a letter on its way gets a layer of its own, so it moves by less than a pixel at a time; at rest it is drawn sharp again
          var fly = !reduce && ((u > 0 && u < 1) || (v > 0 && v < 1) || (u > 0 && next > 0 && next < 1) || (h > 0 && h < 1));
          if (fly !== c.fly) { c.fly = fly; c.el.style.willChange = fly ? 'transform,opacity' : ''; }
        }
        next = n ? sum / n : 0;
      }
      N.jump = false;
      return busy;
    }
    labelsEl.addEventListener('click', function (e) { if (e.target.prLabel) go(e.target.prLabel.stop, true); });

    function req() { if (on && !raf) raf = requestAnimationFrame(draw); }
    function draw(now) {
      raf = 0;
      if (!on) return;
      var here = scrollY, dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 1 / 60;
      last = now;
      if (flying !== N.room) { flying = N.room; N.jump = true; labelsEl.classList.toggle('pr-move', flying); }
      if (flying && here !== seen) { seen = here; req(); }   // keeps drawing while the page moves, so the names never fall a frame behind it
      // m runs from 0 (the ruler is as long as the page) to 1 (the whole page fits the screen, while the pointer is on it)
      if (reduce || Math.abs(goal - m) < 0.003) m = goal; else { m += (goal - m) * (1 - Math.exp(-13.4 * dt)); req(); }
      var p = max > 0 ? clamp(here / max) : 0, yi = TOP + p * track, k, y;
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
      // section names that stay still ride the ruler; those above or below the screen wait in a stack at its ends.
      // The moving ones need only their places on the whole-page ruler, for while the pointer is on it
      var n = labels.length, lo = TOP + 8, hi = vh - BOT - 8, fit = flying ? 1 : m;
      var ys = labels.map(function (L) { var a = yi + (L.q - p) * docH, b = TOP + L.q * track; return a + (b - a) * fit; });
      for (k = 0; k < n; k++) { ys[k] = Math.max(ys[k], lo + k * GAP); if (k) ys[k] = Math.max(ys[k], ys[k - 1] + GAP); }
      for (k = n - 1; k >= 0; k--) { ys[k] = Math.min(ys[k], hi - (n - 1 - k) * GAP); if (k < n - 1) ys[k] = Math.min(ys[k], ys[k + 1] - GAP); }
      if (flying) { if (drawNames(ys, m, here, dt)) req(); }
      else labels.forEach(function (L, j) { L.el.style.transform = 'translate3d(0,' + ys[j].toFixed(1) + 'px,0) translateY(-50%)'; });
      labelsEl.classList.toggle('pr-click', flying && m < 0.5);
      labelsEl.style.opacity = flying ? 1 : Math.max(wide.matches ? 0.5 : 0, m).toFixed(3);
      if (!raf) last = 0;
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
    if (mq.addEventListener) { mq.addEventListener('change', sync); wide.addEventListener('change', relayout); }
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', relayout);
    addEventListener('load', function () { findLabels(); paint(); relayout(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(body);

    findLabels();
    paint();
    sync();
    window.pageRuler = {
      refresh: function () { findLabels(); paint(); relayout(); },
      labels: function (style) { LABELS = nameStyle(style); findLabels(); relayout(); },
      always: function (yes) { ALWAYS = !!yes; sync(); },
      isOn: function () { return on; }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
