(function () {
  'use strict';
  window.EffectLab.register('ice-shard', function (w, h, fx) {
    var rnd = fx.rng(7505);
    var bits = [];
    for (var i = 0; i < 18; i++) bits.push({ a: rnd() * 6.283, v: 24 + rnd() * 62, l: 0.24 + rnd() * 0.35, s: 2 + rnd() * 4 });
    function shard(ctx, x, y, rot, sc, a) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
      fx.poly(ctx, [[0, -14], [5, -3], [3, 12], [-3, 10], [-5, -4]], '#bfefff', 0.95 * a);
      fx.poly(ctx, [[0, -12], [2.4, -3], [1.4, 8], [-1.6, 6], [-2.4, -3]], '#ffffff', 0.9 * a);
      ctx.restore();
    }
    return {
      draw: function (ctx, t) {
        var tx = w * 0.62, ty = h * 0.44;
        var p = fx.ease.outQuad(fx.clamp01(t / 0.44));
        if (t < 0.5) {
          var x = -22 + (tx + 22) * p, y = ty - 20 + 20 * p;
          for (var g = 4; g >= 1; g--) {
            var gp = Math.max(0, p - g * 0.045);
            shard(ctx, -22 + (tx + 22) * gp, ty - 20 + 20 * gp, p * 9, 1.2, 0.16);
          }
          shard(ctx, x, y, p * 9, 1.45, 1);
          fx.streak(ctx, x - 30, y + 8, x, y, 0, 7, '#9fe4ff', 0.55);
        }
        var hit = fx.clamp01((t - 0.46) / 0.36);
        if (hit > 0 && hit < 1) {
          var k = 1 - hit;
          fx.glow(ctx, tx, ty, 26 * k + 4, '#bfefff', 0.75 * k);
          fx.ring(ctx, tx, ty, 5 + 34 * fx.ease.outQuint(hit), 2 * k, '#dff6ff', 0.7 * k);
          for (var i = 0; i < bits.length; i++) {
            var b = bits[i], age = fx.clamp01((t - 0.48) / b.l);
            if (age <= 0 || age >= 1) continue;
            var d = b.v * age;
            shard(ctx, tx + Math.cos(b.a) * d, ty + Math.sin(b.a) * d, b.a + age * 6, 0.4, 0.8 * (1 - age) * k);
          }
        }
      }
    };
  });
})();
