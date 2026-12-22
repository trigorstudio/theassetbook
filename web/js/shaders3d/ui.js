/* ASSET BOOK · Shaders tab (three.js, WebGL) */
import { THREE, Viewer } from './core3d.js';
import water from './water.js';
import clouds from './clouds.js';
import terrain from './terrain.js';
import toon from './toon.js';
import cel from './cel.js';
import pbr from './pbr.js';
import lava from './lava.js?v=2';
import hologram from './hologram.js';
import { TYPES2D, ready as ready2D } from './two-d.js';

const TYPES = [water, clouds, terrain, toon, cel, pbr, lava, hologram];
let mode = '3d';
try { mode = localStorage.getItem('assetbook:shader-mode') || '3d'; } catch (e) {}
function activeTypes() { return mode === '2d' ? TYPES2D : TYPES; }

const el = function (id) { return document.getElementById(id); };
let mounted = false;
let drawer = null;
let canvas = null;
let preview = null;
let viewer = null;
let active = null;
let values = {};
let cards = {};
let timer = null;
let time = 0;
let playing = true;
let last = 0;
let renderTimer = null;
let gridViewer = null;
let cardInstances = {};
let cardRaf = 0;
let cardLast = 0;

function defaults(type) {
  if (!values[type.id]) {
    const v = {};
    (type.params || []).forEach(p => { v[p.key] = p.value; });
    values[type.id] = v;
  }
  return values[type.id];
}

function cardThumb(type) {
  const inst = type.create({ thumbnail: true });
  if (viewer && viewer.renderer) viewer.renderer.toneMapping = inst.flat2d ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  if (inst.resize) inst.resize(320, 180);
  viewer.setInstance(inst, { ...defaults(type), ...type.thumbnailParams });
  viewer.render(1.4);
  const out = document.createElement('canvas');
  out.width = 320;
  out.height = 180;
  out.getContext('2d').drawImage(viewer.canvas, 0, 0, 320, 180);
  inst.dispose();
  viewer.inst = null;
  return out;
}

function card(type) {
  const art = document.createElement('article');
  art.className = 'card algo-card shader-card';
  art.tabIndex = 0;
  art.setAttribute('role', 'button');
  art.setAttribute('aria-label', 'Open ' + type.name);
  art.innerHTML =
    '<div class="card__stage"><canvas width="320" height="180" aria-hidden="true"></canvas>' +
      '<div class="card__badges"><span class="badge badge--cat" style="--c:#8fd6ff"><i class="dot" style="--c:#8fd6ff"></i>' + type.badge + '</span><span class="badge badge--dur">' + type.kind + '</span></div>' +
    '</div>' +
    '<div class="card__body"><div class="card__text"><h3 class="card__name">' + type.name + '</h3><p class="card__id">' + type.id + '</p>' +
    '<p class="card__tags">' + type.tags.map(t => '<span>' + t + '</span>').join('') + '</p></div></div>';

  const cv = art.querySelector('canvas');
  cards[type.id] = cv;
  try {
    const thumb = cardThumb(type);
    cv.getContext('2d').drawImage(thumb, 0, 0);
  } catch (e) {
    const g = cv.getContext('2d');
    g.fillStyle = '#111823';
    g.fillRect(0, 0, 320, 180);
    g.fillStyle = '#e05a4a';
    g.font = '12px monospace';
    g.fillText('WebGL unavailable: ' + e.message, 10, 20);
  }

  art.addEventListener('click', () => open(type));
  art.addEventListener('keydown', ev => {
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(type); }
  });
  return art;
}

function buildGrid() {
  if (mode === '2d') {
    ready2D().then(function () {
      if (mode === '2d') buildGridNow();
    }).catch(function () {});
    return;
  }
  buildGridNow();
}

function stopCardLoop() {
  if (cardRaf) cancelAnimationFrame(cardRaf);
  cardRaf = 0;
  Object.keys(cardInstances).forEach(function (id) {
    if (cardInstances[id] && cardInstances[id].dispose) cardInstances[id].dispose();
  });
  cardInstances = {};
  if (gridViewer) { gridViewer.dispose(); gridViewer = null; }
}

function startCardLoop() {
  if (!Object.keys(cards).length) return;
  const tmp = document.createElement('canvas');
  tmp.width = 320;
  tmp.height = 180;
  gridViewer = new Viewer(tmp, false);
  gridViewer.renderer.toneMapping = THREE.NoToneMapping;
  const list = TYPES2D;
  list.forEach(function (t) {
    const inst = t.create();
    inst.resize(320, 180);
    cardInstances[t.id] = inst;
  });
  cardLast = 0;
  function tick(now) {
    if (mode !== '2d' || !gridViewer) return;
    cardRaf = requestAnimationFrame(tick);
    if (drawer && drawer.classList.contains('is-open')) return;
    if (now - cardLast < 66) return;
    cardLast = now;
    const t = now / 1000;
    list.forEach(function (type) {
      const inst = cardInstances[type.id];
      const cv = cards[type.id];
      if (!inst || !cv) return;
      gridViewer.setInstance(inst, defaults(type));
      gridViewer.render(t);
      cv.getContext('2d').drawImage(gridViewer.canvas, 0, 0, 320, 180);
    });
  }
  cardRaf = requestAnimationFrame(tick);
}

function buildGridNow() {
  stopCardLoop();
  const grid = el('shader-grid');
  if (!grid) return;
  grid.innerHTML = '';
  const tmp = document.createElement('canvas');
  tmp.width = 320;
  tmp.height = 180;
  viewer = new Viewer(tmp, false);
  activeTypes().forEach(t => grid.appendChild(card(t)));
  viewer.inst = null;
  viewer.dispose();
  viewer = null;

  if (mode === '2d') startCardLoop();

  const total = TYPES.length + TYPES2D.length;
  const count = el('shader-count');
  if (count) count.textContent = total + ' shaders · ' + TYPES.length + ' 3D + ' + TYPES2D.length + ' 2D';
  const rail = el('nav-shaders-count');
  if (rail) rail.textContent = String(total);
  const note = el('rail-note');
  if (note) note.textContent = total + ' shaders · ' + (mode === '2d' ? '2D UI · cave troll' : 'three.js');
  const seg = el('s-mode');
  if (seg) seg.querySelectorAll('button').forEach(function (b) { b.classList.toggle('is-on', b.dataset.smode === mode); });
}

function paramsUI(type) {
  const box = el('s-params');
  box.innerHTML = '';
  const v = defaults(type);
  (type.params || []).forEach(p => {
    const row = document.createElement('label');
    row.className = 'ctl';
    if (p.type === 'color') {
      row.innerHTML = '<span><span>' + p.label + '</span> <b>' + v[p.key] + '</b></span>' +
        '<input type="color" value="' + v[p.key] + '">';
      const input = row.querySelector('input');
      const out = row.querySelector('b');
      input.addEventListener('input', () => {
        v[p.key] = input.value;
        out.textContent = input.value;
        draw();
      });
    } else {
      row.innerHTML = '<span><span>' + p.label + '</span> <b>' + v[p.key] + '</b></span>' +
        '<input type="range" min="' + p.min + '" max="' + p.max + '" step="' + p.step + '" value="' + v[p.key] + '">';
      const input = row.querySelector('input');
      const out = row.querySelector('b');
      input.addEventListener('input', () => {
        v[p.key] = Number(input.value);
        out.textContent = input.value;
        draw();
      });
    }
    box.appendChild(row);
  });
}

function draw() {
  if (!active || !viewer) return;
  viewer.render(time);
  const hud = el('s-time');
  if (hud) hud.textContent = time.toFixed(2) + ' s';
}

function resizeFullscreen() {
  if (!active || !preview.classList.contains('is-fullscreen')) return;
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const scale = Math.min(1, Math.sqrt((1280 * 720) / (width * height)));
  const w = Math.max(1, Math.floor(width * scale));
  const h = Math.max(1, Math.floor(height * scale));
  if (canvas.width === w && canvas.height === h) return;
  viewer.resize(w, h);
  draw();
}

function setFullscreen(fullscreen) {
  preview.classList.toggle('is-fullscreen', fullscreen);
  if (fullscreen) {
    resizeFullscreen();
  } else {
    viewer.resize(800, 450);
    draw();
  }
}

function open(type) {
  if (!drawer) return;
  active = type;
  time = 0;
  playing = true;
  const play = el('s-play');
  if (play) { play.textContent = 'Pause'; play.setAttribute('aria-pressed', 'true'); }

  el('s-name').textContent = type.name;
  el('s-id').textContent = type.id;
  el('s-desc').textContent = type.description;
  el('s-tags').innerHTML = type.tags.map(t => '<span>' + t + '</span>').join('');
  const openLink = el('s-open');
  const dlLink = el('s-dl');
  if (openLink && type.file) openLink.href = type.file;
  if (dlLink && type.file) dlLink.href = type.file;
  paramsUI(type);

  if (!viewer) viewer = new Viewer(canvas, true, () => { if (!playing) draw(); });
  else if (viewer.inst) viewer.inst.dispose();
  const inst = type.create();
  viewer.renderer.toneMapping = inst.flat2d ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  viewer.setInstance(inst, defaults(type));
  viewer.resize(canvas.width, canvas.height);
  viewer.resetOrbit();

  drawer.classList.add('is-open');
  drawer.setAttribute('aria-hidden', 'false');
  el('sscrim').hidden = false;
  document.body.classList.add('no-scroll');
  draw();

  if (timer) clearInterval(timer);
  last = performance.now();
  timer = setInterval(loop, 33);
}

function loop() {
  if (!active || !viewer) return;
  const now = performance.now();
  const dt = Math.min(0.06, (now - last) / 1000 || 0);
  last = now;
  if (playing) { time += dt; draw(); }
}

function step(dir) {
  const list = activeTypes();
  const idx = list.indexOf(active);
  if (idx < 0) return;
  open(list[(idx + dir + list.length) % list.length]);
}

function close() {
  if (!drawer) return;
  drawer.classList.remove('is-open');
  drawer.setAttribute('aria-hidden', 'true');
  el('sscrim').hidden = true;
  document.body.classList.remove('no-scroll');
  active = null;
  if (timer) { clearInterval(timer); timer = null; }
  if (viewer && viewer.inst) { viewer.inst.dispose(); viewer.inst = null; }
  if (preview.classList.contains('is-fullscreen')) setFullscreen(false);
}

function wire() {
  drawer = el('sdrawer');
  canvas = el('s-canvas');
  if (!drawer || !canvas) return;
  preview = canvas.parentElement;
  new ResizeObserver(resizeFullscreen).observe(canvas);

  el('s-close').addEventListener('click', close);
  const modeBox = el('s-mode');
  if (modeBox) modeBox.addEventListener('click', function (ev) {
    const b = ev.target.closest('button[data-smode]');
    if (!b) return;
    mode = b.dataset.smode;
    try { localStorage.setItem('assetbook:shader-mode', mode); } catch (e) {}
    if (drawer && drawer.classList.contains('is-open')) close();
    buildGrid();
  });
  el('s-prev').addEventListener('click', () => step(-1));
  el('s-next').addEventListener('click', () => step(1));
  document.addEventListener('keydown', (e) => {
    if (!drawer.classList.contains('is-open')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });
  el('sscrim').addEventListener('click', close);

  el('s-play').addEventListener('click', function () {
    playing = !playing;
    this.textContent = playing ? 'Pause' : 'Play';
    this.setAttribute('aria-pressed', playing ? 'true' : 'false');
    last = performance.now();
  });

  el('s-reset').addEventListener('click', function () {
    if (!active) return;
    const v = values[active.id];
    (active.params || []).forEach(p => { v[p.key] = p.value; });
    paramsUI(active);
    if (viewer) viewer.resetOrbit();
    time = 0;
    draw();
  });

  const seedRow = el('s-seed-input');
  if (seedRow) {
    const ctl = seedRow.closest('.ctl');
    if (ctl) ctl.style.display = 'none';
  }

  const full = el('s-full');
  if (full) full.addEventListener('click', () => {
    if (active) setFullscreen(!preview.classList.contains('is-fullscreen'));
  });

  document.addEventListener('keydown', ev => {
    if (!active) return;
    if (ev.key === 'Escape') {
      if (preview.classList.contains('is-fullscreen')) {
        setFullscreen(false);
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
  if (on) {
    mount();
    if (mode === '2d' && !cardRaf) startCardLoop();
  } else {
    close();
    stopCardLoop();
  }
}

window.ShaderLab = {
  mount,
  setActive,
  open,
  count: () => TYPES.length + TYPES2D.length,
  list: () => activeTypes().map(t => t.id), mode: () => mode
};
