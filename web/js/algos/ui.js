/* ASSET BOOK · Algorithms tab UI */
(function () {
  'use strict';

  var el = function (id) { return document.getElementById(id); };
  var mounted = false;
  var drawer = null, canvas = null;
  var active = null;
  var seed = 1337;
  var seeds = {};
  var values = {};
  var cards = {};
  var views = {};
  var timer = null;

  function defaults(type) {
    if (!values[type.id]) {
      var v = {};
      (type.params || []).forEach(function (p) { v[p.key] = p.value; });
      values[type.id] = v;
    }
    return values[type.id];
  }

  function viewFor(type) {
    if (!views[type.id]) views[type.id] = { yaw: 0.7, pitch: 0.5, zoom: 1 };
    return views[type.id];
  }

  function seedFor(type) {
    if (seeds[type.id] === undefined) seeds[type.id] = 1337;
    return seeds[type.id];
  }

  function renderTo(cv, type, w, h, useSeed) {
    cv.width = w;
    cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    try { type.render(ctx, w, h, defaults(type), useSeed === undefined ? seedFor(type) : useSeed, viewFor(type)); }
    catch (err) {
      ctx.fillStyle = '#e05a4a';
      ctx.font = '12px monospace';
      ctx.fillText('render error: ' + err.message, 12, 22);
    }
  }

  function card(type) {
    var art = document.createElement('article');
    art.className = 'card algo-card';
    art.tabIndex = 0;
    art.setAttribute('role', 'button');
    art.setAttribute('aria-label', 'Open ' + type.name);
    art.innerHTML =
      '<div class="card__stage"><canvas width="320" height="180" aria-hidden="true"></canvas>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:#9db8ff"><i class="dot" style="--c:#9db8ff"></i>' + type.badge + '</span><span class="badge badge--dur">' + type.kind + '</span></div>' +
      '</div>' +
      '<div class="card__body"><div class="card__text"><h3 class="card__name">' + type.name + '</h3><p class="card__id">' + type.id + '</p>' +
      '<p class="card__tags">' + type.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</p></div></div>';
    var cv = art.querySelector('canvas');
    cards[type.id] = cv;
    renderTo(cv, type, 320, 180);
    art.addEventListener('click', function () { open(type); });
    art.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(type); }
    });
    return art;
  }

  function buildGrid() {
    var grid = el('algo-grid');
    if (!grid) return;
    grid.innerHTML = '';
    (window.ALGO ? window.ALGO.types : []).forEach(function (type) { grid.appendChild(card(type)); });
    var count = el('algo-count');
    if (count) count.textContent = (window.ALGO ? window.ALGO.types.length : 0) + ' algorithms';
    var rail = el('nav-algo-count');
    if (rail) rail.textContent = String(window.ALGO ? window.ALGO.types.length : 0);
  }

  function paramsUI(type) {
    var box = el('a-params');
    box.innerHTML = '';
    var v = defaults(type);
    (type.params || []).forEach(function (p) {
      var row = document.createElement('label');
      row.className = 'ctl';
      row.innerHTML = '<span><span>' + p.label + '</span> <b data-for="' + p.key + '">' + v[p.key] + '</b></span>' +
        '<input type="range" min="' + p.min + '" max="' + p.max + '" step="' + p.step + '" value="' + v[p.key] + '">';
      var input = row.querySelector('input');
      var out = row.querySelector('b');
      input.addEventListener('input', function () {
        v[p.key] = Number(input.value);
        out.textContent = input.value;
        schedule();
      });
      box.appendChild(row);
    });
    if (!(type.params || []).length) box.innerHTML = '<p class="mono dim">No parameters — reroll the seed.</p>';
  }

  function schedule(ms) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { timer = null; draw(); }, ms === undefined ? 70 : ms);
  }

  function draw() {
    if (!active || !canvas) return;
    renderTo(canvas, active, 800, 450);
    var meta = el('a-seed');
    if (meta) meta.textContent = 'seed ' + seed;
  }

  function open(type) {
    if (!drawer) return;
    active = type;
    seed = seedFor(type);
    var seedField = el('a-seed-input');
    if (seedField) seedField.value = seed;
    el('a-name').textContent = type.name;
    el('a-id').textContent = type.id;
    el('a-desc').textContent = type.description;
    el('a-tags').innerHTML = type.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('');
    var openLink = el('a-open');
    var dlLink = el('a-dl');
    if (openLink && type.file) openLink.href = type.file;
    if (dlLink && type.file) dlLink.href = type.file;
    var hint = el('a-hint');
    if (hint) hint.textContent = type.orbit ? 'Drag to orbit · scroll to zoom · sliders regenerate live' : 'Sliders regenerate live · seed drives every layout';
    canvas.classList.toggle('is-orbit', !!type.orbit);
    paramsUI(type);
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    el('ascrim').hidden = false;
    document.body.classList.add('no-scroll');
    draw();
  }

  function step(dir) {
    var list = window.ALGO ? window.ALGO.types : [];
    var idx = list.indexOf(active);
    if (idx < 0 || !list.length) return;
    open(list[(idx + dir + list.length) % list.length]);
  }

  function close() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    el('ascrim').hidden = true;
    document.body.classList.remove('no-scroll');
    active = null;
  }

  function reroll() {
    if (!active) return;
    seed = Math.floor(Math.random() * 1e6);
    seeds[active.id] = seed;
    var input = el('a-seed-input');
    if (input) input.value = seed;
    draw();
    var cv = cards[active.id];
    if (cv) renderTo(cv, active, 320, 180);
  }

  function wire() {
    drawer = el('adrawer');
    canvas = el('a-canvas');
    if (!drawer || !canvas) return;

    el('a-close').addEventListener('click', close);
    el('a-prev').addEventListener('click', function () { step(-1); });
    el('a-next').addEventListener('click', function () { step(1); });
    document.addEventListener('keydown', function (e) {
      if (!drawer.classList.contains('is-open')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    });
    el('ascrim').addEventListener('click', close);
    el('a-reroll').addEventListener('click', reroll);
    var quickReroll = el('a-quick-reroll');
    if (quickReroll) quickReroll.addEventListener('click', reroll);
    el('a-reset').addEventListener('click', function () {
      if (!active) return;
      var v = values[active.id];
      (active.params || []).forEach(function (p) { v[p.key] = p.value; });
      if (active.orbit) { var vw = viewFor(active); vw.yaw = 0.7; vw.pitch = 0.5; vw.zoom = 1; }
      paramsUI(active);
      draw();
    });
    var seedInput = el('a-seed-input');
    if (seedInput) seedInput.addEventListener('change', function () {
      if (!active) return;
      seed = Number(seedInput.value) || 1337;
      seeds[active.id] = seed;
      draw();
      var cv = cards[active.id];
      if (cv) renderTo(cv, active, 320, 180);
    });

    var full = el('a-full');
    if (full) full.addEventListener('click', function () {
      var prev = document.querySelector('#adrawer .drawer__preview');
      if (prev.classList.contains('is-fullscreen')) {
        prev.classList.remove('is-fullscreen');
        renderTo(canvas, active, 800, 450);
      } else {
        prev.classList.add('is-fullscreen');
        renderTo(canvas, active, 1280, 720);
      }
    });

    var dragging = false, lx = 0, ly = 0;
    canvas.addEventListener('pointerdown', function (ev) {
      if (!active || !active.orbit) return;
      dragging = true; lx = ev.clientX; ly = ev.clientY;
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    canvas.addEventListener('pointermove', function (ev) {
      if (!dragging || !active || !active.orbit) return;
      var vw = viewFor(active);
      vw.yaw -= (ev.clientX - lx) * 0.012;
      vw.pitch = Math.max(0.08, Math.min(1.35, vw.pitch + (ev.clientY - ly) * 0.008));
      lx = ev.clientX; ly = ev.clientY;
      schedule(16);
    });
    var stopDrag = function (ev) {
      dragging = false;
      try { canvas.releasePointerCapture(ev.pointerId); } catch (e) {}
    };
    canvas.addEventListener('pointerup', stopDrag);
    canvas.addEventListener('pointercancel', stopDrag);
    canvas.addEventListener('wheel', function (ev) {
      if (!active || !active.orbit) return;
      ev.preventDefault();
      var vw = viewFor(active);
      vw.zoom = Math.max(0.5, Math.min(2.6, vw.zoom * (ev.deltaY > 0 ? 0.92 : 1.08)));
      schedule(16);
    }, { passive: false });

    document.addEventListener('keydown', function (ev) {
      if (!active) return;
      if (ev.key === 'Escape') {
        var prev = document.querySelector('#adrawer .drawer__preview');
        if (prev && prev.classList.contains('is-fullscreen')) {
          prev.classList.remove('is-fullscreen');
          renderTo(canvas, active, 800, 450);
          return;
        }
        close();
      }
    });
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    buildGrid();
    wire();
  }

  function setActive(on) {
    if (on) mount();
    else close();
  }

  window.AlgoLab = { mount: mount, setActive: setActive, open: open };
})();
