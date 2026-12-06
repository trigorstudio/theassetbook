(function () {
  'use strict';
  window.EffectLab.register('sword-slash', function (w, h, fx) {
    var rnd = fx.rng(7101);
    var sparks = [];
    for (var i = 0; i < 16; i++) sparks.push({ a: rnd() * 6.283, v: 28 + rnd() * 64, l: 0.2 + rnd() * 0.28 });
    return {
      draw: function (ctx, t) {
        var cx = w * 0.5, cy = h * 0.64, R = h * 0.66;
        var p = fx.ease.outCubic(fx.clamp01(t / 0.4));
        var a0 = -2.5, a1 = a0 + 2.15 * p;
        if (p > 0.02) {
          fx.bladeArc(ctx, cx, cy, R, a0, a1, 3, 26, '#9fc4ff', 0.55);
          fx.bladeArc(ctx, cx, cy, R, a0 + 0.02, a1, 1.5, 14, '#dfe9ff', 0.9);
          fx.bladeArc(ctx, cx, cy, R, a0 + 0.05, a1, 1, 8, '#ffffff', 1);
          var hx = cx + Math.cos(a1) * R, hy = cy + Math.sin(a1) * R;
          fx.glow(ctx, hx, hy, 22, '#cfe4ff', 0.9);
        }
        var hit = fx.clamp01((t - 0.42) / 0.32);
        if (hit > 0 && hit < 1) {
          var k = 1 - hit, ix = w * 0.58, iy = h * 0.44;
          fx.ring(ctx, ix, iy, 5 + 32 * fx.ease.outQuint(hit), 2 * k, '#eaf3ff', 0.7 * k);
          fx.star(ctx, ix, iy, 4, 12 * k, 2.4 * k, 0.3, '#ffffff', 0.9 * k);
          for (var i = 0; i < sparks.length; i++) {
            var s = sparks[i], age = fx.clamp01((t - 0.44) / s.l);
            if (age <= 0 || age >= 1) continue;
            var d = s.v * age;
            fx.spark(ctx, ix + Math.cos(s.a) * d, iy + Math.sin(s.a) * d,
              ix + Math.cos(s.a) * (d + 5), iy + Math.sin(s.a) * (d + 5), 1, '#dce9ff', (1 - age) * k);
          }
        }
      }
    };
  });
})();
