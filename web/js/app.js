/* ============================================================================
   ASSET BOOK — catalog UI
   Vanilla JS, one rAF for every preview canvas, English by default.
   ========================================================================== */
(function () {
  'use strict';

  var MANIFEST = window.EFFECT_MANIFEST || { effects: [], categories: [], stats: {} };
  var EFFECTS = MANIFEST.effects || [];
  var CATS = MANIFEST.categories || [];
  var I18N = window.AssetBookI18n;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(str) {
    return String(str).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch (err) { /* storage blocked */ }
    return null;
  }
  function readJSON(key, fallback) {
    try { return JSON.parse(store(key) || 'null') || fallback; } catch (err) { return fallback; }
  }
  function sessionGet(key, fallback) {
    try {
      var raw = sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) { return fallback; }
  }
  function sessionSet(key, value) {
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* ignore */ }
  }

  var catMap = new Map(CATS.map(function (c) { return [c.key, c]; }));
  var effectMap = new Map(EFFECTS.map(function (e) { return [e.id, e]; }));

  var LANG = store('assetbook:lang') || 'en';
  I18N.set(LANG);

  function t(key, vars) { return I18N.t(key, vars); }
  function fmtDur(d) {
    var s = Number(d).toFixed(2);
    return LANG === 'fr' ? s.replace('.', ',') : s;
  }

  var storedMotion = store('assetbook:motion');
  var prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var state = {
    q: '',
    motion: storedMotion ? storedMotion === '1' : !prefersReducedMotion,
    favs: new Set(sessionGet('assetbook:favs', [])),
    bg: store('assetbook:bg') || 'night',
    damage: store('assetbook:damage') !== '0',
    sound: store('assetbook:sound') === '1',
    levels: Math.max(0, Math.min(12, Number(store('assetbook:levels') || 0) || 0)),
    levelSeed: Number(store('assetbook:levelseed') || 20261201) || 20261201,
    view: '2d',
    tiers: (function () {
      try {
        var v = JSON.parse(store('assetbook:tiers') || 'null');
        return Array.isArray(v) && v.length ? v : null;
      } catch (err) { return null; }
    })()
  };

  var view = { list: EFFECTS.slice() };
  var players = new Map();
  var inView = new Set();
  var cards = new Map();
  var cardLevels = {};
  var drawer = { open: false, effect: null, player: null, lastFocus: null, phase: 'full', returnHash: '#/', fxDepth: 0, fxHasOrigin: false };
  var initialRoute = true;

  var grid = $('#grid');
  var emptyEl = $('#empty');
  var searchEl = $('#search');
  var motionBtn = $('#motion');
  var langEl = $('#lang');
  var levelsEl = $('#levels');
  var levelsVal = $('#levels-val');
  var levelerEl = $('#leveler');
  var shuffleBtn = $('#shuffle');
  var exportBtn = $('#levels-export');
  var dEl = $('#drawer');
  var scrim = $('#scrim');
  var railEl = $('.rail');
  var navToggle = $('#nav-toggle');
  var navBackdrop = $('#nav-backdrop');
  var navActiveDot = $('#nav-active-dot');
  var navActiveLabel = $('#nav-active-label');
  var canvasD = $('#d-canvas');
  var toastEl = $('#toast');
  var observed = [];
  var dragId = null;
  var dragAfter = false;

  /* ------------------------------------------------------------ language -- */
  function applyStaticLang() {
    document.documentElement.lang = LANG;
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-placeholder]').forEach(function (el) { el.placeholder = t(el.dataset.i18nPlaceholder); });
    $$('[data-i18n-title]').forEach(function (el) { el.title = t(el.dataset.i18nTitle); });
    langEl.value = LANG;

    $('#rail-note').textContent = t('rail.note', { n: EFFECTS.length, c: CATS.length });
    $('#foot-stats').textContent = t('foot', { n: EFFECTS.length, c: CATS.length });
    $('#v-colors').textContent = t('ctl.default');
    $('#v-spread').textContent = t('drawer.px', { n: Number($('#d-spread').value) });

    cards.forEach(function (card, id) {
      var e = effectMap.get(id);
      var label = card.querySelector('[data-cat-label]');
      if (label && e) label.textContent = t('cat.' + e.category);
    });
    $$('.level[data-level]').forEach(function (sec) {
      var lv = Number(sec.dataset.level);
      var head = sec.querySelector('.level__head > span');
      if (lv && head) head.textContent = t('level', { n: lv });
    });
    updateLevelUI();
    if (state.view === 'voxel') {
      $('#view-title').textContent = t('voxel.title');
      $('#view-sub').textContent = t('voxel.subtitle');
      var vn = (window.VOXEL_MANIFEST && VOXEL_MANIFEST.blocks) ? VOXEL_MANIFEST.blocks.length : 0;
      $('#rail-note').textContent = vn + ' blocks · 16×16';
    }
    if (state.view === 'gameplay') {
      $('#view-title').textContent = t('gameplay.title');
      $('#view-sub').textContent = t('gameplay.subtitle');
      $('#rail-note').textContent = t('gameplay.count', { n: window.GameplayLabUI ? GameplayLabUI.count() : 0 });
    }
    if (drawer.effect) {
      $('#d-cat').textContent = t('cat.' + drawer.effect.category).toUpperCase();
      $('#d-cat').style.color = (catMap.get(drawer.effect.category) || {}).color || 'var(--dim)';
      updateImpactPanel();
    }
    applyFilter();
    syncMobileNavToggle();
  }

  function setMobileNavOpen(open) {
    if (!railEl || !navToggle) return;
    var next = !!open;
    railEl.classList.toggle('is-nav-open', next);
    navToggle.setAttribute('aria-expanded', String(next));
    if (navBackdrop) navBackdrop.hidden = !next;
  }

  function syncMobileNavToggle() {
    var active = document.querySelector('.nav .nav__item.is-active');
    if (!active) return;
    var labelEl = active.querySelector('.nav__name > span');
    var dotEl = active.querySelector('.dot');
    if (navActiveLabel && labelEl) navActiveLabel.textContent = labelEl.textContent;
    if (navActiveDot && dotEl) {
      var c = dotEl.style.getPropertyValue('--c');
      if (c) navActiveDot.style.setProperty('--c', c);
    }
  }

  function buildLangSelect() {
    langEl.innerHTML = I18N.langs.map(function (l) {
      return '<option value="' + l.key + '">' + esc(l.label) + '</option>';
    }).join('');
    langEl.value = LANG;
    langEl.addEventListener('change', function () {
      LANG = langEl.value;
      I18N.set(LANG);
      store('assetbook:lang', LANG);
      applyStaticLang();
    });
  }

  /* ------------------------------------------------------------- cards ---- */
  function assetBase() {
    return location.pathname.indexOf('/web/') >= 0 ? '../' : '';
  }

  function cardHTML(e) {
    var cat = catMap.get(e.category) || { label: e.category, color: '#888' };
    var tags = (e.tags || []).slice(0, 3).map(function (tag) { return '<span>' + esc(tag) + '</span>'; }).join('');
    return '' +
      '<button class="card__open" type="button" aria-label="Inspect ' + esc(e.name) + '"></button>' +
      '<div class="card__stage">' +
        '<canvas width="640" height="360" aria-hidden="true"></canvas>' +
        '<div class="card__badges">' +
          '<span class="badge badge--cat" style="--c:' + cat.color + '">' +
            '<i class="dot" style="--c:' + cat.color + '"></i><span data-cat-label>' + esc(t('cat.' + e.category)) + '</span>' +
          '</span>' +
          '<span class="badge badge--dur">' + fmtDur(e.duration) + ' s</span>' +
        '</div>' +
        '<button class="card__fav" type="button" aria-label="Favourite" aria-pressed="false" title="Favourite">★</button>' +
        '<button class="card__replay" type="button" aria-label="Replay" title="Replay">↻</button>' +
      '</div>' +
      '<div class="card__body">' +
        (e.icon ? '<div class="card__thumb"><img src="' + assetBase() + esc(e.icon) + '" alt="" loading="lazy"></div>' : '') +
        '<div class="card__text">' +
          '<h3 class="card__name">' + esc(e.name) + '</h3>' +
          '<p class="card__id">' + esc(e.id) + '</p>' +
          '<p class="card__tags">' + tags + '</p>' +
        '</div>' +
      '</div>';
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function saveTiers() {
    try { store('assetbook:tiers', JSON.stringify(state.tiers || [])); } catch (err) {}
  }

  /* Shuffle the effects, then split them into uneven tiers of N-2..N skills. */
  function generateTiers() {
    var ids = EFFECTS.map(function (e) { return e.id; });
    var rnd = mulberry32(state.levelSeed);
    for (var i = ids.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var tmp = ids[i];
      ids[i] = ids[j];
      ids[j] = tmp;
    }
    var lo = Math.max(1, state.levels - 2);
    var hi = state.levels;
    var out = [];
    var idx = 0;
    while (idx < ids.length) {
      var left = ids.length - idx;
      var size;
      if (left <= hi) {
        size = left;
      } else {
        size = lo + Math.floor(rnd() * (hi - lo + 1));
        if (left - size > 0 && left - size < lo) size = Math.max(lo, left - lo);
      }
      out.push(ids.slice(idx, idx + size));
      idx += size;
    }
    if (out.length > 1 && out[out.length - 1].length < 2) {
      var tail = out.pop();
      out[out.length - 1] = out[out.length - 1].concat(tail);
    }
    state.tiers = out;
    saveTiers();
    return out;
  }

  function levelPlan() {
    if (!state.levels) return null;
    var rows = state.tiers;
    if (!Array.isArray(rows) || !rows.length) rows = generateTiers();
    var seen = {};
    var idRows = [];
    rows.forEach(function (row) {
      if (!Array.isArray(row)) return;
      var clean = row.filter(function (id) {
        if (!effectMap.has(id) || seen[id]) return false;
        seen[id] = 1;
        return true;
      });
      idRows.push(clean);
    });
    var missing = [];
    EFFECTS.forEach(function (e) { if (!seen[e.id]) missing.push(e.id); });
    if (missing.length) {
      if (!idRows.length) idRows.push([]);
      idRows[idRows.length - 1] = idRows[idRows.length - 1].concat(missing);
    }
    idRows = idRows.filter(function (row) { return row.length; });
    if (!idRows.length) return null;
    state.tiers = idRows;
    return idRows.map(function (row) {
      return row.map(function (id) { return effectMap.get(id); });
    });
  }

  /* Drag & drop: move a card inside its tier or into another one. */
  function moveCardTo(id, targetId, after, tierIndex) {
    if (!state.tiers) return;
    var fromTier = -1;
    var fromIdx = -1;
    state.tiers.forEach(function (row, ti) {
      var ix = row.indexOf(id);
      if (ix !== -1) { fromTier = ti; fromIdx = ix; }
    });
    if (fromTier === -1) return;

    if (targetId) {
      var toTier = -1;
      var toIdx = -1;
      state.tiers.forEach(function (row, ti) {
        var ix = row.indexOf(targetId);
        if (ix !== -1) { toTier = ti; toIdx = ix; }
      });
      if (toTier === -1) return;
      state.tiers[fromTier].splice(fromIdx, 1);
      toTier = -1;
      state.tiers.forEach(function (row, ti) {
        var ix = row.indexOf(targetId);
        if (ix !== -1) { toTier = ti; toIdx = ix; }
      });
      if (toTier === -1) return;
      state.tiers[toTier].splice(toIdx + (after ? 1 : 0), 0, id);
    } else {
      var ti2 = (tierIndex == null) ? state.tiers.length - 1 : tierIndex;
      state.tiers[fromTier].splice(fromIdx, 1);
      if (!state.tiers[ti2]) state.tiers[ti2] = [];
      state.tiers[ti2].push(id);
    }
    state.tiers = state.tiers.filter(function (row) { return row.length; });
    saveTiers();
    renderGrid();
  }

  function updateLevelUI() {
    levelsEl.value = String(state.levels);
    levelsVal.textContent = state.levels ? String(state.levels) : t('levels.off');
    levelerEl.classList.toggle('is-off', !state.levels);
  }

  /* ----------------------------------------------------------- views --- */
  function viewHash(viewName) {
    if (viewName === 'leveldesign') return '#/level-design';
    if (viewName === 'fullgame' || viewName === 'world') return '#/full-world';
    if (viewName === 'gameplay') return '#/gameplay';
    if (viewName === 'particles') return '#/particles';
    if (viewName === 'transitions') return '#/transitions';
    if (viewName === 'voxel') return '#/voxel';
    if (viewName === '3d') return '#/3d';
    if (viewName === 'proc3d') return '#/proc3d';
    if (viewName === 'algo') return '#/algo';
    if (viewName === 'noise') return '#/noise';
    if (viewName === 'sounds') return '#/sounds';
    if (viewName === 'shaders') return '#/shaders';
    if (viewName === 'icons') return '#/icons';
    if (viewName === 'mobs') return '#/mobs';
    return '#/';
  }

  function closeOverlayDrawers() {
    if (drawer.open) closeDrawer({ push: false });
    $$('.drawer.is-open').forEach(function (overlay) {
      if (overlay === dEl) return;
      var closeBtn = overlay.querySelector('[id$="-close"]');
      if (closeBtn) closeBtn.click();
      else {
        overlay.classList.remove('is-open');
        overlay.setAttribute('aria-hidden', 'true');
      }
    });
    $$('.scrim').forEach(function (overlayScrim) {
      if (overlayScrim !== scrim) overlayScrim.hidden = true;
    });
    document.body.classList.remove('no-scroll');
  }

  function setView(name, opts) {
    opts = opts || {};
    var previousView = state.view;
    state.view = name === 'leveldesign' ? 'leveldesign' : name === 'dungeons' ? 'leveldesign' : (name === 'fullgame' || name === 'fullworld' || name === 'world') ? 'fullgame' : name === 'gameplay' ? 'gameplay' : name === 'proc3d' ? 'proc3d' : name === 'voxel' ? 'voxel' : name === '3d' ? '3d' : name === 'algo' ? 'algo' : name === 'noise' ? 'noise' : name === 'sounds' ? 'sounds' : name === 'shaders' ? 'shaders' : name === 'icons' ? 'icons' : name === 'mobs' ? 'mobs' : name === 'particles' ? 'particles' : name === 'transitions' ? 'transitions' : '2d';
    if (previousView !== state.view) closeOverlayDrawers();
    var transitions = state.view === 'transitions';
    var particles = state.view === 'particles';
    var leveldesign = state.view === 'leveldesign';
    var world = state.view === 'world';
    var fullgame = state.view === 'fullgame';
    var gameplay = state.view === 'gameplay';
    var voxel = state.view === 'voxel';
    var three = state.view === '3d';
    var proc3d = state.view === 'proc3d';
    var algo = state.view === 'algo';
    var noise = state.view === 'noise';
    var sounds = state.view === 'sounds';
    var shaders = state.view === 'shaders';
    var icons = state.view === 'icons';
    var mobs = state.view === 'mobs';
    document.body.classList.toggle('view-transitions', transitions);
    document.body.classList.toggle('view-particles', particles);
    document.body.classList.toggle('view-leveldesign', leveldesign);
    document.body.classList.toggle('view-world', world);
    document.body.classList.toggle('view-fullgame', fullgame);
    document.body.classList.toggle('view-gameplay', gameplay);
    document.body.classList.toggle('view-voxel', voxel);
    document.body.classList.toggle('view-3d', three);
    document.body.classList.toggle('view-proc3d', proc3d);
    document.body.classList.toggle('view-algo', algo);
    document.body.classList.toggle('view-noise', noise);
    document.body.classList.toggle('view-sounds', sounds);
    document.body.classList.toggle('view-shaders', shaders);
    document.body.classList.toggle('view-icons', icons);
    document.body.classList.toggle('view-mobs', mobs);

    var transitionsView = $('#transitions-view');
    if (transitionsView) transitionsView.hidden = !transitions;
    var particlesView = $('#particles-view');
    if (particlesView) particlesView.hidden = !particles;
    var dungeonsView = $('#dungeons-view');
    if (dungeonsView) dungeonsView.hidden = !leveldesign;
    var worldView = $('#world-view');
    if (worldView) worldView.hidden = !world;
    var fullgameView = $('#fullgame-view');
    if (fullgameView) fullgameView.hidden = !fullgame;
    var gameplayView = $('#gameplay-view');
    if (gameplayView) gameplayView.hidden = !gameplay;
    var voxelView = $('#voxel-view');
    if (voxelView) voxelView.hidden = !voxel;
    var propsView = $('#props-view');
    if (propsView) propsView.hidden = !three;
    var proc3dView = $('#proc3d-view');
    if (proc3dView) proc3dView.hidden = !proc3d;
    var algoView = $('#algo-view');
    if (algoView) algoView.hidden = !algo;
    var noiseView = $('#noise-view');
    if (noiseView) noiseView.hidden = !noise;
    var soundsView = $('#sounds-view');
    if (soundsView) soundsView.hidden = !sounds;
    var shaderView = $('#shader-view');
    if (shaderView) shaderView.hidden = !shaders;
    var iconsView = $('#icons-view');
    if (iconsView) iconsView.hidden = !icons;
    var mobsView = $('#mobs-view');
    if (mobsView) mobsView.hidden = !mobs;

    var nav2d = $('#nav-2d');
    var navVox = $('#nav-voxel');
    var nav3d = $('#nav-3d');
    var navProc3d = $('#nav-proc3d');
    var navAlgo = $('#nav-algo');
    var navNoise = $('#nav-noise');
    var navSounds = $('#nav-sounds');
    var navWorld = $('#nav-world');
    var navFullgame = $('#nav-fullgame');
    var navGameplay = $('#nav-gameplay');
    var navShaders = $('#nav-shaders');
    var navIcons = $('#nav-icons');
    var navMobs = $('#nav-mobs');
    var navTransitions = $('#nav-transitions');
    var navParticles = $('#nav-particles');
    var navDungeons = $('#nav-dungeons');
    if (nav2d) {
      nav2d.classList.toggle('is-active', !transitions && !particles && !leveldesign && !world && !fullgame && !gameplay && !voxel && !three && !proc3d && !algo && !noise && !sounds && !shaders && !icons && !mobs);
      if (transitions || particles || leveldesign || world || fullgame || gameplay || voxel || three || proc3d || algo || noise || sounds || shaders || icons || mobs) nav2d.removeAttribute('aria-current'); else nav2d.setAttribute('aria-current', 'page');
    }
    if (navTransitions) navTransitions.classList.toggle('is-active', transitions);
    if (navParticles) navParticles.classList.toggle('is-active', particles);
    if (navDungeons) navDungeons.classList.toggle('is-active', leveldesign);
    if (navWorld) navWorld.classList.toggle('is-active', world);
    if (navFullgame) navFullgame.classList.toggle('is-active', fullgame);
    if (navGameplay) navGameplay.classList.toggle('is-active', gameplay);
    if (navVox) navVox.classList.toggle('is-active', voxel);
    if (nav3d) nav3d.classList.toggle('is-active', three);
    if (navProc3d) navProc3d.classList.toggle('is-active', proc3d);
    if (navAlgo) navAlgo.classList.toggle('is-active', algo);
    if (navNoise) navNoise.classList.toggle('is-active', noise);
    if (navSounds) navSounds.classList.toggle('is-active', sounds);
    if (navShaders) navShaders.classList.toggle('is-active', shaders);
    if (navIcons) navIcons.classList.toggle('is-active', icons);
    if (navMobs) navMobs.classList.toggle('is-active', mobs);

    $$('.nav .nav__item').forEach(function (item) {
      if (item.classList.contains('is-active')) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });
    syncMobileNavToggle();
    setMobileNavOpen(false);
    var activeNav = document.querySelector('.nav .nav__item.is-active');
    var navList = activeNav ? activeNav.closest('.nav') : null;
    if (activeNav && navList) {
      var navRect = navList.getBoundingClientRect();
      var activeRect = activeNav.getBoundingClientRect();
      var activeCenter = (activeRect.left + activeRect.right) / 2;
      var navCenter = (navRect.left + navRect.right) / 2;
      if (navList.scrollWidth > navList.clientWidth + 1) navList.scrollLeft += activeCenter - navCenter;
      activeCenter = (activeRect.top + activeRect.bottom) / 2;
      navCenter = (navRect.top + navRect.bottom) / 2;
      if (navList.scrollHeight > navList.clientHeight + 1) navList.scrollTop += activeCenter - navCenter;
    }

    if (leveldesign) {
      $('#view-title').textContent = 'Level design';
      $('#view-sub').textContent = 'Seeded 2D level tilemaps — dungeon layouts and full-map biomes using the square voxel sprites.';
      $('#rail-note').textContent = (window.LevelDesignUI ? LevelDesignUI.count() : 0) + ' maps · Donjon 2D + biomes';
      players.forEach(function (p) { p.pause(); });
      if (window.VoxelLab) window.VoxelLab.setActive(false);
      if (window.PropsLab) window.PropsLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(false);
      if (window.IconsLab) window.IconsLab.setActive(false);
      if (window.MobsLab) window.MobsLab.setActive(false);
    } else if (world) {
      $('#view-title').textContent = 'World';
      $('#view-sub').textContent = 'One seeded global multi-biome map — climate noise paints the regions, biome terrain fills them, dungeons and villages can be entrances or integrated.';
      $('#rail-note').textContent = '1 world map · ' + (window.WorldLab ? WorldLab.biomes.length : 0) + ' biome weights · seeded';
      players.forEach(function (p) { p.pause(); });
      if (window.VoxelLab) window.VoxelLab.setActive(false);
      if (window.PropsLab) window.PropsLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(false);
      if (window.IconsLab) window.IconsLab.setActive(false);
      if (window.MobsLab) window.MobsLab.setActive(false);
    } else if (fullgame) {
      $('#view-title').textContent = 'Full World';
      $('#view-sub').textContent = 'A seeded multi-biome world with two display modes — raw World terrain or Lore with main and side quests projected onto the map.';
      $('#rail-note').textContent = '1 world map · raw / lore · ' + (window.FullGameLab ? FullGameLab.genres.length : 0) + ' scenario genres';
      players.forEach(function (p) { p.pause(); });
      if (window.VoxelLab) window.VoxelLab.setActive(false);
      if (window.PropsLab) window.PropsLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(false);
      if (window.IconsLab) window.IconsLab.setActive(false);
      if (window.MobsLab) window.MobsLab.setActive(false);
    } else if (gameplay) {
      $('#view-title').textContent = t('gameplay.title');
      $('#view-sub').textContent = t('gameplay.subtitle');
      $('#rail-note').textContent = t('gameplay.count', { n: window.GameplayLabUI ? GameplayLabUI.count() : 0 });
      players.forEach(function (p) { p.pause(); });
      if (window.VoxelLab) window.VoxelLab.setActive(false);
      if (window.PropsLab) window.PropsLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(false);
      if (window.IconsLab) window.IconsLab.setActive(false);
      if (window.MobsLab) window.MobsLab.setActive(false);
    } else if (particles) {
      $('#view-title').textContent = 'Particles';
      $('#view-sub').textContent = 'One JSON-driven Canvas particle engine — weather, magic, combat and ambient presets with editable sprites, colors, curves and motion.';
      $('#rail-note').textContent = (window.ParticlesLabUI ? ParticlesLabUI.count() : 0) + ' presets · 1 engine · Canvas 2D';
      players.forEach(function (p) { p.pause(); });
      if (window.VoxelLab) window.VoxelLab.setActive(false);
      if (window.PropsLab) window.PropsLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(false);
      if (window.IconsLab) window.IconsLab.setActive(false);
      if (window.MobsLab) window.MobsLab.setActive(false);
    } else if (transitions) {
      $('#view-title').textContent = 'Transitions';
      $('#view-sub').textContent = 'Canvas 2D screen transitions — black swooshes, pixel patterns, shape mosaics and creative scene effects.';
      $('#rail-note').textContent = (window.TransitionsLabUI ? TransitionsLabUI.count() : 0) + ' transitions · Canvas 2D';
      players.forEach(function (p) { p.pause(); });
      if (window.VoxelLab) window.VoxelLab.setActive(false);
      if (window.PropsLab) window.PropsLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(false);
      if (window.IconsLab) window.IconsLab.setActive(false);
      if (window.MobsLab) window.MobsLab.setActive(false);
    } else if (voxel) {
      $('#view-title').textContent = t('voxel.title');
      $('#view-sub').textContent = t('voxel.subtitle');
      var voxCount = (window.VOXEL_MANIFEST && VOXEL_MANIFEST.blocks) ? VOXEL_MANIFEST.blocks.length : 0;
      $('#rail-note').textContent = voxCount + ' blocks · 16×16';
      players.forEach(function (p) { p.pause(); });
      if (window.PropsLab) window.PropsLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(false);
      if (window.VoxelLab) window.VoxelLab.setActive(true);
    } else if (three) {
      $('#view-title').textContent = '3D props';
      $('#view-sub').textContent = 'Low-poly GLB props with retro pixel textures — nature, medieval and town kits.';
      var pcount = (window.PROP3D_MANIFEST && PROP3D_MANIFEST.stats) ? PROP3D_MANIFEST.stats.props : 0;
      $('#rail-note').textContent = pcount + ' props · GLB + .blend';
      players.forEach(function (p) { p.pause(); });
      if (window.VoxelLab) window.VoxelLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(false);
      if (window.PropsLab) window.PropsLab.setActive(true);
    } else if (proc3d) {
      $('#view-title').textContent = '3D procédurale';
      $('#view-sub').textContent = 'Modular procedural 3D kits — temple, castle, cave and forest pieces assembled into seeded top-down scenes.';
      $('#rail-note').textContent = (window.Proc3DUI ? Proc3DUI.count() : 0) + ' themes · modular kits · GLB';
      players.forEach(function (p) { p.pause(); });
      if (window.VoxelLab) window.VoxelLab.setActive(false);
      if (window.PropsLab) window.PropsLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(false);
      if (window.IconsLab) window.IconsLab.setActive(false);
      if (window.MobsLab) window.MobsLab.setActive(false);
    } else if (algo) {
      $('#view-title').textContent = 'Algorithms';
      $('#view-sub').textContent = 'Generative building blocks for games — noise, mazes, dungeon graphs and wave function collapse, drawn with the voxel tiles.';
      $('#rail-note').textContent = '6 algorithms · live params';
      players.forEach(function (p) { p.pause(); });
      if (window.VoxelLab) window.VoxelLab.setActive(false);
      if (window.PropsLab) window.PropsLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(true);
    } else if (noise) {
      $('#view-title').textContent = 'Noise';
      $('#view-sub').textContent = 'Seeded game-development noise fields — Perlin, Simplex, fBm, ridged, Voronoi, domain warp and more.';
      $('#rail-note').textContent = (window.NoiseLabUI ? NoiseLabUI.count() : 0) + ' noise fields · seeded · JSON';
      players.forEach(function (p) { p.pause(); });
      if (window.VoxelLab) window.VoxelLab.setActive(false);
      if (window.PropsLab) window.PropsLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(false);
      if (window.IconsLab) window.IconsLab.setActive(false);
      if (window.MobsLab) window.MobsLab.setActive(false);
    } else if (sounds) {
      $('#view-title').textContent = 'Sounds';
      $('#view-sub').textContent = 'Procedural WebAudio sound effects — one attack sound per 2D effect type, plus game UX and inventory interface cues.';
      $('#rail-note').textContent = (window.SoundsLabUI ? SoundsLabUI.attackCount() : 0) + ' attack types · ' + (window.SoundsLabUI ? SoundsLabUI.uxCount() : 0) + ' UX cues';
      players.forEach(function (p) { p.pause(); });
      if (window.VoxelLab) window.VoxelLab.setActive(false);
      if (window.PropsLab) window.PropsLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(false);
      if (window.IconsLab) window.IconsLab.setActive(false);
      if (window.MobsLab) window.MobsLab.setActive(false);
    } else if (shaders) {
      $('#view-title').textContent = 'Shaders';
      $('#view-sub').textContent = 'Shader studies — 3D three.js scenes, plus 2D UI-effect grades (UIEffect-style) on the cave troll sprite.';
      $('#rail-note').textContent = (window.ShaderLab ? ShaderLab.count() : 0) + ' shaders · ' + (window.ShaderLab && ShaderLab.mode() === '2d' ? '2D / 3D toggle' : 'three.js');
      players.forEach(function (p) { p.pause(); });
      if (window.VoxelLab) window.VoxelLab.setActive(false);
      if (window.PropsLab) window.PropsLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(true);
    } else if (icons) {
      $('#view-title').textContent = 'Icons';
      $('#view-sub').textContent = 'Painted skill and item icons — 512×512 PNG, generated with Muse Image and soft gradient backgrounds.';
      $('#rail-note').textContent = (window.IconsLab ? IconsLab.count() : 0) + ' icons · 512×512 PNG';
      players.forEach(function (p) { p.pause(); });
      if (window.VoxelLab) window.VoxelLab.setActive(false);
      if (window.PropsLab) window.PropsLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(false);
      if (window.IconsLab) window.IconsLab.setActive(true);
    } else if (mobs) {
      $('#view-title').textContent = 'Mobs';
      $('#view-sub').textContent = 'Fantasy bestiary — enemy mobs and bosses, anime cartoon style with thick black outlines, transparent PNG.';
      $('#rail-note').textContent = (window.MobsLab ? MobsLab.count() : 0) + ' mobs · transparent PNG';
      players.forEach(function (p) { p.pause(); });
      if (window.VoxelLab) window.VoxelLab.setActive(false);
      if (window.PropsLab) window.PropsLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(false);
      if (window.IconsLab) window.IconsLab.setActive(false);
      if (window.MobsLab) window.MobsLab.setActive(true);
    } else {
      if (window.VoxelLab) window.VoxelLab.setActive(false);
      if (window.PropsLab) window.PropsLab.setActive(false);
      if (window.AlgoLab) window.AlgoLab.setActive(false);
      if (window.ShaderLab) window.ShaderLab.setActive(false);
      if (window.IconsLab) window.IconsLab.setActive(false);
      if (window.MobsLab) window.MobsLab.setActive(false);
      players.forEach(function (p, id) { if (inView.has(id) && state.motion) p.play(); });
      applyFilter();
      applyStaticLang();
    }
    if (window.TransitionsLabUI) window.TransitionsLabUI.setActive(transitions);
    if (window.ParticlesLabUI) window.ParticlesLabUI.setActive(particles);
    if (window.LevelDesignUI) window.LevelDesignUI.setActive(leveldesign);
    if (window.NoiseLabUI) window.NoiseLabUI.setActive(noise);
    if (window.SoundsLabUI) window.SoundsLabUI.setActive(sounds);
    if (window.WorldLabUI) window.WorldLabUI.setActive(world);
    if (window.FullGameLabUI) window.FullGameLabUI.setActive(fullgame);
    if (window.GameplayLabUI) window.GameplayLabUI.setActive(gameplay);
    if (window.Proc3DUI) window.Proc3DUI.setActive(proc3d);
    var hash = viewHash(state.view);
    if (!opts.keepHash && location.hash !== hash) {
      if (opts.push) history.pushState({ view: state.view }, '', hash);
      else history.replaceState(null, '', hash);
    }
    if (opts.push) window.scrollTo(0, 0);
  }

  function makeCard(e, level) {
    cardLevels[e.id] = level || 1;
    var card = document.createElement('article');
    card.className = 'card';
    card.dataset.id = e.id;
    card.innerHTML = cardHTML(e);
    cards.set(e.id, card);

    if (state.levels) {
      card.draggable = true;
      card.classList.add('is-grabbable');
      card.addEventListener('dragstart', function (ev) {
        dragId = e.id;
        ev.dataTransfer.effectAllowed = 'move';
        try { ev.dataTransfer.setData('text/plain', e.id); } catch (err) {}
        card.classList.add('is-dragging');
      });
      card.addEventListener('dragend', function () {
        card.classList.remove('is-dragging');
        dragId = null;
        $$('.card.drop-before, .card.drop-after').forEach(function (c) {
          c.classList.remove('drop-before', 'drop-after');
        });
      });
      card.addEventListener('dragover', function (ev) {
        if (!dragId || dragId === e.id) return;
        ev.preventDefault();
        ev.dataTransfer.dropEffect = 'move';
        var r = card.getBoundingClientRect();
        dragAfter = (ev.clientX - r.left) > r.width / 2;
        card.classList.toggle('drop-before', !dragAfter);
        card.classList.toggle('drop-after', dragAfter);
      });
      card.addEventListener('dragleave', function () {
        card.classList.remove('drop-before', 'drop-after');
      });
      card.addEventListener('drop', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var id = dragId || ev.dataTransfer.getData('text/plain');
        card.classList.remove('drop-before', 'drop-after');
        if (id) moveCardTo(id, e.id, dragAfter);
      });
    }

    $('.card__open', card).addEventListener('click', function () { openEffect(e.id); });
    $('.card__fav', card).addEventListener('click', function (ev) {
      ev.stopPropagation();
      toggleFav(e.id);
    });
    $('.card__replay', card).addEventListener('click', function (ev) {
      ev.stopPropagation();
      var p = ensurePlayer(e);
      if (p) { p.play(); p.render(); }
    });
    card.addEventListener('mouseenter', function () {
      if (!state.motion || drawer.open) return;
      var p = ensurePlayer(e);
      if (p) p.play();
    });
    card.addEventListener('focusin', function () {
      if (!state.motion || drawer.open) return;
      var p = ensurePlayer(e);
      if (p) p.play();
    });
    return card;
  }

  function buildSection(level, list) {
    var sec = document.createElement('section');
    sec.className = 'level';
    sec.dataset.level = String(level || 0);
    if (level) {
      var head = document.createElement('h2');
      head.className = 'level__head';
      var label = document.createElement('span');
      label.textContent = t('level', { n: level });
      var count = document.createElement('span');
      count.className = 'level__count';
      count.textContent = String(list.length);
      head.appendChild(label);
      head.appendChild(count);
      sec.appendChild(head);
    }
    var g = document.createElement('div');
    g.className = 'level__grid';
    list.forEach(function (e) { g.appendChild(makeCard(e, level || 1)); });
    if (level) {
      g.addEventListener('dragover', function (ev) {
        if (!dragId) return;
        ev.preventDefault();
        ev.dataTransfer.dropEffect = 'move';
        g.classList.add('is-dropzone');
      });
      g.addEventListener('dragleave', function (ev) {
        if (!g.contains(ev.relatedTarget)) g.classList.remove('is-dropzone');
      });
      g.addEventListener('drop', function (ev) {
        if (!dragId) return;
        ev.preventDefault();
        g.classList.remove('is-dropzone');
        moveCardTo(dragId, null, false, level - 1);
      });
    }
    sec.appendChild(g);
    return sec;
  }

  function renderGrid() {
    players.forEach(function (p) { p.pause(); });
    observed.forEach(function (card) { io.unobserve(card); });
    observed = [];
    players.clear();
    cards.clear();
    inView.clear();
    grid.innerHTML = '';

    var plan = levelPlan();
    if (!plan) {
      grid.appendChild(buildSection(0, EFFECTS));
    } else {
      plan.forEach(function (list, i) { grid.appendChild(buildSection(i + 1, list)); });
    }

    cards.forEach(function (card) {
      io.observe(card);
      observed.push(card);
    });
    syncFavUI();
    updateLevelUI();
    applyFilter();
  }

  function statusLooping(p) {
    if (!p || !p.status) return false;
    if (p.started) return p.phase === 'loop';
    var st = p.status;
    var at = p.t * p.meta.duration;
    return at >= st.start && at < st.start + st.loop * 3;
  }

  function shakeCard(card) {
    if (!card || !card.isConnected) return;
    card.classList.remove('is-hit');
    void card.offsetWidth;
    card.classList.add('is-hit');
    if (card._hitTimer) clearTimeout(card._hitTimer);
    card._hitTimer = setTimeout(function () { card.classList.remove('is-hit'); }, 220);
  }

  function ensurePlayer(e) {
    if (players.has(e.id)) return players.get(e.id);
    var card = cards.get(e.id);
    if (!card) return null;
    var canvas = $('canvas', card);
    if (!canvas) return null;
    // brief card preview: long ambience effects run faster, capped around 1.3 s
    var speed = e.duration > 1.3 ? Math.min(2.6, e.duration / 1.3) : 1;
    var p = window.EffectLab.player(canvas, e, {
      loop: true,
      bg: 'night',
      gap: e.status ? 0 : 0.26,
      speed: speed,
      damage: true,
      level: cardLevels[e.id] || 1
    });
    players.set(e.id, p);
    p.onImpact(function () {
      p._hitstop = 0.07;
      shakeCard(card);
    });
    p.render();
    return p;
  }

  function syncFavUI() {
    cards.forEach(function (card, id) {
      var on = state.favs.has(id);
      var btn = $('.card__fav', card);
      if (btn) {
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', String(on));
        btn.innerHTML = on ? '★' : '☆';
      }
    });
    var dfav = $('#d-fav');
    if (dfav) {
      var on = drawer.effect ? state.favs.has(drawer.effect.id) : false;
      dfav.classList.toggle('is-on', on);
      dfav.setAttribute('aria-pressed', String(on));
    }
  }

  function toggleFav(id) {
    if (state.favs.has(id)) state.favs.delete(id); else state.favs.add(id);
    sessionSet('assetbook:favs', Array.from(state.favs));
    syncFavUI();
    showToast(t(state.favs.has(id) ? 'toast.favAdd' : 'toast.favRemove'));
  }

  /* ----------------------------------------------------------- filtering -- */
  function matches(e, q) {
    if (!q) return true;
    var hay = norm([e.name, e.id, e.description, (e.tags || []).join(' '), e.category].join(' '));
    return q.split(/\s+/).every(function (word) { return hay.indexOf(word) !== -1; });
  }

  function applyFilter() {
    var q = norm(state.q.trim());
    var list = EFFECTS.filter(function (e) { return matches(e, q); });
    view.list = list;

    var shown = new Set(list.map(function (e) { return e.id; }));
    cards.forEach(function (card, id) {
      card.classList.toggle('is-hidden', !shown.has(id));
    });
    $$('.level', grid).forEach(function (sec) {
      sec.hidden = !sec.querySelector('.card:not(.is-hidden)');
    });

    players.forEach(function (p, id) {
      if (!shown.has(id)) p.pause();
      else if (state.motion && inView.has(id) && !drawer.open) p.play();
    });

    var count = $('#result-count');
    var label = list.length === EFFECTS.length
      ? t('result.all', { n: list.length })
      : t('result.some', { n: list.length, total: EFFECTS.length });
    if (q) label += ' · « ' + esc(state.q.trim()) + ' »';
    count.innerHTML = label;
    emptyEl.hidden = list.length > 0;
  }

  /* ------------------------------------------------------------ observer -- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var id = entry.target.dataset.id;
      var e = effectMap.get(id);
      if (!e) return;
      if (entry.isIntersecting) {
        inView.add(id);
        var p = ensurePlayer(e);
        if (p && state.motion && !drawer.open) p.play();
      } else {
        inView.delete(id);
        var pl = players.get(id);
        if (pl) pl.pause();
      }
    });
  }, { rootMargin: '180px 0px' });

  /* -------------------------------------------------------------- ticker -- */
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    players.forEach(function (p, id) {
      if (p.playing) { p.update(dt); p.render(); }
      var card = cards.get(id);
      if (card) card.classList.toggle('is-looping', statusLooping(p));
    });
    if (drawer.player && drawer.open) {
      drawer.player.update(dt);
      drawer.player.render();
      var wrap = dEl.querySelector('.drawer__preview');
      if (wrap) wrap.classList.toggle('is-looping', statusLooping(drawer.player));
      var hud = $('#d-time');
      if (hud) hud.textContent = (drawer.player.t * drawer.player.meta.duration).toFixed(2) + ' s';
    }
    requestAnimationFrame(frame);
  }

  /* -------------------------------------------------------------- drawer -- */
  function snippet(e) {
    var c = e.colors || { primary: '#ffb35c', secondary: '#ffe9c4' };
    var baseHits = (e.impact && e.impact.count) || 1;
    var baseSpread = (e.impact && e.impact.spread) || 0;
    var times = (e.impact && e.impact.times) || [];
    if (e.status) {
      return [
        '<!-- ASSET BOOK · ' + e.name + ' (status) -->',
        '<script src="web/js/core.js"><\\/script>',
        '<script src="' + e.file + '"><\\/script>',
        '',
        '<canvas id="fx" width="320" height="180"></canvas>',
        '<script>',
        '  const meta = {',
        '    id: "' + e.id + '", duration: ' + e.duration + ',',
        '    status: { start: ' + e.status.start + ', loop: ' + e.status.loop + ', end: ' + e.status.end + ' }',
        '  };',
        '  const fx = EffectLab.status(document.getElementById("fx"), meta);',
        '  fx.onEnd(() => { /* the effect is gone */ });',
        '  fx.begin();        // appear, then loop until finish()',
        '  // fx.finish();    // waits for the current loop, then plays the end state',
        '<\\/script>'
      ].join('\n');
    }
    return [
      '<!-- ASSET BOOK · ' + e.name + ' -->',
      '<script src="web/js/core.js"><\/script>',
      '<script src="' + e.file + '"><\/script>',
      '',
      '<canvas id="fx" width="320" height="180"></canvas>',
      '<script>',
      '  const meta = {',
      '    id: "' + e.id + '", duration: ' + e.duration + ', blend: "' + e.blend + '",',
      '    impact: { times: [' + times.join(', ') + '] }',
      '  };',
      '  const fx = EffectLab.player(document.getElementById("fx"), meta, {',
      '    colors: ["' + c.primary + '", "' + c.secondary + '"],',
      '    hits: ' + baseHits + ',        // 1..12',
      '    spread: ' + baseSpread + ',      // px',
      '    damage: false          // your engine owns damage numbers',
      '  });',
      '  fx.onImpact(({ index, time, x, y }) => {',
      '    // spawn damage text, play sfx, apply hitstop…',
      '    console.log("impact", index, time, x, y);',
      '  });',
      '  fx.play();',
      '  fx.impacts(); // -> [{ index, time, x, y, angle, value }]',
      '<\/script>'
    ].join('\n');
  }

  function updateImpactPanel() {
    if (!drawer.player || !drawer.effect) return;
    var list = drawer.player.impacts();
    var hint = $('#d-impact-hint');
    var wrap = $('#d-impact-list');
    if (!list.length) {
      hint.textContent = t('drawer.ambient');
      wrap.innerHTML = '';
      return;
    }
    var dur = fmtDur(drawer.player.meta.duration);
    hint.textContent = t(list.length === 1 ? 'drawer.impactOne' : 'drawer.impactCount', { n: list.length, d: dur });
    wrap.innerHTML = list.slice(0, 9).map(function (h, i) {
      return '<span' + (i === 0 ? ' class="hot"' : '') + '>#' + (h.index + 1) + ' ' +
        fmtDur(h.time) + 's</span>';
    }).join('') + (list.length > 9 ? '<span>+' + (list.length - 9) + '</span>' : '');
  }

  function openEffect(id, opts) {
    opts = opts || {};
    var e = effectMap.get(id);
    if (!e) return;
    if (!drawer.open) drawer.lastFocus = document.activeElement;

    drawer.open = true;
    drawer.effect = e;

    var cat = catMap.get(e.category) || { label: e.category, color: '#888' };
    $('#d-cat').textContent = t('cat.' + e.category).toUpperCase();
    $('#d-cat').style.color = cat.color;
    $('#d-name').textContent = e.name;
    $('#d-id').textContent = e.id;
    $('#d-desc').textContent = (LANG === 'fr' && e.descriptionFr) ? e.descriptionFr : e.description;

    var iconWrap = $('#d-icon-wrap');
    if (e.icon) {
      var iconAbs = new URL(assetBase() + e.icon, location.href).href;
      $('#d-icon').src = iconAbs;
      $('#d-icon').alt = e.name + ' icon';
      $('#d-icon').hidden = false;
      $('#d-icon-link').href = iconAbs;
      $('#d-icon-url').textContent = iconAbs;
      $('#d-icon-copy').onclick = function () {
        var btn = this;
        var done = function () { btn.textContent = 'Copied ✓'; setTimeout(function () { btn.textContent = 'Copy icon URL'; }, 1200); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(iconAbs).then(done, done);
        } else {
          var ta = document.createElement('textarea');
          ta.value = iconAbs; document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); } catch (err) {}
          document.body.removeChild(ta); done();
        }
      };
      iconWrap.hidden = false;
    } else {
      iconWrap.hidden = true;
      $('#d-icon').hidden = true;
    }

    $('#d-dur').textContent = fmtDur(e.duration) + ' s';
    $('#d-blend').textContent = e.blend;
    $('#d-stage').textContent = '320 × 180';
    $('#d-tags').textContent = (e.tags || []).join(' · ');
    $('#d-open').href = '../' + e.file;
    $('#d-dl').href = '../' + e.file;
    $('#d-dl').download = e.id + '.js';
    $('#d-code').textContent = snippet(e);
    $('#d-path').textContent = e.path + '/';

    var isStatus = !!e.status;
    $('#d-phases-wrap').hidden = !isStatus;
    drawer.phase = 'full';
    $$('#d-phases button').forEach(function (b) {
      b.classList.toggle('is-on', b.dataset.phase === 'full');
    });

    var speed = $('#d-speed');
    speed.value = String(Number(store('assetbook:speed') || 1));
    $('#v-speed').textContent = speed.value + '×';

    var base = e.colors || { primary: '#ffb35c', secondary: '#ffe9c4' };
    var saved = (store('assetbook:col:' + e.id) || '').split(',');
    var colA = /^#[0-9a-f]{6}$/i.test(saved[0] || '') ? saved[0] : base.primary;
    var colB = /^#[0-9a-f]{6}$/i.test(saved[1] || '') ? saved[1] : base.secondary;
    $('#d-color-a').value = colA;
    $('#d-color-b').value = colB;
    $('#d-hex-a').textContent = colA;
    $('#d-hex-b').textContent = colB;
    $('#v-colors').textContent = (colA === base.primary && colB === base.secondary) ? t('ctl.default') : 'custom';

    var baseHits = (e.impact && e.impact.count) || 1;
    var baseSpread = (e.impact && e.impact.spread) || 0;
    $('#d-hits').value = String(baseHits);
    $('#d-spread').value = String(baseSpread);
    $('#v-hits').textContent = String(baseHits);
    $('#v-spread').textContent = t('drawer.px', { n: baseSpread });
    $('#d-damage').setAttribute('aria-checked', String(state.damage));
    $('#d-sound').setAttribute('aria-pressed', String(state.sound));

    $$('#d-bg button').forEach(function (b) {
      b.classList.toggle('is-on', b.dataset.bg === state.bg);
    });

    drawer.player = window.EffectLab.player(canvasD, e, {
      loop: !(e.loopable === false),
      bg: state.bg,
      gap: e.status ? 0 : 0.55,
      speed: Number(speed.value),
      colors: [colA, colB],
      hits: baseHits,
      spread: baseSpread,
      damage: state.damage,
      level: cardLevels[e.id] || 1,
      phaseMode: isStatus ? drawer.phase : undefined
    });
    drawer.player.onImpact(function () {
      if (state.sound && window.EffectLabSFX) window.EffectLabSFX.play(e.sfx || 'impact');
    });
    drawer.player.play();
    drawer.player.render();
    updateImpactPanel();

    $('#d-loop').setAttribute('aria-pressed', String(drawer.player.opts.loop));
    dEl.classList.add('is-open');
    dEl.setAttribute('aria-hidden', 'false');
    scrim.hidden = false;
    document.body.classList.add('no-scroll');
    syncFavUI();

    players.forEach(function (p) { p.pause(); });

    dEl.focus({ preventScroll: true });
    if (opts.push !== false) {
      if (location.hash.indexOf('#/fx/') !== 0) {
        drawer.returnHash = location.hash || '#/';
        drawer.fxDepth = 0;
        drawer.fxHasOrigin = true;
      }
      drawer.fxDepth += 1;
      history.pushState({ fx: id, fxIndex: drawer.fxDepth, fxOrigin: drawer.fxHasOrigin }, '', '#/fx/' + id);
    } else if (history.state && typeof history.state.fxIndex === 'number') {
      drawer.fxDepth = history.state.fxIndex;
      drawer.fxHasOrigin = history.state.fxOrigin === true;
    }
  }

  function closeDrawer(opts) {
    opts = opts || {};
    if (!drawer.open) return;
    drawer.open = false;
    dEl.classList.remove('is-open');
    dEl.setAttribute('aria-hidden', 'true');
    scrim.hidden = true;
    document.body.classList.remove('no-scroll');
    if (drawer.player) { drawer.player.pause(); drawer.player = null; }
    players.forEach(function (p, id) {
      if (state.motion && inView.has(id)) p.play();
    });
    if (opts.push === false) {
      drawer.returnHash = '#/';
      drawer.fxDepth = 0;
      drawer.fxHasOrigin = false;
    }
    if (opts.push !== false && location.hash.indexOf('#/fx/') === 0) {
      var returnHash = drawer.returnHash || '#/';
      var fxIndex = history.state && typeof history.state.fxIndex === 'number' ? history.state.fxIndex : 0;
      var fxDepth = fxIndex || drawer.fxDepth;
      var fxHasOrigin = drawer.fxHasOrigin;
      drawer.returnHash = '#/';
      drawer.fxDepth = 0;
      drawer.fxHasOrigin = false;
      if (fxDepth > 0 && fxHasOrigin) history.go(-fxDepth);
      else history.replaceState({}, '', returnHash);
    }
    if (drawer.lastFocus && drawer.lastFocus.isConnected) {
      try { drawer.lastFocus.focus({ preventScroll: true }); } catch (err) { /* noop */ }
    }
  }

  function stepDrawer(dir) {
    if (!drawer.open || !view.list.length) return;
    var idx = view.list.findIndex(function (e) { return e.id === drawer.effect.id; });
    if (idx === -1) idx = 0;
    var next = view.list[(idx + dir + view.list.length) % view.list.length];
    openEffect(next.id);
  }

  function viewNameFromHash(hash) {
    if (hash === '#/3d') return '3d';
    if (hash === '#/proc3d' || hash === '#/3d-procedurale' || hash === '#/procedural-3d') return 'proc3d';
    if (hash === '#/level-design' || hash === '#/dungeons') return 'leveldesign';
    if (hash === '#/world' || hash === '#/full-game' || hash === '#/full-world') return 'fullgame';
    if (hash === '#/gameplay' || hash === '#/games') return 'gameplay';
    if (hash === '#/particles') return 'particles';
    if (hash === '#/transitions') return 'transitions';
    if (hash === '#/voxel') return 'voxel';
    if (hash === '#/algo') return 'algo';
    if (hash === '#/noise') return 'noise';
    if (hash === '#/sounds' || hash === '#/sound') return 'sounds';
    if (hash === '#/shaders') return 'shaders';
    if (hash === '#/icons') return 'icons';
    if (hash === '#/mobs') return 'mobs';
    if (hash === '#/' || hash === '') return '2d';
    return null;
  }

  function applyHashRoute() {
    var m = /^#\/fx\/([a-z0-9-]+)$/.exec(location.hash || '');
    if (m && effectMap.has(m[1])) {
      if (history.state && typeof history.state.fxIndex === 'number') {
        drawer.fxDepth = history.state.fxIndex;
        drawer.fxHasOrigin = history.state.fxOrigin === true;
      }
      if (drawer.open && drawer.effect.id === m[1]) return;
      if (initialRoute && (!history.state || typeof history.state.fxIndex !== 'number')) {
        drawer.fxDepth = 1;
        drawer.fxHasOrigin = false;
        history.replaceState({ fx: m[1], fxIndex: 1, fxOrigin: false }, '', location.hash);
      }
      var manualFxEntry = !initialRoute && (!history.state || typeof history.state.fxIndex !== 'number');
      if (manualFxEntry) {
        if (!drawer.open) {
          drawer.returnHash = viewHash(state.view);
          drawer.fxDepth = 0;
          drawer.fxHasOrigin = true;
        }
        drawer.fxDepth += 1;
        history.replaceState({ fx: m[1], fxIndex: drawer.fxDepth, fxOrigin: drawer.fxHasOrigin }, '', location.hash);
      }
      if (state.view !== '2d') setView('2d', { keepHash: true });
      openEffect(m[1], { push: false });
      return;
    }
    if (drawer.open) closeDrawer({ push: false });
    var viewName = viewNameFromHash(location.hash || '#/');
    if (viewName && state.view !== viewName) setView(viewName);
  }

  /* --------------------------------------------------------------- misc --- */
  var toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 1800);
  }

  function copy(text, okMsg) {
    function done() { showToast(okMsg); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (err) { showToast('Copy failed'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  function applyMotion() {
    motionBtn.setAttribute('aria-checked', String(state.motion));
    players.forEach(function (p, id) {
      if (state.motion) {
        if (inView.has(id) && !drawer.open) p.play();
      } else {
        p.pause();
        p.seek(0.42);
      }
    });
  }

  /* --------------------------------------------------------------- wiring -- */
  searchEl.addEventListener('input', function () {
    state.q = searchEl.value;
    applyFilter();
  });

  motionBtn.addEventListener('click', function () {
    state.motion = !state.motion;
    store('assetbook:motion', state.motion ? '1' : '0');
    applyMotion();
    showToast(t(state.motion ? 'toast.animOn' : 'toast.animOff'));
  });

  levelsEl.addEventListener('input', function () {
    state.levels = Number(this.value);
    store('assetbook:levels', String(state.levels));
    updateLevelUI();
  });

  levelsEl.addEventListener('change', function () {
    state.tiers = null;
    saveTiers();
    renderGrid();
  });

  shuffleBtn.addEventListener('click', function () {
    state.levelSeed = Math.floor(Math.random() * 1e9) || 1;
    store('assetbook:levelseed', String(state.levelSeed));
    if (!state.levels) {
      state.levels = 5;
      store('assetbook:levels', '5');
    }
    state.tiers = null;
    saveTiers();
    renderGrid();
  });

  exportBtn.addEventListener('click', function () {
    var plan = levelPlan();
    if (!plan) return;
    var payload = {
      generator: 'ASSET BOOK',
      averagePerLevel: state.levels,
      total: plan.reduce(function (n, list) { return n + list.length; }, 0),
      levels: plan.map(function (list, i) {
        return {
          level: i + 1,
          skills: list.map(function (e) {
            return { id: e.id, name: e.name, category: e.category };
          })
        };
      })
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'assetbook-levels.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast(t('toast.levelsDownloaded'));
  });

  $('#empty-reset').addEventListener('click', function () {
    state.q = '';
    searchEl.value = '';
    applyFilter();
  });

  var nav2d = $('#nav-2d');
  if (nav2d) nav2d.addEventListener('click', function (ev) { ev.preventDefault(); setView('2d', { push: true }); });
  var navVox = $('#nav-voxel');
  var navTransitionsBtn = $('#nav-transitions');
  if (navTransitionsBtn) navTransitionsBtn.addEventListener('click', function () { setView('transitions', { push: true }); });
  var navParticlesBtn = $('#nav-particles');
  if (navParticlesBtn) navParticlesBtn.addEventListener('click', function () { setView('particles', { push: true }); });
  var navDungeonsBtn = $('#nav-dungeons');
  if (navDungeonsBtn) navDungeonsBtn.addEventListener('click', function () { setView('leveldesign', { push: true }); });
  var nav3dBtn = $('#nav-3d');
  if (nav3dBtn) nav3dBtn.addEventListener('click', function () { setView('3d', { push: true }); });
  var navProc3dBtn = $('#nav-proc3d');
  if (navProc3dBtn) navProc3dBtn.addEventListener('click', function () { setView('proc3d', { push: true }); });
  if (navVox) navVox.addEventListener('click', function () { setView('voxel', { push: true }); });
  var navAlgoBtn = $('#nav-algo');
  if (navAlgoBtn) navAlgoBtn.addEventListener('click', function () { setView('algo', { push: true }); });
  var navWorldBtn = $('#nav-world');
  if (navWorldBtn) navWorldBtn.addEventListener('click', function () { setView('world', { push: true }); });
  var navFullgameBtn = $('#nav-fullgame');
  if (navFullgameBtn) navFullgameBtn.addEventListener('click', function () { setView('fullgame', { push: true }); });
  var navGameplayBtn = $('#nav-gameplay');
  if (navGameplayBtn) navGameplayBtn.addEventListener('click', function () { setView('gameplay', { push: true }); });
  var navNoiseBtn = $('#nav-noise');
  if (navNoiseBtn) navNoiseBtn.addEventListener('click', function () { setView('noise', { push: true }); });
  var navSoundsBtn = $('#nav-sounds');
  if (navSoundsBtn) navSoundsBtn.addEventListener('click', function () { setView('sounds', { push: true }); });
  var navShadersBtn = $('#nav-shaders');
  if (navShadersBtn) navShadersBtn.addEventListener('click', function () { setView('shaders', { push: true }); });
  var navIconsBtn = $('#nav-icons');
  if (navIconsBtn) navIconsBtn.addEventListener('click', function () { setView('icons', { push: true }); });
  var navMobsBtn = $('#nav-mobs');
  if (navMobsBtn) navMobsBtn.addEventListener('click', function () { setView('mobs', { push: true }); });

  if (navToggle) {
    navToggle.addEventListener('click', function () {
      setMobileNavOpen(!railEl.classList.contains('is-nav-open'));
    });
  }
  if (navBackdrop) {
    navBackdrop.addEventListener('click', function () { setMobileNavOpen(false); });
  }
  window.addEventListener('resize', function () {
    if (window.innerWidth > 860 && railEl && railEl.classList.contains('is-nav-open')) {
      setMobileNavOpen(false);
    }
  });

  scrim.addEventListener('click', function () { closeDrawer(); });
  $('#d-close').addEventListener('click', function () { closeDrawer(); });
  $('#d-prev').addEventListener('click', function () { stepDrawer(-1); });
  $('#d-next').addEventListener('click', function () { stepDrawer(1); });

  $('#d-replay').addEventListener('click', function () {
    if (drawer.player) { drawer.player.play(); drawer.player.render(); }
  });

  $$('#d-phases button').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!drawer.player || !drawer.player.status) return;
      drawer.phase = b.dataset.phase;
      $$('#d-phases button').forEach(function (x) {
        x.classList.toggle('is-on', x === b);
      });
      drawer.player.opts.phaseMode = drawer.phase;
      drawer.player.opts.gap = drawer.phase === 'full' ? 0.55 : 0;
      drawer.player.play();
      drawer.player.render();
    });
  });

  $('#d-loop').addEventListener('click', function () {
    if (!drawer.player) return;
    var next = !drawer.player.opts.loop;
    drawer.player.opts.loop = next;
    this.setAttribute('aria-pressed', String(next));
    drawer.player.play();
  });

  $('#d-speed').addEventListener('input', function () {
    var v = Number(this.value);
    $('#v-speed').textContent = v + '×';
    store('assetbook:speed', String(v));
    if (drawer.player) drawer.player.opts.speed = v;
  });

  function readColors() {
    var a = $('#d-color-a').value;
    var b = $('#d-color-b').value;
    $('#d-hex-a').textContent = a;
    $('#d-hex-b').textContent = b;
    $('#v-colors').textContent = 'custom';
    if (drawer.effect) store('assetbook:col:' + drawer.effect.id, a + ',' + b);
    if (drawer.player) drawer.player.setColors(a, b);
  }

  $('#d-color-a').addEventListener('input', readColors);
  $('#d-color-b').addEventListener('input', readColors);

  $('#d-color-reset').addEventListener('click', function () {
    if (!drawer.effect) return;
    var base = drawer.effect.colors || { primary: '#ffb35c', secondary: '#ffe9c4' };
    $('#d-color-a').value = base.primary;
    $('#d-color-b').value = base.secondary;
    $('#d-hex-a').textContent = base.primary;
    $('#d-hex-b').textContent = base.secondary;
    $('#v-colors').textContent = t('ctl.default');
    store('assetbook:col:' + drawer.effect.id, null);
    if (drawer.player) drawer.player.setColors(base.primary, base.secondary);
  });

  $('#d-hits').addEventListener('input', function () {
    var v = Math.round(Number(this.value));
    $('#v-hits').textContent = String(v);
    if (drawer.player) drawer.player.setHits(v);
    updateImpactPanel();
  });

  $('#d-spread').addEventListener('input', function () {
    var v = Number(this.value);
    $('#v-spread').textContent = t('drawer.px', { n: v });
    if (drawer.player) drawer.player.setSpread(v);
    updateImpactPanel();
  });

  $('#d-damage').addEventListener('click', function () {
    state.damage = !state.damage;
    this.setAttribute('aria-checked', String(state.damage));
    store('assetbook:damage', state.damage ? '1' : '0');
    if (drawer.player) {
      drawer.player.opts.damage = state.damage;
      drawer.player.render();
    }
    showToast(t(state.damage ? 'toast.dmgOn' : 'toast.dmgOff'));
  });

  $('#d-sound').addEventListener('click', function () {
    state.sound = !state.sound;
    this.setAttribute('aria-pressed', String(state.sound));
    store('assetbook:sound', state.sound ? '1' : '0');
    if (state.sound && window.EffectLabSFX) {
      window.EffectLabSFX.unlock();
      if (drawer.effect) window.EffectLabSFX.play(drawer.effect.sfx || 'impact');
    }
    showToast(t(state.sound ? 'toast.soundOn' : 'toast.soundOff'));
  });

  $$('#d-bg button').forEach(function (b) {
    b.addEventListener('click', function () {
      state.bg = b.dataset.bg;
      store('assetbook:bg', state.bg);
      $$('#d-bg button').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      if (drawer.player) { drawer.player.opts.bg = state.bg; drawer.player.render(); }
    });
  });

  $('#d-fav').addEventListener('click', function () {
    if (drawer.effect) toggleFav(drawer.effect.id);
  });

  $('#d-copy').addEventListener('click', function () {
    if (!drawer.effect) return;
    copy(drawer.effect.file, t('toast.pathCopied'));
  });

  $('#d-copy-code').addEventListener('click', function () {
    if (!drawer.effect) return;
    copy($('#d-code').textContent, t('toast.codeCopied'));
  });

  window.addEventListener('keydown', function (ev) {
    var tag = (ev.target && ev.target.tagName) || '';
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(tag);
    if (ev.key === '/' && !typing) {
      ev.preventDefault();
      searchEl.focus();
      searchEl.select();
      return;
    }
    if (ev.key === 'Escape') {
      if (railEl && railEl.classList.contains('is-nav-open')) {
        setMobileNavOpen(false);
        if (navToggle) navToggle.focus();
      } else if (drawer.open) { closeDrawer(); }
      else if (document.activeElement === searchEl) {
        searchEl.value = '';
        state.q = '';
        searchEl.blur();
        applyFilter();
      }
      return;
    }
    if (!drawer.open || typing) return;
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); stepDrawer(-1); }
    if (ev.key === 'ArrowRight') { ev.preventDefault(); stepDrawer(1); }
  });

  window.addEventListener('popstate', applyHashRoute);
  window.addEventListener('hashchange', applyHashRoute);

  var topbar = $('.topbar');
  var main = $('#main');
  window.addEventListener('scroll', function () {
    topbar.classList.toggle('is-stuck', main.getBoundingClientRect().top < 0 || window.scrollY > 8);
  }, { passive: true });

  /* ----------------------------------------------------------------- boot -- */
  function boot() {
    $('#nav-count').textContent = String(EFFECTS.length);
    buildLangSelect();
    renderGrid();
    applyStaticLang();
    motionBtn.setAttribute('aria-checked', String(state.motion));

    cards.forEach(function (card) { io.observe(card); });
    if (!state.motion) {
      EFFECTS.forEach(function (e) { var p = ensurePlayer(e); if (p) p.seek(0.42); });
    }

    if (!EFFECTS.length) {
      emptyEl.hidden = false;
      $('.empty__title').textContent = 'Empty catalog.';
      $('.empty__text').textContent = 'Run `node tools/build.mjs` after adding effects.';
    }

    var trcount = $('#nav-transitions-count');
    if (trcount && window.TransitionsLabUI) trcount.textContent = String(TransitionsLabUI.count());
    var ptcount = $('#nav-particles-count');
    if (ptcount && window.ParticlesLabUI) ptcount.textContent = String(ParticlesLabUI.count());
    var dgcount = $('#nav-dungeons-count');
    if (dgcount && window.LevelDesignUI) dgcount.textContent = String(LevelDesignUI.count());
    var vcount = $('#nav-voxel-count');
    if (vcount && window.VOXEL_MANIFEST && VOXEL_MANIFEST.blocks) vcount.textContent = VOXEL_MANIFEST.blocks.length;
    var acount = $('#nav-algo-count');
    if (acount && window.ALGO) acount.textContent = String(ALGO.types.length);
    var wcount = $('#nav-world-count');
    if (wcount && window.WorldLabUI) wcount.textContent = String(WorldLabUI.count());
    var fgcount = $('#nav-fullgame-count');
    if (fgcount && window.FullGameLabUI) fgcount.textContent = String(FullGameLabUI.count());
    var gpcount = $('#nav-gameplay-count');
    if (gpcount && window.GameplayLabUI) gpcount.textContent = String(GameplayLabUI.count());
    var ncount = $('#nav-noise-count');
    if (ncount && window.NoiseLabUI) ncount.textContent = String(NoiseLabUI.count());
    var sndcount = $('#nav-sounds-count');
    if (sndcount && window.SoundsLabUI) sndcount.textContent = String(SoundsLabUI.count());
    var pnav = $('#nav-3d-count');
    if (pnav && window.PROP3D_MANIFEST && PROP3D_MANIFEST.stats) pnav.textContent = String(PROP3D_MANIFEST.stats.props);
    var pc3count = $('#nav-proc3d-count');
    if (pc3count) {
      var pc3manifest = window.TEMPLE3D_MANIFEST && window.TEMPLE3D_MANIFEST.stats;
      pc3count.textContent = String((pc3manifest && pc3manifest.themes) || (window.Proc3DUI ? Proc3DUI.count() : 0));
    }
    var shcount = $('#nav-shaders-count');
    if (shcount && window.ShaderLab) shcount.textContent = String(ShaderLab.count());
    var icount = $('#nav-icons-count');
    if (icount && window.IconsLab) icount.textContent = String(IconsLab.count());
    var mcount = $('#nav-mobs-count');
    if (mcount && window.MobsLab) mcount.textContent = String(MobsLab.count());
    applyHashRoute();
    initialRoute = false;
    requestAnimationFrame(frame);

    window.ASSETBOOK = {
      state: state,
      effects: EFFECTS,
      categories: CATS,
      players: players,
      view: view,
      open: openEffect,
      close: closeDrawer,
      setView: setView,
      player: function () { return drawer.player; }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
