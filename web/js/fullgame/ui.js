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
  var openState = false;
  var timer = null;

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ensureParams() {
    if (!params) params = window.FullGameLab.defaults();
    return params;
  }
  function renderGameTo(cv, game, w, h) {
    cv.width = w;
    cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    window.FullGameLab.renderGame(ctx, w, h, game);
  }
  function generate() {
    if (!window.FullGameLab || !window.WorldLab || !window.BiomeLab || !window.DungeonLab || !(window.ALGO && window.ALGO.util)) {
      setTimeout(generate, 80);
      return null;
    }
    var game = window.FullGameLab.generate(seed, ensureParams());
    cardGame = game;
    if (cardCanvas) renderGameTo(cardCanvas, game, 640, 360);
    updateCardMeta(game);
    if (openState && canvas) {
      activeGame = game;
      renderGameTo(canvas, game, 800, 450);
      updateDrawerMeta();
      updateStory();
      updateJSON();
    }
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
    var input = el('fg-seed-input');
    if (input) input.value = seed;
    generate();
  }

  function updateCardMeta(game) {
    var stats = el('fullgame-card-stats');
    if (!stats || !game) return;
    stats.textContent = game.story.mainQuest.steps.length + ' main steps · seed ' + seed;
    var rail = el('nav-fullgame-count');
    if (rail) rail.textContent = '1';
    var count = el('fullgame-count');
    if (count) count.textContent = '1 seeded story map · ' + window.FullGameLab.genres.length + ' genres';
  }

  function buildCard() {
    var grid = el('fullgame-grid');
    if (!grid) return;
    grid.innerHTML = '';
    var art = document.createElement('article');
    art.className = 'card algo-card world-card fullgame-card';
    art.tabIndex = 0;
    art.setAttribute('role', 'button');
    art.setAttribute('aria-label', 'Open Full Game parameters');
    art.innerHTML =
      '<div class="card__stage"><canvas width="640" height="360" aria-hidden="true"></canvas>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:#f2cf73"><i class="dot" style="--c:#f2cf73"></i>FULL GAME</span><span class="badge badge--dur" id="fullgame-card-stats">seed —</span></div>' +
      '</div>' +
      '<div class="world-card-actions">' +
        '<button class="btn btn--sm" type="button" data-fullgame-regen>Generate</button>' +
        '<button class="btn btn--primary btn--sm" type="button" data-fullgame-reseed>Generate + seed</button>' +
      '</div>' +
      '<div class="card__body"><div class="card__text"><h3 class="card__name">Full Game Story</h3><p class="card__id">full-game</p>' +
      '<p class="card__tags"><span>main quest</span><span>side quests</span><span>world map</span></p></div></div>';
    cardCanvas = art.querySelector('canvas');
    art.addEventListener('click', open);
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

  function slider(label, key, min, max, step) {
    var p = ensureParams();
    return '<label class="ctl dungeon-ctl world-ctl"><span>' + label + ' <b data-fullgame-val="' + key + '">' + p[key] + '</b></span>' +
      '<input type="range" data-fullgame-param="' + key + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + p[key] + '"></label>';
  }
  function buildParams() {
    var host = el('fg-params');
    if (!host) return;
    var p = ensureParams();
    var genreSelect = '<label class="ctl noise-ctl world-ctl"><span>Scenario type</span><select data-fullgame-select="genre">' +
      window.FullGameLab.genres.map(function (g) {
        return '<option value="' + g.id + '"' + (p.genre === g.id ? ' selected' : '') + '>' + esc(g.label) + '</option>';
      }).join('') + '</select></label>';
    var mode = p.dungeonMode;
    var modeToggle = '<div class="ctl world-mode-toggle"><span>Dungeon / village mode</span><div class="leveldesign-mode" role="group" aria-label="Dungeon mode">' +
      '<button type="button" data-fullgame-mode="entrances" class="' + (mode === 'entrances' ? 'is-on' : '') + '">Entrances</button>' +
      '<button type="button" data-fullgame-mode="integrated" class="' + (mode === 'integrated' ? 'is-on' : '') + '">Integrated</button>' +
      '</div></div>';
    host.innerHTML = '<div class="controls world-controls">' + genreSelect + modeToggle +
      slider('World size', 'worldSize', 128, 224, 32) +
      slider('Main quest steps', 'mainSteps', 4, 8, 1) +
      slider('Side quests', 'sideQuests', 1, 4, 1) +
      slider('Steps per side quest', 'sideSteps', 2, 3, 1) +
      '</div>';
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
        ensureParams()[key] = Number(input.value);
        var out = host.querySelector('[data-fullgame-val="' + key + '"]');
        if (out) out.textContent = input.value;
        schedule(100);
      });
    });
  }

  function updateDrawerMeta() {
    if (!activeGame) return;
    el('fg-stats').textContent = activeGame.world.width + '×' + activeGame.world.height + ' · seed ' + seed + ' · ' + activeGame.story.genreLabel + ' · ' + activeGame.story.mainQuest.steps.length + ' main / ' + activeGame.story.sideQuests.length + ' side quests';
    el('fg-name').textContent = activeGame.story.title;
    el('fg-desc').textContent = activeGame.story.logline;
  }
  function posText(p) {
    return '<span class="fullgame-pos">(' + Math.round(p.x) + ',' + Math.round(p.y) + ')</span>';
  }
  function updateStory() {
    var host = el('fg-story');
    if (!host || !activeGame) return;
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
      '<section class="fullgame-story-block"><h3>Side quests</h3>' + sides + '</section>';
  }

  function jsonText() {
    if (!activeGame) return '{}';
    return JSON.stringify(window.FullGameLab.serialize(activeGame), null, 2);
  }
  function updateJSON() {
    var out = el('fg-json');
    if (out) out.textContent = jsonText();
  }
  function snippet() {
    return '<script src="web/js/algos/core.js"><\/script>\n' +
      '<script src="web/js/algos/dungeon.js"><\/script>\n' +
      '<script src="web/js/dungeons/dungeons.js"><\/script>\n' +
      '<script src="web/js/biomes/biomes.js"><\/script>\n' +
      '<script src="web/js/villages/villages.js"><\/script>\n' +
      '<script src="web/js/noise/noise.js"><\/script>\n' +
      '<script src="web/js/world/world.js"><\/script>\n' +
      '<script src="web/js/fullgame/fullgame.js"><\/script>\n<script>\n' +
      'const params = ' + JSON.stringify(ensureParams(), null, 2) + ';\n' +
      'const game = FullGameLab.generate(' + seed + ', params);\n' +
      '// game.story.mainQuest.steps, game.placements, game.world.tiles\n' +
      '<\/script>';
  }

  function open() {
    if (!drawer) return;
    openState = true;
    activeGame = cardGame || generate();
    if (!activeGame) return;
    el('fg-seed-input').value = seed;
    el('fg-code').textContent = snippet();
    buildParams();
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    el('fgscrim').hidden = false;
    document.body.classList.add('no-scroll');
    renderGameTo(canvas, activeGame, 800, 450);
    updateDrawerMeta();
    updateStory();
    updateJSON();
  }
  function close() {
    if (!drawer) return;
    openState = false;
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
    a.download = 'full-game-seed-' + seed + '.json';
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
      seed = Math.max(0, Math.round(Number(ev.target.value) || 0));
      ev.target.value = seed;
      generate();
    });
    el('fg-full').addEventListener('click', function () {
      drawer.querySelector('.drawer__preview').classList.toggle('is-fullscreen');
      if (activeGame) renderGameTo(canvas, activeGame, 800, 450);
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
    count: function () { return 1; }
  };
})();
