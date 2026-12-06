(function () {
  'use strict';
  window.EffectLab.register('divine-smite', function (w, h, fx) {
    var rnd = fx.rng(8313);
    var rays = [];
    for (var i = 0; i < 10; i++) rays.push({ a: i / 10 * 6.283, l: 30 + rnd() * 30 });
    var cx = w * 0.5, gy = h * 0.66;
    return {
      draw: function (ctx, t, time) {
        var fall = fx.ease.inQuad(fx.clamp01(t / 0.5));
        var hy = -40 + (gy - 10 + 40) * fall;
        if (t < 0.55) {
          var beam = 26 + 8 * Math.sin(time * 10);
          var g = ctx.createLinearGradient(0, 0, 0, hy);
          g.addColorStop(0, fx.rgba('#ffd98a', 0));
          g.addColorStop(0.5, fx.rgba('#ffd98a', 0.28));
          g.addColorStop(1, fx.rgba('#fff6d8', 0.55));
          ctx.fillStyle = g;
          ctx.fillRect(cx - beam, 0, beam * 2, hy);
          fx.poly(ctx, [[cx - 26, hy - 8], [cx + 26, hy - 8], [cx + 18, hy + 20], [cx - 18, hy + 20]], '#ffe6a8', 0.95);
          fx.poly(ctx, [[cx - 20, hy - 4], [cx + 20, hy - 4], [cx + 13, hy + 14], [cx - 13, hy + 14]], '#fff6d8', 0.9);
          fx.glow(ctx, cx, hy, 34, '#ffe6a8', 0.75);
        }
        var hit = fx.clamp01((t - 0.55) / 0.5);
        if (hit > 0 && hit < 1) {
          var k = 1 - hit;
          fx.glow(ctx, cx, gy, 40 + 60 * fx.ease.outQuad(hit), '#ffd98a', 0.8 * k);
          fx.ring(ctx, cx, gy, 8 + 66 * fx.ease.outQuint(hit), 4 * k, '#fff2c8', 0.85 * k);
          fx.ring(ctx, cx, gy, 5 + 40 * fx.ease.outCubic(hit), 2 * k, '#ffffff', 0.6 * k);
          for (var i = 0; i < rays.length; i++) {
            var r = rays[i];
            var len = r.l * fx.ease.outCubic(hit);
            fx.spark(ctx, cx + Math.cos(r.a) * 8, gy + Math.sin(r.a) * 8,
              cx + Math.cos(r.a) * (8 + len), gy + Math.sin(r.a) * (8 + len) * 0.7, 2.2 * k, i % 2 ? '#fff2c8' : '#ffd98a', 0.7 * k);
          }
        }
      }
    };
  });
})();
