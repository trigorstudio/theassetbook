import { THREE, disposeScene } from './core3d.js';

const VERT = `
uniform float uTime;
uniform float uWaves;
varying vec3 vWorldNormal;
varying vec3 vWorld;
varying float vHeight;
varying float vSurfaceArea;

void gerstner(vec2 origin, vec2 direction, float wavelength, float amplitude, float offset,
              inout vec3 p, inout vec3 tangentX, inout vec3 tangentZ) {
  vec2 d = normalize(direction);
  float k = 6.2831853 / wavelength;
  float phase = k * dot(d, origin) - sqrt(9.81 * k) * uTime + offset;
  float a = amplitude * uWaves;
  float s = sin(phase);
  float c = cos(phase);
  vec3 horizontal = vec3(d.x, 0.0, d.y);
  p += a * (0.78 * c * horizontal + vec3(0.0, s, 0.0));
  vec3 slope = k * a * (-0.78 * s * horizontal + vec3(0.0, c, 0.0));
  tangentX += d.x * slope;
  tangentZ += d.y * slope;
}

void main() {
  vec3 p = position;
  vec3 tangentX = vec3(1.0, 0.0, 0.0);
  vec3 tangentZ = vec3(0.0, 0.0, 1.0);
  gerstner(position.xz, vec2(0.65, 0.76), 13.0, 0.52, 0.8, p, tangentX, tangentZ);
  gerstner(position.xz, vec2(0.94, 0.34), 8.0, 0.25, 2.4, p, tangentX, tangentZ);
  gerstner(position.xz, vec2(-0.28, 0.96), 5.0, 0.125, 3.8, p, tangentX, tangentZ);
  gerstner(position.xz, vec2(0.76, -0.65), 3.2, 0.05, 1.7, p, tangentX, tangentZ);

  mat3 worldBasis = mat3(modelMatrix);
  vWorldNormal = cross(worldBasis * tangentZ, worldBasis * tangentX);
  vHeight = p.y;
  vSurfaceArea = tangentX.x * tangentZ.z - tangentX.z * tangentZ.x;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FRAG = `
uniform float uTime;
uniform float uWaves;
uniform vec3 uSun;
uniform vec3 uFogColor;
varying vec3 vWorldNormal;
varying vec3 vWorld;
varying float vHeight;
varying float vSurfaceArea;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float valueNoise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
             mix(hash(cell + vec2(0.0, 1.0)), hash(cell + 1.0), f.x), f.y);
}

vec2 ripple(vec2 p, vec2 direction, float k, float slope, float offset) {
  vec2 d = normalize(direction);
  float phase = k * dot(d, p) - sqrt(9.81 * k) * uTime + offset;
  float resolved = 1.0 - smoothstep(0.55, 2.4, fwidth(phase));
  return d * slope * cos(phase) * resolved;
}

void main() {
  vec3 toCamera = cameraPosition - vWorld;
  float distanceToCamera = length(toCamera);
  vec3 V = toCamera / distanceToCamera;
  vec3 L = normalize(uSun);
  vec2 p = vWorld.xz;
  vec2 ripplePosition = p + 0.26 * sin(vec2(dot(p, vec2(0.65, 1.3)), dot(p, vec2(-1.1, 0.8))) + vec2(0.25, -0.4) * uTime)
                          + 0.13 * sin(vec2(dot(p, vec2(2.3, -0.7)), dot(p, vec2(1.8, 1.5))));
  vec2 ripples = ripple(ripplePosition, vec2(0.8, 0.6), 10.0, 0.075, 0.0)
               + ripple(ripplePosition, vec2(-0.22, 0.98), 17.0, 0.065, 1.8)
               + ripple(ripplePosition, vec2(0.96, -0.28), 27.0, 0.049, 4.3)
               + ripple(ripplePosition, vec2(0.39, 0.92), 41.0, 0.031, 2.4);
  vec3 N = normalize(vWorldNormal - vWorldNormal.y * uWaves * vec3(ripples.x, 0.0, ripples.y));

  float fresnel = 0.02 + 0.98 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
  vec3 reflection = reflect(-V, N);
  float skyElevation = sqrt(max(reflection.y, 0.0));
  vec3 sky = mix(vec3(0.16, 0.28, 0.35), vec3(0.018, 0.065, 0.105), skyElevation);
  vec3 sunColor = vec3(1.0, 0.91, 0.74);
  sky += sunColor * 0.12 * pow(max(dot(reflection, L), 0.0), 12.0);

  vec3 deep = vec3(0.004, 0.025, 0.044);
  vec3 crest = vec3(0.012, 0.113, 0.137);
  vec3 water = mix(deep, crest, smoothstep(-0.68, 0.72, vHeight));
  float sunFacing = max(dot(N, L), 0.0);
  water *= 0.65 + 0.45 * sunFacing;
  vec3 color = mix(water, sky, fresnel);

  vec3 H = normalize(L + V);
  float specular = pow(max(dot(N, H), 0.0), 105.0) * sunFacing;
  color += sunColor * specular * 0.82;

  float breakup = 0.12 * valueNoise(p * 1.6) + 0.10 * valueNoise(p * 8.3) - 0.07;
  float crestMask = smoothstep(0.38, 0.68, vHeight);
  float foam = crestMask * (1.0 - smoothstep(0.61, 0.78, vSurfaceArea + breakup));
  foam *= 1.0 - smoothstep(15.0, 45.0, distanceToCamera);
  color = mix(color, vec3(0.45, 0.61, 0.64) * (0.7 + 0.3 * sunFacing), foam * 0.7);

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uFogColor, smoothstep(26.0, 90.0, distanceToCamera));
  #include <colorspace_fragment>
}
`;

export default {
  id: 'water',
  file: 'js/shaders3d/water.js',
  name: 'Water',
  badge: 'LIQUID',
  kind: 'surface',
  tags: ['water', 'waves', 'fresnel'],
  description: 'Directional Gerstner swells with fine ripples, Fresnel sky reflection, crest foam and a misty horizon. Drag to orbit.',
  params: [
    { key: 'waves', label: 'Waves', min: 0, max: 1.6, step: 0.05, value: 0.9 },
    { key: 'speed', label: 'Speed', min: 0, max: 3, step: 0.05, value: 1 },
    { key: 'sun', label: 'Sun height', min: 0.1, max: 1, step: 0.02, value: 0.7 }
  ],
  create() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a1822);

    const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 200);
    const geo = new THREE.PlaneGeometry(2, 2, 200, 200);
    geo.rotateX(-Math.PI / 2);
    const positions = geo.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      positions.setXYZ(i, x * (24 + 120 * x * x), 0, z * (24 + 120 * z * z));
    }

    const uniforms = {
      uTime: { value: 0 },
      uWaves: { value: 0.9 },
      uSun: { value: new THREE.Vector3(-0.4, 0.7, 0.5) },
      uFogColor: { value: scene.background }
    };

    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uniforms });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    return {
      scene, camera,
      orbit: { target: new THREE.Vector3(0, 0.3, 0), yaw: 0.7, pitch: 0.38, dist: 14, minDist: 4, maxDist: 40 },
      update(t, p) {
        uniforms.uTime.value = t * p.speed;
        uniforms.uWaves.value = p.waves;
        uniforms.uSun.value.set(-0.4, p.sun, 0.5);
      },
      dispose() { disposeScene(scene); }
    };
  }
};
