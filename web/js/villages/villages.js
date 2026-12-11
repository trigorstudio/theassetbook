/* ASSET BOOK · VillageLab
   Seeded village/town tilemap generator used as teleport targets or open-world stamps. */
(function (global) {
  'use strict';

  var CODE = {
    water: 0, grass: 1, dirt: 2, path: 3, vegetation: 4,
    stone: 5, sand: 6, snow: 7, mud: 8, poi: 9, ice: 10, clay: 11,
    dungeonFloor: 12, dungeonWall: 13, dungeonDoor: 14,
    houseWall: 15, houseRoof: 16, houseDoor: 17, farm: 18
  };

  var LEGEND = {};
  Object.keys(CODE).forEach(function (name) { LEGEND[CODE[name]] = name; });

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rng(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6D2B79F5;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  function paramsIn(params) {
    var p = params || {};
    return {
      size: clamp(Math.round(p.size || 40), 32, 56),
      houses: clamp(Math.round(p.houses || 11), 6, 18),
      biome: p.biome || 'plains-biome'
    };
  }

  function generate(seed, params) {
    var p = paramsIn(params);
    var size = p.size;
    var actualSeed = seed == null ? 5101 : seed;
    var rand = rng(actualSeed + 77);
    var terrain = new Array(size * size);
    var footprint = new Uint8Array(size * size);
    var buildings = [];
    var cx = size >> 1;
    var cy = size >> 1;

    for (var i = 0; i < terrain.length; i++) terrain[i] = 'grass';
    function idx(x, y) { return y * size + x; }
    function set(x, y, type, foot) {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      terrain[idx(x, y)] = type;
      if (foot !== false) footprint[idx(x, y)] = 1;
    }
    function roadH(y, x0, x1, width) {
      for (var x = x0; x <= x1; x++) for (var oy = 0; oy < width; oy++) set(x, y + oy, 'path');
    }
    function roadV(x, y0, y1, width) {
      for (var y = y0; y <= y1; y++) for (var ox = 0; ox < width; ox++) set(x + ox, y, 'path');
    }

    var mainX = cx - 1 + ((rand() * 3) | 0) - 1;
    var mainY = cy - 1 + ((rand() * 3) | 0) - 1;
    roadV(mainX, 2, size - 3, 2);
    roadH(mainY, 2, size - 3, 2);

    var plazaW = 9 + ((rand() * 3) | 0);
    var plazaH = 7 + ((rand() * 3) | 0);
    var px = cx - (plazaW >> 1);
    var py = cy - (plazaH >> 1);
    for (var y = py; y < py + plazaH; y++) {
      for (var x = px; x < px + plazaW; x++) {
        var edge = x === px || y === py || x === px + plazaW - 1 || y === py + plazaH - 1;
        set(x, y, edge ? 'path' : 'dirt');
      }
    }
    set(cx, cy, 'stone');
    set(cx, cy + 1, 'water');

    function overlapsRoadsOrPlaza(x, y, w, h) {
      for (var yy = y - 1; yy < y + h + 1; yy++) {
        for (var xx = x - 1; xx < x + w + 1; xx++) {
          if (xx < 0 || yy < 0 || xx >= size || yy >= size) return true;
          var t = terrain[idx(xx, yy)];
          if (t === 'path' || t === 'stone' || t === 'water') return true;
          if (xx >= px - 1 && yy >= py - 1 && xx < px + plazaW + 1 && yy < py + plazaH + 1) return true;
        }
      }
      return false;
    }
    function overlapsBuildings(x, y, w, h) {
      return buildings.some(function (b) {
        return x < b.x + b.w + 2 && x + w + 2 > b.x && y < b.y + b.h + 2 && y + h + 2 > b.y;
      });
    }

    for (var hIndex = 0; hIndex < p.houses; hIndex++) {
      var placed = false;
      for (var attempt = 0; attempt < 180 && !placed; attempt++) {
        var w = 4 + ((rand() * 3) | 0);
        var h = 4 + ((rand() * 2) | 0);
        var x = 2 + ((rand() * (size - w - 4)) | 0);
        var y = 2 + ((rand() * (size - h - 4)) | 0);
        if (overlapsRoadsOrPlaza(x, y, w, h) || overlapsBuildings(x, y, w, h)) continue;
        var house = { id: buildings.length, x: x, y: y, w: w, h: h, door: null };
        for (var yy = y; yy < y + h; yy++) {
          for (var xx = x; xx < x + w; xx++) {
            var wall = xx === x || yy === y || xx === x + w - 1 || yy === y + h - 1;
            set(xx, yy, wall ? 'houseWall' : 'houseRoof');
          }
        }
        var candidates = [];
        for (var dx = x + 1; dx < x + w - 1; dx++) candidates.push({ x: dx, y: y + h - 1, d: Math.abs(dx - mainX) + Math.abs(y + h - mainY) });
        for (var dx2 = x + 1; dx2 < x + w - 1; dx2++) candidates.push({ x: dx2, y: y, d: Math.abs(dx2 - mainX) + Math.abs(y - mainY) });
        for (var dy = y + 1; dy < y + h - 1; dy++) candidates.push({ x: x, y: dy, d: Math.abs(x - mainX) + Math.abs(dy - mainY) });
        for (var dy2 = y + 1; dy2 < y + h - 1; dy2++) candidates.push({ x: x + w - 1, y: dy2, d: Math.abs(x + w - 1 - mainX) + Math.abs(dy2 - mainY) });
        candidates.sort(function (a, b) { return a.d - b.d; });
        var door = candidates[0];
        set(door.x, door.y, 'houseDoor');
        house.door = { x: door.x, y: door.y };
        buildings.push(house);
        placed = true;
      }
    }

    var farmCount = 2 + ((rand() * 2) | 0);
    for (var f = 0; f < farmCount; f++) {
      var fw = 5 + ((rand() * 4) | 0);
      var fh = 4 + ((rand() * 3) | 0);
      var fx = rand() < 0.5 ? 2 : size - fw - 2;
      var fy = 3 + ((rand() * (size - fh - 6)) | 0);
      for (var fy2 = 0; fy2 < fh; fy2++) {
        for (var fx2 = 0; fx2 < fw; fx2++) {
          var tx = fx + fx2, ty = fy + fy2;
          if (terrain[idx(tx, ty)] === 'grass') set(tx, ty, fy2 % 2 ? 'farm' : 'dirt');
        }
      }
    }

    for (var deco = 0; deco < size * 0.8; deco++) {
      var tx2 = 1 + ((rand() * (size - 2)) | 0);
      var ty2 = 1 + ((rand() * (size - 2)) | 0);
      var di = idx(tx2, ty2);
      if (terrain[di] === 'grass' && rand() < 0.42) set(tx2, ty2, 'vegetation', false);
    }

    var tiles = new Array(size * size);
    var cellThemes = new Array(size * size);
    for (var ti = 0; ti < terrain.length; ti++) {
      tiles[ti] = CODE[terrain[ti]] == null ? 1 : CODE[terrain[ti]];
      cellThemes[ti] = p.biome;
    }

    return {
      theme: 'village-map',
      biome: p.biome,
      seed: actualSeed,
      params: p,
      width: size,
      height: size,
      legend: LEGEND,
      terrain: terrain,
      tiles: tiles,
      footprint: footprint,
      cellThemes: cellThemes,
      buildings: buildings,
      plaza: { x: px, y: py, w: plazaW, h: plazaH },
      entrance: { x: mainX, y: 1, type: 'north-road' },
      pois: [],
      bridges: {},
      version: '1.0'
    };
  }

  function serialize(map) {
    return {
      version: map.version,
      theme: map.theme,
      biome: map.biome,
      seed: map.seed,
      params: map.params,
      width: map.width,
      height: map.height,
      legend: map.legend,
      tiles: Array.from(map.tiles),
      terrain: Array.from(map.terrain),
      buildings: map.buildings,
      plaza: map.plaza,
      entrance: map.entrance
    };
  }

  global.VillageLab = {
    generate: generate,
    serialize: serialize,
    version: '1.0'
  };
})(window);
