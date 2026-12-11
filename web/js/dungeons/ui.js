/* ASSET BOOK · Level Design tab UI — dungeons + biomes */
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
  function entries(kind) {
    if (kind === 'biome') return (window.BiomeLab ? window.BiomeLab.themes : []).map(function (theme) {
      return Object.assign({ kind: 'biome' }, theme);
    });
    return (window.DungeonLab ? window.DungeonLab.themes : []).map(function (theme) {
      return Object.assign({ kind: 'dungeon' }, theme);
    });
  }
  function allEntries() { return entries('dungeon').concat(entries('biome')); }
  function seedFor(entry) {
    if (seeds[entry.id] === undefined) seeds[entry.id] = entry.seed;
    return seeds[entry.id];
  }
  function paramsFor(entry) {
    if (!params[entry.id]) {
      params[entry.id] = entry.kind === 'biome'
        ? { size: 256, poi: 7, pathWidth: 2 }
        : { rooms: 10, corridor: 1 };
    }
    return params[entry.id];
  }

  function renderTo(cv, entry, w, h) {
    cv.width = w;
    cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    try {
      if (entry.kind === 'biome') return window.BiomeLab.render(ctx, w, h, entry.id, seedFor(entry), paramsFor(entry));
      return window.DungeonLab.render(ctx, w, h, entry.id, seedFor(entry), paramsFor(entry));
    } catch (err) {
      ctx.fillStyle = '#e05a4a';
      ctx.font = '12px monospace';
      ctx.fillText('render error: ' + err.message, 12, 22);
      return null;
    }
  }

  function card(entry) {
    var art = document.createElement('article');
    art.className = 'card algo-card dungeon-card level-card';
    art.tabIndex = 0;
    art.setAttribute('role', 'button');
    art.setAttribute('aria-label', 'Open ' + entry.name);
    var badge = entry.kind === 'biome' ? 'BIOME' : 'DONJON 2D';
    art.innerHTML =
      '<div class="card__stage"><canvas width="320" height="180" aria-hidden="true"></canvas>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:' + entry.color + '"><i class="dot" style="--c:' + entry.color + '"></i>' + badge + '</span><span class="badge badge--dur">tilemap</span></div>' +
      '</div>' +
      '<div class="card__body"><div class="card__text"><h3 class="card__name">' + esc(entry.name) + '</h3><p class="card__id">' + esc(entry.id) + '</p>' +
      '<p class="card__tags">' + entry.tags.map(function (tag) { return '<span>' + esc(tag) + '</span>'; }).join('') + '</p></div></div>';
    var cv = art.querySelector('canvas');
    cards[entry.id] = cv;
    renderTo(cv, entry, 320, 180);
    art.addEventListener('click', function () { open(entry); });
    art.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(entry); }
    });
    return art;
  }

  function addGroup(grid, label, note, list, color) {
    if (!list.length) return;
    var head = document.createElement('div');
    head.className = 'theme-head';
    head.innerHTML = '<span class="theme-head__dot" style="--c:' + color + '"></span><h3>' + esc(label) + '</h3><span class="theme-head__count">' + list.length + '</span><p>' + esc(note) + '</p>';
    grid.appendChild(head);
    var row = document.createElement('div');
    row.className = 'dungeons-row';
    list.forEach(function (entry) { row.appendChild(card(entry)); });
    grid.appendChild(row);
  }

  function buildGrid() {
    var grid = el('dungeons-grid');
    if (!grid) return;
    grid.innerHTML = '';
    Object.keys(cards).forEach(function (id) { delete cards[id]; });
    var dungeons = entries('dungeon');
    var biomes = entries('biome');
    addGroup(grid, 'Donjon 2D', 'Square tile sprites · entrance, boss and treasure guaranteed', dungeons, '#c99bff');
    addGroup(grid, 'Biomes', 'Full-map Perlin terrain · Voronoi zones · points of interest connected by paths', biomes, '#8dd97a');
    var count = el('dungeons-count');
    if (count) count.textContent = dungeons.length + ' dungeon themes · ' + biomes.length + ' biome maps · seeded tilemaps';
    var rail = el('nav-dungeons-count');
    if (rail) rail.textContent = String(dungeons.length + biomes.length);
  }

  function slider(label, key, min, max, step) {
    var v = paramsFor(active)[key];
    return '<label class="ctl dungeon-ctl"><span>' + label + ' <b data-dg-val="' + key + '">' + v + '</b></span>' +
      '<input type="range" data-dg-param="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '"></label>';
  }

  function buildParams() {
    var host = el('dg-params');
    if (!host || !active) return;
    var body;
    if (active.kind === 'biome') {
      body = slider('Map size', 'size', 96, 384, 32) +
        slider('Points of interest', 'poi', 4, 12, 1) +
        slider('Path width', 'pathWidth', 1, 3, 1);
    } else {
      body = slider('Rooms', 'rooms', 6, 16, 1) +
        slider('Corridor width', 'corridor', 1, 3, 1);
    }
    host.innerHTML = '<div class="controls dungeon-controls">' + body + '</div>';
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

  function compactJSON(value, level) {
    var pad = new Array((level || 0) + 1).join('  ');
    var childPad = new Array((level || 0) + 2).join('  ');
    if (Array.isArray(value)) {
      var numeric = value.every(function (v) { return typeof v === 'number'; });
      if (numeric && value.length > 24) {
        var lines = [];
        for (var i = 0; i < value.length; i += 32) lines.push(childPad + value.slice(i, i + 32).join(', '));
        return '[\n' + lines.join(',\n') + '\n' + pad + ']';
      }
      return '[\n' + value.map(function (v) { return childPad + compactJSON(v, (level || 0) + 1); }).join(',\n') + '\n' + pad + ']';
    }
    if (value && typeof value === 'object') {
      var keys = Object.keys(value);
      return '{\n' + keys.map(function (key) {
        return childPad + JSON.stringify(key) + ': ' + compactJSON(value[key], (level || 0) + 1);
      }).join(',\n') + '\n' + pad + '}';
    }
    return JSON.stringify(value);
  }

  function jsonText() {
    if (!activeMap || !active) return '';
    var lab = active.kind === 'biome' ? window.BiomeLab : window.DungeonLab;
    return compactJSON(lab.serialize(activeMap), 0);
  }
  function snippet() {
    if (!active) return '';
    var p = paramsFor(active);
    if (active.kind === 'biome') {
      return '// Biome preset: ' + active.id + ' — full-map square tiles\n' +
        'const biome = BiomeLab.generate(\n' +
        '  ' + JSON.stringify(active.id) + ',\n' +
        '  ' + seedFor(active) + ',\n' +
        '  { size: ' + p.size + ', poi: ' + p.poi + ', pathWidth: ' + p.pathWidth + ' }\n' +
        ');\n\n' +
        '// biome.tiles[y * width + x] uses biome.legend:\n' +
        '// 0 water · 1 grass · 2 dirt · 3 path · 4 vegetation · 5 stone\n' +
        '// 6 sand · 7 snow · 8 mud · 9 poi · 10 ice · 11 clay\n' +
        '// biome.pois lists connected points of interest; biome.zones is the Voronoi zone index.\n' +
        '// Copy web/js/biomes/biomes.js plus js/algos/core.js for generation.';
    }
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

  function updateLegend() {
    var host = el('dg-legend');
    if (!host || !active) return;
    if (active.kind === 'biome') {
      host.innerHTML =
        '<span><b class="legend-icon legend-icon--entrance">●</b> point of interest</span>' +
        '<span><b class="legend-icon legend-icon--treasure">═</b> connecting path</span>' +
        '<span><b class="legend-icon legend-icon--boss">◧</b> Voronoi zone</span>';
    } else {
      host.innerHTML =
        '<span><b class="legend-icon legend-icon--entrance">↑</b> entrance door</span>' +
        '<span><b class="legend-icon legend-icon--boss">☠</b> boss room</span>' +
        '<span><b class="legend-icon legend-icon--treasure">▣</b> treasure room</span>';
    }
  }

  function draw() {
    if (!active || !canvas) return;
    activeMap = renderTo(canvas, active, 960, 540);
    var stats = el('dg-stats');
    if (stats && activeMap) {
      if (active.kind === 'biome') {
        stats.textContent = activeMap.width + '×' + activeMap.height + ' · ' + activeMap.pois.length + ' POI · ' + activeMap.pathCells + ' path cells · seed ' + seedFor(active);
      } else {
        var treasures = activeMap.rooms.filter(function (r) { return r.type === 'treasure'; }).length;
        stats.textContent = activeMap.cols + '×' + activeMap.rows + ' · ' + activeMap.rooms.length + ' rooms · ' + treasures + ' treasure · seed ' + seedFor(active);
      }
    }
    var seedInput = el('dg-seed-input');
    if (seedInput) seedInput.value = seedFor(active);
    updateCode();
  }

  function refreshCard() {
    var cv = cards[active.id];
    if (cv) renderTo(cv, active, 320, 180);
  }

  function open(entry) {
    if (!drawer) return;
    active = entry;
    var kind = el('dg-kind');
    if (kind) kind.textContent = entry.kind === 'biome' ? 'BIOME · LEVEL DESIGN' : 'DONJON 2D · LEVEL DESIGN';
    el('dg-name').textContent = entry.name;
    el('dg-id').textContent = entry.id;
    el('dg-desc').textContent = entry.description;
    el('dg-tags').innerHTML = entry.tags.map(function (tag) { return '<span>' + esc(tag) + '</span>'; }).join('');
    buildParams();
    updateLegend();
    var path = el('dg-path');
    if (path) path.textContent = entry.kind === 'biome' ? 'web/js/biomes/biomes.js' : 'web/js/dungeons/dungeons.js';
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
    if (!active) return;
    var list = allEntries();
    var idx = list.findIndex(function (entry) { return entry.id === active.id; });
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

  window.LevelDesignUI = {
    mount: mount,
    setActive: setActive,
    open: open,
    count: function () { return allEntries().length; }
  };
  window.DungeonsLabUI = window.LevelDesignUI;
})();
