/* ASSET BOOK · WorldLab
   Algorithmic multi-biome world region generator built on NoiseLab + BiomeLab. */
(function (global) {
  'use strict';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  var BIOMES = [
    { key: 'plains', id: 'plains-biome', label: 'Plains', color: '#91dc72', weight: 32 },
    { key: 'desert', id: 'desert-biome', label: 'Desert', color: '#e8c36a', weight: 18 },
    { key: 'forest', id: 'forest-biome', label: 'Forest', color: '#62bd68', weight: 25 },
    { key: 'snow', id: 'snow-biome', label: 'Snow', color: '#a9ddff', weight: 12 },
    { key: 'swamp', id: 'swamp-biome', label: 'Swamp', color: '#6fc08b', weight: 13 }
  ];

  var NOISE_OPTIONS = [
    { id: 'fbm-noise', label: 'fBm' },
    { id: 'simplex-noise', label: 'Simplex' },
    { id: 'perlin-noise', label: 'Perlin' },
    { id: 'ridged-noise', label: 'Ridged' },
    { id: 'domain-warp', label: 'Domain warp' },
    { id: 'worley-noise', label: 'Worley' },
    { id: 'voronoi-cells', label: 'Voronoi cells' }
  ];

  function defaults() {
    var weights = {};
    BIOMES.forEach(function (b) { weights[b.key] = b.weight; });
    return {
      size: 192,
      regionScale: 3.2,
      noiseA: 'fbm-noise',
      noiseB: 'voronoi-cells',
      noiseMix: 24,
      poi: 8,
      pathWidth: 2,
      enclosure: 65,
      water: 45,
      dungeonMode: 'entrances',
      dungeonCount: 3,
      villageCount: 2,
      weights: weights
    };
  }

  function paramsIn(params) {
    var d = defaults();
    var p = params || {};
    var weights = {};
    BIOMES.forEach(function (b) {
      weights[b.key] = clamp(Math.round((p.weights && p.weights[b.key] != null ? p.weights[b.key] : d.weights[b.key])), 0, 100);
    });
    return {
      size: clamp(Math.round(p.size || d.size), 128, 256),
      regionScale: clamp(Number(p.regionScale || d.regionScale), 1.5, 7),
      noiseA: p.noiseA || d.noiseA,
      noiseB: p.noiseB || d.noiseB,
      noiseMix: clamp(Math.round(p.noiseMix == null ? d.noiseMix : p.noiseMix), 0, 100),
      poi: clamp(Math.round(p.poi || d.poi), 4, 12),
      pathWidth: clamp(Math.round(p.pathWidth || d.pathWidth), 1, 3),
      enclosure: clamp(Math.round(p.enclosure == null ? d.enclosure : p.enclosure), 0, 100),
      water: clamp(Math.round(p.water == null ? d.water : p.water), 0, 100),
      dungeonMode: p.dungeonMode === 'integrated' ? 'integrated' : 'entrances',
      dungeonCount: clamp(Math.round(p.dungeonCount || d.dungeonCount), 1, 4),
      villageCount: clamp(Math.round(p.villageCount == null ? d.villageCount : p.villageCount), 1, 3),
      weights: weights
    };
  }

  function noiseDefaults(id) {
    if (!global.NoiseLab) return {};
    var type = global.NoiseLab.byId(id) || global.NoiseLab.byId('fbm-noise');
    return global.NoiseLab.defaults(type);
  }

  function sampleNoise(id, x, y, seed) {
    if (!global.NoiseLab) return 0.5;
    return global.NoiseLab.sample(id, x, y, noiseDefaults(id), seed);
  }

  function field(p, x, y, seed) {
    var a = sampleNoise(p.noiseA, x, y, seed);
    if (!p.noiseMix) return a;
    var b = sampleNoise(p.noiseB, x + 19.73, y - 11.39, seed + 409);
    return lerp(a, b, p.noiseMix / 100);
  }

  function climateAffinity(temp, moist, elev) {
    var temperate = 1 - Math.min(1, Math.abs(temp - 0.52) * 2);
    return {
      snow: (1 - temp) * 0.66 + elev * 0.12,
      desert: temp * 0.48 + (1 - moist) * 0.36,
      forest: moist * 0.52 + temperate * 0.26,
      swamp: moist * 0.44 + (1 - elev) * 0.34 + temperate * 0.1,
      plains: 0.34 + temperate * 0.28 + (1 - moist) * 0.1
    };
  }


  function makeRegionMap(p, seed) {
    var size = p.size;
    var total = size * size;
    var regions = new Uint8Array(total);
    var keys = BIOMES.map(function (b) { return b.key; });
    var scale = p.regionScale;
    var suits = keys.map(function () { return new Float32Array(total); });

    for (var y = 0; y < size; y++) {
      var lat = y / (size - 1);
      var equator = 1 - Math.min(1, Math.abs(lat - 0.52) * 2);
      for (var x = 0; x < size; x++) {
        var idx = y * size + x;
        var u = x / size * scale;
        var v = y / size * scale;
        var elev = field(p, u, v, seed + 11);
        var moist = field(p, u + 7.31, v - 4.17, seed + 71);
        var tempNoise = field(p, u - 3.79, v + 11.13, seed + 133);
        var temp = clamp(equator * 0.58 + tempNoise * 0.42 + (0.5 - elev) * 0.12, 0, 1);
        var n1 = field(p, u + 29.17, v + 13.71, seed + 211);
        var n2 = field(p, u - 17.39, v - 23.11, seed + 277);
        var affinity = climateAffinity(temp, moist, elev);
        var noiseByBiome = {
          plains: elev * 0.4 + tempNoise * 0.28 + n1 * 0.32,
          desert: tempNoise * 0.56 + n2 * 0.44,
          forest: moist * 0.68 + n1 * 0.32,
          snow: (1 - tempNoise) * 0.54 + n2 * 0.46,
          swamp: moist * 0.42 + (1 - elev) * 0.26 + n1 * 0.32
        };
        for (var i = 0; i < keys.length; i++) {
          suits[i][idx] = Math.pow(clamp(noiseByBiome[keys[i]], 0, 1), 1.22) * (0.48 + affinity[keys[i]]);
        }
      }
    }

    var active = [];
    var target = [];
    var fractional = [];
    var assigned = 0;
    keys.forEach(function (key, i) {
      if (p.weights[key] <= 0) { target[i] = 0; return; }
      var exact = total * p.weights[key] / 100;
      target[i] = Math.floor(exact);
      assigned += target[i];
      fractional.push({ i: i, f: exact - target[i] });
      active.push(i);
    });
    fractional.sort(function (a, b) { return b.f - a.f; });
    for (var ri = 0; ri < total - assigned; ri++) {
      if (!fractional.length) break;
      target[fractional[ri % fractional.length].i]++;
    }

    var thresholds = new Float32Array(keys.length);
    var counts = new Array(keys.length);
    var iterations = 90;
    for (var iter = 0; iter <= iterations; iter++) {
      counts.fill(0);
      for (var cell = 0; cell < total; cell++) {
        var best = active[0] || 0;
        var bestScore = -Infinity;
        for (var ai = 0; ai < active.length; ai++) {
          var bi = active[ai];
          var score = suits[bi][cell] - thresholds[bi];
          if (score > bestScore) {
            bestScore = score;
            best = bi;
          }
        }
        if (iter === iterations) regions[cell] = best;
        else counts[best]++;
      }
      if (iter === iterations) break;
      for (var ti = 0; ti < active.length; ti++) {
        var k = active[ti];
        thresholds[k] += (counts[k] - target[k]) / total * 0.18;
      }
    }
    return regions;
  }


  function coverage(regions) {
    var out = {};
    BIOMES.forEach(function (b) { out[b.key] = 0; });
    for (var i = 0; i < regions.length; i++) out[BIOMES[regions[i]].key]++;
    BIOMES.forEach(function (b) { out[b.key] = Math.round(out[b.key] / regions.length * 100); });
    return out;
  }

  function hash01(seed, x, y) {
    var h = (seed >>> 0) ^ Math.imul(x + 101, 374761393) ^ Math.imul(y + 203, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function dungeonThemeFor(map, poi, seed) {
    var idx = poi.y * map.width + poi.x;
    var biome = map.cellThemes && map.cellThemes[idx];
    if (biome === 'snow-biome') return 'ice-dungeon';
    if (biome === 'desert-biome') return 'desert-dungeon';
    if (biome === 'forest-biome') return 'forest-dungeon';
    if (biome === 'swamp-biome') return 'swamp-dungeon';
    return hash01(seed, poi.x, poi.y) < 0.55 ? 'crypt-dungeon' : 'lava-dungeon';
  }

  function pickDungeonPois(map, count, seed, exclude) {
    var skipped = exclude || {};
    var pool = map.pois.filter(function (poi) { return !skipped[poi.id]; });
    if (!pool.length) pool = map.pois.slice();
    return pool.sort(function (a, b) {
      return hash01(seed + 811, a.x, a.y) - hash01(seed + 811, b.x, b.y);
    }).slice(0, Math.min(count, pool.length));
  }

  function applyDungeons(map, p, seed) {
    if (!global.DungeonLab) return [];
    var picked = pickDungeonPois(map, p.dungeonCount, seed);
    var overlay = {};
    var dungeons = [];
    picked.forEach(function (poi, i) {
      var themeId = dungeonThemeFor(map, poi, seed + i * 17);
      var dungeonSeed = seed + 3001 + i * 977;
      var dungeon = global.DungeonLab.generate(themeId, dungeonSeed, { rooms: 7, corridor: 1 });
      var entry = {
        id: 'dungeon-' + i,
        mode: p.dungeonMode,
        biomePoi: poi.id,
        x: poi.x,
        y: poi.y,
        theme: themeId,
        target: { type: 'dungeon-map', theme: themeId, seed: dungeonSeed, params: { rooms: 7, corridor: 1 } }
      };
      if (p.dungeonMode === 'entrances') {
        for (var ey = -2; ey <= 2; ey++) {
          for (var ex = -2; ex <= 2; ex++) {
            var exw = poi.x + ex;
            var eyw = poi.y + ey;
            if (exw < 0 || eyw < 0 || exw >= map.width || eyw >= map.height) continue;
            var ei = eyw * map.width + exw;
            var ring = Math.max(Math.abs(ex), Math.abs(ey));
            if (ring === 0) {
              map.terrain[ei] = 'dungeonDoor';
              map.tiles[ei] = 14;
            } else if (ring === 1) {
              map.terrain[ei] = 'dungeonFloor';
              map.tiles[ei] = 12;
            } else if ((ex + ey) % 2 === 0) {
              map.terrain[ei] = 'dungeonWall';
              map.tiles[ei] = 13;
            }
            overlay[ei] = { dungeon: i, code: ring === 0 ? 3 : ring === 1 ? 1 : 7, x: ex + 2, y: ey + 2 };
          }
        }
      } else {
        var x0 = clamp(Math.round(poi.x - dungeon.cols / 2), 1, Math.max(1, map.width - dungeon.cols - 1));
        var y0 = clamp(Math.round(poi.y - dungeon.rows / 2), 1, Math.max(1, map.height - dungeon.rows - 1));
        entry.x = x0;
        entry.y = y0;
        entry.width = dungeon.cols;
        entry.height = dungeon.rows;
        entry.specials = [];
        for (var y = 0; y < dungeon.rows; y++) {
          for (var x = 0; x < dungeon.cols; x++) {
            var code = dungeon.tiles[y][x];
            if (!code) continue;
            var wx = x0 + x;
            var wy = y0 + y;
            if (wx < 0 || wy < 0 || wx >= map.width || wy >= map.height) continue;
            var wi = wy * map.width + wx;
            if (code === 7) {
              map.terrain[wi] = 'dungeonWall';
              map.tiles[wi] = 13;
            } else if (code === 3) {
              map.terrain[wi] = 'dungeonDoor';
              map.tiles[wi] = 14;
            } else {
              map.terrain[wi] = 'dungeonFloor';
              map.tiles[wi] = 12;
            }
            overlay[wi] = { dungeon: i, code: code, x: x, y: y };
            if (code >= 4 && code <= 6) {
              var specialType = code === 4 ? 'entrance' : code === 5 ? 'boss' : 'treasure';
              if (!entry.specials.some(function (sp) { return sp.type === specialType; })) {
                entry.specials.push({ type: specialType, x: wx, y: wy });
              }
            }
          }
        }
      }
      dungeons.push(entry);
    });
    map.dungeonOverlay = overlay;
    map.dungeonPoiIds = picked.map(function (poi) { return poi.id; });
    return dungeons;
  }

  function applyVillages(map, p, seed) {
    if (!global.VillageLab) return [];
    var excluded = {};
    (map.dungeonPoiIds || []).forEach(function (id) { excluded[id] = true; });
    var picked = pickDungeonPois(map, p.villageCount, seed + 433, excluded);
    var villages = [];
    picked.forEach(function (poi, i) {
      var biomeIdx = poi.y * map.width + poi.x;
      var biome = map.cellThemes && map.cellThemes[biomeIdx] || 'plains-biome';
      var villageSeed = seed + 7001 + i * 613;
      var village = global.VillageLab.generate(villageSeed, { size: 38, houses: 11, biome: biome });
      var entry = {
        id: 'village-' + i,
        mode: p.dungeonMode,
        biomePoi: poi.id,
        x: poi.x,
        y: poi.y,
        biome: biome,
        buildings: village.buildings.length,
        target: { type: 'village-map', biome: biome, seed: villageSeed, params: { size: 38, houses: 11 } }
      };
      if (p.dungeonMode === 'entrances') {
        for (var ey = -2; ey <= 2; ey++) {
          for (var ex = -2; ex <= 2; ex++) {
            var vx = poi.x + ex;
            var vy = poi.y + ey;
            if (vx < 0 || vy < 0 || vx >= map.width || vy >= map.height) continue;
            var vi = vy * map.width + vx;
            var ring = Math.max(Math.abs(ex), Math.abs(ey));
            if (ring === 0) {
              map.terrain[vi] = 'houseDoor';
              map.tiles[vi] = 17;
            } else if (ring === 1) {
              map.terrain[vi] = ex === 0 || ey === 0 ? 'path' : 'houseWall';
              map.tiles[vi] = ex === 0 || ey === 0 ? 3 : 15;
            } else if ((ex + ey) % 2 === 0) {
              map.terrain[vi] = 'stone';
              map.tiles[vi] = 5;
            }
          }
        }
      } else {
        var x0 = clamp(Math.round(poi.x - village.width / 2), 1, Math.max(1, map.width - village.width - 1));
        var y0 = clamp(Math.round(poi.y - village.height / 2), 1, Math.max(1, map.height - village.height - 1));
        entry.x = x0;
        entry.y = y0;
        entry.width = village.width;
        entry.height = village.height;
        entry.center = { x: x0 + (village.width >> 1), y: y0 + (village.height >> 1) };
        for (var y = 0; y < village.height; y++) {
          for (var x = 0; x < village.width; x++) {
            var si = y * village.width + x;
            if (!village.footprint[si]) continue;
            var wx = x0 + x;
            var wy = y0 + y;
            if (wx < 0 || wy < 0 || wx >= map.width || wy >= map.height) continue;
            var wi = wy * map.width + wx;
            map.terrain[wi] = village.terrain[si];
            map.tiles[wi] = village.tiles[si];
          }
        }
      }
      villages.push(entry);
    });
    return villages;
  }

  function drawMarker(ctx, x, y, color, text) {
    ctx.save();
    ctx.fillStyle = 'rgba(3,5,9,.86)';
    ctx.beginPath();
    ctx.arc(x + 1, y + 1, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(255,255,255,.82)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#071018';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  function renderMap(ctx, W, H, map) {
    global.BiomeLab.renderMap(ctx, W, H, map);
    if (!map.world) return;
    var scale = Math.min((W - 16) / map.width, (H - 16) / map.height);
    var ox = (W - map.width * scale) / 2;
    var oy = (H - map.height * scale) / 2;
    (map.world.dungeons || []).forEach(function (dungeon) {
      if (dungeon.mode === 'integrated') {
        ctx.save();
        ctx.strokeStyle = 'rgba(240,210,120,.72)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(ox + dungeon.x * scale - 2, oy + dungeon.y * scale - 2, dungeon.width * scale + 4, dungeon.height * scale + 4);
        ctx.restore();
        (dungeon.specials || []).forEach(function (sp) {
          var color = sp.type === 'boss' ? '#ef5b51' : sp.type === 'treasure' ? '#f3c852' : '#71dc91';
          var letter = sp.type === 'boss' ? 'B' : sp.type === 'treasure' ? 'T' : 'E';
          drawMarker(ctx, ox + (sp.x + 0.5) * scale, oy + (sp.y + 0.5) * scale, color, letter);
        });
      } else {
        drawMarker(ctx, ox + (dungeon.x + 0.5) * scale, oy + (dungeon.y + 0.5) * scale, '#b989ff', 'D');
      }
    });
    (map.world.villages || []).forEach(function (village) {
      if (village.mode === 'integrated') {
        ctx.save();
        ctx.strokeStyle = 'rgba(119,224,133,.76)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(ox + village.x * scale - 2, oy + village.y * scale - 2, village.width * scale + 4, village.height * scale + 4);
        ctx.restore();
        drawMarker(ctx, ox + (village.center.x + 0.5) * scale, oy + (village.center.y + 0.5) * scale, '#78df86', 'V');
      } else {
        drawMarker(ctx, ox + (village.x + 0.5) * scale, oy + (village.y + 0.5) * scale, '#78df86', 'V');
      }
    });
  }

  function generate(seed, params) {
    if (!global.BiomeLab) throw new Error('BiomeLab is not loaded');
    var p = paramsIn(params);
    var actualSeed = seed == null ? 9201 : seed;
    var ids = BIOMES.map(function (b) { return b.id; });
    var regions = makeRegionMap(p, actualSeed);
    var map = global.BiomeLab.compose(regions, ids, actualSeed, p);
    map.theme = 'world-map';
    var dungeons = applyDungeons(map, p, actualSeed);
    var villages = applyVillages(map, p, actualSeed);
    map.world = {
      noiseA: p.noiseA,
      noiseB: p.noiseB,
      noiseMix: p.noiseMix,
      regionScale: p.regionScale,
      weights: p.weights,
      coverage: coverage(regions),
      dungeonMode: p.dungeonMode,
      dungeonCount: p.dungeonCount,
      villageCount: p.villageCount,
      dungeons: dungeons,
      villages: villages
    };
    return map;
  }

  function serialize(map) {
    var out = global.BiomeLab.serialize(map);
    out.world = map.world;
    return out;
  }

  global.WorldLab = {
    biomes: BIOMES,
    noises: NOISE_OPTIONS,
    defaults: defaults,
    paramsIn: paramsIn,
    makeRegionMap: makeRegionMap,
    generate: generate,
    renderMap: renderMap,
    serialize: serialize,
    version: '1.0'
  };
})(window);
