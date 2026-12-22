/* ASSET BOOK · WebAudio SFX bank
   Every effect names a "sfx" type in meta.json; the site synthesises it.
   Nothing is loaded from disk, so the library stays dependency-free. */
(function (global) {
  'use strict';

  var AC = global.AudioContext || global.webkitAudioContext;
  var ctx = null;
  var master = null;
  var verb = null;
  var verbSend = null;
  var noiseBuf = null;
  var muted = false;
  var volume = 0.32;

  function ensure() {
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : volume;
      master.connect(ctx.destination);
      // small generated room so tails (holy, thunder, heal) breathe
      verb = ctx.createConvolver();
      verb.buffer = impulse(1.6, 3.0);
      verbSend = ctx.createGain();
      verbSend.gain.value = 0.55;
      verb.connect(verbSend);
      verbSend.connect(master);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function impulse(seconds, decay) {
    var len = Math.floor(ctx.sampleRate * seconds);
    var buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function noiseBuffer() {
    if (!noiseBuf) {
      var len = Math.floor(ctx.sampleRate * 2);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  function dest(node, wet) {
    node.connect(master);
    if (wet && verb) {
      var send = ctx.createGain();
      send.gain.value = wet;
      node.connect(send);
      send.connect(verb);
    }
  }

  // one oscillator voice with attack / exponential release
  function tone(freq, dur, type, gain, opt) {
    if (!ensure()) return;
    opt = opt || {};
    var t = ctx.currentTime + (opt.delay || 0);
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    var atk = opt.attack !== undefined ? opt.attack : 0.006;
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(20, freq), t);
    if (opt.f1) o.frequency.exponentialRampToValueAtTime(Math.max(18, opt.f1), t + dur);
    if (opt.detune) o.detune.value = opt.detune;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + atk + dur);
    o.connect(g);
    dest(g, opt.wet);
    o.start(t);
    o.stop(t + atk + dur + 0.05);
    if (opt.vibrato) {
      var lfo = ctx.createOscillator();
      var depth = ctx.createGain();
      lfo.frequency.value = opt.vibratoRate || 5;
      depth.gain.value = opt.vibrato;
      lfo.connect(depth);
      depth.connect(o.frequency);
      lfo.start(t);
      lfo.stop(t + atk + dur + 0.05);
    }
  }

  // filtered noise hit, optional frequency sweep
  function noiseHit(dur, ftype, f0, f1, gain, opt) {
    if (!ensure()) return;
    opt = opt || {};
    var t = ctx.currentTime + (opt.delay || 0);
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer();
    src.loop = true;
    var bq = ctx.createBiquadFilter();
    bq.type = ftype || 'bandpass';
    bq.Q.value = opt.q !== undefined ? opt.q : 1;
    bq.frequency.setValueAtTime(Math.max(30, f0), t);
    if (f1) bq.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    var g = ctx.createGain();
    var atk = opt.attack !== undefined ? opt.attack : 0.008;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + atk + dur);
    src.connect(bq);
    bq.connect(g);
    dest(g, opt.wet);
    src.start(t);
    src.stop(t + atk + dur + 0.06);
  }

  function melody(freqs, step, gain, type, opt) {
    for (var i = 0; i < freqs.length; i++) {
      tone(freqs[i], 0.55, type || 'triangle', gain, {
        delay: i * step,
        attack: 0.012,
        wet: (opt && opt.wet) || 0.6
      });
      // soft octave shimmer on the tail of each note
      tone(freqs[i] * 2, 0.3, 'sine', gain * 0.22, {
        delay: i * step + 0.01,
        wet: 0.5
      });
    }
  }

  var bank = {
    slash: function () {
      noiseHit(0.2, 'bandpass', 4200, 780, 0.32, { q: 2.2, attack: 0.004, wet: 0.15 });
      tone(1200, 0.14, 'sine', 0.06, { f1: 420, attack: 0.003 });
      tone(320, 0.18, 'triangle', 0.04, { f1: 200 });
    },

    impact: function () {
      tone(180, 0.32, 'sine', 0.5, { f1: 42, attack: 0.002 });
      noiseHit(0.13, 'lowpass', 1800, 180, 0.3, { attack: 0.002, wet: 0.2 });
      tone(70, 0.5, 'sine', 0.28, { f1: 34, attack: 0.004 });
      noiseHit(0.05, 'highpass', 3200, 1600, 0.12, { attack: 0.001 });
    },

    weapon: function () {
      tone(1640, 0.32, 'square', 0.045, { f1: 1180, attack: 0.002, wet: 0.3 });
      tone(2380, 0.26, 'triangle', 0.04, { f1: 1900, attack: 0.002 });
      noiseHit(0.16, 'highpass', 3000, 1500, 0.22, { attack: 0.002 });
      tone(620, 0.4, 'sine', 0.045, { f1: 560, attack: 0.004 });
    },

    fire: function () {
      noiseHit(0.75, 'lowpass', 1300, 300, 0.3, { attack: 0.06, wet: 0.25 });
      tone(56, 0.7, 'sine', 0.18, { f1: 38, attack: 0.03 });
      for (var i = 0; i < 7; i++) {
        var d = 0.04 + Math.random() * 0.55;
        var f = 2200 + Math.random() * 2600;
        noiseHit(0.035, 'highpass', f, f * 0.6, 0.045 + Math.random() * 0.05, { delay: d, attack: 0.001 });
      }
    },

    ice: function () {
      for (var i = 0; i < 4; i++) {
        var f = 2500 + i * 430 + Math.random() * 120;
        tone(f, 0.24, 'sine', 0.045, { delay: i * 0.016, f1: f * 0.88, attack: 0.002, wet: 0.45 });
      }
      noiseHit(0.34, 'highpass', 5200, 2200, 0.12, { attack: 0.003, wet: 0.4 });
      tone(1370, 0.5, 'triangle', 0.018, { f1: 1250, wet: 0.6 });
    },

    thunder: function () {
      // crack
      noiseHit(0.07, 'highpass', 3400, 1200, 0.42, { attack: 0.001 });
      // sub drop
      tone(52, 1.5, 'sine', 0.5, { f1: 26, attack: 0.01, wet: 0.3 });
      // rolling booms
      var rolls = [
        [0.04, 0.55, 320, 0.34],
        [0.28, 0.85, 190, 0.27],
        [0.62, 1.05, 120, 0.2],
        [0.95, 0.85, 80, 0.14]
      ];
      for (var i = 0; i < rolls.length; i++) {
        var r = rolls[i];
        noiseHit(r[1], 'lowpass', r[2], r[2] * 0.4, r[3], { delay: r[0], attack: 0.05, wet: 0.5 });
      }
    },

    holy: function () {
      var chord = [392, 523.25, 659.25, 783.99];
      for (var i = 0; i < chord.length; i++) {
        tone(chord[i], 1.15, 'sine', 0.07, { attack: 0.09, wet: 0.85, detune: -5 + i * 3 });
        tone(chord[i] * 2, 0.7, 'triangle', 0.018, { attack: 0.12, wet: 0.7 });
      }
      tone(1567.98, 0.9, 'sine', 0.022, { attack: 0.02, wet: 0.9 });
      tone(196, 1.3, 'sine', 0.05, { attack: 0.2, wet: 0.5 });
    },

    heal: function () {
      // warm rising pentatonic melody instead of a noise burst
      melody([523.25, 659.25, 783.99, 880.0, 1046.5], 0.13, 0.11, 'triangle', { wet: 0.75 });
      tone(261.63, 1.3, 'sine', 0.055, { attack: 0.12, wet: 0.6 });
      tone(392.0, 1.15, 'sine', 0.04, { attack: 0.16, wet: 0.6, vibrato: 1.5, vibratoRate: 4.5 });
      tone(1567.98, 0.55, 'sine', 0.02, { delay: 0.42, attack: 0.02, wet: 0.9 });
    },

    dark: function () {
      tone(55, 1.1, 'sawtooth', 0.1, { f1: 41, attack: 0.08, wet: 0.5 });
      tone(82.4, 1.0, 'sine', 0.1, { f1: 60, attack: 0.1, wet: 0.4 });
      noiseHit(0.85, 'bandpass', 620, 200, 0.12, { q: 0.7, attack: 0.12, wet: 0.6 });
      tone(164.8, 0.5, 'triangle', 0.03, { attack: 0.2, f1: 120, wet: 0.5 });
    },

    nature: function () {
      melody([659.25, 783.99, 987.77], 0.1, 0.09, 'triangle', { wet: 0.5 });
      noiseHit(0.32, 'bandpass', 900, 1800, 0.1, { q: 1.6, attack: 0.03, wet: 0.35 });
      tone(220, 0.45, 'sine', 0.03, { attack: 0.05, wet: 0.4 });
    },

    utility: function () {
      tone(880, 0.13, 'triangle', 0.12, { f1: 1180, attack: 0.004 });
      tone(1320, 0.18, 'sine', 0.07, { delay: 0.055, attack: 0.006 });
      tone(1760, 0.12, 'sine', 0.03, { delay: 0.1, attack: 0.004 });
    },

    ambient: function () {
      tone(220, 1.9, 'sine', 0.06, { attack: 0.45, wet: 0.85, vibrato: 2, vibratoRate: 0.6 });
      tone(329.63, 1.7, 'sine', 0.045, { attack: 0.5, wet: 0.85 });
      tone(440, 1.4, 'triangle', 0.025, { attack: 0.55, wet: 0.8 });
      noiseHit(1.5, 'lowpass', 600, 240, 0.05, { attack: 0.5, wet: 0.5 });
    },

    'ui-click': function () {
      tone(920, 0.055, 'triangle', 0.12, { f1: 720, attack: 0.001 });
      noiseHit(0.025, 'highpass', 2800, 1800, 0.045, { attack: 0.001 });
    },

    'ui-hover': function () {
      tone(620, 0.045, 'sine', 0.045, { f1: 760, attack: 0.002 });
    },

    'ui-confirm': function () {
      tone(660, 0.09, 'triangle', 0.11, { attack: 0.003 });
      tone(990, 0.13, 'triangle', 0.1, { delay: 0.07, attack: 0.004, wet: 0.2 });
    },

    'ui-cancel': function () {
      tone(520, 0.08, 'triangle', 0.09, { f1: 410, attack: 0.003 });
      tone(330, 0.11, 'sine', 0.07, { delay: 0.06, attack: 0.004 });
    },

    'ui-error': function () {
      tone(190, 0.16, 'square', 0.09, { attack: 0.003 });
      tone(150, 0.18, 'square', 0.075, { delay: 0.12, attack: 0.003 });
      noiseHit(0.08, 'bandpass', 420, 260, 0.06, { q: 3, attack: 0.002 });
    },

    'ui-success': function () {
      melody([523.25, 659.25, 783.99], 0.075, 0.08, 'triangle', { wet: 0.35 });
      tone(1046.5, 0.22, 'sine', 0.04, { delay: 0.2, attack: 0.006, wet: 0.5 });
    },

    'ui-open': function () {
      noiseHit(0.12, 'bandpass', 900, 1700, 0.09, { q: 1.2, attack: 0.01, wet: 0.2 });
      tone(440, 0.13, 'sine', 0.055, { f1: 680, attack: 0.012, wet: 0.25 });
    },

    'ui-close': function () {
      noiseHit(0.1, 'bandpass', 1500, 760, 0.075, { q: 1.2, attack: 0.006, wet: 0.15 });
      tone(620, 0.11, 'sine', 0.045, { f1: 390, attack: 0.006 });
    },

    'ui-tab': function () {
      tone(760, 0.045, 'triangle', 0.075, { attack: 0.001 });
      tone(1010, 0.06, 'sine', 0.045, { delay: 0.025, attack: 0.002 });
    },

    'ui-equip': function () {
      noiseHit(0.08, 'highpass', 2200, 1200, 0.09, { attack: 0.002 });
      tone(420, 0.11, 'triangle', 0.08, { f1: 300, attack: 0.004 });
      tone(840, 0.08, 'sine', 0.035, { delay: 0.06, attack: 0.003 });
    },

    'ui-pickup': function () {
      tone(720, 0.07, 'triangle', 0.075, { f1: 980, attack: 0.002 });
      tone(1440, 0.08, 'sine', 0.04, { delay: 0.045, attack: 0.002, wet: 0.25 });
    },

    'ui-drop': function () {
      tone(520, 0.08, 'triangle', 0.07, { f1: 290, attack: 0.002 });
      noiseHit(0.06, 'lowpass', 900, 260, 0.055, { delay: 0.04, attack: 0.002 });
    },

    'ui-coin': function () {
      tone(1320, 0.08, 'square', 0.045, { attack: 0.001 });
      tone(1760, 0.12, 'square', 0.035, { delay: 0.055, attack: 0.001, wet: 0.2 });
    },

    'ui-levelup': function () {
      melody([392, 523.25, 659.25, 783.99, 1046.5], 0.085, 0.085, 'triangle', { wet: 0.55 });
      noiseHit(0.45, 'highpass', 3600, 5200, 0.035, { delay: 0.24, attack: 0.05, wet: 0.6 });
    },

    'ui-notification': function () {
      tone(880, 0.11, 'sine', 0.07, { attack: 0.006, wet: 0.35 });
      tone(1174.66, 0.16, 'sine', 0.055, { delay: 0.09, attack: 0.008, wet: 0.45 });
    }
  };

  var ambienceDurations = Object.freeze({
    rain: 12,
    forest: 18,
    dungeon: 16
  });
  var ambienceBuffers = Object.create(null);

  function ambienceBuffer(type) {
    if (ambienceBuffers[type]) return ambienceBuffers[type];
    var rate = 24000;
    var frames = ambienceDurations[type] * rate;
    var fade = Math.round(rate * 0.15);
    var buf = ctx.createBuffer(2, frames, rate);
    var left = buf.getChannelData(0);
    var right = buf.getChannelData(1);
    var rain = type === 'rain', forest = type === 'forest';
    var low = 0, mid = 0, common = 0, side = 0;

    for (var i = 0; i < frames + fade; i++) {
      var phase = 2 * Math.PI * i / frames;
      var noise = Math.random() * 2 - 1;
      low += (noise - low) * (rain ? 0.05 : forest ? 0.08 : 0.02);
      mid += (noise - mid) * (rain ? 0.65 : forest ? 0.2 : 0.08);
      common += (noise - common) * 0.003;
      side += (Math.random() * 2 - 1 - side) * (rain ? 0.45 : 0.09);
      var gust = (1 + Math.sin(phase * 3) * 0.55 + Math.sin(phase * 5) * 0.18);
      var bed = rain ? (mid - low) * 0.4 * gust + (low - common) * 0.24 :
        forest ? (mid - common) * 0.25 * gust :
          (low - common) * 0.58 + (mid - low) * 0.07 * gust;
      var stereo = side * (rain ? 0.11 : 0.045);
      if (i < frames) {
        left[i] = bed + stereo;
        right[i] = bed - stereo;
      } else {
        var k = i - frames;
        var mix = k / fade;
        left[k] = (bed + stereo) * (1 - mix) + left[k] * mix;
        right[k] = (bed - stereo) * (1 - mix) + right[k] * mix;
      }
    }

    function scatter(start, duration, pan, voice) {
      var from = Math.round(start * rate);
      var length = Math.round(duration * rate);
      for (var j = 0; j < length; j++) {
        var sample = voice(j / rate, j / length) * Math.min(1, j / (rate * 0.006));
        var frame = (from + j) % frames;
        left[frame] += sample * (1 - pan);
        right[frame] += sample * pan;
      }
    }

    if (rain) {
      for (var drop = 0; drop < 150; drop++) {
        scatter(Math.random() * ambienceDurations.rain, 0.04, Math.random(), function (t, progress) {
          return (Math.random() * 2 - 1) * 0.22 * Math.pow(1 - progress, 3);
        });
      }
    } else if (forest) {
      for (var call = 0; call < 9; call++) {
        var start = call * 2 + Math.random() * 0.9;
        var pitch = 1750 + Math.random() * 1300;
        var pan = 0.12 + Math.random() * 0.76;
        for (var note = 0; note < 2 + call % 3; note++) {
          scatter(start + note * 0.15, 0.12, pan, function (t, progress) {
            var angle = 2 * Math.PI * t * (pitch + 650 * progress - 540 * progress * progress);
            var envelope = Math.sin(Math.PI * progress);
            return (Math.sin(angle) + 0.14 * Math.sin(angle * 2)) * envelope * envelope * 0.18;
          });
        }
      }
    } else {
      for (var drip = 0; drip < 7; drip++) {
        var time = drip * 2.2 + Math.random() * 0.9;
        var freq = 520 + Math.random() * 480;
        var position = 0.15 + Math.random() * 0.7;
        for (var echo = 0; echo < 5; echo++) {
          var strength = 0.27 * Math.pow(0.56, echo);
          scatter(time + echo * 0.12, 0.24, echo % 2 ? 1 - position : position, function (t, progress) {
            return (Math.sin(2 * Math.PI * t * (freq + 210 * Math.min(1, progress * 5))) +
              0.33 * Math.sin(2 * Math.PI * t * freq * 2.8)) * strength * Math.pow(1 - progress, 5);
          });
        }
      }
    }

    ambienceBuffers[type] = buf;
    return buf;
  }

  function playAmbience(type) {
    if (!Object.prototype.hasOwnProperty.call(ambienceDurations, type) || !ensure()) return;
    var source = ctx.createBufferSource();
    source.buffer = ambienceBuffer(type);
    source.loop = true;
    var gain = ctx.createGain();
    var start = ctx.currentTime;
    var fade = 0.08;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(1, start + fade);
    source.connect(gain);
    gain.connect(master);
    source.onended = function () {
      source.disconnect();
      gain.disconnect();
    };
    source.start(start);

    var stopped = false;
    return function () {
      if (stopped) return;
      stopped = true;
      var now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.min(1, (now - start) / fade), now);
      gain.gain.linearRampToValueAtTime(0, now + fade);
      source.stop(now + fade);
    };
  }

  function play(type) {
    if (muted) return;
    var fn = bank[type] || bank.impact;
    try { fn(); } catch (err) { /* audio can fail on some browsers */ }
  }

  global.EffectLabSFX = {
    play: play,
    playAmbience: playAmbience,
    ambienceDurations: ambienceDurations,
    unlock: function () { ensure(); },
    setMuted: function (v) {
      muted = !!v;
      if (master) master.gain.value = muted ? 0 : volume;
    },
    isMuted: function () { return muted; },
    setVolume: function (v) {
      ensure();
      volume = Math.max(0, Math.min(1, Number(v)));
      if (master && !muted) master.gain.value = volume;
    },
    volume: function () { return volume; },
    types: Object.keys(bank)
  };
})(typeof window !== 'undefined' ? window : this);
