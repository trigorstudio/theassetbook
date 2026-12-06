(function () {
  'use strict';
  window.EffectLab.register('lightning', function (w, h, fx) {
    var rnd = fx.rng(7606);
    var arcs = [];
    for (var i = 0; i < 5; i++) arcs.push({ y: 0.2 + rnd() * 0.45, dir: rnd() < 0.5 ? -1 : 1, len: 30 + rnd() * 50, seed: 11 + i });
    return {
      draw: function (ctx, t, time) {
        var x = w * 0.55, top = -16, ground = h * 0.72;
        var grow = fx.ease.outCubic(fx.clamp01(t / 0.22));
        var flick = 0.65 + 0.35 * Math.abs(Math.sin(time * 40 + 1.3));
        if (t < 0.55 && grow > 0) {
          var endY = top + (ground - top) * grow;
          fx.glow(ctx, x, (top + endY) * 0.5, 46, '#9fb0ff', 0.3 * flick);
          fx.bolt(ctx, x + 6, top, x, endY, 101, 14, 16, '#c8d4ff', 3.2, 0.75 * flick);
          fx.bolt(ctx, x + 6, top, x, endY, 101, 14, 16, '#ffffff', 1.3, 0.95 * flick);
          for (var i = 0; i < arcs.length; i++) {
            var a = arcs[i], sy = top + (ground - top) * a.y * grow;
            if (sy > endY) continue;
            var ex = x + a.dir * a.len, ey = sy + 24;
            fx.bolt(ctx, x, sy, ex, ey, a.seed, 7, 8, '#c8d4ff', 1.4, 0.55 * flick);
          }
        }
        var hit = fx.clamp01((t - 0.28) / 0.45);
        if (hit > 0 && hit < 1) {
          var k = 1 - hit;
          fx.glow(ctx, x, ground, 30 + 40 * fx.ease.outQuad(hit), '#c8d4ff', 0.7 * k);
          fx.ring(ctx, x, ground, 8 + 60 * fx.ease.outQuint(hit), 3 * k, '#e6ecff', 0.8 * k);
          fx.star(ctx, x, ground, 5, 18 * k, 3 * k, 0.2, '#ffffff', 0.9 * k);
        }
      }
    };
  });
})();
