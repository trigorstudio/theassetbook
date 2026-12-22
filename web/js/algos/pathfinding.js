/* Algorithm · Weighted grid search with Dijkstra, A* and weighted A* */
(function () {
  'use strict';
  var U = window.ALGO.util;
  var terrain = [
    { name: 'Road', cost: 1, color: '#766c55' },
    { name: 'Grass', cost: 2, color: '#355645' },
    { name: 'Mud', cost: 4, color: '#664636' },
    { name: 'Water', cost: 8, color: '#244964' },
    { name: 'Wall', cost: Infinity, color: '#181c26' }
  ];

  function generate(p, seed) {
    var n = Math.round(p.size);
    var total = n * n;
    var start = n + 1, goal = total - n - 2;
    var rnd = U.rng(seed);
    var noise = U.noise2(seed);
    var cells = new Uint8Array(total);
    var distance = new Float64Array(total).fill(Infinity);
    var previous = new Int32Array(total).fill(-1);
    var explored = new Uint32Array(total);
    var open = new Set([start]);
    var count = 0;
    for (var i = 0; i < total; i++) {
      var v = noise((i % n) * 5 / n, Math.floor(i / n) * 5 / n) * p.variance;
      cells[i] = rnd() * 100 < p.obstacles ? 4 : v < -0.18 ? 0 : v < 0.14 ? 1 : v < 0.32 ? 2 : 3;
    }
    cells[start] = cells[goal] = 0;
    distance[start] = 0;

    function score(i) {
      var manhattan = Math.abs(i % n - goal % n) + Math.abs(Math.floor(i / n) - Math.floor(goal / n));
      return distance[i] + p.weight * manhattan;
    }

    function visit(i, from) {
      var cost = distance[from] + terrain[cells[i]].cost;
      if (cost >= distance[i]) return;
      distance[i] = cost;
      previous[i] = from;
      open.add(i);
    }

    while (open.size) {
      var best = -1, priority = Infinity;
      open.forEach(function (i) {
        var f = score(i);
        if (f < priority) { priority = f; best = i; }
      });
      open.delete(best);
      explored[best] = ++count;
      if (best === goal) break;
      var x = best % n;
      if (x > 0) visit(best - 1, best);
      if (x + 1 < n) visit(best + 1, best);
      if (best >= n) visit(best - n, best);
      if (best + n < total) visit(best + n, best);
    }

    var path = [];
    if (explored[goal]) {
      for (var at = goal; at !== -1; at = previous[at]) path.push(at);
      path.reverse();
    }
    return { n: n, start: start, goal: goal, cells: cells, explored: explored, count: count, path: path, cost: distance[goal] };
  }

  function render(ctx, W, H, p, seed) {
    var m = generate(p, seed);
    var n = m.n;
    var S = Math.floor(Math.min(W - 20, H - 48) / n);
    var ox = Math.floor((W - n * S) / 2), oy = Math.floor((H - 28 - n * S) / 2);
    ctx.fillStyle = '#080a0f';
    ctx.fillRect(0, 0, W, H);
    for (var i = 0; i < m.cells.length; i++) {
      var x = ox + (i % n) * S, y = oy + Math.floor(i / n) * S;
      ctx.fillStyle = terrain[m.cells[i]].color;
      ctx.fillRect(x, y, S - 1, S - 1);
      if (m.explored[i]) {
        ctx.fillStyle = 'rgba(155,184,255,' + (0.16 + 0.38 * m.explored[i] / m.count) + ')';
        ctx.fillRect(x, y, S - 1, S - 1);
      }
    }

    function cx(i) { return ox + (i % n + 0.5) * S; }
    function cy(i) { return oy + (Math.floor(i / n) + 0.5) * S; }
    if (m.path.length) {
      ctx.beginPath();
      ctx.moveTo(cx(m.start), cy(m.start));
      m.path.slice(1).forEach(function (i) { ctx.lineTo(cx(i), cy(i)); });
      ctx.strokeStyle = '#e7c37d';
      ctx.lineWidth = Math.max(1, S * 0.22);
      ctx.stroke();
    }

    function marker(i, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx(i), cy(i), Math.max(1.5, S * 0.32), 0, Math.PI * 2);
      ctx.fill();
    }
    marker(m.start, '#7fe3a1');
    marker(m.goal, '#e7c37d');

    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b3b9c9';
    ctx.fillText((m.path.length ? 'Cost ' + m.cost + ' · ' + (m.path.length - 1) + ' steps' : 'No route') + ' · ' + m.count + ' expansions', W / 2, H - 23);
    terrain.slice(0, 4).forEach(function (t, i) {
      var x = W / 2 - 132 + i * 68;
      ctx.fillStyle = t.color;
      ctx.fillRect(x, H - 15, 8, 8);
      ctx.fillStyle = '#b3b9c9';
      ctx.textAlign = 'left';
      ctx.fillText(t.name + ' ' + t.cost, x + 11, H - 7);
    });
  }

  window.ALGO.register({
    id: 'pathfinding',
    file: 'js/algos/pathfinding.js',
    name: 'A* / Dijkstra',
    badge: 'PATH',
    kind: '2D',
    tags: ['grid', 'weighted terrain', 'navigation'],
    description: 'Find a route across four terrains. Blue shows the order cells were expanded. At heuristic weight 0 this is Dijkstra; at 1 it is A*. Above 1 the search is greedier and may trade optimality for fewer expansions.',
    params: [
      { key: 'size', label: 'Grid size', min: 12, max: 44, step: 1, value: 22 },
      { key: 'obstacles', label: 'Obstacles (%)', min: 0, max: 55, step: 1, value: 16 },
      { key: 'weight', label: 'Heuristic weight', min: 0, max: 5, step: 0.25, value: 1 },
      { key: 'variance', label: 'Terrain variance', min: 0, max: 2, step: 0.05, value: 1 }
    ],
    render: render
  });
})();
