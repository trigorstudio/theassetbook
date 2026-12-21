/* ASSET BOOK · Gameplay tab UI */
(function () {
  'use strict';

  var el = function (id) { return document.getElementById(id); };
  var LOGICAL_W = 320;
  var LOGICAL_H = 180;
  var active = false;
  var mounted = false;
  var running = false;
  var raf = null;
  var last = 0;
  var cards = {};
  var visible = {};
  var observer = null;
  var drawer = null;
  var scrim = null;
  var canvas = null;
  var preview = null;
  var game = null;
  var currentDef = null;
  var drawerOpen = false;
  var paused = false;
  var autopilot = false;
  var keys = {};
  var pending = {};
  var mouse = { x: LOGICAL_W / 2, y: LOGICAL_H / 2, dx: 0, down: false, inside: false, lastX: 0 };
  var statusClock = 0;
  var cardFrame = 0;

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function cloneInput() {
    return window.GameplayLab.emptyInput();
  }
  function renderTo(cv, instance) {
    var ctx = cv.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(cv.width / LOGICAL_W, 0, 0, cv.height / LOGICAL_H, 0, 0);
    ctx.imageSmoothingEnabled = true;
    instance.draw(ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  function metaText(def) {
    return def.genre.toUpperCase() + ' · ' + def.mechanics.length + ' mechanics · playable';
  }
  function card(def, index) {
    var art = document.createElement('article');
    art.className = 'card algo-card gameplay-card';
    art.tabIndex = 0;
    art.setAttribute('role', 'button');
    art.setAttribute('aria-label', 'Play ' + def.name);
    art.innerHTML =
      '<div class="card__stage"><video width="320" height="180" autoplay muted loop playsinline disablepictureinpicture aria-hidden="true">' +
        '<source src="gameplay-previews/' + esc(def.id) + '.webm" type="video/webm">' +
        '<source src="gameplay-previews/' + esc(def.id) + '.mp4" type="video/mp4">' +
      '</video>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:' + def.color + '"><i class="dot" style="--c:' + def.color + '"></i>' + esc(def.genre.toUpperCase()) + '</span><span class="badge badge--dur">PLAYABLE</span></div>' +
        '<span class="gameplay-playhint" aria-hidden="true">▶</span>' +
      '</div>' +
      '<div class="card__body"><div class="card__text"><h3 class="card__name">' + esc(def.name) + '</h3><p class="card__id">' + esc(def.id) + '</p>' +
      '<p class="card__tags">' + def.mechanics.slice(0, 3).map(function (tag) { return '<span>' + esc(tag) + '</span>'; }).join('') + '</p></div></div>';
    var vid = art.querySelector('video');
    function posterFallback() {
      if (!vid.parentNode) return;
      var cv = document.createElement('canvas');
      cv.width = 320;
      cv.height = 180;
      var instance = window.GameplayLab.create(def.id);
      var warm = cloneInput();
      warm.auto = true;
      for (var step = 0; step < 130; step++) instance.update(1 / 30, warm);
      renderTo(cv, instance);
      vid.replaceWith(cv);
    }
    var sources = vid.querySelectorAll('source');
    sources[sources.length - 1].addEventListener('error', posterFallback);
    cards[def.id] = { card: art, video: vid, def: def };
    art.addEventListener('click', function () { open(def); });
    art.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        open(def);
      }
    });
    return art;
  }
  function observeCards() {
    Object.keys(visible).forEach(function (key) { delete visible[key]; });
    if (!('IntersectionObserver' in window)) {
      Object.keys(cards).forEach(function (id) { visible[id] = true; });
      return;
    }
    if (observer) observer.disconnect();
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var id = entry.target.dataset.gameplayId;
        visible[id] = entry.isIntersecting;
        var item = cards[id];
        if (!item || !item.video) return;
        if (entry.isIntersecting) {
          var p = item.video.play();
          if (p && p.catch) p.catch(function () {});
        } else {
          item.video.pause();
        }
      });
    }, { rootMargin: '100px' });
    Object.keys(cards).forEach(function (id) {
      cards[id].card.dataset.gameplayId = id;
      visible[id] = true;
      observer.observe(cards[id].card);
    });
  }
  function buildGrid() {
    var grid = el('gameplay-grid');
    if (!grid || !window.GameplayLab) return;
    grid.innerHTML = '';
    Object.keys(cards).forEach(function (id) { delete cards[id]; });
    window.GameplayLab.games.forEach(function (def, index) {
      grid.appendChild(card(def, index));
    });
    var count = el('gameplay-count');
    if (count) count.textContent = window.GameplayLab.games.length + ' playable prototypes · Canvas 2D + Three.js 3D · keyboard / mouse / touch';
    var rail = el('nav-gameplay-count');
    if (rail) rail.textContent = String(window.GameplayLab.games.length);
    observeCards();
  }
  function commandForKey(key) {
    var k = String(key || '').toLowerCase();
    if (k === 'arrowleft' || k === 'a' || k === 'q') return 'left';
    if (k === 'arrowright' || k === 'd') return 'right';
    if (k === 'arrowup' || k === 'w' || k === 'z') return 'up';
    if (k === 'arrowdown' || k === 's') return 'down';
    if (k === ' ' || k === 'enter') return 'action';
    if (k === 'f' || k === 'x') return 'fire';
    if (k === 'shift') return 'shift';
    return '';
  }
  function typingTarget(target) {
    return target && target.closest && target.closest('input, textarea, select, button, [contenteditable="true"]');
  }
  function keydown(ev) {
    if (!drawerOpen) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      if (preview && preview.classList.contains('is-fullscreen')) {
        preview.classList.remove('is-fullscreen');
        syncCanvasSize();
      } else if (!document.fullscreenElement) {
        close();
      }
      return;
    }
    if (typingTarget(ev.target)) return;
    var cmd = commandForKey(ev.key);
    if (!cmd) return;
    ev.preventDefault();
    keys[cmd] = true;
    if (!ev.repeat) pending[cmd] = true;
    if (cmd === 'action') pending.action = true;
  }
  function keyup(ev) {
    var cmd = commandForKey(ev.key);
    if (cmd) keys[cmd] = false;
  }
  function manualInput() {
    var input = cloneInput();
    input.left = !!keys.left;
    input.right = !!keys.right;
    input.up = !!keys.up;
    input.down = !!keys.down;
    input.jump = !!keys.action;
    input.action = !!keys.action;
    input.fire = !!keys.fire;
    input.shift = !!keys.shift;
    input.pointer = !!mouse.down;
    input.mouseX = mouse.x;
    input.mouseY = mouse.y;
    input.mouseDX = mouse.dx;
    input.pressed = pending;
    pending = {};
    mouse.dx = 0;
    return input;
  }
  function tick(now) {
    if (!running) return;
    var dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000 || 1 / 60));
    last = now;
    if (drawerOpen && game && canvas) {
      syncCanvasSize();
      var input = cloneInput();
      if (autopilot) input.auto = true;
      else input = manualInput();
      if (!paused) game.update(dt, input);
      renderTo(canvas, game);
      statusClock -= dt;
      if (statusClock <= 0) {
        updateHud();
        statusClock = 0.12;
      }
    }
    raf = requestAnimationFrame(tick);
  }
  function startLoop() {
    if (running) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function stopLoop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }
  function updateHud() {
    if (!currentDef || !game) return;
    var stats = el('gp-stats');
    if (!stats) return;
    var state = game.status ? game.status() : 'running';
    var label = state === 'completed' ? 'completed' : state === 'failed' ? 'failed' : paused ? 'paused' : autopilot ? 'attract mode' : 'playing';
    stats.textContent = currentDef.genre.toUpperCase() + ' · ' + label;
  }
  function jsonFor(def) {
    return JSON.stringify({
      id: def.id,
      name: def.name,
      genre: def.genre,
      description: def.description,
      controls: def.controls,
      objective: def.objective,
      mechanics: def.mechanics,
      runtime: {
        stage: { width: LOGICAL_W, height: LOGICAL_H },
        create: 'GameplayLab.create("' + def.id + '")',
        update: 'game.update(dt, input)',
        draw: 'game.draw(ctx)'
      }
    }, null, 2);
  }
  function snippetFor(def) {
    return '<script src="web/js/gameplay/gameplay.js"><\/script>\n' +
      '<canvas id="game" width="960" height="540"></canvas>\n' +
      '<script>\n' +
      'const game = GameplayLab.create("' + def.id + '");\n' +
      'const input = GameplayLab.emptyInput();\n' +
      'const keys = {};\n' +
      'const canvas = document.getElementById("game");\n' +
      'const keymap = { arrowleft: "left", a: "left", q: "left", arrowright: "right", d: "right", arrowup: "up", w: "up", z: "up", arrowdown: "down", s: "down", " ": "action", enter: "action", f: "fire", x: "fire", shift: "shift" };\n' +
      'addEventListener("keydown", event => {\n' +
      '  const command = keymap[event.key.toLowerCase()];\n' +
      '  if (!command) return;\n' +
      '  keys[command] = true;\n' +
      '  if (!event.repeat) input.pressed[command] = true;\n' +
      '  event.preventDefault();\n' +
      '});\n' +
      'addEventListener("keyup", event => {\n' +
      '  const command = keymap[event.key.toLowerCase()];\n' +
      '  if (command) keys[command] = false;\n' +
      '});\n' +
      'canvas.addEventListener("pointermove", event => {\n' +
      '  const rect = canvas.getBoundingClientRect();\n' +
      '  input.mouseX = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 320;\n' +
      '  input.mouseY = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 180;\n' +
      '  input.mouseDX = event.movementX || 0;\n' +
      '});\n' +
      'canvas.addEventListener("pointerdown", event => {\n' +
      '  const rect = canvas.getBoundingClientRect();\n' +
      '  input.mouseX = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 320;\n' +
      '  input.mouseY = ((event.clientY - rect.top) / Math.max(1, rect.height)) * 180;\n' +
      '  input.pointer = true;\n' +
      '  input.pressed.pointer = true;\n' +
      '  input.pressed.fire = true;\n' +
      '  try { canvas.setPointerCapture(event.pointerId); } catch (error) {}\n' +
      '});\n' +
      'canvas.addEventListener("pointerup", () => { input.pointer = false; });\n' +
      'canvas.addEventListener("pointercancel", () => { input.pointer = false; });\n' +
      'let last = performance.now();\n' +
      'function frame(now) {\n' +
      '  const dt = Math.min(0.05, (now - last) / 1000);\n' +
      '  last = now;\n' +
      '  for (const command of ["left", "right", "up", "down", "action", "fire", "shift"]) input[command] = !!keys[command];\n' +
      '  input.jump = input.action;\n' +
      '  game.update(dt, input);\n' +
      '  input.pressed = {};\n' +
      '  input.mouseDX = 0;\n' +
      '  const ctx = canvas.getContext("2d");\n' +
      '  ctx.setTransform(3, 0, 0, 3, 0, 0);\n' +
      '  game.draw(ctx);\n' +
      '  requestAnimationFrame(frame);\n' +
      '}\n' +
      'requestAnimationFrame(frame);\n' +
      '<\/script>';
  }

  function fillDrawer(def) {
    el('gp-genre').textContent = def.genre.toUpperCase();
    el('gp-genre').style.color = def.color;
    el('gp-name').textContent = def.name;
    el('gp-id').textContent = def.id;
    el('gp-desc').textContent = def.description;
    el('gp-controls').textContent = def.controls;
    el('gp-objective').textContent = def.objective;
    el('gp-tags').innerHTML = def.mechanics.map(function (tag) { return '<span>' + esc(tag) + '</span>'; }).join('');
    el('gp-json').textContent = jsonFor(def);
    el('gp-code').textContent = snippetFor(def);
    updateHud();
  }
  function syncCanvasSize() {
    if (!canvas || !preview) return;
    var fs = document.fullscreenElement === preview || preview.classList.contains('is-fullscreen');
    var w = fs ? Math.max(640, Math.round(window.innerWidth || 960)) : 960;
    var h = fs ? Math.max(360, Math.round(window.innerHeight || 540)) : 540;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }
  function open(def) {
    if (!drawer || !canvas) return;
    currentDef = def;
    game = window.GameplayLab.create(def.id);
    paused = false;
    autopilot = false;
    keys = {};
    pending = {};
    mouse.dx = 0;
    mouse.down = false;
    fillDrawer(def);
    var pauseBtn = el('gp-pause');
    if (pauseBtn) {
      pauseBtn.textContent = 'Pause';
      pauseBtn.setAttribute('aria-pressed', 'false');
    }
    var autoBtn = el('gp-auto');
    if (autoBtn) autoBtn.setAttribute('aria-pressed', 'false');
    canvas.width = 960;
    canvas.height = 540;
    renderTo(canvas, game);
    drawerOpen = true;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    scrim.hidden = false;
    document.body.classList.add('no-scroll');
    startLoop();
    setTimeout(function () { canvas.focus({ preventScroll: true }); }, 30);
  }
  function close() {
    if (!drawerOpen) return;
    drawerOpen = false;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    scrim.hidden = true;
    document.body.classList.remove('no-scroll');
    keys = {};
    pending = {};
    mouse.down = false;
    if (preview) preview.classList.remove('is-fullscreen');
    if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
  }
  function step(dir) {
    if (!currentDef) return;
    var list = window.GameplayLab.games;
    var index = list.findIndex(function (def) { return def.id === currentDef.id; });
    open(list[(index + dir + list.length) % list.length]);
  }
  function copyText(text) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (err) {}
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(fallback);
    else fallback();
  }
  function bind() {
    drawer = el('gpdrawer');
    scrim = el('gpscrim');
    canvas = el('gp-canvas');
    if (!drawer || !scrim || !canvas) return;
    preview = drawer.querySelector('.drawer__preview');
    el('gp-close').addEventListener('click', close);
    scrim.addEventListener('click', close);
    el('gp-prev').addEventListener('click', function () { step(-1); });
    el('gp-next').addEventListener('click', function () { step(1); });
    el('gp-restart').addEventListener('click', function () {
      if (game) {
        game.reset();
        updateHud();
        canvas.focus({ preventScroll: true });
      }
    });
    el('gp-pause').addEventListener('click', function () {
      paused = !paused;
      el('gp-pause').textContent = paused ? 'Resume' : 'Pause';
      el('gp-pause').setAttribute('aria-pressed', String(paused));
      canvas.focus({ preventScroll: true });
    });
    el('gp-auto').addEventListener('click', function () {
      autopilot = !autopilot;
      paused = false;
      el('gp-auto').setAttribute('aria-pressed', String(autopilot));
      el('gp-pause').textContent = 'Pause';
      canvas.focus({ preventScroll: true });
    });
    el('gp-full').addEventListener('click', function () {
      if (!preview) return;
      if (document.fullscreenElement) {
        var exiting = document.exitFullscreen && document.exitFullscreen();
        if (exiting && exiting.catch) exiting.catch(function () {});
        return;
      }
      if (preview.classList.contains('is-fullscreen')) {
        preview.classList.remove('is-fullscreen');
        syncCanvasSize();
        return;
      }
      function cssFullscreen() {
        preview.classList.add('is-fullscreen');
        syncCanvasSize();
      }
      var req = null;
      try {
        if (preview.requestFullscreen) req = preview.requestFullscreen();
      } catch (err) {}
      if (req && req.then) {
        req.then(syncCanvasSize, cssFullscreen);
        setTimeout(function () {
          if (!document.fullscreenElement && !preview.classList.contains('is-fullscreen')) cssFullscreen();
        }, 400);
      } else {
        cssFullscreen();
      }
      canvas.focus({ preventScroll: true });
    });
    document.addEventListener('fullscreenchange', function () {
      if (document.fullscreenElement && preview) preview.classList.remove('is-fullscreen');
      syncCanvasSize();
    });
    window.addEventListener('resize', syncCanvasSize);
    el('gp-copy-json').addEventListener('click', function () { if (currentDef) copyText(jsonFor(currentDef)); });
    el('gp-copy-code').addEventListener('click', function () { if (currentDef) copyText(snippetFor(currentDef)); });
    el('gp-download').addEventListener('click', function () {
      if (!currentDef) return;
      var blob = new Blob([jsonFor(currentDef)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = currentDef.id + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 500);
    });
    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    canvas.addEventListener('pointerenter', function (ev) {
      mouse.inside = true;
      mouse.lastX = ev.clientX;
      mouse.dx = 0;
    });
    canvas.addEventListener('pointermove', function (ev) {
      var rect = canvas.getBoundingClientRect();
      mouse.x = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_W;
      mouse.y = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_H;
      mouse.dx = mouse.inside ? ev.clientX - mouse.lastX : 0;
      mouse.lastX = ev.clientX;
      mouse.inside = true;
    });
    canvas.addEventListener('pointerleave', function () {
      mouse.inside = false;
      mouse.down = false;
      mouse.dx = 0;
    });
    canvas.addEventListener('pointerdown', function (ev) {
      if (!drawerOpen) return;
      ev.preventDefault();
      canvas.focus({ preventScroll: true });
      mouse.down = true;
      pending.pointer = true;
      pending.fire = true;
      var rect = canvas.getBoundingClientRect();
      mouse.x = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_W;
      mouse.y = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_H;
      try { canvas.setPointerCapture(ev.pointerId); } catch (err) {}
    });
    canvas.addEventListener('pointerup', function () { mouse.down = false; });
    canvas.addEventListener('pointercancel', function () { mouse.down = false; });
    drawer.querySelectorAll('[data-gp-touch]').forEach(function (button) {
      var cmd = button.dataset.gpTouch;
      function down(ev) {
        ev.preventDefault();
        keys[cmd] = true;
        pending[cmd] = true;
        if (cmd === 'action') pending.action = true;
      }
      function up(ev) {
        ev.preventDefault();
        keys[cmd] = false;
      }
      button.addEventListener('pointerdown', down);
      button.addEventListener('pointerup', up);
      button.addEventListener('pointercancel', up);
      button.addEventListener('pointerleave', up);
    });
  }
  function mount() {
    if (mounted || !window.GameplayLab) return;
    mounted = true;
    bind();
    buildGrid();
  }
  function setActive(value) {
    active = !!value;
    if (active || drawerOpen) startLoop();
    else stopLoop();
  }

  window.GameplayLabUI = {
    mount: mount,
    setActive: setActive,
    count: function () { return window.GameplayLab ? window.GameplayLab.games.length : 0; },
    open: function (id) {
      var def = window.GameplayLab.games.find(function (g) { return g.id === id; });
      if (def) open(def);
    },
    close: close
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
