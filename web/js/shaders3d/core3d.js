/* ASSET BOOK · three.js shader playground core */
import * as THREE from '../../vendor/three.module.js';

export { THREE };

export const NOISE_GLSL = `
float hash31(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float vnoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
  return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
             mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
}
float fbm3(vec3 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) {
    s += vnoise(p) * a;
    p *= 2.02;
    a *= 0.5;
  }
  return s;
}
`;

export class Viewer {
  constructor(canvas, interactive, onOrbitChange) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(canvas.width, canvas.height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.inst = null;
    this.params = {};
    this.orbit = null;
    this.yaw = 0.6; this.pitch = 0.35; this.dist = 8;

    if (interactive) {
      var self = this;
      var dragging = false, lx = 0, ly = 0;
      canvas.addEventListener('pointerdown', function (ev) {
        if (!self.orbit) return;
        dragging = true; lx = ev.clientX; ly = ev.clientY;
        try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      });
      canvas.addEventListener('pointermove', function (ev) {
        if (!dragging || !self.orbit) return;
        self.yaw -= (ev.clientX - lx) * 0.008;
        self.pitch = Math.max(-0.05, Math.min(1.4, self.pitch + (ev.clientY - ly) * 0.006));
        lx = ev.clientX; ly = ev.clientY;
        self.applyCamera();
        if (onOrbitChange) onOrbitChange();
      });
      var stop = function (ev) {
        dragging = false;
        try { canvas.releasePointerCapture(ev.pointerId); } catch (e) {}
      };
      canvas.addEventListener('pointerup', stop);
      canvas.addEventListener('pointercancel', stop);
      canvas.addEventListener('wheel', function (ev) {
        if (!self.orbit) return;
        ev.preventDefault();
        self.dist = Math.max(self.orbit.minDist || 1.5, Math.min(self.orbit.maxDist || 40, self.dist * (ev.deltaY > 0 ? 1.08 : 0.92)));
        self.applyCamera();
        if (onOrbitChange) onOrbitChange();
      }, { passive: false });
    }
  }

  setInstance(inst, params) {
    this.inst = inst;
    this.params = params || {};
    this.orbit = inst.orbit || null;
    if (inst.camera) {
      inst.camera.aspect = this.canvas.width / this.canvas.height;
      inst.camera.updateProjectionMatrix();
    }
    if (this.orbit) {
      this.yaw = this.orbit.yaw;
      this.pitch = this.orbit.pitch;
      this.dist = this.orbit.dist;
      this.applyCamera();
    }
  }

  resetOrbit() {
    if (!this.orbit) return;
    this.yaw = this.orbit.yaw;
    this.pitch = this.orbit.pitch;
    this.dist = this.orbit.dist;
    this.applyCamera();
  }

  applyCamera() {
    if (!this.inst || !this.orbit) return;
    var t = this.orbit.target;
    var cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    this.inst.camera.position.set(
      t.x + Math.sin(this.yaw) * cp * this.dist,
      t.y + sp * this.dist,
      t.z + Math.cos(this.yaw) * cp * this.dist
    );
    this.inst.camera.lookAt(t);
  }

  resize(w, h) {
    this.renderer.setSize(w, h, false);
    if (this.inst && this.inst.camera && this.inst.camera.isPerspectiveCamera) {
      this.inst.camera.aspect = w / h;
      this.inst.camera.updateProjectionMatrix();
    }
    if (this.inst && this.inst.resize) this.inst.resize(w, h);
  }

  render(time) {
    if (!this.inst) return;
    this.inst.update(time, this.params);
    this.renderer.render(this.inst.scene, this.inst.camera);
  }

  dispose() {
    if (this.inst && this.inst.dispose) this.inst.dispose();
    this.inst = null;
    this.renderer.dispose();
    try { this.renderer.forceContextLoss(); } catch (e) {}
  }
}

export function disposeScene(scene) {
  scene.traverse(function (o) {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      var mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(function (m) {
        Object.keys(m).forEach(function (k) {
          var v = m[k];
          if (v && v.isTexture) v.dispose();
        });
        m.dispose();
      });
    }
  });
}
