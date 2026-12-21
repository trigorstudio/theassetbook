/* ASSET BOOK · tiny glTF/GLB loader + software rasterizer.
   Zero dependency: parses our own Blender exports (positions, UVs, embedded PNG textures)
   and draws them with a perspective-correct, texture-mapped, z-buffered triangle fill. */
(function () {
  'use strict';

  var COMP = {
    5120: { size: 1, get: function (dv, o) { return dv.getInt8(o); } },
    5121: { size: 1, get: function (dv, o) { return dv.getUint8(o); } },
    5122: { size: 2, get: function (dv, o) { return dv.getInt16(o, true); } },
    5123: { size: 2, get: function (dv, o) { return dv.getUint16(o, true); } },
    5125: { size: 4, get: function (dv, o) { return dv.getUint32(o, true); } },
    5126: { size: 4, get: function (dv, o) { return dv.getFloat32(o, true); } }
  };
  var NUM = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

  function decodeBase64(b64) {
    var bin = atob(b64);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  function parseGLB(buf) {
    var dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a GLB');
    var total = dv.getUint32(8, true);
    var off = 12, json = null, bin = null;
    while (off < total) {
      var len = dv.getUint32(off, true);
      var type = dv.getUint32(off + 4, true);
      var start = off + 8;
      if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, start, len)));
      if (type === 0x004e4942) bin = buf.slice(start, start + len);
      off = start + len;
    }
    return { json: json, bin: bin };
  }

  function accessor(gl, bin, index) {
    var a = gl.accessors[index];
    var n = NUM[a.type];
    var c = COMP[a.componentType];
    var out = new Float32Array(a.count * n);
    if (a.bufferView === undefined) return out;
    var bv = gl.bufferViews[a.bufferView];
    var base = (bv.byteOffset || 0) + (a.byteOffset || 0);
    var stride = bv.byteStride || c.size * n;
    var dv = new DataView(bin);
    for (var i = 0; i < a.count; i++) {
      for (var k = 0; k < n; k++) {
        out[i * n + k] = c.get(dv, base + i * stride + k * c.size);
      }
    }
    return out;
  }

  function matIdentity() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }

  function matMul(a, b) {
    var out = new Array(16);
    for (var c = 0; c < 4; c++) {
      for (var r = 0; r < 4; r++) {
        out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }

  function nodeMatrix(node) {
    if (node.matrix) return node.matrix.slice();
    var t = node.translation || [0, 0, 0];
    var q = node.rotation || [0, 0, 0, 1];
    var s = node.scale || [1, 1, 1];
    var x = q[0], y = q[1], z = q[2], w = q[3];
    var x2 = x + x, y2 = y + y, z2 = z + z;
    var xx = x * x2, xy = x * y2, xz = x * z2;
    var yy = y * y2, yz = y * z2, zz = z * z2;
    var wx = w * x2, wy = w * y2, wz = w * z2;
    return [
      (1 - (yy + zz)) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0,
      (xy - wz) * s[1], (1 - (xx + zz)) * s[1], (yz + wx) * s[1], 0,
      (xz + wy) * s[2], (yz - wx) * s[2], (1 - (xx + yy)) * s[2], 0,
      t[0], t[1], t[2], 1
    ];
  }

  function xform(m, p) {
    return [
      m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
      m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
      m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]
    ];
  }

  function decodeTexture(gl, bin, imgIndex) {
    return new Promise(function (resolve) {
      var im = gl.images[imgIndex];
      if (!im || im.bufferView === undefined) { resolve(null); return; }
      var bv = gl.bufferViews[im.bufferView];
      var start = bv.byteOffset || 0;
      var bytes = new Uint8Array(bin, start, bv.byteLength);
      var blob = new Blob([bytes], { type: im.mimeType || 'image/png' });
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        var g = c.getContext('2d');
        g.drawImage(img, 0, 0);
        try { resolve({ data: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }); }
        catch (e) { resolve(null); }
        URL.revokeObjectURL(url);
      };
      img.onerror = function () { resolve(null); URL.revokeObjectURL(url); };
      img.src = url;
    });
  }

  function load(buf) {
    var parsed = parseGLB(buf);
    var gl = parsed.json, bin = parsed.bin;
    var texCache = {};

    var jobs = [];
    (gl.images || []).forEach(function (_, i) {
      jobs.push(decodeTexture(gl, bin, i).then(function (tex) { texCache[i] = tex; }));
    });

    return Promise.all(jobs).then(function () {
      var tris = [];
      var min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];

      function walk(nodeIndex, parent) {
        var node = gl.nodes[nodeIndex];
        var world = matMul(parent, nodeMatrix(node));
        if (node.mesh !== undefined) {
          gl.meshes[node.mesh].primitives.forEach(function (prim) {
            var pos = accessor(gl, bin, prim.attributes.POSITION);
            var uv = prim.attributes.TEXCOORD_0 !== undefined ? accessor(gl, bin, prim.attributes.TEXCOORD_0) : null;
            var idx = prim.indices !== undefined ? accessor(gl, bin, prim.indices) : null;
            var mat = prim.material !== undefined ? gl.materials[prim.material] : null;
            var texRef = null, tint = [255, 255, 255];
            if (mat) {
              var pbr = mat.pbrMetallicRoughness || {};
              if (pbr.baseColorTexture && gl.textures) {
                var tex = gl.textures[pbr.baseColorTexture.index];
                if (tex && tex.source !== undefined) texRef = texCache[tex.source] || null;
              }
              if (pbr.baseColorFactor) {
                tint = [
                  Math.round(255 * Math.pow(pbr.baseColorFactor[0], 1 / 2.2)),
                  Math.round(255 * Math.pow(pbr.baseColorFactor[1], 1 / 2.2)),
                  Math.round(255 * Math.pow(pbr.baseColorFactor[2], 1 / 2.2))
                ];
              }
            }
            var count = idx ? idx.length : pos.length / 3;
            for (var i = 0; i < count; i += 3) {
              var tri = { p: [], uv: [], tex: texRef, tint: tint };
              for (var k = 0; k < 3; k++) {
                var vi = idx ? idx[i + k] : (i + k);
                var p = xform(world, [pos[vi * 3], pos[vi * 3 + 1], pos[vi * 3 + 2]]);
                tri.p.push(p);
                tri.uv.push(uv ? [uv[vi * 2], uv[vi * 2 + 1]] : [0, 0]);
                for (var a = 0; a < 3; a++) {
                  if (p[a] < min[a]) min[a] = p[a];
                  if (p[a] > max[a]) max[a] = p[a];
                }
              }
              tris.push(tri);
            }
          });
        }
        (node.children || []).forEach(function (c) { walk(c, world); });
      }

      var scene = gl.scenes ? gl.scenes[gl.scene || 0] : null;
      var roots = scene ? scene.nodes : (gl.nodes || []).map(function (_, i) { return i; });
      roots.forEach(function (r) { walk(r, matIdentity()); });

      var center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
      var radius = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2;
      return { tris: tris, center: center, radius: radius, min: min, max: max };
    });
  }

  /* ------------------------------------------------------------- rasterizer -- */
  function render(canvas, model, opts) {
    opts = opts || {};
    var darkPreview = opts.darkPreview;
    var W = canvas.width, H = canvas.height;
    var ctx = canvas.getContext('2d');
    var yaw = opts.yaw || 0, pitch = opts.pitch === undefined ? 0.32 : opts.pitch;
    var dist = opts.dist || model.radius * 3.2;
    var cy = model.center[1];

    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var camPos = [Math.sin(yaw) * cp * dist, cy + sp * dist, Math.cos(yaw) * cp * dist];
    var fwd = norm([model.center[0] - camPos[0], cy - camPos[1], model.center[2] - camPos[2]]);
    var right = norm(cross(fwd, [0, 1, 0]));
    var up = cross(right, fwd);
    var focal = (H * 0.5) / Math.tan(0.34);
    var light = norm(darkPreview ? [-0.45, 0.70, 0.55] : [0.45, 0.95, 0.35]);
    var light2 = norm(darkPreview ? [0.55, 0.45, -0.55] : [-0.5, 0.3, -0.6]);

    var Wp = W, Hp = H;
    var pix = new Uint8ClampedArray(Wp * Hp * 4);
    var depth = new Float32Array(Wp * Hp);

    // sky + ground gradient
    for (var y = 0; y < Hp; y++) {
      var t = y / Hp;
      var r = 26 + t * 6, g = 33 + t * 5, b = 46 + t * 4;
      if (darkPreview) { r += 45; g += 54; b += 59; }
      else if (t > 0.66 && opts.shadow !== false) { var k = (t - 0.66) / 0.34; r = 22 - k * 12; g = 25 - k * 13; b = 31 - k * 15; }
      for (var x = 0; x < Wp; x++) {
        var i4 = (y * Wp + x) * 4;
        var vx = (x / Wp - 0.5) * 2, vy = (y / Hp - 0.5) * 2;
        var vig = 1 - 0.25 * (vx * vx + vy * vy);
        pix[i4] = r * vig; pix[i4 + 1] = g * vig; pix[i4 + 2] = b * vig; pix[i4 + 3] = 255;
        depth[y * Wp + x] = Infinity;
      }
    }

    // soft contact shadow (optional for large assembled scenes)
    var shx = Wp * 0.5, shy = Hp * 0.8, shr = Wp * 0.34;
    for (var sy = Math.floor(shy - shr * 0.5); opts.shadow !== false && sy < shy + shr * 0.5; sy++) {
      if (sy < 0 || sy >= Hp) continue;
      for (var sx = Math.floor(shx - shr); sx < shx + shr; sx++) {
        if (sx < 0 || sx >= Wp) continue;
        var dx = (sx - shx) / shr, dy = (sy - shy) / (shr * 0.5);
        var d2 = dx * dx + dy * dy;
        if (d2 > 1) continue;
        var f = 1 - d2;
        var pi4 = (sy * Wp + sx) * 4;
        var shadowLight = 1 - (darkPreview ? 0.24 : 0.45) * f;
        pix[pi4] *= shadowLight; pix[pi4 + 1] *= shadowLight; pix[pi4 + 2] *= shadowLight;
      }
    }

    function project(p) {
      var d = [p[0] - camPos[0], p[1] - camPos[1], p[2] - camPos[2]];
      return [dot(d, right), dot(d, up), dot(d, fwd)];
    }

    function screen(v) {
      var z = Math.max(0.05, v[2]);
      return [Wp / 2 + v[0] * focal / z, Hp / 2 - v[1] * focal / z, v[2]];
    }

    for (var ti = 0; ti < model.tris.length; ti++) {
      var tri = model.tris[ti];
      var v0 = project(tri.p[0]), v1 = project(tri.p[1]), v2 = project(tri.p[2]);
      if (v0[2] < 0.08 && v1[2] < 0.08 && v2[2] < 0.08) continue;

      // near clip (keep uv along)
      var poly = [];
      for (var e = 0; e < 3; e++) {
        var va = [v0, v1, v2][e], vb = [v1, v2, v0][e];
        var ua = tri.uv[e], ub = tri.uv[(e + 1) % 3];
        if (va[2] >= 0.08) poly.push({ v: va, uv: ua });
        if ((va[2] >= 0.08) !== (vb[2] >= 0.08)) {
          var tt = (0.08 - va[2]) / (vb[2] - va[2]);
          poly.push({
            v: [va[0] + (vb[0] - va[0]) * tt, va[1] + (vb[1] - va[1]) * tt, 0.08],
            uv: [ua[0] + (ub[0] - ua[0]) * tt, ua[1] + (ub[1] - ua[1]) * tt]
          });
        }
      }
      if (poly.length < 3) continue;

      var nrm = norm(cross(
        [tri.p[1][0] - tri.p[0][0], tri.p[1][1] - tri.p[0][1], tri.p[1][2] - tri.p[0][2]],
        [tri.p[2][0] - tri.p[0][0], tri.p[2][1] - tri.p[0][1], tri.p[2][2] - tri.p[0][2]]
      ));
      var key = Math.max(0, dot(nrm, light)), rim = Math.max(0, dot(nrm, light2));
      var faceLight = darkPreview ? 1.12 + 0.55 * key + 0.30 * rim : 0.9 + 0.36 * key + 0.12 * rim;

      for (var f = 1; f < poly.length - 1; f++) {
        var A = poly[0], B = poly[f], C = poly[f + 1];
        var sa = screen(A.v), sb = screen(B.v), sc = screen(C.v);
        var area = (sb[0] - sa[0]) * (sc[1] - sa[1]) - (sc[0] - sa[0]) * (sb[1] - sa[1]);
        if (Math.abs(area) < 0.0001) continue;

        var minX = Math.max(0, Math.floor(Math.min(sa[0], sb[0], sc[0])));
        var maxX = Math.min(Wp - 1, Math.ceil(Math.max(sa[0], sb[0], sc[0])));
        var minY = Math.max(0, Math.floor(Math.min(sa[1], sb[1], sc[1])));
        var maxY = Math.min(Hp - 1, Math.ceil(Math.max(sa[1], sb[1], sc[1])));
        if (minX > maxX || minY > maxY) continue;

        var iza = 1 / sa[2], izb = 1 / sb[2], izc = 1 / sc[2];
        var tex = tri.tex, tw = tex ? tex.w : 1, th = tex ? tex.h : 1;

        for (var py = minY; py <= maxY; py++) {
          for (var px = minX; px <= maxX; px++) {
            var w0 = ((sb[0] - px) * (sc[1] - py) - (sc[0] - px) * (sb[1] - py)) / area;
            var w1 = ((sc[0] - px) * (sa[1] - py) - (sa[0] - px) * (sc[1] - py)) / area;
            var w2 = 1 - w0 - w1;
            if (w0 < -0.0001 || w1 < -0.0001 || w2 < -0.0001) continue;
            var invZ = w0 * iza + w1 * izb + w2 * izc;
            var z = 1 / invZ;
            var di = py * Wp + px;
            if (z >= depth[di]) continue;
            depth[di] = z;

            var u = (w0 * A.uv[0] * iza + w1 * B.uv[0] * izb + w2 * C.uv[0] * izc) / invZ;
            var v = (w0 * A.uv[1] * iza + w1 * B.uv[1] * izb + w2 * C.uv[1] * izc) / invZ;
            var cr = tri.tint[0], cg = tri.tint[1], cb = tri.tint[2];
            if (tex) {
              var tx = ((u * tw) | 0) % tw; if (tx < 0) tx += tw;
              var ty = ((v * th) | 0) % th; if (ty < 0) ty += th;
              var t4 = (ty * tw + tx) * 4;
              cr = tex.data[t4]; cg = tex.data[t4 + 1]; cb = tex.data[t4 + 2];
            }
            var o4 = di * 4;
            pix[o4] = cr * faceLight;
            pix[o4 + 1] = cg * faceLight;
            pix[o4 + 2] = cb * faceLight;
          }
        }
      }
    }

    ctx.putImageData(new ImageData(pix, Wp, Hp), 0, 0);
  }

  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

  window.GLB = { load: load, render: render, fromBase64: function (b64) { return load(decodeBase64(b64)); } };
})();
