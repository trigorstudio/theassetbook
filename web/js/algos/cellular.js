/* Algorithm · Cellular automata caves and flood-filled regions */
(function () {
  'use strict';
  var U = window.ALGO.util;

  function generate(p, seed) {
    var n = p.size;
    var rnd = U.rng(seed);
    var grid = new Uint8Array(n * n);

    function border(x, y) { return x === 0 || y === 0 || x === n - 1 || y === n - 1; }

    for (var i = 0; i < grid.length; i++) {
      grid[i] = border(i % n, Math.floor(i / n)) || rnd() * 100 < p.fill ? 1 : 0;
    }
    for (var step = 0; step < p.steps; step++) {
      var next = new Uint8Array(n * n);
      for (var y = 0; y < n; y++) {
        for (var x = 0; x < n; x++) {
          var at = y * n + x;
          if (border(x, y)) { next[at] = 1; continue; }
          var walls = 0;
          for (var dy = -1; dy <= 1; dy++) {
            for (var dx = -1; dx <= 1; dx++) {
              if (dx || dy) walls += grid[at + dy * n + dx];
            }
          }
          next[at] = walls >= p.threshold ? 1 : 0;
        }
      }
      grid = next;
    }

    var regions = new Int32Array(grid.length);
    var count = 0, largest = 0, area = 0;
    for (var cell = 0; cell < grid.length; cell++) {
      if (grid[cell] || regions[cell]) continue;
      count++;
      var queue = [cell];
      regions[cell] = count;
      for (var cursor = 0; cursor < queue.length; cursor++) {
        var index = queue[cursor];
        [index - 1, index + 1, index - n, index + n].forEach(function (neighbor) {
          if (grid[neighbor] || regions[neighbor]) return;
          regions[neighbor] = count;
          queue.push(neighbor);
        });
      }
      if (queue.length > area) { largest = count; area = queue.length; }
    }
    return { grid: grid, regions: regions, largest: largest, area: area, count: count };
  }

  function render(ctx, W, H, p, seed) {
    var m = generate(p, seed);
    var n = p.size;
    var S = Math.min(W - 20, H - 34) / n;
    var ox = (W - n * S) / 2, oy = (H - 18 - n * S) / 2;
    ctx.fillStyle = '#080a0f';
    ctx.fillRect(0, 0, W, H);
    for (var i = 0; i < m.grid.length; i++) {
      var x = i % n, y = Math.floor(i / n);
      ctx.fillStyle = m.grid[i] ? '#1d222c' : m.regions[i] === m.largest ? '#76b897' : '#5d506f';
      var left = Math.round(ox + x * S), top = Math.round(oy + y * S);
      ctx.fillRect(left, top, Math.round(ox + (x + 1) * S) - left, Math.round(oy + (y + 1) * S) - top);
    }

    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b3b9c9';
    ctx.fillText(m.count + (m.count === 1 ? ' region' : ' regions') + ' · largest: ' + m.area + ' tiles', W / 2, H - 8);
  }

  window.ALGO.register({
    id: 'cellular',
    file: 'js/algos/cellular.js',
    name: 'Cellular Caves',
    badge: 'CA',
    kind: '2D',
    tags: ['cellular automata', 'caves', 'flood fill'],
    description: 'Smooth random walls by counting each cell’s eight neighbors. A four-way flood fill counts caverns and highlights the largest connected floor in green.',
    params: [
      { key: 'size', label: 'Grid size', min: 20, max: 72, step: 1, value: 44 },
      { key: 'fill', label: 'Initial walls (%)', min: 0, max: 100, step: 1, value: 46 },
      { key: 'steps', label: 'Smoothing steps', min: 0, max: 10, step: 1, value: 4 },
      { key: 'threshold', label: 'Wall threshold', min: 3, max: 7, step: 1, value: 5 }
    ],
    render: render
  });
})();
