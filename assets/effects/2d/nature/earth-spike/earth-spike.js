(function () {
  'use strict';
  window.EffectLab.register('earth-spike', function (w, h, fx) {
    var rnd = fx.rng(7808);
    var dust = [];
    for (var i = 0; i < 26; i++) dust.push({ a: rnd() * 6.283, v: 16 + rnd() * 54, l: 0.3 + rnd() * 0.4 });
    var spikes = [
      { x: w * 0.5, t0: 0.0, hh: h * 0.5, wd: 24 },
      { x: w * 0.39, t0: 0.14, hh: h * 0.38, wd: 19 },
      { x: w * 0.62, t0: 0.28, hh: h * 0.44, wd: 20 }
    ];
    return {
      draw: function (ctx, t) {
        var gy = h * 0.74;
        fx.glow(ctx, w * 0.5, gy, 56, '#a87a4a', 0.18 * Math.min(1, t * 4));
        for (var i = 0; i < spikes.length; i++) {
          var s = spikes[i];
          var p = fx.ease.outBack(fx.clamp01((t - s.t0) / 0.3));
          if (p <= 0) continue;
          var hh = s.hh * p, wd = s.wd;
          var tipX = s.x + Math.sin(i * 2.1) * 6;
          fx.poly(ctx, [[s.x - wd, gy], [s.x - wd * 0.4, gy - hh * 0.4], [tipX, gy - hh], [s.x + wd * 0.5, gy - hh * 0.35], [s.x + wd, gy]], '#8a6a48', 1);
          fx.poly(ctx, [[s.x - wd * 0.55, gy], [s.x - wd * 0.15, gy - hh * 0.42], [tipX, gy - hh], [s.x + wd * 0.15, gy - hh * 0.5]], '#e0bb88', 0.95);
        }
        var hit = fx.clamp01((t - 0.2) / 0.55);
        if (hit > 0 && hit < 1) {
          var k = 1 - hit;
          for (var j = 0; j < dust.length; j++) {
            var d = dust[j], age = fx.clamp01((t - 0.24 - (j % 5) * 0.05) / d.l);
            if (age <= 0 || age >= 1) continue;
            var dist = d.v * age;
            fx.glow(ctx, w * 0.5 + Math.cos(d.a) * dist, gy - 6 + Math.sin(d.a) * dist * 0.5, 3.2, '#c9a06a', (1 - age) * 0.5 * k);
          }
        }
      }
    };
  });
})();
