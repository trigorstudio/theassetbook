import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../web/js/particles/particles.js', import.meta.url), 'utf8');
const gradient = { addColorStop() {} };
function context(overrides = {}) {
  const methods = { createRadialGradient: () => gradient, createLinearGradient: () => gradient };
  Object.defineProperties(methods, Object.getOwnPropertyDescriptors(overrides));
  return new Proxy(methods, { get: (target, key) => target[key] ?? (() => {}) });
}
const sandbox = { window: {}, document: { createElement: () => ({ getContext: () => context() }) } };
runInNewContext(source, sandbox);
const lab = sandbox.window.ParticleLab;
const step = (emitter, dt = .05) => emitter.update(dt, 640, 360);

test('all presets export independent, limited layers that can update and draw', () => {
  assert.equal(lab.presets.length, 24);
  const ctx = context();
  for (const preset of lab.presets) {
    const config = JSON.parse(lab.serializeConfig(preset.config));
    assert.ok(config.layers.length >= 2, preset.id);
    assert.equal(JSON.stringify(config), JSON.stringify(preset.config));
    const emitter = lab.create(config);
    const layers = [emitter, ...emitter.layers];
    const emitted = new Set();
    for (let frame = 0; frame < 160; frame++) {
      step(emitter);
      for (const layer of layers) {
        if (layer.particles.length) emitted.add(layer);
        assert.ok(layer.particles.length <= layer.config.maxParticles, preset.id);
      }
      if (frame % 6 === 0) emitter.draw(ctx, 640, 360);
    }
    assert.equal(emitted.size, layers.length, preset.id);
    assert.equal(emitter.count(), layers.reduce((sum, layer) => sum + layer.particles.length, 0), preset.id);
    for (const layer of layers) assert.ok(lab.sprites.includes(layer.config.sprite), preset.id);
  }
});

test('child bursts repeat on the shared cycle and honor their delay and offset', () => {
  const emitter = lab.create({
    origin: { x: .4, y: .5 }, duration: .25, burst: 0, rate: 0,
    layers: [{
      label: 'delayed', delay: .125, offset: { x: .1, y: -.25 },
      rate: 0, burst: 1, speed: 0, life: 1
    }]
  });
  step(emitter, .0625);
  assert.equal(emitter.count(), 0);
  emitter.config.origin.x = .65;
  step(emitter, .0625);
  const child = emitter.layers[0];
  assert.equal(emitter.count(), 1);
  assert.equal(child.particles[0].x, 480);
  assert.equal(child.particles[0].y, 90);
  for (let i = 0; i < 3; i++) step(emitter, .0625);
  assert.equal(emitter.count(), 1);
  step(emitter, .0625);
  assert.equal(emitter.count(), 2);
  emitter.setConfig({ ...emitter.config, loop: false });
  emitter.reset();
  for (let i = 0; i < 8; i++) step(emitter, .0625);
  assert.equal(emitter.count(), 1);
});

test('layer draw order, trails, and reset are deterministic', () => {
  const config = lab.preset('explosion').config;
  const emitter = lab.create(config, { seed: 18 });
  const blends = [];
  let strokes = 0;
  const ctx = context({
    set globalCompositeOperation(value) { blends.push(value); },
    stroke: () => { strokes++; }
  });
  for (let i = 0; i < 8; i++) step(emitter, .025);
  emitter.draw(ctx, 640, 360);
  assert.equal(emitter.drawOrder[0].config.label, 'Rolling smoke');
  assert.equal(blends[0], 'source-over');
  assert.equal(blends.at(-1), 'lighter');
  assert.ok(strokes > 0);
  const snapshot = JSON.stringify([emitter, ...emitter.layers].map(layer => layer.particles));
  emitter.reset(18);
  for (let i = 0; i < 8; i++) step(emitter, .025);
  assert.equal(JSON.stringify([emitter, ...emitter.layers].map(layer => layer.particles)), snapshot);
  emitter.playing = false;
  step(emitter);
  assert.equal(JSON.stringify([emitter, ...emitter.layers].map(layer => layer.particles)), snapshot);
});

test('sustained emission only accumulates inside the layer window', () => {
  const emitter = lab.create({
    duration: .5, loop: false, rate: 0,
    layers: [{ delay: .125, emitFor: .25, rate: 16, life: 2 }]
  });
  for (let i = 0; i < 12; i++) step(emitter, .0625);
  assert.equal(emitter.count(), 4);
});

test('single-layer configs still support construction, updating, and drawing', () => {
  const emitter = new lab.Emitter({ burst: 3, rate: 0, maxParticles: 3, life: 1 });
  step(emitter);
  assert.equal(emitter.particles.length, 3);
  assert.equal(emitter.count(), 3);
  let sprites = 0;
  emitter.draw(context({ drawImage: () => { sprites++; } }), 640, 360);
  assert.equal(sprites, 3);
});
