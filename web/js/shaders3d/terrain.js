import { THREE, NOISE_GLSL, disposeScene } from './core3d.js';

const VERT = `
uniform float uRelief;
uniform float uScale;
uniform float uSeed;
uniform float uTime;
varying float vH;
varying vec3 vNormal;
varying vec3 vWorld;
${NOISE_GLSL}
float hgt(vec2 p) {
  return fbm3(vec3(p * uScale, uSeed + uTime * 0.02)) * uRelief * 2.2;
}
void main() {
  vec3 p = position;
  float h = hgt(p.xz);
  p.y += h;
  float e = 0.35;
  float hx = hgt(p.xz + vec2(e, 0.0));
  float hz = hgt(p.xz + vec2(0.0, e));
  vec3 n = normalize(vec3(h - hx, e, h - hz));
  vNormal = mat3(modelMatrix) * n;
  vH = h;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FRAG = `
uniform float uSnow;
uniform vec3 uSun;
uniform vec3 uFog;
varying float vH;
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  vec3 N = normalize(vNormal);
  vec3 L = normalize(uSun);
  float diff = max(dot(N, L), 0.0);
  float slope = 1.0 - N.y;

  vec3 water = vec3(0.035, 0.20, 0.28);
  vec3 sand = vec3(0.42, 0.33, 0.18);
  vec3 grass = vec3(0.12, 0.26, 0.075);
  vec3 rock = vec3(0.29, 0.26, 0.22);
  vec3 snow = vec3(0.82, 0.88, 0.92);

  float snowLine = mix(0.88, 2.09, uSnow);
  vec3 col = mix(water, sand, smoothstep(0.14, 0.23, vH));
  col = mix(col, grass, smoothstep(0.23, 0.40, vH));
  col = mix(col, rock, smoothstep(1.06, 1.65, vH));
  col = mix(col, snow, smoothstep(snowLine, snowLine + 0.20, vH));
  col = mix(col, rock, smoothstep(0.38, 0.58, slope) * smoothstep(0.80, 1.18, vH));

  float light = 0.52 + diff * 0.66;
  col *= light;

  // contour bands
  float band = fract(vH * 1.6);
  col *= 0.92 + smoothstep(0.0, 0.05, band) * 0.08;

  float dist = length(cameraPosition - vWorld);
  float fog = smoothstep(12.0, 29.0, dist);
  col = mix(col, uFog, fog);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

export default {
  id: 'terrain',
  file: 'js/shaders3d/terrain.js',
  name: 'Terrain',
  badge: 'HEIGHT',
  kind: 'surface',
  tags: ['terrain', 'heightmap', 'biomes'],
  description: 'Displaced 3D terrain mesh: fBm height in the vertex shader, computed normals, biome colouring by elevation and slope, directional light and fog.',
  params: [
    { key: 'scale', label: 'Scale', min: 0.2, max: 3, step: 0.05, value: 0.7 },
    { key: 'relief', label: 'Relief', min: 0.2, max: 2.5, step: 0.05, value: 0.8 },
    { key: 'snow', label: 'Snow line', min: 0, max: 1, step: 0.02, value: 0.55 },
    { key: 'speed', label: 'Morph', min: 0, max: 2, step: 0.05, value: 0.2 }
  ],
  thumbnailParams: { scale: 0.4, relief: 1.4, snow: 0.94 },
  create({ thumbnail = false } = {}) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x7394a9);

    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 200);
    const geo = new THREE.PlaneGeometry(36, 36, 220, 220);
    geo.rotateX(-Math.PI / 2);

    const uniforms = {
      uTime: { value: 0 },
      uRelief: { value: 0.8 },
      uScale: { value: 0.7 },
      uSeed: { value: 7.3 },
      uSnow: { value: 0.55 },
      uSun: { value: new THREE.Vector3(-0.65, 0.59, 0.47) },
      uFog: { value: scene.background }
    };

    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uniforms });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    return {
      scene, camera,
      orbit: thumbnail
        ? { target: new THREE.Vector3(0, 1.45, 0), yaw: 0.64, pitch: 0.36, dist: 11 }
        : { target: new THREE.Vector3(0, 0.8, 0), yaw: 0.6, pitch: 0.42, dist: 22, minDist: 6, maxDist: 55 },
      update(t, p) {
        uniforms.uTime.value = t * p.speed;
        uniforms.uRelief.value = p.relief;
        uniforms.uScale.value = p.scale;
        uniforms.uSnow.value = p.snow;
      },
      dispose() { disposeScene(scene); }
    };
  }
};
