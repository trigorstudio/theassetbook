/* ASSET BOOK · Sounds tab UI */
(function () {
  'use strict';

  var el = function (id) { return document.getElementById(id); };
  var mounted = false;
  var activeLoop = null;

  var ambience = [
    { id: 'rain', name: 'Rain', desc: 'Steady rainfall with scattered droplets and soft swells.', color: '#8bc7ff' },
    { id: 'forest', name: 'Forest', desc: 'Rustling foliage with bird calls drifting across the canopy.', color: '#8fe3a7' },
    { id: 'dungeon', name: 'Dungeon', desc: 'Low air rumble with water drips echoing through stone corridors.', color: '#b493ff' }
  ];

  var attack = [
    { id: 'slash', name: 'Slash', desc: 'Fast melee swish for sword slashes, arcs and draw attacks.', color: '#f1f5f9', dur: 420 },
    { id: 'impact', name: 'Impact', desc: 'Heavy physical hit, hammer slam, critical impact and damage feedback.', color: '#ff8f6b', dur: 620 },
    { id: 'weapon', name: 'Weapon', desc: 'Metal edge and projectile attack layer for bows, daggers, spears and parries.', color: '#ffd37a', dur: 520 },
    { id: 'fire', name: 'Fire', desc: 'Explosions, fireballs, flame rings, meteors and burning impacts.', color: '#ff7043', dur: 950 },
    { id: 'ice', name: 'Ice', desc: 'Crystalline shards, frost novas, frozen hits and cold mist accents.', color: '#8fd6ff', dur: 680 },
    { id: 'thunder', name: 'Thunder', desc: 'Electric cracks, lightning strikes, chain lightning and rolling storm booms.', color: '#f7df5e', dur: 1500 },
    { id: 'holy', name: 'Holy', desc: 'Radiant chords for smites, barriers, divine judgment and sacred novas.', color: '#fff1a8', dur: 1250 },
    { id: 'heal', name: 'Heal', desc: 'Warm rising melody for regeneration, phoenix mending and restoration magic.', color: '#8fe3a7', dur: 1050 },
    { id: 'dark', name: 'Dark', desc: 'Low cursed drone for shadow bolts, drains, void collapses and hexes.', color: '#b493ff', dur: 1150 },
    { id: 'nature', name: 'Nature', desc: 'Organic magic for vines, roots, poison bubbles, leaves and earth spikes.', color: '#78d66f', dur: 700 },
    { id: 'utility', name: 'Utility', desc: 'Short bright magic cue for haste, stun, focus and utility spells.', color: '#8bc7ff', dur: 380 },
    { id: 'ambient', name: 'Ambient', desc: 'Soft atmospheric bed for static fields, frost mist, ember air and magical ambience.', color: '#a7b4c8', dur: 1900 }
  ];

  var ux = [
    { id: 'ui-click', name: 'Click', desc: 'Primary button press and menu selection.', color: '#e8eef8', dur: 130 },
    { id: 'ui-hover', name: 'Hover', desc: 'Very short focus/hover tick.', color: '#aab8ce', dur: 100 },
    { id: 'ui-confirm', name: 'Confirm', desc: 'Positive validation, purchase confirmation or accepted choice.', color: '#8fe3a7', dur: 260 },
    { id: 'ui-cancel', name: 'Cancel', desc: 'Back action, dismissed dialog or refused choice.', color: '#d8a0a0', dur: 230 },
    { id: 'ui-error', name: 'Error', desc: 'Invalid action, locked item or failed validation.', color: '#ff6f6f', dur: 360 },
    { id: 'ui-success', name: 'Success', desc: 'Small positive completion jingle.', color: '#9df0a5', dur: 420 },
    { id: 'ui-open', name: 'Open panel', desc: 'Inventory, drawer, menu or modal opening.', color: '#9fd0ff', dur: 220 },
    { id: 'ui-close', name: 'Close panel', desc: 'Inventory, drawer, menu or modal closing.', color: '#7fa5c8', dur: 190 },
    { id: 'ui-tab', name: 'Tab switch', desc: 'Changing category tabs or navigation pages.', color: '#c7b7ff', dur: 150 },
    { id: 'ui-equip', name: 'Equip item', desc: 'Weapon or armor equipped on a character slot.', color: '#ffd37a', dur: 260 },
    { id: 'ui-pickup', name: 'Pickup item', desc: 'Item picked into inventory or quick loot feedback.', color: '#aee8ff', dur: 190 },
    { id: 'ui-drop', name: 'Drop item', desc: 'Item dropped, sold or removed from inventory.', color: '#b8a48f', dur: 210 },
    { id: 'ui-coin', name: 'Coin', desc: 'Gold pickup, shop payment or currency gain.', color: '#ffd85e', dur: 220 },
    { id: 'ui-levelup', name: 'Level up', desc: 'Character level-up or major progression reward.', color: '#fff1a8', dur: 650 },
    { id: 'ui-notification', name: 'Notification', desc: 'Quest update, inbox alert or non-blocking notification.', color: '#b9e6ff', dur: 280 }
  ];

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rand(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function effectsFor(id) {
    var list = ((window.EFFECT_MANIFEST && window.EFFECT_MANIFEST.effects) || []).filter(function (fx) { return (fx.sfx || 'impact') === id; });
    return list;
  }

  function drawWave(canvas, item, loop) {
    var w = canvas.width, h = canvas.height;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(9,13,22,.72)';
    ctx.fillRect(0, 0, w, h);
    var rnd = rand(hash(item.id));
    var bars = 72;
    var center = h / 2;
    for (var i = 0; i < bars; i++) {
      var x = 8 + i * ((w - 16) / bars);
      var phase = i / (bars - 1);
      var attackEnv = Math.min(1, phase * 8);
      var release = Math.pow(1 - phase, item.id.indexOf('ui-') === 0 ? 2.4 : 1.15);
      var texture = 0.3 + rnd() * 0.7;
      var amp = Math.max(0.04, (loop ? 0.55 : attackEnv * release) * texture);
      var bh = Math.max(2, amp * h * 0.78);
      ctx.fillStyle = item.color;
      ctx.globalAlpha = 0.34 + amp * 0.58;
      ctx.fillRect(x, center - bh / 2, Math.max(2, (w - 24) / bars * 0.55), bh);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,.08)';
    ctx.beginPath();
    ctx.moveTo(0, center);
    ctx.lineTo(w, center);
    ctx.stroke();
  }

  function usageText(item) {
    if (item.id.indexOf('ui-') === 0) return 'UX · interface';
    var list = effectsFor(item.id);
    if (!list.length) return 'combat layer';
    var names = list.slice(0, 3).map(function (fx) { return fx.name || fx.id; }).join(' · ');
    return list.length + ' effects — ' + names + (list.length > 3 ? '…' : '');
  }

  function snippet(item, loop) {
    var call = loop
      ? '  // Start from a click or key press.\n  const stop = EffectLabSFX.playAmbience(\'' + item.id + '\');\n  // Call stop() to fade out and end the loop.'
      : '  EffectLabSFX.play(\'' + item.id + '\');';
    return '<script src="web/js/sfx.js"><\/script>\n<script>\n' + call + '\n<\/script>';
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text);
  }

  function setLoopPlaying(node, item, on) {
    node.classList.toggle('is-playing', on);
    var icon = node.querySelector('.sound-play');
    icon.textContent = on ? '■' : '▶';
    icon.setAttribute('aria-label', (on ? 'Stop ' : 'Play ') + item.name);
    node.querySelector('[data-act="play"]').textContent = on ? 'Stop loop' : 'Play loop';
  }

  function stopLoop() {
    if (!activeLoop) return;
    activeLoop.stop();
    setLoopPlaying(activeLoop.node, activeLoop.item, false);
    activeLoop = null;
  }

  function play(item, node, loop) {
    if (!window.EffectLabSFX) return;
    var wasPlaying = activeLoop && activeLoop.node === node;
    stopLoop();
    if (wasPlaying) return;
    document.querySelectorAll('.sound-card.is-playing').forEach(function (card) { card.classList.remove('is-playing'); });
    if (loop) {
      var stop = window.EffectLabSFX.playAmbience(item.id);
      if (stop) {
        activeLoop = { node: node, item: item, stop: stop };
        setLoopPlaying(node, item, true);
      }
    } else {
      window.EffectLabSFX.unlock();
      window.EffectLabSFX.play(item.id);
      node.classList.add('is-playing');
      setTimeout(function () { node.classList.remove('is-playing'); }, item.dur + 180);
    }
  }

  function card(item, kind) {
    var art = document.createElement('article');
    var loop = kind === 'ambience';
    var label = loop ? 'LOOP' : kind === 'ux' ? 'UX' : 'ATTACK';
    var usage = loop ? window.EffectLabSFX.ambienceDurations[item.id] + ' s · Stereo · Seamless loop' : usageText(item);
    art.className = 'card algo-card sound-card sound-card--' + kind;
    art.innerHTML =
      '<div class="card__stage sound-stage"><canvas width="320" height="132" aria-hidden="true"></canvas>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:' + item.color + '"><i class="dot" style="--c:' + item.color + '"></i>' + label + '</span><span class="badge badge--dur">WebAudio</span></div>' +
        '<button class="sound-play" type="button" aria-label="Play ' + esc(item.name) + '">▶</button>' +
      '</div>' +
      '<div class="card__body"><div class="card__text"><h3 class="card__name">' + esc(item.name) + '</h3><p class="card__id">' + esc(item.id) + '</p>' +
      '<p class="sound-desc">' + esc(item.desc) + '</p><p class="sound-usage mono">' + esc(usage) + '</p>' +
      '<div class="sound-actions"><button class="btn btn--primary btn--sm" type="button" data-act="play">' + (loop ? 'Play loop' : 'Play') + '</button><button class="btn btn--sm" type="button" data-act="copy">Copy API</button></div>' +
      '</div></div>';
    drawWave(art.querySelector('canvas'), item, loop);
    art.addEventListener('click', function (ev) {
      var act = ev.target && ev.target.dataset ? ev.target.dataset.act : '';
      if (act === 'copy') {
        ev.stopPropagation();
        copy(snippet(item, loop));
        var btn = ev.target;
        btn.textContent = 'Copied';
        setTimeout(function () { btn.textContent = 'Copy API'; }, 900);
        return;
      }
      play(item, art, loop);
    });
    return art;
  }

  function section(title, list, kind) {
    var wrap = document.createElement('section');
    wrap.className = 'sound-section';
    wrap.innerHTML = '<h2 class="sound-section__title">' + esc(title) + '</h2><div class="algo-grid sound-grid"></div>';
    var grid = wrap.querySelector('.sound-grid');
    list.forEach(function (item) { grid.appendChild(card(item, kind)); });
    return wrap;
  }

  function build() {
    var grid = el('sounds-grid');
    if (!grid) return;
    grid.innerHTML = '';
    grid.appendChild(section('Environment loops', ambience, 'ambience'));
    grid.appendChild(section('2D effect attack sounds', attack, 'attack'));
    grid.appendChild(section('UX / interface sounds', ux, 'ux'));
    var count = el('sounds-count');
    if (count) count.textContent = summary() + ' · WebAudio only (no WAV/OGG downloads)';
    var rail = el('nav-sounds-count');
    if (rail) rail.textContent = String(ambience.length + attack.length + ux.length);
  }

  function summary() {
    return ambience.length + ' environment loops · ' + attack.length + ' attack types · ' + ux.length + ' UX cues';
  }

  function wire() {
    var mute = el('sounds-mute');
    if (mute) mute.addEventListener('click', function () {
      if (!window.EffectLabSFX) return;
      var next = !window.EffectLabSFX.isMuted();
      window.EffectLabSFX.setMuted(next);
      mute.setAttribute('aria-pressed', String(next));
      mute.textContent = next ? 'Unmute' : 'Mute';
    });
    var volume = el('sounds-volume');
    if (volume) volume.addEventListener('input', function () {
      if (window.EffectLabSFX) window.EffectLabSFX.setVolume(Number(volume.value) / 100);
      var out = el('sounds-volume-value');
      if (out) out.textContent = volume.value + '%';
    });
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    build();
    wire();
  }
  function setActive(on) {
    if (on) mount();
    else stopLoop();
  }

  window.SoundsLabUI = {
    mount: mount,
    setActive: setActive,
    count: function () { return ambience.length + attack.length + ux.length; },
    summary: summary
  };
})();
