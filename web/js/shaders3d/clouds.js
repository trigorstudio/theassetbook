import { THREE, NOISE_GLSL, disposeScene } from './core3d.js';

const FRAG = `
uniform float uTime;
uniform float uCoverage;
uniform float uScale;
uniform vec2 uRes;
${NOISE_GLSL}
float puff(vec3 p, vec3 center, vec3 size) {
  return 1.0 - length((p - center) / size);
}
float density(vec3 p) {
  float shape = max(
    puff(p, vec3(-1.35, -0.20, -0.20), vec3(1.35, 0.72, 0.95)),
    puff(p, vec3(-0.45, 0.25, 0.15), vec3(1.05, 1.10, 1.05))
  );
  shape = max(shape, puff(p, vec3(0.65, -0.08, 0.05), vec3(1.30, 0.92, 1.15)));
  shape = max(shape, puff(p, vec3(1.65, -0.30, -0.35), vec3(1.05, 0.60, 0.78)));
  float noise = fbm3(p * (uScale * 1.6) + vec3(0.0, uTime * 0.03, uTime * 0.05));
  return smoothstep(0.04, 0.6, shape + (noise - 0.6) * 0.95 + (uCoverage - 0.5) * 0.48);
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 q = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  vec3 ro = vec3(0.0, 0.2, 5.2);
  vec3 rd = normalize(vec3(q, -1.5));
  float t0 = (ro.z - 1.8) / -rd.z;
  float t1 = (ro.z + 1.8) / -rd.z;

  vec3 sky = mix(vec3(0.49, 0.66, 0.79), vec3(0.13, 0.27, 0.45), uv.y);
  vec3 sunDir = normalize(vec3(-0.65, 0.70, 0.30));
  float acc = 0.0;
  vec3 cloud = vec3(0.0);
  float stepSize = (t1 - t0) / 40.0;
  for (int i = 0; i < 40; i++) {
    vec3 p = ro + rd * (t0 + stepSize * (float(i) + 0.5));
    float d = density(p);
    if (d > 0.01) {
      float shadow = density(p + sunDir * 0.44);
      vec3 c = mix(vec3(1.0, 0.97, 0.91), vec3(0.41, 0.51, 0.66), shadow);
      float weight = (1.0 - acc) * (1.0 - exp(-d * stepSize * 5.0));
      cloud += weight * c;
      acc += weight;
    }
    if (acc > 0.98) break;
  }
  gl_FragColor = vec4(cloud + sky * (1.0 - acc), 1.0);
}
`;

const VERT = `
void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export default {
  id: 'clouds',
  file: 'js/shaders3d/clouds.js',
  name: 'Clouds',
  badge: 'VOLUME',
  kind: 'raymarch',
  tags: ['clouds', 'raymarch', 'fbm'],
  description: 'Real 3D raymarched clouds: a fragment shader marches 40 steps through an fBm density field with sun shadowing, rendered on a fullscreen quad.',
  params: [
    { key: 'coverage', label: 'Coverage', min: 0.1, max: 0.9, step: 0.02, value: 0.5 },
    { key: 'scale', label: 'Scale', min: 0.4, max: 3, step: 0.05, value: 1.2 },
    { key: 'speed', label: 'Drift', min: 0, max: 3, step: 0.05, value: 0.7 }
  ],
  create() {
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geo = new THREE.PlaneGeometry(2, 2);
    const uniforms = {
      uTime: { value: 0 },
      uCoverage: { value: 0.5 },
      uScale: { value: 1.2 },
      uRes: { value: new THREE.Vector2(800, 450) }
    };
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uniforms, depthTest: false });
    scene.add(new THREE.Mesh(geo, mat));
    return {
      scene, camera,
      orbit: false,
      update(t, p) {
        uniforms.uTime.value = t * p.speed;
        uniforms.uCoverage.value = p.coverage;
        uniforms.uScale.value = p.scale;
      },
      resize(w, h) { uniforms.uRes.value.set(w, h); },
      dispose() { disposeScene(scene); }
    };
  }
};
