/* Algorithm · Dungeon — graph-based rooms and corridors (Edgar-style) */
(function () {
  'use strict';
  var U = window.ALGO.util;

  function generate(p, seed) {
    var rnd = U.rng(seed + 101);
    var count = Math.round(p.rooms);
    var rooms = [];
    var links = [];

    function overlaps(r) {
      for (var i = 0; i < rooms.length; i++) {
        var o = rooms[i];
        if (r.x < o.x + o.w + 2 && r.x + r.w + 2 > o.x && r.y < o.y + o.h + 2 && r.y + r.h + 2 > o.y) return true;
      }
      return false;
    }

    rooms.push({ x: 0, y: 0, w: 7, h: 6, type: 'entrance', id: 0 });
    for (var i = 1; i < count; i++) {
      var placed = false;
      var w = 4 + ((rnd() * 5) | 0);
      var h = 4 + ((rnd() * 5) | 0);
      for (var attempt = 0; attempt < 90 && !placed; attempt++) {
        var parent = rooms[(rnd() * rooms.length) | 0];
        var dir = (rnd() * 4) | 0;
        var gap = 2 + ((rnd() * 2) | 0);
        var r = { x: 0, y: 0, w: w, h: h, id: i };
        if (dir === 0) { r.x = parent.x + parent.w + gap; r.y = parent.y + ((rnd() * 4) | 0) - 2; }
        if (dir === 1) { r.x = parent.x - w - gap; r.y = parent.y + ((rnd() * 4) | 0) - 2; }
        if (dir === 2) { r.x = parent.x + ((rnd() * 4) | 0) - 2; r.y = parent.y + parent.h + gap; }
        if (dir === 3) { r.x = parent.x + ((rnd() * 4) | 0) - 2; r.y = parent.y - h - gap; }
        if (overlaps(r)) continue;
        r.type = i === count - 1 ? 'boss' : (rnd() < 0.22 ? 'treasure' : 'normal');
        rooms.push(r);
        links.push([parent.id, r.id]);
        placed = true;
      }
    }

    // Every generated dungeon always has exactly one entrance, one boss room
    // and one treasure room. The treasure is pushed as far from the entrance as possible.
    var bossIndex = rooms.length - 1;
    if (bossIndex >= 0) rooms[bossIndex].type = 'boss';
    if (rooms.length > 3) {
      var entrance = rooms[0];
      var best = null;
      var bestDist = -1;
      rooms.forEach(function (r, idx) {
        if (idx === 0 || idx === bossIndex) return;
        if (r.type === 'treasure') r.type = 'normal';
        var dist = Math.abs((r.x + r.w / 2) - (entrance.x + entrance.w / 2)) + Math.abs((r.y + r.h / 2) - (entrance.y + entrance.h / 2));
        if (dist > bestDist) { bestDist = dist; best = r; }
      });
      if (best) best.type = 'treasure';
    }

    // a few extra connections
    for (var a = 0; a < rooms.length; a++) {
      for (var b = a + 1; b < rooms.length; b++) {
        var ra = rooms[a], rb = rooms[b];
        var cx1 = ra.x + ra.w / 2, cy1 = ra.y + ra.h / 2;
        var cx2 = rb.x + rb.w / 2, cy2 = rb.y + rb.h / 2;
        var dist = Math.abs(cx1 - cx2) + Math.abs(cy1 - cy2);
        if (dist < 12 && rnd() < 0.14 && !links.some(function (l) { return (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a); })) {
          links.push([a, b]);
        }
      }
    }

    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    rooms.forEach(function (r) {
      minX = Math.min(minX, r.x); minY = Math.min(minY, r.y);
      maxX = Math.max(maxX, r.x + r.w); maxY = Math.max(maxY, r.y + r.h);
    });
    var pad = 3;
    var cols = maxX - minX + pad * 2;
    var rows = maxY - minY + pad * 2;
    var grid = [];
    for (var y = 0; y < rows; y++) {
      var row = [];
      for (var x = 0; x < cols; x++) row.push(0);
      grid.push(row);
    }
    rooms.forEach(function (r) { r.x -= minX - pad; r.y -= minY - pad; });

    var type = [];
    rooms.forEach(function (r) {
      for (var y = r.y; y < r.y + r.h; y++) {
        for (var x = r.x; x < r.x + r.w; x++) {
          grid[y][x] = 1;
          type[y * cols + x] = r.type;
        }
      }
    });

    var doors = {};
    var corridorW = Math.max(1, Math.round(p.corridor || 1));
    var cOff = Math.floor(corridorW / 2);

    function carveCorridor(x, y) {
      for (var oy = -cOff; oy <= corridorW - 1 - cOff; oy++) {
        for (var ox = -cOff; ox <= corridorW - 1 - cOff; ox++) {
          var xx = x + ox, yy = y + oy;
          if (xx < 0 || yy < 0 || xx >= cols || yy >= rows) continue;
          grid[yy][xx] = 1;
          if (type[yy * cols + xx] === undefined) type[yy * cols + xx] = 'corridor';
        }
      }
    }

    links.forEach(function (l) {
      var A = rooms[l[0]], B = rooms[l[1]];
      if (!A || !B) return;
      var ax = (A.x + A.w / 2) | 0, ay = (A.y + A.h / 2) | 0;
      var bx = (B.x + B.w / 2) | 0, by = (B.y + B.h / 2) | 0;
      var x = ax, y = ay;
      while (x !== bx) {
        x += x < bx ? 1 : -1;
        carveCorridor(x, y);
      }
      while (y !== by) {
        y += y < by ? 1 : -1;
        carveCorridor(x, y);
      }
    });

    // doors: room wall cells that a corridor crosses
    rooms.forEach(function (r) {
      for (var x = r.x; x < r.x + r.w; x++) {
        [[r.y, -1], [r.y + r.h - 1, 1]].forEach(function (e) {
          var yy = e[0];
          if (grid[yy][x] !== 1) return;
          var out = yy + e[1];
          if (out >= 0 && out < rows && grid[out][x] === 1 && type[out * cols + x] === 'corridor') doors[yy + ',' + x] = 1;
        });
      }
      for (var y = r.y; y < r.y + r.h; y++) {
        [[r.x, -1], [r.x + r.w - 1, 1]].forEach(function (e) {
          var xx = e[0];
          if (grid[y][xx] !== 1) return;
          var out = xx + e[1];
          if (out >= 0 && out < cols && grid[y][out] === 1 && type[y * cols + out] === 'corridor') doors[y + ',' + xx] = 1;
        });
      }
    });

    return { grid: grid, cols: cols, rows: rows, rooms: rooms, type: type, doors: doors };
  }

  window.ALGO.dungeonGenerate = generate;

  function render(ctx, W, H, p, seed) {
    var m = generate(p, seed);
    var S = Math.floor(Math.min((W - 20) / m.cols, (H - 20) / m.rows));
    S = Math.max(3, S);
    var ox = (W - m.cols * S) / 2;
    var oy = (H - m.rows * S) / 2;

    var floor = U.face('stone', 'top');
    var floor2 = U.face('cobblestone', 'top');
    var wallTop = U.face('dungeon-brick', 'top');
    var wallSide = U.face('dungeon-brick', 'right');
    var door = U.face('oak-planks', 'top');

    ctx.fillStyle = '#080a0f';
    ctx.fillRect(0, 0, W, H);

    var tints = { entrance: 'rgba(110,220,150,0.16)', boss: 'rgba(230,90,80,0.16)', treasure: 'rgba(231,195,125,0.15)' };

    for (var y = 0; y < m.rows; y++) {
      for (var x = 0; x < m.cols; x++) {
        var px = ox + x * S, py = oy + y * S;
        if (m.grid[y][x] === 1) {
          var t = m.type[y * m.cols + x];
          ctx.drawImage(t === 'corridor' ? floor2 : floor, px, py, S, S);
          if (tints[t]) {
            ctx.fillStyle = tints[t];
            ctx.fillRect(px, py, S, S);
          }
          if (m.doors[y + ',' + x]) ctx.drawImage(door, px, py, S, S);
        } else {
          var near = false;
          for (var dy = -1; dy <= 1 && !near; dy++) {
            for (var dx = -1; dx <= 1; dx++) {
              var yy = y + dy, xx = x + dx;
              if (yy >= 0 && yy < m.rows && xx >= 0 && xx < m.cols && m.grid[yy][xx] === 1) { near = true; break; }
            }
          }
          if (near) {
            ctx.drawImage(wallSide, px, py + 1, S, S);
            ctx.drawImage(wallTop, px, py, S, S);
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.fillRect(px, py + S - 1, S, 1);
          }
        }
      }
    }
  }

  window.ALGO.register({
    id: 'dungeon',
    file: 'js/algos/dungeon.js',
    name: 'Dungeon',
    badge: 'GRAPH',
    kind: 'layout',
    tags: ['edgar', 'rooms', 'corridors'],
    description: 'Graph-based dungeon: rectangular room templates are placed node by node, linked by a room graph, then carved with L-shaped corridors and doors. Inspired by Edgar.',
    params: [
      { key: 'rooms', label: 'Rooms', min: 5, max: 14, step: 1, value: 9 },
      { key: 'corridor', label: 'Corridor width', min: 1, max: 3, step: 1, value: 1 }
    ],
    render: render
  });
})();
