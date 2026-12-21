/* ASSET BOOK · playable gameplay prototypes
   Zero-dependency Canvas game loops. Logical stage: 320×180. */
(function (global) {
  'use strict';

  var W = 320;
  var H = 180;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function dist(ax, ay, bx, by) {
    var dx = bx - ax;
    var dy = by - ay;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function angleDiff(a, b) {
    var d = (b - a + Math.PI) % (Math.PI * 2) - Math.PI;
    return d < -Math.PI ? d + Math.PI * 2 : d;
  }
  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  function hitRect(x, y, w, h, r) {
    return x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y;
  }
  function emptyInput() {
    return { left: false, right: false, up: false, down: false, jump: false, action: false, fire: false, shift: false, pointer: false, mouseX: W / 2, mouseY: H / 2, mouseDX: 0, auto: false, pressed: {} };
  }
  function press(input, key) {
    input.pressed = input.pressed || {};
    input.pressed[key] = true;
    input[key] = true;
  }
  function clearEnd(ctx, color) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, color || '#07101c');
    g.addColorStop(1, '#04060b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  function text(ctx, value, x, y, color, align, size) {
    ctx.fillStyle = color || '#f3efe4';
    ctx.font = '700 ' + (size || 7) + 'px monospace';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(value, x, y);
  }
  function bar(ctx, x, y, w, h, pct, fill, back) {
    ctx.fillStyle = back || '#141821';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill || '#7fd7c4';
    ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * clamp(pct, 0, 1)), h - 2);
    ctx.strokeStyle = 'rgba(255,255,255,.18)';
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* -------------------------------------------------------- three loader -- */
  var THREE = null;
  var threeFailed = false;
  var threeLoading = false;
  var threeQueue = [];
  function loadThree() {
    if (THREE || threeLoading || threeFailed) return;
    threeLoading = true;
    try {
      var scriptEl = typeof document !== 'undefined' ? document.currentScript : null;
      if (!scriptEl && typeof document !== 'undefined') {
        var scripts = document.getElementsByTagName('script');
        for (var i = scripts.length - 1; i >= 0; i--) {
          if ((scripts[i].src || '').indexOf('gameplay.js') >= 0) {
            scriptEl = scripts[i];
            break;
          }
        }
      }
      var base = scriptEl && scriptEl.src ? scriptEl.src : (typeof location !== 'undefined' ? location.href : '');
      var url = new URL('../../vendor/three.module.js', base).href;
      import(url).then(function (mod) {
        THREE = mod;
        threeLoading = false;
        threeQueue.splice(0).forEach(function (cb) { cb(mod); });
      }).catch(function () {
        threeLoading = false;
        threeFailed = true;
      });
    } catch (err) {
      threeLoading = false;
      threeFailed = true;
    }
  }
  function withThree(cb) {
    if (THREE) {
      cb(THREE);
      return true;
    }
    if (!threeFailed) {
      threeQueue.push(cb);
      loadThree();
    }
    return false;
  }
  function threeShell() {
    var shell = { ready: false, gl: null, renderer: null, scene: null, camera: null };
    if (typeof document === 'undefined') return shell;
    withThree(function () {
      try {
        shell.gl = document.createElement('canvas');
        shell.gl.width = W;
        shell.gl.height = H;
        shell.renderer = new THREE.WebGLRenderer({ canvas: shell.gl, antialias: true, preserveDrawingBuffer: true });
        shell.renderer.setPixelRatio(1);
        shell.renderer.setSize(W, H, false);
        shell.scene = new THREE.Scene();
        shell.camera = new THREE.PerspectiveCamera(66, W / H, 0.1, 400);
        shell.ready = true;
        if (shell.build) shell.build();
      } catch (err) {
        shell.failed = true;
      }
    });
    return shell;
  }
  function blit3d(ctx, shell) {
    if (!shell.ready || !shell.renderer) {
      clearEnd(ctx, '#0a0d16');
      text(ctx, threeFailed || shell.failed ? '3D unavailable on this device' : 'loading 3D…', W / 2, H / 2 - 4, '#9db8ff', 'center');
      return false;
    }
    shell.renderer.render(shell.scene, shell.camera);
    ctx.drawImage(shell.gl, 0, 0, W, H);
    return true;
  }

  /* ---------------------------------------------------------- platformer -- */
  function createPlatformer() {
    var worldW = 700;
    var platforms = [
      { x: 0, y: 156, w: 150, h: 24 }, { x: 176, y: 145, w: 76, h: 35 },
      { x: 282, y: 132, w: 70, h: 48 }, { x: 380, y: 149, w: 86, h: 31 },
      { x: 494, y: 132, w: 62, h: 48 }, { x: 580, y: 116, w: 102, h: 64 },
      { x: 102, y: 112, w: 42, h: 8 }, { x: 238, y: 101, w: 48, h: 8 },
      { x: 350, y: 105, w: 40, h: 8 }, { x: 458, y: 91, w: 42, h: 8 }
    ];
    var spikeList = [
      { x: 155, y: 168, w: 20, h: 12 }, { x: 255, y: 168, w: 24, h: 12 },
      { x: 468, y: 168, w: 23, h: 12 }
    ];
    var coinBase = [
      { x: 113, y: 100 }, { x: 127, y: 100 }, { x: 249, y: 89 }, { x: 270, y: 89 },
      { x: 360, y: 93 }, { x: 470, y: 79 }, { x: 610, y: 101 }, { x: 638, y: 101 }
    ];
    var s;
    function reset() {
      s = { x: 14, y: 130, vx: 0, vy: 0, w: 9, h: 13, onGround: false, cam: 0, coins: 0, time: 0, endTime: 0, dead: false, win: false, jumpWas: false, shiftWas: false, coyote: 0, facing: 1, dashTime: 0, dashDir: 1, dashCooldown: 0, airDashes: 1, particles: [] };
      coinBase.forEach(function (c) { c.taken = false; });
    }
    function collideAxis(axis) {
      for (var i = 0; i < platforms.length; i++) {
        var p = platforms[i];
        if (!hitRect(s.x, s.y, s.w, s.h, p)) continue;
        if (axis === 'x') {
          if (s.vx > 0) s.x = p.x - s.w;
          else if (s.vx < 0) s.x = p.x + p.w;
          s.vx = 0;
        } else {
          if (s.vy > 0) {
            s.y = p.y - s.h;
            s.onGround = true;
            s.coyote = 0.09;
          } else if (s.vy < 0) {
            s.y = p.y + p.h;
          }
          s.vy = 0;
        }
      }
    }
    function burst(x, y, color, count, speed) {
      for (var i = 0; i < count; i++) {
        var a = (i / count) * Math.PI * 2 + Math.random() * 0.45;
        var v = speed * (0.45 + Math.random() * 0.75);
        s.particles.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 18, life: 0.45 + Math.random() * 0.25, max: 0.7, color: color, size: 1 + Math.random() * 1.5 });
      }
    }
    function updateParticles(dt) {
      for (var i = s.particles.length - 1; i >= 0; i--) {
        var p = s.particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        if (p.life <= 0) s.particles.splice(i, 1);
      }
    }
    function update(dt, input) {
      input = input || emptyInput();
      updateParticles(dt);
      if (s.dead || s.win) {
        s.endTime += dt;
        if ((input.auto && s.endTime > 1.2) || input.pressed.action) reset();
        return;
      }
      s.time += dt;
      if (input.auto) {
        input.right = true;
        input.left = false;
        var aheadX = s.x + 20;
        var floorAhead = platforms.some(function (p) { return aheadX >= p.x && aheadX <= p.x + p.w && s.y + s.h <= p.y + 10 && s.y + s.h >= p.y - 20; });
        var coinAhead = coinBase.some(function (c) { return !c.taken && c.x > s.x && c.x < s.x + 55 && c.y < s.y; });
        input.jump = (!floorAhead && s.onGround) || (coinAhead && s.onGround && Math.random() < 0.08);
        input.pressed.jump = input.jump && !s.jumpWas;
      }
      var move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (move) s.facing = move;
      s.dashCooldown = Math.max(0, s.dashCooldown - dt);
      var wantsDash = !!input.shift;
      if ((input.pressed.shift || (wantsDash && !s.shiftWas)) && s.dashCooldown <= 0 && s.dashTime <= 0 && (s.onGround || s.airDashes > 0)) {
        s.dashDir = move || s.facing;
        s.dashTime = 0.14;
        s.dashCooldown = 0.36;
        if (!s.onGround) {
          s.airDashes -= 1;
          if (s.vy > 18) s.vy = 18;
        }
        burst(s.x + s.w / 2 - s.dashDir * 5, s.y + s.h / 2, '#65d6c8', 9, 55);
      }
      s.shiftWas = wantsDash;
      if (s.dashTime > 0) {
        s.dashTime -= dt;
        s.vx = s.dashDir * 225;
        s.vy += 650 * 0.18 * dt;
      } else {
        s.vx += move * 680 * dt;
        if (!move) s.vx *= Math.pow(0.001, dt);
        s.vx = clamp(s.vx, -96, 96);
        s.vy += 650 * dt;
      }
      var wantsJump = input.jump || input.action || input.up;
      if ((input.pressed.jump || input.pressed.action || input.pressed.up || (wantsJump && !s.jumpWas)) && (s.onGround || s.coyote > 0)) {
        s.vy = -258;
        s.onGround = false;
        s.coyote = 0;
      }
      s.jumpWas = wantsJump;
      s.coyote = Math.max(0, s.coyote - dt);
      s.vy = Math.min(360, s.vy);
      s.x += s.vx * dt;
      s.x = clamp(s.x, 0, worldW - s.w);
      collideAxis('x');
      s.onGround = false;
      s.y += s.vy * dt;
      collideAxis('y');
      if (s.onGround) s.airDashes = 1;
      coinBase.forEach(function (c) {
        if (!c.taken && dist(s.x + s.w / 2, s.y + s.h / 2, c.x, c.y) < 12) {
          c.taken = true;
          s.coins += 1;
          burst(c.x, c.y, '#f2cf73', 12, 62);
        }
      });
      var playerRect = { x: s.x + 1, y: s.y + 2, w: s.w - 2, h: s.h - 2 };
      if (spikeList.some(function (sp) { return overlap(playerRect, sp); }) || s.y > 190) s.dead = true;
      if (s.x > 648 && s.y < 120 && s.coins >= 8) s.win = true;
      var target = clamp(s.x - 105, 0, worldW - W);
      s.cam = lerp(s.cam, target, Math.min(1, dt * 8));
    }
    function draw(ctx) {
      clearEnd(ctx, '#0a1022');
      ctx.save();
      ctx.translate(-s.cam * 0.22, 0);
      for (var st = 0; st < 42; st++) {
        ctx.fillStyle = st % 3 ? 'rgba(127,215,196,.25)' : 'rgba(231,195,125,.35)';
        ctx.fillRect((st * 67) % 760, 12 + (st * 31) % 82, 1.5, 1.5);
      }
      ctx.restore();
      ctx.save();
      ctx.translate(-Math.round(s.cam), 0);
      ctx.fillStyle = '#11182a';
      ctx.fillRect(-30, 168, worldW + 80, 20);
      platforms.forEach(function (p) {
        var g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
        g.addColorStop(0, '#31424f');
        g.addColorStop(0.16, '#243340');
        g.addColorStop(1, '#111923');
        ctx.fillStyle = g;
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = '#65d6c8';
        ctx.fillRect(p.x, p.y, p.w, 2);
        ctx.fillStyle = 'rgba(255,255,255,.08)';
        for (var x = p.x + 7; x < p.x + p.w; x += 17) ctx.fillRect(x, p.y + 5, 2, 2);
      });
      spikeList.forEach(function (sp) {
        ctx.fillStyle = '#e0715c';
        for (var i = 0; i < sp.w; i += 8) {
          ctx.beginPath();
          ctx.moveTo(sp.x + i, sp.y + sp.h);
          ctx.lineTo(sp.x + i + 4, sp.y);
          ctx.lineTo(sp.x + i + 8, sp.y + sp.h);
          ctx.closePath();
          ctx.fill();
        }
      });
      coinBase.forEach(function (c) {
        if (c.taken) return;
        var bob = Math.sin(s.time * 5 + c.x) * 2;
        ctx.fillStyle = '#f2cf73';
        ctx.beginPath();
        ctx.arc(c.x, c.y + bob, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff0ae';
        ctx.fillRect(c.x - 1, c.y + bob - 2, 2, 4);
      });
      ctx.fillStyle = '#f2cf73';
      ctx.fillRect(660, 88, 4, 28);
      ctx.fillStyle = 'rgba(242,207,115,.28)';
      ctx.beginPath();
      ctx.arc(662, 87, 9 + Math.sin(s.time * 4) * 2, 0, Math.PI * 2);
      ctx.fill();
      s.particles.forEach(function (p) {
        ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      });
      ctx.globalAlpha = 1;
      if (s.dashTime > 0) {
        ctx.fillStyle = 'rgba(101,214,200,.24)';
        ctx.fillRect(s.x - s.dashDir * 18, s.y + 3, 22, 7);
      }
      var px = s.x;
      var py = s.y;
      ctx.fillStyle = '#101015';
      ctx.fillRect(px + 2, py + 4, 7, 9);
      ctx.fillStyle = '#65d6c8';
      ctx.fillRect(px + 1, py + 2, 7, 7);
      ctx.fillStyle = '#efeee9';
      ctx.fillRect(px + (s.vx < -1 ? 2 : 5), py + 4, 2, 2);
      ctx.fillStyle = '#2a2434';
      ctx.fillRect(px + 2, py + 11, 3, 2);
      ctx.fillRect(px + 6, py + 11, 3, 2);
      ctx.restore();
      ctx.fillStyle = 'rgba(4,7,12,.72)';
      roundRect(ctx, 7, 7, 105, 18, 5);
      ctx.fill();
      text(ctx, '◆ ' + s.coins + '/8', 13, 12, '#f2cf73');
      text(ctx, Math.floor(s.time) + 's', 76, 12, '#9db8ff');
      if (s.dead || s.win) {
        ctx.fillStyle = 'rgba(0,0,0,.45)';
        ctx.fillRect(0, 0, W, H);
        text(ctx, s.win ? 'CAVERN CLEAR!' : 'TRY AGAIN', W / 2, 76, s.win ? '#f2cf73' : '#e0715c', 'center', 12);
      }
    }
    reset();
    return { update: update, draw: draw, reset: reset, status: function () { return s.win ? 'completed' : s.dead ? 'failed' : 'running'; } };
  }

  /* -------------------------------------------------------------- racing -- */
  function createRacing() {
    var pts = [
      [48, 96], [67, 53], [126, 30], [207, 35], [260, 65],
      [278, 113], [239, 150], [161, 158], [84, 145], [43, 119]
    ];
    var seg = [];
    var totalLen = 0;
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i];
      var b = pts[(i + 1) % pts.length];
      var len = dist(a[0], a[1], b[0], b[1]);
      seg.push({ a: a, b: b, len: len, start: totalLen });
      totalLen += len;
    }
    var s;
    function reset() {
      var p = pts[0];
      var q = pts[1];
      s = { x: p[0], y: p[1], vx: 0, vy: 0, angle: Math.atan2(q[1] - p[1], q[0] - p[0]), speed: 0, progress: 0, lastProgress: 0, checkpoint: 0, lap: 1, lapTime: 0, best: 0, offroad: false, drifting: false, time: 0, endTime: 0, finished: false, camX: p[0], camY: p[1], zoom: 2.05 };
    }
    function nearest(x, y) {
      var best = { d: Infinity, along: 0, index: 0, x: x, y: y };
      seg.forEach(function (sg, index) {
        var ax = sg.a[0];
        var ay = sg.a[1];
        var bx = sg.b[0];
        var by = sg.b[1];
        var dx = bx - ax;
        var dy = by - ay;
        var t = clamp(((x - ax) * dx + (y - ay) * dy) / (sg.len * sg.len), 0, 1);
        var px = ax + dx * t;
        var py = ay + dy * t;
        var d = dist(x, y, px, py);
        if (d < best.d) best = { d: d, along: sg.start + sg.len * t, index: index, x: px, y: py };
      });
      return best;
    }
    function update(dt, input) {
      input = input || emptyInput();
      if (s.finished) {
        s.endTime += dt;
        if ((input.auto && s.endTime > 1.8) || input.pressed.action) reset();
        return;
      }
      s.time += dt;
      s.lapTime += dt;
      var near = nearest(s.x, s.y);
      s.progress = near.along;
      var progressDelta = s.progress - s.lastProgress;
      if (progressDelta > totalLen / 2) progressDelta -= totalLen;
      if (progressDelta < -totalLen / 2) progressDelta += totalLen;
      if (progressDelta > 0 && s.checkpoint < 3) {
        var marker = totalLen * (s.checkpoint + 1) / 4;
        if (s.lastProgress <= marker && s.progress >= marker) s.checkpoint += 1;
      }
      if (s.lastProgress > totalLen * 0.78 && s.progress < totalLen * 0.2 && s.speed > 8 && s.checkpoint >= 3) {
        if (!s.best || s.lapTime < s.best) s.best = s.lapTime;
        s.lap += 1;
        s.lapTime = 0;
        s.checkpoint = 0;
        if (s.lap > 3) s.finished = true;
      }
      s.lastProgress = s.progress;
      if (input.auto) {
        var target = pts[(near.index + 2) % pts.length];
        var want = Math.atan2(target[1] - s.y, target[0] - s.x);
        var diff = angleDiff(s.angle, want);
        input.left = diff < -0.08;
        input.right = diff > 0.08;
        input.up = true;
        input.down = false;
        input.shift = Math.abs(diff) > 0.72 && Math.abs(s.speed) > 38;
      }
      var steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      var oldFx = Math.cos(s.angle);
      var oldFy = Math.sin(s.angle);
      var oldForwardSpeed = s.vx * oldFx + s.vy * oldFy;
      var drifting = !!input.shift && Math.abs(oldForwardSpeed) > 24 && steer !== 0;
      s.angle += steer * clamp(Math.abs(oldForwardSpeed) / 55, 0.25, 1) * (drifting ? 2.15 : 1.55) * dt * (oldForwardSpeed < 0 ? -1 : 1);
      var fx = Math.cos(s.angle);
      var fy = Math.sin(s.angle);
      var forwardSpeed = s.vx * fx + s.vy * fy;
      var lateralSpeed = -s.vx * fy + s.vy * fx;
      var accel = input.up ? 74 : input.down ? -58 : 0;
      forwardSpeed += accel * dt;
      forwardSpeed *= Math.pow(near.d > 20 ? 0.12 : 0.55, dt);
      forwardSpeed = clamp(forwardSpeed, -35, near.d > 20 ? 54 : 105);
      lateralSpeed *= Math.pow(drifting ? 0.9 : 0.08, dt * 60);
      s.vx = fx * forwardSpeed - fy * lateralSpeed;
      s.vy = fy * forwardSpeed + fx * lateralSpeed;
      s.speed = forwardSpeed;
      s.drifting = drifting;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.x = clamp(s.x, 16, W - 16);
      s.y = clamp(s.y, 15, H - 12);
      s.offroad = near.d > 20;
      var camK = Math.min(1, dt * 4.5);
      var viewW = W / s.zoom;
      var viewH = H / s.zoom;
      s.camX += (clamp(s.x + Math.cos(s.angle) * 14, viewW / 2 - 12, W - viewW / 2 + 12) - s.camX) * camK;
      s.camY += (clamp(s.y + Math.sin(s.angle) * 14, viewH / 2 - 12, H - viewH / 2 + 12) - s.camY) * camK;
    }
    function trackPath(ctx) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i <= pts.length; i++) {
        var p = pts[i % pts.length];
        ctx.lineTo(p[0], p[1]);
      }
      ctx.closePath();
    }
    function draw(ctx) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#101927');
      g.addColorStop(1, '#07120f');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.scale(s.zoom, s.zoom);
      ctx.translate(-s.camX, -s.camY);
      ctx.fillStyle = 'rgba(143,227,167,.08)';
      for (var i = 0; i < 55; i++) ctx.fillRect((i * 53) % W, (i * 37) % H, 0.7, 0.7);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      trackPath(ctx);
      ctx.strokeStyle = '#101014';
      ctx.lineWidth = 45;
      ctx.stroke();
      trackPath(ctx);
      ctx.strokeStyle = '#343945';
      ctx.lineWidth = 35;
      ctx.stroke();
      trackPath(ctx);
      ctx.strokeStyle = '#222733';
      ctx.lineWidth = 29;
      ctx.stroke();
      ctx.setLineDash([7, 8]);
      trackPath(ctx);
      ctx.strokeStyle = 'rgba(255,255,255,.18)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.save();
      ctx.translate(pts[0][0], pts[0][1]);
      ctx.rotate(Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]) + Math.PI / 2);
      for (var c = -12; c < 12; c += 6) {
        ctx.fillStyle = (c / 6) % 2 ? '#efeee9' : '#111';
        ctx.fillRect(c, -2, 6, 4);
      }
      ctx.restore();
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      if (s.drifting) {
        ctx.fillStyle = 'rgba(157,184,255,.32)';
        ctx.fillRect(-22, -7, 14, 2);
        ctx.fillRect(-22, 5, 14, 2);
        ctx.fillStyle = 'rgba(239,238,233,.16)';
        ctx.fillRect(-29, -8, 8, 3);
        ctx.fillRect(-29, 6, 8, 3);
      }
      ctx.fillStyle = s.offroad ? '#8a4d3e' : '#e7c37d';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-7, -5);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-7, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#65d6c8';
      ctx.fillRect(-2, -3, 5, 6);
      if (s.speed > 55) {
        ctx.fillStyle = 'rgba(255,111,94,.55)';
        ctx.fillRect(-12, -2, 5, 4);
      }
      ctx.restore();
      ctx.restore();
      ctx.save();
      ctx.translate(W - 84, 8);
      ctx.scale(0.24, 0.24);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      trackPath(ctx);
      ctx.strokeStyle = 'rgba(16,16,20,.85)';
      ctx.lineWidth = 45;
      ctx.stroke();
      trackPath(ctx);
      ctx.strokeStyle = 'rgba(231,195,125,.55)';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.fillStyle = '#65d6c8';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(4,7,12,.72)';
      roundRect(ctx, 7, 7, 111, 27, 5);
      ctx.fill();
      text(ctx, 'LAP ' + Math.min(3, s.lap) + '/3', 13, 12, '#f2cf73');
      text(ctx, s.lapTime.toFixed(1) + 's', 13, 23, '#9db8ff');
      if (s.best) text(ctx, 'BEST ' + s.best.toFixed(1), 65, 23, '#65d6c8');
      if (s.finished) {
        ctx.fillStyle = 'rgba(0,0,0,.42)';
        ctx.fillRect(0, 0, W, H);
        text(ctx, 'RACE COMPLETE', W / 2, 77, '#f2cf73', 'center', 12);
      }
    }
    reset();
    return { update: update, draw: draw, reset: reset, status: function () { return s.finished ? 'completed' : 'running'; } };
  }

  /* ----------------------------------------------------------------- rpg -- */
  function createRpg() {
    var s;
    function reset() {
      s = {
        party: [
          { name: 'KNIGHT', hp: 94, maxHp: 94, mp: 12, maxMp: 12, power: 13, skillCost: 4, skillPower: 22, x: 62, y: 104, color: '#65d6c8', defending: false },
          { name: 'MAGE', hp: 70, maxHp: 70, mp: 26, maxMp: 26, power: 8, skillCost: 5, skillPower: 25, x: 96, y: 116, color: '#c99bff', defending: false }
        ],
        enemies: [
          { name: 'ORC', hp: 84, maxHp: 84, power: 11, x: 218, y: 88, color: '#b85f55', size: 1.15 },
          { name: 'IMP', hp: 52, maxHp: 52, power: 8, x: 262, y: 106, color: '#c975b8', size: 0.82 },
          { name: 'SLIME', hp: 64, maxHp: 64, power: 7, x: 214, y: 126, color: '#8fe3a7', size: 0.95 }
        ],
        potions: 3, menu: 0, target: 0, turn: 0, enemyIndex: 0, phase: 'menu', timer: 0, time: 0,
        message: 'Choose an action for Knight', floats: [], shake: 0, winner: '', autoClock: 0.4
      };
    }
    function livingParty() {
      return s.party.filter(function (hero) { return hero.hp > 0; });
    }
    function livingEnemies() {
      return s.enemies.filter(function (enemy) { return enemy.hp > 0; });
    }
    function normalizeTarget() {
      if (s.enemies[s.target] && s.enemies[s.target].hp > 0) return;
      for (var i = 0; i < s.enemies.length; i++) {
        if (s.enemies[i].hp > 0) {
          s.target = i;
          return;
        }
      }
    }
    function cycleTarget(dir) {
      var alive = [];
      for (var i = 0; i < s.enemies.length; i++) if (s.enemies[i].hp > 0) alive.push(i);
      if (!alive.length) return;
      normalizeTarget();
      var pos = alive.indexOf(s.target);
      s.target = alive[(pos + dir + alive.length) % alive.length];
    }
    function damage(entity, amount, x, y, color) {
      entity.hp = Math.max(0, entity.hp - amount);
      s.floats.push({ text: String(amount), x: x, y: y, vy: -18, life: 1, color: color || '#ffe6c2' });
      s.shake = 0.22;
    }
    function finishIfNeeded() {
      if (!livingEnemies().length) {
        s.winner = 'player';
        s.phase = 'over';
        s.message = 'Victory! The dungeon is safe.';
      } else if (!livingParty().length) {
        s.winner = 'enemy';
        s.phase = 'over';
        s.message = 'Defeat — press action to retry.';
      }
    }
    function firstLivingHero() {
      for (var i = 0; i < s.party.length; i++) if (s.party[i].hp > 0) return i;
      return 0;
    }
    function beginPlayerTurn() {
      s.turn = firstLivingHero();
      s.phase = 'menu';
      normalizeTarget();
      s.message = 'Choose an action for ' + s.party[s.turn].name.toLowerCase();
    }
    function advanceTurn() {
      for (var i = s.turn + 1; i < s.party.length; i++) {
        if (s.party[i].hp > 0) {
          s.turn = i;
          s.phase = 'menu';
          s.message = 'Choose an action for ' + s.party[i].name.toLowerCase();
          return;
        }
      }
      s.enemyIndex = 0;
      s.phase = 'enemyWait';
      s.timer = 0.58;
    }
    function actionLabel(index, hero) {
      if (index === 0) return 'ATTACK';
      if (index === 1) return hero && hero.name === 'MAGE' ? 'FIRE 5MP' : 'SLASH 4MP';
      if (index === 2) return 'DEFEND';
      return 'POTION ×' + s.potions;
    }
    function playerAction(index) {
      if (s.phase !== 'menu') return;
      var hero = s.party[s.turn];
      if (!hero || hero.hp <= 0) {
        advanceTurn();
        return;
      }
      normalizeTarget();
      var target = s.enemies[s.target];
      if (!target || target.hp <= 0) return;
      hero.defending = false;
      if (index === 0) {
        damage(target, hero.power + Math.floor(Math.random() * 6), target.x, target.y - 24, hero.name === 'MAGE' ? '#c99bff' : '#ffe6c2');
        s.message = hero.name + ' attacks ' + target.name.toLowerCase() + '!';
      } else if (index === 1) {
        if (hero.mp < hero.skillCost) {
          s.message = 'Not enough MP.';
          return;
        }
        hero.mp -= hero.skillCost;
        damage(target, hero.skillPower + Math.floor(Math.random() * 8), target.x, target.y - 30, hero.name === 'MAGE' ? '#ff9c4a' : '#f2cf73');
        s.message = hero.name === 'MAGE' ? 'Firebolt erupts!' : 'Power slash lands!';
      } else if (index === 2) {
        hero.defending = true;
        hero.mp = Math.min(hero.maxMp, hero.mp + 3);
        s.message = hero.name + ' guards · MP restored.';
      } else if (index === 3) {
        if (!s.potions || hero.hp >= hero.maxHp) {
          s.message = 'No useful potion.';
          return;
        }
        s.potions -= 1;
        var heal = 30;
        hero.hp = Math.min(hero.maxHp, hero.hp + heal);
        s.floats.push({ text: '+' + heal, x: hero.x, y: hero.y - 20, vy: -16, life: 1, color: '#8fe3a7' });
        s.message = hero.name + ' drinks a potion.';
      }
      finishIfNeeded();
      if (s.phase !== 'over') advanceTurn();
    }
    function enemyAction() {
      while (s.enemyIndex < s.enemies.length && s.enemies[s.enemyIndex].hp <= 0) s.enemyIndex += 1;
      if (s.enemyIndex >= s.enemies.length) {
        s.party.forEach(function (hero) { hero.defending = false; });
        beginPlayerTurn();
        return;
      }
      var enemy = s.enemies[s.enemyIndex];
      var candidates = livingParty();
      if (!candidates.length) {
        finishIfNeeded();
        return;
      }
      var victim = candidates[Math.floor(Math.random() * candidates.length)];
      var raw = enemy.power + Math.floor(Math.random() * 6);
      var amount = victim.defending ? Math.ceil(raw * 0.38) : raw;
      damage(victim, amount, victim.x, victim.y - 22, '#e0715c');
      s.message = enemy.name + ' hits ' + victim.name.toLowerCase() + (victim.defending ? ' through guard.' : '!');
      victim.defending = false;
      finishIfNeeded();
      s.enemyIndex += 1;
      if (s.phase !== 'over') s.timer = 0.52;
    }
    function update(dt, input) {
      input = input || emptyInput();
      s.time += dt;
      s.floats.forEach(function (f) {
        f.y += f.vy * dt;
        f.life -= dt;
      });
      s.floats = s.floats.filter(function (f) { return f.life > 0; });
      s.shake = Math.max(0, s.shake - dt);
      if (s.phase === 'over') {
        s.timer += dt;
        if ((input.auto && s.timer > 1.4) || input.pressed.action) reset();
        return;
      }
      if (s.phase === 'enemyWait') {
        s.timer -= dt;
        if (s.timer <= 0) enemyAction();
        return;
      }
      normalizeTarget();
      if (input.auto) {
        s.autoClock -= dt;
        if (s.autoClock <= 0) {
          var best = -1;
          livingEnemies().forEach(function (enemy) {
            var index = s.enemies.indexOf(enemy);
            if (best < 0 || enemy.hp < s.enemies[best].hp) best = index;
          });
          if (best >= 0) s.target = best;
          var hero = s.party[s.turn];
          var pick = hero.hp < 34 && s.potions ? 3 : hero.mp >= hero.skillCost && Math.random() < 0.7 ? 1 : hero.hp < 48 && Math.random() < 0.18 ? 2 : 0;
          playerAction(pick);
          s.autoClock = 0.78;
        }
        return;
      }
      if (input.pressed.left) cycleTarget(-1);
      if (input.pressed.right) cycleTarget(1);
      if (input.pressed.up) s.menu = (s.menu + 3) % 4;
      if (input.pressed.down) s.menu = (s.menu + 1) % 4;
      if (input.pressed.action) playerAction(s.menu);
    }
    function drawHero(ctx, x, y, color, active, dead) {
      ctx.save();
      ctx.translate(x, y);
      if (dead) ctx.globalAlpha = 0.32;
      ctx.fillStyle = 'rgba(0,0,0,.32)';
      ctx.beginPath();
      ctx.ellipse(0, 18, 19, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      if (active) {
        ctx.strokeStyle = '#f2cf73';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 18, 22, 8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = color;
      ctx.fillRect(-8, -5, 16, 22);
      ctx.fillStyle = '#f2d1a4';
      ctx.fillRect(-6, -17, 12, 12);
      ctx.fillStyle = '#242833';
      ctx.fillRect(-8, -19, 16, 5);
      ctx.fillStyle = '#dfe3ec';
      ctx.fillRect(9, -5, 3, 25);
      ctx.restore();
    }
    function drawEnemy(ctx, enemy, selected) {
      ctx.save();
      ctx.translate(enemy.x, enemy.y);
      ctx.scale(enemy.size, enemy.size);
      if (enemy.hp <= 0) ctx.globalAlpha = 0.24;
      ctx.fillStyle = 'rgba(0,0,0,.34)';
      ctx.beginPath();
      ctx.ellipse(0, 20, 21, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      if (selected && enemy.hp > 0) {
        ctx.fillStyle = '#f2cf73';
        ctx.beginPath();
        ctx.moveTo(0, -31 - Math.sin(s.time * 7) * 3);
        ctx.lineTo(-5, -23);
        ctx.lineTo(5, -23);
        ctx.closePath();
        ctx.fill();
      }
      if (enemy.name === 'SLIME') {
        ctx.fillStyle = enemy.color;
        ctx.beginPath();
        ctx.arc(0, 5, 14, Math.PI, 0);
        ctx.lineTo(14, 18);
        ctx.lineTo(-14, 18);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#102014';
        ctx.fillRect(-6, 2, 3, 3);
        ctx.fillRect(5, 2, 3, 3);
      } else {
        ctx.fillStyle = enemy.color;
        ctx.fillRect(-9, -5, 18, 23);
        ctx.fillStyle = '#d9a47e';
        ctx.fillRect(-6, -17, 12, 12);
        ctx.fillStyle = '#211923';
        ctx.fillRect(-8, -20, 16, 5);
        if (enemy.name === 'IMP') {
          ctx.fillStyle = '#f2cf73';
          ctx.fillRect(-10, -23, 5, 5);
          ctx.fillRect(5, -23, 5, 5);
        }
      }
      ctx.restore();
    }
    function draw(ctx) {
      clearEnd(ctx, '#150f1d');
      var shakeX = s.shake ? Math.sin(s.time * 80) * s.shake * 8 : 0;
      ctx.save();
      ctx.translate(shakeX, 0);
      ctx.fillStyle = 'rgba(231,195,125,.08)';
      for (var i = 0; i < 8; i++) ctx.fillRect(18 + i * 38, 28 + (i % 3) * 8, 3, 78);
      s.party.forEach(function (hero, index) {
        drawHero(ctx, hero.x, hero.y, hero.color, s.phase === 'menu' && index === s.turn, hero.hp <= 0);
      });
      s.enemies.forEach(function (enemy, index) {
        drawEnemy(ctx, enemy, index === s.target);
      });
      if (s.phase === 'enemyWait') {
        var enemy = s.enemies[Math.min(s.enemyIndex, s.enemies.length - 1)];
        if (enemy && enemy.hp > 0) {
          ctx.globalAlpha = 0.45 + Math.sin(s.time * 20) * 0.2;
          ctx.fillStyle = '#ff9c4a';
          ctx.beginPath();
          ctx.arc(enemy.x - 16, enemy.y - 24, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      ctx.restore();
      s.floats.forEach(function (f) {
        ctx.globalAlpha = clamp(f.life, 0, 1);
        text(ctx, f.text, f.x, f.y, f.color, 'center', 10);
        ctx.globalAlpha = 1;
      });
      ctx.fillStyle = 'rgba(4,7,12,.78)';
      roundRect(ctx, 8, 7, 151, 47, 5);
      ctx.fill();
      s.party.forEach(function (hero, index) {
        var y = 12 + index * 19;
        text(ctx, hero.name, 14, y, hero.color);
        bar(ctx, 57, y + 1, 82, 5, hero.hp / hero.maxHp, '#8fe3a7');
        bar(ctx, 57, y + 9, 82, 4, hero.mp / hero.maxMp, '#74b7ff');
      });
      s.enemies.forEach(function (enemy) {
        if (enemy.hp <= 0) return;
        text(ctx, enemy.name, enemy.x, enemy.y - 47, enemy.color, 'center', 5);
        bar(ctx, enemy.x - 20, enemy.y - 39, 40, 5, enemy.hp / enemy.maxHp, enemy.color);
      });
      ctx.fillStyle = 'rgba(4,7,12,.82)';
      roundRect(ctx, 10, 140, 300, 33, 6);
      ctx.fill();
      text(ctx, s.message, 17, 146, '#efeee9', 'left', 6);
      if (s.phase === 'menu') {
        var hero = s.party[s.turn];
        for (var index = 0; index < 4; index++) {
          var x = 18 + index * 72;
          var on = index === s.menu;
          ctx.fillStyle = on ? '#e7c37d' : '#232834';
          roundRect(ctx, x, 154, 65, 13, 4);
          ctx.fill();
          text(ctx, actionLabel(index, hero), x + 32, 158, on ? '#111319' : '#b9bec9', 'center', 5);
        }
      }
      if (s.phase === 'over') text(ctx, s.winner === 'player' ? 'VICTORY' : 'DEFEAT', W / 2, 72, s.winner === 'player' ? '#f2cf73' : '#e0715c', 'center', 14);
    }
    reset();
    return { update: update, draw: draw, reset: reset, status: function () { return s.phase === 'over' ? (s.winner === 'player' ? 'completed' : 'failed') : 'running'; } };
  }

  /* ----------------------------------------------------------------- fps -- */
  function createFps() {
    var map = [
      '############',
      '#..........#',
      '#..##......#',
      '#..#...#...#',
      '#......#...#',
      '#..#.......#',
      '#..#...##..#',
      '#......#...#',
      '#..........#',
      '############'
    ];
    var spawnTargets = [
      { x: 8.5, y: 1.5 }, { x: 9.5, y: 5.5 }, { x: 4.5, y: 7.5 }, { x: 8.5, y: 8.2 }
    ];
    var s;
    function reset() {
      s = { x: 1.55, y: 1.55, angle: 0.22, targets: spawnTargets.map(function (t) { return { x: t.x, y: t.y, alive: true, hit: 0 }; }), projectiles: [], score: 0, cooldown: 0, flash: 0, time: 0, endTime: 0, message: 'Clear the training hall' };
    }
    function wall(x, y) {
      var ix = Math.floor(x);
      var iy = Math.floor(y);
      return iy < 0 || iy >= map.length || ix < 0 || ix >= map[iy].length || map[iy][ix] === '#';
    }
    function segmentHitsWall(x1, y1, x2, y2) {
      var length = dist(x1, y1, x2, y2);
      var steps = Math.max(1, Math.ceil(length / 0.025));
      for (var i = 0; i <= steps; i++) {
        if (wall(lerp(x1, x2, i / steps), lerp(y1, y2, i / steps))) return true;
      }
      return false;
    }
    function ray(x, y, angle) {
      var step = 0.025;
      var d = step;
      var cx = Math.cos(angle);
      var sy = Math.sin(angle);
      while (d < 12) {
        var px = x + cx * d;
        var py = y + sy * d;
        if (wall(px, py)) return d;
        d += step;
      }
      return 12;
    }
    function visibleTarget(t) {
      var d = dist(s.x, s.y, t.x, t.y);
      var a = Math.atan2(t.y - s.y, t.x - s.x);
      return ray(s.x, s.y, a) >= d - 0.1;
    }
    function move(dx, dy) {
      var nx = s.x + dx;
      var ny = s.y + dy;
      if (!wall(nx, s.y)) s.x = nx;
      if (!wall(s.x, ny)) s.y = ny;
    }
    function nearestTarget() {
      var best = null;
      var bd = Infinity;
      s.targets.forEach(function (t) {
        if (!t.alive) return;
        var d = dist(s.x, s.y, t.x, t.y);
        if (d < bd) {
          bd = d;
          best = t;
        }
      });
      return best;
    }
    function pathStep(target) {
      var width = map[0].length;
      var height = map.length;
      var sx = Math.floor(s.x);
      var sy = Math.floor(s.y);
      var tx = Math.floor(target.x);
      var ty = Math.floor(target.y);
      if (sx === tx && sy === ty) return { x: target.x, y: target.y };
      var start = sx + ',' + sy;
      var goal = tx + ',' + ty;
      var queue = [[sx, sy]];
      var seen = {};
      var parent = {};
      seen[start] = true;
      var found = false;
      for (var qi = 0; qi < queue.length && !found; qi++) {
        var cell = queue[qi];
        var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (var di = 0; di < dirs.length; di++) {
          var nx = cell[0] + dirs[di][0];
          var ny = cell[1] + dirs[di][1];
          var nk = nx + ',' + ny;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height || seen[nk] || map[ny][nx] === '#') continue;
          seen[nk] = true;
          parent[nk] = cell[0] + ',' + cell[1];
          if (nk === goal) {
            found = true;
            break;
          }
          queue.push([nx, ny]);
        }
      }
      if (!found) return { x: target.x, y: target.y };
      var cursor = goal;
      while (parent[cursor] && parent[cursor] !== start) cursor = parent[cursor];
      var parts = cursor.split(',');
      return { x: Number(parts[0]) + 0.5, y: Number(parts[1]) + 0.5 };
    }
    function shoot() {
      if (s.cooldown > 0) return;
      s.cooldown = 0.32;
      s.flash = 0.09;
      var dx = Math.cos(s.angle);
      var dy = Math.sin(s.angle);
      s.projectiles.push({ x: s.x, y: s.y, vx: dx * 5.8, vy: dy * 5.8, life: 2.1 });
      s.message = 'Projectile fired';
    }
    function updateProjectiles(dt) {
      s.projectiles.forEach(function (p) {
        var nx = p.x + p.vx * dt;
        var ny = p.y + p.vy * dt;
        p.life -= dt;
        if (segmentHitsWall(p.x, p.y, nx, ny)) {
          p.life = 0;
          return;
        }
        p.x = nx;
        p.y = ny;
        s.targets.forEach(function (t) {
          if (!t.alive || p.life <= 0) return;
          if (dist(p.x, p.y, t.x, t.y) < 0.28) {
            t.alive = false;
            t.hit = 1;
            p.life = 0;
            s.score += 1;
            s.message = 'Target down · ' + s.score + '/4';
          }
        });
      });
      s.projectiles = s.projectiles.filter(function (p) { return p.life > 0; });
      if (s.score >= 4) s.message = 'Hall cleared — press action to restart';
    }
    function update(dt, input) {
      input = input || emptyInput();
      s.time += dt;
      s.cooldown = Math.max(0, s.cooldown - dt);
      s.flash = Math.max(0, s.flash - dt);
      updateProjectiles(dt);
      if (s.score >= 4) {
        s.endTime += dt;
        if ((input.auto && s.endTime > 1.5) || input.pressed.action) reset();
        return;
      }
      if (input.auto) {
        var target = nearestTarget();
        if (target) {
          var nav = visibleTarget(target) ? { x: target.x, y: target.y } : pathStep(target);
          var want = Math.atan2(nav.y - s.y, nav.x - s.x);
          var diff = angleDiff(s.angle, want);
          s.angle += clamp(diff, -1, 1) * 2.8 * dt;
          if (Math.abs(diff) < 0.45 && dist(s.x, s.y, target.x, target.y) > 1.8) {
            move(Math.cos(s.angle) * 1.55 * dt, Math.sin(s.angle) * 1.55 * dt);
          }
          var aim = Math.atan2(target.y - s.y, target.x - s.x);
          if (Math.abs(angleDiff(s.angle, aim)) < 0.07 && visibleTarget(target) && s.cooldown <= 0) shoot();
        }
        return;
      }
      s.angle += (input.mouseDX || 0) * 0.006;
      var forward = (input.up ? 1 : 0) - (input.down ? 1 : 0);
      var strafe = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      var ca = Math.cos(s.angle);
      var sa = Math.sin(s.angle);
      var dx = (ca * forward * 2.2 - sa * strafe * 2.05) * dt;
      var dy = (sa * forward * 2.2 + ca * strafe * 2.05) * dt;
      if (dx || dy) move(dx, dy);
      if (input.pressed.fire || input.pressed.action || input.pressed.pointer) shoot();
    }
    function drawTarget(ctx, t) {
      if (!t.alive) return;
      var d = dist(s.x, s.y, t.x, t.y);
      var a = Math.atan2(t.y - s.y, t.x - s.x);
      var diff = angleDiff(s.angle, a);
      if (Math.abs(diff) > Math.PI / 3 || !visibleTarget(t)) return;
      var sx = W / 2 + (diff / (Math.PI / 3)) * (W / 2);
      var size = clamp(58 / Math.max(0.35, d), 8, 76);
      var sy = H / 2 + 16 / d;
      ctx.fillStyle = 'rgba(0,0,0,.28)';
      ctx.beginPath();
      ctx.ellipse(sx, sy + size * 0.58, size * 0.33, size * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e0715c';
      ctx.fillRect(sx - size * 0.22, sy - size * 0.55, size * 0.44, size * 0.82);
      ctx.fillStyle = '#f2cf73';
      ctx.fillRect(sx - size * 0.12, sy - size * 0.43, size * 0.24, size * 0.16);
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx - size * 0.22, sy - size * 0.55, size * 0.44, size * 0.82);
    }
    function drawProjectile(ctx, p) {
      var d = dist(s.x, s.y, p.x, p.y);
      var a = Math.atan2(p.y - s.y, p.x - s.x);
      var diff = angleDiff(s.angle, a);
      if (Math.abs(diff) > Math.PI / 3 || ray(s.x, s.y, a) < d - 0.08) return;
      var sx = W / 2 + (diff / (Math.PI / 3)) * (W / 2);
      var size = clamp(18 / Math.max(0.35, d), 3, 15);
      var sy = H / 2 + 10 / d;
      ctx.fillStyle = 'rgba(242,207,115,.28)';
      ctx.beginPath();
      ctx.arc(sx, sy, size * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2cf73';
      ctx.beginPath();
      ctx.arc(sx, sy, size * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
    function draw(ctx) {
      var ceil = ctx.createLinearGradient(0, 0, 0, H / 2);
      ceil.addColorStop(0, '#101827');
      ceil.addColorStop(1, '#1a1524');
      ctx.fillStyle = ceil;
      ctx.fillRect(0, 0, W, H / 2);
      var floor = ctx.createLinearGradient(0, H / 2, 0, H);
      floor.addColorStop(0, '#191721');
      floor.addColorStop(1, '#08090e');
      ctx.fillStyle = floor;
      ctx.fillRect(0, H / 2, W, H / 2);
      var rays = 160;
      var fov = Math.PI / 3;
      for (var i = 0; i < rays; i++) {
        var a = s.angle - fov / 2 + (i / rays) * fov;
        var d = ray(s.x, s.y, a);
        var corrected = d * Math.cos(angleDiff(s.angle, a));
        var h = clamp(120 / Math.max(0.08, corrected), 4, 160);
        var shade = clamp(1 - corrected / 10, 0.12, 1);
        ctx.fillStyle = 'rgba(' + Math.floor(52 * shade + 28) + ',' + Math.floor(72 * shade + 34) + ',' + Math.floor(94 * shade + 44) + ',1)';
        ctx.fillRect(i * 2, H / 2 - h / 2, 2.1, h);
        ctx.fillStyle = 'rgba(255,255,255,.05)';
        ctx.fillRect(i * 2, H / 2 - h / 2, 1, 2);
      }
      s.targets.slice().sort(function (a, b) { return dist(s.x, s.y, b.x, b.y) - dist(s.x, s.y, a.x, a.y); }).forEach(function (t) { drawTarget(ctx, t); });
      s.projectiles.forEach(function (p) { drawProjectile(ctx, p); });
      if (s.flash) {
        ctx.fillStyle = 'rgba(242,207,115,.2)';
        ctx.fillRect(0, 0, W, H);
      }
      ctx.strokeStyle = '#efeee9';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 6, H / 2);
      ctx.lineTo(W / 2 + 6, H / 2);
      ctx.moveTo(W / 2, H / 2 - 6);
      ctx.lineTo(W / 2, H / 2 + 6);
      ctx.stroke();
      ctx.fillStyle = 'rgba(4,7,12,.76)';
      roundRect(ctx, 8, 8, 126, 25, 5);
      ctx.fill();
      text(ctx, 'TARGETS ' + s.score + '/4', 14, 13, '#f2cf73');
      text(ctx, s.message, 14, 24, '#9db8ff', 'left', 5);
    }
    reset();
    return { update: update, draw: draw, reset: reset, status: function () { return s.score >= 4 ? 'completed' : 'running'; } };
  }

  /* --------------------------------------------------------------- arena -- */
  function createArena() {
    var s;
    function reset() {
      s = { x: 160, y: 92, hp: 100, bullets: [], enemies: [], particles: [], time: 0, spawn: 0, score: 0, wave: 1, over: false, autoAngle: 0, fireClock: 0, aimAngle: 0 };
    }
    function spawnEnemy() {
      var side = Math.floor(Math.random() * 4);
      var x = side === 0 ? -8 : side === 1 ? W + 8 : Math.random() * W;
      var y = side === 2 ? -8 : side === 3 ? H + 8 : Math.random() * H;
      var fast = s.wave >= 2 && Math.random() < 0.35;
      s.enemies.push({ x: x, y: y, hp: fast ? 1 : 2, speed: fast ? 37 : 25 + s.wave * 3, r: fast ? 4 : 6, color: fast ? '#e7c37d' : '#e0715c', hit: 0 });
    }
    function burst(x, y, color) {
      for (var i = 0; i < 9; i++) {
        var a = Math.random() * Math.PI * 2;
        s.particles.push({ x: x, y: y, vx: Math.cos(a) * (20 + Math.random() * 40), vy: Math.sin(a) * (20 + Math.random() * 40), life: 0.45, color: color });
      }
    }
    function update(dt, input) {
      input = input || emptyInput();
      if (s.over) {
        s.time += dt;
        if ((input.auto && s.time > 1.5) || input.pressed.action) reset();
        return;
      }
      s.time += dt;
      var mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      var my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      var len = Math.sqrt(mx * mx + my * my) || 1;
      var px = s.x;
      var py = s.y;
      if (input.auto) {
        s.autoAngle += dt * 0.75;
        px = 160 + Math.cos(s.autoAngle) * 62;
        py = 92 + Math.sin(s.autoAngle * 1.3) * 45;
      } else {
        px += (mx / len) * 82 * dt;
        py += (my / len) * 82 * dt;
      }
      s.x = clamp(px, 10, W - 10);
      s.y = clamp(py, 12, H - 12);
      s.spawn -= dt;
      if (s.spawn <= 0) {
        spawnEnemy();
        s.spawn = Math.max(0.35, 1.2 - s.wave * 0.08);
      }
      var firing = input.pointer || input.fire || input.action || input.auto;
      var aimX = input.mouseX;
      var aimY = input.mouseY;
      if (input.auto || input.action || input.fire) {
        var best = null;
        var bd = Infinity;
        s.enemies.forEach(function (e) {
          var d = dist(s.x, s.y, e.x, e.y);
          if (d < bd) { bd = d; best = e; }
        });
        if (best) {
          aimX = best.x;
          aimY = best.y;
        }
      }
      var aa = Math.atan2(aimY - s.y, aimX - s.x);
      if (isFinite(aa)) s.aimAngle = aa;
      s.fireClock -= dt;
      if (firing && s.fireClock <= 0 && isFinite(aa)) {
        s.bullets.push({ x: s.x, y: s.y, vx: Math.cos(aa) * 170, vy: Math.sin(aa) * 170, life: 0.9 });
        s.fireClock = 0.19;
      }
      s.bullets.forEach(function (b) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
      });
      s.bullets = s.bullets.filter(function (b) { return b.life > 0 && b.x > -10 && b.x < W + 10 && b.y > -10 && b.y < H + 10; });
      s.enemies.forEach(function (e) {
        var a = Math.atan2(s.y - e.y, s.x - e.x);
        e.x += Math.cos(a) * e.speed * dt;
        e.y += Math.sin(a) * e.speed * dt;
        e.hit = Math.max(0, e.hit - dt);
        if (dist(e.x, e.y, s.x, s.y) < e.r + 6) {
          s.hp -= 18 * dt;
          e.hit = 0.1;
        }
      });
      s.bullets.forEach(function (b) {
        s.enemies.forEach(function (e) {
          if (e.hp > 0 && dist(b.x, b.y, e.x, e.y) < e.r + 2) {
            e.hp -= 1;
            e.hit = 0.12;
            b.life = 0;
            if (e.hp <= 0) {
              s.score += 1;
              burst(e.x, e.y, e.color);
            }
          }
        });
      });
      s.enemies = s.enemies.filter(function (e) { return e.hp > 0; });
      s.particles.forEach(function (p) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
      });
      s.particles = s.particles.filter(function (p) { return p.life > 0; });
      s.wave = 1 + Math.floor(s.score / 8);
      if (s.hp <= 0) {
        s.over = true;
        s.time = 0;
      }
    }
    function draw(ctx) {
      clearEnd(ctx, '#09111c');
      ctx.strokeStyle = 'rgba(101,214,200,.12)';
      ctx.lineWidth = 1;
      for (var x = 16; x < W; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (var y = 16; y < H; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      ctx.strokeStyle = '#31424f';
      ctx.strokeRect(8.5, 10.5, W - 17, H - 21);
      s.particles.forEach(function (p) {
        ctx.globalAlpha = clamp(p.life * 2.2, 0, 1);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
        ctx.globalAlpha = 1;
      });
      s.bullets.forEach(function (b) {
        ctx.fillStyle = '#f2cf73';
        ctx.fillRect(b.x - 1.5, b.y - 1.5, 3, 3);
      });
      s.enemies.forEach(function (e) {
        ctx.fillStyle = e.hit ? '#fff2c2' : e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111';
        ctx.fillRect(e.x - 1, e.y - 1, 2, 2);
      });
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.aimAngle);
      ctx.fillStyle = '#65d6c8';
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-6, -6);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(4,7,12,.74)';
      roundRect(ctx, 12, 12, 112, 28, 5);
      ctx.fill();
      bar(ctx, 18, 17, 63, 6, s.hp / 100, '#8fe3a7');
      text(ctx, 'WAVE ' + s.wave, 87, 16, '#f2cf73');
      text(ctx, 'SCORE ' + s.score, 18, 29, '#9db8ff');
      if (s.over) {
        ctx.fillStyle = 'rgba(0,0,0,.48)';
        ctx.fillRect(0, 0, W, H);
        text(ctx, 'ARENA DOWN', W / 2, 76, '#e0715c', 'center', 12);
      }
    }
    reset();
    return { update: update, draw: draw, reset: reset, status: function () { return s.over ? 'failed' : 'running'; } };
  }

  /* -------------------------------------------------------------- puzzle -- */
  function createPuzzle() {
    var rows = [
      '##########',
      '#....#...#',
      '#..B.G...#',
      '#....#...#',
      '#..B.G...#',
      '#@.......#',
      '##########'
    ];
    var W_GRID = 10;
    var H_GRID = 7;
    var script = ['up', 'up', 'right', 'down', 'right', 'right', 'left', 'left', 'up', 'up', 'right', 'right'];
    var s;
    function reset() {
      var walls = {};
      var goals = {};
      var boxes = {};
      var player = { x: 1, y: 1 };
      rows.forEach(function (row, y) {
        for (var x = 0; x < row.length; x++) {
          var ch = row[x];
          var key = x + ',' + y;
          if (ch === '#') walls[key] = true;
          if (ch === 'G') goals[key] = true;
          if (ch === 'B') boxes[key] = true;
          if (ch === '@') player = { x: x, y: y };
        }
      });
      s = { walls: walls, goals: goals, boxes: boxes, px: player.x, py: player.y, moves: 0, win: false, time: 0, endTime: 0, autoStep: 0, autoClock: 0.2, bump: 0 };
    }
    function key(x, y) { return x + ',' + y; }
    function isFree(x, y) {
      return x >= 0 && x < W_GRID && y >= 0 && y < H_GRID && !s.walls[key(x, y)];
    }
    function tryMove(dx, dy) {
      if (s.win) return;
      var nx = s.px + dx;
      var ny = s.py + dy;
      if (!isFree(nx, ny)) {
        s.bump = 0.12;
        return;
      }
      var nk = key(nx, ny);
      if (s.boxes[nk]) {
        var bx = nx + dx;
        var by = ny + dy;
        var bk = key(bx, by);
        if (!isFree(bx, by) || s.boxes[bk]) {
          s.bump = 0.12;
          return;
        }
        delete s.boxes[nk];
        s.boxes[bk] = true;
      }
      s.px = nx;
      s.py = ny;
      s.moves += 1;
      var won = Object.keys(s.goals).every(function (g) { return s.boxes[g]; });
      if (won) s.win = true;
    }
    function update(dt, input) {
      input = input || emptyInput();
      s.time += dt;
      s.bump = Math.max(0, s.bump - dt);
      if (s.win) {
        s.endTime += dt;
        if ((input.auto && s.endTime > 1.8) || input.pressed.action) reset();
        return;
      }
      if (input.auto) {
        s.autoClock -= dt;
        if (s.autoClock <= 0) {
          if (s.autoStep >= script.length) {
            reset();
            return;
          }
          var dir = script[s.autoStep++];
          if (dir === 'up') tryMove(0, -1);
          if (dir === 'down') tryMove(0, 1);
          if (dir === 'left') tryMove(-1, 0);
          if (dir === 'right') tryMove(1, 0);
          s.autoClock = 0.34;
        }
        return;
      }
      if (input.pressed.left) tryMove(-1, 0);
      else if (input.pressed.right) tryMove(1, 0);
      else if (input.pressed.up) tryMove(0, -1);
      else if (input.pressed.down) tryMove(0, 1);
      if (input.pressed.action) reset();
    }
    function draw(ctx) {
      clearEnd(ctx, '#111021');
      var tile = 19;
      var ox = Math.floor((W - W_GRID * tile) / 2);
      var oy = 19;
      ctx.fillStyle = 'rgba(4,7,12,.62)';
      roundRect(ctx, ox - 8, oy - 8, W_GRID * tile + 16, H_GRID * tile + 16, 8);
      ctx.fill();
      for (var y = 0; y < H_GRID; y++) {
        for (var x = 0; x < W_GRID; x++) {
          var k = key(x, y);
          var px = ox + x * tile;
          var py = oy + y * tile;
          ctx.fillStyle = s.walls[k] ? '#272133' : ((x + y) % 2 ? '#171a26' : '#1b1e2b');
          ctx.fillRect(px, py, tile - 1, tile - 1);
          if (s.goals[k]) {
            ctx.strokeStyle = '#f2cf73';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(px + 9, py + 9, 5 + Math.sin(s.time * 4) * 0.8, 0, Math.PI * 2);
            ctx.stroke();
          }
          if (s.boxes[k]) {
            ctx.fillStyle = s.goals[k] ? '#8fe3a7' : '#9db8ff';
            roundRect(ctx, px + 3, py + 3, tile - 7, tile - 7, 3);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.22)';
            ctx.fillRect(px + 5, py + 5, tile - 11, 2);
          }
        }
      }
      var bumpX = s.bump ? Math.sin(s.time * 90) * 1.4 : 0;
      ctx.fillStyle = '#65d6c8';
      ctx.beginPath();
      ctx.arc(ox + s.px * tile + 9 + bumpX, oy + s.py * tile + 9, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#101015';
      ctx.fillRect(ox + s.px * tile + 6 + bumpX, oy + s.py * tile + 7, 2, 2);
      ctx.fillRect(ox + s.px * tile + 11 + bumpX, oy + s.py * tile + 7, 2, 2);
      text(ctx, 'PUSH THE CRYSTALS', W / 2, 7, '#f2cf73', 'center', 7);
      text(ctx, 'MOVES ' + s.moves, 14, 166, '#9db8ff');
      text(ctx, 'ACTION RESET', 286, 166, '#6b7182', 'right', 5);
      if (s.win) {
        ctx.fillStyle = 'rgba(0,0,0,.45)';
        ctx.fillRect(0, 0, W, H);
        text(ctx, 'PUZZLE SOLVED', W / 2, 78, '#f2cf73', 'center', 12);
      }
    }
    reset();
    return { update: update, draw: draw, reset: reset, status: function () { return s.win ? 'completed' : 'running'; } };
  }

  /* -------------------------------------------------------------- survivor -- */
  function createSurvivor() {
    var UPGRADES = [
      { id: 'power', name: 'POWER +30%', max: 5, color: '#ff8f6b' },
      { id: 'multi', name: '+1 PROJECTILE', max: 4, color: '#e7c37d' },
      { id: 'rate', name: 'FIRE RATE +25%', max: 5, color: '#9db8ff' },
      { id: 'orbital', name: 'ORBITAL BLADE', max: 4, color: '#c99bff' },
      { id: 'speed', name: 'MOVE SPEED +15%', max: 4, color: '#65d6c8' },
      { id: 'magnet', name: 'MAGNET +40%', max: 4, color: '#8fe3a7' },
      { id: 'vitality', name: 'MAX HP +25', max: 5, color: '#e0715c' },
      { id: 'area', name: 'SHOT SIZE +25%', max: 4, color: '#f2cf73' }
    ];
    var s;
    function lv(id) { return s.levels[id] || 0; }
    function reset() {
      s = {
        x: 0, y: 0, hp: 100, maxHp: 100, level: 1, xp: 0, xpNext: 6,
        time: 0, kills: 0, dead: false, endTime: 0, moveX: 1, moveY: 0,
        levels: {}, fireCd: 0.4, spawnCd: 0, hurtCd: 0, bruteClock: 18,
        enemies: [], gems: [], bolts: [], parts: [],
        levelUp: null, pick: 0, pickClock: 0, orbAngle: 0
      };
    }
    function damage() { return 10 * (1 + 0.3 * lv('power')); }
    function boltCount() { return 1 + lv('multi'); }
    function fireInterval() { return 0.85 * Math.pow(0.79, lv('rate')); }
    function orbCount() { return lv('orbital'); }
    function moveSpeed() { return 52 * (1 + 0.15 * lv('speed')); }
    function magnetR() { return 24 * (1 + 0.45 * lv('magnet')); }
    function boltSize() { return 2.4 * (1 + 0.25 * lv('area')); }
    function burst(x, y, color, count) {
      for (var i = 0; i < count; i++) {
        var a = Math.random() * Math.PI * 2;
        var v = 15 + Math.random() * 35;
        s.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.35 + Math.random() * 0.25, color: color });
      }
    }
    function spawnEnemy(brute) {
      var a = Math.random() * Math.PI * 2;
      var r = 190 + Math.random() * 40;
      var fast = !brute && Math.random() < 0.3 && s.time > 30;
      var hpScale = 1 + s.time / 75;
      s.enemies.push({
        x: s.x + Math.cos(a) * r,
        y: s.y + Math.sin(a) * r,
        hp: brute ? 130 * hpScale : fast ? 11 * hpScale : 20 * hpScale,
        maxHp: brute ? 130 * hpScale : fast ? 11 * hpScale : 20 * hpScale,
        speed: brute ? 15 : fast ? 42 : 22 + Math.min(16, s.time * 0.15),
        r: brute ? 9 : fast ? 3.5 : 5,
        dmg: brute ? 22 : fast ? 7 : 11,
        xp: brute ? 6 : 1,
        color: brute ? '#b85f55' : fast ? '#e7c37d' : '#e0715c',
        orbCd: 0
      });
    }
    function openLevelUp() {
      var pool = UPGRADES.filter(function (u) { return lv(u.id) < u.max; });
      var options = [];
      while (options.length < 3 && pool.length) {
        var i = Math.floor(Math.random() * pool.length);
        options.push(pool.splice(i, 1)[0]);
      }
      if (!options.length) return;
      s.levelUp = options;
      s.pick = 0;
      s.pickClock = 0;
    }
    function applyPick() {
      var up = s.levelUp[s.pick];
      s.levels[up.id] = lv(up.id) + 1;
      if (up.id === 'vitality') {
        s.maxHp += 25;
        s.hp = Math.min(s.maxHp, s.hp + 25);
      }
      s.levelUp = null;
    }
    function nearestEnemy() {
      var best = null;
      var bd = Infinity;
      s.enemies.forEach(function (e) {
        var d = dist(s.x, s.y, e.x, e.y);
        if (d < bd) {
          bd = d;
          best = e;
        }
      });
      return best ? { e: best, d: bd } : null;
    }
    function update(dt, input) {
      input = input || emptyInput();
      if (s.dead) {
        s.endTime += dt;
        if ((input.auto && s.endTime > 2) || input.pressed.action) reset();
        return;
      }
      if (s.levelUp) {
        s.pickClock += dt;
        if (input.pressed.up) s.pick = (s.pick + s.levelUp.length - 1) % s.levelUp.length;
        if (input.pressed.down) s.pick = (s.pick + 1) % s.levelUp.length;
        if (input.pressed.left) s.pick = (s.pick + s.levelUp.length - 1) % s.levelUp.length;
        if (input.pressed.right) s.pick = (s.pick + 1) % s.levelUp.length;
        if (input.pressed.action || (input.auto && s.pickClock > 0.55)) {
          if (input.auto) s.pick = Math.floor(Math.random() * s.levelUp.length);
          applyPick();
        }
        return;
      }
      s.time += dt;
      s.hurtCd = Math.max(0, s.hurtCd - dt);
      var mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      var my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      if (input.auto) {
        var threat = nearestEnemy();
        var gem = null;
        var gd = Infinity;
        s.gems.forEach(function (g) {
          var d = dist(s.x, s.y, g.x, g.y);
          if (d < gd) {
            gd = d;
            gem = g;
          }
        });
        if (threat && threat.d < 46) {
          var aa = Math.atan2(s.y - threat.e.y, s.x - threat.e.x) + 0.7;
          mx = Math.cos(aa);
          my = Math.sin(aa);
        } else if (gem && gd < 130) {
          mx = gem.x - s.x;
          my = gem.y - s.y;
        } else {
          mx = Math.cos(s.time * 0.6);
          my = Math.sin(s.time * 0.6);
        }
      }
      var ml = Math.sqrt(mx * mx + my * my);
      if (ml > 0.01) {
        mx /= ml;
        my /= ml;
        s.moveX = mx;
        s.moveY = my;
        s.x += mx * moveSpeed() * dt;
        s.y += my * moveSpeed() * dt;
      }
      s.spawnCd -= dt;
      if (s.spawnCd <= 0) {
        s.spawnCd = Math.max(0.22, 1.05 - s.time * 0.008);
        var batch = 1 + Math.floor(s.time / 40);
        for (var b = 0; b < batch; b++) spawnEnemy(false);
      }
      s.bruteClock -= dt;
      if (s.bruteClock <= 0) {
        s.bruteClock = 24;
        spawnEnemy(true);
      }
      s.fireCd -= dt;
      if (s.fireCd <= 0) {
        var target = nearestEnemy();
        if (target && target.d < 150) {
          s.fireCd = fireInterval();
          var baseA = Math.atan2(target.e.y - s.y, target.e.x - s.x);
          var n = boltCount();
          for (var bi = 0; bi < n; bi++) {
            var spread = (bi - (n - 1) / 2) * 0.16;
            s.bolts.push({ x: s.x, y: s.y, vx: Math.cos(baseA + spread) * 150, vy: Math.sin(baseA + spread) * 150, life: 1.1, r: boltSize() });
          }
        } else {
          s.fireCd = 0.15;
        }
      }
      s.orbAngle += dt * 2.6;
      s.bolts.forEach(function (bolt) {
        bolt.x += bolt.vx * dt;
        bolt.y += bolt.vy * dt;
        bolt.life -= dt;
        s.enemies.forEach(function (e) {
          if (bolt.life > 0 && e.hp > 0 && dist(bolt.x, bolt.y, e.x, e.y) < bolt.r + e.r) {
            e.hp -= damage();
            bolt.life = 0;
            burst(bolt.x, bolt.y, '#ffe6c2', 3);
          }
        });
      });
      s.bolts = s.bolts.filter(function (bolt) { return bolt.life > 0; });
      var oc = orbCount();
      if (oc) {
        for (var oi = 0; oi < oc; oi++) {
          var oa = s.orbAngle + oi * Math.PI * 2 / oc;
          var ox = s.x + Math.cos(oa) * 26;
          var oy = s.y + Math.sin(oa) * 26;
          s.enemies.forEach(function (e) {
            if (e.hp > 0 && e.orbCd <= 0 && dist(ox, oy, e.x, e.y) < 4 + e.r) {
              e.hp -= damage() * 0.8;
              e.orbCd = 0.42;
              burst(ox, oy, '#c99bff', 3);
            }
          });
        }
      }
      s.enemies.forEach(function (e) {
        e.orbCd = Math.max(0, e.orbCd - dt);
        if (e.hp <= 0) return;
        var dx = s.x - e.x;
        var dy = s.y - e.y;
        var l = Math.sqrt(dx * dx + dy * dy) || 1;
        e.x += dx / l * e.speed * dt;
        e.y += dy / l * e.speed * dt;
        if (dist(e.x, e.y, s.x, s.y) < e.r + 4.5 && s.hurtCd <= 0) {
          s.hp -= e.dmg;
          s.hurtCd = 0.55;
          burst(s.x, s.y, '#e0715c', 8);
          if (s.hp <= 0) {
            s.hp = 0;
            s.dead = true;
            s.endTime = 0;
          }
        }
      });
      s.enemies.forEach(function (e) {
        if (e.hp <= 0 && !e.counted) {
          e.counted = true;
          s.kills += 1;
          burst(e.x, e.y, e.color, 8);
          s.gems.push({ x: e.x, y: e.y, xp: e.xp });
        }
      });
      s.enemies = s.enemies.filter(function (e) { return e.hp > 0; });
      var mr = magnetR();
      s.gems.forEach(function (g) {
        var d = dist(g.x, g.y, s.x, s.y);
        if (d < mr) {
          var pull = 120 * dt / Math.max(12, d);
          g.x += (s.x - g.x) * pull * 4;
          g.y += (s.y - g.y) * pull * 4;
        }
        if (d < 6) {
          g.taken = true;
          s.xp += g.xp;
        }
      });
      s.gems = s.gems.filter(function (g) { return !g.taken; });
      while (s.xp >= s.xpNext) {
        s.xp -= s.xpNext;
        s.level += 1;
        s.xpNext = Math.floor(5 + s.level * 3.2);
        openLevelUp();
        if (!s.levelUp) break;
      }
      for (var pi = s.parts.length - 1; pi >= 0; pi--) {
        var p = s.parts[pi];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life <= 0) s.parts.splice(pi, 1);
      }
    }
    function draw(ctx) {
      clearEnd(ctx, '#0a0f14');
      ctx.save();
      ctx.translate(W / 2 - s.x, H / 2 - s.y);
      ctx.strokeStyle = 'rgba(157,184,255,.07)';
      ctx.lineWidth = 0.5;
      var gs = 24;
      var gx = Math.floor((s.x - W / 2) / gs) * gs;
      var gy = Math.floor((s.y - H / 2) / gs) * gs;
      for (var lx = gx; lx < s.x + W / 2 + gs; lx += gs) {
        ctx.beginPath();
        ctx.moveTo(lx, s.y - H / 2 - gs);
        ctx.lineTo(lx, s.y + H / 2 + gs);
        ctx.stroke();
      }
      for (var ly = gy; ly < s.y + H / 2 + gs; ly += gs) {
        ctx.beginPath();
        ctx.moveTo(s.x - W / 2 - gs, ly);
        ctx.lineTo(s.x + W / 2 + gs, ly);
        ctx.stroke();
      }
      s.gems.forEach(function (g) {
        ctx.fillStyle = g.xp > 1 ? '#c99bff' : '#65d6c8';
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-1.6, -1.6, 3.2, 3.2);
        ctx.restore();
      });
      s.bolts.forEach(function (bolt) {
        ctx.fillStyle = '#ffe6c2';
        ctx.beginPath();
        ctx.arc(bolt.x, bolt.y, bolt.r, 0, Math.PI * 2);
        ctx.fill();
      });
      s.enemies.forEach(function (e) {
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        ctx.fill();
        if (e.hp < e.maxHp) {
          ctx.fillStyle = 'rgba(0,0,0,.5)';
          ctx.fillRect(e.x - e.r, e.y - e.r - 4, e.r * 2, 2);
          ctx.fillStyle = '#8fe3a7';
          ctx.fillRect(e.x - e.r, e.y - e.r - 4, e.r * 2 * clamp(e.hp / e.maxHp, 0, 1), 2);
        }
      });
      var oc2 = orbCount();
      if (oc2 && !s.dead) {
        for (var oi = 0; oi < oc2; oi++) {
          var oa = s.orbAngle + oi * Math.PI * 2 / oc2;
          ctx.fillStyle = '#c99bff';
          ctx.save();
          ctx.translate(s.x + Math.cos(oa) * 26, s.y + Math.sin(oa) * 26);
          ctx.rotate(oa * 3);
          ctx.fillRect(-2, -1, 5, 2);
          ctx.restore();
        }
        ctx.strokeStyle = 'rgba(201,155,255,.15)';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 26, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (!s.dead) {
        ctx.fillStyle = s.hurtCd > 0.3 ? '#ffffff' : '#8fe3a7';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0a0f14';
        ctx.fillRect(s.x - 1, s.y - 1.5, 2, 3);
      }
      s.parts.forEach(function (p) {
        ctx.globalAlpha = clamp(p.life / 0.5, 0, 1);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
      });
      ctx.globalAlpha = 1;
      ctx.restore();
      bar(ctx, 7, 7, 92, 6, s.hp / s.maxHp, '#e0715c');
      bar(ctx, 7, 16, 92, 4, s.xp / s.xpNext, '#65d6c8');
      text(ctx, 'LV ' + s.level, 104, 7, '#f2cf73');
      text(ctx, Math.floor(s.time / 60) + ':' + ('0' + Math.floor(s.time % 60)).slice(-2), 104, 16, '#9db8ff');
      text(ctx, s.kills + ' kills', 7, 24, '#9db8ff');
      if (s.levelUp) {
        ctx.fillStyle = 'rgba(3,6,10,.78)';
        ctx.fillRect(0, 0, W, H);
        text(ctx, 'LEVEL UP — CHOOSE', W / 2, 40, '#f2cf73', 'center', 10);
        s.levelUp.forEach(function (up, i) {
          var bx = W / 2 - 110 + i * 74;
          var by = 66;
          var sel = i === s.pick;
          ctx.fillStyle = sel ? 'rgba(231,195,125,.22)' : 'rgba(20,26,36,.9)';
          roundRect(ctx, bx, by, 70, 44, 5);
          ctx.fill();
          ctx.strokeStyle = sel ? '#e7c37d' : 'rgba(255,255,255,.16)';
          ctx.stroke();
          text(ctx, up.name, bx + 35, by + 8, up.color, 'center', 6);
          text(ctx, 'LV ' + (lv(up.id) + 1) + (lv(up.id) ? ' (have ' + lv(up.id) + ')' : ' NEW'), bx + 35, by + 22, '#f3efe4', 'center', 6);
          if (sel) text(ctx, '▼', bx + 35, by + 33, '#e7c37d', 'center', 6);
        });
        text(ctx, '↑↓ choose · Space confirm', W / 2, 128, '#9db8ff', 'center', 6);
      }
      if (s.dead) {
        ctx.fillStyle = 'rgba(0,0,0,.55)';
        ctx.fillRect(0, 0, W, H);
        text(ctx, 'YOU FELL', W / 2, 70, '#e0715c', 'center', 12);
        text(ctx, 'survived ' + Math.floor(s.time) + 's · level ' + s.level + ' · ' + s.kills + ' kills', W / 2, 90, '#9db8ff', 'center', 7);
      }
    }
    reset();
    return { update: update, draw: draw, reset: reset, status: function () { return s.dead ? 'failed' : 'running'; } };
  }

  /* ------------------------------------------------------------ racing 3d -- */
  function createRacing3d() {
    var raw = [
      [48, 96], [67, 53], [126, 30], [207, 35], [260, 65],
      [278, 113], [239, 150], [161, 158], [84, 145], [43, 119]
    ];
    var pts = raw.map(function (p) { return [(p[0] - 160) * 1.1, (p[1] - 90) * 1.1]; });
    var seg = [];
    var totalLen = 0;
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i];
      var b = pts[(i + 1) % pts.length];
      var len = dist(a[0], a[1], b[0], b[1]);
      seg.push({ a: a, b: b, len: len, start: totalLen });
      totalLen += len;
    }
    var shell = threeShell();
    var mesh = { car: null, camPos: null, ready: false };
    shell.build = function () {
      var T = THREE;
      var scene = shell.scene;
      scene.background = new T.Color(0x070b14);
      scene.fog = new T.Fog(0x070b14, 40, 140);
      scene.add(new T.AmbientLight(0x8899bb, 1.7));
      var sun = new T.DirectionalLight(0xfff2d9, 2.3);
      sun.position.set(30, 60, 20);
      scene.add(sun);
      var ground = new T.Mesh(new T.PlaneGeometry(600, 600), new T.MeshBasicMaterial({ color: 0x0c1611 }));
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.12;
      scene.add(ground);
      function ribbon(width, y, color, glow) {
        var verts = [];
        var n = pts.length;
        for (var k = 0; k <= n; k++) {
          var p0 = pts[k % n];
          var p1 = pts[(k + 1) % n];
          var dx = p1[0] - p0[0];
          var dy = p1[1] - p0[1];
          var l = Math.sqrt(dx * dx + dy * dy) || 1;
          var nx = -dy / l;
          var ny = dx / l;
          verts.push(p0[0] + nx * width, y, p0[1] + ny * width);
          verts.push(p0[0] - nx * width, y, p0[1] - ny * width);
        }
        var idx = [];
        var pairs = verts.length / 3;
        for (var s2 = 0; s2 < pairs - 2; s2 += 2) {
          idx.push(s2, s2 + 1, s2 + 2, s2 + 1, s2 + 3, s2 + 2);
        }
        var geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        var mat = glow ? new T.MeshBasicMaterial({ color: color, side: T.DoubleSide }) : new T.MeshLambertMaterial({ color: color, side: T.DoubleSide });
        var m = new T.Mesh(geo, mat);
        scene.add(m);
        return m;
      }
      ribbon(11.7, 0, 0xe7c37d, true);
      ribbon(10.6, 0.09, 0x2e3648, true);
      ribbon(0.18, 0.18, 0x65d6c8, true);
      var gate = new T.Mesh(new T.BoxGeometry(16, 0.3, 1.2), new T.MeshBasicMaterial({ color: 0xf2cf73 }));
      var ga = Math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]);
      gate.position.set(pts[0][0], 0.22, pts[0][1]);
      gate.rotation.y = -ga;
      scene.add(gate);
      for (var d = 0; d < 26; d++) {
        var ang = d * 2.399;
        var rad = 95 + (d % 5) * 22;
        var h = 4 + (d * 37 % 13);
        var box = new T.Mesh(new T.BoxGeometry(3 + (d % 3), h, 3 + (d % 2)), new T.MeshLambertMaterial({ color: d % 2 ? 0x1a2333 : 0x232c40 }));
        box.position.set(Math.cos(ang) * rad, h / 2 - 0.1, Math.sin(ang) * rad);
        scene.add(box);
      }
      var car = new T.Group();
      var body = new T.Mesh(new T.BoxGeometry(2.6, 0.7, 1.4), new T.MeshLambertMaterial({ color: 0xe7c37d }));
      body.position.y = 0.5;
      var cabin = new T.Mesh(new T.BoxGeometry(1.2, 0.5, 1.1), new T.MeshLambertMaterial({ color: 0x65d6c8 }));
      cabin.position.set(-0.3, 1.05, 0);
      car.add(body);
      car.add(cabin);
      var tail = new T.Mesh(new T.BoxGeometry(0.3, 0.3, 1.5), new T.MeshBasicMaterial({ color: 0xff8f6b }));
      tail.position.set(-1.35, 0.55, 0);
      car.add(tail);
      scene.add(car);
      mesh.car = car;
      mesh.camPos = new T.Vector3(0, 8, -12);
    };
    if (shell.ready) shell.build();
    var s;
    function reset() {
      var p = pts[0];
      var q = pts[1];
      s = { x: p[0], y: p[1], vx: 0, vy: 0, angle: Math.atan2(q[1] - p[1], q[0] - p[0]), speed: 0, progress: 0, lastProgress: 0, checkpoint: 0, lap: 1, lapTime: 0, best: 0, offroad: false, drifting: false, time: 0, endTime: 0, finished: false };
    }
    function nearest(x, y) {
      var best = { d: Infinity, along: 0, index: 0 };
      seg.forEach(function (sg, index) {
        var ax = sg.a[0];
        var ay = sg.a[1];
        var dx = sg.b[0] - ax;
        var dy = sg.b[1] - ay;
        var t = clamp(((x - ax) * dx + (y - ay) * dy) / (sg.len * sg.len), 0, 1);
        var d = dist(x, y, ax + dx * t, ay + dy * t);
        if (d < best.d) best = { d: d, along: sg.start + sg.len * t, index: index };
      });
      return best;
    }
    function update(dt, input) {
      input = input || emptyInput();
      if (s.finished) {
        s.endTime += dt;
        if ((input.auto && s.endTime > 1.8) || input.pressed.action) reset();
        return;
      }
      s.time += dt;
      s.lapTime += dt;
      var near = nearest(s.x, s.y);
      s.progress = near.along;
      var progressDelta = s.progress - s.lastProgress;
      if (progressDelta > totalLen / 2) progressDelta -= totalLen;
      if (progressDelta < -totalLen / 2) progressDelta += totalLen;
      if (progressDelta > 0 && s.checkpoint < 3) {
        var marker = totalLen * (s.checkpoint + 1) / 4;
        if (s.lastProgress <= marker && s.progress >= marker) s.checkpoint += 1;
      }
      if (s.lastProgress > totalLen * 0.78 && s.progress < totalLen * 0.2 && s.speed > 8 && s.checkpoint >= 3) {
        if (!s.best || s.lapTime < s.best) s.best = s.lapTime;
        s.lap += 1;
        s.lapTime = 0;
        s.checkpoint = 0;
        if (s.lap > 3) s.finished = true;
      }
      s.lastProgress = s.progress;
      if (input.auto) {
        var target = pts[(near.index + 2) % pts.length];
        var want = Math.atan2(target[1] - s.y, target[0] - s.x);
        var diff = angleDiff(s.angle, want);
        input.left = diff < -0.08;
        input.right = diff > 0.08;
        input.up = true;
        input.down = false;
        input.shift = Math.abs(diff) > 0.72 && Math.abs(s.speed) > 38;
      }
      var steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      var oldFx = Math.cos(s.angle);
      var oldFy = Math.sin(s.angle);
      var oldForwardSpeed = s.vx * oldFx + s.vy * oldFy;
      var drifting = !!input.shift && Math.abs(oldForwardSpeed) > 24 && steer !== 0;
      s.angle += steer * clamp(Math.abs(oldForwardSpeed) / 55, 0.25, 1) * (drifting ? 2.15 : 1.55) * dt * (oldForwardSpeed < 0 ? -1 : 1);
      var fx = Math.cos(s.angle);
      var fy = Math.sin(s.angle);
      var forwardSpeed = s.vx * fx + s.vy * fy;
      var lateralSpeed = -s.vx * fy + s.vy * fx;
      var accel = input.up ? 52 : input.down ? -42 : 0;
      forwardSpeed += accel * dt;
      forwardSpeed *= Math.pow(near.d > 11 ? 0.14 : 0.55, dt);
      forwardSpeed = clamp(forwardSpeed, -25, near.d > 11 ? 34 : 72);
      lateralSpeed *= Math.pow(drifting ? 0.9 : 0.08, dt * 60);
      s.vx = fx * forwardSpeed - fy * lateralSpeed;
      s.vy = fy * forwardSpeed + fx * lateralSpeed;
      s.speed = forwardSpeed;
      s.drifting = drifting;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.offroad = near.d > 11;
    }
    function draw(ctx) {
      if (shell.ready && mesh.car) {
        mesh.car.position.set(s.x, 0, s.y);
        mesh.car.rotation.y = -s.angle;
        var fx = Math.cos(s.angle);
        var fy = Math.sin(s.angle);
        var tx = s.x - fx * 12;
        var ty = s.y - fy * 12;
        mesh.camPos.x += (tx - mesh.camPos.x) * 0.12;
        mesh.camPos.z += (ty - mesh.camPos.z) * 0.12;
        mesh.camPos.y += (7.5 - mesh.camPos.y) * 0.1;
        shell.camera.position.copy(mesh.camPos);
        shell.camera.lookAt(s.x + fx * 7, 0.6, s.y + fy * 7);
      }
      if (!blit3d(ctx, shell)) return;
      ctx.fillStyle = 'rgba(4,7,12,.72)';
      roundRect(ctx, 7, 7, 111, 27, 5);
      ctx.fill();
      text(ctx, 'LAP ' + Math.min(3, s.lap) + '/3', 13, 12, '#f2cf73');
      text(ctx, s.lapTime.toFixed(1) + 's', 13, 23, '#9db8ff');
      if (s.best) text(ctx, 'BEST ' + s.best.toFixed(1), 65, 23, '#65d6c8');
      text(ctx, Math.round(Math.abs(s.speed) * 2.2) + ' km/h', W - 12, 12, s.offroad ? '#e0715c' : '#8fe3a7', 'right');
      if (s.drifting) text(ctx, 'DRIFT', W - 12, 22, '#c99bff', 'right');
      if (s.finished) {
        ctx.fillStyle = 'rgba(0,0,0,.42)';
        ctx.fillRect(0, 0, W, H);
        text(ctx, 'RACE COMPLETE', W / 2, 77, '#f2cf73', 'center', 12);
      }
    }
    reset();
    return { update: update, draw: draw, reset: reset, status: function () { return s.finished ? 'completed' : 'running'; } };
  }

  /* ---------------------------------------------------------------- fps 3d -- */
  function createFps3d() {
    var map = [
      '##########',
      '#........#',
      '#.##..##.#',
      '#.#....#.#',
      '#..#..#..#',
      '#.##..##.#',
      '#........#',
      '##########'
    ];
    var spawns = [
      [7.5, 1.5], [2.5, 1.5], [5.5, 3.5], [1.5, 4.5], [8.5, 4.5], [2.5, 6.5]
    ];
    function wall(x, y) {
      var gx = Math.floor(x);
      var gy = Math.floor(y);
      if (gy < 0 || gy >= map.length || gx < 0 || gx >= map[0].length) return true;
      return map[gy][gx] === '#';
    }
    var shell = threeShell();
    var world = { drones: [], bolts: [], boltPool: [], built: false };
    shell.build = function () {
      var T = THREE;
      var scene = shell.scene;
      scene.background = new T.Color(0x05070d);
      scene.fog = new T.Fog(0x05070d, 6, 26);
      scene.add(new T.AmbientLight(0x6677aa, 1.5));
      var key = new T.DirectionalLight(0xcfe0ff, 1.9);
      key.position.set(4, 9, 3);
      scene.add(key);
      var floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshLambertMaterial({ color: 0x1c2433 }));
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(5, 0, 4);
      scene.add(floor);
      var wallMat = new T.MeshLambertMaterial({ color: 0x3a445c });
      var trimMat = new T.MeshBasicMaterial({ color: 0x65d6c8 });
      for (var gy = 0; gy < map.length; gy++) {
        for (var gx = 0; gx < map[gy].length; gx++) {
          if (map[gy][gx] !== '#') continue;
          var cube = new T.Mesh(new T.BoxGeometry(1, 2.6, 1), wallMat);
          cube.position.set(gx + 0.5, 1.3, gy + 0.5);
          scene.add(cube);
          var trim = new T.Mesh(new T.BoxGeometry(1.02, 0.06, 1.02), trimMat);
          trim.position.set(gx + 0.5, 2.62, gy + 0.5);
          scene.add(trim);
        }
      }
      spawns.forEach(function (sp) {
        var drone = new T.Group();
        var core = new T.Mesh(new T.IcosahedronGeometry(0.28, 0), new T.MeshLambertMaterial({ color: 0xe0715c, emissive: 0x571a12 }));
        var ring = new T.Mesh(new T.TorusGeometry(0.42, 0.045, 6, 18), new T.MeshBasicMaterial({ color: 0xff8f6b }));
        drone.add(core);
        drone.add(ring);
        drone.position.set(sp[0], 1.25, sp[1]);
        shell.scene.add(drone);
        world.drones.push({ mesh: drone, ring: ring, x: sp[0], y: sp[1], alive: true, hp: 2, phase: Math.random() * 6 });
      });
      for (var b = 0; b < 24; b++) {
        var bolt = new T.Mesh(new T.SphereGeometry(0.09, 6, 6), new T.MeshBasicMaterial({ color: 0xffe6c2 }));
        bolt.visible = false;
        scene.add(bolt);
        world.boltPool.push(bolt);
      }
      world.built = true;
    };
    if (shell.ready) shell.build();
    var s;
    function reset() {
      s = {
        x: 5, y: 6.5, angle: -Math.PI / 2, hp: 100, cooldown: 0, time: 0, endTime: 0,
        bolts: [], score: 0, won: false, dead: false, flash: 0,
        drones: spawns.map(function (sp) { return { x: sp[0], y: sp[1], hp: 2, alive: true }; })
      };
      world.drones.forEach(function (d, i) {
        d.x = spawns[i][0];
        d.y = spawns[i][1];
        d.hp = 2;
        d.alive = true;
        if (d.mesh) d.mesh.visible = true;
      });
    }
    function move(dx, dy) {
      var nx = s.x + dx;
      var ny = s.y + dy;
      if (!wall(nx + Math.sign(dx) * 0.22, s.y)) s.x = nx;
      if (!wall(s.x, ny + Math.sign(dy) * 0.22)) s.y = ny;
    }
    function segmentHitsWall(x1, y1, x2, y2) {
      var length = dist(x1, y1, x2, y2);
      var steps = Math.max(1, Math.ceil(length / 0.05));
      for (var i = 0; i <= steps; i++) {
        if (wall(lerp(x1, x2, i / steps), lerp(y1, y2, i / steps))) return true;
      }
      return false;
    }
    function shoot() {
      if (s.cooldown > 0 || s.dead || s.won) return;
      s.cooldown = 0.3;
      s.flash = 0.09;
      var dx = Math.cos(s.angle);
      var dy = Math.sin(s.angle);
      s.bolts.push({ x: s.x, y: s.y, vx: dx * 9, vy: dy * 9, life: 1.6 });
    }
    function update(dt, input) {
      input = input || emptyInput();
      if (s.won || s.dead) {
        s.endTime += dt;
        if ((input.auto && s.endTime > 2) || input.pressed.action) reset();
        return;
      }
      s.time += dt;
      s.cooldown = Math.max(0, s.cooldown - dt);
      s.flash = Math.max(0, s.flash - dt);
      var wantShoot = false;
      if (input.auto) {
        var target = null;
        var bd = Infinity;
        s.drones.forEach(function (d) {
          if (!d.alive) return;
          var dd = dist(s.x, s.y, d.x, d.y);
          if (dd < bd) {
            bd = dd;
            target = d;
          }
        });
        if (target) {
          var want = Math.atan2(target.y - s.y, target.x - s.x);
          var diff = angleDiff(s.angle, want);
          s.angle += clamp(diff, -2.6 * dt, 2.6 * dt);
          input.up = bd > 3.2 && Math.abs(diff) < 0.6;
          if (Math.abs(diff) < 0.12 && !segmentHitsWall(s.x, s.y, target.x, target.y)) wantShoot = true;
        }
      } else {
        s.angle += (input.mouseDX || 0) * 0.005;
        if (input.pressed.fire || input.pressed.action || input.pressed.pointer) wantShoot = true;
      }
      var forward = (input.up ? 1 : 0) - (input.down ? 1 : 0);
      var strafe = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      var ca = Math.cos(s.angle);
      var sa = Math.sin(s.angle);
      var mdx = (ca * forward * 2.4 - sa * strafe * 2.2) * dt;
      var mdy = (sa * forward * 2.4 + ca * strafe * 2.2) * dt;
      if (mdx || mdy) move(mdx, mdy);
      if (wantShoot) shoot();
      s.bolts.forEach(function (bolt) {
        var nx = bolt.x + bolt.vx * dt;
        var ny = bolt.y + bolt.vy * dt;
        bolt.life -= dt;
        if (segmentHitsWall(bolt.x, bolt.y, nx, ny)) {
          bolt.life = 0;
          return;
        }
        bolt.x = nx;
        bolt.y = ny;
        s.drones.forEach(function (d) {
          if (!d.alive || bolt.life <= 0) return;
          if (dist(bolt.x, bolt.y, d.x, d.y) < 0.5) {
            d.hp -= 1;
            bolt.life = 0;
            if (d.hp <= 0) {
              d.alive = false;
              s.score += 1;
            }
          }
        });
      });
      s.bolts = s.bolts.filter(function (bolt) { return bolt.life > 0; });
      s.drones.forEach(function (d) {
        if (!d.alive) return;
        var dd = dist(s.x, s.y, d.x, d.y);
        if (dd < 7 && !segmentHitsWall(d.x, d.y, s.x, s.y) && dd > 0.6) {
          var ux = (s.x - d.x) / dd;
          var uy = (s.y - d.y) / dd;
          var step = 0.85 * dt;
          if (!wall(d.x + ux * step, d.y + uy * step)) {
            d.x += ux * step;
            d.y += uy * step;
          }
        }
        if (dd < 0.62) {
          s.hp -= 26 * dt;
          if (s.hp <= 0) {
            s.hp = 0;
            s.dead = true;
            s.endTime = 0;
          }
        }
      });
      if (s.score >= spawns.length && !s.won) {
        s.won = true;
        s.endTime = 0;
      }
    }
    function draw(ctx) {
      if (shell.ready && world.built) {
        world.drones.forEach(function (d, i) {
          var sd = s.drones[i];
          d.mesh.visible = sd.alive;
          if (sd.alive) {
            d.x = sd.x;
            d.y = sd.y;
            d.mesh.position.set(sd.x, 1.25 + Math.sin(s.time * 2.4 + d.phase) * 0.12, sd.y);
            d.ring.rotation.x = s.time * 2 + d.phase;
            d.ring.rotation.y = s.time * 1.4;
          }
        });
        world.boltPool.forEach(function (meshB, i) {
          var bolt = s.bolts[i];
          meshB.visible = !!bolt;
          if (bolt) meshB.position.set(bolt.x, 1.25, bolt.y);
        });
        shell.camera.position.set(s.x, 1.25, s.y);
        shell.camera.lookAt(s.x + Math.cos(s.angle), 1.18, s.y + Math.sin(s.angle));
      }
      if (!blit3d(ctx, shell)) return;
      ctx.strokeStyle = s.flash > 0 ? '#ffe6c2' : 'rgba(255,230,194,.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 5, H / 2);
      ctx.lineTo(W / 2 + 5, H / 2);
      ctx.moveTo(W / 2, H / 2 - 5);
      ctx.lineTo(W / 2, H / 2 + 5);
      ctx.stroke();
      bar(ctx, 7, 7, 80, 6, s.hp / 100, '#e0715c');
      text(ctx, 'DRONES ' + s.score + '/' + spawns.length, 7, 17, '#9db8ff');
      if (s.won) {
        ctx.fillStyle = 'rgba(0,0,0,.45)';
        ctx.fillRect(0, 0, W, H);
        text(ctx, 'VAULT CLEARED', W / 2, 76, '#f2cf73', 'center', 12);
        text(ctx, Math.floor(s.time) + 's', W / 2, 94, '#9db8ff', 'center', 8);
      }
      if (s.dead) {
        ctx.fillStyle = 'rgba(0,0,0,.55)';
        ctx.fillRect(0, 0, W, H);
        text(ctx, 'SIGNAL LOST', W / 2, 78, '#e0715c', 'center', 12);
      }
    }
    reset();
    return { update: update, draw: draw, reset: reset, status: function () { return s.won ? 'completed' : s.dead ? 'failed' : 'running'; } };
  }

  var games = [
    {
      id: 'platformer-cavern',
      genre: 'platformer',
      name: 'Crystal Cavern',
      color: '#65d6c8',
      description: 'Momentum, coyote time, collectible coins, hazards and a side-scrolling camera in one compact platformer loop.',
      controls: '←/→ or A/D move · Space/W jump · Shift dash',
      objective: 'Collect the 8 crystals and reach the golden gate.',
      mechanics: ['platform physics', 'camera follow', 'collectibles', 'hazards'],
      create: createPlatformer
    },
    {
      id: 'racing-neon-sprint',
      genre: 'racing',
      name: 'Neon Sprint',
      color: '#e7c37d',
      description: 'Arcade top-down racing: acceleration, steering, off-road slowdown, lap timing and a three-lap objective.',
      controls: '↑/W accelerate · ↓/S brake · ←/→ steer · Shift drift',
      objective: 'Finish 3 laps while staying on the neon circuit.',
      mechanics: ['vehicle physics', 'lap detection', 'track collision', 'best time'],
      create: createRacing
    },
    {
      id: 'rpg-dungeon-duel',
      genre: 'rpg',
      name: 'Dungeon Duel',
      color: '#c99bff',
      description: 'Turn-based RPG combat with a two-hero party, selectable enemy targets, HP/MP resources, defensive play, potions and enemy AI.',
      controls: '↑/↓ choose · ←/→ target · Space/Enter confirm',
      objective: 'Defeat the three dungeon mobs before both heroes fall.',
      mechanics: ['turn order', 'target selection', 'party roles', 'enemy AI'],
      create: createRpg
    },
    {
      id: 'fps-raycast-hall',
      genre: 'fps',
      name: 'Raycast Hall',
      color: '#9db8ff',
      description: 'Retro pseudo-3D FPS renderer using raycasting, wall collision, target sprites, mouse aiming and visible projectile shots.',
      controls: 'W/S move · A/D or ←/→ strafe · mouse aim · Click/Space shoot',
      objective: 'Clear the four training targets in the maze hall.',
      mechanics: ['raycasting', 'mouse aim', 'projectiles', 'strafe movement'],
      create: createFps
    },
    {
      id: 'arena-starfall',
      genre: 'shooter',
      name: 'Starfall Arena',
      color: '#ff8f6b',
      description: 'Twin-stick survival arena with aimed bullets, escalating enemy waves, hit particles and a health loop.',
      controls: 'WASD/arrows move · mouse aim · Click/Space shoot',
      objective: 'Survive as long as possible and raise your score.',
      mechanics: ['twin-stick aim', 'wave scaling', 'collision combat', 'particles'],
      create: createArena
    },
    {
      id: 'survivor-void-swarm',
      genre: 'survivor',
      name: 'Void Swarm',
      color: '#8fe3a7',
      description: 'Vampire-Survivors-style auto-shooter: kiting, XP gems, level-ups with a choice of three stacking power-ups and escalating swarms.',
      controls: 'WASD/arrows move · ↑/↓ choose upgrade · Space confirm',
      objective: 'Survive the swarm as long as possible and stack power-ups.',
      mechanics: ['auto-attack', 'level-up choices', 'stacking power-ups', 'XP gems'],
      create: createSurvivor
    },
    {
      id: 'racing3d-hyperdrive',
      genre: 'racing 3d',
      name: 'Hyperdrive',
      color: '#ffd27d',
      description: 'Three.js 3D arcade racer: chase camera, neon track ribbon, drift physics, lap validation and a three-lap objective.',
      controls: '↑/W accelerate · ↓/S brake · ←/→ steer · Shift drift',
      objective: 'Finish 3 laps on the neon 3D circuit.',
      mechanics: ['three.js 3D', 'chase camera', 'vehicle physics', 'lap detection'],
      create: createRacing3d
    },
    {
      id: 'fps3d-void-vault',
      genre: 'fps 3d',
      name: 'Void Vault',
      color: '#7dd6ff',
      description: 'Three.js first-person shooter: real 3D maze, strafe movement, mouse aiming, projectile bolts and hunter drones.',
      controls: 'W/S move · A/D or ←/→ strafe · mouse aim · Click/Space shoot',
      objective: 'Destroy the six hunter drones before they drain your hull.',
      mechanics: ['three.js 3D', 'first-person', 'projectiles', 'enemy AI'],
      create: createFps3d
    },
    {
      id: 'puzzle-crystal-push',
      genre: 'puzzle',
      name: 'Crystal Push',
      color: '#8fe3a7',
      description: 'Grid puzzle logic inspired by Sokoban: deterministic movement, push rules, goals, reset and move counting.',
      controls: 'Arrow keys/WASD move · Space reset',
      objective: 'Push both blue crystals onto the golden circles.',
      mechanics: ['grid rules', 'push constraints', 'win validation', 'resettable state'],
      create: createPuzzle
    }
  ];

  function create(id) {
    var def = games.find(function (g) { return g.id === id; }) || games[0];
    return def.create();
  }

  global.GameplayLab = {
    games: games,
    width: W,
    height: H,
    create: create,
    emptyInput: emptyInput,
    press: press
  };
})(window);
