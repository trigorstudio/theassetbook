/* Algorithm · Binary space partitioning for dungeon layouts */
(function () {
  'use strict';
  var U = window.ALGO.util;
  var cols = 56, rows = 34;

  function generate(p, seed) {
    var rnd = U.rng(seed);
    var grid = new Uint8Array(cols * rows);
    var splits = [];
    var roomCount = 0;
    var min = p.room + 2 * p.padding;

    function between(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }

    function corridor(a, b) {
      var x = a.x, y = a.y;
      function carve() {
        var i = y * cols + x;
        if (!grid[i]) grid[i] = 1;
      }
      function horizontal() {
        while (x !== b.x) { x += Math.sign(b.x - x); carve(); }
      }
      function vertical() {
        while (y !== b.y) { y += Math.sign(b.y - y); carve(); }
      }
      if (rnd() < 0.5) { horizontal(); vertical(); }
      else { vertical(); horizontal(); }
    }

    function partition(x, y, w, h, depth) {
      var splitX = w >= min * 2, splitY = h >= min * 2;
      if (!depth || (!splitX && !splitY)) {
        var roomW = between(p.room, w - p.padding * 2);
        var roomH = between(p.room, h - p.padding * 2);
        var left = x + between(p.padding, w - roomW - p.padding);
        var top = y + between(p.padding, h - roomH - p.padding);
        for (var j = top; j < top + roomH; j++) {
          grid.fill(2, j * cols + left, j * cols + left + roomW);
        }
        roomCount++;
        return { x: left + Math.floor(roomW / 2), y: top + Math.floor(roomH / 2) };
      }

      var a, b, cut;
      if (splitX && (!splitY || rnd() < w / (w + h))) {
        cut = between(Math.max(min, Math.ceil(w * 0.32)), Math.min(w - min, Math.floor(w * 0.68)));
        splits.push([x + cut, y, x + cut, y + h]);
        a = partition(x, y, cut, h, depth - 1);
        b = partition(x + cut, y, w - cut, h, depth - 1);
      } else {
        cut = between(Math.max(min, Math.ceil(h * 0.32)), Math.min(h - min, Math.floor(h * 0.68)));
        splits.push([x, y + cut, x + w, y + cut]);
        a = partition(x, y, w, cut, depth - 1);
        b = partition(x, y + cut, w, h - cut, depth - 1);
      }
      corridor(a, b);
      return rnd() < 0.5 ? a : b;
    }

    partition(0, 0, cols, rows, p.depth);
    return { grid: grid, splits: splits, count: roomCount };
  }

  function render(ctx, W, H, p, seed) {
    var m = generate(p, seed);
    var S = Math.floor(Math.min((W - 20) / cols, (H - 30) / rows));
    var ox = Math.floor((W - cols * S) / 2), oy = Math.floor((H - 16 - rows * S) / 2);
    ctx.fillStyle = '#080a0f';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#151922';
    ctx.fillRect(ox, oy, cols * S, rows * S);

    var surfaces = [null, U.face('cobblestone', 'top'), U.face('stone', 'top')];
    for (var i = 0; i < m.grid.length; i++) {
      var tile = m.grid[i];
      if (!tile) continue;
      var x = ox + (i % cols) * S, y = oy + Math.floor(i / cols) * S;
      ctx.drawImage(surfaces[tile], x, y, S, S);
      ctx.fillStyle = tile === 2 ? 'rgba(231,195,125,0.28)' : 'rgba(155,184,255,0.22)';
      ctx.fillRect(x, y, S, S);
    }

    if (p.partitions) {
      ctx.save();
      ctx.strokeStyle = 'rgba(155,184,255,0.82)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      m.splits.forEach(function (split) {
        ctx.moveTo(ox + split[0] * S, oy + split[1] * S);
        ctx.lineTo(ox + split[2] * S, oy + split[3] * S);
      });
      ctx.stroke();
      ctx.restore();
    }

    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b3b9c9';
    ctx.fillText(m.count + (m.count === 1 ? ' room' : ' rooms') + ' · ' + m.splits.length + ' splits', W / 2, H - 8);
  }

  window.ALGO.register({
    id: 'bsp',
    file: 'js/algos/bsp.js',
    name: 'BSP Dungeon',
    badge: 'BSP',
    kind: '2D',
    tags: ['partitioning', 'rooms', 'corridors'],
    description: 'Recursively split the map, carve one room per leaf, and connect sibling partitions with corridors. Dashed lines expose the split tree.',
    params: [
      { key: 'depth', label: 'Split depth', min: 0, max: 6, step: 1, value: 4 },
      { key: 'room', label: 'Minimum room size', min: 3, max: 12, step: 1, value: 5 },
      { key: 'padding', label: 'Room padding', min: 1, max: 5, step: 1, value: 2 },
      { key: 'partitions', label: 'Show partitions', min: 0, max: 1, step: 1, value: 1 }
    ],
    render: render
  });
})();
