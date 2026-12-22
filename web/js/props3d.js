/* ASSET BOOK · 3D props tab (GLB cards + orbit drawer) */
(function () {
  'use strict';

  var THEMES = [
    { key: 'nature', label: 'Nature', color: '#7fbf7a', blurb: 'Foliage, rocks and forest detail.' },
    { key: 'medieval', label: 'Medieval', color: '#d8a35f', blurb: 'Camp props, storage and tavern dressing.' },
    { key: 'town', label: 'Town', color: '#9fc6e8', blurb: 'Streets, housing and quiet roadside clutter.' }
  ];
  var DARK_PREVIEWS = ['dead-tree', 'tree', 'bush', 'cactus', 'fern', 'flowers'];

  var el = function (id) { return document.getElementById(id); };
  var manifest = null;
  var models = {};
  var mounted = false;
  var drawer = null, canvas = null;
  var state = { active: null, yaw: -0.6, pitch: 0.3, dist: 0, auto: true };
  var timer = null;

  function accent(theme) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].key === theme) return THEMES[i].color;
    return '#e7c37d';
  }

  function loadProps() {
    if (manifest) return Promise.resolve(manifest);
    manifest = (window.PROP3D_MANIFEST && window.PROP3D_MANIFEST.props) || [];
    return Promise.all(manifest.map(function (p) {
      if (models[p.id]) return Promise.resolve();
      return window.GLB.fromBase64(p.glb).then(function (m) { models[p.id] = m; }).catch(function () { models[p.id] = null; });
    })).then(function () { return manifest; });
  }

  function fitDist(model) { return model.radius * 3.1; }

  function drawPreview(cardCanvas, prop) {
    var m = models[prop.id];
    if (!m) return;
    cardCanvas.width = 320;
    cardCanvas.height = 180;
    var darkPreview = DARK_PREVIEWS.indexOf(prop.id) !== -1;
    window.GLB.render(cardCanvas, m, {
      yaw: prop.id === 'dead-tree' ? -0.28 : -0.62,
      pitch: darkPreview ? 0.22 : 0.3,
      dist: fitDist(m) * (darkPreview ? 1.12 : 1),
      darkPreview: darkPreview
    });
  }

  function card(prop) {
    var art = document.createElement('article');
    art.className = 'card prop-card';
    art.tabIndex = 0;
    art.setAttribute('role', 'button');
    art.setAttribute('aria-label', 'Open ' + prop.name);
    art.innerHTML =
      '<div class="card__stage"><canvas width="320" height="180" aria-hidden="true"></canvas>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:' + accent(prop.theme) + '"><i class="dot" style="--c:' + accent(prop.theme) + '"></i>' + prop.theme.toUpperCase() + '</span><span class="badge badge--dur">GLB</span></div>' +
      '</div>' +
      '<div class="card__body"><h3 class="card__name">' + prop.name + '</h3><p class="card__id">' + prop.id + '</p>' +
      '<p class="card__tags">' + prop.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</p></div>';

    drawPreview(art.querySelector('canvas'), prop);
    art.addEventListener('click', function () { openDrawer(prop); });
    art.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openDrawer(prop); }
    });
    return art;
  }

  function buildGrid() {
    var grid = el('props-grid');
    if (!grid || !manifest) return;
    grid.innerHTML = '';

    THEMES.forEach(function (theme) {
      var list = manifest.filter(function (p) { return p.theme === theme.key; });
      if (!list.length) return;

      var head = document.createElement('div');
      head.className = 'theme-head';
      head.innerHTML = '<span class="theme-head__dot" style="--c:' + theme.color + '"></span>' +
        '<h3>' + theme.label + '</h3><span class="theme-head__count">' + list.length + '</span>' +
        '<p>' + theme.blurb + '</p>';
      grid.appendChild(head);

      var row = document.createElement('div');
      row.className = 'props-row';
      list.forEach(function (p) { row.appendChild(card(p)); });
      grid.appendChild(row);
    });
  }

  function renderFrame() {
    if (!state.active || !canvas) return;
    var m = models[state.active.id];
    if (!m) return;
    window.GLB.render(canvas, m, { yaw: state.yaw, pitch: state.pitch, dist: state.dist });
  }

  function loop() {
    if (!state.active) return;
    if (state.auto) state.yaw += 0.012;
    renderFrame();
  }

  function openDrawer(prop) {
    if (!drawer) return;
    state.active = prop;
    state.yaw = -0.6;
    state.pitch = 0.3;
    var m = models[prop.id];
    state.dist = m ? fitDist(m) : 4;

    el('p-name').textContent = prop.name;
    el('p-slug').textContent = prop.id;
    el('p-desc').textContent = prop.description || '';
    el('p-theme').textContent = prop.theme.toUpperCase();
    el('p-theme').style.setProperty('--c', accent(prop.theme));
    var tags = el('p-tags');
    tags.innerHTML = (prop.tags || []).map(function (t) { return '<span>' + t + '</span>'; }).join('');
    var pathEl = el('p-path');
    if (pathEl) pathEl.textContent = prop.glbPath || '';
    var pal = el('p-palette');
    pal.innerHTML = Object.keys(prop.colors || {}).map(function (k) {
      return '<i class="chip" style="--c:' + prop.colors[k] + '" title="' + k + ' ' + prop.colors[k] + '"></i>';
    }).join('');

    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    el('pscrim').hidden = false;
    document.body.classList.add('no-scroll');
    renderFrame();
    if (!timer) timer = setInterval(loop, 33);
  }

  function step(dir) {
    var list = manifest || [];
    var idx = list.indexOf(state.active);
    if (idx < 0 || !list.length) return;
    openDrawer(list[(idx + dir + list.length) % list.length]);
  }

  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    var s = el('pscrim');
    if (s) s.hidden = true;
    document.body.classList.remove('no-scroll');
    state.active = null;
    if (timer) { clearInterval(timer); timer = null; }
  }

  function wire() {
    drawer = el('pdrawer');
    canvas = el('p-canvas');
    if (!drawer || !canvas) return;

    el('p-close').addEventListener('click', closeDrawer);
    el('p-prev').addEventListener('click', function () { step(-1); });
    el('p-next').addEventListener('click', function () { step(1); });
    document.addEventListener('keydown', function (e) {
      if (!drawer.classList.contains('is-open')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    });
    el('pscrim').addEventListener('click', closeDrawer);

    var autoBtn = el('p-auto');
    autoBtn.addEventListener('click', function () {
      state.auto = !state.auto;
      autoBtn.classList.toggle('is-on', state.auto);
      autoBtn.setAttribute('aria-pressed', state.auto ? 'true' : 'false');
    });

    el('p-reset').addEventListener('click', function () {
      var m = state.active ? models[state.active.id] : null;
      state.yaw = -0.6; state.pitch = 0.3; state.dist = m ? fitDist(m) : 4;
      renderFrame();
    });

    var dlBtn = el('p-dl');
    if (dlBtn) dlBtn.addEventListener('click', function () {
      var prop = state.active;
      if (!prop || !prop.glb) return;
      var bin = atob(prop.glb);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var blob = new Blob([bytes], { type: 'model/gltf-binary' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = prop.id + '.glb';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    });

    var fullBtn = el('p-full');
    fullBtn.addEventListener('click', function () {
      var prev = document.querySelector('#pdrawer .drawer__preview');
      if (prev.classList.contains('is-fullscreen')) {
        prev.classList.remove('is-fullscreen');
        canvas.width = 800; canvas.height = 450;
        renderFrame();
      } else {
        prev.classList.add('is-fullscreen');
        canvas.width = 1280; canvas.height = 720;
        renderFrame();
      }
    });

    var dragging = false, dx = 0, dy = 0;
    canvas.addEventListener('pointerdown', function (ev) {
      dragging = true; dx = ev.clientX; dy = ev.clientY;
      canvas.setPointerCapture(ev.pointerId);
    });
    canvas.addEventListener('pointermove', function (ev) {
      if (!dragging) return;
      state.yaw -= (ev.clientX - dx) * 0.01;
      state.pitch = Math.max(-0.15, Math.min(1.2, state.pitch + (ev.clientY - dy) * 0.006));
      dx = ev.clientX; dy = ev.clientY;
    });
    var stop = function (ev) { dragging = false; try { canvas.releasePointerCapture(ev.pointerId); } catch (e) {} };
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
    canvas.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      var m = state.active ? models[state.active.id] : null;
      var base = m ? fitDist(m) : 4;
      state.dist = Math.max(base * 0.45, Math.min(base * 2.2, state.dist * (ev.deltaY > 0 ? 1.08 : 0.92)));
    }, { passive: false });

    document.addEventListener('keydown', function (ev) {
      if (!state.active) return;
      if (ev.key === 'Escape') {
        var prev = document.querySelector('#pdrawer .drawer__preview');
        if (prev && prev.classList.contains('is-fullscreen')) {
          prev.classList.remove('is-fullscreen');
          canvas.width = 800; canvas.height = 450;
          renderFrame();
          return;
        }
        closeDrawer();
      }
    });
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    loadProps().then(function () {
      buildGrid();
      var count = el('nav-3d-count');
      if (count) count.textContent = String((manifest || []).length);
      var rail = el('props-count');
      if (rail) rail.textContent = (manifest || []).length + ' props';
    });
    wire();
  }

  function setActive(on) {
    if (on) mount();
    else closeDrawer();
  }

  window.PropsLab = { mount: mount, setActive: setActive, open: openDrawer };
})();
