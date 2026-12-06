(function () {
  'use strict';
  window.EffectLab.register('entangling-roots', function (w, h, fx) {
    var rnd = fx.rng(7909);
    var roots = [];
    for (var i = 0; i < 6; i++) roots.push({ x: w * (0.34 + i * 0.065), t0: i * 0.07, h: h * (0.3 + rnd() * 0.22), sway: (rnd() * 2 - 1) * 40 });
    return {
      draw: function (ctx, t, time) {
        var cx = w * 0.5, cy = h * 0.5, gy = h * 0.86;
        var fade = Math.min(1, (1.5 - t) * 3);
        for (var i = 0; i < roots.length; i++) {
          var r = roots[i];
          var p = fx.ease.outCubic(fx.clamp01((t - r.t0) / 0.6));
          if (p <= 0) continue;
          var topY = gy - r.h * p;
          var sway = Math.sin(time * 2 + i) * 6;
          ctx.beginPath();
          ctx.moveTo(r.x, gy);
          for (var s = 1; s <= 18; s++) {
            var k = s / 18;
            var x = r.x + Math.sin(k * 5 + i) * 9 + r.sway * k * k * 0.25 + sway * k;
            var y = gy - (gy - topY) * k;
            ctx.lineTo(x, y);
          }
          ctx.lineWidth = 4.2;
          ctx.strokeStyle = fx.rgba('#4f7a35', 0.9 * fade);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(r.x - 1, gy);
          for (var s2 = 1; s2 <= 18; s2++) {
            var k2 = s2 / 18;
            ctx.lineTo(r.x - 1 + Math.sin(k2 * 5 + i) * 9 + r.sway * k2 * k2 * 0.25, gy - (gy - topY) * k2);
          }
          ctx.lineWidth = 2;
          ctx.strokeStyle = fx.rgba('#8fcf6a', 0.85 * fade);
          ctx.stroke();
          for (var l = 2; l < 6; l++) {
            var lk = l / 7;
            var lx = r.x + Math.sin(lk * 5 + i) * 9 + r.sway * lk * lk * 0.25;
            fx.poly(ctx, [[lx, gy - (gy - topY) * lk], [lx + 8, gy - (gy - topY) * lk - 6], [lx + 2, gy - (gy - topY) * lk - 10]], '#a8e07a', 0.75 * fade);
            fx.poly(ctx, [[lx, gy - (gy - topY) * lk], [lx - 8, gy - (gy - topY) * lk - 5], [lx - 2, gy - (gy - topY) * lk - 9]], '#6fae4f', 0.7 * fade);
          }
        }
        fx.glow(ctx, cx, cy, 46, '#a8e07a', 0.12 * fade);
      }
    };
  });
})();
