/* Algorithm · 2D Perlin — Terraria-style side-view terrain (pure 2D, no isometric) */
(function () {
  'use strict';
  var U = window.ALGO.util;

  function generate(p, seed) {
    var COLS = 34;
    var n = U.noise2(seed + 11);
    var caves = U.noise2(seed + 97);
    var surface = [];
    for (var x = 0; x < COLS; x++) {
      var v = U.fbm2(n, x * p.scale / COLS, 3.7, p.octaves);
      var hills = Math.sin(x * 0.32 + (seed % 7)) * 0.8;
      var h = 9 + v * 4.2 + hills;
      surface.push(Math.max(5, Math.min(14, Math.round(h))));
    }
    var seaTile = Math.round(10 + (0.42 - p.sea) * 14);
    return { cols: COLS, surface: surface, seaTile: seaTile, caves: caves, seed: seed };
  }

  function render(ctx, W, H, p, seed) {
    var model = generate(p, seed);
    var S = W / model.cols;
    var rows = Math.ceil(H / S);
    var seaY = model.seaTile * S;

    ctx.imageSmoothingEnabled = false;
    var tex = {
      grass: U.face('grass-block', 'top'),
      dirt: U.face('dirt', 'top'),
      stone: U.face('stone', 'top'),
      water: U.face('water', 'top')
    };

    /* sky */
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#203a63');
    sky.addColorStop(0.55, '#35577f');
    sky.addColorStop(1, '#101a2a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    /* sun */
    var sx = W * 0.78, sy = H * 0.17;
    var sun = ctx.createRadialGradient(sx, sy, 2, sx, sy, W * 0.22);
    sun.addColorStop(0, 'rgba(255,235,190,0.9)');
    sun.addColorStop(0.25, 'rgba(255,210,150,0.25)');
    sun.addColorStop(1, 'rgba(255,200,140,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,245,215,0.95)';
    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(4, W * 0.012), 0, Math.PI * 2);
    ctx.fill();

    /* parallax hills */
    function hills(base, amp, alpha, phase) {
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (var x = 0; x <= W; x += 8) {
        var k = x / W;
        var y = base + Math.sin(k * 7 + phase) * amp + Math.sin(k * 19 + phase * 2) * amp * 0.35;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = 'rgba(24,42,62,' + alpha + ')';
      ctx.fill();
    }
    hills(H * 0.62, H * 0.07, 0.65, 1.3);
    hills(H * 0.7, H * 0.05, 0.8, 3.1);

    /* underground backdrop per column, so caves read as dark holes */
    for (var x = 0; x < model.cols; x++) {
      var gy = model.surface[x] * S;
      ctx.fillStyle = '#16120f';
      ctx.fillRect(x * S, gy, S + 1, H - gy);
    }

    /* terrain tiles */
    for (var cx = 0; cx < model.cols; cx++) {
      var top = model.surface[cx];
      for (var cy = top; cy < rows; cy++) {
        var kind = cy === top ? 'grass' : (cy <= top + 3 ? 'dirt' : 'stone');
        if (cy > top + 2 && cy < rows - 1) {
          var cv = U.fbm2(model.caves, cx * 0.23, cy * 0.23, 2);
          if (cv > 0.36) continue;
        }
        ctx.drawImage(tex[kind], Math.floor(cx * S), Math.floor(cy * S), Math.ceil(S), Math.ceil(S));
      }
    }

    /* water in low valleys */
    for (var wx = 0; wx < model.cols; wx++) {
      var surfaceY = model.surface[wx] * S;
      if (surfaceY <= seaY + S) continue;
      var from = Math.ceil(seaY / S);
      for (var wy = from; wy < model.surface[wx]; wy++) {
        ctx.globalAlpha = 0.65;
        ctx.drawImage(tex.water, Math.floor(wx * S), Math.floor(wy * S), Math.ceil(S), Math.ceil(S));
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = 'rgba(150,210,235,0.55)';
      ctx.fillRect(wx * S, seaY, S + 1, 1.6);
    }

    /* a few trees on grassy columns */
    var rnd = U.rng(seed + 5);
    for (var t = 0; t < 3; t++) {
      var tx = 3 + Math.floor(rnd() * (model.cols - 6));
      var ty = model.surface[tx];
      if (model.surface[tx] > model.seaTile - 1) continue;
      var baseX = tx * S + S / 2;
      var baseY = ty * S;
      var trunkH = (2 + (t % 2)) * S;
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(baseX - S * 0.14, baseY - trunkH, Math.max(2, S * 0.28), trunkH);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(baseX + S * 0.02, baseY - trunkH, Math.max(1, S * 0.12), trunkH);
      for (var l = 0; l < 5; l++) {
        var ang = l / 5 * Math.PI * 2;
        var lx = baseX + Math.cos(ang) * S * 0.65;
        var ly = baseY - trunkH + Math.sin(ang) * S * 0.5;
        ctx.fillStyle = l % 2 ? '#3f7a3a' : '#529b4a';
        ctx.beginPath();
        ctx.arc(lx, ly, S * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#5aa84f';
      ctx.beginPath();
      ctx.arc(baseX, baseY - trunkH - S * 0.35, S * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    /* subtle vignette */
    var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  window.ALGO.register({
    id: 'perlin-2d',
    file: 'js/algos/perlin2d.js',
    name: 'Perlin 2D',
    badge: 'NOISE',
    kind: 'noise',
    tags: ['perlin', 'terrain', 'side-view', 'terraria'],
    description: 'Terraria-style side-view terrain: an fBm heightmap with grass, dirt and stone layers, dark caves and flooded valleys. Pure 2D, drawn with the voxel tile textures.',
    params: [
      { key: 'scale', label: 'Scale', min: 1.5, max: 9, step: 0.5, value: 4 },
      { key: 'octaves', label: 'Octaves', min: 1, max: 5, step: 1, value: 3 },
      { key: 'sea', label: 'Water level', min: 0.15, max: 0.55, step: 0.01, value: 0.32 }
    ],
    render: render
  });
})();
