/* ASSET BOOK · screen transitions
   Pure Canvas 2D transition renderers. Every draw function is a pure function
   of normalized time t (0→1). Wipes cover the midpoint; composite types render both scenes. */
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

  function drawShapeCell(ctx, shape, x, y, size, scale) {
    var cx = x + size / 2;
    var cy = y + size / 2;
    var s = size * scale;
    ctx.beginPath();
    if (shape === 'circle') {
      ctx.arc(cx, cy, s * 0.52, 0, Math.PI * 2);
    } else if (shape === 'diamond') {
      ctx.moveTo(cx, cy - s * 0.62);
      ctx.lineTo(cx + s * 0.62, cy);
      ctx.lineTo(cx, cy + s * 0.62);
      ctx.lineTo(cx - s * 0.62, cy);
      ctx.closePath();
    } else if (shape === 'triangle') {
      ctx.moveTo(cx, cy - s * 0.62);
      ctx.lineTo(cx + s * 0.58, cy + s * 0.48);
      ctx.lineTo(cx - s * 0.58, cy + s * 0.48);
      ctx.closePath();
    } else {
      ctx.rect(cx - s * 0.55, cy - s * 0.55, s * 1.1, s * 1.1);
    }
    ctx.fill();
  }

  function patternShapes(ctx, w, h, t, opts, shape, orderFn, salt) {
    if (t <= 0 || t >= 1) return;
    var size = pixel(opts);
    var nx = Math.ceil(w / size);
    var ny = Math.ceil(h / size);
    var entering = t < 0.5;
    var p = entering ? ease(t * 2) : ease((t - 0.5) * 2);
    ctx.save();
    ctx.fillStyle = color(opts);
    if ((entering && p > 0.965) || (!entering && p < 0.035)) {
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      return;
    }
    for (var y = 0; y < ny; y++) {
      for (var x = 0; x < nx; x++) {
        var order = clamp(orderFn(x, y, nx, ny), 0, 1);
        var local;
        if (entering) local = clamp((p - order * 0.72) / 0.28, 0, 1);
        else local = 1 - clamp((p - order * 0.72) / 0.28, 0, 1);
        if (local > 0) drawShapeCell(ctx, shape, x * size, y * size, size, 0.15 + local * 0.85);
      }
    }
    ctx.restore();
  }

  function shapeType(id, name, shape, tags, description, orderFn, salt) {
    register({
      id: id,
      name: name,
      kind: 'shape',
      badge: 'SHAPE',
      description: description,
      tags: tags,
      render: function (ctx, w, h, t, opts) { patternShapes(ctx, w, h, t, opts, shape, orderFn, salt || 0); }
    });
  }

  shapeType('shape-circles', 'Circle Mosaic', 'circle', ['shape', 'circle', 'pixel'], 'A mosaic of round pixel cells bubbles over the screen, then pops back open.', function (x, y, nx, ny) {
    var cx = (nx - 1) / 2;
    var cy = (ny - 1) / 2;
    var d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) / Math.max(1, Math.sqrt(cx * cx + cy * cy));
    return clamp(d * 0.78 + hash(x, y, 71) * 0.2, 0, 1);
  }, 71);

  shapeType('shape-diamonds', 'Diamond Mosaic', 'diamond', ['shape', 'diamond', 'pixel'], 'Diamond-shaped pixels sparkle outward in a sharp geometric mosaic.', function (x, y, nx, ny) {
    var cx = (nx - 1) / 2;
    var cy = (ny - 1) / 2;
    return clamp((Math.abs(x - cx) + Math.abs(y - cy)) / Math.max(1, cx + cy) * 0.72 + hash(x, y, 81) * 0.22, 0, 1);
  }, 81);

  shapeType('shape-squares', 'Square Mosaic', 'square', ['shape', 'square', 'pixel'], 'Chunky square cells slam into place in a staggered checker rhythm.', function (x, y, nx, ny) {
    var parity = (x + y) % 2;
    return clamp((parity ? 0.42 : 0.08) + x / Math.max(1, nx - 1) * 0.24 + hash(x, y, 91) * 0.18, 0, 1);
  }, 91);

  shapeType('shape-triangles', 'Triangle Mosaic', 'triangle', ['shape', 'triangle', 'pixel'], 'Triangular pixels spear across the screen in diagonal rows.', function (x, y, nx, ny) {
    return clamp((x / Math.max(1, nx - 1) + y / Math.max(1, ny - 1)) * 0.36 + hash(x, y, 101) * 0.22, 0, 1);
  }, 101);

  var scratchA = null;
  var scratchB = null;
  function scratch(width, height, second) {
    if (!scratchA && typeof document !== 'undefined') {
      scratchA = document.createElement('canvas');
      scratchB = document.createElement('canvas');
    }
    var cv = second ? scratchB : scratchA;
    if (!cv) return null;
    if (cv.width !== width || cv.height !== height) {
      cv.width = width;
      cv.height = height;
    }
    return cv;
  }

  function snapshot(ctx, w, h) {
    var cv = scratch(w, h, false);
    if (!cv) return null;
    var g = cv.getContext('2d');
    g.clearRect(0, 0, w, h);
    g.drawImage(ctx.canvas, 0, 0, w, h);
    return cv;
  }

  function blurScene(ctx, w, h, t, opts) {
    if (t <= 0 || t >= 1) return;
    var amount = Math.sin(Math.PI * clamp(t, 0, 1));
    var copy = snapshot(ctx, w, h);
    if (!copy) return;
    var radius = Math.max(1, Math.round(amount * Math.max(w, h) * 0.035));
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    if ('filter' in ctx) {
      ctx.filter = 'blur(' + radius + 'px)';
      ctx.drawImage(copy, 0, 0);
      ctx.filter = 'none';
    } else {
      ctx.globalAlpha = 0.22;
      for (var i = 0; i < 8; i++) {
        var a = i / 8 * Math.PI * 2;
        ctx.drawImage(copy, Math.cos(a) * radius, Math.sin(a) * radius);
      }
      ctx.globalAlpha = 0.35;
      ctx.drawImage(copy, 0, 0);
    }
    ctx.globalAlpha = amount;
    ctx.fillStyle = color(opts);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function pixelateScene(ctx, w, h, t, opts) {
    if (t <= 0 || t >= 1) return;
    var amount = Math.sin(Math.PI * clamp(t, 0, 1));
    var copy = snapshot(ctx, w, h);
    if (!copy) return;
    var factor = Math.max(1, Math.round(1 + amount * 30));
    var small = scratch(Math.max(1, Math.ceil(w / factor)), Math.max(1, Math.ceil(h / factor)), true);
    var sg = small.getContext('2d');
    sg.imageSmoothingEnabled = false;
    sg.clearRect(0, 0, small.width, small.height);
    sg.drawImage(copy, 0, 0, small.width, small.height);
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, small.width, small.height, 0, 0, w, h);
    ctx.globalAlpha = amount;
    ctx.fillStyle = color(opts);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function spinWipe(ctx, w, h, t, opts) {
    if (t <= 0 || t >= 1) return;
    var entering = t < 0.5;
    var p = entering ? ease(t * 2) : ease((t - 0.5) * 2);
    var cover = entering ? p : 1 - p;
    if (cover <= 0) return;
    var cx = w / 2;
    var cy = h / 2;
    var radius = Math.sqrt(cx * cx + cy * cy) + 10;
    ctx.save();
    ctx.fillStyle = color(opts);
    if (cover > 0.985) {
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      return;
    }

    var blades = 7;
    var rings = 18;
    var bladeArc = Math.PI * 2 / blades;
    var rotation = t * Math.PI * 2.6;
    var twist = bladeArc * 1.15;
    ctx.beginPath();
    for (var b = 0; b < blades; b++) {
      var base = rotation + b * bladeArc;
      for (var side = -1; side <= 1; side += 2) {
        for (var j = side < 0 ? 0 : rings; side < 0 ? j <= rings : j >= 0; j += side < 0 ? 1 : -1) {
          var q = j / rings;
          var r = radius * q;
          var width = bladeArc * cover * (1 + q * 0.22) * 1.015;
          var angle = base + q * twist + side * width / 2;
          var x = cx + Math.cos(angle) * r;
          var y = cy + Math.sin(angle) * r;
          if (side < 0 && j === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        if (side < 0) {
          var endQ = 1;
          var endWidth = bladeArc * cover * (1 + endQ * 0.22) * 1.015;
          var endCenter = base + endQ * twist;
          ctx.arc(cx, cy, radius, endCenter - endWidth / 2, endCenter + endWidth / 2);
        }
      }
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }

  function glitchSlices(ctx, w, h, t, opts) {
    if (t <= 0 || t >= 1) return;
    var amount = Math.sin(Math.PI * clamp(t, 0, 1));
    var copy = snapshot(ctx, w, h);
    if (!copy) return;
    var slices = 26;
    var sliceH = Math.ceil(h / slices);
    var maxShift = w * 0.18 * amount;
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color(opts);
    ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < slices; i++) {
      var y = i * sliceH;
      var shift = (hash(i, 0, 121) - 0.5) * 2 * maxShift + Math.sin(t * 18 + i) * amount * 5;
      ctx.drawImage(copy, 0, y, w, sliceH, shift, y, w, sliceH);
      if (hash(i, 4, 122) < amount * 0.35) {
        ctx.globalAlpha = 0.72;
        ctx.fillRect(0, y, w, Math.max(1, sliceH * 0.45));
        ctx.globalAlpha = 1;
      }
    }
    ctx.globalAlpha = amount;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function fxType(id, name, tags, description, render) {
    register({
      id: id,
      name: name,
      kind: 'fx',
      badge: 'FX',
      description: description,
      tags: tags,
      render: render
    });
  }

  fxType('fx-blur-out-in', 'Blur Out / In', ['blur', 'focus', 'scene'], 'The outgoing image sinks out of focus, then the destination sharpens back into view.', blurScene);
  fxType('fx-pixelate', 'Pixelate / Depixelate', ['pixelate', 'mosaic', 'scene'], 'The whole screen collapses into huge pixels before resolving into the next scene.', pixelateScene);
  fxType('fx-spin-wipe', 'Spinning Pinwheel', ['spin', 'pinwheel', 'rotation'], 'A rotating black pinwheel spins across the frame like a fast camera whip.', spinWipe);
  fxType('fx-glitch-slices', 'Glitch Slices', ['glitch', 'slices', 'digital'], 'Horizontal image slices shear apart with digital noise before snapping to the next screen.', glitchSlices);

  function fadeType(id, name, badge, tags, description, render, composite) {
    register({
      id: id,
      name: name,
      kind: 'fade',
      badge: badge,
      tags: tags,
      description: description,
      render: render,
      composite: !!composite
    });
  }

  function fadeThrough(fill) {
    return function (ctx, w, h, t) {
      ctx.globalAlpha *= ease(1 - Math.abs(t * 2 - 1));
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, w, h);
    };
  }

  function crossfade(ctx, w, h, t, opts) {
    if (typeof opts.from !== 'function' || typeof opts.to !== 'function') return;
    if (t >= 1) { opts.to(ctx, w, h); return; }
    ctx.save();
    opts.from(ctx, w, h);
    ctx.restore();
    if (t <= 0) return;
    var layer = scratch(w, h, false);
    if (!layer) return;
    var g = layer.getContext('2d');
    g.clearRect(0, 0, w, h);
    g.save();
    opts.to(g, w, h);
    g.restore();
    ctx.globalAlpha *= t;
    ctx.drawImage(layer, 0, 0);
  }

  function slidePush(ctx, w, h, t, opts) {
    if (typeof opts.from !== 'function' || typeof opts.to !== 'function') return;
    var offset = Math.round(w * ease(t));
    if (offset < w) {
      ctx.save();
      ctx.translate(-offset, 0);
      opts.from(ctx, w, h);
      ctx.restore();
    }
    if (offset > 0) {
      ctx.save();
      ctx.translate(w - offset, 0);
      opts.to(ctx, w, h);
      ctx.restore();
    }
  }

  fadeType('fade-black', 'Fade Black', 'FADE', ['fade', 'black', 'scene'], 'Fade to black, swap scenes at full cover, then fade back in.', fadeThrough('#000000'));
  fadeType('fade-white', 'Fade White', 'FADE', ['fade', 'white', 'scene'], 'Fade gently through solid white before revealing the destination scene.', fadeThrough('#ffffff'));
  fadeType('crossfade', 'Crossfade', 'BLEND', ['fade', 'blend', 'scene'], 'Blend both scenes directly with a linear opacity ramp, without an intervening solid colour.', crossfade, true);
  fadeType('slide-push', 'Slide Push', 'PUSH', ['slide', 'push', 'scene'], 'The new scene enters from the right and pushes the previous scene out to the left.', slidePush, true);
  fadeType('ui-crossfade', 'UI Crossfade', 'UI', ['fade', 'interface', 'reduced motion'], 'Flash-free interface transition: ease between panels without moving them. For reduced motion, skip the animation and show the new panel immediately.', function (ctx, w, h, t, opts) {
    crossfade(ctx, w, h, opts.reducedMotion ? 1 : ease(t), opts);
  }, true);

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
