/* ASSET BOOK · voxel gallery
   Procedural 16×16 pixel textures + isometric cube previews. No image assets. */
(function () {
  'use strict';

  var W = 320, H = 180, PX = 16, TAU = Math.PI * 2;
  var blocks = [];
  var cards = [];
  var mounted = false;
  var active = false;
  var raf = null;
  var last = 0;
  var vopen = false;
  var scene = null;
  var vlastFocus = null;
  var copen = false;
  var cscene = null;
  var compSeed = 0;
  var viewMode = 'voxel';
  try { if (localStorage.getItem('assetbook:viewmode') === 'sprite') viewMode = 'sprite'; } catch (e) {}

  var texCache = {};
  function blockTex(meta, kind) {
    var key = meta.id + ':' + kind;
    if (!texCache[key]) texCache[key] = makeFace(meta, kind === 'top' ? 'top' : 'left');
    return texCache[key];
  }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function parse(hex) {
    var n = parseInt(hex.slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function shade(hex, f) {
    var c = parse(hex);
    var r = Math.max(0, Math.min(255, Math.round(c.r * f)));
    var g = Math.max(0, Math.min(255, Math.round(c.g * f)));
    var b = Math.max(0, Math.min(255, Math.round(c.b * f)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function jitter(hex, rnd, amount) {
    var c = parse(hex);
    var d = Math.round((rnd() - 0.5) * 2 * amount);
    return 'rgb(' + Math.max(0, Math.min(255, c.r + d)) + ',' +
      Math.max(0, Math.min(255, c.g + d)) + ',' +
      Math.max(0, Math.min(255, c.b + d)) + ')';
  }

  /* ------------------------------------------------------ texture painting -- */
  function paint(g, meta, face, frame) {
    var p = meta.palette;
    var rnd = rng(hash(meta.id + face + (frame || 0)));
    var base = p.base, light = p.light, dark = p.shade, accent = p.accent || p.base;
    var top = face === 'top';

    function px(x, y, col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    function noise(cols, bias) {
      for (var y = 0; y < PX; y++) {
        for (var x = 0; x < PX; x++) {
          var r = (rnd() + (bias || 0)) % 1;
          px(x, y, r < 0.56 ? cols[0] : r < 0.82 ? cols[1] : cols[2]);
        }
      }
    }
    // clean material: one flat surface with barely-visible grain
    function flat(col) {
      for (var y = 0; y < PX; y++) {
        for (var x = 0; x < PX; x++) {
          px(x, y, jitter(col, rnd, 4));
        }
      }
    }

    g.clearRect(0, 0, PX, PX);

    switch (meta.pattern) {
      case 'flower-grass':
      case 'grass':
        if (top) {
          noise([base, light, dark], 0.1);
          for (var i = 0; i < 10; i++) px((rnd() * PX) | 0, (rnd() * PX) | 0, shade(light, 1.08));
          if (meta.pattern === 'flower-grass') {
            var petals = ['#e8d24a', '#e05a6a', '#f2f2f2', '#9ac8ff'];
            for (var fl = 0; fl < 6; fl++) {
              var fpx = 2 + (rnd() * 11 | 0), fpy = 3 + (rnd() * 10 | 0);
              var pc = petals[(rnd() * petals.length) | 0];
              px(fpx, fpy, pc);
              px(fpx + 1, fpy, pc);
              px(fpx, fpy - 1, '#356026');
            }
          }
        } else {
          var dirt = accent;
          noise([dirt, shade(dirt, 0.82), shade(dirt, 1.15)]);
          for (var k = 0; k < 4; k++) {
            var gx = (rnd() * PX) | 0;
            for (var gy = 0; gy < 3 + (rnd() * 2 | 0); gy++) px(gx, gy, gy < 1 ? shade(light, 1.05) : base);
          }
        }
        break;

      case 'cobble':
        noise([base, shade(base, 0.9), light]);
        for (var c = 0; c < 7; c++) {
          var x0 = (rnd() * 12) | 0, y0 = (rnd() * 12) | 0;
          var w = 3 + (rnd() * 3 | 0), h = 2 + (rnd() * 3 | 0);
          g.fillStyle = shade(base, 0.72);
          g.fillRect(x0 - 1, y0 - 1, w + 2, h + 2);
          g.fillStyle = jitter(base, rnd, 14);
          g.fillRect(x0, y0, w, h);
          g.fillStyle = shade(light, 0.95);
          g.fillRect(x0, y0, w, 1);
        }
        break;

      case 'sand':
        noise([base, light, dark], 0.15);
        for (var s = 0; s < 6; s++) px((rnd() * PX) | 0, (rnd() * PX) | 0, shade(dark, 0.9));
        break;

      case 'gravel':
        noise([base, dark, light]);
        for (var g2 = 0; g2 < 9; g2++) {
          var px0 = (rnd() * 14) | 0, py0 = (rnd() * 14) | 0;
          px(px0, py0, shade(light, 1.05));
          px(px0 + 1, py0, shade(dark, 0.9));
          px(px0, py0 + 1, shade(dark, 0.85));
        }
        break;

      case 'planks':
        if (top) {
          flat(base);
        } else {
          for (var py = 0; py < PX; py++) {
            var row = (py / 4) | 0;
            var tone = [base, shade(base, 0.94), shade(base, 1.03)][row % 3];
            for (var pxx = 0; pxx < PX; pxx++) px(pxx, py, jitter(tone, rnd, 8));
          }
          for (var y2 = 3; y2 < PX; y2 += 4) { for (var x2 = 0; x2 < PX; x2++) px(x2, y2, shade(dark, 0.9)); }
          for (var j = 0; j < 3; j++) {
            var jx = (rnd() * 14 + 1) | 0;
            for (var jy = j * 4; jy < j * 4 + 3; jy++) px(jx, jy, shade(dark, 0.85));
          }
        }
        break;

      case 'log':
        if (top) {
          for (var ty = 0; ty < PX; ty++) {
            for (var tx = 0; tx < PX; tx++) {
              var d = Math.max(Math.abs(tx - 7.5), Math.abs(ty - 7.5));
              var band = Math.floor(d / 2) % 2;
              px(tx, ty, band ? accent : shade(accent, 0.85));
            }
          }
          for (var r2 = 2; r2 <= 6; r2 += 2) {
            g.strokeStyle = shade(dark, 0.85);
            g.strokeRect(8 - r2, 8 - r2, r2 * 2, r2 * 2);
          }
        } else {
          for (var bx = 0; bx < PX; bx++) {
            var stripe = bx % 4 === 0 ? dark : base;
            for (var by = 0; by < PX; by++) px(bx, by, jitter(by % 5 === 0 ? shade(base, 0.9) : stripe, rnd, 7));
          }
          for (var n = 0; n < 12; n++) px((rnd() * PX) | 0, (rnd() * PX) | 0, shade(dark, 0.8));
        }
        break;

      case 'ore':
        noise([base, shade(base, 0.92), light]);
        for (var o = 0; o < 4; o++) {
          var ox = 1 + (rnd() * 12) | 0, oy = 1 + (rnd() * 12) | 0;
          var pts = [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1]];
          for (var q = 0; q < 4 + (rnd() * 2 | 0); q++) {
            var pt = pts[(rnd() * pts.length) | 0];
            px(ox + pt[0], oy + pt[1], q === 0 ? shade(accent, 1.15) : jitter(accent, rnd, 16));
          }
          px(ox - 1, oy - 1, shade(accent, 0.55));
        }
        break;

      case 'snow':
        noise([light, base, shade(base, 0.96)], 0.2);
        for (var sn = 0; sn < 8; sn++) px((rnd() * PX) | 0, (rnd() * PX) | 0, '#ffffff');
        break;

      case 'ice':
        noise([base, shade(base, 0.94), light], 0.15);
        for (var ic = 0; ic < 5; ic++) {
          var ix = (rnd() * 10) | 0, iy = (rnd() * 10) | 0;
          for (var d2 = 0; d2 < 5; d2++) {
            px(ix + d2, iy + d2, light);
            px(ix + d2, iy + d2 - 1, shade(light, 1.05));
          }
        }
        break;

      case 'liquid':
        noise([base, shade(base, 0.9), shade(base, 1.1)], 0.1);
        var wave = (frame || 0) * 2;
        for (var ly = 0; ly < PX; ly++) {
          for (var lx = 0; lx < PX; lx++) {
            var v = Math.sin((lx + wave) * 0.75 + ly * 0.9);
            if (v > 0.55) px(lx, ly, light);
            else if (v < -0.7) px(lx, ly, shade(dark, 0.92));
          }
        }
        break;

      case 'obsidian':
        noise([base, dark, shade(base, 1.25)], 0.05);
        for (var ob = 0; ob < 5; ob++) px((rnd() * PX) | 0, (rnd() * PX) | 0, accent);
        break;

      case 'glow':
        noise([base, shade(base, 0.9), light], 0.15);
        for (var gl = 0; gl < 16; gl++) {
          var gpx = (rnd() * PX) | 0, gpy = (rnd() * PX) | 0;
          px(gpx, gpy, accent);
          if (rnd() < 0.5) px(gpx + 1, gpy, shade(accent, 1.15));
        }
        break;

      case 'mossy':
        noise([base, shade(base, 0.9), light]);
        for (var m = 0; m < 6; m++) {
          var mx = (rnd() * 13) | 0, my = (rnd() * 13) | 0;
          g.fillStyle = accent;
          g.fillRect(mx, my, 2 + (rnd() * 2 | 0), 1 + (rnd() * 2 | 0));
        }
        break;

      case 'bricks':
        g.fillStyle = accent;
        g.fillRect(0, 0, PX, PX);
        for (var bry = 0; bry < PX; bry += 4) {
          var offset = ((bry / 4) % 2) ? 4 : 0;
          for (var brx = -offset; brx < PX; brx += 8) {
            g.fillStyle = jitter(base, rnd, 10);
            g.fillRect(brx + 1, bry + 1, 6, 3);
            g.fillStyle = shade(light, 0.95);
            g.fillRect(brx + 1, bry + 1, 6, 1);
          }
        }
        break;

      case 'tnt':
        noise([base, shade(base, 0.92), light]);
        if (top) {
          g.fillStyle = shade(dark, 0.85);
          g.fillRect(2, 2, 12, 12);
          g.fillStyle = shade(base, 0.72);
          g.fillRect(3, 3, 10, 10);
          g.fillStyle = '#20261f';
          g.fillRect(3, 7, 10, 2);
          g.fillRect(7, 3, 2, 10);
          g.fillStyle = accent;
          g.fillRect(1, 1, 2, 2);
          g.fillRect(13, 1, 2, 2);
          g.fillRect(1, 13, 2, 2);
          g.fillRect(13, 13, 2, 2);
        } else {
          g.fillStyle = accent;
          g.fillRect(0, 5, PX, 5);
          g.fillStyle = shade(base, 0.6);
          g.fillRect(0, 4, PX, 1);
          g.fillRect(0, 10, PX, 1);
          g.fillStyle = '#20261f';
          for (var tt = 0; tt < 3; tt++) g.fillRect(3 + tt * 4, 7, 2, 1);
        }
        break;

      case 'leaves':
        noise([base, shade(base, 0.86), light], 0.1);
        for (var lv = 0; lv < 22; lv++) {
          px((rnd() * PX) | 0, (rnd() * PX) | 0, rnd() < 0.45 ? accent : shade(light, 1.06));
        }
        break;

      case 'metal':
        for (var my = 0; my < PX; my++) {
          var mtone = my % 4 === 0 ? shade(light, 0.96) : base;
          for (var mx = 0; mx < PX; mx++) px(mx, my, jitter(mtone, rnd, 6));
        }
        var bolts = [[2, 2], [13, 2], [2, 13], [13, 13]];
        for (var bv = 0; bv < bolts.length; bv++) {
          px(bolts[bv][0], bolts[bv][1], light);
          px(bolts[bv][0] + 1, bolts[bv][1], shade(base, 0.72));
          px(bolts[bv][0], bolts[bv][1] + 1, shade(base, 0.78));
        }
        for (var ds = 0; ds < 6; ds++) px(4 + ds, 11 - ds, shade(light, 1.08));
        break;

      case 'gem':
        g.fillStyle = base;
        g.fillRect(0, 0, PX, PX);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(16, 0); g.lineTo(8, 9); g.closePath();
        g.fillStyle = light; g.fill();
        g.beginPath(); g.moveTo(0, 16); g.lineTo(8, 7); g.lineTo(16, 16); g.closePath();
        g.fillStyle = shade(base, 0.9); g.fill();
        g.beginPath(); g.moveTo(8, 1); g.lineTo(12, 8); g.lineTo(4, 8); g.closePath();
        g.fillStyle = accent; g.fill();
        px(5, 4, '#ffffff');
        px(11, 11, shade(light, 0.92));
        break;

      case 'books':
        if (top) {
          flat(base);
        } else {
          g.fillStyle = shade(base, 0.9);
          g.fillRect(0, 0, PX, PX);
          g.fillStyle = shade(base, 0.8);
          for (var sy = 2; sy < PX; sy += 4) g.fillRect(0, sy + 2, PX, 1);
          g.fillStyle = base;
          g.fillRect(0, 0, PX, 2);
          g.fillRect(0, 14, PX, 2);
          var bx = 1;
          var spines = [accent, light, shade(accent, 1.2), '#4a6fa8', '#7a9a4a', '#c9a26a'];
          while (bx < 15) {
            var bw = 1 + (rnd() * 2 | 0);
            g.fillStyle = spines[(rnd() * spines.length) | 0];
            g.fillRect(bx, 3, bw, 11);
            g.fillStyle = 'rgba(0,0,0,0.3)';
            g.fillRect(bx + bw - 1, 3, 1, 11);
            bx += bw + 1;
          }
        }
        break;

      case 'table':
        for (var ty2 = 0; ty2 < PX; ty2++) {
          var trow = [base, shade(base, 0.94)][(ty2 / 4 | 0) % 2];
          for (var tx2 = 0; tx2 < PX; tx2++) px(tx2, ty2, jitter(trow, rnd, 6));
        }
        if (top) {
          flat(base);
        } else {
          // legs and cross-brace on the sides
          g.fillStyle = shade(dark, 0.82);
          g.fillRect(2, 2, 2, 12);
          g.fillRect(12, 2, 2, 12);
          g.fillRect(4, 7, 8, 2);
          g.fillStyle = light;
          g.fillRect(2, 2, 2, 1);
          g.fillRect(12, 2, 2, 1);
        }
        break;

      case 'furnace':
        noise([base, shade(base, 0.94), light]);
        if (top) {
          g.fillStyle = shade(dark, 0.7);
          g.fillRect(4, 4, 8, 8);
          g.fillStyle = '#141416';
          g.fillRect(5, 5, 6, 6);
          g.fillStyle = shade(light, 0.95);
          for (var fv = 0; fv < 3; fv++) g.fillRect(5, 6 + fv * 2, 6, 1);
          g.strokeStyle = shade(dark, 0.8);
          g.strokeRect(0.5, 0.5, 15, 15);
        } else {
          g.fillStyle = '#141416';
          g.fillRect(3, 5, 10, 9);
          var eg = g.createLinearGradient(0, 9, 0, 14);
          eg.addColorStop(0, 'rgba(255,150,60,0)');
          eg.addColorStop(1, 'rgba(255,120,40,0.9)');
          g.fillStyle = eg;
          g.fillRect(4, 9, 8, 4);
          g.fillStyle = light;
          g.fillRect(2, 4, 12, 1);
          g.fillStyle = shade(dark, 0.8);
          for (var gb = 0; gb < 4; gb++) g.fillRect(4 + gb * 2, 12, 1, 2);
        }
        break;

      case 'chest':
        if (top) {
          flat(base);
        } else {
          // three vertical boards
          for (var cx2 = 0; cx2 < PX; cx2++) {
            var board = (cx2 < 5 || cx2 > 10) ? base : shade(base, 0.97);
            for (var cy2 = 0; cy2 < PX; cy2++) px(cx2, cy2, jitter(board, rnd, 6));
          }
          for (var seam = 0; seam < PX; seam++) {
            px(5, seam, shade(dark, 0.9));
            px(10, seam, shade(dark, 0.9));
          }
          // dark rim
          g.fillStyle = shade(dark, 0.82);
          g.fillRect(0, 0, PX, 1);
          g.fillRect(0, 15, PX, 1);
          g.fillRect(0, 0, 1, PX);
          g.fillRect(15, 0, 1, PX);
          // iron band across the lid seam
          g.fillStyle = '#565a64';
          g.fillRect(1, 3, 14, 2);
          g.fillStyle = '#8b909c';
          g.fillRect(1, 3, 14, 1);
          g.fillStyle = shade(dark, 0.75);
          g.fillRect(1, 5, 14, 1);
          // brass latch
          g.fillStyle = shade(accent, 0.85);
          g.fillRect(7, 4, 2, 5);
          g.fillStyle = accent;
          g.fillRect(7, 4, 2, 1);
          g.fillStyle = '#3a2a12';
          g.fillRect(7, 6, 2, 1);
          g.fillStyle = shade(dark, 0.85);
          g.fillRect(6, 8, 4, 1);
        }
        break;

      case 'wool':
        noise([base, shade(base, 0.97), light], 0.1);
        for (var wf = 0; wf < 26; wf++) {
          px((rnd() * PX) | 0, (rnd() * PX) | 0, rnd() < 0.5 ? shade(light, 1.04) : shade(base, 0.9));
        }
        break;

      case 'glass':
        g.clearRect(0, 0, PX, PX);
        g.fillStyle = 'rgba(150,215,235,0.26)';
        g.fillRect(0, 0, PX, PX);
        g.strokeStyle = 'rgba(235,250,255,0.92)';
        g.lineWidth = 1;
        g.strokeRect(0.5, 0.5, 15, 15);
        g.strokeStyle = 'rgba(220,245,255,0.35)';
        g.strokeRect(2.5, 2.5, 11, 11);
        g.strokeStyle = 'rgba(255,255,255,0.6)';
        g.beginPath();
        g.moveTo(3.5, 12.5); g.lineTo(10.5, 3.5);
        g.moveTo(7.5, 14.5); g.lineTo(13.5, 7.5);
        g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.4)';
        g.fillRect(0, 0, 3, 1);
        g.fillRect(0, 0, 1, 3);
        g.fillRect(13, 15, 3, 1);
        break;

      case 'terracotta':
        for (var ty3 = 0; ty3 < PX; ty3++) {
          var ttone = (ty3 / 4 | 0) % 2 ? shade(base, 0.94) : base;
          for (var tx3 = 0; tx3 < PX; tx3++) px(tx3, ty3, jitter(ttone, rnd, 7));
        }
        if (top) {
          g.fillStyle = shade(base, 0.9);
          g.fillRect(1, 1, 14, 14);
          g.fillStyle = accent;
          g.fillRect(2, 2, 12, 12);
          g.fillStyle = base;
          g.fillRect(4, 4, 8, 8);
          g.fillStyle = shade(light, 0.98);
          g.fillRect(6, 6, 4, 4);
          g.fillStyle = shade(dark, 0.88);
          g.fillRect(7, 7, 2, 2);
          g.strokeStyle = shade(dark, 0.8);
          g.strokeRect(0.5, 0.5, 15, 15);
        } else {
          for (var ts = 0; ts < 8; ts++) px((rnd() * PX) | 0, (rnd() * PX) | 0, shade(dark, 0.92));
          g.fillStyle = shade(light, 0.95);
          g.fillRect(0, 0, PX, 1);
        }
        break;

      case 'wavy':
        for (var wy = 0; wy < PX; wy++) {
          for (var wx = 0; wx < PX; wx++) {
            var wv = Math.sin((wx + wy * 0.7) * 0.95);
            var wtone = wv > 0.35 ? base : wv < -0.4 ? shade(dark, 0.95) : shade(base, 0.9);
            px(wx, wy, jitter(wtone, rnd, 6));
          }
        }
        break;

      case 'column':
        for (var kx = 0; kx < PX; kx++) {
          var ktone = kx % 4 < 2 ? base : shade(base, 0.78);
          for (var ky = 0; ky < PX; ky++) px(kx, ky, jitter(ktone, rnd, 6));
        }
        g.fillStyle = shade(dark, 0.8);
        for (var cr = 0; cr < 3; cr++) {
          var cx3 = 1 + (rnd() * 12) | 0;
          g.fillRect(cx3, 4 + cr * 4, 2 + (rnd() * 3 | 0), 1);
        }
        break;

      default:
        noise([base, dark, light]);
    }
  }

  function makeFace(meta, face, frame) {
    var c = document.createElement('canvas');
    c.width = PX;
    c.height = PX;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    paint(g, meta, face, frame);
    if (face === 'left' || face === 'right') {
      if (meta.pattern === 'glass') {
        g.fillStyle = face === 'left' ? 'rgba(0,0,0,0.05)' : 'rgba(0,0,0,0.1)';
      } else {
        g.fillStyle = face === 'left' ? 'rgba(0,0,0,0.20)' : 'rgba(0,0,0,0.38)';
      }
      g.fillRect(0, 0, PX, PX);
    }
    return c;
  }

  /* ------------------------------------------------------------- iso cube -- */
  function drawFace(ctx, img, ox, oy, ux, uy, vx, vy) {
    ctx.save();
    ctx.transform(ux / PX, uy / PX, vx / PX, vy / PX, ox, oy);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }

  function backdrop(ctx) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0c0f16');
    g.addColorStop(1, '#07090d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(130,150,190,0.08)';
    ctx.lineWidth = 0.6;
    for (var i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + i * 26, 146);
      ctx.lineTo(W / 2 + i * 90, 172);
      ctx.stroke();
    }
    for (var k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(20, 148 + k * 7);
      ctx.lineTo(W - 20, 148 + k * 7);
      ctx.stroke();
    }
  }

  function VPlayer(canvas, meta) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.meta = meta;
    this.time = 0;
    this.scale = canvas.width / W;
    this.mode = viewMode;
    this.faces = {
      top: makeFace(meta, 'top'),
      left: makeFace(meta, 'left'),
      right: makeFace(meta, 'right')
    };
    if (meta.pattern === 'liquid') {
      this.frames = { top: [], left: [], right: [] };
      for (var f = 0; f < 4; f++) {
        this.frames.top.push(makeFace(meta, 'top', f));
        this.frames.left.push(makeFace(meta, 'left', f));
        this.frames.right.push(makeFace(meta, 'right', f));
      }
    }
  }

  VPlayer.prototype.render = function () {
    if (this.mode === 'sprite') { this.renderSprite(); return; }
    var ctx = this.ctx;
    var s = this.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.imageSmoothingEnabled = false;

    backdrop(ctx);

    var e = 46;
    var cx = W / 2;
    var cy = 96 + Math.sin(this.time * 1.7) * 2;
    var meta = this.meta;

    // ground shadow
    ctx.beginPath();
    ctx.ellipse(cx, 146, 42, 9, 0, 0, TAU);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();

    // glow for light / gem blocks
    if (meta.pattern === 'glow' || meta.pattern === 'liquid' && meta.palette.accent) {
      var pulse = 0.25 + 0.1 * Math.sin(this.time * 3);
      var gr = ctx.createRadialGradient(cx, cy, 4, cx, cy, 70);
      gr.addColorStop(0, 'rgba(255,220,140,' + pulse + ')');
      gr.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
    }

    var f = this.faces;
    if (this.frames) {
      var fi = Math.floor(this.time * 5) % 4;
      f = { top: this.frames.top[fi], left: this.frames.left[fi], right: this.frames.right[fi] };
    }

    drawFace(ctx, f.left, cx - e, cy - e / 2, e, e / 2, 0, e);
    drawFace(ctx, f.right, cx, cy, e, -e / 2, 0, e);
    drawFace(ctx, f.top, cx, cy - e, e, e / 2, -e, e / 2);

    // tiny sparkles around shiny blocks
    if (meta.pattern === 'ore' || meta.pattern === 'glow' || meta.pattern === 'liquid') {
      for (var i = 0; i < 3; i++) {
        var a = this.time * 0.9 + i * TAU / 3;
        var sx = cx + Math.cos(a) * 58;
        var sy = cy - 18 + Math.sin(a * 1.3) * 30;
        var al = 0.35 + 0.35 * Math.sin(this.time * 2 + i);
        ctx.fillStyle = 'rgba(255,255,255,' + Math.max(0, al) + ')';
        ctx.fillRect(sx, sy, 1.6, 1.6);
      }
    }
  };

  VPlayer.prototype.renderSprite = function () {
    var ctx = this.ctx;
    var s = this.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.imageSmoothingEnabled = false;

    backdrop(ctx);

    var meta = this.meta;
    var tex = blockTex(meta, 'top');
    if (this.frames) tex = this.frames.top[Math.floor(this.time * 5) % 4];

    var size = 104;
    var cx = W / 2;
    var cy = 84 + Math.sin(this.time * 1.4) * 2;

    ctx.beginPath();
    ctx.ellipse(cx, 146, 46, 9, 0, 0, TAU);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();

    if (meta.pattern === 'glow' || meta.pattern === 'liquid') {
      var pulse = 0.22 + 0.1 * Math.sin(this.time * 3);
      var gr = ctx.createRadialGradient(cx, cy, 4, cx, cy, 84);
      gr.addColorStop(0, 'rgba(255,220,140,' + pulse + ')');
      gr.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.drawImage(tex, cx - size / 2, cy - size / 2, size, size);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - size / 2 + 0.5, cy - size / 2 + 0.5, size - 1, size - 1);

    if (meta.pattern === 'ore' || meta.pattern === 'glow' || meta.pattern === 'liquid') {
      for (var i = 0; i < 3; i++) {
        var a = this.time * 0.9 + i * TAU / 3;
        var sx = cx + Math.cos(a) * 62;
        var sy = cy - 6 + Math.sin(a * 1.3) * 34;
        var al = 0.3 + 0.35 * Math.sin(this.time * 2 + i);
        ctx.fillStyle = 'rgba(255,255,255,' + Math.max(0, al) + ')';
        ctx.fillRect(sx, sy, 1.6, 1.6);
      }
    }
  };

  /* ---------------------------------------------------------------- cards -- */
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function buildCards() {
    var grid = document.getElementById('voxel-grid');
    if (!grid) return;
    grid.innerHTML = '';
    cards = [];
    blocks.forEach(function (meta) {
      var el = document.createElement('article');
      el.className = 'card voxel-card';
      var tags = (meta.tags || []).slice(0, 3).map(function (tag) {
        return '<span>' + esc(tag) + '</span>';
      }).join('');
      el.innerHTML =
        '<div class="card__stage">' +
          '<canvas width="640" height="360" aria-hidden="true"></canvas>' +
          '<div class="card__badges">' +
            '<span class="badge badge--cat" style="--c:#7fd7c4"><i class="dot" style="--c:#7fd7c4"></i>VOXEL</span>' +
            '<span class="badge badge--dur">16×16</span>' +
          '</div>' +
        '</div>' +
        '<div class="card__body">' +
          '<h3 class="card__name">' + esc(meta.name) + '</h3>' +
          '<p class="card__id">' + esc(meta.id) + '</p>' +
          '<p class="card__tags">' + tags + '</p>' +
        '</div>';
      grid.appendChild(el);
      var p = new VPlayer(el.querySelector('canvas'), meta);
      p.render();
      cards.push(p);
      el.addEventListener('click', function () { openVoxel(meta.id); });
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', 'Open ' + meta.name + ' biome preview');
      el.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openVoxel(meta.id); }
      });
    });
    var count = document.getElementById('voxel-count');
    if (count) count.textContent = blocks.length + ' blocks';
    var rail = document.getElementById('nav-voxel-count');
    if (rail) rail.textContent = String(blocks.length);
  }

  function loop(now) {
    if (!active) { raf = null; return; }
    var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    var app = window.ASSETBOOK;
    var motion = !(app && app.state && app.state.motion === false) || (app && app.state && app.state.view === 'voxel');
    if (motion) {
      for (var i = 0; i < cards.length; i++) {
        cards[i].time += dt;
        cards[i].render();
      }
      if (vopen && scene) {
        scene.time += dt;
        scene.render();
      }
      if (copen && cscene) {
        cscene.time += dt;
        cscene.render();
      }
    }
    raf = requestAnimationFrame(loop);
  }

  function mount() {
    if (mounted) return;
    blocks = (window.VOXEL_MANIFEST && window.VOXEL_MANIFEST.blocks) || [];
    if (!blocks.length) return;
    buildCards();
    mounted = true;
  }

  function setActive(on) {
    active = !!on;
    if (on) {
      mount();
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    }
  }

  /* --------------------------------------------------------- biome scene -- */
  function perlin(seed) {
    var perm = [];
    for (var i = 0; i < 256; i++) perm[i] = i;
    var rnd = rng(seed);
    for (var j = 255; j > 0; j--) {
      var k = (rnd() * (j + 1)) | 0;
      var tmp = perm[j]; perm[j] = perm[k]; perm[k] = tmp;
    }
    var p = new Uint8Array(512);
    for (var m = 0; m < 512; m++) p[m] = perm[m & 255];

    function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
    function lerp2(a, b, t) { return a + (b - a) * t; }
    function grad(h, x, y) {
      switch (h & 3) {
        case 0: return x + y;
        case 1: return -x + y;
        case 2: return x - y;
        default: return -x - y;
      }
    }

    return function (x, y) {
      var X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
      var xf = x - Math.floor(x), yf = y - Math.floor(y);
      var u = fade(xf), v = fade(yf);
      var aa = p[p[X] + Y], ab = p[p[X] + Y + 1], ba = p[p[X + 1] + Y], bb = p[p[X + 1] + Y + 1];
      var x1 = lerp2(grad(aa, xf, yf), grad(ba, xf - 1, yf), u);
      var x2 = lerp2(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u);
      return lerp2(x1, x2, v);
    };
  }

  function fbm(noise, x, y) {
    var v = 0, amp = 0.5, f = 1;
    for (var o = 0; o < 3; o++) {
      v += noise(x * f, y * f) * amp;
      f *= 2;
      amp *= 0.5;
    }
    return v;
  }

  function Scene(canvas, meta, seed) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.meta = meta;
    this.seed = seed;
    this.scale = canvas.width / W;
    this.time = 0;
    this.n = 13;
    this.faces = {
      top: makeFace(meta, 'top'),
      left: makeFace(meta, 'left'),
      right: makeFace(meta, 'right')
    };
    if (meta.pattern === 'liquid') {
      this.frames = { top: [], left: [], right: [] };
      for (var f = 0; f < 4; f++) {
        this.frames.top.push(makeFace(meta, 'top', f));
        this.frames.left.push(makeFace(meta, 'left', f));
        this.frames.right.push(makeFace(meta, 'right', f));
      }
    }
    this.buildWorld();
  }

  Scene.prototype.buildWorld = function () {
    var n = this.n;
    var noise = perlin(this.seed);
    this.heights = [];
    this.holes = 0;
    this.pits = [];
    var hrnd = rng(this.seed ^ 0x9e3779b9);
    var craterX = 4 + Math.floor(hrnd() * (n - 8));
    var craterY = 4 + Math.floor(hrnd() * (n - 8));
    var craterR = 1.3 + hrnd() * 1.1;
    for (var gy = 0; gy < n; gy++) {
      var row = [];
      this.pits[gy] = [];
      for (var gx = 0; gx < n; gx++) {
        this.pits[gy][gx] = false;
        var v = fbm(noise, gx * 0.3 + 5, gy * 0.3 + 5);
        var ridge = 1 - Math.abs(fbm(noise, gx * 0.14 + 21, gy * 0.14 + 21));
        var rim = Math.min(gx, gy, n - 1 - gx, n - 1 - gy);
        // only the outermost ring is pinned low: no more radial "pyramid" ramp
        var edge = rim <= 1 ? 0.22 : 1;
        var broad = fbm(noise, gx * 0.15 + 91, gy * 0.15 + 13);
        var h = 1 + Math.round(((v * 0.5 + 0.5) * 2.3 + (broad * 0.5 + 0.5) * 2.0 + ridge * 0.9) * edge);

        // ragged coastline: the island outline changes with the seed instead of a perfect diamond
        var coast = fbm(noise, gx * 0.55 + 201, gy * 0.55 + 77);
        if ((rim === 0 && coast > 0.24) || (rim === 1 && coast > 0.58)) {
          this.holes++;
          row.push(0);
          continue;
        }

        // a guaranteed central crater + smaller random sinkholes punch real holes through the island
        var hole = fbm(noise, gx * 0.19 + 57, gy * 0.19 + 41);
        var crater = Math.hypot(gx - craterX, gy - craterY) < craterR;
        if (rim > 1 && h > 1 && (crater || hole > 0.42)) {
          this.holes++;
          this.pits[gy][gx] = true;
          row.push(0);
          continue;
        }
        row.push(Math.max(1, Math.min(5, h)));
      }
      this.heights.push(row);
    }
  };

  Scene.prototype.render = function () {
    var ctx = this.ctx;
    var s = this.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.imageSmoothingEnabled = false;

    // sky
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#131c2d');
    sky.addColorStop(0.55, '#0d1420');
    sky.addColorStop(1, '#070a10');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // sun
    var sx = 246, sy = 42;
    var sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, 54);
    sg.addColorStop(0, 'rgba(255,225,170,0.75)');
    sg.addColorStop(0.25, 'rgba(255,200,130,0.25)');
    sg.addColorStop(1, 'rgba(255,190,120,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,235,200,0.9)';
    ctx.beginPath();
    ctx.arc(sx, sy, 7, 0, TAU);
    ctx.fill();

    // horizon haze
    var haze = ctx.createLinearGradient(0, 70, 0, 130);
    haze.addColorStop(0, 'rgba(120,150,200,0)');
    haze.addColorStop(1, 'rgba(90,120,170,0.14)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 70, W, 70);

    var e = 13; // vertical block edge
    var tw = 24, th = 12;
    var ox = W / 2, oy = 34;
    var n = this.n;
    var f = this.faces;
    if (this.frames) {
      var fi = Math.floor(this.time * 5) % 4;
      f = { top: this.frames.top[fi], left: this.frames.left[fi], right: this.frames.right[fi] };
    }

    // island shadow
    ctx.beginPath();
    ctx.ellipse(ox, 158, 118, 16, 0, 0, TAU);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fill();

    for (var d = 0; d < n * 2 - 1; d++) {
      for (var gy = 0; gy < n; gy++) {
        var gx = d - gy;
        if (gx < 0 || gx >= n) continue;
        var h = this.heights[gy][gx];
        var x = ox + (gx - gy) * tw / 2;
        if (!h) {
          if (!this.pits[gy][gx]) continue;
          var py = oy + (gx + gy) * th / 2 - e;
          var hg = ctx.createRadialGradient(x, py, 1, x, py, tw * 0.72);
          hg.addColorStop(0, 'rgba(0,0,0,0.98)');
          hg.addColorStop(0.55, 'rgba(4,7,4,0.94)');
          hg.addColorStop(0.9, 'rgba(18,32,16,0.55)');
          hg.addColorStop(1, 'rgba(40,70,34,0)');
          ctx.beginPath();
          ctx.moveTo(x, py - th / 2);
          ctx.lineTo(x + tw / 2, py);
          ctx.lineTo(x, py + th / 2);
          ctx.lineTo(x - tw / 2, py);
          ctx.closePath();
          ctx.fillStyle = hg;
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = 'rgba(200,255,180,0.10)';
          ctx.stroke();
          continue;
        }
        var y = oy + (gx + gy) * th / 2 - h * e;

        var hR = gx + 1 < n ? this.heights[gy][gx + 1] : 0;
        var hL = gy + 1 < n ? this.heights[gy + 1][gx] : 0;
        var layersR = Math.max(0, h - hR);
        var layersL = Math.max(0, h - hL);

        // left side, layer by layer
        for (var l = 0; l < layersL; l++) {
          drawFace(ctx, f.left, x - tw / 2, y + l * e, tw / 2, th / 2, 0, e);
        }
        // right side
        for (var r = 0; r < layersR; r++) {
          drawFace(ctx, f.right, x, y + th / 2 + r * e, tw / 2, -th / 2, 0, e);
        }
        // top
        drawFace(ctx, f.top, x, y - th / 2, tw / 2, th / 2, -tw / 2, th / 2);
      }
    }

    // floating dust
    for (var i = 0; i < 20; i++) {
      var a = this.time * 0.25 + i * 1.7;
      var dx = ox + Math.cos(a + i) * (70 + (i % 5) * 18);
      var dy = 40 + (i * 37 % 90) + Math.sin(a * 1.3 + i) * 8;
      ctx.fillStyle = 'rgba(255,240,210,' + (0.12 + 0.12 * Math.sin(this.time + i)) + ')';
      ctx.fillRect(dx, dy, 1.2, 1.2);
    }

    // vignette
    var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  };

  /* --------------------------------------------------------- sprite level -- */
  function SpriteLevel(canvas, entries, seed, meta) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = canvas.width / W;
    this.time = 0;
    this.entries = entries;
    this.seed = seed;
    this.meta = meta || null;
    this.cols = 32;
    this.tile = 10;
    this.build();
  }

  SpriteLevel.prototype.build = function () {
    var noise = perlin(this.seed);
    var mats = [];
    for (var q = 0; q < this.entries.length; q++) {
      var e = this.entries[q];
      var meta = blockById(e.id);
      if (!meta || e.presence <= 0) continue;
      mats.push({
        meta: meta,
        w: e.presence / 10,
        pref: e.height / 10,
        fn: perlin(this.seed + hash(meta.id) + q * 31)
      });
    }
    if (!mats.length) {
      mats.push({ meta: blockById('stone'), w: 1, pref: 0, fn: perlin(this.seed) });
    }

    var base = mats[0];
    var extras = mats.slice(1);

    this.cells = [];

    // first pass: sample broad + detail noise, then stretch the row to full height range
    var raw = [], det = [], mn = 1e9, mx = -1e9;
    for (var x = 0; x < this.cols; x++) {
      var rv = fbm(noise, x * 0.11 + 3, 7.5);
      var dv = fbm(noise, x * 0.31 + 11, 2.5);
      raw.push(rv);
      det.push(dv);
      if (rv < mn) mn = rv;
      if (rv > mx) mx = rv;
    }
    var span = Math.max(0.0001, mx - mn);

    var heights = [];
    for (var hx = 0; hx < this.cols; hx++) {
      var hn0 = (raw[hx] - mn) / span;
      var dn0 = (det[hx] + 1) / 2;
      var hv = 2 + Math.round(Math.pow(hn0, 1.25) * 8 + dn0 * 3);
      heights.push(Math.max(3, Math.min(12, hv)));
    }

    // each extra material claims a fixed share of columns (its Presence), picking the
    // lowest mask scores so the patches stay grouped, and stacks 2–3 blocks high
    var extraMasks = [];
    for (var em0 = 0; em0 < extras.length; em0++) {
      var mv = [], emn = 1e9, emx = -1e9;
      for (var mx2 = 0; mx2 < this.cols; mx2++) {
        var val = fbm(extras[em0].fn, mx2 * 0.4 + 4, 2.5);
        mv.push(val);
        if (val < emn) emn = val;
        if (val > emx) emx = val;
      }
      extraMasks.push({ v: mv, mn: emn, span: Math.max(0.0001, emx - emn) });
    }

    var extraSel = [];
    for (var em = 0; em < extras.length; em++) {
      var mm = extraMasks[em];
      var mat0 = extras[em];
      var ranked = [];
      for (var rx = 0; rx < this.cols; rx++) {
        var rmask = (mm.v[rx] - mm.mn) / mm.span;
        var raff = 1 - Math.abs(((heights[rx] - 3) / 9) - mat0.pref);
        ranked.push({ x: rx, s: rmask + 0.3 * (1 - raff) });
      }
      ranked.sort(function (a, b) { return a.s - b.s; });
      var count = Math.max(1, Math.round(this.cols * (0.05 + 0.34 * mat0.w)));
      var sel = {};
      for (var r = 0; r < count; r++) sel[ranked[r].x] = r < count * 0.35 ? 3 : 2;
      // widen the patches so stone reads as mounds, never one-block spires
      var keys = Object.keys(sel);
      for (var ki = 0; ki < keys.length; ki++) {
        var kx = Number(keys[ki]);
        if (kx > 0 && !sel[kx - 1]) sel[kx - 1] = 2;
        if (kx < this.cols - 1 && !sel[kx + 1]) sel[kx + 1] = 2;
      }
      extraSel.push(sel);
    }

    for (var x2 = 0; x2 < this.cols; x2++) {
      var h = heights[x2];
      var layers = [];
      for (var l = 0; l < h; l++) layers.push(base.meta.id);

      for (var m = 0; m < extras.length; m++) {
        var depth = extraSel[m][x2];
        if (!depth) continue;
        for (var t = 0; t < depth && layers.length < 18; t++) layers.unshift(extras[m].meta.id);
      }
      this.cells.push(layers);
    }
  };

  SpriteLevel.prototype.render = function () {
    var ctx = this.ctx;
    var s = this.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.imageSmoothingEnabled = false;

    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#16263d');
    sky.addColorStop(0.55, '#0c1522');
    sky.addColorStop(1, '#070b12');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    var sx = 250, sy = 36;
    var sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, 52);
    sg.addColorStop(0, 'rgba(255,226,170,0.5)');
    sg.addColorStop(1, 'rgba(255,190,120,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,235,200,0.85)';
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, TAU);
    ctx.fill();

    ctx.fillStyle = 'rgba(200,215,240,0.10)';
    for (var c = 0; c < 4; c++) {
      var cx = ((this.time * 2.2 + c * 92) % 380) - 30;
      var cy = 22 + c * 11;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 24, 5.5, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + 14, cy - 3, 13, 4.4, 0, 0, TAU);
      ctx.fill();
    }

    var noise2 = perlin(this.seed + 77);
    function ridge(color, amp, off, base) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (var x = 0; x <= W; x += 8) {
        var vv = fbm(noise2, x * 0.03 + off, off * 0.5) * 0.5 + 0.5;
        ctx.lineTo(x, base - vv * amp - Math.sin(x * 0.02 + off) * 4);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
    }
    ridge('rgba(24,38,58,0.9)', 26, 3.1, 138);
    ridge('rgba(17,28,44,0.95)', 20, 8.7, 152);

    for (var x2 = 0; x2 < this.cols; x2++) {
      var layers = this.cells[x2];
      var topY = H - layers.length * this.tile;
      for (var i = 0; i < layers.length; i++) {
        var meta = blockById(layers[i]);
        if (!meta) continue;
        var tex = i === 0 ? blockTex(meta, 'top') : blockTex(meta, 'left');
        ctx.drawImage(tex, x2 * this.tile, topY + i * this.tile, this.tile, this.tile);
      }
    }

    var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.4)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  };

  function makeBiome(canvas, meta, seed) {
    if (viewMode === 'sprite') return new SpriteLevel(canvas, [{ id: meta.id, presence: 10, height: 5 }], seed, meta);
    return new Scene(canvas, meta, seed);
  }

  function makeCompose(canvas, entries, seed) {
    if (viewMode === 'sprite') return new SpriteLevel(canvas, entries, seed);
    return new ComposeScene(canvas, entries, seed);
  }

  /* --------------------------------------------------------- voxel drawer -- */
  function blockById(id) {
    if (!blocks.length && window.VOXEL_MANIFEST) blocks = window.VOXEL_MANIFEST.blocks || [];
    for (var i = 0; i < blocks.length; i++) if (blocks[i].id === id) return blocks[i];
    return null;
  }

  var algoFaceCache = {};
  function faceOf(id, side, frame) {
    var meta = blockById(id);
    if (!meta) return null;
    var key = id + '|' + side + '|' + (frame || 0);
    if (!algoFaceCache[key]) algoFaceCache[key] = makeFace(meta, side || 'top', frame || 0);
    return algoFaceCache[key];
  }

  function fillVoxelDrawer(meta) {
    var text = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
    text('v-name', meta.name);
    text('v-id', meta.id);
    text('v-desc', meta.description);
    text('v-pattern', meta.pattern);
    text('v-tags', (meta.tags || []).join(' · '));
    text('v-palette', [meta.palette.base, meta.palette.shade, meta.palette.light, meta.palette.accent].filter(Boolean).join(' · '));
    var metaLink = document.getElementById('v-meta');
    if (metaLink) metaLink.href = '../' + meta.metaFile;
    var code = document.getElementById('v-code');
    if (code) {
      code.textContent = '// ASSET BOOK · ' + meta.name + '\n' +
        '// assets/voxels/' + meta.id + '/meta.json\n' +
        'const block = ' + JSON.stringify({
          id: meta.id,
          name: meta.name,
          pattern: meta.pattern,
          palette: meta.palette
        }, null, 2) + ';';
    }
  }

  function openVoxel(id) {
    var meta = blockById(id);
    if (!meta) return;
    if (!vopen) vlastFocus = document.activeElement;
    vopen = true;
    fillVoxelDrawer(meta);
    var el = document.getElementById('vdrawer');
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    document.getElementById('vscrim').hidden = false;
    document.body.classList.add('no-scroll');
    // fresh canvas: a canvas can only ever get one context type (2d vs webgl)
    var oldCanvas = document.getElementById('v-canvas');
    var cv = oldCanvas.cloneNode(false);
    oldCanvas.parentNode.replaceChild(cv, oldCanvas);

    var seed = Math.floor(Math.random() * 1e9);
    if (viewMode !== 'sprite' && window.Voxel3D && window.VoxelLab) {
      scene = window.Voxel3D.start(cv, meta, seed);
    } else {
      scene = makeBiome(cv, meta, seed);
    }
    scene.render();
    el.focus({ preventScroll: true });
  }

  function closeVoxel() {
    if (!vopen) return;
    vopen = false;
    if (window.Voxel3D) window.Voxel3D.stop();
    scene = null;
    var el = document.getElementById('vdrawer');
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    var scrimEl = document.getElementById('vscrim');
    if (scrimEl) scrimEl.hidden = true;
    document.body.classList.remove('no-scroll');
    if (vlastFocus && vlastFocus.focus) vlastFocus.focus({ preventScroll: true });
  }

  function stepVoxel(dir) {
    if (!scene) return;
    var idx = 0;
    for (var i = 0; i < blocks.length; i++) if (blocks[i].id === scene.meta.id) idx = i;
    var next = (idx + dir + blocks.length) % blocks.length;
    openVoxel(blocks[next].id);
  }

  function wireVoxelDrawer() {
    var scrimEl = document.getElementById('vscrim');
    if (scrimEl) scrimEl.addEventListener('click', closeVoxel);
    var closeBtn = document.getElementById('v-close');
    if (closeBtn) closeBtn.addEventListener('click', closeVoxel);
    var prev = document.getElementById('v-prev');
    if (prev) prev.addEventListener('click', function () { stepVoxel(-1); });
    var next = document.getElementById('v-next');
    if (next) next.addEventListener('click', function () { stepVoxel(1); });
    var reroll = document.getElementById('v-reroll');
    if (reroll) reroll.addEventListener('click', function () {
      if (!scene) return;
      scene.seed = Math.floor(Math.random() * 1e9);
      scene.buildWorld();
      scene.render();
    });
    var copy = document.getElementById('v-copy');
    if (copy) copy.addEventListener('click', function () {
      if (!scene) return;
      var p = 'assets/voxels/' + scene.meta.id + '/';
      if (navigator.clipboard) navigator.clipboard.writeText(p);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && vopen) closeVoxel();
    });
  }

  /* ------------------------------------------------------------- composer -- */
  var COMP_KEY = 'assetbook:composer';
  var faceCache = {};

  function cachedFaces(meta) {
    if (faceCache[meta.id]) return faceCache[meta.id];
    var set = {
      top: makeFace(meta, 'top'),
      left: makeFace(meta, 'left'),
      right: makeFace(meta, 'right')
    };
    if (meta.pattern === 'liquid') {
      set.frames = { top: [], left: [], right: [] };
      for (var f = 0; f < 4; f++) {
        set.frames.top.push(makeFace(meta, 'top', f));
        set.frames.left.push(makeFace(meta, 'left', f));
        set.frames.right.push(makeFace(meta, 'right', f));
      }
    }
    faceCache[meta.id] = set;
    return set;
  }

  function clamp10(v) { return Math.max(0, Math.min(10, Math.round(Number(v) || 0))); }

  function defaultComp() {
    return [
      { id: 'grass-block', presence: 6, height: 8 },
      { id: 'stone', presence: 5, height: 2 }
    ];
  }

  var compEntries = defaultComp();

  function loadComp() {
    try {
      var raw = JSON.parse(localStorage.getItem(COMP_KEY) || 'null');
      if (!Array.isArray(raw) || !raw.length) return;
      var keep = [];
      for (var i = 0; i < raw.length; i++) {
        var e = raw[i];
        if (!blockById(e.id)) continue;
        keep.push({
          id: e.id,
          presence: clamp10(e.presence),
          height: clamp10(e.height !== undefined ? e.height : 5)
        });
      }
      if (keep.length) compEntries = keep;
    } catch (err) {}
  }

  function saveComp() {
    try { localStorage.setItem(COMP_KEY, JSON.stringify(compEntries)); } catch (err) {}
  }

  var cdrag = null;

  function ComposeScene(canvas, entries, seed) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = canvas.width / W;
    this.time = 0;
    this.seed = seed;
    this.entries = entries;
    this.n = 13;
    this.build();
  }

  ComposeScene.prototype.build = function () {
    var n = this.n;
    var noise = perlin(this.seed);

    var mats = [];
    for (var q = 0; q < this.entries.length; q++) {
      var entry = this.entries[q];
      var meta = blockById(entry.id);
      if (!meta || entry.presence <= 0) continue;
      mats.push({
        meta: meta,
        w: entry.presence / 10,
        pref: entry.height / 10,
        fn: perlin(this.seed + hash(meta.id) + q * 31)
      });
    }
    if (!mats.length) {
      var stoneMeta = blockById('stone');
      mats.push({ meta: stoneMeta, w: 1, pref: 0, fn: perlin(this.seed) });
    }

    // first row is the terrain; every other row adds patches on top of it
    var base = mats[0];
    var extras = mats.slice(1);

    this.cells = [];
    for (var gy = 0; gy < n; gy++) {
      var row = [];
      this.pits[gy] = [];
      for (var gx = 0; gx < n; gx++) {
        this.pits[gy][gx] = false;
        var v = fbm(noise, gx * 0.3 + 5, gy * 0.3 + 5);
        var ridge = 1 - Math.abs(fbm(noise, gx * 0.14 + 21, gy * 0.14 + 21));
        var edge = Math.min(1, Math.min(gx, gy, n - 1 - gx, n - 1 - gy) / 2.2);
        var h = 1 + Math.round(((v * 0.5 + 0.5) * 2.2 + ridge * 1.6) * edge);
        h = Math.max(1, Math.min(4, h));

        var layers = [];
        for (var l = 0; l < h; l++) layers.push(base.meta.id);

        var hn = h / 4;
        for (var m = 0; m < extras.length; m++) {
          var mat = extras[m];
          var mask = fbm(mat.fn, gx * 0.55 + 4, gy * 0.55 + 4) * 0.5 + 0.5;
          var affinity = 1 - Math.abs(hn - mat.pref);
          var chance = mat.w * (0.15 + 0.45 * affinity);
          if (mask < chance) {
            var depth = 2 + Math.round((1 - mask / Math.max(0.0001, chance)) * 1.6);
            depth = Math.max(2, Math.min(3, depth));
            for (var t = 0; t < depth && layers.length < 16; t++) layers.push(mat.meta.id);
          }
        }
        row.push({ h: layers.length, layers: layers });
      }
      this.cells.push(row);
    }
  };

  ComposeScene.prototype.render = function () {
    var ctx = this.ctx;
    var s = this.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.imageSmoothingEnabled = false;

    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#131c2d');
    sky.addColorStop(0.55, '#0d1420');
    sky.addColorStop(1, '#070a10');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    var sx = 246, sy = 42;
    var sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, 54);
    sg.addColorStop(0, 'rgba(255,225,170,0.75)');
    sg.addColorStop(1, 'rgba(255,190,120,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,235,200,0.9)';
    ctx.beginPath();
    ctx.arc(sx, sy, 7, 0, TAU);
    ctx.fill();

    var e = 13, tw = 24, th = 12;
    var ox = W / 2, oy = 34;
    var n = this.n;

    ctx.beginPath();
    ctx.ellipse(ox, 158, 118, 16, 0, 0, TAU);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fill();

    var frame = Math.floor(this.time * 5) % 4;
    for (var d = 0; d < n * 2 - 1; d++) {
      for (var gy = 0; gy < n; gy++) {
        var gx = d - gy;
        if (gx < 0 || gx >= n) continue;
        var cell = this.cells[gy][gx];
        var h = cell.h;
        var x = ox + (gx - gy) * tw / 2;
        var y = oy + (gx + gy) * th / 2 - h * e;

        var hR = gx + 1 < n ? this.cells[gy][gx + 1].h : 0;
        var hL = gy + 1 < n ? this.cells[gy + 1][gx].h : 0;
        var layersR = Math.max(0, h - hR);
        var layersL = Math.max(0, h - hL);

        function pickFaces(id) {
          var set = cachedFaces(blockById(id));
          return set.frames ? { top: set.frames.top[frame], left: set.frames.left[frame], right: set.frames.right[frame] } : set;
        }

        for (var rr = 0; rr < layersR; rr++) {
          var idR = cell.layers[h - 1 - rr];
          drawFace(ctx, pickFaces(idR).right, x, y + th / 2 + rr * e, tw / 2, -th / 2, 0, e);
        }
        for (var ll = 0; ll < layersL; ll++) {
          var idL = cell.layers[h - 1 - ll];
          drawFace(ctx, pickFaces(idL).left, x - tw / 2, y + ll * e, tw / 2, th / 2, 0, e);
        }
        drawFace(ctx, pickFaces(cell.layers[h - 1]).top, x, y - th / 2, tw / 2, th / 2, -tw / 2, th / 2);
      }
    }

    for (var i = 0; i < 18; i++) {
      var a = this.time * 0.25 + i * 1.7;
      var dx = ox + Math.cos(a + i) * (70 + (i % 5) * 18);
      var dy = 40 + (i * 37 % 90) + Math.sin(a * 1.3 + i) * 8;
      ctx.fillStyle = 'rgba(255,240,210,' + (0.12 + 0.12 * Math.sin(this.time + i)) + ')';
      ctx.fillRect(dx, dy, 1.2, 1.2);
    }

    var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  };

  function updateCompSeed() {
    var el = document.getElementById('c-seed');
    if (el) el.textContent = 'seed ' + compSeed;
  }

  function refreshComp() {
    if (!copen) return;
    var canvas = document.getElementById('c-canvas');
    if (!canvas) return;
    cscene = makeCompose(canvas, compEntries, compSeed);
    cscene.render();
    updateCompSeed();
  }

  function renderCompList() {
    var wrap = document.getElementById('c-blocks');
    if (!wrap) return;
    wrap.innerHTML = '';
    compEntries.forEach(function (entry, idx) {
      var meta = blockById(entry.id);
      if (!meta) return;
      var row = document.createElement('div');
      row.className = 'crow';
      row.draggable = true;
      row.innerHTML = '<div class="crow__head">' +
        '<span class="crow__grip" title="Drag to restack">⠿</span>' +
        '<span class="crow__swatch" style="background:' + meta.palette.base + '"></span>' +
        '<span class="crow__name">' + meta.name + '</span>' +
        '<button class="crow__del" type="button" title="Remove">✕</button>' +
        '</div>' +
        '<label class="crow__ctl">Presence <input type="range" min="0" max="10" step="1" value="' + entry.presence + '"><b>' + entry.presence + '</b></label>' +
        '<label class="crow__ctl">Low / High <input type="range" min="0" max="10" step="1" value="' + entry.height + '"><b>' + entry.height + '</b></label>';
      wrap.appendChild(row);
      var sliders = row.querySelectorAll('input[type="range"]');
      sliders[0].addEventListener('input', function () {
        entry.presence = clamp10(this.value);
        this.nextElementSibling.textContent = String(entry.presence);
        saveComp();
        refreshComp();
      });
      sliders[1].addEventListener('input', function () {
        entry.height = clamp10(this.value);
        this.nextElementSibling.textContent = String(entry.height);
        saveComp();
        refreshComp();
      });
      row.querySelector('.crow__del').addEventListener('click', function () {
        compEntries.splice(idx, 1);
        saveComp();
        renderCompList();
        fillCompSelect();
        refreshComp();
      });
      // dragging a slider must never start a row drag
      sliders[0].addEventListener('pointerdown', function () { row.draggable = false; });
      sliders[1].addEventListener('pointerdown', function () { row.draggable = false; });
      sliders[0].addEventListener('pointerup', function () { row.draggable = true; });
      sliders[1].addEventListener('pointerup', function () { row.draggable = true; });
      row.addEventListener('dragstart', function (ev) {
        if (ev.target && ev.target.tagName === 'INPUT') { ev.preventDefault(); return; }
        cdrag = idx;
        row.classList.add('is-drag');
        ev.dataTransfer.effectAllowed = 'move';
        try { ev.dataTransfer.setData('text/plain', String(idx)); } catch (err) {}
      });
      row.addEventListener('dragend', function () {
        cdrag = null;
        row.classList.remove('is-drag');
        var rows = wrap.querySelectorAll('.crow');
        for (var k = 0; k < rows.length; k++) rows[k].classList.remove('drop-tgt');
      });
      row.addEventListener('dragover', function (ev) {
        if (cdrag === null || cdrag === idx) return;
        ev.preventDefault();
        row.classList.add('drop-tgt');
      });
      row.addEventListener('dragleave', function () { row.classList.remove('drop-tgt'); });
      row.addEventListener('drop', function (ev) {
        ev.preventDefault();
        row.classList.remove('drop-tgt');
        if (cdrag === null || cdrag === idx) return;
        var item = compEntries.splice(cdrag, 1)[0];
        compEntries.splice(idx, 0, item);
        cdrag = null;
        saveComp();
        renderCompList();
        refreshComp();
      });
    });
  }

  function fillCompSelect() {
    var sel = document.getElementById('c-select');
    if (!sel) return;
    var used = {};
    for (var i = 0; i < compEntries.length; i++) used[compEntries[i].id] = 1;
    sel.innerHTML = '';
    for (var b = 0; b < blocks.length; b++) {
      if (used[blocks[b].id]) continue;
      var opt = document.createElement('option');
      opt.value = blocks[b].id;
      opt.textContent = blocks[b].name;
      sel.appendChild(opt);
    }
    var add = document.getElementById('c-add');
    if (add) add.disabled = sel.options.length === 0;
  }

  function openComposer() {
    var el = document.getElementById('cdrawer');
    if (!el) return;
    if (window.ASSETBOOK && window.ASSETBOOK.state && window.ASSETBOOK.state.view !== 'voxel') {
      window.ASSETBOOK.setView('voxel');
    }
    mount();
    loadComp();
    copen = true;
    compSeed = compSeed || Math.floor(Math.random() * 1e9);
    renderCompList();
    fillCompSelect();
    document.getElementById('cscrim').hidden = false;
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    cscene = makeCompose(document.getElementById('c-canvas'), compEntries, compSeed);
    cscene.render();
    updateCompSeed();
    el.focus({ preventScroll: true });
  }

  function closeComposer() {
    if (!copen) return;
    copen = false;
    cscene = null;
    var el = document.getElementById('cdrawer');
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    var scrimEl = document.getElementById('cscrim');
    if (scrimEl) scrimEl.hidden = true;
    document.body.classList.remove('no-scroll');
  }

  function wireMode() {
    var box = document.getElementById('vmode');
    if (!box) return;
    var btns = box.querySelectorAll('button');
    function paint() {
      for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('is-on', btns[i].dataset.mode === viewMode);
    }
    for (var b = 0; b < btns.length; b++) {
      btns[b].addEventListener('click', function () {
        var mode = this.dataset.mode;
        if (mode === viewMode) return;
        viewMode = mode;
        try { localStorage.setItem('assetbook:viewmode', mode); } catch (err) {}
        paint();
        for (var c = 0; c < cards.length; c++) {
          cards[c].mode = mode;
          cards[c].render();
        }
        if (vopen && scene && scene.meta) openVoxel(scene.meta.id);
        if (copen) refreshComp();
      });
    }
    paint();
  }

  function wireComposer() {
    var btn = document.getElementById('composer-btn');
    if (btn) btn.addEventListener('click', openComposer);
    var close = document.getElementById('c-close');
    if (close) close.addEventListener('click', closeComposer);
    var scrimEl = document.getElementById('cscrim');
    if (scrimEl) scrimEl.addEventListener('click', closeComposer);
    var reroll = document.getElementById('c-reroll');
    if (reroll) reroll.addEventListener('click', function () {
      compSeed = Math.floor(Math.random() * 1e9);
      refreshComp();
    });
    var reset = document.getElementById('c-reset');
    if (reset) reset.addEventListener('click', function () {
      compEntries = defaultComp();
      saveComp();
      renderCompList();
      fillCompSelect();
      refreshComp();
    });
    var add = document.getElementById('c-add');
    if (add) add.addEventListener('click', function () {
      var sel = document.getElementById('c-select');
      if (!sel || !sel.value) return;
      compEntries.push({ id: sel.value, presence: 5, height: 5 });
      saveComp();
      renderCompList();
      fillCompSelect();
      refreshComp();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && copen) closeComposer();
    });
  }

  window.VoxelLab = { mount: mount, setActive: setActive, blocks: function () { return blocks; }, face: faceOf };

  document.addEventListener('DOMContentLoaded', function () {
    wireVoxelDrawer();
    wireMode();
    wireComposer();
    if (location.hash === '#/voxel' && window.ASSETBOOK && window.ASSETBOOK.setView) {
      window.ASSETBOOK.setView('voxel');
    }
  });
})();
