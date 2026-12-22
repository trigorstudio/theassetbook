/* ASSET BOOK · DungeonLab
   Reusable 2D dungeon-map generator built on the Algorithms tab dungeon graph.
   Uses the square voxel textures as tile sprites and exposes serializable map data.
*/
(function (global) {
  'use strict';

  var U = function () { return global.ALGO && global.ALGO.util; };

  var THEMES = [
    {
      id: 'ice-dungeon', name: 'Ice Dungeon', category: '2d', color: '#8fdcff',
      description: 'Frozen rooms carved into pale blue ice, with snow corridors and slippery crystal floors.',
      tags: ['ice', 'winter', 'crystal'],
      tiles: { floor: 'ice', floorAlt: 'snow', corridor: 'snow', wall: 'calcite', door: 'birch-planks', hazard: 'water' },
      hazardChance: 0.035,
      seed: 4101
    },
    {
      id: 'lava-dungeon', name: 'Lava Dungeon', category: '2d', color: '#ff8a4a',
      description: 'Volcanic basalt halls with ash corridors, obsidian walls and glowing lava cracks.',
      tags: ['lava', 'volcano', 'fire'],
      tiles: { floor: 'basalt', floorAlt: 'tuff', corridor: 'ash', wall: 'obsidian', door: 'oak-planks', hazard: 'lava' },
      hazardChance: 0.055,
      seed: 4202
    },
    {
      id: 'forest-dungeon', name: 'Forest Dungeon', category: '2d', color: '#86d76d',
      description: 'Overgrown ruins where grass, roots and mossy stone slowly reclaim the rooms.',
      tags: ['forest', 'nature', 'ruins'],
      tiles: { floor: 'grass-block', floorAlt: 'flower-grass', corridor: 'dirt', wall: 'mossy-cobblestone', door: 'oak-planks', hazard: 'oak-leaves' },
      hazardChance: 0.045,
      seed: 4303
    },
    {
      id: 'desert-dungeon', name: 'Desert Dungeon', category: '2d', color: '#e9c76f',
      description: 'Sun-baked sandstone chambers, terracotta walls and wind-carved sandy corridors.',
      tags: ['desert', 'sand', 'temple'],
      tiles: { floor: 'sand', floorAlt: 'dry-grass', corridor: 'gravel', wall: 'terracotta', door: 'birch-planks', hazard: 'end-stone' },
      hazardChance: 0.025,
      seed: 4404
    },
    {
      id: 'crypt-dungeon', name: 'Ancient Crypt', category: '2d', color: '#aab4c8',
      description: 'A cold stone crypt of deepslate walls, cobbled corridors and blue dungeon brick halls.',
      tags: ['crypt', 'undead', 'stone'],
      tiles: { floor: 'dungeon-brick', floorAlt: 'cobblestone', corridor: 'cobblestone', wall: 'deepslate', door: 'spruce-planks', hazard: 'calcite' },
      hazardChance: 0,
      seed: 4505
    },
    {
      id: 'swamp-dungeon', name: 'Swamp Dungeon', category: '2d', color: '#6fbf8a',
      description: 'Muddy flooded passages, clay banks and wet stone rooms deep under a swamp.',
      tags: ['swamp', 'mud', 'water'],
      tiles: { floor: 'mud', floorAlt: 'clay', corridor: 'gravel', wall: 'prismarine', door: 'oak-planks', hazard: 'water' },
      hazardChance: 0.05,
      seed: 4606
    }
  ];

  var EXAMPLES = [
    {
      id: 'key-lock-dungeon', name: 'Key & Lock Dungeon', color: '#ffca61', seed: 4817,
      description: 'Take the northern branch to pick up the key, then return to the hub and unlock the only passage to the boss.',
      tags: ['key room', 'locked gate'], theme: 'crypt-dungeon',
      params: { width: 52, height: 30, rooms: 4, corridorWidth: 1, roomSizeJitter: 2 }
    },
    {
      id: 'branching-shortcut-dungeon', name: 'Branching & Shortcut Dungeon', color: '#63dfeb', seed: 4921,
      description: 'Branch from the central hub toward the treasure or the boss. The highlighted east passage loops from the boss back to the treasure wing and hub.',
      tags: ['branching paths', 'shortcut loop'], theme: 'forest-dungeon',
      params: { width: 52, height: 30, rooms: 5, corridorWidth: 1, roomSizeJitter: 2 }
    }
  ];

  var FEATURES = {
    8: { name: 'key', color: '#ffca61', symbol: 'K' },
    9: { name: 'locked gate', color: '#fc7394', symbol: 'L' },
    10: { name: 'shortcut', color: '#63dfeb', symbol: '═' }
  };

  function theme(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hash01(seed, x, y) {
    var h = (seed >>> 0) ^ Math.imul(x + 101, 374761393) ^ Math.imul(y + 203, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function tileKey(x, y) { return y + ',' + x; }

  function roomCenter(room) {
    return { x: room.x + room.w / 2, y: room.y + room.h / 2 };
  }

  function encodeTiles(map) {
    var out = [];
    for (var y = 0; y < map.rows; y++) {
      var row = [];
      for (var x = 0; x < map.cols; x++) {
        if (map.grid[y][x] !== 1) {
          var wall = false;
          for (var dy = -1; dy <= 1 && !wall; dy++) {
            for (var dx = -1; dx <= 1; dx++) {
              var yy = y + dy, xx = x + dx;
              if (yy >= 0 && yy < map.rows && xx >= 0 && xx < map.cols && map.grid[yy][xx] === 1) { wall = true; break; }
            }
          }
          row.push(wall ? 7 : 0);
          continue;
        }
        var feature = map.features && map.features[tileKey(x, y)];
        if (feature) { row.push(feature); continue; }
        if (map.doors[tileKey(x, y)]) { row.push(3); continue; }
        var type = map.type[y * map.cols + x] || 'normal';
        row.push(type === 'corridor' ? 2 : type === 'entrance' ? 4 : type === 'boss' ? 5 : type === 'treasure' ? 6 : 1);
      }
      out.push(row);
    }
    return out;
  }

  function generateExample(example, seed) {
    var p = example.params;
    var locked = example.id === 'key-lock-dungeon';
    var map = {
      example: example.id, theme: example.theme, seed: seed == null ? example.seed : seed,
      params: Object.assign({}, p), cols: p.width, rows: p.height,
      grid: Array.from({ length: p.height }, function () { return new Array(p.width).fill(0); }),
      type: [], rooms: [], doors: {}, features: {},
      legend: { 0: 'void', 1: 'floor', 2: 'corridor', 3: 'door', 4: 'entrance', 5: 'boss', 6: 'treasure', 7: 'wall' }
    };
    function carve(x, y, type) {
      map.grid[y][x] = 1;
      map.type[y * p.width + x] = type;
    }
    function passage(x, y, endX, endY, feature) {
      while (true) {
        carve(x, y, 'corridor');
        if (feature) map.features[tileKey(x, y)] = feature;
        if (x === endX && y === endY) break;
        if (x !== endX) x += Math.sign(endX - x);
        else y += Math.sign(endY - y);
      }
    }
    function room(cx, cy, type) {
      var id = map.rooms.length;
      var w = 7 + 2 * Math.floor(hash01(map.seed, id, 0) * p.roomSizeJitter);
      var h = 5 + 2 * Math.floor(hash01(map.seed, id, 1) * p.roomSizeJitter);
      var x = cx - (w >> 1), y = cy - (h >> 1);
      map.rooms.push({ id: id, type: type, x: x, y: y, w: w, h: h });
      for (var yy = y; yy < y + h; yy++) {
        for (var xx = x; xx < x + w; xx++) {
          carve(xx, yy, type);
          delete map.features[tileKey(xx, yy)];
        }
      }
    }
    passage(7, 21, 43, 21);
    passage(24, 21, 24, 8);
    if (!locked) {
      passage(24, 8, 43, 8);
      passage(43, 8, 43, 21, 10);
    }
    room(7, 21, 'entrance');
    room(24, 21, 'normal');
    room(43, 21, 'boss');
    room(24, 8, locked ? 'key' : 'normal');
    if (locked) {
      map.features[tileKey(24, 8)] = 8;
      map.features[tileKey(35, 21)] = 9;
      map.legend[8] = FEATURES[8].name;
      map.legend[9] = FEATURES[9].name;
    } else {
      room(43, 8, 'treasure');
      map.legend[10] = FEATURES[10].name;
    }
    map.tiles = encodeTiles(map);
    return map;
  }

  function generate(themeId, seed, params) {
    var example = EXAMPLES.find(function (entry) { return entry.id === themeId; });
    if (example) return generateExample(example, seed);
    var base = global.ALGO && global.ALGO.dungeonGenerate;
    if (!base) throw new Error('ALGO.dungeonGenerate is not loaded');
    var t = theme(themeId);
    var p = params || {};
    var map = base({
      rooms: clamp(Math.round(p.rooms || 10), 6, 16),
      corridor: clamp(Math.round(p.corridor || 1), 1, 3)
    }, seed == null ? t.seed : seed);
    map.theme = t.id;
    map.seed = seed == null ? t.seed : seed;
    map.params = { rooms: clamp(Math.round(p.rooms || 10), 6, 16), corridor: clamp(Math.round(p.corridor || 1), 1, 3) };
    map.legend = {
      0: 'void', 1: 'floor', 2: 'corridor', 3: 'door',
      4: 'entrance', 5: 'boss', 6: 'treasure', 7: 'wall'
    };
    map.tiles = encodeTiles(map);
    return map;
  }

  function face(id) {
    var util = U();
    return util.face(id, 'top');
  }

  function floorTexture(themeCfg, type, x, y, seed) {
    var tiles = themeCfg.tiles;
    var r = hash01(seed, x, y);
    if (type === 'corridor') return face(r < 0.14 ? tiles.floorAlt : tiles.corridor);
    if (tiles.hazard && themeCfg.hazardChance && r < themeCfg.hazardChance && type === 'normal') return face(tiles.hazard);
    if (r < 0.2) return face(tiles.floorAlt);
    return face(tiles.floor);
  }

  function nearFloor(map, x, y) {
    for (var dy = -1; dy <= 1; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        var yy = y + dy, xx = x + dx;
        if (yy >= 0 && yy < map.rows && xx >= 0 && xx < map.cols && map.grid[yy][xx] === 1) return true;
      }
    }
    return false;
  }

  function drawEntranceIcon(ctx, cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#23c873';
    ctx.strokeStyle = 'rgba(0,0,0,.55)';
    ctx.lineWidth = Math.max(1, s * 0.08);
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.25);
    ctx.lineTo(s * 0.2, -s * 0.02);
    ctx.lineTo(s * 0.08, -s * 0.02);
    ctx.lineTo(s * 0.08, s * 0.25);
    ctx.lineTo(-s * 0.08, s * 0.25);
    ctx.lineTo(-s * 0.08, -s * 0.02);
    ctx.lineTo(-s * 0.2, -s * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBossIcon(ctx, cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#811e25';
    ctx.strokeStyle = 'rgba(0,0,0,.6)';
    ctx.lineWidth = Math.max(1, s * 0.07);
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f4eee1';
    ctx.beginPath();
    ctx.arc(0, -s * 0.05, s * 0.25, Math.PI, 0);
    ctx.lineTo(s * 0.22, s * 0.13);
    ctx.lineTo(s * 0.12, s * 0.24);
    ctx.lineTo(-s * 0.12, s * 0.24);
    ctx.lineTo(-s * 0.22, s * 0.13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#171018';
    ctx.beginPath();
    ctx.arc(-s * 0.09, -s * 0.04, s * 0.055, 0, Math.PI * 2);
    ctx.arc(s * 0.09, -s * 0.04, s * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-s * 0.035, s * 0.08, s * 0.07, s * 0.09);
    ctx.restore();
  }

  function drawTreasureIcon(ctx, cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    var w = s * 0.72;
    var h = s * 0.48;
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(-w / 2 + s * 0.04, -h / 2 + s * 0.06, w, h);
    ctx.fillStyle = '#8a4f24';
    ctx.strokeStyle = '#2b180d';
    ctx.lineWidth = Math.max(1, s * 0.055);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = '#c6862d';
    ctx.fillRect(-w / 2, -h / 2, w, h * 0.42);
    ctx.fillStyle = '#ffd86b';
    ctx.fillRect(-s * 0.055, -h / 2, s * 0.11, h);
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function specialRooms(map, type) {
    return map.rooms.filter(function (r) { return r.type === type; });
  }

  function drawSpecials(ctx, map, ox, oy, S) {
    specialRooms(map, 'treasure').forEach(function (room) {
      var c = roomCenter(room);
      drawTreasureIcon(ctx, ox + c.x * S, oy + c.y * S, Math.max(12, S * 1.25));
    });
    specialRooms(map, 'boss').forEach(function (room) {
      var c = roomCenter(room);
      drawBossIcon(ctx, ox + c.x * S, oy + c.y * S, Math.max(13, S * 1.35));
    });
    specialRooms(map, 'entrance').forEach(function (room) {
      var pos = null;
      Object.keys(map.doors).some(function (key) {
        var parts = key.split(',');
        var y = Number(parts[0]), x = Number(parts[1]);
        if (x >= room.x && x < room.x + room.w && y >= room.y && y < room.y + room.h) {
          pos = { x: x + 0.5, y: y + 0.5 };
          return true;
        }
        return false;
      });
      if (!pos) pos = roomCenter(room);
      drawEntranceIcon(ctx, ox + pos.x * S, oy + pos.y * S, Math.max(12, S * 1.2));
    });
  }

  function renderMap(ctx, W, H, map) {
    var t = theme(map.theme);
    var S = Math.floor(Math.min((W - 24) / map.cols, (H - 24) / map.rows));
    S = Math.max(4, S);
    var ox = Math.round((W - map.cols * S) / 2);
    var oy = Math.round((H - map.rows * S) / 2);
    var wall = face(t.tiles.wall);
    var door = face(t.tiles.door);
    var tints = {
      entrance: 'rgba(55,220,130,0.14)',
      boss: 'rgba(230,70,70,0.15)',
      treasure: 'rgba(255,205,80,0.14)',
      key: 'rgba(255,202,97,0.18)'
    };

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#070b12');
    bg.addColorStop(1, '#030409');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    for (var y = 0; y < map.rows; y++) {
      for (var x = 0; x < map.cols; x++) {
        var px = ox + x * S;
        var py = oy + y * S;
        if (map.grid[y][x] === 1) {
          var type = map.type[y * map.cols + x] || 'normal';
          ctx.drawImage(floorTexture(t, type, x, y, map.seed), px, py, S, S);
          if (tints[type]) {
            ctx.fillStyle = tints[type];
            ctx.fillRect(px, py, S, S);
          }
          if (map.doors[tileKey(x, y)]) {
            ctx.drawImage(door, px, py, S, S);
            ctx.fillStyle = 'rgba(255,230,150,.18)';
            ctx.fillRect(px, py, S, S);
          }
          var feature = FEATURES[map.tiles[y][x]];
          if (feature) {
            ctx.fillStyle = feature.color;
            ctx.fillRect(px, py, S, S);
            if (feature.symbol !== '═') {
              ctx.fillStyle = '#101219';
              ctx.font = 'bold ' + Math.max(6, S - 2) + 'px monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(feature.symbol, px + S / 2, py + S / 2);
            }
          }
        } else if (nearFloor(map, x, y)) {
          ctx.drawImage(wall, px, py, S, S);
          ctx.fillStyle = 'rgba(0,0,0,.35)';
          ctx.fillRect(px, py, S, S);
          ctx.fillStyle = 'rgba(255,255,255,.06)';
          ctx.fillRect(px, py, S, Math.max(1, S * 0.12));
        }
      }
    }

    drawSpecials(ctx, map, ox, oy, S);
    ctx.restore();
  }

  function serialize(map) {
    var data = {
      version: '1.0',
      theme: map.theme,
      seed: map.seed,
      params: map.params,
      width: map.cols,
      height: map.rows,
      legend: map.legend,
      tiles: map.tiles,
      rooms: map.rooms.map(function (r) {
        return { id: r.id, type: r.type, x: r.x, y: r.y, w: r.w, h: r.h };
      }),
      doors: Object.keys(map.doors).map(function (key) {
        var parts = key.split(',');
        return { x: Number(parts[1]), y: Number(parts[0]) };
      })
    };
    if (map.example) data.example = map.example;
    return data;
  }

  function render(ctx, W, H, themeId, seed, params) {
    var map = generate(themeId, seed, params);
    renderMap(ctx, W, H, map);
    return map;
  }

  global.DungeonLab = {
    themes: THEMES,
    examples: EXAMPLES,
    features: FEATURES,
    theme: theme,
    generate: generate,
    render: render,
    renderMap: renderMap,
    serialize: serialize,
    version: '1.0'
  };
})(window);
