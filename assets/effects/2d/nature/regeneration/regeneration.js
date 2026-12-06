(function () {
  'use strict';
  window.EffectLab.register('regeneration', function (w, h, fx) {
    var rnd = fx.rng(8010);
    var motes = [];
    for (var i = 0; i < 30; i++) motes.push({ a: rnd() * 6.283, r: 12 + rnd() * 54, sp: 0.4 + rnd() * 0.8, ph: rnd() * 6.283, s: 1 + rnd() * 2.4 });
    return {
      draw: function (ctx, t, time) {
        var cx = w * 0.5, cy = h * 0.52;
        var pulse = 0.5 + 0.5 * Math.sin(time * 5);
        fx.glow(ctx, cx, cy, 46 + 10 * pulse, '#7fe0a0', 0.22 + 0.1 * pulse);
        for (var i = 0; i < 3; i++) {
          var ph = ((t * 0.55 + i / 3) % 1);
          fx.ring(ctx, cx, cy, 10 + ph * 56, 2 * (1 - ph), '#b8ffcf', 0.55 * (1 - ph));
        }
        for (var j = 0; j < motes.length; j++) {
          var m = motes[j];
          var rise = ((t * m.sp + m.ph * 0.16) % 1);
          var x = cx + Math.cos(m.a + time * 0.6) * m.r * (0.8 + 0.2 * Math.sin(time * 2 + m.ph));
          var y = cy + 34 - rise * 72;
          fx.glow(ctx, x, y, m.s * 2.4, j % 3 ? '#7fe0a0' : '#e6ffe0', (1 - rise) * 0.55);
        }
        fx.star(ctx, cx, cy - 2, 4, 14 + 4 * pulse, 3, 0.2, '#eafff0', 0.5);
      }
    };
  });
})();
