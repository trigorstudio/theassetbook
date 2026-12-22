(function () {
  'use strict';

  window.EffectLab.register('save-point', function (w, h, fx) {
    var x = w * 0.5, ground = h * 0.77;
    var cyan = '#55cbff', pale = '#d3faff';

    return {
      draw: function (ctx, t) {
        var height = 86 * fx.ease.outCubic(fx.clamp01(t / 0.36));
        var fade = fx.clamp01(t * 9) * fx.clamp01((1 - t) / 0.26);

        ctx.save();
        ctx.translate(x, ground);
        ctx.scale(1, 0.28);
        fx.ring(ctx, 0, 0, 45, 2.5, cyan, 0.95 * fade);
        fx.ring(ctx, 0, 0, 31, 1.6, pale, 0.63 * fade);
        ctx.restore();

        var beam = ctx.createLinearGradient(x, ground, x, ground - Math.max(1, height));
        beam.addColorStop(0, fx.rgba(pale, 0.82 * fade));
        beam.addColorStop(1, fx.rgba(cyan, 0));
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(x - 11, ground);
        ctx.lineTo(x - 3, ground - height);
        ctx.lineTo(x + 3, ground - height);
        ctx.lineTo(x + 11, ground);
        ctx.closePath();
        ctx.fill();
        fx.glow(ctx, x, ground - height * 0.22, 45, cyan, 0.48 * fade);

        for (var i = 0; i < 3; i++) {
          var age = fx.clamp01((t - 0.08 - i * 0.16) / 0.5);
          var radius = 12 + 26 * age;
          ctx.save();
          ctx.translate(x, ground - 64 * fx.ease.outCubic(age));
          ctx.scale(1, 0.3);
          fx.ring(ctx, 0, 0, radius, 2.4, pale, Math.sin(Math.PI * age) * fade);
          ctx.restore();
        }
      }
    };
  });
})();
