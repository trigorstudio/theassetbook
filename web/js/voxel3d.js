/* ASSET BOOK · three.js voxel biome viewer (orbit with mouse) */
import * as THREE from '../vendor/three.module.js';

(function () {
  'use strict';

  var W = 960, H = 540, N = 13;

  /* ------------------------------------------------------------ noise ---- */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function perlin(seed) {
    var perm = [], i, j, k, tmp;
    for (i = 0; i < 256; i++) perm[i] = i;
    var rnd = rng(seed);
    for (j = 255; j > 0; j--) {
      k = (rnd() * (j + 1)) | 0;
      tmp = perm[j]; perm[j] = perm[k]; perm[k] = tmp;
    }
    var p = new Uint8Array(512);
    for (i = 0; i < 512; i++) p[i] = perm[i & 255];
    function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
    function lerp2(a, b, t) { return a + (b - a) * t; }
    function grad(h, x, y) {
      switch (h & 3) {
        case 0: return x + y;
        case 1: return -x + y;
        case 2: return x - y;
        default: return -x - y;
      }
    }
    return function (x, y) {
      var X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
      var xf = x - Math.floor(x), yf = y - Math.floor(y);
      var u = fade(xf), v = fade(yf);
      var aa = p[p[X] + Y], ab = p[p[X] + Y + 1], ba = p[p[X + 1] + Y], bb = p[p[X + 1] + Y + 1];
      return lerp2(lerp2(grad(aa, xf, yf), grad(ba, xf - 1, yf), u),
        lerp2(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u), v);
    };
  }

  function fbm(noise, x, y) {
    var v = 0, amp = 0.5, f = 1;
    for (var o = 0; o < 3; o++) { v += noise(x * f, y * f) * amp; f *= 2; amp *= 0.5; }
    return v;
  }

  function makeHeights(seed) {
    var noise = perlin(seed);
    var hrnd = rng(seed ^ 0x9e3779b9);
    var craterX = 4 + Math.floor(hrnd() * (N - 8));
    var craterY = 4 + Math.floor(hrnd() * (N - 8));
    var craterR = 1.3 + hrnd() * 1.1;
    var heights = [], i, j;
    for (var gy = 0; gy < N; gy++) {
      var row = [];
      for (var gx = 0; gx < N; gx++) {
        var v = fbm(noise, gx * 0.3 + 5, gy * 0.3 + 5);
        var ridge = 1 - Math.abs(fbm(noise, gx * 0.14 + 21, gy * 0.14 + 21));
        var rim = Math.min(gx, gy, N - 1 - gx, N - 1 - gy);
        var edge = rim <= 1 ? 0.22 : 1;
        var broad = fbm(noise, gx * 0.15 + 91, gy * 0.15 + 13);
        var h = 1 + Math.round(((v * 0.5 + 0.5) * 2.3 + (broad * 0.5 + 0.5) * 2.0 + ridge * 0.9) * edge);
        h = Math.max(0, Math.min(5, h));

        var coast = fbm(noise, gx * 0.55 + 201, gy * 0.55 + 77);
        if ((rim === 0 && coast > 0.24) || (rim === 1 && coast > 0.58)) h = 0;

        var hole = fbm(noise, gx * 0.19 + 57, gy * 0.19 + 41);
        var crater = Math.hypot(gx - craterX, gy - craterY) < craterR;
        if (rim > 1 && h > 1 && (crater || hole > 0.42)) h = 0;

        row.push(h);
      }
      heights.push(row);
    }
    return heights;
  }

  /* --------------------------------------------------------- three scene -- */
  var st = {
    renderer: null, scene: null, camera: null, mesh: null,
    meta: null, seed: 0, canvas: null, yaw: 0.72, pitch: 0.95, radius: 21,
    target: new THREE.Vector3(N / 2, 1.6, N / 2), drag: null
  };

  function canvasTexture(cv) {
    var t = new THREE.CanvasTexture(cv);
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    t.generateMipmaps = false;
    return t;
  }

  function buildGeometry(heights) {
    var topPos = [], topIdx = [], sidePos = [], sideIdx = [];
    var addQuad = function (pos, idx, a, b, c, d) {
      var base = pos.length / 3;
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    var hAt = function (x, z) {
      if (x < 0 || z < 0 || x >= N || z >= N) return 0;
      return heights[z][x];
    };

    for (var z = 0; z < N; z++) {
      for (var x = 0; x < N; x++) {
        var h = heights[z][x];
        if (!h) continue;
        // top of the column
        addQuad(topPos, topIdx,
          [x, h, z], [x, h, z + 1], [x + 1, h, z + 1], [x + 1, h, z]);
        // vertical faces, block by block
        for (var y = 0; y < h; y++) {
          if (hAt(x, z - 1) <= y) addQuad(sidePos, sideIdx,
            [x, y, z], [x + 1, y, z], [x + 1, y + 1, z], [x, y + 1, z]);
          if (hAt(x, z + 1) <= y) addQuad(sidePos, sideIdx,
            [x, y, z + 1], [x, y + 1, z + 1], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]);
          if (hAt(x - 1, z) <= y) addQuad(sidePos, sideIdx,
            [x, y, z], [x, y + 1, z], [x, y + 1, z + 1], [x, y, z + 1]);
          if (hAt(x + 1, z) <= y) addQuad(sidePos, sideIdx,
            [x + 1, y, z], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x + 1, y + 1, z]);
        }
      }
    }

    var pos = topPos.concat(sidePos);
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    var uv = [];
    for (var i = 0; i < pos.length / 3; i++) {
      var k = i % 4;
      uv.push(k === 1 || k === 2 ? 1 : 0, k >= 2 ? 1 : 0);
    }
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    var idx = topIdx.concat(sideIdx.map(function (v) { return v + topPos.length / 3; }));
    geo.setIndex(idx);
    geo.addGroup(0, topIdx.length, 0);
    geo.addGroup(topIdx.length, idx.length - topIdx.length, 1);
    geo.computeVertexNormals();
    return geo;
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
    st.mesh = null;
  }

  function buildWorld() {
    disposeScene();
    var heights = makeHeights(st.seed);
    var topCv = window.VoxelLab.face(st.meta.id, 'top');
    var sideCv = window.VoxelLab.face(st.meta.id, 'left');
    var top = new THREE.MeshBasicMaterial({ map: canvasTexture(topCv), side: THREE.DoubleSide });
    var side = new THREE.MeshBasicMaterial({ map: canvasTexture(sideCv), side: THREE.DoubleSide });

    var scene = new THREE.Scene();
    var geo = buildGeometry(heights);
    var mesh = new THREE.Mesh(geo, [top, side]);
    mesh.position.set(-N / 2, 0, -N / 2);
    scene.add(mesh);

    // soft island shadow disc
    var disc = new THREE.Mesh(
      new THREE.CircleGeometry(N * 0.72, 40),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(0, -0.02, 0);
    scene.add(disc);

    st.scene = scene;
    st.mesh = mesh;
    st.target.set(0, 1.4, 0);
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
      st.pitch = Math.max(0.12, Math.min(1.35, st.pitch));
      st.drag.x = e.clientX; st.drag.y = e.clientY;
      render();
    });
    canvas.addEventListener('pointerup', function () { st.drag = null; canvas.style.cursor = 'grab'; });
    canvas.addEventListener('pointercancel', function () { st.drag = null; canvas.style.cursor = 'grab'; });
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      st.radius = Math.max(11, Math.min(46, st.radius * (1 + e.deltaY * 0.0012)));
      render();
    }, { passive: false });
  }

  function start(canvas, meta, seed) {
    if (st.renderer && st.canvas !== canvas) {
      st.renderer.dispose();
      st.renderer = null;
      st.camera = null;
    }
    st.canvas = canvas;
    st.meta = meta;
    st.seed = seed;
    st.yaw = 0.72;
    st.pitch = 0.95;
    st.radius = 21;

    if (!st.renderer) {
      st.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
      st.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      st.renderer.setSize(W, H, false);
      st.camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 200);
      bind(canvas);
    }
    resize();
    buildWorld();
    render();
    return api;
  }

  function stop() {
    disposeScene();
  }

  function reroll(seed) {
    st.seed = seed;
    buildWorld();
    render();
  }

  function setViewMode(mode) { /* reserved */ }

  var api = {
    render: render,
    start: start,
    stop: stop,
    reroll: reroll,
    setViewMode: setViewMode,
    get seed() { return st.seed; },
    set seed(v) { st.seed = v; },
    buildWorld: buildWorld,
    get meta() { return st.meta; }
  };

  window.Voxel3D = api;
})();
