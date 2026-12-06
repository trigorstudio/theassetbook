(function () {
  'use strict';
  window.EffectLab.register('tornado', function (w, h, fx) {
    var rnd = fx.rng(7707);
    var motes = [];
    for (var i = 0; i < 90; i++) motes.push({ k: rnd(), ang: rnd() * 6.283, sp: 2.4 + rnd() * 3.4, r: 0.4 + rnd() * 0.6, w: 0.6 + rnd() * 1.1 });
    return {
      draw: function (ctx, t, time) {
        var cx = w * 0.5, base = h * 0.82, hgt = h * 0.62;
        var fade = Math.min(1, t * 5) * Math.min(1, (1.8 - t) * 4);
        fx.glow(ctx, cx, base - 10, 58, '#9fc9dd', 0.2 * fade);
        ctx.beginPath();
        ctx.moveTo(cx - 9, base);
        ctx.quadraticCurveTo(cx - 52, base - hgt * 0.55, cx - 26, base - hgt);
        ctx.lineTo(cx + 26, base - hgt);
        ctx.quadraticCurveTo(cx + 52, base - hgt * 0.55, cx + 9, base);
        ctx.closePath();
        ctx.fillStyle = fx.rgba('#9fc9dd', 0.1 * fade);
        ctx.fill();
        for (var i = 0; i < motes.length; i++) {
          var m = motes[i], k = (m.k + t * 0.12) % 1;
          var rad = 7 + (1 - k) * (1 - k) * 62 * (0.55 + 0.45 * k);
          var ang = m.ang + time * m.sp + k * 9;
          var x = cx + Math.cos(ang) * rad;
          var y = base - k * hgt + Math.sin(ang * 1.7) * 3;
          var len = 4 + 7 * (1 - k) * m.w;
          fx.spark(ctx, x, y, x + Math.cos(ang + 1.35) * len, y + Math.sin(ang + 1.35) * len * 0.6,
            m.w, i % 6 ? '#b9d8e6' : '#eafcff', (0.28 + 0.5 * (1 - k)) * fade);
        }
        for (var j = 0; j < 6; j++) {
          var f = j / 5;
          fx.ring(ctx, cx, base - f * hgt, 8 + (1 - f) * 54, 0.8, '#d5eef7', (0.05 + 0.08 * (1 - f)) * fade);
        }
      }
    };
  });
})();
