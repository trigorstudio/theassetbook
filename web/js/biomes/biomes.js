/* ASSET BOOK · BiomeLab
   Full-map 2D biome generator: Perlin terrain, Voronoi points of interest
   and cost-based paths connecting them. Data-first JSON for games and agents.
*/
(function (global) {
  'use strict';

  var LEGEND = {
    0: 'water', 1: 'grass', 2: 'dirt', 3: 'path', 4: 'vegetation',
    5: 'stone', 6: 'sand', 7: 'snow', 8: 'mud', 9: 'poi', 10: 'ice', 11: 'clay', 12: 'dungeonFloor', 13: 'dungeonWall', 14: 'dungeonDoor', 15: 'houseWall', 16: 'houseRoof', 17: 'houseDoor', 18: 'farm'
  };
  var CODE = {
    water: 0, grass: 1, dirt: 2, path: 3, vegetation: 4,
    stone: 5, sand: 6, snow: 7, mud: 8, poi: 9, ice: 10, clay: 11, dungeonFloor: 12, dungeonWall: 13, dungeonDoor: 14, houseWall: 15, houseRoof: 16, houseDoor: 17, farm: 18
  };

  var THEMES = [
    {
      id: 'plains-biome', name: 'Plains Biome', color: '#91dc72', seed: 7101,
      description: 'Open grasslands crossed by dirt roads, with groves, ruins, villages and small lakes.',
      tags: ['plains', 'grass', 'roads'], river: true,
      tiles: {
        grass: 'grass-block', grassAlt: 'flower-grass', dirt: 'dirt', path: 'gravel', water: 'water',
        vegetation: 'oak-leaves', stone: 'stone', sand: 'sand', snow: 'snow', mud: 'mud', clay: 'clay', ice: 'ice', bridge: 'oak-planks'
      },
      pois: ['village', 'grove', 'ruin', 'camp', 'stones']
    },
    {
      id: 'desert-biome', name: 'Desert Biome', color: '#e8c36a', seed: 7202,
      description: 'A full desert map of dunes, rocky mesas, oasis zones and sandy caravan paths.',
      tags: ['desert', 'sand', 'oasis'], river: false,
      tiles: {
        grass: 'dry-grass', grassAlt: 'dry-grass', dirt: 'gravel', path: 'terracotta', water: 'water',
        vegetation: 'oak-leaves', stone: 'end-stone', sand: 'sand', snow: 'snow', mud: 'mud', clay: 'clay', ice: 'ice', bridge: 'oak-planks'
      },
      pois: ['oasis', 'ruin', 'camp', 'stones', 'village']
    },
    {
      id: 'forest-biome', name: 'Forest Biome', color: '#62bd68', seed: 7303,
      description: 'Dense woodland shaped by Perlin moisture, with clearings, rivers and paths between landmarks.',
      tags: ['forest', 'trees', 'river'], river: true,
      tiles: {
        grass: 'grass-block', grassAlt: 'flower-grass', dirt: 'dirt', path: 'gravel', water: 'water',
        vegetation: 'oak-leaves', stone: 'stone', sand: 'sand', snow: 'snow', mud: 'mud', clay: 'clay', ice: 'ice', bridge: 'oak-planks'
      },
      pois: ['grove', 'village', 'ruin', 'camp', 'stones']
    },
    {
      id: 'snow-biome', name: 'Snow Biome', color: '#a9ddff', seed: 7404,
      description: 'Frozen plains, ice water, sparse evergreens and packed-snow trails between shelters.',
      tags: ['snow', 'ice', 'winter'], river: true,
      tiles: {
        grass: 'snow-grass', grassAlt: 'snow', dirt: 'gravel', path: 'cobblestone', water: 'ice',
        vegetation: 'oak-leaves', stone: 'calcite', sand: 'sand', snow: 'snow', mud: 'mud', clay: 'clay', ice: 'ice', bridge: 'spruce-planks'
      },
      pois: ['village', 'camp', 'ruin', 'stones', 'grove']
    },
    {
      id: 'swamp-biome', name: 'Swamp Biome', color: '#6fc08b', seed: 7505,
      description: 'Flooded mud flats, clay banks, tangled vegetation and raised paths across the wetland.',
      tags: ['swamp', 'mud', 'wetland'], river: true,
      tiles: {
        grass: 'grass-block', grassAlt: 'flower-grass', dirt: 'clay', path: 'oak-planks', water: 'water',
        vegetation: 'oak-leaves', stone: 'prismarine', sand: 'sand', snow: 'snow', mud: 'mud', clay: 'clay', ice: 'ice', bridge: 'oak-planks'
      },
      pois: ['ruin', 'grove', 'camp', 'stones', 'village']
    },
    {
      id: 'coastal-biome', name: 'Coastal / Islands', color: '#65d5d6', seed: 7606,
      description: 'Link harbors, lighthouses and tidal pools across sandy shores and island channels.',
      tags: ['coast', 'islands', 'harbors'], river: false,
      tiles: {
        grass: 'dry-grass', grassAlt: 'flower-grass', dirt: 'sand', path: 'birch-planks', water: 'water',
        vegetation: 'oak-leaves', stone: 'prismarine', sand: 'sand', snow: 'snow', mud: 'mud', clay: 'clay', ice: 'ice', bridge: 'oak-planks'
      },
      pois: ['harbor', 'lighthouse', 'tidal pool']
    },
    {
      id: 'mountain-biome', name: 'Mountain', color: '#bdc8ff', seed: 7707,
      description: 'Connect alpine shelters and summits by finding routes between exposed stone ridges and snowfields.',
      tags: ['alpine', 'ridges', 'snowline'], river: false,
      tiles: {
        grass: 'grass-block', grassAlt: 'calcite', dirt: 'gravel', path: 'cobblestone', water: 'water',
        vegetation: 'oak-leaves', stone: 'deepslate', sand: 'sand', snow: 'snow', mud: 'mud', clay: 'clay', ice: 'ice', bridge: 'spruce-planks'
      },
      pois: ['alpine shelter', 'summit', 'mountain pass']
    },
    {
      id: 'volcanic-biome', name: 'Volcanic', color: '#ff865c', seed: 7808,
      description: 'Plot routes from observation posts to vents and obsidian fields around lava basins.',
      tags: ['lava', 'ash', 'vents'], river: false,
      tiles: {
        grass: 'tuff', grassAlt: 'basalt', dirt: 'ash', path: 'terracotta', water: 'lava',
        vegetation: 'oak-leaves', stone: 'obsidian', sand: 'sand', snow: 'snow', mud: 'mud', clay: 'clay', ice: 'ice', bridge: 'basalt'
      },
      pois: ['observation post', 'vent', 'obsidian field']
    }
  ];

  var EXAMPLE = {
    id: 'river-bridge-crossing', name: 'Multi-Biome River Crossing', color: '#71c9fb', seed: 7913,
    description: 'Follow the road from the woodland camp to the desert oasis. One bridge spans the river dividing the two regions.',
    tags: ['forest / desert', 'river', 'bridge'],
    params: { width: 112, height: 72, riverWidth: 9, bridgeWidth: 3 }
  };

  function theme(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function key(x, y) { return x + ',' + y; }
  function hash01(seed, x, y) {
    var h = (seed >>> 0) ^ Math.imul(x + 101, 374761393) ^ Math.imul(y + 203, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function U() { return global.ALGO && global.ALGO.util; }
  function face(id) { return U().face(id, 'top'); }

  function paramsIn(params) {
    var p = params || {};
    return {
      size: clamp(Math.round(p.size || 256), 96, 384),
      poi: clamp(Math.round(p.poi || 7), 4, 12),
      pathWidth: clamp(Math.round(p.pathWidth || 2), 1, 3),
      enclosure: clamp(Math.round(p.enclosure == null ? 65 : p.enclosure), 0, 100),
      water: clamp(Math.round(p.water == null ? 45 : p.water), 0, 100)
    };
  }

  function shuffle(list, rnd) {
    var out = list.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = (rnd() * (i + 1)) | 0;
      var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  function makePois(themeCfg, size, count, rnd) {
    var types = shuffle(themeCfg.pois, rnd);
    var pois = [];
    var margin = Math.max(10, Math.round(size * 0.1));
    var minDist = size / Math.max(2.2, Math.sqrt(count) * 1.55);
    for (var i = 0; i < count; i++) {
      var best = null;
      var bestScore = -1;
      for (var attempt = 0; attempt < 240; attempt++) {
        var x = margin + ((rnd() * (size - margin * 2)) | 0);
        var y = margin + ((rnd() * (size - margin * 2)) | 0);
        var nearest = Infinity;
        for (var j = 0; j < pois.length; j++) {
          var dx = x - pois[j].x, dy = y - pois[j].y;
          nearest = Math.min(nearest, Math.sqrt(dx * dx + dy * dy));
        }
        var score = nearest + rnd() * size * 0.08;
        if ((nearest >= minDist || attempt > 180) && score > bestScore) {
          best = { x: x, y: y };
          bestScore = score;
          if (nearest >= minDist) break;
        }
      }
      if (!best) best = { x: margin + ((i * size / count) | 0), y: margin + ((i * 37) % (size - margin * 2)) };
      best.type = types[i % types.length];
      best.id = i;
      pois.push(best);
    }
    return pois;
  }

  function nearestPoi(pois, x, y) {
    var best = 0;
    var bestD = Infinity;
    for (var i = 0; i < pois.length; i++) {
      var dx = x - pois[i].x, dy = y - pois[i].y;
      var d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  function buildEdges(pois, rnd) {
    var edges = [];
    var linked = {};
    function add(a, b) {
      var k = a < b ? a + ':' + b : b + ':' + a;
      if (!linked[k]) { linked[k] = true; edges.push([a, b]); }
    }
    var used = [0];
    var unused = [];
    for (var i = 1; i < pois.length; i++) unused.push(i);
    while (unused.length) {
      var bestA = 0, bestB = 0, bestD = Infinity;
      used.forEach(function (a) {
        unused.forEach(function (b) {
          var dx = pois[a].x - pois[b].x, dy = pois[a].y - pois[b].y;
          var d = dx * dx + dy * dy;
          if (d < bestD) { bestD = d; bestA = a; bestB = b; }
        });
      });
      add(bestA, bestB);
      used.push(bestB);
      unused.splice(unused.indexOf(bestB), 1);
    }
    for (var a = 0; a < pois.length; a++) {
      for (var b = a + 1; b < pois.length; b++) {
        var dx = pois[a].x - pois[b].x, dy = pois[a].y - pois[b].y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (rnd() < 0.18 && dist < 9999) add(a, b);
      }
    }
    return edges;
  }

  function classify(themeId, e, m, river) {
    if (themeId === 'coastal-biome') {
      if (e < 0.48) return 'water';
      if (e < 0.56) return 'sand';
      if (e > 0.68) return 'stone';
      return m > 0.55 ? 'vegetation' : 'grass';
    }
    if (themeId === 'mountain-biome') {
      if (e > 0.62) return 'snow';
      if (e > 0.47) return 'stone';
      if (e < 0.30) return 'ice';
      return m > 0.54 ? 'vegetation' : 'grass';
    }
    if (themeId === 'volcanic-biome') {
      if (e < 0.40) return 'water';
      if (e > 0.56) return 'stone';
      return m > 0.50 ? 'dirt' : 'grass';
    }
    if (themeId === 'desert-biome') {
      if (e > 0.78) return 'stone';
      if (e < 0.28 && m > 0.5) return 'water';
      if (m > 0.65) return 'grass';
      if (m < 0.38) return 'dirt';
      return 'sand';
    }
    if (themeId === 'forest-biome') {
      if (river || e < 0.25) return 'water';
      if (e > 0.87) return 'stone';
      if (m > 0.39) return 'vegetation';
      if (m < 0.24) return 'dirt';
      return 'grass';
    }
    if (themeId === 'snow-biome') {
      if (river || e < 0.26) return 'ice';
      if (e > 0.78) return 'stone';
      if (m > 0.62) return 'vegetation';
      if (m < 0.32) return 'dirt';
      return 'snow';
    }
    if (themeId === 'swamp-biome') {
      if (river || e < 0.39) return 'water';
      if (e > 0.86) return 'stone';
      if (m > 0.63) return 'vegetation';
      if (m < 0.28) return 'clay';
      return 'mud';
    }
    if (river || e < 0.28) return 'water';
    if (e > 0.84) return 'stone';
    if (m > 0.72) return 'vegetation';
    if (m < 0.3) return 'dirt';
    return 'grass';
  }

  function angleDiff(a, b) {
    var d = Math.abs(a - b) % (Math.PI * 2);
    return Math.min(d, Math.PI * 2 - d);
  }

  function stampPoiTerrain(terrain, size, poi, seed, opts) {
    var radius = poi.type === 'grove' ? 7 : poi.type === 'stones' ? 6 : poi.type === 'oasis' ? 6 : 5;
    for (var oy = -radius; oy <= radius; oy++) {
      for (var ox = -radius; ox <= radius; ox++) {
        var x = poi.x + ox, y = poi.y + oy;
        if (x < 1 || y < 1 || x >= size - 1 || y >= size - 1) continue;
        var d = Math.sqrt(ox * ox + oy * oy);
        if (d > radius) continue;
        var r = hash01(seed + poi.id * 977, x, y);
        var idx = y * size + x;
        if (poi.type === 'oasis' || poi.type === 'tidal pool' || poi.type === 'vent') {
          if (d < 2.4) terrain[idx] = 'water';
          else if (d < radius && r < 0.58) terrain[idx] = 'grass';
        } else if (poi.type === 'grove') {
          if (r < 0.72 - d * 0.055) terrain[idx] = 'vegetation';
        } else if (poi.type === 'stones' || poi.type === 'summit' || poi.type === 'obsidian field') {
          if (r < 0.68 - d * 0.06) terrain[idx] = 'stone';
        } else if (poi.type === 'ruin') {
          if (d < radius * 0.82) terrain[idx] = r < 0.18 ? 'stone' : 'dirt';
        } else {
          if (d < radius * 0.72) terrain[idx] = 'dirt';
        }
      }
    }

    var env = opts || {};
    var enclosure = clamp(env.enclosure == null ? 65 : env.enclosure, 0, 100) / 100;
    var waterChance = clamp(env.water == null ? 45 : env.water, 0, 100) / 100;
    var baseSeed = seed + poi.id * 977;

    if (hash01(baseSeed, 401, 17) < enclosure) {
      var ringRadius = 8 + Math.floor(hash01(baseSeed, 402, 19) * 5);
      var ringWidth = 1.2 + hash01(baseSeed, 403, 23) * 1.4;
      var direction = hash01(baseSeed, 404, 29) * Math.PI * 2;
      var coverage = 0.5 + hash01(baseSeed, 405, 31) * 0.45;
      var rocky = poi.type === 'stones' || (poi.type !== 'grove' && hash01(baseSeed, 406, 37) < 0.38);
      for (var ry = -ringRadius - 3; ry <= ringRadius + 3; ry++) {
        for (var rx = -ringRadius - 3; rx <= ringRadius + 3; rx++) {
          var ex = poi.x + rx, ey = poi.y + ry;
          if (ex < 1 || ey < 1 || ex >= size - 1 || ey >= size - 1) continue;
          var ed = Math.sqrt(rx * rx + ry * ry);
          if (Math.abs(ed - ringRadius) > ringWidth) continue;
          var ad = angleDiff(Math.atan2(ry, rx), direction);
          if (ad > coverage * Math.PI) continue;
          var ei = ey * size + ex;
          if (terrain[ei] === 'water' || terrain[ei] === 'ice') continue;
          if (hash01(baseSeed, ex, ey) < 0.78) terrain[ei] = rocky ? 'stone' : 'vegetation';
        }
      }
    }

    if (hash01(baseSeed, 501, 41) < waterChance) {
      var wa = hash01(baseSeed, 502, 43) * Math.PI * 2;
      var wd = 8 + hash01(baseSeed, 503, 47) * 7;
      var wx = Math.round(poi.x + Math.cos(wa) * wd);
      var wy = Math.round(poi.y + Math.sin(wa) * wd);
      var wr = 2.2 + hash01(baseSeed, 504, 53) * 2.2;
      for (var py = Math.floor(wy - wr - 1); py <= Math.ceil(wy + wr + 1); py++) {
        for (var px = Math.floor(wx - wr - 1); px <= Math.ceil(wx + wr + 1); px++) {
          if (px < 1 || py < 1 || px >= size - 1 || py >= size - 1) continue;
          var pd = Math.sqrt((px - wx) * (px - wx) + (py - wy) * (py - wy));
          if (pd > wr + hash01(baseSeed, px, py) * 0.9) continue;
          terrain[py * size + px] = 'water';
        }
      }
    }
  }

  function cost(type) {
    if (type === 'path') return 0.15;
    if (type === 'dirt' || type === 'clay') return 0.65;
    if (type === 'grass' || type === 'sand' || type === 'snow') return 1;
    if (type === 'mud' || type === 'ice') return 1.45;
    if (type === 'vegetation') return 2.5;
    if (type === 'stone') return 11;
    if (type === 'water') return 18;
    return 1;
  }

  function Heap() {
    this.a = [];
  }
  Heap.prototype.push = function (item) {
    var a = this.a;
    a.push(item);
    var i = a.length - 1;
    while (i > 0) {
      var p = (i - 1) >> 1;
      if (a[p].f <= a[i].f) break;
      var tmp = a[p]; a[p] = a[i]; a[i] = tmp;
      i = p;
    }
  };
  Heap.prototype.pop = function () {
    var a = this.a;
    var out = a[0];
    var last = a.pop();
    if (a.length) {
      a[0] = last;
      var i = 0;
      for (;;) {
        var l = i * 2 + 1, r = l + 1, m = i;
        if (l < a.length && a[l].f < a[m].f) m = l;
        if (r < a.length && a[r].f < a[m].f) m = r;
        if (m === i) break;
        var tmp = a[m]; a[m] = a[i]; a[i] = tmp;
        i = m;
      }
    }
    return out;
  };

  function refreshPathDistance(mask, width, height, dist) {
    dist.fill(255);
    var queue = [];
    for (var i = 0; i < mask.length; i++) {
      if (!mask[i]) continue;
      dist[i] = 0;
      queue.push(i);
    }
    for (var qi = 0; qi < queue.length; qi++) {
      var idx = queue[qi];
      var d = dist[idx];
      if (d >= 3) continue;
      var x = idx % width, y = Math.floor(idx / width);
      for (var oy = -1; oy <= 1; oy++) {
        for (var ox = -1; ox <= 1; ox++) {
          if (!ox && !oy) continue;
          var nx = x + ox, ny = y + oy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          var ni = ny * width + nx;
          if (dist[ni] > d + 1) {
            dist[ni] = d + 1;
            queue.push(ni);
          }
        }
      }
    }
  }

  function findPath(terrain, width, height, start, goal, pathDist) {
    var total = width * height;
    var sx = start.x, sy = start.y;
    var gx = goal.x, gy = goal.y;
    var startIdx = sy * width + sx;
    var goalIdx = gy * width + gx;
    var g = new Float32Array(total);
    var came = new Int32Array(total);
    var closed = new Uint8Array(total);
    for (var i = 0; i < total; i++) { g[i] = Infinity; came[i] = -1; }
    function h(x, y) {
      var dx = Math.abs(x - gx), dy = Math.abs(y - gy);
      return (dx + dy - Math.min(dx, dy)) * 0.7;
    }
    var open = new Heap();
    g[startIdx] = 0;
    open.push({ idx: startIdx, x: sx, y: sy, f: h(sx, sy) });
    var iterations = 0;
    var maxIterations = total * 2;
    while (open.a.length && iterations++ < maxIterations) {
      var cur = open.pop();
      if (closed[cur.idx]) continue;
      if (cur.idx === goalIdx) {
        var path = [];
        var at = cur.idx;
        while (at !== -1) {
          path.push({ x: at % width, y: Math.floor(at / width) });
          if (at === startIdx) break;
          at = came[at];
        }
        path.reverse();
        return path;
      }
      closed[cur.idx] = 1;
      for (var oy = -1; oy <= 1; oy++) {
        for (var ox = -1; ox <= 1; ox++) {
          if (!ox && !oy) continue;
          var nx = cur.x + ox, ny = cur.y + oy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          var ni = ny * width + nx;
          if (closed[ni]) continue;
          var step = ox && oy ? 1.414 : 1;
          var proximity = 0;
          if (pathDist) {
            var pd = pathDist[ni];
            if (pd === 0) proximity = -0.18;
            else if (pd === 1) proximity = 5.5;
            else if (pd === 2) proximity = 2.2;
            else if (pd === 3) proximity = 0.8;
          }
          var ng = g[cur.idx] + step * (0.35 + cost(terrain[ni])) + proximity;
          if (ng < g[ni]) {
            g[ni] = ng;
            came[ni] = cur.idx;
            open.push({ idx: ni, x: nx, y: ny, f: ng + h(nx, ny) });
          }
        }
      }
    }
    return null;
  }

  function generateCrossing(seed) {
    var p = EXAMPLE.params;
    var actualSeed = seed == null ? EXAMPLE.seed : seed;
    var noise = U().noise2(actualSeed);
    var west = 'forest-biome', east = 'desert-biome';
    var mid = p.height >> 1;
    var pois = [
      { id: 0, x: 17, y: mid, type: 'camp' },
      { id: 1, x: p.width - 18, y: mid, type: 'oasis' }
    ];
    var legend = Object.assign({}, LEGEND, { 19: 'river', 20: 'bridge' });
    var map = {
      example: EXAMPLE.id, theme: west, seed: actualSeed, params: Object.assign({}, p),
      width: p.width, height: p.height, legend: legend,
      terrain: [], tiles: [], zones: [], regions: [], cellThemes: [],
      regionLegend: { 0: west, 1: east }, pois: pois, edges: [[0, 1]], bridges: {}, pathCells: 0
    };
    for (var y = 0; y < p.height; y++) {
      var center = (p.width >> 1) + Math.round(noise(0.3, y / 22) * 12);
      for (var x = 0; x < p.width; x++) {
        var region = x < center ? 0 : 1;
        var river = Math.abs(x - center) <= (p.riverWidth >> 1);
        var road = x >= pois[0].x && x <= pois[1].x && Math.abs(y - mid) <= (p.bridgeWidth >> 1);
        var material = 0.5 + noise(x / 13, y / 13) * 0.6;
        var terrain = region === 0
          ? (material > 0.48 ? 'vegetation' : 'grass')
          : (material > 0.63 ? 'stone' : 'sand');
        if (river) terrain = 'water';
        if (road) {
          terrain = 'path';
          map.pathCells++;
          if (river) map.bridges[key(x, y)] = true;
        }
        if (y === mid && (x === pois[0].x || x === pois[1].x)) terrain = 'poi';
        map.terrain.push(terrain);
        map.tiles.push(river ? (road ? 20 : 19) : CODE[terrain]);
        map.regions.push(region);
        map.zones.push(nearestPoi(pois, x, y));
        map.cellThemes.push(region === 0 ? west : east);
      }
    }
    return map;
  }

  function generate(themeId, seed, params) {
    var util = U();
    if (!util) throw new Error('ALGO.util is not loaded');
    if (themeId === EXAMPLE.id) return generateCrossing(seed);
    var t = theme(themeId);
    var p = paramsIn(params);
    var size = p.size;
    var actualSeed = seed == null ? t.seed : seed;
    var rnd = util.rng(actualSeed + 909);
    var pois = makePois(t, size, p.poi, rnd);
    var edges = buildEdges(pois, rnd);
    var noiseE = util.noise2(actualSeed + 11);
    var noiseM = util.noise2(actualSeed + 71);
    var noiseR = util.noise2(actualSeed + 133);
    var terrain = new Array(size * size);
    var zones = new Array(size * size);
    var scale = 4.2 / size;
    var riverScale = 2.1 / size;

    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        var idx = y * size + x;
        var zone = nearestPoi(pois, x, y);
        zones[idx] = zone;
        var zoneShift = (hash01(actualSeed + zone * 37, 17, 23) - 0.5) * 0.075;
        var e = (util.fbm2(noiseE, x * scale, y * scale, 4) + 1) / 2 + zoneShift;
        var m = (util.fbm2(noiseM, x * scale + 31, y * scale - 17, 4) + 1) / 2;
        var rv = Math.abs(noiseR(x * riverScale + 4, y * riverScale - 8));
        var river = !!t.river && rv < 0.032 && e < 0.76;
        terrain[idx] = classify(t.id, clamp(e, 0, 1), clamp(m, 0, 1), river);
      }
    }

    pois.forEach(function (poi) { stampPoiTerrain(terrain, size, poi, actualSeed, p); });

    var pathCells = [];
    var bridges = {};
    var centerMask = new Uint8Array(size * size);
    var centerOwner = new Int16Array(size * size);
    var pathDist = new Uint8Array(size * size);
    centerOwner.fill(-1);
    pathDist.fill(255);
    edges.forEach(function (edge, edgeIndex) {
      var path = findPath(terrain, size, size, pois[edge[0]], pois[edge[1]], pathDist);
      if (!path) return;
      path.forEach(function (cell) {
        var idx = cell.y * size + cell.x;
        if (!centerMask[idx]) pathCells.push(cell);
        centerMask[idx] = 1;
        if (centerOwner[idx] === -1) centerOwner[idx] = edgeIndex;
        else if (centerOwner[idx] !== edgeIndex) centerOwner[idx] = -2;
      });
      refreshPathDistance(centerMask, size, size, pathDist);
    });

    function foreignCenterNear(x, y, owner) {
      if (owner === -2) return false;
      for (var oy = -1; oy <= 1; oy++) {
        for (var ox = -1; ox <= 1; ox++) {
          var nx = x + ox, ny = y + oy;
          if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
          var other = centerOwner[ny * size + nx];
          if (other >= 0 && other !== owner) return true;
        }
      }
      return false;
    }

    var radius = Math.floor(p.pathWidth / 2);
    pathCells.forEach(function (cell) {
      var centerIdx = cell.y * size + cell.x;
      var owner = centerOwner[centerIdx];
      for (var oy = -radius; oy <= p.pathWidth - 1 - radius; oy++) {
        for (var ox = -radius; ox <= p.pathWidth - 1 - radius; ox++) {
          var x = cell.x + ox, y = cell.y + oy;
          if (x < 0 || y < 0 || x >= size || y >= size) continue;
          if ((ox || oy) && foreignCenterNear(x, y, owner)) continue;
          var idx = y * size + x;
          if (terrain[idx] === 'water' || terrain[idx] === 'ice') bridges[key(x, y)] = true;
          terrain[idx] = 'path';
        }
      }
    });

    pois.forEach(function (poi) {
      terrain[poi.y * size + poi.x] = 'poi';
    });

    var tiles = new Array(size * size);
    for (var i = 0; i < terrain.length; i++) tiles[i] = CODE[terrain[i]] == null ? 1 : CODE[terrain[i]];

    return {
      theme: t.id,
      seed: actualSeed,
      params: p,
      width: size,
      height: size,
      legend: LEGEND,
      terrain: terrain,
      tiles: tiles,
      zones: zones,
      pois: pois.map(function (poi) { return { id: poi.id, type: poi.type, x: poi.x, y: poi.y }; }),
      edges: edges,
      bridges: bridges,
      pathCells: pathCells.length
    };
  }

  function fillPaintedRegions(input, size, themeCount) {
    var out = new Uint8Array(size * size);
    out.fill(255);
    var queue = [];
    var painted = 0;
    for (var i = 0; i < out.length; i++) {
      var v = input && input[i];
      if (v == null || v < 0 || v >= themeCount) continue;
      out[i] = v;
      queue.push(i);
      painted++;
    }
    if (!painted) {
      out.fill(0);
      return { regions: out, painted: 0 };
    }
    for (var qi = 0; qi < queue.length; qi++) {
      var idx = queue[qi];
      var x = idx % size, y = Math.floor(idx / size);
      for (var oy = -1; oy <= 1; oy++) {
        for (var ox = -1; ox <= 1; ox++) {
          if (!ox && !oy) continue;
          var nx = x + ox, ny = y + oy;
          if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
          var ni = ny * size + nx;
          if (out[ni] !== 255) continue;
          out[ni] = out[idx];
          queue.push(ni);
        }
      }
    }
    return { regions: out, painted: painted };
  }

  function compose(regionInput, themeIds, seed, params) {
    var util = U();
    if (!util) throw new Error('ALGO.util is not loaded');
    var ids = (themeIds && themeIds.length ? themeIds : THEMES.map(function (t) { return t.id; })).slice();
    var p = paramsIn(params);
    var size = p.size;
    var actualSeed = seed == null ? 8801 : seed;
    var filled = fillPaintedRegions(regionInput, size, ids.length);
    var regions = filled.regions;
    var rnd = util.rng(actualSeed + 909);
    var poiTypes = [];
    ids.forEach(function (id) {
      theme(id).pois.forEach(function (type) {
        if (poiTypes.indexOf(type) < 0) poiTypes.push(type);
      });
    });
    var pois = makePois({ pois: poiTypes }, size, p.poi, rnd);
    var edges = buildEdges(pois, rnd);
    var noiseE = util.noise2(actualSeed + 11);
    var noiseM = util.noise2(actualSeed + 71);
    var noiseR = util.noise2(actualSeed + 133);
    var terrain = new Array(size * size);
    var zones = new Array(size * size);
    var cellThemes = new Array(size * size);
    var scale = 4.2 / size;
    var riverScale = 2.1 / size;

    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        var idx = y * size + x;
        var zone = nearestPoi(pois, x, y);
        zones[idx] = zone;
        var themeId = ids[regions[idx]] || ids[0];
        var cfg = theme(themeId);
        cellThemes[idx] = cfg.id;
        var zoneShift = (hash01(actualSeed + zone * 37, 17, 23) - 0.5) * 0.075;
        var e = (util.fbm2(noiseE, x * scale, y * scale, 4) + 1) / 2 + zoneShift;
        var m = (util.fbm2(noiseM, x * scale + 31, y * scale - 17, 4) + 1) / 2;
        var rv = Math.abs(noiseR(x * riverScale + 4, y * riverScale - 8));
        var river = !!cfg.river && rv < 0.032 && e < 0.76;
        terrain[idx] = classify(cfg.id, clamp(e, 0, 1), clamp(m, 0, 1), river);
      }
    }

    pois.forEach(function (poi) { stampPoiTerrain(terrain, size, poi, actualSeed, p); });

    var pathCells = [];
    var bridges = {};
    var centerMask = new Uint8Array(size * size);
    var centerOwner = new Int16Array(size * size);
    var pathDist = new Uint8Array(size * size);
    centerOwner.fill(-1);
    pathDist.fill(255);
    edges.forEach(function (edge, edgeIndex) {
      var path = findPath(terrain, size, size, pois[edge[0]], pois[edge[1]], pathDist);
      if (!path) return;
      path.forEach(function (cell) {
        var idx = cell.y * size + cell.x;
        if (!centerMask[idx]) pathCells.push(cell);
        centerMask[idx] = 1;
        if (centerOwner[idx] === -1) centerOwner[idx] = edgeIndex;
        else if (centerOwner[idx] !== edgeIndex) centerOwner[idx] = -2;
      });
      refreshPathDistance(centerMask, size, size, pathDist);
    });

    function foreignCenterNear(x, y, owner) {
      if (owner === -2) return false;
      for (var oy = -1; oy <= 1; oy++) {
        for (var ox = -1; ox <= 1; ox++) {
          var nx = x + ox, ny = y + oy;
          if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
          var other = centerOwner[ny * size + nx];
          if (other >= 0 && other !== owner) return true;
        }
      }
      return false;
    }

    var radius = Math.floor(p.pathWidth / 2);
    pathCells.forEach(function (cell) {
      var centerIdx = cell.y * size + cell.x;
      var owner = centerOwner[centerIdx];
      for (var oy = -radius; oy <= p.pathWidth - 1 - radius; oy++) {
        for (var ox = -radius; ox <= p.pathWidth - 1 - radius; ox++) {
          var x = cell.x + ox, y = cell.y + oy;
          if (x < 0 || y < 0 || x >= size || y >= size) continue;
          if ((ox || oy) && foreignCenterNear(x, y, owner)) continue;
          var idx = y * size + x;
          if (terrain[idx] === 'water' || terrain[idx] === 'ice') bridges[key(x, y)] = true;
          terrain[idx] = 'path';
        }
      }
    });

    pois.forEach(function (poi) {
      terrain[poi.y * size + poi.x] = 'poi';
    });

    var tiles = new Array(size * size);
    for (var i = 0; i < terrain.length; i++) tiles[i] = CODE[terrain[i]] == null ? 1 : CODE[terrain[i]];

    return {
      theme: 'composite-biome',
      seed: actualSeed,
      params: p,
      width: size,
      height: size,
      legend: LEGEND,
      terrain: terrain,
      tiles: tiles,
      zones: zones,
      regions: regions,
      regionLegend: ids,
      paintedRegions: filled.painted,
      cellThemes: cellThemes,
      pois: pois.map(function (poi) { return { id: poi.id, type: poi.type, x: poi.x, y: poi.y }; }),
      edges: edges,
      bridges: bridges,
      pathCells: pathCells.length
    };
  }

  function textureFor(map, type, x, y) {
    var idx = y * map.width + x;
    var t = map.cellThemes && map.cellThemes[idx] ? theme(map.cellThemes[idx]) : theme(map.theme);
    var r = hash01(map.seed + 19, x, y);
    var tiles = t.tiles;
    if (type === 'path') {
      if (map.bridges[key(x, y)]) return face(tiles.bridge);
      return face(r < 0.18 ? tiles.dirt : tiles.path);
    }
    if (type === 'grass') return face(r < 0.09 ? tiles.grassAlt : tiles.grass);
    if (type === 'water') return face(tiles.water);
    if (type === 'dirt') return face(tiles.dirt);
    if (type === 'vegetation') return face(tiles.vegetation);
    if (type === 'stone') return face(tiles.stone);
    if (type === 'sand') return face(tiles.sand);
    if (type === 'snow') return face(r < 0.08 ? tiles.grassAlt : tiles.snow);
    if (type === 'mud') return face(tiles.mud);
    if (type === 'ice') return face(tiles.ice);
    if (type === 'clay') return face(tiles.clay);
    if (type === 'poi') return face(tiles.dirt);
    if (type === 'dungeonFloor') return face(r < 0.24 ? 'cobblestone' : 'dungeon-brick');
    if (type === 'dungeonWall') return face('deepslate');
    if (type === 'dungeonDoor') return face('oak-planks');
    if (type === 'houseWall') return face('oak-planks');
    if (type === 'houseRoof') return face(r < 0.55 ? 'terracotta' : 'birch-planks');
    if (type === 'houseDoor') return face('spruce-planks');
    if (type === 'farm') return face(r < 0.5 ? 'flower-grass' : 'dry-grass');
    return face(tiles.grass);
  }

  function drawPoiIcon(ctx, type, cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineWidth = Math.max(1, s * 0.12);
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (type === 'village' || type === 'harbor' || type === 'observation post') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.36, -s * 0.02);
      ctx.lineTo(0, -s * 0.34);
      ctx.lineTo(s * 0.36, -s * 0.02);
      ctx.stroke();
      ctx.strokeRect(-s * 0.23, -s * 0.02, s * 0.46, s * 0.34);
    } else if (type === 'grove') {
      ctx.beginPath();
      ctx.arc(0, -s * 0.14, s * 0.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, s * 0.04);
      ctx.lineTo(0, s * 0.35);
      ctx.stroke();
    } else if (type === 'ruin' || type === 'lighthouse') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.26, s * 0.3);
      ctx.lineTo(-s * 0.26, -s * 0.2);
      ctx.moveTo(s * 0.22, s * 0.3);
      ctx.lineTo(s * 0.22, -s * 0.26);
      ctx.moveTo(-s * 0.35, -s * 0.22);
      ctx.lineTo(s * 0.32, -s * 0.22);
      ctx.stroke();
    } else if (type === 'camp' || type === 'alpine shelter') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.36, s * 0.3);
      ctx.lineTo(0, -s * 0.32);
      ctx.lineTo(s * 0.36, s * 0.3);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.05);
      ctx.lineTo(0, s * 0.3);
      ctx.stroke();
    } else if (type === 'oasis' || type === 'tidal pool' || type === 'vent') {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.35);
      ctx.bezierCurveTo(s * 0.28, -s * 0.02, s * 0.22, s * 0.28, 0, s * 0.34);
      ctx.bezierCurveTo(-s * 0.22, s * 0.28, -s * 0.28, -s * 0.02, 0, -s * 0.35);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-s * 0.32, s * 0.26);
      ctx.lineTo(-s * 0.08, -s * 0.22);
      ctx.lineTo(s * 0.08, s * 0.02);
      ctx.lineTo(s * 0.22, -s * 0.18);
      ctx.lineTo(s * 0.36, s * 0.26);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPoi(ctx, poi, ox, oy, scale, themeCfg) {
    var cx = ox + (poi.x + 0.5) * scale;
    var cy = oy + (poi.y + 0.5) * scale;
    var s = clamp(scale * 7, 7, 15);
    ctx.save();
    ctx.fillStyle = 'rgba(4,6,10,.72)';
    ctx.beginPath();
    ctx.arc(cx + 1, cy + 1, s * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = themeCfg.color;
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawPoiIcon(ctx, poi.type, cx, cy, s * 0.72);
    ctx.restore();
  }

  function renderMap(ctx, W, H, map) {
    var t = theme(map.theme);
    var scale = Math.min((W - 16) / map.width, (H - 16) / map.height);
    var dw = map.width * scale;
    var dh = map.height * scale;
    var ox = (W - dw) / 2;
    var oy = (H - dh) / 2;
    var off = document.createElement('canvas');
    off.width = map.width;
    off.height = map.height;
    var og = off.getContext('2d');
    og.imageSmoothingEnabled = false;
    for (var y = 0; y < map.height; y++) {
      for (var x = 0; x < map.width; x++) {
        var idx = y * map.width + x;
        og.drawImage(textureFor(map, map.terrain[idx], x, y), x, y, 1, 1);
      }
    }
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#05070c';
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(off, ox, oy, dw, dh);
    ctx.strokeStyle = t.color;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    ctx.strokeRect(ox - 1, oy - 1, dw + 2, dh + 2);
    ctx.globalAlpha = 1;
    map.pois.forEach(function (poi) {
      var poiTheme = map.example ? theme(map.cellThemes[poi.y * map.width + poi.x]) : t;
      drawPoi(ctx, poi, ox, oy, scale, poiTheme);
    });
    ctx.restore();
  }

  function render(ctx, W, H, themeId, seed, params) {
    var map = generate(themeId, seed, params);
    renderMap(ctx, W, H, map);
    return map;
  }

  function serialize(map) {
    var out = {
      version: '1.0',
      theme: map.theme,
      seed: map.seed,
      params: map.params,
      width: map.width,
      height: map.height,
      legend: map.legend,
      tiles: Array.from(map.tiles),
      zones: Array.from(map.zones),
      pois: map.pois,
      edges: map.edges,
      pathCells: map.pathCells
    };
    if (map.regions) {
      out.regions = Array.from(map.regions);
      out.regionLegend = map.regionLegend;
      if (map.paintedRegions != null) out.paintedRegions = map.paintedRegions;
    }
    if (map.example) out.example = map.example;
    return out;
  }

  global.BiomeLab = {
    themes: THEMES,
    examples: [EXAMPLE],
    theme: theme,
    generate: generate,
    compose: compose,
    render: render,
    renderMap: renderMap,
    textureFor: textureFor,
    serialize: serialize,
    legend: LEGEND,
    version: '1.0'
  };
})(window);
