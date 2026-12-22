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
    implode: function (t) { return 0.35 + (1 - t) * 1.2; },
    dissipate: function (t) { return smooth(Math.min(t * 7, 1)) * Math.pow(1 - t, 1.45); },
    flash: function (t) { return Math.pow(1 - t, 3.2); },
    expand: function (t) { return 0.11 + 0.89 * (1 - Math.pow(1 - t, 3)); }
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
    var rng = mulberry(506);
    for (var i = 0; i < 36; i++) {
      var a = rng() * TAU, d = Math.sqrt(rng()) * s * 0.29;
      var r = rand(0.055, 0.22, rng) * s;
      var x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d;
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,.38)');
      g.addColorStop(0.44, 'rgba(255,255,255,.20)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }

  function glowDraw(ctx, s) {
    var g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.16, 'rgba(255,255,255,.68)');
    g.addColorStop(0.43, 'rgba(255,255,255,.23)');
    g.addColorStop(0.76, 'rgba(255,255,255,.04)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }

  function ringDraw(ctx, s) {
    var g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0.68, 'rgba(255,255,255,0)');
    g.addColorStop(0.85, 'rgba(255,255,255,.24)');
    g.addColorStop(0.91, 'rgba(255,255,255,.9)');
    g.addColorStop(0.94, 'rgba(255,255,255,.31)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }

  function runesDraw(ctx, s) {
    ctx.globalAlpha = .60;
    ringDraw(ctx, s);
    ctx.globalAlpha = 1;
    ctx.translate(s * .5, s * .5);
    ctx.lineWidth = s * .009;
    ctx.strokeStyle = 'rgba(255,255,255,.72)';
    for (var i = 0; i < 16; i++) {
      ctx.rotate(TAU / 16);
      ctx.beginPath();
      ctx.arc(0, 0, s * .416, -.105, .105);
      ctx.moveTo(-s * .014, -s * .432);
      ctx.lineTo(0, -s * .398);
      ctx.lineTo(s * .014, -s * .432);
      ctx.stroke();
    }
  }

  function paperDraw(ctx, s) {
    var g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, 'rgba(255,255,255,.45)');
    g.addColorStop(0.5, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,.65)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(s * .23, s * .12);
    ctx.lineTo(s * .78, s * .22);
    ctx.lineTo(s * .69, s * .86);
    ctx.lineTo(s * .18, s * .74);
    ctx.closePath();
    ctx.fill();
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
    var heat = ctx.createLinearGradient(0, 0, 0, s);
    heat.addColorStop(0, 'rgba(255,255,255,0)');
    heat.addColorStop(0.44, 'rgba(255,255,255,.52)');
    heat.addColorStop(0.84, 'rgba(255,255,255,1)');
    heat.addColorStop(1, 'rgba(255,255,255,.16)');
    ctx.fillStyle = heat;
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.03);
    ctx.bezierCurveTo(s * 0.78, s * 0.34, s * 0.82, s * 0.62, s * 0.52, s * 0.94);
    ctx.bezierCurveTo(s * 0.28, s * 0.74, s * 0.18, s * 0.53, s * 0.35, s * 0.3);
    ctx.bezierCurveTo(s * 0.42, s * 0.43, s * 0.44, s * 0.22, s * 0.5, s * 0.03);
    ctx.fill();
  }

  function magicDraw(ctx, s) {
    glowDraw(ctx, s);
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
    var g = ctx.createRadialGradient(s * .5, s * .5, 0, s * .5, s * .5, s * .46);
    g.addColorStop(0, 'rgba(255,255,255,.015)');
    g.addColorStop(.75, 'rgba(255,255,255,.055)');
    g.addColorStop(.91, 'rgba(255,255,255,.48)');
    g.addColorStop(.97, 'rgba(255,255,255,.27)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineCap = 'round';
    ctx.lineWidth = s * .035;
    ctx.beginPath();
    ctx.arc(s * .5, s * .5, s * .35, 3.75, 4.68);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.37)';
    ctx.beginPath();
    ctx.arc(s * .5, s * .5, s * .36, .56, 1.28);
    ctx.stroke();
  }

  function fireflyDraw(ctx, s) {
    glowDraw(ctx, s);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(s * .5, s * .5, s * .085, s * .12, .4, 0, TAU);
    ctx.fill();
  }

  function streakDraw(ctx, s) {
    var g = ctx.createLinearGradient(0, 0, s, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.77, 'rgba(255,255,255,.85)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, s * .51);
    ctx.quadraticCurveTo(s * .87, s * .31, s, s * .49);
    ctx.quadraticCurveTo(s * .9, s * .65, 0, s * .51);
    ctx.fill();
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
    streak: { label: 'Streak', canvas: null, draw: streakDraw },
    glow: { label: 'Soft glow', canvas: null, draw: glowDraw },
    ring: { label: 'Soft ring', canvas: null, draw: ringDraw },
    runes: { label: 'Rune ring', canvas: null, draw: runesDraw },
    paper: { label: 'Foil / paper', canvas: null, draw: paperDraw },
    firefly: { label: 'Firefly glow', canvas: null, draw: fireflyDraw }
  };
  var tintCache = new Map();

  function sprite(name) {
    var entry = SPRITES[name] || SPRITES.soft;
    if (!entry.canvas) entry.canvas = canvasSprite(96, entry.draw);
    return entry.canvas;
  }

  function tinted(name, color) {
    var key = (name || 'soft') + ':' + color;
    if (tintCache.has(key)) {
      var cached = tintCache.get(key);
      tintCache.delete(key);
      tintCache.set(key, cached);
      return cached;
    }
    var src = sprite(name);
    var c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    var ctx = c.getContext('2d');
    ctx.drawImage(src, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, c.width, c.height);
    if (tintCache.size >= 512) tintCache.delete(tintCache.keys().next().value);
    tintCache.set(key, c);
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

  function spawnPosition(cfg, w, h, rng, center) {
    var cx = center.x;
    var cy = center.y;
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
      if (cfg.orbit) {
        var orbitRadius = r * rand(.62, 1.12, rng);
        var rr = orbitRadius * (1.08 - q * .87);
        return { x: cx + Math.cos(a) * rr, y: yy + Math.sin(a) * rr * .24, orbit: a, height: q, radius: orbitRadius };
      }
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
    this.seed = opts.seed || 1337;
    this.rng = mulberry(this.seed);
    this.particles = [];
    this.clock = 0;
    this.rateAcc = 0;
    this.burstArmed = true;
    this.playing = true;
    this.layers = [];
    this.setConfig(config);
  }

  Emitter.prototype.setConfig = function (config) {
    this.config = normalizeConfig(config);
    this.palette = buildPalette(this.config);
    var root = this;
    var previous = this.layers;
    this.layers = (this.config.layers || []).map(function (layer, i) {
      var cfg = Object.assign({}, layer, {
        origin: root.config.origin,
        loop: root.config.loop,
        duration: root.config.duration,
        layers: []
      });
      var old = previous[i];
      if (old && old.config.label === cfg.label) {
        old.setConfig(cfg);
        return old;
      }
      var emitter = new Emitter(cfg, { seed: root.layerSeed(i) });
      emitter.clock = root.clock;
      emitter.burstArmed = root.burstArmed;
      return emitter;
    });
    this.drawOrder = [this].concat(this.layers).sort(function (a, b) {
      return (a.config.order || 0) - (b.config.order || 0);
    });
  };
  Emitter.prototype.layerSeed = function (index) {
    return (this.seed ^ Math.imul(index + 1, 0x9e3779b9)) || 1;
  };
  Emitter.prototype.reset = function (seed) {
    this.seed = seed || this.seed;
    this.rng = mulberry(this.seed);
    this.particles.length = 0;
    this.clock = 0;
    this.rateAcc = 0;
    this.burstArmed = true;
    for (var i = 0; i < this.layers.length; i++) this.layers[i].reset(this.layerSeed(i));
  };
  Emitter.prototype.count = function () {
    return this.layers.reduce(function (total, layer) {
      return total + layer.particles.length;
    }, this.particles.length);
  };
  Emitter.prototype.origin = function (w, h) {
    var offset = this.config.offset || {};
    return { x: (this.config.origin.x + (offset.x || 0)) * w, y: (this.config.origin.y + (offset.y || 0)) * h };
  };
  Emitter.prototype.spawn = function (w, h) {
    var cfg = this.config;
    if (cfg.maxParticles <= 0) return;
    if (this.particles.length >= cfg.maxParticles) this.particles.shift();
    var center = this.origin(w, h);
    var pos = spawnPosition(cfg, w, h, this.rng, center);
    var unit = Math.min(w, h) * EFFECT_SCALE;
    var life = range(cfg.life, [1, 1]);
    var speed = range(cfg.speed, [0.2, 0.2]);
    var size = range(cfg.size, [0.02, 0.02]);
    var rot = range(cfg.rotation, [0, 0]);
    var spin = range(cfg.spin, [0, 0]);
    var dir = directionVector(cfg, pos, center, this.rng);
    var sp = rand(speed[0], speed[1], this.rng) * unit;
    var particle = {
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
      tone: this.rng(),
      noise: this.rng() * 1000,
      funnel: pos.orbit == null ? null : pos
    };
    if (cfg.trail) particle.trail = [];
    this.particles.push(particle);
  };
  Emitter.prototype.update = function (dt, w, h) {
    if (!this.playing) return;
    dt = clamp(dt || 0, 0, 0.08);
    this.advance(dt, w, h);
    for (var i = 0; i < this.layers.length; i++) {
      this.layers[i].config.origin = this.config.origin;
      this.layers[i].advance(dt, w, h);
    }
  };
  Emitter.prototype.advance = function (dt, w, h) {
    var cfg = this.config;
    var duration = Math.max(0.05, cfg.duration || 1);
    var delay = Math.min(duration, Math.max(0, cfg.delay || 0));
    var from = this.clock;
    this.clock += dt;
    var cycle = cfg.loop ? Math.floor(from / duration) : 0;
    var endCycle = cfg.loop ? Math.floor(this.clock / duration) : 0;
    for (; cycle <= endCycle; cycle++) {
      var start = cycle * duration + delay;
      var end = Math.min((cycle + 1) * duration, start + (cfg.emitFor == null ? duration : cfg.emitFor));
      if (cfg.burst > 0 && this.clock >= start && (from < start || (this.burstArmed && from === start))) {
        for (var b = 0; b < cfg.burst; b++) this.spawn(w, h);
        this.burstArmed = false;
      }
      this.rateAcc += Math.max(0, Math.min(this.clock, end) - Math.max(from, start)) * cfg.rate;
      while (this.rateAcc >= 1) {
        this.spawn(w, h);
        this.rateAcc -= 1;
      }
    }

    var unit = Math.min(w, h) * EFFECT_SCALE;
    var center = this.origin(w, h);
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
      if (cfg.trail && (!p.trail || !p.trail.length || p.age - p.trail[0].age >= Math.max(0.014, cfg.trail / 4))) {
        if (!p.trail) p.trail = [];
        p.trail.unshift({ x: p.x, y: p.y, age: p.age });
        if (p.trail.length > 5) p.trail.pop();
      }
      if (cfg.orbit && cfg.shape === 'funnel' && p.funnel) {
        var f = p.funnel;
        var depth = Math.sin(f.orbit);
        var elevation = f.height - p.age * (0.18 + p.tone * 0.14);
        var r = f.radius * (1.08 - clamp(elevation, 0, 1) * .87);
        f.orbit += cfg.orbit * dt * (0.8 + 0.86 * clamp(elevation, 0, 1));
        p.x = center.x + Math.cos(f.orbit) * r + Math.sin(elevation * 7 + this.clock) * r * .17;
        p.y = center.y + (elevation - .5) * cfg.height * h + depth * r * .24;
        p.depth = .63 + depth * .34;
      } else {
        p.x += p.vx * speedScale * dt;
        p.y += p.vy * speedScale * dt;
        p.depth = 1;
      }
      p.rot += p.spin * dt;
    }
  };
  function drawTrail(ctx, p, cfg, size, color, alpha) {
    var x = p.x, y = p.y;
    ctx.lineCap = 'round';
    ctx.strokeStyle = color;
    for (var i = 0; i < p.trail.length; i++) {
      var point = p.trail[i];
      var weight = 1 - Math.max((i + 1) / 6, (p.age - point.age) / cfg.trail);
      if (weight <= 0) break;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(point.x, point.y);
      ctx.lineWidth = Math.max(0.35, size * 0.38 * weight);
      ctx.globalAlpha = alpha * weight * 0.72;
      ctx.stroke();
      x = point.x;
      y = point.y;
    }
  }

  function buildPalette(cfg) {
    var ramp = cfg.colors.slice();
    if (cfg.colorOverLife) ramp = ramp.concat(cfg.colorOverLife);
    var palette = [];
    for (var i = 0; i < ramp.length - 1; i++) {
      for (var j = 0; j < 8; j++) palette.push(mixColor(ramp[i], ramp[i + 1], j / 8));
    }
    palette.push(ramp[ramp.length - 1] || '#ffffff');
    return palette;
  }

  Emitter.prototype.draw = function (ctx, w, h) {
    for (var i = 0; i < this.drawOrder.length; i++) this.drawOrder[i].drawLayer(ctx, w, h);
  };
  Emitter.prototype.drawLayer = function (ctx, w, h) {
    var cfg = this.config;
    ctx.save();
    ctx.globalCompositeOperation = cfg.blend || 'source-over';
    ctx.imageSmoothingEnabled = true;
    for (var i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      var n = clamp(p.age / p.life, 0, 1);
      var alpha = clamp((cfg.alpha == null ? 1 : cfg.alpha) * curve(cfg.alphaCurve, n) * (p.depth == null ? 1 : p.depth), 0, 1);
      if (cfg.twinkle) alpha *= .13 + .87 * Math.pow(.5 + .5 * Math.sin(p.noise + p.age * cfg.twinkle), 3);
      if (alpha <= 0.004) continue;
      var scale = Math.max(0.02, curve(cfg.scaleCurve, n));
      var size = Math.max(1.2, p.size * scale * 1.1);
      var phase = cfg.colorOverLife ? clamp(n + (p.tone - 0.5) * 0.14, 0, 1) : p.tone;
      var color = this.palette[Math.round(phase * (this.palette.length - 1))];
      if (cfg.trail && p.trail && p.trail.length) drawTrail(ctx, p, cfg, size, color, alpha);
      var img = tinted(cfg.sprite, color);
      var rotation = p.rot;
      if (cfg.orient) rotation += Math.atan2(p.vy, p.vx) + Math.PI / 2;
      var sx = size * (cfg.stretch || 1);
      if (cfg.flutter) sx *= 0.26 + 0.74 * Math.abs(Math.cos(p.noise + p.age * cfg.flutter));
      var sy = size;
      var cos = Math.cos(rotation), sin = Math.sin(rotation);
      ctx.save();
      ctx.transform(cos, sin, -sin, cos, p.x, p.y);
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, -sx / 2, -sy / 2, sx, sy);
      ctx.restore();
    }
    ctx.restore();
  };

  function makePreset(id, name, category, description, tags, config) {
    return { id: id, name: name, category: category, description: description, tags: tags, config: normalizeConfig(config) };
  }

  function layer(label, config) {
    return normalizeConfig(Object.assign({ label: label, rate: 0, burst: 0, maxParticles: 64 }, config));
  }

  function flash(label, hot, cool, config) {
    return layer(label, Object.assign({
      burst: 1, maxParticles: 2, order: 1, sprite: 'glow', speed: [0, 0],
      colors: [hot, cool], colorOverLife: [cool], life: [.25, .27], alphaCurve: 'flash', scaleCurve: 'pulse'
    }, config));
  }

  function wave(label, color, config) {
    return layer(label, Object.assign({
      burst: 1, maxParticles: 2, sprite: 'ring', speed: [0, 0], colors: [color, color],
      life: [.46, .52], alpha: .62, alphaCurve: 'fadeOut', scaleCurve: 'expand', rotation: [0, 0], spin: [0, 0]
    }, config));
  }

  var PRESETS = [
    makePreset('explosion', 'Explosion', 'combat', 'A white-hot fire impact blooms into rolling smoke, then sheds cooling embers with curved micro-trails.', ['explosion', 'burst', 'outward', 'fire'], {
      label: 'Flame lobes', duration: 2.6, origin: { x: .5, y: .59 }, burst: 20, maxParticles: 24,
      shape: 'circle', radius: .024, direction: 'up', spread: 200, life: [.26, .72], speed: [.15, .47], size: [.08, .21],
      sprite: 'flame', colors: ['#ffe8a6', '#ff711f'], colorOverLife: ['#a02813'], drag: 2.5, turbulence: .14,
      gravity: { x: 0, y: -.09 }, alpha: .77, alphaCurve: 'dissipate', scaleCurve: 'pulse', rotation: [-55, 55], spin: [-110, 110], blend: 'screen',
      layers: [
        layer('Rolling smoke', { order: -2, delay: .045, burst: 20, maxParticles: 24, shape: 'circle', radius: .076, direction: 'up', spread: 170,
          life: [.95, 1.85], speed: [.055, .23], size: [.14, .38], sprite: 'smoke', colors: ['#9c5943', '#695561'], colorOverLife: ['#333743'],
          gravity: { x: .028, y: -.027 }, turbulence: .04, drag: 1.1, blend: 'source-over', alpha: .68, alphaCurve: 'dissipate', scaleCurve: 'grow' }),
        wave('Pressure front', '#ff9d55', { order: -1, size: [.34, .34], stretch: 2.25, alpha: .35 }),
        flash('Ignition flash', '#fff5c2', '#ff7729', { size: [.31, .36], life: [.16, .19] }),
        layer('Cooling embers', { order: 2, delay: .03, burst: 38, rate: 28, emitFor: .35, maxParticles: 50,
          shape: 'circle', radius: .04, direction: 'up', spread: 226, life: [.38, 1.32], speed: [.24, .86], size: [.004, .015],
          sprite: 'dot', colors: ['#fff5be', '#ff9c37'], colorOverLife: ['#d33519'], gravity: { x: 0, y: .36 }, drag: .9,
          turbulence: .12, trail: .115, alphaCurve: 'fadeOut' })
      ]
    }),
    makePreset('magic-explosion', 'Magic Explosion', 'magic', 'A violet detonation sends a rune wave through ionized mist, with cyan ribbons and delayed star fragments.', ['magic', 'explosion', 'arcane', 'burst'], {
      label: 'Arcane ribbons', duration: 2.55, burst: 28, maxParticles: 32, shape: 'circle', radius: .025, spread: 50,
      life: [.48, .94], speed: [.25, .59], size: [.008, .022], sprite: 'glow', colors: ['#e9ffff', '#74dfff'],
      colorOverLife: ['#9959ff'], drag: 1.4, swirl: .52, trail: .14, alphaCurve: 'dissipate', scaleCurve: 'pulse',
      layers: [
        layer('Ionized veil', { order: -2, burst: 14, shape: 'circle', radius: .055, spread: 48, life: [.65, 1.38], speed: [.12, .38],
          size: [.15, .30], sprite: 'smoke', colors: ['#8054f7', '#4539b5'], alpha: .45, alphaCurve: 'dissipate', scaleCurve: 'grow', swirl: .24 }),
        wave('Arcane rune ring', '#a987ff', { sprite: 'runes', size: [.60, .60], life: [.58, .58], alpha: .78, spin: [23, 23] }),
        flash('White-violet nucleus', '#f7f4ff', '#9062ff', { size: [.37, .37] }),
        layer('Delayed star fragments', { order: 2, delay: .12, burst: 16, shape: 'circle', radius: .055, spread: 80, life: [.5, 1.28],
          speed: [.12, .42], size: [.008, .028], sprite: 'magic', colors: ['#f6efff', '#b884ff'], colorOverLife: ['#5430d1'], drag: .9, alphaCurve: 'dissipate' })
      ]
    }),
    makePreset('rain', 'Rain', 'weather', 'Slanted rain in two depth planes, with a low veil and pinprick impacts at ground level.', ['rain', 'water', 'weather', 'drops'], {
      label: 'Foreground rain', rate: 85, maxParticles: 64, shape: 'top', direction: 'angle', angle: 78, spread: 5,
      life: [.62, 1.03], speed: [.87, 1.16], size: [.027, .063], sprite: 'streak', colors: ['#cdeaff', '#6599c1'],
      alpha: .65, alphaCurve: 'dissipate', scaleCurve: 'constant', orient: true, rotation: [90, 90], spin: [0, 0], stretch: 1.6,
      layers: [
        layer('Ground haze', { order: -2, rate: 5, burst: 14, maxParticles: 23, offset: { y: .26 }, shape: 'box', width: 1.15, height: .18,
          direction: 'right', spread: 22, life: [2.3, 4], speed: [.025, .07], size: [.23, .48], sprite: 'smoke', colors: ['#536f84', '#36516e'],
          alpha: .29, alphaCurve: 'dissipate', scaleCurve: 'grow', blend: 'source-over', stretch: 2, rotation: [-8, 8] }),
        layer('Distant rain', { order: -1, rate: 110, maxParticles: 72, shape: 'top', direction: 'angle', angle: 78, spread: 8, life: [.7, 1.25],
          speed: [.68, .9], size: [.014, .035], sprite: 'streak', colors: ['#7897bb', '#375276'], alpha: .36, orient: true,
          rotation: [90, 90], spin: [0, 0], alphaCurve: 'dissipate', scaleCurve: 'constant', stretch: 1.6 }),
        layer('Ground impact flecks', { order: 1, rate: 38, maxParticles: 18, offset: { y: .27 }, shape: 'box', width: 1, height: .26, direction: 'up',
          spread: 120, life: [.13, .28], speed: [.07, .17], size: [.004, .011], sprite: 'dot', colors: ['#c2eaff', '#5a8bc4'],
          gravity: { x: 0, y: .64 }, alpha: .62, alphaCurve: 'dissipate' })
      ]
    }),
    makePreset('snow', 'Snow', 'weather', 'Crisp foreground crystals cross fine snow grains and slow, defocused flakes.', ['snow', 'weather', 'winter', 'flakes'], {
      label: 'Near crystals', duration: 6, rate: 19, burst: 12, maxParticles: 70, shape: 'box', width: 1.07, height: 1.06,
      origin: { x: .5, y: .39 }, direction: 'down', spread: 35, life: [2.2, 4.2], speed: [.075, .19], size: [.014, .044],
      sprite: 'snow', colors: ['#f7fcff', '#a8d5f4'], alpha: .80, alphaCurve: 'dissipate', scaleCurve: 'pulse',
      gravity: { x: .013, y: .023 }, turbulence: .038, blend: 'source-over', spin: [-80, 80],
      layers: [
        layer('Far snow grains', { order: -2, rate: 38, burst: 30, maxParticles: 88, shape: 'screen', direction: 'down', spread: 22,
          life: [2.1, 4], speed: [.055, .13], size: [.004, .01], sprite: 'dot', colors: ['#d2e9fb', '#86a8cb'],
          alpha: .56, alphaCurve: 'dissipate', blend: 'source-over' }),
        layer('Defocused flakes', { order: 1, rate: 8, maxParticles: 22, shape: 'screen', direction: 'down', spread: 39, life: [1.85, 3.3],
          speed: [.13, .22], size: [.032, .09], sprite: 'glow', colors: ['#ecf7ff', '#8ab8df'], alpha: .27, alphaCurve: 'fadeInOut', turbulence: .02 })
      ]
    }),
    makePreset('fog', 'Fog', 'weather', 'Cold banks move at different depths, with brighter wisps peeling off above the ground.', ['fog', 'mist', 'weather', 'smoke'], {
      label: 'Low fog banks', duration: 8, rate: 9, burst: 18, maxParticles: 58, origin: { x: .47, y: .75 }, shape: 'box', width: 1.2, height: .22,
      direction: 'right', spread: 16, life: [4, 7.5], speed: [.023, .063], size: [.22, .52], sprite: 'smoke',
      colors: ['#9aafc7', '#546e8d'], alpha: .44, alphaCurve: 'dissipate', scaleCurve: 'pulse', blend: 'source-over',
      turbulence: .014, stretch: 2.8, rotation: [-11, 11], spin: [-7, 7],
      layers: [
        layer('Distant haze', { order: -1, offset: { y: -.32 }, rate: 5, burst: 13, maxParticles: 34, shape: 'box', width: 1.17, height: .38,
          direction: 'left', spread: 16, life: [4.2, 6], speed: [.02, .05], size: [.30, .54], sprite: 'glow',
          colors: ['#637a9b', '#47617f'], alpha: .32, alphaCurve: 'fadeInOut', scaleCurve: 'pulse', blend: 'source-over', stretch: 2.7, rotation: [0, 0], spin: [0, 0] }),
        layer('Peeling wisps', { order: 1, offset: { y: -.095 }, rate: 10, maxParticles: 34, shape: 'box', width: 1.18, height: .15,
          direction: 'right', spread: 22, life: [2.2, 3.5], speed: [.075, .14], size: [.09, .19], sprite: 'smoke',
          colors: ['#bac7d2', '#698098'], alpha: .24, alphaCurve: 'dissipate', scaleCurve: 'grow', stretch: 3.1, rotation: [-10, 10], spin: [-8, 8], blend: 'source-over' })
      ]
    }),
    makePreset('tornado', 'Tornado', 'weather', 'A tapered vortex lifts a ground skirt into a rotating column with wind ribbons and entrained debris.', ['tornado', 'wind', 'swirl', 'vortex'], {
      label: 'Wind filaments', duration: 4.2, rate: 51, maxParticles: 81, origin: { x: .5, y: .49 },
      shape: 'funnel', radius: .29, height: .78, orbit: 9.2, life: [.68, 1.32], size: [.009, .023],
      sprite: 'glow', colors: ['#d6e6ee', '#7b9aac'], alpha: .71, alphaCurve: 'dissipate', scaleCurve: 'pulse', trail: .12,
      layers: [
        layer('Storm column', { order: -2, rate: 28, maxParticles: 57, shape: 'funnel', radius: .22, height: .77, orbit: 7,
          life: [.74, 1.6], size: [.12, .29], sprite: 'smoke', colors: ['#637b91', '#a0b0bc'], alpha: .5,
          alphaCurve: 'dissipate', scaleCurve: 'grow', blend: 'source-over', stretch: 1.45 }),
        layer('Ground dust skirt', { order: -1, rate: 14, maxParticles: 27, offset: { y: .34 }, shape: 'ring', radius: .09, direction: 'outward',
          spread: 52, life: [.55, 1.6], speed: [.12, .22], size: [.12, .29], sprite: 'smoke', colors: ['#9c8e7e', '#596779'], alpha: .46,
          alphaCurve: 'dissipate', scaleCurve: 'grow', swirl: .35, drag: 1.3, stretch: 1.9, rotation: [-18, 18], blend: 'source-over' }),
        layer('Entrained grit', { order: 1, rate: 15, maxParticles: 22, shape: 'funnel', radius: .34, height: .66, orbit: 10.3,
          life: [.5, 1.3], size: [.005, .014], sprite: 'shard', colors: ['#b9b5a8', '#818889'], alphaCurve: 'dissipate', blend: 'source-over', spin: [-300, 300] })
      ]
    }),
    makePreset('fire-fountain', 'Fire Fountain', 'magic', 'A gold core feeds tongues of red flame, lofted charcoal smoke and fast rising cinders.', ['fire', 'flame', 'fountain', 'embers'], {
      label: 'Flame tongues', duration: 3.7, rate: 43, maxParticles: 49, origin: { x: .5, y: .84 }, shape: 'circle', radius: .031,
      direction: 'up', spread: 27, life: [.39, .93], speed: [.38, .69], size: [.049, .138], sprite: 'flame',
      colors: ['#fff2a2', '#ff861f'], colorOverLife: ['#c6291d'], gravity: { x: 0, y: .13 }, drag: .48, turbulence: .12,
      alphaCurve: 'dissipate', scaleCurve: 'pulse', rotation: [-24, 24], spin: [-65, 65],
      layers: [
        layer('Lofted smoke', { order: -2, rate: 13, maxParticles: 41, offset: { y: -.07 }, shape: 'circle', radius: .026, direction: 'up', spread: 33,
          life: [1, 2.5], speed: [.11, .25], size: [.12, .30], sprite: 'smoke', colors: ['#875144', '#5d5868'], colorOverLife: ['#343440'],
          gravity: { x: .03, y: -.015 }, turbulence: .044, alpha: .55, alphaCurve: 'dissipate', scaleCurve: 'grow', blend: 'source-over' }),
        layer('Heat around the base', { order: -1, rate: 8, maxParticles: 7, direction: 'up', spread: 15, life: [.28, .51], speed: [.04, .10],
          size: [.22, .37], sprite: 'glow', colors: ['#ffad31', '#df3b16'], alpha: .64, alphaCurve: 'dissipate', stretch: 1.6, rotation: [0, 0], spin: [0, 0] }),
        layer('Flying cinders', { order: 1, rate: 38, maxParticles: 64, shape: 'circle', radius: .043, direction: 'up', spread: 62, life: [.43, 1.35],
          speed: [.35, .75], size: [.003, .014], sprite: 'dot', colors: ['#fff2ba', '#ff8e27'], colorOverLife: ['#b72d14'],
          gravity: { x: 0, y: .16 }, drag: .52, turbulence: .095, trail: .095, alphaCurve: 'fadeOut' })
      ]
    }),
    makePreset('smoke-plume', 'Smoke Plume', 'weather', 'A dense rising billow has a darker base, cool rolling lobes, and thin high wisps.', ['smoke', 'plume', 'fire', 'fog'], {
      label: 'Rolling billows', duration: 5, rate: 21, maxParticles: 62, origin: { x: .46, y: .82 }, shape: 'circle', radius: .04,
      direction: 'up', spread: 28, life: [1.55, 3.5], speed: [.105, .22], size: [.096, .27], sprite: 'smoke',
      colors: ['#9caab8', '#7d8598'], colorOverLife: ['#4c596d'], gravity: { x: .032, y: -.018 }, turbulence: .055,
      alpha: .57, alphaCurve: 'dissipate', scaleCurve: 'grow', blend: 'source-over', spin: [-35, 35],
      layers: [
        layer('Dark smoke column', { order: -1, rate: 16, maxParticles: 37, shape: 'circle', radius: .025, direction: 'up', spread: 17,
          life: [.8, 2.3], speed: [.11, .22], size: [.13, .26], sprite: 'smoke', colors: ['#51474a', '#525867'], alpha: .86,
          alphaCurve: 'dissipate', scaleCurve: 'grow', blend: 'source-over', stretch: 1.2 }),
        layer('High wisps', { order: 1, rate: 9, maxParticles: 27, offset: { x: .052, y: -.23 }, shape: 'circle', radius: .048,
          direction: 'angle', angle: -55, spread: 45, life: [1.1, 2.6], speed: [.08, .17], size: [.12, .25],
          sprite: 'smoke', colors: ['#a1acb8', '#6c7895'], alpha: .30, alphaCurve: 'dissipate', scaleCurve: 'grow', blend: 'source-over', stretch: 2.0 })
      ]
    }),
    makePreset('healing-wisps', 'Healing Wisps', 'magic', 'Gold and mint wisps spiral up from a low ritual ring; soft jade light and sparse glints linger.', ['heal', 'magic', 'wisps', 'support'], {
      label: 'Rising wisps', duration: 3.2, rate: 27, maxParticles: 49, origin: { x: .5, y: .69 }, shape: 'ring', radius: .135, direction: 'swirl',
      spread: 19, life: [.9, 1.85], speed: [.045, .11], size: [.007, .016], sprite: 'glow',
      colors: ['#fffbc1', '#8dfab3'], colorOverLife: ['#35b995'], gravity: { x: 0, y: -.16 }, swirl: .23, radial: -.10, drag: .42,
      trail: .17, alphaCurve: 'dissipate', scaleCurve: 'pulse',
      layers: [
        layer('Jade aura', { order: -2, rate: 12, maxParticles: 26, shape: 'circle', radius: .12, direction: 'up', spread: 30,
          life: [.85, 1.8], speed: [.07, .20], size: [.13, .29], sprite: 'glow', colors: ['#4ceca7', '#227d62'],
          alpha: .33, alphaCurve: 'dissipate', scaleCurve: 'grow' }),
        wave('Ritual ring', '#9df3a1', { order: -1, burst: 2, life: [1, 1.5], size: [.22, .28], stretch: 3, alphaCurve: 'dissipate' }),
        layer('Gold glints', { order: 1, rate: 8, maxParticles: 21, offset: { y: -.11 }, shape: 'circle', radius: .16, direction: 'up', spread: 30,
          life: [.65, 1.45], speed: [.075, .15], size: [.009, .031], sprite: 'magic', colors: ['#fff5b6', '#9cea9c'], alpha: .75, alphaCurve: 'dissipate' })
      ]
    }),
    makePreset('arcane-vortex', 'Arcane Vortex', 'magic', 'Cyan filaments bend inward through violet haze and disappear into a dark iris with a luminous edge.', ['vortex', 'inward', 'arcane', 'implosion'], {
      label: 'Infall filaments', duration: 3.4, rate: 49, maxParticles: 82, origin: { x: .5, y: .51 }, shape: 'ring', radius: .39, direction: 'inward',
      spread: 18, life: [.56, 1.03], speed: [.22, .34], size: [.006, .016], sprite: 'glow', colors: ['#a69cff', '#79dbff'],
      colorOverLife: ['#e7fdff'], radial: -.17, swirl: .34, trail: .18, alphaCurve: 'dissipate', scaleCurve: 'pulse',
      layers: [
        layer('Violet accretion', { order: -2, rate: 30, maxParticles: 46, shape: 'ring', radius: .33, direction: 'inward', spread: 25, life: [.65, 1.3],
          speed: [.10, .19], size: [.11, .24], sprite: 'smoke', colors: ['#705bfa', '#473ab0'], alpha: .49, alphaCurve: 'dissipate',
          scaleCurve: 'grow', swirl: .3, radial: -.14 }),
        layer('Dark iris', { order: 1, rate: 9, maxParticles: 10, life: [.25, .49], speed: [0, 0], size: [.079, .095], sprite: 'soft',
          colors: ['#0b0a23', '#150d32'], blend: 'source-over', alphaCurve: 'dissipate', scaleCurve: 'pulse' }),
        layer('Live rim', { order: 2, rate: 10, maxParticles: 20, life: [.32, .78], speed: [0, 0], size: [.087, .13], sprite: 'ring',
          colors: ['#c8f5ff', '#6e72fc'], alpha: .57, alphaCurve: 'dissipate', scaleCurve: 'pulse', stretch: 1.13 })
      ]
    }),
    makePreset('ember-burst', 'Ember Burst', 'combat', 'A compact strike sheds bright ricochets, slower airborne ash and a fading heat halo.', ['ember', 'burst', 'spark', 'fire'], {
      label: 'Ricochet embers', duration: 2.1, burst: 41, maxParticles: 49, origin: { x: .5, y: .60 }, direction: 'up', spread: 220,
      life: [.34, 1.02], speed: [.22, .76], size: [.005, .016], sprite: 'dot', colors: ['#fffaaf', '#ff9a38'], colorOverLife: ['#a82e13'],
      gravity: { x: 0, y: .46 }, drag: .80, turbulence: .10, trail: .12, alphaCurve: 'fadeOut',
      layers: [
        flash('Copper strike', '#fff0b2', '#f85720', { size: [.20, .25], order: -1 }),
        layer('Heat halo', { order: -2, burst: 9, shape: 'circle', radius: .025, direction: 'up', spread: 130, life: [.36, .78],
          speed: [.048, .17], size: [.09, .24], sprite: 'smoke', colors: ['#e56527', '#793a29'], alpha: .40, alphaCurve: 'dissipate', scaleCurve: 'grow' }),
        layer('Drifting ash', { delay: .12, order: 1, burst: 18, direction: 'up', spread: 120, life: [.54, 1.5], speed: [.05, .26], size: [.006, .016],
          sprite: 'shard', colors: ['#b27855', '#624c46'], colorOverLife: ['#544d52'], alpha: .74, alphaCurve: 'dissipate', blend: 'source-over', turbulence: .07 })
      ]
    }),
    makePreset('ice-shard-burst', 'Ice Shard Burst', 'combat', 'Crystal blades break through an ice ring and a soft frost cloud, followed by starlike splinters.', ['ice', 'shards', 'burst', 'combat'], {
      label: 'Crystal blades', duration: 2.25, burst: 21, maxParticles: 25, origin: { x: .5, y: .56 }, shape: 'circle', radius: .027,
      direction: 'up', spread: 240, life: [.42, 1.10], speed: [.18, .57], size: [.024, .073],
      sprite: 'shard', colors: ['#f1ffff', '#63b7ee'], colorOverLife: ['#4772bd'], gravity: { x: 0, y: .28 }, drag: .8,
      alphaCurve: 'fadeOut', scaleCurve: 'pulse', orient: true, stretch: .56, rotation: [-24, 24], spin: [-115, 115],
      layers: [
        layer('Frost cloud', { order: -2, burst: 17, shape: 'circle', radius: .044, spread: 85, life: [.52, 1.25], speed: [.12, .31],
          size: [.12, .27], sprite: 'smoke', colors: ['#a3ddf6', '#476aa0'], alpha: .53, alphaCurve: 'dissipate', scaleCurve: 'grow', blend: 'source-over' }),
        wave('Ice pressure ring', '#afebff', { order: -1, size: [.43, .43], stretch: 1.65, alpha: .44 }),
        flash('Fracture glint', '#eeffff', '#74c7ff', { size: [.25, .3] }),
        layer('Frozen splinters', { order: 1, delay: .045, burst: 28, direction: 'up', spread: 232, life: [.30, .76],
          speed: [.28, .73], size: [.004, .014], sprite: 'spark', colors: ['#ffffff', '#7cdefc'], gravity: { x: 0, y: .35 },
          trail: .085, alphaCurve: 'dissipate' })
      ]
    }),
    makePreset('poison-bubbles', 'Poison Bubbles', 'magic', 'Translucent acidic bubbles rise from a dense vapor bed, with spores and popping glints above it.', ['poison', 'bubbles', 'toxic', 'nature'], {
      label: 'Acid bubbles', duration: 3.8, rate: 24, maxParticles: 58, origin: { x: .5, y: .79 }, shape: 'box', width: .44, height: .08,
      direction: 'up', spread: 28, life: [1.15, 2.75], speed: [.078, .19], size: [.014, .051], sprite: 'bubble',
      colors: ['#e4f88e', '#8ed74c'], colorOverLife: ['#c2f258'], turbulence: .055, gravity: { x: 0, y: -.034 },
      alpha: .88, alphaCurve: 'dissipate', scaleCurve: 'grow', blend: 'source-over', spin: [-24, 24],
      layers: [
        layer('Toxic ground vapor', { order: -1, rate: 19, maxParticles: 49, shape: 'box', width: .44, height: .09, direction: 'up', spread: 114,
          life: [1.2, 2.8], speed: [.03, .12], size: [.13, .34], sprite: 'smoke', colors: ['#8cb941', '#4b6d39'], colorOverLife: ['#334833'],
          alpha: .54, alphaCurve: 'dissipate', scaleCurve: 'grow', stretch: 1.55, blend: 'source-over' }),
        layer('Acid specks', { order: 1, offset: { y: -.12 }, rate: 16, maxParticles: 25, shape: 'box', width: .40, height: .24,
          direction: 'up', spread: 100, life: [.40, 1.25], speed: [.03, .11], size: [.003, .012], sprite: 'glow', colors: ['#e6ff92', '#7cba37'],
          alpha: .83, alphaCurve: 'dissipate' }),
        layer('Surface glints', { order: 2, offset: { y: -.26 }, rate: 6, maxParticles: 8, shape: 'box', width: .36, height: .17, life: [.16, .42],
          speed: [.022, .06], size: [.014, .025], sprite: 'ring', colors: ['#e0ff9c', '#8ef076'], alpha: .67, alphaCurve: 'fadeOut', scaleCurve: 'expand' })
      ]
    }),
    makePreset('leaf-swirl', 'Leaf Swirl', 'nature', 'Tumbling copper leaves cross distant foliage, amber dust and broad gust wisps.', ['leaves', 'nature', 'swirl', 'wind'], {
      label: 'Foreground leaves', duration: 4.3, rate: 23, maxParticles: 64, origin: { x: .49, y: .50 }, shape: 'ring', radius: .23,
      direction: 'swirl', spread: 36, life: [1.6, 3.3], speed: [.08, .17], size: [.014, .047], sprite: 'leaf',
      colors: ['#f4c069', '#bc572b'], colorOverLife: ['#b28842'], gravity: { x: .018, y: .032 }, swirl: .24, radial: -.075, drag: .39,
      turbulence: .048, alphaCurve: 'dissipate', scaleCurve: 'pulse', blend: 'source-over', spin: [-180, 180], flutter: 8.5,
      layers: [
        layer('Wind veil', { order: -2, rate: 10, maxParticles: 20, shape: 'ring', radius: .21, direction: 'swirl', spread: 25,
          life: [.7, 1.6], speed: [.06, .18], size: [.10, .22], sprite: 'smoke', colors: ['#8e765d', '#6a6261'], alpha: .23,
          alphaCurve: 'dissipate', scaleCurve: 'grow', swirl: .25, stretch: 2.2, blend: 'source-over' }),
        layer('Distant leaf fragments', { order: -1, rate: 18, maxParticles: 39, shape: 'ring', radius: .26, direction: 'swirl', spread: 35,
          life: [1.15, 2.4], speed: [.08, .19], size: [.006, .022], sprite: 'leaf', colors: ['#9da969', '#776044'], alpha: .62,
          alphaCurve: 'dissipate', swirl: .28, blend: 'source-over', flutter: 11 }),
        layer('Amber dust', { order: 1, rate: 22, maxParticles: 39, shape: 'circle', radius: .24, direction: 'swirl', spread: 70,
          life: [.75, 1.7], speed: [.085, .19], size: [.003, .010], sprite: 'glow', colors: ['#f1bf68', '#b37d37'], alpha: .45,
          alphaCurve: 'dissipate', swirl: .23 })
      ]
    }),
    makePreset('spark-nova', 'Spark Nova', 'combat', 'Needle-like bolts radiate from a hard white flash, followed by an ion ring and blue after-sparks.', ['spark', 'nova', 'lightning', 'burst'], {
      label: 'Electric needles', duration: 1.8, burst: 32, maxParticles: 40, origin: { x: .5, y: .51 }, life: [.2, .53],
      speed: [.46, 1.04], size: [.004, .013], sprite: 'dot', colors: ['#ffffff', '#a6e5ff'], colorOverLife: ['#3c84ff'],
      drag: 1.15, turbulence: .30, trail: .13, alphaCurve: 'fadeOut',
      layers: [
        layer('Ion haze', { order: -2, burst: 8, shape: 'circle', radius: .025, life: [.38, .66], speed: [.075, .32], size: [.11, .29],
          sprite: 'smoke', colors: ['#5ec7ff', '#385ce1'], alpha: .43, alphaCurve: 'dissipate', scaleCurve: 'grow' }),
        wave('Ion shock ring', '#74cfff', { order: -1, size: [.68, .68], life: [.38, .38] }),
        flash('White discharge', '#ffffff', '#649cff', { life: [.19, .19], size: [.42, .46] }),
        layer('After-sparks', { order: 1, delay: .08, burst: 21, life: [.20, .63], speed: [.22, .46], size: [.006, .014], sprite: 'spark',
          colors: ['#b9e8ff', '#4c81ff'], trail: .065, alphaCurve: 'dissipate' })
      ]
    }),
    makePreset('confetti-burst', 'Confetti Burst', 'combat', 'Warm foil and cool paper fan out after a gold flash; smaller glitter hangs in their wake.', ['confetti', 'celebration', 'burst', 'colorful'], {
      label: 'Warm metallic foil', duration: 3.15, burst: 38, maxParticles: 42, origin: { x: .5, y: .63 }, direction: 'up', spread: 128,
      life: [.93, 2], speed: [.22, .55], size: [.013, .042], sprite: 'paper', colors: ['#ffe87e', '#fa537e'],
      gravity: { x: 0, y: .26 }, drag: .72, turbulence: .10, alphaCurve: 'fadeOut', scaleCurve: 'constant',
      blend: 'source-over', spin: [-350, 350], flutter: 12,
      layers: [
        flash('Confetti pop', '#fffad4', '#e8a952', { order: -1, size: [.28, .35] }),
        layer('Cool paper ribbons', { order: 1, delay: .03, burst: 37, direction: 'up', spread: 145, life: [1, 2.25],
          speed: [.22, .51], size: [.016, .039], sprite: 'paper', colors: ['#52e6ed', '#a89bff'], gravity: { x: -.01, y: .23 },
          drag: .70, turbulence: .12, stretch: .65, scaleCurve: 'constant', blend: 'source-over', spin: [-410, 410], flutter: 15 }),
        layer('Suspended glitter', { order: 2, delay: .06, burst: 25, direction: 'up', spread: 180, life: [.55, 1.37], speed: [.14, .39],
          size: [.006, .016], sprite: 'magic', colors: ['#fff4b0', '#f6b2ec'], gravity: { x: 0, y: .13 }, trail: .065, alphaCurve: 'dissipate' })
      ]
    }),
    makePreset('dust-motes', 'Dust Motes', 'weather', 'Fine interior dust passes through a faint warm veil with a sparse, softly defocused foreground.', ['dust', 'ambient', 'motes', 'atmosphere'], {
      label: 'Fine dust', duration: 7, rate: 18, burst: 33, maxParticles: 88, shape: 'screen', direction: 'up', spread: 90,
      life: [2.6, 6.4], speed: [.014, .045], size: [.003, .009], sprite: 'dot', colors: ['#ffeac3', '#b39c7e'],
      turbulence: .018, alpha: .54, alphaCurve: 'dissipate', scaleCurve: 'pulse',
      layers: [
        layer('Airborne veil', { order: -1, rate: 3, burst: 12, maxParticles: 23, shape: 'box', width: .9, height: .8, direction: 'angle',
          angle: 155, spread: 38, life: [3.2, 6.5], speed: [.017, .05], size: [.18, .35], sprite: 'smoke', colors: ['#897154', '#544d4b'],
          alpha: .27, alphaCurve: 'dissipate', scaleCurve: 'grow', blend: 'source-over', stretch: 1.75 }),
        layer('Defocused foreground', { order: 1, rate: 6, burst: 7, maxParticles: 28, shape: 'screen', direction: 'up', spread: 100,
          life: [1.7, 4.1], speed: [.03, .07], size: [.016, .044], sprite: 'glow', colors: ['#d7bd95', '#a98661'],
          alpha: .37, alphaCurve: 'fadeInOut', scaleCurve: 'pulse', turbulence: .021 })
      ]
    }),
    makePreset('fireflies', 'Fireflies', 'nature', 'Warm fireflies pulse asynchronously above a cool night haze, with a few near-camera lights.', ['fireflies', 'ambient', 'nature', 'glow'], {
      label: 'Firefly pinlights', duration: 6, rate: 12, burst: 22, maxParticles: 59, shape: 'box', width: .88, height: .69,
      direction: 'random', spread: 0, life: [2.6, 5.1], speed: [.028, .080], size: [.014, .032], sprite: 'firefly', colors: ['#fffab3', '#cfe276'],
      colorOverLife: ['#c89538'], turbulence: .056, alphaCurve: 'dissipate', scaleCurve: 'pulse', twinkle: 4.5, trail: .13,
      layers: [
        layer('Blue hour haze', { order: -2, rate: 4, burst: 11, maxParticles: 25, offset: { y: .17 }, shape: 'box', width: .95, height: .42,
          direction: 'right', spread: 26, life: [2.6, 5.6], speed: [.018, .06], size: [.21, .45], sprite: 'glow', colors: ['#30545f', '#2b4968'],
          alpha: .39, alphaCurve: 'dissipate', scaleCurve: 'pulse', blend: 'source-over' }),
        layer('Far glimmers', { order: -1, rate: 14, burst: 20, maxParticles: 44, shape: 'screen', direction: 'random',
          life: [1.15, 2.8], speed: [.012, .034], size: [.004, .012], sprite: 'dot', colors: ['#b5db82', '#76977c'],
          alpha: .64, twinkle: 7, alphaCurve: 'dissipate' }),
        layer('Near firefly glow', { order: 1, rate: 4, maxParticles: 17, shape: 'box', width: .8, height: .51, direction: 'random',
          life: [1.85, 3.6], speed: [.06, .11], size: [.030, .069], sprite: 'firefly', colors: ['#ffed93', '#f1ba5e'],
          alpha: .72, alphaCurve: 'dissipate', twinkle: 5, turbulence: .05 })
      ]
    }),
    makePreset('water-splash', 'Water Splash', 'nature', 'A fan of heavy droplets rides over a flattened surface ripple, white spray, and low water mist.', ['water', 'impact', 'drops', 'burst'], {
      label: 'Heavy droplets', duration: 1.7, burst: 23, maxParticles: 35, origin: { x: .5, y: .76 }, shape: 'line', width: .095,
      direction: 'up', spread: 123, life: [.39, .80], speed: [.23, .62], size: [.016, .047], sprite: 'drop',
      colors: ['#e6faff', '#74b6e6'], colorOverLife: ['#5791c5'], gravity: { x: 0, y: 1.05 }, drag: .17,
      alphaCurve: 'fadeOut', orient: true, rotation: [0, 0], spin: [0, 0], stretch: .64, blend: 'source-over',
      layers: [
        wave('Surface ripple', '#82d6ff', { order: -2, size: [.28, .29], stretch: 3.4, life: [.68, .77], alpha: .67 }),
        layer('Low water mist', { order: -1, delay: .04, burst: 16, shape: 'line', width: .17, direction: 'up', spread: 129, life: [.34, .83],
          speed: [.055, .22], size: [.08, .19], sprite: 'smoke', colors: ['#b3effa', '#5990bb'], alpha: .48, alphaCurve: 'dissipate', scaleCurve: 'grow' }),
        layer('White spray', { order: 1, burst: 41, maxParticles: 47, shape: 'line', width: .075, direction: 'up', spread: 135,
          life: [.30, .64], speed: [.35, .76], size: [.004, .012], sprite: 'dot', colors: ['#f2ffff', '#a2ddf5'],
          gravity: { x: 0, y: .92 }, trail: .069, alphaCurve: 'fadeOut' })
      ]
    }),
    makePreset('underwater-bubbles', 'Underwater Bubbles', 'nature', 'Clear buoyant bubbles, blue microbubbles and a slow suspended veil give the water column depth.', ['water', 'bubble', 'buoyancy', 'ambient'], {
      label: 'Buoyant bubble rings', duration: 5, rate: 19, maxParticles: 60, origin: { x: .5, y: .95 }, shape: 'line', width: .56,
      direction: 'up', spread: 13, life: [1.65, 3.6], speed: [.10, .22], size: [.019, .082], sprite: 'bubble',
      colors: ['#c7fffc', '#6cb8d7'], colorOverLife: ['#80c9e8'], gravity: { x: 0, y: -.032 }, turbulence: .100,
      alpha: .85, alphaCurve: 'dissipate', scaleCurve: 'grow', blend: 'source-over', rotation: [-16, 16], spin: [-19, 19],
      layers: [
        layer('Suspended blue veil', { order: -2, rate: 7, maxParticles: 29, offset: { y: -.30 }, shape: 'box', width: .83, height: .45,
          direction: 'up', spread: 38, life: [1.9, 4.2], speed: [.023, .077], size: [.16, .35], sprite: 'glow',
          colors: ['#43859a', '#185978'], alpha: .28, alphaCurve: 'dissipate', scaleCurve: 'grow', blend: 'source-over' }),
        layer('Microbubble beads', { order: -1, rate: 31, maxParticles: 68, shape: 'line', width: .75, direction: 'up', spread: 34,
          life: [1.2, 2.3], speed: [.08, .19], size: [.005, .020], sprite: 'bubble', colors: ['#afeaff', '#4d99b5'], alpha: .58,
          alphaCurve: 'dissipate', scaleCurve: 'grow', turbulence: .048, blend: 'source-over' }),
        layer('Suspended flecks', { order: 1, rate: 12, maxParticles: 33, shape: 'screen', direction: 'up', spread: 74, life: [1.3, 3.25],
          speed: [.023, .071], size: [.003, .009], sprite: 'glow', colors: ['#a7e7df', '#418da3'], alpha: .54, alphaCurve: 'dissipate' })
      ]
    }),
    makePreset('projectile-trail', 'Projectile Trail', 'combat', 'A white-blue projectile head trails a tapered energy wake, cool vapor and shearing fragments.', ['projectile', 'trail', 'streak', 'combat'], {
      label: 'Ion wake', duration: 2.6, rate: 53, maxParticles: 40, origin: { x: .76, y: .48 }, shape: 'circle', radius: .013,
      direction: 'left', spread: 12, life: [.21, .54], speed: [.29, .71], size: [.010, .022], sprite: 'glow',
      colors: ['#f2ffff', '#6ccaff'], colorOverLife: ['#3d65c9'], drag: .47, turbulence: .08, trail: .12, alphaCurve: 'fadeOut',
      layers: [
        layer('Wake vapor', { order: -2, rate: 26, maxParticles: 34, shape: 'circle', radius: .018, direction: 'left', spread: 16, life: [.43, .92],
          speed: [.20, .51], size: [.105, .203], sprite: 'smoke', colors: ['#4e8fe5', '#3b477f'], alpha: .43, alphaCurve: 'dissipate', scaleCurve: 'grow', blend: 'source-over' }),
        layer('Shearing fragments', { order: -1, rate: 34, maxParticles: 34, shape: 'circle', radius: .017, direction: 'left', spread: 35,
          life: [.24, .60], speed: [.35, .78], size: [.004, .014], sprite: 'dot', colors: ['#b6efff', '#568dff'], gravity: { x: 0, y: .15 },
          trail: .083, turbulence: .13, alphaCurve: 'fadeOut' }),
        layer('Projectile head', { order: 1, rate: 28, maxParticles: 7, direction: 'left', spread: 5, life: [.08, .14], speed: [.034, .069],
          size: [.091, .12], sprite: 'glow', colors: ['#ecfeff', '#70bbff'], alpha: .61, alphaCurve: 'dissipate', stretch: 1.7, rotation: [0, 0], spin: [0, 0] })
      ]
    }),
    makePreset('footstep-dust', 'Footstep Dust', 'nature', 'A warm ground-hugging pelt of powder kicks up darker grit and leaves faint airborne dust.', ['dust', 'footstep', 'surface', 'burst'], {
      label: 'Main powder puff', duration: 1.55, burst: 18, maxParticles: 22, origin: { x: .55, y: .73 }, shape: 'box', width: .062, height: .035,
      direction: 'angle', angle: -153, spread: 68, life: [.36, .91], speed: [.095, .37], size: [.065, .18],
      sprite: 'smoke', colors: ['#c8a27a', '#886c55'], colorOverLife: ['#625654'], gravity: { x: 0, y: -.045 },
      drag: 1.85, turbulence: .067, alpha: .64, alphaCurve: 'dissipate', scaleCurve: 'grow', blend: 'source-over', stretch: 1.5,
      layers: [
        layer('Ground powder', { order: -1, burst: 13, offset: { y: .025 }, shape: 'line', width: .083, direction: 'left', spread: 24, life: [.39, .77],
          speed: [.095, .29], size: [.073, .19], sprite: 'smoke', colors: ['#ac8c72', '#6c594c'], drag: 1.35,
          alpha: .46, alphaCurve: 'dissipate', scaleCurve: 'grow', stretch: 2.4, rotation: [-12, 12], spin: [-14, 14], blend: 'source-over' }),
        layer('Kicked grit', { order: 1, burst: 21, direction: 'angle', angle: -142, spread: 83, life: [.17, .47], speed: [.12, .39],
          size: [.005, .014], sprite: 'shard', colors: ['#dec19b', '#94755f'], gravity: { x: 0, y: .62 },
          alpha: .83, alphaCurve: 'fadeOut', blend: 'source-over', spin: [-290, 290] }),
        layer('Hanging fine dust', { order: 2, delay: .09, burst: 18, direction: 'angle', angle: -135, spread: 75,
          life: [.43, 1.04], speed: [.06, .18], size: [.003, .008], sprite: 'dot', colors: ['#c6ab8b', '#9a7f69'],
          turbulence: .036, alpha: .62, alphaCurve: 'dissipate', blend: 'source-over' })
      ]
    }),
    makePreset('stone-debris', 'Stone & Wood Debris', 'combat', 'Heavy stone chips and narrow wood splinters fly through crushing dust and fine grit.', ['stone', 'wood', 'debris', 'surface'], {
      label: 'Stone chips', duration: 1.95, burst: 19, maxParticles: 25, origin: { x: .5, y: .72 }, shape: 'circle', radius: .05, direction: 'up',
      spread: 136, life: [.48, .93], speed: [.18, .56], size: [.024, .067], sprite: 'shard', colors: ['#c0c6cf', '#747c8f'],
      gravity: { x: 0, y: .87 }, drag: .33, alphaCurve: 'fadeOut', scaleCurve: 'constant', blend: 'source-over', spin: [-375, 375],
      layers: [
        layer('Fracture dust', { order: -1, burst: 21, shape: 'circle', radius: .045, direction: 'up', spread: 152, life: [.47, 1.17],
          speed: [.08, .26], size: [.07, .23], sprite: 'smoke', colors: ['#a99a92', '#5b6070'], alpha: .59, alphaCurve: 'dissipate',
          scaleCurve: 'grow', drag: 1.4, turbulence: .063, blend: 'source-over' }),
        layer('Wood splinters', { order: 1, burst: 20, shape: 'circle', radius: .037, direction: 'up', spread: 145, life: [.32, .78],
          speed: [.22, .70], size: [.014, .058], sprite: 'shard', colors: ['#e4b780', '#825239'], gravity: { x: 0, y: .85 },
          stretch: .36, spin: [-590, 590], alphaCurve: 'fadeOut', scaleCurve: 'constant', blend: 'source-over' }),
        layer('Flying grit', { order: 2, delay: .05, burst: 29, direction: 'up', spread: 151, life: [.23, .58], speed: [.22, .66],
          size: [.004, .011], sprite: 'dot', colors: ['#ece1cb', '#9c8c7a'], gravity: { x: 0, y: .70 }, alpha: .74, alphaCurve: 'fadeOut', blend: 'source-over' })
      ]
    }),
    makePreset('pollen-drift', 'Pollen Drift', 'nature', 'Sunlit yellow grains drift through warm haze with a few larger, luminous seeds near the viewer.', ['pollen', 'motes', 'nature', 'ambient'], {
      label: 'Sunlit pollen', duration: 6, rate: 25, burst: 19, maxParticles: 77, origin: { x: .44, y: .55 },
      shape: 'box', width: .85, height: .65, direction: 'angle', angle: -13, spread: 38, life: [1.65, 3.9],
      speed: [.046, .13], size: [.006, .015], sprite: 'dot', colors: ['#fff3a7', '#cda04e'],
      gravity: { x: .013, y: -.017 }, turbulence: .035, alpha: .77, alphaCurve: 'dissipate', scaleCurve: 'pulse',
      layers: [
        layer('Sun-warmed air', { order: -1, rate: 5, burst: 9, maxParticles: 25, shape: 'box', width: .9, height: .53,
          direction: 'right', spread: 24, life: [2.35, 5.5], speed: [.020, .051], size: [.16, .33], sprite: 'smoke',
          colors: ['#6d694c', '#998458'], alpha: .27, alphaCurve: 'dissipate', scaleCurve: 'grow', stretch: 1.9, blend: 'source-over' }),
        layer('Defocused golden seeds', { order: 1, rate: 8, burst: 7, maxParticles: 25, shape: 'box', width: .79, height: .53,
          direction: 'angle', angle: -13, spread: 42, life: [1.5, 3.3], speed: [.07, .17], size: [.014, .047], sprite: 'glow',
          colors: ['#fff1a6', '#d3a455'], alpha: .42, alphaCurve: 'fadeInOut', scaleCurve: 'pulse', turbulence: .045 })
      ]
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
