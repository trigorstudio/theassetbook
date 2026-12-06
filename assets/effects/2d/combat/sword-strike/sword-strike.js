(function () {
  'use strict';
  window.EffectLab.register('sword-strike', function (w, h, fx) {
    var rnd = fx.rng(7202);
    var sparks = [];
    for (var i = 0; i < 14; i++) sparks.push({ a: rnd() * 6.283, v: 26 + rnd() * 58, l: 0.16 + rnd() * 0.24 });
    return {
      draw: function (ctx, t) {
        var cy = h * 0.5, ix = w * 0.58, iy = cy;
        var p = fx.ease.outQuint(fx.clamp01(t / 0.26));
        var bx = -44 + (ix + 44) * p;
        if (t < 0.42) {
          fx.poly(ctx, [[bx - 38, cy - 4.5], [bx + 20, cy - 7], [bx + 48, cy], [bx + 20, cy + 7], [bx - 38, cy + 4.5]], '#9fc4ff', 0.8);
          fx.poly(ctx, [[bx - 34, cy - 2.6], [bx + 20, cy - 4.4], [bx + 44, cy], [bx + 20, cy + 4.4], [bx - 34, cy + 2.6]], '#e6eefc', 1);
          fx.poly(ctx, [[bx - 4, cy - 1.8], [bx + 24, cy - 3], [bx + 40, cy], [bx + 24, cy + 3], [bx - 4, cy + 1.8]], '#ffffff', 1);
          ctx.fillStyle = fx.rgba('#b08a4a', 0.9);
          ctx.fillRect(bx - 42, cy - 8, 5, 16);
          fx.streak(ctx, bx - 60, cy, bx - 36, cy, 0, 6, '#dce9ff', 0.55);
        }
        var hit = fx.clamp01((t - 0.3) / 0.3);
        if (hit > 0 && hit < 1) {
          var k = 1 - hit;
          fx.glow(ctx, ix, iy, 26 * k + 4, '#ffe6b0', 0.8 * k);
          fx.star(ctx, ix, iy, 4, 16 * k, 2.6 * k, 0.2, '#ffffff', 0.95 * k);
          fx.ring(ctx, ix, iy, 4 + 30 * fx.ease.outQuint(hit), 2 * k, '#fff2cf', 0.65 * k);
          for (var i = 0; i < sparks.length; i++) {
            var s = sparks[i], age = fx.clamp01((t - 0.32) / s.l);
            if (age <= 0 || age >= 1) continue;
            var d = s.v * age;
            fx.spark(ctx, ix + Math.cos(s.a) * d, iy + Math.sin(s.a) * d,
              ix + Math.cos(s.a) * (d + 4), iy + Math.sin(s.a) * (d + 4), 0.9, '#ffe8bf', (1 - age) * k);
          }
        }
      }
    };
  });
})();
