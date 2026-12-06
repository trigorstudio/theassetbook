(function () {
  'use strict';
  window.EffectLab.register('barrier', function (w, h, fx) {
    var rnd = fx.rng(8415);
    var runes = [];
    for (var i = 0; i < 12; i++) runes.push({ a: -Math.PI + (i / 11) * Math.PI, r: 0.7 + rnd() * 0.25, ph: rnd() * 6.283 });
    var cx = w * 0.5, cy = h * 0.6;
    return {
      draw: function (ctx, t, time) {
        var p = fx.ease.outCubic(fx.clamp01(t / 0.5));
        var fade = Math.min(1, (1.5 - t) * 4);
        var R = 46 + 12 * p;
        ctx.beginPath();
        ctx.arc(cx, cy, R, Math.PI, 0);
        ctx.lineTo(cx - R, cy);
        ctx.closePath();
        var g = ctx.createLinearGradient(cx, cy - R, cx, cy);
        g.addColorStop(0, fx.rgba('#8fd6ff', 0.22 * fade));
        g.addColorStop(1, fx.rgba('#8fd6ff', 0.04 * fade));
        ctx.fillStyle = g;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy, R, Math.PI, 0);
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = fx.rgba('#c8ecff', 0.65 * fade);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, R * 0.82, Math.PI, 0);
        ctx.lineWidth = 1;
        ctx.strokeStyle = fx.rgba('#e6ffe0', 0.35 * fade);
        ctx.stroke();
        for (var i = 0; i < runes.length; i++) {
          var r = runes[i];
          var a = r.a + Math.sin(time * 0.8 + r.ph) * 0.04;
          var x = cx + Math.cos(a) * R * r.r;
          var y = cy + Math.sin(a) * R * r.r;
          fx.glow(ctx, x, y, 3.4, i % 3 ? '#8fd6ff' : '#e6ffe0', 0.55 * fade);
          fx.spark(ctx, x - 2, y - 2, x + 2, y + 2, 0.8, '#dff4ff', 0.5 * fade);
        }
        fx.glow(ctx, cx, cy - 6, 26, '#8fd6ff', 0.12 * fade);
      }
    };
  });
})();
