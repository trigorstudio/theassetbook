/* ASSET BOOK · 2D UI shaders on the cave troll sprite (inspired by mob-sakai/UIEffect) */
import { THREE } from './core3d.js';

const TEX_URL = new URL('../../../assets/mobs/transparent/cave-troll.png', import.meta.url).href;

let texture = null;
let loading = null;

export function ready() {
  if (texture) return Promise.resolve(texture);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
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

export const TEX_ASPECT = 702 / 1513;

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
  vec3 bg = backdrop(vUv);
  gl_FragColor = vec4(mix(bg, col, inside * tex.a), 1.0);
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
  vec3 bg = backdrop(vUv);
  gl_FragColor = vec4(mix(bg, col, inside * tex.a), 1.0);
}
`,
  dissolve: `
uniform float uThreshold;
uniform float uBurn;
void main() {
  vec2 p = fitUv(vUv);
  float inside = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0);
  vec4 tex = texture2D(uTex, clamp(p, 0.0, 1.0));
  float n = hash21(floor(p * 160.0));
  float edge = smoothstep(uThreshold - 0.06, uThreshold, n);
  if (n < uThreshold) tex.a = 0.0;
  vec3 burnCol = vec3(1.0, 0.55, 0.12);
  vec3 col = mix(tex.rgb, burnCol, edge * uBurn * tex.a);
  vec3 bg = backdrop(vUv);
  gl_FragColor = vec4(mix(bg, col, inside * tex.a), 1.0);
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
  vec3 col = tex.rgb + vec3(1.0, 0.96, 0.86) * band * uStrength * 1.6;
  vec3 bg = backdrop(vUv);
  gl_FragColor = vec4(mix(bg, col, inside * tex.a), 1.0);
}
`,
  outline: `
uniform float uThickness;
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
  vec3 col = mix(tex.rgb, vec3(0.02, 0.02, 0.03), rim * uDark);
  float alpha = max(tex.a, rim);
  vec3 bg = backdrop(vUv);
  gl_FragColor = vec4(mix(bg, col, inside * alpha), 1.0);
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
  vec3 bg = backdrop(vUv);
  gl_FragColor = vec4(mix(bg, col, inside * tex.a), 1.0);
}
`
};

function make2D(fragment, uniforms, params) {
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
      for (var i = 0; i < params.length; i++) {
        var key = params[i].key;
        var u = uniforms['u' + key.charAt(0).toUpperCase() + key.slice(1)];
        if (u && p && p[key] !== undefined) u.value = Number(p[key]);
      }
    },
    resize: function (w, h) {
      uniforms.uAspect.value = w / h;
    },
    dispose: function () {
      mesh.geometry.dispose();
      material.dispose();
    }
  };
}

function baseUniforms() {
  return {
    uTex: { value: texture },
    uTime: { value: 0 },
    uAspect: { value: 16 / 9 },
    uTexAspect: { value: TEX_ASPECT },
    uStrength: { value: 1 },
    uThreshold: { value: 0.45 },
    uBurn: { value: 1 },
    uSpeed: { value: 0.35 },
    uWidth: { value: 0.09 },
    uThickness: { value: 0.012 },
    uDark: { value: 1 },
    uHue: { value: 35 },
    uSaturation: { value: 1.25 }
  };
}

export const TYPES2D = [
  {
    id: 'ui-grayscale', file: 'js/shaders3d/two-d.js', name: 'Grayscale', badge: 'UI EFFECT', kind: 'color',
    tags: ['desaturate', 'grayscale', 'ui-effect'],
    description: 'UIEffect-style desaturation on the cave troll sprite: luminance blend with a strength slider.',
    params: [{ key: 'strength', label: 'Strength', min: 0, max: 1, step: 0.01, value: 1 }],
    create: function () { return make2D(FRAGS.grayscale, baseUniforms(), this.params); }
  },
  {
    id: 'ui-sepia', file: 'js/shaders3d/two-d.js', name: 'Sepia', badge: 'UI EFFECT', kind: 'color',
    tags: ['sepia', 'tone', 'ui-effect'],
    description: 'Warm sepia grade over the cave troll, like UIEffect\'s color tone effect.',
    params: [{ key: 'strength', label: 'Strength', min: 0, max: 1, step: 0.01, value: 1 }],
    create: function () { return make2D(FRAGS.sepia, baseUniforms(), this.params); }
  },
  {
    id: 'ui-dissolve', file: 'js/shaders3d/two-d.js', name: 'Dissolve', badge: 'UI EFFECT', kind: 'transition',
    tags: ['dissolve', 'threshold', 'burn', 'ui-effect'],
    description: 'Pixel-noise dissolve with a burning edge, straight from UIEffect\'s dissolve transition.',
    params: [
      { key: 'threshold', label: 'Threshold', min: 0, max: 1, step: 0.01, value: 0.45 },
      { key: 'burn', label: 'Burn edge', min: 0, max: 1, step: 0.01, value: 1 }
    ],
    create: function () { return make2D(FRAGS.dissolve, baseUniforms(), this.params); }
  },
  {
    id: 'ui-shine', file: 'js/shaders3d/two-d.js', name: 'Shine', badge: 'UI EFFECT', kind: 'transition',
    tags: ['shine', 'sweep', 'glint', 'ui-effect'],
    description: 'Diagonal light sweep across the sprite — UIEffect\'s shine effect with speed and width.',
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
    description: 'Alpha-based outline around the cave troll silhouette, UIEffect outline style.',
    params: [
      { key: 'thickness', label: 'Thickness', min: 0.002, max: 0.04, step: 0.001, value: 0.012 },
      { key: 'dark', label: 'Darkness', min: 0, max: 1, step: 0.01, value: 1 }
    ],
    create: function () { return make2D(FRAGS.outline, baseUniforms(), this.params); }
  },
  {
    id: 'ui-hue', file: 'js/shaders3d/two-d.js', name: 'Hue / Saturation', badge: 'UI EFFECT', kind: 'color',
    tags: ['hue', 'saturation', 'grading', 'ui-effect'],
    description: 'Hue rotation and saturation boost on the sprite, UIEffect hue/saturation style.',
    params: [
      { key: 'hue', label: 'Hue', min: -180, max: 180, step: 1, value: 35 },
      { key: 'saturation', label: 'Saturation', min: 0, max: 2, step: 0.01, value: 1.25 }
    ],
    create: function () { return make2D(FRAGS.hue, baseUniforms(), this.params); }
  }
];

export default TYPES2D;