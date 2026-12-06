(function () {
  'use strict';
  window.EffectLab.register('bow-shot', function (w, h, fx) {
    var rnd = fx.rng(8111);
    var splinters = [];
    for (var i = 0; i < 14; i++) splinters.push({ a: rnd() * 6.283, v: 20 + rnd() * 52, l: 0.2 + rnd() * 0.3 });
    var cy = h * 0.46, bx = w * 0.14;
    function arrow(ctx, x, y, a) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      fx.poly(ctx, [[-30, -1.2], [10, -1.6], [22, 0], [10, 1.6], [-30, 1.2]], '#d8b47a', 0.95);
      fx.poly(ctx, [[10, -3.4], [22, 0], [10, 3.4]], '#dfe9f5', 0.95);
      fx.poly(ctx, [[-30, -1.2], [-24, -6], [-20, -1.4]], '#e8e2d0', 0.9);
      fx.poly(ctx, [[-30, 1.2], [-24, 6], [-20, 1.4]], '#e8e2d0', 0.9);
      ctx.restore();
    }
    return {
      draw: function (ctx, t, time) {
        var tx = w * 0.62, ty = h * 0.46;
        var draw = fx.ease.outCubic(fx.clamp01(t / 0.24));
        ctx.beginPath();
        ctx.arc(bx - 24, cy, 46, -1.05, 1.05);
        ctx.lineWidth = 6;
        ctx.strokeStyle = fx.rgba('#9a6a3a', 1);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(bx - 24, cy, 46, -1.05, 1.05);
        ctx.lineWidth = 2;
        ctx.strokeStyle = fx.rgba('#e6cfa6', 0.9);
        ctx.stroke();
        var tipX = bx - 24 + Math.cos(-1.05) * 46, tipY = cy + Math.sin(-1.05) * 46;
        var tip2X = bx - 24 + Math.cos(1.05) * 46, tip2Y = cy + Math.sin(1.05) * 46;
        var nockX = bx + 16 - 26 * draw, nockY = cy;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY); ctx.lineTo(nockX, nockY); ctx.lineTo(tip2X, tip2Y);
        ctx.lineWidth = 1.1; ctx.strokeStyle = fx.rgba('#f0e6d2', 0.85); ctx.stroke();
        if (t < 0.52) {
          var p = fx.ease.outQuad(fx.clamp01((t - 0.2) / 0.28));
          var ax = bx + 8 + (tx - bx - 8) * p;
          arrow(ctx, ax, cy, 0);
          fx.streak(ctx, ax - 44, cy, ax - 6, cy, 0, 5, '#ffe6b0', 0.5);
        }
        var hit = fx.clamp01((t - 0.5) / 0.32);
        if (hit > 0 && hit < 1) {
          var k = 1 - hit;
          fx.glow(ctx, tx, ty, 24 * k + 4, '#ffe6b0', 0.8 * k);
          fx.ring(ctx, tx, ty, 4 + 28 * fx.ease.outQuint(hit), 2 * k, '#ffe6b0', 0.65 * k);
          for (var i = 0; i < splinters.length; i++) {
            var s = splinters[i], age = fx.clamp01((t - 0.52) / s.l);
            if (age <= 0 || age >= 1) continue;
            var d = s.v * age;
            fx.spark(ctx, tx + Math.cos(s.a) * d, ty + Math.sin(s.a) * d,
              tx + Math.cos(s.a) * (d + 4), ty + Math.sin(s.a) * (d + 4), 1, '#e8d0a0', (1 - age) * k);
          }
        }
        void time;
      }
    };
  });
})();
