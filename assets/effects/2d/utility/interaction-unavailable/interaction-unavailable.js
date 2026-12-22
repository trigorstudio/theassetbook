(function () {
  'use strict';

  window.EffectLab.register('interaction-unavailable', function (w, h, fx) {
    var red = '#ff625c', pale = '#ffd2bb';

    return {
      draw: function (ctx, t) {
        var fade = fx.clamp01(t * 13) * fx.clamp01((1 - t) / 0.34);
        var shake = Math.sin(t * Math.PI * 11) * 15 * Math.pow(1 - t, 2);
        var x = w * 0.5 + shake, y = h * 0.49;
        var r = 25 + 6 * (1 - fx.ease.outCubic(fx.clamp01(t / 0.26)));

        fx.glow(ctx, x, y, 56, red, 0.46 * fade);
        fx.ring(ctx, x, y, r, 4.2, red, fade);
        ctx.lineCap = 'round';
        fx.spark(ctx, x - r * 0.68, y + r * 0.68, x + r * 0.68, y - r * 0.68, 4, pale, fade);
        for (var i = 0; i < 3; i++) {
          var side = i % 2 ? -1 : 1;
          var px = x + side * (r + 7 + t * 18);
          var py = y + (i - 1) * 12;
          fx.spark(ctx, px, py, px + side * 11 * (1 - t), py, 1.9, red, fade * (1 - t));
        }
      }
    };
  });
})();
