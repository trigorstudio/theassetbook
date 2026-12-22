/* ASSET BOOK · Transitions tab UI */
(function () {
  'use strict';

  var el = function (id) { return document.getElementById(id); };
  var mounted = false;
  var active = null;
  var drawer = null;
  var canvas = null;
  var cards = {};
  var visible = {};
  var observer = null;
  var raf = null;
  var running = false;
  var lastFrame = 0;
  var drawerState = {
    time: 0,
    duration: 1.2,
    loop: true,
    playing: true,
    color: '#050508',
    pixel: 10
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function sceneBase(ctx, w, h, fn) {
    ctx.save();
    ctx.scale(w / 320, h / 180);
    fn(ctx);
    ctx.restore();
  }

  function sceneA(ctx, w, h) {
    sceneBase(ctx, w, h, function (g) {
      var sky = g.createLinearGradient(0, 0, 0, 180);
      sky.addColorStop(0, '#f6a85c');
      sky.addColorStop(0.58, '#d96863');
      sky.addColorStop(1, '#4c2c4f');
      g.fillStyle = sky;
      g.fillRect(0, 0, 320, 180);
      g.fillStyle = '#ffd777';
      g.beginPath();
      g.arc(250, 46, 22, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#69324c';
      g.fillRect(0, 106, 320, 74);
      g.fillStyle = '#7d3e52';
      g.beginPath();
      g.moveTo(0, 112);
      g.lineTo(48, 76);
      g.lineTo(104, 112);
      g.lineTo(160, 70);
      g.lineTo(232, 112);
      g.lineTo(320, 82);
      g.lineTo(320, 180);
      g.lineTo(0, 180);
      g.fill();
      for (var i = 0; i < 5; i++) {
        var x = 26 + i * 62;
        g.fillStyle = '#2c1c34';
        g.fillRect(x, 103 - (i % 2) * 10, 32, 62 + (i % 2) * 10);
        g.fillStyle = '#f5b965';
        for (var y = 0; y < 4; y++) g.fillRect(x + 7, 113 + y * 13 - (i % 2) * 10, 6, 6);
      }
      g.fillStyle = '#1b1527';
      g.fillRect(0, 158, 320, 22);
    });
  }

  function sceneB(ctx, w, h) {
    sceneBase(ctx, w, h, function (g) {
      var sky = g.createLinearGradient(0, 0, 0, 180);
      sky.addColorStop(0, '#071827');
      sky.addColorStop(0.66, '#102f3f');
      sky.addColorStop(1, '#09121d');
      g.fillStyle = sky;
      g.fillRect(0, 0, 320, 180);
      g.fillStyle = '#d9f4ff';
      g.beginPath();
      g.arc(61, 38, 16, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#071827';
      g.beginPath();
      g.arc(68, 34, 15, 0, Math.PI * 2);
      g.fill();
      for (var s = 0; s < 34; s++) {
        g.fillStyle = s % 3 ? '#bce7ff' : '#ffffff';
        g.globalAlpha = 0.35 + (s % 5) * 0.1;
        g.fillRect((s * 47) % 318, (s * 29) % 86, 1.5, 1.5);
      }
      g.globalAlpha = 1;
      for (var i = 0; i < 8; i++) {
        var x = i * 43 - 10;
        var tall = 78 + (i % 3) * 18;
        g.fillStyle = i % 2 ? '#0b2431' : '#0e2f3c';
        g.beginPath();
        g.moveTo(x + 20, 38);
        g.lineTo(x - 5, 132);
        g.lineTo(x + 45, 132);
        g.closePath();
        g.fill();
        g.fillStyle = '#06111a';
        g.fillRect(x + 17, 126, 7, 45);
      }
      g.fillStyle = '#06111a';
      g.fillRect(0, 145, 320, 35);
      g.fillStyle = '#47e0b0';
      for (var r = 0; r < 15; r++) {
        g.globalAlpha = 0.16 + (r % 4) * 0.06;
        g.fillRect((r * 71) % 320, 151 + (r * 13) % 18, 4, 2);
      }
      g.globalAlpha = 1;
    });
  }

  function progressFor(time, duration, loop) {
    var p = time / Math.max(0.01, duration);
    if (loop) return p % 1;
    return clamp(p, 0, 1);
  }

  function panel(ctx, w, h, isMap) {
    sceneBase(ctx, w, h, function (g) {
      g.fillStyle = '#111823';
      g.fillRect(0, 0, 320, 180);
      g.fillStyle = '#202b3a';
      g.fillRect(54, 18, 212, 144);
      g.font = 'bold 15px monospace';
      g.fillStyle = '#dce6ee';
      g.fillText(isMap ? 'MAP' : 'INVENTORY', 68, 43);
      if (isMap) {
        g.strokeStyle = '#8dd9b7';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(82, 110);
        g.lineTo(120, 85);
        g.lineTo(159, 116);
        g.lineTo(197, 77);
        g.lineTo(235, 103);
        g.stroke();
        g.fillStyle = '#8dd9b7';
        g.fillRect(229, 97, 12, 12);
      } else {
        for (var i = 0; i < 6; i++) {
          var x = 68 + i % 3 * 63;
          var y = 54 + Math.floor(i / 3) * 48;
          g.fillStyle = '#324156';
          g.fillRect(x, y, 54, 40);
          g.fillStyle = i % 2 ? '#dba97a' : '#b6a4e7';
          g.fillRect(x + 18, y + 11, 18, 18);
        }
      }
    });
  }

  function inventoryPanel(ctx, w, h) { panel(ctx, w, h, false); }
  function mapPanel(ctx, w, h) { panel(ctx, w, h, true); }

  function drawFrame(cv, type, progress, opts) {
    var ctx = cv.getContext('2d');
    var w = cv.width;
    var h = cv.height;
    ctx.clearRect(0, 0, w, h);
    if (type.composite) {
      opts.from = type.id === 'ui-crossfade' ? inventoryPanel : sceneA;
      opts.to = type.id === 'ui-crossfade' ? mapPanel : sceneB;
    } else if (progress < 0.5) sceneA(ctx, w, h);
    else sceneB(ctx, w, h);
    window.TransitionLab.render(type, ctx, w, h, progress, opts);
  }

  function kindColor(kind) {
    if (kind === 'fade') return '#8dd9b7';
    return kind === 'swoosh' ? '#dfe3ec' : kind === 'shape' ? '#e7c37d' : kind === 'fx' ? '#8fd6ff' : '#9db8ff';
  }

  function card(type, index) {
    var art = document.createElement('article');
    art.className = 'card algo-card transition-card';
    art.tabIndex = 0;
    art.setAttribute('role', 'button');
    art.setAttribute('aria-label', 'Open ' + type.name);
    art.innerHTML =
      '<div class="card__stage"><canvas width="320" height="180" aria-hidden="true"></canvas>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:' + kindColor(type.kind) + '"><i class="dot" style="--c:' + kindColor(type.kind) + '"></i>' + type.badge + '</span><span class="badge badge--dur">screen</span></div>' +
      '</div>' +
      '<div class="card__body"><div class="card__text"><h3 class="card__name">' + esc(type.name) + '</h3><p class="card__id">' + esc(type.id) + '</p>' +
      '<p class="card__tags">' + type.tags.map(function (tag) { return '<span>' + esc(tag) + '</span>'; }).join('') + '</p></div></div>';
    var cv = art.querySelector('canvas');
    cards[type.id] = { canvas: cv, type: type, offset: index * 0.19, card: art };
    drawFrame(cv, type, 0.18 + (index % 5) * 0.08, { color: '#050508', pixel: 10 });
    art.addEventListener('click', function () { open(type); });
    art.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(type); }
    });
    return art;
  }

  function buildGrid() {
    var grid = el('transitions-grid');
    if (!grid || !window.TransitionLab) return;
    grid.innerHTML = '';
    var groupOffset = 0;
    [
      { key: 'swoosh', label: 'Black swooshes', color: '#dfe3ec' },
      { key: 'pixel', label: 'Pixel patterns', color: '#9db8ff' },
      { key: 'shape', label: 'Shape mosaics', color: '#e7c37d' },
      { key: 'fx', label: 'Creative FX', color: '#8fd6ff' },
      { key: 'fade', label: 'Fades & scene changes', color: kindColor('fade') }
    ].forEach(function (group) {
      var list = window.TransitionLab.types.filter(function (type) { return type.kind === group.key; });
      if (!list.length) return;
      var head = document.createElement('div');
      head.className = 'theme-head';
      head.innerHTML = '<span class="theme-head__dot" style="--c:' + group.color + '"></span><h3>' + group.label + '</h3><span class="theme-head__count">' + list.length + '</span>';
      grid.appendChild(head);
      var row = document.createElement('div');
      row.className = 'transitions-row';
      list.forEach(function (type, i) { row.appendChild(card(type, i + groupOffset)); });
      groupOffset += list.length;
      grid.appendChild(row);
    });
    var count = el('transitions-count');
    if (count) count.textContent = window.TransitionLab.types.length + ' transitions · Canvas 2D';
    var rail = el('nav-transitions-count');
    if (rail) rail.textContent = String(window.TransitionLab.types.length);
    observeCards();
  }

  function observeCards() {
    Object.keys(visible).forEach(function (k) { delete visible[k]; });
    if (!('IntersectionObserver' in window)) {
      Object.keys(cards).forEach(function (id) { visible[id] = true; });
      return;
    }
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible[entry.target.dataset.transitionId] = entry.isIntersecting;
      });
    }, { rootMargin: '80px' });
    Object.keys(cards).forEach(function (id) {
      cards[id].card.dataset.transitionId = id;
      visible[id] = true;
      observer.observe(cards[id].card);
    });
  }

  function tick(now) {
    if (!running) return;
    var dt = Math.min(0.08, Math.max(0, (now - lastFrame) / 1000 || 0));
    lastFrame = now;
    var time = now / 1000;
    Object.keys(cards).forEach(function (id) {
      if (!visible[id]) return;
      var item = cards[id];
      drawFrame(item.canvas, item.type, progressFor(time + item.offset, 1.45, true), { color: '#050508', pixel: 10 });
    });
    if (active && drawerState.playing) {
      if (!drawerState.loop && drawerState.time >= drawerState.duration) {
        drawerState.time = drawerState.duration;
        drawerState.playing = false;
        syncPlayButton();
      } else {
        drawerState.time += dt;
        if (drawerState.loop) drawerState.time %= drawerState.duration;
      }
      drawDrawer();
    }
    raf = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (running) return;
    running = true;
    lastFrame = performance.now();
    raf = requestAnimationFrame(tick);
  }

  function stopLoop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  function syncPlayButton() {
    var btn = el('tr-play');
    if (!btn) return;
    btn.textContent = drawerState.playing ? 'Pause' : 'Play';
    btn.setAttribute('aria-pressed', String(drawerState.playing));
  }

  function syncLoopButton() {
    var btn = el('tr-loop');
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(drawerState.loop));
  }

  function drawDrawer() {
    if (!active || !canvas) return;
    var p = progressFor(drawerState.time, drawerState.duration, false);
    drawFrame(canvas, active, p, { color: drawerState.color, pixel: drawerState.pixel });
    var hud = el('tr-time');
    if (hud) hud.textContent = drawerState.time.toFixed(2) + ' s / ' + drawerState.duration.toFixed(2) + ' s';
    var scrub = el('tr-scrub');
    if (scrub && document.activeElement !== scrub) scrub.value = String(Math.round(p * 1000));
  }

  function snippet(type) {
    return '// Screen transition: ' + type.id + '\n' +
      'const transition = {\n' +
      '  type: TransitionLab.byId(\'' + type.id + '\'),\n' +
      '  start: 0,\n' +
      '  duration: ' + drawerState.duration.toFixed(2) + ',\n' +
      '  active: false,\n' +
      '  complete: false\n' +
      '};\n\n' +
      'function startTransition(now) {\n' +
      '  transition.start = now;\n' +
      '  transition.active = true;\n' +
      '}\n\n' +
      'function drawScreen(ctx, now) {\n' +
      '  if (!transition.active) {\n' +
      '    (transition.complete ? drawNextScene : drawCurrentScene)(ctx);\n' +
      '    return;\n' +
      '  }\n' +
      '  const t = Math.min(1, (now - transition.start) / (transition.duration * 1000));\n' +
      (type.composite ? '' : '  if (t < 0.5) drawCurrentScene(ctx); else drawNextScene(ctx);\n') +
      '  TransitionLab.render(transition.type, ctx, canvas.width, canvas.height, t, {\n' +
      (type.composite ?
        '    from: (g, w, h) => drawCurrentScene(g, w, h),\n' +
        '    to: (g, w, h) => drawNextScene(g, w, h)' +
        (type.id === 'ui-crossfade' ? ',\n    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches' : '') + '\n' :
        '    color: \'' + drawerState.color + '\',\n    pixel: ' + drawerState.pixel + '\n') +
      '  });\n' +
      '  if (t >= 1) { transition.active = false; transition.complete = true; }\n' +
      '}';
  }

  function updateCode() {
    var code = el('tr-code');
    if (code && active) code.textContent = snippet(active);
  }

  function open(type) {
    if (!drawer) return;
    active = type;
    drawerState.time = 0;
    drawerState.playing = true;
    el('tr-name').textContent = type.name;
    el('tr-id').textContent = type.id;
    el('tr-desc').textContent = type.description;
    el('tr-tags').innerHTML = type.tags.map(function (tag) { return '<span>' + esc(tag) + '</span>'; }).join('');
    el('tr-color').disabled = type.kind === 'fade';
    el('tr-pixel').disabled = type.kind === 'fade';
    var openLink = el('tr-open');
    var dl = el('tr-dl');
    if (openLink) openLink.href = type.file;
    if (dl) dl.href = type.file;
    syncPlayButton();
    syncLoopButton();
    updateCode();
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    el('trscrim').hidden = false;
    document.body.classList.add('no-scroll');
    drawDrawer();
  }

  function close() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    el('trscrim').hidden = true;
    document.body.classList.remove('no-scroll');
    active = null;
  }

  function step(dir) {
    if (!active || !window.TransitionLab) return;
    var list = window.TransitionLab.types;
    var idx = list.indexOf(active);
    if (idx < 0) return;
    open(list[(idx + dir + list.length) % list.length]);
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text);
  }

  function wire() {
    drawer = el('trdrawer');
    canvas = el('tr-canvas');
    if (!drawer || !canvas) return;
    el('tr-close').addEventListener('click', close);
    el('trscrim').addEventListener('click', close);
    el('tr-prev').addEventListener('click', function () { step(-1); });
    el('tr-next').addEventListener('click', function () { step(1); });
    el('tr-replay').addEventListener('click', function () {
      drawerState.time = 0;
      drawerState.playing = true;
      syncPlayButton();
      drawDrawer();
    });
    el('tr-loop').addEventListener('click', function () {
      drawerState.loop = !drawerState.loop;
      syncLoopButton();
    });
    el('tr-play').addEventListener('click', function () {
      drawerState.playing = !drawerState.playing;
      if (!drawerState.loop && drawerState.time >= drawerState.duration) drawerState.time = 0;
      syncPlayButton();
      drawDrawer();
    });
    el('tr-scrub').addEventListener('input', function () {
      drawerState.time = Number(this.value) / 1000 * drawerState.duration;
      drawerState.playing = false;
      syncPlayButton();
      drawDrawer();
    });
    el('tr-duration').addEventListener('input', function () {
      drawerState.duration = Number(this.value) / 10;
      drawerState.time = Math.min(drawerState.time, drawerState.duration);
      el('tr-duration-val').textContent = drawerState.duration.toFixed(1) + ' s';
      updateCode();
      drawDrawer();
    });
    el('tr-color').addEventListener('input', function () {
      drawerState.color = this.value;
      el('tr-color-hex').textContent = this.value;
      updateCode();
      drawDrawer();
    });
    el('tr-pixel').addEventListener('input', function () {
      drawerState.pixel = Number(this.value);
      el('tr-pixel-val').textContent = this.value + ' px';
      updateCode();
      drawDrawer();
    });
    el('tr-copy-code').addEventListener('click', function () { copy(el('tr-code').textContent); });
    el('tr-copy-path').addEventListener('click', function () { copy('web/js/transitions/transitions.js'); });
    el('tr-full').addEventListener('click', function () {
      var prev = drawer.querySelector('.drawer__preview');
      if (prev) prev.classList.toggle('is-fullscreen');
    });
    document.addEventListener('keydown', function (ev) {
      if (!drawer.classList.contains('is-open')) return;
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
      var editing = tag === 'input' || tag === 'select' || tag === 'textarea' || (ev.target && ev.target.isContentEditable);
      if (editing && ev.key !== 'Escape') return;
      if (ev.key === 'Escape') {
        var prev = drawer.querySelector('.drawer__preview');
        if (prev && prev.classList.contains('is-fullscreen')) prev.classList.remove('is-fullscreen');
        else close();
      }
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); step(-1); }
      if (ev.key === 'ArrowRight') { ev.preventDefault(); step(1); }
    });
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    buildGrid();
    wire();
  }

  function setActive(on) {
    if (on) {
      mount();
      startLoop();
    } else {
      close();
      stopLoop();
    }
  }

  window.TransitionsLabUI = {
    mount: mount,
    setActive: setActive,
    open: open,
    count: function () { return window.TransitionLab ? window.TransitionLab.types.length : 0; }
  };
})();
