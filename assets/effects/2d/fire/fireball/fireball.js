(function () {
  'use strict';
  window.EffectLab.register('fireball', function (w, h, fx) {
    var rnd = fx.rng(7303);
    var embers = [];
    for (var i = 0; i < 24; i++) embers.push({ a: rnd() * 6.283, v: 22 + rnd() * 70, l: 0.3 + rnd() * 0.45 });
    return {
      draw: function (ctx, t) {
        var tx = w * 0.62, ty = h * 0.45;
        var p = fx.ease.outQuad(fx.clamp01(t / 0.5));
        if (t < 0.56) {
          var x = -26 + (tx + 26) * p, y = ty + Math.sin(p * 4) * 4;
          for (var g = 6; g >= 1; g--) {
            var gp = Math.max(0, p - g * 0.035);
            var gx = -26 + (tx + 26) * gp, gy = ty + Math.sin(gp * 4) * 4;
            fx.blob(ctx, gx, gy, 6 + 3 * g, '#ff7a2a', 0.12 * (7 - g) / 6);
          }
          fx.streak(ctx, x - 26, y, x, y, 0, 10, '#ffb04d', 0.6);
          fx.blob(ctx, x, y, 15, '#ff7a2a', 0.9);
          fx.glow(ctx, x, y, 24, '#ffcf7a', 0.8);
          fx.blob(ctx, x + 2, y - 1, 6, '#fff2cf', 0.95);
        }
        var hit = fx.clamp01((t - 0.52) / 0.42);
        if (hit > 0 && hit < 1) {
          var k = 1 - hit;
          fx.glow(ctx, tx, ty, 30 + 50 * fx.ease.outQuad(hit), '#ff8a2a', 0.75 * k);
          fx.ring(ctx, tx, ty, 6 + 56 * fx.ease.outQuint(hit), 3 * k, '#ffd9a0', 0.8 * k);
          for (var i = 0; i < embers.length; i++) {
            var s = embers[i], age = fx.clamp01((t - 0.54) / s.l);
            if (age <= 0 || age >= 1) continue;
            var d = s.v * age;
            fx.glow(ctx, tx + Math.cos(s.a) * d, ty + Math.sin(s.a) * d + 12 * age * age, 3.4, i % 3 ? '#ff8a2a' : '#ffe6b0', (1 - age) * 0.8);
          }
        }
      }
    };
  });
})();
