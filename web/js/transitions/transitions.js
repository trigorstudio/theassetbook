/* ASSET BOOK · screen transitions
   Pure Canvas 2D transition renderers. Every draw function is a pure function
   of normalized time t (0→1): the screen is fully covered at t = 0.5. */
(function (global) {
  'use strict';

  var TYPES = [];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(v) { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }
  function hash(x, y, salt) {
    var n = (x * 374761393 + y * 668265263 + (salt || 0) * 1442695041) | 0;
    n = (n ^ (n >>> 13)) | 0;
    n = Math.imul(n, 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }
  function color(opts) { return (opts && opts.color) || '#050508'; }
  function pixel(opts) { return clamp(Math.round((opts && opts.pixel) || 10), 4, 48); }

  function fillSwoosh(ctx, w, h, t, opts, axis, dir) {
    var entering = t < 0.5;
    var p = entering ? ease(t * 2) : ease((t - 0.5) * 2);
    var span = axis === 'x' ? w : h;
    var edge = span * 0.22 + 18;
    var pos = -edge + (span + edge * 2) * p;
    var slant = axis === 'x' ? h * 0.24 : w * 0.18;

    ctx.save();
    ctx.fillStyle = color(opts);
    ctx.beginPath();
    if (axis === 'x') {
      if (dir > 0) {
        if (entering) {
          ctx.moveTo(-4, -4);
          ctx.lineTo(pos, -4);
          ctx.lineTo(pos - slant, h + 4);
          ctx.lineTo(-4, h + 4);
        } else {
          ctx.moveTo(pos - slant, -4);
          ctx.lineTo(w + 4, -4);
          ctx.lineTo(w + 4, h + 4);
          ctx.lineTo(pos, h + 4);
        }
      } else {
        var xr = w - pos;
        if (entering) {
          ctx.moveTo(w + 4, -4);
          ctx.lineTo(xr, -4);
          ctx.lineTo(xr + slant, h + 4);
          ctx.lineTo(w + 4, h + 4);
        } else {
          ctx.moveTo(xr + slant, -4);
          ctx.lineTo(-4, -4);
          ctx.lineTo(-4, h + 4);
          ctx.lineTo(xr, h + 4);
        }
      }
    } else {
      if (dir > 0) {
        if (entering) {
          ctx.moveTo(-4, -4);
          ctx.lineTo(w + 4, -4);
          ctx.lineTo(w + 4, pos);
          ctx.lineTo(-4, pos - slant);
        } else {
          ctx.moveTo(-4, pos - slant);
          ctx.lineTo(w + 4, pos);
          ctx.lineTo(w + 4, h + 4);
          ctx.lineTo(-4, h + 4);
        }
      } else {
        var yb = h - pos;
        if (entering) {
          ctx.moveTo(-4, h + 4);
          ctx.lineTo(w + 4, h + 4);
          ctx.lineTo(w + 4, yb);
          ctx.lineTo(-4, yb + slant);
        } else {
          ctx.moveTo(-4, yb + slant);
          ctx.lineTo(w + 4, yb);
          ctx.lineTo(w + 4, -4);
          ctx.lineTo(-4, -4);
        }
      }
    }
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.32;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, span * 0.006);
    ctx.beginPath();
    if (axis === 'x') {
      var xedge = dir > 0 ? pos : w - pos;
      var off = dir > 0 ? slant : -slant;
      ctx.moveTo(xedge, -4);
      ctx.lineTo(xedge - off, h + 4);
    } else {
      var yedge = dir > 0 ? pos : h - pos;
      var yoff = dir > 0 ? slant : -slant;
      ctx.moveTo(-4, yedge - yoff);
      ctx.lineTo(w + 4, yedge);
    }
    ctx.stroke();
    ctx.restore();
  }

  function patternCells(ctx, w, h, t, opts, orderFn, salt) {
    if (t <= 0 || t >= 1) return;
    var size = pixel(opts);
    var nx = Math.ceil(w / size);
    var ny = Math.ceil(h / size);
    var entering = t < 0.5;
    var p = entering ? ease(t * 2) : ease((t - 0.5) * 2);
    if (p <= 0 && t !== 0.5) return;
    ctx.save();
    ctx.fillStyle = color(opts);
    for (var y = 0; y < ny; y++) {
      for (var x = 0; x < nx; x++) {
        var order = clamp(orderFn(x, y, nx, ny), 0, 1);
        var on = entering ? order <= p : order >= p;
        if (on) ctx.fillRect(x * size, y * size, size + 0.5, size + 0.5);
      }
    }
    ctx.restore();
  }

  function register(def) {
    def.file = 'js/transitions/transitions.js';
    TYPES.push(def);
  }

  function swoosh(id, name, axis, dir, tags) {
    register({
      id: id,
      name: name,
      kind: 'swoosh',
      badge: 'SWOOSH',
      description: 'A sharp black screen wipe with a slanted leading edge, made for fast scene changes.',
      tags: tags,
      render: function (ctx, w, h, t, opts) { fillSwoosh(ctx, w, h, t, opts, axis, dir); }
    });
  }

  swoosh('swoosh-left-right', 'Swoosh Left → Right', 'x', 1, ['wipe', 'black', 'horizontal', 'left-right']);
  swoosh('swoosh-right-left', 'Swoosh Right → Left', 'x', -1, ['wipe', 'black', 'horizontal', 'right-left']);
  swoosh('swoosh-top-bottom', 'Swoosh Top → Bottom', 'y', 1, ['wipe', 'black', 'vertical', 'top-bottom']);
  swoosh('swoosh-bottom-top', 'Swoosh Bottom → Top', 'y', -1, ['wipe', 'black', 'vertical', 'bottom-top']);

  function pixelType(id, name, tags, description, orderFn, salt) {
    register({
      id: id,
      name: name,
      kind: 'pixel',
      badge: 'PIXEL',
      description: description,
      tags: tags,
      render: function (ctx, w, h, t, opts) { patternCells(ctx, w, h, t, opts, orderFn, salt || 0); }
    });
  }

  pixelType('pixel-dissolve', 'Pixel Dissolve', ['pixel', 'dissolve', 'noise'], 'Cells vanish in a deterministic noise order, like a retro screen dissolve.', function (x, y) {
    return hash(x, y, 11);
  }, 11);

  pixelType('pixel-checkerboard', 'Checkerboard', ['pixel', 'checker', 'arcade'], 'Alternating checkerboard cells close in two crisp arcade waves.', function (x, y, nx, ny) {
    var parity = (x + y) % 2;
    return parity ? 0.62 + hash(x, y, 21) * 0.24 : 0.12 + hash(x, y, 22) * 0.24;
  }, 21);

  pixelType('pixel-diamonds', 'Diamond Wipe', ['pixel', 'diamond', 'center'], 'Diamond rings expand from the centre, then open again in the same order.', function (x, y, nx, ny) {
    var cx = (nx - 1) / 2;
    var cy = (ny - 1) / 2;
    return (Math.abs(x - cx) + Math.abs(y - cy)) / Math.max(1, cx + cy);
  });

  pixelType('pixel-spiral', 'Spiral Sweep', ['pixel', 'spiral', 'radial'], 'A pixelated spiral winds around the screen before unwinding into the next scene.', function (x, y, nx, ny) {
    var cx = (nx - 1) / 2;
    var cy = (ny - 1) / 2;
    var dx = x - cx;
    var dy = y - cy;
    var radius = Math.sqrt(dx * dx + dy * dy) / Math.max(1, Math.sqrt(cx * cx + cy * cy));
    var angle = (Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2);
    return (angle * 0.68 + radius * 0.32 + hash(x, y, 31) * 0.025) % 1;
  }, 31);

  pixelType('pixel-blinds', 'Venetian Blinds', ['pixel', 'blinds', 'columns'], 'Vertical pixel slats close like blinds, then reopen on the destination screen.', function (x, y, nx) {
    var slat = Math.floor(x / 2);
    return (slat % Math.max(1, Math.ceil(nx / 2))) / Math.max(1, Math.ceil(nx / 2) - 1) * 0.72 + hash(x, y, 41) * 0.08;
  }, 41);

  pixelType('pixel-iris', 'Pixel Iris', ['pixel', 'iris', 'circle'], 'A blocky circular iris closes from the edges toward the middle of the stage.', function (x, y, nx, ny) {
    var cx = (nx - 1) / 2;
    var cy = (ny - 1) / 2;
    var d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
    return 1 - d / Math.max(1, Math.sqrt(cx * cx + cy * cy));
  });

  pixelType('pixel-stripes', 'Horizontal Stripes', ['pixel', 'stripes', 'scanline'], 'Horizontal scanline stripes sweep downward with slight analog jitter.', function (x, y, nx, ny) {
    return y / Math.max(1, ny - 1) * 0.82 + hash(x, y, 51) * 0.12;
  }, 51);

  pixelType('pixel-diagonal', 'Diagonal Sweep', ['pixel', 'diagonal', 'wipe'], 'A blocky diagonal front crosses the frame from corner to corner.', function (x, y, nx, ny) {
    return (x / Math.max(1, nx - 1) + y / Math.max(1, ny - 1)) / 2;
  });

  pixelType('pixel-curtains', 'Curtains', ['pixel', 'curtain', 'theatre'], 'Two pixel curtains close from both sides like a theatre stage.', function (x, y, nx) {
    var half = Math.max(1, (nx - 1) / 2);
    return 1 - Math.abs(x - half) / half;
  });

  pixelType('pixel-cascade', 'Pixel Cascade', ['pixel', 'rain', 'cascade'], 'Columns of pixels fall in a staggered cascade, like digital rain covering the screen.', function (x, y, nx, ny) {
    return clamp(y / Math.max(1, ny - 1) * 0.68 + hash(x, 0, 61) * 0.32, 0, 1);
  }, 61);

  function byId(id) {
    for (var i = 0; i < TYPES.length; i++) if (TYPES[i].id === id) return TYPES[i];
    return null;
  }

  function render(id, ctx, w, h, t, opts) {
    var type = typeof id === 'string' ? byId(id) : id;
    if (!type) return;
    ctx.save();
    type.render(ctx, w, h, clamp(t, 0, 1), opts || {});
    ctx.restore();
  }

  global.TransitionLab = {
    types: TYPES,
    byId: byId,
    render: render
  };
})(typeof window !== 'undefined' ? window : this);
