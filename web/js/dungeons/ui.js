/* ASSET BOOK · Level Design tab UI — dungeons + biomes */
(function () {
  'use strict';

  var el = function (id) { return document.getElementById(id); };
  var mounted = false;
  var drawer = null;
  var canvas = null;
  var canvas3d = null;
  var active = null;
  var activeMap = null;
  var seeds = {};
  var params = {};
  var cards = {};
  var composer = null;
  var viewMode = '2d';
  try { if (localStorage.getItem('assetbook:leveldesign-mode') === '3d') viewMode = '3d'; } catch (e) {}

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
  function examples() {
    return [['dungeon', window.DungeonLab], ['biome', window.BiomeLab]].flatMap(function (pair) {
      return pair[1] ? pair[1].examples.map(function (entry) {
        return Object.assign({ kind: pair[0], example: true }, entry);
      }) : [];
    });
  }
  function allEntries() { return examples().concat(entries('dungeon'), entries('biome')); }
  function seedFor(entry) {
    if (seeds[entry.id] === undefined) seeds[entry.id] = entry.seed;
    return seeds[entry.id];
  }
  function paramsFor(entry) {
    if (entry.example) return entry.params;
    if (!params[entry.id]) {
      if (entry.kind === 'biome' || entry.kind === 'composer') {
        params[entry.id] = {
          size: entry.kind === 'composer' ? 128 : 256,
          poi: 7, pathWidth: 2, enclosure: 65, water: 45
        };
      } else {
        params[entry.id] = { rooms: 10, corridor: 1 };
      }
    }
    return params[entry.id];
  }

  function composerEntry() {
    return {
      kind: 'composer', id: 'composite-biome', name: 'Composed Biome', color: '#9be27a',
      description: 'A custom multi-biome map painted by hand, then generated from seeds while respecting the regions.',
      tags: ['composer', 'multi-biome', 'custom'], seed: 8801
    };
  }

  function ensureComposer() {
    if (composer) return composer;
    var size = 128;
    var regions = new Uint8Array(size * size);
    regions.fill(255);
    composer = {
      size: size,
      regions: regions,
      themeIds: window.BiomeLab.themes.map(function (t) { return t.id; }),
      brush: 0,
      brushSize: 9,
      transform: null,
      generated: false,
      map: null,
      editorCanvas: null
    };
    return composer;
  }

  function hexRgb(hex) {
    var n = parseInt(String(hex).replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function composerTransform(W, H, size) {
    var scale = Math.min((W - 24) / size, (H - 24) / size);
    return {
      scale: scale,
      ox: (W - size * scale) / 2,
      oy: (H - size * scale) / 2
    };
  }

  function drawComposerEditor(cv) {
    ensureComposer();
    var W = 960, H = 540, size = composer.size;
    cv.width = W;
    cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, W, H);
    if (!composer.editorCanvas) {
      composer.editorCanvas = document.createElement('canvas');
      composer.editorCanvas.width = size;
      composer.editorCanvas.height = size;
    }
    var off = composer.editorCanvas;
    var og = off.getContext('2d');
    var img = og.createImageData(size, size);
    var colors = window.BiomeLab.themes.map(function (t) { return hexRgb(t.color); });
    for (var i = 0; i < composer.regions.length; i++) {
      var x = i % size, y = Math.floor(i / size);
      var v = composer.regions[i];
      var rgb;
      if (v === 255) rgb = (x + y) % 2 ? [20, 25, 33] : [16, 20, 27];
      else rgb = colors[v] || [120, 120, 120];
      img.data[i * 4] = rgb[0];
      img.data[i * 4 + 1] = rgb[1];
      img.data[i * 4 + 2] = rgb[2];
      img.data[i * 4 + 3] = 255;
    }
    og.putImageData(img, 0, 0);
    var tr = composerTransform(W, H, size);
    composer.transform = tr;
    ctx.drawImage(off, tr.ox, tr.oy, size * tr.scale, size * tr.scale);
    ctx.strokeStyle = 'rgba(255,255,255,.16)';
    ctx.strokeRect(tr.ox - 0.5, tr.oy - 0.5, size * tr.scale + 1, size * tr.scale + 1);
    var painted = 0;
    for (var p = 0; p < composer.regions.length; p++) if (composer.regions[p] !== 255) painted++;
    if (!painted) {
      ctx.fillStyle = 'rgba(230,238,255,.86)';
      ctx.font = '16px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Paint biome regions here', W / 2, H / 2 - 8);
      ctx.font = '12px monospace';
      ctx.fillText('then press Generate', W / 2, H / 2 + 16);
    }
    return null;
  }

  function paintComposer(ev) {
    if (!composer || !composer.transform) return;
    if (composer.generated) {
      composer.generated = false;
      composer.map = null;
      activeMap = null;
    }
    var rect = canvas.getBoundingClientRect();
    var cx = (ev.clientX - rect.left) * (canvas.width / rect.width);
    var cy = (ev.clientY - rect.top) * (canvas.height / rect.height);
    var tr = composer.transform;
    var mx = Math.floor((cx - tr.ox) / tr.scale);
    var my = Math.floor((cy - tr.oy) / tr.scale);
    function stamp(cx, cy) {
      var radius = Math.max(1, composer.brushSize / 2);
      for (var oy = -Math.ceil(radius); oy <= Math.ceil(radius); oy++) {
        for (var ox = -Math.ceil(radius); ox <= Math.ceil(radius); ox++) {
          if (Math.sqrt(ox * ox + oy * oy) > radius) continue;
          var x = cx + ox, y = cy + oy;
          if (x < 0 || y < 0 || x >= composer.size || y >= composer.size) continue;
          composer.regions[y * composer.size + x] = composer.brush;
        }
      }
    }
    if (composer.lastCell) {
      var dx = mx - composer.lastCell.x, dy = my - composer.lastCell.y;
      var steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
      for (var stepIndex = 0; stepIndex <= steps; stepIndex++) {
        stamp(Math.round(composer.lastCell.x + dx * stepIndex / steps), Math.round(composer.lastCell.y + dy * stepIndex / steps));
      }
    } else {
      stamp(mx, my);
    }
    composer.lastCell = { x: mx, y: my };
    drawComposerEditor(canvas);
  }

  function composerGenerate() {
    if (!active || active.kind !== 'composer') return;
    ensureComposer();
    var painted = 0;
    for (var i = 0; i < composer.regions.length; i++) if (composer.regions[i] !== 255) painted++;
    if (!painted) {
      el('dg-stats').textContent = 'Paint at least one biome region first';
      return;
    }
    composer.map = window.BiomeLab.compose(composer.regions, composer.themeIds, seedFor(active), paramsFor(active));
    composer.generated = true;
    draw();
  }

  function composerQuickReroll() {
    if (!active) return;
    if (active.kind === 'composer') {
      seeds[active.id] = Math.floor(Math.random() * 1000000);
      composerGenerate();
    } else {
      reroll();
    }
  }

  function composerClear() {
    if (!composer) return;
    composer.regions.fill(255);
    composer.generated = false;
    composer.map = null;
    activeMap = null;
    draw();
  }

  function updateComposerPalette() {
    var host = el('dg-composer-palette');
    if (!host || !composer) return;
    host.querySelectorAll('button').forEach(function (btn) {
      btn.classList.toggle('is-on', Number(btn.dataset.composerBrush) === composer.brush);
    });
    var brushVal = el('dg-brush-val');
    if (brushVal) brushVal.textContent = String(composer.brushSize);
  }

  function buildComposerPalette() {
    var host = el('dg-composer-palette');
    if (!host || host.dataset.ready) return;
    ensureComposer();
    host.dataset.ready = '1';
    window.BiomeLab.themes.forEach(function (t, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.composerBrush = String(idx);
      btn.style.color = t.color;
      btn.textContent = t.name.replace(' Biome', '');
      btn.addEventListener('click', function () {
        composer.brush = idx;
        updateComposerPalette();
      });
      host.appendChild(btn);
    });
    var eraser = document.createElement('button');
    eraser.type = 'button';
    eraser.dataset.composerBrush = '255';
    eraser.textContent = 'Eraser';
    eraser.addEventListener('click', function () {
      composer.brush = 255;
      updateComposerPalette();
    });
    host.appendChild(eraser);
    updateComposerPalette();
  }

  function openComposer() {
    setViewMode('2d');
    ensureComposer();
    open(composerEntry());
  }

  function generateMap(entry) {
    if (entry.kind === 'biome') return window.BiomeLab.generate(entry.id, seedFor(entry), paramsFor(entry));
    return window.DungeonLab.generate(entry.id, seedFor(entry), paramsFor(entry));
  }

  function renderMapTo(cv, entry, map, w, h) {
    cv.width = w;
    cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    if (entry.kind === 'biome' || entry.kind === 'composer') window.BiomeLab.renderMap(ctx, w, h, map);
    else window.DungeonLab.renderMap(ctx, w, h, map);
    return map;
  }

  function renderTo(cv, entry, w, h) {
    cv.width = w;
    cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    try {
      return renderMapTo(cv, entry, generateMap(entry), w, h);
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
    var badge = entry.example ? 'EXAMPLE' : entry.kind === 'biome' ? 'BIOME' : 'DONJON 2D';
    art.innerHTML =
      '<div class="card__stage"><canvas width="320" height="180" aria-hidden="true"></canvas>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:' + entry.color + '"><i class="dot" style="--c:' + entry.color + '"></i>' + badge + '</span><span class="badge badge--dur">' + (entry.example ? 'seed ' + entry.seed : 'tilemap') + '</span></div>' +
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
    var seeded = examples();
    addGroup(grid, 'Seeded Examples', 'Reference layouts · fixed seeds · importable tilemaps', seeded, '#ffca61');
    addGroup(grid, 'Donjon 2D', 'Square tile sprites · entrance, boss and treasure guaranteed', dungeons, '#c99bff');
    addGroup(grid, 'Biomes', 'Full-map Perlin terrain · Voronoi zones · points of interest connected by paths', biomes, '#8dd97a');
    var count = el('dungeons-count');
    if (count) count.textContent = seeded.length + ' seeded examples · ' + dungeons.length + ' dungeon themes · ' + biomes.length + ' biome maps';
  }

  function slider(label, key, min, max, step) {
    var v = paramsFor(active)[key];
    return '<label class="ctl dungeon-ctl"><span>' + label + ' <b data-dg-val="' + key + '">' + v + '</b></span>' +
      '<input type="range" data-dg-param="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '"></label>';
  }

  function buildParams() {
    var host = el('dg-params');
    if (!host || !active) return;
    if (active.example) {
      var p = paramsFor(active);
      host.innerHTML = '<p class="mono dim">' + p.width + '×' + p.height + ' tiles · ' +
        (active.kind === 'biome' ? p.riverWidth + '-tile river · ' + p.bridgeWidth + '-tile bridge' :
          p.rooms + ' rooms · corridor width ' + p.corridorWidth + ' · room-size variation up to ' + p.roomSizeJitter + ' tiles') +
        '</p>';
      return;
    }
    var body;
    if (active.kind === 'composer') {
      body = slider('Points of interest', 'poi', 4, 12, 1) +
        slider('Path width', 'pathWidth', 1, 3, 1) +
        slider('POI enclosure', 'enclosure', 0, 100, 5) +
        slider('Water near POI', 'water', 0, 100, 5);
    } else if (active.kind === 'biome') {
      body = slider('Map size', 'size', 96, 384, 32) +
        slider('Points of interest', 'poi', 4, 12, 1) +
        slider('Path width', 'pathWidth', 1, 3, 1) +
        slider('POI enclosure', 'enclosure', 0, 100, 5) +
        slider('Water near POI', 'water', 0, 100, 5);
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
        if (active.kind !== 'composer') {
          draw();
          refreshCard();
        }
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
    var lab = active.kind === 'biome' || active.kind === 'composer' ? window.BiomeLab : window.DungeonLab;
    return compactJSON(lab.serialize(activeMap), 0);
  }
  function snippet() {
    if (!active) return '';
    if (active.example) {
      var biome = active.kind === 'biome';
      return 'const map = ' + (biome ? 'BiomeLab' : 'DungeonLab') + '.generate(' +
        JSON.stringify(active.id) + ', ' + active.seed + ');\n\n' +
        '// Or load the exported JSON and index tiles by ' + (biome ? 'y * width + x' : '[y][x]') + '.\n' +
        '// Use map.legend to map tile IDs to your own tileset.';
    }
    var p = paramsFor(active);
    if (active.kind === 'composer') {
      return '// Composed biome — painted regions + seeded generation\n' +
        '// The serialized JSON contains regions + regionLegend, so the generated map can be embedded directly.\n' +
        'const biome = JSON.parse(serializedComposerJson);\n\n' +
        '// biome.tiles[y * width + x] uses biome.legend:\n' +
        '// 0 water · 1 grass · 2 dirt · 3 path · 4 vegetation · 5 stone\n' +
        '// 6 sand · 7 snow · 8 mud · 9 poi · 10 ice · 11 clay\n' +
        '// biome.regions uses biome.regionLegend for the painted biome of each cell.';
    }
    if (active.kind === 'biome') {
      return '// Biome preset: ' + active.id + ' — full-map square tiles\n' +
        'const biome = BiomeLab.generate(\n' +
        '  ' + JSON.stringify(active.id) + ',\n' +
        '  ' + seedFor(active) + ',\n' +
        '  { size: ' + p.size + ', poi: ' + p.poi + ', pathWidth: ' + p.pathWidth + ', enclosure: ' + p.enclosure + ', water: ' + p.water + ' }\n' +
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
    if (active.example && active.kind === 'biome') {
      host.innerHTML = '<span>● Woodland camp</span><span>● Desert oasis</span>' +
        '<span><b style="color:#71c9fb">≈</b> River</span><span><b style="color:#cf9b5e">═</b> Bridge</span>';
    } else if (active.kind === 'biome' || active.kind === 'composer') {
      host.innerHTML =
        '<span><b class="legend-icon legend-icon--entrance">●</b> point of interest</span>' +
        '<span><b class="legend-icon legend-icon--treasure">═</b> connecting path</span>' +
        '<span><b class="legend-icon legend-icon--boss">◧</b> Voronoi zone</span>';
    } else {
      var keyLock = active.id === 'key-lock-dungeon';
      var codes = active.example ? (keyLock ? [8, 9] : [10]) : [];
      host.innerHTML =
        '<span><b class="legend-icon legend-icon--entrance">↑</b> entrance door</span>' +
        '<span><b class="legend-icon legend-icon--boss">☠</b> boss room</span>' +
        (keyLock ? '' : '<span><b class="legend-icon legend-icon--treasure">▣</b> treasure room</span>') +
        codes.map(function (code) {
          var feature = window.DungeonLab.features[code];
          return '<span><b style="color:' + feature.color + '">' + feature.symbol + '</b> ' + feature.name + '</span>';
        }).join('');
    }
  }

  function show2dCanvas() {
    if (canvas) canvas.hidden = false;
    if (canvas3d) canvas3d.hidden = true;
    if (window.LevelDesign3D) window.LevelDesign3D.stop();
  }

  function show3dMap(map) {
    if (!canvas3d || !window.LevelDesign3D) return false;
    try {
      canvas.hidden = true;
      canvas3d.hidden = false;
      window.LevelDesign3D.start(canvas3d, map);
      return true;
    } catch (err) {
      return false;
    }
  }

  function draw() {
    if (!active || !canvas) return;
    var stats = el('dg-stats');

    if (active.kind === 'composer') {
      ensureComposer();
      if (composer.generated && composer.map) {
        activeMap = composer.map;
        var used3d = viewMode === '3d' && show3dMap(activeMap);
        if (!used3d) {
          show2dCanvas();
          renderMapTo(canvas, active, activeMap, 960, 540);
        }
        if (stats) stats.textContent = activeMap.width + '×' + activeMap.height + ' · ' + activeMap.pois.length + ' POI · ' + activeMap.pathCells + ' path cells · composed · seed ' + seedFor(active) + (viewMode === '3d' ? ' · 3D' : '');
      } else {
        activeMap = null;
        show2dCanvas();
        drawComposerEditor(canvas);
        if (stats) stats.textContent = composer.size + '×' + composer.size + ' composer · paint regions, then Generate · seed ' + seedFor(active);
      }
    } else {
      try {
        activeMap = generateMap(active);
      } catch (err) {
        activeMap = null;
      }
      var used3d = activeMap && viewMode === '3d' && show3dMap(activeMap);
      if (!used3d) {
        show2dCanvas();
        if (activeMap) renderMapTo(canvas, active, activeMap, 960, 540);
      }
      if (stats && activeMap) {
        if (active.kind === 'biome') {
          stats.textContent = activeMap.width + '×' + activeMap.height + ' · ' + activeMap.pois.length + ' POI · ' + activeMap.pathCells + ' path cells · seed ' + seedFor(active) + (viewMode === '3d' ? ' · 3D' : '');
        } else {
          var treasures = activeMap.rooms.filter(function (r) { return r.type === 'treasure'; }).length;
          stats.textContent = activeMap.cols + '×' + activeMap.rows + ' · ' + activeMap.rooms.length + ' rooms · ' + treasures + ' treasure · seed ' + seedFor(active) + (viewMode === '3d' ? ' · 3D' : '');
        }
      }
    }

    var seedInput = el('dg-seed-input');
    if (seedInput) seedInput.value = seedFor(active);
    updateCode();
  }

  function refreshCard() {
    if (!active || active.kind === 'composer') return;
    var cv = cards[active.id];
    if (cv) renderTo(cv, active, 320, 180);
  }

  function open(entry) {
    if (!drawer) return;
    active = entry;
    var kind = el('dg-kind');
    if (kind) kind.textContent = entry.example ? 'SEEDED EXAMPLE · LEVEL DESIGN' : entry.kind === 'composer' ? 'COMPOSER · LEVEL DESIGN' : entry.kind === 'biome' ? 'BIOME · LEVEL DESIGN' : 'DONJON 2D · LEVEL DESIGN';
    el('dg-name').textContent = entry.name;
    el('dg-id').textContent = entry.id;
    el('dg-desc').textContent = entry.description;
    el('dg-tags').innerHTML = entry.tags.map(function (tag) { return '<span>' + esc(tag) + '</span>'; }).join('');
    buildParams();
    updateLegend();
    var path = el('dg-path');
    if (path) path.textContent = entry.kind === 'dungeon' ? 'web/js/dungeons/dungeons.js' : 'web/js/biomes/biomes.js';
    var composerPanel = el('dg-composer');
    if (composerPanel) composerPanel.hidden = entry.kind !== 'composer';
    var composerQuick = el('dg-composer-quick');
    if (composerQuick) composerQuick.hidden = !!entry.example;
    el('dg-seed-input').readOnly = !!entry.example;
    var quickGenerate = el('dg-quick-generate');
    if (quickGenerate) quickGenerate.hidden = entry.kind !== 'composer';
    if (canvas) canvas.style.touchAction = entry.kind === 'composer' ? 'none' : '';
    if (entry.kind === 'composer') updateComposerPalette();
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
    if (window.LevelDesign3D) window.LevelDesign3D.stop();
    if (canvas) canvas.style.touchAction = '';
  }

  function step(dir) {
    if (!active) return;
    var list = allEntries();
    var idx = list.findIndex(function (entry) { return entry.id === active.id; });
    if (idx < 0) return;
    open(list[(idx + dir + list.length) % list.length]);
  }

  function reroll() {
    if (!active || active.example) return;
    seeds[active.id] = Math.floor(Math.random() * 1000000);
    if (active.kind === 'composer') {
      if (composer && composer.generated) composerGenerate();
      else draw();
      return;
    }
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

  function setViewMode(mode) {
    viewMode = mode === '3d' ? '3d' : '2d';
    try { localStorage.setItem('assetbook:leveldesign-mode', viewMode); } catch (e) {}
    if (active) draw();
  }

  function wire() {
    drawer = el('dgdrawer');
    canvas = el('dg-canvas');
    canvas3d = el('dg-canvas-3d');
    if (!drawer || !canvas) return;
    var composerBtn = el('level-composer');
    if (composerBtn) composerBtn.addEventListener('click', openComposer);
    buildComposerPalette();
    var generateBtn = el('dg-generate-composite');
    if (generateBtn) generateBtn.addEventListener('click', composerGenerate);
    var clearBtn = el('dg-clear-composite');
    if (clearBtn) clearBtn.addEventListener('click', composerClear);
    var quickGenerate = el('dg-quick-generate');
    if (quickGenerate) quickGenerate.addEventListener('click', composerGenerate);
    var quickReroll = el('dg-quick-reroll');
    if (quickReroll) quickReroll.addEventListener('click', composerQuickReroll);
    var brushInput = el('dg-brush');
    if (brushInput) brushInput.addEventListener('input', function () {
      ensureComposer();
      composer.brushSize = Number(brushInput.value) || 9;
      updateComposerPalette();
    });
    var painting = false;
    canvas.addEventListener('pointerdown', function (ev) {
      if (!active || active.kind !== 'composer') return;
      ev.preventDefault();
      painting = true;
      ensureComposer();
      composer.lastCell = null;
      try { canvas.setPointerCapture(ev.pointerId); } catch (err) {}
      paintComposer(ev);
    });
    canvas.addEventListener('pointermove', function (ev) {
      if (!painting || !active || active.kind !== 'composer') return;
      ev.preventDefault();
      paintComposer(ev);
    });
    canvas.addEventListener('pointerup', function () { painting = false; if (composer) composer.lastCell = null; });
    canvas.addEventListener('pointercancel', function () { painting = false; if (composer) composer.lastCell = null; });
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
      if (!active || active.example) return;
      seeds[active.id] = Number(seedInput.value) || active.seed;
      if (active.kind === 'composer') {
        if (composer && composer.generated) composerGenerate();
        else draw();
      } else {
        draw();
        refreshCard();
      }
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

  function setActive(on, mode) {
    var procedural = on && mode === 'procedural';
    var world = on && mode === 'full-world';
    var tilemaps = on && !procedural && !world;
    if (on) {
      if (tilemaps) {
        mount();
        if (mode) setViewMode(mode);
        mode = viewMode;
      }
      document.body.classList.toggle('leveldesign-3d', mode === '3d');
      el('ldmode').querySelectorAll('button').forEach(function (btn) {
        var selected = btn.dataset.levelMode === mode;
        btn.classList.toggle('is-on', selected);
        btn.setAttribute('aria-pressed', String(selected));
      });
      el('level-composer').hidden = mode !== '2d';
      el('dungeons-grid').hidden = !tilemaps;
      el('dungeons-count').hidden = !tilemaps;
      el('fullgame-grid').hidden = !world;
      el('fullgame-count').hidden = !world;
      el('proc3d-grid').hidden = !procedural;
      el('proc3d-count').hidden = !procedural;
    }
    if (!tilemaps) close();
    if (window.FullGameLabUI) window.FullGameLabUI.setActive(world);
    if (window.Proc3DUI) window.Proc3DUI.setActive(procedural);
  }

  window.LevelDesignUI = {
    mount: mount,
    setActive: setActive,
    open: open,
    openComposer: openComposer,
    count: function () {
      return allEntries().length + (window.FullGameLabUI ? FullGameLabUI.count() : 0) +
        (window.Proc3DUI ? Proc3DUI.count() : 0);
    }
  };
  window.DungeonsLabUI = window.LevelDesignUI;
})();
