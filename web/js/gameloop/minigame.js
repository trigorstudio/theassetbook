/* ASSET BOOK · Synchronized gameplay examples */
(function () {
  'use strict';

  const gold = '#ffe084', mint = '#8be3ab', red = '#ff788a', white = '#e4f1ff';
  const ink = '#0b1220', stone = '#344960', violet = '#c99bff';
  const clamp = p => Math.max(0, Math.min(1, p));

  function stage(ctx, color) {
    const box = (x, y, w, h, fill) => {
      ctx.fillStyle = fill;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };
    const line = (points, fill, width = 1, dash = []) => {
      ctx.strokeStyle = fill;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      for (const [i, [x, y]] of points.entries()) {
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    };
    const disc = (x, y, r, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    const diamond = (x, y, r, fill = gold) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r, y);
      ctx.fill();
    };
    const text = (label, x, y, fill = white, max = 160) => {
      ctx.fillStyle = fill;
      ctx.font = '700 9px system-ui, sans-serif';
      ctx.fillText(label, x, y, max);
    };
    const label = (value, x, y) => {
      box(x - 3, y - 10, 35, 13, ink);
      text(value, x, y, gold, 30);
    };
    const sprite = (x, y, fill = color, size = 1, flip = 1) => {
      box(x - 9 * size, y + 1, 18 * size, 3, '#080e16');
      box(x - 5 * size, y - 18 * size, 10 * size, 8 * size, fill);
      box(x + (flip > 0 ? 1 : -5) * size, y - 15 * size, 4 * size, 2 * size, ink);
      box(x - 7 * size, y - 9 * size, 14 * size, 6 * size, fill);
      box(x - 5 * size, y - 3 * size, 3 * size, 4 * size, white);
      box(x + 2 * size, y - 3 * size, 3 * size, 4 * size, white);
    };
    const chest = (x, y, fill = gold, open = 0) => {
      box(x - 12, y - 11, 24, 11, stone);
      box(x - 12, y - 13 - 7 * open, 24, 5, fill);
      box(x - 2, y - 7, 4, 4, fill);
    };
    const bar = (x, y, w, p, fill = color) => {
      box(x, y, w, 5, stone);
      box(x, y, Math.round(w * clamp(p)), 5, fill);
    };
    const burst = (x, y, p, fill = gold, reach = 22) => {
      for (let i = 0; i < 7; i += 1) {
        const a = i * Math.PI * 2 / 7;
        const r = 6 + reach * p;
        diamond(x + Math.cos(a) * r, y + Math.sin(a) * r, 2, fill);
      }
    };
    const machine = (x, y, p) => {
      box(x - 13, y - 19, 26, 19, stone);
      box(x - 9, y - 28, 5, 12, stone);
      box(x + 4, y - 24, 6, 8, stone);
      bar(x - 8, y - 13, 16, p, gold);
      box(x - 4, y - 5, 8, 5, ink);
    };
    const gate = (x, y, fill) => {
      box(x - 13, y - 28, 26, 3, stone);
      box(x - 13, y - 25, 3, 25, stone);
      box(x + 10, y - 25, 3, 25, stone);
      box(x - 10, y - 25, 20, 25, fill);
    };
    const card = (x, y, fill, active = false, width = 22) => {
      box(x - width / 2, y - 16, width, 31, active ? gold : stone);
      box(x - width / 2 + 2, y - 14, Math.max(1, width - 4), 27, ink);
      if (width >= 10) diamond(x, y - 1, 4, fill);
    };
    return { box, line, disc, diamond, text, label, sprite, chest, bar, burst, machine, gate, card, ctx, color };
  }

  const scenes = {
    'core-combat-loot'({ sprite, chest, burst, diamond, line, bar, color }, { phase, progress: p }) {
      if (phase === 'fight') {
        sprite(77 + 53 * p, 75, color);
        for (let i = 0; i < 3; i++) sprite(230 - 30 * p + i * 19, 75, red, 0.75, -1);
        line([[112 + 54 * p, 60], [138 + 56 * p, 51], [145 + 59 * p, 65]], gold, 2);
        if (p > 0.55) burst(184, 61, (p - 0.55) * 2);
      } else if (phase === 'loot') {
        sprite(69 + 42 * p, 75);
        chest(165, 75, gold, 1);
        for (let i = 0; i < 5; i++) diamond(130 + i * 18 - p * 23, 57 - Math.sin(p * Math.PI) * 15 + (i % 2) * 8, 4);
      } else if (phase === 'equip') {
        sprite(156, 75, p > 0.45 ? gold : color, 1.45);
        line([[178, 67], [192, 46]], white, 3);
        line([[178, 58], [187, 64]], gold, 2);
        burst(164, 54, p, color, 29);
      } else {
        sprite(72, 75);
        sprite(279 - 59 * p, 75, red, 1.85, -1);
        sprite(267, 75, violet, 0.7, -1);
        bar(199, 32, 65, p, red);
      }
    },
    'extraction-risk-reward'({ sprite, gate, chest, diamond, line, disc, burst, color }, { phase, progress: p }) {
      if (phase === 'deploy') {
        gate(49, 76, stone);
        sprite(60 + 113 * p, 75 - 28 * Math.sin(Math.PI * p), color);
        line([[60, 58], [124 + 47 * p, 58]], color, 1, [4, 4]);
      } else if (phase === 'scavenge') {
        sprite(63 + 144 * p, 75);
        [104, 160, 218].forEach((x, i) => {
          if (p < i * 0.3 + 0.22) chest(x, 74, mint); else diamond(x, 50, 3, mint);
        });
      } else if (phase === 'threat') {
        disc(182, 55, 32, '#382333');
        disc(182, 55, 22, '#542739');
        const a = p * Math.PI * 2;
        line([[182, 55], [182 + Math.cos(a) * 33, 55 + Math.sin(a) * 33]], red);
        sprite(157, 75);
        sprite(283 - 59 * p, 75, red, 0.8, -1);
        sprite(61 + 42 * p, 75, red, 0.8);
      } else if (phase === 'extract') {
        gate(241, 76, '#215648');
        line([[241, 53], [241, 23]], mint, 2);
        sprite(66 + p * 174, 75);
        diamond(71 + p * 174, 49, 4);
      } else if (phase === 'wipe') {
        sprite(156, 75, stone);
        sprite(89 + p * 39, 75, red);
        sprite(228 - p * 35, 75, red, 1, -1);
        burst(155, 64, p, red);
        diamond(164 + 41 * p, 56 + p * 16, 5);
      } else {
        chest(118, 75, mint, 1);
        sprite(199, 75, p > 0.5 ? mint : color, 1.2);
        diamond(126 + 70 * p, 49 - 12 * Math.sin(p * Math.PI), 5);
      }
    },
    'roguelike-meta'({ gate, sprite, card, burst, line, diamond, bar, color }, { phase, progress: p }) {
      if (phase === 'restart') {
        gate(85, 75, '#463060');
        sprite(44 + 133 * p, 75, color);
        burst(85, 56, p, violet, 17);
      } else if (phase === 'clear') {
        sprite(61 + 121 * p, 75);
        for (let i = 0; i < 3; i++) if (p < 0.4 + 0.2 * i) sprite(158 + i * 29, 75, red, 0.8, -1);
        line([[80 + 121 * p, 60], [101 + 121 * p, 52]], gold, 3);
      } else if (phase === 'perk') {
        [mint, violet, gold].forEach((fill, i) => card(160 + (i - 1) * (18 + p * 32), 53 + Math.abs(i - 1) * 6, fill, i === 1 && p > 0.35));
      } else if (phase === 'boss') {
        sprite(68 + 75 * p, 75, p > 0.8 ? stone : color);
        sprite(223 - 39 * p, 75, red, 1.8, -1);
        bar(184, 30, 67, 1 - 0.7 * p, red);
        if (p > 0.4) burst(162, 57, p, gold);
      } else {
        line([[142, 69], [185, 52], [225, 36]], stone, 2);
        line([[185, 52], [238, 64]], stone, 2);
        [ [142, 69], [185, 52], [225, 36], [238, 64] ].forEach(([x, y], i) =>
          diamond(x, y, 5, i < (phase === 'unlock' ? 3 : 2) ? violet : stone));
        if (phase === 'spend') {
          [0, 1, 2].forEach(i => diamond(66 + (p + i / 3) % 1 * 104, 62 - i * 7, 3, violet));
        } else burst(225, 36, p, violet, 17);
      }
    },
    'survival-craft-expand'({ sprite, box, machine, diamond, burst, line, color }, { phase, progress: p }) {
      if (phase === 'gather') {
        box(178, 47, 7, 29, '#866446');
        box(166, 38, 31, 17, '#416c58');
        box(172, 31, 18, 13, mint);
        sprite(67 + 77 * p, 75);
        diamond(178 + 12 * p, 57, 3);
      } else if (phase === 'craft') {
        sprite(90, 75);
        machine(133, 75, p);
        box(188, 47, 69, 29, p > 0.5 ? '#6e654b' : stone);
        line([[178, 47], [223, 29], [267, 47]], gold, 3);
        burst(133, 51, (p * 3) % 1, gold, 9);
      } else if (phase === 'biome') {
        sprite(66 + 88 * p, 75);
        for (let i = 0; i < 4; i++) diamond(161 + i * 34, 64 - i % 2 * 12, 11 + i, mint);
        box(143 + p * 155, 27, 158 * (1 - p), 49, '#263849');
      } else {
        sprite(108 + 46 * p, 75);
        [176, 195, 213].forEach((x, i) => diamond(x, 64 - i % 2 * 10, 8 + i * 3, i === 1 ? violet : mint));
        line([[151 + 20 * p, 65], [175 + 20 * p, 52]], color, 2);
        burst(199, 56, p, violet, 17);
      }
    },
    'idle-prestige'({ machine, diamond, burst, bar, line, label }, { phase, progress: p, cycles, prestige }) {
      if (phase === 'earn') {
        for (let i = 0; i < 10; i++) if (i < 3 + 8 * p) diamond(74 + i % 5 * 24, 62 - Math.floor(i / 5) * 17, 6);
        label('+' + Math.floor(5 + p * 25), 224, 56);
      } else if (phase === 'buy') {
        [93, 155, 217].forEach((x, i) => { if (p + 0.3 >= i * 0.38) machine(x, 75, p); });
      } else if (phase === 'grow') {
        [67, 121, 175].forEach(x => machine(x, 75, p));
        for (let i = 0; i < 10; i++) diamond(174 + 115 * (p * (i + 1) / 4 % 1), 35 + i % 4 * 9, 2 + i % 2);
      } else if (phase === 'cap') {
        machine(77, 75, 0.9);
        bar(122, 56, 152, 0.76 + 0.16 * p, red);
        line([[268, 46], [268, 68]], red, 2);
      } else {
        burst(155, 54, p, gold, 35);
        diamond(155, 54, 16 + p * 4);
        label('×' + (1.2 + 0.2 * Math.max(prestige, cycles)).toFixed(1), 217, 57);
      }
    },
    'collection-synergy'({ card, burst, line, sprite, bar, chest, color }, { phase, progress: p }) {
      if (phase === 'pulls') {
        card(159, 53, color, true, 30);
        burst(159, 53, p, color, 33);
      } else if (phase === 'unit') {
        card(159, 53, mint, true, Math.max(5, 37 * Math.abs(2 * p - 1)));
        if (p > 0.55) sprite(201, 72, mint, 0.8);
      } else if (phase === 'synergy') {
        line([[87, 53], [87 + p * 144, 53]], color, 2);
        [87, 159, 231].forEach((x, i) => card(x, 53, [violet, mint, gold][i], p > i * 0.3));
      } else if (phase === 'challenge') {
        [color, violet, mint].forEach((fill, i) => sprite(70 + i * 27 + p * 31, 75, fill, 0.85));
        sprite(238, 75, red, 1.7, -1);
        bar(202, 29, 72, 1 - p, red);
        burst(223, 56, (p * 3) % 1, color, 10);
      } else {
        chest(159, 74, gold, p);
        burst(159, 52, p, gold, 26);
        [128, 194].forEach(x => card(x, 45 + (1 - p) * 18, violet, true, 16));
      }
    },
    'stealth-heist'({ ctx, line, sprite, box, diamond, burst, color }, { phase, progress: p }) {
      box(44, 38, 227, 2, stone);
      box(44, 72, 227, 2, stone);
      box(250, 45, 20, 25, stone);
      const guard = 101 + 43 * p;
      if (phase === 'scout' || phase === 'evade') {
        const x = phase === 'scout' ? guard : 229 - 97 * p;
        ctx.fillStyle = phase === 'scout' ? '#2f5756' : '#542739';
        ctx.beginPath();
        ctx.moveTo(x, 52);
        ctx.lineTo(x + 61, 39);
        ctx.lineTo(x + 61, 71);
        ctx.fill();
        sprite(x, 62, red, 0.7);
        sprite(phase === 'scout' ? 65 : 162 - 89 * p, 71, color, 0.8);
      } else if (phase === 'plan') {
        sprite(65, 71, color, 0.8);
        line([[67, 63], [112, 63], [132, 47], [132 + 128 * p, 47]], color, 2, [4, 4]);
        diamond(260, 57, 5);
      } else if (phase === 'execute') {
        sprite(134 + p * 112, 70, color, 0.9);
        diamond(259 - Math.max(0, p - 0.7) * 31, 53 - 10 * p, 5);
      } else {
        box(228, 49, 51, 17, color);
        box(241, 43, 23, 10, color);
        box(236, 66, 8, 5, ink);
        box(265, 66, 8, 5, ink);
        sprite(80 + 157 * p, 70, mint, 0.8);
        burst(276, 57, p, color, 14);
      }
    },
    'session-meta-retention'({ sprite, burst, bar, box, line, diamond, label, color }, { phase, progress: p, cycles, repeats }) {
      if (phase === 'micro') {
        sprite(91 + 51 * p, 75, color);
        sprite(209 - 26 * p, 75, red, 1, -1);
        burst(169, 54, (p * 3) % 1, gold, 19);
        label('×' + (1 + Math.floor(p * 5)), 234, 49);
      } else if (phase === 'core') {
        sprite(74, 70, color, 0.85);
        sprite(244, 70, red, 0.85, -1);
        bar(97, 52, 128, p);
        label(Math.min(3, 1 + (repeats.core || 0)) + '/3', 146, 43);
      } else if (phase === 'daily') {
        for (let i = 0; i < 3; i++) {
          const x = 96 + i * 57;
          box(x - 11, 43, 23, 23, stone);
          box(x - 9, 45, 19, 19, ink);
          if (p + 0.18 > i * 0.37) line([[x - 6, 54], [x - 2, 59], [x + 7, 48]], mint, 2);
        }
      } else {
        const tier = ((cycles % 4) + p) / 4;
        bar(61, 55, 198, tier);
        for (let i = 0; i < 5; i++) diamond(61 + 49.5 * i, 57, 5, i / 4 <= tier ? gold : stone);
        label(String(cycles + 1), 151, 41);
      }
    }
  };

  function draw(ctx, def, state, cycle) {
    ctx.save();
    ctx.setTransform(ctx.canvas.width / 320, 0, 0, ctx.canvas.height / 110, 0, 0);
    const art = stage(ctx, def.color);
    art.box(0, 0, 320, 110, '#111b2a');
    for (let x = 0; x < 320; x += 16) {
      const y = 31 + ((x * 17) % 33);
      art.box(x, y, 15, 77 - y, '#132032');
      art.box(x + 3, y + 5, 3, 2, '#26384d');
    }
    art.box(0, 76, 320, 11, '#1a293c');
    for (let x = 0; x < 320; x += 16) art.box(x, 77, 13, 1, '#324861');
    scenes[def.id](art, state);
    art.box(0, 0, 320, 19, ink);
    art.text(def.phases[state.index].label, 8, 13, def.color, 209);
    art.bar(229, 7, 83, state.progress);
    art.box(0, 87, 320, 23, ink);
    art.text(cycle, 8, 102, white, 92);
    art.text(def.metric + ' ' + Math.round(state.metric), 112, 102, def.color, 200);
    ctx.restore();
  }

  window.GameloopExample = { draw };
})();
