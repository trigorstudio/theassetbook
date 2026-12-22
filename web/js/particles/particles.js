/* ASSET BOOK · ParticleLab
   Dependency-free Canvas 2D particle engine, designed as data-first JSON for games and AI agents.

   Units are normalized so a preset scales with the canvas:
   - origin.x / origin.y: 0..1 of canvas width / height
   - radius, size, speed, gravity: fractions of min(canvas.width, canvas.height)

   Basic use:
     const emitter = ParticleLab.create(ParticleLab.preset('explosion').config);
     emitter.update(dt, canvas.width, canvas.height);
     emitter.draw(ctx, canvas.width, canvas.height);
*/
(function (global) {
  'use strict';

  var TAU = Math.PI * 2;
  var EFFECT_SCALE = 1.7;
  var DEG = Math.PI / 180;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b, rng) { return lerp(a, b, rng()); }
  function range(v, fallback) {
    if (Array.isArray(v)) return v;
    if (typeof v === 'number') return [v, v];
    return fallback;
  }
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function merge(base, extra) {
    var out = clone(base || {});
    Object.keys(extra || {}).forEach(function (key) {
      if (isObj(out[key]) && isObj(extra[key])) out[key] = merge(out[key], extra[key]);
      else out[key] = clone(extra[key]);
    });
    return out;
  }
  function mulberry(seed) {
    var a = seed >>> 0;
    return function () {
      a += 0x6D2B79F5;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function smooth(t) { return t * t * (3 - 2 * t); }

  var CURVES = {
    constant: function () { return 1; },
    linear: function (t) { return 1 - t; },
    easeIn: function (t) { return t * t; },
    easeOut: function (t) { var u = 1 - t; return u * u; },
    easeInOut: function (t) { return Math.sin(t * Math.PI); },
    fadeIn: function (t) { return smooth(t); },
    fadeOut: function (t) { return 1 - smooth(t); },
    fadeInOut: function (t) { return t < 0.5 ? smooth(t * 2) : smooth((1 - t) * 2); },
    shrink: function (t) { return 1 - t * 0.85; },
    grow: function (t) { return 0.25 + t * 0.95; },
    pop: function (t) {
      if (t < 0.18) return 0.25 + (t / 0.18) * 0.95;
      return 1.2 - ((t - 0.18) / 0.82) * 0.9;
    },
    pulse: function (t) { return 0.72 + Math.sin(t * Math.PI) * 0.36; },
    implode: function (t) { return 0.35 + (1 - t) * 1.2; }
  };

  function curve(name, t) {
    var fn = CURVES[name] || CURVES.constant;
    return fn(clamp(t, 0, 1));
  }

  function hexToRgb(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || '#ffffff');
    var n = m ? parseInt(m[1], 16) : 0xffffff;
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgbToHex(c) {
    function h(v) { return clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'); }
    return '#' + h(c.r) + h(c.g) + h(c.b);
  }
  function mixColor(a, b, t) {
    var ca = hexToRgb(a);
    var cb = hexToRgb(b);
    return rgbToHex({ r: lerp(ca.r, cb.r, t), g: lerp(ca.g, cb.g, t), b: lerp(ca.b, cb.b, t) });
  }

  function canvasSprite(size, draw) {
    var c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    var ctx = c.getContext('2d');
    draw(ctx, size);
    return c;
  }

  function softDraw(ctx, s) {
    var g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.9, 'rgba(255,255,255,1)');
    g.addColorStop(0.98, 'rgba(255,255,255,.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }

  function dotDraw(ctx, s) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.34, 0, TAU);
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.18, 0, TAU);
    ctx.fill();
  }

  function smokeDraw(ctx, s) {
    [[0.48, 0.52, 0.48], [0.35, 0.56, 0.34], [0.62, 0.45, 0.35], [0.53, 0.35, 0.28]].forEach(function (b) {
      var x = b[0] * s;
      var y = b[1] * s;
      var r = b[2] * s;
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,.92)');
      g.addColorStop(0.82, 'rgba(255,255,255,.92)');
      g.addColorStop(0.96, 'rgba(255,255,255,.35)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    });
  }

  function dropDraw(ctx, s) {
    var g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, 'rgba(255,255,255,.96)');
    g.addColorStop(1, 'rgba(255,255,255,.2)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.05);
    ctx.bezierCurveTo(s * 0.66, s * 0.34, s * 0.82, s * 0.52, s * 0.5, s * 0.92);
    ctx.bezierCurveTo(s * 0.18, s * 0.52, s * 0.34, s * 0.34, s * 0.5, s * 0.05);
    ctx.fill();
  }

  function snowDraw(ctx, s) {
    ctx.strokeStyle = '#fff';
    ctx.lineCap = 'round';
    ctx.lineWidth = s * 0.07;
    ctx.translate(s / 2, s / 2);
    for (var i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -s * 0.4);
      ctx.moveTo(0, -s * 0.22);
      ctx.lineTo(-s * 0.11, -s * 0.32);
      ctx.moveTo(0, -s * 0.22);
      ctx.lineTo(s * 0.11, -s * 0.32);
      ctx.stroke();
    }
  }

  function sparkDraw(ctx, s) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(s * 0.5, 0);
    ctx.lineTo(s * 0.6, s * 0.4);
    ctx.lineTo(s, s * 0.5);
    ctx.lineTo(s * 0.6, s * 0.6);
    ctx.lineTo(s * 0.5, s);
    ctx.lineTo(s * 0.4, s * 0.6);
    ctx.lineTo(0, s * 0.5);
    ctx.lineTo(s * 0.4, s * 0.4);
    ctx.closePath();
    ctx.fill();
  }

  function flameDraw(ctx, s) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.03);
    ctx.bezierCurveTo(s * 0.78, s * 0.34, s * 0.82, s * 0.62, s * 0.52, s * 0.94);
    ctx.bezierCurveTo(s * 0.28, s * 0.74, s * 0.18, s * 0.53, s * 0.35, s * 0.3);
    ctx.bezierCurveTo(s * 0.42, s * 0.43, s * 0.44, s * 0.22, s * 0.5, s * 0.03);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-atop';
    var g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, 'rgba(255,255,255,.2)');
    g.addColorStop(1, 'rgba(255,255,255,.95)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }

  function magicDraw(ctx, s) {
    softDraw(ctx, s);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.05);
    ctx.quadraticCurveTo(s * 0.56, s * 0.42, s * 0.95, s * 0.5);
    ctx.quadraticCurveTo(s * 0.56, s * 0.58, s * 0.5, s * 0.95);
    ctx.quadraticCurveTo(s * 0.44, s * 0.58, s * 0.05, s * 0.5);
    ctx.quadraticCurveTo(s * 0.44, s * 0.42, s * 0.5, s * 0.05);
    ctx.fill();
  }

  function leafDraw(ctx, s) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.04);
    ctx.bezierCurveTo(s * 0.88, s * 0.22, s * 0.84, s * 0.73, s * 0.5, s * 0.96);
    ctx.bezierCurveTo(s * 0.16, s * 0.73, s * 0.12, s * 0.22, s * 0.5, s * 0.04);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.32)';
    ctx.lineWidth = s * 0.035;
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.12);
    ctx.lineTo(s * 0.5, s * 0.86);
    ctx.stroke();
  }

  function shardDraw(ctx, s) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.03);
    ctx.lineTo(s * 0.82, s * 0.5);
    ctx.lineTo(s * 0.52, s * 0.97);
    ctx.lineTo(s * 0.2, s * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.03);
    ctx.lineTo(s * 0.52, s * 0.97);
    ctx.lineTo(s * 0.38, s * 0.53);
    ctx.closePath();
    ctx.fill();
  }

  function bubbleDraw(ctx, s) {
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = s * 0.07;
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.34, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath();
    ctx.arc(s * 0.38, s * 0.34, s * 0.07, 0, TAU);
    ctx.fill();
  }

  function streakDraw(ctx, s) {
    var g = ctx.createLinearGradient(0, 0, s, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, s * 0.42, s, s * 0.16);
    softDraw(ctx, s);
  }

  var SPRITES = {
    soft: { label: 'Soft round', canvas: null, draw: softDraw },
    dot: { label: 'Hard dot', canvas: null, draw: dotDraw },
    smoke: { label: 'Smoke puff', canvas: null, draw: smokeDraw },
    drop: { label: 'Water drop', canvas: null, draw: dropDraw },
    snow: { label: 'Snowflake', canvas: null, draw: snowDraw },
    spark: { label: 'Spark star', canvas: null, draw: sparkDraw },
    flame: { label: 'Flame', canvas: null, draw: flameDraw },
    magic: { label: 'Magic glint', canvas: null, draw: magicDraw },
    leaf: { label: 'Leaf', canvas: null, draw: leafDraw },
    shard: { label: 'Shard', canvas: null, draw: shardDraw },
    bubble: { label: 'Bubble', canvas: null, draw: bubbleDraw },
    streak: { label: 'Streak', canvas: null, draw: streakDraw }
  };
  var tintCache = {};

  function sprite(name) {
    var entry = SPRITES[name] || SPRITES.soft;
    if (!entry.canvas) entry.canvas = canvasSprite(96, entry.draw);
    return entry.canvas;
  }

  function tinted(name, color) {
    var key = (name || 'soft') + ':' + color;
    if (tintCache[key]) return tintCache[key];
    var src = sprite(name);
    var c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    var ctx = c.getContext('2d');
    ctx.drawImage(src, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, c.width, c.height);
    if (Object.keys(tintCache).length > 240) tintCache = {};
    tintCache[key] = c;
    return c;
  }

  function normalizeConfig(cfg) {
    return merge({
      duration: 2,
      loop: true,
      maxParticles: 180,
      rate: 40,
      burst: 0,
      origin: { x: 0.5, y: 0.55 },
      shape: 'point',
      radius: 0.05,
      width: 1,
      height: 0.05,
      direction: 'outward',
      angle: -90,
      spread: 360,
      life: [0.8, 1.4],
      speed: [0.15, 0.3],
      size: [0.018, 0.034],
      rotation: [0, 360],
      spin: [-80, 80],
      gravity: { x: 0, y: 0 },
      drag: 0,
      turbulence: 0,
      swirl: 0,
      radial: 0,
      sprite: 'soft',
      colors: ['#ffffff', '#ffffff'],
      alpha: 1,
      alphaCurve: 'fadeOut',
      scaleCurve: 'shrink',
      speedCurve: 'constant',
      blend: 'lighter',
      orient: false,
      stretch: 1
    }, cfg || {});
  }

  function spawnPosition(cfg, w, h, rng) {
    var cx = cfg.origin.x * w;
    var cy = cfg.origin.y * h;
    var unit = Math.min(w, h);
    var r = cfg.radius * unit;
    var a = rng() * TAU;
    if (cfg.shape === 'circle') {
      var rr = Math.sqrt(rng()) * r;
      return { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr };
    }
    if (cfg.shape === 'ring') return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
    if (cfg.shape === 'box') {
      return {
        x: cx + (rng() - 0.5) * cfg.width * w,
        y: cy + (rng() - 0.5) * cfg.height * h
      };
    }
    if (cfg.shape === 'line') {
      var q = rng() - 0.5;
      return { x: cx + q * cfg.width * w, y: cy };
    }
    if (cfg.shape === 'top') return { x: rng() * w, y: -0.04 * h };
    if (cfg.shape === 'bottom') return { x: rng() * w, y: 1.04 * h };
    if (cfg.shape === 'screen') return { x: rng() * w, y: rng() * h };
    if (cfg.shape === 'funnel') {
      var q = rng();
      var yy = cy + (q - 0.5) * (cfg.height || 0.5) * h;
      var rr = r * (0.22 + q * 0.98);
      return { x: cx + Math.cos(a) * rr, y: yy };
    }
    return { x: cx, y: cy };
  }

  function directionVector(cfg, pos, center, rng) {
    var base;
    var dx = pos.x - center.x;
    var dy = pos.y - center.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    var spread = (rng() - 0.5) * (cfg.spread || 0) * DEG;
    if (cfg.direction === 'inward') base = d > 0.001 ? Math.atan2(center.y - pos.y, center.x - pos.x) : rng() * TAU;
    else if (cfg.direction === 'outward') base = d > 0.001 ? Math.atan2(dy, dx) : rng() * TAU;
    else if (cfg.direction === 'up') base = -Math.PI / 2;
    else if (cfg.direction === 'down') base = Math.PI / 2;
    else if (cfg.direction === 'left') base = Math.PI;
    else if (cfg.direction === 'right') base = 0;
    else if (cfg.direction === 'swirl') base = Math.atan2(dy, dx) + Math.PI / 2;
    else if (cfg.direction === 'random') base = rng() * TAU;
    else base = (cfg.angle || 0) * DEG;
    base += spread;
    return { x: Math.cos(base), y: Math.sin(base), angle: base };
  }

  function Emitter(config, opts) {
    opts = opts || {};
    this.config = normalizeConfig(config);
    this.seed = opts.seed || 1337;
    this.rng = mulberry(this.seed);
    this.particles = [];
    this.clock = 0;
    this.rateAcc = 0;
    this.burstArmed = true;
    this.playing = true;
    this.lastCycle = -1;
  }

  Emitter.prototype.setConfig = function (config) {
    this.config = normalizeConfig(config);
  };
  Emitter.prototype.reset = function (seed) {
    this.seed = seed || this.seed;
    this.rng = mulberry(this.seed);
    this.particles.length = 0;
    this.clock = 0;
    this.rateAcc = 0;
    this.burstArmed = true;
    this.lastCycle = -1;
  };
  Emitter.prototype.spawn = function (w, h) {
    var cfg = this.config;
    if (this.particles.length >= cfg.maxParticles) this.particles.shift();
    var center = { x: cfg.origin.x * w, y: cfg.origin.y * h };
    var pos = spawnPosition(cfg, w, h, this.rng);
    var unit = Math.min(w, h) * EFFECT_SCALE;
    var life = range(cfg.life, [1, 1]);
    var speed = range(cfg.speed, [0.2, 0.2]);
    var size = range(cfg.size, [0.02, 0.02]);
    var rot = range(cfg.rotation, [0, 0]);
    var spin = range(cfg.spin, [0, 0]);
    var dir = directionVector(cfg, pos, center, this.rng);
    var sp = rand(speed[0], speed[1], this.rng) * unit;
    this.particles.push({
      x: pos.x,
      y: pos.y,
      vx: dir.x * sp,
      vy: dir.y * sp,
      baseSpeed: sp,
      angle: dir.angle,
      age: 0,
      life: rand(life[0], life[1], this.rng),
      size: rand(size[0], size[1], this.rng) * unit,
      rot: rand(rot[0], rot[1], this.rng) * DEG,
      spin: rand(spin[0], spin[1], this.rng) * DEG,
      color: mixColor(cfg.colors[0], cfg.colors[1] || cfg.colors[0], this.rng()),
      noise: this.rng() * 1000
    });
  };
  Emitter.prototype.update = function (dt, w, h) {
    if (!this.playing) return;
    dt = clamp(dt || 0, 0, 0.08);
    var cfg = this.config;
    var duration = Math.max(0.05, cfg.duration || 1);
    var before = Math.floor(this.clock / duration);
    this.clock += dt;
    var after = Math.floor(this.clock / duration);
    var active = cfg.loop || this.clock <= duration;

    if (cfg.burst > 0 && (this.burstArmed || (cfg.loop && after !== before))) {
      for (var b = 0; b < cfg.burst; b++) this.spawn(w, h);
      this.burstArmed = false;
    }
    if (active && cfg.rate > 0) {
      this.rateAcc += cfg.rate * dt;
      while (this.rateAcc >= 1) {
        this.spawn(w, h);
        this.rateAcc -= 1;
      }
    }

    var unit = Math.min(w, h) * EFFECT_SCALE;
    var center = { x: cfg.origin.x * w, y: cfg.origin.y * h };
    for (var i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      var n = clamp(p.age / p.life, 0, 1);
      if (cfg.turbulence) {
        var tn = this.clock * 2.1 + p.noise;
        p.vx += Math.sin(tn * 1.7) * cfg.turbulence * unit * dt;
        p.vy += Math.cos(tn * 1.3) * cfg.turbulence * unit * dt;
      }
      if (cfg.swirl) {
        var dx = p.x - center.x;
        var dy = p.y - center.y;
        var dd = Math.max(8, Math.sqrt(dx * dx + dy * dy));
        p.vx += (-dy / dd) * cfg.swirl * unit * dt;
        p.vy += (dx / dd) * cfg.swirl * unit * dt;
      }
      if (cfg.radial) {
        var rx = p.x - center.x;
        var ry = p.y - center.y;
        var rd = Math.max(8, Math.sqrt(rx * rx + ry * ry));
        p.vx += (rx / rd) * cfg.radial * unit * dt;
        p.vy += (ry / rd) * cfg.radial * unit * dt;
      }
      p.vx += (cfg.gravity.x || 0) * unit * dt;
      p.vy += (cfg.gravity.y || 0) * unit * dt;
      if (cfg.drag) {
        var drag = Math.max(0, 1 - cfg.drag * dt);
        p.vx *= drag;
        p.vy *= drag;
      }
      var speedScale = curve(cfg.speedCurve, n);
      p.x += p.vx * speedScale * dt;
      p.y += p.vy * speedScale * dt;
      p.rot += p.spin * dt;
    }
  };
  Emitter.prototype.draw = function (ctx, w, h) {
    var cfg = this.config;
    ctx.save();
    ctx.globalCompositeOperation = cfg.blend || 'source-over';
    ctx.imageSmoothingEnabled = false;
    for (var i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      var n = clamp(p.age / p.life, 0, 1);
      var alpha = clamp((cfg.alpha == null ? 1 : cfg.alpha) * curve(cfg.alphaCurve, n), 0, 1);
      if (alpha <= 0.004) continue;
      var scale = Math.max(0.02, curve(cfg.scaleCurve, n));
      var size = Math.max(1.2, p.size * scale * 1.1);
      var img = p.img;
      if (!img) { img = p.img = tinted(cfg.sprite, p.color); }
      var rotation = p.rot;
      if (cfg.orient) rotation += Math.atan2(p.vy, p.vx) + Math.PI / 2;
      var sx = size * (cfg.stretch || 1);
      var sy = size;
      var cos = Math.cos(rotation), sin = Math.sin(rotation);
      ctx.setTransform(cos, sin, -sin, cos, p.x, p.y);
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, -sx / 2, -sy / 2, sx, sy);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.restore();
  };

  function makePreset(id, name, category, description, tags, config) {
    return { id: id, name: name, category: category, description: description, tags: tags, config: normalizeConfig(config) };
  }

  var PRESETS = [
    makePreset('explosion', 'Explosion', 'combat', 'Hot radial blast made of soft glowing particles, sparks and fast ease-out motion.', ['explosion', 'burst', 'outward', 'fire'], {
      duration: 1.8, loop: true, maxParticles: 180, rate: 8, burst: 84,
      origin: { x: 0.5, y: 0.58 }, shape: 'circle', radius: 0.035,
      direction: 'outward', spread: 360, life: [0.45, 1.1], speed: [0.28, 0.85], size: [0.024, 0.075],
      gravity: { x: 0, y: 0.1 }, drag: 0.7, turbulence: 0.04, sprite: 'soft', colors: ['#fff1a8', '#ff5a2a'],
      alphaCurve: 'fadeOut', scaleCurve: 'pop', speedCurve: 'linear', blend: 'lighter'
    }),
    makePreset('magic-explosion', 'Magic Explosion', 'magic', 'Arcane blast using the basic blurry round sprite and bright star glints.', ['magic', 'explosion', 'arcane', 'burst'], {
      duration: 2.2, loop: true, maxParticles: 220, rate: 0, burst: 120,
      origin: { x: 0.5, y: 0.55 }, shape: 'circle', radius: 0.035,
      direction: 'outward', spread: 360, life: [0.7, 1.35], speed: [0.2, 0.65], size: [0.018, 0.055],
      gravity: { x: 0, y: -0.025 }, drag: 0.55, turbulence: 0.06, swirl: 0.08, sprite: 'magic', colors: ['#c8f3ff', '#8b5cff'],
      alphaCurve: 'fadeInOut', scaleCurve: 'pulse', speedCurve: 'linear', blend: 'lighter', spin: [-180, 180]
    }),
    makePreset('rain', 'Rain', 'weather', 'Fast falling water-drop sprites with wind angle and continuous emission.', ['rain', 'water', 'weather', 'drops'], {
      duration: 2, loop: true, maxParticles: 260, rate: 150, burst: 0,
      origin: { x: 0.5, y: 0 }, shape: 'top', direction: 'down', spread: 8,
      life: [0.8, 1.25], speed: [0.72, 1.05], size: [0.012, 0.025], sprite: 'drop', colors: ['#c8edff', '#4f8fc9'],
      gravity: { x: -0.06, y: 0.34 }, drag: 0, alphaCurve: 'constant', scaleCurve: 'constant', speedCurve: 'constant', blend: 'source-over', orient: true, stretch: 0.75, spin: [0, 0]
    }),
    makePreset('snow', 'Snow', 'weather', 'Slow drifting snowflakes with turbulence, rotation and soft fade-in/out.', ['snow', 'weather', 'winter', 'flakes'], {
      duration: 4, loop: true, maxParticles: 220, rate: 62, burst: 0,
      origin: { x: 0.5, y: 0 }, shape: 'top', direction: 'down', spread: 24,
      life: [3.2, 5.4], speed: [0.08, 0.2], size: [0.012, 0.028], sprite: 'snow', colors: ['#ffffff', '#c9e8ff'],
      gravity: { x: 0.012, y: 0.015 }, turbulence: 0.025, alphaCurve: 'fadeInOut', scaleCurve: 'constant', speedCurve: 'constant', blend: 'source-over', spin: [-55, 55]
    }),
    makePreset('fog', 'Fog', 'weather', 'Large slow smoke-puff sprites covering the stage in a soft atmospheric layer.', ['fog', 'mist', 'weather', 'smoke'], {
      duration: 6, loop: true, maxParticles: 80, rate: 10, burst: 24,
      origin: { x: 0.5, y: 0.58 }, shape: 'box', width: 1.15, height: 0.45, direction: 'right', spread: 18,
      life: [4.5, 8], speed: [0.025, 0.075], size: [0.18, 0.42], sprite: 'smoke', colors: ['#cbd5df', '#657181'],
      turbulence: 0.012, alpha: 0.26, alphaCurve: 'fadeInOut', scaleCurve: 'grow', speedCurve: 'constant', blend: 'source-over', spin: [-8, 8]
    }),
    makePreset('tornado', 'Tornado', 'weather', 'A swirling vortex that pulls streak and dust sprites around the center.', ['tornado', 'wind', 'swirl', 'vortex'], {
      duration: 3.4, loop: true, maxParticles: 260, rate: 115, burst: 0,
      origin: { x: 0.5, y: 0.62 }, shape: 'funnel', radius: 0.18, height: 0.62, direction: 'swirl', spread: 18,
      life: [0.9, 1.8], speed: [0.18, 0.34], size: [0.012, 0.035], sprite: 'streak', colors: ['#dce8ef', '#8796a3'],
      gravity: { x: 0, y: -0.1 }, swirl: 0.55, radial: -0.1, turbulence: 0.03,
      alphaCurve: 'fadeInOut', scaleCurve: 'grow', speedCurve: 'easeInOut', blend: 'source-over', orient: true, stretch: 1.9
    }),
    makePreset('fire-fountain', 'Fire Fountain', 'magic', 'Upward flame jet with embers, gravity and a hot orange/yellow palette.', ['fire', 'flame', 'fountain', 'embers'], {
      duration: 2.8, loop: true, maxParticles: 220, rate: 92, burst: 0,
      origin: { x: 0.5, y: 0.82 }, shape: 'circle', radius: 0.025, direction: 'up', spread: 32,
      life: [0.8, 1.5], speed: [0.32, 0.58], size: [0.018, 0.045], sprite: 'flame', colors: ['#fff0a0', '#ff4a1f'],
      gravity: { x: 0, y: 0.2 }, turbulence: 0.035, alphaCurve: 'fadeOut', scaleCurve: 'shrink', speedCurve: 'easeOut', blend: 'lighter', spin: [-70, 70]
    }),
    makePreset('smoke-plume', 'Smoke Plume', 'weather', 'Rising smoke puffs that grow, drift sideways and dissolve slowly.', ['smoke', 'plume', 'fire', 'fog'], {
      duration: 4, loop: true, maxParticles: 120, rate: 28, burst: 0,
      origin: { x: 0.5, y: 0.82 }, shape: 'circle', radius: 0.035, direction: 'up', spread: 18,
      life: [2.2, 4.2], speed: [0.12, 0.24], size: [0.045, 0.09], sprite: 'smoke', colors: ['#9ca7b2', '#3f4650'],
      gravity: { x: 0.025, y: -0.035 }, turbulence: 0.028, alpha: 0.48, alphaCurve: 'fadeInOut', scaleCurve: 'grow', speedCurve: 'easeOut', blend: 'source-over', spin: [-16, 16]
    }),
    makePreset('healing-wisps', 'Healing Wisps', 'magic', 'Soft green magical motes spiraling upward around a character.', ['heal', 'magic', 'wisps', 'support'], {
      duration: 3.2, loop: true, maxParticles: 130, rate: 42, burst: 0,
      origin: { x: 0.5, y: 0.68 }, shape: 'ring', radius: 0.13, direction: 'swirl', spread: 30,
      life: [1.4, 2.5], speed: [0.06, 0.15], size: [0.012, 0.032], sprite: 'magic', colors: ['#eaffb8', '#45d986'],
      gravity: { x: 0, y: -0.09 }, swirl: 0.22, radial: -0.03, turbulence: 0.015,
      alphaCurve: 'fadeInOut', scaleCurve: 'pulse', speedCurve: 'constant', blend: 'lighter', spin: [-120, 120]
    }),
    makePreset('arcane-vortex', 'Arcane Vortex', 'magic', 'Particles spawn outside and implode toward the center before vanishing.', ['vortex', 'inward', 'arcane', 'implosion'], {
      duration: 2.6, loop: true, maxParticles: 190, rate: 78, burst: 0,
      origin: { x: 0.5, y: 0.54 }, shape: 'ring', radius: 0.32, direction: 'inward', spread: 18,
      life: [1.1, 1.8], speed: [0.2, 0.38], size: [0.014, 0.036], sprite: 'magic', colors: ['#d7fbff', '#5f6cff'],
      swirl: 0.28, turbulence: 0.015, alphaCurve: 'fadeOut', scaleCurve: 'implode', speedCurve: 'easeIn', blend: 'lighter', spin: [-160, 160]
    }),
    makePreset('ember-burst', 'Ember Burst', 'combat', 'Short combat burst of orange sparks and fading embers.', ['ember', 'burst', 'spark', 'fire'], {
      duration: 1.7, loop: true, maxParticles: 170, rate: 18, burst: 58,
      origin: { x: 0.5, y: 0.62 }, shape: 'point', direction: 'outward', spread: 360,
      life: [0.45, 1.25], speed: [0.18, 0.5], size: [0.008, 0.022], sprite: 'spark', colors: ['#fff2a6', '#ff7a24'],
      gravity: { x: 0, y: 0.22 }, drag: 0.9, turbulence: 0.05, alphaCurve: 'fadeOut', scaleCurve: 'shrink', speedCurve: 'easeOut', blend: 'lighter', orient: true, stretch: 1.35
    }),
    makePreset('ice-shard-burst', 'Ice Shard Burst', 'combat', 'Blue crystalline shards flying outward with oriented velocity.', ['ice', 'shards', 'burst', 'combat'], {
      duration: 1.9, loop: true, maxParticles: 130, rate: 12, burst: 42,
      origin: { x: 0.5, y: 0.56 }, shape: 'circle', radius: 0.025, direction: 'outward', spread: 360,
      life: [0.7, 1.3], speed: [0.2, 0.52], size: [0.015, 0.04], sprite: 'shard', colors: ['#e8fbff', '#4da8ff'],
      gravity: { x: 0, y: 0.16 }, drag: 0.65, alphaCurve: 'fadeOut', scaleCurve: 'shrink', speedCurve: 'easeOut', blend: 'lighter', orient: true, spin: [-220, 220]
    }),
    makePreset('poison-bubbles', 'Poison Bubbles', 'magic', 'Toxic bubbles rising and popping in a swampy green cloud.', ['poison', 'bubbles', 'toxic', 'nature'], {
      duration: 3.5, loop: true, maxParticles: 150, rate: 44, burst: 0,
      origin: { x: 0.5, y: 0.78 }, shape: 'box', width: 0.45, height: 0.06, direction: 'up', spread: 30,
      life: [1.5, 3], speed: [0.08, 0.2], size: [0.012, 0.042], sprite: 'bubble', colors: ['#d4ff76', '#4ba832'],
      gravity: { x: 0, y: -0.04 }, turbulence: 0.025, alphaCurve: 'fadeInOut', scaleCurve: 'pulse', speedCurve: 'constant', blend: 'source-over', spin: [-30, 30]
    }),
    makePreset('leaf-swirl', 'Leaf Swirl', 'nature', 'Autumn leaves orbiting with visible rotation, turbulence and gravity.', ['leaves', 'nature', 'swirl', 'wind'], {
      duration: 4, loop: true, maxParticles: 130, rate: 35, burst: 0,
      origin: { x: 0.5, y: 0.58 }, shape: 'ring', radius: 0.24, direction: 'swirl', spread: 40,
      life: [2, 3.8], speed: [0.09, 0.18], size: [0.016, 0.038], sprite: 'leaf', colors: ['#d9a94e', '#6f9f45'],
      gravity: { x: 0.02, y: 0.04 }, swirl: 0.18, turbulence: 0.04, alphaCurve: 'fadeInOut', scaleCurve: 'constant', speedCurve: 'constant', blend: 'source-over', spin: [-180, 180]
    }),
    makePreset('spark-nova', 'Spark Nova', 'combat', 'Crisp electric starburst with oriented streaks and additive blending.', ['spark', 'nova', 'lightning', 'burst'], {
      duration: 1.5, loop: true, maxParticles: 150, rate: 10, burst: 68,
      origin: { x: 0.5, y: 0.5 }, shape: 'point', direction: 'outward', spread: 360,
      life: [0.35, 0.9], speed: [0.3, 0.72], size: [0.009, 0.024], sprite: 'streak', colors: ['#ffffff', '#68c7ff'],
      drag: 1.8, alphaCurve: 'fadeOut', scaleCurve: 'shrink', speedCurve: 'easeOut', blend: 'lighter', orient: true, stretch: 2.2
    }),
    makePreset('confetti-burst', 'Confetti Burst', 'combat', 'Colorful celebratory rectangles falling after a bright central burst.', ['confetti', 'celebration', 'burst', 'colorful'], {
      duration: 2.8, loop: true, maxParticles: 220, rate: 12, burst: 118,
      origin: { x: 0.5, y: 0.34 }, shape: 'point', direction: 'outward', spread: 360,
      life: [1.2, 2.4], speed: [0.16, 0.45], size: [0.012, 0.026], sprite: 'shard', colors: ['#ff5f9e', '#4fd7ff'],
      gravity: { x: 0, y: 0.22 }, drag: 0.75, turbulence: 0.08, alphaCurve: 'fadeOut', scaleCurve: 'constant', speedCurve: 'easeOut', blend: 'source-over', spin: [-320, 320]
    }),
    makePreset('dust-motes', 'Dust Motes', 'weather', 'Tiny ambient particles floating in light shafts, useful for interiors.', ['dust', 'ambient', 'motes', 'atmosphere'], {
      duration: 7, loop: true, maxParticles: 110, rate: 12, burst: 34,
      origin: { x: 0.5, y: 0.5 }, shape: 'screen', direction: 'up', spread: 70,
      life: [4, 8], speed: [0.012, 0.045], size: [0.004, 0.012], sprite: 'dot', colors: ['#fff4c8', '#bca56b'],
      turbulence: 0.008, alpha: 0.5, alphaCurve: 'fadeInOut', scaleCurve: 'pulse', speedCurve: 'constant', blend: 'lighter'
    }),
    makePreset('fireflies', 'Fireflies', 'nature', 'Warm blinking dots drifting randomly like fireflies at night.', ['fireflies', 'ambient', 'nature', 'glow'], {
      duration: 6, loop: true, maxParticles: 90, rate: 8, burst: 42,
      origin: { x: 0.5, y: 0.55 }, shape: 'screen', direction: 'random', spread: 0,
      life: [3.5, 7], speed: [0.018, 0.055], size: [0.006, 0.015], sprite: 'soft', colors: ['#fff8a8', '#d9a83c'],
      turbulence: 0.02, alphaCurve: 'fadeInOut', scaleCurve: 'pulse', speedCurve: 'constant', blend: 'lighter'
    }),
    makePreset('water-splash', 'Water Splash', 'nature', 'Impact drops fan upward before falling back under gravity.', ['water', 'impact', 'drops', 'burst'], {
      duration: 1.5, maxParticles: 64, rate: 0, burst: 46,
      origin: { x: 0.5, y: 0.76 }, shape: 'line', width: 0.09, direction: 'up', spread: 120,
      life: [0.42, 0.95], speed: [0.26, 0.76], size: [0.011, 0.032], sprite: 'drop', colors: ['#dafbff', '#54b7ec'],
      gravity: { x: 0, y: 1.16 }, drag: 0.09, alphaCurve: 'fadeOut', scaleCurve: 'shrink', blend: 'source-over',
      orient: true, rotation: [0, 0], spin: [0, 0]
    }),
    makePreset('underwater-bubbles', 'Underwater Bubbles', 'nature', 'Translucent bubbles drift up from below and swell as they rise.', ['water', 'bubble', 'buoyancy', 'ambient'], {
      duration: 4, maxParticles: 110, rate: 27, burst: 0,
      origin: { x: 0.5, y: 0.99 }, shape: 'line', width: 0.52, direction: 'up', spread: 18,
      life: [2.1, 3.6], speed: [0.09, 0.21], size: [0.023, 0.063], sprite: 'bubble', colors: ['#d2fff3', '#64bbd3'],
      gravity: { x: 0, y: -0.034 }, turbulence: 0.13, alpha: 0.78, alphaCurve: 'fadeInOut', scaleCurve: 'grow', blend: 'source-over',
      rotation: [0, 0], spin: [-12, 12]
    }),
    makePreset('projectile-trail', 'Projectile Trail', 'combat', 'A narrow wake of fading streaks behind a projectile. Update the emitter origin to follow it in game.', ['projectile', 'trail', 'streak', 'combat'], {
      duration: 1.8, maxParticles: 100, rate: 114, burst: 0,
      origin: { x: 0.76, y: 0.48 }, shape: 'circle', radius: 0.024, direction: 'left', spread: 14,
      life: [0.23, 0.65], speed: [0.26, 0.78], size: [0.013, 0.028], sprite: 'streak', colors: ['#e7fcff', '#5d96fb'],
      drag: 0.6, turbulence: 0.025, alphaCurve: 'fadeOut', scaleCurve: 'shrink', blend: 'lighter',
      orient: true, stretch: 2.5, rotation: [90, 90], spin: [0, 0]
    }),
    makePreset('footstep-dust', 'Footstep Dust', 'nature', 'A low puff that expands and dissipates behind a step on dry ground.', ['dust', 'footstep', 'surface', 'burst'], {
      duration: 1.2, maxParticles: 42, rate: 0, burst: 26,
      origin: { x: 0.55, y: 0.72 }, shape: 'box', width: 0.04, height: 0.04, direction: 'angle', angle: -160, spread: 64,
      life: [0.28, 0.72], speed: [0.08, 0.37], size: [0.04, 0.095], sprite: 'smoke', colors: ['#d9ba89', '#906749'],
      gravity: { x: 0, y: -0.06 }, drag: 2, alpha: 0.45, alphaCurve: 'fadeOut', scaleCurve: 'grow', blend: 'source-over'
    }),
    makePreset('stone-debris', 'Stone & Wood Debris', 'combat', 'Tumbling grey stone chips and warm wood splinters scatter after a surface breaks.', ['stone', 'wood', 'debris', 'surface'], {
      duration: 1.7, maxParticles: 56, rate: 0, burst: 39,
      origin: { x: 0.5, y: 0.66 }, shape: 'circle', radius: 0.052, direction: 'up', spread: 148,
      life: [0.52, 1.05], speed: [0.22, 0.74], size: [0.018, 0.049], sprite: 'shard', colors: ['#b6bbc6', '#a06338'],
      gravity: { x: 0, y: 0.94 }, drag: 0.45, alphaCurve: 'fadeOut', scaleCurve: 'constant', blend: 'source-over', spin: [-410, 410]
    }),
    makePreset('pollen-drift', 'Pollen Drift', 'nature', 'Small golden grains drift with the wind and catch the light.', ['pollen', 'motes', 'nature', 'ambient'], {
      duration: 5, maxParticles: 92, rate: 15, burst: 24,
      origin: { x: 0.44, y: 0.55 }, shape: 'box', width: 0.72, height: 0.65, direction: 'right', spread: 35,
      life: [2.6, 4.6], speed: [0.055, 0.13], size: [0.006, 0.016], sprite: 'dot', colors: ['#fff4b0', '#d8a04c'],
      gravity: { x: 0.012, y: -0.014 }, turbulence: 0.036, alpha: 0.76, alphaCurve: 'fadeInOut', scaleCurve: 'pulse', blend: 'source-over'
    })
  ];

  function preset(id) {
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return clone(PRESETS[i]);
    return null;
  }
  function create(config, opts) { return new Emitter(config, opts); }
  function serializeConfig(config) { return JSON.stringify(normalizeConfig(config), null, 2); }

  global.ParticleLab = {
    presets: PRESETS,
    preset: preset,
    create: create,
    Emitter: Emitter,
    curves: Object.keys(CURVES),
    sprites: Object.keys(SPRITES),
    spriteLabels: Object.keys(SPRITES).reduce(function (acc, key) { acc[key] = SPRITES[key].label; return acc; }, {}),
    spriteCanvas: sprite,
    merge: merge,
    clone: clone,
    serializeConfig: serializeConfig,
    version: '1.0'
  };
})(window);
