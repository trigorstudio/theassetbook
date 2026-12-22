/* ASSET BOOK · Full Game tab UI */
(function () {
  'use strict';

  var el = function (id) { return document.getElementById(id); };
  var mounted = false;
  var drawer = null;
  var canvas = null;
  var cardCanvas = null;
  var seed = 42001;
  var params = null;
  var cardGame = null;
  var activeGame = null;
  var activeScenario = null;
  var play = null;
  var openState = false;
  var timer = null;
  var viewMode = 'lore';

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ensureParams() {
    if (!params) params = window.FullGameLab.defaults();
    return params;
  }
  function renderGameTo(cv, game, w, h, mode) {
    cv.width = w;
    cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    if (mode === 'world') window.FullGameLab.renderWorld(ctx, w, h, game);
    else window.FullGameLab.renderGame(ctx, w, h, game);
  }
  function collides(world, x, y) {
    var r = 0.22;
    var points = [
      [x - r, y - r], [x + r, y - r],
      [x - r, y + r], [x + r, y + r]
    ];
    for (var i = 0; i < points.length; i++) {
      var tx = Math.floor(points[i][0]);
      var ty = Math.floor(points[i][1]);
      if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return true;
    }
    return false;
  }
  function resetPlay(game) {
    if (!game) return;
    var start = game.placements.playerStart;
    play = play || { keys: {}, tilePx: 22, outfit: '#f2cf73' };
    play.active = !!(play && play.active);
    play.x = start.x + 0.5;
    play.y = start.y + 0.5;
    play.dirX = 0;
    play.dirY = 1;
    play.walkTime = 0;
    play.camX = null;
    play.camY = null;
    play.last = 0;
  }
  function syncCanvasSize() {
    if (!canvas || !drawer) return;
    var fullscreen = drawer.querySelector('.drawer__preview').classList.contains('is-fullscreen');
    var w = fullscreen ? Math.max(320, Math.round(window.innerWidth || document.documentElement.clientWidth || 800)) : 800;
    var h = fullscreen ? Math.max(320, Math.round(window.innerHeight || document.documentElement.clientHeight || 450)) : 450;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      if (play) {
        play.camX = null;
        play.camY = null;
      }
    }
  }
  function renderFrame() {
    if (!activeGame || !canvas) return;
    syncCanvasSize();
    var mode = activeScenario ? 'lore' : viewMode;
    if (play) play.hideQuests = mode === 'world';
    if (play && play.active) window.FullGameLab.renderPlay(canvas.getContext('2d'), canvas.width, canvas.height, activeGame, play);
    else renderGameTo(canvas, activeGame, canvas.width, canvas.height, mode);
  }
  function placementObjective(pos) {
    if (!activeGame) return null;
    if (pos.quest === 'main') return activeGame.story.mainQuest.steps[pos.index - 1];
    var quest = activeGame.story.sideQuests.filter(function (q) { return q.id === pos.quest; })[0];
    return quest ? quest.steps[pos.index - 1] : null;
  }
  function updateObjective() {
    var box = el('fg-play-objective');
    if (!box) return;
    if (!play || !play.active || !activeGame || (!activeScenario && viewMode === 'world')) {
      box.hidden = true;
      return;
    }
    var best = null;
    var bestDist = Infinity;
    function consider(pos) {
      var dx = pos.x + 0.5 - play.x;
      var dy = pos.y + 0.5 - play.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestDist) {
        bestDist = d;
        best = pos;
      }
    }
    activeGame.placements.main.forEach(consider);
    activeGame.placements.sides.forEach(function (side) { side.steps.forEach(consider); });
    if (!best || bestDist > 1.6) {
      box.hidden = true;
      return;
    }
    var step = placementObjective(best);
    if (!step) {
      box.hidden = true;
      return;
    }
    box.innerHTML = '<b>' + esc((best.letter ? best.letter + best.index + ' · ' : best.index + ' · ') + step.title) + '</b>' + esc(step.objective);
    box.hidden = false;
  }
  function playTick(now) {
    if (!play || !play.active || !activeGame || !openState) {
      if (play) play.raf = null;
      return;
    }
    if (!play.last) play.last = now;
    var dt = Math.min(0.05, (now - play.last) / 1000);
    play.last = now;
    var k = play.keys;
    var ix = (k.arrowright || k.d ? 1 : 0) - (k.arrowleft || k.a ? 1 : 0);
    var iy = (k.arrowdown || k.s ? 1 : 0) - (k.arrowup || k.w ? 1 : 0);
    if (play.touchX || play.touchY) {
      ix = play.touchX || 0;
      iy = play.touchY || 0;
    }
    var len = Math.sqrt(ix * ix + iy * iy);
    if (len) {
      ix /= len;
      iy /= len;
      play.dirX = ix;
      play.dirY = iy;
      var speed = 5.4;
      var nx = play.x + ix * speed * dt;
      var ny = play.y + iy * speed * dt;
      if (!collides(activeGame.world, nx, play.y)) play.x = nx;
      if (!collides(activeGame.world, play.x, ny)) play.y = ny;
      play.walkTime += dt;
    }
    var tilePx = play.tilePx || 22;
    var viewW = canvas.width / tilePx;
    var viewH = canvas.height / tilePx;
    var targetX = Math.max(0, Math.min(activeGame.world.width - viewW, play.x - viewW / 2));
    var targetY = Math.max(0, Math.min(activeGame.world.height - viewH, play.y - viewH / 2));
    if (play.camX == null) {
      play.camX = targetX;
      play.camY = targetY;
    } else {
      var follow = Math.min(1, dt * 7);
      play.camX += (targetX - play.camX) * follow;
      play.camY += (targetY - play.camY) * follow;
    }
    renderFrame();
    updateObjective();
    play.raf = requestAnimationFrame(playTick);
  }
  function startPlay() {
    if (!activeGame) return;
    resetPlay(activeGame);
    play.active = true;
    play.outfit = activeGame.story.genre === 'dark-fantasy' ? '#b989ff' : activeGame.story.genre === 'sci-fi' ? '#74d7ff' : '#ef5b51';
    var btn = el('fg-play');
    if (btn) {
      btn.classList.add('is-on');
      btn.textContent = 'Stop playtest';
    }
    if (canvas) canvas.focus();
    if (!play.raf) play.raf = requestAnimationFrame(playTick);
  }
  function stopPlay() {
    if (!play) return;
    play.active = false;
    if (play.raf) cancelAnimationFrame(play.raf);
    play.raf = null;
    play.keys = {};
    play.touchX = 0;
    play.touchY = 0;
    play.pointerId = null;
    var btn = el('fg-play');
    if (btn) {
      btn.classList.remove('is-on');
      btn.textContent = 'Playtest';
    }
    var box = el('fg-play-objective');
    if (box) box.hidden = true;
    renderFrame();
  }
  function togglePlay() {
    if (play && play.active) stopPlay();
    else startPlay();
  }

  function generate() {
    if (!window.FullGameLab || !window.WorldLab || !window.BiomeLab || !window.DungeonLab || !(window.ALGO && window.ALGO.util)) {
      setTimeout(generate, 80);
      return null;
    }
    var game = window.FullGameLab.generate(seed, ensureParams());
    cardGame = game;
    if (cardCanvas) renderGameTo(cardCanvas, game, 640, 360, viewMode);
    updateCardMeta(game);
    if (openState && canvas && !activeScenario) showGame(game);
    return game;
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
    generate();
  }

  function updateCardMeta(game) {
    var stats = el('fullgame-card-stats');
    if (!stats || !game) return;
    stats.textContent = viewMode === 'world' ? game.world.width + '×' + game.world.height + ' · seed ' + seed : game.story.mainQuest.steps.length + ' main steps · seed ' + seed;
  }

  function scenarioCard(scenario) {
    var game = window.FullGameLab.generateScenario(scenario.id);
    var genre = window.FullGameLab.genres.find(function (entry) { return entry.id === game.params.genre; });
    var art = document.createElement('article');
    art.className = 'card algo-card world-card fullgame-card';
    art.tabIndex = 0;
    art.setAttribute('role', 'button');
    art.setAttribute('aria-label', 'Open ' + scenario.name);
    art.innerHTML =
      '<div class="card__stage"><canvas width="640" height="360" aria-hidden="true"></canvas>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:' + genre.color + '">' +
        '<i class="dot" style="--c:' + genre.color + '"></i>' + esc(genre.label) + '</span><span class="badge badge--dur">seed ' + scenario.seed + '</span></div>' +
      '</div><div class="card__body"><div class="card__text"><h3 class="card__name">' + esc(scenario.name) + '</h3>' +
      '<p class="card__id">' + esc(scenario.id) + '</p><p class="card__tags"><span>' + game.story.mainQuest.steps.length +
      ' main steps</span><span>' + scenario.variants.length + ' seed variants</span></p></div></div>';
    renderGameTo(art.querySelector('canvas'), game, 640, 360, 'lore');
    art.addEventListener('click', function () { open(scenario, game); });
    art.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(scenario, game); }
    });
    return art;
  }

  function count() { return window.FullGameLab.scenarios.length + 1; }

  function buildCard() {
    var grid = el('fullgame-grid');
    if (!grid) return;
    grid.innerHTML = '';
    var scenarios = window.FullGameLab.scenarios;
    scenarios.forEach(function (scenario) { grid.appendChild(scenarioCard(scenario)); });
    el('nav-fullgame-count').textContent = String(count());
    el('fullgame-count').textContent = scenarios.length + ' seeded scenarios · 1 custom generator · ' + window.FullGameLab.genres.length + ' genres';
    var art = document.createElement('article');
    art.className = 'card algo-card world-card fullgame-card';
    art.tabIndex = 0;
    art.setAttribute('role', 'button');
    art.setAttribute('aria-label', 'Open Full World parameters');
    art.innerHTML =
      '<div class="card__stage"><canvas width="640" height="360" aria-hidden="true"></canvas>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:#f2cf73"><i class="dot" style="--c:#f2cf73"></i>FULL WORLD</span><span class="badge badge--dur" id="fullgame-card-stats">seed —</span></div>' +
      '</div>' +
      '<div class="world-card-actions">' +
        '<button class="btn btn--sm" type="button" data-fullgame-regen>Generate</button>' +
        '<button class="btn btn--primary btn--sm" type="button" data-fullgame-reseed>Generate + seed</button>' +
      '</div>' +
      '<div class="card__body"><div class="card__text"><h3 class="card__name">Custom World Generator</h3><p class="card__id">full-world</p>' +
      '<p class="card__tags"><span>raw world</span><span>lore mode</span><span>seeded map</span></p></div></div>';
    cardCanvas = art.querySelector('canvas');
    art.addEventListener('click', function () { open(); });
    art.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(); }
    });
    art.querySelector('[data-fullgame-regen]').addEventListener('click', function (ev) {
      ev.stopPropagation();
      regen(false);
    });
    art.querySelector('[data-fullgame-reseed]').addEventListener('click', function (ev) {
      ev.stopPropagation();
      regen(true);
    });
    grid.appendChild(art);
    generate();
  }

  function slider(label, key, min, max, step, group) {
    var p = ensureParams();
    var value = group === 'weights' ? p.weights[key] : p[key];
    return '<label class="ctl dungeon-ctl world-ctl"><span>' + label + ' <b data-fullgame-val="' + key + '">' + value + '</b></span>' +
      '<input type="range" data-fullgame-param="' + key + '" data-fullgame-group="' + (group || '') + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '"></label>';
  }
  function selectRow(label, key, options) {
    var p = ensureParams();
    return '<label class="ctl noise-ctl world-ctl"><span>' + label + '</span><select data-fullgame-select="' + key + '">' +
      options.map(function (opt) {
        return '<option value="' + opt.id + '"' + (p[key] === opt.id ? ' selected' : '') + '>' + esc(opt.label) + '</option>';
      }).join('') + '</select></label>';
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
  function refreshMode() {
    if (cardGame && cardCanvas) {
      renderGameTo(cardCanvas, cardGame, 640, 360, viewMode);
      updateCardMeta(cardGame);
    }
    if (openState) {
      renderFrame();
      updateDrawerMeta();
      updateStory();
      updateJSON();
    }
  }
  function buildParams() {
    var host = el('fg-params');
    if (!host) return;
    var p = ensureParams();
    var loreToggle = '<div class="ctl world-mode-toggle"><span>Display mode</span><div class="leveldesign-mode" role="group" aria-label="World or lore display">' +
      '<button type="button" data-fullgame-view="world" class="' + (viewMode === 'world' ? 'is-on' : '') + '">World</button>' +
      '<button type="button" data-fullgame-view="lore" class="' + (viewMode === 'lore' ? 'is-on' : '') + '">Lore</button>' +
      '</div></div>';
    var noiseRows =
      selectRow('Noise A', 'noiseA', window.WorldLab.noises) +
      selectRow('Noise B', 'noiseB', window.WorldLab.noises) +
      slider('Noise blend · 0=A / 100=B', 'noiseMix', 0, 100, 1) +
      slider('Region scale', 'regionScale', 1.5, 7, 0.1);
    var mode = p.dungeonMode;
    var modeToggle = '<div class="ctl world-mode-toggle"><span>Dungeon / village mode</span><div class="leveldesign-mode" role="group" aria-label="Dungeon mode">' +
      '<button type="button" data-fullgame-mode="entrances" class="' + (mode === 'entrances' ? 'is-on' : '') + '">Entrances</button>' +
      '<button type="button" data-fullgame-mode="integrated" class="' + (mode === 'integrated' ? 'is-on' : '') + '">Integrated</button>' +
      '</div></div>';
    var worldRows = modeToggle +
      slider('Map size', 'worldSize', 128, 256, 32) +
      slider('Points of interest', 'poi', 4, 12, 1) +
      slider('Path width', 'pathWidth', 1, 3, 1) +
      slider('POI enclosure', 'enclosure', 0, 100, 5) +
      slider('Water near POI', 'water', 0, 100, 5) +
      slider('Dungeon count', 'dungeonCount', 1, 4, 1) +
      slider('Village count', 'villageCount', 1, 3, 1);
    var questRows = '';
    if (viewMode === 'lore') {
      var genreSelect = '<label class="ctl noise-ctl world-ctl"><span>Scenario type</span><select data-fullgame-select="genre">' +
        window.FullGameLab.genres.map(function (g) {
          return '<option value="' + g.id + '"' + (p.genre === g.id ? ' selected' : '') + '>' + esc(g.label) + '</option>';
        }).join('') + '</select></label>';
      questRows = genreSelect +
        slider('Main quest steps', 'mainSteps', 4, 8, 1) +
        slider('Side quests', 'sideQuests', 1, 4, 1) +
        slider('Steps per side quest', 'sideSteps', 2, 3, 1);
    }
    var biomeRows = window.WorldLab.biomes.map(function (b) {
      return '<div class="world-biome-row" style="--c:' + b.color + '"><i></i>' + slider(b.label + ' presence', b.key, 0, 100, 1, 'weights') + '</div>';
    }).join('');
    host.innerHTML =
      '<div class="controls world-controls">' + loreToggle + noiseRows + worldRows + questRows + '</div>' +
      '<div class="world-weight-head"><span>Biome presence</span><b id="fg-weight-total">100%</b></div>' +
      '<div class="world-biome-controls">' + biomeRows + '</div>';
    host.querySelectorAll('[data-fullgame-view]').forEach(function (button) {
      button.addEventListener('click', function () {
        viewMode = button.dataset.fullgameView;
        buildParams();
        refreshMode();
      });
    });
    host.querySelectorAll('[data-fullgame-select]').forEach(function (select) {
      select.addEventListener('change', function () {
        ensureParams()[select.dataset.fullgameSelect] = select.value;
        schedule(20);
      });
    });
    host.querySelectorAll('[data-fullgame-mode]').forEach(function (button) {
      button.addEventListener('click', function () {
        ensureParams().dungeonMode = button.dataset.fullgameMode;
        host.querySelectorAll('[data-fullgame-mode]').forEach(function (b) {
          b.classList.toggle('is-on', b === button);
        });
        schedule(20);
      });
    });
    host.querySelectorAll('input[data-fullgame-param]').forEach(function (input) {
      input.addEventListener('input', function () {
        var key = input.dataset.fullgameParam;
        var value = Number(input.value);
        if (input.dataset.fullgameGroup === 'weights') {
          normalizeWeights(key, value);
          updateWeightControls(host);
        } else {
          ensureParams()[key] = value;
          var out = host.querySelector('[data-fullgame-val="' + key + '"]');
          if (out) out.textContent = input.value;
        }
        schedule(100);
      });
    });
  }

  function updateWeightControls(host) {
    var weights = ensureParams().weights;
    var total = 0;
    weightKeys().forEach(function (key) { total += weights[key]; });
    host.querySelectorAll('input[data-fullgame-group="weights"]').forEach(function (input) {
      var key = input.dataset.fullgameParam;
      input.value = weights[key];
      var out = host.querySelector('[data-fullgame-val="' + key + '"]');
      if (out) out.textContent = weights[key];
    });
    var totalEl = el('fg-weight-total');
    if (totalEl) totalEl.textContent = total + '%';
  }

  function updateDrawerMeta() {
    if (!activeGame) return;
    var size = activeGame.world.width + '×' + activeGame.world.height;
    if (activeScenario) {
      el('fg-stats').textContent = size + ' · seed ' + activeGame.seed + ' · ' + activeGame.story.genreLabel;
      el('fg-name').textContent = activeScenario.name;
      el('fg-desc').textContent = activeScenario.description;
    } else if (viewMode === 'world') {
      el('fg-stats').textContent = activeGame.world.width + '×' + activeGame.world.height + ' · seed ' + seed + ' · raw world · ' + ensureParams().noiseA + (ensureParams().noiseMix ? ' + ' + ensureParams().noiseB : '');
      el('fg-name').textContent = 'Raw World';
      el('fg-desc').textContent = 'A seeded multi-biome world map without quest or story overlays.';
    } else {
      el('fg-stats').textContent = activeGame.world.width + '×' + activeGame.world.height + ' · seed ' + seed + ' · ' + activeGame.story.genreLabel + ' · ' + activeGame.story.mainQuest.steps.length + ' main / ' + activeGame.story.sideQuests.length + ' side quests';
      el('fg-name').textContent = activeGame.story.title;
      el('fg-desc').textContent = activeGame.story.logline;
    }
  }
  function posText(p) {
    return '<span class="fullgame-pos">(' + Math.round(p.x) + ',' + Math.round(p.y) + ')</span>';
  }
  function updateStory() {
    var host = el('fg-story');
    if (!host || !activeGame) return;
    if (!activeScenario && viewMode === 'world') {
      host.hidden = true;
      host.innerHTML = '';
      return;
    }
    host.hidden = false;
    var story = activeGame.story;
    var placements = activeGame.placements;
    var main = story.mainQuest.steps.map(function (step, i) {
      var pos = placements.main[i] || { x: 0, y: 0 };
      var label = i === 0 ? ' · player start' : i === story.mainQuest.steps.length - 1 ? ' · game finale' : '';
      return '<li><b>' + esc(step.title) + '</b> ' + posText(pos) + '<em>' + label + '</em><p>' + esc(step.objective) + '</p></li>';
    }).join('');
    var sides = story.sideQuests.map(function (quest, qi) {
      var place = placements.sides[qi];
      var steps = quest.steps.map(function (step, si) {
        var pos = place && place.steps[si] ? place.steps[si] : { x: 0, y: 0 };
        return '<li><b>' + quest.letter + step.index + ' · ' + esc(step.title) + '</b> ' + posText(pos) + '<p>' + esc(step.objective) + '</p></li>';
      }).join('');
      return '<div class="fullgame-side"><h4>Side quest ' + quest.letter + ' — ' + esc(quest.title) + '</h4><p class="fullgame-reward">Reward: ' + esc(quest.reward) + '</p><ol>' + steps + '</ol></div>';
    }).join('');
    host.innerHTML =
      '<section class="fullgame-story-block"><h3>Main quest</h3><ol>' + main + '</ol></section>' +
      '<section class="fullgame-story-block"><h3>Side quests</h3>' + sides + '</section>' +
      (activeScenario ? '<section class="fullgame-story-block"><h3>Points of interest</h3><ul>' +
        activeGame.world.pois.map(function (poi) {
          return '<li>' + esc(poi.type) + ' ' + posText(poi) + '</li>';
        }).join('') + '</ul></section>' : '');
  }

  function jsonText() {
    if (!activeGame) return '{}';
    if (!activeScenario && viewMode === 'world') return JSON.stringify(window.WorldLab.serialize(activeGame.world), null, 2);
    return JSON.stringify(window.FullGameLab.serialize(activeGame), null, 2);
  }
  function updateJSON() {
    var out = el('fg-json');
    if (out) out.textContent = jsonText();
  }
  function snippet() {
    var call = activeScenario ?
      'const game = FullGameLab.generateScenario(' + JSON.stringify(activeScenario.id) + ', ' + activeGame.seed + ');\n' :
      'const params = ' + JSON.stringify(ensureParams(), null, 2) + ';\n' +
      'const game = FullGameLab.generate(' + seed + ', params);\n';
    return '<script src="web/js/algos/core.js"><\/script>\n' +
      '<script src="web/js/algos/dungeon.js"><\/script>\n' +
      '<script src="web/js/dungeons/dungeons.js"><\/script>\n' +
      '<script src="web/js/biomes/biomes.js"><\/script>\n' +
      '<script src="web/js/villages/villages.js"><\/script>\n' +
      '<script src="web/js/noise/noise.js"><\/script>\n' +
      '<script src="web/js/world/world.js"><\/script>\n' +
      '<script src="web/js/fullgame/fullgame.js"><\/script>\n<script>\n' +
      call +
      '// game.story.mainQuest.steps, game.placements, game.world.tiles\n' +
      '<\/script>';
  }

  function buildScenarioParams() {
    var host = el('fg-params');
    var p = activeGame.params;
    var scenario = activeScenario;
    host.innerHTML =
      '<div class="ctl"><span>Scenario seeds</span><div class="seedrow fullgame-seeds" role="group" aria-label="Scenario seeds">' +
      [scenario.seed].concat(scenario.variants).map(function (value) {
        var current = value === activeGame.seed;
        return '<button type="button" class="btn btn--sm" data-fg-seed="' + value +
          '" aria-pressed="' + current + '">' +
          (value === scenario.seed ? 'Canonical ' : 'Variant ') + value + '</button>';
      }).join('') +
      '</div></div><p class="mono dim">' + esc(activeGame.story.genreLabel) + ' · ' + p.worldSize + '×' + p.worldSize +
      ' · ' + p.dungeonMode + ' · ' + p.dungeonCount + ' dungeons · ' + p.villageCount + ' villages</p>';
    host.querySelectorAll('[data-fg-seed]').forEach(function (button) {
      button.addEventListener('click', function () {
        var value = Number(button.dataset.fgSeed);
        if (value === activeGame.seed) return;
        showGame(window.FullGameLab.generateScenario(scenario.id, value));
        host.querySelector('[data-fg-seed="' + value + '"]').focus();
      });
    });
  }

  function showGame(game) {
    activeGame = game;
    el('fg-seed-input').value = game.seed;
    el('fg-code').textContent = snippet();
    resetPlay(game);
    renderFrame();
    updateDrawerMeta();
    if (activeScenario) buildScenarioParams();
    updateStory();
    updateJSON();
  }

  function open(scenario, canonicalGame) {
    if (!drawer) return;
    var game = canonicalGame || cardGame || generate();
    if (!game) return;
    openState = true;
    activeScenario = scenario || null;
    el('fg-id').textContent = scenario ? scenario.id : 'full-world';
    el('fg-custom-seed').hidden = !!scenario;
    el('fg-quick-regen').hidden = !!scenario;
    el('fg-quick-reseed').hidden = !!scenario;
    if (!scenario) buildParams();
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    el('fgscrim').hidden = false;
    document.body.classList.add('no-scroll');
    showGame(game);
  }
  function close() {
    if (!drawer) return;
    stopPlay();
    openState = false;
    activeScenario = null;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    el('fgscrim').hidden = true;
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
    a.download = (activeScenario ? activeScenario.id : 'full-world-' + viewMode) +
      '-seed-' + activeGame.seed + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }

  function wire() {
    drawer = el('fullgamedrawer');
    canvas = el('fg-canvas');
    if (!drawer || !canvas) return;
    el('fg-close').addEventListener('click', close);
    el('fgscrim').addEventListener('click', close);
    el('fg-quick-regen').addEventListener('click', function () { regen(false); });
    el('fg-quick-reseed').addEventListener('click', function () { regen(true); });
    el('fg-copy-json').addEventListener('click', function () { copyText(jsonText()); });
    el('fg-copy-code').addEventListener('click', function () { copyText(el('fg-code').textContent); });
    el('fg-download').addEventListener('click', downloadJSON);
    el('fg-seed-input').addEventListener('change', function (ev) {
      if (activeScenario) return;
      seed = Math.max(0, Math.round(Number(ev.target.value) || 0));
      ev.target.value = seed;
      generate();
    });
    el('fg-play').addEventListener('click', togglePlay);
    canvas.addEventListener('pointerdown', function (ev) {
      if (!play || !play.active) return;
      play.pointerId = ev.pointerId;
      play.pointerStartX = ev.clientX;
      play.pointerStartY = ev.clientY;
      play.touchX = 0;
      play.touchY = 0;
      canvas.setPointerCapture(ev.pointerId);
      ev.preventDefault();
    });
    canvas.addEventListener('pointermove', function (ev) {
      if (!play || !play.active || play.pointerId !== ev.pointerId) return;
      var dx = ev.clientX - play.pointerStartX;
      var dy = ev.clientY - play.pointerStartY;
      var len = Math.sqrt(dx * dx + dy * dy);
      if (len < 8) {
        play.touchX = 0;
        play.touchY = 0;
      } else {
        play.touchX = dx / len;
        play.touchY = dy / len;
      }
      ev.preventDefault();
    });
    function endPointer(ev) {
      if (!play || play.pointerId !== ev.pointerId) return;
      play.pointerId = null;
      play.touchX = 0;
      play.touchY = 0;
    }
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);
    document.addEventListener('keydown', function (ev) {
      if (!play || !play.active) return;
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
      var key = ev.key.toLowerCase();
      if (key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright' || key === 'w' || key === 'a' || key === 's' || key === 'd') {
        play.keys[key] = true;
        ev.preventDefault();
      }
    });
    document.addEventListener('keyup', function (ev) {
      if (!play || !play.active) return;
      var key = ev.key.toLowerCase();
      if (key in play.keys) {
        play.keys[key] = false;
        ev.preventDefault();
      }
    });
    el('fg-full').addEventListener('click', function () {
      drawer.querySelector('.drawer__preview').classList.toggle('is-fullscreen');
      renderFrame();
    });
    window.addEventListener('resize', function () {
      if (openState) renderFrame();
    });
    window.addEventListener('orientationchange', function () {
      if (openState) setTimeout(renderFrame, 80);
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

  window.FullGameLabUI = {
    mount: mount,
    setActive: setActive,
    regenerate: regen,
    playState: function () { return play; },
    count: count
  };
})();
