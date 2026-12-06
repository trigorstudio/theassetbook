(function () {
  'use strict';
  window.EffectLab.register('life-drain', function (w, h, fx) {
    var tx = w * 0.62, ty = h * 0.45, hx = w * 0.2, hy = h * 0.55;
    var orbs = [];
    for (var i = 0; i < 9; i++) orbs.push({ ph: i / 9, s: 0.9 + (i % 3) * 0.15 });
    return {
      draw: function (ctx, t, time) {
        var live = Math.min(1, t * 4) * Math.min(1, (1.4 - t) * 4);
        fx.glow(ctx, tx, ty, 34, '#c46ad8', 0.3 * live);
        fx.glow(ctx, hx, hy, 24, '#7fe0a0', 0.22 * live);
        fx.ring(ctx, tx, ty, 14 + 3 * Math.sin(time * 4), 1.6, '#ff7a8a', 0.45 * live);
        var mx = (tx + hx) / 2, my = (ty + hy) / 2 - 26;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(mx, my, hx, hy);
        ctx.lineWidth = 7;
        ctx.strokeStyle = fx.rgba('#6a2f8f', 0.35 * live);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(mx, my, hx, hy);
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = fx.rgba('#e6a0ff', 0.7 * live);
        ctx.stroke();
        for (var i = 0; i < orbs.length; i++) {
          var o = orbs[i];
          var k = (o.ph + t * 0.45) % 1;
          var ik = 1 - k;
          var x = ik * ik * tx + 2 * ik * k * mx + k * k * hx;
          var y = ik * ik * ty + 2 * ik * k * my + k * k * hy;
          fx.glow(ctx, x, y, 4.2 * o.s, i % 2 ? '#ff9aa8' : '#d89aff', 0.85 * live);
        }
        fx.star(ctx, hx, hy, 5, 10, 2.4, time * 0.7, '#b8ffcf', 0.6 * live);
      }
    };
  });
})();
