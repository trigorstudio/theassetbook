(function () {
  'use strict';

  window.EffectLab.register('quest-complete', function (w, h, fx) {
    var x = w * 0.5, y = h * 0.49;
    var green = '#5ee48b', pale = '#d9ffe1';

    return {
      draw: function (ctx, t) {
        var intro = fx.ease.outCubic(fx.clamp01(t / 0.23));
        var fade = intro * fx.clamp01((1 - t) / 0.24);
        var check = fx.clamp01((t - 0.16) / 0.3);

        fx.glow(ctx, x, y, 46, green, 0.49 * fade);
        fx.ring(ctx, x, y, 33 * intro, 2.5, green, fade);
        if (check > 0) {
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.lineWidth = 4;
          ctx.strokeStyle = fx.rgba(pale, fade);
          ctx.beginPath();
          ctx.moveTo(x - 15, y);
          var first = fx.clamp01(check / 0.35);
          ctx.lineTo(x - 15 + 10 * first, y + 10 * first);
          if (check > 0.35) {
            var second = (check - 0.35) / 0.65;
            ctx.lineTo(x - 5 + 21 * second, y + 10 - 24 * second);
          }
          ctx.stroke();
        }

        var age = fx.clamp01((t - 0.43) / 0.48);
        for (var i = 0; i < 7; i++) {
          var angle = Math.PI * (1.05 + i * 0.15);
          var radius = 33 + (19 + (i % 2) * 10) * fx.ease.outCubic(age);
          fx.star(ctx, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius,
            4, 4, 1.3, 0, pale, Math.sin(Math.PI * age) * fade);
        }
      }
    };
  });
})();
