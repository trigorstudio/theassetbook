/* ASSET BOOK · Noise Lab
   Seeded 2D noise functions used in game development. Data-first and dependency-free. */
(function () {
  'use strict';

  var NOISE = window.NoiseLab = window.NoiseLab || { types: [] };
  NOISE.register = function (type) { NOISE.types.push(type); };
  NOISE.byId = function (id) {
    for (var i = 0; i < NOISE.types.length; i++) if (NOISE.types[i].id === id) return NOISE.types[i];
    return null;
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }

  function hash2(seed, x, y) {
    var h = (seed >>> 0) ^ Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  function permTable(seed) {
    var p = [];
    for (var i = 0; i < 256; i++) p[i] = i;
    var s = seed >>> 0;
    function rnd() {
      s += 0x6D2B79F5;
      var r = Math.imul(s ^ (s >>> 15), 1 | s);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    }
    for (var j = 255; j > 0; j--) {
      var k = (rnd() * (j + 1)) | 0;
      var tmp = p[j]; p[j] = p[k]; p[k] = tmp;
    }
    var out = new Uint8Array(512);
    for (var m = 0; m < 512; m++) out[m] = p[m & 255];
    return out;
  }

  var GRAD_X = [1, -1, 1, -1];
  var GRAD_Y = [1, 1, -1, -1];

  function grad2(h, x, y) {
    switch (h & 3) {
      case 0: return x + y;
      case 1: return -x + y;
      case 2: return x - y;
      default: return -x - y;
    }
  }

  function makePerlin(seed) {
    var p = permTable(seed);
    return function perlin(x, y) {
      var xi = Math.floor(x), yi = Math.floor(y);
      var xf = x - xi, yf = y - yi;
      var X = xi & 255, Y = yi & 255;
      var u = fade(xf), v = fade(yf);
      var aa = p[p[X] + Y], ab = p[p[X] + Y + 1];
      var ba = p[p[X + 1] + Y], bb = p[p[X + 1] + Y + 1];
      var x1 = lerp(grad2(aa, xf, yf), grad2(ba, xf - 1, yf), u);
      var x2 = lerp(grad2(ab, xf, yf - 1), grad2(bb, xf - 1, yf - 1), u);
      return lerp(x1, x2, v);
    };
  }

  function makePerlinGrad(seed) {
    var p = permTable(seed);
    return function perlinGrad(x, y, out) {
      var xi = Math.floor(x), yi = Math.floor(y);
      var xf = x - xi, yf = y - yi;
      var X = xi & 255, Y = yi & 255;
      var u = fade(xf), v = fade(yf);
      var du = 30 * xf * xf * (xf - 1) * (xf - 1);
      var dv = 30 * yf * yf * (yf - 1) * (yf - 1);
      var aa = p[p[X] + Y] & 3, ab = p[p[X] + Y + 1] & 3;
      var ba = p[p[X + 1] + Y] & 3, bb = p[p[X + 1] + Y + 1] & 3;
      var gx00 = GRAD_X[aa], gy00 = GRAD_Y[aa];
      var gx10 = GRAD_X[ba], gy10 = GRAD_Y[ba];
      var gx01 = GRAD_X[ab], gy01 = GRAD_Y[ab];
      var gx11 = GRAD_X[bb], gy11 = GRAD_Y[bb];
      var n00 = gx00 * xf + gy00 * yf;
      var n10 = gx10 * (xf - 1) + gy10 * yf;
      var n01 = gx01 * xf + gy01 * (yf - 1);
      var n11 = gx11 * (xf - 1) + gy11 * (yf - 1);
      var k1 = n10 - n00;
      var k2 = n01 - n00;
      var k3 = n00 - n10 - n01 + n11;
      out[0] = n00 + k1 * u + k2 * v + k3 * u * v;
      out[1] = gx00 + (gx10 - gx00) * u + (gx01 - gx00) * v + (gx00 - gx10 - gx01 + gx11) * u * v + du * (k1 + k3 * v);
      out[2] = gy00 + (gy10 - gy00) * u + (gy01 - gy00) * v + (gy00 - gy10 - gy01 + gy11) * u * v + dv * (k2 + k3 * u);
    };
  }

  var simplexCache = {};
  function makeSimplex(seed) {
    seed = seed >>> 0;
    if (simplexCache[seed]) return simplexCache[seed];
    var perm = permTable(seed);
    var grad = [
      [1, 1], [-1, 1], [1, -1], [-1, -1],
      [1, 0], [-1, 0], [0, 1], [0, -1]
    ];
    var F2 = 0.5 * (Math.sqrt(3) - 1);
    var G2 = (3 - Math.sqrt(3)) / 6;
    function simplex(xin, yin) {
      var s = (xin + yin) * F2;
      var i = Math.floor(xin + s), j = Math.floor(yin + s);
      var t = (i + j) * G2;
      var x0 = xin - (i - t), y0 = yin - (j - t);
      var i1 = x0 > y0 ? 1 : 0, j1 = x0 > y0 ? 0 : 1;
      var x1 = x0 - i1 + G2, y1 = y0 - j1 + G2;
      var x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
      var ii = i & 255, jj = j & 255;
      var n = 0;
      var t0 = 0.5 - x0 * x0 - y0 * y0;
      if (t0 > 0) {
        var g0 = grad[perm[ii + perm[jj]] & 7];
        t0 *= t0;
        n += t0 * t0 * (g0[0] * x0 + g0[1] * y0);
      }
      var t1 = 0.5 - x1 * x1 - y1 * y1;
      if (t1 > 0) {
        var g1 = grad[perm[ii + i1 + perm[jj + j1]] & 7];
        t1 *= t1;
        n += t1 * t1 * (g1[0] * x1 + g1[1] * y1);
      }
      var t2 = 0.5 - x2 * x2 - y2 * y2;
      if (t2 > 0) {
        var g2 = grad[perm[ii + 1 + perm[jj + 1]] & 7];
        t2 *= t2;
        n += t2 * t2 * (g2[0] * x2 + g2[1] * y2);
      }
      return 70 * n;
    }
    simplexCache[seed] = simplex;
    return simplex;
  }

  function valueNoise(seed, x, y) {
    var xi = Math.floor(x), yi = Math.floor(y);
    var xf = x - xi, yf = y - yi;
    var u = fade(xf), v = fade(yf);
    var a = hash2(seed, xi, yi), b = hash2(seed, xi + 1, yi);
    var c = hash2(seed, xi, yi + 1), d = hash2(seed, xi + 1, yi + 1);
    return lerp(lerp(a, b, u), lerp(c, d, u), v) * 2 - 1;
  }

  // ---------------------------------------------------------- distances Voronoi
  // Blender permet de choisir la METRIQUE du Voronoi (Euclidean, Manhattan,
  // Chebyshev, Minkowski) ; c'est elle qui fait apparaitre des cellules en
  // losanges, en carres ou en etoiles. On la rend reglable ici.
  var DISTANCES = {
    euclidean: function (dx, dy) { return Math.sqrt(dx * dx + dy * dy); },
    manhattan: function (dx, dy) { return Math.abs(dx) + Math.abs(dy); },
    chebyshev: function (dx, dy) { return Math.max(Math.abs(dx), Math.abs(dy)); },
    minkowski: function (dx, dy, p) {
      var m = p.minkowski || 4;
      return Math.pow(Math.pow(Math.abs(dx), m) + Math.pow(Math.abs(dy), m), 1 / m);
    },
    // m < 1 : etoiles a pointes (les coins de la cellule sont pousses loin)
    star: function (dx, dy) {
      return Math.pow(Math.pow(Math.abs(dx), 0.5) + Math.pow(Math.abs(dy), 0.5), 2);
    },
    // losange : la metrique de Manhattan vue a 45 degres
    diamond: function (dx, dy) {
      var u = (dx + dy) * 0.7071, v = (dx - dy) * 0.7071;
      return Math.abs(u) + Math.abs(v);
    }
  };

  function voronoiDist(seed, x, y, params) {
    var p = params || {};
    var mode = p.distance || 'euclidean';
    var metric = DISTANCES[mode] || DISTANCES.euclidean;
    var xi = Math.floor(x), yi = Math.floor(y);
    var f1 = 99, f2 = 99, id = 0;
    for (var oy = -1; oy <= 1; oy++) {
      for (var ox = -1; ox <= 1; ox++) {
        var cx = xi + ox, cy = yi + oy;
        var jx = hash2(seed + 17, cx, cy);
        var jy = hash2(seed + 71, cx, cy);
        var dx = cx + jx - x, dy = cy + jy - y;
        var d = metric(dx, dy, p);
        if (d < f1) { f2 = f1; f1 = d; id = hash2(seed + 131, cx, cy); }
        else if (d < f2) { f2 = d; }
      }
    }
    return { f1: f1, f2: f2, id: id };
  }

  function voronoi(seed, x, y, params) {
    return voronoiDist(seed, x, y, params || {});
  }

  var distanceParams = [
    { key: 'distance', label: 'Distance', type: 'select', value: 'euclidean',
      options: ['euclidean', 'manhattan', 'chebyshev', 'minkowski', 'star', 'diamond'] },
    { key: 'minkowski', label: 'Minkowski', min: 1, max: 8, step: 0.25, value: 4 }
  ];

  function fractal(base, x, y, octaves, gain, lacunarity) {
    var sum = 0, amp = 0.5, freq = 1, norm = 0;
    for (var i = 0; i < octaves; i++) {
      sum += base(x * freq, y * freq) * amp;
      norm += amp;
      freq *= lacunarity;
      amp *= gain;
    }
    return sum / (norm || 1);
  }

  function norm(v, range) { return clamp((v / (range || 1) + 1) * 0.5, 0, 1); }

  var typeNoiseCache = {};
  function perlinFor(seed) {
    var key = 'p' + seed;
    if (!typeNoiseCache[key]) typeNoiseCache[key] = makePerlin(seed);
    return typeNoiseCache[key];
  }
  function perlinGradFor(seed) {
    var key = 'g' + seed;
    if (!typeNoiseCache[key]) typeNoiseCache[key] = makePerlinGrad(seed);
    return typeNoiseCache[key];
  }

  var gradScratch = [0, 0, 0];
  function curlField(x, y, p, seed) {
    var pg = perlinGradFor(seed);
    var octaves = p.octaves || 4;
    var gain = p.gain == null ? 0.5 : p.gain;
    var lacunarity = p.lacunarity == null ? 2 : p.lacunarity;
    var dx = 0, dy = 0, amp = 0.5, freq = 1, normsum = 0;
    for (var i = 0; i < octaves; i++) {
      pg(x * freq, y * freq, gradScratch);
      dx += gradScratch[1] * amp;
      dy += gradScratch[2] * amp;
      normsum += amp;
      freq *= lacunarity;
      amp *= gain;
    }
    var inv = 1 / (normsum || 1);
    return { x: dy * inv, y: -dx * inv };
  }

  function sampleType(id, x, y, p, seed) {
    // Manipulation des coordonnees : le champ choisi dans « Warp coords by »
    // deforme l'espace AVANT le calcul. Un seul point d'entree, donc tous les
    // champs en profitent sans duplication.
    if (p && p.warpBy && p.warpBy !== 'none') {
      var w = warpCoords(x, y, p, seed);
      x = w.x; y = w.y;
    }
    var n, v, cell;
    if (id === 'white-noise') {
      return hash2(seed, Math.floor(x * 97), Math.floor(y * 97));
    }
    if (id === 'perlin-noise') {
      return norm(perlinFor(seed)(x, y), 1.05);
    }
    if (id === 'simplex-noise') {
      return norm(makeSimplex(seed)(x, y), 1.0);
    }
    if (id === 'value-noise') {
      return norm(valueNoise(seed, x, y), 1.0);
    }
    if (id === 'fbm-noise') {
      n = perlinFor(seed);
      return norm(fractal(n, x, y, p.octaves, p.gain, p.lacunarity), 0.9);
    }
    if (id === 'billow-noise') {
      n = perlinFor(seed);
      var sum = 0, amp = 0.5, freq = 1, normsum = 0;
      for (var i = 0; i < p.octaves; i++) {
        sum += Math.abs(n(x * freq, y * freq)) * amp;
        normsum += amp;
        freq *= p.lacunarity;
        amp *= p.gain;
      }
      return clamp(sum / (normsum || 1) * 1.65, 0, 1);
    }
    if (id === 'ridged-noise') {
      n = perlinFor(seed);
      var rs = 0, ra = 0.55, rf = 1, rn = 0;
      for (var r = 0; r < p.octaves; r++) {
        var rv = 1 - Math.abs(n(x * rf, y * rf));
        rs += rv * rv * ra;
        rn += ra;
        rf *= p.lacunarity;
        ra *= p.gain;
      }
      return clamp(rs / (rn || 1), 0, 1);
    }
    if (id === 'worley-noise') {
      cell = voronoi(seed, x, y, p);
      return clamp(cell.f1 * 1.35, 0, 1);
    }
    if (id === 'voronoi-cells') {
      cell = voronoi(seed, x, y, p);
      v = cell.id;
      return clamp(v * 0.78 + (1 - clamp((cell.f2 - cell.f1) * 6, 0, 1)) * 0.22, 0, 1);
    }
    if (id === 'voronoi-cracks') {
      cell = voronoi(seed, x, y, p);
      return clamp((cell.f2 - cell.f1) * p.sharpness, 0, 1);
    }
    if (id === 'dune-noise') {
      n = perlinFor(seed);
      var dWarp = fractal(n, x * 0.45 + 3.1, y * 0.45 + 7.7, 3, 0.5, 2) * (p.wind == null ? 1.6 : p.wind);
      var pente = x * 0.62 + dWarp;
      var base = pente - Math.floor(pente);
      var doux = Math.pow(base, 0.55);                          // versant sous le vent
      var crete = Math.pow(1 - Math.abs(base * 2 - 1), 3);      // crete vive
      var grainSable = fractal(n, x * 3.1, y * 3.1, 4, 0.5, 2) * 0.14;
      var strate = (y / 12 + dWarp * 0.2) % 1;
      return clamp(doux * 0.62 + crete * 0.3 + grainSable + (strate < 0.04 ? 0.18 : 0), 0, 1);
    }
    if (id === 'wave-bands') {
      n = perlinFor(seed);
      var dB = fractal(n, x * 0.7, y * 0.7, 3, 0.5, 2) * (p.distortion == null ? 1.2 : p.distortion);
      var dirB = (p.direction === 'diagonal') ? (x + y) * 0.7071 : x;
      return clamp(0.5 + 0.5 * Math.sin((dirB + dB) * 6.2832 * (p.frequency || 2)), 0, 1);
    }
    if (id === 'wave-rings') {
      n = perlinFor(seed);
      var dR = fractal(n, x * 0.8, y * 0.8, 3, 0.5, 2) * (p.distortion == null ? 1.0 : p.distortion);
      var dist = Math.hypot(x - 16, y - 16) + dR;
      return clamp(0.5 + 0.5 * Math.sin(dist * 6.2832 * (p.frequency || 0.75)), 0, 1);
    }
    if (id === 'truchet') {
      // Truchet « casse » : la grille est deformee par du bruit (comme un domaine
      // warp) et les arcs sont courbes par un bruit a basse frequence. Sans cela,
      // le motif ressemble a une repetition mecanique, pas a un champ de bruit.
      n = perlinFor(seed);
      var warpT = (p.warp == null ? 0.55 : p.warp);
      var bx = x + fractal(n, x * 0.6 + 11.3, y * 0.6 + 4.7, 3, 0.5, 2) * warpT;
      var by = y + fractal(n, x * 0.6 + 57.1, y * 0.6 + 29.9, 3, 0.5, 2) * warpT;
      var tailleT = Math.max(0.35, p.tile || 1);              // taille de tuile reglable
      bx /= tailleT; by /= tailleT;
      var xi = Math.floor(bx), yi = Math.floor(by);
      var fx = bx - xi, fy = by - yi;
      var retourne = hash2(seed, xi, yi) > 0.5;
      var cx2 = retourne ? fx : 1 - fx;
      // courbure : le rayon de l'arc derive legerement selon la tuile
      var rayon = 0.5 + (hash2(seed + 37, xi, yi) - 0.5) * (p.jitter == null ? 0.22 : p.jitter);
      var dT = Math.hypot(cx2 - 0.5, fy - 0.5);
      var largeur = 0.10 + 0.22 * (p.width == null ? 0.32 : p.width);
      var arc = clamp(1 - Math.abs(dT - rayon) / largeur, 0, 1);
      // grain fin : evite l'aspect « cadre vide / trait imprime »
      var grainT = fractal(n, x * 8.1, y * 8.1, 2, 0.5, 2) * 0.18;
      return clamp(arc * 0.85 + (arc > 0.02 ? grainT : 0), 0, 1);
    }
    if (id === 'brickwork') {
      var rows = p.rows || 8, cols = p.cols || 16;
      var rang = Math.floor(y * rows);
      var decal = (rang % 2) * 0.5;
      var fb = (x * cols + decal) % 1;
      var fv = (y * rows) % 1;
      var joint = p.mortar || 0.12;
      if (fb < joint || fv < joint * (cols / rows)) return 0;
      return clamp(0.55 + hash2(seed, Math.floor(x * cols + decal), rang) * 0.45, 0, 1);
    }
    if (id === 'scratches') {
      n = perlinFor(seed);
      var dS = fractal(n, x * 1.4, y * 1.4, 3, 0.5, 2) * 0.9;
      var vr = Math.abs(Math.sin((y * (p.density || 14) + dS) * 3.1416));
      return clamp(Math.pow(vr, p.thin || 9), 0, 1);
    }
    if (id === 'contours') {
      var hC = fractal(perlinFor(seed), x, y, p.octaves || 4, 0.5, 2);
      var steps = p.steps || 9;
      var tc = (hC + 1) * 0.5 * steps;
      var frac = Math.abs(tc - Math.round(tc));
      return clamp(1 - frac / (p.thickness || 0.18), 0, 1);
    }
    if (id === 'domain-warp') {
      n = perlinFor(seed);
      var wx = fractal(n, x + 13.7, y + 5.1, 3, 0.5, 2) * p.strength;
      var wy = fractal(n, x + 71.3, y + 41.9, 3, 0.5, 2) * p.strength;
      return norm(fractal(n, x + wx, y + wy, p.octaves, p.gain, p.lacunarity), 0.9);
    }
    if (id === 'curl-noise') {
      var c = curlField(x, y, p, seed);
      var strength = p.strength == null ? 0.9 : p.strength;
      if (p.mode === 'magnitude') {
        return clamp(Math.hypot(c.x, c.y) * strength * 0.72, 0, 1);
      }
      if (p.mode === 'direction') {
        return (Math.atan2(c.y, c.x) / (2 * Math.PI) + 1) % 1;
      }
      n = perlinFor(seed);
      var step = strength * 0.85;
      return norm(fractal(n, x + c.x * step, y + c.y * step, p.octaves, p.gain, p.lacunarity), 0.9);
    }
    return 0;
  }

  var palettes = {
    grayscale: [[8, 10, 15], [235, 240, 248]],
    terrain: [[16, 38, 76], [31, 102, 146], [196, 172, 105], [74, 133, 66], [61, 91, 54], [226, 231, 224]],
    magma: [[8, 5, 7], [77, 14, 24], [196, 55, 24], [255, 163, 54], [255, 239, 160]],
    ice: [[5, 14, 31], [20, 68, 112], [63, 158, 196], [194, 238, 248], [255, 255, 255]],
    viridis: [[28, 20, 54], [48, 73, 124], [30, 126, 118], [82, 181, 103], [220, 226, 80]]
  };

  function paletteColor(name, t) {
    var pal = palettes[name] || palettes.grayscale;
    var pos = clamp(t, 0, 1) * (pal.length - 1);
    var i = Math.min(pal.length - 2, Math.floor(pos));
    var f = pos - i;
    return [
      Math.round(lerp(pal[i][0], pal[i + 1][0], f)),
      Math.round(lerp(pal[i][1], pal[i + 1][1], f)),
      Math.round(lerp(pal[i][2], pal[i + 1][2], f))
    ];
  }

  var commonParams = [
    { key: 'scale', label: 'Scale', min: 2, max: 32, step: 0.5, value: 8 },
    { key: 'contrast', label: 'Contrast', min: 0.4, max: 2.5, step: 0.05, value: 1 },
    { key: 'posterize', label: 'Posterize', min: 0, max: 12, step: 1, value: 0 },
    { key: 'palette', label: 'Palette', type: 'select', value: 'grayscale', options: ['grayscale', 'terrain', 'magma', 'ice', 'viridis'] },
    { key: 'invert', label: 'Invert', type: 'checkbox', value: 0 }
  ];

  function defaults(type) {
    var out = {};
    (type.params || []).concat(commonParams).forEach(function (p) { out[p.key] = p.value; });
    return out;
  }

  function render(ctx, W, H, type, params, seed) {
    var img = ctx.createImageData(W, H);
    var data = img.data;
    var aspect = H / W;
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var nx = x / W * params.scale;
        var ny = y / H * params.scale * aspect;
        var v = clamp(type.sample(nx, ny, params, seed), 0, 1);
        v = clamp((v - 0.5) * params.contrast + 0.5, 0, 1);
        if (params.posterize > 1) v = Math.floor(v * (params.posterize - 1)) / (params.posterize - 1);
        if (params.invert) v = 1 - v;
        var rgb = paletteColor(params.palette, v);
        var idx = (y * W + x) * 4;
        data[idx] = rgb[0];
        data[idx + 1] = rgb[1];
        data[idx + 2] = rgb[2];
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function serialize(type, params, seed) {
    return {
      type: type.id,
      seed: seed,
      units: 'normalized uv tile coordinates',
      params: params,
      sample: 'value in [0,1]'
    };
  }

  NOISE.commonParams = commonParams;
  NOISE.defaults = defaults;
  NOISE.render = render;
  NOISE.serialize = serialize;
  // Manipulation des coordonnees par un autre bruit : le meme mecanisme que les
  // curseurs communs, expose pour que l'UI puisse l'offrir dans une section
  // separee (« Noise, improved by noise ») sans alourdir chaque carte.
  NOISE.warpParams = function () { return warpParamsDecl; };
  NOISE.warpDefaults = function () {
    var out = {};
    warpParamsDecl.forEach(function (d) { out[d.key] = d.value; });
    return out;
  };
  NOISE.sample = function (id, x, y, params, seed) {
    var type = NOISE.byId(id);
    if (!type) return 0;
    return clamp(type.sample(x, y, params || defaults(type), seed || 0), 0, 1);
  };
  NOISE.curl = function (x, y, params, seed) {
    var type = NOISE.byId('curl-noise');
    var p = params || (type ? defaults(type) : {});
    var c = curlField(x, y, p, seed || 0);
    var s = p.strength == null ? 0.9 : p.strength;
    return { x: c.x * s, y: c.y * s };
  };

  var fractalParams = [
    { key: 'octaves', label: 'Octaves', min: 1, max: 7, step: 1, value: 4 },
    { key: 'gain', label: 'Gain', min: 0.25, max: 0.8, step: 0.01, value: 0.5 },
    { key: 'lacunarity', label: 'Lacunarity', min: 1.4, max: 3.2, step: 0.05, value: 2 }
  ];

  // ------------------------------------------------- coordonnees UV manipulees
  // Blender permet de brancher n'importe quel champ dans le Vector d'un autre
  // champ : c'est ainsi qu'on obtient du marbre, des veines, de la fumee. Ici la
  // manipulation est declarative (p.warpBy), donc serialisable dans le JSON que
  // lit un agent — pas de graphe de noeuds a interpreter.
  function warpCoords(x, y, p, seed) {
    var id = p.warpBy;
    if (!id || id === 'none') return { x: x, y: y };
    var typeWarp = byType(id);
    if (!typeWarp) return { x: x, y: y };
    var force = p.warpStrength == null ? 0.6 : p.warpStrength;
    var ech = p.warpScale == null ? 1 : p.warpScale;
    var mode = p.warpMode || 'both';
    var gx = x * ech, gy = y * ech;
    if (mode === 'x') {
      return { x: x + (sampleType(id, gx, gy, warpParams(id, seed + 1), seed + 1) - 0.5) * 2 * force, y: y };
    }
    if (mode === 'y') {
      return { x: x, y: y + (sampleType(id, gx, gy, warpParams(id, seed + 2), seed + 2) - 0.5) * 2 * force };
    }
    // « both » : deux champs distincts pour X et Y (celui de Y est decale de 41.9)
    var wx = sampleType(id, gx + 13.7, gy + 5.1, warpParams(id, seed + 1), seed + 1);
    var wy = sampleType(id, gx + 41.9, gy + 27.3, warpParams(id, seed + 2), seed + 2);
    return { x: x + (wx - 0.5) * 2 * force, y: y + (wy - 0.5) * 2 * force };
  }

  var warpParamsCache = {};
  function byType(id) {
    for (var i = 0; i < NOISE.types.length; i++) {
      if (NOISE.types[i].id === id) return NOISE.types[i];
    }
    return null;
  }
  function warpParams(id, seed) {
    var cle = id + ':' + seed;
    if (!warpParamsCache[cle]) {
      var t = byType(id);
      warpParamsCache[cle] = t ? defaults(t) : {};
    }
    return warpParamsCache[cle];
  }

  var warpParamsDecl = [
    { key: 'warpBy', label: 'Warp coords by', type: 'select', value: 'none',
      options: ['none', 'perlin-noise', 'simplex-noise', 'value-noise', 'fbm-noise',
        'billow-noise', 'ridged-noise', 'worley-noise', 'voronoi-cells',
        'voronoi-cracks', 'dune-noise', 'wave-bands', 'wave-rings', 'truchet',
        'brickwork', 'scratches', 'contours', 'white-noise'] },
    { key: 'warpMode', label: 'Warp axis', type: 'select', value: 'both',
      options: ['both', 'x', 'y'] },
    { key: 'warpStrength', label: 'Warp strength', min: 0, max: 3, step: 0.05, value: 0.6 },
    { key: 'warpScale', label: 'Warp scale', min: 0.25, max: 4, step: 0.05, value: 1 }
  ];

  function reg(id, name, tags, description, params) {
    NOISE.register({
      id: id,
      name: name,
      badge: 'NOISE',
      kind: 'field',
      tags: tags,
      description: description,
      params: params || [],
      sample: function (x, y, p, seed) { return sampleType(id, x, y, p, seed); }
    });
  }

  reg('perlin-noise', 'Perlin Noise', ['gradient', 'terrain', 'classic'],
    'Classic gradient noise: smooth continuous randomness used for terrain, clouds, displacement and procedural variation.');
  reg('simplex-noise', 'Simplex Noise', ['gradient', 'fast', 'organic'],
    'Simplex gradient noise: fewer directional artifacts than classic Perlin and a common choice for large procedural worlds.');
  reg('value-noise', 'Value Noise', ['lattice', 'smooth', 'cheap'],
    'Interpolated random lattice values. Cheaper and blockier than gradient noise, useful for simple terrain and masks.');
  reg('fbm-noise', 'Fractal Brownian Motion', ['fbm', 'octaves', 'clouds'],
    'Layered Perlin octaves with gain and lacunarity. The workhorse for heightmaps, clouds, rock and organic detail.', fractalParams);
  reg('billow-noise', 'Billow Noise', ['turbulence', 'clouds', 'absolute'],
    'Absolute-value fractal noise producing soft rounded blobs, useful for clouds, foam, smoke and puffy volumes.', fractalParams);
  reg('ridged-noise', 'Ridged Multifractal', ['ridged', 'mountains', 'sharp'],
    'Inverted absolute fractal noise with sharp crests, commonly used for mountain ranges and rocky heightfields.', fractalParams);
  reg('worley-noise', 'Worley Noise F1', ['cellular', 'voronoi', 'distance'],
    'Distance to the nearest jittered feature point. Used for stone, scales, cells, pores, foam and impact cracks.', distanceParams);
  reg('voronoi-cells', 'Voronoi Cells', ['cellular', 'regions', 'biomes'],
    'Nearest-cell mosaic with dark borders. Useful for biome regions, faction territories, tiles and cell-like organic patterns.', distanceParams);
  reg('voronoi-cracks', 'Voronoi F2 − F1', ['cellular', 'cracks', 'edges'],
    'Difference between nearest and second-nearest feature distances. Low values trace dark cell borders and crack networks; use Invert for bright cracks.', [
      { key: 'sharpness', label: 'Edge sharpness', min: 1, max: 12, step: 0.25, value: 5 }
    ].concat(distanceParams));
  reg('domain-warp', 'Domain-Warped fBm', ['warp', 'flow', 'fantasy'],
    'fBm sampled through another noise field, bending the domain into flowing shapes for magical terrain, marble and smoke.', fractalParams.concat([
      { key: 'strength', label: 'Warp strength', min: 0, max: 3, step: 0.05, value: 1.15 }
    ]));
  reg('curl-noise', 'Curl Noise', ['curl', 'fluid', 'flow'],
    'Divergence-free 2D curl of a fractal potential field (∂ψ/∂y, −∂ψ/∂x). Produces swirling fluid eddies for smoke, magic trails and turbulence without compression.', fractalParams.concat([
      { key: 'strength', label: 'Curl strength', min: 0, max: 2.5, step: 0.05, value: 0.9 },
      { key: 'mode', label: 'Output', type: 'select', value: 'advected', options: ['advected', 'magnitude', 'direction'] }
    ]));
  reg('white-noise', 'White Noise', ['random', 'static', 'dither'],
    'Independent random values with no spatial correlation. Useful as a deterministic hash field, static, dithering or random masks.');
  // --- champs ajoutes : les generateurs deterministes qui manquaient face a Blender
  reg('dune-noise', 'Dune Noise', ['dune', 'desert', 'saber', 'wind'],
    'Asymmetric wind-blown dune ridges: soft windward slope, sharp crest and fine sediment strata — the desert-saber look no other field produces.', [
      { key: 'wind', label: 'Wind drift', min: 0, max: 3, step: 0.05, value: 1.6 }
    ]);
  reg('wave-bands', 'Wave Bands', ['wave', 'bands', 'marble'],
    'Sine bands bent by a noise field: veins, marble, wood grain, fabric folds and flowing stripes.', [
      { key: 'distortion', label: 'Distortion', min: 0, max: 3, step: 0.05, value: 1.2 },
      { key: 'frequency', label: 'Frequency', min: 0.5, max: 6, step: 0.1, value: 2 },
      { key: 'direction', label: 'Direction', type: 'select', value: 'axial', options: ['axial', 'diagonal'] }
    ]);
  reg('wave-rings', 'Wave Rings', ['wave', 'rings', 'ripple'],
    'Concentric sine rings warped by noise: water ripples, tree growth rings, shockwaves and target patterns.', [
      { key: 'distortion', label: 'Distortion', min: 0, max: 3, step: 0.05, value: 1 },
      { key: 'frequency', label: 'Frequency', min: 0.2, max: 3, step: 0.05, value: 0.75 }
    ]);
  reg('truchet', 'Truchet Arcs', ['truchet', 'tiles', 'maze'],
    'Noise-warped quarter arcs: the grid is bent by a noise field so the arcs flow like scales, shells, veined marble or worn pavement instead of a rigid pattern.', [
      { key: 'width', label: 'Arc width', min: 0, max: 1, step: 0.01, value: 0.32 },
      { key: 'tile', label: 'Tile size', min: 0.5, max: 3, step: 0.05, value: 1 },
      { key: 'warp', label: 'Grid warp', min: 0, max: 1.5, step: 0.05, value: 0.55 },
      { key: 'jitter', label: 'Arc jitter', min: 0, max: 0.6, step: 0.01, value: 0.22 }
    ]);
  reg('brickwork', 'Brickwork', ['brick', 'masonry', 'tiles'],
    'Offset brick rows with mortar joints and per-brick brightness variation: walls, floors, castle masonry.', [
      { key: 'rows', label: 'Rows', min: 2, max: 24, step: 1, value: 8 },
      { key: 'cols', label: 'Columns', min: 2, max: 32, step: 1, value: 16 },
      { key: 'mortar', label: 'Mortar', min: 0.02, max: 0.35, step: 0.01, value: 0.12 }
    ]);
  reg('scratches', 'Scratches', ['scratches', 'wear', 'metal'],
    'Fine directional streaks broken by noise: worn stone, scratched metal, scuffed ice and brushed surfaces.', [
      { key: 'density', label: 'Density', min: 4, max: 40, step: 1, value: 14 },
      { key: 'thin', label: 'Thinness', min: 2, max: 24, step: 0.5, value: 9 }
    ]);
  reg('contours', 'Contour Lines', ['contours', 'heightmap', 'map'],
    'Level lines of a fractal heightfield: topographic maps, layered wood, engraved shading and stepped strata.', [
      { key: 'steps', label: 'Levels', min: 3, max: 24, step: 1, value: 9 },
      { key: 'thickness', label: 'Thickness', min: 0.02, max: 0.5, step: 0.01, value: 0.18 },
      { key: 'octaves', label: 'Octaves', min: 1, max: 7, step: 1, value: 4 }
    ]);
})();
