/* ASSET BOOK · Dungeons tab UI */
(function () {
  'use strict';

  var el = function (id) { return document.getElementById(id); };
  var mounted = false;
  var drawer = null;
  var canvas = null;
  var active = null;
  var activeMap = null;
  var seeds = {};
  var params = {};
  var cards = {};

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function seedFor(theme) {
    if (seeds[theme.id] === undefined) seeds[theme.id] = theme.seed;
    return seeds[theme.id];
  }
  function paramsFor(theme) {
    if (!params[theme.id]) params[theme.id] = { rooms: 10, corridor: 1 };
    return params[theme.id];
  }
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function renderTo(cv, theme, w, h) {
    cv.width = w;
    cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    try {
      return window.DungeonLab.render(ctx, w, h, theme.id, seedFor(theme), paramsFor(theme));
    } catch (err) {
      ctx.fillStyle = '#e05a4a';
      ctx.font = '12px monospace';
      ctx.fillText('render error: ' + err.message, 12, 22);
      return null;
    }
  }

  function card(theme) {
    var art = document.createElement('article');
    art.className = 'card algo-card dungeon-card';
    art.tabIndex = 0;
    art.setAttribute('role', 'button');
    art.setAttribute('aria-label', 'Open ' + theme.name);
    art.innerHTML =
      '<div class="card__stage"><canvas width="320" height="180" aria-hidden="true"></canvas>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:' + theme.color + '"><i class="dot" style="--c:' + theme.color + '"></i>DONJON 2D</span><span class="badge badge--dur">tilemap</span></div>' +
      '</div>' +
      '<div class="card__body"><div class="card__text"><h3 class="card__name">' + esc(theme.name) + '</h3><p class="card__id">' + esc(theme.id) + '</p>' +
      '<p class="card__tags">' + theme.tags.map(function (tag) { return '<span>' + esc(tag) + '</span>'; }).join('') + '</p></div></div>';
    var cv = art.querySelector('canvas');
    cards[theme.id] = cv;
    renderTo(cv, theme, 320, 180);
    art.addEventListener('click', function () { open(theme); });
    art.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(theme); }
    });
    return art;
  }

  function buildGrid() {
    var grid = el('dungeons-grid');
    if (!grid || !window.DungeonLab) return;
    grid.innerHTML = '';
    var head = document.createElement('div');
    head.className = 'theme-head';
    head.innerHTML = '<span class="theme-head__dot" style="--c:#c99bff"></span><h3>Donjon 2D</h3><span class="theme-head__count">' + window.DungeonLab.themes.length + '</span><p>Square tile sprites · entrance, boss and treasure guaranteed</p>';
    grid.appendChild(head);
    var row = document.createElement('div');
    row.className = 'dungeons-row';
    window.DungeonLab.themes.forEach(function (theme) { row.appendChild(card(theme)); });
    grid.appendChild(row);
    var count = el('dungeons-count');
    if (count) count.textContent = window.DungeonLab.themes.length + ' dungeon themes · 2D tilemaps · seeded layouts';
    var rail = el('nav-dungeons-count');
    if (rail) rail.textContent = String(window.DungeonLab.themes.length);
  }

  function slider(label, key, min, max) {
    var v = paramsFor(active)[key];
    return '<label class="ctl dungeon-ctl"><span>' + label + ' <b data-dg-val="' + key + '">' + v + '</b></span>' +
      '<input type="range" data-dg-param="' + key + '" min="' + min + '" max="' + max + '" step="1" value="' + v + '"></label>';
  }

  function buildParams() {
    var host = el('dg-params');
    if (!host || !active) return;
    host.innerHTML = '<div class="controls dungeon-controls">' +
      slider('Rooms', 'rooms', 6, 16) +
      slider('Corridor width', 'corridor', 1, 3) +
      '</div>';
    host.querySelectorAll('input').forEach(function (input) {
      input.addEventListener('input', function () {
        paramsFor(active)[input.dataset.dgParam] = Number(input.value);
        var out = host.querySelector('[data-dg-val="' + input.dataset.dgParam + '"]');
        if (out) out.textContent = input.value;
        draw();
        refreshCard();
      });
    });
  }

  function jsonText() {
    return activeMap ? JSON.stringify(window.DungeonLab.serialize(activeMap), null, 2) : '';
  }
  function snippet() {
    if (!active) return '';
    var p = paramsFor(active);
    return '// Dungeon preset: ' + active.id + ' — square Canvas tiles, no dependency\n' +
      'const dungeon = DungeonLab.generate(\n' +
      '  ' + JSON.stringify(active.id) + ',\n' +
      '  ' + seedFor(active) + ',\n' +
      '  { rooms: ' + p.rooms + ', corridor: ' + p.corridor + ' }\n' +
      ');\n\n' +
      '// dungeon.tiles[y][x] uses dungeon.legend:\n' +
      '// 0 void · 1 floor · 2 corridor · 3 door · 4 entrance · 5 boss · 6 treasure · 7 wall\n' +
      '// Copy web/js/dungeons/dungeons.js plus the existing algorithm dependencies\n' +
      '// (js/algos/core.js, js/algos/dungeon.js and voxel texture bootstrapping).';
  }
  function updateCode() {
    var json = el('dg-json');
    if (json) json.textContent = jsonText();
    var code = el('dg-code');
    if (code) code.textContent = snippet();
  }

  function draw() {
    if (!active || !canvas) return;
    activeMap = renderTo(canvas, active, 960, 540);
    var stats = el('dg-stats');
    if (stats && activeMap) {
      var treasures = activeMap.rooms.filter(function (r) { return r.type === 'treasure'; }).length;
      stats.textContent = activeMap.cols + '×' + activeMap.rows + ' · ' + activeMap.rooms.length + ' rooms · ' + treasures + ' treasure · seed ' + seedFor(active);
    }
    var seedInput = el('dg-seed-input');
    if (seedInput) seedInput.value = seedFor(active);
    updateCode();
  }

  function refreshCard() {
    var cv = cards[active.id];
    if (cv) renderTo(cv, active, 320, 180);
  }

  function open(theme) {
    if (!drawer) return;
    active = theme;
    el('dg-name').textContent = theme.name;
    el('dg-id').textContent = theme.id;
    el('dg-desc').textContent = theme.description;
    el('dg-tags').innerHTML = theme.tags.map(function (tag) { return '<span>' + esc(tag) + '</span>'; }).join('');
    buildParams();
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    el('dgscrim').hidden = false;
    document.body.classList.add('no-scroll');
    draw();
  }

  function close() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    el('dgscrim').hidden = true;
    document.body.classList.remove('no-scroll');
    active = null;
    activeMap = null;
  }

  function step(dir) {
    if (!active || !window.DungeonLab) return;
    var list = window.DungeonLab.themes;
    var idx = list.findIndex(function (theme) { return theme.id === active.id; });
    if (idx < 0) return;
    open(list[(idx + dir + list.length) % list.length]);
  }

  function reroll() {
    if (!active) return;
    seeds[active.id] = Math.floor(Math.random() * 1000000);
    draw();
    refreshCard();
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text);
  }

  function downloadJSON() {
    if (!active || !activeMap) return;
    var blob = new Blob([jsonText()], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = active.id + '-seed-' + seedFor(active) + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 50);
  }

  function wire() {
    drawer = el('dgdrawer');
    canvas = el('dg-canvas');
    if (!drawer || !canvas) return;
    el('dg-close').addEventListener('click', close);
    el('dgscrim').addEventListener('click', close);
    el('dg-prev').addEventListener('click', function () { step(-1); });
    el('dg-next').addEventListener('click', function () { step(1); });
    el('dg-reroll').addEventListener('click', reroll);
    el('dg-copy-json').addEventListener('click', function () { copyText(jsonText()); });
    el('dg-copy-code').addEventListener('click', function () { copyText(el('dg-code').textContent); });
    el('dg-download').addEventListener('click', downloadJSON);
    el('dg-full').addEventListener('click', function () {
      var prev = drawer.querySelector('.drawer__preview');
      if (prev) prev.classList.toggle('is-fullscreen');
    });
    var seedInput = el('dg-seed-input');
    if (seedInput) seedInput.addEventListener('change', function () {
      if (!active) return;
      seeds[active.id] = Number(seedInput.value) || active.seed;
      draw();
      refreshCard();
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
    if (on) mount();
    else close();
  }

  window.DungeonsLabUI = {
    mount: mount,
    setActive: setActive,
    open: open,
    count: function () { return window.DungeonLab ? window.DungeonLab.themes.length : 0; }
  };
})();
