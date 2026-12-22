/* ASSET BOOK · three.js level-design tilemap viewer (orbit with mouse/touch) */
import * as THREE from '../vendor/three.module.js';

(function () {
  'use strict';

  var st = {
    renderer: null, scene: null, camera: null, canvas: null,
    yaw: 0.72, pitch: 0.92, radius: 80,
    target: new THREE.Vector3(), drag: null, map: null
  };

  function hash01(seed, x, y) {
    var h = (seed >>> 0) ^ Math.imul(x + 101, 374761393) ^ Math.imul(y + 203, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function canvasTexture(cv) {
    var t = new THREE.CanvasTexture(cv);
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    t.generateMipmaps = false;
    return t;
  }

  function face(id, side) {
    if (window.ALGO && window.ALGO.util) return window.ALGO.util.face(id, side || 'top');
    var c = document.createElement('canvas');
    c.width = 16; c.height = 16;
    return c;
  }

  function isBiome(map) {
    return map && Array.isArray(map.tiles) && Array.isArray(map.zones);
  }

  function dims(map) {
    return isBiome(map)
      ? { w: map.width, h: map.height }
      : { w: map.cols, h: map.rows };
  }

  function biomeThemeAt(map, idx) {
    if (map.cellThemes && map.cellThemes[idx]) return window.BiomeLab.theme(map.cellThemes[idx]);
    return window.BiomeLab.theme(map.theme);
  }

  function biomeCell(map, x, y) {
    var idx = y * map.width + x;
    var type = map.terrain[idx];
    var t = biomeThemeAt(map, idx);
    var tiles = t.tiles;
    var r = hash01(map.seed + 19, x, y);
    var id = tiles.grass;
    var h = 0.72 + hash01(map.seed + 101, x, y) * 0.18;
    if (type === 'water') { id = tiles.water; h = 0.28; }
    else if (type === 'ice') { id = tiles.ice; h = 0.34; }
    else if (type === 'path') {
      var bridge = map.bridges && map.bridges[x + ',' + y];
      id = bridge ? tiles.bridge : (r < 0.18 ? tiles.dirt : tiles.path);
      h = bridge && map.example ? 0.85 : 0.58;
    }
    else if (type === 'dirt') id = tiles.dirt;
    else if (type === 'vegetation') { id = tiles.vegetation; h = 2.15 + r * 0.65; }
    else if (type === 'stone') { id = tiles.stone; h = 1.55 + r * 0.65; }
    else if (type === 'sand') id = tiles.sand;
    else if (type === 'snow') id = r < 0.08 ? tiles.grassAlt : tiles.snow;
    else if (type === 'mud') id = tiles.mud;
    else if (type === 'clay') id = tiles.clay;
    else if (type === 'poi') { id = tiles.dirt; h = 0.9; }
    else if (type === 'grass') id = r < 0.09 ? tiles.grassAlt : tiles.grass;
    return { top: id, side: id, height: h, type: type };
  }

  function dungeonCell(map, x, y) {
    var code = map.tiles[y][x];
    var t = window.DungeonLab.theme(map.theme);
    var tiles = t.tiles;
    var r = hash01(map.seed + 19, x, y);
    if (code === 0) return { top: tiles.wall, side: tiles.wall, height: 0, type: 'void' };
    if (code === 7) {
      function wallAt(xx, yy) {
        return xx >= 0 && yy >= 0 && xx < map.cols && yy < map.rows && map.tiles[yy][xx] === 7;
      }
      function walkAt(xx, yy) {
        if (xx < 0 || yy < 0 || xx >= map.cols || yy >= map.rows) return false;
        var next = map.tiles[yy][xx];
        return next > 0 && next !== 7;
      }
      var wallEW = wallAt(x - 1, y) || wallAt(x + 1, y);
      var wallNS = wallAt(x, y - 1) || wallAt(x, y + 1);
      var walkEW = walkAt(x - 1, y) || walkAt(x + 1, y);
      var walkNS = walkAt(x, y - 1) || walkAt(x, y + 1);
      var horizontal = walkNS || (!walkEW && wallEW && !wallNS);
      var vertical = walkEW || (!walkNS && wallNS && !wallEW);
      var inset = 0.375;
      var box = horizontal && !vertical
        ? { x0: 0, x1: 1, z0: inset, z1: 1 - inset }
        : vertical && !horizontal
          ? { x0: inset, x1: 1 - inset, z0: 0, z1: 1 }
          : { x0: inset, x1: 1 - inset, z0: inset, z1: 1 - inset };
      return {
        top: tiles.wall, side: tiles.wall, height: 3.1, type: 'wall', thin: true,
        x0: box.x0, x1: box.x1, z0: box.z0, z1: box.z1
      };
    }
    if (code === 9) return { top: 'terracotta', side: 'terracotta', height: 2.45, type: 'locked gate' };
    if (code === 10) return { top: 'prismarine', side: 'prismarine', height: 0.86, type: 'shortcut' };
    if (code === 3) return { top: tiles.door, side: tiles.door, height: 1.05, type: 'door' };
    if (code === 2) return { top: r < 0.14 ? tiles.floorAlt : tiles.corridor, side: tiles.corridor, height: 0.86, type: 'corridor' };
    var top = r < 0.2 ? tiles.floorAlt : tiles.floor;
    if (tiles.hazard && t.hazardChance && r < t.hazardChance && code === 1) top = tiles.hazard;
    return { top: top, side: tiles.floor, height: 1, type: code === 4 ? 'entrance' : code === 5 ? 'boss' : code === 6 ? 'treasure' : 'floor' };
  }

  function cellAt(map, x, y) {
    return isBiome(map) ? biomeCell(map, x, y) : dungeonCell(map, x, y);
  }

  function makeAtlas() {
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    var ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    var used = {};
    var next = 0;
    var cols = 32;
    return {
      canvas: cv,
      add: function (id, side) {
        var key = id + '|' + side;
        if (used[key] != null) return used[key];
        var idx = next++;
        used[key] = idx;
        var col = idx % cols, row = Math.floor(idx / cols);
        ctx.drawImage(face(id, side), col * 16, row * 16);
        return idx;
      },
      uv: function (idx) {
        var col = idx % cols, row = Math.floor(idx / cols);
        var inset = 0.006;
        return {
          u0: col / cols + inset,
          v0: 1 - (row + 1) / cols + inset,
          u1: (col + 1) / cols - inset,
          v1: 1 - row / cols - inset
        };
      }
    };
  }

  function buildGeometry(map, atlas) {
    var d = dims(map);
    var w = d.w, h = d.h;
    var cells = new Array(w * h);
    var x, y, idx;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) cells[y * w + x] = cellAt(map, x, y);
    function heightAt(xx, yy) {
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) return 0;
      return cells[yy * w + xx].height;
    }

    var pos = [], uv = [], indices = [];
    function quad(a, b, c, d2, texIndex) {
      var base = pos.length / 3;
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d2[0], d2[1], d2[2]);
      var u = atlas.uv(texIndex);
      uv.push(u.u0, u.v0, u.u0, u.v1, u.u1, u.v1, u.u1, u.v0);
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }

    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        idx = y * w + x;
        var cell = cells[idx];
        var z0 = 0, z1 = cell.height;
        if (z1 <= 0) continue;
        var topTex = atlas.add(cell.top, 'top');
        var sideTex = atlas.add(cell.side, 'left');
        if (cell.thin) {
          var x0 = x + cell.x0, x1 = x + cell.x1;
          var y0 = y + cell.z0, y1 = y + cell.z1;
          quad([x0, z1, y0], [x0, z1, y1], [x1, z1, y1], [x1, z1, y0], topTex);
          quad([x0, 0, y0], [x1, 0, y0], [x1, z1, y0], [x0, z1, y0], sideTex);
          quad([x0, 0, y1], [x0, z1, y1], [x1, z1, y1], [x1, 0, y1], sideTex);
          quad([x0, 0, y0], [x0, z1, y0], [x0, z1, y1], [x0, 0, y1], sideTex);
          quad([x1, 0, y0], [x1, 0, y1], [x1, z1, y1], [x1, z1, y0], sideTex);
          continue;
        }
        quad([x, z1, y], [x, z1, y + 1], [x + 1, z1, y + 1], [x + 1, z1, y], topTex);
        var n;
        n = heightAt(x, y - 1);
        if (n < z1) quad([x, n, y], [x + 1, n, y], [x + 1, z1, y], [x, z1, y], sideTex);
        n = heightAt(x, y + 1);
        if (n < z1) quad([x, n, y + 1], [x, z1, y + 1], [x + 1, z1, y + 1], [x + 1, n, y + 1], sideTex);
        n = heightAt(x - 1, y);
        if (n < z1) quad([x, n, y], [x, z1, y], [x, z1, y + 1], [x, n, y + 1], sideTex);
        n = heightAt(x + 1, y);
        if (n < z1) quad([x + 1, n, y], [x + 1, n, y + 1], [x + 1, z1, y + 1], [x + 1, z1, y], sideTex);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return { geometry: geo, cells: cells, width: w, height: h };
  }

  function disposeScene() {
    if (!st.scene) return;
    st.scene.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        var mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
      }
    });
    st.scene = null;
  }

  function markerColor(type) {
    if (type === 'entrance') return 0x35e881;
    if (type === 'boss') return 0xe84242;
    if (type === 'treasure') return 0xffc84d;
    if (type === 'key') return 0xffca61;
    if (type === 'locked gate') return 0xfc7394;
    if (type === 'oasis') return 0x45cfff;
    if (type === 'grove') return 0x50d568;
    if (type === 'ruin') return 0xbec8d9;
    if (type === 'camp') return 0xff8a45;
    if (type === 'stones') return 0xb9b0a4;
    return 0x66e08a;
  }

  function addMarkers(scene, map, built) {
    var markers = [];
    if (isBiome(map)) {
      markers = map.pois.map(function (p) { return { x: p.x, y: p.y, type: p.type }; });
    } else {
      map.rooms.forEach(function (r) {
        if (!['entrance', 'boss', 'treasure', 'key'].includes(r.type)) return;
        markers.push({ x: r.x + r.w / 2, y: r.y + r.h / 2, type: r.type });
      });
      Object.keys(map.features || {}).forEach(function (key) {
        if (map.features[key] !== 9) return;
        var pos = key.split(',').map(Number);
        markers.push({ x: pos[1], y: pos[0], type: 'locked gate' });
      });
    }
    markers.forEach(function (m) {
      var x = Math.floor(m.x), y = Math.floor(m.y);
      if (x < 0 || y < 0 || x >= built.width || y >= built.height) return;
      var baseH = built.cells[y * built.width + x].height;
      var mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.1, 0),
        new THREE.MeshBasicMaterial({ color: markerColor(m.type) })
      );
      mesh.position.set(x + 0.5 - built.width / 2, baseH + 2.1, y + 0.5 - built.height / 2);
      scene.add(mesh);
    });
  }

  function buildWorld(map) {
    disposeScene();
    var atlas = makeAtlas();
    var built = buildGeometry(map, atlas);
    var tex = canvasTexture(atlas.canvas);
    var mat = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide });
    var scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 1.6));
    var sun = new THREE.DirectionalLight(0xffffff, 1.8);
    sun.position.set(0.6, 1.6, 0.45);
    scene.add(sun);
    var mesh = new THREE.Mesh(built.geometry, mat);
    mesh.position.set(-built.width / 2, 0, -built.height / 2);
    scene.add(mesh);
    addMarkers(scene, map, built);
    st.scene = scene;
    st.target.set(0, 0.7, 0);
    st.radius = Math.max(built.width, built.height) * 1.05;
    st.pitch = 0.82;
    st.camera.near = 0.1;
    st.camera.far = Math.max(300, st.radius * 5);
    st.camera.updateProjectionMatrix();
  }

  function resize() {
    if (!st.renderer || !st.canvas) return;
    st.renderer.setSize(st.canvas.width, st.canvas.height, false);
    st.camera.aspect = st.canvas.width / st.canvas.height;
    st.camera.updateProjectionMatrix();
  }

  function render() {
    if (!st.renderer || !st.scene || !st.camera) return;
    var sp = Math.sin(st.pitch), cp = Math.cos(st.pitch);
    st.camera.position.set(
      st.target.x + st.radius * sp * Math.sin(st.yaw),
      st.target.y + st.radius * cp,
      st.target.z + st.radius * sp * Math.cos(st.yaw)
    );
    st.camera.lookAt(st.target);
    st.renderer.render(st.scene, st.camera);
  }

  function bind(canvas) {
    if (canvas.dataset.orbit) return;
    canvas.dataset.orbit = '1';
    canvas.style.cursor = 'grab';
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', function (e) {
      st.drag = { x: e.clientX, y: e.clientY };
      canvas.style.cursor = 'grabbing';
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!st.drag) return;
      st.yaw -= (e.clientX - st.drag.x) * 0.008;
      st.pitch -= (e.clientY - st.drag.y) * 0.006;
      st.pitch = Math.max(0.18, Math.min(1.35, st.pitch));
      st.drag.x = e.clientX; st.drag.y = e.clientY;
      render();
    });
    canvas.addEventListener('pointerup', function () { st.drag = null; canvas.style.cursor = 'grab'; });
    canvas.addEventListener('pointercancel', function () { st.drag = null; canvas.style.cursor = 'grab'; });
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      st.radius = Math.max(12, Math.min(420, st.radius * (1 + e.deltaY * 0.0012)));
      render();
    }, { passive: false });
  }

  function start(canvas, map) {
    if (st.renderer && st.canvas !== canvas) {
      st.renderer.dispose();
      st.renderer = null;
      st.camera = null;
    }
    st.canvas = canvas;
    st.map = map;
    if (!st.renderer) {
      st.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
      st.renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
      st.camera = new THREE.PerspectiveCamera(42, canvas.width / canvas.height, 0.1, 1000);
      bind(canvas);
    }
    resize();
    buildWorld(map);
    render();
    return api;
  }

  function stop() { disposeScene(); }

  var api = {
    start: start,
    stop: stop,
    render: render,
    get map() { return st.map; }
  };
  window.LevelDesign3D = api;
})();
