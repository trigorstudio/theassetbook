(function () {
  'use strict';

  window.EffectLab.register('loot-pickup', function (w, h, fx) {
    var x = w * 0.5, ground = h * 0.74;
    var gold = '#ffbc43', pale = '#fff1aa';
    var rnd = fx.rng(1541);
    var sparks = Array.from({ length: 18 }, function () {
      return { angle: rnd() * Math.PI * 2, speed: 24 + rnd() * 47 };
    });

    return {
      draw: function (ctx, t) {
        var lift = fx.ease.outCubic(fx.clamp01(t / 0.46));
        var y = ground - 53 * lift;
        if (t < 0.48) {
          var width = (0.45 + 0.55 * Math.abs(Math.cos(lift * 4))) * 15;
          var alpha = fx.clamp01(t * 12);
          fx.glow(ctx, x, y, 40, gold, 0.38 * alpha);
          ctx.beginPath();
          ctx.moveTo(x, y - 17);
          ctx.lineTo(x + width, y - 3);
          ctx.lineTo(x, y + 17);
          ctx.lineTo(x - width, y - 3);
          ctx.closePath();
          ctx.fillStyle = fx.rgba(gold, 0.76 * alpha);
          ctx.fill();
          ctx.strokeStyle = fx.rgba(pale, alpha);
          ctx.lineWidth = 1.6;
          ctx.stroke();
          fx.spark(ctx, x - width, y - 3, x + width, y - 3, 1, pale, alpha);
          fx.spark(ctx, x, y - 17, x, y + 17, 1, pale, alpha);
          return;
        }

        var age = (t - 0.48) / 0.52;
        var fade = (1 - age) * (1 - age);
        fx.shine(ctx, x, y, 38 * fade, 2, pale, fade, Math.PI / 4);
        sparks.forEach(function (spark) {
          var radius = 4 + spark.speed * fx.ease.outCubic(age);
          var px = x + Math.cos(spark.angle) * radius;
          var py = y + Math.sin(spark.angle) * radius * 0.7 + 20 * age * age;
          fx.blob(ctx, px, py, 2.4, gold, fade);
        });
      }
    };
  });
})();
