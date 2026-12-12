/* ASSET BOOK · Particles tab UI */
(function () {
  'use strict';

  var el = function (id) { return document.getElementById(id); };
  var mounted = false;
  var active = null;
  var drawer = null;
  var canvas = null;
  var emitter = null;
  var cards = {};
  var visible = {};
  var observer = null;
  var raf = null;
  var running = false;
  var lastFrame = 0;
  var config = null;
  var drawerSeed = 4242;
  var cardFrame = 0;

  var GROUPS = [
    { key: 'weather', label: 'Weather & atmosphere', color: '#8fd6ff' },
    { key: 'magic', label: 'Magic & support', color: '#b99cff' },
    { key: 'combat', label: 'Combat bursts', color: '#ff8a5c' },
    { key: 'nature', label: 'Nature & ambient', color: '#8dd97a' }
  ];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function deepClone(obj) { return JSON.parse(JSON.stringify(obj)); }
  function getPath(obj, path) {
    return path.split('.').reduce(function (acc, key) { return acc && acc[key]; }, obj);
  }
  function setPath(obj, path, value) {
    var keys = path.split('.');
    var target = obj;
    for (var i = 0; i < keys.length - 1; i++) target = target[keys[i]];
    target[keys[keys.length - 1]] = value;
  }
  function fmt(v, digits) {
    var n = Number(v);
    return (Math.round(n * Math.pow(10, digits == null ? 2 : digits)) / Math.pow(10, digits == null ? 2 : digits)).toString();
  }

  function backdrop(ctx, w, h) {
    var sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#07101c');
    sky.addColorStop(0.58, '#0b1220');
    sky.addColorStop(1, '#05070d');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.035)';
    for (var i = 0; i < 16; i++) {
      ctx.fillRect((i * 97) % w, (i * 53) % Math.max(1, h * 0.55), 1.4, 1.4);
    }
    var floor = ctx.createLinearGradient(0, h * 0.72, 0, h);
    floor.addColorStop(0, 'rgba(37,30,45,.2)');
    floor.addColorStop(1, 'rgba(9,8,14,.85)');
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
  }

  var backdropCache = {};
  function drawEmitter(cv, emitterInstance) {
    var ctx = cv.getContext('2d');
    var key = cv.width + 'x' + cv.height;
    if (!backdropCache[key]) {
      var b = document.createElement('canvas');
      b.width = cv.width; b.height = cv.height;
      backdrop(b.getContext('2d'), cv.width, cv.height);
      backdropCache[key] = b;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(backdropCache[key], 0, 0);
    emitterInstance.draw(ctx, cv.width, cv.height);
  }

  function catColor(cat) {
    var group = GROUPS.find(function (g) { return g.key === cat; });
    return group ? group.color : '#e7c37d';
  }

  function card(preset, index) {
    var color = catColor(preset.category);
    var art = document.createElement('article');
    art.className = 'card algo-card particle-card';
    art.tabIndex = 0;
    art.setAttribute('role', 'button');
    art.setAttribute('aria-label', 'Open ' + preset.name);
    art.innerHTML =
      '<div class="card__stage"><canvas width="320" height="180" aria-hidden="true"></canvas>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:' + color + '"><i class="dot" style="--c:' + color + '"></i>' + esc(preset.category.toUpperCase()) + '</span><span class="badge badge--dur">' + esc(preset.config.sprite) + '</span></div>' +
      '</div>' +
      '<div class="card__body"><div class="card__text"><h3 class="card__name">' + esc(preset.name) + '</h3><p class="card__id">' + esc(preset.id) + '</p>' +
      '<p class="card__tags">' + preset.tags.map(function (tag) { return '<span>' + esc(tag) + '</span>'; }).join('') + '</p></div></div>';
    var cv = art.querySelector('canvas');
    var cardCfg = deepClone(preset.config);
    cardCfg.maxParticles = Math.min(45, cardCfg.maxParticles || 45);
    if (cardCfg.burst) cardCfg.burst = Math.min(24, cardCfg.burst);
    if (cardCfg.rate) cardCfg.rate = Math.min(30, cardCfg.rate);
    var em = window.ParticleLab.create(cardCfg, { seed: 1000 + index * 97 });
    var warm = 70 + ((index * 17) % 80);
    for (var i = 0; i < warm; i++) em.update(1 / 30, cv.width, cv.height);
    cards[preset.id] = { canvas: cv, emitter: em, preset: preset, card: art };
    drawEmitter(cv, em);
    art.addEventListener('click', function () { open(preset); });
    art.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(preset); }
    });
    return art;
  }

  function buildGrid() {
    var grid = el('particles-grid');
    if (!grid || !window.ParticleLab) return;
    grid.innerHTML = '';
    Object.keys(cards).forEach(function (id) { delete cards[id]; });
    GROUPS.forEach(function (group) {
      var list = window.ParticleLab.presets.filter(function (preset) { return preset.category === group.key; });
      if (!list.length) return;
      var head = document.createElement('div');
      head.className = 'theme-head';
      head.innerHTML = '<span class="theme-head__dot" style="--c:' + group.color + '"></span><h3>' + group.label + '</h3><span class="theme-head__count">' + list.length + '</span><p>One shared JSON-driven particle engine</p>';
      grid.appendChild(head);
      var row = document.createElement('div');
      row.className = 'particles-row';
      list.forEach(function (preset, i) { row.appendChild(card(preset, i + grid.children.length * 3)); });
      grid.appendChild(row);
    });
    var count = el('particles-count');
    if (count) count.textContent = window.ParticleLab.presets.length + ' presets · 1 particle engine · ' + window.ParticleLab.sprites.length + ' sprites';
    var rail = el('nav-particles-count');
    if (rail) rail.textContent = String(window.ParticleLab.presets.length);
    observeCards();
  }

  function observeCards() {
    Object.keys(visible).forEach(function (k) { delete visible[k]; });
    if (!('IntersectionObserver' in window)) {
      Object.keys(cards).forEach(function (id) { visible[id] = true; });
      return;
    }
    if (observer) observer.disconnect();
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible[entry.target.dataset.particleId] = entry.isIntersecting;
      });
    }, { rootMargin: '80px' });
    Object.keys(cards).forEach(function (id) {
      cards[id].card.dataset.particleId = id;
      visible[id] = true;
      observer.observe(cards[id].card);
    });
  }

  function tick(now) {
    if (!running) return;
    var dt = clamp((now - lastFrame) / 1000 || 0, 0, 0.08);
    lastFrame = now;
    var drawerOpen = drawer && drawer.classList.contains('is-open');
    if (!drawerOpen) {
      cardFrame++;
      if (cardFrame % 4 === 0) {
        Object.keys(cards).forEach(function (id) {
          if (!visible[id]) return;
          var item = cards[id];
          item.emitter.update(dt * 4, item.canvas.width, item.canvas.height);
          drawEmitter(item.canvas, item.emitter);
        });
      }
    }
    if (emitter && emitter.playing) {
      emitter.update(dt, canvas.width, canvas.height);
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

  function drawDrawer() {
    if (!canvas || !emitter) return;
    drawEmitter(canvas, emitter);
    var hud = el('pt-stats');
    if (hud) hud.textContent = emitter.particles.length + ' particles · ' + emitter.clock.toFixed(1) + ' s';
  }

  function controlRow(label, inner) {
    return '<label class="ctl particle-ctl"><span>' + esc(label) + '</span>' + inner + '</label>';
  }
  function rangeControl(label, path, min, max, step, digits) {
    var v = Number(getPath(config, path));
    return '<label class="ctl particle-ctl"><span>' + esc(label) + ' <b data-val-for="' + path + '">' + fmt(v, digits) + '</b></span>' +
      '<input type="range" data-digits="' + digits + '" data-path="' + path + '" data-kind="number" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '"></label>';
  }
  function selectControl(label, path, options) {
    var current = getPath(config, path);
    return controlRow(label, '<select data-path="' + path + '" data-kind="string">' + options.map(function (opt) {
      var value = Array.isArray(opt) ? opt[0] : opt;
      var text = Array.isArray(opt) ? opt[1] : opt;
      return '<option value="' + esc(value) + '"' + (value === current ? ' selected' : '') + '>' + esc(text) + '</option>';
    }).join('') + '</select>');
  }
  function colorControl(label, index) {
    var v = config.colors[index] || '#ffffff';
    return '<label class="color-field particle-color" title="' + esc(label) + '"><input type="color" data-color-index="' + index + '" value="' + v + '"><span class="mono">' + esc(v) + '</span></label>';
  }

  function buildControls() {
    var host = el('pt-params');
    if (!host || !config) return;
    var sprites = window.ParticleLab.sprites.map(function (id) { return [id, window.ParticleLab.spriteLabels[id] || id]; });
    host.innerHTML =
      '<section class="particle-group"><h4>Emission</h4>' +
        rangeControl('Rate /s', 'rate', 0, 220, 1, 0) +
        rangeControl('Burst', 'burst', 0, 180, 1, 0) +
        rangeControl('Cycle duration', 'duration', 0.5, 8, 0.1, 1) +
        rangeControl('Max particles', 'maxParticles', 20, 500, 5, 0) +
      '</section>' +
      '<section class="particle-group"><h4>Shape & motion</h4>' +
        selectControl('Spawn shape', 'shape', ['point', 'circle', 'ring', 'box', 'line', 'top', 'bottom', 'screen', 'funnel']) +
        selectControl('Direction', 'direction', ['outward', 'inward', 'up', 'down', 'left', 'right', 'angle', 'swirl', 'random']) +
        rangeControl('Origin X', 'origin.x', 0, 1, 0.01, 2) +
        rangeControl('Origin Y', 'origin.y', 0, 1, 0.01, 2) +
        rangeControl('Radius', 'radius', 0, 0.5, 0.005, 3) +
        rangeControl('Width', 'width', 0.05, 1.5, 0.01, 2) +
        rangeControl('Height', 'height', 0.02, 1.2, 0.01, 2) +
        rangeControl('Spread°', 'spread', 0, 360, 1, 0) +
        rangeControl('Angle°', 'angle', -180, 180, 1, 0) +
        rangeControl('Gravity X', 'gravity.x', -0.5, 0.5, 0.005, 3) +
        rangeControl('Gravity Y', 'gravity.y', -0.5, 0.5, 0.005, 3) +
        rangeControl('Drag', 'drag', 0, 4, 0.05, 2) +
        rangeControl('Turbulence', 'turbulence', 0, 0.2, 0.002, 3) +
        rangeControl('Swirl', 'swirl', -1, 1, 0.01, 2) +
      '</section>' +
      '<section class="particle-group"><h4>Particle look</h4>' +
        selectControl('Sprite', 'sprite', sprites) +
        '<div class="ctl particle-ctl"><span>Colors</span><div class="colors">' + colorControl('Primary color', 0) + colorControl('Secondary color', 1) + '</div></div>' +
        rangeControl('Life min', 'life.0', 0.1, 8, 0.1, 1) +
        rangeControl('Life max', 'life.1', 0.1, 8, 0.1, 1) +
        rangeControl('Speed min', 'speed.0', 0, 1.2, 0.01, 2) +
        rangeControl('Speed max', 'speed.1', 0, 1.2, 0.01, 2) +
        rangeControl('Size min', 'size.0', 0.002, 0.2, 0.001, 3) +
        rangeControl('Size max', 'size.1', 0.002, 0.45, 0.001, 3) +
        rangeControl('Alpha', 'alpha', 0, 1, 0.01, 2) +
        selectControl('Alpha curve', 'alphaCurve', window.ParticleLab.curves) +
        selectControl('Scale curve', 'scaleCurve', window.ParticleLab.curves) +
        selectControl('Speed curve', 'speedCurve', window.ParticleLab.curves) +
        selectControl('Blend', 'blend', [['source-over', 'normal'], ['lighter', 'additive / lighter'], ['screen', 'screen'], ['multiply', 'multiply']]) +
        rangeControl('Stretch', 'stretch', 0.3, 3, 0.05, 2) +
      '</section>';
    host.querySelectorAll('input[type="range"],select').forEach(function (input) {
      input.addEventListener('input', onControl);
      input.addEventListener('change', onControl);
    });
    host.querySelectorAll('input[type="color"]').forEach(function (input) {
      input.addEventListener('input', function () {
        config.colors[Number(input.dataset.colorIndex)] = input.value;
        input.nextElementSibling.textContent = input.value;
        syncConfig(false);
      });
    });
  }

  function onControl(ev) {
    var input = ev.target;
    var path = input.dataset.path;
    if (!path) return;
    var value = input.dataset.kind === 'number' ? Number(input.value) : input.value;
    setPath(config, path, value);
    if (path === 'life.0' && config.life[0] > config.life[1]) config.life[1] = config.life[0];
    if (path === 'life.1' && config.life[1] < config.life[0]) config.life[0] = config.life[1];
    if (path === 'speed.0' && config.speed[0] > config.speed[1]) config.speed[1] = config.speed[0];
    if (path === 'speed.1' && config.speed[1] < config.speed[0]) config.speed[0] = config.speed[1];
    if (path === 'size.0' && config.size[0] > config.size[1]) config.size[1] = config.size[0];
    if (path === 'size.1' && config.size[1] < config.size[0]) config.size[0] = config.size[1];
    var val = drawer.querySelector('[data-val-for="' + path + '"]');
    if (val) val.textContent = fmt(value, Number(input.dataset.digits || 2));
    syncConfig(false);
  }

  function syncConfig() {
    if (emitter) emitter.setConfig(deepClone(config));
    updateCode();
  }

  function configJSON() {
    return JSON.stringify(config, null, 2);
  }
  function snippet() {
    return '// Particle preset: ' + active.id + ' — Canvas 2D, no dependency\n' +
      'const particleConfig = ' + configJSON() + ';\n' +
      'const emitter = ParticleLab.create(particleConfig, { seed: ' + drawerSeed + ' });\n\n' +
      'function updateParticles(dt, ctx, canvas) {\n' +
      '  emitter.update(dt, canvas.width, canvas.height);\n' +
      '  emitter.draw(ctx, canvas.width, canvas.height);\n' +
      '}\n\n' +
      '// Copy web/js/particles/particles.js into your project, then call\n' +
      '// updateParticles(dt, ctx, canvas) once per frame after drawing the world.';
  }
  function updateCode() {
    var json = el('pt-json');
    if (json) json.textContent = configJSON();
    var code = el('pt-code');
    if (code) code.textContent = active ? snippet() : '';
  }

  function open(preset) {
    if (!drawer || !window.ParticleLab) return;
    active = preset;
    config = deepClone(preset.config);
    emitter = window.ParticleLab.create(deepClone(config), { seed: drawerSeed });
    for (var i = 0; i < 45; i++) emitter.update(1 / 30, canvas.width, canvas.height);
    el('pt-name').textContent = preset.name;
    el('pt-id').textContent = preset.id;
    el('pt-desc').textContent = preset.description;
    el('pt-tags').innerHTML = preset.tags.map(function (tag) { return '<span>' + esc(tag) + '</span>'; }).join('');
    buildControls();
    updateCode();
    syncPlayButton();
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    el('ptscrim').hidden = false;
    document.body.classList.add('no-scroll');
    drawDrawer();
  }

  function close() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    el('ptscrim').hidden = true;
    document.body.classList.remove('no-scroll');
    active = null;
    emitter = null;
  }

  function step(dir) {
    if (!active || !window.ParticleLab) return;
    var list = window.ParticleLab.presets;
    var idx = list.findIndex(function (preset) { return preset.id === active.id; });
    if (idx < 0) return;
    open(list[(idx + dir + list.length) % list.length]);
  }

  function syncPlayButton() {
    var btn = el('pt-play');
    if (!btn) return;
    var playing = !!(emitter && emitter.playing);
    btn.textContent = playing ? 'Pause' : 'Play';
    btn.setAttribute('aria-pressed', String(playing));
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text);
  }

  function wire() {
    drawer = el('ptdrawer');
    canvas = el('pt-canvas');
    if (!drawer || !canvas) return;
    el('pt-close').addEventListener('click', close);
    el('ptscrim').addEventListener('click', close);
    el('pt-prev').addEventListener('click', function () { step(-1); });
    el('pt-next').addEventListener('click', function () { step(1); });
    el('pt-replay').addEventListener('click', function () {
      if (!emitter) return;
      drawerSeed += 1;
      emitter.reset(drawerSeed);
      emitter.playing = true;
      syncPlayButton();
    });
    el('pt-play').addEventListener('click', function () {
      if (!emitter) return;
      emitter.playing = !emitter.playing;
      syncPlayButton();
    });
    el('pt-reset').addEventListener('click', function () {
      if (!active) return;
      config = deepClone(active.config);
      emitter.setConfig(deepClone(config));
      emitter.reset(drawerSeed);
      buildControls();
      updateCode();
    });
    el('pt-copy-config').addEventListener('click', function () { copyText(configJSON()); });
    el('pt-copy-code').addEventListener('click', function () { copyText(el('pt-code').textContent); });
    el('pt-copy-path').addEventListener('click', function () { copyText('web/js/particles/particles.js'); });
    el('pt-full').addEventListener('click', function () {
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

  window.ParticlesLabUI = {
    mount: mount,
    setActive: setActive,
    open: open,
    count: function () { return window.ParticleLab ? window.ParticleLab.presets.length : 0; }
  };
})();
