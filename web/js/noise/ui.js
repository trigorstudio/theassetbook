/* ASSET BOOK · Noise tab UI */
(function () {
  'use strict';

  var el = function (id) { return document.getElementById(id); };
  var mounted = false;
  var drawer = null;
  var canvas = null;
  var active = null;
  var seeds = {};
  var values = {};
  var cards = {};
  var timer = null;

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function types() { return window.NoiseLab ? window.NoiseLab.types : []; }
  function seedFor(type) {
    if (seeds[type.id] === undefined) seeds[type.id] = 1337 + type.id.length * 971;
    return seeds[type.id];
  }
  function paramsFor(type) {
    if (!values[type.id]) values[type.id] = window.NoiseLab.defaults(type);
    return values[type.id];
  }
  function allParams(type) { return (type.params || []).concat(window.NoiseLab.commonParams); }

  function renderTo(cv, type, w, h, seed) {
    cv.width = w;
    cv.height = h;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    try {
      window.NoiseLab.render(ctx, w, h, type, paramsFor(type), seed === undefined ? seedFor(type) : seed);
    } catch (err) {
      ctx.fillStyle = '#e05a4a';
      ctx.font = '12px monospace';
      ctx.fillText('render error: ' + err.message, 12, 22);
    }
  }

  function card(type) {
    var art = document.createElement('article');
    art.className = 'card algo-card noise-card';
    art.tabIndex = 0;
    art.setAttribute('role', 'button');
    art.setAttribute('aria-label', 'Open ' + type.name);
    art.innerHTML =
      '<div class="card__stage"><canvas width="320" height="180" aria-hidden="true"></canvas>' +
        '<div class="card__badges"><span class="badge badge--cat" style="--c:#8fe3a7"><i class="dot" style="--c:#8fe3a7"></i>NOISE</span><span class="badge badge--dur">seeded</span></div>' +
      '</div>' +
      '<div class="card__body"><div class="card__text"><h3 class="card__name">' + esc(type.name) + '</h3><p class="card__id">' + esc(type.id) + '</p>' +
      '<p class="card__tags">' + type.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</p></div></div>';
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
    var grid = el('noise-grid');
    if (!grid) return;
    grid.innerHTML = '';
    types().forEach(function (type) { grid.appendChild(card(type)); });
    var count = el('noise-count');
    if (count) count.textContent = types().length + ' noise fields';
    var rail = el('nav-noise-count');
    if (rail) rail.textContent = String(types().length);
  }

  function paramsUI(type) {
    var box = el('n-params');
    box.innerHTML = '';
    var vals = paramsFor(type);
    allParams(type).forEach(function (p) {
      var row = document.createElement('label');
      row.className = 'ctl noise-ctl';
      if (p.type === 'select') {
        row.innerHTML = '<span>' + esc(p.label) + '</span><select>' + p.options.map(function (opt) {
          return '<option value="' + opt + '"' + (vals[p.key] === opt ? ' selected' : '') + '>' + opt + '</option>';
        }).join('') + '</select>';
        row.querySelector('select').addEventListener('change', function (ev) {
          vals[p.key] = ev.target.value;
          schedule();
        });
      } else if (p.type === 'checkbox') {
        row.innerHTML = '<span>' + esc(p.label) + '</span><input type="checkbox"' + (vals[p.key] ? ' checked' : '') + '>';
        row.querySelector('input').addEventListener('change', function (ev) {
          vals[p.key] = ev.target.checked ? 1 : 0;
          schedule();
        });
      } else {
        row.innerHTML = '<span><span>' + esc(p.label) + '</span> <b data-for="' + p.key + '">' + vals[p.key] + '</b></span>' +
          '<input type="range" min="' + p.min + '" max="' + p.max + '" step="' + p.step + '" value="' + vals[p.key] + '">';
        var input = row.querySelector('input');
        var out = row.querySelector('b');
        input.addEventListener('input', function () {
          vals[p.key] = Number(input.value);
          out.textContent = input.value;
          schedule();
        });
      }
      box.appendChild(row);
    });
  }

  function schedule(ms) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { timer = null; draw(); }, ms === undefined ? 80 : ms);
  }

  function draw() {
    if (!active || !canvas) return;
    renderTo(canvas, active, 800, 450);
    el('n-stats').textContent = active.id + ' · seed ' + seedFor(active) + ' · ' + paramsFor(active).palette;
    updateJSON();
  }

  function jsonText() {
    if (!active) return '{}';
    return JSON.stringify(window.NoiseLab.serialize(active, paramsFor(active), seedFor(active)), null, 2);
  }
  function updateJSON() {
    var out = el('n-json');
    if (out) out.textContent = jsonText();
    var code = el('n-code');
    if (code && active) code.textContent = snippet(active);
  }

  function snippet(type) {
    var cfg = JSON.stringify(window.NoiseLab.serialize(type, paramsFor(type), seedFor(type)), null, 2);
    var extra = type.id === 'curl-noise'
      ? '\n// 2D divergence-free velocity vector { x, y } for particles & fluid flow:\n' +
        'const flow = NoiseLab.curl(u, v, config.params, config.seed);\n'
      : '';
    return '<script src="web/js/noise/noise.js"><\/script>\n<script>\n' +
      'const config = ' + cfg + ';\n\n' +
      '// u,v are noise-space coordinates; the result is always in [0,1].\n' +
      'const value = NoiseLab.sample(config.type, u, v, config.params, config.seed);\n' +
      extra +
      '<\/script>';
  }

  function open(type) {
    if (!drawer) return;
    active = type;
    el('n-name').textContent = type.name;
    el('n-id').textContent = type.id;
    el('n-desc').textContent = type.description;
    el('n-tags').innerHTML = type.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
    el('n-seed-input').value = seedFor(type);
    paramsUI(type);
    el('n-code').textContent = snippet(type);
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    el('nscrim').hidden = false;
    document.body.classList.add('no-scroll');
    draw();
  }

  function close() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    el('nscrim').hidden = true;
    document.body.classList.remove('no-scroll');
    active = null;
  }

  function step(dir) {
    var list = types();
    var idx = list.indexOf(active);
    if (idx < 0 || !list.length) return;
    open(list[(idx + dir + list.length) % list.length]);
  }

  function reroll() {
    if (!active) return;
    seeds[active.id] = Math.floor(Math.random() * 1000000);
    el('n-seed-input').value = seeds[active.id];
    draw();
    if (cards[active.id]) renderTo(cards[active.id], active, 320, 180);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text);
  }
  function downloadJSON() {
    if (!active) return;
    var blob = new Blob([jsonText()], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = active.id + '-noise.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }

  function wire() {
    drawer = el('noisedrawer');
    canvas = el('n-canvas');
    el('n-close').addEventListener('click', close);
    el('nscrim').addEventListener('click', close);
    el('n-prev').addEventListener('click', function () { step(-1); });
    el('n-next').addEventListener('click', function () { step(1); });
    el('n-reroll').addEventListener('click', reroll);
    var quickReroll = el('n-quick-reroll');
    if (quickReroll) quickReroll.addEventListener('click', reroll);
    el('n-copy-json').addEventListener('click', function () { copyText(jsonText()); });
    el('n-copy-code').addEventListener('click', function () { copyText(el('n-code').textContent); });
    el('n-download').addEventListener('click', downloadJSON);
    el('n-seed-input').addEventListener('change', function (ev) {
      if (!active) return;
      seeds[active.id] = Math.max(0, Math.round(Number(ev.target.value) || 0));
      ev.target.value = seeds[active.id];
      draw();
      if (cards[active.id]) renderTo(cards[active.id], active, 320, 180);
    });
    el('n-full').addEventListener('click', function () {
      var prev = drawer.querySelector('.drawer__preview');
      prev.classList.toggle('is-fullscreen');
      draw();
    });
    document.addEventListener('keydown', function (ev) {
      if (!active) return;
      if (ev.key === 'Escape') close();
      if (ev.key === 'ArrowLeft') step(-1);
      if (ev.key === 'ArrowRight') step(1);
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

  window.NoiseLabUI = {
    mount: mount,
    setActive: setActive,
    open: open,
    count: function () { return types().length; }
  };
})();
