/* ASSET BOOK · Procedural 3D tab UI */
(function () {
  'use strict';

  var el = function (id) { return document.getElementById(id); };
  var mounted = false;
  var params = null;
  var canvas = null;
  var drawer = null;
  var raf = null;

  var themes = [];
  var currentTheme = 'temple';
  var seeds = {};
  var scenes = {};
  var sceneModels = {};
  var cardCanvases = {};
  var cardStats = {};
  var scene = null;
  var sceneModel = null;
  var state = { mode: null, tile: null, yaw: -0.72, pitch: 1.02, dist: 8, auto: false };

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toast(msg) {
    var t = el('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('is-show');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('is-show'); }, 1600);
  }

  function fit(model) { return model ? model.radius * 2.9 : 8; }

  function themeMeta(id) {
    id = id || currentTheme;
    return themes.filter(function (t) { return t.id === id; })[0] || themes[0] || { id: id, label: id, color: '#e7c37d', tiles: [] };
  }

  function themeKind(meta) {
    if (meta.id === 'foret' || meta.id === 'grotte') return 'biome';
    return 'dungeon';
  }

  function themeTitle(meta) {
    return meta.label + ' ' + themeKind(meta);
  }

  function themeSubtitle(meta) {
    return themeKind(meta) === 'dungeon' ? 'graph dungeon → modular GLB assembly' : 'procedural biome map → modular GLB assembly';
  }

  function themeTiles(id) {
    return themeMeta(id).tiles || window.Proc3DLab.tiles().filter(function (tile) { return tile.theme === id; });
  }

  function initialSeed(themeId) {
    return 7311 + themes.findIndex(function (t) { return t.id === themeId; }) * 977;
  }

  function ensureScene(themeId) {
    themeId = themeId || currentTheme;
    if (!seeds[themeId]) seeds[themeId] = initialSeed(themeId);
    if (!scenes[themeId]) {
      scenes[themeId] = window.Proc3DLab.generate(seeds[themeId], params, themeId);
      sceneModels[themeId] = window.Proc3DLab.composeModels(scenes[themeId].placements);
    }
    return scenes[themeId];
  }

  function useScene(themeId) {
    currentTheme = themeId || currentTheme;
    scene = ensureScene(currentTheme);
    sceneModel = sceneModels[currentTheme];
    return scene;
  }

  function invalidateAll() {
    scenes = {};
    sceneModels = {};
  }

  function invalidateTheme(themeId) {
    delete scenes[themeId || currentTheme];
    delete sceneModels[themeId || currentTheme];
  }

  function renderModel(target, model, yaw, pitch, dist) {
    if (!target || !model) return;
    window.GLB.render(target, model, { yaw: yaw, pitch: pitch, dist: dist || fit(model) });
  }

  function drawGeneratorCard(themeId) {
    themeId = themeId || currentTheme;
    var cardCanvas = cardCanvases[themeId];
    if (!cardCanvas) return;
    var sc = ensureScene(themeId);
    var model = sceneModels[themeId];
    cardCanvas.width = 480;
    cardCanvas.height = 270;
    window.GLB.render(cardCanvas, model, { yaw: -0.72, pitch: 1.02, dist: fit(model) * 1.03, shadow: false });
    var stats = cardStats[themeId];
    if (stats) stats.textContent = sc.stats.rooms + ' ' + (sc.stats.spaceLabel || 'rooms') + ' · ' + sc.stats.floorCells + ' floor tiles · ' + sc.stats.modules + ' modules';
  }

  function drawAllCards() {
    themes.forEach(function (theme, index) { setTimeout(function () { drawGeneratorCard(theme.id); }, index * 120); });
  }

  function heroCard(theme) {
    var art = document.createElement('article');
    art.className = 'card prop-card proc3d-hero';
    art.tabIndex = 0;
    art.setAttribute('role', 'button');
    var color = theme.color || '#e7c37d';
    art.innerHTML =
      '<div class="card__stage proc3d-hero-stage"><canvas width="480" height="270" aria-hidden="true"></canvas>' +
      '<div class="card__badges"><span class="badge badge--cat" style="--c:' + esc(color) + '"><i class="dot" style="--c:' + esc(color) + '"></i>' + esc(String(theme.label || theme.id).toUpperCase()) + '</span><span class="badge badge--dur">RANDOM</span></div></div>' +
      '<div class="card__body"><h3 class="card__name">' + esc(themeTitle(theme)) + '</h3><p class="card__id">' + esc(themeSubtitle(theme)) + '</p>' +
      '<p class="card__tags"><span>top-down 3D</span><span>' + esc(themeKind(theme)) + '</span><span>seeded</span></p>' +
      '<p class="mono dim proc3d-card-stats">—</p>' +
      '<div class="world-card-actions"><button class="btn btn--sm proc3d-card-random" type="button">Random</button><button class="btn btn--sm proc3d-card-open" type="button">Open composer</button></div></div>';
    cardCanvases[theme.id] = art.querySelector('canvas');
    cardStats[theme.id] = art.querySelector('.proc3d-card-stats');
    art.addEventListener('click', function () { openGenerator(theme.id); });
    art.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openGenerator(theme.id); }
    });
    art.querySelector('.proc3d-card-random').addEventListener('click', function (ev) {
      ev.stopPropagation();
      randomizeTheme(theme.id);
    });
    art.querySelector('.proc3d-card-open').addEventListener('click', function (ev) {
      ev.stopPropagation();
      openGenerator(theme.id);
    });
    return art;
  }

  function buildGrid() {
    var grid = el('proc3d-grid');
    if (!grid) return;
    grid.innerHTML = '';
    cardCanvases = {};
    cardStats = {};
    themes.forEach(function (theme) { grid.appendChild(heroCard(theme)); });
    drawAllCards();
  }

  function updateCounts() {
    var n = themes.length;
    var modules = window.Proc3DLab.tiles().length;
    var nav = el('nav-proc3d-count');
    if (nav) nav.textContent = String(n);
    var count = el('proc3d-count');
    if (count) count.textContent = n + ' theme cards · ' + modules + ' modular GLB pieces';
    var rail = el('rail-note');
    if (rail && document.body.classList.contains('view-proc3d')) rail.textContent = n + ' themes · ' + modules + ' pieces · GLB';
  }

  function renderDrawer() {
    if (!canvas) return;
    var model = state.mode === 'tile' && state.tile ? window.Proc3DLab.models[state.tile.id] : sceneModel;
    if (state.mode === 'generator') window.GLB.render(canvas, model, { yaw: state.yaw, pitch: state.pitch, dist: state.dist, shadow: false });
    else renderModel(canvas, model, state.yaw, state.pitch, state.dist);
  }

  function animate() {
    if (!drawer || !drawer.classList.contains('is-open')) { raf = null; return; }
    if (state.auto) state.yaw += 0.01;
    renderDrawer();
    raf = requestAnimationFrame(animate);
  }

  function startLoop() {
    if (!raf) raf = requestAnimationFrame(animate);
  }

  function setDrawerCommon(title, desc, tags, label) {
    el('pc3-name').textContent = title;
    el('pc3-desc').textContent = desc || '';
    el('pc3-label').textContent = label;
    el('pc3-id').textContent = state.mode === 'tile' && state.tile ? state.tile.id : currentTheme + '-' + themeKind(themeMeta());
    el('pc3-tags').innerHTML = (tags || []).map(function (tag) { return '<span>' + esc(tag) + '</span>'; }).join('');
  }

  function updateGeneratorPanels() {
    if (!scene) return;
    el('pc3-stats').textContent = 'seed ' + scene.seed + ' · ' + scene.stats.rooms + ' ' + (scene.stats.spaceLabel || 'rooms') + ' · ' + scene.stats.floorCells + ' floor cells · ' + scene.stats.modules + ' placed modules';
    el('pc3-seed-input').value = String(scene.seed);
    var data = window.Proc3DLab.serialize(scene);
    el('pc3-json').textContent = JSON.stringify(data, null, 2);
  }

  function syncParamControls() {
    ['rooms', 'corridor', 'pillars', 'roof', 'ornate'].forEach(function (key) {
      var input = el('pc3-' + key);
      var val = el('pc3-' + key + '-val');
      if (input) input.value = String(params[key]);
      if (val) val.textContent = key === 'rooms' || key === 'corridor' ? String(params[key]) : params[key] + '%';
    });
  }

  function syncChrome() {
    var auto = el('pc3-auto');
    if (auto) {
      auto.classList.toggle('is-on', state.auto);
      auto.setAttribute('aria-pressed', state.auto ? 'true' : 'false');
    }
    var quick = drawer ? drawer.querySelector('.drawer-quick-actions') : null;
    if (quick) quick.style.display = state.mode === 'generator' ? '' : 'none';
    var back = el('pc3-back-row');
    if (back) back.hidden = state.mode !== 'tile';
  }

  function pieceButton(tile) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pc3-piece';
    btn.title = tile.name;
    btn.innerHTML = '<canvas width="112" height="76" aria-hidden="true"></canvas><span>' + esc(tile.name.replace(/^.*? /, '')) + '</span>';
    var model = window.Proc3DLab.models[tile.id];
    renderModel(btn.querySelector('canvas'), model, -0.65, 0.36, fit(model));
    btn.addEventListener('click', function () { openTile(tile); });
    return btn;
  }

  function buildPieces(themeId) {
    var wrap = el('pc3-pieces');
    if (!wrap) return;
    wrap.innerHTML = '';
    themeTiles(themeId).forEach(function (tile) { wrap.appendChild(pieceButton(tile)); });
  }

  function openGenerator(themeId) {
    if (!drawer) return;
    useScene(themeId || currentTheme);
    state.mode = 'generator';
    state.tile = null;
    state.yaw = -0.72;
    state.pitch = 1.02;
    state.dist = fit(sceneModel) * 1.02;
    state.auto = false;
    var meta = themeMeta();
    setDrawerCommon(themeTitle(meta), 'A seed-generated ' + themeKind(meta) + ' assembled from the modular ' + meta.label.toLowerCase() + ' GLB kit. The complete kit pieces are visible below and can be inspected individually.', ['procedural', 'top-down 3D', 'seeded', 'tilable'], 'PROCEDURAL 3D · ' + String(meta.label).toUpperCase());
    el('pc3-generator-controls').hidden = false;
    el('pc3-download-glb').hidden = true;
    buildPieces(currentTheme);
    updateGeneratorPanels();
    syncParamControls();
    syncChrome();
    openDrawerShell();
    renderDrawer();
    startLoop();
  }

  function openTile(tile) {
    if (!drawer) return;
    state.mode = 'tile';
    state.tile = tile;
    var model = window.Proc3DLab.models[tile.id];
    state.yaw = -0.65;
    state.pitch = 0.36;
    state.dist = fit(model);
    state.auto = true;
    var meta = themeMeta(tile.theme);
    setDrawerCommon(tile.name, tile.description, tile.tags, String(meta.label).toUpperCase() + ' MODULE · ' + String(tile.kind || 'module').toUpperCase());
    el('pc3-generator-controls').hidden = true;
    el('pc3-download-glb').hidden = false;
    el('pc3-stats').textContent = tile.id + ' · ' + Math.round((tile.bytes || 0) / 1024) + ' KB GLB · 2-unit modular grid';
    el('pc3-json').textContent = JSON.stringify({ id: tile.id, theme: tile.theme, glb: tile.glbPath, tileSize: window.Proc3DLab.TILE, pivot: 'center', tags: tile.tags }, null, 2);
    syncChrome();
    renderDrawer();
    startLoop();
  }

  function openDrawerShell() {
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    var scrim = el('pc3scrim');
    if (scrim) scrim.hidden = false;
    document.body.classList.add('no-scroll');
  }

  function close() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    var scrim = el('pc3scrim');
    if (scrim) scrim.hidden = true;
    document.body.classList.remove('no-scroll');
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  }

  function randomizeTheme(themeId, openAfter) {
    currentTheme = themeId || currentTheme;
    seeds[currentTheme] = 1 + Math.floor(Math.random() * 999999);
    invalidateTheme(currentTheme);
    useScene(currentTheme);
    drawGeneratorCard(currentTheme);
    if (state.mode === 'generator' || openAfter) {
      if (openAfter) openGenerator(currentTheme);
      else {
        state.dist = fit(sceneModel) * 1.02;
        updateGeneratorPanels();
        renderDrawer();
      }
    }
  }

  function randomize(openAfter) {
    randomizeTheme(currentTheme, openAfter);
  }

  function regenerate() {
    useScene(currentTheme);
    drawGeneratorCard(currentTheme);
    state.dist = fit(sceneModel) * 1.02;
    updateGeneratorPanels();
    renderDrawer();
  }

  function buildParams() {
    var wrap = el('pc3-params');
    if (!wrap) return;
    var defs = [
      ['rooms', 'Rooms', 5, 14, 1, ''],
      ['corridor', 'Corridor width', 1, 3, 1, ''],
      ['pillars', 'Pillars', 0, 100, 1, '%'],
      ['roof', 'Roof edges', 0, 100, 1, '%'],
      ['ornate', 'Ornate floors', 0, 100, 1, '%']
    ];
    wrap.innerHTML = defs.map(function (d) {
      return '<label class="ctl"><span>' + d[1] + ' <b class="mono" id="pc3-' + d[0] + '-val"></b></span><input id="pc3-' + d[0] + '" type="range" min="' + d[2] + '" max="' + d[3] + '" step="' + d[4] + '"></label>';
    }).join('');
    defs.forEach(function (d) {
      var key = d[0];
      el('pc3-' + key).addEventListener('input', function (ev) {
        params[key] = Number(ev.target.value);
        invalidateAll();
        regenerate();
      });
    });
    syncParamControls();
  }

  function copyText(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(msg); });
    } else toast('Clipboard unavailable');
  }

  function download(name, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  function wire() {
    drawer = el('pc3drawer');
    canvas = el('pc3-canvas');
    if (!drawer || !canvas) return;

    el('pc3-close').addEventListener('click', close);
    el('pc3scrim').addEventListener('click', close);
    el('pc3-random').addEventListener('click', function () { randomize(false); });
    el('pc3-quick-random').addEventListener('click', function () { randomize(false); });
    el('pc3-generate').addEventListener('click', regenerate);
    var back = el('pc3-back');
    if (back) back.addEventListener('click', function () { openGenerator(currentTheme); });
    el('pc3-seed-input').addEventListener('change', function (ev) {
      seeds[currentTheme] = Math.max(1, Number(ev.target.value) || seeds[currentTheme]);
      invalidateTheme(currentTheme);
      regenerate();
    });
    el('pc3-copy-json').addEventListener('click', function () {
      copyText(el('pc3-json').textContent, 'JSON copied');
    });
    el('pc3-download-json').addEventListener('click', function () {
      download(currentTheme + '-dungeon-' + seeds[currentTheme] + '.json', new Blob([el('pc3-json').textContent], { type: 'application/json' }));
    });
    el('pc3-download-glb').addEventListener('click', function () {
      if (!state.tile || !state.tile.glb) return;
      var bin = atob(state.tile.glb);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      download(state.tile.id + '.glb', new Blob([bytes], { type: 'model/gltf-binary' }));
    });
    el('pc3-auto').addEventListener('click', function (ev) {
      state.auto = !state.auto;
      ev.currentTarget.classList.toggle('is-on', state.auto);
      ev.currentTarget.setAttribute('aria-pressed', state.auto ? 'true' : 'false');
    });
    el('pc3-reset').addEventListener('click', function () {
      if (state.mode === 'tile') {
        var model = state.tile ? window.Proc3DLab.models[state.tile.id] : null;
        state.yaw = -0.65; state.pitch = 0.36; state.dist = fit(model);
      } else {
        state.yaw = -0.72; state.pitch = 1.02; state.dist = fit(sceneModel) * 1.02;
      }
      renderDrawer();
    });

    var fullBtn = el('pc3-full');
    if (fullBtn) fullBtn.addEventListener('click', function () {
      var preview = drawer.querySelector('.drawer__preview');
      if (!preview) return;
      if (preview.classList.contains('is-fullscreen')) {
        preview.classList.remove('is-fullscreen');
        canvas.width = 720; canvas.height = 405;
      } else {
        preview.classList.add('is-fullscreen');
        canvas.width = Math.max(720, Math.floor(window.innerWidth * devicePixelRatio));
        canvas.height = Math.max(405, Math.floor(window.innerHeight * devicePixelRatio));
      }
      renderDrawer();
    });

    var dragging = false, px = 0, py = 0;
    canvas.addEventListener('pointerdown', function (ev) {
      dragging = true; px = ev.clientX; py = ev.clientY;
      canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener('pointermove', function (ev) {
      if (!dragging) return;
      state.yaw -= (ev.clientX - px) * 0.008;
      state.pitch = Math.max(0.12, Math.min(1.35, state.pitch + (ev.clientY - py) * 0.006));
      px = ev.clientX; py = ev.clientY;
    });
    function stop(ev) {
      dragging = false;
      try { canvas.releasePointerCapture(ev.pointerId); } catch (err) {}
    }
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
    canvas.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      var model = state.mode === 'tile' && state.tile ? window.Proc3DLab.models[state.tile.id] : sceneModel;
      var base = fit(model);
      state.dist = Math.max(base * 0.35, Math.min(base * 2.4, state.dist * (ev.deltaY > 0 ? 1.08 : 0.92)));
    }, { passive: false });

    document.addEventListener('keydown', function (ev) {
      if (!drawer.classList.contains('is-open')) return;
      if (ev.key === 'Escape') {
        var preview = drawer.querySelector('.drawer__preview');
        if (preview && preview.classList.contains('is-fullscreen')) {
          preview.classList.remove('is-fullscreen');
          canvas.width = 720; canvas.height = 405;
          renderDrawer();
        } else close();
      }
    });
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    params = window.Proc3DLab.paramsIn(window.Proc3DLab.defaults());
    wire();
    window.Proc3DLab.load().then(function () {
      themes = window.Proc3DLab.themes();
      if (!themes.length) {
        themes = [{ id: 'temple', label: 'Temple', color: '#e7c37d', tiles: window.Proc3DLab.tiles() }];
      }
      currentTheme = themes[0].id;
      useScene(currentTheme);
      buildGrid();
      buildParams();
      updateCounts();
    });
  }

  function setActive(on) {
    if (on) mount();
    else close();
  }

  window.Proc3DUI = {
    mount: mount,
    setActive: setActive,
    regenerate: regenerate,
    randomize: randomize,
    count: function () {
      var pack = window.TEMPLE3D_MANIFEST || {};
      return themes.length || (pack.stats && pack.stats.themes) || (pack.themes || []).length || 1;
    }
  };
})();
