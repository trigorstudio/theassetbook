(function () {
  'use strict';

  window.EffectLab.register('spawn-despawn', function (w, h, fx) {
    var x = w * 0.5, ground = h * 0.78;
    var violet = '#ac83ff', pale = '#f3dcff';
    var turn = Math.PI * 2;
    var rnd = fx.rng(1038);
    var particles = Array.from({ length: 38 }, function () {
      var height = rnd() * 65;
      return {
        x: (rnd() - 0.5) * (height > 49 ? 24 : 43),
        y: ground - 5 - height,
        angle: rnd() * turn,
        travel: 22 + rnd() * 45,
        radius: 1.1 + rnd() * 1.6
      };
    });

    return {
      draw: function (ctx, t) {
        var gather = fx.ease.outCubic(fx.clamp01(t / 0.38));
        var scatter = fx.ease.outCubic(fx.clamp01((t - 0.53) / 0.41));
        var solid = gather * (1 - scatter);
        var fade = fx.clamp01(t * 8) * fx.clamp01((1 - t) / 0.24);

        ctx.save();
        ctx.translate(x, ground);
        ctx.scale(1, 0.28);
        fx.ring(ctx, 0, 0, 38 + 12 * scatter, 2.5, violet, fade);
        ctx.restore();
        fx.glow(ctx, x, ground - 37, 55, violet, 0.42 * solid);

        ctx.fillStyle = fx.rgba(violet, 0.43 * solid);
        ctx.beginPath();
        ctx.arc(x, ground - 61, 11, 0, turn);
        ctx.moveTo(x - 21, ground - 8);
        ctx.quadraticCurveTo(x - 21, ground - 46, x, ground - 46);
        ctx.quadraticCurveTo(x + 21, ground - 46, x + 21, ground - 8);
        ctx.closePath();
        ctx.fill();

        particles.forEach(function (particle) {
          var distance = particle.travel * (1 - gather + scatter);
          var px = x + particle.x + Math.cos(particle.angle) * distance;
          var py = particle.y + Math.sin(particle.angle) * distance * 0.68;
          fx.blob(ctx, px, py, particle.radius, pale, 0.83 * fade);
        });
      }
    };
  });
})();
