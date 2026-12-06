(function () {
  'use strict';
  window.EffectLab.register('arcane-staff', function (w, h, fx) {
    var rnd = fx.rng(8212);
    var motes = [];
    for (var i = 0; i < 22; i++) motes.push({ a: rnd() * 6.283, r: 6 + rnd() * 18, sp: 0.5 + rnd(), ph: rnd() * 6.283 });
    var sx = w * 0.2, sy = h * 0.72, topY = h * 0.26;
    return {
      draw: function (ctx, t, time) {
        var tx = w * 0.6, ty = h * 0.46;
        var charge = fx.ease.outCubic(fx.clamp01(t / 0.4));
        ctx.beginPath();
        ctx.moveTo(sx, sy); ctx.lineTo(sx + 6, topY);
        ctx.lineWidth = 4; ctx.strokeStyle = fx.rgba('#7a5433', 0.95); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + 1, sy); ctx.lineTo(sx + 6, topY);
        ctx.lineWidth = 1.4; ctx.strokeStyle = fx.rgba('#b08a56', 0.7); ctx.stroke();
        fx.glow(ctx, sx + 6, topY, 10 + 12 * charge, '#b48bef', 0.7 * (0.4 + charge));
        fx.star(ctx, sx + 6, topY, 4, 9 + 5 * charge, 2, time * 0.6, '#e6d4ff', 0.85);
        for (var i = 0; i < motes.length; i++) {
          var m = motes[i], a = m.a + time * m.sp;
          var x = sx + 6 + Math.cos(a) * m.r;
          var y = topY + Math.sin(a) * m.r * 1.2;
          fx.glow(ctx, x, y, 2.6, '#b48bef', 0.55 * charge);
        }
        if (t > 0.32) {
          var rp = fx.clamp01((t - 0.32) / 0.28);
          fx.ring(ctx, tx, ty, 34 * fx.ease.outCubic(rp), 1.4, '#b48bef', 0.6 * (0.4 + 0.6 * rp));
          fx.ring(ctx, tx, ty, 22 * fx.ease.outCubic(rp), 1.1, '#e6d4ff', 0.5 * (0.4 + 0.6 * rp));
          fx.star(ctx, tx, ty, 5, 6 + 10 * rp, 2, time * 0.8, '#e6d4ff', 0.5 * rp);
        }
        var hit = fx.clamp01((t - 0.5) / 0.35);
        if (hit > 0 && hit < 1) {
          var k = 1 - hit;
          fx.bolt(ctx, sx + 8, topY + 2, tx, ty, 303, 10, 14, '#d8c0ff', 3.2, 0.8 * k);
          fx.bolt(ctx, sx + 8, topY + 2, tx, ty, 303, 10, 14, '#ffffff', 1.2, 0.9 * k);
          fx.glow(ctx, tx, ty, 30 * k + 6, '#b48bef', 0.8 * k);
          fx.ring(ctx, tx, ty, 6 + 40 * fx.ease.outQuint(hit), 2.4 * k, '#e6d4ff', 0.7 * k);
        }
      }
    };
  });
})();
