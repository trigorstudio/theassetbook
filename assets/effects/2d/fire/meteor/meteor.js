(function () {
  'use strict';
  window.EffectLab.register('meteor', function (w, h, fx) {
    var rnd = fx.rng(7404);
    var debris = [];
    for (var i = 0; i < 26; i++) debris.push({ a: rnd() * 6.283, v: 30 + rnd() * 78, l: 0.32 + rnd() * 0.5 });
    return {
      draw: function (ctx, t) {
        var tx = w * 0.55, ty = h * 0.62;
        var p = fx.ease.inQuad(fx.clamp01(t / 0.56));
        if (t < 0.6) {
          var x = w * 0.94 + (tx - w * 0.94) * p, y = -40 + (ty + 40) * p;
          fx.streak(ctx, x + 46, y - 58, x, y, 0, 16, '#ff7a2a', 0.7);
          fx.streak(ctx, x + 30, y - 38, x, y, 0, 9, '#ffd07a', 0.8);
          fx.blob(ctx, x, y, 16, '#ff7a2a', 0.95);
          fx.glow(ctx, x, y, 30, '#ffcf7a', 0.85);
          fx.blob(ctx, x - 2, y + 1, 7, '#fff2cf', 0.95);
        }
        var hit = fx.clamp01((t - 0.58) / 0.55);
        if (hit > 0 && hit < 1) {
          var k = 1 - hit;
          fx.glow(ctx, tx, ty, 40 + 70 * fx.ease.outQuad(hit), '#ff8a2a', 0.8 * k);
          fx.ring(ctx, tx, ty, 8 + 72 * fx.ease.outQuint(hit), 4 * k, '#ffd9a0', 0.85 * k);
          fx.ring(ctx, tx, ty, 4 + 40 * fx.ease.outCubic(hit), 2 * k, '#fff2cf', 0.6 * k);
          for (var i = 0; i < debris.length; i++) {
            var s = debris[i], age = fx.clamp01((t - 0.6) / s.l);
            if (age <= 0 || age >= 1) continue;
            var d = s.v * age;
            fx.spark(ctx, tx, ty, tx + Math.cos(s.a) * d, ty + Math.sin(s.a) * d + 26 * age * age, 1.2, i % 3 ? '#ff9a3c' : '#ffe6b0', (1 - age) * k);
          }
        }
      }
    };
  });
})();
