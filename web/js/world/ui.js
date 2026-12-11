/* ASSET BOOK · World tab UI */
(function () {
  'use strict';

  var el = function (id) { return document.getElementById(id); };
  var mounted = false;
  var drawer = null;
  var canvas = null;
  var cardCanvas = null;
  var seed = 9201;
  var params = null;
  var cardMap = null;
  var activeMap = null;
  var openState = false;
  var timer = null;

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ensureParams() {
    if (!params) params = window.WorldLab.defaults();
    return params;
  }
  function weightKeys() { return window.WorldLab.biomes.map(function (b) { return b.key; }); }

  function normalizeWeights(changed, value) {
    var weights = ensureParams().weights;
    var keys = weightKeys();
    value = Math.max(0, Math.min(100, Math.round(value)));
    var others = keys.filter(function (k) { return k !== changed; });
    var remaining = 100 - value;
    var oldSum = others.reduce(function (sum, k) { return sum + weights[k]; }, 0);
    if (oldSum <= 0) {
      var base = Math.floor(remaining / others.length);
      others.forEach(function (k) { weights[k] = base; });
      for (var i = 0; i < remaining - base * others.length; i++) weights[others[i]]++;
    } else {
      var raw = {};
      var floors = {};
      var assigned = 0;
      others.forEach(function (k) {
        raw[k] = weights[k] * remaining / oldSum;
        floors[k] = Math.floor(raw[k]);
        assigned += floors[k];
      });
      var rest = remaining - assigned;
      others.sort(function (a, b) { return (raw[b] - floors[b]) - (raw[a] - floors[a]); });
      others.forEach(function (k) {
        weights[k] = floors[k] + (rest > 0 ? 1 : 0);
        if (rest > 0) rest--;
      });
    }
    weights[changed] = value;
  }

  function renderMapTo(cv, map, w, h) {
    cv.width = w;
    cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    window.WorldLab.renderMap(ctx, w, h, map);
  }

  function generate() {
    if (!window.BiomeLab || !window.DungeonLab || !(window.ALGO && window.ALGO.util)) {
      setTimeout(generate, 80);
      return null;
    }
    var p = ensureParams();
    var map = window.WorldLab.generate(seed, p);
    cardMap = map;
    if (cardCanvas) renderMapTo(cardCanvas, map, 640, 360);
    updateCardMeta(map);
    if (openState && canvas) {
      activeMap = map;
      renderMapTo(canvas, map, 800, 450);
      updateDrawerMeta();
      updateJSON();
    }
    return map;
  }
  function schedule(ms) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () {
      timer = null;
      generate();
    }, ms == null ? 120 : ms);
  }
  function regen(newSeed) {
    if (newSeed) seed = Math.floor(Math.random() * 1000000);
    var input = el('w-seed-input');
    if (input) input.value = seed;
    generate();
  }

  function updateCardMeta(map) {
    var stats = el('world-card-stats');
    if (!stats || !map) return;
    stats.textContent = map.width + '×' + map.height + ' · seed ' + seed;
    var rail = el('nav-world-count');
    if (rail) rail.textContent = '1';
    var count = el('world-count');
    if (count) count.textContent = '1 world map · ' + window.WorldLab.biomes.length + ' biome weights · noise regions';
  }

  function buildCard() {
    var grid = el('world-grid');
    if (!grid) return;
    grid.innerHTML = '';
    var art = document.createElement('article');
    art.className = 'card algo-card world-card';
    art.tabIndex = 0;
    art.setAttribute('role', 'button');
    art.setAttribute('aria-label', 'Open World Map parameters');
    art.innerHTML =
      '<div class="card__stage"><canvas width="640" height="360" aria-hidden="true"></canvas>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:#f2cf73"><i class="dot" style="--c:#f2cf73"></i>WORLD</span><span class="badge badge--dur" id="world-card-stats">seed —</span></div>' +
      '</div>' +
      '<div class="world-card-actions">' +
        '<button class="btn btn--sm" type="button" data-world-regen>Regen</button>' +
        '<button class="btn btn--primary btn--sm" type="button" data-world-reseed>Regen + seed</button>' +
      '</div>' +
      '<div class="card__body"><div class="card__text"><h3 class="card__name">World Map</h3><p class="card__id">world-map</p>' +
      '<p class="card__tags"><span>multi-biome</span><span>noise regions</span><span>seeded</span></p></div></div>';
    cardCanvas = art.querySelector('canvas');
    art.addEventListener('click', open);
    art.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(); }
    });
    art.querySelector('[data-world-regen]').addEventListener('click', function (ev) {
      ev.stopPropagation();
      regen(false);
    });
    art.querySelector('[data-world-reseed]').addEventListener('click', function (ev) {
      ev.stopPropagation();
      regen(true);
    });
    grid.appendChild(art);
    generate();
  }

  function selectRow(label, key, options) {
    var p = ensureParams();
    return '<label class="ctl noise-ctl world-ctl"><span>' + label + '</span><select data-world-select="' + key + '">' +
      options.map(function (opt) {
        return '<option value="' + opt.id + '"' + (p[key] === opt.id ? ' selected' : '') + '>' + esc(opt.label) + '</option>';
      }).join('') + '</select></label>';
  }
  function slider(label, key, min, max, step, group) {
    var p = ensureParams();
    var value = group === 'weights' ? p.weights[key] : p[key];
    return '<label class="ctl dungeon-ctl world-ctl"><span>' + label + ' <b data-world-val="' + key + '">' + value + '</b></span>' +
      '<input type="range" data-world-param="' + key + '" data-world-group="' + (group || '') + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '"></label>';
  }

  function buildParams() {
    var host = el('w-params');
    if (!host) return;
    var noiseRows =
      selectRow('Noise A', 'noiseA', window.WorldLab.noises) +
      selectRow('Noise B', 'noiseB', window.WorldLab.noises) +
      slider('Noise blend · 0=A / 100=B', 'noiseMix', 0, 100, 1) +
      slider('Region scale', 'regionScale', 1.5, 7, 0.1);
    var mode = ensureParams().dungeonMode;
    var modeToggle = '<div class="ctl world-mode-toggle"><span>Dungeon / village mode</span><div class="leveldesign-mode" role="group" aria-label="Dungeon mode">' +
      '<button type="button" data-world-dungeon-mode="entrances" class="' + (mode === 'entrances' ? 'is-on' : '') + '">Entrances</button>' +
      '<button type="button" data-world-dungeon-mode="integrated" class="' + (mode === 'integrated' ? 'is-on' : '') + '">Integrated</button>' +
      '</div></div>';
    var worldRows = modeToggle +
      slider('Dungeon count', 'dungeonCount', 1, 4, 1) +
      slider('Village count', 'villageCount', 1, 3, 1) +
      slider('Map size', 'size', 128, 256, 32) +
      slider('Points of interest', 'poi', 4, 12, 1) +
      slider('Path width', 'pathWidth', 1, 3, 1) +
      slider('POI enclosure', 'enclosure', 0, 100, 5) +
      slider('Water near POI', 'water', 0, 100, 5);
    var biomeRows = window.WorldLab.biomes.map(function (b) {
      return '<div class="world-biome-row" style="--c:' + b.color + '"><i></i>' + slider(b.label + ' presence', b.key, 0, 100, 1, 'weights') + '</div>';
    }).join('');
    host.innerHTML =
      '<div class="controls world-controls">' + noiseRows + worldRows + '</div>' +
      '<div class="world-weight-head"><span>Biome presence</span><b id="w-weight-total">100%</b></div>' +
      '<div class="world-biome-controls">' + biomeRows + '</div>';
    host.querySelectorAll('[data-world-dungeon-mode]').forEach(function (button) {
      button.addEventListener('click', function () {
        ensureParams().dungeonMode = button.dataset.worldDungeonMode;
        host.querySelectorAll('[data-world-dungeon-mode]').forEach(function (b) {
          b.classList.toggle('is-on', b === button);
        });
        schedule();
      });
    });
    host.querySelectorAll('select[data-world-select]').forEach(function (select) {
      select.addEventListener('change', function () {
        ensureParams()[select.dataset.worldSelect] = select.value;
        schedule();
      });
    });
    host.querySelectorAll('input[data-world-param]').forEach(function (input) {
      input.addEventListener('input', function () {
        var key = input.dataset.worldParam;
        var value = Number(input.value);
        if (input.dataset.worldGroup === 'weights') {
          normalizeWeights(key, value);
          updateWeightControls(host);
        } else {
          ensureParams()[key] = value;
          var out = host.querySelector('[data-world-val="' + key + '"]');
          if (out) out.textContent = input.value;
        }
        schedule(110);
      });
    });
  }

  function updateWeightControls(host) {
    var weights = ensureParams().weights;
    var total = 0;
    weightKeys().forEach(function (key) { total += weights[key]; });
    host.querySelectorAll('input[data-world-group="weights"]').forEach(function (input) {
      var key = input.dataset.worldParam;
      input.value = weights[key];
      var out = host.querySelector('[data-world-val="' + key + '"]');
      if (out) out.textContent = weights[key];
    });
    var totalEl = el('w-weight-total');
    if (totalEl) totalEl.textContent = total + '%';
  }

  function updateDrawerMeta() {
    if (!activeMap) return;
    el('w-stats').textContent = activeMap.width + '×' + activeMap.height + ' · ' + activeMap.pois.length + ' POI · seed ' + seed + ' · ' + ensureParams().noiseA + (ensureParams().noiseMix ? ' + ' + ensureParams().noiseB : '') + ' · ' + ensureParams().dungeonMode + ' dungeons';
    var legend = el('w-legend');
    if (legend && activeMap.world) {
      legend.innerHTML = window.WorldLab.biomes.map(function (b) {
        var target = ensureParams().weights[b.key];
        var actual = activeMap.world.coverage[b.key];
        return '<div class="world-legend-row"><i style="--c:' + b.color + '"></i><span>' + esc(b.label) + '</span><b>' + target + '% target · ' + actual + '% map</b></div>';
      }).join('');
    }
  }

  function jsonText() {
    if (!activeMap) return '{}';
    return JSON.stringify(window.WorldLab.serialize(activeMap), null, 2);
  }
  function updateJSON() {
    var out = el('w-json');
    if (out) out.textContent = jsonText();
  }
  function snippet() {
    return '<script src="web/js/algos/core.js"><\/script>\n' +
      '<script src="web/js/algos/dungeon.js"><\/script>\n' +
      '<script src="web/js/dungeons/dungeons.js"><\/script>\n' +
      '<script src="web/js/biomes/biomes.js"><\/script>\n' +
      '<script src="web/js/villages/villages.js"><\/script>\n' +
      '<script src="web/js/noise/noise.js"><\/script>\n' +
      '<script src="web/js/world/world.js"><\/script>\n<script>\n' +
      'const params = ' + JSON.stringify(ensureParams(), null, 2) + ';\n' +
      'const world = WorldLab.generate(' + seed + ', params);\n' +
      '// world.tiles[y * world.width + x], world.regions, world.world.coverage\n' +
      '<\/script>';
  }

  function open() {
    if (!drawer) return;
    openState = true;
    activeMap = cardMap || generate();
    el('w-seed-input').value = seed;
    el('w-code').textContent = snippet();
    buildParams();
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    el('wscrim').hidden = false;
    document.body.classList.add('no-scroll');
    renderMapTo(canvas, activeMap, 800, 450);
    updateDrawerMeta();
    updateJSON();
  }
  function close() {
    if (!drawer) return;
    openState = false;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    el('wscrim').hidden = true;
    document.body.classList.remove('no-scroll');
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text);
  }
  function downloadJSON() {
    var blob = new Blob([jsonText()], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'world-map-seed-' + seed + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }

  function wire() {
    drawer = el('worlddrawer');
    canvas = el('w-canvas');
    if (!drawer || !canvas) return;
    el('w-close').addEventListener('click', close);
    el('wscrim').addEventListener('click', close);
    el('w-quick-regen').addEventListener('click', function () { regen(false); });
    el('w-quick-reseed').addEventListener('click', function () { regen(true); });
    el('w-copy-json').addEventListener('click', function () { copyText(jsonText()); });
    el('w-copy-code').addEventListener('click', function () { copyText(el('w-code').textContent); });
    el('w-download').addEventListener('click', downloadJSON);
    el('w-seed-input').addEventListener('change', function (ev) {
      seed = Math.max(0, Math.round(Number(ev.target.value) || 0));
      ev.target.value = seed;
      generate();
    });
    el('w-full').addEventListener('click', function () {
      drawer.querySelector('.drawer__preview').classList.toggle('is-fullscreen');
      if (activeMap) renderMapTo(canvas, activeMap, 800, 450);
    });
    document.addEventListener('keydown', function (ev) {
      if (openState && ev.key === 'Escape') close();
    });
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    wire();
    buildCard();
  }
  function setActive(on) {
    if (on) mount();
    else close();
  }

  window.WorldLabUI = {
    mount: mount,
    setActive: setActive,
    regenerate: regen,
    count: function () { return 1; }
  };
})();
