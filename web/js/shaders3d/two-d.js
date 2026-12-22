/* ASSET BOOK · 2D UI shaders on the cave troll sprite (inspired by mob-sakai/UIEffect) */
import { THREE } from './core3d.js';

const TEX_URL = new URL('../../../assets/mobs/transparent/cave-troll.png', import.meta.url).href;

let texture = null;
let loading = null;
export let TEX_ASPECT = 1.074;

export function ready() {
  if (texture) return Promise.resolve(texture);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        TEX_ASPECT = img.width / img.height;
        const t = new THREE.Texture(img);
        t.colorSpace = THREE.SRGBColorSpace;
        t.minFilter = THREE.LinearFilter;
        t.magFilter = THREE.LinearFilter;
        t.needsUpdate = true;
        texture = t;
        resolve(t);
      };
      img.onerror = reject;
      img.src = TEX_URL;
    });
  }
  return loading;
}

const VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const COMMON = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform float uTime;
uniform float uAspect;
uniform float uTexAspect;

vec2 fitUv(vec2 uv) {
  float ca = uAspect;
  float ta = uTexAspect;
  vec2 m = ca > ta ? vec2(ca / ta, 1.0) : vec2(1.0, ta / ca);
  return (uv - 0.5) * m + 0.5;
}
vec4 spriteSample(vec2 uv) {
  vec4 tex = texture2D(uTex, clamp(uv, 0.0, 1.0));
  tex.a *= step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  return tex;
}
vec3 backdrop(vec2 uv) {
  vec3 top = vec3(0.10, 0.12, 0.16);
  vec3 bot = vec3(0.035, 0.04, 0.055);
  return mix(top, bot, uv.y);
}
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 345.45));
  p += dot(p, p + 34.345);
  return fract(p.x * p.y);
}
float luminance(vec3 col) {
  return dot(col, vec3(0.299, 0.587, 0.114));
}
`;

const FRAGS = {
  grayscale: `
uniform float uStrength;
void main() {
  vec2 p = fitUv(vUv);
  float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
  vec4 tex = texture2D(uTex, clamp(p, 0.0, 1.0));
  float g = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
  vec3 col = mix(tex.rgb, vec3(g), uStrength);
  gl_FragColor = vec4(mix(backdrop(vUv), col, inside * tex.a), 1.0);
}
`,
  sepia: `
uniform float uStrength;
void main() {
  vec2 p = fitUv(vUv);
  float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
  vec4 tex = texture2D(uTex, clamp(p, 0.0, 1.0));
  mat3 m = mat3(0.393, 0.349, 0.272, 0.769, 0.686, 0.534, 0.189, 0.168, 0.131);
  vec3 sep = clamp(m * tex.rgb, 0.0, 1.0);
  vec3 col = mix(tex.rgb, sep, uStrength);
  gl_FragColor = vec4(mix(backdrop(vUv), col, inside * tex.a), 1.0);
}
`,
  dissolve: `
uniform float uProgress;
uniform float uBurn;
void main() {
  vec2 p = fitUv(vUv);
  float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
  vec4 tex = texture2D(uTex, clamp(p, 0.0, 1.0));
  float n = hash21(floor(p * 160.0));
  if (n < uProgress) tex.a = 0.0;
  float edge = smoothstep(uProgress - 0.08, uProgress, n) * (1.0 - smoothstep(uProgress, uProgress + 0.02, n));
  vec3 burnCol = vec3(1.0, 0.55, 0.12);
  vec3 col = mix(tex.rgb, burnCol, edge * uBurn);
  gl_FragColor = vec4(mix(backdrop(vUv), col, inside * tex.a), 1.0);
}
`,
  disperse: `
uniform float uProgress;
uniform float uBurn;
void main() {
  vec2 p = fitUv(vUv);
  float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
  float n = hash21(floor(p * 130.0));
  vec2 dir = vec2(hash21(floor(p * 90.0) + 7.0) - 0.5, 0.35 + 0.65 * hash21(floor(p * 90.0) + 19.0));
  vec2 q = p + dir * uProgress * 0.16;
  vec4 tex = texture2D(uTex, clamp(q, 0.0, 1.0));
  tex.a *= 1.0 - smoothstep(0.1, 1.0, uProgress);
  if (n < uProgress * 1.15) tex.a *= 0.12;
  vec3 col = tex.rgb + vec3(0.6, 0.65, 0.75) * (1.0 - tex.a) * uBurn * 0.25;
  gl_FragColor = vec4(mix(backdrop(vUv), col, inside * tex.a), 1.0);
}
`,
  shine: `
uniform float uSpeed;
uniform float uWidth;
uniform float uStrength;
void main() {
  vec2 p = fitUv(vUv);
  float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
  vec4 tex = texture2D(uTex, clamp(p, 0.0, 1.0));
  float sweep = fract((p.x + p.y * 0.55) - uTime * uSpeed);
  float band = smoothstep(0.0, uWidth, sweep) * smoothstep(uWidth * 2.0, uWidth, sweep);
  vec3 col = tex.rgb + vec3(1.0, 0.96, 0.86) * band * uStrength * 1.8;
  gl_FragColor = vec4(mix(backdrop(vUv), col, inside * tex.a), 1.0);
}
`,
  outline: `
uniform float uThickness;
uniform vec3 uColor;
uniform float uDark;
void main() {
  vec2 p = fitUv(vUv);
  float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
  vec4 tex = texture2D(uTex, clamp(p, 0.0, 1.0));
  float aL = texture2D(uTex, clamp(p - vec2(uThickness, 0.0), 0.0, 1.0)).a;
  float aR = texture2D(uTex, clamp(p + vec2(uThickness, 0.0), 0.0, 1.0)).a;
  float aU = texture2D(uTex, clamp(p + vec2(0.0, uThickness), 0.0, 1.0)).a;
  float aD = texture2D(uTex, clamp(p - vec2(0.0, uThickness), 0.0, 1.0)).a;
  float edge = max(max(aL, aR), max(aU, aD));
  float rim = clamp(edge - tex.a, 0.0, 1.0) * inside;
  vec3 col = mix(tex.rgb, uColor, rim * uDark);
  float alpha = max(tex.a, rim);
  gl_FragColor = vec4(mix(backdrop(vUv), col, inside * alpha), 1.0);
}
`,
  stretchImpact: `
uniform float uStrength;
uniform vec3 uColor;
void main() {
  float cyc = mod(uTime, 1.6);
  float flash = smoothstep(0.22, 0.0, cyc);
  flash *= flash * uStrength;
  float hit = exp(-cyc * 8.0) * cos(cyc * 34.0);
  float bob = sin(uTime * 1.7);
  vec2 p = fitUv(vUv);
  float sy = (1.0 + 0.03 * bob) * (1.0 - 0.26 * hit);
  float sx = (1.0 - 0.015 * bob) * (1.0 + 0.18 * hit);
  float anchor = 0.24;
  p.y = anchor + (p.y - anchor) / sy;
  p.x = 0.5 + (p.x - 0.5) / sx;
  p += vec2(sin(uTime * 92.0), cos(uTime * 77.0)) * flash * 0.006;
  float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
  vec4 tex = texture2D(uTex, clamp(p, 0.0, 1.0));
  float a = tex.a;
  vec3 col = mix(tex.rgb, uColor, flash * a);
  gl_FragColor = vec4(mix(backdrop(vUv), col, inside * a), 1.0);
}
`,
  breathing: `
  void main() {
    vec2 p = fitUv(vUv);
    float s = sin(uTime * 1.7);
    float anchor = 0.24;
    p.y = anchor + (p.y - anchor) / (1.0 + 0.035 * s);
    p.x = 0.5 + (p.x - 0.5) / (1.0 - 0.018 * s);
    float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
    vec4 tex = texture2D(uTex, clamp(p, 0.0, 1.0));
    gl_FragColor = vec4(mix(backdrop(vUv), tex.rgb, inside * tex.a), 1.0);
  }
  `,
  stretch: `
void main() {
  vec2 p = fitUv(vUv);
  float s = sin(uTime * 2.3);
  p.y = p.y / (1.0 + 0.085 * s);
  p.x = 0.5 + (p.x - 0.5) / (1.0 - 0.065 * s);
  float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
  vec4 tex = texture2D(uTex, clamp(p, 0.0, 1.0));
  gl_FragColor = vec4(mix(backdrop(vUv), tex.rgb, inside * tex.a), 1.0);
}
`,
  impact: `
uniform float uStrength;
uniform vec3 uColor;
void main() {
  float cyc = mod(uTime, 1.6);
  float flash = smoothstep(0.22, 0.0, cyc);
  flash *= flash * uStrength;
  vec2 p = fitUv(vUv);
  p += vec2(sin(uTime * 92.0), cos(uTime * 77.0)) * flash * 0.005;
  p = 0.5 + (p - 0.5) / (1.0 + flash * 0.05);
  float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
  vec4 tex = texture2D(uTex, clamp(p, 0.0, 1.0));
  float a = tex.a;
  vec3 col = mix(tex.rgb, uColor, flash * a);
  float alpha = a;
  gl_FragColor = vec4(mix(backdrop(vUv), col, inside * alpha), 1.0);
}
`,
  hue: `
uniform float uHue;
uniform float uSaturation;
vec3 rgb2hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  float e = 1.0e-10;
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
}
vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}
void main() {
  vec2 p = fitUv(vUv);
  float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
  vec4 tex = texture2D(uTex, clamp(p, 0.0, 1.0));
  vec3 hsv = rgb2hsv(tex.rgb);
  hsv.x = fract(hsv.x + uHue / 360.0);
  hsv.y = clamp(hsv.y * uSaturation, 0.0, 1.0);
  vec3 col = hsv2rgb(hsv);
  gl_FragColor = vec4(mix(backdrop(vUv), col, inside * tex.a), 1.0);
}
`,
  paletteSwap: `
uniform vec3 uShadow;
uniform vec3 uMidtone;
uniform vec3 uHighlight;
uniform float uStrength;
void main() {
  vec4 tex = spriteSample(fitUv(vUv));
  float tone = luminance(tex.rgb);
  vec3 palette = tone < 0.33 ? uShadow : tone < 0.64 ? uMidtone : uHighlight;
  vec3 col = mix(tex.rgb, palette, uStrength);
  gl_FragColor = vec4(mix(backdrop(vUv), col, tex.a), 1.0);
}
`,
  heatDistortion: `
uniform float uStrength;
uniform float uSpeed;
uniform float uFrequency;
void main() {
  vec2 p = fitUv(vUv);
  float phase = p.y * uFrequency - uTime * uSpeed * 5.0;
  float wave = sin(phase) * 0.68 + sin(phase * 2.17 + p.x * 6.0) * 0.32;
  p.x += wave * uStrength * smoothstep(0.05, 0.60, p.y);
  vec4 tex = spriteSample(p);
  gl_FragColor = vec4(mix(backdrop(vUv), tex.rgb, tex.a), 1.0);
}
`,
  vignette: `
uniform float uStrength;
uniform float uRadius;
uniform float uSoftness;
void main() {
  vec4 tex = spriteSample(fitUv(vUv));
  vec3 col = mix(backdrop(vUv), tex.rgb, tex.a);
  float d = length((vUv - 0.5) * vec2(uAspect, 1.0));
  float edge = smoothstep(uRadius, uRadius + uSoftness, d);
  gl_FragColor = vec4(col * (1.0 - edge * uStrength), 1.0);
}
`,
  spriteNormal: `
uniform float uStrength;
uniform float uRelief;
uniform float uSpeed;
float heightAt(vec2 p) {
  vec4 tex = spriteSample(p);
  return tex.a * (0.2 + 0.8 * luminance(tex.rgb));
}
void main() {
  vec2 p = fitUv(vUv);
  vec4 tex = spriteSample(p);
  vec2 dx = vec2(0.008 / uTexAspect, 0.0);
  vec2 dy = vec2(0.0, 0.008);
  float gx = heightAt(p - dx) - heightAt(p + dx);
  float gy = heightAt(p - dy) - heightAt(p + dy);
  vec3 normal = normalize(vec3(vec2(gx, gy) * uRelief, 1.0));
  float angle = uTime * uSpeed + 0.8;
  vec3 light = normalize(vec3(cos(angle), sin(angle), 0.55));
  float lambert = max(0.0, dot(normal, light));
  vec3 lit = tex.rgb * (0.30 + lambert * 1.15);
  gl_FragColor = vec4(mix(backdrop(vUv), mix(tex.rgb, lit, uStrength), tex.a), 1.0);
}
`
};

function hexToVec3(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '#ffffff');
  const n = m ? parseInt(m[1], 16) : 0xffffff;
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

function make2D(fragment, uniforms, params, anim) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
  camera.position.z = 1;
  const material = new THREE.ShaderMaterial({
    uniforms: uniforms,
    vertexShader: VERT,
    fragmentShader: COMMON + fragment,
    transparent: false,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    scene: scene,
    camera: camera,
    material: material,
    flat2d: true,
    uniforms: uniforms,
    params: params,
    update: function (t, p) {
      uniforms.uTime.value = t;
      uniforms.uTexAspect.value = TEX_ASPECT;
      for (var i = 0; i < params.length; i++) {
        var key = params[i].key;
        var u = uniforms['u' + key.charAt(0).toUpperCase() + key.slice(1)];
        if (!u || !p || p[key] === undefined) continue;
        if (params[i].type === 'color') u.value.copy(hexToVec3(p[key]));
        else u.value = Number(p[key]);
      }
      if (anim) anim(t, p, uniforms);
    },
    resize: function (w, h) { uniforms.uAspect.value = w / h; },
    dispose: function () { mesh.geometry.dispose(); material.dispose(); }
  };
}

function baseUniforms() {
  return {
    uTex: { value: texture },
    uTime: { value: 0 },
    uAspect: { value: 16 / 9 },
    uTexAspect: { value: TEX_ASPECT },
    uStrength: { value: 1 },
    uProgress: { value: 0 },
    uBurn: { value: 1 },
    uSpeed: { value: 0.35 },
    uWidth: { value: 0.09 },
    uThickness: { value: 0.03 },
    uColor: { value: hexToVec3('#ffffff') },
    uDark: { value: 1 },
    uHue: { value: 35 },
    uSaturation: { value: 1.25 },
    uShadow: { value: hexToVec3('#292854') },
    uMidtone: { value: hexToVec3('#287783') },
    uHighlight: { value: hexToVec3('#ffe5a0') },
    uFrequency: { value: 34 },
    uRadius: { value: 0.36 },
    uSoftness: { value: 0.38 },
    uRelief: { value: 7 }
  };
}

function pulse(amp, phase) { return 1 - amp + amp * (0.5 + 0.5 * Math.sin(phase)); }
function loopProgress(t, hold, ramp, cycle) {
  var c = t % cycle;
  if (c < hold) return 0;
  var k = Math.min(1, (c - hold) / ramp);
  return k * k * (3 - 2 * k);
}

const A_GRAY = function (t, p, u) { u.uStrength.value = Number(p.strength) * pulse(0.45, t * 1.6); };
const A_SEPIA = function (t, p, u) { u.uStrength.value = Number(p.strength) * pulse(0.45, t * 1.3 + 1.2); };
const A_DISSOLVE = function (t, p, u) { u.uProgress.value = loopProgress(t, 0.5, 1.6, 2.6); };
const A_DISPERSE = function (t, p, u) { u.uProgress.value = loopProgress(t + 0.8, 0.5, 2.0, 3.2); };
const A_OUTLINE = function (t, p, u) { u.uThickness.value = Number(p.thickness) * pulse(0.12, t * 2.2 + 0.4); };
const A_HUE = function (t, p, u) {
  u.uHue.value = Number(p.hue) + Math.sin(t * 0.55) * 28;
  u.uSaturation.value = Number(p.saturation) * pulse(0.18, t * 0.9 + 2.0);
};

export const TYPES2D = [
  {
    id: 'ui-dissolve', file: 'js/shaders3d/two-d.js', name: 'Dissolve', badge: 'UI EFFECT', kind: 'transition',
    tags: ['dissolve', 'threshold', 'burn', 'ui-effect'],
    description: 'Loop: 0% for 0.5 s, then lerps to 100% with a burning pixel edge.',
    params: [{ key: 'burn', label: 'Burn edge', min: 0, max: 1, step: 0.01, value: 1 }],
    create: function () { return make2D(FRAGS.dissolve, baseUniforms(), this.params, A_DISSOLVE); }
  },
  {
    id: 'ui-disperse', file: 'js/shaders3d/two-d.js', name: 'Dissolve + Disperse', badge: 'UI EFFECT', kind: 'transition',
    tags: ['dissolve', 'disperse', 'evaporate', 'ui-effect'],
    description: 'The troll evaporates: pixels dissolve, drift upward and fade out, then loop.',
    params: [{ key: 'burn', label: 'Glow', min: 0, max: 1, step: 0.01, value: 0.6 }],
    create: function () { return make2D(FRAGS.disperse, baseUniforms(), this.params, A_DISPERSE); }
  },
  {
    id: 'ui-shine', file: 'js/shaders3d/two-d.js', name: 'Shine', badge: 'UI EFFECT', kind: 'transition',
    tags: ['shine', 'sweep', 'glint', 'ui-effect'],
    description: 'Animated diagonal light sweep across the sprite, UIEffect shine style.',
    params: [
      { key: 'speed', label: 'Speed', min: 0, max: 1.2, step: 0.01, value: 0.35 },
      { key: 'width', label: 'Band width', min: 0.02, max: 0.3, step: 0.005, value: 0.09 },
      { key: 'strength', label: 'Strength', min: 0, max: 1, step: 0.01, value: 0.8 }
    ],
    create: function () { return make2D(FRAGS.shine, baseUniforms(), this.params); }
  },
  {
    id: 'ui-outline', file: 'js/shaders3d/two-d.js', name: 'Outline', badge: 'UI EFFECT', kind: 'stylize',
    tags: ['outline', 'rim', 'ui-effect'],
    description: 'Thick white outline around the silhouette by default; colour and thickness are live.',
    params: [
      { key: 'thickness', label: 'Thickness', min: 0.004, max: 0.08, step: 0.001, value: 0.03 },
      { key: 'color', label: 'Color', type: 'color', value: '#ffffff' },
      { key: 'dark', label: 'Opacity', min: 0, max: 1, step: 0.01, value: 1 }
    ],
    create: function () { return make2D(FRAGS.outline, baseUniforms(), this.params, A_OUTLINE); }
  },
  {
    id: 'ui-breathing', file: 'js/shaders3d/two-d.js', name: 'Breathing', badge: 'UI EFFECT', kind: 'motion',
    tags: ['breathing', 'idle', 'scale', 'ui-effect'],
    description: 'The cave troll breathes: a slow vertical swell with a subtle horizontal counter-move.',
    params: [],
    create: function () { return make2D(FRAGS.breathing, baseUniforms(), this.params); }
  },
  {
    id: 'ui-stretch', file: 'js/shaders3d/two-d.js', name: 'Stretch & Squash', badge: 'UI EFFECT', kind: 'motion',
    tags: ['stretch', 'squash', 'bounce', 'ui-effect'],
    description: 'Cartoon stretch and squash anchored on the feet — the sprite bounces and wobbles.',
    params: [],
    create: function () { return make2D(FRAGS.stretch, baseUniforms(), this.params); }
  },
  {
    id: 'ui-impact', file: 'js/shaders3d/two-d.js', name: 'Impact', badge: 'UI EFFECT', kind: 'hit',
    tags: ['impact', 'flash', 'hit', 'ui-effect'],
    description: 'Hit flash: the troll flashes, shakes and punches for a moment every 1.6 s.',
    params: [
      { key: 'strength', label: 'Strength', min: 0, max: 1, step: 0.01, value: 1 },
      { key: 'color', label: 'Flash color', type: 'color', value: '#ffffff' }
    ],
    create: function () { return make2D(FRAGS.impact, baseUniforms(), this.params); }
  },
  {
    id: 'ui-stretch-impact', file: 'js/shaders3d/two-d.js', name: 'Stretch Impact', badge: 'UI EFFECT', kind: 'hit',
    tags: ['impact', 'flash', 'stretch', 'squash', 'hit', 'ui-effect'],
    description: 'Hit flash combined with stretch and squash: the troll squashes on impact, then wobbles back.',
    params: [
      { key: 'strength', label: 'Strength', min: 0, max: 1, step: 0.01, value: 1 },
      { key: 'color', label: 'Flash color', type: 'color', value: '#ffffff' }
    ],
    create: function () { return make2D(FRAGS.stretchImpact, baseUniforms(), this.params); }
  },
  {
    id: 'palette-swap', file: 'js/shaders3d/two-d.js', name: 'Palette Swap', badge: 'UI EFFECT', kind: 'stylize',
    tags: ['palette', 'sprite', 'recolor'],
    description: 'Remap the sprite’s luminance to three editable colour bands. Blend back toward the original sprite without changing its silhouette.',
    params: [
      { key: 'shadow', label: 'Shadow', type: 'color', value: '#292854' },
      { key: 'midtone', label: 'Midtone', type: 'color', value: '#287783' },
      { key: 'highlight', label: 'Highlight', type: 'color', value: '#ffe5a0' },
      { key: 'strength', label: 'Strength', min: 0, max: 1, step: 0.01, value: 1 }
    ],
    create: function () { return make2D(FRAGS.paletteSwap, baseUniforms(), this.params); }
  },
  {
    id: 'heat-distortion', file: 'js/shaders3d/two-d.js', name: 'Heat Distortion', badge: 'UI EFFECT', kind: 'motion',
    tags: ['heat', 'uv', 'distortion'],
    description: 'Rising heat ripples bend sprite UVs most strongly above the feet. Adjust the wave amplitude, frequency and speed.',
    params: [
      { key: 'strength', label: 'Amplitude', min: 0, max: 0.1, step: 0.001, value: 0.045 },
      { key: 'frequency', label: 'Frequency', min: 8, max: 80, step: 1, value: 34 },
      { key: 'speed', label: 'Speed', min: 0, max: 2, step: 0.01, value: 0.9 }
    ],
    create: function () { return make2D(FRAGS.heatDistortion, baseUniforms(), this.params); }
  },
  {
    id: 'vignette', file: 'js/shaders3d/two-d.js', name: 'Vignette', badge: 'UI EFFECT', kind: 'stylize',
    tags: ['vignette', 'post-processing', 'focus'],
    description: 'Darken the sprite and backdrop toward the edges with an aspect-correct radial mask and adjustable softness.',
    params: [
      { key: 'strength', label: 'Darkness', min: 0, max: 1, step: 0.01, value: 0.8 },
      { key: 'radius', label: 'Clear radius', min: 0.1, max: 0.9, step: 0.01, value: 0.36 },
      { key: 'softness', label: 'Edge softness', min: 0.02, max: 0.7, step: 0.01, value: 0.38 }
    ],
    create: function () { return make2D(FRAGS.vignette, baseUniforms(), this.params); }
  },
  {
    id: 'sprite-normal', file: 'js/shaders3d/two-d.js', name: 'Sprite Normal Light', badge: 'UI EFFECT', kind: 'stylize',
    tags: ['sprite', 'normals', 'lighting'],
    description: 'Derive approximate surface normals from sprite brightness and alpha, then light the relief with a rotating directional light. No normal-map texture is required.',
    params: [
      { key: 'strength', label: 'Lighting', min: 0, max: 1, step: 0.01, value: 1 },
      { key: 'relief', label: 'Relief', min: 0, max: 14, step: 0.1, value: 7 },
      { key: 'speed', label: 'Light speed', min: 0, max: 2, step: 0.01, value: 0.65 }
    ],
    create: function () { return make2D(FRAGS.spriteNormal, baseUniforms(), this.params); }
  },
];

export default TYPES2D;