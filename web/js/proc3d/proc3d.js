/* ASSET BOOK · procedural 3D temple kit and dungeon assembler.
   Reuses the existing graph dungeon generator, then places modular GLB tiles. */
(function () {
  'use strict';

  var TILE = 2;
  var manifest = null;
  var models = {};
  var loading = null;

  function rng(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2(x, y, seed) {
    var h = (seed >>> 0) ^ Math.imul(x + 101, 374761393) ^ Math.imul(y + 313, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }

  function defaults() {
    return { rooms: 9, corridor: 1, pillars: 78, roof: 100, ornate: 28 };
  }

  function paramsIn(p) {
    var d = defaults();
    p = p || {};
    return {
      rooms: Math.max(5, Math.min(14, Number(p.rooms || d.rooms))),
      corridor: Math.max(1, Math.min(3, Number(p.corridor || d.corridor))),
      pillars: Math.max(0, Math.min(100, Number(p.pillars == null ? d.pillars : p.pillars))),
      roof: Math.max(0, Math.min(100, Number(p.roof == null ? d.roof : p.roof))),
      ornate: Math.max(0, Math.min(100, Number(p.ornate == null ? d.ornate : p.ornate)))
    };
  }

  function load() {
    if (loading) return loading;
    var pack = window.TEMPLE3D_MANIFEST || {};
    manifest = [];
    (pack.themes || []).forEach(function (theme) {
      (theme.tiles || []).forEach(function (tile) { manifest.push(tile); });
    });
    if (!manifest.length) manifest = pack.tiles || [];
    loading = Promise.all(manifest.map(function (tile) {
      return window.GLB.fromBase64(tile.glb).then(function (model) {
        models[tile.id] = model;
      }).catch(function (err) {
        console.warn('temple tile failed', tile.id, err);
        models[tile.id] = null;
      });
    })).then(function () { return manifest; });
    return loading;
  }

  function fallbackDungeon(p) {
    // Safety fallback for direct module use before Algorithms are loaded.
    var cols = 31, rows = 23;
    var grid = [];
    for (var y = 0; y < rows; y++) {
      grid.push([]);
      for (var x = 0; x < cols; x++) grid[y].push(0);
    }
    var rooms = [
      { x: 2, y: 8, w: 7, h: 6, type: 'entrance', id: 0 },
      { x: 12, y: 3, w: 7, h: 6, type: 'normal', id: 1 },
      { x: 12, y: 14, w: 7, h: 6, type: 'treasure', id: 2 },
      { x: 22, y: 8, w: 7, h: 7, type: 'boss', id: 3 }
    ];
    rooms.forEach(function (r) {
      for (var yy = r.y; yy < r.y + r.h; yy++) for (var xx = r.x; xx < r.x + r.w; xx++) grid[yy][xx] = 1;
    });
    function corridor(x0, y0, x1, y1) {
      var x = x0, y = y0;
      while (x !== x1) { grid[y][x] = 1; x += x < x1 ? 1 : -1; }
      while (y !== y1) { grid[y][x] = 1; y += y < y1 ? 1 : -1; }
      grid[y][x] = 1;
    }
    corridor(8, 11, 15, 6);
    corridor(15, 8, 15, 17);
    corridor(18, 17, 25, 11);
    return { grid: grid, cols: cols, rows: rows, rooms: rooms, type: [], doors: { '8,10': 1, '11,25': 1 } };
  }

  function generateLayout(seed, params) {
    var p = paramsIn(params);
    if (window.ALGO && window.ALGO.dungeonGenerate) return window.ALGO.dungeonGenerate(p, seed);
    return fallbackDungeon(p);
  }

  function isFloor(layout, x, y) {
    return y >= 0 && y < layout.rows && x >= 0 && x < layout.cols && layout.grid[y][x] === 1;
  }

  function cellCenter(layout, x, y) {
    return {
      x: (x + 0.5 - layout.cols / 2) * TILE,
      z: (y + 0.5 - layout.rows / 2) * TILE
    };
  }

  function gridPoint(layout, x, y) {
    return {
      x: (x - layout.cols / 2) * TILE,
      z: (y - layout.rows / 2) * TILE
    };
  }

  function organicCorners(layout) {
    var skip = {};
    var placements = [];
    var candidates = [];
    var keyUse = {};
    for (var gy = 0; gy <= layout.rows; gy++) {
      for (var gx = 0; gx <= layout.cols; gx++) {
        var nw = isFloor(layout, gx - 1, gy - 1);
        var ne = isFloor(layout, gx, gy - 1);
        var se = isFloor(layout, gx, gy);
        var sw = isFloor(layout, gx - 1, gy);
        var openCount = (nw ? 1 : 0) + (ne ? 1 : 0) + (se ? 1 : 0) + (sw ? 1 : 0);
        if (openCount !== 1 && openCount !== 3) continue;
        var corner = null;
        if (openCount === 1) {
          // Convex tip of the walkable space.
          if (se) corner = { gx: gx, gy: gy, rot: 0, keys: ['n' + gx + ',' + gy, 'w' + gx + ',' + gy] };
          else if (sw) corner = { gx: gx, gy: gy, rot: Math.PI / 2, keys: ['n' + (gx - 1) + ',' + gy, 'e' + (gx - 1) + ',' + gy] };
          else if (nw) corner = { gx: gx, gy: gy, rot: Math.PI, keys: ['s' + (gx - 1) + ',' + (gy - 1), 'e' + (gx - 1) + ',' + (gy - 1)] };
          else if (ne) corner = { gx: gx, gy: gy, rot: -Math.PI / 2, keys: ['s' + gx + ',' + (gy - 1), 'w' + gx + ',' + (gy - 1)] };
        } else {
          // Convex corner of the solid canopy/rock mass: the two wall strips are
          // owned by the two walkable cells touching that solid quadrant.
          if (!nw) corner = { gx: gx, gy: gy, rot: Math.PI, keys: ['n' + (gx - 1) + ',' + gy, 'w' + gx + ',' + (gy - 1)] };
          else if (!ne) corner = { gx: gx, gy: gy, rot: -Math.PI / 2, keys: ['n' + gx + ',' + gy, 'e' + (gx - 1) + ',' + (gy - 1)] };
          else if (!se) corner = { gx: gx, gy: gy, rot: 0, keys: ['s' + gx + ',' + (gy - 1), 'e' + (gx - 1) + ',' + gy] };
          else if (!sw) corner = { gx: gx, gy: gy, rot: Math.PI / 2, keys: ['s' + (gx - 1) + ',' + (gy - 1), 'w' + gx + ',' + gy] };
        }
        candidates.push(corner);
        corner.keys.forEach(function (key) { keyUse[key] = (keyUse[key] || 0) + 1; });
      }
    }
    // In a staircase corner two vertices can share the same short wall strip.
    // Leave those strips straight instead of overlapping two full L modules.
    candidates.forEach(function (corner) {
      if (corner.keys.some(function (key) { return keyUse[key] > 1; })) return;
      corner.keys.forEach(function (key) { skip[key] = 1; });
      placements.push(corner);
    });
    return { skip: skip, placements: placements };
  }

  function isBiomeTheme(theme) {
    return theme === 'grotte' || theme === 'foret';
  }

  function emptyType(cols, rows, value) {
    var out = [];
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) out.push(value);
    return out;
  }

  function generateCaveLayout(seed, p) {
    var cols = 36, rows = 27;
    var rand = rng(seed + 401);
    var grid = [];
    var x, y, yy, xx;
    for (y = 0; y < rows; y++) {
      grid.push([]);
      for (x = 0; x < cols; x++) grid[y].push(rand() < 0.34 ? 1 : 0);
    }
    for (var pass = 0; pass < 3; pass++) {
      var next = [];
      for (y = 0; y < rows; y++) {
        next.push([]);
        for (x = 0; x < cols; x++) {
          var walls = 0;
          for (yy = -1; yy <= 1; yy++) {
            for (xx = -1; xx <= 1; xx++) {
              if (!xx && !yy) continue;
              var nx = x + xx, ny = y + yy;
              if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || !grid[ny][nx]) walls++;
            }
          }
          next[y].push(walls >= 5 ? 0 : 1);
        }
      }
      grid = next;
    }
    // Random walkers reconnect the cellular noise into a readable cave network.
    for (var w = 0; w < 4; w++) {
      x = (cols / 2) | 0;
      y = (rows / 2) | 0;
      for (var step = 0; step < 400; step++) {
        grid[y][x] = 1;
        var dir = (rand() * 4) | 0;
        x += dir === 0 ? 1 : dir === 1 ? -1 : 0;
        y += dir === 2 ? 1 : dir === 3 ? -1 : 0;
        x = Math.max(2, Math.min(cols - 3, x));
        y = Math.max(2, Math.min(rows - 3, y));
      }
    }
    var terrain = grid.map(function (row) {
      return row.map(function (v) { return v ? 'caveFloor' : 'rock'; });
    });
    return {
      kind: 'cave-biome', cols: cols, rows: rows, grid: grid, terrain: terrain,
      type: emptyType(cols, rows, 'cave'), rooms: [], doors: {}, biome: true
    };
  }

  function sampleTerrain(map, stride) {
    var cols = Math.ceil(map.width / stride);
    var rows = Math.ceil(map.height / stride);
    var priority = ['houseDoor', 'houseWall', 'houseRoof', 'poi', 'water', 'ice', 'path', 'farm', 'vegetation', 'stone', 'mud', 'clay', 'dirt', 'sand', 'snow', 'grass'];
    var terrain = [];
    var grid = [];
    for (var y = 0; y < rows; y++) {
      terrain.push([]);
      grid.push([]);
      for (var x = 0; x < cols; x++) {
        var counts = {};
        for (var oy = 0; oy < stride; oy++) {
          for (var ox = 0; ox < stride; ox++) {
            var sx = x * stride + ox, sy = y * stride + oy;
            if (sx >= map.width || sy >= map.height) continue;
            var t = map.terrain[sy * map.width + sx] || 'grass';
            counts[t] = (counts[t] || 0) + 1;
          }
        }
        var best = 'grass';
        var bestCount = -1;
        var structuralBest = '';
        var structuralRank = 999;
        Object.keys(counts).forEach(function (type) {
          if (counts[type] > bestCount) {
            best = type;
            bestCount = counts[type];
          }
          var rank = priority.indexOf(type);
          if ((type === 'houseDoor' || type === 'houseWall' || type === 'houseRoof' || type === 'poi' || type === 'path' || type === 'farm') && rank !== -1 && rank < structuralRank) {
            structuralBest = type;
            structuralRank = rank;
          }
        });
        // Buildings, points of interest, paths and farms are rare but structurally
        // important, so even one source cell survives downsampling. Broad terrain
        // (grass/water/vegetation/stone) uses the actual majority instead of letting
        // a thin water edge swallow a whole 3×3 output tile.
        terrain[y].push(structuralBest || best);
        grid[y].push(1);
      }
    }
    return {
      kind: 'sampled-biome', cols: cols, rows: rows, grid: grid, terrain: terrain,
      type: emptyType(cols, rows, 'biome'), rooms: [], doors: {}, biome: true, source: map
    };
  }

  function generateForestLayout(seed, p) {
    if (window.BiomeLab && window.BiomeLab.generate) {
      try {
        var map = window.BiomeLab.generate('forest-biome', seed, {
          size: 96,
          poi: Math.max(4, Math.min(12, p.rooms)),
          pathWidth: p.corridor,
          enclosure: 65,
          water: 45
        });
        var layout = sampleTerrain(map, 3);
        // Turn vegetation into large non-walkable canopy masses. Cellular majority
        // smoothing removes noisy single-tree cells while paths, water and POI stay open.
        var mass = [];
        var x, y, xx, yy;
        for (y = 0; y < layout.rows; y++) {
          mass.push([]);
          for (x = 0; x < layout.cols; x++) mass[y].push(layout.terrain[y][x] === 'vegetation');
        }
        function protectedOpen(type) {
          return type === 'path' || type === 'water' || type === 'ice' || type === 'poi';
        }
        for (var pass = 0; pass < 2; pass++) {
          var nextMass = [];
          for (y = 0; y < layout.rows; y++) {
            nextMass.push([]);
            for (x = 0; x < layout.cols; x++) {
              var near = 0;
              for (yy = -1; yy <= 1; yy++) {
                for (xx = -1; xx <= 1; xx++) {
                  var nx = x + xx, ny = y + yy;
                  if (nx < 0 || ny < 0 || nx >= layout.cols || ny >= layout.rows) near++;
                  else if (mass[ny][nx]) near++;
                }
              }
              if (mass[y][x]) nextMass[y].push(near >= 3);
              else nextMass[y].push(near >= 5 && !protectedOpen(layout.terrain[y][x]));
            }
          }
          mass = nextMass;
        }
        for (y = 0; y < layout.rows; y++) {
          for (x = 0; x < layout.cols; x++) {
            if (mass[y][x]) {
              layout.terrain[y][x] = 'vegetation';
              layout.grid[y][x] = 0;
            } else {
              if (layout.terrain[y][x] === 'vegetation') layout.terrain[y][x] = 'grass';
              layout.grid[y][x] = 1;
            }
          }
        }
        layout.kind = 'forest-biome';
        layout.forest = map;
        return layout;
      } catch (err) {
        console.warn('forest biome fallback', err);
      }
    }
    return generateCaveLayout(seed, p);
  }

  function generateBiomeLayout(seed, params, theme) {
    var p = paramsIn(params);
    if (theme === 'foret') return generateForestLayout(seed, p);
    return generateCaveLayout(seed, p);
  }

  function terrainTint(type, theme) {
    if (type === 'water') return [70, 145, 220];
    if (type === 'ice') return [155, 225, 240];
    if (type === 'path') return [205, 170, 105];
    if (type === 'dirt') return [165, 118, 72];
    if (type === 'farm') return [115, 165, 72];
    if (type === 'vegetation') return [72, 165, 82];
    if (type === 'stone') return [145, 150, 145];
    if (type === 'mud') return [112, 88, 58];
    if (type === 'clay') return [145, 105, 82];
    if (type === 'sand') return [225, 198, 130];
    if (type === 'snow') return [232, 244, 248];
    if (type === 'rock') return [42, 48, 45];
    if (type === 'caveFloor') return [178, 188, 178];
    if (theme === 'foret') return [92, 190, 95];
    return [150, 155, 150];
  }

  function buildPlacements(layout, seed, params, theme) {
    theme = theme || 'temple';
    var p = paramsIn(params);
    function A(base) { return theme + '-' + base; }
    var out = [];
    var rnd = rng(seed + 991);

    function add(asset, x, z, rot, y, meta) {
      out.push({
        asset: asset,
        x: x,
        y: y || 0,
        z: z,
        rot: rot || 0,
        cell: meta && meta.cell,
        role: meta && meta.role,
        tint: meta && meta.tint
      });
    }

    if (isBiomeTheme(theme)) {
      buildThemeBiomePlacements(layout, seed, p, theme, add, rnd);
      return out;
    }

    function cellKey(x, y) { return x + ',' + y; }
    function nearCellList(cells, x, y, radius) {
      for (var ci = 0; ci < cells.length; ci++) {
        if (Math.max(Math.abs(cells[ci][0] - x), Math.abs(cells[ci][1] - y)) <= radius) return true;
      }
      return false;
    }

    var doorCells = Object.keys(layout.doors || {}).map(function (key) {
      var parts = key.split(',');
      return [Number(parts[1]), Number(parts[0])];
    });

    // Resolve pillar positions before floors so decorative slabs never occupy
    // the same tile. Pillars also keep one tile of clearance around doorways.
    var pillarPlacements = [];
    var pillarKeys = {};
    (layout.rooms || []).forEach(function (r) {
      if (r.w < 5 || r.h < 5) return;
      var spots = [
        [r.x + 1, r.y + 1],
        [r.x + r.w - 2, r.y + 1],
        [r.x + 1, r.y + r.h - 2],
        [r.x + r.w - 2, r.y + r.h - 2]
      ];
      spots.forEach(function (spot, index) {
        if ((hash2(spot[0], spot[1], seed + r.id * 37) % 100) >= p.pillars) return;
        if (!isFloor(layout, spot[0], spot[1])) return;
        if (nearCellList(doorCells, spot[0], spot[1], 1)) return;
        pillarKeys[cellKey(spot[0], spot[1])] = 1;
        pillarPlacements.push({ room: r, spot: spot, index: index });
      });
    });

    // Floor modules cover every carved cell. Ornate slabs are interior room accents
    // only: one tile clear of walls and doorways, and never merged into pillars.
    for (var y = 0; y < layout.rows; y++) {
      for (var x = 0; x < layout.cols; x++) {
        if (!isFloor(layout, x, y)) continue;
        var c = cellCenter(layout, x, y);
        var type = layout.type && layout.type[y * layout.cols + x];
        var innerRoomTile = type !== 'corridor' &&
          isFloor(layout, x, y - 1) && isFloor(layout, x, y + 1) &&
          isFloor(layout, x - 1, y) && isFloor(layout, x + 1, y);
        var ornate = innerRoomTile &&
          !pillarKeys[cellKey(x, y)] &&
          !nearCellList(doorCells, x, y, 1) &&
          (hash2(x, y, seed) % 100) < p.ornate;
        add(ornate ? A('floor-ornate') : A('floor'), c.x, c.z, 0, 0, { cell: [x, y], role: 'floor' });
      }
    }

    // Clean rectangular outside corners replace the two straight wall segments
    // that meet there. This avoids doubled geometry and lets the L-shaped corner
    // module own the turn. Corners touching a corridor/opening keep normal walls.
    var skipWalls = {};
    var cornerPlacements = [];
    function cornerCandidate(r, kind) {
      var x, y;
      if (kind === 'nw') { x = r.x; y = r.y; return !isFloor(layout, x, y - 1) && !isFloor(layout, x - 1, y); }
      if (kind === 'ne') { x = r.x + r.w - 1; y = r.y; return !isFloor(layout, x, y - 1) && !isFloor(layout, x + 1, y); }
      if (kind === 'se') { x = r.x + r.w - 1; y = r.y + r.h - 1; return !isFloor(layout, x, y + 1) && !isFloor(layout, x + 1, y); }
      x = r.x; y = r.y + r.h - 1;
      return !isFloor(layout, x, y + 1) && !isFloor(layout, x - 1, y);
    }
    (layout.rooms || []).forEach(function (r) {
      var defs = [
        { kind: 'nw', gx: r.x, gy: r.y, rot: 0, keys: ['n' + r.x + ',' + r.y, 'w' + r.x + ',' + r.y] },
        { kind: 'ne', gx: r.x + r.w, gy: r.y, rot: Math.PI / 2, keys: ['n' + (r.x + r.w - 1) + ',' + r.y, 'e' + (r.x + r.w - 1) + ',' + r.y] },
        { kind: 'se', gx: r.x + r.w, gy: r.y + r.h, rot: Math.PI, keys: ['s' + (r.x + r.w - 1) + ',' + (r.y + r.h - 1), 'e' + (r.x + r.w - 1) + ',' + (r.y + r.h - 1)] },
        { kind: 'sw', gx: r.x, gy: r.y + r.h, rot: -Math.PI / 2, keys: ['s' + r.x + ',' + (r.y + r.h - 1), 'w' + r.x + ',' + (r.y + r.h - 1)] }
      ];
      defs.forEach(function (corner) {
        if (!cornerCandidate(r, corner.kind)) return;
        corner.keys.forEach(function (key) { skipWalls[key] = 1; });
        cornerPlacements.push(corner);
      });
    });

    // Boundary wall modules. A wall is inserted wherever carved floor touches void.
    // Roof strips are independent from wall replacement so corners stay fully covered.
    var wallKeys = {};
    for (y = 0; y < layout.rows; y++) {
      for (x = 0; x < layout.cols; x++) {
        if (!isFloor(layout, x, y)) continue;
        var cc = cellCenter(layout, x, y);
        if (!isFloor(layout, x, y - 1)) {
          if (!skipWalls['n' + x + ',' + y]) {
            wallKeys['n' + x + ',' + y] = 1;
            add(A('wall'), cc.x, cc.z - TILE / 2, 0, 0, { cell: [x, y], role: 'wall' });
          }
          if ((hash2(x, y, seed + 12) % 100) < p.roof) add(A('roof-edge'), cc.x, cc.z - TILE / 2, 0, 1.43, { cell: [x, y], role: 'roof' });
        }
        if (!isFloor(layout, x, y + 1)) {
          if (!skipWalls['s' + x + ',' + y]) {
            wallKeys['s' + x + ',' + y] = 1;
            add(A('wall'), cc.x, cc.z + TILE / 2, 0, 0, { cell: [x, y], role: 'wall' });
          }
          if ((hash2(x, y, seed + 22) % 100) < p.roof) add(A('roof-edge'), cc.x, cc.z + TILE / 2, 0, 1.43, { cell: [x, y], role: 'roof' });
        }
        if (!isFloor(layout, x - 1, y)) {
          if (!skipWalls['w' + x + ',' + y]) {
            wallKeys['w' + x + ',' + y] = 1;
            add(A('wall'), cc.x - TILE / 2, cc.z, Math.PI / 2, 0, { cell: [x, y], role: 'wall' });
          }
          if ((hash2(x, y, seed + 32) % 100) < p.roof) add(A('roof-edge'), cc.x - TILE / 2, cc.z, Math.PI / 2, 1.43, { cell: [x, y], role: 'roof' });
        }
        if (!isFloor(layout, x + 1, y)) {
          if (!skipWalls['e' + x + ',' + y]) {
            wallKeys['e' + x + ',' + y] = 1;
            add(A('wall'), cc.x + TILE / 2, cc.z, Math.PI / 2, 0, { cell: [x, y], role: 'wall' });
          }
          if ((hash2(x, y, seed + 42) % 100) < p.roof) add(A('roof-edge'), cc.x + TILE / 2, cc.z, Math.PI / 2, 1.43, { cell: [x, y], role: 'roof' });
        }
      }
    }

    // Dedicated L-shaped corner modules own every clean room corner.
    cornerPlacements.forEach(function (corner) {
      var gp = gridPoint(layout, corner.gx, corner.gy);
      add(A('wall-corner'), gp.x, gp.z, corner.rot, 0, { role: 'wall-corner' });
      if (p.roof > 20) add(A('roof-corner'), gp.x, gp.z, corner.rot, 1.43, { role: 'roof-corner' });
    });

    // Door frames face the corridor attached to each room boundary.
    Object.keys(layout.doors || {}).forEach(function (key) {
      var parts = key.split(',');
      var dy = Number(parts[0]), dx = Number(parts[1]);
      var dirs = [
        { x: 0, y: -1, rot: 0, ox: 0, oz: -TILE / 2 },
        { x: 0, y: 1, rot: 0, ox: 0, oz: TILE / 2 },
        { x: -1, y: 0, rot: Math.PI / 2, ox: -TILE / 2, oz: 0 },
        { x: 1, y: 0, rot: Math.PI / 2, ox: TILE / 2, oz: 0 }
      ];
      for (var i = 0; i < dirs.length; i++) {
        var d = dirs[i];
        var nx = dx + d.x, ny = dy + d.y;
        if (!isFloor(layout, nx, ny)) continue;
        var t = layout.type && layout.type[ny * layout.cols + nx];
        if (t !== 'corridor') continue;
        var dc = cellCenter(layout, dx, dy);
        add(A('door'), dc.x + d.ox, dc.z + d.oz, d.rot, 0, { cell: [dx, dy], role: 'door' });
        break;
      }
    });

    // Pillars, altars and entrance stairs turn the raw graph into a readable temple.
    (layout.rooms || []).forEach(function (r) {
      var cx = Math.floor(r.x + r.w / 2);
      var cy = Math.floor(r.y + r.h / 2);
      var center = cellCenter(layout, cx, cy);
      if (r.type === 'entrance') add(A('stairs'), center.x, center.z, Math.PI, 0, { role: 'entrance' });
      if (r.type === 'boss' || r.type === 'treasure') add(A('altar'), center.x, center.z, 0, 0, { role: r.type });

      pillarPlacements.forEach(function (placement) {
        if (placement.room !== r) return;
        var spot = placement.spot;
        var pc = cellCenter(layout, spot[0], spot[1]);
        var broken = rnd() < 0.18 || (hash2(spot[0], spot[1], seed + 77) % 100) < 12;
        add(broken ? A('pillar-broken') : A('pillar'), pc.x, pc.z, placement.index * Math.PI / 2, 0, { cell: spot, role: 'pillar' });
      });
    });

    return out;
  }

  function buildThemeBiomePlacements(layout, seed, p, theme, add, rnd) {
    function A(base) { return theme + '-' + base; }
    var x, y, c, type, tint, h;
    function emit(asset, xx, zz, rot, yy, meta) {
      add(asset, xx, zz, rot, yy, meta);
    }

    if (theme === 'foret') {
      for (y = 0; y < layout.rows; y++) {
        for (x = 0; x < layout.cols; x++) {
          type = layout.terrain[y][x];
          c = cellCenter(layout, x, y);
          if (type === 'vegetation') {
            // Dense forest is a large closed canopy mass, not a set of individual trees.
            emit(A('roof-fill'), c.x, c.z, (hash2(x, y, seed + 71) % 4) * Math.PI / 2, 1.43, { cell: [x, y], role: 'canopy' });
            continue;
          }
          tint = terrainTint(type, theme);
          var accent = type === 'poi' || ((type === 'grass' || type === 'dirt') && (hash2(x, y, seed + 52) % 100) < p.ornate * 0.18);
          emit(accent ? A('floor-ornate') : A('floor'), c.x, c.z, 0, 0, { cell: [x, y], role: 'floor', tint: tint });
        }
      }
      var forestCorners = organicCorners(layout);
      for (y = 0; y < layout.rows; y++) {
        for (x = 0; x < layout.cols; x++) {
          if (!isFloor(layout, x, y)) continue;
          type = layout.terrain[y][x];
          c = cellCenter(layout, x, y);
          var edges = [
            { dx: 0, dy: -1, ox: 0, oz: -TILE / 2, rot: 0, salt: 112, side: 'n' },
            { dx: 0, dy: 1, ox: 0, oz: TILE / 2, rot: 0, salt: 122, side: 's' },
            { dx: -1, dy: 0, ox: -TILE / 2, oz: 0, rot: Math.PI / 2, salt: 132, side: 'w' },
            { dx: 1, dy: 0, ox: TILE / 2, oz: 0, rot: Math.PI / 2, salt: 142, side: 'e' }
          ];
          edges.forEach(function (edge) {
            if (isFloor(layout, x + edge.dx, y + edge.dy)) return;
            if (!forestCorners.skip[edge.side + x + ',' + y]) emit(A('wall'), c.x + edge.ox, c.z + edge.oz, edge.rot, 0, { cell: [x, y], role: 'canopy-wall', tint: [82, 128, 68] });
            if ((hash2(x, y, seed + edge.salt) % 100) < p.roof) emit(A('roof-edge'), c.x + edge.ox, c.z + edge.oz, edge.rot, 1.43, { cell: [x, y], role: 'canopy-edge' });
          });
          h = hash2(x, y, seed + 91) % 100;
          if (type === 'stone' && h < p.pillars * 0.35) {
            emit(A('pillar-broken'), c.x, c.z, (h % 4) * Math.PI / 2, 0, { cell: [x, y], role: 'rock' });
          } else if (type === 'poi') {
            emit(A('altar'), c.x, c.z, 0, 0, { cell: [x, y], role: 'poi' });
          }
        }
      }
      forestCorners.placements.forEach(function (corner) {
        var gp = gridPoint(layout, corner.gx, corner.gy);
        emit(A('wall-corner'), gp.x, gp.z, corner.rot, 0, { role: 'canopy-corner', tint: [82, 128, 68] });
        if (p.roof > 20) emit(A('roof-corner'), gp.x, gp.z, corner.rot, 1.43, { role: 'canopy-corner-roof' });
      });
      return true;
    }

    // Cave biome: a continuous rock/ground map, with raised wall chunks wherever
    // open cave floor meets solid rock.
    for (y = 0; y < layout.rows; y++) {
      for (x = 0; x < layout.cols; x++) {
        type = layout.terrain[y][x];
        c = cellCenter(layout, x, y);
        var open = isFloor(layout, x, y);
        if (open) {
          var crystalFloor = (hash2(x, y, seed + 53) % 100) < p.ornate * 0.22;
          emit(crystalFloor ? A('floor-ornate') : A('floor'), c.x, c.z, 0, 0, { cell: [x, y], role: 'floor', tint: terrainTint(type, theme) });
        } else {
          // Solid cave rock is not a walkable outdoor tile: close each enclosed
          // mass with a continuous rocky roof plate, keeping the full map filled.
          emit(A('roof-fill'), c.x, c.z, (hash2(x, y, seed + 61) % 4) * Math.PI / 2, 1.43, { cell: [x, y], role: 'roof' });
        }
      }
    }
    var caveCorners = organicCorners(layout);
    for (y = 0; y < layout.rows; y++) {
      for (x = 0; x < layout.cols; x++) {
        if (!isFloor(layout, x, y)) continue;
        c = cellCenter(layout, x, y);
        var boundaries = [
          { dx: 0, dy: -1, ox: 0, oz: -TILE / 2, rot: 0, salt: 12, side: 'n' },
          { dx: 0, dy: 1, ox: 0, oz: TILE / 2, rot: 0, salt: 22, side: 's' },
          { dx: -1, dy: 0, ox: -TILE / 2, oz: 0, rot: Math.PI / 2, salt: 32, side: 'w' },
          { dx: 1, dy: 0, ox: TILE / 2, oz: 0, rot: Math.PI / 2, salt: 42, side: 'e' }
        ];
        boundaries.forEach(function (b) {
          if (isFloor(layout, x + b.dx, y + b.dy)) return;
          if (!caveCorners.skip[b.side + x + ',' + y]) emit(A('wall'), c.x + b.ox, c.z + b.oz, b.rot, 0, { cell: [x, y], role: 'wall' });
          if ((hash2(x, y, seed + b.salt) % 100) < p.roof) emit(A('roof-edge'), c.x + b.ox, c.z + b.oz, b.rot, 1.43, { cell: [x, y], role: 'roof' });
        });
        var interior = isFloor(layout, x - 1, y) && isFloor(layout, x + 1, y) && isFloor(layout, x, y - 1) && isFloor(layout, x, y + 1);
        h = hash2(x, y, seed + 97) % 100;
        if (interior && h < p.pillars * 0.16) {
          emit(h % 5 === 0 ? A('pillar-broken') : A('pillar'), c.x, c.z, (h % 4) * Math.PI / 2, 0, { cell: [x, y], role: 'stalagmite' });
        }
      }
    }
    caveCorners.placements.forEach(function (corner) {
      var gp = gridPoint(layout, corner.gx, corner.gy);
      emit(A('wall-corner'), gp.x, gp.z, corner.rot, 0, { role: 'wall-corner' });
      if (p.roof > 20) emit(A('roof-corner'), gp.x, gp.z, corner.rot, 1.43, { role: 'roof-corner' });
    });
    var centerX = Math.floor(layout.cols / 2), centerY = Math.floor(layout.rows / 2);
    if (isFloor(layout, centerX, centerY)) {
      var cc = cellCenter(layout, centerX, centerY);
      emit(A('altar'), cc.x, cc.z, 0, 0, { cell: [centerX, centerY], role: 'poi' });
    }
    return true;
  }

  function transformPoint(p, place) {
    var c = Math.cos(place.rot || 0);
    var s = Math.sin(place.rot || 0);
    var x = p[0], y = p[1], z = p[2];
    return [
      x * c - z * s + place.x,
      y + (place.y || 0),
      x * s + z * c + place.z
    ];
  }

  function composeModels(placements) {
    var tris = [];
    var min = [Infinity, Infinity, Infinity];
    var max = [-Infinity, -Infinity, -Infinity];
    placements.forEach(function (place) {
      var model = models[place.asset];
      if (!model) return;
      model.tris.forEach(function (tri) {
        var points = [
          transformPoint(tri.p[0], place),
          transformPoint(tri.p[1], place),
          transformPoint(tri.p[2], place)
        ];
        points.forEach(function (p) {
          for (var k = 0; k < 3; k++) {
            min[k] = Math.min(min[k], p[k]);
            max[k] = Math.max(max[k], p[k]);
          }
        });
        tris.push({
          p: points,
          uv: tri.uv.map(function (uv) { return [uv[0], uv[1]]; }),
          tex: tri.tex,
          tint: place.tint || tri.tint
        });
      });
    });
    if (!tris.length) return null;
    var center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
    var radius = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2;
    return { tris: tris, center: center, radius: radius, min: min, max: max };
  }

  function generate(seed, params, theme) {
    theme = theme || 'temple';
    var p = paramsIn(params);
    var layout = isBiomeTheme(theme) ? generateBiomeLayout(seed, p, theme) : generateLayout(seed, p);
    var placements = buildPlacements(layout, seed, p, theme);
    return {
      seed: seed,
      theme: theme,
      params: p,
      tileSize: TILE,
      layout: layout,
      placements: placements,
      stats: {
        rooms: (layout.rooms || []).length || (layout.forest && layout.forest.pois ? layout.forest.pois.length : 0) || (layout.kind === 'cave-biome' ? 1 : 0),
        spaceLabel: layout.kind === 'forest-biome' ? 'landmarks' : layout.kind === 'cave-biome' ? 'cave network' : 'rooms',
        floorCells: placements.filter(function (it) { return it.role === 'floor'; }).length,
        modules: placements.length,
        trianglesEstimate: placements.length * 90
      }
    };
  }

  function serialize(scene) {
    return {
      format: 'assetbook-procedural-3d-1',
      seed: scene.seed,
      theme: scene.theme || 'temple',
      tileSize: scene.tileSize,
      params: scene.params,
      algorithm: scene.layout.biome ? scene.layout.kind : 'ALGO.dungeonGenerate',
      dungeon: {
        cols: scene.layout.cols,
        rows: scene.layout.rows,
        grid: scene.layout.grid,
        rooms: scene.layout.rooms,
        doors: scene.layout.doors,
        terrain: scene.layout.terrain
      },
      placements: scene.placements.map(function (p) {
        return {
          asset: p.asset,
          position: [Number(p.x.toFixed(3)), Number((p.y || 0).toFixed(3)), Number(p.z.toFixed(3))],
          rotationY: Number((p.rot || 0).toFixed(5)),
          role: p.role || 'module',
          tint: p.tint
        };
      })
    };
  }

  window.Proc3DLab = {
    TILE: TILE,
    defaults: defaults,
    paramsIn: paramsIn,
    load: load,
    models: models,
    tiles: function () { return manifest || []; },
    themes: function () { return (window.TEMPLE3D_MANIFEST && window.TEMPLE3D_MANIFEST.themes) || []; },
    generate: generate,
    composeModels: composeModels,
    serialize: serialize
  };
})();
