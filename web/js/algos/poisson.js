/* Algorithm · Bridson's Poisson disk sampling */
(function () {
  'use strict';
  var U = window.ALGO.util;
  var width = 300, height = 140;

  function sample(radius, candidates, seed) {
    var rnd = U.rng(seed);
    var points = [], active = [];
    var cell = radius / Math.SQRT2;
    var cols = Math.ceil(width / cell), rows = Math.ceil(height / cell);
    var grid = new Int32Array(cols * rows).fill(-1);

    function add(x, y) {
      grid[Math.floor(y / cell) * cols + Math.floor(x / cell)] = points.length;
      active.push(points.length);
      points.push({ x: x, y: y });
    }

    function clear(x, y) {
      if (x < 0 || x >= width || y < 0 || y >= height) return false;
      var gx = Math.floor(x / cell), gy = Math.floor(y / cell);
      for (var j = Math.max(0, gy - 2); j <= Math.min(rows - 1, gy + 2); j++) {
        for (var i = Math.max(0, gx - 2); i <= Math.min(cols - 1, gx + 2); i++) {
          var index = grid[j * cols + i];
          if (index < 0) continue;
          var p = points[index], dx = x - p.x, dy = y - p.y;
          if (dx * dx + dy * dy <= radius * radius) return false;
        }
      }
      return true;
    }

    add(rnd() * width, rnd() * height);
    while (active.length) {
      var slot = Math.floor(rnd() * active.length);
      var point = points[active[slot]];
      var found = false;
      for (var k = 0; k < candidates; k++) {
        var angle = rnd() * Math.PI * 2;
        var dist = radius * Math.sqrt(1 + 3 * rnd());
        var x = point.x + Math.cos(angle) * dist, y = point.y + Math.sin(angle) * dist;
        if (!clear(x, y)) continue;
        add(x, y);
        found = true;
        break;
      }
      if (!found) {
        active[slot] = active[active.length - 1];
        active.pop();
      }
    }
    return points;
  }

  function render(ctx, W, H, p, seed) {
    var points = sample(p.radius, p.candidates, seed);
    var S = Math.min((W - 20) / width, (H - 38) / height);
    var ox = (W - width * S) / 2, oy = (H - 20 - height * S) / 2;
    ctx.fillStyle = '#080a0f';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(S, S);
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();
    ctx.fillStyle = '#131c23';
    ctx.fillRect(0, 0, width, height);

    var links = new Set();
    ctx.strokeStyle = 'rgba(155,184,255,0.55)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    points.forEach(function (point, i) {
      var best = Infinity, neighbor = -1;
      points.forEach(function (other, j) {
        if (j === i) return;
        var dx = other.x - point.x, dy = other.y - point.y;
        var dist = dx * dx + dy * dy;
        if (dist < best) { best = dist; neighbor = j; }
      });
      if (neighbor < 0) return;
      var key = Math.min(i, neighbor) + ':' + Math.max(i, neighbor);
      if (links.has(key)) return;
      links.add(key);
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(points[neighbor].x, points[neighbor].y);
    });
    ctx.stroke();

    points.forEach(function (point) {
      if (p.rings) {
        ctx.strokeStyle = 'rgba(127,227,161,0.27)';
        ctx.lineWidth = 0.55;
        ctx.beginPath();
        ctx.arc(point.x, point.y, p.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#7fe3a1';
      ctx.beginPath();
      ctx.arc(point.x, point.y, 1.85, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b3b9c9';
    ctx.fillText(points.length + ' samples · nearest-neighbor links', W / 2, H - 8);
  }

  window.ALGO.register({
    id: 'poisson',
    file: 'js/algos/poisson.js',
    name: 'Poisson Disk',
    badge: 'SAMPLE',
    kind: '2D',
    tags: ['bridson', 'blue noise', 'placement'],
    description: 'Bridson sampling scatters trees or props without clumps. Each point excludes other samples within its radius; blue links connect each point to its nearest neighbor.',
    params: [
      { key: 'radius', label: 'Minimum radius', min: 8, max: 45, step: 1, value: 20 },
      { key: 'candidates', label: 'Candidates (k)', min: 1, max: 40, step: 1, value: 24 },
      { key: 'rings', label: 'Show exclusion rings', min: 0, max: 1, step: 1, value: 1 }
    ],
    render: render
  });
})();
