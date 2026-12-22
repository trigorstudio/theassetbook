/* ASSET BOOK · Gameloop blueprints */
(function () {
  'use strict';

  const parameters = {
    speed: { label: 'Speed', min: 0.25, max: 3, step: 0.25, default: 1 },
    escalation: { label: 'Escalation', min: 0.5, max: 2, step: 0.1, default: 1 },
    reward: { label: 'Reward', min: 0.5, max: 2, step: 0.1, default: 1 }
  };

  function blueprint(id, name, category, color, timescale, metric, summary, description, tags, phases, decisions, rings) {
    return {
      id, name, category, color, timescale, metric, summary, description, tags,
      phases: phases.map(([id, label, role, detail, duration, delta, route]) => ({
        id, label, role, detail, duration, delta, ...route
      })),
      decisions: decisions.map(([id, label, target, delta]) => ({ id, label, target, delta })),
      params: parameters,
      rings: rings || [phases.length]
    };
  }

  const loops = [
    blueprint('core-combat-loot', 'Combat → Loot → Upgrade', 'Action RPG', '#7dd6ff', 'Encounter → encounter', 'Power',
      'Better gear turns yesterday’s boss into tomorrow’s warm-up.',
      'Combat earns drops, drops fund equipment, and equipment opens tougher encounters with better drops. Higher difficulty keeps the next reward worth chasing.',
      ['Progression', 'Gear', 'Difficulty'],
      [
        ['fight', 'Fight', 'Challenge', 'Spend some power overcoming the current encounter.', 2.3, -6],
        ['loot', 'Drop loot', 'Reward', 'Convert victory into gear and upgrade materials.', 1.6, 13],
        ['equip', 'Equip / upgrade', 'Investment', 'Convert surplus loot into stronger equipment.', 1.9, 9],
        ['harder', 'Harder foes', 'Escalation', 'Raise the encounter tier so the next victory pays better.', 1.6, -5]
      ], [
        ['upgrade', 'Upgrade now', 'equip', 9],
        ['push', 'Fight an elite', 'harder', -12]
      ]),
    blueprint('extraction-risk-reward', 'Risk–Reward Extraction', 'Extraction', '#ffb86c', 'Raid → stash', 'Net haul',
      'The longer you stay, the more you could bring home—or lose.',
      'A raid grows more valuable and dangerous over time. A safe extraction banks the haul and funds the next loadout; a wipe sends you back with a loss.',
      ['Risk', 'Banking', 'Loadout'],
      [
        ['deploy', 'Deploy', 'Entry cost', 'Commit part of the previous haul to a new loadout.', 1.7, -5],
        ['scavenge', 'Scavenge', 'Reward', 'Add unsecured valuables to the haul.', 2.2, 14],
        ['threat', 'Threat rises', 'Escalation', 'High escalation sends the raid to a failed exit.', 2.5, -8, { risk: { target: 'wipe', threshold: 1.5 } }],
        ['extract', 'Extract', 'Commit', 'Reach the exit and keep the haul.', 1.5, 9, { next: 'stash' }],
        ['wipe', 'Lose haul', 'Failure', 'Lose the unsecured haul on a failed exit.', 1.8, -25, { next: 'stash' }],
        ['stash', 'Stash / gear up', 'Reinvestment', 'Bank what survived and prepare the next deployment.', 1.9, 3]
      ], [
        ['deeper', 'Push deeper', 'scavenge', -6],
        ['extract', 'Extract now', 'extract', 0],
        ['wipe', 'Take a risky exit', 'wipe', -6]
      ]),
    blueprint('roguelike-meta', 'Roguelike Run & Meta', 'Roguelike', '#c99bff', 'Room → run → account', 'Unlock progress',
      'Temporary run power feeds permanent progress.',
      'Clear rooms and pick perks to shape a run. Victory or death converts what you earned into meta-currency; permanent unlocks change the options for your next run.',
      ['Nested loops', 'Runs', 'Unlocks'],
      [
        ['clear', 'Clear room', 'Challenge', 'Earn currency and make progress toward the boss.', 2.3, 8],
        ['perk', 'Pick perk', 'Run power', 'Build a temporary synergy, then clear another room before the boss.', 1.8, 5, { repeat: { target: 'clear', count: 1 } }],
        ['boss', 'Boss / death', 'Run resolution', 'End the run and discard temporary perks.', 2.4, -4],
        ['spend', 'Spend currency', 'Meta investment', 'Trade banked currency for a lasting upgrade.', 1.9, 4],
        ['unlock', 'Unlock', 'Permanent reward', 'Expand the next run’s starting options.', 1.7, 10],
        ['restart', 'New run', 'Return', 'Start another run using the expanded option pool.', 1.5, 0]
      ], [
        ['reroll', 'Reroll perk', 'perk', -6],
        ['end', 'End the run', 'boss', -4]
      ], [3, 3]),
    blueprint('survival-craft-expand', 'Gather → Craft → Expand', 'Survival', '#8be3ab', 'Foraging trip → tech tier', 'Reach',
      'Each tool opens resources that make the next tool possible.',
      'A gathering trip becomes tools and shelter. Those investments reach new biomes whose materials let you gather and build at a higher tier.',
      ['Crafting', 'Territory', 'Tech tiers'],
      [
        ['gather', 'Gather', 'Acquisition', 'Collect materials within the current safe range.', 2.3, 6],
        ['craft', 'Craft tools / base', 'Investment', 'Turn gathered materials into durable capabilities.', 2.1, 10],
        ['biome', 'Unlock biome', 'Expansion', 'Use upgraded gear to reach a new resource tier.', 2.5, -4],
        ['tier', 'Gather tier +1', 'Reward', 'Bring rare materials back to the crafting loop.', 1.8, 13]
      ], [
        ['base', 'Fortify base', 'craft', 7],
        ['expedition', 'Risk an expedition', 'biome', -9]
      ]),
    blueprint('idle-prestige', 'Incremental & Prestige', 'Incremental', '#ffe084', 'Income tick → prestige', 'Income rate',
      'Trade a mature economy for a faster next climb.',
      'Income buys generators, which compound until upgrade prices slow the rate of progress. A prestige reset sacrifices the current economy for a multiplier on future growth.',
      ['Compounding', 'Soft cap', 'Reset'],
      [
        ['earn', 'Earn', 'Income', 'Collect output at the current passive rate.', 1.5, 4],
        ['buy', 'Buy generators', 'Investment', 'Reinvest income into persistent production.', 1.9, 10],
        ['grow', 'Compound', 'Acceleration', 'Stack production gains as the rate increases.', 2.5, 15],
        ['cap', 'Hit soft cap', 'Friction', 'Rising prices make the next upgrade less efficient.', 2, -2],
        ['prestige', 'Prestige reset', 'Rebirth', 'Reset current production, keeping a multiplier for the next climb.', 1.8, -28]
      ], [
        ['reinvest', 'Reinvest income', 'buy', 7],
        ['prestige', 'Prestige now', 'prestige', 0]
      ]),
    blueprint('collection-synergy', 'Collection & Synergy', 'Collection', '#ff9ac4', 'Challenge → reward tier', 'Team power',
      'New pieces matter when they change how the whole team works.',
      'Challenges earn pulls or cards. The roster creates new team combinations, and a stronger synergy clears tougher challenges with a better reward pool.',
      ['Roster', 'Synergy', 'Reward tiers'],
      [
        ['pulls', 'Earn pulls', 'Currency', 'Collect currency from milestones and victories.', 1.8, 3],
        ['unit', 'Acquire unit', 'Reward', 'Expand the roster with a new option.', 1.8, 8],
        ['synergy', 'Build synergy', 'Investment', 'Combine complementary pieces instead of just raising stats.', 2.2, 12],
        ['challenge', 'Beat challenge', 'Test', 'Try the composition against harder opposition.', 2.2, -6],
        ['tier', 'Tier rewards', 'Escalation', 'Unlock better pulls for the next team upgrade.', 1.6, 9]
      ], [
        ['pull', 'Spend a pull', 'unit', 2],
        ['swap', 'Change composition', 'synergy', 5]
      ]),
    blueprint('stealth-heist', 'Recon → Execute → Escape', 'Stealth', '#7de6d9', 'Recon → contract', 'Leverage',
      'A clean exit buys better intelligence for the next heist.',
      'Scouting informs a route, the route creates a window to steal the objective, and escape turns the haul into contacts and tools for riskier contracts.',
      ['Planning', 'Exposure', 'Reinvestment'],
      [
        ['scout', 'Scout patrols', 'Information', 'Learn gaps in patrol coverage.', 2.2, 5],
        ['plan', 'Plan route', 'Preparation', 'Spend intel on an entry and escape route.', 1.8, 7],
        ['execute', 'Execute', 'Commitment', 'Take the objective before the timing window closes.', 2.2, 7],
        ['evade', 'Evade alert', 'Risk', 'Burn leverage if guards block the planned exit.', 2, -9],
        ['escape', 'Exfiltrate', 'Return', 'Spend the haul on intel for the next contract.', 1.8, 10]
      ], [
        ['detour', 'Replan route', 'plan', -3],
        ['alert', 'Trigger alert', 'evade', -9]
      ]),
    blueprint('session-meta-retention', 'Micro / Core / Daily / Meta', 'Session design', '#a6baff', '30 s → season', 'Season XP',
      'Each short action advances a goal on a longer clock.',
      'A satisfying action feeds a match result. Matches advance a daily quest; daily progress moves the seasonal track, whose milestones introduce new match goals.',
      ['Multi-timescale', 'Milestones', 'Goals'],
      [
        ['micro', '30 s action', 'Micro', 'Reward a single moment of play.', 1.5, 2],
        ['core', '5 min match', 'Core', 'Aggregate actions into a match outcome; three matches unlock the daily goal.', 2.1, 5, { repeat: { target: 'micro', count: 2 } }],
        ['daily', 'Daily quest', 'Daily', 'Combine match outcomes into a daily milestone.', 2.3, 8],
        ['meta', 'Season track', 'Meta', 'Turn milestones into rewards and new match goals.', 2.6, 12]
      ], [
        ['match', 'Queue another match', 'core', 0],
        ['claim', 'Claim daily goal', 'meta', 8]
      ], [2, 2])
  ];

  function createMachine(def, opts = {}) {
    const params = Object.fromEntries(Object.entries(def.params).map(([key, param]) => [key, param.default]));
    let index, elapsed, cycles, metric, time, history, action, prestige, repeats;
    const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
    const phaseIndex = id => def.phases.findIndex(phase => phase.id === id);

    function reset() {
      index = elapsed = cycles = time = prestige = 0;
      metric = 30;
      history = [metric];
      action = null;
      repeats = {};
    }
    function setParam(key, value) {
      if (!Object.hasOwn(def.params, key) || !Number.isFinite(value)) return false;
      params[key] = clamp(value, def.params[key].min, def.params[key].max);
      return true;
    }
    function record(delta) {
      metric = clamp(metric + delta * (delta >= 0 ? params.reward : params.escalation), 0, 100);
      sample();
    }
    function sample() {
      history = [...history.slice(-23), metric];
    }
    function nextIndex() {
      const { id, next, risk, repeat } = def.phases[index];
      if (risk && params.escalation >= risk.threshold) return phaseIndex(risk.target);
      if (repeat && (repeats[id] || 0) < repeat.count) return phaseIndex(repeat.target);
      return next ? phaseIndex(next) : (index + 1) % def.phases.length;
    }
    function step() {
      const phase = def.phases[index];
      const next = nextIndex();
      if (def.id === 'idle-prestige' && phase.id === 'prestige') {
        prestige += 1;
        metric = 12;
        sample();
      } else {
        record(phase.delta * (phase.delta > 0 ? 1 + prestige * 0.2 : 1));
      }
      if (phase.repeat) repeats[phase.id] = (repeats[phase.id] || 0) + 1;
      if (next === 0 && (!phase.repeat || phase.repeat.target !== def.phases[next].id)) {
        cycles += 1;
        repeats = {};
      }
      index = next;
      elapsed = 0;
    }
    function update(dt) {
      if (!Number.isFinite(dt) || dt <= 0) return;
      const scaled = Math.min(dt, 60) * params.speed;
      time += scaled;
      elapsed += scaled;
      while (elapsed >= def.phases[index].duration) {
        const carry = elapsed - def.phases[index].duration;
        step();
        elapsed = carry;
      }
    }
    function trigger(id) {
      const decision = def.decisions.find(entry => entry.id === id);
      if (!decision) return false;
      record(decision.delta);
      index = phaseIndex(decision.target);
      elapsed = 0;
      action = decision.label;
      return true;
    }
    function getState() {
      return {
        phase: def.phases[index].id, nextPhase: def.phases[nextIndex()].id, index,
        progress: elapsed / def.phases[index].duration, cycles, metric, time,
        history: history.slice(), action, prestige, repeats: { ...repeats }, params: { ...params }
      };
    }

    reset();
    for (const [key, value] of Object.entries(opts.params || {})) setParam(key, value);
    return { update, step, trigger, setParam, reset, getState };
  }

  function layout(def) {
    const count = def.rings.length;
    let offset = 0;
    return def.rings.flatMap((length, ring) => {
      const points = Array.from({ length }, (_, i) => {
        const angle = -Math.PI / 2 + (i / length) * Math.PI * 2 + (count > 1 ? ring * Math.PI / 2 : 0);
        return {
          x: 160 + (count > 1 && ring === 0 ? 61 : 104) * Math.cos(angle),
          y: 80 + (count > 1 && ring === 0 ? 32 : 47) * Math.sin(angle),
          phase: def.phases[offset + i]
        };
      });
      offset += length;
      return points;
    });
  }

  function paint(ctx, w, h, def, nodes, state) {
    ctx.save();
    ctx.fillStyle = '#090e17';
    ctx.fillRect(0, 0, w, h);
    const scale = Math.min(w / 320, h / 180);
    ctx.translate((w - 320 * scale) / 2, (h - 180 * scale) / 2);
    ctx.scale(scale, scale);
    ctx.lineWidth = 1;

    ctx.strokeStyle = '#141e2b';
    ctx.beginPath();
    for (let x = 16; x < 320; x += 16) { ctx.moveTo(x, 0); ctx.lineTo(x, 145); }
    for (let y = 16; y < 145; y += 16) { ctx.moveTo(0, y); ctx.lineTo(320, y); }
    ctx.stroke();

    if (def.rings.length > 1) {
      ctx.strokeStyle = '#273649';
      ctx.setLineDash([3, 4]);
      for (const [rx, ry] of [[61, 32], [104, 47]]) {
        ctx.beginPath();
        ctx.ellipse(160, 80, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    function drawEdge(from, to, active) {
      const dx = to.x - from.x, dy = to.y - from.y;
      const d = Math.hypot(dx, dy);
      const x0 = from.x + 10 * dx / d, y0 = from.y + 10 * dy / d;
      const x1 = to.x - 11 * dx / d, y1 = to.y - 11 * dy / d;
      const cx = (x0 + x1) / 2 + dy * 0.16, cy = (y0 + y1) / 2 - dx * 0.16;
      const at = t => [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1,
        (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1];
      ctx.strokeStyle = active ? def.color : '#456078';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
      const angle = Math.atan2(y1 - cy, x1 - cx);
      ctx.beginPath();
      ctx.moveTo(x1 - 5 * Math.cos(angle - 0.5), y1 - 5 * Math.sin(angle - 0.5));
      ctx.lineTo(x1, y1);
      ctx.lineTo(x1 - 5 * Math.cos(angle + 0.5), y1 - 5 * Math.sin(angle + 0.5));
      ctx.stroke();
      if (active) {
        ctx.fillStyle = def.color;
        for (const delay of [0, 0.14, 0.28]) {
          const progress = state.progress - delay;
          if (progress < 0) continue;
          ctx.globalAlpha = 1 - delay * 2;
          ctx.beginPath();
          ctx.arc(...at(progress), delay ? 1.5 : 2.7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }

    nodes.forEach((from, i) => {
      const { next, repeat, risk } = from.phase;
      const following = nodes[(i + 1) % nodes.length].phase.id;
      for (const id of [next || following, repeat?.target, risk?.target].filter(Boolean)) {
        drawEdge(from, nodes.find(node => node.phase.id === id), i === state.index && id === state.nextPhase);
      }
    });

    nodes.forEach(({ x, y, phase }, i) => {
      const active = state.index === i;
      ctx.fillStyle = active ? def.color : '#152231';
      ctx.strokeStyle = active ? '#f5f8ff' : '#526c83';
      ctx.shadowBlur = active ? 10 * scale : 0;
      ctx.shadowColor = def.color;
      ctx.beginPath();
      ctx.arc(x, y, active ? 8 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      const labelY = y < 85 ? y - 18 : Math.min(140, y + 16);
      ctx.font = (active ? '700 ' : '600 ') + '9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const labelWidth = ctx.measureText(phase.label).width + 6;
      const labelX = Math.max(labelWidth / 2 + 2, Math.min(318 - labelWidth / 2, x));
      ctx.fillStyle = '#090e17';
      ctx.fillRect(labelX - labelWidth / 2, labelY - 6, labelWidth, 12);
      ctx.fillStyle = active ? def.color : '#d9e3ef';
      ctx.fillText(phase.label, labelX, labelY);
    });

    ctx.fillStyle = '#101924';
    ctx.fillRect(0, 147, 320, 33);
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = def.color;
    ctx.fillText(def.metric.toUpperCase() + ' ' + Math.round(state.metric), 10, 159);
    ctx.fillStyle = '#b1c1d4';
    ctx.fillText('CYCLES ' + state.cycles, 10, 172);
    const samples = state.history.length > 1 ? state.history : [state.metric, state.metric];
    ctx.strokeStyle = def.color;
    ctx.beginPath();
    samples.forEach((sample, i) => {
      const x = 150 + 158 * i / (samples.length - 1), y = 174 - 22 * sample / 100;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();
  }

  function create(id, opts) {
    const def = loops.find(loop => loop.id === id);
    if (!def) throw new RangeError('Unknown gameplay loop: ' + id);
    const machine = createMachine(def, opts);
    const nodes = layout(def);
    return {
      ...machine,
      draw(ctx, w, h) { paint(ctx, w, h, def, nodes, machine.getState()); },
      serialize() { return { schemaVersion: 1, ...def, state: machine.getState() }; },
      snippet() {
        const params = machine.getState().params;
        return createMachine.toString() + '\n\n' +
          'const blueprint = ' + JSON.stringify(def, null, 2) + ';\n' +
          'const loop = createMachine(blueprint, ' + JSON.stringify({ params }) + ');\n\n' +
          '// Call from your game tick with elapsed time in seconds.\n' +
          'function tick(dt) {\n  loop.update(dt);\n  return loop.getState();\n}\n\n' +
          '// Wire this action to player input.\n' +
          'function onDecision() { loop.trigger(' + JSON.stringify(def.decisions[0].id) + '); }';
      }
    };
  }

  window.GameloopLab = { loops, create };
})();
